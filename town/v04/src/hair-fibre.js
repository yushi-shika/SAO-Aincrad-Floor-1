// Anisotropic hair locks, fine fibre relief, and Marschner-style dual-lobe
// sheen for all 10 resident rigs (4 scalp archetypes + solid/card beards).
// Zero new samplers, varyings, uniforms, or attributes (reuses wearTex and
// habitRest + screen-space Jacobian mapping). Leaves brows (10 mtls),
// eyelashes (mtl 303), cloth, skin, and base hair dye untouched.
export const hairFibre=`
bool hairIsExcluded(int m){
 return m==303||m==302||m==316||m==327||m==333||m==342||m==352||m==359||m==365||m==372||m==379;
}
int hairArchetype(int m){
 if(m==328||m==353)return 0;             // ArchA: side-swept bangs + bob + chignon (damask, jar)
 if(m==317||m==343||m==366)return 1;     // ArchB: pulled-back crown/temples + ponytail (wicker, linen, umbrella)
 if(m==304||m==373)return 2;             // ArchC: short cropped swept men's hair (verger, fish)
 if(m==334||m==360||m==380)return 3;     // ArchD: short bangs/fringe 360 skirt under hat/cap (weaver, tallhat, apron)
 if(m==335)return 4;                     // Solid sculpted beard (weaver, carries det=-8 normal map)
 if(m==305||m==381)return 5;             // Hair-card beard/moustache (verger, apron)
 return 3;
}
float hairTex(vec3 p){return textureLod(wearTex,p,0.).r-.5;}
// Map rest-space hair flow & cross-strand gradient into world space via the
// local triangle Jacobian (rx, ry) -> (px, py). Rigidly locked to head bone 11
// through all walk/sit/turn/tilt clips; safe fallback on silhouette quads.
void hairWorldFrame(vec3 flowRest,vec3 acrossRest,vec3 n0,vec3 rx,vec3 ry,vec3 px,vec3 py,
                    out vec3 T,out vec3 B){
 vec3 nr=cross(rx,ry);
 float nr2=dot(nr,nr);
 float px2=dot(px,px),py2=dot(py,py),rx2=dot(rx,rx),ry2=dot(ry,ry);
 vec3 fb=vec3(0.,0.,-1.)+n0*n0.z;
 float fl=length(fb);
 fb=fl>.05?fb/fl:normalize(cross(n0,abs(n0.x)<.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
 float sx=px2/max(1.e-12,rx2),sy=py2/max(1.e-12,ry2);
 bool ok=nr2>1.e-16&&rx2<2.e-2&&ry2<2.e-2&&sx>.4&&sx<9.&&sy>.4&&sy<9.&&max(sx,sy)<4.*min(sx,sy);
 vec3 tw=fb,bw=normalize(cross(n0,tw));
 if(ok){
  vec3 c1=cross(ry,nr),c2=cross(nr,rx);
  vec3 mt=(dot(flowRest,c1)*px+dot(flowRest,c2)*py)/nr2;
  mt-=n0*dot(mt,n0);
  vec3 mb=(dot(acrossRest,c1)*px+dot(acrossRest,c2)*py)/nr2;
  mb-=n0*dot(mb,n0);
  float mb2=dot(mb,mb),mt2=dot(mt,mt);
  if(mb2>1.e-10){
   bw=mb*inversesqrt(mb2);
   tw=normalize(cross(bw,n0));
   if(mt2>1.e-10&&dot(tw,mt)<0.)tw=-tw;
  }else if(mt2>1.e-10){
   tw=mt*inversesqrt(mt2);
   bw=normalize(cross(n0,tw));
  }
 }
 T=tw;B=bw;
}
void hairFlowVectors(int arch,vec3 q,out vec3 flowRest,out vec3 acrossRest,out float partVal){
 partVal=0.;
 if(arch==0){
  float xp=q.x-.032;
  float axp=sqrt(xp*xp+1.6e-5);
  float side=xp/axp;
  partVal=exp(-sq(xp/.0055))*smoothstep(.935,.968,q.z)*(1.-smoothstep(-.025,.018,q.y));
  float wrapBack=smoothstep(-.055,.020,q.y);
  float sideEdge=smoothstep(.022,.052,abs(q.x));
  vec3 fHead=normalize(vec3(side*.82*(1.-.82*sideEdge),.26+.62*max(wrapBack,sideEdge),-.48-.28*wrapBack));
  vec3 aHead=normalize(vec3(.56*side,.36,1.));
  float tailW=1.-smoothstep(.865,.905,q.z);
  vec2 relT=q.xy-vec2(0.,.034);
  vec3 aTail=normalize(vec3(-relT.y,relT.x,0.)+vec3(1.e-5,0.,0.));
  flowRest=normalize(mix(fHead,vec3(0.,0.,-1.),tailW));
  acrossRest=normalize(mix(aHead,aTail,tailW));
 }else if(arch==1){
  float dz=max(.016,q.z-.888);
  vec3 fHead=normalize(vec3(0.,.052,.902)-q);
  vec3 aHead=normalize(vec3(dz,0.,-q.x));
  float tailW=smoothstep(.025,.042,q.y)*(1.-smoothstep(.885,.918,q.z));
  vec2 relT=q.xy-vec2(0.,.044);
  vec3 aTail=normalize(vec3(-relT.y,relT.x,0.)+vec3(1.e-5,0.,0.));
  flowRest=normalize(mix(fHead,vec3(0.,0.,-1.),tailW));
  acrossRest=normalize(mix(aHead,aTail,tailW));
 }else if(arch==2){
  float dz=max(.016,q.z-.872);
  float sideM=smoothstep(.022,.052,abs(q.x));
  float sx=clamp(q.x/.032,-1.,1.);
  float backW=smoothstep(.002,.028,q.y);
  float sideW=smoothstep(.028,.052,abs(q.x))*(1.-smoothstep(.962,.995,q.z));
  vec3 fCrown=vec3(.14,.95,.22*(1.-smoothstep(-.075,-.02,q.y))-.22*smoothstep(-.02,.02,q.y));
  flowRest=normalize(mix(mix(fCrown,vec3(0.,.48,-.88),sideW),vec3(0.,.10,-.99),backW));
  acrossRest=normalize(vec3(dz,.026*sideM*sx*(q.x*q.x+dz*dz)/.078,-q.x));
 }else if(arch==3){
  vec2 rel=q.xy-vec2(0.,-.024);
  float crownW=smoothstep(.965,1.005,q.z);
  vec2 rad=rel*inversesqrt(max(1.e-8,dot(rel,rel)));
  flowRest=normalize(vec3(rad*(.28+.65*crownW),-(.96-.62*crownW)));
  acrossRest=normalize(vec3(-rel.y,rel.x,0.)+vec3(1.e-5,0.,0.));
 }else if(arch==4){
  vec2 rel=q.xy-vec2(0.,-.032);
  flowRest=normalize(vec3(.22*clamp(q.x/.045,-1.,1.),.14,-.96));
  acrossRest=normalize(vec3(-rel.y,rel.x,0.)+vec3(1.e-5,0.,0.));
 }else{
  flowRest=vec3(0.,0.,-1.);
  acrossRest=vec3(1.,0.,0.);
 }
}
// Evaluate raised-cosine convex hair locks + meso sub-locks + fine anisotropic
// micro-fibres in linear rest coordinates. Returns vec4(slopeB, groove, lumDelta, shift).
vec4 hairEvalLinear(float sA,float tA,vec3 seed,float wMac,float wMes,float wFin,out float slopeT){
 float wv=hairTex(vec3(sA*9.+seed.x*3.7,tA*3.2+seed.y*2.9,seed.z*5.1));
 float ph1=sA*118.+wv*2.3+.16*sin(tA*36.+seed.x*TAU);
 float ph2=sA*275.-wv*3.6+.22*sin(tA*58.+seed.y*TAU);
 float c1=cos(TAU*ph1),s1=sin(TAU*ph1),h1=.5+.5*c1;
 float c2=cos(TAU*ph2),s2=sin(TAU*ph2),h2=.5+.5*c2;
 float g1=1.-pow(h1+.02,.62),g2=1.-pow(h2+.03,.68);
 float sl1=-s1/pow(h1+.09,.38),sl2=-s2/pow(h2+.12,.32);
 float fVal=0.,slF=0.;
 if(wFin>.005){
  vec3 fp=vec3(sA*115.+wv*.30+seed.x*4.1,tA*9.5+seed.y*3.3,.23+seed.z*4.7);
  float fL=hairTex(fp-vec3(.018,0.,0.)),fR=hairTex(fp+vec3(.018,0.,0.));
  fVal=clamp((fL+fR)*3.6,-1.2,1.2);
  slF=clamp((fR-fL)*15.,-1.5,1.5);
 }
 slopeT=.045*wv*wMac;
 float slopeB=.34*sl1*wMac+.22*sl2*wMes+.16*slF*wFin;
 float groove=.58*g1*wMac+.34*g2*wMes;
 float lum=(h1-.5)*.15*wMac+(h2-.5)*.11*wMes+fVal*.085*wFin;
 float shf=(h1-.5)*.34*wMac+(h2-.5)*.28*wMes+fVal*.42*wFin;
 return vec4(slopeB,groove,lum,shf);
}
// Seam-free 360-degree circular lock + micro-fibre evaluator (integer lock counts).
vec4 hairEvalCircle(float az,float tA,float nMac,float nMes,vec3 seed,float wMac,float wMes,float wFin,out float slopeT){
 vec2 cs=vec2(cos(az),sin(az));
 float wv=hairTex(vec3(cs*.55+seed.xy*1.9,tA*3.2+seed.z*3.7));
 float u=az/TAU;
 float ph1=u*nMac+wv*2.1+.16*sin(tA*36.+seed.x*TAU);
 float ph2=u*nMes-wv*3.4+.22*sin(tA*58.+seed.y*TAU);
 float c1=cos(TAU*ph1),s1=sin(TAU*ph1),h1=.5+.5*c1;
 float c2=cos(TAU*ph2),s2=sin(TAU*ph2),h2=.5+.5*c2;
 float g1=1.-pow(h1+.02,.62),g2=1.-pow(h2+.03,.68);
 float sl1=-s1/pow(h1+.09,.38),sl2=-s2/pow(h2+.12,.32);
 float fVal=0.,slF=0.;
 if(wFin>.005){
  float rad=nMac*.16;
  vec2 csL=vec2(cos(az-.0032),sin(az-.0032)),csR=vec2(cos(az+.0032),sin(az+.0032));
  float fL=hairTex(vec3(csL*rad+seed.xy*2.3,tA*9.5+.23+seed.z*4.7));
  float fR=hairTex(vec3(csR*rad+seed.xy*2.3,tA*9.5+.23+seed.z*4.7));
  fVal=clamp((fL+fR)*3.6,-1.2,1.2);
  slF=clamp((fR-fL)*15.,-1.5,1.5);
 }
 slopeT=.045*wv*wMac;
 float slopeB=.34*sl1*wMac+.22*sl2*wMes+.16*slF*wFin;
 float groove=.58*g1*wMac+.34*g2*wMes;
 float lum=(h1-.5)*.15*wMac+(h2-.5)*.11*wMes+fVal*.085*wFin;
 float shf=(h1-.5)*.34*wMac+(h2-.5)*.28*wMes+fVal*.42*wFin;
 return vec4(slopeB,groove,lum,shf);
}
void hairFibreSurface(vec3 dye,inout vec3 base,inout vec3 n,vec3 g,inout float rough,inout vec4 trait,
                      vec3 rx,vec3 ry,vec3 px,vec3 py,float footprint){
 if(hairIsExcluded(mtl)){rough=max(rough,.56);return;}
 int arch=hairArchetype(mtl);
 bool cardBeard=arch==5,solidBeard=arch==4;
 vec3 seed=residentSeed();
 // Soften flat per-triangle vertex-normal bend facets on scalp hair; lock grooves carry real depth.
 trait.w*=cardBeard?.5:.32;
 rough=max(rough,cardBeard||solidBeard?.72:.54);
 trait.x=1.;
 trait.y=clamp(.18*(seed.z-.5),-.55,.55);
 trait.z=1.;
 if(cardBeard||tier<.5||mirrorHeight>=0.||footprint>=.026)return;
 float wMac=1.-smoothstep(.008,.026,footprint);
 float wMes=1.-smoothstep(.0024,.0095,footprint);
 float wFin=1.-smoothstep(.00075,.0032,footprint);
 vec3 q=habitRest;
 vec3 n0=dot(g,n)<0.?-g:g;
 vec3 flowRest,acrossRest;float partVal;
 hairFlowVectors(arch,q,flowRest,acrossRest,partVal);
 vec3 T,B;
 hairWorldFrame(flowRest,acrossRest,n0,rx,ry,px,py,T,B);
 float slopeT=0.;vec4 ev=vec4(0.);
 if(arch==0){
  float xp=q.x-.032,axp=sqrt(xp*xp+1.6e-5);
  float sA=(q.z-.950)+.56*axp+.36*(q.y+.035);
  float tA=.78*axp+.62*(q.y+.04)-.35*(q.z-.95);
  float tailW=1.-smoothstep(.865,.905,q.z);
  vec4 evH=hairEvalLinear(sA,tA,seed,wMac,wMes,wFin,slopeT);
  if(tailW>.005){
   float st2=0.;
   vec2 relT=q.xy-vec2(0.,.034);
   vec4 evT=hairEvalCircle(atan(relT.x,-relT.y),.90-q.z,24.,56.,seed,wMac,wMes,wFin,st2);
   ev=mix(evH,evT,tailW);slopeT=mix(slopeT,st2,tailW);
  }else ev=evH;
 }else if(arch==1){
  float dz=max(.016,q.z-.888);
  float sA=.072*atan(q.x,dz),tA=q.y+.08;
  float tailW=smoothstep(.025,.042,q.y)*(1.-smoothstep(.885,.918,q.z));
  vec4 evH=hairEvalLinear(sA,tA,seed,wMac,wMes,wFin,slopeT);
  if(tailW>.005){
   float st2=0.;
   vec2 relT=q.xy-vec2(0.,.044);
   vec4 evT=hairEvalCircle(atan(relT.x,-relT.y),.91-q.z,22.,52.,seed,wMac,wMes,wFin,st2);
   ev=mix(evH,evT,tailW);slopeT=mix(slopeT,st2,tailW);
  }else ev=evH;
 }else if(arch==2){
  float dz=max(.016,q.z-.872);
  float sideM=smoothstep(.022,.052,abs(q.x));
  float sx=clamp(q.x/.032,-1.,1.);
  float sA=.078*atan(q.x,dz)+.026*sideM*sx*(q.y+.028);
  float tA=q.y-.42*(q.z-.96)*sideM-.85*(q.z-.94)*smoothstep(.005,.030,q.y);
  ev=hairEvalLinear(sA,tA,seed,wMac,wMes,wFin,slopeT);
 }else if(arch==3){
  vec2 rel=q.xy-vec2(0.,-.024);
  float tA=(1.005-q.z)+.45*length(rel);
  ev=hairEvalCircle(atan(rel.x,-rel.y),tA,38.,88.,seed,wMac,wMes,wFin,slopeT);
 }else{
  vec2 rel=q.xy-vec2(0.,-.032);
  ev=hairEvalCircle(atan(rel.x,-rel.y),.935-q.z,32.,72.,seed,wMac,wMes,wFin,slopeT);
 }
 float beardScale=solidBeard?.32:1.;
 float slopeB=clamp(ev.x*beardScale,-.65,.65);
 float groove=clamp(ev.y*(solidBeard?.45:1.),0.,1.);
 n=normalize(n-slopeB*B+slopeT*beardScale*T);
 // Zero-mean lock & micro-fibre modulation preserves each person's dyed hair colour.
 base*=clamp(1.+ev.z*(solidBeard?.55:1.)-.16*partVal,.74,1.26);
 rough=clamp(rough+.10*groove-.04*ev.z,solidBeard?.66:.48,.82);
 trait.x=clamp(1.-.38*groove-.26*partVal,.48,1.);
 trait.y=clamp(ev.w*(solidBeard?.55:1.)+.18*(seed.z-.5),-.55,.55);
 trait.z=clamp((1.+ev.w*(solidBeard?.45:.85))*(1.-.34*groove),.42,1.58);
 trait.w=clamp(trait.w+.38*groove+.35*partVal,0.,1.);
}
void hairFibreShade(vec3 base,vec3 n,vec3 n0,vec3 v,vec4 trait,vec3 sky,float ao,
                    vec3 sunlight,float rough,float open,vec3 rx,vec3 ry,vec3 px,vec3 py,
                    inout vec3 bounce,inout vec3 spec,inout vec3 shine){
 float ndl=dot(n,sun),nl=max(0.,ndl);
 if(hairIsExcluded(mtl)){
  bounce=sky*ao*open+sunlight*nl;
  spec*=.2;shine*=.16;
  return;
 }
 int arch=hairArchetype(mtl);
 float coarse=(arch>=4)?1.:0.;
 vec3 flowRest,acrossRest;float partVal;
 hairFlowVectors(arch,habitRest,flowRest,acrossRest,partVal);
 vec3 T,B;
 hairWorldFrame(flowRest,acrossRest,n0,rx,ry,px,py,T,B);
 // Perturb strand tangent subtly along the sculpted lock normal so specular
 // curves cleanly over each lock ridge instead of forming a flat helmet band.
 vec3 strand=normalize(T-n*dot(T,n));
 float nv=max(.031,dot(n,v)),rim=1.-nv;
 vec3 H=normalize(v+sun);
 float vh=sat(dot(v,H));
 float lockAO=trait.x,shift=trait.y,glintMod=trait.z,crease=trait.w;
 // Marschner dual-lobe tangents: cuticle R shifts toward root, cortex TRT toward tip.
 vec3 tR=normalize(strand+n*(-.06+.24*shift));
 vec3 tTRT=normalize(strand+n*(.10+.28*shift));
 float aR=dot(tR,H),aTRT=dot(tTRT,H);
 float sinR=sqrt(max(0.,1.-aR*aR)),sinTRT=sqrt(max(0.,1.-aTRT*aTRT));
 float lobeR=pow(sinR,mix(64.,28.,coarse));
 float lobeTRT=pow(sinTRT,mix(15.,9.,coarse));
 // Chroma-preserving cortex colour: dark black/espresso stays rich & deep
 // without lifting to milky grey; chestnut/blond/silver glow softly in their own hue.
 const vec3 luma=vec3(.3,.59,.11);
 float baseLum=dot(base,luma);
 vec3 chroma=base/max(baseLum,.0015);
 vec3 cortexCol=base*1.12+chroma*min(baseLum*.85+.008,pow(max(baseLum,1.e-5),.74)*.36);
 vec3 cuticleCol=mix(vec3(1.),mix(vec3(1.),chroma,.35),.28);
 float fres=.68+.95*pow(1.-vh,3.);
 float sunWrap=smoothstep(-.08,.35,ndl);
 float access=open*(1.-.42*crease);
 float nightDamp=mix(1.,.55,sat(twilight));
 // Soft volume-wrapped diffuse + gentle sunlit edge translucency.
 float hWrap=mix(.24,.16,coarse);
 float softSun=max(0.,(ndl+hWrap)/(1.+hWrap));
 float backScatter=pow(sat(dot(-v,sun)*.55+.45),3.)*pow(rim,2.2)*(1.-.75*sat(twilight))*(1.-.7*coarse);
 bounce=sky*ao*access*mix(.68,1.08,lockAO)
       +sunlight*(softSun*(1.-.28*crease)*mix(.72,1.06,lockAO)+backScatter*.16*(.5+.5*lockAO));
 // Replace isotropic plastic GGX blob with dual-lobe anisotropic strand sheen.
 spec=sunlight*sunWrap*lockAO*glintMod*fres*(
       cuticleCol*lobeR*.075*(1.-.68*coarse)
      +cortexCol*lobeTRT*.34*(1.-.55*coarse));
 // Soft sky-vault anisotropic ribbon + restrained grazing velvet halo.
 vec3 hSky=normalize(v+vec3(0.,0.,1.));
 vec3 fillDir=normalize(vec3(v.xy,.55));
 vec3 hFill=normalize(v+fillDir);
 float aSky=dot(tTRT,hSky),aFill=dot(tR,hFill);
 float crownSheen=pow(sqrt(max(0.,1.-aSky*aSky)),mix(14.,7.,coarse))*smoothstep(-.25,.45,n.z);
 float fillSheen=pow(sqrt(max(0.,1.-aFill*aFill)),mix(26.,11.,coarse))*smoothstep(-.10,.65,dot(n,fillDir));
 float velvet=pow(rim,3.)*(.20+.80*smoothstep(-.2,.6,n.z))*(1.-.55*coarse);
 vec3 skyCut=cuticleCol*(.012*fillSheen+.010*crownSheen)*(1.-.70*coarse);
 vec3 skyCortex=cortexCol*((.16*crownSheen+.09*fillSheen)*(1.-.50*coarse)+.18*velvet);
 shine=sky*ao*access*lockAO*glintMod*(skyCut+skyCortex)*nightDamp;
}
`;
