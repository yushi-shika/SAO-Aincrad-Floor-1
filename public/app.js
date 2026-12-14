'use strict';
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function icon(id){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[id]||icons.MapPin)+'</svg>'}
all('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i));
const maps=Object.keys(PLATES), logKeys=maps.map(m=>PLATES[m][3]), boxes={field:[0,0,2400,3433],city1:[442,70,385,555],h1:[475,90,360,500],t1:[355,100,590,485]};
const labels=[['はじまりの街',1562,3330],['ホルンカ',596,2002],['トールバーナ',646,905],['旅立ちの平原',1970,2975],['巨石の森',1130,2610],['猪ヶ丘',1650,1910],['大湿原',1025,1320],['エルファ迷宮山',802,237]];
const tones={'街':'#f7d18a','自然':'#99efd0','施設':'#f9f2dc','名所':'#ffcf78','映像':'#8ef4e5','歩行点':'#8ef4e5'};
const settings={marks:true,names:true,roads:true,shots:true};
const mobile=()=>innerWidth<=760, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), art=m=>'assets/'+PLATES[m][2]+'.webp';
const ext=(title,url,cls='')=>'<a rel="noopener noreferrer" target="_blank" class="'+cls+'" href="'+esc(url)+'">'+title+'</a>';
const source=k=>ext(esc(DB.links[k][0])+' ↗',DB.links[k][1]);
function time(t){let n=Math.floor(t);return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n<3600?1:0).map(x=>String(x).padStart(2,'0')).join(':')}
let page,base,log,box,points,filtered,items=[],filter,selected,closed,refs=[],limit,z=1,cx,cy,frame,raf,toastId;
function getPoints(){
 if(!log)return SPOTS[page].map(p=>({id:p[0],title:p[1],x:p[2],y:p[3],symbol:p[4],cat:p[5],info:p[7],minor:!!p[11],major:p[9]||p[0]==='w4'||p[0].endsWith('1')&&p[0].length===2,p}));
 return DB.records.filter(r=>r[7]===page&&r[8]).map(r=>{
 const k=r[0][0]==='K',auto=r[0].includes('@');
 return {id:r[0],title:k?r[2].split('｜').pop().trim():(DB.areas[r[1]]||DB.trails[r[10]][1])+' '+time(r[6]),x:r[8][0],y:r[8][1],symbol:k?'MapPin':'Play',cat:k?'名所':auto?'歩行点':'映像',info:r[2],r,minor:auto}
 }).sort((a,b)=>['名所','映像','歩行点'].indexOf(a.cat)-['名所','映像','歩行点'].indexOf(b.cat))
}
function setPage(name,id,push=true){
 page=[...maps,...logKeys].includes(name)?name:'world';log=logKeys.includes(page);base=log?maps[logKeys.indexOf(page)]:page;
 box=log?boxes[page]:[0,0,990,990];selected=null;filter='すべて';$('search').value='';$('pop').hidden=true;
 points=getPoints();closed=mobile();$('heading').textContent=log?'探索記録':page==='world'?'地点一覧':PLATES[page][0];
 $('search').placeholder=log?'地名・記録を検索':'地名・施設を検索';
 const active=log?'log':page==='world'?'world':'townMenu';
 all('#views button').forEach(e=>{e.classList.toggle('on',e.dataset.action===active);e.setAttribute('aria-pressed',String(e.dataset.action===active))});
 $('subnav').innerHTML=page==='world'?'':'<div>'+maps.slice(log?0:1).map(m=>'<button data-page="'+(log?PLATES[m][3]:m)+'" class="'+(m===base?'on':'')+'">'+(m==='world'?'広域':PLATES[m][0])+'</button>').join('')+'</div>';
 $('key').innerHTML=(log?[['MapPin','名所'],['Play','撮影位置'],['Route','歩行経路']]:[['Castle','街'],['Landmark','施設'],['Trees','自然']]).map(([i,v])=>'<span>'+icon(i)+v+'</span>').join('');
 $('edition').innerHTML=(log?'EoA・映像から推定':'非公式・復元図')+icon('Info');
 $('plate').className=log?'survey':page==='world'?'round':'town';$('paint').style.backgroundImage=log?'none':'url('+art(page)+')';
 $('paint').innerHTML=log?survey():'';
 $('paths').innerHTML=svg(log?Object.values(DB.trails).filter(t=>t[0]===page).map(t=>t[2].map(d=>path(d,'#072627',5)+path(d,'#80f2da',2.2)).join('')).join(''):(ROADS[page]||[]).map(d=>path(d,'#2f19049c',4)+path(d,'#ffe5a7',2,'stroke-dasharray="5 5"')).join(''));
 $('paths').hidden=!settings.roads;
 panel();refresh();fit();if(id&&points.find(p=>p.id===id))selectPoint(id,false);if(push)address()
}
function svg(s){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.join(' ')+'" aria-hidden="true">'+s+'</svg>'}
function path(d,c,w,attrs=''){return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" '+attrs+'/>'}
function survey(){
 const fill=(d,color,stroke)=>'<path d="'+d+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="1" fill-rule="evenodd" vector-effect="non-scaling-stroke"/>';
 if(page==='field')return svg(DB.field.map((d,i)=>fill(d,['#174549','#26605c','#3b7060','#64826b','#86916b','#a69c70'][i],i?'#b4e0b633':'#d5f3da88')).join('')+fill(DB.lines,'#efce8b','#dfbf7761'));
 const [a,b]=DB.cities[page];return svg(fill(a,'#356865','#b8dfca')+fill(b,'#163940','#b5cfab99'))
}
function refresh(){
 const cats=log?['すべて','名所','映像','歩行点']:['すべて','街','施設','自然'];
 $('filters').innerHTML=cats.map(c=>'<button data-filter="'+c+'" class="'+(c===filter?'on':'')+'">'+c+'</button>').join('');
 const q=$('search').value.trim().toLowerCase();
 filtered=points.filter(p=>(filter==='すべて'||p.cat===filter)&&[p.title,p.info,p.id,p.r?.[5]].join(' ').toLowerCase().includes(q));
 $('number').textContent=filtered.length;
 $('list').innerHTML=filtered.map(p=>{
 const thumb=log?'<span class="stub" style="color:'+tones[p.cat]+'">'+icon(p.symbol)+'</span>':'<span class="thumb" style="background-image:url('+art(p.p[9]||page)+');'+(p.p[9]?'':'background-size:225px auto;background-position:'+(27-p.x*225/990)+'px '+(22-p.y*225/990)+'px')+'"></span>';
 const sub=log?(p.cat==='名所'?p.info.split('｜')[0]:p.cat+' ・ '+p.r[5]):p.cat+(p.p[9]?' ・ 市街図あり':'');
 return '<button class="row" data-id="'+p.id+'">'+thumb+'<span><strong>'+esc(p.title)+'</strong><small>'+esc(sub)+'</small></span>'+icon('ChevronRight')+'</button>'
 }).join('')||'<p class="empty">一致する地点がありません。</p>';$('list').scrollTop=0;markers()
}
function markers(){
 const live=filtered.includes(selected)||!selected?filtered:[selected,...filtered];
 $('pins').innerHTML=(page==='field'?labels.map(([n])=>'<span class="region">'+n+'</span>').join(''):'')+live.map(p=>'<button data-id="'+p.id+'" aria-label="'+esc(p.title)+'" class="mapPin '+(p.major?'major ':'')+(log?'dot ':'')+(log&&p.cat!=='名所'?'way ':'')+(p===selected?'active':'')+'" style="--tone:'+tones[p.cat]+'"><span class="glyph">'+(log?'':icon(p.symbol))+'</span><span class="pinname">'+esc(p.title)+'</span></button>').join('');
 items=all('#pins button').map((el,i)=>({el,p:live[i],label:el.lastElementChild}));if(frame)draw()
}
function geometry(){
 const w=innerWidth,h=innerHeight,m=mobile(),l=m||closed?0:$('panel').getBoundingClientRect().right+14;
 const t=(m?116:78)+(page==='world'?0:42),b=m?(closed?68:$('panel').offsetHeight+18):48,r=m?0:78;
 const s=Math.max(.03,Math.min((w-l-r-(m?28:28))/box[2],Math.max(100,h-t-b-16)/box[3]));
 frame={x:l+(w-l-r)/2,y:t+(h-b-t)/2,s,t,b,l,r}
}
function fit(){z=1;cx=box[0]+box[2]/2;cy=box[1]+box[3]/2;geometry();draw()}
const X=x=>frame.x+(x-cx)*frame.s*z,Y=y=>frame.y+(y-cy)*frame.s*z;
function draw(){
 const s=frame.s*z;
 Object.assign($('plate').style,{width:box[2]*s+'px',height:box[3]*s+'px',transform:'translate3d('+X(box[0])+'px,'+Y(box[1])+'px,0)'});
 $('scale').textContent=Math.round(z*100)+'%';
 const occupied=[],overlap=(x,y,w,h)=>occupied.some(([a,b,c,d])=>Math.abs(a-x)<w+c&&Math.abs(b-y)<h+d);
 const pos=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px'};
 if(page==='field')all('.region').forEach((el,i)=>{const [n,a,b]=labels[i],x=X(a),y=Y(b);pos(el,x,y);el.hidden=!settings.names||y<frame.t||overlap(x,y,n.length*6,10);if(!el.hidden)occupied.push([x,y,n.length*6,10])});
 const regions=occupied.splice(0);
 const pending=[],small=innerWidth<=760,focus=filter!=='すべて'||$('search').value.trim();
 for(const it of items.slice().sort((a,b)=>Number(b.p===selected)-Number(a.p===selected))){
 const {p,el}=it,x=X(p.x),y=Y(p.y),sel=selected===p,rad=log?(p.cat==='名所'?7:4):p.major?(small?17:22):(small?13:17);
 const omit=!settings.marks||y<frame.t-22||x<-95||x>innerWidth+95||y<-40||y>innerHeight+40||(!log&&p.minor&&z<1.5&&!focus)||(log&&p.cat!=='名所'&&(!settings.shots||p.minor&&z<2&&!focus))||overlap(x,y,rad,rad);
 el.hidden=!sel&&omit;if(el.hidden)continue;
 pos(el,x,y);occupied.push([x,y,rad,rad]);pending.push([it,x,y,rad]);
 }
 occupied.push(...regions);
 for(const [{p,label},x,y,rad] of pending){
 const w=p.title.length*(small?6.25:8)+3,dy=rad+(small?15:20),dx=rad+w+6;
 const positions=[[0,dy],[dx,0],[-dx,0],[0,-dy]];
 let place=positions.find(([a,b])=>x+a>w&&x+a<innerWidth-w&&y+b>frame.t-7&&y+b<innerHeight-16&&!overlap(x+a,y+b,w,10));
 label.style.display=!settings.names||log&&(p.cat!=='名所'||page==='field'&&z<1.8)||!place?'none':'';
 const [a,b]=place||positions[0];
 label.style.left='calc(50% + '+a+'px)';label.style.top='calc(50% + '+b+'px)';
 if(!label.style.display)occupied.push([x+a,y+b,w,10])
 }
}
function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
function zoom(f,x=frame.x,y=frame.y){const prev=z;z=clamp(prev*f,.65,log?15:5);cx+=(x-frame.x)*(1/prev-1/z)/frame.s;cy+=(y-frame.y)*(1/prev-1/z)/frame.s;bound();schedule()}
function bound(){cx=clamp(cx,box[0],box[0]+box[2]);cy=clamp(cy,box[1],box[1]+box[3])}
function panel(){
 document.body.classList.toggle('closed',closed);document.body.classList.toggle('reading',!!selected);
 $('detail').hidden=!selected;$('browse').hidden=!!selected;
 $('openList').lastElementChild.textContent=selected?selected.title:log?'探索記録':'地点一覧';
 geometry()
}
function address(){
 const hash='#'+page+(selected?'/'+selected.id:'');
 if(location.hash!==hash)history.pushState(null,'',hash);
 document.title=(selected?selected.title:log?'探索記録 ・ '+PLATES[base][0]:PLATES[base][0])+' ｜ AINCRAD ATLAS'
}
function selectPoint(id,push=true){
 items.forEach(t=>t.el.classList.remove('hover'));
 const p=points.find(a=>a.id===id);if(!p)return;
 selected=p;closed=false;limit=6;const r=p.r,a=p.p;
 let content='<div class="detTop"><button data-action="back">'+icon('ArrowLeft')+'一覧へ</button><div><button aria-label="地点リンクをコピー" data-action="share">'+icon('Link')+'</button><button aria-label="詳細を閉じる" data-action="hide">'+icon('X')+'</button></div></div>';
 if(!log){
 const m=a[9]||page;
 const bg=a[9]?'':('background-size:595px auto;background-position:'+clamp(150-p.x*.601,-291,0)+'px '+clamp(76-p.y*.601,-443,0)+'px');
 content+='<div class="hero" style="background-image:url('+art(m)+');'+bg+'"><span>復元イラスト</span></div><div class="copy"><div class="over">'+PLATES[page][0]+'　／　'+p.cat+'</div><h2>'+p.title+'</h2><p>'+a[7]+'</p><p class="note">'+a[8]+'</p>';
 if(a[9])content+='<button class="cta" data-page="'+a[9]+'">'+icon('Map')+'市街図を開く'+icon('ChevronRight')+'</button>';
 const trail={w1:'entry',w2:'horunka',w3:'town',w4:'tower',w5:'lake',w6:'canyon',
  w8:'grove',w9:'plains',w10:'medai',w13:'bridge',w14:'canyon',
  s1:'entry',s3:'market',s4:'bridge',s5:'fountain',s7:'gallery',s9:'clock',s11:'market'}[p.id];
 if(trail)content+='<a class="cta" href="/walk/#'+trail+'">'+icon('Footprints')+({entry:'時計塔の街',tower:'塔の入口までの道',canyon:'地塁の街道',lake:'湖の桟橋',grove:'西の森',bridge:'北の石橋',clock:'時計塔の広場',market:'青果市場',gallery:'北西の回廊',fountain:'噴水のほとり'}[trail]||esc(p.title))+'を歩く　3D'+icon('ChevronRight')+'</a>';
 const keys=a[6].split(' ');refs=DB.records.filter(v=>keys.includes(v[1])&&!v[0].includes('@'));
 content+='<div class="links">'+(a[10]?source(a[10]):'')+'<button data-page="'+PLATES[m][3]+'">'+icon('Footprints')+'ゲームの探索記録</button></div>';
 }else{
 content+='<div class="copy"><div class="over">ECHOES OF AINCRAD　／　'+p.cat+'</div><h2>'+esc(p.title)+'</h2><p>'+esc(p.info)+'</p><p class="note">'+esc(r[9]||'映像のミニマップから自動推定。位置には誤差があります。')+'</p>'+ext(icon(r[6]!=null?'Play':'ExternalLink')+(r[6]!=null?time(r[6])+' から映像を見る':'攻略記事で確認する'),r[4],'cta')+'<p class="note">'+esc(r[5])+'</p><div class="links"><button data-page="'+base+'">'+icon('Map')+'復元図へ</button></div>';
 const distance=v=>Math.hypot(v[8][0]-p.x,v[8][1]-p.y);
 refs=points.map(t=>t.r).filter(v=>v!==r&&v[6]!=null&&!v[0].includes('@')).sort((a,b)=>distance(a)-distance(b)).slice(0,6);
 }
 $('detail').innerHTML=content+(refs.length?'<h3>'+(log?'近くで撮影された映像':'関連資料　'+refs.length+' 件')+'</h3><div id="refs"></div>':'')+'</div>';
 renderRefs();$('detail').scrollTop=0;panel();
 const outside=X(p.x)<frame.l+60||X(p.x)>innerWidth-frame.r-46||Y(p.y)<frame.t+24||Y(p.y)>innerHeight-frame.b-54;
 if(mobile()||outside||p.minor||log){z=Math.max(z,log?(page==='field'?3:2):1.7);cx=p.x;cy=p.y}
 markers();if(push)address()
}
function renderRefs(){
 if(!$('refs'))return;
 $('refs').innerHTML=refs.slice(0,limit).map(r=>ext('<span>'+icon(r[6]!=null?'Play':'ExternalLink')+esc(r[3])+' ・ '+esc(r[5])+'<small>'+(r[6]!=null?time(r[6]):'↗')+'</small></span>'+esc(r[2]),r[4],'ref')).join('')+(limit<refs.length?'<button id="more" data-action="more">さらに表示'+icon('ChevronDown')+'</button>':'')
}
function about(){
 $('about').innerHTML='<button class="plain" aria-label="閉じる" data-action="dismiss">'+icon('X')+'</button><div class="over">AINCRAD ATLAS　／　01</div><h2>地図と資料について</h2><p>『ソードアート・オンライン』のアインクラッド第一層を巡る、非公式の景観資料集です。地図をドラッグで移動し、ピンチやホイールで拡大できます。地点のリンクは詳細上部からコピーできます。</p><h3>広域図と市街図</h3><p>原作の方角や景観描写を手がかりに、画像生成を使って描いた想像図です。街の大きさ、建物の配置、道筋や距離には創作を含みます。点線は散策の一例です。</p><div class="links">'+['north','west','mill','lab','sample','movie','tv','village','wiki','fan'].map(source).join('')+'</div><h3>探索記録</h3><p>ゲーム『Echoes of Aincrad』の攻略地図とプレイ映像内のミニマップをもとに、地形や街区を簡略化しました。金の点は攻略記事の名所、緑の線と点は映像から推定した経路とカメラ位置です。拡大すると自動照合した歩行点が現れます。離れた線の間は未確認です。</p><div class="links">'+['game','wl','pair','if','if2'].map(source).join('')+'</div><p>個々の資料は各地点から掲載元で確認できます。作品・映像の権利は各権利者に帰属します。アイコンは '+ext('Lucide','icons-license.txt')+' を使用しています。</p>';
 $('about').showModal()
}
function pop(type){
 const e=$('pop');if(!e.hidden&&e.dataset.kind===type){e.hidden=true;return}
 e.hidden=false;e.dataset.kind=type;e.className=type==='layers'?'right':'center';
 e.innerHTML=type==='layers'?'<h3>表示設定</h3>'+Object.entries({marks:'地点のピン',names:'地名',roads:log?'歩行経路':'散策路',...(log?{shots:'映像と歩行点'}:{})}).map(([k,t])=>'<label><input type="checkbox" data-setting="'+k+'" '+(settings[k]?'checked':'')+'>'+t+'</label>').join(''):maps.slice(1).map(m=>'<button class="row" data-page="'+m+'"><span class="thumb" style="background-image:url('+art(m)+')"></span><span><strong>'+PLATES[m][0]+'</strong><small>'+SPOTS[m].length+' 地点</small></span>'+icon('ChevronRight')+'</button>').join('')
}
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,2400)}
function back(hide){selected=null;closed=hide;panel();markers();if(mobile())fit();address()}
const actions={
 world:()=>setPage('world'),townMenu:()=>pop('townMenu'),log:()=>setPage(PLATES[base][3]),layers:()=>pop('layers'),info:about,dismiss:()=>$('about').close(),
 show:()=>{closed=false;panel();draw()},hide:()=>back(true),back:()=>back(false),zoomIn:()=>zoom(1.4),zoomOut:()=>zoom(1/1.4),fit,
 more:()=>{limit+=10;renderRefs()},share:async()=>{try{await navigator.clipboard.writeText(location.href);toast('地点リンクをコピーしました')}catch{prompt('地点リンク',location.href)}}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button'),a=b?.dataset.action;
 if(!e.target.closest('#pop')&&!['layers','townMenu'].includes(a))$('pop').hidden=true;
 if(!b)return;
 if(b.dataset.page)setPage(b.dataset.page);
 else if(b.dataset.id)selectPoint(b.dataset.id);
 else if(b.dataset.filter){filter=b.dataset.filter;refresh()}
 else if(actions[a])actions[a]()
});
$('pop').onchange=e=>{let k=e.target.dataset.setting;if(k){settings[k]=e.target.checked;$('paths').hidden=!settings.roads;draw()}};
$('search').oninput=refresh;
$('list').onmouseover=e=>{const id=e.target.closest('button')?.dataset.id;items.forEach(t=>t.el.classList.toggle('hover',t.p.id===id))};
$('list').onmouseleave=()=>items.forEach(t=>t.el.classList.remove('hover'));
window.addEventListener('keydown',e=>{
 if($('about').open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){if(!$('pop').hidden)$('pop').hidden=true;else if(e.target===$('search')){$('search').value='';refresh();$('search').blur()}else back(mobile()||!selected);return}
 if(e.target===$('search'))return;
 if(e.key==='/'){e.preventDefault();back(false);$('search').focus()}
 if(['+','='].includes(e.key))zoom(1.4);if(e.key==='-')zoom(1/1.4);if(e.key==='0')fit();
 if(e.key.startsWith('Arrow')){const d=55/(z*frame.s);cx+=d*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));cy+=d*((e.key==='ArrowDown')-(e.key==='ArrowUp'));bound();schedule()}
});
const board=$('board'),pointers=new Map();
let dragged=false,startX,startY;
board.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-160,160)*.0035),e.clientX,e.clientY)},{passive:false});
board.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;$('pop').hidden=true;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===1){dragged=false;startX=e.clientX;startY=e.clientY}else dragged=true;
});
const gap=()=>{const [a,b]=Array.from(pointers.values());return b?Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])):1};
window.addEventListener('pointermove',e=>{
 const prev=pointers.get(e.pointerId);if(!prev)return;
 if(!dragged&&Math.hypot(e.clientX-startX,e.clientY-startY)<5)return;
 dragged=true;board.classList.add('dragging');
 const dist=gap(),n=pointers.size;pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(n===2){const [a,b]=Array.from(pointers.values());zoom(gap()/dist,(a[0]+b[0])/2,(a[1]+b[1])/2)}
 cx-=(e.clientX-prev[0])/(frame.s*z*n);cy-=(e.clientY-prev[1])/(frame.s*z*n);bound();schedule()
});
for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,e=>{pointers.delete(e.pointerId);if(!pointers.size)board.classList.remove('dragging')});
board.addEventListener('click',e=>{if(dragged&&e.detail)e.stopPropagation()},true);
let wasMobile=mobile();
window.addEventListener('resize',()=>{if(wasMobile!==mobile()){wasMobile=mobile();closed=mobile()&&!selected;panel()}geometry();schedule()});
function loadHash(){const [m,id]=location.hash.slice(1).split('/');setPage(m,id,false);document.title=(selected?.title||PLATES[base][0])+' ｜ AINCRAD ATLAS'}
window.addEventListener('hashchange',loadHash);
loadHash();
