// Shared timber, forged-iron, brass-sheave, twisted-rope and woven-cloth
// primitives for the harvest granary hoist & grain sling (grain-sling.js).
// Compatible with craft.js and craft-material.js (zero new shaders / samplers).
const {PI,sin,cos,sqrt,hypot,abs,min,max,floor}=Math;
export const TAU=PI*2;
export const sides=[-1,1];

export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

export const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul3=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len3=a=>hypot(a[0],a[1],a[2]);
export const unit3=a=>{const l=len3(a)||1;return [a[0]/l,a[1]/l,a[2]/l]};
export const addScaled=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];

// Restrained weathered timber, forged iron, aged brass, hemp rope & unbleached
// grain-sack flax palette. Every linen tone sits well below blow-out luminance.
export const PAL={
 walnut:['walnut','#5a3927'],
 walnutDark:['walnut','#4a2e1f'],
 oak:['oak','#865839'],
 oakWarm:['oak','#966642'],
 oakWeath:['oak','#7b5338'],
 cedar:['cedar','#9b6442'],
 iron:['iron','#3d3e42'],
 ironEdge:['iron','#52545a'],
 brass:['brass','#b28d4f'],
 brassDark:['brass','#8f6e3a'],
 rope:['rope','#b08f5c'],
 ropeLight:['rope','#bfa06d'],
 ropeDark:['rope','#8b6d43'],
 whip:['rope','#694f31'],
 flax:['linen','#bca57f'],
 madder:['linen','#7d362e'],
 jade:['verdigris','#286066']
};

// Build an orthonormal basis (u, v) perpendicular to unit vector axis.
export function basis(axis,hint=null){
 const w=unit3(axis);
 let ref=hint&&abs(dot3(w,unit3(hint)))<.96?hint:(abs(w[2])<.9?[0,0,1]:[1,0,0]);
 const u=unit3(cross3(ref,w));
 const v=cross3(w,u);
 return [u,v,w];
}

// Parallel-transported swept circular tube along 3D polyline pts.
// Emits 4-vertex quad faces so craft-material's alignJoinery recognises rope
// quads (spans.y < 0.037 m) and renders genuine twisted 3-ply hemp cord.
export function sweepTube(k,pts,r,mat,n=6,closed=false,rFn=null){
 const m=pts.length;
 if(m<2)return;
 const segCount=closed?m:m-1;
 const tangents=[];
 for(let i=0;i<m;i++){
  const prev=pts[i===0?(closed?m-1:0):i-1];
  const next=pts[i===m-1?(closed?0:m-1):i+1];
  tangents.push(unit3(sub3(next,prev)));
 }
 let [u,v]=basis(tangents[0]);
 const rings=[];
 for(let i=0;i<m;i++){
  const t=tangents[i];
  if(i>0){
   // Parallel transport previous normal u onto the plane orthogonal to t.
   const proj=sub3(u,mul3(t,dot3(u,t)));
   if(len3(proj)>1e-6){u=unit3(proj);v=cross3(t,u)}
   else [u,v]=basis(t);
  }
  const rad=rFn?rFn(i/(m-1||1),i):r;
  const o=pts[i],ring=[];
  for(let j=0;j<n;j++){
   const a=TAU*j/n,ca=cos(a)*rad,sa=sin(a)*rad;
   ring.push([o[0]+u[0]*ca+v[0]*sa,o[1]+u[1]*ca+v[1]*sa,o[2]+u[2]*ca+v[2]*sa]);
  }
  rings.push(ring);
 }
 for(let i=0;i<segCount;i++){
  const r0=rings[i],r1=rings[(i+1)%m];
  for(let j=0;j<n;j++){
   const j1=(j+1)%n;
   k.face([r0[j],r1[j],r1[j1],r0[j1]],mat);
  }
 }
 if(!closed){
  k.face([...rings[0]].reverse(),mat);
  k.face(rings[m-1],mat);
 }
}

// Closed 3D torus ring (for forged-iron eyebolts, collector rings, thimbles).
export function torusRing(k,center,axis,R,r,mat,segs=14,tubeSides=6){
 const [u,v]=basis(axis);
 const pts=[];
 for(let i=0;i<segs;i++){
  const a=TAU*i/segs,ca=cos(a)*R,sa=sin(a)*R;
  pts.push([center[0]+u[0]*ca+v[0]*sa,center[1]+u[1]*ca+v[1]*sa,center[2]+u[2]*ca+v[2]*sa]);
 }
 sweepTube(k,pts,r,mat,tubeSides,true);
}

// Oriented box in arbitrary orthonormal frame (u, v, w) centered at c with full
// extents (sx, sy, sz) along (u, v, w).
export function orientedBox(k,c,u,v,w,sx,sy,sz,mat){
 const hx=sx*.5,hy=sy*.5,hz=sz*.5;
 const pt=(a,b,d)=>[
  c[0]+u[0]*a+v[0]*b+w[0]*d,
  c[1]+u[1]*a+v[1]*b+w[1]*d,
  c[2]+u[2]*a+v[2]*b+w[2]*d
 ];
 const p000=pt(-hx,-hy,-hz),p100=pt(hx,-hy,-hz),p110=pt(hx,hy,-hz),p010=pt(-hx,hy,-hz);
 const p001=pt(-hx,-hy,hz),p101=pt(hx,-hy,hz),p111=pt(hx,hy,hz),p011=pt(-hx,hy,hz);
 k.face([p000,p010,p110,p100],mat);
 k.face([p001,p101,p111,p011],mat);
 k.face([p000,p100,p101,p001],mat);
 k.face([p100,p110,p111,p101],mat);
 k.face([p110,p010,p011,p111],mat);
 k.face([p010,p000,p001,p011],mat);
}

// Exact circular-arc fillet between two 3D rays meeting at vertex V along
// unit directions d1 (towards incoming anchor) and d2 (towards outgoing anchor).
// Returns sheave center, axle axis, exact tangent points T1, T2 and arc points.
export function sheaveFillet(V,d1,d2,rGroove,arcSteps=10){
 const u1=unit3(d1),u2=unit3(d2);
 const axRaw=cross3(u1,u2);
 const ax=unit3(axRaw);
 const cos2a=clamp(dot3(u1,u2),-.9999,.9999);
 const sinA=sqrt((1-cos2a)*.5);
 const cosA=sqrt((1+cos2a)*.5);
 const tanDist=rGroove*(cosA/max(1e-5,sinA));
 const centerDist=rGroove/max(1e-5,sinA);
 const bis=unit3(add3(u1,u2));
 const center=addScaled(V,bis,centerDist);
 const T1=addScaled(V,u1,tanDist);
 const T2=addScaled(V,u2,tanDist);
 // Build arc from T1 around center to T2 in the plane orthogonal to ax.
 const r1=unit3(sub3(T1,center));
 const r2=unit3(sub3(T2,center));
 const sweep=Math.acos(clamp(dot3(r1,r2),-1,1));
 // Ensure arc travels on the outside (near V), not the reflex side.
 const perp=unit3(cross3(ax,r1));
 const sign=dot3(perp,r2)>=0?1:-1;
 const arc=[];
 for(let i=0;i<=arcSteps;i++){
  const a=sign*sweep*(i/arcSteps);
  const ca=cos(a)*rGroove,sa=sin(a)*rGroove;
  arc.push([
   center[0]+r1[0]*ca+perp[0]*sa,
   center[1]+r1[1]*ca+perp[1]*sa,
   center[2]+r1[2]*ca+perp[2]*sa
  ]);
 }
 return {center,axis:ax,T1,T2,arc,bis};
}

// Real V-grooved pulley sheave in an arbitrary 3D plane (center, unit axle axis).
// Builds recessed groove channel, bevelled rim cheeks, hub boss, axle pin, and spokes.
export function groovedSheave(k,center,axis,rOuter,rGroove,width,opts={}){
 const {
  segs=k.detail>1?18:10,
  spokes=k.detail>1?6:0,
  rimMat=PAL.brass,
  grooveMat=PAL.brassDark,
  hubMat=PAL.iron,
  axleExt=.028
 }=opts;
 const [u,v,w]=basis(axis);
 const hw=width*.5,gw=width*.24,rInner=max(rGroove*.72,rGroove-.042);
 // Profile [radius, axialOffset, mat] around the sheave rim.
 const prof=k.detail>1?[
  [rInner,-hw,rimMat],
  [rOuter,-hw,rimMat],
  [rOuter,-hw*.68,rimMat],
  [rGroove,-gw,grooveMat],
  [rGroove,gw,grooveMat],
  [rOuter,hw*.68,rimMat],
  [rOuter,hw,rimMat],
  [rInner,hw,rimMat],
  [rInner,-hw,rimMat]
 ]:[
  [rInner,-hw,rimMat],
  [rOuter,-hw,rimMat],
  [rGroove,0,grooveMat],
  [rOuter,hw,rimMat],
  [rInner,hw,rimMat],
  [rInner,-hw,rimMat]
 ];
 const rings=prof.map(([rad,off])=>{
  const ring=[];
  for(let i=0;i<segs;i++){
   const a=TAU*i/segs,ca=cos(a)*rad,sa=sin(a)*rad;
   ring.push([
    center[0]+u[0]*ca+v[0]*sa+w[0]*off,
    center[1]+u[1]*ca+v[1]*sa+w[1]*off,
    center[2]+u[2]*ca+v[2]*sa+w[2]*off
   ]);
  }
  return ring;
 });
 for(let j=0;j<prof.length-1;j++){
  const r0=rings[j],r1=rings[j+1],m=prof[j][2];
  for(let i=0;i<segs;i++){
   const i1=(i+1)%segs;
   k.face([r0[i],r0[i1],r1[i1],r1[i]],m);
  }
 }
 // Web / spokes + hub + iron axle pin.
 const hubR=min(rInner*.68,max(.032,rOuter*.24));
 if(spokes>0&&rInner>hubR+.025){
  for(let i=0;i<spokes;i++){
   const a=TAU*i/spokes,ca=cos(a),sa=sin(a);
   const p0=[center[0]+u[0]*hubR*.7*ca+v[0]*hubR*.7*sa,center[1]+u[1]*hubR*.7*ca+v[1]*hubR*.7*sa,center[2]+u[2]*hubR*.7*ca+v[2]*hubR*.7*sa];
   const p1=[center[0]+u[0]*(rInner+.008)*ca+v[0]*(rInner+.008)*sa,center[1]+u[1]*(rInner+.008)*ca+v[1]*(rInner+.008)*sa,center[2]+u[2]*(rInner+.008)*ca+v[2]*(rInner+.008)*sa];
   k.beam(p0,p1,max(.018,rOuter*.11),width*.46,rimMat);
  }
 }else{
  // Solid cast disc web on compact sheaves and LOD1.
  const discW=hw*.45;
  k.rod(addScaled(center,w,-discW),addScaled(center,w,discW),rInner+.004,grooveMat,segs);
 }
 k.rod(addScaled(center,w,-hw*1.08),addScaled(center,w,hw*1.08),hubR,rimMat,k.detail>1?10:7);
 k.rod(addScaled(center,w,-(hw+axleExt)),addScaled(center,w,hw+axleExt),hubR*.48,hubMat,k.detail>1?8:6);
}

// Small forged-iron hexagonal/square bolt head protruding along unit normal dir.
export function boltHead(k,p,dir,r=.015,h=.014,mat=PAL.iron){
 const d=unit3(dir);
 k.rod(addScaled(p,d,-.004),addScaled(p,d,h),r,mat,6);
}
