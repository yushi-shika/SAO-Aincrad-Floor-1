// The three counters outside the regular markets have no common plot
// footprint. Use index ranges and shelf frames carried by the paging worker.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {tradeIndex} from './market-stock.js';
import {collectLampBands,installLampBands} from './building-surface-lamps.js';
import {tidyCounter} from './fresh-linen.js';

const systems=new WeakMap();
export function prepareCounter(g){
 if(systems.has(g))return systems.get(g);
 const motions=g.userData.motions||[];
 const stock=motions.filter(m=>m.kind==='stock');
 const frames=motions.filter(m=>m.kind==='counter');
 if(!stock.length&&!frames.length){systems.set(g,null);return null}
 const cut=stock.length?[g.index.count]:null;
 const stockMask=stock.length?tradeIndex(g,cut,stock.map(m=>[m.start,m.end,1])):null;
 const lamp=frames.find(f=>f.model==='lamp');
 const positions=g.attributes.position.array;
 const full=lamp&&collectLampBands(positions);
 const night=[];
 if(full)for(let i=0;i<full.length;i+=4){
  if(Math.hypot(full[i]-lamp.x,full[i+1]-lamp.y,full[i+2]-lamp.z)>.095)
   night.push(full[i],full[i+1],full[i+2],full[i+3]);
 }
 let closedState=false;
 const api={frames,change(closed){
  const next=!!closed;
  if(stockMask){
   if(!stockMask.update(next?1:0))return false;
   g.setDrawRange(0,cut[0]);
  }else{
   if(closedState===next)return false;
   closedState=next;
  }
  if(full)installLampBands(positions,next?night:full);
  return true;
 }};
 systems.set(g,api);
 return api;
}

export function counterMesh({site,stage},world,frames){
 const empty={...site,yaw:0,build(k){
  for(const {x,y,z,angle,model} of frames)if(model!=='lamp')tidyCounter(k.frame(x,y,z,angle),model);
 }};
 return buildSite(empty,world,stage).parts[0];
}
// Every part is owned and released by its level. A new marker invalidates
// the local depth tile, even if the sun and the camera have stood still.
const shutMarker=[];
export function updateCounters(row,isClosed,world,group,geometry){
 const shut=!!isClosed?.(row.site.id,0);
 for(const slot of row.levels){
  if(slot.stage<0)continue;
  const base=slot.parts[0],state=prepareCounter(base.mesh.geometry);
  if(!state||!state.change(shut))continue;
  let extra=slot.parts.find(part=>part.afterHours);
  if(shut&&!extra){
   const panel=counterMesh(slot,world,state.frames);
   if(panel.index.length){
    const g=geometry(panel);
    const mesh=new T.Mesh(g,base.mesh.material),copy=new T.Mesh(g,base.copy.material);
    mesh.name=base.mesh.name+' / closing';
    mesh.matrixAutoUpdate=copy.matrixAutoUpdate=false;
    mesh.position.copy(base.mesh.position);
    mesh.matrix.copy(base.mesh.matrix);copy.matrix.copy(base.copy.matrix);
    mesh.matrixWorldNeedsUpdate=copy.matrixWorldNeedsUpdate=true;
    mesh.visible=false;mesh.userData.yardWeight=slot.weight;
    group.add(mesh);slot.parts.push(extra={mesh,copy,afterHours:true});
   }
  }
  if(extra)extra.copy.visible=shut;
  slot.covers=shut?shutMarker:null;
 }
}
