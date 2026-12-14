// A centred sample followed by four opposing pairs. Once all nine
// observations are in, return to the ordinary projection permanently.
// Sub-pixel offsets do not run continuously while the visitor is resting.
const points=[[0,0],[ .185,-.32],[-.185,.32],[ .32,.185],[-.32,-.185],
              [ .070,.445],[-.070,-.445],[ .445,-.070],[-.445,.070]];
export function restSequence(){
 let x=Infinity,y,z,yaw,pitch,fov,state=0;
 function advance(p,eligible){
  const steady=eligible&&Math.abs(p.x-x)+Math.abs(p.y-y)+Math.abs(p.eye-z)<.000004
     &&Math.abs(p.yaw-yaw)+Math.abs(p.pitch-pitch)+.018*Math.abs((p.fov||0)-fov)<.000002;
  if(!steady){
   x=p.x;y=p.y;z=p.eye;yaw=p.yaw;pitch=p.pitch;fov=p.fov||0;
   state=-1;
  }else state=Math.min(10,state+1);
  return Math.max(0,state);
 }
 return {advance,point:i=>points[i-1]||points[0],reset(){x=Infinity;state=0}};
}
// Mark a pose as unsafe to reuse if an animated surface was ever
// present here during the burst. The first and last centred observations
// can both show pavement while a figure crosses in between them.
export const resting=`
uniform sampler2D anchorPic,settledPic;
uniform float restFrame;
float maxChannel(vec3 v){return max(v.r,max(v.g,v.b));}
vec4 restColor(vec4 src,float z){
 bool animated=src.a<.29;
 if(restFrame<1.5)return vec4(src.rgb,animated?0.:z);
 vec4 a=texture2D(anchorPic,coord);
 vec4 h=texture2D(history,coord);
 if(restFrame>9.5){
  vec4 best=texture2D(settledPic,coord);
  float diff=maxChannel(abs(src.rgb-a.rgb));
  float valid=float(!animated&&best.a>.005&&a.a>.29);
  float still=valid*(1.-smoothstep(.0035,.028,diff))*(1.-smoothstep(.012,.091,abs(src.a-a.a)));
  if(still>.999)return vec4(best.rgb,z);
  vec3 lo=src.rgb,hi=src.rgb,tent=vec3(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec3 tap=texture2D(current,coord+vec2(float(i),float(j))*px).rgb;
   lo=min(lo,tap);hi=max(hi,tap);
   tent+=tap*float((2-abs(i))*(2-abs(j)));
  }
  tent*=.0625;
  vec3 old=clamp(h.rgb,lo-.004,hi+.004);
  float span=maxChannel(hi-lo);
  float leaf=smoothstep(.255,.423,z)*smoothstep(.067,.284,span);
  float tone=maxChannel(abs(src.rgb-old));
  float depth=1.-smoothstep(.002,.019,abs(z-h.a));
  vec3 live=mix(src.rgb,tent,animated?.083:.278*leaf+.068);
  float reuse=max(.645*depth,.728*leaf)*(1.-smoothstep(.051,.291,tone)*.548);
  live=mix(live,old,animated?.102*depth:reuse);
  return vec4(mix(live,best.rgb,still),z);
 }
 // The sign of the reactive coverage survived the MSAA resolve. Propagate
 // a zero confidence through all nine samples, and into the settled buffer.
 if(animated||a.a<.29||h.a<.004)return vec4(src.rgb,0.);
 return vec4(mix(h.rgb,src.rgb,1./restFrame),z);
}
`;
