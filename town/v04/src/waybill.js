import * as T from '../../../work/node_modules/three/build/three.module.js';
import {read} from './plates.js';

// The sign hangs on the shaded, west-facing wall of the shelter. The
// dimensions and mounting point are shared with its four wooden strips.
const CENTER=new T.Vector3(49.422,719.,6.86287700831025+1.632);
const vertexShader=`
varying vec2 sheet;
void main(){
 sheet=vec2(uv.x,1.-uv.y);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec2 sheet;
uniform sampler2D paper;
void main(){
 vec3 pigment=texture2D(paper,sheet).rgb;
 // The timber shades the upper edge. The open southern bay illuminates
 // the right-hand side and reflected light warms the lower half.
 vec2 d=min(sheet,1.-sheet)*vec2(1.48,.932);
 float edge=1.-exp(-min(d.x,d.y)*112.);
 float sky=.493+.112*sheet.y+.079*sheet.x;
 float hood=.83+.17*smoothstep(.0,.37,sheet.y);
 vec3 albedo=pigment*(pigment*(pigment*.305306011+.682171111)+.012522878);
 vec3 light=vec3(1.,.981,1.025)*(sky*hood)*mix(.43,1.,edge);
 gl_FragColor=vec4(albedo*light,.99);
}`;

export function makeWaybill(scene,refresh,compact=false){
 let mesh,loading=false,closed=false,failed=false,near=false;
 let range=Infinity;
 function release(){
  if(!mesh)return;
  scene.remove(mesh);
  mesh.material.uniforms.paper.value.dispose();
  mesh.material.dispose();mesh.geometry.dispose();mesh=null;
 }
 async function load(){
  loading=true;
  try{
   const bytes=await read('waybill.webp');
   if(closed||!near)return;
   // Downsample during decode on compact devices. This avoids uploading
   // a full-resolution texture only to sample its smaller mip levels.
   const options={premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'none'};
   if(compact)Object.assign(options,{resizeWidth:1280,resizeHeight:806,resizeQuality:'high'});
   const image=await createImageBitmap(new Blob([bytes],{type:'image/webp'}),options);
   if(closed||!near){image.close();return}
   const tex=new T.Texture(image);
   tex.name='waybill';tex.flipY=false;tex.anisotropy=compact?2:4;tex.needsUpdate=true;
   tex.addEventListener('dispose',()=>image.close());
   // Bitmap memory is no longer necessary once the GPU has its mip chain.
   tex.onUpdate=()=>{tex.image.close();tex.onUpdate=null};
   const geometry=new T.PlaneGeometry(1.48,.932);
   const pos=geometry.attributes.position;
   // Local +u points south, local +v up. The resulting normal faces -X.
   for(let i=0;i<pos.count;i++)pos.setXYZ(i,0,-pos.getX(i),pos.getY(i));
   geometry.computeVertexNormals();
   const shader=new T.ShaderMaterial({uniforms:{paper:{value:tex}},vertexShader,fragmentShader});
   mesh=new T.Mesh(geometry,shader);
   mesh.name='Wayside map';mesh.position.copy(CENTER);mesh.visible=false;
   mesh.renderOrder=3;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
   scene.add(mesh);refresh();
  }catch(err){
   failed=true;
   console.warn('Wayside map',err.message);
  }finally{loading=false}
 }
 function prepare(eye){
  // The separate shadow and mirror passes never see the paper. The board
  // and frame still cast their physical shadows through the normal batches.
  if(mesh)mesh.visible=false;
  range=CENTER.distanceToSquared(eye);
  near=range<64*64;
  if(!near){release();failed=false;return}
  if(range<38*38&&!mesh&&!loading&&!failed)load();
 }
 function show(eye,reflection){
  if(mesh)mesh.visible=!reflection&&range<32*32&&eye.x<CENTER.x;
 }
 return {prepare,show,dispose(){closed=true;release()}};
}
