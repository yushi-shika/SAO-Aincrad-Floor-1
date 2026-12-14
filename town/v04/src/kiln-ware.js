// Blue kiln. The same turning drives both the silhouette and the brush
// coordinates. All measurements are in the frame of the table or wheel.
const {cos,sin,PI,atan2,hypot,round}=Math, tau=2*PI;
const colours=['#1a6070','#bd6841','#f1ddb2','#864334','#508578','#335377','#94b3a0'];
const pots=[
 // Normalised height, radial width. Last section is inside the neck.
 [[0,.43],[.014,.46],[.045,.46],[.059,.435],[.093,.52],[.18,.702],[.32,.897],[.45,.986],[.526,1],[.61,.977],[.69,.891],[.765,.713],[.813,.53],[.85,.41],[.889,.385],[.952,.413],[.959,.48],[.982,.493],[.997,.47],[1,.426],[.993,.391],[.976,.38],[.9,.338],[.852,.35],[.81,.417],[.723,.588],[.6,.718],[.585,0]],
 [[0,.412],[.012,.435],[.05,.44],[.075,.49],[.168,.706],[.284,.883],[.394,.976],[.483,1],[.574,.979],[.643,.93],[.722,.809],[.785,.671],[.828,.593],[.858,.586],[.904,.637],[.947,.74],[.96,.784],[.982,.8],[1,.775],[1,.715],[.98,.688],[.94,.638],[.858,.535],[.79,.55],[.67,.74],[.53,.786],[.495,0]],
 [[0,.434],[.01,.464],[.039,.464],[.054,.474],[.104,.538],[.229,.728],[.383,.896],[.487,.969],[.571,1],[.635,.991],[.697,.938],[.754,.793],[.789,.604],[.811,.461],[.837,.391],[.906,.352],[.951,.373],[.965,.418],[.988,.424],[1,.409],[1,.358],[.993,.333],[.973,.326],[.888,.306],[.815,.341],[.749,.56],[.695,.665],[.68,0]],
 [[0,.48],[.014,.492],[.044,.49],[.063,.505],[.195,.641],[.376,.847],[.49,.947],[.597,.996],[.653,1],[.719,.979],[.781,.917],[.835,.824],[.884,.732],[.943,.691],[.946,.736],[.978,.767],[.994,.753],[1,.708],[.997,.666],[.978,.646],[.924,.632],[.815,.704],[.704,.854],[.561,.861],[.545,0]]
];
// Keep a real wall and a narrow, unglazed ring where each one touches
// the wareboard. The interior continues below the shoulder to a closed foot.
for(const profile of pots){
 profile.pop();
 profile.push([.36,.736],[.247,.597],[.157,.509],[.1,.36],[.093,.25],[.09,0]);
}
const shallow=[[0,.399],[.025,.431],[.121,.449],[.193,.561],[.411,.739],[.695,.892],[.862,.976],[.917,.999],[.974,1],[1,.979],[.997,.934],[.971,.908],[.939,.891],[.926,.838],[.72,.734],[.539,.619],[.455,.525],[.405,.451],[.374,.323],[.367,.22],[.365,0]];
function turned(k,x,y,z,r,h,rows,mat,count,flutes=0){
 const plate=mat[0]==='faience',n=count,step=n+1;
 const p=[],uv=[],index=[],a0=k.point(0,0,0),a1=k.point(1,0,0);
 const bearing=atan2(a1[1]-a0[1],a1[0]-a0[0]);
 // Pack two 12-bit pairs in the normal chart. No new vertex stream.
 // A duplicated meridian carries 0 and 1, so paint never crosses a seam.
 const turn=round((.5+bearing/tau)*4096);
 let previous=0;
 for(let j=0;j<rows.length;j++){
  const [t,b]=rows[j];
  const angle=(a,c)=>atan2((rows[a][1]-rows[c][1])*r,(rows[c][0]-rows[a][0])*h);
  const before=j?angle(j-1,j):0,after=j<rows.length-1?angle(j,j+1):PI*.5;
  let slope=j?before+.5*atan2(sin(after-before),cos(after-before)):0;
  if(!b)slope=PI*.5;
  slope=previous+atan2(sin(slope-previous),cos(slope-previous));
  previous=slope;
  const tilt=round((1+slope/tau)*2048);
  for(let i=0;i<=n;i++){
   const f=i/n,a=f*tau;
   const relief=flutes&&t<.875&&t>.069&&j<rows.length*.66?
    .013*(1-cos(flutes*a))*sin((t-.069)*PI/.806):0;
   const R=r*b*(1-relief),dx=cos(a)*R,dy=sin(a)*R;
   p.push(plate?[x+dx,y-t*h,z+dy]:[x+dx,y+dy,z+t*h]);
   uv.push([turn+f*.9375,tilt+(plate?b:t)*.9375]);
   if(j&&i){
    const v=j*step+i;
    index.push(v-step-1,v-step,v-1);
    if(b)index.push(v-step,v,v-1);
   }
  }
 }
 k.indexed(p,mat,uv,index);
}
// Pulled clay, thick at the two joins, flattened where a thumb could rest.
function ear(k,x,y,z,r,h,mat,s,kind){
 const body=kind===0?[[.377,.91],[.65,.943],[.997,.927],[1.128,.856],[1.12,.778],[1.043,.711],[.86,.64]]:
 [[.346,.895],[.64,.917],[.94,.898],[1.093,.857],[1.13,.785],[1.06,.707],[.87,.635]];
 const pts=[],ns=[],idx=[],n=8,steps=13;
 function sample(t){
  const a=Math.min(2*t,1),b=Math.max(0,2*t-1),v=b||a,i=b?3:0,u=1-v;
  return [0,1].map(j=>u*u*u*body[i][j]+3*v*u*u*body[i+1][j]+3*v*v*u*body[i+2][j]+v*v*v*body[i+3][j]);
 }
 for(let j=0;j<=steps;j++){
  const t=j/steps,[u,v]=sample(t),a=sample(Math.max(0,t-.001)),b=sample(Math.min(1,t+.001));
  const dx=s*r*(b[0]-a[0]),dz=h*(b[1]-a[1]),d=hypot(dx,dz),A=-dz/d,B=dx/d;
  const w=r*(.074+.047*(2*t-1)**4);
  for(let i=0;i<n;i++){
   const l=i*tau/n,c=cos(l),q=sin(l),e=hypot(c/.83,q/1.26);
   pts.push([x+s*r*u+w*.83*c*A,y+w*1.26*q,z+h*v+w*.83*c*B]);
   ns.push([c*A/.83/e,q/1.26/e,c*B/.83/e]);
   if(j){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
  }
 }
 k.indexed(pts,['jewel',mat[1]],ns,idx);
}

export function kilnJar(k,x,y,z,r,h,i,kind,ears=false,raw=false){
 const mat=[raw?'slip':'stoneware',raw?'#b07354':colours[i]];
 if(!k.detail){k.post(x,y,z,h,r*.79,['jewel',mat[1]],7,r*.59);return}
 const full=k.detail===2,big=r>.31;
 const rows=pots[kind];
 const profile=full?rows:rows.filter(([t,b],j)=>j===0||b===0||j===2||j===6||j===10||j===14||j===17||t===1||j===21);
 const ribbed=full&&i===6;
 turned(k,x,y,z,r,h,profile,mat,full?(big?44:ribbed?36:raw?44:28):12,ribbed?12:0);
 if(full&&ears)for(const s of [-1,1])ear(k,x,y,z,r,h,mat,s,kind);
}
export function hangingDish(k,x,y,z,r,i,rack){
 const colour=colours[[5,2,3,0,6,1,4][i%7]];
 if(!k.detail){
  const disc=Array.from({length:8},(_,j)=>[x+r*Math.cos(j*Math.PI/4),y-.045,z+r*Math.sin(j*Math.PI/4)]);
  k.face(disc,['jewel',colour]);
  return;
 }
 const profile=k.detail===2?shallow:shallow.filter((a,j)=>[0,3,6,8,10,13,15,18,20].includes(j));
 turned(k,x,y,z,r,.128,profile,['faience',colour],k.detail===2?40:14);
 if(k.detail===2){
  // The timber rail and two felt-covered wooden stops hold the plates
  // against a plank. On the wall they hang from a loop under the rim.
  if(rack){
   for(const s of [-1,1]){
    k.box(x+s*.128,y-.132,z-r-.005,.033,.052,.074,'walnut');
    k.rod([x+s*.109,y-.035,z+.202],[x+s*.109,y+.037,z+.202],.012,'oak',7);
   }
  }else{
   const a=[x,y+.04,z+r+.058];
   for(const s of [-1,1])k.rod([x+s*.103,y-.028,z+.152],a,.009,'rope',6);
   k.rod([x,y-.039,z+r+.069],[x,y+.14,z+r+.069],.02,'cast',8);
  }
 }
}
// A hardwood flywheel and the small replaceable plaster bat seated on
// top of it. No cleats standing above the potter's fingers.
// A continuous chart over the flat throwing surface. The outer cylinder
// ends just below it, keeping the wet face separate from the wooden edge.
function throwingBat(disc,n){
 const p=[[0,0,.888]],uv=[[0,0]],idx=[];
 for(let i=0;i<n;i++){
  const a=i*tau/n,x=.292*cos(a),y=.292*sin(a);
  p.push([x,y,.888]);uv.push([x,y]);
  idx.push(0,1+i,1+(i+1)%n);
 }
 disc.post(0,0,.868,.01945,.292,['clay','#945533'],n);
 disc.indexed(p,'throwingBat',uv,idx);
}

// Standing hand wheel. A heavy low stone flywheel is keyed to the
// spindle. The upper bat is shallow enough for two hands to reach across.
export function throwingWheel(k){
 const d=k.detail,fine=d===2,n=fine?56:20;
 k.circle(0,0,.322);
 k.post(0,0,-.089,.268,.32,'basalt',fine?16:10,.293);
 k.post(0,0,.166,.073,.256,'basalt',fine?20:10,.215);
 k.post(0,0,.221,.266,.114,'oak',12);
 k.post(0,0,.23,.051,.155,'cast',16,.132);
 const disc=k.spin(0,0,0,'z',0);
 disc.post(0,0,.359,.475,.072,'walnut',14);
 disc.post(0,0,.388,.126,.306,'basalt',n);
 disc.post(0,0,.505,.024,.308,'cast',n);
 disc.post(0,0,.78,.088,.312,'walnut',n,.318);
 if(!d)return;
 throwingBat(disc,n);
 kilnJar(disc,0,0,.888,.144,.274,1,1,false,true);
 disc.post(0,0,.716,.068,.123,'oak',16,.187);
 disc.post(0,0,.775,.012,.222,'cast',n);
 if(!fine)return;
 // Oiled ferrules, brass axle pin and a pair of metal hoops.
 k.post(0,0,.324,.021,.119,'cast',20);
 k.post(0,0,.35,.026,.13,'brass',20,.117);
 disc.post(0,0,.385,.012,.307,'cast',n);
 disc.post(0,0,.528,.033,.126,'cast',20,.103);
 disc.post(0,0,.547,.071,.083,'oak',20,.072);
 disc.rod([-.118,0,.57],[.109,0,.57],.013,'brass',10);
 disc.post(0,0,.797,.012,.316,'cast',n);
 disc.post(0,0,.848,.009,.319,'cast',n);
 for(let i=0;i<12;i++){
  const a=tau*i/12,b=cos(a),c=sin(a);
  disc.rod([.307*b,.307*c,.828],[.318*b,.318*c,.828],.008,'brass',7,.009);
 }
 // Fine inlay around the wooden rim.
 function ring(r,w,h,mat,start=0,span=n,drift=0){
  const p=[],ns=[],idx=[];
  for(let j=0;j<=span;j++){
   const a=tau*(start+j)/n,c=cos(a),s=sin(a),v=j*2;
   const x=r+drift*sin(2*a+.6)+drift*j/span,y=span===n?w:w*(.12+.88*sin(PI*j/span));
   p.push([x*c,x*s,h],[(x+y)*c,(x+y)*s,h]);ns.push([0,0,1],[0,0,1]);
   if(j)idx.push(v-2,v-1,v+1,v-2,v+1,v);
  }
  disc.indexed(p,mat,ns,idx);
 }
 ring(.295,.006,.8685,'gilt');ring(.305,.003,.8685,'oak');
 for(let j=0;j<4;j++)disc.frame(0,0,0,tau*j/4).box(0,.299,.865,.023,.024,.005,'brass');
}

