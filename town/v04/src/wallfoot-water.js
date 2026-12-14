// The three surfaces are one mesh and one draw per active outlet. Travel
// time along the jet is the parameter of the same parabola that defines
// the geometry. The impact and its travelling ripples share an origin.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {drain} from './wallfoot-stone.js';
import {common} from './deform.js';
const vertex=`
attribute float kind;
varying vec3 location;
varying vec2 plane;
varying float part;
void main(){
 location=(modelMatrix*vec4(position,1.)).xyz;
 plane=uv;part=kind;
 gl_Position=projectWorld(location);
}`;
const fragment=common+`
uniform highp sampler3D wearTex;
varying vec3 location;
varying vec2 plane;
varying float part;
void main(){
 vec3 p=location,V=normalize(cameraPosition-p);
 vec3 N=normalize(cross(dFdx(p),dFdy(p)));
 if(dot(V,N)<0.)N=-N;
 vec2 coord=plane;
 float time=sceneTime;
 float grit=texture(wearTex,p*1.698+vec3(0.,0.,time*.275)).r;
 float grain=texture(wearTex,p*5.082-vec3(time*.314,time*.151,0.)).r;
 float wet=0.,spec=0.,wave=0.,foam=0.,exposure=1.;
 if(part<.5){
  float d=length(coord);
  float ring=d*86.2-time*8.39+grit*.537;
  float fade=1.-smoothstep(.038,.434,d);
  wave=fade*(sin(ring)+.243*sin(d*151.-time*9.4));
  vec2 grad=coord/max(d,.0001);
  N=normalize(N+vec3(.139*wave*grad+vec2(.039*grit,.029*grain),.0));
  foam=fade*(1.-smoothstep(.0,.085,d))*(.39+.61*grain);
  wet=.31+.104*wave;
  spec=.57;
  exposure=.519+.402*(1.-smoothstep(.227,.344,abs(coord.x)));
  exposure*=.41+.59*smoothstep(-.979,-.388,coord.y);
  exposure*=1.-.682*smoothstep(.214,.388,coord.y);
 }else if(part<1.5){
  float run=coord.y*19.68-time*5.3+grit*3.081;
  wave=sin(run*.712+grain*.559+coord.x*20.);
  wet=.24+.073*wave;
  spec=.32;exposure=.469+.37*smoothstep(5.632,6.31,coord.y);
  N=normalize(N+vec3(.049*wave,.112*(grain-.5),0.));
 }else{
  float t=coord.y;
  float run=sin(t*46.37-time*21.23+.829*grain);
  float drop=smoothstep(.214,.912,t);
  wave=.12*run+.026*grain;
  wet=.19+.28*grain;
  spec=.761;foam=.083+.22*max(0.,run)*drop;
  N=normalize(N+vec3(wave,grit*.231,.0));
 }
 vec3 R=reflect(-V,N);
 vec3 sky=min(skyRadiance(R,2.09),vec3(1.36));
 vec3 reflection=mix(vec3(.101,.088,.064),sky,smoothstep(-.07,.327,R.z));
 float fresnel=pow(1.-clamp(dot(N,V),.0,1.),3.6);
 vec3 water=mix(vec3(.035,.056,.039),vec3(.101,.156,.127),.124+.278*grain+wet);
 vec3 lit=mix(water,reflection,.061+.114*wet+spec*(.212+.635*fresnel));
 lit+=.108*spec*max(0.,wave)*solar;
 lit+=.586*foam*vec3(.81,.94,1.);
 lit+=solar*pow(max(0.,dot(N,normalize(sun+V))),62.)*.362;
 gl_FragColor=vec4(lit*exposure,1.);
}`;
export function waterMaterial(shader,U,air){
 const m=shader(U,air+vertex,fragment);m.name='Rain / mineral spill';return m;
}
export function overflow(b,world,z0){
 const {cos,sin,PI}=Math,c=cos(b.yaw),s=sin(b.yaw),xyz=[],uv=[],types=[],index=[];
 const point=(x,y)=>[c*(x+b.hole)+s*y,-s*(x+b.hole)+c*y];
 const g=(x,y)=>{const [u,v]=point(x,y);return world.height(b.x+u,b.y+v)};
 const {top,toe}=drain(b,g),z=top-.068,start=toe+.021,fall=start-z;
 const impact=6.617,front=6.313;
 function push(x,y,t,a,f,mode){
  xyz.push(...point(x,y),t-z0);uv.push(a,f);types.push(mode);
 }
 const quad=(i,n)=>index.push(i-n-1,i-n,i,i-n-1,i,i-1);
 for(const y of [5.437,7.434])for(const x of [-.333,.333])push(x,y,z,x,y-impact,0);
 quad(3,2);
 const n=9;
 for(let j=0;j<=n;j++){
  const t=j/n,y=5.539+(front-5.539)*t;
  const w=.313-.034*t-.215*t**6;
  for(const x of [-w,w])push(x,y,start+.004*sin(t*5.),x,y,1);
  if(j)quad(types.length-1,2);
 }
 const slices=9,steps=13;
 for(let j=0;j<=steps;j++){
  const t=j/steps,v=front+t*(impact-front),h=start-fall*t*t;
  const width=.0163+.067*(1-t)**11;
  for(let i=0;i<=slices;i++){
   const a=2*PI*i/slices;
   push(cos(a)*width,v+sin(a)*.012,h+sin(a)*.009*(1-t),i/slices,t,2);
   if(j&&i)quad(types.length-1,slices+1);
  }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geom.setAttribute('kind',new T.Float32BufferAttribute(types,1));
 geom.setIndex(index);
 return geom;
}
