// The square after the rain. Everything, including decoding, waits for opt-in.
// World coordinates are in metres, north is +Y, altitude is Z.
import {files, slices, basins, tower, strikes} from './soundbank.js';
import {countryAudio,phrase} from './country-audio.js';
import {clockPlayer} from './clock-chimes.js';
import {journeyAudio} from './journey-audio.js';
import {foley} from './journey-audio-foley.js';
import {villageAudio} from './journey-audio-village.js';
import {flowAudio} from './flow-audio.js';
import {stalls as markets} from './market-hours.js';
import {
  parseSoundOptions,resolveWetTexture,audioAssetUrl,makeAudioError,
  createTimedAbort,validateAudioResponse,raceResume,classifyAudioError
} from './sound-resume.js';

const hashes=typeof __TOWN_DIGESTS__==='undefined'?(globalThis.__TOWN_DIGESTS__||{}):__TOWN_DIGESTS__;

const tau=2*Math.PI, min=Math.min, max=Math.max, abs=Math.abs, hypot=Math.hypot;
// Leave the original city and parapet in the same acoustic space. A toll
// dies away beyond the rampart and never queues from a distant village.
const cityRadius=350,bellReach=545;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
function smooth(a,b,x){
  const u=clamp((x-a)/(b-a));
  return u*u*(3-2*u);
}
const random=(a,b)=>a+(b-a)*Math.random();
const choose=xs=>xs[Math.floor(Math.random()*xs.length)];
const modulo=(x,d)=>x-d*Math.floor(x/d);
const flocks=[
  [-20.06,30.94],[-8.46,20.07],[12.65,-5.07],[-42.25,11.74],[-25.68,50.91],
  [30.86,-26.37],[.21,71.66],[-6.02,-62.65],[56.79,-17.94]
];
// Use the same index as the shutters, including the four late openings.
const stalls=markets.filter(([key])=>key==='city')
  .map(([,slot,,x,y])=>({slot,pose:[x,y]}));

// Surveyed west approach to the shelter, from mileposts.flags(). Each
// stepping stone has a distinct octagonal top. Keep the missing stones and
// the soil between them. No collision, texture or WebGL query is needed.
const cask=[47.2641,716.131,7.7806];
const treads=[
  [46.553,718.837,.170,.491],[46.614,719.349,.130,.363],[46.192,718.640,.159,.371],
  [46.221,719.049,.164,.616],[45.830,718.323,.159,.605],[45.376,718.010,.135,.382],
  [45.391,718.462,.135,.584],[44.934,717.878,.163,.372],[45.026,718.309,.162,.488],
  [44.535,718.236,.135,.503],[44.158,717.661,.173,.466],[44.159,718.186,.174,.492],
  [43.813,717.540,.184,.610],[43.380,717.235,.132,.422],[42.924,717.409,.141,.353]
];
function flagstone(x,y){
  if(y<716.45||y>721.55||x<42.7||x>49.69)return false;
  if(x>46.90)return true;
  // A small contact patch, rather than a point at the centre of the shoe.
  for(const [u,v,w,b] of treads){
    const a=max(0,abs(x-u)-.043)/w,h=max(0,abs(y-v)-.058)/.1755;
    if(a<1&&h<1&&a+h<2-b)return true;
  }
  return false;
}

async function bytes(name, signal){
  const embedded=window.__soundFiles?.[name];
  if(embedded){
    const raw=atob(embedded.slice(embedded.indexOf(',')+1));
    const chunk=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)chunk[i]=raw.charCodeAt(i);
    return chunk.buffer;
  }
  const response=await fetch(audioAssetUrl(name,hashes),{signal});
  validateAudioResponse(response,name);
  const encoded=await response.arrayBuffer();
  if(!encoded.byteLength)throw Error('Audio '+name+' empty');
  return encoded;
}

async function library(ctx, signal, timeoutMs){
  const bank={};
  const timed=createTimedAbort(signal,timeoutMs);
  try{
    await Promise.all(Object.entries(files).map(async ([key,info])=>{
      const encoded=await bytes(key+'.mp3',timed.signal);
      if(timed.signal.aborted)throw timed.signal.reason||makeAudioError('Audio load aborted','AbortError');
      const audio=await ctx.decodeAudioData(encoded);
      if(timed.signal.aborted)throw timed.signal.reason||makeAudioError('Audio load aborted','AbortError');
      if(abs(audio.duration-info.duration)>.16)throw Error('Audio length '+key);
      // Some decoders retain the MP3 synthesis and encoder delays. All cues
      // have guards, and loop boundaries are well inside the decoded audio.
      const delay=audio.duration-info.duration>.009?1105/48000:0;
      bank[key]={audio,delay,...info};
    }));
    return bank;
  }catch(e){
    const err=timed.timedOut?makeAudioError('Audio load timed out','TimeoutError'):e;
    timed.abort(err);
    throw err;
  }finally{
    timed.cleanup();
  }
}

// A small stereo impulse shared by shoe contacts, birds, individual drips
// and the market. Its return rises under the arcades and in the side lanes.
function stone(ctx, output){
  const rate=ctx.sampleRate,n=Math.floor(.87*rate);
  const ir=ctx.createBuffer(2,n,rate);
  let seed=25819;
  for(let ear=0;ear<2;ear++){
    const ch=ir.getChannelData(ear);
    let last=0;
    for(let i=Math.round(.029*rate);i<n;i++){
      const s=i/rate;
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      last=.56*last+.44*(seed/2147483648-1);
      ch[i]=.036*last*Math.exp(-8.69*(s-.048))*smooth(.029,.077,s)*Math.sqrt(48000/rate);
    }
    for(const [time,gain,side] of [
      [.013,.36,.47],[.023,.33,-.38],[.042,.22,.53],[.062,.19,-.55],[.11,.135,.31],[.166,.08,-.76]
    ]){
      const pan=ear?side:-side;
      ch[Math.round(rate*(time+.00058*max(0,-pan)))]+=gain*Math.sqrt(1+pan);
    }
  }
  const reverb=ctx.createConvolver(), tone=ctx.createBiquadFilter(), volume=ctx.createGain();
  reverb.normalize=false;
  reverb.buffer=ir;
  tone.frequency.value=4900;
  tone.Q.value=-3;
  volume.gain.value=.2;
  reverb.connect(tone).connect(volume).connect(output);
  return {inlet:reverb,returnGain:volume.gain};
}

// Sample the same RedFormat texture as the paving shader. Three.js keeps
// the CPU bytes for both quality levels. No new request or GPU readback.
function wetness(tex,bias,x,y){
  const image=tex?.image;
  if(!image?.data)return 0;
  const {width:w,height:h,data}=image;
  const u=(x+129.6)/259.2*w-.5, v=(y+75.2)/216*h-.5;
  if(u<0||u>w-1||v<0||v>h-1)return 0;
  const i=min(w-2,Math.floor(u)),j=min(h-2,Math.floor(v)),a=u-i,b=v-j;
  const row=j*w+i;
  const top=data[row]*(1-a)+data[row+1]*a;
  const bottom=data[row+w]*(1-a)+data[row+w+1]*a;
  const grey=(top*(1-b)+bottom*b)/255;
  return smooth(.602,.708,.5855+(grey-.5)/3.713+bias);
}

function tune(param,value,time,fade=.055){
  if(fade===0)param.setValueAtTime(value,time);
  else param.setTargetAtTime(value,time,fade);
}

// A diffuse, non-tonal wind for the open parapet. Two independent air
// streams, with the very low end removed, leave space for the distant bell.
// Pre-roll from the end of the same noise field to close both filter states
// at the splice. No recorded gust or envelope is repeated.
function windField(ctx){
  const n=105913,buffer=ctx.createBuffer(2,n,12000);
  let seed=273337;
  for(let ear=0;ear<2;ear++){
    const channel=buffer.getChannelData(ear);
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      channel[i]=seed/2147483648-1;
    }
    let body=0,air=0,low=0;
    for(let i=-384;i<n;i++){
      const noise=channel[i<0?n+i:i];
      body+=.194*(noise-body);air+=.537*(noise-air);low+=.043*(body-low);
      if(i>=0)channel[i]=.81*(body-low)+.24*(air-body);
    }
  }
  return buffer;
}
function openWind(ctx,out,offset,buffer){
  const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter();
  const pan=ctx.createStereoPanner(),amp=ctx.createGain();
  eq.type='lowpass';eq.Q.value=-3.8;eq.frequency.value=1200;
  amp.gain.value=0;src.buffer=buffer;src.loop=true;
  src.connect(eq).connect(pan).connect(amp).connect(out);
  src.onended=()=>{
    src.onended=null;src.disconnect();eq.disconnect();pan.disconnect();amp.disconnect();
  };
  src.start(ctx.currentTime,modulo(offset,buffer.duration));
  return {src,eq,pan,amp};
}

export function soundscape(arg=null){
  const opts=parseSoundOptions(arg);
  let rainTex=opts.rainTex;
  const onState=opts.onState,autoResume=opts.autoResume;
  const fetchTimeoutMs=opts.fetchTimeoutMs,resumeTimeoutMs=opts.resumeTimeoutMs;
  const chimes=clockPlayer();
  let ctx=null,out=null,space=null,bank=null,loading=null,controller=null,view=null;
  let enabled=false,audible=false,interrupted=false,disposed=false,version=0,suspendTimer;
  let lastReported=false,lastReason=null,pendingEnable=null;
  const waitCancels=new Set();
  let people=[],conversations=stalls,lastTime=null,lastPose=-Infinity;
  let square=[],audience,attendance=1;
  let time=0,nextSong=0,nextDrop=0,nextPigeon=0,nextVendor=0;
  const previous={},voices=new Set(),beds=[];
  let lastClock=-1,poseDirty=false,waking=false,jumped=false;
  let terrain=null,local=null,shifted=false;
  let village=null,gathering=null,play=null,windBuffer=null,flying=false,airspeed=0;
  let immersion=0,nextFloat=0,dark=0;
  const journey=journeyAudio(foot,clip,(...args)=>{
    if(voices.size<29)play(...args);
  },()=>leave(true));
  const flows=flowAudio(bearing,grain);
  function currentStatus(){
    return {enabled,audible,interrupted,loading:!!loading,hasBank:!!bank,ctxState:ctx?.state||'none',lastReason};
  }
  function emitState(active,reason=null){
    const next=!!active;
    if(reason&&(lastReported!==next||reason!=='muted'))lastReason=reason;
    if(lastReported===next)return;
    lastReported=next;
    try{onState?.(next,{reason,state:currentStatus()})}catch{}
  }
  function cancelPendingWaiters(){
    for(const fn of waitCancels)fn();
    waitCancels.clear();
  }
  function abortLoad(){
    if(!controller)return;
    const active=controller;
    controller=null;
    loading=null;
    try{active.abort(makeAudioError('Audio load cancelled','AbortError'))}catch{}
  }
  // Short sounds are transient. A paused device must not queue a backlog
  // of footsteps to play at once when its audio clock starts again.
  function discardShorts(){
    for(const v of voices){
      v.src.onended=null;
      try{v.src.stop()}catch{}
      disconnect(v);
    }
    voices.clear();
  }
  function disconnect(v){
    v.src.disconnect();v.eq.disconnect();v.pan.disconnect();v.amp.disconnect();
    v.filter?.disconnect();v.envelope?.disconnect();
  }
  // Stop both tails and delayed answers on a cut. A brief release avoids
  // clicks without chasing the new listener with the previous shore.
  function leave(personalOnly=false){
    if(!ctx)return;
    const now=ctx.currentTime;
    for(const v of voices){
      if(v.fading||personalOnly&&!v.personal)continue;
      v.point=null;v.fading=true;
      tune(v.amp.gain,0,now,.005);
      v.src.stop(now+.037);
    }
  }
  function restoreFromInterrupt(){
    if(disposed||!ctx||!bank||!space||document.hidden||!enabled||ctx.state!=='running')return false;
    if(audible){interrupted=false;return true}
    interrupted=false;
    setListener({x:listener.x,y:listener.y,eye:listener.z,yaw:listener.yaw,pitch:listener.pitch});
    perspective(0);
    out.gain.cancelScheduledValues(ctx.currentTime);
    tune(out.gain,.912,ctx.currentTime,.109);
    audible=true;lastTime=null;lastClock=-1;poseDirty=false;
    emitState(true,'resumed');
    return true;
  }
  function handleStateLoss(state){
    if(disposed)return;
    if(state==='closed'){
      enabled=audible=interrupted=false;
      release();
      emitState(false,'closed');
      return;
    }
    if(voices.size)discardShorts();
    chimes.quiet(true);
    audible=false;
    interrupted=true;
    lastTime=null;lastClock=-1;
    if(ctx&&out){
      const at=ctx.currentTime;
      out.gain.cancelScheduledValues(at);
      out.gain.setValueAtTime(0,at);
    }
    emitState(false,state==='interrupted'?'interrupted':'suspended');
  }
  function onContextStateChange(){
    if(disposed||!ctx)return;
    const state=ctx.state;
    if(state==='closed'){
      if(enabled||audible||interrupted)handleStateLoss('closed');
      return;
    }
    if(state==='interrupted'||state==='suspended'){
      if(audible)handleStateLoss(state);
      return;
    }
    if(state==='running'){
      if(interrupted&&enabled&&!document.hidden)restoreFromInterrupt();
      else if(!enabled&&!audible&&out){
        const at=ctx.currentTime;
        out.gain.cancelScheduledValues(at);
        out.gain.setValueAtTime(0,at);
        ctx.suspend().catch(()=>{});
      }
    }
  }
  async function wake(){
    if(disposed||document.hidden||!ctx||waking||(!enabled&&!interrupted)||!bank||!space||
       (ctx.state!=='interrupted'&&ctx.state!=='suspended'))return;
    const token=version;
    waking=true;
    try{
      await raceResume(ctx,resumeTimeoutMs);
      if(disposed||version!==token||document.hidden||(!enabled&&!interrupted))return;
      if(!ctx.state||ctx.state==='running'){
        enabled=true;
        restoreFromInterrupt();
      }else{
        enabled=audible=interrupted=false;
        quiet();
        emitState(false,'blocked');
      }
    }catch{
      if(disposed||version!==token)return;
      enabled=audible=interrupted=false;
      quiet();
      emitState(false,'blocked');
    }finally{waking=false}
  }
  const listener={x:-34.697,y:54.254,z:1.62,yaw:146.51*Math.PI/180,pitch:.157};
  let rightX=1,rightY=0,forwardXY=1,forwardZ=0;
  let radius=0,arcade=0,lane=0,country=0,green=0;
  let field=0,roof=0,parapet=false,wind=null,lastAir=-Infinity;

  // Read the renderer's *solar* elevation. Its directional light becomes
  // the moon below the horizon and can't distinguish night from noon.
  function nightfall(){
    const u=view?.uniforms,twilight=clamp(u?.twilight?.value||0);
    return twilight*(.68+.32*smooth(-.176,-.73,u?.dayArc?.value?.z??-1));
  }
  function activity(group){
    if(!dark)return 1;
    if(group==='song')return 1-smooth(.048,.68,dark);
    if(group==='coo')return 1-.796*dark;
    if(group==='wood'||group==='linen'||group==='basket')return 1-.684*dark;
    return 1;
  }
  function setScene(engine){
    if(disposed)return;
    if(view?.walker!==engine?.walker){
      terrain=countryAudio(engine,clip,swell);local=null;poseDirty=true;
    }
    view=engine;dark=nightfall();
    const cast=view?.models?.people||[];
    village=villageAudio(cast,bearing,clip);
    flows.setScene(engine);
    square=cast.filter(o=>!o.props.district||o.props.district==='city');
    audience=undefined;attendance=1;
    conversations=stalls.concat(cast.filter(o=>!o.props.district&&o.props.role==='talk'));
    let urban=0,rural=0;
    people=cast.filter(o=>o.props.role==='walk'||o.props.roadlife).map(o=>{
      const district=!!o.props.district,i=district?rural++:urban++;
      return {owner:o,pose:o.pose,last:-1,shoe:o.rig?.gown?'heel':(i%2?'sole':'step'),
        rural:district,pitch:clamp(1.73/(o.pose[10]||1.73),.84,1.17)};
    });
    poseDirty=true;
  }
  function setRain(tex){
    if(!disposed)rainTex=tex&&typeof tex==='object'&&(tex.isTexture||'image' in tex)?tex:null;
  }
  function setListener(p){
    listener.x=p.x;
    listener.y=p.y;
    listener.z=p.eye??1.62;
    listener.yaw=p.yaw??0;
    listener.pitch=p.pitch??0;
    rightX=Math.cos(listener.yaw);
    rightY=-Math.sin(listener.yaw);
    forwardXY=Math.cos(listener.pitch);
    forwardZ=Math.sin(listener.pitch);
  }
  function bearing(x,y,z){
    const dx=x-listener.x,dy=y-listener.y,dz=z-listener.z;
    const d=max(.12,hypot(dx,dy,dz));
    const side=(rightX*dx+rightY*dy)/d;
    const front=((-rightY*dx+rightX*dy)*forwardXY+forwardZ*dz)/d;
    return {d,side,back:smooth(.16,-.91,front)};
  }
  function nearest(locations){
    let best=Infinity,at;
    for(const source of locations){
      if(source.away||source.slot!=null&&view?.models?.hours?.closed?.('city',source.slot))continue;
      const a=source.pose||source;
      const dx=listener.x-a[0],dy=listener.y-a[1],r=dx*dx+dy*dy;
      if(r<best){best=r;at=a}
    }
    return at?{x:at[0],y:at[1],d:Math.sqrt(best)}:{x:listener.x,y:listener.y,d:Infinity};
  }
  function neighbourhood(){
    radius=hypot(listener.x,listener.y);
    const {x,y}=listener;
    const sideRoad=abs(x)>abs(y);
    const width=sideRoad?abs(y):abs(x);
    const street=smooth(62,78,radius)*smooth(233,200,y);
    lane=street*(.69+.31*smooth(0,sideRoad?6:9,width));
    country=smooth(146,244,y);
    arcade=smooth(54.5,60.6,radius)*smooth(69.8,66.,radius);
    green=max(smooth(33,45,radius)*smooth(62,54,radius),country,.43*street);
    field=smooth(335,377,y);
    roof=field?smooth(2.48,1.17,abs(x-48.2911))*smooth(3.4,2.04,abs(y-719)):0;
    parapet=!flying&&y<-161&&listener.z>17;
    const previous=local;
    local=!flying&&!parapet&&terrain?terrain.listen(x,y):null;
    if(previous?.mix>.5&&!(local?.mix>.5)){
      terrain.reset();
      // A long walk should not make every village cue overdue together.
      nextSong=time+random(1.58,4.17);
      nextDrop=time+random(.39,1.61);
    }
  }

  // A source's pan and air absorption remain adjustable for its entire
  // lifetime, including the tails of all three bell strokes.
  function voice(key,loop,rate,offset,acoustic=false,highpass=0){
    const item=bank[key],src=ctx.createBufferSource(),eq=ctx.createBiquadFilter();
    const pan=ctx.createStereoPanner(),amp=ctx.createGain();
    src.buffer=item.audio;
    src.playbackRate.value=rate;
    eq.type='lowpass';eq.Q.value=-3.2;eq.frequency.value=15000;
    amp.gain.value=0;
    const v={src,eq,pan,amp,offset,key};
    if(highpass){
      v.envelope=ctx.createGain();v.filter=ctx.createBiquadFilter();
      v.filter.type='highpass';v.filter.Q.value=-3.4;
      v.filter.frequency.value=highpass;v.envelope.gain.value=0;
      src.connect(v.filter).connect(v.envelope).connect(eq);
    }else src.connect(eq);
    eq.connect(pan).connect(amp).connect(out);
    if(acoustic)amp.connect(space.inlet);
    if(loop){
      const guard=(item.duration-item.period)*.5+item.delay;
      src.loop=true;
      src.loopStart=guard;
      src.loopEnd=guard+item.period;
      src.start(ctx.currentTime,guard+modulo(offset+time*rate,item.period));
      beds.push(v);
    }else{
      voices.add(v);
      src.onended=()=>{
        // Release the short-lived contact and its callback immediately.
        // A busy square can finish many steps between collections.
        src.onended=null;
        disconnect(v);voices.delete(v);
      };
    }
    return v;
  }
  function place(v,gain,side,hz,s=.052){
    const t=ctx.currentTime;
    tune(v.amp.gain,gain,t,s);
    tune(v.pan.pan,clamp(side,-.96,.96),t,s*.69);
    tune(v.eq.frequency,min(hz,.46*ctx.sampleRate),t,s);
  }
  function aim(v,s){
    const {d,side,back}=bearing(...v.point);
    if(v.key==='chime'){
      const g=v.level*(1-.113*back)/Math.pow(1+(d/46)**2,.46)*(terrain&&!parapet?smooth(bellReach,cityRadius,d):1);
      place(v,g,.64*side,(2020+9020*Math.exp(-d/75))*(1-.47*back),s);
    }else{
      const g=v.level*activity(v.group)*(1-.19*back)/Math.sqrt(1+(d/v.range)**2)*(v.limit?smooth(v.limit,v.limit*.44,d):1);
      place(v,g,.86*side,(1470+(v.cut-1470)*Math.exp(-d/41))*(1-.49*back),s);
    }
  }
  function startBeds(){
    voice('garden',true,1,2.51);
    voice('market',true,1,4.78);
    // A second, closer conversation has its own speed, offset and position.
    voice('market',true,.962,17.013);
    basins.forEach((_,i)=>voice('basin',true,[1,.967,1.023,.989][i],i*3.981));
  }
  function endWind(){
    if(!wind)return;
    const w=wind;wind=null;
    try{w.src.stop(ctx?ctx.currentTime:0)}catch{}
    if(!ctx||ctx.state!=='running'){
      w.src.onended=null;
      w.src.disconnect();w.eq.disconnect();w.pan.disconnect();w.amp.disconnect();
    }
  }
  function breeze(s){
    lastAir=time;
    const shelter=(1-.53*(gathering?.shelter||0))*(1-.273*immersion);
    const air=(.316+.081*green+.134*country)*(1-.31*arcade-.14*lane);
    const top=5320+6110*green-3110*arcade;
    if(!parapet&&!flying&&wind){
      // Keep the same quiet source for one release, so a rapid change of
      // mode can reverse the fade without accumulating overlapping loops.
      if(!s)endWind();
      else if(!wind.retire){
        tune(wind.amp.gain,0,ctx.currentTime,.042);
        wind.retire=ctx.currentTime+.291;
      }
    }
    if(!local&&shifted){
      tune(beds[0].src.playbackRate,1,ctx.currentTime,s);
      shifted=false;
    }
    if(!field&&!parapet&&!local&&!flying){
      place(beds[0],air*shelter,0,top*shelter,s);
      return;
    }
    // The recording already contains leaves. Vary the existing layer very
    // slowly, with its changes moving across the field instead of tracking
    // the listener's head. Keep it in the distance above the parapet.
    const t=time-.038*listener.x+.014*listener.y;
    const gust=.5+.216*Math.sin(t*.407)+.169*Math.sin(t*.829+1.21)+.115*Math.sin(t*.191-2.32);
    const side=.883*rightX+.469*rightY;
    if(parapet||flying){
      if(!wind)wind=openWind(ctx,out,time,windBuffer);
      wind.retire=0;
    }
    if(flying){
      // The parapet and free flight share the same seamless stereo field.
      // When hovering, leave enough space for quiet sounds from below.
      const push=.61*smooth(0,24,airspeed)+.39*smooth(21,85,airspeed);
      place(wind,.083+.052*gust+.099*push,side*(.079+.103*gust),605+776*gust+1210*push,s?s+.08:0);
      tune(wind.src.playbackRate,.814+.132*gust+.242*push,ctx.currentTime,s?s+.131:0);
      place(beds[0],.193-.054*push,0,1090+903*gust,s);
    }else if(parapet){
      place(wind,.101+.090*gust,side*(.086+.125*gust),706+1337*gust,s?s+.093:0);
      tune(wind.src.playbackRate,.894+.193*gust,ctx.currentTime,s?s+.21:0);
      place(beds[0],air*.48,0,1130+552*gust,s);
    }else{
      const level=air*(1+field*(.298*gust-.184))*(1-.385*roof);
      const pan=.113*field*side*(gust-.3),hz=top*(1-field*(.414-.434*gust))*(1-.574*roof);
      if(!local){place(beds[0],level*shelter,pan,hz*shelter,s);return}
      const weather=terrain.wind(local,time),a=local.mix;
      place(beds[0],(level+(weather.level-level)*a)*shelter,pan+(weather.pan*side-pan)*a,(hz+(weather.cut-hz)*a)*shelter,s);
      tune(beds[0].src.playbackRate,1+(weather.rate-1)*a,ctx.currentTime,s?.46:0);
      shifted=true;
    }
  }
  function villageVoices(s){
    gathering=village?.mix(listener,time);
    if(!gathering)return;
    place(beds[1],gathering.bed*(1-.76*dark),0,1260-279*dark,s);
    place(beds[2],gathering.near*(1-.569*dark),gathering.pan,gathering.cut*(1-.194*dark),s);
  }
  function perspective(s){
    neighbourhood();
    villageVoices(s);
    breeze(s);
    const market=nearest(conversations);
    const stand=bearing(market.x,market.y,1.39);
    const busy=market.d===Infinity?0:smooth(20,1.3,flying?stand.d:market.d);
    const revision=view?.models?.hours?.version;
    if(audience!==revision){
      audience=revision;
      let here=0;
      for(const actor of square)if(!actor.away)here++;
      // A handful of night watchmen do not make a marketplace.
      attendance=square.length?smooth(.035,.704,here/square.length):1;
    }
    const city=parapet?0:(1-country)*smooth(203,72,radius)*(flying?smooth(45,3,listener.z):1);
    if(!gathering){
      place(beds[1],(.32+.032*lane+.084*arcade+.051*busy)*city*attendance*(market.d===Infinity?0:1)*(1-.69*dark),
            0,1450+536*lane+740*arcade-372*dark,s);
      place(beds[2],.47*busy*(1-.29*stand.back)*(1-.541*dark),stand.side*.69,3070-1320*stand.back-414*dark,s);
    }
    for(let i=0;i<basins.length;i++){
      const {d,side,back}=bearing(...basins[i]);
      // Near the lip of each pool, retain a broader apparent source.
      const level=1.075*(1-.212*back)*(1-.26*arcade)/Math.pow(1+(d/3.28)**2,.608);
      const width=.49+.41*smooth(1.9,6.,d);
      const top=(1330+11700*Math.exp(-d/16.7))*(1-.53*back);
      place(beds[3+i],level*smooth(112,73,d),side*width,top,s);
    }
    const walls=(.182+.234*arcade+.157*lane)*(1-.76*max(smooth(326,350,listener.y),local?.mix||0));
    tune(space.returnGain,parapet||flying?.038:walls+.047*roof+.49*(gathering?.bed||0),ctx.currentTime,s);
    flows.mix(listener,time,s);
    for(const v of voices)if(v.point)aim(v,s);
  }

  function clip(group,rate,level,pan,cut,wait=0,point=null,range=0){
    // Leave slots for the three clock strokes even with delayed onended events.
    if(voices.size>=29||point&&!activity(group))return;
    const options=slices[group];
    let id=Math.floor(Math.random()*options.length);
    if(id===previous[group])id=(id+1)%options.length;
    previous[group]=id;
    const [at,duration]=options[id];
    const v=voice('detail',false,rate,at,true);
    v.personal=!point||group==='step'||group==='sole'||group==='heel';
    if(point){
      Object.assign(v,{group,point,range,cut,level,limit:local?.mix>.5?range*4.4:0});
      aim(v,0);
    }else place(v,level,pan,cut,0);
    v.src.start(ctx.currentTime+wait,at+bank.detail.delay,duration);
  }
  // The edge of the water and the moving grass share the same voice cap,
  // cleanup and distance model as the original one-shots. Window inside
  // the MP3 guards. The duration argument to start() is in buffer seconds.
  function swell(kind,point,rate,level,cut,range,seconds,wait=0){
    if(voices.size>=29)return;
    const rustle=kind==='leaves',key=rustle?'garden':'basin';
    const span=seconds*rate;
    const at=rustle?choose([6.1,16.17,24.17])+random(0,1.26):random(.29,bank.basin.duration-span-.29);
    const highpass=rustle?1970:kind==='grit'?1140:kind==='wash'?430:72;
    const v=voice(key,false,rate,at,false,highpass),start=ctx.currentTime+wait;
    v.personal=!range;
    if(range){
      Object.assign(v,{point,range,cut,level,limit:range*4.4});
      aim(v,0);
    }else place(v,level,point,cut,0);
    phrase(kind,v.envelope.gain,start,seconds);
    v.src.start(start,at+bank[key].delay,span);
  }
  // A splash or drip at a surveyed outlet from flow-audio.js. It keeps
  // the same cap, cut and release as every other world-anchored short.
  function grain(key,at,span,rate,level,cut,point,range,wait=0,acoustic=false){
    if(voices.size>=27)return;
    const v=voice(key,false,rate,at,acoustic,acoustic?0:65);
    Object.assign(v,{point,range,cut,level,limit:range*4.4});
    aim(v,0);
    v.envelope?.gain.setValueAtTime(1,ctx.currentTime);
    v.src.start(ctx.currentTime+wait,at+bank[key].delay,span);
  }
  function toll(i,lag){
    if(voices.size>=32||terrain&&!parapet&&bearing(...tower).d>=bellReach)return;
    const v=voice('chime',false,[1,.99958,1.00038][i],0);
    v.point=tower;
    v.level=[1.07,1.023,.982][i];
    aim(v,0);
    // The hammer and clock share ensemble.js's time. At a distance the
    // impact follows the moving hammer by the time sound takes to arrive.
    v.src.start(ctx.currentTime+max(0,bearing(...tower).d/343-lag),bank.chime.delay);
  }
  function clock(t0,t){
    const cycle=Math.floor((t-strikes[0])/900);
    for(let i=0;i<strikes.length;i++){
      const at=cycle*900+strikes[i];
      if(t0<at&&at<=t)toll(i,t-at);
    }
  }

  function foot(leg,running,level,pan){
    const x=listener.x+leg*.112*rightX-.18*rightY;
    const y=listener.y+leg*.112*rightY+.18*rightX;
    // A landing may be the first grounded frame after flight. The slower
    // background update hasn't necessarily visited this patch of ground.
    if(!parapet&&terrain?.listen(listener.x,listener.y)?.mix>.5){
      terrain.step(x,y,running,level,pan);return;
    }
    const dirt=flagstone(x,y)?0:smooth(335.35,336.35,y);
    const wet=dirt ? .27+.18*Math.sin(2.97*y+.8*x)+.11*Math.sin(5.71*x-1.53*y) :
      wetness(resolveWetTexture(rainTex,view),view?.uniforms?.rainBias?.value||0,x,y);
    // Dirt damps the stone heel. The soft tread comes from the same original footstep recordings.
    clip(dirt>.55?'sole':'step',random(.931,1.037)+.051*running-.065*dirt,level*(1-.087*wet)*(1-.17*dirt),pan,7030+1420*running-3270*dirt);
    if(wet>.12){
      clip('drop',random(.738,.957),level*wet*.362,pan*1.32,8180,random(.006,.046));
      if(wet>.71)clip('leaf',random(.893,1.06),level*wet*.189,pan*1.57,9710,.039);
    }
  }
  function passers(reset){
    for(const person of people){
      if(person.owner.away){person.last=-1;continue}
      const a=person.pose,half=a[3]<Math.PI?0:1,prev=person.last;
      person.last=half;
      if(reset||flying||prev===-1||prev===half)continue;
      const x=a[0],y=a[1],dx=x-listener.x,dy=y-listener.y;
      if(abs(dx)>11.8||abs(dy)>11.8)continue;
      const d=person.rural?hypot(dx,dy,a[2]-listener.z):hypot(dx,dy);
      if(d>(person.rural?8.52:11.8))continue;
      const weight=(person.rural?.198*smooth(9,4.89,d):.221*smooth(11.8,7.2,d))*random(.85,1.11);
      clip(person.shoe,person.pitch*random(.966,1.035),weight,0,person.rural?4310:6870,d/343,[x,y,a[2]+.067],3.46);
    }
  }

  // Small asynchronous sounds come from fixed world points once triggered.
  // Do not bind a coo or a falling raindrop to the listener's head.
  function details(speed){
    const {x,y,z}=listener;
    // A wavelet can pass a floating listener without an arm stroke.
    // Leave the immediate shore to the existing bank and reed emitters.
    if(immersion<.68||speed>.055||local?.shore)nextFloat=0;
    else if(!nextFloat)nextFloat=time+random(.73,1.34);
    else if(time>=nextFloat){
      const a=random(0,tau),u=x+.73*Math.cos(a),v=y+.73*Math.sin(a);
      const surface=view?.walker?.world?.level?.(u,v);
      if(surface> -1)swell('lap',[u,v,surface],random(.474,.675),random(.292,.389),3810,1.527,random(1.31,2.04));
      nextFloat=time+random(2.21,4.46);
    }
    // No nearby perching birds or falling leaves above the cloud sea.
    if(parapet||flying)return;
    village?.events(listener,time,dark);
    if(local?.mix>.5){terrain.events(local,time,speed);return}
    if(time>=nextSong){
      const angle=random(0,tau),reach=random(9,31);
      const point=[x+reach*Math.cos(angle),y+reach*Math.sin(angle),z+random(2.9,9.3)];
      clip('song',random(.88,1.074),random(.119,.224)*(.81+.39*green)*(1-.41*roof),
           0,10500-4280*roof,0,point,19.3);
      nextSong=time+random(5.6,14.1)*(1-.37*green)*(1+.215*field);
    }
    if(time>=nextPigeon){
      const f=nearest(flocks);
      if(f.d<15.4){
        const kind=Math.random()<.177?'wings':'coo';
        clip(kind,random(.904,1.062),random(.173,.269)*smooth(15.4,9.1,f.d),0,7900,0,
             [f.x+random(-1.12,1.12),f.y+random(-1.14,1.14),.189],5.1);
        nextPigeon=time+random(4.9,12.8);
      }else nextPigeon=time+1.63;
    }
    if(time>=nextVendor){
      const stall=nearest(stalls);
      if(stall.d<12){
        const key=choose(['linen','wood','basket']);
        clip(key,random(.927,1.111),random(.146,.179)*smooth(12,7.7,stall.d),0,8390,0,
             [stall.x+random(-.8,.8),stall.y+random(-.9,.9),key==='linen'?2.38:1.13],4.21);
        nextVendor=time+random(3.7,9.6);
      }else nextVendor=time+1.19;
    }
    if(time>=nextDrop){
      // In the lee of the shelter, replace the scattered foliage drips
      // with water from its gutter. The source stays fixed over the cask.
      if(y>706&&y<727){
        const d=hypot(x-cask[0],y-cask[1]);
        if(d<10.5){
          const amount=random(.185,.258)*smooth(10.5,5.8,d);
          clip('drop',random(.782,.952),amount,0,9320,0,cask,3.87);
          if(Math.random()<.157)clip('drop',random(.969,1.08),amount*.58,0,10530,
                                      random(.23,.56),cask,3.87);
          nextDrop=time+random(3.91,8.74);
          return;
        }
      }
      const angle=random(0,tau),reach=random(1.38,5.37);
      const eaves=max(arcade,lane,green);
      if(Math.random()<.19+.79*eaves){
        const point=[x+reach*Math.cos(angle),y+reach*Math.sin(angle),z-random(.39,1.52)];
        const key=Math.random()<green*.57?'leaf':'drop';
        const level=random(.082,.152);
        clip(key,random(.793,1.13),level,0,13200,0,point,5.12);
        if(Math.random()<.267)clip('drop',random(.889,1.17),level*.711,0,11200,
            random(.174,.594),point,5.12);
      }
      nextDrop=time+random(1.825,5.633);
    }
  }

  function resetEvents(){
    terrain?.reset();flows.reset();
    nextFloat=0;
    nextSong=time+random(1.58,4.17);
    nextPigeon=time+random(1.1,3.01);
    nextVendor=time+random(1.31,3.46);
    nextDrop=time+random(.39,1.61);
    village?.reset();
    passers(true);
  }
  function update(p,seconds,speed=0,advancing=false){
    if(disposed)return;
    const flight=!!p.fly,delta=lastTime===null?0:seconds-lastTime;
    if(audible){
      const distance=hypot(p.x-listener.x,p.y-listener.y);
      const cruise=delta>0&&delta<=.2&&abs(speed)<(flight?150:21)&&distance<=abs(speed)*delta+.29;
      if(distance>2.8&&!cruise)jumped=true;
    }
    const swim=flight||p.airborne?0:clamp(p.swim||0);
    const night=nightfall();
    const moved=audience!==view?.models?.hours?.version||dark!==night||immersion!==swim||p.x!==listener.x||p.y!==listener.y||p.eye!==listener.z||
                p.yaw!==listener.yaw||p.pitch!==listener.pitch||flight!==flying;
    airspeed=flight?hypot(speed,delta>0&&!jumped?((p.eye??1.62)-listener.z)/delta:0):0;
    flying=flight;immersion=swim;dark=night;
    setListener(p);time=seconds;
    if(!audible){
      if(interrupted&&enabled&&!document.hidden&&ctx?.state==='running')restoreFromInterrupt();
      return;
    }
    poseDirty=poseDirty||moved;
    if(!ctx||ctx.state!=='running'){
      handleStateLoss(ctx?.state||'closed');
      return;
    }
    const now=ctx.currentTime;
    if(now===lastClock){
      // Several calls can fall in one audio quantum. Ignore that interval
      // but reset on a genuine interruption, even if state still says running.
      if(lastTime!==null&&seconds-lastTime>.35){
        if(voices.size)discardShorts();
        chimes.quiet(true);
        lastTime=null;
      }
      return;
    }
    lastClock=now;
    if(wind?.retire&&now>=wind.retire&&!flying&&!parapet)endWind();
    const dt=lastTime===null?0:seconds-lastTime,jump=jumped;
    jumped=false;
    const cut=jump&&(radius>cityRadius||hypot(listener.x,listener.y)>cityRadius);
    // Seek and travel cuts must not replay bells crossed by a jump.
    chimes.update({listener,seconds:time,hour:view?.uniforms?.loftHour?.value,advancing,audible,cut:jump,parapet,dark});
    if(cut)leave();
    else if(dt>0&&dt<=.42)clock(lastTime,time);
    if(lastTime===null||dt<0||dt>.42||jump){
      resetEvents();
      journey(p,time,0,abs(speed),true);
      perspective(cut?.02:.061);
      lastPose=time;poseDirty=false;
    }else if(dt>0){
      journey(p,time,dt,abs(speed),false);
      passers(false);
      details(abs(speed));
      flows.events(time);
    }
    // During a paused inspection the listener can still look around.
    if(poseDirty&&(time-lastPose>=1/32||(dt===0&&moved&&!jump))){
      perspective(.049);
      lastPose=time;poseDirty=false;
    }else if((field||parapet||local||flying||gathering)&&time-lastAir>.167){
      breeze(.143);
      if(gathering)villageVoices(.143);
    }
    lastTime=time;
  }

  function quiet(){
    chimes.quiet(ctx?.state!=='running');
    audible=false;jumped=false;
    lastTime=null;
    if(!ctx||ctx.state==='closed')return;
    const at=ctx.currentTime;
    out.gain.cancelScheduledValues(at);
    if(ctx.state==='running'){
      tune(out.gain,0,at,.006);
      leave();
    }else{
      out.gain.setValueAtTime(0,at);
      discardShorts();
    }
    clearTimeout(suspendTimer);
    const current=ctx;
    suspendTimer=setTimeout(()=>{
      if(!audible&&current===ctx&&ctx.state==='running'){
        discardShorts();
        out.gain.setValueAtTime(0,ctx.currentTime);
        ctx.suspend().catch(()=>{});
      }
    },63);
  }
  function release(){
    chimes.detach();flows.detach();
    clearTimeout(suspendTimer);
    abortLoad();
    endWind();
    for(const b of beds)b.src.disconnect();
    beds.length=0;
    discardShorts();
    out?.disconnect();
    if(ctx){
      ctx.removeEventListener?.('statechange',onContextStateChange);
      if(ctx.state!=='closed')ctx.close().catch(()=>{});
    }
    ctx=controller=loading=bank=out=space=play=windBuffer=null;
  }
  async function enable(flag){
    if(disposed)return false;
    const want=!!flag;
    if(!want||document.hidden){
      version++;
      enabled=false;interrupted=false;
      cancelPendingWaiters();
      if(!bank)abortLoad();
      quiet();
      if(!bank&&ctx&&!loading)release();
      emitState(false,want&&document.hidden?'hidden':'muted');
      return false;
    }
    if(audible&&(!ctx?.state||ctx.state==='running'))return true;
    if(pendingEnable&&enabled)return pendingEnable;
    const token=++version;
    enabled=true;interrupted=false;
    clearTimeout(suspendTimer);
    const run=(async()=>{
      let cancelWait=null;
      const cancelled=new Promise(resolve=>{
        cancelWait=()=>resolve({cancelled:true});
        waitCancels.add(cancelWait);
      });
      try{
        if(ctx&&ctx.state==='closed')release();
        if(!ctx){
          const Audio=window.AudioContext||window.webkitAudioContext;
          if(!Audio)throw Error('AudioContext unavailable');
          ctx=new Audio({latencyHint:'interactive'});
          ctx.addEventListener?.('statechange',onContextStateChange);
          out=ctx.createGain();out.gain.value=0;
          out.connect(ctx.destination);
        }
        const activeCtx=ctx;
        // Unlock inside the click gesture, before starting any asynchronous I/O.
        const resumed=raceResume(activeCtx,resumeTimeoutMs);
        if(!bank&&!loading){
          controller=new AbortController();
          const localAbort=controller;
          const request=library(activeCtx,localAbort.signal,fetchTimeoutMs);
          request.then(data=>{
            if(!disposed&&ctx===activeCtx&&!localAbort.signal.aborted)bank=data;
          }).catch(()=>{}).finally(()=>{
            if(loading===request)loading=null;
            if(controller===localAbort)controller=null;
          });
          loading=request;
        }
        const loadPromise=bank?Promise.resolve(bank):loading;
        const work=Promise.all([
          resumed.catch(err=>{
            if(!bank&&controller)abortLoad();
            throw err;
          }),
          loadPromise
        ]).then(([,data])=>({cancelled:false,data}));
        work.catch(()=>{});
        const outcome=await Promise.race([work,cancelled]);
        if(outcome.cancelled||disposed||version!==token||!enabled||document.hidden)return false;
        const data=outcome.data;
        if(!data||ctx!==activeCtx||(activeCtx.state&&activeCtx.state!=='running')){
          throw makeAudioError('Audio context not running','NotAllowedError');
        }
        bank=data;
        if(!space){
          // Prepare the two small procedural buffers during initial unlock.
          // Never synthesize them inside an input or movement frame.
          space=stone(activeCtx,out);
          chimes.attach(activeCtx,out,space.inlet);
          windBuffer=windField(activeCtx);
          play=foley(activeCtx,bank,voice,place,slices);
          flows.attach(activeCtx,out,bank,windBuffer);
          startBeds();
        }
        setListener({x:listener.x,y:listener.y,eye:listener.z,yaw:listener.yaw,pitch:listener.pitch});
        perspective(0);
        out.gain.cancelScheduledValues(activeCtx.currentTime);
        tune(out.gain,.912,activeCtx.currentTime,.109);
        audible=true;interrupted=false;lastTime=null;lastClock=-1;poseDirty=false;
        emitState(true,'enabled');
        return true;
      }catch(e){
        if(version===token&&!disposed){
          enabled=audible=interrupted=false;
          if(!bank){
            abortLoad();
            release();
          }else{
            quiet();
          }
          const reason=classifyAudioError(e);
          emitState(false,reason);
          if(e?.name!=='AbortError')console.warn('Sound unavailable',e);
        }
        return false;
      }finally{
        if(cancelWait)waitCancels.delete(cancelWait);
        if(pendingEnable===run)pendingEnable=null;
      }
    })();
    pendingEnable=run;
    return run;
  }
  function visibility(){
    if(disposed)return;
    if(document.hidden){
      if(!bank&&(loading||controller||pendingEnable)){
        version++;enabled=false;interrupted=false;
        cancelPendingWaiters();abortLoad();quiet();
        if(!bank&&ctx)release();
        emitState(false,'hidden');
      }else if(enabled||audible){
        version++;cancelPendingWaiters();quiet();
      }
    }else if(autoResume&&enabled&&!audible){
      enable(true);
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;enabled=audible=interrupted=false;version++;
    cancelPendingWaiters();abortLoad();
    if(typeof document!=='undefined'){
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('pointerdown',wake,true);
      document.removeEventListener('keydown',wake,true);
    }
    release();chimes.dispose();
    village=gathering=terrain=local=view=rainTex=null;people=[];square=[];conversations=stalls;
  }
  if(typeof document!=='undefined'){
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('pointerdown',wake,true);
    document.addEventListener('keydown',wake,true);
  }
  return {enable,update,setScene,setRain,dispose,get state(){return currentStatus()}};
}
