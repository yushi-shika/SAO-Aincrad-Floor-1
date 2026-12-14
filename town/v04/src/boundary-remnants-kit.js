// Shared weathered-stone and moss craft helpers for quiet boundary remnants.
// Uses existing limestone (12), basalt/stone (2), moss (32) and leaves (32)
// finishes from craft.js so shader relief, damp foot-wick and patina match
// the surveyed ruins, wallfoot masonry and grazing dry-stone walls.
const {PI, sin, cos, abs, min, max, hypot} = Math;
export const tau = 2 * PI;
export const sides = [-1, 1];

// Warm weathered fieldstone palette (limestone + basalt/stone), aligned with
// farmstead plinths, wallfoot masonry and wayside dry-stone walls.
export const FIELD_STONES = [
 ['limestone', '#bfb098'], ['limestone', '#b3a38c'], ['limestone', '#a5957e'],
 ['stone', '#978874'], ['stone', '#8a7d6c'], ['basalt', '#7b7061'],
 ['limestone', '#c7b8a0'], ['stone', '#847868'], ['basalt', '#6e6558']
];
export const FIELD_DARK = ['basalt', '#5c5449'];

// Eastern ruin stone palette sampled directly from villages.bin (ruin mode 12/25/2).
export const RUIN_STONES = [
 ['limestone', '#cebd9c'], ['limestone', '#bdad9c'], ['limestone', '#b5a58c'],
 ['limestone', '#a5947b'], ['limestone', '#948c7b'], ['limestone', '#847b73'],
 ['stone', '#847b6b'], ['stone', '#948c7b'], ['stone', '#a58c73']
];
export const RUIN_DAMP = ['limestone', '#736b5a'];
export const RUIN_RECESS = ['basalt', '#635d52'];
export const RUIN_FOOT = ['basalt', '#5b564c'];

// Damp cushion moss and meadow/forest tufts matching wallfoot-ivy.js & grazing-work.js.
export const MOSS = [
 ['moss', '#4e592b'], ['moss', '#5d6731'], ['moss', '#686940'],
 ['moss', '#727633'], ['moss', '#7c853c'], ['moss', '#85883d']
];
export const LICHEN = [
 ['moss', '#8d8e66'], ['limestone', '#b8b295'], ['moss', '#7f8358']
];
export const TURF = [
 ['leaves', '#4e622a'], ['leaves', '#5e7030'], ['leaves', '#727e33'], ['leaves', '#8a8d3c']
];
export const FOREST_TURF = [
 ['leaves', '#3d5426'], ['leaves', '#4d642c'], ['leaves', '#5e7331'], ['leaves', '#6e7e38']
];

export function random(seed) {
 let i = seed | 0;
 return () => ((i = Math.imul(i, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function pick(list, r) {
 return list[Math.min(list.length - 1, Math.floor(r * list.length))];
}
export function lod(k, far, mid, close) {
 return k.detail === 2 ? close : k.detail ? mid : far;
}

// Lowest ground elevation across a footprint rectangle, for gap-free seating.
export function groundMin(k, x, y, hw = 0.25, hd = 0.25) {
 let z = k.g(x, y);
 if (hw > 0 || hd > 0) {
  z = min(z, k.g(x - hw, y - hd), k.g(x + hw, y - hd), k.g(x + hw, y + hd), k.g(x - hw, y + hd));
 }
 return z;
}
export function groundMax(k, x, y, hw = 0.25, hd = 0.25) {
 let z = k.g(x, y);
 if (hw > 0 || hd > 0) {
  z = max(z, k.g(x - hw, y - hd), k.g(x + hw, y - hd), k.g(x + hw, y + hd), k.g(x - hw, y + hd));
 }
 return z;
}

export function joinRings(k, lo, hi, mat) {
 const n = lo.length;
 for (let i = 0; i < n; i++) {
  const j = (i + 1) % n;
  k.face([lo[i], lo[j], hi[j], hi[i]], typeof mat === 'function' ? mat(i) : mat);
 }
}

// Irregular weathered fieldstone / cobble with broad bedded shoulder and
// chipped upper arris. Same silhouette across LOD 0/1/2 for seamless fades.
export function cobble(k, x, y, b, w, d, h, mat, seed = 101, yaw = 0, tiltX = 0, tiltY = 0) {
 const rand = random(seed);
 const n = lod(k, 5, 6, 7);
 const ca = cos(yaw), sa = sin(yaw);
 const raw = [];
 for (let i = 0; i < n; i++) {
  const a = (i + 0.12 + 0.36 * rand()) * tau / n;
  const c = cos(a), s = sin(a);
  const ux = 0.49 * w * Math.sign(c) * abs(c) ** 0.56 * (0.88 + 0.22 * rand());
  const uy = 0.48 * d * Math.sign(s) * abs(s) ** 0.54 * (0.88 + 0.22 * rand());
  const dz = h * (rand() - 0.48) * 0.20;
  raw.push([ux, uy, dz]);
 }
 const pt = (u, v, z) => [x + u * ca + v * sa, y - u * sa + v * ca, b + z + u * tiltX + v * tiltY];
 const ringAt = (zf, rf, j) => raw.map(([u, v, dz]) => pt(u * rf, v * rf, zf * h + dz * j));
 const lo = ringAt(0, 0.94, 0.35);
 const top = ringAt(0.98, 0.78, 0.92);
 if (k.detail === 2) {
  const mid = ringAt(0.24, 1.03, -0.30);
  const sh = ringAt(0.76, 0.95, 0.65);
  joinRings(k, lo, mid, mat);
  joinRings(k, mid, sh, mat);
  joinRings(k, sh, top, mat);
 } else if (k.detail === 1) {
  const sh = ringAt(0.68, 0.98, 0.45);
  joinRings(k, lo, sh, mat);
  joinRings(k, sh, top, mat);
 } else {
  joinRings(k, lo, top, mat);
 }
 k.face(top, mat);
}

// Dressed limestone ashlar block with chamfered upper & lower arrises.
// Keeps rectangular side panels so alignJoinery applies subtle masonry bevels.
export function ashlar(k, x, y, z, w, d, h, mat, bevel = 0.018, yaw = 0, topMat = mat) {
 if (!k.detail) {
  k.box(x, y, z, w, d, h, mat, yaw);
  return;
 }
 const t = k.frame(x, y, z, yaw);
 const b = min(w * 0.2, d * 0.2, h * 0.24, bevel);
 const rect = (hw, hd, zv) => [[-hw, -hd, zv], [hw, -hd, zv], [hw, hd, zv], [-hw, hd, zv]];
 const A = rect(0.5 * w, 0.5 * d, 0);
 const C = rect(0.5 * w, 0.5 * d, h - b);
 const D = rect(0.5 * w - b, 0.5 * d - b, h);
 if (k.detail === 2) {
  const B = rect(0.5 * w, 0.5 * d, b);
  const A0 = rect(0.5 * w - b * 0.6, 0.5 * d - b * 0.6, 0);
  joinRings(t, A0, B, mat);
  joinRings(t, B, C, mat);
  joinRings(t, C, D, topMat);
 } else {
  joinRings(t, A, C, mat);
  joinRings(t, C, D, topMat);
 }
 t.face(D, topMat);
}

// Tumbled / chipped dressed limestone block with arbitrary 3D tilt (pitch/roll)
// and an optional weathered fractured corner so fallen masonry looks genuinely
// broken and settled into the forest turf.
export function tumbledBlock(k, x, y, z, w, d, h, mat, seed = 201, yaw = 0, pitch = 0, roll = 0, chip = true) {
 const rand = random(seed);
 const hw = w * 0.5, hd = d * 0.5, hh = h * 0.5;
 const cy = cos(yaw), sy = sin(yaw);
 const cp = cos(pitch), sp = sin(pitch);
 const cr = cos(roll), sr = sin(roll);
 const xform = (ux, uy, uz) => {
  // Roll around Y, pitch around X, then yaw around Z (matching craft.js clockwise yaw).
  const x1 = ux * cr + uz * sr, z1 = -ux * sr + uz * cr;
  const y2 = uy * cp - z1 * sp, z2 = uy * sp + z1 * cp;
  return [x + x1 * cy + y2 * sy, y - x1 * sy + y2 * cy, z + z2];
 };
 const b = k.detail === 2 ? min(w, d, h) * 0.08 : 0;
 const jitter = (i) => k.detail === 2 ? (rand() - 0.5) * 0.018 * (i & 1 ? 1 : -1) : 0;
 const cut = chip ? 0.24 : 0;
 const poly = (zv, inset) => {
  const lx = hw - inset, ly = hd - inset;
  return [
   [-lx + jitter(1), -ly + jitter(2), zv],
   [lx + jitter(3), -ly + jitter(4), zv],
   [lx + jitter(5), ly * (1 - cut) + jitter(6), zv],
   [lx * (1 - cut) + jitter(7), ly + jitter(8), zv],
   [-lx + jitter(9), ly + jitter(10), zv]
  ].map(p => xform(p[0], p[1], p[2]));
 };
 const lo = poly(-hh, 0);
 const hi = poly(hh, b);
 if (k.detail === 2 && b > 0.005) {
  const sh = poly(hh - b, 0);
  joinRings(k, lo, sh, mat);
  joinRings(k, sh, hi, mat);
 } else {
  joinRings(k, lo, hi, mat);
 }
 k.face(lo.slice().reverse(), mat);
 k.face(hi, mat);
}

// Fallen fluted limestone column drum echoing the eastern ruins (mode 25/12).
// Lies along local +Y (then rotated by yaw and pitch). Real concave flutes at
// detail=2, simplified ribs at detail=1, clean octagonal drum at detail=0.
export function flutedDrum(k, x, y, z, radius, length, mat, recessMat, seed = 307, yaw = 0, pitch = 0) {
 const rand = random(seed);
 const flutes = k.detail === 2 ? 16 : k.detail === 1 ? 8 : 0;
 const ptsPerFlute = k.detail === 2 ? 3 : 2;
 const n = flutes ? flutes * ptsPerFlute : 8;
 const cy = cos(yaw), sy = sin(yaw);
 const cp = cos(pitch), sp = sin(pitch);
 const xform = (ux, uy, uz) => {
  const y1 = uy * cp - uz * sp, z1 = uy * sp + uz * cp;
  return [x + ux * cy + y1 * sy, y - ux * sy + y1 * cy, z + z1];
 };
 const ring = (v, rScale, endBias) => {
  const out = [];
  for (let i = 0; i < n; i++) {
   const a = i * tau / n;
   let r = radius * rScale;
   if (flutes) {
    const sub = i % ptsPerFlute;
    // Concave flute trough in the middle, crisp fillet on ridges
    if (k.detail === 2) {
     r *= sub === 0 ? 1.0 : sub === 1 ? 0.915 : 0.988;
    } else {
     r *= sub === 0 ? 1.0 : 0.93;
    }
   }
   // Weathered diagonal fracture on the +Y end so it reads as a broken drum.
   const shear = endBias > 0 ? endBias * (0.09 * cos(a - 0.7) + 0.04 * sin(2 * a + 1.1)) : 0;
   const rough = k.detail === 2 ? 0.008 * sin(i * 3.7 + seed) : 0;
   out.push(xform((r + rough) * cos(a), v + shear, (r + rough) * sin(a)));
  }
  return out;
 };
 const halfL = length * 0.5;
 const r0 = ring(-halfL, 0.985, 0);
 const r3 = ring(halfL, 0.98, 1);
 const sideMat = i => {
  if (!flutes) return mat;
  const sub = i % ptsPerFlute;
  return sub === 0 ? recessMat : mat;
 };
 if (k.detail === 2) {
  const r1 = ring(-halfL + 0.055, 1.0, 0);
  const r2 = ring(halfL - 0.06, 1.0, 0.65);
  joinRings(k, r0, r1, mat);
  joinRings(k, r1, r2, sideMat);
  joinRings(k, r2, r3, mat);
 } else {
  joinRings(k, r0, r3, sideMat);
 }
 // End caps: flat weathered drum joint on -Y, slightly stepped fracture on +Y
 const c0 = xform(0, -halfL - 0.006, 0);
 const c1 = xform(0, halfL + 0.015, 0);
 for (let i = 0; i < n; i++) {
  const j = (i + 1) % n;
  k.face([c0, r0[j], r0[i]], i % 3 === 0 ? recessMat : mat);
  k.face([c1, r3[i], r3[j]], i % 2 === 0 ? mat : recessMat);
 }
 // Recessed circular dowel socket on the clean -Y drum joint (classic ruin masonry detail!)
 if (k.detail === 2) {
  const dr = radius * 0.14;
  const hole = [];
  for (let i = 0; i < 6; i++) {
   const a = i * tau / 6 + rand() * 0.1;
   hole.push(xform(dr * cos(a), -halfL - 0.009, dr * sin(a)));
  }
  k.face(hole.reverse(), RUIN_FOOT);
 }
}

// Organic velvet moss cushion clinging to damp stone joints & shaded sides.
export function mossCushion(k, x, y, z, rx, ry, rz, seed = 401, yaw = 0) {
 if (!k.detail) return;
 const rand = random(seed);
 const near = k.detail === 2;
 const m = pick(MOSS, rand());
 k.ellipsoid(x, y, z, rx, ry, rz, m, near ? 7 : 5, near ? 3 : 2, yaw);
 if (!near) return;
 const lobes = 2 + Math.floor(rand() * 2);
 for (let i = 0; i < lobes; i++) {
  const a = rand() * tau, dist = 0.45 + 0.35 * rand();
  const lx = x + cos(a) * rx * dist, ly = y + sin(a) * ry * dist;
  k.ellipsoid(lx, ly, z - rz * 0.22 * rand(), rx * (0.48 + 0.25 * rand()), ry * (0.45 + 0.25 * rand()), rz * (0.65 + 0.25 * rand()), pick(MOSS, rand()), 5, 2, yaw + a);
 }
}

// Subtle pale crusty lichen patch sitting flush on weathered upper stone faces.
export function lichenSpot(k, x, y, z, rx, ry, seed = 501, yaw = 0) {
 if (k.detail < 2) return;
 const rand = random(seed);
 const ca = cos(yaw), sa = sin(yaw);
 const pts = [];
 for (let i = 0; i < 6; i++) {
  const a = i * tau / 6 + rand() * 0.22;
  const r = 0.78 + 0.34 * rand();
  const u = rx * r * cos(a), v = ry * r * sin(a);
  pts.push([x + u * ca + v * sa, y - u * sa + v * ca, z + 0.004]);
 }
 k.face(pts, pick(LICHEN, rand()));
}

// Rooted meadow/forest tuft tucked into the sheltered lee of stones.
// Bent blades share a buried root (z = g - 0.025) so there is zero floating.
export function shelteredTuft(k, x, y, scale = 0.22, seed = 601, palette = TURF) {
 if (k.detail < 2) return;
 const rand = random(seed + 131);
 const z = k.g(x, y) - 0.024;
 const count = 9 + Math.floor(rand() * 4);
 for (let i = 0; i < count; i++) {
  const a = tau * rand(), s = sin(a), c = cos(a);
  const r = (0.18 + rand() * 0.52) * scale;
  const h = scale * (0.42 + rand() * 0.62);
  const w = scale * (0.032 + rand() * 0.042);
  const m = pick(palette, rand());
  const mid = [x + c * r * 0.36, y + s * r * 0.36, z + h * 0.66];
  const u = [mid[0] - s * w, mid[1] + c * w, mid[2]];
  const v = [mid[0] + s * w, mid[1] - c * w, mid[2]];
  k.face([[x - 0.48 * s * w, y + 0.48 * c * w, z], [x + 0.48 * s * w, y - 0.48 * c * w, z], v, u], m);
  k.face([u, v, [x + c * r + 0.04 * scale, y + s * r, z + h]], m);
 }
}
