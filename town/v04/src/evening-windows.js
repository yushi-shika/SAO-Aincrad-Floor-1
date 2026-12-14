// Who is behind each window after dark. A pane keeps its surveyed seed,
// curtains and glazing; this only decides which household it belongs to and
// what kind of evening that household has. Every answer is a function of
// the pane itself, so the two detailed village stages, a worker upload and
// a second upload all agree, and no pane changes when a neighbour is culled.
import {centres} from './district-centres.js';
import {squares} from './resident-hours-table.js';
const {abs,floor,hypot,imul,min,max,round}=Math;

// Evening of a 0..1 domestic window: three ways of life by sixteen
// households. The household number is its lateness, earliest first.
export const HOME=0,OUT=1,TRADE=2;
// Evening of plain glazing in the metric kit.
export const YARD=0,DWELLING=1,INN=2,WATCH=3,SHOP=4,DARK=5;
// A lit window occupies one 128-unit slot of the face chart (see
// building-surface.js). Its own ordinate needs very little of that, so the
// evening rides above it: two units a step under a 0..1 window, sixteen
// under plain glazing whose ordinate is a height in metres.
export const unitStep=2,plainStep=16,plainLow=.25,plainHigh=15.75;

// Halls, chapels and the clock keep their lamps through the night. Metres
// from the district centre, taken from the non-domestic glazing of each
// building (worldgen/evening-windows/civic.mjs). The ordinary windows of
// the same building stay with it.
export const civic=[
 ['horunka',-26.0,-21.4,9.0,13.5],
 ['medai',-28.8,-18.8,-1.0,8.9],
 ['town',-79.5,-69.5,24.0,34.0],
 ['town',60.0,70.0,-58.2,-48.2],
 ['town',-35.9,-27.5,-6.2,5.7],
 ['join',-65.1,-23.7,6.3,33.7],
 ['join',36.0,60.0,11.9,38.1]
];
const civicMargin=2;
// Yards whose glazing does not keep a workshop's hours. The shader finds
// them by place (worldgen/evening-windows/yards.mjs checks the positions
// against quarters.js), so nothing has to be passed through the kit.
export const eveningSites=[
 {id:'hostel',x:76,y:2168,reach:27,trade:INN},
 {id:'watch',x:91,y:1866,reach:26,trade:WATCH},
 {id:'market',x:21.577,y:799.11,reach:31,trade:SHOP}
];
// How much later than a farming lane each place keeps its lamps, as a
// share of the whole range, and how far the trading square reaches.
const temper={horunka:-.13,medai:-.05,town:.1,join:.02};

function share(a,b,c,salt){
 let h=imul(a^salt,0x9e3779b1)^imul(b+0x7f4a7c15,0x85ebca6b)^imul(c+0x165667b1,0xc2b2ae35);
 h=imul(h^h>>>15,0x2c1b3c6d);h=imul(h^h>>>12,0x297a2d39);
 return ((h^h>>>15)>>>0)/4294967296;
}
const smooth=v=>{const a=max(0,min(1,v));return a*a*(3-2*a)};
export function protectedPane(x,y){
 for(const [key,x0,x1,y0,y1] of civic){
  const u=x-centres[key][0],v=y-centres[key][1];
  if(u>x0-civicMargin&&u<x1+civicMargin&&v>y0-civicMargin&&v<y1+civicMargin)return true;
 }
 return false;
}
function place(x,y){
 let key=null,best=Infinity;
 for(const k in temper){
  const d=hypot(x-centres[k][0],y-centres[k][1]);
  if(d<best){best=d;key=k}
 }
 if(best>620)return {key:null,bustle:0,late:0};
 const q=squares[key];
 return {key,bustle:q?smooth((q[3]-hypot(x-q[0],y-q[1]))/(q[3]-q[2])):0,late:temper[key]};
}
// A family has two or three rooms side by side on one floor of one wall.
// A block of houses shares a little of its character: some corners of a
// village are out late, others are asleep by nine.
const roomRun=5.2,storey=3.4,block=17;
export function household(x,y,z,nx,ny,world=true){
 if(world&&protectedPane(x,y))return -1;
 const wall=abs(nx)>abs(ny)?1:0;
 const i=floor(x/roomRun),j=floor(y/roomRun),f=floor(z/storey)*2+wall;
 const here=world?place(x,y):{bustle:0,late:0};
 const corner=share(floor(x/block),floor(y/block),7,0x51ed)-.5;
 const life=share(i,j,f,0x1b87)+.22*corner;
 const out=.13+.15*here.bustle,trade=.07+.2*here.bustle;
 const style=life<out?OUT:life<out+trade?TRADE:HOME;
 const late=share(i,j,f,0x6a09)+here.late+.1*here.bustle-.16*corner;
 return 16*style+max(0,min(15,floor(16*late)));
}

// Signed chart ordinate of one vertex. `v` is the vertex's own ordinate
// and `slot` the surveyed slot base (2048+128*seed+32). A negative result
// marks a window that keeps hours; a hall's window stays positive.
export function eveningOrdinate(slot,v,code,unit){
 return code<0?slot+v:-(slot+v+code*(unit?unitStep:plainStep));
}
// For a part that writes its own 0..1 windows after alignJoinery. Give the
// world position of the window's centre and the horizontal wall normal.
export function eveningWindow(slot,x,y,z,nx,ny){
 const code=household(x,y,z,nx,ny);
 return v=>eveningOrdinate(slot,v,code,true);
}
// Evening of one rectangle while the face charts are fitted. `k` is the
// paint kind, `u` and `v` the corner ordinates before the slot is added.
export function eveningCode(k,unit,v0,v1,x,y,z,nx,ny,night){
 if(unit)return k===4?household(x+(night.x||0),y+(night.y||0),z,nx,ny,night.world):-1;
 // Plain glazing in the surveyed stream is the hall, the chapel and the
 // clock. Only the metric kit's own panes keep a trade's hours.
 if(k!==16||!night.kit||v0<plainLow||v1>plainHigh)return -1;
 return round(max(0,min(5,night.trade??YARD)));
}
