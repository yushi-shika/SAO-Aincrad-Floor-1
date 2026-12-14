import * as T from '../../../work/node_modules/three/build/three.module.js';
import {waypost} from './roadsign-detail.js';
import {paintFaces} from './roadsign-detail-paint.js';
import {waypostVertex,waypostFragment} from './roadsign-detail-light.js';
const {cos,sin,abs,max,min,hypot}=Math;
// Bearings are measured from north, like the walking camera. The reverse
// faces carry their own directions so the lettering is never seen backwards.
const posts=[
 [27.16,792.74,.09,[
  ['ラータ平原',0,1,'はじまりの街',0,4],
  ['ホルンカ',-1,0,'ホルンカ',1,0],
  ['メダイ',1,2,'メダイ',-1,2]
 ]],
 [-721.3,824.2,-1.41,[['ホルンカ',1,0,'三街道の分岐',0,4],['西の小湖',-1,0,'西の小湖',1,0]]],
 [648.0,820.2,1.80,[['メダイ',-1,2,'三街道の分岐',0,4]]],
 [801.3,1057.77,.06,[['東の遺跡',0,2,'メダイ',0,2],['湖の桟橋',1,2,'湖の桟橋',-1,2]]],
 [-90.87,2467.49,.13,[
  ['トールバーナ',0,3,'ラータ平原',0,1],['第一層迷宮区',0,3,'西の森',1,0],['北の街道',0,3,'東の遺跡',-1,2]
 ]]
];
export function signSurvey(world,villages,forest){
 const all=[];
 for(const [x,y,yaw,boards] of posts){
  const a=cos(yaw),b=sin(yaw),z=world.height(x,y);
  // Survey the full board spans rather than just the centre of each post.
  let ok=true;
  for(let j=-10;j<=10;j++){
   const e=x+.106*j*a,n=y-.106*j*b;
   if(world.road(e,n)<2.47||world.water(e,n)||villages.blocked(e,n,.26)||forest.blocked(e,n,.26))ok=false;
  }
  if(ok)all.push({x,y,z,a,b,boards});
 }
 function blocked(x,y,r){
  for(const s of all){
   const u=x-s.x,v=y-s.y;
   if(abs(u)>2||abs(v)>2)continue;
   if(hypot(u,v)<r+.215)return true;
   if(abs(u*s.a-v*s.b)<1.09+r&&abs(u*s.b+v*s.a)<.155+r)return true;
  }
  return false;
 }
 return {all,blocked};
}
// Fittings appear in two steps as the walker approaches. Their sizes are
// below a pixel at these ranges, and the reflected view keeps the structure.
const reach=[165,110,46];
export function createSigns(context,villages,forest){
 const {world,U,group,shader,air}=context;
 const survey=signSurvey(world,villages,forest);
 const rows=[];
 const add=(label,arrow,k)=>{
  let i=rows.findIndex(a=>a[0]===label&&a[1]===arrow&&a[2]===k);
  if(i<0){i=rows.length;rows.push([label,arrow,k])}
  return i;
 };
 const faces=survey.all.map(s=>s.boards.map(b=>[add(...b.slice(0,3)),add(...b.slice(3,6))]));
 // One cell of the sheet is kept for the brass waymark.
 if(rows.length>21)throw Error('Road signs');
 const parts=survey.all.map(({x,y,z,a,b},i)=>waypost(faces[i],rows.length).emit(x,y,z,a,b));
 const total=parts.reduce((n,part)=>n+part.count,0);
 const store={position:new Float32Array(total*3),normal:new Int8Array(total*3),dye:new Uint8Array(total*4),
  trait:new Uint8Array(total*4),uv:new Float32Array(total*2)};
 const order=new (total>65535?Uint32Array:Uint16Array)(parts.reduce((n,part)=>n+part.index.reduce((m,list)=>m+list.length,0),0));
 const spans=[];
 let base=0,cursor=0;
 for(const part of parts){
  for(const key in store)store[key].set(part[key],base*(store[key].length/total));
  const span={start:cursor,count:[]};
  for(const list of part.index){
   for(let i=0;i<list.length;i++)order[cursor++]=base+list[i];
   span.count.push(cursor-span.start);
  }
  spans.push(span);base+=part.count;
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(store.position,3));
 geometry.setAttribute('normal',new T.BufferAttribute(store.normal,3,true));
 geometry.setAttribute('dye',new T.BufferAttribute(store.dye,4,true));
 geometry.setAttribute('trait',new T.BufferAttribute(store.trait,4,true));
 geometry.setAttribute('uv',new T.BufferAttribute(store.uv,2));
 geometry.setIndex(new T.BufferAttribute(order,1));
 U.guideFaces={value:null};
 U.waypostAxis={value:new T.Vector2(1,0)};
 U.waypostTexel={value:new T.Vector3(1,1,1)};
 const material=shader(U,air+waypostVertex,waypostFragment(!!U.groveShadeMap));
 material.name='Road posts';
 const mesh=new T.Mesh(geometry,material);mesh.name='Painted wayposts';mesh.frustumCulled=false;mesh.renderOrder=8;
 mesh.visible=false;
 group.add(mesh);
 // Past the lettering distance, keep the frame and board silhouette.
 // Each mesh shares the original index and vertex buffers. Separate draw
 // ranges let both eastern posts stay put as the nearest one changes.
 const horizon=survey.all.map(({x,y,z,a,b,boards},i)=>{
  const g=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(geometry.attributes))g.setAttribute(name,attr);
  g.setIndex(geometry.index);g.setDrawRange(spans[i].start,spans[i].count[0]);
  g.boundingSphere=new T.Sphere(new T.Vector3(x,y,z+1.46),2.68);
  const local=Object.create(U);
  local.roadPost={value:new T.Vector4(x,y,z,boards.length)};
  local.waypostAxis={value:new T.Vector2(a,b)};
  const coat=shader(local,air+waypostVertex,waypostFragment(!!U.groveShadeMap));
  coat.name=material.name;
  const distant=new T.Mesh(g,coat);
  distant.name='Waypost at distance '+i;distant.renderOrder=8;distant.visible=false;
  group.add(distant);
  return distant;
 });
 const near=U.roadPost.value;
 let sheet=0,unseen=0;
 // The faces are painted when a post first comes into range. A handset and
 // the light setting keep the original 1024 sheet.
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 function faceSheet(){
  const size=phone||U.tier?.value===0?1024:2048;
  if(size===sheet)return;
  U.guideFaces.value?.dispose();
  U.guideFaces.value=paintFaces(rows,size);
  const s=size/1024;
  U.waypostTexel.value.set(1/size,2.162/508/s,.391/86/s);
  sheet=size;
 }
 function show(eye){
  let best=Infinity,s,id=-1;
  for(let i=0;i<survey.all.length;i++){
   const a=survey.all[i],d=(a.x-eye.x)**2+(a.y-eye.y)**2;
   if(d<best){s=a;best=d;id=i}
  }
  mesh.visible=best<reach[0]*reach[0];
  for(let i=0;i<horizon.length;i++){
   const t=survey.all[i],dz=(eye.z??t.z)-t.z-1.46;
   horizon[i].visible=!(i===id&&mesh.visible)&&
     (t.x-eye.x)**2+(t.y-eye.y)**2+dz*dz<482**2;
  }
  if(mesh.visible){
   unseen=0;
   near.set(s.x,s.y,s.z,s.boards.length);
   U.waypostAxis.value.set(s.a,s.b);
   faceSheet();
   const scale=U.tier?.value===0?.784:1,d=Math.sqrt(best);
   const tier=U.mirrorHeight?.value>=0?0:d<reach[2]*scale?2:d<reach[1]*scale?1:0;
   geometry.setDrawRange(spans[id].start,spans[id].count[tier]);
  }
  else{
   near.set(-6000,-6000,0,0);
   if(sheet&&best>290**2&&++unseen>180){
    U.guideFaces.value?.dispose();U.guideFaces.value=null;sheet=0;
   }
  }
 }
 return {...survey,show};
}
