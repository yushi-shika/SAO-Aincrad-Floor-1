// Tinned churns and cut cheese share the yard finish and lamp pass.
export const dairyShade=`
// A drop of milk cradled by two barley stems, pressed into both wax and
// engraved metal. Coordinates follow the die, including on curved churns.
float creameryDie(vec2 p, float shape){
 float x=abs(p.x),y=p.y;
 // A round base and two tangent flanks meet at the tip, leaving a small
 // rounded land so the die won't fill in at the size of the little churn.
 float axis=y+.067;
 float drop=axis<.115?length(vec2(x,axis))-.235:.873*x+.488*axis-.235;
 drop=max(drop,y-.38);
 float glint=length((p-vec2(-.110,-.114))*vec2(1.,.69))-.046;
 float trace=abs(length(vec2(x,y-.035))-.561)-.023;
 trace=max(trace,y-.062);
 float grainD=1.;
 // Three pairs of tapering seeds, tilted around the bowl.
 for(int i=0;i<3;i++){
  float a=float(i)*.52-.535;
  vec2 t=vec2(cos(a),sin(a)),rel=vec2(x,y-.035)-t*.464;
  vec2 seed=vec2(dot(rel,t),dot(rel,vec2(-t.y,t.x)));
  seed=mat2(.8,.6,-.6,.8)*seed;
  grainD=min(grainD,(length(seed*vec2(1.9,.82))-.115)*.72);
 }
 float stem=min(grainD,trace);
 float mark=min(max(drop,-glint),stem);
 float edge=shape<0.?length(p)-.866:shape>0.?length(p*vec2(.742,1.))-.807:
            max(abs(p.y)-.745,x-1.263);
 float rim=abs(edge)-.022;
 // Pairs of short rays fit between the rivets and the central motif.
 if(shape==0.){
  vec2 q=vec2(x-.899,abs(y));
  float ray=max(abs(q.x)+q.y*.57-.157,q.y-.085);
  rim=min(rim,min(ray,length(q-vec2(0.,.283))-.055));
 }
 return min(mark,rim);
}
vec3 creameryPress(inout Finish f,vec3 color,vec3 n,vec3 eye,vec3 p,vec3 dx,vec3 dy,
                   vec2 q,vec2 ux,vec2 uy,float ao,float sunlit,float fade,float d){
 float shape=q.x>1.95?1.:q.x< -1.95?-1.:0.;
 q.x-=shape*3.5;
 bool wax=shape<0.;
 float pix=max(length(ux),length(uy));
 float aa=clamp(.56*pix,.008,.24);
 float retained=1.-smoothstep(.092,.305,pix);
 float h=creameryDie(q,shape);
 float cavity=(1.-smoothstep(-aa,aa,h))*retained;
 float lip=(1.-smoothstep(.007,.03+aa,abs(h-.038)))*retained;
 float patina=grain(p*vec3(8.,8.,42.))-.5;
 vec3 tone=color*(1.02+.18*patina);
 vec3 aged=wax?vec3(.39,.32,.25):vec3(.105,.165,.168);
 f.base=tone*mix(vec3(1.),aged,cavity)+tone*(wax?.33:.47)*lip;
 float det=ux.x*uy.y-ux.y*uy.x;
 if(retained>.01&&abs(det)>1.e-10&&abs(h)<.060){
  vec3 sx=(dx*uy.y-dy*ux.y)*sign(det),sy=(dy*ux.x-dx*uy.x)*sign(det);
  float h0=creameryDie(q+vec2(.009,0.),shape)-h,h1=creameryDie(q+vec2(0.,.009),shape)-h;
  float flank=retained*(1.-smoothstep(.008,.054,abs(h)));
  f.normal=normalize(n-(normalize(sx)*h0+normalize(sy)*h1)*flank*(wax?34.:23.));
 }
 f.metal=wax?0.:.52-.46*cavity;
 f.rough=wax?.52:.36+.18*cavity-.08*lip;
 f.coat=wax?.17:.12;
 return finishLight(f,n,eye,ao,sunlit,fade,d);
}

vec3 dairyLight(float k,vec3 color,vec3 p,vec3 n,vec3 dx,vec3 dy,vec3 eye,
                float ao,float sunlit,float fade,float d,inout Finish f){
 float screen=length(dx)+length(dy);
 float near=1.-smoothstep(.0016,.011,screen);
 float tooth=grain(p*vec3(11.2,11.2,21.));
 float bloom=grain(p*vec3(1.76,1.76,4.01));
 float fine=grain(p*vec3(31.,31.,47.));
 f.base=color;
 f.normal=n;
 if(k==63.){
  // Hand-worked tinned steel and weathered creamery enamel.
  // Low-chroma tones read as bare tin/pewter; painted bodies keep a satin
  // glaze broken by horizontal brush-polish, vertical condensation streaks
  // and tiny rubbed-through tin scuffs instead of automotive clearcoat.
  float chroma=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
  float tin=1.-smoothstep(.032,.138,chroma);
  float brush=grain(p*vec3(3.6,3.6,38.))-.5;
  float drip=grain(p*vec3(19.,19.,2.4));
  float scuff=smoothstep(.66,.86,bloom*.55+tooth*.45)*near;
  float damp=smoothstep(.54,.84,drip+.14*(.5-n.z))*near*(1.-smoothstep(6.,24.,d));
  // Subtle micro-hammer & brushed-tin normal break without glittering at range.
  vec3 bump=vec3(brush*.018+(fine-.5)*.014,(tooth-.5)*.016,(bloom-.5)*.012)*near*fade;
  f.normal=normalize(n+bump);
  vec3 agedTin=vec3(.56,.58,.57)*(.88+.16*bloom+.11*brush);
  vec3 body=color*(.90+.13*bloom+.075*tooth+.055*brush);
  // Subtle rubbed-tin wear flecks on painted enamel.
  body=mix(body,agedTin,scuff*(1.-tin)*.24);
  // Cool milk-cellar condensation slightly darkens and sharpens reflection.
  body*=1.-.065*damp;
  f.base=body;
  f.metal=mix(.08+.22*scuff,.69-.11*bloom,tin);
  f.rough=clamp(mix(.355,.305,tin)+.125*tooth+.065*(1.-bloom)-.11*damp,.21,.64);
  f.coat=clamp(mix(.27,.11,tin)+.18*damp-.14*scuff,.04,.46);
  return finishLight(f,n,eye,ao,sunlit,fade,d);
 }
 // Cheese (k==64): distinguish beeswax/crimson wax, dry washed natural rind,
 // and cut creamy curd paste with recessed concave eye warmth.
 float rSubG=color.r-color.g;
 float gSubB=color.g-color.b;
 float wax=smoothstep(.17,.39,rSubG)*(1.-smoothstep(.10,.26,color.g));
 // Exposed curd paste is paler and brighter than outer honey/ochre rind.
 float curd=smoothstep(.42,.66,color.g)*smoothstep(.11,.31,color.b)*(1.-wax);
 float up=smoothstep(.58,.92,n.z);
 float rindFine=grain(p*vec3(26.,26.,26.))-.5;
 // Subtle cheesecloth-press weave on outer natural/aged rinds, never on wax.
 float press=grain(p*vec3(1.3,1.3,3.8));
 float cloth=sin((p.x+p.y)*485.+press*6.)*sin((p.x-p.y)*385.+p.z*490.+press*3.);
 float weave=cloth*near*(1.-wax)*(1.-curd)*.062;
 // Subtle cave-aging flour bloom on horizontal crowns of natural wheels.
 float dusting=smoothstep(.44,.82,bloom*.68+tooth*.32)*up*(1.-wax)*(1.-curd);
 // Micro-pores on rind & tiny natural pinholes on cut curd (softened at range).
 float pore=(1.-smoothstep(.16,.29,tooth))*near;
 vec3 tintMod=vec3(.885,.835,.795)+vec3(.135,.185,.215)*bloom+.11*tooth;
 tintMod+=weave;
 // Curd is cleaner and creamier; rind has warmer earthy mottling.
 vec3 base=color*mix(tintMod,vec3(.95,.93,.89)+vec3(.07,.085,.095)*bloom+.055*tooth,curd);
 base*=1.-pore*mix(.21,.095,curd);
 // Remnants of the cloth gather in the two curved shoulders of a rind.
 float band=1.-smoothstep(.04,.43,abs(abs(n.z)-.53));
 float rubbed=smoothstep(.54,.73,tooth*.61+bloom*.31+press*.08+.052*band);
 float chalk=(1.-curd)*(1.-wax)*near*mix(.17,.31,band)*rubbed;
 base=mix(base,base*vec3(1.075,1.19,1.39)+vec3(.11,.09,.035),chalk);
 base*=1.-.35*near*smoothstep(.69,.88,fine*.71+tooth*.29)*(1.-curd);
 base=mix(base,vec3(.78,.72,.60),dusting*.24);
 // Gentle normal relief: cloth-pressed rind & subtle knife-wire cut curd.
 vec3 relief=mix(vec3(rindFine*.045,(tooth-.5)*.045,weave*.6),
                 vec3((fine-.5)*.018,(tooth-.5)*.022,.014*rindFine),curd)*near*fade;
 f.normal=normalize(n+relief*(1.-wax*.65));
 f.base=base;
 f.metal=0.;
 f.rough=clamp(mix(.63,.45,curd)-.24*wax+.11*tooth+.09*dusting,.26,.82);
 f.coat=clamp(.05+.26*wax+.07*curd-.05*dusting,.02,.38);
 vec3 lit=finishLight(f,n,eye,ao,sunlit,fade,d);
 // Warm butterfat subsurface wrap glow, stronger on cut creamy curd than dry rind.
 float wrap=sat((dot(n,sun)+.38)/1.38)*sunlit;
 vec3 sss=mix(vec3(.068,.051,.025),vec3(.115,.088,.042),curd);
 lit+=sss*f.base*(.55*ao+.45*wrap*solar);
 return lit;
}
`;
