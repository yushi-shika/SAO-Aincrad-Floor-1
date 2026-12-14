// Steam-bent bows at a pitch of 843 mm support separate loom widths.
// The same chart turns up onto the roof, so rain streaks and the folded
// seam stop at the rail, never on an adjacent box or piece of rigging.
import {centres} from './district-centres.js';
import {wains} from './wain-survey.js';
const frames=wains.slice(2).map(([site,x,y,z,a])=>{
 const b=centres[site];
 return 'vec4('+[b[0]+x,b[1]+y,Math.cos(a),Math.sin(a)].map(v=>v.toFixed(7)).join(',')+')';
});
export const tiltLinen=`
const vec4 tiltFrames[5]=vec4[5](${frames.join(',')});
vec3 tiltCloth(inout Finish f,vec3 toEye,vec3 face,vec3 dx,vec3 dy,float d,float height,float k,float shade){
 int who=clamp(int(k)-82,0,4);
 vec4 b=tiltFrames[who];
 vec2 xy=(cameraPosition.xy-b.xy)-toEye.xy;
 float u=dot(xy,b.wz),x=dot(xy,vec2(b.z,-b.w));
 float faceSide=x<0.?-1.:1.;
 float rise=height-1.7;
 float v=1.926-1.218*abs(atan(x,max(-.4,rise)));
 float ss=length(dx)+length(dy);
 vec3 along=vec3(b.wz,0.);
 vec2 px=max(vec2(.0001),vec2(abs(dot(along,dx))+abs(dot(along,dy)),ss*.65));
 float show=1.-smoothstep(18.,52.,d);
 float hem=1.-smoothstep(.023,.16,v);
 float run=1.-smoothstep(.014,.143,abs(v-.025));
 float edge=1.-smoothstep(.038,.132,1.85-abs(u));
 float fade=1.-smoothstep(44.,103.,d);
 // A wider, settled fold over the rib and narrow diagonal pulls at each
 // eyelet. Offset the centre ridges from one bay to the next.
 float phase=u/.843;
 float dyebath=float(who)*1.35;
 float wave=sin(4.1*u+6.7*v+dyebath),longWave=sin(7.6*v+wave+dyebath);
 float a=6.283185*(phase+.031*longWave);
 float halfFold=cos(a)*.5+.5,roll=halfFold*halfFold;
 float rim=pow(roll,6.);
 float sway=(1.-smoothstep(.2,1.44,v));
 float pull=v*1.6;
 float fold=sin(15.708*u+dyebath*.31+wave*.42+pull)*.12+
            sin(31.416*u+pull*3.+longWave+dyebath)*.045+
            sin(47.124*u-pull*5.+wave)*.02;
 float stress=(1.-smoothstep(.05,.75,v))*show;
 float crease=sin(18.1*v+1.07*wave+3.81*halfFold+dyebath);
 float warp=(.21*sin(a)+.42*sin(a)*roll+stress*fold+sway*.11*wave)*fade;
 float weft=(.102*crease+.058*longWave)*sway*show;
 vec3 across=normalize(cross(along,f.normal)+vec3(1.e-6));
 f.normal=normalize(f.normal+along*warp+across*(faceSide*weft));
 float broad=.787+.112*wave+.084*longWave+.109*roll+.128*rim;
 broad+=stress*fold*.48+.044*crease*sway;
 float seam=abs(fract(phase+.5)-.5)*.843;
 float lap=awningBand(seam,.012,px.x);
 float cord=awningBand(seam-.012,.0026,px.x);
 float stitched=awningBand(seam-.018,.0018,px.x)*awningTrain(v/.021,.49,px.y/.021);
 float tail=awningBand(v-.044,.0032,px.y)+awningBand(v-.084,.008,px.y);
 float border=awningBand(v-.122,.0016,px.y);
 vec2 fabric=awningLoom(vec2(u,v)+.004*vec2(wave,longWave),px,who==4?2.:1.,.37+dyebath,show);
 float soiled=.31*sway*run+.19*hem+.21*edge;
 vec3 tint=mix(vec3(.083,.195,.192),vec3(.123,.144,.223),float(who==1||who==4));
 if(who==2)tint=vec3(.176,.196,.077);
 if(who==3)tint=vec3(.254,.061,.033);
 float dye=clamp(tail+.72*border,0.,1.)*show;
 vec3 cloth=mix(f.base,tint,.94*dye);
 cloth*=mix(vec3(1.),vec3(.53,.382,.265),soiled);
 float raised=1.-lap*.14+cord*.22-stitched*.39;
 f.base=mix(f.base,cloth*max(.26,broad*raised*fabric.x),fade);
 f.rough=.88;
 return awningGlow(f.base,1.+.83*rim+.52*lap+.9*hem+.2*fabric.y,face,normalize(toEye),shade,fade)*(.72-.31*roll);
}
`;

