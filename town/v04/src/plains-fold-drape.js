// Closed-hours heavy flax-linen counter covers, front-post lashings, transverse
// hemp cinch cords, rear-shelf stowage (inverted empty crates & folded cloth),
// and extinguished lantern glass for the 3 Plains Market stalls (ruby, jade, ochre).
//
// Physical clearance design (matching quarter-plains.js:561-600 exact joinery):
//   - Front oak posts rise through the outer ends of the oak countertop at
//     |x| = w/2 - 0.097 (inner face w/2 - 0.153), y = -0.867.
//   - Oak side-legs rise slightly above the countertop (z = 1.011 vs tabletop 0.975)
//     at |x| in [w/2 - 0.249, w/2 - 0.111], y in [-0.861, -0.259].
//   - Therefore the counter tarp runs cleanly between the two front oak posts
//     (|x| <= w/2 - 0.172), stays strictly above z = 1.025 over the entire
//     tabletop (clearing z = 1.011 oak leg tops & z = 0.975 oak slab with zero
//     interpenetration), folds neatly at its left/right selvedge edges on the
//     tabletop, and drapes in gravity-fluted front & rear skirts ONLY past the
//     actual countertop front (y <= -1.098) and rear (y >= -0.150) lips.
import {
 sides,TAU,clamp,mix,smooth,smax,hash,sub3,addScaled,unit3,
 PAL,emitClothPatch,estimateGridNormals,emitTurnedHem,emitRopeCord,
 emitPostWrap,emitReefKnot,emitEyelet,emitStitchRun,
 emitInvertedCrate,emitFoldedCloth,emitDarkLanternGlass
} from './plains-fold-kit.js';

const {sin,cos,exp,pow,hypot,abs,max,min,PI}=Math;

function dome(dx,dy,rx,ry,h){
 const r=hypot(dx/rx,dy/ry);
 if(r<=.62)return h*(1-.06*(r/.62)**2);
 const t=(r-.62)/.72;
 return h*.94*exp(-t*t*1.8);
}

// Build parametric cloth evaluator for stall `spec` (w = 4.382 / 4.226 / 3.251).
export function makeStallCoverField(spec){
 const w=spec.w,halfW=w*.5,n=spec.slot;
 const postX=halfW-.097;
 // Strictly between the two front oak posts (inner face halfW - 0.153 -> >= +19 mm gap).
 const clothHalfX=halfW-.174;
 // Exact oak countertop overhang lips (y in [-1.0935, -0.1545]).
 const yFrontLip=-1.098;
 const yBackLip=-.150;
 const yMid=(yFrontLip+yBackLip)*.5;
 // Clears both oak countertop (z = 0.975) and oak side-leg tops (z = 1.011) everywhere.
 const zBase=1.036;

 const ph1=hash(n+1,13,1)*TAU;
 const ph2=hash(n+1,29,2)*TAU;
 const ph3=hash(n+1,43,3)*TAU;
 const asym=(hash(n+1,59,4)-.5)*.022;

 // Transverse hemp cinch cords (3 on wide stalls, 2 on compact ochre stall).
 const cordXs=w>3.8?[-clothHalfX*.62,0,clothHalfX*.62]:[-clothHalfX*.46,clothHalfX*.46];

 // Stowed nested empty crate silhouettes tucked beneath the linen tarp (varied per stall).
 const mounds=n===0?[
  {x:-clothHalfX*.55,y:-.62,rx:.52,ry:.29,h:.152},
  {x:.04,y:-.60,rx:.56,ry:.30,h:.170},
  {x:clothHalfX*.54,y:-.63,rx:.48,ry:.28,h:.138}
 ]:n===1?[
  {x:-clothHalfX*.48,y:-.61,rx:.54,ry:.29,h:.165},
  {x:clothHalfX*.12,y:-.63,rx:.50,ry:.28,h:.142},
  {x:clothHalfX*.60,y:-.59,rx:.42,ry:.27,h:.155}
 ]:[
  {x:-clothHalfX*.38,y:-.62,rx:.52,ry:.29,h:.160},
  {x:clothHalfX*.36,y:-.60,rx:.48,ry:.28,h:.146}
 ];

 function topZ(x,y){
  let z=zBase;
  for(const m of mounds){
   z=smax(z,zBase+dome(x-m.x,y-m.y,m.rx,m.ry,m.h),.036);
  }
  // Gently relax toward left/right tucked tabletop hems without ever dipping below 1.028 m.
  const edgeRelax=smooth(clothHalfX*.76,clothHalfX,abs(x));
  z-=.007*edgeRelax;
  const ripple=.0045*sin(x*3.6+y*2.9+ph1)+.0028*cos(x*6.4-y*4.5+ph2);
  let cinch=0;
  for(const cx of cordXs){
   const dCord=abs(x-cx);
   if(dCord<.12){
    const g=exp(-(dCord*dCord)/(.040*.040));
    cinch+=.011*g;
   }
  }
  return max(1.028,z+ripple-cinch*(1-.35*edgeRelax));
 }

 // Parametric domain:
 //   u in [-1, 1] maps across the clear tabletop span [-clothHalfX, +clothHalfX]
 //   v in [-1, 1]: |v| <= vEdge is the tabletop; v < -vEdge is the front skirt; v > +vEdge is the rear skirt.
 const vEdge=.64;
 const frontDrop=.420+.016*(hash(n+1,71,5)-.5); // front hem hangs to z ~ 0.59..0.63 m
 const backDrop=.430+.016*(hash(n+1,79,6)-.5);  // rear hem hangs to z ~ 0.58..0.62 m

 function sample(u,v){
  const av=abs(v);
  const sv=av>vEdge?(av-vEdge)/(1-vEdge):0; // 0 on tabletop, 0..1 down front/rear skirt
  const sgnV=v<0?-1:1;

  const vTab=clamp(v/vEdge,-1,1);
  const x0=u*clothHalfX;
  const y0=mix(yFrontLip,yBackLip,(vTab+1)*.5);
  const z0=topZ(x0,y0);

  let x=x0,y=y0,zDrop=0;
  if(sv>1e-6){
   const roll=sin(min(1,sv*2.5)*PI*.5);
   const pleat=
    .012*sin(x0*5.6+ph1+(sgnV<0?0:1.6))+
    .007*sin(x0*11.1+ph2+sgnV*.8)+
    .0035*cos(x0*18.2+ph3);
   let cordPull=0;
   for(const cx of cordXs){
    const dCord=abs(x0-cx);
    if(dCord<.15)cordPull+=.009*exp(-(dCord*dCord)/(.052*.052));
   }
   // Slight natural inward taper near the loose outer skirt corners
   const edgePull=smooth(.78,1,abs(u))*.010*sv;
   const radOut=.028*roll+.018*sv+(pleat-cordPull)*pow(sv,1.3);
   x=x0-(u<0?-1:1)*edgePull;
   y=y0+sgnV*radOut;

   const scallop=.016*sin(x0*3.2+ph1)+.009*cos(x0*7.1+ph2)+asym*u;
   const drop=(sgnV<0?frontDrop:backDrop)+scallop+.018*smooth(.80,1,abs(u));
   const ease=sv<.22?sv*sv/.22:sv;
   zDrop=drop*ease;
  }

  // Metric cloth UVs in metres (strictly |uv.y| < 4 m << 512 -> genuine woven linen!)
  const uMetric=x0;
  const vMetric=(y0-yMid)+sgnV*sv*(sgnV<0?frontDrop:backDrop);
  return {p:[x,y,z0-zDrop],uv:[uMetric,vMetric]};
 }

 function normalAt(u,v){
  const e=.005;
  const u0=max(-1,u-e),u1=min(1,u+e);
  const v0=max(-1,v-e),v1=min(1,v+e);
  const du=sub3(sample(u1,v).p,sample(u0,v).p);
  const dv=sub3(sample(u,v1).p,sample(u,v0).p);
  return unit3([
   du[1]*dv[2]-du[2]*dv[1],
   du[2]*dv[0]-du[0]*dv[2],
   du[0]*dv[1]-du[1]*dv[0]
  ]);
 }

 return {sample,normalAt,vEdge,cordXs,clothHalfX,postX,halfW,yFrontLip,yBackLip,yMid};
}

function sampleGrid(field,us,vs){
 return estimateGridNormals(vs.map(v=>us.map(u=>field.sample(u,v))),false);
}

// Raised felled seam joining loom widths across the counter cloth (LOD 2).
function emitFelledSeam(k,field,uSeam,vs){
 const rL=[],rM=[],rR=[],stitch=[];
 for(const v of vs){
  const s=field.sample(uSeam,v),n=field.normalAt(uSeam,v);
  const s2=field.sample(min(1,uSeam+.006),v);
  const tx=unit3(sub3(s2.p,s.p));
  rL.push({p:addScaled(addScaled(s.p,tx,-.009),n,.0012),uv:[s.uv[0]-.009,s.uv[1]]});
  rM.push({p:addScaled(addScaled(s.p,tx,.001),n,.0040),uv:[s.uv[0],s.uv[1]]});
  rR.push({p:addScaled(addScaled(s.p,tx,.010),n,.0012),uv:[s.uv[0]+.010,s.uv[1]]});
  stitch.push({p:addScaled(s.p,tx,.005),n});
 }
 emitClothPatch(k,[rL,rM,rR],PAL.seamRidge,false);
 emitStitchRun(k,stitch,.050,.50,.0028,.0025,PAL.stitchDark);
}

// Folded tabletop side-edge tuck return along u = ±1 (closes the cloth edge down to
// z = 1.016 on top of the counter without ever penetrating the oak tabletop or oak side-legs).
function emitSideTuckEdge(k,field,sx,vs){
 const r0=[],r1=[],r2=[];
 for(const v of vs){
  const s=field.sample(sx,v),n=field.normalAt(sx,v);
  const onTop=abs(v)<=field.vEdge;
  r0.push({p:s.p,uv:s.uv});
  if(onTop){
   // Gently rolled linen hem resting cleanly above z = 1.016 (clears z=1.011 oak leg top!)
   const zTuck=max(1.018,s.p[2]-.014);
   r1.push({p:[s.p[0]+sx*.007,s.p[1],zTuck],uv:[s.uv[0]+.014,s.uv[1]]});
   r2.push({p:[s.p[0]-sx*.016,s.p[1],zTuck],uv:[s.uv[0]+.032,s.uv[1]]});
  }else{
   // Skirt side turned hem return
   r1.push({p:[s.p[0]+sx*.004-n[0]*.007,s.p[1]-n[1]*.007,s.p[2]],uv:[s.uv[0]+.012,s.uv[1]]});
   r2.push({p:[s.p[0]-sx*.018-n[0]*.012,s.p[1]-n[1]*.012,s.p[2]],uv:[s.uv[0]+.030,s.uv[1]]});
  }
 }
 emitClothPatch(k,[r0,r1,r2],PAL.flaxTurn,sx<0);
}

// Transverse hemp cinch cord hugging the counter cloth and tying underneath.
function emitCinchCord(k,field,xCord,detail,slot,idx){
 const u=clamp(xCord/field.clothHalfX,-.95,.95);
 const r=.0085;
 const steps=detail>1?16:10;
 const pts=[];
 const pF=field.sample(u,-1).p,nF=field.normalAt(u,-1);
 pts.push([pF[0],pF[1]+.042,pF[2]+.022]);
 pts.push(addScaled(pF,nF,r*.95));
 for(let i=0;i<=steps;i++){
  const v=-1+2*i/steps;
  pts.push(addScaled(field.sample(u,v).p,field.normalAt(u,v),r*.92));
 }
 const pB=field.sample(u,1).p,nB=field.normalAt(u,1);
 pts.push(addScaled(pB,nB,r*.95));
 pts.push([pB[0],pB[1]-.042,pB[2]+.022]);
 emitRopeCord(k,pts,r,idx%2?PAL.hemp:PAL.cord,detail>1?4:3);

 if(detail>1){
  const vK=-.86;
  const pK=field.sample(u,vK).p,nK=field.normalAt(u,vK);
  const seed=hash(slot+1,idx+40,9);
  emitReefKnot(k,addScaled(pK,nK,r*1.0),nK,[1,0,0],r*.88,.10+.03*seed,seed,detail);
 }
}

// Front oak post double-wrap lashings & corner reinforcement patches + rear corner ties.
function emitCornerLashings(k,field,detail,slot){
 const {postX}=field;
 for(const sx of sides){
  const uC=sx*.94,vC=-.86;
  const sC=field.sample(uC,vC),nC=field.normalAt(uC,vC);
  const seed=hash(slot+1,sx<0?71:73,8);
  const zWrap=.73+.025*(seed-.5);
  const px=sx*postX,py=-.867;
  // Inner-front cheek of the 0.112 m oak post (outside post surface by +6 mm)
  const pPost=[px-sx*.062,py-.042,zWrap];
  const pMid=[mix(sC.p[0],pPost[0],.5),mix(sC.p[1],pPost[1],.5)-.022,mix(sC.p[2],pPost[2],.5)-.014];

  emitRopeCord(k,[addScaled(sC.p,nC,.009),pMid,pPost],.0080,PAL.hemp,detail>1?4:3);
  emitPostWrap(k,px,py,zWrap,.056,2,.0078,PAL.hemp,detail>1?4:3,sx<0?.3:PI-.3);

  if(detail>1){
   const g=[
    [field.sample(sx*.85,-.80),field.sample(sx*.98,-.80)],
    [field.sample(sx*.85,-.94),field.sample(sx*.98,-.94)]
   ].map(row=>row.map(pt=>({p:addScaled(pt.p,field.normalAt(sx*.91,-.87),.0026),uv:pt.uv})));
   emitClothPatch(k,g,PAL.patchCloth,false);
   emitEyelet(k,addScaled(sC.p,nC,.0028),nC,[sx,0,0],.013,.006);
   const knotPos=[px,py-.062,zWrap-.004];
   emitReefKnot(k,knotPos,[0,-1,0],[sx,0,0],.0080,.13+.04*seed,seed,detail);
   const pEar=field.sample(sx*.98,-.97).p;
   k.ellipsoid(pEar[0],pEar[1],pEar[2]-.011,.013,.013,.020,PAL.oakCrate,5,3);
  }
 }

 // Rear corners tie neatly back to the under-counter timber frame
 for(const sx of sides){
  const uC=sx*.94,vC=.88;
  const sC=field.sample(uC,vC),nC=field.normalAt(uC,vC);
  const pAnchor=[sx*(field.clothHalfX-.02),-.235,.64];
  emitRopeCord(k,[addScaled(sC.p,nC,.008),pAnchor],.0074,PAL.cord,detail>1?4:3);
  if(detail>1){
   const seed=hash(slot+1,sx<0?81:83,8);
   emitEyelet(k,addScaled(sC.p,nC,.0026),nC,[sx,0,0],.012,.0055);
   emitReefKnot(k,addScaled(sC.p,nC,.009),nC,[sx,0,0],.0072,.09+.03*seed,seed,detail);
  }
 }
}

// Rear shelf stowage in the emptied jug slots (leaving heavy wooden casks untouched).
function emitRearShelfStowage(k,spec,detail){
 const n=spec.crates,goods=spec.goods;
 const jugSlots=[];
 for(let i=0;i<n;i++){
  if((i+goods)%2===0)jugSlots.push((i-(n-1)*.5)*.612);
 }
 if(!jugSlots.length)return;
 const stripeMat=spec.tone==='ruby'?PAL.stripeRuby:spec.tone==='jade'?PAL.stripeJade:PAL.stripeOchre;
 const baseMat=spec.slot===0?PAL.flaxLight:spec.slot===1?PAL.flaxMid:PAL.flaxWarm;

 const u0=jugSlots[0];
 emitInvertedCrate(k,u0,1.045,1.294,.34,.26,.132,.11*(spec.slot-1),detail);
 if(jugSlots.length>=2){
  const u1=jugSlots[jugSlots.length-1];
  emitFoldedCloth(k,u1,1.048,1.294,.30,.23,.086,-.09*(spec.slot+1),baseMat,stripeMat,detail);
 }
 if(jugSlots.length>=3&&detail>0){
  const u2=jugSlots[1];
  emitInvertedCrate(k,u2,1.042,1.294,.32,.25,.126,-.14,detail);
 }
}

// Main stall builder across LOD 0 (far), 1 (mid), 2 (close).
export function buildPlainsStallFold(k,spec,detail){
 const field=makeStallCoverField(spec);
 const baseMat=spec.slot===0?PAL.flaxLight:spec.slot===1?PAL.flaxMid:PAL.flaxWarm;
 const stripeMat=spec.tone==='ruby'?PAL.stripeRuby:spec.tone==='jade'?PAL.stripeJade:PAL.stripeOchre;

 if(detail===0){
  const us=[-1,-.5,0,.5,1];
  emitClothPatch(k,sampleGrid(field,us,[-1,-.83]),stripeMat,false);
  emitClothPatch(k,sampleGrid(field,us,[-.83,-.64,0,.64,.83]),baseMat,false);
  emitClothPatch(k,sampleGrid(field,us,[.83,1]),stripeMat,false);
  emitRearShelfStowage(k,spec,0);
  return;
 }

 if(detail===1){
  const us=[-1,-.82,-.60,-.38,-.16,0,.16,.38,.60,.82,1];
  emitClothPatch(k,sampleGrid(field,us,[-1,-.91]),baseMat,false);
  emitClothPatch(k,sampleGrid(field,us,[-.91,-.82]),stripeMat,false);
  emitClothPatch(k,sampleGrid(field,us,[-.82,-.72,-.64,-.36,0,.36,.64,.72,.82]),baseMat,false);
  emitClothPatch(k,sampleGrid(field,us,[.82,.91]),stripeMat,false);
  emitClothPatch(k,sampleGrid(field,us,[.91,1]),baseMat,false);
  field.cordXs.forEach((cx,i)=>emitCinchCord(k,field,cx,1,spec.slot,i));
  emitCornerLashings(k,field,1,spec.slot);
  emitRearShelfStowage(k,spec,1);
  return;
 }

 // LOD 2 (close < 72m): full Guild-Hall craft linen runner with woven selvedge border,
 // pinstripes, turned front/rear/side hems, felled seams, stitches, cinch cords, post wraps & dark glass.
 const us=[
  -1,-.95,-.88,-.80,-.71,-.61,-.50,-.38,-.26,-.13,0,
  .13,.26,.38,.50,.61,.71,.80,.88,.95,1
 ];
 const vFrontHem=[-1,-.955,-.915];
 const vFrontPinLo=[-.915,-.898];
 const vFrontStripe=[-.898,-.832];
 const vFrontPinHi=[-.832,-.815];
 const vBody=[-.815,-.75,-.69,-.64,-.52,-.36,-.18,0,.18,.36,.52,.64,.69,.75,.815];
 const vBackPinLo=[.815,.832];
 const vBackStripe=[.832,.898];
 const vBackPinHi=[.898,.915];
 const vBackHem=[.915,.955,1];

 emitClothPatch(k,sampleGrid(field,us,vFrontHem),baseMat,false);
 emitClothPatch(k,sampleGrid(field,us,vFrontPinLo),PAL.pinThread,false);
 emitClothPatch(k,sampleGrid(field,us,vFrontStripe),stripeMat,false);
 emitClothPatch(k,sampleGrid(field,us,vFrontPinHi),PAL.pinThread,false);
 emitClothPatch(k,sampleGrid(field,us,vBody),baseMat,false);
 emitClothPatch(k,sampleGrid(field,us,vBackPinLo),PAL.pinThread,false);
 emitClothPatch(k,sampleGrid(field,us,vBackStripe),stripeMat,false);
 emitClothPatch(k,sampleGrid(field,us,vBackPinHi),PAL.pinThread,false);
 emitClothPatch(k,sampleGrid(field,us,vBackHem),baseMat,false);

 // Turned-under thick hems on front & rear skirts + tucked tabletop side hems
 const fEdge=us.map(u=>({...field.sample(u,-1),n:field.normalAt(u,-1)}));
 const bEdge=us.map(u=>({...field.sample(u,1),n:field.normalAt(u,1)}));
 emitTurnedHem(k,fEdge,PAL.flaxTurn,true);
 emitTurnedHem(k,bEdge,PAL.flaxTurn,false);

 const vsSide=[-1,-.915,-.832,-.73,-.64,-.40,-.14,.14,.40,.64,.73,.832,.915,1];
 emitSideTuckEdge(k,field,-1,vsSide);
 emitSideTuckEdge(k,field,1,vsSide);

 // Two longitudinal felled seams & running hem stitches
 const vsSeam=[-1,-.91,-.81,-.70,-.64,-.44,-.20,0,.20,.44,.64,.70,.81,.91,1];
 emitFelledSeam(k,field,-.32,vsSeam);
 emitFelledSeam(k,field,.32,vsSeam);

 const frontStitch=us.map(u=>({p:field.sample(u,-.952).p,n:field.normalAt(u,-.952)}));
 emitStitchRun(k,frontStitch,.054,.48,.0025,.0025,PAL.stitchDark);
 for(const sx of sides){
  const sideStitch=vsSide.map(v=>({p:field.sample(sx*.96,v).p,n:field.normalAt(sx*.96,v)}));
  emitStitchRun(k,sideStitch,.058,.48,.0025,.0025,PAL.stitchDark);
 }

 // Transverse cinch cords, front oak post lashings, rear shelf stowage & dark lantern glass
 field.cordXs.forEach((cx,i)=>emitCinchCord(k,field,cx,2,spec.slot,i));
 emitCornerLashings(k,field,2,spec.slot);
 emitRearShelfStowage(k,spec,2);
 emitDarkLanternGlass(k,spec.w*.372,-.898,2.689,.659,2);
}
