// The input events run independently of the drawing clock. One input wakes
// the next refresh straight away. When a frame is late, don't build a queue
// of catch-up renders, and never advance the simulation on a skipped refresh.
export function cadence(){
 let due=0,hz=0,last=0,quick=0,fastUntil=0,bias=0;
 function reset(){due=hz=last=quick=fastUntil=bias=0}
 function ready(now,rate){
  if(!rate){reset();return true}
  // Observe the browser callback cadence, including refreshes skipped
  // during the 20 Hz rest phase. A budgeted draw is not a refresh sample.
  const delta=now-last;
  quick=last&&delta>0&&delta<23?Math.min(5,quick+1):0;
  if(quick===5)fastUntil=now+8000;
  last=now;
  const period=1000/rate;
  // Keep a phase deadline, with room for timestamp rounding and scheduling
  // jitter. A late callback must not shift the following deadline so far
  // forwards that the next perfectly good screen refresh gets skipped.
  const lag=now-due;
  if(hz&&rate<=hz&&lag+period*.28<bias)return false;
  if(hz!==rate){due=now;bias=0}
  else if(lag>=period*.76){due=now-period*.21;bias=0}
  // Keep the target time independent of the error correction. Bounding
  // this correction prevents drift and keeps 120 Hz on alternate frames.
  else bias=Math.max(-period*.18,Math.min(period*.18,bias+(lag-bias)*.47));
  due+=period;hz=rate;
  return true;
 }
 return {ready,reset,get faster(){return last<fastUntil}};
}

// Only periods of continuous, user-driven motion are evidence about the
// handset's speed. Ignore loading, orientation changes and the 20 Hz rest
// clock. A single long frame (including a GC) never changes the image.
export function motionBudget(){
 let load=0,prior=false,atRest=0,relief=0,mode=60,longFrame=false;
 let trial=-1,unchanged=0,limited=false,stable=0;
 let pressure=0,probe=0,startingLoad=1,probeTime=0,probeSum=0,blocked=false;
 let raisedAt=-Infinity,wait=5600;
 let elapsed=0,n=0,late=0,double=0,worst=0,best=Infinity;
 // Only the latest moving frames, in RAM. No counter in the scene and
 // no idle frames mixed into the figure in the pause menu.
 const intervals=new Float32Array(180);
 let msTotal=0,cursor=0,count=0;
 function recent(){
  return msTotal>=950&&count>=6?Math.min(mode,Math.round(count*1000/msTotal)):0;
 }
 function begin(){n=late=double=elapsed=worst=0;best=Infinity}
 function endTrial(){trial=-1;unchanged=0}
 function endProbe(){probe=probeTime=probeSum=0}
 function calm(){
  pressure=0;blocked=false;wait=5600;raisedAt=-Infinity;endProbe();
 }
 function sample(now,dt,busy,cut=false,hz=60,faster=false){
  if(!busy||cut||mode!==hz){
   if(!busy&&prior)atRest=now;
   if(probe)load=startingLoad;
   if(trial>=0)load=trial;
   if(mode!==hz||!busy&&now-atRest>30000){load=0;limited=false;calm()}
   endTrial();endProbe();pressure=stable=0;
   mode=hz;prior=false;longFrame=false;relief=0;begin();return 0;
  }
  // Ignore a one-off tab/GC pause. Consecutive stalls during a gesture
  // need relief even if the frame rate has fallen below the sample window.
  if(dt>.32){
   if(longFrame){load=Math.min(3,load+1);endProbe()}
   longFrame=true;relief=0;begin();return load;
  }
  longFrame=false;
  if(!prior){prior=true;begin();return load}
  const ms=dt*1000,goal=1000/hz;
  msTotal+=ms-intervals[cursor];intervals[cursor]=ms;
  cursor=(cursor+1)%intervals.length;
  count=Math.min(intervals.length,count+1);
  elapsed+=ms;n++;late+=Number(ms>goal*1.27);
  double+=Number(Math.abs(ms-1000/30)<5.7);
  best=Math.min(best,ms);worst=Math.max(worst,ms);
  if(elapsed<425||n<6)return load;
  const average=(elapsed-worst)/(n-1);
  // A compositor delivering every second refresh can look exactly like
  // a system-wide 30 Hz cap. Only probe it after observing faster refreshes.
  // Revert an unhelpful trial once, then wait for real recovery.
  // A 30 Hz browser may have clock jitter or miss one or two callbacks.
  // Do not mistake that for evidence that another smaller grid would help.
  const fixed30=hz===60&&best>26&&double>=n-2&&n>=10&&average<36;
  const over=late>=n*.24&&average>goal*1.18;
  // A slow frame every ten presentations is still visible. Require at
  // least two missed refreshes per window, repeated over several windows.
  // A regular 45/48 Hz clock and a single pause don't qualify.
  const skips=hz===60&&best<goal*1.2&&worst>goal*1.58&&
   late>=2&&elapsed>n*goal*1.07;
  pressure=skips?pressure+elapsed:0;
  // A return to full detail can instantly put the compositor back at
  // half rate. Back off just as we do for irregular missed refreshes.
  if(now-raisedAt<2100&&(fixed30||over||pressure>800)){
   wait=Math.min(35000,wait*2);raisedAt=-Infinity;
   load=Math.min(3,load+1);pressure=relief=0;endTrial();endProbe();begin();return load;
  }
  if(raisedAt!==-Infinity&&now-raisedAt>=2100){
   wait=5600;raisedAt=-Infinity;
  }
  if(fixed30){
   stable=pressure=relief=0;
   if(probe){trial=startingLoad;endProbe()}
   if(!load)load=1;
   else if(trial>=0||faster&&!limited&&load<3){
    if(trial<0)trial=load;
    if(load<3)load++;
    else unchanged+=elapsed;
    if(unchanged>=800){load=trial;limited=true;endTrial()}
   }
   begin();return load;
  }
  endTrial();
  stable=average<goal*1.24?stable+elapsed:0;
  if(stable>1200)limited=false;
  const smooth=average<goal*1.075&&late<=1;
  if(probe){
   // If using fewer pixels has no measurable benefit, restore the
   // original grid and don't keep retrying under the same conditions.
   probeTime+=elapsed;probeSum+=average*elapsed;
   if(smooth||average>goal*1.85)endProbe();
   else if(probeTime>=800){
    if(probeSum/probeTime>=probe*.93){
     if(load===2&&skips){
      load=3;probeSum=probeTime=0;
     }else{load=startingLoad;blocked=true;endProbe()}
    }else endProbe();
   }
   pressure=relief=0;begin();return load;
  }
  if(over||pressure>800){
   const ceiling=average>Math.max(35,goal*1.38)?3:average>goal*1.42?2:1;
   if(load>0&&load<3&&skips&&average<=goal*1.85){
    if(!blocked&&(pressure>=1200||load<ceiling)){
     startingLoad=load;probe=average;load++;
    }
   }else if(load<ceiling){
    // A sample window may straddle the transition from 60 to 30 Hz.
    if(hz===60&&faster&&!limited&&load===1&&worst<=36)trial=load;
    load++;
   }
   relief=0;
  }else if(smooth){
   relief+=elapsed;
   if(relief>1600)blocked=false;
   if(load>0&&relief>wait){
    raisedAt=now;load--;relief=0;
   }
  }else relief=0;
  begin();return load;
 }
 return {sample,recent,reset(){
  prior=longFrame=limited=false;relief=load=stable=0;begin();endTrial();calm();msTotal=count=cursor=0;intervals.fill(0);
 }};
}
