// Procedural geometry and shading detail for walking-eye-level crop fields:
// layered crop tufts, nodding bearded wheat ears, compact flax blossoms,
// and shouldered multi-bunch wine grape clusters.
const {sin,cos,abs,max,min,sqrt,PI}=Math;
const tau=PI*2;

// Base field tuft (4 cards = 8 tris/instance, identical to baseline).
// Encodes card layer index 0..3 in pattern.z (unused by base card shader)
// so vines and grain tufts can stagger depth, tilt, and warm/cool shading.
export function cropTuft({template,random,radial}){
 const g=template(),rnd=random(228);
 for(let n=0;n<4;n++){
  const a=n*1.138+.072+(n&1?.08:-.06);
  const outer=n&1;
  const r=outer?.186:.134;
  const h=1.18+.16*rnd()+(outer?.04:-.04);
  const w=1.74+.28*rnd()+(outer?.06:-.05);
  const tint=outer?.92+.18*rnd():.78+.18*rnd();
  g.card(
   radial(a,r,-.131),
   radial(a,outer?.165:.105,h),
   radial(a+PI*.5,w,.079*(outer?1.:-.65)),
   n,tint,radial(a,.69,.712)
  );
 }
 return g.finish();
}

// Near-range barley/wheat ears & flax blossoms (10 stalks = 60 tris/instance,
// identical to baseline). Wheat ears arch outward naturally under ripe grain
// weight; flax blossoms render as crisp 1:1 5-petal cups near the stem tip.
export function ripeHeads({template,random,radial}){
 const g=template(),rnd=random(229);
 for(let n=0;n<10;n++){
  const a=n*2.399+.11*(rnd()-.5);
  const r=.148+rnd()*.425;
  const foot=radial(a,r,.03);
  const arch=a+.14*(rnd()-.5);
  const height=.69+.39*rnd();
  const tip=radial(arch,r*(1.04+.11*rnd()),height);
  const dir=tip.clone().sub(foot);
  const tangent=radial(arch+PI*.5,.016);
  const stalkTone=.82+.24*rnd();
  g.card(foot,dir,tangent,1,stalkTone,radial(arch,.71,.71));

  // Nodding ripe ear axis leans outward along the stalk's arch so heavy
  // golden heads bow gracefully in the breeze instead of standing stiffly.
  const reach=.118+.036*rnd();
  const rise=.096+.042*rnd();
  const earAxis=radial(arch,reach,rise);
  const sideSpan=radial(arch+PI*.5,.074+.012*rnd());
  const crossSpan=radial(arch,-.032,.064);
  const headBase=tip.clone().addScaledVector(dir,-.018);
  const ripeness=.78+.40*rnd();
  g.card(headBase,earAxis,sideSpan,-1,ripeness,radial(arch,.62,.78));
  g.card(headBase,earAxis,crossSpan,-1,ripeness*.94,radial(arch+PI*.5,.74,.67));
 }
 return g.finish();
}

// Near-range grape bunches: 3 asymmetric clusters per vine anchored cleanly
// to the two cordon spurs (32 smooth 10-vert/16-tri ovoid berries = 512 tris
// + woody peduncles/rachis 48 tris = 560 tris/instance, <= baseline 584).
// Note: vine instances stretch Z by scales.x/scales.y (~1.53x), so berry
// local h is ~0.69*w to render as plump round-to-slightly-ovoid wine grapes.
// Stores per-berry ripeness in pattern.x and inter-berry AO in pattern.y.
export function grapeClusters({V,template,random,radial,spur}){
 const g=template(),rnd=random(230);
 let vtx=0;

 function addBerry(center,w,h,phase,ripeness,occ,tone){
  const base=vtx;
  g.vertex(center.clone().add(V(0,0,h)),V(0,0,1),ripeness,occ,-3,tone*1.26);
  g.vertex(center.clone().add(V(0,0,-h)),V(0,0,-1),ripeness,occ,-3,tone*.48);
  const rings=4;
  for(let f=0;f<rings;f++){
   const a=base+2+f*2,b=base+2+((f+1)%rings)*2;
   for(let k=0;k<2;k++){
    const ang=phase+(f+.5*k)*tau/rings;
    const ux=cos(ang)*.898,uy=sin(ang)*.898,uz=k?-.44:.44;
    const pt=center.clone().add(V(ux*w,uy*w,uz*h));
    // Account for ~1.53x vine Z-stretch in normals so lighting wraps spherically.
    const n=V(ux,uy,uz*1.04).normalize();
    g.vertex(pt,n,ripeness,occ,-3,tone*(k?.74:1.10));
   }
   g.tris.push(base,a,b,base+1,b+1,a+1,a,a+1,b,b,a+1,b+1);
  }
  vtx+=2+rings*2;
 }

 function addBunch(anchor,dropVec,spec,sign,phase0){
  const shoulder=anchor.clone().add(dropVec);
  const midStem=anchor.clone().lerp(shoulder,.52).add(V(sign*.014,-sign*.01,.014));
  g.poly(anchor,midStem,.009,.0075,3,.2,.95,-6);
  g.poly(midStem,shoulder,.0075,.0065,3,.6,.88,-6);
  vtx+=12;
  const tailEnd=shoulder.clone().add(V(sign*.010,-sign*.012,-spec.len));
  g.poly(shoulder,tailEnd,.006,.003,3,.1,.74,-6);
  vtx+=6;

  // Tightly packed berries in organic shoulder -> wing -> mid -> tapered tip tiers.
  for(let i=0;i<spec.berries.length;i++){
   const [ang,rad,dz,size,occBase]=spec.berries[i];
   const q=phase0+ang+.14*(rnd()-.5);
   const bend=abs(dz)*spec.curve;
   const cx=shoulder.x+cos(q)*rad+sign*bend;
   const cy=shoulder.y+sin(q)*rad-sign*bend*.55;
   const cz=shoulder.z+dz;
   const w=size*(.94+.12*rnd());
   const h=w*(.67+.05*rnd());
   // Berry-to-berry ripeness spread: deep blue-black / plum with occasional
   // sun-warmed burgundy-ruby berries for rich natural variety.
   const rPick=rnd();
   const ripeness=rPick>.78?.74+.26*rnd():rPick<.20?.04+.16*rnd():.24+.42*rnd();
   const occ=min(1.,max(.42,occBase*(.92+.14*rnd())));
   const tone=.86+.26*rnd();
   addBerry(V(cx,cy,cz),w,h,q,ripeness,occ,tone);
  }
 }

 // Primary lush shouldered cluster on spur +1 (14 plump tightly-packed berries)
 addBunch(spur(V,1),V(.112,.048,-.114),{
  len:.126,curve:.09,
  berries:[
   // Broad dense top shoulder ring (5)
   [0.0,.038,.006,.028,.94],
   [1.26,.040,.001,.029,.98],
   [2.51,.036,-.002,.027,.82],
   [3.77,.038,.004,.028,.86],
   [5.03,.039,-.001,.028,.95],
   // Shoulder side wing lobe (2)
   [0.58,.062,-.012,.024,.97],
   [0.92,.056,-.031,.023,.92],
   // Plump tightly packed middle tier (4)
   [0.55,.031,-.032,.028,.88],
   [2.12,.029,-.036,.027,.78],
   [3.68,.030,-.034,.027,.84],
   [5.22,.031,-.039,.027,.90],
   // Lower tapered body & curving tip (3)
   [1.15,.020,-.066,.025,.86],
   [3.95,.019,-.070,.024,.82],
   [2.40,.007,-.096,.022,.90]
  ]
 },1,.22);

 // Asymmetric main shouldered cluster on spur -1 (12 plump tightly-packed berries)
 addBunch(spur(V,-1),V(-.104,-.054,-.126),{
  len:.112,curve:.08,
  berries:[
   // Shoulder ring (4) + side wing (1)
   [0.3,.036,.005,.028,.95],
   [1.85,.038,-.001,.028,.90],
   [3.42,.035,.003,.027,.84],
   [4.98,.037,-.003,.028,.92],
   [5.65,.058,-.016,.023,.95],
   // Tight mid tier (4)
   [1.05,.029,-.030,.027,.88],
   [2.62,.028,-.034,.026,.80],
   [4.18,.029,-.032,.027,.84],
   [5.72,.027,-.037,.026,.90],
   // Tapered lower & tip (3)
   [0.45,.019,-.063,.024,.86],
   [3.35,.018,-.067,.024,.82],
   [1.90,.006,-.091,.021,.90]
  ]
 },-1,1.05);

 // Secondary tucked fruiting bunch on spur +1 (6 berries), nestled slightly
 // higher and opposite-side so both sides of every trellis row show rich fruit.
 addBunch(spur(V,1),V(-.074,-.082,-.086),{
  len:.076,curve:.05,
  berries:[
   [0.2,.029,.003,.025,.84],
   [2.3,.030,-.001,.026,.88],
   [4.4,.028,.001,.025,.80],
   [1.25,.020,-.026,.024,.86],
   [3.65,.019,-.029,.024,.82],
   [2.45,.006,-.052,.021,.88]
  ]
 },-1,2.1);

 return g.finish();
}

export const cropStalkVertex=`
 attribute vec4 pattern,anchor,scales;
 uniform vec3 sun,solar;
 uniform float sceneTime,twilight;
 varying vec3 colour,sheen;
 varying vec4 shape;
 varying float mist,fade;
 void main(){
  float c=cos(anchor.w),s=sin(anchor.w);
  vec3 p=position*vec3(scales.yy,scales.x);
  float f=fract(scales.z);
  bool vine=scales.z>2.;
  bool amber=scales.z<1.;
  float cardIdx=pattern.z;
  vec3 nLocal=normal;
  #ifndef EARS
   if(vine){
    bool pruned=scales.z>3.;
    float layer=mod(cardIdx,2.);
    float zLift=layer>.5?.065:-.035;
    p.z=(.195+(pruned?.394:.675)*position.z+zLift*(pruned?.35:1.))*scales.x;
    p.xy*=(pruned?.582:(.84+.07*layer));
    // Gentle outward canopy cant on outer vine leaf cards (stays within trellis).
    if(!pruned&&layer>.5)p.xy+=normalize(position.xy+vec2(.0001))*(.052*position.z*scales.y);
    nLocal=normalize(nLocal+vec3(0.,0.,layer>.5?.34:-.12));
   }
  #endif
  p.xy=mat2(c,s,-s,c)*p.xy;
  p+=anchor.xyz;
  float wave=.62*sin(1.87*sceneTime+p.x*.567+p.y*.37)+.31*sin(2.73*sceneTime+p.y*.72);
  float weight=vine?smoothstep(.139,1.19,position.z):position.z*position.z;
  #ifdef EARS
   if(vine){
    // The attached end stays at the fork. The distal mass turns in the
    // breeze, and each old stock bends differently between soil and spur.
    float amount=f-.5;
    bool wood=pattern.z< -3.5&&pattern.z> -4.5;
    if(wood){
     float waist=smoothstep(-.55,-.097,position.z)*(1.-smoothstep(.131,.548,position.z));
     p.xy+=vec2(.147*amount,.071*(amount*amount-.119))*waist;
     weight=0.;
    }else{
     float joint=position.x<0.?.786:.868;
     float freeEnd=abs(position.z-joint);
     if(pattern.z< -5.5||pattern.z> -3.5){
      float drop=max(.0,joint-position.z);
      p.xy+=vec2(.234,-.164)*amount*drop;
      p.z-=amount*.217*drop;
     }
     weight=smoothstep(.001,.327,freeEnd);
    }
   }else if(!amber&&pattern.z< -.5&&pattern.z> -2.5){
    // Tilt flax flower cards slightly skyward so blossoms face the walker.
    p.z+=.018*pattern.y*scales.x;
   }
  #endif
  p.xy+=vec2(1.,.31)*wave*weight*(vine?.022:.137);
  float fieldPatch=.5+.5*sin(anchor.x*.087+anchor.y*.063)*cos(anchor.x*.051-anchor.y*.094);
  float k=vine?(mod(cardIdx+floor(f*2.),2.)<.5?0.:1.):amber?5.:6.;
  vec3 pigment;
  if(vine){
   float layer=0.;
   #ifndef EARS
    layer=mod(cardIdx,2.);
   #endif
   vec3 deepVine=vec3(.028,.076,.019);
   vec3 midVine=vec3(.074,.148,.026);
   vec3 sunVine=vec3(.142,.206,.035);
   float mixAmt=clamp(f*.62+fieldPatch*.22+layer*.28-.08,0.,1.);
   pigment=mix(mix(deepVine,midVine,smoothstep(0.,.6,mixAmt)),sunVine,smoothstep(.45,1.,mixAmt));
  }else if(amber){
   vec3 lowGold=vec3(.342,.198,.038);
   vec3 richGold=vec3(.595,.398,.088);
   vec3 paleGold=vec3(.685,.492,.138);
   float blend=clamp(f*.58+fieldPatch*.36,0.,1.);
   pigment=mix(mix(lowGold,richGold,smoothstep(0.,.65,blend)),paleGold,smoothstep(.55,1.,blend));
  }else{
   vec3 sageLow=vec3(.076,.122,.038);
   vec3 sageHi=vec3(.162,.228,.062);
   pigment=mix(sageLow,sageHi,clamp(f*.68+fieldPatch*.32,0.,1.));
  }
  #ifdef EARS
   if(pattern.z<-5.5)pigment=vec3(.136,.154,.044);
   else if(pattern.z<-4.5){
    // Per-leaf age/exposure encoded in pattern.z in [-5.4, -4.6]
    float leafAge=clamp((pattern.z+5.4)/.8,0.,1.);
    vec3 shadeLeaf=vec3(.028,.082,.020);
    vec3 midLeaf=vec3(.078,.154,.026);
    vec3 youngLeaf=vec3(.158,.224,.039);
    float lf=clamp(leafAge*.68+f*.26+fieldPatch*.14-.04,0.,1.);
    pigment=mix(mix(shadeLeaf,midLeaf,smoothstep(0.,.55,lf)),youngLeaf,smoothstep(.45,1.,lf));
   }
   else if(pattern.z<-3.5)pigment=mix(vec3(.103,.051,.024),vec3(.217,.136,.069),f);
   else if(pattern.z<-2.5){
    // Wine grape per-berry ripeness in pattern.x, inter-berry AO in pattern.y
    float ripe=pattern.x;
    float occ=pattern.y;
    vec3 midnight=vec3(.018,.014,.048);
    vec3 plum=vec3(.068,.018,.072);
    vec3 claret=vec3(.132,.024,.048);
    float spread=clamp(ripe*.80+f*.20,0.,1.);
    pigment=mix(mix(midnight,plum,smoothstep(0.,.58,spread)),claret,smoothstep(.56,1.,spread));
    pigment*=occ;
   }
   else if(pattern.z<-.5){
    if(amber){
     // Burnished honey-gold ripe wheat ear: rich sunlit amber above stalks without bleaching white
     float earTone=clamp((pattern.w-.78)/.40,0.,1.);
     float mixGold=clamp(earTone*.55+f*.26+fieldPatch*.22,0.,1.);
     pigment=mix(vec3(.455,.265,.046),vec3(.695,.475,.096),mixGold);
    }else{
     // Delicate cornflower / sky-blue flax blossom
     pigment=mix(vec3(.175,.275,.665),vec3(.265,.375,.795),f);
    }
   }else{
    // Grain/flax culm stem with subtle root-to-neck warmth
    if(amber)pigment=mix(vec3(.245,.168,.038),pigment*.84,smoothstep(.05,.82,position.z));
    else pigment=mix(vec3(.062,.108,.034),pigment*.88,smoothstep(.05,.85,position.z));
   }
  #endif
  vec3 n=normalize(vec3(mat2(c,s,-s,c)*nLocal.xy,nLocal.z));
  vec3 viewDir=normalize(eyePoint()-p);
  float ndl=max(0.,dot(n,sun));
  float wrapNdl=max(0.,dot(n,sun)*.65+.35);
  vec3 skydome=vec3(.49,.54,.62)*mix(vec3(1.),vec3(.36,.42,.62),twilight)+solar*(.18+.32*(vine?wrapNdl:ndl));
  float shade=(.52+.74*clamp(position.z,0.,1.2))*(.964+.166*wave);
  if(vine&&pattern.z<-3.5)shade=.511+.587*max(0.,position.z);
  float backlit=pow(max(0.,dot(viewDir,-sun)),2.4);
  float fresnel=pow(1.-clamp(abs(dot(n,viewDir)),0.,1.),2.1);
  float shadow=groveShadow(anchor.xyz);
  if(vine&&pattern.z<-2.5&&pattern.z>-3.5){
   // Grape berry shading: powdery waxy bloom Fresnel + crisp soft sun glint + ruby rim glow
   vec3 h=normalize(viewDir+sun);
   float occ=pattern.y;
   float bloom=fresnel*(.42+.58*max(0.,n.z))*occ;
   float skyLum=clamp((skydome.r+skydome.g+skydome.b)*.333,0.,1.4);
   float spec=pow(max(0.,dot(n,h)),16.)*occ;
   colour=pigment*skydome*shade*pattern.w*shadow;
   colour+=vec3(.135,.165,.245)*bloom*skyLum*shadow;
   colour+=solar*vec3(.16,.18,.24)*spec*shadow;
   colour+=solar*vec3(.085,.016,.028)*backlit*fresnel*occ*shadow;
  }else{
   colour=pigment*skydome*shade*pattern.w*shadow;
   if(amber){
    // Sunlit golden rim & translucency on ripe barley
    colour+=solar*vec3(.24,.15,.025)*backlit*smoothstep(.25,1.0,position.z)*shadow;
   }else if(vine){
    // Warm sunlit emerald-chartreuse translucency through overlapping vine leaves
    float leafTrans=backlit*(.32+.68*smoothstep(.15,.95,position.z));
    colour+=solar*vec3(.075,.125,.016)*leafTrans*shadow;
   }
  }
  #ifdef EARS
   shape=vec4(pattern.xy,pattern.z,k);
   if(pattern.z< -3.5&&pattern.z> -4.5)shape.xy=vec2(p.x+p.y*.473,p.z*.543)*1.397;
   sheen=vec3(backlit*shadow,fresnel,clamp(position.z,0.,1.2));
  #else
   vec2 uv=pattern.xy;
   if(vine&&mod(cardIdx,2.)>.5)uv.x=1.-uv.x;
   shape=vec4((vec2(mod(k,4.),floor(k*.25))+uv)*.25,k,f);
   sheen=vec3(pattern.y,mod(cardIdx,2.),f);
  #endif
  fade=scales.w;
  mist=haze(p);
  gl_Position=projectWorld(p);
 }
`;

export const cropStalkFragment=`
 uniform sampler2D groveMasks,groveRelief;
 uniform float twilight;
 varying vec3 colour,sheen;
 varying vec4 shape;
 varying float mist,fade;
 void main(){
  float alpha=fade;
  if(alpha<.004)discard;
  vec3 c=colour;
  #ifdef EARS
   if(shape.z< -4.5&&shape.z> -5.5){
    // Broad 5-lobed grape leaf: palmate veins, subtle organic lamina texture,
    // sun-warmed margins and pale matte-sage underside.
    vec2 p=shape.xy;
    float ax=abs(p.x);
    float py=max(0.,p.y+.06);
    float vMid=ax;
    float vLat1=abs(ax-.92*py)*.73;
    float vLat2=abs(ax-2.35*max(0.,p.y+.12))*.39;
    float veinDist=min(vMid,min(vLat1,vLat2));
    float veinMask=(1.-smoothstep(.006,.032,veinDist))*smoothstep(.98,.12,length(p));
    vec4 rel=texture2D(groveRelief,p*.28+vec2(.17,.31));
    float leafAge=clamp((shape.z+5.4)/.8,0.,1.);
    // Darker recessed tissue near petiole hub, warmer sunlit outer lobe tips
    float hubOcc=.82+.22*smoothstep(.05,.55,length(p));
    c*=hubOcc*(.74+.44*rel.g+.16*(rel.r-.5));
    // Warm pale yellow-green palmate veins
    c=mix(c,c*vec3(1.22,1.28,.88)+vec3(.018,.024,.004)*(1.-.88*twilight),veinMask*.46);
    // Subtle sun-kissed warm olive/amber margin on upper sunlit leaves
    float rim=smoothstep(.58,.96,length(p));
    c+=vec3(.026,.022,.003)*rim*(.35+.65*leafAge)*(1.-.9*twilight);
    // Real vine leaves have a slightly paler, cooler dusty-sage underside
    if(!gl_FrontFacing){
     c=mix(c,c*vec3(.90,1.03,.95)+vec3(.016,.022,.014)*(1.-.85*twilight),.42);
    }
   }else if(shape.z< -3.5&&shape.z> -4.5){
    vec4 grain=texture2D(groveRelief,shape.xy);
    c*=.279+1.187*grain.r+.316*grain.a;
   }else if(shape.z< -2.5&&shape.z> -3.5){
    // Subtle skin & powdery bloom variation across berries
    float skin=texture2D(groveRelief,shape.xy*2.3+vec2(.41,.19)).g;
    c*=.92+.16*skin;
   }else if(shape.z<-.5&&shape.z>-2.5){
    if(shape.w<5.5){
     // Curved braided bearded wheat/barley ear with plump grain ranks and golden awns
     float v=shape.y;
     float u=shape.x*2.-1.;
     // Gentle parabolic nod/curve of the ear spine inside the card
     float spine=.20*v*v;
     float sx=u-spine;
     float ax=abs(sx);
     // Plump braided grain body over v in [0, 0.72]
     float t=v/.72;
     float rank=fract(t*6.2-ax*.58+step(0.,sx)*.5);
     float kernel=sin(clamp(rank,0.,1.)*3.14159);
     float baseTaper=smoothstep(0.,.14,t);
     float tipTaper=1.-.64*pow(max(t-.24,0.)/.76,1.65);
     float headW=(.60+.24*kernel)*baseTaper*tipTaper;
     float headMask=(1.-smoothstep(headW-.07,headW+.03,ax))*step(v,.74);
     // Slender golden awns/bristles extending from upper kernels (v in 0.42..1.0)
     float awnSpan=smoothstep(.40,.54,v)*(1.-smoothstep(.88,1.,v));
     float fanW=.68*(1.-.42*smoothstep(.55,1.,v));
     float strand=abs(sin((sx*4.6-v*.62)*3.14159));
     float awnMask=smoothstep(.68,.90,strand)*awnSpan*(1.-smoothstep(fanW-.08,fanW+.04,ax));
     float shapeMask=max(headMask,awnMask*.92);
     alpha*=shapeMask;
     if(alpha<.04)discard;
     // Rich golden kernel relief: dark amber chaff groove + sunlit honey belly
     float groove=smoothstep(.04,.16,ax);
     float chaff=.68+.46*kernel;
     vec3 headCol=c*chaff*(.78+.24*groove)*(.88+.26*t);
     // Sunlit spun-gold awns catching warm light
     vec3 awnCol=c*mix(vec3(1.22,1.16,.94),vec3(1.06,1.05,1.02),twilight)+vec3(.045,.028,.004)*(1.-.9*twilight);
     c=mix(awnCol,headCol,smoothstep(.15,.7,headMask));
    }else{
     // Compact 1:1 5-petal flax blossom positioned cleanly near the stem tip
     vec2 s=vec2((shape.x-.5)*2.15,(shape.y-.23)*4.1);
     float r=length(s);
     float ang=atan(s.y,s.x);
     float petal=.74+.24*cos(5.*ang);
     float mask=1.-smoothstep(petal-.08,petal+.04,r);
     alpha*=mask;
     if(alpha<.04)discard;
     // Pale luminous throat, sky-blue petals with faint veining, warm amber center
     float vein=.94+.08*cos(10.*ang);
     vec3 petalCol=c*vein*(1.08-.24*r);
     vec3 flaxNight=mix(vec3(1.),vec3(.20,.26,.40),twilight);
     vec3 throat=mix(vec3(.52,.58,.86)*flaxNight,petalCol,smoothstep(.18,.44,r));
     c=mix(vec3(.64,.43,.10)*flaxNight,throat,smoothstep(.11,.24,r));
    }
   }
  #else
   bool vine=shape.z<2.;
   float a=texture2D(groveMasks,shape.xy,vine?-1.08:0.).r;
   alpha*=vine?smoothstep(.144,.325,a):smoothstep(.036,.152,a);
   if(alpha<.01)discard;
   if(vine){
    // Multi-tone layered foliage: darker mask leaves sit cooler/deeper in shadow,
    // brighter outer leaves catch warm sunlit vine-green & subtle relief texture.
    float h=sheen.x;
    float outer=sheen.y;
    float grain=texture2D(groveRelief,shape.xy*6.4).g;
    float depthShade=.56+.68*a;
    vec3 coolShadow=c*vec3(.78,.92,.88);
    vec3 warmSun=c*mix(vec3(1.18,1.14,.84),vec3(1.02,1.04,1.),twilight)+vec3(.012,.016,.002)*(1.-.9*twilight);
    c=mix(coolShadow,warmSun,smoothstep(.38,.88,a)*.68+outer*.20+h*.14);
    c*=depthShade*(.84+.30*grain)*(.76+.32*h);
   }else if(shape.z<5.5){
    // Barley/wheat base field cards: warm root-to-tip depth gradient harmonized
    // with near-range ripe ears so the 14m LOD transition has zero pop.
    float h=sheen.x;
    float rootShade=.62+.46*smoothstep(.04,.78,h);
    vec3 baseCol=c*vec3(.86,.82,.70)*rootShade;
    vec3 tipCol=c*mix(vec3(1.12,1.02,.76),vec3(.98,.98,.96),twilight)*(.84+.48*a);
    c=mix(baseCol,tipCol,smoothstep(.28,.84,h));
    // Warm sunlit honey-gold glint on seed tips matching near-range ears
    float earTip=smoothstep(.66,.92,a)*smoothstep(.50,.86,h);
    c=mix(c,c*mix(vec3(1.18,1.06,.82),vec3(1.06,1.04,1.02),twilight)+vec3(.025,.015,.002)*(1.-.9*twilight),earTip*.62);
   }else{
    // Flax base cards: layered sage stalks + crisp sky-blue flower specks
    float h=sheen.x;
    c*=(.72+.36*smoothstep(.05,.82,h))*(.78+.64*a);
    if(a>.717)c=mix(c,vec3(.20,.30,.68)*mix(vec3(1.),vec3(.22,.28,.44),twilight),smoothstep(.717,.88,a));
   }
  #endif
  gl_FragColor=vec4(mix(c,vec3(.853,.898,.985),mist),alpha);
 }
`;
