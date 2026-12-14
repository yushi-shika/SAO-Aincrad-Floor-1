// One view of the complete neighbourhood gives the general direction of the
// light. Blend down to the local tile in eye space so that stepping across
// a shadow texel group cannot bring a band of different shadows into view.
export const roofLight=`
uniform highp sampler2DShadow facadeSun;
uniform mat4 facadeMatrix,facadeWide;
uniform vec2 facadeStep,facadeAnchor;
uniform vec4 facadeLayout;
float roofTap(vec3 q,vec2 scale,vec2 origin,bool sharper){
 vec3 tile=vec3(q.xy*scale+origin,q.z);
 float value=texture(facadeSun,tile);
 if(sharper){
  vec2 px=1./vec2(textureSize(facadeSun,0));
  vec3 a=vec3(vec2(.55,.83)*px,.0),b=vec3(vec2(-.83,.55)*px,.0);
  value=.296*value+.176*(texture(facadeSun,tile+a)+texture(facadeSun,tile-a)
                         +texture(facadeSun,tile+b)+texture(facadeSun,tile-b));
 }
 return value;
}
float localSun(vec3 p,vec3 normal0,float baked){
 if(facadeStep.y<.0001)return baked;
 float tilt=1.-abs(dot(normal0,sun));
 vec3 push=normal0*(.44+1.05*tilt)+sun*(.234+.344*tilt);
 vec3 q=(facadeMatrix*vec4(p+facadeStep.x*push,1.)).xyz*.5+.5;
 vec2 margins=abs(q.xy-facadeAnchor);
 float blend=1.-smoothstep(.21,.389,max(margins.x,margins.y));
 if(q.z<.012||q.z>.988)blend=0.;
 float value=baked;
 if(blend<.9999){
  vec3 a=(facadeWide*vec4(p+facadeLayout.z*push,1.)).xyz*.5+.5;
  float m=max(abs(a.x-.5),abs(a.y-.5));
  if(m<.493&&a.z>.012&&a.z<.988){
   float middle=roofTap(a,vec2(facadeLayout.y,1.-facadeLayout.x),vec2(0.,facadeLayout.x),false);
   value=mix(value,middle,1.-smoothstep(.346,.493,m));
  }
 }
 if(blend>.0001)value=mix(value,roofTap(q,vec2(1.,facadeLayout.x),vec2(.0),facadeLayout.w>.5),blend);
 return mix(baked,value,facadeStep.y);
}
// Remove the directional part of the afternoon survey under a moving
// shadow. The indirect shelter below an eave stays put throughout the day.
float laneLight(vec3 p,float twilightAmount){
 float prior=villageLight(p.xy);
 float sky=1.-twilightAmount;
 if(facadeStep.y<.0001)return mix(.78+.22*prior,prior,sky);
 float direct=localSun(p,vec3(.0,.0,1.),clamp((prior-.51)/.49,.0,1.));
 float upper=.49*sky+.108*twilightAmount;
 return (1.-upper*(1.-direct))*min(1.,prior/.51);
}
`;

