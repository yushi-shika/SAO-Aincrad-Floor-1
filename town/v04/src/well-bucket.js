// Coopered oak well buckets, forged iron bails & hoops, and 3-strand laid hemp
// ropes for the two village wells (horunka and medai).
//
// Parent wiring (2 files, minimal surface):
//   1. villages.js:
//      import {retiredWellBucket} from './well-bucket-survey.js';
//      in stamp() skip loop: ||retiredWellBucket(row.key,j,faces)
//   2. relief.js:
//      import {createWellBuckets} from './well-bucket.js';
//      const buckets=createWellBuckets(detail);
//      in show(): buckets.show(fr,q,h,eye);
//      in dispose(): buckets.dispose();
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {centres} from './district-centres.js';
import {villageRange} from './village-range.js';
import {wellBuckets,retiredWellBucket,retiredRuns,dimensions} from './well-bucket-survey.js';
import {buildWellBucketData} from './well-bucket-kit.js';
import {wellBucketVertex,wellBucketFragment} from './well-bucket-material.js';

export {retiredWellBucket,retiredRuns,wellBuckets,dimensions,buildWellBucketData};

const {hypot,min,max}=Math;
const smooth=t=>t*t*(3-2*t);
const unit=t=>min(1,max(0,t));

// Additive LOD distances from the bucket bounding sphere (metres):
//   band 0 (0..292 m): core bucket, hoops, bail, ring, eye-loop, 3-strand rope
//                      (retires smoothly with villageRange tier 0 at 246..292 m).
//   band 1 (0..42 m):  recessed bottom, residual water, bail scroll-curls,
//                      keeper collars, tucked splice tail.
//   band 2 (0..14 m):  hoop lap-joints, dome rivets, inner washers, 7 marline
//                      whipping turns on the seized rope throat.
export const wellBucketReaches=[292,42,14];

// Compute active additive LOD tier (0..2) and stipple fade weight (0..3).
// When village > 0 (past 246 m from settlement centre), hands off cleanly to
// the village tier-0 fade (weight = 2 + village, retiring completely at 292 m).
export function wellBucketWeight(d,scale,village){
 if(village>=1)return [3,-1];
 if(d<wellBucketReaches[2]*scale){
  const t=unit((d/(scale*wellBucketReaches[2])-.60)/.40);
  return [max(smooth(t),village>0?2+village:0),2];
 }
 if(d<wellBucketReaches[1]*scale){
  const t=unit((d/(scale*wellBucketReaches[1])-.62)/.38);
  return [max(1+smooth(t),village>0?2+village:0),1];
 }
 return [2+village,0];
}

export function wellBucketDrawRange(cut,tier){
 if(tier<0)return null;
 return [0,cut[min(tier,cut.length-1)]];
}

function buildGeometry(site){
 const data=buildWellBucketData(site);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(data.positions,3));
 geometry.setAttribute('original',new T.BufferAttribute(data.rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(data.visibility,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(data.uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(data.tier,1));
 geometry.setIndex(new T.BufferAttribute(data.index,1));
 // Shadow map pass uses the complete core silhouette (band 0 + band 1).
 geometry.userData.stockCount=data.cut[1];
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 return {geometry,cut:data.cut,stats:data.stats};
}

export function createWellBuckets({group,U,air,shader}){
 const defines={VILLAGE_STEPS:1};
 const rows=wellBuckets.map(site=>{
  const {geometry,cut,stats}=buildGeometry(site);
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  uniforms.wbOrigin={value:new T.Vector4(site.at[0],site.at[1],site.z,site.waterZ)};
  const material=shader(uniforms,air+wellBucketVertex,wellBucketFragment,defines);
  material.name='Coopered well bucket and laid rope ('+site.key+')';
  const mesh=new T.Mesh(geometry,material);
  // Matches villages-architect-light.js ('Roadside / Market <key> ...') so the
  // bucket, hoops, bail and rope cast real shadows in the village sunlight map.
  mesh.name='Roadside / Market '+site.key+' well-bucket';
  mesh.matrixAutoUpdate=false;
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  mesh.visible=false;
  group.add(mesh);
  return {site,mesh,ball:geometry.boundingSphere,cut,uniforms,at:centres[site.key],stats};
 });

 function show(fr,q,h,eye){
  const scale=q===0?.72:1;
  for(const {site,mesh,ball,cut,uniforms,at} of rows){
   const range=hypot(eye.x-at[0],eye.y-at[1]);
   const above=max(0,(eye.z??0)-120);
   const limit=2180+min(2700,above*3);
   // Same settlement & lake-mirror visibility envelope as villages.js / wain-builder.js.
   if(range>limit||(h>=0&&(h<=3||range>216))||!fr.intersectsSphere(ball)){
    mesh.visible=false;
    continue;
   }
   const village=villageRange(hypot(range,above*.76),false,range,limit);
   const d=max(0,ball.center.distanceTo(eye)-ball.radius);
   const [weight,tier]=wellBucketWeight(d,scale,village);
   const span=wellBucketDrawRange(cut,tier);
   mesh.visible=!!span&&span[1]>0;
   if(!mesh.visible)continue;
   mesh.geometry.setDrawRange(span[0],span[1]);
   uniforms.villageRange.value=weight;
  }
 }

 function dispose(){
  for(const {mesh} of rows){
   group.remove(mesh);
   mesh.geometry.dispose();
   mesh.material.dispose();
  }
  rows.length=0;
 }

 return {show,dispose,rows};
}
