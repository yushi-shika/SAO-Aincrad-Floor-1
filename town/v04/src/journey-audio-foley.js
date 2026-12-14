// A few clusters of damped, slightly rising bubble resonances. Large cavities
// dominate the attack, smaller ones break later. One mono buffer source per
// cluster, never an oscillator or a graph per bubble. Build once on opt-in.
const rate=24000,period=.36,variants=5;
function foam(ctx){
  const n=period*rate,audio=ctx.createBuffer(1,n*variants,rate);
  const samples=audio.getChannelData(0);
  let seed=71687;
  const draw=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let k=0;k<variants;k++){
    const base=k*n;
    for(let j=0;j<105;j++){
      const before=draw()**1.83,start=Math.floor(before*n*.73);
      const f=183+before*814+draw()**2.08*2180;
      const phase=2*Math.PI*f/rate,decay=rate*(.0026+2.21/f);
      let re=(.051+.14*draw())*(1-.76*before)/(1+f*.00043),im=0;
      // Rotate a damped phasor and its step instead of evaluating sin
      // and exp hundreds of thousands of times at the first waterline.
      const climb=.046*phase/decay,fall=Math.exp(-1/decay);
      const c=Math.cos(climb),s=Math.sin(climb);
      let a=fall*Math.cos(phase+climb*.5),b=fall*Math.sin(phase+climb*.5);
      const length=Math.min(n-start,6*decay);
      for(let i=0;i<length;i++){
        samples[base+start+i]+=Math.min(1,i/17)*im;
        const x=re*a-im*b,u=a*c-b*s;
        im=im*a+re*b;re=x;b=b*c+a*s;a=u;
      }
    }
    let peak=0;
    for(let i=base;i<base+n;i++)peak=Math.max(peak,Math.abs(samples[i]));
    for(let i=base;i<base+n;i++)samples[i]*=.51/peak;
  }
  return {audio,delay:0};
}

// Use the bank's guarded slices. The previous shore, the speaker control,
// device interruption and scene disposal all act on these same short voices.
const settings={
  splash:['basin',94],pull:['basin',123],spray:['basin',832],foam:['foam',65],
  push:['detail',243],lift:['detail',273],draft:['garden',114]
};
export function foley(ctx,bank,voice,place,slices){
  let last=-1;
  bank.foam=foam(ctx);
  return (kind,speed,level,side,cut,seconds,wait=0,endPan)=>{
    const [key,hp]=settings[kind],start=ctx.currentTime+wait;
    let offset,span=seconds*speed;
    if(key==='foam'){
      last=(last+1+Math.floor(Math.random()*(variants-1)))%variants;
      offset=last*period;span=period;
    }else if(key==='detail'){
      offset=slices.linen[0][0]+(kind==='push'?.043:.322)+.026*Math.random();
    }else offset=.31+Math.random()*(bank[key].duration-.62-span);
    const v=voice(key,false,speed,offset,key==='detail',hp);
    v.personal=true;
    place(v,level,side,cut,0);
    const envelope=v.envelope.gain;
    if(key==='foam')envelope.setValueAtTime(1,start);
    else{
      const set=(at,val)=>envelope.linearRampToValueAtTime(val,start+at*seconds);
      envelope.setValueAtTime(0,start);
      if(kind==='splash'){
        set(.031,.79);set(.087,1);set(.242,.57);
        set(.44,.49+.24*Math.random());set(.67,.258);
      }else if(kind==='pull'){
        // A hand presses through the surface, then rolls the water back.
        set(.038,.51);set(.113,.92);set(.251,.63);
        set(.42,.722+.211*Math.random());set(.619,.386);
      }else if(kind==='spray'){
        set(.084,1);set(.236,.43);set(.42,.81);set(.66,.26);
      }else{
        set(.096,.62);set(.28,1);set(.59,.47);
      }
      set(.87,.072);set(1,0);
      v.pan.pan.linearRampToValueAtTime(endPan??side*(key==='basin'?1.38:-.62),start+seconds*.84);
    }
    v.src.start(start,offset+bank[key].delay,span);
  };
}
