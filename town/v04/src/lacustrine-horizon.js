import {lakeGlass} from './lake-mirror.js';
import {wakeSurface} from './lacustrine-water.js';
// Project the shoreline's low-frequency silhouette onto the water survey.
// This fills two spare channels while terra.js is already assembling its
// mesh. Nothing is allocated or sampled from the CPU during a frame.
//
// Each contour element sees the elevation of its own bank at three depths.
// Distance and angle then determine how high the reflected bank climbs at
// each water vertex. A weighted vector lets a bend in the shore rotate the
// reflection continuously instead of popping to a different nearest point.
const {floor,max,min,sqrt,sin,cos}=Math;
const side=48,span=94,limit=span*span;
const slot=(i,j)=>i*256+j;
export function bankHorizon(world,edges,points,soil){
 const bins=new Map();
 for(const e of edges){
  const x=e.x+.5*e.dx,y=e.y+.5*e.dy;
  const rise=d=>max(0,world.height(x-d*e.nx,y-d*e.ny)-e.L);
  const low=rise(4.5),high=rise(18),ridge=rise(41);
  const canopy=(e.site===1?3.8:1.84)+.75*sin(.278*x+.197*y)+.61*cos(.707*y-.116*x);
  const depth=high>ridge*.79?14:27;
  const height=max(low*1.58,high*1.12,ridge*.76)+max(.48,canopy);
  const k=slot(floor(x/side),floor(y/side));
  let bin=bins.get(k);
  if(!bin)bins.set(k,bin=[]);
  bin.push(x,y,-e.nx,-e.ny,e.l,min(23,height),depth,e.L);
 }
 for(let j=0,i=0;j<points.length;j+=3,i+=4){
  const x=points[j],y=points[j+1],level=points[j+2];
  const base=slot(floor(x/side),floor(y/side));
  let sx=0,sy=0,weight=0;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const bin=bins.get(base+slot(a,b));
   if(!bin)continue;
   for(let k=0;k<bin.length;k+=8){
    const dx=bin[k]-x,dy=bin[k+1]-y;
    const r2=dx*dx+dy*dy;
    if(r2>=limit||bin[k+7]!==level)continue;
    const nx=bin[k+2],ny=bin[k+3];
    const dot=dx*nx+dy*ny;
    if(dot< -6.)continue;
    // Close to the edge its normal is stabler than the vector to the
    // midpoint of an irregular triangle. Further out, blend towards it.
    const r=sqrt(r2+21),blend=(1-r2/limit)/(r2+82);
    const f=bin[k+4]*blend*blend*max(.09,(dot+6)/(r+6));
    const magnitude=f*min(.81,bin[k+5]/(r+bin[k+6]))/(r+6);
    sx+=(dx+6*nx)*magnitude;sy+=(dy+6*ny)*magnitude;
    weight+=f;
   }
  }
  // The small regularizer lets the vector die away in open water.
  soil[i+1]=sx/(weight+.0000036);
  soil[i+2]=sy/(weight+.0000036);
 }
}

// Use the same roots and crown masks as the far trees. Only a narrow strip
// of woodland can break the reflected sky. Samples behind a ridge, or above
// the view of the water, are deliberately left to the low-frequency field.
export function shoreTrees({roots,squares,key,cell},edges){
 const candidates=new Map();
 for(const e of edges){
  const cx=floor((e.x+.5*e.dx)/cell),cy=floor((e.y+.5*e.dy)/cell);
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   const bin=squares.get(key(cx+u,cy+v));
   if(!bin)continue;
   for(let j=bin.a;j<bin.b;j+=8){
    if(roots[j+6]>=4||roots[j+4]<2.5||roots[j+2]-e.L>8)continue;
    const x=roots[j]-e.x,y=roots[j+1]-e.y;
    const t=max(0,min(1,(x*e.dx+y*e.dy)/(e.l*e.l)));
    const d2=(x-e.dx*t)**2+(y-e.dy*t)**2;
    if(d2>22**2||d2>=(candidates.get(j)?.d2??Infinity))continue;
    candidates.set(j,{d2,e});
   }
  }
 }
 const images=[];
 for(const [j,{d2,e}] of candidates){
  const z=roots[j+2]-e.L;
  if(z<-.01||z>roots[j+4]*.73)continue;
  images.push(roots[j],roots[j+1],z,roots[j+3],roots[j+5],roots[j+4],roots[j+6],e.L,
   e.nx,e.ny,sqrt(d2),1);
 }
 return new Float32Array(images);
}

// Intersect rays to the virtual tree with the actual lake plane. The
// homogeneous texture coordinate preserves the tree's angular height.
// This is a single instanced water overlay, with no extra scene capture.
export const canopyVertex=`
attribute vec4 root,habit,bank;
${lakeGlass}
varying vec3 projected;
varying vec2 water;
varying vec4 crown;
void main(){
 vec3 eye=eyePoint();
 float L=habit.w,H=eye.z-L;
 vec2 axis=eye.xy-root.xy;
 float distance=max(.01,length(axis));
 vec2 side=vec2(axis.y,-axis.x)/distance;
 vec2 uv=.5+.5*position.xy;
 vec2 tree=root.xy+side*position.x*habit.x*1.63;
 float below=max(.0,root.z+habit.y*(uv.y*1.135-.045));
 float f=H/max(.01,H+below);
 water=mix(eye.xy,tree,f);
 projected=vec3(uv,1.)*f;
 float seed=fract(habit.z),pine=step(1.,habit.z)-step(2.,habit.z);
 float slot=8.+floor(3.999*fract(.5+seed*2.173+abs(root.x*.1037)))+4.*pine;
 float dock=lakeImage(water);
 float facing=smoothstep(.04,.45,dot(axis,bank.xy)/distance);
 float visible=(1.-dock)*facing*smoothstep(3.,12.,distance)*(1.-smoothstep(172.,322.,distance));
 crown=vec4(slot,seed,visible*bank.w,pine);
 gl_Position=projectWorld(vec3(water,L+.002));
}
`;
export const canopyFragment=`
${wakeSurface}
uniform sampler2D groveMasks;
uniform highp sampler3D wearTex;
uniform float sceneTime;
varying vec3 projected;
varying vec2 water;
varying vec4 crown;
void main(){
 vec2 uv=projected.xy/projected.z;
 float t=sceneTime;
 float broad=texture(wearTex,vec3(water*vec2(.071,.064)-vec2(.031*t,.017*t),.356)).r;
 float ripple=texture(wearTex,vec3(water*vec2(.377,.181)-vec2(.174*t,.052*t),.481+.047*t)).r;
 float height=uv.y;
 uv.x=(uv.x-.5)*1.18+.5+((broad-.5)*.41+(ripple-.5)*.73)*(.35+.91*height);
 uv.y+=.39*(ripple-.5)+.11*(broad-.5);
 vec4 wake=vec4(0.);
 if(wakePatch.w>0.)wake=localWater(water);
 uv+=.85*wake.xy;
 vec2 tile=vec2(mod(crown.x,4.),floor(crown.x*.25));
 float shape=texture2D(groveMasks,.25*(tile+clamp(uv,.016,.984)),-.39).r;
 float edge=1.-smoothstep(.396,.497,abs(uv.x-.5));
 float alpha=smoothstep(.048,.49,shape)*edge*crown.z*(1.-.83*wake.b);
 alpha*=.74*(1.-.52*smoothstep(.21,.99,height))*(1.-smoothstep(.91,1.,height));
 vec3 leaf=mix(vec3(.034,.075,.046),vec3(.095,.134,.067),crown.y);
 leaf*=.69+.52*broad-.21*crown.w+.33*ripple;
 gl_FragColor=vec4(leaf,alpha);
}
`;
