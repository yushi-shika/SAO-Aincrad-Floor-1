// The tower's western service road. The projecting gallery and its first
// basalt string-course are the original packed tower, measured at the
// meridian of the downpipe. Its mouth is 10.09 m behind the site centre.
import {c,tau,sides,seat,bed,foot,cobbles,grade,cover,lantern,vine,drum,lathe,hoop,line,random,strip} from './rimwork-kit.js';
import {sag,coil,bench} from './watermarks-kit.js';
import {verdigrisFishHull} from './open-nozzles.js';
const {sin,cos,PI}=Math;
const brass=c.brass,sea=c.patina,black=c.iron,green=c.deep;
const ironstone=['basalt','#666760'],salt=['limestone','#c5b894'],chalk=['marble','#ecdbb6'];
const current=['water','#37757b'];
const facets=[c.darkStone,ironstone,c.dust,ironstone,c.dust];

// Mason's drinking bowl. Individually tapered voussoirs have a buried
// underside and a narrower projecting cap. The overflow sits below it.
function pool(k,R,h){
 const n=k.detail===2?24:k.detail?16:10;
 const s=grade(k,0,0,2*R,2*R)[0]-.117;
 k.circle(0,0,R);
 const base=[[s,0],[s,R,ironstone],[.27,R,c.darkStone],[.314,R-.048,salt],
  [.337,R-.159,c.dust],[h-.16,R-.159,ironstone],[h-.16,R-.035,c.dust],
  [h,R-.035,salt],[h,R-.364,chalk],[h-.182,R-.387,c.dust],[h-.182,0,current]];
 lathe(k,0,0,0,base,n);
 if(k.detail<2)return;
 for(let i=0;i<n;i++){
  const a=tau*i/n+.003,b=tau*(i+1)/n-.003;
  const p=(t,r,z)=>[r*cos(t),r*sin(t),z];
  k.face([p(a,R-.138,.358),p(b,R-.138,.358),p(b,R-.138,h-.18),p(a,R-.138,h-.18)],facets[i%5]);
  k.face([p(a,R-.027,h+.006),p(b,R-.027,h+.006),p(b,R-.364,h+.006),p(a,R-.364,h+.006)],i%5===1?c.lime:salt);
  if(i%4===1){
   const t=(a+b)/2,z=(h+.175)*.5;
   k.rod(p(t,R-.181,z),p(t,R-.083,z),.131,c.bronze,8,.117);
   k.rod(p(t,R-.083,z),p(t,R-.071,z),.083,green,8,.063);
  }
 }
}
// Hollow copper elbows and the forged flanges of the tower drain.
function collar(k,x,y,z,r){
 if(!k.detail)return;
 lathe(k,x,y,z,[[-.118,r],[-.091,r+.055,c.bronze],[-.052,r+.063,brass],
  [.061,r+.069,green],[.09,r+.052,brass],[.118,r,c.bronze]],k.detail===2?16:8);
 if(k.detail!==2)return;
 for(let i=0;i<8;i++){
  const u=sin(i*PI/4),v=cos(i*PI/4);
  k.rod([x+u*r,y+v*r,z],[x+u*(r+.088),y+v*(r+.088),z],.026,c.bronze,6,.032);
 }
}
function spout(k){
 k.course?.('verdigris');
 // A cast river fish, mouth pierced through to the feed. Fins, scales,
 // sockets and separate folded lips can be inspected from beside the bowl.
 verdigrisFishHull(k);
 for(const s of sides){
  k.face([[0,.409,0],[0,.837,.317*s],[0,.731,.076*s],[0,.804,0]],c.bronze);
  k.face([[s*.219,-.295,-.073],[s*.516,.196,-.146],[s*.132,.105,.017]],sea);
  k.face([[s*.219,-.295,-.073],[s*.516,.196,-.146],[s*.344,.08,-.212]],c.bronze);
  if(k.detail===2){
   k.ellipsoid(s*.234,-.532,.083,.077,.093,.094,brass,10,5);
   k.ellipsoid(s*.273,-.566,.102,.048,.053,.056,c.jar,10,5);
   k.ellipsoid(s*.301,-.581,.126,.015,.022,.017,c.cloud,7,3);
   line(k,[[s*.159,-.761,-.03],[s*.285,-.823,-.098],[s*.345,-.827,-.208],[s*.327,-.749,-.294]],.021,c.bronze,6);
   for(let j=0;j<4;j++){
    const y=-.191+j*.176;
    for(let i=0;i<3;i++){
     const z=(i-1)*.109,r=(.291-.055*j*j/9)*(i===1?1:.91);
     k.face([[s*r,y-.032,z+.063],[s*(r+.019),y,z],[s*r,y+.141,z],[s*r,y-.032,z-.063]],i%2?c.bronze:green);
    }
   }
  }
 }
 for(let i=0;i<4;i++){
  const y=-.431+i*.151;
  k.face([[0,y,.216],[0,y+.181,.466-.029*i],[0,y+.259,.237]],i%2?sea:c.bronze);
 }
}
function rain(k){
 const f=seat(k,0,-3.864,0,4.621,4.621);
 pool(f,2.294,.961);
 // The lower pedestal supports the casting. Its head projects over the
 // public side, with the open trough flowing into the tail at the rear.
 lathe(f,0,.318,0,[[.708,.694],[.934,.694,ironstone],[1.01,.561,salt],[1.376,.313,c.dust],
  [1.447,.453,c.bronze],[1.539,.423,green],[1.637,.264,c.bronze],[1.791,.269,brass],[1.807,0,green]],16);
 spout(f.frame(0,.381,1.894));
 f.rod([0,.431,1.793],[0,1.324,1.767],.121,green,12);
 const t=f.frame(0,3.864);
 const y0=-2.843,y1=7.842,H=1.737,slope=.053;
 const h=y=>H+(y-y0)*slope;
 const L=y1-y0;
 t.block(0,(y1+y0)*.5,1.222,L+.16);
 // The watercourse is one continuous, slightly falling channel with
 // lead-lined cheeks. Each masonry sleeper has its own footing.
 for(let j=0;j<9;j++){
  const y=y0+(j+.5)*L/9;
  bed(t,0,y,.923,L/9-.006,h(y)-.097,facets[j%5],false);
  if(t.detail){
   t.box(0,y,h(y)-.288,1.037,L/9-.012,.118,c.dust);
   if(j%2===1){
    bed(t,0,y,1.237,.486,h(y)-.211,ironstone,false);
    t.box(0,y,h(y)-.496,1.341,.567,.115,salt);
    for(const s of sides)t.box(.622*s,y,h(y)-1.154,.064,.304,.577,green);
   }
  }
 }
 t.beam([0,y0,h(y0)-.022],[0,y1,h(y1)-.022],.678,.127,c.darkStone);
 t.face([[-.338,y1,h(y1)+.063],[.338,y1,h(y1)+.063],[.338,y0,h(y0)+.063],[-.338,y0,h(y0)+.063]],
  ['runnel','#397c76'],[[0,0],[0,.676],[L,.676],[L,0]]);
 for(const s of sides){
  t.beam([s*.429,y0,h(y0)],[s*.429,y1,h(y1)],.224,.336,salt);
  if(t.detail){
   t.beam([s*.484,y0,h(y0)+.081],[s*.484,y1,h(y1)+.081],.152,.128,sea);
   t.beam([s*.54,y0,h(y0)+.161],[s*.54,y1,h(y1)+.161],.052,.052,c.bronze);
  }
 }
 // The gallery itself is fixed in the original tower frame. The rest of
 // the drain can follow rebuilt terrain without pulling away at the top.
 const a=k.frame(0,0,k.g(0,8.328));
 const z=9.426;
 const down=7.773;
 a.block(0,7.923,1.347,1.047);
 bed(a,0,7.923,1.352,1.147,2.56,ironstone,false);
 a.post(0,down,2.188,z-2.559,.363,sea,k.detail?16:7);
 a.rod([0,down,z-.389],[0,down+.393,z],.364,sea,12);
 a.rod([0,down+.384,z],[0,10.358,z],.363,sea,12);
 if(k.detail){
  a.rod([0,9.897,z],[0,10.296,z],.517,c.bronze,16);
  a.rod([0,9.887,z],[0,9.941,z],.545,brass,16);
  a.rod([0,down+.566,z],[0,down+.692,z],.406,brass,14);
  for(const h of [2.608,3.316,4.982,6.512,8.271,8.856])collar(a,0,down,h,.364);
  for(const [u,az0,az1,ay0,ay1,tilted] of [[3.316,3.35,3.61,8.43,8.43,false],[6.512,4.34,4.74,9.882,10.019,true]]){
   const zm=(az0+az1)*.5,ym=(ay0+ay1)*.5;
   for(const s of sides){
    const bx=s*1.094;
    a.beam([s*.35,down,u],[bx,ym-.01,zm],.132,.118,green);
    if(tilted){
     // Batter-matched bronze wall shoe: ~7 cm proud along the 18.9 deg slope, ~24 cm embedded in masonry.
     a.beam([bx,ay0+.08,az0-.027],[bx,ay1+.08,az1-.027],.3,.3,c.bronze);
     if(k.detail===2){
      a.beam([bx,ym-.02,zm+.007],[bx,ym-.135,zm+.046],.14,.14,c.bronze);
      a.rod([bx-.095,ym-.105,zm+.036],[bx+.095,ym-.105,zm+.036],.024,brass,8);
      for(const dx of [-.1,.1])for(const [by,bz] of [[9.906,4.41],[9.995,4.67]]){
       a.rod([bx+dx,by-.055,bz+.019],[bx+dx,by-.098,bz+.034],.019,brass,6);
      }
     }
    }else{
     // Vertical string-course wall shoe: strictly inside z=[3.28..3.68], embedded 30.5 cm into stone.
     a.box(bx,8.545,az0,.28,.38,az1-az0,c.bronze);
     if(k.detail===2){
      a.box(bx,8.33,zm-.06,.13,.09,.12,c.bronze);
      a.rod([bx-.09,8.32,zm],[bx+.09,8.32,zm],.022,brass,8);
      for(const dx of [-.095,.095])for(const dz of [-.085,.085]){
       a.rod([bx+dx,8.355,zm+dz],[bx+dx,8.318,zm+dz],.018,brass,6);
      }
     }
    }
    if(k.detail===2){
     a.box(s*.405,down,u-.048,.11,.13,.096,c.bronze);
     a.rod([s*.435,down-.085,u],[s*.435,down+.085,u],.022,brass,6);
    }
   }
  }
  for(const s of sides){
   a.box(s*.534,7.874,2.467,.243,.553,.671,c.dust);
   a.box(s*.534,7.877,3.109,.263,.601,.149,salt);
   vine(a,s*.567,7.574,3.142,1.416+.281*s,8+s);
  }
  for(const j of [2,5,7]){
   const y=y0+(j+.5)*L/9;
   vine(t.frame(0,y,0,-PI/2),0,-.474,h(y)+.18,1.231,j);
  }
 }
 // The original tower court is paved already. Use a radial arrangement
 // of worn stones below the lip, with a narrow iron overflow at the front.
 if(k.detail){
  const count=19;
  for(let j=0;j<count;j++){
   const a=(j-count/2)*.157+.003,b=a+.151;
   const R=3.037+.093*random(j+7),S=R-.101;
   const p=(t,r,delta)=>{
    const x=r*sin(t),y=-r*cos(t);
    return [x,y,f.g(x,y)+delta];
   };
   const arc=(r,t)=>[p(a,r,t),p(b,r,t)];
   const [l,u]=arc(2.25,.034),[v,w]=arc(S,.021),[x,y]=arc(R,-.064);
   strip(f,l,u,w,v,j%3?c.dust:ironstone);
   strip(f,v,w,y,x,c.darkStone);
  }
  for(let j=-4;j<=4;j++){
   const x=j*.083,y=-2.639+.179*x*x;
   f.box(x,y,f.g(x,y)+.027,.053,.409,.022,black,-.36*x);
  }
  for(const h of [-.203,.203])f.box(0,-2.632+h,f.g(0,-2.632+h)+.024,.793,.041,.038,c.bronze);
 }
 const b=seat(k,3.171,-2.971,.231,1.173,1.932);
 const v=waterBench(b.frame(0,0,0,PI/2),2.027,.84,.841);
 if(v.detail){
  drum(v,-.64,.09,0,.285,.615,sea);
  drum(v,.04,-.17,0,.185,.435,c.jar);
  waterBucket(v,.69,.13,0);
 }
}
// Trestle bench with mortised lower cross-stretchers and wedged through-tenon tie rail
// (replaces the floating mid-air knee brace seen end-on from the water basin).
function waterBench(k,w,d,h){
 k.block(0,0,w,d);
 const upper=grade(k,0,0,w,d)[1],z=Math.max(h,upper+.51);
 const n=k.detail===2?4:1;
 for(let i=0;i<n;i++)k.box(0,((i+.5)/n-.5)*d,z-.088,w,d/n-.006,.088,i===2?c.ash:c.pine);
 for(const s of sides){
  const x=s*(w*.5-.235);
  for(const t of sides){
   const y=t*(d*.5-.106),yt=t*(d*.5-.175),a=k.g(x,y);
   k.beam([x,y,a-.085],[x,yt,z-.084],.102,.112,c.bark);
   if(k.detail===2)k.post(x,yt,z-.002,.007,.022,black,7);
  }
  if(k.detail){
   k.box(x,0,z-.184,.118,d-.12,.098,c.oak);
   k.box(x,0,.24,.094,.6,.088,c.old);
   k.box(s*(w*.5-.11),0,z-.145,.08,d-.08,.058,c.oak);
  }
 }
 if(k.detail){
  for(const t of sides)k.box(0,t*.245,z-.18,w-.46,.056,.094,c.oak);
  k.box(0,0,.254,w-.28,.078,.068,c.old);
  if(k.detail===2)for(const s of sides){
   k.beam([s*.855,0,.218],[s*.862,0,.356],.032,.026,c.pine);
  }
 }
 return k.frame(0,0,z);
}
// Coopered oak water bucket with iron hoops, forged rim ear lugs and arched bail handle.
function waterBucket(k,x,y,z){
 const n=k.detail===2?16:10;
 lathe(k,x,y,z,[
  [0,0],[0,.175,c.bark],[.055,.186,c.bark],[.056,.193,black],[.082,.197,black],
  [.083,.191,c.bark],[.215,.214,c.bark],[.216,.222,black],[.244,.227,black],
  [.245,.22,c.bark],[.282,.226,c.bark],[.282,.202,c.oak],[.165,.182,c.old],[.165,0,c.pitch]
 ],n);
 for(const s of sides){
  k.box(x,y+s*.224,z+.224,.036,.02,.088,black);
  if(k.detail===2)k.rod([x-.024,y+s*.224,z+.295],[x+.024,y+s*.224,z+.295],.01,c.iron,6);
 }
 const segs=k.detail===2?14:6,pts=[];
 for(let i=0;i<=segs;i++){
  const a=PI*i/segs;
  pts.push([x+.03*sin(a),y-.228*cos(a),z+.295+.205*sin(a)]);
 }
 line(k,pts,.011,black,k.detail===2?6:4);
 if(k.detail===2)k.rod([x+.03,y-.052,z+.5],[x+.03,y+.052,z+.5],.018,c.pine,8);
}
// Replacing the long lengths of copper by hand takes two pulleys. The
// lower block hangs in reach and the running end is led onto the capstan.
function sheave(k,x,y,z,r){
 k.rod([x,y-.167,z],[x,y+.167,z],r,c.oak,k.detail?18:7);
 if(!k.detail)return;
 for(const s of sides){
  k.rod([x,y+s*.131,z],[x,y+s*.192,z],r+.043,c.bark,16);
  k.rod([x,y+s*.192,z],[x,y+s*.204,z],r*.65,c.pine,16);
  k.box(x,y+.221*s,z-r-.113,.143,.069,2*r+.226,black);
  k.rod([x,y+.196*s,z],[x,y+.287*s,z],.076,brass,8,.042);
 }
}
function tube(k,x,y,z,length,r,turned=false){
 const m=turned?sea:['copper','#b8734a'];
 lathe(k,x,y,z,[[-length*.5,r-.037],[-length*.5,r+.038,c.bronze],
  [-length*.5+.081,r+.038,brass],[-length*.5+.103,r,m],[length*.5-.11,r,m],
  [length*.5-.081,r+.034,c.bronze],[length*.5,r+.034,brass],[length*.5,r-.037,c.bronze],
  [-length*.5,r-.037,green]],k.detail===2?18:9,'y');
}
function lift(k){
 const a=seat(k,-.611,1.486,0,6.386,3.418);
 // A trestle with projecting weatherboards over the hoist and a
 // clear central bay. The legs are independent on the sloping road.
 for(const s of sides){
  const x=s*2.674;
  for(const t of sides){
   const y=t*1.229;
   foot(a,x,y,5.508,.26,c.bark);
   a.beam([x,y,3.878],[x-s*1.322,y,5.362],.173,.157,c.oak);
   a.beam([x,y,3.998],[x,y*.17,5.343],.141,.137,c.oak);
  }
  a.box(x,0,5.246,.299,3.182,.262,c.bark);
  a.box(0,1.229*s,5.314,6.413,.267,.317,c.bark);
  if(k.detail){
   for(const y of [-1.229,1.229]){
    a.box(x,y,4.966,.306,.292,.179,black);
    a.rod([x,y-.174,5.028],[x,y+.174,5.028],.046,brass,8);
    a.beam([x-.201,y,4.775],[x+.201,y,4.775],.301,.044,c.pine);
   }
  }
 }
 cover(a,7.131,4.168,5.542,.94,c.slate,c.bark,false);
 a.box(0,0,5.097,5.46,.286,.342,c.bark);
 a.box(-.429,0,4.923,.174,.398,.257,black);
 sheave(a,-.429,0,4.649,.286);
 sheave(a,-.472,0,2.951,.243);
 for(const s of sides)a.rod([-.429+.286*s,0,4.649],[-.472+s*.243,0,2.951],.031,c.cord,6);
 const h=1.272;
 // An unloaded loop is hitched around a finished length on the cradle.
 a.block(-.45,0,1.342,3.2);
 bed(a,-.45,0,1.342,3.2,.177,ironstone,false);
 for(const s of sides){
  a.box(-.45,1.137*s,.157,1.356,.273,.462,c.bark);
  for(const t of sides)a.beam([-.47+t*.185,1.137*s,.521],[-.47+t*.554,1.137*s,1.017],.226,.166,c.oak);
  a.rod([-.472,0,2.583],[-.453,s*.846,1.626],.031,c.hemp,6);
  if(k.detail)hoop(a,-.45,s*.846,h,.437,.435,.036,c.hemp,'y',20);
 }
 tube(a,-.45,0,h,3.093,.397,true);
 a.box(-.466,0,2.533,.157,.481,.149,black);
 if(k.detail)hoop(a,-.467,0,2.558,.095,.107,.024,brass,'y',14);
 // Rear legs carry a ladder, leaving the winch and its pawl unobstructed.
 const w=a.frame(2.674,0);
 w.block(0,0,.957,2.51);
 w.block(0,-1.623,1.075,.392);
 w.rod([0,-1.716,1.138],[0,1.367,1.138],.166,c.oak,10);
 w.rod([0,-.654,1.138],[0,.658,1.138],.249,c.hemp,k.detail?18:8);
 for(const s of sides)w.rod([0,.64*s,1.138],[0,.735*s,1.138],.424,c.bark,k.detail?16:8);
 w.rod([-.103,0,4.661],[-.249,0,1.151],.031,c.cord,6);
 w.box(-.363,0,4.849,.172,.436,.296,black);
 w.rod([-.389,0,4.939],[-3.079,0,4.939],.031,c.cord,6);
 sheave(w,-.363,0,4.661,.26);
 if(k.detail){
  for(let i=0;i<5;i++){
   const p=i*PI/5;
   w.rod([-.486*cos(p),-1.555,1.138-.486*sin(p)],[.486*cos(p),-1.555,1.138+.486*sin(p)],.044,c.oak,7);
  }
  hoop(w,0,-1.555,1.138,.496,.496,.052,black,'y',26);
  w.rod([.486,-1.558,1.138],[.486,-1.807,1.138],.049,c.bronze,7);
  if(k.detail===2){
   const turns=17,n=turns*13;
   line(w,Array.from({length:n+1},(_,i)=>[.263*sin(i*tau/13),-.614+1.216*i/n,1.138+.263*cos(i*tau/13)]),.034,c.cord,5);
  }
  lantern(a,2.231,-1.232,5.313,1.113);
 }
 // Sloped ladder behind the western frame. Both rails are planted on
 // the ground, even where the height field changes under a single rung.
 const l=seat(k,-4.438,1.58,-.027);
 l.block(.515,0,1.697,.886);
 for(const s of sides)l.beam([-.262,.36*s,l.g(-.262,.36*s)-.051],[1.26,.36*s,5.629],.106,.09,c.oak);
 for(let i=0;i<15;i++)l.rod([-.171+.099*i,-.397,.308+.362*i],[-.171+.099*i,.397,.308+.362*i],.044,c.pine,6);
 // Clean parts are laid on sleepers by diameter. A battered, green
 // section sits beside the gauge and coils, awaiting replacement.
 const q=seat(k,-3.457,-3.249,-.09,3.157,2.639);
 q.block(0,0,3.153,2.636);
 for(const s of sides){
  bed(q,0,.893*s,3.124,.331,.312,c.bark,false);
  q.box(1.442*s,0,.291,.137,2.374,.557,c.bark);
 }
 for(let i=0;i<4;i++)tube(q,(i-1.5)*.694,0,.609,2.518-.171*(i%2),.299,i===3);
 for(let i=0;i<2;i++)tube(q,(i-1)*.694,0,1.102,2.011,.284);
 const b=seat(k,2.922,-3.319,.146,3.531,1.243);
 const t=bench(b,3.552,1.192,.926);
 if(k.detail){
  coil(t,-1.202,0,.01,.459,5,.032);
  tube(t,-.225,.02,.262,.771,.218,true);
  t.box(.722,0,0,1.03,1,.05,c.old);
  for(let i=0;i<3;i++){
   t.rod([.384+.313*i,-.407,.094],[.384+.313*i,.306,.094],.037,c.pine,7);
   t.box(.384+.313*i,.343,.051,.223,.112,.112,i===2?c.bronze:c.iron);
  }
  drum(t,1.504,-.013,.007,.194,.514,c.jar);
 }
 cobbles(k,.38,-3.74,1.746,4.255,.072,72);
}
function banner(k,x,y,z,span,h,m,seed,split=false){
 const n=k.detail===2?22:k.detail?9:3;
 const at=(i,v)=>{
  const a=i/n,t=a-(split?.176:0)*a**5*(1-2*Math.abs(v-.5));
  return [x+span*t,y+.186*sin(t*7.29+seed)*t+.141*t,z-h*v-.116*t+.101*sin(7*t+seed)*t];
 };
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){
  const a=j*.25,b=a+.25;
  const dye=i===0||j===0&&i>4?c.cloud:m;
  strip(k,at(i,a),at(i+1,a),at(i+1,b),at(i,b),dye);
 }
}
function pennant(k){
 // A sheltered bench for repairing the wind pennants. The high, free
 // vane is visible from the bend before the tower comes into view.
 const t=seat(k,2.712,-1.33,.195,2.571,2.571);
 bed(t,0,0,1.466,1.466,.309,ironstone);
 t.post(0,0,.297,.214,.971,salt,8,.746);
 t.post(0,0,.504,.744,.563,c.dust,8,.495);
 t.post(0,0,1.229,.227,.621,chalk,8,.501);
 t.post(0,0,1.446,6.614,.158,c.oak,9,.086);
 for(const z of [1.516,3.518,5.667,7.931])t.post(0,0,z,.113,.166,z>5?brass:black,10);
 t.post(0,0,8.03,.469,.057,brass,8,.024);
 t.ellipsoid(0,0,8.42,.141,.141,.161,c.bronze,8,4);
 banner(t,.104,0,7.844,2.472,.916,c.red,2,true);
 banner(t,.114,0,6.477,1.704,.399,c.ochre,2);
 if(t.detail){
  for(const s of sides){
   t.box(0,.173*s,.624,.358,.089,.517,green);
   t.rod([0,0,3.826],[1.064*s,.368,.419],.022,black,5);
   const a=t.g(1.064*s,.368);
   t.post(1.064*s,.368,a-.127,.662-a,.109,c.bark,7);
  }
  t.rod([-.142,0,1.721],[-.142,0,7.9],.018,c.hemp,5);
  for(let i=0;i<3;i++)hoop(t,-.117,-.041,1.662,.086+.007*i,.291,.016,c.cord,'y',13);
 }
 t.block(0,.168,2.29,.67);
 const a=seat(k,-1.57,.947,-.086,5.947,4.062);
 for(const s of sides)for(const d of sides){
  const x=s*2.513,y=d*1.652;
  foot(a,x,y,3.049,.194,c.old);
  a.beam([x,y,2.24],[x-s*.668,y,2.945],.114,.121,c.pine);
  a.beam([x,y,2.24],[x,y-d*.647,2.945],.119,.115,c.pine);
 }
 for(const s of sides)a.box(0,1.659*s,2.907,5.86,.211,.191,c.bark);
 cover(a,6.417,4.529,3.016,1.326,c.slate,c.bark,false);
 const table=bench(a.frame(0,-.418),3.814,1.202,.817);
 if(k.detail){
  // Uncut fabric, half a swallowtail, a measuring rod, bobbins and pins.
  table.box(-.352,0,0,1.81,.901,.019,c.blue);
  table.face([[-1.186,-.311,.023],[-.801,.013,.023],[-1.186,.364,.023]],c.cloud);
  table.rod([.26,-.449,.048],[.26,.46,.048],.028,c.pine,6);
  for(let j=0;j<4;j++){
   const x=.896+j*.237;
   table.post(x,.207,0,.249,.092,c.bark,8);
   table.post(x,.207,.027,.184,.111,[c.red,c.blue,c.ochre,c.cloud][j],10);
   table.post(x,.207,.248,.066,.041,c.pine,6);
  }
  for(let j=0;j<3;j++){
   const v=-.31+j*.295;
   table.rod([-1.856,v,.119],[-1.419,v,.119],.126,[c.blue,c.ochre,c.red][j],12);
  }
  lantern(a,-1.611,-1.658,2.934,.833);
  sag(a,[-2.517,1.649,2.912],[2.517,1.649,2.912],.016,.161);
  for(let j=0;j<8;j++){
   const t=(j+.5)/8,x=(t-.5)*5.034,z=2.912-.644*t*(1-t);
   const m=[c.blue,c.red,c.ochre,c.cloud][j%4];
   a.face([[x-.251,1.649,z-.029],[x+.251,1.649,z+.029],[x+.037,1.714,z-.493-.176*random(j)]],m);
  }
 }
 const stool=seat(k,-4.028,-3.049,-.176);
 bench(stool,2.47,.721,.549);
 cobbles(k,-1.431,-2.769,1.846,5.989,-.079);
}

export const keepers=[
 {id:'field_rain',name:'雨樋の水汲み場',x:-65.688,y:2976.867,yaw:0.430256,radius:10.4,view:[5.564,-9.472,-0.709,0.11],
  note:'迷宮の庇から雨樋をたどると、緑青の魚が水を注ぐ鉢に着きます。',build:rain},
 {id:'field_lift',name:'樋守の巻き上げ櫓',x:-146.752,y:3038.318,yaw:0.941178,radius:8.9,view:[-3.265,-10.271,0.307,0.071],
  note:'古い雨樋を滑車に掛けて、新しい銅管を組み直す場所です。',build:lift},
 {id:'field_pennant',name:'風読みの詰所',x:-164.459,y:3150.124,yaw:1.81677,radius:8.5,view:[-3.841,-11.329,0.333,0.151],
  note:'風向きの違いを調べる二本の旗。向かいの卓には繕いかけの青い布が載っています。',build:pennant}
];
