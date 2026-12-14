import * as T from '../../../work/node_modules/three/build/three.module.js';
import {common} from './deform.js';
import {stoneShadow,occlusion} from './spire-light.js';
import {spireXY} from './spire-clearance.js';
import {weather,clouds} from './spire-cloud.js';
import {lower,arcade,lantern,belfry,heights,highCloister,highStair,highGallery,continuation} from './spire-terraces.js';

const faceVertex=`
attribute vec4 tint;
varying vec3 ray,localPoint;
varying vec4 enamel;
void main(){
 vec3 p=position+modelMatrix[3].xyz;
 localPoint=position;ray=p-eyePoint();enamel=tint;
 gl_Position=projectWorld(p);
}
`;
const stoneFragment=common+`
uniform highp sampler3D wearTex;
varying vec3 ray,localPoint;
varying vec4 enamel;
float tooth(float x,float w){
 float dx=max(.00001,fwidth(x));
 return (1.-smoothstep(w-dx,w+dx,abs(fract(x+.5)-.5)))*(1.-smoothstep(.32,.76,dx));
}
float fleck(vec3 p){return texture(wearTex,p).r;}
`+weather+occlusion+`
// A finite luminous opening casts onto the jamb, stone sill and first
// moulding. The angular bay and occupied leaf match the actual light mesh.
float reveal(vec3 p,vec3 n,float bays,float radius,float halfWidth,float offset,float base,float top){
 float a=atan(p.x,-p.y),i=floor(a*bays/TAU+.5),id=mod(mod(i,bays),3.);
 if(id>1.5)return 0.;
 float phi=i*TAU/bays;
 vec2 f=vec2(sin(phi),-cos(phi)),t=vec2(-f.y,f.x);
 float x=dot(p.xy,t),r=dot(p.xy,f);
 float centre=(1.-2.*id)*.52*halfWidth+sign(x)*offset;
 vec3 d=vec3(f*(radius-r)+t*(clamp(x,centre-.37*halfWidth,centre+.37*halfWidth)-x),clamp(p.z,base,top)-p.z);
 float distance2=dot(d,d);
 float face=sat(dot(n,d)*inversesqrt(max(.00001,distance2)));
 return (.252+.86*face)/(1.+.107*distance2);
}
vec3 drift(vec3 p,vec3 dir,float d,vec3 shade){
 float upper=smoothstep(114.,552.,p.z);
 vec3 sky=skyRadiance(dir,.17);
 vec3 aerial=mix(vec3(.853,.898,.985),vec3(.173,.258,.394),twilight*upper);
 float clear=exp(-max(0.,d-137.)*mix(.000291,.000107,upper));
 vec3 veil=mix(aerial,min(sky,vec3(1.88)),.36*upper*smoothstep(.07,.21,dir.z));
 vec3 view=mix(veil,shade,clear);
 float climb=ray.z;
 if(climb>775.){
  vec3 drift=p-vec3(sceneTime*1.79,sceneTime*.46,0.);
  float h=climb+195.*(fieldMist(drift/vec3(612.,833.,468.))-.5)+65.*(fieldMist(drift/196.)-.5);
  view=mix(view,sky,smoothstep(887.,1785.,h)*smoothstep(.107,.158,dir.z));
  if(h>1785.&&dir.z>.158)discard;
 }
 if(p.z>629.&&mirrorHeight<0.){
  vec4 air=skyStratum(p-ray,p,dir,d);
  view=mix(view,air.rgb,air.a);
 }
 return view;
}
void main(){
 float d=length(ray);
 vec3 dir=ray/d,p=localPoint;
 vec3 dx=dFdx(ray),dy=dFdy(ray);
 vec3 N=normalize(cross(dx,dy));
 if(mirrorHeight>=0.)N=-N;
 float kind=floor(enamel.w*255.+.5);
 vec3 base=sq(kind==5.?vec3(.176,.314,.373):enamel.rgb);
 float up=.5+.5*N.z;
 vec3 hemi=mix(vec3(.279,.254,.206),vec3(.482,.538,.623),up);
 vec3 L=sun;
 vec3 orig=N;
 vec3 halfV=normalize(L-dir);
 float facing=sat(-dot(N,dir));

 float patina=fleck(p*.036),rain=fleck(p*vec3(.051,.051,.009));
 float visibility=smoothstep(-.67,.12,dot(normalize(p.xy+vec2(.0001)),normalize(L.xy+vec2(.0001))));
 visibility=penumbra(p,N,visibility);
 vec3 skyR=reflect(dir,N);
 float shine=.0;
 float lamps=smoothstep(.091,.784,twilight);
 vec3 added=vec3(0.);
 if(kind==0.){
  vec3 delta=abs(N);
  float s=dot(p.xy,vec2(-N.y,N.x));
  float y=p.z;
  if(delta.z>.65){s=p.x;y=p.y;}
  // Same calibrated limestone as the road buildings. Project per face, using
  // texture gradients in world metres so even the tall buttresses keep
  // a human masonry scale. Coarse levels retain only the courses.
  float close=1.-smoothstep(212.,617.,d);
  if(close>.001){
   vec3 t=delta.z>.94?vec3(1.,0.,0.):normalize(vec3(-N.y,N.x,0.));
   vec3 b=normalize(cross(N,t));
   vec2 chart=vec2(dot(p,t),dot(p,b))*.188;
   vec2 tx=vec2(dot(dx,t),dot(dx,b))*.188,ty=vec2(dot(dy,t),dot(dy,b))*.188;
   vec2 layer=matValue(6,2).xy;
   vec3 c=sRGBtoScene(pigmentValue(layer.x,chart,tx,ty).rgb)/vec3(.274,.249,.20);
   vec2 tilt=normalValue(layer.y,chart,tx,ty).rg*2.-1.;
   N=normalize(N+(t*tilt.x+b*tilt.y)*close*.71);
   base*=mix(vec3(1.),clamp(c,.237,1.86),close*.674);
   shine=.034*pow(sat(dot(N,halfV)),13.);
  }
  float course=y/1.09;
  float tile=s/2.572+fract(floor(course)*.5);
  float seam=max(tooth(course,.038),tooth(tile,.021));
  float cell=fract(13.271*floor(tile)+.743*floor(course));
  float age=fleck(p*.336);
  float ledge=.742+.291*patina+.211*age+.088*rain;
  base*=ledge*(1.-.335*seam)*(1.+.16*(cell-.5)*(1.-smoothstep(365.,811.,d)));
  base*=mix(vec3(.763,.774,.732),vec3(1.09,1.05,1.01),smoothstep(.14,.69,rain+.12*(age-.5)));

 }else if(kind<2.5){
  if(kind<1.5){
   base*=.704+.371*patina+.271*rain;
   shine=(.19+.81*patina)*pow(sat(dot(N,halfV)),42.);
   added=base*(.08+.24*pow(1.-facing,3.));
  }else{
   vec2 h=normalize(p.xy+vec2(.0001));
   float strip=atan(h.y,h.x)*max(17.,length(p.xy))*.628;
   float green=.71+.516*patina+.276*rain;
   base*=green*(.939+.57*tooth(strip,.061));
   base=mix(base,vec3(.055,.063,.033),.41*smoothstep(.55,.82,patina));
   shine=.26*pow(sat(dot(N,halfV)),24.);
  }
 }else{
  float s=dot(p.xy,vec2(-N.y,N.x));
  float v=p.z*.433;
  float u=s*.636;
  float cell=fract(floor(v+u)*.105+floor(v-u)*.331);
  float lead=max(tooth(v+u,.033),tooth(v-u,.033));
  float side=pow(1.-facing,3.);
  vec3 env=mix(vec3(.036,.042,.049),min(vec3(2.8),skyRadiance(skyR,2.19)),smoothstep(-.128,.159,skyR.z));
  base*=mix(.57,1.,cell);
  added=env*(.082+.331*side);
  if(kind>3.5&&kind<4.5){
   added+=vec3(1.,.381,.083)*(.17+3.87*lamps)*(.78+.442*cell);
  }else if(kind>4.5){
   float distant=smoothstep(436.,1220.,d);
   float piece=fract(dot(floor(vec2(v+u,v-u)),vec2(.176,.489)));
   piece=mix(piece,.5,distant);
   if(kind>5.5){
    float strength=.49+.881*patina;
    float watchlight=smoothstep(.03+.091*rain,.662,twilight);
    added+=vec3(2.66,.831,.149)*watchlight*strength*(.669+.55*piece);
   }else{
    vec2 pane=vec2(2.*enamel.r-1.,enamel.g);
    float variety=enamel.b;
    float centre=.319+.341*variety;
    vec2 off=vec2(.76*pane.x,1.37*(pane.y-centre));
    float glow=exp2(-1.791*dot(off,off));
    float border=max(abs(pane.x),abs(2.*pane.y-1.));
    float amber=1.-smoothstep(.619,.94,border+.16*(piece-.5));
    float light=.499+.573*glow;
    // Small cobalt pieces surround the warm centre of the leaded glass.
    vec3 colour=mix(vec3(.279,.388,.373),mix(vec3(2.364,.613,.066),vec3(3.74,1.542,.341),piece),amber);
    colour=mix(colour,vec3(2.13,.698,.128),distant*.744);
    float occupied=smoothstep(.106+.269*variety,.721+.185*variety,twilight);
    added+=colour*light*occupied*(.83+.364*patina);
   }
  }
  added*=1.-.63*lead;
  shine=.52*pow(sat(dot(N,halfV)),118.);
 }
 // Recesses receive less of the diffuse sky, including the side
 // facing away from the sun where there is no directional shadow.
 float radius=length(p.xy),occlusion=1.;
 if(p.z<212.){
  float roof=(1.-smoothstep(.0,17.,abs(p.z-174.)))*.26+
   (1.-smoothstep(.0,8.,abs(p.z-110.)))*.41+
   (1.-smoothstep(.0,5.,abs(p.z-187.)))*.31+
   (1.-smoothstep(.0,5.,abs(p.z-204.)))*.46;
  occlusion-=roof*(1.-smoothstep(131.,145.,radius));
  occlusion-=.106*(1.-smoothstep(129.,140.,radius));
 }else if(p.z<342.){
  float inner=1.-smoothstep(86.,122.,radius);
  occlusion-=.49*inner+.22*(1.-smoothstep(.0,11.,abs(p.z-324.)));
 }else if(p.z<712.){
  float line=p.z<510.?80.:49.;
  occlusion-=.22*(1.-smoothstep(line-4.,line+8.,radius));
 }else{
  occlusion-=.26*(1.-smoothstep(24.,39.,radius));
 }
 float lit=max(0.,dot(N,L));
 occlusion*=.946+.071*orig.z+.044*patina;
 vec3 fill=base*hemi*(1.-.278*twilight)*occlusion;
 added*=mix(occlusion,1.,kind>3.5?.73:.2);
 vec3 direct=(base+shine)*solar*visibility*(.011+.92*lit);
 if(kind<=2.5&&twilight>.0){
  float vault=exp2(-abs(p.z-198.)*.257-abs(radius-130.)*.183);
  float touch=.0;
  if(p.z>102.&&p.z<172.)touch=reveal(p,orig,24.,129.27,11.2,0.,112.42,154.);
  else if(p.z>216.&&p.z<318.)touch=reveal(p,orig,16.,83.98,10.95,0.,225.,298.);
  else if(p.z>349.&&p.z<489.)touch=reveal(p,orig,8.,81.5,10.305,13.02,359.7,467.);
  float ambientLamp=smoothstep(.162,.841,twilight);
  added+=vec3(.912,.303,.054)*touch*ambientLamp;
  float moon=pow(sat(1.-facing),2.)*(.086+.293*max(orig.z,0.));
  added+=twilight*(vec3(.109,.138,.207)*(moon+.153*occlusion)+
    vec3(.404,.146,.043)*vault);
 }
 vec3 outColour=fill+direct+added;
 gl_FragColor=vec4(drift(p,dir,d,outColour),1.);
}
`;
export function createSpire({group,U,air,shader}){
 const [x,y]=spireXY,offset=new T.Vector3(x,y,0);
 const weatherLayer=clouds({group,U,air,shader},offset);
 const surface=shader(U,air+faceVertex,stoneFragment);
 const levels=[lower,arcade,lantern,belfry,heights,highCloister,highStair,highGallery,continuation].map(build=>{
  const geometry=build(),box=geometry.boundingBox.clone().translate(offset);
  const mesh=new T.Mesh(geometry,surface);
  mesh.name='North tower · '+build.name;
  mesh.position.copy(offset);
  mesh.frustumCulled=false;
  mesh.renderOrder=9;
  mesh.visible=false;
  group.add(mesh);
  return {box,mesh};
 });
 const shadows=stoneShadow(U,levels,offset);
 function show(fr,q,h,eye){
  weatherLayer.show(fr,h,eye);
  const range=Math.hypot(eye.x-x,eye.y-y),mirror=h>=0.;
  const reflect=mirror&&(h>3.||eye.y>2935)&&range<315.;
  for(const {box,mesh} of levels){
   mesh.visible=(!mirror||reflect)&&box.min.z<eye.z+1960&&fr.intersectsBox(box);
   if(!mesh.visible)continue;
   const d=box.distanceToPoint(eye);
   const z=reflect?0:(q===0?d<207&&box.max.z<214?2:d<382?1:0:d<285?3:d<654?2:d<1450?1:0);
   const g=mesh.geometry;
   g.setDrawRange(0,g.userData.steps[z]);
  }
 }
 function dispose(){
  for(const {mesh} of levels){group.remove(mesh);mesh.geometry.dispose()}
  weatherLayer.dispose();shadows.dispose();surface.dispose();
 }
 return {show,dispose,light:shadows.light};
}

