// The little square lamps have round sleeves, the north avenue has
// eight tapered panes. Position is in the frame before street placement.
// This controls only the two pole luminaires. Dials, windows and the
// smaller door lanterns retain their separate lighting.
export const streetGlass=`
vec3 glassBell(vec3 base,vec3 light,vec3 sky,vec3 reflected,vec3 n,vec3 v,vec3 local,float d,int material,float random){
 bool avenue=material==133;
 float h=avenue?(local.z-4.139)/.713:(local.z-3.97)/.68;
 float z=clamp(h,0.,1.);
 vec2 uv=local.xy/max(.1,length(local.xy));
 float incidence=clamp(abs(dot(n,v)),0.,1.);
 float fresnel=.052+.42*pow(1.-incidence,4.);
 // Cloudy opal has a restrained diffuse reflection and a narrow polish.
 float grain=0.;
 if(d<32.){
  vec3 q=vec3(local.x,local.y,local.z-4.)+random*.61;
  grain=(textureLod(wearTex,q*.34,1.).r-.49)*.32
       +(textureLod(wearTex,q*1.75,0.).r-.49)*.19;
  grain*=1.-smoothstep(7.,32.,d);
 }
 float rim=1.-smoothstep(.01,.107,min(z,1.-z));
 float arch=dot(uv,vec2(.72,.694));
 float face=clamp(.88+.12*arch+.13*grain,.64,1.06);
 vec3 unlit=base*.57+vec3(.48,.553,.62)*sky*(.39+.23*z+.24*grain)
          +min(vec3(2.),reflected)*fresnel*.87;
 float visible=1.-smoothstep(.066,.478,dayArc.z);
 float burn=visible*(.9+.15*random);
 float core=1.-smoothstep(.06,.565,abs(z-.393-.032*arch));
 float wick=.38+.63*core;
 vec3 amber=mix(vec3(.92,.675,.416),vec3(1.,.99,.94),core);
 vec3 lit=light*amber*burn*wick*(1.+grain)*face;
 return (unlit*(1.-.39*visible)+lit)*(1.-.33*rim);
}
`;

