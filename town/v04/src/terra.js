import {hillSurface} from './hillside.js';
import {terrainRuns} from './terrain-runs.js';
import {lakeWater,lakeFloor} from './lacustrine-water.js';
import {yardLight} from './craft-material.js';
import {yardGround} from './yard-shadow-ground.js';
import {stoneRain} from './road-rain.js';
import {civicStones} from './civic-stones.js';
import {paving} from './forecourts.js';
import {roadlifeShade} from './roadlife-shade.js';
import {groundLight} from './groundlight.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {CY,N,M,R} from './region.js';
import {shelfDistance} from './lake-shelf.js';
import {trailSample,trailAtlas} from './trailAtlas.js';
import {meadow} from './meadow.js';
import {groveShade} from './groves.js';
import {perimeterShadow} from './perimeter.js';
import {landingRoads,pierApproach} from './pier-approach.js';
import {roofLight} from './street-sun.js';
import {villageShadow} from './villages.js';

const vertex=`
attribute vec4 soil;
attribute float shelfCode;
attribute vec3 dayRange;
uniform highp vec4 dayArc,skyTime;
uniform highp float sunPhase,twilight;
uniform vec3 sun;
float sunlightAt(float oldAccess){
 // The hills blur the sun over the angular width of a few survey bins.
 // Use one and the same occlusion on the exposed bed and the water.
 float fromEast=smoothstep(dayRange.y-.009,dayRange.y+.009,sunPhase);
 float beforeWest=1.-smoothstep(dayRange.z-.009,dayRange.z+.009,sunPhase);
 float energy=smoothstep(-.017,.153,dayArc.z);
 float sideLight=mix(.787,.46+.54*fromEast*beforeWest,energy);
 return mix((.46+.54*dayRange.x)*sideLight,oldAccess,skyTime.z);
}
#ifndef LAKE
attribute float access,basinLevel;
attribute vec2 incline;
varying vec3 groundSlope;
#endif
varying vec3 where,earth;
varying float mist,lake,solarAccess,edgeDepth,shoreRange;
void main(){
 where=position;
 shoreRange=(shelfCode-128.)*.25;
 earth=soil.rgb;
 mist=haze(where);
 lake=soil.a;
 #ifndef LAKE
 edgeDepth=basinLevel-position.z;solarAccess=sunlightAt(access*.01);
 // RGB carries the original afternoon response of the soil. Remove the
 // old slope illumination before applying the sun in the chosen sky.
 vec3 slope=normalize(vec3(incline,max(.014,soil.w)));
 groundSlope=slope;
 float reference=max(0.,dot(slope,vec3(.91766,.22034,.33068)));
 float current=max(0.,dot(slope,dayArc.xyz))*smoothstep(-.06,.04,dayArc.z)/(1.+.72*max(0.,dayArc.z-.331));
 vec3 base=vec3(.48,.525,.63),gain=vec3(1.27,1.11,.807);
 vec3 fill=mix(vec3(0.),vec3(.065,.09,.135),twilight);
 vec3 response=(base+gain*current+fill)/(base+gain*reference);
 earth*=mix(clamp(response,vec3(.43),vec3(2.54)),vec3(1.),skyTime.z);
 #else
 edgeDepth=soil.a;solarAccess=1.;earth.r=sunlightAt(soil.r);
 #endif
 gl_Position=projectWorld(position);
}
`;

const fragment=`
uniform highp sampler3D wearTex;
uniform vec4 roadPost;
uniform vec2 viewport;
uniform sampler2D mirrorTex,skyTex;
uniform float useReflection;
uniform vec3 sun,solar;
uniform float sceneTime;
varying vec3 where,earth;
varying float mist,lake,solarAccess,edgeDepth,shoreRange;
${meadow}
${trailSample}
${groveShade}
${villageShadow}
${roofLight}
${perimeterShadow}
${yardLight}
${yardGround}
${roadlifeShade}
${groundLight}
${lakeWater}
#ifndef LAKE
${hillSurface}
${stoneRain}
${civicStones}
${pierApproach}
${paving}
#endif
${lakeFloor}
void main(){
 if(where.y< -159.699 && where.y < -172.70+min(13.,max(0.,abs(where.x)-451.6)*.615))discard;
 vec3 eye=eyePoint();
 vec3 ray=eye-where;
 float d=length(ray);
 ray/=max(.02,d);
 vec3 c;
 #ifdef LAKE
 c=shore(where,ray,d);
 #else
 // A ground-level reflection looks up from beneath the paving. Its own
 // hillside would otherwise mask the buildings in the reflected camera.
 if(mirrorHeight>3.&&where.z<mirrorHeight+(lakePanel.w>0.?-.026:.49))discard;
 // The continuous town foundation owns this part of the surface.
 // A narrow overlap at the surveyed edge seals coarse terrain triangles.
 if(abs(where.x)<463.57&&where.y<309.48&&where.y> -171.28+max(0.,abs(where.x)-451.6)*.615
     &&length(vec2(where.x,max(0.,where.y+154.)))<463.57)discard;
 float airborne=smoothstep(86.,392.,eye.z)*smoothstep(.038,.36,ray.z);
 vec2 worn=(d<1160.||airborne>.001)?laneDistance(where.xy):vec2(4.,2.22222);
 float track=worn.x;
 float grade=1.-smoothstep(.36,.76,lake);
 float abroad=max(smoothstep(762.,902.,where.y),smoothstep(95.,177.,abs(where.x)));
 float close=1.-smoothstep(32.,115.,d);
 float ochre=pastureNoise(where,.068);
 float stone=pastureNoise(where,.39);
 float grit=pastureNoise(where,2.51);
 vec3 crop=earth*(.437+.656*ochre+.297*stone+.161*grit);
 vec3 turf=meadowColour(where,track);
 float lane=1.-smoothstep(2.36,3.15,track);
 c=mix(turf,crop,(1.-lane)*abroad);
 if(lane>.005){
  float fleck=texture(wearTex,where*.948).r;
  float pebble=smoothstep(.606,.806,fleck+.255*(grit-.5));
  float smoothSoil=1.-smoothstep(1.48,2.45,track);
  c*=1.+lane*close*(.35*(fleck-.5)+pebble*.53);
  c+=vec3(.031,.033,.038)*smoothSoil*close*max(0.,.75-ray.z)*(.53+grit);
 }
 float pixel=max(length(dFdx(where)),length(dFdy(where)));
 float wild=abroad*(1.-lane)*wildLand(where.xy);
 float rockZone=wild*smoothstep(1.25,6.25,shoreRange);
 float meadowZone=rockZone*smoothstep(55.,190.,d);
 vec3 slopeN=normalize(groundSlope);
 if(rockZone>.001&&(meadowZone>.001||slopeN.z<.951))
  c=hillside(c,where,slopeN,meadowZone,rockZone,stone,pixel);
 // Let the damp gravel take over the contact strip of the shore.
 if(grade>.02&&wild>.01&&rockZone<wild){
  vec3 mineral=vec3(.198,.168,.145)*(.50+.6*stone+.42*grit)*hillLight(slopeN);
  c=mix(c,mineral,grade*(wild-rockZone)*.76);
 }
 #ifdef DETAIL_GROUND
 vec2 dx=dFdx(where.xy),dy=dFdy(where.xy);
 vec2 slopes=dFdx(track)*dy-dFdy(track)*dx;
 vec2 side=vec2(slopes.y,-slopes.x)/max(.0000001,length(slopes));
 c=dress(where,c,track,d,grit,ray,side);
 #endif
 // Narrow, irregularly worn footways. The verge is kept low by the
 // corresponding survey in groves. A worn centre and two occasional ruts
 // can both be read in raking light. Leave the cart-road edge intact.
 if(worn.y<1.66&&d<190.){
  float wear=worn.y+.293*(grit-.5)+.41*(stone-.5);
  float foot=1.-smoothstep(.335,.962,wear);
  float wheel=(1.-smoothstep(.047,.182,abs(wear-.51)))*smoothstep(.3,.67,ochre);
  float mixin=.41+.39*smoothstep(.19,.69,ochre);
  float loose=smoothstep(.57,.79,grit)*(.31+.69*stone);
  vec3 dust=mix(vec3(.278,.208,.135),vec3(.386,.322,.226),ochre);
  dust*=.55+.62*stone+.21*grit+loose*.29;
  dust=mix(dust,dust*vec3(.71,.77,.84),wheel);
  float bank=smoothstep(.49,.92,wear)*(1.-smoothstep(.91,1.30,wear));
  float way=smoothstep(2.62,3.66,track)*(1.-smoothstep(111.,190.,d));
  c=mix(c,dust,mixin*foot*way);
  c*=1.-bank*way*.112;
 }
 c=lakeMargin(c,where,ray,d,track);
 // Glints in the soft ground, with a cooler band where trees shadow the sun.
 float shade=mix(1.,solarAccess,abroad)*groveShadow(where)*laneLight(where,twilight)*perimeterLight(where);
 shade*=roadlifeLight(where,d);
 // A plot fades out by 100 m and its evening shadow runs up to 96 m on.
 if(yardCentre.w>0.&&d<196.){
  vec2 cover=yardGround(where);
  shade*=mix(.528,1.,cover.x)*mix(.744,1.,cover.y);
 }
 if(roadPost.w>.5&&d<140.){
  vec2 q=where.xy-roadPost.xy;
  vec2 s=-sun.xy/max(.15,sun.z);
  float u=clamp(dot(q,s)/max(.02,dot(s,s)),0.,3.16);
  float post=1.-smoothstep(.076,.15+.016*u,length(q-u*s));
  float foot=1.-smoothstep(.157,.52,length(q));
  float boards=0.;
  for(int j=0;j<3;j++){
   vec2 a=q-s*(roadPost.z-where.z+2.626-.461*float(j));
   boards=max(boards,(1.-smoothstep(.78,1.24,length(a)))*step(float(j)+.1,roadPost.w));
  }
  shade*=1.-(1.-smoothstep(102.,140.,d))*max(.36*foot,max(.24*post,.155*boards));
 }
 c=groveFloor(where,c,track,d);
 float woodland=max(airborne,.52*smoothstep(400.,1240.,d)*wild);
 if(woodland>.001){
  vec2 woodsUV=where.xy*groveUV.xy+groveUV.zw;
  float tip=texture2D(groveRange,woodsUV).g;
  float mass=textureLod(groveRange,woodsUV,2.81+log2(float(textureSize(groveRange,0).x)/1024.)).g;
  float needle=smoothstep(.014,.386,tip+.42*mass)*smoothstep(2.88,3.6,track);
  vec3 canopy=vec3(.043,.088,.037)*(.68+stone*.58+grit*.34);
  c=mix(c,canopy,.585*needle*woodland);
  float wornLine=1.-smoothstep(1.18,3.21,track);
  c=mix(c,vec3(.371,.273,.149)*(.76+.43*stone),airborne*wornLine*.64);
 }
 c=bearingStone(where,c,ray,d,track,grit);
 c=landingStone(c,where,ray,d);
 float wetness;
 vec4 setts=guildPaving(where,ray,d,wetness);
 if(setts.a>0.)c=mix(c,rainStone(setts.rgb,where,ray,d,wetness),setts.a);
 vec3 candle=vec3(0.);
 if((twilight>.001||setts.a>.001)&&d<240.){
  vec3 night=localIrradiance(where);
  shade*=1.-.132*night.y*setts.a*(1.-smoothstep(48.,72.,d));
  candle=litPaving(c,night,ray,mix(.43,wetness,setts.a),twilight)*(1.-smoothstep(174.,240.,d));
 }
 c*=mix(vec3(.916,1.,1.095),vec3(1.),shade)*shade;
 c+=candle*roadlifeLight(where,d);
 #endif
 gl_FragColor=vec4(mix(c,vec3(.853,.898,.985),mist),.99);
}
`;

const {sin,cos,min,max,abs,floor,hypot}=Math;
const smooth=(x)=>{x=min(1,max(0,x));return x*x*(3-2*x)};
const ordinal=(i,j)=>j>0?1+(j-1)*N+((i+N)%N):0;
const section=48,depth=32;
function tileIndex(start,end,left,right,step,wet) {
 const count=(end-start)/step*((right-left)/step)*6;
 const indices=new Uint32Array(count);let t=0;
 for(let j=start;j<end;j+=step){
  for(let i=left;i<right;i+=step){
   const a=ordinal(i,j),b=ordinal(i,j+step),c=ordinal(i+step,j+step),d=ordinal(i+step,j);
   if(!wet||wet[a]||wet[b]||wet[c]){
    indices[t++]=a;indices[t++]=b;indices[t++]=c;
   }
   if(j>0&&(!wet||wet[a]||wet[c]||wet[d])){
    indices[t++]=a;indices[t++]=c;indices[t++]=d;
   }
  }
 }
 return t===count?indices:indices.slice(0,t);
}
// Every near tile uses all original triangles. At distance, step only through
// the interior of its neighbours. Their rims keep every sample in common.
// The innermost radial band is inexpensive when reduced even near the hub.
function coarseIndex(start,end,left,right,step){
 if(step===1)return tileIndex(start,end,left,right,1);
 const out=[];
 for(let j=start;j<end;j+=step)for(let i=left;i<right;i+=step){
  if(i>left&&j>start&&i+step<right&&j+step<end){
   const a=ordinal(i,j),b=ordinal(i,j+step),c=ordinal(i+step,j+step),d=ordinal(i+step,j);
   out.push(a,b,c,a,c,d);
   continue;
  }
  const k=ordinal(i+step/2,j+step/2);
  const ring=[ordinal(i,j)];
  if(i===left)for(let p=1;p<step;p++)ring.push(ordinal(i,j+p));
  ring.push(ordinal(i,j+step));
  if(j+step===end)for(let p=1;p<step;p++)ring.push(ordinal(i+p,j+step));
  ring.push(ordinal(i+step,j+step));
  if(i+step===right)for(let p=1;p<step;p++)ring.push(ordinal(i+step,j+step-p));
  ring.push(ordinal(i+step,j));
  if(j===start)for(let p=1;p<step;p++)ring.push(ordinal(i+step-p,j));
  for(let t=0;t<ring.length;t++){
   const a=ring[t],b=ring[(t+1)%ring.length];
   if(a!==b)out.push(a,b,k);
  }
 }
 return new Uint32Array(out);
}

export function surface({group,U,world,air,shader,dates}){
 trailAtlas(U,landingRoads(world.segments.concat(world.paths)));
 const {z,levels,pigments,tint}=world,n=z.length;
 const land=shader(U,air+vertex,air.split("vec4 projectWorld")[0]+fragment);
 if(U.fieldPlates)land.defines.DETAIL_GROUND=1;
 const water=shader(U,air+vertex,air.split("vec4 projectWorld")[0]+fragment,{LAKE:1});
 const p=new Float32Array(n*3),rgb=new Uint8Array(n*4),wet=new Uint8Array(n);
 const xs=new Float64Array(N),ys=new Float64Array(N);
 const times=new Uint8Array(3*n),slope=new Int8Array(2*n);
 if(dates&&dates.length!==3*n)throw Error('Sunlight and terrain are out of step');
 for(let i=0;i<N;i++){const a=i*(Math.PI*2/N);xs[i]=sin(a);ys[i]=-cos(a)}
 let j=0;
 for(let k=0;k<n;k++){
  const i=(k+N-1)%N;j=k===0?0:1+floor((k-1)/N);
  const r=j*(R/M),x=r*xs[i],y=CY+r*ys[i];
  const sink=.15*(1-smooth((abs(x)-85.)/20.))*(1-smooth((y-751)/17));
  // As the orchard mesh drops into the field, close the seam under its final
  // two cross sections. There is only one path surface beyond the old wicket.
  p[3*k]=x;p[3*k+1]=y;p[3*k+2]=z[k]-sink;
  const dr=(z[ordinal(i,min(M,j+1))]-z[ordinal(i,max(0,j-1))])/(2*R/M);
  const dp=(z[ordinal(i+1,j)]-z[ordinal(i-1,j)])/max(1,4*Math.PI*r/N);
  const nx=-dr*xs[i]+dp*ys[i],ny=-dr*ys[i]-dp*xs[i];
  const nz=1/Math.sqrt(nx*nx+ny*ny+1);
  slope[2*k]=Math.round(127*nx*nz);slope[2*k+1]=Math.round(127*ny*nz);
  times[3*k]=dates?dates[k]:255;times[3*k+1]=dates?dates[k+n]:0;times[3*k+2]=dates?dates[k+2*n]:255;
  const f=max(0,(.91766*nx+.22034*ny+.33068)*nz);
  const id=tint[k]*3;
  rgb[k*4]=min(255,pigments[id]*(.48+f*1.27)*.748);
  rgb[k*4+1]=min(255,pigments[id+1]*(.525+f*1.11)*.867);
  rgb[k*4+2]=min(255,pigments[id+2]*(.630+f*.807)*.765);
  rgb[k*4+3]=Math.round(255*nz);
  wet[k]=levels[k]>z[k]?1:0;
 }
 const shelf=shelfDistance(world,p),strand=new T.BufferAttribute(shelf,1),waterBand=[];
 const position=new T.BufferAttribute(p,3),soil=new T.BufferAttribute(rgb,4,true);
 const timing=new T.BufferAttribute(times,3,true),steep=new T.BufferAttribute(slope,2,true);
 const tiles=[],illumination=new T.BufferAttribute(world.cover,1),basin=new T.BufferAttribute(levels,1);
 function make(name,style,attr,index){
  const g=new T.BufferGeometry();
  if(style===land)g.setAttribute('shelfCode',strand).setAttribute('access',illumination).setAttribute('basinLevel',basin).setAttribute('dayRange',timing).setAttribute('incline',steep);
  g.setAttribute('position',attr);g.setAttribute('soil',soil);if(index)g.setIndex(new T.BufferAttribute(index,1));
  const o=new T.Mesh(g,style);o.name=name;o.matrixAutoUpdate=false;o.frustumCulled=false;o.visible=false;
  o.renderOrder=name==='Water'?8:9;group.add(o);return o;
 }
 // One reduced water mesh, cut from the exact same triangles. Triangles extend
 // just into the dry side, where the depth test supplies a stable shoreline.
 const waterIndices=[],idMap=new Map(),xyz=[],emptyColor=[],waterTimes=[];
 function waterVertex(index){
  const cached=idMap.get(index);if(cached!==undefined)return cached;
  const id=idMap.size;idMap.set(index,id);
  waterBand.push(shelf[index]);
  waterTimes.push(times[3*index],times[3*index+1],times[3*index+2]);
  xyz.push(p[index*3],p[index*3+1],levels[index]);emptyColor.push(world.cover[index]*.01,0,0,levels[index]-z[index]);return id;
 }
 for(let row=0;row<M;row+=depth){
  for(let col=0;col<N;col+=section){
   const args=[row,row+depth,col,col+section],box=new T.Box3();
   let hasLake=false;
   for(let j=row;j<=row+depth;j++)for(let i=col;i<=col+section;i++){
    const k=ordinal(i,j),x=p[k*3],y=p[k*3+1],h=p[k*3+2];
    if(wet[k])hasLake=true;
    const lo=box.min,hi=box.max;
    lo.x=min(lo.x,x);lo.y=min(lo.y,y);lo.z=min(lo.z,h);
    hi.x=max(hi.x,x);hi.y=max(hi.y,y);hi.z=max(hi.z,h);
   }
   if(hasLake){
    const idx=tileIndex(...args,1,wet);
    for(let q=0;q<idx.length;q++)waterIndices.push(waterVertex(idx[q]));
   }
   tiles.push({box,level:0,near:tileIndex(...args,1),far:hasLake?null:coarseIndex(...args,4),hasLake});
  }
 }
 const draw=terrainRuns(tiles,N/section,M/depth,ix=>make('Terrain',land,position,ix));
 world.littoral?.shapeWater?.(xyz,emptyColor);
 const body=make('Water',water,new T.Float32BufferAttribute(xyz,3),new Uint32Array(waterIndices));
 body.geometry.setAttribute('shelfCode',new T.Uint8BufferAttribute(waterBand,1));
 body.geometry.setAttribute('soil',new T.Float32BufferAttribute(emptyColor,4));
 body.geometry.setAttribute('dayRange',new T.Uint8BufferAttribute(waterTimes,3,true));
 body.frustumCulled=true;body.visible=true;body.geometry.computeBoundingSphere();
 return {
  show(fr,q,h,eye){
   body.visible=h<0.;
   const threshold=h>=0?185:q===0?420:690;
   draw(fr,eye,threshold);
  }
 };
}


