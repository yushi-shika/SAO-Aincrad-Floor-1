// The stack of sawn deals on Horunka's square, laid in stick to season:
// five cross bearers on flags, fifteen courses of two-inch boards, and a
// sticker over every bearer between each course and the next.
// Frame: X along the boards, Y across them, Z up from the paving.
import {jitter,sides,baulk,lit,clamp} from './market-sawmill-kit.js';
const {min,max,abs,PI}=Math;

export const pile={
 half:[2.8498,1.3145],                 // the old solid, never exceeded
 bearers:[-2.36,-1.18,0,1.18,2.36],    // stations along the boards
 pad:.07,seat:.27,                      // top of the flags and of the bearers
 board:.05,sticker:.025,courses:15
};
pile.pitch=pile.board+pile.sticker;
pile.top=pile.seat+(pile.courses-1)*pile.pitch+pile.board;
const deal=[['wood','#dbb47e'],['wood','#cfa26c'],['wood','#e3c08e'],['wood','#c69a66'],['wood','#d6aa72']];
const grey=[['wood','#b39a7c'],['wood','#a48c70']];
const cutEnd=['wood','#c59762'],heart=['wood','#b98654'],oak=['wood','#73502f'],oakCut=['wood','#b98a58'],bark=['wood','#64412c'];
const flag=['limestone','#9c9384'],flagDark=['limestone','#857c6f'];
const widths=[.262,.218,.304,.24,.282,.2,.318,.252,.226];
// Every board of every course: centre across, width, the two ends.
// The west ends are sawn to a line. The east ends are as the log gave them.
let table;
export function courses(){
 if(table)return table;
 table=[];
 for(let j=0;j<pile.courses;j++){
  const row=[];
  let y=-pile.half[1]+.006+.01*(jitter(j*7)+.5),n=0;
  while(y<pile.half[1]-.15){
   let w=widths[(n+j*4)%9];
   const left=pile.half[1]-.004-y;
   if(left-w<.17)w=left;               // the last board takes what is left
   const id=j*16+n,x0=-pile.half[0]+.012+.018*(jitter(id)+.5);
   const x1=pile.half[0]-.02-.42*clamp(jitter(id+50)+.5)**2.2;
   row.push({id,y:y+w/2,w:w-.011,x:[x0,x1],tone:j===pile.courses-1||n===0&&j%3===0?grey[id%2]:deal[(id*7+j)%5],turn:.0016*jitter(id+9)});
   y+=w;n++;
  }
  table.push(row);
 }
 return table;
}
const level=j=>pile.seat+j*pile.pitch;

function far(part){
 const {k,b}=part,[hx,hy]=pile.half,mid=deal[1];
 if(b===-4){
  // What the old prop kept to the horizon: its top, and a cross for the sides.
  k.face([[-hx+.2,-hy+.2,pile.top-.06],[hx-.5,-hy+.2,pile.top-.06],[hx-.5,hy-.2,pile.top-.06],[-hx+.2,hy-.2,pile.top-.06]],mid);
  k.face([[-hx+.2,0,.33],[hx-.5,0,.33],[hx-.5,0,pile.top-.07],[-hx+.2,0,pile.top-.07]],deal[3]);
  k.face([[0,-hy+.2,.33],[0,hy-.2,.33],[0,hy-.2,pile.top-.07],[0,-hy+.2,pile.top-.07]],deal[3]);
 }else if(b===-3){
  k.box(-.16,0,pile.seat+.04,2*hx-.62,2*hy-.12,pile.top-pile.seat-.08,deal[3]);
 }else if(b===-2){
  // Five lifts of three courses, as the eye separates them.
  for(let n=0;n<5;n++)k.box(-.19,0,level(n*3)+.012,2*hx-.62,2*hy-.07,3*pile.pitch-pile.sticker-.024,deal[n%2?1:3]);
  for(const x of pile.bearers)k.box(x,0,pile.pad+.02,.13,2*hy-.1,pile.seat-pile.pad-.04,oak);
 }else{
  const rows=courses();
  for(const [j,row] of rows.entries()){
   const x1=min(...row.map(r=>r.x[1]))-.01,x0=-hx+.04;
   k.box((x0+x1)/2,0,level(j)+.005,x1-x0,2*hy-.03,pile.board-.01,j===pile.courses-1?grey[0]:deal[(j*3)%5]);
  }
  for(const x of pile.bearers)k.box(x,0,pile.pad+.008,.15,2*hy-.03,pile.seat-pile.pad-.016,oak);
 }
}

export function boards(part){
 const {k,b}=part,[hx,hy]=pile.half,rows=courses();
 if(b<0)return far(part);
 if(b===0){
  for(const [n,x] of pile.bearers.entries()){
   baulk(k,x,0,pile.pad,.17,2*hy-.012,pile.seat-pile.pad,oak,0,oakCut);
   // Two flags under each bearer, bedded in the paving.
   for(const s of sides)k.box(x+.02*jitter(n*3+s),s*(.97+.04*jitter(n+s*7)),-.06,.4+.08*jitter(n*5+s),.46+.06*jitter(n+s),.06+pile.pad,(n+(s>0))%2?flag:flagDark,.16*jitter(n*9+s));
  }
  for(const [j,row] of rows.entries()){
   const z=level(j);
   for(const r of row)baulk(k,(r.x[0]+r.x[1])/2,r.y,z,r.w,r.x[1]-r.x[0],pile.board,r.tone,PI/2+r.turn,cutEnd);
   // Stickers stand one over another, straight above the bearers.
   if(j<pile.courses-1)for(const [n,x] of pile.bearers.entries()){
    const l=2*hy-.03-.05*(jitter(j*5+n)+.5);
    baulk(k,x+.006*jitter(j*3+n),.012*jitter(j+n*11),z+pile.board,.042,l,pile.sticker,heart,.003*jitter(j*13+n),cutEnd);
   }
  }
 }else if(b===1){
  // The course being laid: four boards on their stickers, and the next
  // stickers set out ready on top of them.
  const z=pile.top;
  for(const [n,x] of pile.bearers.entries())baulk(k,x+.008*jitter(n+31),-.02+.02*jitter(n+3),z,.042,2*hy-.06,pile.sticker,heart,.004*jitter(n+40),cutEnd);
  let y=-hy+.012;
  for(let n=0;n<4;n++){
   const w=widths[(n+5)%9],l=2*hx-.08-.3*clamp(jitter(n+70)+.5);
   baulk(k,-hx+.02+l/2+.01*jitter(n),y+w/2,z+pile.sticker,w-.011,l,pile.board,deal[(n*3+1)%5],PI/2+.002*jitter(n+77),cutEnd);
   y+=w;
  }
  // Spare stickers bundled with twine, and two boards the buyer turned.
  for(let n=0;n<7;n++)baulk(k,1.75+.03*jitter(n+12),.55+(n%4)*.046+(n>3?.023:0),z+pile.sticker+(n>3?.026:0),.042,1.5+.06*jitter(n),.025,heart,PI/2+.004*jitter(n+5),cutEnd);
  for(const x of [1.3,2.2])k.box(x,.64,z+pile.sticker-.002,.014,.2,.058,['linen','#cdae79']);
  baulk(k,-1.2,.74,z+pile.sticker,.262,2.9,pile.board,deal[2],PI/2-.07,cutEnd);
  baulk(k,-1.05,.3,z+pile.sticker,.22,3.3,pile.board,deal[0],PI/2+.035,cutEnd);
  // Waney edges left on the outside boards of some courses.
  for(let j=1;j<pile.courses;j+=3)for(const s of sides){
   const r=s<0?rows[j][0]:rows[j].at(-1),edge=r.y+s*(r.w/2+.002);
   for(let n=0;n<3;n++){
    const x=-1.9+n*1.75+.4*jitter(j*3+n+(s>0?7:0));
    k.box(x,edge,level(j)+.005,.8+.5*jitter(j+n*5),.01,pile.board-.01,bark);
   }
  }
  // Oak wedges trueing the outer bearers on their flags.
  for(const x of [pile.bearers[0],pile.bearers[4]])for(const s of sides)k.box(x+.1,s*.97,pile.pad-.001,.09,.2,.022,cutEnd,.3*s);
 }else if(b===2){
  // The yard's tally in chalk on the sawn ends, and a red seal on the
  // boards already sold.
  for(const [j,row] of rows.entries()){
   const z=level(j);
   for(const [n,r] of row.entries()){
    const x=r.x[0]-.003,y0=r.y-r.w/2;
    const mark=jitter(r.id*3+1)+.5;
    if(mark<.3){
     const m=2+(r.id%3),o=y0+.03+(r.w-.14)*(jitter(r.id+21)+.5);
     lit(k,.9,()=>{for(let q=0;q<m;q++)k.face([[x,o+q*.022,z+.008],[x,o+.007+q*.022,z+.008],[x,o+.013+q*.022,z+.04],[x,o+.006+q*.022,z+.04]],['linen','#f0e6cf'])});
    }else if(mark>.91){
     const o=r.y+(r.w/2-.05)*2*jitter(r.id+33);
     lit(k,.9,()=>k.face([[x,o-.018,z+.007],[x,o+.018,z+.007],[x,o+.018,z+.043],[x,o-.018,z+.043]],['linen','#9c3b29']));
    }
   }
  }
  // Pegs hold the lowest stickers from walking off the bearers.
  for(const x of pile.bearers)for(const s of sides)k.rod([x,s*(hy-.09),pile.seat-.01],[x,s*(hy-.09),pile.seat+.012],.011,oak,6);
 }else if(b===3){
  // Iron S-cleats driven into the sawn ends of the widest boards, against
  // the checks that open as they dry. The twine's reef knot on the bundle.
  const iron=['iron','#3b3531'];
  for(const [j,row] of rows.entries())for(const r of row){
   const mark=jitter(r.id*3+1)+.5;
   if(r.w<.25||mark<.3||mark>.91||jitter(r.id*5+2)<.12)continue;
   const x=r.x[0]-.002,z=level(j)+pile.board/2,y=r.y+.04*jitter(r.id+3),t=.0035;
   const bar=(a,b)=>k.face([[x,y+a[0]-t,z+a[1]],[x,y+a[0]+t,z+a[1]],[x,y+b[0]+t,z+b[1]],[x,y+b[0]-t,z+b[1]]],iron);
   lit(k,.88,()=>{
    bar([-.016,.017],[-.016,.006]);bar([.016,-.006],[.016,-.017]);
    k.face([[x,y-.019,z+.0135],[x,y-.019,z+.0205],[x,y+.004,z+.0205],[x,y+.004,z+.0135]],iron);
    k.face([[x,y-.004,z-.0205],[x,y-.004,z-.0135],[x,y+.019,z-.0135],[x,y+.019,z-.0205]],iron);
    k.face([[x,y+.004,z+.0205],[x,y+.011,z+.0205],[x,y-.004,z-.0205],[x,y-.011,z-.0205]],iron);
   });
  }
  const z=pile.top+pile.sticker+.056;
  for(const x of [1.3,2.2]){
   k.rod([x,.6,z],[x+.004,.66,z+.006],.006,['linen','#cdae79'],5);
   k.rod([x-.02,.63,z+.004],[x+.025,.635,z-.002],.005,['linen','#b9975f'],5,.003);
  }
 }
}
// Sky access inside the stack: open on the faces, dark between courses.
export function stackShelter(x,y,z){
 if(z>=pile.top-.0005)return .93;
 const side=clamp((pile.half[1]-abs(y)-.004)/.07),end=clamp((pile.half[0]-abs(x)-.03)/.45);
 let ao=z>pile.seat?.9-.56*min(side,end):.8-.4*clamp(min(pile.half[1]-abs(y),pile.half[0]-abs(x))/.3);
 if(z<pile.seat)ao=min(ao,.46+1.5*max(0,z));
 return ao;
}
