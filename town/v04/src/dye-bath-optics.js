// Optical helpers for standing dye and wash liquors (material 45).
// Uses only wearTex and the lighting uniforms already bound in yardFragment;
// no extra samplers or uniforms. Kept strictly passive (no emissive glow).
export const dyeBathOptics=`
float vatNoise(vec3 q,float span){
 return textureLod(wearTex,q,log2(max(1.,64.*span))).r-.491;
}
vec2 vatTurn(vec2 v,float f){
 float c=cos(f),s=sin(f);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);
}
// Slow bulk rotation plus viscous wall-drag shear (zero at the staves,
// gentle parabolic lag toward the middle — never a tight spiral icon).
vec2 vatShear(vec2 L,float a,float agit,float turn,out float ang){
 float rn=clamp(length(L)/max(a,.12),0.,1.);
 float lag=(.22+.38*agit)*(1.-rn*rn);
 ang=turn+lag;
 return vatTurn(L,-ang);
}
// Beer-Lambert / Kubelka-Munk colloidal reflectance: keeps absorbed bands
// dark (avoiding milky washout) while lifting the scattered chromophore
// band out of sRGB^2 crush. Neutral soap and rinse water stay unchanged.
vec3 vatAlbedo(vec3 paint,float dyeRich){
 float y=max(dot(paint,vec3(.26,.67,.07)),1e-4);
 vec3 chroma=paint/y;
 float gain=mix(1.,pow(max(y,.015),-.22),.62*dyeRich);
 vec3 rich=clamp(pow(max(chroma,vec3(.02)),vec3(1.22))*y*gain,vec3(0.),vec3(.36));
 return mix(paint,rich,dyeRich);
}
// Subsurface dye clouds and shallow near-stave optical thinning.
vec3 vatBodyColor(vec3 paint,vec3 km,vec2 qCloud,vec2 home,float wall,float a,
                  float t,float span,float fade,float dyeRich,float occ,
                  float lit,vec3 amb){
 float cloud=.5,plume=.32;
 if(fade>.001&&dyeRich>.02){
  float px1=max(span*.85,.022);
  float px2=max(span*1.9,.014);
  vec2 drift=qCloud+vec2(.045,-.032)*sin(.027*t+home.y);
  float c0=vatNoise(vec3(drift*.95+home*.29,.19+.0018*t),px1);
  vec2 warp=vec2(c0,-vatNoise(vec3(drift*1.35+home*.41+vec2(.31,-.17),.63-.0015*t),px2));
  float c1=vatNoise(vec3((drift+warp*.11)*1.75+home*.53,.41+.0022*t),px2);
  float cVal=clamp(.5+1.85*c0+1.15*c1,0.,1.);
  cloud=mix(.5,cVal,fade);
  plume=mix(.32,smoothstep(.36,.84,cVal),fade);
 }
 // Deep centre absorbs more; translucent margin scatters back off the
 // stained stave, while the immediate meniscus crevice darkens.
 float rn=clamp(1.-wall/max(a,.12),0.,1.);
 float shallow=exp(-wall/.13)*smoothstep(.003,.024,wall);
 float seamDark=1.-.36*exp(-wall/.016);
 vec3 deepTint=km*mix(vec3(1.),vec3(.62,.62,.62),dyeRich);
 vec3 cloudTint=clamp(km*mix(1.,1.38,dyeRich),vec3(0.),vec3(.44));
 vec3 col=mix(mix(deepTint,km,.54+.28*shallow),cloudTint,(.24+.48*plume)*dyeRich);
 col*=(.92+.12*shallow-.10*(1.-rn)*(1.-cloud))*seamDark;
 // Passive incident irradiance: sky dome + direct sun + bounded colloidal
 // scatter inside sunlit dye clouds (strictly scaled by incident light).
 vec3 skyTerm=amb*(1.48*occ);
 vec3 sunTerm=solar*(.94*max(sun.z,0.)*lit+.030);
 vec3 sss=cloudTint*solar*(max(sun.z,.05)*lit*dyeRich*(.14+.32*plume+.12*shallow));
 return col*(skyTerm+sunTerm)+sss;
}
`;
