// Folded leaf and petal charts. Width is signed so that the stem and
// the branches can be shaded at their correct projected pixel widths.
export const gardenLight=`
vec3 gardenSurface(float k,vec3 rgb,vec3 n,vec3 p,vec2 st,vec2 gx,vec2 gy,
                   vec3 eye,float range,float occlusion,float direct){
 vec3 base=rgb;
 float nl=dot(n,sun),top=sat(.5+.5*n.z);
 float edge=1.-sat(dot(n,eye));
 float closeRange=1.-smoothstep(3.,9.,range);
 float resolution=closeRange*(1.-smoothstep(.036,.147,max(length(gx),length(gy))));
 float fibre=grain(p*vec3(11.4,13.2,9.1))-.49;
 float mottling=grain(p*2.17)-.49;
 float u=sat(st.x),v=abs(st.y);
 float rim=0.;
 float silk=.028;
 if(k==69.){
  // The petiole uses the same light response without the lamina pattern.
  if(st.x>-.3){
   float vein=1.-smoothstep(.012,.028+.015*(1.-u),v);
   float rib=5.3*(u-.37*v-.116*v*v)+.15*st.y;
   float ribs=1.-smoothstep(.013,.051,abs(fract(rib+.5)-.5));
   float small=(1.-smoothstep(.54,.96,v))*smoothstep(.09,.22,u);
   float fade=smoothstep(.05,.19,u)*(1.-smoothstep(.75,.99,u));
   float fold=resolution*(.69*vein+.33*ribs*small+.064*sin(119.*st.y+61.*u))*fade;
   float edgeZone=smoothstep(.58,.96,v)*closeRange;
   float ring=1.-smoothstep(.035,.142,abs(.57-u-.054*sin(v*5.)));
   base*=1.+.31*mottling+resolution*(.52*fibre-.09*ring);
   base=mix(base,base*vec3(1.12,.79,.75),closeRange*ring*v);
   base+=vec3(.084,.082,.017)*fold;
   rim=edgeZone*.31;
   silk=.045;
  }
 }else{
  float line=cos(32.*st.y/(.56+u)+1.9*mottling+fibre);
  float fluting=resolution*(.054*line+.176*fibre);
  base*=1.+fluting+.11*mottling;
  if(st.x>-.3){
   float throat=(1.-smoothstep(.28,.61,u+.078*line))*closeRange;
   base=mix(base,base*vec3(1.,.60,.42),throat);
   rim=.41*smoothstep(.73,.99,u);
   silk=.041;
  }
 }
 vec3 fill=mix(vec3(.188,.149,.104),vec3(.424,.479,.547),top);
 float wrap=sat((nl+.25)/1.25);
 float through=sat(-nl)*(k==69.?.44:.61)+rim*.3;
 vec3 diffuse=base*(fill*occlusion+solar*(.027+direct*(wrap+through)));
 vec3 h=normalize(eye+sun+vec3(1e-5));
 float sparkle=pow(sat(dot(n,h)),29.)*direct*sat(4.*nl);
 diffuse+=silk*solar*sparkle+base*(.16*occlusion+rim*.28)*edge*edge;
 return diffuse;
}
`;
