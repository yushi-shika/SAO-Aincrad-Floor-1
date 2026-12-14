// Only insects use this pass. Wing coordinates live in the folded surface,
// so the spots, ragged edge and veins travel with the structure at any LOD.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {canopyShadow} from './groves.js';
const vertex=`
attribute vec3 mantle,strike;
attribute float joint;
attribute vec4 origin,forward,sideAxis,wing,rudder;
uniform vec3 sun,solar;
uniform float twilight;
centroid varying vec3 pigment,lighting;
centroid varying vec4 coat;
varying vec2 finish;
varying vec2 femur;
vec2 hinge(vec2 p,float angle){
 float c=cos(angle),s=sin(angle);
 return vec2(p.x*c-p.y*s,p.x*s+p.y*c);
}
void main(){
 vec3 p=position,n=normal;
 float side=sign(p.x),kind=rudder.w;
 bool membrane=joint==10.,butterfly=joint==4.||joint==6.;
 if(butterfly){
  if(kind>2.5)p=strike;
  // Leading and trailing pairs have a common line of contact. In the
  // recovery the tip lags the shoulder, then cups in at full extension.
  float span=abs(p.x),radius=max(0.,span-.034);
  float stroke=mix(wing.y,wing.x,smoothstep(-.235,.189,p.y));
  float arc=wing.z*radius*(.82-.4*p.y);
  float twist=wing.w*radius;
  float a=side*(stroke+arc);
  p.yz=hinge(p.yz,twist);
  n.yz=hinge(n.yz,twist);
  p.xz=vec2(side*.034,0.)+hinge(vec2(side*radius,p.z),a);
  n.xz=hinge(n.xz,a+side*arc);
 }else if(membrane){
  p.xz=vec2(side*.081,.143)+hinge(p.xz-vec2(side*.081,.143),side*wing.x);
  n.xz=hinge(n.xz,side*wing.x);
 }else if(joint==8.){
  // Feet and the feeding tube withdraw under the thorax on departure.
  p=mix(p,strike,rudder.x);
 }else if(joint==9.){
  p.x+=side*rudder.y*smoothstep(.205,.59,p.y);
 }else if(joint==11.||joint==12.){
  if(joint==12.){
   vec2 knee=vec2(-.571,.347);
   p.yz=knee+hinge(p.yz-knee,-2.37*wing.y);
   n.yz=hinge(n.yz,-2.37*wing.y);
  }
  vec2 hip=vec2(-.072,.018);
  p.yz=hip+hinge(p.yz-hip,wing.x);
  n.yz=hinge(n.yz,wing.x);
 }
 mat3 basis=mat3(sideAxis.xyz,forward.xyz,cross(sideAxis.xyz,forward.xyz));
 vec3 at=origin.xyz+origin.w*(basis*p);
 vec3 view=normalize(eyePoint()-at);
 n=normalize(basis*n);
 float facing=dot(view,n);
 if((membrane||butterfly)&&facing<0.)n=-n;
 float exposure=dot(n,sun);
 float rim=1.-min(1.,abs(facing));
 float transmission=butterfly?.52:membrane?.79:.043;
 float outside=smoothstep(72.,125.,length(origin.xy));
 float dapple=mix(.75,.39+.61*groveShadow(origin.xyz),outside);
 vec3 sky=vec3(.432,.541,.68)*(.947+.346*n.z);
 vec3 direct=solar*(.072+.941*max(0.,exposure)+transmission*max(-exposure,0.));
 lighting=(sky+direct)*dapple+vec3(.199,.14,.059)*max(0.,-n.z);
 float sheen=pow(max(0.,dot(n,normalize(view+sun))),15.);
 finish=vec2(forward.w,(.064*rim*rim+.179*sheen*dapple)*(1.-twilight));
 femur=vec2(-position.y*.894+position.z*.44,joint==11.?1.:0.);
 pigment=mantle;
 coat=vec4(butterfly?1.+mantle.z:membrane?3.:0.,kind,facing,rim);
 gl_Position=projectWorld(at);
}
`;
const fragment=`
centroid varying vec3 pigment,lighting;
centroid varying vec4 coat;
varying vec2 finish;
varying vec2 femur;
float mark(float r,float soft,float d){
 return 1.-smoothstep(r-soft,r+soft,d);
}
vec3 scales(vec2 p,float kind,bool fore,bool underside,float rim){
 float u=p.x,v=p.y;
 float pixel=min(.36,max(.003,.52*fwidth(v)+.05*fwidth(u)));
 float detail=1.-smoothstep(.026,.165,pixel);
 float sharp=1.-smoothstep(.008,.047,pixel);
 float band=sin(6.2831853*u);
 float cell=fract(u)-.5;
 float boundary=.873+.046*band*band-.007*cos(30.*u);
 float edge=smoothstep(boundary-pixel,boundary+pixel,v);
 float loops=mark(.026,pixel,abs(v-.67-.036*band));
 float root=1.-smoothstep(.06,.53,v);
 float ray=abs(cell+.031*band*(1.-v));
 float spar=mark(.041+.128*root,pixel*1.72,min(fract(u),1.-fract(u)));
 float net=mark(.014,pixel,abs(v-.491+.057*sin(2.31*u)));
 float median=mark(.092,pixel,abs(u-5.87+.641*v));
 float fork=mark(.022,pixel,abs(ray-.596*(v-.56)))*smoothstep(.6,.71,v);
 float veins=max(max(.24*net,.71*spar)*smoothstep(.2,.49,v)+.51*median*root,.37*fork);
 float open=smoothstep(.35,1.39,u)*(1.-smoothstep(10.4,11.64,u));
 vec3 dark=vec3(.022,.016,.027),ivory=vec3(.998,.941,.79);
 vec3 amber=vec3(1.,.349,.018),russet=vec3(.288,.055,.014);
 vec3 blue=vec3(.036,.344,.991),gold=vec3(1.,.69,.111);
 vec3 dye;
 float stud=length(vec2(cell*.253,v-.657-.061*sin(1.79*floor(u))));
 float pupil=length(vec2(cell*.204,v-.851+.012*cos(2.51*floor(u))));
 float fleck=detail*open;
 if(kind<.5){
  // Burnished copper, a smoky hindwing and one broken submarginal band.
  dye=mix(russet,amber,smoothstep(.02,.48,v));
  if(!fore)dye=mix(vec3(.151,.052,.022),amber,smoothstep(.621,.757,v));
  if(underside)dye=mix(dye,vec3(.847,.494,.21),.36+.37*float(!fore));
  dye=mix(dye,dark,edge*.96);
  float dots=mark(.039+.009*sin(floor(u)*1.77),pixel,stud);
  dye=mix(dye,dark,dots*fleck*(fore?1.:.44));
  dye=mix(dye,fore?ivory:vec3(.176,.714,.803),mark(.024,pixel,pupil)*fleck);
  dye*=1.-.58*veins*detail;
 }else if(kind<1.5){
  // A blue upper surface changing towards violet on an oblique sightline.
  // On folding, each pale ocellus surrounds a black pin on the warm lining.
  dye=mix(vec3(.149,.073,.582),blue,smoothstep(.07,.74,v));
  dye=mix(dye,vec3(.184,.743,1.),.44*rim+.21*band*band);
  if(underside){
   dye=mix(vec3(.258,.444,.524),vec3(.693,.581,.458),smoothstep(.09,.81,v));
   dye=mix(dye,ivory,mark(.063,pixel,stud)*fleck);
   dye=mix(dye,dark,mark(.032,pixel,stud)*fleck);
   dye=mix(dye,amber,mark(.046,pixel,pupil)*fleck);
   dye=mix(dye,dark,mark(.023,pixel,pupil+.034*cell)*fleck);
  }else{
   dye=mix(dye,dark,smoothstep(.826-pixel,.945+pixel,v));
   dye=mix(dye,ivory,mark(.023,pixel,pupil)*fleck*.88);
  }
  dye*=1.-.42*veins*detail;
 }else if(kind<2.5){
  // Orange-tipped whites reverse to a green marbled surface below.
  float tip=fore?smoothstep(.52,.66,v)*(1.-smoothstep(6.,8.75,u)):0.;
  dye=mix(vec3(.883,.772,.456),ivory,smoothstep(.069,.607,v));
  dye=mix(dye,amber,tip);
  dye=mix(dye,dark,.89*edge*(.39+.61*tip));
  if(underside&&!fore){
   float mottling=sin(4.31*u+7.*v)+.65*cos(29.*v-5.17*u)+.31*cos(u*29.-v*13.);
   dye=mix(dye,vec3(.21,.263,.043),.59*detail*smoothstep(.012,.65,mottling));
  }
  float coin=length(vec2((u-5.36)*.108,v-.52));
  if(fore)dye=mix(dye,dark,detail*mark(.047,pixel,coin));
  dye=mix(dye,ivory,mark(.028,pixel,pupil)*fleck);
  dye*=1.-.303*detail*veins;
 }else{
  // Swallowtail. Separately drawn lunules and a vermilion tornal eyespot.
  dye=mix(gold,ivory,smoothstep(.09,.766,v)*.719);
  float bandOuter=smoothstep(.632-pixel,.722+pixel,v);
  float bars=fore?1.-smoothstep(1.53,4.76,u):0.;
  float mask=max(bandOuter,max(bars*mark(.062,pixel,abs(fract(v*3.8)*.43-.2)),root*.81));
  dye=mix(dye,dark,mask);
  float window=length(vec2(cell*.19,v-.771+.131*cell*cell+.013*cos(2.1*floor(u))));
  dye=mix(dye,fore?gold:vec3(.041,.424,.963),mark(fore?.029:.053,pixel,window)*fleck);
  float moon=length(vec2(cell*.142,v-.899+.23*cell*cell));
  dye=mix(dye,ivory,mark(.041,pixel,moon)*fleck);
  if(!fore){
   float eye=length(vec2((u-9.68)*.123,v-.757));
   dye=mix(dye,dark,mark(.106,pixel,eye)*detail);
   dye=mix(dye,vec3(1.,.062,.014),mark(.068,pixel,eye)*detail);
   dye=mix(dye,ivory,mark(.019,pixel,eye)*detail);
  }
  if(underside)dye=mix(dye,vec3(.994,.823,.523),.184);
  dye*=1.-detail*min(.901,1.31*veins);
 }
 float fringe=smoothstep(.955-pixel,.981+pixel,v)*detail;
 float edgeLight=kind<1.5?.847:kind<2.5?.537:.192;
 float ribs=.014*sin(26.*u+4.12*v)+.033*cos(47.*u-v*8.37)+.026*sin(92.*v+u*2.);
 dye=mix(dye,ivory,fringe*edgeLight);
 return dye*(1.-.17*root+.055*loops*sharp+ribs*sharp);
}
void main(){
 vec3 base=pigment;
 float coverage=finish.x;
 if(coat.x>.5&&coat.x<2.5){
  base=scales(pigment.xy,coat.y,coat.x>1.5,coat.z<0.,coat.w);
 }else if(coat.x>2.5){
  vec2 q=pigment.xy;
  float edge=min(q.y,1.-q.y),w=max(.009,.74*fwidth(q.y));
  float spar=mark(.039,w,edge);
  float vein=mark(.018,w,abs(q.y-.244-.351*q.x*q.x));
  float fork=mark(.019,w,abs(q.y-.851+.74*(q.x-.174)))*smoothstep(.16,.388,q.x);
  float net=max(spar,max(vein,fork))*(1.-smoothstep(.073,.287,w));
  base=mix(vec3(.724,.866,.913),vec3(.216,.124,.047),net);
  coverage*=min(1.,.271+.31*coat.w+.469*net);
 }
 if(femur.y>.5){
  float scale=abs(fract(femur.x*13.8)-.5);
  float stripe=mark(.117,max(.046,7.*fwidth(femur.x)),scale);
  base*=1.-.32*stripe*(1.-smoothstep(.004,.038,fwidth(femur.x)));
 }
 vec3 sheen=vec3(.927,.792,.573)*finish.y;
 gl_FragColor=vec4(base*lighting+sheen*sqrt(max(base.r,base.b)),coverage);
}
`;
export function insectMaterial({air,shader,U}){
 const m=shader(U,air+canopyShadow+vertex,fragment);
 // Keep full geometry throughout the transition. Cover fewer photons, not
 // less of the insect. Alpha in the HDR target marks non-reusable history.
 Object.assign(m,{name:'Scales, glass wings and meadow chitin',transparent:true,depthWrite:true,
  forceSinglePass:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.ZeroFactor});
 return m;
}
