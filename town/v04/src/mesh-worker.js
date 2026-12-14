import {region} from './region.js';
import {quarters} from './quarters.js';
import {countryside} from './countryside.js';
import {farmsteads} from './farmstead.js';
import {makeLookout} from './lookout.js';
import {buildSite} from './craft.js';
import {geometry} from './craft-view.js';
import {stamp} from './villages.js';
import {packMesh} from './mesh-transfer.js';

// One job in flight. The client owns the queue so a camera jump is able to
// discard obsolete work without a backlog of large transferred buffers.
export function buildParcels(bytes){
 const world=region(bytes);
 const sites=new Map([...quarters,...countryside,...farmsteads,makeLookout(world)].map(s=>[s.id,s]));
 return ({id,stage,row})=>{
  const transfer=[];
  let parcel;
  if(row){
   parcel=packMesh(stamp({...row,key:id},row.data,stage),transfer);
  }else{
   const site=sites.get(id);
   if(!site)throw Error('Missing plot '+id);
   const {x,y,z,parts}=buildSite(site,world,stage);
   parcel={x,y,z,parts:[]};
   for(const part of parts){
    if(!part.index.length)continue;
    const bake=stage===2&&!part.pivot?world.access.get(id):null;
    const baked=packMesh(geometry(part,bake),transfer);
    parcel.parts.push({baked,pivot:part.pivot,axis:part.axis,speed:part.speed,motions:part.motions});
   }
  }
  const size=transfer.reduce((a,b)=>a+b.byteLength,0);
  return {parcel,transfer,size};
 };
}
export function listen(){
 let build;
 self.onmessage=({data})=>{
  try{
   if(data.terrain){
    build=buildParcels(data.terrain);
    self.postMessage({loaded:true});
    return;
   }
   const {parcel,transfer,size}=build(data);
   self.postMessage({ticket:data.ticket,parcel,size},transfer);
  }catch(e){
   self.postMessage({failed:String(e.message)});
  }
 };
}
