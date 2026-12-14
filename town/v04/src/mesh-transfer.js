// Workers keep no Three.js objects alive once their backing arrays move.
// Preserve the exact packed integer formats and lamp lookups on receipt.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {collectLampBands,installLampBands} from './building-surface-lamps.js';

export function packMesh(g,transfers){
 const attributes=[];
 for(const [key,{array,itemSize,normalized}] of Object.entries(g.attributes)){
  attributes.push([key,array,itemSize,normalized]);
  transfers.push(array.buffer);
 }
 const index=g.index?.array;
 if(index)transfers.push(index.buffer);
 const {center,radius}=g.boundingSphere;
 return {index,attributes,bounds:[center.x,center.y,center.z,radius],
  lamps:collectLampBands(g.attributes.position.array),meta:g.userData};
}
export function unpackMesh(data){
 const g=new T.BufferGeometry();
 for(const [key,array,itemSize,normalized] of data.attributes)
  g.setAttribute(key,new T.BufferAttribute(array,itemSize,normalized));
 if(data.index)g.setIndex(new T.BufferAttribute(data.index,1));
 g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(data.bounds),data.bounds[3]);
 g.userData=data.meta;
 installLampBands(g.attributes.position.array,data.lamps);
 return g;
}
