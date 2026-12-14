// A small roadside mowing clearing half-sunken into the meadow grass inside
// the curve of road:forkWest (W4). Dimensions in metres; +Y follows the bend
// WSW (-118 deg), +X faces NNW towards the road, -X slopes SSE into the hollow.
// Outbound (-Y -> +Y) leads past wildflowers onto the sunlit hay-draped hurdle,
// wooden hay rake and tied sheaves; return (+Y -> -Y) foregrounds the low
// split-oak rest seat, overflowing willow grass-basket, stoneware jug and
// curved swaths looking through the bare-timber end of the rack.
// No signage, no houses, no characters, no lettering, no metal blades.
import {
 C, sides, tau, lod, seat, groundMin, join, tube, lash, treenail,
 cobble, mossPad
} from './west-verge-kit.js';
import {benchTop,benchGoods,springStone,fieldJug} from './west-rest.js';
import {fineTuft as grassTuft} from './west-hay-kit.js';
import {rackHay, BENTS, CROSS_Z, HORN_Z, RAIL, legX, legR, legAlong, legOut, railSeat} from './west-hay-rack.js';
import {tedSwath, hayCock, grassSheaf, lyingSheaf, loadedBasket} from './west-hay-ground.js';

const {PI, sin, cos, hypot, atan2} = Math;

// Exposed local geometry constants so the audit can inspect exact dimensions.
export const RACK_POS = [0.4, -2.6, -0.32];
export const BENCH_POS = [0.65, 3.35, -0.36];
export const SWATH_LINES = [
 [[0.85, -0.25], [0.42, 0.55], [-0.08, 1.35], [-0.52, 2.08]],
 [[-1.38, -3.35], [-1.72, -1.95], [-2.12, -0.45], [-2.28, 1.10], [-1.96, 2.48]],
 [[-3.48, -1.55], [-3.98, -0.15], [-4.28, 1.32], [-3.96, 2.68]]
];

// Low A-frame meadow hay-drying hurdle. Three bents of two crossed, lapped
// legs; a ridge rail seated in the crotch above each crossing; two rails a
// side lying on the outer faces of the legs, each held by an oak peg driven
// through the leg beneath it; a collar tie and inner wind braces. Armfuls of
// hay are folded over the rails in overlapping tiers (west-hay-rack.js); the
// return end is still bare timber. A wooden hay rake leans against the two
// overhanging rail ends at the outbound end.
const RAIL_ENDS = {
 ridge: [-1.62, 1.6],
 upper: {'-1': [-1.6, 1.63], '1': [-1.72, 1.58]},
 lower: {'-1': [-1.64, 1.59], '1': [-1.73, 1.64]}
};
// The rake shaft lies in this plane, across the long near-side overhangs.
const RAKE_Y = -1.635;
const RAKE_SHAFT_R = 0.017;
const RAKE_LEN = 1.58;

function dryingHurdle(k) {
 const f = seat(k, ...RACK_POS);
 const fine = k.detail === 2;
 const nPole = lod(k, 4, 6, 9);
 const collarZ = 0.36;

 // Collision envelope: full hurdle footprint (consistent across all 3 LODs)
 // plus the leaning wooden hay rake at the -Y end.
 f.block(0, 0, 1.12, 3.64);
 f.block(0.38, -1.78, 0.86, 1.04, 0.24);

 // 1. Three bents. Every leg lies on the same line per side, so the rails
 //    bear on all three; only the buried length follows the ground.
 for (let bi = 0; bi < BENTS.length; bi++) {
  const y = BENTS[bi];
  for (const s of sides) {
   const by = y + s * 0.022; // lap offset at the halving joint
   const lowZ = f.g(legX(-0.14, s), by) - 0.16;
   f.rod([legX(lowZ, s), by, lowZ], [legX(HORN_Z, s), by, HORN_Z], legR(lowZ), C.oak, nPole, legR(HORN_Z));
   if (fine) {
    // Pale chamfered cut at the horn tip.
    const al = legAlong(s);
    f.rod([legX(HORN_Z, s) - al[0] * 0.006, by, HORN_Z - 0.006], [legX(HORN_Z, s) + al[0] * 0.012, by, HORN_Z + 0.011], 0.031, C.cut, 7, 0.024);
    grassTuft(f, legX(0, s) * 1.08, by + (bi === 0 ? -0.05 : 0.05), 0.25 + 0.04 * (bi & 1), 110 + bi * 31 + s * 7, 11);
   }
  }
  // Through treenail and hemp lashing at the crossing; a second lashing binds the ridge rail into the crotch.
  treenail(f, [0, y - 0.074, CROSS_Z], [0, y + 0.074, CROSS_Z], 0.012, C.cut);
  lash(f, 0, y, CROSS_Z + 0.01, 0.058, 3, bi * 1.1, 'y');
  if (fine) lash(f, 0, y, RAIL.ridge.z - 0.012, 0.064, 2, y + 0.4, 'y');

  // Collar tie let through both legs, its ends standing just proud and pinned.
  const half = legX(collarZ + 0.03) + 0.085;
  f.box(0, y, collarZ, 2 * half, 0.05, 0.06, C.oldOak);
  if (fine) {
   for (const s of sides) {
    const px = legX(collarZ + 0.03, s);
    treenail(f, [px, y - 0.05, collarZ + 0.03], [px, y + 0.05, collarZ + 0.03], 0.01, C.ash);
   }
  }
  // Oak pegs through the legs: each rail rests in the crook of peg and leg.
  if (k.detail) {
   for (const tier of [RAIL.upper, RAIL.lower]) {
    for (const s of sides) {
     const al = legAlong(s), out = legOut(s);
     const zq = tier.axisZ - al[2] * (tier.r + 0.015), xq = legX(tier.axisZ, s) - al[0] * (tier.r + 0.015);
     const by = y + s * 0.022;
     f.rod([xq - out[0] * 0.05, by, zq - out[2] * 0.05], [xq + out[0] * 0.125, by, zq + out[2] * 0.125], 0.013, C.cut, fine ? 6 : 4, 0.011);
    }
   }
  }
 }

 // 2. Wind braces on the inner faces of the legs, end bents to centre bent.
 if (k.detail) {
  const inner = (z, s) => {
   const out = legOut(s), d = legR(z) + 0.021;
   return [legX(z, s) - out[0] * d, z - out[2] * d];
  };
  for (const s of sides) {
   const [x0, z0] = inner(0.47, s), [x1, z1] = inner(0.8, s);
   f.beam([x0, BENTS[0], z0], [x1, -0.045, z1], 0.04, 0.04, C.weathered);
   f.beam([x0, BENTS[2], z0], [x1, 0.045, z1], 0.04, 0.04, C.weathered);
  }
 }

 // 3. Peeled rails: ridge in the crotch, two a side on the pegs.
 const [ry0, ry1] = RAIL_ENDS.ridge;
 f.rod([RAIL.ridge.x, ry0, RAIL.ridge.z], [RAIL.ridge.x, ry1, RAIL.ridge.z], RAIL.ridge.r, C.ash, nPole, RAIL.ridge.r - 0.004);
 for (const s of sides) {
  const [ux, uz] = railSeat(RAIL.upper.axisZ, RAIL.upper.r, s);
  const [lx, lz] = railSeat(RAIL.lower.axisZ, RAIL.lower.r, s);
  if (k.detail) {
   const [u0, u1] = RAIL_ENDS.upper[s], [l0, l1] = RAIL_ENDS.lower[s];
   f.rod([ux, u0, uz], [ux, u1, uz], RAIL.upper.r, C.willow, nPole, RAIL.upper.r - 0.003);
   f.rod([lx, l0, lz], [lx, l1, lz], RAIL.lower.r, C.weathered, nPole, RAIL.lower.r - 0.003);
  } else {
   // Far level: one rail a side on the bare end only (the load hides the rest).
   f.rod([0.5 * (ux + lx), 0.4, 0.5 * (uz + lz)], [0.5 * (ux + lx), 1.6, 0.5 * (uz + lz)], 0.028, C.willow, 3, 0.024);
  }
 }

 // 4. The hay load.
 rackHay(f);

 // 5. All-wood pegged hay rake leaning on the two near-side rail overhangs.
 woodenRake(f);
}

// Line of the rake shaft: tangent to the outer faces of the near-side lower
// and upper rails, butt bedded in the ground. Exported for the audit.
export function rakeLine(g = () => 0) {
 const [ux, uz] = railSeat(RAIL.upper.axisZ, RAIL.upper.r, 1);
 const [lx, lz] = railSeat(RAIL.lower.axisZ, RAIL.lower.r, 1);
 const len = hypot(ux - lx, uz - lz);
 const dir = [(ux - lx) / len, (uz - lz) / len]; // climbing the rails
 const out = [dir[1], -dir[0]]; // away from the rack
 const off = RAIL.lower.r - 0.0015 + RAKE_SHAFT_R; // rail radius at the overhang, then the shaft
 const p = [lx + out[0] * off, lz + out[1] * off];
 const at = z => p[0] + dir[0] * (z - p[1]) / dir[1];
 let buttZ = -0.02;
 for (let i = 0; i < 4; i++) buttZ = g(at(buttZ), RAKE_Y) - 0.022;
 const butt = [at(buttZ), RAKE_Y, buttZ];
 const head = [butt[0] + dir[0] * RAKE_LEN, RAKE_Y, butt[2] + dir[1] * RAKE_LEN];
 return {butt, head, dir, out, rails: [[lx, lz], [ux, uz]]};
}

function woodenRake(f) {
 const fine = f.detail === 2;
 const {butt, head, dir, out} = rakeLine(f.g);
 // Tapered peeled-ash handle.
 f.rod(butt, head, RAKE_SHAFT_R + 0.001, C.ash, lod(f, 4, 6, 9), RAKE_SHAFT_R - 0.002);
 // Head frame: x' along the bar (the rails' direction), y' up the shaft,
 // z' out of the rack. Teeth point back towards the rack, over the ridge.
 const P = (a, b, c) => [head[0] + dir[0] * b + out[0] * c, head[1] + a, head[2] + dir[1] * b + out[1] * c];
 // Oak head bar, 0.72 m long.
 const bar = [[-0.36, 0.72]];
 for (const [a0, w] of bar) {
  const q = [[-0.024, -0.026], [0.024, -0.026], [0.024, 0.026], [-0.024, 0.026]];
  const lo = q.map(([b, c]) => P(a0, b, c)), hi = q.map(([b, c]) => P(a0 + w, b, c));
  f.face(lo.toReversed(), C.oak);
  f.face(hi, C.oak);
  for (let i = 0; i < 4; i++) f.face([lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], C.oak);
 }
 if (!f.detail) return;
 // Split-ash bow braces from the shaft to the bar.
 for (const s of sides) {
  tube(f, [P(0, -0.34, 0), P(s * 0.11, -0.19, 0.012), P(s * 0.21, -0.022, 0)], 0.011, C.willow, fine ? 6 : 4);
 }
 // Blunt tapered wooden teeth (no metal anywhere).
 const teeth = fine ? 11 : 7;
 for (let i = 0; i < teeth; i++) {
  const a = -0.3 + 0.6 * i / (teeth - 1);
  f.rod(P(a, 0, 0.012), P(a, 0.012, -0.112), 0.0085, C.cut, fine ? 6 : 3, 0.0052);
  if (fine) f.rod(P(a, 0, 0.024), P(a, -0.002, 0.036), 0.007, C.ash, 4, 0.006);
 }
 // Wedge locking the shaft through the bar.
 treenail(f, P(0, 0.024, 0), P(0, 0.046, 0.002), 0.011, C.cut);
}

// Two freshly bound bundles of long meadow grass near the outbound (-Y) end
// of the hurdle: one standing, one dropped on its side in the grass.
function sheaves(k) {
 k.circle(2.15, -3.35, 0.34);
 grassSheaf(k, 2.15, -3.35, {h: 0.86, w: 0.26, tilt: [-0.07, 0.05], seed: 313});
 if (k.detail === 2) {
  grassTuft(k, 2.42, -3.22, 0.24, 329, 10);
  grassTuft(k, 1.92, -3.55, 0.22, 341, 9);
 }
 k.block(2.65, -4.08, 0.84, 0.48, 0.45);
 lyingSheaf(k, 2.65, -4.08, 0.45, {seed: 389});
 if (k.detail === 2) {
  const s = seat(k, 2.65, -4.08, 0.45);
  grassTuft(s, -0.22, -0.26, 0.24, 389, 10);
  grassTuft(s, 0.26, 0.25, 0.22, 401, 9);
 }
}

// Half-sunken low split-oak rest bench, flat mossy stone pad, overflowing
// woven willow grass-basket, stoneware water jug, coiled hemp binding cord,
// blunt wooden toggle/fid, and folded linen sweat-cloth (Return +Y foreground).
function restCorner(k) {
 const b = seat(k, ...BENCH_POS);
 const fine = k.detail === 2;
 const len = 1.66, width = 0.36, seatH = 0.42;

 // Collision footprints (identical across all 3 LODs)
 b.block(0, 0, len + 0.12, width + 0.14);

 // 1. Two deeply seated charred-oak sleeper chocks supporting the half-log seat
 for (const s of sides) {
  const cx = s * 0.56;
  const lo = groundMin(b, cx, 0, 0.09, 0.19) - 0.12;
  const topH = seatH - 0.085;
  b.box(cx, 0, lo, 0.15, 0.38, topH - lo, C.charred);
  if (k.detail) {
   // Carved cheek blocks cradling the curved bark underside of the half-log
   for (const t of sides) {
    b.box(cx, t * 0.145, topH - 0.02, 0.15, 0.075, 0.065, C.bark);
   }
  }
  if (fine) {
   grassTuft(b, cx + s * 0.10, -0.22, 0.27, 511 + s * 19, 12);
   grassTuft(b, cx - s * 0.04, 0.22, 0.23, 537 + s * 23, 10);
  }
 }

 // 2. Split half-round oak log slab (flat planed top, rounded bark underside)
 const segs = fine ? 6 : 4;
 const halfLogSection = xPos => {
  const pts = [[-width * 0.5, seatH], [width * 0.5, seatH]];
  for (let i = 1; i < segs; i++) {
   const ang = PI * i / segs; // 0 -> PI across rounded underside
   pts.push([width * 0.5 * cos(ang), seatH - 0.115 * sin(ang)]);
  }
  return pts.map(([y, z]) => [xPos, y, z]);
 };
 const leftSec = halfLogSection(-len * 0.5);
 const rightSec = halfLogSection(len * 0.5);
 if(!fine)join(b,leftSec,rightSec,i=>i===0?C.ash:C.bark);
 else{
  benchTop(b,seatH);
  for(let i=1;i<leftSec.length;i++){
   const j=(i+1)%leftSec.length;
   b.face([leftSec[i],leftSec[j],rightSec[j],rightSec[i]],C.bark);
  }
 }
 b.face(leftSec.toReversed(), C.cut);
 b.face(rightSec, C.cut);

 // Through-mortised square oak pegs + locking wedges pinning slab to chocks
 if (k.detail) {
  for (const s of sides) {
   b.box(s * 0.56, 0, seatH - 0.005, 0.046, 0.046, 0.018, C.oak);
   if (fine) b.box(s * 0.56 + 0.012, 0, seatH + 0.008, 0.016, 0.036, 0.012, C.cut);
  }
 }

 // 3. Cloth, binding cord and peg on the split log.
 if (k.detail) benchGoods(b,seatH);

 // 4. Flat mossy limestone pad beside the SW end of the bench (walkable <= 0.07 m),
 //    supporting the stoneware water jug & adjacent overflowing woven willow grass-basket.
 const padX = -0.78, padY = 3.68;
 const padLo = groundMin(k, padX, padY, 0.35, 0.28) - 0.08;
 const padTop = k.g(padX, padY) + 0.062;
 if (k.detail) {
  springStone(k,padX,padY,padLo,padTop);
  if (fine) grassTuft(k, padX - 0.34, padY + 0.18, 0.22, 619, 9);
 }

 // Stoneware water jug standing squarely on the flat stone pad
 const jugX = -0.82, jugY = 3.64;
 k.circle(jugX, jugY, 0.16);
 if (k.detail) fieldJug(k,jugX,jugY,padTop);

 // Woven willow grass-basket overflowing with freshly cut meadow grass
 const bskX = -0.34, bskY = 4.14;
 k.circle(bskX, bskY, 0.34);
 const bskZ = groundMin(k, bskX, bskY, 0.20, 0.20) - 0.02;
 loadedBasket(k, bskX, bskY, bskZ, 0.28, 0.35, 709);
 if (fine) {
  grassTuft(k, bskX + 0.30, bskY + 0.14, 0.25, 727, 10);
  grassTuft(k, bskX - 0.26, bskY + 0.22, 0.23, 739, 9);
 }
}

// Low raked haycock settled into the SE corner of the hollow floor.
function haycock(k) {
 const hx = -3.15, hy = -3.55;
 k.circle(hx, hy, 0.78);
 hayCock(k, hx, hy, {R: 0.68, H: 0.62, seed: 941});
 if (k.detail === 2) {
  const f = seat(k, hx, hy);
  for (let i = 0; i < 6; i++) {
   const a = tau * i / 6 + 0.3;
   grassTuft(f, 0.78 * cos(a), 0.78 * sin(a), 0.26, 977 + i * 29, 10);
  }
 }
}

// Three swaths of mown grass shaken out to cure, following the contour of
// the hollow. The one by the rack is nearly made and lies raked together,
// ready to hang; the middle one is spread wide and half cured; the far one
// was cut last and still lies green where the mower laid it.
function mownSwaths(k) {
 tedSwath(k, SWATH_LINES[0], {half: 0.38, lift: 0.1, dry: 0.9, seed: 1103, comb: 1.2, scatter: 1.2, leafy: 0.1, density: 150});
 tedSwath(k, SWATH_LINES[1], {half: 0.47, lift: 0.075, dry: 0.58, seed: 1217, comb: 1.57, scatter: 1.57, leafy: 0.3, density: 135});
 tedSwath(k, SWATH_LINES[2], {half: 0.4, lift: 0.085, dry: 0.2, seed: 1321, comb: 1.0, scatter: 0.5, leafy: 0.55, density: 150});
}

// Low mossy road-verge entry cobbles (walkable) & old weathered stakes/split-rail
// sinking back into tall encroaching meadow grass along the SE rim.
function sunkenMargins(k) {
 const fine = k.detail === 2;

 // 1. Walkable low mossy entry verge cobbles (strictly <= 0.085 m above ground)
 const vergeStones = [
  [4.35, -4.55, 0.52, 0.40, 0.072, C.stoneA, 1409, 0.22],
  [4.78, -4.18, 0.28, 0.24, 0.052, C.stoneB, 1427, -0.50],
  [4.08, 4.78, 0.48, 0.36, 0.068, C.stoneB, 1451, -0.34]
 ];
 for (const [sx, sy, sw, sd, sh, mat, seed, yaw] of vergeStones) {
  if (!k.detail) continue;
  const lo = groundMin(k, sx, sy, sw * 0.45, sd * 0.45) - 0.08;
  const h = k.g(sx, sy) + sh - lo;
  cobble(k, sx, sy, lo, sw, sd, h, mat, seed, yaw);
  mossPad(k, sx + sw * 0.20, sy - sd * 0.15, k.g(sx, sy) + sh * 0.65, 0.07, 0.06, 0.02, seed + 5, yaw);
  // Keep tufts beside walkable unguarded verge stones strictly <= 0.145 m so walkers step cleanly over.
  if (fine) grassTuft(k, sx - sw * 0.48, sy + sd * 0.32, 0.145, seed + 13, 9);
 }

 // 2. Old leaning weathered oak stakes + single low split-rail on the SE hollow margin
 const pA = [-4.55, 4.25], pB = [-3.45, 5.45];
 const midX = (pA[0] + pB[0]) * 0.5, midY = (pA[1] + pB[1]) * 0.5;
 const railYaw = atan2(pB[0] - pA[0], pB[1] - pA[1]);
 const railLen = hypot(pB[0] - pA[0], pB[1] - pA[1]);
 k.circle(pA[0], pA[1], 0.16);
 k.circle(pB[0], pB[1], 0.16);
 k.block(midX, midY, 0.26, railLen + 0.16, railYaw);

 const nStake = lod(k, 4, 6, 8);
 const gA = k.g(...pA), gB = k.g(...pB);
 // Stake A (leaning slightly SSE into meadow)
 k.rod([pA[0], pA[1], gA - 0.16], [pA[0] - 0.07, pA[1] + 0.03, gA + 0.64], 0.044, C.oldOak, nStake, 0.036);
 // Stake B (shorter, leaning slightly SE)
 k.rod([pB[0], pB[1], gB - 0.16], [pB[0] - 0.05, pB[1] - 0.06, gB + 0.56], 0.042, C.bark, nStake, 0.034);
 // Single low split-rail linking the two old stakes, half-sunken in encroaching grass
 k.beam([pA[0] - 0.03, pA[1] + 0.02, gA + 0.34], [pB[0] - 0.03, pB[1] - 0.03, gB + 0.29], 0.052, 0.068, C.weathered);
 if (fine) {
  lash(k, pA[0] - 0.03, pA[1] + 0.01, gA + 0.35, 0.062, 2, 0.6, 'z');
  treenail(k, [pB[0] - 0.09, pB[1] - 0.04, gB + 0.30], [pB[0] + 0.03, pB[1] - 0.02, gB + 0.30], 0.010, C.cut);
  grassTuft(k, pA[0] + 0.06, pA[1] - 0.08, 0.32, 1511, 14);
  grassTuft(k, pB[0] - 0.08, pB[1] + 0.07, 0.30, 1523, 13);
  grassTuft(k, midX, midY, 0.31, 1543, 14);
 }

 // 3. Solitary old leaning meadow corner stake on the far SE hollow rim
 const sx = -4.55, sy = -2.25, gs = k.g(sx, sy);
 k.circle(sx, sy, 0.14);
 k.rod([sx, sy, gs - 0.16], [sx - 0.08, sy - 0.04, gs + 0.54], 0.042, C.oldOak, nStake, 0.034);
 if (fine) {
  lash(k, sx - 0.04, sy - 0.02, gs + 0.36, 0.052, 2, 1.2, 'z');
  grassTuft(k, sx + 0.06, sy + 0.05, 0.31, 1601, 14);
  grassTuft(k, sx - 0.10, sy - 0.06, 0.28, 1613, 12);
 }
}

export function mowHollow(k) {
 dryingHurdle(k);
 sheaves(k);
 restCorner(k);
 haycock(k);
 mownSwaths(k);
 sunkenMargins(k);
}
