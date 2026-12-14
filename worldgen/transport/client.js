// Injected only in the hosted build. A non-detached source is retained until
// a job has succeeded so restricted worker policies can fall back locally.
import {originalSize,unpackFrame} from './decode.js';
const frames=JSON.parse(__FIELD_FRAMES__);
const workerText=__FIELD_WORKER__;
const DECODE_TAG=/Block length|Invalid archive|Invalid lane|Invalid scene|Missing zstd|Unknown frame|unexpected EOF|CRC|zstd|gzip|decompress|corrupt/i;
const isAbort=e=>Boolean(e&&(e.name==='AbortError'||e.name==='TimeoutError'));
function abortError(signal){
 const r=signal?.reason;
 if(r&&typeof r==='object'&&(r.name==='AbortError'||r.name==='TimeoutError'))return r;
 if(typeof DOMException==='function')return new DOMException(r?String(r):'Cancelled','AbortError');
 const e=Error(r?String(r):'Cancelled');e.name='AbortError';return e;
}
function formatDecodeError(name,e){
 const msg=String(e?.message||e||'decode failed');
 const out=Error(DECODE_TAG.test(msg)?msg:`zstd decompress (${name}): ${msg}`);
 out.code='DECODE_ERROR';
 return out;
}
function background(frame,size,signal){
 if(signal?.aborted)return Promise.reject(abortError(signal));
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([workerText],{type:'text/javascript'}));
  let worker,deadline,settled=false;
  function done(){
   if(settled)return false;
   settled=true;
   clearTimeout(deadline);
   signal?.removeEventListener('abort',onAbort);
   worker?.terminate();
   URL.revokeObjectURL(url);
   return true;
  }
  function onAbort(){if(done())reject(abortError(signal))}
  function fallback(e){if(done())reject({workerFailure:true,cause:e})}
  signal?.addEventListener('abort',onAbort,{once:true});
  try{
   worker=new Worker(url,{name:'Stone and timber'});
   worker.onmessage=e=>{
    if(!done())return;
    const d=e.data;
    if(d&&typeof d==='object'&&d.__decodeError){
     reject({decodeFailure:true,name:d.name,message:d.message});
     return;
    }
    resolve(d);
   };
   worker.onerror=e=>{e.preventDefault();fallback(e)};
   worker.onmessageerror=fallback;
   deadline=setTimeout(()=>fallback(Error('Worker timeout')),22000);
   worker.postMessage({frame,size});
  }catch(e){fallback(e)}
 });
}
async function inflate(name,frame,signal){
 if(signal?.aborted)throw abortError(signal);
 let meta,size;
 try{
  meta=frames[name];
  size=originalSize(meta);
  if(!(frame instanceof ArrayBuffer))throw Error('Missing archive');
 }catch(e){
  throw formatDecodeError(name,e);
 }
 let out;
 try{
  out=await background(frame,meta,signal);
 }catch(e){
  if(isAbort(e)||signal?.aborted)throw isAbort(e)?e:abortError(signal);
  if(e&&e.decodeFailure)throw formatDecodeError(name,e);
  try{
   out=unpackFrame(frame,meta);
  }catch(err){
   throw formatDecodeError(name,err);
  }
 }
 if(signal?.aborted)throw abortError(signal);
 if(!(out instanceof ArrayBuffer)||out.byteLength!==size)throw formatDecodeError(name,Error('Block length '+name));
 return out;
}
export function decodeFieldFrame(name,input){
 const wrapped=input&&typeof input==='object'&&!(input instanceof ArrayBuffer)&&!ArrayBuffer.isView(input)&&'frame' in input;
 const frame=wrapped?input.frame:input;
 const signal=wrapped?input.signal:arguments[2];
 return inflate(name,frame,signal);
}
