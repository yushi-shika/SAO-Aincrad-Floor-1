// Three-Roads Market (quarter-plains.js market()) craft upgrades:
//   1. marketBraid()          - sculpted garlic braids & dried chili ristras
//   2. marketExchangeStock()  - varied woven sacks, open grain/spice sacks,
//                               stoneware crocks, spice caddy, willow baskets,
//                               ledger, brass weights & coopered grain measure
//   3. marketExchangeNotice() - framed wooden weights & tariff notice board
//   4. marketStallBack()      - grounded rear-cabinet undercarriage & tucked
//                               reserve crates, baskets and burlap sacks
//
// Preserves all closing masks (inventory slots 0..3), static shadows, solids,
// walking clearance, existing produce/scales, and kit.rng determinism.
import {marketBraid} from './market-spice-braid.js';
import {
 sides,
 emitShelfTiedSack,emitShelfOpenSack,emitShelfLyingSack,
 emitSpiceCrock,emitWillowBasket,emitSlattedCaddy,emitCooperedMeasure,
 emitTwineTube,CORD_MAT,CORD_DARK
} from './market-spice-kit.js';

export {marketBraid};

const {PI}=Math;

// ============================================================================
// OPEN MARKET WEIGHING LEDGER, INKWELL & CALIBRATION BRASS WEIGHT BLOCK
// (West exchange countertop left of the brass balance scales, z_top = 1.022)
// ============================================================================
// Marks on the boards are measurements: the size and kind of the lot
// at the left, the number of scoops on the right. The clerk repeats
// them at smaller scale in the book.
const redInk=['linen','#783b26'],ink=['linen','#5b4734'],goldInk=['linen','#b0803e'];
function tally(draw,variant){
 const a=(x,y,X,Y,r,col=ink)=>{
  const len=Math.hypot(X-x,Y-y),u=(Y-y)*r/len,v=(x-X)*r/len;
  draw([[x-u,y-v],[x+u,y+v],[X+u,Y+v],[X-u,Y-v]],col);
 };
 a(.091,.801,.918,.801,.0037,redInk);
 a(.635,.121,.635,.799,.0038,goldInk);
 for(let j=0;j<3;j++){
  const y=.666-j*.21,p=[2,4,3,1][(j+variant)%4];
  // Three marks for an ear of grain, a jug, or a loaf.
  const tone=(variant+j)%2?ink:redInk;
  const u=.158;
  if((j+variant)%3===0){
   a(u,y-.054,u,y+.073,.005,tone);
   for(const s of sides)for(let i=0;i<3;i++)a(u+.019*s,y-.03+i*.024,u+s*.054,y-.009+i*.024,.009,tone);
  }else if((j+variant)%3===1){
   a(u-.017,y+.057,u+.017,y+.057,.009,tone);
   draw([[u-.016,y+.037],[u+.016,y+.037],[u+.059,y+.008],[u+.035,y-.052],[u-.035,y-.052],[u-.059,y+.008]],tone);
  }else{
   draw([[u-.067,y-.034],[u-.055,y+.014],[u-.017,y+.034],[u+.031,y+.034],[u+.058,y+.014],[u+.066,y-.034]],tone);
  }
  a(.291,y+.028,.349,y+.038,.007);
  a(.366,y+.018,.4,y+.038,.007);
  a(.424,y+.025,.529,y+.02,.007);
  a(.327,y-.01,.39,y-.018,.006);
  a(.433,y-.011,.583,y-.012,.006);
  for(let i=0;i<p;i++)a(.698+i*.054,y-.036,.718+i*.054,y+.045,.0075);
 }
 for(let i=0;i<3;i++)a(.26+i*.14,.88,.365+i*.14,.875,.009,redInk);
}
function emitWeighingLedger(a,x,y,z){
 const f=a.frame(x,y,z,.127);
 f.box(0,0,0,.378,.26,.023,'oak');
 f.box(0,.002,.022,.349,.22,.009,['walnut','#532c1c']);
 f.box(0,0,.030,.321,.197,.008,['linen','#d8bd81']);
 if(a.detail===1)return;
 const inset=u=>.0382+.0057*Math.sin(Math.min(1,Math.abs(u)*4.8)*Math.PI*.91);
 for(const side of sides){
  // The paper meets the edge of the binding. Place every mark on the
  // curved page, following the dip at the spine.
  const leaf=(u,v,lift=0)=>[side*(.002+.158*u),.194*(v-.5),inset(u)+lift];
  const P=side>0?['linen','#e3cea2']:['linen','#eddcb3'];
  for(let i=0;i<8;i++){
   const u=i/8,v=u+.125;
   f.face([leaf(u,0),leaf(v,0),leaf(v,1),leaf(u,1)],P,[[u,0],[v,0],[v,1],[u,1]]);
  }
  tally((pts,m)=>f.face(pts.map(([u,v])=>leaf(side>0?u:1-u,v,.00082)),m),side>0?1:0);
 }
 const mark=['linen','#952d28'];
 f.face([[-.005,.095,.039],[.005,.095,.039],[.005,-.115,.039],[-.005,-.115,.039]],mark);
 f.face([[-.005,-.115,.039],[.005,-.115,.039],[.009,-.125,.023],[-.001,-.125,.023]],mark);
 emitSpiceCrock(f,{x:.233,y:.045,z:0,r:.028,h:.062,bodyHex:'#3a4d5c',bandHex:'#c8b999',hasCork:false,hasLabel:false,seed:7});
 const p=t=>[.233+.037*t,.045+.02*t,.045+.153*t];
 f.rod(p(0),p(1),.0022,['linen','#ebc887'],6,.0007);
 for(const s of sides)for(let i=0;i<9;i++){
  const feather=(j,edge)=>{
   const t=.32+j*.073,pt=p(t),w=.014*s*edge*Math.sin(j*.345);
   return [pt[0]+w,pt[1]+w*.54+.0017*edge,pt[2]+Math.abs(w)*.84];
  };
  f.face([feather(i,0),feather(i+.984,0),feather(i+.97,1),feather(i+.039,1)],['linen',s>0?'#e9dfca':'#dacbb3']);
 }
}

function emitBrassWeightSet(a,x,y,z){
 const lf=a.frame(x,y,z,-.12);
 lf.box(0,0,0,.22,.095,.026,'walnut');
 if(a.detail<2)return;
 // 4 graduated turned brass scale weights with knobbed tops
 const specs=[[-.072,.022,.058],[-.022,.018,.048],[.024,.014,.038],[.064,.011,.030]];
 for(const [wx,wr,wh] of specs){
  lf.post(wx,0,.025,wh,wr,'brass',8,wr*.88);
  lf.post(wx,0,.025+wh,wh*.26,wr*.38,'brass',6,wr*.52);
 }
}

// ============================================================================
// WOODEN SPICE CHEST (Upper East Exchange Shelf)
// ============================================================================
function emitSpiceChest(a,x,y,z,yaw){
 const lf=a.frame(x,y,z,yaw);
 const w=.38,d=.21,h=.19;
 lf.box(0,0,0,w,d,h*.78,'walnut');
 lf.box(0,0,h*.77,w+.016,d+.016,h*.23,'oak');
 if(a.detail>1){
  // Brass front lockplate & corner straps
  lf.box(0,-d*.508,h*.64,.052,.010,.066,'brass');
  for(const sx of sides){
   lf.box(sx*(w*.502),-d*.502,.01,.026,.012,h*.74,'iron');
   lf.box(sx*(w*.504),0,h*.82,.010,d*.96,.024,'brass');
  }
 }
}

// ============================================================================
// FOLDED WOVEN MARKET CLOTH PARCEL (resting on stacked sacks)
// ============================================================================
function emitFoldedParcel(a,x,y,z,yaw){
 const lf=a.frame(x,y,z,yaw);
 const w=.24,d=.17,h=.068;
 if(a.detail===1){lf.box(0,0,0,w,d,h,['linen','#dcc8a2']);return}
 for(let l=0;l<2;l++){
  const z0=l*.034,hw=w*.5*(1-.04*l),hd=d*.5*(1-.04*l);
  const m=l?['linen','#2d5d61']:['linen','#ddcaa5'];
  const p0=[-hw,-hd,z0],p1=[hw,-hd,z0],p2=[hw,hd,z0],p3=[-hw,hd,z0];
  const q0=[-hw*.95,-hd*.95,z0+.032],q1=[hw*.95,-hd*.95,z0+.032],q2=[hw*.95,hd*.95,z0+.032],q3=[-hw*.95,hd*.95,z0+.032];
  lf.face([q0,q1,q2,q3],m,[[0,0],[w,0],[w,d],[0,d]]);
  lf.face([p0,p1,q1,q0],m,[[0,0],[w,0],[w,.032],[0,.032]]);
  lf.face([p1,p2,q2,q1],m,[[0,0],[d,0],[d,.032],[0,.032]]);
  lf.face([p2,p3,q3,q2],m,[[0,0],[w,0],[w,.032],[0,.032]]);
  lf.face([p3,p0,q0,q3],m,[[0,0],[d,0],[d,.032],[0,.032]]);
 }
 emitTwineTube(lf,[[0,-d*.51,.008],[0,-d*.51,h+.003],[0,d*.51,h+.003],[0,d*.51,.008]],.0048,CORD_DARK,3,false);
}

// ============================================================================
// 2. EXCHANGE COLONNADE SHELF & COUNTERTOP STOCK (inside inventory(a, 3, ...))
//    Lower shelf top: z = 1.807, y in [-0.653, -0.382] (in front of walnut backboard!)
//    Upper shelf top: z = 2.611, y in [-0.653, -0.382]
//    Countertop top:  z = 1.022, y in [-0.959, -0.382]
// ============================================================================
const Z_COUNTER=1.022;
const Z_LOW_SHELF=1.807;
const Z_TOP_SHELF=2.611;

export function marketExchangeStock(a,side){
 if(!a.detail)return;

 if(side<0){
  // -------------------------------------------------------------------------
  // WEST BAY (s = -1): Weighing Scales, Grain & Spice Exchange
  // -------------------------------------------------------------------------
  // A) Countertop flanking the existing brass balance scales (x in [-0.69, +0.69]):
  emitWeighingLedger(a,-1.13,-.65,Z_COUNTER);
  emitBrassWeightSet(a,-.83,-.79,Z_COUNTER);

  emitCooperedMeasure(a,.84,-.75,Z_COUNTER,{yaw:.32,r:.086,h:.148,fill:'oats',hasStrike:true});
  emitShelfOpenSack(a,{
   x:1.19,y:-.60,z:Z_COUNTER,yaw:-.26,
   h:.35,rx:.155,ry:.142,
   cloth:'bleached',stripe:'doubleRed',fill:'flour',hasScoop:true,seed:301
  });
  emitShelfTiedSack(a,{
   x:.96,y:-.48,z:Z_COUNTER,yaw:.28,
   h:.25,rx:.084,ry:.076,
   leanX:-.010,leanY:.008,neckTiltX:-.012,neckTiltY:.006,slump:1.05,
   cloth:'burlap',stripe:'singleRed',dust:.12,hasTag:false,seed:302
  });

  // B) Lower cedar shelf (z = 1.807, clear height 0.727 m, y in [-0.648, -0.386]):
  // Left: slumped indigo-striped hemp grain sack
  emitShelfTiedSack(a,{
   x:-1.15,y:-.515,z:Z_LOW_SHELF,yaw:.22,
   h:.56,rx:.162,ry:.116,
   leanX:.022,leanY:.012,neckTiltX:.018,neckTiltY:.010,slump:1.08,
   cloth:'hemp',stripe:'tripleIndigo',dust:.22,hasTag:true,seed:311
  });
  // Mid-left: two cross-stacked horizontal pillow sacks (breaks uniform vertical row!)
  emitShelfLyingSack(a,{
   x:-.67,y:-.518,z:Z_LOW_SHELF,yaw:.06,
   length:.44,width:.225,height:.142,
   cloth:'oatmeal',stripe:'bandRed',dust:.18,seed:312
  });
  emitShelfLyingSack(a,{
   x:-.66,y:-.514,z:Z_LOW_SHELF+.128,yaw:-.08,
   length:.40,width:.210,height:.132,drapeSag:.018,
   cloth:'burlap',stripe:'mossBand',dust:.14,seed:313
  });
  // Center (cleanly behind the brass scale beam y=-0.659, zero overlap!):
  // compact open golden-turmeric sack + pair of glazed stoneware spice crocks
  emitSpiceCrock(a,{x:-.29,y:-.50,z:Z_LOW_SHELF,yaw:.18,r:.070,h:.21,bodyHex:'#e5d9bf',bandHex:'#2b646c',seed:314});
  emitShelfOpenSack(a,{
   x:-.04,y:-.495,z:Z_LOW_SHELF,yaw:.10,
   h:.32,rx:.128,ry:.098,
   cloth:'flax',stripe:'bandOchre',fill:'turmeric',hasScoop:true,seed:315
  });
  emitSpiceCrock(a,{x:.21,y:-.49,z:Z_LOW_SHELF,yaw:-.24,r:.064,h:.18,bodyHex:'#e0d1b3',bandHex:'#8d4536',seed:316});
  // Mid-right: 3-compartment slatted cedar spice sample caddy + leaning linen pouch
  emitSlattedCaddy(a,{
   x:.60,y:-.515,z:Z_LOW_SHELF,yaw:-.04,
   w:.40,d:.215,h:.128,spices:['paprika','turmeric','herbs']
  });
  emitShelfTiedSack(a,{
   x:.90,y:-.51,z:Z_LOW_SHELF,yaw:-.30,
   h:.34,rx:.096,ry:.088,
   leanX:.018,leanY:.010,neckTiltX:.016,neckTiltY:.006,slump:1.06,
   cloth:'oatmeal',stripe:'singleRed',dust:.16,hasTag:false,seed:317
  });
  // Right: tall slumped bleached-linen flour sack with madder stripe & grade tag
  emitShelfTiedSack(a,{
   x:1.19,y:-.515,z:Z_LOW_SHELF,yaw:-.26,
   h:.58,rx:.160,ry:.116,
   leanX:-.024,leanY:.012,neckTiltX:-.020,neckTiltY:.010,slump:1.10,
   cloth:'bleached',stripe:'doubleRed',dust:.28,hasTag:true,seed:318
  });

  // C) Upper cedar shelf (z = 2.611): varied reserve stock breaking empty upper void
  emitShelfLyingSack(a,{
   x:-1.06,y:-.515,z:Z_TOP_SHELF,yaw:.05,
   length:.46,width:.225,height:.140,cloth:'flax',stripe:'doubleRed',dust:.16,seed:321
  });
  emitShelfLyingSack(a,{
   x:-1.04,y:-.512,z:Z_TOP_SHELF+.126,yaw:-.07,
   length:.41,width:.210,height:.130,drapeSag:.016,cloth:'hemp',stripe:'none',dust:.12,seed:322
  });
  emitSlattedCaddy(a,{x:-.40,y:-.515,z:Z_TOP_SHELF,yaw:.07,w:.42,d:.22,h:.155});
  emitCooperedMeasure(a,.22,-.515,Z_TOP_SHELF,{yaw:-.2,r:.092,h:.165,fill:'millet',hasStrike:false});
  emitSpiceCrock(a,{x:.52,y:-.51,z:Z_TOP_SHELF,yaw:.12,r:.078,h:.23,bodyHex:'#dfd2b6',bandHex:'#2d6169',seed:324});
  emitWillowBasket(a,{x:1.04,y:-.515,z:Z_TOP_SHELF,yaw:-.18,rx:.155,ry:.110,h:.155,fill:'beans',seed:325});
  return;
 }

 // --------------------------------------------------------------------------
 // EAST BAY (s = +1): Produce & Dry-Goods Exchange
 // (The counter carries four reduced lots sized to the clear shelf depth.)
 // --------------------------------------------------------------------------
 // A) Lower cedar shelf (z = 1.807, y in [-0.648, -0.386]):
 // Left: open rolled-cuff oats/barley sack with scoop
 emitShelfOpenSack(a,{
  x:-1.16,y:-.515,z:Z_LOW_SHELF,yaw:.20,
  h:.39,rx:.150,ry:.114,
  cloth:'bleached',stripe:'doubleRed',fill:'oats',hasScoop:true,seed:411
 });
 // Mid-left: tall slumped oatmeal-flax sack with moss band + small dark peppercorn pouch
 emitShelfTiedSack(a,{
  x:-.67,y:-.515,z:Z_LOW_SHELF,yaw:-.18,
  h:.55,rx:.158,ry:.115,
  leanX:-.020,leanY:.012,neckTiltX:-.018,neckTiltY:.010,slump:1.07,
  cloth:'oatmeal',stripe:'mossBand',dust:.20,hasTag:true,seed:412
 });
 emitShelfTiedSack(a,{
  x:-.35,y:-.53,z:Z_LOW_SHELF,yaw:.25,
  h:.29,rx:.088,ry:.080,
  leanX:.012,leanY:.008,neckTiltX:.010,neckTiltY:.006,slump:1.04,
  cloth:'burlap',stripe:'bandOchre',dust:.10,hasTag:false,seed:413
 });
 // Center: two stacked horizontal sacks + folded woven market cloth parcel on top
 emitShelfLyingSack(a,{
  x:.06,y:-.515,z:Z_LOW_SHELF,yaw:-.05,
  length:.46,width:.225,height:.142,cloth:'hemp',stripe:'singleRed',dust:.15,seed:414
 });
 emitShelfLyingSack(a,{
  x:.05,y:-.512,z:Z_LOW_SHELF+.128,yaw:.07,
  length:.41,width:.210,height:.132,drapeSag:.018,cloth:'bleached',stripe:'tripleIndigo',dust:.22,seed:415
 });
 emitFoldedParcel(a,.06,-.51,Z_LOW_SHELF+.252,-.12);
 // Mid-right: woven willow basket of dried legumes + pair of glazed stoneware crocks
 emitWillowBasket(a,{x:.62,y:-.515,z:Z_LOW_SHELF,yaw:.14,rx:.150,ry:.110,h:.150,fill:'lentils',seed:416});
 emitSpiceCrock(a,{x:.91,y:-.50,z:Z_LOW_SHELF,yaw:-.18,r:.072,h:.22,bodyHex:'#e7dcc4',bandHex:'#335370',seed:417});
 // Right: slumped burlap sack leaning subtly inward
 emitShelfTiedSack(a,{
  x:1.20,y:-.515,z:Z_LOW_SHELF,yaw:-.22,
  h:.52,rx:.154,ry:.114,
  leanX:-.022,leanY:.012,neckTiltX:-.018,neckTiltY:.008,slump:1.09,
  cloth:'burlap',stripe:'bandRed',dust:.16,hasTag:true,seed:418
 });

 // B) Upper cedar shelf (z = 2.611):
 emitWillowBasket(a,{x:-1.14,y:-.515,z:Z_TOP_SHELF,yaw:.16,rx:.148,ry:.108,h:.145,fill:'herbs',seed:421});
 emitShelfTiedSack(a,{
  x:-.64,y:-.515,z:Z_TOP_SHELF,yaw:.20,
  h:.46,rx:.145,ry:.110,
  leanX:.018,leanY:.010,neckTiltX:.016,neckTiltY:.008,slump:1.06,
  cloth:'flax',stripe:'mossBand',dust:.18,hasTag:false,seed:422
 });
 emitShelfLyingSack(a,{
  x:-.06,y:-.515,z:Z_TOP_SHELF,yaw:-.06,
  length:.44,width:.220,height:.138,cloth:'burlap',stripe:'bandOchre',dust:.14,seed:423
 });
 emitSpiceChest(a,.58,-.515,Z_TOP_SHELF,.04);
 emitSpiceCrock(a,{x:1.02,y:-.51,z:Z_TOP_SHELF,yaw:-.14,r:.082,h:.25,bodyHex:'#e3d5b7',bandHex:'#944b33',seed:425});
 emitSpiceCrock(a,{x:1.25,y:-.51,z:Z_TOP_SHELF,yaw:.22,r:.062,h:.175,bodyHex:'#e8dec6',bandHex:'#2f636a',seed:426});
}

// ============================================================================
// 3. EXCHANGE CENTRAL FRAMED WEIGHTS & TARIFF NOTICE BOARD
//    Mounted flush on the bare ochre plaster wall between West & East bays
//    (x_f in [-0.34, +0.34], ochre front wall y_f = +0.3125, z_f in [1.54, 2.30])
// ============================================================================
export function marketExchangeNotice(f){
 if(!f.detail)return;
 const b=f.frame(0,.308,1.54);
 for(const tz of [.11,.62])b.box(0,.001,tz,.574,.045,.042,'oak');
 const w=.68,h=.76,d=.036;
 // Pegged oak backing & dark walnut moulding frame
 b.box(0,-d*.5,0,w-.05,d*.55,h-.05,'oak');
 b.box(0,-d*.55,0,w,d,.052,'walnut');
 b.box(0,-d*.55,h-.052,w+.03,d+.014,.058,'walnut');
 for(const sx of sides)b.box(sx*(w*.5-.026),-d*.55,.048,.052,d,h-.096,'walnut');

 if(f.detail<2)return;
 // Two slightly staggered parchment tariff & measure sheets (2D metric linen UV!)
 const yFace=-d*.82;
 const sheet=(cx,cz,sw,sh,tint,seedOff)=>{
  const hw=sw*.5,hh=sh*.5;
  const uv=[[0,0],[sw,0],[sw,sh],[0,sh]];
  b.face([[cx-hw,yFace,cz-hh],[cx+hw,yFace,cz-hh],[cx+hw,yFace,cz+hh],[cx-hw,yFace,cz+hh]],['linen',tint],uv);
  tally((pts,m)=>b.face(pts.map(([u,v])=>[cx+sw*(u-.5),yFace-.0012,cz+sh*(v-.5)]),m),seedOff);
  // Brass top-corner tacks
  for(const tx of sides)b.box(cx+tx*(hw-.022),yFace-.003,cz+hh-.022,.014,.008,.014,'brass');
  if(seedOff===0){
   // Small crimson guild wax seal near bottom-right of primary tariff parchment
   const x=cx+hw*.42,h=cz-hh+.025;
   b.rod([x,yFace,h],[x,yFace-.006,h],.018,['linen','#8d2d1d'],15,.0155);
   b.rod([x,yFace-.005,h],[x,yFace-.008,h],.011,['linen','#bb4a24'],12,.009);
  }
 };
 sheet(-.13,.41,.26,.34,'#efe4cb',0);
 sheet(.14,.36,.24,.29,'#e7d9bc',1);
 // Subtle brass horizontal tally rail & small hanging slate tag at bottom
 b.rod([-.26,yFace-.006,.115],[.26,yFace-.006,.115],.008,'brass',6);
}

// ============================================================================
// 4. STALL REAR CABINET GROUNDED UNDERCARRIAGE & TUCKED RESERVE STORAGE
//    Fixes the floating rear cabinet (z=0.334) in plains_ochre_rear_fork990.jpg.
//    Strictly inside existing f.block(0, 1.058, w, 0.441) & beneath z = 0.334!
// ============================================================================
export function marketStallBack(f,w,slot=0,goods=0){
 if(!f.detail)return;
 const yC=1.052;
 const span=w-.24; // cleanly between corner oak posts at x = ±(w/2 - 0.097)
 const zShelf=.108;

 // Intermediate grounded oak support legs + basalt footing shoes
 const legXs=w>3.8?[-w*.185,w*.185]:[0];
 for(const lx of legXs){
  const gz=f.g(lx,yC)-.05;
  f.box(lx,yC,gz,.135,.135,.105-gz,'basalt');
  f.box(lx,yC,.095,.092,.092,.34-.095,'oak');
 }

 // Grounded lower oak cross-stretcher shelf connecting corner posts & intermediate legs
 f.box(0,yC,zShelf,span,.325,.028,'oak');
 if(f.detail>1){
  // Front & rear timber apron rails framing the lower shelf
  for(const sy of sides)f.box(0,yC+sy*.158,zShelf-.014,span,.028,.044,'walnut');

  const zTop=zShelf+.028; // 0.136 m -> clear height to cabinet underside (0.334 m) is 0.198 m!
  if(w>3.8){
   // Wide stalls (Ruby & Jade): tucked slatted crate, lying burlap sack, woven willow basket
   emitSlattedCaddy(f,{x:-w*.30,y:yC,z:zTop,yaw:.06*(slot?1:-1),w:.56,d:.26,h:.155});
   emitShelfLyingSack(f,{
    x:0,y:yC,z:zTop,yaw:(slot%2?1:-1)*.08,
    length:.54,width:.245,height:.162,
    cloth:slot===0?'burlap':'hemp',stripe:slot===0?'singleRed':'mossBand',dust:.14,seed:500+slot*11+goods
   });
   emitWillowBasket(f,{x:w*.30,y:yC,z:zTop,yaw:-.14,rx:.165,ry:.125,h:.160,fill:null,seed:520+slot});
  }else{
   // Compact stall (Ochre): tucked slatted crate left + lying reserve sack & basket right
   emitSlattedCaddy(f,{x:-w*.24,y:yC,z:zTop,yaw:.05,w:.54,d:.26,h:.155});
   emitShelfLyingSack(f,{
    x:w*.18,y:yC,z:zTop,yaw:-.07,
    length:.50,width:.240,height:.158,
    cloth:'oatmeal',stripe:'bandOchre',dust:.12,seed:531+goods
   });
   emitWillowBasket(f,{x:w*.37,y:yC,z:zTop,yaw:.12,rx:.140,ry:.118,h:.152,fill:null,seed:535});
  }
 }
}
