// High-craft storehouse vessels for market stall shelves and olive oil presses.
// Replaces chunky decagonal/dodecagonal silhouettes with smooth-normal ceramic
// throwing profiles, thick rolled lips, recessed foot rings, kiln-glaze relief
// cordons, continuous swept strap handles, and coopered wooden staves with true
// cut end-grain chimes and 3D beveled forged-iron hoops.
import {revolve,sweptStrap,reliefBoss,cubicCurve} from './storehouse-vessels-lathe.js';

const {PI,sin,cos,hypot,sqrt,max,min}=Math;
const TAU=PI*2;

// ---------------------------------------------------------------------------
// 1. Coopered Storehouse Cask (Market stall shelves)
// ---------------------------------------------------------------------------
// Uses 20 individual staves in 4 vertical bands so every outer stave quad is a
// tall narrow rectangle (spans.y / spans.x ~ 0.40 < 0.79), guaranteeing
// vertical panel wood grain with edge chamfer highlights and zero endGrain
// bullseyes on the barrel walls. The cut chime rim splits into near-square
// radial blocks (spans.y / spans.x > 0.85) so real wood end-grain renders on
// the exposed stave tops (木口), above a recessed planked head and bung.
const CASK_STAVES=[
 ['cedar','#a36843'],
 ['cedar','#965c39'],
 ['oak','#8e593a'],
 ['cedar','#ac704a'],
 ['oak','#845235']
];
const CASK_SEAM=['walnut','#3b2316'];
const CASK_END_A=['oak','#bc875b'];
const CASK_END_B=['cedar','#c59062'];
const CASK_INNER=['walnut','#5a3826'];
const CASK_CROZE=['walnut','#351f14'];
const CASK_HEAD_A=['cedar','#9b623e'];
const CASK_HEAD_B=['oak','#8d5839'];
const CASK_CLEAT=['walnut','#533423'];
const CASK_BUNG=['oak','#b68256'];
const IRON_OUT=['iron','#43464c'];
const IRON_TOP=['iron','#555961'];
const IRON_BOT=['iron','#2a2c31'];
const IRON_LAP=['iron','#4c5058'];
const IRON_RIVET=['brass','#9d8254'];

// Bilge radius profile at normalized height t in [0, 1].
function caskRadius(t){
 const u=2*t-1;
 // Classic coopered parabolic bilge: 0.300 at chime, 0.384 at mid-belly.
 return .384-.084*u*u+.002*t;
}

export function storehouseCask(k,x,y,z,s=1,mat='cedar',seed=0){
 const f=k.frame(x,y,z,seed*.47);
 const H=.955*s;
 if(!k.detail){
  f.post(0,0,-.002,H,.36*s,mat,6);
  return;
 }
 if(k.detail===1){
  // Seamless LOD1 silhouette matching LOD2 height, bilge and dark iron bands.
  const n=8,bands=[0,.28,.52,.78,1];
  const ring=(t,dr=0)=>Array.from({length:n},(_,j)=>{
   const a=TAU*j/n,r=(caskRadius(t)+dr)*s;
   return [r*cos(a),r*sin(a),t*H-.002];
  });
  let prev=ring(bands[0]);
  for(let b=1;b<bands.length;b++){
   const cur=ring(bands[b]);
   for(let j=0;j<n;j++){
    const j1=(j+1)%n;
    f.face([prev[j],prev[j1],cur[j1],cur[j]],mat);
   }
   prev=cur;
  }
  // Recessed top disc + 2 main hoops for crisp medium-range readability.
  const topIn=ring(1,-.028);
  for(let j=0;j<n;j++){
   const j1=(j+1)%n;
   f.face([prev[j],prev[j1],topIn[j1],topIn[j]],CASK_END_A);
   f.face([[0,0,H-.035*s],topIn[j],topIn[j1]],CASK_HEAD_B);
  }
  for(const [t0,t1] of [[.26,.34],[.62,.70]]){
   const lo=ring(t0,.009),hi=ring(t1,.009);
   for(let j=0;j<n;j++){
    const j1=(j+1)%n;
    f.face([lo[j],lo[j1],hi[j1],hi[j]],IRON_OUT);
   }
  }
  return;
 }

 // --- LOD 2: Full coopered staves, cut end-grain chime, planked head, 3D hoops ---
 const N=20;
 const tRows=[0,.18,.38,.62,.82,1];
 const gapFrac=.042; // 4.2% of stave arc reserved for recessed dark stave seam
 const zBase=-.002;
 const pt=(a,r,h)=>[r*cos(a),r*sin(a),h];

 // 1) Individual coopered staves + recessed vertical stave seams.
 for(let i=0;i<N;i++){
  const a0=TAU*i/N,a1=TAU*(i+1)/N,da=a1-a0;
  const s0=a0+da*gapFrac*.5,s1=a1-da*gapFrac*.5;
  const staveMat=CASK_STAVES[(i*3+Math.abs(Math.round(seed*7)))%CASK_STAVES.length];
  const rBoost=(i%2?.0012:0)*s;
  for(let b=0;b<tRows.length-1;b++){
   const tA=tRows[b],tB=tRows[b+1];
   const rA=caskRadius(tA)*s+rBoost,rB=caskRadius(tB)*s+rBoost;
   const zA=zBase+tA*H,zB=zBase+tB*H;
   // Main vertical stave panel (passes rectangle() with spans.y/spans.x ~ 0.40).
   f.face([pt(s0,rA,zA),pt(s1,rA,zA),pt(s1,rB,zB),pt(s0,rB,zB)],staveMat);
   // Dark recessed seam groove between stave i and stave i+1.
   const nextA=a1+da*gapFrac*.5;
   const rSeamA=caskRadius(tA)*s-.0026*s,rSeamB=caskRadius(tB)*s-.0026*s;
   f.face([pt(s1,rA,zA),pt(a1,rSeamA,zA),pt(a1,rSeamB,zB),pt(s1,rB,zB)],CASK_SEAM);
   f.face([pt(a1,rSeamA,zA),pt(nextA,rA,zA),pt(nextA,rB,zB),pt(a1,rSeamB,zB)],CASK_SEAM);
  }
 }

 // 2) Closed grounded bottom face (watertight).
 {
  const r0=caskRadius(0)*s;
  for(let i=0;i<N;i++){
   const a0=TAU*i/N,a1=TAU*(i+1)/N;
   f.face([[0,0,zBase],pt(a1,r0,zBase),pt(a0,r0,zBase)],CASK_CROZE);
  }
 }

 // 3) Raised chime rim with real wall thickness, chamfered lips and cut wood end-grain (木口).
 const zTop=zBase+H;
 const zHead=zTop-.072*s;
 const zCroze=zHead+.009*s;
 const rOut=caskRadius(1)*s;
 const wall=.048*s;
 const rIn=rOut-wall;
 const bev=.0045*s;
 const rOutTop=rOut-bev,rInTop=rIn+bev;
 const zRimOut=zTop-bev;

 for(let i=0;i<N;i++){
  const a0=TAU*i/N,a1=TAU*(i+1)/N,am=(a0+a1)*.5;
  const endMat=i%2?CASK_END_A:CASK_END_B;
  // Outer chime bevel (catches warm grazing highlight around top edge).
  f.face([pt(a0,rOut,zRimOut),pt(a1,rOut,zRimOut),pt(a1,rOutTop,zTop),pt(a0,rOutTop,zTop)],endMat);
  // Cut stave end-grain (木口): split into two near-square radial blocks so
  // grainSurface classifies them as endGrain and draws subtle growth rings!
  f.face([pt(a0,rOutTop,zTop),pt(am,rOutTop,zTop),pt(am,rInTop,zTop),pt(a0,rInTop,zTop)],endMat);
  f.face([pt(am,rOutTop,zTop),pt(a1,rOutTop,zTop),pt(a1,rInTop,zTop),pt(am,rInTop,zTop)],endMat);
  // Inner chime bevel into recessed barrel top.
  f.face([pt(a0,rInTop,zTop),pt(a1,rInTop,zTop),pt(a1,rIn,zRimOut),pt(a0,rIn,zRimOut)],CASK_INNER);
  // Inner chime wall down to croze groove.
  f.face([pt(a0,rIn,zRimOut),pt(a1,rIn,zRimOut),pt(a1,rIn-.003*s,zCroze),pt(a0,rIn-.003*s,zCroze)],CASK_INNER);
  // Dark shadowed croze groove seating the barrel head.
  f.face([pt(a0,rIn-.003*s,zCroze),pt(a1,rIn-.003*s,zCroze),pt(a1,rIn-.010*s,zHead),pt(a0,rIn-.010*s,zHead)],CASK_CROZE);
 }

 // 4) Recessed planked barrel head (鏡板): 5 individual planks with recessed V-seams.
 const rHead=rIn-.006*s;
 const plankCount=5,plankW=(2*rHead)/plankCount,seam=.0035*s;
 for(let p=0;p<plankCount;p++){
  const x0=-rHead+p*plankW+seam*.5,x1=-rHead+(p+1)*plankW-seam*.5;
  const xm=(x0+x1)*.5;
  const yMax0=sqrt(max(0,rHead*rHead-x0*x0));
  const yMax1=sqrt(max(0,rHead*rHead-x1*x1));
  const yLim=min(yMax0,yMax1);
  const pMat=p%2?CASK_HEAD_B:CASK_HEAD_A;
  if(yLim>.004*s){
   // Central rectangular plank face (gets clean panel grain along Y).
   f.face([[x0,-yLim,zHead],[x1,-yLim,zHead],[x1,yLim,zHead],[x0,yLim,zHead]],pMat);
  }
  // Curved outer tips where plank meets circular croze wall.
  if(yMax0>yLim+.001*s){
   f.face([[x0,yLim,zHead],[x1,yLim,zHead],[x0,yMax0,zHead]],pMat);
   f.face([[x1,-yLim,zHead],[x0,-yLim,zHead],[x0,-yMax0,zHead]],pMat);
  }else if(yMax1>yLim+.001*s){
   f.face([[x0,yLim,zHead],[x1,yLim,zHead],[x1,yMax1,zHead]],pMat);
   f.face([[x1,-yLim,zHead],[x0,-yLim,zHead],[x1,-yMax1,zHead]],pMat);
  }
  // Dark plank joint strip between boards.
  if(p<plankCount-1){
   const jx=x1+seam*.5,jy=sqrt(max(0,rHead*rHead-jx*jx));
   f.face([[x1,-jy,zHead-.002*s],[x1+seam,-jy,zHead-.002*s],[x1+seam,jy,zHead-.002*s],[x1,jy,zHead-.002*s]],CASK_CROZE);
  }
  // Subtle cross-cleat batten bridging the head boards.
  if(p===2){
   const cy=sqrt(max(0,rHead*rHead-(.022*s)**2))*.92;
   f.box(xm+.048*s,0,zHead,.026*s,cy*1.92,.015*s,CASK_CLEAT);
  }
 }

 // 5) Turned chamfered wooden bung plug (栓) + iron seat collar.
 {
  const bx=-.095*s,by=.042*s;
  const bf=f.frame(bx,by,zHead);
  revolve(bf,[
   [.052*s,0,IRON_BOT,true],
   [.052*s,.008*s,IRON_OUT,true],
   [.046*s,.010*s,IRON_TOP,true],
   [.044*s,.008*s,CASK_BUNG,true],
   [.042*s,.038*s,CASK_BUNG,false],
   [.035*s,.047*s,CASK_END_A,true],
   [0,.048*s,CASK_END_A,false]
  ],12);
 }

 // 6) Four 3D forged-iron hoops (金属箍) with radial thickness, beveled shoulders,
 //    forged lap-joint overlap and raised rivets.
 const hoops=[
  [.042,.114,.0115], // bottom chime hoop
  [.278,.344,.0110], // lower quarter hoop
  [.616,.682,.0110], // upper quarter hoop
  [.848,.920,.0115]  // top chime hoop
 ];
 for(let hi=0;hi<hoops.length;hi++){
  const [t0,t1,thick]=hoops[hi];
  const z0=zBase+t0*H,z1=zBase+t1*H;
  const zB0=z0+.0055*s,zB1=z1-.0055*s;
  const th=thick*s;
  const r0in=caskRadius(t0)*s-.001*s,r1in=caskRadius(t1)*s-.001*s;
  const r0out=caskRadius(t0)*s+th,r1out=caskRadius(t1)*s+th;
  // Stagger forged lap joint near the walkway-facing quadrant (-Y side).
  const lapIdx=(14+hi)%N;
  for(let i=0;i<N;i++){
   const a0=TAU*i/N,a1=TAU*(i+1)/N;
   // Bottom return bevel (shadowed forged edge).
   f.face([pt(a0,r0in,z0),pt(a1,r0in,z0),pt(a1,r0out,zB0),pt(a0,r0out,zB0)],IRON_BOT);
   // Main proud outer iron band (panel=true -> hammered iron + roundEdge specular!).
   f.face([pt(a0,r0out,zB0),pt(a1,r0out,zB0),pt(a1,r1out,zB1),pt(a0,r1out,zB1)],IRON_OUT);
   // Top bevel shoulder (catches bright sky glint!).
   f.face([pt(a0,r1out,zB1),pt(a1,r1out,zB1),pt(a1,r1in,z1),pt(a0,r1in,z1)],IRON_TOP);
   // Forged overlap plate + two domed rivets on lapIdx.
   if(i===lapIdx){
    const lapStep=.0042*s;
    const rl0=r0out+lapStep,rl1=r1out+lapStep;
    const la0=a0+.04*(a1-a0),la1=a1-.04*(a1-a0);
    f.face([pt(la0,rl0,zB0),pt(la1,rl0,zB0),pt(la1,rl1,zB1),pt(la0,rl1,zB1)],IRON_LAP);
    f.face([pt(la0,r0out,zB0),pt(la0,rl0,zB0),pt(la0,rl1,zB1),pt(la0,r1out,zB1)],IRON_BOT);
    f.face([pt(la1,rl0,zB0),pt(la1,r0out,zB0),pt(la1,r1out,zB1),pt(la1,rl1,zB1)],IRON_BOT);
    f.face([pt(la0,rl1,zB1),pt(la1,rl1,zB1),pt(la1,r1out,zB1),pt(la0,r1out,zB1)],IRON_TOP);
    const am=(la0+la1)*.5,ca=cos(am),sa=sin(am);
    const rm=(rl0+rl1)*.5;
    for(const rz of [.34,.66]){
     const zh=zB0+(zB1-zB0)*rz;
     reliefBoss(f,rm*ca,rm*sa,zh,ca,sa,0,.0085*s,.0085*s,.0055*s,IRON_RIVET,6);
    }
   }
  }
 }
}

// ---------------------------------------------------------------------------
// 2. Glazed Stoneware Market Jug (Market stall shelves, replaces chunky white jug)
// ---------------------------------------------------------------------------
// Replaces blotchy 10-sided marble jugs with smooth 24-sided wheel-thrown
// glazed cream stoneware ('lime' pot shader -> throwing rings + coat=0.79),
// kiln-enamel bands & neck ('jewel' enamel shader), unglazed terracotta foot
// ring ('clay' redClay), 3D sculpted relief cordons, thick rolled pouring lip
// with subtle spout pinch, deep shadowed interior throat, and continuous smooth
// swept ribbed strap handle with thumb-rest.
const JUG_SLIP=['lime','#f2e4c8'];
const JUG_CREAM=['lime','#f6ebd4'];
const JUG_FOOT=['clay','#b26849'];
const JUG_INSIDE=['slate','#1d282e'];
const JUG_GLAZES=[
 {main:['jewel','#1d6b73'],trim:['brass','#c39c58'],drop:['jewel','#154f57']}, // sea-teal glaze
 {main:['jewel','#74402b'],trim:['brass','#c49a56'],drop:['jewel','#522b1b']}, // chestnut tenmoku
 {main:['jewel','#225680'],trim:['brass','#c29c5a'],drop:['jewel','#183d5e']}  // cobalt lake-blue
];

export function storehouseJug(k,x,y,z,choice=0){
 const g=JUG_GLAZES[Math.abs(choice)%3];
 const side=choice%2?-1:1;
 const f=k.frame(x,y,z,.242*side);
 if(!k.detail){
  f.post(0,0,-.002,.48,.13,JUG_SLIP,6,.06);
  return;
 }
 if(k.detail===1){
  // Smooth 10-sided LOD1 silhouette matching LOD2 height, glaze bands & handle.
  revolve(f,[
   [0,-.002,JUG_FOOT,true],
   [.092,-.002,JUG_FOOT,true],
   [.102,.034,JUG_FOOT,true],
   [.155,.135,JUG_SLIP,false],
   [.172,.222,JUG_SLIP,false],
   [.167,.288,g.main,false],
   [.130,.342,JUG_SLIP,false],
   [.066,.386,JUG_SLIP,true],
   [.057,.458,g.main,false],
   [.078,.484,g.main,false],
   [.060,.498,g.main,true],
   [.050,.435,JUG_INSIDE,false],
   [0,.425,JUG_INSIDE,false]
  ],10);
  const arc=cubicCurve([side*.054,0,.454],[side*.185,0,.474],[side*.236,0,.345],[side*.156,0,.288],5,.014,.013,.014,.021,.018,.022);
  sweptStrap(f,arc,g.main,5,0);
  return;
 }

 // --- LOD 2: 24-sided smooth wheel-thrown stoneware jug ---
 // Subtle pouring-lip flare opposite the handle (-side direction, angle PI or 0).
 const spoutDir=side>0?PI:0;
 const lipWobble=(a,h)=>{
  if(h<.455)return 1;
  const t=min(1,(h-.455)/.043);
  const facing=max(0,cos(a-spoutDir));
  return 1+.115*t*t*facing*facing*facing;
 };

 const rows=[
  // Closed base + turned unglazed terracotta foot ring (足/高台)
  [0,-.002,JUG_FOOT,true],
  [.089,-.002,JUG_FOOT,true],
  [.097,.011,JUG_FOOT,false],
  [.093,.023,JUG_FOOT,true],  // crisp undercut above foot pad
  [.102,.034,JUG_FOOT,true],  // glaze-stop drip bead
  // Wheel-thrown ivory ceramic lower body
  [.104,.040,JUG_SLIP,false],
  [.126,.082,JUG_SLIP,false],
  [.152,.138,JUG_SLIP,false],
  [.168,.196,JUG_SLIP,false],
  [.172,.224,JUG_SLIP,false],
  // 3D sculpted lower glaze cordon (突帯)
  [.1745,.233,g.main,true],
  [.1740,.246,g.main,false],
  [.1685,.252,g.main,true],
  // Recessed ivory slip band framed by cordons
  [.1665,.268,JUG_CREAM,false],
  // 3D sculpted upper glaze cordon
  [.1680,.275,g.main,true],
  [.1645,.290,g.main,false],
  [.1585,.297,g.main,true],
  // Sweeping ceramic shoulder
  [.144,.328,JUG_SLIP,false],
  [.116,.358,JUG_SLIP,false],
  [.076,.381,JUG_SLIP,true],
  // Turned brass/glaze neck collar ring
  [.070,.388,g.trim,true],
  [.064,.395,g.trim,true],
  // Slender concave kiln-glazed neck
  [.057,.422,g.main,false],
  [.058,.454,g.main,false],
  // Thick rolled pouring lip (厚み・口唇)
  [.075,.470,g.main,false],
  [.081,.484,g.main,false],
  [.076,.496,g.main,false],
  [.065,.499,g.main,false],
  [.055,.493,g.main,false],
  // Deep smooth hollow interior throat
  [.050,.464,g.drop,false],
  [.047,.412,JUG_INSIDE,false],
  [.045,.352,JUG_INSIDE,false],
  [0,.345,JUG_INSIDE,false]
 ];
 revolve(f,rows,24,0,lipWobble);

 // Sculptural 3D glaze medallions along the recessed ivory shoulder channel.
 const medCount=12;
 for(let i=0;i<medCount;i++){
  const a=(i+.5)*TAU/medCount;
  // Skip the exact handle attachment angle so medallion doesn't collide with strap.
  const handleA=side>0?0:PI;
  const da=Math.atan2(sin(a-handleA),cos(a-handleA));
  if(Math.abs(da)<.26)continue;
  const ca=cos(a),sa=sin(a),rm=.1672;
  reliefBoss(f,rm*ca,rm*sa,.261,ca,sa,.12,.0105,.0085,.0042,i%2?g.main:g.trim,6);
 }

 // Continuous smooth swept ribbed ceramic strap handle (no rod kinks/notches!).
 const spine=cubicCurve(
  [side*.054,0,.452],
  [side*.182,0,.478],
  [side*.242,0,.348],
  [side*.156,0,.286],
  12,
  .012,.0105,.013, // radial thickness (flatter ergonomic strap at mid-grip)
  .023,.0175,.025  // lateral width (flares warmly into neck & shoulder)
 );
 sweptStrap(f,spine,g.main,8,.18);

 // Sculpted clay attachment lugs + top thumb-rest boss on the handle crest.
 reliefBoss(f,side*.062,0,.452,side,0,.15,.022,.026,.010,g.main,8);
 reliefBoss(f,side*.157,0,.286,side*.92,0,.38,.024,.028,.011,g.main,8);
 reliefBoss(f,side*.136,0,.446,side*.32,0,.94,.012,.015,.009,g.drop,8);
}

// ---------------------------------------------------------------------------
// 3. Olive Press Oil Jar / Pithos (Drop-in API for quarter-east.js olive())
// ---------------------------------------------------------------------------
// Matches quarter-east.js urn(k, x, y, z, r, h, mat, ears) call signature!
// Keeps outer belly <= 0.992*r and ±X handles <= 1.09*r (strictly inside the
// original urn radial envelope so Theo's hand clearance >= 1.34cm stays intact).
const OIL_FOOT=['clay','#b05e40'];
const OIL_SLIP=['lime','#efe0bf'];
const OIL_BRASS=['brass','#c49d56'];
const OIL_DARK=['slate','#19252b'];

function oilPalette(mat){
 const tag=Array.isArray(mat)?mat[0]:String(mat||'clay');
 const hex=Array.isArray(mat)?mat[1]:null;
 const isClay=tag==='clay'||tag==='brick'||tag==='roof';
 if(isClay){
  return {
   body:['clay',hex||'#b35c3e'],        // porous wheel-thrown redClay terracotta
   neck:['jewel','#8d4227'],            // oil-sealed glazed upper neck & lip
   lip:['jewel','#96482b'],
   cordon:['clay','#9a4c31'],
   handle:['clay',hex||'#ad573a'],
   inside:['slate','#271d18'],
   medallion:OIL_BRASS
  };
 }
 // Deep peacock-jade kiln glaze ('jewel' -> enamel() reflection + throwing ripples)
 return {
  body:['jewel',hex||'#155c67'],
  neck:['jewel','#12525d'],
  lip:['jewel','#186571'],
  cordon:['jewel','#0f4751'],
  handle:['jewel',hex||'#145964'],
  inside:OIL_DARK,
  medallion:OIL_SLIP
 };
}

export function oliveOilJar(k,x,y,z,r,h,mat,ears=true,seed=0){
 const pal=oilPalette(mat);
 const f=k.frame(x,y,z,0);
 if(!k.detail){
  f.post(0,0,0,h,r*.79,pal.body,6,r*.59);
  return;
 }
 if(k.detail===1){
  // Seamless 10-sided smooth-normal LOD1 silhouette.
  revolve(f,[
   [0,0,OIL_FOOT,true],
   [.50*r,0,OIL_FOOT,true],
   [.55*r,.08*h,OIL_FOOT,true],
   [.98*r,.54*h,pal.body,false],
   [.74*r,.79*h,pal.body,false],
   [.45*r,.86*h,pal.neck,true],
   [.56*r,.98*h,pal.lip,false],
   [.44*r,h,pal.lip,true],
   [.38*r,.85*h,pal.inside,false],
   [0,.84*h,pal.inside,false]
  ],10);
  return;
 }

 // --- LOD 2: 28-sided smooth-normal amphora/pithos with thick rolled lip,
 //            carved splayed foot, 3D relief cordons and smooth twin ears ---
 const rows=[
  // Watertight base + sculpted splayed unglazed terracotta foot ring (足/高台)
  [0,0,OIL_FOOT,true],
  [.485*r,0,OIL_FOOT,true],
  [.530*r,.026*h,OIL_FOOT,false],
  [.522*r,.046*h,OIL_FOOT,true],
  [.496*r,.062*h,OIL_FOOT,true],   // recessed foot neck undercut
  [.542*r,.086*h,OIL_FOOT,true],   // glaze-stop drip bead
  // Graceful ovoid amphora belly (strictly <= 0.992*r)
  [.552*r,.096*h,pal.body,false],
  [.680*r,.175*h,pal.body,false],
  [.835*r,.285*h,pal.body,false],
  [.948*r,.415*h,pal.body,false],
  [.992*r,.535*h,pal.body,false],
  [.982*r,.605*h,pal.body,false],
  // 3D raised lower cordon + recessed ivory slip band + upper cordon
  [.990*r,.626*h,pal.cordon,true],
  [.986*r,.639*h,pal.cordon,false],
  [.962*r,.646*h,pal.cordon,true],
  [.944*r,.676*h,OIL_SLIP,false],
  [.954*r,.685*h,pal.cordon,true],
  [.940*r,.699*h,pal.cordon,false],
  [.912*r,.708*h,pal.cordon,true],
  // High sweeping shoulder with subtle turned groove
  [.830*r,.760*h,pal.body,false],
  [.708*r,.812*h,pal.body,false],
  [.555*r,.848*h,pal.body,false],
  [.445*r,.868*h,pal.neck,true],
  // Concave amphora neck + 3D raised brass/bronze collar fillet
  [.436*r,.902*h,pal.neck,false],
  [.458*r,.922*h,pal.neck,true],
  [.492*r,.930*h,OIL_BRASS,true],
  [.512*r,.942*h,OIL_BRASS,false],
  [.496*r,.954*h,OIL_BRASS,true],
  // Heavy thick rolled amphora pouring lip (厚み・口唇)
  [.548*r,.966*h,pal.lip,false],
  [.572*r,.982*h,pal.lip,false],
  [.558*r,.996*h,pal.lip,false],
  [.512*r,1.000*h,pal.lip,false],
  [.432*r,.997*h,pal.lip,false],
  [.386*r,.980*h,pal.lip,false],
  // Deep smooth hollow interior throat
  [.368*r,.930*h,pal.inside,false],
  [.348*r,.855*h,pal.inside,false],
  [.320*r,.785*h,pal.inside,false],
  [0,.778*h,pal.inside,false]
 ];
 revolve(f,rows,28);

 // Subtle 3D relief beads along the recessed shoulder band (for decorative rhythm).
 const beadCount=14;
 for(let i=0;i<beadCount;i++){
  const a=(i+.5)*TAU/beadCount+seed*.2;
  const ca=cos(a),sa=sin(a);
  // Keep clear of the ±X ear handle lower roots.
  if(ears&&Math.abs(sa)<.24)continue;
  const rb=.952*r;
  reliefBoss(f,rb*ca,rb*sa,.661*h,ca,sa,.22,.052*r,.036*r,.014*r,pal.medallion,6);
 }

 // Twin continuous smooth sculpted amphora ear handles along ±X (zero V-notches!).
 // Stays in XZ plane with max reach <= 1.09*r so -Y clearance toward Theo is untouched.
 if(ears){
  for(const s of [-1,1]){
   const spine=cubicCurve(
    [s*.442*r,0,.900*h],
    [s*1.04*r,0,.935*h],
    [s*1.16*r,0,.745*h],
    [s*.915*r,0,.595*h],
    12,
    .068*r,.056*r,.072*r, // radial thickness in XZ plane
    .118*r,.092*r,.132*r  // broad ribbed strap width along Y
   );
   sweptStrap(f,spine,pal.handle,8,.18);
   // Sculpted clay attachment bosses blending handle cleanly into neck and shoulder.
   reliefBoss(f,s*.460*r,0,.900*h,s,0,.1,.095*r,.135*r,.045*r,pal.neck,8);
   reliefBoss(f,s*.920*r,0,.595*h,s*.96,0,.28,.115*r,.145*r,.052*r,pal.handle,8);
  }
 }
}
