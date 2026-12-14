// World atlas for the walking view. Locations are the spawn points used by
// the walker itself. Never start walking at the centre of a distant building.
import {trails,locateTrail,tourGuide,tourDirection,trailFromKey} from './itinerary-ramble.js';
import {steering} from './itinerary-drive.js';
import {controls} from './itinerary-ui.js';
import {roadNetwork,bearing} from './itinerary-route.js';
import {createSheet,inks} from './itinerary-sheet.js';

const $=id=>document.getElementById(id);
const {round,hypot,PI}=Math;
const metres=d=>d>=1000?(d/1000).toFixed(1)+' km':round(d)+' m';
const distance=(p,z)=>hypot(z.x-p.x,z.y-p.y);
const grouping={
 ramble:['小径'],
 west:['西','horunka','pond','grove','pass'],plain:['中央','plains','canyon'],
 east:['東','medai','lake','ruin'],north:['北','town','join','tower'],
 city:['街','gates','overview','depart','steps','orchard','pasture','garden','rest']
};
const order=['horunka','plains','medai','town','tower','pass','grove','pond','canyon','lake','ruin','join',
 'gates','overview','depart','steps','orchard','pasture','garden','rest'];
// Earlier entries retain their familiar sequence. New settlements follow in
// waypoint order even if their zoom-dependent map labels have high priority.
function side(z){
 const name=z.region==='plains'?'plain':z.region;
 if(Object.hasOwn(grouping,name))return name;
 return Object.keys(grouping).find(k=>grouping[k].includes(z.id))||'city';
}
const rank=z=>{const i=order.indexOf(z.id);return i<0?order.length:i};
const notes={
 horunka:'西の森に囲まれた村。木立の間を抜けて、家並みの続く道へ。',
 plains:'中央の街道から北を望むと、草原の向こうに地塁が見える。',
 medai:'東の街道に沿う村。先の分かれ道から湖の岸辺へ。',
 town:'三つの街道が合流した先の町。谷間から北の塔を見上げる。',
 tower:'坂を下ると、石敷きの前庭に羅針の円紋が現れる。大扉の左右には小さな扉が一つずつ。',
 pass:'西の森を北へ辿ると、岩山の麓に洞窟が見えてくる。',
 grove:'西の小道は森を縫って北の洞窟へと続く。',
 pond:'街の西の小さな湖。南を向けば、湖の向こうに雲海が広がる。',
 canyon:'東西に伸びる稜線の切れ目を、中央の街道が抜けていく。',
 lake:'メダイの東、湖に突き出た桟橋から島を望む。',
 ruin:'湖の西岸を北へ抜けると、街道沿いに石柱が現れる。',
 join:'森、平原、湖を通る三つの道がここで合流し、北へ向かう。',
 gates:'第一層の南端。回廊の先に時計塔の広場が開ける。',
 overview:'時計塔を囲む石畳の広場。北の大通りを辿ると草原へ出る。',
 depart:'時計塔の南。青緑の丸屋根を頂く公会堂を階段の前から望む。',
 steps:'南の城壁を歩く。「散策に戻る」で元の場所へ。',
 orchard:'木戸の先に果樹園と草原が広がる。振り返ると石橋の向こうに街の北門が見える。',
 pasture:'果樹園が途切れる場所。石垣に沿って北へ道が続く。',
 garden:'石垣が道に寄り添う、緩やかな曲がり角。',
 rest:'北に延びる街道。振り返ると果樹園と街が見える。',
 roadPoint:'地図で選んだ街道から歩き始める。'
};
export function createItinerary({p,places,roads,jump,open,notify,localMap,stopLocal,needRoad,leaveWall}){
 const {panel,hud,ribbon,play}=controls();
 const automatic=$('worldAuto');
 let auto=false,stuckAt=0,noStep=0,watchX=0,watchY=0;
 const main=[...places].sort((a,b)=>rank(a)-rank(b));
 const sorted=[...main,...trails];
 const still=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches;
 let stopIndex=-1;
 const list=$('worldList'),trace=$('worldTrace'),travel=$('worldJump');
 const arrow=hud.querySelector('svg'),range=$('wayRange'),paper=$('worldPaper');
 const network=roadNetwork(roads,places);
 let selected=null,path=null,aim=null,guide=null,anchorX=0,anchorY=0,stamp=0;
 const sheet=createSheet({paper,panel,p,places,side,network,select});
 let filter='',shown=main;
 const tabs=$('worldRegions');
 const buttons=sorted.map(z=>{
  const b=document.createElement('button'),key=side(z);
  b.dataset.place=z.id;
  b.dataset.region=key;
  b.setAttribute('aria-label',grouping[key][0]+'　'+z.title);
  if(z.note||notes[z.id])b.setAttribute('aria-description',z.note||notes[z.id]);
  b.innerHTML='<small aria-hidden="true"><em>'+grouping[key][0]+'</em></small>';
  b.append(document.createTextNode(z.title));
  b.style.setProperty('--road',inks[key]);
  b.onclick=()=>{
   if(z===selected)sheet.detail(z);
   else select(z,true);
  };
  if(!z.ramble)list.appendChild(b);
  else b.querySelector('em').textContent=z.area;
  return b;
 });
 function showRegion(key){
  if((filter==='ramble')!==(key==='ramble'))list.replaceChildren(...buttons.filter((b,i)=>!!sorted[i].ramble===(key==='ramble')));
  filter=key;shown=key?sorted.filter(z=>side(z)===key):main;
  for(const b of buttons)b.hidden=!!key&&b.dataset.region!==key;
  for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.region===key));
  list.scrollTop=list.scrollLeft=0;
  sheet.filter(key);
 }
 for(const [key,label] of [['','全て'],...Object.entries(grouping).map(([k,v])=>[k,v[0]])]){
  if(key&&!sorted.some(z=>side(z)===key))continue;
  const tab=document.createElement('button');
  tab.dataset.region=key;tab.textContent=label;
  tab.setAttribute('aria-pressed',String(!key));
  tab.setAttribute('aria-controls','worldList');
  tab.onclick=()=>{
   showRegion(key);
   if((key||selected?.ramble)&&!shown.includes(selected))select(shown[0],true);
   else buttons[sorted.indexOf(selected)]?.scrollIntoView({block:'nearest',inline:'nearest'});
  };
  tabs.appendChild(tab);
 }
 function select(z,focus=false){
  if(z?.ramble&&filter!=='ramble')showRegion('ramble');
  else if(z&&filter&&side(z)!==filter)showRegion('');
  const walk=z?.ramble;
  selected=z;path=walk?z:network.find(p,z);
  // A tap on the cloud deck or the open country must never move the
  // visitor to the previously selected village.
  travel.disabled=!z;
  $('worldDetailZoom').disabled=!z;
  $('worldChosen').textContent=z?z.title:'地名か街道を選択';
  $('worldNote').textContent=z?z.note||notes[z.id]||'':'地図上の地名や色のついた街道を選ぶと、そこから歩けます。';
  $('worldNote').scrollTop=0;
  const active=!!z&&aim===z,d=z?distance(p,z):0,here=d<1.6&&!p.fly&&!p.airborne&&!p.swim;
  $('worldDistance').textContent=!z?'':z.id==='steps'?'展望台':here?'現在地':
    path?'約 '+metres(path.d):'直線 '+metres(d);
  if(walk){
   const fromHere=active&&guide?guide.left:z.d;
   $('worldDistance').textContent=(active?'残り ':'')+metres(fromHere);
   $('worldNote').textContent=z.note+(active?'':'\n小径の入口から出発します。');
  }
  const walking=active&&auto;
  const approach=!walk&&!walking&&path&&needRoad?.();
  automatic.disabled=!walking&&(!path||!walk&&here);
  automatic.textContent=walking?'自動を停止':approach?'街道から歩く':'自動で進む';
  if(approach)$('worldNote').textContent+='\n自動歩行は近くの街道から始まります。';
  automatic.setAttribute('aria-pressed',String(walking));
  trace.textContent=active?'案内を終了':'道案内';
  trace.disabled=!active&&(!path||!walk&&here);
  trace.setAttribute('aria-pressed',String(active));
  automatic.title=walking?'自動歩行を停止　T':walk?'入口から小径を自動で歩く　T':'街道を自動で進む　T';
  if(walk){
   trace.disabled=automatic.disabled=false;
   trace.textContent=active?'案内を終了':'入口で案内';
   automatic.textContent=walking?'自動を停止':active?'自動で進む':'自動で散策';
  }
  travel.lastChild.textContent=walk?'入口へ移動':'ここから歩く';
  travel.title=walk?'入口へ移動して自由に歩く':'選んだ場所へ移動';
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(z===sorted[i])));
  const b=buttons[sorted.indexOf(z)];
  b?.scrollIntoView({block:'nearest',inline:'nearest'});
  sheet.select(z,path,focus);
 }
 function openMap(){
  open(panel);sheet.open();showRegion('');
  const choice=aim||selected||sorted[0];
  select(choice,!!choice.ramble);
  paper.focus({preventScroll:true});
 }
 const {min,max}=Math;
 function changeAuto(on){
  if(on&&aim&&needRoad?.()){
   // Flight and swimming are free exploration. Choose an actual road
   // sample before engaging the terrestrial navigator.
   const road=network.near([p.x,p.y]);
   if(aim.ramble)jump(aim,true);
   else if(road)jump({x:road.point[0],y:road.point[1],yaw:road.yaw,pitch:-.044},true);
   if(needRoad()){
    cancelWalk();
    notify(p.fly||p.airborne?'着地してから自動歩行を始めてください':p.swim>.1?'岸に上がってから自動歩行を始めてください':'歩ける道に戻ってからお試しください');
    return;
   }
   notify(aim.ramble?'小径の入口から歩きます':'近くの街道から歩きます');
   guide=null;
  }
  auto=Boolean(on&&aim);
  stuckAt=performance.now();noStep=0;watchX=p.x;watchY=p.y;
  play.setAttribute('aria-pressed',String(auto));
  play.setAttribute('aria-label',auto?'自動歩行を停止':'自動で進む');
  play.title=(auto?'自動歩行を停止':'自動で進む')+'　T';
  play.querySelector('span').textContent=auto?'停止':'自動で進む';
 }
 function cancelWalk(){if(auto)changeAuto(false)}
 function end(){
  cancelWalk();guide=aim=null;stopIndex=-1;ribbon.hidden=hud.hidden=true;
 }
 function arrival(){
  if(!aim)return true;
  if(p.fly||p.airborne||p.swim>.64||distance(p,aim)>=(auto?.66:1.55))return false;
  notify(aim.title+'に着きました');end();return true;
 }
 function refresh(){
  if(aim?.ramble){
   const near=locateTrail(p,aim);
   guide=tourGuide(p,aim,near);
   if(near.gap>3.2&&auto){cancelWalk();notify('小径から離れたので、自動歩行を止めました')}
   if(near.gap>18){end();notify('小径の案内を終えました');return false}
   if(guide.end<(auto?.146:1.18)){
    if(auto&&tourDirection(p,aim,guide,still))return true;
    const why=aim.home;
    end();notify(why,4800);return false;
   }
   if(near.gap<1.97&&stopIndex+1<aim.looks.length){
    const [i,,,hint]=aim.looks[stopIndex+1],a=aim.at[i];
    if(near.m>a-3.89){
     if(!auto&&near.m<a+.56)notify(hint,2200);
     stopIndex++;
    }
   }
   const text=metres(guide.left);
   if(range.textContent!==text)range.textContent=text;
   return true;
  }
  if(arrival())return false;
  const now=performance.now(),street=guide?.street;
  const moved=hypot(anchorX-p.x,anchorY-p.y);
  const corner=street&&guide.pts.length>2&&hypot(guide.pts[1][0]-p.x,guide.pts[1][1]-p.y)<.24;
  if(!guide||corner&&moved>.048||moved>(street?.32:1.12)||now-stamp>115&&moved>(street?.19:.72)){
   guide=network.find(p,aim);
   if(!guide||guide.pts.length<2){notify('案内を終了しました。地図から行き先を選べます。');end();return false}
   anchorX=p.x;anchorY=p.y;stamp=now;
   const text=metres(guide.d);
   if(range.textContent!==text)range.textContent=text;
  }
  return true;
 }
 function steer(){
  if(!auto||panel.open||!refresh()||!auto)return null;
  const now=performance.now();
  if(aim.ramble&&guide.end<.146){
   noStep=0;stuckAt=now;return tourDirection(p,aim,guide,still);
  }
  if(hypot(p.x-watchX,p.y-watchY)>.32){
   watchX=p.x;watchY=p.y;noStep=0;
  }else noStep+=max(0,min(now-stuckAt,200));
  stuckAt=now;
  if(noStep>2500){
   cancelWalk();
   notify('進めないため自動歩行を止めました');
   return null;
  }
  return aim.ramble?tourDirection(p,aim,guide,still):steering(p,guide);
 }
 function update(){
  if(!aim||p.fly||p.airborne||p.swim>.64||!refresh())return;
  const dir=aim.ramble?tourDirection(p,aim,guide,still,auto)?.yaw:auto?steering(p,guide)?.yaw:bearing(p,guide);
  if(dir!=null)arrow.style.transform='rotate('+(dir-p.yaw-PI/2)+'rad)';
 }
 function begin(move,quiet=false){
  if(!selected)return false;
  if(selected.ramble&&aim!==selected){
   if(!jump(selected,true)||distance(p,selected)>3.2){notify('小径の入口まで移動できませんでした');return false}
   end();
   if(!quiet)notify(selected.note,3100);
  }
  leaveWall?.();stopLocal?.();
  aim=selected;guide=null;
  $('wayGoal').textContent=aim.title;
  ribbon.hidden=hud.hidden=false;
  changeAuto(move);update();return true;
 }
 $('worldDetailZoom').onclick=()=>{if(selected)sheet.detail(selected)};
 $('worldClose').onclick=()=>panel.close();
 $('worldTown').onclick=()=>{panel.close();localMap()};
 hud.onclick=openMap;
 trace.onclick=()=>{
  panel.close();
  if(aim===selected){end();notify('案内を終了しました');return}
  begin(false);
 };
 automatic.onclick=()=>{
  panel.close();
  if(aim===selected&&auto){cancelWalk();return}
  begin(true);
 };
 play.onclick=()=>{if(aim)changeAuto(!auto);$('view')?.focus({preventScroll:true})};
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyT'||e.defaultPrevented||e.repeat||e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return;
  if(!aim||document.querySelector('dialog[open]')||$('hud').classList.contains('onWall'))return;
  changeAuto(!auto);e.preventDefault();
 });
 travel.onclick=()=>{if(selected&&jump(selected)){end();stopLocal?.();panel.close()}};
 panel.addEventListener('keydown',e=>{
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
  const key=e.key;
  if(e.code==='KeyT'){if(!e.repeat)automatic.click()}
  else if(e.code==='KeyM'){if(!e.repeat)panel.close()}
  else if(key==='ArrowDown'||key==='ArrowRight'||key==='ArrowUp'||key==='ArrowLeft'){
   const step=key==='ArrowDown'||key==='ArrowRight'?1:-1,n=shown.length;
   const index=shown.includes(selected)?shown.indexOf(selected):step>0?-1:0;
   if(n)select(shown[(index+step+n)%n],true);
   paper.focus({preventScroll:true});
  }else if(key==='Enter'&&(e.target===paper||list.contains(e.target)&&e.target.getAttribute('aria-pressed')==='true'))travel.click();
  else if(key==='+'||key==='=')$('worldPlus').click();
  else if(key==='-')$('worldMinus').click();
  else if(key==='0')$('worldFit').click();
  else return;
  e.preventDefault();e.stopPropagation();
 });
 function startTrail(id,quiet=false){
  const place=trailFromKey(id);if(!place)return false;
  selected=place;return begin(false,quiet);
 }
 return {openMap,update,end,steer,cancelWalk,startTrail};
}

