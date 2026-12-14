// Lightweight instanced steep-slope root-collar and downhill brace roots.
// Used only for woodland trees standing on steep banks or convex ridges
// (slope >= 0.58 or convex sag >= 0.25) within near range (< 52 m).
// Reuses existing groveRelief, wearTex and groveShadeMap (0 extra samplers).
import * as T from '../../../work/node_modules/three/build/three.module.js';

const {sin, cos, sqrt, min, max, abs, hypot, PI} = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);

// Build a single compact instanced geometry aligned with +X = downhill.
// All coordinates are in multiples of the tree's ground bole radius (boleR),
// scaled uniformly in the vertex shader so brace roots keep circular sections
// across saplings and giant oaks alike. Outer rim gets a world-space burial
// tuck (-0.18 m) in the vertex shader so it stays seated below steep soil.
// pattern = (u, v, kind, drapeW): kind=-1 bark brace root, kind=-2 humus/moss apron.
export function braceGeometry() {
 const position = [], normal = [], pattern = [], tris = [];
 function pushV(p, n, u, v, kind, drapeW) {
  position.push(p.x, p.y, p.z);
  normal.push(n.x, n.y, n.z);
  pattern.push(u, v, kind, drapeW);
 }

 // 1. Tucked downhill root-collar apron (humus/moss earth + dark root flare).
 // Inner ring hides inside the vertical bole; mid ring hugs the hillside;
 // outer rim tucks underground so it can never float on convex ridges.
 const arcSegs = 8;
 const arcSpan = 1.95; // +/- 112 deg around downhill (+X)
 const rings = [
  // [rMul, zOff, drapeW, vCoord]
  [0.68,  0.22, 0.15, 0.0],
  [1.18,  0.06, 0.92, 0.45],
  [1.82, -0.30, 1.00, 1.0]
 ];
 const apronStart = position.length / 3;
 for (let rIdx = 0; rIdx < rings.length; rIdx++) {
  const [rMul, zOff, drapeW, vCoord] = rings[rIdx];
  for (let i = 0; i <= arcSegs; i++) {
   const u = i / arcSegs;
   const a = (u * 2 - 1) * arcSpan;
   const edge = 1 - abs(u * 2 - 1); // 0 at side tips, 1 directly downhill
   const reach = rMul * (0.78 + 0.22 * sqrt(edge));
   const zTuck = rIdx === 0 ? zOff * (0.45 + 0.55 * edge)
               : rIdx === 1 ? zOff * (0.2 + 0.8 * edge) - 0.08 * (1 - edge)
               : zOff;
   const p = V(reach * cos(a), reach * sin(a), zTuck);
   const n = V(cos(a) * (rIdx === 2 ? 0.58 : 0.42), sin(a) * (rIdx === 2 ? 0.58 : 0.42), rIdx === 2 ? 0.81 : 0.91).normalize();
   pushV(p, n, u * 1.4, vCoord, -2.0, drapeW);
  }
 }
 const rowLen = arcSegs + 1;
 for (let rIdx = 1; rIdx < rings.length; rIdx++) {
  for (let i = 0; i < arcSegs; i++) {
   const a = apronStart + (rIdx - 1) * rowLen + i;
   const b = a + 1;
   const c = apronStart + rIdx * rowLen + i;
   const d = c + 1;
   tris.push(a, c, d, a, d, b);
  }
 }

 // 2. Three gnarled downhill brace roots (emerging from inside the bole,
 // arching onto the bank, and burying deeply into the downhill soil).
 function addTube(pts, radii, drapeWs, sides) {
  const start = position.length / 3;
  for (let s = 0; s < pts.length; s++) {
   const p = pts[s];
   const prev = pts[max(0, s - 1)], next = pts[min(pts.length - 1, s + 1)];
   const dir = next.clone().sub(prev).normalize();
   const ref = abs(dir.z) > 0.85 ? V(1, 0, 0) : V(0, 0, 1);
   const right = ref.clone().cross(dir).normalize();
   const up = dir.clone().cross(right).normalize();
   const rad = radii[s], dw = drapeWs[s], vCoord = s / (pts.length - 1);
   for (let j = 0; j <= sides; j++) {
    const theta = (j / sides) * 2 * PI;
    const out = right.clone().multiplyScalar(cos(theta)).addScaledVector(up, sin(theta));
    const vert = p.clone().addScaledVector(right, cos(theta) * rad).addScaledVector(up, sin(theta) * rad * 0.82);
    pushV(vert, out, j / sides, vCoord, -1.0, dw);
   }
  }
  const stride = sides + 1;
  for (let s = 1; s < pts.length; s++) {
   for (let j = 0; j < sides; j++) {
    const a = start + (s - 1) * stride + j;
    const b = a + 1;
    const c = start + s * stride + j;
    const d = c + 1;
    tris.push(a, b, d, a, d, c);
   }
  }
 }

 const specs = [
  {az: -0.68, reach: 2.15, lift: 0.34, thick: 0.24, bend: -0.14},
  {az:  0.07, reach: 2.38, lift: 0.40, thick: 0.28, bend:  0.11},
  {az:  0.74, reach: 2.08, lift: 0.32, thick: 0.22, bend:  0.16}
 ];
 for (const sp of specs) {
  const a0 = sp.az, a1 = sp.az + sp.bend * 0.55, a2 = sp.az + sp.bend;
  const pts = [
   V(0.55 * cos(a0), 0.55 * sin(a0), sp.lift),
   V(1.12 * cos(a0), 1.12 * sin(a0), 0.08),
   V(sp.reach * 0.74 * cos(a1), sp.reach * 0.74 * sin(a1), -0.02),
   V(sp.reach * cos(a2), sp.reach * sin(a2), -0.36)
  ];
  const radii = [sp.thick * 1.15, sp.thick * 0.86, sp.thick * 0.52, sp.thick * 0.16];
  const drapeWs = [0.12, 0.86, 1.0, 1.0];
  addTube(pts, radii, drapeWs, 5);
 }

 const geo = new T.InstancedBufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
 geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
 geo.setAttribute('pattern', new T.Float32BufferAttribute(pattern, 4));
 geo.setIndex(tris);
 return geo;
}

export const braceVertex = `
attribute vec4 pattern;
attribute vec4 anchor;
attribute vec4 scales;
attribute vec3 footing;
uniform vec3 sun,solar;
uniform float twilight;
varying vec3 dye;
varying vec3 twig;
varying vec4 mask;
varying float mist;
varying float coverage;
void main(){
 float boleR=scales.x,variety=scales.y;
 float seed=fract(variety);
 bool pine=variety>=1.&&variety<2.,silver=variety>=3.;
 float angle=anchor.w,s=sin(angle),c=cos(angle);
 mat2 rotate=mat2(c,s,-s,c);
 vec3 q=position*boleR;
 q.xy=rotate*q.xy;
 vec3 n=normal;
 n.xy=rotate*n.xy;
 n=normalize(n);
 float r2=dot(q.xy,q.xy);
 float drop=dot(footing.xy,q.xy)-footing.z*r2;
 float dw=pattern.w;
 // Follow exact fitted terrain plane + convex shoulder sag, with world-space rim burial.
 q.z+=dw*(drop<0.?drop:min(drop,.35*sqrt(r2)))-.18*smoothstep(.72,1.,pattern.y);
 // Tilt apron normals gently toward the local bank slope
 if(pattern.z<-1.5){
  n=normalize(n+vec3(-footing.x,-footing.y,0.)*.45*dw);
 }
 vec3 pos=anchor.xyz+q;
 vec3 nightSky=mix(vec3(1.),vec3(.38,.43,.66),twilight);
 vec3 base=vec3(.456,.508,.597)*nightSky*(.889+.39*n.z)+solar*(.034+.592*max(dot(sun,n),0.));
 base*=mix(.32,1.,groveShadow(pos));
 vec3 tint;
 if(pattern.z<-1.5){
  // Moist woodland root-humus and mossy earth collar matching groves.js mulch
  tint=mix(vec3(.098,.067,.034),vec3(.136,.106,.056),seed);
  base*=.62+.38*smoothstep(-.25,.12,position.z);
 }else{
  tint=silver?mix(vec3(.338,.323,.246),vec3(.494,.466,.376),seed):
       mix(vec3(.084,.058,.031),vec3(.181,.149,.109),seed);
  if(pine)tint*=vec3(.568,.542,.531);
  base*=.55+.45*smoothstep(-.30,.28,position.z);
 }
 dye=tint*base;
 twig=q+mod(anchor.xyz,vec3(31.));
 mask=vec4(pattern.xy,pattern.z,variety);
 mist=haze(pos);
 coverage=scales.w;
 gl_Position=projectWorld(pos);
}`;

export const braceFragment = `
uniform sampler2D groveRelief;
uniform highp sampler3D wearTex;
uniform float twilight;
varying vec3 dye;
varying vec3 twig;
varying vec4 mask;
varying float mist;
varying float coverage;
void main(){
 if(coverage<.999){
  float rank=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(rank>=coverage)discard;
 }
 vec3 color=dye;
 vec3 v=twig;
 float dark=texture(wearTex,v*.263).r;
 float grain=texture(wearTex,v*.953).r;
 vec2 uv=mask.z<-1.5?v.xy*.42:vec2(v.x+.542*v.y,v.z)*vec2(.751,.494);
 vec4 page=texture2D(groveRelief,uv);
 if(mask.z<-1.5){
  float moss=smoothstep(.44,.76,page.b+.22*(dark-.48));
  vec3 mossTint=vec3(.062,.108,.036)*(1.-.65*twilight);
  color=mix(color*(.52+.84*page.g+.45*grain),mossTint*(.75+.55*grain),moss*.42);
 }else{
  float sap=texture(wearTex,v*vec3(.332,.332,.182)).r;
  float furrow=mix(page.r,page.g,mask.w>=3.?.83:.11);
  float seam=.356+1.239*furrow+.592*(page.a-.5);
  color*=max(.212,seam)*(.382+.78*grain+.547*dark);
  if(mask.w>=3.)color*=.32+.68*smoothstep(.116,.33,page.g+grain*.17);
  color+=smoothstep(.457,.774,sap)*vec3(.048,.071,.019)*(1.-.9*twilight)*smoothstep(.41,.58,page.b);
 }
 gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),mist),1.);
}`;

export function createSlopeBraces({group, U, air, shader, canopyShadow, maxCount = 64}) {
 const geo = braceGeometry();
 const stride = 11; // anchor(4) + scales(4) + footing(3)
 const buf = new T.InstancedInterleavedBuffer(new Float32Array(maxCount * stride), stride).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('anchor', new T.InterleavedBufferAttribute(buf, 4, 0));
 geo.setAttribute('scales', new T.InterleavedBufferAttribute(buf, 4, 4));
 geo.setAttribute('footing', new T.InterleavedBufferAttribute(buf, 3, 8));
 const mat = shader(U, air + canopyShadow + braceVertex, braceFragment);
 mat.name = 'Steep-slope root footing braces';
 const mesh = new T.Mesh(geo, mat);
 mesh.name = 'Greenwood slope root footings';
 mesh.frustumCulled = false;
 mesh.matrixAutoUpdate = false;
 mesh.visible = false;
 mesh.renderOrder = 9;
 group.add(mesh);

 let offset = 0;
 const arr = buf.array;
 return {
  mesh,
  geo,
  add(x, y, z, downAngle, boleR, variety, fade, gx, gy, sag) {
   if (offset >= arr.length) return false;
   arr[offset++] = x; arr[offset++] = y; arr[offset++] = z; arr[offset++] = downAngle;
   arr[offset++] = boleR; arr[offset++] = variety; arr[offset++] = 0; arr[offset++] = fade;
   arr[offset++] = gx; arr[offset++] = gy; arr[offset++] = sag;
   return true;
  },
  flush() {
   geo.instanceCount = offset / stride;
   mesh.visible = offset !== 0;
   if (offset) {
    buf.clearUpdateRanges();
    buf.addUpdateRange(0, offset);
    buf.needsUpdate = true;
   }
   offset = 0;
  }
 };
}
