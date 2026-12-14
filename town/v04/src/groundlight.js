import * as T from '../../../work/node_modules/three/build/three.module.js';
import {roadbed} from './roadbed.js';
import {read} from './plates.js';

export async function earthLight(U,signal){
 const buf=await read('earth.bin',signal);
 const [w,depth,...sizes]=new Uint32Array(buf,0,7);
 const blockEnd=sizes.reduce((s,i)=>s+i,28);
 if(w!==768||depth!==5||!(blockEnd===buf.byteLength||blockEnd+3*540673===buf.byteLength))throw Error('Ground surfaces');
 const ctx=Object.assign(document.createElement('canvas'),{width:w,height:w}).getContext('2d',{willReadFrequently:true});
 const layers=new Uint8Array(w*w*depth*4);
 let offset=28;
 for(let i=0;i<depth;i++){
  const blob=new Blob([new Uint8Array(buf,offset,sizes[i])],{type:'image/webp'});
  const pic=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  try{
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
   ctx.drawImage(pic,0,0);
   layers.set(ctx.getImageData(0,0,w,w).data,i*w*w*4);
  }finally{pic.close()}
  offset+=sizes[i];
 }
 ctx.canvas.width=ctx.canvas.height=1;
 const map=new T.DataArrayTexture(layers,w,w,depth);map.name='Field materials';
 map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;
 map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 map.onUpdate=()=>{map.image.data=null;map.onUpdate=null};
 U.fieldPlates={value:map};
 return offset<buf.byteLength?new Uint8Array(buf,offset):null;
}

export const groundLight=`
#ifdef DETAIL_GROUND
uniform highp sampler2DArray fieldPlates;
vec3 plate(vec2 uv,float layer){
 vec3 p=texture(fieldPlates,vec3(uv,layer)).rgb*2.;
 return p*p;
}
float townArea(vec2 p,out float garden){
 float d=min(length(p-vec2(-885.,1170.)),length(p-vec2(806.,1060.)));
 float bazaar=length((p-vec2(94.,2700.))*vec2(1.,.868));
 // The first sprouts start at 39 m and at an elliptical 52 m in the
 // north. End even the last cobble short of their leaning leaves. Paved
 // streets and square inlays are rendered separately above this ground.
 garden=max(1.-smoothstep(64.,88.,d),1.-smoothstep(88.,114.,bazaar));
 return max(max(1.-smoothstep(24.5,37.56,d),1.-smoothstep(36.2,50.6,bazaar)),
  max(1.-smoothstep(145.,181.,length(p-vec2(0.,3120.))),1.-smoothstep(23.,42.,length(p-vec2(-90.,2460.)))));
}
${roadbed}
// Missing ends of lanes measured between the actual threshold paving and
// the planted verges. Each local segment runs from a step towards the road.
// The blocks stop at a different point on each worn strip. Select one only.
vec4 doorstep(vec2 c,bool west,bool port){
 if(west){
  if(c.y< -61.)return c.x<-.64?vec4(-6.59,-70.70,-5.08,-70.70):vec4(5.21,-69.40,3.75,-69.40);
  if(c.y< -36.)return c.x<-.54?vec4(-6.53,-53.66,-4.90,-53.68):vec4(5.37,-48.34,3.68,-48.32);
  if(c.y>62.)return vec4(3.69,71.36,5.28,70.99);
  if(c.y>44.)return c.x<5.8?vec4(-0.74,49.66,0.76,49.40):vec4(12.81,57.54,10.72,57.95);
  return c.x<3.1?vec4(-3.50,33.10,0.32,32.61):vec4(9.33,38.31,7.77,38.55);
 }
 if(port){
  if(c.x>52.)return vec4(69.83,23.79,71.63,21.74);
  if(c.y< -44.)return c.x< -17.?vec4(-21.99,-54.88,-20.35,-55.41):vec4(-11.69,-59.52,-13.62,-58.89);
  if(c.y<0.)return vec4(-14.41,-31.06,-11.07,-32.09);
  if(c.y<33.)return vec4(12.17,27.45,8.70,28.20);
  if(c.y<41.)return vec4(2.72,37.51,6.16,36.82);
  if(c.y<56.)return vec4(15.85,45.66,14.17,45.97);
  return c.x<14.?vec4(8.21,67.38,9.90,67.12):vec4(19.50,66.54,18.06,66.75);
 }
 if(c.y< -62.)return c.x<12.?vec4(5.62,-78.49,7.09,-78.30):vec4(18.77,-81.52,16.81,-81.77);
 if(c.y<0.)return c.x<7.1?vec4(0.57,-43.97,4.74,-43.33):vec4(13.95,-47.31,9.76,-47.95);
 if(c.y<55.)return c.x< -7.8?vec4(-13.36,38.08,-9.30,38.93):vec4(-1.78,44.46,-5.92,43.59);
 if(c.y>77.)return vec4(-11.84,85.46,-13.23,85.08);
 return c.x< -13.6?vec4(-19.88,66.15,-18.66,66.46):vec4(-7.39,68.64,-9.00,68.25);
}
// Rest a few split fieldstones in scuffed earth. Rub a bevel on the sunlit
// edge and retain grass in the cracks. No raised geometry or new sampler.
vec3 gardenSteps(vec3 base,vec2 p,float track,float range,float grit,float rain,vec3 chips,vec3 grain){
 bool west=p.x<0.,port=p.x>500.;
 vec2 c=p-(west?vec2(-885.,1170.):port?vec2(806.,1060.):vec2(94.,2700.));
 vec4 line=doorstep(c,west,port);
 vec2 v=line.zw-line.xy;
 float span=length(v);
 vec2 dir=v/span,side=vec2(-dir.y,dir.x);
 float run=dot(c-line.xy,dir),crossing=dot(c-line.xy,side);
 float width=max(.003,.5*fwidth(run)+.5*fwidth(crossing));
 if(run< -1.05||run>span+2.93||abs(crossing)>1.64)return base;
 float reach=1.-smoothstep(span-.26,span+2.76,run);
 float access=smoothstep(-.85,-.19,run)*reach*smoothstep(1.58,2.57,track)*(1.-smoothstep(49.,74.,range));
 float roughness=.431*(grit-.5)+.22*(rain-.5)+.127*(chips.g-1.);
 float spread=.861+.211*reach-.154*min(1.,run/span);
 float path=(1.-smoothstep(spread-.54,spread+.221,abs(crossing)+roughness))*access;
 vec3 earth=vec3(.136,.088,.049)*clamp(.356+.65*grain,.258,1.88);
 base=mix(base,earth,path*(.559+.252*rain));
 float stepLength=west?.576:port?.643:.732;
 float row=floor((run-.241)/stepLength);
 float n=fract(dot(floor(line.xy),vec2(.319,.438))+row*.783);
 float rand=fract((n+2.761)*(n+.187)*8.153);
 float centre=.241+(row+.51+.084*(rand-.5))*stepLength;
 float sway=.158*(n-.5)+.097*sin(centre*1.22+line.x);
 vec2 uv=vec2(run-centre,crossing-sway);
 uv.x+=uv.y*(.371*rand-.19);
 uv.y+=uv.x*(n-.5)*.224;
 vec2 size=vec2((.34+.099*n)*stepLength,.317+.129*rand);
 vec2 delta=abs(uv)-size;
 float chip=.073+.067*rand+.018*sign(uv.x*uv.y);
 float edge=max(max(delta.x,delta.y),.7071*(delta.x+delta.y+chip));
 // Quartz, dark hairlines and moss clinging to damp low sides only.
 float vein=pastureNoise(vec3(p,n),1.716);
 float wet=pastureNoise(vec3(p.yx,rand),3.693);
 edge+=.009*(chips.g-1.)+.061*(vein-.5)+.102*(wet-.5)+.028*(grit-.5);
 float uncover=(1.-smoothstep(span-.224,span+.03,run))*(1.-smoothstep(28.,74.,range));
 float amount=(1.-smoothstep(-width,width,edge))*access*uncover*step(0.,row);
 vec2 face=delta.x>delta.y?dir*sign(uv.x):side*sign(uv.y);
 float bevel=dot(face,sun.xy)*(1.-smoothstep(.003,.033+width,abs(edge+.018)));
 float sunk=.733+.237*n+.164*rand+.354*bevel;
 vec3 colour=west?vec3(.194,.148,.097):port?vec3(.183,.162,.132):vec3(.221,.189,.151);
 vec3 slab=colour*clamp(chips*.218+grain*.142+.32+.67*vein,.339,1.519)*sunk;
 float hair=abs(uv.x-.117*(n-.5)+uv.y*(.98*rand-.462)+.228*(wet-.5));
 float crack=(1.-smoothstep(.002,.007+1.48*width,hair))*smoothstep(.58,.82,n);
 slab*=1.-.441*crack;
 float moss=smoothstep(.42,.693,wet+.31*(grit-.5))*(1.-smoothstep(.02,.167,abs(edge)));
 slab=mix(slab,vec3(.081,.083,.026)*grain,moss*.619);
 float stain=1.-smoothstep(.022,.178,abs(edge));
 base*=1.-(1.-smoothstep(.013,.064+width,abs(edge-.006)))*access*uncover*.344*step(0.,row);
 return mix(base,slab,amount*(.917-.134*stain));
}

vec3 dress(vec3 p,vec3 base,float r,float d,float flecks,vec3 ray,vec2 side){
 if(d>294.)return base;
 // Anchor both optical scales to the same origin. Avoid dark stripes at
 // oblique angles with anisotropic filtering and an explicit distance fade.
 vec2 q=p.xy;
 float near=1.-smoothstep(61.,286.,d);
 float garden;
 float village=townArea(q,garden);
 float big=pastureNoise(p*vec3(.91,.62,1.),.074);
 float cloud=pastureNoise(vec3(q.yx,p.z),.016);
 vec2 uv=q*.237;
 vec3 field=plate(uv,0.);
 vec3 second=plate(vec2(.117*q.x-.086*q.y,.086*q.x+.117*q.y),0.);
 vec3 grass=mix(field,second,smoothstep(.227,.789,big)*.56);
 float coarse=pastureNoise(p,.883);
 float shoulder=1.-smoothstep(1.61,2.562,r+(coarse-.5)*1.4+(grass.g-1.)*.48);
 float meadow=smoothstep(1.13,2.01,r);
 float wheel=1.-smoothstep(.021,.391,abs(r-1.015+.206*(coarse-.5)));
 float grassStrip=(1.-smoothstep(.08,.62,r))*smoothstep(.204,.59,big);
 float steep=smoothstep(.14,.67,big*.65+.35*coarse);
 vec3 grain=plate(q*.39,1.);
 vec3 rocks=plate(q*.473,2.);
 vec3 leaf=plate(q*.224,4.);
 float hedge=smoothstep(.025,.472,grass.g-grass.b);
 float rich=smoothstep(.19,.64,cloud+.42*(coarse-.5));
 vec3 green=mix(vec3(.63,.796,.43),vec3(1.12,1.084,.87),rich);
 green*=mix(vec3(1.),vec3(.76,1.04,.64),hedge);
 vec3 turf=base*mix(vec3(1.),grass,1.16)*green;
 turf=mix(turf,base*vec3(1.17,.917,.80)*clamp(.485+.476*leaf,vec3(.18),vec3(1.9)),.27*(1.-rich));
 vec3 scatter=mix(grain,rocks,.14+.36*steep*smoothstep(1.23,2.31,r));
 vec3 dust=base*mix(vec3(1.),scatter,.92)*mix(vec3(.92,.88,.796),vec3(1.17,1.13,1.108),big);
 vec3 dirt=mix(turf,dust,shoulder*(1.-.51*grassStrip));
 float moist=wheel*smoothstep(.245,.543,coarse+.487*(cloud-.45)+.19*(grain.r-1.));
 dirt*=1.-.19*moist;
 dirt+=moist*(1.-smoothstep(.06,.42,ray.z))*vec3(.053,.071,.091);
 if(r<3.19&&d<152.&&village<1.){
  vec3 road=washTrack(p,dirt,r,d,ray,big,cloud,coarse,flecks,grass,grain,rocks,leaf,side);
  dirt=mix(road,dirt,smoothstep(.028,.882,village));
 }

 // Mown clover, pockets of darker soil and fragments of lime around the
 // stair. Keep the existing wheel tracks all the way to the main street.
 if(garden>.001&&d<112.){
  float shelter=smoothstep(.19,.768,coarse+.327*(rich-.5)+.19*(leaf.r-1.));
  vec3 mulch=vec3(.099,.074,.034)*clamp(grain*.565+leaf*.293+.141,.168,1.821);
  vec3 ground=mix(dirt*mix(vec3(1.091,.975,.87),vec3(.757,.923,.725),shelter),
                  mulch,.60*(1.-shelter)*(1.-shelter));
  float cut=garden*smoothstep(2.33,4.47,r)*(1.-smoothstep(68.,112.,d));
  dirt=mix(dirt,ground,cut);
  if(d<74.&&r>1.58)dirt=gardenSteps(dirt,q,r,d,flecks,coarse,rocks,grain);
 }
 // Soft-edged, partially grassed stone paving at the market squares.
 if(village>0.){
  vec3 cobble=plate(vec2(q.x*.339,q.y*.339),3.);
  vec3 stone=clamp(cobble,.16,2.3)*mix(vec3(.126,.093,.069),vec3(.191,.172,.141),big);
  float grout=smoothstep(.23,.68,cobble.g+.37*coarse);
  float wear=smoothstep(.26,.68,village+.31*(big-.5)+.49*(coarse-.5));
  float tile=smoothstep(.26,.76,rich+.35*meadow+.29*grout);
  dirt=mix(dirt,mix(vec3(.104,.073,.046)*scatter,stone,tile),wear*.91);
 }
 return mix(base,max(vec3(.008),dirt),near);
}
#endif
`;

