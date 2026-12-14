// Closed-hours drapery, upper-shelf dust curtains, hemp cinch cords, and outer
// extinguished lantern glass for the Plains Market Weighing Colonnade (`exchange`).
//
// Exact bay geometry from quarter-plains.js:657-669 (frame a = f.frame(s*1.992, 0.247, 0)):
//   walnut backboard: x in [-1.455, +1.455], y in [-0.382, +0.060], z in [0.596, 2.745]
//   counter base:     x in [-1.465, +1.465], y in [-0.925, -0.252], z in [-0.02, 0.922]
//   countertop oak:   x in [-1.505, +1.505], y in [-0.959, -0.149], z in [0.907, 1.022]
//   lower shelf:      x in [-1.485, +1.485], y in [-0.653, -0.173], z in [1.730, 1.807]
//   upper shelf:      x in [-1.485, +1.485], y in [-0.653, -0.173], z in [2.534, 2.611]
//   outer lanterns:   x = ±2.350, y = -2.732, z = 4.486, size = 1.213 (center x=0 stays LIT!)
import {
 sides,TAU,clamp,mix,smooth,smax,hash,sub3,addScaled,unit3,
 PAL,emitClothPatch,estimateGridNormals,emitTurnedHem,emitRopeCord,
 emitReefKnot,emitStitchRun,emitDarkLanternGlass
} from './plains-fold-kit.js';

const {sin,cos,exp,pow,hypot,abs,max,min,PI}=Math;

function dome(dx,dy,rx,ry,h){
 const r=hypot(dx/rx,dy/ry);
 if(r<=.60)return h*(1-.05*(r/.60)**2);
 const t=(r-.60)/.70;
 return h*.95*exp(-t*t*1.8);
}

// Countertop linen drape for one exchange bay (side = -1 west scales, +1 east produce).
function makeBayCounterField(side){
 const halfX=1.508;
 const yFrontLip=-.962;
 const yBackTuck=-.396; // +14 mm cleanly in front of walnut backboard (y = -0.382)
 const yMid=(yFrontLip+yBackTuck)*.5;
 const zBase=1.040;     // +18 mm cushion above oak countertop (z = 1.022)

 const ph1=hash(side+7,19,1)*TAU;
 const ph2=hash(side+7,31,2)*TAU;
 const cordXs=[-.78,.78];

 // Subtle functional difference: west bay covers stowed brass weight chest & folded balance box;
 // east bay covers 3 nested empty produce crates.
 const mounds=side<0?[
  {x:-.46,y:-.66,rx:.44,ry:.21,h:.112},
  {x:.38,y:-.68,rx:.52,ry:.22,h:.126}
 ]:[
  {x:-.88,y:-.66,rx:.42,ry:.22,h:.148},
  {x:0,y:-.65,rx:.44,ry:.23,h:.160},
  {x:.88,y:-.66,rx:.42,ry:.22,h:.142}
 ];

 function topZ(x,y){
  let z=zBase;
  for(const m of mounds){
   z=smax(z,zBase+dome(x-m.x,y-m.y,m.rx,m.ry,m.h),.034);
  }
  const edgeRelax=smooth(halfX*.78,halfX,abs(x));
  z-=.007*edgeRelax;
  const ripple=.0045*sin(x*3.9+y*3.2+ph1)+.0028*cos(x*6.7-y*4.8+ph2);
  let cinch=0;
  for(const cx of cordXs){
   const dCord=abs(x-cx);
   if(dCord<.11)cinch+=.011*exp(-(dCord*dCord)/(.038*.038));
  }
  // Gently curl upward at the rear where the cloth tucks snugly against the walnut backboard.
  const backTuck=smooth(yBackTuck-.06,yBackTuck,y)*.032;
  return max(zBase-.004,z+ripple-cinch*(1-.3*edgeRelax)+backTuck);
 }

 // u in [-1, 1] (sides overhang outside |u| > uEdge);
 // v in [-1, 1] (front overhangs for v < -vFront; rear terminates neatly at walnut backboard v = +1).
 const uEdge=.84,vFront=.55;
 const frontDrop=.395,sideDrop=.345;

 function sample(u,v){
  const au=abs(u);
  const su=au>uEdge?(au-uEdge)/(1-uEdge):0;
  const sv=v<-vFront?(-vFront-v)/(1-vFront):0;
  const sgnU=u<0?-1:1;

  const uTab=clamp(u/uEdge,-1,1);
  const vTab=v<-vFront?0:(v+vFront)/(1+vFront); // 0 at front lip, 1 at walnut backboard
  const x0=uTab*halfX;
  const y0=mix(yFrontLip,yBackTuck,vTab);
  const z0=topZ(x0,y0);

  const r=hypot(su,sv);
  const roll=t=>sin(min(1,t*2.4)*PI*.5);
  let x=x0,y=y0,zDrop=0;
  if(r>1e-6){
   const nx=sgnU*(su/r),ny=-(sv/r);
   const corner=(su*sv)/(r*r);
   const rC=min(1.22,r);
   const wV=(sv*sv)/(r*r),wU=(su*su)/(r*r);

   const pleatV=.011*sin(x0*6.1+ph1)+.006*sin(x0*12.3+ph2);
   let cordPull=0;
   for(const cx of cordXs){
    const dCord=abs(x0-cx);
    if(dCord<.14)cordPull+=.0085*exp(-(dCord*dCord)/(.050*.050));
   }
   const pleatU=.008*sin((y0-yMid)*12.5+ph2+sgnU);
   const flute=(wV*(pleatV-cordPull)+wU*pleatU)*(1-.45*corner)+.010*corner*sin(rC*PI);
   const radOut=.028*roll(rC)+.016*rC+flute*pow(min(1,r),1.3);
   x=x0+nx*radOut;
   y=y0+ny*radOut;

   const scallopV=.014*sin(x0*3.4+ph1)+.008*cos(x0*7.5+ph2);
   const dropV=frontDrop+scallopV;
   const dropU=sideDrop+.010*sin((y0-yMid)*5.5+ph2);
   const localDrop=wV*dropV+wU*dropU+.036*corner;
   const ease=rC<.22?rC*rC/.22:rC;
   zDrop=localDrop*ease;
  }

  const uMetric=uTab*halfX+sgnU*su*sideDrop;
  const vMetric=(y0-yMid)-sv*frontDrop;
  return {p:[x,y,z0-zDrop],uv:[uMetric,vMetric]};
 }

 function normalAt(u,v){
  const e=.005;
  const du=sub3(sample(min(1,u+e),v).p,sample(max(-1,u-e),v).p);
  const dv=sub3(sample(u,min(1,v+e)).p,sample(u,max(-1,v-e)).p);
  return unit3([
   du[1]*dv[2]-du[2]*dv[1],
   du[2]*dv[0]-du[0]*dv[2],
   du[0]*dv[1]-du[1]*dv[0]
  ]);
 }

 return {sample,normalAt,uEdge,vFront,cordXs,halfX};
}

function sampleCounterGrid(field,us,vs){
 return estimateGridNormals(vs.map(v=>us.map(u=>field.sample(u,v))),false);
}

// Pleated linen dust-curtain shielding the upper grain-sack shelf (z = 1.61..2.51).
function emitShelfCurtain(k,side,detail){
 const halfW=1.455;
 const zTop=2.508; // hung directly beneath upper cedar shelf (z = 2.534)
 const zBot=1.605; // overhangs lower cedar shelf front edge (z = 1.730..1.807) cleanly
 const yRod=-.676; // 23 mm in front of cedar shelf front edge (y = -0.653)
 const ph=hash(side+11,47,3)*TAU;

 // Slim turned oak curtain rod & end brackets (LOD 1/2)
 if(detail>0){
  k.rod([-halfW-.01,yRod,zTop+.006],[halfW+.01,yRod,zTop+.006],.015,PAL.oakCrate,detail>1?6:4);
  for(const sx of sides){
   k.box(sx*(halfW-.01),yRod+.045,zTop+.012,.024,.10,.024,PAL.ironHook);
  }
 }

 const sampleCurtain=(u,t)=>{
  // u in [-1, 1] across bay width; t in [0, 1] from top rod (0) to bottom hem (1).
  const x=u*halfW;
  const z=mix(zTop,zBot,t)+.010*sin(u*PI*3.5+ph)*t;
  // Gentle horizontal waist cinch at t = 0.48 + subtle outward belly over covered sacks + vertical pleats.
  const belly=.032*sin(PI*clamp((t-.05)/.88,0,1));
  const cinch=-.018*exp(-(((t-.48)/.11)**2));
  const pleat=(.015*sin(u*PI*7+ph)+.008*cos(u*PI*13-ph))*(.28+.72*sin(PI*t));
  const y=yRod-belly-cinch+pleat;
  return {p:[x,y,z],uv:[x,z-zBot]};
 };

 const makeGrid=(us,ts)=>estimateGridNormals(ts.map(t=>us.map(u=>sampleCurtain(u,t))),true);

 if(detail===0){
  const us=[-1,-.5,0,.5,1];
  emitClothPatch(k,makeGrid(us,[0,.82]),PAL.flaxMid,true);
  emitClothPatch(k,makeGrid(us,[.82,1]),PAL.stripeJade,true);
  return;
 }

 const us=detail>1
  ?Array.from({length:23},(_,i)=>-1+2*i/22)
  :Array.from({length:11},(_,i)=>-1+2*i/10);

 if(detail===1){
  emitClothPatch(k,makeGrid(us,[0,.25,.48,.76]),PAL.flaxMid,true);
  emitClothPatch(k,makeGrid(us,[.76,.88]),PAL.stripeJade,true);
  emitClothPatch(k,makeGrid(us,[.88,1]),PAL.flaxMid,true);
  // Horizontal waist-tie hemp cord
  const cordPts=us.map(u=>{const pt=sampleCurtain(u,.48).p;return [pt[0],pt[1]-.010,pt[2]]});
  emitRopeCord(k,cordPts,.0075,PAL.hemp,3);
  return;
 }

 // LOD 2: full pleated dust curtain with jade & gold selvedge stripes, turned hem, rings & tied waist cord.
 emitClothPatch(k,makeGrid(us,[0,.14,.28,.40,.48,.58,.70,.78]),PAL.flaxMid,true);
 emitClothPatch(k,makeGrid(us,[.78,.80]),PAL.pinThread,true);
 emitClothPatch(k,makeGrid(us,[.80,.88]),PAL.stripeJade,true);
 emitClothPatch(k,makeGrid(us,[.88,.90]),PAL.stripeGold,true);
 emitClothPatch(k,makeGrid(us,[.90,.95,1]),PAL.flaxMid,true);

 // Turned bottom hem
 const botGrid=makeGrid(us,[.95,1]);
 emitTurnedHem(k,botGrid[1],PAL.flaxTurn,false);

 // Brass curtain rings along the oak rod (9 rings)
 for(let i=0;i<9;i++){
  const u=-.94+1.88*i/8,rx=u*halfW;
  k.rod([rx-.008,yRod,zTop+.006],[rx+.008,yRod,zTop+.006],.021,PAL.brassRing,6);
 }

 // Horizontal waist-tie hemp cord + centered tie knot keeping the curtain snug against night drafts.
 const cordPts=us.map(u=>{const pt=sampleCurtain(u,.48).p;return [pt[0],pt[1]-.011,pt[2]]});
 cordPts.unshift([-halfW+.01,yRod+.04,mix(zTop,zBot,.48)]);
 cordPts.push([halfW-.01,yRod+.04,mix(zTop,zBot,.48)]);
 emitRopeCord(k,cordPts,.0078,PAL.hemp,4);
 const midPt=sampleCurtain(0,.48).p;
 emitReefKnot(k,[midPt[0],midPt[1]-.013,midPt[2]],[0,-1,0],[1,0,0],.0076,.11,side+5,2);
}

// Build one counter cover + upper-shelf dust curtain inside bay `side` (-1 west, +1 east).
function emitBayCover(k,side,detail){
 const field=makeBayCounterField(side);
 const baseMat=side<0?PAL.flaxWarm:PAL.flaxLight;

 if(detail===0){
  const us=[-1,-.84,0,.84,1];
  emitClothPatch(k,sampleCounterGrid(field,us,[-1,-.76]),PAL.stripeJade,false);
  emitClothPatch(k,sampleCounterGrid(field,us,[-.76,-.55,.2,1]),baseMat,false);
  emitShelfCurtain(k,side,0);
  return;
 }

 if(detail===1){
  const us=[-1,-.91,-.84,-.58,-.28,0,.28,.58,.84,.91,1];
  emitClothPatch(k,sampleCounterGrid(field,us,[-1,-.88]),baseMat,false);
  emitClothPatch(k,sampleCounterGrid(field,us,[-.88,-.76]),PAL.stripeJade,false);
  emitClothPatch(k,sampleCounterGrid(field,us,[-.76,-.64,-.55,-.10,.45,1]),baseMat,false);
  for(const cx of field.cordXs){
   const u=(cx/field.halfX)*field.uEdge;
   const pts=[];
   for(let i=0;i<=10;i++){
    const v=-1+2*i/10;
    pts.push(addScaled(field.sample(u,v).p,field.normalAt(u,v),.0085));
   }
   emitRopeCord(k,pts,.0082,PAL.hemp,3);
  }
  emitShelfCurtain(k,side,1);
  return;
 }

 // LOD 2: full counter drape with jade & gold selvedge stripes, turned hems, stitches & cinch cords.
 const us=[-1,-.95,-.89,-.84,-.74,-.60,-.44,-.28,-.14,0,.14,.28,.44,.60,.74,.84,.89,.95,1];
 emitClothPatch(k,sampleCounterGrid(field,us,[-1,-.95,-.90]),baseMat,false);
 emitClothPatch(k,sampleCounterGrid(field,us,[-.90,-.88]),PAL.pinThread,false);
 emitClothPatch(k,sampleCounterGrid(field,us,[-.88,-.78]),PAL.stripeJade,false);
 emitClothPatch(k,sampleCounterGrid(field,us,[-.78,-.76]),PAL.stripeGold,false);
 emitClothPatch(k,sampleCounterGrid(field,us,[-.76,-.68,-.61,-.55,-.30,0,.32,.66,1]),baseMat,false);

 // Turned hems on front and both exposed sides
 const fEdge=us.map(u=>({...field.sample(u,-1),n:field.normalAt(u,-1)}));
 emitTurnedHem(k,fEdge,PAL.flaxTurn,true);
 const vsSide=[-1,-.88,-.76,-.64,-.55,-.20,.25,.68,1];
 const lEdge=vsSide.map(v=>({...field.sample(-1,v),n:field.normalAt(-1,v)}));
 const rEdge=vsSide.map(v=>({...field.sample(1,v),n:field.normalAt(1,v)}));
 emitTurnedHem(k,lEdge,PAL.flaxTurn,false);
 emitTurnedHem(k,rEdge,PAL.flaxTurn,true);

 // Front running hem stitches
 const fStitch=us.map(u=>({p:field.sample(u,-.945).p,n:field.normalAt(u,-.945)}));
 emitStitchRun(k,fStitch,.056,.48,.0025,.0025,PAL.stitchDark);

 // Twin transverse hemp cinch cords + front knots
 field.cordXs.forEach((cx,idx)=>{
  const u=(cx/field.halfX)*field.uEdge;
  const r=.0084,pts=[];
  const pF=field.sample(u,-1).p,nF=field.normalAt(u,-1);
  pts.push([pF[0],pF[1]+.042,pF[2]+.020]);
  pts.push(addScaled(pF,nF,r*.95));
  for(let i=0;i<=14;i++){
   const v=-1+2*i/14;
   pts.push(addScaled(field.sample(u,v).p,field.normalAt(u,v),r*.92));
  }
  emitRopeCord(k,pts,r,idx%2?PAL.cord:PAL.hemp,4);
  const pK=field.sample(u,-.83).p,nK=field.normalAt(u,-.83);
  emitReefKnot(k,addScaled(pK,nK,r),nK,[1,0,0],r*.85,.09,side*10+idx,2);
 });

 emitShelfCurtain(k,side,2);
}

// Main exchange builder across LOD 0, 1, 2 (called inside exchange's siteFrame).
export function buildPlainsExchangeFold(k,detail){
 for(const s of sides){
  emitBayCover(k.frame(s*1.992,.247,0),s,detail);
 }
 // Extinguish the outer 2 colonnade lanterns (u = ±2.35); keep center lantern (u = 0) lit!
 if(detail===2){
  const step=7.05/3;
  for(const i of [0,2]){
   const x=(i-1.5)*step+step*.5;
   emitDarkLanternGlass(k,x,-2.732,4.486,1.213,2);
  }
 }
}
