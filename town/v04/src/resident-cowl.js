// Re-cut the common neckerchief in the original vertex/index allocation.
// The old side seam was modelled as two separate drapes and could open
// as far as 7 mm even before head motion. Each folded edge now returns
// into the cloth. The two meridians of the texture chart coincide exactly.
import {storeNormal} from './resident-headwear.js';

const {sin,cos,PI,max}=Math,loop=2*PI;
const ramp=x=>x<0?0:x>1?1:x*x*(3-2*x);
function fold(u,v,jar,stock){
 const a=loop*(u-.75),s=sin(a),c=cos(a);
 const chest=max(0,c),back=max(0,-c),tilt=sin(2*a+.8);
 const dropped=max(0,c-.21*s),dipped=dropped*dropped,off=jar ? .016 : stock ? -.002 : 0;
 const low=.835-.044*dipped+.006*back+.0023*s-.0029*tilt*dipped;
 const high=.877-.012*chest+.0028*back+.0029*tilt;
 const bend=sin(3*a-.6),leeward=sin(a+.61);
 const line=v+(.49*s+.21*bend+.21*tilt)*v*(1-v);
 const roll=cos(loop*(2.25*line-.41+.052*leeward));
 const draw=s*s*chest*chest*4,pleat=cos(31*v+1.9*s+3*tilt);
 const pull=Math.exp(-3.6*(1-cos(a-1.39)));
 const rim=ramp((.087-v)*11.6),turn=ramp((v-.918)*12.2);
 const pinch=.0018*sin(5*a+.45)*(.3+.7*v)+.0011*cos(3*a-.15);
 const sag=(.15*sin(3*a+1.3+2*v)+.23*s+.072*bend)*v*(1-v);
 const z=low+(high-low)*(v+sag)-off;
 const r=(.043+.017*(1-v)*(1-v)+.0064*dipped-.0019*back+pinch+
   .0038*draw*(1-v)+.0017*pull*pleat+sin(a*9+4*v)*.0011+
   (.0034+.0027*dipped)*roll+.00109*cos(loop*(4*line-.39+.05*s))
   -.0063*turn-.008*rim)*(jar?1.055:1);
 return [s*r,-(jar ? .018 : stock ? .016 : .017)-c*r-.0016*chest*(1-v),z];
}
function normal(u,v,jar,stock,nx,ny){
 const h=.86/nx,t=.85/ny;
 const p=fold(u+h,v,jar,stock),q=fold(u-h,v,jar,stock),
       r=fold(u,Math.min(1,v+t),jar,stock),s=fold(u,max(0,v-t),jar,stock);
 const x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2],a=r[0]-s[0],b=r[1]-s[1],c=r[2]-s[2];
 return [y*c-z*b,z*a-x*c,x*b-y*a];
}
export function rewrap(words,idx,level){
 const {base,span,w}=level,step=w/2;
 const slots=[];let jar=false,stock=false;
 for(let j=0;j<words.length;j+=step){
  const m=words[j+3]&511;
  if(m===309||m===339)slots.push(j/step);
  else if(m===351)jar=true;
  else if(m===332)stock=true;
 }
 if(slots.length<12)return idx.length;
 const mask=i=>{const id=words[step*i+3]&511;return id===309||id===339};
 // Body parts have disjoint indices. Pack the other faces in place,
 // then append a closed chart with less work than the source surface.
 let triangles=0;
 for(let i=0;i<idx.length;i+=3)if(mask(idx[i]))triangles++;
 const spec=[[44,18],[23,10],[13,5],[8,2],[6,1],[5,1]].find(([nx,ny])=>2*nx*ny<=triangles&&(nx+1)*(ny+1)<=slots.length);
 if(!spec)return idx.length;
 let place=0;
 for(let i=0;i<idx.length;i+=3){
  if(mask(idx[i]))continue;
  idx[place++]=idx[i];idx[place++]=idx[i+1];idx[place++]=idx[i+2];
 }
 const [nx,ny]=spec;
 for(let j=0;j<=ny;j++){
  const v=ny===1?(j ? .88 : .11):ny<=5 ? .072+.85*j/ny : j/ny;
  for(let i=0;i<=nx;i++){
   const u=i===nx?0:i/nx,id=j*(nx+1)+i,h=slots[id]*step;
   const p=fold(u,v,jar,stock),n=normal(u,v,jar,stock,nx,ny);
   for(let k=0;k<3;k++)words[h+k]=Math.round((p[k]-base[k])*65535/span[k]);
   words[h+4]=Math.round((i/nx-base[3])*65535/span[3]);words[h+5]=Math.round((v-base[4])*65535/span[4]);
   storeNormal(words,h+6,n[0],n[1],n[2]);
   // The bib is pinned to the chest. Only the loose top edge is tugged
   // by neck motion. Otherwise a downward glance drags the lower border
   // through the shirt. Keep the existing two-weight vertex format.
   const neck=Math.round(138*ramp((v-.26)/.72));
   words[h+8]=18+(neck?14*256:0);words[h+9]=0;
   words[h+10]=255-neck+neck*256;words[h+11]=0;
   const at=1-.26*Math.max(0,cos((v-.39)*loop*2))-.11*Math.pow(v,5);
   words[h+3]=(words[h+3]&511)+512*Math.round(127*at);
   if(!i||!j)continue;
   const a=slots[id-nx-2],b=slots[id-nx-1],c=slots[id],d=slots[id-1];
   idx[place++]=a;idx[place++]=b;idx[place++]=c;
   idx[place++]=a;idx[place++]=c;idx[place++]=d;
  }
 }
 return place;
}
