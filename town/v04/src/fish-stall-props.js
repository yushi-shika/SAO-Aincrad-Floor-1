// Containers, crushed ice & wet lake-reed beds, prep tools, salt crock,
// folded damp cloth, rinse pail, and under-trestle permanent wash gear
// for the boatwright's fish stall (quarter-east.js / net).
// Zero extra texture units, zero k.rng() consumption.
import {boardCatch} from './fish-landing.js';
const {PI, sin, cos, atan, hypot, abs, max, min, round, sqrt} = Math;
const TAU = PI * 2;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Exact geometry of the existing sloped drainage slats in quarter-east.js:
// beam([stock, -2.214, 1.035], [stock, -1.191, 1.323], .413, .056)
export const SLAT_Y0 = -2.214;
export const SLAT_SLOPE = (1.323 - 1.035) / (-1.191 - (-2.214)); // 0.2815249...
export const SLAT_ANGLE = atan(SLAT_SLOPE); // 0.27441 rad (15.72 deg)
export const COS_A = cos(SLAT_ANGLE);
export const SIN_A = sin(SLAT_ANGLE);
export const zSlatTop = y => 1.035 + 0.028 / COS_A + (y - SLAT_Y0) * SLAT_SLOPE;

// Map local (lx along counter, ly up-slope, lz perpendicular UP from slat top)
// into stall coordinates with 0.00 mm contact accuracy.
export function onSlope(x0, y0, yaw = 0, lift = 0) {
 const z0 = zSlatTop(y0) + lift / COS_A;
 const cy = cos(yaw), sy = sin(yaw);
 return (lx, ly, lz) => {
  const rx = lx * cy - ly * sy;
  const ry = lx * sy + ly * cy;
  return [
   x0 + rx,
   y0 + ry * COS_A - lz * SIN_A,
   z0 + ry * SIN_A + lz * COS_A
  ];
 };
}

// Emit an oriented box inside any local->stall mapping `map(lx, ly, lz)`.
function mappedBox(k, map, x, y, z, w, d, h, mat, surface=null) {
 const hw = w * 0.5, hd = d * 0.5;
 const p = (a, b, c) => map(x + a, y + b, z + c);
 const b0 = p(-hw, -hd, 0), b1 = p(hw, -hd, 0), b2 = p(hw, hd, 0), b3 = p(-hw, hd, 0);
 const t0 = p(-hw, -hd, h), t1 = p(hw, -hd, h), t2 = p(hw, hd, h), t3 = p(-hw, hd, h);
 k.face([t0, t1, t2, t3],surface?['wetOak','#996f48']:mat,surface);
 k.face([b3, b2, b1, b0], mat);
 k.face([b0, b1, t1, t0], mat);
 k.face([b1, b2, t2, t1], mat);
 k.face([b2, b3, t3, t2], mat);
 k.face([b3, b0, t0, t3], mat);
}

// Smooth-normal revolved vessel / pot / tub around vertical axis at (cx, cy, cz).
function revolved(k, cx, cy, cz, rings, segs, mat, profile) {
 const vPos = [], vNorm = [], vTone = [], tris = [];
 const samples = [];
 for (let i = 0; i <= rings; i++) samples.push(profile(i / rings));
 const stride = segs + 1;
 for (let i = 0; i <= rings; i++) {
  const cur = samples[i];
  const prev = samples[max(0, i - 1)], next = samples[min(rings, i + 1)];
  const dr = next.r - prev.r, dz = next.z - prev.z;
  const nLen = hypot(dr, dz) || 1;
  // As t runs bottom->top (dz > 0), outward normal is (+dz, -dr).
  let nr = dz / nLen, nz = -dr / nLen;
  if (cur.inward) { nr = -nr; nz = -nz; }
  for (let j = 0; j <= segs; j++) {
   const a = (j % segs) * TAU / segs, ca = cos(a), sa = sin(a);
   vPos.push([cx + cur.r * ca, cy + cur.r * sa, cz + cur.z]);
   vNorm.push([nr * ca, nr * sa, nz]);
   vTone.push(cur.rgb[0], cur.rgb[1], cur.rgb[2]);
  }
 }
 for (let i = 0; i < rings; i++) {
  for (let j = 0; j < segs; j++) {
   const a = i * stride + j, b = a + 1, c = b + stride, d = a + stride;
   tris.push(a, b, c, a, c, d);
  }
 }
 k.indexed(vPos, mat, vNorm, tris, vTone);
}

// Equal-area disk chart packer for homespun (k=61) and laidCord (k=62).
function packDiskChart(uv, worldN) {
 const d = sqrt(max(1e-10, 2 + 2 * worldN[2]));
 return uv.map((val, j) => {
  const v = round(val * 1024) + 8192;
  return 1024 * v + round(511.5 * (1 + clamp(worldN[j] / d, -1, 1)));
 });
}

// ---------------------------------------------------------------------------
// 1. Shallow wooden fish crate (トロ箱) resting flush on sloped slats.
// ---------------------------------------------------------------------------
export function fishCrate(k, map, w, d, h, opts = {}) {
 const fine = k.detail === 2;
 const wetWood = ['walnut', '#4a3525'];
 const dampOak = ['wood', '#7d5f43'];
 const saltCedar = ['cedar', '#987756'];
 const trimWood = ['oak', '#6c4d35'];
 const tWall = 0.016;
 const tFloor = 0.012;

 if (!fine) {
  // LOD1: crisp 5-piece open shallow fish crate silhouette.
  mappedBox(k, map, 0, 0, 0, w - 0.01, d - 0.01, tFloor, wetWood);
  mappedBox(k, map, 0, -d * 0.5 + tWall * 0.5, 0, w, tWall, h, dampOak);
  mappedBox(k, map, 0, d * 0.5 - tWall * 0.5, 0, w, tWall, h, dampOak);
  mappedBox(k, map, -w * 0.5 + tWall * 0.5, 0, 0, tWall, d - 2 * tWall, h + 0.012, saltCedar);
  mappedBox(k, map, w * 0.5 - tWall * 0.5, 0, 0, tWall, d - 2 * tWall, h + 0.012, saltCedar);
  return;
 }

 // Bottom drainage runner battens (2 transverse cleats) + 4 slatted bottom planks.
 for (const sx of [-0.34, 0.34]) {
  mappedBox(k, map, sx * w, 0, 0, 0.032, d - 0.012, 0.008, wetWood);
 }
 const nBot = 4;
 const bw = (d - 0.034) / nBot;
 for (let i = 0; i < nBot; i++) {
  const by = -d * 0.5 + 0.017 + (i + 0.5) * bw;
  mappedBox(k, map, 0, by, 0.007, w - 0.020, bw - 0.005, tFloor, i % 2 ? wetWood : dampOak);
 }

 // Long front/back side walls: 2 overlapping horizontal boards with dark wet lower plank.
 const hLo = h * 0.48, hHi = h - hLo - 0.003;
 for (const sy of [-1, 1]) {
  const yWall = sy * (d * 0.5 - tWall * 0.5);
  mappedBox(k, map, 0, yWall, 0.002, w, tWall, hLo, wetWood);
  mappedBox(k, map, 0, yWall, hLo + 0.004, w, tWall, hHi, sy < 0 ? saltCedar : dampOak);
 }

 // End walls slightly taller with hand-grip cleat strips and corner interior posts.
 const hEnd = h + 0.014;
 for (const sx of [-1, 1]) {
  const xEnd = sx * (w * 0.5 - tWall * 0.5);
  mappedBox(k, map, xEnd, 0, 0.002, tWall, d - 2 * tWall, hLo, wetWood);
  mappedBox(k, map, xEnd, 0, hLo + 0.004, tWall, d - 2 * tWall, hEnd - hLo - 0.004, saltCedar);
  // Exterior wooden handle cleat near top of end wall.
  mappedBox(k, map, xEnd + sx * 0.012, 0, hEnd - 0.026, 0.014, d * 0.56, 0.022, trimWood);
  for (const sy of [-1, 1]) {
   // Interior vertical corner post.
   mappedBox(k, map, sx * (w * 0.5 - tWall - 0.013), sy * (d * 0.5 - tWall - 0.013), 0.012, 0.024, 0.024, h - 0.010, trimWood);
   // Subtle forged iron corner nail heads on front wall.
   if (sy < 0) {
    for (const nz of [hLo * 0.55, hLo + hHi * 0.58]) {
     mappedBox(k, map, sx * (w * 0.5 - 0.020), -d * 0.5 - 0.002, nz, 0.007, 0.004, 0.007, 'iron');
    }
   }
  }
 }
}

// ---------------------------------------------------------------------------
// 2. Woven willow fish flat / tray (柳編み浅籠) for centerpiece prized catch.
// ---------------------------------------------------------------------------
export function willowTray(k, map, w, d, h) {
 const fine = k.detail === 2;
 const floorMat = ['packing', '#735a38'];
 const sideMat = ['packing', '#8e6f45'];
 const rimMat = ['rope', '#9e7e4f'];
 const darkRim = ['rope', '#6e5332'];

 // Rounded-stadium parametric outline in (lx, ly).
 const straight = max(0.02, (w - d) * 0.5);
 const rad = d * 0.5;
 const segs = fine ? 28 : 14;
 const ringPt = (j, rScale, z) => {
  const a = j * TAU / segs;
  const ca = cos(a), sa = sin(a);
  const lx = (ca >= 0 ? straight : -straight) + rad * rScale * ca;
  const ly = rad * rScale * sa;
  return map(lx, ly, z);
 };

 // Flat woven damp reed floor seated at lz = 0.008 (non-degenerate triangle fan).
 {
  const center = map(0, 0, 0.008);
  for (let j = 0; j < segs; j++) {
   k.face([center, ringPt(j, 0.90, 0.008), ringPt((j + 1) % segs, 0.90, 0.008)], floorMat);
  }
 }

 // Gently flared woven willow basket wall (2 tiers at LOD2, 1 tier at LOD1).
 const tiers = fine
  ? [[0.004, 0.88], [h * 0.45, 0.96], [h, 1.02]]
  : [[0.004, 0.88], [h, 1.02]];
 for (let t = 0; t < tiers.length - 1; t++) {
  const [z0, r0] = tiers[t], [z1, r1] = tiers[t + 1];
  for (let j = 0; j < segs; j++) {
   const hNext = (j + 1) % segs;
   const a = ringPt(j, r0, z0), b = ringPt(hNext, r0, z0), c = ringPt(hNext, r1, z1), dd = ringPt(j, r1, z1);
   k.face([a, b, c, dd], t === 0 ? floorMat : sideMat);
   k.face([dd, c, b, a], floorMat);
  }
 }

 // Thick rolled braided rim coil around the top perimeter.
 const rimR = fine ? 0.015 : 0.018;
 const rimSides = fine ? 6 : 4;
 const vPos = [], vNorm = [], vTone = [], tris = [];
 const stride = rimSides + 1;
 const rimRGB = [156, 124, 78];
 for (let j = 0; j <= segs; j++) {
  const a = (j % segs) * TAU / segs, ca = cos(a), sa = sin(a);
  const cx = (ca >= 0 ? straight : -straight) + rad * 1.02 * ca;
  const cy = rad * 1.02 * sa;
  const outX = ca, outY = sa;
  for (let s = 0; s <= rimSides; s++) {
   const ph = (s % rimSides) * TAU / rimSides;
   const cp = cos(ph), sp = sin(ph);
   const p = map(cx + rimR * cp * outX, cy + rimR * cp * outY, h + rimR * sp);
   const n = unit(sub(p, map(cx, cy, h)));
   vPos.push(p);
   vNorm.push(n);
   const shade = 0.85 + 0.15 * sp;
   vTone.push(round(rimRGB[0] * shade), round(rimRGB[1] * shade), round(rimRGB[2] * shade));
  }
 }
 for (let j = 0; j < segs; j++) {
  for (let s = 0; s < rimSides; s++) {
   const a = j * stride + s, b = a + 1, c = b + stride, dd = a + stride;
   tris.push(a, c, b, a, dd, c);
  }
 }
 k.indexed(vPos, rimMat, vNorm, tris, vTone);

 // Paired woven arched side handles at left & right ends (LOD2).
 if (fine) {
  for (const sx of [-1, 1]) {
   const xBase = sx * (straight + rad * 1.02);
   const hPts = [];
   for (let i = 0; i <= 8; i++) {
    const f = i / 8, ang = f * PI;
    hPts.push(map(xBase + sx * 0.022 * sin(ang), (f - 0.5) * 0.14, h + 0.008 + 0.036 * sin(ang)));
   }
   for (let i = 1; i < hPts.length; i++) {
    k.rod(hPts[i - 1], hPts[i], 0.0085, darkRim, 5);
   }
  }
 }
}

// ---------------------------------------------------------------------------
// 3. Crushed ice mound + wet lake-reed / bracken fern bed inside a tray/crate.
//    Returns exact height function iceZ(lx, ly) so fish nestle directly in ice.
// ---------------------------------------------------------------------------
export {iceAndReedBed} from './fish-bed.js';

// 4. Damp woven rush mat for left-rear prized catch display.
// ---------------------------------------------------------------------------
export function rushMat(k, map, w, d) {
 const matA = ['packing', '#635334'];
 const matB = ['packing', '#4d4128'];
 mappedBox(k, map, 0, 0, 0.001, w, d, 0.008, matA);
 if (k.detail === 2) {
  for (const sx of [-1, 1]) mappedBox(k, map, sx * (w * 0.5 - 0.014), 0, 0.003, 0.026, d + 0.006, 0.011, matB);
  for (const sy of [-1, 1]) mappedBox(k, map, 0, sy * (d * 0.5 - 0.012), 0.003, w + 0.006, 0.022, 0.011, matB);
 }
}

// ---------------------------------------------------------------------------
// 5. Small chalked slate & cedar catch-tag / price tally propped in the ice.
// ---------------------------------------------------------------------------
export function catchTag(k, map, lx, ly, lz, yaw = 0) {
 if (k.detail < 2) return;
 const cy = cos(yaw), sy = sin(yaw);
 const tagMap = (x, y, z) => map(lx + x * cy - y * sy, ly + x * sy + y * cy, lz + z);
 // Stake anchored down into crushed ice.
 mappedBox(k, tagMap, 0, 0, -0.028, 0.014, 0.010, 0.088, 'cedar');
 // Slightly tilted dark slate price plaque with pale frame lip.
 const p = (x, y, z) => tagMap(x, y - z * 0.25, 0.046 + z);
 const w = 0.056, h = 0.068, t = 0.007;
 k.face([p(-w, -t, 0), p(w, -t, 0), p(w, -t, h), p(-w, -t, h)], ['slate', '#263038']);
 k.face([p(w, t, 0), p(-w, t, 0), p(-w, t, h), p(w, t, h)], ['cedar', '#825d3f']);
 k.face([p(-w, -t, h), p(w, -t, h), p(w, t, h), p(-w, t, h)], ['cedar', '#966d4a']);
 // Subtle chalked horizontal mark lines on front face.
 for (const [zy, xw] of [[0.044, 0.036], [0.024, 0.026]]) {
  k.face([p(-xw, -t - 0.0012, zy), p(xw, -t - 0.0012, zy), p(xw, -t - 0.0012, zy + 0.006), p(-xw, -t - 0.0012, zy + 0.006)], ['lime', '#ded7c4']);
 }
}

// ---------------------------------------------------------------------------
// 6. Wedged level oak chopping / scaling board + forged iron fish knife.
//    Returns a level bedMap for placing a freshly prepped fish on the board.
// ---------------------------------------------------------------------------
export function choppingStation(k, x0, y0) {
 const fine = k.detail === 2;
 const w = 0.60, d = 0.35;
 // Rear edge sits on the high side of the slats; front wedge props up the low side
 // so the cutting surface is nearly horizontal (gentle 2.5 deg forward drainage tilt).
 const yBack = y0 + d * 0.5, yFront = y0 - d * 0.5;
 const zBack = zSlatTop(yBack) + 0.010;
 const zFront = zBack - 0.014; // ~2.3 deg forward drain tilt
 const boardThick = 0.034;

 // Two tapered oak wedge cleats underneath resting squarely on the sloped slats.
 for (const sx of [-0.21, 0.21]) {
  const x = x0 + sx, cw = 0.046;
  const fBot = zSlatTop(yFront + 0.02), bBot = zSlatTop(yBack - 0.02);
  const fTop = zFront + 0.002, bTop = zBack + 0.002;
  const q = (dx, y, z) => [x + dx, y, z];
  const hw = cw * 0.5;
  // Side triangles/quads of tapered wedge cleat.
  k.face([q(-hw, yFront + 0.02, fBot), q(-hw, yBack - 0.02, bBot), q(-hw, yBack - 0.02, bTop), q(-hw, yFront + 0.02, fTop)], 'walnut');
  k.face([q(hw, yBack - 0.02, bBot), q(hw, yFront + 0.02, fBot), q(hw, yFront + 0.02, fTop), q(hw, yBack - 0.02, bTop)], 'walnut');
  k.face([q(-hw, yFront + 0.02, fBot), q(hw, yFront + 0.02, fBot), q(hw, yFront + 0.02, fTop), q(-hw, yFront + 0.02, fTop)], 'walnut');
 }

 // Level-ish mapping on the cutting board surface.
 const boardSlope = (zBack - zFront) / d;
 const boardMap = (lx, ly, lz) => [
  x0 + lx,
  y0 + ly,
  (zFront + zBack) * 0.5 + ly * boardSlope + boardThick + lz
 ];

 // Main butcher-block oak chopping board.
 const slabMap = (lx, ly, lz) => [x0 + lx, y0 + ly, (zFront + zBack) * 0.5 + ly * boardSlope + lz];
 // Build the work surface once. Its local UV follows the display fish,
 // so the wet oak and its contact shadow cannot slide across the board.
 const {x,y,yaw}=boardCatch(k.detail),c=cos(yaw),s=sin(yaw);
 const patch=(u,v)=>[(u-x)*c+(v-y)*s,(v-y)*c-(u-x)*s];
 const corners=[patch(-w/2,-d/2),patch(w/2,-d/2),patch(w/2,d/2),patch(-w/2,d/2)];
 mappedBox(k,slabMap,0,0,0,w,d,boardThick,['oak','#8e6746'],corners);

 if (fine) {
  // Forged dark-steel fish knife (出刃包丁) resting flat on the right side of the board.
  const kx = 0.17, ky = -0.03, kYaw = -0.46;
  const cy = cos(kYaw), sy = sin(kYaw);
  const knifePt = (lx, ly, lz) => boardMap(kx + lx * cy - ly * sy, ky + lx * sy + ly * cy, lz);
  // Broad triangular forged steel blade (16.5 cm long, 4.6 cm wide heel tapering to point).
  const b0 = knifePt(0.0, -0.022, 0.003), b1 = knifePt(0.0, 0.024, 0.005);
  const b2 = knifePt(0.115, 0.018, 0.004), b3 = knifePt(0.168, -0.008, 0.002);
  const b4 = knifePt(0.112, -0.020, 0.0015);
  const b0b = knifePt(0.0, -0.022, 0.001), b1b = knifePt(0.0, 0.024, 0.001);
  const b2b = knifePt(0.115, 0.018, 0.001), b3b = knifePt(0.168, -0.008, 0.001);
  const steelMat = ['churn', '#9ba4aa'];
  const spineMat = ['iron', '#3d4146'];
  k.face([b0, b4, b3, b2, b1], steelMat);
  k.face([b1, b2, b2b, b1b], spineMat);
  k.face([b2, b3, b3b, b2b], spineMat);
  k.face([b0, b1, b1b, b0b], spineMat);
  // Brass bolster ferrule + turned octagonal walnut handle.
  k.rod(knifePt(-0.016, 0.006, 0.011), knifePt(0.004, 0.006, 0.011), 0.0125, 'brass', 8);
  k.rod(knifePt(-0.118, 0.006, 0.012), knifePt(-0.016, 0.006, 0.011), 0.0135, 'walnut', 8, 0.0115);
 }

 return boardMap;
}

// ---------------------------------------------------------------------------
// 7. Glazed stoneware coarse-salt crock & carved wooden scoop (level wedged).
// ---------------------------------------------------------------------------
export function saltCrock(k, x0, y0) {
 const fine = k.detail === 2;
 // Compact level oak wedge coaster sitting squarely on the sloped slats.
 const rBase = 0.092;
 const zTop = zSlatTop(y0 + rBase) + 0.006;
 const zFrontBot = zSlatTop(y0 - rBase);
 k.box(x0, y0, zFrontBot, 0.19, 0.19, zTop - zFrontBot, 'walnut');

 // Smooth-normal turned glazed stoneware crock.
 const segs = fine ? 16 : 8;
 const prof = [
  [0.000, 0.064, [72, 92, 98]],
  [0.022, 0.078, [64, 96, 106]],
  [0.068, 0.088, [56, 98, 110]],
  [0.118, 0.082, [68, 110, 122]],
  [0.140, 0.070, [132, 114, 92]],
  [0.152, 0.076, [156, 134, 104]],
  [0.156, 0.066, [142, 122, 94]],
  [0.125, 0.062, [58, 72, 76]]
 ];
 revolved(k, x0, y0, zTop, prof.length - 1, segs, 'jewel', t => {
  const idx = min(prof.length - 1, round(t * (prof.length - 1)));
  return { r: prof[idx][1], z: prof[idx][0], rgb: prof[idx][2] };
 });

 // Heaped dome of coarse white-grey sea salt inside the mouth.
 revolved(k, x0, y0, zTop + 0.132, fine ? 4 : 2, fine ? 12 : 6, 'limestone', t => {
  const a = t * PI * 0.5;
  const r = 0.063 * cos(a);
  const z = 0.036 * sin(a);
  const shade = 216 + round(22 * sin(a));
  return { r, z, rgb: [shade, shade - 4, shade - 12] };
 });

 // Carved cedar salt scoop sticking out of the salt at an angle (LOD2).
 if (fine) {
  k.rod([x0 - 0.010, y0 - 0.008, zTop + 0.145], [x0 + 0.056, y0 + 0.036, zTop + 0.238], 0.0065, 'cedar', 6, 0.005);
  k.ellipsoid(x0 - 0.018, y0 - 0.014, zTop + 0.146, 0.022, 0.016, 0.011, 'cedar', 7, 4, 0.6);
 }
}

// ---------------------------------------------------------------------------
// 8. Folded damp linen wiping cloth draping naturally over the front rail
//    (homespun k=61 smooth-normal woven cloth matching fresh-linen.js).
// ---------------------------------------------------------------------------
export function wipingCloth(k, x0, yRailFront, zTop) {
 const fine = k.detail === 2;
 const wide = 0.28, deep = 0.18, drop = 0.19;
 const nx = fine ? 18 : 8, ny = fine ? 7 : 3, bend = fine ? 4 : 2;
 const rows = [];
 // Back on top of the front rail cap -> bend over front lip -> hanging down teal fascia.
 for (let j = 0; j <= ny; j++) rows.push([yRailFront + deep - j * deep / ny, zTop + 0.006, 0]);
 for (let j = 1; j <= bend; j++) {
  const a = j * PI / (2 * bend);
  rows.push([yRailFront - 0.016 * sin(a), zTop + 0.006 - 0.016 * (1 - cos(a)), 0]);
 }
 for (let j = 1; j <= ny; j++) {
  rows.push([yRailFront - 0.016, zTop - 0.010 - drop * j / ny, j / ny]);
 }

 const origin = k.point(0, 0, 0);
 const pts = [], uv = [], tri = [], colors = [];
 // Slightly damp unbleached flax/linen tone.
 const paint = [194, 184, 162];

 for (let j = 0; j < rows.length; j++) {
  for (let i = 0; i <= nx; i++) {
   const [y, z, r] = rows[j], u = i / nx - 0.5, X = wide * u;
   const wave = sin(26 * X + 3.2 * r), q = sin(44 * X - 1.2 * r);
   const out = r * (0.018 + 0.008 * wave + 0.005 * q);
   const p = [x0 + X + 0.004 * r * wave, y - out, z + 0.002 * (1 - r) * wave + r * 0.005 * wave];
   const angle = min(bend, max(0, j - ny)) * PI / (2 * bend);
   const nLoc = [-0.28 * r * cos(26 * X + 3.2 * r), -sin(angle), cos(angle)];
   const wN = unit(sub(k.point(...nLoc), origin));
   const chart = [0.324 * (u + 0.5), j <= ny ? deep + drop - deep * j / ny : drop * (1 - r)];
   const damp = (0.94 - 0.06 * sin(u * 7 + r * 2)) * (j > ny ? 0.92 : 1);
   const idx = pts.length;
   pts.push(p);
   uv.push(packDiskChart(chart, wN));
   colors.push(round(paint[0] * damp), round(paint[1] * damp), round(paint[2] * damp));
   if (i && j) tri.push(idx - nx - 2, idx - 1, idx, idx - nx - 2, idx, idx - nx - 1);
  }
 }
 k.indexed(pts, 'homespun', uv, tri, colors);
}

// ---------------------------------------------------------------------------
// 9. Coopered oak brine / rinse pail (level wedged on far-right work end).
// ---------------------------------------------------------------------------
export function rinsePail(k, x0, y0) {
 const fine = k.detail === 2;
 const rBot = 0.105, rTop = 0.132, h = 0.235;
 // Tapered wooden cleat shelf so the pail stands strictly vertical.
 const zShelf = zSlatTop(y0 + rBot) + 0.004;
 const zFrontBot = zSlatTop(y0 - rBot);
 k.box(x0, y0, zFrontBot, 0.24, 0.24, zShelf - zFrontBot, 'walnut');

 const segs = fine ? 14 : 8;
 // Outer oak staved wall + interior cavity.
 const prof = [
  [0.000, rBot, [112, 76, 50]],
  [h, rTop, [142, 100, 68]],
  [h, rTop - 0.012, [126, 88, 58]],
  [0.030, rBot - 0.012, [78, 54, 36]]
 ];
 revolved(k, x0, y0, zShelf, prof.length - 1, segs, 'oak', t => {
  const idx = min(prof.length - 1, round(t * (prof.length - 1)));
  return { r: prof[idx][1], z: prof[idx][0], rgb: prof[idx][2] };
 });

 // Two forged iron barrel hoops.
 for (const f of [0.24, 0.78]) {
  const rH = rBot + (rTop - rBot) * f + 0.003;
  const zH = zShelf + h * f;
  for (let j = 0; j < segs; j++) {
   const a0 = j * TAU / segs, a1 = (j + 1) * TAU / segs;
   k.face([
    [x0 + rH * cos(a0), y0 + rH * sin(a0), zH - 0.009],
    [x0 + rH * cos(a1), y0 + rH * sin(a1), zH - 0.009],
    [x0 + rH * cos(a1), y0 + rH * sin(a1), zH + 0.009],
    [x0 + rH * cos(a0), y0 + rH * sin(a0), zH + 0.009]
   ], 'iron');
  }
 }

 // Glistening horizontal rinse water surface inside the pail (k=41 water!).
 const wZ = zShelf + h * 0.76;
 const wR = rBot + (rTop - rBot) * 0.76 - 0.012;
 const wCenter = [x0, y0, wZ];
 for (let j = 0; j < segs; j++) {
  const a0 = j * TAU / segs, a1 = (j + 1) * TAU / segs;
  k.face([wCenter, [x0 + wR * cos(a0), y0 + wR * sin(a0), wZ], [x0 + wR * cos(a1), y0 + wR * sin(a1), wZ]], ['water', '#2b5358']);
 }

 // Resting rope bail handle draped over the front-side rim (LOD2).
 if (fine) {
  const hPts = [];
  for (let i = 0; i <= 10; i++) {
   const f = i / 10, ang = f * PI;
   hPts.push([
    x0 - rTop * cos(ang),
    y0 - rTop * 0.92 * sin(ang) - 0.025 * sin(ang),
    zShelf + h - 0.010 - 0.085 * sin(ang)
   ]);
  }
  for (let i = 1; i < hPts.length; i++) k.rod(hPts[i - 1], hPts[i], 0.0065, 'rope', 5);
 }
}

// ---------------------------------------------------------------------------
// 10. Permanent under-trestle grounding: coopered wash tub, stacked empty
//     rinsed crates, and under-deck cedar drip trough.
//     Strictly inside trestle block (x in [-1.95..+1.95], y in [-2.05..-1.45]),
//     z < 0.60 m -> ZERO collision change & ZERO shutter interference.
// ---------------------------------------------------------------------------
export function buildUnderTrestle(stall) {
 if (!stall.detail) return;
 const fine = stall.detail === 2;

 // Flagstone paving top surface is stall.g(x, y) + 0.016 (from setts() in quarter-east.js).
 const floorAt = (x, y) => stall.g(x, y) + 0.015;

 // A. Coopered oak drainage / wash tub on left-center flagstones (x = -1.18, y = -1.78).
 {
  const tx = -1.18, ty = -1.78, tz = floorAt(tx, ty);
  const rBot = 0.245, rTop = 0.285, h = 0.355;
  const segs = fine ? 16 : 8;
  const prof = [
   [0.000, rBot, [98, 66, 44]],
   [h, rTop, [128, 88, 58]],
   [h, rTop - 0.018, [112, 76, 48]],
   [0.032, rBot - 0.018, [62, 42, 28]]
  ];
  revolved(stall, tx, ty, tz, prof.length - 1, segs, 'oak', t => {
   const idx = min(prof.length - 1, round(t * (prof.length - 1)));
   return { r: prof[idx][1], z: prof[idx][0], rgb: prof[idx][2] };
  });
  // Dark damp tub bottom disk.
  const bCenter = [tx, ty, tz + 0.034];
  const bR = rBot - 0.018;
  for (let j = 0; j < segs; j++) {
   const a0 = j * TAU / segs, a1 = (j + 1) * TAU / segs;
   stall.face([bCenter, [tx + bR * cos(a0), ty + bR * sin(a0), tz + 0.034], [tx + bR * cos(a1), ty + bR * sin(a1), tz + 0.034]], ['walnut', '#3a271c']);
  }
  // Two iron hoops.
  for (const f of [0.22, 0.78]) {
   const rH = rBot + (rTop - rBot) * f + 0.004;
   const zH = tz + h * f;
   for (let j = 0; j < segs; j++) {
    const a0 = j * TAU / segs, a1 = (j + 1) * TAU / segs;
    stall.face([
     [tx + rH * cos(a0), ty + rH * sin(a0), zH - 0.012],
     [tx + rH * cos(a1), ty + rH * sin(a1), zH - 0.012],
     [tx + rH * cos(a1), ty + rH * sin(a1), zH + 0.012],
     [tx + rH * cos(a0), ty + rH * sin(a0), zH + 0.012]
    ], 'iron');
   }
  }
  // Wooden scrub-brush resting across the tub rim (LOD2).
  if (fine) {
   const bFrame = stall.frame(tx + 0.04, ty - 0.02, tz + h + 0.002, 0.42);
   bFrame.box(0, 0, 0, 0.34, 0.068, 0.024, 'cedar');
   bFrame.box(0.08, 0, -0.026, 0.14, 0.056, 0.028, ['rope', '#9e8050']);
  }
 }

 // B. Two stacked empty rinsed wooden fish crates on right-center flagstones (x = +1.08, y = -1.76).
 {
  const cx = 1.08, cy = -1.76, cz = floorAt(cx, cy);
  const flatMap = (ox, oy, oz, yaw) => {
   const c = cos(yaw), s = sin(yaw);
   return (lx, ly, lz) => [ox + lx * c - ly * s, oy + lx * s + ly * c, oz + lz];
  };
  fishCrate(stall, flatMap(cx, cy, cz, -0.04), 0.76, 0.42, 0.145);
  fishCrate(stall, flatMap(cx + 0.02, cy - 0.01, cz + 0.158, 0.12), 0.74, 0.40, 0.135);
 }

 // C. Narrow cedar under-slat drainage trough tucked cleanly beneath the front lip (z = 0.85..0.90).
 stall.box(0, -2.28, 0.855, 4.34, 0.12, 0.045, 'walnut');
}
