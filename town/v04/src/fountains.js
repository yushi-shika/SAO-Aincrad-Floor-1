// Optical models for the pool, spouts, spray and faceted stone.
// The common uniforms and the lighting functions precede these sources.
export const water=`
#if defined(POOL) || defined(JET) || defined(DROP)
uniform sampler2D transmitted;
uniform float underwater;
float inset(vec2 uv){
 return 1.-smoothstep(.445,.494,max(abs(uv.x-.5),abs(uv.y-.5)));
}
vec2 screenRay(vec3 p){
 vec4 q=projectEye*vec4(p,1.);
 return .5+.5*q.xy/max(.018,q.w);
}
float rayWidth(vec2 atPixel,vec2 size){
 vec2 u=dFdx(atPixel)*size,v=dFdy(atPixel)*size;
 return .5*log2(max(1.,max(dot(u,u),dot(v,v))));
}
vec3 outdoors(vec3 r,vec3 light){
 float up=smoothstep(.076,.257,r.z);
 vec3 sky=skyRadiance(r,2.05);
 vec3 ground=light*mix(vec3(.357,.343,.315),vec3(.166,.113,.101),smoothstep(-.432,.02,r.z));
 float glint=exp2(-1340.*max(0.,1.-dot(r,sun)));
 return mix(ground,sky,up)+solar*glint*1.37;
}
vec3 outsideRay(vec3 r,vec3 light,float available){
 vec2 st=screenRay(wp+r*7.2);
 float lod=clamp(rayWidth(st,viewport)*.545+.23,.33,4.06);
 vec3 env=outdoors(r,light);
 vec3 back=textureLod(transmitted,st,lod).rgb;
 return mix(env,back,inset(st)*available);
}
vec4 liquid(vec3 n,vec3 face,vec3 v,vec3 light,vec3 src,float f,float kind,float nv,float dist,float footprint){
 vec3 R=reflect(-v,n);
 vec3 T=refract(-v,n,1./1.333);
 vec2 origin=gl_FragCoord.xy/viewport;
 float F=.0204+.9796*f;
 float support=underwater*(1.-smoothstep(12.6,16.2,dist));
 vec3 fallback=outdoors(R,light);
 #ifdef POOL
  // Intersect the viewing ray with the submerged floor. Red attenuates
  // sooner than green on the longer, grazing paths through the basin.
  bool basin=wp.z<.83;
  float rayMetres=clamp((wp.z-(basin?.364:1.655))/max(.086,-T.z),.021,.59);
  vec3 absorption=exp(-vec3(.457,.212,.152)*rayMetres);
  vec3 bed=light*vec3(.397,.343,.302);
  if(wetView>.5&&basin){
   // The compact renderer never creates the two planar views. Skip
   // their derivatives and all three samples on this path.
   vec3 ray=absorption*bed+.141*(1.-absorption)*light;
   vec3 outside=wetIncident(wp.xy,R);
   return vec4(mix(ray*vec3(.31514,.33731,.27945),outside,min(.948,F+.075))+src,.895);
  }
  vec2 floorUV=screenRay(wp+rayMetres*T);
  float usable=inset(floorUV);
  vec2 uv=mix(origin,floorUV,.81*usable);
  float spread=rayWidth(uv,viewport);
  vec3 floorCol=textureLod(transmitted,uv,clamp(.368+spread*.865,.42,4.33)).rgb;
  floorCol=mix(bed,floorCol,support);
  vec3 ray=absorption*floorCol+.141*(1.-absorption)*light;
  ray*=vec3(1.439,1.328,1.15);
  // Project the reflected direction through the water point to a
  // finite distance. Its derivatives describe the cone of adjacent
  // reflected rays, which can be much wider than the original pixel.
  vec4 proj=projectEye*vec4(R.xy,-R.z,0.);
  vec4 start=projectEye*vec4(wp.xy,2.*waterline-wp.z,1.);
  vec2 atMirror=.5+.5*start.xy/max(.01,start.w);
  float stay=textureLod(mirrorTex,origin,1.38).a;
  float travel=sat(stay+(waterline-wp.z)*(1.-stay)/max(.089,cameraPosition.z-waterline));
  vec2 ht=mix(atMirror,.5+.5*proj.xy/max(.01,proj.w),mix(.753,travel,.492));
  vec2 dim=vec2(textureSize(mirrorTex,0));
  float cone=rayWidth(ht,dim);
  vec3 refl=textureLod(mirrorTex,ht,clamp(.474+cone*.965,.537,5.26)).rgb;
  vec3 reflected=mix(fallback,refl,inset(ht)*useReflection*(basin?1.:0.))*vec3(1.396,1.271,1.128);
  float glancing=1.-nv;
  float sheen=mix(.009,.032,glancing);
  vec3 radiance=mix(ray,reflected,min(.988,F+sheen*glancing));
  return vec4(radiance+src,.895);
 #else
  // Refraction through both boundaries of a falling column. The far
  // normal follows the chord cut by the transmitted ray in section.
  vec3 axis=vec3(0.);
  #ifdef JET
  axis=normalize(streamTangent);
  #endif
  vec3 crossRay=T-axis*dot(T,axis);
  vec3 radial=normalize(n-axis*dot(n,axis)+.001*n);
  float exitDist=-2.*dot(radial,crossRay)/max(.005,dot(crossRay,crossRay));
  vec3 farNormal=normalize(radial+crossRay*exitDist);
  vec3 outRay=refract(T,-farNormal,1.333);
  if(dot(outRay,outRay)<.1)outRay=reflect(T,farNormal);
  vec3 bent=outsideRay(outRay,light,support);
  vec3 reflected=outsideRay(R,light,support);
  // A second internal path gives the flanks their narrow reversed
  // highlights; neighbouring drops are much less collimated.
  vec3 fold=reflect(T,farNormal);
  vec3 fp=fold-axis*dot(axis,fold);
  vec3 secondNormal=normalize(farNormal-2.*dot(fp,farNormal)/max(.003,dot(fp,fp))*fp);
  vec3 twice=refract(fold,-secondNormal,1.333);
  if(dot(twice,twice)<.1)twice=reflect(fold,secondNormal);
  vec3 secondary=outdoors(twice,light);
  vec3 available=textureLod(transmitted,origin,1.23).rgb;
  float clear=1.-smoothstep(.0011,.0037,footprint);
  vec3 transmittedLight=mix(available,mix(bent,secondary,.073+F*.593),mix(1.,.761+.159*clear,support));
  vec3 result=mix(transmittedLight*vec3(.96,.987,1.0),reflected,mix(.038,1.,F));
  #ifdef JET
  // The nearly axial chord of the stream images a narrow strip
  // of the bright horizon. Broaden it by the projected pixel size.
  vec3 across=cross(v,axis);
  float sine=length(across);
  across/=max(.01,sine);
  float chord=dot(across,mix(face,n,.227));
  float pitch=dot(sun,across);
  float off=chord-.149*pitch;
  float radius=.036+.034*smoothstep(.0007,.003,footprint);
  float streak=exp2(-sq(off/radius))*smoothstep(.07,.43,sine);
  float ripple=smoothstep(-.192,.284,dot(n-face,axis));
  result+=solar*clear*streak*(.08+.376*ripple);
  result*=vec3(.902,.881,.769);
  #endif
  if(kind==6.)result=mix(result,light,.739);
  return vec4(result+src,.645);
 #endif
}
#endif
`;
export const jewel=`
#ifdef KINETIC
// Convex support planes of the eight-sided source crystal, in object
// space. The front hit comes from the rasterised mesh itself. The two
// planes per band carry the staggered triangulation of the cut.
const vec4 facets[10]=vec4[10](
 vec4(.8049434,.3334185,-.4908139,.2839653),
 vec4(.7466155,.4709023,-.4699110,.2722328),
 vec4(.8136478,.5131806,-.2731722,.2345529),
 vec4(.7873449,.5749083,-.2226397,.2278948),
 vec4(.8076151,.5897093,-.0008882,.2153358),
 vec4(.8463049,.5290580,.0621740,.2156567),
 vec4(.8394473,.5247711,.1412214,.2220234),
 vec4(.8874692,.3676018,.2779699,.2408276),
 vec4(.8109074,.3358889,.4791741,.2756720),
 vec4(.7523096,.4334442,.4961416,.2852071));
vec4 nextFacet(vec3 pos,vec3 dir){
 float side=dir.z>=0.?1.:-1.;
 vec4 cut=vec4(0.,0.,side,((side>0.?.57:.572)-pos.z*side)/max(.00001,abs(dir.z)));
 const mat2 step0=mat2(.70710678,-.70710678,.70710678,.70710678);
 float sector=.0;
 for(int j=0;j<8;j++){
  for(int i=0;i<10;i++){
   vec4 f=facets[i];
   float d=dot(f.xyz,dir),h=f.w-dot(f.xyz,pos);
   if(d>.00001&&h>.000002&&h<d*cut.w){cut=vec4(f.xyz,h/d);sector=float(j);}
  }
  pos.xy=step0*pos.xy;dir.xy=step0*dir.xy;
 }
 cut.xy=turn2(cut.xy,sector*(TAU/8.));
 return cut;
}
float arcHit(vec3 p,vec3 r,vec3 axis,float rad,float halfThickness,float soft){
 float b=dot(p,r),d=b*b+rad*rad-dot(p,p);
 float h=abs(dot(axis,p+(sqrt(max(0.,d))-b)*r));
 return 1.-smoothstep(halfThickness-soft,halfThickness+soft,h);
}
vec3 armillaryRoom(vec3 pos,vec3 dir,vec3 light,float distant){
 // The three real meridian bands occupy a large part of the solid
 // angle as seen from inside the stone, especially near the poles.
 vec3 c=vec3(mineralSite.xy,2.776);
 vec2 right=turn2(normalize(c.xy),-.5*PI+.35);
 vec3 side=vec3(-right.y,right.x,0.);
 vec3 p=pos-c;
 float width=mix(.013,.088,distant);
 float ring=max(arcHit(p,dir,side,.866,.056,width),
   max(arcHit(p,dir,side*.916+vec3(0.,0.,.401),.771,.032,width),
       arcHit(p,dir,side*.442-vec3(0.,0.,.897),.621,.027,width)));
 vec3 sky=skyRadiance(dir,1.68+3.*distant);
 float up=smoothstep(.045,.29,dir.z);
 vec3 e=mix(light*mix(vec3(.527,.421,.341),vec3(.258,.217,.211),smoothstep(-.5,-.05,dir.z)),sky,up);
 vec4 q=projectEye*vec4(dir.xy,-dir.z,0.);
 vec2 uv=.5+.5*q.xy/max(.0001,q.w);
 float onMirror=1.-smoothstep(.416,.495,max(abs(uv.x-.5),abs(uv.y-.5)));
 vec3 mirrored=textureLod(mirrorTex,uv,1.96+2.*distant).rgb;
 e=mix(e,mirrored,onMirror*useReflection*.69);
 float glint=exp2(-1900.*max(0.,1.-dot(dir,sun)));
 e+=solar*glint*3.;
 return mix(e,light*vec3(.163,.124,.079),ring*.896);
}
// A second, smaller cut is suspended within the clear envelope. Find
// its two interfaces about the point of closest approach to the axis.
vec3 inclusion(vec3 q,vec3 ray,mat2 spin,vec3 light,float distant){
 vec4 nearFace=nextFacet(q,-ray);
 vec3 x=q-nearFace.w*ray;
 vec3 into=refract(ray,nearFace.xyz,1./1.59);
 vec4 farFace=nextFacet(x,into);
 x+=farFace.w*into;
 vec3 clear=refract(into,-farFace.xyz,1.59);
 float path=farFace.w;
 if(dot(clear,clear)<.18){
  into=reflect(into,farFace.xyz);farFace=nextFacet(x,into);
  clear=refract(into,-farFace.xyz,1.59);
  x+=farFace.w*into;
  path+=farFace.w;
 }
 if(dot(clear,clear)<.18)clear=reflect(into,farFace.xyz);
 clear.xy=spin*clear.xy;
 vec3 exitPoint=.297*vec3(spin*x.xy,x.z)+mineralSite;
 vec3 env=armillaryRoom(exitPoint,clear,light,distant);
 vec3 front=reflect(ray,nearFace.xyz);
 front.xy=spin*front.xy;
 vec3 gleam=armillaryRoom(exitPoint,front,light,distant);
 vec3 medium=exp(-vec3(5.38,1.87,1.83)*max(.15,path));
 float grazing=.096+.772*pow(1.-sat(dot(-ray,nearFace.xyz)),4.);
 return mix(medium*env,gleam,grazing)*vec3(.546,.858,.851)+light*vec3(.001,.024,.042);
}
vec3 beryl(vec3 v,vec3 n,vec3 light,vec3 base,float ior,float distance0){
 vec3 p=wp-mineralSite;
 mat2 spin=mat2(mineralSpin,vec2(-mineralSpin.y,mineralSpin.x));
 vec3 ray=refract(-v,n,1./ior);
 p.xy=transpose(spin)*p.xy;ray.xy=transpose(spin)*ray.xy;
 float distant=smoothstep(7.,39.,distance0),F=.049+.951*pow(1.-sat(dot(n,v)),5.);
 vec3 attenuation=vec3(1.);
 vec3 result=vec3(0.);
 float coreSeen=.0;
 // A beryl inclusion absorbs red light over a longer path. A ray can
 // leave at the back facet or reflect internally to another face.
 for(int k=0;k<4;k++){
  vec4 hit=nextFacet(p,ray);
  float travel=min(1.2,hit.w);
  vec3 unit=vec3(14.81,14.81,6.51);
  vec3 a=p*unit,b=ray*unit;
  float span=max(.0001,dot(b,b));
  float nearT=clamp(-dot(a,b)/span,0.,travel);
  float inner=(1.-smoothstep(.924-distant*.16,.997,length(a+b*nearT)))*(1.-coreSeen);
  attenuation*=exp(-vec3(1.748,.786,1.221)*travel);
  if(inner>.01&&k==0&&tier>.5){
   vec3 source=inclusion((p+nearT*ray)/.297,ray,spin,light,distant);
   result+=source*(1.03*inner);
   attenuation*=mix(1.,.111,inner);coreSeen=inner;
  }else attenuation*=mix(vec3(1.),vec3(.29,.605,.724),inner);
  p+=ray*travel;
  vec3 outgoing=refract(ray,-hit.xyz,ior);
  if(dot(outgoing,outgoing)>.3){
   outgoing.xy=spin*outgoing.xy;
   vec3 exitPoint=vec3(spin*p.xy,p.z)+mineralSite;
   result+=attenuation*armillaryRoom(exitPoint,outgoing,light,distant);
   break;
  }
  ray=reflect(ray,hit.xyz);
  if(k==3||tier<.5){
   result+=attenuation*light*vec3(.35,.49,.61);
   break;
  }
 }
 vec3 surface=armillaryRoom(wp,reflect(-v,n),light,distant);
 vec3 tint=mix(vec3(1.),sqrt(base),.289);
 return mix(result*tint,surface,F)+light*vec3(.005,.021,.021);
}
#endif
`;
