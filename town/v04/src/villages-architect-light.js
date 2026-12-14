// One comparison sampler serves walls, paving and the terrain underneath
// them. The wide tile follows the sun over the whole neighbourhood. The
// close tile snaps in light-space so that rotating the eye is free.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {centres} from './district-centres.js';

const width=64,height=54,panorama=292,vertical=213;
function target(w,h){
 const depth=new T.DepthTexture(w,h,T.UnsignedIntType);
 depth.minFilter=depth.magFilter=T.LinearFilter;
 depth.compareFunction=T.LessEqualCompare;
 const rt=new T.WebGLRenderTarget(w,h,{depthTexture:depth,format:T.RedFormat,type:T.UnsignedByteType,
   magFilter:T.NearestFilter,minFilter:T.NearestFilter,stencilBuffer:false,generateMipmaps:false});
 rt.scissorTest=true;
 return rt;
}
const camera=(w,h)=>new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,640);
export function villageLightMap(U,group){
 const cast=new T.Scene(),cam=camera(width,height),outlying=camera(panorama,vertical);
 const empty=new T.BufferGeometry(),depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 function caster(geometry=empty){
  const mesh=new T.Mesh(geometry,depth);
  mesh.matrixAutoUpdate=false;mesh.visible=geometry!==empty;cast.add(mesh);return mesh;
 }
 const source=caster(),loft=caster(),stalls=[],registered=new Set();
 let dirty=true;
 source.frustumCulled=false;
 // The frames, shutters and counterwork are static. The flame sprites
 // have their own separate material and never enter the occlusion pass.
 function stock(){
  for(const m of group.children){
   if(registered.has(m)||!(m.name.startsWith('Roadside / Market ')||m.name.startsWith('Roadside / Fold ')))continue;
   registered.add(m);
   // The rendering batches are thinned on screen at long range. Use
   // the complete frame for shadows even if the viewer is facing away.
   const g=new T.BufferGeometry();
   g.setAttribute('position',m.geometry.attributes.position);
   g.setIndex(m.geometry.index);g.boundingSphere=m.geometry.boundingSphere;
   // A close wagon and its long-range silhouette share the same storage.
   if(m.geometry.userData.solidStart)g.setDrawRange(m.geometry.userData.solidStart,Infinity);
   const obj=caster(g);
   obj.name=m.name.split(' ')[3];stalls.push({obj,m});
  }
 }
 const savedSun=new T.Vector3(),remoteSun=new T.Vector3(),chart=new T.Vector3();
 const side=new T.Vector3(),up=new T.Vector3(),focus=new T.Vector3(),last=new T.Vector3(Infinity,0,0);
 const matrix=new T.Matrix4(),wide=new T.Matrix4(),light=new T.Vector2(),layout=new T.Vector4(),anchor=new T.Vector2();
 U.facadeSun={value:null};U.facadeMatrix={value:matrix};U.facadeStep={value:light};
 U.facadeWide={value:wide};U.facadeLayout={value:layout};U.facadeAnchor={value:anchor};
 const locations=Object.entries(centres).map(([key,[x,y]])=>({name:'Roadside '+key,key,x,y}));
 locations.push({name:'Roadside medai',key:'medai',x:1031,y:1334});
 let texture=null,active=null,stamp=-1,n0=0,w1=0,n1=0,localSite=null,loftCount=0;
 function paint(renderer,camera,x,y,w,h,centre,sun,projection){
  camera.position.copy(centre).addScaledVector(sun,320);
  camera.up.set(0,0,1);
  camera.lookAt(centre);camera.updateMatrixWorld();
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  texture.viewport.set(x,y,w,h);
  texture.scissor.copy(texture.viewport);
  renderer.setRenderTarget(texture);renderer.clear();renderer.render(cast,camera);
 }
 function lightMap(renderer,eye,q,t,handheld){
  let closest=254,site=null;
  for(const row of locations){
   const dist=Math.hypot(eye.x-row.x,eye.y-row.y,Math.max(0,eye.z-128));
   if(dist<closest){closest=dist;site=row}
  }
  const mesh=site&&group.children.find(obj=>obj.name===site.name);
  const valid=mesh?.geometry?.attributes?.visibility;
  light.y=0;
  if(!valid){
   if(active){
    source.geometry=loft.geometry=empty;active=localSite=null;
    source.visible=loft.visible=false;
   }
   if(!texture||(!site&&texture.width!==4)){
    texture?.dispose();texture=target(4,4);stamp=-1;
    U.facadeSun.value=texture.depthTexture;
    const prev=renderer.getRenderTarget();
    renderer.setRenderTarget(texture);renderer.clear();renderer.setRenderTarget(prev);
   }
   return;
  }
  const wanted=handheld?[896,1152,1536,1792][q]:[1056,1536,2368,3072][q];
  const size=Math.min(Math.floor(renderer.capabilities.maxTextureSize*.722),wanted||1152);
  if(stamp!==size){
   n0=Math.round(size*height/width);
   w1=Math.round(size*.69);
   n1=Math.round(w1*vertical/panorama);
   texture?.dispose();texture=target(size,n0+n1);
   U.facadeSun.value=texture.depthTexture;stamp=size;active=null;
   layout.set(n0/(n0+n1),w1/size,panorama/w1,q>0?1:0);
  }
  const name='Roadside / Loft '+site.key;
  const extra=group.children.find(m=>m.name===name)?.geometry??empty;
  const changed=dirty||active!==mesh.geometry||site!==localSite||loft.geometry!==extra||loftCount!==extra.drawRange.count;
  const redraw=changed||remoteSun.distanceToSquared(U.sun.value)>.000012;
  const moved=changed||savedSun.distanceToSquared(U.sun.value)>.0000024;
  if(moved)savedSun.copy(U.sun.value);
  const sun=savedSun;
  side.set(-sun.y,sun.x,0).normalize();up.crossVectors(sun,side).normalize();
  const pitch=width/size,step=pitch*Math.max(64,Math.round(10/pitch));
  const sx=side.dot(eye),sz=up.dot(eye)+5.6;
  const x=Math.round(sx/step)*step,z=Math.round(sz/step)*step;
  const y=Math.round(sun.dot(eye)/128.)*128.;
  light.set(pitch,Math.min(1.,Math.max(0.,(245-closest)*.03125)));
  anchor.set((sx-x)/width+.5,(sz-z)/height+.5);
  const refresh=moved||x!==last.x||y!==last.y||z!==last.z;
  if(!redraw&&!refresh)return;
  if(changed){
   source.visible=true;active=source.geometry=mesh.geometry;
   loft.geometry=extra;loft.visible=extra!==empty;loftCount=extra.drawRange.count;
   if(dirty)stock();
   dirty=false;
   for(const {obj,m} of stalls){
    const count=m.geometry.userData.stockCount;
    obj.visible=obj.name===site.key&&m.userData.folded!==false&&count!==0;
    if(count!==undefined)obj.geometry.setDrawRange(0,count);
   }
   localSite=site;
  }
  const previous=renderer.getRenderTarget();
  if(redraw){
   remoteSun.copy(U.sun.value);
   chart.set(site.x,site.y,site.key==='tower'?55:21);
   paint(renderer,outlying,0,n0,w1,n1,chart,remoteSun,wide);
  }
  if(refresh){
   last.set(x,y,z);
   focus.copy(side).multiplyScalar(x).addScaledVector(up,z).addScaledVector(sun,y);
   paint(renderer,cam,0,0,size,n0,focus,sun,matrix);
  }
  renderer.setRenderTarget(previous);
 }
 function dispose(){
  source.geometry=loft.geometry=empty;active=null;texture?.dispose();texture=null;
  for(const {obj} of stalls)obj.geometry.dispose();
  registered.clear();stalls.length=0;
  empty.dispose();depth.dispose();cast.clear();
 }
 return {light:lightMap,dirty(){dirty=true},dispose};
}

