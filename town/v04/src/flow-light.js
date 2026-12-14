// Flight clock, foam fronts and lit air bubbles share an impact point.
// Analytic in time, including a visit after a camera cut or an edited hour.
import {common} from './deform.js';
import {yardLight} from './craft-material.js';
import {mustCrests} from './press-channel.js';
import {rainCrests} from './rain-crests.js';
import {dewDripSag,dewRippleShade} from './fog-dew.js';
const link=`
${rainCrests}
${mustCrests}
 varying vec3 vOrigin,vEye,vNormal;
 varying vec4 vFluid;
 flat varying vec4 vSource;
 varying float vAlpha;
 varying vec2 vRound;
`;
export const flowVertex=link+`
attribute vec4 liquid,source;
uniform highp float sceneTime;
uniform vec2 viewport;
uniform float courseQuality;
const float g=9.807;
float damp(float a,float b,float d){return 1.-smoothstep(a,b,d);}
void main(){
 vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 float d=length(eyePoint()-p);
 float kind=source.x,large=source.y==1.?1.:0.,seed=source.z;
 float minWidth=.96*d/max(1.,viewport.y*projectionMatrix[1][1]);
 float t=sceneTime+max(0.,-source.y);
 float visible=mix(damp(76.,121.,d),damp(218.,403.,d),large);
 float mt=d/max(.74,courseQuality);
 vNormal=normal;
 vRound=vec2(0.);
 vFluid=liquid;
 vSource=source;
 if(kind==0.){
  float u=liquid.x,clock=liquid.y-t;
  vRound=vec2(cos(liquid.w),sin(liquid.w));
  float basePhase=clock*clamp(17.61/max(.18,source.w),14.13,38.5)+seed;
  float swell=sin(basePhase)+.54*sin(2.317*basePhase+.441)+.21*sin(4.191*basePhase+seed);
  float size=liquid.z;
  float width=size*(1.+(.067+.014*large)*swell*smoothstep(.0,.2,u));
  if(source.y==3.){
   float pressure=rainCrest(clock);
   float free=smoothstep(.007,.179,u);
   width=size*(1.+free*(.152+.312*pressure));
   p.xy+=vec2(.0014,-.0009)*sin(26.41*clock+.32*seed)*sin(3.14159*u);
  }else if(source.y==2.){
   float free=smoothstep(.0,.20,u);
   width=size*(1.+free*(.069*pressCrest(clock)+.013*swell));
   // The sheet is nearly flat at the spillway. Once it clears the
   // turned rim the oval rounds into a transparent filament.
   vNormal=normalize(mix(normal,vec3(0.,0.,1.),(1.-free)*smoothstep(.01,.52,vRound.y)));
  }else if(source.w<.228){
   // The thin film at a tile edge narrows to a free thread. Small
   // pressure fluctuations are carried by the parcels to the cistern.
   width*=1.+.384*(1.-smoothstep(.0,.164,u))+.139*sin(51.65*clock+seed);
   p.xy+=vec2(.0031,.0017)*sin(34.7*clock+seed)*sin(3.14159*u);
  }
  float fold=sin(3.*liquid.w+.94*basePhase)+.61*cos(7.*liquid.w+1.656*basePhase);
  width*=1.+u*(.095+.246*large)*fold;
  float turbulence=(.14+.458*large)*u*u;
  vec2 shift=vec2(sin(basePhase*.6391+1.8)+.526*cos(basePhase*1.33),cos(basePhase*.807)-.5*sin(seed+basePhase));
  p.xy+=size*turbulence*shift;
  if(large>.5){
   // Small irregularities grow out of the lip with the free stream.
   // Packets released together have the same clock along the entire fall.
   float stretch=smoothstep(.153,.924,u);
   float corrugation=sin(2.*liquid.w+12.98*clock+seed)
                      +.62*sin(5.*liquid.w-21.4*clock+seed*.44);
   width*=1.+.129*stretch*corrugation+.143*stretch*swell+.164*stretch*sin(3.*liquid.w+47.91*clock+seed*.516);
   p.xy+=size*stretch*vec2(.48*sin(7.643*clock+seed)+.363*sin(15.41*clock+seed),
                     .53*cos(10.07*clock+seed)+.255*cos(17.34*clock));
   float above=smoothstep(.01,.47,sin(liquid.w));
   float cap=damp(0.,.215,u)*above;
   vNormal=normalize(mix(normal,vec3(0.,0.,1.),cap));
   p.z+=cap*(.010*sin(seed+30.*clock)+.004*sin(42.*clock+liquid.w*8.));
  }
  visible*=min(1.,max(.0,width)/max(minWidth,.0001));
  p+=normal*max(width,minWidth);
 }else if(kind==8.){
  float u=liquid.x,clock=liquid.y-t;
  // Disturbance travels with the water. The bulges of one filament
  // pass a given height before its thinner necks and shedding edge.
  float ang=liquid.w,sector=ang+.61*sin(7.41*clock+seed)+.31*cos(15.96*clock-seed);
  float surge=sin(23.83*clock+.774*seed)+.61*sin(34.15*clock-.4*seed)+.49*sin(48.12*clock+seed);
  float buds=smoothstep(-.57,.792,surge);
  float bulge=smoothstep(-.84,.927,surge);
  float free=smoothstep(.184,.645,u);
  float throwDist=liquid.z*(.695+free*.332)+free*u*(.062+.045*sin(13.91*clock+seed)+.058*bulge);
  vec2 lateral=vec2(cos(sector),sin(sector))*throwDist;
  p.xy+=lateral;
  vRound=normal.xy;
  float size=min(.037,liquid.z*(.017+.19*bulge)*(.86+.14*sin(47.9*clock+ang)));
  visible*=smoothstep(.175,.364,u)*damp(74.,148.,mt);
  visible*=(.039+.961*buds)*min(1.,size/max(.0001,minWidth));
  p+=normal*max(size,minWidth);
 }else if(kind==9.){
  vec2 bearing=liquid.xy;
  float r=liquid.z;
  float life=t-1.06*liquid.w*r;
  float crest=sin(4.18*bearing.x+3.7*bearing.y-14.53*life+seed)
              +.76*sin(6.78*bearing.y-1.2*bearing.x+21.2*life);
  float tip=smoothstep(-.42,1.65,crest);
  float profile=r<.2?.06:r<.5?.68:r<.9?.396:0.;
  p.z+=liquid.w*profile*(.33+1.51*tip);
  p.xy+=bearing*(tip-.5)*liquid.w*.31*r;
  visible*=damp(13.,21.,mt);
 }else if(kind!=1.){
  vec3 v=normal;
  float size=liquid.z;
  vec2 local=liquid.xy;
  float stretch=1.;
  vec2 screenDrift=vec2(0.,1.);
  if(kind==7.){
   float u=fract(t/source.w+liquid.w),age=u*source.w;
   p+=age*v;p.z-=.5*g*age*age;
   v.z-=g*age;
   visible*=smoothstep(.24,.59,u)*damp(.942,1.,u)*damp(41.,109.,mt);
   stretch=(1.21+.311*length(v))*(1.15+.39*sin(seed*31.272));
   size*=.81+.283*u;
  }else if(kind==2.||kind==6.){
   float T=normal.z;
   float airTime=T*(1.106+.63*liquid.w);
   float u=fract(t/airTime+liquid.w)*airTime/T;
   if(source.w>.5)u=fract((t-source.w)/1.61)*1.61/T;
   u=clamp(u,0.,1.);
   p.xy+=normal.xy*u;
   p.z+=.5*g*T*T*u*(1.-u);
   visible*=smoothstep(0.,.095,u)*damp(.882,1.,u)*mix(damp(29.,43.,mt),damp(82.,134.,mt),large);
   if(source.w<-.5)visible*=mix(damp(10.,20.,mt),damp(47.,81.,mt),large);
   v=vec3(normal.xy/max(T,.02),g*T*(.5-u));
   stretch=1.03+.163*length(v);
   if(kind==6.){
    vRound=normalize(normal.xy+vec2(.0001));
    // The porous white sheet stretches on take-off and sheds drops
    // on the way down. Its footprint appears just above the water plane.
    stretch=1.13+.52*(1.-u);
    size*=.83+.31*sin(3.141593*u);
    vFluid.z=u;
   }
  }else if(kind==3.){
   float age=fract(.54*t+liquid.w);
   p+=normal*age;p.z+=.044;
   size*=.79+age*.41;
   visible*=.103*smoothstep(0.,.23,age)*damp(.28,1.,age)*damp(84.,136.,mt);
   vFluid.z=age;
   stretch=.83;
  }else{
   // Each filament collects at the lip, then separates under gravity.
   float age=fract(t/1.61)*1.61;
   float life=liquid.w;
   float dt=clamp(age-.335,0.,life);
   p+=dt*normal;p.z-=.5*g*dt*dt;
   size*=smoothstep(.0,.3,age);
${dewDripSag}
   visible*=damp(life-.016,life,dt);
   v.z-=g*dt;stretch=1.06+.26*length(v);
  }
  if(kind!=3.){
   screenDrift=(mat3(viewMatrix)*vec3(v.xy,mirrorHeight>=0.?-v.z:v.z)).xy;
   screenDrift=normalize(screenDrift+vec2(.0001));
   visible*=min(1.,size/max(.0001,minWidth));
   size=max(size,minWidth);
  }
  // right x up, in the projection plane, even in the lake's mirror.
  vec2 offset=mat2(screenDrift.y,-screenDrift.x,screenDrift.x,screenDrift.y)*vec2(local.x,local.y*stretch)*size;
  vec3 shift=offset.x*vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])
            +offset.y*vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  p+=vec3(shift.xy,mirrorHeight>=0.?-shift.z:shift.z);
 }
 vOrigin=p;vEye=eyePoint()-p;vAlpha=visible;
 gl_Position=projectWorld(p);
}
`;
export const flowFragment=common+yardLight+link+`
uniform highp sampler3D wearTex;
float noiseInSpray(vec3 p){return textureLod(wearTex,p,0.).r;}
void main(){
 vec3 p=vOrigin,eye=normalize(vEye);
 float d=length(vEye),kind=vSource.x,large=vSource.y==1.?1.:0.,seed=vSource.z,t=sceneTime+max(0.,-vSource.y);
 float alpha=vAlpha;
 // Derivatives are evaluated with all four lanes present. Attenuate thin
 // waves rather than making the distance between crests depend on zoom.
 float radialFoot=fwidth(length(vFluid.xy)*vFluid.z);
 float jetFoot=fwidth(vFluid.y);
 if(mirrorHeight>=0.&&p.z<mirrorHeight-.006)discard;
 if(alpha<.001)discard;
 float lit=1.;
 if(d<114.){
  int id=whichYard(p);
  lit=kind==1.||kind==9.?bowlDay(p,id):yardDay(p,.00026,id);
 }
 float shade=.198+.802*lit;
 vec3 white=mix(vec3(.332,.413,.464),vec3(.142,.186,.275),twilight)+vec3(.701,.703,.667)*solar*shade;
 vec3 c;
 if(kind==0.||kind==8.){
  float u=vFluid.x,age=vFluid.y-t;
  vec3 n=normalize(vNormal);
  vec2 wrap=normalize(vRound+vec2(.0001));
  float shortArc=1.-smoothstep(.275,1.04,vSource.w);
  float travelAge=age*(1.+1.67*shortArc+(vSource.y==2.?1.71:0.));
  vec3 sampleAt=vec3(.541+seed*.061+wrap.x*.129,.529+wrap.y*.129,travelAge*.437);
  float a=noiseInSpray(sampleAt)-.5;
  float b=noiseInSpray(sampleAt*vec3(2.263,2.263,1.617)+vec3(.3,.5,.6))-.5;
  float tiny=(1.-smoothstep(mix(4.,16.,large),mix(18.,71.,large),d))*(1.-smoothstep(.013,.045,jetFoot));
  float beads=noiseInSpray(sampleAt*vec3(5.69,5.69,3.75))-.5;
  float breakup=sin(37.9*age+seed+wrap.y*2.71)+.47*sin(61.2*age-seed+wrap.x*4.49);
  float churn=1.62*a+1.04*b+.82*beads*tiny+.155*breakup*shortArc;
  if(vSource.y==2.)churn+=.234*sin(51.7*age+seed+1.08*wrap.y+.58*b);
  float veins=sin(wrap.x*26.+wrap.y*11.+2.73*churn+sin((39.+21.*shortArc)*age+seed));
  float fibre=smoothstep(.79,.989,veins)*tiny;
  vec3 rip=vec3(-n.y,n.x,.0)*(a-b)+vec3(.06,.037,1.)*(b+.35*beads*tiny);
  n=normalize(n+rip*(.65+.75*u));
  float fres=pow(1.-sat(dot(n,eye)),2.47);
  vec3 r=reflect(-eye,n);r.z=abs(r.z);
  vec3 env=skyRadiance(r,1.45);
  float slope=sat(dot(n,sun));
  float sunfleck=pow(sat(dot(r,sun)),173.);
  float boil=smoothstep(.17,.925,u);
  float beadPhase=age*clamp(22./max(.22,vSource.w),13.,44.)+seed;
  float glacial=.64*sin(beadPhase+.91*wrap.x)+.29*cos(1.713*beadPhase-.86*wrap.y)+.17*sin(2.391*beadPhase+wrap.x);
  churn+=.211*glacial*(.31+.69*shortArc)*tiny;
  if(vSource.w<.228)churn+=.329*sin(51.65*age+seed+.52*a);
  float foam=smoothstep(.241,.691,churn+.21*u+.12*u*u+.19*large*boil);
  foam*=.29+.71*boil;
  vec3 absorption=mix(vec3(.011,.096,.12),vec3(.052,.238,.277),u);
  vec3 thin=absorption*(.681+solar*(.18+.47*slope)*shade);
  float stripe=pow(sat(.5+.5*dot(n.xy,vec2(.786,-.618))+.41*churn),6.);
  thin+=min(env,vec3(2.3))*(.056+.33*fres+.093*stripe);
  thin+=white*(.017+.153*stripe+.191*fibre)+solar*shade*sunfleck*1.28;
  c=mix(thin,white*(.902+.123*churn),min(.95,.029+.027*u+.921*foam));
  alpha*=min(.992,.423+.332*large+.225*fres+.297*foam+.182*churn+.096*fibre);
  if(large<.5){
   // Keep a darker refracted core against bright sky. Air pockets and
   // specular fronts travel down the jet in its own physical time.
   float lens=(1.-smoothstep(.0,.35,fres))*tiny;
   float clear=smoothstep(-.44,.56,glacial+.15*churn);
   c=mix(c,absorption*(.53+.31*shade),.271*lens*(1.-.68*clear));
   c+=white*(.161*clear*clear+.074*churn)*tiny*shortArc;
   alpha=max(alpha,vAlpha*(.592+.146*lens));
  }
  if(vSource.y==2.){
   float crest=pressCrest(age);
   float flare=smoothstep(.37,.95,crest+.29*wrap.x+.11*churn)*tiny;
   vec3 gold=vec3(.407,.136,.022)*(.61+.23*crest+.14*churn)*(.49+solar*shade);
   c=gold+min(env,vec3(1.8))*(.043+.19*fres+.082*stripe);
   c+=vec3(1.,.684,.35)*(.149*flare+.049*foam+.028*fibre)*(.47+shade);
   c+=solar*shade*sunfleck*1.12;
   alpha=vAlpha*(.747+.071*crest+.122*fres);
  }
  if(vSource.y==4.){
   // A dark, optically thick line on the far side of the transparent
   // column keeps the upper arcs legible against blue sky.
   float vein=1.-smoothstep(.1,.58,fres);
   float fresh=.5+.5*sin(22.7*age+seed+1.84*wrap.y+2.1*glacial);
   c=mix(c,absorption*(.32+.215*shade),.574*vein*(1.-.74*fresh)*tiny);
   alpha=max(alpha,vAlpha*(.698+.072*vein));
  }
  if(vSource.y==3.){
   // The backlit edge and the refracted core pass through the same
   // 2–3 screen samples. Resolve the moving meniscus across its width
   // so the static sky doesn't flatten the entire descending thread.
   float front=rainCrest(age);
   float gap=smoothstep(-.63,.21,front);
   float crest=smoothstep(.0,.76,front+.09*wrap.x);
   float resolve=1.-smoothstep(.012,.039,jetFoot);
   vec3 clearWater=absorption*(.42+.51*gap)*(.66+.34*shade);
   float thin=1.-smoothstep(.115,.165,vSource.w);
    vec3 skyLine=white*(.058+.113*fres+.109*gap+(.69-.302*thin)*crest);
   vec3 thread=mix(clearWater,skyLine,.43+.47*crest)+env*(.069+.037*thin)+min(vec3(.53),solar*sunfleck*.76);
   c=mix(c,thread,resolve);
   alpha=mix(alpha,vAlpha*(.66+.19*gap+.12*crest),resolve);
  }
  if(large>.5){
   // Gas entrainment is concentrated in travelling folds. Leave windows
   // of blue transmitted light between strands, even at the tail of the fall.
   float aerated=smoothstep(.239,.91,u);
   float sheet=sin(12.98*age+seed+4.11*wrap.x+2.36*wrap.y+2.39*b);
   float fleck=sin(21.4*age-seed+5.39*wrap.y-6.8*wrap.x+3.34*a);
   float cords=.59*sheet+.36*fleck+.31*glacial;
   float plume=sin(41.71*age+3.16*wrap.y+2.2*wrap.x+churn*4.28+.516*seed);
   float pressure=sin(26.78*age+.62*wrap.x+.394*seed)+.696*sin(37.41*age-1.083*wrap.y-.73*seed);
   float crest=.686*churn+.229*cords+.046*breakup+.15*plume+.204*pressure;
   float milk=smoothstep(-.13,.653,crest+.076*boil+.038*large);
   float fill=milk*(.129+.835*aerated);
   vec3 well=mix(vec3(.027,.116,.158),vec3(.085,.228,.284),.31+.53*aerated);
   vec3 body=well*(.38+.72*shade)*mix(vec3(1.),vec3(.44,.54,.77),twilight);
   vec3 rim=min(env,vec3(1.5))*(.068+.267*fres+.16*stripe);
   vec3 bands=mix(body+rim,white*(.812+.152*crest+.12*slope),fill);
   bands+=white*(.091*fibre+.109*stripe)+solar*shade*sunfleck*1.09;
   if(kind==8.){
    bands=mix(bands,white*(.666+.245*churn),.289+.175*fres);
   }
   c=mix(c,bands,.45+.51*smoothstep(.062,.362,u));
   float cover=.742+.195*milk+.066*fres;
   cover*=1.-aerated*(1.-smoothstep(-.44,.027,crest))*.373;
   alpha=mix(alpha,vAlpha*cover,smoothstep(.089,.497,u));
   if(kind==8.)alpha*=smoothstep(-.73,-.019,crest);
   // Within the pipe, overhead light is cut off by the rolled rim.
   c*=mix(.083,1.,smoothstep(-.067,.075,vFluid.y));
   alpha=max(alpha,.71*vAlpha*(1.-smoothstep(-.18,.1,vFluid.y)));
  }
 }else if(kind==9.){
  float r=vFluid.z;
  vec2 unit=vFluid.xy;
  float crest=noiseInSpray(vec3(.221*unit+vec2(seed*.023,r*.12),seed+.41*t-.42*r))-.5;
  float beads=noiseInSpray(vec3(.62*unit+vec2(.26*r,0.),seed+.539*t-.66*r))-.5;
  float scatter=smoothstep(-.21,.16,crest+.73*beads+.175-.266*r);
  float boil=smoothstep(.02,.23,r)*(1.-smoothstep(.49,1.,r));
  vec3 diffuseAir=white+vec3(.236,.227,.182)*(1.-twilight)*(1.-shade);
  c=mix(vec3(.022,.071,.09)*(.44+.81*shade),diffuseAir*(1.18+.35*beads),.11+.87*scatter);
  alpha*=boil*(.51+.45*scatter);
 }else if(kind==1.){
  // A travelling front is born at the impact. Phase propagates at the
  // capillary speed, separately from the white air swept out with it.
  vec2 xy=vFluid.xy;
  float r=length(xy);
  if(r>=1.)discard;
  vec2 radial=xy/max(.001,r);
  float scale=vFluid.z;
  float phase=t-vFluid.w;
  float packet=fract((phase-.335)/1.61)*1.61;
  float speed=mix(.583,1.38,large);
  float radius=r*scale;
  float trail=radius-speed*phase;
  float impact=radius-speed*packet;
  vec2 uv=xy*.351+vec2(seed*.02,-.085*t);
  float surf=noiseInSpray(vec3(uv,.016*t))-.5;
  float cell=noiseInSpray(vec3(xy*.802+vec2(t*.031,0.),seed+.87*trail))-.5;
  float fragments=1.51*cell+1.26*(noiseInSpray(vec3(xy*.543+radial*(.011*sin(seed-7.*phase)),.771*trail))-.5);
  float width=mix(.106,.741,large);
  float wav=radius/width;
  // Crests move out at slightly different speeds across the impact patch.
  float skew=.119*sin(4.7*xy.x+seed-1.48*phase)+.078*cos(5.11*xy.y+.7*phase);
  if(large>.5){
   skew+=.29*sin(radial.x*4.28+radial.y*3.53+phase*1.08+1.67*surf)+.203*cos(radial.x*6.-radial.y*5.41-.73*phase);
   skew+=.82*cell;
  }
  float k=6.2831853*(trail/width+surf*.673+.338*fragments+skew*r);
  float lobe=cos(k);
  float fine=1.-smoothstep(1.15,3.01,radialFoot/width*6.);
  float wave=(.48+.33*sin(4.15*phase+seed+2.1*r))*(lobe+.56*sin(6.41*wav-17.91*phase+3.*surf));
  float pulseBody=vSource.w>.5?1.-smoothstep(.011,.136,abs(impact)):1.;
  float halo=pow(sat(.47+.53*wave),4.)*pulseBody*fine*smoothstep(-.36,.17,fragments+.061);
  float bank=mix(.297,.18,large)+.248*surf+.138*fragments;
  float core=1.-smoothstep(.0,max(.045,bank+.037),r);
  float fringe=1.-smoothstep(.064,.657+.191*surf,r);
  float drops=smoothstep(.181,.39,fragments+.251*surf+.133*(1.-r));
  float lace=smoothstep(.156,.336,fragments+.256*surf+.132*wave*fine);
  float edge=1.-smoothstep(.54,.997,r);
  float rings=halo*edge;
  float patches=fringe*(drops+.66*lace);
  // The core of a steady fall stays aerated. Advect the edge faster
  // than the central boil. No frame should empty the whole footprint.
  float froth;
  if(vSource.w>.5){
${dewRippleShade}
  }else{
   float contact=clamp(-vSource.w*2.45/scale,.103,.331);
   if(vSource.y==4.)contact=clamp((-vSource.w*3.32+.012)/scale,.162,.418);
   contact=mix(contact,.133,large);
   float tide=sin(radial.x*10.+2.*surf+phase*2.63)*sin(radial.y*7.+4.*phase);
   float roil=contact*(1.+.106*tide+.25*fragments+.11*surf);
   float boilScale=1./max(.015,scale*contact);
   vec2 drag=xy*(boilScale*scale)+vec2(.106*sin(8.*phase+seed),.17*cos(10.33*phase+seed));
   vec3 pocket=vec3(drag*.136,seed+.122*phase-.153*length(drag));
   float roll=noiseInSpray(pocket)-.5+.64*(noiseInSpray(pocket*2.421)-.5);
   float fixedCore=1.-smoothstep(roil*.32,roil*1.44,r);
   float foamBorder=1.-smoothstep(roil*.66,roil*2.13,r);
   froth=sat((.591+.204*fragments+(.42+.23*large)*roll)*fixedCore+.175*core+.271*patches+
      (.126+.179*lace+.197*drops)*foamBorder+.008*edge);
   if(vSource.y==4.){
    float aeration=smoothstep(-.129,.213,roll+.36*fragments+.071*wave);
    froth=mix(froth,foamBorder*(.236+.563*aeration+.253*drops),.47*foamBorder);
    froth+=foamBorder*(.101+.106*lace);
    rings*=1.64;
   }
   if(large>.5){
    // Broad packets travelling outwards open darker channels between
    // the patches of foam. Break over-exposure at the stagnation point.
    float surge=smoothstep(-.39,.342,.45*fragments+.75*roll+.1*sin(2.2*k));
    froth=mix(froth,.089+.558*surge+.134*lace,foamBorder);
   }
   froth*=.929+.147*smoothstep(-.21,.06,roll);
   if(large>.5){
    // Outward-moving broken fans in the lee of the plunge pool. Subdivide
    // each crest independently. A single bright front must never paint a
    // full circle, or pulsate with the other crests.
    vec2 churnPos=xy+vec2(surf,cell)*.151;
    vec3 curl=vec3(churnPos*.816+vec2(-.053,.019)*phase,
        .29*radius-.263*phase);
    float opened=noiseInSpray(curl)-.5;
    float eroded=noiseInSpray(curl*vec3(2.927,3.621,1.536)+vec3(0.,.74,opened*.35))-.5;
    float edges=smoothstep(-.107,.174,opened+.72*eroded+.46*roll+.029*wave);
    float beads=smoothstep(.034,.24,eroded+.39*roll+.59*opened);
    float dispersion=smoothstep(.091,.346,r);
    float tongue=(1.-smoothstep(.357,.895,r))*(.112+.113*beads);
    froth=mix(froth*(.71+.29*edges),.08*fringe*(.41+.67*lace)+tongue*edges,dispersion);
    rings*=.071+.614*edges*beads;
    fragments+=.37*opened+.334*eroded;
   }
   fragments+=.77*roll*foamBorder;
  }
  vec3 norm=normalize(vec3(radial*(wave*.267*fine+.082*surf),1.));
  vec3 reflection=reflect(-eye,norm);
  float glint=pow(sat(dot(reflection,sun)),176.)*lit*(1.-.73*large);
  float back=sat(.5+.5*dot(radial,eye.xy));
  vec3 shadow=vec3(.039,.170,.184)*(.37+.63*shade);
  vec3 breaking=mix(shadow,white,.54+.46*back);
  c=mix(shadow,breaking,sat(.26+.58*wave+.37*halo));
  if(vSource.y==4.){
   // Back-scattering air is still lit by the vault of the sky in shade.
   white+=vec3(.204,.212,.169)*(1.-twilight)*(1.-shade);
   c*=1.-.53*smoothstep(.014,.08,r)*(1.-smoothstep(.14,.56,r));
  }
  c=mix(c,white*(.878+.24*fragments),sat(1.22*froth));
  c+=solar*glint;
  alpha*=min(.99,edge*((.055-.03*large)*pulseBody+.244*rings+.25*glint*pulseBody+.891*froth));
 }else{
  vec2 pt=vFluid.xy;
  float r2=dot(pt,pt);
  if(r2>1.)discard;
  if(kind==6.){
   float age=vFluid.z;
   float cell=noiseInSpray(vec3(pt*.243,seed+age*.24))-.5;
   float bubble=noiseInSpray(vec3(pt*.718,seed*1.74+age*.33))-.5;
   float edge=1.-smoothstep(.093,1.,r2);
   // Bubbles lose coherence before they return to the lake. No isolated
   // billboard keeps a round white edge through the end of its flight.
   float clumps=smoothstep(-.193,.132,cell+.814*bubble-.16*age+.118*edge);
   float frothy=smoothstep(-.17,.129,cell*.55+bubble);
   float plume=sin(5.8*vRound.x+3.9*vRound.y+9.27*t-1.71*age);
   float split=sin(4.2*vRound.x-6.6*vRound.y-11.31*t+2.36*age);
   float pocket=smoothstep(-.85,.78,.66*plume+.67*split+1.13*cell+.28*bubble);
   // Keep the hollow on the shaded side of a plume visible even when
   // several neighbouring droplets overlap. Modulation travels with age.
   float scatter=.038+.124*clumps+.171*frothy+.547*pocket+.062*pt.y;
   scatter*=.37+.63*smoothstep(.04,.87,pocket+.42*cell);
   c=mix(vec3(.027,.084,.117)*(.4+.6*shade),white*.91,scatter);
   alpha*=edge*(.09+.623*clumps)*(.937-.32*age)*(1.-smoothstep(.59,1.,age))*(.652+.348*pocket);
  }else if(kind==3.){
   float mass=noiseInSpray(vec3(pt*.14,seed+.261*vFluid.z));
   alpha*=max(0.,1.-r2)*max(0.,1.-r2)*(.44+mass);
   c=white*.644;
  }else{
   float center=sqrt(max(0.,1.-r2));
   float flare=pow(sat(center*.696+dot(pt,vec2(-.373,.61))),13.);
   if(vSource.y==4.)white+=vec3(.231,.242,.208)*(1.-twilight)*(1.-shade);
   c=mix(white,vec3(.106,.225,.232)*(.377+shade),(.63-.215*large)*center*(1.-flare));
   c+=solar*(.837*flare*lit);
   if(kind==7.){
    // Thin beads stretch in the direction of travel. Break both the
    // circular rim and the common spacing of the high speed streaks.
    float glisten=.5+.5*sin(seed*93.102+pt.y*3.31);
    float spread=.66+.22*glisten+.086*sin(pt.y*5.6+seed*146.);
    float sheared=pt.x+.17*pt.y*sin(seed*92.)+.118*sin(4.*pt.y+seed*27.);
    float oval=(sheared*sheared)/(spread*spread)+pt.y*pt.y;
    alpha*=1.-smoothstep(.333,1.,oval);
    c=mix(c,white,.231+.42*glisten);
   }
   alpha*=(.621+.286*flare)*(1.-smoothstep(.565,1.,r2));
  }
 }
 if(vSource.y==2.&&kind!=0.)c=c*vec3(1.27,.721,.294)+vec3(.113,.031,.005)*(.28+shade);
 float fog=1.-exp(-max(.0,d-135.)*.000294*pathInAir(d,vEye.z,p.z+vEye.z));
 gl_FragColor=vec4(mix(c,vec3(.853,.898,.985),fog),sat(alpha));
}
`;
