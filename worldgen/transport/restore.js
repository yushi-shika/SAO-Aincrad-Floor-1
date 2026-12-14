// Lossless inverse of split.mjs. No imports, no I/O, no globals beyond typed
// arrays, so the same text runs in the decode worker and in the page fallback.
//
// A split archive is the original bundle with its bytes regrouped: every byte
// of the vertex streams is moved next to bytes of the same lane and width so
// the general-purpose compressor sees uniform runs. Nothing is re-encoded.
//
//   archive   magic 'LNS1' | size | crc32(original) | sections
//   section   'SG' index:u16 | bytes | records | lanes | crc32(head + tables)
//             records x (offset in section, vertices << 8 | byte width)
//             lanes   x (id, length), ascending id
//             lane bytes back to back; their lengths sum to `bytes`
//   lane id   8 * byte position + class, class 1..4 = 2/4/8/16 byte groups,
//             5 = escaped values, 6 = plain column, 7 = group widths
//             256 = column modes, 257 = everything outside the vertex streams
//
// All integers are little-endian u32. Sections cover the original in order and
// can be restored one at a time (createRestorer) or all at once (restore).
const MAGIC=0x31534e4c,MARK=0x4753,HEAD=16,FIXED=20,MODES=256,REST=257,LANES=258;
let crcTable=null,escapes=null;
function prepare(){
 crcTable=new Int32Array(2048);
 for(let i=0;i<256;i++){
  let c=i;
  for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1;
  crcTable[i]=c;
 }
 for(let i=0;i<256;i++)for(let t=1;t<8;t++){
  const c=crcTable[(t-1)*256+i];
  crcTable[t*256+i]=crcTable[c&255]^(c>>>8);
 }
 // Number of escaped values announced by one packed byte of 1, 2 or 4 bit
 // fields: a field with every bit set is followed by a full byte elsewhere.
 escapes=new Uint8Array(1024);
 for(let i=0;i<256;i++){
  let one=0,two=0;
  for(let n=i;n;n>>=1)one+=n&1;
  for(let n=i;n;n>>=2)two+=(n&3)===3;
  escapes[256+i]=one;
  escapes[512+i]=two;
  escapes[768+i]=((i>>4)===15)+((i&15)===15);
 }
}
function fail(what){throw Error('Lane archive: '+what)}
function u32(b,p){return(b[p]|b[p+1]<<8|b[p+2]<<16|b[p+3]<<24)>>>0}
// Standard CRC-32 (zlib, PNG). `state` chains calls; start from 0.
function crc32(b,p,end,state){
 const t=crcTable;
 let c=~state;
 for(;end-p>=8;p+=8){
  c^=b[p]|b[p+1]<<8|b[p+2]<<16|b[p+3]<<24;
  c=t[1792+(c&255)]^t[1536+(c>>>8&255)]^t[1280+(c>>>16&255)]^t[1024+(c>>>24)]^
    t[768+b[p+4]]^t[512+b[p+5]]^t[256+b[p+6]]^t[b[p+7]];
 }
 for(;p<end;p++)c=t[(c^b[p])&255]^(c>>>8);
 return ~c>>>0;
}
function readHead(b){
 if(u32(b,0)!==MAGIC)fail('not a split bundle');
 return{size:u32(b,4),crc32:u32(b,8),sections:u32(b,12)};
}
// Length of the section whose fixed head starts at p. `room` is the number of
// original bytes not yet produced; it bounds every count before any allocation.
function sectionLength(b,p,index,room){
 if(u32(b,p)!==(MARK|index<<16)>>>0)fail('section '+index+' boundary');
 const bytes=u32(b,p+4),records=u32(b,p+8),lanes=u32(b,p+12);
 if(bytes===0||bytes>room||records>bytes/25||lanes===0||lanes>LANES)fail('section '+index+' head');
 return FIXED+8*records+8*lanes+bytes;
}
// Restores one complete section from src[p..] into out[base..] and returns
// the number of original bytes written. `at` and `stop` are scratch (258 each).
function section(src,p,out,base,index,at,stop){
 const bytes=u32(src,p+4),records=u32(src,p+8),lanes=u32(src,p+12);
 const rec=p+FIXED,tab=rec+8*records,x=escapes;
 if(crc32(src,rec,tab+8*lanes,crc32(src,p,p+16,0))!==u32(src,p+16))fail('section '+index+' tables');
 at.fill(0);stop.fill(0);
 let data=tab+8*lanes,previous=0,total=0;
 for(let s=0;s<lanes;s++){
  const id=u32(src,tab+8*s),length=u32(src,tab+8*s+4);
  if(id<=previous||id>REST||(id<MODES&&(id&7)===0)||length===0||length>bytes-total)fail('section '+index+' lane table');
  previous=id;total+=length;
  at[id]=data;data+=length;stop[id]=data;
 }
 if(total!==bytes)fail('section '+index+' lane lengths');
 let pos=base;
 for(let r=0;r<records;r++){
  const start=u32(src,rec+8*r),packed=u32(src,rec+8*r+4),n=packed>>>8,w=packed&255;
  const lead=start+1-(pos-base);
  if(w<4||w>32||w&3||lead<1||start>=bytes)fail('section '+index+' record '+r);
  let a=at[REST];
  if(a+lead>stop[REST])fail('section '+index+' lane '+REST);
  at[REST]=a+lead;
  if(lead<64)for(let e=a+lead;a<e;)out[pos++]=src[a++];
  else{out.set(src.subarray(a,a+lead),pos);pos+=lead}
  const quarter=w>>2;
  for(let i=0;i<n;i+=256){
   const count=n-i<256?n-i:256,groups=(count+15)>>4,widths=(groups+3)>>2;
   const modes=at[MODES];
   if(modes+quarter>stop[MODES])fail('section '+index+' lane '+MODES);
   at[MODES]=modes+quarter;
   for(let q=0;q<quarter;q++)out[pos++]=src[modes+q];
   for(let j=0;j<w;j++){
    const mode=(src[modes+(j>>2)]>>((j&3)*2))&3,lane=j*8;
    if(mode===2)continue;
    if(mode===3){
     a=at[lane+6];
     if(a+count>stop[lane+6])fail('section '+index+' lane '+(lane+6));
     at[lane+6]=a+count;
     for(const e=a+count;a<e;)out[pos++]=src[a++];
     continue;
    }
    const tags=at[lane+7];
    if(tags+widths>stop[lane+7])fail('section '+index+' lane '+(lane+7));
    at[lane+7]=tags+widths;
    for(let q=0;q<widths;q++)out[pos++]=src[tags+q];
    for(let f=0;f<groups;f++){
     const rank=((src[tags+(f>>2)]>>((f&3)*2))&3)+mode;
     if(rank===0)continue;
     const fixed=1<<rank,id=lane+rank;
     a=at[id];
     if(a+fixed>stop[id])fail('section '+index+' lane '+id);
     at[id]=a+fixed;
     if(rank===4){
      for(const e=a+16;a<e;)out[pos++]=src[a++];
      continue;
     }
     let extra=0;
     for(const e=a+fixed,row=rank<<8;a<e;){
      const byte=src[a++];
      out[pos++]=byte;
      extra+=x[row+byte];
     }
     if(extra){
      a=at[lane+5];
      if(a+extra>stop[lane+5])fail('section '+index+' lane '+(lane+5));
      at[lane+5]=a+extra;
      for(const e=a+extra;a<e;)out[pos++]=src[a++];
     }
    }
   }
  }
 }
 const tail=bytes-(pos-base),a=at[REST];
 if(tail<0||a+tail!==stop[REST])fail('section '+index+' lane '+REST);
 at[REST]=a+tail;
 out.set(src.subarray(a,a+tail),pos);
 for(let s=0;s<lanes;s++){
  const id=u32(src,tab+8*s);
  if(at[id]!==stop[id])fail('section '+index+' lane '+id+' has unused bytes');
 }
 return bytes;
}
/** Size, checksum and section count of a split bundle, from its first 16 bytes. */
export function describe(packed){
 if(!(packed&&packed.length>=HEAD))fail('truncated');
 return readHead(packed);
}
/**
 * Rebuilds the original bundle from a complete split archive.
 * @param {Uint8Array} packed the split archive (not modified)
 * @param {number} [size] the expected original length; checked before allocating
 * @returns {Uint8Array} a new array that owns an ArrayBuffer of exactly the original length
 */
export function restore(packed,size){
 if(!crcTable)prepare();
 const head=describe(packed);
 if(size!==undefined&&size!==head.size)fail('expected '+size+' bytes, archive holds '+head.size);
 if(head.size>packed.length-HEAD)fail('truncated');
 if(head.sections>head.size)fail('head');
 const out=new Uint8Array(head.size),at=new Int32Array(LANES),stop=new Int32Array(LANES);
 let p=HEAD,base=0,crc=0;
 for(let index=0;index<head.sections;index++){
  if(packed.length-p<FIXED)fail('truncated');
  const length=sectionLength(packed,p,index,head.size-base);
  if(length>packed.length-p)fail('truncated');
  const bytes=section(packed,p,out,base,index,at,stop);
  crc=crc32(out,base,base+bytes,crc);
  base+=bytes;p+=length;
 }
 if(p!==packed.length)fail('trailing bytes');
 if(base!==head.size)fail('restored '+base+' of '+head.size+' bytes');
 if(crc!==head.crc32)fail('checksum');
 return out;
}
/**
 * Same result without a second full-size allocation: the archive sits at the
 * end of `room` and the original is written from the front. `start` must be at
 * least the `headroom` that split.mjs reports for the archive.
 * @param {Uint8Array} room start + archive length bytes; the archive begins at `start`
 * @param {number} start offset of the archive in `room`
 * @param {number} [size] the expected original length
 * @returns {Uint8Array} room.subarray(0, original length)
 */
export function restoreInPlace(room,start,size){
 if(!crcTable)prepare();
 if(!(room&&start>=0&&room.length-start>=HEAD))fail('truncated');
 const head=readHead(room.subarray(start,start+HEAD));
 if(size!==undefined&&size!==head.size)fail('expected '+size+' bytes, archive holds '+head.size);
 if(head.size>room.length-start-HEAD)fail('truncated');
 if(head.sections>head.size)fail('head');
 const at=new Int32Array(LANES),stop=new Int32Array(LANES);
 let p=start+HEAD,base=0,crc=0;
 for(let index=0;index<head.sections;index++){
  if(room.length-p<FIXED)fail('truncated');
  const length=sectionLength(room,p,index,head.size-base);
  if(length>room.length-p)fail('truncated');
  // Every write of this section must land before its own unread bytes.
  if(base+u32(room,p+4)>p)fail('headroom');
  const bytes=section(room,p,room,base,index,at,stop);
  crc=crc32(room,base,base+bytes,crc);
  base+=bytes;p+=length;
 }
 if(p!==room.length)fail('trailing bytes');
 if(base!==head.size)fail('restored '+base+' of '+head.size+' bytes');
 if(crc!==head.crc32)fail('checksum');
 return room.subarray(0,base);
}
/**
 * Incremental form for a streaming decompressor: holds the result plus one
 * section instead of the result plus the whole archive.
 * @param {number} size the expected original length (required)
 * @returns {{push(chunk:Uint8Array):void, finish():Uint8Array}}
 */
export function createRestorer(size){
 if(!crcTable)prepare();
 if(!(size>=0))fail('expected size required');
 const at=new Int32Array(LANES),stop=new Int32Array(LANES);
 let out=null,head=null,buf=new Uint8Array(HEAD),have=0,index=0,base=0,crc=0,body=false,done=false;
 function advance(){
  if(!head){
   head=readHead(buf);
   if(head.size!==size)fail('expected '+size+' bytes, archive holds '+head.size);
   if(head.sections>head.size)fail('head');
   out=new Uint8Array(size);
  }else if(!body){
   const whole=new Uint8Array(sectionLength(buf,0,index,size-base));
   whole.set(buf);
   buf=whole;body=true;
   return;
  }else{
   const bytes=section(buf,0,out,base,index,at,stop);
   crc=crc32(out,base,base+bytes,crc);
   base+=bytes;index++;body=false;
  }
  if(index===head.sections){
   if(base!==size)fail('restored '+base+' of '+size+' bytes');
   if(crc!==head.crc32)fail('checksum');
   done=true;buf=null;
  }else{buf=new Uint8Array(FIXED);have=0}
 }
 return{
  push(chunk){
   for(let p=0;p<chunk.length;){
    if(done)fail('trailing bytes');
    const n=Math.min(buf.length-have,chunk.length-p);
    buf.set(chunk.subarray(p,p+n),have);
    have+=n;p+=n;
    if(have===buf.length)advance();
   }
  },
  finish(){
   if(!done)fail('truncated');
   const result=out;
   out=null;
   return result;
  }
 };
}
