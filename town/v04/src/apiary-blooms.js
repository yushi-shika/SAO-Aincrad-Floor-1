
// Wild balm, borage and tall hollyhocks at the hem of the wall. Each stem
// grows from its actual patch of soil, keeping the stone thresholds clear.
import {lod,hash,pick,tau} from './apiary-kit.js';
const {sin,cos,sqrt,max}=Math;
const leafTone=[['leaves','#526632'],['leaves','#7d8b37'],['leaves','#869d45'],['leaves','#617932'],['leaves','#456332']];
const ivory=[['linen','#f9e7c8'],['linen','#ffdd9d'],['linen','#f4e5c7']];
const mallows=[['linen','#a6323d'],['linen','#ea6551'],['linen','#ff9683'],['linen','#ef685f'],['linen','#ffd2a9']];
const blue=[['linen','#c7c6fc'],['linen','#748cd1'],['linen','#5767ae'],['linen','#7094f4']];
const ray=['gilt','#ffbb2d'],stalk=['leaves','#526532'];
function petal(k,p,b,r,tint,angle,detail){
 const [x,y,z]=p,dx=cos(angle),dy=sin(angle);
 const point=(q,v,h)=>[x+dx*q*r+dy*h*r*.72,y+dy*q*r-dx*h*r*.72,z+v*r*.785+h*r*.36];
 const q=(a,w,h)=>point(w*cos(a),w*sin(a),h);
 if(!detail){
  for(let s=0;s<5;s++)k.face([p,q(1.257*s+.26,1,.28),q(1.257*(s+1)+.26,1,.28)],tint);
  return;
 }
 for(let j=0;j<5;j++){
  const a=1.257*j+b;
  k.face([p,q(a-.61,.85,.52),q(a,1.03,.48),q(a+.61,.84,.51)],tint);
 }
 const u=p;
 for(let s=0;s<5;s++)k.face([u,q(1.257*s+.26,.315,.264),q(1.257*(s+1)+.26,.315,.264)],ray);
}
export function pollen(k,x,y,seed,rx,ry,h,n,hue=0){
 if(!k.detail)return;
 const full=k.detail===2,tone=hue===0?mallows:hue===1?blue:ivory;
 for(let j=0;j<(full?n:Math.ceil(n*.41));j++){
  const i=seed+j*7.236,turn=seed*.727+j*2.39996,rad=sqrt(hash(i+33)),height=h*(.436+.7*hash(i+13))*(1.-.27*rad);
  const x0=x+rx*rad*sin(turn),y0=y+ry*rad*cos(turn),z0=k.g(x0,y0)-.03;
  const curve=t=>[x0+.094*h*t*sin(i*5.1)+.108*h*t*t*sin(i),y0+.123*h*t*t*cos(i),z0+t*height];
  const root=curve(0),bend=curve(.64),tip=curve(1);
  const stem=t=>{
   const a=full&&t>.64?bend:root,b=full&&t<=.64?bend:tip;
   const u=full?(t>.64?(t-.64)/.36:t/.64):t;
   return a.map((x,j)=>x+(b[j]-x)*u);
  };
  if(full){k.rod(root,bend,.0089,stalk,3,.007);k.rod(bend,tip,.007,stalk,3,.004)}
  else k.face([root,[root[0]+.064,y0,z0],tip],stalk);
  for(let m=0;m<(full?6:3);m++){
   const q=stem(.088+.1*m),a=i+2.4*m,v=.12+.126*hash(i+m*.019);
   const at=(r,b,z)=>[q[0]+sin(a)*r+cos(a)*b,q[1]+cos(a)*r-sin(a)*b,q[2]+z];
   const A=at(v*.52,-v*.31,.072),B=at(v,0,.043+.128*hash(i+27)),C=at(v*.48,v*.3,.102),l=pick(leafTone,i+9*m);
   k.face([q,A,B],l);k.face([q,B,C],pick(leafTone,i+9*m+1));
  }
  let b=hash(i+.3)*6;
  for(let m=0;m<(full&&hue===0?5:full&&hue===1?3:1);m++){
   const t=m===0?1:.913-.095*m,pos=m?stem(t):tip;
   const tint=pick(tone,i+19*m),a=turn+2.43*m,r=(hue===0?.063:hue===1?.043:.048)*(.66+hash(i+m)*.53)*(full?1.:1.43);
   petal(k,pos,b,r,tint,a,full);b+=1.137;
  }
 }
}

export const beds=[
 [-1.32,1.29,6,.67,.224,1.34,11,0],[-1.417,1.11,24,.76,.381,.54,14,1],
 [3.186,1.233,119,.46,.248,1.61,10,0],[3.185,.78,173,.66,.38,.51,14,2],
 [6.335,-1.077,111,.53,.385,1.33,9,0],[6.14,-1.373,19,.62,.34,.86,8,1],
 [-6.195,-1.088,39,.435,.21,1.42,8,0],[-3.142,.93,33,.396,.26,1.01,6,0],
 [-1.78,3.87,122,.552,.42,1.08,7,2],[2.62,4.1,146,.42,.68,1.46,12,0]
];
export const runs=[
 [.99,2.58,.036,3,10,true],[-5.38,.98,-.59,2,32,false],[5.34,1.27,.66,2,40,false]
];
export const sill=(seed,crest)=>.754+(crest?.178:seed===40?-.07:.029);

