// Lowered two-panel overlapping rear weather curtain for closed village stalls.
// Replaces the daytime rolled awning of market-loft-frames.js:99-104 when closed,
// hanging from a slim oak roller suspended beneath the rear eave beam with
// guaranteed inter-panel separation and zero hem/strap interference.
import {colors as C,line} from './watermarks-kit.js';
import {
 sides,tau,hash,clamp,smooth,mix,unit3,cross3,sub3,addScaled,
 curtainDye,curtainDeep,curtainBind,curtainHemTurn,stitchDark,pinThread,
 emitPatch,gridNormals,emitStitchRun,postWrap,tieKnot,brassEyelet
} from './market-fold-kit.js';

const {sin,cos,exp,abs,max,min,PI}=Math;

// Build parametric surface evaluator for one half-panel (side = -1 left, +1 right).
function makePanelField(w,d,n,side){
 const postX=w*.5-.212;
 const endY=d*.5-.081;
 const zRoller=2.405;
 const yRoller=endY-.120;
 const xOuter=postX-.104;
 const shift=(hash(n,101,1)-.5)*.06;
 // Overlap ~15 cm at the centre; alternate which panel laps in front (stall side -Y).
 const frontPanel=(n&1)?1:-1;
 const lapSign=side===frontPanel?-1:1;

 const x0=side<0?-xOuter:-.075+shift;
 const x1=side<0?.075+shift:xOuter;
 const zTop=zRoller-.012;
 const zBot=.24+.028*(hash(n,107,2)-.5);
 const zTie=1.12+.055*(hash(n,113,3)-.5);
 const yBase=endY-.124;

 // Shared center phases keep both panels nested cleanly across the overlap zone,
 // while panel-local phases give each free outer wing organic independent pleats.
 const phC1=hash(n,121,4)*tau;
 const phC2=hash(n,123,5)*tau;
 const ph1=hash(n,127+side*7,4)*tau;
 const ph2=hash(n,131+side*9,5)*tau;
 const wind=(hash(n,137,6)-.5)*.020;

 // u in [0, 1] across panel width (left->right), v in [0, 1] from bottom hem (0) to top header (1).
 function sample(u,v){
  const xLin=mix(x0,x1,u);
  const zLin=mix(zBot,zTop,v);

  // Waist cinch at zTie pulls the overlapping inner edge subtly inward and damps pleats locally.
  const innerT=side<0?smooth(.45,1,u):smooth(.55,0,u);
  const dzTie=(zLin-zTie)/.26,waist=exp(-dzTie*dzTie);
  const tiePinch=waist*innerT;
  const xDraw=(side<0?-.026:.026)*tiePinch;
  const x=xLin+xDraw;

  // Overlap nesting masks in stall-local x (strictly freeW === 0 and lapW === 1
  // across the entire 15 cm overlap plus margin, even after waist draw-in).
  const dxLap=abs(x-shift);
  const lapW=1-smooth(.12,.55,dxLap);
  const freeW=smooth(.14,.52,dxLap);

  // Soft vertical drapery billows: pinned flat at top roller (v=1), deepening downward,
  // slightly pinched at the waist tie, then flaring gracefully at the weighted bottom hem.
  const depth=(1-v)*(1-.48*waist)+.12*(1-v)*(1-v);
  const commonPleat=
   (.011*sin((x-shift)*5.0+phC1)+
    .005*cos((x-shift)*9.5+phC2))*depth;
  const ownPleat=
   (.024*sin(u*PI*5.2+ph1)+
    .013*sin(u*PI*9.6+ph2)+
    .006*cos(u*PI*14.5+ph1*.7))*depth*freeW;

  // Gentle evening breeze belly (identical across overlap) + guaranteed layer separation:
  // 32 mm full separation along body & hem, cinching smoothly to 22 mm at the waist tie.
  const belly=(.022+wind)*sin(v*PI)*(1-.35*waist*lapW);
  const halfSep=mix(.016,.011,waist);
  const lapOffset=lapSign*halfSep*lapW;

  // Outer vertical edge pulls slightly toward the rear post at the two post-tie heights.
  const outerT=side<0?smooth(.18,0,u):smooth(.82,1,u);
  const dP1=(zLin-.62)/.16,dP2=(zLin-1.48)/.16;
  const postPull=(exp(-dP1*dP1)+exp(-dP2*dP2))*outerT*.022;

  // Subtle hem weight wave along the bottom edge (shared in overlap, independent on outer wings).
  const hemFade=1-smooth(0,.22,v);
  const commonHem=hemFade*(.010*sin((x-shift)*4.2+phC1));
  const ownHem=hemFade*(.014*sin(u*PI*4.5+ph1)+.008*cos(u*PI*8.2+ph2))*freeW;

  const y=yBase+commonPleat+ownPleat-belly+lapOffset+postPull;
  const z=zLin+commonHem+ownHem;
  return [x,y,z];
 }

 function normalAt(u,v){
  const e=.006;
  const u0=max(0,u-e),u1=min(1,u+e);
  const v0=max(0,v-e),v1=min(1,v+e);
  const du=sub3(sample(u1,v),sample(u0,v));
  const dv=sub3(sample(u,v1),sample(u,v0));
  // du points +X, dv points +Z => cross(du, dv) points -Y (toward stall interior/avenue).
  return unit3(cross3(du,dv));
 }

 return {sample,normalAt,x0,x1,zTop,zBot,zTie,yBase,postX,endY,zRoller,yRoller,side,frontPanel,lapSign};
}

function samplePanel(field,us,vs){
 return vs.map(v=>us.map(u=>({p:field.sample(u,v),n:field.normalAt(u,v)})));
}

// Turned-under bottom hem return on each rear curtain panel.
// Turns cleanly away from the inter-panel gap (lapSign direction: -Y on front panel,
// +Y on back panel) and follows the exact panel surface at v=0..0.008 so it never
// intersects its own panel or the overlapping sibling panel.
function emitCurtainHem(k,field,us,mat){
 const outY=field.lapSign;
 const flip=outY>0;
 const p0=[],p1=[],p2=[],p3=[];
 for(const u of us){
  const q0=field.sample(u,0);
  const qUp=field.sample(u,.008);
  p0.push(q0);
  p1.push([q0[0],q0[1]+outY*.0038,q0[2]-.0038]);
  p2.push([q0[0],q0[1]+outY*.0072,q0[2]-.0005]);
  p3.push([qUp[0],qUp[1]+outY*.0075,qUp[2]]);
 }
 emitPatch(k,gridNormals([p0,p1,p2,p3],flip),mat,flip);
}

// Evaluate the front-most curtain surface Y at stall-local (x, z) for strap clearance.
function frontCurtainY(panelL,panelR,x,z){
 let yMin=Infinity;
 for(const panel of [panelL,panelR]){
  if(x<panel.x0-.02||x>panel.x1+.02)continue;
  const u=clamp((x-panel.x0)/(panel.x1-panel.x0),0,1);
  const v=clamp((z-panel.zBot)/(panel.zTop-panel.zBot),0,1);
  yMin=min(yMin,panel.sample(u,v)[1]);
 }
 return yMin;
}

export function rearCurtain(k,band,w,d,dye,n,trade){
 const postX=w*.5-.212;
 const endY=d*.5-.081;
 const zRoller=2.405;
 const yRoller=endY-.120;
 const xRoller=postX-.098;
 const xStrapBase=postX-.041;
 const strapXs=[-xStrapBase*.73,0,xStrapBase*.73];

 const mainMat=curtainDye[dye%curtainDye.length];
 const deepMat=curtainDeep[dye%curtainDeep.length];

 const panelL=makePanelField(w,d,n,-1);
 const panelR=makePanelField(w,d,n,1);

 // u bands split cleanly into left flax binding, main dyed canvas, and right flax binding.
 // Extra knots at 0.07 and 0.93 tightly resolve the 15 cm center overlap on both panels.
 const uBindL=[0,.028];
 const uMain=[.028,.07,.14,.24,.34,.44,.56,.66,.76,.86,.93,.972];
 const uBindR=[.972,1];
 const uFull=[0,.028,.07,.14,.24,.34,.44,.56,.66,.76,.86,.93,.972,1];

 // v bands split cleanly into bottom hem, woven flax border stripe, main body, and top header.
 // vAll matches the exact union of vHem..vBody so vertical binding seams have zero T-junctions.
 const vHem=[0,.035];
 const vBorder=[.035,.068];
 const vPin=[.068,.078];
 const vBody=[.078,.16,.26,.38,.48,.58,.70,.82,.92,1];
 const vAll=[0,.035,.068,.078,.16,.26,.38,.48,.58,.70,.82,.92,1];

 if(band===0){
  // Slim wooden roller rod spanning strictly between the inner faces of the rear posts,
  // suspended snugly beneath the oak rear eave beam (z=2.465..2.602) by 3 hemp slings.
  k.rod([-xRoller,yRoller,zRoller],[xRoller,yRoller,zRoller],.028,C.oak,6);
  for(const sx of strapXs){
   k.rod([sx-.022,yRoller,zRoller],[sx+.022,yRoller,zRoller],.033,C.hemp,6);
   k.rod([sx,yRoller,zRoller+.018],[sx,endY-.078,2.482],.014,C.hemp,5);
  }

  for(const panel of [panelL,panelR]){
   // Vertical flax selvedge bindings on both panel edges.
   emitPatch(k,samplePanel(panel,uBindL,vAll),curtainBind,false);
   emitPatch(k,samplePanel(panel,uBindR,vAll),curtainBind,false);
   // Horizontal woven flax border stripe + weathered darker hem band + main dyed canvas.
   emitPatch(k,samplePanel(panel,uMain,vHem),deepMat,false);
   emitPatch(k,samplePanel(panel,uMain,vBorder),curtainBind,false);
   emitPatch(k,samplePanel(panel,uMain,vPin),pinThread,false);
   emitPatch(k,samplePanel(panel,uMain,vBody),mainMat,false);
   // Turned-under bottom hem lip using exact shared uFull knots.
   emitCurtainHem(k,panel,uFull,curtainHemTurn);
  }
  return;
 }

 // Reference points for waist tie, post lashings, and unfastened header straps.
 const vTie=(panelL.zTie-panelL.zBot)/(panelL.zTop-panelL.zBot);
 const pMidL=panelL.sample(.96,vTie);
 const pMidR=panelR.sample(.04,vTie);
 const pMid=[(pMidL[0]+pMidR[0])*.5,(pMidL[1]+pMidR[1])*.5,(pMidL[2]+pMidR[2])*.5];
 const tieSeed=hash(n,149,7);

 if(band===1){
  // Center waist cinch band wrapping cleanly outside both overlapping panels.
  const cPts=[];
  for(let i=0;i<=8;i++){
   const a=i*tau/8;
   cPts.push([pMid[0]+.105*cos(a),pMid[1]+.026*sin(a),pMid[2]+.005*sin(a*2)]);
  }
  line(k,cPts,.0085,C.hemp,4,true);

  // Side post tie-loops anchoring left & right curtain edges to the rear timber posts.
  for(const panel of [panelL,panelR]){
   const sx=panel.side;
   const uEdge=sx<0?.02:.98;
   for(const zAnchor of [.62,1.48]){
    const vA=clamp((zAnchor-panel.zBot)/(panel.zTop-panel.zBot),0,1);
    const pE=panel.sample(uEdge,vA);
    const px=sx*postX,py=endY;
    const pPost=[px-sx*.088,py-.082,zAnchor];
    line(k,[pE,[mix(pE[0],pPost[0],.5),mix(pE[1],pPost[1],.5)-.01,zAnchor-.012],pPost],.0078,C.hemp,4);
    postWrap(k,px,py,zAnchor,.084,1.5,.0078,C.hemp,4,sx<0?0.4:PI-0.4);
   }
   // Sewn-in wooden hem weights kept strictly outside the center overlap zone
   // and tucked on each panel's free outer face (lapSign) so they never pierce either layer.
   const uWeights=sx<0?[.06,.88]:[.12,.94];
   for(const uW of uWeights){
    const pW=panel.sample(uW,.018);
    k.ellipsoid(pW[0],pW[1]+panel.lapSign*.012,pW[2]+.004,.012,.009,.020,C.bark,5,3);
   }
  }

  // Three unfastened flax retaining straps draped over the front of the oak roller rod
  // (at the exact same ±0.73*x0, 0 positions as the daytime rolled straps in market-loft-frames.js),
  // with explicit forward clearance from the lowered curtain face.
  for(const sx of strapXs){
   const sSeed=hash(n,Math.round((sx+3)*17),9);
   const len=.29+.07*sSeed;
   const pts=[
    [sx,yRoller-.014,zRoller+.026],
    [sx,yRoller-.038,zRoller+.002]
   ];
   for(let j=1;j<=4;j++){
    const t=j/4;
    const px=sx+.018*(sSeed-.5)*t+.008*sin(t*PI*1.4);
    const pz=zRoller-.022-len*t;
    const yCur=frontCurtainY(panelL,panelR,px,pz);
    const yNat=yRoller-.042-.012*t-.006*sin(t*PI);
    const py=Number.isFinite(yCur)?min(yNat,yCur-.020):yNat;
    pts.push([px,py,pz]);
   }
   line(k,pts,.0072,C.flax,3);
  }
  return;
 }

 // band === 2 (close-up < 25 m): waist bow & loose cord tails, rear-post tie knots,
 // brass curtain eyelets, and running stitches along bottom border & center overlap hems.
 tieKnot(k,[pMid[0],pMid[1]-.030,pMid[2]],[0,-1,0],[1,0,0],.0082,.16+.05*tieSeed,tieSeed,2);

 for(const panel of [panelL,panelR]){
  const sx=panel.side;
  const uEdge=sx<0?.02:.98;
  // Brass eyelets & post tie knots at the two rear-post anchor points.
  for(const zAnchor of [.62,1.48]){
   const vA=clamp((zAnchor-panel.zBot)/(panel.zTop-panel.zBot),0,1);
   const pE=panel.sample(uEdge,vA),nE=panel.normalAt(uEdge,vA);
   brassEyelet(k,addScaled(pE,nE,.0025),nE,[1,0,0],.012,.0055);
   const kSeed=hash(n,sx<0?161:167,Math.round(zAnchor*10));
   const px=sx*postX,py=endY;
   tieKnot(k,[px-sx*.092,py-.045,zAnchor-.006],[-sx,-.3,0],[0,-1,0],.0074,.11+.03*kSeed,kSeed,2);
  }

  // Running stitches along the bottom woven flax border seam (both panels).
  const uSt=[.03,.11,.20,.30,.40,.50,.60,.70,.80,.90,.97];
  const botSt=uSt.map(u=>({p:panel.sample(u,.036),n:panel.normalAt(u,.036)}));
  emitStitchRun(k,botSt,.056,.50,.0025,.0024,stitchDark);

  // Running stitches along the inner vertical overlap hem (front-facing panel).
  if(sx===panel.frontPanel){
   const uInner=sx<0?.968:.032;
   const vSt=[.04,.14,.26,.38,.50,.62,.74,.86,.96];
   const midSt=vSt.map(v=>({p:panel.sample(uInner,v),n:panel.normalAt(uInner,v)}));
   emitStitchRun(k,midSt,.062,.48,.0025,.0024,stitchDark);
  }
 }
}
