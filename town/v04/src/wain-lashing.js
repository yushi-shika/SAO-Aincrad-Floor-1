// Rope work. Each wain is made fast the way its trade would do it: a
// carter's hitch over sawn boards, a twisted windlass and a chain on round
// timber, beckets, seizings, girths and tapes under the tilts.
import {sides,tau,hemp,twine,hide,iron,black,edge,polish,brass,curve,circle,strip,tube,hitch,stud} from './wain-fittings.js';
import {stack,pile,bunk} from './wain-cargo.js';
import {creels,upperCreels} from './wain-stowage.js';
import {bow,girth,stations} from './wain-tilt.js';
const {sin,cos,PI,hypot,min,max,abs,sqrt,atan2,floor}=Math;
const deck=1.027,manila=['rope','#c2a06c'],tarry=['rope','#7d6243'],sisal=['rope','#d8c08e'];

// The taut line over a set of round sections, from one anchor to the other.
function over(discs,left,right,slack=.012){
 const pts=[left,right];
 for(const [x,z,r] of discs)for(let i=0;i<=18;i++){
  const a=PI*i/18;
  pts.push([x+(r+slack)*cos(a),z+(r+slack)*sin(a)]);
 }
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const hull=[];
 for(const p of pts){
  while(hull.length>1){
   const a=hull[hull.length-2],c=hull[hull.length-1];
   if((c[0]-a[0])*(p[1]-a[1])-(c[1]-a[1])*(p[0]-a[0])>=0)hull.pop();else break;
  }
  hull.push(p);
 }
 return hull;
}
const lay=(k,pts,r,m,n=5)=>curve(k,pts,r,m,[.31,.83,.46],n);
// Round turn and two half hitches on a ring bolt, the fall left hanging.
function madeFast(k,b,x,y,z,side,m=manila,r=.011){
 if(b===1){
  circle(k,9,a=>[x+side*.012*cos(a),y+.034*cos(a),z-.03+.034*sin(a)],r,m,[1,0,0],4);
 }else if(b===2){
  for(let j=0;j<2;j++)circle(k,8,a=>[x+side*(.004+.02*cos(a)),y+.02*sin(a),z+.05+j*.026],r,m,[0,0,1],4);
  lay(k,[[x+side*.02,y+.012,z+.04],[x+side*.03,y+.03,z-.03],[x+side*.022,y+.035,z-.16],[x+side*.026,y+.03,z-.24]],r*.92,m,4);
  k.rod([x+side*.026,y+.03,z-.24],[x+side*.026,y+.03,z-.275],r*1.2,hide,5,r*.9);
 }
}
// A bowline's eye through the ring, with its collar above the knot.
function eye(k,b,x,y,z,side,m=manila,r=.011){
 if(b===1)circle(k,9,a=>[x+side*.01*cos(a),y+.03*cos(a),z-.012+.04*sin(a)],r,m,[1,0,0],4);
 else if(b===2){
  circle(k,7,a=>[x+side*(.002+.018*cos(a)),y+.018*sin(a),z+.045],r,m,[0,0,1],4);
  circle(k,7,a=>[x+side*.004,y+.022*cos(a),z+.062+.014*sin(a)],r*.9,m,[1,0,0],4);
  lay(k,[[x+side*.01,y-.014,z+.05],[x+side*.018,y-.03,z+.0],[x+side*.014,y-.034,z-.05]],r*.9,m,4);
 }
}
// Spare line made up in a hank with frapping turns, hung by its own eye.
function hank(k,b,x,y,z,turn=0,m=manila,l=.42){
 const c=cos(turn),s=sin(turn);
 if(b===1){
  for(let j=0;j<4;j++){
   const loop=[],w=.055+.008*j;
   for(let i=0;i<10;i++){
    const a=tau*i/10,u=w*sin(a)*(1+.25*cos(a)),d=.012*(j-1.5);
    loop.push([x+c*u+s*d,y-s*u+c*d,z-l/2+(l/2)*cos(a)-.01*j]);
   }
   curve(k,loop,.011,m,[s,c,0],4,true);
  }
 }else if(b===2){
  for(let j=0;j<5;j++)circle(k,8,a=>[x+c*.048*cos(a)+s*.03*sin(a),y-s*.048*cos(a)+c*.03*sin(a),z-.1-j*.021],.0105,m,[0,0,1],4);
  lay(k,[[x,y,z+.03],[x+s*.02,y+c*.02,z+.07],[x,y,z+.1]],.0105,m,4);
 }
}
// Open links, alternately flat and on edge, strung along a path.
function chain(k,pts,pitch=.062,m=black){
 let carry=0,flat=false;
 for(let i=0;i<pts.length-1;i++){
  const a=pts[i],c=pts[i+1],d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],l=hypot(...d);
  if(l<1e-6)continue;
  const u=d.map(q=>q/l),e=abs(u[1])>.9?[1,0,0]:[u[2]*0-0*0,1,0],f0=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]],fl=hypot(...f0)||1,f=f0.map(q=>q/fl),g=[u[1]*f[2]-u[2]*f[1],u[2]*f[0]-u[0]*f[2],u[0]*f[1]-u[1]*f[0]];
  for(let t=carry;t<l;t+=pitch){
   const o=[a[0]+u[0]*t,a[1]+u[1]*t,a[2]+u[2]*t],w=flat?f:g;flat=!flat;
   const loop=[[.042,0],[.025,.016],[-.025,.016],[-.042,0],[-.025,-.016],[.025,-.016]].map(([p,q])=>[o[0]+u[0]*p+w[0]*q,o[1]+u[1]*p+w[1]*q,o[2]+u[2]*p+w[2]*q]);
   curve(k,loop,.0052,m,flat?f:g,3,true);
  }
  carry=(carry+pitch*Math.ceil((l-carry)/pitch))-l;
 }
}
const span=(hull,y,drift=0)=>hull.map(([x,z],i)=>[x,y+drift*sin(i*1.7),z]);

function carter(part){
 // Two lines over the stick, hauled down on the off side with a carter's
 // hitch: a bight laid in the standing part serves as the purchase.
 const {k,b}=part,top=stack.top+.09,half=stack.half;
 for(const y of [-.398,.398]){
  const line=[[-1.086,y,1.16],[-1.05,y,1.31],[-half-.016,y,top-.07],[-half+.03,y,top+.004],[-.45,y,top+.012],[.2,y,top+.012],[half-.03,y,top+.004],[half+.016,y,top-.07]];
  if(b===1){
   lay(k,line,.0125,manila);
   // The three parts of the purchase.
   const bight=[half+.03,y,1.5],ring=[1.086,y,1.16];
   k.rod(line[line.length-1],bight,.0125,manila,5);
   for(const d of [-.014,.014])k.rod([bight[0],y+d,bight[2]-.03],[ring[0],y+d*.7,ring[2]],.0118,manila,5);
   circle(k,8,a=>[bight[0]+.004,y+.03*cos(a),bight[2]-.03+.038*sin(a)],.0118,manila,[1,0,0],4);
  }else if(b===2){
   for(let j=0;j<3;j++)circle(k,7,a=>[half+.03+.019*cos(a),y+.019*sin(a),1.54+j*.024],.0118,manila,[0,0,1],4);
  }
  eye(k,b,-1.086,y,1.16,-1);
  madeFast(k,b,1.086,y,1.16,1);
 }
 // What is left of the fall is hanked on the middle stake.
 hank(k,b,1.094,.03,1.72,PI/2);
 if(b===1){
  // A toggle twisted into the after lashing takes up what the wood sheds.
  k.rod([-.04,-.5,top+.03],[.09,-.2,top+.055],.019,['wood','#8a6240'],6,.015);
  circle(k,8,a=>[.02+.03*cos(a),-.398+.012*sin(a),top+.03+.03*sin(a)],.0125,manila,[0,1,0],4);
 }
}

function woodsman(part){
 const {k,b}=part,all=pile();
 const section=y=>all.map(s=>{
  const t=(y-s.y[0])/(s.y[1]-s.y[0]),r=s.r[0]+(s.r[1]-s.r[0])*t,z=s.z[0]+(s.z[1]-s.z[0])*(t-.24)/.55;
  return [s.x,z,r];
 });
 // Aft, a chain and its lever. Forward, a doubled rope twisted with a pole.
 const aft=over(section(-.398),[-1.086,1.16],[1.086,1.16],.014);
 const fore=over(section(.398),[-1.086,1.16],[1.086,1.16],.016);
 if(b===1){
  lay(k,span(aft,-.398),.011,black,4);
  for(const d of [-.02,.02])lay(k,span(fore,.398+d,.004),.0135,tarry);
  // The pole has been turned six times and is lashed back to the pile.
  const crown=fore[floor(fore.length/2)];
  k.rod([crown[0]-.34,.27,crown[1]+.05],[crown[0]+.3,.56,crown[1]+.03],.024,['wood','#9b7448'],6,.02);
  for(let j=0;j<5;j++)circle(k,7,a=>[crown[0]-.07+j*.035,.398+.03*cos(a),crown[1]+.012+.03*sin(a)],.0135,tarry,[1,0,0],4);
  // Binder: hook, over-centre lever and its keeper.
  k.beam([1.01,-.398,1.42],[1.06,-.398,1.2],.03,.016,iron);
  k.beam([1.035,-.398,1.31],[1.07,-.398,1.66],.026,.014,edge);
 }else if(b===2){
  madeFast(k,2,1.086,.398,1.16,1,tarry,.0135);
  madeFast(k,2,-1.086,.398,1.16,-1,tarry,.0135);
  lay(k,[[.3,.56,2.4],[.2,.62,2.3],[.1,.5,2.25]],.008,sisal,4);
  circle(k,6,a=>[1.07+.014*cos(a),-.398,1.67+.014*sin(a)],.005,polish,[0,1,0],3);
 }else if(b===3){
  chain(k,span(aft,-.398));
 }
 if(b===1){madeFast(k,1,1.086,.398,1.16,1,tarry,.0135);madeFast(k,1,-1.086,.398,1.16,-1,tarry,.0135)}
 hank(k,b,-1.094,-.04,1.9,PI/2,tarry,.5);
}

function fisher(part){
 const {k,b}=part;
 // One becket rove through the bails of the near creels to the stringer,
 // so a tipped basket cannot shed its catch on the road.
 const bails=[...upperCreels.map(([x,y,r,h,o,lift],i)=>[x,y,deck+(i===2?.62*1.07:lift)+h*1.26]),[-.7,1.42,deck+.44*1.26]];
 if(b===1){
  bails.sort((a,c)=>a[1]-c[1]);
  const [sx,sz]=bow(girth*.215);
  lay(k,[[sx+.03,bails[0][1]-.3,sz-.03],...bails,[sx+.03,1.62,sz-.03]],.008,sisal,4);
  // Two round turns hold the eel trap to the middle bow.
  for(const d of [0,.022])circle(k,10,a=>[.2+.19*cos(a),.0+d,deck+.83+.19*sin(a)],.009,tarry,[0,1,0],4);
 }else if(b===2){
  for(const [x,y,r,h,open] of creels)if(!open){
   // Lid toggle on a short lanyard.
   k.rod([x-.03,y+.03,deck+h*1.075],[x+.03,y-.03,deck+h*1.075],.008,['wood','#6a4a31'],5);
   lay(k,[[x,y,deck+h*1.07],[x+r*.3,y+r*.2,deck+h*1.0],[x+r*.62,y+r*.1,deck+h*.9]],.004,sisal,3);
  }
  hitch(k,.2,.03,deck+1.03,1);
 }
}

function chandler(part){
 const {k,b}=part;
 if(b===1){
  // Each coil is stopped in three places with small stuff.
  for(const [x,y,z,R,r,n] of [[.42,-.35,deck,.38,.045,5],[-.3,.82,deck,.33,.036,6]])for(let j=0;j<3;j++){
   const a=.5+j*tau/3,h=r*n;
   circle(k,8,q=>[x+(R+(r*.8+.012)*cos(q))*cos(a),y+(R+(r*.8+.012)*cos(q))*sin(a),z+h+(h+.012)*sin(q)],.006,sisal,[-sin(a),cos(a),0],3);
  }
  // The sweeps are seized to the fourth bow so they cannot walk aft.
  const [x,z]=bow(girth*.83);
  for(let j=0;j<5;j++)circle(k,8,a=>[.78+.075*cos(a),.82+j*.011,1.555+.05*sin(a)],.006,tarry,[0,1,0],3);
  lay(k,[[.86,.84,1.56],[.98,.843,1.8],[x-.03,.843,z-.04]],.006,tarry,4);
 }else if(b===2){
  for(const [x,y,z,R,r,n] of [[.42,-.35,deck,.38,.045,5],[-.3,.82,deck,.33,.036,6]])for(let j=0;j<3;j++){
   const a=.5+j*tau/3;
   lay(k,[[x+(R+r)*cos(a),y+(R+r)*sin(a),z+2*r*n],[x+(R+r+.03)*cos(a),y+(R+r+.03)*sin(a),z+2*r*n+.015],[x+(R+r+.04)*cos(a+.05),y+(R+r+.04)*sin(a+.05),z+2*r*n-.03]],.005,sisal,3);
  }
  const [x,z]=bow(girth*.83);
  hitch(k,x-.05,.82,z-.08,1);
 }
}

function miller(part){
 const {k,b}=part;
 // A miller's knot on the slumped sack: two turns riding over the first.
 const c=cos(1.2),s=sin(1.2),at=(u,v,h)=>[.1+c*u+s*v,-1.28-s*u+c*v,deck+h];
 if(b===1){
  k.rod(at(0,.33,.13),at(0,.47,.17),.07,['linen','#e0d3b1'],7,.045);
  k.rod(at(0,.47,.17),at(0,.55,.2),.05,['linen','#e0d3b1'],7,.075);
 }else if(b===2){
  for(let j=0;j<2;j++)circle(k,8,a=>at(.05*cos(a),.462+j*.014,.168+.05*sin(a)),.006,twine,[0,1,0],3);
  lay(k,[at(.03,.46,.2),at(.07,.44,.24),at(.11,.47,.2)],.005,twine,3);
  lay(k,[at(-.02,.47,.21),at(-.06,.5,.23),at(-.1,.47,.17)],.005,twine,3);
 }
}

function clocksmith(part){
 const {k,b}=part,top=deck+1.62;
 // Two guys from the hood to the stringers, each set up with a lanyard.
 for(const side of sides){
  const [sx,sz]=bow(side<0?girth*.215:girth*.785),a=[side*.24,-.78,top],c=[sx-side*.05,-.843,sz-.035],m=[a[0]+(c[0]-a[0])*.55,a[1]+(c[1]-a[1])*.55,a[2]+(c[2]-a[2])*.55];
  if(b===1){
   k.rod(a,m,.008,sisal,4);
   for(const d of [-.012,.012])k.rod([m[0],m[1]+d,m[2]],[c[0],c[1]+d,c[2]],.007,sisal,4);
   circle(k,8,q=>[c[0]+.03*cos(q),c[1],c[2]+.03*sin(q)],.007,sisal,[0,1,0],3);
   // Felt under the rope where it bears on the walnut.
   k.box(side*.235,-.78,top-.03,.03,.3,.07,['linen','#6a7778']);
  }else if(b===2){
   circle(k,7,q=>[m[0]+.016*cos(q),m[1]+.016*sin(q),m[2]],.007,sisal,[0,0,1],3);
   hitch(k,c[0]-side*.02,c[1]+.03,c[2]-.02,side);
  }
 }
 // The great wheel is stopped to its cradle through two crossings.
 const o=[.6,-1.16,deck+.24];
 if(b===1){
  for(const d of sides)for(let j=0;j<3;j++)k.rod([o[0]+d*.17,o[1]+d*.11,deck+.2],[o[0]-d*.02+.008*j,o[1]-d*.012,o[2]+.03+.012*j],.006,tarry,4);
 }else if(b===2){
  for(const d of sides)hitch(k,o[0]+d*.17,o[1]+d*.11,deck+.22,d);
 }
}

function mercer(part){
 const {k,b}=part;
 // Woven tape round each tier, finished in a bow that one pull will free.
 const tape=['linen','#efe2c2'];
 for(const y of [-1.3,-.82,-.2,.3]){
  const discs=[];
  for(let row=0;row<3;row++)for(let i=0;i<4-row;i++)discs.push([-.81+.107*row+i*.214,deck+.03+.103+row*.186,.103]);
  const hull=over(discs,[-.93,deck+.035],[-.06,deck+.035],.004);
  if(b===1){
   for(let i=0;i<hull.length-1;i++){
    const [x0,z0]=hull[i],[x1,z1]=hull[i+1];
    k.face([[x0,y-.017,z0],[x0,y+.017,z0],[x1,y+.017,z1],[x1,y-.017,z1]],tape);
   }
  }else if(b===2){
   const crest=hull.reduce((a,p)=>p[1]>a[1]?p:a);
   for(const d of sides){
    circle(k,8,a=>[crest[0]+d*(.034+.03*cos(a)),y+.012*sin(a),crest[1]+.012+.018*sin(a)],.004,tape,[0,1,0],3);
    lay(k,[[crest[0],y,crest[1]+.008],[crest[0]+d*.03,y+.02,crest[1]-.01],[crest[0]+d*.045,y+.03,crest[1]-.06]],.004,tape,3);
   }
   k.box(crest[0],y,crest[1]+.004,.016,.03,.012,tape);
  }
 }
}

// Every wain keeps a halter line on the near shaft, and no two the same.
function halter(part){
 const {k,b,i,job}=part,side=i%2?1:-1,t=.5+.08*(i%3);
 const at=v=>[side*(.813+v*.101),1.432+v*1.814,.895-.755*v];
 const [x,y,z]=at(t);
 if(b===1){
  // Clove hitch: two turns, the second crossing the first.
  for(const d of [-.016,.016])circle(k,9,a=>[x+.075*cos(a),y+d+.02*cos(a),z-.008+.08*sin(a)],.0085,i%2?tarry:manila,[0,1,0],4);
 }else if(b===2){
  k.rod([x-side*.06,y-.03,z+.07],[x+side*.06,y+.03,z+.07],.0085,i%2?tarry:manila,4);
  // The fall stops a hand above the apron.
  const fall=min(.4,z-part.apron-.1);
  lay(k,[[x+side*.07,y,z-.02],[x+side*.075,y+.04,z-fall*.5],[x+side*.07,y+.02,z-fall]],.0085,i%2?tarry:manila,4);
 }
 if(job==='flour'||job==='dyer'||job==='fish')hank(k,b,side*1.0,1.78,1.5,0,i%2?tarry:manila,.36);
}

export function lashings(part){
 const {b,job}=part;
 if(b<1)return;
 switch(job){
  case 'boards':carter(part);break;
  case 'timber':woodsman(part);break;
  case 'fish':fisher(part);break;
  case 'cordage':chandler(part);break;
  case 'flour':miller(part);break;
  case 'clock':clocksmith(part);break;
  case 'dyer':mercer(part);break;
 }
 halter(part);
}
