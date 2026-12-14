// This worker never makes network requests. The decoder is bundled alongside
// the scene and each short-lived job owns a single frame.
import {unpackFrame} from './decode.js';
self.onmessage=({data})=>{
 try{
  const bytes=unpackFrame(data?.frame,data?.size);
  self.postMessage(bytes,[bytes]);
 }catch(e){
  self.postMessage({__decodeError:true,name:String(e?.name||'Error'),message:String(e?.message||e)});
 }
};
