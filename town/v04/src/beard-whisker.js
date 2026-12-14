// Natural facial hair (moustaches & beards) for resident rigs:
//   verger (mtl 305: jaw/chin card+ribbon beard)
//   weaver (mtl 335: sculpted full beard + moustache)
//   apron  (mtl 381: card+ribbon moustache)
//
// Zero new draw calls, samplers, uniforms, varyings, or attributes (reuses
// wearTex, habitRest, st, vN, residentSeed()). Leaves eyelashes (303),
// eyebrows (10 mtls), scalp hair (10 mtls), skin, neck, hats, and cloth
// completely untouched.
//
// Integration API (see worldgen/whisker/README.md & connect.patch):
//   1. In deform.js (shadow pass consistency):
//        import {beardAlpha} from './beard-whisker.js';
//        Splice `${beardAlpha}` inside `#ifdef PERSON` in `shadow` and evaluate
//        `beardCutThreshold(mtl,st,habitRest,a,tx,true)` when `isBeardWhisker(mtl)`.
//   2. In materials.js (color pass, inside `#ifdef PERSON`):
//        import {beardAlpha,beardWhisker} from './beard-whisker.js';
//        Splice `${beardAlpha}` and `${beardWhisker}` after `${residentStitch}`.
//        Route alpha cutoff, surface, and shade when `isBeardWhisker(mtl)`.

export const BEARD_MTLS=Object.freeze([305,335,381]);

// Pure analytic alpha-cutout logic (zero texture fetches, zero wearTex) shared
// identically between the colour pass (materials.js) and shadow pass (deform.js).
export const beardAlpha=`
bool isBeardWhisker(int m){return m==305||m==335||m==381;}
bool beardIsRibbon(int m,vec2 uv){
 return (m==381&&uv.y<.415)||(m==305&&uv.y<.415&&(uv.x<.102||uv.x>.880));
}
float beardTopCurve(int m,float ax){
 if(m==381)return .9062-20.*ax*ax;
 if(m==305)return .878+.047*smoothstep(.013,.036,ax);
 float lip=.9095-18.*ax*ax-.0025*(1.-smoothstep(.0,.0055,ax));
 float cheek=.891+.048*smoothstep(.022,.038,ax);
 return mix(lip,cheek,smoothstep(.017,.024,ax));
}
float beardCutThreshold(int m,vec2 uv,vec3 rest,float alpha,float texels,bool shadowPass){
 float baseCut=shadowPass?.392:mix(.34,.145,smoothstep(1.3,15.,texels));
 float close=1.-smoothstep(1.4,7.0,texels);
 float ax=abs(rest.x);
 if(beardIsRibbon(m,uv)){
  float u0,du,t;
  if(m==381){
   u0=uv.x<.515?.407:(uv.x<.75?.527:.875);du=.094;
   t=clamp((.395-uv.y)/.373,0.,1.);
  }else{
   u0=uv.x<.5?.005:.888;du=.095;
   t=clamp((.402-uv.y)/.378,0.,1.);
  }
  float s=clamp((uv.x-u0)/du,0.,1.);
  float ds=abs(s-.5)*2.;
  // Clump-coherent length variation so adjacent ribbons form pointed tufts (bundles).
  float tuft=.5+.5*sin(rest.x*520.+rest.z*210.+u0*27.);
  float fine=.5+.5*sin(rest.x*1380.-rest.y*920.+rest.z*640.);
  float tipEnd=mix(.74,.99,tuft*.68+fine*.32);
  float rootW=mix(.56,1.,smoothstep(0.,.18,t));
  float tipLin=clamp(1.-smoothstep(.20,tipEnd,t),0.,1.);
  float tipW=pow(tipLin,.66);
  float zTop=beardTopCurve(m,ax);
  float topEdge=smoothstep(zTop-(m==381?.0038:.0062),zTop+.0006,rest.z);
  float wing=m==381?smoothstep(.0142,.0190,ax):0.;
  float edgeSlim=1.-mix(.38,.44,m==305?1.:0.)*max(topEdge,wing*.72);
  // Subtle mid-to-tip twin-wisp breakup softens wide flat ribbon strips up close.
  float split=1.-.16*smoothstep(.28,.82,t)*close*(.5+.5*cos(s*12.566+tuft*4.2));
  float maxDs=clamp(rootW*tipW*edgeSlim*split*.92,0.,1.);
  if(shadowPass)maxDs*=1.-.20*smoothstep(.55,.90,t);
  maxDs=mix(1.02,maxDs,close);
  float margin=(tipLin<.03&&close>.25)?-1.:(maxDs-ds);
  if(shadowPass)return margin<0.?1.05:baseCut;
  return clamp(alpha-margin*.90,.12,1.06);
 }
 if(m==381){
  // Apron moustache underlay: feather the upper lip hairline & outer wings into fine wisps.
  float topHair=smoothstep(.76,.98,uv.y);
  float wing=smoothstep(.37,.49,abs(uv.x-.5));
  float wisp=.5+.5*sin(uv.x*220.+sin(uv.y*38.)*1.3);
  float raise=close*(.26*topHair+.16*wing)*(.32+.68*wisp);
  return clamp(baseCut+raise-.04*(1.-topHair),.12,.92);
 }
 if(m==305){
  // Verger beard underlay: dissolve the sharp upper cheek & sideburn edge into organic hairs.
  float zTop=beardTopCurve(305,ax);
  float cheekBand=smoothstep(zTop-.0080,zTop-.0004,rest.z);
  float wisp=.5+.5*sin(rest.x*1620.+rest.y*1080.+sin(rest.z*310.)*1.2);
  float raise=close*.28*cheekBand*(.28+.72*wisp);
  return clamp(baseCut+raise,.12,.92);
 }
 // Weaver sculpted full beard (mtl 335): break the razor-sharp L12 alpha border and
 // upper cheek/lip hairline (flush with face skin) into hair-aligned whisker tips
 // without ever poking holes in the interior beard mass.
 float across=(ax<.022&&rest.z>.894)?(rest.z*920.-ax*560.):(rest.x*1180.+rest.y*840.);
 float w1=.5+.5*sin(across+.85*sin(rest.z*260.));
 float w2=.5+.5*sin(across*2.13-rest.z*195.+1.7);
 float wisp=w1*.62+w2*.38;
 float zTop=beardTopCurve(335,ax);
 float topFeath=smoothstep(zTop-.0026,zTop+.0003,rest.z)*smoothstep(.52,.92,wisp);
 // Taper only where the film lies against the upper cheek. The tuft under
 // the nose and the free edge below the jaw have volume of their own.
 float cheek=smoothstep(.893,.907,rest.z)*smoothstep(.006,.013,ax)
            *(1.-smoothstep(-.052,-.035,rest.y));
 float cut=mix(baseCut,.34+.54*wisp+.22*topFeath,close*cheek);
 return clamp(cut,.12,1.06);
}
`;

export const beardWhisker=`
float beardTex(vec3 p){return textureLod(wearTex,p,0.).r-.5;}

// Scalp-matched natural facial-hair pigment derived from each rig's shared hair
// dye (a.rgb) and residentSeed(), replacing crushed pitch-black swatches (L17),
// sooty/chalk-tipped strips (L16), and greyscale/white-halo clay (L12).
vec3 beardScalpTone(int m,vec3 dye,vec3 id){
 vec3 refTex=m==305?vec3(.112,.097,.082)
            :m==335?vec3(.158,.126,.100)
            :       vec3(.196,.150,.114);
 vec3 b=dye*refTex;
 float grey=dot(b,weightRGB);
 vec3 lock=mix(b*.68+.32*grey,b*vec3(1.19,.974,.72),id.y);
 b=lock*exp2(mix(-.76,1.30,id.x));
 // Keep dark beards rich espresso/walnut rather than featureless ink black.
 vec3 floorTone=m==305?vec3(.018,.014,.011):vec3(.020,.012,.007);
 b=max(b,floorTone);
 float silvBias=(m==305||m==335)?.76:.85;
 float silver=smoothstep(silvBias,1.,id.z);
 vec3 ash=(vec3(grey)+vec3(.043,.039,.037))*1.24;
 return mix(b,ash,.76*silver);
}

// Matching lower-face skin tone per bearded rig (measured from paint1 L41/L42/L43
// + residentDye skin multiplier) for soft follicle-root skin show-through.
vec3 beardSkinUnder(int m,vec3 id){
 vec3 s=m==305?vec3(.728,.233,.123)
       :m==335?vec3(.474,.098,.043)
       :       vec3(.604,.203,.118);
 return s*mix(.726,1.065,id.z)*vec3(1.015,mix(.965,1.02,id.y),mix(.94,1.02,id.y));
}

// Anatomical whisker flow, cross-strand axis, and smooth macro facial-volume normal
// in rest space (H=1, Z-up, face toward -Y).
void beardFlow(int m,vec3 q,out vec3 flowRest,out vec3 acrossRest,out vec3 macroN){
 float ax=abs(q.x),sx=q.x>=0.?1.:-1.;
 if(m==381){
  // Moustache: parts softly at philtrum and sweeps outward & downward over upper lip.
  float spread=smoothstep(.001,.015,ax)*sx;
  flowRest=normalize(vec3(.52*spread,-.16,-.84));
  acrossRest=normalize(vec3(.84,.08,.52*spread));
  macroN=normalize(vec3(q.x*22.,-.92,(q.z-.897)*16.+.10));
 }else if(m==305){
  // Verger beard: sweeps down along cheeks/jaw and converges gently toward chin point.
  flowRest=normalize(vec3(-q.x*5.2,-.14,-.98));
  acrossRest=normalize(vec3(.96,q.x*14.,-.06*sx));
  macroN=normalize(vec3(q.x*24.,(q.y+.046)*16.-.28,(q.z-.875)*5.-.12));
 }else{
  // Weaver full beard: distinct moustache sweep, forward-angled cheek jaw, converging chin.
  float moust=smoothstep(.892,.899,q.z)*(1.-smoothstep(.017,.024,ax))*(1.-smoothstep(-.072,-.064,q.y));
  float cheek=smoothstep(.018,.028,ax);
  float spread=smoothstep(.001,.013,ax)*sx;
  vec3 fMoust=normalize(vec3(.64*spread,-.14,-.76));
  vec3 fCheek=normalize(vec3(-.16*sx,-.34,-.93));
  vec3 fChin=normalize(vec3(-q.x*7.5,-.08,-.99));
  flowRest=normalize(mix(mix(fChin,fCheek,cheek),fMoust,moust));
  vec3 aMoust=normalize(vec3(.76,.10,.64*spread));
  vec3 aJaw=normalize(vec3(-(q.y+.036),q.x,0.)+vec3(1.e-5,0.,0.));
  acrossRest=normalize(mix(aJaw,aMoust,moust));
  macroN=normalize(vec3(q.x*21.,(q.y+.042)*15.-.32,(q.z-.892)*6.-.06));
 }
}

// Reconstruct exact 3D head-frame rotation from triangle derivatives (rx,ry)->(px,py)
// so macroN, flow tangent T, and cross-strand bitangent B stay locked through every
// walk/turn/head-attention/expression pose with zero extra varyings.
void beardWorldFrame(vec3 flowRest,vec3 acrossRest,vec3 macroRest,vec3 n0,
                     vec3 rx,vec3 ry,vec3 px,vec3 py,
                     out vec3 T,out vec3 B,out vec3 M){
 vec3 nr=cross(rx,ry),nw=cross(px,py);
 float nr2=dot(nr,nr),nw2=dot(nw,nw);
 float rx2=dot(rx,rx),px2=dot(px,px),ry2=dot(ry,ry),py2=dot(py,py);
 float sx=px2/max(1.e-12,rx2),sy=py2/max(1.e-12,ry2);
 bool ok=nr2>1.e-16&&nw2>1.e-16&&rx2>1.e-14&&px2>1.e-14&&rx2<2.e-2&&ry2<2.e-2
       &&sx>.4&&sx<9.&&sy>.4&&sy<9.&&max(sx,sy)<4.*min(sx,sy);
 if(ok){
  vec3 eR1=rx*inversesqrt(rx2);
  vec3 nR=nr*inversesqrt(nr2);
  vec3 eR2=cross(nR,eR1);
  vec3 eW1=px*inversesqrt(px2);
  vec3 nW=nw*inversesqrt(nw2);
  vec3 eW2=cross(nW,eW1);
  vec3 mW=dot(macroRest,eR1)*eW1+dot(macroRest,eR2)*eW2+dot(macroRest,nR)*nW;
  vec3 tW=dot(flowRest,eR1)*eW1+dot(flowRest,eR2)*eW2+dot(flowRest,nR)*nW;
  vec3 bW=dot(acrossRest,eR1)*eW1+dot(acrossRest,eR2)*eW2+dot(acrossRest,nR)*nW;
  M=normalize(mW);
  T=normalize(tW-M*dot(tW,M)+vec3(1.e-5));
  B=normalize(cross(M,T));
  if(dot(B,bW)<0.)B=-B;
 }else{
  M=n0;
  vec3 fb=vec3(0.,0.,-1.)+n0*n0.z;
  float fl=length(fb);
  T=fl>.05?fb/fl:normalize(cross(n0,abs(n0.x)<.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
  B=normalize(cross(M,T));
 }
}

// Raised-cosine directional whisker bundles (macro tufts + meso locks + fine hairs).
// Returns vec4(slopeB, groove, lumDelta, shift).
vec4 beardEvalLocks(float sA,float tA,vec3 seed,float fMac,float fMes,
                    float wMac,float wMes,float wFin,out float slopeT){
 float wv=beardTex(vec3(sA*14.+seed.x*3.1,tA*7.5+seed.y*2.7,seed.z*4.9));
 float ph1=sA*fMac+wv*1.85+.18*sin(tA*52.+seed.x*TAU);
 float ph2=sA*fMes-wv*2.90+.24*sin(tA*88.+seed.y*TAU);
 float c1=cos(TAU*ph1),s1=sin(TAU*ph1),h1=.5+.5*c1;
 float c2=cos(TAU*ph2),s2=sin(TAU*ph2),h2=.5+.5*c2;
 float g1=1.-pow(h1+.03,.60),g2=1.-pow(h2+.04,.66);
 float sl1=-s1/pow(h1+.10,.36),sl2=-s2/pow(h2+.13,.32);
 float fVal=0.,slF=0.;
 if(wFin>.005){
  vec3 fp=vec3(sA*175.+wv*.35+seed.x*4.3,tA*18.+seed.y*3.7,.31+seed.z*5.1);
  float fL=beardTex(fp-vec3(.018,0.,0.)),fR=beardTex(fp+vec3(.018,0.,0.));
  fVal=clamp((fL+fR)*3.4,-1.15,1.15);
  slF=clamp((fR-fL)*14.,-1.4,1.4);
 }
 slopeT=.048*wv*wMac;
 float slopeB=.34*sl1*wMac+.24*sl2*wMes+.16*slF*wFin;
 float groove=.56*g1*wMac+.36*g2*wMes;
 float lum=(h1-.5)*.17*wMac+(h2-.5)*.12*wMes+fVal*.095*wFin;
 float shf=(h1-.5)*.34*wMac+(h2-.5)*.28*wMes+fVal*.40*wFin;
 return vec4(slopeB,groove,lum,shf);
}

vec4 beardWhiskerSurface(vec3 dye,float fibre,inout vec3 base,inout vec3 n,vec3 g,
                         inout float rough,vec3 px,vec3 py,float footprint){
 vec3 id=residentSeed();
 vec3 q=habitRest;
 vec3 n0=dot(g,n)<0.?-g:g;
 vec3 rx=dFdx(habitRest),ry=dFdy(habitRest);
 vec3 hairCol=beardScalpTone(mtl,dye,id);
 vec3 skinCol=beardSkinUnder(mtl,id);
 bool ribbon=beardIsRibbon(mtl,st);
 float ax=abs(q.x);

 // Macro facial volume frame & flow axes (works even at distance / low tier).
 vec3 flowRest,acrossRest,macroRest;
 beardFlow(mtl,q,flowRest,acrossRest,macroRest);
 vec3 T,B,M;
 beardWorldFrame(flowRest,acrossRest,macroRest,n0,rx,ry,px,py,T,B,M);

 // Distance AA weights (smooth fade across 0.5mm .. 28mm pixel footprints).
 float detailOn=(tier>=.5&&mirrorHeight<0.)?1.:0.;
 float wMac=(1.-smoothstep(.007,.026,footprint))*detailOn;
 float wMes=(1.-smoothstep(.0022,.0095,footprint))*detailOn;
 float wFin=(1.-smoothstep(.00065,.0030,footprint))*detailOn;

 // Anatomical hairline proximity (upper moustache / upper cheek / weaver mouth rim).
 float zTop=beardTopCurve(mtl,ax);
 float topSoft=smoothstep(zTop-(mtl==381?.0036:.0065),zTop+.0006,q.z);
 float alphaEdge=1.-smoothstep(.34,.92,fibre);

 // Natural elder salt-and-pepper dusting on individual clumps/strands (verger & weaver).
 float pepperAmt=mtl==305?mix(.16,.34,id.z):(mtl==335?mix(.08,.26,smoothstep(.25,.95,id.z)):.02*smoothstep(.70,1.,id.z));
 float clumpNoise=beardTex(vec3(q.x*62.+id.x*3.7,q.y*48.+id.y*2.9,q.z*52.+id.z*4.1));
 float finePepper=beardTex(vec3(q.x*190.+id.y*5.1,q.y*160.,q.z*130.+id.x*3.3));
 float pepperMask=smoothstep(.10,.36,clumpNoise*.55+finePepper*.75);
 vec3 silverStrand=mix(hairCol,vec3(.30,.285,.265)*mix(.75,1.15,id.x),.72);

 vec4 trait=vec4(.94,clamp(.16*(id.z-.5),-.5,.5),1.,.18);
 float slopeT=0.;

 if(ribbon){
  // 3D tapered whisker ribbons (apron 381: 118 ribbons, verger 305: 467 ribbons).
  float u0,du,t;
  if(mtl==381){
   u0=st.x<.515?.407:(st.x<.75?.527:.875);du=.094;
   t=clamp((.395-st.y)/.373,0.,1.);
  }else{
   u0=st.x<.5?.005:.888;du=.095;
   t=clamp((.402-st.y)/.378,0.,1.);
  }
  float s=clamp((st.x-u0)/du,0.,1.);
  // Clump-coherent melanin tone (groups adjacent ribbons into cohesive 3-4mm tufts).
  float tuftWave=sin(q.x*520.+q.z*210.+u0*27.);
  float strandVar=clamp(1.+.16*tuftWave+.14*clumpNoise+.08*(cos(s*TAU)-.2),.76,1.24);
  // Subtle natural warmth on lighter strands & sun-softened tips (zero black crush).
  vec3 warmTip=hairCol*vec3(1.12,1.03,.92);
  vec3 col=mix(hairCol,warmTip,.22*smoothstep(.35,.95,t)+.14*max(0.,tuftWave))*strandVar;
  col=mix(col,silverStrand,pepperAmt*pepperMask*(.55+.45*t));
  // Soft follicle root transition: blend toward underlying skin where ribbons emerge from lip/cheek.
  float wing=mtl==381?smoothstep(.014,.0185,ax):0.;
  float rootBlend=sat((1.-smoothstep(0.,.24,t))*(.22+.32*topSoft)+.26*topSoft+.18*wing);
  col=mix(col,skinCol,rootBlend*.52);
  // Unify wildly twisting ribbon normals toward the smooth macro facial-volume normal M,
  // then sculpt clean cylindrical tuft curvature across s so locks catch soft continuous light.
  vec3 nBlend=normalize(mix(M,dot(n0,M)>-.25?n0:M,.28));
  float cyl=(s-.5)*2.;
  float subRib=sin(s*TAU*2.+tuftWave*2.5)*.14*wMes;
  float slopeB=clamp((cyl*.46+subRib)*wMac,-.58,.58);
  n=normalize(nBlend-slopeB*B+(.08*t-.04)*wMac*T);
  base=col;
  rough=clamp(.64+.12*(1.-t)+.06*abs(cyl),.58,.80);
  float groove=clamp(.22*cyl*cyl+.18*(1.-smoothstep(0.,.35,t))+.12*max(0.,-tuftWave),0.,1.);
  trait.x=clamp(1.-.32*groove,.60,1.04);
  trait.y=clamp(.28*tuftWave+.18*(s-.5)+.14*(id.z-.5),-.50,.50);
  trait.z=clamp(1.+.26*tuftWave-.22*groove,.55,1.45);
  // trait.w stores crease depth (0 at airy tips, higher in buried roots) for both
  // beardWhiskerShade translucency (tipSoft = 1 - crease) and livingLight consistency.
  trait.w=clamp(.42*(1.-t)+.22*groove+.14*rootBlend,0.,.62);
  return trait;
 }

 if(mtl==381||mtl==305){
  // Underlay sheet for apron (381) & verger (305): matches ribbon luminance/hue across
  // all LODs (including L2/L3 where ribbons drop), with soft hairline & combed tufts.
  float rawLum=dot(base,weightRGB);
  float refLum=max(.002,dot(hairCol,weightRGB));
  // Extract gentle texture strand modulation without darkening or chalkiness.
  float texMod=clamp(pow(max(.15,rawLum/refLum),.32),.80,1.16);
  float sA=mtl==381?(q.x*1.15+.12*(q.z-.898)*sign(q.x)):(atan(q.x,-(q.y+.038))*.048);
  float tA=mtl==381?(.906-q.z):(.925-q.z);
  vec4 ev=beardEvalLocks(sA,tA,id,mtl==381?155.:130.,mtl==381?340.:290.,wMac,wMes,wFin,slopeT);
  float groove=clamp(ev.y,0.,1.);
  vec3 col=hairCol*texMod*clamp(1.+ev.z,.78,1.24);
  col=mix(col,silverStrand,pepperAmt*pepperMask);
  // Subtle depth recession right under foreground ribbons at close range; lifts at L2+.
  col*=mix(1.,.88,wMac*(1.-topSoft));
  float rootLine=mtl==381?max(topSoft,smoothstep(.78,.97,st.y)):topSoft;
  float wing=mtl==381?smoothstep(.36,.48,abs(st.x-.5)):0.;
  float rootBlend=sat(.44*rootLine+.34*alphaEdge+.24*wing);
  col=mix(col,skinCol,rootBlend*.58);
  vec3 nBase=normalize(mix(n0,M,.45));
  float nFade=1.-.60*rootBlend;
  n=normalize(nBase-clamp(ev.x*nFade,-.52,.52)*B+slopeT*nFade*T);
  base=col;
  rough=clamp(.66+.10*groove-.04*ev.z,.58,.82);
  trait.x=clamp(1.-.34*groove,.58,1.02);
  trait.y=clamp(ev.w+.16*(id.z-.5),-.50,.50);
  trait.z=clamp((1.+.42*ev.w)*(1.-.26*groove),.50,1.45);
  trait.w=clamp(.30*groove+.26*rootBlend,0.,.58);
  return trait;
 }

 // Weaver sculpted full beard (mtl 335):
 // Eliminate greyscale washout & L12 white border halo (lin 0.77), build directional
 // combed whisker bundles across moustache, cheeks, sideburns, and chin, and blend
 // hairline/mouth borders softly into weathered skin.
 float rawLum=dot(base,weightRGB);
 float refLum=max(.002,dot(hairCol,weightRGB));
 // Normalize L12's interior brightness (~1.95x hairCol) and suppress border white halo.
 float interiorW=smoothstep(.55,.97,fibre);
 float texMod=mix(1.,clamp(rawLum/(refLum*1.95),.76,1.18),interiorW);

 // Multi-zone anatomical coordinates: swept moustache arch vs vertical cheek/chin.
 float moustW=smoothstep(.892,.899,q.z)*(1.-smoothstep(.017,.024,ax))*(1.-smoothstep(-.072,-.064,q.y));
 float sMoust=(q.z-.896)*1.05-.62*ax;
 float tMoust=ax*1.05+(.906-q.z)*.55;
 vec2 jawRel=q.xy-vec2(0.,-.038);
 float sJaw=atan(jawRel.x,-jawRel.y)*.046;
 float tJaw=.935-q.z;
 float sA=mix(sJaw,sMoust,moustW);
 float tA=mix(tJaw,tMoust,moustW);
 vec4 ev=beardEvalLocks(sA,tA,id,135.,310.,wMac,wMes,wFin,slopeT);
 float groove=clamp(ev.y,0.,1.);

 // Mouth-opening & cheek/lip hairline soft root zone.
 float mouthRim=exp(-sq((q.z-.8948)/.0034))*(1.-smoothstep(.014,.021,ax))*(1.-smoothstep(-.076,-.066,q.y));
 float cheekSide=smoothstep(.031,.041,ax)*smoothstep(.924,.939,q.z);
 float jawBot=1.-smoothstep(.862,.870,q.z);
 float edgeW=sat(max(max(alphaEdge*.95,topSoft*.85),max(mouthRim*.70,cheekSide*.65)));

 vec3 col=hairCol*texMod*clamp(1.+ev.z*1.12,.76,1.26);
 // Subtle warm-russet moustache/chin richness & grizzled elder pepper streaks.
 col*=mix(vec3(1.),vec3(1.06,1.01,.95),moustW*.55);
 col=mix(col,silverStrand,pepperAmt*pepperMask*(.75+.35*moustW+.25*jawBot));
 col=mix(col,skinCol,edgeW*.52);

 // Keep 40% of baked det=-8 micro-grain for organic depth, blended with smooth g
 // and overlaid with crisp directional combed lock normals (faded gently at root border).
 vec3 nBase=normalize(mix(n0,n,.40));
 float nScale=1.-.62*edgeW;
 n=normalize(nBase-clamp(ev.x*1.08*nScale,-.58,.58)*B+slopeT*nScale*T);
 base=col;
 rough=clamp(.64+.11*groove-.04*ev.z+.06*edgeW,.56,.82);
 trait.x=clamp(1.-.36*groove*(1.-.4*edgeW),.58,1.04);
 trait.y=clamp(ev.w*.85+.16*(id.z-.5),-.50,.50);
 trait.z=clamp((1.+.52*ev.w)*(1.-.28*groove),.48,1.50);
 trait.w=clamp(.34*groove+.18*edgeW-.16*jawBot,0.,.56);
 return trait;
}

void beardWhiskerShade(vec3 base,vec3 n,vec3 n0,vec3 v,vec4 trait,vec3 sky,float ao,
                       vec3 sunlight,float rough,vec3 px,vec3 py,
                       inout vec3 bounce,inout vec3 spec,inout vec3 shine){
 vec3 rx=dFdx(habitRest),ry=dFdy(habitRest);
 vec3 flowRest,acrossRest,macroRest;
 beardFlow(mtl,habitRest,flowRest,acrossRest,macroRest);
 vec3 T,B,M;
 beardWorldFrame(flowRest,acrossRest,macroRest,n0,rx,ry,px,py,T,B,M);
 vec3 strand=normalize(T-n*dot(T,n)+vec3(1.e-5));

 float open=mix(.68,1.06,smoothstep(-.8,.5,mix(M.z,n.z,.45)));
 float ndl=dot(n,sun);
 float nv=max(.031,dot(n,v)),rim=1.-nv;
 vec3 H=normalize(v+sun);
 float vh=sat(dot(v,H));
 float lockAO=trait.x,shift=trait.y,glintMod=trait.z,crease=trait.w;
 float tipSoft=sat(1.-crease*1.45);

 // Soft fibrous volume-wrapped diffuse + gentle warm skin-bounce undertone.
 float hWrap=.34;
 float softSun=max(0.,(ndl+hWrap)/(1.+hWrap));
 float nightDamp=mix(1.,.48,sat(twilight));
 float dayBack=1.-.82*sat(twilight);
 // Subtle warm backlit translucency through fine tapered whisker tips.
 float backScatter=pow(sat(dot(-v,sun)*.55+.45),2.6)*pow(rim,2.0)*(.35+.65*tipSoft)*dayBack;
 float underWarm=.035*(1.-.55*tipSoft)*(.5+.5*open)*(1.-.65*sat(twilight));
 bounce=sky*ao*open*mix(.72,1.08,lockAO)
       +sunlight*(softSun*mix(.76,1.06,lockAO)+backScatter*.20*(.55+.45*lockAO))
       +sky*vec3(1.18,.78,.58)*underWarm;

 // Coarse-keratin dual-lobe anisotropic sheen (restrained cuticle R + warm cortex TRT).
 vec3 tR=normalize(strand+n*(-.05+.22*shift));
 vec3 tTRT=normalize(strand+n*(.11+.26*shift));
 float aR=dot(tR,H),aTRT=dot(tTRT,H);
 float sinR=sqrt(max(0.,1.-aR*aR)),sinTRT=sqrt(max(0.,1.-aTRT*aTRT));
 float lobeR=pow(sinR,26.);
 float lobeTRT=pow(sinTRT,11.);

 const vec3 luma=vec3(.3,.59,.11);
 float baseLum=dot(base,luma);
 vec3 chroma=base/max(baseLum,.0018);
 vec3 cortexCol=base*1.10+chroma*min(baseLum*.82+.010,pow(max(baseLum,1.e-5),.74)*.34);
 vec3 cuticleCol=mix(vec3(1.),mix(vec3(1.),chroma,.40),.32);

 float fres=.66+.85*pow(1.-vh,3.);
 float sunWrap=smoothstep(-.12,.34,ndl);
 spec=sunlight*sunWrap*lockAO*glintMod*fres*(cuticleCol*lobeR*.034+cortexCol*lobeTRT*.22);

 // Soft sky-vault anisotropic ribbon + gentle fuzzy whisker rim (no night glow).
 vec3 hSky=normalize(v+vec3(0.,0.,1.));
 vec3 fillDir=normalize(vec3(v.xy,.55));
 vec3 hFill=normalize(v+fillDir);
 float aSky=dot(tTRT,hSky),aFill=dot(tR,hFill);
 float crownSheen=pow(sqrt(max(0.,1.-aSky*aSky)),8.)*smoothstep(-.25,.48,n.z);
 float fillSheen=pow(sqrt(max(0.,1.-aFill*aFill)),12.)*smoothstep(-.10,.65,dot(n,fillDir));
 float velvet=pow(rim,2.6)*(.25+.75*smoothstep(-.2,.6,n.z))*(.45+.55*tipSoft);
 vec3 skyCut=cuticleCol*(.006*fillSheen+.005*crownSheen);
 vec3 skyCortex=cortexCol*((.11*crownSheen+.06*fillSheen)+.15*velvet);
 shine=sky*ao*open*lockAO*glintMod*(skyCut+skyCortex)*nightDamp;
}
`;
