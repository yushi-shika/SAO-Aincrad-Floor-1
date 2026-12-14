// Painter's palette shared by the civic buildings and the roadside architecture.
// These are material IDs, never bank offsets. The two banks are repacked on phones.
//   0 lime, 1 beam, 2 cut stone, 3 tile, 4 domestic glass, 5 path, 6 rock,
//   7 lamp, 8 metal, 9 canvas, 10 oak door, 11 slate, 12 dressed limestone,
//   13 oxidised copper, 14 carved oak, 15 old render, 16 ornamental glass,
//   17 blockwork, 18 iron, 19 leaves, 20 petals, 21 gilding, 22 single plank,
//   23 fired clay, 24 sawn timber, 25 carved column, 26 leaded spandrel,
//   27 carved marble, 28 channel, 29 end grain, 30 mosaic, 31 velvet shadow.
export const joinery=`
float lineAA(float a,float halfWidth) {
 float aa=max(.0003,.62*fwidth(a));
 return (1.-smoothstep(max(.0,halfWidth-aa),halfWidth+aa,abs(a)))*min(1.,1.64*halfWidth/aa);
}
float lattice(float a,float w) {
 float px=max(.0003,fwidth(a));
 return (1.-smoothstep(max(.0,w-.55*px),w+.55*px,abs(fract(a+.5)-.5)))
     *min(1.,1.75*w/px)*(1.-smoothstep(.28,.84,px));
}
float seam(float v){return abs(fract(v+.5)-.5);}
vec3 wornNormal(vec3 n,vec2 ux,vec2 uy,vec3 dx,vec3 dy,vec2 tilt){
 vec3 a=cross(dy,n),b=cross(n,dx);
 vec3 t=a*ux.x+b*uy.x, s=a*ux.y+b*uy.y;
 float inv=inversesqrt(max(1.e-16,max(dot(t,t),dot(s,s))));
 return normalize(n+(t*tilt.x+s*tilt.y)*inv);
}
// Same colour, tangent-normal and roughness scans as the square. Measure the
// texture width in metres and keep the lime, mineral or dye of the plot.
void dressed(inout vec3 albedo,inout vec3 n,inout float rough,float kind,vec2 coord,
             vec3 dx,vec3 dy,float fade,float stain){
 int plate=61;
 vec3 mean=vec3(.209,.170,.097);
 vec2 uv=coord*.309;
 float weight=.69,strength=.88;
 if(kind==1.||kind==24.||kind==29.){
  plate=41; mean=vec3(.120,.071,.040);
  uv=(kind==24.?coord.yx:coord)*vec2(.281,.544);
  strength=1.14;weight=.926;
 }else if(kind==10.||kind==22.){
  plate=65;mean=vec3(.123,.09,.061);uv=coord*vec2(.649,.454);
  weight=1.;strength=1.026;
 }else if(kind==14.){
  plate=42;mean=vec3(.086,.025,.0047);uv=coord*vec2(.524,.715);
  weight=.61;strength=1.103;
 }else if(kind==2.){
  plate=66;mean=vec3(.304,.248,.149);uv=coord*vec2(.385,.531);
  strength=.81;weight=.91;
 }else if(kind==3.){
  plate=10;mean=vec3(.314,.084,.023);uv=coord*vec2(.216,.248)/vec2(1.,max(.38,length(n.xy)));
  strength=.666;weight=.913;
 }else if(kind==11.){
  plate=5;mean=vec3(.298,.254,.193);uv=coord*vec2(.157,.199)/vec2(1.,max(.38,length(n.xy)));
  strength=1.;weight=.837;
 }else if(kind==12.||kind==25.){
  plate=78;mean=vec3(.403,.28,.145);uv=coord*(kind==25.?.283:.477);
  strength=.533;weight=.763;
 }else if(kind==17.||kind==23.){
  plate=0;mean=vec3(.239,.178,.113);uv=coord*(kind==17.?.268:.665);
  strength=kind==17.?.72:.98;weight=.841;
 }else if(kind==15.){
  plate=6;mean=vec3(.279,.252,.203);uv=coord*.331;weight=.791;strength=.82;
 }else if(kind==9.){
  plate=144;mean=vec3(.291,.416,.622);uv=coord*1.72;
  strength=1.302;weight=.664;
 }else if(kind==13.||kind==28.){
  plate=38;mean=vec3(.047,.072,.03);uv=coord*.54;
  strength=2.31;weight=.67;
 }else if(kind==8.||kind==18.||kind==21.){
  plate=36;mean=vec3(.243,.096,.005);uv=coord*.576;
  strength=2.2;weight=kind==21.?.186:.436;
 }else if(kind==27.||kind==30.){
  plate=170;mean=vec3(.336,.276,.21);uv=coord*.391;
  strength=.542;weight=.501;
 }
 vec4 maps=matValue(plate,2);
 vec2 ux=dFdx(uv),uy=dFdy(uv);
 vec3 sample0=sRGBtoScene(pigmentValue(maps.x,uv,ux,uy).rgb);
 vec3 sample1=normalValue(maps.y,uv,ux,uy);
 vec3 variation=sample0/mean;
 float luma=dot(variation,vec3(.31,.54,.15));
 variation=mix(vec3(luma),variation,(kind==3.||kind==8.||kind==21.||kind==14.)?.132:.387);
 albedo*=mix(vec3(1.),clamp(variation,.152,2.51),weight*fade);
 n=wornNormal(n,ux,uy,dx,dy,(sample1.xy*2.-1.)*(strength*fade));
 rough=mix(rough,clamp(sample1.z,.215,.965),.53*fade);
 if(kind==10.){
  float board=coord.x*5.932+stain*.016;
  albedo*=1.-.411*lattice(board,.011)+.122*lattice(board-.032,.012);
 }
 if(kind==29.){
  float r=length(coord+vec2(-.8,.27));
  albedo*=1.-.228*lattice(r*17.+stain*.34,.057);
 }
 if(kind==25.||kind==17.||kind==2.){
  float water=smoothstep(.28,.69,stain);
  albedo*=mix(vec3(.647,.765,.602),vec3(1.062,1.037,1.),water);
 }
 if(kind==30.){
  vec2 tess=coord*15.372+stain*.156;
  float low=max(lattice(tess.x,.038),lattice(tess.y,.039));
  albedo*=1.-.428*low;
 }
}
// These windows are actual holes with splayed jambs. Paint is only used for
// the thin lead, ridges of glass, the curtained room and its reflection.
// Each casement has one normalized pair of triangles.
vec3 casement(vec2 uv,vec3 n,vec3 E,vec3 dye,vec3 p,float ao,float shade,float dist){
 float k=fract(dot(dye,vec3(6.316,4.258,13.281)));
 vec2 q=uv*vec2(4.,5.);
 float wave=texture(wearTex,p*.453).r-.5;
 float near=1.-smoothstep(23.,76.,dist);
 float glazing=step(.602,uv.y);
 float thin=max(lattice(q.x,.018),lattice(q.y,.019));
 float bars=max(lineAA(uv.x-.5,.023),lineAA(uv.y-.602,.022));
 float gold=0.;
 if(k>.447){
  vec2 cells=vec2((uv.x-.5)*4.04,(uv.y-.602)*4.84);
  float trace=max(lattice(cells.x+cells.y,.029),lattice(cells.x-cells.y,.029));
  thin=mix(thin,trace,k>.772?1.:glazing);
  float motif=abs(seam(cells.x)+abs(cells.y-.969)-.337);
  gold=lineAA(motif,.031)*glazing;
 }else{
  thin=max(thin,max(lineAA(uv.x-.064,.006),lineAA(uv.x-.936,.006)));
  gold=max(lineAA(uv.y-.911,.019),lineAA(uv.y-.864,.005));
 }
 vec2 bevel=min(uv,1.-uv);
 float edge=min(bevel.x,bevel.y);
 bars=max(bars,1.-smoothstep(.024,.042,edge));
 float transmission=smoothstep(.016,.125,edge);
 float bead=glazing*smoothstep(.246,.54,k);
 vec3 sheet=normalize(n+vec3(.014315*wave,.00872*wave,.014*sin(q.x*3.14159)*cos(q.y*3.14159)+.049*wave));
 vec3 R=reflect(-E,sheet);
 float facing=max(.001,dot(E,n));
 float fresnel=.064+.451*pow(1.-min(facing,1.),3.);
 vec3 env=min(skyRadiance(R,1.28+dist*.039),vec3(3.38));
 float horizon=.032+.032*sin(R.x*13.52)+.038*sin(R.y*53.92)+.052*wave;
 vec3 glass=mix(vec3(.039,.069,.071)*(.73+.4*wave),env,smoothstep(-.045,.045,R.z-horizon));
 // Interior shifts with the view behind the stable reveal.
 vec2 room=uv-vec2(dot(E,vec3(n.y,-n.x,0.)),E.z)*(.284/max(.18,facing));
 float folds=sin(room.x*73.+6.42*k+2.11*room.y);
 float skirt=.277+.094*sin(room.y*4.13+k*4.212)+.025*folds;
 float drape=1.-smoothstep(skirt-.015,skirt+.015,min(room.x,1.-room.x));
 float stitch=lattice(room.x*23.,.059)*.123;
 float edgeCord=lineAA(min(room.x,1.-room.x)-skirt+.043,.008)*.359;
 float apron=1.-smoothstep(.128,.157,room.y);
 float open=step(.263,k);
 vec3 silk=mix(vec3(.105,.086,.053),vec3(.615,.396,.191),open*.69)*(.576+.223*folds-stitch+edgeCord);
 float wick=1./(1.+124.*dot(room-vec2(.646,.446),room-vec2(.646,.446)));
 vec3 inside=mix(vec3(.016,.012,.006)+dye*.185+vec3(.238,.093,.021)*wick*open,silk,drape*.648);
 inside=mix(inside,vec3(.044,.026,.011),apron*.73);
 inside=mix(inside,vec3(.013,.029,.035)+dye*.54,bead);
 inside*=mix(.24,1.,transmission)*(.283+.746*ao);
 float glint=pow(max(dot(R,sun),0.),243.)*.79*shade;
 vec3 pane=inside+(glass*(.071+fresnel)*(.47+ao)+glint)*(.53+.47*transmission);
 vec3 lead=mix(vec3(.026,.018,.011),vec3(.206,.106,.034),gold);
 pane=mix(pane,lead,max(thin*near,gold)*.79);
 return mix(pane,vec3(.074,.039,.017)*(.61+.55*ao),bars);
}
`;
