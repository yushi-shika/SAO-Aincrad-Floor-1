// No build service is needed at runtime. The same assets are read from a
// relative directory on the web or a byte-for-byte archive in the local tour.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {MeshoptDecoder} from '../../../work/v4/meshopt/js/meshopt_decoder.mjs';
const decoder=new TextDecoder();
export const nextPaint=()=>new Promise(resolve=>{
 if(document.hidden){setTimeout(resolve,0);return}
 // A tab can become hidden between the test and its next frame.
 const timer=setTimeout(resolve,100);
 requestAnimationFrame(()=>{clearTimeout(timer);resolve()});
});
const assert=(condition,file)=>{if(!condition)throw Error('Invalid scene asset • '+file)};
const text=(b,off=0,n=b.byteLength)=>decoder.decode(new Uint8Array(b,off,n));
const u32=(b,off=0)=>new DataView(b).getUint32(off,true);
// Read directly into the final buffer when the server reports the uncompressed
// size. The opening indicator reflects the blocks actually received.
let report;
// Mesh offsets and placements have to come from the same release. Reuse
// unchanged files, but keep a new catalogue away from stale binary chunks.
const hashes=typeof __TOWN_DIGESTS__==='undefined'?{}:__TOWN_DIGESTS__;
const MAX_ASSET_BYTES=128*1024*1024;
const isAbort=e=>Boolean(e&&(e.name==='AbortError'||e.name==='TimeoutError'));
function abortError(signal){
 const r=signal?.reason;
 if(r&&typeof r==='object'&&(r.name==='AbortError'||r.name==='TimeoutError'))return r;
 if(typeof DOMException==='function')return new DOMException(r?String(r):'Cancelled','AbortError');
 const e=Error(r?String(r):'Cancelled');e.name='AbortError';return e;
}
function raceAbort(promise,signal,onCancel){
 if(!signal)return promise;
 if(signal.aborted){onCancel?.();return Promise.reject(abortError(signal))}
 return new Promise((resolve,reject)=>{
  const onAbort=()=>{onCancel?.();reject(abortError(signal))};
  signal.addEventListener('abort',onAbort,{once:true});
  promise.then(
   v=>{signal.removeEventListener('abort',onAbort);resolve(v)},
   e=>{signal.removeEventListener('abort',onAbort);reject(e)}
  );
 });
}
function waitRetry(ms,signal){
 if(signal?.aborted)return Promise.reject(abortError(signal));
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{
   signal?.removeEventListener('abort',onAbort);
   resolve();
  },ms);
  function onAbort(){
   clearTimeout(timer);
   reject(abortError(signal));
  }
  signal?.addEventListener('abort',onAbort,{once:true});
 });
}
function isHtmlPayload(buf){
 if(!buf||typeof buf.byteLength!=='number'||buf.byteLength<5)return false;
 const bytes=new Uint8Array(buf,0,Math.min(buf.byteLength,96));
 let i=0;
 if(bytes.length>=3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf)i=3;
 while(i<bytes.length&&(bytes[i]===32||bytes[i]===9||bytes[i]===10||bytes[i]===13))i++;
 if(i>=bytes.length||bytes[i]!==60)return false;
 const head=decoder.decode(bytes.subarray(i,Math.min(bytes.length,i+24))).toLowerCase();
 return head.startsWith('<!doctype html')||head.startsWith('<html')||head.startsWith('<head')||head.startsWith('<body')||head.startsWith('<script');
}
async function gunzip(name,buf,signal){
 if(signal?.aborted)throw abortError(signal);
 const ds=new DecompressionStream('gzip');
 if(!signal){
  try{return await new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer()}
  catch(e){throw Error(`gzip decompress (${name}): ${e?.message||e}`)}
 }
 const reader=new Blob([buf]).stream().pipeThrough(ds,{signal}).getReader();
 const parts=[];let total=0;
 try{
  while(true){
   if(signal.aborted)throw abortError(signal);
   const {done,value}=await raceAbort(reader.read(),signal,()=>reader.cancel().catch(()=>{}));
   if(done)break;
   const part=value instanceof Uint8Array?value:new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
   parts.push(part);total+=part.length;
  }
 }catch(e){
  reader.cancel().catch(()=>{});
  if(isAbort(e)||signal.aborted)throw isAbort(e)?e:abortError(signal);
  throw Error(`gzip decompress (${name}): ${e?.message||e}`);
 }finally{reader.releaseLock()}
 if(signal.aborted)throw abortError(signal);
 const merged=new Uint8Array(total);
 let at=0;
 for(const part of parts){merged.set(part,at);at+=part.length}
 return merged.buffer;
}
export function showTransfers(fn){report=fn}
async function receive(name,signal,attempt=0){
 if(signal?.aborted)throw abortError(signal);
 const r=await raceAbort(
  fetch('world/'+name+(hashes[name]?'?v='+hashes[name]:''),{cache:attempt>0?'reload':'default',signal}),
  signal
 );
 if(!r.ok){
  r.body?.cancel?.().catch?.(()=>{});
  const status=Number(r.status)||0;
  const err=Error(status>=400&&status<=599?`${name} HTTP ${status}`:`${name} HTTP ${status} fetch failed`);
  err.status=status;
  throw err;
 }
 const ct=String(r.headers?.get?.('content-type')||'');
 if(/\b(?:text\/html|application\/xhtml\+xml)\b/i.test(ct)){
  r.body?.cancel?.().catch?.(()=>{});
  throw Error(name+' fetch failed: unexpected HTML response');
 }
 const length=Number(r.headers?.get?.('content-length'));
 let out;
 if(!report||!r.body||r.headers?.has?.('content-encoding')||!(length>0&&length<=64*1024*1024)){
  out=await raceAbort(r.arrayBuffer(),signal,()=>r.body?.cancel?.().catch?.(()=>{}));
  report?.(name,out.byteLength);
 }else{
  const reader=r.body.getReader();
  let buffer=new Uint8Array(length),chunks=null,offset=0;
  try{
   while(true){
    if(signal?.aborted)throw abortError(signal);
    const {done,value}=await raceAbort(reader.read(),signal,()=>reader.cancel?.().catch?.(()=>{}));
    if(done)break;
    const part=value instanceof Uint8Array?value:new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
    if(offset+part.length>MAX_ASSET_BYTES)throw Error(name+' fetch failed: response too large');
    if(chunks){
     chunks.push(part);
    }else if(offset+part.length>buffer.length){
     chunks=offset?[buffer.subarray(0,offset),part]:[part];
     buffer=null;
    }else{
     buffer.set(part,offset);
    }
    offset+=part.length;
    report?.(name,offset);
   }
  }catch(e){
   reader.cancel?.().catch?.(()=>{});
   throw e;
  }finally{reader.releaseLock()}
  if(signal?.aborted)throw abortError(signal);
  if(chunks){
   const merged=new Uint8Array(offset);
   let at=0;
   for(const part of chunks){merged.set(part,at);at+=part.length}
   out=merged.buffer;
  }else{
   if(offset!==length)throw Error(`${name} fetch failed: truncated response (${offset}/${length})`);
   out=buffer.buffer;
  }
 }
 if(out.byteLength===0)throw Error(name+' fetch failed: empty response');
 if(isHtmlPayload(out))throw Error(name+' fetch failed: unexpected HTML response');
 return out;
}
export async function read(name,signal,tries=3){
 if(signal?.aborted)throw abortError(signal);
 const file='world/'+name;
 let buf;
 if(window.walkFiles){
  const str=window.walkFiles[file];
  if(typeof str!=='string')throw Error('Missing '+file);
  if(Uint8Array.fromBase64)buf=Uint8Array.fromBase64(str).buffer;
  else{
   const raw=atob(str),bytes=new Uint8Array(raw.length);
   for(let i=0;i<bytes.length;++i)bytes[i]=raw.charCodeAt(i);
   buf=bytes.buffer;
  }
 }else{
  const count=Math.max(1,tries|0);
  for(let attempt=0;attempt<count;attempt++){
   try{buf=await receive(name,signal,attempt);break}
   catch(e){
    if(attempt+1===count||signal?.aborted||isAbort(e))throw signal?.aborted&&!isAbort(e)?abortError(signal):e;
    await waitRetry(420*(attempt+1),signal);
   }
  }
 }
 if(signal?.aborted)throw abortError(signal);
 const h=buf.byteLength>=2?new Uint8Array(buf,0,2):null;
 if(h&&h[0]===31&&h[1]===139)buf=await gunzip(name,buf,signal);
 else if(buf.byteLength>=4&&h[0]===40&&h[1]===181&&u32(buf)===0xfd2fb528){
  if(typeof decodeFieldFrame!=='function')throw Error('Missing zstd decoder • '+name);
  buf=await decodeFieldFrame(name,signal?{frame:buf,signal}:buf);
 }
 return buf;
}
export async function catalogue(signal){
 await MeshoptDecoder.ready;
 const d=JSON.parse(text(await read('catalogue.bin',signal)));
 assert(d.revision===4&&d.objects.length,'catalogue');
 return d;
}
function linear(tex,mips=false,aniso=1){
 tex.magFilter=T.LinearFilter;tex.minFilter=mips?T.LinearMipmapLinearFilter:T.LinearFilter;
 tex.generateMipmaps=mips;tex.anisotropy=aniso;tex.needsUpdate=true;return tex;
}
function bitmap(content,reverse=false){
 return createImageBitmap(new Blob([content],{type:'image/webp'}),{
  premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:reverse?'flipY':'none'
 });
}
export async function imageMap(name,wrap=true,aniso=1,signal){
 // Upload a straight-alpha bitmap directly. In particular do not pass
 // the light map through a premultiplied, eight-bit Canvas backing store.
 const src=await bitmap(await read(name+'.webp',signal));
 if(signal?.aborted){src.close();throw abortError(signal)}
 const tex=new T.Texture(src);
 if(wrap)tex.wrapS=T.RepeatWrapping;
 tex.name=name;tex.flipY=false;
 tex.addEventListener('dispose',()=>src.close());
 return linear(tex,true,aniso);
}
export async function rainField(postfix,aniso=2,signal){
 const img=await bitmap(await read('rain'+postfix+'.webp',signal));
 let ctx;
 try{
  if(signal?.aborted)throw abortError(signal);
  const {width:w,height:h}=img;ctx=ctx2(w,h);
  ctx.drawImage(img,0,0);
  const src=ctx.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);
  for(let i=0;i<a.length;i++)a[i]=src[4*i];
  const t=new T.DataTexture(a,w,h,T.RedFormat);
  t.name='Rainfall';return linear(t,true,aniso);
 }finally{img.close();if(ctx)ctx.canvas.width=ctx.canvas.height=1}
}
function ctx2(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});
}
export async function indirect(suffix,signal){
 const src=await bitmap(await read('indirect'+suffix+'.webp',signal));
 let ctx;
 try{
  if(signal?.aborted)throw abortError(signal);
  const n=src.width/12,depth=src.height/n*2;
  assert(depth===40&&(n===256||n===128),'indirect');
  const buf=new Uint8Array(n*n*depth*6*4);
  // Interleave positions along Z inside each of the six hemispheres. The
  // sampler can then do all eight neighbouring probes in one filtered tap.
  ctx=ctx2(src.width,n);
  for(let i=0;i<depth/2;i++){
   if(signal?.aborted)throw abortError(signal);
   ctx.drawImage(src,0,n*i,12*n,n,0,0,n*12,n);
   const row=ctx.getImageData(0,0,12*n,n).data;
   for(let j=0;j<12;j++){
    const z=(j%6)*depth+2*i+(j>5?1:0);
    for(let y=0;y<n;y++){
     const s=4*n*(12*y+j);
     buf.set(row.subarray(s,s+n*4),4*n*(z*n+y));
    }
   }
  }
  return linear(new T.Data3DTexture(buf,n,n,depth*6));
 }finally{src.close();if(ctx)ctx.canvas.width=ctx.canvas.height=1}
}
// Four elevation bands, 24 azimuths each. Duplicate the first direction
// at the end of each band for seamless hardware interpolation across north.
export async function rainLight(signal){
 // The usual sky is a valid fallback. A missing optional reflection
 // cache must not hold the opening screen through the retry schedule.
 const timeout=AbortSignal.timeout?.(18000);
 const request=signal&&timeout&&AbortSignal.any?AbortSignal.any([signal,timeout]):timeout||signal;
 const src=await bitmap(await read('rain-light.webp',request,1));
 const w=104,h=160,layers=100;
 const ctx=ctx2(w*12,h);
 try{
  assert(src.width===w*12&&src.height===h*8,'directional light field');
  const buf=new Uint8Array(w*h*4*layers);
  for(let i=0;i<8;i++){
   ctx.drawImage(src,0,h*i,w*12,h,0,0,w*12,h);
   const strip=ctx.getImageData(0,0,w*12,h).data;
   for(let j=0;j<12;j++){
    const z=25*(i>>1)+12*(i&1)+j;
    for(let y=0;y<h;y++){
     const from=4*w*(12*y+j);
     buf.set(strip.subarray(from,from+w*4),4*w*(z*h+y));
    }
   }
  }
  const stride=w*h*4;
  for(let i=0;i<100;i+=25)buf.copyWithin((i+24)*stride,i*stride,(i+1)*stride);
  return linear(new T.Data3DTexture(buf,w,h,layers));
 }finally{src.close();ctx.canvas.width=ctx.canvas.height=1}
}
export async function transform(signal){
 const b=await read('display.bin',signal),n=u32(b),a=new Uint8Array(b,4);
 assert(n*n*n*3===a.length,'display');
 const pixels=new Uint8Array(n*n*n*4);
 for(let i=0,j=0,r=0,g=0,v=0;i<a.length;i+=3,j+=4){
  pixels[j]=r+=a[i];pixels[j+1]=g+=a[i+1];pixels[j+2]=v+=a[i+2];pixels[j+3]=255;
 }
 return linear(new T.Data3DTexture(pixels,n,n,n));
}
export async function surfaceTable(signal){
 const b=await read('parameters.bin',signal),width=u32(b),h=u32(b,4);
 assert((h===6||h===7||h>8&&width===398&&h<1024)&&width*h*16+8===b.byteLength,'parameters');
 if(h>8){
  // The seventh row is still the source for both texture presets.
  // Additional rows hold static point-light data and four depth quantiles.
  const [side,n,grid,cuts]=new Float32Array(b,8+7*width*16,4);
  assert((side===26||side===34||side===18)&&n===853&&grid===8*width+n*2&&cuts===grid+116*116*4&&
    Math.ceil((cuts+n*side*side/4)/width)===h,'lamp atlas');
 }
 const map=new T.DataTexture(new Float32Array(b,8),width,h,T.RGBAFormat,T.FloatType);
 map.needsUpdate=true;return map;
}
// Colour and surface relief have different close-up requirements. The
// last row contains their layer indices for the two sets of textures.
export function selectSurfaceSet(table,compact){
 const {data,width,height}=table.image;
 if(height<7)return;
 const from=6*width*4+(compact?0:2),to=2*width*4;
 for(let i=0;i<width*4;i+=4){
  data[to+i]=data[from+i];data[to+i+1]=data[from+i+1];
 }
 table.needsUpdate=true;
}
export async function paint(bank,suffix,aniso=4,onProgress,signal){
 const name='paint'+bank+suffix+'.bin';
 const b=await read(name,signal),n=u32(b),side=u32(b,4),lengths=new Uint32Array(b,8,n*2);
 assert(side>=256&&side<=2048&&n>0&&n<=128,name);
 const queue=[],depth=[0,0];let s=8+n*8;
 for(let i=0;i<lengths.length;i++){
  const k=i%2,size=lengths[i];
  if(size)queue.push([s,size,k,depth[k]++]);
  s+=size;
 }
 assert(s===b.byteLength,name);
 const tile=side*side*4;
 const data=depth.map(count=>new Uint8Array(tile*count));
 let cur=0,did=0;
 async function load(){
  const ctx=ctx2(side,side);ctx.globalCompositeOperation='copy';
  try{
   while(cur<queue.length){
    if(signal?.aborted)throw abortError(signal);
    const [offset,bytes,k,layer]=queue[cur++];
    const img=await bitmap(new Uint8Array(b,offset,bytes),true);
    try{
     if(signal?.aborted)throw abortError(signal);
     assert(img.width===side&&img.height===side,name);
     ctx.drawImage(img,0,0);
     data[k].set(ctx.getImageData(0,0,side,side).data,tile*layer);
    }finally{img.close()}
    did++;
    if(onProgress&&(did%6===0||did===queue.length))onProgress(did/queue.length);
   }
  }finally{ctx.canvas.width=ctx.canvas.height=1}
 }
 await Promise.all([load(),load(),load()]);
 return data.map((a,j)=>{
  const t=new T.DataArrayTexture(a,side,side,depth[j]);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.name=name+(j?'/detail':'/albedo');
  return linear(t,true,aniso);
 });
}
function animation(buffer,start,w,h){
 const a=new Uint16Array(buffer,start);
 assert(a.length===w*h*4,'animation');
 return linear(new T.DataTexture(a,w,h,T.RGBAFormat,T.HalfFloatType));
}
export async function movement(signal){
 const [a,b]=await Promise.all([read('bodies.bin',signal),read('splash.bin',signal)]),length=u32(a);
 const meta=JSON.parse(text(a,4,length));
 return {people:animation(a,4+length,meta.width,meta.height),splash:animation(b,0,1170,50),...meta};
}
export function unpack(b,level,category){
 const {o,n,f,w,v,t}=level;
 const bytes=new Uint8Array(n*w),wide=n>=65535,idx=wide?new Uint32Array(3*f):new Uint16Array(3*f);
 MeshoptDecoder.decodeVertexBuffer(bytes,n,w,new Uint8Array(b,o,v));
 MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer),3*f,wide?4:2,new Uint8Array(b,o+v,t));
 const g=new T.InstancedBufferGeometry(),words=new T.InterleavedBuffer(new Uint16Array(bytes.buffer),w/2);
 g.setAttribute('pointKey',new T.InterleavedBufferAttribute(words,4,0));
 g.setAttribute('uvOct',new T.InterleavedBufferAttribute(words,4,4,true));
 if(category==='canopy'){
  assert(w===24,'spray pivots');
  g.setAttribute('leafPivot',new T.InterleavedBufferAttribute(words,4,8));
 }
 if(category==='actor'){
  // Use a single interleaved upload for skinned meshes as well. A pair
  // of 8-bit influences occupies one 16-bit attribute component.
  g.setAttribute('skinKey',new T.InterleavedBufferAttribute(words,4,8));
  g.setAttribute('costume',new T.InterleavedBufferAttribute(words,2,12));
 }
 if(category==='jet'||category==='drop')g.setAttribute('particle',new T.InterleavedBufferAttribute(words,1,8));
 g.setIndex(new T.BufferAttribute(idx,1));g.instanceCount=0;
 return g;
}
