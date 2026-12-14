// A failed Promise.all does not stop its other requests. Keep ownership of
// each result until the *whole* set can be installed. Bitmaps and the mesh
// worker may resolve even after a cancelled load has already returned.
export function loadSet(parent){
 const controller=new AbortController(),signal=controller.signal;
 const pending=new Set();
 const fail=()=>{throw new DOMException('Loading cancelled','AbortError')};
 function release(item){
  try{item?.dispose?.()}catch(e){console.warn(e)}
 }
 function close(){
  parent?.removeEventListener('abort',close);
  controller.abort();
  for(const item of pending)release(item);
  pending.clear();
 }
 if(parent?.aborted)close();
 else parent?.addEventListener('abort',close,{once:true});
 function hold(value){
  if(value==null)return value;
  const items=Array.isArray(value)?value:[value];
  if(signal.aborted){items.forEach(release);fail()}
  for(const item of items)pending.add(item);
  return value;
 }
 function finish(){
  if(signal.aborted)fail();
  parent?.removeEventListener('abort',close);
  pending.clear();
 }
 return {hold,signal,finish,close};
}

