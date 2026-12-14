// Meadow hay hung to cure on the low A-frame drying hurdle.
// Armfuls of long cut grass are folded over each rail and overlap the tier
// below like thatch: ridge armfuls rest on the upper-rail armfuls, which rest
// on the free-hanging lower fringe. Each armful is a soft lofted lobe with
// authored normals, strand-wise tone, a ragged hem of fine leaves, whiskers
// and a few locks that have slipped loose. Loading is still in progress: the
// lower rails are filled furthest, the ridge least, and the return end of
// the rack is bare timber with a few caught wisps and one armful just hung.
// All coordinates are in the hurdle frame: x across, y along the rails, z up.
import {tau, rng, add, unit, smooth, hay, patch, blade, lock} from './west-hay-kit.js';

const {sin, cos, hypot, min, max, floor, round} = Math;

// ---------------------------------------------------------------------------
// Timber geometry shared with the joinery in west-verge-hollow.js.
// Both legs of every bent lie on one fixed line per side, so straight rails
// seat on all three bents whatever the ground does at the feet.
const SLOPE = 0.46 / 1.272;
const COS = 1 / hypot(1, SLOPE), SIN = SLOPE * COS;
export const BENTS = [-1.42, 0, 1.42];
export const CROSS_Z = 1.132;
export const HORN_Z = 1.4;
export const legX = (z, s = 1) => s * SLOPE * (CROSS_Z - z);
export const legR = z => 0.044 - 0.01 * (z + 0.14) / 1.54;
// Unit vectors of a leg in the x-z plane: `along` climbs it, `out` leaves its outer face.
export const legAlong = (s = 1) => [-s * SIN, 0, COS];
export const legOut = (s = 1) => [s * COS, 0, SIN];
// Centre of a rail of radius r lying on the outer face of the legs where the leg axis is at height z.
export function railSeat(z, r, s = 1) {
 const d = legR(z) + r;
 return [legX(z, s) + s * COS * d, z + SIN * d];
}
export const RAIL = {
 lower: {axisZ: 0.54, r: 0.026},
 upper: {axisZ: 0.84, r: 0.026},
 ridge: {x: 0, z: 1.3, r: 0.032}
};
// Extent of the hay load along the rails, per tier (the staircase of work in progress).
export const LOAD = {start: -1.5, lower: 0.72, upper: 0.47, ridge: -0.06};

// ---------------------------------------------------------------------------
// Cross-section of one armful: rows of {c: mid-plane offset from the rail
// centre, o: outward direction, t: thickness factor, h: hang fraction}.
const nrm = ([x, z]) => {
 const l = hypot(x, z) || 1;
 return [x / l, z / l];
};
function section(kind, rr, T, lam, inner) {
 const h = rr + 0.5 * T;
 let rows;
 if (kind === 'lower') {
  const x0 = h;
  rows = [
   {c: [0, h], o: [0, 1], t: 1, h: 0},
   {c: [0.74 * h, 0.67 * h], o: [0.74, 0.67], t: 1, h: 0.04},
   {c: [x0 + 0.006, -0.045], o: [1, 0.12], t: 1, h: 0.12},
   {c: [x0 + 0.014, -0.13 * lam], o: [1, 0], t: 0.9, h: 0.35},
   {c: [x0 + 0.018, -0.22 * lam], o: [1, 0], t: 0.74, h: 0.6},
   {c: [x0 + 0.018, -0.3 * lam], o: [1, -0.05], t: 0.5, h: 0.82},
   {c: [x0 + 0.014, -0.37 * lam], o: [1, -0.1], t: 0.14, h: 1}
  ];
 } else if (kind === 'upper') {
  rows = [
   {c: [-0.005, h], o: [-0.15, 1], t: 1, h: 0},
   {c: [0.74 * h, 0.67 * h], o: [0.74, 0.67], t: 1, h: 0.04},
   {c: [0.097, -0.032], o: [0.9, 0.43], t: 1, h: 0.1},
   {c: [0.15, -0.127], o: [0.9, 0.43], t: 0.92, h: 0.35},
   {c: [0.2, -0.202], o: [0.93, 0.36], t: 0.78, h: 0.6},
   {c: [0.223, -0.262 - 0.03 * (lam - 1)], o: [0.97, 0.25], t: 0.52, h: 0.8},
   {c: [0.231, -0.317 - 0.09 * (lam - 1)], o: [1, 0.05], t: 0.14, h: 1}
  ];
 } else {
  rows = [
   {c: [0, h], o: [0, 1], t: 1, h: 0},
   {c: [0.74 * h, 0.67 * h], o: [0.74, 0.67], t: 1, h: 0.04},
   {c: [0.105, -0.05], o: [0.9, 0.43], t: 1, h: 0.12},
   {c: [0.165, -0.17], o: [0.9, 0.43], t: 0.92, h: 0.4},
   {c: [0.222, -0.28], o: [0.9, 0.43], t: 0.78, h: 0.65},
   {c: [0.262, -0.355 - 0.02 * (lam - 1)], o: [0.95, 0.3], t: 0.52, h: 0.84},
   {c: [0.285, -0.415 - 0.08 * (lam - 1)], o: [1, 0.1], t: 0.14, h: 1}
  ];
 }
 rows.forEach(r => { r.o = nrm(r.o); });
 if (kind === 'ridge') {
  // One surface right over the ridge: far hem, crest, near hem.
  const far = rows.slice(1).reverse().map(r => ({c: [-r.c[0], r.c[1]], o: [-r.o[0], r.o[1]], t: r.t, h: r.h, back: true}));
  return [...far, ...rows];
 }
 // The half that hangs inside the frame: a short tuck when a higher tier
 // hides it, a full hanging tail where the inside of the rack is open to view.
 const tuck = inner
  ? [
   {c: [-h - 0.006, -0.2 * lam], o: [-1, 0], t: 0.16, h: 1, back: true},
   {c: [-h - 0.008, -0.12 * lam], o: [-1, 0], t: 0.6, h: 0.6, back: true},
   {c: [-h - 0.004, -0.04], o: [-1, 0.1], t: 0.9, h: 0.2, back: true},
   {c: [-0.74 * h, 0.67 * h], o: [-0.74, 0.67], t: 1, h: 0.04, back: true}
  ]
  : [{c: [-0.74 * h, 0.67 * h], o: [-0.74, 0.67], t: 0.9, h: 0.04, back: true}];
 tuck.forEach(r => { r.o = nrm(r.o); });
 return [...tuck, ...rows];
}

// Planned armfuls: deterministic, identical at every level of detail.
function plan() {
 const rand = rng(8219);
 const tiers = [];
 const fill = (kind, side, y0, y1, step, cover, extra = {}) => {
  const list = [];
  const n = max(1, round((y1 - y0) / step));
  for (let i = 0; i <= n; i++) {
   const f = i / n;
   const fresh = smooth(0.72, 1, f) * (extra.fresh ?? 1);
   list.push({
    kind, side,
    y: y0 + (y1 - y0) * f + (rand() - 0.5) * 0.03,
    W: 0.112 + 0.03 * rand(),
    T: (kind === 'ridge' ? 0.072 : 0.076) * (0.84 + 0.36 * rand()),
    lam: 0.86 + 0.32 * rand(),
    skew: (rand() - 0.5) * 0.05,
    base: 0.5 + 0.2 * rand() - 0.06 * fresh,
    dry: 1 - 0.42 * fresh - 0.1 * rand(),
    cover: typeof cover === 'function' ? cover(y0 + (y1 - y0) * f) : cover,
    seed: floor(rand() * 1e6) + 17
   });
  }
  tiers.push({kind, side, list});
 };
 // Lower rails: filled furthest along. Hidden beneath the upper tier where that exists.
 for (const side of [-1, 1]) fill('lower', side, LOAD.start + 0.12, LOAD.lower - 0.12, 0.162, y => y < LOAD.upper - 0.04);
 for (const side of [-1, 1]) fill('upper', side, LOAD.start + 0.125, LOAD.upper - 0.12, 0.158, y => y < LOAD.ridge - 0.04);
 // Ridge: only between the outbound end bent and the centre bent, clear of both pairs of horns.
 fill('ridge', 0, BENTS[0] + 0.19, LOAD.ridge - 0.115, 0.152, false);
 // Armfuls hung a moment ago on the bare return end, still green.
 const lone = [
  {kind: 'ridge', side: 0, y: 0.31, W: 0.125, T: 0.07, lam: 0.92, skew: 0.02, base: 0.46, dry: 0.42, cover: false, seed: 5113},
  {kind: 'upper', side: 1, y: 0.745, W: 0.13, T: 0.082, lam: 1.02, skew: -0.02, base: 0.44, dry: 0.36, cover: false, seed: 5227},
  {kind: 'lower', side: -1, y: 0.93, W: 0.118, T: 0.07, lam: 1.1, skew: 0.03, base: 0.5, dry: 0.55, cover: false, seed: 5309}
 ];
 return {tiers, lone};
}
const PLAN = plan();

function railCentre(kind, side) {
 if (kind === 'ridge') return [RAIL.ridge.x, RAIL.ridge.z, RAIL.ridge.r];
 const {axisZ, r} = RAIL[kind];
 const [x, z] = railSeat(axisZ, r, 1);
 return [x, z, r, side];
}

// Tone down the hang of an armful: sunned crest, deeper middle, bleached
// frayed hem, and the shade cast by the tier resting on top of it.
function rowTone(a, hh, back) {
 let t = 0.07 - 0.11 * smooth(0.08, 0.5, hh) + 0.1 * smooth(0.74, 1, hh);
 if (a.cover && !back) t -= 0.2 * (1 - smooth(a.kind === 'lower' ? 0.2 : 0.06, a.kind === 'lower' ? 0.42 : 0.24, hh));
 if (back && a.kind !== 'ridge') t -= 0.16;
 return t;
}

// Surface of one armful as a grid; rows follow the section, columns the rail.
function armful(a, cols, innerOpen) {
 const [rx, rz, rr] = railCentre(a.kind, a.side);
 const s = a.kind === 'ridge' ? 1 : a.side;
 const rows = section(a.kind, rr, a.T, a.lam, innerOpen);
 const rand = rng(a.seed);
 const lump = [], drop = [], tint = [];
 for (let j = 0; j < cols; j++) {
  lump.push(0.82 + 0.36 * rand());
  drop.push((rand() - 0.62) * 0.085);
  tint.push((rand() - 0.5) * 0.2);
 }
 const grid = rows.map(row => {
  const line = [];
  for (let j = 0; j < cols; j++) {
   const w = cols === 1 ? 0 : -1 + 2 * j / (cols - 1);
   const b = max(0, 1 - w * w) ** 0.45 * lump[j];
   const th = 0.5 * a.T * row.t * b;
   const hh = row.h;
   line.push([
    s * (rx + row.c[0] + row.o[0] * th),
    a.y + a.W * (1 + 0.16 * hh) * w + a.skew * hh * hh,
    rz + row.c[1] + row.o[1] * th + drop[j] * hh * hh * hh
   ]);
  }
  return line;
 });
 const shade = (i, j) => {
  const hh = 0.5 * (rows[i].h + rows[i + 1].h);
  const back = rows[i].back && rows[i + 1].back;
  return hay(a.base + 0.5 * (tint[j] + tint[min(cols - 1, j + 1)]) + rowTone(a, hh, back), a.dry);
 };
 return {grid, rows, shade, s, rand};
}

// Fine leaves, whiskers and slipping locks on one armful (near level only).
function dress(f, a, part) {
 const {grid, rows, rand} = part;
 const R = grid.length, C = grid[0].length;
 const hems = a.kind === 'ridge' ? [[0, 1], [R - 1, R - 2]] : [[R - 1, R - 2]];
 const floorZ = p => f.g(p[0], p[1]) + 0.1;
 for (const [tipRow, prevRow] of hems) {
  const sx = grid[tipRow][0][0] < 0 ? -1 : 1;
  const face = [sx, 0, 0.18];
  // Ragged hem: fine dry leaves hanging past the lobe, a few curling outwards.
  for (let n = 0; n < 9; n++) {
   const j = floor(rand() * C), g = rand();
   const a0 = grid[prevRow][j], a1 = grid[tipRow][j];
   const root = [a0[0] + (a1[0] - a0[0]) * g, a0[1] + (a1[1] - a0[1]) * g + (rand() - 0.5) * 0.02, a0[2] + (a1[2] - a0[2]) * g];
   const len = 0.05 + 0.12 * rand();
   const tip = [root[0] + sx * (rand() * 0.03 - 0.006), root[1] + (rand() - 0.5) * 0.06, max(floorZ(root), root[2] - len)];
   blade(f, root, tip, 0.0038 + 0.0036 * rand(), hay(a.base + 0.1 + 0.3 * rand(), a.dry), face, 0.004 + 0.012 * rand(), 0.35 + 0.3 * rand(), hay(a.base + 0.3 * rand(), a.dry - 0.1 * rand()));
  }
  // Whiskers standing off the face of the lobe.
  for (let n = 0; n < 7; n++) {
   const i = tipRow > prevRow ? R - 2 - floor(rand() * 4) : 1 + floor(rand() * 4);
   const j = floor(rand() * C);
   const root = grid[i][j];
   const dir = unit([sx * (0.3 + 0.55 * rand()), (rand() - 0.5) * 0.9, -(0.45 + 0.55 * rand())]);
   const len = 0.055 + 0.085 * rand();
   const tip = add(root, dir, len);
   tip[2] = max(floorZ(tip), tip[2]);
   blade(f, root, tip, 0.0032 + 0.003 * rand(), hay(a.base + 0.16 + 0.26 * rand(), a.dry), [sx * 0.8, 0, 0.6], 0.006 + 0.01 * rand(), 0.5, hay(a.base + 0.05 + 0.3 * rand(), a.dry));
  }
  // A lock working loose and hanging lower than the hem.
  if (rand() < 0.58) {
   const i = tipRow > prevRow ? R - 3 : 2;
   const j = 1 + floor(rand() * (C - 2));
   const root = grid[i][j];
   const dy = (rand() - 0.5) * 0.1;
   const fall = 0.2 + 0.2 * rand();
   const end = [root[0] + sx * (0.03 + 0.03 * rand()), root[1] + dy, max(floorZ(root), root[2] - fall)];
   const pts = [
    root,
    [root[0] + sx * 0.03, root[1] + dy * 0.25, root[2] - fall * 0.22],
    [root[0] + sx * (0.045 + 0.02 * rand()), root[1] + dy * 0.7, root[2] - fall * 0.62],
    end
   ];
   if (pts[2][2] > end[2] + 0.02) lock(f, pts, 0.011 + 0.008 * rand(), hay(a.base + 0.14, a.dry), [sx, 0, 0.1], hay(a.base + 0.26, a.dry));
  }
 }
 if (a.kind === 'ridge') {
  // Short stems standing along the crest soften the ridge line.
  const crest = grid[(R - 1) / 2];
  for (let n = 0; n < 5; n++) {
   const j = floor(rand() * C), root = crest[j];
   const tip = [root[0] + (rand() - 0.5) * 0.09, root[1] + (rand() - 0.5) * 0.1, root[2] + 0.025 + 0.045 * rand()];
   blade(f, root, tip, 0.0034, hay(a.base + 0.3 + 0.2 * rand(), a.dry), [rand() < 0.5 ? 1 : -1, 0, 0.3], 0.008, 0.5);
  }
 }
}

// Shadowed heart of the load, so the joins between armfuls read as depth.
function heart(f, y0, y1) {
 const [lx, lz] = railSeat(RAIL.lower.axisZ, RAIL.lower.r, 1);
 const [ux, uz] = railSeat(RAIL.upper.axisZ, RAIL.upper.r, 1);
 const prof = [[lx + 0.02, 0.36], [lx + 0.03, lz + 0.02], [ux + 0.02, uz + 0.05], [0, RAIL.ridge.z + 0.03]];
 const ring = [...prof.map(([x, z]) => [-x, z]), ...prof.slice(0, -1).reverse()];
 const n = max(1, round((y1 - y0) / 0.33));
 const grid = ring.map(([x, z]) => {
  const line = [];
  for (let i = 0; i <= n; i++) line.push([x, y0 + (y1 - y0) * i / n, z]);
  return line;
 });
 patch(f, grid, () => hay(0.05, 0.9));
 const cap = y => ring.map(([x, z]) => [x, y, z]);
 f.face(cap(y0), hay(0.02, 0.9));
 f.face(cap(y1).reverse(), hay(0.02, 0.9));
}

// A stray wisp caught over a bare rail: a few stalks draped across it.
function caught(f, x, y, z, r, sx, rand, dry) {
 const n = 3 + floor(rand() * 3);
 for (let i = 0; i < n; i++) {
  const yy = y + (rand() - 0.5) * 0.07;
  const out = 0.07 + 0.13 * rand(), back = 0.04 + 0.08 * rand();
  const pts = [
   [x - sx * (r + 0.006), yy + (rand() - 0.5) * 0.03, z - back],
   [x - sx * r * 0.6, yy, z + r * 0.85],
   [x + sx * r * 0.8, yy + (rand() - 0.5) * 0.02, z + r * 0.7],
   [x + sx * (r + 0.008), yy + (rand() - 0.5) * 0.03, z - out * 0.45],
   [x + sx * (r + 0.012 + 0.02 * rand()), yy + (rand() - 0.5) * 0.05, z - out]
  ];
  lock(f, pts, 0.005 + 0.004 * rand(), hay(0.5 + 0.35 * rand(), dry), j => (j < 2 ? [-sx, 0, 0.5] : [sx, 0, 0.5]));
 }
}

// ---------------------------------------------------------------------------
export function rackHay(f) {
 const detail = f.detail;
 const fine = detail === 2;
 if (detail) heart(f, LOAD.start + 0.14, LOAD.ridge - 0.1);

 for (const tier of PLAN.tiers) {
  const openInside = a => a.kind !== 'ridge' && !a.cover;
  if (fine) {
   for (const a of tier.list) {
    const part = armful(a, 9, openInside(a));
    patch(f, part.grid, part.shade);
    dress(f, a, part);
   }
   continue;
  }
  // Middle and far levels: one continuous lobed fringe per tier, built from
  // the same armfuls (same crest, hem length and tone), so nothing shifts
  // when the near level fades in.
  const pick = detail === 1 ? tier.list : [tier.list[0], tier.list[floor(tier.list.length / 2)], tier.list[tier.list.length - 1]];
  const keep = rows => {
   const idx = [];
   rows.forEach((r, i) => {
    const far = r.h === 0 || r.h === 1 || (r.h > 0.3 && r.h < 0.45);
    if (detail === 1 ? r.h !== 0.04 && !(r.h > 0.5 && r.h < 0.7) || (r.back && r.h === 0.04 && tier.kind !== 'ridge') : far) idx.push(i);
   });
   return idx;
  };
  const columns = [];
  let hs, backs;
  pick.forEach((a, n) => {
   const part = armful(a, detail === 1 ? 3 : 1, false);
   const idx = keep(part.rows);
   hs = idx.map(i => part.rows[i].h);
   backs = idx.map(i => !!part.rows[i].back);
   const col = j => idx.map(i => part.grid[i][j]);
   if (detail === 1) {
    if (n === 0) columns.push({pts: col(0), a, dip: 0.1});
    columns.push({pts: col(1), a, dip: 0});
    if (n === pick.length - 1) columns.push({pts: col(2), a, dip: 0.1});
    else {
     // Join between neighbours: recessed and a little shorter.
     const b = armful(pick[n + 1], 3, false);
     const idb = keep(b.rows);
     columns.push({pts: idx.map((i, q) => {
      const p = part.grid[i][2], r = b.grid[idb[q]][0];
      return [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2 + 0.03 * part.rows[i].h];
     }), a, dip: 0.13});
    }
   } else {
    const yy = n === 0 ? a.y - a.W : n === pick.length - 1 ? a.y + a.W : a.y;
    columns.push({pts: col(0).map(p => [p[0], yy, p[2]]), a, dip: 0});
   }
  });
  const grid = hs.map((_, i) => columns.map(c => c.pts[i]));
  patch(f, grid, (i, j) => {
   const c = columns[j].dip > columns[j + 1].dip ? columns[j] : columns[j + 1];
   const a = columns[j].a;
   return hay(a.base + rowTone(a, 0.5 * (hs[i] + hs[i + 1]), backs[i] && backs[i + 1]) - 0.5 * c.dip, a.dry);
  });
 }

 if (!detail) return;
 // Armfuls just hung on the bare end.
 for (const a of PLAN.lone) {
  const part = armful(a, fine ? 9 : 3, a.kind !== 'ridge');
  patch(f, part.grid, part.shade);
  if (fine) dress(f, a, part);
 }
 if (!fine) return;

 const rand = rng(4471);
 // Hay overhanging the outbound end of the load, hiding the cut edge of the heart.
 for (let n = 0; n < 16; n++) {
  const sx = n % 2 ? 1 : -1;
  const z0 = 0.5 + 0.8 * rand();
  const x0 = sx * max(0.02, legX(z0) + 0.05 + 0.16 * rand());
  const root = [x0, LOAD.start + 0.14 + 0.05 * rand(), z0];
  const fall = 0.1 + 0.16 * rand();
  const pts = [
   root,
   [x0 + sx * 0.01, root[1] - 0.06 - 0.04 * rand(), z0 - fall * 0.2],
   [x0 + sx * 0.02, root[1] - 0.1 - 0.05 * rand(), z0 - fall * 0.65],
   [x0 + sx * 0.02, root[1] - 0.1 - 0.06 * rand(), z0 - fall]
  ];
  lock(f, pts, 0.01 + 0.008 * rand(), hay(0.42 + 0.3 * rand(), 0.95), [0, -1, 0.1], hay(0.55 + 0.3 * rand(), 0.95));
 }
 // A few stems hanging inside the open return end of the load.
 for (let n = 0; n < 9; n++) {
  const z0 = 0.86 + 0.42 * rand();
  const half = max(0.015, legX(z0) + 0.02);
  const x0 = (rand() * 2 - 1) * half;
  const root = [x0, LOAD.ridge - 0.11 + 0.03 * rand(), z0];
  const fall = 0.12 + 0.2 * rand();
  lock(f, [
   root,
   [x0 + (rand() - 0.5) * 0.02, root[1] + 0.02, z0 - fall * 0.35],
   [x0 + (rand() - 0.5) * 0.04, root[1] + 0.03 + 0.03 * rand(), z0 - fall]
  ], 0.008 + 0.006 * rand(), hay(0.3 + 0.3 * rand(), 0.95), [0, 1, 0.1], hay(0.42 + 0.3 * rand(), 0.95));
 }
 // Caught wisps on the bare rails of the return end.
 const [lx, lz] = railSeat(RAIL.lower.axisZ, RAIL.lower.r, 1);
 const [ux, uz] = railSeat(RAIL.upper.axisZ, RAIL.upper.r, 1);
 const spots = [
  [RAIL.ridge.x, 0.62, RAIL.ridge.z, RAIL.ridge.r, 1], [RAIL.ridge.x, 1.02, RAIL.ridge.z, RAIL.ridge.r, -1],
  [ux, 1.12, uz, RAIL.upper.r, 1], [-ux, 0.66, uz, RAIL.upper.r, -1], [-ux, 1.31, uz, RAIL.upper.r, -1],
  [lx, 1.04, lz, RAIL.lower.r, 1], [lx, 1.5, lz, RAIL.lower.r, 1], [-lx, 1.27, lz, RAIL.lower.r, -1]
 ];
 for (const [x, y, z, r, sx] of spots) caught(f, x, y, z, r * 0.9, sx, rand, 0.7 + 0.3 * rand());

 // Shed leaves on the ground beneath both hems and a little way along the work lane.
 for (let n = 0; n < 84; n++) {
  const sx = n % 2 ? 1 : -1;
  const x = sx * (0.26 + 0.42 * rand() * rand() + 0.08 * rand());
  const y = LOAD.start - 0.1 + (LOAD.lower - LOAD.start + 0.3) * rand();
  const a = tau * rand(), len = 0.08 + 0.17 * rand();
  const p = [x, y, f.g(x, y) + 0.004];
  const qx = x + len * cos(a), qy = y + len * sin(a);
  const q = [qx, qy, f.g(qx, qy) + 0.004 + 0.012 * rand()];
  blade(f, p, q, 0.004 + 0.004 * rand(), hay(0.4 + 0.5 * rand(), 0.6 + 0.4 * rand()), [0, 0, 1], 0.006 + 0.018 * rand(), 0.3 + 0.4 * rand(), hay(0.35 + 0.5 * rand(), 0.8));
 }
}
