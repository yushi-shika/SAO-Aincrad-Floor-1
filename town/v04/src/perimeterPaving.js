import {CY,N,M,R} from './region.js';

// Clip a small piece of the actual polar terrain to an octagonal mosaic.
// The terrain stays walkable with no height hack or floating flat platform.
function trim(poly,a,b,limit){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length];
  const s=p[0]*a+p[1]*b-limit,e=q[0]*a+q[1]*b-limit;
  if(s<=0)out.push(p);
  if((s<0&&e>0)||(s>0&&e<0)){
   const t=s/(s-e);
   out.push(p.map((v,j)=>v+t*(q[j]-v)));
  }
 }
 return out;
}
export function mosaicFloor(g,house,world){
 const {x,y,u,v,open,radius:r,i,style}=house;
 const radius=open?3.078:r+1.175;
 const id=200+(open?0:4)+style;
 function at(k,j){
  const a=k*2*Math.PI/N;
  const px=Math.sin(a)*j*R/M,py=CY-Math.cos(a)*j*R/M;
  const pz=world.height(px,py);
  return [(px-x)*u+(py-y)*v,(py-y)*u-(px-x)*v,pz];
 }
 function patch(p){
  for(let f=0;f<8&&p.length>2;f++)p=trim(p,Math.cos(f*Math.PI/4),Math.sin(f*Math.PI/4),radius);
  // The inland side of the parapet is the physical end of the inlay.
  p=trim(p,0,-1,open?3.064:house.large?2.53:1.986);
  if(p.length<3)return;
  const n=g.p.length/3;
  for(const [dx,dy,z] of p){
   g.p.push(x+u*dx-v*dy,y+v*dx+u*dy,z+.014);
   g.uv.push(dx,dy);g.stone.push(id,1);
  }
  for(let j=1;j<p.length-1;j++)g.index.push(n,n+j,n+j+1);
 }
 for(let k=i-2;k<i+2;k++)for(let j=M-3;j<M;j++){
  const a=at(k,j),b=at(k,j+1),c=at(k+1,j+1),d=at(k+1,j);
  patch([a,b,c]);patch([a,c,d]);
 }
}
