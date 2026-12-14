import * as T from '../../../work/node_modules/three/build/three.module.js';
import {CY,N,R} from './region.js';

// Small analytic shadow field in polar coordinates. The near ground and the
// inset tilework share the same solar extrusion and support footprints.
// The expensive branch only covers the immediate outer edge.
export const perimeterShadow=`
uniform highp sampler2D perimeterMap;
float pierShade(vec2 at,vec2 shadeAxis,float h,float r,float spread){
 vec2 ray=at-shadeAxis*clamp(dot(at,shadeAxis)/max(.01,dot(shadeAxis,shadeAxis)),0.,h);
 return 1.-smoothstep(r-spread,r+spread,length(ray));
}
float perimeterLight(vec3 p){
 vec2 radial=p.xy-vec2(0.,${CY.toFixed(8)});
 float r=length(radial);
 float inset=${R.toFixed(5)}-r;
 if(inset>75.||p.y< -159.66)return 1.;
 vec2 dir=radial/max(.1,r);
 float n=fract(atan(dir.x,-dir.y)/6.28318531)*${N.toFixed(1)};
 int slot=min(${N-1},int(n));
 vec4 station=texelFetch(perimeterMap,ivec2(slot,0),0);
 vec4 peak=texelFetch(perimeterMap,ivec2(slot,1),0);
 vec4 shape=texelFetch(perimeterMap,ivec2(slot,2),0);
 float a=max(.0,dot(sun.xy,dir)/max(.15,sun.z));
 float contour=station.x+station.y*fract(n);
 float u=fract(n)*${(2*Math.PI*R/N).toFixed(6)};
 vec2 post=vec2(min(u,${(2*Math.PI*R/N).toFixed(6)}-u),inset-.73);
 float foot=1.-smoothstep(.07,1.42,inset-1.18);
 float shaft=1.-smoothstep(.41,1.11,length(post));
 float wall=1.-smoothstep(-.058,.126,inset-1.084-a*(contour-p.z));
 vec2 q=p.xy-peak.xy;
 vec2 shadeAxis=-sun.xy/max(.15,sun.z);
 float rise=peak.z-p.z;
 float top=max(.02,rise+shape.z);
 float radius=abs(peak.w);
 float ambient=.362*max(foot,shaft);
 float shade=wall;
 if(dot(q,q)<4900.){
  // A cone's projected footprint is the union of the eave disk and the
  // tangent wedge that joins it to the finial. The eight column shadows
  // continue to the opposite edge of the eaves regardless of slope.
  vec2 v=q-shadeAxis*rise,d=shadeAxis*shape.z;
  float t=clamp(dot(v,d)/max(.001,dot(d,d)),0.,1.);
  float spread=.061+.017*max(.0,rise);
  float cone=length(v-d*t)-(radius+.55)*(1.-t);
  shade=max(shade,1.-smoothstep(-spread,spread,min(length(v)-radius-.52,cone)));
  if(peak.w>0.){
   shade=max(shade,pierShade(q,shadeAxis,max(.0,rise),radius,.111+.004*rise));
   ambient=max(ambient,.55*(1.-smoothstep(radius-.17,radius+1.18,length(q))));
  }else if(dot(q,q)<676.){
   ambient=max(ambient,.235*(1.-smoothstep(radius-.85,radius+.88,length(q))));
   vec2 walk=vec2(.92387953*shape.x-.38268343*shape.y,.38268343*shape.x+.92387953*shape.y);
   for(int j=0;j<8;j++){
    vec2 side=q-walk*radius;
    shade=max(shade,pierShade(side,shadeAxis,max(.0,rise),.198,.056));
    ambient=max(ambient,.618*(1.-smoothstep(.263,.694,length(side))));
    walk=vec2(walk.x-walk.y,walk.x+walk.y)*.70710678;
   }
  }
 }
 return (1.-.513*shade)*(1.-ambient);
}`;
export function shadowMap({bays,houses}){
 const pixels=new Float32Array(N*12);
 for(let i=0;i<N;i++){
  let nearest=houses[0];
  for(const house of houses)if(Math.abs(i-house.i)<Math.abs(i-nearest.i))nearest=house;
  const {x,y,z,height,roof,radius,open,u,v}=nearest;
  pixels.set([x,y,z+height,(open?-1:1)*radius],4*(N+i));
  pixels.set([u,v,roof,0],4*(2*N+i));
 }
 for(const {a,b} of bays){
  pixels[a.i*4]=a.z+a.cap;
  pixels[a.i*4+1]=b.z+b.cap-a.z-a.cap;
 }
 const t=new T.DataTexture(pixels,N,3,T.RGBAFormat,T.FloatType);
 t.needsUpdate=true;return t;
}

// Calibrated to metre-scale dimensions, with derivative antialiasing for the
// fine fillets. The medallion is inset only in the open viewing pavilions.
export const mosaic=`
float band(float d,float r,float w,float m){
 return 1.-smoothstep(max(.0,w-m),w+m,abs(d-r));
}
vec3 paving(vec2 p,bool openPorch,float style){
 float radius=length(p),theta=atan(p.y,p.x);
 float pen=max(.002,.55*length(fwidth(p)));
 vec2 polar=vec2(radius,theta);
 vec3 light=vec3(.453,.386,.301);
 vec3 accent=style<.5?vec3(.317,.105,.046):style<1.5?vec3(.042,.195,.179):style<2.5?vec3(.116,.178,.225):vec3(.191,.096,.039);
 vec3 bronze=vec3(.605,.326,.071);
 float row=floor(p.y/.316);
 vec2 block=vec2(p.x/.613+.5*mod(row,2.),p.y/.316);
 float grain=fract(sin(dot(floor(block),vec2(63.313,35.713)))*3264.317);
 vec2 f=min(fract(block),1.-fract(block))*vec2(.613,.316);
 float d=min(f.x,f.y);
 vec3 base=light*(.581+.43*grain);
 base*=.38+.62*smoothstep(.004-pen,.009+pen,d);
 if(openPorch){
  float outer=max(max(abs(p.x),abs(p.y)),max(abs(p.x+p.y),abs(p.x-p.y))*.7071068);
  base=mix(base,accent,band(outer,2.868,.085,pen));
  base=mix(base,bronze,band(outer,2.788,.024,pen));
  if(radius<1.79+pen){
   float t=step(0.,sin(16.*theta));
   float tile=.766+.234*t;
   vec3 circle=mix(accent*.781,light*.87,smoothstep(1.277-pen,1.277+pen,radius));
   circle=mix(circle,accent*tile,band(radius,1.423,.097,pen));
   circle=mix(circle,light*.783,band(radius,1.095,.15,pen)*step(.62,sin(24.*theta)));
   float lead=fract(theta*(8./3.14159265)+.5);
   float h=1.-abs(2.*lead-1.);
   float spike=mix(.404,.783+.368*step(0.,cos(8.*theta)),h);
   circle=mix(circle,mix(bronze,light,t),1.-smoothstep(spike-pen,spike+pen,radius));
   float ring=max(max(band(radius,1.229,.029,pen),band(radius,1.31,.025,pen)),max(band(radius,1.529,.019,pen),band(radius,.176,.024,pen)));
   circle=mix(circle,bronze,ring);
   circle=mix(circle,accent,1.-smoothstep(.157-pen,.157+pen,radius));
   base=mix(base,circle,1.-smoothstep(1.62-pen,1.62+pen,radius));
  }
 }
 return base;
}`;

