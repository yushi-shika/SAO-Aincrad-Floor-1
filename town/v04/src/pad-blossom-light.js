// Per-pixel botanical shading enhancement for Typha seedheads, Nymphaea
// floating pads and water-lily blossoms. Zero additional samplers, textures
// or draw calls; all other littoral flora keep their exact original shader path.
import {lakeVertex,lakeFragment} from './lacustrine-light.js';

function replaceExact(src,anchor,replacement,label){
 if(!src.includes(anchor))throw new Error('pad-blossom-light: missing anchor '+label);
 return src.replace(anchor,replacement);
}

const VERT_VARYINGS=`varying vec3 pigment,mark,point;
varying vec4 surfaceInfo;
varying vec2 fadeRange;
varying vec3 pbNorm,pbBase,pbEye;
varying vec4 pbData;`;

const VERT_PAD_SHAPE=` if(style==5.){
  float r=length(pattern.xy);
  float stem=bank.w*8.9+pattern.y*4.87+pattern.x*3.6;
  float aspect=.852+.246*age;
  q.y*=aspect;
  q.x*=1.+r*(.026*sin(stem*1.32)+.036*cos(pattern.y*5.2+phase));
  // Smooth fleshy lamina undulation that settles cleanly to the water at the
  // rolled meniscus rim (r=1) while tilting the vertex normal analytically.
  float inner=smoothstep(1.,.86,r);
  float s1=sin(stem),c1=cos(stem),s2=sin(1.75*stem+.7),c2=cos(1.75*stem+.7);
  float amp=r*inner;
  q.z+=(.0010+.0022*age)*inner+amp*(.0038*s1+.0024*c2);
  float dStem=.0038*c1-.0042*s2;
  vec2 grad=amp*dStem*vec2(3.6,4.87)/max(vec2(.06),.18*habit.x*vec2(1.,aspect));
  n.xy-=grad*n.z;
 }else if(style==6.){
  float bud=smoothstep(.739,.993,bank.w);
  float rxy=length(q.xy);
  q.z+=rxy*bud*.74;
  float sc=1.-.57*bud;
  q.xy*=sc;
  if(bud>.001&&rxy>.0005){
   vec2 rd=q.xy/(rxy*sc);
   float nr=dot(n.xy,rd);
   n.xy+=rd*((nr-.74*bud*n.z)/max(.2,sc)-nr);
  }
 }else if(style==7.){`;

const VERT_OUTPUT=` float hz=haze(p);
 float pbKind=0.;
 if(style==1.&&(m==2.||m==3.))pbKind=1.;
 else if(style==5.)pbKind=2.;
 else if(style==6.)pbKind=3.;
 vec3 pbCol=tint*tint;
 if(pbKind==1.){
  vec3 mature=mix(vec3(.82,.91,.86),vec3(1.10,1.04,.90),age);
  if(site==1.)mature*=vec3(.86,.93,1.03);
  if(site==2.)mature*=vec3(1.00,1.01,.94);
  pbCol*=mature;
 }else if(pbKind==2.){
  pbCol*=mix(vec3(.64,.88,1.06),vec3(1.06,.99,.80),age);
  if(site==1.)pbCol*=vec3(.80,.89,.95);
 }else if(pbKind==3.&&m==4.){
  vec3 petal=site==1.?vec3(1.,.70,.22):site==2.?vec3(1.,.992,.91):vec3(1.,.78,.82);
  pbCol=mix(pbCol*vec3(.96,.46,.76),petal,smoothstep(.08,.76,age));
 }
 pbNorm=n;
 pbBase=pbCol;
 pbEye=eyePoint()-p;
 pbData=vec4(pbKind*(mirrorHeight>=0.?-1.:1.),hz,p.z-max(root.z,habit.w),bank.w);
 mark=pattern;
 point=p;
 surfaceInfo=vec4(age,phase,1.-smoothstep(6.,29.,d),site);
 fadeRange=fade;
 pigment=mix(rgb,vec3(.853,.898,.985),hz);
 gl_Position=projectWorld(p);`;

const FRAG_HEADER=`uniform highp sampler3D wearTex;
uniform vec3 sun,solar;
uniform float twilight;
varying vec3 pigment,mark,point;
varying vec4 surfaceInfo;
varying vec2 fadeRange;
varying vec3 pbNorm,pbBase,pbEye;
varying vec4 pbData;`;

const FRAG_BRANCH=` float pbKind=abs(pbData.x);
 if(pbKind>.5){
  vec3 N=normalize(pbNorm);
  bool frontFace=gl_FrontFacing!=(pbData.x<0.);
  if(!frontFace)N=-N;
  vec3 V=normalize(pbEye);
  float u=mark.x,v=mark.y,m=mark.z;
  float age=surfaceInfo.x,seed=surfaceInfo.y,close=surfaceInfo.z,site=surfaceInfo.w;
  float night=clamp(twilight,0.,1.);
  float day=1.-.85*night;
  float fleck=texture(wearTex,point*vec3(2.15,2.05,1.65)+seed).r;
  float grit=texture(wearTex,point*vec3(7.4,8.1,6.3)+seed*.37).r;
  float ndl=dot(N,sun);
  float ndv=max(0.,dot(N,V));
  vec3 H=normalize(sun+V);
  float ndh=max(0.,dot(N,H));
  vec3 skyCol=vec3(.46,.54,.64)*mix(vec3(1.),vec3(.38,.46,.68),night);
  vec3 waterBounce=vec3(.16,.24,.27)*mix(vec3(1.),vec3(.28,.36,.55),night);
  vec3 lit=pbBase;

  if(pbKind<1.5){
   // Typha female velvety spadix (m==2) and slender withered male spike (m==3).
   if(m<2.5){
    // Cylindrical micro-floret grain & subtle axial/ringed seed-head variation.
    float ring=sin(v*78.+fleck*4.2+seed)*.5+.5;
    float fine=texture(wearTex,point*vec3(18.,18.,24.)+seed*.5).r;
    float bump=(fine-.5)*.22+(ring-.5)*.08;
    float cNdl=clamp(ndl+bump*close,-1.,1.);
    // Directional wrap diffuse: clear cylindrical terminator + soft velvet roll-off.
    float wrap=clamp((cNdl+.16)/1.16,0.,1.);
    float direct=max(0.,cNdl);
    float endShade=smoothstep(0.,.14,v)*(1.-.26*smoothstep(.84,1.,v));
    vec3 col=pbBase*(.66+.34*endShade);
    col*=.76+.28*fleck+.24*grit+.10*ring*close;
    // Mature late-season cottony fluff flecks breaking up uniform brown bars.
    float fluff=smoothstep(.66,.86,fleck+.28*(grit-.5))*smoothstep(.58,.96,age)*smoothstep(.15,.85,v)*close;
    col=mix(col,vec3(.52,.45,.34),fluff*.45);
    vec3 hemi=mix(waterBounce,skyCol,.5+.5*N.z)*(.78+.22*endShade);
    vec3 key=solar*(.05+.56*direct+.26*wrap);
    // Grazing velvet fuzz rim bloom on the sunlit contour.
    float velvet=pow(1.-ndv,2.5)*(.22+.78*wrap)*day;
    vec3 fuzz=vec3(.34,.22,.12)*solar*velvet;
    lit=col*(hemi+key)+fuzz;
   }else{
    // Slender dry straw-buff male staminate tip with warm rim backlighting.
    float wrap=clamp((ndl+.25)/1.25,0.,1.);
    float back=pow(max(0.,dot(-V,sun)),3.2)*day;
    vec3 col=pbBase*(.78+.34*grit);
    vec3 hemi=mix(waterBounce,skyCol,.5+.5*N.z);
    lit=col*(hemi+solar*(.10+.68*wrap+.32*back));
   }
  }else if(pbKind<2.5){
   // Floating Nymphaea lily pad: palmate forked veins, fleshy cuticle sheen,
   // subtle bronzed margin, wet meniscus lip and grazing Fresnel sky reflection.
   float r=length(mark.xy);
   float ang=atan(v,u);
   float warp=.36*(fleck-.5)+.14*sin(seed+3.4*r);
   float pArg=6.*ang+warp;
   float sArg=12.*ang+warp*1.7+.7*r;
   float aaP=fwidth(pArg),aaS=fwidth(sArg);
   float v1=1.-smoothstep(.05,.18+min(.55,aaP),abs(sin(pArg)));
   float v2=1.-smoothstep(.04,.16+min(.55,aaS),abs(sin(sArg)));
   float primary=v1*smoothstep(.06,.16,r)*(1.-smoothstep(.55,.90,r))*(1.-smoothstep(.35,1.2,aaP));
   float forked=v2*smoothstep(.34,.52,r)*(1.-smoothstep(.74,.93,r))*(1.-smoothstep(.35,1.2,aaS));
   float veins=clamp(primary+.55*forked,0.,1.)*close;

   // Analytical micro-normal perturbation along vein ribs & cellular cuticle.
   vec2 radDir=r>.001?mark.xy/r:vec2(1.,0.);
   vec2 tanDir=vec2(-radDir.y,radDir.x);
   float veinSlope=(cos(pArg)*primary*.09+cos(sArg)*forked*.05);
   vec2 micro=(tanDir*veinSlope+radDir*(grit-.5)*.08+tanDir*(fleck-.5)*.06)*close;
   vec3 Np=normalize(N+vec3(micro,0.));

   float pNdl=max(0.,dot(Np,sun));
   float pWrap=clamp((dot(Np,sun)+.14)/1.14,0.,1.);
   float pNdv=max(0.,dot(Np,V));
   float pNdh=max(0.,dot(Np,H));

   // Botanical pigment: darker petiole dimple, rich olive interior, subtle
   // reddish-bronze margin blush, wet darkened rolled rim, aged spots only when old.
   float dimple=1.-smoothstep(.0,.16,r);
   float margin=smoothstep(.76,.955,r);
   float wetRim=smoothstep(.945,1.,r);
   vec3 col=pbBase*(.74+.28*fleck+.16*grit);
   col*=1.-.18*dimple;
   col=mix(col,col*vec3(1.16,1.22,.82)+vec3(.024,.030,.008),veins*.58);
   vec3 bronze=vec3(.24,.13,.065)*(.72+.48*fleck);
   float blush=margin*(.24+.48*age)*(.55+.45*fleck);
   col=mix(col,bronze,clamp(blush,0.,.52));
   float rust=smoothstep(.58,.78,fleck+.24*(grit-.5))*smoothstep(.52,.95,age)*(1.-wetRim);
   col=mix(col,vec3(.27,.15,.045)*(.7+.5*grit),rust*.55*close);
   col*=1.-.30*wetRim;

   // Fleshy subsurface translucency + hemisphere sky + dual-lobe waxy specular + Fresnel sky.
   vec3 hemi=mix(waterBounce*.85,skyCol,.42+.58*max(0.,Np.z));
   vec3 key=solar*(.04+.70*pNdl+.12*pWrap);
   float sss=pow(max(0.,dot(-V,sun)),3.0)*(.35+.65*(1.-.4*r))*(1.-.6*wetRim)*day;
   vec3 trans=vec3(.22,.32,.05)*solar*sss;
   float fresnel=(.028+.24*pow(1.-pNdv,4.2))*(.72+.28*wetRim);
   float satin=pow(pNdh,26.)*(.075+.04*veins);
   float wetSpec=pow(pNdh,96.)*(.09+.14*wetRim+.07*smoothstep(.58,.82,fleck)*close);
   vec3 skyRef=mix(vec3(.50,.66,.78),vec3(.14,.20,.34),night)*fresnel*(.55+.45*max(0.,Np.z));
   lit=col*(hemi+key)+trans+skyRef+solar*(satin+wetSpec)*day;
  }else{
   // Water-lily blossom: olive-bronze sepals (m==1), translucent cupped petals
   // (m==4), and golden-amber stamen crown / stigmatic disc (m==8).
   if(m<1.5){
    // Waxy green-bronze sepals cradling the blossom on the water.
    float wrap=clamp((ndl+.15)/1.15,0.,1.);
    float sSpec=pow(ndh,48.)*.11*day;
    vec3 col=mix(pbBase,pbBase*vec3(1.18,.78,.56),smoothstep(.38,.95,v)*(.45+.4*fleck));
    col*=.80+.26*fleck+.16*grit;
    vec3 hemi=mix(waterBounce,skyCol,.45+.55*max(0.,N.z));
    lit=col*(hemi+solar*(.04+.66*max(0.,ndl)+.16*wrap))+solar*sSpec;
   }else if(m<4.5){
    // Sculpted, silky, translucent water-lily petals.
    float strandArg=u*20.+v*2.4+fleck*.7;
    float strandAA=1.-smoothstep(.08,.48,fwidth(strandArg));
    float ribs=sin(strandArg)*strandAA*close;
    float centerCrease=smoothstep(.0,.55,abs(u));
    // Subtle corolla cavity occlusion near petal attachment + warm golden stamen bounce.
    float cavity=.68+.32*smoothstep(.04,.52,v);
    float throatGlow=(1.-smoothstep(.04,.50,v))*(.42+.58*smoothstep(.0,.35,solar.g))*day;
    float rimSoft=smoothstep(.55,.98,abs(u));
    vec3 col=pbBase*(.90+.12*v+.045*ribs+.05*fleck+.06*rimSoft);
    // Subtle deeper blush toward petal tips on pink flowers; crisp ivory on white.
    if(site<.5)col=mix(col,col*vec3(1.03,.86,.90),smoothstep(.45,.98,v)*.35);
    float direct=max(0.,ndl);
    float wrap=clamp((ndl+.16)/1.16,0.,1.);
    // True through-petal subsurface transmission (backlit + wrap-through glow).
    float backSun=pow(max(0.,dot(-V,sun)),2.8);
    float through=max(0.,dot(-N,sun))*.38+backSun*.46;
    vec3 sssTint=col*vec3(1.08,.96,.80);
    vec3 hemi=mix(waterBounce*.95,skyCol,.38+.62*max(0.,N.z))*cavity;
    vec3 key=solar*(.04+.62*direct+.18*wrap)*(.76+.24*cavity);
    vec3 sss=sssTint*solar*through*(.45+.55*centerCrease)*day;
    vec3 stamenBounce=vec3(.24,.16,.025)*throatGlow;
    float silky=pow(ndh,34.)*.095*day;
    float rimSheen=pow(1.-ndv,3.4)*.07*day;
    lit=col*(hemi+key)+sss+stamenBounce+solar*silky+skyCol*rimSheen;
   }else{
    // Golden pollen stamens & warm saffron-amber stigmatic disc.
    float wrap=clamp((ndl+.24)/1.24,0.,1.);
    float pollen=.82+.32*grit+.14*fleck;
    vec3 col=pbBase*pollen;
    // Richer burnt-saffron base shading transitioning to luminous anther tips.
    col=mix(col*vec3(.92,.68,.42),col*vec3(1.08,1.04,.82),smoothstep(.15,.88,v));
    vec3 hemi=mix(waterBounce,skyCol,.45+.55*max(0.,N.z));
    float back=pow(max(0.,dot(-V,sun)),3.)*.28*day;
    lit=col*(hemi+solar*(.06+.64*max(0.,ndl)+.24*wrap+.26*back));
   }
  }
  c=mix(lit,vec3(.853,.898,.985),pbData.y);
  gl_FragColor=vec4(c,.99);
  return;
 }
`;

export function patchLakeVertex(src=lakeVertex){
 let out=replaceExact(
  src,
  `varying vec3 pigment,mark,point;\nvarying vec4 surfaceInfo;\nvarying vec2 fadeRange;`,
  VERT_VARYINGS,
  'vertex varyings'
 );
 out=replaceExact(
  out,
  ` if(style==5.){\n  float r=length(pattern.xy);\n  float stem=bank.w*8.9+pattern.y*4.87+pattern.x*3.6;\n  q.y*=.852+.246*age;\n  q.x*=1.+r*(.037*sin(stem*1.44)+.054*cos(pattern.y*7.+phase));\n  q.z+=.003+.008*age+.009*r*sin(stem)+.014*r*r*cos(3.1*stem);\n }else if(style==6.){\n  // Later flowers open flat above the water. Younger ones are cupped,\n  // with the same petal bases and a visible stalk at each stage.\n  float bud=smoothstep(.739,.993,bank.w);\n  q.z+=length(q.xy)*bud*.74;\n  q.xy*=1.-.57*bud;\n }else if(style==7.){`,
  VERT_PAD_SHAPE,
  'vertex pad/bloom deformation'
 );
 out=replaceExact(
  out,
  ` mark=pattern;\n point=p;\n surfaceInfo=vec4(age,phase,1.-smoothstep(6.,29.,d),site);\n fadeRange=fade;\n pigment=mix(rgb,vec3(.853,.898,.985),haze(p));\n gl_Position=projectWorld(p);`,
  VERT_OUTPUT,
  'vertex output'
 );
 return out;
}

export function patchLakeFragment(src=lakeFragment){
 let out=replaceExact(
  src,
  `uniform highp sampler3D wearTex;\nvarying vec3 pigment,mark,point;\nvarying vec4 surfaceInfo;\nvarying vec2 fadeRange;`,
  FRAG_HEADER,
  'fragment header'
 );
 out=replaceExact(
  out,
  ` vec3 c=pigment;\n`,
  ` vec3 c=pigment;\n`+FRAG_BRANCH,
  'fragment branch'
 );
 return out;
}

export const padBlossomVertex=patchLakeVertex(lakeVertex);
export const padBlossomFragment=patchLakeFragment(lakeFragment);
