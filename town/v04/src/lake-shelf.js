// Signed horizontal distance to the actual clipped terrain shoreline.
// Eight-bit decimetres would run out between a gravel bar and the first
// deep water. A quarter metre per step covers an entire wetland margin.
// The exact height difference, not this shading field, defines contact.
import {CY,N,M,R} from './region.js';

const {min,max,atan2,asin,ceil,floor,hypot,sqrt,PI}=Math;
const dt=2*PI/N,dr=R/M,band=31.75;
export function shelfDistance(world,positions){
 const n=positions.length/3,sd=new Uint8Array(n);
 sd.fill(255);
 const edges=world.littoral?.edges;
 if(!edges?.length)return sd;
 const distances=new Float32Array(n);
 distances.fill(band*band);
 // Rasterise each short segment only over the polar cells which its
 // capsule can touch. In particular this wraps the southern azimuth.
 for(const e of edges){
  const x=e.x+.5*e.dx,y=e.y+.5*e.dy-CY,range=hypot(x,y);
  const a=atan2(x,-y)/dt+N,radius=band+.5*e.l+.003;
  const h=asin(min(1,radius/max(range,.00001)))/dt;
  const lo=ceil(a-h),hi=floor(a+h),last=min(M,floor((range+radius)/dr));
  const inv=1/(e.l*e.l);
  for(let j=max(1,ceil((range-radius)/dr));j<=last;++j){
   let k=(lo%N)+1+(j-1)*N;
   const end=j*N+1;
   for(let i=lo;i<=hi;++i,k++){
    if(k===end)k-=N;
    const u=positions[3*k]-e.x,v=positions[3*k+1]-e.y;
    const t=max(0,min(1,(e.dx*u+e.dy*v)*inv));
    const dx=u-e.dx*t,dy=v-e.dy*t,d=dx*dx+dy*dy;
    if(d<distances[k])distances[k]=d;
   }
  }
 }
 const {levels,z}=world;
 for(let k=0;k<n;k++){
  if(distances[k]<band*band||levels[k]>z[k]){
   const q=(sqrt(distances[k])*4+.5)|0;
   sd[k]=128+(levels[k]>z[k]?-q:q);
  }
 }
 return sd;
}

