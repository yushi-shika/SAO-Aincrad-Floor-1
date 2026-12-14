// Living eyes, soft brows/lashes, orbital socket grounding, and natural
// cheek/mouth-corner/ear warmth for PERSON fragments.
// Zero new uniforms, varyings, samplers, or texture fetches (reuses
// materials.js's own GGX spec & localSky reflection without re-evaluating them).
// Leaves hands, arms, clothes, scalp hair, beards, and deform/motion untouched.
export const residentEye=`
bool isFaceBrow(int m){
 return m==302||m==316||m==327||m==333||m==342||m==352||m==359||m==365||m==372||m==379;
}
// Rest-space depth of the mouth opening, per head mesh.
// traits : (cornerX, blushScale, orbitDepth, earY)
bool skinFaceRig(int m,out float lipY,out vec4 traits){
 if(m==315){lipY=-.0902;traits=vec4(.0195,1.00,.82,-.023);return true;}      // wicker (young F)
 if(m==326){lipY=-.0885;traits=vec4(.0195,.95,.82,-.020);return true;}       // damask (young F)
 if(m==364){lipY=-.0882;traits=vec4(.0200,1.00,.82,-.021);return true;}      // umbrella (young F)
 if(m==341){lipY=-.0928;traits=vec4(.0190,.82,.92,-.025);return true;}       // linen (mid F)
 if(m==351){lipY=-.0914;traits=vec4(.0190,.82,.62,-.022);return true;}       // jar (dark F)
 if(m==371){lipY=-.0868;traits=vec4(.0195,.60,.96,-.020);return true;}       // fish (young M)
 if(m==358){lipY=-.0858;traits=vec4(.0205,.58,1.00,-.019);return true;}      // tallhat (mid M)
 if(m==378){lipY=-.0842;traits=vec4(.0205,.58,1.02,-.018);return true;}      // apron (mid M)
 if(m==300){lipY=-.0821;traits=vec4(.0215,.46,1.12,-.018);return true;}      // verger (elder M)
 if(m==332){lipY=-.0837;traits=vec4(.0215,.28,1.08,-.016);return true;}      // weaver (elder M, ruddy tex)
 return false;
}
// The four separate UV islands are asymmetric. On the lower pair the
// free end points down the V axis. On the upper pair it points up.
// Use the real roots to keep the lash line attached through every blink.
float lashTip(){
 bool pos=habitRest.x>=0.;
 float y=st.y;
 return y<.392?1.-smoothstep(.024,.183,y-(pos?0.:.207)):
               smoothstep(.493,.694,y-(pos?0.:.270));
}
float fibreCut(float threshold,float texels){
 if(mtl==303){
  bool low=st.y<.392;
  float tip=lashTip();
  // The longest spikes are a texture fringe, not the eyelid.
  float end=smoothstep(low?.23:.65,low?.65:.98,tip);
  return mix(low?.61:.445,.29,smoothstep(2.,19.,texels))+.78*end;
 }
 if(isFaceBrow(mtl))return mix(.43,.22,smoothstep(2.,20.,texels));
 return threshold;
}
// Returns per-feature info for residentEyeShade:
//  mtl==301 (eye): (irisZone, lidShade, rimShade, irisRing)
//  kind==7 (head): (earMask, eyeBed, lip recess, lip band)
//  other parts   : vec4(0)
vec4 residentEyeSurface(float kind,vec3 dye,float fibre,inout vec3 base,inout float rough,inout float coat,inout vec4 habit){
 // 1. Human eyeball (mtl==301, kind==20): sclera tone, caruncle warmth, iris variation,
 //    limbal ring, upper-lid shadow tint, and corneal roughness/coat setup.
 if(mtl==301){
  vec3 id=residentSeed();
  bool leftEye=habitRest.x>=0.;
  vec2 ep=st-(leftEye?vec2(.2920,.2897):vec2(.7081,.7020));
  float r=length(ep);
  float irisZone=1.-smoothstep(.102,.122,r);
  float irisRing=smoothstep(.032,.045,r)*irisZone;
  float sclera=1.-irisZone;
  float silver=smoothstep(.78,1.,id.z);
  float limbus=exp(-sq((r-.108)/.012));
  // Measured visible aperture across all 10 rigs: ep.y in [-0.10..+0.097].
  float lidShade=smoothstep(-.018,.088,ep.y+.073*faceState.w);
  float lowRim=1.-smoothstep(-.115,-.045,ep.y);
  float corner=smoothstep(.085,.175,abs(ep.x));
  float rimShade=sat(lowRim*.42+corner*.55);
  float medial=leftEye?-ep.x:ep.x;
  float caruncle=smoothstep(.075,.165,medial)*sclera;
  float outerCanthus=smoothstep(.095,.185,-medial)*sclera;
  // Hold the radial fibres and veins from the original iris. Its
  // red channel also makes a useful scalar map for the darker eyes.
  vec3 whites=mix(base,vec3(.68,.64,.58),.45);
  whites*=mix(vec3(1.),vec3(1.01,.80,.77),caruncle*.53+outerCanthus*.24);
  vec3 amber=mix(vec3(.142,.061,.031),vec3(.245,.134,.056),id.y);
  vec3 reed=mix(vec3(.068,.116,.123),vec3(.136,.147,.069),id.x);
  vec3 iris=mix(amber,reed,smoothstep(.44,.82,id.z));
  float grain=clamp(base.r*3.9+.35*base.g,.30,1.92);
  iris*=grain*(.96+.45*(1.-smoothstep(-.082,.031,ep.y)));
  iris=mix(vec3(.008,.005,.004),iris,smoothstep(.034,.048,r));
  iris*=1.-limbus*mix(.61,.44,silver);
  base=mix(whites,iris,irisZone);
  // Warm upper-lid cast penumbra & gentle night sclera recession (carried into lanterns/livingLight).
  base*=mix(vec3(1.),vec3(.72,.64,.60),lidShade*.56);
  base*=1.-rimShade*vec3(.14,.18,.20);
  base*=mix(1.,.69,sclera*sat(twilight));
  // Disable blurry glaze=.386 coat (dulls daytime eye & glows at night);
  // drive materials.js's native GGX & localSky directly via corneal roughness.
  coat=0.;
  rough=mix(.25,.105,irisZone);
  habit.w=max(habit.w,sat(lidShade*.75+rimShade*.35));
  return vec4(irisZone,lidShade,rimShade,irisRing);
 }
 // 2. Eyelashes (mtl==303): lift pitch-black cutout void (lin ~0.0001) into natural soft lash brown/ash.
 if(mtl==303){
  vec3 id=residentSeed();
  float low=st.y<.392?1.:0.;
  vec3 shadow=mix(vec3(.032,.016,.011),vec3(.075,.041,.026),id.x*.60+id.y*.40);
  vec3 halo=vec3(.35,.172,.105)*mix(.74,1.22,id.z);
  float tip=lashTip();
  float edge=1.-smoothstep(.40,1.,fibre);
  base=mix(shadow,halo,sat(.046+.348*low+(.23+.28*low)*tip+.31*edge));
  rough=max(rough,.82);
  return vec4(0.);
 }
 // 3. Eyebrows (10 brow mtls only; scalp hair & beards stay untouched):
 //    Match each person's own dyed hair/elder-silver tone instead of black-ink texture crush.
 if(kind==8.&&isFaceBrow(mtl)){
  vec3 id=residentSeed();
  float grey=dot(dye,weightRGB);
  vec3 lock=mix(dye*.68+.32*grey,dye*vec3(1.19,.974,.72),id.y);
  vec3 hairTone=lock*exp2(mix(-.72,1.15,id.x));
  float silver=smoothstep(.85,1.,id.z);
  bool elder=mtl==302||mtl==333;
  bool darkRig=mtl==352;
  bool woman=mtl==316||mtl==327||mtl==342||mtl==352||mtl==365;
  float strand=mix(clamp(dot(base,weightRGB)/max(.00035,dot(hairTone,weightRGB)*.0032),.60,1.40),1.,silver);
  vec3 floorWarm=darkRig?vec3(.010,.0065,.005):(woman?vec3(.016,.010,.007):vec3(.013,.008,.006));
  vec3 browCol=hairTone*(elder?.23:(woman?.16:.18))+floorWarm;
  float bg=dot(browCol,weightRGB);
  browCol=mix(browCol,(bg+vec3(.043,.039,.037))*1.26,.80*silver);
  float x=abs(habitRest.x);
  float edge=1.-smoothstep(.36,.92,fibre);
  float taper=(1.-smoothstep(.003,.011,x))*.76+smoothstep(.022,.034,x);
  vec3 skin=vec3(.38,.188,.122)*(darkRig?.57:1.);
  base=mix(browCol*(.72+.28*strand),skin,sat(.068+.29*edge+.19*taper+.075*silver));
  rough=max(rough,.80);
  return vec4(0.);
 }
 // 4. Head skin only (kind==7 && habitRest.z > .845; hands <= .700 and arms completely untouched).
 if(kind==7.&&habitRest.z>.845){
  float lipY;vec4 traits;
  if(!skinFaceRig(mtl,lipY,traits))return vec4(0.);
  vec3 id=residentSeed();
  float ax=abs(habitRest.x),hy=habitRest.y,hz=habitRest.z;
  float eyeX=faceMark.x,eyeZ=faceMark.z,slitZ=faceMark.w;
  float cornerX=traits.x,blush=traits.y,orbitD=traits.z,earY=traits.w;
  float front=1.-smoothstep(-.064,-.042,hy);
  float eyeBed=0.,recess=0.,mouthBand=0.;
  if(front>.001){
   // Orbital socket bed: subtle lid fold, inner eye hollow, and socket grounding.
   vec2 dE=vec2((ax-eyeX)/.0135,(hz-eyeZ)/.0095);
   float dELen=length(dE);
   float socket=exp(-dELen*dELen*1.35)*smoothstep(.42,1.05,dELen)*front;
   float innerHollow=exp(-sq((ax-(eyeX-.0075))/.0065)-sq((hz-(eyeZ+.0025))/.0065))*front;
   float upCrease=exp(-sq((ax-eyeX)/.013)-sq((hz-(eyeZ+.0048))/.0038))*front;
   eyeBed=sat(socket*.62+innerHollow*.52+upCrease*.48)*orbitD;
   base*=1.-eyeBed*vec3(.052,.092,.108);
   habit.w=max(habit.w,eyeBed*.34);
   // Natural living warmth on cheekbones & nose bridge (luminance-preserving multiplier).
   float cheek=exp(-sq((ax-.0285)/.0165)-sq((hz-(eyeZ-.0175))/.0135))*front;
   float noseW=exp(-sq(ax/.0085)-sq((hz-(eyeZ-.020))/.012))*(1.-smoothstep(-.088,-.068,hy));
   float flush=(cheek*.85+noseW*.42)*blush*(.65+.55*id.x);
   base*=mix(vec3(1.),vec3(1.055,.925,.890),sat(flush)*.56);
   // Natural lip warmth & mouth-corner soft grounding (no hard doll crease or modern lipstick).
   float lipBand=exp(-sq(ax/(cornerX*.92))-sq((hz-slitZ)/.0058))*front;
   base*=mix(vec3(1.),vec3(1.045,.925,.910),lipBand*(.20+.18*blush));
   float cornerDimple=exp(-sq((ax-cornerX*.94)/.0048)-sq((hz-slitZ)/.0042))*smoothstep(.008,.016,ax)*front;
   float slitLine=exp(-sq(ax/(cornerX*.88))-sq((hz-slitZ)/.0018))*(1.-smoothstep(-.084,-.074,hy))*front;
   base*=1.-(cornerDimple*(.52+.42*faceState.x)+slitLine*(.42+1.52*faceState.z))*vec3(.062,.120,.138);
   // Stock heads include an actual return into the lip slit. The
   // inside of the return cannot reflect the open vault like glass.
   float arc=min(ax/.016,1.17);
   float depth=hy-lipY-.0074*arc*arc;
   mouthBand=(1.-smoothstep(.0023,.0058,abs(hz-slitZ)))*
             (1.-smoothstep(.014,.0205,ax))*front;
   float slitProfile=exp(-sq((hz-slitZ-.00035)/.00148));
   recess=mouthBand*smoothstep(-.0016,.0016,depth)*slitProfile;
   habit.w=max(habit.w,sat(.44*recess+.17*cornerDimple+.19*slitLine));
   base*=1.-vec3(.15,.28,.30)*recess;
   coat*=1.-mouthBand;
   rough=mix(rough,.72,.8*recess);
  }
  // Thin-cartilage ears: exact lateral pinna coordinates across all 10 rigs.
  float ear=smoothstep(.039,.0465,ax)*exp(-sq((hy-earY)/.014)-sq((hz-(eyeZ-.005))/.016));
  if(ear>.002){
   base*=mix(vec3(1.),vec3(1.072,.895,.855),ear*(.36+.24*blush));
  }
  return vec4(ear,eyeBed,recess,mouthBand);
 }
 return vec4(0.);
}
void residentEyeShade(float kind,vec3 n0,vec3 v,vec4 eyeInfo,float uvSpan,vec3 sky,inout float ao,
                      vec3 sunlight,inout vec3 bounce,inout vec3 spec,inout vec3 shine){
 // 1. Living eyeball cornea catchlight, iris caustic, upper-lid occlusion, and strict night safety.
 if(mtl==301){
  float irisZone=eyeInfo.x,lidShade=eyeInfo.y,rimShade=eyeInfo.z,irisRing=eyeInfo.w;
  float skyLum=dot(sky,vec3(.3,.59,.11));
  float sunLum=dot(sunlight,vec3(.3,.59,.11));
  float night=sat(twilight);
  float moonGate=1.-.88*skyTime.w;
  float dayVis=(1.-.88*night)*smoothstep(.003,.12,skyLum+sunLum);
  float eyeOcc=(1.-.46*lidShade)*(1.-.34*rimShade);
  float openCornea=(1.-.82*lidShade)*(1.-.45*rimShade);
  float nightDamp=mix(1.,mix(.54,.76,irisZone),night);
  ao*=eyeOcc*nightDamp;
  bounce*=eyeOcc*nightDamp;
  // Refracted internal iris glow in daylight only (zero night glow).
  if(irisRing>.01&&dayVis>.001){
   float epY=st.y-(habitRest.x>=0.?.2897:.7020);
   float caustic=irisRing*(.38+.62*(1.-smoothstep(-.08,.04,epY)));
   bounce+=(sunlight*(.16+.26*sat(dot(n0,sun)+.35))+sky*.20)*caustic*openCornea*dayVis*moonGate;
  }
  // Reshape materials.js's native GGX spec & localSky shine (0 extra texture fetches!):
  // crisp wet corneal catchlight in day/shade, strictly suppressed under night/moonlight.
  float skyGate=smoothstep(.005,.16,skyLum)*(1.-.96*night);
  spec*=mix(.25,.92,irisZone)*openCornea*moonGate*(1.-.85*night);
  // A small reflection from the open upper sky follows the convex
  // eyeball. Integrate the lobe across the screen pixel, preserving
  // energy at walking distance without drawing a bright dot at night.
  vec3 r=reflect(-v,n0);
  vec3 key=normalize(vec3(v.xy+.34*sun.xy,.54));
  float w2=.020+sq(min(.82,6.5*uvSpan));
  float glint=exp(-dot(r-key,r-key)/w2)*(.020/w2);
  float sheen=exp(-sq((r.z-.27)/.39))*irisZone;
  vec3 vault=clamp(sky*vec3(.97,1.02,1.10),vec3(.38),vec3(1.5));
  shine=shine*mix(.19,.46,irisZone)+vault*(.024*sheen+.68*glint);
  shine*=openCornea*skyGate*eyeOcc;
  bounce=max(bounce,sky*vec3(.58,.55,.52)*eyeOcc*nightDamp);
  return;
 }
 // 2. Calm artificial scalp-hair cuticle/ring sheen on lashes & brows.
 if(mtl==303||(kind==8.&&isFaceBrow(mtl))){
  spec*=.13;
  shine*=.25;
  bounce=max(bounce,sky*.68);
  return;
 }
 // 3. Head skin: backlit warm ear translucency (daylight only) & matte orbital socket.
 if(kind==7.){
  if(eyeInfo.w>.001){
   float occluded=eyeInfo.w*mix(.65,.997,1.-smoothstep(.30,.68,dot(n0,v)));
   spec*=1.-occluded;
   shine*=1.-occluded;
   bounce*=1.-eyeInfo.z*.29;
  }
  if(eyeInfo.y>.001){
   float orbDamp=1.-.36*eyeInfo.y;
   spec*=orbDamp;
   shine*=orbDamp;
  }
  if(eyeInfo.x>.002&&mirrorHeight<0.){
   float dayEar=(1.-.86*sat(twilight));
   float backSun=pow(sat(dot(-v,sun)*.65+.35),2.5)*(.35+.65*max(0.,-dot(n0,sun)));
   float sideSky=.35+.65*(1.-abs(n0.z));
   bounce+=(sunlight*backSun*.48*(1.-.85*skyTime.w)+sky*ao*sideSky*.10)*vec3(1.15,.36,.18)*eyeInfo.x*dayEar;
  }
 }
}
`;
