// Procedural WebAudio time-of-day chimes for the two surveyed clock towers.
// Synthesized purely from damped modal oscillators (zero external audio files,
// zero AudioBuffer allocations). World coordinates: metres, +Y north, +Z up.
import {tower as centralBell, strikes as filmStrikes} from './soundbank.js';
import {centres} from './district-centres.js';

const {PI, cos, sin, exp, pow, min, max, abs, hypot, floor} = Math;
const TAU = 2 * PI;
const SPEED_OF_SOUND = 343;

const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x));
function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}

// Northern trade-hall clock tower (worldgen/villages/landmarks.py clockhouse):
// frame t = s.at(-36, 7).shift(5.4, 0) relative to town square centre,
// dial at base 15 + 23.48 = 38.48 m, open belfry bell chamber at 15 + 28.5 = 43.5 m.
const NORTH_BELL = Object.freeze([
  +(centres.town[0] - 31.30706).toFixed(5),
  +(centres.town[1] + 1.89474).toFixed(5),
  43.5
]);

// Modal tables: [frequencyRatio, amplitude, attackSeconds, decaySeconds].
// Central tower ratios align with the main bronze modes of chime.mp3
// (174.4, 269.6, 363.05, 624.8, 946.7, 1312.4 Hz) plus natural doublet beating.
// decaySeconds is the -56 dB ring time (matching real cast-bronze sustain).
const CITY_MODES = Object.freeze([
  [0.500, 0.22, 0.032, 7.2],
  [0.961, 0.42, 0.016, 6.6],
  [0.965, 0.21, 0.019, 6.2],
  [1.192, 0.17, 0.012, 4.9],
  [1.485, 0.18, 0.009, 4.1],
  [2.000, 0.40, 0.005, 3.8],
  [2.006, 0.20, 0.006, 3.4],
  [2.515, 0.11, 0.004, 2.3],
  [3.442, 0.12, 0.003, 1.55],
  [5.216, 0.06, 0.002, 0.62],
  [7.231, 0.03, 0.0015, 0.16]
]);

// Northern trade-hall bell: larger 3.59 m bronze profile -> deeper, dignified
// minor-third civic bell tuning (prime ~155.6 Hz, nominal ~311.4 Hz).
const NORTH_MODES = Object.freeze([
  [0.500, 0.19, 0.034, 7.6],
  [1.000, 0.44, 0.017, 7.0],
  [1.004, 0.22, 0.020, 6.5],
  [1.194, 0.18, 0.013, 5.2],
  [1.502, 0.16, 0.009, 4.3],
  [2.001, 0.39, 0.005, 4.0],
  [2.007, 0.19, 0.006, 3.6],
  [2.512, 0.11, 0.004, 2.4],
  [3.004, 0.11, 0.003, 1.65],
  [4.008, 0.06, 0.002, 0.68],
  [5.420, 0.03, 0.0015, 0.18]
]);

export const clockTowers = Object.freeze([
  Object.freeze({
    id: 'city',
    name: '中央の時計塔',
    point: Object.freeze([centralBell[0], centralBell[1], centralBell[2]]),
    fullReach: 350,
    reach: 545,
    refDistance: 46,
    gain: 0.24,
    baseHz: 181.5,
    halfRatio: 1.4983,
    strokeInterval: 2.35,
    modes: CITY_MODES
  }),
  Object.freeze({
    id: 'north',
    name: '北都の大時計',
    point: NORTH_BELL,
    fullReach: 240,
    reach: 480,
    refDistance: 42,
    gain: 0.24,
    baseHz: 155.6,
    halfRatio: 1.3348,
    strokeInterval: 2.52,
    modes: NORTH_MODES
  })
]);

function tune(param, value, time, fade = 0.055) {
  if (!Number.isFinite(value)) return;
  if (fade === 0) param.setValueAtTime(value, time);
  else param.setTargetAtTime(value, time, fade);
}

function wrapHour(hour) {
  return ((hour % 24) + 24) % 24;
}

function nightFromHour(h) {
  const evening = smooth(20.5, 22.0, h);
  const morning = 1 - smooth(5.0, 6.5, h);
  return max(evening, morning);
}

function bearing(listener, point) {
  const lx = listener.x;
  const ly = listener.y;
  const lz = listener.z ?? listener.eye ?? 1.62;
  const yaw = listener.yaw ?? 0;
  const pitch = listener.pitch ?? 0;
  const rightX = cos(yaw);
  const rightY = -sin(yaw);
  const forwardXY = cos(pitch);
  const forwardZ = sin(pitch);
  const dx = point[0] - lx;
  const dy = point[1] - ly;
  const dz = point[2] - lz;
  const d = max(0.12, hypot(dx, dy, dz));
  const side = (rightX * dx + rightY * dy) / d;
  const front = ((-rightY * dx + rightX * dy) * forwardXY + forwardZ * dz) / d;
  return {d, side, back: smooth(0.16, -0.91, front)};
}

function spatialFor(tower, listener, dark, parapet, masterGain) {
  const {d, side, back} = bearing(listener, tower.point);
  const far = parapet && tower.id === 'city' ? tower.reach * 1.15 : tower.reach;
  const keep = smooth(far, tower.fullReach, d);
  if (keep <= 0) return {d, gain: 0, pan: 0, hz: 900, audible: false};
  const night = clamp(dark);
  const distGain = 1 / pow(1 + (d / tower.refDistance) ** 2, 0.46);
  const gain = masterGain * tower.gain * distGain * (1 - 0.113 * back) * (1 - 0.28 * night) * keep;
  const pan = clamp(0.64 * side, -0.96, 0.96);
  const hz = (620 + 4400 * exp(-d / 95)) * (1 - 0.42 * back) * (1 - 0.16 * night);
  return {d, gain, pan, hz, audible: gain > 1e-5};
}

function isFilmTollNear(seconds) {
  if (!Number.isFinite(seconds) || !filmStrikes?.length) return false;
  const first = filmStrikes[0];
  const last = filmStrikes[filmStrikes.length - 1];
  const cycle = floor((seconds - first + 6) / 900);
  const start = cycle * 900 + first;
  const end = cycle * 900 + last;
  return seconds >= start - 6 && seconds <= end + 12;
}

// A tower is well outside the other tower's acoustic radius. One filtered
// source per stroke gives its moving listener exactly one set of pan, air
// absorption and distance controls, independent of the number of partials.
export function clockPlayer(options={}){
  const towers=options.towers||clockTowers,voices=new Set(),recent=new Map();
  const ceiling=options.maxDt??.42,sendLevel=options.reverbSend??.22;
  const project=(t,p,d,w)=>spatialFor(t,p,d,w,options.masterGain??1);
  let ctx,out,stone,dead=false,hour,prev,last=-1,steps=0,span=0,slot=-1,at=-Infinity;
  let ear,dusk=0,wall=false;

  function release(v){
    if(!voices.delete(v))return;
    v.end.onended=null;
    for(const node of v.nodes)node.disconnect();
  }
  function stop(v,hard){
    const now=ctx.currentTime;
    hard=hard||ctx.state!=='running'||v.start>now+.012;
    if(v.fade&&!hard)return;
    if(!hard){
      v.fade=true;
      v.amp.cancelScheduledValues(now);
      tune(v.amp,0,now,.008);
    }
    for(const o of v.osc)o.stop(now+(hard?0:.048));
    if(hard)release(v);
  }
  function steer(v,s,k){
    if(!s.audible){stop(v,false);return}
    const now=ctx.currentTime;
    tune(v.amp,s.gain*v.level,now,k);
    tune(v.pan,s.pan,now,.7*k);
    tune(v.tone,min(s.hz,ctx.sampleRate*.45),now,k);
  }
  function strike(t,s,start,level,pitch,decay){
    const eq=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),amp=ctx.createGain();
    const v={t,start,level,amp:amp.gain,pan:pan.pan,tone:eq.frequency,
      nodes:[eq,pan,amp],osc:[],until:start};
    eq.type='lowpass';eq.Q.value=-3;
    steer(v,s,0);
    eq.connect(pan).connect(amp).connect(out);
    if(stone&&sendLevel>0){
      const send=ctx.createGain();
      send.gain.value=sendLevel;
      amp.connect(send).connect(stone);
      v.nodes.push(send);
    }
    let j=0;
    for(const [ratio,a,rise,tail] of t.modes){
      const hz=t.baseHz*ratio*pitch,begin=start+(j++%4)*.00055;
      if(hz>=.46*ctx.sampleRate)continue;
      const peak=begin+rise,end=peak+max(.08,decay*tail);
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.setValueAtTime(hz,begin);
      g.gain.setValueAtTime(0,begin);
      g.gain.linearRampToValueAtTime(a,peak);
      g.gain.exponentialRampToValueAtTime(.0015*a,end);
      g.gain.linearRampToValueAtTime(0,end+.055);
      o.connect(g).connect(eq);
      o.start(begin);o.stop(end+.06);
      v.nodes.push(o,g);v.osc.push(o);
      if(end+.06>v.until){v.until=end+.06;v.end=o}
    }
    voices.add(v);
    if(!v.end){release(v);return false}
    v.end.onended=()=>release(v);
    return true;
  }
  function ring(t,kind,p=ear,d=dusk,w=wall,offset=0){
    if(!out||ctx.state!=='running'||!ctx.createOscillator)return null;
    const s=project(t,p,d,w);
    if(!s.audible)return null;
    const half=kind==='half',large=kind==='cardinal';
    const levels=half?[.56]:large?[1,.92,.82]:[1,.86];
    const start=ctx.currentTime+offset+s.d/SPEED_OF_SOUND;
    let n=0;
    for(const level of levels){
      if(voices.size>=(options.maxVoices??4))break;
      const pitch=half?t.halfRatio:[1,.9994,1.0005][n];
      if(!strike(t,s,start+t.strokeInterval*n,level,pitch,half?.68:large?1:.94))break;
      n++;
    }
    return n?{t,kind,s,n,level:levels[0]}:null;
  }

  function reset(fade=false){
    if(fade)for(const v of voices)stop(v,false);
    hour=prev=null;steps=span=0;
  }
  function quiet(immediate=false){
    for(const v of voices)stop(v,immediate);
    last=-1;reset();
  }
  function detach(){
    quiet(true);
    ctx=out=stone=ear=null;
  }
  function attach(audio,destination,send){
    if(dead)return false;
    if(ctx!==audio)detach();
    ctx=audio;out=destination;stone=send;
    last=-1;reset();
    return !!(ctx&&out);
  }
  function dispose(){dead=true;detach();recent.clear()}

  // Use both clocks. A time slider, a camera cut or a sleeping tab must
  // never pay out the half-hours the visitor skipped.
  function update(a){
    if(dead||!a||!out)return null;
    const {seconds,listener,advancing}=a,now=ctx.currentTime,elapsed=now-last;
    if(a.audible===false||globalThis.document?.hidden||ctx.state!=='running'){
      quiet(ctx.state!=='running');return null;
    }
    if(last>=0&&(elapsed<0||elapsed>ceiling||(!elapsed&&prev!=null&&seconds-prev>.35)))quiet(true);
    if(!elapsed)return null;
    last=now;
    if(a.cut||!listener||!Number.isFinite(listener.x+listener.y)){
      reset(true);return null;
    }
    const valid=Number.isFinite(a.hour)&&Number.isFinite(seconds);
    const h=valid?wrapHour(a.hour):0;
    ear=listener;wall=!!a.parapet;
    dusk=Number.isFinite(a.dark)?clamp(a.dark):nightFromHour(h);
    for(const v of voices){
      if(now>v.until+.12)release(v);
      else if(!v.fade)steer(v,project(v.t,ear,dusk,wall),.049);
    }
    if(!valid){reset();return null}
    const old=hour,dt=seconds-prev,dh=wrapHour(h-old),rate=60*dh/dt;
    prev=seconds;hour=h;
    if(old==null||advancing===false||dt<=0||dt>ceiling||dh>(options.maxHourStep??.012)||
       rate<(options.minRate??.05)||rate>(options.maxRate??2.5)){
      steps=span=0;return null;
    }
    span+=dt;
    if(++steps<(options.minStreak??2)||span<(options.minContinuousSeconds??.08))return null;
    const index=floor(h*2);
    if(index===floor(old*2)||index===slot&&seconds-at<20||
       index%2&&options.halfHour===false)return null;
    const kind=index%2?'half':index%12?'hour':'cardinal';
    let hits=null;
    for(const t of towers){
      if(seconds-(recent.get(t)??-Infinity)<(options.cooldownSeconds??8))continue;
      if(t.id==='city'&&options.avoidFilmToll!==false&&(a.filmTollActive||isFilmTollNear(seconds)))continue;
      const hit=ring(t,kind);
      if(!hit)continue;
      recent.set(t,seconds);slot=index;at=seconds;
      (hits??=[]).push({...hit,index});
    }
    return hits;
  }
  return {attach,detach,quiet,dispose,reset,update,ring,project,towers,
    get activeCount(){return voices.size},get disposed(){return dead},get listener(){return ear}};
}

// Test and audition facade. Keep the report conversion and the direct
// audition button out of the shipped walk. Both exercise the same player.
export function clockChimes(options){
  const p=clockPlayer(options),find=id=>p.towers.find(t=>t.id===id);
  function report({t,s,kind,n,index,level}){
    return {tower:t.id,name:t.name,kind,strokes:n,distance:+s.d.toFixed(2),
      delay:+(s.d/SPEED_OF_SOUND).toFixed(4),gain:+(s.gain*level).toFixed(5),
      pan:+s.pan.toFixed(4),hz:Math.round(s.hz),
      ...(index==null?{}:{hour:floor(index/2),minute:index%2*30})};
  }
  return Object.assign(Object.create(p),{
    update(a){return p.update(a)?.map(report)??null},
    notifyTimeChange:p.reset,
    spatial(id,listener,d=0,w=false){return find(id)?p.project(find(id),listener,d,w):null},
    audition(id='city',kind='hour',listener,opts={}){
      const t=find(id)??p.towers[0];
      const ear=listener||p.listener||{x:t.point[0],y:t.point[1]+28,z:1.62,yaw:PI,pitch:.25};
      const hit=p.ring(t,kind,ear,opts.dark,opts.parapet,max(0,opts.offset??0));
      return hit&&report(hit);
    }
  });
}
