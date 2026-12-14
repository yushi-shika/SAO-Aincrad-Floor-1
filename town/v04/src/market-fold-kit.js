// Shared stall survey, linen/cord palettes, and smooth draped-cloth builders
// for the 16 priority-S village stalls (Medai 0..3, Tolbana 0..11).
// Coordinates, yaw, dye and trade match market-loft.js 1-to-1.
import {colors as C,line} from './watermarks-kit.js';

const {sin,cos,hypot,abs,max,min,PI}=Math;
export const tau=PI*2;
export const sides=[-1,1];

// [u, v, yaw, dye, trade] in district-local metres (identical to market-loft.js).
export const foldPlots={
 medai:[
  [9.693930,-22.436449,1.843445,1,'fish'],
  [11.586229,-15.530001,1.832781,2,'flax'],
  [13.405457,-8.594845,1.821533,3,'braids'],
  [15.140906,-1.655022,1.811363,4,'smoke']
 ],
 town:[
  [-13.273311,-18.338789,-1.730165,4,'herbs'],
  [-14.384301,-11.416537,-1.729487,0,'braids'],
  [-15.488093,-4.490369,-1.728639,1,'bread'],
  [-16.585182,2.349840,-1.733162,2,'flax'],
  [-17.721723,9.122816,-1.741431,3,'smoke'],
  [-18.915865,15.884093,-1.749809,4,'bread'],
  [19.308502,-13.101858,1.411428,2,'braids'],
  [18.201052,-6.201681,1.412105,3,'willow'],
  [17.101672,.696847,1.412953,4,'herbs'],
  [15.980792,7.684382,1.408431,0,'fish'],
  [14.799027,14.726461,1.400162,1,'bread'],
  [13.556791,21.760026,1.391783,2,'flax']
 ]
};

// Warm unbleached heavy linen tones for counter sheets (subtle per-stall weave variation).
export const linenBase=[
 ['linen','#d8c8a9'],
 ['linen','#d0be9b'],
 ['linen','#d5c3a1'],
 ['linen','#ccb996']
];
// Shaded folded-under hem return and gusset inner-fold linen.
export const linenTurn=[
 ['linen','#a69274'],
 ['linen','#9d896b'],
 ['linen','#a38f71'],
 ['linen','#988568']
];
// Woven selvedge stripe echoing the stall's awning dye (weathered/muted for evening dignity).
export const selvedgeDye=[
 ['linen','#984730'],
 ['linen','#32616a'],
 ['linen','#b47e37'],
 ['linen','#78322a'],
 ['linen','#2d4155']
];
// Flanking pinstripe and running stitch thread tones.
export const pinThread=['linen','#6f5b43'];
export const seamRidge=['linen','#bfa987'];
export const stitchDark=['linen','#594633'];
export const patchCloth=['linen','#bba582'];

// Rear weather curtain dyes (matching market-loft-frames.js rolled awning canvas).
export const curtainDye=[
 ['linen','#9e3e24'],
 ['linen','#266570'],
 ['linen','#bb7f30'],
 ['linen','#7d2c23'],
 ['linen','#253d51']
];
export const curtainDeep=[
 ['linen','#7c301c'],
 ['linen','#1d4f58'],
 ['linen','#956424'],
 ['linen','#62211a'],
 ['linen','#1c2f40']
];
export const curtainBind=['linen','#d3c09c'];
export const curtainHemTurn=['linen','#8c7a5f'];

// Deterministic hash in [0, 1) — never touches k.rng().
export function hash(a,b,c=0){
 let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

export function clamp(x,lo,hi){return x<lo?lo:x>hi?hi:x}
export function smooth(e0,e1,x){
 const t=clamp((x-e0)/(e1-e0),0,1);
 return t*t*(3-2*t);
}
export function mix(a,b,t){return a+(b-a)*t}

export function unit3(v){
 const l=hypot(v[0],v[1],v[2])||1;
 return [v[0]/l,v[1]/l,v[2]/l];
}
export function cross3(a,b){
 return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
export function sub3(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
export function addScaled(p,n,s){return [p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s]}

// Emit a smooth indexed cloth strip from a 2D array of {p:[x,y,z], n:[nx,ny,nz]}.
// rows: R >= 2, cols: C >= 2. Winding ensures triangle normal aligns with authored normal.
export function emitPatch(k,rows,mat,reverseWinding=false){
 const R=rows.length,W=rows[0].length;
 const P=[],N=[],tris=[];
 for(let r=0;r<R;r++){
  for(let c=0;c<W;c++){
   P.push(rows[r][c].p);
   N.push(rows[r][c].n);
  }
 }
 for(let r=0;r<R-1;r++){
  for(let c=0;c<W-1;c++){
   const a=r*W+c,b=a+1,d=a+W,e=d+1;
   // Alternate diagonal slightly for isotropic cloth creases (avoid diamond bias).
   if((r+c)&1){
    if(reverseWinding)tris.push(a,d,b,b,d,e);
    else tris.push(a,b,d,b,e,d);
   }else{
    if(reverseWinding)tris.push(a,d,e,a,e,b);
    else tris.push(a,e,d,a,b,e);
   }
  }
 }
 k.indexed(P,mat,N,tris);
}

// Compute smooth vertex normals for a full 2D position grid P[r][c] = [x,y,z],
// optionally flipping overall sign to point along desired outward orientation.
export function gridNormals(pts,flip=false){
 const R=pts.length,W=pts[0].length;
 const out=Array.from({length:R},()=>new Array(W));
 const s=flip?-1:1;
 for(let r=0;r<R;r++){
  const r0=max(0,r-1),r1=min(R-1,r+1);
  for(let c=0;c<W;c++){
   const c0=max(0,c-1),c1=min(W-1,c+1);
   const du=sub3(pts[r][c1],pts[r][c0]);
   const dv=sub3(pts[r1][c],pts[r0][c]);
   const n=unit3(cross3(du,dv));
   out[r][c]={p:pts[r][c],n:[n[0]*s,n[1]*s,n[2]*s]};
  }
 }
 return out;
}

// Emit a row of discrete running stitches lifted cleanly above a sampled curve of {p, n}.
// Each stitch is a crisp proud thread dash following the tangent (4 verts / 2 tris per stitch).
export function emitStitchRun(k,samples,pitch,dashRatio,lift,halfW,mat){
 if(samples.length<2)return;
 const arc=[0];
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1].p,b=samples[i].p;
  arc.push(arc[i-1]+hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
 }
 const total=arc[arc.length-1];
 if(total<pitch)return;
 const evalAt=s=>{
  let lo=0,hi=arc.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(arc[m]<=s)lo=m;else hi=m;}
  const span=arc[hi]-arc[lo]||1,t=(s-arc[lo])/span;
  const a=samples[lo],b=samples[hi];
  const p=[mix(a.p[0],b.p[0],t),mix(a.p[1],b.p[1],t),mix(a.p[2],b.p[2],t)];
  const n=unit3([mix(a.n[0],b.n[0],t),mix(a.n[1],b.n[1],t),mix(a.n[2],b.n[2],t)]);
  return {p,n};
 };
 const count=Math.floor((total-pitch*.5)/pitch);
 for(let i=0;i<count;i++){
  const s0=pitch*.45+i*pitch,s1=s0+pitch*dashRatio;
  if(s1>=total-.005)break;
  const A=evalAt(s0),B=evalAt(s1);
  const tang=unit3(sub3(B.p,A.p));
  const nm=unit3([A.n[0]+B.n[0],A.n[1]+B.n[1],A.n[2]+B.n[2]]);
  const side=unit3(cross3(tang,nm));
  const p0=addScaled(A.p,A.n,lift),p1=addScaled(B.p,B.n,lift);
  const aL=addScaled(p0,side,-halfW),aR=addScaled(p0,side,halfW);
  const bL=addScaled(p1,side,-halfW),bR=addScaled(p1,side,halfW);
  k.face([aL,aR,bR,bL],mat);
 }
}

// Wrap a hemp rope around a square timber post (centre px,py, half-size halfPost)
// with organic helical pitch, slight slack variation and a front/side knot locus.
export function postWrap(k,px,py,zCenter,halfPost,turns,rCord,mat,sidesSeg=4,yawStart=0){
 const pts=[];
 const steps=Math.max(8,Math.round(turns*8));
 const rad=halfPost+rCord*1.35;
 for(let i=0;i<=steps;i++){
  const t=i/steps,ang=yawStart+t*turns*tau;
  const ca=cos(ang),sa=sin(ang);
  const m=1/Math.pow(Math.pow(abs(ca),3.6)+Math.pow(abs(sa),3.6),1/3.6);
  const rx=rad*m*ca,ry=rad*m*sa;
  const dz=(t-.5)*turns*rCord*2.35+.003*sin(ang*2);
  pts.push([px+rx,py+ry,zCenter+dz]);
 }
 line(k,pts,rCord,mat,sidesSeg);
}

// Sculpted reef knot / half-bow with two gravity-draped loose rope tails (端の遊び).
export function tieKnot(k,origin,outDir,sideDir,rCord,tailLen,seed,detailLevel){
 const o=origin,n=unit3(outDir),s=unit3(sideDir);
 const up=unit3(cross3(s,n));
 const pt=(a,b,c)=>[o[0]+s[0]*a+n[0]*b+up[0]*c,o[1]+s[1]*a+n[1]*b+up[1]*c,o[2]+s[2]*a+n[2]*b+up[2]*c];
 k.ellipsoid(...pt(-.009,.009,.004),rCord*1.75,rCord*1.5,rCord*1.35,C.hemp,5,3);
 k.ellipsoid(...pt(.011,.011,-.003),rCord*1.65,rCord*1.45,rCord*1.3,C.cord,5,3);
 if(detailLevel<2)return;
 const earSide=seed>.5?1:-1;
 const loop=[];
 for(let i=0;i<=6;i++){
  const a=i*PI/6,sn=sin(a),cs=cos(a);
  loop.push(pt(earSide*(.012+.044*sn),.012+.022*sn,.004+.018*cs-.012*sn));
 }
 line(k,loop,rCord*.82,C.cord,3);
 for(const dir of sides){
  const len=tailLen*(dir<0?1:.78+.18*seed);
  const spread=dir*(.022+.028*seed);
  const push=.014+.014*(dir>0?seed:1-seed);
  const pts=[];
  for(let j=0;j<=4;j++){
   const t=j/4;
   const x=o[0]+s[0]*(spread*t+.009*dir*sin(t*PI*1.3))+n[0]*(push*(1-.35*t)+.008*sin(t*PI));
   const y=o[1]+s[1]*(spread*t+.009*dir*sin(t*PI*1.3))+n[1]*(push*(1-.35*t)+.008*sin(t*PI));
   const z=o[2]-len*t*t*.32-len*t*.68;
   pts.push([x,y,z]);
  }
  line(k,pts,rCord*.78,dir<0?C.hemp:C.cord,3);
  const tip=pts[pts.length-1],prev=pts[pts.length-2];
  k.rod(prev,tip,rCord*.88,C.barkCord,3,rCord*.55);
 }
}

// Small brass eyelet grommet ring set into a corner reinforcement tab.
export function brassEyelet(k,center,normal,tangent,rOuter,rInner){
 const n=unit3(normal),t=unit3(tangent),b=unit3(cross3(n,t));
 const segs=6;
 const ring=(r,off)=>Array.from({length:segs},(_,i)=>{
  const a=i*tau/segs,ca=cos(a)*r,sa=sin(a)*r;
  return [center[0]+t[0]*ca+b[0]*sa+n[0]*off,
          center[1]+t[1]*ca+b[1]*sa+n[1]*off,
          center[2]+t[2]*ca+b[2]*sa+n[2]*off];
 });
 const oTop=ring(rOuter,.0038),iTop=ring(rInner,.0042),oBot=ring(rOuter,.0005);
 for(let i=0;i<segs;i++){
  const j=(i+1)%segs;
  k.face([oTop[i],oTop[j],iTop[j],iTop[i]],C.brass);
  k.face([oBot[i],oBot[j],oTop[j],oTop[i]],C.bronze);
 }
}
