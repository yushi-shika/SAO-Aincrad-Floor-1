// Near and middle distance cloth, hair and skin response. The rest-space
// tailor writes the stable per-person seed before skinning on the GPU.
import {seamstress} from './resident-tailoring.js';
import {hairFibre} from './hair-fibre.js';
import {hairlineContact} from './resident-hairline.js';
import {apronWeave} from './apron-weave.js';
export const residentDetail=`
${seamstress}
${hairFibre}
${hairlineContact}
${apronWeave}
float residentNoise(vec2 q,float seed,vec2 gx,vec2 gy){
 return textureGrad(wearTex,vec3(q,seed)*.125,vec3(gx,0.)*.125,vec3(gy,0.)*.125).r;
}
// level: log2 of the number of coarse noise cells across one chart unit.
// The result has zero mean and a deviation of about 0.6.
float residentGrain(vec2 uv,vec2 ux,vec2 uy,float level,vec2 stretch,float seed){
 float lo=floor(level),w=level-lo;
 vec2 a=stretch*exp2(lo);
 float n0=residentNoise(uv*a,seed+2.37*mod(lo,3.),ux*a,uy*a);
 a*=2.;
 float n1=residentNoise(uv*a,seed+2.37*mod(lo+1.,3.),ux*a,uy*a);
 return (mix(n0,n1,w)-.5)*7.;
}
// Returns x: sky access left in a fold, y: strand offset of a hair
// highlight, z: nap raised by loose yarn, w: depth inside a modelled
// crease. Updates colour, normal and gloss.
vec4 residentSurface(float kind,float metal,vec3 dye,inout vec3 base,inout vec3 n,inout float rough,
                     vec2 ux,vec2 uy,vec3 px,vec3 py,float footprint){
 // The figures carry no baked occlusion. Read the creases that are
 // already modelled (lapels, knit ribs, eyelids, the fold of an elbow)
 // from how fast the smooth normal turns across the surface, in 1/m.
 vec3 g=vN*inversesqrt(max(1.e-12,dot(vN,vN)));
 float bend=(dot(dFdx(g),px)+dot(dFdy(g),py))/max(1.e-9,dot(px,px)+dot(py,py));
 vec3 rx=dFdx(habitRest),ry=dFdy(habitRest);
 vec4 trait=vec4(1.,0.,1.,0.);
 bool cloth=kind==9.&&metal<.3,hair=kind==8.,skin=kind==7.;
 if(!(cloth||hair||skin))return trait;
 // A screen derivative of the vertex normal is constant across each
 // triangle. Use the measured facial folds on the head instead.
 trait.w=smoothstep(3.,90.,-bend);
 if(skin)trait.w*=1.-smoothstep(.81,.85,habitRest.z);
 float ridge=smoothstep(34.,190.,bend);
 if(hair){
  hairFibreSurface(dye,base,n,g,rough,trait,rx,ry,px,py,footprint);
  return trait;
 }else if(cloth){
  if(isApronCloth(mtl))return apronWeaveSurface(dye,base,n,rough,g,ux,uy,px,py,footprint);
  tailorVest(base,n,rough,g,ux,uy,px,py,footprint);
  // Raised seams and hems are the first to fade.
  base*=1.+.1*ridge-.07*trait.w;
  brocade(base,footprint);
 }else if(skin){
  float face=smoothstep(.74,.82,habitRest.z);
  rough=max(rough,mix(.68,.54,face));
  hairlineShade(mtl,habitRest,footprint,base);
 }
 if(tier<.5||mirrorHeight>=0.)return trait;
 float chart=sqrt((dot(ux,ux)+dot(uy,uy))/max(1.e-12,dot(px,px)+dot(py,py)));
 if(chart<.004||chart>90.)return trait;
 float lod=clamp(-log2(chart),-6.,3.);
 vec2 slope=vec2(0.);
 if(cloth){
  // Soft folds a hand wide, left by wear and by the last time it was sat on.
  float own=5.*residentSeed().x;
  float fold=residentGrain(st,ux,uy,lod+3.84,vec2(1.,.7),1.3+own);
  float lay=residentGrain(st,ux,uy,lod+3.84,vec2(.7,1.),5.1+own);
  slope=vec2(fold,lay)*.27;
  trait.x=1.-.3*smoothstep(.15,1.2,-fold-.45*lay);
  if(footprint<.02){
   // Homespun yarn: slubs under a centimetre, long in warp and weft.
   float warp=residentGrain(st,ux,uy,lod+7.16,vec2(1.,.16),2.2);
   float weft=residentGrain(st,ux,uy,lod+7.16,vec2(.16,1.),6.4);
   slope+=vec2(warp,weft)*.2;
   base*=1.+.05*(warp+weft);
   trait.z=clamp(1.+.3*(warp-weft),.4,1.6);
   rough=clamp(rough+.06*(warp+weft),.5,.86);
  }
 }else if(skin){
  if(footprint<.011){
   float face=smoothstep(.74,.82,habitRest.z);
   float pore=residentGrain(st,ux,uy,lod+8.7,vec2(1.),3.3);
   float line=residentGrain(st,ux,uy,lod+7.4,vec2(1.,.45),7.9);
   slope=vec2(pore+.5*line,line-.4*pore)*mix(.10,.13,face);
   base*=1.+.03*line+.02*pore;
   rough=clamp(rough+mix(.06,.08,face)*pore+.04*line,mix(.60,.46,face),mix(.84,.72,face));
  }
 }
 n=mapNormal(n,ux,uy,px,py,vec3(slope,1.));
 return trait;
}
void residentShade(float kind,float metal,vec3 base,vec3 n,vec3 n0,vec3 v,vec4 trait,vec3 sky,float ao,
                   vec3 sunlight,float rough,inout vec3 bounce,inout vec3 spec,inout vec3 shine){
 vec3 rx=dFdx(habitRest),ry=dFdy(habitRest),px=dFdx(wp),py=dFdy(wp);
 bool cloth=kind==9.&&metal<.3,hair=kind==8.,skin=kind==7.;
 if(!(cloth||hair||skin))return;
 float nv=max(.031,dot(n,v)),ndl=dot(n,sun),nl=max(0.,ndl);
 vec3 H=normalize(v+sun);
 float nh=sat(dot(n,H)),vh=sat(dot(v,H));
 float rim=1.-nv,crease=trait.w;
 const vec3 luma=vec3(.3,.59,.11);
 // A standing figure hides the sky from its own undersides: below the
 // chin and the hat brim, the lower face of a sleeve, the lap.
 float open=mix(.62,1.07,smoothstep(-.8,.5,mix(n0.z,n.z,.5)));
 if(skin){
  // Red light travels furthest under the skin, so the terminator and
  // the creases stay warm where a hard surface would turn grey.
  const vec3 reach=vec3(.33,.15,.082);
  vec3 lambert=max(vec3(0.),(ndl+reach)/(1.+reach));
  lambert*=mix(vec3(1.),vec3(1.,.93,.9),(1.-smoothstep(.0,.42,nl)));
  vec3 access=open*(1.-crease*vec3(.3,.47,.54));
  bounce=sky*ao*access+sunlight*lambert*(1.-crease*vec3(.12,.22,.26));
  // Soft bounce under the cheekbone and jaw. Preserve the darkness
  // between the lips and at the temple rather than lifting all shadows.
  float cheek=.5+.5*dot(n0,normalize(vec3(v.xy,.29)));
  bounce+=vec3(1.,.819,.754)*(.051+.078*twilight)*mix(.37,1.,cheek)*(1.-.76*crease)*(.64+.36*ao);
  float face=smoothstep(.74,.82,habitRest.z);
  // Dry matte working skin on hands; soft natural sebum sheen on the face only.
  float film=ggx(nv,nl,nh,sq(rough*mix(.92,.76,face)));
  spec=spec*mix(.34,.52,face)+sunlight*specFresnel(vec3(.028),vh)*film*mix(.05,.20,face);
  shine*=(1.-.6*crease)*mix(.45,.92,face)*mix(.75,mix(.92,1.08,face),smoothstep(.0,.8,n.z));
 }else if(hair){
  hairFibreShade(base,n,n0,v,trait,sky,ao,sunlight,rough,open,rx,ry,px,py,bounce,spec,shine);
 }else{
  float access=open*trait.x*(1.-.5*crease);
  bounce=sky*ao*access+sunlight*nl*(1.-.32*crease)*mix(1.,trait.x,.5);
  // Loose fibres standing off the weave catch light at grazing angles
  // and return it in the colour of the cloth. No clear surface gloss.
  vec3 fibre=mix(base,vec3(dot(base,luma)),.3);
  vec3 nap=(.5*fibre+.34*sqrt(max(fibre,vec3(0.))))*trait.z;
  float sinh2=max(0.,1.-nh*nh);
  float fuzz=1.83*pow(sinh2,.83)*nl/(4.*(nl+nv-nl*nv)+.02);
  spec=spec*.22+sunlight*nap*fuzz*.42;
  shine=shine*.1+sky*ao*access*nap*(.03+.62*sq(rim)*rim);
 }
}
`;

