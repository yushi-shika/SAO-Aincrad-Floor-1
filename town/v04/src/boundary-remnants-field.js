// W2: An old mossy field-boundary cobble row on the south-east plain shelf.
// Low clearance stones gathered along a forgotten furrow edge, weathered and
// broken by two wide turf breaches so walkers pass freely. Dimensions in metres;
// +Y runs NNW along the old headland line, +X faces ENE towards the orchard trees.
import {
 FIELD_STONES, FIELD_DARK, TURF, random, pick, groundMin,
 cobble, mossCushion, lichenSpot, shelteredTuft
} from './boundary-remnants-kit.js';

const {sin, cos, min, max, hypot, atan2} = Math;

// Gentle natural headland curve (slight bend at the old corner stone near v = -0.5).
function spineX(v) {
 return 0.38 * sin(v * 0.24 + 0.35) + (v > -0.6 ? -0.055 * (v + 0.6) : 0.03 * (v + 0.6));
}
function spineYaw(v) {
 const dx = spineX(v + 0.2) - spineX(v - 0.2);
 return atan2(dx, 0.4);
}

// Build one dry-laid low clearance stone run along v0..v1.
// Profile tapers smoothly down at both ends into half-buried cobbles.
function stoneRun(k, v0, v1, peakH, halfW, seed, guard) {
 const rand = random(seed);
 const len = v1 - v0;
 // Guard footprint strictly matches the raised core where stone rises > 0.164 m.
 if (guard) {
  const vm = (v0 + v1) * 0.5;
  const xm = spineX(vm);
  const yaw = spineYaw(vm);
  // Segment into ~2.4 m sub-boxes so the collision tightly hugs the curve.
  const segs = max(1, Math.round(len / 2.2));
  for (let s = 0; s < segs; s++) {
   const a = v0 + len * s / segs, b = v0 + len * (s + 1) / segs;
   const m = (a + b) * 0.5, xa = spineX(a), xb = spineX(b), xc = spineX(m);
   const slen = hypot(xb - xa, b - a);
   k.block(xc, m, halfW * 2 + 0.16, slen + 0.14, atan2(xb - xa, b - a));
  }
 }

 // Base bedding course: staggered large fieldstones deeply seated into the turf.
 const stepBase = k.detail === 0 ? 0.92 : 0.62;
 let v = v0 + 0.18;
 let idx = 0;
 while (v < v1 - 0.12) {
  const f = (v - v0) / len;
  const taper = min(1, f * 4.2, (1 - f) * 4.2);
  const sv = stepBase * (0.82 + 0.34 * rand());
  const vc = min(v1 - 0.16, v + sv * 0.5);
  const xc = spineX(vc);
  const yaw = spineYaw(vc) + (rand() - 0.5) * 0.28;
  const wStone = halfW * (1.35 + 0.45 * rand()) * (0.72 + 0.28 * taper);
  const lStone = sv * (0.94 + 0.18 * rand());
  const hAbove = peakH * (0.58 + 0.26 * taper) * (0.84 + 0.30 * rand());
  const base = groundMin(k, xc, vc, wStone * 0.45, lStone * 0.45) - 0.11;
  const topH = k.g(xc, vc) + hAbove - base;
  const tiltY = (k.g(xc, vc + 0.3) - k.g(xc, vc - 0.3)) / 0.6;
  const mat = pick(FIELD_STONES, rand());
  const lat = (rand() - 0.5) * 0.12;
  cobble(k, xc + lat, vc, base, wStone, lStone, topH, mat, seed + idx * 73, yaw, (rand() - 0.5) * 0.08, tiltY);

  // Recessed dark earth-and-rubble packing chinks between base stones (detail 2 only).
  if (k.detail === 2 && idx % 2 === 0 && taper > 0.55) {
   const cx = xc - lat * 0.6 + (idx % 4 === 0 ? 0.18 : -0.18);
   const cb = k.g(cx, vc) - 0.08;
   cobble(k, cx, vc + 0.14, cb, 0.24 + 0.08 * rand(), 0.26 + 0.08 * rand(), 0.19 + 0.06 * rand(), FIELD_DARK, seed + idx * 109 + 11, yaw + 0.5);
  }

  // Upper capping cobbles along the fuller middle of the run (keeps height 0.26..0.42 m).
  if (taper > 0.48 && rand() < (k.detail === 0 ? 0.45 : 0.78)) {
   const capW = wStone * (0.64 + 0.18 * rand());
   const capL = lStone * (0.66 + 0.22 * rand());
   const capRise = peakH * (0.34 + 0.22 * rand()) * taper;
   const capBase = k.g(xc, vc) + hAbove - 0.07;
   const capLat = (rand() - 0.5) * 0.10;
   const capMat = pick(FIELD_STONES, rand());
   cobble(k, xc + capLat, vc + (rand() - 0.5) * 0.08, capBase, capW, capL, capRise + 0.06, capMat, seed + idx * 157 + 29, yaw + (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.06, tiltY);

   // Damp moss tucked on the shaded N/E shoulder and joint crevice
   if (k.detail && rand() < 0.68) {
    mossCushion(k, xc + capLat + capW * 0.28, vc + 0.06, capBase + 0.04, 0.09 + 0.06 * rand(), 0.11 + 0.07 * rand(), 0.035 + 0.02 * rand(), seed + idx * 211 + 5, yaw);
   }
   // Pale crusty lichen on sunlit upper stone shoulder
   if (k.detail === 2 && rand() < 0.42) {
    lichenSpot(k, xc + capLat - 0.04, vc, capBase + capRise - 0.005, 0.06 + 0.04 * rand(), 0.05 + 0.03 * rand(), seed + idx * 251, yaw + 0.3);
   }
  } else if (k.detail && rand() < 0.55) {
   mossCushion(k, xc + 0.14, vc, k.g(xc, vc) + hAbove - 0.03, 0.08 + 0.05 * rand(), 0.10 + 0.06 * rand(), 0.032, seed + idx * 223, yaw);
  }

  // Occasional small side spall settled in the grass verge (strictly <= 0.13 m above ground).
  if (k.detail === 2 && rand() < 0.48) {
   const side = rand() < 0.5 ? -1 : 1;
   const sx = xc + side * (halfW + 0.18 + 0.18 * rand());
   const sy = vc + (rand() - 0.5) * 0.35;
   const sb = groundMin(k, sx, sy, 0.14, 0.14) - 0.07;
   const sh = k.g(sx, sy) + 0.075 + 0.045 * rand() - sb;
   cobble(k, sx, sy, sb, 0.22 + 0.14 * rand(), 0.19 + 0.12 * rand(), sh, pick(FIELD_STONES, rand()), seed + idx * 313, rand() * 3.14);
  }

  // Sheltered grass tufts nestled against the base seam
  if (k.detail === 2 && idx % 2 === 1) {
   const side = idx % 4 === 1 ? 1 : -1;
   shelteredTuft(k, xc + side * (halfW + 0.07), vc + 0.12, 0.19 + 0.07 * rand(), seed + idx * 389, TURF);
  }

  v += sv;
  idx++;
 }
}

// Half-buried flat clearance cobbles in the walkable breaches and fading tails.
// Every stone stays strictly <= 0.12 m above ground so walkers step cleanly over.
function sunkenCobbles(k, pts, seed) {
 const rand = random(seed);
 for (let i = 0; i < pts.length; i++) {
  if (!k.detail && i % 2 === 1) continue;
  const [x, y, w, d, h] = pts[i];
  const base = groundMin(k, x, y, w * 0.45, d * 0.45) - 0.08;
  const rise = min(0.115, h);
  const top = k.g(x, y) + rise - base;
  const yaw = rand() * 3.14;
  cobble(k, x, y, base, w, d, top, pick(FIELD_STONES, rand()), seed + i * 97, yaw);
  if (k.detail === 2 && i % 2 === 0) {
   mossCushion(k, x + w * 0.22, y + d * 0.12, k.g(x, y) + rise * 0.55, 0.065, 0.075, 0.025, seed + i * 149, yaw);
  }
 }
}

// Weathered, uninscribed rounded limestone boundary boulder anchoring the headland bend.
// Low (~0.56 m above ground), deeply seated (-0.16 m), moss-collared at the base.
function cornerStone(k) {
 const v = -0.52, x = spineX(v) + 0.04;
 const base = groundMin(k, x, v, 0.36, 0.34) - 0.16;
 const g0 = k.g(x, v);
 const h = g0 + 0.54 - base;
 k.circle(x, v, 0.44);
 // Broad seated footing stone + slightly leaning main weathered monolith
 cobble(k, x, v, base, 0.72, 0.66, h, ['limestone', '#bdb09a'], 9041, 0.24, 0.06, -0.04);
 // Nested wedging stones around the base collar
 const wedges = [
  [x - 0.34, v - 0.22, 0.28, 0.24, 0.13],
  [x + 0.33, v + 0.18, 0.26, 0.22, 0.12],
  [x + 0.28, v - 0.25, 0.24, 0.20, 0.11]
 ];
 for (let i = 0; i < wedges.length; i++) {
  if (!k.detail) continue;
  const [wx, wy, ww, wd, wh] = wedges[i];
  const wb = groundMin(k, wx, wy, 0.12, 0.12) - 0.07;
  cobble(k, wx, wy, wb, ww, wd, k.g(wx, wy) + wh - wb, pick(FIELD_STONES, (i * 0.31 + 0.2) % 1), 9101 + i * 53, i * 0.9);
 }
 // Damp moss collar on the shaded N/E shoulder and lichen cap on the weathered crown
 if (k.detail) {
  mossCushion(k, x + 0.20, v + 0.16, g0 + 0.24, 0.15, 0.13, 0.05, 9203, 0.4);
  mossCushion(k, x - 0.18, v + 0.22, g0 + 0.12, 0.14, 0.12, 0.045, 9217, -0.3);
 }
 if (k.detail === 2) {
  lichenSpot(k, x - 0.05, v - 0.04, g0 + 0.525, 0.11, 0.08, 9241, 0.2);
  shelteredTuft(k, x + 0.39, v + 0.08, 0.24, 9277, TURF);
  shelteredTuft(k, x - 0.38, v + 0.14, 0.21, 9293, TURF);
 }
}

export function fieldBoundary(k) {
 // 1. South-east low clearance run (v = -8.6 .. -3.8), tapering out into buried cobbles southwards.
 stoneRun(k, -8.6, -3.8, 0.34, 0.32, 4103, true);
 // South fading tail (strictly flush <= 0.115 m, walkable)
 sunkenCobbles(k, [
  [spineX(-9.15) - 0.06, -9.15, 0.42, 0.36, 0.11],
  [spineX(-9.68) + 0.12, -9.68, 0.34, 0.30, 0.095],
  [spineX(-10.15) - 0.14, -10.15, 0.26, 0.22, 0.075],
  [spineX(-9.40) + 0.44, -9.40, 0.22, 0.20, 0.065]
 ], 4201);

 // 2. Main walkable breach (v = -3.8 .. -0.8, 3.0 m wide): sunken flat stepping/clearance cobbles only.
 sunkenCobbles(k, [
  [spineX(-3.25) + 0.15, -3.25, 0.38, 0.32, 0.09],
  [spineX(-2.55) - 0.22, -2.55, 0.30, 0.26, 0.075],
  [spineX(-1.85) + 0.08, -1.85, 0.44, 0.34, 0.085],
  [spineX(-1.32) - 0.16, -1.32, 0.28, 0.24, 0.08]
 ], 4309);

 // 3. Central bend & weathered headland corner boulder (v = -0.52 .. +4.5).
 cornerStone(k);
 stoneRun(k, -0.05, 4.55, 0.38, 0.35, 4421, true);

 // 4. North walkable breach (v = +4.55 .. +7.35, 2.8 m wide): open grass with 3 sunken fieldstones.
 sunkenCobbles(k, [
  [spineX(5.15) - 0.12, 5.15, 0.34, 0.28, 0.09],
  [spineX(6.05) + 0.18, 6.05, 0.38, 0.30, 0.08],
  [spineX(6.85) - 0.08, 6.85, 0.30, 0.26, 0.085]
 ], 4517);

 // 5. North-west low crumbling remnant (v = +7.35 .. +9.45) + buried tail cobbles.
 stoneRun(k, 7.35, 9.45, 0.26, 0.29, 4637, true);
 sunkenCobbles(k, [
  [spineX(9.92) + 0.08, 9.92, 0.34, 0.28, 0.095],
  [spineX(10.38) - 0.15, 10.38, 0.26, 0.22, 0.07],
  [spineX(9.75) - 0.42, 9.75, 0.22, 0.18, 0.065]
 ], 4729);
}
