// Two decks of round timber on Horunka's square. Fourteen sawlogs each, in
// rows of five, four, three and two on a pair of squared bearers.
// Frame: X across the sticks, Y along them, Z up from the paving.
import {tau,sides,jitter,unit,lerp,clamp,baulk,wedge,stick,bast,ringed,oval,rest,shaded,lit,strip} from './market-sawmill-kit.js';
const {sin,cos,tan,hypot,sqrt,min,max,abs,PI}=Math;

// Bearers: section and top, then for each deck the two stations along it
// and the half length. The long deck is carried nearer its ends, on bearers
// no wider than its bottom row; the short one where the old props stood.
export const bearer={wide:.3,foot:.055,top:.325};
export const bearers={deckA:{stations:[-3,3],half:1.86},deckB:{stations:[-2.1203,2.1203],half:2.065}};
const kinds={
 spruce:{skin:[['wood','#6e4c37'],['wood','#5a3f30'],['wood','#77543d']],wood:['wood','#d8ad73'],heart:['wood','#c79a60'],core:.34},
 oak:{skin:[['wood','#50402f'],['wood','#443629'],['wood','#5b4936']],wood:['wood','#c99561'],heart:['wood','#96683f'],core:.62},
 pine:{skin:[['wood','#7d5238'],['wood','#63402d'],['wood','#8a5d40']],wood:['wood','#dcb57c'],heart:['wood','#c58a52'],core:.48}
};
const scar=['wood','#b9925f'],sap=['wood','#e6c48d'];
const oakBaulk=['wood','#73502f'],oakCut=['wood','#b98a58'],chock=['wood','#8d6441'];
const flag=['limestone','#9c9384'],flagDark=['limestone','#857c6f'];
// Ends of every stick along the deck (the old props' own, so that the
// walking contour still fits), species, and which end is the butt.
const plans={
 deckA:{seed:3,wood:'ssopsospsoosps',y:[[-4.28,4.49],[-4.35,4.4],[-3.92,4.52],[-4.27,4.26],[-4.02,4.48],[-4.05,4.41],[-4.3,3.89],[-4.34,4.59],[-4.22,3.93],[-4.08,3.72],[-4.08,3.72],[-4.23,4.38],[-4.37,4.34],[-4.03,4.26]]},
 deckB:{seed:41,wood:'opssosspossops',y:[[-3.52,3.47],[-2.9,3.29],[-3.21,3.31],[-3.06,3.5],[-3.15,3.05],[-3.14,3.17],[-3.53,3.12],[-3.52,2.87],[-2.84,3.17],[-3.19,3.58],[-2.83,3.02],[-3.42,3.54],[-3.49,3.44],[-3.47,2.88]]}
};
const rows=[5,4,3,2],letters={s:'spruce',o:'oak',p:'pine'};
const cache={};
// Taper of a stem, in radius: 4.6 mm a metre. Butts lie north in one row
// and south in the next, so every valley keeps its shape from cut to cut
// and a stick bears on both sticks under it along its whole length.
export const taper=.0046,slack=.002;
const girth=[.36,.346,.344,.342];
// Seat every stick. The bottom row lies on the two bearers, butt against
// butt. Every other stick rests in the valley of the two below.
export function deck(job){
 if(cache[job])return cache[job];
 const plan=plans[job],logs=[],lead=plan.seed%2?-1:1;
 let first=0;
 for(const [row,n] of rows.entries()){
  const sign=row%2?-lead:lead;
  for(let j=0;j<n;j++){
   const i=first+j,[y0,y1]=plan.y[i],q=plan.seed+i*7,mid=girth[row]+(row?.01:.014)*jitter(q);
   const log={i,row,y:[y0,y1],mid,sign,r:[mid+sign*taper*y0,mid+sign*taper*y1],butt:sign>0?1:0,q,
    kind:kinds[letters[plan.wood[i]]],tilts:[[.05*jitter(q+2),.045*jitter(q+3)],[.05*jitter(q+4),.045*jitter(q+5)]]};
   log.at=y=>mid+sign*taper*y;
   if(row===0){
    // Touching the stick before it where both are thickest.
    const prev=logs[i-1],y=prev&&(sign>0?min(y1,prev.y[1]):max(y0,prev.y[0]));
    log.x=prev?prev.x+2*sqrt(log.at(y)*prev.at(y))+.003:0;
    log.z=bearer.top+mid;
   }else{
    const a=logs[first-rows[row-1]+j],b=logs[first-rows[row-1]+j+1];
    [log.x,log.z]=rest(mid,[a.x,a.z],a.mid,[b.x,b.z],b.mid,slack);
    log.on=[a.i,b.i];
   }
   logs.push(log);
  }
  if(row===0){
   const lo=min(...logs.map(l=>l.x-max(...l.r))),hi=max(...logs.map(l=>l.x+max(...l.r)));
   for(const l of logs)l.x-=(lo+hi)/2;
  }
  first+=n;
 }
 for(const log of logs){
  // Every centre line climbs towards the bottom row's butts.
  log.centre=y=>[log.x,y,log.z+lead*taper*y];
  log.section=bearers[job].stations.map(y=>[log.x,log.z+lead*taper*y]);
  log.ends=log.y.map(log.centre);
 }
 const out={logs,lead,...bearers[job],top:max(...logs.map(l=>max(l.ends[0][2]+l.r[0],l.ends[1][2]+l.r[1]))),
  common:[max(...logs.map(l=>l.y[0])),min(...logs.map(l=>l.y[1]))]};
 return cache[job]=out;
}
// A chock under the outside of a bottom stick: toe, run and rise so that
// its slope is tangent to the round.
export const chockSlope=38*PI/180,chockRun=.2;
export function chockAt(d,log,e,side){
 const y=d.stations[e],[x,z]=log.section[e],r=log.at(y);
 const px=x+side*r*sin(chockSlope),pz=z-r*cos(chockSlope);
 const toe=px-side*(pz-bearer.top)/tan(chockSlope);
 return {toe:[toe,y,bearer.top],run:[side*chockRun,0],rise:chockRun*tan(chockSlope)};
}

function far(part,d){
 const {k,b}=part,{logs,common}=d;
 const bark=['wood','#5e4633'],pale=['wood','#cfa26c'];
 const mean=y=>[0,4,12,13].map(i=>logs[i].centre(y));
 if(b===-4){
  // The last four faces: a cross that keeps the mass and the colour.
  const y0=common[0]+.5,y1=common[1]-.5,z0=.72,z1=d.top-.42;
  k.face([[0,y0,z0],[0,y1,z0],[0,y1,z1],[0,y0,z1]],bark);
  k.face([[-1.42,0,z0],[1.42,0,z0],[.3,0,z1],[-.3,0,z1]],bark);
 }else if(b===-3){
  // A prism through the centres of the four corner sticks.
  const a=mean(common[0]+.25).map(p=>[p[0],p[1],p[2]]),c=mean(common[1]-.25);
  const ring=q=>[q[0],q[1],q[3],q[2]];
  strip(k,ring(a),ring(c),bark);
  k.face(ring(a),pale);k.face(ring(c),pale);
 }else{
  const n=b===-1?8:4,inset=b===-1?.012:.04;
  for(const log of logs){
   // Square sticks for the half distance, eight sides for the near one.
   const [p,q]=log.ends,turn=n===4?PI/4:PI/8;
   const ring=(o,r,dy)=>{const out=[];for(let i=0;i<n;i++){const a=turn+tau*i/n;out.push([o[0]+r*sin(a),o[1]+dy,o[2]+r*cos(a)])}return out};
   const lo=ring(p,log.r[0]-inset,inset+.03),hi=ring(q,log.r[1]-inset,-inset-.03);
   strip(k,lo,hi,i=>log.kind.skin[n===8?i%2:0]);
   k.face(lo,log.kind.wood);k.face(hi,log.kind.wood);
  }
  if(b===-1)for(const y of d.stations)k.box(0,y,bearer.foot+.01,2*d.half-.03,bearer.wide-.03,bearer.top-bearer.foot-.02,oakBaulk);
 }
}

export function logs(part){
 const {k,b,job}=part,d=deck(job),all=d.logs;
 if(b<0)return far(part,d);
 if(b===0){
  for(const [e,y] of d.stations.entries()){
   baulk(k,0,y,bearer.foot,bearer.wide,2*d.half,bearer.top-bearer.foot,oakBaulk,PI/2,oakCut);
   // Flags under the bearer, bedded in the paving.
   for(const [n,x] of [-1.5,.03,1.52].entries())k.box(x+.04*jitter(n+e*3),y+.02*jitter(n+e*5+1),-.06,.5+.08*jitter(n+e),.46+.06*jitter(n*3+e),.115,(n+e)%2?flag:flagDark,.2*jitter(n*7+e));
   for(const side of sides){
    const w=chockAt(d,all[side<0?0:4],e,side);
    wedge(k,w.toe,w.run,w.rise,.17,chock,oakCut);
   }
  }
  for(const log of all){
   const [p,q]=log.ends,{skin}=log.kind,scarred=log.i%3===1?[2+log.i%5,1]:null;
   // Bark in long plates. One stick in three lost a strip on the skids.
   const tone=(i,j)=>scarred&&i===scarred[0]&&j===scarred[1]?scar:skin[abs(Math.round(7*jitter(log.q+i*3)))%3];
   const {ends,rims}=stick(k,p,q,log.r[0],log.r[1],tone,20,scarred?3:1,log.tilts);
   log.cuts=ends;
   for(const e of [0,1]){
    // A cut set back among its neighbours stands in their shade.
    const others=all.filter(o=>o!==log&&hypot(o.section[e][0]-log.section[e][0],o.section[e][1]-log.section[e][1])<.95);
    const proud=others.length?max(...others.map(o=>(e?1:-1)*(o.y[e]-log.y[e]))):0;
    log.sky=log.sky||[];log.sky[e]=.93-.34*clamp(proud/.55);
    // Sapwood round the heart, which is off the pith and never quite round.
    const c=pith(log,e),r=log.r[e]*bast,core=oval(20,r*log.kind.core*(.9+.16*(jitter(log.q+e*5+2)+.5)),c,.86+.1*jitter(log.q+e));
    lit(k,log.sky[e],()=>{
     // The bark shows as a collar around the cut.
     strip(k,rims[e],oval(20,r).map(v=>ends[e](v[0],v[1])),i=>tone(i,e?(scarred?2:0):0));
     ringed(k,ends[e],oval(20,r),core,log.kind.wood,c);
     ringed(k,ends[e],core,null,log.kind.heart,c);
    });
   }
  }
 }else if(b===1){
  for(const log of all){
   const {kind}=log;
   // Lopped branches: a ring of callus, then the pale stub. Only where
   // the stub stands clear of every other stick.
   const [p,q]=log.ends,axis=unit([q[0]-p[0],q[1]-p[1],q[2]-p[2]]),f=unit([axis[1],-axis[0],0]),e=[f[1]*axis[2]-f[2]*axis[1],f[2]*axis[0]-f[0]*axis[2],f[0]*axis[1]-f[1]*axis[0]];
   const whorls=log.kind===kinds.oak?3:5;
   for(let j=0;j<whorls;j++){
    const t=.1+.8*(j+.5+.6*jitter(log.q*3+j))/whorls,a=tau*(jitter(log.q*5+j*3)+.5),r=log.r[0]+(log.r[1]-log.r[0])*t;
    const u=[cos(a)*e[0]+sin(a)*f[0],cos(a)*e[1]+sin(a)*f[1],cos(a)*e[2]+sin(a)*f[2]],c=lerp(p,q,t);
    const size=.036+.022*(jitter(log.q+j*13)+.5),tip=c.map((v,m)=>v+u[m]*(r+.034+size*.4)+axis[m]*.018);
    if(tip[2]<bearer.top+.12||all.some(o=>o!==log&&hypot(o.centre(tip[1])[0]-tip[0],o.centre(tip[1])[2]-tip[2])<o.at(tip[1])+.035))continue;
    k.rod(c.map((v,m)=>v+u[m]*(r-.02)),tip,size*1.45,log.kind.skin[1],7,size);
    const E=unit([axis[0]-u[0]*(axis[0]*u[0]+axis[1]*u[1]+axis[2]*u[2]),axis[1]-u[1]*(axis[0]*u[0]+axis[1]*u[1]+axis[2]*u[2]),axis[2]-u[2]*(axis[0]*u[0]+axis[1]*u[1]+axis[2]*u[2])]);
    const F=[u[1]*E[2]-u[2]*E[1],u[2]*E[0]-u[0]*E[2],u[0]*E[1]-u[1]*E[0]];
    const top=(x,y,z=0)=>[tip[0]+x*E[0]+y*F[0]+z*u[0],tip[1]+x*E[1]+y*F[1]+z*u[1],tip[2]+x*E[2]+y*F[2]+z*u[2]];
    ringed(k,top,oval(7,size*.8),null,log.kind.wood,[0,0],.0015);
   }
  }
  // Inner chocks on the second bearer side, and bark shed under the cuts.
  for(const [e,y] of d.stations.entries())for(const side of sides){
   const w=chockAt(d,all[side<0?0:4],e,side);
   // An oak pin through the chock into the bearer.
   k.rod([w.toe[0]+w.run[0]*.62,y,bearer.top+w.rise*.62-.004],[w.toe[0]+w.run[0]*.62,y,bearer.top+w.rise*.62+.03],.016,oakBaulk,6,.013);
  }
  for(let n=0;n<9;n++){
   const end=n%2?1:-1,y=(end>0?d.common[1]:d.common[0])-end*(.25+.9*(jitter(n*5+part.i)+.5)),x=1.5*2*jitter(n*9+2+part.i);
   shaded(k,.6,()=>k.box(x,y,-.012,.1+.12*(jitter(n)+.5),.05+.05*(jitter(n+3)+.5),.024+.01*(n%3),all[n%14].kind.skin[n%3],3*jitter(n*4+1)));
  }
 }else if(b===2){
  for(const log of all)for(const e of [0,1]){
   const at=log.cuts[e],r=log.r[e]*bast,c=pith(log,e),dark=['wood','#4d3524'];
   // Drying checks open from the pith. The longest one reaches the bark.
   lit(k,log.sky[e]*.8,()=>{
    for(let j=0;j<3;j++){
     const a=2.1*j+1.7*jitter(log.q*5+j+e*9),l=(j?r*(.42+.3*(jitter(log.q+j+e)+.5)):r*.97),w=.0035+.0025*(j===0);
     const tipX=c[0]+l*cos(a),tipY=c[1]+l*sin(a);
     const far2=hypot(tipX,tipY)>r?r/hypot(tipX,tipY):1;
     k.face([at(c[0]+.012*cos(a),c[1]+.012*sin(a),.003),at(c[0]+l*.5*cos(a)-w*sin(a),c[1]+l*.5*sin(a)+w*cos(a),.003),at(tipX*far2,tipY*far2,.003),at(c[0]+l*.5*cos(a)+w*sin(a),c[1]+l*.5*sin(a)-w*cos(a),.003)],dark);
    }
   });
   if(e!==log.butt)continue;
   // The merchant's daub on the butt, and the sawyer's tally in chalk.
   const m=[r*.46*cos(1+log.q),r*.46*sin(1+log.q)],dab=[];
   for(let j=0;j<8;j++)dab.push(at(m[0]+.05*cos(tau*j/8),m[1]+.043*sin(tau*j/8),.004));
   lit(k,log.sky[e],()=>{
    k.face(dab,log.i%3?['linen','#9c3b29']:['linen','#2f5f7a']);
    const count=2+log.i%4;
    for(let j=0;j<count;j++){
     const x=-r*.5+j*.034,y=-r*.52;
     k.face([at(y,x,.004),at(y,x+.009,.004),at(y+.085,x+.021,.004),at(y+.085,x+.012,.004)],['linen','#efe6d0']);
    }
    if(count>3)k.face([at(-r*.52+.03,-r*.5-.02,.0045),at(-r*.52+.04,-r*.5-.02,.0045),at(-r*.52+.06,-r*.5+count*.034,.0045),at(-r*.52+.05,-r*.5+count*.034,.0045)],['linen','#efe6d0']);
   });
  }
  // Iron dogs hold the outside sticks to the bearers.
  for(const [e,y] of d.stations.entries())for(const side of sides){
   const log=all[side<0?0:4],[x,z]=log.section[e],r=log.at(y),iron=['iron','#3b3531'],yy=y+.115,phi=.62;
   const grip=[x+side*(r+.006)*cos(phi),yy,z-(r+.006)*sin(phi)],bite=[x+side*(r-.03)*cos(phi),yy,z-(r-.03)*sin(phi)];
   const foot=[x+side*(r*cos(phi)+.035),yy,bearer.top+.03];
   k.beam(bite,grip,.016,.016,iron);
   k.beam(grip,foot,.016,.016,iron);
   k.beam(foot,[foot[0],yy,bearer.top-.03],.016,.016,iron);
  }
 }else if(b===3){
  // What the felling left on the butt: a sliver of the hinge.
  for(const log of all){
   if(log.i%3===2)continue;
   const e=log.butt,at=log.cuts[e],r=log.r[e]*bast,a=.6+2.4*jitter(log.q+17),u=[cos(a),sin(a)],v=[-u[1],u[0]];
   const o=[u[0]*r*.78,u[1]*r*.78],P=(s,t,h)=>at(o[0]+v[0]*s+u[0]*t,o[1]+v[1]*s+u[1]*t,h);
   lit(k,log.sky[e],()=>{
    strip(k,[P(-.1,-.011,0),P(.1,-.011,0),P(.1,.011,0),P(-.1,.011,0)],[P(-.085,-.006,.016),P(.07,-.005,.021),P(.075,.006,.019),P(-.08,.007,.012)],log.kind.heart);
    k.face([P(-.085,-.006,.016),P(.07,-.005,.021),P(.075,.006,.019),P(-.08,.007,.012)],sap);
   });
  }
 }
}
// Pith of one cut, a couple of centimetres off the middle.
function pith(log,e){
 return [.07*log.r[e]*2*jitter(log.q+e*11+6),.07*log.r[e]*2*jitter(log.q+e*13+8)];
}
