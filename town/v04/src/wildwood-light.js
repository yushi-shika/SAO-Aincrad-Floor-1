import * as T from '../../../work/node_modules/three/build/three.module.js';
import {canopyShadow} from './groves.js';
import {hip,ribs,head,tail,ear,limb,bones} from './wildwood-rig.js';
import {ease} from './wildwood-track.js';

export const furVertex=`
uniform mat4 joints[${bones}];
uniform vec3 form;
attribute vec3 bind;
attribute vec4 pigment;
centroid varying vec4 dye;
varying vec3 surface,coat,ray;
void main(){
 mat4 a=joints[int(bind.x)];
 if(bind.z>0.)a=a*(1.-bind.z)+joints[int(bind.y)]*bind.z;
 vec3 p=form+(a*vec4(position,1.)).xyz;
 surface=mat3(a)*normal;
 coat=position;
 dye=pigment;
 ray=eyePoint()-p;
 gl_Position=projectWorld(p);
}`;
export const furFragment=`
uniform vec3 sun,solar,form;
uniform float restMask,rangeFade,warmth,twilight;
uniform highp sampler3D wearTex;
centroid varying vec4 dye;
varying vec3 surface,coat,ray;
${canopyShadow}
void main(){
 if(rangeFade<1.){
  float order=fract(52.982*.99999*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(order>=rangeFade)discard;
 }
 vec3 n=normalize(surface);
 vec3 v=normalize(ray);
 float facing=clamp(dot(n,v),0.,1.);
 float edge=1.-facing;
 float sunward=max(0.,dot(sun,n));
 float behind=max(0.,-dot(v,sun));
 float leaf=groveShadow(form);
 vec3 sky=vec3(.396,.469,.575)*(.961+.402*n.z)+max(-n.z,0.)*vec3(.123,.097,.046);
 // finish.js grades the whole scene for night. Keep the sky fill
 // close to the surrounding grass when moonlight takes over.
 vec3 dusk=mix(vec3(1.),vec3(.883,.913,.956),twilight);
 vec3 light=sky*dusk*(.73+.27*leaf)+solar*(.061+.842*sunward)*leaf;
 vec3 pigment=dye.xyz;
 float tissue=1.-smoothstep(.21,.69,abs(dye.w-2.));
 float lens=1.-smoothstep(.21,.64,abs(dye.w-1.));
 if(dye.w<.5||dye.w>3.5){
  // Broken black, russet and straw bands stay attached to their follicles.
  // Coarse guard hairs lie along the flanks, finer ones cross the undercoat.
  vec3 u=coat;
  u.z+=.264*u.y;
  u.x+=.16*u.y;
  float coarse=texture(wearTex,u*vec3(3.76,1.41,4.26)+vec3(.33,.71,.13)).r;
  u.z+=.0043*coarse+.0044*sin(39.*coat.y);
  float fine=texture(wearTex,u*vec3(12.96,3.19,14.18)+coarse*.034).r;
  float guard=texture(wearTex,u*vec3(48.,9.677,49.)+.031*fine).r;
  if(dye.w>4.5){
   // The cream eyebrow grows out of the cheek, so it neither floats
   // over the fur nor contracts when the lids blink.
   vec2 socket=coat.yz-vec2(.0381,.0179);
   socket.y+=.218*socket.x;
   float ring=length(socket*vec2(.79,1.));
   float light=1.-smoothstep(.015,.0275,ring+.0053*(fine-.5));
   pigment=mix(pigment,vec3(.755,.601,.398),light*(.306+.507*smoothstep(-.015,.014,socket.y)));
  }
  float gate=smoothstep(.039,.181,pigment.r)*(1.-smoothstep(.351,.724,pigment.g));
  float lightTip=smoothstep(.533,.682,.517*guard+.353*fine+.13*coarse);
  float velvet=smoothstep(.368,.644,.31*guard+.43*fine+.26*coarse);
  pigment*=.537+.72*velvet+.45*(guard-.43);
  pigment=mix(pigment,vec3(.731,.547,.29),.547*lightTip*gate);
  pigment*=1.+warmth*vec3(.158,-.028,-.198)*(.39+.61*gate);
 }
 vec3 colour=pigment*light;
 colour+=solar*leaf*(.205*edge*edge*(.186+.91*behind*behind))*sqrt(max(vec3(0.),pigment));
 if(tissue>.1){
  float trans=clamp(-dot(n,sun),0.,1.)*(.413+.587*behind);
  vec3 filament=coat*vec3(33.,24.,12.);
  float fibre=texture(wearTex,filament).r;
  float vein=1.-smoothstep(.00017,.00072,abs(abs(coat.x)-.0063+.0036*sin(52.*coat.z)));
  float inner=smoothstep(.157,.32,pigment.r)*smoothstep(.02,.064,coat.z)*(1.-smoothstep(.084,.124,coat.z));
  colour*=1.+tissue*(.458*(fibre-.5)-inner*vein*.134);
  colour+=tissue*solar*leaf*trans*vec3(.578,.176,.112)*smoothstep(.038,.419,pigment.r);
 }
 if(lens>.1){
  // The bright upper field and a second, smaller glint are reflected by
  // the rounded eye itself. Neither point is painted on the pupil.
  vec3 r=reflect(-v,n);
  float lobe=pow(clamp(dot(r,sun),0.,1.),114.);
  float skyGlint=pow(clamp(dot(r,normalize(vec3(.33*sun.xy*smoothstep(.087,.179,sun.z),.94))),0.,1.),75.);
  float wet=1.-smoothstep(.00273,.00452,coat.y);
  float eye=(1.-wet)*lens;
  vec3 iris=pigment*(dusk*vec3(.731,.611,.46)+solar*leaf*.62);
  vec3 gloss=vec3(.071,.119,.171)*smoothstep(.02,.91,r.z)*(.44+.56*facing);
  colour=mix(colour,iris+dusk*(gloss+vec3(1.23,1.598,2.01)*skyGlint)+leaf*solar*1.78*lobe,eye);
 }
 gl_FragColor=vec4(colour,restMask>.5?-8.:0.);
}`;

const shadeVertex=`
uniform vec3 form;
varying vec2 q;
void main(){
 q=position.xy;
 gl_Position=projectWorld(form+position);
}`;
const shadeFragment=`
uniform vec4 body[12];
uniform vec4 shelter,paws;
uniform vec4 quality;
varying vec2 q;
float feather;
float line(vec4 ends,float a,float b){
 vec2 r=q-ends.xy,d=ends.zw-ends.xy;
 float t=clamp(dot(r,d)/max(.0000001,dot(d,d)),0.,1.);
 float w=mix(a,b,t)*quality.z;
 return 1.-smoothstep(w-feather,w+feather,length(r-d*t));
}
void main(){
 float px=length(fwidth(q))*.41;
 feather=.012+px+.074*quality.y;
 float core=line(body[0],.107,.081);
 core=max(core,line(body[1],.072,.058));
 core=max(core,line(body[2],.057,.031));
 core=max(core,line(body[3],.026,.016));
 for(int i=4;i<8;i++)core=max(core,line(body[i],.025,.011));
 for(int i=8;i<12;i++)core=max(core,line(body[i],.019,.012));
 feather=.075+px;
 float dark=line(shelter,.149,.112)*max(.059,.441-2.27*quality.y);
 feather=.018+px;
 dark=max(dark,max(line(paws.xyxy,.041,.04),line(paws.zwzw,.041,.04))*max(0.,.692-11.*quality.y));
 dark*=quality.w;
 float penumbra=1.-(1.-dark)*(1.-.535*quality.x*core);
 gl_FragColor=vec4(1.-vec3(1.,.91,.798)*penumbra,1.);
}`;
// One multiply pass. Project joint landmarks onto the local tangent, then
// resample the ground triangles beneath the impression. No second rig,
// depth texture, global light pass or change to the walker's shadow map.
export function shade(ctx,form){
 const {group,shader,U,air}=ctx;
 const body=Array.from({length:12},()=>new T.Vector4()),quality=new T.Vector4(),shelter=new T.Vector4(),paws=new T.Vector4();
 const material=shader({...U,form:{value:form},body:{value:body},shelter:{value:shelter},paws:{value:paws},quality:{value:quality}},air+shadeVertex,shadeFragment);
 Object.assign(material,{name:'Hare / oblique sunlight',transparent:true,depthWrite:false,forceSinglePass:true,polygonOffset:true,
  polygonOffsetFactor:-1,polygonOffsetUnits:-1,blending:T.CustomBlending,
  blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
 const g=new T.PlaneGeometry(2,2,11,5),v=g.attributes.position;
 v.setUsage(T.DynamicDrawUsage);
 const mesh=new T.Mesh(g,material),a=new T.Vector3(),b=new T.Vector3();
 mesh.name='Wildwood / shadow';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=9;
 mesh.visible=false;group.add(mesh);
 let l,r,d,u,sx,sy,nx,ny,mats;
 function project(p,k,x,y,z){
  p.set(x,y,z).applyMatrix4(mats[k]);
  const rise=p.z-nx*p.x-ny*p.y;
  p.x-=sx*rise;p.y-=sy*rise;
  l=Math.min(l,p.x);r=Math.max(r,p.x);d=Math.min(d,p.y);u=Math.max(u,p.y);
 }
 function cast(h,p,distance){
  const sun=U.sun.value;
  nx=p.dx;ny=p.dy;mats=p.joint;
  const angle=sun.z-nx*sun.x-ny*sun.y;
  if(distance>=21)return;
  const fade=ease((21-distance)*.154),night=U.twilight?.value??0;
  const direct=ease((angle-.129)/.088)*ease((sun.z-.052)/.128)*(1-.828*night);
  sx=direct>0.?sun.x/angle:0;sy=direct>0.?sun.y/angle:0;
  l=d=-.33;r=u=.33;
  quality.set(fade*direct,h.air+.051*h.bound,h.size,fade*(1-.45*night));
  a.set(0,-.135,0).applyMatrix4(mats[hip]);b.set(0,.1,0).applyMatrix4(mats[ribs]);
  shelter.set(a.x,a.y,b.x,b.y);
  a.set(0,0,0).applyMatrix4(mats[limb+6]);b.set(0,0,0).applyMatrix4(mats[limb+13]);
  paws.set(a.x,a.y,b.x,b.y);
  project(a,hip,0,-.142,0);project(b,ribs,0,.104,0);
  body[0].set(a.x,a.y,b.x,b.y);
  project(a,head,0,.026,.004);body[1].set(b.x,b.y,a.x,a.y);
  project(b,head,0,.099,-.014);body[2].set(a.x,a.y,b.x,b.y);
  project(a,tail,0,-.022,0);project(b,tail,0,-.077,0);body[3].set(a.x,a.y,b.x,b.y);
  for(let j=0;j<2;j++){
   project(a,ear+j,0,0,.011);project(b,ear+j,0,0,.134);body[4+j].set(a.x,a.y,b.x,b.y);
   const k=limb+j*7;
   project(a,k,0,.1,0);project(b,k+2,0,0,0);body[6+j].set(a.x,a.y,b.x,b.y);
   project(a,k+3,0,.011,0);body[8+j].set(a.x,a.y,b.x,b.y);
   project(a,k+4,0,.059,0);project(b,k+6,0,.011,0);body[10+j].set(a.x,a.y,b.x,b.y);
  }
  let o=0;
  for(let j=0;j<=5;j++)for(let i=0;i<=11;i++){
   const x=l-.158+(r-l+.316)*i/11,y=u+.158-(u-d+.316)*j/5;
   v.setXYZ(o++,x,y,h.ground(h.x+x,h.y+y)-h.z+.004);
  }
  v.needsUpdate=true;mesh.visible=true;
 }
 return {mesh,cast,dispose(){group.remove(mesh);g.dispose();material.dispose()}};
}
