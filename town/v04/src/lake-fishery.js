// Anatomical lake fish for the boatyard gable sign, slatted display counter
// (quarter-east.js) and the market stall hanging rails (market-loft-goods.js).
// Zero extra texture units, zero k.rng() consumption, authored smooth normals.
import {colors as C,line} from './watermarks-kit.js';
import {
 TAU,hash,sub,add,scl,cross,unit,
 FISH_STATIONS,sampleStation,flankSurface,emitFace,
 loftFishBody,finBlade,lateralFin,operculum,jawCleft,fishEye,finRays,twineWrap
} from './lake-fishery-body.js';

const {sin,cos,PI,abs,max,min}=Math;

// Palettes tuned for each shader pipeline:
// - jewel (34 -> enamel() in both craft-material and villages-material) gives wet/oiled smooth sheen.
// - eyewet (50 in craft-material) gives a true wet cornea highlight on the boatyard counter.
const PALETTE={
 marketFresh:{
  body:{
   dorsal:['jewel','#223e48'],
   upper:['jewel','#3a5f68'],
   mid:['jewel','#6c8d90'],
   lower:['jewel','#a5b7b4'],
   belly:['jewel','#d1cbb9']
  },
  finDark:['jewel','#45585b'],
  finLight:['jewel','#7a837a'],
  finRay:['jewel','#34474a'],
  gillPlate:['jewel','#749093'],
  gillCleft:['slate','#282022'],
  jaw:['slate','#262b2f'],
  eyeSocket:['jewel','#385258'],
  eyeIris:['jewel','#74827d'],
  eyePupil:['jewel','#0f1317'],
  fleck:['jewel','#2a4750']
 },
 marketSmoked:{
  body:{
   dorsal:['jewel','#462b1b'],
   upper:['jewel','#6f4627'],
   mid:['jewel','#9c6b3a'],
   lower:['jewel','#bc8f56'],
   belly:['jewel','#d2b27b']
  },
  finDark:['cedar','#5a3b23'],
  finLight:['cedar','#7a5434'],
  finRay:['walnut','#472d1a'],
  gillPlate:['jewel','#835731'],
  gillCleft:['walnut','#2b1b13'],
  jaw:['walnut','#2d1e15'],
  eyeSocket:['jewel','#563822'],
  eyeIris:['jewel','#866842'],
  eyePupil:['jewel','#14110f'],
  fleck:['jewel','#5b3921']
 },
 counterTeal:{
  body:{
   dorsal:['jewel','#23424b'],
   upper:['jewel','#3b636b'],
   mid:['jewel','#6e8f92'],
   lower:['jewel','#a6b8b5'],
   belly:['jewel','#d2ccbb']
  },
  finDark:['muzzle','#445558'],
  finLight:['muzzle','#788078'],
  finRay:['muzzle','#334245'],
  gillPlate:['jewel','#739092'],
  gillCleft:['muzzle','#281e20'],
  jaw:['muzzle','#252b2f'],
  eyeSocket:['jewel','#344e55'],
  eyeIris:['jewel','#778580'],
  eyePupil:['eyewet','#0d1115'],
  fleck:['jewel','#294750']
 },
 counterIndigo:{
  body:{
   dorsal:['jewel','#2c3c52'],
   upper:['jewel','#495e76'],
   mid:['jewel','#7c91a0'],
   lower:['jewel','#b0bec3'],
   belly:['jewel','#d5d1c4']
  },
  finDark:['muzzle','#46505e'],
  finLight:['muzzle','#7d858c'],
  finRay:['muzzle','#37404c'],
  gillPlate:['jewel','#7d919e'],
  gillCleft:['muzzle','#262028'],
  jaw:['muzzle','#242a32'],
  eyeSocket:['jewel','#394b60'],
  eyeIris:['jewel','#808b90'],
  eyePupil:['eyewet','#0d1115'],
  fleck:['jewel','#34475e']
 },
 copperSign:{
  body:{
   dorsal:['verdigris','#3e746a'],
   upper:['copper','#ad6c40'],
   mid:['copper','#bf7c4b'],
   lower:['copper','#cc9058'],
   belly:['copper','#d49e66'],
   collar:['brass','#c79a4c']
  },
  finDark:['brass','#b98c44'],
  finLight:['gold','#d7a64c'],
  finRay:['gold','#dfaf55'],
  gillPlate:['copper','#c88750'],
  gillCleft:['verdigris','#2e5b54'],
  jaw:['iron','#343436'],
  eyeSocket:['verdigris','#396961'],
  eyeIris:['gold','#dfb157'],
  eyePupil:['iron','#2c2d30']
 }
};

// Shared anatomical fin definitions in canonical fish coordinates (relative to body spine).
function buildMainFins(k,map,bend,pal,tailCurl=0.012,isSign=false){
 const sp=x=>bend(x);

 // 1. Forked caudal (tail) fin — upper & lower lobes embedded cleanly inside caudal peduncle.
 const [byR,bzR]=sp(-0.330);
 const [byT,bzT]=sp(-0.518);
 const uRoots=[
  [-0.312,byR,bzR+0.022],
  [-0.326,byR,bzR+0.012],
  [-0.334,byR,bzR+0.002]
 ];
 const uTips=[
  [-0.516,byT+tailCurl,bzT+0.118],
  [-0.474,byT+tailCurl*0.5,bzT+0.068],
  [-0.416,byT,bzT+0.006]
 ];
 finBlade(k,map,uRoots,uTips,isSign?0.008:0.0065,isSign?0.0024:0.0016,[tailCurl*0.5,tailCurl*0.25,0],pal.finDark);

 const lRoots=[
  [-0.334,byR,bzR-0.002],
  [-0.326,byR,bzR-0.012],
  [-0.312,byR,bzR-0.021]
 ];
 const lTips=[
  [-0.416,byT,bzT-0.006],
  [-0.470,byT-tailCurl*0.45,bzT-0.062],
  [-0.508,byT-tailCurl*0.85,bzT-0.110]
 ];
 finBlade(k,map,lRoots,lTips,isSign?0.008:0.0065,isSign?0.0024:0.0016,[0,-tailCurl*0.22,-tailCurl*0.45],pal.finDark);

 // 2. Sweeping dorsal fin tucked 4 mm inside the dorsal ridge.
 const dPts=[-0.128,-0.048,0.036];
 const dRoots=dPts.map(x=>{
  const st=sampleStation(x),[by,bz]=sp(x);
  return [x,by,st[4]+st[1]-0.006+bz];
 });
 const dTips=[
  [-0.188,sp(-0.188)[0]+tailCurl*0.45,0.132+sp(-0.188)[1]],
  [-0.106,sp(-0.106)[0]+tailCurl*0.25,0.182+sp(-0.106)[1]],
  [-0.018,sp(-0.018)[0],0.165+sp(-0.018)[1]]
 ];
 finBlade(k,map,dRoots,dTips,isSign?0.007:0.0055,isSign?0.002:0.0014,[tailCurl*0.2,tailCurl*0.12,0],pal.finDark);

 // 3. Small fleshy adipose finlet on the rear back (lake trout / whitefish signature).
 const aRoots=[-0.268,-0.214].map(x=>{
  const st=sampleStation(x),[by,bz]=sp(x);
  return [x,by,st[4]+st[1]-0.005+bz];
 });
 const aTips=[
  [-0.288,sp(-0.288)[0],0.064+sp(-0.288)[1]],
  [-0.244,sp(-0.244)[0],0.088+sp(-0.244)[1]]
 ];
 finBlade(k,map,aRoots,aTips,0.0045,0.0014,[0,0],pal.finDark);

 // 4. Anal fin along the rear ventral keel.
 const vRoots=[-0.246,-0.162].map(x=>{
  const st=sampleStation(x),[by,bz]=sp(x);
  return [x,by,st[4]-st[2]+0.005+bz];
 });
 const vTips=[
  [-0.278,sp(-0.278)[0]-tailCurl*0.3,-0.086+sp(-0.278)[1]],
  [-0.205,sp(-0.205)[0]-tailCurl*0.15,-0.118+sp(-0.205)[1]]
 ];
 finBlade(k,map,vRoots,vTips,0.005,0.0014,[0,0],pal.finLight);
}

// Paired pectoral & pelvic fins (swept back gently along shoulder/belly).
function buildPairedFins(k,map,bend,girth,pal,sides,droop=0){
 for(const side of sides){
  // Pectoral fin emerging cleanly behind lower gill cover (x = +0.18..+0.07).
  const rA=flankSurface(0.186,-0.34,side,bend,girth,-0.004).pos;
  const rB=flankSurface(0.156,-0.56,side,bend,girth,-0.004).pos;
  const mA=[0.132,rA[1]+side*0.022,rA[2]-0.016-droop*0.012];
  const mB=[0.106,rB[1]+side*0.018,rB[2]-0.024-droop*0.010];
  const tA=[0.066,rA[1]+side*0.030,rA[2]-0.026-droop*0.024];
  const tB=[0.056,rB[1]+side*0.021,rB[2]-0.042-droop*0.018];
  lateralFin(k,map,side,rA,rB,mA,mB,tA,tB,0.0038,pal.finLight);

  // Small paired pelvic fin along mid-belly (x = -0.01..-0.09).
  const pA=flankSurface(0.012,-0.80,side,bend,girth,-0.004).pos;
  const pB=flankSurface(-0.024,-0.86,side,bend,girth,-0.004).pos;
  const pmA=[-0.022,pA[1]+side*0.014,pA[2]-0.024];
  const pmB=[-0.052,pB[1]+side*0.011,pB[2]-0.022];
  const ptA=[-0.064,pA[1]+side*0.019,pA[2]-0.044];
  const ptB=[-0.088,pB[1]+side*0.013,pB[2]-0.036];
  lateralFin(k,map,side,pA,pB,pmA,pmB,ptA,ptB,0.003,pal.finLight);
 }
}

// Delicate fin rays and subtle dorsal flank mottling at close LOD.
function buildCloseDetails(k,map,bend,girth,pal,sides,tailCurl=0.012){
 const sp=x=>bend(x);
 const [byR,bzR]=sp(-0.326),[byT,bzT]=sp(-0.506);
 finRays(
  k,map,
  [[-0.318,byR,bzR+0.018],[-0.326,byR,bzR+0.008],[-0.326,byR,bzR-0.008],[-0.318,byR,bzR-0.017]],
  [[-0.494,byT+tailCurl*0.85,bzT+0.104],[-0.456,byT+tailCurl*0.35,bzT+0.052],[-0.452,byT-tailCurl*0.3,bzT-0.048],[-0.486,byT-tailCurl*0.75,bzT-0.096]],
  0.0032,pal.finRay
 );
 // Dorsal fin rays.
 finRays(
  k,map,
  [[-0.098,sp(-0.098)[0],0.082+sp(-0.098)[1]],[-0.028,sp(-0.028)[0],0.098+sp(-0.028)[1]]],
  [[-0.156,sp(-0.156)[0]+tailCurl*0.3,0.146+sp(-0.156)[1]],[-0.072,sp(-0.072)[0]+tailCurl*0.1,0.168+sp(-0.072)[1]]],
  0.0028,pal.finRay
 );
 // Subtle upper-flank dorsal mottling flecks hugging the surface normals (zero floating cards).
 if(!pal.fleck)return;
 const spots=[[-0.14,0.48],[-0.04,0.56],[0.06,0.52],[0.14,0.44]];
 for(const side of sides){
  for(let i=0;i<spots.length;i++){
   const [sx,sz]=spots[i];
   const s0=flankSurface(sx,sz,side,bend,girth,0.0014);
   const s1=flankSurface(sx+0.024,sz+0.09,side,bend,girth,0.0014);
   const s2=flankSurface(sx+0.016,sz-0.08,side,bend,girth,0.0014);
   const p0=map(...s0.pos),p1=map(...s1.pos),p2=map(...s2.pos);
   const fn=unit(cross(sub(p1,p0),sub(p2,p0)));
   emitFace(k,[p0,p1,p2],pal.fleck,[fn,fn,fn]);
  }
 }
}

// ============================================================================
// 1. MARKET STALL HANGING FISH (Medai & Tolbana: fresh 'fish' & cured 'smoke')
// ============================================================================
export function planMarketFish(x,y,z,length,salted,j){
 // Recover exact pine goods rail centerline (z = 2.325, r = 0.031) from hangingStock's
 // per-slot depth offset v = railY + 0.035*sin(j*1.895).
 const railY=y-0.035*sin(j*1.895);
 const railZ=2.325,railR=0.031;
 // Hang almost plumb directly beneath the pine rail with slight natural front/back depth.
 const hangY=railY+0.34*(y-railY);

 // Natural lake fish market size (~43-50 cm), cleanly below front valance (2.065 m)
 // and well above counter baskets (1.32 m) with clear hemp suspension line to rail.
 const zNorm=max(0,min(1,(z-1.561)/0.132));
 const seed=salted?17:5;
 const fishLen=0.438+0.052*(1-zNorm)+0.016*(hash(j,seed,3)-0.5);
 const unitScale=fishLen/0.978;
 const noseZ=1.682+0.068*zNorm+0.014*(hash(j,seed,7)-0.5);
 const centerZ=noseZ+0.458*unitScale;
 const tailTieZ=centerZ+0.345*unitScale;
 const tailTipZ=centerZ+0.518*unitScale;

 // Varied natural yaw rotation around vertical plumb line so neighboring fish read
 // in full 3D from both the front lane (-Y) and side/vendor views.
 const baseYaws=[-0.46,0.31,-0.22,0.48];
 const yaw=baseYaws[j%4]+(salted?0.11:-0.07)+0.09*(hash(j,seed,11)-0.5);
 const sAmp=0.010+0.005*(hash(j,seed,13)-0.5);
 const sSign=j%2===0?1:-1;
 const girth=salted?0.92:1.03;

 const bend=fx=>{
  const t=(fx+0.345)/0.803;
  // Subtle natural lateral S-curve and gentle gravity bow; zero offset right at peduncle tie (t=0).
  const by=sSign*sAmp*sin(t*PI*1.35)*t;
  const bz=-0.011*sin(t*PI);
  return [by,bz];
 };

 const c=cos(yaw),s=sin(yaw);
 // Right-handed vertical hanging frame: +fx (nose) -> -Z, +fz (dorsal) -> (c,s,0), +fy (right) -> (-s,c,0).
 const map=(fx,fy,fz)=>[
  x+unitScale*(fz*c-fy*s),
  hangY+unitScale*(fz*s+fy*c),
  centerZ-unitScale*fx
 ];

 return {railY,railZ,railR,hangY,fishLen,unitScale,noseZ,centerZ,tailTieZ,tailTipZ,yaw,girth,bend,map};
}

export function marketFish(k,l,x,y,z,length,salted,j){
 const plan=planMarketFish(x,y,z,length,salted,j);
 const {railY,railZ,railR,hangY,unitScale,tailTieZ,girth,bend,map}=plan;
 const pal=salted?PALETTE.marketSmoked:PALETTE.marketFresh;
 const curl=(j%2===0?1:-1)*0.013;

 if(l===0){
  // Snug hemp suspension loop draped directly over the pine rail (z=2.325, r=0.031),
  // meeting a vertical plumb drop down to the fish's narrow caudal peduncle.
  const loopR=railR+0.0036;
  const throatZ=railZ-loopR-0.018;
  const tieP=map(-0.345,0,0);
  const loopPts=[
   [tieP[0],tieP[1],tieP[2]-0.006],
   [x,hangY,throatZ-0.004],
   [x-0.0015,railY-loopR,railZ-0.004],
   [x-0.0008,railY-loopR*0.72,railZ+loopR*0.72],
   [x,railY,railZ+loopR],
   [x+0.0008,railY+loopR*0.72,railZ+loopR*0.72],
   [x+0.0015,railY+loopR,railZ-0.004],
   [x,hangY,throatZ-0.004]
  ];
  line(k,loopPts,0.0035,C.hemp,3);

  // Full smooth-normal anatomical 12-segment fish body + 3D main fins.
  loftFishBody(k,map,pal.body,{radial:12,bend,girth});
  buildMainFins(k,map,bend,pal,curl,false);
 }else if(l===1){
  // Tight elliptical hemp clove-hitch hugging the caudal peduncle + snug throat wrap below rail.
  const tieP=map(-0.345,0,0);
  const rMaj=0.0242*unitScale+0.0024,rMin=0.0138*unitScale*girth+0.0024;
  twineWrap(k,line,tieP[0],tieP[1],tailTieZ-0.011,2.2,0.0072,rMaj,0.0028,C.barkCord,6,rMin,plan.yaw);
  twineWrap(k,line,x,hangY,railZ-railR-0.022,1.5,0.0065,0.0072,0.0025,C.cord,5);

  // Paired pectoral/pelvic fins, curved 3D gill covers, natural recessed eyes, jaw cleft.
  buildPairedFins(k,map,bend,girth,pal,[-1,1],-0.65);
  for(const side of [-1,1]){
   operculum(k,map,side,bend,girth,pal.gillPlate,pal.gillCleft);
   jawCleft(k,map,side,bend,girth,pal.jaw);
   fishEye(k,map,side,bend,girth,{
    x:0.342,zf:0.21,r:0.0135,segs:8,
    socketMat:pal.eyeSocket,irisMat:pal.eyeIris,pupilMat:pal.eyePupil
   });
  }
 }else{
  // Close-range fin rays, subtle flank mottling, and gravity-draped tail-tie knot ends.
  buildCloseDetails(k,map,bend,girth,pal,[-1,1],curl);
  const tieP=map(-0.345,0,0);
  const rMin=0.0138*unitScale*girth+0.0038;
  const knot=[tieP[0]+sin(plan.yaw)*rMin,tieP[1]-cos(plan.yaw)*rMin,tailTieZ-0.002];
  k.ellipsoid(knot[0],knot[1],knot[2],0.0044,0.0040,0.0048,C.barkCord,4,3);
  for(const side of [-1,1]){
   const len=side<0?0.040:0.054;
   const spread=side*(0.009+0.004*hash(j,side+3,23));
   line(k,[
    knot,
    [knot[0]+spread*0.5,knot[1]-0.005,knot[2]-len*0.35],
    [knot[0]+spread,knot[1]-0.006,knot[2]-len]
   ],0.002,side<0?C.cord:C.hemp,3);
  }
 }
}

// ============================================================================
// 2. BOATYARD GABLE COPPER SIGN & SLATTED COUNTER CATCH (quarter-east.js)
// ============================================================================
export function planCounterFish(s,tilt){
 const c=cos(tilt),d=sin(tilt);
 // Realistic prized lake catch length (~55-61 cm), fitting cleanly inside each trough
 // (rear clear width 39.7 cm, front clear width 47.2 cm) without touching walls/divider.
 const bodyScale=0.755*s;
 // Exact perpendicular distance from fish frame origin (h + 0.064*s) down to slat top.
 const boardDist=(0.064*s+0.0031)*cos(abs(tilt));
 // Midline rests so the gently flattened lower flank sits +1.5 mm flush on the slatted boards.
 const flatFloor=-0.035;
 const midUp=-boardDist-flatFloor*bodyScale+0.0016;
 const seed=Math.round(s*1000)+(tilt>0?11:29);
 const sAmp=0.011*(hash(seed,3,1)-0.5);
 const bend=fx=>{
  const t=(fx+0.345)/0.803;
  // Subtle resting S-curve along the slats; slight upward arch of dorsal back.
  return [0,sAmp*sin(t*PI*1.4)];
 };

 // Right-handed mapping onto slanted slatted boards:
 // +fx -> +X along counter, +fy -> UP perpendicular to slats, +fz -> across slats.
 const map=(fx,fy,fz)=>{
  // Lower flank settles smoothly against the boards; unsupported tail droops onto slats.
  const tailDroop=max(0,(-0.18-fx)/0.34)*0.022;
  let fyS=fy>=0?fy*1.02:max(flatFloor,fy*0.70);
  fyS=max(flatFloor,fyS-tailDroop);
  const up=midUp+fyS*bodyScale;
  const across=fz*bodyScale;
  return [fx*bodyScale,-across*c-up*d,up*c-across*d];
 };

 return {bodyScale,boardDist,midUp,flatFloor,bend,map};
}

function buildCopperSign(k,s){
 const fine=k.detail===2;
 const pal=PALETTE.copperSign;
 const bend=()=>[0,0];
 const map=(fx,fy,fz)=>[s*fx,s*fy,s*fz];

 loftFishBody(k,map,pal.body,{
  radial:fine?14:10,
  bend,
  girth:0.96,
  collarIdx:5
 });
 buildMainFins(k,map,bend,pal,0.008,true);

 // Forged brass dorsal mounting collars precisely embracing the two gable iron rods
 // (located at local x = +-0.568, y = +0.004, z = +0.059..+0.808).
 for(const t of [-1,1]){
  const xRod=t*0.568,fx=xRod/s;
  const st=sampleStation(fx);
  const zBack=(st[4]+st[1])*s;
  // Saddle lug riveted to the dorsal spine around the iron suspension rod.
  k.post(xRod,0.004,zBack-0.026,0.068,0.044,'brass',fine?10:6,0.036);
  k.post(xRod,0.004,zBack+0.036,0.032,0.032,'gold',fine?8:6);
 }

 if(!fine)return;

 // Close-detail repousse craftsmanship: paired brass fins, curved gill covers, proportional
 // embossed metal eyes, raised fin ribs, curved hammered scale arcs, and upper rod ferrules.
 buildPairedFins(k,map,bend,0.96,pal,[-1,1],0.15);
 for(const side of [-1,1]){
  operculum(k,map,side,bend,0.96,pal.gillPlate,pal.gillCleft);
  jawCleft(k,map,side,bend,0.96,pal.jaw);
  fishEye(k,map,side,bend,0.96,{
   x:0.340,zf:0.20,r:0.020,segs:10,
   socketMat:pal.eyeSocket,irisMat:pal.eyeIris,pupilMat:pal.eyePupil
  });
  // Curved repousse gold scale arcs hugging the actual flank normal (zero flat floating plates).
  for(let row=0;row<2;row++){
   const zf=row===0?0.18:-0.16;
   const xStart=row===0?-0.13:-0.08;
   for(let i=0;i<4;i++){
    const cx=xStart+i*0.068;
    const rScale=0.026;
    for(let j=0;j<4;j++){
     const a0=PI*(0.62+j*0.19),a1=a0+0.19*PI;
     const o0=flankSurface(cx+rScale*cos(a0),zf+rScale*sin(a0)*4.8,side,bend,0.96,0.0024);
     const o1=flankSurface(cx+rScale*cos(a1),zf+rScale*sin(a1)*4.8,side,bend,0.96,0.0024);
     const i1=flankSurface(cx+rScale*0.76*cos(a1),zf+rScale*0.76*sin(a1)*4.8,side,bend,0.96,0.0020);
     const i0=flankSurface(cx+rScale*0.76*cos(a0),zf+rScale*0.76*sin(a0)*4.8,side,bend,0.96,0.0020);
     const p0=map(...o0.pos),p1=map(...o1.pos),p2=map(...i1.pos),p3=map(...i0.pos);
     const n0=o0.normal;
     emitFace(k,[p0,p1,p2,p3],'gold',[n0,n0,n0,n0]);
    }
   }
  }
 }
 buildCloseDetails(k,map,bend,0.96,pal,[-1,1],0.008);
 // Decorative upper brass rod collars matching the original iron suspension shafts.
 for(const t of [-1,1]){
  k.rod([t*0.568,-0.062,0.597],[t*0.568,0.068,0.597],0.052,'brass',8);
 }
}

export function yardFish(k,s,m,sign=false,tilt=0){
 if(sign){
  buildCopperSign(k,s);
  return;
 }
 const fine=k.detail===2;
 // Distinguish the two rows' lake-fish species from caller's original tint cue.
 const hex=Array.isArray(m)?m[1]:'';
 const pal=hex==='#535f7b'?PALETTE.counterIndigo:PALETTE.counterTeal;
 const {bend,map}=planCounterFish(s,tilt);

 loftFishBody(k,map,pal.body,{radial:fine?12:8,bend,girth:1.0});
 buildMainFins(k,map,bend,pal,0.009,false);
 if(!fine)return;

 // Upper exposed flank (+1) gets full draped pectoral/pelvic fins, curved operculum,
 // natural small recessed wet eye, jaw cleft, and subtle fin rays & dorsal flecks.
 buildPairedFins(k,map,bend,1.0,pal,[1],0.25);
 operculum(k,map,1,bend,1.0,pal.gillPlate,pal.gillCleft);
 jawCleft(k,map,1,bend,1.0,pal.jaw);
 fishEye(k,map,1,bend,1.0,{
  x:0.342,zf:0.21,r:0.0135,segs:8,
  socketMat:pal.eyeSocket,irisMat:pal.eyeIris,pupilMat:pal.eyePupil
 });
 buildCloseDetails(k,map,bend,1.0,pal,[1],0.009);
}
