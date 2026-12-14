// Rolled stoneware lips, a thumb ridge and a stamped potter's mark.
// The narrow foot fits both the spike on the pine and the transport cradle.
import {line,join,fan,seed,cord,mark,hemp,flax,rind,full,pale,madder} from './woodlot-grain.js';
const {sin,cos,sqrt}=Math;
const red=['plaster','#b85e36'],umber=['plaster','#8b4328'],cream=['plaster','#e9ce99'],teal=['plaster','#216160'];
export const gum=['cast','#c7711b'],lightGum=['jewel','#e58d15'],darkGum=['cast','#884218'];
export function profile(k,n,rows){
 let last,base;
 for(const [z,r,mat] of rows){
  const points=line(n,a=>[r*cos(a),r*sin(a),z]);
  if(last)join(k,last,points,mat);else base=points;
  last=points;
 }
 return [base,last];
}
export function drop(k,x,y,z,r,h){
 k.ellipsoid(x,y,z,r,r*.83,r*1.41,gum,10,5);
 k.rod([x,y,z+r*.39],[x,y+.35*r,z+h],r*.87,lightGum,8,r*.26);
 k.ellipsoid(x-r*.38,y-r*.711,z+.15*r,r*.15,.06*r,.35*r,'#ffe7af',6,3);
}
export function pot(k,closed=false,fullPot=false){
 const d=k.detail,n=d===2?24:9;
 if(d===1){
  k.post(0,0,.001,.189,.097,red,9,.164);
  k.post(0,0,.19,.039,.166,teal,9,.172);
  k.post(0,0,.229,.024,.172,closed?pale:fullPot?gum:umber,9,.163);
  return;
 }
 if(!d)return;
 const [bottom,top]=profile(k,n,[
  [0,.094],[.011,.104,umber],[.027,.104,red],[.035,.1,umber],
  [.053,.122,red],[.099,.148,red],[.127,.154,red],[.133,.157,cream],
  [.19,.165,teal],[.197,.166,cream],[.216,.161,red],
  [.221,.169,umber],[.234,.175,red],[.244,.169,red],[.246,.15,cream],
  [.232,.146,umber],[.213,.146,umber],[.126,.143,umber],[.063,.11,umber],[.04,.082,umber]
 ]);
 fan(k,bottom,[0,0,0],umber);fan(k,top,[0,0,.04],umber);
 mark(k,(x,h)=>[x,-sqrt((.161+.136*h)**2-x*x)-.003,.161+h],.043,flax);
 for(const s of [-1,1]){
  const ears=Array.from({length:12},(_,i)=>{
   const a=i/11*Math.PI;
   return [s*(.154+.061*sin(a)),.013*cos(a),.161+.061*cos(a)];
  });
  cord(k,ears,.014,red,8);
  for(let j=1;j<5;j++){
   const a=.096+j*.239;
   k.ellipsoid(s*.162*sin(a),-.162*cos(a),.163,.006,.006,.007,cream,6,3);
  }
 }
 if(closed){
  k.post(0,0,.24,.026,.164,['wood','#cb9e65'],17);
  k.post(0,0,.266,.012,.146,pale,17);
  for(const y of [-.043,.047])k.box(0,y,.278,.267,.0028,.001,rind[1]);
  for(const s of [-1,1]){
   const path=[[-.205,0,.17],[-.2,.017*s,.24],[-.164,.057*s,.282],[0,.083*s,.289],[.164,.057*s,.282],[.201,.017*s,.238],[.204,0,.17]];
   cord(k,path,.0085,hemp,5);
  }
  k.post(0,0,.278,.014,.038,madder,12);
  mark(k,(u,v)=>[u,v,.293],.044,'#ecd098');
 }else if(fullPot){
  const [,q]=profile(k,22,[[.197,.144],[.207,.14,darkGum],[.209,.123,lightGum]]);
  fan(k,q,[0,0,.205],gum);
  for(let j=0;j<14;j++){
   const a=j*2.424,r=.011+.102*seed(j);
   k.ellipsoid(r*cos(a),r*sin(a),.208,.004+.01*seed(j-3),.008,.005,lightGum,6,3);
  }
  const trail=[[.089,-.11,.21],[.097,-.119,.242],[.104,-.13,.249],[.112,-.141,.242],[.121,-.141,.221],[.104,-.129,.149],[.098,-.127,.099]];
  cord(k,trail,.009,gum,6);
  drop(k,.1,-.125,.091,.014,.027);
 }
}
export function cone(k,x,y,z,size,turn){
 if(k.detail!==2)return;
 const f=k.frame(x,y,z,turn);
 const place=([x,y,z])=>[z,x,y-.24*z];
 f.ellipsoid(0,0,0,.71*size,.33*size,size*.32,rind[0],8,4);
 for(let j=0;j<5;j++)for(let i=0;i<6;i++){
  const a=(i+j*.5)*full/6,s=sin(a),c=cos(a),r=(.29+.16*sin(j*.81))*size,h=(j-2)*.248*size;
  const tip=[1.04*r*c,1.04*r*s,h+.15*size];
  const low=[.62*r*c,.62*r*s,h-.147*size];
  const left=[.96*r*c-.412*r*s,.96*r*s+.412*r*c,h+.045*size];
  const right=[.96*r*c+.412*r*s,.96*r*s-.412*r*c,h+.045*size];
  f.face([tip,left,low].map(place),rind[(i+j)%4]);f.face([tip,low,right].map(place),rind[3]);
 }
}

