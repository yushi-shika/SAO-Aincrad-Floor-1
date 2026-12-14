// Reflections are sampled from the same mirrored camera as the plaza.
// Break the film into interlocking wet stones and shallow, uneven pools.
// A raised or sloping patch sees the sky instead of a disconnected facade.
export const stoneRain=`
uniform float waterline;
float rainFlux(vec2 q, float f) {
 return texture(wearTex,vec3(q*f,.3391)).r;
}
vec3 rainStone(vec3 base,vec3 p,vec3 eye,float d,float amount){
 if(mirrorHeight>=0.||amount<.001||d>105.)return base;
 vec2 q=p.xy;
 float stain=rainFlux(q,.047),shallow=rainFlux(q,.31),frost=rainFlux(q,1.64);
 float drop=.58*stain+.27*shallow+.15*frost;
 float mask=smoothstep(.411,.551,drop);
 float water=smoothstep(.521,.566,drop);
 vec2 slant=vec2(rainFlux(q.yx,.238),rainFlux(q+7.9,.427))-.5;
 slant=slant*mix(.184,.019,water)+(frost-.5)*vec2(.04,.08)*(1.-water);
 vec3 n=normalize(vec3(slant,1.));
 vec3 r=reflect(-eye,n);
 // Unmirrored puddles also follow the sky, including the handover to moonlight.
 vec3 horizon=normalize(vec3(r.xy,max(.011,r.z)));
 vec3 skyColour=clamp(skyRadiance(horizon,3.33),vec3(.033),vec3(1.53));
 vec3 image=skyColour*.657;
 float gloss=pow(max(0.,1.-dot(n,eye)),4.);
 float sparkle=pow(max(0.,dot(r,sun)),mix(103.,421.,water));
 float maskScreen=0.;
 if(useReflection>.5&&(waterline>2.99||p.y>2935.)){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 edge=abs(uv-.5);
  float valid=1.-smoothstep(.406,.491,max(edge.x,edge.y));
  valid*=1.-smoothstep(.084,.66,abs(p.z-waterline));
  vec2 offset=vec2(slant.y*.286,slant.x*.535);
  offset.y+=clamp((p.z-waterline)/max(d,.31),-.05,.05);
  vec3 scene=textureLod(mirrorTex,clamp(uv+offset,.002,.998),mix(2.14,.63,water)+.42*frost).rgb;
  maskScreen=valid;
  image=mix(image,scene,valid);
 }
 float fade=amount*(1.-smoothstep(51.,105.,d));
 float glaze=(.042+.461*gloss)*(.137+.35*mask+.59*water)*mix(.51,1.,maskScreen);
 vec3 keyLight=mix(vec3(.91,.72,.455),vec3(.187,.261,.411),skyTime.w);
 float disc=smoothstep(-.01,.096,abs(dayArc.z));
 vec3 wet=base*(1.-.282*mask)+keyLight*sparkle*disc*(.04+.64*water);
 return mix(base,mix(wet,min(image,vec3(2.41)),glaze),fade);
}
`;

