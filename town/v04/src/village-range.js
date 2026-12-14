import * as T from '../../../work/node_modules/three/build/three.module.js';
import {ruinTiers} from './ruin-range.js';

export function villageTiers(key,faces,flags,x,y,z,a,b,c,brightness,wide){
 return ruinTiers(key,faces,flags,x,y,z,a,b,c,brightness,wide);
}

// Inner edge, outer edge and release distance in metres. The release point
// is always before the following fade. At most one finer tier stays resident.
const village=[[246,292,345],[450,514,600],[780,904,1040],[1400,1620,1820]];
const spire=[village[0],village[1],[1430,1690,1930],[2740,3160,3560]];
function fraction(x,a,b){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
export function villageRange(distance,tower,ground,limit){
 const steps=tower?spire:village;
 for(let i=0;i<4;i++){
  const edge=steps[i];
  if(distance<edge[1])return i+fraction(distance,edge[0],edge[1]);
 }
 return 4+fraction(ground,limit-180,limit);
}
// Which tier the renderer will ask for next, with the metres left (that orders the queue).
// On screen: the coarser tier it swaps to at the release distance when leaving, or the next finer
// one a little before its edge when arriving. Not drawn (behind the visitor or past the limit):
// only what the queue held before, the two finest tiers close to a town, plus the far silhouette,
// which is at most 0.45 MB. A mid-range tier is never kept for a place nobody is looking at.
export function nextVillage(distance,level,tower,lead=78){
 const steps=tower?spire:village,out=[];
 const tier=x=>{let s=0;while(s<4&&x>=steps[s][1])s++;return s};
 const now=tier(distance),ahead=tier(distance-lead);
 if(level<0){
  if(now<2||now===4)out.push([now,now<4?distance-steps[now][1]:0]);
  if(ahead<now&&ahead<2)out.push([ahead,distance-steps[ahead][1]]);
 }else if(now>level)out.push([now,steps[level][2]-distance]);
 else if(ahead<level)out.push([ahead,distance-steps[ahead][1]]);
 return out;
}
export function keepVillage(level,tower){
 return level===4?Infinity:(tower?spire:village)[level][2];
}

// No second copy of the charts, positions, lamps or lighting. The full
// soup keeps its packed triangle order. On retreat, only the next coarser
// faces need an index, and only until the finer data can be retired. Keep
// the full and indexed views distinct for the overhead collision cache.
export function retreatView(full,level){
 const t=full.attributes.villageTier.array;
 let count=0;
 for(let i=0;i<t.length;i+=3)if(t[i]>level)count+=3;
 const index=t.length>65535?new Uint32Array(count):new Uint16Array(count);
 for(let i=0,k=0;i<t.length;i+=3)if(t[i]>level){
  index[k++]=i;index[k++]=i+1;index[k++]=i+2;
 }
 const geometry=new T.BufferGeometry();
 for(const key of Object.keys(full.attributes))geometry.setAttribute(key,full.attributes[key]);
 geometry.boundingSphere=full.boundingSphere;
 geometry.setIndex(new T.BufferAttribute(index,1));
 return geometry;
}

// The complete settlement uses the entire packed vertex pool. Bound those
// unique points once instead of walking every expanded corner of a facade.
// A shorter tier has to use its actual subset. Keep exactly the same box
// midpoint and maximum squared distance as BufferGeometry's sphere.
export function villageSphere(stage,position,x,y,z){
 const step=stage?3:1;
 if(stage){
  x=position;y=position.subarray(1);z=position.subarray(2);
 }
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let i=0;i<x.length;i+=step){
  x0=Math.min(x0,x[i]);x1=Math.max(x1,x[i]);
  y0=Math.min(y0,y[i]);y1=Math.max(y1,y[i]);
  z0=Math.min(z0,z[i]);z1=Math.max(z1,z[i]);
 }
 const c=new T.Vector3((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5);
 let r=0;
 for(let i=0;i<x.length;i+=step){
  const a=c.x-x[i],b=c.y-y[i],d=c.z-z[i];
  r=Math.max(r,a*a+b*b+d*d);
 }
 return new T.Sphere(c,Math.sqrt(r));
}
