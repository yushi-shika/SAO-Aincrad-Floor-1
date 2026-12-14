// W5: Collapsed forest-edge masonry remnants north of the eastern ruins.
// Dressed limestone kerb courses, a low stepped column plinth stub, a fallen
// half-buried fluted drum and tumbled arch-edge blocks matching the surveyed
// palette of the eastern ruins (mode 12/25/2). Dimensions in metres; +Y runs
// SE along road:east towards the ruin, +X faces SW towards the road verge.
import {
 RUIN_STONES, RUIN_DAMP, RUIN_RECESS, RUIN_FOOT, FOREST_TURF,
 random, pick, groundMin, ashlar, cobble, tumbledBlock, flutedDrum,
 mossCushion, lichenSpot, shelteredTuft
} from './boundary-remnants-kit.js';

const {sin, cos, min, max, PI} = Math;

// Short upright sheared fluted column stub resting on the square plinth.
function uprightFluteStub(k, x, y, z0, radius, hLo, hHi, mat, recessMat, seed) {
 const flutes = k.detail === 2 ? 16 : k.detail === 1 ? 8 : 0;
 const sub = k.detail === 2 ? 3 : 2;
 const n = flutes ? flutes * sub : 8;
 // Moulded torus/chamfer collar ring at the base of the column shaft (detail 2).
 if (k.detail === 2) {
  const cn = 16, rOuter = radius + 0.045, rMid = radius + 0.052;
  const c0 = [], c1 = [], c2 = [];
  for (let i = 0; i < cn; i++) {
   const a = i * 2 * PI / cn, ca = cos(a), sa = sin(a);
   c0.push([x + rOuter * ca, y + rOuter * sa, z0]);
   c1.push([x + rMid * ca, y + rMid * sa, z0 + 0.032]);
   c2.push([x + radius * ca, y + radius * sa, z0 + 0.068]);
  }
  for (let i = 0; i < cn; i++) {
   const j = (i + 1) % cn;
   k.face([c0[i], c0[j], c1[j], c1[i]], RUIN_DAMP);
   k.face([c1[i], c1[j], c2[j], c2[i]], mat);
  }
 }
 const lo = [], hi = [];
 for (let i = 0; i < n; i++) {
  const a = i * 2 * PI / n;
  let r = radius;
  if (flutes) {
   const m = i % sub;
   r *= k.detail === 2 ? (m === 0 ? 1.0 : m === 1 ? 0.915 : 0.988) : (m === 0 ? 1.0 : 0.93);
  }
  const shear = 0.5 * (1 + cos(a - 0.85));
  const jag = k.detail === 2 ? 0.018 * sin(3 * a + seed) + 0.01 * cos(5 * a - seed) : 0;
  const h = hLo + (hHi - hLo) * shear + jag;
  lo.push([x + r * cos(a), y + r * sin(a), z0]);
  hi.push([x + r * 0.99 * cos(a), y + r * 0.99 * sin(a), z0 + h]);
 }
 const cTop = [x, y, z0 + (hLo + hHi) * 0.52];
 for (let i = 0; i < n; i++) {
  const j = (i + 1) % n;
  const sideMat = flutes && (i % sub === 0) ? recessMat : mat;
  k.face([lo[i], lo[j], hi[j], hi[i]], sideMat);
  k.face([cTop, hi[i], hi[j]], i % 2 === 0 ? mat : recessMat);
 }
}

// 1. Collapsed stepped dressed-limestone retaining kerb & plinth along the forest edge.
function retainingKerb(k) {
 // Guard footprints along the two halves of the kerb + the slid coping block.
 k.block(-0.18, -3.75, 0.78, 3.25, 0.03);
 k.block(0.02, -0.78, 0.84, 2.82, -0.05);
 k.block(1.06, -0.45, 0.66, 0.78, 0.34);

 // Course 1: seven weathered limestone blocks seated on a buried dark rubble footing.
 const blocks = [
  [-0.26, -5.00, 0.56, 0.72, 0.21, 0.05, 4],
  [-0.22, -4.22, 0.62, 0.80, 0.26, -0.03, 1],
  [-0.18, -3.40, 0.64, 0.82, 0.31, 0.04, 3],
  [-0.12, -2.56, 0.66, 0.84, 0.34, -0.02, 0],
  [-0.04, -1.70, 0.68, 0.86, 0.35, -0.04, 2],
  [0.04, -0.82, 0.68, 0.84, 0.34, -0.06, 5],
  [0.12, 0.04, 0.64, 0.80, 0.29, -0.05, 1]
 ];
 for (let i = 0; i < blocks.length; i++) {
  const [x, y, w, d, h, yaw, ci] = blocks[i];
  const g0 = k.g(x, y);
  const foot = groundMin(k, x, y, w * 0.5, d * 0.5) - 0.15;
  // Buried foundation bed prevents any gap on the forest-edge slope
  k.box(x, y, foot, w + 0.05, d + 0.04, max(0.06, g0 + 0.05 - foot), RUIN_FOOT, yaw);
  ashlar(k, x, y, g0 + 0.03, w, d, h, RUIN_STONES[ci], 0.022, yaw, RUIN_STONES[(ci + 1) % RUIN_STONES.length]);
  if (k.detail && (i === 1 || i === 3 || i === 5)) {
   mossCushion(k, x - w * 0.42, y + 0.12, g0 + h * 0.72, 0.11, 0.15, 0.045, 7101 + i * 31, yaw);
  }
  if (k.detail === 2 && (i === 0 || i === 2 || i === 4 || i === 6)) {
   shelteredTuft(k, x - w * 0.52, y + 0.08, 0.23, 7201 + i * 29, FOREST_TURF);
  }
 }

 // Course 2: broken upper dressed plinth blocks over the fuller central shoulder (h up to ~0.64 m).
 const upper = [
  [-0.09, -2.18, 0.56, 0.74, 0.27, -0.02, 2],
  [0.01, -1.34, 0.58, 0.78, 0.30, -0.05, 0],
  [0.08, -0.52, 0.54, 0.66, 0.26, -0.08, 3]
 ];
 for (let i = 0; i < upper.length; i++) {
  const [x, y, w, d, h, yaw, ci] = upper[i];
  const zBase = k.g(x, y) + 0.34;
  ashlar(k, x, y, zBase, w, d, h, RUIN_STONES[ci], 0.024, yaw, RUIN_STONES[0]);
  if (k.detail && i !== 1) {
   mossCushion(k, x - 0.14, y + 0.18, zBase + h - 0.01, 0.12, 0.14, 0.042, 7307 + i * 47, yaw);
  }
  if (k.detail === 2 && i === 1) {
   lichenSpot(k, x + 0.06, y - 0.08, zBase + h, 0.09, 0.07, 7351, 0.4);
  }
 }

 // Slid coping stone tumbled down towards the road verge from the fractured southern shoulder.
 {
  const x = 1.06, y = -0.45;
  const g0 = k.g(x, y);
  tumbledBlock(k, x, y, g0 + 0.09, 0.54, 0.68, 0.26, RUIN_STONES[1], 7411, 0.34, 0.14, -0.22, true);
  if (k.detail) {
   mossCushion(k, x - 0.18, y + 0.12, g0 + 0.19, 0.11, 0.10, 0.04, 7433, 0.2);
  }
  if (k.detail === 2) {
   shelteredTuft(k, x + 0.32, y - 0.14, 0.20, 7457, FOREST_TURF);
  }
 }
}

// 2. Stepped square column plinth with short sheared fluted stub + fallen fluted drum.
function columnRemnant(k) {
 // Square plinth stub on the forest side (-X)
 const px = -0.78, py = 2.95, pyaw = 0.06;
 k.block(px, py, 1.06, 1.06, pyaw);
 const pg = k.g(px, py);
 const pFoot = groundMin(k, px, py, 0.52, 0.52) - 0.15;
 k.box(px, py, pFoot, 1.00, 1.00, max(0.08, pg + 0.05 - pFoot), RUIN_FOOT, pyaw);
 ashlar(k, px, py, pg + 0.02, 0.94, 0.94, 0.21, RUIN_STONES[3], 0.024, pyaw, RUIN_STONES[2]);
 ashlar(k, px, py, pg + 0.22, 0.78, 0.78, 0.13, RUIN_STONES[1], 0.020, pyaw, RUIN_STONES[0]);
 // Short diagonally sheared fluted base stub rising off the plinth (max height ~0.62 m)
 uprightFluteStub(k, px, py, pg + 0.34, 0.33, 0.11, 0.27, RUIN_STONES[2], RUIN_RECESS, 8111);
 if (k.detail) {
  mossCushion(k, px - 0.32, py + 0.26, pg + 0.23, 0.14, 0.13, 0.045, 8123, 0.3);
  mossCushion(k, px + 0.22, py - 0.28, pg + 0.35, 0.11, 0.10, 0.038, 8147, -0.2);
 }
 if (k.detail === 2) {
  shelteredTuft(k, px - 0.54, py + 0.18, 0.24, 8161, FOREST_TURF);
  shelteredTuft(k, px + 0.42, py + 0.46, 0.21, 8179, FOREST_TURF);
 }

 // Fallen half-buried fluted limestone column drum resting downhill towards the road (+X).
 const dx = 0.62, dy = 3.25, dyaw = 0.62, dpitch = 0.085;
 const dr = 0.345, dlen = 1.06;
 k.block(dx, dy, dr * 2 + 0.12, dlen + 0.16, dyaw);
 const dg = k.g(dx, dy);
 // Seat drum centre at g + 0.22 so ~12.5 cm of the lower cylinder sits deep in the turf.
 flutedDrum(k, dx, dy, dg + 0.22, dr, dlen, RUIN_STONES[2], RUIN_RECESS, 8231, dyaw, dpitch);
 // Small weathered limestone spalls settled in the soil at the fractured +Y end of the drum.
 if (k.detail === 2) {
  const spalls = [[1.06, 3.82, 0.22, 0.18, 0.08], [1.24, 3.55, 0.16, 0.14, 0.06], [0.84, 3.96, 0.18, 0.15, 0.07]];
  for (let i = 0; i < spalls.length; i++) {
   const [sx, sy, sw, sd, sh] = spalls[i];
   const sb = groundMin(k, sx, sy, 0.10, 0.10) - 0.06;
   cobble(k, sx, sy, sb, sw, sd, k.g(sx, sy) + sh - sb, RUIN_STONES[(i + 2) % RUIN_STONES.length], 8251 + i * 23, i * 1.1);
  }
 }
 if (k.detail) {
  // Damp moss tucked along the top flutes and shaded soil pocket
  mossCushion(k, dx - 0.08, dy - 0.12, dg + 0.53, 0.13, 0.15, 0.036, 8243, dyaw);
  mossCushion(k, dx - 0.28, dy + 0.18, dg + 0.14, 0.16, 0.14, 0.055, 8269, dyaw + 0.5);
 }
 if (k.detail === 2) {
  lichenSpot(k, dx + 0.12, dy + 0.18, dg + 0.555, 0.08, 0.06, 8287, dyaw);
  shelteredTuft(k, dx + 0.44, dy - 0.22, 0.22, 8293, FOREST_TURF);
  shelteredTuft(k, dx - 0.42, dy - 0.36, 0.20, 8311, FOREST_TURF);
 }
}

// 3. Tumbled arch/coping blocks + flush sunken fragments dissolving into the forest floor.
function tumbledFragments(k) {
 // Two low tumbled dressed voussoir/coping blocks SE of the fallen drum
 const big = [
  [0.14, 4.92, 0.52, 0.62, 0.28, -0.42, 0.16, 0.18, 4, 8401],
  [1.18, 4.65, 0.44, 0.50, 0.24, 0.88, -0.14, 0.21, 6, 8429]
 ];
 for (const [x, y, w, d, h, yaw, pitch, roll, ci, seed] of big) {
  k.block(x, y, w + 0.14, d + 0.14, yaw);
  const g0 = k.g(x, y);
  tumbledBlock(k, x, y, g0 + h * 0.34, w, d, h, RUIN_STONES[ci], seed, yaw, pitch, roll, true);
  if (k.detail) {
   mossCushion(k, x - 0.12, y + 0.10, g0 + h * 0.68, 0.10, 0.09, 0.036, seed + 19, yaw);
  }
 }

 // Flush sunken paving slabs in the walkable breach (v = +0.7..+2.4) and fading tails.
 // All stay strictly <= 0.115 m above ground so walkers pass straight over without collision.
 const flush = [
  [-0.08, 1.18, 0.52, 0.44, 0.095, 0.12, 3],
  [0.24, 1.84, 0.48, 0.38, 0.085, -0.22, 5],
  [-0.36, 2.02, 0.36, 0.32, 0.075, 0.41, 4],
  // NW buried tail emerging from turf
  [-0.32, -5.78, 0.46, 0.40, 0.10, 0.18, 5],
  [0.34, -5.42, 0.30, 0.26, 0.08, -0.35, 6],
  // Road-side and SE scattered limestone spalls fading towards existing forest boulders
  [1.42, 1.38, 0.36, 0.30, 0.095, 0.52, 2],
  [1.56, 2.28, 0.28, 0.24, 0.08, -0.48, 4],
  [-0.44, 5.65, 0.42, 0.34, 0.09, 0.32, 3],
  [0.72, 5.74, 0.32, 0.28, 0.085, -0.18, 5],
  [1.48, 5.52, 0.26, 0.24, 0.075, 0.74, 6]
 ];
 for (let i = 0; i < flush.length; i++) {
  if (!k.detail && i % 2 === 1) continue;
  const [x, y, w, d, h, yaw, ci] = flush[i];
  const base = groundMin(k, x, y, w * 0.45, d * 0.45) - 0.08;
  const rise = min(0.112, h);
  cobble(k, x, y, base, w, d, k.g(x, y) + rise - base, RUIN_STONES[ci], 8601 + i * 71, yaw);
  if (k.detail === 2 && i % 3 === 0) {
   mossCushion(k, x + w * 0.2, y + 0.06, k.g(x, y) + rise * 0.6, 0.07, 0.08, 0.025, 8707 + i * 37, yaw);
  }
 }
}

export function ruinVerge(k) {
 retainingKerb(k);
 columnRemnant(k);
 tumbledFragments(k);
}
