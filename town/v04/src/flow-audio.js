// Water leaving a spout and landing in its bowl, trough or the lake. Every
// source stands at a surveyed outlet from craft.js. Its level, colour and
// reach follow the height of the fall and the amount of water, in metres.
// Only the fountain recording, the shared air noise and the bubble clusters
// already held by soundscape.js are played. Nothing is decoded or synthesized.
import {courses,dropOffset,dropPeriod,dropRelease} from './flow-courses.js';
import {outlets} from './flow-audio-sites.js';
import {slices} from './soundbank.js';

const {PI,sin,cos,sqrt,hypot,exp,log10,pow,min,max,abs,floor}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
function smooth(a,b,x){
  const u=clamp((x-a)/(b-a));
  return u*u*(3-2*u);
}
const modulo=(x,d)=>x-d*floor(x/d);

// The visible paths supply exact source and impact coordinates. Effective
// bore and the entrained air of a stream set the perceived acoustic weight.
const forms={
  arcade:[2.31,.032,1.12],rose:[2.3],heron:[2.15,.031,.87],
  monastery:[1.04,.023,.78],verdigris:[1.1,.061,1.18],kiln:[.7,.044,.98],
  cress:[.6,.035,.33],must:[.44,.014,.27],liftPump:[.5],chalk:[.3,.0065,.232],hazel:[.2],
  carp:[5.5,.421,1.32]
};

// The six thin jets below the arcade are the reference: the level of a
// plaza basin seen from the same distance, a little lighter in colour.
const reference=.0384,loudness=.16,carry=.225,nearGain=1.5;
function survey(row){
  const [name,form,x,y,z,c,s,...params]=Array.isArray(row)?row:
    [row.site,row.form,row.x,row.y,row.z,row.c,row.s,...(row.params||[])];
  if(!Object.hasOwn(forms,form))return null;
  const [bowl,bore,speed]=forms[form],frame={form,x,y,z,c,s,params};
  const local=([a,b,h])=>[c*(a-x)-s*(b-y),s*(a-x)+c*(b-y),h-z];
  const paths=courses(frame),plunge=form==='carp';
  const shape={bowl,plunge,mask:plunge?[0,1.992,2.2,15.5]:null,
    jets:paths.filter(q=>!q.drip).map(q=>{
      const measured=q.thread||form==='rose';
      return {from:local(q.start),to:local(q.end),bore:measured?q.r:bore,speed:measured?q.pressure:speed};
    })};
  const world=([u,v,w])=>[x+c*u+s*v,y-s*u+c*v,z+w];
  const jets=shape.jets.map(j=>{
    const fall=j.from[2]-j.to[2],flow=PI*j.bore*j.bore*j.speed;
    return {...j,fall,flow,power:flow*fall};
  });
  const power=jets.reduce((n,j)=>n+j.power,0);
  const site={name,form,x,y,z,emitters:[],grain:null,mask:null,reach:0};
  if(shape.mask){
    const [u,v,r,top]=shape.mask,[mx,my]=world([u,v,0]);
    site.mask={x:mx,y:my,r,top:z+top};
  }
  if(paths[0]?.drip){
    site.reach=form==='liftPump'?15:10;
    site.grain={kind:'drip',reach:site.reach,points:paths.map(q=>q.end),
      schedule:paths.map(q=>({at:dropRelease+q.dt-dropOffset(frame,q),volume:clamp(q.r/.015,.285,1)}))};
    [site.x,site.y,site.z]=paths[0].end;
    return site;
  }
  const level=nearGain*pow(power/reference,loudness);
  site.reach=clamp(70*pow(power/reference,carry),24,260);
  const phase=modulo(.618*x+.382*y,16.56);
  // The colour of one stream. A thin, low trickle only makes small
  // bubbles. A thick stream from a height drives air deep into the water.
  const colour=(flow,fall)=>({
    rate:clamp((1.3-.29*log10(flow/.0036))*pow(fall/1.2,-.12),.58,1.5),
    hp:760/(1+1.25*fall)
  });
  const voice=(point,share,flow,fall,extra)=>({
    source:'basin',point,gain:level*share,ref:max(.9,shape.bowl*1.1),reach:site.reach,
    near:13500,far:1250,air:12+.12*site.reach,offset:phase,lows:.56,turn:.2,dull:.5,
    ...colour(flow,fall),...extra
  });
  if(shape.plunge){
    // Two unrelated layers of the same recording either side of the
    // impact, and air noise slowed into the weight of the fall. The
    // breaking column is heard at the listener's own height, from the
    // smooth sheet at the mouth down to the spray above the lake.
    const [j]=jets,side=d=>world([d,j.to[1],j.to[2]+.2]);
    const {rate}=colour(j.flow,j.fall);
    site.emitters.push(
      voice(side(1.15),.27,j.flow,j.fall),
      voice(side(-1.15),.22,j.flow,j.fall,{rate:rate*1.43,offset:phase+7.31,hp:96}),
      {source:'air',point:world([0,j.to[1],j.to[2]]),gain:level*.145,ref:14,reach:site.reach,
       near:430,far:150,air:80,offset:phase,lows:.5,turn:.08,dull:0,rate:.31,hp:28},
      voice(world(j.from),.29,.02,.5,{ref:2.2,rate:1.19,offset:phase+3.9,hp:620,
        column:[world(j.from),world(j.to),j.fall]}));
    site.grain={kind:'foam',reach:34,points:[world(j.to)],every:[.13,.4],
      rate:[.43,.71],level:.19,cut:2600,range:8.5,scatter:.9};
  }else{
    // Jets landing at one height form a tier. A wide tier is heard as two
    // arcs, so its near and far sides separate when the listener is close.
    const tiers=new Map();
    for(const j of jets){
      const k=j.to[2].toFixed(2);
      if(!tiers.has(k))tiers.set(k,[]);
      tiers.get(k).push(j);
    }
    let n=0;
    for(const tier of tiers.values()){
      const arcs=tier.length>=6?[tier.slice(0,tier.length/2),tier.slice(tier.length/2)]:[tier];
      for(const arc of arcs){
        const sum=arc.reduce((a,j)=>a+j.power,0),mean=k=>arc.reduce((a,j)=>a+j[k],0)/arc.length;
        const centre=[0,1,2].map(i=>arc.reduce((a,j)=>a+j.to[i],0)/arc.length);
        const e=voice(world(centre),sqrt(sum/power),mean('flow'),mean('fall'));
        e.rate*=1+.031*(n%2?-1:1)*(1+(n>>1));e.offset+=5.27*n++;
        site.emitters.push(e);
      }
    }
    const thin=jets.length===1,[lead]=jets;
    const {rate}=colour(lead.flow,lead.fall);
    site.grain={kind:'foam',reach:thin?6:9,points:jets.map(j=>world(j.to)),
      every:thin?[.34,.95]:[.17,.52],rate:[rate*1.02,rate*1.34],
      level:.21*sqrt(level/nearGain),cut:7600,range:2.3,scatter:.07};
  }
  return site;
}

export function flowAudio(bearing,emit){
  let ctx=null,out=null,bank=null,noise=null,source=null;
  let sites=[],active=null,next=0,gap=Infinity,lastDrop=null;
  const live=[];
  let seed=92821;
  const draw=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);

  function tune(param,value,time,fade){
    if(fade)param.setTargetAtTime(value,time,fade);
    else param.setValueAtTime(value,time);
  }
  function open(e,time){
    const air=e.source==='air',item=bank.basin;
    const src=ctx.createBufferSource(),low=ctx.createBiquadFilter(),eq=ctx.createBiquadFilter();
    const pan=ctx.createStereoPanner(),amp=ctx.createGain();
    src.buffer=air?noise:item.audio;
    src.loop=true;src.playbackRate.value=e.rate;
    low.type='highpass';low.Q.value=-3.4;low.frequency.value=e.hp;
    eq.type='lowpass';eq.Q.value=-3.2;eq.frequency.value=e.far;
    amp.gain.value=0;
    src.connect(low).connect(eq).connect(pan).connect(amp).connect(out);
    src.onended=()=>{
      src.onended=null;src.disconnect();low.disconnect();eq.disconnect();pan.disconnect();amp.disconnect();
    };
    if(air)src.start(ctx.currentTime,modulo(e.offset+time*e.rate,noise.duration));
    else{
      // Stay inside the same guards as the plaza basins.
      const guard=(item.duration-item.period)*.5+item.delay;
      src.loopStart=guard;src.loopEnd=guard+item.period;
      src.start(ctx.currentTime,guard+modulo(e.offset+time*e.rate,item.period));
    }
    return {e,src,eq,pan,amp};
  }
  function close(fast){
    const now=ctx.currentTime;
    for(const v of live){
      tune(v.amp.gain,0,now,fast?.005:.05);
      v.src.stop(now+(fast?.037:.3));
    }
    live.length=0;
  }
  // How deeply the tower stands in the straight line to the plunge.
  function hidden(mask,p,point){
    if(!mask||p.z>mask.top)return 0;
    const ax=point[0]-p.x,ay=point[1]-p.y,l=ax*ax+ay*ay;
    const t=l?clamp(((mask.x-p.x)*ax+(mask.y-p.y)*ay)/l):0;
    return smooth(mask.r+.7,mask.r-1.1,hypot(p.x+ax*t-mask.x,p.y+ay*t-mask.y));
  }
  function mix(p,time,s){
    if(!ctx)return;
    let best=null,score=Infinity;
    for(const site of sites){
      const edge=site.reach*(site===active?1.06:1);
      const dx=p.x-site.x,dy=p.y-site.y;
      if(abs(dx)>=edge||abs(dy)>=edge)continue;
      const d=hypot(dx,dy,p.z-site.z);
      if(d<edge&&d/site.reach<score){score=d/site.reach;best=site;gap=d}
    }
    if(best!==active){
      if(live.length)close(s<=.02);
      active=best;next=0;lastDrop=null;
      if(best)for(const e of best.emitters)live.push(open(e,time));
    }
    if(!best){gap=Infinity;return}
    const now=ctx.currentTime;
    for(const {e,eq,pan,amp} of live){
      let spray=1;
      if(e.column){
        // The stream is a parabola: level with the mouth it has barely
        // moved out, and it has its full speed only at the surface.
        const [a,b,fall]=e.column,t=sqrt(clamp((a[2]-p.z)/fall));
        e.point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]-fall*t*t];
        spray=.55+.45*t;
      }
      const {d,side,back}=bearing(...e.point);
      const shade=e.source==='air'?.4*hidden(best.mask,p,e.point):hidden(best.mask,p,e.point);
      const gain=e.gain*spray*(1-e.turn*back)*(1-.52*shade)/pow(1+(d/e.ref)**2,e.lows)*smooth(e.reach,.62*e.reach,d);
      const top=(e.far+(e.near-e.far)*exp(-d/e.air))*(1-e.dull*back)*(1-.66*shade);
      const width=.5+.4*smooth(e.ref,3*e.ref,d);
      tune(amp.gain,gain,now,s);
      tune(pan.pan,clamp(side*width,-.96,.96),now,s*.69);
      tune(eq.frequency,min(top,.46*ctx.sampleRate),now,s);
    }
  }
  // Single splashes at the very jet that made them. They are short voices
  // of soundscape.js, sharing its cap, its distance model and its cuts.
  function events(time){
    const g=active?.grain;
    if(!g||gap>g.reach){next=0;lastDrop=null;return}
    if(g.kind==='drip'){
      const previous=lastDrop;lastDrop=time;
      if(previous===null||time<=previous||time-previous>.42)return;
      for(let i=0;i<g.schedule.length;i++){
        const {at:t0,volume}=g.schedule[i];
        if(floor((time-t0)/dropPeriod)===floor((previous-t0)/dropPeriod))continue;
        const q=g.points[i],rows=slices.drop,[at,span]=rows[floor(draw()*rows.length)];
        emit('detail',at,span,draw(.6,.76)/Math.sqrt(volume),volume*draw(.27,.38),5200,q,3,0,true);
        emit('foam',.36*floor(draw(0,5)),.36,draw(2.1,2.7),volume*draw(.07,.11),6400,q,2.6,draw(.009,.02));
      }
      return;
    }
    if(!next||time-next>1){next=time+draw(.12,.7);return}
    if(time<next)return;
    const q=g.points[floor(draw()*g.points.length)];
    const a=draw(0,2*PI),r=g.scatter*sqrt(draw());
    emit('foam',.36*floor(draw(0,5)),.36,draw(...g.rate),g.level*draw(.7,1.1),g.cut,
         [q[0]+r*cos(a),q[1]+r*sin(a),q[2]],g.range);
    next=time+draw(...g.every)*(1+1.1*smooth(.35*g.reach,g.reach,gap));
  }
  function setScene(engine){
    const rows=engine?.waterways??engine?.walker?.waterways??outlets;
    if(rows===source)return;
    source=rows;
    if(ctx&&live.length)close(true);
    active=null;next=0;gap=Infinity;
    sites=rows.map(survey).filter(Boolean);
  }
  function attach(context,output,library,airNoise){
    ctx=context;out=output;bank=library;noise=airNoise;
    active=null;next=0;gap=Infinity;
  }
  function detach(){
    for(const v of live){
      v.src.onended=null;
      try{v.src.stop()}catch{}
      v.src.disconnect();v.amp.disconnect();
    }
    live.length=0;
    ctx=out=bank=noise=active=null;next=0;gap=Infinity;
  }
  setScene(null);
  return {setScene,attach,mix,events,reset(){next=0;lastDrop=null},detach,
    get sites(){return sites},get state(){return {site:active?.name??null,loops:live.length,gap}}};
}
