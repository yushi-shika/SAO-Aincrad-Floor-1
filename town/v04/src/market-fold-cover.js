// Draped heavy-linen counter cover, woven selvedge border, turned hem return,
// felled seams with running stitches, transverse hemp cinch cords, and corner
// post lashings with reef knots and dangling tails.
import {colors as C,line} from './watermarks-kit.js';
import {
 sides,tau,hash,clamp,smooth,mix,unit3,cross3,sub3,addScaled,
 linenBase,linenTurn,selvedgeDye,pinThread,seamRidge,stitchDark,patchCloth,
 emitPatch,gridNormals,emitStitchRun,postWrap,tieKnot,brassEyelet
} from './market-fold-kit.js';

const {sin,cos,exp,pow,hypot,abs,max,min,PI}=Math;

// Smooth maximum: always >= max(a, b), producing natural tented linen saddles.
function smax(a,b,k){
 const h=max(k-abs(a-b),0)/k;
 return max(a,b)+h*h*k*.25;
}

// Broad flat-shoulder dome for a covered vessel or jar cluster.
function mound(r,rFlat,rFall,height){
 if(r<=rFlat)return height*(1-.04*(r/max(.01,rFlat))**2);
 const t=(r-rFlat)/rFall;
 return height*.96*exp(-t*t*1.65);
}

// Build the stall-specific parametric cloth evaluator for stall (w, d, n).
export function makeCoverField(w,d,n){
 const halfW=w*.5;
 const postX=halfW-.212;
 const endY=d*.5-.081;
 const yDish=-d*.314;
 const vRail=-d*.31-.427;
 // Countertop physical boundaries (surveyed from villages.bin + market-loft-goods.js).
 const yFrontLip=vRail-.168;       // clears front embroidered panel bar & pins by >= +2.2 cm
 const yFrontCorner=-(endY-.178);  // smoothly tucks behind front posts (even after overhang) by >= +3.0 cm
 const yBackLip=-.676;             // clears rear counter face (-0.708 / -0.692) cleanly
 const yMid=(yFrontLip+yBackLip)*.5;
 const yHalf=(yBackLip-yFrontLip)*.5;
 const zSlab=.936;                 // +2.2 cm cushion over z=0.914 tabletop

 const ph1=hash(n,11,1)*tau;
 const ph2=hash(n,17,2)*tau;
 const ph3=hash(n,23,3)*tau;
 const asym=(hash(n,29,4)-.5)*.028;

 // Two main transverse cinch cords sit cleanly in the open valleys between dish ±1 and ±2.
 const cordXs=[-w*.2505,w*.2505];
 // Add a 3rd slightly off-center tie on half the stalls (in the valley between j=0 and j=±1).
 if((n&1)===0)cordXs.push((n&2?1:-1)*w*.0835);

 // Height of the draped sheet over the counter top (strictly clears every baked dish/jar).
 function topZ(x,y){
  let z=zSlab;
  for(let j=-2;j<=2;j++){
   const dx=x-j*w*.167,dy=y-yDish;
   const rDish=hypot(dx,dy*1.04);
   // Clears villages.bin dish (1.091, r=0.33) and marketTray (1.096, r=0.342) by >= +3.5 cm.
   z=smax(z,zSlab+mound(rDish,.26,.34,.224),.038);
   if((n+j+2)%4===0){
    // Jar cluster (z=1.270, r=0.255): rounded soft peak reaching z ~ 1.348 m.
    const rJar=hypot(dx,dy*1.02);
    z=smax(z,zSlab+mound(rJar,.19,.44,.414),.055);
   }
  }
  // Gentle tabletop relaxation toward bare ends (|x| > w*0.41) & subtle hand-laid ripples.
  const endRelax=smooth(w*.37,halfW,abs(x));
  z-=.008*endRelax;
  const ripple=.0055*sin(x*3.4+y*2.6+ph1)+.0032*cos(x*6.1-y*4.3+ph2);
  // Subtle pinch groove directly beneath each transverse hemp cinch cord (outside tall jar domes).
  let cinch=0;
  for(const cx of cordXs){
   const dCord=abs(x-cx);
   if(dCord<.13){
    const g=exp(-(dCord*dCord)/(.042*.042));
    cinch+=.013*g;
   }
  }
  // Never dip below safety floor on the tabletop.
  return max(zSlab-.003,z+ripple-cinch*(1-.35*endRelax));
 }

 // Front y-profile tapers smoothly inward near |x| > postX - 0.16 so the sheet tucks
 // gracefully behind the front timber posts without intersecting them or the panels.
 function frontEdgeY(x){
  const nearPost=smooth(postX-.24,postX-.02,abs(x));
  return mix(yFrontLip,yFrontCorner,nearPost);
 }

 // Evaluate 3D position on the continuous draped counter cloth for (u, v) in [-1, 1]^2.
 // |u| <= uEdge and |v| <= vEdge is the tabletop; outside are the 4 overhanging gravity skirts.
 const uEdge=.82,vEdge=.64;
 const frontDrop=.255+.016*(hash(n,31,5)-.5); // hangs to z ~ 0.64..0.68 m
 const backDrop=.375+.022*(hash(n,37,6)-.5);  // hangs to z ~ 0.52..0.56 m
 const sideDrop=.295+.018*(hash(n,41,7)-.5);  // end flaps hang to z ~ 0.60..0.64 m

 function sample(u,v){
  const au=abs(u),av=abs(v);
  const su=au>uEdge?(au-uEdge)/(1-uEdge):0; // 0..1 on left/right end drapes
  const sv=av>vEdge?(av-vEdge)/(1-vEdge):0; // 0..1 on front/rear drapes
  const sgnU=u<0?-1:1,sgnV=v<0?-1:1;

  // Base tabletop (x0, y0) clamped to table rim.
  const uTab=clamp(u/uEdge,-1,1);
  const vTab=clamp(v/vEdge,-1,1);
  const x0=uTab*halfW;
  const yf=frontEdgeY(x0);
  const y0=mix(yf,yBackLip,(vTab+1)*.5);
  const z0=topZ(x0,y0);

  // Radial corner wrap: smoothly curves around all 4 table corners with strictly positive
  // Jacobian (zero corner self-fold, authentic rounded linen drape + corner miter pleat).
  const r=hypot(su,sv);
  const roll=t=>sin(min(1,t*2.4)*PI*.5);

  let x=x0,y=y0,zDrop=0;
  if(r>1e-6){
   const nx=sgnU*(su/r),ny=sgnV*(sv/r);
   const cornerFactor=(su*sv)/(r*r); // 0 on straight edges, 0.5 at 45-deg corner diagonal
   const rClamped=min(1.28,r);

   // Gravity fluted pleats along front/rear & side skirts, plus soft diagonal corner fold.
   const pleatV=
    .014*sin(x0*5.8+ph1+(sgnV<0?0:1.7))+
    .0085*sin(x0*11.3+ph2+sgnV*.9)+
    .0045*cos(x0*18.5+ph3);
   let cordPull=0;
   for(const cx of cordXs){
    const dCord=abs(x0-cx);
    if(dCord<.16)cordPull+=.010*exp(-(dCord*dCord)/(.055*.055));
   }
   const pleatU=
    .011*sin((y0-yMid)*11.5+ph2+sgnU*1.1)+
    .0055*cos((y0-yMid)*21.0+ph3);

   const wV=sv*sv/(r*r),wU=su*su/(r*r);
   const flute=(wV*(pleatV-cordPull)+wU*pleatU)*(1-.45*cornerFactor)+.014*cornerFactor*sin(rClamped*PI);
   const radOut=.038*roll(rClamped)+.022*rClamped+flute*pow(min(1,r),1.3);
   x=x0+nx*radOut;
   y=y0+ny*radOut;

   // Weighted hem drop: catenary scallop along sides + natural deeper hanging corner ear.
   const scallopV=.018*sin(x0*3.1+ph1)+.010*cos(x0*7.4+ph2)+asym*uTab;
   const scallopU=.013*sin((y0-yMid)*5.2+ph3);
   const dropV=(sgnV<0?frontDrop:backDrop)+scallopV;
   const dropU=sideDrop+scallopU;
   const localDrop=wV*dropV+wU*dropU+.052*cornerFactor;
   const ease=rClamped<.22?rClamped*rClamped/.22:rClamped;
   zDrop=localDrop*ease;
  }

  return [x,y,z0-zDrop];
 }

 // Analytical/finite-difference surface normal pointing outward (+Z on top, -Y front, +Y rear, ±X ends).
 function normalAt(u,v){
  const e=.004;
  const u0=max(-1,u-e),u1=min(1,u+e);
  const v0=max(-1,v-e),v1=min(1,v+e);
  const du=sub3(sample(u1,v),sample(u0,v));
  const dv=sub3(sample(u,v1),sample(u,v0));
  return unit3(cross3(du,dv));
 }

 return {sample,normalAt,uEdge,vEdge,cordXs,halfW,postX,endY,yFrontLip,yBackLip,yMid};
}

// Build a row-set of {p, n} on the cloth for explicit arrays of u and v coordinates.
function sampleGrid(field,us,vs){
 return vs.map(v=>us.map(u=>({p:field.sample(u,v),n:field.normalAt(u,v)})));
}

// Emit a turned-under hem return strip along an open boundary curve (adds real linen thickness
// and warm underside shadow when viewed from street eye level or oblique angles).
function emitTurnedHem(k,edgeSamples,inwardSign,mat,reverseWinding){
 const p0=[],p1=[],p2=[];
 for(const {p,n} of edgeSamples){
  p0.push(p);
  p1.push([p[0]-n[0]*.009,p[1]-n[1]*.009,p[2]-.006]);
  p2.push([p[0]-n[0]*.016,p[1]-n[1]*.016,p[2]+.022]);
 }
 emitPatch(k,gridNormals([p0,p1,p2],reverseWinding),mat,reverseWinding);
}

// Emit a raised longitudinal felled seam (接ぎ合わせの伏せ縫い) running across the counter cloth
// at fixed uSeam (real woven linen widths stitched together).
function emitFelledSeam(k,field,uSeam,vs,threadMat){
 const ridgeL=[],ridgeM=[],ridgeR=[],stitchPts=[];
 for(const v of vs){
  const p=field.sample(uSeam,v),n=field.normalAt(uSeam,v);
  const p2=field.sample(uSeam+.006,v);
  const tx=unit3(sub3(p2,p));
  const pA=addScaled(addScaled(p,tx,-.010),n,.0012);
  const pB=addScaled(addScaled(p,tx,.001),n,.0042);
  const pC=addScaled(addScaled(p,tx,.011),n,.0012);
  ridgeL.push({p:pA,n});
  ridgeM.push({p:pB,n});
  ridgeR.push({p:pC,n});
  stitchPts.push({p:addScaled(p,tx,.006),n});
 }
 emitPatch(k,[ridgeL,ridgeM,ridgeR],seamRidge,false);
 emitStitchRun(k,stitchPts,.048,.52,.0032,.0026,threadMat);
}

// Emit one transverse hemp cinch cord hugging the cloth surface + looping neatly beneath counter rails.
function emitCinchCord(k,field,xCord,band,n,idx){
 // Find u corresponding to xCord on the tabletop (x0 = (u / uEdge) * halfW).
 const u=clamp((xCord/field.halfW)*field.uEdge,-field.uEdge+.02,field.uEdge-.02);
 const rCord=.0088;
 const pts=[];
 const steps=18;
 // Start tucked cleanly beneath front hem, climb up front skirt, cross over draped goods,
 // descend rear skirt, tuck beneath rear hem.
 const pFrontHem=field.sample(u,-1);
 const nFrontHem=field.normalAt(u,-1);
 pts.push([pFrontHem[0],pFrontHem[1]+.045,pFrontHem[2]+.025]);
 pts.push(addScaled(pFrontHem,nFrontHem,rCord*.95));
 for(let i=0;i<=steps;i++){
  const v=-1+2*i/steps;
  const p=field.sample(u,v),nm=field.normalAt(u,v);
  pts.push(addScaled(p,nm,rCord*.92));
 }
 const pBackHem=field.sample(u,1);
 const nBackHem=field.normalAt(u,1);
 pts.push(addScaled(pBackHem,nBackHem,rCord*.95));
 pts.push([pBackHem[0],pBackHem[1]-.045,pBackHem[2]+.025]);

 if(band===1){
  line(k,pts,rCord,idx%2?C.hemp:C.cord,4);
 }else if(band===2){
  // Small front cinch knot + short weighted cord ends just above the front woven border.
  const vKnot=-.86;
  const pK=field.sample(u,vKnot),nK=field.normalAt(u,vKnot);
  const seed=hash(n,idx+50,9);
  tieKnot(k,addScaled(pK,nK,rCord*1.05),nK,[1,0,0],rCord*.9,.11+.04*seed,seed,2);
 }
}

// Emit 4 corner reinforcement patches, corner lashings to the front timber posts & rear counter
// uprights, brass eyelets, knots and dangling rope tails.
function emitCornerTies(k,field,band,n){
 const {postX,endY,halfW}=field;
 // Front corners (v = -0.92, u = ±0.88) tie forward onto the front corner timber posts.
 for(const sx of sides){
  const uCorner=sx*.88,vCorner=-.90;
  const pC=field.sample(uCorner,vCorner),nC=field.normalAt(uCorner,vCorner);
  const seed=hash(n,sx<0?71:73,8);
  const zWrap=.71+.028*(seed-.5);
  const px=sx*postX,py=-endY;
  // Tangent point on the inner-rear corner of the front timber post.
  const pPost=[px-sx*.092,py+.088,zWrap];
  const pMid=[
   mix(pC[0],pPost[0],.5)+sx*.012,
   mix(pC[1],pPost[1],.5)-.010,
   mix(pC[2],pPost[2],.5)-.018
  ];
  if(band===1){
   // Triangular reinforced linen corner patch (当て布) tucked cleanly +2.5 mm over the corner.
   const p1=addScaled(field.sample(sx*.82,-.84),field.normalAt(sx*.82,-.84),.0028);
   const p2=addScaled(field.sample(sx*.95,-.84),field.normalAt(sx*.95,-.84),.0028);
   const p3=addScaled(field.sample(sx*.93,-.96),field.normalAt(sx*.93,-.96),.0028);
   const p4=addScaled(field.sample(sx*.82,-.95),field.normalAt(sx*.82,-.95),.0028);
   k.face([p1,p2,p3,p4],patchCloth);
   // Hemp corner tie bridging from the cloth eyelet to the front post + double helical post wrap.
   line(k,[addScaled(pC,nC,.009),pMid,pPost],.0082,C.hemp,4);
   postWrap(k,px,py,zWrap,.084,2,.0082,C.hemp,4,sx<0?0.3:PI-0.3);
   // Weighted wooden hem-toggle near the corner ear.
   const pEar=field.sample(sx*.97,-.97);
   k.ellipsoid(pEar[0],pEar[1],pEar[2]-.012,.014,.014,.022,C.oak,5,3);
  }else if(band===2){
   // Brass eyelet grommet at the corner tab.
   brassEyelet(k,addScaled(pC,nC,.0025),nC,[sx,0,0],.014,.0065);
   // Sculpted reef knot & dangling loose ends on the outer-front cheek of the front post.
   const knotPos=[px-sx*.045,py+.094,zWrap-.004];
   tieKnot(k,knotPos,[-sx*.4,.91,0],[sx*.91,.4,0],.0082,.15+.05*seed,seed,2);
  }
 }

 // Rear corners (v = +0.91, u = ±0.88) lash neatly back to the rear counter corner frame.
 for(const sx of sides){
  const uCorner=sx*.88,vCorner=.90;
  const pC=field.sample(uCorner,vCorner),nC=field.normalAt(uCorner,vCorner);
  const seed=hash(n,sx<0?81:83,8);
  const pAnchor=[sx*(halfW-.12),-.735,.64];
  if(band===1){
   line(k,[addScaled(pC,nC,.008),pAnchor],.0076,C.cord,4);
   // Small tucked loop knot at rear corner.
   k.ellipsoid(pC[0]+nC[0]*.011,pC[1]+nC[1]*.011,pC[2],.013,.013,.011,C.hemp,5,3);
  }else if(band===2){
   brassEyelet(k,addScaled(pC,nC,.0025),nC,[sx,0,0],.013,.006);
   tieKnot(k,addScaled(pC,nC,.010),nC,[sx,0,0],.0074,.11+.03*seed,seed,2);
  }
 }
}

export function counterCover(k,band,w,d,dye,n,trade){
 const field=makeCoverField(w,d,n);
 const baseMat=linenBase[n%linenBase.length];
 const turnMat=linenTurn[n%linenTurn.length];
 const stripeMat=selvedgeDye[dye%selvedgeDye.length];

 // Non-uniform u-samples: dense over rounded counter shoulders & folded ends, smooth across top.
 const us=[
  -1,-.96,-.91,-.85,-.82,-.77,-.70,-.62,-.53,-.44,-.35,-.26,-.17,-.08,0,
  .08,.17,.26,.35,.44,.53,.62,.70,.77,.82,.85,.91,.96,1
 ];

 // Exact v-row bands for woven selvedge stripe + flanking pinstripes (zero Z-fighting!).
 // v in [-1, -0.64] is front skirt; [-0.64, +0.64] is tabletop; [+0.64, +1] is rear skirt.
 const vFrontHem=[-1,-.955,-.915];
 const vFrontPinLo=[-.915,-.898];
 const vFrontStripe=[-.898,-.832];
 const vFrontPinHi=[-.832,-.815];
 const vBody=[-.815,-.75,-.69,-.64,-.55,-.40,-.22,0,.22,.40,.55,.64,.69,.75,.815];
 const vBackPinLo=[.815,.832];
 const vBackStripe=[.832,.898];
 const vBackPinHi=[.898,.915];
 const vBackHem=[.915,.955,1];

 if(band===0){
  // Emit each color band with identical shared boundary positions & smooth normals.
  emitPatch(k,sampleGrid(field,us,vFrontHem),baseMat,false);
  emitPatch(k,sampleGrid(field,us,vFrontPinLo),pinThread,false);
  emitPatch(k,sampleGrid(field,us,vFrontStripe),stripeMat,false);
  emitPatch(k,sampleGrid(field,us,vFrontPinHi),pinThread,false);
  emitPatch(k,sampleGrid(field,us,vBody),baseMat,false);
  emitPatch(k,sampleGrid(field,us,vBackPinLo),pinThread,false);
  emitPatch(k,sampleGrid(field,us,vBackStripe),stripeMat,false);
  emitPatch(k,sampleGrid(field,us,vBackPinHi),pinThread,false);
  emitPatch(k,sampleGrid(field,us,vBackHem),baseMat,false);

  // Turned-under thick hem returns around all 4 perimeter edges (zero paper-thin edges!).
  const frontEdge=us.map(u=>({p:field.sample(u,-1),n:field.normalAt(u,-1)}));
  const backEdge=us.map(u=>({p:field.sample(u,1),n:field.normalAt(u,1)}));
  emitTurnedHem(k,frontEdge,1,turnMat,true);
  emitTurnedHem(k,backEdge,-1,turnMat,false);

  const vsAll=[-1,-.915,-.832,-.73,-.64,-.42,-.16,.16,.42,.64,.73,.832,.915,1];
  const leftEdge=vsAll.map(v=>({p:field.sample(-1,v),n:field.normalAt(-1,v)}));
  const rightEdge=vsAll.map(v=>({p:field.sample(1,v),n:field.normalAt(1,v)}));
  emitTurnedHem(k,leftEdge,1,turnMat,false);
  emitTurnedHem(k,rightEdge,-1,turnMat,true);
  return;
 }

 if(band===1){
  field.cordXs.forEach((cx,idx)=>emitCinchCord(k,field,cx,1,n,idx));
  emitCornerTies(k,field,1,n);
  return;
 }

 // band === 2 (close-up < 25 m): Guild Hall craft details — felled seams, running stitches,
 // brass eyelets, reef knots, and dangling loose cord ends.
 const vsSeam=[-1,-.92,-.82,-.70,-.64,-.48,-.28,-.08,.12,.32,.50,.64,.72,.84,.93,1];
 // Two authentic loom-width felled seams (each cloth is stitched from 3 woven widths).
 emitFelledSeam(k,field,-.28,vsSeam,stitchDark);
 emitFelledSeam(k,field,.28,vsSeam,stitchDark);

 // Running stitches marching along the undulating front hem & both side hems.
 const frontStitchSamples=us.map(u=>({p:field.sample(u,-.952),n:field.normalAt(u,-.952)}));
 emitStitchRun(k,frontStitchSamples,.054,.50,.0026,.0025,stitchDark);

 const sideVs=[-.95,-.84,-.72,-.54,-.30,0,.30,.54,.72,.84,.95];
 for(const sx of sides){
  const sPts=sideVs.map(v=>({p:field.sample(sx*.965,v),n:field.normalAt(sx*.965,v)}));
  emitStitchRun(k,sPts,.056,.50,.0026,.0025,stitchDark);
 }

 field.cordXs.forEach((cx,idx)=>emitCinchCord(k,field,cx,2,n,idx));
 emitCornerTies(k,field,2,n);
}
