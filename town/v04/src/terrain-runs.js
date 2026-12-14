// Neighbouring polar tiles very often pass the frustum and LOD tests
// together. Keep the tile tests unchanged, but sort the static index
// ranges spatially once. A gap in the visible ranges starts a new draw.
// No per-frame index buffer updates, multi-draw extension or extra sampler.
import * as T from '../../../work/node_modules/three/build/three.module.js';

function hilbert(x,y,size){
 let n=0;
 for(let s=size>>1;s>0;s>>=1){
  const i=(x&s)?1:0,j=(y&s)?1:0;
  n+=s*s*((3*i)^j);
  if(!j){
   if(i){x=s-1-x;y=s-1-y}
   const t=x;x=y;y=t;
  }
 }
 return n;
}

export function terrainRuns(tiles,nx,ny,make){
 const grid=T.MathUtils.ceilPowerOfTwo(Math.max(nx,ny));
 // The shoreline always uses the survey mesh, even in the reflection.
 // Keeping these tiles together avoids splitting runs in both dry lists.
 const ranges=[],box=new T.Box3();
 let total=0;
 for(let i=0;i<tiles.length;i++){
  const tile=tiles[i],order=hilbert(i%nx,Math.floor(i/nx),grid);
  box.union(tile.box);
  for(let level=1;level<=(tile.hasLake?1:2);level++){
   const data=level===1?tile.near:tile.far;
   ranges.push({tile,order:order+(tile.hasLake?0:level)*grid*grid,level,start:0,count:data.length});
   total+=data.length;
  }
 }
 ranges.sort((a,b)=>a.order-b.order);
 const packed=new Uint32Array(total);
 let end=0;
 for(const r of ranges){
  r.start=end;
  const a=r.level===1?'near':'far';
  packed.set(r.tile[a],end);end+=r.count;
  r.tile[a]=null;
 }
 const pool=[make(packed)],geometry=pool[0].geometry;
 // The initial range is also the uninterrupted full-resolution survey.
 // The first cull will replace it before the first visible pass.
 geometry.setDrawRange(0,ranges.find(r=>r.level===2)?.start??total);
 geometry.boundingSphere=box.getBoundingSphere(new T.Sphere());
 let active=0;
 function issue(begin,end){
  let mesh=pool[active];
  if(!mesh){
   mesh=make(null);
   // Share immutable attributes and their WebGL buffers across all runs.
   mesh.geometry.setIndex(geometry.index);
   mesh.geometry.boundingSphere=geometry.boundingSphere;
   pool.push(mesh);
  }
  mesh.geometry.setDrawRange(begin,end-begin);
  mesh.visible=true;
  active++;
 }
 return function draw(fr,eye,threshold){
  for(const tile of tiles){
   tile.level=!fr.intersectsBox(tile.box)?0:
    !tile.hasLake&&tile.box.distanceToPoint(eye)>threshold?2:1;
  }
  const previous=active;active=0;
  let first=-1;
  for(let i=0;i<ranges.length;i++){
   const r=ranges[i];
   if(r.tile.level===r.level){
    if(first<0)first=r.start;
   }else if(first>=0){
    issue(first,r.start);first=-1;
   }
  }
  if(first>=0)issue(first,total);
  for(let i=active;i<previous;i++)pool[i].visible=false;
 };
}

