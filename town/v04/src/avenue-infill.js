// What the east avenue lacked beside the covered market: a street front
// for the two store rooms that end the arcade (avenue-infill-flank.js) and
// pits for the four firs between them (avenue-infill-pits.js).
//
// The town pack is not touched. The parts are drawn by the town's own HARD
// program from a second shape table, so stone, timber and bronze are the
// released materials and receive the same street light, sun cascades, rain
// and mirror as the walls they stand against. No texture unit is added.
//
//   const infill=createAvenueInfill({group,U});
//   infill.show(frustum,quality,mirrorHeight,eye)   every view, as the others
//   scene.add(infill.caster)                         once, for the sun maps
//   infill.dispose()
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {vertex} from './deform.js';
import {fragment} from './materials.js';
import {shape,pack,settle} from './avenue-infill-kit.js';
import {outline,joinery,casts,wall,bay,reach} from './avenue-infill-flank.js';
import {pit,kerb} from './avenue-infill-pits.js';
import {flanks,pits} from './avenue-infill-sites.js';

const built=fn=>{const k=shape();fn(k);return pack(k.finish())};
export function sites(which=['east']){
 return {flanks:flanks.filter(f=>which.includes(f.id.split('-')[0])),pits:which.includes('east')?pits:[]};
}
// Parts as the pack stores them. The checks read the same buffers. Walls
// that hold a lantern in their second pier are set out for that lantern.
export function parts(place=sites()){
 const kinds=new Map();
 for(const f of place.flanks){
  const key=f.lamp?f.lamp.join():'';
  if(!kinds.has(key))kinds.set(key,{lamp:f.lamp,flanks:[],outline:built(k=>outline(k,f.lamp)),joinery:built(k=>joinery(k,f.lamp))});
  kinds.get(key).flanks.push(f);
 }
 return {walls:[...kinds.values()],pit:built(pit)};
}
function geometry(part,instances){
 const g=new T.InstancedBufferGeometry(),words=new T.InterleavedBuffer(part.words,8);
 g.setAttribute('pointKey',new T.InterleavedBufferAttribute(words,4,0));
 g.setAttribute('uvOct',new T.InterleavedBufferAttribute(words,4,4,true));
 g.setIndex(new T.BufferAttribute(part.index,1));
 const rows=new T.InstancedInterleavedBuffer(new Float32Array(instances*16),16).setUsage(T.DynamicDrawUsage);
 ['locTime','turn','scalePhase','tintKey'].forEach((name,j)=>g.setAttribute(name,new T.InterleavedBufferAttribute(rows,4,4*j)));
 g.instanceCount=0;
 g.boundingSphere=new T.Sphere(new T.Vector3(),600);
 return {g,rows};
}
// Shadow of the pier, plinth and eave. The street's sun maps are drawn
// with orthographic cameras and no view of the town is, so one mesh can
// stay in the scene and take part only in those passes.
const sunVertex=`void main(){
 gl_Position=projectionMatrix[3][3]>.5?projectionMatrix*viewMatrix*vec4(position,1.):vec4(2.,2.,2.,1.);
}`;
const sunFragment=`void main(){gl_FragColor=vec4(1.);}`;

export function createAvenueInfill({group,U},options={}){
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const place=sites(options.sites),made=parts(place);
 const centre=f=>new T.Vector3(...settle(f.pose,wall+.1,.5*(bay.start+bay.cap),2.9));
 const feet=place.pits.map(([x,y,z,s])=>({pose:[x,y,z,0,0,0,1,s,s,1],tint:[1,1,1],centre:new T.Vector3(x,y,z)}));
 // Tiers: part, items, start and end of the fade for a compact and a full
 // view. The shutters lie 20 mm before the old wall, so the outline ends
 // where the depth buffer can no longer keep the two apart. The shop
 // windows of the avenue (R10) end at 155 m for the same reason.
 const drawn=[];
 for(const kind of made.walls){
  const items=kind.flanks.map(f=>({pose:f.pose,tint:f.tint,centre:centre(f)}));
  drawn.push({part:kind.outline,items,near:[120,150],far:[150,185]},{part:kind.joinery,items,near:[30,50],far:[38,62]});
 }
 if(feet.length)drawn.push({part:made.pit,items:feet,near:[34,62],far:[44,78]});
 const table=new T.DataTexture(new Float32Array(drawn.flatMap(t=>t.part.row)),3,drawn.length,T.RGBAFormat,T.FloatType);
 table.needsUpdate=true;
 // Every other uniform stays the town's, including those it adds later.
 const uniforms=Object.assign(Object.create(U),{shapeTable:{value:table}});
 const stone=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,defines:{HARD:1},side:T.DoubleSide,forceSinglePass:true});
 stone.name='Avenue infill';
 const tiers=drawn.map((t,row)=>{
  const {g,rows}=geometry(t.part,t.items.length);
  const mesh=new T.Mesh(g,stone);
  mesh.name='Avenue infill / '+row;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;
  group.add(mesh);
  return {...t,row,g,rows,mesh,sent:''};
 });
 function show(fr,q,h,eye){
  const small=phone||q===0?0:1;
  for(const t of tiers){
   const a=t.rows.array;
   let count=0,key='';
   for(const item of t.items){
    const d=eye.distanceTo(item.centre);
    const start=t.near[small],end=t.far[small];
    if(d>=end)continue;
    // Stippled in with the town's own cross-fade, never switched.
    const shown=d<=start?1:(end-d)/(end-start);
    const code=shown>=1?0:.51+.48*Math.max(.02,shown);
    const o=16*count++;
    a.set(item.pose.slice(0,3),o);a[o+3]=0;
    a.set(item.pose.slice(3,7),o+4);
    a.set(item.pose.slice(7,10),o+8);a[o+11]=0;
    a.set(item.tint,o+12);a[o+15]=t.row+code;
    key+=item.centre.x.toFixed(1)+':'+code.toFixed(3)+';';
   }
   t.mesh.visible=count>0;
   t.g.instanceCount=count;
   if(key!==t.sent){
    t.sent=key;
    t.rows.clearUpdateRanges();t.rows.addUpdateRange(0,16*count);t.rows.needsUpdate=true;
   }
  }
 }
 // Fixed caster for the sun maps, in world coordinates. The parent adds
 // it to the scene itself, beside the town's batches (see the README).
 const points=[],faces=[];
 for(const kind of made.walls){
  const sun=built(k=>casts(k,kind.lamp));
  for(const f of kind.flanks){
   const first=points.length/3;
   for(let i=0;i<sun.points;i++){
    const w=sun.words,p=[0,1,2].map(k=>sun.base[k]+sun.span[k]*w[8*i+k]/65535);
    points.push(...settle(f.pose,...p));
   }
   for(const i of sun.index)faces.push(first+i);
  }
 }
 const shade=new T.BufferGeometry();
 shade.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3));
 shade.setIndex(faces);
 shade.boundingSphere=new T.Sphere(new T.Vector3(),600);
 const caster=new T.Mesh(shade,new T.ShaderMaterial({vertexShader:sunVertex,fragmentShader:sunFragment,side:T.DoubleSide,colorWrite:false}));
 caster.name='Avenue infill / sun';caster.frustumCulled=false;caster.matrixAutoUpdate=false;
 function dispose(){
  for(const t of tiers){group.remove(t.mesh);t.g.dispose()}
  caster.removeFromParent();shade.dispose();caster.material.dispose();
  stone.dispose();table.dispose();
 }
 return {show,dispose,caster,tiers,reach:{...reach,kerb}};
}
