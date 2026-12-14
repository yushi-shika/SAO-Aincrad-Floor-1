// The town squares span both the polar survey and the Blender paving.
// Give them a single set of world-space joints. Chiselled pieces, bronze
// dividers and the ironwork along the runoff channel all sit at grade.
export const civicStones=`
float pavementLine(float v,float span,float brush){
 return (1.-smoothstep(max(.0,span-brush),span+brush,abs(v)))*min(1.,1.68*span/brush);
}
float cobbler(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
// Broken joint edges are dark; the high side of the chamfer catches the
// sun. Fade the unresolved mortar to its area average, not to white.
vec3 chisel(vec3 stone,vec2 uv,vec2 size,vec2 light,float w,float chip,float bond){
 vec2 unit=uv/size;
 unit.x+=bond*mod(floor(unit.y),2.);
 vec2 cell=floor(unit);
 float seed=cobbler(cell);
 float height=cobbler(cell.yx+vec2(32.3,8.26));
 vec2 xy=(fract(unit)-.5)*size;
 vec2 slab=size*.5-abs(xy);
 // Stone corners are rubbed down. A few corners have broken away to
 // the sand underneath, with no alpha cut-outs in the walkable surface.
 float corner=(.028+.018*seed+.07*smoothstep(.818,.99,height))*min(1.,size.y*3.08);
 float bevel=min(min(slab.x,slab.y),.7071*(slab.x+slab.y-corner*(.54+.58*chip)));
 float gap=(.002+.003*seed+.008*chip)*min(1.,size.y*5.61);
 float limit=min(size.x,size.y);
 float sharpen=1.-smoothstep(.11*limit,.58*limit,w);
 float land=smoothstep(gap-w,gap+w,bevel);
 vec2 dir=(slab.x<slab.y?vec2(sign(xy.x),0.):vec2(0.,sign(xy.y)));
 float edge=(1.-smoothstep(gap+.005,gap+.016+2.*w,bevel))*dot(dir,light);
 float scale=(.711+.48*seed+.124*height)*(1.+.38*edge)*(.797+.36*chip);
 float soot=1.-smoothstep(.22,.47,chip);
 vec3 chroma=mix(vec3(1.094,.962,.828),vec3(.918,.994,1.127),height);
 vec3 soil=mix(vec3(.418,.357,.277),vec3(.226,.278,.118),soot);
 stone*=mix(vec3(.899),mix(soil,chroma*scale,land),sharpen);
 return stone;
}
vec3 ironWeir(vec3 base,float side,float y,float w,float fleck){
 // Narrow dark cut, lips and occasional cast-iron gratings. The water is
 // recessed in the paving finish, with no collision or raised tread.
 float i=abs(side);
 float joint=abs(fract(y/1.26)-.5)*1.26;
 float grey=.753+.281*fleck+.174*cobbler(vec2(floor(y/1.26),sign(side)));
 vec3 coping=vec3(.282,.239,.184)*grey;
 coping*=1.-.59*pavementLine(joint,.011,w);
 coping*=1.-.34*pavementLine(i-.152,.014,w);
 vec3 ground=mix(base,coping,pavementLine(i,.326,w));
 vec3 channel=vec3(.034,.038,.031)*(.85+.25*fleck);
 channel+=vec3(.07,.087,.106)*pavementLine(side+.023,.056,w)*(.3+.667*fleck);
 float well=abs(fract((y+.63)/7.56)-.5)*7.56;
 if(well<.59){
  float rail=pavementLine(i-.098,.023,w);
  float grid=pavementLine( (fract(y/.09)-.5)*.09,.016,w);
  float plate=pavementLine(well,.451,w)*pavementLine(i,.14,w);
  vec3 iron=mix(vec3(.018,.013,.008),vec3(.073,.062,.043)*(.77+.51*fleck),max(rail,grid));
  iron+=vec3(.154,.13,.101)*pavementLine(fract(y/.09)*.09-.031,.005,w);
  channel=mix(channel,iron,plate);
 }
 return mix(ground,channel,pavementLine(i,.139,w));
}
vec3 lakeSeal(vec2 v,float w,vec3 sea,vec3 pale,vec3 fired){
 // The boatwrights' two ripples and the same half-disc measured from
 // the drying sail and the bows of the ferry. Each mark is cut in tile.
 vec2 shape=v*.676;
 float y=shape.y;
 float halfSun=max(length(shape-vec2(0.,.04))-.67,.04-y);
 float waves=0.;
 for(int i=0;i<2;i++){
  float row=float(i);
  float x=shape.x/(i==0?2.02:1.58);
  float wave=y+.2385+row*.246-.064*sin(x*12.56637);
  waves=max(waves,(1.-smoothstep(.487,.51,abs(x)))*pavementLine(wave,.0585,w*.676));
 }
 vec3 bed=mix(sea,fired,1.-smoothstep(-w*.676,w*.676,halfSun));
 bed=mix(bed,pale,pavementLine(halfSun,.024,w*.676));
 return mix(bed,pale,waves);
}
vec3 clockRose(vec2 v,float radius,float angle,float w,vec3 dark,vec3 pale,vec3 brass){
 // Twelve long wedges, with a smaller intermediate one at each half-hour.
 float a=angle*1.909859317;
 float r=abs(fract(a+.5)-.5);
 float tip=1.68-.341*mod(floor(a+.5),2.);
 float ward=abs(radius-.928)*.82+r*1.65;
 vec3 dial=mix(dark,pale,1.-smoothstep(.472-w,.485+w,ward));
 float inset=r*2.86+radius-tip;
 float needle=max(max(inset,.581-radius),r*2.86+.784-radius);
 dial=mix(dial,brass,1.-smoothstep(-w,w,needle));
 float collar=min(abs(radius-.435),abs(radius-.513));
 dial=mix(dial,pale,pavementLine(collar,.025,w));
 float bolt=length(v-.305*vec2(cos(floor(a+.5)/1.909859317),sin(floor(a+.5)/1.909859317)));
 dial=mix(dial,brass,max(pavementLine(bolt,.047,w),pavementLine(radius,.14,w)));
 return dial;
}
vec3 oakStamp(vec2 p,float w,vec3 moss,vec3 warm,vec3 pale,vec3 bronze){
 // The head of a pair of dividers sits above the wood-turner's cuts.
 p.y-=.12;
 float crown=length(p-vec2(0.,.91));
 float arms=max(abs(abs(p.x)-(.928-p.y)*.411),max(-1.13-p.y,p.y-.856));
 vec3 mat=mix(moss,warm,pavementLine(length(p-vec2(0.,.93))-1.33,.082,w));
 mat=mix(mat,pale,1.-smoothstep(.065-w,.08+w,arms));
 mat=mix(mat,bronze,pavementLine(crown-.192,.088,w));
 float halfV=abs(p.x)-.686;
 float bar=max(halfV,abs(p.y-.129)-.055);
 mat=mix(mat,bronze,1.-smoothstep(-w,w,bar));
 return mix(mat,warm,pavementLine(crown,.093,w));
}
// Returns the finished stone and the weight of pavement remaining above
// the irregular edge. The rain and the actors' shadows follow afterwards.
vec4 guildPaving(vec3 p,vec3 eye,float d,out float lacquer){
 lacquer=0.;
 if(d>=226.)return vec4(0.);
 bool west=p.x< -585.&&p.y<1550.;
 bool port=p.x>526.&&p.y<1510.;
 bool civic=p.y>2550.&&p.y<2840.;
 if(!(west||port||civic))return vec4(0.);
 vec2 here=west?vec2(-885.,1170.):port?vec2(806.,1060.):vec2(94.,2700.);
 vec2 c=p.xy-here;
 if(max(abs(c.x),abs(c.y))>103.75)return vec4(0.);
 // The fronts of the buildings and the underlying triangulation meet at
 // different elevations. Survey the footprint once on a shared chart so
 // the look of the ground continues through the join. East of the last
 // harbour lane the towpath has a separate surfacing scheme.
 float threshold=-2.;
 if(villageFires>1.5){
  vec2 address=(c*2.45+vec2(west?256.:port?768.:1280.,768.))*vec2(1./2048.,1./1024.);
  threshold=textureLod(villageMap,address,.0).g*(255./21.)-.85;
 }
 vec2 axis=west?vec2(.99997637,.006877):port?vec2(.97059,.240717):vec2(.98753,-.157421);
 mat2 loom=mat2(axis.x,axis.y,-axis.y,axis.x);
 vec2 q=loom*c,l=loom*sun.xy;
 vec2 ddx=dFdx(c),ddy=dFdy(c);
 float w=max(.001,.447*max(length(ddx),length(ddy)));
 float t=q.y;
 float x=q.x-(west?(t>0.?.00227:.000081)*t*t:port?-.000683*t*t:-.000557*max(t,0.)*max(t,0.));
 float offset=abs(x);
 float broad=rainFlux(c,.028),fine=rainFlux(c.yx,.287);
 float grit=rainFlux(c,1.51);
 float torn=(broad-.5)*2.31+.763*(fine-.5)+.332*(grit-.5);
 float lengthwise=1.-smoothstep(civic?34.:28.,civic?57.:46.,abs(t)+4.*torn);
 float limit=(civic?12.7:west?8.91:9.62)+1.3*torn;
 float inset=1.-smoothstep(limit-1.16,limit+.184,offset);
 float width=west?4.43:port?4.68:5.51;
 float approach=lengthwise*inset;
 // The path to the fish quay turns at the surveyed fork, leaving the
 // longitudinal channel under the covered crossing.
 vec2 local=q-vec2(0.,port?8.956:west?-2.28:1.21);
 vec2 branch=port?vec2(.9785*local.x+.2062*local.y,-.2062*local.x+.9785*local.y):
     west?vec2(local.x,local.y+.048*local.x):vec2(local.x,local.y);
 float turn=(1.-smoothstep(2.87,5.46,abs(branch.y)+torn))*
       (1.-smoothstep(14.65,22.28,abs(branch.x)+2.*torn));
 if(port)turn*=smoothstep(-.5,1.,branch.x);
 if(civic)turn*=1.-smoothstep(-11.,-4.,branch.x);
 // Stay within the swept ground. At the last cottages the broken
 // courses give way to the garden, before its first flower clumps.
 float margin=civic?1.-smoothstep(46.3,51.19,length(c*vec2(1.,.868))+torn*.49):
                    1.-smoothstep(33.79,38.18,length(c)+torn*.49);
 float planned=max(approach,turn)*margin;
 float yard=smoothstep(-.523,-.037,threshold+.245*(grit-.5)+.259*(fine-.5));
 float weight=max(planned,yard)*(1.-smoothstep(114.,226.,d));
 if(weight<.002)return vec4(0.);
 vec3 cool=port?vec3(.038,.078,.092):civic?vec3(.074,.077,.092):vec3(.108,.121,.082);
 vec3 light=port?vec3(.363,.348,.258):civic?vec3(.362,.304,.212):vec3(.317,.245,.149);
 vec3 brick=west?vec3(.254,.135,.075):port?vec3(.283,.091,.043):vec3(.189,.097,.062);
 vec3 brass=mix(vec3(.171,.103,.026),vec3(.387,.261,.094),smoothstep(.33,.68,broad+.326*(fine-.5)));
 vec3 warm=west?vec3(.214,.164,.111):port?vec3(.184,.184,.161):vec3(.207,.167,.126);
 // Surveyors' rows run parallel to the working frontage. The diagonal
 // changes direction with the timber rows at the saw yard.
 vec3 grain=vec3(1.);
 float wear=1.-smoothstep(21.,66.,d);
 #if defined(DETAIL_GROUND) || defined(ROAD_DRESS)
 if(wear>.001){
  // Two existing PBR beds separate flaking stone and old lime dust.
  vec3 rock=textureGrad(fieldPlates,vec3(c*.963,2.),ddx*.963,ddy*.963).rgb;
  vec3 dust=textureGrad(fieldPlates,vec3(c.yx*.372,1.),ddx.yx*.372,ddy.yx*.372).rgb;
  grain=clamp(vec3(.317)+rock*.641+dust*.745,.447,1.63);
  grit=clamp(grit+wear*(.65*(rock.g-.5)+.583*(dust.r-.5)),.01,.99);
 }
 #endif
 vec2 grainSlip=vec2(grit-.5,fine-.5);
 vec2 slip=vec2(.021,.038)*grainSlip+vec2(.044,.037)*vec2(fine-.5,grit-.5);
 vec2 run=(west?vec2(abs(x),t):vec2(x,t))+slip;
 vec2 uv=west?mat2(.869,-.495,.495,.869)*run:port?run.yx:run;
 float shoulder=smoothstep(width-.027,width+.016,offset);
 vec3 field=mix(warm,mix(brick,light,.224),.18+.256*shoulder);
 if(port)field=mix(warm,light,.184*shoulder);
 vec3 bed=chisel(field,uv,west?vec2(.523,.225):port?vec2(.496,.316):vec2(.62,.421),port?l.yx:l,w,grit,.5);
 float crossWalk=smoothstep(width+.127,width+.796,offset)*turn;
 if(turn>.01){
  vec3 lane=chisel(mix(field,light,.192),branch.yx,vec2(.417,.292),l.yx,w,fine,.5);
  bed=mix(bed,lane,crossWalk);
 }
 float channel=offset-width;
 float verge=1.-smoothstep(.72,.72+w,abs(channel));
 float drip=pavementLine(abs(channel)-.487,.09,w);
 vec3 lip=chisel(mix(cool,brick,west?.68:.133),vec2(channel,t),vec2(.249,.409),l,w,grit,0.);
 lip=mix(lip,light,drip);
 vec3 border=ironWeir(lip,channel+.343*slip.x,t+.141*slip.y,w,grit);
 float span=smoothstep(2.089,2.38,abs(branch.y));
 if(port&&branch.x<0.||civic&&branch.x>0.)span=1.;
 bed=mix(bed,border,verge*span);
 float track=1.-smoothstep(.02,.548,abs(offset-1.097+.39*(broad-.5)));
 bed*=1.-.105*track*(.74+.36*fine);
 float font=length(local);
 float polish=0.;
 if(font<5.5){
  float angle=atan(local.y,local.x+.000001);
  float size=civic?4.477:port?3.895:3.351;
  float measure=font/size;
  float edge=1.-smoothstep(size-.028-w,size+.012+w,font);
  // Compass-drawn courses use a whole number of trapezoids in each ring.
  float index=floor(font/.247),scr=(index+.5)*.247;
  float count=max(6.,floor(6.2831853*scr/.358+.5));
  vec2 rings=vec2(angle*count*.159154943*.333,font);
  float segment=fract((angle+.289)*1.27323954);
  vec3 tile=mix(field,light,.285);
  if(west)tile=mix(brick,warm,.33+.23*cos(6.*angle));
  if(port)tile=mix(cool,light,.335+.493*smoothstep(.11,.91,measure));
  float ribs=pavementLine((segment-.5)*font*.7854,.083,w);
  tile=mix(tile,light,ribs);
  float crest=pavementLine(measure-.872,.047,w/size);
  float rim=max(pavementLine(measure-.962,.017,w/size),pavementLine(measure-.781,.019,w/size));
  float joints=fract(angle*(civic?60.:west?36.:48.)*.159154943+.5)-.5;
  float bars=pavementLine(joints,.094,w*2.76)*crest;
  tile=mix(tile,cool,crest);
  float metal=max(bars,pavementLine(measure-.731,.007,w/size));
  tile=mix(tile,light,rim);
  tile=mix(tile,brass,metal);
  float inside=civic?2.015:1.94;
  if(font<inside+.296){
   vec3 seal=civic?clockRose(local,font,angle,w,cool,light,brass):
     port?lakeSeal(local,w,cool,light,brick):oakStamp(local,w,cool,brick,light,brass);
   // The smallest tesserae are laid in short courses across the emblem.
   vec3 enamel=chisel(seal,local+vec2(.058,.033)+.29*slip,vec2(.103,.093),l,w,grit,.5);
   float bezel=pavementLine(font-inside,.077,w);
   tile=mix(tile,enamel,1.-smoothstep(inside-.02,inside+.011,font));
   tile=mix(tile,brass,bezel);metal=max(metal,bezel);
  }
  vec3 paved=chisel(tile,rings,vec2(.333,.247),l,w,grit,.5);
  tile=mix(tile,paved,smoothstep(inside,inside+.165,font));
  bed=mix(bed,tile,edge);
  polish=metal*edge;
 }
 vec3 warmSky=mix(vec3(1.09,.937,.829),vec3(.834,.936,1.131),fine);
 bed*=warmSky*(.455+.375*broad+.362*fine+.385*grit);
 // The fine blocks of the guilds give way to the harder, coarser
 // setts outside individual thresholds and the compacted sandy shoulder.
 if(yard>.001&&planned<.9999){
  vec2 line=west?mat2(.996,-.089,.089,.996)*q:port?vec2(-q.y,q.x):q;
  vec2 size=west?vec2(.389,.317):port?vec2(.291,.419):vec2(.488,.347);
  vec3 flag=mix(warm,cool,.236+.116*fine);
  float mottling=clamp(.257+.546*broad+.639*fine+.444*grit,.54,1.58);
  vec3 broken=chisel(flag,line+slip*1.611,size,port?vec2(-l.y,l.x):l,w,grit,.5);
  float soil=1.-smoothstep(.271,.994,threshold+.722*(fine-.5)+.58*(grit-.5));
  float moss=smoothstep(.418,.647,.73*fine+.5*broad-.32*grit);
  vec3 vergeSoil=mix(vec3(.129,.091,.062),vec3(.106,.112,.051),moss);
  float sand=smoothstep(.199,.782,.174+soil*(.316+.49*(1.-grit)));
  vec3 end=mix(broken,vergeSoil*(.716+.532*grit),sand)*mottling;
  bed=mix(end,bed,planned);
  verge*=planned;track*=planned;
 }
 // Clear tracks and green edges follow foot traffic. Leave the centre
 // legible even when the fragments of broken mortar fall below a pixel.
 float feet=smoothstep(1.88,4.96,offset+2.31*grit-.926)*(1.-smoothstep(.2,.9,crossWalk));
 float moss=feet*smoothstep(.557,.798,.889*fine+.34*broad-.263*grit);
 vec3 stain=mix(vec3(.93,1.,1.02),vec3(1.117,1.002,.868),grit);
 bed*=mix(vec3(1.),grain*stain,wear);
 bed=mix(bed,bed*vec3(.625,.813,.459),moss);
 bed+=vec3(.062,.056,.051)*wear*smoothstep(.854,.977,grit);
 // Rain collects more strongly along the casting lips and in worn ruts.
 float damp=smoothstep(.341,.686,fine+.414*(broad-.5)+.154*(grit-.5));
 float glaze=.45+.21*damp+.22*track+.21*verge;
 vec3 n=normalize(vec3(.068*vec2(grit-.5,fine-.5),1.));
 float shine=pow(max(.0,dot(reflect(-eye,n),sun)),183.);
 bed+=vec3(1.,.735,.372)*polish*(.018+shine*.81);
 lacquer=clamp(glaze,.036,1.);
 return vec4(bed,weight);
}
`;

