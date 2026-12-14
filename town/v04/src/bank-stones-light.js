// Shore and bank stone shading plus grounded footing occlusion.
// Preserves the exact fringe(4) vertex transform while adding sloped-ground
// seating, lake-level capillary wetness, meniscus sheen, and contact/cast
// footing shadows. Uses only existing shared uniforms and samplers (6 on
// stone, 2 on footing; well within the WebGL2 16-sampler limit).
import {rockPlates} from './karst-mineral.js';

export const bankStoneVertex=`
attribute vec4 pattern,anchor,scales,bankMeta;
uniform sampler2D groveRange;
uniform vec4 groveUV;
uniform vec3 sun;
varying vec3 point,face,axis,shade;
varying vec4 stoneInfo,waterInfo;
void main(){
 float radius=scales.y,height=scales.x;
 vec2 rot=vec2(cos(anchor.w),sin(anchor.w));
 mat2 turn=mat2(rot,vec2(-rot.y,rot.x));
 float seed=fract(scales.z);
 vec3 local=vec3(turn*position.xy,position.z);
 // Exact fringe(4) silhouette warp and collision clamp from groves-stone.js.
 float phase=seed*6.283;
 local.xy*=1.+.104*vec2(sin(phase+local.y*2.1),cos(phase+local.x*2.4));
 local.z+=.093*(local.x*sin(phase)+local.y*cos(phase));
 float edge=.937+.146/max(radius,.041);
 local.xy*=min(1.,edge*inversesqrt(max(.00001,dot(local.xy,local.xy))));
 point=anchor.xyz+local*vec3(radius,radius,height);
 vec3 n=vec3(turn*normal.xy,normal.z*radius/max(.01,height));
 face=normalize(n);
 axis=vec3(local.xy,(local.z-.246)*1.147);
 vec2 dxy=point.xy-anchor.xy;
 float hGround=point.z-(anchor.z+dot(dxy,bankMeta.xy));
 float hWater=point.z-bankMeta.z;
 float baseLift=anchor.z-bankMeta.z;
 stoneInfo=vec4(hGround,seed,scales.w,height);
 waterInfo=vec4(hWater,baseLift,bankMeta.w,pattern.w);
 float cover=texture2D(groveRange,point.xy*groveUV.xy+groveUV.zw).g;
 float shelter=min(.95,cover*1.85)*(1.-smoothstep(3.2,10.2,max(0.,local.z*height)));
 float rawShade=1.-groveShadow(point);
 float isOutcrop=step(3.5,bankMeta.w);
 float treeCast=rawShade;
 if(isOutcrop>.5){
  // Outcrops from groves.bin stamp their own footprint into groveShadeMap.
  float ownCast=smoothstep(.65,1.15,radius);
  float reach=groveWindow(point.xy).x;
  float contact=ownCast*smoothstep(0.,.14,local.z);
  float above=1.-smoothstep(3.,11.,max(0.,height*local.z));
  float density=rawShade/max(.0001,reach);
  float through=max(0.,density-.502)*2.48;
  treeCast=mix(rawShade,reach*through*above,contact);
 }
 shade=vec3(1.-min(.87,treeCast),haze(point),shelter);
 gl_Position=projectWorld(point);
}`;

export const bankStoneFragment=rockPlates+`
varying vec3 point,face,axis,shade;
varying vec4 stoneInfo,waterInfo;
uniform highp sampler3D wearTex;
uniform vec3 sun,solar;
uniform float twilight,sceneTime;
void main(){
 float opacity=stoneInfo.z;
 if(opacity<.004)discard;
 vec3 view=eyePoint()-point;
 float d=length(view);
 view/=max(.01,d);
 float hGround=stoneInfo.x,seed=stoneInfo.y,stoneH=max(.02,stoneInfo.w);
 float hWater=waterInfo.x,baseLift=waterInfo.y;
 float flags=waterInfo.z,vAo=clamp(waterInfo.w,.45,1.08);
 float site=mod(flags,4.);
 float hasLake=step(site,2.5);
 float isWoodLake=step(.5,site)*step(site,1.5);
 float isEastLake=step(1.5,site)*step(site,2.5);

 vec3 smoothN=normalize(face);
 vec3 facet=normalize(cross(dFdx(point),dFdy(point)));
 if(dot(facet,smoothN)<0.)facet=-facet;
 float crease=1.-max(0.,dot(smoothN,facet));
 float near=1.-smoothstep(20.,56.,d);
 float closeMicro=1.-smoothstep(7.,24.,d);
 float mid=1.-smoothstep(54.,124.,d);

 float facetMix=(.09+.20*smoothstep(.07,.34,crease))*(.58+.42*near);
 vec3 n=normalize(mix(smoothN,facet,facetMix));
 vec3 smoothProj=normalize(mix(axis,smoothN,.44));
 float projSmooth=smoothstep(.24,.78,dot(facet,smoothN));
 vec3 projection=normalize(mix(facet,smoothProj,projSmooth));

 float canopy=clamp(shade.x,0.,1.);
 float treeShade=1.-canopy;
 float shelter=clamp(shade.z,0.,1.);
 float exposure=1.-shelter;
 float sunAspect=clamp(dot(smoothN,vec3(-.024,.504,.863)),0.,1.);
 float coolSide=(1.-sunAspect)*(1.-.55*max(0.,smoothN.z));

 float slow=texture(wearTex,point*.11).r;
 float grain=texture(wearTex,point.yzx*.72).r;
 float speck=.5;
 if(closeMicro>.001)speck=mix(.5,texture(wearTex,point.zxy*3.3).r,closeMicro);

 float seep=slow,bedding=grain;
 #ifdef POCKET
  float tracery=near;
 #else
  float tracery=mid;
 #endif
 if(tracery>.001){
  seep=mix(seep,texture(wearTex,point*vec3(.21,.215,.052)).r,tracery);
  bedding=mix(bedding,texture(wearTex,point*vec3(.062,.048,.245)+vec3(.045*grain)).r,tracery);
 }

 vec3 rockShift=vec3(seed*7.31,fract(seed*13.73)*7.31,fract(seed*29.17)*5.19);
 float rockScale=.84+.32*fract(seed*5.17);
 vec3 macroDrift=vec3(slow-.5,seep-.5,.5*(slow+seep)-.5);

 // Grounded river/bank cobble and limestone mineral variety.
 float rockTone=fract(seed*9.37);
 float bedBand=smoothstep(.18,.82,.48*bedding+.34*slow+.18*grain);
 float litho=clamp(.26*slow+.28*bedding+.14*grain+.32*rockTone,0.,1.);
 vec3 riverSlate=vec3(.112,.128,.146);
 vec3 weatheredLime=vec3(.236,.226,.208);
 vec3 warmDolomite=vec3(.352,.306,.238);
 vec3 color=mix(riverSlate,weatheredLime,smoothstep(.08,.52,litho));
 color=mix(color,warmDolomite,smoothstep(.40,.86,litho*.72+bedBand*.34));
 float paleVein=smoothstep(.60,.90,.42*bedding+.34*slow+.24*grain);
 color=mix(color,vec3(.425,.392,.334),.24*paleVein);

 // Subtle regional geology matching each basin and upland.
 float shoreEast=smoothstep(570.,1050.,point.x)*(1.-smoothstep(14.,26.,point.z));
 float upland=smoothstep(1250.,2120.,point.y)*smoothstep(16.,42.,point.z);
 color*=mix(vec3(1.02,1.,.955),vec3(.90,.965,1.03),max(shoreEast,isEastLake));
 color*=mix(vec3(1.),vec3(.88,.93,.87),isWoodLake*.55);
 color*=mix(vec3(1.),vec3(.91,.95,.99),upland);

 // Triplanar mineral scans from shared rockPlates (#78, plus #169 close-up on PC).
 float rough=.80;
 float tooth=.5;
 if(near>.001){
  vec3 p=point*vec3(.44,.46,.48)*rockScale+rockShift+.022*macroDrift;
  vec3 pores;
  vec4 bed=chalkSample(p,projection,78,pores);
  vec3 detailColor=bed.rgb-.5;
  rough=mix(rough,bed.a,near);
  #ifndef POCKET
   if(closeMicro>.001){
    vec3 chips;
    vec3 pf=point.zyx*.98*rockScale+rockShift.yzx+.012*macroDrift.zyx;
    vec4 fine=chalkSample(pf,projection.zyx,169,chips);
    pores+=.58*closeMicro*chips.zyx;
    detailColor+=.48*closeMicro*(fine.rgb-.5);
    rough=mix(rough,fine.a,.28*closeMicro);
   }
  #endif
  float grey=dot(detailColor,vec3(.26,.60,.14));
  tooth=.5+near*grey;
  color*=clamp(1.+near*2.58*mix(vec3(grey),detailColor,.42),.42,1.58);
  // Crisp micro-cavity occlusion in pores at close range.
  color*=1.-.18*closeMicro*(1.-smoothstep(.24,.60,tooth));
  float grazeDamp=smoothstep(.04,.32,max(0.,dot(view,n)));
  n=normalize(n+near*1.48*(.55+.45*grazeDamp)*(pores-dot(n,pores)*n));
 }

 // Warm ochre / cool slate mineral wash and subtle close mineral fleck.
 float iron=smoothstep(.32,.74,bedding+.20*(seep-.5)+.14*(tooth-.5));
 color*=mix(vec3(1.),mix(vec3(.84,.89,.96),vec3(1.18,1.02,.83),iron),.34);
 color*=1.+.30*(.28*(seep-.5)+.22*(bedding-.5))+closeMicro*.10*(speck-.5);

 // Waterline, capillary wet band, meniscus bio-film and dry mineral tideline.
 float inWaterZone=hasLake*(1.-smoothstep(.03,.34,baseLift));
 float hAbove=max(0.,baseLift+stoneH);
 float lapWave=.006*sin(sceneTime*2.05+point.x*1.85-point.y*1.42+seed*6.283);
 float shoreDry=smoothstep(-.02,.32,baseLift);
 float riseBase=mix(clamp(.105+.155*hAbove,.095,.205),.095*(1.-shoreDry),step(.01,baseLift));
 float riseH=max(.035,riseBase*(1.08-.22*max(0.,smoothN.z)*exposure));
 float poreWarp=.030*(slow-.5)+.018*(grain-.5)+.014*(tooth-.5);
 float hW=hWater+poreWarp+lapWave*(1.-smoothstep(.03,.16,abs(hWater)));

 float wetBand=inWaterZone*(1.-smoothstep(.016,riseH,hW));
 float dampZone=inWaterZone*(1.-smoothstep(riseH*.60,riseH*1.85,hW));
 float meniscus=inWaterZone*(1.-smoothstep(-.012,.050,hW))*(1.-shoreDry*.82);
 float waterCrease=inWaterZone*(1.-smoothstep(-.006,.028,hWater+.008*(grain-.5)))*(1.-shoreDry*.88);

 // Dry vs sunlit weathering on the exposed upper body.
 float pore=smoothstep(.24,.70,.52*tooth+.28*grain+.20*speck);
 float sunBaked=exposure*smoothstep(.16,.84,.58*sunAspect+.48*max(0.,smoothN.z))*(1.-.85*wetBand);
 float runnel=smoothstep(.42,.74,.54*seep+.24*(1.-slow)+.22*grain)*(1.-abs(smoothN.z)*.74)*.48;
 float collarH=clamp(stoneH*.42,.045,.18);
 float groundSeam=1.-smoothstep(-.01,collarH,hGround+.032*(tooth-.5)+.018*(grain-.5));
 float tightSeat=1.-smoothstep(-.008,min(.065,stoneH*.26),hGround+.012*(grain-.5));
 float bedWet=max(dampZone*.72,groundSeam*(.42+.58*shelter));
 float dampSeep=clamp(runnel*(.42+.58*shelter+.30*coolSide)+.42*bedWet*(.45+.55*shelter),0.,1.);

 color=mix(color,color*vec3(1.12,1.06,.95)+vec3(.020,.015,.008),.46*sunBaked*smoothstep(.24,.76,tooth+.24*(slow-.5)));
 color*=mix(vec3(1.),vec3(.60,.66,.72),.50*dampSeep*(1.-wetBand));
 color*=mix(vec3(1.),vec3(.84,.90,.95),.30*shelter*(1.-sunBaked));

 // Ecological woodland moss on sheltered damp shoulders, kept above active waterline.
 float shelf=smoothstep(.16,.74,mix(smoothN.z,n.z,.45));
 float shadeMoss=clamp(shelter*.72+coolSide*.32+isWoodLake*.28,0.,1.);
 float colony=.46*slow+.30*grain+.24*seep;
 float poreBreak=smoothstep(.25,.70,.54*tooth+.26*grain+.20*speck);
 float mossNiche=.20*shelf*(.32+.68*shadeMoss)+.30*shadeMoss*(.35+.65*shelf+.32*bedWet)
                +.18*groundSeam*(.35+.65*shelter)-.26*sunBaked-.45*waterCrease;
 float moss=smoothstep(.64,.82,colony+mossNiche)*(.56+.44*poreBreak);
 moss*=mix(.52,1.,clamp(shelter+.45*coolSide+isWoodLake*.45,0.,1.))*(1.-.85*meniscus);
 float mossEdge=smoothstep(.04,.34,moss)*(1.-smoothstep(.34,.82,moss));
 color*=1.-.24*mossEdge;
 vec3 mossCol=mix(vec3(.030,.054,.018),vec3(.072,.106,.030),smoothstep(.20,.74,grain*.65+pore*.35));
 mossCol=mix(mossCol,vec3(.138,.158,.048),smoothstep(.36,.84,shelf*.52+exposure*.34+pore*.32));
 mossCol*=.72+.44*mix(.5,pore,.40+.60*near);
 color=mix(color,mossCol,.84*moss);

 // Restrained crustose lichen on dry sunlit tops.
 float dryStone=(1.-moss)*(1.-.85*dampZone)*(1.-.72*groundSeam)*(.30+.70*exposure)*smoothstep(-.08,.62,smoothN.z+.26*sunAspect);
 float lichenMask=smoothstep(.54,.74,.38*tooth+.30*grain+.22*slow+.10*speck)*smoothstep(.38,.70,.55*grain+.45*bedding);
 vec3 sageLichen=mix(vec3(.28,.31,.25),vec3(.44,.46,.39),smoothstep(.24,.76,pore));
 color=mix(color,sageLichen,.32*lichenMask*dryStone);

 // Subtle dry mineral tideline just above the capillary zone on open sunlit shore.
 float tideRing=inWaterZone*(1.-isWoodLake)*(1.-shoreDry*.75)
               *smoothstep(riseH*.76,riseH*1.12,hW)*(1.-smoothstep(riseH*1.12,riseH*1.62,hW));
 float saltFleck=tideRing*smoothstep(.40,.78,tooth+.25*(grain-.5))*(.35+.65*sunBaked)*(1.-moss);
 color=mix(color,color*1.16+vec3(.038,.036,.030),.30*saltFleck);

 // Terrain-matched seating collar on dry/damp ground (suppressed where submerged).
 float drySeat=groundSeam*(1.-.90*wetBand);
 float sandyShore=hasLake*(1.-smoothstep(.12,.58,baseLift));
 vec3 sandSeat=mix(vec3(.46,.42,.34),vec3(.35,.34,.25),isWoodLake);
 vec3 turfSeat=mix(vec3(.39,.37,.27),vec3(.29,.30,.21),shelter);
 vec3 seatTint=mix(turfSeat,sandSeat,sandyShore);
 color*=mix(vec3(1.),seatTint,drySeat*.74);

 // Capillary wet darkening & color saturation (total internal reflection in wet pores).
 vec3 satColor=pow(max(color,vec3(.001)),vec3(1.16))*1.14;
 vec3 wetTint=mix(vec3(.42,.47,.50),vec3(.38,.44,.36),isWoodLake);
 color=mix(color,satColor*wetTint,.90*wetBand);
 color*=1.-.20*dampZone*(1.-wetBand);

 // Waterline periphyton / wet mineral rim & crisp waterline contact darkening.
 float bioPatch=smoothstep(.28,.74,.45*grain+.35*slow+.20*tooth);
 float bioMask=meniscus*(.38+.62*bioPatch)*mix(.44,.86,clamp(isWoodLake+.35*shelter,0.,1.));
 vec3 bioCol=mix(vec3(.048,.066,.056),vec3(.034,.056,.026),isWoodLake);
 color=mix(color,bioCol,.58*bioMask);
 color*=1.-.34*waterCrease;

 // Roughness drops sharply in the capillary wet film, stays mineral-matte when dry.
 rough=clamp(rough*(1.-.30*dampSeep)+.14*moss+.08*drySeat,.24,.95);
 rough=mix(rough,.12+.15*(1.-pore),wetBand);
 rough=mix(rough,.10,.45*meniscus);

 // Grounded ambient occlusion at both terrain contact and waterline.
 float baseOcc=(1.-.46*tightSeat*(1.-.65*wetBand))*(1.-.28*waterCrease);
 float selfOcc=pow(clamp(vAo,.42,1.06),1.15)*baseOcc;

 float nl=max(0.,dot(n,sun));
 float nv=max(.001,dot(n,view));
 float sunVis=mix(.14,1.,canopy);
 float direct=nl*sunVis*mix(.46,1.,clamp(vAo,0.,1.));

 vec3 skyTint=mix(vec3(.29,.35,.44),vec3(.21,.28,.35),treeShade);
 vec3 sky=skyTint*(.56+.48*max(0.,n.z)+.14*(1.-abs(n.z)))*mix(1.,.74,treeShade);
 vec3 bounceCol=mix(vec3(.082,.078,.048),vec3(.044,.058,.034),treeShade);
 vec3 bounce=bounceCol*(.30+.70*max(0.,-n.z))*(.55+.45*canopy);
 vec3 evening=mix(vec3(1.),vec3(.58,.68,.81),twilight);
 vec3 rockEvening=mix(vec3(1.),vec3(.92,.96,1.02),twilight);

 // Subtle sky-tinted water-surface bounce onto wet lower flanks facing the lake,
 // replacing flat black undercuts with luminous wet relief above the dark crease.
 float underFace=smoothstep(.32,-.36,n.z);
 vec3 waterBounce=skyTint*rockEvening*mix(vec3(.86,1.02,1.08),vec3(.74,.86,.78),isWoodLake)
                  *(.16+.24*wetBand)*underFace*(1.-.68*waterCrease)*inWaterZone*(1.-.70*shoreDry);

 float wrapSun=.022+.66*direct+.042*rough*sunVis*smoothstep(-.10,.42,dot(n,sun))*(1.-.5*nl);
 vec3 light=(sky+bounce+waterBounce)*mix(rockEvening,evening,moss)*selfOcc+solar*wrapSun;

 // Separate dry mineral specular and glossy capillary wet-film clearcoat.
 vec3 halfLight=normalize(view+sun+vec3(.00001));
 float nh=max(0.,dot(halfLight,n));
 float specBroad=pow(nh,mix(46.,10.,rough))*(1.-.78*rough);
 float specCrisp=pow(nh,mix(96.,26.,rough))*(1.-.72*rough)*(.45+.55*smoothstep(.45,.78,tooth));
 float dryMask=(1.-.94*moss)*(1.-.80*drySeat)*(1.-.65*wetBand)*(.32+.68*near);
 vec3 drySpec=solar*vec3(.97,.93,.85)*(specBroad*.10+specCrisp*.11)*dryMask*direct;

 float wetGlint=pow(nh,mix(150.,44.,rough))*(1.-.52*rough);
 float wetBroad=pow(nh,mix(38.,14.,rough))*(1.-.62*rough);
 float wetSpecMask=wetBand*(1.-.82*moss)*(.56+.44*near);
 vec3 wetSpecTint=mix(vec3(.88,.95,1.02),vec3(.84,.92,.88),isWoodLake);
 vec3 wetSpec=solar*wetSpecTint*(wetBroad*.16+wetGlint*(.32+.24*meniscus))*wetSpecMask*direct;

 // Fresnel sky reflection on wet stone reads cleanly both close-up and at 25-40m.
 float fresDry=pow(1.-nv,3.8);
 float fresWet=.028+.54*pow(1.-nv,4.2);
 vec3 dryRim=skyTint*rockEvening*fresDry*.038*(1.-moss)*(1.-wetBand)*selfOcc*(.5+.5*max(0.,n.z));
 vec3 wetSky=skyTint*rockEvening*mix(vec3(.92,1.02,1.12),vec3(.78,.88,.82),isWoodLake);
 vec3 wetRim=wetSky*fresWet*(.24+.22*meniscus)*wetBand*(1.-.78*moss)*selfOcc*(.42+.58*max(0.,n.z));
 vec3 mossVelvet=vec3(.13,.16,.05)*evening*fresDry*.062*moss*(.45+.55*sunVis);

 color=color*light+drySpec+wetSpec+dryRim+wetRim+mossVelvet;
 gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),shade.y),opacity);
}`;

export const bankFootVertex=`
attribute vec4 anchor,scales,bankMeta,bankCurve;
uniform vec3 sun;
varying vec3 vWorld;
varying vec2 vLocal;
varying vec4 vCast,vMeta,vWater;
void main(){
 if(mirrorHeight>=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float h=scales.x,r=scales.y,opacity=scales.w;
 float wZ=bankMeta.z,flags=bankMeta.w;
 float site=mod(flags,4.);
 float hasLake=step(site,2.5);
 float hAbove=(hasLake>.5&&anchor.z<wZ)?max(0.,anchor.z+h-wZ):h;
 if(hAbove<=.006||opacity<=.004||r<=.005){gl_Position=vec4(2.,2.,2.,1.);return;}

 vec2 sunXY=sun.xy;
 float sunLen=length(sunXY);
 vec2 sunDir=sunLen>.001?-sunXY/sunLen:vec2(1.,0.);
 vec2 sunPerp=vec2(-sunDir.y,sunDir.x);
 float castReach=clamp(hAbove*sunLen/max(.24,sun.z),0.,min(2.35*hAbove,1.95*r));

 float back=1.62*r;
 float front=1.62*r+castReach*1.12;
 float side=1.62*r+castReach*.22;
 float along=mix(-back,front,position.x*.5+.5);
 float across=position.y*side;
 vec2 worldOff=sunDir*along+sunPerp*across;

 // Quadratic surface fit drapes cleanly over concave shore toes and convex bank crests.
 vec2 offC=clamp(worldOff,vec2(-1.6*r),vec2(1.6*r));
 float gZ=anchor.z+dot(worldOff,bankMeta.xy)
         +.5*(bankCurve.x*offC.x*offC.x+bankCurve.y*offC.y*offC.y)
         +bankCurve.z*offC.x*offC.y;
 float onWater=hasLake*step(gZ,wZ);
 float slopeLen=length(bankMeta.xy);
 float landLift=min(hAbove*.42,clamp(.006+.028*slopeLen+bankCurve.w,.006,.028));
 float lift=mix(landLift,.004,onWater);
 vec3 p=vec3(anchor.xy+worldOff,max(hasLake>.5?wZ+.004:-1e5,gZ+lift));

 vec2 rot=vec2(cos(anchor.w),sin(anchor.w));
 vec2 invLocal=vec2(dot(worldOff,rot),dot(worldOff,vec2(-rot.y,rot.x)))/max(.01,r);
 vWorld=p;
 vLocal=invLocal;
 vCast=vec4(along,across,castReach,r);
 vMeta=vec4(hAbove,fract(scales.z),opacity,flags);
 vWater=vec4(wZ,gZ,anchor.z,h);
 gl_Position=projectWorld(p);
}`;

export const bankFootFragment=`
uniform highp sampler3D wearTex;
uniform vec3 sun,solar;
uniform float twilight;
varying vec3 vWorld;
varying vec2 vLocal;
varying vec4 vCast,vMeta,vWater;
void main(){
 float r=vCast.w,castReach=vCast.z;
 float hAbove=vMeta.x,seed=vMeta.y,opacity=vMeta.z,flags=vMeta.w;
 float wZ=vWater.x,gZ=vWater.y,baseZ=vWater.z,stoneH=max(.02,vWater.w);
 float site=mod(flags,4.);
 float hasLake=step(site,2.5);
 float isWoodLake=step(.5,site)*step(site,1.5);
 float isOutcrop=step(3.5,flags);

 vec3 view=eyePoint()-vWorld;
 float d=length(view);
 view/=max(.01,d);
 float reach=min(54.,14.+38.*r);
 float distFade=opacity*(1.-smoothstep(reach*.58,reach,d));
 if(distFade<=.003)discard;

 // Match fringe(4) ground/waterline elliptical section and per-stone phase warp.
 float waterFrac=hasLake>.5?clamp((wZ-baseZ)/stoneH,0.,.92):0.;
 float edge=min(1.,(.937+.146/max(r,.041))/.96);
 float phase=seed*6.283;
 vec2 q=vLocal;
 q/=1.+.104*vec2(sin(phase+q.y*2.1),cos(phase+q.x*2.4));
 vec2 footCenter=vec2(.018+.075*waterFrac,-.012);
 vec2 footAxes=vec2(.95,.80)*edge*mix(1.,.78,waterFrac);

 float grit=texture(wearTex,vec3(vWorld.xy*1.65,seed+.23)).r;
 #ifndef POCKET
  float fine=texture(wearTex,vec3(vWorld.xy*4.8,seed+.61)).r;
  grit=mix(grit,fine,.36*(1.-smoothstep(4.,16.,d)));
 #endif
 float noiseR=(grit-.5)*.085;

 vec2 dq=(q-footCenter)/max(vec2(.1),footAxes);
 float sd=length(dq)-1.+noiseR;
 // Trim interior far inside the stone; depthTest handles the visible stone rim.
 if(sd>1.45&&vCast.x< -1.2*r)discard;

 // 1. Tight contact AO pocket hugging the stone perimeter.
 float coreW=mix(.23,.16,smoothstep(.18,1.0,r));
 float aoCore=exp(-max(0.,sd)/coreW)*(1.-smoothstep(coreW*2.4,coreW*3.3,sd));
 // 2. Broad seating penumbra legible at mid and far shore distances (15-40m).
 float aoWide=exp(-max(0.,sd)/.48)*(1.-smoothstep(.72,1.15,sd));

 // 3. Damp capillary sand/silt ring on wet beach margins just above water.
 float dryAboveW=gZ-wZ;
 float shoreDamp=hasLake*(1.-smoothstep(-.01,.015,-dryAboveW))*(1.-smoothstep(.02,.36,dryAboveW))
                 *(1.-smoothstep(.04,.38,sd+.05*(grit-.5)));

 // 4. Directional sun cast shadow lobe oriented along -sun.xy.
 float sunPower=clamp(dot(solar,vec3(.3333))*1.42,0.,1.)*smoothstep(.04,.18,sun.z)*(1.-.84*twilight);
 float castSh=0.;
 if(sunPower>.005&&castReach>.015){
  float cMid=castReach*.52;
  float cRx=max(.28*r,.84*r+castReach*.48);
  float cRy=max(.24*r,.78*r+castReach*.12);
  vec2 cs=vec2((vCast.x-cMid)/cRx,vCast.y/cRy);
  float cDist=length(cs)+noiseR*.55;
  float penumbra=mix(.26,.46,clamp(vCast.x/max(.1,castReach+r),0.,1.));
  castSh=(1.-smoothstep(1.-penumbra,1.08,cDist))*smoothstep(-.55*r,.18*r,vCast.x);
  castSh*=sunPower*groveShadow(vWorld);
 }

 // Outcrops from groves.bin already stamp broad shadows into groveShadeMap;
 // keep their crisp close-up contact crease without double-darkening casts.
 float castWeight=mix(1.,.26,isOutcrop);
 float wideWeight=mix(1.,.44,isOutcrop);
 float coreWeight=mix(1.,.86,isOutcrop);

 float inWater=hasLake*smoothstep(-.012,.022,wZ-gZ);
 float wDepth=hasLake*max(0.,wZ-gZ);
 float waterFres=.05+.68*pow(1.-clamp(view.z,.02,1.),4.0);
 float subMask=exp(-wDepth*2.2);

 // On water, underwater bed cast shadow is attenuated by surface Fresnel;
 // immediate waterline contact occlusion remains clear at grazing angles.
 float waterCastAtten=mix(1.,(1.-.66*waterFres)*subMask,inWater);
 float waterAoAtten=mix(1.,(1.-.26*waterFres)*(.55+.45*subMask),inWater);

 float nightScale=mix(1.,.64,twilight);
 float gritBreak=.86+.26*grit;
 float coreTerm=.50*aoCore*coreWeight*waterAoAtten*nightScale*gritBreak;
 float wideTerm=.22*aoWide*wideWeight*waterAoAtten*nightScale;
 float dampTerm=.20*shoreDamp*(1.-.45*twilight)*(.80+.35*grit);
 float castTerm=.38*castSh*castWeight*waterCastAtten;

 float totalShade=min(.70,(coreTerm+wideTerm+dampTerm+castTerm)*distFade);
 if(totalShade<=.002)discard;

 vec3 dryTint=mix(vec3(.44,.50,.58),vec3(.30,.31,.29),clamp(coreTerm/max(.01,coreTerm+castTerm),0.,1.));
 vec3 dampTint=mix(vec3(.56,.54,.48),vec3(.44,.46,.38),isWoodLake);
 vec3 waterTint=mix(vec3(.42,.55,.58),vec3(.38,.49,.43),isWoodLake);
 vec3 landTint=mix(dryTint,dampTint,clamp(dampTerm*2.2,0.,1.));
 vec3 tint=mix(landTint,waterTint,inWater);

 vec3 mul=mix(vec3(1.),tint,totalShade);
 gl_FragColor=vec4(mul,1.);
}`;
