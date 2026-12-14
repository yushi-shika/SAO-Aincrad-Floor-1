// A single strip of linen. The return at the back and the part hanging
// over the split log use the same arc measurement and the same warp.
import {C,join} from './west-verge-kit.js';
import {patch} from './west-hay-kit.js';
import {kilnJar} from './kiln-ware.js';
import {sweep,rail,unit,minus,cross} from './spring-carving.js';
const {sin,cos,PI,hypot,abs,min,max}=Math;
const tau=2*PI,map=(n,f)=>Array.from({length:n},(_,i)=>f(i));

export function towelRows(detail){
 const W=detail===2?22:10;
 const path=[];
 const add=(y,z,d=0)=>path.push([y,z,d]);
 const ny=detail===2?7:5,r=.0108;
 for(let j=0;j<ny;j++)add(-.154+.262*j/ny,.0021);
 const back=detail===2?5:3;
 for(let j=0;j<=back;j++){
  const a=PI*j/back;
  add(.108+r*sin(a),.0021+r*(1.-cos(a)));
 }
 for(let j=1;j<ny;j++)add(.108-.269*j/ny,.0021+2*r);
 const hem=detail===2?6:3;
 for(let j=0;j<=hem;j++){
  const a=PI*.5*j/hem;
  add(-.161-.034*sin(a),.0021+2*r-.034*(1-cos(a)));
 }
 const fall=detail===2?7:3;
 for(let i=1;i<=fall;i++){
  const t=i/fall;
  add(-.195-.011*sin(t*1.67),-.0103-.146*t,t);
 }
 const steps=[];
 const grid=path.map(([y,z,d],i)=>{
  steps.push(i?steps.at(-1)+hypot(y-path[i-1][0],z-path[i-1][1]):0);
  return map(W+1,j=>{
   const u=2*j/W-1,arc=steps[i];
   const pleat=sin(9.1*u+2*arc)+.33*cos(18.3*u-6.1*arc)+.22*sin(25.1*u+.9);
   const shift=sin(17.82*arc+2.16*u)+.42*cos(11.6*u+11*arc);
   const upper=min(1,max(0,(z-.003)/.018));
   const x=-.309+.162*u+.018*(y+.06)+.004*shift+.022*d*d;
   const h=z+upper*(.006*pleat+.0029*shift)+d*(.013*u+.004*pleat);
   return [x, y+.009*u*min(1,(y+.18)/.08)+d*(.009*pleat-.004*shift), h];
  });
 });
 return {grid,steps,W};
}

// The long edge bindings and hand-knotted fringe meet the very last
// row of vertices. This keeps every tassel attached on the return side.
function linen(k){
 const {grid,steps,W}=towelRows(k.detail),vmax=steps.at(-1);
 patch(k,grid,(i,j)=>['linen',i<(k.detail===2?8:5)?'#ab8e71':'#d9c9a4'],false,
       (q,i,j)=>[.324*j/W,vmax-steps[i]],'homespun');
 if(k.detail<2)return;
 for(const r of [0,W])sweep(k,grid.map(q=>[...q[r],.00227]),['rope','#644029'],5,[1,0,0]);
 for(const [i,b] of [[0,.0021],[grid.length-1,.00265]]){
  sweep(k,grid[i].map(q=>[...q,b]),['rope',i?'#91553b':'#85644d'],5,[0,0,1]);
 }
 const end=grid.at(-1);
 for(let j=0;j<=W;j++){
  const [x,y,z]=end[j],w=sin(4.72*j+.12),t=.018+.006*sin(4.32*j);
  const f=cos(6.48*j),d=j%7===6?['rope','#6a4331']:['rope','#dbcaab'];
  sweep(k,[[x,y,z,.00165],[x+.0008*w,y,z-.0037,.0021],
           [x+.0012*w,y+.0016*f,z-.006,.00134],[x+.002*w,y+.002*f,z-.61*t,.00172],
           [x+.004*w,y+.001*f,z-t,.00057]],d,4);
 }
}

export function hempLine(fine){
 const points=[],n=fine?96:54;
 const turns=4.16,r=.0077;
 for(let j=0;j<=n;j++){
  const u=j/n,a=turns*(1.-u)*tau;
  const R=.023+.082*u+.00193*sin(3*a+.16);
  points.push([.375+R*cos(a),-.004+R*.98*sin(a),r]);
 }
 for(let i=1;i<=18;i++){
  const t=i/18;
  points.push([.4803-.014*t*t,-.004-.1762*t,r]);
 }
 // Carry the line fully across the split log before it turns. The
 // centre follows the outer edge with the radius of the rope to spare.
 const m=fine?9:4,turn=.0158;
 for(let j=1;j<=m;j++){
  const a=(PI*.5)*j/m;
  points.push([.4663-.0038*sin(a),-.1802-turn*sin(a),r-turn*(1-cos(a))]);
 }
 for(let j=1;j<=18;j++){
  const t=j/18;
  points.push([.4625-.016*t-.003*sin(6.28*t),-.196-.006*t*t,r-turn-.1522*t]);
 }
 return points;
}
function hemp(k){
 const fine=k.detail===2,points=hempLine(fine);
 const twine=['rope','#aa804b'];
 if(!fine){
  sweep(k,points.map(q=>[...q,.0077]),twine,5,[0,0,1]);return;
 }
 // One shared tube. The two chart distances describe arc and twist
 // as the rope bends, right through the vertical part of the tail.
 let d=0,A=[0,0,1];
 const arclength=[],sides=8;
 const grid=points.map((v,i)=>{
  const prev=points[max(i-1,0)],t=unit(minus(points[min(i+1,points.length-1)],prev));
  const B=unit(cross(t,A));A=cross(B,t);
  d+=hypot(...minus(v,prev));
  arclength.push(d);
  return map(sides,j=>{
   const a=tau*j/sides;
   const r=.00771+.00031*cos(3.*(a-tau*d/.054));
   return v.map((x,l)=>x+r*(cos(a)*A[l]+sin(a)*B[l]));
  });
 });
 // One revolution occupies a full unit so the final sample matches
 // the first across the seam, without interpolating a phase jump.
 patch(k,grid,()=>twine,true,(q,i,j)=>[j/sides,arclength[i]],'laidCord');
 for(const i of [0,points.length-1])k.face(grid[i],C.cord);
 const [x,y,z]=points.at(-1);
 for(let j=0;j<4;j++){
  const pts=map(13,i=>[x+.008*cos(tau*i/12)+.0003*j,y+.008*sin(tau*i/12),z+.005+.0024*j,.00138]);
  sweep(k,pts,C.twine,4,[0,0,1]);
 }
 for(let j=0;j<7;j++)sweep(k,[[x+.004*cos(j),y+.004*sin(j),z+.002,.002],
   [x+.005*cos(j),y+.005*sin(j),z-.007,.0016],
   [x+.008*cos(j),y+.007*sin(j),z-.016-.004*cos(3*j),.00064]],C.hemp,3);
}

// Vertices clustered along the objects where diffuse contact changes.
// The long faces of the split log can otherwise interpolate only between
// four exposed corners. The same knots set the pigment and bake samples.
export function benchTop(k,z){
 const xs=[-.83,-.62,-.535,-.507,-.483,-.467,-.406,-.283,-.201,-.15,-.132,-.108,-.076,-.004,
  .036,...map(10,j=>.059+j*.017),.226,.25,.27,.286,.319,.352,.39,.431,.453,.461,.473,.483,.497,.522,.56,.606,.83];
 const ys=[-.18,-.159,-.14,-.119,-.103,-.087,-.071,-.055,-.039,-.023,-.007,.009,.025,.046,.077,.097,.111,.127,.155,.18];
 const pts=[],C=[],uv=[],idx=[],width=xs.length;
 const shade=(x,y)=>{
  const clothX=x+.309-.018*(y+.06);
  const cloth=Math.max(Math.abs(clothX)-.162,y-.113-.009*clothX/.162);
  const ring=Math.abs(hypot(x-.375,(y+.004)/.98)-.061)-.04;
  const tail=Math.max(abs(x-.465+.083*(y+.13))-.006,y+.012);
  const peg=Math.max(abs(abs(x)-.56)-.023,abs(y)-.023);
  const a=.827,dx=x-.133,dy=y+.055;
  const pin=hypot(dy*cos(a)-dx*sin(a),max(0,abs(dx*cos(a)+dy*sin(a))-.092))-.008;
  const dist=min(ring,tail,cloth,pin,peg);
  return .985-.326*Math.exp(-max(0,dist)*66.);
 };
 for(let j=0;j<ys.length;j++)for(let i=0;i<width;i++){
  const x=xs[i],y=ys[j],f=shade(x,y);
  const o=pts.length;
  pts.push([x,y,z]);uv.push([x,y]);
  C.push(...[196,155,104].map(q=>Math.round(q*f)));
  if(i&&j)idx.push(o-width-1,o,o-1,o-width-1,o-width,o);
 }
 k.indexed(pts,'wood',uv,idx,C);
}

export function benchGoods(b,h){
 const k=b.frame(0,0,h,0);
 linen(k);hemp(k);
 // Short smooth pick for pulling a binding through the sheaf.
 const fid=k.frame(.133,-.055,0,-.827);
 const profile=[[-.1,.007],[-.097,.013],[-.092,.016],[-.083,.016],[-.077,.013],
   [-.068,.012],[-.062,.013],[-.058,.015],[-.048,.016],[-.009,.015],[.066,.010],[.096,.008],[.102,.005],[.103,.002]];
 const turned=profile.map(([u,v])=>[u,0,.016,v]);
 sweep(fid,turned,C.ash,k.detail===2?12:6,[0,0,1]);
 if(k.detail===2)for(let i=0;i<4;i++)fid.rod([-.076+.003*i,0,.016],[-.073+.003*i,0,.016],.01465,C.twine,11);
}

export function springStone(k,x,y,bottom,top){
 const fine=k.detail===2,n=fine?22:11;
 // A dressed, level centre and hand-broken edges. The foot of the jug
 // is supported by the face of the stone at top, all the way around.
 const shape=map(n,i=>{
  const a=tau*i/n,st=.95+.024*cos(a*7)+.048*sin(a*11.3);
  return [.371*st*cos(a),.305*st*sin(a)];
 });
 const course=(amount,h,d=0)=>shape.map(([u,v],i)=>{
  const q=sin(6.44*i+3.56)*d;
  return [x+u*amount+.48*q,y+v*amount,h+q];
 });
 const spread=course(1,bottom),toe=course(.991,top-.054,.012);
 const lip=course(.913,top-.014,.009),flat=course(.83,top);
 join(k,spread,toe,C.stoneC);join(k,toe,lip,C.stoneA);
 join(k,lip,flat,C.stoneA);k.face(flat,C.stoneA);
 if(!fine)return;
 // Tiny broken colonies, clear of the dressed bearing surface.
 for(let i=0;i<23;i++){
  const a=1.15+.48*sin(i*5.47)+i%2*2.56,r=.172+.059*sin(6.76*i)+.009*cos(2.2*i);
  const w=.006+.013*(1+sin(i*2))*.5;
  k.ellipsoid(x+cos(a)*r,y+.85*sin(a)*r,top-.002,w,w*.83,.0048+i%4*.001,
   i%7===4?C.lichen:i%3===0?C.mossA:C.mossB,6,3,i*3.);
 }
}
export function fieldJug(k,x,y,top){
 const j=k.frame(x,y,top,.18),r=.095,h=.251,full=k.detail===2;
 kilnJar(j,0,0,0,r,h,4,0);
 const grip=rail([[.034,0,.226,.012,.014],[.051,0,.228,.009,.013],[.095,0,.218,.008,.012],
    [.117,0,.194,.008,.012],[.12,0,.171,.008,.012],[.109,0,.149,.009,.012],
    [.091,0,.141,.013,.015]],full?3:1);
 sweep(j,grip,['jewel','#4b796e'],full?8:5,[0,1,0]);
 const plug=[[.235,.03],[.248,.036],[.266,.039],[.269,.037]].map(([z,r])=>[0,0,z,r]);
 sweep(j,plug,['oak','#96613c'],full?19:9);
 if(!full)return;
 // Leather stop and the cord keeping the cork attached to the ear.
 const button=rail([[0,0,.267,.014],[0,0,.271,.014],[0,0,.276,.011],[0,0,.284,.011],
   [0,0,.286,.017],[0,0,.29,.016],[0,0,.294,.003]],2);
 sweep(j,button,C.ash,15);
 const halter=map(26,i=>{
  const a=i*tau*1.56/25;
  return [.0134*cos(a),.0134*sin(a),.276+.005*i/25,.00231];
 });
 const thong=[[.037,-.002,.272,.00232],[.049,-.006,.25,.00232],
   [.065,-.011,.239,.00232],[.076,-.014,.223,.00232],
   [.077,-.011,.213,.00232],[.077,.001,.211,.00232],
   [.077,.014,.221,.00232],[.077,.011,.233,.00232],
   [.077,-.004,.236,.00232],[.078,-.015,.23,.00232]];
 // Finish winding where the loose length leaves the peg.
 const align=-tau*1.56;
 for(const p of halter){
  const [x,y]=p;p[0]=x*cos(align)-y*sin(align);p[1]=x*sin(align)+y*cos(align);
 }
 sweep(j,halter.concat(rail([halter.at(-1),...thong],3).slice(1)),C.hemp,5,[.12,.1,1]);
}

