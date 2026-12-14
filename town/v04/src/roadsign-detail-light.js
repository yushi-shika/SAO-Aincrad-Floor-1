// Surface and light of the road posts. Each active board has its own frame.
// roadPost (foot and board count) and waypostAxis give its frame. The sun's
// own uniforms drive every term here, so the posts keep the hour of the sky.
export const waypostVertex=`
uniform vec4 roadPost;
uniform vec2 waypostAxis;
attribute vec4 dye,trait;
varying vec3 c,p,n,site;
varying vec4 mark;
varying vec2 label;
void main(){
 p=position;c=dye.rgb*dye.rgb;n=normal;label=uv;
 vec2 d=position.xy-roadPost.xy;
 site=vec3(dot(d,vec2(waypostAxis.x,-waypostAxis.y)),dot(d,waypostAxis.yx),position.z-roadPost.z);
 mark=vec4(dye.a*255.,trait.xyz);
 gl_Position=projectWorld(position);
}
`;
// The orchard and roadside trees already keep a ground shadow around the walker.
import {shadeWindow} from './groves-shadow.js';
const canopy=`
uniform sampler2D groveShadeMap;
uniform vec2 groveCentre;
uniform vec3 groveDrift;
${shadeWindow}
float canopyLight(vec3 w){
 vec2 g=w.xy-sun.xy/max(.15,sun.z)*max(0.,w.z-roadPost.z);
 vec2 q=(g-groveCentre)/128.;
 float edge=max(abs(q.x),abs(q.y));
 if(edge>=.5)return 1.;
 vec2 sf=texture2D(groveShadeMap,q+.5+groveDrift.xy).rg;
 return 1.-groveWindow(g).x*mix(.193*sf.y,sf.x,groveDrift.z);
}
`;
export const waypostFragment=woods=>`
uniform sampler2D guideFaces;
uniform highp sampler3D wearTex;
uniform vec3 sun,solar;
uniform vec4 roadPost;
uniform vec2 waypostAxis;
uniform vec3 waypostTexel;
varying vec3 c,p,n,site;
varying vec4 mark;
varying vec2 label;
${woods?canopy:'float canopyLight(vec3 w){return 1.;}'}
float grit(vec3 q){return texture(wearTex,q).r;}
// Length of the sunward ray inside a timber. Zero when it misses.
float chord(vec3 o,vec3 inv,vec3 lo,vec3 hi){
 vec3 a=(lo-o)*inv,b=(hi-o)*inv;
 vec3 t0=min(a,b),t1=max(a,b);
 return min(min(t1.x,t1.y),t1.z)-max(max(t0.x,t0.y),max(t0.z,0.));
}
// The casters sit just inside the real joinery so no surface shades itself.
float sunReach(vec3 o,vec3 d){
 d+=step(abs(d),vec3(1e-4))*2e-4;
 vec3 inv=1./d;
 float s=chord(o,inv,vec3(-.07,-.074,.4),vec3(.07,.074,3.06));
 s=max(s,chord(o,inv,vec3(-.146,-.146,3.079),vec3(.146,.146,3.093)));
 for(int j=0;j<3;j++){
  if(float(j)+.5<roadPost.w){
   float h=2.626-.461*float(j);
   s=max(s,chord(o,inv,vec3(-1.074,-.11,h-.188),vec3(1.074,.11,h+.188)));
   s=max(s,chord(o,inv,vec3(-1.09,-.124,h+.191),vec3(1.09,.124,h+.213)));
   s=max(s,chord(o,inv,vec3(-1.076,-.1205,h-.2145),vec3(1.076,.1205,h-.1915)));
  }
 }
 return 1.-smoothstep(0.,.024,s);
}
void main(){
 int kind=int(mark.x+.5);
 vec3 N=normalize(n),albedo=c,gleam=vec3(0.);
 float ao=mark.y,stain=mark.z,seed=mark.w,shine=0.,power=24.;
 float range=distance(cameraPosition,p);
 float paper=1.-smoothstep(94.,133.,range);
 vec3 bare=kind==2?vec3(.196,.128,.071):c;
 if((kind==2||kind==7)&&paper<=0.){
  albedo=bare;
 }else if(kind==2||kind==7){
  vec4 ink=texture2D(guideFaces,label);
  float e=waypostTexel.x;
  float dx=texture2D(guideFaces,label+vec2(e,0.)).a-texture2D(guideFaces,label-vec2(e,0.)).a;
  float dy=texture2D(guideFaces,label+vec2(0.,e)).a-texture2D(guideFaces,label-vec2(0.,e)).a;
  vec3 side=normalize(cross(vec3(0.,0.,1.),N)+vec3(1e-5,0.,0.));
  if(kind==2){
   // Up to 7.5 mm of cut. The cream paint keeps its full value in the groove.
   albedo=ink.rgb*ink.rgb*1.15;
   vec3 flat_=N;
   N=normalize(N+.0075*(side*dx/(2.*waypostTexel.y)-vec3(0.,0.,1.)*dy/(2.*waypostTexel.z)));
   float fibre=grit(vec3(site.y*3.,site.z*41.,site.x*1.7)+seed);
   // The upper wall of a cut is hidden from the sky and the lower wall catches it.
   float lip=clamp(.5+2.2*(N.z-flat_.z),0.,1.);
   albedo*=(.9+.2*fibre)*(1.-.16*ink.a)*(.72+.56*lip);
  }else{
   albedo=c*ink.rgb*ink.rgb*2.05;
   N=normalize(N+.0011*(side*dx-vec3(0.,0.,1.)*dy)/(2.*waypostTexel.y*.2732));
   albedo*=1.-.3*ink.a;
   shine=.62*(1.-.7*ink.a);power=42.;gleam=c*2.4;
  }
  albedo=mix(bare,albedo,paper);
 }else if(kind<=1||kind==3){
  // across.xy lies in the cut section, along follows the fibres.
  vec3 q=kind==0?site:vec3(site.y,site.z,site.x);
  if(kind==3){
   float local=mod(q.y-2.626+.2305,.461)-.2305;
   vec2 pith=vec2(q.x+.14*(seed-.5),local+.05+.34*(seed-.5));
   float r=length(pith),turn=atan(pith.y,pith.x);
   float swell=grit(vec3(pith*1.7,seed));
   float rings=smoothstep(.2,.8,.5+.5*sin(r*410.+swell*9.));
   float pore=grit(vec3(q.xy*31.,seed*3.));
   float split=smoothstep(.66,.7,grit(vec3(turn*.58+seed,r*.7,.37)))*smoothstep(.015,.06,r);
   albedo*=(.43+.13*rings)*(.7+.6*pore)*(1.-.7*split);
   albedo=mix(albedo,vec3(dot(albedo,vec3(.33)))*vec3(1.12,1.06,.98),.5);
  }else{
   float fibre=grit(vec3(q.xy*11.3+seed*5.,q.z*.31));
   float figure=grit(vec3(q.xy*2.6+seed*3.,q.z*.07+seed));
   float late=.5+.5*sin(figure*47.+dot(q.xy,vec2(71.,53.)));
   float check=smoothstep(.705,.74,grit(vec3(q.xy*4.9+seed*9.,q.z*.052)))*smoothstep(.38,.56,fibre);
   albedo=mix(albedo,vec3(dot(albedo,vec3(.3,.5,.2)))*vec3(1.28,1.04,.8),.3)*.86;
   albedo*=(.66+.46*fibre)*(.8+.4*late)*(.74+.52*figure)*(1.-.8*check);
   // Sun and rain silver the upper faces and the high end of the post.
   float exposed=clamp(.3+.3*N.z+1.5*(figure-.5)+.1*(site.z-1.6),0.,.74);
   albedo=mix(albedo,vec3(dot(albedo,vec3(.34,.5,.16)))*vec3(1.42,1.42,1.4)+.01,exposed);
   float damp=1.-smoothstep(.34,1.1,site.z+.3*(figure-.5));
   albedo*=1.-.46*damp*(.5+figure);
   float north=clamp(.5+.6*n.y,0.,1.);
   float green=damp*north*smoothstep(.47,.63,grit(vec3(q.xy*6.1,q.z*1.9+seed)));
   albedo=mix(albedo,vec3(.071,.094,.036),.6*green);
   float run=smoothstep(.36,.66,grit(vec3(q.xy*27.,q.z*.63+seed)));
   albedo=mix(albedo,albedo*vec3(.7,.39,.2),stain*(.35+.65*run));
  }
 }else if(kind==4||kind==5){
  float beat=grit(site*vec3(23.,23.,23.)+seed*4.);
  float pit=grit(site*71.+seed);
  if(kind==4){
   // Forged iron: scale black, with rust blooming in the sheltered joints.
   float rust=smoothstep(.54,.7,grit(site*2.7+seed*2.)+.34*(1.-ao)+.08*N.z+.16*(beat-.5));
   albedo=mix(c*(.6+.8*beat),vec3(.118,.046,.02)*(.62+.76*pit),.66*rust);
   shine=.5*(1.-rust)*(.4+beat);power=16.;gleam=vec3(.5,.52,.57);
  }else{
   float tarnish=clamp((1.-ao)*1.5+.5*(beat-.5),0.,1.)*smoothstep(.4,.62,pit);
   albedo=mix(c*(.7+.6*beat),vec3(.082,.165,.126),.62*tarnish);
   shine=.75*(1.-tarnish);power=38.;gleam=c*2.2;
  }
 }else{
  // Tooled limestone with lichen on its upper ledges and a damp foot.
  float body=grit(p*vec3(5.,5.,.48));
  float pock=grit(site*17.+.3);
  float tool=.5+.5*sin((site.z*.94+(abs(N.x)>abs(N.y)?p.y:p.x)*.34)*610.+6.*pock);
  float bed=grit(site*vec3(1.3,1.3,7.1)+.4);
  albedo*=.8*(.56+.8*body)*(.86+.18*tool*smoothstep(.3,.5,pock))*(.82+.36*bed);
  float damp=1.-smoothstep(.0,.22,site.z+.14*(pock-.5));
  albedo*=1.-.42*damp;
  float north=clamp(.5+.5*n.y,0.,1.);
  float moss=max(damp*(.35+.65*north),.7*smoothstep(.4,1.,N.z)*north)*smoothstep(.44,.58,grit(site*5.3+.7));
  albedo=mix(albedo,vec3(.07,.1,.032),.74*moss);
  float lichen=smoothstep(.6,.64,grit(site*9.1+.11))*smoothstep(.4,.56,grit(site*2.9+.6))*(.5+.5*N.z)*(1.-damp);
  albedo=mix(albedo,vec3(.39,.37,.2),.7*lichen);
  // Rain carries rust from the shoe down the weathering of the cap.
  float weep=smoothstep(.3,.4,site.z)*(1.-smoothstep(.02,.09,max(abs(site.x),abs(site.y))-.115))*smoothstep(.4,.62,grit(site*13.+.2));
  albedo=mix(albedo,albedo*vec3(.74,.45,.26),.55*weep);
 }
 vec3 ray=vec3(dot(sun.xy,vec2(waypostAxis.x,-waypostAxis.y)),dot(sun.xy,waypostAxis.yx),sun.z);
 float leaf=canopyLight(p);
 float direct=sunReach(site,ray)*leaf;
 vec3 sky=vec3(.58,.635,.704)*(.93+.31*N.z)*mix(.56,1.,ao)*mix(.78,1.,leaf);
 float facing=max(0.,dot(N,sun));
 vec3 energy=sky+solar*facing*.79*direct;
 vec3 colour=albedo*energy;
 if(shine>0.){
  vec3 view=normalize(cameraPosition-p);
  float glint=pow(max(0.,dot(N,normalize(view+sun))),power)*step(0.,dot(n,sun));
  colour+=gleam*solar*glint*shine*direct*.5;
 }
 // Match the rest of the yards and dissolve into the horizon.
 float mist=1.-exp(-max(0.,range-135.)*.000294);
 if(range>305.){
  float sampleId=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(sampleId<smoothstep(305.,478.,range))discard;
 }
 gl_FragColor=vec4(mix(colour,vec3(.853,.898,.985),mist),1.);
}
`;
