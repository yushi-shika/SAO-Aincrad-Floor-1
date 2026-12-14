// The 46 flat, 31.848 m panels of R07 lie on tangents to the old
// 464 m town arc. The two central panels are replaced by the main gate.
import {ivy,boulderMoss,spring} from './wallfoot-ivy.js';
const {PI,sin,cos,min,max,tan,floor}=Math;
const step=PI/46,half=step/2,edge=464*tan(half),base=5.374;
const rocks=[['basalt','#887765'],['basalt','#a59581'],['basalt','#92816f'],['basalt','#887a6b']];
const rubble=['basalt','#756654'],pale=['limestone','#c6b39b'],white=['limestone','#dbcbb2'];
const lip=['limestone','#bfa98e'],slot=['slate','#251f1a'],rust=['iron','#574331'];
const damp=['basalt','#6b6250'],mud=['basalt','#413d2f'],head=['brass','#956735'];
const sides=[-1,1];
function value(n){
 const t=sin(n*73.249+.135)*3675.862;return t-floor(t);
}
export function schedule(){
 const result=[];
 for(const side of sides)for(let i=0;i<22;i++){
  const yaw=side*(22.5-i)*step,seed=i*173+(side<0?187:3);
  const x=464*sin(yaw),y=-154+464*cos(yaw);
  const wet=side<0?.68:.356,period=(side>0?i:i+2)%3;
  const height=period===2?7.587:5.746;
  const km=side*edge;
  const basin=side>0&&i===8;
  // One small weep between consecutive buttresses. The cistern of the
  // ceramic wash already drains its own bay. Keep its entire recess clear.
  const hole=basin?null:(value(seed+.407)-.5)*11.72;
  const faucet=hole!==null&&((i+2*side+4)%4===0||i===10);
  const patches=[];
  for(let j=0;j<3;j++){
   const v=seed+j*413,r=value(v+37);
   let u=-10.138+j*9.886+4.41*(r-.5);
   if(basin&&u< -2.106)continue;
   if(hole!==null&&Math.abs(u-hole)<1.983)u+=u>hole?2.138:-2.138;
   if(j===1&&value(v+91)>wet+.114)continue;
   const fall=.653+(r+.246)*2.683;
   // The joint beside the kiln's running spout is never quite dry.
   const full=value(v+14)<wet+.183||(faucet&&side>0&&i===10&&j===0);
   patches.push({u,fall,seed:v,wet,full});
  }
  result.push({id:'wallfoot_'+(side>0?'e':'w')+i,x,y,yaw,i,side,seed,wet,
   pier:i<21?{x:-km,turn:-side*half,height,big:period===2}:null,
   hole,faucet,patches});
 }
 return result;
}
export function guards(k,bay){
 if(bay.pier){
  const {x,turn,big}=bay.pier;
  k.block(x-sin(-turn)*5.446,5.446*cos(turn),big?2.765:2.284,3.094,turn);
 }
 if(bay.hole!==null){
  k.block(bay.hole,5.811,1.406,1.228);
  k.block(bay.hole,6.835,.929,1.466);
 }
}
// A course of stone narrowing with height. The two folds protect the
// exposed corners and put a thin line of daylight on each of the arrises.
function course(k,z,h,w,d,w2,d2,m,bevel=.094){
 const outline=(h,x,y,b)=>[[-x,4.165,h],[x,4.165,h],[x,y-b,h],[x-b,y,h],[-x+b,y,h],[-x,y-b,h]];
 const a=outline(z,w*.5,d,bevel),b=outline(z+h,w2*.5,d2,bevel);
 for(let j=1;j<a.length;j++){
  const u=(j+1)%a.length;
  k.face([a[j],a[u],b[u],b[j]],m);
 }
 k.face(b,m);k.face(a,rubble);
}
function abutment(k,p,seed){
 const q=k.frame(p.x,0,0,p.turn);
 const g=min(q.g(0,6.93),q.g(-1.36,6.947),q.g(1.36,6.947))-.159;
 const w=p.big?2.523:2.087,d=p.big?6.882:6.674,h=p.height;
 const section=(z,height,W,D,m,B=.094)=>course(q,z,height,W,D,W,D,m,B);
 section(g,.393-g,w+.173,d+.083,rubble,.128);
 course(q,.391,.141,w+.176,d+.089,w,d,pale);
 if(q.detail>1){
  for(let j=0;j<5;j++){
   const z=.527+j*.403;
   section(z,.401,w-.021*value(j+seed),d-.023*value(seed+j*7),rocks[floor(4*value(seed+j))],.131);
  }
 }else section(.527,2.04,w,d,rocks[2]);
 section(2.534,.194,w+.046,d+.027,rubble);
 course(q,2.719,.43,w+.156,d+.083,w-.283,6.215,lip);
 section(3.14,.129,w-.212,6.284,pale);
 const n=q.detail>1?p.big?8:5:1;
 const H=h-3.259-.603;
 for(let j=0;j<n;j++){
  const s=j/n,t=(j+1)/n;
  const shade=rocks[floor(value(seed+13+j)*4)];
  course(q,3.259+s*H,H/n-.003,w-.287-s*.281,6.204-s*.663,w-.287-t*.281,6.204-t*.663,shade);
 }
 section(h-.618,.119,w-.452,5.632,rubble);
 section(h-.502,.126,w-.324,5.713,pale);
 course(q,h-.38,.482,w-.312,5.726,w-.877,4.287,lip);
 if(q.detail>1){
  for(const x of sides){
   const t=x*(w*.5-.262);
   q.box(t,d-.019,.858,.093,.054,.313,rubble);
   q.box(t,d+.011,.918,.036,.011,.104,slot);
  }
  section(2.686,.063,w+.133,d+.073,lip);
  section(.539,.041,w+.015,d+.017,rubble);
  if(p.big)for(const s of sides)q.box(s*(w*.5-.174),6.199,3.227,.091,.09,.129,white);
 }
 boulderMoss(q,seed,0,d+.074,.484,w-.243);
 for(const s of sides)spring(q,s*(w*.5+.269),5.636,seed+s*197,.682,.626);
 if(value(seed+8)>.58)ivy(q,{u:.07*(value(seed)-.5),seed:seed+17,fall:1.12+value(seed+47)*1.251,
  wet:.48,full:true},d,2.731);
}
import {wallfootMouth} from './drainage-stone.js';
export {wallfootDrain as drain} from './drainage-stone.js';
export function masonry(k,row){
 if(row.pier)abutment(k,row.pier,row.seed);
 if(row.hole!==null)wallfootMouth(k,row);
 for(const patch of row.patches){
  ivy(k,patch);
  const width=patch.full?3.669:1.832;
  spring(k,patch.u,5.476,patch.seed,width,row.wet);
 }
}
