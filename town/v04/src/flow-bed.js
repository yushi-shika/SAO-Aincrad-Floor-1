// Water contained by stone, wood or tile. The chart for a runnel follows
// the surveyed bed downstream in metres. A basin has no imposed outflow.
import {mustCrests} from './press-channel.js';
import {rainCrests} from './rain-crests.js';
import {filmTag,exitSpeed,drainArc} from './rain-tiles.js';
import {dewTag,dewSpeed,dewCrests,dewBedShade} from './fog-dew.js';
export const courseSurface=`
${rainCrests}
${dewCrests}
${mustCrests}
vec3 courseWater(vec3 p,vec2 st,vec3 eye,vec3 paint,float reach,float light,float skyView,bool run,vec2 dx,vec2 dy,vec2 ab,vec2 cd){
 bool must=run&&abs(st.y-224.)<.107;
 bool cider=!run&&paint.r>2.*paint.b&&paint.r>2.*paint.g;
 bool tile=run&&abs(st.y-${filmTag.toFixed(1)})<.1;
 vec2 q=run?st:p.xy;
 if(must)q.y-=224.;
 if(tile)q.y-=${filmTag.toFixed(1)};
 bool drain=run&&abs(st.y-128.)<.1;
 if(drain)q.y-=128.;
 bool dew=run&&abs(st.y-${dewTag.toFixed(1)})<.1;
 if(dew)q.y-=${dewTag.toFixed(1)};
 float distanceFade=1.-smoothstep(42.,118.,reach);
 float t=sceneTime;
 float a=must?1.:dew?${dewSpeed.toFixed(8)}:drain?${drainArc().speed.toFixed(8)}:tile?${exitSpeed.toFixed(8)}:run?.728:.028;
 float b=tile?.211:run?.549:-.087;
 // Actual travel along the channel. The derivative filters the short
 // cross-waves independently of the stone walls and of the frame rate.
 vec2 d=vec2(q.x-a*t,q.y+.026*sin(3.7*q.x-2.2*t));
 vec2 h=vec2(q.x-b*t,q.y+.132*t);
 vec3 tint=mix(vec3(.058,.196,.193),max(vec3(.016),paint),.56);
 if(paint.r>2.0*paint.b)tint=mix(paint,vec3(.365,.14,.029),.47);
 if(distanceFade<.0001)return tint*(.521+.547*light);
 vec2 g=vec2(
  texture(wearTex,vec3(d*vec2(.046,.181),.17+.006*t)).r,
  texture(wearTex,vec3(h.yx*vec2(.119,.056),.617-.009*t)).r)-.5;
 vec2 wave=vec2(sin(dot(d,vec2(11.91,13.02))-2.24*t)+.72*cos(dot(h,vec2(19.51,-5.05))+1.66*t),
                sin(dot(h,vec2(7.152,-19.51))+3.4*t)+.66*cos(dot(d,vec2(11.44,21.54))-.81*t));
 vec2 slope=(g*.241+wave*.023)*distanceFade;
 float juice=must?pressCrest(q.x-t):0.;
 if(must)slope=vec2(.139+.02*juice+.04*g.x,.129*q.y/.1+.077*g.y+.012*wave.x);
 if(run){
  // st.x is an arc length. Convert the slope back to the two horizontal
  // axes via a tangent, even in a trough running obliquely to the road.
  vec2 u=dx*cd.y-dy*ab.y;
  u=normalize(u*sign(ab.x*cd.y-ab.y*cd.x)+vec2(.000000001));
  slope=mat2(u,vec2(-u.y,u.x))*slope;
 }
 vec2 pool=st-vec2(128.,-128.);
 float radius=length(pool);
 bool soak=!run&&radius<.092;
 float capillary=0.;
 float wetBank=0.;
 if(soak){
  // Return the pressure arriving through the little drain to the reflected
  // sky. Travel through this palm-wide pool is much slower than the jet.
  float age=radius/.219+${drainArc().dt.toFixed(8)}-t;
  float phase=age+.0034*sin(151.*pool.y+.15*wave.x)+.0052*cos(161.*pool.x-.37*wave.y);
  wetBank=smoothstep(.041,.069,length(pool*vec2(1.,1.099)));
  float band=rainCrest(phase);
  float resolve=1.-smoothstep(.005,.018,max(length(ab),length(cd)));
  capillary=(.168*band+.038*cos(47.3*age+1.7*g.x))*resolve*(1.-.8*wetBank);
  slope=.37*slope+pool/max(radius,.002)*capillary;
 }
 vec3 n=normalize(vec3(slope,1.));
 vec3 r=reflect(-eye,n);
 float f=sat(dot(n,eye)),edge=pow(1.-f,4.);
 float shadow=mix(.18,1.,light);
 float occl=mix(.158,1.,skyView);
 vec3 sky=min(vec3(2.3),skyRadiance(vec3(r.xy,abs(r.z)),1.9));
 float lamp=pow(sat(dot(r,sun)),391.);
 float lacing=sin(dot(d,vec2(15.3,13.2))+.48*wave.x)+cos(dot(h,vec2(-8.,26.81))+.73*wave.y+1.82*g.x);
 float mesh=1.-smoothstep(.035,.37,abs(lacing));
 vec3 bed=tint*((.391+.196*g.x)*occl+(.692+.149*g.y)*shadow*solar);
 bed+=vec3(.134,.204,.163)*solar*(mesh*distanceFade*.37*light);
 vec3 back=sky*(.37+.37*occl)*occl+vec3(.038,.052,.052);
 float fresnel=(.166+.50*edge+.071*abs(g.y))*distanceFade;
 vec3 water=mix(bed,back,fresnel)+solar*(1.23*lamp*light*distanceFade);
 if(soak){
  float rim=1.-wetBank;
  vec3 peat=vec3(.093,.066,.037)*(1.+.45*g.x+.65*wetBank)*(.46*occl+solar*shadow*.53);
  float surface=.083+.172*rim+.37*edge;
  vec3 glint=(.06+.95*pow(sat(5.4*capillary),3.))*sky;
  water=mix(peat,sky*vec3(.58,.69,.73)*(.36+.55*occl)+glint,surface);
  water+=.39*lamp*solar*light;
 }
 if(run){
  float stripe=g.x+.56*g.y+.07*wave.x;
  water+=vec3(.156,.203,.188)*smoothstep(.273,.445,stripe)*distanceFade*(.27+.73*light);
  if(drain){
   float width=.009+.023*smoothstep(.0,.153,-q.x);
   float edge=smoothstep(.36*width,width,abs(q.y+.0027*wave.y));
   float crest=rainCrest(q.x/a-t);
   float rate=smoothstep(.07,.83,crest+.24*wave.x+.15*g.x);
   vec3 wet=vec3(.091,.036,.016)*(.57*occl+solar*shadow)+.047*sky;
   vec3 film=water*(.67+.236*crest)+.154*rate*(.42*sky+.53*solar+.09);
   water=mix(water,mix(film,wet,edge),1.-smoothstep(.003,.025,max(length(ab),length(cd))));
  }
  if(tile){
   float epoch=q.x/${exitSpeed.toFixed(8)}-t;
   float fold=rainCrest(epoch);
   float edge=1.-smoothstep(.002,.017,abs(q.y+.0017*wave.x));
   float roll=rainCrest(epoch+q.y*2.4+.017*sin(93.*q.y+3.9*t-21.*q.x));
   float glint=smoothstep(.134,.86,.44*fold+.56*roll-.23*wave.x+.21*g.x);
   float resolve=1.-smoothstep(.003,.016,max(length(ab),length(cd)));
   vec3 clay=vec3(.117,.055,.038)*(.52*occl+.89*solar*shadow);
   vec3 rim=.056*sky+clay+vec3(.015,.024,.021);
   vec3 glaze=mix(rim,water*(.69+.23*fold),.27+.63*edge);
   glaze+=(.19+.81*edge)*glint*(.112*sky+(.061+.144*light)*solar+.042);
   water=mix(water,glaze,resolve);
  }
  if(dew){
${dewBedShade}
  }
 }
 if(must||cider){
  // Apple pulp is turbid. A deep pail absorbs more blue light than
  // the shallow sheet over the copper, even in shade.
  float glimmer=.5+.5*juice;
  float falloff=must?smoothstep(.062,.102,abs(q.y)):0.;
  vec3 honey=must?vec3(.408,.147,.026):vec3(.294,.091,.017);
  honey*=.886+.21*glimmer+.181*g.x+.065*wave.x;
  vec3 pulp=honey*(.39*occl+solar*(.62+.24*glimmer)*shadow);
  float crest=must?smoothstep(.52,.98,juice+.17*g.x)*distanceFade:0.;
  vec3 sheen=back*(.071+.363*edge+.093*crest+.096*falloff)*distanceFade;
  water=pulp*(1.-.323*falloff)+sheen+solar*light*(.10*crest+1.17*lamp)*distanceFade;
 }
 return water;
}
`;
