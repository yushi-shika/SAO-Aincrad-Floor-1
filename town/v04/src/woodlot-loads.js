// Bent willow and pack straps. Uprights, alternating over/under wales
// and a bound lip follow the same flare. No opaque sheet between the reeds.
import {line,full,join,fan,pick,cord,hemp,twine,madder,stain} from './woodlot-grain.js';
const {sin,cos,PI}=Math;
const splitWillow=['#bb8350','#99613d','#b67944','#cc955d','#965c37','#ae7446'].map(t=>['wood',t]);
export function basket(k,rx,ry,h,stakes=18,rows=12,style=0){
 const d=k.detail;
 const widen=t=>.722+.268*t+.067*sin(t*PI);
 const point=(a,t,m=0)=>{
  const off=.008*sin(3*a+.784*style)+.006*cos(6*a+.4*t);
  return [(rx*widen(t)+m+off)*cos(a),(ry*widen(t)+m+off)*sin(a),h*t+.011*t*t*cos(a*2+.73*style)];
 };
 if(d<2){
  const n=d?12:6;
  const bottom=line(n,a=>point(a,0)),top=line(n,a=>point(a,1));
  fan(k,bottom,[0,0,0],twine);
  if(!d){join(k,bottom,top,splitWillow[2]);return}
  const mid=line(n,a=>point(a,.554)),belt=line(n,a=>point(a,.73));
  join(k,bottom,mid,splitWillow[2]);join(k,mid,belt,style?twine:stain);join(k,belt,top,splitWillow[3]);
  cord(k,top,.017,splitWillow[0],4,true);
  return;
 }
 const base=line(stakes,a=>point(a,0));
 fan(k,base,[0,0,0],splitWillow[4]);
 for(let i=0;i<stakes;i++){
  const a=full*i/stakes;
  const post=[0,.29,.71,1.036].map(t=>point(a,t));
  cord(k,post,.0092,splitWillow[4],5);
 }
 const count=stakes*2;
 for(let j=0;j<rows;j++){
  const f=(i,s)=>{
   const t=(j+s+.48)/rows,a=full*i/count;
   const wave=.014*cos(i*PI*.5+PI*j);
   return point(a,t,wave);
  };
  const paleBand=j===rows-2||j===2;
  const mat=paleBand?hemp:!style&&(j===rows-4||j===rows-5)?stain:pick(splitWillow,j+style);
  for(let i=0;i<count;i++){
   const a=f(i,-.421),b=f(i+1,-.421),c=f(i+1,.421),e=f(i,.421);
   k.face([a,b,c,e],mat);
   const fold=p=>[.985*p[0],.985*p[1],p[2]-.002];
   k.face([e,c,fold(c),fold(e)],paleBand?twine:splitWillow[4]);
  }
 }
 for(let j=0;j<2;j++){
  const rim=line(count,a=>point(a,1+j*.032,j?.005:-.004));
  cord(k,rim,.012,j?hemp:splitWillow[2],6,true);
 }
 // Short bindings turn across the grain of the rim and catch each stake.
 for(let i=0;i<stakes;i++){
  const a=full*i/stakes;
  const bind=line(9,t=>point(a+.014*sin(t),1+.027*sin(t)/h,.021*cos(t)));
  cord(k,bind,.0048,i%4===0?madder:twine,4,true);
 }
}
// Wide bands follow a centreline. A raised edge on each side is stitched
// through to the fabric. 'axis' is the width direction, in the local frame.
export function strap(k,points,axis,width,mat,trim=hemp){
 const left=[],right=[];
 for(const p of points){
  left.push(p.map((v,i)=>v-axis[i]*width*.5));right.push(p.map((v,i)=>v+axis[i]*width*.5));
 }
 for(let j=1;j<points.length;j++){
  k.face([left[j-1],right[j-1],right[j],left[j]],mat);
  if(k.detail===2){
   k.rod(left[j-1],left[j],.0042,trim,5);
   k.rod(right[j-1],right[j],.0042,trim,5);
  }
 }
}
export function knot(k,x,y,z,s=1,mat=hemp){
 if(k.detail!==2)return;
 const f=k.frame(x,y,z,.23);
 for(const side of [-1,1]){
  const p=Array.from({length:17},(_,i)=>{
   const a=i*full/16;
   return [s*side*.057*(1-cos(a)),s*(.017*sin(a)+.036*(cos(a)-1)),s*(.033*sin(a)-.022*(1-cos(a)))];
  });
  cord(f,p,.009*s,mat,5);
  const tip=[.046*s*side,-.068*s,-s*(.16+.019*side)];
  cord(f,[[0,0,0],[.02*s*side,-.029*s,-.025*s],[.051*s*side,-.066*s,-.071*s],tip],.009*s,mat,5);
  for(let j=0;j<4;j++)f.rod(tip,[tip[0]+.013*s*sin(j*1.66),tip[1]-.015*s*cos(j*1.66),tip[2]-.042*s],.0036*s,mat,4,.001);
 }
 f.ellipsoid(0,-.008*s,.001,.028*s,.022*s,.024*s,mat,8,4);
}
