import {movingSky} from './deform.js';
import {lakeWindField,lakeLeafUniforms,lakeLeafRipples} from './lake-wind.js';
import {hatchSurface} from './lake-hatches.js';
import {lakeGlass} from './lake-mirror.js';
import {shoreLap,shoreContact} from './shore-contact.js';

// The origin is on a world-space texel edge. R and G store the horizontal
// components of the normal, B is entrained air, A is elevation in metres.
export const wakeSurface=`
uniform vec4 wakePatch;
uniform sampler2D wakeField;
vec4 localWater(vec2 point){
 vec2 uv=(point-wakePatch.xy)*.125;
 vec2 edge=abs(uv-.5);
 float border=max(edge.x,edge.y);
 if(border>=.495)return vec4(0.);
 vec4 f=textureLod(wakeField,uv,0.);
 f.xyw=(f.xyw*255.-128.)*vec3(.5,.5,.10)/127.;
 return f*(wakePatch.w*(1.-smoothstep(.41,.49,border)));
}
`;
// Both materials receive the signed distance between the water plane and the
// bed, interpolated over the *same* survey triangle. The existing soil,
// canopy and dock resources are shared. There is no new terrain sampler.
export const lakeWater=`
${lakeGlass}
// Shared by the dry and wet branches of the terrain fragment program.
uniform highp vec4 dayArc,skyTime;
uniform highp float twilight;
// Sunlight on damp gravel meets the same moving reflection on both
// sides of depth zero, including the handover to the moon at dusk.
vec3 lakeDisc(){return dayArc.xyz*(1.-2.*skyTime.w);}
vec3 lakeKey(){
 vec3 colour=min(vec3(1.53),solar*vec3(.640,.656,.640));
 return colour*smoothstep(-.014,.034,lakeDisc().z)*(1.+1.63*skyTime.w);
}
vec3 gravelGlint(vec3 ray){
 float line=pow(clamp(dot(lakeDisc(),vec3(-ray.xy,ray.z)),0.,1.),98.);
 return lakeKey()*vec3(.163,.161,.149)*line;
}
// Individual chips below the water share a mineral palette with the
// exposed gravel. Vary their contour, wet edge and sun-facing bevel.
vec3 lakeGravel(vec2 p, vec3 silt, float sand, float chips) {
 vec2 q=mat2(.814,.581,-.581,.814)*p*5.71+vec2(.91*sand,.69*chips);
 vec2 local=fract(q)-.5;
 vec3 h=fract(floor(q).xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 h=fract((h.xxy+h.yzz)*h.zyx);
 vec2 v=local-.491*(h.xy-.5);
 v.y+=.52*v.x*(h.z-.5);
 v.y*=1.+.97*h.y;
 float r=length(v)+.063*(chips-.5);
 float w=.061+.17*h.x;
 float show=smoothstep(.26,.55,h.y+.61*(sand-.5));
 float stone=(1.-smoothstep(w-.025,w+.019,r))*show;
 float edge=(1.-smoothstep(w-.02,w+.042,r))*show;
 float slope=clamp(.51+.67*dot(v,vec2(.89,.27))/w,.0,1.);
 vec3 colour=mix(vec3(.068,.058,.047),vec3(.229,.204,.153),h.z);
 colour*=.56+.71*slope+.21*chips;
 return mix(silt*(1.-.399*edge),colour,stone);
}
vec3 lakeSediment(vec2 q, float woodland, float east, float close) {
 // Silt bars, washed gravel, soft accumulations of organic material. The
 // largest patches continue unbroken from damp soil into the visible bed.
 float bar=texture(wearTex,vec3(q*.029,.173)).r;
 vec3 warm=mix(vec3(.217,.150,.075),vec3(.178,.139,.098),east);
 vec3 moss=mix(vec3(.092,.112,.045),vec3(.060,.101,.077),east);
 vec3 bed=mix(warm,moss,smoothstep(.295,.692,bar+.092*woodland));
 if(close>0.){
  float sand=texture(wearTex,vec3(q*.843,.734)).r;
  float chips=texture(wearTex,vec3(q*3.66,.298)).r;
  float seam=smoothstep(.49,.7,chips+.38*(sand-.5));
  float quartz=smoothstep(.612,.81,chips+.246*(bar-.5));
  bed*=1.+close*(.771*(sand-.5)+.762*(chips-.5)+.24*seam);
  bed+=vec3(.089,.079,.059)*quartz*close;
  float pebbles=(1.-smoothstep(.007,.039,length(fwidth(q))))*close;
  if(pebbles>.01)bed=mix(bed,lakeGravel(q,bed,sand,chips),pebbles*smoothstep(.199,.674,bar+.386*(sand-.5)));
 }
 return bed*(1.-.167*woodland);
}
// Use the sky's live panorama correction even away from the pier mirror.
// A downward facet sees the horizon rather than the panorama's lower strip.
vec2 skyCoord(vec3 dir){
 const float turn=6.283185307179586;
 return vec2(.5+atan(dir.x,dir.y)/turn,clamp((.25-asin(clamp(dir.z,.012,1.))/turn)/.30,.0002,.9998));
}
${movingSky}
#ifdef LAKE
${wakeSurface}
${lakeLeafUniforms}
${hatchSurface}
${lakeWindField}
${lakeLeafRipples}
${shoreLap}
${shoreContact}
// Small, widely spaced air pockets just below a broken crest.
float lakeBeads(vec2 p,float width){
 vec2 tile=floor(p);
 vec3 h=fract(tile.xyx*vec3(.1097,.1263,.1619));
 h+=dot(h,h.yzx+19.71);
 h=fract((h.xxy+h.zyz)*h.yzx);
 vec2 q=fract(p)-.5-.82*(h.xy-.5);
 float r=.019+.115*h.z*h.z;
 float edge=length(q)-r;
 float aa=clamp(width*24.,.022,.28);
 float wet=1.-smoothstep(-aa,aa,edge);
 return wet*min(1.,r/aa)*(.58+.42*smoothstep(-.04,.03,q.y));
}
vec3 shore(vec3 p,vec3 ray,float d) {
 float east=step(0.,p.x),woodland=(1.-east)*step(900.,p.y);
 float depth=max(0.,edgeDepth);
 float t=sceneTime;
 // Travelling wind-gust streaks modulate local crossing lake waves. Preserve
 // glassy reflections in calm lees and filter every band by pixel footprint.
 vec2 v=mat2(.938,-.347,.347,.938)*p.xy;
 vec2 footprint=fwidth(v);
 float width=max(footprint.x,footprint.y);
 float near=1.-smoothstep(22.,96.,d);
 // At oblique shore angles the fine wind pattern is legible against
 // reflections. Overhead the same contrast would paint repeating stripes.
 float planView=smoothstep(.061,.55,ray.z)*smoothstep(3.,32.,d);
 float broad=max(planView,.88*smoothstep(9.,130.,d));
 float underSky=1.-.902*broad;
 float detail=1.-smoothstep(.058,.235,width);
 float fetch=mix(.74,1.,east)*(1.-.22*woodland);
 vec4 wind=lakeWindState(v,t,depth,earth.gb,fetch);
 float windBand=wind.x,streakCore=wind.y,swell=wind.z,streak=wind.w;
 vec2 bend=vec2(streak,swell)-.5;
 vec2 chop=lakeChopSlope(v,t,bend);
 vec2 ripple=lakeShortRipples(v,t,chop,detail);
 float shallow=smoothstep(.0,.31,depth);
 float reach=.24+.76*(1.-smoothstep(18.,186.,d));
 vec2 slope=chop*vec2(.92,.82)*(.58+.64*windBand)
           +ripple*vec2(1.06,.78)*(.36+1.18*windBand+.35*streakCore);
 slope*=fetch*(.62+.38*shallow)*reach;
 // Near-field crossing capillaries, shallow-shelf lapping (advance/retreat
 // along the bank normal) and per-floating-leaf meniscus ripples.
 float closeCap=(1.-smoothstep(4.5,17.5,d))*(1.-smoothstep(.009,.048,width));
 float closeUp=(1.-smoothstep(2.6,8.5,d))*(1.-smoothstep(.011,.046,width));
 vec2 fine=lakeFineCapillary(v,t,chop,ripple,closeCap);
 // The lapping keeps its phase in world space. A bank direction that is
 // interpolated over a survey triangle must only ever steer amplitudes.
 vec3 littoral=shoreLapMotion(p.xy,t,depth,earth.gb,chop,swell,d,width);
 vec4 leafFx=lakeLeafMotion(p.xy,t,depth,d,width);
 slope*=1.-leafFx.z*.32;
 slope+=fine*fetch*(.48+.86*windBand+.32*streakCore)+littoral.xy+leafFx.xy;
 // A hull, a footing or a stand of rushes calms its lee and returns rings.
 ShoreTouch touch=shoreTouch(p,t,d,width,windBand,chop,ripple);
 slope+=mat2(.938,-.347,.347,.938)*feedingRipples(p.xy,width,t,chop)*smoothstep(.012,.125,depth);
 slope=slope*(1.-touch.calm)+touch.slope;
 // Propagate the impact into the actual normal field of the lake, not
 // just the lighter aerated layer above it. Radial and oblique capillary
 // fronts travel at different speeds. Their phases only use physical XY.
 vec2 jet=p.xy-vec2(920.63293,1936.89219);
 if(dot(jet,jet)<48.&&d<86.){
  float R=length(jet);
  vec2 N=jet/max(.049,R);
  float age=t-1.629049;
  float quiet=(1.-smoothstep(2.41,6.923,R))*(1.-smoothstep(42.,86.,d))*shallow;
  float tail=sin(4.23*N.y-3.151*N.x+.731*age)+.46*cos(4.81*N.x-.539*age);
  float r0=R+.082*tail+.036*sin(3.83*jet.y-2.1*jet.x-.71*age);
  float slope0=.097*cos(7.66*r0-8.83*age)+.038*cos(12.21*r0-10.96*age+tail);
  float slope1=.035*sin(19.63*r0-15.5*age+1.46*tail)+.018*cos(32.*r0-19.6*age);
  float flux=1.-smoothstep(.29,1.72,R);
  vec2 waveN=N*(slope0+detail*slope1)+vec2(chop.y,ripple.x)*(.4+1.41*flux);
  slope+=mat2(.938,-.347,.347,.938)*waveN*quiet*(.365+.82*flux+.21*streak);
 }
 vec4 wake=vec4(0.);
 if(wakePatch.w>0.&&d<9.&&abs(p.z-wakePatch.z)<.01){
  wake=localWater(p.xy);
  // A shallow intersection correction keeps ripples from looking like
  // painted lines at grazing incidence, without displacing the dry mesh.
  vec2 offset=ray.xy*wake.a/max(.28,ray.z);
  wake=localWater(p.xy+offset+.038*ripple*min(1.,4.*length(wake.xy)));
  wake*=smoothstep(.0,.031,depth)*(1.-smoothstep(.043,.143,width));
  slope+=mat2(.938,-.347,.347,.938)*wake.xy+fine*(wake.b*.52);
 }
 vec3 n=normalize(vec3(mat2(.938,.347,-.347,.938)*slope,1.));
 vec3 r=reflect(-ray,n);
 float link=clamp(dot(ray,n),.016,1.);
 vec3 skyRay=r.z>.012?r:normalize(vec3(r.xy,.012));
 vec3 light=min(vec3(2.9),skyRadiance(skyRay,1.42+.86*windBand+.44*streakCore));
 // A bank moves with its actual waterline. Use the reflected ray, so the
 // vegetation breaks into streaks with the sky and vanishes when the
 // viewer looks away from the bank or down through the surface.
 float profile=max(0.,dot(earth.gb,r.xy));
 float crown=profile*(1.+.44*(streak-.5)+.36*chop.y);
 float edge=1.-smoothstep(.57*crown-.019,1.23*crown+.016,r.z);
 float bank=edge*smoothstep(.002,.027,profile);
 vec3 leaf=mix(vec3(.062,.121,.058),vec3(.193,.237,.158),clamp(.41*swell+.53*streak+.34*chop.x,0.,1.));
 leaf*=1.-.23*woodland;
 light=mix(light,leaf,bank*(.89-.32*smoothstep(97.,398.,d)));
 float focus=useReflection>0.?lakeImage(p.xy):0.;
 if(focus>0.){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 mSlope=clamp(slope,vec2(-.22),vec2(.22));
  vec2 offset=vec2(mSlope.y*.108,mSlope.x*.206);
  vec2 corner=abs(uv-.5);
  float rim=1.-smoothstep(.423,.496,max(corner.x,corner.y));
  vec3 image=textureLod(mirrorTex,clamp(uv+offset,.002,.998),.30+.52*windBand+.32*streakCore).rgb;
  focus*=rim*.95;
  light=mix(light,image,focus);
 }
 // Still things standing in the water are mirrored from their measured
 // waterlines, above the bank and below the swimmer's own highlights.
 vec4 standing=vec4(0.);
 if(touch.live>0.){
  standing=shoreMirror(p,skyRay)*(1.-focus);
  light=light*(1.-standing.a)*(1.-.22*touch.ao)+standing.rgb;
 }
 // The submerged ray bends towards the vertical. Absorb warm light first,
 // retaining the bottom under knee-deep water and a darker deep channel.
 float path=max(0.,depth+wake.a)*inversesqrt(.435+.565*max(0.,ray.z)*max(0.,ray.z));
 vec3 clear=mix(vec3(.029,.087,.069),vec3(.009,.071,.100),east);
 vec3 green=mix(vec3(.053,.166,.111),vec3(.022,.168,.174),east);
 float wash=smoothstep(.20,.78,.73*swell+.27*streak);
 if(broad>.001){
  // Sunlit shelves around the islands and a cooler, slower-varying
  // suspended load in deeper water. Neither is advected by the gusts.
  vec2 drift=mat2(.804,.595,-.595,.804)*p.xy;
  float basin=textureLod(wearTex,vec3(drift*.00094,.24),.0).r;
  float eddy=textureLod(wearTex,vec3(p.xy*.00277+.61*(basin-.5),.866),.0).r;
  float shelf=1.-smoothstep(.54,3.21,depth+1.28*(eddy-.5));
  // Sand scatters over a flat bed but falls away against steep
  // headlands. The last 3 m of the distance field are never sampled.
  float bankSlope=depth/max(1.9,-shoreRange);
  float sandbank=(1.-smoothstep(.073,.29,bankSlope))*(1.-smoothstep(1.62,3.18,depth));
  float bars=textureLod(wearTex,vec3(drift*.011+.391*(eddy-.49),.374),.0).r;
  float limit=clamp(23.+33.*(basin-.51)+38.*(eddy-.48)+14.*(bars-.49),5.,28.);
  float bar=(1.-smoothstep(.82,limit,-shoreRange))*(.10+.9*sandbank)*(.51+.49*smoothstep(.253,.651,bars));
  float sediment=clamp(.195+.154*shelf+.46*bar+.81*(basin-.493)+.69*(eddy-.493)+.223*(bars-.492)+.087*wash,.015,.95);
  green*=mix(vec3(1.),vec3(1.49,1.296,1.04),bar*broad);
  clear*=mix(vec3(1.),vec3(.96,.87,.93),broad);
  wash=mix(wash,sediment,broad);
 }
 vec3 deep=mix(clear,green,wash);
 deep*=mix(vec3(1.),vec3(.84,.764,.718),woodland);
 vec3 c=deep,wetBed=deep;
 if(path<2.93){
  vec2 bedUV=p.xy-(ray.xy*.745+n.xy*.224)*path;
  float close=near*(1.-smoothstep(.08,.41,width));
  vec3 bed=lakeSediment(bedUV,woodland,east,close);
  wetBed=bed*.67+vec3(.032,.052,.063)*pow(1.-max(0.,ray.z),2.);
  float caustic=1.-smoothstep(0.,.135,abs(dot(ripple,vec2(.65,.85))+.56*chop.x+.24*littoral.z+.37*wake.x));
  bed+=vec3(.051,.084,.068)*caustic*shallow*close*(1.-.93*twilight);
  vec3 pass=exp(-path*vec3(2.31,1.23,1.04)*(1.06+.46*woodland-.13*east));
  c=mix(deep,bed*vec3(.91,1.05,1.11),pass*(1.-smoothstep(2.17,2.92,path)));
 }
 if(touch.live>0.)c=shoreBelow(c,p,ray,depth,d,deep,touch.ao);
 float fresnel=.052+.672*pow(1.-link,4.17);
 float grazing=smoothstep(.015,.13,depth);
 float windLine=(windBand-.42)*.145+streakCore*.068+(swell-.5)*.036;
 vec3 sky=light*mix(vec3(.524,.734,.797),vec3(.603,.801,.974),east);
 sky*=1.-.249*woodland;
 c=mix(c,sky*(1.-.045*streakCore*underSky),(.46+.54*grazing)*clamp(fresnel+windLine*underSky,.034,.845));
 c*=1.+closeUp*(.145*dot(fine,vec2(.76,.52))+.185*ripple.x+.112*chop.x)+clamp(4.1*wake.a,-.22,.26);
 // A broken line of tiny moving highlights, not ocean foam.
 float glint=clamp(dot(r,lakeDisc()),0.,1.);
 float sparkle=pow(glint,593.)*(.82+.88*detail*(.45+.75*windBand+.45*streakCore));
 c+=lakeKey()*(.088*pow(glint,28.)+2.52*sparkle)*(.28+.72*grazing)*(1.-.87*bank)*(1.-standing.a);
 if(leafFx.w>.001){
  c+=sky*(.048*leafFx.w*grazing)+lakeKey()*(.095*pow(glint,22.)*leafFx.w);
 }
 if(wakePatch.w>0.&&d<9.){
  float steep=length(wake.xy);
  float crest=smoothstep(.009,.06,wake.a);
  float lip=smoothstep(.09,.36,steep);
  // The open sides of the wake are thin angled lenses with a bright
  // crest. Most of the air stays beneath the hands and kicking feet.
  c+=vec3(.048,.089,.099)*crest*(.14+.81*lip);
  if(wake.b>.005){
   vec2 swirl=p.xy+.137*ripple+.09*wake.xy+.053*fine;
   float lace=textureLod(wearTex,vec3(swirl*2.41,.132+.086*t),.24).r;
   float grain=textureLod(wearTex,vec3(swirl*7.82,.244-.14*t),.51).r;
   float eddy=.71*lace+.81*grain-.26+.3*fine.y;
   float trail=smoothstep(.48,.755,eddy+.072*wake.b);
   float streaks=smoothstep(.551,.679,eddy+.096*lip);
   float air=lakeBeads(swirl*46.,width)*(1.-smoothstep(.003,.014,width));
   float foam=wake.b*(.039+.137*trail+.29*streaks+.69*air+.31*lip*trail);
   vec3 diffuse=vec3(.31,.52,.58)+.327*solar;
   c=mix(c,diffuse,min(.84,foam));
  }
 }
 float wetFront=abs(depth-.022+.013*littoral.z+.010*chop.x);
 float waterLip=(1.-smoothstep(.002,.018,wetFront))*near*smoothstep(.26,.72,.45+.35*littoral.z+.42*windBand+ripple.y);
 // Wind lifts a broken film over the shallowest gravel. Its colour
 // reaches the dry shader's wet sediment at depth zero; the geometric
 // triangle boundary should not draw a straight line across the shore.
 if(depth<.46&&d<96.){
  float exposure=earth.r>0.?earth.r:1.;
  float access=exposure*groveShadow(p)*laneLight(p,twilight);
  if(depth<.13){
   float grain=texture(wearTex,vec3(p.xy*.619,.383)).r;
   wetBed+=gravelGlint(ray)*grain;
   wetBed=groveFloor(p,wetBed,4.,d);
  }
  wetBed*=access*mix(vec3(.916,1.,1.095),vec3(1.),access);
  c*=mix(1.,access,.61*(1.-smoothstep(.047,.46,depth)));
 }
 float film=smoothstep(0.,.064+.036*streak+.032*littoral.z+.038*ripple.y,depth);
 c=mix(wetBed,c,film);
 c+=vec3(.079,.118,.113)*(.28+.72*(1.-.82*twilight))*waterLip*film;
 // The last few millimetres of water climb the wet timber or stone.
 c=mix(c,touch.tone,.78*touch.line);
 // Keep the dock shade in precisely the same coordinates as the deck.
 vec2 pier=mat2(.764,.645,-.645,.764)*(p.xy-vec2(1025.945,1320.524));
 float along=abs(pier.y-clamp(pier.y,0.,38.));
 float under=min(length(vec2(max(0.,abs(pier.x)-1.67),along)),
             length(vec2(max(0.,abs(pier.x)-7.48),pier.y-36.9))-.96);
 float deck=1.-smoothstep(-.14,1.63,under);
 return c*(1.-deck*.47);
}
#endif
`;

export const lakeFloor=`
#ifndef LAKE
vec3 lakeMargin(vec3 base, vec3 p, vec3 ray, float d, float track){
 if((edgeDepth<-.49&&shoreRange>23.)||track<2.39)return base;
 float east=step(0.,p.x),woodland=(1.-east)*step(900.,p.y);
 float limit=smoothstep(2.39,3.24,track);
 float broad=smoothstep(15.,127.,d);
 float close=1.-smoothstep(31.,85.,d);
 float bar=texture(wearTex,vec3(p.xy*.061,.549)).r;
 float grain=texture(wearTex,vec3(p.xy*.619,.383)).r;
 // Where low grass meets the strand, alternating fresh and dry silt
 // fans leave room for the reeds. Keep this pattern fixed to both banks.
 vec2 uv=mat2(.804,.595,-.595,.804)*p.xy;
 float basin=textureLod(wearTex,vec3(uv*.00094,.24),.0).r;
 float eddy=textureLod(wearTex,vec3(p.xy*.00277+.61*(basin-.5),.866),.0).r;
 float reed=texture(wearTex,vec3(p.xy*.014,.274)).r;
 float rim=shoreRange+2.51*(bar-.49)+1.84*(grain-.49);
 float verge=1.-smoothstep(1.65,10.7,rim+27.*(eddy-.48)+9.*(reed-.49));
 float dry=smoothstep(.315,.648,reed+.41*(bar-.49)-.088*woodland);
 vec3 rushes=mix(vec3(.586,.736,.626),vec3(1.09,.958,.708),dry);
 base*=mix(vec3(1.),rushes,limit*verge*(.524+.412*broad)*(1.-smoothstep(15.,23.,shoreRange)));
 float gap=max(0.,-edgeDepth);
 float beach=1.-smoothstep(.057,.325,gap+.372*(bar-.5)+.194*(grain-.5));
 vec3 bed=lakeSediment(p.xy,woodland,east,close);
 float wet=1.-smoothstep(.021,.124,gap+.074*(grain-.5));
 vec3 polished=bed*(1.-.33*wet)+vec3(.032,.052,.063)*wet*pow(1.-max(0.,ray.z),2.);
 polished+=gravelGlint(ray)*wet*grain;
 float barWidth=max(.0,1.45+10.3*(reed-.454)+14.*(basin-.47)+5.3*(eddy-.5));
 float shelf=(1.-smoothstep(.26,1.53+barWidth,rim))*(1.-smoothstep(13.,19.,shoreRange));
 vec3 strand=mix(bed,vec3(.288,.218,.142)*(.53+.89*bar),.81*dry);
 float fan=smoothstep(.36,.636,reed+.5*(bar-.5)+.25*(eddy-.5));
 base=mix(base,strand,limit*shelf*(.47+.46*fan)*(.26+.71*broad));
 return mix(base,polished,limit*max(wet,.917*beach)*(1.-smoothstep(.311,.484,gap)));
}
#endif
`;
