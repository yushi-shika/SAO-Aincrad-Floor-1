// The clock and the compass doorway are part of the original survey.
// Keep coordinates in that frame; see landmarks.raisedClock,
// heritage.archivolt and ambulatory.rosette in the village drawing set.
// The pairs share their plan. These small lights reach the paving and
// parapet, with no dependence on which side the viewer approaches.
import {piers as courtPiers} from './portal-court-plan.js';
const pierCalls=courtPiers.filter(p=>p.lamp&&p.side>0).map(({at:[x,y]})=>
  '  light+=pierGlow(p,n,v,tint,vec3(side*'+x.toFixed(4)+','+(y-2970).toFixed(4)+',2.005),metal);').join('\n');
export const civicLight=`
// At night a luminous roundel is a broad, warm source on each wicket.
// The glass is nearly flush with the door. Model the lit reveal as a
// strip in front of it and retain only bounced light on the lower oak.
vec3 gateLamp(vec3 p,vec3 n,vec3 v,vec3 reflectance,vec3 source,vec3 glow,float size,float reach,float metallic){
 vec3 to=source-p;
 float d2=dot(to,to);
 if(d2>=reach)return vec3(0.);
 vec3 L=to*inversesqrt(max(.0001,d2));
 float edge=1.-smoothstep(reach*.46,reach,d2);
 float receiver=sat(dot(n,L));
 float facing=smoothstep(-.36,.12,dot(n,L));
 vec3 h=normalize(L+v+vec3(.00003));
 float glint=pow(sat(dot(n,h)),mix(11.,27.,metallic));
 vec3 dye=max(vec3(.022),reflectance);
 vec3 diffuse=dye*(.069+.82*receiver)*(1.-.33*metallic);
 vec3 gloss=mix(vec3(.031),sqrt(dye)*.716,metallic)*glint*receiver;
 return (diffuse*facing+gloss+.036*dye)*glow*edge/(size+d2);
}
vec3 pierGlow(vec3 p,vec3 n,vec3 v,vec3 tint,vec3 src,float metal){
 vec3 d=p-src;
 float r=dot(d,d);
 if(r>=22.)return vec3(0.);
 // Reflected light wraps over the coping. A lamp on a pier cannot
 // directly illuminate the stone face immediately beneath its plinth.
 float skirt=1.-smoothstep(.21,.97,dot(d.xy,d.xy));
 float wrap=skirt*smoothstep(.02,.48,-d.z)*exp(-.72*r);
 vec3 bounce=tint*vec3(1.24,.632,.21)*wrap;
 return bounce+gateLamp(p,n,v,tint,src,vec3(2.88,1.49,.539),1.91,22.,metal)*(1.-.81*skirt);
}
vec3 courtGlow(vec3 p,vec3 n,vec3 v,vec3 tint,float metal){
 if(abs(p.x)>41.2||p.y< -27.||p.y>6.||p.z>11.4)return vec3(0.);
 float side=p.x<0.?-1.:1.;
 vec3 light=vec3(0.);
 if(abs(p.x)<14.&&p.y> -10.){
  vec3 center=vec3(side*5.199,-.71,4.713);
  float onDoor=smoothstep(-.35,-.06,p.y);
  light=gateLamp(p,n,v,tint,center,vec3(6.5,3.56,1.067),1.21,87.,metal);
  // Light scattered by the circular soffit above the handle.
  float pool=max(0.,1.-dot(p-center,p-center)/41.);
  light+=tint*pool*pool*(.384+.45*onDoor)*vec3(1.,.532,.246);
 }
 if(abs(p.x)>5.2){
  // Actual side lanterns fixed to the two jambs and the freestanding
  // pylons. Keep the existing near-field shine of the fixtures.
  light+=gateLamp(p,n,v,tint,vec3(side*12.949,-.34,3.425),vec3(6.77,3.46,1.27),2.8,55.,metal);
  vec3 post=vec3(side*15.,-16.64,4.86);
  vec3 delta=p-post;
  float rail=dot(delta.xy,delta.xy);
  float wrap=(1.-smoothstep(3.6,9.,rail))*smoothstep(.21,1.2,-delta.z)*exp(-.119*dot(delta,delta));
  light+=tint*vec3(1.246,.631,.245)*wrap;
  light+=gateLamp(p,n,v,tint,post,vec3(12.685,6.92,2.268),5.,94.,metal)*smoothstep(1.71,5.4,rail);
 }
 if(abs(p.x)>19.7&&p.z<6.72){
${pierCalls}
 }
 return light;
}
vec3 monumentLight(vec3 q,float k,vec3 tint,vec3 base,float distance0){
 if(twilight<.021||q.y<8100.||distance0>735.)return vec3(0.);
 float lit=smoothstep(.03,.851,twilight)*(1.-smoothstep(286.,735.,distance0));
 vec3 amber=vec3(1.,.468,.152);
 if(q.y<8200.){
  // Four copies of the mineral dial and the twelve lancets. The inlaid
  // numbers and the two raised iron hands occlude the backlight.
  vec3 clock=q-vec3(128.693,8151.895,38.48);
  float r2=dot(clock.xy,clock.xy);
  if(r2<10.7||r2>30.76)return vec3(0.);
  if(k==16.&&clock.z> -7.56&&clock.z< -3.747){
   float fall=1.-.249*sq((clock.z+6.081)*.65);
   return amber*(.941*lit*fall);
  }
  if(abs(clock.z)>2.464)return vec3(0.);
  if(k==27.){
   vec3 vein=clamp(base/vec3(.671,.553,.368),.53,1.46);
   return vec3(1.42,.781,.303)*vein*lit;
  }
  if(k==26.)return vec3(.24,.315,.232)*lit;
  if(k==21.||k==8.)return tint*lit*vec3(.66,.507,.332);
  if(k==30.)return tint*lit*vec3(.48,.708,.872);
 }else if(q.y>9300.){
  vec3 gate=q-vec3(0.,9340.,.0);
  if(k==26.&&gate.z>43.){
   // The high clerestory consists of existing pale blue and celadon
   // panels, with their own transoms and a pointed head.
   float pool=.683+.461*(grain(q*.021)-.5);
   return lit*pool*(vec3(.071,.087,.041)+tint*vec3(1.441,1.124,.772));
  }
  if(abs(gate.x)>12.34||abs(gate.y)>1.11)return vec3(0.);
  vec2 rose=vec2(gate.x,gate.z-18.06);
  vec2 arch=vec2(gate.x,gate.z-24.45);
  float archR=length(arch),roseR=length(rose);
  bool fan=arch.y>=-.04&&archR<12.09;
  bool panel=roseR<4.61||fan;
  if(panel&&(k==26.||k==16.)){
   float pool=fan?1.-.481*smoothstep(2.1,11.93,archR):1.-.317*smoothstep(.61,4.61,roseR);
   float variation=1.+.3*(grain(q*.129)-.5);
   vec3 glass=vec3(.248,.121,.049)+sqrt(tint)*vec3(2.83,1.074,.644);
   return glass*lit*pool*variation;
  }
  float small=length(vec2(abs(gate.x)-5.2,gate.z-4.713));
  if(k==26.&&small<1.3)return lit*(vec3(.641,.214,.057)+tint*vec3(2.093,1.397,.961));
  float rim=max(1.-smoothstep(4.54,6.71,roseR),1.-smoothstep(.0,1.86,small));
  if(arch.y>-.3)rim=max(rim,1.-smoothstep(11.28,12.31,archR));
  return tint*lit*rim*vec3(.696,.387,.094);
 }
 return vec3(0.);
}`;
