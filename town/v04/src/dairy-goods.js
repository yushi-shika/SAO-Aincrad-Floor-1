// The entrance faces -Y. The shopkeeper and the customer see one another
// across the empty part of the slab, 53 cm left of the centre line.
import {sweptStrap} from './storehouse-vessels-lathe.js';
import {revolveLit,curvedPlaque} from './dairy-lathe.js';
import {churnMat} from './dairy-board.js';
import {wheels} from './dairy-wheels.js';

const {sin,cos,exp,PI}=Math;
// G4-calibrated aged tinned steel, weathered pine-enamel, forged iron & brass.
const tin=['churn','#9ba49e'],edge=['churn','#5b615d'],bail=['iron','#434746'];
const brass=['brass','#b28b4e'],copper=['copper','#9d6942'],live=['churn','#3d685f'];
const pots=[
 // x, y, relative capacity scale, turn, enamel, trim
 [-1.949,.146,1.02,.28,tin,live],[-1.481,.206,.97,-.16,['churn','#3b6961'],tin],
 [-1.022,.121,1.075,.11,tin,live],[-1.692,-.215,.795,-.23,['churn','#cfc1a2'],live],
 [-1.276,-.219,.71,.18,['churn','#6e8587'],['churn','#a5844c']]
];
export const churnPositions=pots;

// Subtle localized hand-used dents on the cylindrical body & shoulder only
// (foot hoop and lid stay true so seating and seams remain watertight).
function churnWobble(id,s){
 const dents=[
  [[ -1.1, .21*s, -.0105, .36, .062*s], [ 1.65, .31*s, -.0085, .32, .055*s]],
  [[ -1.85, .17*s, -.0095, .34, .058*s], [ -.65, .29*s, -.0080, .30, .052*s]],
  [[ -1.42, .25*s, -.0110, .38, .065*s], [  .85, .15*s, -.0080, .30, .050*s]],
  [[ -1.25, .19*s, -.0090, .34, .052*s], [ 2.10, .28*s, -.0075, .32, .048*s]],
  [[ -1.70, .22*s, -.0095, .35, .046*s], [ -.55, .14*s, -.0070, .30, .044*s]]
 ][id%5];
 const envLo=.065*s,envHi=.455*s;
 return (a,z)=>{
  if(z<=envLo||z>=envHi)return 1;
  let d=0;
  for(const [a0,z0,amp,wa,wz] of dents){
   let da=a-a0;
   while(da>PI)da-=2*PI;
   while(da<-PI)da+=2*PI;
   d+=amp*exp(-((da/wa)**2)-((z-z0)/wz)**2);
  }
  return 1+d;
 };
}

function vessel(f,s,tone,band,id){
 // Rolled bottom seam, gently used cylindrical body, shoulder, rolled pouring
 // lip, separate domed lid, forged side ear-handles, lid toggle latches, and a
 // flush-embedded riveted brass/copper dairy plaque (zero floating decals).
 const fine=f.detail===2,n=fine?28:10;
 const wobble=fine?churnWobble(id,s):null;
 const shade=(a,z,_idx,rgb)=>{
  // Gentle circumferential wear & hand-rubbed patina.
  const m=.975+.028*sin(a+id*1.4)+.016*cos(2*a-id*.8+z*7);
  return [rgb[0]*m,rgb[1]*m,rgb[2]*m];
 };
 const lathe=rows=>revolveLit(
  f,
  rows.map(([r,z,m,c,sh])=>[r*s,z*s,m,c,sh]),
  n,.074*id,wobble,fine?shade:null
 );
 if(fine){
  lathe([
   [0,0,edge,1,.80],[.156,0,edge,1,.82],[.169,.004,edge,0,.85],[.17,.023,tin,0,.91],
   [.166,.032,tin,0,.92],[.161,.035,edge,1,.86],
   [.161,.067,tone,0,.96],[.164,.069,band,1,.98],[.164,.079,band,0,1.01],[.161,.081,band,1,.89],
   [.161,.155,tone,0,.99],[.161,.255,tone,0,1.00],[.161,.348,tone,0,.96],
   [.1635,.349,band,1,.98],[.1635,.355,band,0,1.01],[.161,.357,band,1,.89],
   [.161,.372,tone,0,.95],[.165,.375,tin,1,.98],[.165,.388,tin,0,1.02],[.16,.393,edge,1,.86],
   [.158,.411,tone,0,.96],[.15,.427,tone,0,.99],[.109,.472,tone,0,.98],[.099,.481,tone,0,.93],
   [.098,.49,tone,0,.94],[.098,.537,tone,0,.88],[.113,.54,band,1,.97],[.114,.548,band,0,1.01],[.109,.551,edge,1,.85],
   [.111,.553,edge,1,.89],[.111,.564,tin,0,1.00],[.102,.571,tone,0,.98],[.071,.576,tone,0,.99],
   [.063,.58,band,0,1.01],[.052,.58,band,0,1.00],[.047,.578,tone,0,.98],[0,.578,tone,0,1.00]
  ]);
 }else{
  lathe([
   [0,0,edge,1,.84],[.165,0,edge,1,.86],[.165,.029,edge,0,.92],[.161,.374,tone,0,.98],
   [.161,.403,band,1,.96],[.099,.48,tone,0,.98],[.099,.537,tone,0,.92],
   [.113,.563,tin,1,.98],[.054,.578,tone,0,.99],[0,.578,tone,0,1.00]
  ]);
 }

 // Lid bail handle seated cleanly into forged mounting lugs on the lid crown.
 const arm=(points,mat,w=.0085,d=.012)=>sweptStrap(f,points.map(([x,z])=>[x*s,0,z*s,w*s,d*s]),mat,fine?8:4,0);
 arm([[-.054,.570],[-.053,.606],[-.042,.618],[.042,.618],[.053,.606],[.054,.570]],bail,.006,.013);
 for(const side of [-1,1]){
  // Side ear handles anchored solidly into shoulder & neck walls (zero open ends).
  arm([
   [side*.144,.406],[side*.198,.424],[side*.212,.443],[side*.212,.486],
   [side*.200,.500],[side*.150,.501],[side*.090,.488]
  ],bail,.008,.011);
  if(!fine)continue;
  // Flush forged mounting lugs & lid handle brackets (embedded cleanly into wall).
  f.box(.054*side*s,0,.573*s,.028*s,.040*s,.009*s,bail);
  f.rod([side*.142*s,0,.406*s],[side*.162*s,0,.406*s],s*.020,bail,10);
  f.rod([side*.088*s,0,.488*s],[side*.105*s,0,.488*s],s*.018,bail,10);
  // Brass rivet caps on the mounting ears.
  f.ellipsoid(side*.161*s,0,.406*s,.005*s,.007*s,.007*s,brass,6,3);
  f.ellipsoid(side*.054*s,0,.582*s,.005*s,.006*s,.004*s,brass,6,3);
 }
 if(!fine)return;

 // Authentic lid retaining toggle latches (two opposing clasps on neck collar
 // to lid rim, angled +/-48 deg off the customer-facing front).
 for(const side of [-1,1]){
  const th=side*.82;
  const lf=f.frame(0,0,0,th);
  // Collar hinge ear embedded into neck at y = -r
  lf.box(0,-.106*s,.526*s,.019*s,.022*s,.018*s,bail);
  // Hinged brass toggle lever hugging the pouring lip up onto the lid rim
  lf.box(0,-.116*s,.525*s,.011*s,.009*s,.043*s,brass);
  // Lid catch hook seated solidly into lid shoulder
  lf.box(0,-.108*s,.559*s,.017*s,.019*s,.011*s,bail);
  // Pivot rivet pin
  lf.rod([-.012*s,-.117*s,.536*s],[.012*s,-.117*s,.536*s],.0032*s,brass,6);
 }

 // Solid flush-embedded curved dairy/capacity plaque (replaces floating teardrop).
 // Back face embeds 0.9mm INSIDE the churn wall radius (following the exact
 // dent wobble) so zero gap or floating seal edge can ever appear.
 const oval=id===1||id===3;
 const plaqueMat=id===1?copper:brass;
 const rimMat=id===4?copper:bail;
 const th0=[.04,-.06,.03,.05,-.04][id];
 const hw=(oval?.046:.056)*s,hh=(oval?.034:.037)*s,zMid=.224*s;
 curvedPlaque(f,{
  rWall:.161*s,zMid,halfW:hw,halfH:hh,
  thick:.0020*s,embed:.0010*s,bevel:.0024*s,
  theta0:th0,nu:12,nv:3,oval,wobble,mat:plaqueMat,rimMat
 });
 // Subtle dark stamped inner border & solid corner rivets seated directly on plaque.
 const rAt=(th,z)=>.161*s*(wobble?wobble(th-PI/2,z,-1):1);
 if(!oval){
  const rx=hw-.009*s,rz=hh-.008*s;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const th=th0+(sx*rx)/(.161*s),z=zMid+sz*rz;
   const rr=rAt(th,z)+.0019*s;
   f.ellipsoid(rr*sin(th),-rr*cos(th),z,.0034*s,.0034*s,.0034*s,bail,6,3);
  }
 }else{
  for(const sx of [-1,1]){
   const th=th0+(sx*(hw-.011*s))/(.161*s),z=zMid;
   const rr=rAt(th,z)+.0018*s;
   f.ellipsoid(rr*sin(th),-rr*cos(th),z,.0034*s,.0034*s,.0034*s,bail,6,3);
  }
 }
}

// Small tinned-iron & brass pint milk measure cup resting on the pressed linen
// mat beside the front churns (closed creamy interior, zero hollow cavity).
function milkMeasure(f){
 const fine=f.detail===2;
 const cream=['cheese','#f2e7cc'];
 revolveLit(f,[
  [0,0,edge,1,.82],
  [.046,0,edge,1,.84],
  [.048,.006,edge,0,.90],
  [.047,.014,tin,0,.94],
  [.042,.094,tin,0,1.00],
  [.045,.099,brass,1,1.02],
  [.045,.106,brass,0,1.04],
  [.040,.108,brass,1,.96],
  [.038,.093,tin,1,.88],
  [.037,.093,cream,1,.98],
  [.018,.094,cream,0,1.01],
  [0,.094,cream,0,1.02]
 ],fine?20:10,.4);
 if(!fine)return;
 // Curved forged side pouring handle embedded cleanly into cup wall.
 sweptStrap(f,[
  [.039,0,.095,.004,.006],[.064,0,.090,.004,.006],[.072,0,.064,.004,.006],
  [.066,0,.034,.004,.006],[.043,0,.022,.004,.006]
 ],bail,6,0);
}

// Stave-and-panel dairy counter cabinetry under the overhanging limestone slab.
// Shopkeeper side (s=+1) keeps hinged cupboard doors; customer side (s=-1)
// presents solid Guild-Hall-grade recessed wainscot panelling, iron corner
// straps, oak slab corbels, and a grounded basalt kick-plinth — staying
// strictly behind y=-0.456 so the night-time closing cloth has >=22mm clearance.
export function dairyFront(k){
 const stave=['wood','#7a593b'],teal=['wood','#3d655c'],inset=['wood','#315049'];
 const fine=k.detail===2;
 // Continuous grounded basalt kick-plinth under front and back rails so the
 // counter sits solidly on the sloped pasture with zero bottom air gap.
 let minGround=0;
 for(const x of [-2.16,-1.08,0,1.08,2.16]){
  for(const y of [-.42,.42])minGround=Math.min(minGround,k.g(x,y));
 }
 for(const s of [-1,1]){
  k.box(0,s*.416,minGround-.12,4.34,.076,.066-(minGround-.12),'basalt');
  k.box(0,s*.425,.723,4.393,.058,.109,stave);
  k.box(0,s*.425,.06,4.4,.059,.112,'oak');
  for(let i=-2;i<=2;i++){
   k.box(i*1.071,s*.432,.093,.088,.048,.652,stave);
   // Carved oak slab-support corbels tucked under the limestone overhang
   // (front edge at y = -0.455, well clear of the closing towel drape).
   if(fine&&s===-1){
    k.box(i*1.071,-.437,.782,.096,.038,.097,'oak');
    k.box(i*1.071,-.441,.832,.112,.030,.047,stave);
   }
  }
  for(let i=0;i<4;i++){
   const a=k.frame((i-1.5)*1.071,.429*s,.171,s===1?PI:0);
   a.box(0,0,0,.97,.036,.518,teal);
   if(!fine)continue;
   // Stepped perimeter stiles and rails framing the recessed panel.
   for(const t of [-1,1]){
    a.box(.422*t,-.016,.019,.088,.030,.48,teal);
    a.box(0,-.018,.205+.202*t,.756,.028,.112,teal);
   }
   for(let j=-2;j<=2;j++)a.box(.149*j,-.013,.117,.141,.018,.277,inset);
   if(s===1){
    // Shopkeeper side: functional cupboard doors with iron hinges & brass knobs.
    const side=i%2?-1:1;
    for(const t of [-1,1]){
     const z=.26+.174*t;
     a.box(side*.444,-.034,z,.145,.018,.028,'iron');
     a.post(side*.49,-.044,z-.035,.07,.012,'brass',8);
     a.rod([side*.401,-.038,z],[side*.401,-.048,z],.008,'brass',6);
    }
    a.rod([-side*.419,-.029,.278],[-side*.419,-.053,.278],.012,'iron',8);
    a.ellipsoid(-side*.419,-.057,.278,.024,.018,.024,'brass',10,6);
   }else{
    // Customer side: architectural oak wainscot moulding & flush iron corner
    // brackets with brass studs (zero customer-facing doors/knobs; max y=-0.455).
    for(const t of [-1,1]){
     a.box(0,-.022,.108+.290*t,.748,.012,.020,stave);
     for(const sx of [-1,1]){
      const z=.258+.170*t;
      a.box(sx*.412,-.023,z,.092,.008,.024,'iron');
      a.ellipsoid(sx*.434,-.026,z,.007,.005,.007,'brass',6,3);
     }
    }
   }
  }
 }
 for(const t of [-1,1])for(const x of [-2.16,2.16]){
  const y=.395*t,bottom=k.g(x,y);
  k.box(x,y,bottom-.133,.114,.115,.93-bottom,stave);
  k.box(x,y,bottom-.125,.137,.14,.217,'basalt');
 }
}

const dipperPos=[-.96,-.255,.052];

export function dairyGoods(f){
 if(!f.detail){
  // At the last blend a churn spans two pixels at 1080p. Keep each
  // silhouette on the counter, within the same opening-hours mask.
  for(const [x,y,s,,tone,band] of pots){
   f.post(x,y,0,.412*s,.16*s,tone,5);
   f.post(x,y,.412*s,.162*s,.16*s,band,5,.101*s);
  }
  wheels(f.frame(1.066,-.015,0));
  return;
 }
 churnMat(f,pots,[dipperPos]);
 for(const [i,[x,y,s,a,tone,band]] of pots.entries())vessel(f.frame(x,y,.0015,a),s,tone,band,i);
 milkMeasure(f.frame(dipperPos[0],dipperPos[1],.0015,-.55));
 wheels(f.frame(1.066,-.015,0));
}
