// Optional, local comparison of two walking presets. The simulation clock,
// viewpoints and FOV are identical in each pair, even on a 30 Hz display.
import {landmarks,ground} from './traverse.js';
import {cadence,motionBudget} from './cadence.js';

const presets=['通常','動き優先'];
const seconds=4;
export const visits=[
 ['entry',0,4.26,-.137,.186,0,0,3],
 ['roses',-3.25,0,.109,-.035,.119,0,13],
 ['fountain',-2.84,.522,-.123,.021,.178,-.032,23]
].map(([id,a,b,pan,turn,angle,tilt,start])=>({
 site:landmarks.find(v=>v.id===id),a,b,pan,turn,angle,tilt,start
}));
// Reverse which setting goes first for the heaviest close-up.
export const route=[[0,0],[0,1],[1,1],[1,0],[2,0],[2,1]];
export function poseAt(p,take,u){
 const {site,a,b,pan,turn,angle,tilt}=visits[take];
 const f=u*u*(3-2*u),s=a+(b-a)*(.52*u+.48*f);
 p.x=site.x+s*Math.sin(site.yaw);p.y=site.y+s*Math.cos(site.yaw);
 p.yaw=site.yaw+pan+(turn-pan)*f;p.pitch=site.pitch+angle+(tilt-angle)*f;
 p.eye=1.62+ground(p.x,p.y);p.fov=54;
 return p;
}
function stats(v){
 const total=v.reduce((a,b)=>a+b,0);
 const fps=Math.min(60,v.length*1000/total);
 const missed=v.reduce((s,n)=>s+(n>25),0)/v.length;
 const sorted=v.slice().sort((a,b)=>a-b);
 const pct=q=>sorted[Math.ceil(q*sorted.length)-1];
 return {fps,missed,p95:pct(.95),median:pct(.5),frames:v.length};
}
export function compare(takes){
 if(takes.length!==route.length||takes.some(v=>v.length<10||v.some(t=>!Number.isFinite(t)||t<=0||t>900)||v.reduce((a,b)=>a+b,0)<2350))return null;
 const result=presets.map((name,mode)=>{
  const groups=visits.map((v,i)=>{
   const parts=takes[route.findIndex(([k,m])=>k===i&&m===mode)];
   return {site:v.site.title,parts,...stats(parts)};
  });
  return {name,groups,...stats(groups.flatMap(g=>g.parts))};
 });
 const [a,b]=result;
 const delta=b.fps-a.fps,drop=a.missed-b.missed;
 const stable30=result.every(q=>Math.abs(q.fps-30)<1.1&&q.median>30&&q.p95<37);
 // Avoid favouring a preset because of one rare hitch or a cold view.
 function better(x,y){
  const wins=x.groups.filter((v,i)=>v.fps>y.groups[i].fps+1.2||v.missed<y.groups[i].missed-.035).length;
  const gain=x.fps-y.fps,miss=y.missed-x.missed;
  return !stable30&&wins>=2&&(gain>=2.25&&miss>=-.018||gain>=-.4&&miss>=.05);
 }
 const motion=better(b,a),normal=better(a,b);
 const similar=Math.abs(delta)<2.25&&Math.abs(drop)<.05;
 const title=stable30?'どちらも約30 fps':motion?'動き優先がおすすめ':
    similar?'滑らかさに大きな差はありません':normal?'通常がおすすめ':'場所によって差があります';
 return {result,title,recommend:motion?1:similar||normal?0:-1,stable30};
}
export function measurePass(take,mode,render){
 const clk=cadence(),budget=motionBudget(),p={};
 const samples=[];
 let start=null,last,done=false;
 return now=>{
  if(done)return samples;
  if(!clk.ready(now,60))return null;
  const cut=start===null;
  if(cut){start=last=now}
  const progress=(now-start)/(seconds*1000);
  const dt=now-last;
  if(!cut&&dt>900){done=true;return []}
  // Ignore the cut, initial shader and upload work, and the first
  // motion sample. Count only draw intervals inside the same route.
  if(last-start>=520&&dt>0)samples.push(dt);
  last=now;
  if(progress>=1){done=true;return samples}
  const automatic=budget.sample(now,cut?1/60:dt/1000,true,cut,60,clk.faster);
  render(poseAt(p,take,progress),visits[take].start+progress*seconds,mode?Math.max(2,automatic):automatic,cut);
  return null;
 };
}

const label=n=>n.toFixed(1);
const percentage=s=>label(s.missed*100)+'%';
function asText(guide,canvas){
 const lines=['雨上がりの広場　移動テスト',guide.title,'出力 '+canvas.width+' × '+canvas.height+' px　目標 60 fps'];
 for(const item of guide.result){
  lines.push(item.name+'　平均 '+label(item.fps)+' fps　25 ms超 '+percentage(item)+'　95％点 '+label(item.p95)+' ms');
  lines.push(...item.groups.map(g=>'  '+g.site+'　'+label(g.fps)+' fps　25 ms超 '+percentage(g)));
 }
 lines.push('各区間の冒頭を除いた描画間隔の計測値です。');
 return lines.join('\n');
}
// No server API or persistent storage. Create the UI only for an explicit
// diagnostic link, before enabling game input or the normal frame loop.
export function checkWalk(engine,canvas,redraw){
 return new Promise((resolve,reject)=>{
  const dlg=document.createElement('dialog');
  dlg.id='walkCheck';dlg.setAttribute('aria-labelledby','checkTitle');
  dlg.innerHTML=`<div class="checkCard">
   <div class="checkMeta"><span>歩行テスト</span><span id="checkSize"></span></div>
   <h2 id="checkTitle">この端末で歩き比べる</h2>
   <div id="checkIntro"><p>広場の入口、バラの花壇、噴水の縁を「通常」と「動き優先」で歩き、滑らかさを比べます。測定中は視点が自動で動きます。</p>
    <p>結果はこの画面だけに表示します。保存済みの設定は変わりません。</p>
    <div class="checkPair"><button class="recommend" id="checkStart" autofocus>約24秒で測る</button><button id="checkSkip">測らずに歩く</button></div>
   </div>
   <div id="checkReport" hidden>
    <div class="checkStats"></div>
    <p id="checkNote"></p>
    <div class="checkPair"><button id="walkBasic">通常で歩く</button><button id="walkLight">動き優先で歩く</button></div>
    <div class="checkEnd"><span>今回だけ適用</span><button id="again">もう一度</button><button id="copyCheck">結果をコピー</button></div>
   </div>
  </div>
  <div id="checkHud" hidden><div><span id="checkName" role="status"></span><b></b></div><button id="checkCancel">中止</button></div>`;
  document.body.appendChild(dlg);
  const $=s=>dlg.querySelector('#'+s);
  const title=$('checkTitle'),intro=$('checkIntro'),report=$('checkReport'),row=dlg.querySelector('.checkStats'),hud=$('checkHud');
  let frame=0,current=-1,pass=null,data=[],done=false,summary='';
  const size=()=>[canvas.clientWidth,canvas.clientHeight,devicePixelRatio].join('/');
  let viewport=size();
  function numbers(){
   $('checkSize').textContent='出力 '+canvas.width+' × '+canvas.height+' px　目標 60 fps';
  }
  function schedule(){
   if(current>=0&&!done)frame=requestAnimationFrame(run);
  }
  function cancel(){
   if(frame)cancelAnimationFrame(frame);
   frame=0;pass=null;current=-1;
  }
  function show(which,heading){
   const active=which===hud;
   dlg.classList.toggle('measuring',active);
   dlg.setAttribute('aria-labelledby',active?'checkName':'checkTitle');
   hud.hidden=!active;intro.hidden=which!==intro;report.hidden=which!==report;
   if(!active)title.textContent=heading;
   dlg.scrollTop=dlg.querySelector('.checkCard').scrollTop=0;
  }
  function finish(value,error){
   if(done)return;
   done=true;cancel();
   document.removeEventListener('visibilitychange',pause);
   window.removeEventListener('resize',resized);
   if(dlg.open)dlg.close();
   dlg.remove();
   if(error)reject(error);
   else resolve(value);
  }
  function reset(message){
   cancel();show(intro,message);$('checkStart').textContent='もう一度測る';
   $('checkStart').focus({preventScroll:true});
  }
  function pause(){
   if(document.hidden&&current>=0)reset('画面を離れたため測定を中止しました');
  }
  function resized(){
   if(done)return;
   const next=size();
   if(next===viewport)return;
   viewport=next;
   if(current>=0)reset('画面サイズが変わりました');
   try{
    engine.resize(0);redraw?.();
    // A completed comparison retains the original output size.
    if(report.hidden)numbers();
   }catch(e){finish(null,e)}
  }
  function completed(){
   cancel();
   const verdict=compare(data);
   if(!verdict){reset('測定が中断されました');return}
   summary=asText(verdict,canvas);
   row.replaceChildren();
   for(const item of verdict.result){
    const col=document.createElement('div');
    col.innerHTML='<span></span><strong></strong><small></small>';
    const [name,n,lag]=col.children;
    name.textContent=item.name;
    n.textContent=label(item.fps)+' fps';
    lag.textContent=verdict.stable30?'1コマ平均　'+label(1000/item.fps)+' ms':'25 ms超　'+percentage(item);
    row.appendChild(col);
   }
   $('checkNote').textContent=verdict.stable30?
    '省電力設定やブラウザの制限でも約30 fpsになることがあります。':
    '移動中の平均です。25 msを超えた割合が低いほど滑らかです。';
   $('walkBasic').classList.toggle('recommend',verdict.recommend!==1);
   $('walkLight').classList.toggle('recommend',verdict.recommend===1);
   $('copyCheck').textContent='結果をコピー';
   $('copyCheck').hidden=!navigator.clipboard?.writeText;
   show(report,verdict.title);
   $(verdict.recommend===1?'walkLight':'walkBasic').focus({preventScroll:true});
  }
  function render(p,time,load,cut){
   engine.draw(p,0,{time,walk:true,movement:true,cut,load});
  }
  function prepare(){
   const [k,mode]=route[current];
   const name=visits[k].site.title;
   $('checkName').textContent=(current+1)+' / '+route.length+'　'+name+'　'+presets[mode];
   hud.querySelector('b').style.transform='scaleX('+((current+1)/route.length)+')';
   pass=measurePass(k,mode,render);
  }
  function run(now){
   if(done||current<0)return;
   try{
    if(document.hidden){pause();return}
    const result=pass(now);
    if(result){
     if(!result.length){reset('測定が中断されました');return}
     data.push(result);
     if(++current===route.length){completed();return}
     prepare();
    }
    schedule();
   }catch(e){finish(null,e)}
  }
  function begin(){
   if(done||current>=0)return;
   numbers();data=[];summary='';current=0;
   prepare();show(hud);
   $('checkCancel').focus({preventScroll:true});
   schedule();
  }
  $('checkStart').onclick=$('again').onclick=begin;
  $('checkSkip').onclick=()=>finish('skip');
  $('walkBasic').onclick=()=>finish('normal');
  $('walkLight').onclick=()=>finish('motion');
  $('checkCancel').onclick=()=>reset('測定を中止しました');
  $('copyCheck').onclick=async()=>{
   try{await navigator.clipboard.writeText(summary);$('copyCheck').textContent='コピーしました'}
   catch{$('copyCheck').textContent='コピーできません'}
  };
  dlg.oncancel=e=>{
   e.preventDefault();
   if(current>=0)reset('測定を中止しました');
   else finish('skip');
  };
  dlg.onclose=()=>finish(null);
  window.addEventListener('resize',resized);
  document.addEventListener('visibilitychange',pause);
  numbers();dlg.showModal();
 });
}

