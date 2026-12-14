import * as T from '../../../work/node_modules/three/build/three.module.js';
import {retiredWellBucket} from './well-bucket-survey.js';
import {retiredJoinSpout} from './join-spout-survey.js';
import {retiredSawmill} from './market-sawmill-survey.js';
import {retiredFruit} from './market-orchard-survey.js';
import {retiredApproach} from './portal-court-survey.js';
import {retiredWain} from './wain-survey.js';
import {pierOverdraw,closeLanding} from './pier-approach.js';
import {villageRange,keepVillage,retreatView,villageSphere,nextVillage,villageTiers} from './village-range.js';
import {alignJoinery} from './building-surface-uv.js';
import {readMarketLights,marketLightAtlas} from './market-light-atlas.js';
import {shutterMask} from './market-lights.js';
import {streetAtlas} from './lantern-streets.js';
import {placeBuffer} from './district-centres.js';
import {read} from './plates.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {boundary,raisedFloor,onPier,sites} from './villages-foot.js';
export {villageShadow} from './villages-material.js';

// Every place is a compact, self-contained stream. Instantiate the whole
// settlement only near the road, keeping tower silhouettes farther away.
const paint=Uint8Array.from({length:32},(_,i)=>Math.round(i*255/31));
const light=Uint8Array.from({length:16},(_,i)=>Math.round(i*255/14));
export function stamp(row,bytes,stage){
 const count=row.n,faces=row.triangles,origin=row.origin,scale=1/row.scale;
 let ptr=0;
 function array(n){const v=bytes.subarray(ptr,ptr+n);ptr+=n;return v}
 // Expand signed deltas directly into world space. Triangle index deltas
 // are consumed in lockstep, without three full-size temporary arrays.
 function coordinate(base){
  const low=array(count),high=array(count),result=new Float32Array(count);
  let value=0;
  for(let i=0;i<count;i++){
   const u=low[i]|high[i]<<8;
   value+=(u>>>1)^-(u&1);
   result[i]=base+(value<<16>>16)*scale;
  }
  return result;
 }
 const x=coordinate(origin[0]),y=coordinate(origin[1]),z=coordinate(origin[2]),brightness=array(count);
 if(row.key==='medai')closeLanding(x,y,z);
 const wide=count>65535,n=faces*(wide?4:2);
 const a=array(n),b=array(n),c=array(n);
 function delta(series,j){
  let u=series[j]|series[j+faces]<<8;
  if(wide)u|=series[j+2*faces]<<16|series[j+3*faces]<<24;
  return (u>>>1)^-(u&1);
 }
 const r=array(faces),g=array(faces),blue=array(faces),flags=array(faces);
 if(ptr!==row.bytes)throw Error('街道の建物データを読み込めませんでした');
 const tiers=villageTiers(row.key,faces,flags,x,y,z,a,b,c,brightness,wide);
 let size=faces;
 if(stage)for(let i=0;i<faces;i++)if((tiers?tiers[i]:flags[i]&7)<stage)size--;
 let position=new Float32Array(size*9),original=new Uint8Array(size*12),uv=new Float32Array(size*6),energy=new Uint8Array(size*6);
 let tier=new Uint8Array(size*3);
 let k=0,ia=0,ib=0,ic=0;
 for(let j=0;j<faces;j++){
  ia+=delta(a,j);ib+=delta(b,j);ic+=delta(c,j);
  if((tiers?tiers[j]:flags[j]&7)<stage)continue;
  if(retiredWellBucket(row.key,j,faces)||retiredJoinSpout(row.key,j,faces)||
     retiredSawmill(row.key,j,faces)||retiredWain(row.key,j,faces)||retiredFruit(row.key,j,faces)||retiredApproach(row.key,j,faces))continue;
  const red=paint[r[j]],green=paint[g[j]],azure=paint[blue[j]],mode=flags[j]>>3;
  // The quayside towpath is now drawn directly on the ground survey.
  // Retire its lifted duplicate from both the colour and shadow passes.
  if(mode===5&&row.key==='medai'&&pierOverdraw((x[ia]+x[ib]+x[ic])/3,
     (y[ia]+y[ib]+y[ic])/3,(z[ia]+z[ib]+z[ic])/3))continue;
  tier[k]=tier[k+1]=tier[k+2]=tiers?tiers[j]:flags[j]&7;
  let ux=x[ib]-x[ia],uy=y[ib]-y[ia],uz=z[ib]-z[ia],vx=x[ic]-x[ia],vy=y[ic]-y[ia],vz=z[ic]-z[ia];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  let tx=ny,ty=-nx;
  const len=Math.sqrt(tx*tx+ty*ty);
  if(len<1e-7||mode===5){tx=1;ty=0}
  else{tx/=len;ty/=len}
  // For the two ordered triangles of a window, use its actual opening.
  // All other finishes share their board direction across adjacent faces.
  const window=(mode===4||mode===19||mode===20)&&Math.abs(uz)<1.4&&Math.abs(vz)<1.4;
  const second=window&&Math.abs(uz)>.01;
  const flat=Math.abs(nz)>len*3.;
  for(let m=0;m<3;m++){
   const f=m===0?ia:m===1?ib:ic;
   position[k*3]=x[f];position[k*3+1]=y[f];position[k*3+2]=z[f];
   original[k*4]=red;original[k*4+1]=green;
   original[k*4+2]=azure;original[k*4+3]=mode;
   const lit=brightness[f];
   energy[k*2]=(lit>>4)*17;energy[k*2+1]=light[lit&15];
   let u=x[f]-origin[0],v=y[f]-origin[1];
   if(window){
    uv[k*2]=m===1||(!second&&m===2)?1:0;
    uv[k*2+1]=m===2||(second&&m===1)?1:0;
   }else{
    uv[k*2]=tx*u+ty*v;uv[k*2+1]=flat?ty*u-tx*v:z[f];
   }
   ++k;
  }
 }
 if(k!==size*3){
  position=position.subarray(0,k*3);original=original.subarray(0,k*4);
  uv=uv.subarray(0,k*2);energy=energy.subarray(0,k*2);tier=tier.subarray(0,k);
 }
 alignJoinery(position,uv,original,null,stage);
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.BufferAttribute(position,3));
 mesh.setAttribute('original',new T.BufferAttribute(original,4,true));
 mesh.setAttribute('visibility',new T.BufferAttribute(energy,2,true));
 mesh.setAttribute('villageTier',new T.BufferAttribute(tier,1));
 mesh.setAttribute('compass',new T.BufferAttribute(uv,2));
 mesh.boundingSphere=villageSphere(stage,position,x,y,z);
 return mesh;
}

export function parseVillages(buf){
 const size=new DataView(buf).getUint32(0,true);
 const info=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,size)));
 let pos=4+size;
 const atlas=new Uint8Array(buf,pos,2048*1024);
 pos+=atlas.length;
 for(const row of info.areas){
  row.data=new Uint8Array(buf,pos,row.bytes);
  pos+=row.bytes;
 }
 let lighting=null,swept=null;
 const cells=3*512*512;
 if(pos+4+cells*3<=buf.byteLength&&new DataView(buf,pos,4).getUint32(0)===0x4c4d5031){
  lighting=new Uint8Array(buf,pos+4,cells*3);pos+=4+cells*3;
  if(pos+4+cells<=buf.byteLength&&new DataView(buf,pos,4).getUint32(0)===0x4c414e31){
   swept=new Uint8Array(buf,pos+4,cells);pos+=4+cells;
  }
 }
 const patches=lighting?readMarketLights(buf,pos):null;
 if(patches)pos=buf.byteLength;
 if(info.version!==1||pos!==buf.byteLength||info.areas.length!==7)throw Error('村の測量データが不完全です');
 const areas=info.areas.map(placeBuffer);
 return {areas,atlas,lighting,swept,patches,blocked:boundary(areas),deck:onPier,floor:raisedFloor,sites};
}
export async function createVillages({group,U,world,air,shader,paging,signal}){
 const result=parseVillages(await read('villages.bin',signal));
 paging?.villages(result.areas);
 const tex=new T.DataTexture(streetAtlas(result),2048,1024,result.lighting?T.RGBAFormat:T.RedFormat,T.UnsignedByteType);
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;
 tex.name='Sunlight on the village streets';tex.needsUpdate=true;U.villageMap={value:tex};U.villageFires={value:result.swept?2:result.lighting?1:0};
 const lamps=marketLightAtlas(result.patches,tex);
 U.closedBays={value:0};
 function trading(renderer,closed){
  U.closedBays.value=shutterMask(closed);
  lamps.update(U.closedBays.value,renderer);
 }
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 const rows=result.areas.map(row=>{
  const [x,y]=row.at;
  const bound=new T.Sphere(new T.Vector3(x,y,world.height(x,y)+12.),row.key==='tower'?192:row.key==='medai'?410:162);
  // Scene lights may be installed after this module. Inherit their live
  // uniform bindings, with only the distance local to this settlement.
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  const material=shader(uniforms,air+villageVertex,villageFragment,defines);
  material.name='Weathered roadside masonry and wood';
  return {row,bound,material,uniforms,mesh:null,level:-1,full:null,retreat:null};
 });
 function release(r,remove=true){
  if(!r.mesh)return;
  r.retreat?.dispose();r.retreat=null;
  r.full.dispose();r.full=null;
  if(remove){group.remove(r.mesh);r.mesh=null}
  r.level=-1;
 }
 function show(fr,quality,mirrorHeight,eye){
  for(const r of rows){
   const {row,bound}=r,dx=eye.x-row.at[0],dy=eye.y-row.at[1];
   let range=Math.hypot(dx,dy);
   if(row.key==='medai')range=Math.min(range,Math.hypot(eye.x-1029.,eye.y-1325.));
   const tower=row.key==='tower',above=Math.max(0,(eye.z??0)-120);
   const far=tower?10080:(row.key==='pass'?3330:2180)+Math.min(2700,above*3);
   const distance=tower?range:Math.hypot(range,above*.76);
   // Prepare off-screen approaches as well, but never from the reflected view.
   if(mirrorHeight<0&&paging&&range<far+160)for(const [tier,metres] of nextVillage(distance,r.level,tower))paging.approach(row.key,tier,metres);
   if(range>far||mirrorHeight>=0.&&((mirrorHeight<=3.&&eye.y<=2935)||range>(tower?312:216))){
    if(r.mesh)r.mesh.visible=false;
    if(range>far+350||range>far&&r.level<4)release(r);
    continue;
   }
   const retire=r.mesh&&distance>keepVillage(r.level,tower);
   if(!fr.intersectsSphere(bound)){
    if(retire)release(r);
    if(r.mesh)r.mesh.visible=false;
    continue;
   }
   const weight=villageRange(distance,tower,range,far);
   const stage=Math.min(4,Math.floor(weight));
   if(!r.mesh||stage<r.level||retire){
    release(r,false);
    r.full=paging?.settlement(row.key,stage)??stamp(row,row.data,stage);
    r.level=stage;
    if(!r.mesh){
     r.mesh=new T.Mesh(r.full,r.material);r.mesh.name='Roadside '+row.key;
     r.mesh.matrixAutoUpdate=false;r.mesh.renderOrder=8;group.add(r.mesh);
    }
   }
   r.uniforms.villageRange.value=weight;
   r.mesh.geometry=stage===r.level?r.full:(r.retreat??=retreatView(r.full,r.level));
   r.mesh.visible=true;
  }
 }
 function dispose(){
  for(const r of rows){release(r);r.material.dispose()}
  lamps.dispose();tex.dispose();
 }
 return {show,trading,dispose,blocked:result.blocked,sites,deck:onPier,floor:raisedFloor};
}

