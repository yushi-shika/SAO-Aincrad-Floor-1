import {boneSpan} from './motion-pages.js';
import {faceVertex} from './expression-glsl.js';
import {headTurn} from './attention-glsl.js';
import {beardAlpha} from './beard-whisker.js';
// Rest positions and displacements are in the object's local space.
// The depth and colour passes deliberately share this source.
export const movingSky=`
vec3 clearPanorama(vec3 dir,float lod){
 const vec3 fixedSun=vec3(.9176599,.2203445,.3306791);
 // Sample the captured sun at the live solar direction. Its angular
 // centre has to agree even when the two images have equal intensity.
 // The displacement tapers outside the glare and after its core is gone.
 vec3 shift=fixedSun-dayArc.xyz;
 float delta2=dot(shift,shift);
 if(delta2<.0156&&delta2>1.e-11){
  float align=(1.-smoothstep(.0054,.0156,delta2))*smoothstep(.954,.997,dot(dir,fixedSun));
  dir=normalize(dir+align*shift);
 }
 float nearCore=dot(dir,fixedSun);
 float erase=smoothstep(.987,.9997,nearCore)*(1.-skyTime.z);
 // The cloud deck drifts across the upper sky. Fix the skyline and
 // the recorded sun shaft to preserve the alignment of the sundial.
 float drift=smoothstep(.249,.796,dir.z)*(1.-smoothstep(.88,.98,nearCore));
 vec2 waft=vec2(.061*sin(sceneTime*.0041),.032*sin(sceneTime*.0033));
 vec3 flow=normalize(dir+vec3(waft*drift,.0));
 vec2 uv=skyCoord(flow);
 vec3 e=textureLod(skyTex,uv,lod).rgb;
 // Inside the narrow mirrored horizon the probe doubled a dark twig.
 // Reconstruct only its smooth vapour band from adjacent azimuths.
 float smudge=length((uv-vec2(.64342,.70752))*vec2(133.,55.));
 if(smudge<1.35){
  float y=uv.y;
  vec3 left=textureLod(skyTex,vec2(.63362,y),max(lod,.71)).rgb;
  vec3 right=textureLod(skyTex,vec2(.65482,y),max(lod,.71)).rgb;
  e=mix(e,mix(left,right,clamp((uv.x-.63362)*47.17,.0,1.)),1.-smoothstep(.74,1.35,smudge));
 }
 if(erase>.0002){
  vec3 offset=vec3(-.037,.153,.041);
  vec3 cover=textureLod(skyTex,skyCoord(normalize(dir+offset)),max(lod,1.5)).rgb;
  e=mix(e,cover,erase);
 }
 vec3 light=(exp2(max(e,vec3(0.))*9.1)-1.)/6.3;
 // A tiny purple speck in the panorama becomes conspicuous over the sea.
 light.g=max(light.g,min(light.b,light.r)*.853);
 float horizon=1.-smoothstep(.136,.308,dir.z);
 float lower=smoothstep(.76,.979,dot(dir.xy,normalize(fixedSun.xy)));
 light=mix(light,vec3(.993,1.047,1.146)+min(light,vec3(1.76))*.22,
   horizon*(.232+lower*.768));
 return light;
}
vec3 weatherLight(vec3 raw,vec3 dir){
 float h=smoothstep(-.056,.65,dir.z);
 float dusk=dayArc.w;
 float day=skyTime.x;
 float az=max(0.,dot(dir.xy,normalize(dayArc.xy)));
 // At high sun the gold at the original horizon is not a second
 // sunset. Keep the cloud relief but use the scattered light of a blue sky.
 float builtIn=smoothstep(.617,.934,dot(dir.xy,vec2(.97236,.23342)));
 float lower=builtIn*(1.-smoothstep(.239,.439,dir.z));
 float luma=dot(raw,vec3(.259,.635,.106));
 vec3 bank=mix(raw,vec3(min(1.71,.275+.686*luma)),lower*(1.-skyTime.z));
 float polar=smoothstep(.116,.635,dir.z);
 float clear=.95-.49*smoothstep(.86,2.617,luma);
 vec3 blue=bank*mix(vec3(.754,.943,1.184),vec3(.177,.511,.996),clear*polar);
 float sunlit=max(0.,dot(dayArc.xyz,dir));
 blue+=vec3(.021,.048,.155)*(.27+.73*polar)+vec3(.22,.19,.113)*pow(sunlit,11.);
 vec3 light=mix(bank,blue,day);
 vec3 gold=mix(vec3(1.31,.68,.397),vec3(.62,.617,.817),h);
 light=mix(light,light*gold+vec3(.621,.203,.091)*az*az*(1.-h),dusk);
 float night=skyTime.y;
 vec3 deep=mix(vec3(.267,.407,.697),vec3(.045,.097,.228),h);
 vec3 silver=vec3(.24,.356,.64)*min(raw,vec3(1.5));
 return mix(light,deep+silver*(.5-.267*h),night);
}
vec3 skyRadiance(vec3 dir,float lod){
 vec3 raw=clearPanorama(dir,lod);
 vec3 sky=weatherLight(raw,dir);
 float sd=max(0.,1.-dot(dayArc.xyz,dir));
 float sunShape=(.944/(1.+304.*sd)+3.11/(1.+4890.*sd));
 float warm=1.-smoothstep(.016,.327,dayArc.z);
 vec3 light=mix(vec3(1.,.87,.683),vec3(1.,.477,.143),warm);
 return sky+light*sunShape*smoothstep(-.082,.062,dayArc.z)*(1.-skyTime.z);
}
`;
import {cutGarments} from './resident-tailoring.js';
import {streetChart} from './lantern-streets.js';
import {aerialDepth} from './aerial.js';
export const common=aerialDepth+`
const highp float PI=3.141592653589793;
const highp float TAU=6.283185307179586;
uniform highp float sceneTime,mirrorHeight;
uniform highp float twilight;
uniform highp vec3 sun,solar;
uniform highp sampler2D paramTable;
uniform highp sampler2DArray pigment,detail,smallPigment,smallDetail;
uniform highp sampler2D skyTex;
uniform highp sampler3D indirect;
uniform float tier;
uniform vec2 viewport;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 sq(vec3 x){return x*x;}
vec3 sRGBtoScene(vec3 x){return x*(x*(x*.305306011+.682171111)+.012522878);}
vec3 rotateVector(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec2 turn2(vec2 v,float f){
 float a=cos(f),b=sin(f);return vec2(a*v.x-b*v.y,b*v.x+a*v.y);
}
vec4 matValue(int id,int row){return texelFetch(paramTable,ivec2(id,row),0);}
vec4 pigmentValue(float layer,vec2 tex,vec2 dx,vec2 dy){
 return layer>0.?textureGrad(pigment,vec3(tex,layer-1.),dx,dy):textureGrad(smallPigment,vec3(tex,-layer-1.),dx,dy);
}
vec3 normalValue(float layer,vec2 tex,vec2 dx,vec2 dy){
 return layer>0.?textureGrad(detail,vec3(tex,layer-1.),dx,dy).rgb:textureGrad(smallDetail,vec3(tex,-layer-1.),dx,dy).rgb;
}
float pattern(vec2 p){return fract(52.982*.9999*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 skyCoord(vec3 dir){
 return vec2(.5+atan(dir.x,dir.y)/TAU,clamp((.25-asin(clamp(dir.z,-1.,1.))/TAU)/.30,.0002,.9998));
}
// The panorama includes the original solar core. Fill that part from the
// adjacent cloud before placing the disc on the live celestial arc. Hide
// the lower, reflected strip of the photographic environment.
uniform highp vec4 dayArc,skyTime;
${movingSky}
vec3 eyePosition(){
 vec3 result=cameraPosition;
 if(mirrorHeight>=0.)result.z=2.*mirrorHeight-result.z;
 return result;
}
`;
const clothes=`
#ifdef PERSON
${cutGarments}
attribute vec4 skinKey;
attribute vec2 costume;
attribute vec4 motion;
uniform sampler2D poses;
vec4 unpackBytes(vec2 f){return vec4(mod(f.x,256.),floor(f.x/256.),mod(f.y,256.),floor(f.y/256.));}
mat4x3 bone(float joint,float row){
 vec2 size=vec2(textureSize(poses,0));
 float stride=size.y-1.;
 float page=min(floor(row/stride),size.x/${boneSpan}.0-1.);
 vec2 s=1./size;
 vec2 o=(vec2(joint*3.+page*${boneSpan}.0,row-page*stride)+.5)*s;
 return transpose(mat3x4(texture(poses,o),texture(poses,o+vec2(s.x,0)),texture(poses,o+vec2(s.x+s.x,0))));
}
${headTurn}
${faceVertex}
void dress(inout vec3 p,inout vec3 n,float a,float row,vec3 rest){
 vec4 d=unpackBytes(costume);
 p+=lidClose()*(d.xyz-128.)/11200.;
 vec3 v=p;mat4x3 f;
 if(d.w>=.9&&d.w<=3.1){
  bool bib=d.w==2.;
  f=bone(d.w==3.?16.:15.,row);
  float top=sat((v.z-motion.y-.044)/.154);
  if(d.w>=2.){
   mat4x3 chest=bone(18.,row);
   // Back of the leather belt. The two rims have different radii and
   // cannot be pulled inward as a solid band. Seat the lower rim, thin
   // the outside return, and follow the chest as the wearer leans.
   if(d.w==3.&&motion.y>.54&&gownFlag()<.5&&v.y>.008){
    float flex=sat((chest[1].z-.079)*2.97);
    float lo=1.-smoothstep(.066,.095,v.z-motion.y);
    float outside=sat((rest.y+4.30*rest.x*rest.x-.0404-.0049*lo)*125.);
    float strap=.00582*lo+.00467*outside+.0039*flex*(1.-lo)-.0008*(1.-outside);
    v.y-=smoothstep(.008,.037,v.y)*strap*(v.y/max(.001,rest.y));
   }
   f=f*(1.-top)+chest*top;
  }
  p=f*vec4(v,1.);
  float fall=sat((motion.y+.077-v.z)/.48);
  bool maleBib=bib&&gownFlag()<.5;
  if(bib){
   if(maleBib&&stanceMode()<.5)p.y+=.011*sq(1.-top)-.034*sq(fall);
   else p.y-=.012*(1.-top)-.014*fall*gownFlag();
  }
  if(stanceMode()==1.){
   p.z+=fall*(.014+.011*sin(2.*a+2.66*v.x));
   p.x+=fall*(.019*sin(a-.924)+.012*sin(a+33.18*v.y));
   p.y+=fall*(-.039+.025*sin(2.*a-.268)-clamp(-v.y*8.+.05,-1.,1.)*(.011+.046*abs(cos(a+.013)))+.016*cos(20.*v.x+2.*a));
   if(maleBib)p.y-=.042*fall;
  }else p.y+=fall*(maleBib?.4:1.)*(.007*sin(a)+.004*sin(2.*a+7.*v.x));
 }else{
  vec4 joints=unpackBytes(skinKey.xy),w=unpackBytes(skinKey.zw)/255.;
  f=w.x*bone(joints.x,row);
  if(w.y>0.)f+=w.y*bone(joints.y,row);
  if(w.z>0.)f+=w.z*bone(joints.z,row);
  if(w.w>0.)f+=w.w*bone(joints.w,row);
  p=f*vec4(v,1.);
  if(stanceMode()==2.&&d.w==4.){
   // Ease the folded cloth over the rounded front slat. Static shoe
   // contact and the sway of the upper body remain in the original rig.
   p.y-=.0032*(1.-smoothstep(.007,.046,abs(v.z-.264)));
   if(v.z>.278&&v.z<.629&&p.y>-.224){
    float t=sat((p.y+.224)/.035)*sat((.39-p.z)/.076);
    p.z+=t*max(.29285-p.z,0.);
    p.y=min(p.y,.081+.064*(p.z-.285));
   }
  }
 }
 n=mat3(f)*n;
 attend(p,n,v,d.w,row);
}
#endif
#ifdef DOVE
void peck(inout vec3 p,inout vec3 n,float a,float jump){
 float pulse=pow(.5+.5*cos(a-.35),19.)+pow(.5+.5*cos(a-1.384),29.);
 pulse*=1.-smoothstep(0.,.53,jump);
 float body=max(smoothstep(.104,.328,p.z),smoothstep(.138,.451,p.y));
 float head=smoothstep(.432,.813,p.z);
 float yaw=(.41*sin(a-.21)+.32*sin(a*3.+.41))*(1.-min(pulse,1.))*head;
 p.xy=turn2(p.xy+vec2(0.,.271),yaw)-vec2(0.,.271);
 n.xy=turn2(n.xy,yaw);
 float down=pulse*.746*head;
 p.yz=turn2(p.yz+vec2(.278,-.595),down)+vec2(-.278,.595);
 float r=body*(.03*sin(4.*a)+.052+.759*pulse+.143*jump);
 p.yz=turn2(p.yz+vec2(.033,-.163),r)+vec2(-.033,.163);
 n.yz=turn2(n.yz,down+r);
 p.y-=head*.031*sin(5.*a+.543);p.z=max(p.z,0.);
 p.z+=jump*(1.-smoothstep(.0,.21,p.z))*.083;
}
#endif
`;
const water=`
#ifdef JET
varying highp vec3 streamTangent;
#endif
#if defined(JET) || defined(DROP)
attribute float particle;
#endif
#ifdef DROP
uniform sampler2D splash;
vec3 spray(vec3 p){
 vec2 dim=vec2(textureSize(splash,0));
 float x=(particle+.5)/dim.x;
 vec4 initial=texture(splash,vec2(x,.5/dim.y));
 vec4 moving=texture(splash,vec2(x,(fract(sceneTime/.845)*48.+1.5)/dim.y));
 return moving.xyz+(p-initial.xyz)*moving.w;
}
#endif
#ifdef JET
vec3 pour(vec3 p){
 float u=sqrt(max(0.,1.678-p.z)),a=TAU*3.*sceneTime/.845-u*19.+particle*.711;
 float amp=.0051*pow(min(u,1.),.627);
 return p+amp*vec3(sin(a)+.333*sin(2.*a+.027),cos(a)+.42*cos(2.*a+.546),.234*cos(a)+.72*sin(3.*a));
}
#endif
#ifdef POOL
const vec2 impact[10]=vec2[10](vec2(1.11879,.00081),vec2(.89861,.65319),vec2(.34849,1.07494),
 vec2(-.34761,1.06838),vec2(-.90077,.65354),vec2(-1.12411,.00068),vec2(-.90041,-.65452),
 vec2(-.34681,-1.06846),vec2(.34501,-1.06260),vec2(.88929,-.64554));
vec3 poolWave(vec2 p){
 float a=TAU*sceneTime/2.431;float z=0.;
 vec2 g=vec2(0.);
 // Distant rings have already dissipated. The nearest three contribute
 // the height and its gradient to the normal of each advancing ripple.
 float sector=floor(atan(p.y,p.x)*10./TAU+.5)+10.;
 for(int k=-1;k<=1;k++){
  int i=(int(sector)+k)%10;vec2 r=p-impact[i];
  float d=max(.00014,length(r)),j=float(i);
  float x=.0087*exp(-d*6.62),y=.00371*exp(-d*4.4),m=81.*d-6.*a+j*.295,n=52.751*d-4.*a+j*.275;
  z+=x*cos(m)+y*sin(n);
  float hot=.00875*exp(-sq((d-.035)/.028))*cos(17.*a+r.x*134.+j*3.58)*sin(11.*a+r.y*116.+j);
  z+=hot;
  g+=r/d*(x*(-81.*sin(m)-6.62*cos(m))+y*(52.751*cos(n)-4.4*sin(n))-hot*2.*(d-.035)/.000784);
 }
 float t=dot(vec2(24.,7.),p)-3.*a,u=dot(vec2(-9.,28.),p)+2.*a;
 z+=.00141*sin(t)+.00111*cos(u);
 g+=vec2(24.,7.)*.00141*cos(t)-vec2(-9.,28.)*.00111*sin(u);
 return vec3(g,z);
}
#endif
`;
const weather=`
#ifdef BREEZE
void wind(inout vec3 p,inout vec3 n,float type,float a){
 vec3 v=p;
 if(type==7.)return;
 if(type==1.){
  float w=clamp((12.054-p.z)/4.01,0.,1.15),l=p.z-12.12;
  float theta=2.*a+1.187*l+2.52*v.x+.517*sin(1.47*v.x+1.84*l+a);
  p.y+=pow(w,1.47)*(.123*sin(theta)+.048*cos(4.*a-3.*v.x+2.07*v.z)+.086*sin(a));
  p.x+=.081*w*w*cos(2.*a+v.z*1.05+.991*v.x);
  p.z+=w*w*(.051*sin(a+.953*v.x)+.018*cos(theta)-.015);
  n.x-=.254*w*cos(theta)*n.y;
 }else if(type==2.){
  float hem=(1.-smoothstep(2.26,2.616,p.z))*(1.-smoothstep(-1.627,-1.39,p.y));
  p.y+=hem*(.039*sin(3.*a-v.x*3.77)+.011*sin(4.*a+v.x*7.)+.027*cos(a));
  p.z+=smoothstep(0.,.998,max(0.,sin((v.y+1.65)*PI/2.1)))*(.007*cos(2.*a+v.x*2.418)+.012*sin(a));
  p.z+=hem*.013*sin(2.*a-v.x*5.34);
 }else if(type==3.){
  float w=max(0.,-v.z+.011);
  p+=w*vec3(.026*sin(a)+.014*sin(2.*a+.417),.024*cos(2.*a+.58)+.016*cos(a-.72),.0026*sin(2.*a));
 }else if(type==4.){
  float w=clamp(v.z-.037,0.,1.65);
  p.x+=(.028*sin(2.*a)+.0119*sin(3.*a)+.012*cos(a+8.12*v.x+3.42*v.z))*pow(w,1.96);
  p.y+=(.0171*sin(a+.67)+.016*cos(3.*a+1.738*v.z-4.*v.x+3.1*v.y))*pow(w,1.825);
  p.z-=.00312*w*w*(.68+.51*sin(2.*a+.814*v.z));
  n.z-=dot(n.xy,p.xy-v.xy)/(.061+w);
 }else if(type==5.){
  float lift=smoothstep(.36,9.61,max(0.,p.z));
  vec2 r=vec2(sin(a-.11)+.193*cos(3.*a-1.328)+.371*sin(2.*a),.26*sin(2.*a+.633)+.62*sin(a-.43));
  p.xy+=vec2(-r.y,r.x)*max(p.z,0.)*.00214;
  float gust=sin(4.*a+dot(v,vec3(.147,.242,.373)))+.34*sin(9.*a+dot(v,vec3(1.17,.981,.812)));
  p+=lift*gust*vec3(.009,.0031,-.0026);
 }else{
  float h=clamp(abs(v.z),0.,.7);
  p.xy+=h*h*vec2(.0087*cos(2.*a+v.y),.012*sin(3.*a+v.x));
 }
}
#endif
`;
export const vertex=common+clothes+water+weather+`
#if defined(PERSON) || defined(KINETIC)
${streetChart}
varying highp float coatLight;
#endif
#ifdef PERSON
varying highp vec3 habitRest;
#endif
uniform highp sampler2D shapeTable;
attribute vec4 pointKey,uvOct;
#ifdef CANOPY
attribute vec4 leafPivot;
#endif
attribute vec4 locTime,turn,scalePhase,tintKey;
varying highp vec2 st;
varying highp vec3 wp,vN;
varying vec4 tintAO;
#if defined(BREEZE) && !defined(CANOPY)
varying vec4 plantRest;
#endif
flat out highp int mtl;
flat out highp float blendCode;
#ifdef HARD
flat out highp float homeKey;
out highp vec3 glassLocal;
#endif
#if defined(HARD) && !defined(KINETIC) && !defined(SEALED)
out highp vec3 plank;
#endif
#ifdef KINETIC
flat out highp vec3 mineralSite;
flat out highp vec2 mineralSpin;
#endif
vec3 octToNormal(vec2 e){
 vec2 uv=e*2.-1.;
 vec3 n=vec3(uv,1.-abs(uv.x)-abs(uv.y));
 float t=max(0.,-n.z);
 n.xy+=mix(vec2(t),vec2(-t),step(vec2(0.),n.xy));
 return normalize(n);
}
void main(){
 #ifdef KINETIC
 mineralSite=locTime.xyz;mineralSpin=vec2(1.-2.*turn.z*turn.z,2.*turn.w*turn.z);
 #endif
 int j=int(tintKey.w);blendCode=fract(tintKey.w);
 #ifdef HARD
 // One key per house across all mesh levels. Don't quantize the world
 // coordinates of a fragment: that could divide the middle of a pane.
 homeKey=fract(dot(locTime.xy,vec2(.301143,.188273))+.293674);
 #endif
 vec4 b=texelFetch(shapeTable,ivec2(0,j),0),e=texelFetch(shapeTable,ivec2(1,j),0),m=texelFetch(shapeTable,ivec2(2,j),0);
 vec3 p=b.xyz+e.xyz*(pointKey.xyz/65535.);
 #ifdef CANOPY
 if(blendCode>.00001&&leafPivot.w!=8192.){
  vec3 axis=b.xyz+e.xyz*(leafPivot.xyz/65535.);
  float factor=leafPivot.w/8192.;
  float area=mix(1.,factor*factor,min(1.,blendCode*1.002));
  p=axis+sqrt(area)*(p-axis);
 }
 blendCode=0.;
 #endif
 #ifdef HARD
 glassLocal=p;
 #endif
 vec3 n=octToNormal(uvOct.zw);
 st=m.xy+m.zw*uvOct.xy;
 mtl=int(mod(pointKey.w,512.));
 #if defined(BREEZE) && !defined(CANOPY)
 plantRest=vec4(p,pointKey.z/65535.);
 #endif
 tintAO=vec4(tintKey.rgb,floor(pointKey.w/512.)/127.);
 #ifdef PERSON
 habitRest=p;expressFace(p,n,mtl);silhouette(p,n,tintKey.rgb,scalePhase.x);
 dress(p,n,locTime.w,scalePhase.w,habitRest);
 #endif
 #ifdef DOVE
 peck(p,n,locTime.w,scalePhase.w);
 #endif
 #ifdef BREEZE
 float a=TAU*sceneTime/max(locTime.w,.1)+scalePhase.w;
 wind(p,n,b.w,a);
 #endif
 #ifdef POOL
 if(p.z<.825){
  vec3 wave=poolWave(p.xy);p.z+=wave.z;
  n=normalize(n-vec3(wave.xy,0.)*abs(n.z));
 }
 #endif
 #ifdef JET
 // A fluid element on the arc follows the changing speed of free fall.
 float vertical=sqrt(max(.0,19.62*(1.678-p.z)));
 vec2 radial=normalize(p.xy+vec2(.00001));
 streamTangent=rotateVector(turn,normalize(vec3(.708*radial,-vertical)));
 p=pour(p);
 #endif
 #ifdef DROP
 p=spray(p);
 #endif
 wp=locTime.xyz+rotateVector(turn,p*scalePhase.xyz);
 #if defined(PERSON) || defined(KINETIC)
 coatLight=.0;
 if(twilight>.001&&wp.y>856.)coatLight=localIrradiance(wp).x;
 #endif
 vN=rotateVector(turn,n/scalePhase.xyz);
 #if defined(HARD) && !defined(KINETIC) && !defined(SEALED)
 // Resolve the cabinet frame, including the draped linen and side tray.
 plank=vec3(0.);
 if(locTime.w==-.25&&(mtl==268||mtl==145))plank=vec3(p.xy,-1.-p.z);
 else if(locTime.w<-.5){
  vec2 u=vec2(cos(scalePhase.w),sin(scalePhase.w));
  plank=vec3(dot(wp.xy,u),dot(wp.xy,vec2(-u.y,u.x))-56.66,-locTime.w);
 }
 #endif
 vec3 world=wp;
 if(mirrorHeight>=0.)world.z=2.*mirrorHeight-wp.z;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
export const inputs=`
#if defined(PERSON) || defined(KINETIC)
varying highp float coatLight;
#endif
#ifdef PERSON
varying highp vec3 habitRest;
#endif
varying highp vec2 st;
varying highp vec3 wp,vN;
varying vec4 tintAO;
#if defined(BREEZE) && !defined(CANOPY)
varying vec4 plantRest;
#endif
flat in highp int mtl;
flat in highp float blendCode;
#ifdef HARD
flat in highp float homeKey;
in highp vec3 glassLocal;
#endif
#if defined(HARD) && !defined(KINETIC) && !defined(SEALED)
in highp vec3 plank;
uniform sampler2D counterShade;
#endif
#ifdef KINETIC
flat in highp vec3 mineralSite;
flat in highp vec2 mineralSpin;
#endif
#ifdef JET
varying highp vec3 streamTangent;
#endif
uniform float dither;
bool lodOmit(){
 if(blendCode<.0001)return false;
 float f=pattern(gl_FragCoord.xy+vec2(dither*2.379,dither*(-1.171)));
 if(blendCode<.5)return f<(blendCode-.01)/.48;
 return f>=(blendCode-.51)/.48;
}
`;
export const shadow=common+inputs+`
#ifdef PERSON
${beardAlpha}
#endif
void main(){
 if(matValue(mtl,4).z>.5){
  float layer=matValue(mtl,2).x;
  vec2 ux=dFdx(st),uy=dFdy(st);
  float a=pigmentValue(layer,st,ux,uy).a;
  float cut=.392;
  #ifdef PERSON
  if(isBeardWhisker(mtl)){
   float tx=max(length(ux),length(uy))*(layer>0.?float(textureSize(pigment,0).x):float(textureSize(smallPigment,0).x));
   cut=beardCutThreshold(mtl,st,habitRest,a,tx,true);
  }
  #endif
  if(a<cut)discard;
 }
 gl_FragColor=vec4(1.);
}
`;

