import {pane,petal,pin,ring,sides,tau,bark,elm,bone,bronze,brass,gold,pitch,cobalt,oxblood} from './upperwork-kit.js';
const {cos,sin,PI}=Math;
const teal=['wood','#174550'],blue=['wood','#1b3b4d'],tin=['verdigris','#436864'];
const span=2.974239,dialX=-span/2,dialZ=5.877;
const pearl=['jewel','#e9d7a5'],face=['jewel','#14384c'];

function bank(k,j,bay){
 // The three work benches share daylight under the eaves. The narrow
 // piers coincide with the building's original frame and lower braces.
 const f=k.frame(bay*span,0,8.916);
 if(!j){
  pane(f,0,-.297,0,2.406,1.624,bay===0?['glass','#3d505c']:['glass','#384853']);
  f.box(0,-.238,-.205,2.832,.396,.181,blue);
  f.box(0,-.267,-.096,2.859,.437,.108,elm);
  f.box(0,-.242,1.571,2.799,.315,.171,teal);
  for(const s of sides){
   f.box(s*1.241,-.196,-.019,.162,.396,1.688,bark);
   f.box(s*1.309,-.244,.002,.082,.371,1.667,teal);
   f.beam([s*.999,-.06,-.654],[s*.999,-.399,-.207],.119,.128,bark);
  }
  for(let i=-1;i<=1;i++)f.box(i*.587,-.323,.003,.074,.124,1.581,elm);
  f.box(0,-.334,1.046,2.411,.063,.057,teal);
  f.box(0,-.398,1.629,2.728,.059,.052,brass);
  return;
 }
 if(j===1){
  for(const s of sides){
   f.box(s*1.241,-.398,.006,.061,.031,1.593,brass);
   for(const h of [0,1.508])f.box(s*1.244,-.337,h,.212,.209,.078,brass);
  }
  f.box(0,-.44,-.179,2.837,.041,.022,brass);
  // One arch over each pair of lights, with a small colour roundel.
  for(const s of sides){
   const x=s*.592;
   ring(f,x,-.368,1.014,.581,.043,bronze,17,.117,PI-.117);
   pin(f,x,-.377,1.334,.132,(s+bay===0)?oxblood:cobalt,.054,12);
   ring(f,x,-.391,1.334,.142,.023,brass,16);
   for(const u of sides)f.beam([x+.096*u,-.346,1.242],[x+.291*u,-.346,1.091],.029,.026,brass);
  }
  f.box(0,-.308,.503,2.384,.041,.036,elm);
  f.box(0,-.318,.007,2.408,.091,.059,teal);
 }else{
  for(let i=-2;i<=2;i++){
   const x=i*.587;
   for(const z of [.074,.976])f.box(x,-.383,z,.094,.021,.037,brass);
   if(i%2!==0)continue;
   for(const z of [.211,.861])pin(f,x,-.406,z,.017,gold,.034,6);
  }
  for(const s of sides){
   const x=s*.592;
   for(let i=0;i<4;i++)petal(f,x,-.397,1.334,i*PI/2,.091,.042,gold);
   pin(f,x,-.418,1.334,.035,pearl,.023,7);
   for(let i=0;i<5;i++){
    const t=.472+.549*i;
    pin(f,x+.563*cos(t),-.389,1.014+.563*sin(t),.021,gold,.027,6);
   }
  }
 }
}

function weathering(k,j){
 if(!j){
  k.box(0,-.327,10.627,8.711,.469,.091,bark);
  k.face([[-4.364,-.58,10.706],[4.364,-.58,10.706],[4.364,-.087,10.972],[-4.364,-.087,10.972]],tin);
  k.box(0,-.564,10.646,8.727,.052,.086,tin);
  for(const s of sides)k.face([[s*4.36,-.576,10.687],[s*4.36,-.08,10.963],[s*4.36,-.08,10.627]],teal);
  k.box(0,-.2,10.889,8.705,.058,.069,tin);
  for(const x of [-span/2,span/2]){
   k.box(x,-.252,8.721,.252,.281,1.938,bark);
   for(const z of [8.727,10.453])k.box(x,-.267,z,.282,.316,.164,teal);
  }
 }else if(j===1){
  for(let i=-7;i<=7;i++)k.beam([i*.611,-.566,10.733],[i*.611,-.102,10.981],.027,.033,bronze);
  k.box(0,-.577,10.648,8.722,.031,.014,gold);
  for(const x of [-span/2,span/2])for(const z of [8.766,10.571]){
   k.box(x,-.417,z,.279,.037,.029,brass);pin(k,x,-.459,z+.014,.038,gold,.031);
  }
 }
}

function valance(k,j){
 // A short shade over the eastern window. Alternating widths of undyed
 // linen, indigo and ochre. The lip is scalloped, not a straight cut.
 const f=k.frame(span,0,7.122),dy=['linen','#224b63'],raw=['linen','#ead8ac'],rust=['linen','#b55b31'];
 const at=(i,t)=>[(i-4.5)*.263,-.095-t*.472, .032-.365*t-.039*sin(PI*t)];
 if(!j){
  for(let i=0;i<9;i++){
   const col=i===4?rust:i%2?raw:dy;
   for(let t=0;t<3;t++)f.face([at(i,t/3),at(i+1,t/3),at(i+1,(t+1)/3),at(i,(t+1)/3)],col);
   const edge=a=>[(i+a-4.5)*.263,-.571,-.421-.091*sin(a*PI)];
   const scallop=[at(i,1),at(i+1,1)];
   for(let n=6;n>=0;n--)scallop.push(edge(n/6));
   f.face(scallop,col);
  }
  f.box(0,-.543,-.363,2.464,.047,.042,elm);
  f.box(0,-.064,.021,2.655,.143,.067,bark);
  for(const s of sides)f.beam([s*1.107,-.054,-.602],[s*1.107,-.543,-.353],.044,.064,pitch);
 }else if(j===1){
  for(const s of sides)pin(f,s*1.216,-.581,-.342,.047,brass,.063);
  for(let i=0;i<9;i++){
   const x=(i-4.5)*.263;
   const lip=(t,z)=>[x+t*.263,-.581,z-.09*sin(PI*t)];
   for(let n=0;n<6;n++)f.face([lip(n/6,-.398),lip((n+1)/6,-.398),lip((n+1)/6,-.414),lip(n/6,-.414)],brass);
  }
 }else{
  for(const s of sides){
   for(const z of [-.567,-.477])pin(f,s*1.103,-.156,z,.027,brass,.057,6);
  }
 }
}

function cog(k,x,y,z,r,material){
 ring(k,x,y,z,r,.026,material,18,0,tau,.027);
 for(let i=0;i<6;i++){
  const a=tau*i/6;
  k.beam([x,y+.014,z],[x+r*.946*cos(a),y+.014,z+r*.946*sin(a)],.017,.019,material);
 }
 pin(k,x,y-.011,z,.031,bronze,.067,8);
 for(let i=0;i<14;i++){
  const a=tau*i/14;
  const p=(u,t,b=0)=>[x+cos(a+u)*t,y+b,z+sin(a+u)*t];
  k.face([p(-.114,r-.006),p(-.081,r+.017),p(.081,r+.017),p(.114,r-.006)],material);
  k.face([p(-.081,r+.017),p(.081,r+.017),p(.081,r+.017,.026),p(-.081,r+.017,.026)],material);
  for(const s of sides)k.face([p(s*.114,r-.006),p(s*.081,r+.017),p(s*.081,r+.017,.026),p(s*.114,r-.006,.026)],material);
 }
}

function hand(k,hour){
 const centre=k.point(0,0,0),end=hour?.291:.382,y=hour?-.471:-.503;
 const m={hour,centre,start:k.mark()};
 k.beam([0,y,-.117],[0,y,end-.056],.026,hour?.036:.023,hour?gold:bone);
 k.face([[0,y-.022,end],[-.052,y-.022,end-.089],[0,y-.022,end-.128],[.052,y-.022,end-.089]],hour?gold:bone);
 pin(k,0,y-.019,-.095,.036,hour?gold:bone,.032,8);
 m.end=k.mark();k.mark(m);
}
function hangingDial(base,j){
 const k=base.frame(dialX,0,dialZ);
 if(!j){
  k.box(0,-.322,1.029,1.429,.149,.107,pitch);
  k.box(0,-.194,.983,.179,.377,.194,bronze);
  for(const s of sides){
   k.rod([s*.409,-.359,1.057],[s*.345,-.37,.392],.026,pitch,7);
   k.beam([s*.554,-.327,1.082],[s*.148,-.091,1.331],.053,.054,pitch);
  }
  pin(k,0,-.351,0,.559,pitch,.134,32);
  pin(k,0,-.393,0,.481,face,.069,32);
  ring(k,0,-.417,0,.534,.053,brass,36,0,tau,.067);
  for(const s of sides){
   const x=s*.209,tip=-1.18-.113*s;
   k.rod([x,-.328,-.398],[x,-.328,tip],.017,bronze,6);
   k.post(x,-.328,tip-.232,.287,.059,brass,8,.076);
   k.post(x,-.328,tip-.307,.091,.019,bronze,8,.062);
  }
  for(let i=0;i<12;i++){
   const a=i*PI/6;
   k.beam([cos(a)*.371,-.414,sin(a)*.371],[cos(a)*.452,-.414,sin(a)*.452],.022,i%3?.031:.052,i%3?gold:bone);
  }
  hand(k,true);hand(k,false);
  pin(k,0,-.541,0,.057,brass,.176,12);
  pin(k,0,-.55,0,.032,oxblood,.019,8);
 }else if(j===1){
  ring(k,0,-.416,0,.327,.011,gold,32);
  ring(k,0,-.39,0,.568,.018,bronze,32,0,tau,.052);
  for(const s of sides){
   pin(k,s*.683,-.419,1.079,.077,gold,.115,8);
   ring(k,s*.346,-.389,.453,.073,.023,brass,13,0,tau,.036);
   const tip=-1.18-.113*s;
   k.post(s*.209,-.328,tip+.011,.056,.083,bronze,8);
   k.post(s*.209,-.328,tip-.211,.026,.072,bronze,8);
  }
  cog(k,-.122,-.428,.043,.134,bronze);
  cog(k,.126,-.43,-.094,.126,brass);
  cog(k,0,-.411,.752,.164,brass);
  ring(k,0,-.36,.766,.254,.024,pitch,24,0,PI,.049);
  for(const s of sides)k.beam([s*.244,-.344,.776],[s*.087,-.344,.548],.034,.041,pitch);
  k.box(0,-.303,.752,.071,.053,.306,bronze);
  pin(k,0,-.432,.752,.036,oxblood,.136);
 }else{
  // The fine minute chapter and the holes in the turned rim are retained
  // only at a distance at which a single tick is still legible.
  for(let i=0;i<60;i++){
   const a=tau*i/60;
   if(i%5){
    const p=(u,r)=>[cos(a+u)*r,-.407,sin(a+u)*r];
    k.face([p(-.012,.419),p(-.012,.446),p(.012,.446),p(.012,.419)],gold);
   }else pin(k,.509*cos(a),-.43,.509*sin(a),.014,pitch,.023,7);
  }
  for(const s of sides){
   ring(k,s*.51,-.402,.879,.121,.023,bronze,14,0,tau,.04);
   k.box(s*.436,-.416,1.076,.293,.027,.019,brass);
   k.beam([s*.414,-.382,.932],[s*.599,-.382,.816],.019,.019,bronze);
   k.beam([s*.511,-.377,.992],[s*.511,-.377,1.051],.041,.033,bronze);
   pin(k,s*.512,-.411,.875,.028,brass,.049,7);
  }
 }
}

export function watchmaker(k,j){
 for(const i of [-1,0,1])bank(k,j,i);
 weathering(k,j);valance(k,j);hangingDial(k,j);
}

// Update only the two pointers when the visitor changes the local time.
// Rotation is about the surveyed dial normal, including the turn of the house.
export function clockwork(geometry,motions,yaw,x,y,z){
 const p=geometry.attributes.position,c=cos(yaw),s=sin(yaw);
 const parts=motions.map(({hour,centre,start,end})=>{
  const [u,v,w]=centre,a=new Float32Array((end-start)*3);
  for(let i=start,n=0;i<end;i++){
   a[n++]=(p.getX(i)-x-u)*c-(p.getY(i)-y-v)*s;
   a[n++]=p.getZ(i)-z-w;
   a[n++]=(p.getX(i)-x-u)*s+(p.getY(i)-y-v)*c;
  }
  return {a,hour,start,end,pivot:[u+x,v+y,w+z]};
 });
 let previous;
 return hour=>{
  if(previous===hour)return;
  previous=hour;
  p.clearUpdateRanges();
  for(const {a,hour:slow,start,end,pivot} of parts){
   const r=hour*tau/(slow?12:1),cr=cos(r),sr=sin(r);
   for(let i=start,n=0;i<end;i++){
    const u=a[n++],v=a[n++],depth=a[n++],h=u*cr+v*sr;
    p.setXYZ(i,pivot[0]+c*h+s*depth,pivot[1]-s*h+c*depth,pivot[2]-u*sr+v*cr);
   }
   p.addUpdateRange(start*3,(end-start)*3);
  }
  p.needsUpdate=true;
 };
}
