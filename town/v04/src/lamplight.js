// Light from the real shop, colonnade and garden lanterns. The depth of
// a wall, a grille and the gaps between are allowed to coexist in a texel.
// Four quantiles retain those depths without any more WebGL samplers.
import {hours} from './evening-windows-glsl.js';
export const litStreets=`
uniform highp int cityShut;
#ifdef HARD
uniform highp float loftHour;
${hours}
#endif
#if !defined(POOL) && !defined(PANE) && !defined(CANOPY)
vec4 artefact(int x){
 return texelFetch(paramTable,ivec2(x%398,x/398),0);
}
float lampSpoke(int a,float reach,float width){
 float code=artefact(a/4)[a%4];
 vec4 q=mod(floor(code*vec4(1.,.015625,.000244140625,.000003814697265625)),64.)/63.;
 vec4 metres=13.7*q*q;
 return dot(smoothstep(vec4(reach-width),vec4(reach+width),metres),vec4(.25));
}
float lampAccess(vec3 ray,float reach,int id,ivec4 dim){
 vec3 l=ray/max(.0001,dot(abs(ray),vec3(1.)));
 vec2 oct=l.xy;
 if(l.z<0.)oct=(1.-abs(l.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),l.xy));
 vec2 uv=.5+(.5*oct+.5)*float(dim.x-2);
 ivec2 q=ivec2(floor(uv));
 int idx=dim.w*4+id*dim.x*dim.x+q.y*dim.x+q.x;
 vec2 a=fract(uv);
 float r=reach-.128-.048*reach,spread=.127+.060*reach;
 float p=lampSpoke(idx,r,spread),s=lampSpoke(idx+1,r,spread);
 float t=lampSpoke(idx+dim.x,r,spread),u=lampSpoke(idx+dim.x+1,r,spread);
 return mix(mix(p,s,a.x),mix(t,u,a.x),a.y);
}
vec3 lanterns(vec3 wp,vec3 n,vec3 v,vec3 albedo,float rough,float metal,float ao){
 if(textureSize(paramTable,0).y<9||wp.z>25.||abs(wp.x)>=232.||wp.y< -112.||wp.y>=352.)return vec3(0.);
 ivec4 dim=ivec4(texelFetch(paramTable,ivec2(0,7),0)+.5);
 ivec2 g=ivec2((wp.xy+vec2(232.,112.))*.25);
 int bucket=dim.z+(g.x+116*(g.y+(wp.z>=7.25?116:0)))*2;
 vec3 result=vec3(0.);
 float nv=max(.05,dot(n,v));
 float sheen=clamp(.221+.735*rough,.225,.87);
 float specExp=2./(sheen*sheen)-2.;
 vec3 specColor=mix(vec3(.042+.105*pow(1.-nv,4.)),albedo,metal);
 for(int j=0;j<2;j++){
  ivec4 ids=ivec4(artefact(bucket+j));
  for(int k=0;k<4;k++){
   int id=ids[k];
   if(id<0)break;
   // streetSources drops the sun, so the 36 market lights are
   // catalogue 314..349 and atlas 313..348, three per counter.
   if(cityShut!=0&&id>=313&&id<349&&(cityShut&(1<<((id-313)/3)))!=0)continue;
   int first=3184+2*id;
   vec4 src=artefact(first),tone=artefact(first+1);
   vec3 d=src.xyz-wp;
   float s2=max(.00001,dot(d,d));
   if(s2>tone.w*tone.w)continue;
   float reach=sqrt(s2);
   vec3 l=d/reach;
   float incidence=max(0.,dot(n,l));
   float mask=lampAccess(-l,reach,id,dim);
   float through=.064+.936*mask;
   #ifdef HARD
   if(wp.y>215.&&wp.y<334.&&abs(wp.x)<6.5&&wp.z<5.11&&n.z>.76&&l.z>.24){
    through=mix(.61,1.,through)*3.63;
   }
   #endif
   #ifdef PAVING
   // Diffuse light returns to the ground even in the shadow of the
   // lamp's own frame. Direct glints still obey the traced apertures.
   float bounce=.279*smoothstep(.6,.94,n.z)*smoothstep(.19,.76,l.z);
   through+=bounce*(1.-through);
   #endif
   float fall=sq(1.-s2/(tone.w*tone.w))*src.w/(1.25+s2);
   float weight=fall*through*(.29+.71*ao);
   vec3 H=normalize(v+l);
   float spec=pow(max(0.,dot(n,H)),specExp)*(.125*specExp+.25);
   vec3 matte=albedo*(1.-.75*metal)*(.186+.847*incidence);
   float phase=sin(float(id)*327.141+sceneTime*4.98)+.7*sin(float(id)*14.66+sceneTime*7.77);
   result+=tone.rgb*(matte+specColor*spec*incidence)*weight*(1.+.016*phase);
  }
 }
 #ifdef PAVING
 return vec3(27.36,16.47,11.82)*result;
 #elif defined(BOTANY)
 return 4.74*result;
 #else
 return 9.63*result;
 #endif
}
#endif

vec3 stainedLight(vec3 wp,vec3 base,vec3 sheen,int id){
 vec3 c=vec3(0.);
 // A jewel in the centre of the rose, surrounded by individual panes.
 bool smalt=(id>=238&&id<=243)||(id>=254&&id<=258);
 if(smalt&&wp.y< -63.){
  vec2 a=vec2(wp.x,wp.z-10.671);
  float rho=length(a);
  float spoke=cos(20.*atan(a.y,a.x));
  float center=1.-smoothstep(2.35,3.44,rho);
  float lens=1.-smoothstep(3.34,3.43,rho);
  float colour=dot(base,vec3(.28,.571,.149));
  vec3 glass=base/max(.18,colour);
  float amber=step(.98,glass.r);
  vec3 makeLight=mix(vec3(.431,1.112,1.3),vec3(1.671,.787,.319),amber);
  glass=mix(glass,makeLight,.46)*(.347+1.604*sqrt(colour));
  float baffle=(.496+.323*center+.143*spoke+.069*sin(rho*17.));
  float outer=.173+.142*cos(wp.x*1.03+wp.z*.4);
  c+=glass*mix(outer,1.38*baffle,lens);
 }
 // The four dials have distinct metal bezels, faces, hands and numerals.
 if(abs(wp.z-16.145)<3.06&&max(abs(wp.x),abs(wp.y))<3.66){
  vec2 a=vec2(min(abs(wp.x),abs(wp.y)),wp.z-16.145);
  float r=length(a);
  if(r<2.91){
   if(id==226||id==225)c+=vec3(1.667,.912,.279)*(.881+.164*cos(r*9.8));
   else if(id==223||id==224)c+=vec3(.073,.192,.24)*(.534+.438*exp(-abs(r-2.1)*2.));
   else if(id==96||id==43||id==64)c+=vec3(.478,.236,.087)*base;
  }
 }
 if(id==133||id==35||id==53||id==178){
  float wick=sin(wp.z*5.18+wp.x*.478+sceneTime*5.153);
  c+=(.831+.043*wick)*max(2.6*sheen,base*vec3(1.685,1.278,.641));
 }
 // A selection of upper floors is inhabited. Attic materials are chosen
 // for the complete panel, so a single room never changes across a cut.
 if(id==68||id==79||id==89||id==67||id==73){
  float warmth=(id==67||id==73)?.58:1.35;
  float edge=.843+.127*sin(wp.z*1.86)+.09*sin(wp.z*6.9);
  float shade=.712+.218*sin(wp.x*.627+wp.y*.623)+.127*sin(wp.y*1.124);
  #ifdef HARD
  // Later suppers in the arcades. A few upper rooms keep a candle,
  // while the public rose, clock, shop signs and street lamps stay on.
  float room=fract(homeKey*5.37+float(id)*.438447);
  float style=fract(homeKey*7.3281)<.12?1.:0.;
  float home=floor(homeKey*13.999)+2.;
  float living=eveningRoom(style,home,room,mod(loftHour+12.,24.));
  c+=mix(vec3(1.292,.443,.129),vec3(1.262,.576,.217),living)*shade*warmth*edge*living;
  #endif
 }
 if(id>=46&&id<=51)c+=1.47*sheen+.17*base;
 return c;
}
`;

