import {createGrassWake} from './grass-wake.js';
import {createPaging} from './mesh-paging.js';
import {createFlow} from './flow.js';
import {createWains} from './wain-builder.js';
import {createHouseTrim} from './house-trim.js';
import {createPortalCourt} from './portal-court.js';
import {createPortalMetal} from './portal-metal.js';
import {createJoinSpout} from './join-spout.js';
import {createWellBuckets} from './well-bucket.js';
import {createMarketSawmill} from './market-sawmill.js';
import {createAvenueInfill} from './avenue-infill.js';
import {createMarketInlay} from './market-inlay.js';
import {createCityFold} from './city-fold.js';
import {createMarketFold} from './market-fold.js';
import {createMarketLoft} from './market-loft.js';
import {createUpperwork} from './upperwork.js';
import {facadeLamps} from './building-surface-lamps.js';
import {orchardCourse} from './orchard-road.js';
import {earthLight} from './groundlight.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {read} from './plates.js';
import {createSouthBastion} from './south-bastion.js';
import {createWallfoot} from './wallfoot.js';
import {createSward} from './sward.js';
import {createKarst} from './karst.js';
import {createWildflight} from './wildflight.js';
import {createSpire} from './spire.js';
import {createWildwood} from './wildwood.js';
import {createLakes} from './lacustrine.js';
import {surface} from './terra.js';
import {region} from './region.js';
import {createVillages} from './villages.js';
import {villageLightMap} from './villages-architect-light.js';
import {createGroves} from './groves.js';
import {createWalker} from './overland.js';
import {createBees} from './apiary-bees.js';
import {worksoil} from './worksoil.js';
import {createCraft} from './craft-view.js';
import {createPerimeter} from './perimeter.js';
import {createSigns} from './roadsigns.js';

// Coordinates are east, north and elevation in metres. The northern field,
// roads and trees occupy real space. Only the cloud sea is an angular probe.
import {aerialDepth} from './aerial.js';
const air=aerialDepth+`
uniform float mirrorHeight;
vec3 eyePoint(){
 vec3 e=cameraPosition;
 if(mirrorHeight>=0.)e.z=2.*mirrorHeight-e.z;
 return e;
}
vec4 projectWorld(vec3 p){
 if(mirrorHeight>=0.)p.z=2.*mirrorHeight-p.z;
 return projectionMatrix*viewMatrix*vec4(p,1.);
}
float haze(vec3 p){
 vec3 viewPoint=eyePoint();
 float range=length(p-viewPoint);
 return 1.-exp(-max(0.,range-142.)*.000273*pathInAir(range,viewPoint.z-p.z,viewPoint.z));
}
`;
const greenVertex=air+`
uniform highp float twilight;
attribute vec3 dye;
attribute vec4 center;
attribute vec3 dimensions;
varying vec3 colour;
#ifdef LEAVES
varying vec3 bough;
varying vec2 crown;
#endif
uniform vec3 solar,sun;
uniform float sceneTime;
void main(){
 float s=sin(center.w),c=cos(center.w);
 mat2 rot=mat2(c,s,-s,c);
 vec3 p=dimensions*position;
 p.xy=rot*p.xy;
 #ifdef HERBS
 p.x+=.072*max(0.,p.z)*sin(sceneTime*2.03+center.x*.14+center.y*.61);
 #endif
 p+=center.xyz;
 vec3 n=normal/max(dimensions,vec3(.003));
 n.xy=rot*n.xy;
 n*=inversesqrt(max(dot(n,n),1.e-8));
 float energy=max(dot(n,sun),0.);
 float mottling=.94+.115*sin(center.x*.3927+center.y*.438);
 vec3 bounce=vec3(.463,.518,.551)*(.989+.426*n.z);
 bounce*=mix(vec3(1.),vec3(.38,.43,.66),twilight);
 vec3 live=dye*(bounce+solar*(.064+.72*energy))*mottling;
 #ifdef LEAVES
 vec3 eye=eyePoint()-p;
 bough=p+center.xyz*.419;
 float focus=1.-smoothstep(125.,435.,length(eye));
 crown=vec2(focus*step(.84*dye.r,dye.g),1.-abs(dot(normalize(eye),n)));
 #endif
 colour=mix(live,vec3(.853,.898,.985),haze(p));
 gl_Position=projectWorld(p);
}`;
const foliage=`
uniform highp float twilight;
varying vec3 colour;
#ifdef LEAVES
uniform highp sampler3D wearTex;
varying vec3 bough;
varying vec2 crown;
#endif
void main(){
 vec3 c=colour;
 #ifdef LEAVES
 // Break up broad facets and thin the foliage at grazing angles. The
 // pattern belongs to the branches themselves, so it holds still in motion.
 float tufts=texture(wearTex,bough*.163).r;
 float leaf=textureLod(wearTex,bough*.792,1.04).r;
 float seam=tufts*.37+leaf*.63;
 if(seam<crown.x*(.428+.116*crown.y))discard;
 float speckle=.392+1.13*tufts+1.26*(leaf-.46);
 c*=mix(1.,speckle,crown.x);
 c+=vec3(.101,.116,.037)*mix(vec3(1.),vec3(.04,.06,.15),twilight)*crown.x*smoothstep(.5,.70,seam);
 #endif
 gl_FragColor=vec4(c,1.);
}`;
function shader(uniforms,vertexShader,fragmentShader,defines={}){
 return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines,side:T.DoubleSide});
}
function patch(group,g,m,title){
 const item=new T.Mesh(g,m);
 item.name=title;item.frustumCulled=false;
 item.renderOrder=9;group.add(item);return item;
}
function copse(buf,U,group,world){
 const [n,ver]=new Uint32Array(buf,0,2),parts=[];
 if(ver!==1||n!==16)throw Error('Canopy data');
 const green=shader(U,greenVertex,foliage);
 const leaves=shader(U,greenVertex,foliage,{LEAVES:1});
 const herbs=shader(U,greenVertex,foliage,{HERBS:1});
 let start=8,first=0;
 for(let k=0;k<n;k++){
  const [points,faces,amount,which]=new Uint32Array(buf,start,4);start+=16;
  const vertices=new T.InterleavedBuffer(new Float32Array(buf,start,points*9),9);
  start+=points*36;
  const idx=new Uint16Array(buf,start,faces*3);
  start+=faces*6+2*(faces%2);
  const data=new Int16Array(buf,start,amount*7);
  start+=amount*14+2*(amount%2);
  const packed=new Float32Array(data.length);
  const grid=which===2?8:16;
  for(let i=0;i<data.length;i++)packed[i]=data[i]/(i%7<3?grid:1.e4);
  // Remove old distant stand-ins and any tree on a newly connected road.
  const clear=new Uint8Array(amount);
  if(which===1||which===3)for(let i=0;i<amount;i++){
   const x=packed[i*7],y=packed[i*7+1];
   clear[i]=Number(y>757||Math.abs(x)>190||which===1&&world.road(x,y)<4.62);
  }
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(data.length),7).setUsage(T.DynamicDrawUsage);
  const geo=new T.InstancedBufferGeometry();
  for(const [i,key] of ['position','normal','dye'].entries())geo.setAttribute(key,new T.InterleavedBufferAttribute(vertices,3,i*3));
  geo.setIndex(new T.BufferAttribute(idx,1));
  geo.setAttribute('center',new T.InterleavedBufferAttribute(stream,4,0));
  geo.setAttribute('dimensions',new T.InterleavedBufferAttribute(stream,3,4));
  const obj=patch(group,geo,which===3?herbs:which===1?leaves:green,['','Tree ','Grove ','Verge '][which]+k);
  parts.push({packed,obj,which,stream,clear,first});first+=amount;
 }
 if(start!==buf.byteLength)throw Error('Truncated canopy data');
 const probe=new T.Sphere(new T.Vector3(),22.);
 return (fr,cheap,reflected,mask,sight,off=false)=>{
  const occluded=mask&&sight?.index?.length===first;
  for(const {packed,obj,which,stream,clear,first:base} of parts){
   if(off||which===2||(reflected&&which===3)){obj.visible=false;continue}
   const dst=stream.array;let count=0;
   probe.radius=which===3?1.9:20.;
   for(let i=0;i<packed.length;i+=7){
    if(clear[i/7])continue;
    if(occluded){
     const bit=sight.base+sight.index[base+i/7];
     if(mask[bit>>3]&(1<<(bit&7)))continue;
    }
    probe.center.fromArray(packed,i);probe.center.z+=which===3?.24:6.;
    if(!fr.intersectsSphere(probe))continue;
    for(let j=0;j<7;j++)dst[count++]=packed[i+j];
   }
   obj.geometry.instanceCount=count/7;
   obj.visible=count>0;
   if(count){
    stream.clearUpdateRanges();stream.addUpdateRange(0,count);stream.needsUpdate=true;
   }
  }
 };
}
export async function loadCountry(U,signal){
 const group=new T.Group();group.name='Hinterland';
 const [a,b,dates]=await Promise.all([read('landscape.bin',signal),read('woods.bin',signal),earthLight(U,signal)]);
 const world=region(a),paging=createPaging(a),context={group,U,world,air,shader,dates,paging,signal};
 try{
 orchardCourse(U,world.roads.plain);
 world.worksoil=worksoil();
 const wake=createGrassWake(U,world);
 const sward=createSward(context);
 const wood=copse(b,U,group,world);
 U.roadPost={value:new T.Vector4(-6000,-6000,0,0)};
 const boundary=createPerimeter(context),craft=createCraft(context);
 const lakes=createLakes(context),land=surface(context);
 const [villages,forest]=await Promise.all([createVillages(context),createGroves(context)]);
 world.littoral?.trees?.(forest.woods);
 const facades=villageLightMap(U,group);
 const signs=createSigns(context,villages,forest);
 const detail={...context,villages,forest,craft,boundary,signs,lakes};
 const lofts=createUpperwork(detail),stalls=createMarketLoft(detail),folds=createMarketFold(detail);
 let hours=null,observed=-1;
 function trading(schedule){hours=schedule;observed=-1;craft.trading(schedule)}
 const portal=createPortalMetal(detail),court=createPortalCourt(detail);
 const avenue=createAvenueInfill(detail),cityFold=createCityFold(detail);
 const inlay=createMarketInlay(detail,{peopleShade:true});
 const timber=createMarketSawmill(detail);
 const spout=createJoinSpout(detail),buckets=createWellBuckets(detail);
 const shutters=createHouseTrim(detail);
 const wagons=createWains(detail);
 const flow=createFlow(detail,craft.waterways);
 const wallfoot=createWallfoot(detail),karst=createKarst(detail);
 const bastion=createSouthBastion(detail);
 forest.setGroundExclusion?.(karst.blocked);
 const spire=createSpire(context),wildwood=createWildwood({...detail,karst});
 const wildlife=createWildflight({...detail,karst}),bees=createBees(context);
 const walker=createWalker(world,villages,forest,signs,boundary,craft,lakes,karst,wallfoot);
 walker.waterways=craft.waterways;
 walker.bastion=bastion;
 walker.lakes=lakes;
 const fr=new T.Frustum(),flip=new T.Matrix4(),view=new T.Matrix4();
 function show(vp,q,h,mask,sight,eye){
  if(h>=0.){
   flip.makeScale(1,1,-1).setPosition(0,0,2*h);
   view.multiplyMatrices(vp,flip);
  }else view.copy(vp);
  fr.setFromProjectionMatrix(view);
  land.show(fr,q,h,eye);
  lakes.show(fr,q,h,eye);
  signs.show(eye);
  if(eye.y<2500&&Math.abs(eye.x)<2700)wood(fr,q===0||h>=0.,h>=0.,mask,sight);
  else wood(fr,true,true,null,null,true);
  forest.show(fr,q,h,eye);
  karst.show(fr,q,h,eye);
  sward.show(fr,q,h,eye);
  wallfoot.show(fr,q,h,eye);
  bastion.show(fr,q,h,eye);
  villages.show(fr,q,h,eye);
  lofts.show(fr,q,h,eye);
  stalls.show(fr,q,h,eye);
  folds.show(fr,q,h,eye,hours?.closed);
  portal.show(fr,q,h,eye);
  court.show(fr,q,h,eye);
  inlay.show(fr,q,h,eye);
  avenue.show(fr,q,h,eye);
  cityFold.show(fr,q,h,eye,hours?.closed);
  timber.show(fr,q,h,eye);
  buckets.show(fr,q,h,eye);
  spout.show(fr,q,h,eye);
  shutters.show(fr,q,h,eye);
  wagons.show(fr,q,h,eye);
  boundary.show(fr,q,h,eye);
  craft.show(fr,q,h,eye);
  flow.show(fr,q,h,eye);
  facadeLamps(U,group,eye,stalls.lights);
  spire.show(fr,q,h,eye);
  wildwood.show(fr,q,h,eye);
  wildlife.show(fr,q,h,eye);
  bees.show(fr,q,h,eye);
 }
 function light(...args){
  paging?.begin();
  if(hours){
   if(observed!==hours.version){
    observed=hours.version;
    if(stalls.sync(hours.closed)){
     facades.dirty();
     villages.trading(args[0],hours.closed);
    }
   }
   if(folds.prepare(args[1],hours.closed))facades.dirty();
  }
  craft.light(...args);facades.light(...args);spire.light?.(...args);
 }
 function dispose(){paging?.dispose();flow.dispose();wagons.dispose();inlay.dispose();cityFold.dispose();avenue.dispose();buckets.dispose();spout.dispose();timber.dispose();shutters.dispose();court.dispose();portal.dispose();folds.dispose();stalls.dispose();lofts.dispose();wake.dispose();sward.dispose();bees.dispose();wildlife.dispose();wildwood.dispose();spire.dispose();bastion.dispose();wallfoot.dispose();karst.dispose();lakes.dispose();craft.dispose();facades.dispose();villages.dispose()}
 return {group,walker,show,prepare:()=>{},light,trading,dispose,wake,horses:craft.horses,artisans:craft.artisans,avenueSun:avenue.caster,citySun:cityFold.caster};
 }catch(error){paging?.dispose();throw error}
}
