// Rain drains and masonry on the town-facing half-circle of R07. The
// checks use the same old wall datums and the real paths, see foot-survey.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite,footprints} from './craft.js';
import {yardVertex,yardFragment} from './craft-material.js';
import {drainageWaterMaterial as waterMaterial, drainageOverflow as overflow} from './drainage-water.js';
import {dressWallfootGeometry} from './drainage-stone.js';
import {stainMaterial,rains} from './wallfoot-weather.js';
import {schedule,guards,masonry} from './wallfoot-stone.js';

export function createWallfoot({group,U,world,air,shader}){
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const bays=schedule(),blocks=footprints(bays.map(b=>({...b,build:k=>guards(k,b)})),world);
 const stone=shader(U,air+yardVertex,yardFragment);
 const rain=stainMaterial(shader,U,air),water=waterMaterial(shader,U,air);
 stone.name='Limestone weeps';
 const rows=bays.map(b=>{
  const s=Math.sin(b.yaw),c=Math.cos(b.yaw),z0=world.height(b.x,b.y);
  const site={...b,build:k=>masonry(k.frame(0,0,-z0),b)};
  const center=new T.Vector3(b.x+5.8*s,b.y+5.8*c,3.598);
  const incidence=U.sun.value.x*s+U.sun.value.y*c;
  const shade=Math.max(0,Math.min(1,.667-2.2*incidence));
  return {b,s,c,site,shade,level:0,stone:null,stain:null,jet:null,bound:new T.Sphere(center,18.726)};
 });
 function attach(row,geometry,material,name){
  const m=new T.Mesh(geometry,material),{x,y}=row.b;
  m.name=row.b.id+name;m.position.set(x,y,world.height(x,y));
  m.frustumCulled=false;m.matrixAutoUpdate=false;m.updateMatrix();
  group.add(m);return m;
 }
 function drop(m){if(m){group.remove(m);m.geometry.dispose()}}
 function release(row){
  drop(row.stone);drop(row.stain);drop(row.jet);
  row.stone=row.stain=row.jet=null;row.level=0;
 }
 function load(row,level,d){
  if(row.level!==level){
   drop(row.stone);
   const {z,parts}=buildSite(row.site,world,level);
   row.stone=attach(row,dressWallfootGeometry(parts[0],row.shade,z),stone,'');
   row.level=level;
  }
  const z=row.stone.position.z;
  if(!row.stain&&d<120*120)
   row.stain=attach(row,rains(row.b,world,z,row.shade),rain,' / damp');
  if(!row.jet&&row.b.faucet&&d<87*87){
   row.jet=attach(row,overflow(row.b,world,z),water,' / overflow');
   row.jet.renderOrder=14;
  }
 }
 function show(fr,q,h,eye){
  const mirror=h>=0,small=phone||q===0;
  for(const row of rows){
   const {x,y}=row.bound.center,u=eye.x-x,v=eye.y-y;
   const d=u*u+v*v;
   const visible=d<(small?129*129:176*176)&&u*row.s+v*row.c>-8.2&&fr.intersectsSphere(row.bound);
   if(visible&&!mirror){
    // Only the nearest panels need separate lobes, pinnae and rivets.
    // Hysteresis prevents a standing player's head bob toggling a level.
    const high=(small?19:24)+(row.level===2?3:0);
    const middle=(small?38:48)+(row.level>1?5:0);
    load(row,d<high*high?2:d<middle*middle?1.5:1,d);
   }else if(!mirror&&row.level&&d>(row.level>1?65*65:203*203))release(row);
   if(row.stone)row.stone.visible=visible;
   if(row.stain)row.stain.visible=visible&&!mirror&&d<121*121;
   if(row.jet)row.jet.visible=visible&&!mirror&&d<87*87;
  }
 }
 function dispose(){for(const row of rows)release(row);rain.dispose();water.dispose();stone.dispose()}
 return {show,blocked:blocks.blocked,dispose};
}
