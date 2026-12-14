// Hanging artisan braided ring loaves (couronne / Zopfkranz) for town market stalls.
// Recovers the exact pine goods rail centerline (z=2.325, r=0.031) from hangingStock's
// depth offset v = railY + 0.035*sin(j*1.895), hangs each loaf plumb under gravity with
// a real through-the-hole hemp twine cradle, throat lashing knot, and snug pine rail hitch.
import {colors as C} from './watermarks-kit.js';
import {
 hash,unit,makeLoafTransform,measureTopNeck,
 emitBraidedRing
} from './market-loaf-braid.js';

const {sin,cos,PI,abs,min,max,hypot,round}=Math;
const tau=PI*2;
// Leave the counter centre clear and keep all three loaves in reach of the opposite lamp.
export const loafRailOffset=.899;

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// Smooth indexed swept cord with authored outward radial normals (shared vertices,
// compact Uint16-friendly footprint, smooth shading under profileNormal).
function smoothCord(k,pts,r,mat,n=5,closed=false){
 const m=pts.length;
 if(m<2)return;
 const P=[],rawN=[],tris=[];
 let u=null;
 for(let i=0;i<m;i++){
  const a=pts[i];
  const prev=i>0?pts[i-1]:(closed?pts[m-1]:a);
  const next=i+1<m?pts[i+1]:(closed?pts[0]:a);
  // Equal weights keep the section centred on the bisector when a
  // long taut drop meets the short bend under the knot.
  const left=unit(sub(a,prev)),right=unit(sub(next,a));
  const t=!closed&&i===0?right:!closed&&i===m-1?left:unit(left.map((v,j)=>v+right[j]));
  if(!u)u=abs(t[2])<.88?[0,0,1]:[1,0,0];
  const v=unit(cross(t,u));
  u=unit(cross(v,t));
  for(let j=0;j<n;j++){
   const ang=j*tau/n,co=cos(ang),si=sin(ang);
   const dir=[co*u[0]+si*v[0],co*u[1]+si*v[1],co*u[2]+si*v[2]];
   P.push([a[0]+dir[0]*r,a[1]+dir[1]*r,a[2]+dir[2]*r]);
   rawN.push(dir);
  }
 }
 const spans=closed?m:m-1;
 for(let i=0;i<spans;i++){
  const b0=i*n,b1=((i+1)%m)*n;
  for(let j=0;j<n;j++){
   const b=(j+1)%n;
   tris.push(b0+j,b0+b,b1+b,b0+j,b1+b,b1+j);
  }
 }
 const N=rawN;
 if(k.indexed)k.indexed(P,mat,N,new Uint16Array(tris));
 else for(let i=0;i<tris.length;i+=3){
  const a=tris[i],b=tris[i+1],c=tris[i+2];
  k.face([P[a],P[b],P[c]],mat,[N[a],N[b],N[c]]);
 }
}

// Tight helical hemp twine lashing wrap around a vertical throat or rail hitch.
function twineWrap(k,cx,cy,z0,turns,pitch,rLoop,rCord,mat,segs=7){
 const pts=[];
 const total=round(turns*segs);
 for(let i=0;i<=total;i++){
  const f=i/total,a=i*tau/segs;
  pts.push([cx+rLoop*cos(a),cy+rLoop*sin(a),z0+f*turns*pitch]);
 }
 smoothCord(k,pts,rCord,mat,5,false);
}

// Deterministic specification for one hanging braided ring loaf (exported for CPU audits).
export function planLoafRing(x,y,z,j){
 // Recover exact pine rail centerline (z = 2.325, r = 0.031) from hangingStock's
 // depth offset v = railY + 0.035*sin(j*1.895).
 const railY=y-.035*sin(j*1.895);
 const railZ=2.325,railR=.031;

 // Stable per-loaf seed derived from stall slot (x side, z cadence, and j index).
 const stallSide=x>=0?1:-1;
 const zBucket=round(z*1000);
 const seed=Math.imul(j+1,131)+Math.imul(stallSide+3,97)+zBucket;

 // Hang plumb under gravity with subtle organic front/back breathing off the rail.
 const cy=railY+.20*(y-railY);
 const cx=x+.006*(hash(seed,j,3)-.5);
 const cz=z+.142;

 // Natural handmade variation across the 3 loaves on a rail:
 // distinct plait cadence (3 or 4 full 3-strand cycles = 9 or 12 bold braids),
 // strictly curvature-safe strand proportions (zero inner pinch), subtle ovality & yaw.
 const cycles=j===1?4:3;
 const sizeScale=.96+.08*hash(seed,j,7);
 const rx=(.110+.005*hash(seed,j,11))*sizeScale;
 const rz=(.119+.006*hash(seed,j,13))*sizeScale;
 const ampR=(cycles>=4?.0172:.0195)*sizeScale;
 const ampY=(cycles>=4?.0082:.0112)*sizeScale;
 const strandR=(cycles>=4?.0182:.0198)*sizeScale;
 const strandY=(cycles>=4?.0152:.0164)*sizeScale;
 const soleY=.0210*sizeScale;

 // Natural hanging yaw: gentle turns so the 3 loaves catch raking sunlight at varied angles
 // without turning edge-on to the market lane (max +-12.5 deg).
 const yawBias=j===0?-.18:j===1?.06:.19;
 const yaw=yawBias+.06*(hash(seed,j,17)-.5);
 const roll=.032*(hash(seed,j,19)-.5);
 const pitch=.026*(hash(seed,j,23)-.5);
 const phase0=hash(seed,j,29)*tau;

 // Rotate the 3 roast palettes deterministically per stall/slot so every rail has
 // a warm golden country loaf, a rich chestnut hearth roast, and a honey-floured loaf.
 const paletteIdx=(j+(stallSide>0?0:1)+(zBucket&1))%3;

 const spec={
  cx,cy,cz,railX:x,railY,railZ,railR,
  rx,rz,cycles,phase0,ampR,ampY,strandR,strandY,soleY,
  yaw,roll,pitch,seed,paletteIdx,slot:j
 };
 const neck=measureTopNeck(spec);
 const {toWorld}=makeLoafTransform(spec);

 // Key rigging anchor points in stall space.
 const throatLocal=[0,0,neck.zOuter+.010];
 const throatWorld=toWorld(throatLocal);
 const hitchZ=railZ-railR-.012;
 const hitchWorld=[x,railY,hitchZ];
 const innerSeatLocal=[0,.5*(neck.yFront+neck.yBack),neck.zInner-.0026];
 const innerSeatWorld=toWorld(innerSeatLocal);

 return {
  spec,neck,throatLocal,throatWorld,hitchZ,hitchWorld,innerSeatLocal,innerSeatWorld
 };
}

export function marketLoafRing(k,l,x,y,z,j){
 const plan=planLoafRing(x,y,z,j);
 const {spec,neck,throatLocal,throatWorld,hitchZ,hitchWorld,innerSeatLocal}=plan;
 const {railX,railY,railZ,railR,seed}=spec;
 const {toWorld}=makeLoafTransform(spec);

 if(l===0){
  // 1. Sculpted 3-strand interwoven braided ring loaf with smooth analytical normals.
  emitBraidedRing(k,spec);

  // 2. Primary hemp twine suspension loop: wraps snugly over & around the pine rail
  //    (z=2.325, r=0.031) and descends tautly to the throat knot above the bread crown.
  const loopR=railR+.0032;
  const midZ=.5*(throatWorld[2]+hitchZ);
  const midX=.5*(throatWorld[0]+railX);
  const midY=.5*(throatWorld[1]+railY);
  const railLoop=[
   throatWorld,
   [midX-.0022,midY-.0032,midZ],
   [railX-.0022,railY-.006,hitchZ-.005],
   [railX-.0018,railY-loopR,railZ-.004],
   [railX-.0008,railY-loopR*.72,railZ+loopR*.72],
   [railX,railY,railZ+loopR],
   [railX+.0008,railY+loopR*.72,railZ+loopR*.72],
   [railX+.0018,railY+loopR,railZ-.004],
   [railX+.0022,railY+.006,hitchZ-.005],
   [midX+.0022,midY+.0032,midZ],
   throatWorld
  ];
  smoothCord(k,railLoop,.0034,C.hemp,5,false);

  // 3. Through-the-hole cradle core (visible from far/mid so the ring never appears
  //    to float below the knot even at LOD0).
  const zMid=.5*(neck.zInner+neck.zOuter);
  const frontCore=[
   throatWorld,
   toWorld([0,neck.yFront*.62-.0030,neck.zOuter+.0028]),
   toWorld([0,neck.yFront-.0030,zMid]),
   toWorld([0,neck.yFront*.55-.0022,neck.zInner-.0018]),
   toWorld(innerSeatLocal),
   toWorld([0,neck.yBack*.55+.0022,neck.zInner-.0018]),
   toWorld([0,neck.yBack+.0030,zMid]),
   toWorld([0,neck.yBack*.62+.0030,neck.zOuter+.0028]),
   throatWorld
  ];
  smoothCord(k,frontCore,.0032,C.hemp,7,false);
 }else if(l===1){
  // 1. Secondary cheek-hugging hemp cradle strand (gives realistic double-wrap
  //    around the top braided arch at mid and close range).
  const zMid=.5*(neck.zInner+neck.zOuter);
  const dx=.0062;
  const twinLoop=[
   throatWorld,
   toWorld([dx,neck.yFront*.62-.0032,neck.zOuter+.0032]),
   toWorld([dx,neck.yFront-.0032,zMid]),
   toWorld([dx*.7,neck.yFront*.55-.0024,neck.zInner-.0020]),
   toWorld([0,.5*(neck.yFront+neck.yBack),neck.zInner-.0030]),
   toWorld([-dx*.7,neck.yBack*.55+.0024,neck.zInner-.0020]),
   toWorld([-dx,neck.yBack+.0032,zMid]),
   toWorld([-dx,neck.yBack*.62+.0032,neck.zOuter+.0032]),
   throatWorld
  ];
  smoothCord(k,twinLoop,.0025,C.cord,7,false);

  // 2. Tight hemp twine throat lashing immediately above the bread crown and
  //    cinched rail hitch collar directly below the pine rail.
  twineWrap(k,throatWorld[0],throatWorld[1],throatWorld[2]-.006,2.5,.0052,.0070,.0023,C.barkCord,6);
  twineWrap(k,railX,railY,railZ-railR-.018,2.0,.0054,.0074,.0023,C.cord,6);
 }else{
  // 1. Sculpted overhand throat knot lump & two gravity-draped loose twine tails.
  const knot=toWorld([.003,-.0085,throatLocal[2]+.001]);
  k.ellipsoid(knot[0],knot[1],knot[2],.0050,.0046,.0054,C.barkCord,5,4);
  for(const side of [-1,1]){
   const len=side<0?.044:.058;
   const spread=side*(.011+.005*hash(seed,side+5,41));
   const tail=[
    knot,
    [knot[0]+spread*.42,knot[1]-.005,knot[2]-len*.30],
    [knot[0]+spread*.84,knot[1]-.007,knot[2]-len*.66],
    [knot[0]+spread,knot[1]-.004,knot[2]-len]
   ];
   smoothCord(k,tail,.0019,side<0?C.cord:C.hemp,5,false);
  }

  // 2. Short loose tail drooping from the rail hitch collar under the pine rod.
  const rKnot=[railX+.004,railY-.0082,hitchZ-.002];
  const rTail=[
   rKnot,
   [rKnot[0]+.007,rKnot[1]-.003,rKnot[2]-.012],
   [rKnot[0]+.011,rKnot[1]-.002,rKnot[2]-.029]
  ];
  smoothCord(k,rTail,.0018,C.barkCord,5,false);

  // 3. Fine 2-ply twist accent spiraling gently up the taut vertical suspension cord.
  const plyPts=[];
  const plySteps=18;
  for(let i=0;i<=plySteps;i++){
   const f=i/plySteps;
   const px=throatWorld[0]+(hitchWorld[0]-throatWorld[0])*f;
   const py=throatWorld[1]+(hitchWorld[1]-throatWorld[1])*f;
   const pz=throatWorld[2]+(hitchWorld[2]-throatWorld[2])*f;
   const ang=f*2.2*tau+seed;
   plyPts.push([px+.0026*cos(ang),py+.0026*sin(ang),pz]);
  }
  smoothCord(k,plyPts,.0016,C.barkCord,5,false);
 }
}
