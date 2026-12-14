// Bows, tilt cloth and its lacing for the five covered wains. The cloth is
// one skin outside the bows with a darker lining a thumb's width inside, so
// the load is seen in shade under a sunlit cover.
import {sides,tau,hemp,twine,hide,iron,black,edge,brass,curve,circle,hitch,stud,spline,tube,shaded,tilted,dimmed,strip} from './wain-fittings.js';
import {gear,grip,nip,moor,taut,strapped,staple,straps} from './wain-harness.js';
const {sin,cos,PI,hypot,min,max,abs,floor}=Math;

// Steam-bent ash: a foot in the socket, a slight flare, then the crown.
const knee=[[1.045,1.7],[1.086,2],[1.1,2.3],[1.035,2.62],[.845,2.87],[.5,3.005],[0,3.055]];
const course=spline([...knee.map(([x,z])=>[-x,z]),...knee.slice(0,-1).reverse()],12);
const run=[0];
for(let i=1;i<course.length;i++)run.push(run[i-1]+hypot(course[i][0]-course[i-1][0],course[i][1]-course[i-1][1]));
export const girth=run[run.length-1],drop=.235;
// Metres along the bow from the left foot. Returns the point and the
// outward normal. Beyond either foot the cloth hangs outside the top rail.
export function bow(s){
 if(s<0||s>girth){
  const side=s<0?-1:1,d=s<0?-s:s-girth;
  return [side*(1.045+.026*sin(min(1,d/drop)*PI*.8)),1.7-d,side,0];
 }
 let i=1;
 while(i<run.length-1&&run[i]<s)i++;
 const a=course[i-1],b=course[i],t=(s-run[i-1])/(run[i]-run[i-1]||1),l=hypot(b[0]-a[0],b[1]-a[1])||1;
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,-(b[1]-a[1])/l,(b[0]-a[0])/l];
}
// The cloth stands off the sockets at the foot and hangs clear of them.
export function drape(s){
 const p=bow(s),d=min(s,girth-s),side=s<girth/2?-1:1;
 p[0]+=side*(d<0?.03:d<.25?.03*(1-d/.25)**2:0);
 return p;
}
export const stations=[-1.686,-.843,0,.843,1.686];
// front, back: where the cloth ends. ends: treatment of front and back.
// roll: left side rolled up to this girth. dye: hem and stripe.
// sag: slack over the crown between two bows. draw: how far the lacing
// hollows the walls there.
export const tilts={
 fish:{front:1.83,back:-1.83,ends:['open','open'],roll:1.02,sag:.024,draw:.03,patch:null,stripe:['linen','#2f6f72']},
 cordage:{front:1.86,back:-1.84,ends:['pucker','curtain'],roll:0,sag:.03,draw:.026,patch:[.35,1.2,.55,1.25],stripe:['linen','#3b5671']},
 flour:{front:1.86,back:-1.84,ends:['pucker','rolled'],roll:0,sag:.02,draw:.016,patch:null,stripe:['linen','#6b7346']},
 clock:{front:1.84,back:-.1,ends:['open','gathered'],roll:0,sag:.018,draw:.014,patch:null,stripe:['linen','#8c3a2a']},
 dyer:{front:1.84,back:-1.84,ends:['open','open'],roll:0,sag:.022,draw:.022,patch:null,stripe:['linen','#4a4f7d']}
};
const lining=m=>['linen','#'+[1,3,5].map(i=>Math.round(parseInt(m[1].slice(i,i+2),16)*[.64,.56,.46][(i-1)/2]).toString(16).padStart(2,'0')).join('')];
const ash=['wood','#b98b58'],ashDark=['wood','#8f6740'],tar=['linen','#4a4038'];

// A grid of rows along the wain, each a list of points. Normals are taken
// from the neighbours so that the weave turns smoothly over every bow.
function sheet(k,rows,mat,inward=false,graded=false){
 const n=rows.length,m=rows[0].length,N=[];
 for(let j=0;j<n;j++){
  N.push([]);
  for(let i=0;i<m;i++){
   const a=rows[j][max(0,i-1)],b=rows[j][min(m-1,i+1)],c=rows[max(0,j-1)][i],d=rows[min(n-1,j+1)][i];
   const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];
   let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
   const l=(inward?-1:1)/(hypot(x,y,z)||1);
   N[j].push([x*l,y*l,z*l]);
  }
 }
 for(let j=0;j<n-1;j++)for(let i=0;i<m-1;i++){
  const colour=typeof mat==='function'?mat(j,i):mat;
  if(!colour)continue;
  const from=k.mark(),q=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]];
  k.face(q,colour,[N[j][i],N[j][i+1],N[j+1][i+1],N[j+1][i]]);
  if(graded)dimmed(k,from,q.map(p=>p[3]));
 }
}
// One cross-section of the skin at y. lift is the clearance over the bow.
function girthRow(y,list,lift,sag,scale=1,centre=2.42){
 return list.map(s=>{
  const [x,z,nx,nz]=drape(s),top=max(0,nz),w=sag*(.35+.65*top);
  // The ridge and skirt are supported. Slack accumulates between the
  // bent bows, most towards the crown. Preserve room for the load.
  const skirt=min(1,max(0,(z-1.477)*2.36)),side=1-top;
  const fall=sag*(.26+.46*top+.14*sin(5*y+3*s))*skirt;
  const pull=side*skirt*sag*(.33+.25*cos(4.6*s+5.1*y));
  return [(x+nx*(lift-w-pull))*scale,y,centre+(z+nz*(lift-w)-fall-centre)*scale];
 });
}
// Stations the cloth hangs between: its two ends and the bows inside them.
const spans=spec=>[spec.back,...stations.filter(y=>y>spec.back+.05&&y<spec.front-.05),spec.front];
// 0 where the cloth is held, 1 where it hangs slackest between two holds. A
// strap clamps its own width, so the slack starts at the leather's edge.
function slack(spec,g,y){
 const m=spans(spec);
 if(y<m[0])return 0;
 for(let i=1;i<m.length;i++)if(y<=m[i]+1e-9){
  const a=m[i-1]+(strapped(g,m[i-1])?g.half:0),c=m[i]-(strapped(g,m[i])?g.half:0);
  return m[i]-m[i-1]<.3||y<=a||y>=c?0:sin(PI*(y-a)/(c-a));
 }
 return 0;
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// Girths of the skin's columns: one for every ten degrees the bow turns and
// no two more than a foot apart, with the hem band, the feet and the edges
// of a patch on columns of their own.
const laid=new Map();
function columns(spec){
 let list=laid.get(spec);
 if(list)return list;
 const band=(girth+2*drop)/26,from=spec.roll||-drop,fixed=[from,0,girth,girth+drop-band,girth+drop],half=[];
 if(!spec.roll)fixed.push(-drop+band);
 if(spec.patch)fixed.push(spec.patch[1],spec.patch[1]+spec.patch[3]);
 let turn=0,run=0,last=bow(girth/2);
 for(let s=girth/2+.005;s<girth-.03;s+=.005){
  const p=bow(s);
  turn+=Math.acos(min(1,last[2]*p[2]+last[3]*p[3]));run+=.005;last=p;
  if(turn>=.17||run>=.26){half.push(s);turn=run=0}
 }
 const free=[girth/2,...half,...half.map(s=>girth-s)].filter(s=>s>from+.04&&fixed.every(f=>abs(f-s)>.04));
 list=[...fixed.filter(s=>s>=from),...free].sort((a,b)=>a-b);
 laid.set(spec,list);
 return list;
}
// Stations of the skin's rows: the ends, the bows and the quarters of each
// breadth. The outer skin adds the nip of every strap and lies flat under
// the leather, so a strapped bow has no row of its own.
function rows(spec,g,fine){
 const m=spans(spec),out=[spec.front];
 for(let i=1;i<m.length;i++){
  const p=m[i-1],l=m[i]-p;
  if(!(fine&&strapped(g,p)))out.push(p);
  if(l>=.3)for(let j=1;j<4;j++)out.push(p+l*j/4);
 }
 if(fine){
  if(g)for(const y of g.bows)for(const o of nip(g))for(const d of sides)out.push(y+d*o);
  if(spec.patch)out.push(spec.patch[0],spec.patch[0]+spec.patch[2]);
 }
 return out.filter(y=>y>=spec.back&&y<=spec.front).sort((a,b)=>a-b).filter((y,i,a)=>!i||y-a[i-1]>.012);
}
// Where the strap on bow y bears, as [x,z] from the near side to the off
// side. On the bow it lies on the nipped cloth. Below each foot it runs
// straight to its staple, round whatever stands proud of the skirt. On a
// rolled side it is passed round the roll instead.
const borne=new Map();
function bearing(job,y){
 const key=job+y;
 let B=borne.get(key);
 if(B)return B;
 const spec=tilts[job],g=gear[job],mirror=p=>[-p[0],p[1]];
 const on=columns(spec).filter(s=>s>=0&&s<=girth),lie=on.map(s=>{const p=linen(job,s,y);return [p[0],p[2]]});
 const proud=[];
 if(job==='dyer')proud.push([1.138,1.47],[1.138,1.336]);
 let near,i=0;
 if(spec.roll){
  const [x,z,nx,nz]=bow(spec.roll-.02),c=[-(x+nx*.085),z+nz*.085],ring=[];
  // Each run of leather round the roll is longer than the strap is wide.
  for(let j=0;j<7;j++){const a=-1.92+j*.56;ring.push([c[0]+.083*cos(a),c[1]+.083*sin(a)])}
  while(on[i+1]<spec.roll+.6)i++;
  near=taut([...ring.slice(1),...lie.slice(0,i).map(mirror)],ring[0],mirror(lie[i])).map(mirror);
 }else near=taut(proud.map(p=>p.slice()),moor(g),mirror(lie[0])).map(mirror);
 const off=taut(proud,moor(g),lie[lie.length-1]).reverse();
 B={points:[...near,...lie.slice(i+1,-1),...off],rolled:!!spec.roll};
 borne.set(key,B);
 return B;
}
// How far the strap on bow y presses the cloth at girth s, whose free
// surface is at x, z.
function depth(job,y,s,x,z){
 const g=gear[job],d=min(s,girth-s);
 if(d>=0)return g.bite*smooth((d-.02)/.3);
 const p=bearing(job,y).points,n=p.length;
 for(let i=0;i<n-1;i++){
  const a=x<0?p[i]:p[n-1-i],c=x<0?p[i+1]:p[n-2-i];
  if(c[1]<z)continue;
  if(a[1]>z)break;
  return max(0,abs(x)-abs(a[0]+(c[0]-a[0])*(z-a[1])/(c[1]-a[1]||1)));
 }
 return 0;
}
// The skin at girth s and station y: point, sky left to it, and the bow's
// normal. The lining hangs a finger inside and follows it under a strap.
export function linen(job,s,y,lining=false){
 const spec=tilts[job],g=gear[job],[x,z,nx,nz]=drape(s),top=max(0,nz),w0=slack(spec,g,y),sag=spec.sag*w0;
 // The ridge and skirt are supported. Slack accumulates between the
 // bent bows, most towards the crown. Preserve room for the load.
 const w=sag*(.35+.65*top),skirt=min(1,max(0,(z-1.477)*2.36)),side=1-top;
 const fall=sag*(.26+.46*top+.14*sin(5*y+3*s))*skirt;
 const pull=side*skirt*(sag*(.33+.25*cos(4.6*s+5.1*y))+spec.draw*w0);
 let push=0,sky=1-.04*w0;
 if(g){
  let e=9,at=0;
  for(const b of g.bows)if(abs(y-b)<e){e=abs(y-b);at=b}
  if(e<g.half+.09){
   const P=depth(job,at,s,x+nx*.034,z);
   if(!lining){const [d,dark]=grip(g,e,P);push=d;sky=min(sky,dark)}
   else if(e<=g.half)push=-(s>=0&&s<=girth?min(P,.003):P);
  }
 }
 const lift=(lining?.018:.034)-w+push;
 return [x+nx*(lift-pull),y,z+nz*lift-fall,sky,nx,nz];
}

function ribs(part,spec){
 const {k,b,F,job}=part;
 // Bows under cloth are seen only from the mouths, so they come in with
 // the ironwork. The clockmaker's two bare ones belong to the outline.
 const bare=y=>y<spec.back-.2;
 if(b===0||b===1){
  const n=18;
  shaded(k,.72,()=>{
  for(const y of stations){
   if(bare(y)!==(b===0))continue;
   let prev;
   for(let i=0;i<=n;i++){
    const [x,z,nx,nz]=bow(girth*i/n),r=[];
    for(const [dn,dy] of [[-.014,-.029],[.014,-.029],[.014,.029],[-.014,.029]])r.push([x+nx*dn,y+dy,z+nz*dn]);
    if(prev)strip(k,prev,r,j=>j===1?ash:ashDark);
    prev=r;
   }
   for(const side of sides)k.box(side*1.045,y,1.6,.028,.058,.1,ashDark);
  }
  });
  // Ridge pole and two stringers keep the bows from racking.
  if(b===0)for(const [s,w,h] of [[girth*.5,.05,.034],[girth*.215,.04,.026],[girth*.785,.04,.026]]){
   const [x,z,nx,nz]=bow(s),u=x-nx*(.014+h*.5),v=z-nz*(.014+h*.5);
   k.beam([u,stations[0]-.07,v],[u,stations[4]+.07,v],w,h,ashDark);
  }
 }
 if(b===1){
  // Rawhide binding at each crossing and a wrought band at the foot.
  for(const y of stations){
   for(const s of [girth*.215,girth*.5,girth*.785]){
    const [x,z,nx,nz]=bow(s);
    for(const d of [-.019,.019])k.beam([x-nx*.05,y+d,z-nz*.05],[x+nx*.017,y+d,z+nz*.017],.011,.07,hide);
   }
   for(const side of sides)k.box(side*1.045,y,1.742,.04,.068,.03,iron);
  }
 }else if(b===2){
  for(const y of stations)for(const side of sides)stud(k,side*1.068,y,1.757,side,edge,.009,1);
 }
}

function skin(part,spec){
 const {k,b,F,job}=part,{front,back,roll,sag}=spec;
 const cloth=F.canvas,dark=lining(cloth),g=gear[job];
 if(b===0){
  const cols=columns(spec),m=cols.length-1,ys=rows(spec,g,true);
  const outer=ys.map(y=>cols.map(s=>linen(job,s,y)));
  // The lining is seen in shade only. It takes half the columns above the
  // walls, and every one where the lacing draws the walls in.
  const inner=rows(spec,g,false).map(y=>cols.filter((s,i)=>i%2===0||i===m||min(s,girth-s)<.5).map(s=>linen(job,s,y,true)));
  const hem=i=>i===m-1||(!roll&&i===0);
  tilted(k,()=>sheet(k,outer,(j,i)=>{
   if(spec.patch){
    const [y0,s1,w,h]=spec.patch,y=ys[j],s=cols[i];
    if(y>y0-.006&&y<y0+w-.006&&s>s1-.006&&s<s1+h-.006)return ['linen','#b7a17a'];
   }
   return hem(i)?F.ink:ys[j+1]<=spec.back+.18||ys[j]>=spec.front-.18?['linen','#c9b38a']:cloth;
  },false,true));
  shaded(k,.46,()=>tilted(k,()=>sheet(k,inner,dark,true)));
  if(roll){
   // The lake side is rolled to the stringer and held by three beckets.
   const [x,z,nx,nz]=bow(roll-.02),c=[x+nx*.085,z+nz*.085];
   tube(k,[[c[0],back+.02,c[1]],[c[0]+.004,(back+front)/2,c[1]-.012],[c[0],front-.02,c[1]]],t=>.074+.006*sin(t*PI*3),(i)=>i%4===1?['linen','#c9b38a']:cloth,10);
  }
 }else if(b===1){
  // Doubled seams along the cloth at the two selvedges of each breadth.
  for(const s of [girth*.25,girth*.75,girth*.5].filter(s=>!roll||s>roll+.1)){
   const ys=rows(spec,g,true);
   const row=d=>ys.map(y=>{const p=linen(job,s+d,y);return [p[0]+p[4]*.003,y,p[2]+p[5]*.003]});
   const a=row(-.011),c=row(.011);
   for(let j=0;j<a.length-1;j++)k.face([a[j],c[j],c[j+1],a[j+1]],['linen','#c2ab80']);
  }
  if(roll){
   const [x,z,nx,nz]=bow(roll-.02),c=[x+nx*.085,z+nz*.085];
   for(const y of [-1.26,0,1.26]){
    circle(k,10,a=>[c[0]+.086*cos(a),y+.012*sin(a*2),c[1]+.086*sin(a)],.008,hemp,[0,1,0],4);
   }
  }
 }else if(b===2){
  if(roll){
   const [x,z,nx,nz]=bow(roll-.02),c=[x+nx*.085,z+nz*.085];
   for(const y of [-1.26,0,1.26])hitch(k,c[0]-.07,y-.03,c[1]+.06,-1);
  }
  if(spec.patch){
   // Sailmaker's herringbone around a tarred patch.
   const [y0,s1,w,h]=spec.patch;
   const at=(y,s,l=.004)=>{const p=linen(job,s,y);return [p[0]+p[4]*l,y,p[2]+p[5]*l]};
   for(let i=0;i<14;i++){
    const t=i/14;
    for(const [y,s,dy,ds] of [[y0+w*t,s1,.03,-.03],[y0+w*t,s1+h,.03,.03],[y0,s1+h*t,-.03,.03],[y0+w,s1+h*t,.03,.03]]){
     k.rod(at(y,s),at(y+dy,s+ds),.0035,tar,3);
    }
   }
  }
 }
}

// Brass eyelets at the quarters of each breadth, laced in a running zigzag.
// The lace comes down to an iron hook under the middle of the breadth and
// under each bow, or to the staple of the strap that crosses there. The
// fall is made off with two half hitches on a last hook short of the end.
function lacing(part,spec){
 const {k,b,job}=part,{front,back,roll}=spec,eyes=[];
 for(let q=-7;q<=7;q+=2)if(q*.21075>back+.1&&q*.21075<front-.1)eyes.push(q*.21075);
 const n=eyes.length-1;
 for(const side of sides){
  if(side<0&&roll)continue;
  const eye=i=>{const p=linen(job,side<0?-.208:girth+.208,eyes[i]);return [p[0]+side*.004,eyes[i],p[2]]};
  const turn=i=>{
   const y=(eyes[i]+eyes[i+1])/2,held=staple(job,y,side);
   return held?[held[0]-side*.004,y,held[2]-.012,true]:[side*(abs(y)<.01||abs(abs(y)-1.686)<.01?1.082:1.024),y,1.356,false];
  };
  const fast=[side*1.024,eyes[n]+.105,1.356,false];
  if(b===1){
   const path=[];
   for(let i=0;i<n;i++)path.push(eye(i),turn(i));
   path.push(eye(n));
   for(let i=0;i<path.length-1;i++)k.rod(path[i],path[i+1],.0058,twine,4);
   const end=eye(n);
   curve(k,[end,[end[0]-side*.03,end[1]+.05,end[2]-.07],[fast[0]+side*.016,fast[1],fast[2]+.012],[fast[0]+side*.03,fast[1]+.004,1.22]],.0058,twine,[1,0,0],4);
  }else if(b===2){
   for(let i=0;i<=n;i++){
    const [x,y,z]=eye(i);
    circle(k,8,a=>[x+side*.002,y+.017*cos(a),z+.017*sin(a)],.005,brass,[1,0,0],4);
   }
   for(const [x,y,z,held] of [...Array.from({length:n},(_,i)=>turn(i)),fast]){
    if(!held)curve(k,[[x-side*.012,y,z+.03],[x+side*.012,y,z+.026],[x+side*.022,y,z+.004],[x+side*.014,y,z-.018],[x-side*.002,y,z-.012]],.006,black,[0,1,0],4);
   }
   hitch(k,side*1.058,fast[1]-.03,1.33,side);
  }
 }
}

function ends(part,spec){
 const {k,b,F,job}=part,cloth=F.canvas,dark=lining(cloth);
 [spec.front,spec.back].forEach((y,e)=>{
  const kind=spec.ends[e],dir=e?-1:1,s0=spec.roll||-drop,m=24;
  const cols=Array.from({length:m+1},(_,i)=>s0+(girth+drop-s0)*i/m);
  if(kind==='pucker'){
   // The end sheet is drawn on its cord to an oval a forearm wide. Below
   // the mouth the two leaves meet and are laced down the middle.
   const M=2*m,fine=Array.from({length:M+1},(_,i)=>s0+(girth+drop-s0)*i/M);
   const cz=2.34,rx=.36,rz=.29,depth=.115,rim=girthRow(y,fine,.034,0);
   const mouth=(i,g=1)=>{const a=PI*1.5-tau*i/M;return [rx*g*cos(a),y+dir*depth,cz+rz*g*sin(a)]};
   if(b===0){
    const rows=[0,.3,.58,.82,1].map((t,j)=>rim.map((p,i)=>{
     const q=mouth(i),fold=(i%2?.028:-.012)*sin(t*PI)*1.2+(i%2?.012:0)*t;
     return [p[0]+(q[0]-p[0])*t,y+dir*(depth*sin(t*PI/2)-fold),p[2]+(q[2]-p[2])*t];
    }));
    sheet(k,dir>0?rows.slice().reverse():rows,(j,i)=>(dir>0?j===0:j===rows.length-2)?F.ink:cloth);
    k.face([rim[0],rim[M],mouth(0)],cloth);
    shaded(k,.4,()=>k.face(Array.from({length:M/2},(_,i)=>{const q=mouth(2*i,.97);return [q[0],q[1]-dir*.014,q[2]]}),['linen','#33291f']));
   }else if(b===1){
    circle(k,18,a=>[(rx+.012)*cos(a),y+dir*(depth+.006),cz+(rz+.012)*sin(a)],.011,hemp,[0,1,0],5);
    const low=cz-rz-.012;
    // The two falls lie back against the leaves, inside the wain's own ground.
    curve(k,[[.02,y+dir*(depth+.006),low],[.07,y+dir*(depth-.012),low-.1],[.04,y+dir*(depth-.045),low-.22],[.065,y+dir*(depth-.07),low-.31]],.011,hemp,[1,0,0],5);
    curve(k,[[-.02,y+dir*(depth+.006),low],[-.08,y+dir*(depth-.008),low-.07],[-.05,y+dir*(depth-.03),low-.16],[-.08,y+dir*(depth-.05),low-.24]],.011,hemp,[1,0,0],5);
   }else if(b===2){
    hitch(k,0,y+dir*(depth-.045),cz-rz+.02,1);
    // Lacing of the two leaves, crossed like a boot.
    const seam=t=>{const z=1.6+(cz-rz-1.66)*t;return [z,y+dir*(depth*(z-1.47)/(cz-rz-1.47)+.008)]};
    for(let j=0;j<5;j++){
     const [z0,y0]=seam(j/5),[z1,y1]=seam((j+1)/5);
     for(const a of sides)k.rod([a*.035,y0,z0],[-a*.035,y1,z1],.0045,twine,3);
    }
   }
  }else if(kind==='rolled'||kind==='curtain'){
   // The end sheet, either rolled under the crown or let down halfway.
   const yy=y-dir*.03;
   if(kind==='rolled'){
    if(b===0)tube(k,[[-.78,yy,2.78],[-.3,yy,2.8],[.3,yy,2.795],[.78,yy,2.78]],t=>.07+.012*sin(t*PI),(i)=>i%5===2?F.ink:cloth,9);
    else if(b===1)for(const x of [-.5,.5])circle(k,10,a=>[x,yy+.088*cos(a),2.79+.088*sin(a)],.008,hemp,[1,0,0],4);
    else if(b===2)for(const x of [-.5,.5])hitch(k,x,yy+dir*.085,2.74,x>0?1:-1);
   }else{
    const low=2.02;
    if(b===0){
     const rows=[];
     for(let j=0;j<=5;j++){
      const sc=1-j*.004,zCut=low+.05*sin(j);
      rows.push(cols.map((s,i)=>{
       const [x,z]=bow(min(girth,max(0,s)));
       const t=j/5,zz=3.02-(3.02-low)*t;
       const half=x*.97,ripple=.02*sin(i*1.7+j*.9)*t;
       return [half*(1-.03*t),yy+dir*ripple,min(z-.02,zz+.035*cos(x*5.1)*t)];
      }));
     }
     sheet(k,dir>0?rows:rows.slice().reverse(),(j,i)=>(dir>0?j===4:j===0)?F.ink:cloth);
    }else if(b===1){
     for(const x of [-.62,0,.62])k.rod([x,yy,2.05],[x,yy+dir*.02,1.86],.006,twine,4);
    }
   }
  }else if(kind==='gathered'){
   // Drawn forward and bunched against a bow in three standing folds.
   if(b===0){
    const fine=Array.from({length:m+1},(_,i)=>-drop+(girth+2*drop)*i/m);
    const rows=[[.0,.034],[-.05,.085],[-.1,.04],[-.15,.1],[-.2,.05],[-.24,.07]].map(([d,l])=>girthRow(y-dir*d,fine,l,0));
    sheet(k,rows,(j,i)=>j===4?F.ink:cloth);
   }else if(b===1){
    for(const s of [girth*.2,girth*.5,girth*.8]){
     const [x,z,nx,nz]=bow(s);
     circle(k,9,a=>[x+nx*(.02+.085*cos(a)),y+.12+.13*sin(a),z+nz*(.02+.085*cos(a))],.008,hemp,[nz,0,-nx],4);
    }
   }
  }else if(b===1){
   // A bolt rope sewn into the free edge keeps the mouth from fraying.
   const n=26,from=spec.roll||-drop,path=[];
   for(let i=0;i<=n;i++){
    const [x,z,nx,nz]=drape(from+(girth+drop-from)*i/n);
    path.push([x+nx*.038,y+dir*.004,z+nz*.038]);
   }
   curve(k,path,.0105,hemp,[0,1,0],4);
  }
 });
}

// Painted mark on the off side, where the square can read it. Every
// stroke is cut short enough to lie on the turn of the shoulder.
function mark(part,spec){
 const {k,b,F,job}=part;
 if(b!==1)return;
 const s=girth*.8,ink=F.ink,g=gear[job],ys=rows(spec,g,true);
 // Paint lies on the weave: straight from row to row of the skin, as that is.
 const at=(u,v)=>{
  const y=.42+u;
  let j=1;
  while(j<ys.length-1&&ys[j]<y)j++;
  const a=linen(job,s-v,ys[j-1]),c=linen(job,s-v,ys[j]),t=(y-ys[j-1])/(ys[j]-ys[j-1]);
  return [a[0]+(c[0]-a[0])*t+a[4]*.0045,y,a[2]+(c[2]-a[2])*t+a[5]*.0045];
 };
 // The sign painter keeps inside the breadth when a strap lies on its seams.
 const reach=strapped(g,0)&&strapped(g,.843)?min(.4,.4215-g.half-.048):.4;
 function stroke(u0,v0,u1,v1,w,m=ink){
  const l=hypot(u1-u0,v1-v0)||1,pu=-(v1-v0)/l*w*.5,pv=(u1-u0)/l*w*.5,n=max(1,Math.ceil(abs(v1-v0)/.055),Math.ceil(abs(u1-u0)/.035));
  for(let i=0;i<n;i++){
   const a=i/n,c=(i+1)/n,ua=u0+(u1-u0)*a,va=v0+(v1-v0)*a,ub=u0+(u1-u0)*c,vb=v0+(v1-v0)*c;
   k.face([at(ua-pu,va-pv),at(ub-pu,vb-pv),at(ub+pu,vb+pv),at(ua+pu,va+pv)],m);
  }
 }
 function disc(u,v,r,m,half=false){
  const n=7;
  for(let i=half?0:-n;i<n;i++){
   const a=r*i/n,c=r*(i+1)/n,wa=Math.sqrt(max(0,r*r-a*a)),wc=Math.sqrt(max(0,r*r-c*c)),q=max(1,Math.ceil(max(wa,wc)/.02));
   for(let e=-q;e<q;e++)k.face([at(u+wa*e/q,v+a),at(u+wa*(e+1)/q,v+a),at(u+wc*(e+1)/q,v+c),at(u+wc*e/q,v+c)],m);
  }
 }
 if(job==='flour'){
  // An ear of wheat between two rules.
  for(const v of [-.27,.27])stroke(-reach,v,reach,v,.022);
  stroke(0,-.2,0,.1,.02);
  for(let j=0;j<4;j++)for(const a of sides){
   const v=-.05+j*.062;
   stroke(a*.02,v,a*.085,v+.085,.034);
  }
  stroke(0,.1,0,.2,.03);
 }else if(job==='clock'){
  for(let j=0;j<24;j++){
   const a=tau*j/24,c=tau*(j+1)/24;
   stroke(.25*cos(a),.25*sin(a),.25*cos(c),.25*sin(c),.022);
  }
  for(let j=0;j<12;j++){
   const a=tau*j/12,r=j%3?.2:.165;
   stroke(r*cos(a),r*sin(a),.235*cos(a),.235*sin(a),.02);
  }
  stroke(0,0,.02,.15,.024);stroke(0,0,.1,-.035,.024);
  disc(0,0,.026,['linen','#b98a3c']);
 }else if(job==='fish'||job==='cordage'){
  // Two wave lines and a half sun, as on the ferrymen's tallies.
  for(let r=0;r<2;r++)for(let j=0;j<12;j++){
   const u=j=>-.33+.055*j,w=j=>-.13-r*.085+.022*sin(j*1.257);
   stroke(u(j),w(j),u(j+1),w(j+1),.03);
  }
  disc(0,-.05,.16,job==='fish'?['linen','#a84a2c']:ink,true);
 }else if(job==='dyer'){
  for(const [u,c] of [[-.3,'#8c3a2a'],[-.1,'#c58a2e'],[.1,'#3d6b53'],[.3,'#4a4f7d']]){
   stroke(u,-.2,u,.16,.13,['linen',c]);
   stroke(u-.03,.16,u,.23,.07,['linen',c]);stroke(u+.03,.16,u,.23,.07,['linen',c]);
  }
 }
}

function valance(part,spec){
 // The dyer's hem carries pinked tongues in four vats' colours.
 const {k,b}=part;
 if(b!==1)return;
 const dyes=['#8c3a2a','#c58a2e','#3d6b53','#4a4f7d','#7a3a5e'];
 for(const side of sides){
  for(let i=0;i<16;i++){
   const y=-1.7+i*.2267,x=side*1.127;
   k.face([[x,y+.012,1.475],[x,y+.214,1.475],[x+side*.004,y+.214,1.4],[x+side*.006,y+.113,1.33],[x+side*.004,y+.012,1.4]],['linen',dyes[(i+(side>0?2:0))%5]]);
  }
 }
}

export function tilt(part){
 const {k,b,job,open}=part,spec=tilts[job];
 if(open||!spec)return;
 if(b<0){far(part,spec);return}
 ribs(part,spec);
 skin(part,spec);
 lacing(part,spec);
 ends(part,spec);
 mark(part,spec);
 straps(part,y=>bearing(job,y));
 if(job==='dyer')valance(part,spec);
}

// For the bench (worldgen/harness): each part on its own, and the strap's lie.
export const works={ribs,skin,lacing,ends,mark,valance,bearing,columns,rows};

// Outlines for the distance, each a little inside the one before.
function far(part,spec){
 const {k,b,F}=part,{front,back,roll}=spec;
 const n=b===-1?10:b===-2?6:b===-3?4:0;
 if(!n)return;
 const inset=b===-1?.012:b===-2?.03:.05,s0=roll||-drop*.8,s1=girth+drop*.8;
 const row=y=>Array.from({length:n+1},(_,i)=>{const [x,z,nx,nz]=drape(s0+(s1-s0)*i/n);return [x+nx*(.034-inset),y,z+nz*(.034-inset)]});
 const a=row(back+inset),c=row(front-inset);
 for(let i=0;i<n;i++)k.face([a[i],a[i+1],c[i+1],c[i]],F.canvas);
 if(b>-3){
  // The shaded mouth, set back so that it reads as depth.
  for(const [r,d] of [[a,.3],[c,-.3]])shaded(k,.42,()=>k.face(r.map(p=>[p[0]*.96,p[1]+d,p[2]-.02]),['linen','#4a3a2c']));
 }
}
