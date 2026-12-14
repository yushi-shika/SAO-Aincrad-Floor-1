// Standing liquor in a round vessel: a dyer's vat, a scouring tub, a kettle
// left to steep. The surface is level and opaque, so its whole character is
// in what it mirrors, in the line it draws on the staves and in the lather
// that drifts on it. Nothing here is modelled as a bead or a ring.
//
// bathSurface() lays the surface and writes the chart that dyeBath() reads.
// The shader takes the vessel's radius and bearing from that chart, so it
// needs no uniform of its own and no sampler beyond wearTex and the sky.
import {dyeBathOptics} from './dye-bath-optics.js';
const {hypot,round,min,max,abs}=Math;

// k: any craft frame. centre and rim are in that frame and share one height.
// rim runs round the wetted line of the wall, in the wall's own facets.
// board: metres of dry wall above the liquor, to 0.31.
// agit: 0 undisturbed, 1 steeping, 2 lately stirred, 3 worked.
// froth: 0 a few bubbles at the wall, 1 the flower of a fermenting vat,
//        2 dye scum, 3 soap lather.
export function bathSurface(k,centre,rim,mat,{board=.15,agit=0,froth=0}={}){
 const [cx,cy]=centre,n=rim.length;
 const code=(agit&3)+4*(froth&3)+16*max(0,min(31,round(board*100)))-256;
 for(let j=0;j<n;j++){
  let a=rim[j],b=rim[(j+1)%n];
  let ex=b[0]-a[0],ey=b[1]-a[1];
  const len=hypot(ex,ey);
  if(len<1e-6)continue;
  ex/=len;ey/=len;
  // Distance from the middle to this facet, positive for a rim that runs
  // counter-clockwise. The shader turns the outward normal the same way.
  let reach=(a[0]-cx)*ey-(a[1]-cy)*ex;
  if(reach<0){[a,b]=[b,a];ex=-ex;ey=-ey;reach=-reach}
  if(reach<1e-5)continue;
  const ta=((a[0]-cx)*ex+(a[1]-cy)*ey)/reach,tb=((b[0]-cx)*ex+(b[1]-cy)*ey)/reach;
  if(max(abs(ta),abs(tb))>.6)throw Error('A liquor surface needs at least six even facets');
  k.face([centre,a,b],mat,[[0,1.25*code],[1,ta+1.25*code],[1,tb+1.25*code]]);
 }
}

// Material 45. st is the chart above: st.x runs from 0 in the middle to 1
// on the wetted wall, st.y is the offset along that facet plus the code.
// eye is the unit vector to the viewer and reach its length. Uses sat, sun,
// solar, sceneTime and skyRadiance from the shared header, and wearTex.
export const dyeBath=dyeBathOptics+`
vec3 dyeBath(vec3 p,vec2 st,vec3 eye,vec3 paint,float reach,float light,float skyView){
 float cell=floor(st.y*.8+.5),code=clamp(cell+256.,0.,511.);
 float along=st.y-1.25*cell;
 float agit=mod(code,4.),froth=mod(floor(code*.25),4.),board=.01*floor(code*.0625);
 // The eye vector is held relative to the viewer, so its screen
 // derivatives are exact even three kilometres from the origin.
 vec3 e=eye*reach;
 vec2 ax=-dFdx(e.xy),ay=-dFdy(e.xy),dr=vec2(dFdx(st.x),dFdy(st.x));
 float det=ax.x*ay.y-ax.y*ay.x;
 det=abs(det)<1e-14?1e-14:det;
 vec2 g=vec2(ay.y*dr.x-ax.y*dr.y,ax.x*dr.y-ay.x*dr.x)/det;
 float steep=max(length(g),.3);
 float a=1./steep;
 vec2 away=g/steep;
 // Position from the middle of the vessel, in metres and world bearings.
 vec2 L=a*(st.x*away+along*vec2(-away.y,away.x));
 float wall=(1.-st.x)*a;
 float span=sqrt(abs(det));
 float wide=a*(abs(dr.x)+abs(dr.y));
 float fade=1.-smoothstep(42.,118.,reach);
 float t=sceneTime;
 vec2 home=p.xy-L;
 // Residual stirring inertia: slow bulk turn plus viscous drag near the
 // staves so suspended dye clouds and scum drift in soft curved streams.
 float turn=(.005+.010*agit)*t+(.035+.075*agit)*sin(.037*t+home.x*1.3);
 float flowAng;
 vec2 q=vatShear(L,a,agit,turn,flowAng);

 // Separate pigmented dye baths from neutral soapy scour / clear rinse.
 float cMax=max(paint.r,max(paint.g,paint.b));
 float cMin=min(paint.r,min(paint.g,paint.b));
 float satRatio=(cMax-cMin)/max(cMax,1e-4);
 float dyeRich=smoothstep(.36,.72,satRatio)*(froth==3.?.12:1.);
 vec3 km=vatAlbedo(paint,dyeRich);

 vec2 slope=vec2(0.);
 if(fade>.001){
  // Broad slow liquid breathing plus finer capillary detail when close.
  float px1=max(span*1.05,.024);
  vec2 swell=vec2(vatNoise(vec3(q*vec2(.93,.71)+home*.23+vec2(.011,-.007)*t,.23+.010*t),px1),
                  vatNoise(vec3(q.yx*vec2(.81,1.03)+home*.29-vec2(.009,.012)*t,.71-.012*t),px1));
  slope=swell*(.075+.075*agit);
  // Subtle breeze ripples and faint wall-reflected capillary rings.
  float gust=smoothstep(.01,.14,vatNoise(vec3(home*.043+vec2(.019,.012)*t,.4),.125));
  float fine=1.-smoothstep(.0035,.013,span);
  vec2 k1=vec2(.86,.51),k2=vec2(-.33,.94);
  slope+=fine*(.14+.86*gust)*(.42+2.8*abs(swell.y))*
   (.016*k1*cos(175.*dot(L,k1)-6.8*t+7.*swell.x)+.011*k2*cos(214.*dot(L,k2)-8.4*t));
  float ringEnv=exp(-wall/.15)*fine*(.35+.65*agit);
  slope+=away*(.011*ringEnv*cos(58.*wall-2.8*t+5.*swell.x));
 }
 // Capillary meniscus climbing the wetted wall, anti-aliased to pixel width.
 float lip=.0075;
 float climb=.82*exp(-wall/max(lip,wide))*min(1.,lip/max(wide,1e-6));
 vec3 n=normalize(vec3(slope*fade-away*climb,1.));
 vec3 r=reflect(-eye,n);
 float cv=sat(dot(n,eye));
 float fres=.022+.978*pow(1.-cv,5.);

 // What the surface mirrors is the far wall up to its rim, then the sky.
 float rw=a*1.012,inside=rw*rw-dot(L,L);
 vec2 hd=r.xy;
 float hl=max(length(hd),1e-5);hd/=hl;
 float b=dot(L,hd);
 float far=-b+sqrt(max(0.,b*b+inside));
 float rise=max(r.z,0.)*far/hl;
 float open=smoothstep(-1.,1.,(rise-board)/(.005+.6*span));
 vec2 hit=(L+hd*far)/rw;
 // The rim throws its own shadow across the liquor and up the far wall.
 vec2 sh=sun.xy;
 float sl=max(length(sh),1e-4);sh/=sl;
 float tanE=sun.z/sl;
 float bs=dot(L,sh);
 float toRim=-bs+sqrt(max(0.,bs*bs+inside));
 float lit=light*smoothstep(-1.,1.,(toRim*tanE-board)/(.006+.5*span));
 float facing=max(0.,-dot(hit,sh));
 float wallSun=facing*sl*light*smoothstep(-.012,.012,rise+2.*rw*facing*tanE-board);
 vec3 amb=vec3(.404,.454,.537);
 vec3 stave=mix(vec3(.048,.035,.026),km,.42);
 vec3 wallCol=stave*(amb*(.80*skyView)+solar*(.922*wallSun+.028));
 float occ=skyView*(1.-.34*board/sqrt(board*board+4.*wall*wall+1e-6));
 vec3 body=vatBodyColor(paint,km,q,home,wall,a,t,span,fade,dyeRich,occ,lit,amb);
 vec3 sky=min(vec3(2.3),skyRadiance(vec3(r.xy,abs(r.z)),1.35))*(.42+.44*skyView);
 float rSun=sat(dot(r,sun));
 float glint=(pow(rSun,260.)*1.05+pow(rSun,38.)*.075)*open;
 // A fermenting indigo vat carries a localized coppery-bronze skin near its flower.
 float film=0.;
 if(froth==1.&&fade>.001){
  float fField=vatNoise(vec3(q*.92+home*.31,.55+.0007*t),max(span*.92,.028));
  film=.34*fade*smoothstep(.00,.13,fField);
 }
 fres=mix(fres,.075+.925*pow(1.-cv,5.),film);
 vec3 filmTint=mix(vec3(.92,.96,1.08),vec3(1.18,.78,.52),pow(1.-cv,1.6));
 vec3 mirror=mix(wallCol,sky,open)*mix(vec3(1.),filmTint,film);
 vec3 liquid=mix(body,mirror,fres)+solar*(glint*lit*fade);

 // Two-tier drifting lather: lacy translucent veil around thicker foam crests,
 // gathered by capillary pull to the wall and (in indigo) into the central flower.
 float heap=froth==3.?.02:froth==2.?.125:froth==1.?.155:.215;
 float cling=exp(-wall/(froth==3.?.085:froth==0.?.028:.048));
 float core=froth==1.?1.-smoothstep(.08,.40,length(q/a-vec2(.13,-.08))):0.;
 float lean=cling*(froth==3.?.10:froth==0.?.12:.16)+core*.22;
 float cover=sat((froth==3.?.42:froth==2.?.10:froth==1.?.06:.008)+
  cling*(froth==3.?.37:froth==2.?.48:froth==1.?.38:.18)+core*.68);
 float veil=cover,crest=cover*.65;
 vec3 nf=vec3(0.,0.,1.);
 float pores=0.;
 if(fade>.001){
  float px=span*1.17;
  vec3 s0=vec3(q*1.17+home*.37,.31+(.0005+.0003*agit)*t);
  float f0=vatNoise(s0,px);
  float fx=vatNoise(s0+vec3(.014,0.,0.),px),fy=vatNoise(s0+vec3(0.,.014,0.),px);
  pores=fade*vatNoise(vec3(q*9.3+home*.53,dot(q,vec2(4.3,2.9))+.002*t),span*9.3);
  float lace=f0+lean+.045*pores;
  float softV=.042+2.6*px,softC=.018+2.2*px;
  float cV=smoothstep(heap-softV,heap+softV,lace+.022);
  float cC=smoothstep(heap+.012-softC,heap+.012+softC,lace);
  veil=mix(cover,cV,fade);
  crest=mix(cover*.65,cC,fade);
  vec2 gw=vatTurn(vec2(fx-f0,fy-f0)/.012,flowAng);
  nf=normalize(vec3(-gw*(.032+.10*4.*cC*(1.-cC))*fade,1.));
 }
 // Dye-stained scum keeps each vat's hue instead of washing to neutral beige.
 vec3 lather=froth==3.?mix(km,vec3(.83,.81,.76),.86):
             froth==2.?mix(km*1.65+vec3(.02),mix(vec3(.74,.73,.70),km*2.6,.45),.42):
             froth==1.?mix(km*2.2+vec3(.015,.025,.055),vec3(.18,.22,.36),.44):
                       mix(km*1.4,vec3(.76,.79,.80),.75);
 lather*=1.+1.85*pores;
 float wrap=sat((dot(nf,sun)+.3)/1.3);
 vec3 foam=lather*(amb*(1.051+.498*nf.z)*occ+solar*(.9*wrap*lit+.03));
 vec3 rf=reflect(-eye,nf);
 float fresF=.025+.975*pow(1.-sat(dot(nf,eye)),5.);
 foam+=mix(wallCol,sky,open)*(.32*fresF);
 foam+=solar*(lit*fade*.32*(.06+.85*smoothstep(.10,.23,pores))*pow(sat(dot(rf,sun)),46.));
 if(froth==1.){
  float graze=1.-sat(dot(nf,eye));
  foam+=vec3(.52,.28,.14)*(graze*graze*(.45*amb.g*occ+.20*dot(solar,vec3(.333))*lit));
 }
 // Thin lacy fringe stays semi-transparent so specular reflections read through;
 // thicker crests cover opaquely while retaining wet bubble sheen.
 float mixAmt=sat(.42*veil+.55*crest);
 return mix(liquid,foam,mixAmt);
}
`;
