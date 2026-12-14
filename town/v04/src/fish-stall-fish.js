// Dedicated anatomical fresh-catch lake fish for the boatwright's fish stall
// (quarter-east.js / net). Independent of common lake-fishery.js.
// Uses smooth-normal k.indexed() with continuous per-vertex countershading,
// natural plump girth, subtle resting curvature, and LOD1/LOD2 support.
// Zero extra texture units, zero k.rng() consumption.
const {PI, sin, cos, hypot, abs, max, min, round} = Math;
const TAU = PI * 2;

export function fishHash(a, b, c = 0) {
 let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
 h = Math.imul(h ^ (h >>> 13), 1274126177);
 return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

import {restingFins} from './fish-rays.js';
import {chartNormal} from './craft-chart.js';
export const FISH_BODY_MAT = 'fishScale';

// Plump anatomical lake-fish stations: [x, dorsalDepth, ventralDepth, halfWidth, spineZ].
// Fuller body thickness (~0.66 width:depth) avoids the flattened/sunk look on the stall.
const STATIONS_HI = [
 [-0.345, 0.024, 0.022, 0.015, 0.000], // 0 caudal peduncle
 [-0.268, 0.043, 0.037, 0.027, 0.004], // 1 caudal stock
 [-0.165, 0.075, 0.064, 0.045, 0.009], // 2 adipose / anal flank
 [-0.042, 0.102, 0.088, 0.061, 0.013], // 3 rear-mid back crest
 [ 0.078, 0.112, 0.101, 0.069, 0.012], // 4 fullest shoulder / belly
 [ 0.186, 0.103, 0.093, 0.066, 0.009], // 5 behind gill cover
 [ 0.268, 0.085, 0.078, 0.056, 0.007], // 6 operculum crest
 [ 0.344, 0.062, 0.056, 0.042, 0.004], // 7 cheek / eye
 [ 0.404, 0.038, 0.034, 0.027, 0.002], // 8 snout taper
 [ 0.442, 0.018, 0.016, 0.014, 0.000]  // 9 closed lip
];

const STATIONS_LO = [
 STATIONS_HI[0], STATIONS_HI[2], STATIONS_HI[4], STATIONS_HI[6], STATIONS_HI[8]
];

const NOSE_X = 0.458;
const TAIL_X = -0.354;

function sampleStation(x) {
 const S = STATIONS_HI;
 if (x <= S[0][0]) return S[0];
 if (x >= NOSE_X) return [NOSE_X, 0, 0, 0, 0];
 for (let i = 0; i < S.length - 1; i++) {
  if (x <= S[i + 1][0]) {
   const t = (x - S[i][0]) / (S[i + 1][0] - S[i][0]);
   return [
    x,
    S[i][1] + (S[i + 1][1] - S[i][1]) * t,
    S[i][2] + (S[i + 1][2] - S[i][2]) * t,
    S[i][3] + (S[i + 1][3] - S[i][3]) * t,
    S[i][4] + (S[i + 1][4] - S[i][4]) * t
   ];
  }
 }
 const last = S[S.length - 1], t = (x - last[0]) / (NOSE_X - last[0]);
 return [x, last[1] * (1 - t), last[2] * (1 - t), last[3] * (1 - t), last[4] * (1 - t)];
}

// 4 authentic freshwater lake-fish species palettes (sRGB 0..255 stops for smooth vertex interpolation).
export const SPECIES = {
 lakeTrout: {
  dorsal: [26, 56, 66],
  upper:  [62, 102, 112],
  mid:    [146, 174, 178],
  lower:  [196, 206, 200],
  belly:  [222, 217, 201],
  spot:   [22, 42, 48],
  cheek:  [158, 172, 168],
  finDark:  ['fishFin', '#394c50'],
  jaw:      ['fishFin', '#262d31'],
  eyeSocket: ['fishFin', '#33484e'],
  eyeIris:  ['fishFin', '#8fa09a'],
  eyePupil: ['eyewet', '#0c1014'],
  girth: 1.04,
  depth: 1.02
 },
 silverWhitefish: {
  dorsal: [40, 58, 82],
  upper:  [82, 107, 134],
  mid:    [168, 186, 198],
  lower:  [208, 216, 218],
  belly:  [230, 227, 216],
  spot:   [46, 62, 82],
  cheek:  [178, 188, 196],
  finDark:  ['fishFin', '#444e5c'],
  jaw:      ['fishFin', '#252b33'],
  eyeSocket: ['fishFin', '#3a495c'],
  eyeIris:  ['fishFin', '#9ca8b0'],
  eyePupil: ['eyewet', '#0c1014'],
  girth: 0.96,
  depth: 0.98
 },
 goldenCarp: {
  dorsal: [46, 60, 38],
  upper:  [96, 104, 62],
  mid:    [166, 160, 122],
  lower:  [204, 196, 162],
  belly:  [224, 216, 190],
  spot:   [56, 62, 34],
  cheek:  [176, 152, 108],
  finDark:  ['fishFin', '#544a32'],
  jaw:      ['fishFin', '#322d22'],
  eyeSocket: ['fishFin', '#4b4731'],
  eyeIris:  ['fishFin', '#b49e6b'],
  eyePupil: ['eyewet', '#0e100d'],
  girth: 1.15,
  depth: 1.14
 },
 smelt: {
  dorsal: [44, 66, 86],
  upper:  [98, 126, 146],
  mid:    [186, 200, 208],
  lower:  [218, 224, 224],
  belly:  [234, 232, 224],
  spot:   [58, 78, 96],
  cheek:  [192, 200, 206],
  finDark:  ['fishFin', '#505e6a'],
  jaw:      ['fishFin', '#2c343c'],
  eyeSocket: ['fishFin', '#425564'],
  eyeIris:  ['fishFin', '#aebbc2'],
  eyePupil: ['eyewet', '#0d1115'],
  girth: 0.86,
  depth: 0.86
 }
};

function sectionPoint(st, phi, bendY, bendZ, girth, depth) {
 const [x, hD, hV, w, z0] = st;
 const c = cos(phi), s = sin(phi);
 const widthMod = 1 + 0.14 * c - 0.05 * cos(2 * phi);
 let y = w * girth * s * widthMod;
 // Gentle gravity settling only on the resting lower cheek (y < -0.76*w*girth),
 // preserving full natural plumpness on the exposed upper flank.
 const restFloor = -0.82 * w * girth;
 if (y < restFloor) y = restFloor + (y - restFloor) * 0.35;
 const z = z0 * depth + (c >= 0 ? hD * depth * c : hV * depth * c) + bendZ;
 return [x, y + bendY, z];
}

function vertexTone(sp, x, phi, seed) {
 const c = cos(phi), s = sin(phi);
 // Smooth multi-stop countershading from dorsal ridge (c=+1) to ventral belly (c=-1).
 let rgb;
 if (c > 0.45) rgb = mix3(sp.upper, sp.dorsal, clamp((c - 0.45) / 0.55));
 else if (c > 0.05) rgb = mix3(sp.mid, sp.upper, clamp((c - 0.05) / 0.40));
 else if (c > -0.45) rgb = mix3(sp.lower, sp.mid, clamp((c + 0.45) / 0.50));
 else rgb = mix3(sp.belly, sp.lower, clamp((c + 1.0) / 0.55));

 // Subtle silvery lateral-line shimmer band along mid-flank.
 const latBand = Math.exp(-(((c - 0.02) / 0.22) ** 2)) * clamp((x + 0.30) / 0.50);
 rgb = mix3(rgb, [215, 224, 228], 0.14 * latBand);

 // Subtle organic dorsal mottling / trout speckles along upper flank.
 if (c > 0.20 && x > -0.26 && x < 0.28) {
  const m = sin(x * 34 + seed * 3.1) * cos(phi * 7 - seed * 1.7);
  if (m > 0.25) rgb = mix3(rgb, sp.spot, 0.32 * (m - 0.25) * clamp((c - 0.20) / 0.55));
 }

 // Warm subtle cheek / operculum sheen near head.
 if (x > 0.18 && x < 0.34 && c > -0.45 && c < 0.45) {
  const ch = sin(((x - 0.18) / 0.16) * PI);
  rgb = mix3(rgb, sp.cheek, 0.20 * ch);
 }

 // Slight underside contact occlusion where the resting cheek meets ice / reeds.
 const underShade = s < -0.25 ? 1 - 0.24 * clamp((-s - 0.25) / 0.75) : 1;
 // Subtle tail-end darkening and snout depth.
 const endShade = x < -0.22 ? 0.90 + 0.10 * ((x + 0.35) / 0.13) : 1;
 const f = underShade * endShade;
 return [
  clamp(round(rgb[0] * f), 8, 248),
  clamp(round(rgb[1] * f), 8, 248),
  clamp(round(rgb[2] * f), 8, 248)
 ];
}

function flankSurface(x, zFrac, side, bend, girth, depth, outOffset = 0) {
 const st = sampleStation(x);
 const c = clamp(zFrac, -0.95, 0.95);
 const phi = side > 0 ? Math.acos(c) : TAU - Math.acos(c);
 const [by, bz] = bend(x);
 const p0 = sectionPoint(st, phi, by, bz, girth, depth);
 const dx = 0.012, dphi = 0.08;
 const xA = max(STATIONS_HI[0][0], x - dx), xB = min(NOSE_X - 0.002, x + dx);
 const [byA, bzA] = bend(xA), [byB, bzB] = bend(xB);
 const pA = sectionPoint(sampleStation(xA), phi, byA, bzA, girth, depth);
 const pB = sectionPoint(sampleStation(xB), phi, byB, bzB, girth, depth);
 const pP = sectionPoint(st, phi - dphi, by, bz, girth, depth);
 const pN = sectionPoint(st, phi + dphi, by, bz, girth, depth);
 const n = unit(cross(sub(pB, pA), sub(pN, pP)));
 return {
  pos: [p0[0] + n[0] * outOffset, p0[1] + n[1] * outOffset, p0[2] + n[2] * outOffset],
  normal: n
 };
}

function mapNormal(map, p, n) {
 const eps = 1e-4;
 const o = map(p[0], p[1], p[2]);
 const ux = sub(map(p[0] + eps, p[1], p[2]), o);
 const uy = sub(map(p[0], p[1] + eps, p[2]), o);
 const uz = sub(map(p[0], p[1], p[2] + eps), o);
 const cx = cross(uy, uz), cy = cross(uz, ux), cz = cross(ux, uy);
 return unit([
  cx[0] * n[0] + cy[0] * n[1] + cz[0] * n[2],
  cx[1] * n[0] + cy[1] * n[1] + cz[1] * n[2],
  cx[2] * n[0] + cy[2] * n[1] + cz[2] * n[2]
 ]);
}

function emitFace(k, pts, mat, norms) {
 if (pts.length < 3) return;
 const fn = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
 if (hypot(fn[0], fn[1], fn[2]) < 1e-11) return;
 if (norms) {
  let ax = 0, ay = 0, az = 0;
  for (const n of norms) { ax += n[0]; ay += n[1]; az += n[2]; }
  if (fn[0] * ax + fn[1] * ay + fn[2] * az < 0) {
   pts = [...pts].reverse();
   norms = [...norms].reverse();
  }
 }
 k.face(pts,mat,norms);
}

// Watertight smooth-normal indexed torso with continuous per-vertex countershading.
function buildTorso(k, map, sp, bend, radial, fine, seed) {
 const stations = fine ? STATIONS_HI : STATIONS_LO;
 const R = stations.length;
 const girth = sp.girth, depth = sp.depth;

 const worldRings = [];
 const toneRings = [];
 for (let i = 0; i < R; i++) {
  const st = stations[i];
  const [by, bz] = bend(st[0]);
  const rW = [], rT = [];
  for (let j = 0; j < radial; j++) {
   const phi = j * TAU / radial;
   const cp = sectionPoint(st, phi, by, bz, girth, depth);
   rW.push(map(cp[0], cp[1], cp[2]));
   rT.push(vertexTone(sp, st[0], phi, seed));
  }
  worldRings.push(rW);
  toneRings.push(rT);
 }

 const [byT, bzT] = bend(TAIL_X);
 const tailTip = map(TAIL_X, byT, bzT);
 const [byN, bzN] = bend(NOSE_X);
 const noseTip = map(NOSE_X, byN, bzN);

 const ringNorms = [];
 for (let i = 0; i < R; i++) {
  const row = [];
  for (let j = 0; j < radial; j++) {
   const pPrev = worldRings[i][(j + radial - 1) % radial];
   const pNext = worldRings[i][(j + 1) % radial];
   const tPhi = sub(pNext, pPrev);
   const pA = i === 0 ? tailTip : worldRings[i - 1][j];
   const pB = i === R - 1 ? noseTip : worldRings[i + 1][j];
   const tX = sub(pB, pA);
   row.push(unit(cross(tX, tPhi)));
  }
  ringNorms.push(row);
 }

 const tailN = unit(sub(tailTip, map(stations[0][0], byT, bzT)));
 const noseN = unit(sub(noseTip, map(stations[R - 1][0], byN, bzN)));

 // Pack single indexed mesh for smooth interpolation across all ring seams.
 const pts = [], norms = [], tones = [], tris = [];
 const pushV = (p, n, rgb) => {
  pts.push(p);
  norms.push(n);
  tones.push(rgb[0], rgb[1], rgb[2]);
  return pts.length - 1;
 };

 const tailIdx = pushV(tailTip, tailN, sp.upper);
 const ringIdx = [];
 for (let i = 0; i < R; i++) {
  const row = [];
  for (let j = 0; j < radial; j++) {
   row.push(pushV(worldRings[i][j], ringNorms[i][j], toneRings[i][j]));
  }
  ringIdx.push(row);
 }
 const noseIdx = pushV(noseTip, noseN, sp.upper);

 // Verify winding orientation once against first body quad normal.
 const q0 = worldRings[0][0], q1 = worldRings[1][0], q2 = worldRings[1][1];
 const testN = cross(sub(q1, q0), sub(q2, q0));
 const flip = dot(testN, ringNorms[0][0]) < 0;
 const tri = (a, b, c) => {
  if (flip) tris.push(a, c, b);
  else tris.push(a, b, c);
 };

 // Tail cap
 for (let j = 0; j < radial; j++) {
  const h = (j + 1) % radial;
  tri(tailIdx, ringIdx[0][h], ringIdx[0][j]);
 }
 // Body rings
 for (let i = 0; i < R - 1; i++) {
  for (let j = 0; j < radial; j++) {
   const h = (j + 1) % radial;
   const a = ringIdx[i][j], b = ringIdx[i + 1][j], c = ringIdx[i + 1][h], d = ringIdx[i][h];
   tri(a, b, c);
   tri(a, c, d);
  }
 }
 // Nose cap
 for (let j = 0; j < radial; j++) {
  const h = (j + 1) % radial;
  tri(noseIdx, ringIdx[R - 1][j], ringIdx[R - 1][h]);
 }

 // Unroll each flank from the dorsal ridge. The two sides share
 // coordinates at both seams. Lengths use the actual curved sections
 // in the stall frame so the pattern bends with each individual fish.
 const scale=hypot(...sub(map(1,0,0),map(0,0,0)));
 const metric=8*scale,local=[[metric*(TAIL_X-.195),0]];
 for(let i=0;i<R;i++){
  const ring=worldRings[i],arc=[0];
  for(let j=1;j<=radial/2;j++){
   arc.push(arc[j-1]+hypot(...sub(ring[j],ring[j-1])));
  }
  const mid=arc[radial/2]*.5;
  for(let j=0;j<radial;j++){
   const c=cos(j*TAU/radial);
   const gill=.195+.079*c*c-.018*c;
   local.push([metric*(stations[i][0]-gill),8*(arc[min(j,radial-j)]-mid)]);
  }
 }
 local.push([metric*(NOSE_X-.195),0]);
 k.indexed(pts,FISH_BODY_MAT,chartNormal(k,norms,local),tris,tones);
}

// Cambered 3D fin blade (double-sided with solid root embedded in body).
function finBlade(k, map, roots, tips, halfThickRoot, halfThickTip, camber, mat) {
 const m = roots.length;
 const rowsR = [], rowsL = [];
 for (let i = 0; i < m; i++) {
  const r = roots[i], t = tips[i];
  const mid = [
   r[0] * 0.46 + t[0] * 0.54,
   r[1] * 0.46 + t[1] * 0.54 + camber[i],
   r[2] * 0.46 + t[2] * 0.54
  ];
  const htM = halfThickRoot * 0.56 + halfThickTip * 0.44;
  rowsR.push([
   map(r[0], r[1] + halfThickRoot, r[2]),
   map(mid[0], mid[1] + htM, mid[2]),
   map(t[0], t[1] + halfThickTip, t[2])
  ]);
  rowsL.push([
   map(r[0], r[1] - halfThickRoot, r[2]),
   map(mid[0], mid[1] - htM, mid[2]),
   map(t[0], t[1] - halfThickTip, t[2])
  ]);
 }
 const emitSide = (rows, sign) => {
  for (let i = 0; i < m - 1; i++) {
   for (let q = 0; q < 2; q++) {
    const p0 = rows[i][q], p1 = rows[i + 1][q], p2 = rows[i + 1][q + 1], p3 = rows[i][q + 1];
    const fn = unit(cross(sub(p1, p0), sub(p3, p0)));
    const nOut = sign > 0 ? fn : scl(fn, -1);
    emitFace(k, [p0, p1, p2, p3], mat, [nOut, nOut, nOut, nOut]);
   }
  }
 };
 emitSide(rowsR, 1);
 emitSide(rowsL, -1);
 for (let i = 0; i < m - 1; i++) {
  const a = rowsR[i][2], b = rowsR[i + 1][2], c = rowsL[i + 1][2], d = rowsL[i][2];
  const fn = unit(cross(sub(b, a), sub(d, a)));
  emitFace(k, [a, b, c, d], mat, [fn, fn, fn, fn]);
 }
}

function buildFins(k, map, bend, sp, tailCurl, fine) {
 const d = sp.depth;
 const [byR, bzR] = bend(-0.330);
 const [byT, bzT] = bend(-0.516);
 if (!fine) {
  // LOD1: crisp 2-quad forked caudal + single dorsal fin silhouette.
  finBlade(k, map,
   [[-0.318, byR, bzR + 0.020 * d], [-0.334, byR, bzR]],
   [[-0.510, byT + tailCurl, bzT + 0.116 * d], [-0.418, byT, bzT + 0.005 * d]],
   0.006, 0.0018, [tailCurl * 0.4, 0], sp.finDark);
  finBlade(k, map,
   [[-0.334, byR, bzR], [-0.318, byR, bzR - 0.020 * d]],
   [[-0.418, byT, bzT - 0.005 * d], [-0.504, byT - tailCurl * 0.7, bzT - 0.110 * d]],
   0.006, 0.0018, [0, -tailCurl * 0.3], sp.finDark);
  const sA = sampleStation(-0.11), sB = sampleStation(0.03);
  finBlade(k, map,
   [[-0.11, bend(-0.11)[0], (sA[4] + sA[1] - 0.006) * d + bend(-0.11)[1]],
    [0.03, bend(0.03)[0], (sB[4] + sB[1] - 0.006) * d + bend(0.03)[1]]],
   [[-0.175, bend(-0.175)[0], 0.145 * d + bend(-0.175)[1]],
    [-0.025, bend(-0.025)[0], 0.168 * d + bend(-0.025)[1]]],
   0.005, 0.0015, [0, 0], sp.finDark);
  return;
 }

 restingFins(k,map,bend,sp,tailCurl,sampleStation,flankSurface);
}

function buildHeadDetail(k, map, bend, sp) {
 const g = sp.girth, d = sp.depth;
 // The operculum is shaded directly on the flank by fishScaleLight.
 // Oblique jaw cleft.
 const ja = flankSurface(0.438, -0.02, 1, bend, g, d, 0.0012);
 const jb = flankSurface(0.382, -0.32, 1, bend, g, d, 0.0014);
 const jc = flankSurface(0.376, -0.44, 1, bend, g, d, 0.0009);
 const jd = flankSurface(0.434, -0.14, 1, bend, g, d, 0.0009);
 emitFace(k, [map(...ja.pos), map(...jb.pos), map(...jc.pos), map(...jd.pos)], sp.jaw,
  [ja, jb, jc, jd].map(q => mapNormal(map, q.pos, q.normal)));

 // Natural recessed wet cornea eye.
 const surf = flankSurface(0.342, 0.21, 1, bend, g, d, 0.0010);
 const cPos = surf.pos, nC = surf.normal;
 const t2 = unit(cross(nC, [1, 0, 0]));
 const t1 = cross(t2, nC);
 const r = 0.019, segs = 12;
 const disk = (rad, liftC, liftR, domeTilt, mat) => {
  const center = [cPos[0] + nC[0] * liftC, cPos[1] + nC[1] * liftC, cPos[2] + nC[2] * liftC];
  const cW = map(...center), cN = mapNormal(map, center, nC);
  const ringW = [], ringN = [];
  for (let i = 0; i < segs; i++) {
   const a = i * TAU / segs, ca = cos(a), sa = sin(a);
   const dir = [t1[0] * ca + t2[0] * sa, t1[1] * ca + t2[1] * sa, t1[2] * ca + t2[2] * sa];
   const p = [
    cPos[0] + dir[0] * rad + nC[0] * liftR,
    cPos[1] + dir[1] * rad + nC[1] * liftR,
    cPos[2] + dir[2] * rad + nC[2] * liftR
   ];
   const nl = unit([nC[0] * (1 - domeTilt) + dir[0] * domeTilt, nC[1] * (1 - domeTilt) + dir[1] * domeTilt, nC[2] * (1 - domeTilt) + dir[2] * domeTilt]);
   ringW.push(map(...p));
   ringN.push(mapNormal(map, p, nl));
  }
  for (let i = 0; i < segs; i++) {
   const j = (i + 1) % segs;
   emitFace(k, [cW, ringW[i], ringW[j]], mat, [cN, ringN[i], ringN[j]]);
  }
 };
 disk(r * 1.24, 0.0010, 0.0004, 0.18, sp.eyeSocket);
 disk(r * 0.98, 0.0024, 0.0014, 0.28, sp.eyeIris);
 disk(r * 0.64, 0.0046, 0.0022, 0.44, sp.eyePupil);
}

/**
 * Emit one freshly caught fish lying naturally on a sloped/contoured surface.
 *
 * @param {object} k         craft kit frame
 * @param {function} bedMap  (lx, ly, lz) -> stall-local [x,y,z], where +lz is perpendicular UP from bed
 * @param {object} spec      { x, y, z, length, yaw, roll, arch, species, seed }
 *   - z: height of the resting lower flank above bedMap lz=0 (fish underside sits at z)
 *   - length: full nose-to-tail-tip length in metres (e.g. 0.26..0.60 m)
 *   - yaw: angle in bed plane (rad; 0 = nose toward +lx, dorsal toward -ly; PI = nose toward -lx, dorsal toward +ly)
 *   - roll: slight natural lean around spine (rad; +/-0.22 rad)
 *   - arch: gentle spine C/S curve amplitude in canonical units (e.g. -0.04..+0.04)
 */
export function stallFish(k, bedMap, spec) {
 if (!k.detail) return;
 const fine = k.detail === 2;
 const sp = SPECIES[spec.species] || SPECIES.lakeTrout;
 const length = spec.length || 0.44;
 const scale = length / 0.974;
 const yaw = spec.yaw || 0;
 const roll = spec.roll || 0;
 const arch = spec.arch ?? 0.022;
 const seed = spec.seed || 1;

 // Canonical bottom-most flank rests at fy = -0.069 * girth * 0.86 ~ -0.059 * girth.
 const lowerFlank = 0.058 * sp.girth * scale;
 const baseZ = (spec.z || 0) + lowerFlank;

 const cy = cos(yaw), sy = sin(yaw);
 const cr = cos(roll), sr = sin(roll);

 const bend = fx => {
  const u = (fx + 0.345) / 0.803;
  // Gentle organic C-arch + subtle tail lift so the fish feels supple, not rigid.
  const bendZ = arch * sin(u * PI) + 0.010 * arch * sin(u * TAU);
  // Subtle natural tail rest on bed.
  const bendY = -max(0, (-0.16 - fx) / 0.36) * 0.016;
  return [bendY, bendZ];
 };

 // Right-handed mapping from canonical fish (fx nose, fy up-flank, fz dorsal) into bedMap (lx, ly, lz):
 // At yaw=0, roll=0: lx = +fx, ly = -fz, lz = +fy (det = +1, outward normals guaranteed).
 const map = (fx, fy, fz) => {
  const xS = fx * scale;
  const up = (fy * cr - fz * sr) * scale;
  const across = (-fz * cr - fy * sr) * scale;
  const lx = spec.x + xS * cy - across * sy;
  const ly = spec.y + xS * sy + across * cy;
  const lz = baseZ + up;
  return bedMap(lx, ly, lz);
 };

 const radial = fine ? 16 : 6;
 buildTorso(k, map, sp, bend, radial, fine, seed);
 const tailCurl = (fishHash(seed, 7, 1) - 0.5) * 0.024;
 buildFins(k, map, bend, sp, tailCurl, fine);
 if (fine) {
  buildHeadDetail(k, map, bend, sp);
 }
}
