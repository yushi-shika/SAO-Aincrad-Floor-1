import {architecture,skyline} from './perimeterMasonry.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {perimeterSurvey} from './perimeterSurvey.js';
import {common} from './deform.js';

import {perimeterShadow,shadowMap,mosaic} from './perimeterLight.js';
export {perimeterShadow};
const vertex=`
attribute vec2 stone;
varying vec3 worldPos,ray;
varying vec2 atlas;
varying float ambient,mist;
flat varying float mtl;
void main(){
 worldPos=position;
 ray=eyePoint()-position;
 atlas=uv;
 mtl=stone.x;ambient=stone.y;
 mist=haze(position);
 gl_Position=projectWorld(position);
}`;
const fragment=common+perimeterShadow+mosaic+`
uniform highp sampler3D wearTex;
varying vec3 worldPos,ray;
varying vec2 atlas;
varying float ambient,mist;
flat varying float mtl;
void main(){
 float dist=length(ray);
 vec3 eye=ray/max(.01,dist);
 vec3 dx=dFdx(worldPos),dy=dFdy(worldPos);
 vec3 norm=normalize(cross(dx,dy));
 if(dot(norm,eye)<0.)norm=-norm;
 int id=int(mtl+.5);
 if(id>=200){
  vec3 stone=paving(atlas,id<204,mod(mtl,4.));
  float cloud=texture(wearTex,worldPos*.462).r;
  float grit=texture(wearTex,worldPos*3.486).r;
  float shade=perimeterLight(worldPos);
  vec3 reflection=vec3(.389,.447,.507)+solar*(.035+.828*max(.0,dot(norm,sun)));
  // The same cut stone used under the city arcades breaks up the polished
  // mosaic with small scars. Its UVs follow the inlay on each hillside.
  vec4 relief=matValue(66,2);
  vec3 chips=vec3(.575);
  if(relief.x!=0.&&dist<82.){
   vec3 cutStone=pigmentValue(relief.x,atlas*.391,dFdx(atlas)*.391,dFdy(atlas)*.391).rgb;
   chips=sRGBtoScene(cutStone);
  }
  vec3 dust=mix(vec3(.62,.6,.55),vec3(1.),smoothstep(.336,.596,.43*cloud+.57*grit));
  vec3 colour=stone*(.59+1.14*chips)*dust*reflection*shade;
  colour+=vec3(.014,.018,.026)*pow(1.-sat(dot(norm,eye)),2.)*shade;
  gl_FragColor=vec4(mix(colour,vec3(.853,.898,.985),mist),1.);return;
 }
 vec4 albedo=matValue(id,0),finish=matValue(id,1),maps=matValue(id,2);
 vec3 c=albedo.rgb;
 float rough=finish.a;
 vec2 ux=dFdx(atlas),uy=dFdy(atlas);
 if(maps.x!=0.){
  vec3 pigmentColour=vec3(.335);
  if(dist<244.){
   float w=1.-smoothstep(142.,244.,dist);
   vec4 sample0=pigmentValue(maps.x,atlas,ux,uy);
   pigmentColour=mix(pigmentColour,sRGBtoScene(sample0.rgb),w);
   if(dist<76.&&maps.y!=0.){
    vec3 t=normalize(dx*uy.y-dy*ux.y);
    vec3 b=normalize(dy*ux.x-dx*uy.x);
    vec3 grain=normalValue(maps.y,atlas,ux,uy);
    vec2 slope=(2.*grain.xy-1.)*maps.z*sign(ux.x*uy.y-ux.y*uy.x);
    norm=normalize(norm+(t*slope.x+b*slope.y)*(1.-smoothstep(37.,76.,dist)));
    rough=mix(rough,grain.z,maps.w);
   }
  }
  c*=mix(vec3(1.),pigmentColour,matValue(id,3).x);
 }
 if(dist<60.&&id!=35){
  float grime=texture(wearTex,worldPos*.255).r;
  float pore=texture(wearTex,worldPos*2.79).r;
  float stain=texture(wearTex,worldPos*vec3(.417,.417,.044)).r;
  float moss=smoothstep(.49,.73,.622*stain+.248*grime+.13*pore+.127*(.97-ambient));
  float w=1.-smoothstep(35.,60.,dist);
  c*=mix(vec3(1.),vec3(.978+(pore-.5)*.25+(grime-.5)*.37)*mix(vec3(1.),vec3(.391,.517,.204),moss*.77),w);
  if(albedo.a>.45&&dist<34.){
   // Mineral bloom settles in pits instead of a uniform glossy finish.
   float bloom=smoothstep(.363,.663,.45*grime+.33*pore+.22*stain);
   float fleck=texture(wearTex,worldPos*5.741).r;
   float pock=smoothstep(.473,.689,grime*.26+pore*.34+fleck*.4);
   float close=1.-smoothstep(18.,34.,dist);
   vec3 aged=mix(c*.799,c*1.067+vec3(.027,.093,.077),bloom);
   c=mix(c,aged*(1.035-.534*pock+.436*(fleck-.5)),close);
   rough+=close*(.28*pock+.14*(bloom-.5));
  }
 }
 float ndl=max(0.,dot(norm,sun));
 vec3 dome=mix(vec3(.262,.286,.244),vec3(.426,.473,.545),.5+.5*norm.z);
 vec3 lit=(dome+solar*(.032+.81*ndl))*ambient;
 vec3 halfRay=normalize(eye+sun);
 float spec=pow(max(.0,dot(halfRay,norm)),mix(188.,9.,rough*rough));
 float edge=.5*pow(1.-sat(dot(eye,norm)),5.);
 vec3 fresnel=mix(vec3(.033),c,albedo.a);
 vec3 radiance=c*lit*(1.-.55*albedo.a);
 radiance+=ambient*solar*fresnel*ndl*spec*mix(2.55,.24,rough);
 if(albedo.a>.2&&dist<139.){
  vec3 r=reflect(-eye,norm);
  vec3 sky=mix(vec3(.099,.152,.131),min(vec3(2.6),skyRadiance(r,rough*5.)),smoothstep(-.18,.46,r.z));
  radiance+=sky*fresnel*ambient*(.25+.43*edge)*(1.-smoothstep(70.,139.,dist));
 }
 // Opal tower windows are mullioned. Their glow is quieter than the
 // small hand blown lanterns above the parapet.
 if(id==35){
  vec2 lampUV=atlas*vec2(9.,6.3);
  vec2 hatch=fract(vec2(lampUV.x+lampUV.y,lampUV.x-lampUV.y));
  hatch=min(hatch,1.-hatch);
  float lead=.2+.8*smoothstep(.025,.076,min(hatch.x,hatch.y));
  radiance=mix(radiance,vec3(.105,.097,.082),.443);
  radiance+=finish.rgb*lead*mix(.18,.896,smoothstep(.591,.992,ambient));
 }else radiance+=finish.rgb;
 gl_FragColor=vec4(mix(radiance,vec3(.853,.898,.985),mist),1.);
}`;

// Reuse the same GPU buffers even when the reflected and normal
// cameras cut the ring in different places. Each pass only moves the
// draw-range endpoints. Detailed spans remain independently streamable.
function lowRing(cells,group,material,world){
 const geometry=skyline(cells,world),pool=[];
 let first=-1,used=0;
 function flush(end){
  if(first<0)return;
  let mesh=pool[used++];
  if(!mesh){
   const part=new T.BufferGeometry();
   for(const key in geometry.attributes)part.setAttribute(key,geometry.attributes[key]);
   part.setIndex(geometry.index);part.boundingSphere=geometry.boundingSphere;
   mesh=new T.Mesh(part,material);mesh.frustumCulled=false;mesh.renderOrder=8;
   mesh.matrixAutoUpdate=false;mesh.name='CloudwallRun '+used;
   group.add(mesh);pool.push(mesh);
  }
  mesh.geometry.setDrawRange(first,end-first);
  mesh.visible=true;
  first=-1;
 }
 function surface(c){
  const {i,v,n,end}=c.distant,view=new T.BufferGeometry();
  for(const key of ['position','stone']){
   const a=geometry.attributes[key],d=a.itemSize;
   view.setAttribute(key,new T.BufferAttribute(a.array.subarray(v*d,end*d),d));
  }
  const relative=new Uint16Array(n);
  for(let j=0;j<n;j++)relative[j]=geometry.index.array[i+j]-v;
  view.setIndex(new T.BufferAttribute(relative,1));
  // Preserve a local collision shape for each streamed span even when
  // a different range is visible. The survey meshes are never drawn.
  const entry=new T.Mesh(view,material);entry.visible=false;
  entry.name='Cloudwall '+c.span[0].a.i+' | 0';entry.matrixAutoUpdate=false;
  entry.userData.wallRange=[i,i+n];
  group.add(entry);
  c.cache[0]=entry;
 }
 return {
  span(c,visible){
   if(!visible){flush(c.distant.i);return}
   if(first<0)first=c.distant.i;
   if(!c.cache[0])surface(c);
  },
  finish(){
   flush(geometry.index.count);
   for(let k=used;k<pool.length&&pool[k].visible;k++)pool[k].visible=false;
   used=0;
  }
 };
}

export function createPerimeter({group,U,air,shader,world}){
 const survey=perimeterSurvey(world);
 U.perimeterMap={value:shadowMap(survey)};
 const material=shader(U,air+vertex,fragment);
 const cells=[];
 const {bays}=survey;
 for(let i=0;i<bays.length;i+=8){
  const span=bays.slice(i,i+8),a=span[0].a,b=span[span.length-1].b;
  const center=new T.Vector3((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2+2);
  const radius=Math.hypot((b.x-a.x)/2,(b.y-a.y)/2,Math.abs(b.z-a.z)/2+18)+7;
  const sphere=new T.Sphere(center,radius);
  cells.push({span,sphere,cache:[],active:null});
 }
 const low=lowRing(cells,group,material,world);
 let pass=0;
 function show(fr,q,h,eye){
  pass++;
  const reflection=h>=0,near=q===0?37:q===1?55:79;
  for(const c of cells){
   const d=eye.distanceTo(c.sphere.center)-c.sphere.radius;
   const visible=fr.intersectsSphere(c.sphere);
   const lod=reflection?0:d<near?2:d<(q<2?146:230)?1:0;
   if(c.active)c.active.visible=false;
   low.span(c,visible&&lod===0);
   if(visible&&lod){
    let obj=c.cache[lod];
    if(!obj){
     const geo=architecture(c.span,lod,world);
     obj=new T.Mesh(geo,material);obj.frustumCulled=false;obj.renderOrder=8;
     obj.name='Cloudwall '+c.span[0].a.i+' | '+lod;
     group.add(obj);c.cache[lod]=obj;
    }
    c.active=obj;obj.visible=true;obj.userData.pass=pass;
   }
   if((pass&63)===0)for(let j=1;j<=2;j++){
    const old=c.cache[j];
    if(old&&pass-old.userData.pass>280&&d>near+90){
     if(c.active===old)c.active=null;
     group.remove(old);old.geometry.dispose();c.cache[j]=null;
    }
   }
  }
  low.finish();
 }
 return {show,blocked:survey.blocked};
}

