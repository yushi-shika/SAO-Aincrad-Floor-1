// The pieces of the inlays, one face to a surface. A piece is a convex
// outline with a flat top and a narrow arris round it: the top stands a
// few millimetres proud, the arris runs down below the paving, so nothing
// floats and no edge is square. A piece names the pass that draws its top
// and the pass that draws its arris. market-inlay-plan.js lists the meshes
// and what each of their passes holds.
import {town,ground,stations,tower,spot,lines,northLine,rail,rim,pitch,datum,
 bearings,stone,cardinals,dart,card,about,relief,group} from './market-inlay-plan.js';
const {PI,sin,cos,hypot,abs,floor,ceil,round,min,max,atan2}=Math;
const tau=2*PI;
const noise=(x,y)=>{const n=sin(x*12.9898+y*78.233)*43758.5453;return n-floor(n)};
const hex=v=>'#'+v.map(c=>round(max(0,min(255,c))).toString(16).padStart(2,'0')).join('');
function shade(colour,amount,warm=0){
 const v=parseInt(colour.slice(1),16);
 return hex([(v>>16&255)*(amount+warm),(v>>8&255)*amount,(v&255)*(amount-warm)]);
}
// Tones are taken from the paint already in each square (civic-stones.js):
// its light stone for the margins and bearing stones, its cool stone for
// the fields. Under the villages' lighting a sunlit top returns about its
// own tone, as the painted setts do, so the pale stone stands half as
// bright again as the street and no more. Bronze that lies undisturbed
// is patinated like the roofs of the hall; what feet and hands polish is
// brass.
const pale='#9a8d76',lakeStone='#9a9682',dark='#4f4c48';
const patina=['verdigris','#7a6442'],brass=['brass','#ad8c4f'];
const area=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
// Move every side of a convex outline inwards by the same distance.
function inset(P,lip){
 const n=P.length,out=[];
 for(let i=0;i<n;i++){
  const a=P[(i+n-1)%n],b=P[i],d=P[(i+1)%n];
  let ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-b[0],vy=d[1]-b[1];
  const lu=hypot(ux,uy),lv=hypot(vx,vy);ux/=lu;uy/=lu;vx/=lv;vy/=lv;
  const f=lip/max(.25,1+ux*vx+uy*vy);
  out.push([b[0]-f*(uy+vy),b[1]+f*(ux+vx)]);
 }
 // A sliver has no room for an arris on both sides.
 if(area(out)<=0)return null;
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  if((out[j][0]-out[i][0])*(P[j][0]-P[i][0])+(out[j][1]-out[i][1])*(P[j][1]-P[i][1])<=0)return null;
 }
 return out;
}
// One builder for the pieces of one mesh. map takes plan metres to the
// world, z is the ground the pieces lie on. A builder that is not `on`
// builds nothing: its pieces belong to another mesh. Every piece reports
// its outline and height to log.
function builder(k,pass,map,z,log,on=true){
 function plate(outline,mat,{from=0,to,lip=.006,top=0,arris=2,vary=.07,id='',free=false}){
  if(!on)return;
  let P=outline.map(p=>map(p[0],p[1]));
  if(area(P)<0)P.reverse();
  const [cx,cy]=P.reduce((s,p)=>[s[0]+p[0]/P.length,s[1]+p[1]/P.length],[0,0]);
  const a=noise(cx,cy),b=noise(cy+3.1,cx-7.7);
  const tone=[mat[0],shade(mat[1],1+vary*(a-.5),.25*vary*(b-.5))];
  const T=inset(P,lip)||P;
  if(pass===top){
   k.face(T.map(p=>[p[0],p[1],z+to]),tone);
   log?.({id,outline:P,z:z+to,from:z+from,mat:mat[0],free});
  }
  if(pass!==arris||T===P)return;
  // The arris keeps a little of what washes off the top.
  const edge=[mat[0],shade(mat[1],.8+.5*vary*(a-.5))];
  for(let i=0;i<P.length;i++){
   const j=(i+1)%P.length;
   k.face([[P[i][0],P[i][1],z+from],[P[j][0],P[j][1],z+from],[T[j][0],T[j][1],z+to],[T[i][0],T[i][1],z+to]],edge);
  }
 }
 const circle=(cx,cy,r,n,turn=0)=>Array.from({length:n},(_,i)=>[cx+r*cos(turn+tau*i/n),cy+r*sin(turn+tau*i/n)]);
 // A band between two radii, cut into n voussoirs that share their joints.
 // from: the foot of its inner arris. out: the foot of its outer arris.
 function band(cx,cy,r0,r1,n,mat,{from,out=from,to,lip=.0035,top=1,arris=2,id=''}){
  if(!on||pass!==top&&pass!==arris)return;
  const at=(r,a)=>map(cx+r*cos(a),cy+r*sin(a));
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n;
   const P=[at(r0,a),at(r1,a),at(r1,b),at(r0,b)],T=[at(r0+lip,a),at(r1-lip,a),at(r1-lip,b),at(r0+lip,b)];
   if(pass===top){
    k.face(T.map(p=>[p[0],p[1],z+to]),[mat[0],shade(mat[1],1+.08*(noise(P[0][0]+i,P[0][1])-.5))]);
    log?.({id,outline:area(P)<0?[...P].reverse():P,z:z+to,from:z+out,mat:mat[0]});
   }
   if(pass===arris){
    const edge=[mat[0],shade(mat[1],.8)];
    k.face([[...P[0],z+from],[...P[3],z+from],[...T[3],z+to],[...T[0],z+to]],edge);
    k.face([[...P[2],z+out],[...P[1],z+out],[...T[1],z+to],[...T[2],z+to]],edge);
   }
  }
 }
 // A stud set in a drilled hole: a low cone under a flat crown, rubbed
 // down by a century of soles. The closed band is shaded as a round.
 function stud(cx,cy,r,from,h,id='stud'){
  if(!on||pass!==2)return;
  const n=r>.06?8:6,v=noise(cx*7.1,cy*5.3),mat=[brass[0],shade(brass[1],.92+.16*v)];
  const rings=[[r,from-.0006],[r*.62,from+h]].map(([q,zz])=>circle(cx,cy,q,n,v).map(p=>[...map(p[0],p[1]),z+zz]));
  for(let i=0;i<n;i++){
   const l=(i+1)%n;
   k.face([rings[0][i],rings[0][l],rings[1][l],rings[1][i]],mat);
  }
  k.face(rings[1],mat);
  log?.({id,outline:rings[0].map(p=>[p[0],p[1]]),z:z+from+h,from:z+from,mat:brass[0]});
 }
 // A roundel: a dark field in a bronze ring, with a sign in low relief.
 // cx, cy and the sign's up direction are in plan metres. base is the top
 // of whatever the roundel is let into, h its three heights above that.
 // A field that lies on another stone is only drawn as near as its ring,
 // while the depth buffer can still part the two tops seen from the air.
 function roundel(cx,cy,r,name,id,base=0,h=relief){
  const n=r>.35?20:16;
  plate(circle(cx,cy,r-.02,n),['basalt',dark],{from:base-relief.sunk,to:base+h.field,lip:.004,vary:.05,id,free:!base,top:base?1:0});
  band(cx,cy,r-.042,r,n,patina,{from:base+h.field-.0004,out:base-relief.sunk,to:base+h.ring,id:id+' ring'});
  const rho=r-.07;
  signs[name].forEach((P,i)=>plate(P.map(p=>[cx+rho*p[0],cy+rho*p[1]]),brass,
   {from:base+h.field-.0004,to:base+h.sign,lip:.0032,top:1,arris:3,vary:.1,id:id+' sign '+i}));
 }
 return {plate,band,stud,circle,roundel};
}

// ---- the signs ----
// Unit drawings, x to the right and y up, inside a circle of radius 1.
// Each is a handful of convex pieces that touch but never overlap.
const box=(x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const turn=(P,a)=>P.map(([x,y])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]);
const wave=(y,half,n=4,t=.085,amp=.07)=>Array.from({length:n},(_,i)=>{
 const x0=-half+2*half*i/n,x1=-half+2*half*(i+1)/n,a=i%2?amp:-amp;
 return [[x0,y+a],[x1,y-a],[x1,y-a+t],[x0,y+a+t]];
});
const kite=(len,w=.15)=>[[0,0],[w,w],[0,len],[-w,w]];
const arc=(cx,cy,r0,r1,a0,a1,n)=>Array.from({length:n},(_,i)=>{
 const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n;
 return [[cx+r0*cos(a),cy+r0*sin(a)],[cx+r1*cos(a),cy+r1*sin(a)],[cx+r1*cos(b),cy+r1*sin(b)],[cx+r0*cos(b),cy+r0*sin(b)]];
});
export const signs={
 // Three roads part: the mark of the junction north of the plain.
 fork:[turn(kite(.86,.13),0),turn(kite(.8,.13),2.2),turn(kite(.8,.13),-2.2)],
 // A cart wheel for the caravan inn.
 wheel:[...arc(0,0,.66,.84,0,tau,12),...Array.from({length:8},(_,i)=>turn(box(-.05,.05,.2,.63),i*PI/4)),
  Array.from({length:8},(_,i)=>[.2/cos(PI/8)*cos(PI/8+i*PI/4),.2/cos(PI/8)*sin(PI/8+i*PI/4)])],
 // Two summits and the road under them: the western pass.
 peaks:[[[-.86,-.5],[-.04,-.5],[-.45,.58]],[[.02,-.5],[.86,-.5],[.44,.28]],box(-.7,.7,-.7,-.6)],
 // A standing column, a broken one and the fallen stone: the ruin.
 ruin:[box(-.62,-.38,-.6,.46),box(-.7,-.2,.5,.66),[[.36,-.6],[.62,-.6],[.62,.1],[.36,.24]],box(-.12,.24,-.6,-.42),box(-.66,.66,-.75,-.64)],
 // Four long points: the three roads and home, as in the market floor.
 star:[turn(kite(.92),0),turn(kite(.68),PI/2),turn(kite(.92),PI),turn(kite(.68),-PI/2)],
 // The wood-turners' dividers of Horunka, from the stamp in its square.
 dividers:[[[-.1,.58],[0,.58],[-.42,-.82],[-.54,-.82]],[[0,.58],[.1,.58],[.54,-.82],[.42,-.82]],
  [[-.195,-.07],[.195,-.07],[.165,.03],[-.165,.03]],Array.from({length:6},(_,i)=>[.17*cos(i*PI/3),.78+.17*sin(i*PI/3)])],
 // The north gate of the Town of Beginnings under its merlons.
 gate:[box(-.62,-.36,-.74,.02),box(.36,.62,-.74,.02),...arc(0,.02,.36,.62,0,PI,6),
  box(-.5,-.3,.72,.86),box(-.1,.1,.72,.86),box(.3,.5,.72,.86),box(-.5,.5,-.86,-.77)],
 // Medai's seal: the half sun over two ripples of the lake.
 lake:[[...Array.from({length:9},(_,i)=>[.54*cos(PI*i/8),.06+.54*sin(PI*i/8)])],...wave(-.3,.74),...wave(-.6,.56)],
 // A ferry under sail for the pier.
 boat:[[[-.76,-.06],[-.5,-.36],[.5,-.36],[.76,-.06]],box(-.04,.04,-.02,.82),[[.1,.06],[.64,.06],[.1,.76]],...wave(-.66,.62)],
 // The spire that holds the labyrinth, in three diminishing stages.
 tower:[[[-.42,-.82],[.42,-.82],[.35,-.27],[-.35,-.27]],[[-.3,-.22],[.3,-.22],[.24,.3],[-.24,.3]],[[-.19,.35],[.19,.35],[.12,.88],[-.12,.88]]],
 // The clock of Tolbana at ten past ten.
 clock:[...arc(0,0,.68,.84,0,tau,12),...Array.from({length:4},(_,i)=>turn(box(-.045,.045,.48,.62),i*PI/2)),
  turn(kite(.36,.07),1.02),turn(kite(.5,.07),-1.05)]
};
// ---- Tolbana: the itinerary rule ----
// mesh: 'lines', or 'stations 0' to 'stations 3' along the street.
export function itinerary(k,pass,log,mesh){
 const make=on=>builder(k,pass,(x,y)=>town.plan(x,y),ground.town,log,on);
 const L=make(mesh==='lines'),S=[0,1,2,3].map(c=>make(mesh==='stations '+c)),at=y=>S[group.town(y)];
 const all=[...stations,tower];
 // Stations that sit on a line. Both side roads begin at the junction.
 const on=line=>all.filter(s=>line===2?s.id==='tower':s.id!=='tower'&&(s.line===line||s.id==='join'));
 for(const {line,path} of [...lines,northLine]){
  const side=line===1||line===-1;
  for(let leg=1;leg<path.length;leg++){
   const [ax,ay]=path[leg-1],[bx,by]=path[leg],len=hypot(bx-ax,by-ay),ux=(bx-ax)/len,uy=(by-ay)/len;
   // Along the leg: d metres from its start, o metres to the left.
   const P=(d,o)=>[ax+ux*d-uy*o,ay+uy*d+ux*o];
   // Leave room for every roundel and elbow that sits on this leg.
   const holes=on(line).map(s=>{
    const [x,y]=spot(s),d=(x-ax)*ux+(y-ay)*uy,off=abs(-(x-ax)*uy+(y-ay)*ux);
    return off<.05?[d-s.r-.012,d+s.r+.012]:null;
   }).filter(Boolean);
   if(side)holes.push(leg===1?[len-.2,len+1]:[-1,.2]);
   // A bar at every 200 m of road, wherever the leg runs with the street.
   // The first is the threshold of the rule, half a metre outside the rose.
   const cuts=[];
   if(abs(ux)<1e-9)for(let j=0;j<=40;j++){
    const d=((line===2?1:-1)*(rim+pitch*j)-ay)*uy;
    if(d>.05&&d<len-.05&&!holes.some(h=>d>h[0]-.14&&d<h[1]+.14))cuts.push({d,j});
   }
   const stops=[0,...cuts.map(c=>c.d),len];
   for(let i=1;i<stops.length;i++){
    const from=stops[i-1]+(i>1?rail.bar:0),to=stops[i]-(i<stops.length-1?rail.bar:0);
    // Split the run at each hole.
    const runs=[[from,to]];
    for(const h of holes)for(let r=runs.length-1;r>=0;r--){
     const [a,b]=runs[r];
     if(h[1]<=a||h[0]>=b)continue;
     runs.splice(r,1,...[[a,h[0]],[h[1],b]].filter(q=>q[1]-q[0]>.04));
    }
    for(const [a,b] of runs){
     const tag='line '+line+' leg '+leg;
     L.plate([P(a,-rail.strip),P(b,-rail.strip),P(b,rail.strip),P(a,rail.strip)],patina,
      {from:-relief.sunk,to:relief.bronze,lip:.0045,top:1,arris:2,vary:.12,id:tag+' strip'});
     // Pale margins either side. Where a side road leaves the junction
     // they begin once they are clear of the margins of the plain road.
     const m0=side&&leg===1?max(a,.42):a;
     if(b-m0<.1)continue;
     for(const hand of [-1,1]){
      // Margin stones are cut at every second course of the setts.
      const n=max(1,round((b-m0)/.842));
      for(let m=0;m<n;m++){
       const c=m0+(b-m0)*m/n+(m?rail.joint/2:0),e=m0+(b-m0)*(m+1)/n-(m<n-1?rail.joint/2:0);
       const [o0,o1]=hand<0?[-rail.margin,-rail.strip]:[rail.strip,rail.margin];
       // No two stones wear down alike.
       const wear=.0007*(noise(c*3.1+line,e)-.5);
       L.plate([P(c,o0),P(e,o0),P(e,o1),P(c,o1)],['limestone',pale],
        {from:-relief.sunk,to:relief.slab+wear,lip:.007,id:tag+' margin'});
      }
     }
    }
   }
   for(const {d,j} of cuts){
    // Every second bar is a fare stage, and reaches a stone's length.
    const half=j%2?rail.margin:.31;
    at(P(d,0)[1]).plate([P(d-rail.bar,-half),P(d+rail.bar,-half),P(d+rail.bar,half),P(d-rail.bar,half)],j%2?patina:brass,
     {from:-relief.sunk,to:j?relief.bronze:relief.boss,lip:.0045,top:2,arris:3,vary:.1,id:'bar '+j+' line '+line});
   }
  }
  // An elbow where a side road turns to run with the street.
  if(side){
   const [x,y]=path[1];
   L.plate(L.circle(x,y,.19,12),['limestone',pale],{from:-relief.sunk,to:relief.slab,lip:.006,id:'elbow '+line,free:true});
   at(y).plate(L.circle(x,y,.1,8,PI/8),brass,{from:-relief.sunk,to:relief.boss,lip:.004,top:1,arris:3,id:'elbow boss '+line});
  }
 }
 for(const s of all){
  const [x,y]=spot(s),B=at(y);
  B.roundel(x,y,s.r,s.sign,s.id);
  // The fare from the clock, one stud to the stage, round the east side
  // where no line leaves the roundel.
  const R=s.r+.085,step=.098/R;
  for(let i=0;i<s.fare;i++){
   const a=(i-(s.fare-1)/2)*step;
   B.stud(x+R*cos(a),y+R*sin(a),.028,-.0006,relief.stud,'fare '+s.id);
  }
 }
 // The boss and the twelve bolts at the heart of the painted rose, which
 // is set out on the straight axes of the square.
 const O=builder(k,pass,(x,y)=>town.plain(x,town.font+y),ground.town,log,mesh==='stations 0');
 O.stud(0,0,datum.boss,-.0006,relief.boss,'datum');
 for(let i=0;i<12;i++)O.stud(datum.ring*cos(i*PI/6),datum.ring*sin(i*PI/6),datum.bolt,-.0006,relief.stud*.8,'datum bolt');
}

// ---- Medai: the bearing stones ----
// mesh: 'north' or 'west', the two groups of stones about the seal.
export function compass(k,pass,log,mesh){
 for(const b of bearings){
  const {plate,stud,roundel}=builder(k,pass,(x,y)=>about(b.bearing,y,x),ground.medai+b.lift,log,group.medai[b.id]===mesh);
  const {inner,outer,half,flare}=stone,wide=half+flare*(outer-inner);
  // A keystone that widens outwards, its two near corners rubbed away.
  const chip=.018+.02*noise(b.bearing,3.3),chip2=.014+.02*noise(b.bearing,9.1);
  plate([[-half+chip,inner],[half-chip2,inner],[half,inner+chip2],[wide,outer],[-wide,outer],[-half,inner+chip]],['limestone',lakeStone],
   {from:-relief.sunk,to:relief.slab,lip:.008,id:'stone '+b.id,free:true});
  const top=relief.slab,h=relief.onStone;
  // The sign of the place, then a dart that carries the eye on to it.
  roundel(0,inner+.62,.27,b.sign,'bearing '+b.id,top,h);
  plate([[-.085,outer-.33],[.085,outer-.33],[0,outer-.07]],brass,
   {from:top-.0004,to:top+h.sign,lip:.0035,top:1,arris:3,id:'dart '+b.id});
  // The fare by road, in rows of four across the near end.
  for(let i=0;i<b.fare;i++){
   const row=floor(i/4),count=min(4,b.fare-4*row),col=i-4*row;
   stud((col-(count-1)/2)*.085,inner+.085+.075*row,.024,top-.0006,h.stud,'fare '+b.id);
  }
 }
 for(const c of cardinals){
  const {plate}=builder(k,pass,(x,y)=>about(c.bearing,y,x),ground.medai+c.lift,log,group.medai[c.id]===mesh);
  const o={from:-relief.sunk,to:relief.bronze,lip:.004,top:1,arris:3};
  // North is a long split point, brighter on its western half.
  if(c.id==='north'){
   plate([[0,dart.inner],[dart.half*1.5,dart.inner+.16],[0,dart.inner+c.long]],patina,{...o,id:'north east half'});
   plate([[0,dart.inner],[0,dart.inner+c.long],[-dart.half*1.5,dart.inner+.16]],brass,{...o,id:'north west half'});
  }else plate([[-dart.half,dart.inner],[dart.half,dart.inner],[0,dart.inner+c.long]],patina,{...o,id:'cardinal '+c.id});
 }
 // The graduated card between the darts.
 card.lifts.forEach((lift,i)=>{
  const b=10*i;
  if(lift===null||b%90===0)return;
  const {plate}=builder(k,pass,(x,y)=>about(b,y,x),ground.medai+lift,log,group.tick(b)===mesh);
  const far=card.inner+(b%30?card.short:card.long);
  plate([[-card.half,card.inner],[card.half,card.inner],[card.half,far],[-card.half,far]],patina,
   {from:-relief.sunk,to:relief.bronze-.001,lip:.004,top:2,arris:3,vary:.14,id:'tick '+b});
 });
}
