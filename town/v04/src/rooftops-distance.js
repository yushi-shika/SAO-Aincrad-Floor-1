import * as T from '../../../work/node_modules/three/build/three.module.js';

// At a few hundred metres the arches and roof pitches still matter but a
// separate triangle for every handle or carved leaf does not. This is a
// second index list over the SAME uploaded vertices and instance buffer.
// The full element order used for walking, collision and shadows is intact.
const areas={A01:.118,A02:.101,A04:.233,A07:.083,H01:.205,R01:1.23,R02:1.46,R03:1.23};
export function distantElements(cl,level,geom,compact){
 const cut=areas[cl.k];
 if(!cut||level!==(cl.remote||cl.tiers[cl.tiers.length-1]))return;
 const data=geom.attributes.pointKey.data,p=data.array,step=data.stride,idx=geom.index.array;
 const sx=level.span[0]/65535,sy=level.span[1]/65535,sz=level.span[2]/65535;
 const index=new idx.constructor(idx.length);
 let size=0;
 for(let i=0;i<idx.length;i+=3){
  const u=idx[i]*step,v=idx[i+1]*step,w=idx[i+2]*step;
  const ax=(p[v]-p[u])*sx,ay=(p[v+1]-p[u+1])*sy,az=(p[v+2]-p[u+2])*sz;
  const bx=(p[w]-p[u])*sx,by=(p[w+1]-p[u+1])*sy,bz=(p[w+2]-p[u+2])*sz;
  const area4=(ay*bz-az*by)**2+(az*bx-ax*bz)**2+(ax*by-ay*bx)**2;
  if(area4<4*cut*cut)continue;
  index[size++]=idx[i];index[size++]=idx[i+1];index[size++]=idx[i+2];
 }
 if(!size||size>idx.length*.87)return;
 const outline=level.airGeometry=new T.InstancedBufferGeometry();
 for(const key of Object.keys(geom.attributes))outline.setAttribute(key,geom.attributes[key]);
 outline.setIndex(new T.BufferAttribute(index.slice(0,size),1));
 outline.index.onUpload(function(){this.array=null});
 outline.boundingSphere=geom.boundingSphere;
 // The scene can close on the street or in mid-flight. Dispose both index
 // buffers regardless of which one is bound to the mesh in the last pass.
 function release(event){
  geom.removeEventListener('dispose',release);outline.removeEventListener('dispose',release);
  (event.target===geom?outline:geom).dispose();
 }
 geom.addEventListener('dispose',release);outline.addEventListener('dispose',release);
}
