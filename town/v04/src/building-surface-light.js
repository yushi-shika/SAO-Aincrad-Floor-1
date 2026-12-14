// The square uses solar irradiance divided by pi and a correlated Smith
// function. Keep the same convention for both kinds of country geometry.
import {eveningLight} from './evening-windows-glsl.js';
export const optics=`
${eveningLight}
uniform highp vec4 facadeLamps[4];
float fifth(float x){return sq(sq(x))*x;}
float lobe(float nv,float nl,float nh,float width2){
 float a=max(.00012,width2),d=nh*nh*(a-1.)+1.;
 float m=nl*sqrt(a+(1.-a)*nv*nv)+nv*sqrt(a+(1.-a)*nl*nl);
 return min(28.,.5*nl*a/max(.000001,d*d*m));
}
vec3 schlick(vec3 f0,float v){return f0+(1.-f0)*fifth(1.-sat(v));}
vec3 streetSky(vec3 n,float ao){
 vec3 bounce=vec3(.342,.281,.219);
 vec3 sky=vec3(.491,.547,.648);
 float upper=sat(.49+.51*n.z);
 vec3 light=mix(bounce,sky,upper);
 #ifdef YARD_FINISH
 light+=vec3(.068,.066,.062)*(1.-n.z);
 #endif
 // Cool sky on the open side, a warm return under the wooden eave.
 float side=dot(n.xy,sun.xy);
 light+=vec3(.062,.048,.029)*max(.0,side)*ao;
 light*=1.+.094*min(.0,side);
 return light;
}
vec3 streetReflection(vec3 r,vec3 ambient,float gloss,float access){
 vec3 ground=ambient*vec3(.526,.431,.354);
 float sky=smoothstep(-.159,.248,r.z);
 vec3 value=ground;
 if(sky>.001){
  float lod=max(.76,8.26+1.938*log2(max(.031,gloss)));
  vec3 air=min(skyRadiance(r,lod),vec3(3.91));
  value=mix(ground,air*(.415+.581*access),sky);
 }
 return mix(value,ambient*.741,.906*gloss*gloss);
}
vec3 enamel(vec3 tint,vec3 n,vec3 v,vec3 p,float ao,float shade,float d){
 float reach=1.-smoothstep(12.,39.,d);
 float stain=grain(p*.648)-.5, ripple=grain(p*vec3(.367,.367,6.12))-.5;
 vec3 N=normalize(n+reach*vec3(.026*stain,.025*ripple,.047*ripple));
 vec3 R=reflect(-v,N),H=normalize(v+sun+vec3(1.e-6));
 float nv=clamp(dot(v,N),.004,1.),nl=sat(dot(N,sun)),nh=sat(dot(N,H));
 vec3 air=streetSky(N,ao);
 float rough=.236+.09*stain+.123*(1.-reach);
 vec3 reflected=streetReflection(R,air,rough,ao);
 // Bright kiln glaze over coloured stoneware, with a softer reflected
 // line at the horizon and a slightly darker deposit at the turning.
 float gloss=.055+.767*fifth(1.-nv);
 float spec=.054*lobe(nv,nl,nh,sq(sq(rough))+.0021);
 float horizon=1.-smoothstep(.014,.104,abs(R.z-.123-.037*stain));
 reflected+=vec3(.562,.599,.643)*horizon*reach;
 vec3 clay=tint*(.779+.433*stain+.431*ripple*reach);
 vec3 bounce=air*(.17+.947*ao)+solar*shade*(.085+.86*nl);
 vec3 transmitted=tint*(.083+.117*sat(dot(v,-sun)))*sq(1.-nv)*ao;
 return clay*bounce*(1.-.72*gloss)+gloss*reflected*ao+spec*shade*solar+transmitted;
}
vec3 finishLight(Finish f,vec3 face,vec3 v,float ao,float shade,float fade,float d){
 vec3 n=f.normal;
 float rough=clamp(f.rough,.201,.937);
 vec3 light=streetSky(n,ao);
 float nl=sat(dot(n,sun));
 float back=smoothstep(-.124,.098,dot(face,sun));
 vec3 direct=solar*shade*back;
 vec3 bounce=light*ao+vec3(.038,.027,.017)*(1.-ao);
 if(fade<=.001)return f.base*(bounce+direct*nl);
 vec3 H=normalize(v+sun+vec3(.000001));
 float nv=clamp(dot(n,v),.026,1.),nh=sat(dot(n,H)),vh=sat(dot(H,v));
 // Widen the specular lobe, not the albedo, when a pixel spans multiple
 // normal directions. No view-dependent dither or sparkling on ridges.
 vec3 nx=dFdx(n),ny=dFdy(n);
 float width2=sq(sq(rough))+.13*min(.16,dot(nx,nx)+dot(ny,ny));
 vec3 metal=clamp(f.base*1.32,.087,.967);
 vec3 f0=mix(vec3(.034),metal,f.metal);
 vec3 fresnel=schlick(f0,vh);
 vec3 spec=direct*(lobe(nv,nl,nh,width2)*fresnel);
 // Integrate very small polished details into a broader highlight. The
 // nonlinear shoulder affects only the direct specular peak, preserving
 // hue, diffuse contrast and all low-intensity environment lighting.
 float shoulder=mix(6.91,1.91,smoothstep(5.,48.,d));
 float peak=max(spec.r,max(spec.g,spec.b));
 spec*=shoulder/(shoulder+max(.0,peak-.73));
 float open=ao*(.538+.462*ao);
 vec3 R=reflect(-v,n);
 float clear=sat(f.coat);
 float gloss=mix(rough,.193,clear*.79);
 // Rough pigment reflects a broad sky hemisphere. Reserve the detailed
 // environment lookup for a resolvable glint or a genuine rain film.
 float shoulderEnd=tier<1.5?.566:.747;
 float sharp=1.-smoothstep(shoulderEnd-.135,shoulderEnd,gloss);
 vec3 env=light*mix(vec3(.526,.444,.401),vec3(1.636,1.721,1.837),smoothstep(-.27,.337,R.z));
 if(sharp>.001)env=mix(env,streetReflection(R,light,gloss,ao),sharp);
 vec3 F=mix(schlick(f0,nv),f0,min(1.,1.07*rough));
 spec+=env*F*open*(1.-.471*rough);
 spec+=f.metal*f0*light*(.201+.379*ao);
 if(clear>.066){
  // The rain film is smoother than the pores underneath. Thin vertical
  // runs darken porous stone but do not turn it into a horizontal mirror.
  vec3 coatN=normalize(mix(n,face,clear*.639));
  float cv=sat(dot(coatN,v)),ch=sat(dot(coatN,H)),cl=sat(dot(coatN,sun));
  float cf=.022+.476*fifth(1.-cv);
  spec+=clear*smoothstep(.066,.146,clear)*(cf*env*open+.031*direct*lobe(max(.037,cv),cl,ch,.0036+.024*width2));
 }
 vec3 base=f.base*(1.-fade*(.053+.947*f.metal));
 return base*(bounce+direct*nl)+fade*spec;
}

// Local bounce from the nearest lanterns. Last few metres of the beam
// and the back of the receiving surface fade out. Finite emitter size
// keeps the iron cage from flashing white when it grazes the glass.
vec3 lamplight(Finish f,vec3 p,vec3 face,vec3 v,float d){
 if(facadeLamps[0].w<=0.||d>21.||(twilight<=0.&&d>10.))return vec3(0.);
 vec3 sum=vec3(0.);
 float t=smoothstep(.0,.93,twilight);
 vec3 refl=mix(vec3(.046),max(f.base,vec3(.092)),f.metal);
 for(int i=0;i<4;i++){
  vec4 source=facadeLamps[i];
  if(source.w<=0.)break;
  vec3 L=source.xyz-p;
  float r2=dot(L,L);
  if(r2>=10.)continue;
  L*=inversesqrt(max(.000001,r2));
  float side=smoothstep(-.19,.12,dot(face,L));
  float incident=sat(dot(f.normal,L));
  float power=source.w*side*(1.-smoothstep(3.2,10.,r2))/(.213+r2);
  vec3 H=normalize(L+v+vec3(1.e-6));
  float shine=sat(dot(H,f.normal));
  float glaze=1.-min(.94,f.rough*(1.-.56*f.coat));
  float gleam=pow(shine,7.+43.*glaze)*(.143+1.57*glaze)*incident;
  sum+=power*(f.base*(.115+.885*incident)*(1.-f.metal*.68)+gleam*refl);
 }
 return sum*mix(.124*(1.-skyTime.x)*(1.-smoothstep(6.,10.,d)),1.48,t)*vec3(1.,.428,.129)*(1.-smoothstep(13.,21.,d));
}

// Folded drapes sit behind splayed openings. Each pane of hand-blown
// glass tips independently, catching a different portion of the same
// sky. The curtain is behind the glazing. The lead stays on the frame.
vec3 panes(vec2 uv,vec3 n,vec3 v,vec3 dye,vec3 p,float ao,float shade,float d,bool domestic){
 bool windowPane=chart.w< -1.5;
 float seed=fract(dot(dye,vec3(4.63,8.17,12.61))+(windowPane?.618034*chart.z:.0));
 vec4 lamp=vec4(1.83,.782,.231,1.);
 if(chart.w< -2.5&&chart.w> -3.5)lamp=eveningGlow(uv.y,p,seed,domestic);
 float fade=1.-smoothstep(26.,101.,d);
 float facing=clamp(dot(n,v),.023,1.);
 vec2 q=uv*(domestic?vec2(4.,5.):vec2(3.21,2.82));
 float top=domestic?step(.602,uv.y):1.;
 bool diamond=!domestic||seed>.728||seed>.418&&top>.5;
 vec2 patternQ=diamond?vec2(q.x+q.y,q.x-q.y):q;
 float lead=max(lattice(patternQ.x,.022),lattice(patternQ.y,.022));
 vec2 cell=floor(patternQ);
 float cellID=fract(dot(cell,vec2(.31781,.63277))+seed);
 float wave=grain(p*.517)-.5;
 vec3 right=vec3(n.y,-n.x,.0);
 vec3 sheet=normalize(n+fade*(right*(.049*wave+.031*(cellID-.5))+
      vec3(0.,0.,.076*wave+.029*(fract(cellID*3.47)-.5))));
 vec3 R=reflect(-v,sheet);
 vec3 air=min(skyRadiance(R,1.39+min(d*.047,5.41)),vec3(3.17));
 float skyline=.038+.042*sin(14.35*R.x)+.021*sin(33.5*R.y)+.057*wave;
 vec3 reflection=mix(vec3(.054,.061,.07),air,smoothstep(-.071,.082,R.z-skyline));
 float fresnel=.067+.51*fifth(1.-facing);
 float sunFlash=pow(sat(dot(R,sun)),194.)*shade;
 vec2 room=uv+vec2(dot(v,right),-v.z)*(.246/max(.229,facing));
 float aperture=1.,bar=0.,gold=0.;
 if(domestic){
  vec2 b=min(uv,1.-uv);
  float edge=min(b.x,b.y);
  aperture=smoothstep(.02,.113,edge);
  bar=max(max(lineAA(uv.x-.5,.023),lineAA(uv.y-.602,.021)),1.-smoothstep(.02,.043,edge));
  if(diamond){
   vec2 pane=(uv-vec2(.5,.602))*vec2(4.,5.);
   gold=lineAA(abs(seam(pane.x)+abs(pane.y-1.)-.351),.039)*top;
  }else{
   gold=max(lineAA(uv.y-.914,.014),lineAA(uv.y-.858,.004));
   lead=max(lead,max(lineAA(uv.x-.067,.006),lineAA(uv.x-.933,.006)));
  }
 }else{
  room.x=fract(room.x*.84+.17*seed);
  room.y=fract(room.y*.44+.31*seed);
 }
 float foldPhase=room.x*61.+5.62*seed+2.09*room.y;
 float folds=sin(foldPhase)*(1.-smoothstep(.96,3.21,fwidth(foldPhase)));
 float skirt=.21+.085*sin(room.y*4.3+seed*3.32)+.021*folds;
 float hem=min(room.x,1.-room.x)-skirt;
 float drape=1.-smoothstep(-.013,.013,hem);
 float lace=lineAA(hem+.034,.006)-.32*lattice(room.x*21.42,.04);
 vec3 curtain=mix(vec3(.109,.059,.03),vec3(.51,.337,.168),seed)*(.641+.183*folds+.201*lace);
 float core=1./(1.+28.*dot(room-vec2(.37+.33*seed,.409),room-vec2(.37+.33*seed,.409)));
 vec3 inside=mix(vec3(.014,.012,.009)+dye*.202,curtain,drape*.826);
 inside=mix(inside,vec3(.016,.028,.04)+dye*.416,top*.55*step(.361,seed));
 inside*=mix(.19,1.,aperture)*(.336+.721*ao);
 // No occupancy on skylights, water, ornamental gems or a solid vault.
 float lit=windowPane?smoothstep(.06+.34*seed,.78+.18*seed,twilight)*smoothstep(.151,.41,seed):0.;
 inside+=lamp.rgb*(lamp.a*lit)*aperture*(.394+.786*core+.171*folds*drape+.071*cellID);
 vec3 reflected=reflection*fresnel*(.447+.684*ao)+sunFlash*solar*.546;
 vec3 pane=inside+reflected*(.53+.47*aperture);
 vec3 trim=mix(vec3(.028,.021,.017),vec3(.286,.145,.038),gold)*(.422+.637*ao);
 pane=mix(pane,trim,max(lead,gold)*.84*fade);
 return mix(pane,vec3(.062,.034,.019)*(.53+.611*ao),bar*fade);
}
vec3 lanternGlass(vec3 p,vec3 n,vec3 v,vec3 dye,float d,bool shut){
 float toward=sat(dot(n,v));
 float near=1.-smoothstep(4.,18.,d);
 float mottling=(grain(p*2.4)-.5)*near;
 float height=chart.w< -2.5?chart.x:.51;
 float core=1.-smoothstep(.024,.58,abs(height-.442-.113*mottling));
 float edge=sq(1.-toward);
 vec3 flame=mix(vec3(1.43,.395,.063),vec3(3.39,1.611,.423),core*(1.-.66*edge));
 vec3 lit=(flame+dye*vec3(.427,.261,.143))*(.732+.262*toward+.433*mottling)*(.856+.393*twilight);
 // Clear amber glazing catches a soft reflection of the sky when unlit.
 vec3 backing=mix(vec3(.064,.038,.019),vec3(.263,.163,.071),core);
 vec3 lampOff=(backing+.096*dye)*(.79+.31*mottling+.187*sat(dot(sun,n)));
 lampOff+=streetSky(n,.86)*(.067+.42*edge);
 return mix(lit,lampOff,shut?1.:smoothstep(0.,.67,skyTime.x));
}
vec3 lanternGlass(vec3 p,vec3 n,vec3 v,vec3 dye,float d){
 return lanternGlass(p,n,v,dye,d,false);
}`;
