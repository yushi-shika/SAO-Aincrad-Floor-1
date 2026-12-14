import * as T from '../../../work/node_modules/three/build/three.module.js';
import {streetSources} from './streetlamps.js';

// Soft forward scatter around bright sconces in the wet evening air.
// Render once after the opaque scene, with the source's own depth. Colour
// is additive; the alpha channel stores the previous surface identity.
export function lampAir(group,U,data){
 const sources=streetSources(data),points=[],tints=[],stalls=[];
 let post=0;
 for(const lamp of sources){
  if(!['Bridge','Lantern','Lamp','Walk','Arcade','Gates','Market','Campanile','F05'].includes(lamp.name))continue;
  const [x,y,z]=lamp.p;
  if(lamp.name==='Lamp'&&z<2)continue;
  const strength=Math.min(1.5,Math.sqrt(lamp.power/88));
  points.push(x,y,z,strength);
  stalls.push(lamp.name==='Market'?Math.floor(post++/3):-1);
  tints.push(1,lamp.c[1]*.678,lamp.c[2]*.534,Math.min(.47,.132+.62*(lamp.r||.25)));
 }
 const mesh=new T.InstancedBufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 mesh.setIndex([0,1,2,0,2,3]);
 mesh.setAttribute('lantern',new T.InstancedBufferAttribute(new Float32Array(points),4));
 mesh.setAttribute('corona',new T.InstancedBufferAttribute(new Float32Array(tints),4));
 mesh.setAttribute('stall',new T.InstancedBufferAttribute(new Float32Array(stalls),1));
 mesh.instanceCount=points.length/4;
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:`
 attribute vec4 lantern,corona;
 attribute float stall;
 uniform highp int cityShut;
 uniform float twilight,sceneTime;
 varying vec2 ab;
 varying vec3 light;
 void main(){
  vec3 c=(viewMatrix*vec4(lantern.xyz,1.)).xyz;
  float d=length(c);
  // Clip to this side of the glass shade. The geometry behind an
  // intervening wall stays occluded even through a telephoto lens.
  float fade=smoothstep(.72,2.8,d)*(1.-smoothstep(77.,154.,d));
  if(stall>=0.&&(cityShut&(1<<int(stall)))!=0)fade=0.;
  float flicker=1.+.018*sin(sceneTime*4.48+dot(lantern.xy,vec2(.58,.136)));
  ab=position.xy;
  light=corona.rgb*(twilight*fade*flicker*lantern.w);
  float halfSize=1.58*corona.w+.623*lantern.w+.0028*d;
  c*=max(.2,1.-corona.w/max(.12,d));
  c.xy+=ab*halfSize;
  gl_Position=fade>.001?projectionMatrix*vec4(c,1.):vec4(2.,0.,0.,1.);
 }`,fragmentShader:`
 varying vec2 ab;
 varying vec3 light;
 void main(){
  float rr=dot(ab,ab);
  float halo=.089*exp2(-6.21*rr)+.379*exp2(-22.9*rr);
  gl_FragColor=vec4(light*halo*(1.-smoothstep(.63,1.,rr)),0.);
 }`,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthWrite:false,depthTest:true,transparent:true});
 const o=new T.Mesh(mesh,material);
 o.name='Evening mist / street lanterns';o.renderOrder=12;o.frustumCulled=false;o.visible=false;
 group.add(o);
 return (eye,reflect)=>{
  o.visible=!reflect&&U.twilight.value>.019&&Math.abs(eye.x)<372&&eye.z<161&&eye.y<494;
 };
}
