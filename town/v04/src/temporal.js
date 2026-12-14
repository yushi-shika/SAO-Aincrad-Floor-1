// Reproject the image in scene depth. Depth boundaries on stationary
// geometry (notably leaves against the sky) use neighbourhood evidence
// for their subpixel coverage. Moving figures and disocclusions reject
// unmatched history. Stationary exports integrate true pupil samples.
import {resting} from './settling.js';
export const temporal=`
uniform sampler2D current,history,depthPic;
uniform mat4 toPrevious;
uniform vec2 px,extent;
uniform float stationary,continuity,optic,retention,crisp,fringe;
varying vec2 coord;
${resting}
const float nearRatio=.126/22672.,logScale=.051;
float logZ(float d){return log2(.126/(1.-clamp(d,0.,1.)*(1.-nearRatio)))*logScale+.19;}
vec3 toYCC(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}
vec3 fromYCC(vec3 c){float u=c.x-.5*c.z;return vec3(u+.5*c.y,c.x+.5*c.z,u-.5*c.y);}
vec3 clipToBox(vec3 x,vec3 lo,vec3 hi){
 vec3 mid=(lo+hi)*.5,r=(hi-lo)*.5+.00015,d=x-mid,e=abs(d)/r;
 return mid+d/max(1.,max(e.r,max(e.g,e.b)));
}
vec3 cubic(vec2 uv){
 vec2 tc=uv/px,mid=floor(tc-.5)+.5,f=tc-mid,ff=f*f;
 vec2 a=f*(-.5+f-.5*ff),b=1.+ff*(-2.5+1.5*f);
 vec2 c=f*(.5+2.*f-1.5*ff),d=ff*(-.5+.5*f);
 vec2 g=b+c,o=px*(mid+c/g),l=px*(mid-1.),r=px*(mid+2.);
 r=min(r,extent-.5*px);
 vec3 rgb=texture2D(history,o).rgb*(g.x*g.y);
 rgb+=texture2D(history,vec2(l.x,o.y)).rgb*(a.x*g.y);
 rgb+=texture2D(history,vec2(r.x,o.y)).rgb*(d.x*g.y);
 rgb+=texture2D(history,vec2(o.x,l.y)).rgb*(a.y*g.x);
 rgb+=texture2D(history,vec2(o.x,r.y)).rgb*(d.y*g.x);
 return rgb/max(.7,g.x+g.y-g.x*g.y);
}
void main(){
 ivec2 centre=ivec2(gl_FragCoord.xy);
 ivec2 lastPixel=ivec2(extent/px+.5)-1;
 vec4 src=texelFetch(current,centre,0);
 vec3 col=src.rgb;
 float d=texelFetch(depthPic,centre,0).x;
 float z=logZ(d);
 if(restFrame>.5){
  gl_FragColor=restColor(src,z);
  return;
 }
 if(stationary>.0){
  gl_FragColor=vec4(mix(col,texture2D(history,coord).rgb,stationary),z);return;
 }
 if(continuity<.001){gl_FragColor=vec4(col,z);return;}
 // Estimate motion at a mixed-depth silhouette from the nearer
 // surface. Keep the actual depth in history to reject disocclusions,
 // and leave the motion of the open sky alone.
 float nearD=d,farD=d;
 if(d>.966&&d<.99993){
  for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
   float t=texelFetch(depthPic,clamp(centre+ivec2(i,j),ivec2(0),lastPixel),0).r;
   nearD=min(nearD,t);farD=max(farD,t);
  }
 }
 float boundary=smoothstep(.023,.43,(farD-nearD)/max(.0001,1.-nearD));
 float fit=smoothstep(.967,.983,nearD);
 #ifdef COMPACT_AA
 // A single geometry sample has the exact depth of the visible
 // surface. A nearby leaf must not drag the background with it.
 float motionDepth=d;
 #else
 float contour=fit*boundary;
 float motionDepth=mix(d,nearD,contour);
 #endif
 vec4 clip=toPrevious*vec4(coord/extent*2.-1.,motionDepth*2.-1.,1.);
 vec3 q=clip.xyz/clip.w*.5+.5;
 if(clip.w<=0.||any(greaterThan(abs(q.xy-.5),vec2(.499)))){gl_FragColor=vec4(col,z);return;}
 vec2 projected=q.xy*2.-1.;
 q.xy*=extent;
 float speed=length((q.xy-coord)/px);
 vec4 h=texture2D(history,q.xy);
 float depthDelta=logZ(q.z)-h.a;
 float depthTest=abs(depthDelta);
 // Coverage and plant material markers come from the colour pass.
 // A neighbour can identify the edge even when the centre is mixed.
 float leaves=0.,garden=0.;
 #ifdef COMPACT_AA
 vec2 gradient=vec2(0.);
 vec3 curvature=vec3(0.);
 #endif
 vec3 lo=vec3(1.),hi=vec3(-1.),mean=vec3(0.),sq=vec3(0.),tent=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec4 pixel=texelFetch(current,clamp(centre+ivec2(i,j),ivec2(0),lastPixel),0);
  vec3 tap=toYCC(pixel.rgb);
  #ifdef COMPACT_AA
  // Sobel gradient and second differences from the same nine taps.
  gradient+=tap.x*vec2(i*(2-abs(j)),j*(2-abs(i)));
  curvature+=tap.x*vec3(abs(i)*(1-abs(j)),abs(j)*(1-abs(i)),i*j);
  #endif
  // The two ramps do not overlap. Taking the maximum of their
  // unsmoothed interior distance first moves the cubic interpolation
  // outside the neighbourhood while preserving the exact soft edges.
  float porous=min((pixel.a-.636)/.127,(.984-pixel.a)/.026);
  leaves=max(leaves,porous);
  float plant=min((pixel.a-.81)/.017,(.892-pixel.a)/.014);
  garden=max(garden,plant);
  lo=min(lo,tap);hi=max(hi,tap);mean+=tap;sq+=tap*tap;
  tent+=tap*float((2-abs(i))*(2-abs(j)));
 }
 leaves=smoothstep(0.,1.,leaves);
 garden=smoothstep(0.,1.,garden);
 mean/=9.;tent*=.0625;
 vec3 sigma=sqrt(max(vec3(0.),sq/9.-mean*mean));
 float reliable=smoothstep(.18,.97,src.a);
 reliable=mix(reliable,max(reliable,smoothstep(.59,.732,src.a)),fit);
 vec3 dev=sigma*mix(1.38,1.95,reliable)+vec3(.008,.018,.018);
 float edge=smoothstep(.085,.254,sigma.x);
 float activity=smoothstep(.06,.63,speed);
 float thin=smoothstep(.019,.081,sigma.x)*fit;
 float foliage=thin*mix(.22,1.,max(boundary,leaves));
 float petal=garden*(1.-fit)*smoothstep(.018,.128,sigma.x);
 float kernel=min(.647,optic*activity*(.049+.574*edge+.273*foliage+.287*petal));
 #ifdef COMPACT_AA
 // A bilinear history sample has variance f*(1-f) on each axis.
 // Measure its width across the edge. The small bias recovers an
 // isotropic estimate on flat patches without dividing by zero.
 vec2 f=fract((q.xy-coord)/px);
 vec2 g2=gradient*gradient;
 float scale=1./(g2.x+g2.y+.0016);
 float footprint=dot(g2+.0008,f*(1.-f))*scale;
 float phase=smoothstep(.007,.188,footprint);
 float contrast=smoothstep(.045,.165,sigma.x);
 float y=toYCC(col).x;
 float point=abs(y-tent.x)/(.021+sigma.x);
 float area=mix(.06,.02,phase)+.07*contrast;
 area+=(.075+.20*contrast)*smoothstep(.21,.98,point);
 area+=.14*smoothstep(1.14,2.1,point);
 kernel=max(.4*kernel,area);
 // Estimate half the second derivative along the edge. Correct
 // stair steps in luma without spreading contrast across the edge.
 curvature=curvature*vec3(.5,.5,.25)-vec3(y,y,0.);
 float tangent=(dot(g2.yx,curvature.xy)-gradient.x*gradient.y*curvature.z)*scale;
 float adjust=mix(.065,.21,contrast)*tangent;
 col+=vec3(clamp(adjust,lo.x-y,hi.x-y));
 #endif
 col=mix(col,fromYCC(tent),kernel);
 vec3 old=h.rgb;
 if(crisp>.01)old=mix(old,cubic(q.xy),crisp);
 float room=.009+.021*foliage+.017*petal;
 old=fromYCC(clipToBox(toYCC(old),max(lo-room,mean-dev-room),min(hi+room,mean+dev+room)));
 float lag=abs(dot(old-col,vec3(.222,.71,.068)));
 float stable=1.-smoothstep(.0032,.024,depthTest);
 float rest=fringe*reliable*(1.-smoothstep(5.,23.,speed));
 float depthWeight=mix(max(stable,rest),stable,smoothstep(.155,.472,lag)*.51);
 float feedback=retention*continuity*mix(.24,1.,reliable)*depthWeight;
 feedback*=1.-mix(.54,.19,reliable)*smoothstep(.092,.314,lag);
 feedback*=1.-.64*smoothstep(26.,104.,speed);
 float agreement=1.-smoothstep(.163,.413,lag);
 float sheltered=mix(.57,1.,max(stable,agreement));
 float plants=max(foliage,petal);
 float keep=1.-smoothstep(.285,.515,lag);
 float hold=.923*max(smoothstep(.153,.882,reliable)*stable*keep,plants*agreement);
 float limited=hold*mix(1.,.862+.092*petal,smoothstep(6.,17.,speed))*smoothstep(.05,.68,continuity);
 feedback=mix(feedback,max(feedback,limited),plants*sheltered);

 // Depth-dependent image motion vanishes for a pure turn. Estimate it
 // from the translation part of the reprojection, in pixels, so the
 // response follows parallax even when the camera tracks a subject.
 vec2 shift=(toPrevious[2].xy-projected*toPrevious[2].w)*extent/px;
 float travel=length(shift)*max(0.,1.-q.z*(1.-nearRatio));
 // A nearer sample in history can be a petal in front of the soil
 // or a shelf in front of a wall. Convert log depth to a relative
 // distance, allowing half an 8-bit step for quantised history.
 float crossing=smoothstep(.02,.42,travel*depthDelta*(.69314718/logScale));
 float uncover=smoothstep(.002,.0043,depthDelta)*crossing;
 feedback*=1.-(1.-fit)*uncover;
 // Give fine texture more weight as it approaches. High contrast
 // coverage still needs the full sample history at a silhouette.
 float nearby=(1.-fit)*smoothstep(.38,3.1,travel);
 float detail=smoothstep(.59,.83,feedback)*(1.-smoothstep(.058,.18,lag));
 feedback*=1.-.25*nearby*detail;
 #ifdef COMPACT_AA
 // Trust current detail when reprojected history has spread it.
 // Thin foliage benefits from a longer history of covered samples.
 float soft=1.-smoothstep(.04,.22,lag);
 feedback*=1.-mix(.19,.34,fit)*phase*soft*(1.-.42*foliage);
 // Recover inverse depth from history to catch a branch crossing
 // open sky. Under pure rotation, both layers share one motion.
 float previousInverse=.126*exp2((.19-h.a)/logScale);
 float parallax=smoothstep(.016,.31,length(shift)*max(1.-nearD,previousInverse));
 feedback*=1.-.76*fit*parallax*smoothstep(.023,.126,depthTest);
 #endif
 gl_FragColor=vec4(mix(col,old,min(.95,feedback)),z);
}`;
