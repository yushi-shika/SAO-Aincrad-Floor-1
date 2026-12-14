// Plains market stall produce, vegetables, hearth bread and wooden crates
// in three LOD levels (detail 0 far, 1 mid, 2 close).
// Uses indexed smooth shells with authored octahedral normals compatible with
// craft.js / craft-material.js (zero new textures or shader changes).
import {species,speciesFor,mould,frame,bendAt} from './market-square-goods-forms.js';
import {layouts} from './market-square-goods-layouts.js';
import {paletteEntry,glazeMix,glazeTone,glazeEase,glazedMesh} from './goods-glaze.js';
import {drawCrateBed,drawArtisanLoaf} from './market-bakehouse.js';
import {sculptSquashShell,drawSquashPeduncle,sculptCabbageHeart,drawSavoyCabbageLeaves} from './produce-finish.js';
const {sin,cos,hypot,PI,min,max,abs}=Math,tau=2*PI;

const boxEnd=['cedar','#965c36'],boxEdge=['oak','#ac764d'];
const bedSkirt=['rope','#6c4b2d'];
const breadRimLod1=['packing','#a58f70'];
const stalkWood=['crumb','#4b331e'],driedCalyx=['crumb','#39281a'];
const citrusButton=['crumb','#4f6e2b'],navelDot=['crumb','#8c5a22'];
const squashStem=['crumb','#544a2a'],squashCut=['crumb','#7a6c40'];
const eggplantSheen=['crumb','#55305b'];

const skins=species.map(s=>({
 tones:s.tones.map(t=>[s.skin,t]),
 shade:[s.skin,s.shade],
 hollow:['crumb',s.hollow],
 bloom:s.bloom?s.bloom.map(t=>['crumb',t]):null,
 blush:s.blush?s.blush.map(t=>['crumb',t]):null,
 cleft:s.cleft?['crumb',s.cleft]:null,
 leaves:s.leafTone?s.leafTone.map(t=>['petal',t]):null
}));

// Shared triangle index buffer per (around, inner, capTop) topology.
const topologyCache=new Map();
function shellIndices(around,inner,capTop){
 const key=around*1024+inner*2+(capTop?1:0);
 let idx=topologyCache.get(key);
 if(idx)return idx;
 const f=[];
 const bottom=inner*around;
 // Bottom cap fan (outward downward winding).
 for(let j=around-1;j>=0;j--)f.push(bottom,j,(j+around-1)%around);
 // Side rings (outward radial winding).
 for(let q=0;q<inner-1;q++){
  const a=q*around,b=a+around;
  for(let j=0;j<around;j++){
   const h=(j+1)%around;
   f.push(a+j,a+h,b+h,a+j,b+h,b+j);
  }
 }
 // Optional top cap in same material (used for bread, cabbage heart, mandarin).
 if(capTop){
  const top=bottom+1,last=(inner-1)*around;
  for(let j=0;j<around;j++)f.push(top,last+j,last+(j+1)%around);
 }
 idx=new Uint16Array(f);
 topologyCache.set(key,idx);
 return idx;
}

// Helper: fan around first vertex (craft.js uses first, second and last for plane).
function fan(k,p,n,mat){
 k.face(p,mat,n);
 const last=p.length-1;
 k.face([p[0],p[last],p[1]],mat,[n[0],n[last],n[1]]);
}

// Curved arched leaf blade points from stalk tip.
function leafBlade(k,tip,bearing,length,width,matLight,matDark){
 const c=cos(bearing),s=sin(bearing),rib=[],left=[],right=[];
 for(const [t,w] of [[0,0],[.34,.5],[.7,.42],[1,0]]){
  const h=length*(.64*t-.78*t*t),x=tip[0]+c*length*t,y=tip[1]+s*length*t,z=tip[2]+h,e=w*width,lift=.28*e;
  rib.push([x,y,z]);
  left.push([x-s*e,y+c*e,z+lift]);
  right.push([x+s*e,y-c*e,z+lift]);
 }
 const up=[0,0,1],nl=[.44*s,-.44*c,.898],nr=[-.44*s,.44*c,.898];
 k.face([rib[0],rib[1],left[1]],matLight,[up,up,nl]);
 k.face([rib[1],rib[2],left[2],left[1]],matLight,[up,up,nl,nl]);
 k.face([rib[2],rib[3],left[2]],matLight,[up,up,nl]);
 k.face([rib[0],right[1],rib[1]],matDark,[up,nr,up]);
 k.face([rib[1],right[1],right[2],rib[2]],matDark,[up,nr,nr,up]);
 k.face([rib[2],right[2],rib[3]],matDark,[up,nr,up]);
}

// Sculpted curved woody or green stalk with smooth normals.
function drawStalk(k,at,to,axis,pts,radii,sides,mat,capMat=mat){
 const rings=[];
 for(let q=0;q<pts.length;q++){
  const r=radii[q],ring=[],flare=q===pts.length-1?.894:1;
  for(let j=0;j<sides;j++){
   const t=tau*j/sides+.35,c=cos(t),s=sin(t);
   ring.push([
    at(pts[q][0]+r*c,pts[q][1]+r*s,pts[q][2]),
    to(flare*c,flare*s,q===pts.length-1?.447:0)
   ]);
  }
  rings.push(ring);
 }
 for(let q=0;q<rings.length-1;q++){
  const a=rings[q],b=rings[q+1];
  for(let j=0;j<sides;j++){
   const h=(j+1)%sides;
   k.face([a[j][0],a[h][0],b[h][0],b[j][0]],mat,[a[j][1],a[h][1],b[h][1],b[j][1]]);
  }
 }
 k.face(rings[rings.length-1].map(v=>v[0]),capMat,rings[rings.length-1].map(()=>axis));
}

// Sculpted cupped outer wrapper leaves for savoy cabbage.
function drawCabbageLeaves(k,at,to,sort,seed,R,bed){
 drawSavoyCabbageLeaves(k,at,to,sort,seed,R,bed);
}

// Sculpted 5-pointed leafy green calyx cap + curved green stem for purple eggplants.
function drawEggplantCap(k,at,to,sort,high){
 const {tone,dark,stem,stemLen,stemLean}=sort.calyxCap;
 const matCap=['petal',tone],matDark=['crumb',dark],matStem=['crumb',stem];
 const [bx]=bendAt(sort,high);
 const zTop=high+.02,zMid=high-.14,zTip=high-.50;
 const [bxMid]=bendAt(sort,zMid),[bxTip]=bendAt(sort,zTip);
 // 5 pointed overlapping sepals hugging the tapered shoulder.
 for(let j=0;j<5;j++){
  const a=tau*j/5+.2,al=a-.56,ar=a+.56;
  const rTop=.24,rMid=.47,rTip=.64;
  const pTopL=at(bx+rTop*cos(al),rTop*sin(al),zTop);
  const pTopR=at(bx+rTop*cos(ar),rTop*sin(ar),zTop);
  const pMidL=at(bxMid+rMid*cos(al*.85+a*.15),rMid*sin(al*.85+a*.15),zMid);
  const pMidR=at(bxMid+rMid*cos(ar*.85+a*.15),rMid*sin(ar*.85+a*.15),zMid);
  const pTip=at(bxTip+rTip*cos(a),rTip*sin(a),zTip);
  const nMid=to(cos(a)*.85,sin(a)*.85,.52);
  const nTip=to(cos(a)*.94,sin(a)*.94,.34);
  const nL=to(cos(al)*.85,sin(al)*.85,.52),nR=to(cos(ar)*.85,sin(ar)*.85,.52);
  k.face([pTopL,pMidL,pMidR,pTopR],j%2?matCap:matDark,[nL,nMid,nMid,nR]);
  k.face([pMidL,pTip,pMidR],matCap,[nMid,nTip,nMid]);
 }
 // Stout curved green peduncle stem rising from the calyx collar.
 const pts=[[bx,0,high-.04],[bx+stemLean*.42,0,high+stemLen*.52],[bx+stemLean,0,high+stemLen]];
 drawStalk(k,at,to,to(0,0,1),pts,[.16,.11,.13],5,matStem,matDark);
}

// Fineness [around, bands] per species and visibility grade (1=tucked inner, 2=hero/outer/upper).
function meshFineness(sp,grade){
 if(sp===2)return [45,13]; // 9 deep heirloom pumpkin ribs (5 verts per rib)
 if(sp===4)return [32,13]; // layered savoy cabbage heart (+ thick 3D wrapper leaves)
 if(sp===5)return grade>=2?[16,9]:[10,6]; // damson plums (bloom + cleft detail)
 if(sp===6)return [14,9];  // curved eggplants
 return grade>=2?[14,9]:[10,7]; // apples, mandarins, pears
}

// Render one detailed produce item at LOD2.
function drawItem(k,sp,row,seed,bed){
 if(sp===7||sp===8){
  drawArtisanLoaf(k,sp,row,seed,bed);
  return;
 }
 const [x4,y4,z4,sc3,b3,l3,r3,toneIdx,flags,leaf3]=row;
 const x=x4*1e-4,y=y4*1e-4,z=z4*1e-4,scale=sc3*1e-3;
 const sort=species[sp],skin=skins[sp],R=sort.radius*scale;
 const M=frame(b3*1e-3,l3*1e-3,r3*1e-3);
 const grade=flags&3;
 const [around,bands]=meshFineness(sp,grade);
 const form=mould(sp,around,bands),{point,normal,inner,low,high,topPole,botPole,topNorm,botNorm}=form;
 const at=(a,b,c)=>[x+R*(a*M[0]+b*M[3]+c*M[6]),y+R*(a*M[1]+b*M[4]+c*M[7]),z+R*(a*M[2]+b*M[5]+c*M[8])];
 const to=(a,b,c)=>[a*M[0]+b*M[3]+c*M[6],a*M[1]+b*M[4]+c*M[7],a*M[2]+b*M[5]+c*M[8]];
 const tone=skin.tones[toneIdx%skin.tones.length];
 const capTop=!!(sort.button||sort.wrapper);

 const corners=shellIndices(around,inner,capTop);
 if(sp===2){
  const sq=sculptSquashShell(form,around,seed,at,to,bed,toneIdx);
  glazedMesh(k,sq.P,tone,sq.N,corners,sq.colors);
  if((flags&16)&&(sort.eye||sort.navel)){
   const r=sort.eye||sort.navel,pts=sort.eye?10:6;
   const basin=hypot(point[0]-botPole[0],point[1]-botPole[1])||.2;
   const fall=(point[2]-low)/basin;
   const down=to(...botNorm);
   const p=[at(botPole[0],botPole[1],low-.016)],n=[down];
   for(let j=pts-1;j>=0;j--){
    const t=tau*j/pts,d=sort.eye&&j%2?.44*r:r;
    p.push(at(botPole[0]+d*cos(t),botPole[1]+d*sin(t),low+fall*d-.016));
    n.push(down);
   }
   fan(k,p,n,sort.eye?driedCalyx:navelDot);
  }
  drawSquashPeduncle(k,at,to,sort,seed,sq,around,inner);
  return;
 }
 if(sp===4){
  const cb=sculptCabbageHeart(form,around,seed,at,to,bed,toneIdx);
  glazedMesh(k,cb.P,tone,cb.N,corners,cb.colors);
  drawCabbageLeaves(k,at,to,sort,seed,R,bed);
  return;
 }

 const P=[],N=[];
 for(let o=0;o<point.length;o+=3){
  P.push(at(point[o],point[o+1],point[o+2]));
  N.push(to(normal[o],normal[o+1],normal[o+2]));
 }
 const axis=to(...topNorm),down=to(...botNorm);
 P.push(at(...botPole));N.push(down);
 if(capTop){P.push(at(...topPole));N.push(axis)}

 // One connected surface. Interpolate the pigments in the same chart as
 // the normals so twilight, the shaded underside and the suture meet softly.
 const colors=new Uint8Array(P.length*3);
 const base=paletteEntry(tone),shade=paletteEntry(skin.shade);
 const plum=sp===5;
 const bloom=plum&&paletteEntry(skin.bloom[(seed+toneIdx)%skin.bloom.length]);
 const blush=plum&&paletteEntry(skin.blush[(seed*3+toneIdx)%skin.blush.length]);
 const cleft=plum&&paletteEntry(skin.cleft);
 const sheen=sp===6&&paletteEntry(eggplantSheen);
 const band=sp===2||sp===4?.034:.024;
 for(let i=0;i<P.length;i++){
  const nz=N[i][2],h=P[i][2]-bed;
  let c=base;
  if(plum){
   const th=tau*(i%around)/around;
   const shoulder=i>=inner*around?0:1-glazeEase(.66,.996,abs(normal[3*i+2]));
   const wave=shoulder*(sin(th+seed*.73)+.42*cos(2*th-seed))+.55*nz;
   c=glazeMix(c,blush,.83*glazeEase(.02,1.2,-wave));
   c=glazeMix(c,bloom,.54*glazeEase(-.05,1.32,wave)*glazeEase(-.33,.51,nz));
   c=glazeMix(c,cleft,.6*shoulder*(1-glazeEase(.03,.44,min(th,tau-th))));
  }else if(sp===6)c=glazeMix(c,sheen,glazeEase(.03,.86,nz));
  const lit=glazeEase(-.64,.13,nz)*(.60+.40*glazeEase(.003,band,h));
  glazeTone(colors,i,glazeMix(shade,c,lit));
 }
 glazedMesh(k,P,plum?['damson',tone[1]]:tone,N,corners,colors);

 // Top stem hollow disc in its own russet/calyx colour (apples, pears, squash, plums, eggplants).
 const last=(inner-1)*around;
 if(!capTop){
  const p=[at(...topPole)],n=[axis];
  for(let j=0;j<around;j++){p.push(P[last+j]);n.push(N[last+j])}
  fan(k,p,n,skin.hollow);
 }

 // Dried blossom calyx star (on tilted apples, pears, mandarins, squash).
 if((flags&16)&&(sort.eye||sort.navel)){
  const r=sort.eye||sort.navel,pts=sort.eye?10:6;
  const basin=hypot(point[0]-botPole[0],point[1]-botPole[1])||.2;
  const fall=(point[2]-low)/basin;
  const p=[at(botPole[0],botPole[1],low-.016)],n=[down];
  for(let j=pts-1;j>=0;j--){
   const t=tau*j/pts,d=sort.eye&&j%2?.44*r:r;
   p.push(at(botPole[0]+d*cos(t),botPole[1]+d*sin(t),low+fall*d-.016));
   n.push(down);
  }
  fan(k,p,n,sort.eye?driedCalyx:navelDot);
 }

 // Green 5-star calyx button for mandarins/oranges.
 if(sort.button){
  const r=sort.button,rim=hypot(point[last*3]-topPole[0],point[last*3+1]-topPole[1])||.2;
  const fall=(point[last*3+2]-high)/rim;
  const p=[at(topPole[0],topPole[1],high+.016)],n=[axis];
  for(let j=0;j<10;j++){
   const t=tau*j/10,d=j%2?.48*r:r;
   p.push(at(topPole[0]+d*cos(t),topPole[1]+d*sin(t),high+fall*d+.014));
   n.push(axis);
  }
  fan(k,p,n,citrusButton);
 }

 // Curved 5-sided flared woody peduncle for heirloom autumn squash.
 if(sort.peduncle){
  const [foot,len,lean,rFoot,rTip]=sort.peduncle;
  const pts=[[0,0,foot-.03],[lean*.35,0,foot+len*.55],[lean,0,foot+len]];
  drawStalk(k,at,to,axis,pts,[rFoot*1.35,rFoot*.78,rTip],5,squashStem,squashCut);
 }

 // Sculpted cupped wrapper leaves for savoy cabbage.
 if(sort.wrapper)drawCabbageLeaves(k,at,to,sort,seed,R,bed);

 // 5-lobed green calyx cap + curved stem for purple eggplants.
 if(sort.calyxCap)drawEggplantCap(k,at,to,sort,high);

 // Woody stalk + optional folded sunlit leaf for apples, pears, mandarins, plums.
 if((flags&4)&&sort.stalk){
  const [foot,len,lean,rFoot,rTip]=sort.stalk;
  const [bx]=bendAt(sort,foot);
  const pts=[[bx,0,foot-.04],[bx+lean*.38,0,foot+len*.55],[bx+lean,0,foot+len]];
  drawStalk(k,at,to,axis,pts,[rFoot,rFoot*.82,rTip],3,stalkWood);
  if((flags&8)&&sort.leaf&&skin.leaves){
   const tip=at(...pts[2]);
   leafBlade(k,tip,leaf3*1e-3,sort.leaf[0]*R,sort.leaf[1]*R,skin.leaves[0],skin.leaves[1]);
  }
 }
}

// Smooth ellipsoidal dome/pillow helper for LOD1 and LOD0 (indexed, outward normals).
function drawMound(k,cx,cy,z0,rx,ry,h,mat,around,bands){
 const P=[],N=[];
 for(let q=0;q<bands;q++){
  const phi=(q/(bands-1))*PI*.5,cp=cos(phi),sp=sin(phi);
  for(let j=0;j<around;j++){
   const t=tau*j/around,ct=cos(t),st=sin(t);
   P.push([cx+rx*cp*ct,cy+ry*cp*st,z0+h*sp]);
   let nx=cp*ct/rx,ny=cp*st/ry,nz=sp/h;
   const inv=1/(hypot(nx,ny,nz)||1);
   N.push([nx*inv,ny*inv,nz*inv]);
  }
 }
 const topIdx=bands*around;
 P.push([cx,cy,z0+h]);N.push([0,0,1]);
 const f=[];
 for(let q=0;q<bands-1;q++){
  const a=q*around,b=a+around;
  for(let j=0;j<around;j++){
   const g=(j+1)%around;
   f.push(a+j,a+g,b+g,a+j,b+g,b+j);
  }
 }
 const last=(bands-1)*around;
 for(let j=0;j<around;j++)f.push(topIdx,last+j,last+(j+1)%around);
 if(k.indexed)k.indexed(P,mat,N,new Uint16Array(f));
 else for(let i=0;i<f.length;i+=3){
  k.face([P[f[i]],P[f[i+1]],P[f[i+2]]],mat,[N[f[i]],N[f[i+1]],N[f[i+2]]]);
 }
}

// Wooden crate + item-aligned contact-occlusion bedding at LOD2 (preserves exact exterior footprint & height).
function drawCrate(a,wide,bed,isBread,sp,layout){
 const w=wide*.5;
 // Slatted wooden crate seated cleanly on the counter top (z=0).
 for(const s of [-1,1]){
  a.box(0,s*.311,0,wide,.037,.092,boxEnd);
  a.box(0,s*.313,.099,wide,.040,.119,boxEdge);
  a.box(s*(w-.021),0,0,.043,.593,.236,boxEnd);
  a.box(s*(w-.058),-.343,.014,.055,.021,.212,'walnut');
  for(const h of [.052,.185]){
   const t=s*(w-.058);
   a.face([[t-.01,-.354,h],[t,-.354,h+.012],[t+.01,-.354,h],[t,-.354,h-.012]],'brass');
  }
 }
 drawCrateBed(a,wide,bed,isBread,sp,layout);
 // Inner skirt down to counter so no bright gap shows through crate slats.
 const A=w-.041,B=.292;
 const pts=[[-A,-B,bed],[A,-B,bed],[A,B,bed],[-A,B,bed]];
 for(let i=0;i<4;i++){
  const p=pts[i],q=pts[(i+1)%4];
  a.face([[p[0],p[1],.003],[q[0],q[1],.003],q,p],bedSkirt);
 }
}

// Four smaller lots on the weigh-house counter. The usable depth from
// the walnut backing to the oak nosing is 577 mm. Scale the contents
// with the crates so the packing clearance survives at this size.
export function exchangeLots(a){
 const s=.777,scale=([x,y,z])=>[s*x,s*y,s*z];
 for(let j=0;j<4;j++){
  const k=a.frame((j-1.5)*.714,-.663,1.022);
  const lot={
   detail:a.detail,frame:()=>lot,
   face:(p,m,n)=>k.face(p.map(scale),m,n),
   box:(x,y,z,w,d,h,m)=>k.box(s*x,s*y,s*z,s*w,s*d,s*h,m),
   indexed:(p,m,n,i,c)=>k.indexed(p.map(scale),m,n,i,c)
  };
  const variety=[2,3,1,4][j];
  stallGoods(lot,0,0,0,variety,.7682,0,variety);
 }
}

// Main entry point called from quarter-plains.js stall(k,x,y,a,w,tone,goods).
export function stallGoods(k,x,y,z,slotIndex,wide=.768,stallGoodsId=0,crateIdx=0){
 const a=k.frame(x,y,z),w=wide*.5;
 const key=`${stallGoodsId}_${crateIdx}`;
 const layout=layouts[key];
 const sp=layout?layout.sp:speciesFor(slotIndex,stallGoodsId);
 const skin=skins[sp];
 const topH=layout?layout.top*1e-4:.34;
 const bed=layout?layout.bed:.166;
 const isBread=sp===7||sp===8;

 // LOD 0 (far > 140m): lightweight crate + single smooth coloured produce crown.
 if(k.detail===0){
  a.box(0,0,0,wide,.655,.205,boxEnd);
  const h=max(.06,topH-.185);
  drawMound(a,0,0,.185,w-.055,.265,h,skin.tones[0],6,2);
  return;
 }

 // LOD 1 (mid 46..184m): simplified crate + sculpted multi-lobe produce display matching LOD2.
 if(k.detail===1){
  a.box(0,0,0,wide,.655,.195,boxEnd);
  a.box(0,0,.195,wide+.006,.662,.024,isBread?breadRimLod1:boxEdge);
  const lobes=layout?.lobes||[[-w*.5,topH*1e4],[0,topH*1e4],[w*.5,topH*1e4]];
  const rx=(wide-.11)/lobes.length*.72,ry=.245;
  for(let i=0;i<lobes.length;i++){
   const lx=lobes[i][0]*1e-4,lz=lobes[i][1]*1e-4;
   const h=max(.055,lz-.178);
   drawMound(a,lx,0,.178,rx,ry,h,skin.tones[i%skin.tones.length],8,3);
  }
  return;
 }

 // LOD 2 (close < 72m): full wooden crate, contact-shaded straw/couche bedding, and sculpted produce/bread.
 drawCrate(a,wide,bed,isBread,sp,layout);
 if(!layout)return;
 for(let i=0;i<layout.items.length;i++){
  drawItem(a,sp,layout.items[i],stallGoodsId*31+crateIdx*13+i*7,bed);
 }
}
