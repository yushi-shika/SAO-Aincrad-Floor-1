// Work in each plot's actual orientation, not a screen-space decal.
// Keep the winding dirt road through the fields. Each apron is a local
// repair in stone, with the outer courses giving way to grass and gravel.
export const courts={
 market:[1,16],arcade:[2,9],pilgrim:[3,9],cut:[4,9],abbey:[5,7],lens:[6,7],
 boughs:[5,6],roses:[6,6],chimes:[6,5],hostel:[4,6],postern:[4,6],
 field_dove:[7,4.2],field_sunring:[8,5.4],field_turn:[9,8.44]
};
// Ground repairs survive beyond the high-resolution shadow atlas. The 14
// plots are far apart. At most six of their 510 m discs overlap, even at
// the inn. Two vec4s per disc, no allocation or texture fetch on a miss.
export function courtSurvey(U,sites){
 const records=sites.filter(site=>courts[site.id]).map(({x,y,yaw,id})=>
  [x,y,Math.cos(yaw),Math.sin(yaw),...courts[id]]);
 const data=new Float32Array(48);
 U.stonePlots={value:data};U.stoneCount={value:0};
 return (eye)=>{
  let n=0;
  for(const [x,y,c,s,key,r] of records){
   if((x-eye.x)**2+(y-eye.y)**2>=510**2)continue;
   const base=8*n++;
   data[base]=x;data[base+1]=y;data[base+2]=c;data[base+3]=s;
   data[base+4]=key;data[base+5]=r;
  }
  U.stoneCount.value=n;
 };
}
export const paving=`
uniform vec4 court;
uniform vec4 stonePlots[12];
uniform int stoneCount;
float edging(float dist,float r){
 float w=max(.0014,.579*fwidth(dist));
 return (1.-smoothstep(max(0.,r-w),r+w,abs(dist)))*min(1.,1.57*r/w);
}
float apronRect(vec2 q,vec2 wh){
 vec2 d=abs(q)-wh;
 return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
}
float marbleInlay(vec2 q,float r,float d,vec3 gold,inout vec3 paving){
 // In the market, the four long points indicate the three roads and home.
 float a=atan(q.y,q.x);
 float sector=a*1.273239545;
 float az=abs(fract(sector+.5)-.5)*.78539816;
 float major=.78+.22*cos(3.1415926536*floor(sector+.5));
 float u=cos(az)*r, v=sin(az)*r;
 float ray=(u/major+6.01*v)*.5;
 float border=abs(r-2.729);
 float local=1.-smoothstep(2.79,2.81,r);
 if(local>.01){
  float spike=1.-smoothstep(.974,1.017,ray);
  float facet=step(.0,sin(8.*a));
  float band=min(abs(r-2.273),abs(r-2.643));
  float ring=max(edging(band,.043),edging(r-2.025,.023));
  float key=max(edging(r-2.81,.022),edging(ray-1.01,.026));
  float around=abs(fract(a*7.639437+.5)-.5);
  float ticks=edging(around,.072)*edging(r-2.46,.152);
  vec3 filling=mix(vec3(.032,.063,.072),vec3(.107,.134,.132),.5+.5*cos(28.*a));
  vec3 face=mix(filling,mix(vec3(.416,.317,.166),vec3(.756,.659,.424),facet),spike);
  face=mix(face,vec3(.54,.47,.323),1.-smoothstep(.285,.297,r));
  float brass=max(max(ring,key),max(ticks,edging(r-.36,.034)));
  face=mix(face,gold,brass);
  paving=mix(paving,face*(.695+1.07*paving.r),local);
 }
 return max(local,edging(border,.012));
}
vec3 bearingStone(vec3 p,vec3 base,vec3 eye,float d,float track,float ditherStone){
 if(stoneCount==0||d>=476.)return base;
 vec2 q=vec2(0.);
 float shape=0.,radius=0.;
 for(int i=0;i<6;i++){
  if(i>=stoneCount)break;
  vec4 row=stonePlots[2*i];
  vec2 delta=p.xy-row.xy;
  if(dot(delta,delta)>29.*29.)continue;
  q=mat2(row.z,row.w,-row.w,row.z)*delta;
  shape=stonePlots[2*i+1].x;
  radius=stonePlots[2*i+1].y;
  break;
 }
 if(shape==0.)return base;
 float grime=rainFlux(p.xy,.171);
 float split=rainFlux(p.yx,.741);
 float disorder=(.5-grime)*1.31+(.5-split)*.57+.22*(.5-ditherStone);
 vec2 centre=q;
 float edge,cycle=0.;
 if(shape==1.){
  centre.y-=3.35;
  float sunburst=length(centre)-9.71;
  float gallery=apronRect(q-vec2(.46,1.81),vec2(10.55,7.072))-.53;
  float scales=apronRect(q-vec2(7.63,14.44),vec2(5.847,4.976))-.85;
  float clock=length(q-vec2(-6.46,22.3))-4.07;
  float west=apronRect(q-vec2(-4.8,15.9),vec2(2.93,6.39));
  edge=min(min(sunburst,gallery),min(min(clock,west),scales));
  edge=min(edge,max(track-2.769,length(centre)-22.55));
  cycle=1.;
 }else if(shape==2.){
  edge=max(track-3.68,abs(q.y)-10.65);
  edge=min(edge,length(q)-8.691);
 }else if(shape==3.){
  edge=max(track-3.949,abs(q.y)-17.0);
  edge=min(edge,apronRect(q,vec2(9.1,5.8)));
 }else if(shape==9.){
  edge=min(apronRect(q,vec2(7.14,3.88)),apronRect(q,vec2(2.03,4.63))-.246);
  if(max(abs(q.x)-6.93,abs(q.y)-3.654)<.0)disorder=min(.0,disorder);
 }else if(shape==8.){
  edge=min(apronRect(q,vec2(3.75,3.93)),apronRect(q-vec2(0.,-.45),vec2(1.06,4.53))-.26);
  edge=min(edge,apronRect(q-vec2(3.68,1.98),vec2(.71,1.14)));
 }else if(shape==7.){
  vec2 b=abs(q);
  edge=max(max(b.x,b.y),.70710678*(b.x+b.y))-3.931;
  edge=min(edge,apronRect(q,vec2(1.213,4.93))-.25);
  cycle=2.;
 }else if(shape==4.){
  edge=max(track-3.377,abs(q.y)-radius*1.34);
 }else{
  edge=max(track-2.57,abs(q.y)-radius*1.37);
  edge=min(edge,length(q)-radius*.795);
 }
 float blendOut=smoothstep(230.,476.,d);
 float horizon=smoothstep(108.,305.,d);
 float wear=(1.-smoothstep(-.21-.37*horizon,.477+.37*horizon,edge+disorder))*(1.-blendOut);
 // The last pavers meet the compacted road in a ragged joint.
 if(shape==1.)wear*=1.-smoothstep(21.1,22.56,length(centre)+disorder);
 if(wear<.0001)return base;
 vec2 s=q+vec2(.034,.023)*vec2(grime-.51,split-.46);
 vec2 stone=s/vec2(.644,.376);
 stone.x+=.5*mod(floor(stone.y),2.);
 vec2 unit=fract(stone)-.5;
 vec2 joint=(.5-abs(unit))*vec2(.644,.376);
 float bevel=min(joint.x,joint.y);
 float key=fract(dot(floor(stone),vec2(.367243,.877653)));
 float tint=.791+.235*key+.109*grime+.126*(split-.43);
 float cool=smoothstep(.232,.79,key+.215*(grime-.5));
 vec3 ash=mix(vec3(.362,.285,.219),vec3(.214,.209,.197),cool);
 if(shape==2.||shape==5.)ash*=vec3(1.115,1.16,1.177);
 if(shape==8.)ash*=vec3(1.099,.764,.618);
 if(shape==4.)ash*=vec3(.824,.846,.872);
 #ifdef DETAIL_GROUND
 vec3 mineral=clamp(plate(s*.474,2.),.47,1.62);
 vec3 speckle=clamp(plate(s*.417,3.),.39,1.84);
 ash*=mix(mineral,speckle,.251)*.445+.555;
 #endif
 float scale=1.-smoothstep(14.,34.,d);
 float channel=edging(bevel,.0089);
 float ledge=edging(joint.y-.015,.006)*step(0.,unit.y)+edging(joint.x-.015,.006)*step(.0,unit.x);
 vec3 slabs=ash*tint*(1.-.764*channel+.247*ledge*scale);
 float radius0=length(centre);
 if(shape==8.){
  // A hexagonal flower cut into the cooler red hearth tiles. The angles
  // are the same as the edge of the wax cakes drying on the table.
  vec2 u=abs(q);
  float hex=max(u.x,dot(u,vec2(.5,.8660254)));
  float inlay=edging(hex-.618,.046)+edging(hex-.207,.069);
  float baseTrim=edging(max(u.x-1.227,u.y-3.543),.059);
  float spoke=edging(min(abs(.8660254*u.x-.5*u.y),u.y),.012)*(1.-smoothstep(.562,.615,hex));
  slabs=mix(slabs,vec3(.028,.079,.071)*tint,min(1.,baseTrim+.99*inlay));
  slabs=mix(slabs,vec3(.557,.285,.093)*tint,min(1.,spoke+edging(hex-.707,.016)+edging(hex-.292,.016)));
 }else if(shape==9.){
  // Local oak boards over the dry threshing floor. The narrow polished
  // channel at either side of the centre line is where the sheaves go.
  vec2 board=q.yx*vec2(3.68,.657);
  float row=floor(board.x);
  board.y+=floor(row*.37+.4)*.309;
  vec2 uv=fract(board);
  vec2 seam=.5-abs(uv-.5);
  float gap=edging(seam.x,.022)+edging(seam.y,.0035);
  float nail=length((abs(uv-.5)-vec2(.289,.449))*vec2(.272,1.522));
  float hash=fract(11.017*fract(31.91*row+.815*floor(board.y)));
  float bark=.762+.321*hash+.092*split;
  float growth=rainFlux(q*vec2(.52,11.4),1.41);
  float stripe=smoothstep(.205,.99,growth);
  vec3 timber=mix(vec3(.217,.098,.039),vec3(.507,.275,.116),.21+.55*hash+.144*stripe);
  timber*=bark*(.875+.174*growth+.11*grime);
  // Quarter-sawn rings bend around a knot. Fade by projected texel size.
  if(d<18.){
   vec2 st=(uv-vec2(.29+.399*hash,.29+.413*fract(hash*12.137)))*vec2(.272,1.522);
   float t=length(st*vec2(1.42,.668));
   float hasKnot=smoothstep(.494,.826,hash);
   float axis=uv.x+.071*sin(3.44*uv.y+8.261*hash)+.045*sin(8.73*uv.y+hash*15.);
   axis+=.61*hasKnot*exp(-t*21.)*sin(15.31*st.x);
   float lines=6.2831853*(17.28*axis+1.565*growth+.146*grime+hash*14.82);
   float on=1.-smoothstep(.64,3.2,fwidth(lines));
   float knot=(1.-smoothstep(.004,.029,t))*hasKnot;
   float grain=.084*cos(lines)+.149*sin(.3613*lines)+.081*pow(.5+.5*sin(1.94*lines),3.);
   timber*=1.+(grain*on-.76*knot+.048*(ditherStone-.5))*scale;
   #ifdef DETAIL_GROUND
   vec3 finish=plate(q*vec2(.148,1.241)+vec2(hash,hash*1.77),3.);
   timber*=mix(vec3(1.),clamp(finish,.33,1.877),.323*scale);
   #endif
  }
  timber*=1.-.73*clamp(gap+.933*edging(nail,.012),0.,1.);
  timber*=1.+.44*edging(uv.x-.052,.017)*scale;
  float sweep=edging(abs(q.x)-1.431,.06)+.53*edging(abs(q.x)-1.581,.023);
  timber=mix(timber,timber*vec3(1.37,1.47,1.274),sweep);
  float threshold=abs(q.y)-3.55;
  float wood=(1.-smoothstep(-.012,.012,threshold))*(1.-smoothstep(2.317,2.337,abs(q.x)));
  float rim=edging(abs(q.x)-2.263,.049)*step(abs(q.y),3.55);
  slabs=mix(slabs*vec3(1.13,.93,.817),timber,wood);
  slabs=mix(slabs,vec3(.079,.043,.018)*tint,rim);
  float stoneEdge=edging(threshold-.146,.142)*step(abs(q.x),2.334);
  slabs=mix(slabs,vec3(.235,.127,.043)*tint,stoneEdge*.851);
 }else if(cycle>1.5){
  // Eight ribs meet at a turned seed boss. The long brass leaf points
  // through the open southwest bay at the mill spindle.
  vec2 a0=abs(q);
  float ratio=max(max(a0.x,a0.y),.70710678*(a0.x+a0.y));
  float ring=edging(ratio-2.449,.137);
  float brass=edging(ratio-2.296,.016)+edging(ratio-2.608,.018);
  vec2 shaft=vec2(q.x-q.y,q.y+q.x)*.70710678;
  float leaf=abs(shaft.y)-.157*max(0.,1.-abs(shaft.x-1.64)*1.38);
  float solid=(1.-smoothstep(-.018,.019,leaf))*smoothstep(.828,1.,shaft.x)*(1.-smoothstep(2.32,2.391,shaft.x));
  float hub=edging(radius0-.28,.193)+edging(radius0-.518,.024);
  float spoke=min(min(a0.x,a0.y),.70710678*abs(a0.x-a0.y));
  float ray=edging(spoke,.017)*(1.-smoothstep(2.231,2.31,ratio));
  slabs=mix(slabs,vec3(.044,.083,.079)*tint,clamp(ring+ray+.42*hub,.0,1.));
  slabs=mix(slabs,vec3(.626,.376,.137)*tint,clamp(solid+brass+.77*hub,.0,1.));
 }else if(cycle>.5){
  vec3 brass=vec3(.591,.355,.104)*(1.101+.355*(split-.5));
  float ring=edging(radius0-5.679,.18);
  float inner=edging(radius0-5.372,.046)+edging(radius0-5.991,.041);
  slabs=mix(slabs,vec3(.064,.088,.081)*tint,ring);
  slabs=mix(slabs,brass*tint,min(1.,inner));
  marbleInlay(centre,radius0,d,brass,slabs);
 }
 float rain=clamp(.929+.144*grime-channel*.632,.0,1.);
 if(shape==9.)rain*=mix(.038,1.,smoothstep(3.58,4.46,abs(q.y)));
 if(shape==8.)rain*=mix(.195,1.,smoothstep(2.92,4.3,max(abs(q.x),abs(q.y))));
 // Preserve the plaza and its border. Distant subpixel seams converge
 // on the mean of the warm flagstones instead of sparkling at grazing angles.
 vec3 chalk=vec3(.257,.222,.193)*(.82+.23*grime+.13*split);
 if(shape==2.||shape==5.)chalk*=vec3(1.115,1.16,1.177);
 if(shape==8.)chalk*=vec3(1.099,.764,.618);
 if(shape==4.)chalk*=vec3(.824,.846,.872);
 vec3 stoneLight=rainStone(mix(slabs,chalk,horizon*mix(.63,.91,smoothstep(6.2,7.,radius0))),p,eye,d,rain);
 return mix(base,stoneLight,wear);
}
`;

