// Cut meadow grass on the ground of the mowing clearing: tedded swaths
// spread out to dry, a small raked haycock, two bound bundles and the
// carrying basket's load. Soft lofted bodies with authored normals carry the
// mass; individual stalks, arched curls and loosening locks carry the
// silhouette. Everything follows the real terrain under every vertex.
// Dimensions in metres, site-local unless a frame is named.
import {tau, rng, add, unit, clamp, smooth, hay, turf, noise2, fbm, patch, blade, lock, resample} from './west-hay-kit.js';
import {C, hoop, tube, strip} from './west-verge-kit.js';

const {PI, sin, cos, hypot, min, max, abs, floor, round, sqrt, exp} = Math;

// Nothing in a swath may reach walking height: walkers cross them freely.
const SWATH_TOP = 0.148;

// ---------------------------------------------------------------------------
// A swath of mown grass shaken out along `spine` to cure in the sun.
// o: {half, lift, dry, seed, comb, scatter, leafy, density}
//  half    mean half-width of the spread
//  lift    loft of the fluffed grass above the ground
//  dry     0 freshly mown (green) .. 1 cured (pale)
//  comb    mean lie of the stalks relative to the swath direction (rad)
//  scatter how far the fork has tossed them out of that lie (rad)
export function tedSwath(k, spine, o) {
 const detail = k.detail;
 if (!detail) return;
 const fine = detail === 2;
 const {rows, total} = resample(spine, fine ? 0.085 : 0.3);
 const n = rows.length - 1;
 const seed = o.seed;
 const rand = rng(seed);
 const cols = fine ? [-1, -0.9, -0.7, -0.46, -0.2, 0.06, 0.3, 0.54, 0.76, 0.92, 1] : [-1, -0.8, -0.3, 0.3, 0.8, 1];

 const end = s => min(1, sqrt(max(0, min(s, total - s)) / 0.42));
 const wL = s => o.half * (0.51 + 0.25*noise2(s*8.6,7.61,seed+31) + 0.49 * noise2(s * 1.15 + 3.7, 0.3, seed)) * end(s);
 const wR = s => o.half * (0.52 + 0.24*noise2(s*7.3,19.2,seed+40) + 0.48 * noise2(s * 1.05 + 11.9, 5.3, seed)) * end(s);
 const meander = s => 0.11 * (noise2(s * 0.8, 7.1, seed) - 0.5);
 const loft = (s, v) => {
  if (abs(v) >= 1) return -0.02;
  const env = 1 - abs(v) ** 2.6;
  const h = o.lift * (0.01 + 1.16 * fbm(s * 2.6 + 1.3, v * 1.9 + 4.2, seed + 3)) * env * min(1, 1.3 * end(s));
  // The rake has left a few open patches between neighbouring tufts.
  const notch=fbm(s*4.74+6.2,v*2.8,seed+14);
  return max(.006,min(.116,h)-.055*(1-smooth(.17,.34,notch)));
 };
 const base = s => {
  const q = clamp(s / total) * n, i = min(n - 1, floor(q)), f = q - i;
  const a = rows[i], b = rows[i + 1];
  const tx = a.tx + (b.tx - a.tx) * f, ty = a.ty + (b.ty - a.ty) * f, l = hypot(tx, ty) || 1;
  return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, tx: tx / l, ty: ty / l};
 };
 // Point of the spread at arc length s and lateral coordinate v (-1 .. 1 across it).
 const at = (s, v, rise = 0) => {
  const b = base(s);
  const u = meander(s) + (v < 0 ? v * wL(s) : v * wR(s));
  const px = b.x - b.ty * u, py = b.y + b.tx * u;
  return [px, py, k.g(px, py) + min(SWATH_TOP, loft(s, v) + rise)];
 };
 const dryAt = (s, v, h) => clamp(o.dry + 0.34 * (fbm(s * 0.7 + 2.2, v * 1.3, seed + 11) - 0.5) + 1.6 * (h - 0.05));

 // 1. The fluffed mat itself.
 const grid = [];
 for (let i = 0; i <= n; i++) grid.push(cols.map(v => at(rows[i].s, v)));
 patch(k, grid, (i, j) => {
  const s = 0.5 * (rows[i].s + rows[i + 1].s), v = 0.5 * (cols[j] + cols[j + 1]);
  const h = max(0, loft(s, v));
  const rim = abs(v)>.68;
  const t = 0.205 + 0.51 * fbm(s * 1.9 + 5, v * 2.3, seed + 5) + 1.9 * h - .122*(1-smooth(.006,.017,h)) - (rim ? 0.13 : 0) + (rand() - 0.5) * 0.05;
  return hay(t, dryAt(s, v, h));
 }, false,(q,i,j)=>{
  const {s}=rows[i], v=cols[j];
  const cross=v*(v<0?wL(s):wR(s)), a=o.comb;
  return [(s-total*.5)*sin(a)-cross*cos(a),cross*sin(a)+(s-total*.5)*cos(a)];
 });
 if (!fine) return;

 // 2. Individual stalks and leaves lying over and beside the mat.
 const count = round(o.density * total * 2 * o.half);
 for (let c = 0; c < count; c++) {
  const s0 = total * rand(), v0 = (rand() * 2 - 1) * 1.5;
  if (abs(v0) > 1 && rand() > (1.5 - abs(v0)) * 0.9) continue;
  const b = base(s0);
  const phi = o.comb + (rand() - 0.5) * 2 * o.scatter + (rand() < 0.5 ? PI : 0);
  const len = 0.15 + 0.27 * rand();
  const w = max(0.12, v0 < 0 ? wL(s0) : wR(s0));
  const s1 = s0 + len * cos(phi), v1 = v0 + len * sin(phi) / w;
  if (s1 < 0.02 || s1 > total - 0.02) continue;
  const p = at(s0, v0, 0.004 + 0.012 * rand());
  const dx = b.tx * cos(phi) - b.ty * sin(phi), dy = b.ty * cos(phi) + b.tx * sin(phi);
  const qx = p[0] + dx * len, qy = p[1] + dy * len;
  const gq = k.g(qx, qy);
  const q = [qx, qy, gq + min(SWATH_TOP, max(0, loft(s1, v1)) + 0.004 + 0.02 * rand())];
  const bend = 0.3 + 0.4 * rand();
  const mx = p[0] + dx * len * bend, my = p[1] + dy * len * bend;
  const gm = k.g(mx, my);
  const hm = max(0, loft(s0 + (s1 - s0) * bend, v0 + (v1 - v0) * bend));
  const mz = min(gm + SWATH_TOP, max(p[2] + (q[2] - p[2]) * bend + 0.004, gm + hm + 0.008 + 0.03 * rand()));
  const lift = mz - (p[2] + (q[2] - p[2]) * bend);
  const d = clamp(o.dry + (rand() - 0.5) * 0.5);
  const leaf = rand() < o.leafy;
  const tone = hay(0.28 + 0.68 * rand(), d, leaf ? 'leaves' : 'rope');
  blade(k, p, q, 0.0034 + 0.0036 * rand(), tone, [0, 0, 1], lift, bend, hay(0.3 + 0.6 * rand(), d, leaf ? 'leaves' : 'rope'));
 }

 // Smaller forkfuls span from under the spread to bare soil. In plan
 // view the outside is a loose comb of stems rather than a cut edge.
 const border=rng(seed+337);
 for(const side of [-1,1]){
  const m=round(total*25);
  for(let i=0;i<m;i++){
   const along=(i+.75*border())*total/m;
   const s=clamp(along,.072,total-.072), b=base(s);
   const angle=border()-.5, depth=.09+.23*border();
   const reach=.066+.138*border(), toss=(border()-.5)*.225;
   const u=meander(s)+side*(side>0?wR(s):wL(s));
   for(let j=0;j<4;j++){
    const p=at(s,side*(.52+.28*border()),-.012);
    const len=reach*(.28+.86*border()), v=u+side*len;
    const da=toss+angle*len+(border()-.5)*.16;
    const x=b.x+da*b.tx-v*b.ty,y=b.y+da*b.ty+v*b.tx;
    const z=k.g(x,y)+.006+.018*border();
    const q=[x,y,z], shade=clamp(.25+.55*border()), dry=clamp(o.dry-.13+.22*border());
    const h=Math.max(.019,.008+depth*.16-.77*(z-p[2]));
    blade(k,p,q,.0032+.0046*border(),hay(shade-.12,dry),[0,0,1],min(.062,h),.51,hay(shade+.04,dry));
   }
  }
 }

 // 3. Curls tossed up by the fork, arching clear of the mat.
 const curls = round(total * 3.4);
 for (let c = 0; c < curls; c++) {
  const s0 = 0.15 + (total - 0.3) * rand(), v0 = (rand() * 2 - 1) * 0.8;
  const b = base(s0), phi = tau * rand();
  const dx = b.tx * cos(phi) - b.ty * sin(phi), dy = b.ty * cos(phi) + b.tx * sin(phi);
  const p0 = at(s0, v0, 0.004);
  const reach = 0.16 + 0.12 * rand(), top = 0.045 + 0.05 * rand();
  const pt = (f, rise) => {
   const x = p0[0] + dx * reach * f, y = p0[1] + dy * reach * f, g = k.g(x, y);
   return [x, y, min(g + SWATH_TOP, max(g + 0.012, p0[2] - k.g(p0[0], p0[1]) + g + rise))];
  };
  const d = clamp(o.dry + (rand() - 0.5) * 0.3);
  lock(k, [p0, pt(0.28, top * 0.8), pt(0.62, top), pt(1, -0.03 + 0.03 * rand())], 0.007 + 0.006 * rand(), hay(0.5 + 0.4 * rand(), d), [0, 0, 1], hay(0.4 + 0.4 * rand(), d));
 }

 // 4. Short cut stubble on the mown ground either side.
 const stubs = round(total * 26);
 for (let c = 0; c < stubs; c++) {
  const s0 = total * rand(), side = rand() < 0.5 ? -1 : 1;
  const b = base(s0), u = meander(s0) + side * ((side < 0 ? wL(s0) : wR(s0)) + 0.04 + 0.36 * rand() * rand());
  const x = b.x - b.ty * u, y = b.y + b.tx * u, g = k.g(x, y);
  const a = tau * rand(), lean = 0.008 + 0.024 * rand(), h = 0.032 + 0.045 * rand();
  blade(k, [x, y, g - 0.008], [x + lean * cos(a), y + lean * sin(a), g + h], 0.004 + 0.003 * rand(),
   turf(0.2 + 0.6 * rand()), [cos(a + 1.2), sin(a + 1.2), 0.2], 0, 0.62, hay(0.62 + 0.3 * rand(), 0.5, 'leaves'));
 }
}

// ---------------------------------------------------------------------------
// Small raked haycock: a soft shaggy dome of combed-down locks.
export function hayCock(k, x, y, o = {}) {
 const {R = 0.68, H = 0.62, seed = 941, dry = 0.92} = o;
 const f = k.frame(x, y, k.g(x, y));
 const detail = k.detail, fine = detail === 2;
 const rand = rng(seed);
 const p2 = tau * rand(), p3 = tau * rand(), p5 = tau * rand();
 const lean = [0.03, -0.02];
 const rad = (u, a) => {
  const dome = cos(min(1, u) * PI / 2) ** 0.72;
  const skirt = 0.07 * exp(-((u / 0.09) ** 2));
  const lobes = 1 + (0.055 * cos(2 * a + p2) + 0.04 * sin(3 * a + p3) + 0.022 * cos(5 * a + p5 + 2 * u)) * (1 - 0.5 * u);
  const settle = 0.022 * sin(u * 9.5 + 1.3 * sin(2 * a + p3)) * sin(min(1, u) * PI);
  return max(0.012, R * (dome + skirt + settle) * lobes);
 };
 const pt = (u, a, dr = 0) => {
  const r = rad(u, a) + dr;
  const px = r * cos(a) + lean[0] * u, py = r * sin(a) + lean[1] * u;
  if (u <= 0) return [px, py, f.g(px, py) - 0.045];
  const gw = max(0, 1 - u / 0.4) ** 2;
  return [px, py, gw * f.g(px, py) + u * H * (1 + 0.04 * sin(3 * a + p5)) + 0.012 * cos(4 * a + p2) * (1 - u)];
 };
 const tone = (u, a) => 0.36 + 0.3 * u + 0.07 * cos(3 * a + p2 + 2 * u) + 0.05 * sin(8 * a + p5) + 0.04 * sin(17 * a + p3) - 0.12 * exp(-((u / 0.12) ** 2));

 const N = fine ? 26 : detail ? 12 : 7;
 const us = fine ? [0, 0.045, 0.11, 0.2, 0.31, 0.43, 0.55, 0.67, 0.78, 0.875, 0.95, 0.99]
  : detail ? [0, 0.1, 0.3, 0.52, 0.74, 0.92, 0.99] : [0, 0.22, 0.6, 0.97];
 const grid = us.map(u => Array.from({length: N}, (_, j) => pt(u, tau * j / N)));
 patch(f, grid, (i, j) => hay(tone(0.5 * (us[i] + us[i + 1]), tau * (j + 0.5) / N) + (rand() - 0.5) * 0.04, dry), true);
 // Crown cap.
 const apex = [lean[0], lean[1], H * 1.005];
 const top = grid[grid.length - 1];
 for (let j = 0; j < N; j++) {
  const a = top[j], b = top[(j + 1) % N];
  f.face([a, b, apex], hay(0.72, dry), [unit([a[0] - apex[0], a[1] - apex[1], 0.9]), unit([b[0] - apex[0], b[1] - apex[1], 0.9]), [0, 0, 1]]);
 }
 if (!detail) return;

 // Locks combed down the dome, their free ends standing proud of it.
 const locks = fine ? 170 : 26;
 for (let i = 0; i < locks; i++) {
  const a = tau * rand(), u1 = 0.2 + 0.76 * rand(), run = 0.16 + 0.2 * rand();
  const u2 = max(0.02, u1 - run), a2 = a + (rand() - 0.5) * 0.3;
  const off = 0.02 + 0.04 * rand();
  const pts = [
   pt(u1, a, 0.004),
   pt(u1 - run * 0.35, a + (a2 - a) * 0.35, 0.014 + 0.4 * off),
   pt(u1 - run * 0.72, a + (a2 - a) * 0.72, 0.01 + 0.8 * off),
   pt(u2, a2, 0.012 + off)
  ];
  const ca = cos(a), sa = sin(a);
  const t = tone(u1, a) + 0.1 + 0.22 * rand();
  lock(f, pts, (fine ? .009 : .027) + .010*rand(), hay(t, dry), [ca, sa, 0.9 - 0.6 * (1 - u1)], hay(t - 0.1, dry));
 }
 if (!fine) return;
 // Whiskers: single stems poking out of the heap at odd angles.
 for (let i = 0; i < 130; i++) {
  const a = tau * rand(), u = 0.06 + 0.9 * rand();
  const root = pt(u, a, -0.004);
  const ca = cos(a + (rand() - 0.5) * 0.9), sa = sin(a + (rand() - 0.5) * 0.9);
  const len = 0.07 + 0.11 * rand(), up = (rand() - 0.55) * 0.9;
  const tip = add(root, unit([ca, sa, up]), len);
  tip[2] = max(tip[2], f.g(tip[0], tip[1]) + 0.006);
  blade(f, root, tip, 0.0034 + 0.003 * rand(), hay(0.5 + 0.45 * rand(), dry - 0.15 * rand()), [-sa, ca, 0.3], 0.006 + 0.012 * rand(), 0.5, hay(0.4 + 0.5 * rand(), dry));
 }
 // Rakings left around the foot.
 for (let i = 0; i < 54; i++) {
  const a = tau * rand(), r0 = R * (0.9 + 0.12 * rand()), len = 0.1 + 0.2 * rand();
  const da = (rand() - 0.5) * 1.6;
  const p = [r0 * cos(a), r0 * sin(a)];
  const q = [p[0] + len * cos(a + da), p[1] + len * sin(a + da)];
  if (hypot(q[0], q[1]) > R + 0.3) continue;
  blade(f, [p[0], p[1], f.g(p[0], p[1]) + 0.012], [q[0], q[1], f.g(q[0], q[1]) + 0.004 + 0.012 * rand()], 0.004 + 0.004 * rand(),
   hay(0.35 + 0.5 * rand(), dry - 0.2 * rand()), [0, 0, 1], 0.008 + 0.02 * rand(), 0.4, hay(0.3 + 0.5 * rand(), dry));
 }
}

// ---------------------------------------------------------------------------
// Upright bound bundle of long meadow grass: flared cut butts on the ground,
// cinched waist, and a loose nodding crown of leaf tips and seed stalks.
export function grassSheaf(k, x, y, o = {}) {
 const {h = 0.86, w = 0.26, tilt = [-0.07, 0.05], seed = 313, dry = 0.66} = o;
 const f = k.frame(x, y, k.g(x, y));
 const detail = k.detail, fine = detail === 2;
 const rand = rng(seed);
 const p3 = tau * rand(), p5 = tau * rand(), p8 = tau * rand();
 const H = 0.93 * h, tieU = 0.6;
 const rad = (u, a) => {
  let r;
  if (u < 0.12) r = w * (1 - 0.9 * u);
  else if (u < tieU) {
   const t = (u - 0.12) / (tieU - 0.12);
   r = w * (0.892 + (0.42 - 0.892) * smooth(0, 1, t)) - 0.02 * w * sin(PI * t);
  } else if (u < 0.9) r = w * (0.42 + 0.28 * ((u - tieU) / (0.9 - tieU)) ** 0.8);
  else {
   const t = (u - 0.9) / 0.1;
   r = w * (0.7 * (1 - t * t) + 0.1 * t);
  }
  const pinch = 1 - 0.6 * exp(-(((u - tieU) / 0.08) ** 2));
  return max(0.012, r * (1 + (0.05 * cos(3 * a + p3) + 0.035 * sin(5 * a + p5) + 0.02 * cos(8 * a + p8)) * pinch));
 };
 const axis = u => {
  const b = 0.7 * u * u + 0.3 * u;
  return [tilt[0] * b, tilt[1] * b];
 };
 const pt = (u, a, dr = 0) => {
  const r = rad(u, a) + dr, [ax, ay] = axis(u);
  const px = r * cos(a) + ax, py = r * sin(a) + ay;
  if (u <= 0) return [px, py, f.g(px, py) - 0.03];
  const gw = max(0, 1 - u / 0.25) ** 2;
  return [px, py, gw * f.g(px, py) + u * H];
 };
 const tone = (u, a) => 0.3 + 0.4 * u + 0.07 * cos(3 * a + p3) + 0.05 * sin(7 * a + p5) + 0.035 * sin(13 * a + p8) -
  0.15 * exp(-(((u - tieU) / 0.06) ** 2)) - 0.1 * exp(-((u / 0.08) ** 2));
 const dryAt = u => clamp(dry - 0.08 + 0.3 * u);

 const N = fine ? 18 : detail ? 9 : 6;
 const us = fine ? [0, 0.06, 0.16, 0.3, 0.45, 0.55, 0.6, 0.65, 0.74, 0.86, 0.94, 0.985]
  : detail ? [0, 0.16, 0.45, 0.6, 0.8, 0.94] : [0, 0.3, 0.6, 0.92];
 const grid = us.map(u => Array.from({length: N}, (_, j) => pt(u, tau * j / N)));
 const [tx, ty] = axis(1);
 grid.push(Array.from({length: N}, () => [tx, ty, H * 1.02]));
 patch(f, grid, (i, j) => {
  const u = i < us.length - 1 ? 0.5 * (us[i] + us[i + 1]) : 0.99;
  return hay(tone(u, tau * (j + 0.5) / N) + (rand() - 0.5) * 0.04 - (i === us.length - 1 ? 0.2 : 0), dryAt(u));
 }, true);
 if (!detail) return;

 // Waist binding: madder tie-cord between two hemp turns, with a knot and tails.
 const [cx, cy] = axis(tieU), tz = tieU * H, tr = w * 0.42 * 1.07;
 hoop(f, cx, cy, tz, tr, tr, fine ? 0.013 : 0.02, C.twine, 'z', fine ? 14 : 8);
 // Crown of leaf tips. The middle level keeps a sparse crown for the same silhouette.
 const crown = fine ? 86 : 14;
 for (let i = 0; i < crown; i++) {
  const a = tau * rand(), u0 = 0.8 + 0.17 * rand();
  const ca = cos(a), sa = sin(a);
  const root = pt(u0, a, -0.012);
  const splay = 0.2 + 0.62 * rand(), len = (0.1 + 0.17 * rand()) * (fine ? 1 : 1.1);
  const dir = unit([ca * splay, sa * splay, 1]);
  const droop = len * (0.1 + 0.5 * rand() * rand());
  const tip = [root[0] + dir[0] * len + ca * droop * 0.5, root[1] + dir[1] * len + sa * droop * 0.5, root[2] + dir[2] * len - droop];
  const dr = hypot(tip[0] - root[0], tip[1] - root[1]), dz = tip[2] - root[2];
  const bow = unit([-ca * dz, -sa * dz, dr]);
  const t = 0.56 + 0.4 * rand();
  blade(f, root, tip, (fine ? 0.0045 : 0.012) + 0.004 * rand(), hay(t, dryAt(1) - 0.2 * rand(), i % 3 ? 'rope' : 'leaves'), bow,
   len * (0.06 + 0.12 * rand()), 0.5 + 0.2 * rand(), hay(t - 0.08, dryAt(1), 'rope'));
 }
 if (!fine) return;
 hoop(f, cx, cy, tz - 0.024, tr * 1.03, tr * 1.03, 0.011, C.hemp, 'z', 14);
 hoop(f, cx, cy, tz + 0.024, tr * 1.03, tr * 1.03, 0.011, C.hemp, 'z', 14);
 const ka = 0.4, kx = cx + cos(ka) * (tr + 0.012), ky = cy + sin(ka) * (tr + 0.012);
 f.ellipsoid(kx, ky, tz, 0.024, 0.021, 0.021, C.twine, 6, 3);
 f.rod([kx, ky, tz], [kx + 0.035, ky - 0.045, tz - 0.09], 0.008, C.twine, 4, 0.004);
 f.rod([kx, ky, tz], [kx + 0.045, ky + 0.035, tz - 0.11], 0.008, C.hemp, 4, 0.004);

 // Outer stems running from the butts, tucked under the tie, to the crown.
 for (let i = 0; i < 38; i++) {
  const a = tau * i / 38 + (rand() - 0.5) * 0.12, d1 = (rand() - 0.5) * 0.16, d2 = (rand() - 0.5) * 0.22;
  const t = tone(0.5, a) + 0.08 + 0.22 * rand();
  lock(f, [pt(0.03, a, 0.004), pt(0.3, a + d1, 0.011), pt(tieU - 0.045, a + d1 * 0.5, 0.004), pt(tieU + 0.05, a + d2 * 0.4, 0.004), pt(0.84, a + d2, 0.014)],
   0.0065 + 0.004 * rand(), hay(t, dryAt(0.4)), j => [cos(a), sin(a), j > 2 ? -0.2 : 0.3], hay(t + 0.08, dryAt(0.8)));
 }
 // Seed stalks standing above the leaf crown.
 for (let i = 0; i < 12; i++) {
  const a = tau * rand(), ca = cos(a), sa = sin(a);
  const root = pt(0.9, a, -0.03);
  const len = 0.2 + 0.1 * rand(), out = 0.1 + 0.4 * rand();
  const tip = add(root, unit([ca * out, sa * out, 1]), len);
  blade(f, root, tip, 0.0028, hay(0.7 + 0.2 * rand(), 0.9), [ca, sa, 0.1], 0.004, 0.5);
  const nod = add(tip, unit([ca, sa, -0.5]), 0.035 + 0.02 * rand());
  blade(f, tip, nod, 0.0055, hay(0.82 + 0.15 * rand(), 0.95), [ca * 0.3, sa * 0.3, 1], 0.004, 0.45);
 }
 // Cut butts splayed on the ground.
 for (let i = 0; i < 40; i++) {
  const a = tau * rand(), ca = cos(a), sa = sin(a);
  const root = pt(0.1 + 0.08 * rand(), a, -0.004);
  const r = w * (1.06 + 0.22 * rand());
  const tip = [ca * r, sa * r, f.g(ca * r, sa * r) - 0.004];
  blade(f, root, tip, 0.005 + 0.004 * rand(), hay(0.28 + 0.3 * rand(), dry - 0.1), [ca, sa, 0.7], 0.006 + 0.01 * rand(), 0.5, hay(0.2 + 0.25 * rand(), dry));
 }
}

// ---------------------------------------------------------------------------
// The second bundle, lying where it was dropped: sagging onto the ground,
// cut butts at one end, the leafy heads fanned flat at the other.
export function lyingSheaf(k, x, y, turn, o = {}) {
 const {seed = 389, dry = 0.7} = o;
 const s = k.frame(x, y, k.g(x, y), turn);
 const detail = k.detail, fine = detail === 2;
 const rand = rng(seed);
 const p3 = tau * rand(), p5 = tau * rand();
 const tieU = 0.59;
 const lx = u => -0.4 + 0.77 * u;
 const span = (u, a, b, c, d2, e) => {
  // butt, shoulder, tie, flare, head
  const P = [[0, a], [0.33, b], [tieU, c], [0.8, d2], [1, e]];
  for (let i = 1; i < P.length; i++) if (u <= P[i][0]) {
   const t = smooth(P[i - 1][0], P[i][0], u);
   return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t;
  }
  return e;
 };
 const ry = u => span(u, 0.178, 0.168, 0.104, 0.165, 0.215);
 const rz = u => span(u, 0.15, 0.142, 0.098, 0.118, 0.07);
 const pt = (u, a, dr = 0) => {
  const fl = 1 + (0.05 * cos(3 * a + p3) + 0.035 * sin(5 * a + p5)) * (1 - 0.6 * exp(-(((u - tieU) / 0.08) ** 2)));
  const X = lx(u), Y = (ry(u) * fl + dr) * cos(a), g = s.g(X, Y);
  const Z = g + rz(u) * 0.86 + (rz(u) * fl + dr) * sin(a);
  return [X, Y, max(g - 0.02, Z)];
 };
 const tone = (u, a) => 0.34 + 0.3 * u + 0.16 * sin(a) + 0.06 * cos(3 * a + p3) + 0.05 * sin(7 * a + p5) - 0.15 * exp(-(((u - tieU) / 0.06) ** 2));
 const dryAt = u => clamp(dry - 0.06 + 0.26 * u);
 const N = fine ? 16 : detail ? 9 : 6;
 const us = fine ? [0, 0.07, 0.2, 0.33, 0.46, 0.55, tieU, 0.63, 0.72, 0.84, 0.93, 1] : detail ? [0, 0.3, tieU, 0.8, 1] : [0, tieU, 1];
 const grid = us.map(u => Array.from({length: N}, (_, j) => pt(u, tau * j / N)));
 const g0 = s.g(lx(0), 0), g1 = s.g(lx(1) + 0.06, 0);
 grid.unshift(Array.from({length: N}, () => [lx(0) + 0.012, 0, g0 + rz(0) * 0.86]));
 grid.push(Array.from({length: N}, () => [lx(1) + 0.06, 0, g1 + 0.04]));
 patch(s, grid, (i, j) => {
  if (i === 0) return hay(0.16 + 0.1 * rand(), dry - 0.1);
  const u = i > us.length - 1 ? 1 : 0.5 * (us[i - 1] + us[min(us.length - 1, i)]);
  return hay(tone(u, tau * (j + 0.5) / N) + (rand() - 0.5) * 0.04, dryAt(u));
 }, true);
 if (!detail) return;
 const tz = s.g(lx(tieU), 0) + rz(tieU) * 0.86;
 hoop(s, lx(tieU), 0, tz, ry(tieU) * 1.06, rz(tieU) * 1.06, fine ? 0.013 : 0.018, C.twine, 'x', fine ? 12 : 7);
 if (!fine) return;
 hoop(s, lx(tieU) - 0.024, 0, tz, ry(tieU) * 1.1, rz(tieU) * 1.1, 0.011, C.hemp, 'x', 12);
 // Stems along the upper half of the bundle.
 for (let i = 0; i < 26; i++) {
  const a = -0.25 + (PI + 0.5) * rand(), d1 = (rand() - 0.5) * 0.2;
  const t = tone(0.5, a) + 0.08 + 0.2 * rand();
  lock(s, [pt(0.02, a, 0.004), pt(0.3, a + d1, 0.01), pt(tieU - 0.04, a + d1 * 0.4, 0.004), pt(tieU + 0.05, a, 0.004), pt(0.86, a - d1, 0.012)],
   0.0065 + 0.004 * rand(), hay(t, dryAt(0.3)), j => [0, cos(a), sin(a) + (j > 2 ? 0.2 : 0)], hay(t + 0.08, dryAt(0.8)));
 }
 // Cut ends at the butt.
 for (let i = 0; i < 18; i++) {
  const a = tau * rand(), r = rand() ** 0.6;
  const root = [lx(0) + 0.01, ry(0) * r * cos(a), g0 + rz(0) * 0.86 + rz(0) * r * sin(a) * 0.9];
  root[2] = max(root[2], s.g(root[0], root[1]) + 0.004);
  const tip = [root[0] - 0.025 - 0.04 * rand(), root[1] + (rand() - 0.5) * 0.03, max(s.g(root[0] - 0.05, root[1]) + 0.004, root[2] + (rand() - 0.6) * 0.03)];
  blade(s, root, tip, 0.005 + 0.003 * rand(), hay(0.3 + 0.35 * rand(), dry - 0.1), [0, cos(a), sin(a)], 0.004, 0.4);
 }
 // Leafy heads fanned onto the ground.
 for (let i = 0; i < 46; i++) {
  const a = -0.3 + (PI + 0.6) * rand(), u0 = 0.84 + 0.16 * rand();
  const root = pt(u0, a, -0.006);
  const len = 0.1 + 0.2 * rand(), sw = (rand() - 0.5) * 1.5;
  const tx = root[0] + len * cos(sw), ty = root[1] * 1.15 + len * sin(sw) * 0.9;
  const g = s.g(tx, ty);
  const tip = [tx, ty, max(g + 0.004, min(root[2], g + 0.01 + 0.1 * rand() * rand()))];
  const t = 0.5 + 0.42 * rand();
  blade(s, root, tip, 0.0045 + 0.004 * rand(), hay(t, dryAt(1) - 0.2 * rand(), i % 3 ? 'rope' : 'leaves'), [0.2, 0, 1], 0.01 + 0.03 * rand(), 0.4 + 0.2 * rand(), hay(t - 0.08, dryAt(1)));
 }
}

// ---------------------------------------------------------------------------
// Woven willow carrying basket (same weave and size as before) heaped with
// freshly cut grass: a soft mound, leaves standing out of it and a few
// stems trailing over the rim.
export function loadedBasket(k, x, y, z, r = 0.28, h = 0.35, seed = 709) {
 const detail = k.detail, fine = detail === 2;
 const dry = 0.42;
 const rand = rng(seed);
 if (!detail) k.post(x, y, z, h, r * 0.74, C.willow, 6, r);
 else if (!fine) {
  k.post(x, y, z, h, r * 0.74, C.willow, 10, r);
  hoop(k, x, y, z + h, r, r, 0.02, C.darkCord, 'z', 10);
 } else {
  const n = 18, rowsN = 9;
  const pt = (j, t, dr = 0) => {
   const a = tau * j / n;
   const q = r * (0.72 + 0.28 * t + 0.06 * sin(PI * t)) + dr;
   return [x + q * cos(a), y + q * sin(a), z + h * t];
  };
  k.post(x, y, z, h * 0.84, r * 0.7, C.darkCord, 10, r * 0.93);
  k.post(x, y, z + h * 0.84, 0.012, r * 0.93, C.charred, 12);
  for (let j = 0; j < n; j++) {
   tube(k, [pt(j, 0), pt(j, 0.5), pt(j, 1)], 0.011, j % 3 ? C.willow : C.ash, 4);
   for (let t = 0; t < rowsN; t++) {
    const h0 = t / rowsN, h1 = (t + 0.92) / rowsN;
    const wv = (j + t) % 2 ? 0.013 : -0.008;
    strip(k, pt(j, h0, wv), pt(j + 1, h0, -wv + 0.005), pt(j + 1, h1, -wv + 0.005), pt(j, h1, wv), t % 3 === 1 ? C.cord : C.hemp);
   }
  }
  hoop(k, x, y, z + 0.015, r * 0.73, r * 0.73, 0.019, C.darkCord, 'z', n);
  hoop(k, x, y, z + h, r, r, 0.022, C.darkCord, 'z', n);
  for (const sd of [-1, 1]) {
   const arch = [];
   for (let i = 0; i <= 8; i++) {
    const q = i / 8;
    arch.push([x + sd * r * (0.91 + 0.08 * sin(PI * q)), y + r * 0.34 * cos(PI * q), z + h + 0.12 * sin(PI * q)]);
   }
   tube(k, arch, 0.017, C.cord, 4);
  }
 }
 // Heaped grass.
 const N = fine ? 16 : detail ? 9 : 6;
 const us = fine ? [0, 0.3, 0.55, 0.78, 0.94] : [0, 0.5, 0.9];
 const p2 = tau * rand(), p3 = tau * rand();
 const mound = (u, a) => {
  const q = r * 0.93 * cos(u * PI / 2) ** 0.8 * (1 + 0.07 * cos(2 * a + p2) + 0.05 * sin(3 * a + p3));
  return [x + q * cos(a) + 0.02 * u, y + q * sin(a), z + h * 0.86 + 0.17 * sin(u * PI / 2) * (1 + 0.1 * cos(3 * a + p3))];
 };
 const grid = us.map(u => Array.from({length: N}, (_, j) => mound(u, tau * j / N)));
 grid.push(Array.from({length: N}, () => [x + 0.02, y, z + h * 0.86 + 0.172]));
 patch(k, grid, (i, j) => hay(0.4 + 0.1 * i + 0.1 * cos(3 * tau * j / N + p2) + (rand() - 0.5) * 0.08, dry + 0.06 * i), true);
 if (!fine) return;
 for (let i = 0; i < 64; i++) {
  const a = tau * rand(), u = rand() ** 0.7, ca = cos(a), sa = sin(a);
  const root = mound(u * 0.9, a);
  const len = 0.07 + 0.11 * rand(), up = 0.1 + 0.9 * rand();
  const tip = add(root, unit([ca, sa, up]), len);
  tip[2] -= len * 0.3 * rand();
  const t = 0.45 + 0.5 * rand();
  blade(k, root, tip, 0.004 + 0.0035 * rand(), hay(t, dry + 0.3 * rand(), i % 2 ? 'leaves' : 'rope'), unit([-ca * up, -sa * up, 1]), len * 0.12, 0.5, hay(t - 0.1, dry));
 }
 // Stems trailing over one side of the rim.
 for (let i = 0; i < 16; i++) {
  const a = 0.4 + (rand() - 0.5) * 1.5, ca = cos(a), sa = sin(a);
  const fall = 0.08 + 0.16 * rand();
  const p0 = mound(0.35 + 0.3 * rand(), a);
  const rim = [x + ca * (r + 0.02), y + sa * (r + 0.02), z + h + 0.026];
  const end = [x + ca * (r + 0.04 + 0.03 * rand()), y + sa * (r + 0.04) + (rand() - 0.5) * 0.04, z + h - fall];
  const t = 0.45 + 0.4 * rand();
  lock(k, [p0, rim, [0.5 * (rim[0] + end[0]) + ca * 0.012, 0.5 * (rim[1] + end[1]) + sa * 0.012, 0.5 * (rim[2] + end[2])], end],
   0.006 + 0.005 * rand(), hay(t, dry + 0.2 * rand()), j => (j < 2 ? [ca * 0.3, sa * 0.3, 1] : [ca, sa, 0.2]), hay(t + 0.1, dry + 0.2));
 }
}
