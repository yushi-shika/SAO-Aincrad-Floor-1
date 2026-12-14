import {localPoint} from './screen.js';
import {landmarks,plan,free,orchardRoute} from './traverse.js';
import {directions,advanceLine} from './directions.js';
import {read} from './plates.js';
import {chartPlan} from './chartplan.js';
const $=id=>document.getElementById(id);
const {hypot,max,min,round,abs,atan2,PI}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const xy=([x,y])=>({x,y});
const lengthOf=arr=>arr?.slice(1).reduce((s,a,i)=>s+hypot(a[0]-arr[i][0],a[1]-arr[i][1]),0)??Infinity;
const pad=n=>String(n+1).padStart(2,'0');
const parchment='#e7ddc6',graphite='#23403d',amber='#bc5631';
const [overview]=chartPlan.regions;
const [,,,west,north,width,height]=overview;
const east=west+width,south=north-height;
// A numbered pin is a place to stand. Feature names anchor to real masonry,
// even where a safe viewpoint is some distance away from the building.
const sights={
 tower:[0,0,'時計塔'], hall:[0,-106,'南の公会堂'],
 north:[0,143,'北のアーチ'], orchard:[0,334.61,'果樹園の木戸']
};
const northGate=[0,309.311,'城壁の北門'];
const southWall=[-102,-168.5,'南の城壁'];
const viewTitles={tower:'塔を望む場所',hall:'公会堂を望む場所',north:'アーチの手前',orchard:'木戸の手前'};
// Field notes describe the view *from* each pin. These are deliberately
// separate from the precise feature positions and the player's area name.
const notes={
 entry:'回廊の柱が途切れると、正面に時計塔が現れる。',
 tower:'文字盤を見上げる人の足元で、四つの水盤が塔を囲む。',
 fountain:'塔の北西の水盤。石の縁まで水面の光が届く。',
 market:'広場の西側。昼は日よけの下に果物が並び、夜更けには店先に幕が下りる。',
 roses:'広場の南東、回廊の手前にバラが咲く。',
 gallery:'柱の間を歩くと、西の市場が見え隠れする。',
 hall:'青緑の丸屋根の公会堂。その裏手の南壁を越えると雲海が広がる。',
 west:'店先の看板を東へたどると、時計塔の広場に戻る。',
 east:'西を向くと、軒を連ねる店の間から時計塔がのぞく。',
 north:'大通りのアーチをくぐり、石橋へ。城壁の北門はさらに先。',
 bridge:'並木の間を渡る石橋。正面に城壁の北門が見える。',
 orchard:'石の門の先に木戸が開く。ここから石畳が土の道に変わる。',
 meadow:'果樹の列が途切れ、二本の轍が草原を北へ延びる。',
 wayside:'石垣に木の柵がはまる。道を挟んだ向かいに小さな風見。',
 rise:'旅人の休憩所でひと息。道しるべの先に街の北門が見える。'
};
const [endX,endY]=orchardRoute.at(-1);
const roadEnd=[endX,endY,'三街道の分岐へ'];
function stroke(c,points,colour,width,closed=false,fill=null){
 if(!points?.length)return;
 c.beginPath();c.moveTo(...points[0]);
 for(let j=1;j<points.length;++j)c.lineTo(...points[j]);
 if(closed)c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}
 if(width){c.strokeStyle=colour;c.lineWidth=width;c.stroke()}
}
export function mapView(p,{open,jump,notify,time,stopRegional}){
 const element=$('map'),canvas=$('paper'),c=canvas.getContext('2d',{alpha:false});
 const note=document.createElement('p');
 note.id='mapNote';note.hidden=true;
 note.setAttribute('aria-live','polite');
 $('itinerary').insertBefore(note,$('trace').parentElement);
 let w=0,h=0,scale=1,cx=0,cy=0,limit=.75,bg,loading=false,manual=false;
 let plate=null,preview=null,pending=0;
 let destination=null,selection=landmarks[1],route,markers=[],names=[];
 let anchor={x:Infinity,y:Infinity},lastQuery=0,line=null,finalMetres=0;
 let active=null,travel=0,stretch=0;const touches=new Map();
 const screen=(x,y)=>[w/2+(x-cx)*scale,h/2+(cy-y)*scale];
 const world=([x,y])=>({x:(x-w*.5)/scale+cx,y:(h*.5-y)/scale+cy});
 const location=e=>localPoint(e,canvas);
 function reflow(){
  scale=clamp(scale,limit,19);
  // Keep a little mounting paper available at the edge, but never allow
  // the last turn of the road to disappear against an obsolete pan limit.
  const rx=min(width/2,w*.43/scale),ry=min(height/2,h*.43/scale);
  cx=clamp(cx,west+rx,east-rx);cy=clamp(cy,south+ry,north-ry);
  if(!pending)pending=requestAnimationFrame(()=>{pending=0;paint()});
 }
 function zoom(factor,pt=[w*.5,h*.5],from=pt){
  const focus=world(from);scale=clamp(scale*factor,limit,19);
  const after=world(pt);cx+=focus.x-after.x;cy+=focus.y-after.y;manual=true;reflow();
 }
 function align(){
  let el=buttons[landmarks.findIndex(v=>v===selection)];if(!el)return;
  el.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function fit(){
  manual=true;cx=(west+east)/2;cy=(south+north)/2;scale=limit;reflow();
 }
 function size(reset=false){
  if(!inUse())return;
  w=canvas.clientWidth;h=canvas.clientHeight;
  const dpr=min(devicePixelRatio||1,4,Math.sqrt(8e6/max(1,w*h)));
  if(canvas.width!==round(w*dpr))canvas.width=round(w*dpr);
  if(canvas.height!==round(h*dpr))canvas.height=round(h*dpr);
  c.setTransform(canvas.width/max(1,w),0,0,canvas.height/max(1,h),0,0);
  limit=max(.015,min(w/width,h/height));
  if(reset){
   manual=false;
   let left=min(p.x,selection.x),right=max(p.x,selection.x);
   let bottom=min(p.y,selection.y),top=max(p.y,selection.y);
   const include=([x,y])=>{
    left=min(left,x);right=max(right,x);bottom=min(bottom,y);top=max(top,y);
   };
   const sight=sights[selection.id];
   if(sight)include(sight);
   if(route)route.forEach(include);
   cx=(left+right)/2;cy=(bottom+top)/2;
   // Frame every detour as well as the selected pin and the walking arrow.
   // Short approach views deliberately include both sides of the gate.
   const approach=bottom>210;
   const span=approach?81:143;
   const marginX=min(74,w*.18),marginY=min(59,h*.17);
   scale=min(w/span,h/span,(w-2*marginX)/max(1,right-left),
             (h-2*marginY)/max(1,top-bottom));
  }
  reflow();align();
 }
 function disc(x,y,r,fill,edge=null,width=1){
  c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=fill;c.fill();
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
 }
 function draft(){
  stroke(c,plan.outline.map(pt=>screen(...pt)),'#9e8964',1,true,'#f6edd7');
  for(const t of plan.obstacles)stroke(c,t.points.map(pt=>screen(...pt)),'#907754',1,true,t.kind==='garden'?'#889e78':'#a89c7c');
  for(const o of plan.circles)if(o.kind!=='person')disc(...screen(o.x,o.y),max(.7,scale*o.r),o.kind==='tree'?'#74835f':'#998a6e');
 }
 const scaleMetres=()=>[1,2,5,10,20,50,100,200,500].find(n=>n*scale>=min(w<480?46:52,w*.145))||500;
 function reference(){
  const x=w-41,y=50;
  c.save();c.translate(x,y);c.lineJoin='round';
  c.shadowColor='#f8f1dc';c.shadowBlur=6;c.shadowOffsetY=0;
  c.textAlign='center';c.font='bold 13px Georgia';c.fillStyle=graphite;
  c.fillText('N',0,-21);
  stroke(c,[[-13,0],[13,0]],graphite,1);
  stroke(c,[[0,-16],[4,0],[0,15],[-4,0]],graphite,1,true,'#fff4d8');
  stroke(c,[[0,-16],[4,0],[-4,0]],graphite,1,true,graphite);c.restore();
  const metres=scaleMetres();
  $('scale').textContent=metres+' m';$('scale').style.width=round(metres*scale)+'px';
 }
 function paint(){
  if(pending){cancelAnimationFrame(pending);pending=0}
  if(!inUse()||!w||!h)return;
  c.save();c.fillStyle=parchment;c.fillRect(0,0,w,h);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(bg){
   // The general sheet and the walking strips use identical metre axes.
   // Leave a 2 m overlap clear at their edges, away from any possible pin.
   for(const [sx,sy,ppm,x,y,dx,dy] of chartPlan.regions){
    const fine=ppm!==overview[2];
    if(fine&&scale*canvas.width/w<1.78)continue;
    const m=fine?2:0, u=(dx-m*2),v=(dy-m*2);
    const [a,b]=screen(x+m,y-m);
    if(a>=w||b>=h||a+u*scale<=0||b+v*scale<=0)continue;
    c.drawImage(bg,sx+m*ppm,sy+m*ppm,ppm*u,ppm*v,a,b,u*scale,v*scale);
   }
  }else if(preview)c.drawImage(preview,...screen(west,north),width*scale,height*scale);
  else draft();
  c.lineCap='round';c.lineJoin='round';
  if(scale>1.32){
   c.setLineDash([2,4]);
   stroke(c,plan.outline.map(point=>screen(...point)),'#87663c91',1.08,true);
   c.setLineDash([]);
  }
  if(scale>1.6){
   const stop=[screen(endX-3.25,endY),screen(endX+3.25,endY)];
   stroke(c,stop,'#fff2d3',3.8);
   c.setLineDash([3,2.5]);stroke(c,stop,'#79583a',1.75);c.setLineDash([]);
  }
  if(route){
   const poly=route.map(pt=>screen(...pt));
   stroke(c,poly,'#fff5d9ed',6);
   stroke(c,poly,amber,3.1);
   c.setLineDash([1,13]);stroke(c,poly,'#fcead0',1.6);c.setLineDash([]);
  }
  const labels=landmarks.map((z,i)=>({z,i,pt:screen(z.x,z.y)}));
  if(!selection.denied&&!landmarks.includes(selection))labels.push({z:selection,i:-1,pt:screen(selection.x,selection.y)});
  const base=screen(p.x,p.y);
  // Reserve controls, the scale bar, and the current arrow before deciding
  // which of the nearby pins or annotations have room for a full label.
  const placed=[],overlap=(x,y,w,h)=>placed.some(([a,b,r,s])=>abs(a-x)<(r+w)/2&&abs(b-y)<(s+h)/2);
  const add=(x,y,w,h)=>placed.push([x,y,w,h]);
  add(w-41,45,39,55);add(36,35,54,56);
  const narrow=w<605,rail=narrow?56:84;
  const foot=scaleMetres()*scale+(narrow?26:39);
  add(w-rail/2,h-(narrow?83:99),rail,narrow?158:188);
  add(foot/2,h-25,foot,31);add(...base,36,36);
  markers=[];names=[];
  const onSheet=(x,y,pad=0)=>x>=-pad&&y>=-pad&&x<=w+pad&&y<=h+pad;
  for(const item of [...labels.filter(r=>r.z===selection),...labels.filter(r=>r.z!==selection)]){
   const {z,i,pt:[x,y]}=item,hot=z===selection;
   if(!onSheet(x,y,18))continue;
   const r=hot?15:scale>3?12:10;
   const here=hypot(x-base[0],y-base[1])<17;
   const small=!hot&&(overlap(x,y,2*r,2*r)||scale<.59);
   markers.push({...item,hit:small?12:20,small,here});
   if(here){
    if(hot)disc(...base,19,'#fff4cf',amber,2);
    continue;
   }
   if(small){
    if(!overlap(x,y,6,6)){
     disc(x,y,3.3,graphite,'#fff2da',1.2);add(x,y,9,9);
    }
    continue;
   }
   c.save();c.shadowColor='#48371f90';c.shadowBlur=5;c.shadowOffsetY=2;
   disc(x,y,r,hot?amber:graphite,'#fff3da',1.8);c.restore();
   c.textBaseline='middle';c.textAlign='center';c.font=(hot?'bold 13px':'11px')+' Georgia,serif';
   c.fillStyle='#fff7e3';c.fillText(i===-1?'＋':pad(i),x,y+.3);
   add(x,y,2*r+3,2*r+3);
  }
  function caption(x,y,text,colour,z=null,leader=false,sign=1){
   if(!onSheet(x,y))return false;
   const wid=c.measureText(text).width+10,gap=w<320?18:21;
   const alongRoad=scale<2.3||z?.y>212||y<h*.13||y>h*.87;
   const candidates=leader
       ? [[sign,-17],[-sign,-17],[sign,18],[-sign,18],[sign,0],[-sign,0],
          [sign,-31],[-sign,-31],[sign,31],[-sign,31]]
       : alongRoad?[[sign,0],[-sign,0],[sign,-22],[-sign,22],[0,-29],[0,29]]
       : [[0,-29],[0,29],[sign,0],[-sign,0],[sign,-22],[-sign,22]];
   for(const [side,dy] of candidates){
    const a=x+side*(gap+wid/2),b=y+dy;
    // Leave taps in the cloud band available for the rampart directions.
    if(z?.id==='hall'&&b>screen(0,-172.7)[1]-11)continue;
    if(overlap(a,b,wid,21)||a-wid/2<3||a+wid/2>w-3||b<15||b>h-14)continue;
    if(leader){
     const elbow=x+side*(gap-4);
     const path=[[x,y],[elbow,b],[elbow+side*5,b]];
     stroke(c,path,'#fffae1d9',3.25);
     stroke(c,path,colour,1);
     disc(x,y,2.6,colour,'#fff9e5',1.2);
    }
    c.lineWidth=4.4;c.strokeStyle='#fff7e4ef';c.strokeText(text,a,b);
    c.fillStyle=colour;c.fillText(text,a,b);add(a,b,wid,21);
    if(z)names.push({z,cx:a,cy:b,rx:wid/2,ry:11});
    return true;
   }
   return false;
  }
  c.save();c.textAlign='center';c.textBaseline='middle';
  c.font='600 12px "Hiragino Sans",sans-serif';
  const feature=(pt,z,side=1)=>caption(...screen(pt[0],pt[1]),pt[2],
          z===selection?'#853717':'#283a34',z,true,side);
  const chosen=sights[selection.id];
  if(chosen)feature(chosen,selection,selection.id==='tower'?-1:1);
  const pin=markers.find(m=>m.z===selection);
  if(pin&&!pin.here){
   const title=chosen&&onSheet(...screen(chosen[0],chosen[1]))?viewTitles[selection.id]:selection.title;
   caption(...pin.pt,title,'#893514',selection);
  }
  if(scale>1.6)feature(roadEnd,null,-1);
  // At walking scale the two halves of each stop have separate landmarks.
  // Labels describe their physical location, never a teleport into a wall.
  if(scale>=3)for(const [id,places] of Object.entries(chartPlan.callouts)){
   const stop=landmarks.find(item=>item.id===id);
   for(const pt of places){
    const [x,y]=screen(pt[0],pt[1]);
    if(!overlap(x,y,9,9))feature(pt,stop,pt[3]);
   }
  }
  // Follow a visible stretch of the continuous south wall when panning.
  const wallX=clamp(scale<.48?(w<320?67:0):southWall[0],max(-408,cx-w*.28/scale),min(408,cx+w*.28/scale));
  feature([wallX,southWall[1],southWall[2]],{denied:true,x:wallX,y:southWall[1]},-1);
  if(scale>.26)feature(northGate,null,-1);
  for(const id of ['hall','orchard','tower','north']){
   if(selection.id===id||scale<.215)continue;
   const z=landmarks.find(q=>q.id===id);
   if(!z)continue;
   const [x,y]=screen(...sights[id]);
   if(!onSheet(x,y))continue;
   // At town scale a numbered pin may sit on the same few pixels as its
   // building. Put its name beside the pin rather than striking through it.
   const own=markers.find(m=>m.z===z);
   if(own&&!own.here&&!own.small&&hypot(x-own.pt[0],y-own.pt[1])<15){
    caption(...own.pt,sights[id][2],'#283a34',z);continue
   }
   if(markers.some(m=>!m.small&&hypot(x-m.pt[0],y-m.pt[1])<14)){
    caption(x,y,sights[id][2],'#283a34',z);continue
   }
   feature(sights[id],z,id==='hall'||id==='orchard'||id==='tower'?1:-1);
  }
  // The country road extends farther than the city is deep. Keep its
  // few distinct stops legible even when the whole journey is in frame.
  if(scale>.23)for(const id of ['rise','wayside','meadow']){
   const z=landmarks.find(q=>q.id===id);
   if(!z||z===selection)continue;
   const [x,y]=screen(z.x,z.y);
   if(!onSheet(x,y))continue;
   caption(x,y,z.title,'#2c4235',z,false,id==='wayside'?-1:1);
  }
  if(scale>.61&&scale<1.92&&selection.id!=='bridge'){
   const b=markers.find(m=>m.z.id==='bridge');
   if(b&&!b.here)caption(...b.pt,b.z.title,'#2c4235',b.z,false,-1);
  }
  if(scale>.73)caption(...base,'現在地','#145471');
  for(const {pt,z,small,here} of markers){
   if(small||here||z===selection||scale<1.92||sights[z.id]||z.y>400)continue;
   caption(...pt,z.title,'#22362f',z);
  }
  const [middle,my]=screen(clamp(cx,-375,375),-209.);
  const smallSea=scale<.53;
  const mx=[0,-9,9,-21,21].map(n=>middle+n).find(x=>
     x>24&&x<w-24&&!overlap(x,my,smallSea?39:61,smallSea?15:25));
  if(mx!=null&&my>14&&my<h-(smallSea?8:17)){
   c.font=(smallSea?'600 12px':'600 16px')+' "Hiragino Mincho ProN",serif';
   c.strokeStyle='#f7faf0de';c.lineWidth=smallSea?3:4.5;c.strokeText('雲　海',mx,my);
   c.fillStyle='#476b7a';c.fillText('雲　海',mx,my);
  }
  c.restore();
  c.save();c.translate(...base);c.rotate(p.yaw);c.shadowColor='#16251a88';c.shadowBlur=6;
  stroke(c,[[0,-16],[10,10],[0,5],[-10,10]],'#fff9e3',2.4,true,'#136d9c');c.restore();
  reference();c.restore();
 }
 function unavailable(v){
  // A tap outside the route is a request for help, never a request to
  // move to the previous pin. Keep feedback out of the short distance slot.
  const wall=v.y<=-157&&v.y>=south&&abs(v.x)<=464;
  const sea=wall&&v.y< -172.7;
  const beyond=v.y>endY;
  selection={...v,denied:true};manual=true;route=null;
  $('target').textContent=wall?(sea?'雲海':'南の城壁'):beyond?'街の範囲外':'行き先を選択';
  $('metres').textContent=wall?'展望':beyond?'第一層の地図へ':'通行不可';
  note.textContent=wall?'地図を閉じて「南壁へ」を押すと、雲海を見渡せます。':beyond?'見返りの丘より北の道は「第一層の地図（M）」から選べます。':'番号の付いた地点か、通れる道の上を選んでください。';
  note.hidden=false;
  $('jump').disabled=$('trace').disabled=true;
  $('trace').textContent='道案内';
  for(const button of buttons)button.setAttribute('aria-pressed','false');
  paint();
 }
 function select(z,centre=true){
  if(z.denied){unavailable(z);return}
  selection=z;route=directions(p,z);
  const d=lengthOf(route);
  const inBounds=p.x>plan.bounds[0]&&p.x<plan.bounds[2]&&p.y>plan.bounds[1]&&p.y<plan.bounds[3];
  const outside=!route&&!inBounds;
  const baseNote=notes[z.id]||'';
  const extra=outside?'街の外からは「ここに移動」か「第一層の地図（M）」を使えます。':(!route&&!free(p.x,p.y))?'道の外からは「ここに移動」を使えます。':'';
  if(baseNote&&extra)note.replaceChildren(baseNote,document.createElement('br'),extra);
  else note.textContent=baseNote||extra;
  note.hidden=!baseNote&&!extra;
  $('target').textContent=z.title;$('metres').textContent=route?'徒歩 '+round(d)+' m':outside?'街の外':'経路なし';
  $('trace').textContent=destination===z?'案内を終了':'道案内';$('trace').disabled=destination!==z&&(!route||d<.9);
  $('jump').disabled=!free(z.x,z.y);
  buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(z===landmarks[i])));
  if(centre)size(true);else paint();
 }
 const buttons=landmarks.map((z,i)=>{
  let b=document.createElement('button');
  const n=document.createElement('span');n.textContent=pad(i);
  b.append(n,document.createTextNode(z.title));b.onclick=()=>select(z);
  $('list').appendChild(b);return b;
 });
 // A decoded sheet is 64 MiB. Keep the
 // compressed plate and a small overview between visits, releasing both
 // full-resolution surfaces before resuming the street view.
 function inUse(){return element.open&&!document.hidden}
 function release(){
  if(inUse())return;
  if(pending){cancelAnimationFrame(pending);pending=0}
  bg?.close();bg=null;
  canvas.width=canvas.height=1;
 }
 async function loadChart(){
  if(bg||loading||!inUse())return;
  loading=true;
  try{
   plate??=new Blob([await read('chart.webp')],{type:'image/webp'});
   if(!inUse())return;
   const image=await createImageBitmap(plate);
   if(!inUse()){image.close();return}
   if(image.width!==chartPlan.size||image.height!==chartPlan.size){
    image.close();throw Error('Stale district chart');
   }
   bg=image;paint();
   if(!preview){
    const tile=document.createElement('canvas');
    tile.width=width;tile.height=height;
    const pen=tile.getContext('2d',{alpha:false});
    if(pen){
     const [x,y,ppm]=overview;
     pen.imageSmoothingQuality='high';
     pen.drawImage(bg,x,y,width*ppm,height*ppm,0,0,width,height);preview=tile;
    }
   }
  }catch(e){
   if(!bg)plate=null;
   console.info('Using the measured street plan.');
  }finally{loading=false}
 }
 function openMap(){
  const going=destination||(selection.denied?landmarks[1]:selection);
  open(element);select(going,true);align();
  loadChart();
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)release();
  else if(element.open){
   size(!manual);loadChart();
  }
 });
 function end(){
  line=destination=null;$('guidance').hidden=true;
 }
 function update(t){
  if(!destination||p.fly||p.airborne||p.swim>.64)return;
  if(distance(p,destination)<1.65){
   notify(destination.title+'に着きました');end();return;
  }
  const corner=line&&line.length>2?distance(p,xy(line[1])):Infinity;
  if(!line||distance(anchor,p)>.72&&t-lastQuery>.15||corner<.19&&distance(anchor,p)>.069){
   line=directions(p,destination);lastQuery=t;anchor={x:p.x,y:p.y};
   finalMetres=line?lengthOf(line.slice(1)):0;
  }
  if(advanceLine(p,line))finalMetres=lengthOf(line.slice(1));
  $('direction').style.visibility=line?'':'hidden';
  if(!line){$('remaining').textContent='経路なし';return}
  const head=xy(line[1]);
  const d=distance(p,head)+finalMetres;
  $('remaining').textContent=round(d)+' m';
  $('direction').style.transform='rotate('+(atan2(head.x-p.x,head.y-p.y)-p.yaw-PI/2)+'rad)';
 }
 $('trace').onclick=()=>{
  if(destination===selection){end();element.close();notify('案内を終了しました');return}
  stopRegional?.();destination=selection;line=null;
  $('goal').textContent=destination.title;$('guidance').hidden=false;
  // The world clock pauses while the map is open. Replanning must use
  // that same clock, even if the map sat open for several minutes.
  element.close();update(time());
 };
 $('jump').onclick=()=>{if(jump(selection)){end();stopRegional?.();element.close()}};
 $('locate').onclick=()=>{manual=true;cx=p.x;cy=p.y;scale=max(scale,min(w,h)/93);reflow()};
 $('fit').onclick=fit;
 $('more').onclick=()=>zoom(1.47);$('less').onclick=()=>zoom(1/1.47);
 $('guidance').onclick=openMap;
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.0025,-.47,.47)),location(e));
 },{passive:false});
 function touchGap(){
  const [a,b]=[...touches.values()];
  if(!a||!b)return null;
  return {dist:max(.1,hypot(a[0]-b[0],a[1]-b[1])),centre:[(a[0]+b[0])/2,(a[1]+b[1])/2]};
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);const pt=location(e);
  touches.set(e.pointerId,pt);active=e.pointerId;travel=touches.size===1?0:30;stretch=touchGap();
 };
 canvas.onpointermove=e=>{
  const prev=touches.get(e.pointerId);
  if(!prev)return;
  const pin=location(e),dx=pin[0]-prev[0],dy=pin[1]-prev[1];
  travel+=hypot(dx,dy);touches.set(e.pointerId,pin);
  const duo=touchGap();
  if(duo&&stretch){zoom(duo.dist/stretch.dist,duo.centre,stretch.centre);stretch=duo;return}
  if(travel>4){manual=true;cx-=dx/scale;cy+=dy/scale;reflow()}
 };
 function remove(e){
  if(!touches.delete(e.pointerId))return;
  if(e.type==='pointerup'&&e.pointerId===active&&travel<6&&touches.size===0){
   const pt=location(e),delta=({pt:[x,y]})=>hypot(pt[0]-x,pt[1]-y);
   const match=names.find(m=>abs(m.cx-pt[0])<m.rx&&abs(m.cy-pt[1])<m.ry)||
      markers.filter(m=>delta(m)<m.hit).sort((a,b)=>delta(a)-delta(b))[0];
   if(match){select(match.z,false);align()}
   else{
    const v=world(pt);
    if(free(v.x,v.y)){
     select({...v,title:'指定した場所',yaw:p.yaw,pitch:.045},false);
    }else unavailable(v);
   }
  }
  stretch=touchGap();travel=30;
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=remove;
 element.addEventListener('close',()=>{touches.clear();active=null;stretch=0;release()});
 window.addEventListener('resize',()=>size(!manual));
 if('ResizeObserver' in window)new ResizeObserver(()=>size(!manual)).observe($('sheet'));
 return {openMap,update,end};
}
