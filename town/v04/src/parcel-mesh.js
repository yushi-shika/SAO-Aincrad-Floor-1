// Geometry for carried goods that are built at load instead of read from a
// bundle. A level of the catalogue names its recipe in `own`. The level
// keeps the offsets of a shipped mesh as well, inside the same quantisation
// frame, so a build without this hook still draws that older sack.
//   batches.js, attach():  const geom=tailored(level)||unpack(data,level,cl.tag);
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {sack} from './parcel-sack.js';
import {crate} from './parcel-crate.js';
const recipes={crate:(own,level)=>crate(own.tier,level),sack:(own,level)=>sack(own.mark,own.tier,level)};
// Vertex words and indices in the layout of plates.js `unpack`.
export function parcelMesh(level){
 const own=level.own;
 return own&&recipes[own.kind]?recipes[own.kind](own,level):null;
}
export function tailored(level){
 const made=parcelMesh(level);
 if(!made)return null;
 const g=new T.InstancedBufferGeometry(),words=new T.InterleavedBuffer(made.words,8);
 g.setAttribute('pointKey',new T.InterleavedBufferAttribute(words,4,0));
 g.setAttribute('uvOct',new T.InterleavedBufferAttribute(words,4,4,true));
 g.setIndex(new T.BufferAttribute(made.index,1));g.instanceCount=0;
 return g;
}
