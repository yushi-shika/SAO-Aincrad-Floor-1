// Local brush coordinates turn with the wheel. Two floats carry the
// polar angle, the meridian normal and the paint coordinates. Dimensions
// and relief come from the turning, including the hollow parts of the pots.
export const kilnChart=`
vec4 kilnChart(vec2 a){
 vec2 whole=floor(a);
 float spin=atan(modelMatrix[0].y,modelMatrix[0].x);
 return vec4(fract(a)*(16./15.),(whole.x/4096.-.5)*6.28318531+spin,(whole.y/2048.-1.)*6.28318531);
}`;
export const kilnShade=`
vec3 stonewareNormal(vec4 c,bool plate,vec3 geometric){
 float a=6.28318531*c.x,axis=c.z;
 vec2 bend=vec2(cos(c.w),sin(c.w));
 vec3 m=plate?vec3(cos(a)*bend.x,-bend.y,sin(a)*bend.x):vec3(cos(a)*bend.x,sin(a)*bend.x,bend.y);
 float x=cos(axis),y=sin(axis);
 m.xy=mat2(x,y,-y,x)*m.xy;
 return dot(m,geometric)<0.?-m:m;
}
// A stroke shrinks into the ground pigment instead of sparkling at range.
float rimStroke(float dx,float r,float px){
 return (1.-smoothstep(max(0.,r-px),r+px,abs(dx)))*min(1.,r/max(.0001,px));
}
// Thrown slip leaves a trail that rotates with the bat. Use its own
// local coordinates so the marks and the shadow at the foot cannot swim.
vec3 wetBat(vec2 q,vec2 dx,vec2 dy,vec3 p,vec3 N,vec3 V,vec3 tint,float ao,float sunlit,float d){
 float radius=length(q);
 float pixel=max(length(dx),length(dy));
 float detail=1.-smoothstep(.0012,.006,pixel);
 float speckle=grain(vec3(4.*q,5.16))-.5;
 float a=atan(q.y,q.x+.0001);
 float r=radius+.0017*sin(2.*a+radius*46.)+.0023*speckle;
 float drag=sin(246.*r+2.*a+1.7*sin(r*56.)+speckle);
 float fine=sin(683.*r-a+.75*drag)*detail;
 float fingers=(1.-smoothstep(.003,.017,abs(r-.176)))*smoothstep(-.83,.92,cos(a-1.17));
 float puddle=1.-smoothstep(.063,.131,r+speckle*.018);
 float wet=sat(.195+.125*drag+.675*puddle+.62*fingers+speckle*.167);
 float base=smoothstep(.061,.095,radius);
 float cover=(.31+.69*base)*(.67+.33*smoothstep(.065,.192,radius));
 vec3 clay=tint*(1.06-.399*wet+.071*drag+.057*fine+.25*speckle);
 vec3 air=streetSky(N,ao),H=normalize(V+sun+1.e-6);
 vec3 R=reflect(-V,N);
 vec3 sheen=streetReflection(R,air,.4-.144*wet,ao);
 float flash=pow(sat(dot(N,H)),72.)*(.03+.092*wet);
 vec3 sky=air*(.43+.6*ao)+solar*(.055+.87*sat(dot(N,sun))*sunlit);
 return cover*(clay*sky+solar*sunlit*flash+ao*sheen*(.024+.049*wet)*(.2+.8*base));
}
vec3 kilnLight(float k,vec3 tint,vec3 p,vec3 N,vec3 V,vec4 chart,vec2 du,vec2 dv,float d,float ao,float sunlit){
 const float tau=6.28318531;
 bool dish=k==52.,bisque=k==53.;
 float x=chart.x*tau,y=chart.y;
 float hollow=dish?0.:smoothstep(.04,.69,-cos(chart.w));
 vec2 footprint=max(abs(du),abs(dv));
 float rx=max(.00015,footprint.x),ry=max(.00015,footprint.y);
 float near1=1.-smoothstep(5.,17.,d);
 float detail=near1*(1.-smoothstep(.004,.032,max(rx,ry)));
 vec3 co=vec3(cos(x),sin(x),y);
 float bloom=grain(co*vec3(.52,.52,.87))-.5;
 float pooled=grain(co*.148)-.5;
 float turning=sin(y*177.+1.03*sin(x*2.)+.6*pooled)*detail;
 float lip=rimStroke(y-.973,.018,ry);
 if(bisque){
  // Mobile slip is dragged up in shallow, slightly irregular spirals.
  // Break the reflected sky across the small ridges, leaving the clay
  // underneath darker and the empty vessel hollow below the rolled lip.
  float ridge=sin(91.*y-x+.68*pooled+1.23*sin(37.*y+.32*cos(3.*x)));
  float wet=sat(.56+.24*ridge+.169*turning+.22*pooled+.24*lip);
  float boot=smoothstep(.005,.134,y);
  float interior=1.-hollow*(1.-smoothstep(.604,1.,y))*.85;
  vec3 clay=tint*(.76+.166*boot+.18*pooled+.067*turning+.16*bloom-.162*wet)*(.96+.18*lip);
  vec3 m=normalize(N+detail*vec3(.022*bloom,.018*pooled,.057*turning+.031*ridge));
  float nd=sat(dot(m,sun)),h=sat(dot(m,normalize(sun+V+1.e-6)));
  vec3 R=reflect(-V,m),air=streetSky(m,ao);
  vec3 light=air*(.31+.66*ao)+solar*(.042+.88*nd*sunlit);
  float gloss=.037+.042*wet+.235*fifth(1.-sat(dot(m,V)));
  vec3 sky=streetReflection(R,air,.378-.186*wet,ao);
  float rim=(1.-smoothstep(.018,.126,abs(R.z-.12)))*detail;
  float flash=.048*pow(h,23.)+.598*wet*pow(h,171.);
  vec3 spec=solar*flash*sunlit+gloss*ao*(sky+air*.62*rim);
  return (.29+.71*boot)*interior*(clay*light+spec);
 }
 bool cream=tint.r>.46&&tint.g>.34;
 bool iron=tint.r>tint.b*1.53&&!cream;
 vec3 ivory=vec3(.762,.616,.374),cobalt=vec3(.011,.072,.11),slip=cream?cobalt:ivory;
 vec3 ground=tint*(.981+.26*pooled+.10*bloom+.014*turning);
 float wobble=(.0017*sin(x*3.+y)+.0012*sin(x*7.)+.003*bloom);
 y+=wobble;
 if(dish){
  float m=cream?6.:iron?7.:8.,a=m*x;
  float contact=sin(x*3.+.6)*.029;
  float flower=.413+.214*cos(a+contact)+.028*sin(2.*a);
  float heart=rimStroke(y-.107,.021,ry);
  float seed=1.-smoothstep(.058,.064+ry,y);
  float trace=rimStroke(y-flower,.019,ry+rx*7.);
  float vein=rimStroke(sin(.5*a+.124*sin(y*6.))*(.17+y),.013,rx*14.)*smoothstep(.12,.21,y)*(1.-smoothstep(.45,.53,y));
  float inside=(1.-smoothstep(flower-.026,flower+.001,y))*smoothstep(.085,.22,y);
  float border=rimStroke(y-.733,.012,ry)+rimStroke(y-.903,.014,ry);
  float loop=rimStroke(y-.815-.04*cos(2.*a),.014,ry+rx*3.2);
  float fleck=rimStroke(length(vec2(y-.616,.116*cos(.5*a))),.025,ry+rx*3.);
  float design=heart+seed+.35*inside+vein*.68+trace+border+loop+fleck;
  ground=mix(ground,slip,near1*sat(design)*(.89+.124*bloom));
  ground=mix(ground,vec3(.497,.244,.067),.8*sat(lip+.7*seed)*near1);
 }else{
  float dip=.14+.033*cos(6.*x+.4)+.031*sin(x*11.)+.046*pooled-.076*pow(sat(cos(x*5.+.2)),13.);
  float wash=smoothstep(dip-.006-ry,dip+.015+ry,y);
  vec3 clay=vec3(.359,.172,.086)*(.83+.21*bloom);
  ground=mix(clay,ground*(.77+.238*smoothstep(dip,dip+.101,y)),wash);
  // One workshop, several brush hands. Transparent celadon follows the
  // fluting, while the oxide red pots take slip-trailed scallops. Only
  // the blue pair carries the long running vine.
  bool sage=tint.g>tint.r*1.18&&tint.g>tint.b;
  bool russet=iron&&tint.r<.33;
  float cut=iron?.517:cream?.623:.583;
  float band=rimStroke(y-cut-.072,.006,ry)+rimStroke(y-cut+.067,.005,ry);
  float vine=rimStroke(y-cut-.028*sin(10.*x),.005,ry+rx*1.8);
  float leaf=length(vec2((y-cut-.044*cos(x*10.))/.013,.096*sin(10.*x-.32)/.043));
  float edge=rimStroke(leaf-1.,.34,ry*62.+rx*92.);
  float fleck=rimStroke(length(vec2(y-cut,.052*cos(5.*x))),.009,ry+rx*1.7);
  float crest=iron?fleck+vine*.74:cream?edge*.8+vine:vine+.84*edge;
  if(sage){
   float flute=cos(12.*x+.13*sin(3.*x));
   float crown=.506+.083*flute;
   float bead=length(vec2(y-.617,.108*sin(6.*x)));
   band=.82*rimStroke(y-.699,.005,ry)+.66*rimStroke(y-.716,.004,ry);
   crest=.69*rimStroke(y-crown,.006,ry+rx*4.)+.78*rimStroke(bead,.016,ry+rx*2.);
   ground*=1.+wash*(.033+.043*flute)*smoothstep(.14,.46,y)*(1.-smoothstep(.63,.81,y));
  }else if(russet){
   float arc=.636-.125*abs(sin(4.*x+.07*sin(2.*x)));
   band=rimStroke(y-.468,.011,ry)+rimStroke(y-.438,.0035,ry);
   crest=rimStroke(y-arc,.011,ry+rx*2.)+.68*rimStroke(y-arc-.032,.004,ry+rx*2.);
  }else if(cream){
   // The narrow cobalt border is hand-drawn, with a seed in each lobe.
   float petal=sin(x*4.+.23);
   float width=.053*petal*petal;
   band=rimStroke(y-.531,.0035,ry)+rimStroke(y-.708,.004,ry);
   crest=rimStroke(abs(y-.619)-width,.005,ry+rx*1.3)+
         rimStroke(length(vec2(y-.619,.11*cos(4.*x+.23))),.018,ry+rx*2.);
  }
  float blue=rimStroke(y-.883,.005,ry)+rimStroke(y-.897,.003,ry);
  ground=mix(ground,slip,sat(band+detail*crest+blue)*(.86+.111*bloom)*near1);
  ground=mix(ground,slip,rimStroke(y-.046,.004,ry)*near1*.42);
  ground=mix(ground,iron?ivory:vec3(.474,.239,.068),.8*lip*near1);
  // The brush stops at the rolled rim. Under it the glaze cools in the
  // unlit neck, leaving the inside of the vessel without exterior paint.
  ground=mix(ground,tint*(.25+.69*smoothstep(.61,.987,y)+.062*pooled),hollow);
  ao*=1.-hollow*(1.-smoothstep(.57,1.,y))*.63;
  ao*=.72+.28*smoothstep(.008,.074,y);
 }
 vec3 n=normalize(N+detail*vec3(.014*bloom,.012*pooled,.009*turning));
 return mix(tint*.61,enamel(ground,n,V,p,ao,sunlit,d),1.-smoothstep(30.,76.,d));
}`;

