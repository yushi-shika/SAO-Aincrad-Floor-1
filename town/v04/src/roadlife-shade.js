// Receive the plaza's animated shadow pass on the field, stone paths and dock.
// The lower half of Footfall follows the camera. Its upper half only covers
// the original plaza, so never repeat that distant texture in the country.
export const roadlifeShade=`
uniform mat4 peopleLight;
uniform highp sampler2DShadow peopleDepth;
uniform sampler2D shadeTex;
uniform vec4 shadeGrid;
float roadlifeLight(vec3 p,float d){
 if(d>77.)return 1.;
 vec2 rel=(p.xy-shadeGrid.xy)*shadeGrid.z;
 float edge=max(abs(rel.x),abs(rel.y));
 float light=1.;
 if(edge<.48){
  float density=texture(shadeTex,rel*vec2(1.,.5)+vec2(.5,.25)).r;
  light=exp2(-2.72*density*(1.-smoothstep(.36,.48,edge)));
 }
 vec3 q=(peopleLight*vec4(p,1.)).xyz*.5+.5;
 float border=max(abs(q.x-.5),abs(q.y-.5));
 if(border<.494&&q.z>0.&&q.z<1.){
  // Bias along the light ray, preserving the contact point on sloping ground.
  q.z-=.000032;
  float lit=texture(peopleDepth,q);
  vec2 size=vec2(textureSize(peopleDepth,0));
  if(size.x>900.){
   vec2 a=vec2(.88,.37)/size,b=vec2(-.37,.88)/size;
   lit=lit*.32+.17*(texture(peopleDepth,q+vec3(a,0.))+texture(peopleDepth,q-vec3(a,0.))
                   +texture(peopleDepth,q+vec3(b,0.))+texture(peopleDepth,q-vec3(b,0.)));
  }
  // Only the cast shadow follows the key light. At the solar/lunar
  // crossover both energies reach zero. Keep the sole contact intact.
  float key=.45*smoothstep(.0,1.16,solar.g)+.084*smoothstep(.0,.067,solar.g)*(1.-smoothstep(.08,.66,solar.g));
  light*=1.-key*(1.-lit)*(1.-smoothstep(.424,.494,border))*(1.-smoothstep(56.,77.,d));
 }
 return light;
}
`;
