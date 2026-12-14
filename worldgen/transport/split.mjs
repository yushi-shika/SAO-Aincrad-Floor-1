// Build-time half of the lane transport: regroups the bytes of the vertex
// streams in a mesh bundle so zstd sees uniform runs. restore.js is the exact
// inverse; no value is re-encoded and every output is restored and compared
// with its input before it is returned.
//
//   node worldgen/transport/split.mjs <catalogue> <bundle> <input> <output> [--section MiB]
//   node worldgen/transport/split.mjs --restore <input> <output>
//
// <catalogue> is catalogue.bin (gzip) or its JSON. <bundle> is the name in
// catalogue.bundles, e.g. core.bin. <input> may be gzip or plain and either
// path may be - for a pipe. A summary is printed as one line of JSON (stderr
// when the output is a pipe).
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync,crc32} from 'node:zlib';
import {pathToFileURL} from 'node:url';
// restore.js keeps the .js name the bundler expects. Node would print a notice
// about the package type on every run; drop that one notice only.
const emitWarning=process.emitWarning;
process.emitWarning=(warning,...rest)=>{
 if(!rest.some(detail=>detail==='MODULE_TYPELESS_PACKAGE_JSON'||detail?.code==='MODULE_TYPELESS_PACKAGE_JSON'))emitWarning.call(process,warning,...rest);
};
const {restore,restoreInPlace,createRestorer,describe}=await import('./restore.js');
process.emitWarning=emitWarning;

const MAGIC=0x31534e4c,MARK=0x4753,MODES=256,REST=257;
const ESCAPES=[null,new Uint8Array(256),new Uint8Array(256),new Uint8Array(256)];
for(let i=0;i<256;i++){
 for(let n=i;n;n>>=1)ESCAPES[1][i]+=n&1;
 for(let n=i;n;n>>=2)ESCAPES[2][i]+=(n&3)===3;
 ESCAPES[3][i]=Number((i>>4)===15)+Number((i&15)===15);
}

/** Vertex streams of one bundle from the catalogue, ascending and unique. */
export function recordsOf(catalogue,bundle){
 const bank=catalogue.bundles.indexOf(bundle);
 if(bank<0)throw Error('The catalogue has no bundle '+bundle);
 const spans=new Map();
 for(const object of catalogue.objects)for(const group of object.groups)for(const level of [...group.levels,group.remote]){
  if(!level||level.bank!==bank)continue;
  const known=spans.get(level.o);
  if(known&&(known.n!==level.n||known.w!==level.w||known.v!==level.v))throw Error('Conflicting records at '+level.o);
  spans.set(level.o,{o:level.o,n:level.n,w:level.w,v:level.v});
 }
 return [...spans.values()].sort((a,b)=>a.o-b.o);
}

// Visits every byte of raw[from..to) in order as (lane id, position, length).
// Each record is parsed in full and must end exactly where the catalogue says.
function walk(raw,from,to,records,emit){
 let pos=from;
 const put=(id,n)=>{if(n){emit(id,pos,n);pos+=n}};
 for(const {o,n,w,v} of records){
  const end=o+v;
  put(REST,o-pos+1);
  for(let i=0;i<n;i+=256){
   const count=Math.min(256,n-i),groups=(count+15)>>4,widths=(groups+3)>>2,modes=pos;
   if(modes+(w>>2)>end)throw Error('Record at '+o+' runs past its length');
   put(MODES,w>>2);
   for(let j=0;j<w;j++){
    const mode=(raw[modes+(j>>2)]>>((j&3)*2))&3,lane=j*8;
    if(mode===2)continue;
    if(mode===3){put(lane+6,count);continue}
    const tags=pos;
    if(tags+widths>end)throw Error('Record at '+o+' runs past its length');
    put(lane+7,widths);
    for(let f=0;f<groups;f++){
     const rank=((raw[tags+(f>>2)]>>((f&3)*2))&3)+mode;
     if(!rank)continue;
     const fixed=1<<rank;
     if(pos+fixed>end)throw Error('Record at '+o+' runs past its length');
     let extra=0;
     if(rank<4)for(let k=0;k<fixed;k++)extra+=ESCAPES[rank][raw[pos+k]];
     put(lane+rank,fixed);put(lane+5,extra);
    }
   }
   if(pos>end)throw Error('Record at '+o+' runs past its length');
  }
  if(pos+Math.max(24,w+w/4)!==end)throw Error('Record at '+o+' does not end at '+end);
 }
 put(REST,to-pos);
}

function check(raw,records){
 let floor=0;
 for(const {o,n,w,v} of records){
  if(![o,n,w,v].every(Number.isInteger)||o<floor||o+v>raw.length||n<0||n>=1<<24||w<4||w>32||w&3||v<25)
   throw Error('Unsupported record '+JSON.stringify({o,n,w,v}));
  if(raw[o]!==0xa1)throw Error('Record at '+o+' is not a version 1 vertex stream');
  floor=o+v;
 }
}

// Cut points every `target` bytes, moved to the end of a record when they
// would fall inside one.
function plan(size,records,target){
 const cuts=[0];
 let r=0;
 while(size-cuts.at(-1)>target){
  let cut=cuts.at(-1)+target;
  while(r<records.length&&records[r].o+records[r].v<=cut)r++;
  if(r<records.length&&records[r].o<cut)cut=records[r].o+records[r].v;
  if(cut>=size)break;
  cuts.push(cut);
 }
 if(size)cuts.push(size);
 return cuts;
}

/**
 * @param {Uint8Array} raw the bundle
 * @param {{o:number,n:number,w:number,v:number}[]} records from recordsOf
 * @param {{section?:number}} [options] section size in bytes; 0 keeps one section
 * @returns {Buffer} the split archive, already restored and compared with raw;
 *   its `headroom` property is the minimum `start` for restoreInPlace
 */
export function split(raw,records,{section=4<<20}={}){
 raw=Buffer.from(raw.buffer,raw.byteOffset,raw.length);
 if(raw.length>=2**31)throw Error('Bundle too large');
 check(raw,records);
 const cuts=plan(raw.length,records,section>0?section:Infinity);
 if(cuts.length-1>65535)throw Error('Too many sections');
 const head=Buffer.alloc(16),parts=[head];
 head.writeUInt32LE(MAGIC,0);
 head.writeUInt32LE(raw.length,4);
 head.writeUInt32LE(crc32(raw),8);
 head.writeUInt32LE(Math.max(0,cuts.length-1),12);
 let r=0,headroom=0,packedLength=16;
 for(let index=0;index+1<cuts.length;index++){
  const from=cuts[index],to=cuts[index+1],first=r;
  while(r<records.length&&records[r].o<to)r++;
  const mine=records.slice(first,r);
  if(mine.length&&mine.at(-1).o+mine.at(-1).v>to)throw Error('A record crosses a section boundary');
  const lengths=new Map();
  walk(raw,from,to,mine,(id,p,n)=>lengths.set(id,(lengths.get(id)||0)+n));
  const ids=[...lengths.keys()].sort((a,b)=>a-b);
  const tables=Buffer.alloc(20+8*mine.length+8*ids.length),data=Buffer.allocUnsafe(to-from),at=new Map();
  tables.writeUInt32LE((MARK|index<<16)>>>0,0);
  tables.writeUInt32LE(to-from,4);
  tables.writeUInt32LE(mine.length,8);
  tables.writeUInt32LE(ids.length,12);
  mine.forEach(({o,n,w},i)=>{
   tables.writeUInt32LE(o-from,20+8*i);
   tables.writeUInt32LE((n<<8|w)>>>0,24+8*i);
  });
  let offset=0;
  ids.forEach((id,i)=>{
   tables.writeUInt32LE(id,20+8*mine.length+8*i);
   tables.writeUInt32LE(lengths.get(id),24+8*mine.length+8*i);
   at.set(id,offset);offset+=lengths.get(id);
  });
  tables.writeUInt32LE(crc32(tables.subarray(20),crc32(tables.subarray(0,16))),16);
  walk(raw,from,to,mine,(id,p,n)=>{
   const a=at.get(id);
   raw.copy(data,a,p,p+n);at.set(id,a+n);
  });
  parts.push(tables,data);
  // Room restoreInPlace needs in front of the archive so that this section
  // is written entirely before its own first byte.
  headroom=Math.max(headroom,to-packedLength);
  packedLength+=tables.length+data.length;
 }
 const packed=Buffer.concat(parts);
 const back=restore(packed,raw.length);
 if(back.length!==raw.length||Buffer.compare(back,raw)!==0)throw Error('Round trip differs');
 packed.headroom=headroom;
 return packed;
}

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function plain(bytes){
 if(bytes.length>3&&bytes.readUInt32LE(0)===0xfd2fb528)throw Error('The input is already zstd; pass the gzip or plain form');
 return bytes[0]===0x1f&&bytes[1]===0x8b?gunzipSync(bytes):bytes;
}
const read=path=>fs.readFileSync(path==='-'?0:path);
function write(path,bytes){
 if(path==='-'){
  for(let p=0;p<bytes.length;)p+=fs.writeSync(1,bytes,p,Math.min(bytes.length-p,1<<20));
  return;
 }
 const working=path+'.new';
 fs.writeFileSync(working,bytes);
 fs.renameSync(working,path);
}
function main(argv){
 const args=[],options={section:4};
 for(let i=0;i<argv.length;i++){
  if(argv[i]==='--section')options.section=Number(argv[++i]);
  else if(argv[i]==='--restore')options.restore=true;
  else if(argv[i].startsWith('--'))throw Error('Unknown option '+argv[i]);
  else args.push(argv[i]);
 }
 let summary,output;
 if(options.restore){
  if(args.length!==2)throw Error('Usage: split.mjs --restore <input> <output>');
  const packed=read(args[0]),raw=Buffer.from(restore(packed).buffer);
  output=args[1];
  write(output,raw);
  summary={restored:raw.length,packed:packed.length,crc32:describe(packed).crc32,sha256:sha(raw)};
 }else{
  if(args.length!==4||!(options.section>=0))throw Error('Usage: split.mjs <catalogue> <bundle> <input> <output> [--section MiB]');
  const [cataloguePath,bundle,input]=args;
  output=args[3];
  const catalogue=JSON.parse(plain(fs.readFileSync(cataloguePath)));
  const records=recordsOf(catalogue,bundle);
  if(!records.length)throw Error('The catalogue lists no vertex streams in '+bundle);
  const raw=plain(read(input)),packed=split(raw,records,{section:Math.round(options.section*1048576)});
  write(output,packed);
  const info=describe(packed);
  summary={bundle,size:raw.length,packed:packed.length,headroom:packed.headroom,sections:info.sections,records:records.length,
   vertexBytes:records.reduce((sum,record)=>sum+record.v,0),crc32:info.crc32,sha256:sha(raw),packedSha256:sha(packed)};
 }
 (output==='-'?process.stderr:process.stdout).write(JSON.stringify(summary)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(fs.realpathSync(process.argv[1])).href){
 try{main(process.argv.slice(2))}catch(error){
  process.stderr.write('split.mjs: '+error.message+'\n');
  process.exit(1);
 }
}
export {restore,restoreInPlace,createRestorer,describe};
