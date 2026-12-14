// Procedural weave, folded hems, running topstitching and natural working
// patina for resident aprons (verger 311, wicker 324, jar 356, apron bib 385,
// and apron shoulder straps 386).
//
// Integration API (zero new samplers, uniforms, varyings or attributes):
//   In resident-detail.js:
//     1. import {apronWeave} from './apron-weave.js';
//     2. Splice `${apronWeave}` inside `residentDetail` right after `${seamstress}`.
//     3. Inside `residentSurface`, at the start of `}else if(cloth){`:
//          if(isApronCloth(mtl))return apronWeaveSurface(dye,base,n,rough,g,ux,uy,px,py,footprint);
//   Non-apron cloth, hair, skin, carried props, deform.js and materials.js
//   remain completely untouched.

export const APRON_MTLS=Object.freeze([311,324,356,385,386]);

export const apronWeave=`
bool isApronCloth(int m){
 return m==311||m==324||m==356||m==385||m==386;
}
float apronBand(float a,float w,float px){
 float h=max(.5*px,.00004);
 return clamp((min(a+h,w)-max(a-h,-w))/(2.*h),0.,1.);
}
float apronTrain(float x,float duty,float px){
 float h=max(.5*px,.00004),a=x-h,b=x+h;
 return clamp(((floor(b)-floor(a))*duty+min(fract(b),duty)-min(fract(a),duty))/(2.*h),0.,1.);
}
float apronFine(float px,float period){
 return 1.-smoothstep(.26,.72,px/max(1.e-5,period));
}
float apronNoise(vec2 p,float slice,float px){
 float lod=log2(max(1.,px*float(textureSize(wearTex,0).x)));
 return textureLod(wearTex,vec3(p,slice),lod).r-.5;
}
float apronStitch(float across,float along,float pitch,float pxA,float pxL){
 return apronBand(across,.00055,pxA)*apronTrain(along/pitch,.56,pxL/pitch);
}
// Curated linen, canvas and serge tones per apron material, varied per person
// via residentSeed() without channel-swizzled green tinting or blue texture cast.
vec3 apronPalette(int m,vec3 id,vec3 tint){
 float l=max(.15,dot(tint,vec3(.299,.587,.114)));
 vec3 gentle=mix(vec3(1.),clamp(tint/l,.84,1.16),.12);
 float value=mix(.92,1.07,id.y);
 vec3 col;
 if(m==385||m==386){
  // Heavy craftsman / potter / shopkeeper work canvas (oatmeal, hemp, ecru, slate).
  if(id.x<.36)col=mix(vec3(.485,.420,.318),vec3(.448,.382,.284),id.x/.36);
  else if(id.x<.66)col=mix(vec3(.425,.358,.262),vec3(.388,.318,.230),(id.x-.36)/.30);
  else if(id.x<.86)col=mix(vec3(.542,.486,.390),vec3(.498,.446,.356),(id.x-.66)/.20);
  else col=mix(vec3(.248,.272,.300),vec3(.292,.308,.326),(id.x-.86)/.14);
  col*=gentle*value;
  if(m==386)col=mix(col*.62,vec3(.228,.176,.120),.36);
 }else if(m==324){
  // Wicker market woman: clean natural bleached-to-oatmeal linen.
  col=mix(vec3(.572,.510,.406),vec3(.658,.608,.506),id.x)*gentle*mix(.95,1.04,id.y);
 }else if(m==356){
  // Jar craftswoman: warm flax, hemp biscuit, or soft work-slate linen.
  if(id.x<.55)col=mix(vec3(.438,.368,.270),vec3(.522,.456,.352),id.x/.55);
  else if(id.x<.82)col=mix(vec3(.368,.314,.244),vec3(.418,.356,.274),(id.x-.55)/.27);
  else col=mix(vec3(.278,.294,.312),vec3(.336,.344,.352),(id.x-.82)/.18);
  col*=gentle*value;
 }else{
  // Verger (311): solemn charcoal-peat or deep slate serge.
  col=mix(vec3(.098,.084,.070),vec3(.142,.120,.096),id.x);
  if(id.z>.65)col=mix(col,vec3(.096,.104,.114),.55);
  col*=gentle*mix(.92,1.08,id.y);
 }
 return col;
}
// Isotropic physical-metre cloth coordinates clothM=(cx,cy) and physical edge
// distances edges=(dSide, dBot, dTop) in rest space (nominal height 1.75 m).
void apronCoords(int m,out vec2 clothM,out vec3 edges){
 const float H=1.75;
 if(m==386){
  float u=clamp(st.x,0.,1.),v=clamp(st.y,0.,1.);
  clothM=vec2((u-.5)*.028,v*.420);
  edges=vec3(min(u,1.-u)*.028,v*.420,(1.-v)*.420);
  return;
 }
 vec3 q=habitRest;
 float un=clamp(st.x/.8,0.,1.),vn=clamp(st.y/1.46,0.,1.);
 bool female=m==324||m==356;
 float cx;
 if(female){
  float dy=max(.04,-q.y+.02);
  cx=atan(q.x,dy)*length(vec2(q.x,dy))*H;
 }else{
  cx=q.x*H;
 }
 float zBot=m==385?.319:m==311?.320:m==356?.144:.131;
 float zTop=m==385?.785:m==311?.646:m==356?.629:.631;
 float cy=(q.z-zBot)*H;
 float halfW;
 if(m==385){
  float waistW=.084+.039*pow(max(0.,1.-vn),1.5);
  float taper=1.-.483*clamp((q.z-.635)/.105,0.,1.);
  halfW=waistW*taper*H;
 }else if(m==311){
  halfW=(.083+.040*pow(max(0.,1.-vn),1.45))*H;
 }else if(m==356){
  halfW=(.108+.127*pow(max(0.,1.-vn),1.55))*H;
 }else{
  halfW=(.111+.131*pow(max(0.,1.-vn),1.55))*H;
 }
 float heightM=(zTop-zBot)*H;
 clothM=vec2(cx,cy);
 edges=vec3(min(un,1.-un)*2.*halfW,vn*heightM,(1.-vn)*heightM);
}
vec4 apronWeaveSurface(vec3 dye,inout vec3 base,inout vec3 n,inout float rough,vec3 g,
                       vec2 ux,vec2 uy,vec3 px,vec3 py,float footprint){
 vec3 id=residentSeed();
 vec2 clothM;vec3 edges;
 apronCoords(mtl,clothM,edges);
 float dSide=edges.x,dBot=edges.y,dTop=edges.z;
 bool strap=mtl==386,bib=mtl==385,verger=mtl==311;

 // Clean natural cloth colour and matte woven roughness (replaces green swizzle
 // and blue rough_linen albedo cast at all quality tiers and in reflections).
 vec3 col=apronPalette(mtl,id,tintAO.rgb);
 float baseRough=verger?.84:strap?.82:bib?.83:.79;

 // Smooth rest-space contact occlusion (vertex AO is flat 1.0 on all aprons).
 float contactAO=1.;
 if(strap){
  // Overlap shadow where the webbing meets the bib and passes under the collar.
  contactAO*=mix(.82,1.,smoothstep(0.,.028,dBot));
  contactAO*=mix(.86,1.,smoothstep(0.,.035,dTop));
 }else if(bib){
  // Soft waist-tie / belt cinch shadow near habitRest.z=0.618 and under neckerchief.
  float waistBand=exp(-sq((habitRest.z-.618)/.026));
  contactAO*=1.-.13*waistBand;
  contactAO*=mix(.89,1.,smoothstep(0.,.045,dTop));
 }else{
  // Under-waistband crease shadow on waist aprons (311, 324, 356).
  contactAO*=mix(.84,1.,smoothstep(.016,.058,dTop));
 }

 // Gentle isotropic working patina (dry clay / flour / dust in lap and lower hem).
 float wearScale=verger?.38:mtl==324?.58:strap?.42:1.;
 float wearOwn=mix(.62,1.08,id.z)*wearScale;
 float pxBroad=max(.004,footprint);
 float wMacro=apronNoise(clothM*1.9+vec2(id.x*2.7,id.y*1.9),.31+id.z*.5,pxBroad*1.9);
 float wMid=apronNoise(clothM*5.8+vec2(id.y*3.9,id.z*2.4),.73+id.x*.5,pxBroad*5.8);
 float pat=sat(.52+1.25*wMacro+.85*wMid);
 float workZone=0.;
 if(bib){
  float zMid=exp(-sq((clothM.y-.33)/.19))*exp(-sq(clothM.x/.15));
  float hemDust=1.-smoothstep(.0,.085,dBot);
  workZone=max(zMid*.78,hemDust*.55);
 }else if(!strap){
  float zMid=exp(-sq((dTop-.24)/.18))*exp(-sq(clothM.x/.20));
  float hemDust=1.-smoothstep(.0,.085,dBot);
  workZone=max(zMid*.68,hemDust*.52);
 }else{
  workZone=.30*(1.-smoothstep(.0,.12,dBot));
 }
 float dustAmt=workZone*pat*wearOwn;
 vec3 dustTone=verger?vec3(.24,.21,.17):bib?mix(vec3(.36,.27,.19),vec3(.55,.46,.35),id.y):mix(vec3(.34,.28,.21),vec3(.52,.44,.34),id.y);
 col=mix(col,mix(col*.84,dustTone,.58),dustAmt*.34);
 baseRough=clamp(baseRough+.06*dustAmt,.72,.94);

 // Recover camera-facing geometric normal n0 cleanly (drops stretched detail0).
 vec3 n0=dot(vN,vN)>.00003?(dot(g,n)<0.?-g:g):n;
 vec4 trait=vec4(contactAO,0.,1.,clamp((1.-contactAO)*.55,0.,.22));

 if(tier<.5||mirrorHeight>=0.){
  base=col;n=n0;rough=baseRough;
  return trait;
 }

 // Orthonormal screen-space tangent frame aligned to isotropic clothM=(cx,cy).
 vec2 dxC=dFdx(clothM),dyC=dFdy(clothM);
 vec2 pxM=max(vec2(.00018),vec2(length(vec2(dxC.x,dyC.x)),length(vec2(dxC.y,dyC.y))));
 float pxEdge=max(pxM.x,pxM.y);
 vec3 t1=cross(py,n0),t2=cross(n0,px);
 vec3 T=t1*dxC.x+t2*dyC.x;
 vec3 B=t1*dxC.y+t2*dyC.y;
 float lT=dot(T,T),lB=dot(B,B);
 float validTB=smoothstep(1.e-14,1.e-10,min(lT,lB));
 float sSign=dot(cross(px,py),n0)<0.?-1.:1.;
 T*=sSign*inversesqrt(max(1.e-14,lT));
 B*=sSign*inversesqrt(max(1.e-14,lB));

 vec2 slope=vec2(0.);
 float nap=1.;
 float crease=0.;

 // 1. Crisp woven thread structure (tabby / 2-2 twill / herringbone webbing).
 float pitch=strap?.0020:bib?.0028:verger?.0025:.0024;
 float fine=apronFine(pxEdge,pitch);
 if(fine>.002){
  if(strap){
   float ph=(abs(clothM.x)*1.85+clothM.y)*(TAU/(pitch*1.35));
   float hb=cos(ph),shb=sin(ph);
   col*=1.+fine*(.062*hb-.028*(1.-abs(hb)));
   slope+=vec2(shb*sign(clothM.x+.00001)*1.1,shb*.65)*(.088*fine);
   nap+=.16*hb*fine;
  }else if(verger){
   // 2/2 diagonal serge twill.
   float ph1=(clothM.x+clothM.y)*(TAU/(pitch*1.45));
   float ph2=(clothM.x-clothM.y)*(TAU/(pitch*1.45));
   float tw=cos(ph1),ct=cos(ph2);
   col*=1.+fine*(.058*tw+.024*ct-.026*(1.-abs(tw)));
   slope+=vec2(sin(ph1),sin(ph1))*(.082*fine);
   nap+=.15*tw*fine;
  }else{
   // Plain tabby canvas/linen: alternating warp (vertical) and weft (horizontal) crowns.
   vec2 ph=clothM*(TAU/pitch);
   float cw=cos(ph.x),cf=cos(ph.y),sw=sin(ph.x),sf=sin(ph.y);
   float over=cw*cf;
   vec3 warpCol=col*vec3(1.052,1.038,1.015);
   vec3 weftCol=col*vec3(.942,.946,.958);
   col=mix(col,mix(weftCol,warpCol,.5+.5*over),fine);
   float gap=1.-abs(over);
   col*=1.-fine*.058*gap;
   slope+=vec2(sw*max(0.,over),sf*max(0.,-over))*(.115*fine);
   baseRough=clamp(baseRough+fine*(.038*gap-.018*abs(over)),.70,.94);
   nap+=.18*over*fine;
  }
 }

 // 2. Balanced handspun yarn slubs & coarse homespun rib (readable at 1.2-2.5 m).
 float slubFade=1.-smoothstep(.009,.036,pxEdge);
 if(slubFade>.002){
  float sWarp=apronNoise(clothM*vec2(12.,2.0)+id.xy,.17+id.z*.7,max(pxM.x*12.,pxM.y*2.0));
  float sWeft=apronNoise(clothM*vec2(2.0,12.)+id.yx,.53+id.x*.7,max(pxM.x*2.0,pxM.y*12.));
  float sFib=apronNoise(clothM*28.+id.zx,.81,pxEdge*28.);
  col*=1.+slubFade*(.105*(sWarp+sWeft)+.055*sFib);
  slope+=vec2(sWarp,sWeft)*(.085*slubFade);
  baseRough=clamp(baseRough+.045*slubFade*(sWarp+sWeft),.70,.94);
  nap+=.45*slubFade*(sWarp-sWeft);
 }

 // 3. Gentle broad drape (bounded low slope, replaces 45-deg camo blobs).
 float drapeA=apronNoise(clothM*vec2(1.25,.9)+vec2(id.x*3.1,id.y*2.3),.23+id.z*.8,pxEdge*1.25);
 float drapeB=apronNoise(clothM*vec2(2.6,2.1)+vec2(id.y*4.7,id.z*1.9),.61+id.x*.8,pxEdge*2.6);
 slope+=vec2(drapeA*.16+drapeB*.07,drapeB*.11-drapeA*.05);
 float foldAccess=clamp(.95+.18*drapeA,.87,1.);

 // 4. Tailoring: turned double hems, selvedge roll, running stitches, border, pocket.
 float detailFade=1.-smoothstep(.014,.044,pxEdge);
 vec3 threadCol=verger?vec3(.245,.218,.172):col*vec3(.58,.54,.49);

 if(strap){
  float pxS=max(.00018,length(vec2(dFdx(dSide),dFdy(dSide))));
  float selv=1.-smoothstep(.0022,.0034,dSide);
  float lip=1.-smoothstep(.0,.0025,dSide);
  col*=1.+.04*lip-.05*apronBand(dSide-.0032,.0007,pxS);
  slope.x+=sign(clothM.x+.00001)*.13*lip;
  float stLine=apronStitch(dSide-.0050,clothM.y,.0052,pxS,pxM.y)*detailFade;
  col=mix(col,threadCol,stLine*.72);
  // Subtle woven centre stripe along webbing.
  float midStripe=apronBand(clothM.x,.0022,pxM.x);
  col=mix(col,col*.84,midStripe*.45);
 }else{
  float pxS=max(.00018,length(vec2(dFdx(dSide),dFdy(dSide))));
  float pxB=max(.00018,length(vec2(dFdx(dBot),dFdy(dBot))));
  float pxT=max(.00018,length(vec2(dFdx(dTop),dFdy(dTop))));
  float topW=bib?.014:.022;

  // Rolled outer cloth lips (visual thickness along cut edges).
  float lipS=1.-smoothstep(.0,.0035,dSide);
  float lipB=1.-smoothstep(.0,.0038,dBot);
  float lipT=1.-smoothstep(.0,.0035,dTop);
  float edgeWear=max(max(lipS,lipB),lipT);
  col=mix(col,col*1.06+vec3(.012,.010,.007),edgeWear*.45);
  slope.x+=sign(clothM.x+.00001)*.13*lipS;
  slope.y+=-.14*lipB+.12*lipT;

  // Turned hem fold step (inner bevel + soft under-fold shadow).
  float stepS=apronBand(dSide-.0125,.0016,pxS);
  float stepB=apronBand(dBot-.0185,.0018,pxB);
  float stepT=apronBand(dTop-topW,.0018,pxT);
  float shS=smoothstep(.011,.0135,dSide)*(1.-smoothstep(.0135,.018,dSide));
  float shB=smoothstep(.017,.0195,dBot)*(1.-smoothstep(.0195,.025,dBot));
  float shT=smoothstep(topW-.001,topW+.0015,dTop)*(1.-smoothstep(topW+.0015,topW+.008,dTop));
  float hemShadow=max(max(shS*.08,shB*.10),shT*(bib?.09:.14));
  col*=1.-hemShadow*detailFade;
  crease=max(crease,hemShadow*1.2);
  slope.x-=sign(clothM.x+.00001)*.11*stepS*detailFade;
  slope.y+=(.12*stepB-.12*stepT)*detailFade;

  // Running topstitching along bottom, side and top/waistband hems.
  if(detailFade>.002){
   float inVert=smoothstep(.013,.017,dBot)*smoothstep(topW-.004,topW,dTop);
   float inHorz=smoothstep(.008,.012,dSide);
   float stBot=apronStitch(dBot-.0155,clothM.x,.0056,pxB,pxM.x)*inHorz;
   float stSide=apronStitch(dSide-.0095,clothM.y,.0056,pxS,pxM.y)*inVert;
   float stTop=apronStitch(dTop-(topW-.0035),clothM.x,.0056,pxT,pxM.x)*inHorz;
   float stTop2=bib?0.:apronStitch(dTop-.0042,clothM.x,.0056,pxT,pxM.x)*inHorz;
   float stitches=clamp(stBot+stSide+stTop+stTop2,0.,1.)*detailFade;
   float holeShadow=clamp(
    apronBand(dBot-.0166,.0007,pxB)*inHorz+
    apronBand(dSide-.0106,.0007,pxS)*inVert+
    apronBand(dTop-(topW-.0023),.0007,pxT)*inHorz,0.,1.)*detailFade;
   col*=1.-.05*holeShadow;
   col=mix(col,threadCol,stitches*.74);
  }

  // Woven selvage border stripe just above the bottom hem (threads interlace through it).
  float bMain=apronBand(dBot-.044,.0030,pxB);
  float bPin=apronBand(dBot-.055,.0011,pxB)+apronBand(dBot-.035,.0010,pxB);
  float border=clamp(bMain+bPin*.82,0.,1.)*smoothstep(.010,.016,dSide);
  if(border>.002){
   vec3 accent;
   if(verger)accent=vec3(.27,.22,.14);
   else if(id.z<.35)accent=vec3(.24,.11,.08);
   else if(id.z<.70)accent=vec3(.11,.15,.21);
   else accent=vec3(.23,.18,.11);
   float weftPick=mix(.78,1.,.5+.5*cos(clothM.x*(TAU/pitch))*fine);
   col=mix(col,accent,border*(verger?.40:.52)*weftPick);
  }

  if(!bib){
   // Gathering pleats fanning down from the waistband on 311, 324, 356.
   float pleatEnv=smoothstep(.018,.036,dTop)*exp(-max(0.,dTop-.022)*9.2);
   float pleatPhase=clothM.x*104.+1.35*sin(clothM.x*23.+id.x*6.);
   float pleat=cos(pleatPhase)*pleatEnv;
   slope.x+=sin(pleatPhase)*(verger?.070:.088)*pleatEnv;
   col*=1.+(verger?.022:.028)*pleat;
   crease=max(crease,max(0.,-pleat)*(verger?.11:.15));
  }else{
   // Bib apron (385): waist seam line, corner strap bar-tacks, and patch pocket.
   float waistY=clothM.y-(.618-.319)*1.75;
   float wSeam=apronBand(waistY,.0016,pxM.y)*smoothstep(.012,.018,dSide);
   float wStitch=apronStitch(waistY+.0035,clothM.x,.0056,pxM.y,pxM.x)*smoothstep(.012,.018,dSide)*detailFade;
   col*=1.-.06*wSeam*detailFade;
   col=mix(col,threadCol,wStitch*.65);
   slope.y-=.07*wSeam*detailFade;

   // Corner bar-tacks where the shoulder straps attach at the bib corners.
   float tackX=abs(abs(clothM.x)-.062);
   float tack=apronBand(tackX,.0085,pxM.x)*apronBand(dTop-.014,.0022,pxT)*detailFade;
   col=mix(col,threadCol,tack*.62);

   // Centered craftsman patch pocket below the waist (cy in [0.238, 0.418], |cx| <= 0.082).
   float pTop=.418-clothM.y,pBot=clothM.y-.238,pSide=.082-abs(clothM.x);
   float pMin=min(min(pTop,pBot),pSide);
   float inPkt=smoothstep(-pxEdge*.6,pxEdge*.6,pMin);
   if(pMin>-.012){
    // Subtle fabric tone separation & lip fade on pocket piece.
    col=mix(col,col*.975,inPkt*.7);
    // Pocket drop shadow just outside bottom and sides, and dark gap at top mouth.
    float outSide=smoothstep(0.,-.0012,pSide)*(1.-smoothstep(-.0012,-.0055,pSide))*step(-.002,min(pTop,pBot));
    float outBot=smoothstep(0.,-.0015,pBot)*(1.-smoothstep(-.0015,-.0065,pBot))*step(-.002,pSide);
    float mouth=apronBand(pTop-.0012,.0020,pxM.y)*smoothstep(-.001,.003,pSide);
    float pktShadow=clamp(outSide*.10+outBot*.12+mouth*.16,0.,1.);
    col*=1.-pktShadow*detailFade;
    crease=max(crease,pktShadow*1.25);

    // Bevel normals along pocket edges.
    float bSide=apronBand(pSide,.0018,pxM.x)*step(0.,min(pTop,pBot));
    float bBot=apronBand(pBot,.0018,pxM.y)*step(0.,pSide);
    float bTop=apronBand(pTop-.0025,.0020,pxM.y)*step(0.,pSide);
    slope.x+=sign(clothM.x+.00001)*.13*bSide*detailFade;
    slope.y+=(-bBot*.13+bTop*.14)*detailFade;

    // Pocket top hem fold + running topstitching + optional centre divider + corner tacks.
    if(detailFade>.002&&inPkt>.01){
     float pHemS=apronStitch(pTop-.011,clothM.x,.0052,pxM.y,pxM.x)*smoothstep(.003,.007,pSide);
     float pSideS=apronStitch(pSide-.0045,clothM.y,.0052,pxM.x,pxM.y)*smoothstep(.003,.007,min(pTop,pBot));
     float pBotS=apronStitch(pBot-.0045,clothM.x,.0052,pxM.y,pxM.x)*smoothstep(.003,.007,pSide);
     float pDiv=id.y>.42?apronStitch(clothM.x,clothM.y,.0052,pxM.x,pxM.y)*smoothstep(.004,.008,min(pTop,pBot)):0.;
     float pTack=apronBand(pTop-.005,.0022,pxM.y)*apronBand(pSide-.005,.0032,pxM.x);
     float pSt=clamp(pHemS+pSideS+pBotS+pDiv+pTack,0.,1.)*inPkt*detailFade;
     col=mix(col,threadCol,pSt*.75);
     // Soft edge wear along pocket opening lip.
     float lipWear=apronBand(pTop-.004,.0035,pxM.y)*inPkt;
     col=mix(col,col*1.05+vec3(.010,.008,.006),lipWear*.45);
    }
   }
  }
 }

 // Bound total normal slope so grazing sunlight never collapses into dark blotches.
 float sLen=length(slope);
 if(sLen>.26)slope*=.26/sLen;
 n=normalize(n0+validTB*(T*slope.x+B*slope.y));
 base=col;
 rough=clamp(baseRough,.70,.94);
 trait.x=clamp(contactAO*foldAccess,.74,1.);
 trait.z=clamp(nap,.72,1.32);
 trait.w=clamp(max((1.-contactAO)*.5,crease),.0,.28);
 return trait;
}
`;
