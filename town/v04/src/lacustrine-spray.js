// A small fan of droplets can leave the pressure crest. Positions follow
// ballistic arcs in world space. A falling bead disturbs the water again.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {random} from './lacustrine-survey.js';
const {min,max,sin,cos,sqrt}=Math;
const vertexShader=`
attribute vec4 bead,flight;
uniform vec3 sun,solar;
varying vec2 disc,shine;
varying vec4 tint;
void main(){
 vec3 sky=vec3(.43,.632,.69)+solar*.199;
 if(bead.w<0.){
  // The first few centimetres of a jet still form a thin, connected
  // sheet. Its base and crest are in world space, not camera aligned.
  float v=.5+.5*position.y;
  vec2 across=normalize(vec2(-flight.y,flight.x));
  vec3 p=bead.xyz+v*flight.xyz;
  p.xy-=across*(bead.w*position.x);
  vec4 q=viewMatrix*vec4(p,1.);
  disc=vec2(position.x,v);
  shine=vec2(dot(across,sun.xy),dot(across,vec2(6.19,7.48)));
  tint=vec4(sky,-flight.w*smoothstep(.19,.46,-q.z));
  gl_Position=projectionMatrix*q;
  return;
 }
 vec4 q=viewMatrix*vec4(bead.xyz,1.);
 vec3 speed=mat3(viewMatrix)*flight.xyz;
 // Use the transverse component for the streak, even when swimming
 // straight towards a splash. Guard the camera plane at close range.
 vec2 projected=speed.xy-speed.z*q.xy/min(-.16,q.z);
 float rate=length(projected);
 vec2 along=rate>.005?projected/rate:vec2(0.,1.);
 mat2 shape=mat2(along.y,-along.x,along.x,along.y);
 vec2 axis=vec2(1.,1.+min(2.13,.54*rate));
 float radius=min(bead.w,max(.00001,-.013*q.z));
 q.xy+=shape*(position.xy*axis)*radius;
 disc=position.xy;
 shine=(mat3(viewMatrix)*sun).xy*shape;
 tint=vec4(sky,flight.w*smoothstep(.17,.41,-q.z));
 gl_Position=projectionMatrix*q;
}`;
const fragmentShader=`
varying vec2 disc,shine;
varying vec4 tint;
void main(){
 if(tint.a<0.){
  float v=disc.y;
  float u=disc.x+.126*sin(5.16*v+shine.y)+.048*sin(13.*v-1.64*shine.y);
  float s=u*(13.1+6.*v)+shine.y+.65*sin(6.3*v);
  float streak=sin(s)+.37*sin(2.76*s-9.*v);
  float side=.819-abs(u)-.92*v+.109*streak;
  float edge=min(side,.84-v+.108*streak);
  float aa=clamp(.72*fwidth(edge),.009,.16);
  float film=smoothstep(-aa,aa,edge)*smoothstep(.0,.26,v);
  // The centre transmits most of the background. Only a thin, broken
  // lip and a few strands catch light before the sheet breaks up.
  float rim=1.-smoothstep(.003,.056+aa,edge);
  float thread=smoothstep(.43,1.34,streak);
  float light=.36+.84*rim+.49*thread+.19*shine.x;
  float alpha=.092+.22*thread+.39*rim*(.68+.31*streak);
  gl_FragColor=vec4(tint.rgb*light,-tint.a*film*alpha);
  return;
 }
 float r=length(disc);
 float aa=clamp(.63*fwidth(r),.02,.42);
 float film=1.-smoothstep(.863-aa,.863+aa,r);
 float rim=smoothstep(.34,.84,r);
 vec2 q=disc-.58*shine;
 float glint=1.-smoothstep(.046,.39+aa,length(q));
 float fade=.44+.19*rim+.34*glint;
 vec3 light=tint.rgb*(.74+.49*rim+1.74*glint);
 gl_FragColor=vec4(light,tint.a*film*min(1.,fade));
}`;
export function createSpray(group,U,shader,reduced,wet){
 const count=reduced?72:128;
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 g.setIndex([0,1,2,0,2,3]);
 const stride=10,drops=new Float64Array(count*stride);
 const stream=new T.InstancedInterleavedBuffer(new Float32Array((count+count/4)*8),8).setUsage(T.DynamicDrawUsage);
 g.setAttribute('bead',new T.InterleavedBufferAttribute(stream,4,0));
 g.setAttribute('flight',new T.InterleavedBufferAttribute(stream,4,4));
 const material=shader(U,vertexShader,fragmentShader);
 material.name='Water beads';
 material.transparent=true;material.depthWrite=false;material.forceSinglePass=true;
 const mesh=new T.Mesh(g,material);
 mesh.name='Swimmer spray';
 mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
 mesh.renderOrder=13;group.add(mesh);
 const rand=random(794013);
 let next=0;
 function clear(){
  drops.fill(0);mesh.visible=false;next=g.instanceCount=0;
 }
 clear();
 // Consecutive beads in a lobe have related launch angles. A few
 // lighter satellites lift above the denser water at its base.
 function cast(x,y,vx,vy,spread,power,n,t){
  if(!wet(x,y))return;
  const limit=Math.ceil(n*(reduced?.57:1));
  let a=0,reach=0,lift=0;
  for(let j=0;j<limit;j++){
   if(j%4===0){
    a=6.283185*rand();reach=.42+rand()*.93;
    lift=.89+1.77*rand();
   }
   const theta=a+.57*(rand()-.5),dx=cos(theta),dy=sin(theta);
   const d=spread*(.61+.52*rand()),i=next;
   if(!wet(x+dx*d,y+dy*d))continue;
   const momentum=.69+.34*rand(),r=rand(),u=sqrt(power);
   const radial=(.58+1.45*power)*reach*momentum;
   drops[i]=x+dx*d;drops[i+1]=y+dy*d;
   drops[i+2]=vx*momentum+dx*radial;drops[i+3]=vy*momentum+dy*radial;
   drops[i+4]=min(2.70,lift*(.79+rand()*.49)*u);
   drops[i+5]=(.00124+.0043*r*r*r)*(.64+.54*u);
   drops[i+6]=t+.035*rand();
   drops[i+7]=.57+.36*rand();
   drops[i+8]=dx*power;drops[i+9]=dy*power;
   next=(next+stride)%drops.length;
  }
 }
 function advance(t,L,disturb){
  let used=0;
  const data=stream.array;
  for(let i=0;i<drops.length;i+=stride){
   if(!drops[i+7])continue;
   const age=t-drops[i+6];
   if(age<0)continue;
   const vz=drops[i+4],r=drops[i+5],duration=vz/4.905;
   const dt=min(age,duration);
   const x=drops[i]+drops[i+2]*dt,y=drops[i+1]+drops[i+3]*dt;
   if(age>=duration){
    if(r>.0034&&wet(x,y))disturb(x,y,.125,-r*.29,r*12);
    drops[i+7]=0;
    continue;
   }
   const z=dt*(vz-4.905*dt);
   // One trailing sheet per group, carried by the same radial velocity
   // as its leading bead. It opens, splits and collapses before the arc ends.
   if(i%(4*stride)===0){
    const dx=drops[i+8],dy=drops[i+9],power=sqrt(dx*dx+dy*dy);
    const life=dt/min(.203,.61*duration),run=.031+.82*dt;
    if(power>.19&&life<1&&z>.006&&wet(x-dx*run,y-dy*run)){
     data[used++]=x-dx*run;data[used++]=y-dy*run;data[used++]=L+.0015;
     data[used++]=-(.011+.047*power)*(.68+.38*sin(3.14*life));
     data[used++]=dx*run;data[used++]=dy*run;
     data[used++]=z*(1-life*life)*.89;
     data[used++]=(.68+.26*power)*min(1,2.7*(1-life))*min(1,43*z);
    }
   }
   data[used++]=x;data[used++]=y;data[used++]=L+z;data[used++]=r;
   data[used++]=drops[i+2];data[used++]=drops[i+3];data[used++]=vz-9.81*dt;
   data[used++]=drops[i+7]*min(1,max(0,71*z));
  }
  g.instanceCount=used/8;
  if(used){
   stream.clearUpdateRanges();stream.addUpdateRange(0,used);stream.needsUpdate=true;
  }
 }
 function show(reflected){mesh.visible=!reflected&&g.instanceCount>0}
 function dispose(){group.remove(mesh);g.dispose();material.dispose()}
 return {cast,advance,show,clear,dispose};
}
