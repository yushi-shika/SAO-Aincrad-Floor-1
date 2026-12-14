import {litStreets} from './lamplight.js';
import {common,inputs} from './deform.js';
import {water,jewel} from './fountains.js';
import {meadow} from './meadow.js';
import {groundLight} from './groundlight.js';
import {orchardStrip} from './orchard-road.js';
import {residentLight} from './resident-light.js';
import {residentDetail} from './resident-detail.js';
import {faceInputs} from './expression-glsl.js';
import {residentEye} from './resident-eye.js';
import {residentStitch} from './resident-stitch.js';
import {streetGlass} from './city-glass.js';
import {beardAlpha,beardWhisker} from './beard-whisker.js';
import {foldLinen} from './fold-linen.js';

// A stationary 6-lobe irradiance volume carries the baked diffuse sky,
// two bounces, and the warm practical fixtures. Sunlight is evaluated
// separately so that walking figures cast on both lit and wet stone.
const lighting=`
uniform sampler2D floorTex,mirrorTex;
#ifdef PAVING
uniform sampler2D shadeTex,rainTex;
uniform vec4 shadeGrid;
uniform float contactScale,rainBias;
float castAmbient(vec2 p){
 #ifdef ABOVE_COURT
 // At this height the walking contacts are below one pixel. Reserve
 // their sampler for the city-wide map without losing long shadows.
 return 1.;
 #else
 vec2 uv=(p-shadeGrid.xy)*shadeGrid.z;
 float ratio=smoothstep(.367,.478,max(abs(uv.x),abs(uv.y)));
 float nearby=texture2D(shadeTex,clamp(uv,vec2(-.493),vec2(.493))*vec2(1.,.5)+vec2(.5,.25)).r;
 float distant=texture2D(shadeTex,p*vec2(1.,.5)*shadeGrid.w+vec2(.5,.75)).r;
 return exp2(-contactScale*3.23*mix(nearby,distant,ratio));
 #endif
}
#endif
uniform highp sampler3D wearTex;
uniform highp sampler2DShadow cityDepth,streetDepth,peopleDepth;
uniform mat4 cityLight,streetLight,peopleLight,projectEye;
uniform vec3 texelMetres;
uniform vec3 cascade;
uniform float useReflection,reflectionWidth,ambientScale,exposureSun,waterline;
uniform float wetView;
#if defined(FIELD_REFLECTION) || defined(POOL)
uniform highp sampler3D wetLight;
vec3 wetIncident(vec2 p,vec3 r){
 vec2 at;
 #ifdef POOL
 vec2 cell=step(vec2(0.),p);
 at=vec2(8.+16.*dot(cell,vec2(1.,2.)),152.)+(p-sign(p)*9.08632)/.21;
 #else
 if(p.y>72.&&abs(p.x)<18.){
  at=vec2((p.y-65.)/1.54,112.+p.x/2.25);
 }else if(abs(p.x)>72.&&abs(p.y)<11.){
  at=vec2((abs(p.x)-65.)/(p.x<0.?1.31:1.66),(p.x<0.?126.:138.)+p.y/2.1);
 }else at=p/1.5+52.;
 #endif
 at/=vec2(104.,160.);
 float band=clamp((sqrt(max(0.,r.z))-.226)/.192,0.,2.999);
 float angle=fract(atan(r.y,r.x)/TAU);
 float slice=.01*(25.*floor(band)+24.*angle+.5);
 vec3 a=textureLod(wetLight,vec3(at,slice),0.).rgb;
 vec3 b=textureLod(wetLight,vec3(at,slice+.25),0.).rgb;
 return (exp2(mix(a,b,fract(band))*5.77)-1.)/12.;
}
#endif
uniform float surfaceBias;
uniform float sprayThreshold,sampleMask,restMask;
float fbm(vec3 p,float freq){
 return texture(wearTex,p*freq*.125).r;
}
vec3 illumination(vec3 p,vec3 n){
 vec2 x=abs(p.xy);
 // Outside the finite street light field use an open-sky hemisphere.
 // The last atlas column from the bridge is not an outdoor light probe.
 float country=max(smoothstep(318.,347.,p.y),smoothstep(274.,365.,x.x));
 // The exterior of the old curtain wall faces open pasture. The corner
 // fallback of the street charts is in deep shade. Preserve the bridge chart.
 country=max(country,smoothstep(455.,467.,length(p.xy+vec2(0.,154.)))*smoothstep(20.,37.,x.x));
 vec3 horizon=mix(vec3(.259,.283,.237),vec3(.427,.477,.539),.5+.5*n.z);
 if(country>=1.)return horizon;
 vec2 chart=sign(p.xy)*(min(x,vec2(73.632))/.767+max(x-73.632,vec2(0.))/2.62);
 // Use the empty corners for the four outlying stretches of road.
 // Leave a full texel on the half-size mobile map at every tile edge.
 if(x.x>143.&&x.y<31.){
  float d=p.x>0.?(x.x-134.)*.25:(x.x-137.)/2.6;
  chart=vec2(sign(p.x),1.)*clamp(vec2(102.+d,115.+p.y/1.51),103.5,126.5);
 }else if(p.y>144.&&x.x<35.){
  bool bridge=p.y>221.;
  vec2 q=bridge?vec2((p.y-207.)/6.,p.x/1.56):vec2((p.y-136.)/3.62,p.x/1.879);
  chart=vec2(bridge?-1.:1.,-1.)*clamp(vec2(102.,115.)+q,103.5,126.5);
 }else if(min(x.x,x.y)>82.){
  chart=clamp(chart,-100.,100.);
 }
 vec2 uv=.5+chart/256.;
 float h=max(0.,p.z-.184);
 float z=min(18.,h/.655)+clamp((h-11.79)/1.202,0.,12.)+max(0.,(h-26.214)/3.18);
 float base=(clamp(z,0.,39.)+.5)/240.;
 vec3 q=base+(vec3(0.,2.,4.)+step(n,vec3(0.)))/6.;
 vec3 x0=texture(indirect,vec3(uv,q.x)).rgb;
 vec3 x1=texture(indirect,vec3(uv,q.y)).rgb;
 vec3 x2=texture(indirect,vec3(uv,q.z)).rgb;
 vec3 power=n*n;
 vec3 rgb=exp2(5.08*x0)*power.x+exp2(5.08*x1)*power.y+exp2(5.08*x2)*power.z;
 return mix(max(vec3(.0005),(rgb-1.)*.125),horizon,country);
}
vec4 floorLight(vec2 p,vec2 dx,vec2 dy){
 // Each street occupies a separate chart in the lighting atlas.
 // Compute the pixel footprint in that chart even at the pavement edge.
 // Implicit gradients across the seam can sample unrelated lower mips.
 vec2 tex=p/150.4+.5,scale=vec2(1./150.4);
 if(p.y>72.&&abs(p.x)<18.){
  scale=vec2(1./308.,1./147.2);
  tex=vec2((p.y-68.)*scale.x,1.125+p.x*scale.y);
  dx=dx.yx;dy=dy.yx;
 }else if(abs(p.x)>72.&&abs(p.y)<11.){
  scale=vec2(p.x<0.?-1./258.:1./334.,1./179.2);
  tex=vec2(.5+(abs(p.x)-68.)*abs(scale.x),(p.x<0.?1.0625:1.1875)+p.y*scale.y);
 }
 scale.y*=.8;
 vec4 data=textureGrad(floorTex,tex*vec2(1.,.8),dx*scale,dy*scale);
 // Keep colour precision in the visibility map through premultiplied
 // browser decoders. See the matching range in irradiance.py.
 return vec4((exp2(data.rgb*4.24)-1.)/5.,sat((255.*data.a-165.)/90.));
}
float filteredShadow(highp sampler2DShadow depth,vec3 s,float scale){
 vec2 dv=scale/vec2(textureSize(depth,0));
 float center=texture(depth,s);
 if(tier<.5)return center;
 const vec2 a=vec2(.967,.36),b=vec2(-.36,.967);
 float taps=texture(depth,s+vec3(a*dv,0.))+texture(depth,s-vec3(a*dv,0.))
  +texture(depth,s+vec3(b*dv,0.))+texture(depth,s-vec3(b*dv,0.));
 return center*.26+taps*.185;
}
vec3 projected(mat4 m,vec3 pt,vec3 n,float bias){
 float sine=1.-abs(dot(n,sun));
 vec3 off=bias*(n*(.42+1.38*sine)+sun*(.373+.217*sine));
 return (m*vec4(pt+off,1.)).xyz*.5+.5;
}
float inside(vec3 uv,float w){
 return 1.-smoothstep(.5-w,.497,max(abs(uv.x-.5),abs(uv.y-.5)));
}
float castSun(vec3 p,vec3 n,float base){
 if(base>0.&&mirrorHeight<0.&&cascade.z>.5){
  vec3 xy=projected(peopleLight,p,n,texelMetres.z*.58);
  float weight=inside(xy,.059);
  if(weight>0.)base*=mix(1.,filteredShadow(peopleDepth,xy,1.12),weight);
 }
 return base;
}
float visibility(vec3 p,vec3 n){
 vec3 nearCoord=projected(streetLight,p,n,texelMetres.y*surfaceBias);
 float nearW=cascade.y*inside(nearCoord,.092);
 float a=0.,b=0.;
 if(nearW<.999){
  vec3 farCoord=projected(cityLight,p,n,texelMetres.x*surfaceBias);
  a=mix(1.,filteredShadow(cityDepth,farCoord,.927),inside(farCoord,.032)*cascade.x);
 }
 if(nearW>.001)b=filteredShadow(streetDepth,nearCoord,1.19);
 return castSun(p,n,mix(a,b,nearW));
}
vec3 specFresnel(vec3 f0,float u){
 float v=1.-sat(u);return f0+(1.-f0)*sq(sq(v))*v;
}
// GGX with correlated Smith masking. Pixel footprint adds a lower bound
// to the specular cone so that wet grit does not break into point flashes.
float ggx(float nv,float nl,float nh,float width){
 float a2=max(0.000045,sq(width));
 float den=nh*nh*(a2-1.)+1.;
 float d=a2/max(1.e-7,den*den);
 float g=nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl);
 return min(62.,nl*.5*d/max(.00013,g));
}
vec3 localSky(vec3 R,vec3 light,float rough){
 float above=smoothstep(-.135,.34,R.z);
 vec3 reflectedGround=light*vec3(.49,.434,.38);
 if(above<.000001)return mix(reflectedGround,light*.756,rough*rough*.938);
 vec3 atmosphere=skyRadiance(R,max(.65,8.3+1.94*log2(max(.03,rough))))*min(vec3(1.),1.62*light+.08);
 vec3 reflected=mix(reflectedGround,atmosphere,above);
 return mix(reflected,light*.756,rough*rough*.938);
}
vec4 reflectedPixel(vec3 R){
 vec4 ndc=projectEye*vec4(R.xy,-R.z,0.);
 vec2 atPixel=gl_FragCoord.xy/viewport;
 // The mirror alpha stores the vertical share of the virtual ray. A
 // reflection near a foot has almost no travel after hitting the puddle.
 // The sky still traverses the entire reflected ray.
 vec4 start=projectEye*vec4(wp.xy,2.*waterline-wp.z,1.);
 vec2 atMirror=.5+.5*start.xy/max(.01,start.w);
 float travel=textureLod(mirrorTex,atPixel,.68).a;
 float tail=(waterline-wp.z)*(1.-travel)/max(.089,cameraPosition.z-waterline);
 float ratio=mix(sat(travel+tail),.83,.109);
 vec2 hit=mix(atMirror,.5+.5*ndc.xy/max(.01,ndc.w),ratio);
 float mask=1.-smoothstep(.452,.499,max(abs(hit.x-.5),abs(hit.y-.5)));
 return vec4(hit,ratio,mask*useReflection*smoothstep(.0,.085,ndc.w));
}
vec3 reflectedLight(vec4 hit,vec3 env,float rough){
 float blur=clamp(log2(1.+reflectionWidth*.274*rough*rough*max(.018,hit.z)),0.,8.);
 return mix(env,textureLod(mirrorTex,hit.xy,blur).rgb,hit.w);
}
vec3 mapNormal(vec3 n,vec2 uvx,vec2 uvy,vec3 px,vec3 py,vec3 m){
 vec3 t1=cross(py,n),t2=cross(n,px);
 vec3 t=t1*uvx.x+t2*uvy.x,b=t1*uvx.y+t2*uvy.y;
 float largest=max(dot(t,t),dot(b,b));
 float scale=inversesqrt(max(1.e-16,largest));
 return normalize(n*m.z+scale*(t*m.x+b*m.y));
}
`;
const botany=`
#if defined(BREEZE) && !defined(CANOPY)
#define BOTANY
// A bed's centre is sheltered by the tall fronds and foxgloves. The
// outer stems see more of the bright stone surround. Fold the 24
// planters onto the three centres in one octant of the square.
float crownExposure(vec3 point){
 vec2 p=abs(point.xy);
 p=vec2(min(p.x,p.y),max(p.x,p.y));
 vec2 a=p-vec2(35.464,39.387), b=p-vec2(20.744,46.591), c=p-vec2(10.603,49.886);
 float r=sqrt(min(dot(a,a),min(dot(b,b),dot(c,c))));
 float edge=smoothstep(1.65,2.044,r);
 return mix(smoothstep(1.127,1.634,point.z),1.,edge);
}
// Leaf veins use the restored V04 UVs. Sample mottling in the rest
// position so it follows the moving vine across UV seams.
void ivySurface(inout vec3 base,inout vec3 n,inout float rough,float amount){
 vec3 p=plantRest.xyz;
 float stain=fbm(p,6.72)-.5, veins=fbm(p,34.62)-.5;
 float tissue=fbm(p,107.34)-.5;
 vec3 pore=vec3(fbm(p,211.),fbm(p+1.74,147.),fbm(p-2.37,183.))-.5;
 vec3 dye=mix(vec3(.768,.904,.724),vec3(1.33,1.127,1.09),smoothstep(-.23,.18,stain));
 base*=mix(vec3(1.),dye*(1.+.601*veins+.388*tissue+.421*pore.x),amount);
 rough=mix(rough,clamp(.496+.261*tissue+.277*pore.y,.366,.711),amount);
 n=normalize(n+amount*(.34*pore+vec3(.126*veins,.214*tissue,.172*stain)));
}
// Fixed to the source mesh's own rib parameterisation so a flower
// carries its pigment with it when the stem moves in the breeze.
void lamina(inout vec3 dye,inout vec3 n,inout float rough,vec2 ux,vec2 uy,
            vec3 px,vec3 py,float amount,bool petal){
 vec2 uv=clamp(st,0.,1.);
 float s=abs(uv.x-.5)*2.;
 vec2 footprint=max(abs(ux),abs(uy));
 float seed=float(mtl)*.519;
 float split=fbm(vec3(uv*vec2(7.113,4.12),seed),1.)-.5;
 float tip=smoothstep(.086,.916,uv.y+.094*split);
 float u=uv.x+split*.039+(.5-uv.x)*(.15+.017*sin(uv.y*13.));
 vec3 channel=vec3(u,uv.y,seed);
 float wash=fbm(channel*vec3(22.49,3.36,1.),1.)-.5;
 float fibres=fbm(channel*vec3(87.79,9.6,1.),1.)-.5;
 float cuticle=fbm(channel*vec3(156.,144.,1.),1.)-.5;
 float grain=fbm(vec3(uv*vec2(286.,411.),seed),1.)-.5;
 vec2 slope;
 if(petal){
  float rim=smoothstep(.83,.991,uv.y+fibres*.03+cuticle*.026);
  float pigment=1.+.234*split+.281*wash+.203*fibres+.131*cuticle+.095*grain;
  float thin=.052+.112*tip+.088*rim;
  dye*=mix(vec3(.602,.417,.349),vec3(1.207,1.21,1.064),tip);
  dye*=pigment;
  dye=mix(dye,sqrt(max(dye,vec3(.0))),thin);
  dye+=vec3(.065,.045,.037)*rim;
  rough=clamp(.53+.204*fibres+.107*grain,.381,.706);
  slope=vec2(fibres*.262+cuticle*.148,grain*.12+wash*.064);
 }else{
  float spoke=uv.y-.144*s-.12*s*s+split*.032;
  float weave=abs(fract(spoke*12.4+.5)-.5);
  float resolution=1.-smoothstep(.012,.058,max(footprint.x,footprint.y));
  float rib=1.-smoothstep(.011,.029,s);
  float veins=(1.-smoothstep(.01,.067,weave))*resolution;
  float edge=smoothstep(.882,1.,s+cuticle*.08);
  dye*=mix(vec3(.75,.747,.602),vec3(.982,1.05,1.07),tip);
  dye*=1.+split*.397+wash*.158+cuticle*.186+grain*.233+veins*.235+rib*.419;
  dye*=mix(vec3(1.),vec3(1.178,.864,.682),edge);
  rough=clamp(.487+.232*fibres+.177*cuticle,.32,.69);
  slope=vec2(.212*grain+.179*wash,.163*cuticle+veins*.11);
 }
 float focus=1.-smoothstep(.037,.191,max(footprint.x,footprint.y));
 n=mapNormal(n,ux,uy,px,py,vec3(slope*amount*focus,1.));
}
#endif
`;
export const fragment=common+inputs+lighting+water+jewel+botany+litStreets+`
#ifdef HARD
${meadow}
#ifndef KINETIC
#define DETAIL_GROUND 1
${groundLight}
${orchardStrip}
#endif
#endif
${residentLight}
${foldLinen}
#ifdef PERSON
${faceInputs}
${residentDetail}
${residentEye}
${residentStitch}
${beardAlpha}
${beardWhisker}
#endif
#ifdef HARD
${streetGlass}
#endif
void main(){
 vec3 px=dFdx(wp),py=dFdy(wp);
 vec2 ux=dFdx(st),uy=dFdy(st);
 #ifndef SEALED
 if(mirrorHeight>=0.&&wp.z<mirrorHeight-.006)discard;
 if(lodOmit())discard;
 #endif
 vec4 a=matValue(mtl,0),b=matValue(mtl,1),maps=matValue(mtl,2);
 vec4 surface=matValue(mtl,3),weather=matValue(mtl,4),fabric=matValue(mtl,5);
 #if defined(SEALED) && defined(BOTANY)
 // Opaque, modelled flowers carry their own normals and pigment.
 // Cutout cards, ivy and ribbons always use the general program.
 maps=vec4(0.);
 weather=vec4(0.);
 #endif
 // Only tiles and fixed walls carry rain. Avoid compiling wet-stone
 // reflection sampling into foliage, clothing and transparent surfaces.
 #if !defined(PAVING) && !defined(HARD)
 weather.y=0.;
 #endif
 #if !defined(BOTANY) && !defined(PAVING) && !defined(HARD)
 weather.x=0.;
 #endif
 #if defined(PAVING) || defined(PERSON) || defined(DOVE) || defined(PANE)
 surface.y=0.;
 #endif
 #if defined(PAVING) || defined(PANE) || defined(KINETIC) || defined(DOVE)
 weather.z=0.;
 #endif
 float kind=surface.w;
 float metal=a.w,rough=b.w,coat=surface.z,through=surface.y;
 vec3 base=a.rgb*mix(vec3(1.),tintAO.xyz,weather.w);
 vec3 e=eyePosition()-wp;
 float d=max(.0001,length(e));
 vec3 v=e/d;
 vec3 norm=vN;
 if(dot(norm,norm)<.00003)norm=cross(px,py);
 if(dot(norm,norm)<1.e-18)norm=vec3(0.,0.,1.);
 vec3 n0=normalize(norm);
 if(dot(n0,v)<0.)n0=-n0;
 vec3 n=n0;
 float coverage=1.;
 #ifdef PERSON
 float fibre=1.;
 #endif
 if(maps.x!=0.){
  vec4 color=pigmentValue(maps.x,st,ux,uy);
  #ifndef SEALED
  if(weather.z>.5){
   float texels=max(length(ux),length(uy))*(maps.x>0.?float(textureSize(pigment,0).x):float(textureSize(smallPigment,0).x));
   #ifdef CANOPY
   float threshold=mix(.489,sprayThreshold+.062,smoothstep(.59,12.,texels));
   float range=clamp(.81*fwidth(color.a)+.149,.107,.623);
   coverage=smoothstep(threshold-range,threshold+range,color.a);
   if(coverage<(sampleMask>.5?.018:.501))discard;
   #else
   float threshold=mix(.34,.145,smoothstep(1.3,15.,texels));
   #ifdef PERSON
   threshold=isBeardWhisker(mtl)?beardCutThreshold(mtl,st,habitRest,color.a,texels,false):fibreCut(threshold,texels);
   fibre=color.a;
   #endif
   coverage=clamp((color.a-threshold)*3.84+.5,0.,1.);
   if(coverage<.468)discard;
   #endif
  }
  #endif
  base*=mix(vec3(1.),sRGBtoScene(color.rgb),surface.x);
 }
 #ifdef PERSON
 residentDye(kind,metal,fabric.y,a.rgb,base);
 #endif
 #ifdef HARD
 if(mtl==99&&wp.y>205.){
  float hills=fbm(wp,.039)*.71+fbm(wp,.611)*.29;
  // Local colour, independent of the baked lighting in the last town atlas cell.
  float grain=fbm(wp,3.364);
  float stone=clamp(10.8*base.g,.068,.668);
  vec3 grass=mix(vec3(.04,.075,.018),vec3(.241,.277,.055),smoothstep(.182,.82,hills));
  grass*=.512+stone+.297*grain;
  if(tintAO.r<.5){
   base=grass;
  }else{
   // Follow the lane's signed metre coordinate. Loose soil becomes grass
   // before the actual edge of the strip, even at the narrowest bend.
   float track=abs(st.x*2.73);
   float gristle=fbm(wp,2.16);
   float ripple=fbm(wp*vec3(2.8,.64,1.),.87);
   float damp=1.-smoothstep(.070,.396,abs(track-1.03+(ripple-.5)*.318));
   float pools=damp*smoothstep(.403,.677,hills+.365*(ripple-.5)+.133*(grain-.5));
   float edge=track-1.72*(1.-smoothstep(335.,348.,wp.y))+.945*(ripple-.5)+.68*(gristle-.5)+.413*(grain-.5);
   float verge=max(smoothstep(1.55,2.455,edge),smoothstep(2.235,2.629,track-1.72*(1.-smoothstep(335.,348.,wp.y))));
   float path=1.-smoothstep(.053,.48,track+.153*(ripple-.5));
   base=mix(vec3(.133,.097,.062),vec3(.357,.282,.192),smoothstep(.063,.615,stone));
   base*=(.761+.39*gristle+.153*grain)*(1.-.205*damp-.148*pools);
   base=mix(base,grass*(.87+.15*gristle),max(verge,(.225+.618*hills)*path));
   rough=mix(.79+.076*grain,.296,pools);coat=mix(.011,.414,pools);
  }
  // Diffuse contact in the road furniture's lee, in the same metres as the walk.
  if(wp.y>708.&&wp.y<732.){
   vec2 hut=abs(wp.xy-vec2(48.2911,719.));
   float pad=length(max(hut-vec2(1.389,2.489),vec2(0.)));
   float pier=length(hut-vec2(1.255,2.251));
   float cask=length(wp.xy-vec2(47.2641,716.131));
   float marker=length(wp.xy-vec2(29.7921,725.2));
   base*=.681+.319*smoothstep(.0,1.54,pad);
   base*=.381+.619*smoothstep(.09,.84,min(min(pier,cask-.212),marker-.09));
   float path=abs(wp.y-(719.+.458*(wp.x-46.6)));
   float wear=(1.-smoothstep(.10,.989,path+.58*(grain-.51)))*smoothstep(42.,44.7,wp.x)*(1.-smoothstep(46.,47.1,wp.x));
   base=mix(base,vec3(.156,.114,.062)*(.71+.42*grain),wear*.65);
  }else if(wp.y>515.&&wp.y<552.){
   float foot=abs(wp.x-(28.475+.147*(wp.y-530.)+.49*cos((wp.y-524.)*.292)));
   float stile=smoothstep(531.1,532.,wp.y)*(1.-smoothstep(534.3,535.3,wp.y));
   float stoneShade=(1.-smoothstep(.20,1.095,foot))*(1.-stile)*smoothstep(515.1,516.,wp.y)*(1.-smoothstep(550.,551.,wp.y));
   base*=(1.-.45*stoneShade)*(.51+.49*smoothstep(.31,1.29,length(wp.xy-vec2(45.291,530.35))));
  }
 }
 #endif
 if(maps.y!=0.&&tier>.5){
  vec3 detail0=normalValue(maps.y,st,ux,uy);
  vec2 t=(detail0.xy*2.-1.)*maps.z;
  vec3 tn=vec3(t,sqrt(max(.156,1.-dot(t,t))));
  n=mapNormal(n0,ux,uy,px,py,tn);
  rough=mix(rough,detail0.z,maps.w);
 }
 #ifdef BOTANY
 #ifdef SEALED
 const bool ivy=false;
 #else
 bool ivy=kind==2.&&through<.01&&rough<.52;
 #endif
 bool ivyBloom=ivy&&rough>.44;
 bool floral=kind==2.&&through>.16;
 bool natural=floral&&maps.x==.0;
 bool petal=natural&&through>.31;
 float openSky=sat((tintAO.w-.645)/.355);
 // The ivy and its flowers share the older opaque palette.
 if(ivy){
  through=ivyBloom?.367:.289;
  if(wp.z<.08){
   // A wet fallen blade has a dark underside, drying margins and a
   // pale stem. Keep the stained tissue aligned to the blade as it curls.
   float age=fbm(wp,1.47);
   float mottled=fbm(wp,51.);
   float edge=abs(st.x*2.-1.);
   vec3 ash=mix(vec3(.033,.019,.006),vec3(.285,.101,.025),mottled);
   vec3 leaf=mix(base*.59,ash,smoothstep(.294,.662,age+.132*edge));
   float dried=smoothstep(.402,.785,age+.18*mottled);
   base=mix(leaf,vec3(.316,.17,.052),dried*.56);
   base*=.64+.53*mottled;
   if(st.y<.005)base=vec3(.156,.087,.028);
   rough=.48;through=.081;
  }
  if(d<8.1&&tier>.5){
   float sharp=1.-smoothstep(5.3,8.1,d);
   ivySurface(base,n,rough,sharp*.67);
   if(!ivyBloom&&any(greaterThan(st,vec2(.0001)))){
    vec3 tint=base;
    float gloss=rough;
    lamina(tint,n,gloss,ux,uy,px,py,sharp,false);
    float s=2.*abs(st.x-.5);
    float t=st.y;
    float stain=fbm(plantRest.xyz,24.1)-.5;
    float thin=smoothstep(.67,.995,s+.213*stain);
    float central=1.-smoothstep(.013,.073,s);
    float lobe=sin(t*16.8+3.471);
    float tooth=sin(92.*t+1.416*stain);
    float limit=.918+.091*lobe+.026*tooth+.074*stain-.087*smoothstep(.42,.93,t);
    // Keep subpixel tips intact once the blade is too small for
    // scallops. The original hull is retained by the shadow pass.
    float focus=1.-smoothstep(.009,.052,max(length(ux),length(uy)));
    if(s>mix(1.001,limit,focus*sharp))discard;
    float vein=(t-.219*s-.125*s*s)*5.37+.249*stain;
    float phase=abs(fract(vein+.5)-.5);
    float footprint=clamp(5.26*(abs(ux.y)+abs(uy.y)),.015,.327);
    float ridges=(1.-smoothstep(.017,.052+footprint,phase))*(1.-smoothstep(.003,.296,footprint));
    float pale=central*.451+ridges*.488+thin*.384;
    tint*=vec3(1.044,1.019,.938)*(1.+pale+.469*stain);
    tint+=pale*vec3(.036,.051,.008);
    base=mix(base,tint,sharp);
    rough=mix(rough,gloss,sharp);
   }
  }
 }
 if(natural&&d<7.3&&tier>.5){
  float clear=1.-smoothstep(4.22,7.3,d);
  vec3 tint=base;
  float gloss=rough;
  lamina(tint,n,gloss,ux,uy,px,py,clear,petal);
  base=mix(base,tint,clear);
  rough=mix(rough,gloss,clear);
 }
 #endif
 float footprint=clamp(length(px)+length(py),.00009,1.);
 float extraRough=0.;
 float wet=0.;
 vec3 coatN=n;
 #ifdef PERSON
 vec4 habit=isBeardWhisker(mtl)
  ?beardWhiskerSurface(a.rgb,fibre,base,n,vN*inversesqrt(max(1.e-12,dot(vN,vN))),rough,px,py,footprint)
  :residentSurface(kind,metal,a.rgb,base,n,rough,ux,uy,px,py,footprint);
 if(kind==7.)coat*=smoothstep(.74,.82,habitRest.z)*.5;
 if(kind==9.)needlework(base,rough,footprint,ux,uy);
 vec4 eyeInfo=residentEyeSurface(kind,a.rgb,fibre,base,rough,coat,habit);
 #endif
 float plaster=weather.x;
 if(plaster>.0&&tier>.5){
  float stone=fbm(wp,2.5);
  if(metal>.413&&kind==13.){
   float copper=fbm(wp,7.2);
   float frost=mix(.021,.697,smoothstep(.52,.701,copper));
   base=mix(base,vec3(.0648,.1559,.117),frost);
   rough=mix(.242,.612,smoothstep(.29,.69,copper));
   // A cast surface: silicate pits remain visible along worn edges,
   // especially on the metal bands above the fountain.
   float close=1.-smoothstep(.009,.037,footprint);
   if(close>.002){
    vec3 grain=vec3(fbm(wp,119.),fbm(wp+.637,151.),fbm(wp+1.71,226.))-.5;
    vec3 coarse=vec3(fbm(wp,32.9),fbm(wp+.473,28.6),fbm(wp+.641,51.3))-.5;
    float abrasion=.61*grain.z+.39*coarse.x;
    base*=1.+close*(.486*grain.x+.362*coarse.z);
    n=normalize(n+close*(grain*.31+coarse*.097));
    rough=clamp(rough+.41*close*abrasion,.161,.73);
   }
  }else{
   vec3 wash=mix(vec3(.189,.139,.075),vec3(1.),smoothstep(.5,1.014,wp.z+.76*stone));
   float run=fbm(wp*vec3(1.9,1.9,.223),4.1);
   vec3 marks=mix(vec3(.492,.382,.272),vec3(1.),smoothstep(.293,.512,run));
   base*=mix(vec3(1.),wash,plaster)*mix(vec3(1.),marks,plaster);
   base*=.795+.204*stone;
  }
 }
 if(weather.y>.5){
  float low=fbm(wp,.29),grit=fbm(wp,4.69);
  float mask=low+.171*grit;
  #ifdef PAVING
  vec2 chart=(wp.xy+vec2(129.6,75.2))/vec2(259.2,216.);
  float mean=.5+(texture2D(rainTex,chart).r-.5)/3.713;
  // The last row in the plaza survey does not describe the next 77 m.
  // Join the measured gutters to free-running rain on the north avenue.
  vec2 pad=min(chart,1.-chart)*vec2(259.2,216.);
  mask=mix(mask,mean+.0855+.078*(grit-.5),smoothstep(0.,8.,min(pad.x,pad.y)))+rainBias;
  #endif
  wet=smoothstep(.602,.708,mask);
  rough=mix(.669,.215,smoothstep(.585,.688,mask));
  coat=mix(.02,.786,wet);
  base*=mix(vec3(.99,.974,.928),vec3(.286,.245,.229),smoothstep(.588,.707,mask));
  base*=mix(.64,.94,smoothstep(.25,.71,fbm(wp,3.4)));
  float dw=fbm(wp+vec3(17.22,4.824,0.),4.69);
  coatN=normalize(n0+.069*(n-n0)+vec3(grit-.5,dw-.5,0.)*.038);
  n=normalize(mix(n,n0,.043+wet*.211));
 }else if(kind==17.||kind==12.||kind==0.||kind==19.||kind==13.){
  #ifndef KINETIC
  base*=mix(.701,1.,smoothstep(.219,.749,fbm(wp,3.4)));
  #endif
 }else if(kind==7.){
  base*=vec3(1.018,.943,.928);
 }
 #if defined(HARD) && !defined(KINETIC) && !defined(SEALED)
 if(plank.z<-.5&&footprint<.036)linenCover(base,n,rough,ux,uy,px,py,footprint);
 #endif
 #if defined(POOL) || defined(JET) || defined(DROP)
 vec3 rippleP=wp;
 rippleP.z+=sceneTime*1.9;
 #ifdef POOL
 rippleP=wp+vec3(.162*sceneTime,.041*sceneTime,0.);
 #endif
 vec2 ripple=vec2(fbm(rippleP,18.37),fbm(rippleP+vec3(1.361,3.174,.62),19.71))-.5;
 #ifdef POOL
 n=normalize(n+vec3(ripple,0.)*.056);
 #else
 // Time of flight gives the noise coordinate of each parcel, which
 // stretches naturally as it accelerates towards the basin.
 float flight=sqrt(max(0.,1.678-wp.z)*.203874);
 vec3 vel=vec3(wp.xy*.586+.058*n.xy,flight-sceneTime);
 vec3 stream=vec3(fbm(vel,46.7),fbm(vel+vec3(1.164,0.,2.312),58.12),fbm(vel+vec3(.664,.72,1.413),36.61))-.5;
 vec3 fine=vec3(fbm(vel,170.),fbm(vel+vec3(.021,.139,.566),152.),fbm(vel+vec3(.841,.19,.831),127.))-.5;
 float inspection=1.-smoothstep(.0012,.0048,footprint);
 vec3 micro=vec3(fbm(vel,343.),fbm(vel+vec3(.021,.139,.566),328.),fbm(vel+vec3(.841,.19,.831),253.))-.5;
 vec3 striation=vec3(n.xy*.116+wp.xy*.147,(flight-sceneTime)*.677);
 vec3 furrow=vec3(fbm(striation,89.),fbm(striation+.18,69.),fbm(striation+.641,129.))-.5;
 vec3 waves=stream*.329+fine*.406+inspection*(micro*.921+furrow*.671);
 if(inspection>.002&&tier>1.5){
  // Submillimetre corrugation. A bounded phase and integer
  // frequencies preserve the repeat across a long walk.
  vec3 parcel=vec3(wp.xy*.572+.0066*n.xy,4.75*(flight-mod(sceneTime,32.)));
  vec3 facets=vec3(fbm(parcel,713.),fbm(parcel+.073,823.),fbm(parcel-.21,537.))-.5;
  waves+=facets*.837*(1.-smoothstep(.00099,.00266,footprint));
 }
 n=normalize(n+vec3(ripple,.0)*.084+waves*smoothstep(.0,.148,flight+.078));
 #endif
 rough=.056;metal=.021;
 #endif
 vec3 dx=dFdx(n),dy=dFdy(n);
 float spread=.055*min(.094,dot(dx,dx)+dot(dy,dy));
 float width=sqrt(max(.000012,pow(max(.032,rough),4.)+spread));
 float nv=max(.031,dot(n,v)),nl=max(0.,dot(n,sun));
 float back=max(0.,-dot(n,sun));
 vec3 H=normalize(v+sun);
 float nh=sat(dot(n,H)),vh=sat(dot(v,H));
 vec3 R=reflect(-v,n);
 vec3 direction=n0;
 if(kind==7.)direction=normalize(n0+.403*v);
 float tap=mix(.162,.321,smoothstep(0.,4.,d));
 #ifdef DOVE
 tap=.041;
 #endif
 #ifdef BOTANY
 if(floral||ivy)tap=.079;
 #endif
 vec3 p=wp+direction*tap+v*.081;
 vec3 light;float visibilitySun=0.;bool pavement=false;
 #ifdef PAVING
 pavement=wp.z<.15&&abs(n0.z)>.39&&(
  max(abs(wp.x),abs(wp.y))<74.||
  (abs(wp.x)<17.85&&wp.y>72.&&wp.y<218.05)||
  (abs(wp.y)<10.84&&wp.x> -194.&&wp.x<232.));
 #endif
 if(pavement){
  vec4 grid=floorLight(wp.xy,px.xy,py.xy);
  light=grid.rgb*mix(.56,1.,sat(n0.z));
  // Projected shadows move by metres across the street while the sky
  // colour still matches the late-afternoon panorama. Transfer the fine
  // static map to the live cascades before the edges pull apart.
  vec3 separation=sun-vec3(.9176599,.2203445,.3306791);
  float painted=1.-smoothstep(.0000001,.000016,dot(separation,separation));
  visibilitySun=painted>.9999?castSun(wp,n0,grid.a):
    mix(visibility(wp,n0),castSun(wp,n0,grid.a),painted);
 }else{
  light=illumination(p,normalize(mix(n0,n,.46)));
  if(through>.025)light=mix(light,illumination(wp-n0*.125,-n0),through*.733);
  vec3 bias=dot(n0,sun)<0.?-n0:n0;
  if(nl>.001||through>.005||coat>.0||kind==7.)visibilitySun=visibility(wp,bias);
 }
 float ao=tintAO.w;
 bool shuttered=false;
 #if defined(HARD) && !defined(KINETIC) && !defined(SEALED)
 shuttered=plank.z>.5&&(cityShut&(1<<max(0,int(plank.z+.5)-1)))!=0;
 if(!shuttered&&plank.z>.5&&n0.z>.64&&wp.z<2.51&&wp.z>.82){
  // Keep the tiny contact shadows on the board or cloth that receives
  // them. A bottle on one shelf cannot cast a copy on another shelf.
  float row=wp.z<1.1?-1.:wp.z<1.56?0.:wp.z<2.17?1.:2.;
  float h=row<0.?(plank.x< -1.872?.836:1.0445):row<.5?1.278:row<1.5?1.904:2.501;
  if(abs(wp.z-h)<.003){
   vec2 uv=vec2((plank.x+2.974)*.2,row<0.?(plank.y+1.508)*100.:
     128.+64.*(row+(plank.y-.5)/.70));
   uv.y=(uv.y+320.*(plank.z-1.))/3840.;
   float shade=textureLod(counterShade,uv,0.).r;
   ao*=1.-.863*shade;
   visibilitySun*=1.-.73*shade;
  }
 }
 #endif
 #ifdef PAVING
 if(pavement)ao*=castAmbient(wp.xy);
 #endif
 if(kind==7.||kind==9.)ao*=.966;
 vec3 sky=ambientScale*light;
 #if defined(HARD) || defined(BOTANY) || defined(CANOPY)
 // The distant side of the orchard has no roof. Fade out the light
 // probes of the covered stone bridge as the walk approaches the gate.
 float openCountry=smoothstep(320.,347.,wp.y);
 sky=mix(sky,clamp(sky,vec3(.198,.233,.288),vec3(.75,.82,.90)),openCountry);
 #endif
 vec3 sunlight=solar*visibilitySun*exposureSun;
 float wrap=kind==7.?.128:kind==11.?.063:0.;
 float lambert=mix(nl,back,through);
 if(wrap>.0)lambert=max(0.,(dot(n,sun)+wrap)/(1.+wrap));
 if(kind==7.)sky+=.043*sky*vec3(1.43,.558,.368);
 #ifdef BREEZE
 if(kind==12.&&weather.x<.01){
  float branches=smoothstep(1.88,6.4,wp.z);
  sky*=mix(vec3(1.068),vec3(1.384,1.469,1.477),branches);
 }
 #endif
 #ifdef CANOPY
 if(kind==2.){
  // Thin sunlit and skylit leaves scatter from the full upper
  // hemisphere, even when their visible normal is grazing the sky.
  float crown=smoothstep(2.,9.,wp.z);
  vec3 above=illumination(wp+vec3(0.,0.,.32),vec3(0.,0.,1.));
  sky+=above*ambientScale*vec3(.541,.458,.413)*mix(.51,1.,crown);
  ao=mix(ao,1.,.34*crown);
 }
 #endif
 #ifdef DOVE
 if(kind==10.){
  float under=smoothstep(-.72,.14,n0.z);
  float body=smoothstep(.02,.139,wp.z);
  ao*=mix(.553,1.,under*.632+body*.368);
  sky*=vec3(1.156,1.021,.898);
 }
 #endif
 #ifdef BOTANY
 if(ivy){
  vec3 above=illumination(wp+vec3(0.,0.,.19),vec3(0.,0.,1.));
  float reach=smoothstep(.58,.794,length(plantRest.xy));
  float up=smoothstep(.0,.81,-v.z);
  base+=.183*(sqrt(base)-base);
  sky*=vec3(1.19,1.079,.911);
  sky+=ambientScale*above*vec3(1.09,1.024,.786)*(.612+.61*reach)*(.629+.475*up);
  ao*=mix(.73,1.,openSky);
  lambert=mix(lambert,abs(dot(n,sun)),.17);
 }
 if(floral){
  // Recover the narrow crevice component of the local visibility bake.
  // The broader skylight field is already evaluated on both sides above.
  float throat=petal?smoothstep(.08,.87,st.y):1.;
  float access=mix(.209,1.,pow(openSky,1.013))*mix(.676,1.,throat);
  float exposure=crownExposure(wp);
  // When several small leaves share a pixel, their broad scattered
  // light survives while the contrast of the creases falls away.
  float small=smoothstep(.00097,.00394,d/viewport.y);
  float outer=mix(.298+.178*small,1.,exposure);
  float top=smoothstep(.107,.92,openSky);
  ao=mix(access,tintAO.w,.417*small)*mix(outer,1.,petal?.348:.0);
  if(petal){
   float soft=max(0.,(dot(n,sun)+.39)/1.39);
   lambert=mix(lambert,soft,.207);
   float tilt=smoothstep(-.579,.752,n0.z);
   vec3 bloom=mix(vec3(1.),vec3(1.464,1.69,1.833),top*(.55+.45*tilt));
   float crown=smoothstep(.803,.977,plantRest.w);
   sky*=vec3(1.275,1.159,1.124)*bloom*mix(.682+.112*small,1.417-.224*small,crown);
  }else{
   float leafTip=smoothstep(.61,.95,plantRest.w);
   float blade=natural?mix(.0,.708,leafTip):.521;
   float openEdge=smoothstep(.263,.915,exposure);
   float exposed=mix(top,max(top,blade),openEdge);
   sky*=mix(.763,1.59-.352*small,exposed*mix(exposure,sqrt(exposure),.586))*vec3(1.105,1.061,.983);
   ao=mix(ao,sqrt(ao),.33*exposure);
  }
  sunlight*=mix(.27,1.,ao);
 }
 #endif
 #if defined(BOTANY) || defined(CANOPY)
 if(wp.y>330.){
  float leafLight=openCountry*(1.-smoothstep(3.7,6.4,wp.z));
  ao=mix(ao,max(.631,ao),leafLight);
  sky=max(sky,leafLight*vec3(.47,.536,.61));
  lambert=mix(lambert,max(lambert,.225*abs(dot(n,sun))),leafLight);
 }
 #endif
 vec3 bounce=sky*ao+sunlight*lambert;
 vec3 reflected=localSky(R,sky,rough);
 float f=sq((fabric.w-1.)/(fabric.w+1.));
 vec3 f0=mix(vec3(max(.017,f)),base,metal);
 vec3 F=specFresnel(f0,vh);
 vec3 spec=ggx(nv,nl,nh,width)*sunlight*F*mix(1.,.72,through);
 #if defined(POOL) || defined(JET) || defined(DROP)
 gl_FragColor=liquid(n,n0,v,sky,spec,sq(sq(1.-nv))*(1.-nv),kind,nv,d,footprint);
 if(restMask>.5&&mirrorHeight<0.)gl_FragColor.a=-8.;
 #ifdef POOL
 if(wetView>.5&&wp.z<.83&&n.z>.28){
  vec3 dir=mat3(viewMatrix)*n;
  vec3 up=viewMatrix[2].xyz;
  vec2 slope=vec2(dir.x,dir.y*up.z-dir.z*up.y)/n.z;
  vec2 code=floor((clamp(1.135*slope/(.091+abs(slope)),-1.,1.)+1.)*15.5+.5);
  gl_FragColor.a=-2.-dot(code,vec2(1.,32.))/512.;
 }
 #endif
 return;
 #endif
 #ifdef PANE
 vec3 pane=mix(base*light,reflected,.69)+spec;
 float fres=.049+.951*pow(1.-sat(nv),5.);
 float alpha=mix(fabric.x,.845,fres);
 gl_FragColor=vec4(pane/max(.35,sqrt(alpha)),min(.79,alpha));
 return;
 #endif
 vec3 fv=specFresnel(f0,nv);
 #ifdef HARD
 if(kind==13.&&metal>.416&&plaster>.2){
  // At ground level the lower half of the specular lobe sees
  // pale limestone and bronze rather than open blue sky.
  float low=(1.-smoothstep(1.32,3.61,wp.z))*(1.-smoothstep(-.23,.83,R.z));
  reflected+=sky*low*vec3(.433,.226,.064);
  bounce*=mix(vec3(1.),vec3(1.236,1.128,.934),low);
 }
 #endif
 vec3 reflectionScale=mix(fv,f0,.784*rough)*(1.-.542*rough)*ao;
 #ifdef PAVING
 // A rough granular substrate masks the grazing part of its own lobe.
 // The much smoother film on top retains its full Fresnel response.
 if(pavement){
  // The lanes beyond the colonnade have a narrow strip of visible sky.
  float walls=smoothstep(57.,77.,max(abs(wp.x),wp.y));
  reflectionScale*=1.-.716*walls*smoothstep(.11,.52,rough)*(1.-smoothstep(.115,.476,nv));
 }
 #endif
 #ifdef HARD
 if(mtl==99&&wp.y>205.)reflectionScale*=mix(.20,.83,coat);
 #endif
 vec3 shine=reflected*reflectionScale;
 #ifdef BOTANY
 if(floral){
  shine*=petal?.324:.618;
  spec*=petal?.335:.622;
 }
 #endif
 #ifdef DOVE
 if(kind==10.){
  // Each covert of the dense scan carries one root UV across all
  // seven vertices. Vary the brushed sheen by that stable root.
  if(b.w<.587){
   float barb=fbm(vec3(st*128.63,4.62),1.)-.5;
   base*=1.073+1.327*barb;
   shine*=1.+.586*barb;
  }
  spec*=.77;
  shine*=mix(.738,.313,smoothstep(.19,.66,nv));
 }
 #endif
 #ifdef PERSON
 if(isBeardWhisker(mtl))beardWhiskerShade(base,n,n0,v,habit,sky,ao,sunlight,rough,px,py,bounce,spec,shine);
 else residentShade(kind,metal,base,n,n0,v,habit,sky,ao,sunlight,rough,bounce,spec,shine);
 residentEyeShade(kind,n0,v,eyeInfo,max(length(ux),length(uy)),sky,ao,sunlight,bounce,spec,shine);
 #endif
 vec3 color=base*bounce*(1.-metal)*(.959-.115*rough)+spec+shine;
 if(surface.y>.0)color+=base*sky*.042*ao;
 if(coat>.001){
  float cv=clamp(dot(coatN,v),.0,1.);
  vec3 cr=reflect(-v,coatN);
  float mask=sat(dot(n0,vec3(0.,0.,1.)));
  float glaze=mix(.386,.106,wet);
  float cf=.029+.971*pow(1.-cv,5.);
  float film=coat*cf;
  vec3 env=localSky(cr,sky,glaze);
  if(weather.y>.5&&mask>.438){
   #ifdef FIELD_REFLECTION
   if(wetView>.5&&wet>.005&&pavement){
    vec3 street=wetIncident(wp.xy,cr);
    env=mix(env,street, .91);
    color+=reflectionScale*(street-reflected)*(.74*wet);
   }
   #else
   if(useReflection>.0&&mirrorHeight<0.){
    vec4 hit=reflectedPixel(cr);
    // A puddle can only share the planar mirror while its surface is
    // close to the same plane. Sloping courses smoothly return to the sky.
    if(wp.y>217.5||wp.y< -158.||waterline>1.)
     hit.w*=1.-smoothstep(.127,.794,abs(wp.z-waterline));
    env=reflectedLight(hit,env,glaze);
    #ifdef PAVING
    if(pavement&&wet>.035){
     // The polished grain and the water see the same street, with
     // a broader specular cone for the grain below the water.
     vec3 scatter=reflectedLight(hit,reflected,max(.352,rough));
     float local=smoothstep(.036,.77,wet)*mix(.813,.453,smoothstep(.47,.866,hit.z));
     color+=reflectionScale*(scatter-reflected)*local;
    }
    #endif
   }
   #endif
   vec3 glare=specFresnel(vec3(.03),vh)*ggx(max(cv,.03),sat(dot(coatN,sun)),sat(dot(coatN,H)),glaze*glaze)*sunlight;
   color+=coat*glare;
  }
  color=mix(color,env*ao,film);
 }
 if(kind==5.){
  #ifdef KINETIC
  color=beryl(v,n,light,base,fabric.w,d)+spec;
  #else
  float gem=.039+.917*pow(1.-sat(nv),4.);
  color=reflected*(.073+.695*gem)+spec;
  #endif
 }
 // Daylight on the lamp mantles is independent of the clock dials.
 #ifdef HARD
 bool lampGlass=mtl==133||mtl==35||mtl==53||mtl==178;
 bool streetBell=((mtl==133&&glassLocal.z>4.12&&glassLocal.z<4.88)||(mtl==35&&glassLocal.z>3.94&&glassLocal.z<4.67))&&dot(glassLocal.xy,glassLocal.xy)<.294;
 if(streetBell&&!shuttered)color=glassBell(color,b.rgb,sky,reflected,n,v,glassLocal,d,mtl,homeKey);
 else if(!lampGlass||!shuttered)color+=b.rgb*(lampGlass?mix(1.,.16,skyTime.x):1.);
 #else
 color+=b.rgb;
 #endif
 if(twilight>.0001&&wp.y<352.&&abs(wp.x)<232.){
  #if !defined(POOL) && !defined(PANE) && !defined(CANOPY)
  if(d<114.)color+=twilight*lanterns(wp,n,v,base,rough,metal,ao)*(1.-smoothstep(78.,114.,d));
  #endif
  #ifdef HARD
  if(!lampGlass||!shuttered)color+=stainedLight(wp,base,b.rgb,mtl)*twilight;
  #endif
 }
 #ifdef HARD
 // The orchard builder has a separate strip and a wider underlay. Their
 // last triangles end at different points. Use the surveyed lane even on
 // the underlay, including the same rain pockets as the open country.
 if(mtl==99&&wp.y>315.){
  float fade=max(smoothstep(726.,750.,wp.y),smoothstep(56.,81.,abs(wp.x)));
  #ifndef KINETIC
  float r=orchardTrack(wp.xy);
  float amount=max(fade,.481*smoothstep(337.,386.,wp.y)*(1.-smoothstep(2.27,3.09,r)));
  if(amount>0.){
   vec3 turf=meadowColour(wp,r);
   vec2 dir=dFdx(r)*py.xy-dFdy(r)*px.xy;
   vec2 across=vec2(dir.y,-dir.x)/max(.0000001,length(dir));
   vec3 track=dress(wp,turf,r,d,pastureNoise(wp,2.51),v,across);
   color=mix(color,track,amount);
  }
  #else
  if(fade>0.)color=mix(color,meadowColour(wp,tintAO.r<.5?5.:abs(st.x*2.73)),fade);
  #endif
 }
 #endif
 #ifdef BOTANY
 // Light passes through the thin grass along the orchard path. The old
 // garden contact bake otherwise makes this exposed bank almost black.
 if(wp.y>346.&&(mtl==107||mtl==106||mtl==123||mtl==124)){
  float tip=smoothstep(.11,.87,plantRest.w);
  float sunward=.59+.41*abs(dot(n,sun));
  vec3 grassLight=mix(vec3(.046,.077,.020),vec3(.228,.246,.068),tip);
  grassLight*=sunward*(.77+.23*visibilitySun)*(.74+.53*fbm(wp,.85));
  color=mix(color,max(color,grassLight),smoothstep(346.,370.,wp.y));
 }
 #endif
 #if defined(PERSON) || defined(KINETIC)
 if(twilight>.001&&wp.y>352.){
  float crease=0.;
  #ifdef PERSON
  crease=habit.w;
  #endif
  color+=livingLight(wp,n,v,base,d,rough,kind,crease);
 }
 #endif
 #if defined(HARD) || defined(BOTANY) || defined(CANOPY) || defined(PAVING)
 // Match the relief's air colour in the distant view back from the road.
 float valley=max(smoothstep(331.,410.,cameraPosition.y),smoothstep(120.,474.,cameraPosition.z));
 float distant=1.-exp(-max(0.,d-142.)*.000273*pathInAir(d,e.z,wp.z+e.z));
 color=mix(color,vec3(.853,.898,.985),valley*distant);
 #endif
 float reliability=.99;
 #if defined(PERSON) || defined(DOVE)
 reliability=.53;
 #endif
 if(coverage<.991)reliability=min(reliability,.88);
 #ifdef FIELD_REFLECTION
 if(wetView>.5&&pavement&&wet>.02&&n0.z>.94)reliability=-.5-wet;
 #endif
 #ifdef CANOPY
 reliability=mix(.975,coverage,sampleMask);
 #endif
 #ifdef BOTANY
 // The main target's alpha also identifies plant detail in the
 // contact, dew and temporal passes. These are not blend opacities.
 if(floral||ivy)reliability=petal?.83:.871;
 if(kind==5.){
  if(tier>.5)reliability=.079+.096*pow(1.-sat(nv),3.);
  else color+=light*vec3(.28,.217,.211);
 }
 #endif
 if(mirrorHeight>=0.){
  float height=max(0.,wp.z-mirrorHeight);
  reliability=height/max(.035,height+cameraPosition.z-mirrorHeight);
 }
 // A single sample containing a moving subject must also exclude the
 // resolved pixel. The HDR intermediate keeps this signed coverage.
 #if defined(PERSON) || defined(DOVE) || defined(KINETIC)
 if(restMask>.5&&mirrorHeight<0.)reliability=-8.;
 #endif
 gl_FragColor=vec4(max(vec3(.0),color),reliability);
}
`;

