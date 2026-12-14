// Granary front hoist, wall windlass, aligned pulley tackle, slatted hoist
// pallet, 4-leg bridle rigging and sculpted woven grain/flour sack for the
// harvest granary (quarter-plains.js granary(f), arm = f.frame(0, -b, 0)).
// Zero new shaders, zero extra texture units; preserves exact existing
// collider arm.block(0, -2.53, 1.097, 1.169) and all building geometry.
import {
 TAU,sides,clamp,mix,smooth,
 add3,sub3,mul3,dot3,cross3,len3,unit3,addScaled,
 PAL,basis,sweepTube,torusRing,orientedBox,sheaveFillet,groovedSheave,boltHead
} from './grain-sling-kit.js';

const {PI,sin,cos,sqrt,hypot,abs,min,max,floor,exp}=Math;

// ---------------------------------------------------------------------------
// 1. Exact mechanical layout (exported for CPU geometric verification).
// ---------------------------------------------------------------------------
export function computeHoistLayout(){
 const slingY=-2.53;
 // Cathead timber beam cleared +5 cm above loft window arch stone (z=8.300).
 const beamBot=8.35,beamH=.27,beamW=.25,beamTipY=-2.80;

 // Windlass drum cleanly centred between door jamb post (x=2.557) and right
 // corner post (x=3.523), shifted forward to y=-0.50 so the spoked handwheel
 // (r=0.42) clears the cedar front wall (y=0) by 8 cm.
 const drumX=3.04,drumY=-.50,drumZ=2.63;
 const barrelR=.195,ropeR=.015,coilR=barrelR+ropeR; // 0.210 m
 const wallRopeY=drumY-coilR; // -0.710 m (exact front tangent of coiled drum)
 const drumDepart=[drumX,wallRopeY,drumZ];

 // Main overhead sheave in YZ plane (axle = +X), positioned so its front groove
 // tangent falls plumb on y = -2.615 and matches the lower travelling block.
 const mainRGroove=.220,mainROuter=.255;
 const lowRGroove=.085,lowROuter=.108;
 const fallFrontY=slingY-lowRGroove; // -2.615 m
 const fallBackY=slingY+lowRGroove;  // -2.445 m
 const mainCenter=[0,fallFrontY+mainRGroove,8.06]; // [0, -2.395, 8.06]
 const mainTop=[0,mainCenter[1],mainCenter[2]+mainRGroove]; // [0, -2.395, 8.28]
 const mainFront=[0,fallFrontY,mainCenter[2]]; // [0, -2.615, 8.06]

 // Two tangent-exact turn sheaves linking drumDepart -> mainTop:
 //  - Guide sheave on right gable wall (pure XZ plane at y = wallRopeY)
 //  - Canted lead sheave beneath cathead root turning diagonal -> -Y horizontal
 const vGuide=[drumX,wallRopeY,6.55];
 const vLead=[0,wallRopeY,mainTop[2]]; // [0, -0.710, 8.280]
 const guide=sheaveFillet(vGuide,[0,0,-1],sub3(vLead,vGuide),.105,6);
 const lead=sheaveFillet(vLead,sub3(vGuide,vLead),[0,-1,0],.085,6);

 // Lower travelling block, swivel hook, collector ring, pallet & bridle anchors.
 // Raised to z=2.26 / ring z=2.02 so all 4 bridle ropes clear the sack mouth by >=6.5 cm.
 const lowCenter=[0,slingY,2.26];
 const becket=[0,fallBackY,7.72]; // forged-iron dead-end eye under main yoke
 const ringCenter=[0,slingY,2.02];
 const ringR=.042;
 const trayBot=.525,deckTop=.648,curbTop=.676;
 const cornerX=.425,cornerDy=.435;
 const bridleTopZ=ringCenter[2]-ringR*.72; // 1.990 m
 const bridleBotZ=deckTop+.066; // 0.714 m (eye-splice seat on corner ring)
 const sackBaseZ=deckTop-.002; // 0.646 m (2 mm contact seating on deck planks)
 const sackH=.905;

 return {
  slingY,beamBot,beamH,beamW,beamTipY,
  drumX,drumY,drumZ,barrelR,ropeR,coilR,wallRopeY,drumDepart,
  mainCenter,mainRGroove,mainROuter,mainTop,mainFront,
  lowCenter,lowRGroove,lowROuter,fallFrontY,fallBackY,becket,
  vGuide,vLead,guide,lead,
  ringCenter,ringR,trayBot,deckTop,curbTop,cornerX,cornerDy,
  bridleTopZ,bridleBotZ,sackBaseZ,sackH
 };
}

// ---------------------------------------------------------------------------
// 2. Grain/flour sack analytic surface (used for smooth mesh + tight tie cord).
// ---------------------------------------------------------------------------
function hermiteCurve(pts){
 const n=pts.length,m=pts.map((_,i)=>{
  const a=pts[max(0,i-1)],b=pts[min(n-1,i+1)];
  return (b[1]-a[1])/(b[0]-a[0]||1);
 });
 return z=>{
  if(z<=pts[0][0])return pts[0][1];
  if(z>=pts[n-1][0])return pts[n-1][1];
  let i=0;while(z>pts[i+1][0])i++;
  const [z0,v0]=pts[i],[z1,v1]=pts[i+1],h=z1-z0,t=(z-z0)/h,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*v0+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*v1+(t3-t2)*h*m[i+1];
 };
}

const sackRProfile=hermiteCurve([
 [0.000,0.268],
 [0.028,0.308],
 [0.095,0.346],
 [0.200,0.362],
 [0.310,0.354],
 [0.430,0.316],
 [0.550,0.244],
 [0.640,0.168],
 [0.692,0.114],
 [0.725,0.091], // tight rope-cinched choke neck
 [0.758,0.112],
 [0.820,0.132],
 [0.885,0.140], // gathered ruffled mouth rim
 [0.905,0.126]
]);

const hash2=(a,b)=>{const s=sin(a*127.1+b*311.7)*43758.5453;return s-floor(s)};
function lumpNoise(theta,h){
 // Periodic C2 quintic value noise around circumference (period TAU).
 const u=((theta/TAU)%1+1)%1*10,v=h*9.5;
 const i=floor(u),j=floor(v),f=u-i,g=v-j;
 const w=f*f*f*(f*(f*6-15)+10),q=g*g*g*(g*(g*6-15)+10);
 const at=(x,y)=>hash2(((x%10)+10)%10,y);
 return at(i,j)*(1-w)*(1-q)+at(i+1,j)*w*(1-q)+at(i,j+1)*(1-w)*q+at(i+1,j+1)*w*q-.5;
}

// Evaluate outer surface of the hanging grain sack in sack-local coordinates
// (origin at pallet deck centre (0, -2.53, 0.646); +Z up; -Y towards yard).
export function sackSurface(theta,h,detail=2){
 const c=cos(theta),s=sin(theta);
 let r=sackRProfile(h);
 // Gentle organic oval cross-section (slightly broader across X than Y).
 const ellip=1/hypot(c/1.045,s/.965);
 r*=mix(1,ellip,smooth(.02,.14,h)*(1-smooth(.62,.74,h)));

 // Two soft sewn bottom "dog-ears" near theta = 0, PI.
 const ear=exp(-((1-abs(c))/.035)-(((h-.026)/.036)**2));
 r+=.026*ear;

 // Gravity settlement creases & organic grain lumps across the filled belly.
 const bellyMask=smooth(.04,.14,h)*(1-smooth(.52,.68,h));
 if(detail>1){
  const settle=.0048*sin(h*38+1.1*sin(2*theta+.5))*smooth(.05,.15,h)*(1-smooth(.22,.42,h));
  const lumps=.0125*lumpNoise(theta,h);
  r+=bellyMask*(lumps+settle);
 }

 // Deepening radial gather pleats from upper shoulder through choke neck & mouth.
 const pleatWave=.52*sin(7*theta+.45)+.32*sin(11*theta+1.9)+.16*sin(17*theta+3.7);
 const pleatStrength=smooth(.44,.69,h)*.095+smooth(.725,.88,h)*.105;
 const pleat=pleatWave*pleatStrength;
 r*=1+pleat;

 // Raised stitched vertical side-seam welts at theta = 0 and PI.
 const seamWelt=detail>1?exp(-((1-abs(c))/.0045))*smooth(.03,.12,h)*(1-smooth(.86,.905,h))*.0055:0;
 r+=seamWelt;

 // Gentle organic heavy-fill slouch (breaks sterile lathe symmetry).
 const slouch=sin(PI*clamp(h/.82,0,1));
 const ox=.011*slouch,oy=-.007*slouch;

 // Wavy gathered mouth rim undulation near the top lip.
 const rimWave=smooth(.77,.89,h)*(.013*sin(5*theta+.7)+.008*cos(8*theta+1.4));
 const z=h+rimWave;

 return {
  p:[ox+c*r,oy+s*r,z],
  r,pleat:pleatWave,seam:seamWelt>0.002?1:0
 };
}

// Approximate outward unit normal on the outer sack surface via finite diff.
function sackNormal(theta,h,detail=2){
 const dT=.02,dH=.008;
 const pL=sackSurface(theta-dT,h,detail).p;
 const pR=sackSurface(theta+dT,h,detail).p;
 const pD=sackSurface(theta,max(.002,h-dH),detail).p;
 const pU=sackSurface(theta,min(.902,h+dH),detail).p;
 return unit3(cross3(sub3(pR,pL),sub3(pU,pD)));
}

// ---------------------------------------------------------------------------
// 3. Sub-assembly builders
// ---------------------------------------------------------------------------
function hoistCathead(arm,L){
 const {beamBot,beamH,beamW,beamTipY}=L;
 const beamTop=beamBot+beamH,beamMidZ=beamBot+beamH*.5;
 // Heavy walnut cathead beam emerging above the loft window arch (z=8.35..8.62).
 arm.box(0,(.18+beamTipY)*.5,beamBot,beamW,.18-beamTipY,beamH,PAL.walnut);

 // Tapered weathered nose beyond main beam tip.
 if(arm.detail){
  arm.box(0,beamTipY-.045,beamBot+.025,beamW*.86,.10,beamH*.82,PAL.walnutDark);
  // Forged-iron end band around cathead tip.
  arm.box(0,beamTipY+.055,beamBot-.012,beamW+.032,.075,beamH+.024,PAL.iron);
 }

 // Upper gable tension-compression strut from king post below ridge (z=9.16)
 // down to cathead top (y=-2.18, z=8.60): clears loft window & roof ridge.
 arm.beam([0,-.04,9.16],[0,-2.18,beamTop-.02],.145,.155,PAL.oak);

 // Paired V-shaped lateral knee braces from gable collar beam (x=+-1.32, z=7.96)
 // — cleanly above shutters (7.827) and outside window arch (|x|=0.999) —
 // meeting the cathead sides at y=-1.72.
 for(const s of sides){
  arm.beam([s*1.32,-.14,7.96],[s*.11,-1.72,beamBot+.08],.125,.135,PAL.oak);
 }

 if(arm.detail>1){
  // Gable wall corbel bolster clasping the king post around the beam root.
  arm.box(0,-.11,beamBot-.04,beamW+.15,.22,beamH+.14,PAL.walnutDark);
  // Forged-iron strap bands & through-bolts at wall root and upper strut heel.
  arm.box(0,-.26,beamBot-.014,beamW+.036,.08,beamH+.028,PAL.iron);
  arm.box(0,-2.18,beamBot-.014,beamW+.036,.085,beamH+.028,PAL.iron);
  arm.box(0,-1.72,beamBot-.014,beamW+.036,.08,beamH+.028,PAL.iron);
  for(const s of sides){
   // Collar-beam oak heel blocks & iron stirrups where the V-braces land.
   arm.box(s*1.32,-.15,7.86,.20,.20,.19,PAL.walnutDark);
   arm.box(s*1.32,-.16,7.92,.22,.10,.06,PAL.iron);
   boltHead(arm,[s*(beamW*.5+.018),-2.18,beamMidZ],[s,0,0],.016,.014);
   boltHead(arm,[s*(beamW*.5+.018),-1.72,beamMidZ],[s,0,0],.016,.014);
   boltHead(arm,[s*(beamW*.5+.018),beamTipY+.055,beamMidZ],[s,0,0],.016,.014);
  }
 }
}

function buildWindlass(arm,L){
 const {drumX,drumY,drumZ,barrelR,ropeR,coilR}=L;
 const d=arm.frame(drumX,drumY,drumZ);
 // Cheek brackets seated directly on the door jamb post (x=2.557 -> local -0.483)
 // and right corner post (x=3.523 -> local +0.483).
 const cheekOff=.483;
 const postBack=-drumY; // +0.50 (wall plane y=0)

 // Twin heavy wall cheek brackets + lower timber corbels into the wall posts.
 for(const s of sides){
  const cx=s*cheekOff;
  d.box(cx,.20,-.15,.135,.64,.30,PAL.walnut);
  d.beam([cx,postBack-.09,-.46],[cx,-.03,-.13],.115,.125,PAL.oak);
  if(arm.detail>1){
   // Vertical wall cleat plate bolted to jamb/corner post + U-shaped bearing cap.
   d.box(cx,postBack-.12,-.52,.175,.12,.76,PAL.walnutDark);
   d.box(cx,0,.135,.155,.15,.045,PAL.iron);
   d.box(cx,0,-.065,.155,.18,.045,PAL.iron);
   for(const dz of [-.38,.12])boltHead(d,[cx+s*.088,postBack-.13,dz],[s,0,0],.015,.012);
   for(const dy of [-.055,.055])boltHead(d,[cx,dy,.18],[0,0,1],.013,.014);
  }
 }

 // Iron through-axle spanning from left bearing out to the right handwheel.
 const axleSegs=arm.detail>1?10:6;
 d.rod([-(cheekOff+.12),0,0],[cheekOff+.34,0,0],.054,PAL.iron,axleSegs);

 // Turned oak windlass barrel + flanged end-cheeks inside the brackets.
 const barrelHalf=.38;
 d.rod([-barrelHalf,0,0],[barrelHalf,0,0],barrelR,PAL.oak,arm.detail>1?14:8);
 for(const s of sides){
  const fx=s*(barrelHalf+.015);
  d.rod([fx-s*.022,0,0],[fx+s*.022,0,0],.265,PAL.walnut,arm.detail>1?14:8);
  if(arm.detail>1){
   // Forged iron hoop band around each barrel flange.
   d.rod([fx-s*.025,0,0],[fx+s*.025,0,0],.270,PAL.iron,14);
  }
 }

 // Coiled hemp rope wound around the barrel (continuous 3D helix at LOD2).
 if(arm.detail>1){
  const turns=10,stepsPerTurn=10,xStart=-.29,xEnd=.26;
  const pts=[];
  for(let i=0;i<=turns*stepsPerTurn;i++){
   const t=i/(turns*stepsPerTurn);
   const a=t*turns*TAU-PI*.5;
   const x=mix(xStart,xEnd,t)+.003*sin(a*2);
   const r=coilR+.002*sin(t*19);
   pts.push([x,cos(a)*r,sin(a)*r]);
  }
  sweepTube(d,pts,ropeR*1.04,PAL.rope,4,false);
  // Lead wrap from the right end of the coil smoothly to centre departure x=0, y=-coilR.
  const leadPts=[];
  for(let i=0;i<=6;i++){
   const t=i/6,a=-PI*.5-t*PI*.48;
   leadPts.push([mix(.26,0,t),cos(a)*(coilR+.002),sin(a)*(coilR+.002)]);
  }
  sweepTube(d,leadPts,ropeR,PAL.ropeLight,4,false);

  // Forged-iron ratchet wheel & gravity safety pawl on the left flange
  // (holds the loaded flour sack safely suspended without someone at the crank).
  const rx=-(barrelHalf+.055);
  d.rod([rx-.016,0,0],[rx+.016,0,0],.165,PAL.iron,12);
  for(let i=0;i<12;i++){
   const a=TAU*i/12;
   d.beam([rx,cos(a)*.15,sin(a)*.15],[rx,cos(a+.18)*.195,sin(a+.18)*.195],.028,.024,PAL.ironEdge);
  }
  // Hinged pawl pivoted on the left cheek bracket catching the top ratchet tooth.
  d.rod([-(cheekOff-.06),.11,.22],[rx-.02,.11,.22],.022,PAL.iron,6);
  d.beam([rx,.11,.22],[rx,-.01,.185],.028,.032,PAL.ironEdge);
 }else{
  // LOD1 compact coiled rope mass (eliminates LOD pop-in).
  d.rod([-.29,0,0],[.29,0,0],coilR+.006,PAL.rope,8);
 }

 // Spoked cedar handwheel (r = 0.42 m -> back at y = -0.50 + 0.42 = -0.08, 8 cm
 // clear of front cedar wall!) + iron tyre + turned oak crank handle.
 const wx=cheekOff+.24,rW=.42,rIn=.355;
 const nRim=arm.detail>1?16:8;
 for(let i=0;i<nRim;i++){
  const a=TAU*i/nRim,b=TAU*(i+1)/nRim;
  const p=(ang,rad,off)=>[wx+off,sin(ang)*rad,cos(ang)*rad];
  for(const s of sides)d.face([p(a,rW,.046*s),p(b,rW,.046*s),p(b,rIn,.046*s),p(a,rIn,.046*s)],PAL.cedar);
  d.face([p(a,rW,-.048),p(b,rW,-.048),p(b,rW,.048),p(a,rW,.048)],PAL.iron);
  if(arm.detail>1)d.face([p(a,rIn,-.045),p(b,rIn,-.045),p(b,rIn,.045),p(a,rIn,.045)],PAL.walnut);
 }
 const spokePairs=arm.detail>1?4:2;
 for(let i=0;i<spokePairs;i++){
  const a=i*PI/spokePairs,sv=sin(a)*rIn,sw=cos(a)*rIn;
  d.beam([wx,-sv,-sw],[wx,sv,sw],.044,.048,PAL.oak);
 }
 d.rod([wx-.08,0,0],[wx+.08,0,0],.105,PAL.oak,arm.detail>1?10:6);
 if(arm.detail>1){
  d.rod([wx-.09,0,0],[wx+.09,0,0],.058,PAL.brass,8);
  // Turned oak crank handle on iron spindle at 45 deg forward-upward.
  const hy=-.27,hz=.27;
  d.rod([wx,.96*hy,.96*hz],[wx+.06,hy,hz],.020,PAL.iron,6);
  d.rod([wx+.05,hy,hz],[wx+.30,hy,hz],.026,PAL.oakWarm,8,.022);
  d.rod([wx+.30,hy,hz],[wx+.32,hy,hz],.019,PAL.brass,6);
 }
}

function buildPulleysAndRope(arm,L){
 const {
  drumDepart,guide,lead,mainCenter,mainRGroove,mainROuter,mainTop,mainFront,
  lowCenter,lowRGroove,lowROuter,fallFrontY,fallBackY,becket,beamBot,beamH,beamW,
  ringCenter,ringR,ropeR
 }=L;

 // --- A. Wall Guide Sheave on right gable (x~2.94, y=-0.710, z~6.46) ---
 const gc=guide.center;
 // Cantilevered oak wall bracket & under-brace anchored into the gable wall (y=0).
 arm.box(gc[0],gc[1]*.5,gc[2]+.10,.15,-gc[1]+.24,.15,PAL.oak);
 arm.beam([gc[0],-.04,gc[2]-.58],[gc[0],gc[1]+.08,gc[2]+.10],.12,.12,PAL.oakWeath);
 if(arm.detail>1){
  // Vertical timber wall cleat & forged-iron double cheek hanger straps.
  arm.box(gc[0],-.06,gc[2]-.25,.20,.12,.82,PAL.walnutDark);
  for(const s of sides){
   const yOff=s*.042;
   arm.box(gc[0],gc[1]+yOff,gc[2]-.04,.075,.018,.28,PAL.iron);
   boltHead(arm,[gc[0],gc[1]+yOff+s*.01,gc[2]+.16],[0,s,0],.012,.010);
  }
 }
 groovedSheave(arm,gc,guide.axis,.130,.105,.064,{
  segs:arm.detail>1?12:6,spokes:0,rimMat:PAL.brass,grooveMat:PAL.brassDark
 });

 // --- B. Canted Beam Lead Sheave beneath cathead root ---
 const lc=lead.center;
 if(arm.detail>1){
  // Forged-iron saddle strap wrapping the cathead beam at y = lc[1], with
  // angled iron cheek plates descending cleanly onto the canted sheave axle.
  arm.box(0,lc[1],beamBot-.014,beamW+.036,.08,beamH+.028,PAL.iron);
  const [lu,lv,lw]=basis(lead.axis);
  const beamAnchor=[0,lc[1],beamBot+.02];
  for(const s of sides){
   const pCheek=addScaled(lc,lw,s*.036);
   const pTop=addScaled(beamAnchor,lw,s*.036);
   arm.beam(pTop,pCheek,.044,.016,PAL.iron);
  }
 }
 groovedSheave(arm,lc,lead.axis,.106,.085,.054,{
  segs:arm.detail>1?10:6,spokes:0,rimMat:PAL.brass,grooveMat:PAL.brassDark
 });

 // --- C. Main Overhead Hoist Sheave at cathead tip (YZ plane, axle = +X) ---
 // Heavy forged-iron double yoke straps wrapping over the walnut cathead beam
 // down past the sheave axle to a forged-iron bottom bridge & dead-end becket.
 const yokeW=.072,cheekX=.068;
 for(const s of sides){
  // Vertical iron cheek strap from beam top down to below the sheave rim.
  arm.box(s*cheekX,mainCenter[1],mainCenter[2]-.22,.024,yokeW,beamBot+beamH-(mainCenter[2]-.22)+.02,PAL.iron);
  // Top saddle angle across the cathead beam.
  arm.box(s*(beamW*.5+.016),mainCenter[1],beamBot-.012,.026,.09,beamH+.028,PAL.iron);
  if(arm.detail>1){
   boltHead(arm,[s*(beamW*.5+.030),mainCenter[1],beamBot+beamH*.5],[s,0,0],.017,.014);
   boltHead(arm,[s*(cheekX+.014),mainCenter[1],mainCenter[2]],[s,0,0],.024,.016,PAL.ironEdge);
  }
 }
 arm.box(0,mainCenter[1],beamBot+beamH+.006,beamW+.056,.09,.024,PAL.iron);
 arm.box(0,mainCenter[1],beamBot-.024,beamW+.056,.09,.024,PAL.iron);
 // Bottom iron spreader bar & dead-end becket eye directly at (0, fallBackY, 7.72).
 arm.box(0,mainCenter[1]-.025,mainCenter[2]-.245,cheekX*2+.024,.15,.030,PAL.iron);
 arm.beam([0,mainCenter[1]-.05,mainCenter[2]-.245],[0,fallBackY,becket[2]+.032],.034,.034,PAL.iron);
 if(arm.detail>1){
  torusRing(arm,[0,fallBackY,becket[2]],[1,0,0],.028,.009,PAL.iron,8,4);
 }

 groovedSheave(arm,mainCenter,[1,0,0],mainROuter,mainRGroove,.092,{
  segs:arm.detail>1?16:8,spokes:arm.detail>1?6:0,
  rimMat:PAL.brass,grooveMat:PAL.brassDark,axleExt:.042
 });

 // --- D. Lower Travelling Pulley Block, Swivel Hook & Collector Ring ---
 const lx=0,ly=lowCenter[1],lz=lowCenter[2];
 // Wooden oval block cheeks & forged-iron outer strap housing.
 const shellHalfX=.048;
 for(const s of sides){
  arm.box(s*shellHalfX,ly,lz-.125,.026,.22,.25,PAL.walnut);
  arm.box(s*(shellHalfX+.016),ly,lz-.145,.014,.055,.29,PAL.iron);
  if(arm.detail>1){
   boltHead(arm,[s*(shellHalfX+.024),ly,lz],[s,0,0],.018,.012,PAL.ironEdge);
   for(const dz of [-.105,.105])boltHead(arm,[s*(shellHalfX+.024),ly,lz+dz],[s,0,0],.011,.009);
  }
 }
 // Top & bottom forged-iron caps of the travelling block.
 arm.box(0,ly,lz+.132,shellHalfX*2+.048,.062,.024,PAL.iron);
 arm.box(0,ly,lz-.152,shellHalfX*2+.048,.062,.026,PAL.iron);
 groovedSheave(arm,lowCenter,[1,0,0],lowROuter,lowRGroove,.056,{
  segs:arm.detail>1?12:6,spokes:0,rimMat:PAL.brass,grooveMat:PAL.brassDark,axleExt:.036
 });

 // Swivel boss & forged-iron J-hook descending from block bottom to collector ring.
 arm.rod([0,ly,lz-.152],[0,ly,lz-.198],.019,PAL.iron,arm.detail>1?6:4);
 if(arm.detail>1){
  // Sculpted forged-iron hook curving cleanly around the top of the collector ring.
  const hookPts=[];
  const hC=[0,ly+.008,ringCenter[2]+ringR+.012],hR=.036;
  for(let i=0;i<=8;i++){
   const a=PI*.45-i*(PI*1.32/8);
   hookPts.push([0,hC[1]+cos(a)*hR,hC[2]+sin(a)*hR]);
  }
  sweepTube(arm,hookPts,.011,PAL.iron,5,false,t=>mix(.013,.0075,t));
 }else{
  arm.rod([0,ly,lz-.19],[0,ly,ringCenter[2]+ringR],.014,PAL.iron,4);
 }
 // Forged-iron master collector ring (carries all 4 bridle sling ropes).
 torusRing(arm,ringCenter,[0,1,0],ringR,.011,PAL.iron,arm.detail>1?10:6,arm.detail>1?5:4);

 // --- E. Continuous Tangent-Exact 3D Hoist Rope Run ---
 const ropeSegs=arm.detail>1?5:4;
 // 1) Vertical rise from windlass drum -> guide sheave tangent -> groove arc -> lead sheave tangent.
 const upperRun=arm.detail>1
  ?[drumDepart,...guide.arc,...lead.arc,mainTop]
  :[drumDepart,guide.T1,guide.T2,lead.T1,lead.T2,mainTop];
 sweepTube(arm,upperRun,ropeR,PAL.rope,ropeSegs,false);

 // 2) Main overhead sheave 90-deg wrap (top -> front) + plumb hauling fall down
 //    to lower travelling block + 180-deg bottom wrap + plumb standing fall up to becket.
 const tacklePts=[];
 const nMainArc=arm.detail>1?6:3;
 for(let i=0;i<=nMainArc;i++){
  const a=PI*.5+(PI*.5)*(i/nMainArc); // +Z -> -Y
  tacklePts.push([0,mainCenter[1]+cos(a)*mainRGroove,mainCenter[2]+sin(a)*mainRGroove]);
 }
 const nLowArc=arm.detail>1?8:4;
 for(let i=0;i<=nLowArc;i++){
  const a=PI+(PI)*(i/nLowArc); // -Y -> -Z -> +Y
  tacklePts.push([0,lowCenter[1]+cos(a)*lowRGroove,lowCenter[2]+sin(a)*lowRGroove]);
 }
 tacklePts.push([0,fallBackY,becket[2]-.015]);
 sweepTube(arm,tacklePts,ropeR,PAL.rope,ropeSegs,false);

 // Dead-end eye-splice & whipped seizing collar at the upper becket.
 if(arm.detail>1){
  arm.rod([0,fallBackY,becket[2]-.065],[0,fallBackY,becket[2]-.018],ropeR*1.28,PAL.whip,7);
 }
}

function buildPalletAndBridle(arm,L){
 const {
  slingY,trayBot,deckTop,curbTop,cornerX,cornerDy,
  ringCenter,ringR,bridleTopZ,bridleBotZ
 }=L;
 const p=arm.frame(0,slingY,0);

 // 1) Twin heavy oak longitudinal under-runners (z = 0.525..0.592)
 //    and transverse end battens (z = 0.562..0.606).
 for(const s of sides){
  p.box(s*.34,0,trayBot,.092,.95,.067,PAL.walnut);
  p.box(0,s*.385,trayBot+.037,.93,.086,.044,PAL.oakWeath);
 }

 // 2) Planked oak deck (z = 0.606..0.648): 5 individual weathered boards at LOD2.
 const deckH=deckTop-(trayBot+.081); // 0.042 m
 const deckBot=deckTop-deckH;
 if(arm.detail>1){
  const plankMats=[PAL.oak,PAL.oakWarm,PAL.oakWeath,PAL.oak,PAL.oakWarm];
  for(let i=-2;i<=2;i++){
   p.box(i*.185,0,deckBot,.173,.94,deckH,plankMats[i+2]);
  }
 }else{
  p.box(0,0,deckBot,.93,.94,deckH,PAL.oak);
 }

 // 3) Low retaining curb rails with corner rigging pockets (keeps sack seated).
 const curbH=curbTop-deckTop; // 0.028 m
 for(const s of sides){
  p.box(0,s*.448,deckTop,.68,.044,curbH,PAL.walnut);
  p.box(s*.443,0,deckTop,.044,.69,curbH,PAL.walnut);
 }

 // 4) Four forged-iron under-slung corner U-straps, angled eyebolt rings, and
 //    4-leg taut eye-spliced bridle sling ropes up to the collector ring.
 const ropeSegs=arm.detail>1?5:4;
 const bridleR=.0125;
 for(const sx of sides)for(const sy of sides){
  const cx=sx*cornerX,cy=sy*cornerDy;
  const pBot=[cx,cy,bridleBotZ];
  const pTop=[sx*.022,sy*.022,bridleTopZ];
  const dir=unit3(sub3(pTop,pBot));

  if(arm.detail>1){
   // Under-slung iron U-strap wrapping beneath the corner batten/runner up to the deck.
   p.box(cx,cy,trayBot+.030,.078,.078,.018,PAL.iron);
   p.box(cx+sx*.034,cy,trayBot+.030,.018,.062,deckTop-trayBot-.012,PAL.iron);
   p.box(cx,cy+sy*.034,trayBot+.030,.062,.018,deckTop-trayBot-.012,PAL.iron);
   p.box(cx,cy,deckTop-.002,.082,.082,.018,PAL.iron);
   // Forged-iron eyebolt stem & angled rigging ring aligned with bridle rope.
   p.rod([cx,cy,deckTop+.006],[cx,cy,deckTop+.044],.014,PAL.iron,6);
   const ringPos=[cx,cy,deckTop+.056];
   const ringAx=unit3(cross3(dir,[0,0,1]));
   torusRing(p,ringPos,ringAx,.026,.008,PAL.iron,8,4);
   // Eye-splice loop through the corner ring + dark whipped seizing collar.
   const spliceMid=addScaled(pBot,dir,.052);
   p.rod(addScaled(pBot,dir,.012),spliceMid,bridleR*1.28,PAL.whip,5);
   // Upper whipped eye-splice collar below the collector ring.
   const topSplice=addScaled(pTop,dir,-.056);
   p.rod(topSplice,addScaled(pTop,dir,-.012),bridleR*1.28,PAL.whip,5);
   // Short loop around collector ring bar.
   p.rod(addScaled(pTop,dir,-.015),[sx*.028,sy*.028,ringCenter[2]],bridleR*.95,PAL.ropeDark,4);
   // Main taut bridle leg between lower and upper whippings.
   sweepTube(p,[addScaled(pBot,dir,.048),addScaled(pTop,dir,-.052)],bridleR,PAL.rope,ropeSegs,false);
  }else{
   p.box(cx,cy,deckTop-.002,.082,.082,.024,PAL.iron);
   sweepTube(p,[[cx,cy,deckTop+.024],pTop],bridleR,PAL.rope,ropeSegs,false);
  }
 }
}

function buildGrainSack(arm,L){
 const {slingY,sackBaseZ,sackH}=L;
 const s=arm.frame(0,slingY,sackBaseZ);
 const hi=arm.detail>1;
 const nAng=hi?32:14;

 // Height stations along the outer surface (0 -> sackH), then rolled lip &
 // recessed inner mouth throat so the top is solid and shaded from any angle.
 const outerHs=hi
  ?[0,.012,.032,.062,.105,.155,.21,.27,.325,.342,.398,.418,.48,.54,.60,.65,.69,.715,.728,.745,.775,.815,.855,.888,.904]
  :[0,.035,.12,.24,.36,.48,.60,.69,.725,.78,.86,.902];
 // Inner throat profile [height, scaleFactorOfRimRadius]
 const throatSteps=hi
  ?[[.895,.78],[.855,.58],[.785,.40],[.735,.22]]
  :[[.885,.62],[.75,.25]];

 const pts=[],uvs=[],tones=[],tris=[];
 const pushVert=(pt,uv,rgb)=>{
  pts.push(pt);uvs.push(uv);
  tones.push(clamp(Math.round(rgb[0]),0,255),clamp(Math.round(rgb[1]),0,255),clamp(Math.round(rgb[2]),0,255));
  return pts.length-1;
 };

 // Restrained unbleached hemp / flax burlap base RGB (linear lum ~0.41 -> zero blow-out).
 const baseRGB=[186,163,126];
 const stripeRGB=[124,54,46]; // woven madder-rust mill band
 const lineRGB=[108,85,58];   // dark selvedge edging thread
 const jadeRGB=[46,96,98];    // woven front mill lozenge accent
 const ochreRGB=[166,124,66]; // warm woven lozenge border

 function pigmentAt(theta,h,pleat,seam,inner=0){
  // Start with raw burlap flax + subtle flour-dust bloom on mid-upper belly.
  const dust=hi?smooth(.18,.34,h)*(1-smooth(.50,.66,h))*.055:0;
  let R=mix(baseRGB[0],206,dust);
  let G=mix(baseRGB[1],186,dust);
  let B=mix(baseRGB[2],150,dust);

  // Woven horizontal madder mill stripe (h = 0.342..0.402) with narrow selvedge borders.
  if(inner===0){
   const inBand=smooth(.332,.344,h)*(1-smooth(.398,.412,h));
   const selLo=exp(-(((h-.330)/.009)**2));
   const selHi=exp(-(((h-.414)/.009)**2));
   const sel=clamp(selLo+selHi,0,1);
   R=mix(R,stripeRGB[0],inBand);G=mix(G,stripeRGB[1],inBand);B=mix(B,stripeRGB[2],inBand);
   R=mix(R,lineRGB[0],sel*.72);G=mix(G,lineRGB[1],sel*.72);B=mix(B,lineRGB[2],sel*.72);

   // Tasteful woven mill lozenge emblem on the front face (theta = -PI/2 -> -Y).
   if(hi){
    let dTh=theta+PI*.5;
    while(dTh>PI)dTh-=TAU;while(dTh<-PI)dTh+=TAU;
    const d=abs(dTh)/.24+abs(h-.372)/.056;
    if(d<1.28){
     const outer=1-smooth(.92,1.22,d);
     const core=1-smooth(.58,.86,d);
     R=mix(R,ochreRGB[0],outer*.88);G=mix(G,ochreRGB[1],outer*.88);B=mix(B,ochreRGB[2],outer*.88);
     R=mix(R,jadeRGB[0],core*.92);G=mix(G,jadeRGB[1],core*.92);B=mix(B,jadeRGB[2],core*.92);
    }
   }
  }

  // Natural textile shading baked gently into vertex tones (no harsh black pits):
  //  - Bottom plank contact occlusion
  const botAO=mix(.76,1,smooth(0,.085,h));
  //  - Choke-neck gather occlusion under/around the hemp tie cord
  const neckShadow=1-.22*exp(-(((h-.725)/.045)**2));
  //  - Pleat valley darkening / crest lift
  const pleatAO=1+clamp(pleat,-1,1)*(.09*smooth(.45,.72,h)+.10*smooth(.72,.89,h));
  //  - Subtle vertical seam-welt darkening
  const seamAO=1-.08*seam;
  //  - Deep shaded mouth throat interior
  const throatAO=mix(1,.44,inner);

  const shade=botAO*neckShadow*pleatAO*seamAO*throatAO;
  return [R*shade,G*shade,B*shade];
 }

 // Bottom centre vertex (closed base resting on deck at z = 0).
 const botCenter=pushVert([0,0,0],[0,0],[baseRGB[0]*.72,baseRGB[1]*.72,baseRGB[2]*.72]);

 // Build circumferential rings (duplicated seam column nAng+1 so U wraps cleanly).
 const ringStarts=[];
 const cols=nAng+1;
 for(let r=0;r<outerHs.length;r++){
  const h=outerHs[r];
  ringStarts.push(pts.length);
  for(let c=0;c<=nAng;c++){
   const theta=TAU*(c%nAng)/nAng;
   const surf=sackSurface(theta,h,arm.detail);
   const uTex=(c/nAng)*2.05; // metric arc circumference (~2.05 m), strictly < 512!
   const vTex=h;             // metric height (0..0.91 m), strictly < 512!
   pushVert(surf.p,[uTex,vTex],pigmentAt(theta,h,surf.pleat,surf.seam,0));
  }
 }

 // Rolled lip & recessed inner throat rings.
 const rimH=outerHs[outerHs.length-1];
 for(let t=0;t<throatSteps.length;t++){
  const [th,scale]=throatSteps[t];
  const innerDepth=(t+1)/throatSteps.length;
  ringStarts.push(pts.length);
  for(let c=0;c<=nAng;c++){
   const theta=TAU*(c%nAng)/nAng;
   const rim=sackSurface(theta,rimH,arm.detail);
   const ox=.011*sin(PI*clamp(th/.82,0,1)),oy=-.007*sin(PI*clamp(th/.82,0,1));
   const dx=rim.p[0]-ox,dy=rim.p[1]-oy;
   const pt=[ox+dx*scale,oy+dy*scale,th+(rim.p[2]-rimH)*(1-innerDepth*.8)];
   const uTex=(c/nAng)*2.05;
   const vTex=rimH+.04+innerDepth*.16; // stays < 1.2 m (<< 512!)
   pushVert(pt,[uTex,vTex],pigmentAt(theta,th,rim.pleat,0,innerDepth));
  }
 }

 // Inner throat bottom cap centre.
 const topCenter=pushVert([.004,-.003,.72],[0,1.25],[baseRGB[0]*.36,baseRGB[1]*.36,baseRGB[2]*.36]);

 // Bottom fan (CCW looking from -Z -> outward normal -Z).
 const firstRing=ringStarts[0];
 for(let c=0;c<nAng;c++){
  tris.push(botCenter,firstRing+c+1,firstRing+c);
 }
 // Quads connecting all outer + inner throat rings (strictly outward CCW winding).
 for(let r=0;r<ringStarts.length-1;r++){
  const r0=ringStarts[r],r1=ringStarts[r+1];
  for(let c=0;c<nAng;c++){
   const a=r0+c,b=r0+c+1,d=r1+c+1,e=r1+c;
   tris.push(a,b,d,a,d,e);
  }
 }
 // Inner throat floor fan (outward normal +Z).
 const lastRing=ringStarts[ringStarts.length-1];
 for(let c=0;c<nAng;c++){
  tris.push(topCenter,lastRing+c,lastRing+c+1);
 }

 // Emit smooth woven flax sack via k.indexed (2D metric UVs -> scanFace 144,
 // rough=0.864, coat=0, zero porcelain pot=true classification).
 s.indexed(pts,PAL.flax,uvs,tris,tones);

 // --- Close-up Choke Tie Cord, Miller's Knot, Draped Tails & Hanging Seal ---
 const cordR=hi?.0085:.010;
 const neckH=.725;
 const wraps=hi?3:1;
 const wrapPts=[];
 const stepsPerWrap=hi?16:8;
 for(let i=0;i<=wraps*stepsPerWrap;i++){
  const t=i/(wraps*stepsPerWrap);
  const theta=-PI*.5+t*wraps*TAU;
  const h=neckH-.016+t*.032+.002*sin(theta*3);
  const surf=sackSurface(theta,h,arm.detail);
  const nrm=sackNormal(theta,h,arm.detail);
  // Seat cord snugly into the pinched cloth groove (~2 mm bite into pleat crests).
  wrapPts.push(addScaled(surf.p,nrm,cordR*.76));
 }
 sweepTube(s,wrapPts,cordR,PAL.ropeDark,hi?5:4,false);

 if(hi){
  // Front miller's cinch knot at theta = -PI/2 (-Y face toward yard/camera).
  const knotSurf=sackSurface(-PI*.5,neckH,2);
  const knotNrm=sackNormal(-PI*.5,neckH,2);
  const knotPos=addScaled(knotSurf.p,knotNrm,cordR*1.55);
  // Two crossed knot lobes + central binder wrap.
  for(const sg of sides){
   const p0=add3(knotPos,[sg*-.018,-.004,-.010]);
   const p1=add3(knotPos,[sg*.018,-.008,.010]);
   s.rod(p0,p1,.0105,PAL.rope,5,.0095);
  }
  torusRing(s,addScaled(knotPos,knotNrm,.002),[0,0,1],.014,.0075,PAL.ropeDark,6,4);

  // Two gravity-draped rope tails curving over the upper sack shoulder,
  // mathematically hugging sackSurface + (cordR + 2.5 mm) so zero clipping & zero floating!
  const tailSpecs=[
   {dir:1,lenH:.255,dTheta:.42,sway:.05},
   {dir:-1,lenH:.195,dTheta:-.34,sway:-.04}
  ];
  for(const ts of tailSpecs){
   const tPts=[add3(knotPos,[ts.dir*.008,-.002,-.005])];
   const steps=9;
   for(let i=1;i<=steps;i++){
    const f=i/steps;
    const h=neckH-.012-f*ts.lenH;
    const th=-PI*.5+ts.dTheta*powEase(f)+ts.sway*sin(f*PI);
    const surf=sackSurface(th,h,2);
    const nrm=sackNormal(th,h,2);
    // Natural gravity drape hugs the convex shoulder, relaxing gently near tip.
    const lift=cordR+.003+.004*f*f;
    tPts.push(addScaled(surf.p,nrm,lift));
   }
   sweepTube(s,tPts,cordR*.90,PAL.rope,4,false,f=>mix(cordR*.95,cordR*.74,f));
   // Dark whipped seizing collar near each tail tip.
   const tipA=tPts[tPts.length-2],tipB=tPts[tPts.length-1];
   s.rod(tipA,tipB,cordR*.92,PAL.whip,4,cordR*.76);
  }

  // Small hanging miller's stamped brass-and-enamel seal dangling on a fine twine
  // loop off the left side of the knot, resting cleanly outside the shoulder cloth.
  const sealTh=-PI*.5-.15,sealH=neckH-.135;
  const sealSurf=sackSurface(sealTh,sealH,2);
  const sealNrm=sackNormal(sealTh,sealH,2);
  const sealPos=addScaled(sealSurf.p,sealNrm,.013);
  const midSurf=sackSurface(-PI*.5-.08,neckH-.065,2);
  const midNrm=sackNormal(-PI*.5-.08,neckH-.065,2);
  const midPt=addScaled(midSurf.p,midNrm,.011);
  sweepTube(s,[add3(knotPos,[-.006,-.003,-.004]),midPt,add3(sealPos,[0,0,.026])],.0038,PAL.whip,4,false);
  // Stamped octagonal brass seal disc oriented tangent to the sack shoulder.
  const [su,sv,sw]=basis(sealNrm,[0,0,1]);
  const disc=(r,off,m,n=8)=>{
   const c0=addScaled(sealPos,sw,off),ring=[];
   for(let i=0;i<n;i++){
    const a=TAU*i/n;
    ring.push([c0[0]+su[0]*cos(a)*r+sv[0]*sin(a)*r,c0[1]+su[1]*cos(a)*r+sv[1]*sin(a)*r,c0[2]+su[2]*cos(a)*r+sv[2]*sin(a)*r]);
   }
   return ring;
  };
  const backR=disc(.032,-.005,PAL.brassDark,8),frontR=disc(.032,.005,PAL.brass,8);
  s.face([...backR].reverse(),PAL.brassDark);
  s.face(frontR,PAL.brass);
  for(let i=0;i<8;i++){const j=(i+1)%8;s.face([backR[i],backR[j],frontR[j],frontR[i]],PAL.brassDark)}
  s.face(disc(.020,.0075,PAL.jade,8),PAL.jade);
 }
}

function powEase(t){return t*(.45+.55*t)}

// ---------------------------------------------------------------------------
// 4. Main entry point called from quarter-plains.js granary(f)
// ---------------------------------------------------------------------------
export function granarySling(arm){
 const L=computeHoistLayout();
 // Preserve exact original hanging-load collider (unchanged across all LODs).
 arm.block(0,L.slingY,1.097,1.169);

 // Cathead beam & window-clearing gable truss at all LODs (0, 1, 2).
 hoistCathead(arm,L);
 if(!arm.detail)return;

 // Windlass, tangent-exact pulley tackle, slatted pallet, bridle & woven sack.
 buildWindlass(arm,L);
 buildPulleysAndRope(arm,L);
 buildPalletAndBridle(arm,L);
 buildGrainSack(arm,L);
}
