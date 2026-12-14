// Metric construction helpers for the western verge mowing clearing.
// Self-contained joinery, terrain-normal conforming swaths, rooted grass
// tufts, weathered cobbles, woven willow basket, and stoneware jug.
// No metal blades, no signage, no lettering. Dimensions in metres.
const {PI, sin, cos, hypot, min, max, abs, floor, sqrt, atan2} = Math;
export const tau = 2 * PI;
export const sides = [-1, 1];

export const C = {
 ash: ['wood', '#c49b68'],
 pine: ['wood', '#b5875c'],
 cut: ['wood', '#cfa872'],
 oak: ['oak', '#7f5739'],
 oldOak: ['oak', '#6a5343'],
 weathered: ['cedar', '#8c7762'],
 bark: ['cedar', '#664a38'],
 charred: ['walnut', '#433329'],
 willow: ['wood', '#ae8552'],
 hemp: ['rope', '#bfa06b'],
 cord: ['rope', '#d7bd8a'],
 twine: ['rope', '#975237'],
 darkCord: ['rope', '#7d5a3b'],
 linen: ['linen', '#e6d7b4'],
 linenEdge: ['linen', '#8e6a47'],
 clay: ['clay', '#a66549'],
 glaze: ['clay', '#7a523e'],
 salt: ['lime', '#dfd0b5'],
 cork: ['wood', '#9f7852'],
 stoneA: ['limestone', '#b6a890'],
 stoneB: ['plaster', '#978b78'],
 stoneC: ['basalt', '#766f65'],
 mossA: ['moss', '#6c793a'],
 mossB: ['moss', '#7e8846'],
 lichen: ['moss', '#a5a270']
};

export const HAY_TONES = [
 '#8f7539', '#a38741', '#b7984b', '#c9ab5b', '#d7be6e', '#9a8645', '#7e733b'
].map(h => ['rope', h]);

export const SWATH_TONES = [
 '#7d7a3c', '#928842', '#a89448', '#bc9f52', '#ceb465', '#877f40'
].map(h => ['leaves', h]);

export const TURF_TONES = [
 '#566a28', '#687930', '#798537', '#8b8e3e', '#62732c'
].map(h => ['leaves', h]);

export const lod = (k, far, mid, near) => (k.detail === 2 ? near : k.detail ? mid : far);
export const seat = (k, x, y, turn = 0) => k.frame(x, y, k.g(x, y), turn);

export function random(seed) {
 let s = seed | 0;
 return () => ((s = (Math.imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
}

export function groundMin(k, x, y, rx, ry) {
 let lo = k.g(x, y);
 for (const u of [-rx, 0, rx]) {
  for (const v of [-ry, 0, ry]) lo = min(lo, k.g(x + u, y + v));
 }
 return lo;
}

export function groundMax(k, x, y, rx, ry) {
 let hi = k.g(x, y);
 for (const u of [-rx, 0, rx]) {
  for (const v of [-ry, 0, ry]) hi = max(hi, k.g(x + u, y + v));
 }
 return hi;
}

// Local terrain gradient and unit surface normal in frame k.
export function terrainNormal(k, x, y, step = 0.28) {
 const gx = (k.g(x + step, y) - k.g(x - step, y)) / (2 * step);
 const gy = (k.g(x, y + step) - k.g(x, y - step)) / (2 * step);
 const inv = 1 / hypot(gx, gy, 1);
 return {gx, gy, n: [-gx * inv, -gy * inv, inv]};
}

export function ring(n, fn) {
 const out = [];
 for (let i = 0; i < n; i++) out.push(fn(i * tau / n, i));
 return out;
}

export function join(k, a, b, mat) {
 const n = a.length;
 for (let i = 0; i < n; i++) {
  const j = (i + 1) % n;
  k.face([a[i], a[j], b[j], b[i]], typeof mat === 'function' ? mat(i) : mat);
 }
}

export function strip(k, a, b, c, d, mat) {
 k.face([a, b, c], mat);
 k.face([c, d, a], mat);
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
 a[1] * b[2] - a[2] * b[1],
 a[2] * b[0] - a[0] * b[2],
 a[0] * b[1] - a[1] * b[0]
];
const unit = v => {
 const s = 1 / (hypot(...v) || 1);
 return [v[0] * s, v[1] * s, v[2] * s];
};

// Swept tube along 3D polyline without internal end caps.
export function tube(k, pts, r, mat = C.hemp, n = 5, closed = false) {
 const L = pts.length;
 if (L === 2 && !closed) {
  k.rod(pts[0], pts[1], typeof r === 'number' ? r : r[0], mat, n, typeof r === 'number' ? r : r[1]);
  return;
 }
 let prev, first, side;
 for (let i = 0; i < L; i++) {
  const p = pts[i];
  const a = pts[i > 0 ? i - 1 : closed ? L - 1 : i];
  const b = pts[i < L - 1 ? i + 1 : closed ? 0 : i];
  const t = unit(sub(b, a));
  if (!side) side = abs(t[2]) > 0.85 ? [1, 0, 0] : [0, 0, 1];
  const u = unit(cross(side, t));
  const v = cross(t, u);
  side = v;
  const rad = typeof r === 'number' ? r : r[i];
  const row = ring(n, ang => {
   const ca = rad * cos(ang), sa = rad * sin(ang);
   return [p[0] + ca * u[0] + sa * v[0], p[1] + ca * u[1] + sa * v[1], p[2] + ca * u[2] + sa * v[2]];
  });
  if (prev) join(k, prev, row, mat);
  else first = row;
  prev = row;
 }
 if (closed) join(k, prev, first, mat);
 else if (n >= 4) {
  k.face(first, mat);
  k.face(prev, mat);
 }
}

export function hoop(k, x, y, z, rx, ry, r, mat = C.hemp, axis = 'z', n = 12) {
 const pts = [];
 for (let i = 0; i < n; i++) {
  const a = tau * i / n, u = rx * cos(a), v = ry * sin(a);
  pts.push(axis === 'z' ? [x + u, y + v, z] : axis === 'x' ? [x, y + u, z + v] : [x + u, y, z + v]);
 }
 tube(k, pts, r, mat, k.detail === 2 ? 5 : 4, true);
}

// Turned rotational vessel (stoneware jug, cork stopper, wooden toggle).
export function lathe(k, x, y, z, steps, n, axis = 'z') {
 let prev, r0 = 0;
 for (const [h, r, mat] of steps) {
  const row = [];
  for (let i = 0; i < n; i++) {
   const a = i * tau / n, ca = cos(a) * r, sa = sin(a) * r;
   row.push(axis === 'z' ? [x + ca, y + sa, z + h] : axis === 'y' ? [x + ca, y + h, z + sa] : [x + h, y + ca, z + sa]);
  }
  if (prev) {
   for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!r) k.face([prev[i], prev[j], row[i]], mat);
    else if (!r0) k.face([prev[i], row[j], row[i]], mat);
    else k.face([prev[i], prev[j], row[j], row[i]], mat);
   }
  }
  prev = row;
  r0 = r;
 }
}

// Multi-turn hemp rope lashing around a timber joint.
export function lash(k, x, y, z, rad, turns = 3, phase = 0, axis = 'x') {
 if (k.detail < 2) return;
 const pts = [];
 const total = turns * 10;
 for (let i = 0; i <= total; i++) {
  const a = (i / 10) * tau + phase;
  const shift = (i / total - 0.5) * 0.048 + 0.004 * sin(a * 2);
  const c = rad * cos(a), s = rad * sin(a);
  pts.push(axis === 'x' ? [x + shift, y + c, z + s] : axis === 'y' ? [x + c, y + shift, z + s] : [x + c, y + s, z + shift]);
 }
 tube(k, pts, 0.0085, C.hemp, 4);
}

// Oak treenail peg (square-chamfered or round dowel protruding from a mortise).
export function treenail(k, a, b, r = 0.012, mat = C.cut) {
 if (k.detail < 2) return;
 k.rod(a, b, r, mat, 6, r * 0.88);
}

// Faceted weathered fieldstone, seated into ground and tilted along terrain slope.
export function cobble(k, x, y, baseZ, w, d, h, mat, seed, yaw = 0) {
 const rand = random(seed);
 const n = k.detail === 2 ? 7 : 5;
 const {gx, gy} = terrainNormal(k, x, y, 0.25);
 const ca = cos(yaw), sa = sin(yaw);
 const raw = ring(n, a => {
  const ang = a + (rand() - 0.5) * 0.24;
  const rx = 0.5 * w * (0.86 + 0.24 * rand()) * cos(ang);
  const ry = 0.5 * d * (0.86 + 0.24 * rand()) * sin(ang);
  const u = rx * ca + ry * sa, v = -rx * sa + ry * ca;
  return [u, v, (rand() - 0.5) * 0.14 * h];
 });
 const tier = (f, scale, j) => raw.map(([u, v, dz]) => [
  x + u * scale, y + v * scale, baseZ + f * h + dz * j + (u * gx + v * gy) * 0.65
 ]);
 const lo = tier(0, 0.96, 0.35), top = tier(1, 0.78, 0.85);
 if (k.detail === 2) {
  const mid = tier(0.68, 1.0, 0.55);
  join(k, lo, mid, mat);
  join(k, mid, top, mat);
 } else {
  join(k, lo, top, mat);
 }
 k.face(top, mat);
}

// Damp moss cushion hugging shaded stone or timber seam.
export function mossPad(k, x, y, z, rx, ry, rz, seed, turn = 0) {
 if (!k.detail) return;
 const mat = (seed & 1) ? C.mossA : C.mossB;
 k.ellipsoid(x, y, z, rx, ry, rz, mat, k.detail === 2 ? 7 : 5, 2, turn);
}

// Rooted encroaching meadow-grass tuft (no flat billboards; individual bent blades).
export function grassTuft(k, x, y, h = 0.28, seed = 1, count = 13) {
 if (k.detail < 2) return;
 const rand = random(seed + 4391);
 const z = k.g(x, y) - 0.025;
 for (let i = 0; i < count; i++) {
  const a = tau * rand(), ca = cos(a), sa = sin(a);
  const reach = h * (0.28 + 0.58 * rand());
  const bh = h * (0.48 + 0.62 * rand());
  const bw = h * (0.024 + 0.032 * rand());
  const tone = TURF_TONES[floor(rand() * TURF_TONES.length)];
  const mid = [x + ca * reach * 0.42, y + sa * reach * 0.42, z + bh * 0.66];
  const tip = [x + ca * reach + 0.04 * h, y + sa * reach, z + bh];
  const l0 = [x - sa * bw * 0.5, y + ca * bw * 0.5, z];
  const r0 = [x + sa * bw * 0.5, y - ca * bw * 0.5, z];
  const l1 = [mid[0] - sa * bw, mid[1] + ca * bw, mid[2]];
  const r1 = [mid[0] + sa * bw, mid[1] - ca * bw, mid[2]];
  k.face([l0, r0, r1, l1], tone);
  k.face([l1, r1, tip], i % 4 === 0 ? SWATH_TONES[2] : tone);
 }
}

// Woven willow carrying basket with twin bent handles and overflowing cut grass.
export function grassBasket(k, x, y, z, r = 0.28, h = 0.35, seed = 701) {
 const fine = k.detail === 2;
 if (!k.detail) {
  k.post(x, y, z, h, r * 0.74, C.willow, 6, r);
  k.ellipsoid(x, y, z + h * 0.92, r * 0.92, r * 0.92, 0.13, HAY_TONES[2], 6, 2);
  return;
 }
 if (!fine) {
  k.post(x, y, z, h, r * 0.74, C.willow, 10, r);
  hoop(k, x, y, z + h, r, r, 0.02, C.darkCord, 'z', 10);
  k.ellipsoid(x, y, z + h * 0.92, r * 0.95, r * 0.92, 0.14, HAY_TONES[2], 8, 3);
  return;
 }
 const n = 18, rows = 9;
 const pt = (j, t, dr = 0) => {
  const a = tau * j / n;
  const s = r * (0.72 + 0.28 * t + 0.06 * sin(PI * t)) + dr;
  return [x + s * cos(a), y + s * sin(a), z + h * t];
 };
 k.post(x, y, z, h * 0.84, r * 0.70, C.darkCord, 10, r * 0.93);
 k.post(x, y, z + h * 0.84, 0.012, r * 0.93, C.charred, 12);
 for (let j = 0; j < n; j++) {
  tube(k, [pt(j, 0), pt(j, 0.5), pt(j, 1.0)], 0.011, j % 3 ? C.willow : C.ash, 4);
  for (let t = 0; t < rows; t++) {
   const h0 = t / rows, h1 = (t + 0.92) / rows;
   const w = (j + t) % 2 ? 0.013 : -0.008;
   strip(k, pt(j, h0, w), pt(j + 1, h0, -w + 0.005), pt(j + 1, h1, -w + 0.005), pt(j, h1, w), t % 3 === 1 ? C.cord : C.hemp);
  }
 }
 hoop(k, x, y, z + 0.015, r * 0.73, r * 0.73, 0.019, C.darkCord, 'z', n);
 hoop(k, x, y, z + h, r, r, 0.022, C.darkCord, 'z', n);
 for (const s of sides) {
  const arch = [];
  for (let i = 0; i <= 8; i++) {
   const f = i / 8;
   arch.push([x + s * r * (0.91 + 0.08 * sin(PI * f)), y + r * 0.34 * cos(PI * f), z + h + 0.12 * sin(PI * f)]);
  }
  tube(k, arch, 0.017, C.cord, 4);
 }
 // Overflowing cut meadow grass mound + loose stalks spilling over one rim.
 k.ellipsoid(x, y, z + h * 0.94, r * 0.92, r * 0.88, 0.14, HAY_TONES[2], 10, 4);
 const rand = random(seed);
 for (let i = 0; i < 38; i++) {
  const a = tau * i / 38 + (rand() - 0.5) * 0.16;
  const r0 = r * (0.22 + 0.62 * rand());
  const spill = cos(a - 0.4) > 0.25 ? 0.16 * rand() : 0.04 * rand();
  const bx = x + r0 * cos(a), by = y + r0 * sin(a), bz = z + h * 0.88 + 0.08 * rand();
  const tx = x + (r + 0.06 + spill) * cos(a + 0.12), ty = y + (r + 0.06 + spill) * sin(a + 0.12);
  const tz = z + h + 0.12 - spill * 0.9 + 0.05 * rand();
  const bw = 0.011;
  const tone = i % 3 === 0 ? SWATH_TONES[1] : HAY_TONES[1 + (i % 5)];
  k.face([
   [bx - bw * sin(a), by + bw * cos(a), bz],
   [bx + bw * sin(a), by - bw * cos(a), bz],
   [tx, ty, tz]
  ], tone);
 }
}

// Stoneware water jug with loop handle, wooden/cork stopper, and tied hemp neck-loop.
export function waterJug(k, x, y, z, w = 0.095, h = 0.25) {
 if (!k.detail) {
  k.post(x, y, z, h, w * 0.82, C.clay, 6, w * 0.55);
  return;
 }
 if (k.detail === 1) {
  lathe(k, x, y, z, [
   [0, 0], [0, 0.68 * w, C.glaze], [0.42 * h, w, C.clay], [0.78 * h, 0.44 * w, C.clay],
   [0.95 * h, 0.48 * w, C.salt], [0.96 * h, 0.30 * w, C.cork], [1.08 * h, 0.26 * w, C.cork], [1.08 * h, 0, C.cork]
  ], 8);
  return;
 }
 lathe(k, x, y, z, [
  [0, 0], [0, 0.64 * w, C.charred], [0.05 * h, 0.72 * w, C.glaze], [0.22 * h, 0.92 * w, C.clay],
  [0.46 * h, w, C.clay], [0.64 * h, 0.90 * w, C.clay], [0.70 * h, 0.82 * w, C.salt],
  [0.82 * h, 0.44 * w, C.glaze], [0.92 * h, 0.42 * w, C.glaze], [0.98 * h, 0.50 * w, C.salt],
  [1.0 * h, 0.34 * w, C.salt], [0.96 * h, 0.31 * w, C.cork], [1.09 * h, 0.28 * w, C.cork], [1.09 * h, 0, C.cork]
 ], 14);
 tube(k, [
  [0.42, 0.88], [0.76, 0.93], [1.06, 0.88], [1.22, 0.74], [1.14, 0.58], [0.90, 0.50]
 ].map(([u, v]) => [x + w * u, y, z + h * v]), w * 0.095, C.glaze, 5);
 hoop(k, x, y, z + h * 0.86, w * 0.46, w * 0.46, 0.006, C.hemp, 'z', 10);
}

// Bound meadow-grass sheaf (upright or gently slumped into the grass).
export function meadowSheaf(k, x, y, h = 0.86, w = 0.26, tiltX = 0.08, tiltY = 0, seed = 31) {
 const f = seat(k, x, y);
 const rand = random(seed);
 const near = k.detail === 2;
 const n = near ? 14 : k.detail === 1 ? 9 : 6;
 const tie = 0.62 * h;
 const pt = (j, t, rScale, dx = 0, dy = 0) => {
  const a = tau * j / n;
  return [
   cos(a) * w * rScale + tiltX * t + dx,
   sin(a) * w * rScale + tiltY * t + dy,
   t === 0 ? f.g(cos(a) * w * rScale, sin(a) * w * rScale) - 0.035 : h * t
  ];
 };
 const row0 = ring(n, (_, j) => pt(j, 0, 0.88 + 0.14 * rand()));
 const row1 = ring(n, (_, j) => pt(j, 0.34, 0.80 + 0.12 * rand()));
 const row2 = ring(n, (_, j) => pt(j, 0.62, 0.42));
 const row3 = ring(n, (_, j) => pt(j, 0.96 + 0.08 * rand(), 0.62 + 0.10 * rand()));
 const col = i => HAY_TONES[1 + ((i * 3 + seed) % 5)];
 if (!k.detail) {
  join(f, row0, row2, col);
  join(f, row2, row3, col);
  f.face(row3, HAY_TONES[4]);
  return;
 }
 join(f, row0, row1, col);
 join(f, row1, row2, col);
 join(f, row2, row3, col);
 f.face(row3, HAY_TONES[3]);
 // Waist binding twine (hemp + muted madder tie-cord).
 hoop(f, tiltX * 0.62, tiltY * 0.62, tie, w * 0.45, w * 0.45, near ? 0.014 : 0.02, C.twine, 'z', near ? 12 : 8);
 if (near) {
  hoop(f, tiltX * 0.62, tiltY * 0.62, tie - 0.024, w * 0.47, w * 0.47, 0.012, C.hemp, 'z', 12);
  hoop(f, tiltX * 0.62, tiltY * 0.62, tie + 0.024, w * 0.47, w * 0.47, 0.012, C.hemp, 'z', 12);
  // Loose flared stalks + knot tails
  const kx = tiltX * 0.62 + w * 0.47, ky = tiltY * 0.62;
  f.ellipsoid(kx, ky, tie, 0.026, 0.022, 0.022, C.twine, 6, 3);
  f.rod([kx, ky, tie], [kx + 0.04, ky - 0.05, tie - 0.09], 0.009, C.twine, 4, 0.004);
  f.rod([kx, ky, tie], [kx + 0.05, ky + 0.04, tie - 0.11], 0.009, C.hemp, 4, 0.004);
  for (let i = 0; i < 34; i++) {
   const a = tau * i / 34 + (rand() - 0.5) * 0.14;
   const ca = cos(a), sa = sin(a);
   const rBase = w * (0.80 + 0.18 * rand());
   const p0 = [ca * rBase, sa * rBase, f.g(ca * rBase, sa * rBase) - 0.02];
   const p1 = [ca * w * 0.46 + tiltX * 0.62, sa * w * 0.46 + tiltY * 0.62, tie];
   const topH = h * (0.94 + 0.15 * rand());
   const p2 = [ca * w * (0.64 + 0.16 * rand()) + tiltX, sa * w * (0.64 + 0.16 * rand()) + tiltY, topH];
   const bw = 0.011;
   const m = i % 4 === 0 ? SWATH_TONES[2] : HAY_TONES[1 + floor(rand() * 5)];
   f.face([[p0[0] - sa * bw, p0[1] + ca * bw, p0[2]], [p0[0] + sa * bw, p0[1] - ca * bw, p0[2]],
    [p1[0] + sa * bw * 0.7, p1[1] - ca * bw * 0.7, p1[2]], [p1[0] - sa * bw * 0.7, p1[1] + ca * bw * 0.7, p1[2]]], m);
   f.face([[p1[0] - sa * bw * 0.7, p1[1] + ca * bw * 0.7, p1[2]], [p1[0] + sa * bw * 0.7, p1[1] - ca * bw * 0.7, p1[2]], p2], m);
  }
 }
}

// Curved mown-grass windrow conforming to local terrain height & normal at every step.
// Strictly kept <= 0.145 m above local ground so walkers cross freely without snagging.
export function mownSwath(k, spinePts, halfW = 0.44, ridgeH = 0.12, seed = 101) {
 if (!k.detail) return;
 const fine = k.detail === 2;
 const rand = random(seed);
 // Subdivide spine to ~0.48 m intervals (detail 2) or ~0.90 m (detail 1).
 const dense = [];
 for (let i = 1; i < spinePts.length; i++) {
  const [ax, ay] = spinePts[i - 1], [bx, by] = spinePts[i];
  const seg = hypot(bx - ax, by - ay);
  const steps = max(1, Math.round(seg / (fine ? 0.48 : 0.90)));
  for (let s = (i === 1 ? 0 : 1); s <= steps; s++) {
   const f = s / steps;
   dense.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
  }
 }
 const L = dense.length;
 const profiles = [];
 for (let i = 0; i < L; i++) {
  const [x, y] = dense[i];
  const prev = dense[max(0, i - 1)], next = dense[min(L - 1, i + 1)];
  const tLen = hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
  const tx = (next[0] - prev[0]) / tLen, ty = (next[1] - prev[1]) / tLen;
  const sx = -ty, sy = tx; // perpendicular right in XY
  const taper = min(1, (i + 0.4) / 2.2, (L - 1 - i + 0.4) / 2.2);
  const {n} = terrainNormal(k, x, y, 0.30);
  const w = halfW * (0.62 + 0.38 * taper) * (0.90 + 0.18 * sin(i * 1.7 + seed));
  const h = min(0.132, ridgeH * (0.45 + 0.55 * taper) * (0.88 + 0.22 * cos(i * 1.3 + seed)));
  // 5-point arch cross-section seated -0.028 m into real terrain on both flanks.
  const frac = [-1, -0.52, 0, 0.52, 1];
  const lift = [-0.028, h * 0.72, h, h * 0.68, -0.028];
  const row = [];
  for (let c = 0; c < 5; c++) {
   const px = x + sx * w * frac[c] + n[0] * max(0, lift[c]);
   const py = y + sy * w * frac[c] + n[1] * max(0, lift[c]);
   const pz = k.g(px, py) + lift[c] * n[2];
   row.push([px, py, pz]);
  }
  profiles.push({row, x, y, tx, ty, sx, sy, w, h, taper, n});
 }
 // Loft windrow volume
 for (let i = 1; i < L; i++) {
  const A = profiles[i - 1].row, B = profiles[i].row;
  for (let c = 0; c < 4; c++) {
   const tone = c === 1 || c === 2 ? SWATH_TONES[(i + c + seed) % 5] : SWATH_TONES[0];
   k.face([A[c], A[c + 1], B[c + 1], B[c]], tone);
  }
 }
 // Tapered end caps
 const cap = (row, flip) => {
  const m = [row[2][0], row[2][1], k.g(row[2][0], row[2][1]) - 0.02];
  for (let c = 0; c < 4; c++) {
   k.face(flip ? [row[c + 1], row[c], m] : [row[c], row[c + 1], m], SWATH_TONES[1]);
  }
 };
 cap(profiles[0].row, true);
 cap(profiles[L - 1].row, false);

 // Detail 2: combed loose cut stalks along the windrow & short flat-cut stubble on the mown margin.
 if (!fine) return;
 for (let i = 0; i < L; i++) {
  const p = profiles[i];
  // Combed stalks draping slightly over the ridge (strictly <= 0.145 m above local ground).
  for (let j = 0; j < 7; j++) {
   const off = (rand() - 0.5) * 1.45 * p.w;
   const along = (rand() - 0.5) * 0.42;
   const bx = p.x + p.sx * off + p.tx * along;
   const by = p.y + p.sy * off + p.ty * along;
   const bz = k.g(bx, by) + p.h * max(0.05, 1 - (off / (p.w * 1.05)) ** 2) * 0.82;
   const len = 0.16 + 0.14 * rand();
   const ang = atan2(p.ty, p.tx) + (rand() - 0.5) * 0.85;
   const ex = bx + len * cos(ang), ey = by + len * sin(ang);
   const ez = min(k.g(ex, ey) + 0.142, bz + (rand() - 0.35) * 0.055);
   const bw = 0.011;
   const tone = j % 3 === 0 ? HAY_TONES[2 + (j % 3)] : SWATH_TONES[1 + (j % 4)];
   k.face([
    [bx - bw * sin(ang), by + bw * cos(ang), bz],
    [bx + bw * sin(ang), by - bw * cos(ang), bz],
    [ex, ey, ez]
   ], tone);
  }
  // Short cut grass stubble flanking the mown swath (6..11 cm tall, flat-cut tops).
  for (let s = 0; s < 5; s++) {
   const side = s % 2 ? 1 : -1;
   const off = side * (p.w * 0.92 + 0.08 + 0.24 * rand());
   const along = (rand() - 0.5) * 0.46;
   const bx = p.x + p.sx * off + p.tx * along;
   const by = p.y + p.sy * off + p.ty * along;
   const bz = k.g(bx, by) - 0.012;
   const sh = 0.065 + 0.048 * rand();
   const lean = 0.025 + 0.03 * rand();
   const bw = 0.010;
   const tone = s % 2 ? SWATH_TONES[0] : TURF_TONES[2];
   k.face([
    [bx - bw, by, bz], [bx + bw, by, bz],
    [bx + lean + bw, by + 0.018, bz + sh], [bx + lean - bw, by + 0.018, bz + sh]
   ], tone);
  }
 }
}
