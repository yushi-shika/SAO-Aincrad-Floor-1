// The two actual bearings, in the east/north survey. At arm's length a
// knotted sample and two chips of limestone distinguish the destinations.
// Nothing in the atlas or the walking controller depends on this sign.
import {seed,line,full,join,fan,wood,cord,mix,pick,seat,hemp,twine,madder,flax,bronze,char,pale,rind,crease} from './woodlot-grain.js';
import {roots,conk,leaf,spray} from './woodlot-buds.js';
import {knot} from './woodlot-loads.js';
const {sin,cos,PI,atan2,sqrt,abs}=Math;
const faded=['#7f684d','#977b5a','#836c56','#685546','#876748','#6e5140'].map(t=>['cedar',t]);
const straw=['#c3a065','#937344','#905a2f','#85623e','#583c2a','#b48a4a'].map(t=>['rope',t]);
const brass=['gilt','#d3a359'],chalk=['plaster','#ddd3b6'],ink=['linen','#4b3542'];
const forkX=-.51,forkY=.078;
const bearing=-1.936;
const faceOf=(q,a,r,h=0)=>[0,1,2].map(i=>q.center[i]+r*(q.u[i]*cos(a)+q.v[i]*sin(a))+q.axis[i]*h);

// A pair of pale half-collars face the low western light. The cut wood
// remains visible down the middle. Their edges show flattened rivet heads.
function collar(k,q){
 if(!k.detail)return;
 const n=k.detail===2?17:8,r=q.radius;
 const p=(t,u,h)=>faceOf(q,t*full/n,u*r,h);
 for(let i=0;i<n;i++){
  const a=p(i,1.176,.008),b=p(i+1,1.176,.008);
  k.face([a,b,p(i+1,.704,.008),p(i,.704,.008)],brass);
  k.face([a,b,p(i+1,1.21,-.114),p(i,1.21,-.114)],i%4?bronze:brass);
  if(k.detail===2&&i%4===1)k.ellipsoid(...p(i+.5,.894,.012),.012,.012,.008,char,6,3);
 }
}
function pennant(k){
 const d=k.detail;
 const rows=d===2?24:6,n=d===2?8:3;
 const at=(u,t)=>{
  const w=.05+.118*(1-.944*Math.exp(-t*16));
  return [u*w-.116*t+.072*sin(7*t),.062*sin(4.7*t+u*.776)+.08*t,-.693*t-.102*t**8*(1-abs(u))];
 };
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const u=2*i/n-1,v=u+2/n,a=j/rows,b=a+1/rows;
  k.face([at(u,a),at(v,a),at(v,b),at(u,b)],j===rows-4?flax:j<.22*rows?madder:j<.41*rows?['linen','#7d3932']:ink);
 }
 if(d!==2)return;
 for(const s of [-1,1])for(const h of [-1,1])for(let j=0;j<5;j++){
  const p=(t,r)=>{
   const q=at(s*(1-t)*r,.591+h*.219*t*r);
   q[1]-=.004;return q;
  };
  const panel=[p(j/5,.69),p((j+1)/5,.69),p((j+1)/5,.52),p(j/5,.52)];
  k.face(panel,flax);
  k.face(panel.map(([x,y,z])=>[x,y+.009,z]),flax);
 }
 for(let i=0;i<12;i++){
  const u=2*i/11-1,p=at(u,1);
  k.rod(p,[p[0]-.026,p[1]+.016,p[2]-.049-.037*seed(i)],.004,ink,5,.002);
 }
}
function stoneTie(k){
 for(const side of [-1,1]){
  const z=side<0?-.279:-.444,x=side*.082;
  if(k.detail===2){
   cord(k,[[0,0,0],[x,.019,z+.09],[x,.025,z-.04]],.011,twine,6);
   for(let i=0;i<3;i++)cord(k,line(11,a=>[x+.075*cos(a),.031+.062*sin(a),z+.033+.012*i]),.007,hemp,5,true);
  }else k.rod([0,0,0],[x,.021,z],.015,twine,4);
  k.ellipsoid(x,.027,z,.076,.061,.119,chalk,6,4,.3*side);
 }
}
function limb(k,left){
 // The frame origin is the centre of the fork. The final cut points at
 // the companion site even though the limb takes a dogleg in between.
 const d=k.detail,s=left?-1:1;
 const theta=atan2((left?-287:-466)-(-163+forkX*cos(bearing)+forkY*sin(bearing)),
                   (left?1786:1995)-(1947-forkX*sin(bearing)+forkY*cos(bearing)))-bearing;
 const length=left?2.831:3.409;
 const p=(t,offset,z,r)=>[length*t*sin(theta)+offset*cos(theta),length*t*cos(theta)-offset*sin(theta),z,r];
 const path=[p(0,0,1.897,.262),p(.147,.19*s,left?2.358:2.492,.213),p(.382,.237*s,left?2.74:2.971,.164),p(.62,.053*s,left?3.024:3.349,.143),
   p(.79,0,left?3.351:3.424,.126),p(1,0,left?3.441:3.526,.102)];
 const bands=wood(k,path,[4,8,16][d],23+s,{end:9,bark:faded,furrows:17});
 if(!d)return;
 collar(k,bands[bands.length-1]);
 // The upper tines have weathered down unevenly. No low spikes cross the way.
 wood(k,[p(.381,.236*s,left?2.73:2.927,.122),p(.399,.526*s,left?3.037:3.362,.093),p(left?.372:.322,.78*s,left?3.155:3.77,.072),p(left?.349:.202,1.009*s,left?3.381:4.268,.034)],
  d===2?10:5,58+s,{end:3,bark:faded,furrows:7});
 const high=left?3.07:3.33;
 wood(k,[p(.609,.048*s,high-.053,.088),p(.664,.156*s,high+.339,.064),p(.716,.052*s,high+.623,.033)],d===2?9:4,21+s,{end:2,bark:faded});
 if(d===2){
  const twigs=left?[
   [p(.37,-.726,3.129,.051),p(.42,-1.044,3.095,.039),p(.56,-1.25,3.24,.022)],
   [p(.59,-.016,3.018,.077),p(.584,.263,3.403,.044),p(.641,.292,3.783,.025)]
  ]:[
   [p(.322,.78,3.742,.059),p(.446,.944,4.002,.041),p(.493,1.166,4.504,.017)],
   [p(.28,.856,3.933,.052),p(.275,.578,4.251,.031),p(.203,.55,4.437,.017)],
   [p(.405,.53,3.373,.063),p(.529,.824,3.496,.037),p(.576,1.26,3.748,.023)]
  ];
  for(const [j,twig] of twigs.entries()){
   wood(k,twig,8,j+8,{bark:faded,end:2});
   if(left&&j===1)continue;
   for(let i=0;i<6;i++){
    const t=i/5,o=mix(twig[1],twig[2],t);
    const a=i*2.4+j;
    spray(k,o,[o[0]+.232*cos(a),o[1]+.224*sin(a),o[2]+.25+.117*cos(i+j)],j*19+i,false,i===1);
   }
  }
 }
 const band=bands[3],centre=band.center;
 for(let l=0;l<(d===2?6:1);l++){
  const loop=line(d===2?20:8,a=>faceOf(band,a,.162,.032*l-.068+.014*sin(a)));
  cord(k,loop,d===2?.019:.052,left?madder:hemp,d===2?6:4,true);
 }
 const tag=k.frame(centre[0],centre[1]-.061,centre[2]-.124,.06*s);
 if(left)pennant(tag);else stoneTie(tag);
 knot(tag,0,0,0,.78,twine);
}
// Radial bent grasses surround an actual hollow. A few projecting ends
// tuck back under the next course. Three sky-blue shells sit in the cup.
function nest(k){
 if(!k.detail)return;
 const n=k.detail===2?24:10;
 const ring=(r,z)=>line(n,(a,i)=>{
  const u=r*(1+.091*seed(i+34));
  return [u*cos(a),.91*u*sin(a),z+.013*sin(3*a)];
 });
 const bottom=ring(.102,-.079),rim=ring(.204,.037),lip=ring(.145,.041),inside=ring(.101,-.026);
 join(k,bottom,rim,rind[2]);join(k,rim,lip,twine);join(k,lip,inside,crease);
 fan(k,inside,[0,0,-.031],rind[1]);fan(k,bottom,[0,0,-.093],rind[0]);
 if(k.detail!==2)return;
 for(let j=0;j<52;j++){
  const z=.115*seed(j*17)-.064,r=.157+.40*z+.035*seed(j*4);
  const path=Array.from({length:13},(_,i)=>{
   const a=j*2.399+.228*i,d=r+.03*sin(3*a+j)+.036*(i/12)**6;
   return [d*cos(a),.91*d*sin(a),z+.019*sin(5*a+j)+.039*seed(j+i)*((i-6)/6)**4];
  });
  cord(k,path,.0038+.0031*seed(j+71),j===47?madder:pick(straw,j),4);
 }
 for(let i=0;i<3;i++){
  const a=i*2.094;
  const egg=k.frame(.053*cos(a),.051*sin(a),.008,a+.69);
  egg.ellipsoid(0,0,0,.044,.032,.033,['plaster',i===1?'#8bb6ac':'#a2c7b6'],13,7);
  for(let j=0;j<22;j++){
   const v=.54+.43*seed(j+19*i),t=full*seed(j*4+i);
   const x=.042*sqrt(1-v*v)*cos(t),y=.031*sqrt(1-v*v)*sin(t);
   egg.ellipsoid(x,y,.033*v,.0016+.0011*seed(j),.0019,.0017,crease,5,3);
  }
 }
}
function refuge(k){
 const n=k.detail===2?12:5;
 k.circle(-.194,.493,.263);
 if(!k.detail)return;
 wood(k,[[-.131,.132,.798,.152],[-.224,.419,1.109,.119],[-.159,.632,1.302,.084],[-.286,.749,1.372,.046]],n,12,{bark:faded,end:5,furrows:7});
 wood(k,[[-.236,.379,1.053,.087],[-.313,.562,1.337,.067],[-.348,.594,1.508,.038]],n,68,{bark:faded,end:5});
 nest(k.frame(-.192,.511,1.421));
 if(k.detail===2){
  for(let i=0;i<4;i++){
   const a=[-.289,.482,1.154+.069*i],b=[-.322-.086*i,.559+.249*sin(2.7*i),1.474+.081*i];
   spray(k,a,b,49+i,false,true);
  }
 }
}
function creeper(k){
 if(k.detail!==2)return;
 for(let j=0;j<3;j++){
  const path=[];
  for(let i=0;i<20;i++){
   const t=i/19,a=2.014*j+3.64*t-.95,z=.04+t*(1.54+.31*j);
   const r=.316+.256*expRoot(z);
   const x=r*sin(a)+.064*sin(z*2.91),y=-r*cos(a)-.042;
   path.push([x,y,z]);
   if(i%4!==2){
    const tip=[x+.108*sin(a),y-.108*cos(a),z+.029*sin(i*7)];
    k.rod([x,y,z],tip,.006,rind[1],5,.004);
    leaf(k,tip,a-PI/2+.73*sin(i),.108+.074*seed(i+j),-.63,i+j,true);
   }
  }
  cord(k,path,.012,rind[2],6);
 }
}
const expRoot=z=>Math.exp(-3*z);
export function wayfarer(k){
 const f=seat(k,forkX,forkY),d=f.detail;
 f.circle(0,0,.493);
 for(let j=0;j<9;j++){
  const a=full*(j+.31*seed(j+118))/9;
  f.circle(.604*cos(a),.604*sin(a),.096);
 }
 wood(f,[[.02,-.032,-.148,.627],[.061,-.046,.237,.491],[.136,.037,.673,.385],[-.071,.076,1.127,.339],[-.086,-.04,1.663,.292],[0,0,2.176,.33]],
  [6,11,27][d],39,{bark:faded,furrows:39,end:5});
 if(d)roots(f,.519,9,118);
 for(const h of [true,false])limb(f,h);
 refuge(f.frame(0,0,-.238));
 creeper(f);
 for(let i=0;i<3;i++)conk(f,.391,.044,.787-.105*i,-1.36,.163-.023*i,i);
}
