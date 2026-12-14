// Exact body-height trunk collision circles and steep-slope root grounding
// for woodland trees in groves.js.
// - Never mutates roots[] (tree coordinates, species, count, shadows and
//   distant skyline billboards remain bit-for-bit unchanged).
// - Zero extra WebGL samplers (reuses existing groveRelief, wearTex, groveShadeMap).
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {createSlopeBraces} from './forest-footing-brace.js';

const {sin, cos, sqrt, min, max, abs, floor, hypot, atan2, PI} = Math;
const tau = 2 * PI;

// Deterministic PRNG matching groves.js so bole profiles match tree() vertex-for-vertex.
function indexNoise(i) {
 i = Math.imul(i ^ (i >>> 16), 0x7feb352d);
 i = Math.imul(i ^ (i >>> 15), 0x846ca68b);
 return ((i ^ (i >>> 16)) >>> 0) / 4294967296;
}
function random(seed) {
 let state = seed;
 return () => indexNoise(state = (state + 0x9e3779b9) | 0);
}

// Bole sections matching groves.js tree() (thin=false).
const boleSections = [
 [-.122, 1.88], [.004, 1.71], [.038, 1.26], [.114, 1.08],
 [.217, 1.00], [.304, 1.04], [.452, 0.99], [.596, 1.03], [.744, 0.95]
];

function buildBoleProfile(species, variant) {
 const fir = species === 1, birch = species === 3;
 const width = fir ? 2.12 : birch ? 2.67 : 3.9;
 const bark = fir ? 0.152 : birch ? 0.148 : 0.236;
 const lean = fir ? 0.107 : birch ? 0.534 : 0.732;
 const reach = fir ? 0.949 : birch ? 0.923 : 0.873;
 const rnd = random(191872 + variant * 463 + species * 187);
 const skew = rnd() * tau, turn = variant & 1 ? 1 : -1;
 const sides = fir ? 11 : 14;
 const sList = [...boleSections, [reach, 0.56]];

 const rings = sList.map(([z, sr]) => {
  const bx = (0.86 * lean * z * cos(skew) + 0.68 * lean * z * cos(z * 8.7 * turn + skew)) / width;
  const by = (0.86 * lean * z * sin(skew) + 0.68 * lean * z * sin(z * 8.7 * turn + skew)) / width;
  const bore = bark * (1 - z * 0.892) * sr;
  const pts = new Array(sides);
  for (let i = 0; i < sides; i++) {
   const a = skew + i * tau / sides;
   const furrow = 0.134 * cos(5 * a + z * 3.34) + 0.061 * sin(7 * a - 8.5 * z);
   const core = (bore * (1 + furrow * (z < 0.03 ? 1.53 : 0.49))) / width;
   pts[i] = [bx + core * cos(a), by + core * sin(a)];
  }
  return {z, bx, by, pts};
 });

 const N = 190, step = 0.005;
 const cxA = new Float32Array(N + 1);
 const cyA = new Float32Array(N + 1);
 const radA = new Float32Array(N + 1);
 for (let k = 0; k <= N; k++) {
  const zn = min(reach, k * step);
  let j = 1;
  while (j < rings.length - 1 && zn > rings[j].z) j++;
  const r0 = rings[j - 1], r1 = rings[j];
  const f = min(1, max(0, (zn - r0.z) / (r1.z - r0.z)));
  let cx = r0.bx + (r1.bx - r0.bx) * f;
  let cy = r0.by + (r1.by - r0.by) * f;
  const pts = new Array(sides);
  for (let i = 0; i < sides; i++) {
   pts[i] = [
    r0.pts[i][0] + (r1.pts[i][0] - r0.pts[i][0]) * f,
    r0.pts[i][1] + (r1.pts[i][1] - r0.pts[i][1]) * f
   ];
  }
  // Refine toward minimal enclosing circle of the actual polygonal bole slice.
  for (let it = 0; it < 20; it++) {
   let farD = -1, fx = cx, fy = cy;
   for (let i = 0; i < sides; i++) {
    const d = hypot(pts[i][0] - cx, pts[i][1] - cy);
    if (d > farD) { farD = d; fx = pts[i][0]; fy = pts[i][1]; }
   }
   const s = 0.2 / (1 + it * 0.25);
   cx += (fx - cx) * s;
   cy += (fy - cy) * s;
  }
  let rad = 0;
  for (let i = 0; i < sides; i++) rad = max(rad, hypot(pts[i][0] - cx, pts[i][1] - cy));
  cxA[k] = cx; cyA[k] = cy; radA[k] = rad;
 }
 // Also record normalised ground collar radius (zNorm = 0.005) for slope braces.
 const groundRadNorm = radA[1];
 return {cxA, cyA, radA, N, step, reach, groundRadNorm};
}

let cachedProfiles = null;
function getProfiles() {
 if (cachedProfiles) return cachedProfiles;
 cachedProfiles = {};
 for (const sp of [0, 1, 3]) {
  for (const v of [0, 1]) {
   cachedProfiles[`${sp}_${v}`] = buildBoleProfile(sp, v);
  }
 }
 return cachedProfiles;
}

// Exact minimal enclosing circle of two 2D circles.
function mergeCircles(x0, y0, r0, x1, y1, r1) {
 const dx = x1 - x0, dy = y1 - y0, d = hypot(dx, dy);
 if (d + r1 <= r0) return [x0, y0, r0];
 if (d + r0 <= r1) return [x1, y1, r1];
 const R = 0.5 * (d + r0 + r1);
 const t = (R - r0) / d;
 return [x0 + dx * t, y0 + dy * t, R];
}

// Build exact world-space body-passage circles (cx, cy, rad) for every entry in roots[0..count].
// Encloses the actual 3D bole cross-section across the walker's body/camera height band
// [0.89 m crouch eye .. 1.62 m standing eye], shifted to the real leaning trunk centre so
// neither the lean side clips nor the opposite side creates an excess invisible barrier.
// Rocks (type >= 4) and old orchard entries (type === 2) keep their original (x, y, clip).
export function buildBoleCircles(roots, count) {
 const profiles = getProfiles();
 const entries = count >> 3;
 const circles = new Float32Array(entries * 3);
 for (let t = 0; t < count; t += 8) {
  const k = (t >> 3) * 3;
  const x = roots[t], y = roots[t + 1], ang = roots[t + 3];
  const h = roots[t + 4], r = roots[t + 5], type = floor(roots[t + 6]);
  if (type >= 4 || type === 2 || h <= 0.1) {
   circles[k] = x; circles[k + 1] = y; circles[k + 2] = roots[t + 7];
   continue;
  }
  const prof = profiles[`${type}_${ang >= PI ? 1 : 0}`];
  const i0 = min(prof.N, max(0, Math.round((0.89 / h) / prof.step)));
  const i1 = min(prof.N, max(0, Math.round((1.25 / h) / prof.step)));
  const i2 = min(prof.N, max(0, Math.round((1.62 / h) / prof.step)));
  let [cx, cy, rad] = mergeCircles(
   prof.cxA[i0], prof.cyA[i0], prof.radA[i0],
   prof.cxA[i2], prof.cyA[i2], prof.radA[i2]
  );
  [cx, cy, rad] = mergeCircles(cx, cy, rad, prof.cxA[i1], prof.cyA[i1], prof.radA[i1]);
  const co = cos(ang), si = sin(ang);
  circles[k]     = x + (co * cx - si * cy) * r;
  circles[k + 1] = y + (si * cx + co * cy) * r;
  circles[k + 2] = rad * r;
 }
 return circles;
}

// Fit local terrain slope (gx, gy) and convex shoulder sag (m^-1) around each tree's
// buttress root span. Used by footDrape() in canopyVertex and by steep-slope braces.
export function buildSlopeFootings(roots, count, world) {
 const profiles = getProfiles();
 const entries = count >> 3;
 const slopes = new Float32Array(entries * 3);
 const steepMask = new Uint8Array(entries);
 const boleGroundR = new Float32Array(entries);
 const downAngle = new Float32Array(entries);
 let steepCount = 0;

 for (let t = 0; t < count; t += 8) {
  const idx = t >> 3, k = idx * 3;
  const type = floor(roots[t + 6]);
  if (type >= 4 || type === 2) continue;
  const x = roots[t], y = roots[t + 1], z = roots[t + 2];
  const ang = roots[t + 3], r = roots[t + 5];
  if (r <= 0.05) continue;

  const R = max(0.75, min(2.6, 0.38 * r));
  const zpX = world.height(x + R, y), zmX = world.height(x - R, y);
  const zpY = world.height(x, y + R), zmY = world.height(x, y - R);
  if (!Number.isFinite(zpX + zmX + zpY + zmY)) continue;

  const gx = (zpX - zmX) / (2 * R);
  const gy = (zpY - zmY) / (2 * R);
  const slope = hypot(gx, gy);
  let sag = 0;
  if (slope > 0.05 || r > 3.5) {
   const multi = r > 4.2 || slope > 0.25;
   const r1 = R * 0.65, r3 = min(4.5, 0.48 * r);
   const nRings = multi ? 3 : 1;
   for (let ri = 0; ri < nRings; ri++) {
    const rad = !multi ? R : ri === 0 ? r1 : ri === 1 ? R : r3;
    const d = rad * 0.70710678;
    const invR2 = 1 / (rad * rad);
    const pts = [
     [rad, 0], [-rad, 0], [0, rad], [0, -rad],
     [d, d], [d, -d], [-d, d], [-d, -d]
    ];
    for (let p = 0; p < 8; p++) {
     const ox = pts[p][0], oy = pts[p][1];
     const gz = world.height(x + ox, y + oy);
     if (!Number.isFinite(gz)) continue;
     const deficit = (z + gx * ox + gy * oy) - gz;
     if (deficit > 0) sag = max(sag, deficit * invR2);
    }
   }
  }
  const sagCapped = min(sag * 1.15, 2.5);
  slopes[k] = gx; slopes[k + 1] = gy; slopes[k + 2] = sagCapped;

  // Mark steep-slope / sharp-shoulder trees eligible for lightweight downhill brace collars.
  if (slope >= 0.58 || sagCapped >= 0.25) {
   steepMask[idx] = 1;
   steepCount++;
   const prof = profiles[`${type}_${ang >= PI ? 1 : 0}`];
   boleGroundR[idx] = max(0.18, min(1.05, prof.groundRadNorm * r));
   downAngle[idx] = slope > 0.02 ? atan2(-gy, -gx) : ang;
  }
 }
 return {slopes, steepMask, boleGroundR, downAngle, steepCount};
}

// GLSL snippet for groves.js canopyVertex (#ifndef BANK only; leaves grass/herbs untouched).
// Drapes buttress roots (slot == -1, position.z < 0.085) and extends below-grade bole skirt
// (slot < -1.11, position.z < 0) to exact local slope + convex sag without moving anchor.xyz,
// vertical trunk, branches, leaves, shadows or skyline billboards.
export const footingVertex = `
#ifndef BANK
attribute vec3 footing;
vec3 footDrape(vec3 q,float posZ,float slot){
 if(slot>=-.5)return q;
 float r2=dot(q.xy,q.xy);
 float drop=dot(footing.xy,q.xy)-footing.z*r2;
 if(slot<-1.11){
  float w=1.-smoothstep(-.04,0.,posZ);
  q.z+=min(0.,drop)*1.25*w;
  return q;
 }
 float w=1.-smoothstep(.008,.085,posZ);
 if(w<=0.)return q;
 float slope=length(footing.xy);
 float embed=posZ<0.?.12*min(1.,slope+footing.z):0.;
 float shift=drop<0.?drop-embed:min(drop,.35*sqrt(r2));
 q.z+=w*shift;
 return q;
}
#endif
`;

export function createForestFooting({
 roots, count, world, group, U, air, shader, canopyShadow, enableBraces = true
}) {
 const {slopes, steepMask, boleGroundR, downAngle, steepCount} = buildSlopeFootings(roots, count, world);
 const circles = buildBoleCircles(roots, count);
 const braces = enableBraces && group && shader
  ? createSlopeBraces({group, U, air, shader, canopyShadow, maxCount: 64})
  : null;

 // Wrap a groves.js stream() object so its InstancedBufferGeometry receives the
 // per-instance `footing` attribute (gx, gy, sag) with zero extra draw calls.
 function attach(streamObj, geo, maxCount) {
  const arr = new Float32Array(maxCount * 3);
  const attr = new T.InstancedBufferAttribute(arr, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('footing', attr);
  let cursor = 0;
  return {
   add(x, y, z, angle, h, r, color, opacity = 1, rootOffset = -1) {
    if (!streamObj.add(x, y, z, angle, h, r, color, opacity)) return false;
    if (rootOffset >= 0 && rootOffset < count) {
     const k = (rootOffset >> 3) * 3;
     arr[cursor++] = slopes[k];
     arr[cursor++] = slopes[k + 1];
     arr[cursor++] = slopes[k + 2];
    } else {
     arr[cursor++] = 0; arr[cursor++] = 0; arr[cursor++] = 0;
    }
    return true;
   },
   flush() {
    streamObj.flush();
    if (cursor) {
     attr.clearUpdateRanges();
     attr.addUpdateRange(0, cursor);
     attr.needsUpdate = true;
    }
    cursor = 0;
   }
  };
 }

 // Exact shifted body-circle collision query for groves.js blocked().
 function blocked(x, y, r, squares, cell, key) {
  const m = r + (x > 0 && x < 204 && y > 1814 && y < 2269 ? 10.78 : 6.37);
  for (let i = floor((x - m) / cell); i <= floor((x + m) / cell); ++i) {
   for (let j = floor((y - m) / cell); j <= floor((y + m) / cell); ++j) {
    const block = squares.get(key(i, j));
    if (!block) continue;
    for (let t = block.a; t < block.b; t += 8) {
     const k = (t >> 3) * 3;
     const dx = circles[k] - x, dy = circles[k + 1] - y, rr = r + circles[k + 2];
     if (dx * dx + dy * dy < rr * rr) return true;
    }
   }
  }
  return false;
 }

 // Emit a steep-slope downhill brace collar during drawStand() for already-culled trees.
 function brace(t, dist, scale, reflected) {
  if (!braces || reflected) return;
  const idx = t >> 3;
  if (!steepMask[idx]) return;
  const end = 52 * scale;
  if (dist >= end) return;
  const fade = min(1, (end - dist) / (16 * scale));
  if (fade <= 0.004) return;
  const k = idx * 3;
  braces.add(
   roots[t], roots[t + 1], roots[t + 2], downAngle[idx],
   boleGroundR[idx], roots[t + 6], fade,
   slopes[k], slopes[k + 1], slopes[k + 2]
  );
 }

 function flushBraces() {
  if (braces) braces.flush();
 }

 return {
  circles, slopes, steepMask, boleGroundR, downAngle, steepCount,
  attach, blocked, brace, flushBraces, braces
 };
}
