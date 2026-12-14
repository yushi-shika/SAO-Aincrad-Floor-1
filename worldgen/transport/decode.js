// Identical path on a decoder thread and under a worker-restricted policy.
// The frame table is bundled with the application, never supplied by a URL.
import {decompress} from 'fzstd';
import {restoreInPlace} from './restore.js';

const limit=50*1024*1024;
function length(n){
 if(!Number.isSafeInteger(n)||n<=0||n>limit)throw Error('Invalid archive length');
 return n;
}
export function originalSize(meta){return length(typeof meta==='number'?meta:meta?.size)}
export function unpackFrame(frame,meta){
 const size=originalSize(meta);
 if(!(frame instanceof ArrayBuffer))throw Error('Missing archive');
 const compressed=new Uint8Array(frame);
 if(typeof meta==='number')return decompress(compressed,new Uint8Array(size)).buffer;
 const packed=length(meta.packed),offset=length(meta.headroom);
 if(offset>8388608||packed<size||packed+offset>limit+8388608)throw Error('Invalid lane dimensions');
 const room=new Uint8Array(packed+offset);
 decompress(compressed,room.subarray(offset));
 // The header, section boundaries, and recovered checksum are validated
 // before anything is posted or put into the streaming geometry cache.
 restoreInPlace(room,offset,size);
 const out=room.buffer;
 if(out.transferToFixedLength)return out.transferToFixedLength(size);
 if(out.transfer)return out.transfer(size);
 return out.slice(0,size);
}

