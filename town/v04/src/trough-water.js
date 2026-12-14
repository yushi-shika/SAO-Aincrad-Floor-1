// Standing water of the settlements: the two village wells and the horse
// trough of the coaching inn. The pack models each as a flat, hard slab of
// ornamental glass. This chunk re-reads those same faces as water, on the
// spot, with no new mesh, texture, uniform or draw:
//  - a well becomes a stone kerb around brim-full water. A walker's eye is
//    only 18 cm above it, so it is a mirror: of the roof posts, the hanging
//    bucket, the house fronts, the sky and the lanterns. It stays still but
//    for a rare drop from the wet rope;
//  - the trough keeps its level. Rings leave the foot of the falling thread,
//    close against the boards and die out before the far end. The surface
//    mirrors the boarded soffit of the shelter, the two posts and the open
//    eaves, and shows the boards of its own bed through 28 cm of water;
//  - the three modelled rings of the pack are retired, and the falling rod
//    is drawn as a tapering, accelerating thread.
// Requires, earlier in the same fragment: common (deform.js), villageShadow
// and buildingSurface (Finish, scanFace, faceRelief, finishLight, lamplight,
// streetSky, lobe, fifth, facadeLamps, localIrradiance, wearTex).
//
// One call, after the fragment has its ordinary colour:
//   if(kind==16.||kind==26.)troughWater(outColour,f,p,N,E,dx,dy,kind,ao,shade,dist,gate);
import {troughSites,trough,WELL_SIDES,POST} from './trough-water-sites.js';
import {dimensions as pail} from './well-bucket-survey.js';
import {troughWaves} from './trough-water-waves.js';
export {wells,trough,bucket,classify,world} from './trough-water-sites.js';
const TAU=2*Math.PI;
const f=v=>{const s=(+v).toFixed(5).replace(/0+$/,'');return s.endsWith('.')?s+'0':s};
const t=trough;
// Mid-line of the packed pentagonal rod: it leans 9 mm over its upper 18 cm.
const {lean,foot}=trough;
export const troughWater=troughSites+troughWaves+`
// Daylight that reaches a sheltered, sky-facing surface, as streetSky would
// give it, and the land or the sky beyond the eaves.
vec3 twShade(float ao){return vec3(.3,.33,.38)*(.45+.55*ao);}
vec3 twOutdoor(vec3 r,float skyline){
 // House fronts close the lowest part of the view: lime or timber by the
 // plot, tile above, each eaves line at its own height against the sky.
 float bearing=atan(r.y,r.x);
 float plot=twNoise(vec3(bearing*1.9,.37,.2)),front=twNoise(vec3(bearing*5.3,.7,.4));
 float eaves=skyline+.2*(plot-.49);
 vec3 wall=mix(vec3(.2,.13,.08),vec3(.52,.46,.36),smoothstep(.42,.56,front));
 wall=mix(wall,vec3(.27,.07,.035),smoothstep(eaves-.085,eaves-.06,r.z));
 vec3 land=wall*(vec3(.45,.5,.58)*(1.-.5*twilight)+solar*.4);
 vec3 air=min(skyRadiance(r,2.1),vec3(3.9));
 return mix(land,air,smoothstep(eaves-.012,eaves+.012,r.z));
}
vec3 twGold(vec3 warm,vec3 tone){return warm*(.051+min(tone,vec3(.664))*1.164);}
// Mirror images of the nearest lanterns. o is a world point on the water,
// spread the blur in (1 - cosine). A well only sees a lamp through its mouth.
vec3 twLamps(vec3 o,vec3 r,float spread,vec3 centre,float mouth){
 if(facadeLamps[0].w<=0.||twilight<=0.)return vec3(0.);
 float sum=0.;
 for(int i=0;i<4;i++){
  vec4 l=facadeLamps[i];
  if(l.w<=0.)break;
  vec3 L=l.xyz-o;
  float d2=dot(L,L);
  if(d2>90.||L.z<.05)continue;
  if(mouth>0.){
   vec2 e=o.xy-centre.xy+L.xy*((centre.z-o.z)/L.z);
   if(dot(e,e)>mouth*mouth)continue;
  }
  // The cage is about 12 cm across.
  float disc=.0018/d2,size=disc+spread;
  sum+=l.w*exp2(-(1.-dot(r,L*inversesqrt(d2)))/size)*disc/size;
 }
 return sum*smoothstep(0.,.93,twilight)*vec3(5.2,2.23,.67);
}
// Limestone kerb of a well, with the scan used on the neighbouring coping.
vec3 twKerb(vec3 p,vec2 uv,vec3 N,vec3 E,vec3 dx,vec3 dy,float ao,float shade,float dist,
            float gate,float joint,float dry,vec3 warm){
 vec2 q=uv*vec2(.332,.294),tx=dFdx(q),ty=dFdy(q);
 Plate a=scanFace(98,vec3(.462,.386,.293),q,tx,ty,.12);
 Finish k=Finish(vec3(.56,.475,.33)*a.tone*(1.-.5*joint)*mix(.66,1.,dry),
   faceRelief(N,dx,dy,tx,ty,a.relief*.83),clamp(a.rough,.315,.952)-.12*(1.-dry),0.,0.);
 return finishLight(k,N,E,ao,shade,gate,dist)+lamplight(k,p,N,E,dist)+twGold(warm,k.base);
}
// Inner face of the kerb: a finger's width of wet stone above the line, weed
// just at it. w is the unit radial direction, depth the distance below the top.
vec3 twShaft(int site,vec2 w,float depth,float ao,vec3 warm,float sunlit){
 float arc=atan(w.y,w.x)*twRim(site);
 float n=twNoise(vec3(arc*.83,depth*9.,.37)),fine=twNoise(vec3(arc*5.1,depth*31.,.61));
 vec3 stone=vec3(.235,.223,.132)*(.72+.56*n)*(.85+.3*fine);
 stone=mix(stone,vec3(.034,.062,.021),.6*smoothstep(twDrop*.35,twDrop,depth+.006*(n-.5)));
 return stone*(twShade(ao)+vec3(.04,.032,.024)+solar*sunlit*.6)+twGold(warm,stone);
}
// Direct sun at a point below the kerb (x from the centre of the mouth).
float twSunIn(int site,vec3 x){
 if(sun.z<.03)return 0.;
 vec2 e=x.xy-sun.xy*(x.z/sun.z);
 return 1.-smoothstep(twRim(site)-.03,twRim(site)+.01,length(e));
}
// What a well's water mirrors along r, from o on its surface.
vec3 twWellView(int site,vec3 o,vec3 r,float ao,vec3 warm,float shade){
 float rim=twRim(site);
 vec2 h=r.xy;
 float A=max(dot(h,h),1.e-6),B=dot(o.xy,h),C=dot(o.xy,o.xy);
 float s=(-B+sqrt(max(0.,B*B-A*(C-rim*rim))))/A;
 float z=o.z+r.z*s;
 if(z<0.){
  vec2 w=(o.xy+h*s)/rim;
  return twShaft(site,w,-z,ao,warm,shade*twSunIn(site,vec3(w*rim,z))*max(0.,-dot(w,sun.xy)));
 }
 // The ray and the changing radius of the oak pail share the same
 // parameter. Use c / (-b + sqrt(d)) at the near root to avoid
 // cancellation at the waterline and along a generator of the cone.
 vec2 p=o.xy-twBucket(site);
 float rise=${f((pail.rLip-pail.rFoot)/(pail.lip-pail.foot))};
 float r0=${f(pail.rFoot)}+rise*(o.z-(${f(pail.foot)})),dr=rise*r.z;
 float qa=A-dr*dr,qb=dot(p,h)-r0*dr,qc=dot(p,p)-r0*r0;
 float discr=qb*qb-qa*qc;
 if(discr>=0.){
  float den=sqrt(discr)-qb;
  float sb=max(0.,qc)/max(.000001,den);
  float zb=o.z+sb*r.z;
  if((den>.000001||qc<=0.)&&zb<${f(pail.lip)}){
   vec2 m=p+h*sb;
   float angle=atan(m.y,m.x)-twTurn(site);
   float stave=angle*${f(pail.staves/TAU)};
   float centre=(floor(stave)+.5)*${f(TAU/pail.staves)}+twTurn(site);
   vec2 dir=normalize(m+vec2(1.e-7));
   vec3 side=normalize(vec3(mix(dir,vec2(cos(centre),sin(centre)),.62),-rise));
   vec3 contact=twShade(ao)*vec3(1.21,1.11,.99)+solar*shade*.83*max(0.,dot(sun,side));
   float joint=smoothstep(.39,.5,abs(fract(stave)-.5));
   float figure=twNoise(vec3(dir*3.4,zb*.91));
   float pore=twNoise(vec3(dir*17.2,zb*1.88));
   float dry=smoothstep(.002,.092,zb+.015*(figure-.5));
   vec3 timber=vec3(.337,.15,.058)*(.53+.57*figure+.47*pore)*(1.-.44*joint)*mix(.35,.91,dry);
   float band=min(max(${f(pail.lowerHoop[0])}-zb,zb-${f(pail.lowerHoop[1])}),
                  max(${f(pail.upperHoop[0])}-zb,zb-${f(pail.upperHoop[1])}));
   vec3 iron=vec3(.097,.095,.087)*(.75+.51*pore)+vec3(.075,.08,.1)*fifth(1.-sat(dot(-r,side)));
   vec3 base=mix(iron,timber,smoothstep(-.006,.006,band));
   return base*contact+twGold(warm,base);
  }
 }
 float top=twCeiling(site),ring=twPosts(site);
 s=(-B+sqrt(max(0.,B*B-A*(C-ring*ring))))/A;
 z=o.z+r.z*s;
 if(z<top){
  // Ten posts carry the roof; the village shows between them.
  vec2 w=o.xy+h*s;
  float across=abs(fract((atan(w.y,w.x)-twPostTurn(site))*${f(10/TAU)}+.5)-.5)*${f(TAU/10)}*ring;
  vec3 tone=twTimber(site);
  vec3 timber=tone*(twShade(ao)*1.3+solar*shade*.35)*(1.-.45*across*${f(1/POST)})+twGold(warm,tone);
  return mix(twOutdoor(r,.16),timber,1.-smoothstep(${f(POST-.02)},${f(POST+.01)},across));
 }
 vec2 c=o.xy+h*((top-o.z)/max(r.z,.02));
 float reach=length(c);
 vec3 tone=twRoofTone(site)*(.8+.4*twNoise(vec3(c*.9,.2)));
 float spoke=abs(fract((atan(c.y,c.x)-twPostTurn(site))*${f(10/TAU)}+.5)-.5)*${f(TAU/10)}*reach;
 tone*=1.-.45*(1.-smoothstep(.05,.09,spoke));
 vec3 roof=tone*vec3(.2,.165,.13)*(.5+.5*ao)+twGold(warm,tone);
 return mix(roof,twOutdoor(r,.16),smoothstep(twEaves(site)-.05,twEaves(site)+.05,reach));
}
vec3 twWell(int site,vec3 a,vec3 p,vec3 N,vec3 E,vec3 dx,vec3 dy,float ao,float shade,float dist,
            float gate,vec3 warm){
 float px=max(length(dx),length(dy));
 float rim=twRim(site);
 if(abs(N.z)<.5){
  // Edge of the old slab: the outer face of the kerb.
  vec2 along=normalize(vec2(-N.y,N.x));
  return twKerb(p,vec2(dot(a.xy,along)+3.1*float(site),a.z),N,E,dx,dy,ao,shade,dist,gate,0.,1.,warm);
 }
 float r=length(a.xy);
 // At three degrees a pixel is long on the stone: take its true extent.
 float wide=max(fwidth(r),px);
 float cover=smoothstep(rim-wide,rim+wide,r);
 vec3 kerb=vec3(0.),hole=vec3(0.);
 if(cover>0.){
  // One stone to each side of the ${WELL_SIDES}-sided mouth; the arris is damp.
  float across=abs(fract((atan(a.y,a.x)-twTurn(site))*${f(WELL_SIDES/TAU)}+.5)-.5)*${f(TAU/WELL_SIDES)}*r;
  float fine=max(fwidth(across),px);
  float joint=(1.-smoothstep(.003,.003+1.2*fine,across))*(1.-smoothstep(.01,.03,fine));
  kerb=twKerb(p,a.xy,N,E,dx,dy,ao,shade,dist,gate,joint,smoothstep(rim,rim+.035,r),warm);
 }
 if(cover<1.){
  vec3 D=-E;
  D.z=min(D.z,-.012);
  vec2 h=D.xy;
  float A=max(dot(h,h),1.e-6),B=dot(a.xy,h),C=dot(a.xy,a.xy)-rim*rim;
  float reach=(-B+sqrt(max(0.,B*B-A*C)))/A;
  vec2 qw=a.xy+h*(twDrop/-D.z);
  // dx/dy already include the grazing-angle stretch of the slab.
  float fp=px*(1.+twDrop/max(.035,-D.z*dist));
  float onWater=smoothstep(-fp,fp,rim-length(qw));
  vec3 wall=vec3(0.),water=vec3(0.);
  if(onWater<1.){
   vec2 w=(a.xy+h*reach)/rim;
   float depth=min(twDrop,-D.z*reach);
   wall=twShaft(site,w,depth,ao,warm,shade*twSunIn(site,vec3(w*rim,-depth))*max(0.,-dot(w,sun.xy)));
  }
  if(onWater>0.){
   vec2 q=qw*min(1.,(rim-.002)/max(length(qw),.001));
   vec3 still=twStill(site,q,sceneTime,max(.00001,fp*(-D.z)),fp,normalize(h+vec2(1.e-5,0.)));
   // The water climbs a few millimetres up the stone.
   float lip=exp(-(rim-length(q))*250.)*(1.-smoothstep(.004,.012,wide));
   // A separate meniscus curves away from the immersed chine.
   vec2 edge=q-twBucket(site);
   float radial=length(edge);
   float footR=${f(pail.rFoot+(pail.water-pail.foot)*(pail.rLip-pail.rFoot)/(pail.lip-pail.foot))};
   float cling=exp(-abs(radial-footR)*128.)*(1.-smoothstep(.013,.06,fp));
   vec2 slope=still.xy+normalize(q+vec2(1.e-5,0.))*lip*.8-edge/max(radial,.001)*(.042*cling);
   vec3 n=normalize(vec3(-slope,1.));
   vec3 o=vec3(q,-twDrop);
   vec3 R=reflect(D,n);
   R.z=abs(R.z)+.002;R=normalize(R);
   float nv=sat(dot(n,E));
   float F=.02+.98*fifth(1.-nv);
   float lit=shade*twSunIn(site,o);
   vec3 mirror=twWellView(site,o,R,ao,warm,shade)
     +twLamps(twCentre(site)+o,R,.00002+.02*still.z+.3*px*px,twCentre(site),rim);
   vec3 H=normalize(E+sun);
   vec3 glint=solar*lit*lobe(max(nv,.03),sat(dot(n,sun)),sat(dot(n,H)),.00035+.2*still.z*still.z+.5*px*px)
     *(.02+.98*fifth(1.-sat(dot(E,H))));
   // Down the flooded shaft. Green water closes over the stone within a metre.
   vec3 T=refract(D,n,.7502);
   float A2=max(dot(T.xy,T.xy),1.e-6),B2=dot(q,T.xy);
   float run=(-B2+sqrt(max(0.,B2*B2-A2*(dot(q,q)-rim*rim))))/A2;
   float sink=-T.z*run;
   vec2 w2=(q+T.xy*run)/rim;
   float stain=twNoise(vec3(atan(w2.y,w2.x)*rim*.9,sink*2.3,.83));
   vec3 top=twShade(ao)+solar*lit*.5;
   vec3 below=(vec3(.11,.13,.07)*(.6+.8*stain)*exp(-vec3(1.7,.85,1.15)*(run+sink))
     +vec3(.02,.046,.034)*(1.-exp(-.8*run)))*top;
   water=mix(below,mirror,F)+glint;
  }
  hole=mix(wall,water,onWater);
 }
 return mix(hole,kerb,cover);
}
// What the trough mirrors, or shows through the thread, along r from o
// (metres from the centre of the water, z above its level).
vec3 twCappedView(vec3 o,vec3 r,float ao,vec3 warm,float shade){
 // From here every ray looking north either meets the roof or goes
 // below its lip. Integrate the bright slit over a finite cone of rays.
 float A=max(dot(r.xy,r.xy),1.e-6);
 vec2 hitAt=(mix(vec2(${f(t.roofU[0])},${f(t.roofV[0])}),
                    vec2(${f(t.roofU[1])},${f(t.roofV[1])}),step(vec2(0.),r.xy))
            -o.xy-vec2(${f(t.at[0]-t.site[0])},${f(t.at[1]-t.site[1])}))
             /(mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xy))*max(vec2(.000001),abs(r.xy)));
 float travel=min(hitAt.x,hitAt.y);
 float crosscut=o.y+r.y*travel+${f(t.at[1]-t.site[1]-t.ridgeLine)};
 float extent=${f(t.soffit+t.datum-t.z)}-max(${f(t.fallNorth)}*crosscut,-${f(t.fallSouth)}*crosscut);
 float edge=(o.z+r.z*travel-extent)/max(.001,travel);
 float glass=1.-smoothstep(-.087,.087,edge);
 vec3 fields=vec3(0.);
 if(glass>.001){
  vec3 outside=twOutdoor(r,.07+.16*max(0.,r.y)*inversesqrt(A));
  fields=outside/(1.+.57*outside);
 }
 float roof=twShelter(o,r);

 for(int i=0;i<2;i++){
  vec2 c=vec2(i==0?${f(t.posts[0][0])}:${f(t.posts[1][0])},${f(t.posts[0][1])});
  float sb=dot(c-o.xy,r.xy)/A;
  vec2 m=o.xy+r.xy*sb-c;
  if(sb>0.&&(roof<0.||sb<roof)&&max(abs(m.x),abs(m.y))<${f(t.postHalf)}){
   vec3 post=vec3(.118,.056,.025)*(.7+.5*twNoise(vec3(m*3.,(o.z+r.z*sb)*.8)));
   return post*(twShade(ao)*1.2+solar*shade*.3)+twGold(warm,post);
  }
 }
 if(glass<.999){
  vec3 hit=o+r*(roof>0.?roof:travel);
  // Boards 34 cm wide run along the shelter, on rafters a metre apart.
  float pitch=abs(hit.y+${f(t.at[1]-t.site[1]-t.ridgeLine)})*1.08;
  float row=pitch*${f(1/.3376)};
  vec3 wood=vec3(.274,.176,.107)*(.539+.119*mod(floor(row)*7.,4.))*(.75+.5*twNoise(vec3(hit.x*.7,pitch*2.1,.3)));
  wood*=1.-.35*(1.-smoothstep(.012,.035,abs(fract(row+.5)-.5)));
  float bay=(hit.x+${f(t.at[0]-t.site[0]+52.931)})*${f(1/.989)};
  float rafter=1.-smoothstep(.061,.086,abs(fract(bay+.5)-.5));
  float purlin=1.-smoothstep(.074,.1,abs(fract(pitch*${f(1/.9454)}+.5)-.5));
  wood=mix(wood,vec3(.094,.045,.02),max(rafter,purlin));
  vec3 canopy=wood*vec3(.24,.22,.195)*(.45+.55*ao)+twGold(warm,wood);
  return mix(canopy,fields,glass);
 }
 return fields;
}
vec3 twTroughView(vec3 o,vec3 r,float ao,vec3 warm,float shade){
 vec2 way=vec2(r.x<0.?-1.:1.,r.y<0.?-1.:1.),slow=way*max(abs(r.xy),vec2(1.e-5));
 // Its own boards, then the capping that overhangs them.
 vec2 tt=(way*twHalf-o.xy)/slow;
 float s=max(0.,min(tt.x,tt.y));
 float z=o.z+r.z*s;
 bool board=z<.108;
 if(!board){
  tt=(way*vec2(${f(t.inner[0]-.038)},${f(t.inner[1]-.0475)})-o.xy)/slow;
  s=max(0.,min(tt.x,tt.y));
  z=o.z+r.z*s;
 }
 // The curved thread averages a much larger arc of the capping
 // than a nearly flat patch of water at the same position.
 float spread=.004+.075*min(.85,s)+.088*smoothstep(.001,.035,o.z);
 float reveal=smoothstep(twBoard-spread,twBoard+spread,z);
 vec3 wood=vec3(0.);
 if(reveal<.999){
  vec2 w=o.xy+r.xy*s;
  float along=tt.x<tt.y?w.y:w.x;
  float n=twNoise(vec3(along*1.7,z*9.,tt.x<tt.y?.2:.7)),fine=twNoise(vec3(along*.6,z*31.,.4));
  vec3 oak=(board?vec3(.2,.105,.047):vec3(.118,.056,.025))*(.6+.5*n+.4*fine);
  // Wet to a hand's breadth above the line, green just at it.
  oak*=mix(vec3(.36,.4,.33),vec3(1.),smoothstep(0.,.035,z+.012*(n-.5)));
  oak*=board?1.:mix(.45,1.,smoothstep(.108,.125,z));
  wood=oak*(twShade(ao)+solar*shade*.3)+twGold(warm,oak);
 }
 if(reveal<.001)return wood;
 return mix(wood,twCappedView(o,r,ao,warm,shade),reveal);
}
vec3 twTroughWater(vec3 a,vec3 E,vec3 dx,vec3 dy,float ao,float shade,vec3 warm){
 float px=max(length(dx),length(dy));
 vec3 D=-E;
 D.z=min(D.z,-.03);
 float fp=px/max(.1,-D.z);
 float time=sceneTime;
 vec2 q=clamp(a.xy,-twHalf,twHalf);
 vec4 rings=twRings(q,time,px,fp,normalize(D.xy+vec2(1.e-5,0.)));
 // A gust reaches under the eaves as a faint shiver; nothing else stirs.
 vec3 place=twTrough+vec3(q,0.);
 float gust=smoothstep(.5,.68,twNoise(vec3(place.xy*.011-vec2(.938,.347)*time*.034,time*.019)));
 float fine=1.-smoothstep(.006,.02,fp);
 vec2 cat=vec2(twNoise(vec3(q*vec2(4.4,6.1)+vec2(-.52,.07)*time,.3+.27*time)),
               twNoise(vec3(q.yx*vec2(5.2,4.1)+vec2(.11,-.46)*time,.71-.23*time)))-.49;
 vec2 slope=rings.xy+cat*(.006+.05*gust)*fine;
 // Meniscus on the four boards.
 vec2 gap=twHalf-abs(q);
 float lip=exp(-min(gap.x,gap.y)*250.)*(1.-smoothstep(.004,.012,fp));
 slope+=(gap.x<gap.y?vec2(q.x<0.?-1.:1.,0.):vec2(0.,q.y<0.?-1.:1.))*lip*.8;
 vec3 n=normalize(vec3(-slope,1.));
 vec3 o=vec3(q,0.);
 vec3 R=reflect(D,n);
 R.z=abs(R.z)+.002;R=normalize(R);
 float nv=sat(dot(n,E));
 float F=.02+.98*fifth(1.-nv);
 vec3 mirror=twTroughView(o,R,ao,warm,shade)
   +twLamps(place,R,.00003+.5*rings.w+.02*dot(slope,slope)+.3*fp*fp,twTrough,0.);
 // The capping shades the water from a low sun.
 float lit=0.;
 if(sun.z>.02){
  vec2 way=vec2(sun.x<0.?-1.:1.,sun.y<0.?-1.:1.);
  vec2 ts=(way*twHalf-q)/(way*max(abs(sun.xy),vec2(1.e-5)));
  lit=shade*smoothstep(twBoard-.015,twBoard+.015,sun.z*min(ts.x,ts.y));
 }
 vec3 H=normalize(E+sun);
 vec3 glint=solar*lit*lobe(max(nv,.03),sat(dot(n,sun)),sat(dot(n,H)),.0004+rings.w+.5*fp*fp)
   *(.02+.98*fifth(1.-sat(dot(E,H))));
 // Through the water to the boards of the bed, or of the nearer side.
 vec3 T=refract(D,n,.7502);
 float run=twDepth/max(.05,-T.z),sink=twDepth;
 vec2 bed=q+T.xy*run;
 bool side=abs(bed.x)>twHalf.x||abs(bed.y)>twHalf.y;
 if(side){
  vec2 way=vec2(T.x<0.?-1.:1.,T.y<0.?-1.:1.);
  vec2 tt=(way*twHalf-q)/(way*max(abs(T.xy),vec2(1.e-5)));
  run=max(0.,min(tt.x,tt.y));
  bed=q+T.xy*run;sink=-T.z*run;
 }
 float n1=twNoise(vec3(bed*vec2(.9,5.3),.52+sink)),n2=twNoise(vec3(bed*vec2(7.,23.),.17));
 vec3 boards=vec3(.185,.12,.067)*(.55+.6*n1+.35*n2);
 // Silt settles away from the inlet; a green film takes the rest.
 float silt=side?0.:smoothstep(.38,.66,twNoise(vec3(bed*vec2(1.3,2.9),.91))+.25*smoothstep(-.9,1.3,bed.x)-.1);
 boards=mix(boards,vec3(.105,.098,.066),.6*silt);
 boards=mix(boards,vec3(.03,.06,.022),.38*smoothstep(.45,.7,n1));
 boards*=side?.7:mix(.6,1.,smoothstep(0.,.07,min(twHalf.x-abs(bed.x),twHalf.y-abs(bed.y))));
 // Ripples gather the sun into moving lines on the bed.
 float focus=clamp(1.+1.5*rings.z,.3,2.6);
 vec3 skyIn=twShade(ao);
 vec3 lightIn=skyIn*(1.12+.48*rings.z)+solar*lit*.75*max(.2,sun.z)*focus;
 vec3 pass=exp(-vec3(.62,.21,.33)*(run+.7*sink));
 vec3 below=boards*lightIn*pass+vec3(.04,.105,.089)*lightIn*(1.-exp(-1.6*run))+twGold(warm,boards)*pass;
 vec3 colour=mix(below,mirror,F)+glint;
 // Chaff rides the slow set from the inlet towards the far board.
 float fleck=0.;
 if(fine>.001&&q.x>-.65){
  // One drifting oat hull in some cells. Offset both axes and warp
  // the field so neighbouring pieces cannot queue up in straight rows.
  vec2 drift=q-vec2(.013*time,.0);
  drift+=vec2(.016*sin(11.7*drift.y+1.3*time),.013*sin(10.6*drift.x+.92*time));
  vec2 uv=mat2(.816,.578,-.578,.816)*drift*17.3;
  vec3 seed=fract(floor(uv).xyx*vec3(.1031,.11369,.13787));
  seed+=dot(seed,seed.yzx+19.19);
  seed=fract((seed.xxy+seed.yzz)*seed.zyx);
  if(seed.z>.552){
   vec2 local=fract(uv)-.5-.697*(seed.xy-.5);
   float yaw=5.93*seed.x+.23*sin(time+seed.y*9.);
   vec2 v=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*local;
   float r=length(v*vec2(.48,1.));
   float size=.018+.035*seed.z*seed.y;
   float aa=min(.035,.006+fp*8.65);
   fleck=(1.-smoothstep(size-aa,size+aa,r))*smoothstep(-.6,.35,q.x)*fine;
  }
 }
 colour=mix(colour,vec3(.34,.27,.14)*(skyIn+solar*lit*.4),.5*fleck);
 // Broken water where the thread lands, and the bubbles it carries out.
 vec2 d0=q-vec2(${foot.map(f).join(',')});
 float r0=length(d0);
 float boil=twNoise(vec3(d0*32.+vec2(0.,time*.91),time*1.04));
 float foam=(1.-smoothstep(.006,.031,r0+.018*(boil-.5)))*(.28+.99*boil);
 vec2 drifting=d0-.005*vec2(sin(time*19.+d0.y*72.),cos(time*16.+d0.x*81.));
 float clear=twNoise(vec3(drifting*8.6-vec2(time*.31,.0),time*.28));
 float bubbles=twNoise(vec3(drifting*23.-vec2(.58*time,.1*time),time*.53));
 float beads=smoothstep(.53,.74,bubbles+.65*(clear-.5))*smoothstep(.009,.027,r0)*(1.-smoothstep(.043,.126,r0));
 float white=max(foam,.59*beads)*(1.-.7*smoothstep(.01,.04,fp));
 return mix(colour,vec3(.72,.78,.78)*(skyIn*1.6+solar*lit*.5),white);
}
// The falling thread. The pack carries a five-sided rod 32 mm across; the
// water inside it narrows as it gathers speed (19 mm at the nozzle, 8 mm at
// the surface) and carries its swellings down at the speed of the fall.
vec3 twThread(vec3 a,vec3 E,float ao,float shade,vec3 warm){
 float h=clamp(twFall-a.z,0.,twFall);
 float age=twFallTime(h);
 float born=sceneTime-age;
 vec2 axis=vec2(${foot.map(f).join(',')})+vec2(${lean.map(f).join(',')})*sat((a.z-.26)*${f(1/.181)});
 vec3 right=normalize(vec3(E.y,-E.x,0.)+vec3(1.e-5,0.,0.));
 // Each widening is stamped with the time it left the copper lip.
 // The phase advances less than a quarter cycle in a 30 Hz frame.
 float flutter=.173*sin(8.2*born)+.108*sin(13.32*born+.2);
 float grow=.29+.71*smoothstep(.0,.114,age);
 float phase=born*34.61+.95*sin(3.2*born+.33)+.49*sin(6.3*born-.59);
 float bead=sin(phase);
 float radius=.0095*sqrt(${f(.55)}/(${f(.55)}+${f(9.807)}*age))*(1.+.2*bead*grow);
 float c=(dot(a.xy-axis,right.xy)-.00285*flutter*grow)/radius;
 if(abs(c)>1.)discard;
 vec3 toward=normalize(vec3(E.xy,0.)+vec3(0.,1.e-5,0.));
 vec3 n=normalize(right*c+toward*sqrt(max(0.,1.-c*c))+vec3(0.,0.,.205*cos(phase)*grow));
 vec3 o=vec3(axis,a.z);
 // A column of water is a lens: it shows the far side turned about.
 vec3 through=normalize(vec3(-E.xy-right.xy*c*1.35,.22-.4*E.z+.217*bead*grow));
 vec3 R=reflect(-E,n);
 R.z=abs(R.z);
 float F=.03+.97*fifth(sat(abs(c)));
 vec3 colour=mix(twTroughView(o,through,ao,warm,shade)*vec3(.94,.98,.96),twTroughView(o,normalize(R),ao,warm,shade),.8*F);
 vec3 H=normalize(E+sun);
 // Fine bubbles and refracted daylight inside the free stream.
 float silver=.082+.22*pow(abs(c),3.)+.114*smoothstep(-.75,1.,bead)*grow;
 // The curved filament gathers a cone of rays even at normal
 // incidence. Limit the sharp swing from a rafter to a bright gap.
 colour=colour*1.085/(1.+colour*1.44);
 colour+=twShade(ao)*vec3(.76,.94,1.)*silver;
 colour+=solar*shade*pow(sat(dot(n,H)),90.)*1.6;
 colour+=twLamps(twTrough+o,normalize(R),.002,twTrough,0.)*.6;
 return colour;
}
// Replace the glazier's finish on the three surveyed water bodies. Every
// other face returns untouched; the caller's later lantern pass is silenced
// for the faces handled here, since each part above takes its own.
void troughWater(inout vec3 colour,inout Finish f,vec3 p,vec3 N,vec3 E,vec3 dx,vec3 dy,
                 float kind,float ao,float shade,float dist,float gate){
 if(mirrorHeight>3.||gate<=.001)return;
 int site=twSite(p,kind);
 if(site==0)return;
 vec3 a=p-twCentre(site);
 vec3 warm=vec3(0.);
 if(twilight>.001&&dist<164.){
  vec3 night=localIrradiance(p+.094*N);
  warm=twilight*night.x/(1.+1.018*night.x)*vec3(1.,.354,.083)*(1.-smoothstep(114.,164.,dist));
 }
 vec3 result;
 if(site<3)result=twWell(site,a,p,N,E,dx,dy,ao,shade,dist,gate,warm);
 else if(N.z>.9&&abs(a.z)<.004)result=twTroughWater(a,E,dx,dy,ao,shade,warm);
 else if(a.z>-.002&&length(a.xy-twInlet)<.04)result=twThread(a,E,ao,shade,warm);
 else if(a.z>.004&&a.z<${f(t.rings[1])})discard;
 else return;
 colour=mix(f.base*(.37+.29*ao),result,gate);
 f.base=vec3(0.);f.normal=vec3(0.);
}
`;
