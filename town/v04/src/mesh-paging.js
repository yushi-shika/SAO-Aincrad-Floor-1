import {unpackMesh} from './mesh-transfer.js';

// The worker is a prefetcher. The renderer remains deterministic even if
// workers are disabled, a file is opened offline or the map jumps 2 km.
// A running job is never a dependency of the colour, shadow or hit tests.
export function createPaging(buffer){
 if(typeof firstFloorApplication!=='function'||typeof Worker!=='function')return;
 let link,worker,watchdog;
 const armed=new Map(),villages=new Map(),failed=new Set();
 const light=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const maxBytes=(light?13:25)*1024*1024;
 const villageCap=light?1:2;
 let loading=null,ready=false,step=0,serial=0,pending=false;
 function dispose(){
  clearTimeout(watchdog);
  if(link)URL.revokeObjectURL(link);
  link=null;
  worker?.terminate();worker=null;
  ready=false;loading=null;
  armed.clear();villages.clear();failed.clear();
 }
 function received({data}){
  clearTimeout(watchdog);
  if(data.loaded){
   if(link)URL.revokeObjectURL(link);
   link=null;ready=true;
  }else{
   if(!loading){dispose();return}
   if(data.failed||!data.parcel||!Number.isFinite(data.size)){
    failed.add(loading.key);armed.delete(loading.key);loading=null;schedule();return;
   }
   if(data.ticket!==loading.ticket){dispose();return}
   // The row might have been used synchronously or left behind during
   // a map jump. Dropping its reference returns all buffers to the GC.
   if(armed.get(loading.key)===loading){
    loading.result=data.parcel;
    loading.bytes=data.size;
   }
   loading=null;
  }
  schedule();
 }
 function launch(){
  if(!worker||!ready||loading)return;
  let selected=null,bytes=0,cities=0,coarse=0;
  for(const [k,r] of armed){
   if(step-r.seen>1){armed.delete(k);continue}
   if(r.result){
    if(!r.village)bytes+=r.bytes;else if(r.stage<2)cities++;else coarse+=r.bytes;
   }
  }
  for(const r of armed.values()){
   if(r.result)continue;
   if(r.village?(r.stage<2?cities>=villageCap:coarse>=maxBytes/2):bytes>=maxBytes)continue;
   if(!selected||r.cost<selected.cost)selected=r;
  }
  if(!selected)return;
  const {id,stage,village}=selected;
  const ticket=++serial;
  loading=selected;loading.ticket=ticket;
  watchdog=setTimeout(dispose,18000);
  try{
   if(village){
    // The source is a view into a 45 MB immutable pack. Send only this
    // town and transfer the short copy, never clone the whole pack.
    const {origin,scale,n,triangles,bytes,data}=villages.get(id);
    const local=data.slice();
    worker.postMessage({id,stage,ticket,row:{origin,scale,n,triangles,bytes,data:local}},[local.buffer]);
   }else worker.postMessage({id,stage,ticket});
  }catch{dispose()}
 }
 function schedule(){
  if(pending||!worker||loading||!ready)return;
  pending=true;
  queueMicrotask(()=>{pending=false;launch()});
 }
 function want(key,id,stage,cost,village=false){
  if(failed.has(key))return;
  let rec=armed.get(key);
  if(!rec){
   rec={key,id,stage,cost,village};
   armed.set(key,rec);
  }
  rec.seen=step;rec.cost=cost;
 }
 // Worker data is only an optimisation. Reject a partial transfer and
 // let the same builder run synchronously, without losing other requests.
 function valid(data){
  return data?.bounds?.length===4&&data.bounds.every(Number.isFinite)&&
   Array.isArray(data.attributes)&&data.attributes.length>0&&
   data.attributes.every(a=>Array.isArray(a)&&ArrayBuffer.isView(a[1])&&a[2]>0&&a[1].length%a[2]===0)&&
   data.attributes.some(a=>a[0]==='position')&&(!data.index||ArrayBuffer.isView(data.index));
 }
 function take(key){
  const rec=armed.get(key);
  if(!rec)return;
  armed.delete(key);
  return rec.result;
 }
 try{
  link=URL.createObjectURL(new Blob(['(',firstFloorApplication.toString(),')();'],{type:'text/javascript'}));
  worker=new Worker(link,{name:'Stonework'});
  worker.onmessage=received;
  worker.onerror=e=>{e.preventDefault();dispose()};
  worker.onmessageerror=dispose;
  watchdog=setTimeout(dispose,24000);
  // Keep the one real survey alive on the main thread. This ordinary
  // structured clone is ~5 MB once, before the first frame.
  worker.postMessage({terrain:buffer});
 }catch{dispose();return}
 return {
  dispose,
  villages(rows){if(worker)for(const row of rows)villages.set(row.key,row)},
  begin(){
   step++;
   if(armed.size)schedule();
  },
  yard(id,d,close,mid){
   if(!worker)return;
   if(close===-1&&d>99&&d<=(light?153:171))want('h'+id,id,2,d-100);
   if(mid===-1&&d>=184&&d<244)want('m'+id,id,1,d-181);
   else if(mid===-1&&d<46&&d>18)want('m'+id,id,1,49-d);
   if(armed.size)schedule();
  },
  workshop(id,stage){
   if(stage===0)return null;
   const key=(stage===2?'h':'m')+id,file=take(key);
   if(!file)return null;
   if(Number.isFinite(file.x+file.y+file.z)&&Array.isArray(file.parts)&&file.parts.every(part=>valid(part.baked)))return file;
   failed.add(key);return null;
  },
  approach(id,stage,cost){
   if(!worker||!villages.has(id))return;
   // village-range.js names the tier and the metres left. The two finest
   // tiers still count as whole towns, the three coarse ones by size.
   want('t'+stage+id,id,stage,cost,true);
   schedule();
  },
  settlement(id,stage){
   const key='t'+stage+id,data=take(key);
   if(!data)return null;
   try{if(valid(data))return unpackMesh(data)}catch{}
   failed.add(key);return null;
  }
 };
}
