import * as T from '../../../work/node_modules/three/build/three.module.js';
import {common} from './deform.js';

// Ellipsoidal volumes in the tower's coordinates. A depth-tested back face
// integrates the air in front of the sky. Where a cornice occludes that
// face, its stone shader integrates the same air, ending at the stone.
// No copied depth textures, screen-space fades or camera-relative cards.
const banks=[
 [ 38,-27, 773,355,267,143],
 [-54, 32,1326,577,463,273],
 [ 98,-10,2196,553,416,218],
 [-89, 54,3035,536,424,172],
 [ 16,-41,3922,641,526,293],
 [ 14, 10,4750,630,557,275]
];
const vec=a=>'vec3('+a.map(x=>x.toFixed(1)).join(',')+')';
const inCloud=b=>'if(abs(p.z-'+b[2]+'.)<'+b[5]+'.)return cloudParcel(origin,dir,d,'+vec(b.slice(0,3))+','+vec(b.slice(3))+');';
export const weather=`
float fieldMist(vec3 p){return textureLod(wearTex,p,.42).r;}
vec4 cloudParcel(vec3 origin,vec3 dir,float d,vec3 centre,vec3 size){
 vec3 o=(origin-centre)/size,rayUnit=dir/size;
 float inv=inversesqrt(dot(rayUnit,rayUnit));
 vec3 u=rayUnit*inv;
 float t=-dot(o,u);
 vec3 foot=o+t*u;
 float f=1.-dot(foot,foot);
 if(f<=0.)return vec4(0.);
 float r=sqrt(f);
 float start=max(0.,t-r),end=min(d/inv,t+r);
 if(end<=start)return vec4(0.);
 float steps=tier>.5?6.:3.;
 float span=(end-start)/steps;
 float mass=0.,forward=0.;
 vec3 advection=vec3(sceneTime*2.318,sceneTime*.438,0.);
 for(int k=0;k<6;k++){
  if(float(k)>=steps)break;
  vec3 w=o+u*(start+(float(k)+.5)*span);
  vec3 q=(w*size+centre-advection)/vec3(862.,801.,334.);
  float curl=fieldMist(q);
  float bit=fieldMist(q*2.46+vec3(.328,.15,.51));
  float density=.721*curl+.279*bit;
  float edge=.86-dot(w,w);
  float absorb=smoothstep(.287,.658,density+.29*edge-.149)*smoothstep(-.132,.48,edge);
  float lit=sat(.47+.41*dot(sun,w)+.29*(bit-.5)+.16*w.z);
  forward+=absorb*lit;
  mass+=absorb;
 }
 if(mass<.0001)return vec4(0.);
 float volume=mass*span;
 float colour=forward/mass;
 float high=smoothstep(800.,1213.,centre.z);
 float optical=1.-exp(-volume*mix(.93,1.171,high));
 vec3 skylight=skyRadiance(dir,2.25);
 vec3 blue=vec3(.469,.636,.818);
 vec3 pale=vec3(1.209,1.314,1.418);
 vec3 sunlit=mix(blue,pale,colour);
 sunlit+=solar*(.16+.37*pow(sat(dot(sun,dir)),6.))*colour;
 sunlit=mix(sunlit,vec3(.081,.129,.217)*(.72+colour),twilight);
 vec3 haze=mix(sunlit,min(skylight,vec3(2.28)),.18+.32*smoothstep(450.,2630.,t*inv));
 return vec4(haze,optical);
}
vec4 skyStratum(vec3 origin,vec3 p,vec3 dir,float d){
 `+banks.map(inCloud).join('\n ')+`
 return vec4(0.);
}
`;
const vertex=`
varying vec3 ray,localPoint,originBox,boxSize;
void main(){
 originBox=instanceMatrix[3].xyz;
 boxSize=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
 localPoint=originBox+position*boxSize;
 vec3 p=localPoint+modelMatrix[3].xyz;
 ray=p-eyePoint();
 gl_Position=projectWorld(p);
}
`;
const fragment=common+`
uniform highp sampler3D wearTex;
varying vec3 ray,localPoint,originBox,boxSize;
`+weather+`
void main(){
 float d=length(ray);
 vec4 veil=cloudParcel(localPoint-ray,ray/d,d,originBox,boxSize);
 if(veil.a<.001)discard;
 gl_FragColor=veil;
}
`;
export function clouds({group,U,air,shader},offset){
 const mat=shader(U,air+vertex,fragment);
 mat.side=T.BackSide;mat.transparent=true;mat.depthWrite=false;
 const g=new T.BoxGeometry(2,2,2),mesh=new T.InstancedMesh(g,mat,banks.length);
 mesh.position.copy(offset);
 mesh.frustumCulled=false;
 mesh.visible=false;
 mesh.name='High cloud over the stair';
 mesh.renderOrder=4;
 group.add(mesh);
 const volumes=banks.map(([x,y,z,w,l,h])=>{
  const box=new T.Box3(new T.Vector3(x-w,y-l,z-h),new T.Vector3(x+w,y+l,z+h)).translate(offset);
  const model=new T.Matrix4().makeScale(w,l,h).setPosition(x,y,z);
  return {box,model};
 });
 function show(fr,h,eye){
  let count=0;
  if(h<0)for(const {box,model} of volumes){
   if(box.min.z>eye.z+1960||!fr.intersectsBox(box))continue;
   mesh.setMatrixAt(count++,model);
  }
  mesh.visible=count>0;
  mesh.count=count;
  if(count)mesh.instanceMatrix.needsUpdate=true;
 }
 function dispose(){group.remove(mesh);mesh.dispose();g.dispose();mat.dispose()}
 return {show,dispose};
}

