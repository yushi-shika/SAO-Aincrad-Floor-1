import * as T from '../../../work/node_modules/three/build/three.module.js';
// One sheet holds every board face. RGB is the paint and A is the depth of
// the knife: lettering, arrows and the border are cut into the plank and
// then filled with cream paint, so their position is exactly the original.
// Each face is drawn in the original 512 x 90 units at one or two times size.
const colour=['#a14629','#29674c','#305586','#795335','#553e2b'];
const face='bold 54px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
const bolts=[[22,22],[22,68],[490,22],[490,68]];
function sheet(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;
 return el.getContext('2d',{willReadFrequently:true});
}
function arrowPath(ctx,arrow){
 ctx.save();ctx.translate(arrow===1?436:76,45);ctx.rotate(arrow*Math.PI*.5);
 ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(25,0);ctx.lineTo(14,0);ctx.lineTo(5,-9);
 ctx.lineTo(5,24);ctx.lineTo(-5,24);ctx.lineTo(-5,-9);ctx.lineTo(-14,0);ctx.lineTo(-25,0);ctx.closePath();
 ctx.restore();
}
function board(ink,cut,layer,[label,arrow,key],x,y,s,next){
 const place=ctx=>{ctx.setTransform(s,0,0,s,x*s,y*s)};
 ink.save();place(ink);ink.beginPath();ink.rect(0,0,512,90);ink.clip();
 // Bare timber, a little paler where rain has run off the top edge.
 const bg=ink.createLinearGradient(0,0,0,90);
 bg.addColorStop(0,'#a87649');bg.addColorStop(.09,'#8a5a36');bg.addColorStop(.5,'#6e4426');bg.addColorStop(1,'#4c2b1a');
 ink.fillStyle=bg;ink.fillRect(0,0,512,90);
 for(let j=0;j<188;j++){
  const px=next()*676-189,py=next()*88,w=60+next()*198;
  ink.strokeStyle=j%4?'rgba(45,17,4,.19)':'rgba(237,193,129,.21)';
  ink.lineWidth=next()*1.55;ink.beginPath();ink.moveTo(px,py);
  ink.bezierCurveTo(px+w*.31,py-2.7,px+w*.62,py+4.6,px+w,py+next()*3-1.5);ink.stroke();
 }
 // The coat of paint is prepared apart, worn through, then laid on the wood.
 layer.setTransform(s,0,0,s,0,0);layer.globalCompositeOperation='source-over';layer.globalAlpha=1;
 layer.clearRect(0,0,512,90);
 layer.fillStyle=colour[key];layer.fillRect(7,7,498,76);
 for(let j=0;j<70;j++){
  const px=7+next()*498,py=8+next()*74,w=30+next()*150;
  layer.fillStyle=j%2?'rgba(255,240,205,.055)':'rgba(12,8,5,.07)';
  layer.fillRect(px-w/2,py,w,.6+next()*1.7);
 }
 const sun=layer.createLinearGradient(0,7,0,83);
 sun.addColorStop(0,'rgba(255,236,196,.15)');sun.addColorStop(.3,'rgba(255,236,196,0)');
 sun.addColorStop(.72,'rgba(20,12,6,0)');sun.addColorStop(1,'rgba(20,12,6,.2)');
 layer.fillStyle=sun;layer.fillRect(7,7,498,76);
 layer.globalCompositeOperation='destination-out';
 for(let j=0;j<58;j++){
  // Flakes follow the grain and gather along the four edges and the bolts.
  const edge=j%4,t=next(),w=2.5+next()*13,h=.7+next()*2.1;
  const px=edge<2?7+t*498:edge===2?7+next()*9:505-next()*9;
  const py=edge===0?7+next()*3.4:edge===1?83-next()*4.6:7+t*76;
  layer.globalAlpha=.4+.6*next();
  layer.beginPath();layer.ellipse(px,py,w,h,0,0,Math.PI*2);layer.fill();
 }
 for(const [bx,by] of bolts)for(let j=0;j<3;j++){
  layer.globalAlpha=.3+.5*next();
  layer.beginPath();layer.ellipse(bx+(next()-.5)*17,by+(next()-.5)*9,3+next()*7,.7+next()*1.4,0,0,Math.PI*2);layer.fill();
 }
 for(let j=0;j<9;j++){
  layer.globalAlpha=.16+.3*next();
  const px=7+next()*498,py=(j%2?9:60)+next()*22,w=12+next()*46;
  layer.fillRect(px,py,w,.5+next()*.6);
 }
 layer.globalAlpha=1;layer.globalCompositeOperation='source-over';
 ink.save();ink.setTransform(1,0,0,1,0,0);ink.globalAlpha=.68;ink.drawImage(layer.canvas,x*s,y*s);ink.restore();
 // Iron weeps a brown line below each bolt, and dust settles on the bottom rail.
 for(const [bx,by] of bolts){
  const run=ink.createLinearGradient(0,by,0,by+17+next()*12);
  run.addColorStop(0,'rgba(52,22,8,.5)');run.addColorStop(1,'rgba(52,22,8,0)');
  ink.fillStyle=run;ink.fillRect(bx-2.6,by,5.2,30);
  const ring=ink.createRadialGradient(bx,by+.8,4.2,bx,by+.8,10.5);
  ring.addColorStop(0,'rgba(20,10,5,.56)');ring.addColorStop(1,'rgba(20,10,5,0)');
  ink.fillStyle=ring;ink.fillRect(bx-11,by-11,22,23);
 }
 const dust=ink.createLinearGradient(0,70,0,90);
 dust.addColorStop(0,'rgba(34,20,11,0)');dust.addColorStop(1,'rgba(34,20,11,.3)');
 ink.fillStyle=dust;ink.fillRect(0,70,512,20);
 // Drying checks open from the end grain. They stop before the lettering.
 const checks=[];
 for(let j=0;j<6;j++){
  const right=j%2,len=9+next()*26,py=5+next()*80,slope=(next()-.5)*2.4;
  checks.push([right?512:0,py,right?512-len:len,py+slope]);
 }
 ink.strokeStyle='rgba(24,10,4,.62)';ink.lineCap='round';
 for(const [a,b,c,d] of checks){ink.lineWidth=.75;ink.beginPath();ink.moveTo(a,b);ink.lineTo(c,d);ink.stroke()}
 ink.strokeStyle='#d2b079';ink.lineWidth=2;ink.strokeRect(9,9,494,72);
 arrowPath(ink,arrow);ink.fillStyle='#ffe5a9';ink.fill();
 ink.font=face;ink.textAlign='center';ink.textBaseline='middle';ink.lineWidth=4;ink.lineJoin='miter';
 ink.strokeStyle='#342517';ink.fillStyle='#fff5d6';
 const tx=arrow===1?216:296;
 ink.strokeText(label,tx,48,344);ink.fillText(label,tx,48,344);
 ink.restore();

 // Depth of cut. Each pass shrinks the shape a little, building a V groove
 // from the outline inwards without relying on canvas filters.
 cut.save();place(cut);cut.beginPath();cut.rect(0,0,512,90);cut.clip();
 cut.globalCompositeOperation='lighter';
 cut.strokeStyle='#fff';cut.lineCap='round';
 for(const [w,a] of [[3.4,.2],[2.1,.2],[1,.22]]){cut.globalAlpha=a;cut.lineWidth=w;cut.strokeRect(9,9,494,72)}
 for(const [a,b,c,d] of checks)for(const [w,alpha] of [[1.9,.22],[.8,.5]]){
  cut.globalAlpha=alpha;cut.lineWidth=w;cut.beginPath();cut.moveTo(a,b);cut.lineTo(c,d);cut.stroke();
 }
 cut.globalAlpha=.07;cut.lineWidth=.7;
 for(let j=0;j<46;j++){
  const px=next()*600-80,py=next()*90,w=40+next()*190;
  cut.beginPath();cut.moveTo(px,py);cut.lineTo(px+w,py+next()*3-1.5);cut.stroke();
 }
 cut.restore();
 const levels=5,step=.62;
 for(let j=0;j<levels;j++){
  layer.setTransform(s,0,0,s,0,0);layer.globalCompositeOperation='source-over';layer.globalAlpha=1;
  layer.clearRect(0,0,512,90);
  layer.fillStyle='#fff';layer.strokeStyle='#fff';layer.lineJoin='round';
  layer.font=face;layer.textAlign='center';layer.textBaseline='middle';
  arrowPath(layer,arrow);layer.fill();layer.fillText(label,tx,48,344);
  if(j){
   layer.globalCompositeOperation='destination-out';layer.lineWidth=2*j*step;
   arrowPath(layer,arrow);layer.stroke();layer.strokeText(label,tx,48,344);
  }
  cut.save();cut.setTransform(1,0,0,1,0,0);cut.globalCompositeOperation='lighter';cut.globalAlpha=.92/levels;
  cut.drawImage(layer.canvas,x*s,y*s);cut.restore();
 }
}
// A carpenter's daisy wheel, stepped out with dividers on a brass plate.
function waymark(ink,cut,x,y,s,next){
 for(const ctx of [ink,cut]){ctx.save();ctx.setTransform(s,0,0,s,x*s,y*s);ctx.beginPath();ctx.rect(0,0,90,90);ctx.clip()}
 ink.fillStyle='#b9b9b9';ink.fillRect(0,0,90,90);
 for(let j=0;j<150;j++){
  const a=next()*Math.PI*2,r=4+next()*44,l=.1+next()*.5;
  ink.strokeStyle=j%2?'rgba(255,255,255,.1)':'rgba(0,0,0,.1)';ink.lineWidth=.5;
  ink.beginPath();ink.arc(45,45,r,a,a+l);ink.stroke();
 }
 const tarnish=ink.createRadialGradient(45,45,22,45,45,47);
 tarnish.addColorStop(0,'rgba(40,52,38,0)');tarnish.addColorStop(1,'rgba(40,52,38,.42)');
 ink.fillStyle=tarnish;ink.fillRect(0,0,90,90);
 const lines=ctx=>{
  const R=26;
  ctx.beginPath();ctx.arc(45,45,R,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(45,45,34,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(45,45,36.6,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<6;i++){
   const a=Math.PI/6+i*Math.PI/3,cx=45+R*Math.cos(a),cy=45+R*Math.sin(a);
   ctx.beginPath();ctx.arc(cx,cy,R,a+Math.PI*2/3,a+Math.PI*4/3);ctx.stroke();
  }
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,r0=i%6?31.3:29.4;
   ctx.beginPath();ctx.moveTo(45+r0*Math.cos(a),45+r0*Math.sin(a));ctx.lineTo(45+34*Math.cos(a),45+34*Math.sin(a));ctx.stroke();
  }
  ctx.beginPath();ctx.arc(45,45,1.3,0,Math.PI*2);ctx.stroke();
 };
 ink.strokeStyle='rgba(34,24,12,.8)';ink.lineWidth=1.25;ink.lineCap='round';lines(ink);
 cut.globalCompositeOperation='lighter';cut.strokeStyle='#fff';cut.lineCap='round';
 for(const [w,a] of [[2.3,.25],[1.3,.3],[.6,.3]]){cut.lineWidth=w;cut.globalAlpha=a;lines(cut)}
 ink.restore();cut.restore();
}
// rows: [label, arrow, colour key]. The cell after the last face holds the waymark.
export function paintFaces(rows,size=2048){
 const s=size/1024,ink=sheet(size,size),cut=sheet(size,size),layer=sheet(512*s,90*s);
 ink.fillStyle='#543b24';ink.fillRect(0,0,size,size);
 cut.fillStyle='#000';cut.fillRect(0,0,size,size);
 let seed=9391;
 const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let r=0;r<rows.length;r++)board(ink,cut,layer,rows[r],512*(r%2),90*(r>>1),s,next);
 waymark(ink,cut,512*(rows.length%2),90*(rows.length>>1),s,next);
 const data=ink.getImageData(0,0,size,size).data,depth=cut.getImageData(0,0,size,size).data;
 const out=new Uint8Array(data.length);
 out.set(data);
 for(let i=0;i<out.length;i+=4)out[i+3]=depth[i];
 // Release the three working canvases at once.
 for(const ctx of [ink,cut,layer])ctx.canvas.width=ctx.canvas.height=1;
 const texture=new T.DataTexture(out,size,size,T.RGBAFormat,T.UnsignedByteType);
 texture.name='Road post faces';
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
 texture.generateMipmaps=true;texture.anisotropy=8;texture.flipY=false;
 texture.needsUpdate=true;
 texture.onUpdate=()=>{texture.image.data=null;texture.onUpdate=null};
 return texture;
}
