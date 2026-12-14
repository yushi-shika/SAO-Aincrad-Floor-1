// The renderer drops pointKey and the element array after the first GL upload.
// Keep only the quantised positions of physical surfaces from the permanent
// bank. A row of shops shares one shape, regardless of the instance count.
const solid=new Set((
 'A01 A02 A04 A05 A06 A07 A08 A09 A10 A11 H01 H03 '+
 'R01 R02 R03 R04 R05 R07 R08 R10 R14 R16 R17 R18 '+
 'BG01 BG05 BG06 BG07 BG08 BG09 BG10 BG11 BG12 BG14 '+
 'T01 T02 T03 T04 T05 T08 T11 F01 F02 F04 F06 F07 S01 S02 '+
 'O01 O02 O09 O10 O11 O12 O13 K21 K22 K23 K24 K25 '+
 'W01 W02 W03 W11 W12 W13 W14 F30 F31 F32 F33 F34 F35 F36 F37 F38'
).split(' '));
export const block=32*3;
const {floor,abs}=Math;
const key=(i,j)=>i*1024+j;
const cell=v=>floor(v/12);

function collector(){
 // Hard edges and UV seams split a corner over several source vertices.
 // A small, direct-mapped cache welds only identical XYZ triples. A hash
 // collision simply stores a second copy. No change in mesh precision.
 const table=new Uint32Array(8192);
 let pos=new Uint16Array(0),ids=new Uint8Array(0);
 return (level,rotor)=>{
  const a=level.g.attributes.pointKey.data,src=a.array,step=a.stride,ix=level.g.index.array;
  // Diagnostic builds can keep both streams. Avoid a second copy there.
  if(!Object.hasOwn(level.g.index,'onUploadCallback'))return {p:src,index:ix,step,blocks:null};
  // Give each block a sliding 256-corner window, including space for
  // all 96 new corners. Even the 150k-vertex hall uses one-byte indices.
  const offsets=new Uint32Array(Math.ceil(ix.length/block));
  if(ids.length<ix.length){ids=new Uint8Array(ix.length);pos=new Uint16Array(ix.length*3)}
  table.fill(0);
  let count=0,size=0,origin=0;
  for(let i=0;i<ix.length;i+=3){
   const u=ix[i]*step,v=ix[i+1]*step,w=ix[i+2]*step;
   // A strictly vertical face has no area in the ground projection.
   if(!rotor&&(src[v]-src[u])*(src[w+1]-src[u+1])===(src[w]-src[u])*(src[v+1]-src[u+1]))continue;
   if(count%block===0)offsets[count/block]=origin=Math.max(0,size+block-256);
   for(let j=i;j<i+3;j++){
    const k=ix[j]*step,x=src[k],y=src[k+1],z=src[k+2];
    const h=((x*1297)^(y*3571)^(z*1013))&8191;
    let id=table[h]-1;
    if(id<origin||pos[3*id]!==x||pos[3*id+1]!==y||pos[3*id+2]!==z){
     id=size++;table[h]=id+1;
     pos[3*id]=x;pos[3*id+1]=y;pos[3*id+2]=z;
    }
    ids[count++]=id-origin;
   }
  }
  return {p:pos.slice(0,size*3),index:ids.slice(0,count),step:3,offsets,blocks:null};
 };
}

export function townIndex(batch){
 const cells=new Map(),pack=collector();
 for(const cl of batch.clusters){
  if(!solid.has(cl.k)||cl.tag!=='solid')continue;
  const level=cl.tiers[cl.base];
  if(!level?.g?.index?.array||!level.g.attributes.pointKey?.data.array)continue;
  const rotor=cl.k==='F32',shape=pack(level,rotor);
  if(!shape.index.length)continue;
  const {base,span}=level;
  for(const item of cl.instances){
   const a=item.obj.pose,c=1-2*a[6]*a[6],s=2*a[6]*a[7],sq=c*c+s*s;
   const u=(base[0]+span[0]*.5)*a[8],v=(base[1]+span[1]*.5)*a[9];
   const w=span[0]*a[8]*.5,d=span[1]*a[9]*.5;
   const x=a[0]+(rotor?0:c*u-s*v),y=a[1]+(rotor?0:c*v+s*u);
   const rx=rotor?item.sphere.radius:abs(w*c)+abs(d*s),ry=rotor?item.sphere.radius:abs(d*c)+abs(w*s);
   const row={shape,pose:a,base,span,c:c/sq,s:s/sq,rotor};
   for(let i=cell(x-rx);i<=cell(x+rx);i++)for(let j=cell(y-ry);j<=cell(y+ry);j++){
    const k=key(i,j);
    let list=cells.get(k);
    if(!list)cells.set(k,list=[]);
    list.push(row);
   }
  }
 }
 return (x,y)=>cells.get(key(cell(x),cell(y)));
}
