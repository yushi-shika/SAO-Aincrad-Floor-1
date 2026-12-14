// Closed-hours covers, stowage, dark lantern inserts, non-destructive goods
// masking, and Joint Frustum Lock helpers for the Plains Market ('market' in
// quarter-plains.js: ruby/jade/ochre stalls + exchange weighing colonnade).
//
// Uses the same craft.js builder and craft-material.js (yardVertex/yardFragment)
// shader and 3-tier stipple LOD cross-fade as craft-view.js, adding ZERO extra
// texture units and preserving 100% of baked daytime geometry, sky AO, lamps
// and shadows when all 4 slots are open.
//
// Parent hook API:
//   import {createPlainsFold, plainsFoldSlots} from './plains-fold.js';
//
//   const plainsFold = createPlainsFold(detail); // detail = {group, U, world, air, shader}
//   // On craft-view market row update / frame:
//   const {changed, casters} = plainsFold.mask(marketRow, closed);
//   // Render pass (alongside craft.show / market-fold.show):
//   plainsFold.show(fr, q, h, eye, closed);
//   // Cleanup:
//   plainsFold.dispose();
//
// `closed` is either a callback `closed('market', slot) => boolean` (slot 0..3)
// matching market-fold.js / city-fold.js, or a 4-bit mask (bit 0..3).
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {alignJoinery} from './building-surface-uv.js';
import {yardVertex,yardFragment} from './craft-material.js';
import {
 MARKET_SITE,plainsFoldSlots,marketFoldLayout,toSlotLocal,isSlotSeen
} from './plains-fold-sites.js';
import {
 prepareMarketFoldMask,applyMarketFoldMask,classifyMarketPart
} from './plains-fold-mask.js';
import {clamp,smooth} from './plains-fold-kit.js';
import {buildPlainsStallFold} from './plains-fold-drape.js';
import {buildPlainsExchangeFold} from './plains-fold-exchange.js';

const {min,max,abs,hypot,round}=Math;

export {
 MARKET_SITE,plainsFoldSlots,marketFoldLayout,isSlotSeen,
 prepareMarketFoldMask,applyMarketFoldMask,classifyMarketPart
};

// Replicate quarter-plains.js siteFrame(k, x, y, a, w, d) inside craft.js kit `k`.
function siteFrame(k,x,y,a,w,d){
 const f=k.frame(x,y,0,a);
 let z=f.g(0,0);
 for(const u of [-1,1])for(const v of [-1,1])z=max(z,f.g(u*w*.5,v*d*.5));
 return f.frame(0,0,z+.034);
}

// Compute analytical per-vertex sky visibility (`bounce` in 0..255) matching
// craft-material.js (`ao *= mix(1., 0.41 + 0.59 * bounce, ...)`).
function computeBounce(positions,slotMeta){
 const count=positions.length/3;
 const bounce=new Uint8Array(count);
 const f=slotMeta.frame;
 const isEx=slotMeta.kind==='exchange';
 const hw=slotMeta.w*.5;
 const cordXs=isEx?[-.78,.78]:(slotMeta.w>3.8?[-(hw-.19)*.62,0,(hw-.19)*.62]:[-(hw-.19)*.46,(hw-.19)*.46]);

 for(let i=0;i<count;i++){
  const [u,v,h]=toSlotLocal(f,positions[3*i],positions[3*i+1],positions[3*i+2]);
  let ao;
  if(!isEx){
   if(h>1.95){
    // Extinguished hanging lantern glass beneath the canopy
    ao=.52;
   }else if(v>.55){
    // Rear shelf stowage (shaded beneath rear awning eave)
    ao=.52+.16*smooth(1.28,1.46,h);
   }else{
    // Counter linen drape: bright crown, shaded lower skirts, cord contact grooves
    const crown=smooth(.58,1.12,h);
    const frontOpen=smooth(-.18,-1.05,v);
    ao=.46+.24*crown+.10*frontOpen;
    let dCord=9;
    for(const cx of cordXs)dCord=min(dCord,abs(u-cx));
    if(dCord<.065&&h>.82)ao*=1-.14*(1-dCord/.065);
   }
  }else{
   if(h>3.2){
    // Extinguished outer colonnade lantern glass
    ao=.54;
   }else if(h>1.55){
    // Upper-shelf dust curtain inside stone colonnade
    const topShade=smooth(2.22,2.52,h);
    const waist=1-min(1,abs(h-2.06)/.14);
    ao=.56-.16*topShade-.08*waist;
   }else{
    // Colonnade counter drape (brighter at open front lip, darker toward walnut back)
    const by=v-.247;
    const bx=abs(u)-1.992;
    const crown=smooth(.62,1.10,h);
    const front=smooth(-.40,-.96,by);
    ao=.40+.18*crown+.12*front;
    const dCord=min(abs(bx-.78),abs(bx+.78));
    if(dCord<.065&&h>.88)ao*=1-.12*(1-dCord/.065);
   }
  }
  bounce[i]=round(255*clamp(ao,.30,.86));
 }
 return bounce;
}

// Build one closed-slot BufferGeometry at a given LOD stage (0=far, 1=mid, 2=close).
// Exported for standalone CPU verification and geometry audits.
export function buildPlainsFoldSlot(world,slotIndex,detail=2,layout=null){
 const slots=layout||marketFoldLayout(world);
 const spec=slots[slotIndex];
 if(!spec)throw Error('Unknown plains-fold slot '+slotIndex);

 const site={
  id:`plains_fold_${spec.slot}`,
  x:MARKET_SITE.x,
  y:MARKET_SITE.y,
  yaw:MARKET_SITE.yaw,
  build(k){
   const f=siteFrame(k,spec.x,spec.y,spec.a,spec.w,spec.d);
   if(spec.kind==='exchange')buildPlainsExchangeFold(f,detail);
   else buildPlainsStallFold(f,spec,detail);
  }
 };

 const built=buildSite(site,world,detail);
 const part=built.parts[0];
 alignJoinery(part.positions,part.uv,part.rgba,part.index);

 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(part.positions,3));
 geo.setAttribute('finish',new T.BufferAttribute(part.rgba,4,true));
 geo.setAttribute('uv',new T.BufferAttribute(part.uv,2));
 geo.setAttribute('bounce',new T.BufferAttribute(computeBounce(part.positions,spec),1,true));
 geo.setIndex(new T.BufferAttribute(part.index,1));
 geo.computeBoundingSphere();

 return {
  geometry:geo,
  part,
  origin:new T.Vector3(built.x,built.y,built.z),
  spec
 };
}

function resolveMask(closed){
 if(typeof closed==='number')return closed&15;
 if(typeof closed==='function'){
  let m=0;
  for(let s=0;s<4;s++)if(closed('market',s))m|=1<<s;
  return m;
 }
 return 0;
}

export function createPlainsFold({group,U,world,air,shader}){
 const layout=marketFoldLayout(world);
 const z0=world.height(MARKET_SITE.x,MARKET_SITE.y);
 const origin=new T.Vector3(MARKET_SITE.x,MARKET_SITE.y,z0);
 const siteBound=new T.Sphere(new T.Vector3(MARKET_SITE.x,MARKET_SITE.y,z0+5),MARKET_SITE.radius+10);

 // Reuse craft-view's yardVeil uniform and shader program (0 extra texture units).
 if(!U.yardVeil)U.yardVeil={value:0};
 const baseMat=shader(U,air+yardVertex,yardFragment);
 baseMat.name='Plains market fold';
 const depthMat=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});

 // Per-stage fading materials (only allocated if a stipple LOD cross-fade occurs).
 const fadeMats=[null,null,null];
 const fadeUnis=[null,null,null];
 function fadeMaterial(stage,value){
  if(value===0)return baseMat;
  if(!fadeMats[stage]){
   const uni={value:0};
   const u=Object.create(U);
   u.yardVeil=uni;
   fadeUnis[stage]=uni;
   fadeMats[stage]=shader(u,air+yardVertex,yardFragment);
   fadeMats[stage].name='Plains market fold fade '+stage;
  }
  fadeUnis[stage].value=value;
  return fadeMats[stage];
 }

 // 4 slots x 3 LOD levels (0=far, 1=mid, 2=close), strictly lazy-built on first close.
 const entries=layout.map(spec=>({
  spec,
  bound:new T.Sphere(new T.Vector3(...spec.center),spec.radius),
  levels:[null,null,null]
 }));

 function ensureLevel(entry,stage){
  if(entry.levels[stage])return entry.levels[stage];
  const {geometry}=buildPlainsFoldSlot(world,entry.spec.slot,stage,layout);
  const mesh=new T.Mesh(geometry,baseMat);
  mesh.name=`Roadside / PlainsFold ${entry.spec.id} L${stage}`;
  mesh.position.copy(origin);
  mesh.visible=false;
  mesh.matrixAutoUpdate=false;
  mesh.updateMatrix();
  group.add(mesh);

  let copy=null;
  if(stage===2){
   copy=new T.Mesh(geometry,depthMat);
   copy.name=`Roadside / PlainsFoldCaster ${entry.spec.id}`;
   copy.matrixAutoUpdate=false;
   copy.matrix.copy(mesh.matrix);
   copy.matrixWorldNeedsUpdate=true;
  }
  const rec={geometry,mesh,copy};
  entry.levels[stage]=rec;
  return rec;
 }

 let anyVisible=false;
 let lastMask=0;

 function hideAll(){
  if(!anyVisible)return;
  for(const e of entries){
   for(const lvl of e.levels)if(lvl)lvl.mesh.visible=false;
  }
  anyVisible=false;
 }

 // Return close-tier depth shadow casters for currently closed slots (for shadow-yards.js).
 function casters(closed){
  const mask=resolveMask(closed);
  if(mask===0)return [];
  const list=[];
  for(let s=0;s<4;s++){
   if(!(mask&(1<<s)))continue;
   const lvl=ensureLevel(entries[s],2);
   if(lvl.copy)list.push(lvl.copy);
  }
  return list;
 }

 // Apply goods/lamp mask to craft-view's `market` row across all loaded LOD levels.
 // Returns {changed, closedMask, casters} so craft-view can refresh shadow tiles on change.
 let previous=-1;
 const state={casters:[],changed:false,closedMask:0};
 function mask(marketRow,closed,near=true){
  const closedMask=resolveMask(closed);
  let changed=closedMask!==lastMask;
  if(marketRow?.levels){
   for(const slot of marketRow.levels){
    if(slot.stage<0||!slot.parts?.length)continue;
    for(const part of slot.parts){
     if(part.wheel)continue;
     const geo=part.mesh?.geometry;
     if(geo&&applyMarketFoldMask(geo,closedMask,world))changed=true;
    }
   }
  }
  lastMask=closedMask;
  const castMask=near?closedMask:0;
  if(castMask!==previous){state.casters=casters(castMask);previous=castMask}
  state.closedMask=closedMask;state.changed=changed;
  return state;
 }

 // Match craft-view.js LOD distances & stipple cross-fade exactly so covers transition
 // in lockstep with market's own architecture (72/26m close, 184/44m mid, 655/840/1210m reach).
 function show(fr,q,h,eye,closed){
  const closedMask=resolveMask(closed);
  if(closedMask===0){
   hideAll();
   return;
  }
  const r=hypot(eye.x-MARKET_SITE.x,eye.y-MARKET_SITE.y,.82*max(0,(eye.z??z0)-z0-34));
  const reach=q===0?655:q===1?840:1210;
  if(r>=reach||(h>=0&&r>=222)||(fr&&!fr.intersectsSphere(siteBound))){
   hideAll();
   return;
  }

  const hi=max(0,min(1,(72-r)/26));
  const mid=max(0,min(1,(184-r)/44));
  const farVis=max(0,min(1,(reach-r)/78));
  const weights=[
   (1-mid)*farVis, // stage 0 (far)
   mid-hi,         // stage 1 (mid)
   hi              // stage 2 (close)
  ];
  const others=[mid>0,hi>0,false];

  let visibleNow=false;
  for(let s=0;s<4;s++){
   const e=entries[s];
   const open=!(closedMask&(1<<s));
   const inFrustum=!open&&(!fr||fr.intersectsSphere(e.bound));
   for(let stage=0;stage<3;stage++){
    const w=inFrustum?weights[stage]:0;
    if(w<=0){
     if(e.levels[stage])e.levels[stage].mesh.visible=false;
     continue;
    }
    const lvl=ensureLevel(e,stage);
    const veil=w<1?(others[stage]?w-1:w):0;
    lvl.mesh.material=fadeMaterial(stage,veil);
    lvl.mesh.visible=true;
    visibleNow=true;
   }
  }
  anyVisible=visibleNow;
 }

 function sightPoints(){
  return layout;
 }

 function dispose(){
  for(const e of entries){
   for(let stage=0;stage<3;stage++){
    const lvl=e.levels[stage];
    if(!lvl)continue;
    group.remove(lvl.mesh);
    lvl.copy?.removeFromParent();
    lvl.geometry.dispose();
    e.levels[stage]=null;
   }
  }
  baseMat.dispose();
  depthMat.dispose();
  for(let i=0;i<3;i++){
   fadeMats[i]?.dispose();
   fadeMats[i]=fadeUnis[i]=null;
  }
  anyVisible=false;
 }

 return {
  show,
  mask,
  casters,
  sightPoints,
  isSlotSeen:(slot,viewer,sun,opts)=>isSlotSeen(layout[slot],viewer,sun,opts),
  dispose
 };
}
