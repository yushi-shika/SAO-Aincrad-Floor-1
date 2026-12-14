// Streamlined WebGL2 shader for the two village well buckets and laid hemp
// ropes. Reuses the existing village shadow, lantern, sky and building-surface
// stacks (10 texture samplers total; zero new textures or global uniforms).
// Adds:
//  - capillary waterline wetness, meniscus coat sheen & mossy foot on oak staves
//  - sawn end-grain (木口) growth rings, medullary rays & damp rim arris
//  - hand-forged wrought iron hoops, ears & palm-polished curved bail grip
//  - anti-aliased 3-strand laid hemp rope ply grooves & fibrous relief
//  - glistening dark residual well water inside the recessed bucket floor
import {common} from './deform.js';
import {villageShadow} from './villages-material.js';
import {roofLight} from './street-sun.js';
import {chartVertex,buildingSurface} from './building-surface.js';

export const wellBucketVertex=`
attribute vec4 original;
#ifdef VILLAGE_STEPS
attribute float villageTier;
flat varying float retainedTier;
#endif
attribute vec2 visibility;
attribute vec2 compass;
varying vec3 baseTint;
flat varying float partKind;
varying vec3 eyeVector;
centroid varying vec2 light;
${chartVertex}
void main(){
 #ifdef VILLAGE_STEPS
 retainedTier=villageTier;
 #endif
 baseTint=original.rgb;
 partKind=floor(original.a*255.+.5);
 eyeVector=eyePoint()-position;
 light=visibility;
 chart=faceChart(compass);
 gl_Position=projectWorld(position);
}
`;

export const wellBucketFragment=common+villageShadow+roofLight+`
uniform highp sampler3D wearTex;
#ifdef VILLAGE_STEPS
flat varying float retainedTier;
uniform float villageRange;
#endif
uniform vec4 wbOrigin; // xyz = bucket axis at w.z datum, w = waterZ (w.z - WELL_DROP)
varying vec3 baseTint;
flat varying float partKind;
varying vec3 eyeVector;
centroid varying vec2 light;
${buildingSurface}

void main(){
 #ifdef VILLAGE_STEPS
 if(retainedTier<villageRange){
  float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(threshold<villageRange-retainedTier)discard;
 }
 #endif
 vec3 p=cameraPosition-eyeVector;
 if(mirrorHeight>=0.){
  p.z+=2.*(mirrorHeight-cameraPosition.z);
  if(p.z<mirrorHeight-.025)discard;
 }
 vec3 dx=-dFdx(eyeVector),dy=-dFdy(eyeVector);
 vec3 n=normalize(cross(dx,dy));
 if(mirrorHeight>=0.)n=-n;
 vec3 N=n;
 n=profileNormal(n);
 vec3 E=normalize(eyeVector);
 float dist=length(eyeVector);
 float mist=1.-exp(-max(0.,dist-137.)*.000291*pathInAir(dist,eyeVector.z,p.z+eyeVector.z));
 float ao=sat(light.x),shade=sat(light.y);
 float gate=1.-smoothstep(92.,279.,dist);
 float kind=partKind;
 vec3 colour=baseTint*baseTint;
 vec2 st=chart.xy;

 // Bucket-local height above waterline (h = 0 at water surface) and radial distance.
 float waterZ=wbOrigin.w;
 float h=p.z-waterZ;
 vec2 relXY=p.xy-wbOrigin.xy;
 float radial=length(relXY);
 bool insideFace=dot(vec3(relXY,0.),N)<-.01&&radial<.282&&h<.40;

 Finish f=Finish(colour,n,.72,0.,0.);
 float px=max(length(dx),length(dy));
 float fine=(1.-smoothstep(.004,.024,px))*(1.-smoothstep(10.,34.,dist));
 if(mirrorHeight>=0.)fine=0.;

 if(gate>.0){
  vec3 local=vec3(originalTown(p.xy),p.z);
  float base=grain(local*.083);
  float finer=grain(local*.67);
  float pore=grain(local*3.9);
  float wash=grain(local*vec3(.31,.31,.11));

  if(kind==62.){
   // 3-strand laid hemp rope and tarred marline seizing.
   // st.x = arc distance along rope (m), st.y = circumferential fraction (0..1).
   float along=st.x,ang=st.y;
   float turns=along*14.706-ang*3.; // 68 mm pitch, 3-strand right-hand lay
   float fwT=fwidth(turns);
   float keep=1.-smoothstep(.16,.58,fwT);
   float strand=cos(turns*TAU);
   // Secondary yarn twist along each individual strand (opposite hand).
   float yarn=cos((along*58.+ang*12.)*TAU)*(1.-smoothstep(.18,.55,fwidth(along*58.+ang*12.)));
   float fiber=grain(vec3(along*14.,ang*24.,pore*.3))-.5;
   // Valley darkening between strands + fibrous hemp sheen on crests.
   float valley=smoothstep(-.85,.25,strand);
   float shadeRope=mix(1.,.58+.52*valley+.11*yarn+.24*fiber,keep*gate);
   // Damp darkened hemp near eye-splice and lower grip (h < 0.90 m).
   float dampRope=1.-smoothstep(.65,.94,h+.04*(base-.5));
   f.base=colour*shadeRope*mix(1.,.74,dampRope*gate);
   f.rough=clamp(.90-.12*dampRope+.08*fiber,.64,.96);
   f.metal=0.;
   f.coat=.04+.14*dampRope;
   // Perturb normal obliquely across the 3 helical strands using exact UV derivatives.
   vec2 tx=dFdx(st),ty=dFdy(st);
   float slope=(-sin(turns*TAU)*.46-sin((along*58.+ang*12.)*TAU)*.12*fine)*keep*gate;
   f.normal=faceRelief(n,dx,dy,tx,ty,vec2(slope*.78,-slope*.62+.16*fiber*fine));
  }else if(kind==45.){
   // Dark glistening residual well water inside the recessed bucket floor.
   float ripple=grain(vec3(relXY*28.,sceneTime*.25))-.5;
   f.base=vec3(.011,.021,.016)*(.8+.4*finer);
   f.normal=normalize(vec3(.015*ripple,.015*(pore-.5),1.));
   f.rough=.065;
   f.metal=0.;
   f.coat=.94;
  }else{
   // Coopered oak staves (1), sawn end-grain (29), and forged wrought iron (18).
   float finish=kind;
   f.base=colour;
   dressFace(f,finish,p,st,dx,dy,dist,gate,max(0.,h),ao,wash,finer,-1);

   if(kind==29.){
    // Sawn oak end-grain (木口): concentric annual rings + radial medullary rays.
    vec2 ec=st*vec2(.92,1.08);
    float ringCoord=length(ec)*145.+1.15*(finer-.5)+.35*(pore-.5);
    float ringKeep=(1.-smoothstep(.16,.55,fwidth(ringCoord)))*fine;
    float rings=cos(ringCoord*TAU);
    float rayAngle=atan(ec.y,ec.x)*14.;
    float rays=smoothstep(.45,.92,abs(cos(rayAngle)))*(1.-smoothstep(.2,.6,fwidth(rayAngle)))*fine;
    f.base*=mix(1.,.86+.26*rings+.14*rays+.18*(pore-.5),ringKeep*gate);
    // Damp splash darkening around rim end-grain & heavily soaked chine foot.
    float footEnd=1.-smoothstep(-.005,.04,h);
    float rimDamp=.28+.24*smoothstep(.35,.75,grain(vec3(relXY*11.,.43)));
    float endWet=max(footEnd,rimDamp*(1.-smoothstep(.36,.42,h)));
    f.base*=mix(1.,.46,endWet*gate);
    f.rough=clamp(mix(f.rough,.24,endWet),.20,.88);
    f.coat=max(f.coat,.62*endWet);
   }else if(kind==1.){
    // Capillary waterline wicking & splash wetness on coopered oak staves.
    // Height varies stave by stave and climbs higher along vertical wood grain.
    float grainWick=grain(vec3(relXY*16.,p.z*2.4))-.5;
    float coarseWick=grain(vec3(relXY*5.5,.31))-.5;
    float wickHeight=.125+.048*coarseWick+.032*grainWick;
    float submerged=1.-smoothstep(-.003,.009,h);
    float capillary=1.-smoothstep(.004,wickHeight,h);
    float splash=(1.-smoothstep(.10,.36,h))*smoothstep(.42,.78,grain(vec3(relXY*7.8,p.z*5.8)))*.48;
    float wet=clamp(max(max(submerged,capillary),splash),0.,1.);
    if(insideFace)wet=max(wet,.78-.18*smoothstep(.05,.38,h));
    // Rich dark wet oak + subtle green damp moss right at the water meniscus.
    float moss=(1.-smoothstep(-.005,.034,h+.012*grainWick))*smoothstep(.34,.72,finer);
    f.base*=mix(1.,.38,wet*gate);
    f.base=mix(f.base,vec3(.028,.048,.019),.42*moss*gate);
    // Meniscus slick sheen catches daylight & the four canopy lanterns.
    f.rough=clamp(mix(f.rough,.17,wet*.86),.16,.92);
    f.coat=max(f.coat,.82*wet);
   }else if(kind==18.){
    // Hand-forged wrought iron: hammer scale, lower-hoop water wetness, and
    // palm-worn brighter iron on the curved bail shoulders.
    float hammer=grain(vec3(p.xy*34.,p.z*34.))-.5;
    float wetIron=1.-smoothstep(.015,.115,h+.015*(finer-.5));
    // Higher vertex brightness marks the palm-polished bail hand-grip shoulders.
    float worn=smoothstep(.055,.115,dot(colour,vec3(.33,.54,.13)));
    f.base*=mix(1.,.64,wetIron*gate)*(1.+.16*hammer*fine);
    f.metal=clamp(mix(f.metal,.86,worn)*(1.-.18*wetIron),.38,.90);
    f.rough=clamp(mix(f.rough,.25,worn)-.16*wetIron+.08*hammer*fine,.19,.72);
    f.coat=max(f.coat,.60*wetIron+.15*worn);
   }
  }
 }

 shade=localSun(p,N,shade);
 vec3 outColour=finishLight(f,N,E,ao,shade,gate,dist);
 outColour+=lamplight(f,p,N,E,dist);
 if(twilight>.001&&dist<164.){
  vec3 night=localIrradiance(p+.094*N);
  float gold=twilight*night.x/(1.+1.018*night.x);
  outColour+=gold*(.051+min(f.base,vec3(.664))*1.164)*vec3(1.,.354,.083)*(1.-smoothstep(114.,164.,dist));
 }
 gl_FragColor=vec4(mix(max(vec3(0.),outColour),vec3(.853,.898,.985),mist),1.);
}
`;
