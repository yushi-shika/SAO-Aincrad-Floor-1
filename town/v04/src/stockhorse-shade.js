// Living surfaces of the relay and paddock horses. No texture units: the
// only lookup is the wear volume the yard shader already binds (and the
// host's skyRadiance on the wet cornea under YARD_FINISH). None of the
// mason's or joiner's scans may reach a coat, so these five finishes never
// enter dressFace().
//   0 short coat   1 mane, forelock and tail   2 hoof horn
//   3 bare skin of the muzzle, lips and lids   4 the wet surface of an eye
// Requires grain(), sat(), sq(), sun and solar from the host fragment.
import {stockhorseCoat} from './stockhorse-coat.js';
export const stockhorseParts={hide:0,horsehair:1,hoofhorn:2,muzzle:3,eyewet:4};
export const stockhorseShade=stockhorseCoat+`
vec3 stockhorseLit(float part,vec3 color,vec3 n,vec3 face,vec3 eye,vec3 p,float ao,float sunlit,float fade,float d){
 float near=fade*(1.-smoothstep(6.,28.,d));
 vec3 N=horseSmoothNormal(n,face,eye);
 vec3 q=horseRestDir(n);
 float night=horseNight(solar);
 float dusk=horseDusk();
 float nv=clamp(dot(N,eye),.02,1.),nl=dot(N,sun);
 vec3 H=normalize(eye+sun+vec3(1.e-6));
 float nh=sat(dot(N,H));
 vec3 amb=horseHemisphere(N,sun,ao,night,dusk);
 float lee=smoothstep(-.14,.06,nl);
 vec3 direct=solar*mix(.036,1.,sunlit)*lee;
 float rim=1.-nv;
 vec3 base=color,spec=vec3(0.);
 float wrap=.0;
 if(part<.5){
  // Skin-locked coat grain via rest-pose smooth normal q: zero sliding when
  // flanks breathe, ears swivel, or the head chews and turns.
  float dapple=grain(q*.34+vec3(.17,.43,.29));
  float lie=grain(q*.92+vec3(.61,.19,.73));
  float hair=grain(q*vec3(2.85,2.85,1.05)+vec3(.31,.77,.53)+(lie-.5)*.08);
  float dark,pale;
  base=horseCoatPalette(color,N,dapple,lie,hair,near,fade,dark,pale);
  vec3 T=horseCoatTangent(N);
  vec3 B=normalize(cross(N,T)+vec3(1.e-6));
  vec3 Tw=normalize(T+B*(.24*(lie-.5)));
  vec3 Nc=normalize(N+near*(Tw*(.042*(hair-.5))+B*(.058*(lie-.5))));
  float th=dot(Tw,H),s1=th+(.085+.095*(lie-.5)),s2=th-.13;
  float nhc=sat(dot(Nc,H));
  // Dual-lobe anisotropic coat lustre hugging muscle contours.
  float aniso1=pow(sat(1.-s1*s1),7.)*pow(nhc,mix(11.,22.,dark));
  float aniso2=pow(sat(1.-s2*s2),4.5)*pow(nhc,mix(5.,9.,dark));
  float sheenGate=smoothstep(-.08,.28,nl)*(1.-.82*night);
  vec3 coatSheen=direct*sheenGate*(
   aniso1*(.115+.145*dark)*(1.-.42*pale)+
   aniso2*(.068+.082*dark)*sqrt(max(base,vec3(.015)))*(1.-.58*pale)
  );
  // Subtle sky sheen across upward-curving muscle crests (croup, shoulder, neck).
  float crest=smoothstep(-.05,.68,Nc.z)*(.35+.65*ao);
  float skyRefl=pow(sat(reflect(-eye,Nc).z*.5+.5),2.5);
  vec3 skySheen=amb*crest*skyRefl*(.038+.062*dark)*(1.-.55*pale)*(1.-.62*night);
  // Crisp sunlit hair-tip backlight only where the sun actually back/side-lights;
  // elsewhere gently deepen the turning edge so white horses hold a solid silhouette.
  float backSun=pow(sat(.32-.68*dot(eye,sun)),2.)*smoothstep(-.28,.42,nl)*sunlit*(1.-night);
  vec3 rimHair=direct*backSun*rim*rim*mix(.14,.055,pale)*mix(sqrt(max(base,vec3(.02))),vec3(1.,.95,.86),.45);
  float contour=mix(1.,1.-(.14+.16*pale)*rim*rim,1.-.55*backSun);
  vec3 edgeTint=mix(vec3(1.),vec3(.93,.95,1.01),pale*rim*rim*(1.-.5*backSun));
  base*=contour*edgeTint;
  // Sculpted core shadow and subtle warm organic terminator.
  float core=1.-.11*exp(-sq((nl+.18)/.28))*(1.-.6*night);
  amb*=core;
  float term=exp(-sq((nl-.03)/.22))*sunlit*(1.-night);
  vec3 subsurf=base*vec3(1.12,.58,.30)*solar*(.075*(1.-.45*pale))*term;
  spec=coatSheen+skySheen+rimHair+subsurf;
  wrap=.05;
 }else if(part<1.5){
  // Long strands hang with gravity. Sample grain in skin-locked rest normal
  // space so strands never swim across a swinging tail or turning neck.
  vec3 t=horseCoatTangent(N);
  float lock=grain(q*vec3(.75,.75,.22)+vec3(.13,.47,.29))-.5;
  float strand=grain(q*vec3(2.15,2.15,.45)+vec3(.41,.17,.63)+lock*.12)-.5;
  base*=1.+near*(.28*strand+.19*lock)+.09*fade*lock;
  float th=dot(t,H),shift=th+.11*strand,shift2=th-.12;
  float ring1=pow(sat(1.-shift*shift),22.);
  float ring2=pow(sat(1.-shift2*shift2),9.);
  spec=direct*(1.-.78*night)*smoothstep(-.18,.25,nl)*(
   ring1*(.07+.065*sat(.5+strand))+
   ring2*.045*sqrt(max(base,vec3(.015)))
  )+amb*ao*.022*rim*rim*(1.-.5*night);
  wrap=.22;
 }else if(part<2.5){
  // Hooves stay planted: vertical tubules from rest normal, growth rings from z.
  float tubule=grain(vec3(q.xy*1.45,p.z*.85))-.5;
  float ringed=grain(vec3(q.xy*.25,p.z*5.2+.17))-.5;
  base*=1.+near*(.16*tubule+.12*ringed);
  spec=direct*(1.-.75*night)*pow(nh,38.)*.15*(1.+near*tubule)*smoothstep(-.05,.25,nl)+
   amb*ao*(.018+.05*sq(sq(rim)))*(1.-.6*night);
 }else if(part<3.5){
  // Bare muzzle skin (also shared by boatyard counter fish fins/jaw).
  float pore=grain(q*1.35+vec3(.23,.51,.19))-.5;
  base*=1.+near*.085*pore;
  float mTerm=exp(-sq((nl-.03)/.22))*sunlit*(1.-night);
  spec=direct*(1.-.78*night)*pow(nh,38.)*.16*(1.+near*pore)*smoothstep(-.05,.25,nl)+
   amb*ao*(.018+.055*sq(sq(rim)))*(1.-.65*night)+
   base*vec3(1.05,.60,.42)*solar*.045*mTerm;
  wrap=.06;
 }else{
  // Wet cornea: crisp daytime catchlight and real sky reflection; strictly
  // dimmed at night so eyes never glow in the dark.
  float dayVis=(1.-night)*(.30+.70*smoothstep(.16,.68,dot(solar,vec3(.3,.58,.12))));
  vec3 R=reflect(-eye,N);
  float fres=.028+.42*sq(sq(rim))*rim;
  vec3 dome=horseCorneaSky(R,ao,dayVis,dusk);
  float shoulder=mix(1.,.27,smoothstep(5.,26.,d));
  float sunPeak=pow(nh,280.)*3.8*shoulder*dayVis+pow(nh,24.)*.032*dayVis+pow(nh,180.)*.22*(1.-dayVis);
  spec=direct*sunPeak*smoothstep(-.04,.22,nl)+dome*fres*(.42+.58*sunlit);
  base*=.58;
 }
 float diffuse=sat((nl+wrap)/(1.+wrap));
 vec3 bounce=amb*ao+vec3(.036,.026,.018)*(1.-ao)*(1.-.8*night);
 return base*(bounce+direct*(.94*diffuse+.018))+spec;
}
`;
