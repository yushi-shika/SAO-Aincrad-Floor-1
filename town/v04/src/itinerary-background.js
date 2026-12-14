// Private rasters carry relief and roofs only. Keep the boundary, street
// centre lines, turn indicators and labels in walking coordinates.
import {CY,R,N} from './region.js';
import {terrain,extent,clouds,cloudExtent,insets,towers} from './itinerary-terrain.js';

const {PI,cos,sin,min,max,hypot}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
const touch=matchMedia('(pointer:coarse)').matches;
export const inks={ramble:'#876123',west:'#ab4627',plain:'#126052',east:'#354e92',north:'#74432b',city:'#945822'};
export const roadKeys={forkWest:'west',forkEast:'east',pondWay:'west',lakeWay:'east',
 rimSouth:'city',rimSunrise:'city',rimCloud:'city',rimBridge:'city',rimCopper:'east',rimNorth:'north',rimCedar:'west'};
export function line(points){
 const path=new Path2D();
 for(const pt of points)path.lineTo(pt[0],pt[1]);
 return path;
}
function margin(){
 // The last bays of the wall join the old stone apron on the south side.
 // Match the terrain chords and clip the ground along the two short wings.
 const apron=-159.7,turn=451.6+13/.615,angle=2*PI/N;
 const index=Math.ceil(Math.acos((CY-apron)/R)/angle);
 const x=i=>R*sin(i*angle),y=i=>CY-R*cos(i*angle);
 const tip=x(index-1)+(x(index)-x(index-1))*(apron-y(index-1))/(y(index)-y(index-1));
 const path=new Path2D();
 path.moveTo(451.6,-172.7);path.lineTo(turn,apron);path.lineTo(tip,apron);
 for(let k=index;k<=N-index;k++)path.lineTo(x(k),y(k));
 path.lineTo(-tip,apron);path.lineTo(-turn,apron);path.lineTo(-451.6,-172.7);path.closePath();
 return path;
}
async function bitmap(data,width){
 try{
  const binary=atob(data.slice(data.indexOf(',')+1)),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const opts=width?{resizeWidth:width,resizeHeight:width,resizeQuality:'high'}:{};
  return await createImageBitmap(new Blob([bytes],{type:'image/webp'}),opts);
 }catch{
  const image=new Image();image.src=data;await image.decode();return image;
 }
}
function cloudDeck(c,image,x,y,size,w,h){
 // A seamless flight-deck print keeps the margins free of mirror axes.
 const k=size/image.width,layer=c.createPattern(image,'repeat');
 if(!layer)return;
 layer.setTransform(new DOMMatrix([k,0,0,k,x,y]));
 c.fillStyle=layer;c.fillRect(0,0,w,h);
}
const penumbraSpan=R*2+790;
function wallShade(boundary){
 // Cache one soft silhouette in map coordinates. Baking the blur only once
 // keeps zooming smooth and follows the apron as well as the round bays.
 const tile=document.createElement('canvas'),size=832,unit=size/penumbraSpan;
 tile.width=tile.height=size;
 const pen=tile.getContext('2d');
 pen.translate(size/2,size/2);pen.scale(unit,-unit);pen.translate(0,-CY);
 pen.fillStyle='#455668';
 for(const [blur,a,x,y] of [[171,.35,53,42],[83,.27,36,25],[19,.42,5,4]]){
  pen.shadowBlur=blur*unit;pen.shadowColor='rgba(25,52,79,'+a+')';
  pen.shadowOffsetX=x*unit;pen.shadowOffsetY=y*unit;pen.fill(boundary);
 }
 return tile;
}
function parapet(c,path,zoom,screen,w,h,closeups){
 // The thin contour is kept visible at overview scale, becoming the true
 // thickness of the masonry when zoomed in. Each octagon is a real station.
 const t=max(1.16,1.64/zoom);
 c.save();c.translate(.42*t,-.54*t);
 c.strokeStyle='rgba(36,52,57,.56)';c.lineWidth=t*2.6;c.stroke(path);c.restore();
 c.strokeStyle='#504943';c.lineWidth=t*2.23;c.stroke(path);
 c.strokeStyle='#fff0c7';c.lineWidth=t*1.45;c.stroke(path);
 c.strokeStyle='#ac9673';c.lineWidth=t*.68;c.stroke(path);
 if(zoom>.31){
  c.save();c.setLineDash([max(.43,.7/zoom),2*PI*R/N]);c.lineWidth=t*1.32;
  c.strokeStyle='#675a47b5';c.stroke(path);c.restore();
 }
 const radius=max(1.22,min(2.3,zoom*3.8));
 const palette=['#a16b42','#367878','#575b62','#9a4830'];
 for(const [x,y,r,k,open] of towers){
  const [u,v]=screen(x,y);
  if(u< -20||v< -20||u>w+20||v>h+20)continue;
  // At terrace scale the masonry print contains the actual lanterns,
  // octagonal roofs, columns, planting and the shadows of the stone bays.
  if(zoom>1.14&&closeups.some(([a,b,d])=>Math.max(Math.abs(x-a),Math.abs(y-b))<d))continue;
  const size=max(r+.34,radius/zoom);
  c.beginPath();
  for(let i=0;i<8;i++){
   const a=i*PI/4+PI/8;
   c.lineTo(x+size*cos(a),y+size*sin(a));
  }
  c.closePath();
  c.fillStyle=palette[k];c.fill();
  c.strokeStyle='#fff1ce';c.lineWidth=.64/zoom;c.stroke();
  if(zoom>.72){
   c.beginPath();c.arc(x-size*.17,y+size*.17,size*(open?.42:.22),0,PI*2);
   c.fillStyle=open?'#d6b980':'#fff2c7';c.fill();
  }
 }
}
function chevrons(c,points,zoom){
 // Reconstruct motion in map units, without exposing the density of the
 // survey stations or painting arrows on very short legs.
 let due=62/zoom;
 c.beginPath();
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy);
  while(due<d){
   const x=a[0]+dx*due/d,y=a[1]+dy*due/d,u=dx/d/zoom,v=dy/d/zoom;
   c.moveTo(x-u*2.45+v*2.08,y-v*2.45-u*2.08);c.lineTo(x+u*.87,y+v*.87);
   c.lineTo(x-u*2.45-v*2.08,y-v*2.45+u*2.08);due+=94/zoom;
  }
  due-=d;
 }
 c.lineWidth=1.45/zoom;c.strokeStyle='#fffbce';c.stroke();
}
export function detailCentre(z){
 // Village doors can be 40–60 m south of the building cluster, and the
 // main northern tower is taller than a small village is wide. Frame both
 // the standing point and its neighbourhood. Keep the actual pin in place.
 if(z.focus)return [(z.focus[0]+z.x)/2,(z.focus[1]+z.y)/2];
 const t=insets.find(a=>a[0]===z.id);
 if(!t)return [z.x,z.y];
 return [(t[1]+z.x)/2,(t[2]+z.y)/2];
}
export function createBackground(c,network,queue){
 const boundary=margin();
 const roads=network.lines.map(({key,pts})=>({key,foot:key.startsWith('rim'),ink:inks[roadKeys[key]||key]||inks.plain,path:line(pts)}));
 const tiles=new Map();
 let chart=null,sky=null,shade=null,token=0;
 function clear(){
  token++;
  chart?.close?.();sky?.close?.();chart=sky=null;
  if(shade){shade.width=shade.height=1;shade=null}
  for(const tile of tiles.values())tile.image?.close?.();
  tiles.clear();
 }
 function load(){
  clear();
  const current=token;
  function request(data,width,done,attempt=0){
   bitmap(data,width).then(image=>{
    if(token!==current){image.close?.();return}
    done(image);queue();
   }).catch(()=>{
    if(attempt<2)setTimeout(()=>{if(token===current)request(data,width,done,attempt+1)},300*(1+attempt));
   });
  }
  request(terrain,touch?2016:0,image=>{chart=image});
  request(clouds,0,image=>{sky=image});
 }
 function draw({screen,w,h,zoom,route,filter}){
  const [x0,y0]=screen(0,CY);
  c.fillStyle='#e2e9e7';c.fillRect(0,0,w,h);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
  const [u,v]=screen(0,0);
  if(sky&&(hypot(max(x0,w-x0),max(y0,h-y0))>R*zoom-8||screen(0,-159.7)[1]<h+6)){
   // The distant cloud layer pans more slowly on a close approach.
   const k=min(1,Math.sqrt(.26/zoom)),size=cloudExtent*zoom*k;
   const x=w*.5+(x0-w*.5)*k,y=h*.5+(y0-h*.5)*k;
   cloudDeck(c,sky,x-size/2,y-size*sky.height/(2*sky.width),size,w,h);
   const d=penumbraSpan*zoom;
   shade??=wallShade(boundary);
   c.drawImage(shade,x0-d*.5,y0-d*.5,d,d);
  }
  c.save();c.translate(u,v);c.scale(zoom,-zoom);c.clip(boundary);
  c.scale(1,-1);c.translate(0,-CY);
  if(chart)c.drawImage(chart,-extent/2,-extent/2,extent,extent);
  else{c.fillStyle='#c2c796';c.fillRect(-R,-R,2*R,2*R)}
  const fade=clamp((zoom-.32)/.28,0,1),closeups=[];
  // Lazily decode only the detailed roofs in view. Closing the map releases
  // their storage together with the main relief and cloud bitmaps.
  for(const [id,x,y,metres,data] of insets){
   const [xx,yy]=screen(x-metres/2,y+metres/2),d=metres*zoom;
   let tile=tiles.get(id);
   if(!fade||xx>=w||xx+d<=0||yy>=h||yy+d<=0){
    if(tile){tile.image?.close?.();tiles.delete(id)}
    continue;
   }
   if(!tile){
    tile={attempts:0};tiles.set(id,tile);
    const request=()=>bitmap(data).then(image=>{
     if(tiles.get(id)!==tile){image.close?.();return}
     tile.image=image;queue();
    }).catch(()=>{
     if(++tile.attempts<=2)setTimeout(()=>{if(tiles.get(id)===tile)request()},300*tile.attempts);
    });
    request();
   }
   if(tile.image){
    if(id.startsWith('rim'))closeups.push([x,y,metres*.4]);
    c.globalAlpha=fade;c.drawImage(tile.image,x-metres/2,CY-y-metres/2,metres,metres);c.globalAlpha=1;
   }
  }
  c.restore();c.save();c.translate(u,v);c.scale(zoom,-zoom);
  parapet(c,boundary,zoom,screen,w,h,closeups);
  const width=clamp(1.41+zoom*2.63,1.53,3.7);
  function ink(path,color,px){c.strokeStyle=color;c.lineWidth=px/zoom;c.stroke(path)}
  for(const r of roads)ink(r.path,'#fff7dbe8',r.foot?width+.96:width+1.82);
  for(const r of roads){
   c.globalAlpha=filter&&(roadKeys[r.key]||r.key)!==filter?.56:1;
   if(r.foot){
    c.setLineDash([(1.86+width*.5)/zoom,(2.16+width*.69)/zoom]);
    ink(r.path,r.ink,width*.77);c.setLineDash([]);
   }else ink(r.path,r.ink,width);
  }
  c.globalAlpha=1;
  for(const [x,y] of network.forks){
   const r=clamp(1.14+width*.72,2.5,4.5)/zoom;
   c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle='#fff7dc';c.fill();
   c.lineWidth=1.22/zoom;c.strokeStyle='#463f34';c.stroke();
  }
  if(route){
   const px=max(3.4,width+1.21);
   ink(route.path,'#662d14d1',px+3.62);
   ink(route.path,'#fff5cb',px+2.34);
   ink(route.path,'#cf5822',px);chevrons(c,route.pts,zoom);
  }
  c.restore();
 }
 return {load,clear,draw,get ready(){return !!(chart&&sky)},get details(){return [...tiles].filter(([,tile])=>tile.image).map(([id])=>id)}};
}

