import {common} from './deform.js';

export const roofVertex=common+`
uniform highp sampler2D shapeTable;
attribute vec4 pointKey,uvOct,locTime,turn,scalePhase,tintKey;
varying highp vec3 wp,local,vN;
varying highp vec2 st;
flat out highp int mtl;
flat out float seed;
varying float bake;
void main(){
 int j=int(tintKey.w);
 vec4 b=texelFetch(shapeTable,ivec2(0,j),0),e=texelFetch(shapeTable,ivec2(1,j),0),m=texelFetch(shapeTable,ivec2(2,j),0);
 local=b.xyz+e.xyz*(pointKey.xyz/65535.);
 wp=locTime.xyz+rotateVector(turn,local*scalePhase.xyz);
 vec2 oct=uvOct.zw*2.-1.;
 vec3 n=vec3(oct,1.-abs(oct.x)-abs(oct.y));
 float t=max(0.,-n.z);n.xy+=mix(vec2(t),vec2(-t),step(vec2(0.),n.xy));
 vN=rotateVector(turn,n/scalePhase.xyz);
 st=m.xy+m.zw*uvOct.xy;
 mtl=int(mod(pointKey.w,512.));
 bake=floor(pointKey.w/512.)/127.;
 seed=fract(dot(locTime.xy,vec2(.13371,.3157)));
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}
`;

const uniformLight=`
uniform highp sampler3D wearTex;
uniform highp sampler2DShadow cityDepth;
uniform mat4 cityLight;
uniform vec3 texelMetres,cascade;
uniform float ambientScale,exposureSun;
varying highp vec3 wp;
`;
const courtLight=`
uniform sampler2D roofMap;
vec2 fieldUV(vec2 p){return (p+vec2(464.,173.))/vec2(928.,484.);}
float hash2(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1217,.1619,.1373));
 a+=dot(a,a.yzx+21.19);
 return fract((a.x+a.y)*a.z);
}
float pen(float d,float w,float aa){
 return sat(.5+(.5*w-abs(d))/aa)-sat(.5+(-.5*w-abs(d))/aa);
}
float sunMask(vec3 p,vec3 n){
 float f=1.-abs(dot(sun,n));
 vec3 offset=texelMetres.x*(n*(.42+1.38*f)+sun*(.373+.217*f));
 vec3 q=(cityLight*vec4(p+offset,1.)).xyz*.5+.5;
 float amount=(1.-smoothstep(.45,.495,max(abs(q.x-.5),abs(q.y-.5))))*cascade.x;
 float real=texture(cityDepth,q);
 if(amount>.997)return real;
 // Outside the live shadow cascade the same footprints give the direction
 // and length of cast shade as the sun moves. Leave room for diffuse sky.
 vec2 uv=fieldUV(p.xy+n.xy*.24);
 float height=textureLod(roofMap,uv,.39).a*38.;
 float occl=smoothstep(.21,1.98,height-p.z);
 return mix(1.-.85*occl,real,amount);
}
vec3 aerial(vec3 col){
 vec3 d=cameraPosition-wp;float len=length(d);
 float valley=max(smoothstep(331.,410.,cameraPosition.y),smoothstep(120.,474.,cameraPosition.z));
 float haze=1.-exp(-max(0.,len-142.)*.000273*pathInAir(len,d.z,cameraPosition.z));
 return mix(col,vec3(.853,.898,.985),haze*valley);
}
vec3 skyLamp(vec3 n,float ao,float lit){
 vec3 bounce=mix(vec3(.296,.278,.245),vec3(.444,.484,.547),sat(.39+.61*n.z));
 return ambientScale*bounce*ao+solar*(max(dot(n,sun),0.)*lit*exposureSun);
}
`;
export const roofLight=common+uniformLight+courtLight;
const surface=roofLight+`
varying highp vec3 local,vN;
varying highp vec2 st;
flat in highp int mtl;
flat in float seed;
varying float bake;
`;
export const roofFragment=surface+`
uniform vec4 profile;
// All proportions are local to the source mesh. Its stepped plinth, the
// overhanging top floor and each chimney use the same scale as the windows.
vec3 elevation(vec3 p,vec3 n,bool onY,vec3 plaster,inout vec3 glow){
 float halfFace=onY?4.978:4.424;
 float u=onY?p.x:p.y;
 float plate=profile.x;
 float bay=onY?2.89:2.63;
 float floors=max(2.,floor((plate-4.18)/3.3+.5)),storey=(plate-4.18)/floors;
 float level=(p.z-4.18)/storey;
 float cell=floor(u/bay+.5),x=u-bay*cell;
 float y=storey*(fract(level)-.51);
 float aa=clamp(.61*max(fwidth(u),fwidth(p.z)),.025,3.);
 float line=abs(u)-halfFace;
 float split=hash2(vec2(cell,floor(level))+.17+seed*77.);
 float tone=fract(seed*13.4121);
 vec3 timber=mix(vec3(.116,.058,.035),vec3(.214,.107,.052),tone);
 vec3 stone=mix(vec3(.452,.369,.272),vec3(.682,.587,.433),seed);
 float ochre=smoothstep(.22,.82,seed);
 vec3 lime=plaster*mix(vec3(1.05,.923,.861),vec3(.945,1.03,1.),ochre);
 vec3 col=lime*(.93+.07*smoothstep(.0,.55,fract(level)));
 float corner=pen(line+.136,.264,aa);
 float post=pen(abs(x)-.5*bay,.139,aa);
 float sill=pen((fract(level)-.5)*storey+.5*storey-.087,.17,aa);
 float sill2=pen((fract(level)-.5)*storey-.5*storey+.057,.115,aa);
 float plinth=smoothstep(4.14-aa,4.14+aa,p.z);
 float head=step(.43,seed);
 float braces=pen(abs(x)-.90-y*.39,.11,aa)*step(.73,seed);
 float frame=max(max(sill,sill2),max(post,max(corner,braces)));
 col=mix(col,mix(stone*.83,timber,head),frame*(.59+.41*head));
 float rw=.56+step(.45,tone)*.063;
 float arch=max(abs(x)-rw,abs(y)-.951+max(y,0.)*max(0.,x*x-.075)*.72);
 float visible=1.-smoothstep(1.02,1.65,abs(cell));
 float opening=visible*(1.-smoothstep(-aa,aa,arch));
 float edge=visible*(1.-smoothstep(.13-aa,.13+aa,arch));
 float reveal=visible*(1.-smoothstep(.26-aa,.26+aa,arch));
 vec3 trim=mix(vec3(.37,.271,.177),stone*1.14,step(.31,seed));
 col*=1.-.215*reveal;
 col=mix(col,trim,edge);
 vec3 glazed=mix(vec3(.012,.028,.039),vec3(.067,.117,.143),sat(.44+.31*y+.31*split));
 glazed+=vec3(.043,.052,.061)*sat(.21+n.x*.42+.32*n.y);
 float mull=max(pen(x,.075,aa),pen(y-.212,.086,aa));
 float lit=step(.819,split)*(.89+.244*tone);
 float litWindow=opening*(1.-mull)*lit;
 glow=twilight*litWindow*vec3(2.866,.912,.202);
 glazed+=vec3(.226,.125,.055)*litWindow;
 col=mix(col,mix(glazed,timber*1.7,mull),opening);
 float hedge=pen(y+1.103,.173,aa)*(1.-smoothstep(rw+.22-aa,rw+.22+aa,abs(x)));
 col=mix(col,stone*1.34,hedge);
 float shutters=pen(abs(x)-rw-.412,.474,aa)*(1.-smoothstep(.961-aa,.961+aa,abs(y)));
 vec3 shutter=mix(vec3(.072,.133,.104),vec3(.183,.071,.053),step(.62,tone));
 shutter*=.78+.55*pen(abs(y)-.68,.17,aa);
 col=mix(col,shutter,shutters*step(.46,split)*visible*(1.-head*.57));
 float block=max(pen(fract(p.z*1.89)*.529,.049,aa),pen(fract(u+.51*floor(p.z*1.89)),.046,aa));
 vec3 foot=stone*(.73-.22*block+.074*hash2(floor(vec2(u,p.z*1.89))));
 float door=1.-step(.31,abs(cell));
 float glazedBottom=1.-smoothstep(2.85-aa,2.85+aa,abs(p.z-2.03)*2.58);
 float smallPane=(1.-smoothstep(.62-aa,.62+aa,abs(x)))*glazedBottom;
 smallPane*=1.-max(pen(x,.091,aa),pen(p.z-2.22,.119,aa));
 float portal=max(abs(x)-.922,p.z-2.28-sqrt(max(0.,.85-x*x)));
 foot=mix(foot,stone*1.15,visible*(1.-smoothstep(.22-aa,.22+aa,portal)));
 vec3 ground=mix(mix(stone*.713,glazed*.67,smallPane),timber*(.41+.46*pen(fract(.73*x),.092,aa)),door);
 foot=mix(foot,ground,visible*(1.-smoothstep(-aa,aa,portal)));
 col=mix(foot,col,plinth);
 glow*=plinth;
 float top=smoothstep(plate-aa,plate+aa,p.z);
 vec3 gable=mix(lime,timber,max(pen(u,.214,aa),pen(abs(u)-2.34,.132,aa)));
 float vent=length(vec2(u,p.z-plate-1.13));
 gable=mix(gable,stone*1.23,1.-smoothstep(.58-aa,.58+aa,vent));
 gable=mix(gable,vec3(.034,.058,.063),1.-smoothstep(.416-aa,.416+aa,vent));
 col=mix(col,gable,top);glow*=1.-top;
 col*=.65+.35*smoothstep(.0,.92,abs(plate-p.z));
 float openSky=.65+.35*smoothstep(1.,plate*.91,p.z);
 return col*openSky;
}
void main(){
 vec3 n=normalize(vN);
 vec3 nLocal=normalize(cross(dFdx(local),dFdy(local)));
 if(dot(n,cameraPosition-wp)<0.)n=-n;
 vec2 ux=dFdx(st),uy=dFdy(st);
 float ao=.83+.17*bake;
 float rough=texture(wearTex,wp*.066).r;
 vec3 base=matValue(mtl,0).rgb;
 float albedo=matValue(mtl,2).x;
 if(albedo!=0.){
  vec3 pigment=sRGBtoScene(pigmentValue(albedo,st,ux,uy).rgb);
  base*=mix(vec3(1.),pigment,matValue(mtl,3).x);
 }
 bool onY=abs(nLocal.y)>.85&&abs(local.y)>4.306;
 bool wall=onY||(abs(nLocal.x)>.85&&abs(local.x)>4.809);
 vec3 glow=vec3(0.);
 if(wall&&local.z<=profile.y&&mtl!=62&&mtl!=int(profile.w)){
  // The outer ward was originally seen only in silhouette. Make its
  // occupied storeys continuous around the house, including the rear.
  vec3 lime=mix(vec3(.427,.271,.174),vec3(.649,.584,.438),fract(seed*8.33));
  lime=mix(lime,vec3(.406,.443,.414),.57*step(.71,fract(seed*3.87)));
  vec2 plasterUV=vec2(onY?local.x:local.y,local.z)*.254+seed;
  float wallMap=matValue(77,2).x;
  vec3 grain=pigmentValue(wallMap,plasterUV,dFdx(plasterUV),dFdy(plasterUV)).rgb;
  float stain=texture(wearTex,vec3(local.xy*.367,local.z*.083)).r;
  base=elevation(local,n,onY,lime,glow)*(.725+.269*rough+.19*stain);
  base*=vec3(.782)+.278*grain;
 }else if(mtl==int(profile.w)){
  float along=profile.z<0.?local.y:local.x;
  float pitch=length(vec2(dot(local,vec3(0.,0.,1.))-profile.y,profile.z<0.?local.x:local.y));
  vec2 rows=vec2(along*2.67,pitch*2.72);
  float aa=max(.034,max(fwidth(rows.x),fwidth(rows.y))*.63);
  float range=1.-smoothstep(.54,1.,aa);
  rows.x+=.5*mod(floor(rows.y),2.);
  float stepLine=pen(fract(rows.y)-.08,.153,aa);
  float cut=pen(fract(rows.x)-.057,.111,aa);
  float tile=hash2(floor(rows)+seed);
  base*=.943+.093*rough+range*(.172*(tile-.5)-.248*stepLine-.102*cut);
  base*=.82+.32*seed;
  float rim=pen(profile.y-local.z-.055,.225,max(.024,fwidth(local.z)*.65));
  base=mix(base,base*1.19+vec3(.053,.043,.032),rim*.76);
 }
 float sunlit=sunMask(wp,n);
 vec3 col=base*skyLamp(n,ao,sunlit)+glow;
 gl_FragColor=vec4(aerial(col),.99);
}
`;

const paving=`
// Broader cut-stone flags lead from the gates to the square. Secondary
// lanes follow the irregular space left between successive rows of houses.
float lane(float r,float aa){
 float inner=min(min(abs(r-83.7),abs(r-97.8)),min(abs(r-111.3),abs(r-126.7)));
 float middle=min(min(abs(r-143.),abs(r-160.)),min(abs(r-178.),abs(r-198.)));
 float outer=min(abs(r-222.),abs(mod(r-235.,30.)-15.));
 float d=min(min(inner,middle),outer);
 float w=mix(1.63,2.86,smoothstep(156.,274.,r));
 return 1.-smoothstep(w-aa,w+aa,d);
}
vec3 tileView(){
 vec2 p=wp.xy,a=abs(p),uv=fieldUV(p);
 vec4 contact=texture(roofMap,uv);
 float r=length(p);
 float aa=clamp(.57*max(length(dFdx(p)),length(dFdy(p))),.037,4.);
 float arm=min(p.y>0.?a.x:a.x+min(1000.,-p.y),a.y*1.55);
 float avenue=1.-smoothstep(9.-aa,9.+aa,arm);
 float curb=pen(arm-9.24,.33,aa)+pen(arm-10.71,.64,aa);
 float rim=pen(arm-11.41,.428,aa)+pen(arm-5.8,.29,aa);
 float foot=1.-smoothstep(14.86-aa,14.86+aa,arm);
 float streets=lane(r,aa);
 vec3 wear=vec3(texture(wearTex,wp*.052+vec3(.193)).r,texture(wearTex,wp*.017+vec3(.413)).r,texture(wearTex,wp*.214+vec3(.319)).r);
 vec3 dust=texture(wearTex,wp*.137+vec3(.418)).rgb;
 float inset=smoothstep(.11,.59,contact.r)*smoothstep(119.,179.,r)*(1.-streets)*(1.-foot);
 vec3 cobble=mix(vec3(.256,.227,.19),vec3(.404,.346,.274),wear.r);
 vec3 turf=mix(vec3(.112,.129,.052),vec3(.257,.233,.109),wear.g);
 cobble=mix(cobble,turf,.63*inset);
 cobble=mix(cobble,vec3(.46,.401,.329),.58*streets);
 vec3 road=mix(vec3(.319,.27,.212),vec3(.185,.178,.168),avenue);
 road*=1.-.43*curb+.43*rim;
 float longitudinal=a.x<a.y?p.y:p.x;
 road*=1.-.131*pen(mod(longitudinal,11.92)-.16,.31,aa);
 cobble=mix(cobble,road,foot);
 vec2 stone=p*vec2(1.15,1.86);
 if(a.x<a.y)stone=p.yx*vec2(1.15,1.86);
 stone.x+=.5*mod(floor(stone.y),2.);
 float joint=max(pen(fract(stone.x)-.073,.085,aa),pen(fract(stone.y)-.077,.114,aa));
 float face=hash2(floor(stone));
 cobble*=.891+wear.b*.14+dust.r*.136+(1.-smoothstep(.26,.71,aa))*(.16*(face-.5)-.260*joint);
 cobble=mix(cobble,turf*.82,contact.b*.96);
 float inside=1.-smoothstep(66.845-aa,66.845+aa,r);
 if(inside>0.){
  // Eight bands of the original paving meet along thirty-two radii.
  float ring=pen(r-11.94,.7,aa)+pen(r-25.61,.54,aa)+pen(r-46.33,.477,aa)+pen(r-57.21,.437,aa);
  float band=pen(r-10.778,3.08,aa)+pen(r-47.921,3.23,aa)+pen(r-58.312,2.8,aa);
  float ray=atan(p.y,p.x)/TAU*32.;
  float mid=abs(fract(ray)-.5);
  float star=(1.-smoothstep(21.77-aa,21.77+aa,r+mid*17.63))*smoothstep(10.7,12.14,r);
  float width=max(.09,aa);
  float tread=pen((mid-.5)*max(1.,r)*.19635,.092,width);
  float glint=pen(r-46.601,.22,width)+pen(r-12.221,.16,width);
  vec3 plate=mix(vec3(.174,.161,.152),vec3(.083,.081,.09),star*.93+ring*.67);
  plate=mix(plate,vec3(.161,.114,.086),band*.67);
  plate*=.57+.39*wear.g+.36*dust.r+.11*face-.27*tread;
  plate+=glint*vec3(.138,.126,.086);
  float wet=smoothstep(.48,.71,wear.r*.7+dust.r*.3);
  plate=mix(plate,vec3(.066,.081,.111),wet*.47);
  plate*=1.-smoothstep(20.,56.,r)*.314;
  cobble=mix(cobble,plate,inside);
 }
 float sunlit=sunMask(wp,vec3(0.,0.,1.));
 float wallGap=min(458.-length(vec2(p.x,max(0.,p.y+154.))),p.y+163.82);
 float ao=.431+.549*smoothstep(.017,.453,contact.r)-.136*contact.b;
 ao*=.71+.29*smoothstep(.21,8.3,wallGap);
 vec3 color=cobble*skyLamp(vec3(0.,0.,1.),ao,sunlit)*(.66+.34*ao);
 return aerial(color);
}
`;
export const streetFragment=surface+paving+`
void main(){gl_FragColor=vec4(tileView(),.99);}
`;
// Wet stone slowly gives way to a single continuous surface. At the end
// of the handover only one depth is written, even for the brass inlay.
export function pavingTransition(source){
 return '#define main drawWetStone\n'+source+'\n#undef main\n'+courtLight+paving+`
void main(){
 drawWetStone();
 float lift=smoothstep(96.,141.6,cameraPosition.z);
 if(lift>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,tileView(),lift);
}
`;
}

