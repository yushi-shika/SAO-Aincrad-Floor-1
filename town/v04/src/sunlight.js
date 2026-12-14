import * as T from '../../../work/node_modules/three/build/three.module.js';
const V=(...p)=>new T.Vector3(...p),up=V(0,0,1);
function target(x,y){
 const depth=new T.DepthTexture(x,y,T.UnsignedIntType);
 depth.minFilter=depth.magFilter=T.LinearFilter;
 depth.compareFunction=T.LessEqualCompare;
 return new T.WebGLRenderTarget(x,y,{depthTexture:depth,format:T.RedFormat,type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
}
// Orthographic bases are snapped in *light space*. A camera translation
// leaves the sampling grid on the same stones instead of sliding it along.
function cascade(renderer,scene,env,batches,name,id,w,h,res,mode,snap){
 const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.5,701);
 // Drapery closes outside the field of view. Its shadow is static until
 // the shop state changes and belongs only in the two masonry cascades.
 // Layer 1 is the water pass and can also be visible to the main camera.
 if(mode!=='dyn')camera.layers.enable(2);
 const dir=env.sun.value.clone(),r=V().crossVectors(up,dir).normalize(),u=V().crossVectors(dir,r).normalize();
 camera.up.copy(up);
 const active=V(NaN,NaN,0),desired=V();
 const vpVal=env[name+'Light'],texVal=env[name+'Depth'];
 let rt=null,bank=-1,quality=-1,lastTime=-1,attendance=-1;
 function update(focus,q,t){
  // Keep the snapped lattice and its projection in the same solar frame.
  // Small per-frame changes accumulate against the last rendered direction.
  if(dir.distanceToSquared(env.sun.value)> (mode==='dyn'?.00000001:mode==='far'?.000005:.00000076)){
   dir.copy(env.sun.value);
   r.crossVectors(up,dir).normalize();u.crossVectors(dir,r).normalize();
   bank=-1;
  }
  const max=Math.min(renderer.capabilities.maxTextureSize,renderer.capabilities.maxCubemapSize);
  const size=Math.min(max,res[q]),ySize=Math.min(max,Math.round(size*h/w));
  const dx=w/Math.max(1,size),dy=h/Math.max(1,ySize);
  if(!rt||quality!==q){
   rt?.dispose();rt=target(Math.max(4,size),Math.max(4,ySize));
   bank=-1;texVal.value=rt.depthTexture;quality=q;
  }
  env.texelMetres.value.setComponent(id,dx);
  env.cascade.value.setComponent(id,size?1.:0.);
  // An inactive sampler2DShadow still needs a complete comparison texture.
  // The city cascade is always rendered before the optional street cascade.
  if(!size){texVal.value=env.cityDepth.value;return null;}
  let x=0,y=9;
  if(mode==='far'){
   // Keep the original texel lattice underfoot. Beyond the centre
   // district slide only by whole shadow-map texels at zone changes.
   // Keep the receiving streets in the far cascade when the visitor
   // rises into the air. Do not alter the camera or the local maps.
   const east=r.dot(focus),height=u.dot(focus)-u.z*Math.max(0,focus.z-20);
   const nx=Math.round(.53*size)*dx,ny=Math.round(.6*ySize)*dy;
   if(Math.abs(east)>.32*w)x=Math.round(east/nx)*nx;
   if(Math.abs(height-9)>.34*h)y=9+Math.round((height-9)/ny)*ny;
  }
  if(snap){
   let a=snap*dx,b=snap*dy;
   x=Math.round(r.dot(focus)/a)*a;
   y=Math.round((u.dot(focus)+3.6)/b)*b;
  }
  const band=mode==='dyn'?Math.round(dir.dot(focus)/256)*256:0;
  const version=mode==='dyn'?batches.models?.hours?.version??0:0;
  if(x===active.x&&y===active.y&&band===active.z&&bank===batches.bank&&(mode!=='dyn'||t===lastTime&&attendance===version))return null;
  attendance=version;lastTime=t;active.set(x,y,0);bank=batches.bank;
  active.z=band;
  desired.copy(r).multiplyScalar(x).addScaledVector(u,y).addScaledVector(dir,band);
  camera.position.copy(desired).addScaledVector(dir,350.);
  camera.lookAt(desired);camera.updateMatrixWorld();
  vpVal.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  let stats=batches.cull(camera,mode==="far"?desired:focus,q,mode);
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
  return stats;
 }
 return {update,reset(){bank=-1},dispose(){rt?.dispose()}};
}
export function sunlight(renderer,scene,U,batches,mobile=false){
 const maps=[
  cascade(renderer,scene,U,batches,'city',0,354.,184.,mobile?[1152,1664,2432,3072]:[1536,3072,5120,8192],'far',0),
  cascade(renderer,scene,U,batches,'street',1,54.,39.,mobile?[0,1280,1792,2304]:[0,1536,3072,4096],'near',256),
  cascade(renderer,scene,U,batches,'people',2,119.,83.,mobile?[576,800,1152,1536]:[768,1536,2560,3584],'dyn',128)
 ];
 return {
  update(eye,q,t){return maps.map(c=>c.update(eye,q,t))},
  reset(){for(const c of maps)c.reset()},
  dispose(){for(const c of maps)c.dispose()}
 };
}
// Tileable value-noise octaves. Generated once so fragments can sample the
// same continuous field at world scale on wood, plaster and paving.
export function climate(){
 const size=64,V=size**3,field=new Float32Array(V);
 let key=19592017;
 function sample(){key=(Math.imul(1664525,key)+1013904223)>>>0;return (key>>>7)/33554432-.5}
 for(const [n,gain] of [[8,.44],[16,.262],[32,.155],[64,.088]]){
  const b=new Float32Array(n*n*n);
  for(let i=0;i<b.length;i++)b[i]=sample();
  const low=new Uint16Array(size),next=new Uint16Array(size),f=new Float32Array(size);
  for(let x=0;x<size;x++){
   const v=x*n/size,a=Math.floor(v),u=v-a;
   low[x]=a;next[x]=(a+1)%n;f[x]=u*u*(3.-2.*u);
  }
  let k=0;
  for(let z=0;z<size;z++)for(let y=0;y<size;y++){
   let o=low[z]*n*n,p=next[z]*n*n,a=low[y]*n,d=next[y]*n;
   const r=f[y],t=f[z],i00=o+a,i10=o+d,i01=p+a,i11=p+d;
   for(let x=0;x<size;x++){
    const l=low[x],h=next[x],s=f[x];
    const u0=b[i00+l]*(1.-s)+b[i00+h]*s,u1=b[i10+l]*(1.-s)+b[i10+h]*s;
    const u2=b[i01+l]*(1.-s)+b[i01+h]*s,u3=b[i11+l]*(1.-s)+b[i11+h]*s;
    field[k++]+=gain*((u0*(1-r)+u1*r)*(1-t)+(u2*(1-r)+u3*r)*t);
   }
  }
 }
 const pixels=new Uint8Array(V);
 for(let i=0;i<V;i++)pixels[i]=Math.max(0,Math.min(255,Math.round((.5+field[i])*255)));
 const tex=new T.Data3DTexture(pixels,size,size,size);
 tex.format=T.RedFormat;tex.wrapR=tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}
