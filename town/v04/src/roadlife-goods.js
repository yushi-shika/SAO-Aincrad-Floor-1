// Intact lids, hardware and pottery come from the common catalogue.
// Transport uses matching crate and sack frames with fitted grips.
import {crateLoad} from './parcel-crate.js';
import {sackLoad} from './parcel-grip.js';
import {marks} from './parcel-sack.js';
const stock={
 crate:[[140,'S08'],[141,'S08'],[406,'C04']],sack:[[408,'C04']],jug:[[164,'S03']]
};
export const loads={
 // Object scale, height below the palm centre and lateral hand position.
 crate:crateLoad,sack:sackLoad,jug:[.586,.115,.095]
};
// A thing in the hands is looked at from an arm's length. Hold the two
// finest meshes of the vessel for longer than a pot on a distant shelf.
const hold={jug:[4.4,10.5]};
// The sack's quantisation frame across the carrier: the palms lie 0.22 to
// 0.24 units from the middle, outside the shipped sack's own frame.
const across=[-.246,.492];
// Woven stripes tell whose grain it is: one pattern for each settlement.
const owners={horunka:0,medai:1,town:2,market:3,city:0};
// Unbleached, sun bleached and dark retted hemp as instance tints of the
// dyed cloth row (parcel-sack.js `yarn.hemp`).
const hemp=[[1.02,.72,.44],[1.14,.9,.62],[.87,.61,.38],[1.07,.8,.5]];
function seed(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 return h>>>0;
}
export function provisions(data){
 const models=data.objects;
 for(let i=models.length-1;i>=0;i--)if(models[i].props.roadParcel)models.splice(i,1);
 const parts=new Map();
 let next=models.reduce((n,o)=>Math.max(n,o.i),0)+1;
 function part(id,kind,load,lead,mark){
  const key=mark==null?id:id+'/'+mark;
  if(parts.has(key))return parts.get(key);
  const original=models.find(m=>m.i===id&&m.k===kind);
  if(!original)return;
  const groups=original.groups.map(g=>({
   ...g,levels:g.levels.map((l,tier)=>{
    const level={...l};
    if(hold[load]?.[tier])level.d=Math.max(l.d,hold[load][tier]);
    if(mark!=null){
     // Every tier shares the finest frame, widened across the carrier.
     const frame=g.levels[0];
     level.base=[across[0],frame.base[1],frame.base[2],l.base[3],l.base[4]];
     level.span=[across[1],frame.span[1],frame.span[2],l.span[3],l.span[4]];
     level.own={kind:'sack',mark,tier:Math.min(tier,3)};
    }
    if(load==='crate'&&id===140){
     const frame=g.levels[0];
     level.base=[...frame.base];
     level.span=[...frame.span];
     level.own={kind:'crate',tier:Math.min(tier,3)};
    }
    return level;
   }),outline:g.outline&&{...g.outline},remote:g.remote&&{...g.remote}
  }));
  // Audits count one main piece for each carrier. Fittings that ride on
  // it (the latch and the lid) carry the latch's number.
  const model={k:'C06',i:next++,props:{roadParcel:lead?id:141,stock:id},groups,instances:[]};
  if(mark!=null)model.props.mark=marks[mark].name;
  models.push(model);parts.set(key,model);return model;
 }
 return function pack(p){
  const {name,district,load}=p[14];
  const sack=load==='sack',mark=sack?(owners[district]??seed(district)%marks.length):null;
  stock[load].forEach(([id,kind],n)=>{
   const model=part(id,kind,load,n===0,mark);if(!model)return;
   const tint=sack?hemp[seed(name)%hemp.length]:load==='jug'?[.87,.96,1.06]:[1,.95,.91];
   model.instances.push([...p.slice(0,3),0,0,0,1,1,1,1,...tint,1,{parent:name,district,parcel:load,limit:57}]);
  });
 };
}
