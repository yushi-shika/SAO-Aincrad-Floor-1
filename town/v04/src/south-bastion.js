// Turret feet below the watchtowers of the old town wall, see
// south-bastion-stone.js. The wall and its towers are drawn from every part
// of the plateau, so the long-range outline of all fourteen feet is one
// mesh. Only the feet near the walker are rebuilt with their tiers, merlons
// and close work, in the limestone material of the abutments.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {yardVertex,yardFragment} from './craft-material.js';
import {plan,turret,footing,overhang,levels,centre} from './south-bastion-stone.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// The abutments are toned for the shade of the old city when they are
// built (wallfoot.js, dressedStone). The same factor keeps the pilaster and
// the stand-in foot in one piece with them. It fades out below the corbel.
function tone(p,shade,z0,ox=0,oy=0,oz=0){
 const {positions,rgba}=p;
 for(let j=0;j<rgba.length;j+=4){
  const i=3*j/4,z=positions[i+2]+z0;
  const low=.914*(1-.316*shade)*(.781+.219*clamp(z*1.534,0,1));
  const t=clamp((z-8)/8,0,1),f=low+(1-low)*t*t*(3-2*t);
  for(let n=0;n<3;n++)rgba[j+n]=Math.round(f*rgba[j+n]);
  positions[i]+=ox;positions[i+1]+=oy;positions[i+2]+=oz;
 }
 return p;
}
function geometry(positions,rgba,uv,index){
 const g=new T.BufferGeometry(),white=new Uint8Array(positions.length/3).fill(255);
 g.setAttribute('position',new T.BufferAttribute(positions,3));
 g.setAttribute('finish',new T.BufferAttribute(rgba,4,true));
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
 g.setAttribute('bounce',new T.BufferAttribute(white,1,true));
 g.setIndex(new T.BufferAttribute(index,1));
 return g;
}
export function createSouthBastion({group,U,world,air,shader}){
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const {turrets,footings}=plan();
 const stone=shader(U,air+yardVertex,yardFragment);
 stone.name='Turret feet';
 const sun=U.sun?.value;
 function build(spec,lod){
  const z0=world.height(spec.x,spec.y);
  const site={id:spec.id,x:spec.x,y:spec.y,yaw:spec.yaw,
   build:k=>spec.tower?turret(k.frame(0,0,-z0),spec,lod):footing(k.frame(0,0,-z0),spec)};
  const shade=sun?clamp(.667-2.2*(sun.x*Math.sin(spec.bayYaw)+sun.y*Math.cos(spec.bayYaw)),0,1):0;
  return {z0,shade,part:buildSite(site,world,lod).parts[0]};
 }
 // Long-range outline. Index ranges stay addressable for each turret, so a
 // foot that has its own closer mesh is left out without a second copy.
 const pieces=[...footings,...turrets].map(spec=>{
  const {z0,shade,part}=build(spec,0);
  return {spec,part:tone(part,shade,z0,spec.x,spec.y,z0)};
 });
 let points=0,faces=0;
 for(const {part} of pieces){points+=part.positions.length/3;faces+=part.index.length}
 const positions=new Float32Array(points*3),rgba=new Uint8Array(points*4),uv=new Float32Array(points*2);
 const index=points<65536?new Uint16Array(faces):new Uint32Array(faces);
 let v=0,f=0,plain=0;
 const rows=[];
 for(const {spec,part} of pieces){
  positions.set(part.positions,v*3);rgba.set(part.rgba,v*4);uv.set(part.uv,v*2);
  for(let i=0;i<part.index.length;i++)index[f+i]=part.index[i]+v;
  if(spec.tower){
   const s=Math.sin(spec.yaw),c=Math.cos(spec.yaw);
   rows.push({spec,start:f,count:part.index.length,level:0,mesh:null,built:0,
    bound:new T.Sphere(new T.Vector3(spec.x+6.5*s,spec.y+6.5*c,13.6),16.5)});
  }else plain=f+part.index.length;
  v+=part.positions.length/3;f+=part.index.length;
 }
 const far=new T.Mesh(geometry(positions,rgba,uv,index),[stone]);
 far.name='Turret feet | outline';far.frustumCulled=false;far.matrixAutoUpdate=false;
 group.add(far);
 const ward=new T.Sphere(new T.Vector3(centre[0],centre[1]+150,13),500);
 let state='';
 function ranges(skip){
  // Coalesce neighbouring index ranges. The usual result is one draw.
  const key=skip?rows.map(r=>r.level?1:0).join(''):'all';
  if(key===state)return;
  state=key;
  const g=far.geometry;g.clearGroups();
  let start=0,end=plain;
  for(const r of rows){
   if(skip&&r.level){
    if(end>start)g.addGroup(start,end-start,0);
    start=end=r.start+r.count;
   }else end=r.start+r.count;
  }
  if(end>start)g.addGroup(start,end-start,0);
 }
 ranges(false);
 function drop(row){
  if(!row.mesh)return;
  group.remove(row.mesh);row.mesh.geometry.dispose();row.mesh=null;row.built=0;
 }
 function load(row,lod){
  if(row.built===lod)return;
  drop(row);
  const {spec}=row,{z0,shade,part}=build(spec,lod);
  tone(part,shade,z0);
  const m=new T.Mesh(geometry(part.positions,part.rgba,part.uv,part.index),stone);
  m.name=spec.id+' | '+lod;m.position.set(spec.x,spec.y,z0);
  m.frustumCulled=false;m.matrixAutoUpdate=false;m.updateMatrix();
  group.add(m);row.mesh=m;row.built=lod;
 }
 function show(fr,q,h,eye){
  const mirror=h>=0,small=phone||q===0;
  far.visible=fr.intersectsSphere(ward);
  if(mirror){
   for(const row of rows)if(row.mesh)row.mesh.visible=false;
   ranges(false);return;
  }
  const close=small?52:74,middle=small?190:270;
  for(const row of rows){
   const d=eye.distanceTo(row.bound.center)-6;
   // Hysteresis: a walker who stops on a threshold keeps one mesh.
   const lod=d<close+(row.level===2?9:0)?2:d<middle+(row.level?22:0)?1:0;
   const seen=lod>0&&fr.intersectsSphere(row.bound);
   if(seen)load(row,lod);
   // An unseen foot keeps its last mesh until the walker has moved on.
   row.level=row.mesh&&lod?row.built:0;
   if(row.mesh){
    row.mesh.visible=seen;
    if(!lod&&d>middle+110)drop(row);
   }
  }
  ranges(true);
 }
 // The overhang starts 12.9 m above the grass. Walking below it is free.
 // In flight the platform is a roof like any other.
 const over=overhang(turrets);
 const roof=(x,y)=>over(x,y)?levels.merlon+.08:-Infinity;
 const ceiling=(x,y,z)=>over(x,y)&&z<levels.spring?levels.spring:Infinity;
 function dispose(){
  for(const row of rows)drop(row);
  group.remove(far);far.geometry.dispose();stone.dispose();
 }
 return {show,roof,ceiling,dispose,turrets,footings};
}
