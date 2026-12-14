// An unstaffed windsock, downwind of the brass hoop. The bleached patch
// and the blue swallowtail offcut use both dyes from the pennant bench.
import {m,lathe,line,hoop,sides,tau,lod,grade,strip,bind,rivet,worn,grit} from './airshed-kit.js';
const {sin,cos,PI}=Math;
const sleeve=['linen','#256279'],old=['linen','#567d7b'],rose=['linen','#a9442b'];
const mouth=.419,height=3.363,R=.354;
function cloth(t,a,h=0){
 const w=t*(.041*sin(10*t+a)+.024*cos(19*t-1.1*a));
 const r=R*(1-.663*t)+t*(.017*cos(a*6+t*4)+.013*sin(15*t+3*a))+h;
 return [mouth+t*2.286+w,r*cos(a)+t*(.066*sin(7.14*t)-.142),
  height+.077*sin(t*4.91)*t-.411*t*t+r*sin(a)*(1-.144*t*t)];
}
function tie(k){
 // The knot is on one seam. The two ends differ in length and twist.
 const [x,y,z]=cloth(1,PI+.53);
 const f=k.frame(x,y,z);
 if(k.detail){
  f.ellipsoid(0,0,0,.062,.046,.048,rose,9,5,.317);
  if(k.detail===2){
   line(f,[[-.042,.016,.057],[.017,-.036,.04],[.031,-.047,-.013],[-.018,-.02,-.041],[-.03,.02,-.024]],.014,m.ochre);
   hoop(f,-.021,-.006,.021,.042,.046,.009,m.hemp);
  }
 }
 for(const s of sides){
  const v=(q,d)=>[q*(s===1?.471:.278)+.053*sin(6*q)*q+d*.032*sin(3*q),
   s*q*(.041+.042*sin(7*q))+.027*d*cos(5*q),
   -q*(s===1?.213:.296)+q*.071*sin(8.7*q)+.037*d*(1-.38*q)];
  const n=lod(k,2,6,16);
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n;
   strip(f,v(a,-1),v(b,-1),v(b,1),v(a,1),i===n-2&&k.detail?m.ochre:s<0?m.cloud:rose);
  }
 }
}
function windsock(k){
 const nr=lod(k,6,14,32),nt=lod(k,8,16,32);
 for(let i=0;i<nt;i++)for(let j=0;j<nr;j++){
  const a=j*tau/nr,b=(j+1)*tau/nr,t=i/nt,u=(i+1)/nt;
  // A replaced length of edging, a white gusset in the blue cuff, and a
  // separately darned hole visible only from the lake side of the hill.
  const seam=t>=.5&&t<.75&&a>=.875*PI&&a<1.25*PI;
  const tab=t>=.6875&&t<.813&&a<.376*PI;
  const base=t<.125||t>=.875?sleeve:t<.15625||t>=.844?m.ochre:t<.21875?rose:m.cloud;
  const c=seam?sleeve:tab&&k.detail?old:base;
  strip(k,cloth(t,a),cloth(u,a),cloth(u,b),cloth(t,b),c);
 }
 tie(k);
 if(!k.detail)return;
 // Bind cloth to the ring with short crossed lacings. Leave the air inlet open.
 hoop(k,mouth,0,height,R,R,.021,m.hammer,'x',nr);
 for(const a of [0,PI/2,PI,1.5*PI]){
  const p=[];
  for(let i=0;i<=nt;i++)p.push(cloth(i/nt,a,.003));
  line(k,p,.0052,m.flax,4);
 }
 if(k.detail!==2)return;
 for(let i=0;i<16;i++){
  const a=tau*i/16;
  line(k,[cloth(.018,a-.058,.004),cloth(.002,a,.026),[mouth-.024,R*cos(a),height+R*sin(a)],cloth(0,a,-.029),cloth(.016,a+.057,-.005)],.007,m.cord,5);
 }
 // Hand sewing on both sides of the seam, with an undyed triangular insert.
 for(const t of [.5,.75])for(let i=0;i<9;i++){
  const a=PI*(.886+i*.041);
  k.rod(cloth(t-.009,a,.008),cloth(t+.011,a+.034,.007),.0045,m.linen,4);
 }
 for(const a of [PI*.875,PI*1.25])for(let i=0;i<12;i++){
  const t=.504+.021*i;
  k.rod(cloth(t,a-.059,.007),cloth(t+.007,a+.071,.009),.0049,m.barkCord,4);
 }
 for(let i=0;i<7;i++){
  const t=i/7,u=(i+1)/7;
  const p=(s,d)=>cloth(.545+.154*s,PI+.078+d*.294*(1-s),.012);
  if(i===6)k.face([p(t,-1),p(u,0),p(t,1)],m.linen);
  else strip(k,p(t,-1),p(u,-1),p(u,1),p(t,1),m.linen);
 }
 for(const t of [.028,.867,.988]){
  const p=[];
  for(let j=0;j<nr;j++)p.push(cloth(t,j*tau/nr,.004));
  line(k,p,.006,t===.867?rose:m.cord,4,true);
 }
}
function swivel(k){
 // A spindle on two bronze collars. The four cords run to different
 // quadrants of the hoop, leaving the cloth free to turn on the mast.
 k.post(0,0,3.058,.452,.052,m.iron,8);
 for(let i=0;i<4;i++){
  const a=(i+.5)*PI/2;
  k.rod([.014,0,height-.022],cloth(0,a),.012,m.cord,k.detail?6:3);
 }
 if(k.detail){
  lathe(k,0,0,height,[[-.201,.049],[-.15,.081,m.hammer],[-.113,.083,m.brass],[-.091,.062,m.marine],[-.031,.064,m.oxide],
   [.022,.068,m.hammer],[.035,.091,m.brass],[.066,.085,m.brown],[.117,.047,m.marine],[.138,0,m.brass]],12);
  k.rod([-.31,0,height-.019],[.074,0,height-.019],.024,m.brown,9);
  k.ellipsoid(-.281,0,height-.019,.076,.05,.053,m.hammer,10,5);
 }
}
function repairs(k){
 // The pole was split at the scarf. A lighter half stave and an old
 // spokeshave mark remain between the two bindings.
 k.beam([-.045,-.091,.548],[-.041,-.08,1.289],.073,.052,m.pine);
 bind(k,0,0,.601,.124,.106,5,m.barkCord);
 bind(k,0,0,1.129,.117,.105,5,m.hemp);
 const t=k.frame(0,0,0,-1.19);
 t.box(0,-.122,1.385,.073,.096,.166,m.brown);
 t.rod([-.117,-.168,1.464],[.117,-.168,1.464],.02,m.hammer,8);
 t.rod([-.094,-.168,1.464],[-.029,-.068,3.231],.009,m.hemp,5);
 if(k.detail!==2)return;
 line(k,[[-.017,-.112,.716],[.011,-.11,.835],[.004,-.107,.906],[.036,-.104,1.015],[.024,-.106,1.128]],.0044,m.tar,4);
 for(let i=0;i<4;i++){
  const p=[];
  for(let j=0;j<21;j++){
   const a=tau*j/21;
   p.push([.087*cos(a)+.008*i,-.176-.012*i+.017*sin(a),1.285-.011*i+.204*sin(a)]);
  }
  line(t,p,.0095,i%2?m.hemp:m.cord,5,true);
 }
 for(const a of [0,1,2])k.box(.025,-.092,1.608+a*.045,.066,.019,.019,a===2?m.cloud:rose,-.264);
 for(const s of sides)rivet(k,.083*s,-.124,.406,.018);
}
export function windcloth(k){
 const [lo,hi]=grade(k,0,0,.811,.811),p=k.frame(0,0,hi);
 k.circle(0,0,.417);
 lathe(p,0,0,0,[[lo-hi-.129,0],[lo-hi-.129,.41,m.darkStone],[.116,.396,m.grey],[.198,.339,m.sand],[.247,.209,m.darkStone],[.247,0,m.heart]],k.detail?9:6);
 p.post(0,0,.191,2.945,.123,m.dry,lod(k,6,9,13),.071);
 p.post(0,0,.22,.251,.157,m.iron,8,.137);
 p.post(0,0,3.024,.119,.092,m.marine,9);
 if(p.detail){
  for(const z of [.269,.437,1.789,2.945])p.post(0,0,z,.046,z<.6?.165:z<2?.111:.092,m.hammer,10);
  repairs(p);
 }
 swivel(p);
 windsock(p);
 if(p.detail===2){
  for(let i=0;i<5;i++){
   const a=i*tau/5;
   worn(p,.408*cos(a),.408*sin(a),.206,.129,a,i+11,i&1?m.grey:m.darkStone,.053);
  }
  grit(p,-.409,-.25,.56,.58,13);
 }
}
