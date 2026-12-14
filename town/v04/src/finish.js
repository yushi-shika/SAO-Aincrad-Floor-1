import {common} from './deform.js';
import {puddles} from './puddles.js';
import {cloudBank} from './cloud-bank.js';
export const flat=`
varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}
`;
export const activeRect=`
uniform vec2 extent;
varying vec2 coord;
void main(){coord=uv*extent;gl_Position=vec4(position.xy,1.,1.);}
`;
// While just one member of a symmetric pair has arrived, display
// the partial sum at its true centroid. The stored history stays put.
export const present=`
uniform vec2 sumOffset,extent;
varying vec2 coord;
void main(){coord=uv*extent+sumOffset;gl_Position=vec4(position.xy,1.,1.);}
`;
export const sky=common+`
varying vec2 coord;
uniform mat4 ray;
uniform sampler2D landscape;
uniform highp sampler3D wearTex;
uniform float restMask;
${cloudBank}
// Starlight is evaluated on the sphere, with a pixel footprint for the
// faintest stars. Unlike a screen-space pattern, constellations remain
// locked to the sky during a camera rotation and between stereo samples.
vec3 starHash(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.xxy+p.yzz)*p.zyx);
}
vec3 stars(vec3 dir,float scale,float width){
 vec3 g=dir*scale;
 vec3 seed=starHash(floor(g));
 vec3 center=.24+.52*seed;
 vec3 q=(fract(g)-center)/scale;
 float w=max(.000496,.451*width);
 float strength=exp2(-dot(q,q)/(w*w))*min(1.,.000001822/(w*w));
 float hot=smoothstep(.757,.998,seed.x);
 return mix(vec3(.593,.761,1.),vec3(1.,.806,.577),seed.z)*hot*strength;
}
vec3 firmament(vec3 R,vec3 a){
 vec3 arc=dayArc.xyz;
 float cell=max(.00029,length(fwidth(R))*.63);
 float h=R.z,dayH=dayArc.z;
 float dusk=dayArc.w,night=skyTime.y;
 float cloudLine=smoothstep(-.013,.019,h);
 // Gradually draw the disc in front of the thinner clouds at the horizon.
 float sd=length(R-arc);
 if(dayH>-.092&&h>-.16){
  float edge=smoothstep(.0142-cell,.0142+cell,sd);
  float wash=smoothstep(-.061,.048,dayH);
  float falloff=1./(1.+sd*sd*52.);
  float strength=wash*(1.-skyTime.z);
  vec3 flame=mix(vec3(1.,.86,.644),vec3(1.,.392,.113),dusk);
  // The glow sinks into the bank. A level cut-off drew a line under the sun.
  a+=flame*strength*(.37*falloff+(.078+.7*dusk)*exp2(-19.*sd))*smoothstep(-.16,-.02,h);
  a+=vec3(1.,.732,.372)*cloudLine*(1.-edge)*(20.+20.*wash)*(1.-.894*skyTime.z);
 }
 if(night>.001&&h>0.){
  float skyOpenness=1.-smoothstep(.29,.73,a.b);
  float dark=night*smoothstep(.016,.396,h);
  vec3 starField=stars(R,58.,cell)*9.3+stars(R,129.,cell)*3.2;
  a+=starField*dark*(.216+.784*skyOpenness);
  float m=length(R+arc);
  float phi=smoothstep(.019-cell,.019+cell,m);
  float reveal=smoothstep(.044,.209,-dayH);
  float ring=1./(1.+m*m*279.);
  vec3 moon=vec3(.695,.817,1.);
  a+=moon*(.878*ring*ring+.286*ring)*reveal;
  if(phi<1.){
   float mare=textureLod(wearTex,vec3((R+arc)*87.69+.19),.441).r;
   float n=sqrt(max(0.,1.-m*m/(.019*.019)));
   a=mix(a,moon*(6.24+mare*3.)*(.486+.732*n),reveal*(1.-phi));
  }
 }
 return a;
}
void main(){
 vec3 R=normalize((ray*vec4(coord*2.-1.,1.,1.)).xyz);
 // The angle between neighbouring rays sets the footprint on the deck.
 float cone=length(fwidth(R));
 if(mirrorHeight>=0.)R.z=-R.z;
 // Keep the film's upper sky and solar disc. The cloud probe covers all
 // bearings from the nadir through the same 4–9 degree blend as the study.
 vec3 a=skyRadiance(R,.17);
 float live=1.;
 if(R.z<.156435){
  float bank;
  a=cloudSea(R,a,cone,bank);
  if(restMask>.5&&bank>.002)live=0.;
 }
 gl_FragColor=vec4(firmament(R,a),live);
}
`;
export const post=`
varying vec2 coord;
#ifndef LIGHT_FIELD
uniform sampler2D radiance;
uniform float reuseLight;
#endif
uniform highp sampler3D displayCurve;
uniform sampler2D pic,depthPic;
uniform vec2 px,scale,lensOffset,extent;
uniform highp float twilight;
uniform highp vec4 dayArc,skyTime;
uniform float phase,tier,exposure,contact,bloom,load,wetView;
const float nearClip=.126,farClip=22672.;
float metres(float d){return nearClip/(1.-d*(1.-nearClip/farClip));}
vec3 pointAt(vec2 uv){
 // Keep the full position on the depth sample's ray. Half-texel
 // vertical derivatives visibly terrace a flat floor at wide aspects.
 ivec2 cell=clamp(ivec2(uv/px),ivec2(0),ivec2(extent/px+.5)-1);
 float z=metres(texelFetch(depthPic,cell,0).x);
 vec2 ray=(vec2(cell)+.5)*px/extent;
 return vec3((ray*2.-1.+lensOffset)*scale,-1.)*z;
}
// Depth derivatives are selected from the side of the same surface. The
// opposite side of a door frame or a head must not darken the foreground.
vec3 slope(vec3 p,vec2 uv,vec2 d){
 vec3 a=pointAt(uv+d)-p,b=p-pointAt(uv-d);
 return abs(a.z)<abs(b.z)?a:b;
}
float horizon(vec3 p,float tiny,vec2 at){
 float radius=clamp(.155-p.z*.027,.15,.76);
 vec3 u=slope(p,at,vec2(px.x,0.)),v=slope(p,at,vec2(0.,px.y));
 vec3 g=cross(u,v);g*=inversesqrt(max(dot(g,g),1.e-20));
 vec2 halo=.5*extent*radius/(-p.z*scale);
 float off=dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715));
 float phi=6.2831853*fract(52.982*fract(off)+phase*.7548777);
 vec2 dir=vec2(cos(phi),sin(phi));
 float shade=0.;
 float fine=0.;
 float rClose=.019+.0018*(-p.z);
 vec2 hClose=.5*extent*rClose/(-p.z*scale);
 const mat2 stepTurn=mat2(-.7373689,.6754903,-.6754903,-.7373689);
 float threshold=.0037-.00036*p.z;
 float samples=load>1.5?4.:load>.5?6.:12.;
 for(int i=0;i<12;i++){
  if(float(i)>=samples)break;
  float t=(.54+float(i))/samples;
  vec2 uv=at+dir*max(1.37*px,(.036+.964*t*t)*halo);
  vec3 r=pointAt(uv)-p;float d2=dot(r,r);
  float falloff=max(.0,1.-d2/(radius*radius));
  shade+=max(.0,(dot(g,r)-threshold)*inversesqrt(max(d2,1.e-7))-.065)*falloff;
  if(tiny>.003&&tier>1.5&&load<1.5){
   vec2 q=at+dir*max(1.145*px,(.091+.909*t*t)*hClose);
   vec3 delta=pointAt(q)-p;
   float len2=dot(delta,delta);
   float bias=.00019-.000105*p.z;
   float fade=max(.0,1.-len2/(rClose*rClose));
   fine+=max(.0,(dot(g,delta)-bias)*inversesqrt(max(len2,1.e-9))-.036)*fade;
  }
  dir=stepTurn*dir;
 }
 return exp(-min(.87,shade*(2.184/samples))-tiny*min(1.44,fine*(4.968/samples)));
}
vec3 glow(vec2 uv){
 vec3 v=vec3(0.);
 if(load>.5){
  // Three broad radii cover the same range during a pan.
  for(int i=0;i<3;i++){
   float level=2.+2.*float(i);
   vec2 halfTexel=px*exp2(level)*.5;
   vec3 r=textureLod(pic,clamp(uv,halfTexel,extent-halfTexel),level).rgb;
   v+=max(r-1.64,vec3(0.))*.04488;
  }
  return min(vec3(1.3),v);
 }
 // Integrate diffuse halation over six angular scales in radiance.
 for(int k=0;k<6;k++){
  float level=float(k)+1.;
  vec2 step0=px*exp2(level)*.937;
  vec2 d=vec2(.785,.619)*step0;
  vec2 e=vec2(-.619,.785)*step0;
  vec3 a=max(textureLod(pic,uv+d,level).rgb-1.64,vec3(0.));
  vec3 b=max(textureLod(pic,uv-d,level).rgb-1.64,vec3(0.));
  vec3 c=max(textureLod(pic,uv+e,level).rgb-1.64,vec3(0.));
  vec3 f=max(textureLod(pic,uv-e,level).rgb-1.64,vec3(0.));
  v+=(a+b+c+f)*.00561;
 }
 return min(vec3(1.3),v);
}
vec3 agx(vec3 color){
 vec3 entry=clamp(log2(1.+96.*max(vec3(0.),color))/12.,0.,1.);
 float n=float(textureSize(displayCurve,0).x);
 return texture(displayCurve,(entry*(n-1.)+.5)/n).rgb;
}
#ifdef LIGHT_FIELD
// Broad halation and contact shadows are low-frequency. While moving,
// evaluate their full kernels on a second grid. Depth and colour, the
// canopy edges and temporal history all remain on the original grid.
void main(){
 // Align each block to the pixel grid in the full-size target. The
 // partially used last block must never sample a previous, wider view.
 vec2 at=min((floor(gl_FragCoord.xy)*2.+1.5)*px,extent-.5*px);
 vec3 p=pointAt(at);
 float ao=-p.z<68.?horizon(p,0.,at):1.;
 gl_FragColor=vec4(sqrt(glow(min(gl_FragCoord.xy*2.*px,extent-.5*px))/1.3),ao);
}
#else
${puddles}
void main(){
 vec4 raw=wetView>.5?texelFetch(pic,ivec2(gl_FragCoord.xy),0):textureLod(pic,coord,0.);
 vec3 color=raw.rgb;
 float d=texture2D(depthPic,coord).x;
 if(wetView>.5&&raw.a<-.48&&raw.a>=-4.){
  color=dampGlass(raw,d,coord);
  raw.a=raw.a< -1.75?0.:.99;
 }
 // Accumulate the radiance within a subpixel canopy edge before
 // display conversion. Opaque architectural surfaces carry alpha
 // .99, while alpha-to-coverage stores the leaf's sample fraction.
 if(tier>.5&&d>.967&&raw.a>.691&&abs(raw.a-.99)>.0017){
  float wall=1.-smoothstep(.0017,.0074,abs(raw.a-.99));
  float match=smoothstep(.967,.986,d)*(1.-wall);
  vec2 h=px*.5;
  vec4 canopy=.25*(textureLod(pic,coord+h,.0)+textureLod(pic,coord-h,.0)
   +textureLod(pic,coord+vec2(h.x,-h.y),.0)+textureLod(pic,coord+vec2(-h.x,h.y),.0));
  float adjacent=1.-smoothstep(.95,.984,canopy.a);
  float confidence=mix(1.,adjacent,smoothstep(.9992,.99997,d));
  float light=dot(raw.rgb,vec3(.26,.67,.07));
  float avg=dot(canopy.rgb,vec3(.26,.67,.07));
  float span=abs(light-avg)/(.107+light+avg);
  float edge=smoothstep(.031,.35,span);
  color=mix(color,canopy.rgb,.469*match*confidence*edge);
 }
 if(reuseLight>.5){
  vec2 size=vec2(textureSize(radiance,0));
  vec2 block=min(.5*gl_FragCoord.xy,ceil(.5*extent/px-.001)-.5);
  vec4 light=texture2D(radiance,block/size);
  float ao=light.w;
  color*=mix(1.,ao,contact*(1.-smoothstep(36.,67.,metres(d))));
  color+=bloom*1.3*light.rgb*light.rgb;
 }else{
 if(tier>.5&&metres(d)<68.&&contact>0.){
  vec3 p=vec3((coord/extent*2.-1.+lensOffset)*scale,-1.)*metres(d);
  float petal=smoothstep(.808,.828,raw.a)*(1.-smoothstep(.837,.857,raw.a));
  float blade=smoothstep(.851,.87,raw.a)*(1.-smoothstep(.875,.889,raw.a));
  float plant=(petal+.527*blade)*(1.-smoothstep(1.7,4.41,-p.z));
  color*=mix(1.,horizon(p,plant,coord),contact*(1.-smoothstep(36.,67.,-p.z)));
 }
 if(tier>.5&&bloom>0.)color+=bloom*glow(coord);
 }
 float reliable=max(0.,raw.a);
 if(raw.a>.001&&raw.a<.225&&metres(d)<5.5&&tier>.5){
  // A dew lens picks up the nearby flower colour, preserving its
  // reflected glint. Choose a cone just larger than the bead itself.
  float pxWidth=.5*.00141/(metres(d)*scale.y*px.y);
  vec3 pigment=textureLod(pic,coord,clamp(log2(max(1.,pxWidth*3.5)),1.,5.)).rgb;
  color+=pigment*mix(.727,.158,smoothstep(.079,.177,raw.a));
  reliable=.69;
 }
 // Baked diffuse transport is the base for a soft nocturnal fill. Keep
 // the luminance and colour of lamps while the eye adapts to the dark.
 if(twilight>0.||dayArc.w>0.){
  vec3 linear=max(color,vec3(.0));
  float candle=smoothstep(.49,1.76,linear.r-.69*linear.b)*smoothstep(.44,1.42,linear.r);
  float star=smoothstep(1.68,4.37,max(linear.g,linear.b));
  vec3 violet=vec3(1.014,.844,.842);
  color*=mix(vec3(1.),violet,dayArc.w*(1.-candle)*.85);
  vec3 nightColor=color*vec3(.132,.212,.399);
  nightColor=mix(nightColor,color,.793*candle+.16*star);
  color=mix(color,nightColor,twilight);
 }
 gl_FragColor=vec4(agx(color*exposure),reliable);
}
#endif
`;
export const output=`
uniform sampler2D img;
varying vec2 coord;
uniform vec2 px,extent;
uniform float enhance;
void main(){
 vec2 uv=extent.x<.9999?min(coord,extent-1.55*px):coord;
 vec3 c=texture2D(img,uv).rgb;
 if(enhance>0.){
  vec3 a=texture2D(img,uv+vec2(px.x,0.)).rgb,b=texture2D(img,uv-vec2(px.x,0.)).rgb;
  vec3 d=texture2D(img,uv+vec2(0.,px.y)).rgb,e=texture2D(img,uv-vec2(0.,px.y)).rgb;
  vec3 l=min(min(a,b),min(d,e)),h=max(max(a,b),max(d,e));
  float band=dot(h-l,vec3(.22,.696,.084));
  float midtone=1.-smoothstep(.186,.573,band);
  vec3 unsharp=c-.25*(a+b+d+e);
  c=clamp(c+enhance*(.26+.74*midtone)*unsharp,min(l,c)-.008,max(h,c)+.008);
 }
 gl_FragColor=vec4(c,1.);
}
`;
