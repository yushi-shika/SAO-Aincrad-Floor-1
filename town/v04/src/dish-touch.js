// Bucket-synced analytical contact-shadow layer for the 60 market fruit dishes
// (Medai 4 stalls / 15 dishes, Tolbana 12 stalls / 45 dishes).
//
// Key guarantees:
//  - Zero extra texture samplers (0 samplers in dish-touch-shade.js).
//  - Tiny footprint: 9 vertices & 8 triangles per dish (540 verts / 480 tris total, ~22 KB).
//  - Same per-stall bucket visibility as fruitHeap: when a stall closes at night
//    (market-fold.js covers the counter), its dish shadows switch off in lockstep.
//  - Mesh names start with 'Roadside / DishTouch ' (never 'Roadside / Market '),
//    so villages-architect-light.js never bakes shadow discs into the sun depth pass.
//  - CustomBlending (ZeroFactor / SrcColorFactor) + depthTest + polygonOffset
//    multiplies only the visible villages.bin wood planks around fruit & rims.
import {tradeIndex} from './market-stock.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {centres} from './district-centres.js';
import {turn} from './market-orchard.js';
import {dishTouchVertex,dishTouchFragment} from './dish-touch-shade.js';

const {cos,sin,PI}=Math;
const OCT=8,tau=PI*2;

// Exact plot table matching market-loft.js and market-fold-kit.js (16 fruit stalls).
export const dishTouchPlots={
 medai:[
  [9.693930,-22.436449,1.843445],
  [11.586229,-15.530001,1.832781],
  [13.405457,-8.594845,1.821533],
  [15.140906,-1.655022,1.811363]
 ],
 town:[
  [-13.273311,-18.338789,-1.730165],
  [-14.384301,-11.416537,-1.729487],
  [-15.488093,-4.490369,-1.728639],
  [-16.585182,2.349840,-1.733162],
  [-17.721723,9.122816,-1.741431],
  [-18.915865,15.884093,-1.749809],
  [19.308502,-13.101858,1.411428],
  [18.201052,-6.201681,1.412105],
  [17.101672,.696847,1.412953],
  [15.980792,7.684382,1.408431],
  [14.799027,14.726461,1.400162],
  [13.556791,21.760026,1.391783]
 ]
};

// Geometric spec: strictly above villages.bin wood floor (medai 1.090625, town 1.089844),
// strictly below lowest resting fruit vertex (1.09083), and strictly inside
// market-basketry inner rim (rVert 0.3078 / rApothem 0.2843).
export const DISH_TOUCH_SPEC={
 sides:OCT,
 rVert:.305,
 rApothem:+(0.305*cos(PI/OCT)).toFixed(6),
 medaiZ:1.09075,
 townZ:1.09004,
 maxReach:44,
 renderOrder:9
};

const OCT_VERTS=Array.from({length:OCT},(_,q)=>{
 const a=q*tau/OCT;
 return [cos(a)*DISH_TOUCH_SPEC.rVert,sin(a)*DISH_TOUCH_SPEC.rVert];
});

export function dishTouchMaterial({U,air,shader}){
 const uniforms=Object.create(U);
 uniforms.dishScale={value:1};
 const material=shader(uniforms,air+dishTouchVertex,dishTouchFragment);
 Object.assign(material,{
  name:'Market fruit dish contact shadow',
  transparent:true,
  depthWrite:false,
  depthTest:true,
  side:T.FrontSide,
  forceSinglePass:true,
  polygonOffset:true,
  polygonOffsetFactor:-.5,
  polygonOffsetUnits:-2,
  blending:T.CustomBlending,
  blendSrc:T.ZeroFactor,
  blendDst:T.SrcColorFactor,
  blendSrcAlpha:T.ZeroFactor,
  blendDstAlpha:T.OneFactor
 });
 return {material,uniforms};
}

// Build one row's (or one single stall bucket's) contact-shadow BufferGeometry.
// Mirrors market-loft.js row(world, id, first, count) stall slicing 1-to-1.
export function buildDishTouchRow(id,first,count,plots=dishTouchPlots){
 const list=plots[id];
 if(!list)return null;
 const [cx,cy]=centres[id];
 const lake=id==='medai';
 const cz=lake?8.8:15;
 const floorZ=lake?DISH_TOUCH_SPEC.medaiZ:DISH_TOUCH_SPEC.townZ;
 const w=lake?5.04:5.28,d=lake?4.13:4.07,ly=-d*.314;

 const dishes=[];
 const slices=[];
 for(let s=0;s<count;s++){
  const i=first+s;
  if(i>=list.length)break;
  const [u,v,yaw]=list[i];
  const cs=cos(yaw),ss=sin(yaw);
  const startTri=dishes.length*OCT;
  let dishCount=0;
  for(let j=-2;j<=2;j++){
   if(!((i+j+2)%4))continue;
   const lx=j*w*.167;
   const wx=cx+u+cs*lx+ss*ly;
   const wy=cy+v-ss*lx+cs*ly;
   const wz=cz+floorZ;
   const sort=(i*3+j+2)%5;
   const a=turn(i,j);
   // Forward heap->world rotation is phi = yaw - a; inverse world->heap uses (cos(phi), sin(phi)).
   const phi=yaw-a;
   dishes.push({i,j,sort,wx,wy,wz,yaw,cs,ss,a,ca:cos(a),sa:sin(a),cPhi:cos(phi),sPhi:sin(phi)});
   dishCount++;
  }
  slices.push({stall:i,bit:s,dishCount,start:startTri*3,count:dishCount*OCT*3});
 }
 if(!dishes.length)return null;

 const vPerDish=OCT+1,iPerDish=OCT*3;
 const vCount=dishes.length*vPerDish,iCount=dishes.length*iPerDish;
 const pos=new Float32Array(vCount*3);
 const dishLocal=new Float32Array(vCount*2);
 const trayLocal=new Float32Array(vCount*2);
 const dishMeta=new Float32Array(vCount*4);
 const index=new Uint16Array(iCount);

 let vp=0,ip=0;
 for(const item of dishes){
  const base=vp;
  const {wx,wy,wz,cs,ss,ca,sa,cPhi,sPhi,sort}=item;
  // Center vertex (index 0)
  pos[vp*3]=wx;pos[vp*3+1]=wy;pos[vp*3+2]=wz;
  dishLocal[vp*2]=0;dishLocal[vp*2+1]=0;
  trayLocal[vp*2]=0;trayLocal[vp*2+1]=0;
  dishMeta[vp*4]=sort;dishMeta[vp*4+1]=cPhi;dishMeta[vp*4+2]=sPhi;dishMeta[vp*4+3]=0;
  vp++;
  // 8 outer octagon vertices in CCW order (+Z upward face normal)
  for(let q=0;q<OCT;q++){
   const [tx,ty]=OCT_VERTS[q];
   // World offset from dish centre
   pos[vp*3]=wx+cs*tx+ss*ty;
   pos[vp*3+1]=wy-ss*tx+cs*ty;
   pos[vp*3+2]=wz;
   // Unrotated heap-frame (u0, v0): rotate stall-local (tx, ty) by -a
   dishLocal[vp*2]=ca*tx+sa*ty;
   dishLocal[vp*2+1]=-sa*tx+ca*ty;
   trayLocal[vp*2]=tx;
   trayLocal[vp*2+1]=ty;
   dishMeta[vp*4]=sort;dishMeta[vp*4+1]=cPhi;dishMeta[vp*4+2]=sPhi;dishMeta[vp*4+3]=1;
   vp++;
  }
  for(let q=0;q<OCT;q++){
   index[ip++]=base;
   index[ip++]=base+1+q;
   index[ip++]=base+1+(q+1)%OCT;
  }
 }

 const geometry=new T.BufferGeometry();
 const fullIndex=new T.BufferAttribute(index,1);
 geometry.setAttribute('position',new T.BufferAttribute(pos,3));
 geometry.setAttribute('dishLocal',new T.BufferAttribute(dishLocal,2));
 geometry.setAttribute('trayLocal',new T.BufferAttribute(trayLocal,2));
 geometry.setAttribute('dishMeta',new T.BufferAttribute(dishMeta,4));
 geometry.setIndex(fullIndex);
 geometry.setDrawRange(0,fullIndex.count);
 geometry.computeBoundingSphere();

 return {geometry,fullIndex,slices,ball:geometry.boundingSphere,dishCount:dishes.length,dishes};
}

// Apply a stall-closed bitmask (bit s = stall first+s is closed/hidden) to a
// dish-touch bucket record. Zero extra GPU buffers allocated while all open.
export function applyDishTouchMask(bucket,closedMask){
 const {geometry,slices}=bucket;
 const mask=closedMask|0;
 if(bucket.lastMask===mask)return false;
 bucket.lastMask=mask;
 // Never detach an uploaded index: three.js frees only the index still
 // attached to a geometry at disposal. Keep one CPU copy on first close.
 bucket.stock??=tradeIndex(geometry,[geometry.index.count],
  slices.map(({start,count,bit})=>[start,start+count,1<<bit]));
 bucket.stock.update(mask);
 bucket.activeCount=geometry.userData.stockCount;
 geometry.setDrawRange(0,bucket.activeCount);
 return true;
}

// Create one bucket-bound dish-touch mesh matching a single market-loft row
// (or a single stall bucket when count === 1).
export function createDishTouchBucket({group,U,air,shader,id,first,count,plots=dishTouchPlots,sharedMaterial=null}){
 const built=buildDishTouchRow(id,first,count,plots);
 if(!built)return null;
 const ownsMaterial=!sharedMaterial;
 const matPack=sharedMaterial||dishTouchMaterial({U,air,shader});
 const mesh=new T.Mesh(built.geometry,matPack.material);
 mesh.name='Roadside / DishTouch '+id+' '+first;
 mesh.matrixAutoUpdate=false;
 mesh.frustumCulled=false;
 mesh.renderOrder=DISH_TOUCH_SPEC.renderOrder;
 mesh.visible=false;
 group.add(mesh);

 const bucket={
  id,first,count,mesh,
  geometry:built.geometry,
  fullIndex:built.fullIndex,
  stock:null,
  slices:built.slices,
  ball:built.ball,
  dishCount:built.dishCount,
  lastMask:0,
  activeCount:built.fullIndex.count,
  uniforms:matPack.uniforms,
  sync(visible,q,closedMask=0){
   applyDishTouchMask(bucket,closedMask);
   matPack.uniforms.dishScale.value=q===0?.694:1;
   mesh.visible=!!visible&&bucket.activeCount>0;
  },
  dispose(){
   group.remove(mesh);
   built.geometry.dispose();
   if(ownsMaterial)matPack.material.dispose();
  }
 };
 return bucket;
}

// Turnkey full-market manager for all 60 fruit dishes (matches market-loft.js
// row grouping & market-fold.js show(fr, q, h, eye, closed) signature).
export function createDishTouch({group,U,air,shader,plots=dishTouchPlots}){
 const shared=dishTouchMaterial({U,air,shader});
 const buckets=[];
 for(const id of ['medai','town']){
  const list=plots[id];
  if(!list)continue;
  const step=id==='town'?3:2;
  for(let i=0;i<list.length;i+=step){
   const b=createDishTouchBucket({group,U,air,shader,id,first:i,count:Math.min(step,list.length-i),plots,sharedMaterial:shared});
   if(b)buckets.push(b);
  }
 }
 function show(fr,q,h,eye,closed){
  const scale=q===0?.694:1;
  shared.uniforms.dishScale.value=scale;
  const ask=typeof closed==='function';
  for(const b of buckets){
   let mask=0;
   if(ask){
    for(const sl of b.slices)if(closed(b.id,sl.stall))mask|=1<<sl.bit;
   }
   applyDishTouchMask(b,mask);
   if(h>=0||b.activeCount===0){b.mesh.visible=false;continue}
   const d=b.ball.center.distanceTo(eye)-b.ball.radius;
   b.mesh.visible=d<DISH_TOUCH_SPEC.maxReach*scale&&fr.intersectsSphere(b.ball);
  }
 }
 function dispose(){
  for(const b of buckets)b.dispose();
  shared.material.dispose();
  buckets.length=0;
 }
 return {show,dispose,buckets};
}
