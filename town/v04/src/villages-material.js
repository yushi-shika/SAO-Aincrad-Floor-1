import {roofLight} from './street-sun.js';
import {streetChart,streetRadiance} from './lantern-streets.js';
import {common} from './deform.js';
import {stoneRain} from './road-rain.js';
import {civicStones} from './civic-stones.js';
import {orchardSkin} from './market-orchard.js';
import {canopyShadow} from './groves.js';
import {roadlifeShade} from './roadlife-shade.js';
import {centres,shifts} from './district-centres.js';
import {troughWater} from './trough-water.js';
import {chartVertex,buildingSurface} from './building-surface.js';
import {civicLight} from './building-surface-civic.js';
import {tiltLinen} from './wain-cloth.js';
import {awningWeave} from './awning-weave.js';

// Each entry in the sunlight atlas was surveyed in the film's original
// coordinates. The landscape and landmarks translate by the same amount.
// Separate the atlas extents rather than the centres. The little pier has
// the same displacement as the eastern village.
const num=x=>x.toFixed(4);
const delta=key=>'vec2('+shifts[key].map(num).join(',')+')';
const limit=(key,n)=>num(centres[key][1]+n);
export const villageShadow=`
vec2 originalTown(vec2 p){
 if(p.y<${limit('medai',354)})return p-(p.x<0.?${delta('horunka')}:${delta('medai')});
 if(p.y<${limit('join',-105)})return p-(p.x<0.?${delta('pass')}:${delta('ruin')});
 if(p.y<${limit('join',100)})return p-${delta('join')};
 if(p.y<${limit('town',145)})return p-${delta('town')};
 return p-${delta('tower')};
}
${streetChart}
${streetRadiance}
// Coordinates along the curved 65-metre tunnel, fitted to the same
// road samples used when the lamp niches were cut into the tuff.
float boreAxis(float y){
 return .014688+y*(.012723+y*(.00219638-.000008049*y));
}
vec2 borePoint(vec2 p){
 vec2 q=mat2(.947011,.321212,-.321212,.947011)*(p-vec2(-2660.,5500.));
 q.x-=boreAxis(q.y);
 return q;
}
float shelter(vec2 q){
 return (1.-smoothstep(8.26,12.4,abs(q.x)))*smoothstep(-10.,8.,q.y)*(1.-smoothstep(39.,56.,q.y));
}
float villageLight(vec2 pier){
 vec2 p=originalTown(pier);
 vec2 q;
 if(p.y<2160.||p.y>9666.)return 1.;
 if(p.y<2810.){
  if(p.x<0.){
   q=(p-vec2(-2400.,2640.))/272.;
   if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.25,.5)).r;
  }else if(p.y<2410.){
   q=(p-vec2(2300.,2270.))/272.;
   if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.25,.5)+vec2(.25,0.)).r;
  }else{
   q=(p-vec2(2535.,2541.))/128.;
   if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.125,.25)+vec2(.875,.5)).r;
  }
 }else if(p.y<5718.){
  if(p.x>0.){
   q=(p-vec2(3042.,5610.))/204.;
   if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.25,.5)+vec2(.75,0.)).r;
  }else{
   q=(p-vec2(-2715.,5500.))/vec2(350.,322.);
   if(max(abs(q.x),abs(q.y))<.5){
    vec2 pos=borePoint(p);
    vec2 lamp=vec2(abs(pos.x)-7.273,pos.y-clamp(27.-round((27.-pos.y)/5.91)*5.91,-2.55,27.));
    float shadow=texture(villageMap,(q+.5)*vec2(.25,.5)+vec2(0.,.5)).r;
    return shadow*(1.-.72*shelter(pos))+.15/(1.+.461*dot(lamp,lamp));
   }
  }
 }else if(p.y<7480.){
  q=(p-vec2(-266.,7300.))/vec2(219.,196.);
  if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.125,.25)+vec2(.75,.5)).r;
 }else if(p.y<8530.){
  q=(p-vec2(124.,8150.))/272.;
  if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.25,.5)+vec2(.5,.0)).r;
 }else{
  q=(p-vec2(-141.,9470.))/vec2(672.,392.);
  if(max(abs(q.x),abs(q.y))<.5)return texture(villageMap,(q+.5)*vec2(.5)+vec2(.25,.5)).r;
 }
 return 1.;
}
`;
export const villageVertex=`
attribute vec4 original;
#ifdef VILLAGE_STEPS
attribute float villageTier;
flat varying float retainedTier;
#endif
attribute vec2 visibility;
attribute vec2 compass;
#ifdef MARKET_ORCHARD
// Smooth the baked pigments. Material ids are constant on each face.
centroid varying vec4 paper;
#else
flat varying vec4 paper;
#endif
varying vec3 eyeVector;
centroid varying vec2 light;
${chartVertex}
void main(){
 #ifdef VILLAGE_STEPS
 retainedTier=villageTier;
 #endif
 paper=original;
 eyeVector=eyePoint()-position;
 light=visibility;
 chart=faceChart(compass);
 gl_Position=projectWorld(position);
}
`;
export const villageFragment=common+villageShadow+roofLight+`
uniform highp sampler3D wearTex;
uniform sampler2D mirrorTex;
uniform float useReflection;
uniform int closedBays;
#ifdef VILLAGE_STEPS
flat varying float retainedTier;
uniform float villageRange;
#endif
#ifdef MARKET_ORCHARD
// Smooth the baked pigments. Material ids are constant on each face.
centroid varying vec4 paper;
#else
flat varying vec4 paper;
#endif
varying vec3 eyeVector;
centroid varying vec2 light;

#ifdef ROAD_DRESS
uniform highp sampler2DArray fieldPlates;
vec3 villageStone(vec2 q,float index){
 vec3 a=texture(fieldPlates,vec3(q,index)).rgb*2.;
 return clamp(a*a,.055,2.384);
}
#endif
${stoneRain}
${civicStones}
${buildingSurface}
${civicLight}
${troughWater}
${awningWeave}
${tiltLinen}
${roadlifeShade}
${canopyShadow}
${orchardSkin}

float districtBase(vec2 q){
 if(q.y<2810.)return q.x<0.?8.3:q.y>2450.?4.938:8.8;
 if(q.y<5730.)return q.x<0.?19.892:20.946;
 return q.y<7620.?13.27:q.y<8650.?15.:.0;
}
void main(){
 #ifdef VILLAGE_STEPS
 // Retain common faces in one draw. Only the retiring class of details
 // needs a threshold, and the pattern never changes with the frame.
 if(retainedTier<villageRange){
  float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(threshold<villageRange-retainedTier)discard;
 }
 #endif
 vec3 p=cameraPosition-eyeVector;
 vec2 st=chart.xy;
 if(mirrorHeight>=0.)p.z+=2.*(mirrorHeight-cameraPosition.z);
 vec3 dx=-dFdx(eyeVector),dy=-dFdy(eyeVector);
 vec3 n=normalize(cross(dx,dy));
 float kind=floor(paper.a*255.+.5);
 #if defined(MARKET_ORCHARD) && defined(VILLAGE_STEPS)
 // The coarse outline used to fill the gaps between real pears even at
 // arm's length. Let each sample belong to just one of the two tiers.
 if(kind==37.&&retainedTier>1.5&&villageRange<1.){
  float stipple=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(stipple>=villageRange)discard;
 }
 #endif
 float tiltCode=(kind>=82.&&kind<=86.)?kind:0.;
 if(tiltCode>0.)kind=9.;
 if(mirrorHeight>=0.){
  if(kind==5.||p.z<mirrorHeight-.025)discard;
  n=-n;
 }
 vec3 E=normalize(eyeVector);
 float dist=length(eyeVector);
 float mist=1.-exp(-max(0.,dist-137.)*.000291*pathInAir(dist,eyeVector.z,p.z+eyeVector.z));
 vec3 N=n,colour=paper.rgb*paper.rgb;
 n=profileNormal(n);
 // MSAA may shade a pixel whose centre is outside a narrow triangle.
 // Interpolated visibility then extrapolates beyond the physical range.
 float ao=sat(light.x),shade=sat(light.y);
 vec3 spec=vec3(0.);
 float gate=1.-smoothstep(92.,279.,dist);
 
 vec2 surveyed=originalTown(p.xy);
 float rough=.72;
 float localZ=p.z-districtBase(surveyed);
 Finish f=Finish(colour,n,rough,0.,0.);
 bool metal=kind==8.||kind==13.||kind==18.||kind==21.||kind==28.;
 bool glaze=kind==26.||(kind==27.&&curved());
 bool glass=kind==4.||kind==16.||glaze;
 bool fitted=!(glass||kind==5.||kind==6.||kind==7.||kind==19.||kind==20.||kind==31.);
 if(gate>.0){
  vec3 local=vec3(surveyed,p.z);
  float base=grain(local*.033);
  float finer=grain(local*.513);
  float pore=grain(local*2.71);
  float patina=.757+.263*base+.166*finer+.077*pore;
  if(kind==5.){
   float worn=.43*grain(local*.135)+.238*grain(local*.57)+.332*pore;
   patina*=.698+.650*worn;
   #ifdef ROAD_DRESS
   vec3 dirt=villageStone(p.xy*.39,1.);
   vec3 cobble=villageStone(p.xy*.339,3.);
   float agri=1.-smoothstep(2370.,2520.,surveyed.x);
   float pave=smoothstep(.32,.685,base*.76+finer*.24)*agri;
   vec3 stone=mix(vec3(.114,.077,.049)*dirt,cobble*vec3(.183,.154,.117),pave);
   colour=mix(colour,max(vec3(.006),stone),gate*.795);
   #endif
  }else if(kind==6.){
   float veins=grain(local*.156);
   float lamina=grain(local*vec3(.039,.043,.096)+vec3(0.,0.,base*.178));
   float split=1.-smoothstep(.012,.073,abs(lamina+.23*(veins-.5)+.12*(finer-.5)-.428));
   float soot=smoothstep(.272,.641,veins+.214*(base-.5));
   patina*=(.713+.39*lamina+.211*finer)*(1.-.376*split);
   colour*=mix(vec3(.734,.75,.823),vec3(1.278,1.163,1.018),soot);
   colour=mix(colour,vec3(.099,.121,.044),max(n.z,0.)*smoothstep(.486,.738,veins)*.571);
   #ifdef ROAD_DRESS
   vec3 w=n*n;
   vec3 rock=villageStone(p.yz*.119,2.)*w.x+villageStone(p.xz*.119,2.)*w.y+villageStone(p.xy*.117,2.)*w.z;
   colour*=mix(1.,clamp(dot(rock,vec3(.343,.449,.208)),.135,2.01),.694*gate);
   #endif
  }else if(kind==19.||kind==20.){
   // The same scanned sorrel and gazania as the clock square. One face
   // of a leaf or flower always owns a complete normalized pair of triangles.
   bool flower=kind==20.;
   vec2 uv=flower?vec2(.018,.019)+st*vec2(.328,.326):vec2(.015,.199)+st*vec2(.416,.377);
   float layer=matValue(flower?122:109,2).x;
   vec4 sample0=pigmentValue(layer,uv,dFdx(uv),dFdy(uv));
   if(sample0.a<.406 || (flower&&length(st-.5)>.505))discard;
   float facing=abs(dot(n,sun));
   vec3 petal=sRGBtoScene(sample0.rgb);
   float centre=1.-smoothstep(.104,.207,length(st-.5));
   if(flower){
    colour=mix(colour*(.273+petal.r*.972),vec3(.063,.024,.008)+petal*.748,centre);
   }else{
    colour*=clamp(.187+petal.g*5.86,.234,1.79);
   }
   spec+=colour*(.157+.281*facing*shade);
  }else if(!glass&&kind!=7.&&kind!=31.){
   float wash=grain(local*vec3(.129,.129,.032));
   // Along the jetty the decking runs across the causeway. Rotate its
   // grain into the local frame, with a different offcut for each plank.
   bool atQuay=abs(surveyed.x-2552.)<28.&&abs(surveyed.y-2545.)<29.;
   vec2 atlas=st;
   float finish=kind;
   if(atQuay){
    vec2 bank=surveyed-vec2(2539.945,2530.524);
    vec2 q=mat2(.7641,.64509,-.64509,.7641)*bank;
    if(kind==1.&&N.z>.86&&p.z>4.42&&p.z<4.984&&q.y>-.22&&
       (abs(q.x)<2.081||(q.y>35.37&&abs(q.x)<7.84))){
     float j=floor(q.y/.395+.5);
     if(chart.w<=0.)atlas=vec2(q.x+fract(j*.613)*2.743,-q.y-j*.031);
     float tread=grain(vec3(q*vec2(.168,.316),.311));
     float wrack=smoothstep(.272,.66,tread+.187*(finer-.5));
     float worn=(1.-smoothstep(.741,1.65,abs(q.x)))*.123;
     patina*=.767+.248*wrack+worn;
     rough*=.477+.49*wrack;
    }
    vec2 off=vec2(abs(q.x)-1.88,q.y-3.72*floor(q.y/3.72+.5));
    if(abs(q.x)>6.)off=vec2(abs(q.x)-7.31,q.y-(q.y>36.97?38.19:35.63));
    if(kind==1.&&N.z>.976&&p.z>5.24&&length(off)<.213){
     // Growth rings are cut across the post. Keep their centre eccentric
     // and feather them out where they would alias under a low sun.
     vec2 knot=off+vec2(.031,-.019);
     float ring=length(knot*vec2(1.074,.971))*56.+1.1*(finer-.5)+.42*(pore-.5);
     float clean=1.-smoothstep(.19,.53,fwidth(ring));
     float line=smoothstep(.292,.482,abs(fract(ring)-.5));
     float saw=.686+.47*finer+.161*pore;
     colour*=vec3(1.16,.991,.815)*saw*(1.-.418*clean*line);
     wash=mix(wash,.541,.73);
     if(chart.w<=0.)atlas=off*.212+vec2(.733,.182);
    }
    if(kind==29.&&q.y>-.311&&abs(q.x)<8.81){
     // Spiral lay of tarred cord, close to the camera. The wrapped portion
     // follows each bollard, then changes to the running sheet outboard.
     finish=9.;
     float rise=p.z-4.95;
     float turns=dot(vec3(q,rise),vec3(18.731,-21.37,32.44));
     if(length(off)<.356&&rise>.138&&rise<.617)
       turns=atan(off.y,off.x)*10.18591636+26.74*rise;
     float view=(1.-smoothstep(.139,.536,fwidth(turns)))*(1.-smoothstep(4.,11.,dist));
     float twist=cos(turns*6.283185);
     float ply=.89+.237*twist-.137*max(0.,-twist)+.259*(pore-.49);
     colour*=mix(1.,ply,view);
     wash=.31+.26*finer;atlas=vec2(q.y*.792,rise*.911);
    }
   }
   f.base=colour;
   dressFace(f,finish,p,atlas,dx,dy,dist,gate,localZ,ao,wash,finer,-1);
   f.rough*=rough/.72;
   if(tiltCode>0.)spec+=tiltCloth(f,eyeVector,N,dx,dy,dist,localZ,tiltCode,shade);
   else if(kind==9.)spec+=awningCloth(f,eyeVector,N,dx,dy,gate,shade);
   colour=f.base;n=f.normal;
  }
  colour*=mix(1.,patina,gate);
 }
 if(kind==0.||kind==15.)shade=smoothstep(.087,.844,shade);
 float close=1.-smoothstep(23.,66.,dist);
 if(gate>.0&&kind!=5.&&kind!=7.){
  shade=localSun(p,N,shade);
  #ifdef ROAD_DRESS
  if(localZ<6.1&&close>.0)shade*=mix(1.,groveShadow(p),close*(1.-smoothstep(1.3,6.,localZ)));
  #endif
 }
 f.base=colour;
 vec3 outColour;
 if(fitted){
  #ifdef MARKET_ORCHARD
  if(kind>36.5&&kind<39.5){
   #ifdef DISH_TOUCH
   shade*=sat(light.y);
   #endif
   outColour=orchardSkin(paper.rgb*paper.rgb,kind,n,E,p,ao,shade,dist);
  }else
  #endif
  outColour=finishLight(f,N,E,ao,shade,gate,dist)+spec;
 }else if(kind==7.){
  int bay=int(floor(-chart.w-6.5));
  bool shut=bay>=0&&bay<16&&(closedBays&(1<<clamp(bay,0,15)))!=0;
  outColour=lanternGlass(p,n,E,colour,dist,shut);
 }else if(glass&&gate<=.001){
  outColour=colour*(.37+.29*ao);
 }else if(glaze){
  outColour=mix(colour*(.37+.29*ao),enamel(colour,n,E,p,ao,shade,dist),gate);
 }else if(glass){
  vec3 glazing=panes(st,N,E,paper.rgb*paper.rgb,p,ao,shade,dist,kind==4.);
  outColour=mix(colour*(.37+.29*ao),glazing,gate);
 }else{
  float film=.94+.06*grain(p*.093);
  vec3 ambient=mix(vec3(.279,.254,.206),vec3(.482,.538,.623),sat(.5+.5*n.z));
  ambient+=vec3(.067,.047,.029)*max(0.,1.-n.z)*film;
  vec3 daylight=solar*(.956*max(.0,dot(n,sun))+.011)*mix(.022,1.,shade);
  if(kind==6.&&gate>.0){
   // Keep the weathered rock treatment from the original gallery.
   vec3 R=reflect(-E,n),H=normalize(E+sun+vec3(1.e-6));
   float nv=clamp(dot(n,E),.031,1.),nl=sat(dot(n,sun));
   vec3 f0=vec3(.034);
   vec3 scatter=schlick(f0,sat(dot(E,H)))*lobe(nv,nl,sat(dot(n,H)),sq(sq(rough)))*shade*solar;
   vec3 sky=ambient*vec3(.644,.529,.422);
   if(R.z>-.155){
    vec3 air=min(skyRadiance(R,7.38),vec3(3.842));
    sky=mix(sky,air*min(vec3(1.),1.62*ambient+.08),smoothstep(-.155,.292,R.z));
   }
   vec3 env=mix(sky,ambient*.756,.93*rough*rough);
   spec+=(scatter+env*mix(schlick(f0,nv),f0,.784*rough)*ao*(1.-.534*rough))*gate;
   colour*=mix(1.,.982-.106*rough,gate);
  }
  outColour=colour*(ambient*ao+daylight)+spec;
 }
 if(kind==16.||kind==26.)troughWater(outColour,f,p,N,E,dx,dy,kind,ao,shade,dist,gate);
 bool tunnel=surveyed.y>5470.&&surveyed.y<5573.&&surveyed.x< -2570.&&surveyed.x> -2705.;
 if(!tunnel&&(fitted||glass)){
  if(twilight>.021&&surveyed.y>8100.)
   outColour+=monumentLight(vec3(surveyed,p.z),kind,paper.rgb*paper.rgb,colour,dist);
  if(glass){f.base*=glaze?.74:.18;f.rough=.259;f.coat=.81;}
  outColour+=lamplight(f,p,N,E,dist);
 }
 if(kind==5.){
  float wetness;
  vec4 setts=guildPaving(p,E,dist,wetness);
  vec3 dressed=mix(colour,setts.rgb,setts.a);
  float slick=mix(.84,wetness,setts.a);
  outColour=rainStone(dressed,p,E,dist,slick)*laneLight(p,twilight)*groveShadow(p);
  if(dist<240.){
   vec3 night=localIrradiance(p);
   outColour*=1.-.132*night.y*(1.-smoothstep(48.,72.,dist));
   outColour+=litPaving(dressed,night,E,slick,twilight)*(1.-smoothstep(174.,240.,dist));
  }
 }else if(twilight>.001&&kind!=7.&&!glass&&dist<164.){
  vec3 night=localIrradiance(p+.094*N);
  float gold=twilight*night.x/(1.+1.018*night.x);
  outColour+=gold*(.051+min(colour,vec3(.664))*1.164)*vec3(1.,.354,.083)*(1.-smoothstep(114.,164.,dist));
 }
  if((fitted||glass||kind==5.)&&surveyed.y>9313.&&surveyed.y<9346.&&twilight>.001&&dist<206.)
   outColour+=courtGlow(vec3(surveyed.x,surveyed.y-9340.,p.z),n,E,colour,metal?1.:0.)*
     smoothstep(.012,.88,twilight)*(1.-smoothstep(114.,206.,dist));
 // Under the moving boatmen the timber deck follows the same six short
 // inclined approach boards as the walker's surveyed landing.
 bool deck=N.z>.82 && p.z>4.369 && p.z<5.121 &&
           abs(surveyed.x-2552.)<28. && abs(surveyed.y-2545.)<29.;
 #ifdef MARKET_INLAY
 outColour*=roadlifeLight(p,dist);
 #else
 if(kind==5.||deck)outColour*=roadlifeLight(p,dist);
 #endif
 if(tunnel){
  vec2 q=borePoint(surveyed);
  if(kind!=7.)outColour*=1.-.614*shelter(q);
  // Resolve the two closest lanterns on this side of the stone gallery.
  // The rising road puts the 12 lights at different elevations.
  float side=q.x<0.?-1.:1.;
  float index=clamp(floor((q.y+2.55)/5.91),0.,4.);
  vec3 surface=paper.rgb*paper.rgb;
  if(kind!=7.&&abs(q.x)<17.&&q.y<40.&&q.y> -15.)for(int i=0;i<2;i++){
   float y=-2.55+(index+float(i))*5.91;
   float height=22.546+.0111*y-.156*side;
   vec2 shift=vec2(side*7.273-q.x+boreAxis(y)-boreAxis(q.y),y-q.y);
   vec3 delta=vec3(mat2(.947011,-.321212,.321212,.947011)*shift,height-p.z);
   float d2=max(.014,dot(delta,delta));
   vec3 L=delta*inversesqrt(d2);
   float facing=max(0.,dot(n,L));
   float falloff=(1.-smoothstep(68.,119.,d2))/(1.+.22*d2);
   vec3 halfVector=normalize(L+E+vec3(.00001));
   float burnish=pow(sat(dot(n,halfVector)),metal?24.:9.);
   vec3 diffuse=(.192+.983*facing)*surface*mix(.276,.911,ao);
   vec3 specular=(metal?.432:.038)*burnish*(.096+.904*facing)*(.249+surface);
   outColour+=vec3(1.48,.674,.268)*falloff*(diffuse+specular);
  }
 }
 gl_FragColor=vec4(mix(max(vec3(0.),outColour),vec3(.853,.898,.985),mist),1.);
}`;
