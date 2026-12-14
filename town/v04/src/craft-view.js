import * as T from '../../../work/node_modules/three/build/three.module.js';
import {unpackMesh} from './mesh-transfer.js';
import {alignJoinery} from './building-surface-uv.js';
import {buildSite,footprints,shapeKey} from './craft.js';
import {throwingDrive} from './bench-work.js';
import {yardVertex,yardFragment} from './craft-material.js';
import {farmsteads} from './farmstead.js';
import {countryside} from './countryside.js';
import {makeLookout} from './lookout.js';
import {quarters} from './quarters.js';
import {harvestWind} from './harvest-wind.js';
import {stockhorseMotion} from './stockhorse-motion.js';
import {flockMotion} from './flock-motion.js';
import {updateCounters} from './fresh-stalls.js';
import {createPlainsFold} from './plains-fold.js';
import {courtSurvey} from './forecourts.js';
import {shadowYards} from './shadow-yards.js';
import {groundSpans} from './yard-shadow-ground.js';
const {min,max,abs,hypot,floor}=Math;

export function geometry(part,bake){
 alignJoinery(part.positions,part.uv,part.rgba,part.index);
 const g=new T.BufferGeometry();
 if(part.motions)g.userData.motions=part.motions;
 const light=new Uint8Array(part.positions.length/3);
 // Do not reuse an old bake after a building is edited, even if the
 // vertex count stayed the same. Moving parts get dynamic light only.
 if(bake&&bake.count===light.length&&shapeKey(part.positions)===bake.key){
  for(let i=0;i<light.length;i++)light[i]=17*((bake.data[i>>1]>>((i&1)*4))&15);
  g.userData.skyKey=bake.key;
 }else light.fill(255);
 g.setAttribute('bounce',new T.BufferAttribute(light,1,true));
 g.setAttribute('position',new T.BufferAttribute(part.positions,3));
 g.setAttribute('finish',new T.BufferAttribute(part.rgba,4,true));
 g.setAttribute('uv',new T.BufferAttribute(part.uv,2));
 g.setIndex(new T.BufferAttribute(part.index,1));
 g.computeBoundingSphere();
 return g;
}
export function createCraft({group,U,world,air,shader,paging}){
 const sites=[...quarters,...countryside,...farmsteads];
 const signs=footprints(sites,world);
 const rows=[...sites,makeLookout(world)].map(site=>{
  const {x,y}=site,z=world.height(x,y);
  const levels=[0,1,2].map(()=>({site,z,parts:[],stage:-1,weight:0,fade:null,material:null}));
  return {site,z,levels,parts:[],stage:-1,range:Infinity,bound:new T.Sphere(new T.Vector3(x,y,z+7),site.radius+13)};
 });
 const shadows=shadowYards(U),pave=courtSurvey(U,sites);
 // Where each tile can reach the open ground (terra.js).
 const spans=groundSpans(U,T);
 U.yardVeil={value:0};
 const marketFold=createPlainsFold({group,U,world,air,shader});
 let closed=null;
 function trading(shops){closed=shops?.closed}
 const mat=shader(U,air+yardVertex,yardFragment);mat.name='Guilds of the first floor';
 const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 function release(row){
  if(row.stage<0)return;
  for(const {mesh,copy} of row.parts){
   mesh.geometry.dispose();group.remove(mesh);copy.removeFromParent();
  }
  row.parts.length=0;row.stage=-1;row.weight=0;
  if(row.material)row.material.dispose();
  row.material=row.fade=row.covers=null;
 }
 function load(row,stage){
  if(row.stage===stage)return;
  release(row);if(stage<0)return;
  const file=paging?.workshop(row.site.id,stage)??buildSite(row.site,world,stage);
  for(const part of file.parts){
   if(!part.baked&&!part.index.length)continue;
   const bake=stage===2&&!part.pivot?world.access?.get(row.site.id):null;
   const geo=part.baked?unpackMesh(part.baked):geometry(part,bake);
   const mesh=new T.Mesh(geo,mat),copy=new T.Mesh(geo,depth);
   mesh.name='Roadside / '+row.site.name;
   const origin=new T.Vector3(file.x,file.y,file.z);
   mesh.position.copy(origin);mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
   copy.matrixAutoUpdate=false;copy.matrix.copy(mesh.matrix);copy.matrixWorldNeedsUpdate=true;
   group.add(mesh);
   const wheel=part.pivot?{
    pivot:new T.Vector3(...part.pivot),axis:new T.Vector3(...part.axis),speed:part.speed,origin
   }:null;
   row.parts.push({mesh,copy,wheel,bend:part.motions&&(flockMotion(part,geo,stage)||stockhorseMotion(part,geo,stage)||harvestWind(part,geo,stage,row.site))});
  }
  row.stage=stage;
 }
 // A material instance is only needed while two levels share the
 // same pixels. Its uniforms follow the shared table, including lights
 // added after startup. The underlying WebGL program remains common.
 function visibility(slot,stage,amount,other,keep){
  if(!amount&&!keep){release(slot);return}
  load(slot,stage);
  const value=amount>0&&amount<1?(other?amount-1:amount):0;
  if(value!==0&&!slot.material){
   slot.fade={value:0};
   const uniforms=Object.create(U);uniforms.yardVeil=slot.fade;
   slot.material=shader(uniforms,air+yardVertex,yardFragment);
   slot.material.name=mat.name;
  }
  if(slot.fade)slot.fade.value=value;
  slot.weight=amount;
  for(const a of slot.parts){
   a.mesh.material=value===0?mat:slot.material;
   a.mesh.userData.yardWeight=amount;
  }
 }
 const corner=new T.Vector3();
 let potter,turntable=0;
 function artisans(people){potter=throwingDrive(people)}
 function move(row,t){
  let rotation=false;
  for(const {mesh,copy,wheel} of row.parts)if(wheel){
   const {pivot,axis,speed,origin}=wheel;
   const angle=row.site.id==='ceramic'?turntable:t*speed;
   if(wheel.angle===angle)continue;
   rotation=true;wheel.angle=angle;
   mesh.quaternion.setFromAxisAngle(axis,angle);
   corner.copy(pivot).applyQuaternion(mesh.quaternion);
   mesh.position.copy(origin).add(pivot).sub(corner);mesh.updateMatrix();
   copy.matrix.copy(mesh.matrix);copy.matrixWorldNeedsUpdate=true;
  }
  return rotation;
 }
 function light(renderer,eye,q,t,handheld){
  pave(eye);
  if(potter)turntable=potter(t);
  for(const row of rows){
   const {x,y}=row.site,r=row.range=hypot(eye.x-x,eye.y-y,.82*max(0,(eye.z??row.z)-row.z-34));
   const small=row.site.id.startsWith('field_');
   const reach=small?(q===0?340:q===1?490:690):(q===0?655:q===1?840:1210);
   if(r>reach+9&&row.stage<0)continue;
   const [far,mid,close]=row.levels;
   // The same matrix and complementary threshold are used on approach
   // and departure. A sprint takes over two seconds to cross the join.
   const h=max(0,min(1,(72-r)/26)),m=max(0,min(1,(184-r)/44));
   const visible=max(0,min(1,(reach-r)/(small?45:78)));
   const high=h,medium=m-h,low=(1-m)*visible;
   // Keep the fine caster until its shadow is out of sight. Its mesh
   // never enters the colour pass just because it casts a shadow.
   visibility(close,2,high,false,r<100||close.stage===2&&r<106);
   visibility(mid,1,medium,h>0,mid.stage===1&&r>40&&r<190);
   visibility(far,0,low,m>0,far.stage===0&&r>132&&r<reach+9);
   if(r<262)paging?.yard(row.site.id,r,close.stage,mid.stage);
   const primary=high>0?close:medium>0?mid:far;
   row.stage=primary.stage;row.parts=primary.parts;
   if(row.site.id==='market'){
    const value=marketFold.mask(row,closed,r<100);
    close.covers=value.casters;
   }else if(row.site.id==='paddock'||row.site.id==='net'||row.site.id==='cider'){
    updateCounters(row,closed,world,group,geometry);
   }
   if(r<100){shadows.use(close,r);spans.use(close)}
   for(const a of row.levels){
    if(a.stage<0)continue;
    a.alive=false;
    for(const part of a.parts)if(part.bend&&part.bend(t,r,handheld))a.alive=true;
    a.animated=move(a,t)||a.alive;
   }
  }
  shadows.draw(renderer,q,t,handheld);
  spans.update();
 }
 function show(fr,q,h,eye){
  marketFold.show(fr,q,h,eye,closed);
  for(const row of rows){
   const vis=row.stage>=0&&(h<0||row.range<222)&&fr.intersectsSphere(row.bound);
   for(const slot of row.levels)for(const part of slot.parts)part.mesh.visible=vis&&slot.weight>0&&(!part.afterHours||part.copy.visible);
  }
 }
 function dispose(){
  for(const row of rows)for(const slot of row.levels)release(slot);
  marketFold.dispose();shadows.dispose();mat.dispose();depth.dispose();
 }
 return {...signs,light,show,artisans,trading,dispose};
}



