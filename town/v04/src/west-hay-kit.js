// Soft plant-fibre helpers for the western verge mowing clearing.
// Everything here is built from lofted patches with authored smooth normals
// (no faceted tiles) plus slender individual leaves, stalks and loosening
// locks, so cut meadow grass reads as soft layered fibre at walking distance.
// Single shared mesh. The directional fibre finish uses no extra samplers.
const {PI, sin, cos, hypot, min, max, abs, floor, round} = Math;
export const tau = 2 * PI;

export function rng(seed) {
 let s = (seed | 0) || 1;
 return () => ((s = (Math.imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
}

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const cross = (a, b) => [
 a[1] * b[2] - a[2] * b[1],
 a[2] * b[0] - a[0] * b[2],
 a[0] * b[1] - a[1] * b[0]
];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = v => {
 const l = hypot(v[0], v[1], v[2]);
 return l < 1e-12 ? [0, 0, 1] : [v[0] / l, v[1] / l, v[2] / l];
};
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const smooth = (a, b, x) => {
 const t = clamp((x - a) / (b - a));
 return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------
// Tone: sun-cured meadow hay (dry = 1) to freshly mown grass (dry = 0).
// t runs from the damp shaded heart (0) to sun-bleached outer tips (1).
// Meadow hay keeps a grey-green cast, unlike the golden wheat straw of the
// harvest yard ricks.
const rgb = h => {
 const v = parseInt(h.slice(1), 16);
 return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
const DRY = ['#5d5630', '#787039', '#938a47', '#aba057', '#beb268', '#ccc27b', '#d9d091'].map(rgb);
const FRESH = ['#465a26', '#57702c', '#6a8234', '#7d903f', '#909b4b', '#a3a65a', '#b4b06a'].map(rgb);
function ramp(list, t) {
 const u = clamp(t) * (list.length - 1), i = min(list.length - 2, floor(u)), f = u - i;
 const a = list[i], b = list[i + 1];
 return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const two = x => max(0, min(255, round(x))).toString(16).padStart(2, '0');
export function hay(t, dry = 1, finish = 'rope') {
 const a = ramp(FRESH, t), b = ramp(DRY, t), d = clamp(dry);
 return [finish, '#' + two(a[0] + (b[0] - a[0]) * d) + two(a[1] + (b[1] - a[1]) * d) + two(a[2] + (b[2] - a[2]) * d)];
}
// Living turf for rooted blades and cut stubble.
const TURF = ['#4f6426', '#5f742c', '#6f8133', '#808b3b', '#8f9446'].map(rgb);
export function turf(t) {
 const c = ramp(TURF, t);
 return ['leaves', '#' + two(c[0]) + two(c[1]) + two(c[2])];
}

// ---------------------------------------------------------------------------
// Smooth value noise for outlines, lumps and drying patches.
function hash2(i, j, s) {
 let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177);
 n = Math.imul(n ^ (n >>> 13), 1274126177);
 return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, y, seed = 1) {
 const i = floor(x), j = floor(y), u = x - i, v = y - j;
 const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
 const p = hash2(i, j, seed), q = hash2(i + 1, j, seed), r = hash2(i, j + 1, seed), s = hash2(i + 1, j + 1, seed);
 return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
}
export const fbm = (x, y, seed = 1) => 0.62 * noise2(x, y, seed) + 0.38 * noise2(x * 2.17 + 3.1, y * 2.17 - 1.7, seed + 7);

// ---------------------------------------------------------------------------
// Lofted patch with authored smooth normals. P[row][col] are points in the
// caller's frame; tone(row, col) returns the paint of one cell. Collapsed
// cells are emitted as single triangles; zero-area cells are dropped.
const AREA = 2e-9;
function area(a, b, c) {
 const n = cross(sub(b, a), sub(c, a));
 return hypot(n[0], n[1], n[2]);
}
// UV follows the fall of a handful, or the direction of the fork in a row.
// Pack a 14-bit distance and a 10-bit component of the equal-area normal
// into each float. Decode *before* interpolation. The same vertex format
// works on the large & pocket displays and in the directional bake.
function packChart(uv,normal) {
 const d = Math.sqrt(max(1e-10,2+2*normal[2]));
 return uv.map((x,j)=>{
  const v=round(x*1024)+8192;
  if(v<0 || v>=16384) throw Error('Hay chart outside 16 m working extent');
  return 1024*v+round(511.5*(1+clamp(normal[j]/d,-1,1)));
 });
}
export function patch(k, P, tone, wrap = false, thread, material='meadowHay') {
 const R=P.length, C=P[0].length, cols=wrap?C:C-1;
 const p=[], normal=[], uv=[], tint=[], index=[], steps=[0];
 const rgb=Array.from({length:R*C},()=>[0,0,0,0]);
 const origin=k.point(0,0,0);
 const ref=wrap ? max(...P.map(row=>row.reduce((len,a,j)=>len+hypot(...sub(a,row[(j+1)%C])),0))) : 1;
 // Measure along the profile, independently of folds and of which face
 // of the stack we see. Share the seam's normal and pigment.
 for(let i=0;i<R;i++){
  if(i) steps.push(steps[i-1]+P[i].reduce((d,q,j)=>d+hypot(...sub(q,P[i-1][j]))/C,0));
  for(let j=0;j<=cols;j++){
   const q=P[i][j%C];
   p.push(q);
   normal.push([0,0,0]);
   uv.push(thread?thread(q,i,j):[wrap?ref*j/C:q[1],steps[i]]);
  }
 }
 const link=(a,b,c)=>{
  const n=cross(sub(p[b],p[a]),sub(p[c],p[a]));
  if(hypot(...n)<=AREA)return;
  index.push(a,b,c);
  for(const h of [a,b,c])normal[h]=add(normal[h],n);
 };
 const stride=cols+1;
 for(let i=0;i<R-1;i++)for(let j=0;j<cols;j++){
  const a=i*stride+j, b=a+1, c=b+stride, d=a+stride;
  link(a,b,c);link(a,c,d);
  const hex=parseInt(tone(i,j)[1].slice(1),16);
  for(const h of [a,b,c,d]){
   const v=rgb[floor(h/stride)*C+h%stride%C];
   v[0]+=hex>>16;v[1]+=hex>>8&255;v[2]+=hex&255;v[3]++;
  }
 }
 if(wrap)for(let i=0;i<R;i++){
  const a=i*stride,b=a+C;
  normal[a]=normal[b]=add(normal[a],normal[b]);
 }
 // Orient both flanks as one sheet, pole at the sky-facing crown.
 const sign=normal.reduce((s,v)=>s+v[2],0)<0?-1:1;
 const chart=normal.map((n,j)=>{
  const v=rgb[floor(j/stride)*C+j%stride%C];
  for(let c=0;c<3;c++) tint.push(round(v[c]/v[3]));
  const u=unit(sub(k.point(...n),origin)).map(w=>sign*w);
  return packChart(uv[j],u);
 });
 if(index.length)k.indexed(p,material,chart,index,tint);
}

// One slender folded leaf / stalk: root a, tip b, widest at the bend.
// `up` is the direction the flat of the leaf faces; `lift` raises the bend
// along it so the two halves catch different light. 2 triangles.
export function blade(k, a, b, w, mat, up = [0, 0, 1], lift = 0, bend = 0.5, mat2 = mat) {
 const d = sub(b, a);
 if (hypot(d[0], d[1], d[2]) < 0.004 || w < 0.0008) return;
 let s = cross(d, up);
 if (hypot(s[0], s[1], s[2]) < 1e-6) s = cross(d, [1, 0, 0]);
 if (hypot(s[0], s[1], s[2]) < 1e-6) s = cross(d, [0, 1, 0]);
 s = unit(s);
 const m = [a[0] + d[0] * bend + up[0] * lift, a[1] + d[1] * bend + up[1] * lift, a[2] + d[2] * bend + up[2] * lift];
 w *= .67;
 const l = [m[0] - s[0] * w, m[1] - s[1] * w, m[2] - s[2] * w];
 const r = [m[0] + s[0] * w, m[1] + s[1] * w, m[2] + s[2] * w];
 // A narrow twist of the stalk. The root is in shade, the outer edge
 // picks up the sun. Share the pair of middle vertices instead of drawing
 // two flat triangles with unrelated tints at the joint.
 const green=mat[0]==='leaves'&&mat2[0]==='leaves';
 const color=rgb(mat[1]), tip=rgb(mat2[1]);
 const scale=(a,u)=>a.map(x=>min(255,round(x*u)));
 const tones=[...scale(color,.70),...scale(color,.93),...scale(tip,.86),...tip];
 const h=hypot(...d),offset=a[0]+a[1]*.47+a[2]*.24;
 const t=[[offset,0],[offset-w,bend*h],[offset+w,bend*h],[offset,h]];
 k.indexed([a,l,r,b],green?'leaves':'swath',t,[0,1,2,1,3,2],tones);
}

// A loosening lock of fibre: a tapered ribbon through 3+ points whose
// authored normals are rolled towards both edges, so it shades as a soft
// rounded strand rather than a flat strip. 2 + 2 * (n - 3) triangles.
export function lock(k, pts, w, mat, up = [0, 0, 1], mat2 = mat) {
 const n = pts.length;
 if (n < 3) return;
 const L = [], R = [], NL = [], NR = [], NC = [];
 for (let i = 0; i < n; i++) {
  const t = unit(sub(pts[min(n - 1, i + 1)], pts[max(0, i - 1)]));
  const upv = typeof up === 'function' ? up(i) : up;
  let s = cross(t, upv);
  if (hypot(s[0], s[1], s[2]) < 1e-6) s = cross(t, [1, 0, 0]);
  s = unit(s);
  const nrm = unit(cross(s, t));
  const f = i / (n - 1);
  const wi = w * .64 * (i === 0 || i === n - 1 ? 0 : 0.55 + 0.45 * sin(PI * f));
  L.push(add(pts[i], s, -wi));
  R.push(add(pts[i], s, wi));
  NC.push(nrm);
  NL.push(unit(add(nrm, s, -0.55)));
  NR.push(unit(add(nrm, s, 0.55)));
 }
 const P=[],T=[],uv=[],colors=[];
 const offset=pts[0][0]+pts[0][1]*.47+pts[0][2]*.24;
 const root=rgb(mat[1]),tip=rgb(mat2[1]),zero=k.point(0,0,0);
 let length=0;
 const push=(p,v,u,t)=>{
  P.push(p);
  let n=unit(sub(k.point(...v),zero));
  if(n[2]<-.94)n=n.map(x=>-x);
  uv.push(packChart([offset+u,length],n));
  colors.push(...mix(root,tip,t).map(x=>round(x*(.8+.16*t))));
 };
 const tri=(a,b,c)=>{if(area(P[a],P[b],P[c])>AREA)T.push(a,b,c)};
 push(pts[0],NC[0],0,0);
 for(let i=1;i<n;i++){
  length+=hypot(...sub(pts[i],pts[i-1]));
  const j=P.length,t=i/(n-1);
  if(i===n-1){push(pts[i],NC[i],0,t);tri(j-2,j,j-1)}
  else{
   push(L[i],NL[i],-w,t);
   push(R[i],NR[i],w,t);
   if(i===1)tri(0,1,2);
   else{tri(j-2,j,j+1);tri(j-2,j+1,j-1)}
  }
 }
 if(T.length)k.indexed(P,'meadowHay',uv,T,colors);
}

// Rooted meadow-grass tuft of fine arching leaves with a few taller seed
// stalks. Same reach and height envelope as the previous broad-bladed tuft
// (reach <= 0.9 h, height <= 1.08 h), so guarded/unguarded clearances hold.
export function fineTuft(k, x, y, h = 0.28, seed = 1, count = 13) {
 if (k.detail < 2) return;
 const rand = rng(seed + 9151);
 const z = k.g(x, y) - 0.02;
 const n = round(count * 1.5);
 for (let i = 0; i < n; i++) {
  const a = tau * rand(), ca = cos(a), sa = sin(a);
  const stalk = i % 6 === 5;
  const reach = h * (stalk ? 0.12 + 0.2 * rand() : 0.3 + 0.56 * rand());
  const top = h * (stalk ? 0.92 + 0.16 * rand() : 0.42 + 0.5 * rand());
  const w = h * (stalk ? 0.009 : 0.014 + 0.013 * rand());
  const r0 = 0.05 * rand() * h;
  const root = [x + ca * r0, y + sa * r0, z];
  // Leaves arch outwards and nod at the tip; seed stalks stay nearly upright.
  const rise = top * (stalk ? 1 : 0.84);
  const tip = [x + ca * (r0 + reach), y + sa * (r0 + reach), z + rise];
  // Bow the leaf in its own vertical plane: it climbs, then leans out.
  const bow = unit([-ca * rise, -sa * rise, reach]);
  const lift = stalk ? 0.006 * h : h * (0.05 + 0.09 * rand());
  const tone = turf(rand());
  blade(k, root, tip, w, tone, bow, lift, 0.48 + 0.2 * rand(), i % 4 === 0 ? hay(0.55 + 0.3 * rand(), 0.35, 'leaves') : tone);
 }
}

// Catmull-Rom resampling of a 2D polyline at a fixed arc step. Returns
// [{x, y, tx, ty, s}] with unit tangents and cumulative length s.
export function resample(points, step) {
 const P = [points[0], ...points, points[points.length - 1]];
 const dense = [];
 for (let i = 1; i < P.length - 2; i++) {
  const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
  for (let j = 0; j < 16; j++) {
   const t = j / 16, t2 = t * t, t3 = t2 * t;
   const f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
   dense.push([f(0), f(1)]);
  }
 }
 dense.push(points[points.length - 1].slice(0, 2));
 const acc = [0];
 for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
 const total = acc[acc.length - 1], n = max(2, round(total / step));
 const at = s => {
  let i = 1;
  while (i < acc.length - 1 && acc[i] < s) i++;
  const f = (s - acc[i - 1]) / max(1e-9, acc[i] - acc[i - 1]);
  return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f];
 };
 const out = [];
 for (let i = 0; i <= n; i++) {
  const s = total * i / n, p = at(s), q = at(min(total, s + 0.02)), r = at(max(0, s - 0.02));
  const l = hypot(q[0] - r[0], q[1] - r[1]) || 1;
  out.push({x: p[0], y: p[1], tx: (q[0] - r[0]) / l, ty: (q[1] - r[1]) / l, s});
 }
 return {rows: out, total};
}
