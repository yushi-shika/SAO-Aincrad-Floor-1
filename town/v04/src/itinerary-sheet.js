import {localPoint} from './screen.js';
import {CY as centre,R as field} from './region.js';
import {createBackground,detailCentre,line,roadKeys} from './itinerary-background.js';
import {paintLabels,labelOrder,compactTown,localScale} from './itinerary-labels.js';
export {inks} from './itinerary-background.js';
const $=id=>document.getElementById(id);
const {min,max,abs,hypot,round}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
const roadName={west:'西の街道',plain:'中央の街道',east:'東の街道',north:'北の街道',
 forkWest:'西への分かれ道',forkEast:'東への分かれ道',pondWay:'小湖への道',lakeWay:'湖への道',
 rimSouth:'南壁への小道',rimSunrise:'東屋への小道',rimCloud:'欄干への小道',rimBridge:'南城壁の小道',
 rimCopper:'見晴台への小道',rimNorth:'風見塔への小道',rimCedar:'休み所への小道'};

export function createSheet({paper,panel,p,places,side,network,select}){
 const c=paper.getContext('2d',{alpha:false});
 const hands=new Map(),plus=$('worldPlus'),minus=$('worldMinus'),scale=$('worldScale');
 const ordered=labelOrder(places),background=createBackground(c,network,queue);
 let active,route=null,buttons=[],controls=[],cx=0,cy=centre,w=0,h=0,zoom=.1,limit=.1,top=3;
 let frame=0,taps=0,anchor=null,filter='';
 const screen=(x,y)=>[w*.5+(x-cx)*zoom,h*.5+(cy-y)*zoom];
 const world=([x,y])=>[cx+(x-w*.5)/zoom,cy-(y-h*.5)/zoom];
 function queue(){
  if(!panel.open||document.hidden)return;
  if(zoom<=limit+1e-7){cx=0;cy=centre;zoom=limit}
  else{
   const k=hypot(cx,cy-centre);
   if(k>field){cx*=field/k;cy=centre+(cy-centre)*field/k}
   cy=max(-172.7,cy);
  }
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()});
 }
 function fit(){cx=0;cy=centre;zoom=limit;queue()}
 function size(reset=false){
  if(!panel.open||document.hidden)return;
  const ratio=zoom/limit;
  w=paper.clientWidth;h=paper.clientHeight;
  const dpr=min(devicePixelRatio||1,3,Math.sqrt(5e6/max(1,w*h)));
  const width=max(1,round(w*dpr)),height=max(1,round(h*dpr));
  if(paper.width!==width)paper.width=width;
  if(paper.height!==height)paper.height=height;
  c.setTransform(width/max(1,w),0,0,height/max(1,h),0,0);
  const span=min(w,h);
  limit=max(.001,(span-min(68,span*.092))/(field*2));
  top=max(3.4,min(5.8,limit*22));
  if(reset)fit();else{zoom=clamp(limit*ratio,limit,top);queue()}
 }
 function release(){
  if(panel.open&&!document.hidden)return;
  if(frame)cancelAnimationFrame(frame);
  frame=0;background.clear();buttons=[];paper.width=paper.height=1;
  hands.clear();anchor=null;
 }
 function change(factor,to=[w/2,h/2],from=to){
  const a=world(from);zoom=clamp(zoom*factor,limit,top);
  const b=world(to);cx+=a[0]-b[0];cy+=a[1]-b[1];queue();
 }
 function detail(z){
  if(!z)return;
  if(z.ramble){
   const xs=z.pts.map(v=>v[0]),ys=z.pts.map(v=>v[1]);
   cx=.5*(min(...xs)+max(...xs));cy=.5*(min(...ys)+max(...ys));
   const spanX=max(125,max(...xs)-min(...xs)+69),spanY=max(133,max(...ys)-min(...ys)+67);
   zoom=clamp(min(.81*w/spanX,.79*h/spanY),limit,top);
   queue();return;
  }
  [cx,cy]=detailCentre(z);
  zoom=clamp(min(w,h)/localScale(z),limit,top);queue();
 }
 function draw(){
  if(!panel.open||document.hidden||!w||!h)return;
  const unit=[5,10,20,25,50,100,200,250,500,1000,2000,5000].find(n=>n*zoom>=min(59,w*.116))||5000;
  const width=round(unit*zoom)+'px',label=unit>=1000?unit/1000+' km':unit+' m';
  if(scale.style.width!==width)scale.style.width=width;
  if(scale.textContent!==label)scale.textContent=label;
  plus.disabled=zoom>=top-1e-5;minus.disabled=zoom<=limit+1e-7;
  c.lineCap='round';c.lineJoin='round';
  const view={screen,network,route,w,h,p,ordered,active,filter,side,zoom,limit};
  background.draw(view);
  if(active?.ramble){
   const [X,Y]=screen(...active.pts.at(-1));
   c.save();c.beginPath();c.arc(X,Y,4.41,0,2*Math.PI);
   c.lineWidth=2.1;c.strokeStyle='#fff5d9';c.fillStyle='#ac451e';c.fill();c.stroke();c.restore();
  }
  const layout=paintLabels(c,view);
  buttons=layout.buttons;controls=layout.controls;
 }
 function clearPin(z){
  // Road centres can lie right beside a zoom button. Move only as far as
  // needed to keep the whole ring visible, without changing either anchor.
  if(zoom<=limit+1e-7||!z)return;
  const [x,y]=screen(z.x,z.y);
  for(const q of controls){
   const dx=q.x+(q.x<w/2?1:-1)*(q.rx+14)-x;
   const dy=q.y+(q.y<h/2?1:-1)*(q.ry+14)-y;
   if(abs(x-q.x)>=q.rx+13||abs(y-q.y)>=q.ry+13)continue;
   if(abs(dx)<abs(dy))cx-=dx/zoom;else cy+=dy/zoom;
   break;
  }
 }
 function target([x,y]){
  // A tap inside printed lettering always belongs to its own destination.
  // Nearby symbols share the remaining padding by nearest anchor.
  const labels=buttons.filter(b=>!b.symbol&&abs(b.x-x)<b.rx&&abs(b.y-y)<b.ry);
  if(labels.length)return labels[0].z;
  const hit=buttons.filter(b=>abs(b.x-x)<b.rx&&abs(b.y-y)<b.ry)
   .sort((a,b)=>hypot(a.x-x,a.y-y)-hypot(b.x-x,b.y-y))[0];
  // On detailed sheets the hollow dots denote the surveyed junctions.
  // Snap to their true stations unless a pin is closer to the finger.
  let q=world([x,y]),junction=false;
  const nearest=hit?hypot(hit.x-x,hit.y-y):Infinity;
  if(zoom>.32)for(const f of network.forks){
   const d=hypot(q[0]-f[0],q[1]-f[1])*zoom;
   if(d<5.7&&d<nearest){q=f;junction=true;break}
  }
  const to=hypot(q[0],q[1]-centre)<=field&&q[1]>=-172.7?network.near(q):null;
  // Keep a generous touch target beside each pin, but leave visible road
  // ink between nearby markers selectable even on a 320 px overview.
  if(hit&&!junction&&(nearest<=hit.body+1.6||!to||to.gap*zoom>2.55))return hit.z;
  if(!to||to.gap*zoom>(zoom<.25?11:15))return null;
  const [u,v]=to.point,key=to.line.key;
  return {id:'roadPoint',title:roadName[key]||'街道',region:roadKeys[key]||key,x:u,y:v,yaw:to.yaw,pitch:-.034,
    note:key.startsWith('rim')?'点線は外壁に続く小道です。選んだ場所から歩き始められます。':null};
 }
 function pair(){
  const [a,b]=hands.values();
  return b?{centre:[(a[0]+b[0])/2,(a[1]+b[1])/2],span:max(1,hypot(a[0]-b[0],a[1]-b[1]))}:null;
 }
 paper.onpointerdown=e=>{
  if(e.button!==0)return;
  paper.focus({preventScroll:true});
  const at=localPoint(e,paper);hands.set(e.pointerId,at);
  try{paper.setPointerCapture(e.pointerId)}catch{}
  anchor=at;taps=hands.size>1?100:0;
 };
 paper.onpointermove=e=>{
  const prev=hands.get(e.pointerId);if(!prev)return;
  const start=pair(),at=localPoint(e,paper);hands.set(e.pointerId,at);
  taps=max(taps,hypot(at[0]-anchor[0],at[1]-anchor[1]));
  if(start){const end=pair();change(end.span/start.span,end.centre,start.centre)}
  else change(1,at,prev);
 };
 function up(e){
  if(!hands.has(e.pointerId))return;
  const at=localPoint(e,paper);
  hands.delete(e.pointerId);
  if(!hands.size&&e.type==='pointerup'&&taps<7&&hypot(at[0]-anchor[0],at[1]-anchor[1])<9)select(target(at));
  taps=100;
 }
 paper.onlostpointercapture=paper.onpointerup=paper.onpointercancel=up;
 paper.addEventListener('wheel',e=>{
  e.preventDefault();
  change(Math.exp(clamp(-e.deltaY*(e.deltaMode?.06:.0024),-.48,.48)),localPoint(e,paper));
 },{passive:false});
 $('worldFit').onclick=fit;
 $('worldLocate').onclick=()=>{cx=p.x;cy=p.y;zoom=clamp(max(zoom,min(w,h)/465),limit,top);queue()};
 plus.onclick=()=>change(1.65);minus.onclick=()=>change(1/1.65);
 window.addEventListener('resize',()=>size());
 if('ResizeObserver'in window)new ResizeObserver(()=>size()).observe($('worldSheet'));
 panel.addEventListener('close',release);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)release();else if(panel.open){size();background.load()}
 });
 return {
  open(){size(true);background.load()},
  detail,
  filter(key){filter=key;queue()},
  select(z,path,focus){
   active=z;route=path?{path:line(path.pts),pts:path.pts}:null;
   if(!focus&&z?.id==='roadPoint')clearPin(z);
   if(focus&&z){
    if(z.ramble||compactTown.includes(z.id))detail(z);
    else if(zoom>limit*1.2){cx=z.x;cy=z.y}
   }
   queue();
  }
 };
}

