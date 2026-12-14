// Overhead hanging spar and smooth-normal sea-glass / cork net floats
// wrapped in knotted diamond-mesh hemp slings for the boatwright's fish stall.
// Permanent stall fixtures (stay suspended above the awning line after closing).
// Zero extra texture units, zero k.rng() consumption.
const {PI, sin, cos, hypot, abs, max, min, round, sqrt} = Math;
const TAU = PI * 2;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const FLOAT_GLASS_MAT = 'seaGlass';

// Equal-area disk chart packer matching craft-material.js (k=62 laidCord / k=61 homespun).
function packCordChart(uv, worldN) {
 const d = sqrt(max(1e-10, 2 + 2 * worldN[2]));
 return uv.map((val, j) => {
  const v = round(val * 1024) + 8192;
  return 1024 * v + round(511.5 * (1 + clamp(worldN[j] / d, -1, 1)));
 });
}

// Smooth-normal swept hemp rope tube. Uses 'laidCord' (k=62) 3-strand twist shader at LOD2.
function cordTube(k, pts, r, rgb, sides = 5, useLaidCord = true) {
 const M = pts.length;
 if (M < 2) return;
 const origin = k.point(0, 0, 0);
 // Build parallel-transport frame along curve to avoid twist jumps.
 let prevT = unit(sub(pts[1], pts[0]));
 let A = abs(prevT[2]) < 0.9 ? unit(cross(prevT, [0, 0, 1])) : unit(cross(prevT, [1, 0, 0]));
 let B = cross(prevT, A);

 const vPos = [], vNorm = [], vUV = [], vTone = [], tris = [];
 let arc = 0;
 const stride = sides + 1;

 for (let i = 0; i < M; i++) {
  const p = pts[i];
  const pPrev = pts[max(0, i - 1)], pNext = pts[min(M - 1, i + 1)];
  const T = unit(sub(pNext, pPrev));
  if (i > 0) {
   arc += hypot(p[0] - pPrev[0], p[1] - pPrev[1], p[2] - pPrev[2]);
   const proj = A[0] * T[0] + A[1] * T[1] + A[2] * T[2];
   A = unit([A[0] - T[0] * proj, A[1] - T[1] * proj, A[2] - T[2] * proj]);
   B = cross(T, A);
  }
  for (let j = 0; j <= sides; j++) {
   const a = (j % sides) * TAU / sides;
   const ca = cos(a), sa = sin(a);
   const nLoc = [ca * A[0] + sa * B[0], ca * A[1] + sa * B[1], ca * A[2] + sa * B[2]];
   vPos.push([p[0] + r * nLoc[0], p[1] + r * nLoc[1], p[2] + r * nLoc[2]]);
   vNorm.push(nLoc);
   if (useLaidCord) {
    const wN = unit(sub(k.point(nLoc[0], nLoc[1], nLoc[2]), origin));
    vUV.push(packCordChart([j / sides, arc], wN));
   }
   vTone.push(rgb[0], rgb[1], rgb[2]);
  }
 }

 for (let i = 0; i < M - 1; i++) {
  for (let j = 0; j < sides; j++) {
   const a = i * stride + j, b = a + 1, c = b + stride, d = a + stride;
   tris.push(a, b, c, a, c, d);
  }
 }

 if (useLaidCord) {
  k.indexed(vPos, 'laidCord', vUV, tris, vTone);
 } else {
  k.indexed(vPos, 'rope', vNorm, tris, vTone);
 }
}

// Smooth-normal revolved surface around vertical axis at (cx, cy, cz).
// profile(t) for t in [0..1] (top pole -> bottom pole) returns { r, z, rgb }.
function revolvedSmooth(k, cx, cy, cz, rings, segs, mat, profile) {
 const vPos = [], vNorm = [], vTone = [], tris = [];
 const samples = [];
 for (let i = 0; i <= rings; i++) {
  samples.push(profile(i / rings));
 }
 const stride = segs + 1;
 for (let i = 0; i <= rings; i++) {
  const cur = samples[i];
  const prev = samples[max(0, i - 1)];
  const next = samples[min(rings, i + 1)];
  const dr = next.r - prev.r;
  const dz = next.z - prev.z;
  // Outward meridian normal as t runs top (+z) to bottom (-z): (-dz, dr) -> +r when dz < 0.
  const nLen = hypot(dr, dz) || 1;
  let nr = -dz / nLen, nz = dr / nLen;
  if (i === 0 && cur.r < 1e-4) { nr = 0; nz = 1; }
  else if (i === rings && cur.r < 1e-4) { nr = 0; nz = -1; }

  for (let j = 0; j <= segs; j++) {
   const a = (j % segs) * TAU / segs;
   const ca = cos(a), sa = sin(a);
   vPos.push([cx + cur.r * ca, cy + cur.r * sa, cz + cur.z]);
   vNorm.push([nr * ca, nr * sa, nz]);
   vTone.push(cur.rgb[0], cur.rgb[1], cur.rgb[2]);
  }
 }
 for (let i = 0; i < rings; i++) {
  for (let j = 0; j < segs; j++) {
   const a = i * stride + j, b = a + 1, c = b + stride, d = a + stride;
   // Check non-degenerate triangles at poles.
   if (i > 0) tris.push(a, d, b);
   if (i < rings - 1) tris.push(b, d, c);
  }
 }
 k.indexed(vPos, mat, vNorm, tris, vTone);
}

// Compact smooth-normal cord knot bead (for diamond mesh net crossings & whip-seizings).
function knotBead(k, cx, cy, cz, rx, ry, rz, rgb, segs = 6, rings = 4) {
 revolvedSmooth(k, cx, cy, cz, rings, segs, 'rope', t => {
  const th = t * PI;
  return { r: rx * sin(th), z: rz * cos(th), rgb };
 });
}

// Helical seizing / whip-lashing around a vertical axis.
function collarWrap(k, cx, cy, z0, turns, height, rad, cordR, rgb, segsPerTurn = 8, laid = true) {
 const pts = [];
 const total = round(turns * segsPerTurn);
 for (let i = 0; i <= total; i++) {
  const f = i / total, a = i * TAU / segsPerTurn;
  pts.push([cx + rad * cos(a), cy + rad * sin(a), z0 + f * height]);
 }
 cordTube(k, pts, cordR, rgb, laid ? 4 : 3, laid);
}

// Helical clove-hitch around the horizontal X-axis spar at (cx, ySpar, zSpar).
function sparHitch(k, cx, ySpar, zSpar, sparR, cordR, rgb, laid = true) {
 const pts = [];
 const turns = 3, segs = 6, total = turns * segs;
 for (let i = 0; i <= total; i++) {
  const f = i / total, a = i * TAU / segs;
  const r = sparR + cordR * 0.85;
  pts.push([cx + (f - 0.5) * 0.044, ySpar + r * cos(a), zSpar + r * sin(a)]);
 }
 cordTube(k, pts, cordR, rgb, laid ? 4 : 3, laid);
}

// Hand-blown glass float profile with subtle equatorial fullness and pinched bottom seal button.
function glassRadius(theta, rx, rz) {
 const s = sin(theta), c = cos(theta);
 // Slight organic blown-glass shoulder fullness.
 const fullness = 1 + 0.035 * sin(theta * 2) * s;
 let r = rx * s * fullness;
 let z = rz * c;
 // Subtle blown-glass pinched button seal at the bottom pole (theta > 0.90*PI).
 if (theta > 0.90 * PI) {
  const u = (theta - 0.90 * PI) / (0.10 * PI);
  z -= 0.008 * sin(u * PI);
  r *= 1 - 0.12 * sin(u * PI);
 }
 return { r: max(0, r), z };
}

// Turned cork/cedar maritime net float profile with recessed top/bottom lashing grooves.
function corkRadius(theta, rx, rz) {
 const s = sin(theta), c = cos(theta);
 // Fuller barrel waist tapering cleanly to flat-rounded end bosses with cord grooves.
 const barrel = Math.pow(max(0, s), 0.78);
 const grooveTop = Math.exp(-(((theta - 0.24 * PI) / 0.055) ** 2));
 const grooveBot = Math.exp(-(((theta - 0.76 * PI) / 0.055) ** 2));
 const r = rx * barrel * (1 - 0.11 * (grooveTop + grooveBot));
 const z = rz * c * (1 - 0.04 * s * s);
 return { r: max(0, r), z };
}

function buildSingleFloat(k, spec, ySpar, zSpar, sparR) {
 const fine = k.detail === 2;
 const mid = k.detail === 1;
 const { x, z, rx, rz, kind, topRGB, midRGB, botRGB, phase } = spec;

 const hempTone = [174, 144, 100];
 const darkHemp = [126, 100, 68];

 // 1. Smooth-normal float body.
 const segs = fine ? (kind === 'glass' ? 18 : 16) : mid ? 8 : 6;
 const rings = fine ? (kind === 'glass' ? 12 : 10) : mid ? 6 : 4;
 const bodyMat = kind === 'glass' ? FLOAT_GLASS_MAT : 'wood';

 revolvedSmooth(k, x, ySpar, z, rings, segs, bodyMat, t => {
  const th = t * PI;
  const { r, z: zz } = kind === 'glass' ? glassRadius(th, rx, rz) : corkRadius(th, rx, rz);
  let rgb;
  if (kind === 'glass') {
   // Smooth top-to-bottom sea-glass depth transmission gradient.
   rgb = t < 0.5 ? mix3(topRGB, midRGB, t * 2) : mix3(midRGB, botRGB, (t - 0.5) * 2);
  } else {
   // Painted madder band across mid-waist, weathered raw cedar/cork ends.
   const band = th > 0.27 * PI && th < 0.73 * PI;
   rgb = band ? mix3(midRGB, botRGB, abs(t - 0.5) * 1.4) : topRGB;
  }
  return { r, z: zz, rgb };
 });

 // LOD0 stops at the spar + float body silhouette.
 if (!k.detail) {
  k.rod([x, ySpar, zSpar], [x, ySpar, z + rz], 0.008, 'rope', 4);
  return;
 }

 // 2. Suspension line from horizontal spar down to float top collar.
 const topNeckZ = z + rz + 0.018;
 const cordR = fine ? 0.0052 : 0.0062;
 const linePts = [
  [x, ySpar, zSpar - sparR * 0.4],
  [x + 0.002 * sin(phase), ySpar + 0.002 * cos(phase), (zSpar + topNeckZ) * 0.5],
  [x, ySpar, topNeckZ]
 ];
 cordTube(k, linePts, cordR, hempTone, fine ? 5 : 4, fine);

 // LOD1: clean spar hitch + 4 meridian net straps hugging the curved body.
 if (!fine) {
  const strR = 0.0042;
  for (let m = 0; m < 4; m++) {
   const phi = phase + m * PI * 0.5;
   const pts = [];
   for (let s = 0; s <= 6; s++) {
    const th = (0.14 + 0.74 * (s / 6)) * PI;
    const { r, z: zz } = kind === 'glass' ? glassRadius(th, rx, rz) : corkRadius(th, rx, rz);
    const rr = r + strR * 0.85;
    pts.push([x + rr * cos(phi), ySpar + rr * sin(phi), z + zz]);
   }
   cordTube(k, pts, strR, darkHemp, 3, false);
  }
  return;
 }

 // 3. LOD2: real clove-hitch around the spar, whip-lashed top eye collar,
 //    surface-hugging diamond-mesh hemp net with tied crossing knots, and bottom tassel.
 sparHitch(k, x, ySpar, zSpar, sparR, 0.0044, darkHemp, true);
 // Whip-seizing collar at top neck just above top gathering ring.
 collarWrap(k, x, ySpar, z + rz - 0.006, 3.5, 0.024, 0.014, 0.0036, darkHemp, 6, true);

 // Surface-hugging diamond-mesh net: M clockwise + M counter-clockwise helical strands.
 const M = rx > 0.12 ? 8 : 6;
 const netR = 0.0033;
 const th0 = 0.14 * PI, th1 = 0.87 * PI;
 const sweepPhi = TAU / M * 1.5; // Each strand crosses 3 opposite-handed strands cleanly.
 const steps = 7;

 const surfPt = (th, phi, offset) => {
  const { r, z: zz } = kind === 'glass' ? glassRadius(th, rx, rz) : corkRadius(th, rx, rz);
  const rr = r + offset;
  return [x + rr * cos(phi), ySpar + rr * sin(phi), z + zz];
 };

 // Top & bottom gathering rings locking the diamond net to the float shoulders.
 for (const [thRing, off] of [[th0, netR * 0.9], [th1, netR * 0.9]]) {
  const ringPts = [];
  const segR = M * 2;
  for (let j = 0; j <= segR; j++) {
   ringPts.push(surfPt(thRing, phase + j * TAU / segR, off));
  }
  cordTube(k, ringPts, netR * 1.05, darkHemp, 4, true);
 }

 // Diagonal CW and CCW diamond mesh strands.
 for (const dir of [-1, 1]) {
  for (let m = 0; m < M; m++) {
   const phiStart = phase + m * TAU / M;
   const pts = [];
   for (let s = 0; s <= steps; s++) {
    const f = s / steps;
    const th = th0 + (th1 - th0) * f;
    const phi = phiStart + dir * sweepPhi * f;
    pts.push(surfPt(th, phi, netR * 0.82));
   }
   cordTube(k, pts, netR, hempTone, 4, true);
  }
 }

 // Tied overhand knot beads at every diamond mesh intersection (3 rings x M knots).
 // CW(m) and CCW(m') intersect when f * 2 * sweepPhi = k * (TAU / M) => f = k / 3 for k = 1, 2, plus top/bot k = 0, 3.
 for (const kIdx of [0, 1, 2, 3]) {
  const f = kIdx / 3;
  const th = th0 + (th1 - th0) * f;
  for (let m = 0; m < M; m++) {
   const phi = phase + (m + 0.5 * kIdx) * TAU / M;
   const p = surfPt(th, phi, netR * 1.05);
   knotBead(k, p[0], p[1], p[2], 0.0062, 0.0062, 0.0056, darkHemp, 5, 3);
  }
 }

 // Bottom gathering collar + short bound tail tassel hanging below the float.
 const botZ = z - rz - 0.012;
 collarWrap(k, x, ySpar, botZ - 0.014, 2.5, 0.016, 0.013, 0.0034, darkHemp, 6, true);
 for (let t = 0; t < 3; t++) {
  const a = phase + t * TAU / 3;
  const len = 0.048 + 0.016 * ((t + round(phase * 10)) % 3);
  const spread = 0.011 + 0.004 * t;
  cordTube(k, [
   [x + 0.005 * cos(a), ySpar + 0.005 * sin(a), botZ - 0.010],
   [x + spread * 0.55 * cos(a), ySpar + spread * 0.55 * sin(a), botZ - 0.010 - len * 0.5],
   [x + spread * cos(a + 0.2), ySpar + spread * sin(a + 0.2), botZ - 0.010 - len]
  ], 0.0028, hempTone, 3, false);
 }
}

/**
 * Build the overhead lashed cedar spar and 5 hanging netted sea-glass & cork floats.
 * Coordinates are in the fish stall local frame (`stall` in quarter-east.js).
 * Awning side rafters sit at x = +/-2.748, y = -0.32, z_center = 3.285 m.
 */
export function buildHangingFloats(stall) {
 const ySpar = -0.32;
 const zSpar = 3.252;
 const sparR = 0.024;
 const halfSpan = 2.748;
 const fine = stall.detail === 2;

 // Horizontal weathered cedar hanging spar spanning cleanly between both awning rafters.
 stall.rod([-halfSpan - 0.04, ySpar, zSpar], [halfSpan + 0.04, ySpar, zSpar], sparR, 'cedar', fine ? 10 : stall.detail ? 6 : 4);

 // End lashings binding the spar firmly to both awning rafters at x = +/-2.748.
 if (fine) {
  const lashingRGB = [122, 96, 65];
  for (const s of [-1, 1]) {
   const rx = s * halfSpan;
   // Diagonal figure-eight cord wraps hugging rafter & spar junction.
   for (let j = -1; j <= 1; j++) {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
     const a = i * TAU / 12;
     pts.push([rx + j * 0.016 + 0.046 * cos(a), ySpar + 0.038 * sin(a), zSpar + 0.032 + 0.056 * sin(a)]);
    }
    cordTube(stall, pts, 0.0048, lashingRGB, 4, true);
   }
  }
 }

 const floats = [
  // Left: hand-blown sea-green glass float
  { x: -1.82, z: 2.80, rx: 0.112, rz: 0.118, kind: 'glass',
    topRGB: [88, 162, 138], midRGB: [46, 114, 96], botRGB: [24, 68, 58], phase: 0.35 },
  // Mid-left: turned madder-painted cork/cedar barrel float
  { x: -0.92, z: 2.73, rx: 0.088, rz: 0.128, kind: 'cork',
    topRGB: [182, 146, 100], midRGB: [164, 64, 46], botRGB: [118, 42, 30], phase: 1.12 },
  // Centerpiece: large deep ocean aqua-teal blown glass float
  { x: -0.02, z: 2.67, rx: 0.128, rz: 0.134, kind: 'glass',
    topRGB: [72, 154, 166], midRGB: [36, 104, 118], botRGB: [18, 58, 70], phase: 2.04 },
  // Mid-right: turned ochre-stained cork/cedar barrel float
  { x: 0.90, z: 2.74, rx: 0.086, rz: 0.124, kind: 'cork',
    topRGB: [178, 142, 98], midRGB: [186, 128, 58], botRGB: [134, 86, 36], phase: 0.78 },
  // Right: warm honey-amber blown glass float
  { x: 1.79, z: 2.81, rx: 0.108, rz: 0.114, kind: 'glass',
    topRGB: [212, 146, 70], midRGB: [168, 96, 36], botRGB: [106, 56, 20], phase: 1.68 }
 ];

 for (const fl of floats) {
  buildSingleFloat(stall, fl, ySpar, zSpar, sparR);
 }
}
