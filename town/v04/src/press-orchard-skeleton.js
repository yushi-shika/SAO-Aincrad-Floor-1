// Deterministic botanical skeleton for aged heirloom cider-apple trees
// (Malus domestica) in quarter-north.js (cider press yard).
// Pure math, zero k.rng() calls, shared identically across LOD 0 / 1 / 2 so
// crown silhouette, branching forks and fruit positions never pop across LODs.
import {mould,frame,STALK_SPEC} from './press-fruit-forms.js';

const {PI,sin,cos,sqrt,hypot,min,max,abs,floor}=Math;
const TAU=2*PI;

// Deterministic hash in [0, 1) without touching k.rng().
export function hash(a,b=0){
 let h=Math.imul(Math.round(a*1000)|0,374761393)^Math.imul(Math.round(b*1000)|0,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}

// Vector helpers
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const vlen=a=>hypot(a[0],a[1],a[2]);
export function unit(a,fb=[0,0,1]){
 const l=hypot(a[0],a[1],a[2]);
 return l>1e-7?[a[0]/l,a[1]/l,a[2]/l]:fb;
}
export const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// Evaluate cubic Hermite/Catmull-Rom curve through control points at t in [0, 1].
export function evalCurve(pts,t){
 const m=pts.length-1;
 if(m<=0)return pts[0].slice();
 const u=max(0,min(1,t))*m;
 const i=min(m-1,floor(u)),f=u-i;
 const p0=pts[max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[min(m,i+2)];
 const f2=f*f,f3=f2*f;
 const w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1,w2=-1.5*f3+2*f2+.5*f,w3=.5*f3-.5*f2;
 return [
  w0*p0[0]+w1*p1[0]+w2*p2[0]+w3*p3[0],
  w0*p0[1]+w1*p1[1]+w2*p2[1]+w3*p3[1],
  w0*p0[2]+w1*p1[2]+w2*p2[2]+w3*p3[2]
 ];
}

// Evaluate cubic Hermite spline from p0 (tangent m0) to p1 (tangent m1) at t in [0, 1].
function evalHermite(p0,m0,p1,m1,t){
 const t2=t*t,t3=t2*t;
 const h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;
 return [
  h00*p0[0]+h10*m0[0]+h01*p1[0]+h11*m1[0],
  h00*p0[1]+h10*m0[1]+h01*p1[1]+h11*m1[1],
  h00*p0[2]+h10*m0[2]+h01*p1[2]+h11*m1[2]
 ];
}

// Sample a branch polyline and radii at parameter t in [0, 1], returning {pos, dir, rad}.
export function sampleBranch(br,t){
 const {pts,rads}=br,m=pts.length-1;
 const u=max(0,min(1,t))*m;
 const i=min(m-1,floor(u)),f=u-i;
 const pos=lerp3(pts[i],pts[i+1],f);
 const rad=rads[i]+(rads[i+1]-rads[i])*f;
 const dir=unit(sub(pts[i+1],pts[i]),[0,0,1]);
 return {pos,dir,rad};
}

// Exact stem-tip world/local offset and exit tangent matching pressTreeApple() in press-fruit.js.
let cachedAppleHigh=null;
function appleHigh(){
 if(cachedAppleHigh===null)cachedAppleHigh=mould(8,5).high;
 return cachedAppleHigh;
}
export function pressTreeAppleStemTip(x,y,z,r,seed){
 const R=r*.66;
 const h0=hash(seed,x*13+y*7),h1=hash(seed+17,z*11);
 const bearing=h0*TAU,lean=.10+.18*h1,roll=hash(seed+31,x-y)*TAU;
 const M=frame(bearing,lean,roll);
 const ax=STALK_SPEC.lean,az=appleHigh()+STALK_SPEC.length;
 const tip=[
  x+R*(ax*M[0]+az*M[6]),
  y+R*(ax*M[1]+az*M[7]),
  z+R*(ax*M[2]+az*M[8])
 ];
 // Exact upper-segment tangent of pressTreeApple() stem: from [0.36*lean, 0, high+0.54*len] to [lean, 0, high+len].
 const tx=STALK_SPEC.lean*.64,tz=STALK_SPEC.length*.46;
 const stemTan=unit([
  tx*M[0]+tz*M[6],
  tx*M[1]+tz*M[7],
  tx*M[2]+tz*M[8]
 ],[0,0,1]);
 const axis=unit([M[6],M[7],M[8]],[0,0,1]);
 const treeMix=[0,1,2,4,5,6,7,9];
 const cult=treeMix[floor(h0*treeMix.length)%treeMix.length];
 return {tip,stemTan,axis,R,cult};
}

// Shortest distance from point q to segment a..b.
function distPtSeg(q,a,b){
 const ab=sub(b,a),aq=sub(q,a);
 const l2=dot(ab,ab);
 const t=l2>1e-10?max(0,min(1,dot(aq,ab)/l2)):0;
 return vlen(sub(q,add(a,mul(ab,t))));
}

// Enforce overhead clearance for walkers (head ~1.85 m) and Caro/Nel outside trunk collar.
function clampClearance(p,groundFn,minClear){
 const r=hypot(p[0],p[1]);
 if(r<=.60)return p;
 const gz=groundFn(p[0],p[1]);
 const floorZ=gz+minClear;
 return p[2]<floorZ?[p[0],p[1],floorZ]:p;
}

// Build complete deterministic 4-order heirloom orchard apple tree skeleton.
export function buildOrchardSkeleton(origin,size,groundFn){
 // Unique deterministic identity per tree position + size (treeA vs treeB distinct).
 const idSeed=origin[0]*13.7+origin[1]*29.3+size*71.1;
 const h=(a,b=0)=>hash(idSeed+a*17.3,b*31.1+size*11.7);

 // Crown dimensions harmonized with original occupancy (never clashing with
 // Caro's stand, Tess's path, or the companion tree 10.3 m away).
 const trunkR=.218*size;
 const crotchZ=max(1.88,1.56*size); // treeA ~2.12 m, treeB ~1.88 m
 const crownMaxR=2.66*size;         // treeA ~3.61 m, treeB ~2.97 m
 const crownMaxZ=4.62*size;         // treeA ~6.27 m, treeB ~5.16 m
 const minHeadClear=2.54;           // >= 2.54 m branch floor -> >= 2.25 m lowest leaf/apple tip

 // Gentle authentic old-tree lean & spiral bark twist (stays well inside solid 0.346*size).
 const leanAng=h(1,0)*TAU;
 const leanAmt=(.060+.042*h(1,1))*size;
 const twistSign=h(1,2)>.5?1:-1;
 const barkTwist=twistSign*(.44+.22*h(1,3));

 // ---- INTEGRATED HEALED PRUNING CALLUS SCARS (smooth flush swellings on trunk) ----
 // Evaluated directly inside the continuous trunk loft (no protruding polygon pegs).
 const scars=[];
 for(let i=0;i<3;i++){
  scars.push({
   t:.34+.21*i+.04*(h(4,i)-.5),
   ang:h(4,i+10)*TAU,
   wT:.13+.025*h(4,i+20),
   wA:.56+.12*h(4,i+30),
   amp:.042+.018*h(4,i+40)
  });
 }

 // ---- ORDER 0: Gnarled trunk with smooth basal root-collar flare & crotch swelling ----
 const trunkCtrl=[
  [0,0,-.34],
  [.008*cos(leanAng),.008*sin(leanAng),.02],
  [.042*size*cos(leanAng+.22),.042*size*sin(leanAng+.22),crotchZ*.34],
  [leanAmt*.68*cos(leanAng-.16),leanAmt*.68*sin(leanAng-.16),crotchZ*.72],
  [leanAmt*cos(leanAng),leanAmt*sin(leanAng),crotchZ]
 ];
 const trunkSteps=12;
 const trunkPts=[],trunkRads=[];
 for(let i=0;i<=trunkSteps;i++){
  const t=i/trunkSteps;
  const p=evalCurve(trunkCtrl,t);
  const flare=t<.34?1+.44*Math.pow(1-t/.34,1.85):1;
  const crotch=t>.76?1+.12*Math.pow((t-.76)/.24,1.6):1;
  const taper=1-.20*t;
  trunkPts.push(p);
  trunkRads.push(trunkR*taper*flare*crotch);
 }
 // Root azimuths shared between trunk basal fluting and buttress roots so roots grow
 // organically out of the trunk ridges rather than stabbing out of a cylinder.
 const rootCount=6;
 const rootPhase=h(3,0)*TAU;
 const rootAzimuths=[];
 for(let i=0;i<rootCount;i++){
  rootAzimuths.push(rootPhase+TAU*i/rootCount+(h(3,i+1)-.5)*.34);
 }
 const trunk={
  order:0,id:0,parentId:-1,parentT:0,
  pts:trunkPts,rads:trunkRads,
  twist:barkTwist,fluteAmp:.046,fluteFreq:4,seed:h(2,0)*100,
  rootAzimuths,scars
 };

 // ---- BUTTRESS ROOTS (6 smooth organic surface roots gripping terrain slope) ----
 const roots=[];
 for(let i=0;i<rootCount;i++){
  const a=rootAzimuths[i];
  const reach=min(.44*size,trunkR*(1.62+.34*h(3,i+11))); // strictly <= 0.60 m walker foot margin
  const curl=(h(3,i+21)-.5)*.28;
  const startT=.15+.07*h(3,i+31);
  const sStart=sampleBranch(trunk,startT);
  const pStart=sStart.pos.slice();
  const midR=reach*.54;
  const mx=pStart[0]+midR*cos(a),my=pStart[1]+midR*sin(a);
  const mgz=groundFn(mx,my);
  const pMid=[mx,my,mgz+.046+.032*h(3,i+41)];
  const ex=pStart[0]+reach*cos(a+curl),ey=pStart[1]+reach*sin(a+curl);
  const egz=groundFn(ex,ey);
  const pEnd=[ex,ey,egz-.14-.04*h(3,i+51)];
  const ctrl=[pStart,lerp3(pStart,pMid,.46),pMid,pEnd];
  const rPts=[],rRads=[];
  const steps=6;
  const r0=trunkR*(.52+.10*h(3,i+61));
  for(let s=0;s<=steps;s++){
   const t=s/steps;
   rPts.push(evalCurve(ctrl,t));
   // Broad smooth shoulder near trunk collar tapering gently underground.
   const shoulder=t<.30?1+.14*Math.pow(1-t/.30,1.6):1;
   rRads.push(r0*(1-.74*Math.pow(t,.88))*shoulder);
  }
  roots.push({
   order:0,isRoot:true,id:10+i,parentId:0,parentT:startT,
   az:a,pts:rPts,rads:rRads,twist:curl*.35,fluteAmp:.026,fluteFreq:3,seed:h(3,i+71)*100
  });
 }

 // Keep legacy empty burls array so existing inspection scripts remain compatible.
 const burls=[];

 // ---- ORDER 1: 6 Primary Scaffold Boughs (Open-Vase + offset rising leader) ----
 const isTreeA=size>1.23;
 const baseAzimuths=isTreeA
  ?[-1.42,-.58,.32,1.26,2.18,-2.38]
  :[-1.85,-.92,.06,1.04,1.98,-2.82];
 const primaries=[];
 for(let i=0;i<6;i++){
  const isLeader=i===2||i===5;
  const az=baseAzimuths[i]+(h(5,i)-.5)*.22;
  const startT=i===5?.97:.78+(i%3)*.082;
  const s0=sampleBranch(trunk,startT);
  const baseR=trunkR*(isLeader?.49:.45)*(.92+.14*h(5,i+10));
  const reach=size*(isLeader?1.44:1.74)*(.90+.16*h(5,i+20));
  const rise=size*(isLeader?1.94:1.36)*(.92+.16*h(5,i+30));
  const bend=(h(5,i+40)-.5)*.46;
  const ca=cos(az),sa=sin(az);
  const cb=cos(az+bend),sb=sin(az+bend);
  const p0=s0.pos.slice();
  const p1Raw=[p0[0]+reach*.28*ca,p0[1]+reach*.28*sa,p0[2]+rise*.46];
  const p1=hypot(p1Raw[0],p1Raw[1])>.48?[p1Raw[0],p1Raw[1],max(p1Raw[2],groundFn(p1Raw[0],p1Raw[1])+2.26)]:p1Raw;
  const p2=clampClearance([p0[0]+reach*.66*cb,p0[1]+reach*.66*sb,p0[2]+rise*.80+.12*size*sin(i*2.1)],groundFn,minHeadClear+.12);
  const p3=clampClearance([p0[0]+reach*cb,p0[1]+reach*sb,min(crownMaxZ-.65,p0[2]+rise)],groundFn,minHeadClear+.25);
  const ctrl=[p0,p1,p2,p3];
  const steps=8;
  const pts=[],rads=[];
  for(let k=0;k<=steps;k++){
   const t=k/steps;
   pts.push(evalCurve(ctrl,t));
   const collar=t<.22?1+.20*Math.pow(1-t/.22,1.8):1;
   rads.push(baseR*(1-.70*t)*collar);
  }
  primaries.push({
   order:1,id:100+i,parentId:0,parentT:startT,
   az,pts,rads,twist:twistSign*(.28+.18*h(5,i+50)),fluteAmp:.036,fluteFreq:3,seed:h(5,i+60)*100
  });
 }

 // ---- ORDER 2: 18 Secondary Limbs (3 per primary bough, wide gently-arching dome) ----
 const secondaries=[];
 let secId=200;
 for(let i=0;i<primaries.length;i++){
  const pBr=primaries[i];
  const forkSpecs=[
   {t:.34,side:-1,spread:.78,lift:.58,len:.96},
   {t:.62,side:1,spread:.74,lift:.52,len:.95},
   {t:.88,side:(i%2?1:-1),spread:.42,lift:.68,len:.84}
  ];
  for(let j=0;j<forkSpecs.length;j++){
   const fs=forkSpecs[j];
   const s=sampleBranch(pBr,fs.t);
   const seedBase=i*23+j*7;
   const parAz=Math.atan2(s.dir[1],s.dir[0]);
   const az=parAz+fs.side*(fs.spread+(h(6,seedBase)-.5)*.26);
   const len=size*fs.len*(.86+.26*h(6,seedBase+1));
   const rise=size*(fs.lift*.90+.22*h(6,seedBase+2));
   // Graceful outer arch under fruit-bearing weight (softer dome than stiff straight sticks).
   const archDrop=(j<2?.22:.11)*size*(.65+.65*h(6,seedBase+3));
   const p0=s.pos.slice();
   const ca=cos(az),sa=sin(az);
   const bend=(h(6,seedBase+4)-.5)*.38;
   const cb=cos(az+bend),sb=sin(az+bend);
   let p1=[p0[0]+len*.36*ca,p0[1]+len*.36*sa,p0[2]+rise*.62];
   let p2=[p0[0]+len*.74*cb,p0[1]+len*.74*sb,p0[2]+rise*.94];
   let p3=[p0[0]+len*cb,p0[1]+len*sb,p0[2]+rise-archDrop];
   const clampEnv=(q,clr)=>{
    const r=hypot(q[0],q[1]);
    let x=q[0],y=q[1],z=min(crownMaxZ-.22,q[2]);
    if(r>crownMaxR*.90){const k=(crownMaxR*.90)/r;x*=k;y*=k}
    return clampClearance([x,y,z],groundFn,clr);
   };
   p1=clampEnv(p1,minHeadClear+.08);
   p2=clampEnv(p2,minHeadClear+.16);
   p3=clampEnv(p3,minHeadClear+.20);
   const ctrl=[p0,p1,p2,p3];
   const steps=5;
   const r0=s.rad*(.60+.10*h(6,seedBase+5));
   const pts=[],rads=[];
   for(let k=0;k<=steps;k++){
    const t=k/steps;
    pts.push(evalCurve(ctrl,t));
    const collar=t<.24?1+.14*(1-t/.24):1;
    rads.push(max(.011,r0*(1-.68*t)*collar));
   }
   secondaries.push({
    order:2,id:secId++,parentId:pBr.id,parentT:fs.t,
    az,pts,rads,twist:.18*(h(6,seedBase+6)-.5),fluteAmp:.020,fluteFreq:2,seed:h(6,seedBase+7)*100
   });
  }
 }

 // ---- ORDER 3: Tertiary Branches (66 arching lateral & crown twigs) ----
 const tertiaries=[];
 let terId=400;
 for(let i=0;i<secondaries.length;i++){
  const sBr=secondaries[i];
  const specs=[
   {t:.32,side:-1,spread:.70,len:.65,lift:.30},
   {t:.64,side:1,spread:.66,len:.64,lift:.25},
   {t:.94,side:(i%2?-1:1),spread:.34,lift:.22,len:.58}
  ];
  for(let j=0;j<specs.length;j++){
   const sp=specs[j];
   const s=sampleBranch(sBr,sp.t);
   const sb=i*19+j*11;
   const parAz=Math.atan2(s.dir[1],s.dir[0]);
   const az=parAz+sp.side*(sp.spread+(h(7,sb)-.5)*.34);
   const len=size*sp.len*(.80+.34*h(7,sb+1));
   const lift=size*(sp.lift+.24*(h(7,sb+2)-.38));
   const p0=s.pos.slice();
   const ca=cos(az),sa=sin(az);
   const cb=cos(az+(h(7,sb+3)-.5)*.4),sb2=sin(az+(h(7,sb+3)-.5)*.4);
   const clampEnv=(q,clr)=>{
    const r=hypot(q[0],q[1]);
    let x=q[0],y=q[1],z=min(crownMaxZ-.05,q[2]);
    if(r>crownMaxR){const k=crownMaxR/r;x*=k;y*=k}
    return clampClearance([x,y,z],groundFn,clr);
   };
   const p1=clampEnv([p0[0]+len*.52*ca,p0[1]+len*.52*sa,p0[2]+lift*.78+.09*size],minHeadClear+.12);
   const p2=clampEnv([p0[0]+len*cb,p0[1]+len*sb2,p0[2]+lift-.08*size],minHeadClear+.16);
   const ctrl=[p0,p1,p2];
   const r0=max(.0095,s.rad*(.56+.10*h(7,sb+4)));
   const pts=[],rads=[];
   const steps=3;
   for(let k=0;k<=steps;k++){
    const t=k/steps;
    pts.push(evalCurve(ctrl,t));
    rads.push(max(.0048,r0*(1-.60*t)));
   }
   tertiaries.push({
    order:3,id:terId++,parentId:sBr.id,parentT:sp.t,
    az,pts,rads,twist:0,fluteAmp:0,fluteFreq:0,seed:h(7,sb+5)*100
   });
  }
 }
 for(let i=0;i<primaries.length;i++){
  const pBr=primaries[i];
  for(let j=0;j<2;j++){
   const t=.52+.32*j;
   const s=sampleBranch(pBr,t);
   const sb=900+i*13+j*5;
   const az=pBr.az+(j===0?1:-1)*(.45+.35*h(7,sb));
   const len=size*(.62+.26*h(7,sb+1));
   const lift=size*(.62+.30*h(7,sb+2));
   const p0=s.pos.slice();
   const p1=clampClearance([p0[0]+len*.48*cos(az),p0[1]+len*.48*sin(az),min(crownMaxZ-.1,p0[2]+lift*.68)],groundFn,minHeadClear+.25);
   const p2=clampClearance([p0[0]+len*cos(az+.18),p0[1]+len*sin(az+.18),min(crownMaxZ,p0[2]+lift)],groundFn,minHeadClear+.35);
   const r0=max(.014,s.rad*.44);
   const pts=[],rads=[];
   for(let k=0;k<=3;k++){
    const f=k/3;
    pts.push(evalCurve([p0,p1,p2],f));
    rads.push(max(.0065,r0*(1-.58*f)));
   }
   tertiaries.push({
    order:3,id:terId++,parentId:pBr.id,parentT:t,
    az,pts,rads,twist:0,fluteAmp:0,fluteFreq:0,seed:h(7,sb+3)*100
   });
  }
 }

 // ---- ORDER 4: Flowing Leaf-Bearing Shoots (physically attached along Order 3 & 2) ----
 // Shoots arch outward with gentle gravity cascade so leaf blades stream cohesively
 // along each spray rather than pointing chaotically like origami spikes.
 const shoots=[];
 let shId=1000;
 const addShoot=(parentBr,parentT,sideSign,lenScale,seedBase)=>{
  const s=sampleBranch(parentBr,parentT);
  const parAz=Math.atan2(s.dir[1],s.dir[0]);
  const az=parAz+sideSign*(.46+.42*h(8,seedBase));
  const len=size*(.25+.17*h(8,seedBase+1))*lenScale;
  const rOutEst=hypot(s.pos[0],s.pos[1])/crownMaxR;
  // Inner shoots rise gently; outer perimeter shoots arch softly without dipping low.
  const elev=.24+.32*h(8,seedBase+2)-.16*rOutEst-.10*(s.pos[2]>crownMaxZ*.80?1:0);
  const p0=s.pos.slice();
  const clampSh=(q,clr)=>{
   const r=hypot(q[0],q[1]);
   let x=q[0],y=q[1],z=min(crownMaxZ+.08,q[2]);
   if(r>crownMaxR*1.02){const k=(crownMaxR*1.02)/r;x*=k;y*=k}
   return clampClearance([x,y,z],groundFn,clr);
  };
  const mid=clampSh([p0[0]+len*.52*cos(az),p0[1]+len*.52*sin(az),p0[2]+len*(elev+.15)],minHeadClear+.16);
  const tip=clampSh([p0[0]+len*cos(az),p0[1]+len*sin(az),p0[2]+len*(elev-.02)],minHeadClear+.18);
  const dir=unit(sub(tip,p0),[cos(az),sin(az),.15]);
  const tipDir=unit(sub(tip,mid),dir);
  const rOut=hypot(tip[0],tip[1])/crownMaxR;
  const hOut=max(0,min(1,(tip[2]-crotchZ)/(crownMaxZ-crotchZ)));
  const exposure=min(1,.58*rOut+.52*hOut);
  shoots.push({
   id:shId++,parentId:parentBr.id,parentT,
   pts:[p0,mid,tip],rads:[min(s.rad*.62,.0052),.0034,.0020],
   dir,tipDir,az,exposure,seed:h(8,seedBase+3)*100,
   isMidKey:parentT>.45
  });
 };

 for(let i=0;i<tertiaries.length;i++){
  const tBr=tertiaries[i];
  addShoot(tBr,.28,-1,.90,i*23+1);
  addShoot(tBr,.54,1,.96,i*23+6);
  addShoot(tBr,.80,-1,.98,i*23+11);
  addShoot(tBr,1.0,(i%2?1:-1)*.28,1.05,i*23+16);
 }
 for(let i=0;i<secondaries.length;i++){
  addShoot(secondaries[i],.56,(i%2?1:-1),.90,2000+i*13);
  addShoot(secondaries[i],.82,(i%2?-1:1),.92,2300+i*13);
 }

 // ---- FRUITING SPURS & TANGENT-CONTINUOUS HANGING APPLES ----
 // Every apple hangs closely beneath a stout woody spur on Order 2/3 wood with:
 //  - 0.00 mm gap at branch->spur and spur->pedicel
 //  - stem-tangent-matched 5-point cubic Hermite pedicel embedded 3.0 mm into pressTreeApple stem tip
 //  - verified clearance from ALL non-parent branches, ground (>= 2.24 m), and neighbouring apples.
 const fruitClusters=[];
 const placedApples=[];
 const targetApples=isTreeA?28:22;
 const allWood=[trunk,...primaries,...secondaries,...tertiaries];

 const candidates=[];
 for(let i=0;i<tertiaries.length;i++){
  const br=tertiaries[i];
  for(const t of [.38,.72]){
   const s=sampleBranch(br,t);
   const rHoriz=hypot(s.pos[0],s.pos[1]);
   const gz=groundFn(s.pos[0],s.pos[1]);
   const clearZ=s.pos[2]-gz;
   if(rHoriz<.92*size||clearZ<2.52||s.pos[2]>crownMaxZ*.88)continue;
   const az=Math.atan2(s.pos[1],s.pos[0]);
   const viewScore=cos(az+.58)*.25+h(9,i*13+t*100);
   candidates.push({br,t,s,score:viewScore,seed:i*37+Math.round(t*100)});
  }
 }
 for(let i=0;i<secondaries.length;i++){
  const br=secondaries[i];
  const s=sampleBranch(br,.68);
  const gz=groundFn(s.pos[0],s.pos[1]);
  if(s.pos[2]-gz<2.52||s.pos[2]>crownMaxZ*.86)continue;
  candidates.push({br,t:.68,s,score:.20+h(9,700+i*19),seed:700+i*29});
 }
 candidates.sort((a,b)=>b.score-a.score);

 const clearsBranches=(pos,R,parentId)=>{
  for(const br of allWood){
   if(br.id===parentId)continue;
   const {pts,rads}=br;
   for(let q=0;q<pts.length-1;q++){
    const maxR=max(rads[q],rads[q+1]);
    if(distPtSeg(pos,pts[q],pts[q+1])<R+maxR+.015)return false;
   }
  }
  return true;
 };

 const canPlaceApple=(pos,R,parentId)=>{
  const gz=groundFn(pos[0],pos[1]);
  if(pos[2]-R-gz<2.24)return false;
  for(const a of placedApples){
   if(vlen(sub(pos,a.center))<max(.138,(R+a.R)*2.12))return false;
  }
  return clearsBranches(pos,R,parentId);
 };

 let appleSeq=1;
 for(const cand of candidates){
  if(placedApples.length>=targetApples)break;
  const {br,t,s,seed}=cand;
  // Short stout woody fruiting spur (短果枝: 2.2-3.6 cm) anchored inside branch spine.
  const spurAz=Math.atan2(s.pos[1],s.pos[0])+(h(10,seed)-.5)*1.25;
  const spurLen=.022+.014*h(10,seed+1);
  const spurDir=unit([.38*cos(spurAz),.38*sin(spurAz),-.92],[0,0,-1]);
  const spurStart=s.pos.slice();
  const spurEnd=add(spurStart,mul(spurDir,s.rad*.75+spurLen));
  const spurRad0=min(s.rad*.64,.0082),spurRad1=.0048;

  const wantTwin=h(10,seed+2)>.68&&placedApples.length+2<=targetApples;
  const subCount=wantTwin?2:1;
  const clusterApples=[];

  for(let k=0;k<subCount;k++){
   const subSeed=seed*7+k*41+appleSeq*13;
   const rLegacy=.084+.012*h(10,subSeed); // pressTreeApple scales by 0.66 -> R = 55..63 mm
   const R=rLegacy*.66;
   // Natural close hang beneath the spur: pedicel span 1.8-3.4 cm + apple's own 2.6 cm stem.
   const pedDrop=.019+.015*h(10,subSeed+1)+(wantTwin&&k===1?.016:0);
   const splayAng=spurAz+(k===0?-.78:.78)+(h(10,subSeed+2)-.5)*.45;
   const splayR=wantTwin?(.048+.012*h(10,subSeed+3)):(.008+.014*h(10,subSeed+3));
   // Approximate apple center so its stem tip sits pedDrop below spurEnd
   const center=[
    spurEnd[0]+splayR*cos(splayAng),
    spurEnd[1]+splayR*sin(splayAng),
    spurEnd[2]-pedDrop-R*(appleHigh()+STALK_SPEC.length)
   ];
   if(!canPlaceApple(center,R,br.id))continue;

   // Choose deterministic seed offset whose built-in pressTreeApple stem points toward spurEnd
   // (eliminates backward-kinked stem elbows!).
   const baseSeed=appleSeq*8;
   let bestSeed=baseSeed,bestInfo=null,bestAlign=-2;
   for(let tryOff=0;tryOff<8;tryOff++){
    const candSeed=baseSeed+tryOff;
    const info=pressTreeAppleStemTip(center[0],center[1],center[2],rLegacy,candSeed);
    const toSpur=unit(sub(spurEnd,info.tip),[0,0,1]);
    const align=dot(toSpur,info.stemTan);
    if(align>bestAlign){bestAlign=align;bestSeed=candSeed;bestInfo=info}
   }
   appleSeq++;
   const {tip:stemTip,stemTan,cult}=bestInfo;
   // Smooth 5-point cubic Hermite pedicel from spurEnd -> embedded 3.0 mm along -stemTan into stemTip.
   const pedEnd=add(stemTip,mul(stemTan,-.003));
   const span=max(.012,vlen(sub(pedEnd,spurEnd)));
   const m0=mul(unit(add(mul(spurDir,.55),mul(unit(sub(pedEnd,spurEnd),[0,0,-1]),.45)),[0,0,-1]),span*.95);
   const m1=mul(mul(stemTan,-1),span*1.05);
   const pedPts=[],pedRads=[];
   const endR=max(.0022,R*STALK_SPEC.thick*1.04);
   const startR=.0035;
   for(let q=0;q<=4;q++){
    const u=q/4;
    pedPts.push(evalHermite(spurEnd,m0,pedEnd,m1,u));
    // Subtle organic waist narrowing in the middle, flaring smoothly into spur collar and stem tip.
    const waist=1-.16*sin(PI*u);
    pedRads.push((startR+(endR-startR)*u)*waist);
   }
   const entry={
    center,rLegacy,R,aSeed:bestSeed,cult,stemAlign:bestAlign,
    stemTip,stemTan,pedPts,pedRads
   };
   clusterApples.push(entry);
   placedApples.push(entry);
  }

  if(clusterApples.length>0){
   fruitClusters.push({
    parentId:br.id,parentT:t,
    spurPts:[spurStart,spurEnd],spurRads:[spurRad0,spurRad1],
    spurAz,seed,apples:clusterApples
   });
  }
 }

 return {
  origin,size,idSeed,
  trunk,roots,burls,
  primaries,secondaries,tertiaries,shoots,
  fruitClusters,apples:placedApples,
  metrics:{trunkR,crotchZ,crownMaxR,crownMaxZ,minHeadClear}
 };
}
