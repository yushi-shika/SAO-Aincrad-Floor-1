// Shared primitives, palettes, and safe UV-authored straw/rope builders for
// hand-stacked harvest-yard hayricks.
// Uses only existing craft.js material IDs ('rope' k=22, timber, and stone)
// with zero shader/schema/sampler changes.
const {PI, sin, cos, sqrt, hypot, min, max, abs, floor, round, imul} = Math;
export const TAU = PI * 2;

export function rngFor(seed) {
 let s = (seed | 0) || 1;
 return () => ((s = (imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
}

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix3 = (p, a, s, b, t) => [
 p[0] + a[0] * s + b[0] * t,
 p[1] + a[1] * s + b[1] * t,
 p[2] + a[2] * s + b[2] * t
];
export const cross = (a, b) => [
 a[1] * b[2] - a[2] * b[1],
 a[2] * b[0] - a[0] * b[2],
 a[0] * b[1] - a[1] * b[0]
];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = a => {
 const l = 1 / (hypot(a[0], a[1], a[2]) || 1);
 return [a[0] * l, a[1] * l, a[2] * l];
};
export const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x));
export const sstep = (a, b, x) => {
 const t = clamp((x - a) / (b - a));
 return t * t * (3 - 2 * t);
};
export const wrapAngle = a => {
 let d = (a + PI) % TAU;
 if (d < 0) d += TAU;
 return d - PI;
};

function hexToRgb(h) {
 const v = parseInt(h.slice(1), 16);
 return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function rgbToHex(r, g, b) {
 const c = x => max(0, min(255, round(x))).toString(16).padStart(2, '0');
 return '#' + c(r) + c(g) + c(b);
}
export function sampleRamp(ramp, t) {
 const u = clamp(t) * (ramp.length - 1);
 const i = min(ramp.length - 2, floor(u)), f = u - i;
 const a = ramp[i], b = ramp[i + 1];
 return ['rope', rgbToHex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f)];
}
export function sampleSwath(ramp, t) {
 const u = clamp(t) * (ramp.length - 1);
 const i = min(ramp.length - 2, floor(u)), f = u - i;
 const a = ramp[i], b = ramp[i + 1];
 return ['swath', rgbToHex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f)];
}

// Four distinct drying-stack characters keyed deterministically by placement.
// Each ramp begins with a deep shaded-recess stop for course overhangs and
// weighted-rope grooves, rising through damp base straw to sun-bleached wheat.
export const STYLES = [
 {
  // 0: Hero foreground mature golden wheat stack next to Adael
  hScale: 1.03, rScale: 1.00, peakPow: 1.22, bellyZ: .30, capStart: .70, capOver: .058,
  poleH: 2.76, poleR: .050, lean: [.026, -.018], wobble: .042, tierAmp: .036, tiers: 4,
  ropes: 7, ropePhase: .42, ropeStyle: 'girdle', capStyle: 'cone', propPoles: 0,
  ramp: ['#4c3618', '#6c5028', '#8c6a36', '#b2873e', '#cc9f49', '#dcb35c', '#e6c675', '#eed58b'].map(hexToRgb),
  hemp: ['rope', '#997443'], hempDark: ['rope', '#74542d'],
  poleMat: ['cedar', '#765538'], cutMat: ['wood', '#bd9666']
 },
 {
  // 1: Smaller, fresher pale-gold meadow-hay rick with bound topknot cap
  hScale: .96, rScale: 1.02, peakPow: 1.12, bellyZ: .27, capStart: .69, capOver: .050,
  poleH: 2.58, poleR: .045, lean: [-.048, .030], wobble: .052, tierAmp: .040, tiers: 4,
  ropes: 5, ropePhase: .24, ropeStyle: 'low', capStyle: 'knot', propPoles: 0,
  ramp: ['#473c1c', '#64562c', '#82713a', '#a39044', '#bea751', '#d2bc65', '#e0d17d', '#eadb92'].map(hexToRgb),
  hemp: ['rope', '#a28250'], hempDark: ['rope', '#7b6137'],
  poleMat: ['oak', '#6d5238'], cutMat: ['wood', '#bfa072']
 },
 {
  // 2: Older settled amber-russet stack with pinned rain-hood and 2 prop poles
  hScale: 1.07, rScale: .96, peakPow: 1.30, bellyZ: .34, capStart: .72, capOver: .066,
  poleH: 3.02, poleR: .049, lean: [-.036, -.042], wobble: .048, tierAmp: .044, tiers: 5,
  ropes: 8, ropePhase: .18, ropeStyle: 'paired', capStyle: 'pinned', propPoles: 2,
  ramp: ['#432c15', '#604222', '#7f582c', '#a17232', '#bc8a3f', '#cf9f4d', '#ddb664', '#e6c87c'].map(hexToRgb),
  hemp: ['rope', '#87653a'], hempDark: ['rope', '#644726'],
  poleMat: ['walnut', '#5d422e'], cutMat: ['wood', '#ab875c']
 },
 {
  // 3: Rear granary-yard broad-shouldered wheat rick with diamond wind-lacing
  hScale: 1.02, rScale: 1.01, peakPow: 1.16, bellyZ: .32, capStart: .70, capOver: .062,
  poleH: 2.78, poleR: .050, lean: [.030, .036], wobble: .044, tierAmp: .038, tiers: 4,
  ropes: 6, ropePhase: .46, ropeStyle: 'diamond', capStyle: 'hood', propPoles: 1,
  ramp: ['#493317', '#684c26', '#876433', '#ab7f3a', '#c79947', '#d9ae56', '#e4c372', '#edd58a'].map(hexToRgb),
  hemp: ['rope', '#936f40'], hempDark: ['rope', '#6f512c'],
  poleMat: ['cedar', '#705136'], cutMat: ['wood', '#b89263']
 }
];

export const STONES = [
 ['plaster', '#80786d'], ['basalt', '#6c665e'], ['limestone', '#968d7e'],
 ['plaster', '#736c62'], ['limestone', '#8b8274'], ['basalt', '#605b54']
];

export function classifyStyle(x, y, s) {
 if (abs(x + 7.411) < .2 && abs(y + 5.194) < .2) return 0;
 if (abs(x + 11.362) < .2 && abs(y + 7.58) < .2) return 1;
 if (abs(x + 15.010) < .2 && abs(y + 7.11) < .2) return 2;
 if (abs(x - 8.669) < .2 && abs(y - 11.582) < .2) return 3;
 const h = abs(imul(round(x * 31), 73856093) ^ imul(round(y * 31), 19349663) ^ imul(round(s * 100), 83492791));
 return h & 3;
}

// building-surface-uv.js converts any near-rectangular k=22 ('rope') quad into
// a panel (which turns wide faces into planks with random salt and narrow faces
// into plied cord). Straw faces must NEVER take that path, so any quad close to
// passing rectangle() is split into two triangles while keeping authored 2D UVs.
function wouldBePanel(a, b, c, d) {
 const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2];
 const bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
 const u = ax * ax + ay * ay + az * az, v = bx * bx + by * by + bz * bz;
 const short = min(u, v), long = max(u, v);
 if (short < .000010 || long < .00045) return false;
 const ex = c[0] - d[0] - ax, ey = c[1] - d[1] - ay, ez = c[2] - d[2] - az;
 const dp = ax * bx + ay * by + az * bz;
 return ex * ex + ey * ey + ez * ez <= 2.2 * min(.000221, .057 * short) && dp * dp <= 2.2 * .038 * u * v;
}

function foldCos(a, b, c, d) {
 const n1 = cross(sub(b, a), sub(c, a));
 const n2 = cross(sub(c, a), sub(d, a));
 return dot(n1, n2) / (hypot(n1[0], n1[1], n1[2]) * hypot(n2[0], n2[1], n2[2]) || 1);
}

export function strawQuad(f, a, b, c, d, mat, ua, ub, uc, ud) {
 if (foldCos(b, c, d, a) > foldCos(a, b, c, d) + .04) {
  [a, b, c, d, ua, ub, uc, ud] = [b, c, d, a, ub, uc, ud, ua];
 }
 if (wouldBePanel(a, b, c, d)) {
  f.face([a, b, c], mat, ua && [ua, ub, uc]);
  f.face([a, c, d], mat, ua && [ua, uc, ud]);
 } else {
  f.face([a, b, c, d], mat, ua && [ua, ub, uc, ud]);
 }
}

// Continuous helical-plied rope tube. Writes explicit panel-cord UVs
// (w = 512 + 4*ply + halfW with halfW < 0.037) so building-surface-grain.js
// draws seamless oblique twisted rope ply along curved hold-down cords,
// girdles, neck lashings, and stone slings.
export function pliedCord(f, pts, r, mat, n = 4, loop = false, ply = 11) {
 const L = pts.length;
 if (L < 2) return;
 const slot = 512 + 4 * (ply & 127);
 const sinHalf = sin(PI / n);
 let last = null, first = null, prevP = null, side = null, arc = 0;
 let rPrev = 0, rFirst = 0;

 const emitSpan = (ringA, ringB, rA, rB, step) => {
  const w0 = slot + min(.031, max(.0035, rA * sinHalf));
  const w1 = slot + min(.031, max(.0035, rB * sinHalf));
  for (let i = 0; i < n; i++) {
   const t = (i + 1) % n;
   const a = ringA[i], b = ringA[t], c = ringB[t], d = ringB[i];
   const ua = [arc, -w0], ub = [arc, w0], uc = [arc + step, w1], ud = [arc + step, -w1];
   // Split near-rectangular cord quads so alignJoinery never overwrites our
   // continuous arc-length ply UVs with per-segment random seeds.
   if (wouldBePanel(a, b, c, d)) {
    f.face([a, b, c], mat, [ua, ub, uc]);
    f.face([a, c, d], mat, [ua, uc, ud]);
   } else {
    f.face([a, b, c, d], mat, [ua, ub, uc, ud]);
   }
  }
  arc += step;
 };

 for (let j = 0; j < L; j++) {
  const p = pts[j];
  const next = pts[j < L - 1 ? j + 1 : loop ? 0 : j];
  const prev = pts[j ? j - 1 : loop ? L - 1 : j];
  const d = unit(sub(next, prev));
  if (!side) side = abs(d[2]) > .82 ? [1, 0, 0] : [0, 0, 1];
  const u = unit(cross(side, d)), v = cross(d, u);
  side = v;
  const rad = typeof r === 'number' ? r : r[j];
  const q = [];
  for (let i = 0; i < n; i++) {
   const a = TAU * i / n, ca = rad * cos(a), sa = rad * sin(a);
   q.push([p[0] + ca * u[0] + sa * v[0], p[1] + ca * u[1] + sa * v[1], p[2] + ca * u[2] + sa * v[2]]);
  }
  if (last) {
   emitSpan(last, q, rPrev, rad, hypot(p[0] - prevP[0], p[1] - prevP[1], p[2] - prevP[2]));
  } else {
   first = q; rFirst = rad;
  }
  last = q; prevP = p; rPrev = rad;
 }
 if (loop) {
  emitSpan(last, first, rPrev, rFirst, hypot(pts[0][0] - prevP[0], pts[0][1] - prevP[1], pts[0][2] - prevP[2]));
 } else if (n >= 4) {
  // Emit caps as triangles with non-panel UVs so ends stay clean.
  for (let i = 1; i < n - 1; i++) {
   f.face([first[0], first[i + 1], first[i]], mat, [[0, 0], [.02, 0], [.01, .02]]);
   f.face([last[0], last[i], last[i + 1]], mat, [[0, 0], [.02, 0], [.01, .02]]);
  }
 }
}

// Irregular faceted fieldstone (uses mineral scanFace texture automatically).
export function fieldStone(f, cx, cy, cz, rx, ry, rz, mat, seed, detail = 2) {
 const rand = rngFor(seed);
 const n = detail > 1 ? 5 : 4;
 const raw = [];
 for (let i = 0; i < n; i++) {
  const a = TAU * i / n + (rand() - .5) * .28;
  const rr = .82 + .30 * rand();
  raw.push([rx * rr * cos(a), ry * rr * sin(a), (rand() - .5) * rz * .26]);
 }
 const ringAt = (zf, rf, jf) => raw.map(([u, v, h0]) => [cx + u * rf, cy + v * rf, cz + zf * rz + h0 * jf]);
 const bot = ringAt(-1, .56, .35);
 const top = ringAt(1, .52, .45);
 if (detail > 1) {
  const lo = ringAt(-.30, .98, .65), hi = ringAt(.36, .94, .75);
  for (let i = 0; i < n; i++) {
   const t = (i + 1) % n;
   f.face([bot[i], bot[t], lo[t], lo[i]], mat);
   f.face([lo[i], lo[t], hi[t], hi[i]], mat);
   f.face([hi[i], hi[t], top[t], top[i]], mat);
  }
 } else {
  const mid = ringAt(.05, 1, .55);
  for (let i = 0; i < n; i++) {
   const t = (i + 1) % n;
   f.face([bot[i], bot[t], mid[t], mid[i]], mat);
   f.face([mid[i], mid[t], top[t], top[i]], mat);
  }
 }
 f.face(top, mat);
 f.face([...bot].reverse(), mat);
}

// Multi-segment bent/folded hanging straw lock (4 points: tucked root -> arched
// shoulder -> bent knee -> feathered tip). Explicit physical-meter 2D UVs run
// along the curved lock so swathLight stalks match the body scale seamlessly.
export function foldedLock(f, p0, p1, p2, p3, w1, w2, sideDir, matTop, matBot, ux, uy) {
 const s = unit(sideDir);
 const l1 = add(p1, s, -w1), r1 = add(p1, s, w1);
 const l2 = add(p2, s, -w2), r2 = add(p2, s, w2);
 const d01 = hypot(...sub(p1, p0)), d12 = hypot(...sub(p2, p1)), d23 = hypot(...sub(p3, p2));
 const y1 = uy + d01, y2 = y1 + d12, y3 = y2 + d23;
 // Physical-meter cross-grain UV (1:1 with swathLight stalk scale).
 const x1 = w1, x2 = w2;
 f.face([l1, r1, p0], matTop, [[ux - x1, y1], [ux + x1, y1], [ux, uy]]);
 strawQuad(f, l2, r2, r1, l1, matBot, [ux - x2, y2], [ux + x2, y2], [ux + x1, y1], [ux - x1, y1]);
 f.face([p3, r2, l2], matBot, [[ux, y3], [ux + x2, y2], [ux - x2, y2]]);
}

// Slender snapped/bent straw stalk (3 points: root -> bend -> tip, 3 triangles).
export function bentStalk(f, p0, p1, p2, w0, w1, sideDir, matA, matB, ux, uy) {
 const s = unit(sideDir);
 const rL = add(p0, s, -w0), rR = add(p0, s, w0);
 const mL = add(p1, s, -w1), mR = add(p1, s, w1);
 const d01 = hypot(...sub(p1, p0)), d12 = hypot(...sub(p2, p1));
 const x0 = w0, x1 = w1;
 strawQuad(f, rL, rR, mR, mL, matA, [ux - x0, uy], [ux + x0, uy], [ux + x1, uy + d01], [ux - x1, uy + d01]);
 f.face([mL, mR, p2], matB, [[ux - x1, uy + d01], [ux + x1, uy + d01], [ux, uy + d01 + d12]]);
}

// Three-sided spindle wheat ear with cross-grain swath UV orientation so the
// straw shader breaks the head into golden spikelets (6 triangles).
export function wheatEar(f, base, dir, len, rad, droop, ramp, t, rand) {
 const Z = [0, 0, 1];
 let u1 = cross(dir, Z);
 u1 = hypot(u1[0], u1[1], u1[2]) < .18 ? [1, 0, 0] : unit(u1);
 const u2 = cross(u1, dir);
 const mid = mix3(base, dir, len * .40, Z, -droop * len * .16);
 const tip = mix3(base, dir, len, Z, -droop * len);
 const m0 = add(mid, u2, rad * .86);
 const m1 = mix3(mid, u1, -rad * .86, u2, -rad * .48);
 const m2 = mix3(mid, u1, rad * .86, u2, -rad * .48);
 const ph = rand() * 8, yy = rand() * 5;
 const x1 = ph + len * .45, x2 = ph + len;
 const cHi = sampleSwath(ramp, clamp(t + .12));
 const cMd = sampleSwath(ramp, clamp(t));
 const cLo = sampleSwath(ramp, clamp(t - .18));
 strawQuad(f, m0, tip, m1, base, cHi, [x1, yy + rad], [x2, yy], [x1, yy - rad], [ph, yy]);
 strawQuad(f, m1, tip, m2, base, cLo, [x1, yy + rad], [x2, yy], [x1, yy - rad], [ph, yy]);
 strawQuad(f, m2, tip, m0, base, cMd, [x1, yy + rad], [x2, yy], [x1, yy - rad], [ph, yy]);
}
