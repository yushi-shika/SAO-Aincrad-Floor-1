// Compact phones keep the HDR scene and depth. Use these same samples to
// reflect the portion of a wall or arch that's visible above a wet pixel.
// No offscreen mirror pass, extra framebuffer or previous camera pose.
export const puddles=`
uniform vec3 upEye;
float reflectedDepth(vec2 uv,float z){
 vec2 p=clamp(uv,px*.5,extent-px*.5);
 return 1.-z/metres(textureLod(depthPic,p,0.).r);
}
vec3 dampGlass(vec4 raw,float depth,vec2 uv){
 bool pool=raw.a< -1.75;
 float wet=pool?1.:clamp(-raw.a-.5,0.,1.);
 vec3 incident=vec3((uv*2./extent-1.+lensOffset)*scale,-1.);
 vec3 up=upEye;
 if(pool){
  // The negative range [-4,-2] uses the ten fraction bits of an HDR
  // texel to carry the two signed slopes of the animated water surface.
  float code=floor((-raw.a-2.)*512.+.5);
  vec2 slope=(vec2(mod(code,32.),floor(code/32.))-15.5)/15.5;
  slope=.091*slope/(1.135-abs(slope));
  up=normalize(up+vec3(slope.x,slope.y*up.z,-slope.y*up.y));
 }
 float c=clamp(-dot(normalize(incident),up),0.,1.);
 vec3 reflected=reflect(incident,up);
 if(reflected.z>-.035)return raw.rgb;
 vec2 delta=.5*extent*(reflected.xy/(-reflected.z)-incident.xy)/scale;
 // The inverse depth along a projected ray is linear. The first sample
 // is near the horizon. Each subsequent sample refines the intersection.
 float z=metres(depth);
 float s0=reflectedDepth(uv+.49*delta,z);
 float s1=reflectedDepth(uv+delta*clamp(s0,.045,.992),z);
 vec2 at=uv+delta*clamp(s1,.0,1.);
 float s2=reflectedDepth(at,z);
 vec2 edge=min(at,extent-at)/extent;
 float trust=smoothstep(.0,.046,min(edge.x,edge.y))*
   smoothstep(.015,.096,s1)*(1.-smoothstep(.074,.314,abs(s2-s1)));
 trust*=1.-smoothstep(.968,.996,s2);
 float spread=pool?.0027:mix(.023,.0047,wet);
 float lod=clamp(log2(1.+spread*extent.y/px.y*max(0.,s1)),.6,5.);
 vec2 margin=px*exp2(ceil(lod));
 vec3 hit=textureLod(pic,clamp(at,margin,extent-margin),lod).rgb;
 float fresnel=.024+.976*pow(1.-c,5.);
 float amount=pool?min(.92,.244+.795*fresnel):wet*min(.856,.063+.993*fresnel);
 return mix(raw.rgb,min(hit,vec3(3.1)),amount*trust);
}
`;
