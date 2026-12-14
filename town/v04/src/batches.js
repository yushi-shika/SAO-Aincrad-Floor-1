import * as T from '../../../work/node_modules/three/build/three.module.js';
import {read,unpack,nextPaint} from './plates.js';
import {tailored} from './parcel-mesh.js';
import {dressHats} from './resident-headwear.js';
import {rewrap} from './resident-cowl.js';
import {cast} from './ensemble.js';
import {distantElements} from './rooftops-distance.js';
import {createRoofs,roofReach,profileOfRoof} from './rooftops.js';

const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const q=new T.Quaternion(),tmp=point(),fr=new T.Frustum(),vp=new T.Matrix4(),mirror=new T.Matrix4();
const lightsOut=new Set(['T09','T10','T12','R12','BG13','C05','P01','P03','P04','P05','R00','R15','V05','V08']);
const nearWater=new Set(['P01','P03','P04','P05','R00','R06','R15','T09','T10','C05','G05','V05','V08']);
const animated=new Set(['C01','C02','C06','T13','T14','F32']);
const extra=new Set(['A05','A09','G02','G03','G04','G05','G06','R12','S03','S05','S06','S09','S11','S12','V04','V08']);
const foundation=new Set(['A01','A02','A04','A11','H01','H02','R01','R02','R03','R04','R05','R06','R07','R08','R10','R16','R17','R18','P03','R15']);
// A return view over the fields needs a continuous wall, the gate and two
// silhouettes above it. The extra range below is for main views only.
const horizon=new Map([['R07',1090],['W01',1090],['R08',1090],['R16',680],
 ['T01',860],['T02',860],['T03',630],['T04',860],['T05',860],
 ['BG01',950],['BG06',950],['O01',464],['O02',464],['K23',420],['K24',420],
 ['F30',835],['F31',835],['F32',835],['F33',775],['F34',775],['F35',775],['F36',775],['F37',775],['F38',775]]);
const overheadProps=new Set(['F01','F06','V02','T11','P03','R15']);
const flatwork=new Set(['R06','R15','P01','P03','P04','P05']);
const water=new Set(['jet','drop']);
function wind(k){
 if(k==='A03')return 1;
 if(k==='S01')return 2;
 if(k==='S11')return 3;
 if(k==='G03'||k==='G04'||k==='G06'||k==='G07')return 4;
 if(k==='V06'||k==='BG04')return 5;
 if(k==='V04'||k[0]==='G')return 6;
 if(k==='V05')return 7;
 return 0;
}
function program(k,label){
 if(label==='canopy')return 'CANOPY';
 if(k==='C01')return 'PERSON';
 if(k==='C02')return 'DOVE';
 if(k==='C06'||k==='T12'||k==='T13'||k==='T14')return 'KINETIC';
 if(k==='T09')return 'POOL';
 if(label==='jet')return 'JET';
 if(label==='drop')return 'DROP';
 if(wind(k)!==0)return 'BREEZE';
 if(label==='pane')return 'PANE';
 if(k==='P01'||k==='P03'||k==='R15'||k==='R06'||k==='R00'||k==='P04'||k==='P05')return 'PAVING';
 return 'HARD';
}
function sync(sphere,c,a){
 const center=sphere.center;
 center.set(c.x*a[8],c.y*a[9],c.z*a[10]).applyQuaternion(q.fromArray(a,4));
 center.x+=a[0];center.y+=a[1];center.z+=a[2];
}
function place(obj,c,r,limit,k){
 const a=obj.pose,scale=k==='C06'?1:Math.max(a[8],a[9],a[10]);
 const rad=scale*r+(k==='C01'?.24:k==='C02'?.08:k==='A03'?.29:k==='V06'||k==='BG04'?.18:.017);
 const sphere=new T.Sphere(point(),rad);sync(sphere,c,a);
 const range=horizon.get(k)??(k==="G01"||k==="V07"?limit:Math.min(limit,obj.props.limit||550));
 return {obj,sphere,range,scale,range2:(range+rad+4)**2};
}
// The broad sphere includes empty space on both sides of each long
// wall. Retain it for distance and LOD. For static masonry, reject a
// draw only when every corner lies outside the same frustum plane.
function boxAxes(item,half){
 const a=item.obj.pose,axes=new Float32Array(9);
 q.fromArray(a,4);
 for(let j=0;j<3;j++){
  tmp.set(0,0,0).setComponent(j,half.getComponent(j)*a[j+8]);
  tmp.applyQuaternion(q).toArray(axes,j*3);
 }
 return axes;
}
function meetsView(sphere,h){
 if(!h)return fr.intersectsSphere(sphere);
 const r=sphere.radius,center=sphere.center;
 for(let i=0;i<6;i++){
  const plane=fr.planes[i],d=plane.distanceToPoint(center);
  if(d < -r)return false;
  if(d>=-.022)continue;
  const {x,y,z}=plane.normal;
  if(d+.022+Math.abs(h[0]*x+h[1]*y+h[2]*z)
      +Math.abs(h[3]*x+h[4]*y+h[5]*z)
      +Math.abs(h[6]*x+h[7]*y+h[8]*z)<0)return false;
 }
 return true;
}
function leafBlock(items){
 // Hundreds of leaves in one bed share the same wide rejection test.
 const cells=new Map();
 for(const a of items){
  const p=a.sphere.center,id=(Math.floor(p.x/8)+29)*97+Math.floor(p.y/8)+29;
  let cell=cells.get(id);
  if(!cell){
   cell={list:[],sphere:new T.Sphere(),far:0};cells.set(id,cell);
  }
  cell.list.push(a);cell.sphere.union(a.sphere);cell.far=Math.max(cell.far,a.range);
 }
 return Array.from(cells.values());
}
function batchInfo(d,models,compact){
 const clusters=[],table=[],banks=[[],[],[]];
 for(const obj of d.objects){
  const k=obj.k,rows=models.groups.get(obj.i);
  for(const g of obj.groups){
   const tag=g.passName,windType=wind(k),flags=program(k,tag);
   const a=point(...g.bounds[0]),b=point(...g.bounds[1]),ctr=point().addVectors(a,b).multiplyScalar(.5),r=a.distanceTo(b)*.5;
   const tiers=g.levels;
   const fly=roofReach(k),extraRemote=!compact&&!horizon.has(k)&&(fly>0||overheadProps.has(k));
   const remote=compact||horizon.has(k)||fly||extraRemote?g.remote:null;
   const limit=foundation.has(k)||k.startsWith('BG')?440:tiers[tiers.length-1].d;
   const isSmall=k[0]==='G'||k==='V05',stride=k==='C01'?20:16;
   const fixed=(flags==='HARD'||flags==='PAVING'||flags==='PANE')&&r>=.54;
   const half=point().subVectors(b,a).multiplyScalar(.5);
   const instances=rows.map((p,i)=>{
    const item=place(p,ctr,r,limit,k);
    item.axes=fixed&&!p.moving?boxAxes(item,half):null;
    item.sight=obj.sight==null?-1:obj.sight+i;
    return item;
   });
   const mobile=instances[0].obj.moving;
   const petal=k==='G06'||k==='G07'||k==='G08';
   const sealed=flags==='BREEZE'?petal:
    k!=='R19'&&instances.every(i=>!i.obj.props.counter);
   const cl={tiers,remote,fly,extraRemote,outline:g.outline,k,tag,ctr,r,flags,instances,mobile,stride,sealed,desktopHorizon:!compact&&horizon.has(k),small:isSmall,lit:!lightsOut.has(k)&&tag!=='pane',
    dynamic:animated.has(k),mirror:!nearWater.has(k)&&tag!=='pane',trim:extra.has(k),glass:tag==='pane',
    cells:isSmall&&instances.length>50?leafBlock(instances):null};
   const available=remote?[...tiers,remote]:tiers;
   for(const l of g.outline?[...available,g.outline]:available){
    l.row=table.length/12;
    table.push(...l.base.slice(0,3),windType,...l.span.slice(0,3),0,...l.base.slice(3),...l.span.slice(3));
    banks[l.bank].push([cl,l]);
   }
   clusters.push(cl);
  }
 }
 const shapeTable=new T.DataTexture(new Float32Array(table),3,table.length/12,T.RGBAFormat,T.FloatType);
 shapeTable.needsUpdate=true;return {clusters,banks,shapeTable};
}
function attach(scene,cl,level,data,material,compact){
 const geom=tailored(level)||unpack(data,level,cl.tag);
 if(cl.k==='C01'){
  const words=geom.getAttribute('pointKey').data.array,faces=geom.index;
  dressHats(words,level);
  const count=rewrap(words,faces.array,level);
  if(count<faces.count){faces.array=faces.array.subarray(0,count);faces.count=count}
 }
 if(cl.k==='R02'&&cl.program.aerial)cl.program.aerial.uniforms.profile.value=profileOfRoof(geom,level);
 {
  // Overhead queries take a packed copy of solid faces at startup,
  // before draw. No other walk query needs the uploaded arrays.
  const discard=function(){this.array=null};
  geom.index.onUpload(discard);
  geom.getAttribute('pointKey').data.onUpload(discard);
 }
 const pl=new T.InstancedInterleavedBuffer(new Float32Array(cl.instances.length*cl.stride),cl.stride).setUsage(T.DynamicDrawUsage);
 for(let j=0;j<cl.stride;j+=4){
  const name=['locTime','turn','scalePhase','tintKey','motion'][j/4];
  geom.setAttribute(name,new T.InterleavedBufferAttribute(pl,4,j));
 }
 const mesh=new T.Mesh(geom,material);
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;
 if(water.has(cl.tag)||cl.k==="T09")mesh.layers.set(1);
 mesh.name=cl.k+' / '+level.row;
 geom.boundingSphere=new T.Sphere(point(),200);
 distantElements(cl,level,geom,compact);
 // Near-opaque buildings first. Cover distant objects with the actual
 // wall depth before using the more expensive leaf or wet stone material.
 mesh.renderOrder=cl.glass?8:cl.flags==='HARD'?0:cl.flags==='BREEZE'||cl.flags==='CANOPY'?4:cl.flags==='PAVING'?2:water.has(cl.tag)||cl.k==='T09'?6:1;
 scene.add(mesh);
 level.mesh=mesh;level.pl=pl;level.g=geom;level.count=0;
 // Only rigid placements are stable by reference. Body, bird, clock
 // and carried object transforms are written in place every frame.
 level.onscreen=cl.mobile?null:[];level.changed=false;level.sent=0;
}
function push(level,pose,code){
 if(code>0)level.faded=true;
 const i=level.count++,pl=level.pl,a=pl.array,offset=i*pl.stride;
 const key=Math.fround(level.row+code),last=level.onscreen;
 if(last){
  if(i<level.sent&&last[i]===pose&&a[offset+15]===key)return;
  last[i]=pose;
 }
 level.changed=true;
 a.set(pose,offset);
 a[offset+15]=key;
}
function submit(L,pass,shaders,stats,simple,solid,sky,small){
 const count=L.count;
 const host=L.mesh;
 host.visible=count>0;
 if(!count)return;
 host.material=sky&&shaders.aerial?shaders.aerial:pass?shaders.depth:simple&&(solid&&!L.faded&&shaders.sealed||shaders.street)||shaders.color;
 L.faded=false;
 host.geometry=small&&L.airGeometry?L.airGeometry:L.g;
 host.geometry.instanceCount=L.g.instanceCount=count;
 // The prefix is valid across shortened draw lists. A shift in ordering
 // or in a distance fade dirties the list, even for static objects.
 if(L.changed){
  L.pl.clearUpdateRanges();L.pl.addUpdateRange(0,L.pl.stride*count);L.pl.needsUpdate=true;
  L.sent=count;L.changed=false;
 }
 L.count=0;
 stats.instances+=count;stats.calls++;stats.faces+=host.geometry.index.count/3*count;
}
function choose(cl,quality,cam,mode,layers,budget,occluded,sky){
 const main=mode==='view',far=mode==='far',shadow=far||mode==='near'||mode==='dyn',reflection=mode==='mirror';
 const {tiers,k,trim}=cl;
 // Far shadow casters are immutable within a loading tier. The local
 // shadow maps have their own fixed radius and change at a slower cadence.
 const last=tiers.length-1;
 const nearFactor=(reflection?1.87:main?1:1.36)*([1.86,1.26,.926, .746][quality]||1);
 const high=main&&quality>=2;
 const cross=main&&quality>=1&&last>0;
 const level=Math.min(layers,quality);
 const first=level===0?cl.base:level===1?cl.mid:0;
 // Only spend the new, finest mobile tier within reach. Increasing the
 // distance multiplier for every tier would also thin distant flower
 // heads, fruit and whole paving stones. Keep those thresholds fixed.
 const handLimit=quality===0&&first<last?
  k==='S05'?1.02:k==='P03'?3.41:k==='G06'?1.33:k==='G02'?1.71:
  k==='G01'?2.69:k==='G03'?1.76:k==='G08'?1.95:Infinity:Infinity;
 const farUnit=quality>1?34:61;
 // On a compact phone the moving shadow atlas covers 119 metres in
 // 576 pixels. A caster close to the eye still has a footprint of only
 // a few texels. Keep the same pose while dropping sub-texel tailoring.
 const outline=mode==='dyn'&&quality===0&&(k==='C01'||k==='C02');
 const cap=far?farUnit:outline?72:shadow?4.17:reflection?4.1:0;
 const factor=reflection&&trim?.59:quality===0&&trim?.73:1;
 // A distant walker can see the city from the northern ridges and across
 // the sill at the lake. Those views need the same unbroken foundations
 // as flight. Keep shadow and reflection passes inside their own coverage.
 const elevated=main&&cl.fly>0;
 const remote=cl.extraRemote&&!sky?null:cl.remote;
 // The tower dominates the square. Its silhouette, hour markers and
 // open balcony should not switch meshes just because a swipe started.
 const tower=k==='T01'||k==='T02'||k==='T04';
 const seam=sky&&remote?Math.min(166,Math.max(84,remote.after*(quality>1?1.71:1.35))):remote?Math.max(cl.desktopHorizon&&main?154:0,remote.after*(reflection?.77:far?0:shadow?1.19:
  !tower&&budget>=2?.81:!tower&&budget?1.13:quality>1?2.12:1.79)):Infinity;
 return function collect(item){
  if(item.obj.away||item.obj.parent?.away)return;
  const bit=item.sight;
  if(occluded&&bit>=0&&(occluded[bit>>3]&(1<<(bit&7))))return;
  const {obj,sphere,range}=item;
  const center=sphere.center;
  if(cl.mobile)sync(sphere,cl.ctr,obj.pose);
  const r2=center.distanceToSquared(cam);
  if(!far&&!elevated&&r2>item.range2)return;
  if(!meetsView(sphere,item.axes))return;
  const d=far?0:Math.max(0,Math.sqrt(r2)-sphere.radius*.88);
  const end=elevated?cl.fly:range*factor;
  if(d>end)return;
  if(cl.outline?.pl&&d>=cl.outline.after){
   push(cl.outline,obj.pose,0);return;
  }
  if(remote?.pl&&d>=seam){
   push(remote,obj.pose,0);return;
  }
  let v=Math.max(cap,d*nearFactor);
  if(k[0]==='G')v/=Math.max(.64,Math.min(1.55,item.scale));
  let t=v>handLimit*nearFactor?first+1:first;
  while(t<last&&v>tiers[t].d)t++;
  const a=tiers[t];
  if(!a.pl)return;
  if(cl.tag==='canopy'){
   // One draw for a whole crown. An opening between two twigs stays
   // pinned to those twigs, even during a change of mesh resolution.
   const q=main&&t<last?Math.max(0,Math.min(1,(v/a.d-.48)/.52)):0;
   push(a,obj.pose,.999*q*q*(3-2*q));return;
  }
  if(cross){
   let i=t;
   if(i>first&&v<tiers[i-1].d*1.086)i--;
   if(i<last){
    const q=(v/tiers[i].d-.914)/.172;
    if(q>.005&&q<.995&&tiers[i].pl&&tiers[i+1].pl){
     const fade=q*q*(3-2*q);
     push(tiers[i],obj.pose,.01+.48*fade);
     push(tiers[i+1],obj.pose,.51+.48*fade);return;
    }
   }
  }
  const f=main&&end<110&&d>end*.89?Math.min(.999,(d/end-.89)/.11):0.;
  push(a,obj.pose,f>.004?.01+.48*f:0.);
 };
}
// The last bytes of the core stream hold the conservative visibility
// masks. Copy just those bytes so the decompressed mesh data can go away.
function sightlines(buffer,table){
 const {base,left,bottom,width,height,size,tiles,bytes}=table;
 const count=width*height;
 const extra=2*(count+tiles)+tiles*bytes;
 if(extra+base!==buffer.byteLength)return null;
 const data=buffer.slice(base),grid=new Uint16Array(data,0,count);
 const heightMm=new Uint16Array(data,2*count,tiles);
 const rows=new Uint8Array(data,2*(count+tiles));
 for(let i=bytes;i<rows.length;i++)rows[i]^=rows[i-bytes];
 let last=-1,mask=null;
 return p=>{
  const i=Math.floor(p.x/size)-left,j=Math.floor(p.y/size)-bottom;
  if(i<0||j<0||i>=width||j>=height)return null;
  const k=grid[j*width+i]-1;
  if(k<0||Math.abs(heightMm[k]-p.z*1000)>1034)return null;
  if(last!==k){mask=rows.subarray(k*bytes,(k+1)*bytes);last=k}
  return mask;
 };
}
export function buildBatches(data,rig,scene,materials,compact=false,sun=null){
 const models=cast(data.objects,rig,sun);
 const {clusters,banks,shapeTable}=batchInfo(data,models,compact);
 let loaded=-1,obscured=null,air;
 const ready=[];
 const counter=new T.DataTexture(new Uint8Array(1),1,1,T.RedFormat);
 counter.minFilter=counter.magFilter=T.LinearFilter;
 counter.needsUpdate=true;
 function shelves(buf){
  if(!data.counter)return;
  const width=512,height=320*12;
  const plane=new Uint8Array(buf.slice(data.counter,data.counter+width*height));
  if(plane.length!==width*height)throw Error('Counter lighting');
  counter.image={data:plane,width,height};counter.needsUpdate=true;
  counter.onUpdate=()=>{counter.image.data=null;counter.onUpdate=null};
 }
 for(const c of clusters){
  c.base=c.tiers.findIndex(v=>v.bank===0);
  c.mid=c.tiers.findIndex(v=>v.bank<=1);
  c.program=materials(c.flags);
 }
 const roofs=createRoofs(scene,clusters);
 function release(i){
  // A bank owns its geometry and instance buffers. Its materials and the
  // placement table belong to the other levels as well.
  for(const [,l] of banks[i]){
   if(!l.mesh)continue;
   scene.remove(l.mesh);l.g.dispose();
   l.mesh=l.g=l.pl=l.onscreen=l.airGeometry=null;l.count=0;
  }
  ready[i]=null;loaded=Math.min(loaded,i-1);
 }
 function trim(level){
  for(let i=loaded;i>level&&i>0;i--)release(i);
 }
 async function stream(i,progress,signal){
  if(ready[i])return ready[i];
  const job=async()=>{
   const buf=await read(data.bundles[i],signal);
   if(i===0){
    if(data.sight)obscured=sightlines(buf,data.sight);
    shelves(buf);
   }
   let j=0,t=performance.now();
   for(const [c,l] of banks[i]){
    if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
    attach(scene,c,l,buf,c.program.color,compact);
    j++;
    if(performance.now()-t>16){
     if(progress)progress(j/banks[i].length);
     await nextPaint();t=performance.now();
    }
   }
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
   loaded=Math.max(loaded,i);
   if(progress)progress(1.);
  };
  return ready[i]=job().catch(e=>{release(i);throw e});
 }
 function cull(camera,eye,quality,mode='view',surface=0,budget=0){
  const shadow=mode==='near'||mode==='far'||mode==='dyn',far=mode==='far';
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(mode==='mirror'){
   mirror.makeScale(1,1,-1);mirror.elements[14]=surface*2.;vp.multiply(mirror);
  }
  fr.setFromProjectionMatrix(vp);
  const stats={calls:0,instances:0,faces:0};
  // Once outside the ward, choose the skyline by sight distance. Toggling
  // flight or changing altitude by a few metres must not reintroduce a
  // second, shorter horizon. The film view inside the gate stays intact.
  const radial=Math.hypot(eye.x,eye.y);
  const sky=mode==='view'&&(eye.y>382||radial>579||
    (air!==false&&eye.z>(air===true?17.8:21)));
  roofs.show(fr,eye,sky,quality);
  const lift=sky?Math.max(eye.z,radial-398):0;
  const small=lift>(quality===0?308:411);
  const mask=mode==='view'&&obscured?obscured(eye):null;
  for(const cl of clusters){
   let skip=shadow&&(!cl.lit||(cl.dynamic!==(mode==='dyn')))||mode==='mirror'&&!cl.mirror;
   if((far||mode==='mirror')&&cl.trim&&(cl.small||quality<2))skip=true;
   if(sky&&eye.z>=142&&flatwork.has(cl.k))skip=true;
   if((lift>177&&cl.k==='V03')||(lift>582&&cl.k==='T03'))skip=true;
   if(quality===0&&(cl.k==='C05'||cl.tag==='drop'))skip=true;
   if(!skip){
    const visit=choose(cl,quality,eye,mode,loaded,budget,mask,sky);
    if(cl.cells){
     for(const cell of cl.cells){
      if(!far&&eye.distanceToSquared(cell.sphere.center)>(cell.far+cell.sphere.radius+1)**2)continue;
      if(!fr.intersectsSphere(cell.sphere))continue;
      for(const inst of cell.list)visit(inst);
     }
    }else for(const inst of cl.instances)visit(inst);
   }
   const simple=quality===0&&mode==='view';
   const high=sky&&(cl.flags!=='PAVING'||cl.k==='R00'||eye.z>96);
   for(const L of cl.tiers)if(L.mesh)submit(L,shadow,cl.program,stats,simple,cl.sealed,high,small);
   if(cl.remote?.mesh)submit(cl.remote,shadow,cl.program,stats,simple,cl.sealed,high,small);
   if(cl.outline?.mesh)submit(cl.outline,shadow,cl.program,stats,simple,cl.sealed,high,small);
  }
  return stats;
 }
 return {stream,trim,models,shapeTable,counter,clusters,cull,flight(value){air=value},atticHeight:roofs.height,
  visibility:eye=>obscured?.(eye),get bank(){return loaded}};
}
