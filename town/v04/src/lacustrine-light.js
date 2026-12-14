import {lakeGlass} from './lake-mirror.js';
import {wakeSurface} from './lacustrine-water.js';
// Appearance and motion share the walking clock. A gust passes through a
// stand first; local phase only modulates the fine flutter of the last nodes.
export const lakeVertex=`
${wakeSurface}
attribute vec4 root,habit,bank;
attribute vec3 tint,pattern;
attribute vec2 fade;
uniform float sceneTime;
uniform vec3 sun,solar;
varying vec3 pigment,mark,point;
varying vec4 surfaceInfo;
varying vec2 fadeRange;
void main(){
 float style=floor(bank.z/3.);
 float site=bank.z-3.*style;
 float age=habit.z,phase=bank.w*6.2831853,t=sceneTime;
 float a=root.w;
 float wind=dot(root.xy,vec2(.397,.174))-1.558*t;
 float gust=.60*sin(wind)+.29*sin(wind*1.77+phase)+.11*sin(3.27*wind+.73*phase);
 vec3 q=position*vec3(habit.x,habit.x,habit.y);
 vec3 n=normal/vec3(habit.x,habit.x,habit.y);
 if(style==5.){
  float r=length(pattern.xy);
  float stem=bank.w*8.9+pattern.y*4.87+pattern.x*3.6;
  q.y*=.852+.246*age;
  q.x*=1.+r*(.037*sin(stem*1.44)+.054*cos(pattern.y*7.+phase));
  q.z+=.003+.008*age+.009*r*sin(stem)+.014*r*r*cos(3.1*stem);
 }else if(style==6.){
  // Later flowers open flat above the water. Younger ones are cupped,
  // with the same petal bases and a visible stalk at each stage.
  float bud=smoothstep(.739,.993,bank.w);
  q.z+=length(q.xy)*bud*.74;
  q.xy*=1.-.57*bud;
 }else if(style==7.){
  // Reflect the branching pattern about the local trunk, before aligning
  // the long end to the water-facing normal of this section of bank.
  float side=age>.53?-1.:1.;
  q.y*=side;n.y*=side;
  q.y+=.22*(age-.5)*sin(4.7*q.x)+.079*sin(phase+2.6*q.x);
  q.z+=.041*sin(4.81*q.x+phase)-.015;
 }else if(style==10.){
  float side=age>.57?-1.:1.;
  q.y*=side;n.y*=side;
  float stretch=smoothstep(.09,.81,q.z);
  q.z+=stretch*(.088*sin(phase+4.08*q.x+3.1*q.y)+.127*q.y*(age-.5));
  q.y+=stretch*.161*sin(1.92*q.z+phase);
 }else if(style==9.){
  // A short dart followed by a hover. The two pairs of wings pivot at
  // the thorax; the body does not squash or stretch with the wingbeat.
  if(pattern.z>10.5)q.z+=abs(q.y)*(.10+.58*sin(113.*t+phase));
  float turn=t*(.64+.23*age)+phase;
  a+=.72*sin(turn)+.64*cos(turn*2.7);
 }
 float c=cos(a),s=sin(a);
 mat2 rot=mat2(c,s,-s,c);
 q.xy=rot*q.xy;n.xy=rot*n.xy;
 if(style<4.5){
  // The base is buried in the bed. Mature plants bend furthest; the
  // smaller leaves in a clump share directions without moving in lockstep.
  float flex=max(0.,q.z)/max(.22,habit.y);
  float gusting=gust+.111*sin(4.31*t+phase+dot(q.xy,vec2(2.14,1.77)));
  q.xy+=vec2(.091,.032)*flex*flex*gusting*habit.y;
  q.z-=.004*flex*gusting*gusting;
 }else if(style<6.5){
  float bob=dot(root.xy,vec2(2.77,.672))-2.07*t;
  q.z+=.0036*sin(bob)+.026*dot(q.xy,vec2(sin(bob),cos(bob+phase)));
  q.xy+=vec2(.016*cos(bob*.36),.012*sin(bob*.43));
  if(wakePatch.w>0.&&abs(root.z-wakePatch.z)<.01){
   vec4 wave=localWater(root.xy);
   q.xy+=wave.xy*.041;
   q.z+=clamp(.24*wave.a-.31*dot(wave.xy,q.xy),-.003,.012);
   n.xy+=.31*wave.xy*n.z;
  }
 }else if(style<7.5){
  q.z+=.65*dot(q.xy,bank.xy);
 }else if(style<8.5){
  q.xy+=.057*vec2(cos(phase+6.7*q.y),sin(phase+3.57*q.x));
  q.z+=max(dot(q.xy,bank.xy),habit.w-root.z)-.003+.008*sin(7.81*q.x+phase);
 }else if(style==9.){
  float turn=t*(.64+.23*age)+phase;
  float rest=smoothstep(-.71,.69,cos(.577*turn+age));
  q.xy+=vec2(.83*sin(turn)+.41*cos(turn*2.),.715*cos(turn*.94))*mix(.11,1.,rest);
  q.z+=.36+.18*age+.29*rest+.064*sin(3.89*turn);
 }else{
  float flex=smoothstep(.01,.937,q.z);
  q.z+=clamp(dot(bank.xy,q.xy),-.043,.091)*(1.-flex);
  q.xy+=vec2(.086,.031)*gust*flex;
  if(pattern.z==13.)q.z+=.018*pattern.y*sin(4.63*t+phase+9.732*q.x+6.47*q.y);
 }
 vec3 p=root.xyz+q;
 n*=inversesqrt(max(dot(n,n),.00001));
 vec3 v=eyePoint()-p;
 float d=length(v);v/=max(.02,d);
 vec3 rgb=tint*tint;
 float m=pattern.z;
 if(style<4.5&&m<3.5){
  vec3 mature=mix(vec3(.77,.918,.86),vec3(1.12,1.092,.946),age);
  if(site==1.)mature*=vec3(.83,.946,1.085);
  if(site==2.)mature*=vec3(.99,1.016,.938);
  rgb*=mature;
  if(m<1.5){
   rgb=mix(rgb,rgb*vec3(1.56,1.03,.84),smoothstep(.71,.99,age));
   rgb*=.49+.6*smoothstep(.0,habit.y*.827,q.z);
  }
 }else if(style==5.){
  rgb*=mix(vec3(.511,.824,1.13),vec3(1.087,1.016,.81),age);
  if(site==1.)rgb*=vec3(.77,.87,.963);
 }else if(style==6.&&m==4.){
  vec3 petal=site==1.?vec3(1.,.689,.19):site==2.?vec3(1.,.998,.89):vec3(1.,.769,.804);
  rgb=mix(rgb*vec3(.96,.418,.745),petal,smoothstep(.084,.764,age));
 }else if(style==4.&&m==4.&&site==2.&&age>.41){
  rgb=vec3(.973,.613,.128);
 }else if(style==9.&&m==10.&&age>.68)rgb=rgb.bgr*vec3(1.47,.38,.86);
 else if(style==10.){
  rgb*=.46+.534*smoothstep(.0,.855*habit.y,q.z);
  if(m==13.){
   rgb*=mix(vec3(.781,.91,1.063),vec3(1.059,1.071,.844),age);
   if(site==1.)rgb*=vec3(.817,.932,1.019);
   if(dot(n,v)<0.)rgb=mix(rgb,vec3(.258,.354,.21),.27);
  }
 }
 float soft=abs(dot(n,sun));
 float light=max(0.,dot(n,sun));
 float wax=0.;
 if(m==5.||m==4.||m==0.||m==11.)wax=pow(max(0.,dot(v,reflect(-sun,n))),39.);
 float sheen=pow(max(0.,dot(-v,sun)),4.);
 vec3 ambient=vec3(.469,.527,.609)*(.926+.324*abs(n.z));
 vec3 key=solar*(.063+.264*light+.421*soft);
 if(m==6.||m==7.)key=solar*(.041+.67*light);
 if(m==3.||m==4.||m==0.||m==13.)key+=solar*.371*sheen;
 rgb*=ambient+key;
 rgb+=vec3(.064,.056,.036)*wax;
 float high=p.z-max(root.z,habit.w);
 if(style<4.5||style==7.)rgb*=.49+.51*smoothstep(.013,.219,high);
 if(style==7.)rgb*=.735+.31*age;
 mark=pattern;
 point=p;
 surfaceInfo=vec4(age,phase,1.-smoothstep(6.,29.,d),site);
 fadeRange=fade;
 pigment=mix(rgb,vec3(.853,.898,.985),haze(p));
 gl_Position=projectWorld(p);
}
`;

export const lakeFragment=`
uniform highp sampler3D wearTex;
varying vec3 pigment,mark,point;
varying vec4 surfaceInfo;
varying vec2 fadeRange;
void main(){
 if(fadeRange.x>0.||fadeRange.y<1.){
  float dither=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(dither<fadeRange.x||dither>=fadeRange.y)discard;
 }
 vec3 c=pigment;
 float u=mark.x,v=mark.y,m=mark.z;
 float age=surfaceInfo.x,seed=surfaceInfo.y,close=surfaceInfo.z;
 if(close>.001){
  float fleck=texture(wearTex,point*vec3(1.827,1.719,1.241)+seed).r;
  float grit=texture(wearTex,point*vec3(6.11,7.32,4.89)).r;
  vec3 dye=c;
  if(m<1.5||m==13.){
   float ribs=cos(u*19.2+fleck*.61)*(1.-smoothstep(.063,.36,fwidth(u)));
   float mid=1.-smoothstep(.019,.139,abs(u));
   dye*=.845+.27*fleck+.114*ribs+.168*mid;
   dye+=vec3(.076,.072,.018)*smoothstep(.814,.986,v)*smoothstep(.33,.7,age);
  }else if(m<3.5){
   dye*=.481+.48*fleck+.58*grit;
   dye+=vec3(.142,.112,.067)*smoothstep(.633,.784,grit);
  }else if(m<4.5){
   float rim=smoothstep(.46,.971,abs(u));
   float strand=cos(u*27.+v*3.)*(1.-smoothstep(.041,.333,fwidth(u)));
   dye*=.76+.22*v+.072*strand+.154*rim+.092*fleck;
   dye+=vec3(.201,.122,.027)*(1.-smoothstep(.13,.43,v));
  }else if(m<5.5){
   // Veins branch away from the notch and disappear before they alias.
   float r=length(mark.xy),a=atan(v,u);
   float twig=abs(sin(7.*a+.42*sin(seed+3.*r)));
   float aa=fwidth(twig);
   float line=1.-smoothstep(.022,.101+min(.42,aa),twig);
   float lines=line*smoothstep(.055,.139,r)*(1.-smoothstep(.34,1.06,aa));
   float rim=smoothstep(.89,.983,r);
   float mottling=smoothstep(.524,.732,fleck+.26*(grit-.5));
   float sepia=clamp(.28*rim+.659*mottling+.076*age,0.,1.);
   dye*=.632+.484*fleck+.227*grit;
   dye+=vec3(.078,.094,.025)*lines;
   dye=mix(dye,vec3(.291,.16,.039)*(.63+.73*grit),sepia*age);
   dye+=vec3(.034,.041,.012)*rim;
  }else if(m<7.5){
   float bark=sin(54.*u+19.42*fleck+2.17*grit-.83*sin(21.*v));
   float cracks=smoothstep(.55,.91,bark)*smoothstep(.19,.62,grit);
   float moss=smoothstep(.554,.734,fleck+.17*(grit-.5));
   dye*=.582+.314*fleck+.536*grit-.448*cracks;
   if(m<6.5)dye=mix(dye,vec3(.138,.164,.065)*(.472+grit),.72*moss);
  }else if(m<9.5||m>11.5)dye*=.76+.51*grit;
  else if(m>10.5)dye*=.49+.49*smoothstep(.5,.89,abs(u))+.37*fleck;
  c=mix(c,dye,close);
 }
 gl_FragColor=vec4(c,.99);
}`;

// One translucent pass for small contacts, fry and seed down.
// It samples no framebuffer. A fly is never rendered in the
// water camera, which would make it visibly cast a second copy of itself.
export const smallVertex=`
attribute vec4 root,habit,bank;
attribute vec3 pattern;
uniform float sceneTime,littoralScale;
${lakeGlass}
uniform vec3 sun;
varying vec3 mark;
varying vec4 phase;
void main(){
 float k=pattern.z,t=sceneTime,age=habit.z,seed=bank.w*6.2831853;
 float width=habit.x,h=habit.y,L=habit.w;
 float sc=littoralScale>0.?littoralScale:1.;
 float shrub=step(29.5,bank.z);
 float s=sin(root.w),c=cos(root.w);
 float n=position.z;
 vec2 uv=position.xy;
 vec3 p=root.xyz;
 float range=length(eyePoint()-p);
 vec2 axis=-sun.xy/max(.18,sun.z);
 float alpha=1.;
 if(k<20.5){
  // Sun rays intersect the plane at the height of the stem. The root is
  // under water; only the exposed portion casts a surface shadow.
  float top=max(.04,root.z+h*.98-L);
  float v=uv.y*.5+.5;
  vec2 drift=axis*top*v;
  vec2 lateral=vec2(-axis.y,axis.x)*inversesqrt(max(.01,dot(axis,axis)));
  drift+=lateral*uv.x*width*mix(.494,.937,shrub);
  p.xy+=drift;
  p.z=max(L,root.z+dot(bank.xy,drift))+.003;
  alpha=(1.-smoothstep(12.*sc,29.*sc,range))*min(1.,top*2.);
 }else if(k<21.5){
  float flower=step(17.5,bank.z);
  p.xy+=uv*width*mix(.255,.164,flower)+axis*mix(.008,.024,flower);
  p.z=L+.002;
  alpha=(1.-smoothstep(13.*sc,35.*sc,range))*mix(.96,.63,flower);
 }else if(k<23.5){
  float spin=seed+n*12.711,turn=.68*t+spin;
  float d=fract(t*(.089+.048*age)+.174*n+age);
  vec3 drift=vec3(2.48*d-1.24+.087*sin(turn),.69*d+.42*sin(spin)+.105*cos(1.17*turn),.52+.55*abs(sin(spin*3.2))+.22*cos(turn*.71));
  float size=clamp(.00104*range,.0041,.0131)*(.84+.426*cos(spin));
  vec3 tangent=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  p+=drift+size*(uv.x*tangent+uv.y*up);
  alpha=(1.-smoothstep(7.*sc,16.*sc,range))*sin(d*3.141593)*(.38+.21*sin(2.14*t+spin));
 }else if(k<24.5){
  // Refracted silhouettes in a meandering school, just below the surface.
  float spin=seed+3.842*n,turn=.62*t+seed;
  vec2 cull=vec2(.72*sin(turn)+.48*sin(spin),.24*cos(turn*.73)+.33*cos(spin));
  float phi=.29*sin(turn*1.14+.48*n)+3.14159*smoothstep(-.23,.21,-cos(turn));
  float i=cos(phi),j=sin(phi);
  vec2 fish=mat2(i,j,-j,i)*(uv*vec2(.098,.034)*(.92+.29*cos(spin)));
  p.xy+=mat2(c,s,-s,c)*(cull+fish);
  p.z=L+.003;
  alpha=(1.-smoothstep(7.*sc,15.*sc,range))*(.55+.39*sin(.85*turn+spin));
 }else if(k<25.5){
  vec2 local=mat2(c,s,-s,c)*vec2(.89*uv.x+.331,.413*uv.y)*width;
  p.xy+=local;
  p.z=max(L,root.z+dot(bank.xy,local))+.004;
  alpha=1.-smoothstep(12.*sc,28.*sc,range);
 }else{
  // Outside the dock mirror, trace the reflected tip back to the plane.
  // Occlusion by the actual bank clips the image beneath the dry soil.
  vec3 look=eyePoint()-vec3(root.xy,L);
  float dock=lakeImage(root.xy);
  float top=max(0.,root.z+h*1.012-L);
  float distance=length(look.xy);
  alpha=(1.-dock)*(1.-smoothstep(10.*sc,21.*sc,range))*smoothstep(.11,.36,top)
        *smoothstep(.19,1.03,distance)*smoothstep(.01,.21,look.z);
  if(alpha>.002){
   float depth=top*(.5*uv.y+.5);
   float f=depth/max(.01,depth+look.z);
   vec2 lateral=vec2(-look.y,look.x)/max(.01,distance);
   p.xy+=look.xy*f+lateral*uv.x*width*mix(.48,1.01,shrub)*(1.-f);
   p.z=L+.002;
  }
 }
 mark=pattern;
 phase=vec4(seed+n*2.13,age+2.*shrub,t,alpha);
 gl_Position=projectWorld(p);
}`;
export const smallFragment=`
uniform vec3 solar;
uniform float twilight;
varying vec3 mark;
varying vec4 phase;
void main(){
 vec2 q=mark.xy;
 float k=mark.z,seed=phase.x,age=phase.y,t=phase.z,alpha=phase.w;
 float shrub=step(1.5,age);age-=2.*shrub;
 vec3 shade=vec3(.013,.026,.021);
 if(k<20.5){
  float v=q.y*.5+.5;
  float w=q.x+.041*sin(12.3*v+seed+t*2.07)*v;
  float bent=w-(.23+.34*age)*v*v;
  float edge=.076+.052*v;
  float a=1.-smoothstep(.007,edge,abs(w));
  float b=(1.-smoothstep(.015,edge,abs(bent+.22*v)))*(1.-smoothstep(.58,.89,v));
  float c=(1.-smoothstep(.012,edge,abs(w+.54*v-.22*v*v)))*(1.-smoothstep(.61,.96,v));
  float head=(1.-smoothstep(.033,.131,abs(w)))*smoothstep(.76,.8,v)*(1.-smoothstep(.92,.99,v));
  float canopy=(1.-smoothstep(.17,.79,abs(w)))*smoothstep(.11,.61,v)*(1.-smoothstep(.74,1.,v));
  alpha*=.275*max(max(a,b),max(c,head))*(1.-v*.53)+.166*max(0.,1.-abs(q.x))*exp(-4.27*v)+shrub*canopy*.24;
 }else if(k<21.5){
  alpha*=.547*(1.-smoothstep(.505,.823,length(q)));
 }else if(k<23.5){
  alpha*=1.-smoothstep(.164,.91,length(q));
  shade=mix(vec3(1.21,.963,.571),vec3(.074,.095,.115),twilight);
 }else if(k<24.5){
  float x=q.x,y=q.y+.256*sin(4.2*x+7.64*t+seed)*max(.0,-x);
  float body=length(vec2((x-.156)*1.574,y*1.96));
  float fin=max(abs(y)-(-.36-x)*1.27,abs(x+.661)-.294);
  alpha*=.61*max(1.-smoothstep(.79,1.,body),1.-smoothstep(-.028,.033,fin));
  shade+=vec3(.071,.081,.038)*smoothstep(.46,.94,body);
 }else if(k<25.5){
  alpha*=.514*(1.-smoothstep(.16,.77,length(q*vec2(.854,1.39))));
 }else{
  float v=q.y*.5+.5;
  float choppy=sin(43.*v+seed-2.29*t+2.*sin(8.*v+seed))+.46*sin(77.*v+.9*t+seed*.41);
  float u=q.x+.107*v*choppy+.055*v*sin(seed+t+.84*v);
  float crown=sin(3.14159*pow(v,1.35));
  float shape=1.-smoothstep(.36,.931,abs(u)/(.151+.92*crown));
  float lines=abs(sin(u*16.63+3.3*sin(4.*v+seed)*v));
  float stem=1.-smoothstep(.11,.28+fwidth(u),abs(u-.171*v*age));
  float leaf=shape*mix(.26+.57*smoothstep(.14,.86,lines),.86,shrub);
  alpha*=.406*max(stem,leaf)*(1.-smoothstep(.78,.99,v))*(.78+.20*choppy);
  shade=mix(vec3(.024,.044,.022),vec3(.113,.132,.047),smoothstep(.34,.98,v));
 }
 gl_FragColor=vec4(shade,alpha);
}`;
