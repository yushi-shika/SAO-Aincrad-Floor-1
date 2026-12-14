// The render-only road starts over Medai's last transverse lane. Its water
// end is the foot of the existing six timber boards, not the route's final
// waypoint, which is out on the lake. Never mutate the walker's path.
const landing=[1025.945,1320.524];
export function landingRoads(segments){
 const rows=[];
 for(const s of segments){
  if(s.name!=='lakeWay'){rows.push(s);continue}
  if(s.k<4)continue;
  const [u,v]=s.k===15?landing:[s.u,s.v];
  const a=u-s.x,b=v-s.y;
  rows.push({...s,name:'quay',u,v,a,b,len:1/(a*a+b*b)});
 }
 return rows;
}

// The old dirt ribbon (8.8515625 m at the exit) crosses the cobbled lane
// at 8.8359375 m and two house yards at 8.8203125 m. Keep all three below
// it. The little apron of the landing office is replaced on the earth too.
export function pierOverdraw(x,y,z){
 return x>852.85&&x<1031&&y>1052&&y<1336&&(x>883||z>8.843);
}
// Included after the civic stones and road rain functions in the land pass.
export const pierApproach=`
// The gutter drops into a narrow run beside the customs house. The
// six-spoked casting matches the wheel above the steps. It is flush.
vec3 outlet(vec3 face,vec2 q,vec2 light,float aa,float grit,float salt,float chips,inout float damp){
 vec2 g=q-vec2(-3.79,-6.31);
 vec2 entry=vec2(1.166,.12);
 vec2 along=vec2(g.x-entry.x,max(0.,entry.y-g.y));
 float s=clamp(dot(g,entry)/dot(entry,entry),0.,1.);
 float run=min(length(g-entry*s),length(along));
 if(run>.86||q.y>3.03)return face;
 float width=1.-smoothstep(.228,.591,run+.097*(salt-.5));
 float tail=1.-smoothstep(1.15,3.,q.y+.51*(salt-.5));
 damp+=.244*width*tail;
 float stain=smoothstep(.277,.812,salt+.452*(grit-.5)+.379*(chips-1.));
 float algae=stain*width*tail;
 face*=1.-.185*width*tail*(1.-smoothstep(.061,.238,abs(run-.107)));
 face*=mix(vec3(1.),vec3(.585,.723,.487),algae*.69);
 if(run>.35)return face;
 float len=g.y<.119?1.17*s:1.049+g.y;
 float edge=pavementLine(run,.173,aa);
 vec3 patina=mix(vec3(.073,.085,.081),vec3(.155,.135,.098),salt);
 float fracture=.006*(chips-1.)+.004*(grit-.5);
 vec3 shoulder=chisel(patina,vec2(len,run+fracture),vec2(.453,.171),light.yx,aa,grit,.0);
 shoulder*=clamp(.341+.687*chips,.55,1.44);
 float high=pavementLine(run-.158+fracture,.008,aa);
 float glint=dot(light,normalize(vec2(g.x-entry.x,g.y-entry.y)+vec2(.001)));
 shoulder*=1.+.533*high*glint;
 float raised=pavementLine(run-.091,.009,aa);
 vec3 metal=vec3(.061,.071,.063)*(.67+.34*grit+.42*salt);
 vec3 water=vec3(.026,.036,.037)*(.72+.59*grit);
 water+=vec3(.035,.061,.072)*pavementLine(run-.036,.013,aa)*salt;
 float endGrate=abs(fract((len+.142)*.681)-.5)*1.468;
 float ribs=pavementLine((fract(len/.057)-.5)*.057,.012,aa);
 float slots=1.-smoothstep(.197,.233,endGrate);
 float casting=.671+.315*chips+.213*(grit-.42);
 float highlight=pavementLine((fract(len/.057)-.5)*.057-.009,.004,aa);
 vec3 trough=mix(water*casting,metal*(.264+1.14*ribs+.487*highlight)*casting,slots);
 trough=mix(shoulder,trough,pavementLine(run,.081,aa));
 trough+=vec3(.089,.072,.049)*raised*casting;
 trough*=1.-.733*pavementLine(run-.172+fracture,.008,aa);
 vec3 c=mix(face,trough,edge*tail*(1.-smoothstep(.049,.174,aa)));
 float r=length(g);
 if(r<.329){
  vec3 iron=metal*(.261+.13*salt);
  float axes=min(abs(g.x),abs(.5*abs(g.x)-.8660254*abs(g.y)));
  float bronze=max(pavementLine(r-.186,.012,aa),pavementLine(r,.031,aa));
  float spoke=max(pavementLine(axes,.013,aa),pavementLine(r-.114,.009,aa));
  iron=mix(iron,metal*(1.+.423*grit),max(spoke,smoothstep(.166,.18,r)));
  iron=mix(iron,vec3(.261,.158,.071)*(.611+.51*salt),bronze);
  iron*=casting;
  iron+=vec3(.063,.043,.026)*pavementLine(r-.192,.004,aa)*(.47+.42*dot(light,g)/max(r,.01));
  c=mix(c,iron,pavementLine(r,.219,aa));
  c*=1.-.517*pavementLine(r-.221,.009,aa);
 }
 return c;
}
// Distances are in metres in the landing frame from villages-foot. All
// courses, stains and tracks grow from the same sloping ground triangles.
vec3 landingStone(vec3 base,vec3 p,vec3 eye,float distance0){
 if(p.x<1003.||p.x>1051.||p.y<1293.||p.y>1347.||distance0>236.)return base;
 mat2 align=mat2(.7641066,.64509,-.64509,.7641066);
 vec2 q=align*(p.xy-vec2(${landing[0]},${landing[1]}));
 vec2 light=align*sun.xy;
 vec2 dx=dFdx(q),dy=dFdy(q);
 float aa=max(.001,.44*max(length(dx),length(dy)));
 if(q.x>16.2||q.x< -19.1||q.y< -17.9||q.y>17.8)return base;
 float x=q.x,y=q.y;
 // The shingle apron follows the true waterline on the two unequal banks.
 // Its lowest stones are already part of lakeMargin and continue underwater.
 float sand=rainFlux(q,.131),grit=rainFlux(q,1.057),speck=rainFlux(q.yx,3.57);
 float rough=.652*(sand-.5)+.346*(grit-.5)+.17*(speck-.5);
 float focus=1.-smoothstep(130.,235.,distance0);
 float above=p.z-4.3;
 float turn=x+.31*sin(y*1.31)+.28*rough;
 float apronWidth=5.61+1.71*sin(y*.648)+.54*sin(x*.934);
 float skirt=1.-smoothstep(apronWidth-.97,apronWidth+3.,abs(turn)+rough*2.1);
 float spit=1.-smoothstep(9.1,14.9,abs(turn));
 float fall=1.-smoothstep(.274,.373,above-.085*rough);
 float dry=smoothstep(.011,.099,above);
 float tide=fall*dry*focus*spit*smoothstep(-4.19,-.67,y+rough*1.643);
 if(tide>.001){
  float boulders=.673*skirt+.327*smoothstep(.42,.749,sand+.41*grit+.21*rough);
  vec3 stones=lakeSediment(p.xy,.0,1.,1.-smoothstep(11.,44.,distance0));
  float clumps=smoothstep(.168,.772,grit+.651*(speck-.44));
  vec3 sandbed=mix(vec3(.154,.121,.081),vec3(.234,.197,.147),clumps)*(.568+.768*sand);
  vec3 bed=mix(stones,sandbed,.26+.47*clumps);
  float close=1.-smoothstep(.013,.078,aa);
  if(close>.0)bed=mix(bed,lakeGravel(p.xy*.433,bed,sand,grit),.96*close);
  float salt=smoothstep(.068,.261,above+.035*(speck-.5));
  bed*=mix(vec3(.63,.73,.778),vec3(.951,.961,.943),salt);
  base=mix(base,bed,tide*boulders);
 }
 if(q.x>6.2||q.y>6.9)return base;
 float shore=1.-smoothstep(3.69,6.6,y);
 vec2 corner=abs(q-vec2(-9.,-2.))-vec2(5.82,4.02);
 float apron=length(max(corner,vec2(0.)))+min(0.,max(corner.x,corner.y));
 // The office door faces uphill, 9 m to the left of the boards.
 float lane=max(max(-10.22-x,x+.15),abs(y+7.59)-.928);
 float yard=min(apron-1.47,lane);
 float fan=abs(x+.365)-mix(2.89,2.02,smoothstep(-5.12,-.49,y));
 fan=max(fan,max(-9.45-y,y-1.24));
 float post=length(vec2(abs(x)-1.88,y));
 float warm=max(1.-smoothstep(-.15,.947,yard+rough),1.-smoothstep(-.44,.65,fan+rough));
 warm=max(warm,1.-smoothstep(.416,.653,post));
 if(warm<.001)return base;
 vec3 fine=vec3(1.),rubble=vec3(1.);
 #ifdef DETAIL_GROUND
 if(distance0<120.){
  vec3 a=textureGrad(fieldPlates,vec3(q*.423,1.),dx*.423,dy*.423).rgb;
  vec3 b=textureGrad(fieldPlates,vec3(q*.547,2.),dx*.547,dy*.547).rgb;
  float wear=1.-smoothstep(68.,120.,distance0);
  fine=mix(fine,clamp(a*a*4.,.16,1.89),wear);
  rubble=mix(rubble,clamp(b*b*4.,.189,1.91),wear);
 }
 #endif
 vec3 dust=vec3(.171,.119,.074)*(.61+.45*sand+.32*grit);
 dust*=.216+.639*fine+.154*rubble;
 vec3 marl=vec3(.241,.204,.159)*(.65+.436*sand+.222*grit);
 marl*=.293+.535*rubble+.185*fine;
 float foot=1.-smoothstep(.44,1.24,abs(y+7.61)+.28*rough);
 float chips=smoothstep(.491,.777,.53*grit+.34*speck+.26*rubble.r);
 dust=mix(dust,marl,.11+.16*chips);
 vec2 slip=vec2(grit-.5,speck-.5)*.014;
 vec3 stones=chisel(marl,q+slip,vec2(.378,.217),light,aa,grit,.5);
 float bed=1.-smoothstep(-.64,.145,yard+.374*rough);
 float paved=1.-smoothstep(-.38,.461,fan+.481*rough);
 float toe=1.-smoothstep(.25,.56,abs(y+.337));
 float seam=cobbler(floor((q+slip)/vec2(.378,.217)));
 float slipway=smoothstep(-6.13,-4.33,y+.94*rough+.784*(seam-.5)*(1.-smoothstep(.019,.137,aa)))*(1.-smoothstep(.34,1.26,y));
 vec3 face=mix(dust,stones,max(bed,slipway*paved));
 // A heavier, broken course takes the weight off the ends of the planks.
 // On the right, the stones turn out into a low battered bank.
 float lip=abs(x-2.015+.076*sin(y*1.96)+.027*rough);
 vec3 edge=chisel(marl*vec3(.711,.799,.898),q.yx+slip,vec2(.604,.293),light.yx,aa,grit,.5);
 float kerb=1.-smoothstep(.137-aa,.164+aa,lip+.043*rough);
 float rim=(1.-smoothstep(.47,1.05,y))*smoothstep(-5.21,-4.57,y)*kerb;
 face=mix(face,edge,rim);
 vec3 sill=chisel(marl*1.07,q+slip*.371,vec2(.708,.34),light,aa,grit,.0);
 face=mix(face,sill,(1.-smoothstep(1.78,1.88,abs(x)))*toe);
 if(post<.61){
  float r=post;
  vec3 pad=marl*vec3(.709,.762,.81);
  pad*=.647+.39*smoothstep(.239,.42,r)+.44*pavementLine(r-.404,.012,aa);
  pad*=1.-.59*pavementLine(r-.391,.011,aa)-.337*pavementLine(r-.306,.006,aa);
  float stain=1.-smoothstep(.303,.52,r+.08*rough);
  pad=mix(pad,vec3(.048,.047,.039),stain*.386);
  face=mix(face,pad,pavementLine(r,.421,aa));
 }
 // Two wheel depressions end at the oak deck. Water collects beside
 // them and in the hollows left by loading handcarts at the door.
 float rut=abs(abs(x+.146*(sand-.5))-.998);
 float worn=1.-smoothstep(.052,.216,rut+.068*(grit-.5));
 float axle=worn*(1.-smoothstep(-1.17,.24,y));
 face*=1.-.156*axle-.125*foot;
 float damp=.21+.31*smoothstep(-10.,-.32,y)+.231*axle;
 if(x< -1.6&&x> -4.72&&y> -7.36)face=outlet(face,q,light,aa,grit,sand,rubble.g,damp);
 vec3 result=rainStone(face,p,eye,distance0,damp);
 float road=smoothstep(-9.71,-6.14,y);
 float landing=max(road,1.-smoothstep(-1.2,.3,x));
 return mix(base,result,focus*shore*warm*landing);
}
`;

// Four pairs of wall returns and coping stones stop short of each other
// above the landing office's footings. Mitre the outside corners before
// normals, UVs and the moving shadow are made, keeping all vertex indices.
export function closeLanding(x,y,z){
 const unit=1/Math.hypot(.764,.645),c=.764*unit,s=.645*unit;
 const cx=landing[0]-9*c-2*s,cy=landing[1]+9*s-2*c;
 for(let i=0;i<x.length;i++){
  if(x[i]<1010||x[i]>1025||y[i]<1317||y[i]>1332)continue;
  const h=z[i],a=x[i]-cx,b=y[i]-cy,u=a*c-b*s,v=a*s+b*c;
  const w=Math.abs(u),r=Math.abs(v);
  let sx,sy;
  if((h===3.6953125||h===5.734375)&&
     ((Math.abs(w-5.5)<.01&&Math.abs(r-3.91)<.01)||(Math.abs(w-5.663)<.01&&Math.abs(r-3.75)<.01))){
   sx=5.663;sy=3.91;
  }else if((h===5.65625||h===5.765625)&&
     ((Math.abs(w-5.5)<.01&&Math.abs(r-3.953)<.01)||(Math.abs(w-5.699)<.01&&Math.abs(r-3.75)<.01))){
   sx=5.699;sy=3.953;
  }else if((h===2.9609375||h===5.2109375)&&Math.abs(w-5.755)<.017&&Math.abs(r-4.04)<.01){
   // Keep the survey plinth behind both continuous stone faces.
   sx=5.609;sy=3.843;
  }else continue;
  sx*=Math.sign(u);sy*=Math.sign(v);
  x[i]=cx+c*sx+s*sy;y[i]=cy+c*sy-s*sx;
 }
}

