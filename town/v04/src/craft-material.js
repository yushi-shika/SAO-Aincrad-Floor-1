import {restTextiles} from './west-rest-light.js';
import {roadlifeShade} from './roadlife-shade.js';
import {canopyShadow} from './groves.js';
import {common} from './deform.js';
import {stockhorseShade} from './stockhorse-shade.js';
import {swathShade} from './hayrick-light.js';
import {dairyShade} from './dairy-material.js';
import {orchardSkinShade} from './press-orchard-shade.js';
import {fishStallShade} from './fish-stall-light.js';
import {gardenLight} from './posies-light.js';
import {kilnFloorLight} from './kiln-floor-light.js';
import {kilnChart,kilnShade} from './kiln-light.js';
import {dyeBath} from './dye-bath.js';
import {courseSurface} from './flow-bed.js';
import {chartVertex,buildingSurface} from './building-surface.js';

// Keep one pair of texture units for the entire neighbourhood. One tile
// stores the sky view of a plot and the corresponding tile in the other
// texture follows the sun. Fragment location determines which plot is lit.
export const yardLight=`
uniform highp sampler2DShadow yardSun;
uniform highp sampler2D yardTop;
uniform mat4 yardProject[4];
uniform vec4 yardCentre,yardPlots[4],yardPaving[4];
vec2 yardUV(vec2 uv,int id){
 return .5*(clamp(uv,vec2(.0023),vec2(.9977))+vec2(float(id%2),float(id/2)));
}
int whichYard(vec3 p){
 float best=1584.;int found=0;
 for(int i=0;i<4;i++){
  if(yardPlots[i].w<.0001)continue;
  vec2 diff=p.xy-yardPlots[i].xy;
  float d=dot(diff,diff);
  if(d<best){best=d;found=i;}
 }
 return found;
}
float yardDay(vec3 p,float bias,int id){
 vec4 plot=yardPlots[id];
 if(plot.w<=0.)return 1.;
 vec3 q=(yardProject[id]*vec4(p,1.)).xyz*.5+.5;
 vec2 extent=abs(q.xy-.5);
 float weight=plot.w*(1.-smoothstep(.437,.495,max(extent.x,extent.y)));
 if(weight<=0.||q.z<.001||q.z>=1.)return 1.;
 vec2 px=1./vec2(textureSize(yardSun,0));
 q.z-=bias+px.x*.45;
 q.xy=yardUV(q.xy,id);
 vec2 a=vec2(.437,.879)*px,b=vec2(-.879,.437)*px;
 float shade=texture(yardSun,q)*.32;
 shade+=.17*(texture(yardSun,q+vec3(a,0.))+texture(yardSun,q-vec3(a,0.))+
              texture(yardSun,q+vec3(b,0.))+texture(yardSun,q-vec3(b,0.)));
 return mix(1.,shade,weight);
}
// Water and its impact film lie on a common receiver plane. At a
// grazing sun angle a single constant bias samples the water itself
// on one side of the filter and the wall on the other. Compare each
// texel at the actual receiver depth at its centre.
float bowlDay(vec3 p,int id){
 vec4 plot=yardPlots[id];
 if(plot.w<=0.)return 1.;
 mat4 M=yardProject[id];
 vec3 q=(M*vec4(p,1.)).xyz*.5+.5;
 vec2 extent=abs(q.xy-.5);
 float weight=plot.w*(1.-smoothstep(.437,.495,max(extent.x,extent.y)));
 if(weight<=0.||q.z<.001||q.z>=1.)return 1.;
 vec3 normal=cross(M[0].xyz,M[1].xyz);
 if(abs(normal.z)<1.e-8)return yardDay(p,.00041,id);
 vec2 px=1./vec2(textureSize(yardSun,0));
 vec2 slope=-normal.xy/normal.z;
 vec2 uv=yardUV(q.xy,id),anchor=floor(uv/px);
 vec2 delta=anchor+.5-uv/px;
 float light=0.,total=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 off=delta+vec2(float(i),float(j));
  vec2 w=max(vec2(0.),1.5-abs(off));
  float tap=w.x*w.y;
  vec2 stepUV=off*px;
  light+=tap*texture(yardSun,vec3(uv+stepUV,q.z-.000045+2.*dot(stepUV,slope)));
  total+=tap;
 }
 return mix(1.,light/total,weight);
}
float yardOcclusion(vec3 p,vec3 n,int id){
 vec4 plot=yardPlots[id];
 vec3 q=p-plot.xyz;
 if(plot.w<.001||max(abs(q.x),abs(q.y))>31.)return 1.;
 vec2 uv=.5+(q.xy+n.xy*.115)/64.;
 float d=64.-q.z;
 float sum=0.;
 for(int i=0;i<4;i++){
  vec2 a=vec2(i<2?1.:-1.,(i==0||i==2)?1.:-1.);
  vec2 b=vec2(a.y+.29*a.x,-a.x+.29*a.y);
  float s=texture(yardTop,yardUV(uv+a*.00274,id)).r*96.;
  float t=texture(yardTop,yardUV(uv+b*.0128,id)).r*96.;
  sum+=.112*smoothstep(.131,.64,d-s)+.098*smoothstep(.31,1.34,d-t);
 }
 float sky=texture(yardTop,yardUV(uv,id)).r*96.;
 sum+=.16*smoothstep(.12,.86,d-sky);
 return 1.-sum*plot.w;
}
`;
export const yardVertex=`
attribute vec4 finish;
attribute float bounce;
centroid varying float visibleSky;
varying vec3 worldPoint,eyeDir;
${chartVertex}
${kilnChart}
centroid varying vec4 tint;
void main(){
 worldPoint=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectWorld(worldPoint);
 eyeDir=eyePoint()-worldPoint;
 chart=(abs(finish.w-75./255.)<.5/255.||abs(finish.w-65./255.)<.5/255.||abs(finish.w-68./255.)<.5/255.)?vec4(uv,0.,0.):(abs(finish.w-76./255.)<.5/255.||abs(finish.w-66./255.)<.5/255.||abs(finish.w-59./255.)<.5/255.||finish.w>60.5/255.&&finish.w<62.5/255.||finish.w>68.5/255.&&finish.w<70.5/255.)?
  vec4(floor(uv/1024.)/1024.-8.,mod(uv,1024.)/511.5-1.):
  finish.w>50.5/255.&&finish.w<53.5/255.?kilnChart(uv):faceChart(uv);tint=finish;visibleSky=bounce;
}`;
export const yardFragment=common+yardLight+roadlifeShade+canopyShadow+`
uniform highp sampler3D wearTex;
centroid varying float visibleSky;
uniform highp float yardVeil;
varying vec3 worldPoint,eyeDir;
#define YARD_FINISH
centroid varying vec4 tint;
${buildingSurface}
${stockhorseShade}
${courseSurface}
${dyeBath}
${kilnShade}
${kilnFloorLight}
${gardenLight}
${dairyShade}
${orchardSkinShade}
${fishStallShade}
${swathShade}
${restTextiles}
// Chart units are metres. Interpolate the *unpacked* direction on the
// equal-area disk. Do not let an underside fold invert the lit normal.
vec3 cutHayNormal(vec2 disk,vec3 geometric){
 float r=sat(dot(disk,disk));
 vec3 smoothN=vec3(2.*disk*sqrt(1.-r),1.-2.*r);
 float c=dot(smoothN,geometric);
 return abs(c)<.34 ? geometric : c>0.?smoothN:-smoothN;
}
void main(){
 vec3 p=worldPoint;
 vec3 dx=-dFdx(eyeDir),dy=-dFdy(eyeDir);
 vec2 chartX=dFdx(chart.xy),chartY=dFdy(chart.xy);
 vec3 eye=normalize(eyeDir);
 float d=length(eyeDir);
 if(mirrorHeight>3.&&p.z<mirrorHeight-.012)discard;
 // Compute derivatives before discarding the other level's samples.
 if(yardVeil!=0.){
  float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(yardVeil>0.?threshold>=yardVeil:threshold< -yardVeil)discard;
 }
 vec3 n=normalize(cross(dx,dy));
 if(dot(n,eye)<0.)n=-n;
 vec3 normal0=n;
 float k=floor(255.*tint.w+.5);
 vec3 color=tint.rgb*tint.rgb;
 float fade=1.-smoothstep(117.,314.,d),close=1.-smoothstep(24.,60.,d);
 bool windowGlass=k==16.&&chart.w< -1.5;
 bool pane=k==16.||k==34.||(k==7.&&chart.w< -3.5);
 bool fresh=(k>36.5&&k<39.5)||k==55.||k==56.;
 bool liquid=k==41.||k==42.||k==45.;
 bool beast=k>45.5&&k<50.5;
 bool kiln=k>50.5&&k<53.5;
 bool garden=k==69.||k==70.;
 bool produce=k==66.||k==67.||k==71.||k==72.||k==73.||k==74.||k==75.;
 bool dairy=k==63.||k==64.||k==76.;
 bool fitted=k<59.&&k!=57.&&k!=54.&&!kiln&&!beast&&!liquid&&!fresh&&k!=40.&&k!=32.&&k!=33.&&k!=7.&&!pane;
 float ao=1.,sunlit=1.;
 n=k==59.||k==61.||k==62.||garden||k==66.||k==76.?cutHayNormal(chart.zw,n):kiln?stonewareNormal(chart,k==52.,n):profileNormal(n);
 Finish f=Finish(color,n,.72,0.,0.);
 if(fade>.001){
  int yardID=whichYard(p);
  vec4 here=yardPlots[yardID];
  vec3 q=p-here.xyz;
  float coverage=here.w*(1.-smoothstep(27.,32.,length(q.xy)));
  if(coverage>.0){
   float occlusion=yardOcclusion(p,normal0,yardID);
   ao=mix(1.,.58+.42*occlusion,fade*coverage);
   float bounceWeight=1.-smoothstep(38.,55.,length(q.xy+eyeDir.xy));
   ao*=mix(1.,.41+.59*sat(visibleSky),bounceWeight*coverage);
   float nd=max(0.,dot(normal0,sun));
   sunlit=k==68.?bowlDay(p+vec3(0.,0.,.007),yardID):liquid&&abs(normal0.z)>.9998?bowlDay(p,yardID):yardDay(p+normal0*(.009+.019*(1.-nd)),.000173,yardID);
   float canopy=(1.-smoothstep(1.35,6.2,q.z))*close*coverage;
   sunlit*=mix(1.,groveShadow(p),canopy);
  }
  float wash=grain(p*vec3(.123,.123,.039));
  float finishing=grain(p*.87);
  float patina=.753+.233*wash+.205*finishing+.068*grain(p*3.5);
  if(k==58.){
   // A thin stratum of warm calcite behind the polished surface.
   // Keep it in world space so the vein crosses adjoining carved plumes.
   float fold=grain(p*.116);
   float vein=grain(p*vec3(.24,.31,.65)+.078*fold);
   float line=(1.-smoothstep(.006,.051,abs(vein-.412)))*close;
   f.base*=mix(vec3(1.),vec3(.977,.99,1.)*(1.06-.083*vein)
         *mix(vec3(1.),vec3(.93,.903,.854),line),fade);
   f.rough=.364+.11*finishing;
   f.coat=.286;
   patina=mix(1.,patina,.24);
  }else if(k==75.){
   // Fish board. Wet end grain and a thin irregular brine film reside
   // on the timber itself, with the long oak grain under the film.
   vec2 uv=chart.xy;
   vec2 plank=mat2(.886995,.461779,-.461779,.886995)*uv;
   dressFace(f,1.,p,plank+vec2(.72,.21),dx,dy,d,fade,.17,ao,wash,finishing,yardID);
   float wet=grain(p*vec3(7.9,7.9,4.6));
   float brine=length((uv-vec2(.008,-.009))*vec2(4.7,12.))+.36*(wet-.5);
   float pool=(1.-smoothstep(.84,1.03,brine))*fade;
   f.base*=1.-.34*pool;
   f.rough=mix(f.rough,.282+.16*wet,pool);f.coat+=.36*pool;
  }else if(k==68.){
   vec2 cut=vec2(.18,.61)*floor(16.*color.r);
   dressFace(f,27.,p,chart.xy*1.33+cut,dx,dy,d,fade,0.,ao,wash,finishing,yardID);
   potterStone(f,p,chart.xy,d,max(length(chartX),length(chartY)));
  }else if(fitted){
   dressFace(f,k,p,chart.xy,dx,dy,d,fade,mix(12.,q.z,coverage),ao,wash,finishing,yardID);
  }
  f.base*=mix(1.,patina,fade);
 }
 vec3 lit;
 if(garden){
  lit=gardenSurface(k,color,n,p,chart.xy,chartX,chartY,eye,d,ao,sunlit);
 }else if(k==76.){
  lit=creameryPress(f,color,n,eye,p,dx,dy,chart.xy,chartX,chartY,ao,sunlit,fade,d);
 }else if(dairy){
  lit=dairyLight(k,color,p,n,dx,dy,eye,ao,sunlit,fade,d,f);
 }else if(k==66.){
  lit=fishScaleLight(color,n,eye,p,dx,dy,chart.xy,chartX,chartY,ao,sunlit,fade,d,f);
 }else if(k==67.){
  f.coat=.91;f.rough=.185;
  lit=seaGlassLight(color,n,eye,p,ao,sunlit,fade,d);
 }else if(k==73.){
  lit=iceLight(p,color,n,eye,ao,sunlit,d,max(length(dx),length(dy)));
 }else if(k==74.){
  f.base=color;f.coat=.31;f.rough=.41;
  lit=finishLight(f,n,eye,ao,sunlit,fade,d);
  lit+=color*(.14*ao+.28*sat(dot(-n,sun))*sunlit*solar);
 }else if(k==71.){
  lit=orchardBarkLight(p,n,eye,color,ao,sunlit,d,max(length(dx),length(dy)));
 }else if(k==72.){
  lit=driedAppleLight(p,n,eye,color,ao,sunlit,d,max(length(dx),length(dy)));
 }else if(k==61.){
  lit=stripeLight(chart.xy,chartX,chartY,p,n,eye,color,ao,sunlit);
 }else if(k==62.){
  lit=strandLight(chart.xy,chartX,chartY,color,n,eye,ao,sunlit);
 }else if(k==60.){
  // Granular soil, not cut masonry. Use world coordinates so grains
  // continue across tessellation edges on the damp margin of the pool.
  float screen=length(dx)+length(dy);
  float fine=1.-smoothstep(.0015,.016,screen);
  float lump=grain(p*3.78)-.5;
  float crumb=grain(p*13.15)-.5;
  float dust=grain(p*39.21)-.5;
  float glint=fine*smoothstep(.215,.351,dust-.49*crumb);
  vec3 soil=color*(.96+.416*lump+.69*crumb*close+.67*dust*fine);
  soil=mix(soil,vec3(.273,.184,.116),.45*glint);
  lit=soil*(vec3(.48,.49,.54)*ao+solar*(.074+.97*sat(dot(n,sun))*sunlit));
  lit+=vec3(.034,.03,.023)*pow(sat(dot(n,normalize(eye+sun+vec3(.0001)))),14.)*solar*sunlit;
 }else if(k==57.){
  // Deep in a stone or bronze outlet the sun cannot light the entire
  // end wall. Keep the opening dark even when the wet rim catches light.
  float lip=smoothstep(.02,.105,color.r);
  float light=sat(dot(n,sun))*sunlit*lip;
  lit=color*((.116+.36*lip)*ao*vec3(.87,1.,1.12)+solar*(.34*light+.034));
  lit+=solar*light*.082*pow(sat(dot(n,normalize(sun+eye+vec3(1e-6)))),25.);
 }else if(k==54.||k==59.){
  lit=swathLight(p,n,eye,chart.xy,chartX,chartY,color,ao,sunlit,d);
 }else if(k==65.){
  lit=wetBat(chart.xy,chartX,chartY,p,normal0,eye,color,ao,sunlit,d);
 }else if(kiln){lit=kilnLight(k,color,p,n,eye,chart,chartX,chartY,d,ao,sunlit);}else if(k==45.){lit=dyeBath(p,chart.xy,eye,color,d,sunlit,ao);}else if(liquid){
  lit=courseWater(p,chart.xy,eye,color,d,sunlit,ao,k==42.,dx.xy,dy.xy,chartX,chartY);
 }else if(pane&&fade<=.001){
  lit=color*.602;
 }else if(windowGlass){
  lit=mix(color*.602,panes(chart.xy,normal0,eye,color,p,ao,sunlit,d,false),fade);
 }else if(pane){
  lit=mix(color*.602,enamel(color,n,eye,p,ao,sunlit,d),fade);
 }else if(k==7.){
  lit=lanternGlass(p,n,eye,color,d);
 }else if(k==40.){
  vec2 weave=chart.xy;
  vec2 local=fract(weave)-.5;
  float occlusion=smoothstep(.06,.56,length(local));
  // Interlaced maize husks below the fruit, with strands inlaying
  // alternating crossings. Let them fall away when smaller than a pixel.
  vec2 fibre=weave*vec2(17.,24.);
  float crossOver=mod(floor(fibre.x)+floor(fibre.y),2.);
  float thread=sin(6.2831853*mix(fibre.x,fibre.y,crossOver));
  float contrast=1.-smoothstep(.0028,.0095,length(dx)+length(dy));
  vec3 mat=color*(.84+.30*grain(p*5.17)+.16*contrast*thread);
  lit=mat*(.15+.85*occlusion)*(vec3(.40,.46,.48)*ao+solar*.93*sunlit*sat(sun.z));
 }else if(fresh){
  // A shifting dye across a single peel, light passing through tissue and
  // the tiny wax highlight use the authored normal in the existing UVs.
  vec3 v=curved()?normalize(chart.xyz):n;
  float fleck=grain(p*14.3);
  float berry=grain(p*3.77);
  float facing=sat(dot(v,eye));
  float nd=dot(v,sun);
  float diffuse=sat((nd+.23)/1.23);
  bool rind=k==37.;
  bool petal=k==39.;
  vec3 base=f.base*(.797+.265*berry+.172*fleck);
  if(k==55.){
   // Thin flour transfer from the cloth, broken by the toasted skin.
   float local=1.-smoothstep(.0017,.006,length(dx)+length(dy));
   float toast=grain(p*vec3(6.75,6.75,8.47));
   float crust=grain(p*vec3(22.9,22.9,19.));
   float flour=smoothstep(.47,.865,.48*toast+.65*crust+.076*v.z);
   base*=mix(vec3(.912,.729,.621),vec3(1.29,1.18,1.088),.56*berry+.44*toast);
   base*=1.+local*(.40*(fleck-.5)-.34*smoothstep(.69,.832,crust));
   base=mix(base,vec3(.80,.633,.41),(.025+.18*local)*flour*smoothstep(-.07,.48,v.z));
  }else if(k==56.){
   // Diffuse blue bloom leaves a hint of reflected sky on the waxy side.
   float dust=smoothstep(.235,.745,.48*berry+.41*fleck+.155*v.z);
   base=mix(base,vec3(.185,.161,.303),.175*dust);
   base*=mix(vec3(.88,.84,.90),vec3(1.12,1.01,1.12),berry);
  }else if(rind){
   float blush=smoothstep(.21,.842,.91*berry+.18*fleck-.069*v.z);
   base*=mix(vec3(.867,1.124,.793),vec3(1.128,.814,.757),blush);
   float nearFruit=1.-smoothstep(1.27,4.86,d);
   float pore=smoothstep(.701,.894,fleck)*nearFruit;
   float stria=grain(p*vec3(9.15,9.15,1.277));
   float flush=smoothstep(.39,.76,stria+.12*v.z);
   float red=step(color.g*2.2,color.r);
   base*=mix(vec3(1.),mix(vec3(.84,.57,.64),vec3(1.11,1.72,1.01),flush),red*nearFruit);
   base=mix(base,vec3(.794,.491,.163),pore*.69);
   base*=.72+.28*smoothstep(-.68,.24,v.z);
  }
  float edge=1.-facing;
  vec3 rim=vec3(.27,.14,.037)*edge*edge+.532*base;
  float glow=sat(-nd)*sunlit*(petal?.59:rind?.246:.09);
  float shine=pow(sat(dot(v,normalize(eye+sun+vec3(1.e-6)))),rind?62.:k==56.?39.:21.);
  vec3 skyFill=vec3(.407,.47,.554)*(.959+.421*v.z);
  lit=base*(skyFill*ao+solar*(1.139*diffuse*sunlit+.056));
  lit+=rim*glow*solar+.072*edge*edge*skyFill*ao;
  lit+=solar*shine*sunlit*(rind?.176:k==56.?.112:k==55.?.011:.032)*(1.16-.47*fleck);
 }else if(beast){
  lit=stockhorseLit(k-46.,color,n,normal0,eye,p,ao,sunlit,fade,d);
 }else if(k==32.||k==33.){
  vec3 ambient=vec3(.404,.454,.537)*(1.051+.498*n.z)+vec3(.11,.081,.052)*(1.-n.z);
  lit=f.base*(ambient*ao+solar*(.922*sat(dot(n,sun))+.028)*mix(.044,1.,sunlit));
  if(k==32.)lit+=f.base*(.105+.22*abs(dot(n,sun))*sunlit);
  float shine=pow(sat(dot(n,normalize(eye+sun+vec3(1.e-6)))),47.264);
  lit+=.032*shine*solar*sunlit+.031*sq(sq(1.-sat(dot(n,eye))))*ao;
 }else{
  lit=finishLight(f,k==58.?n:normal0,eye,ao,sunlit,fade,d);
  if(k==58.)lit+=f.base*vec3(.068,.056,.044)*ao*fade;
  if(k==9.&&!curved())lit+=color*(.078+.163*max(0.,-dot(n,sun))*sunlit);
 }
 if(fitted||pane||beast||kiln||dairy||garden||produce||k==68.){
  if(pane){f.base*=windowGlass?.18:.74;f.rough=.259;f.coat=.81;}
  lit+=lamplight(f,p,(beast||kiln||dairy||garden||produce||k==58.)?n:normal0,eye,d);
 }
 if(k==75.){
  vec2 q=chart.xy;
  q.y+=.0063*cos(7.5*q.x);
  float trunk=length((q-vec2(.018,0.))*vec2(6.9,22.));
  float tail=length((q+vec2(.145,0.))*vec2(19.,32.));
  float contact=min(trunk,tail+.27);
  lit*=1.-fade*(.51*(1.-smoothstep(.41,1.21,contact))+.18*(1.-smoothstep(.6,1.66,contact)));
 }
 // At range the real shadow map has faded. Preserve some shelter under
 // distant white eaves when the moon is the only high light source.
 if(fitted)lit*=1.-.41*twilight*smoothstep(39.,155.,d)*smoothstep(.21,.54,dot(color,vec3(.27,.63,.10)));
 if(normal0.z>.84&&(k==2.||k==12.||k==27.||k==68.))lit*=roadlifeLight(p,d);
 float mist=1.-exp(-max(0.,d-135.)*.000294*pathInAir(d,eyeDir.z,p.z+eyeDir.z));
 gl_FragColor=vec4(mix(max(vec3(0.),lit),vec3(.853,.898,.985),mist),1.);
}`;



