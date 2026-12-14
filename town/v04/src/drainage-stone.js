// Guildhall-grade dressed masonry for the 43 town-wall drainage outlets
// (10 active running spouts and 33 naturally dry stone runnels).
// Drop-in replacement for drain() and mouth() in wallfoot-stone.js, keeping
// every stone and iron surface strictly inside wallfoot-stone.js guard solids.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {alignJoinery} from './building-surface-uv.js';
import {boulderMoss,spring} from './wallfoot-ivy.js';
import {solveJet,chuteClock,copedBlock,corbelBracket,flushCatchGrate} from './drainage-channel.js';

const {PI,sin,cos,min,max,floor,sqrt}=Math;
const sides=[-1,1];
const rocks=[['basalt','#887765'],['basalt','#a59581'],['basalt','#92816f'],['basalt','#887a6b']];
const rubble=['basalt','#756654'],pale=['limestone','#c6b39b'],white=['limestone','#dbcbb2'];
const lip=['limestone','#bfa98e'],slot=['slate','#211c17'],rust=['iron','#554231'];
const damp=['basalt','#625948'],wetSlab=['basalt','#4a4538'],mud=['basalt','#3b362a'];
const dryFloor=['limestone','#b4a38a'],dryBed=['basalt','#9b8e7b'],dryDust=['sandstone','#a99880'];
const calcite=['limestone','#cec0a9'],head=['brass','#956735'];

function value(n){
 const t=sin(n*73.249+.135)*3675.862;
 return t-floor(t);
}

// Unified hydraulic + masonry datum shared by drainage-stone.js and drainage-water.js.
// Backward-compatible with wallfoot-stone.js drain(b, g) -> {z, r, toe, top}.
export function wallfootDrain(b,g){
 const active=!!b.faucet;
 const z=active?1.161:.874;
 const r=active?.374:.29;
 const toe=z-r*.869;
 const top=max(g(-.45,7.5),g(.45,7.5),g(0,5.93))+.248;
 const lipY=6.313,backY=5.48;
 const bedBackZ=toe+.028,bedLipZ=toe-.004;
 const lipZ=bedLipZ+.012;
 const poolZ=top-.068;
 const stepY=6.845,sumpY=6.895,frontInnerY=7.405,backInnerY=5.515;
 const vBack=.28,v0y=.78,v0z=-.14;
 const jet=active?solveJet({yLip:lipY,zLip:lipZ,zPool:poolZ,v0y,v0z,rx0:.048,rz0:.014}):null;
 const clock=active?chuteClock(backY,lipY,vBack,v0y,16):null;
 return {
  z,r,toe,top,active,
  backY,lipY,bedBackZ,bedLipZ,lipZ,poolZ,sumpWaterZ:poolZ-.018,
  stepY,sumpY,backInnerY,frontInnerY,
  impactY:jet?jet.yImpact:6.60,
  fall:jet?jet.fall:max(.05,lipZ-poolZ),
  dt:jet?jet.dt:0,
  tauLip:clock?clock.tauLip:0,
  tauImpact:clock&&jet?clock.tauLip+jet.dt:0,
  vBack,v0y,v0z,jet,clock
 };
}

export function wallfootMouth(k,b){
 const q=k.frame(b.hole,0),near=k.detail===2,mid=k.detail>1;
 const n=mid?11:5;
 const low=min(q.g(.48,7.417),q.g(-.48,7.417),q.g(0,6.05))-.142;
 const d=wallfootDrain(b,q.g);
 const {z,r,toe,top,active,bedBackZ,bedLipZ,stepY,backInnerY,frontInnerY,impactY}=d;
 const front=active?5.947:5.821;
 const point=(a,s,y)=>[cos(a)*s,y,z+sin(a)*s];

 // 1. Recessed dark vault backing behind the grille.
 q.box(0,5.409,toe-.06,2*r+.06,.042,z-toe+.105,slot);
 for(let j=0;j<n;j++){
  const a=PI*j/n,v=PI*(j+1)/n;
  const key=j===((n-1)>>1);
  const outer=r+(key?.248:.178);
  const proj=front+(key?.042:0);
  const face=y=>[point(a,r,y),point(a,outer,y),point(v,outer,y),point(v,r,y)];
  const u=face(proj),w=face(5.316);
  const vMat=key?pale:rocks[(j+b.i)%4];
  q.face(u,vMat);
  for(let i=0;i<4;i++){
   const t=(i+1)%4;
   q.face([u[i],u[t],w[t],w[i]],i===3?(active?damp:dryBed):(j%2?rubble:rocks[2]));
  }
  q.face([[0,5.414,z],point(a,r+.018,5.414),point(v,r+.018,5.414)],slot);
 }
 // Dressed arch jambs in two courses + moulded impost blocks.
 const jambX=r+.094,jambD=front-5.316,jambY=.5*(front+5.316);
 for(const s of sides){
  const hJ=z-toe+.05;
  if(mid){
   q.box(s*jambX,jambY,toe-.054,.186,jambD,hJ*.52,rocks[(b.i+1)%4]);
   q.box(s*jambX,jambY,toe-.054+hJ*.52,.182,jambD,hJ*.48,rocks[(b.i+2)%4]);
   copedBlock(q,s*jambX,jambY+.014,z-.048,.204,jambD+.032,.054,pale,.012);
  }else{
   q.box(s*jambX,jambY,toe-.054,.186,jambD,hJ,rocks[1]);
  }
 }

 // 2. Structural stepped corbel brackets supporting the projecting chute.
 const corbelBot=max(top+.015,toe-.40);
 const corbelTop=toe-.088;
 if(corbelTop-corbelBot>.06){
  for(const s of sides){
   corbelBracket(q,s*(r-.055),5.33,active?6.22:6.14,corbelBot,corbelTop,.132,
    active?damp:rubble,active?rocks[0]:lip,mid?3:2);
  }
 }
 // Underside drip-sill & recessed throat beneath the cantilevered chute.
 q.box(0,5.84,toe-.105,2*r+.24,1.00,.095,active?damp:rubble);
 q.box(0,6.245,toe-.142,2*r+.16,.145,.046,active?wetSlab:lip);

 // 3. Sloped chute bed (falls 3.2 cm from wall to lip) + chamfered cheeks.
 const chuteW=r+.02;
 const b0=[[-chuteW,5.42,bedBackZ],[chuteW,5.42,bedBackZ],[chuteW,6.316,bedLipZ],[-chuteW,6.316,bedLipZ]];
 q.face(b0,active?wetSlab:dryFloor);
 // Front overhang stone lip with crisp water-break arris.
 q.face([[-chuteW,6.316,bedLipZ],[chuteW,6.316,bedLipZ],[chuteW,6.316,toe-.098],[-chuteW,6.316,toe-.098]],active?damp:lip);
 for(const s of sides){
  // Outer chute cheek blocks.
  copedBlock(q,s*(r+.036),5.88,toe-.048,.114,.88,.148,lip,.012,0,pale);
 }
 if(active){
  // Converging chamfered funnel shoulders narrowing cleanly to +/-0.058 m spill notch.
  for(const sign of sides){
   const a=sign*(r-.012),w=sign*.058;
   const zRear=bedBackZ+.01,zMid=bedLipZ+.054,zTip=bedLipZ+.014;
   const pts=[[a,5.84,bedBackZ-.01],[a,6.318,bedLipZ-.01],[w,6.318,bedLipZ-.005]];
   const hi=[[a,5.84,zRear+.048],[a,6.318,zMid],[w,6.318,zTip]];
   q.face(hi,damp);
   for(let j=0;j<3;j++){
    const i=(j+1)%3;
    q.face([pts[j],pts[i],hi[i],hi[j]],rocks[0]);
   }
  }
  // Wet dark mineral streak directly under the spill notch only.
  q.face([[-.068,6.322,toe-.112],[.068,6.322,toe-.112],[.092,6.322,bedLipZ-.002],[-.092,6.322,bedLipZ-.002]],mud);
 }else{
  // Dry outlet: pale sun-bleached calcite lip rim & subtle weathered bevel.
  q.box(0,6.27,bedLipZ-.004,2*r-.04,.095,.018,calcite);
 }

 // 4. Recessed forged iron arch grille with transom and rivets.
 if(mid){
  for(let i=-2;i<=2;i++){
   const x=i*r*.32;
   q.box(x,5.622,toe,.032,.042,z-toe+sqrt(max(0,r*r-x*x))+.022,rust);
   if(near){
    q.rod([x,5.643,z+.014],[x,5.686,z+.014],.022,head,7,.014);
    q.rod([x,5.684,z+.014],[x,5.693,z+.014],.015,rust,7,.008);
   }
  }
  q.box(0,5.65,z-.011,2*r,.045,.048,rust);
 }

 // 5. Dressed stone catch basin sealed flush to wall (y = 5.374..7.545).
 // Sub-grade plinth foundation anchors basin cleanly across uneven slopes.
 const plinthTop=min(top-.145,low+.16);
 q.box(0,6.46,low,.90,2.17,max(.04,top-low-.125),active?damp:rubble);

 // Back wall curb (y = 5.374..5.515) closes the 5.85 cm gap against R07!
 copedBlock(q,0,5.445,low,.884,.142,top-low,active?rocks[0]:rocks[1],.014,0,active?lip:pale);

 // Segmented dressed ashlar side walls (4 blocks/side <= 0.54 m so alignJoinery
 // applies crisp Guildhall edge bevels and per-block variation) + beveled coping.
 const wallY0=backInnerY,wallY1=frontInnerY,wallSpan=wallY1-wallY0;
 const nBlocks=mid?4:2;
 const blkLen=wallSpan/nBlocks;
 const copingH=.068;
 for(const sign of sides){
  const cx=.384*sign;
  for(let j=0;j<nBlocks;j++){
   const cy=wallY0+(j+.5)*blkLen;
   const stoneTone=rocks[(b.i+j+(sign>0?1:0))%4];
   const wallH=top-low-copingH;
   if(wallH>.01)q.box(cx,cy,low,.118,blkLen-.004,wallH,active?stoneTone:rocks[(j+2)%4]);
   // Coping cap: slightly rebated along the sump grate (j === nBlocks-1) on the inner face.
   copedBlock(q,cx,cy,top-copingH,.126,blkLen-.004,copingH,active?lip:pale,.013,0,pale);
  }
 }
 // Front dressed curb stone (y = 7.405..7.545), inner face strictly at 7.405.
 copedBlock(q,0,7.475,low,.884,.140,top-low,rocks[0],.015,0,pale);

 // 6. Stepped catch-basin bed (apron -> weir sill -> recessed sump pit).
 const bedBack=top-.110,bedWeir=top-.122,sumpFloor=top-.168;
 const apronMat=active?wetSlab:dryFloor;
 const sillMat=active?damp:lip;
 // Upper sloped splash apron (y = 5.515..6.815).
 q.face([[-.326,backInnerY,bedBack],[.326,backInnerY,bedBack],[.326,stepY-.03,bedWeir],[-.326,stepY-.03,bedWeir]],apronMat);
 if(active&&mid){
  // Dressed basalt splash slab centered beneath the physical jet impactY.
  q.box(0,impactY,bedWeir-.002,.46,.38,.018,wetSlab);
 }
 // Crisp weir step / check sill at y = 6.815..6.875 dropping into recessed sump.
 q.box(0,stepY,sumpFloor,.654,.062,top-.084-sumpFloor,sillMat);
 // Dark recessed sump pit under the iron grate (y = 6.875..7.405).
 q.box(0,7.14,sumpFloor,.654,.53,.014,slot);
 // Stone rebate ledges supporting the flush iron catch grate on left & right walls.
 for(const sign of sides){
  q.box(.308*sign,7.138,top-.058,.036,.515,.024,active?damp:rocks[1]);
 }

 // 7. Flush rebated iron catch grate (sits strictly recessed 8 mm below coping top!).
 if(mid){
  flushCatchGrate(q,0,6.885,7.385,top-.008,.648,6,rust,head,k.detail);
 }

 // 8. Natural weathering detail: active = damp moss joints; dry = dry dust fillet only.
 if(active){
  if(mid){
   for(const sign of sides){
    boulderMoss(q,b.seed+113*sign,.32*sign,5.88,top-.018,.062);
    if(near)boulderMoss(q,b.seed+229*sign,.31*sign,6.68,top-.022,.048);
   }
  }
  boulderMoss(q,b.seed+171,0,5.84,toe-.128,r*1.52);
  for(const s of sides)spring(q,.84*s,5.68,b.seed+s*91,1.15,b.wet);
 }else{
  // Dry channel: wind-blown dry silt fillet tucked in the sheltered back corner,
  // zero wet mud, zero floating pebble scatter.
  if(near){
   q.face([[-.322,backInnerY,bedBack+.002],[.322,backInnerY,bedBack+.002],[.28,backInnerY+.26,bedBack-.001],[-.28,backInnerY+.26,bedBack-.001]],dryDust);
   q.box(-.22,5.64,bedBack-.002,.14,.11,.014,calcite,.22);
   q.box(.24,5.72,bedBack-.002,.10,.09,.011,dryDust,-.18);
  }
  if(b.wet>.5){
   for(const s of sides)spring(q,.86*s,5.68,b.seed+s*91,.78,b.wet*.55);
  }
 }
}

// Optional helper for wallfoot.js dressedStone(): runs alignJoinery before GPU upload
// so all dressed wallfoot masonry blocks receive Guildhall edge chamfers and scan variation.
export function dressWallfootGeometry(p,shade,z0){
 alignJoinery(p.positions,p.uv,p.rgba,p.index);
 for(let j=0;j<p.rgba.length;j+=4){
  const tag=p.rgba[j+3],z=p.positions[3*j/4+2]+z0;
  const tint=(tag===32?.719:.914)*(1-(tag===32?.211:.316)*shade);
  const factor=tint*(.781+.219*min(1,max(0,z*1.534)));
  for(let n=0;n<3;n++)p.rgba[j+n]=Math.round(factor*p.rgba[j+n]);
 }
 const g=new T.BufferGeometry(),white=new Uint8Array(p.positions.length/3);
 g.setAttribute('position',new T.BufferAttribute(p.positions,3));
 g.setAttribute('finish',new T.BufferAttribute(p.rgba,4,true));
 g.setAttribute('uv',new T.BufferAttribute(p.uv,2));
 g.setAttribute('bounce',new T.BufferAttribute(white.fill(255),1,true));
 g.setIndex(new T.BufferAttribute(p.index,1));
 return g;
}
