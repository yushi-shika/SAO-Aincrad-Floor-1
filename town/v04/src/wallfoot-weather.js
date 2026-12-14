// Weathering on the existing geometry. The membrane sits on the four
// actual offsets of R07. In particular the bands below the string course
// step back by more than a metre. Nothing is projected across empty air.
import {wallfootOutletStain} from './drainage-weather.js';
import {runner} from './wallfoot-ivy.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
export const stainVertex=`
attribute vec2 treatment;
varying vec2 f;
varying vec2 local;
varying vec3 point;
void main(){
 f=treatment;local=uv;
 point=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectWorld(point);
}`;
export const stainFragment=`
uniform highp sampler3D wearTex;
varying vec3 point;
varying vec2 local;
varying vec2 f;
float noiseAt(vec3 p){return texture(wearTex,p).r;}
void main(){
 vec2 q=local;vec3 p=point;
 float cluster=noiseAt(p*.364);
 float mineral=noiseAt(p*1.238);
 float dust=noiseAt(p*4.883);
 float seed=.36*cluster+.37*mineral+.27*dust;
 float growth=smoothstep(.432,.618,seed+.037*dust);
 vec3 shadeTone=vec3(.356,.373,.408);
 vec3 damp=vec3(.431,.451,.395);
 vec3 lichen=vec3(.31,.429,.196);
 vec3 film=vec3(1.);
 if(f.x<.5){
  // Capillary tide at the foot, interrupted by pale, dried salt and
  // a fine line of runoff carried down from the projecting drip course.
  float z=q.y;
  float run=noiseAt(p*vec3(1.712,1.712,.113));
  float thread=noiseAt(p*vec3(5.31,5.31,.259));
  float drip=smoothstep(.521,.648,.26*mineral+.49*run+.25*thread);
  float feather=smoothstep(-.14,.87,1.-z*.94+cluster-.55-.36*growth);
  float algae=smoothstep(.453,.654,seed+.075-z*.084);
  float wash=.113+.542*drip;
  float edge=1.-smoothstep(.0,.361+run*.98,2.772-z);
  float trail=(1.-smoothstep(-.038,.52,3.21-z))*smoothstep(3.15,3.232,z);
  float below=(1.-smoothstep(2.749,2.779,z))*edge;
  float line=smoothstep(2.763,2.801,z)*(1.-smoothstep(3.202,3.217,z));
  float up=(1.-smoothstep(3.29,3.61+run*1.588,z))*trail;
  film=mix(film,mix(damp,lichen,algae),.595*feather+.258*algae);
  film*=mix(vec3(1.),vec3(.408,.383,.335),wash*(below*.84+line*.43+up*.67));
  float seam=1.-smoothstep(.037,.351,abs(2.772-z));
  film*=1.-.231*seam-.161*(1.-smoothstep(.106,.42,z));
 }else if(f.x<1.5){
  // Keep contact dark where the wall cuts through the ground. On the
  // shaded flank the shadow reaches further than the sheltered moss.
  float extent=mix(1.71,4.53,f.y);
  float cut=1.-smoothstep(.0,extent,q.y+.22*(cluster-.5));
  float low=1.-smoothstep(.0,.864+.253*mineral,q.y);
  float fringe=1.-smoothstep(.0,1.684,q.y+.59*(mineral-.5));
  film*=mix(vec3(1.),shadeTone,.414*low+cut*(.16+.44*f.y));
  film*=mix(vec3(1.),mix(damp,lichen,growth),fringe*(.152+.481*growth));
 }else{
  float contour=1.-smoothstep(.17,1.,length(q));
  float h=1.-smoothstep(.15,1.,abs(q.y));
  if(f.x<2.5){
   // Leaf light is broken up into islands, not a solid dark decal.
   float shadow=contour*(.35+.512*growth+.076*seed);
   film=mix(film,mix(lichen,shadeTone,.63),shadow*f.y);
  }else if(f.x<3.5){
   float draw=(1.-smoothstep(.36,.993,abs(q.x)-.16*(mineral-.5)))*h;
   float run=noiseAt(p*vec3(2.751,2.751,.322));
   float veil=smoothstep(.374,.668,.38*run+.221*mineral+.399*seed);
   film=mix(film,mix(damp,lichen,.43*growth),draw*(.492+.386*veil));
   film*=1.-.382*contour;
  }else if(f.x<4.5){
   float weight=(1.-smoothstep(.125,1.,dot(q,q)))*(.83+.155*mineral);
   film=mix(film,mix(shadeTone,damp,.831*growth),weight);
  }else{
   float edge=1.-smoothstep(.517,1.,abs(q.x)+.049*mineral);
   film=mix(film,shadeTone,edge*h*(.637+.307*seed));
  }
 }
 gl_FragColor=vec4(mix(vec3(1.),film,1.-smoothstep(49.,104.,distance(cameraPosition,p))),1.);
}`;
export function stainMaterial(shader,U,air){
 const m=shader(U,air+stainVertex,stainFragment);
 Object.assign(m,{name:'R07 / rain and leaf shade',transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-.31,polygonOffsetUnits:-1,blending:T.CustomBlending,
  blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  forceSinglePass:true});
 return m;
}
const {sin,cos,max,min,tan,PI,ceil}=Math;
const faces=[[5.374,-.204,2.069],[4.36,2.074,2.772],[5.5465,2.777,3.202],[4.36,3.211,8.136]];
export function rains(b,world,z0,shade){
 const xyz=[],uv=[],treatment=[],index=[],c=cos(b.yaw),s=sin(b.yaw);
 function plane(u0,u1,v0,v1,code,wide,point,tc,ny=1,nx=1){
  if(v0>=v1||u0>=u1)return;
  const off=xyz.length/3;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=u0+(u1-u0)*i/nx,v=v0+(v1-v0)*j/ny;
   xyz.push(...point(u,v));uv.push(...tc(u,v));treatment.push(code,wide);
   if(j&&i){
    const k=off+j*(nx+1)+i;
    index.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1);
   }
  }
 }
 function wall(code,x,z,w,h,value=0){
  for(const [face,a,d] of faces){
   const edge=min(15.906,(464+face)*tan(PI/92));
   const v=face+.007;
   plane(max(-edge,x-w),min(edge,x+w),max(a,z-h),min(d,z+h),code,value,
    (u,y)=>[u*c+v*s,-u*s+v*c,y-z0],code?(u,y)=>[(u-x)/w,(y-z)/h]:(u,y)=>[u,y]);
  }
 }
 function ground(code,x,v,w,d,strength=0){
  plane(x-w,x+w,v-d,v+d,code,strength,
   (u,y)=>{
    const dx=u*c+y*s,dy=-u*s+y*c;
    return [dx,dy,world.height(b.x+dx,b.y+dy)-z0+.018];
   },code===1?(u,y)=>[u,y-5.379]:(u,y)=>[(u-x)/w,(y-v)/d],ceil(d*2),ceil(w*1.8));
 }
 wall(0,0,2.37,15.92,2.75);
 ground(1,0,7.65,16.105,2.344,shade);
 for(const p of b.patches){
  const half=p.full?1.079+p.wet*1.83:.743+p.wet*.592;
  wall(2,p.u-.13,3.074-.251*p.fall,half+.619,.873+.67*p.fall,.847);
  const up=runner(p);
  if(up>0)wall(2,p.u-.177,3.14+.279*up,half+.716,.67+.766*up,.793);
  ground(4,p.u,5.446,half*1.634,1.024);
 }
 if(b.hole!==null){
  const stain=wallfootOutletStain(b);
  wall(3,b.hole,stain.wallZ,stain.wallW,stain.wallH);
  if(stain.wetGround)ground(4,b.hole,stain.groundY,stain.groundW,stain.groundD);
 }
 // Both halves of a pier cast on their respective wall panels.
 for(const sign of [-1,1]){
  const other=sign===b.side;
  if(other?b.i===0:b.i===21)continue;
  const i=other?b.i-1:b.i,h=(b.side>0?i:45-i)%3===2?7.587:5.746;
  wall(5,15.851*sign,h*.334,2.817,h*.794);
 }
 if(b.pier)ground(4,b.pier.x+sin(b.pier.turn)*6.3,6.047,b.pier.big?2.871:2.331,2.316);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('treatment',new T.Float32BufferAttribute(treatment,2));
 g.setIndex(index);return g;
}
