// The clock, occupants, and windows use the same unwrapped local hour
// during manual time changes and during a moving day.
import {eveningSites,unitStep,plainStep} from './evening-windows.js';
const f=x=>x.toFixed(7);

// Plain float arithmetic only: worldgen/evening-windows/model.mjs runs this
// very text on the CPU to count lit rooms through the night.
//
// `n` is hours after noon (17:00 is 5, midnight 12, 02:00 is 14, 06:00 is
// 18), so a night never crosses the end of the scale. `home` is the
// household, earliest to bed first. Three shares of the window's own seed
// order the rooms inside it. The return is how far the room's lamp is
// turned up; dusk and dawn stay with the existing twilight ramp.
export const hours=`
float eveningRoom(float style,float home,float seed,float n){
 float a=fract(seed*7.31+.137),b=fract(seed*5.77+.411),c=fract(seed*3.13+.719);
 float late=(home+.5)/16.,r2=fract(home*.618034+.29),r3=fract(home*.381966+.61);
 float soft=.055;
 if(style<.5){
  // At home. Supper, then the rooms go dark one after another. A third
  // of the households leave one candle for a child, a sickbed or a book.
  float bed=9.+3.3*late;
  float off=bed-.95*a;
  float evening=1.-smoothstep(off-soft,off+soft,n);
  float up=16.3+1.6*r2+.5*b;
  float morning=smoothstep(up-soft,up+soft,n)*step(b,.62);
  float vigil=.56*step(.66,r3)*step(c,.46);
  return max(max(evening,morning),vigil);
 }
 if(style<1.5){
  // Out for the evening, on the square or at a neighbour's table. The
  // house is dark at dusk, the first lamp is lit on the way in.
  float back=7.+3.5*r2;
  float on=back+.45*a;
  float bed=max(back+.9,9.9+3.2*late);
  float off=bed-.7*c;
  float evening=smoothstep(on-soft,on+soft,n)*(1.-smoothstep(off-soft,off+soft,n));
  float up=17.+1.1*r2+.5*b;
  float morning=smoothstep(up-soft,up+soft,n)*step(b,.5);
  return max(evening,morning);
 }
 if(style<2.5){
  // A counter, a bench or a bakehouse. Shutters at closing, and the
  // first light of the street long before the sun.
  float shut=6.3+2.3*late-.3*a;
  float open=16.5+1.5*r2+.3*b;
  float banked=.13*step(.55,r3)*step(c,.34);
  return max(max(1.-smoothstep(shut-soft,shut+soft,n),smoothstep(open-soft,open+soft,n)),banked);
 }
 if(style<3.5){
  // The caravan inn. The common room sits up with the last guests, the
  // beds above go dark from nine, one lamp stays on the stair.
  float room=step(.55,c);
  float off=mix(9.6+4.6*a,9.+3.5*a,room);
  float kitchen=smoothstep(16.6+.8*b-soft,16.6+.8*b+soft,n)*step(c,.4);
  return max(max(1.-smoothstep(off-soft,off+soft,n),kitchen),.62*step(c,.14));
 }
 if(style<4.5){
  // The watch hands over at first light. Only the bunk room sleeps.
  float off=10.+2.*a;
  return max(step(c,.72),1.-smoothstep(off-soft,off+soft,n));
 }
 return 0.;
}
// Plain glazing of the metric kit: 0 a working yard with a few rooms lived
// in above it, 1 a dwelling, 2 the inn, 3 the watch, 4 a shop, 5 a store.
float eveningYard(float trade,float seed,float n){
 float a=fract(seed*9.71+.23),c=fract(seed*3.13+.719);
 if(trade<.5)return c<.74?eveningRoom(2.,floor(7.*a),seed,n):eveningRoom(0.,floor(16.*a),seed,n);
 if(trade<1.5)return eveningRoom(0.,floor(16.*a),seed,n);
 if(trade<2.5)return eveningRoom(3.,0.,seed,n);
 if(trade<3.5)return eveningRoom(4.,0.,seed,n);
 if(trade<4.5)return eveningRoom(2.,4.+floor(12.*a),seed,n);
 return 0.;
}
// What burns in the room: 0 a hearth, 1 a candle or rushlight, 2 an oil
// lamp over work, 3 the inn's many lamps, 4 a watch lantern.
float eveningFlame(float style,float seed){
 float h=fract(seed*11.3+.07);
 if(style<1.5)return h<.4?0.:1.;
 if(style<2.5)return 2.;
 return style<3.5?3.:4.;
}
`;

const site=s=>` if(trade<.5){vec2 q=p.xy-vec2(${f(s.x)},${f(s.y)});if(dot(q,q)<${f(s.reach*s.reach)})trade=${f(s.trade)};}\n`;
export const eveningLight=`
uniform highp float loftHour;
float eveningNoon(){
 return mod(loftHour+12.,24.);
}
${hours}
// Lamp colour and how far it is turned up, for a pane that keeps hours.
// y is the pane's own ordinate with the evening still above it; the
// caller gets the ordinate back. One answer for the whole pane: every
// input is constant across the face.
vec4 eveningGlow(inout float y,vec3 p,float seed,bool domestic){
 float style,home=0.,up,n=eveningNoon();
 if(domestic){
  float code=floor((y+.5)/${f(unitStep)});
  y-=code*${f(unitStep)};
  style=floor(code/16.);home=code-16.*style;
  if(twilight<=0.)return vec4(0.);
  up=eveningRoom(style,home,seed,n);
 }else{
  float trade=floor(y/${f(plainStep)});
  y-=trade*${f(plainStep)};
  if(twilight<=0.)return vec4(0.);
  #ifdef YARD_FINISH
${eveningSites.map(site).join('')}  #endif
  float c=fract(seed*3.13+.719);
  style=trade<.5?(c<.74?2.:0.):trade<1.5?0.:trade<2.5?3.:trade<3.5?4.:2.;
  up=eveningYard(trade,seed,n);
 }
 float flame=eveningFlame(style,seed);
 vec3 tone=flame<.5?vec3(1.93,.705,.172):flame<1.5?vec3(1.36,.672,.233):flame<2.5?vec3(1.98,.925,.32):
           flame<3.5?vec3(2.1,.884,.243):vec3(1.4,.676,.25);
 // A wood fire breathes, a tallow candle gutters a little. Lamps and
 // lanterns behind glass are steady.
 float phase=seed*61.7;
 float breath=flame<.5?.075*sin(sceneTime*2.9+phase)*sin(sceneTime*.83+phase*.37)+.03*sin(sceneTime*7.1+phase):
              flame<1.5?.04*sin(sceneTime*5.3+phase)*sin(sceneTime*1.7+phase*.61):0.;
 // A banked fire or a single night candle is deeper in colour than a
 // room in use.
 float low=1.-smoothstep(.1,.5,up);
 tone=mix(tone,vec3(1.52,.468,.098),low*(style>1.5&&style<2.5?1.:.35));
 return vec4(tone*(1.+breath),up);
}`;
