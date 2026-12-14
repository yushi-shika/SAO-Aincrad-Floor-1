import * as T from '../../../work/node_modules/three/build/three.module.js';
import {CY,N,M,R} from './region.js';
import {rockPlates} from './karst-mineral.js';
import {common} from './deform.js';

// The broad fields of one exposure: a pale weathered skin, lighter massive
// members and darker muddy ones, grey-black curtains where run-off feeds a
// film of cyanobacteria and a bleached crust on the faces open to the sky.
// The outline and the detailed stone both start here, so a face keeps its
// value while one is exchanged for the other.
const mass=`
vec3 chalkMass(vec3 n,float cloud,float grain,float course,float seep,out float stain){
 float face=1.-abs(n.z);
 vec3 skin=mix(vec3(.392,.405,.412),vec3(.553,.528,.475),smoothstep(.3,.72,.58*cloud+.42*grain));
 skin*=mix(.78,1.08,smoothstep(.37,.63,course));
 stain=smoothstep(.49,.66,.6*seep+.22*cloud+.18*course)*smoothstep(.2,.75,face);
 skin=mix(skin,skin*vec3(.45,.47,.51),.8*stain);
 return mix(skin,vec3(.575,.578,.553),.34*smoothstep(.5,.96,n.z));
}`;

const limestone=`
float chalkLot(float v){return fract(sin(v*12.9898+4.137)*43758.5453);}
float chalkLot(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
// Share of a pixel covered by a crack of half-width w. All three in metres.
float chalkLine(float d,float w,float px){
 return clamp((min(d+.5*px,w)-max(d-.5*px,-w))/px,0.,1.);
}
// Gradient along the surface of a value that is linear across a triangle.
vec3 chalkGrad(vec3 n,vec3 dx,vec3 dy,float value){
 vec3 a=cross(dy,n),b=cross(n,dx);
 float d=dot(dx,a);
 return (dFdx(value)*a+dFdy(value)*b)*sign(d)/max(.000000001,abs(d));
}
// One regional set of parallel joints. Returns the distance over the surface
// to the nearest plane, the side the sample is on and a number for that
// plane. A face lying in the joint plane itself shows no line.
float chalkJoint(vec3 p,vec3 n,vec3 axis,float gap,float shift,float key,out float lot,out vec3 across,out float side){
 float c=dot(p,axis)/gap+shift;
 float cell=floor(c+.5);
 lot=chalkLot(vec2(mod(cell,251.),key));
 float off=c-cell-.52*(fract(lot*7.77)-.5);
 across=axis-n*dot(axis,n);
 float run=length(across);
 across/=max(run,.001);
 side=off<0.?-1.:1.;
 return mix(9.,abs(off)*gap/max(run,.25),smoothstep(.25,.5,run));
}
// Convert a height in metres to a tangential slope. Combining layers before
// differentiation keeps the pits, lichen and cleavage in one tangent frame.
vec3 chalkLift(vec3 n,vec3 dx,vec3 dy,float height){
 vec3 slope=chalkGrad(n,dx,dy,height);
 return slope*min(.94,.63/max(.001,length(slope)));
}`;

const {sin,cos,abs,min,max,hypot,round,floor,ceil,PI,atan2,asin}=Math;

// A small two-view bake lives only as long as a nearby outcrop. The red and
// green bytes record the closest face to the sun, blue and alpha the height
// seen from above. Both projections use the actual worn, stepped silhouette.
function depthPass(a,indices,count,map,size,channel){
 for(let j=0;j<count;j+=3){
  const i=3*indices[j],k=3*indices[j+1],l=3*indices[j+2];
  const x=a[i],y=a[i+1],z=a[i+2],u=a[k],v=a[k+1],r=a[l],s=a[l+1];
  const x0=max(0,ceil(min(x,u,r))),x1=min(size-1,floor(max(x,u,r)));
  const y0=max(0,ceil(min(y,v,s))),y1=min(size-1,floor(max(y,v,s)));
  if(x0>x1||y0>y1)continue;
  const d=(u-x)*(s-y)-(v-y)*(r-x);
  if(abs(d)<1e-7)continue;
  const ux=(s-y)/d,uy=(x-r)/d,vx=(y-v)/d,vy=(u-x)/d;
  const f=a[k+2]-z,g=a[l+2]-z;
  for(let row=y0;row<=y1;row++){
   let b=(x0-x)*ux+(row-y)*uy,c=(x0-x)*vx+(row-y)*vy;
   let offset=4*(row*size+x0)+channel;
   for(let col=x0;col<=x1;col++,b+=ux,c+=vx,offset+=4){
    // Never borrow a neighbouring pixel from across a deep cleft.
    if(b< -1e-8||c< -1e-8||b+c>1+1e-8)continue;
    const depth=round(z+b*f+c*g);
    if(depth>map[offset]*256+map[offset+1]){
     map[offset]=depth>>8;map[offset+1]=depth&255;
    }
   }
  }
 }
}
// Keep the projection footprint and its shader falloff in the same units.
const shadowReach=q=>min(26,max(4,q.high*3.18+3));

export function bake(q,geometry,count,sun,phone,live=null,scratch={}){
 const n=phone?192:320;
 const p=geometry.attributes.position.array,idx=geometry.index.array;
 const axis=hypot(sun.x,sun.y),c=axis>1e-7?sun.x/axis:1,s=axis>1e-7?sun.y/axis:0;
 const initial=!live;
 if(initial){
  let radius=2;
  for(let i=0;i<p.length;i+=3)radius=max(radius,hypot(p[i]-q.x,p[i+1]-q.y,p[i+2]-q.z)+1.5);
  const map=new T.DataTexture(new Uint8Array(n*n*4),n,n,T.RGBAFormat,T.UnsignedByteType);
  map.name='Limestone, sunlight and shelter';
  // Exact texels keep empty pixels strictly zero while shadeAt performs manual 2x2 PCF.
  map.minFilter=map.magFilter=T.NearestFilter;
  live={stoneDepth:{value:map},stoneFrame:{value:new T.Vector4(q.x,q.y,q.z,.5/radius)},
        stoneDir:{value:new T.Vector3()},stoneReach:{value:new T.Vector2(q.r,shadowReach(q))}};
 }
 const map=live.stoneDepth.value,bytes=map.image.data,scale=live.stoneFrame.value.w;
 // Only the sun moves. Reuse both the upload and the invariant top view.
 if(!initial)for(let i=0;i<bytes.length;i+=4){bytes[i]=0;bytes[i+1]=0}
 if(!scratch.points||scratch.points.length<p.length)scratch.points=new Float64Array(p.length);
 const a=scratch.points;
 for(let view=0;view<(initial?2:1);view++){
  for(let i=0;i<p.length;i+=3){
   const x=p[i]-q.x,y=p[i+1]-q.y,z=p[i+2]-q.z,along=c*x+s*y;
   const u=view?x:y*c-x*s,v=view?y:z*axis-along*sun.z;
   const d=view?z:x*sun.x+y*sun.y+z*sun.z;
   a[i]=(u*scale+.5)*n-.5;a[i+1]=(v*scale+.5)*n-.5;a[i+2]=(d*scale+.5)*65535;
  }
  depthPass(a,idx,count,bytes,n,2*view);
 }
 map.needsUpdate=true;
 live.stoneDir.value.copy(sun);
 return live;
}
// The shadow receiver reuses precisely the polar triangles beneath the
// stones. Even when a rib crosses several changes of grade, no decal floats
// above the slope. The lake and its dry fringe stay outside these triangles.
export function receiver(q,world,sun){
 const step=R/M,a=2*PI/N,r=hypot(q.x,q.y-CY);
 const extra=shadowReach(q);
 const span=q.r+extra+step;
 const lo=max(0,floor((r-span)/step)),hi=min(M,ceil((r+span)/step));
 const heading=atan2(q.x,CY-q.y)/a,arc=r<=span?N/2:ceil(asin(span/r)/a)+1;
 const start=floor(heading)-arc,stop=floor(heading)+arc+1;
 const vertices=[],indices=[],row=stop-start+1;
 const {levels,z}=world;
 for(let j=lo;j<=hi;j++)for(let i=start;i<=stop;i++){
  const k=(i+N)%N,id=j===0?0:1+(j-1)*N+k;
  const x=j*step*sin(k*a),y=CY-j*step*cos(k*a);
  vertices.push(x,y,z[id]);
  if(j===lo||i===start)continue;
  // Omit cells beyond the light cone and any triangle touching the wet mask.
  const u=x-q.x,v=y-q.y;
  const slide=min(extra,max(0,-u*sun.x-v*sun.y));
  if(hypot(u+slide*sun.x,v+slide*sun.y)>q.r+step+3)continue;
  const b=k===0?id+N-1:id-1,c=id,d=max(0,c-N),f=max(0,b-N);
  if(levels[b]>-90||levels[c]>-90||levels[f]>-90||levels[d]>-90)continue;
  const t=vertices.length/3-1;
  indices.push(t-row-1,t-1,t,t-row-1,t,t-row);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
 return g;
}

const occlusion=`
uniform sampler2D stoneDepth;
uniform vec4 stoneFrame;
uniform vec3 stoneDir;
float unpackStone(vec2 code){
 return (dot(code,vec2(256.,1.))/257.-.5)/stoneFrame.w;
}
float disk(vec2 uv,float z,float blur){
 vec2 raw=texture2D(stoneDepth,uv).rg;
 if(raw.x+raw.y<.002)return 0.;
 float d=unpackStone(raw);
 return smoothstep(.0,blur,d-z);
}
float shadeAt(vec3 p,float nl){
 float along=length(stoneDir.xy);
 vec2 dir=along>1e-7?stoneDir.xy/along:vec2(1.,0.);
 vec2 local=vec2(dot(p.xy,vec2(-dir.y,dir.x)),p.z*along-stoneDir.z*dot(p.xy,dir));
 vec2 uv=.5+local*stoneFrame.w;
 float edge=max(abs(uv.x-.5),abs(uv.y-.5));
 if(edge>.493)return 0.;
 float px=1./float(textureSize(stoneDepth,0).x),unit=px/stoneFrame.w;
 float z=dot(p,stoneDir)+unit*(.315+.493/max(.21,nl));
 vec2 q=uv/px-.5;
 vec2 f=fract(q),origin=uv-px*f;
 float blur=unit*1.49;
 float n=mix(disk(origin,z,blur),disk(origin+vec2(px,0.),z,blur),f.x);
 float m=mix(disk(origin+vec2(0.,px),z,blur),disk(origin+vec2(px),z,blur),f.x);
 return mix(n,m,f.y)*(1.-smoothstep(.462,.493,edge));
}
vec2 skyCollar(vec3 p){
 vec2 centre=p.xy*stoneFrame.w;
 float edge=max(abs(centre.x),abs(centre.y));
 if(edge>.484)return vec2(0.);
 float shade=0.,collar=0.;
 for(int i=0;i<4;i++){
  vec2 dir=vec2(i<2?-1.:1.,i==0||i==3?-1.:1.);
  vec2 q=.5+centre+dir*.174*stoneFrame.w;
  if(max(abs(q.x-.5),abs(q.y-.5))<.495){
   vec2 raw=texture2D(stoneDepth,q).ba;
   if(raw.x+raw.y>=.002){
    float dz=unpackStone(raw)-p.z;
    shade+=smoothstep(.149,.65,dz);
    collar+=smoothstep(-.06,.26,dz);
   }
  }
  #ifndef POCKET
  vec2 t=.5+centre+vec2(-dir.y+.31*dir.x,dir.x+.31*dir.y)*.511*stoneFrame.w;
  if(max(abs(t.x-.5),abs(t.y-.5))<.495){
   vec2 rawFar=texture2D(stoneDepth,t).ba;
   if(rawFar.x+rawFar.y>=.002){
    float fdz=unpackStone(rawFar)-p.z;
    shade+=.68*smoothstep(.371,1.74,fdz);
    collar+=.52*smoothstep(-.04,.55,fdz);
   }
  }
  #endif
 }
 float keep=1.-smoothstep(.445,.484,edge);
 #ifdef POCKET
 return vec2(shade*.218,collar*.25)*keep;
 #else
 return vec2(shade*.14881,collar*.1645)*keep;
 #endif
}
float skyAt(vec3 p){return skyCollar(p).x;}
`;
export const floorVertex=`
varying vec3 point,look;
void main(){
 point=position;look=eyePoint()-position;
 gl_Position=projectWorld(position);
}`;
export const floorFragment=occlusion+`
uniform float reveal,twilight;
uniform vec2 stoneReach;
uniform highp sampler3D wearTex;
varying vec3 point,look;
void main(){
 float w=reveal*(1.-smoothstep(52.,84.,length(look)));
 vec3 p=point-stoneFrame.xyz;
 float dry=texture(wearTex,point*.773).r,ash=texture(wearTex,point*2.494).r;
 // A low winter sun can throw the projected shadow beyond the last dry
 // terrain cell. Feather the remote end before the receiver is cropped.
 float reach=(length(p.xy)-stoneReach.x)/stoneReach.y;
 float shade=shadeAt(p,.65)*(1.-.681*twilight)*(1.-smoothstep(.41,.935,reach));
 vec2 sc=skyCollar(p+vec3((vec2(dry,ash)-.5)*.19,0.));
 float foot=sc.x,collar=sc.y;
 float tight=smoothstep(.04,.55,collar)*(.65+.35*dry);
 float contact=1.-(1.-.58*shade)*(1.-.72*foot)*(1.-.32*tight);
 vec3 light=max(vec3(.16),vec3(1.)-w*contact*vec3(.88,.81,.73));
 // Weathered limestone grit and damp humus soften the turf-to-stone seam.
 float grit=smoothstep(.19,.74,.52*dry+.48*ash);
 float silt=smoothstep(.08,.56,max(foot,collar*.88)+.16*(dry-.5))*(.38+.62*grit);
 light*=1.-.18*w*silt*(1.-ash);
 gl_FragColor=vec4(light*(1.-w*silt*vec3(.07,.22,.28)),1.);
}`;

export const stoneVertex=`
attribute vec4 bedrock;
attribute float stratumGap;
varying vec3 point,look,polish;
varying vec4 stone;
varying float veil,blend,above;
#ifdef DISTANT
uniform float cover[SITES];
#else
uniform float reveal;
attribute vec3 trace;
varying vec3 mark;
#endif
void main(){
 point=position;
 look=eyePoint()-point;
 stone=bedrock;
 veil=haze(point);
 polish=normal;
 above=8.*stratumGap;
 #ifdef DISTANT
 blend=cover[int(bedrock.w)];
 #else
 blend=reveal;
 mark=trace;
 #endif
 gl_Position=projectWorld(point);
}`;

// Calcite septa cut through an oblique colony. Small off-centre corallites
// share the same matrix, so the marks weather away into the grain.
const calcite=`
float corallite(vec2 q,float r,float tilt,float grains,float wear){
 q.y+=tilt*q.x;
 q/=r;
 q+=vec2(grains-.5,wear-.5)*.149;
 float a=atan(q.y,q.x+.00002);
 float d=length(q)*(1.+.067*sin(3.*a+tilt)+.029*sin(7.*a)+.16*(grains-.5));
 float ring=1.-smoothstep(.013,.052+.057*grains,abs(d-.906));
 vec2 offset=q+vec2(.17+.36*tilt,-.143);
 float t=atan(offset.y,offset.x+.00002);
 float spoke=sin(11.*t+1.91*d+tilt+.74*sin(t*4.)+.51*sin(t*3.+d));
 float aa=.13+.34*(1.-smoothstep(.11,.74,length(offset)));
 float ribs=(1.-smoothstep(.042,.438+aa,abs(spoke)))*smoothstep(.07,.37,length(offset))*(1.-smoothstep(.76,.91,d));
 float centre=1.-smoothstep(.032,.19,length(offset));
 float shell=max(ring,ribs*.965+centre*.19);
 float gap=.194+.806*smoothstep(.162,.613,.46*grains+.41*wear+.13*sin(3.*a+d));
 float etch=1.-smoothstep(.013,.081,abs(d-1.014));
 return shell*gap-.149*etch-.117*centre-.079*(1.-smoothstep(.684,.97,d));
}
float corals(vec2 p,float grain,float wear,float cell){
 if(dot(p,p)>.097)return 0.;
 float a=cell*31.;
 p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
 // An oblique section through a solitary horn among smaller fragments.
 if(cell>.912&&cell<1.){
  float horn=corallite(p*vec2(.625,1.),.081,.41,grain,wear);
  horn+=corallite(p.yx+vec2(.089,.068),.034,.155,grain,wear);
  return horn;
 }
 p*=cell>.95?1.16:.974;
 float f=corallite(p,.071,.29,grain,wear);
 f+=corallite(p+vec2(.111,.037),.053,-.21,grain,wear);
 f+=corallite(p-vec2(.095,.036),.041,-.11,grain,wear);
 if(cell>.89){
  f+=corallite(p+vec2(.054,-.081),.043,.22,grain,wear);
  f+=corallite(p-vec2(.021,.099),.046,.37,grain,wear);
 }else f+=corallite(p-vec2(.097,-.065),.046,.26,grain,wear);
 if(cell>1.||cell<.878){
  f+=corallite(p+vec2(.161,.113),.031,.31,grain,wear);
  f+=corallite(p+vec2(-.029,.111),.041,-.317,grain,wear);
  f+=corallite(p+vec2(-.147,-.091),.023,-.27,grain,wear);
 }
 return min(1.,f);
}`;

export function rockFragment(canopy){
 return common+`
#define ROCK_ARRAYS_DECLARED
varying vec3 point,look,polish;
varying vec4 stone;
varying float veil,blend,above;
uniform highp sampler3D wearTex;
float rockNoise(vec3 p){return texture(wearTex,p).r;}
`+mass+`
#ifndef DISTANT
uniform float fronds;
varying vec3 mark;
`+occlusion+canopy+calcite+rockPlates+limestone+`
#endif
void main(){
 vec3 eye=normalize(look);
 float dist=length(look);
 vec3 dx=-dFdx(look),dy=-dFdy(look);
 vec3 n=normalize(cross(dx,dy));
 if(dot(n,eye)<0.)n=-n;
 float l=stone.y,age=stone.z;
 float shade=0.,moss=0.,wet=0.,pan=0.,pile=0.;
 vec3 p=point;
 mat3 axis=mat3(.48,.64,-.6,-.8,.6,0.,.36,.48,.8);
 vec3 skew=axis*p;
 float near=1.-smoothstep(32.,79.,dist);
 // Below the lake terrace the beds are silver grey. Exposed high country
 // has a cooler matrix, and the sheltered pasture keeps an iron cream cast.
 float shore=smoothstep(537.,988.,p.x)*(1.-smoothstep(14.,25.,p.z));
 float upland=smoothstep(1221.,2325.,p.y)*smoothstep(18.,39.,p.z);
 vec3 stoneCast=mix(vec3(1.06,1.008,.93),vec3(.955,.992,1.04),shore);
 stoneCast=mix(stoneCast,vec3(.86,.895,.93),upland);
 float plant=0.;
 // Exactly one of the two silhouettes owns a sample in the overlap.
 float dither=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
 #ifdef DISTANT
  float fade=1.-smoothstep(216.,357.,dist);
  if(dither>=fade||dither<blend||(mirrorHeight>0.&&point.z<mirrorHeight-.011))discard;
 #endif
 float grain=rockNoise(skew*.541);
 float cloud=rockNoise(p*vec3(.074,.074,.113));
 float course=rockNoise(vec3(p.xy*.04,p.z*.202+.063*cloud));
 float damp=rockNoise(p*vec3(.232,.234,.047));
 vec3 plane=n,soft=normalize(polish);
 if(dot(soft,n)<0.)soft=-soft;
 float worn=max(0.,soft.z);
 vec3 massN=normalize(mix(plane,soft,.34+.56*worn*worn));
 float stain;
 vec3 tint=chalkMass(massN,cloud,grain,course,damp,stain)*stone.x;
 // The same field places the moss in both. Detail only sharpens its edge.
 float sward=.392*age+.442*cloud+.207*grain+.124*massN.z;
 #ifdef DISTANT
  // Smooth rain-worn crowns so distant slabs never show flat pie-slice caps,
  // while keeping crisp angular faces and matching the close soil-to-rock seam.
  n=massN;
  tint*=.9+.26*(grain-.5)+.16*(damp-.5);
  float splash=1.-smoothstep(.02,.48+.24*damp,above+.18*(grain-.5));
  float soil=1.-smoothstep(.02,.20,above+.08*(grain-.5));
  vec3 earthTint=mix(vec3(.39,.34,.22),vec3(.46,.39,.27),upland);
  tint*=mix(vec3(1.),earthTint,.55*soil+.28*splash);
  l*=1.-.32*soil-.12*splash;
  float turf=1.-smoothstep(.02,.36+.16*damp,above+.14*(grain-.5));
  moss=smoothstep(.72,.86,sward+.04*smoothstep(.5,.95,n.z)+.15*turf*(1.-.45*upland));
 #else
  // On a convex break both normal fields turn outwards. On the dark side
  // of a spall they turn inwards. Only the former exposes fresh chalk.
  vec3 u=cross(dy,n),v=cross(n,dx);
  float jac=dot(dx,u);
  float turn=(dot(dFdx(soft),u)+dot(dFdy(soft),v))*sign(jac)/max(.000000001,abs(jac));
  float flatTop=smoothstep(.60,.93,worn);
  float recession=smoothstep(.27,3.64,-turn)*(1.-.80*flatTop);
  float bevel=smoothstep(.029,.271,1.-dot(n,soft))*smoothstep(.14,2.26,turn)*(1.-.68*smoothstep(.72,.96,worn));
  float lip=smoothstep(.919,1.023,l);
  // Rain rounds an upward face and soil softens the ground lip; walls keep broken planes.
  float baseSoft=1.-smoothstep(.04,.30,above);
  n=normalize(mix(n,soft,min(.96,.264+.351*bevel+.58*worn*worn+.34*baseSoft)));
  vec3 local=p-stoneFrame.xyz;
  float sunHit=max(.0,dot(n,sun));
  float hush=skyAt(local+n*.13);
  float woodland=1.-groveShadow(p);
  shade=1.-(1.-shadeAt(local,sunHit))*(1.-woodland*.83);
  l*=1.-.542*hush;
  float grit=rockNoise(p.yzx*vec3(6.197,5.81,5.67));
  float pore=rockNoise(skew.yzx*3.717);
  float sand=rockNoise(axis*skew*1.296);
  // Coarse shell impressions and the finer grains exposed at a break
  // respond to light from the same direction, in the same world space.
  // Use the continuous normal field to choose a projection. Otherwise a
  // single fossil inclusion is cut in half at every triangulated edge.
  // A recessed splinter can be almost perpendicular to the vertex
  // normal. Fade back to its own plane before the texture stretches.
  float grainTilt=.835*smoothstep(.177,.832,dot(plane,soft));
  vec3 projection=normalize(mix(plane,soft,grainTilt));
  vec3 cut=vec3(p.xy*.392,p.z*.471)+vec3(grain,cloud,damp)*.056;
  vec3 pores;
  vec4 fossilBed=chalkSample(cut,projection,78,pores);
  float tooth=clamp(.5+1.72*dot(fossilBed.rgb-.5,vec3(.278,.531,.191)),.06,.934);
  float materialRough=fossilBed.a;
  vec3 scan=fossilBed.rgb;
  #ifdef POCKET
  float fine=.519*pore+.481*tooth;
  float warp=.42*cloud+.58*damp;
  #else
  vec3 small=vec3(p.xy*.977,p.z*1.142)+vec3(.13*cloud,.163*grain,.112*damp);
  vec3 chip;
  vec4 scint=chalkSample(small.zyx,projection.zyx,169,chip);
  pores+=.741*chip.zyx;
  materialRough=mix(materialRough,scint.a,.306);
  float fine=clamp(.5+1.67*dot(scint.rgb-.5,vec3(.311,.572,.117)),.06,.938);
  scan+=.592*(scint.rgb-.5);
  float warp=rockNoise(p*vec3(.211,.211,.077));
  #endif
  scan=mix(vec3(dot(scan,vec3(.285,.565,.15))),scan,.271);
  float matrix=.327*tooth+.226*grain+.213*pore+.234*fine;
  float shelf=max(0.,n.z);
  float face=1.-abs(n.z);
  float toothEdge=tooth-.47*grain-.53*cloud;
  float flecks=.51*fine+.29*tooth+.2*pore;
  float fresh=clamp(.8*bevel+.43*lip,0.,1.);
  float splash=1.-smoothstep(.02,.52+.26*damp,above+.20*(sand-.5)+.20*toothEdge);
  float soil=1.-smoothstep(.02,.22+.08*damp,above+.09*(pore-.5)+.10*toothEdge);
  // One pixel in metres. A line keeps its true width and loses contrast in
  // proportion once it is narrower than that, so nothing shimmers.
  float px=.5*(length(dx)+length(dy));
  float crisp=1.-smoothstep(.01,.045,px);
  float members=1.-smoothstep(34.,62.,dist);

  // The varying is the bed coordinate of this particular tilted formation,
  // one unit a bed. Even beds are the thick resistant members and odd beds
  // the thin recessive ones between them, exactly as the steps are cut.
  float seam=stone.w+.05*(cloud-.5)+.03*(grain-.5)+.017*toothEdge;
  float bedId=floor(seam),level=seam-bedId,split=fract(seam+.5)-.5;
  float thin=mod(bedId,2.),lot=chalkLot(bedId);
  vec3 rise=chalkGrad(plane,dx,dy,stone.w);
  float steep=length(rise);
  rise/=max(steep,.0001);
  // A top that lies in the bedding plane carries no parting. A face across
  // it does, and one bed is then about a metre of that face.
  float cliff=smoothstep(.15,.5,face);
  float sure=smoothstep(.1,.45,steep)*cliff;
  float reach=1./max(steep,.07);
  float calc=rockNoise(vec3(p.xy*.176,seam*.534));
  float marl=rockNoise(vec3(skew.xy*.428,seam*1.041+.162*grain));
  float streak=rockNoise(vec3(p.xy*1.028+.123*cloud,p.z*.102));
  float iron=smoothstep(.426,.674,.422*warp+.261*damp+.201*sand+.116*fine);
  float pits=1.-smoothstep(.236,.417,.481*tooth+.264*fine+.155*pore+.1*sand);
  float inclusion=smoothstep(.606,.787,flecks);
  // Bedding planes open as dark partings, a hand wide where a clay seam has
  // washed out. The bed above shelters a strip of the one below.
  float toBed=abs(split)*reach;
  // A parting is tight for a stretch, then opens where the seam weathers.
  float gape=.0012+.0062*smoothstep(.4,.7,calc)+.007*thin*smoothstep(.45,.7,marl);
  float parting=chalkLine(toBed,gape,px)*sure*(.5+.5*smoothstep(.3,.56,.6*calc+.4*sand));
  float lower=step(split,0.);
  float eave=sure*lower*(1.-smoothstep(0.,.045+.08*lot,toBed));
  float bedLip=sure*(1.-smoothstep(gape,gape+.03,toBed));
  // Thin flags inside a bed, closer together in the recessive members.
  float plies=3.+4.*thin+floor(2.99*lot);
  float ply=abs(fract(level*plies+.3*(marl-.5))-.5)*reach/plies;
  float lamina=chalkLine(ply,.002+.003*thin,px)*sure*smoothstep(.4,.6,.5*marl+.5*sand)*(.3+.7*thin);
  // Two regional joint sets cross every exposure on the same bearings.
  // Master joints pass through the whole sequence. The others stop at
  // the bedding planes, so each bed breaks into its own blocks.
  float wander=.07*(grain-.5)+.028*(pore-.5)+.012*(tooth-.5);
  float lotA,lotB,lotC,sideA,sideB,sideC;
  vec3 acrossA,acrossB,acrossC;
  float gapB=mix(1.27,.63,thin),gapC=mix(1.66,.78,thin);
  float toA=chalkJoint(p,plane,vec3(.862,.498,.092),2.9,wander/2.9,3.,lotA,acrossA,sideA);
  // A top that follows the bedding belongs to one bed, whatever the
  // interpolated coordinate says along its feathered edge.
  bool across=steep>.16;
  float toB=chalkJoint(p,plane,vec3(.862,.498,-.07),gapB,wander/gapB+7.31*lot,bedId,lotB,acrossB,sideB);
  float toC=chalkJoint(p,plane,vec3(-.492,.866,.09),across?gapC:2.3,across?wander/gapC+3.17*lot:wander/2.3,across?bedId+40.:40.,lotC,acrossC,sideC);
  float hasA=step(fract(lotA*57.31),.6),hasB=across?step(fract(lotB*57.31),.46+.22*thin):0.,hasC=step(fract(lotC*57.31),.42+.2*thin);
  // Rain widens a joint into a grike where it reaches an upward face.
  float grike=1.+1.1*shelf;
  float wideA=(.003+.007*fract(lotA*13.7))*grike,wideB=(.001+.0032*fract(lotB*13.7))*grike,wideC=(.0012+.004*fract(lotC*13.7))*grike;
  // No joint is open along its whole length.
  float tight=.45+.55*smoothstep(.34,.58,.5*marl+.5*grain);
  // Every fourth cross joint was healed with white calcite long ago.
  float healed=step(.74,fract(lotC*91.7));
  float jointA=chalkLine(toA,wideA,px)*hasA;
  float jointB=chalkLine(toB,wideB*tight,px)*hasB*tight;
  float jointC=chalkLine(toC,wideC*tight,px)*hasC*tight;
  float rip=max(jointA,max(jointB,jointC*(1.-healed)));
  float vein=jointC*healed*smoothstep(.3,.5,marl);
  float lipA=hasA*(1.-smoothstep(wideA,wideA+.034,toA));
  float lipB=hasB*(1.-smoothstep(wideB,wideB+.024,toB));
  float lipC=hasC*(1.-healed)*(1.-smoothstep(wideC,wideC+.024,toC));
  float gutter=max(hasA*(1.-smoothstep(0.,.11,toA)),max(hasB*(1.-smoothstep(0.,.07,toB)),hasC*(1.-healed)*(1.-smoothstep(0.,.07,toC))));
  // Rounded shoulders either side of an opening, as one tangential slope.
  vec3 chase=sign(split)*rise*bedLip*.5+sideA*acrossA*lipA*.62+sideB*acrossB*lipB*.5+sideC*acrossC*lipC*.5;
  float sutured=0.;
  #ifndef POCKET
  // A stylolite is a pressure-solution seam: a dark, toothed line that
  // keeps to one level of a bed. It is only legible from a few paces.
  if(px<.009){
   float at=.28+.46*chalkLot(bedId+17.);
   vec2 strike=abs(dot(plane.xy,vec2(.6,.8)))>.7?vec2(-.8,.6):vec2(.6,.8);
   float teeth=(abs(fract(dot(p.xy,strike)*29.+1.7*grit)-.5)-.25)*(.5+1.5*pore);
   float toSuture=abs(level-at-.034*teeth)*reach;
   sutured=chalkLine(toSuture,.0014,px)*sure*step(.38,chalkLot(bedId+31.))*smoothstep(.3,.5,calc)*(1.-smoothstep(.004,.009,px));
  }
  #endif
  // Rillenkarren: sharp-crested flutes a few centimetres wide that rain
  // cuts straight down a bare slope from its upper edge.
  vec3 fall=cross(plane,vec3(0.,0.,1.));
  float tilt=length(fall);
  fall/=max(tilt,.001);
  float flute=dot(p,fall)*36.+1.3*(sand-.5);
  float ridge=abs(fract(flute)-.5);
  float fluted=smoothstep(.12,.34,tilt)*(1.-smoothstep(.8,.97,tilt))*(1.-thin)*smoothstep(.5,.66,.55*warp+.45*calc+.2*level-.25*stain)
               *(1.-smoothstep(.003,.011,px))*(1.-fresh);
  chase+=(fract(flute)<.5?-1.:1.)*fall*fluted*.3;

  // Run-off gathers into threads below a weeping parting. The films that
  // live on them stay dark when the stone has dried.
  float flow=.36*damp+.42*streak+.12*sand+.1*tooth;
  float rill=smoothstep(.5,.66,flow)*face;
  float ooze=sure*smoothstep(.2,.96,level)*smoothstep(.42,.62,.55*damp+.45*calc);
  float thread=rill*(.3+.45*stain+.55*ooze);
  // Hollows on a ledge hold the shower longest and dry from their rims.
  float basin=max(0.,soft.z);
  float pool=basin*basin*smoothstep(.43,.56,.42*damp+.3*cloud+.28*sand+.2*pits);
  wet=clamp(.9*thread+.85*pool+.43*splash+.5*gutter*(.35+.65*shelf)+.3*eave*ooze+.14*recession,0.,1.);

  // Per-bed value, fading to the broad fields before the outline takes over.
  tint*=1.+members*cliff*(.24*(lot-.5)-.09*thin+.045);
  tint=mix(tint,tint*vec3(.94,.88,.8),.7*members*cliff*thin);
  tint*=clamp(1.+2.35*(scan-.5)+.34*(sand-.5)+.3*(marl-.5),.42,1.5);
  tint*=1.-.3*pits-.14*recession;
  // An upward face is never one value: grey films between the bleached patches.
  tint*=1.-.24*shelf*smoothstep(.4,.6,.5*warp+.3*marl+.2*grain);
  // A recent break is cream, without the grey skin or anything living.
  tint=mix(tint,vec3(.7,.636,.52)*stone.x*(.78+.44*tooth),.6*fresh*(1.-.6*stain));
  // Rain never reaches the back of a recess. It keeps a warm, dusty face.
  tint=mix(tint,tint*vec3(1.12,1.,.82),.55*hush*face);
  // Iron from the clay seams bleeds a little way into the bed below.
  float rust=iron*clamp(.9*eave+.55*gutter*face+.3*lamina+.16*pits+.2*recession,0.,1.);
  tint=mix(tint,tint*vec3(1.2,.86,.56),.62*rust);
  tint=mix(tint,tint*vec3(.4,.42,.47),.66*thread*(1.-.5*fresh));
  tint*=1.-.74*max(parting,rip)-.3*lamina-.55*sutured;
  tint*=1.-.1*ridge*fluted;
  tint+=vec3(.26,.25,.22)*(.9*vein+.6*inclusion*crisp+.2*bevel);
  vec3 earthTint=mix(vec3(.39,.34,.22),vec3(.46,.39,.27),upland);
  tint*=mix(vec3(1.),earthTint,.62*soil+.34*splash);
  tint*=1.+.26*(grit-.5);
  l*=1.-.2*eave-.09*thin*sure*members-.34*soil-.13*splash;

  // Crustose lichens map the dry, open faces: chalk-white thalli with a
  // dark rim, small orange rosettes where birds perch, black specks.
  float open=(1.-.85*hush)*(1.-fresh)*(1.-.8*stain)*(1.-splash);
  float crustField=.3*calc+.36*sand+.34*warp+.07*shelf-.1*thread+.07*(tooth-.5)+.05*(pore-.5);
  float crust=smoothstep(.522,.54,crustField)*open;
  float rim=crust*(1.-smoothstep(.54,.556,crustField));
  tint=mix(tint,vec3(.64,.648,.61)*(.8+.4*fine)*stone.x,.44*crust*(1.-.55*pits));
  tint*=1.-.34*rim*crisp;
  float perch=clamp(shelf*shelf+.6*lip,0.,1.);
  float rosette=smoothstep(.6,.64,.34*pore+.33*grit+.33*fine)*smoothstep(.5,.62,.5*sand+.5*calc)*perch*open*crisp;
  tint=mix(tint,vec3(.78,.4,.055),.8*rosette);
  tint*=1.-.5*shelf*(1.-smoothstep(.3,.36,.5*grit+.5*pore))*(1.-crust)*crisp;

  // Moss takes the ledges, the open joints, the weeping foot of a bed and
  // the damp base. A dry recess and a fresh break stay bare.
  float turf=(1.-smoothstep(.02,.34+.18*damp,above+.14*(sand-.5)+.09*toothEdge))*(1.-.45*upland);
  float colony=smoothstep(.331,.664,.38*tooth+.219*pore+.198*grit+.203*sand);
  float habitat=sward+.05*shelf*shelf+.2*gutter*(.35+shelf)+.1*ooze*face+.14*splash+.13*turf+.07*hush*shelf
               +.1*(streak-.5)-.17*fresh-.14*recession*face-.13*hush*face-.02*upland;
  // Cushions a hand or two across, not a lawn.
  float verge=habitat+.2*(calc-.5)+.17*(sand-.5)+.17*(.4*tooth+.2*pore+.2*grit+.2*sand-.5);
  moss=smoothstep(.74,.775,verge);
  // Height of the cushion from its rim to its crown, and the dark wet
  // margin that the rock keeps around it.
  pile=smoothstep(.75,.9,verge)*moss;
  float margin=smoothstep(.705,.75,verge)*(1.-moss);
  tint*=1.-.3*margin;
  wet=max(wet,.6*margin);
  // Wet limestone is darker and more saturated, not bluer.
  tint=pow(tint,vec3(1.+.8*wet))*(1.-.16*wet);

  float fossils=0.;
  if(mark.x>.947&&mark.x<1.05){
   float annulus=1.-smoothstep(.117,.337,length(mark.yz));
   if(dist<6.&&annulus>.001){
    fossils=corals(mark.yz,pore,tooth,stone.x)*(1.-smoothstep(2.15,5.48,dist));
    fossils*=.511+.489*smoothstep(.268,.591,matrix);
    fossils*=1.-.78*rip-.197*pits;
    tint*=1.+min(0.,fossils)*2.3-.064*annulus;
    tint=mix(tint,vec3(.841,.746,.544)*(.744+.507*fine),max(0.,fossils));
   }
   moss*=1.-.913*annulus;
  }
  float fleece=0.;
  if(mark.x< -32.){
   vec3 root=local-(mark+vec3(64.,0.,0.));
   float radius=length(root*vec3(.817,.977,1.246));
   float edge=radius+.167*(grain-.5)+.259*(matrix-.5)+.162*(pore-.5);
   float cushion=1.-smoothstep(.084,.191,edge);
   moss=max(moss,.977*cushion);
   pile=max(pile,cushion*(1.-smoothstep(.02,.17,edge)));
   fleece=cushion*(.0087*fine+.0026*pore+.011*grain);
   l*=.33+.67*smoothstep(.009,.114,radius);
   tint*=.841+.159*smoothstep(.074,.227,edge);
  }else if(mark.x<-.87){
   // Contact where the base of a small stack meets the chalk.
   float base=length(mark.yz);
   l*=.54+.46*smoothstep(.087,.28,base);
   moss*=smoothstep(.09,.26,base);
  }
  if(mark.x>2.012&&mark.x<2.56){
   pan=smoothstep(2.31,2.498,mark.x);
   float tideStain=smoothstep(2.029,2.263,mark.x);
   tint=mix(tint*(1.-.37*tideStain),vec3(.057,.079,.087)*(.66+.55*cloud),pan);
   float tide=1.-smoothstep(.009,.043,abs(mark.x-.222*(tooth-.5)-2.147));
   tint+=vec3(.142,.118,.081)*tide*(1.-pan);
   wet=mix(wet,.985,tideStain);moss*=1.-tideStain;
  }
  if(mark.x>2.69&&mark.x<3.36){
   moss*=.122;
   tint=mix(tint,tint*vec3(.688,.741,.811),.71*mark.z);
   tint+=vec3(.08,.066,.045)*smoothstep(.687,.911,mark.z);
   l*=.58+.42*smoothstep(.03,.341,mark.y);
  }
  pile*=moss;
  // A surface gradient adds relief in metres without UV stretching.
  float coarse=.0046*sand+.0021*calc-.008*rill*(1.-moss);
  float chipped=.0006*pore-.0008*pits+.0007*inclusion+.0009*crust;
  float rough=coarse+chipped+.0021*fossils+fleece+.016*pile+.004*moss*(tooth+pore);
  vec3 lift=chalkLift(n,dx,dy,rough);
  lift-=(pores-dot(n,pores)*n)*1.386*(1.-.6*moss);
  lift+=chase*crisp*(1.-moss);
  n=normalize(n-near*lift*(1.-.93*pan));
  l*=1.+near*(.226*dot(lift,vec3(.3,.4,-1.))-.047*length(lift));
  if(mark.x>3.66&&mark.x<4.37){
   float midrib=1.-smoothstep(.023,.14,abs(mark.z));
   float veins=smoothstep(.73,1.,sin(81.*mark.y-abs(mark.z)*2.91))*(1.-smoothstep(.016,.058,fwidth(mark.y)));
   tint=mix(vec3(.033,.081,.018),vec3(.257,.372,.065),stone.x);
   tint=mix(vec3(.14,.103,.033),tint,smoothstep(.014,.197,mark.y));
   tint*=.472+.612*mark.y+.29*midrib+.127*grain+.096*veins;
   tint=mix(tint,vec3(.053,.041,.024),smoothstep(.67,.95,-stone.w));
   moss=0.;wet=0.;plant=1.;
  }
  if(mark.x>4.66&&mark.x<5.41){
   tint=mix(vec3(.836,.492,.047),vec3(.878,.851,.733),smoothstep(.113,.445,mark.y));
   moss=0.;wet=0.;plant=1.;
  }
  if(mark.x>5.51){
   tint=mix(vec3(.137,.088,.027),vec3(.249,.346,.054),stone.x);
   moss=.268;wet=0.;plant=1.;
  }
 #endif
 tint*=mix(stoneCast,vec3(1.),max(plant,pan));
 // Deep green in the damp returns, yellow-green on the lit crowns.
 vec3 growth=mix(vec3(.03,.066,.024),vec3(.112,.15,.04),smoothstep(.28,.695,.63*grain+.37*cloud));
 #ifndef DISTANT
 growth*=.46+.6*(.3*tooth+.28*streak+.42*fine)+.7*pile+.34*(grit-.5);
 growth+=vec3(.05,.046,.008)*colony*pile;
 growth=mix(growth,growth.ggg*vec3(1.05,.9,.55),.3*smoothstep(.5,.66,sand));
 #endif
 tint=mix(tint,growth,moss*.925);
 float nl=max(0.,dot(n,sun));
 vec3 skylight=vec3(.381,.438,.507)*(.835+.537*n.z);
 vec3 bounce=vec3(.084,.095,.047)*(.77-.64*n.z);
 // Light wraps a little way round a cushion of moss or a leaf.
 vec3 key=solar*(.047+.723*mix(nl,.25+.75*nl,.5*moss)+.31*plant*max(-dot(n,sun),0.))*(1.-.93*shade);
 vec3 evening=mix(vec3(1.),vec3(.638,.679,.756),twilight);
 vec3 color=tint*((skylight+bounce)*evening+key)*l;
 #ifndef DISTANT
  if(dither>=blend||(plant>.5&&dither>=fronds))discard;
  float bare=near*(1.-plant)*(1.-moss)*(1.-.82*soil)*(1.-.32*splash);
  vec3 half_=normalize(eye+sun);
  float spec=pow(max(0.,dot(n,half_)),48.);
  color+=bare*(1.-wet)*(.04+.1*crust)*clamp(2.3-1.59*materialRough,.41,1.65)*solar*spec*(1.-shade);
  if(pan>.002){
   // Free water has its own horizontal normal. A tiny meniscus still
   // catches light on the sloping lip, without reflecting sky onto dry rock.
   vec3 dir=reflect(-eye,normalize(mix(n,vec3(0.,0.,1.),.933*pan)));
   vec3 sky=min(vec3(3.2),skyRadiance(dir,1.62));
   float fresnel=.062+.72*pow(1.-clamp(dot(n,eye),0.,1.),3.54);
   color=mix(color,sky,pan*fresnel*(1.-.51*hush));
  }
  // A film of water is smoother than the stone under it: a tight sun
  // glint, and at a glancing angle the film returns the sky.
  vec3 sheet=normalize(mix(n,soft,.6*wet));
  float glint=pow(max(0.,dot(sheet,half_)),190.);
  float glance=pow(1.-max(0.,dot(eye,sheet)),4.);
  color+=bare*wet*(solar*(.5*glint+.1*spec)*(1.-shade)+vec3(.15,.174,.2)*evening*l*(.02+.98*glance)*(.45+.55*sheet.z));
 #endif
 gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),veil),.995);
}`;
}
