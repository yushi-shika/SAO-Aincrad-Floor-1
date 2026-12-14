// Loose meadow-hay bed, forked flakes, curved wisps, rim drapes and base
// scatter for the paddock horse manger. Uses the existing 'swath' (k=54)
// multi-layer cylindrical-stalk shader with metric 2D UVs — zero new shaders,
// zero new samplers, zero rectangular k=22 plank/cord artefacts.
const {PI, sin, cos, sqrt, hypot, min, max, abs, floor, round, exp, imul} = Math;

export const MANGER_CENTER = [0, -1.790];
export const CAVITY = {
 xHalf: 0.486,
 yMin: -2.062,
 yMax: -1.518,
 zFloor: 0.176,
 zWallTop: 0.402,
 zRimTop: 0.428
};

// Feeding pocket centred under the bay horse's lips in horse local frame:
// static lowest lip [0, -1.624, 0.4118], animated chew dip [0, -1.619, 0.3953].
export const POCKET = {
 x: 0.0,
 y: -1.628,
 rx: 0.155,
 ry: 0.145
};

function rngFor(seed) {
 let s = (seed | 0) || 1;
 return () => ((s = (imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
}
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x));
const sstep = (a, b, x) => {
 const t = clamp((x - a) / (b - a));
 return t * t * (3 - 2 * t);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [
 a[1] * b[2] - a[2] * b[1],
 a[2] * b[0] - a[0] * b[2],
 a[0] * b[1] - a[1] * b[0]
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => {
 const l = hypot(a[0], a[1], a[2]);
 return l < 1e-10 ? [0, 0, 1] : [a[0] / l, a[1] / l, a[2] / l];
};
const triArea = (a, b, c) => {
 const n = cross(sub(b, a), sub(c, a));
 return hypot(n[0], n[1], n[2]);
};
const hexToRgb = h => {
 const v = parseInt(h.slice(1), 16);
 return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

// Sun-cured pasture meadow hay: shaded damp cavity -> rich golden-olive hay -> sunlit tips.
const HAY_RAMP = [
 '#544522', '#6e5b2c', '#8b7338', '#a88c43',
 '#c1a251', '#d3b864', '#e0ca7a', '#ead892'
].map(hexToRgb);
// Slight greener cured meadow wisps mixed sparingly into the hay.
const MEADOW_RAMP = [
 '#4e4c24', '#696630', '#84803d', '#9e974c',
 '#b6ad5c', '#cac070', '#dad184'
].map(hexToRgb);

function hayMat(t, meadow = 0) {
 const sample = ramp => {
  const u = clamp(t) * (ramp.length - 1);
  const i = min(ramp.length - 2, floor(u)), f = u - i;
  const a = ramp[i], b = ramp[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
 };
 const a = sample(HAY_RAMP), b = meadow > 0 ? sample(MEADOW_RAMP) : a;
 const m = clamp(meadow);
 const c = j => max(0, min(255, round(a[j] + (b[j] - a[j]) * m))).toString(16).padStart(2, '0');
 return ['swath', '#' + c(0) + c(1) + c(2)];
}

// Sculpted hay mound surface height z(x, y) in horse local frame.
// Gently heaped above the rim on undisturbed flanks, dipping smoothly into a
// grazed feeding pocket under the bay horse's lips (z ≈ 0.402 m at [0, -1.628]).
export function hayHeight(x, y) {
 const [cx, cy] = MANGER_CENTER;
 const nx = clamp((x - cx) / CAVITY.xHalf, -1, 1);
 const hy = 0.5 * (CAVITY.yMax - CAVITY.yMin);
 const ny = clamp((y - cy) / hy, -1, 1);

 // Soft pillow dome filling the trough, slightly fuller toward the -X and -Y side.
 const domeX = sqrt(max(0, 1 - 0.88 * nx * nx));
 const domeY = sqrt(max(0, 1 - 0.86 * ny * ny));
 const skew = -0.011 * nx - 0.014 * ny;
 const lumps =
  0.014 * sin(nx * 3.1 + 0.6) * cos(ny * 2.4 - 0.3) +
  0.009 * cos(nx * 5.7 - ny * 4.1 + 1.1) +
  0.005 * sin(nx * 8.3 + ny * 6.5);
 let z = 0.394 + 0.072 * domeX * domeY + skew + lumps;

 // Edge settle inside the walls so the hay nestles cleanly behind the rim.
 const wallFadeX = sstep(0.76, 1.0, abs(nx));
 const wallFadeY = sstep(0.74, 1.0, abs(ny));
 z -= 0.032 * max(wallFadeX, wallFadeY);

 // Extra slight taper on the horse-side (+Y) rim to guarantee chin clearance.
 const horseRim = sstep(0.58, 1.0, ny);
 z -= 0.018 * horseRim;

 // Grazed feeding pocket around the bay horse's muzzle.
 const dx = (x - POCKET.x) / POCKET.rx;
 const dy = (y - POCKET.y) / POCKET.ry;
 const r2 = dx * dx + dy * dy;
 const dip = exp(-1.55 * r2);
 // Raised shoulder of hay pushed gently aside around the far & side rim of the pocket.
 const ring = exp(-3.4 * (sqrt(r2) - 1.18) ** 2) * (1 - sstep(0.15, 0.75, dy));
 z += 0.014 * ring;
 // Blend smoothly down to target pocket floor z = 0.405 m right under the lips.
 const pocketFloor = 0.405 + 0.004 * sin(x * 19.0 + y * 13.0);
 z = z * (1 - 0.92 * dip) + pocketFloor * (0.92 * dip);

 return clamp(z, 0.340, 0.490);
}

// Conservative height ceiling inside the bay horse's animated head corridor so
// loose flakes and wisps never stab into the nostrils, nose bridge or chin.
export function muzzleCeiling(x, y) {
 if (abs(x) > 0.135 || y < -1.76 || y > -1.46) return 1.0;
 // At y = -1.63 (lips) allow grazing up to 0.412; rise steeply outside muzzle radius.
 const d = hypot(x / 0.095, (y + 1.625) / 0.115);
 if (d < 1.0) return 0.408 + 0.014 * d * d;
 if (y > -1.56) return 0.422 + 0.045 * clamp((abs(x) - 0.06) / 0.075, 0, 1);
 return 0.422 + 0.08 * clamp(d - 1.0, 0, 1);
}

// Metric 2D UV for the sculpted hay bed: uv.y runs along the dominant stalk
// orientation (roughly diagonally across the trough, swirling gently around
// the feeding pocket). Values stay in [-3, +3], safely away from 1536.
function bedUV(x, y) {
 const dx = x - POCKET.x, dy = y - POCKET.y;
 const swirl = 0.16 * exp(-18 * (dx * dx + dy * dy)) * sin(dx * 9 - dy * 7);
 const a = 0.34 + 0.18 * sin(x * 2.3 + 0.5) + swirl;
 const ca = cos(a), sa = sin(a);
 return [x * ca + y * sa + 1.23, -x * sa + y * ca + 2.41];
}

// Emit a lofted quad split cleanly along its flatter diagonal so no grazing
// silhouette ever creases awkwardly.
function emitQuad(f, a, b, c, d, mat, ua, ub, uc, ud) {
 const n1 = cross(sub(b, a), sub(c, a)), n2 = cross(sub(c, a), sub(d, a));
 const n3 = cross(sub(c, b), sub(d, b)), n4 = cross(sub(d, b), sub(a, b));
 const c1 = dot(n1, n2) / (hypot(...n1) * hypot(...n2) || 1);
 const c2 = dot(n3, n4) / (hypot(...n3) * hypot(...n4) || 1);
 if (c2 > c1 + 0.04) {
  [a, b, c, d, ua, ub, uc, ud] = [b, c, d, a, ub, uc, ud, ua];
 }
 if (triArea(a, b, c) > 1e-8) f.face([a, b, c], mat, [ua, ub, uc]);
 if (triArea(a, c, d) > 1e-8) f.face([a, c, d], mat, [ua, uc, ud]);
}

// ---------------------------------------------------------------------------
// 1. Sculpted continuous hay bed + tucked inner skirt (LOD 0, 1, 2)
// ---------------------------------------------------------------------------
function buildHayBed(f, detail) {
 const nx = detail === 2 ? 18 : detail === 1 ? 8 : 4;
 const ny = detail === 2 ? 11 : detail === 1 ? 5 : 3;
 const x0 = -CAVITY.xHalf, x1 = CAVITY.xHalf;
 const y0 = CAVITY.yMin, y1 = CAVITY.yMax;
 const rand = rngFor(4127);

 const pts = [], uvs = [];
 for (let j = 0; j <= ny; j++) {
  const v = j / ny, y = y0 + (y1 - y0) * v;
  const prow = [], urow = [];
  for (let i = 0; i <= nx; i++) {
   const u = i / nx, x = x0 + (x1 - x0) * u;
   // Subtle organic vertex jitter on interior grid points (LOD 2) to break grid regularity
   const interior = detail === 2 && i > 0 && i < nx && j > 0 && j < ny;
   const jx = interior ? (rand() - 0.5) * 0.012 : 0;
   const jy = interior ? (rand() - 0.5) * 0.012 : 0;
   const px = x + jx, py = y + jy;
   prow.push([px, py, hayHeight(px, py)]);
   urow.push(bedUV(px, py));
  }
  pts.push(prow);
  uvs.push(urow);
 }

 for (let j = 0; j < ny; j++) {
  for (let i = 0; i < nx; i++) {
   const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
   const mx = 0.25 * (a[0] + b[0] + c[0] + d[0]);
   const my = 0.25 * (a[1] + b[1] + c[1] + d[1]);
   const mz = 0.25 * (a[2] + b[2] + c[2] + d[2]);
   // Shade by height, pocket depression AO, wall-edge shadow, and clump variation.
   const pd = hypot((mx - POCKET.x) / POCKET.rx, (my - POCKET.y) / POCKET.ry);
   const pocketAO = 0.22 * exp(-1.8 * pd * pd);
   const wallEdge = max(sstep(0.38, 0.486, abs(mx)), sstep(0.20, 0.272, abs(my - MANGER_CENTER[1])));
   const hNorm = clamp((mz - 0.365) / 0.115);
   const patchVar = 0.09 * sin(mx * 9.3 + my * 7.1) + 0.06 * cos(mx * 16.2 - my * 12.7);
   const t = clamp(0.24 + 0.54 * hNorm - pocketAO - 0.18 * wallEdge + patchVar, 0.05, 0.92);
   const meadow = clamp(0.18 + 0.25 * sin(mx * 5.1 - my * 6.4), 0, 0.42);
   emitQuad(f, a, b, c, d, hayMat(t, meadow), uvs[j][i], uvs[j][i + 1], uvs[j + 1][i + 1], uvs[j + 1][i]);
  }
 }

 // Tucked vertical skirt inside the wooden walls (LOD 1 & 2) so oblique views
 // near the rim never glimpse empty space beneath the hay mound.
 if (detail >= 1) {
  const zSkirt = 0.295;
  const skirtMat = hayMat(0.10, 0.1);
  const skirtEdge = ring => {
   for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1];
    const loA = [a[0], a[1], zSkirt], loB = [b[0], b[1], zSkirt];
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    emitQuad(f, loA, loB, b, a, skirtMat, [0, 0], [len, 0], [len, a[2] - zSkirt], [0, a[2] - zSkirt]);
   }
  };
  skirtEdge(pts[0]);
  skirtEdge([...pts[ny]].reverse());
  skirtEdge(pts.map(r => r[nx]));
  skirtEdge(pts.map(r => r[0]).reverse());
 }
}

// ---------------------------------------------------------------------------
// 2. Overlapping pitchforked hay flakes / tufted mats (LOD 1 & 2)
// ---------------------------------------------------------------------------
const FLAKES = [
 // [cx, cy, len, wid, angle, lift, toneShift, meadow]
 [-0.31, -1.91, 0.28, 0.15,  0.42, 0.024,  0.08, 0.15],
 [-0.28, -1.68, 0.25, 0.13, -0.35, 0.021,  0.04, 0.28],
 [-0.08, -1.93, 0.30, 0.16,  0.18, 0.026,  0.11, 0.10],
 [ 0.14, -1.90, 0.29, 0.15, -0.26, 0.024,  0.06, 0.20],
 [ 0.32, -1.87, 0.26, 0.14,  0.52, 0.022,  0.09, 0.12],
 [ 0.27, -1.66, 0.24, 0.13, -0.48, 0.020,  0.02, 0.30],
 [-0.16, -1.79, 0.22, 0.12,  0.74, 0.018,  0.13, 0.08],
 [ 0.17, -1.76, 0.21, 0.12, -0.68, 0.017,  0.07, 0.22]
];

function buildFlakes(f, detail) {
 const list = detail === 2 ? FLAKES : FLAKES.slice(0, 4);
 const cols = detail === 2 ? 4 : 2;
 const rows = detail === 2 ? 3 : 2;
 for (let fi = 0; fi < list.length; fi++) {
  const [fx, fy, L, W, ang, lift, tShift, meadow] = list[fi];
  const rand = rngFor(7309 + fi * 137);
  const ca = cos(ang), sa = sin(ang);
  const uPhase = (fi * 0.71) % 3.1, vPhase = (fi * 1.13) % 3.7;
  const grid = [], uvg = [];
  for (let r = 0; r <= rows; r++) {
   const vr = r / rows, s = -1 + 2 * vr; // along flake length
   const prow = [], urow = [];
   for (let c = 0; c <= cols; c++) {
    const vc = c / cols, w = -1 + 2 * vc; // across flake width
    // Taper ends organically so flakes are oval/tufted rather than rectangular tiles
    const taper = 0.45 + 0.55 * sqrt(max(0.02, 1 - 0.75 * s * s));
    const lx = w * 0.5 * W * taper;
    const ly = s * 0.5 * L;
    let px = fx + ca * lx - sa * ly;
    let py = fy + sa * lx + ca * ly;
    // Keep strictly inside inner trough cavity
    px = clamp(px, -CAVITY.xHalf + 0.008, CAVITY.xHalf - 0.008);
    py = clamp(py, CAVITY.yMin + 0.008, CAVITY.yMax - 0.008);
    // Arch rises cleanly at centre and tucks 8 mm INTO the bed along the perimeter
    const arch = max(0, 1 - s * s) * max(0, 1 - w * w);
    const bulge = -0.008 + (lift + 0.008) * (arch ** 0.65) + (rand() - 0.5) * 0.004 * arch;
    let pz = hayHeight(px, py) + bulge;
    pz = min(pz, muzzleCeiling(px, py) - 0.004);
    prow.push([px, py, pz]);
    // uv.y along the flake length (ly), uv.x across width (lx), in metres!
    urow.push([uPhase + lx, vPhase + ly]);
   }
   grid.push(prow);
   uvg.push(urow);
  }
  for (let r = 0; r < rows; r++) {
   for (let c = 0; c < cols; c++) {
    const a = grid[r][c], b = grid[r][c + 1], q = grid[r + 1][c + 1], d = grid[r + 1][c];
    const mz = 0.25 * (a[2] + b[2] + q[2] + d[2]);
    const t = clamp(0.42 + 0.40 * clamp((mz - 0.39) / 0.10) + tShift + (rand() - 0.5) * 0.14, 0.18, 0.96);
    emitQuad(f, a, b, q, d, hayMat(t, meadow), uvg[r][c], uvg[r][c + 1], uvg[r + 1][c + 1], uvg[r + 1][c]);
   }
  }
 }
}

// ---------------------------------------------------------------------------
// 3. Tapered curved hay lock / folded wisp ribbon (swath metric UVs)
// ---------------------------------------------------------------------------
function hayStrand(f, pts, halfW, matA, matB, uOff = 0, vOff = 0) {
 const n = pts.length;
 if (n < 3) return;
 const L = [], R = [], arc = [0];
 for (let i = 1; i < n; i++) arc.push(arc[i - 1] + hypot(...sub(pts[i], pts[i - 1])));
 for (let i = 0; i < n; i++) {
  const dir = unit(sub(pts[min(n - 1, i + 1)], pts[max(0, i - 1)]));
  let side = cross(dir, [0, 0, 1]);
  if (hypot(...side) < 1e-4) side = cross(dir, [1, 0, 0]);
  side = unit(side);
  const frac = i / (n - 1);
  const w = halfW * (i === 0 || i === n - 1 ? 0 : 0.45 + 0.55 * sin(PI * frac));
  L.push(add(pts[i], side, -w));
  R.push(add(pts[i], side, w));
 }
 // Pointed root triangle
 if (triArea(pts[0], R[1], L[1]) > 1e-9) {
  f.face([pts[0], R[1], L[1]], matA, [[uOff, vOff], [uOff + halfW, vOff + arc[1]], [uOff - halfW, vOff + arc[1]]]);
 }
 for (let i = 1; i < n - 2; i++) {
  const m = i % 2 ? matB : matA;
  emitQuad(
   f, L[i], R[i], R[i + 1], L[i + 1], m,
   [uOff - halfW, vOff + arc[i]], [uOff + halfW, vOff + arc[i]],
   [uOff + halfW, vOff + arc[i + 1]], [uOff - halfW, vOff + arc[i + 1]]
  );
 }
 // Pointed tip triangle
 if (triArea(L[n - 2], R[n - 2], pts[n - 1]) > 1e-9) {
  f.face([L[n - 2], R[n - 2], pts[n - 1]], matB, [
   [uOff - halfW, vOff + arc[n - 2]],
   [uOff + halfW, vOff + arc[n - 2]],
   [uOff, vOff + arc[n - 1]]
  ]);
 }
}

function buildSurfaceWisps(f) {
 const rand = rngFor(9181);

 // 54 curved overlapping hay locks nestled on the mound surface.
 for (let i = 0; i < 54; i++) {
  const rx = (rand() * 2 - 1) * (CAVITY.xHalf - 0.045);
  const ry = CAVITY.yMin + 0.045 + rand() * (CAVITY.yMax - CAVITY.yMin - 0.090);
  const pd = hypot((rx - POCKET.x) / POCKET.rx, (ry - POCKET.y) / POCKET.ry);
  // Sparse, low wisps inside the muzzle pocket; richer tufts around the pocket and flanks
  if (pd < 0.62 && (i % 4 !== 0)) continue;

  const ang = rand() * PI * 2;
  const len = 0.095 + 0.135 * rand();
  const bend = (rand() - 0.5) * 0.036;
  const arch = (pd < 0.9 ? 0.008 : 0.012 + 0.016 * rand());
  const halfW = 0.0045 + 0.0050 * rand();

  const ca = cos(ang), sa = sin(ang);
  const sx = -sa, sy = ca;
  const pts = [];
  for (let k = 0; k < 4; k++) {
   const u = k / 3;
   const along = (u - 0.5) * len;
   const curve = sin(PI * u) * bend;
   let px = clamp(rx + ca * along + sx * curve, -CAVITY.xHalf + 0.006, CAVITY.xHalf - 0.006);
   let py = clamp(ry + sa * along + sy * curve, CAVITY.yMin + 0.006, CAVITY.yMax - 0.006);
   // Root & tip tuck 6 mm into the hay bed so zero wisps float!
   const lift = k === 0 || k === 3 ? -0.006 : arch * sin(PI * u);
   let pz = hayHeight(px, py) + lift;
   pz = min(pz, muzzleCeiling(px, py) - 0.002);
   pts.push([px, py, pz]);
  }
  const t = clamp(0.38 + 0.50 * rand() - (pd < 0.8 ? 0.14 : 0), 0.15, 0.96);
  const meadow = rand() < 0.25 ? 0.35 + 0.35 * rand() : 0.08;
  hayStrand(f, pts, halfW, hayMat(t, meadow), hayMat(clamp(t + 0.12), meadow), rand() * 3, rand() * 3);
 }

 // 26 fine bent straw stalks catching crisp highlights across the upper mound.
 for (let i = 0; i < 26; i++) {
  const rx = (rand() * 2 - 1) * (CAVITY.xHalf - 0.05);
  const ry = CAVITY.yMin + 0.04 + rand() * (CAVITY.yMax - CAVITY.yMin - 0.08);
  const pd = hypot((rx - POCKET.x) / POCKET.rx, (ry - POCKET.y) / POCKET.ry);
  if (pd < 0.85) continue;

  const ang = rand() * PI * 2;
  const len = 0.08 + 0.10 * rand();
  const elbow = 0.015 + 0.022 * rand();
  const ca = cos(ang), sa = sin(ang);
  const p0 = [
   clamp(rx - ca * len * 0.45, -CAVITY.xHalf + 0.008, CAVITY.xHalf - 0.008),
   clamp(ry - sa * len * 0.45, CAVITY.yMin + 0.008, CAVITY.yMax - 0.008),
   0
  ];
  const p1 = [
   clamp(rx + ca * len * 0.08, -CAVITY.xHalf + 0.008, CAVITY.xHalf - 0.008),
   clamp(ry + sa * len * 0.08, CAVITY.yMin + 0.008, CAVITY.yMax - 0.008),
   0
  ];
  const p2 = [
   clamp(rx + ca * len * 0.55, -CAVITY.xHalf + 0.008, CAVITY.xHalf - 0.008),
   clamp(ry + sa * len * 0.55, CAVITY.yMin + 0.008, CAVITY.yMax - 0.008),
   0
  ];
  p0[2] = min(hayHeight(p0[0], p0[1]) - 0.005, muzzleCeiling(p0[0], p0[1]) - 0.003);
  p1[2] = min(hayHeight(p1[0], p1[1]) + elbow, muzzleCeiling(p1[0], p1[1]) - 0.003);
  p2[2] = min(hayHeight(p2[0], p2[1]) + elbow * 0.35, muzzleCeiling(p2[0], p2[1]) - 0.003);
  const t = 0.58 + 0.36 * rand();
  hayStrand(f, [p0, p1, p2], 0.0024 + 0.0018 * rand(), hayMat(t, 0.05), hayMat(clamp(t + 0.08), 0.05), rand() * 3, rand() * 3);
 }
}

// ---------------------------------------------------------------------------
// 4. Rim-draping wisps (hanging gently over the oak coping rail) & base scatter
// ---------------------------------------------------------------------------
function buildRimDrapesAndScatter(f) {
 const rand = rngFor(6133);
 const [, cy] = MANGER_CENTER;
 const zRim = CAVITY.zRimTop; // 0.428

 // Rim drapes: [edge, posAlong, skew, hangDrop, halfW]
 // Edges: 'far' (-Y), 'near' (+Y, strictly |x|>0.26 clear of horse), 'left' (-X), 'right' (+X)
 const drapes = [
  ['far',  -0.36,  0.03, 0.085, 0.0055],
  ['far',  -0.22, -0.02, 0.068, 0.0045],
  ['far',  -0.05,  0.04, 0.095, 0.0060],
  ['far',   0.09, -0.03, 0.072, 0.0048],
  ['far',   0.26,  0.02, 0.088, 0.0052],
  ['far',   0.39, -0.02, 0.064, 0.0042],
  ['near', -0.37,  0.02, 0.070, 0.0050],
  ['near', -0.28, -0.02, 0.054, 0.0042],
  ['near',  0.31,  0.03, 0.068, 0.0048],
  ['left', -0.14,  0.02, 0.078, 0.0052],
  ['left',  0.06, -0.03, 0.062, 0.0044],
  ['right',-0.12, -0.02, 0.075, 0.0050],
  ['right', 0.11,  0.02, 0.058, 0.0042]
 ];

 for (let i = 0; i < drapes.length; i++) {
  const [edge, u, skew, drop, w] = drapes[i];
  // Outer coping rail bounds: x in [-0.558, +0.558], y in [-2.134, -1.446]
  let p0, p1, p2, p3;
  if (edge === 'far') {
   p0 = [u, -2.01, hayHeight(u, -2.01) - 0.006];
   p1 = [u + skew * 0.4, -2.095, zRim + 0.007];
   p2 = [u + skew * 0.85, -2.143, zRim - 0.006];
   p3 = [u + skew * 1.15, -2.146, zRim - drop];
  } else if (edge === 'near') {
   p0 = [u, -1.565, hayHeight(u, -1.565) - 0.006];
   p1 = [u + skew * 0.4, -1.480, zRim + 0.007];
   p2 = [u + skew * 0.85, -1.437, zRim - 0.006];
   p3 = [u + skew * 1.15, -1.434, zRim - drop];
  } else if (edge === 'left') {
   const py = cy + u;
   p0 = [-0.435, py, hayHeight(-0.435, py) - 0.006];
   p1 = [-0.518, py + skew * 0.4, zRim + 0.007];
   p2 = [-0.567, py + skew * 0.85, zRim - 0.006];
   p3 = [-0.570, py + skew * 1.15, zRim - drop];
  } else {
   const py = cy + u;
   p0 = [0.435, py, hayHeight(0.435, py) - 0.006];
   p1 = [0.518, py + skew * 0.4, zRim + 0.007];
   p2 = [0.567, py + skew * 0.85, zRim - 0.006];
   p3 = [0.570, py + skew * 1.15, zRim - drop];
  }
  const t = 0.48 + 0.38 * rand();
  hayStrand(f, [p0, p1, p2, p3], w, hayMat(t, 0.14), hayMat(clamp(t + 0.1), 0.14), rand() * 3, rand() * 3);
 }

 // Scattered fallen hay wisps on the turf right beside the manger base
 // (strictly within ~0.16 m of the footprint, well clear of horse hooves at y > -0.81).
 const litter = [
  [-0.18, -1.39,  0.35, 0.13],
  [ 0.04, -1.36, -0.52, 0.15],
  [ 0.19, -1.40,  0.88, 0.12],
  [-0.08, -1.42,  0.14, 0.11],
  [-0.60, -1.66,  1.22, 0.14],
  [-0.59, -1.92, -0.78, 0.12],
  [ 0.61, -1.72,  0.96, 0.13],
  [ 0.58, -1.96, -1.15, 0.11],
  [-0.24, -2.18,  0.44, 0.14],
  [ 0.16, -2.17, -0.32, 0.13],
  [ 0.36, -2.15,  0.65, 0.10],
  [-0.02, -2.20, -0.18, 0.12]
 ];
 for (let i = 0; i < litter.length; i++) {
  const [lx, ly, ang, len] = litter[i];
  const ca = cos(ang), sa = sin(ang);
  const w = 0.0040 + 0.0025 * rand();
  const pts = [];
  for (let k = 0; k < 3; k++) {
   const s = (k - 1) * 0.5 * len;
   const px = lx + ca * s, py = ly + sa * s;
   const gz = f.g(px, py);
   // Ends kiss the turf (+3 mm), middle arches lightly (+9 mm) so zero clipping or hovering
   pts.push([px, py, gz + (k === 1 ? 0.009 : 0.003)]);
  }
  const t = 0.34 + 0.38 * rand();
  hayStrand(f, pts, w, hayMat(t, 0.22), hayMat(clamp(t + 0.12), 0.22), rand() * 3, rand() * 3);
 }
}

export function mangerHay(f) {
 const detail = f.detail;
 buildHayBed(f, detail);
 if (detail >= 1) buildFlakes(f, detail);
 if (detail >= 2) {
  buildSurfaceWisps(f);
  buildRimDrapesAndScatter(f);
 }
}
