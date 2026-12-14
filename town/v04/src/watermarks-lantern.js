// The signal point above the northern cliffs. One cage is aloft and the
// other is lowered into the keeper's reach. Its service door is swung open.
import {colors as C,seat,lod,grade,tau,sides,line,lathe,hoop,strip,point,sag,jug,coil} from './watermarks-kit.js';
const {max,cos,sin,PI,abs}=Math;
const glass=['jewel','#ba4b2a'],shutter=['verdigris','#275b5d'],white=['linen','#ffe4ac'];
const lens=['jewel','#84bcba'],oxide=['cast','#77422b'],ring=['gilt','#d49242'];
function pane(k,p,q,h,mat,lit){
 const run=(u,z)=>point([...p,z],[...q,z],u);
 k.face([run(.045,.269),run(.956,.269),run(.956,h),run(.045,h)],mat);
 if(k.detail!==2)return;
 for(const v of [.261,h])k.rod(run(0,v),run(1,v),.022,C.brown,6);
 // Muntins follow the faces of the octagon instead of a second cylinder.
 for(const t of sides){
  const a=run(.5,.572),b=run(t>0?1:0,.843),c=run(.5,1.126);
  k.rod(a,b,.013,lit?C.brown:C.brass,5);
  k.rod(c,b,.013,lit?C.brown:C.brass,5);
 }
}
function lamp(k,lit){
 const fine=k.detail===2,n=lod(k,6,10,20),phase=PI/8;
 const br=lit?C.brass:C.bronze;
 if(!k.detail){
  k.post(0,0,0,.262,.418,C.deep,n,.552);
  k.post(0,0,.262,1.182,.487,lit?C.light:lens,n);
  k.post(0,0,1.444,.652,.672,C.patina,n,.118);
  return;
 }
 const foot=fine?[[.019,0],[.019,.432,oxide],[.058,.5,C.brass],[.086,.524,br],[.109,.512,C.deep],
  [.136,.436,shutter],[.166,.465,C.deep],[.214,.546,br],[.263,.538,br],[.288,.421,C.deep],[.288,0,C.brown]]:
  [[0,0],[0,.429,C.brown],[.148,.524,C.patina],[.264,.537,br],[.28,0,C.brown]];
 lathe(k,0,0,0,foot,n,'z',phase);
 const top=fine?[[1.388,0],[1.388,.557,C.deep],[1.46,.558,br],[1.49,.504,C.deep],
  [1.52,.527,shutter],[1.543,.503,C.patina],[1.633,.483,C.deep],[1.664,.695,C.brown],
  [1.711,.682,C.brass],[1.789,.51,C.patina],[1.844,.39,C.patina],[1.923,.284,shutter],[2.016,.214,shutter],
  [2.061,.246,br],[2.108,.196,br],[2.133,.108,C.bronze],[2.133,0,C.brown]]:
  [[1.385,0],[1.385,.57,br],[1.59,.478,C.deep],[1.675,.682,C.brass],[2.063,.208,C.patina],[2.109,0,br]];
 lathe(k,0,0,0,top,n,'z',phase);
 const edge=i=>[.493*sin(phase+i*PI/4),-.493*cos(phase+i*PI/4)];
 for(let j=0;j<8;j++){
  const v=edge(j),u=edge(j-1);
  k.post(...v,.203,1.264,.031,C.brown,fine?7:4);
  if(j!==0||lit)pane(k,u,v,1.394,j%2?(lit?glass:lens):lit?C.light:shutter,lit);
  if(!fine)continue;
  for(const h of [.283,1.281])k.post(...v,h,.094,.051,br,8,.042);
  const t=phase+j*PI/4;
  line(k,[[.687,1.71],[.494,1.791],[.37,1.87],[.221,2.023]].map(([r,z])=>[r*sin(t),-r*cos(t),z]),.016,br,5);
  k.ellipsoid(.616*sin(t),-.616*cos(t),1.646,.042,.042,.061,br,7,4);
  const f=k.frame(0,0,0,t);
  for(const x of [-.071,0,.071])f.box(x,-.499,1.54,.032,.01,.071,C.pitch);
 }
 hoop(k,0,0,2.213,.134,.149,.036,C.brown,'y',fine?17:8);
 if(lit)return;
 // Near lamp: the actual brass wick cup and glass chimney sit behind
 // the open door. No light is emitted from the unlit fitting.
 lathe(k,0,0,.292,[[0,0],[.018,.278,oxide],[.153,.298,C.bronze],[.223,.156,C.brass],
  [.241,.171,C.brown],[.284,.141,C.rim],[.286,0,oxide]],n);
 k.post(0,0,.578,.092,.055,C.tar,8);
 const door=k.frame(...edge(-1),0,1.231);
 pane(door,[0,0],[.379,0],1.394,lens,false);
 door.post(.377,0,.259,1.139,.021,br,6);
 if(!fine)return;
 door.rod([.332,-.013,.787],[.332,-.093,.787],.03,C.brown,8);
 hoop(door,.337,-.091,.736,.043,.059,.012,C.brass,'y',12);
 for(const v of [.431,1.224])door.post(0,0,v,.099,.049,br,8);
 k.rod([.112,-.145,.463],[.191,-.373,.463],.019,C.brass,7);
 k.rod([.189,-.367,.463],[.197,-.394,.463],.064,oxide,10);
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  k.post(.443*cos(a),.443*sin(a),.266,.029,.02,C.rim,7);
 }
}

function pennant(k){
 const n=lod(k,4,10,28),m=lod(k,1,3,9);
 const at=(i,j)=>{
  const u=i/n,v=j/m,q=u*(1-.22*max(0,1-abs(v-.47)*2.13)*u**6);
  return [-.059-2.513*q,.147*sin(q*9)+.04*v*sin(q*17),8.044+.646*v-.391*q-.174*q*v+.097*sin(q*6.5)];
 };
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const mat=i/n<.145?C.night:i/n<.231?white:j===0&&k.detail?C.ochre:C.red;
  strip(k,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),mat);
 }
 if(k.detail===2){
  for(const t of [0,m])line(k,Array.from({length:n+1},(_,i)=>at(i,t)),.009,C.cord,4);
  for(const t of [0,1]){
   const z=8.044+t*.646;
   k.post(0,0,z-.025,.075,.118,C.brass,12);
  }
 }
}
function spar(k){
 const fine=k.detail===2;
 const [lo,hi]=grade(k,0,0,1.549,1.284);
 k.block(0,0,1.532,1.255);
 k.box(0,0,lo-.146,1.514,1.226,hi-lo+.447,C.darkStone);
 k.box(0,0,hi+.297,1.309,1.083,.269,C.sand);
 k.post(0,0,hi+.553,8.331-hi,.269,C.bark,lod(k,5,10,16),.077);
 for(const s of sides){
  k.beam([s*.536,0,hi+.54],[s*.146,0,2.718],.151,.159,C.pine);
  k.beam([s*.084,0,5.833],[s*2.079,0,7.394],.152,.171,C.old);
 }
 k.rod([-3.601,0,7.568],[3.447,0,7.568],.129,C.bark,lod(k,5,10,16));
 pennant(k);
 if(!k.detail)return;
 k.post(0,0,8.756,.151,.13,C.brown,10,.093);
 k.ellipsoid(0,0,8.942,.117,.117,.161,C.brass,10,6);
 k.rod([0,.153,7.565],[0,-.185,7.565],.417,shutter,12);
 k.rod([0,-.19,7.565],[0,-.241,7.565],.264,C.brass,12);
 for(const s of sides){
  k.rod([s*3.22,0,7.568],[s*3.52,0,7.568],.153,C.brown,10);
  k.rod([s*3.443,0,7.568],[s*3.663,0,7.568],.138,C.brass,8,.043);
 }
 for(const z of [.658,1.146,2.522,2.718,5.803,7.001])k.post(0,0,z,.106,.298-.0181*z,C.brown,12);
 if(!fine)return;
 for(const s of sides){
  for(let i=0;i<4;i++)k.rod([s*(2.176+.05*i),0,7.568],[s*(2.22+.05*i),0,7.568],.149,C.hemp,10);
  for(let i=0;i<3;i++){
   const x=s*(.451-.044*i);
   k.rod([x,-.096,1.002+.254*i],[x,.096,1.002+.254*i],.032,C.brown,7);
  }
 }
 // Soft loops on the outward-facing cleat, clear of the service path.
 k.rod([0,-.081,1.413],[0,-.448,1.413],.073,C.brown,9);
 k.box(0,-.422,1.381,.687,.089,.105,C.oak);
 for(let j=0;j<5;j++)hoop(k,0,-.482-j*.033,1.124,.216-j*.013,.366-j*.025,.022,C.hemp,'y',21);
}
function hoist(k,x,z,lit){
 const h=z+(k.detail?2.296:2.018);
 k.rod([x,0,7.494],[x,0,h],.028,C.hemp,lod(k,4,5,7));
 if(k.detail){
  for(const s of sides)k.rod([x,.044*s,7.246],[x,.089*s,7.246],.141,C.brown,10);
  k.rod([x,0,7.511],[x,0,7.261],.047,C.iron,7);
  sag(k,[x-.114*Math.sign(x),0,7.296],[0,-.364,1.458],.024,.147,C.hemp);
  if(k.detail===2){
   const rope=Array.from({length:10},(_,j)=>[x+.125*cos(j*PI/9),0,7.246+.125*sin(j*PI/9)]);
   line(k,rope,.029,C.cord,6);
   for(let j=0;j<5;j++)k.post(x,0,h+.123+.032*j,.033,.042,j%2?C.hemp:C.barkCord,7);
  }
 }
 lamp(k.frame(x,0,z),lit);
}
function service(k){
 const a=seat(k,2.718,0),[lo,hi]=grade(a,0,0,1.761,1.353),z=hi+.681;
 a.block(0,0,1.881,1.444);a.block(-.052,-.772,.482,.267);
 a.box(0,0,lo-.163,1.52,1.137,z-lo+.037,C.darkStone);
 a.box(0,0,z-.126,1.817,1.427,.139,C.sand);
 const t=z+.013;
 hoist(k,2.718,t+k.g(2.718,0)-.019,false);
 if(!k.detail)return;
 jug(a,.656,-.299,t,.179,.482,C.patina);
 a.post(.656,-.299,t+.475,.066,.068,C.bark,8);
 if(k.detail===2){
  coil(a,-.629,.211,t,.176,4,.015,C.cord);
  lathe(a,-.618,-.385,t,[[0,.098],[.076,.127,C.bronze],[.098,.125,C.brass],[.099,.092,C.rim],[.051,.079,oxide],[.05,0,C.pitch]],12);
  a.rod([-.647,-.421,t+.038],[-.706,-.577,t+.197],.017,C.hemp,6);
  a.box(.48,.543,t,.566,.237,.037,C.flax,.05);
 }
}
// A short crescent of coping built down to the measured slope, leaving
// both ends open. The way down the headland runs between the two cages.
function seatWall(k){
 const n=5;
 for(let i=0;i<n;i++){
  const angle=-.097+i*.215,x=-3.556+5.777*sin(angle),y=-1.508+5.777*cos(angle);
  const a=seat(k,x,y,angle),[lo,hi]=grade(a,0,0,1.265,.625);
  a.block(0,0,1.284,.763);
  a.box(0,0,lo-.129,1.246,.616,hi-lo+.518,C.darkStone);
  if(k.detail){
   for(const s of sides)a.box(s*.306,0,hi+.101,.607,.697,.279,(i+s+1)%3?C.sand:C.darkStone);
   a.box(0,0,hi+.385,1.255,.762,.124,C.sand);
  }
  if(i===1&&k.detail===2){
   const t=hi+.509;
   a.box(-.036,0,t,.747,.551,.137,C.blue,-.051);
   for(let j=0;j<12;j++){
    const p=(q,l)=>[-.384+.057*q,-.37-l,t+.14+.042*cos(q*1.381)-max(0,l)*1.636];
    strip(a,p(j,-.62),p(j+1,-.62),p(j+1,.057),p(j,.057),j===9?white:C.blue);
    strip(a,p(j,.057),p(j+1,.057),p(j+1,.226),p(j,.226),j===9?white:C.blue);
   }
  }
 }
}
export function lantern(k){
 const a=seat(k,-.682,.713,.113);
 spar(a);hoist(a,-2.762,4.226,true);service(a);seatWall(k);
}
