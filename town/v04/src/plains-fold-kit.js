// Shared cloth, cordage, hardware, stowage crate, and dark lantern helpers for
// plains-fold*.js. Compatible with craft.js and craft-material.js (yardVertex /
// yardFragment), adding zero extra texture units.
//
// IMPORTANT shader rule (building-surface.js:120):
//   In yardFragment, linen (k = 9) with octahedral normals (uv.y ~ 1536) is
//   classified as glazed stoneware (`pot = true`, rough = 0.287, coat = 0.79).
//   Therefore all cloth faces MUST use 2D metric UVs with |uv.y| < 512 so they
//   render through the genuine scanned woven linen path (scanFace 144, rough 0.864,
//   backlit translucency).
const {PI,sin,cos,hypot,abs,min,max}=Math;
export const TAU=PI*2;
export const sides=[-1,1];

export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const smax=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return max(a,b)+h*h*k*.25};

export function hash(a,b=0,c=0){
 let h=Math.imul(a^0x9e3779b9,2654435761)^Math.imul(b^0x85ebca6b,2246822519)^Math.imul(c^0xc2b2ae35,3266489917);
 h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);
 return ((h^h>>>16)>>>0)/4294967296;
}

export const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const addScaled=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
export const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit3=a=>{const l=1/(hypot(a[0],a[1],a[2])||1);return [a[0]*l,a[1]*l,a[2]*l]};

// Woven linen & cordage palette (restrained, weathered flax matching the plains market).
export const PAL={
 flaxLight:['linen','#dcc9a4'],
 flaxMid:['linen','#d2bd96'],
 flaxWarm:['linen','#d9c49c'],
 flaxTurn:['linen','#bfa880'],
 seamRidge:['linen','#c8b38c'],
 patchCloth:['linen','#cbb68f'],
 pinThread:['linen','#78644a'],
 stitchDark:['linen','#6e5a42'],
 stripeRuby:['linen','#8c3a34'],
 stripeJade:['linen','#2d5d61'],
 stripeOchre:['linen','#a67231'],
 stripeGold:['linen','#b58c44'],
 hemp:['rope','#ad8d5c'],
 cord:['rope','#947448'],
 cordDark:['rope','#7a5e39'],
 oakCrate:['oak','#966642'],
 cedarCrate:['cedar','#a36b44'],
 walnutTrim:['walnut','#5a3a26'],
 brassRing:['brass','#b99352'],
 ironHook:['iron','#45464a'],
 darkGlass:['jewel','#2a2319'] // cold unlit smoked-amber lantern glass (0 self-emission, 0 facadeLamps)
};

// Emit a quad mesh from a 2D grid of {p:[x,y,z], uv:[u,v]} using 2D metric cloth UVs.
// Winding: flip=false gives outward normal along (du x dv).
export function emitClothPatch(k,grid,mat,flip=false){
 const rows=grid.length;
 if(rows<2)return;
 const cols=grid[0].length;
 for(let r=0;r<rows-1;r++){
  const R0=grid[r],R1=grid[r+1];
  for(let c=0;c<cols-1;c++){
   const a=R0[c],b=R0[c+1],d=R1[c+1],e=R1[c];
   if(flip)k.face([a.p,e.p,d.p,b.p],mat,[a.uv,e.uv,d.uv,b.uv]);
   else k.face([a.p,b.p,d.p,e.p],mat,[a.uv,b.uv,d.uv,e.uv]);
  }
 }
}

// Compute approximate outward unit normal for each sample in a 2D {p} grid.
export function estimateGridNormals(grid,flip=false){
 const rows=grid.length,cols=grid[0].length;
 for(let r=0;r<rows;r++){
  for(let c=0;c<cols;c++){
   const pL=grid[r][max(0,c-1)].p,pR=grid[r][min(cols-1,c+1)].p;
   const pD=grid[max(0,r-1)][c].p,pU=grid[min(rows-1,r+1)][c].p;
   let n=unit3(cross3(sub3(pR,pL),sub3(pU,pD)));
   if(flip)n=[-n[0],-n[1],-n[2]];
   grid[r][c].n=n;
  }
 }
 return grid;
}

// Turned-under thick hem return along an open cloth edge (eliminates paper-thin silhouettes).
export function emitTurnedHem(k,edge,mat,flip=false){
 if(edge.length<2)return;
 const r0=[],r1=[],r2=[];
 for(let i=0;i<edge.length;i++){
  const {p,n,uv}=edge[i];
  r0.push({p,uv});
  r1.push({p:[p[0]-n[0]*.009,p[1]-n[1]*.009,p[2]-.006],uv:[uv[0],uv[1]+.012]});
  r2.push({p:[p[0]-n[0]*.016,p[1]-n[1]*.016,p[2]+.020],uv:[uv[0],uv[1]+.036]});
 }
 emitClothPatch(k,[r0,r1,r2],mat,flip);
}

// Swept 3D hemp rope cord (r <= 0.014 m triggers twisted rope ply in yardFragment).
export function emitRopeCord(k,pts,r,mat=PAL.hemp,n=4){
 const L=pts.length;
 if(L<2)return;
 let last=null,side=null;
 for(let j=0;j<L;j++){
  const p=pts[j],prev=pts[max(0,j-1)],next=pts[min(L-1,j+1)];
  const d=unit3(sub3(next,prev));
  if(!side)side=abs(d[2])>.82?[1,0,0]:[0,0,1];
  const u=unit3(cross3(side,d)),v=cross3(d,u);
  side=v;
  const ring=[];
  for(let i=0;i<n;i++){
   const a=TAU*i/n,ca=r*cos(a),sa=r*sin(a);
   ring.push([p[0]+ca*u[0]+sa*v[0],p[1]+ca*u[1]+sa*v[1],p[2]+ca*u[2]+sa*v[2]]);
  }
  if(last)for(let i=0;i<n;i++){
   const t=(i+1)%n;
   k.face([last[i],last[t],ring[t],ring[i]],mat);
  }
  last=ring;
 }
}

// Helical double rope wrap around a rectangular timber post of half-width `halfSide`.
export function emitPostWrap(k,px,py,zCenter,halfSide,turns,r,mat=PAL.hemp,sidesN=4,phase=0){
 const pts=[];
 const totalSteps=turns*12;
 const rad=halfSide+r*.92;
 for(let i=0;i<=totalSteps;i++){
  const t=i/totalSteps;
  const a=phase+turns*TAU*t;
  const ca=cos(a),sa=sin(a);
  // Superellipse hugs the square timber post closely with softly rounded corners.
  const norm=1/Math.pow(abs(ca)**4+abs(sa)**4,.25);
  const z=zCenter+(t-.5)*turns*(r*2.25);
  pts.push([px+rad*ca*norm,py+rad*sa*norm,z]);
 }
 emitRopeCord(k,pts,r,mat,sidesN);
}

// Sculpted reef knot with two short hanging whipped cord tails.
export function emitReefKnot(k,pos,n,t,r,tailLen=.11,seed=0,detail=2){
 const N=unit3(n),T=unit3(t),B=unit3(cross3(N,T));
 const out=addScaled(pos,N,r*.7);
 // Twin interlocking bight barrels
 k.ellipsoid(out[0]-T[0]*r*.9,out[1]-T[1]*r*.9,out[2]-T[2]*r*.9,r*1.35,r*1.15,r*1.05,PAL.hemp,detail>1?6:5,3);
 k.ellipsoid(out[0]+T[0]*r*.9,out[1]+T[1]*r*.9,out[2]+T[2]*r*.9,r*1.35,r*1.15,r*1.05,PAL.cord,detail>1?6:5,3);
 if(detail<2)return;
 for(const s of sides){
  const spread=s*(.018+.012*hash(Math.round(seed*97),s+3,1));
  const len=tailLen*(s<0?1:.84);
  const p0=addScaled(out,T,s*r*1.1);
  const p1=[p0[0]+T[0]*spread+N[0]*.010,p0[1]+T[1]*spread+N[1]*.010,p0[2]-len*.48];
  const p2=[p1[0]+T[0]*spread*.6+B[0]*.006,p1[1]+T[1]*spread*.6+B[1]*.006,p0[2]-len];
  emitRopeCord(k,[p0,p1,p2],r*.78,s<0?PAL.hemp:PAL.cord,3);
  k.ellipsoid(p2[0],p2[1],p2[2]-.004,r*.95,r*.95,r*1.2,PAL.cordDark,4,2);
 }
}

// Brass grommet eyelet ring seated flush on a cloth surface.
export function emitEyelet(k,pos,n,t,rOut=.014,rIn=.0065){
 const N=unit3(n),T=unit3(t),B=unit3(cross3(N,T));
 const segs=8,ptsOut=[],ptsIn=[];
 for(let i=0;i<segs;i++){
  const a=TAU*i/segs,ca=cos(a),sa=sin(a);
  ptsOut.push(addScaled(addScaled(addScaled(pos,T,rOut*ca),B,rOut*sa),N,.0018));
  ptsIn.push(addScaled(addScaled(addScaled(pos,T,rIn*ca),B,rIn*sa),N,.0032));
 }
 for(let i=0;i<segs;i++){
  const j=(i+1)%segs;
  k.face([ptsOut[i],ptsOut[j],ptsIn[j],ptsIn[i]],PAL.brassRing);
 }
}

// Running hem/seam stitches marching along a sampled cloth curve (LOD 2 detail).
export function emitStitchRun(k,samples,pitch=.052,duty=.48,halfW=.0026,lift=.0026,mat=PAL.stitchDark){
 if(samples.length<2)return;
 const cum=[0];
 for(let i=1;i<samples.length;i++){
  const d=sub3(samples[i].p,samples[i-1].p);
  cum.push(cum[i-1]+hypot(d[0],d[1],d[2]));
 }
 const total=cum[cum.length-1];
 if(total<pitch)return;
 const atDist=s=>{
  let i=0;
  while(i+1<cum.length-1&&cum[i+1]<s)i++;
  const seg=max(1e-6,cum[i+1]-cum[i]),t=clamp((s-cum[i])/seg,0,1);
  const A=samples[i],B=samples[i+1];
  return {
   p:[mix(A.p[0],B.p[0],t),mix(A.p[1],B.p[1],t),mix(A.p[2],B.p[2],t)],
   n:unit3([mix(A.n[0],B.n[0],t),mix(A.n[1],B.n[1],t),mix(A.n[2],B.n[2],t)])
  };
 };
 for(let s=pitch*.5;s+pitch*duty<total;s+=pitch){
  const A=atDist(s),B=atDist(s+pitch*duty);
  const dir=unit3(sub3(B.p,A.p));
  const side=unit3(cross3(A.n,dir));
  const p0=addScaled(addScaled(A.p,A.n,lift),side,-halfW);
  const p1=addScaled(addScaled(A.p,A.n,lift),side,halfW);
  const p2=addScaled(addScaled(B.p,B.n,lift),side,halfW);
  const p3=addScaled(addScaled(B.p,B.n,lift),side,-halfW);
  k.face([p0,p1,p2,p3],mat,[[0,0],[.01,0],[.01,.03],[0,.03]]);
 }
}

// Neatly inverted empty slatted wooden produce crate (for rear shelf stowage).
export function emitInvertedCrate(k,x,y,z,w,d,h,rot,detail){
 const f=k.frame(x,y,z,rot);
 if(detail===0){
  f.box(0,0,0,w,d,h,PAL.cedarCrate);
  return;
 }
 const hw=w*.5,hd=d*.5,t=.016;
 // Side walls (two horizontal slats on front/back, solid end boards, corner battens)
 for(const s of sides){
  if(detail>1){
   f.box(0,s*(hd-t*.5),.004,w,t,h*.44,PAL.cedarCrate);
   f.box(0,s*(hd-t*.5),h*.51,w,t,h*.45,PAL.oakCrate);
   f.box(s*(hw-t*.5),0,0,t,d-2*t,h,PAL.cedarCrate);
   for(const u of sides)f.box(s*(hw-.022),u*(hd-.022),0,.028,.028,h-.004,PAL.walnutTrim);
  }else{
   f.box(0,s*(hd-t*.5),0,w,t,h,PAL.cedarCrate);
   f.box(s*(hw-t*.5),0,0,t,d-2*t,h,PAL.oakCrate);
  }
 }
 // Inverted bottom (now facing up): 3 spaced planks with recessed gaps
 if(detail>1){
  const plankD=(d-.028)/3;
  for(let i=-1;i<=1;i++){
   f.box(0,i*(plankD+.006),h-.014,w-.010,plankD-.004,.014,i===0?PAL.oakCrate:PAL.cedarCrate);
  }
 }else{
  f.box(0,0,h-.014,w,d,.014,PAL.oakCrate);
 }
}

// Neatly folded linen apron/counter-cloth bundle bound with twine (for rear shelf stowage).
export function emitFoldedCloth(k,x,y,z,w,d,h,rot,baseMat,stripeMat,detail){
 const f=k.frame(x,y,z,rot);
 if(detail===0)return;
 // Two stacked folded layers with slightly rounded pillow profiles
 const layers=detail>1?2:1;
 const lh=h/layers;
 for(let l=0;l<layers;l++){
  const z0=l*lh,z1=z0+lh*.94;
  const hw=w*.5*(1-.04*l),hd=d*.5*(1-.04*l);
  const m=l%2?stripeMat:baseMat;
  const pts=[
   [-hw,-hd,z0],[hw,-hd,z0],[hw,hd,z0],[-hw,hd,z0],
   [-hw*.94,-hd*.94,z1],[hw*.94,-hd*.94,z1],[hw*.94,hd*.94,z1],[-hw*.94,hd*.94,z1]
  ];
  const uvT=[[0,0],[w,0],[w,d],[0,d]];
  f.face([pts[4],pts[5],pts[6],pts[7]],m,uvT);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   f.face([pts[i],pts[j],pts[j+4],pts[i+4]],i===0&&l===0?stripeMat:baseMat,[[0,0],[w,0],[w,lh],[0,lh]]);
  }
 }
 if(detail>1){
  // Single twine cross-tie keeping the folded cloth tidy
  const pts=[
   [0,-d*.51,h*.12],[0,-d*.51,h*.98],[0,d*.51,h*.98],[0,d*.51,h*.12]
  ];
  emitRopeCord(f,pts,.0065,PAL.cord,4);
 }
}

// Dark unlit smoked-amber lantern glass fitting inside quarter-plains.js lantern() cage.
// Matches quarter-plains.js:139 rows [0.21, -0.27] -> [0.143, -0.62] inset by 2.5 mm.
export function emitDarkLanternGlass(k,x,y,hook,size,detail){
 if(detail<2)return;
 const l=k.frame(x,y,hook,0),s=size;
 const n=6;
 const rTop=.206*s,zTop=-.272*s;
 const rBot=.140*s,zBot=-.618*s;
 const top=[],bot=[];
 for(let i=0;i<n;i++){
  const a=TAU*i/n;
  top.push([sin(a)*rTop,-cos(a)*rTop,zTop]);
  bot.push([sin(a)*rBot,-cos(a)*rBot,zBot]);
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  l.face([top[i],top[j],bot[j],bot[i]],PAL.darkGlass);
 }
}
