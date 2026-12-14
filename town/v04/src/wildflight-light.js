import * as T from '../../../work/node_modules/three/build/three.module.js';
import {smooth} from './wildflight-routes.js';

// One soft impression per nearby bird. Distances in the fragment pass
// are measured in the plane perpendicular to the sun, so a wing pointing
// into the light folds back into the shadow of its own body.
const vertex=`
uniform vec3 sun;
attribute vec4 base,plane,bird,leftWing,rightWing;
varying vec2 q;
varying vec4 torso,leftPinion,rightPinion;
varying vec2 strength;
void main(){
 vec2 axis=length(sun.xy)>.0001?normalize(sun.xy):vec2(0.,1.);
 vec2 r=position.xy;
 vec2 delta=r*base.w;
 if(plane.w>=0.){
  r*=1.48;
  delta=(vec2(-axis.y,axis.x)*r.x+axis*r.y/max(.15,sun.z))*base.w;
  r.y-=length(sun.xy)*dot(plane.xy,delta)/base.w;
 }
 q=r;
 strength=plane.zw;
 torso=bird;leftPinion=leftWing;rightPinion=rightWing;
 gl_Position=projectWorld(base.xyz+vec3(delta,dot(plane.xy,delta)));
}`;
const fragment=`
uniform float sceneTime;
varying vec2 q;
varying vec4 torso,leftPinion,rightPinion;
varying vec2 strength;
float penumbra;
float stroke(vec2 a,vec2 b,float w,float e){
 vec2 v=b-a,d=q-a;
 float t=clamp(dot(v,d)/max(.0001,dot(v,v)),0.,1.);
 return 1.-smoothstep(mix(w,e,t)-penumbra,mix(w,e,t)+penumbra,length(d-t*v));
}
float wing(vec4 w){
 return max(stroke(vec2(0.),w.xy,.135,.148),stroke(w.xy,w.zw,.148,.028));
}
float ankle(vec4 shin,float age){
  vec2 a=shin.xy,b=shin.zw;
  vec2 v=q-a;
  float d=length(v),l=max(.008,length(fwidth(q))*.54);
  float curl=.008*sin(age-v.x*41.+v.y*23.);
  float u=d+.4*curl;
  float ring=exp2(-pow(abs(u-.066)/(.009+l),2.));
  float trough=exp2(-pow(abs(u-.041)/(.012+l),2.));
  vec2 path=b-a;
  float f=clamp(dot(path,v)/max(.00001,dot(path,path)),0.,1.);
  vec2 jitter=vec2(curl,.011*sin(age+d*37.))*f;
  float shadow=1.-smoothstep(.012-l,.024+l,length(v-f*path-jitter));
  return .26*ring-.39*trough-.65*shadow*(1.-.61*f);
}
void main(){
 if(strength.y< -2.5){
  vec2 v=vec2(dot(q,torso.xy),dot(q,vec2(torso.y,-torso.x)));
  float r=length((v+vec2(.116,0.))*vec2(1.37,3.39));
  float shade=1.-smoothstep(.17,1.08+min(.14,.62*fwidth(r)),r);
  gl_FragColor=vec4(vec3(1.)-vec3(1.,.935,.812)*strength.x*shade,1.);
  return;
 }
 if(strength.y< -1.5){
  // Only the part below the water is foreshortened by refraction.
  float a=sceneTime*3.21;
  float contact=ankle(torso,a)+ankle(leftPinion,a+3.3);
  gl_FragColor=vec4(1.+vec3(1.,.91,.845)*strength.x*contact,1.);
  return;
 }
 if(strength.y<0.){
  // A pair of soft wavefronts follows the bill's contact with the water.
  float d=length(q),t=strength.x;
  float width=max(.012+.018*t,.59*fwidth(d));
  float u=d-.061-.724*t;
  float crest=(exp2(-u*u/(width*width))+.45*exp2(-pow(abs(u+.113)/width,2.)))*smoothstep(.005,.119,d);
  float fall=exp2(-pow(abs(u+.049)/width,2.));
  float fade=(1.-smoothstep(.45,1.,t))*smoothstep(0.,.034,t);
  gl_FragColor=vec4(vec3(1.)+vec3(.52,.623,.663)*(crest-.34*fall)*fade,1.);
  return;
 }
 penumbra=strength.y+min(.11,.47*length(fwidth(q)));
 float subject=stroke(torso.xy,torso.zw,.065,.106);
 if(leftPinion.w>5.)subject=max(subject,stroke(torso.zw,leftPinion.xy,.058,.021));
 else subject=max(subject,max(wing(leftPinion),wing(rightPinion)));
 float edge=1.-smoothstep(1.13,1.43,max(abs(q.x),abs(q.y)));
 gl_FragColor=vec4(1.-vec3(1.,.931,.84)*subject*edge*strength.x,1.);
}`;
const {hypot,sin,cos,min,max,abs}=Math;
export function createShadows({group,U,world,shader,air}){
 const material=shader(U,air+vertex,fragment);
 // Preserve the lake's temporal and material flags in the alpha channel.
 Object.assign(material,{name:'Flight shadow and fishing rings',transparent:true,depthWrite:false,forceSinglePass:true,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,blending:T.CustomBlending,
  blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
 const stream=new T.InstancedInterleavedBuffer(new Float32Array(20*16),20).setUsage(T.DynamicDrawUsage);
 for(const [i,key] of ['base','plane','bird','leftWing','rightWing'].entries())
  g.setAttribute(key,new T.InterleavedBufferAttribute(stream,4,i*4));
 const mesh=new T.Mesh(g,material),probe=new T.Sphere();
 mesh.name='Wildflight / penumbra';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
 mesh.visible=false;mesh.renderOrder=9;group.add(mesh);
 const data=stream.array;
 let n=0,sx,sy,sz,flat;
 function point(p,x,y,z){
  const u=x*p.rx+y*p.fx+z*(p.ry*p.fz-p.rz*p.fy);
  const v=x*p.ry+y*p.fy+z*(p.rz*p.fx-p.rx*p.fz);
  const w=x*p.rz+y*p.fz+z*(p.rx*p.fy-p.ry*p.fx);
  data[n++]=sx*v-sy*u;data[n++]=sz*(sx*u+sy*v)-w*flat;
 }
 function pinion(p,side){
  const r=side*p.bank;
  const a=p.arm+.046*r,b=p.hand+.102*r,c=p.tip+.157*r;
  const x=.064+.321*cos(a)+.145*cos(b),z=.321*sin(a)+.145*sin(b);
  point(p,side*x,-.019,z);
  const w=x+.131*cos(b)+.339*cos(c);
  point(p,side*w*cos(p.fold),-.129-.621*p.fold,z+.131*sin(b)+.339*sin(c));
 }
 function cast(p,ground,wet,still,d,fr){
  const sun=U.sun.value;
  if(sun.z<.15||p.z-ground>(wet?4.8:3.6)||n>=data.length)return;
  let z=ground,x,y;
  const u=sun.x/sun.z,v=sun.y/sun.z;
  for(let i=0;i<(wet?1:4);i++){
   x=p.x-(p.z-z)*u;y=p.y-(p.z-z)*v;
   if(!wet)z=world.height(x,y);
  }
  const a=p.z-z;
  if(a<=0||wet!==world.water(x,y)||wet&&abs(world.level(x,y)-z)>.01)return;
  probe.center.set(x,y,z);probe.radius=1.54*p.scale/sun.z;
  if(!fr.intersectsSphere(probe))return;
  const fade=smooth((1.-d/(wet?51:24))*3.25)*smooth(((wet?4.8:3.6)-a)*1.28)*
   smooth((sun.z-.15)/.178)*(1.-(U.twilight?.value??0));
  if(fade<=0.)return;
  const gx=wet?0:(world.height(x+.25,y)-world.height(x-.25,y))*2;
  const gy=wet?0:(world.height(x,y+.25)-world.height(x,y-.25))*2;
  if(!wet&&abs(gx*u+gy*v)>.38)return;
  data[n++]=x;data[n++]=y;data[n++]=z+(wet?.002:.009);data[n++]=p.scale;
  data[n++]=gx;data[n++]=gy;data[n++]=fade*(wet?.33:.422)/(1+.21*a/p.scale);
  data[n++]=.045+.019*a/p.scale;
  flat=hypot(sun.x,sun.y);sx=flat>.0001?sun.x/flat:0;sy=flat>.0001?sun.y/flat:1;sz=sun.z;
  point(p,0,-.352,.021);point(p,0,.201,still?.068:.027);
  if(still){
   const neck=.372+.34*p.tilt;
   point(p,neck*sin(p.tip),neck*cos(p.tip),.488-.806*p.tilt);
   data[n++]=0;data[n++]=6;data.fill(0,n,n+4);n+=4;
  }else{
   pinion(p,-1);pinion(p,1);
  }
 }
 // The opaque water pass hides the lower shins. Refract their measured
 // contacts with the lakebed back onto the surface, then add a wet collar.
 function feet(p,site,eye,d,fr){
  if(n>=data.length||d>29)return;
  const {water,bed,span}=site;
  probe.center.set(p.x,p.y,water+.002);probe.radius=.47;
  if(!fr.intersectsSphere(probe))return;
  probe.center.toArray(data,n);n+=3;data[n++]=.47;
  data[n++]=0;data[n++]=0;data[n++]=smooth((29-d)/14);data[n++]=-2;
  const a=p.x-eye.x,b=p.y-eye.y,depth=water-bed;
  const k=.747*depth/Math.sqrt((1-.747**2)*(a*a+b*b)+(water-eye.z)**2);
  for(let j=-1;j<=1;j+=2){
   const x=.052*j*span,y=(-.12+.059*j+.049*(.306-depth/span)/.327)*span;
   const u=(-.071+.059*j)*span;
   data[n++]=(p.rx*x+p.fx*y)/.47;data[n++]=(p.ry*x+p.fy*y)/.47;
   data[n++]=(p.rx*x+p.fx*u-k*a)/.47;data[n++]=(p.ry*x+p.fy*u-k*b)/.47;
  }
  data.fill(0,n,n+4);n+=4;
 }
 function wake(p,L,age,fr){
  if(n>=data.length)return;
  probe.center.set(p.x+.767*p.scale*sin(p.contact),p.y+.767*p.scale*cos(p.contact),L+.003);
  probe.radius=.99;
  if(!fr.intersectsSphere(probe))return;
  probe.center.toArray(data,n);n+=3;data[n++]=.92;
  data[n++]=0;data[n++]=0;data[n++]=age/1.65;data[n++]=-1;
  data.fill(0,n,n+12);n+=12;
 }
 // A tiny grounding shadow stays below the grasshopper even through
 // the extension of its hind legs. It broadens and loses contrast on
 // the way up, then meets the feet again on the far tussock.
 function leaper(p,opacity){
  const sun=U.sun.value;
  if(n>=data.length||sun.z<.095)return;
  const rise=max(0,p.z-world.height(p.x,p.y));
  if(rise>.47)return;
  const x=p.x-rise*sun.x/sun.z,y=p.y-rise*sun.y/sun.z;
  const z=world.height(x,y),w=1.14*p.scale+.14*rise;
  const gx=(world.height(x+.12,y)-world.height(x-.12,y))/.24;
  const gy=(world.height(x,y+.12)-world.height(x,y-.12))/.24;
  const dusk=U.twilight?.value??0;
  const intensity=.47*opacity*(1.-dusk)*smooth((sun.z-.095)/.157)*smooth((.47-rise)/.37)/(1.+9.*rise);
  if(intensity<.005)return;
  data[n++]=x;data[n++]=y;data[n++]=z+.0027;data[n++]=w;
  data[n++]=gx;data[n++]=gy;data[n++]=intensity;data[n++]=-3;
  data[n++]=p.dx;data[n++]=p.dy;
  data.fill(0,n,n+10);n+=10;
 }
 function flush(){
  g.instanceCount=n/20;mesh.visible=!!n;
  if(n){stream.clearUpdateRanges();stream.addUpdateRange(0,n);stream.needsUpdate=true}
  n=0;
 }
 return {cast,wake,feet,leaper,flush,dispose(){group.remove(mesh);g.dispose();material.dispose()}};
}
