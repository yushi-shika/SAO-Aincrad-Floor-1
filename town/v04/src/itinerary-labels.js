import {inks,line} from './itinerary-background.js';
const {abs,min,max,round,hypot,PI}=Math;
const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>min(b,max(a,n));
const anchors=['tower','horunka','medai','town','gates','plains','canyon','ruin','pass','lake','grove','join','pond','rest'];
const font=' "Hiragino Sans","Yu Gothic",sans-serif';
export const compactTown=['overview','depart','steps','orchard','garden','pasture'];
export function localScale(z){
 if(z.wallPath)return 104;
 if(z.id==='tower')return 620;
 if(compactTown.includes(z.id)||z.id==='gates')return 350;
 if(anchors.includes(z.id))return 290;
 return z.id==='roadPoint'?220:142;
}
export function labelOrder(places){
 const score=z=>{
  const i=anchors.indexOf(z.id);
  if(i!==-1)return i;
  if(compactTown.includes(z.id))return 1e5;
  return 100+(Number.isFinite(z.priority)?z.priority:1000);
 };
 return [...places].sort((a,b)=>score(a)-score(b));
}
function rose(c,x,y,small){
 c.save();c.translate(x,y);c.scale(small?.84:1,small?.84:1);
 c.textAlign='center';c.textBaseline='alphabetic';c.font='bold 13px Georgia';
 c.fillStyle='#193836';c.strokeStyle='#fff9e2';c.lineWidth=3.2;
 c.strokeText('N',0,-22);c.fillText('N',0,-22);
 c.beginPath();c.arc(0,0,14,0,PI*2);c.fillStyle='#fff9e389';c.fill();
 c.strokeStyle='#47534ad9';c.lineWidth=.9;c.stroke();
 c.beginPath();c.arc(0,0,11,0,PI*2);c.strokeStyle='#8b6a42';c.lineWidth=.55;c.stroke();
 const star=new Path2D('M0 -19 L4 -3 17 0 4 3 0 18 -4 3 -17 0 -4 -3 Z');
 c.fillStyle='#223f3b';c.strokeStyle='#fff3d2';c.lineWidth=1.6;c.stroke(star);c.fill(star);
 c.fillStyle='#bf592d';c.fill(new Path2D('M0 -19 L4 -3 0 0 -4 -3 Z'));
 c.fillStyle='#fff0c7';c.beginPath();c.arc(0,0,1.85,0,2*PI);c.fill();c.restore();
}
function icon(c,x,y,r,ink,selected,major){
 if(selected){
  c.beginPath();c.arc(x,y,r+3.1,0,2*PI);
  c.fillStyle='#ebad50b0';c.fill();c.strokeStyle='#fff9d7';c.lineWidth=1.65;c.stroke();
 }
 c.beginPath();
 if(major||selected)c.arc(x,y,r,0,PI*2);
 else{c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath()}
 c.fillStyle=selected?'#af441a':ink;c.fill();
 c.strokeStyle='#fff9de';c.lineWidth=selected?2:major?1.52:1.13;c.stroke();
 if(major||selected){
  c.beginPath();c.arc(x,y,selected?2.84:r*.308,0,PI*2);
  c.fillStyle='#fff9e2';c.fill();
 }
}
function visitor(c,x,y,yaw,small){
 c.save();c.translate(x,y);c.rotate(yaw);
 if(small)c.scale(.9,.9);
 c.shadowBlur=3;c.shadowColor='#163329b8';
 const arrow=new Path2D('M0 -15 L9.5 10 L0 5.7 L-9.5 10 Z');
 c.lineWidth=2.55;c.strokeStyle='#fffbe9';c.stroke(arrow);c.fillStyle='#076493';c.fill(arrow);
 c.shadowBlur=0;c.fillStyle='#419bc2';c.fill(new Path2D('M0 -15 L0 5.7 L-9.5 10 Z'));
 c.restore();
}
// Build a small obstacle grid for leader placement. This is a score only:
// measured anchors and touch coordinates are never displaced by the grid.
function streetMask(network,route,screen,w,h){
 const cell=6,cols=Math.ceil(w/cell),rows=Math.ceil(h/cell);
 const marks=new Uint8Array(cols*rows);
 function mark(pts,weight){
  for(let i=1;i<pts.length;i++){
   const [x,y]=screen(...pts[i-1]),[u,v]=screen(...pts[i]);
   if(min(x,u)>w||max(x,u)<0||min(y,v)>h||max(y,v)<0)continue;
   const n=max(1,Math.ceil(max(abs(x-u),abs(y-v))/(cell*.53)));
   for(let j=0;j<=n;j++){
    const a=Math.floor((x+(u-x)*j/n)/cell),b=Math.floor((y+(v-y)*j/n)/cell);
    if(a>=0&&b>=0&&a<cols&&b<rows)marks[a+b*cols]=weight;
   }
  }
 }
 for(const r of network.lines)mark(r.pts,1);
 if(route)mark(route.pts,4);
 return (x,y,rx,ry)=>{
  const left=max(0,Math.floor((x-rx)/cell)),right=min(cols-1,Math.floor((x+rx)/cell));
  const top=max(0,Math.floor((y-ry)/cell)),bottom=min(rows-1,Math.floor((y+ry)/cell));
  let n=0;
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++)n+=marks[i+j*cols];
  return n;
 };
}
export function paintLabels(c,{screen,network,route,w,h,p,ordered,active,filter,side,zoom,limit}){
 const markers=[],labels=[],buttons=[],occupied=[];
 const [x0,y0]=screen(p.x,p.y);
 const inside=(x,y,r=0)=>x>=r&&y>=r&&x<=w-r&&y<=h-r;
 const small=min(w,h)<510,fs=clamp(min(w,h)/49,11.72,15.8);
 const fullyOut=zoom<limit*1.27,here=inside(x0,y0,-17);
 const hit=(x,y,a,b,q)=>abs(q.x-x)<q.rx+a&&abs(q.y-y)<q.ry+b;
 const claim=(x,y,rx,ry,mark)=>occupied.push({x,y,rx,ry,mark});
 for(const id of ['worldTools','worldZoom','worldScale']){
  const el=$(id),a=el.offsetWidth*.5,b=el.offsetHeight*.5;
  claim(el.offsetLeft+a,el.offsetTop+b,a+4,b+4);
 }
 const nx=w-(small?27:35),ny=small?40:51;
 rose(c,nx,ny,small);claim(nx,ny-6,20,28);
 const controls=occupied.slice();
 if(here)claim(x0,y0,15,16);
 const crowd=streetMask(network,route,screen,w,h);
 const hot=active?[active,...ordered.filter(z=>z!==active)]:ordered;
 for(const z of hot){
  const [x,y]=screen(z.x,z.y),selected=z===active;
  if(!inside(x,y,selected?1:6))continue;
  if(!selected&&filter&&side(z)!==filter)continue;
  const major=anchors.includes(z.id),street=compactTown.includes(z.id);
  if(!selected&&street&&!filter&&zoom<.36)continue;
  const near=here&&hypot(x0-x,y0-y)<10;
  const r=selected?(small?8.52:9.65):major?(small?4.55:5.72):small?3.6:4.22;
  if(!selected&&controls.some(q=>hit(x,y,r+1,r+1,q)))continue;
  if(!selected&&markers.some(m=>hypot(m.x-x,m.y-y)<m.r+r+4||near&&m.near))continue;
  if(!selected&&!major&&near&&fullyOut&&!filter)continue;
  const label=!!(selected||major||street||filter||!fullyOut||z.wallPath&&!small);
  const mark={x,y,z,selected,major,near,r,ink:inks[side(z)],label};
  markers.push(mark);
  if(!near)claim(x,y,r+3,r+3,mark);
 }
 // Give each region its highest-ranked visible workshop before adding
 // more names from the same road. Preserve the separate itinerary order.
 if(fullyOut&&!filter){
  const seen=new Set(),first=[],rest=[];
  for(const mark of markers){
   if(mark.label)continue;
   const key=side(mark.z);
   (seen.has(key)?rest:first).push(mark);seen.add(key);
  }
  for(const m of first.concat(rest).slice(0,small?1:5))m.label=true;
 }
 // Test the full ink box before committing a name. Prefer open ground
 // alongside its road, with no text over controls or other destinations.
 c.textAlign='center';c.textBaseline='middle';
 function labelAt({x,y,z,selected,major,near,r,ink}){
  const text=z?.title||'現在地',size=fs+(selected?1:major?0:-.72),lh=size*1.46;
  const weight=major||selected?650:550;
  c.font=weight+' '+size+'px'+font;
  const rw=c.measureText(text).width*.5+(selected?8:4.3),rh=lh*.52+(selected?1:0);
  const sign=z?.id==='gates'||z?.id==='join'||x<w*.445?-1:1;
  const gap=near?19:r+(selected?7:4);
  let best=null;
  placement:for(const [dx,dy] of [[sign,0],[-sign,0],[sign,-1],[-sign,1],[sign,1],[-sign,-1],[0,1],[0,-1],
                            [sign,-2],[-sign,2],[-sign,-2],[sign,2],[0,-2],[0,2]]){
   const tx=round(x+dx*(gap+rw)),ty=round(y+dy*(dx?lh:gap+rh));
   if(tx-rw<3||tx+rw>w-3||ty-rh<2||ty+rh>h-3)continue;
   // On a crowded overview, retire a secondary pin only if every clear
   // position for the selected name has failed. Never mask the player,
   // another label, or the map controls. All pins retain their true metres.
   let covered=null,penalty=0;
   for(const q of occupied){
    if(!hit(tx,ty,rw,rh,q))continue;
    if(!selected||!q.mark||q.mark.selected)continue placement;
    (covered??=[]).push(q.mark);penalty+=q.mark.major?66:28;
   }
   const x1=tx-dx*rw,y1=dy&&!dx?ty-dy*rh:ty;
   const cost=penalty+abs(dy)*2.5+(dx===sign?0:dx?.7:1.9)+min(15,crowd(tx,ty,rw-3,rh-2))*.97;
   if(best&&best.cost<=cost)continue;
   if(dy&&occupied.some(q=>{
    if(hit(x,y,1,1,q)||covered?.includes(q.mark))return false;
    for(let n=1;n<=7;n++)if(hit(x+(x1-x)*n/7,y+(y1-y)*n/7,.8,.8,q))return true;
    return false;
   }))continue;
   best={tx,ty,x1,y1,cost,covered,stem:dy!==0};
   if(cost===0)break;
  }
  if(!best)return;
  const {tx,ty,x1,y1,stem}=best;
  if(best.covered)for(const mark of best.covered)mark.hidden=true;
  if(stem){
   const dx=x1-x,dy=y1-y,gap=(near?6:r)/max(1,hypot(dx,dy));
   const leader=line([[x+dx*gap,y+dy*gap],[x1,y1]]);
   c.strokeStyle='#fff9e4ef';c.lineWidth=2.9;c.stroke(leader);
   c.strokeStyle=ink;c.lineWidth=1.05;c.stroke(leader);
  }
  if(selected){
   c.beginPath();c.roundRect(tx-rw,ty-rh,2*rw,2*rh,5.5);
   c.fillStyle='#843716';c.fill();c.strokeStyle='#fff0c8';c.lineWidth=1.45;c.stroke();
   c.fillStyle='#fff8e0';
  }else{
   c.lineWidth=major?4.2:3.65;c.strokeStyle='#fff8e2f5';c.strokeText(text,tx,ty);
   c.fillStyle=z?major?'#18372f':'#2d4237':'#075d85';
  }
  c.fillText(text,tx,ty);
  claim(tx,ty,rw+1,rh+1);
  const label={x:tx,y:ty,rx:rw,ry:rh,z};
  labels.push(label);
  if(z)buttons.unshift(label);
 }
 for(const mark of markers)if(mark.label&&!mark.hidden)labelAt(mark);
 const visible=markers.filter(m=>!m.hidden);
 for(const {x,y,z,near,r,ink,selected,major} of visible){
  if(!near)icon(c,x,y,r,ink,selected,major);
  else if(selected){
   c.beginPath();c.arc(x,y,16,0,2*PI);c.lineWidth=2.1;c.strokeStyle='#fff2c6';c.stroke();
   c.fillStyle='#e2a94db8';c.fill();
  }
  buttons.push({x,y,z,symbol:true,body:near?14:r+(selected?3.1:.8),rx:small?12:13,ry:small?12:13});
 }
 if(here&&(!fullyOut||!small))labelAt({x:x0,y:y0,r:12,near:true,ink:'#075d85',major:true});
 if(here)visitor(c,x0,y0,p.yaw,small);
 return {buttons,markers:visible,labels,controls,x0,y0};
}
