import * as T from '../../../work/node_modules/three/build/three.module.js';

// Reuse the actual stone mesh. Bake one local sun projection per light
// direction and altitude range, completely outside the walking shadow maps.
const width=332,height=962;
function buffer(w,h){
 const d=new T.DepthTexture(w,h,T.UnsignedIntType);
 d.minFilter=d.magFilter=T.LinearFilter;
 d.compareFunction=T.LessEqualCompare;
 return new T.WebGLRenderTarget(w,h,{depthTexture:d,format:T.RedFormat,type:T.UnsignedByteType,
  magFilter:T.NearestFilter,minFilter:T.NearestFilter,stencilBuffer:false,generateMipmaps:false});
}
export function stoneShadow(U,levels,offset){
 const scene=new T.Scene();
 const camera=new T.OrthographicCamera(-width*.5,width*.5,height*.5,-height*.5,.1,1832);
 const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 const project=new T.Matrix4(),step=new T.Vector2(),origin=new T.Vector3(),light0=new T.Vector3();
 const casters=levels.map(({mesh})=>{
  const source=new T.Mesh(mesh.geometry,depth);
  scene.add(source);
  return {source,count:0};
 });
 U.spireOccluder={value:null};
 U.spireMatrix={value:project};
 U.spirePitch={value:step};
 let atlas=null,centre=-1;
 function light(renderer,eye,q,t,handheld){
  const range=Math.hypot(eye.x-offset.x,eye.y-offset.y);
  const active=q>0&&range<1240&&(U.twilight?.value??0)<.993;
  const requested=handheld?[0,428,595,742][q]:[0,583,868,1158][q];
  const nx=active?Math.min(requested,Math.floor(renderer.capabilities.maxTextureSize*width/height)):4;
  const sun=U.sun.value;
  const level=Math.max(452,Math.floor((eye.z+121)/224)*224);
  const build=!atlas||nx!==atlas.width;
  if(build){
   atlas?.dispose();
   atlas=buffer(nx,active?Math.round(nx*height/width):4);
   U.spireOccluder.value=atlas.depthTexture;
  }
  step.set(width/nx,active?Math.min(1,(1240-range)/240):0);
  if(!build&&(!active||level===centre&&light0.distanceToSquared(sun)<.000003))return;
  const previous=renderer.getRenderTarget();
  renderer.setRenderTarget(atlas);renderer.clear();
  if(active){
   centre=level;light0.copy(sun);
   origin.set(0,0,centre);
   if(Math.abs(sun.z)>.996)camera.up.set(0,1,0);else camera.up.set(0,0,1);
   camera.position.copy(origin).addScaledVector(sun,913);
   camera.lookAt(origin);camera.updateMatrixWorld();
   project.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   for(const batch of casters){
    const g=batch.source.geometry,box=g.boundingBox;
    batch.source.visible=box.min.z<centre+751&&box.max.z>centre-649;
    batch.count=g.drawRange.count;
    g.setDrawRange(0,g.userData.steps[q<2?1:2]);
   }
   try{renderer.render(scene,camera)}
   finally{for(const {source,count} of casters)source.geometry.setDrawRange(0,count)}
  }
  renderer.setRenderTarget(previous);
 }
 function dispose(){scene.clear();depth.dispose();atlas?.dispose()}
 return {light,dispose};
}
export const occlusion=`
uniform highp sampler2DShadow spireOccluder;
uniform mat4 spireMatrix;
uniform vec2 spirePitch;
float penumbra(vec3 p,vec3 n,float fallback){
 if(spirePitch.y<=.0)return fallback;
 float grazing=1.-sat(dot(n,sun));
 vec3 bias=spirePitch.x*(n*(.48+1.43*grazing)+sun*(.34+.19*grazing));
 vec3 q=(spireMatrix*vec4(p+bias,1.)).xyz*.5+.5;
 float blend=(1.-smoothstep(.384,.485,max(abs(q.x-.5),abs(q.y-.5))))*spirePitch.y;
 if(blend<.001||q.z<=.0||q.z>=1.)return fallback;
 vec2 step0=1./vec2(textureSize(spireOccluder,0));
 float shade=texture(spireOccluder,q);
 if(tier>1.5){
  vec2 a=step0*vec2(.767,.448),b=step0*vec2(-.448,.767);
  shade=.28*shade+.18*(texture(spireOccluder,q+vec3(a,0.))+texture(spireOccluder,q-vec3(a,0.))+
   texture(spireOccluder,q+vec3(b,0.))+texture(spireOccluder,q-vec3(b,0.)));
 }
 return mix(fallback,shade,blend);
}
`;

