import * as T from '../../../work/node_modules/three/build/three.module.js';

// The G4 survey includes two lamps per shop, each traced down to the
// paving and across the height of a passer-by. The other street lamps
// and the lit windows stay where they were. Only G and B change.
const span=64,side=512,bytes=span*span*2;
export function readMarketLights(buf,offset){
 if(offset===buf.byteLength)return null;
 const v=new DataView(buf,offset);
 if(v.byteLength!==4+16*(4+bytes)||v.getUint32(0)!==0x53485031)throw Error('露店の照明データが不完全です');
 const maps=[];
 for(let i=0,at=4;i<16;i++,at+=4+bytes){
  const x=v.getUint16(at,true),y=v.getUint16(at+2,true);
  if(x>side-span||y>side-span)throw Error('露店の照明範囲が不正です');
  maps.push({bit:1<<i,x:x+(i<4?1:2)*side,y,values:new Uint8Array(buf,offset+at+4,bytes)});
 }
 return maps;
}

function zone(patches,tex){
 const map=tex.image.data,w=tex.image.width;
 const x=Math.min(...patches.map(p=>p.x)),y=Math.min(...patches.map(p=>p.y));
 const width=Math.max(...patches.map(p=>p.x))-x+span,height=Math.max(...patches.map(p=>p.y))-y+span;
 const base=new Uint8Array(width*height*4),buffer=new Uint8Array(base.length);
 const staging=new T.DataTexture(buffer,width,height,T.RGBAFormat,T.UnsignedByteType);
 const pos=new T.Vector2(x,y);
 let relevant=0;
 // Keep only nonzero entries and remap to the local rectangle. No
 // packed scene buffer is held alive by the table of light sources.
 const lamps=patches.map(({bit,x:u,y:v,values})=>{
  relevant|=bit;
  const terms=[];
  for(let j=0,k=0;j<span;j++)for(let i=0;i<span;i++,k+=2){
   const floor=values[k],above=values[k+1];
   if(floor||above)terms.push(4*((v-y+j)*width+u-x+i),floor*floor,above*above);
  }
  return {bit,terms:new Uint32Array(terms)};
 });
 for(let j=0;j<height;j++){
  const k=((y+j)*w+x)*4;
  base.set(map.subarray(k,k+width*4),j*width*4);
 }
 const energy=new Uint32Array(base.length);
 function apply(bits,renderer){
  // Reconstruct every time from the unaltered night survey. Rounding
  // a lamp out of last night's values would leave a slowly growing stain.
  buffer.set(base);
  for(let i=1;i<base.length;i+=4){
   energy[i]=base[i]*base[i];energy[i+1]=base[i+1]*base[i+1];
  }
  for(const {bit,terms} of lamps)if(!(bits&bit)){
   for(let k=0;k<terms.length;k+=3){
    const i=terms[k]+1;
    energy[i]+=terms[k+1];energy[i+1]+=terms[k+2];
   }
  }
  for(let j=0;j<height;j++){
   const start=j*width*4,end=start+width*4;
   for(let k=start+1;k<end;k+=4){
    buffer[k]=Math.min(255,Math.round(Math.sqrt(energy[k])));
    buffer[k+1]=Math.min(255,Math.round(Math.sqrt(energy[k+1])));
   }
   map.set(buffer.subarray(start,end),((y+j)*w+x)*4);
  }
  if(renderer?.copyTextureToTexture)renderer.copyTextureToTexture(staging,tex,null,pos);
  else tex.needsUpdate=true;
 }
 return {apply,relevant,dispose:()=>staging.dispose()};
}

export function marketLightAtlas(patches,tex){
 const zones=patches?[zone(patches.slice(0,4),tex),zone(patches.slice(4),tex)]:[];
 let current=-1;
 function update(bits,renderer){
  const changed=current^bits;
  if(!changed)return;
  for(const row of zones)if(changed&row.relevant)row.apply(bits,renderer);
  current=bits;
 }
 update(0);
 return {update,dispose(){for(const z of zones)z.dispose()}};
}

