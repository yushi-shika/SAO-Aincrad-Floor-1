// Carry the lantern light across a counter, a moving hand and its load.
// The village atlas already includes the village lanterns. Split off the
// directional part here instead of paying their energy twice.
export const residentLight=`
#if defined(PERSON) || defined(KINETIC)
uniform highp vec4 facadeLamps[4];
vec3 livingLight(vec3 p,vec3 n,vec3 v,vec3 base,float d,float rough,float kind,float crease){
 float chart=coatLight/(1.+.54*coatLight);
 float pool=0.,facing=0.,gloss=0.;
 float local=1.-smoothstep(13.,21.,d);
 if(local>.0){
  for(int i=0;i<4;i++){
   vec4 l=facadeLamps[i];
   if(l.w<=.0)break;
   vec3 ray=l.xyz-p;
   float r2=dot(ray,ray);
   if(r2>=30.25)continue;
   ray*=inversesqrt(max(.00001,r2));
   float power=local*l.w*(1.-smoothstep(8.,30.25,r2))/(.63+r2);
   float ndl=dot(n,ray);
   float diffuse=clamp(.326+.674*ndl,0.,1.);
   vec3 h=normalize(v+ray+vec3(1.e-6));
   float nh=max(0.,dot(n,h));
   pool+=power;facing+=power*diffuse;
   gloss+=power*diffuse*pow(nh,10.+46.*max(0.,1.-rough));
  }
 }
 float lifted=pool/(1.+.82*pool);
 float side=facing/(1.+.79*pool);
 float fill=max(.73*chart,.81*lifted)+.18*min(chart,lifted);
 vec3 reflected=vec3(1.,.419,.135)*fill*(.056+base*1.43)*(.86+.24*n.z);
 float soft=kind==7.?.074:kind==8.?.044:.012;
 vec3 direct=vec3(1.,.443,.17)*(side*(soft+base*3.29)+gloss*mix(.15,.042,rough));
 return (reflected+direct)*(1.-.45*crease)*twilight;
}
#endif
`;

