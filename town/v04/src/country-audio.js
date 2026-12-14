// Sparse, world-anchored events. The distant air is still garden.mp3. All
// closer movement is made from short phrases of the same five local files.
import {countrySurvey,fade} from './country-audio-survey.js';

const {sin,cos,hypot}=Math;
const between=(a,b)=>a+(b-a)*Math.random();
const dice=p=>Math.random()<p;

export function countryAudio(engine,clip,swell){
  const survey=countrySurvey(engine);
  if(!survey)return null;
  let lap=0,brush=0,bird=0,drip=0,pair=false,gust=0;
  let nearStem=false,lastTouch=-Infinity;
  function reset(){
    lap=brush=bird=drip=0;pair=nearStem=false;lastTouch=-Infinity;
  }
  function wind(s,time){
    const {x,y,cover,air}=s;
    // Broad travelling gusts. The last term follows the phase of the grass
    // in groves.js, lightly enough to leave some stillness between swells.
    const t=time-.12*x-.045*y;
    gust=.5+.23*sin(.372*t)+.137*cos(.786*t+.56)+.085*sin(.117*t-.73)
           +.048*sin(1.558*time+.391*x+.173*y);
    const lake=s.onWater?1:s.shore?fade(17,1,s.shore.d):0;
    const level=(.235+.101*cover+.092*air+(.029+.178*air)*gust)*(1-.19*lake);
    const cut=1340+4370*cover+(770+2850*air)*gust+880*air;
    return {level,cut,pan:(.023+.156*air)*(gust-.27),rate:.906+.065*air+.074*gust};
  }
  function water(s,time){
    if(!s.shore&&!s.onWater){lap=0;pair=false;return}
    if(!lap)lap=time+between(.18,.79);
    if(time<lap)return;
    // A lee bank gets short, softer washes. At the windward bank the
    // broken crest folds back onto an adjacent part of the same contour.
    const wash=.135+.57*survey.reach(s)+.18*gust+.115*s.air;
    const side=between(-2.7,2.7),p=survey.ripple(s,side);
    if(p){
      const level=(.39+.43*wash)*between(.81,1.02)*(pair?.64:1);
      const span=between(.84,1.39)+wash*.83;
      swell('lap',p,between(.39,.57),level,2730+2560*wash,3.9,span);
      if(dice(.78)){
        const drift=s.onWater?.68:.347*s.shore.nx-.938*s.shore.ny;
        const q=survey.ripple(s,side+drift*between(.67,1.77))||p;
        swell('wash',q,between(.63,.89),level*between(.27,.43),4910,3.23,span*.72,span*.34);
        if(dice(.38))clip('drop',between(.53,.77),level*.21,0,4180,span*.49,q,3.1);
      }
    }
    pair=!pair&&dice(.115+.42*wash);
    lap=time+(pair?between(.86,1.53):between(2.19,4.33)*(1.32-.62*wash));
  }
  function leaves(s,time,speed){
    const {x,y,tree,reed,cover,air}=s;
    // A single soft graze on entering a stand. A wider release radius
    // prevents tiny steps at the boundary from retriggering the brush.
    const d=reed?hypot(x-reed[0],y-reed[1]):Infinity;
    if(d>1.46)nearStem=false;
    else if(!nearStem&&d<1.03){
      nearStem=true;
      if(speed>.31&&time-lastTouch>1.87){
        swell('leaves',reed,between(.93,1.08),.54,6180,1.91,between(.28,.49));
        lastTouch=time;brush=time+between(1.76,3.72);
      }
    }
    if(!brush)brush=time+between(.65,2.84);
    if(time<brush)return;
    let p=reed;
    const twig=!p&&tree&&hypot(tree[0]-x,tree[1]-y)<13&&dice(.49+.48*cover);
    if(twig)p=tree;
    if(!p&&s.mix>.7){
      const a=between(0,6.283),d=between(1.8,5.47);
      p=survey.grass(x+d*cos(a),y+d*sin(a));
    }
    if(p){
      const width=reed?between(.63,1.34):between(1.18,2.53);
      // Stem friction peaks while the plant is moving, between the
      // extremes of the main bend in the reed and meadow vertex shaders.
      const t=1.558*(time+width*.39);
      const bend=reed?.397*p[0]+.174*p[1]-t:.391*p[0]+.173*p[1]+t;
      const strength=(.31+.32*gust+.21*air)*(.71+.43*Math.abs(cos(bend)));
      swell('leaves',p,between(.82,1.09),strength*(twig?1.27:1),reed?7470:5660,
            twig?6.36:3.8,width);
      if(reed&&dice(.59))swell('leaves',p,between(.91,1.23),strength*.68,6540,3.57,
                               between(.36,.79),width*between(.62,.87));
    }
    brush=time+(p?between(3.1,7.7)*(1.23-.47*gust)*(reed?.81:1):between(.83,1.56));
  }
  function events(s,time,speed){
    water(s,time);leaves(s,time,speed);
    const {tree,reply,cover,x,y}=s;
    if(!tree){bird=drip=0;return}
    if(!bird)bird=time+between(1.68,5.8);
    if(time>=bird){
      const p=reply&&dice(.45)?reply:tree;
      clip('song',between(.87,1.073),between(.157,.267),0,9480,0,p,16.3);
      if(p===tree&&reply&&cover>.39&&hypot(tree[0]-reply[0],tree[1]-reply[1])>9&&dice(.29))
        clip('song',between(.93,1.096),between(.102,.173),0,7830,between(1.83,2.92),reply,13.2);
      bird=time+between(7.5,18.74)*(1-.28*cover);
    }
    if(!drip)drip=time+between(1.35,4.3);
    if(time>=drip){
      const d=hypot(tree[0]-x,tree[1]-y);
      if(d<6.7){
        const p=[tree[0],tree[1],survey.height(tree[0],tree[1])+.24];
        clip(dice(.5)?'leaf':'drop',between(.78,1.07),between(.084,.143),0,8280,0,p,4.63);
      }
      drip=time+between(4.1,10.2);
    }
  }

  // Keep cadence, alternating foot positions and weight in soundscape.js.
  // This pass only supplies contact material and the occasional loose edge.
  function step(x,y,run,level,pan){
    const {kind:ground,damp}=survey.surface(x,y),rate=between(.91,1.026)+.051*run;
    if(ground==='stone'||ground==='boards'){
      const board=ground==='boards';
      clip('step',rate*(board?.902:1),level*(board?.89:1),pan,board?3190:7170);
      if(board&&dice(.14))clip('wood',between(.85,1.1),level*.152,pan,2490,.051);
      return;
    }
    const grass=ground==='grass',wet=ground==='shingle';
    clip('sole',rate-(grass?.087:.034),level*(grass?.67:wet?.757:.863),pan,
         (grass?1490:wet?3130:4420)+run*630);
    if(wet){
      const press=between(.162,.231)*(1-.23*run);
      swell('grit',pan,between(.79,1.09),level*(.53+.39*damp),4780+630*damp,0,press,.032);
      if(dice(.51*damp))clip('drop',between(.64,.91),level*between(.112,.246)*damp,
                             pan*1.29,4520,between(.028,.082));
    }else if(grass&&dice(.44))swell('leaves',pan,between(.89,1.23),level*.73,5740,0,between(.18,.31),.049);
    else if(!grass&&dice(.18))swell('grit',pan,between(.97,1.26),level*.41,3870,0,.14,.057);
  }
  return {listen:survey.listen,wind,step,events,reset};
}

// Shape a short, randomly windowed piece of the original recording. Leave
// the spatial gain free to follow head turns throughout the decay. Several
// millisecond-long contacts reveal individual grains without adding white
// noise, a pitched oscillator or a separate source node for every stone.
export function phrase(kind,gain,t,length){
  gain.setValueAtTime(0,t);
  const to=(at,level)=>gain.linearRampToValueAtTime(level,t+at*length);
  if(kind==='grit'){
    const count=4+Math.floor(Math.random()*4);
    for(let i=0;i<count;i++){
      const offset=((i+between(.025,.34))/count)**1.19;
      to(offset,0);
      to(offset+.063/count,(1-.58*offset)*between(.66,1.27));
      to(offset+between(.29,.441)/count,0);
    }
  }else{
    const crest=kind==='lap'?between(.19,.37):between(.28,.54);
    to(crest*.42,.23);to(crest,1);
    to(crest+.14,between(.33,.6));to(crest+.23,between(.48,.81));
    to(.86,.091);to(1,0);
  }
}
