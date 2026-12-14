// Sailcloth laid out to whiten in the dry hollow behind the shore ridge,
// out of the lake wind. Four lengths at four stages point up the slope at
// the high-water bell. The cloth lies on the grass and can be walked over;
// only the bench, the pails, the roller, four tallies and one wand stand up,
// all of them west of the surveyed walking line or well short of it.
import {colors as C,sides,seat,lod,line,lathe,hoop,strip,bench,hamper} from './watermarks-kit.js';
const {sin,cos,PI,abs,ceil}=Math;
// Loom-state grey to finished white. The selvedge is the sailmakers' blue.
const stages=['#a48d6b','#c1aa84','#dbc8a1','#f3e5c6'].map(c=>['linen',c]);
const hem=['#8c7859','#a8936f','#c2b08b','#dccfae'].map(c=>['linen',c]);
const selvedge=C.blue,yarn=['rope','#c8a56d'],combed=['rope','#dcc592'],river=['basalt','#8d877b'];
export const W=.86,PITCH=1.52;
// centre line, foot, head, days in the sun. The last length is being taken up.
export const lengths=[[-3,-6.8,6.9,2],[-1,-7.2,6.4,5],[1,-6.6,7.1,9],[3,-7,.38,12]];
const HEADS=6.8,ROLL=1.12;

function sheet(k,row,[x0,y0,y1]){
 const fine=k.detail===2,mid=k.detail===1;
 const cols=fine?[-.43,-.386,-.342,-.17,0,.17,.342,.386,.43]:mid?[-.43,-.386,-.342,0,.342,.386,.43]:[-.43,.43];
 const n=ceil((y1-y0)/(fine?.24:mid?.76:2.3)),base=lod(k,.13,.07,.04),phase=row*2.17;
 const at=(c,j)=>{
  const y=y0+(y1-y0)*j/n,x=x0+c+.022*sin(.83*y+phase);
  const edge=(abs(c)/.43)**2,pin=sin(PI*(y-y0-.12)/PITCH)**2;
  const crease=.03+.02*sin(2.3*y+phase)+.012*sin(5.1*y+9*c+phase);
  const z=k.detail?base+(1-edge)*crease+edge*(.004+.05*pin):base;
  return [x,y,k.g(x,y)+z];
 };
 for(let j=0;j<n;j++)for(let i=1;i<cols.length;i++){
  const stripe=cols.length>2&&(i===2||i===cols.length-2);
  const m=stripe?selvedge:fine&&(j===0||j===n-1&&row<3)?hem[row]:stages[row];
  strip(k,at(cols[i-1],j),at(cols[i],j),at(cols[i],j+1),at(cols[i-1],j+1),m);
 }
}
// Short pegs lean away from the cloth. A doubled loop of new three-strand
// runs from each pair of eyelets; the first loop of a length is whipped red.
function pegs(k,row,[x0,y0,y1],bare=y1){
 if(!k.detail)return;
 const fine=k.detail===2;
 for(const s of sides)for(let j=0;y0+.12+j*PITCH<=HEADS+.2&&(row===3||y0+.12+j*PITCH<=y1);j++){
  const y=y0+.12+j*PITCH,x=x0+s*.575+.022*sin(.83*y+row*2.17),g=k.g(x,y),loose=y>bare+.2;
  k.rod([x-s*.012,y,g-.09],[x+s*.03,y,g+.132],.017,C.pine,fine?5:3,.013);
  if(!fine)continue;
  const neck=[x+s*.018,y,g+.088];
  if(loose){
   // The cloth is gone from this half. Its loops lie where they fell.
   line(k,[neck,[x-s*.06,y+.05,g+.022],[x-s*.15,y+.02,g+.018],[x-s*.11,y-.06,g+.02],neck],.0065,yarn,3);
   continue;
  }
  for(const t of sides)k.rod([x-s*.142,y+t*.05,g+lod(k,0,0,.05)],neck,.0065,j?yarn:combed,3);
  if(!j)k.rod([x-s*.02,y,g+.062],[x+s*.012,y,g+.08],.011,C.red,5);
 }
}
function stones(k,row,[x0,y0,y1]){
 if(!k.detail)return;
 const fine=k.detail===2;
 for(const s of sides)for(const [y,t] of [[y0+.2,0],[y1-.2,1]]){
  if(row===3&&t)continue;
  const x=x0+s*.3+.03*sin(row+t),r=.115+.03*sin(row*3+s+t*2);
  k.ellipsoid(x,y,k.g(x,y)+.078,r,r*.74,.05,(row+t+(s>0))%2?river:C.darkStone,fine?8:5,fine?4:2,row+s+t);
 }
}
// Days of sun are cut into a tally at the foot of each length. The twelfth
// notch of the finished one is red, like the last notch at the ropewalk.
function tally(k,row,[x0,y0,,days]){
 const x=x0-.68,y=y0-.2,a=seat(k,x,y,.18*sin(row*2.3));
 a.circle(0,0,.07);
 a.post(0,0,-.16,.74,.026,C.bark,lod(k,3,5,6),.02);
 a.box(0,-.03,.3,.13,.016,.3,C.ash);
 if(k.detail<2)return;
 for(let d=0;d<days;d++)a.box((d%2?.012:-.012),-.039,.565-.02*d-.012*((d/5)|0),.07,.004,.006,d===11?C.red:C.tar);
}
// The whitest length is half rolled. The cloth climbs onto the roll and
// two wedges keep it from running back down the slope.
function roll(k){
 const [x0,,y1]=lengths[3],g=k.g(x0,ROLL),z=g+.142,fine=k.detail===2;
 k.block(x0,ROLL-.04,1.26,.42);
 k.rod([x0-.6,ROLL,z],[x0+.6,ROLL,z],.034,C.pine,lod(k,4,7,10));
 k.rod([x0-.43,ROLL,z],[x0+.43,ROLL,z],.122,stages[3],lod(k,6,10,16));
 if(!k.detail)return;
 for(const s of sides){
  k.rod([x0+s*.342,ROLL,z],[x0+s*.386,ROLL,z],.1235,selvedge,fine?16:10);
  k.rod([x0+s*.6,ROLL,z],[x0+s*.66,ROLL,z],.047,C.ash,8,.03);
  k.beam([x0+s*.52,ROLL-.2,g+.01],[x0+s*.52,ROLL-.085,g+.085],.1,.05,C.old);
 }
 const n=fine?6:3,cols=fine?[-.43,-.386,-.342,0,.342,.386,.43]:[-.43,-.386,-.342,.342,.386,.43];
 const at=(c,j)=>{
  const t=j/n,y=y1+(ROLL-y1)*t,x=x0+c+.022*sin(.83*y+3*2.17);
  const low=k.g(x,y1)+lod(k,0,.07,.04)+.03*(1-(abs(c)/.43)**2);
  return [x,y,low+(z+.124-low)*t*t*(3-2*t)];
 };
 for(let j=0;j<n;j++)for(let i=1;i<cols.length;i++)
  strip(k,at(cols[i-1],j),at(cols[i],j),at(cols[i],j+1),at(cols[i-1],j+1),i===2||i===cols.length-2?selvedge:stages[3]);
}
// Lake water is carried over the ridge and thrown along the cloth.
function pail(k,x,y,full){
 const fine=k.detail===2,g=k.g(x,y),n=lod(k,6,9,14);
 k.circle(x,y,.2);
 if(!k.detail){k.post(x,y,g-.02,.34,.15,C.pine,6,.18);return}
 lathe(k,x,y,g-.02,[[0,0],[0,.148,C.tar],[.03,.15,C.pine],[.33,.178,C.pine],[.34,.182,C.ash],[.34,.164,C.ash],[full,.16,C.bark],[full,0,['water','#3d7972']]],n);
 for(const h of [.07,.25])k.post(x,y,g-.02+h,.024,.156+.094*h,C.barkCord,n);
 if(!fine)return;
 const bail=[];
 for(let i=0;i<=8;i++)bail.push([x+.17*cos(PI*i/8),y+.1*sin(PI*i/8)*.5,g+.3+.05*sin(PI*i/8)]);
 line(k,bail,.011,C.hemp,4);
 for(const s of sides)k.rod([x+s*.172,y,g+.24],[x+s*.172,y,g+.33],.014,C.ash,5);
}
function water(k){
 const a=seat(k,-4.55,-7.35,2.5),fine=k.detail===2;
 pail(a,-.5,0,.27);pail(a,.47,.1,.12);
 a.block(0,.05,.72,.2);
 if(!k.detail)return;
 // The yoke rests across both rims, its shoulder hollow turned up.
 const y=i=>.05+.05*i/6,p=[];
 for(let i=-6;i<=6;i++)p.push([i*.135,y(i),a.g(i<0?-.5:.47,0)+.36+.05*(1-cos(PI*i/6))*.5+(abs(i)<2?-.012:0)]);
 line(a,p,.033,C.ash,fine?6:4);
 if(!fine)return;
 for(const s of sides){
  const e=p[s<0?0:12];
  hoop(a,e[0]-s*.05,e[1],e[2],.041,.041,.009,C.brown,'x',8);
  line(a,[[e[0]-s*.05,e[1],e[2]-.04],[e[0]-s*.1,e[1]+.12,e[2]-.2],[e[0]-s*.06,e[1]+.2,a.g(e[0],e[1]+.2)+.02],[e[0]+s*.03,e[1]+.27,a.g(e[0],e[1]+.27)+.02]],.011,C.hemp,4);
 }
 // Long scoop on the grass, bowl towards the nearest length.
 const u=-1.25,v=.5,gz=a.g(u,v);
 a.rod([u,v,gz+.05],[u+1.36,v-.38,a.g(u+1.36,v-.38)+.06],.02,C.ash,6,.016);
 lathe(a,u-.11,v+.03,gz+.012,[[0,0],[0,.06,C.pine],[.07,.115,C.pine],[.09,.118,C.ash],[.09,.1,C.bark],[.03,.05,C.bark],[.03,0,C.bark]],10);
}
// Finished bolts, a beetle for the pegs, and a coil from the lake road
// bound with the same offcut the ropemakers use.
function table(k){
 const HX=-4.35,HY=-5.7;
 const b=seat(k,-5.5,-4.35,.32),a=bench(b,1.9,.62,.64,C.ash),fine=k.detail===2;
 const ground=k.g(HX,HY);
 k.circle(HX,HY,.33);
 hamper(k,HX,HY,ground-.03,.29,.34,true);
 if(!k.detail)return;
 for(let j=0;j<3;j++){
  const x=-.47+.012*sin(j*4),y=.01*cos(j*3),z=j*.078,m=j===2?stages[3]:j?['linen','#eadbb8']:stages[3];
  a.box(x,y,z,.58,.38,.076,m,.03*sin(j*5));
  if(!fine)continue;
  for(const s of sides)a.box(x,y+s*.191,z+.006,.582,.005,.064,j%2?stages[2]:selvedge,.03*sin(j*5));
  for(let f=0;f<4;f++)a.box(x+.292,y,z+.008+f*.017,.004,.36,.004,hem[3],.03*sin(j*5));
 }
 a.box(-.47,0,.234,.03,.4,.006,C.hemp);
 a.box(-.47,0,.234,.6,.03,.006,C.hemp);
 if(fine)a.ellipsoid(-.47,0,.242,.03,.03,.014,C.red,6,3);
 // Beetle
 a.rod([.1,-.14,.062],[.3,-.1,.062],.062,C.bark,fine?10:6);
 a.rod([.2,-.12,.062],[.26,.2,.03],.019,C.ash,6);
 // New rope, three coils flat, the offcut tied round them.
 for(let j=0;j<(fine?4:2);j++)hoop(a,.66,.02,.02+j*(fine?.034:.068),.17-.006*(j%2),.15,fine?.0175:.034,j===2?combed:yarn,'z',fine?16:8);
 a.box(.66,.165,0,.07,.045,.15,stages[3]);
 if(!fine)return;
 a.box(.66,.167,.05,.074,.049,.014,selvedge);
 for(let j=0;j<7;j++){
  const t=j*.9;
  a.rod([.02+.012*cos(t),.16+.012*sin(t),.014+.011*(j%3)],[.36+.015*cos(t),.22+.013*sin(t),.014+.011*(j%3)],.012,C.pine,4,.008);
 }
 hoop(a,.18,.19,.026,.03,.03,.006,C.red,'x',8);
 for(let j=0;j<9;j++)k.rod([HX+.1*cos(j*.7),HY+.1*sin(j*.7),ground+.16],[HX+.19*cos(j*.7+.4),HY+.19*sin(j*.7+.4),ground+.4+.02*(j%3)],.012,C.pine,4,.008);
}
// A peeled birch wand with a strip of selvedge tells which way the wind
// would lift the cloth. From the south it shows above the rise first.
function wand(k){
 const a=seat(k,4.9,7.1),fine=k.detail===2,h=3.36;
 a.circle(0,0,.09);
 a.post(0,0,-.2,h+.2,.03,C.salt,lod(k,3,5,7),.014);
 if(!k.detail){a.face([[0,0,h-.04],[.8,-.36,h-.3],[0,0,h-.3]],stages[3]);return}
 for(const [x,y,r] of [[.1,.05,.1],[-.08,.07,.085],[.0,-.11,.09]])a.ellipsoid(x,y,a.g(x,y)+.04,r,r*.8,.06,x>0?river:C.darkStone,6,3,x*9);
 if(fine)for(const z of [.5,1.31,2.2])a.post(0,0,z,.03,.031-.005*z/3,C.tar,7);
 const n=fine?10:4,p=(i,t)=>{
  const f=i/n,d=.95*f;
  return [d*.91+.03*sin(f*7),-d*.41+.05*sin(f*9+1),h-.05-.26*t*(1-.55*f)-.3*f*f+.035*sin(f*8)*f];
 };
 for(let i=0;i<n;i++){
  strip(a,p(i,0),p(i+1,0),p(i+1,.22),p(i,.22),selvedge);
  strip(a,p(i,.22),p(i+1,.22),p(i+1,1),p(i,1),stages[3]);
 }
 if(fine)for(const t of [.1,.9])hoop(a,0,0,h-.05-.26*t,.022,.022,.006,C.hemp,'z',7);
}
// Someone has gone barefoot between the lengths.
function clogs(k){
 if(k.detail<2)return;
 for(const [x,y,turn] of [[-1.82,-7.72,.2],[-1.62,-7.8,-.12]]){
  const a=seat(k,x,y,turn);
  a.ellipsoid(0,0,.045,.052,.13,.045,C.ash,8,4);
  a.ellipsoid(0,.03,.07,.036,.07,.03,C.tar,7,3);
  a.box(0,-.085,.0,.07,.06,.03,C.bark);
 }
}
export function bleachGreen(k){
 lengths.forEach((row,i)=>{sheet(k,i,row);pegs(k,i,row,row[2]);stones(k,i,row);tally(k,i,row)});
 roll(k);water(k);table(k);wand(k);clogs(k);
}
