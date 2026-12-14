// Where still things meet the lake: a boat at its ring, a tower footing, a
// mooring peg and stands of rushes. Their waterlines are measured from the
// built meshes (worldgen/shore-contact/survey.mjs) and compiled in as
// constants. No sampler, uniform, attribute or draw call is added.
//
// The same module owns the lapping at the bank. Its phases use fixed world
// directions, never a direction interpolated across a survey triangle.
import {SHORE_CONTACT_SITES} from './shore-contact-sites.js';
import {applyBridgeMoorContact} from './bridge-moor.js';

const {min,max,abs,hypot,cos,sin,atan2,floor,sqrt,exp,PI}=Math;
const f=v=>{const s=(+v).toFixed(4).replace(/0+$/,'');return s.endsWith('.')?s+'0':s.replace(/^(-?)0\./,'$1.')};
const vec=(...v)=>`vec${v.length}(${v.map(f).join(',')})`;

// Six trains on three axes. cos^4 weights of three axes 60 degrees apart
// always sum to 9/8, so the bank direction only blends amplitudes.
export const SHORE_LAP=Object.freeze({
 axes:[.31,.31+PI/3,.31+2*PI/3],
 k:[4.25,5.35,4.72],              // rad/m, incoming
 kBack:[4.9,4.4,5.6],             // rad/m, reflected
 omega:[1.95,2.19,2.05],          // rad/s, about 2.07 as the reeds and pads
 omegaBack:[1.84,1.74,1.97],
 slope:.054
});

export const shoreLap=`
// Lapping on the shallow shelf. The slope turns with the bank; the phase
// is a function of world position alone, so it cannot show the mesh.
vec3 shoreLapMotion(vec2 pxy,float t,float depth,vec2 bankVec,vec2 chop,float front,float d,float width){
 if(depth<=.0005||depth>1.95||d>44.)return vec3(0.);
 float bankLen=length(bankVec);
 vec2 shoreDir=bankLen>.004?bankVec/bankLen:vec2(.938,.347);
 float shelf=smoothstep(.005,.075,depth)*(1.-smoothstep(.45,1.78,depth));
 float margin=1.-smoothstep(.0,.52,depth);
 float breath=.56+.44*sin(1.29*t+5.2*front+4.1*chop.y);
 float bend=2.4*chop.x+5.3*front;
 vec2 lap=vec2(0.);
 float slosh=0.;
 for(int i=0;i<3;i++){
  float a=${f(SHORE_LAP.axes[0])}+1.0471976*float(i);
  vec2 axis=vec2(cos(a),sin(a));
  float along=dot(axis,shoreDir);
  float w=along*along;
  w*=w*.8888889;
  if(w<.003)continue;
  // Towards the bank, and the weaker wave it sends back.
  float side=along<0.?-1.:1.;
  float x=side*dot(pxy,axis);
  float fi=float(i);
  float kIn=${vec(...SHORE_LAP.k)}[i],kOut=${vec(...SHORE_LAP.kBack)}[i];
  float wIn=${vec(...SHORE_LAP.omega)}[i],wOut=${vec(...SHORE_LAP.omegaBack)}[i];
  float surge=kIn*x+bend*(1.+.31*fi)-wIn*t+2.1*fi;
  float ebb=kOut*x-.65*bend+wOut*t+1.47+3.3*fi;
  slosh+=w*(.56*sin(surge)+.44*sin(ebb));
  lap+=axis*(side*w*(.56*cos(surge)+.44*cos(ebb)));
 }
 slosh*=breath;
 float lapAA=(1.-smoothstep(14.,42.,d))*(1.-smoothstep(.042,.185,width));
 vec2 lapSlope=mat2(.938,-.347,.347,.938)*lap*(breath*${f(SHORE_LAP.slope)}*(shelf*.72+margin*.56)*lapAA);
 float shelfAA=(1.-smoothstep(6.,24.,d))*(1.-smoothstep(.010,.048,width));
 if(shelfAA>.001&&shelf>.001){
  // Irregular capillaries over the shelf: two drifting noise fields, not a
  // product of sines. Only their orientation follows the bank.
  vec2 shoreV=mat2(.938,-.347,.347,.938)*shoreDir;
  vec2 tangV=vec2(-shoreV.y,shoreV.x);
  vec2 skin=pxy+.07*chop;
  float a=textureLod(wearTex,vec3(mat2(.829,.559,-.559,.829)*skin*vec2(2.36,1.21)-vec2(.31,-.04)*t,.41-.13*t),.35).r-.5;
  float b=textureLod(wearTex,vec3(mat2(-.616,.788,-.788,-.616)*skin*vec2(2.05,1.38)-vec2(.27,.06)*t,.83+.12*t),.35).r-.5;
  lapSlope+=(shoreV*(.165*(a-.8*b))+tangV*(.118*(a+.8*b)))*shelf*shelfAA*(.72+.28*slosh);
 }
 return vec3(lapSlope,slosh);
}
`;

// ---------------------------------------------------------------------------
// Static contact
// ---------------------------------------------------------------------------
export const SHORE_CONTACT_RESOLVED=applyBridgeMoorContact(SHORE_CONTACT_SITES);
const shapes=SHORE_CONTACT_RESOLVED.flatMap(s=>s.shapes);
const reachOf=s=>s.kind===1||(s.kind===0&&s.dense>.9)?min(60,max(5.5,8*s.H)):min(60,max(3,6*s.H));
const pack=(type,rows)=>`${type}[SHORE_SHAPES](${rows.join(',\n ')})`;
const data=shapes.length?`
#define SHORE_SITES ${SHORE_CONTACT_RESOLVED.length}
#define SHORE_SHAPES ${shapes.length}
// centre and radius of interest, water level
const vec4 shoreSiteAt[SHORE_SITES]=vec4[SHORE_SITES](${SHORE_CONTACT_RESOLVED.map(s=>vec(s.x,s.y,s.r,s.level)).join(',')});
const ivec2 shoreSpan[SHORE_SITES]=ivec2[SHORE_SITES](${(()=>{let n=0;return SHORE_CONTACT_RESOLVED.map(s=>{const t=`ivec2(${n},${s.shapes.length})`;n+=s.shapes.length;return t}).join(',')})()});
// origin, unit long axis
const vec4 shoreA[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(s.x,s.y,s.ux,s.uy)))};
// aft and fore half length, half beam (apothem of a polygon), widening per metre of height
const vec4 shoreB[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(s.a0,s.a1,s.b,s.flare)))};
// hull: aft and fore exponent, lengthening per metre. polygon: sides, turn
const vec4 shoreC[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>s.kind===2?vec(s.n,s.turn,0,0):vec(s.p0,s.p1,s.grow0,s.grow1)))};
// height amidships, extra height at the ends, draught, kind
const vec4 shoreD[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(s.kind===1?s.H0:s.H,s.kind===1?s.H1:0,s.draft,s.kind)))};
// colour near the water, height where it changes
const vec4 shoreE[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(...s.low,s.split)))};
// colour of the middle band, solidity
const vec4 shoreF[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(...s.high,s.dense)))};
// colour of the top band, height where it starts
const vec4 shoreH[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(...(s.crown??s.high),s.split2??s.H)))};
// colour below the water, reach of the reflection
const vec4 shoreG[SHORE_SHAPES]=${pack('vec4',shapes.map(s=>vec(...s.under,reachOf(s))))};
`:'';

export const shoreContact=shapes.length?`
${data}
struct ShoreTouch{vec2 slope;float calm;float live;float line;float ao;vec3 tone;};
vec2 shoreLocal(int i,vec2 v){vec4 A=shoreA[i];return vec2(dot(v,A.zw),dot(v,vec2(-A.w,A.z)));}
vec2 shoreWorld(int i,vec2 v){vec4 A=shoreA[i];return vec2(A.z*v.x-A.w*v.y,A.w*v.x+A.z*v.y);}
// Distance (metres, positive outside) from q, in the shape's own axes, to
// its section h metres above the water. A hull flares and lengthens to the
// gunwale, and narrows to the keel below.
float shoreSection(int i,vec2 q,float h){
 vec4 B=shoreB[i],C=shoreC[i],D=shoreD[i];
 // A footing tapers or spreads only through its first 1.2 m.
 float foot=B.z+B.w*clamp(h,0.,1.2);
 if(D.w<.5)return length(q)-foot;
 if(D.w>1.5){
  float w=6.2831853/C.x;
  float a=atan(q.y,q.x)-C.y;
  a-=w*floor(a/w);
  return length(q)*cos(a-.5*w)-foot;
 }
 float fore=step(0.,q.x);
 float sunk=min(0.,h)/max(.05,D.z);
 float up=max(0.,h);
 float a=max(.05,(mix(B.x,B.y,fore)+mix(C.z,C.w,fore)*up)*(1.+.8*sunk));
 float b=max(.02,(B.z+B.w*up)*(1.+.67*sunk));
 float p=mix(C.x,C.y,fore);
 float u=min(1.6,abs(q.x)/a);
 float edge=abs(q.y)-b*(1.-pow(u,p));
 float k=b*p*pow(u,p-1.)/a;
 return max(edge*inversesqrt(1.+k*k),abs(q.x)-a);
}
// A hull's gunwale and painted strakes rise together towards its ends.
float shoreSheer(int i,float x){
 vec4 B=shoreB[i],C=shoreC[i],D=shoreD[i];
 if(D.w<.5||D.w>1.5)return 0.;
 float u=x/max(.05,x<0.?B.x+C.z*(D.x+D.y):B.y+C.w*(D.x+D.y));
 return D.y*min(1.,u*u);
}
vec2 shoreNormal(int i,vec2 q,float h){
 float s=shoreSection(i,q,h);
 return normalize(vec2(shoreSection(i,q+vec2(.02,0.),h)-s,shoreSection(i,q+vec2(0.,.02),h)-s)+vec2(1e-6,0.));
}
// Follow a ray from the water. dir is horizontal and of unit length, rise
// is its climb per metre. Returns the cover, the travel and the height.
vec3 shoreTrace(int i,vec2 q,vec2 dir,float rise,float lowest,float reach){
 float t=0.,s=0.;
 for(int k=0;k<6;k++){
  s=shoreSection(i,q+dir*t,rise*t);
  if(s<.006)break;
  t+=.94*s;
  if(t>reach)return vec3(0.);
 }
 float h=rise*t;
 vec4 B=shoreB[i],D=shoreD[i];
 float top=D.x+shoreSheer(i,q.x+dir.x*t);
 float cover=1.-smoothstep(.006,.03+.05*t,s);
 cover*=1.-smoothstep(top-.04-.1*max(0.,top-2.),top+.02,h);
 cover*=smoothstep(lowest-.03,lowest,h);
 return vec3(cover,t,h);
}
// The guild material's wall light: sky fill plus the present sun or moon.
vec3 shoreLit(vec3 albedo,vec2 facing){
 vec3 ambient=vec3(.535,.558,.616)*mix(1.,.16,twilight);
 float direct=.922*max(0.,dot(facing,sun.xy))+.028;
 return albedo*(ambient+solar*direct);
}
// Rings thrown back from a waterline, the calm in its lee, the sky it hides
// and the wet line itself. The slope is in the wind-turned frame.
ShoreTouch shoreTouch(vec3 p,float t,float d,float width,float windBand,vec2 chop,vec2 ripple){
 ShoreTouch o=ShoreTouch(vec2(0.),0.,0.,0.,0.,vec3(0.));
 for(int s=0;s<SHORE_SITES;s++){
  vec4 site=shoreSiteAt[s];
  vec2 off=p.xy-site.xy;
  if(dot(off,off)>site.z*site.z||abs(p.z-site.w)>.05)continue;
  o.live=1.;
  if(d>70.)continue;
  ivec2 span=shoreSpan[s];
  for(int i=span.x;i<span.x+span.y;i++){
   vec2 rel=p.xy-shoreA[i].xy;
   vec4 B=shoreB[i],D=shoreD[i],F=shoreF[i];
   float size=max(B.x,B.y)+2.1;
   if(dot(rel,rel)>size*size)continue;
   vec2 q=shoreLocal(i,rel);
   float s0=shoreSection(i,q,0.);
   if(s0>1.9||s0<-.12)continue;
   vec2 n=shoreWorld(i,shoreNormal(i,q,0.));
   float e=max(0.,s0),tall=min(1.6,D.x);
   float aa=(1.-smoothstep(9.,30.,d))*(1.-smoothstep(.010,.05,width));
   float ph=27.*s0+2.3*chop.x+5.*ripple.x+1.7*float(i);
   float ring=.6*cos(ph-3.3*t)+.4*cos(1.63*ph+4.9*t+1.1);
   float env=smoothstep(-.01,.03,s0)*exp(-2.4*e)*F.w;
   o.slope+=mat2(.938,-.347,.347,.938)*n*(.042*(.35+.65*windBand)*ring*env*aa);
   float lee=.5+.5*dot(n,vec2(.938,.347));
   o.calm=max(o.calm,(.16+.34*lee)*exp(-e*(1.5-.8*lee))*F.w*smoothstep(.2,1.,tall+.4));
   o.ao=max(o.ao,F.w*exp(-e/(.12+.3*tall)));
   float line=(1.-smoothstep(0.,.008+1.1*width,s0))*F.w;
   if(line>o.line){o.line=line;o.tone=shoreLit(shoreE[i].rgb*.62,n);}
  }
 }
 return o;
}
// What the reflected ray meets above the water: premultiplied colour, cover.
vec4 shoreMirror(vec3 p,vec3 r){
 vec4 acc=vec4(0.);
 float front=1e4;
 float flat_=max(1e-4,length(r.xy));
 vec2 heading=r.xy/flat_;
 float rise=r.z/flat_;
 for(int s=0;s<SHORE_SITES;s++){
  vec4 site=shoreSiteAt[s];
  vec2 off=p.xy-site.xy;
  if(dot(off,off)>site.z*site.z||abs(p.z-site.w)>.05)continue;
  ivec2 span=shoreSpan[s];
  for(int i=span.x;i<span.x+span.y;i++){
   vec2 rel=p.xy-shoreA[i].xy;
   vec4 B=shoreB[i],E=shoreE[i],F=shoreF[i];
   float reach=shoreG[i].w;
   if(dot(rel,rel)>reach*reach||dot(rel,heading)>max(B.x,B.y)+1.)continue;
   vec2 q=shoreLocal(i,rel),dir=shoreLocal(i,heading);
   vec3 hit=shoreTrace(i,q,dir,rise,-.02,reach);
   if(hit.x<=.003)continue;
   vec2 n=shoreWorld(i,shoreNormal(i,q+dir*hit.y,hit.z));
   vec4 top=shoreH[i];
   float band=hit.z-shoreSheer(i,q.x+dir.x*hit.y);
   vec3 paint=mix(E.rgb,F.rgb,smoothstep(E.w-.04,E.w+.04,band));
   vec3 colour=shoreLit(mix(paint,top.rgb,smoothstep(top.w-.04,top.w+.04,band)),n);
   float a=hit.x*F.w*(1.-smoothstep(.75*reach,reach,length(rel)));
   vec4 layer=vec4(colour*a,a);
   if(hit.y<front){acc=layer+acc*(1.-a);front=hit.y;}
   else acc+=layer*(1.-acc.a);
  }
 }
 return acc;
}
// Below the surface: the shadow each thing casts into the water, and its
// own wet side seen through the refracted view.
vec3 shoreBelow(vec3 c,vec3 p,vec3 ray,float depth,float d,vec3 deep,float ao){
 float sunFlat=max(1e-4,length(sun.xy));
 float flat_=max(1e-4,length(ray.xy));
 vec2 ahead=-ray.xy/flat_;
 float sine=min(.999,flat_*.752);
 float fall=-sqrt(1.-sine*sine)/sine;
 float shadow=0.,front=1e4;
 vec4 wall=vec4(0.);
 for(int s=0;s<SHORE_SITES;s++){
  vec4 site=shoreSiteAt[s];
  vec2 off=p.xy-site.xy;
  if(dot(off,off)>site.z*site.z||abs(p.z-site.w)>.05)continue;
  ivec2 span=shoreSpan[s];
  for(int i=span.x;i<span.x+span.y;i++){
   vec2 rel=p.xy-shoreA[i].xy;
   vec4 B=shoreB[i],D=shoreD[i],F=shoreF[i],G=shoreG[i];
   float size=max(B.x,B.y);
   float limit=G.w+size;
   if(dot(rel,rel)>limit*limit)continue;
   vec2 q=shoreLocal(i,rel);
   if(sun.z>.03){
    vec3 hit=shoreTrace(i,q,shoreLocal(i,sun.xy/sunFlat),sun.z/sunFlat,-.02,G.w);
    shadow=max(shadow,hit.x*F.w*(1.-smoothstep(.7*G.w,G.w,hit.y)));
   }
   if(d<45.&&dot(rel,rel)<(size+1.3)*(size+1.3)){
    vec3 hit=shoreTrace(i,q,shoreLocal(i,ahead),fall,-min(D.z,depth+.05),1.6);
    if(hit.x>.003&&hit.y<front){
     vec3 pass=exp(-hit.y*sqrt(1.+fall*fall)*vec3(2.31,1.23,1.04));
     vec3 side=shoreLit(G.rgb*.7,-ahead)*vec3(.91,1.05,1.11);
     wall=vec4(mix(deep,side,pass),hit.x*F.w);
     front=hit.y;
    }
   }
  }
 }
 float key=clamp(dot(solar,vec3(.3333)),0.,1.);
 c=mix(c,wall.rgb,wall.a);
 return c*(1.-.44*shadow*key)*(1.-.26*ao);
}
`:`
struct ShoreTouch{vec2 slope;float calm;float live;float line;float ao;vec3 tone;};
ShoreTouch shoreTouch(vec3 p,float t,float d,float width,float windBand,vec2 chop,vec2 ripple){return ShoreTouch(vec2(0.),0.,0.,0.,0.,vec3(0.));}
vec4 shoreMirror(vec3 p,vec3 r){return vec4(0.);}
vec3 shoreBelow(vec3 c,vec3 p,vec3 ray,float depth,float d,vec3 deep,float ao){return c;}
`;

// ---------------------------------------------------------------------------
// The same geometry in JavaScript, for the offline checks.
// ---------------------------------------------------------------------------
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export function shoreSection(s,qx,qy,h){
 const foot=s.b+s.flare*min(1.2,max(0,h));
 if(s.kind===0)return hypot(qx,qy)-foot;
 if(s.kind===2){
  const w=2*PI/s.n;
  let a=atan2(qy,qx)-s.turn;
  a-=w*floor(a/w);
  return hypot(qx,qy)*cos(a-.5*w)-foot;
 }
 const fore=qx>=0,sunk=min(0,h)/max(.05,s.draft),up=max(0,h);
 const a=max(.05,((fore?s.a1:s.a0)+(fore?s.grow1:s.grow0)*up)*(1+.8*sunk));
 const b=max(.02,(s.b+s.flare*up)*(1+.67*sunk));
 const p=fore?s.p1:s.p0,u=min(1.6,abs(qx)/a);
 const edge=abs(qy)-b*(1-u**p),k=b*p*u**(p-1)/a;
 return max(edge/sqrt(1+k*k),abs(qx)-a);
}
export const shoreLocal=(s,x,y)=>[x*s.ux+y*s.uy,-x*s.uy+y*s.ux];
export function shoreTrace(s,qx,qy,dx,dy,rise,lowest,reach){
 let t=0,d=0;
 for(let k=0;k<6;k++){
  d=shoreSection(s,qx+dx*t,qy+dy*t,rise*t);
  if(d<.006)break;
  t+=.94*d;
  if(t>reach)return {cover:0,t,h:rise*t};
 }
 const h=rise*t,x=qx+dx*t,full=s.H0+s.H1,u=x/max(.05,x<0?s.a0+s.grow0*full:s.a1+s.grow1*full);
 const top=s.kind===1?s.H0+s.H1*min(1,u*u):s.H;
 let cover=1-smooth(.006,.03+.05*t,d);
 cover*=1-smooth(top-.04-.1*max(0,top-2),top+.02,h);
 cover*=smooth(lowest-.03,lowest,h);
 return {cover,t,h};
}
// Height and slope of the lapping at a world point, for a bank direction.
export function shoreLapSample(x,y,t,bx,by,bend=0){
 const L=hypot(bx,by),sx=L>.004?bx/L:.938,sy=L>.004?by/L:.347;
 let slosh=0,gx=0,gy=0;
 const phases=[];
 for(let i=0;i<3;i++){
  const a=SHORE_LAP.axes[i],ax=cos(a),ay=sin(a),along=ax*sx+ay*sy;
  const w=along**4/1.125;
  const side=along<0?-1:1,u=side*(x*ax+y*ay);
  const surge=SHORE_LAP.k[i]*u+bend*(1+.31*i)-SHORE_LAP.omega[i]*t+2.1*i;
  const ebb=SHORE_LAP.kBack[i]*u-.65*bend+SHORE_LAP.omegaBack[i]*t+1.47+3.3*i;
  phases.push({w,surge,ebb,k:SHORE_LAP.k[i],kBack:SHORE_LAP.kBack[i]});
  if(w<.003)continue;
  slosh+=w*(.56*sin(surge)+.44*sin(ebb));
  const c=side*w*(.56*cos(surge)+.44*cos(ebb));
  gx+=ax*c;gy+=ay*c;
 }
 return {slosh,gx,gy,phases};
}
