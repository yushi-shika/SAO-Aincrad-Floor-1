// Two hulls from the same yard. The eastern boat is clinker-built with a
// rising stem. The forest ferry has a full flat floor, blunt ends and a tilt.
import {colors as C,seat,grade,sides,quarter,lod,line,hoop,lathe,coil,sag,strip,point,bench,jug,hamper,sunset} from './watermarks-kit.js';
const {PI,sin,cos,abs,max,min,hypot}=Math;
const lead=['wood','#547575'],tarred=['wood','#493930'],enamel=['wood','#e1c284'];
const oakum=['rope','#766041'],slipPaint=['wood','#8b3d30'];

// An oar can lean in its rack, lie across the thwarts, or rest on its
// edge in a pair of crutches. Its waist and the shaped spine are continuous.
function oar(k,a,b,w,m,roll=0){
 const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
 const l=hypot(dx,dy,dz),r=hypot(dx,dz)||1;
 const p=(t,u=0,v=0)=>{
  const U=cos(roll)*u-sin(roll)*v,V=sin(roll)*u+cos(roll)*v;
  return [x+t*dx+dz/r*U-dy*dx/(r*l)*V,y+t*dy+r/l*V,z+t*dz-dx/r*U-dy*dz/(r*l)*V];
 };
 if(!k.detail){
  k.beam(a,p(.733),.078,.066,C.ash);
  k.face([p(.683,-.058),p(.981,-w),p(1,w),p(.683,.058)],m);return;
 }
 k.rod(a,p(.721),.041,C.ash,k.detail===2?9:5,.047);
 const profile=k.detail===2?
  [[.643,.156],[.704,.243,C.ash],[.729,.484,C.pine],[.766,.741,m],[.815,.895,m],
   [.864,.958,m],[.88,.971,enamel],[.894,.99,m],[.915,1,enamel],[.955,.991,m],[.99,.87,m],[1,.578,tarred]]:
  [[.68,.21],[.78,.786,m],[.915,1,m],[1,.721,m]];
 for(let i=1;i<profile.length;i++){
  const [t,u]=profile[i-1],[f,v,mat]=profile[i];
  const spine=h=>.014+.036*(1-h)/.357;
  for(const s of sides){
   const A=p(t,s*u*w),B=p(f,s*v*w);
   for(const g of sides)strip(k,A,B,p(f,0,g*spine(f)),p(t,0,g*spine(t)),mat);
  }
 }
 if(k.detail<2)return;
 k.rod(p(-.002),p(.027),.059,C.bark,9,.048);
 k.rod(p(.267),p(.372),.053,C.tar,10);
 for(const t of [.055,.254,.271,.358,.379,.564,.605,.622]){
  k.rod(p(t),p(t+.009),.056,t>.52?m:C.hemp,9);
 }
 // The two ridges meet at a narrow forged toe cap.
 const end=profile.at(-1)[1]*w;
 k.face([p(1,end),p(1,0,.014),p(1,-end),p(1,0,-.014)],C.iron);
}

function yardBoat(k,ferry){
 const fine=k.detail===2,L=ferry?3.164:3.352,W=ferry?1.14:1.162;
 const beam=t=>W*(ferry?1-.29*t**4:1-(t<0?.599:.764)*t*t-.191*t**4);
 const rocker=t=>(t>0?(ferry?.27:.525):(ferry?.234:.317))*t**4;
 const breadth=(t,f)=>beam(t)*(ferry?.809+.191*f:.399+.601*sin(f*1.518));
 const height=(t,f)=>rocker(t)+(ferry?.778:.897)*f+(ferry?.016:.137)*f*t*t;
 const hull=(t,f,s,extra=0)=>[
  L*t+(t>0?(ferry?.19:.332):-.11)*f*t**4,
  s*(breadth(t,f)+extra*min(1,beam(t)*3.4)),height(t,f)];
 // Keep a real cradle under a level keel. At a sloping shore the lake end
 // can be appreciably taller than the land end.
 let base=-Infinity;
 for(let i=-6;i<=6;i++){
  const t=i/6;
  for(const s of [-1,0,1])base=max(base,k.g(L*t,breadth(t,0)*s)-rocker(t));
 }
 base+=ferry?.215:.373;
 const f=k.frame(0,0,base),n=lod(k,6,12,28),rows=lod(k,2,4,8);
 for(let i=-3;i<=3;i++){
  const a=(i-.5)/3.5,b=(i+.5)/3.5,t=i/3.5;
  const len=L*(b-a),x=t*L+(i===3?(ferry?.114:.225):i===-3?-.072:0);
  f.block(x,0,len+(abs(i)===3?.41:.016),beam(t)*2+.062);
 }
 for(let j=0;j<n;j++){
  const t=2*j/n-1,v=2*(j+1)/n-1;
  strip(f,hull(t,0,-1),hull(v,0,-1),hull(v,0,1),hull(t,0,1),tarred);
  for(const s of sides){
   for(let i=0;i<rows;i++){
    const a=i/rows,b=(i+1)/rows;
    const band=ferry?[tarred,C.old,C.oak,C.drift,C.drift,C.bark,slipPaint,enamel]:[tarred,C.bark,C.oak,C.pine,C.ash,C.lake,C.paint,C.lake];
    const m=fine?band[i]:!k.detail?(i?(ferry?slipPaint:C.lake):C.oak):band[2*i+1];
    const A=hull(t,a,s,.02),B=hull(v,a,s,.02),D=hull(t,b,s),E=hull(v,b,s);
    strip(f,A,B,E,D,m);
    if(!fine)continue;
    // Lapped lower edge, seal, backs of strakes, clinched copper nails.
    strip(f,A,B,hull(v,a,s,-.044),hull(t,a,s,-.044),C.tar);
    strip(f,hull(t,a,s,-.049),hull(v,a,s,-.049),hull(v,b,s,-.044),hull(t,b,s,-.044),i===7?C.oak:i%2?C.pine:C.ash);
    if(j%2===1&&i>0){
     const T=point(A,D,.19);
     f.rod([T[0],T[1]-.007*s,T[2]],[T[0],T[1]+.014*s,T[2]],.015,C.brown,6,.013);
    }
   }
   if(!k.detail)continue;
   const a=hull(t,1,s,-.012),b=hull(v,1,s,-.012);
   f.beam(a,b,.121,.089,ferry?C.old:C.bark);
   if(fine){
    f.beam([a[0],a[1],a[2]+.038],[b[0],b[1],b[2]+.038],.086,.019,enamel);
    f.beam(hull(t,.89,s,.021),hull(v,.89,s,.021),.027,.041,ferry?C.deep:enamel);
    if(!ferry)f.beam(hull(t,.594,s,.021),hull(v,.594,s,.021),.023,.038,C.brick);
   }
  }
  if(k.detail)f.beam([L*t,0,rocker(t)-.028],[L*v,0,rocker(v)-.028],.143,.116,C.bark);
 }
 for(const s of sides){
  const t=s;
  for(let i=0;i<rows;i++){
   const a=i/rows,b=(i+1)/rows;
   strip(f,hull(t,a,-1,.02),hull(t,a,1,.02),hull(t,b,1,.01),hull(t,b,-1,.01),i===rows-1?C.bark:C.pine);
  }
  if(!k.detail)continue;
  f.beam(hull(t,1,-1),hull(t,1,1),.122,.11,C.old);
  if(!ferry&&s===1){
   const p=[[L,0,.446],[L+.145,0,.913],[L+.343,0,1.491],[L+.448,0,1.789],[L+.434,0,1.951],[L+.353,0,2.013]];
   for(let j=1;j<p.length;j++)f.beam(p[j-1],p[j],.151,.152,j===3?C.brick:C.oak);
   if(fine)for(const side of sides)f.rod([L+.432,.071*side,1.875],[L+.432,.094*side,1.875],.061,C.brass,9);
  }
 }
 if(k.detail){
  // Split bent ribs run from the keelson out to the inner rail.
  if(fine)for(let i=-6;i<=6;i++)for(const s of sides){
   const t=i/7;
   const p=[[L*t,0,rocker(t)+.069]];
   for(let j=0;j<=6;j++){
    const a=hull(t,j/6,s,-.089);
    a[2]+=.038-.061*j/6;p.push(a);
   }
   for(let j=1;j<p.length;j++)f.beam(p[j-1],p[j],.076,.074,i===3?C.ash:C.old);
  }
  for(const t of (ferry?[-.72,-.292,.392,.713]:[-.624,-.126,.487])){
   const side=breadth(t,ferry?.651:.711)-.01,z=height(t,ferry?.651:.711);
   f.box(L*t,0,z,.351,side*2,.091,t>0?C.pine:C.ash);
   if(fine)for(const s of sides){
    f.box(L*t,s*(side-.067),z-.108,.495,.104,.12,C.oak);
    for(const a of sides)f.post(L*t+.097*a,s*(side-.121),z+.088,.017,.021,C.iron,6);
   }
  }
  for(let j=-2;j<=2;j++)f.box(0,j*.202,.129,ferry?5.17:4.044,.192,.056,j%2?C.oak:C.pine);
  // Separate brass-lined thole sockets, open from above.
  for(const s of sides){
   const y=s*(beam(.17)-.011),z=height(.17,1);
   f.box(.17*L,y,z,.327,.133,.064,C.brown);
   for(const a of sides)f.post(.17*L+a*.112,y,z+.051,.187,.026,C.brass,7);
  }
 }
 for(const t of [-.591,.528]){
  const x=L*t,u=rocker(t),l=W+.298;
  k.block(x,0,.299,2*l);
  if(!k.detail){
   const g=grade(f,x,0,.332,2*l)[0];
   f.box(x,0,g-.114,.277,2*l-.371,u-g+.204,C.old);
  }
  if(k.detail){
   // Pads are sunk separately to avoid bridging a hummock with a loose prop.
   for(const s of sides){
    const y=l*.797*s,h=grade(f,x,y,.415,.422)[0];
    f.box(x,y,h-.087,.408,.427,u-h-.036,C.darkStone);
    f.beam([x,s*l*.837,u-.084],hull(t,.423,s,-.026),.151,.138,C.oak);
    if(fine)f.box(x,y,u-.19,.47,.39,.097,C.old);
   }
  }
  f.rod([x,-l,u-.201],[x,l,u-.201],.135,C.old,lod(k,4,7,12));
  if(fine)for(const s of sides)f.rod([x,s*(l-.089),u-.201],[x,s*(l-.014),u-.201],.15,C.iron,10);
 }
 // Cargo rests on the actual seat timber, including the rise at each end.
 return {f,top:t=>height(t,ferry?.651:.711)+.091};
}

// A bank of oars leaning on a low notched rest. The painted repairs stop at
// different heights. This shape reads from along the bank or across the inlet.
function rack(k){
 const xs=[-1.244,-.662,-.064,.461,1.124];
 const tips=[2.876,3.585,4.21,3.819,3.223];
 for(const s of sides){
  const x=1.68*s;
  for(const t of sides){
   const y=.605*t;
   k.beam([x,y,k.g(x,y)-.092],[x,.096*t,2.039],.141,.151,C.old);
  }
  k.block(x,0,.218,1.362);
  if(k.detail){
   k.box(x,.02,1.612,.24,.536,.237,C.iron);
   for(let j=0;j<(k.detail===2?4:1);j++)k.box(x,0,1.815+.041*j,.164,.354,.032,C.cord);
  }
 }
 k.block(0,0,3.271,.694);
 k.box(0,.062,1.673,3.884,.154,.156,C.oak);
 k.box(0,-.131,.227,3.483,.131,.161,C.bark);
 k.box(0,-.349,.204,3.402,.077,.117,C.old);
 for(let i=0;i<5;i++){
  const x=xs[i],y=-.246;
  oar(k,[x,y,k.g(x,y)-.014],[x*1.407,.197,tips[i]],i===1?.23:.201,[C.brick,C.lake,C.brick,C.paint,C.ash][i],.398*sin(i*4.44));
  if(k.detail)for(const s of sides)k.rod([x*1.202+s*.108,.1,1.727],[x*1.202+s*.108,-.354,1.795],.027,C.pine,6);
 }
 if(k.detail===2){
  for(let i=0;i<4;i++)hoop(k,-1.591,-.306-.036*i,1.377,.201,.396+i*.051,.021,i===3?C.hemp:C.barkCord,'y',20);
  k.rod([-1.604,-.04,1.751],[-1.604,-.546,1.841],.042,C.bark,7);
 }
}

function caulking(k){
 const board=bench(k,2.447,.826,.719,C.drift);
 k.circle(1.589,.143,.398);
 if(!k.detail)return;
 // An open pitch kettle, oakum, wooden caulking mallet and a new plug strip.
 const p=board.frame(-.835,.106,0);
 lathe(p,0,0,0,[[0,.172],[.088,.237,C.iron],[.289,.248,C.iron],[.32,.27,C.brown],
  [.348,.264,C.iron],[.346,.208,C.iron],[.282,.205,C.tar],[.282,0,C.pitch]],k.detail===2?16:8);
 board.rod([.118,.207,.063],[.568,-.209,.062],.037,C.ash,9);
 board.rod([.021,.101,.078],[.237,.324,.078],.077,C.bark,10);
 if(k.detail===2){
  line(p,Array.from({length:15},(_,i)=>[.257*cos(PI*i/14),-.128*sin(PI*i/14),.218+.34*sin(PI*i/14)]),.015,C.iron,5);
  p.rod([-.103,.034,.254],[.267,-.041,.72],.033,C.pine,8);
  coil(board,.876,.073,0,.247,5,.021,oakum);
  board.box(-.079,-.257,.008,.61,.116,.046,C.ash,.089);
  for(let i=0;i<7;i++)board.post(-.322+i*.075,-.235-i*.006,.054,.043,.018,C.old,6,.021);
  for(const s of sides)board.rod([.13+s*.069,.21+s*.073,.078],[.13+s*.089,.21+s*.094,.078],.081,C.iron,10);
  // The lead line lies against a rule across the front of the bench.
  board.box(.059,-.422,-.154,2.06,.039,.118,C.lake);
  for(let i=-9;i<=10;i++){
   const x=i*.1;
   board.box(x,-.447,-.098-(i%2?.029:.057),.012,.012,i%2?.029:.057,i===4?C.brick:C.salt);
   if(i%2===0)board.ellipsoid(x,-.478,-.203,.028,.024,.028,i===4?C.red:C.cord,7,3);
  }
  for(const x of [-.951,1.01])board.rod([x,-.384,-.196],[x,-.513,-.196],.022,C.brass,7);
  line(board,[[-.953,-.447,-.439],[-.95,-.478,-.203],[1.014,-.478,-.203],[1.051,-.478,-.431]],.014,C.hemp,6);
  lathe(board,1.051,-.478,-.564,[[0,0],[.027,.064,C.brass],[.051,.064,C.brown],[.148,.025,C.brown],[.151,0,C.iron]],9);
  sunset(board,-1.123,-.414,-.053,.056,C.brick,C.salt);
  const b=seat(k,1.589,.143);
  hamper(b,0,0,-.047,.36,.512);
 }
}

export function oars(k){
 const turn=-.537;
 const b=seat(k,-1.91,1.331,turn);
 const {f,top}=yardBoat(b,false);
 if(k.detail){
  oar(f,[-2.428,-.491,top(-.624)+.045],[1.888,.403,top(.487)+.017],.195,C.brick,quarter);
  if(k.detail===2){
   coil(f,1.635,-.119,top(.487),.156,4,.014);
   jug(f,-2.085,.223,top(-.624),.129,.267,C.green);
   f.rod([-.462,-1.135,.559],[-.462,-1.187,.559],.069,C.deep,16);
   sunset(f,-.462,-1.19,.557,.061,C.rim,C.salt);
   // A splint fitted while the paint cures: fresh timber with a row of plugs.
   for(let i=0;i<6;i++){
    const x=-.879+i*.167,y=-1.133+.058*x*x;
    f.box(x,y,.491,.176,.084,.151,C.ash,-.102*x);
    f.rod([x,y-.034,.559],[x,y-.058,.559],.021,C.brown,6);
   }
  }
 }
 rack(seat(k,4.526,1.375,.304));
 caulking(seat(k,2.919,-2.418,-.468));
}
// Bent willow hoops and a rolled rain curtain, lashed to the frame of the
// ferry. The two ends are open and its passenger thwarts remain visible.
function tilt(f){
 const n=lod(f,6,12,24),m=lod(f,4,6,20),fine=f.detail===2;
 const cabin=(t,s,offset=0)=>{
  const x=-2.293+2.972*t,a=PI*s;
  const wrinkle=sin(t*4*PI)**2;
  const r=1.053-.082*(1-t)**4+offset-.052*wrinkle;
  return [x,r*cos(a),1.214+.057*(1-t)**3+(r+.196)*sin(a)-.051*wrinkle+.017*sin(5*a)*sin(11*t)];
 };
 for(let i=0;i<m;i++){
  const a=i/m,b=(i+1)/m;
  for(let j=0;j<n;j++){
   const c=j/n,d=(j+1)/n;
   const trim=j===0||j===n-1;
   const seam=fine&&(i===0||i===m-1||i===5);
   const mat=trim?C.night:seam?C.ochre:((i+.5)/m<.25||(i+.5)/m>=.75)?C.red:C.flax;
   strip(f,cabin(a,c),cabin(b,c),cabin(b,d),cabin(a,d),mat);
  }
 }
 for(const t of [0,.25,.5,.75,1]){
  if(!f.detail&&t%1)continue;
  const a=cabin(t,0);
  for(const s of sides){
   const y=s*(a[1]-.034);
   f.rod([a[0],y,.731],[a[0],y,a[2]+.04],.042,C.old,fine?8:4);
  }
  if(!f.detail)continue;
  line(f,Array.from({length:n+1},(_,j)=>cabin(t,j/n,-.035)),.041,C.bark,fine?6:4);
  if(fine){
   line(f,Array.from({length:n+1},(_,j)=>cabin(t,j/n,.012)),.012,C.cord,5);
   for(const s of sides){
    const y=s*(a[1]-.034),v=a[2];
    for(let j=0;j<4;j++)f.post(a[0],y,v-.177+.027*j,.026,.054,C.hemp,7);
    line(f,[[a[0]-.048,y+.046*s,v],[a[0]+.042,y+.033*s,.876],[a[0]+.032,y-.056*s,.856]],.024,C.cord,5);
   }
  }
 }
 if(!f.detail)return;
 for(const s of sides){
  const y=s*1.052;
  f.rod([-2.386,y,1.183],[.741,y,1.183],.068,C.red,10);
  if(fine){
   for(let j=0;j<6;j++)hoop(f,-2.203+j*.536,y,1.183,.073,.073,.012,C.hemp,'x',8);
   for(let j=0;j<5;j++){
    const x=-2.186+j*.532;
    f.face([[x,y*1.025,1.168],[x+.48,y*1.025,1.168],[x+.234,y*1.02,1.043]],j===4?C.cloud:C.ochre);
   }
  }
 }
}

function shoreLine(f){
 // Bow and stern are longitudinal X in this frame. The hauled end is
 // behind the stern, with a short dip in the line on the landward side.
 const x=-4.991,y=.518,low=grade(f,x,y,.727,.77)[0],z=f.g(x,y)+.967;
 f.circle(x,y,.394);
 f.block(-4.107,.467,1.611,.189,.076);
 f.post(x,y,low-.187,z-low+.187,.231,C.old,lod(f,4,8,13),.207);
 const bit=[-3.144,.402,1.361];
 f.post(bit[0],bit[1],.767,.698,.072,C.oak,f.detail?8:3);
 if(!f.detail){
  f.rod([x,y,z-.316],bit,.041,C.hemp,3);return;
 }
 f.post(x,y,low-.105,.447,.352,C.darkStone,9,.296);
 f.post(x,y,z-.141,.102,.228,C.redIron,12);
 f.rod([x,y-.476,z-.227],[x,y+.476,z-.227],.061,C.bark,8);
 f.post(bit[0],bit[1],1.374,.043,.099,C.brass,9);
 sag(f,[x,y,z-.316],bit,.037,.215,C.cord);
 if(f.detail===2){
  for(let i=0;i<4;i++)hoop(f,x,y,z-.309-i*.073,.248,.248,.036,C.hemp,'z',16);
  for(let i=0;i<3;i++)hoop(f,...[bit[0],bit[1],bit[2]-.051*i],.094,.094,.023,C.hemp,'z',11);
  for(let i=0;i<3;i++)hoop(f,x-.011,y+.332+i*.04,z-.582,.133,.369-i*.029,.021,C.cord,'y',16);
 }
}

export function ferry(k){
 const b=seat(k,-1.33,6.351,-1.465);
 const {f,top}=yardBoat(b,true);
 tilt(f);shoreLine(f);
 if(k.detail){
  oar(f,[-2.77,-.705,top(-.72)+.042],[2.861,-.417,top(.713)+.026],.216,C.lake,quarter);
  if(k.detail===2){
   hamper(f,1.748,.294,.185,.293,.581,true,oakum);
   jug(f,1.25,.323,top(.392),.141,.317,C.brass);
   coil(f,2.25,.189,top(.713),.148,4,.014,C.cord);
  }
 }
 // Packs wait on the dry side. The cask sling forms a continuous loop
 // below the two handles. No platform blocks the view out from the bench.
 const a=seat(k,2.415,.484,.365);
 const rest=bench(a,2.688,1.04,.661,C.old);
 a.circle(-1.735,.138,.416);
 if(!k.detail){
  rest.post(.632,0,0,.885,.369,C.oak,6);
  rest.post(-.62,.041,0,.607,.351,C.hemp,6);
  return;
 }
 const c=rest.frame(.632,0,0);
 const n=k.detail===2?16:8;
 lathe(c,0,0,0,[[0,.312],[.084,.343,C.bark],[.42,.39,C.oak],[.82,.348,C.pine],[.884,.313,C.old],[.882,0,C.pine]],n);
 for(const [h,r] of [[.112,.36],[.356,.398],[.717,.377],[.82,.347]])c.post(0,0,h,.041,r,C.iron,n);
 hamper(rest,-.62,.041,.007,.407,.607);
 jug(a,-1.735,.138,a.g(-1.735,.138)-.047,.281,.725,lead);
 if(k.detail===2){
  for(const s of sides){
   line(c,[[s*.29,-.19,.005],[s*.386,-.147,.449],[s*.286,-.18,.811],[s*.231,-.139,.956],
    [s*.193,0,1.098],[s*.231,.149,.956],[s*.286,.18,.808],[s*.386,.147,.449],[s*.29,.19,.005]],.024,C.hemp,6);
  }
  for(let i=0;i<8;i++)line(c,[[.313*cos(i*PI/4),.313*sin(i*PI/4),0],[.39*cos(i*PI/4),.39*sin(i*PI/4),.406],[.313*cos(i*PI/4),.313*sin(i*PI/4),.88]],.008,tarred,4);
  rest.rod([-.62,-.302,.422],[-.62,-.389,.422],.13,C.deep,16);
  sunset(rest,-.62,-.393,.416,.109,C.ochre,C.salt);
 }
}
