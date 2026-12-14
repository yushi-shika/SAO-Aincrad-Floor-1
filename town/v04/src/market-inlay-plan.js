// Inlays in the paving of two market towns. East, north and height in
// metres, in the world frame of the walk. Pure numbers: the mesh, the
// offline checks and any later walk test read the same plan. Every figure
// was taken from worldgen/market-inlay against the packed towns.
//
// Tolbana: the itinerary rule. The roads that leave the town are laid in
// bronze down its main street at 1:160, from the clock that times each
// departure. A cross bar every 1.25 m is 200 m of road; every second bar
// is one fare stage, and the studs round a station are its fare in coin.
// Medai: the bearing stones. Six stones about the lake seal point along
// the true bearing of each place a boat or a cart leaves for.
import {centres} from './district-centres.js';
const {PI,sin,cos,hypot,atan2,abs,min,max,ceil,floor,round}=Math;

// Each town's paving is drawn in a frame turned to its street (civic-stones.js).
// u runs across the street, v along it; the painted joints follow both.
function frame(key,ax,ay,font,bend){
 const [hx,hy]=centres[key];
 // The painted roundel is set out on the straight axes.
 const plain=(u,v)=>[hx+ax*u+ay*v,hy-ay*u+ax*v];
 return {
  key,font,here:[hx,hy],plain,
  // The painted carriageway bows a little north of the square.
  world:(u,v)=>plain(u+bend(v),v),
  local:(x,y)=>{const cx=x-hx,cy=y-hy,v=ay*cx+ax*cy;return [ax*cx-ay*cy-bend(v),v]},
  // A point of the plan: east and north of the centre of the roundel.
  plan:(x,y)=>plain(x+bend(font+y),font+y)
 };
}
export const town=frame('town',.98753,-.157421,1.21,v=>-.000557*max(v,0)**2);
export const medai=frame('medai',.97059,.240717,8.956,()=>0);

// Terrain under both squares, flat to the last bit of the survey, and the
// radius of each painted roundel.
export const ground={town:15,medai:8.80078125};
export const rose={town:4.477,medai:3.895};

// ---- Tolbana ----
// Road metres from the clock rose (worldgen/market-inlay/roads.mjs).
// line: -1 the west road, 0 the plain road, 1 the east road.
export const scale=160,rim=5,pitch=1.25,stage=400,gauge=1.55;
// A station on the plan: east and north of the centre of the rose.
export const spot=s=>s.id==='tower'?[0,s.s]:[s.line*gauge,-s.s];
export const stations=[
 {id:'join',road:376,line:0,sign:'fork',r:.3},
 {id:'hostel',road:735,line:0,sign:'wheel',r:.4},
 {id:'pass',road:1493,line:-1,sign:'peaks',r:.4},
 {id:'ruin',road:1772,line:1,sign:'ruin',r:.4},
 {id:'market',road:2258,line:0,sign:'star',r:.42},
 {id:'horunka',road:2556,line:-1,sign:'dividers',r:.42},
 {id:'city',road:2723,line:0,sign:'gate',r:.42},
 {id:'medai',road:3108,line:1,sign:'lake',r:.42}
].map(s=>({...s,s:rim+s.road/scale,fare:ceil(s.road/stage)}));
// North of the rose a single stage reaches the door of the labyrinth.
export const tower={id:'tower',road:307,sign:'tower',r:.4,s:rim+307/scale,fare:1};
const at=id=>stations.find(s=>s.id===id);
// The three lines in plan coordinates: east and north of the centre of the
// rose, so the rule runs towards negative y. The side roads leave at the
// junction and run a cart's width from the plain road.
const fork=at('join').s;
export const lines=[
 {line:0,path:[[0,-rose.town-.16],[0,-at('city').s]]},
 {line:-1,path:[[0,-fork],[-gauge,-fork-gauge],[-gauge,-at('horunka').s]]},
 {line:1,path:[[0,-fork],[gauge,-fork-gauge],[gauge,-at('medai').s]]}
];
export const northLine={line:2,path:[[0,rose.town+.16],[0,tower.s]]};
// Across the rule: a bronze strip between two pale margins, metres.
export const rail={strip:.03,margin:.155,bar:.016,joint:.004};
// The twelve bolts and the boss already painted at the heart of the rose.
export const datum={boss:.14,bolt:.047,ring:.305};

// ---- Medai ----
// True bearing from north (degrees, clockwise) and road metres from the
// lake seal. lift: the packed street sheet under that stone, above the
// terrain (worldgen/market-inlay/check.mjs holds each one to the pack).
export const bearings=[
 {id:'pier',bearing:40.8,road:373,sign:'boat',lift:0},
 {id:'ruin',bearing:15.2,road:1335,sign:'ruin',lift:0},
 {id:'town',bearing:-23.6,road:3108,sign:'clock',lift:.02734375},
 {id:'horunka',bearing:-86.7,road:2206,sign:'dividers',lift:0},
 {id:'market',bearing:-109.5,road:1003,sign:'star',lift:0},
 {id:'city',bearing:-132.5,road:1468,sign:'gate',lift:0}
].map(b=>({...b,fare:ceil(b.road/stage)}));
export const stone={inner:4.4,outer:5.72,half:.3,flare:.045};
// Four small darts just outside the painted rim mark the cardinal points.
export const cardinals=[
 {id:'north',bearing:0,long:.62,lift:0},
 {id:'east',bearing:90,long:.3,lift:.04296875},
 {id:'south',bearing:180,long:.3,lift:0},
 {id:'west',bearing:270,long:.3,lift:0}
];
export const dart={inner:rose.medai+.13,half:.075};
// Between them the card is graduated every 10 degrees, longer at every 30.
// lifts: the street sheet under each tick from north round by east
// (worldgen/market-inlay/ticks.mjs). The tick at 60 degrees would straddle
// the edge of a sheet and is left out.
export const card={inner:rose.medai+.135,short:.1,long:.17,half:.013,
 lifts:[0,0,0,0,0,0,null,.04296875,.04296875,.04296875,.04296875,.04296875,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,.02734375,0]};
// A point about the lake seal: r metres out along a true bearing, t metres
// to the right of that ray.
export function about(bearing,r,t=0){
 const a=bearing*PI/180,[cx,cy]=medai.world(0,medai.font);
 return [cx+r*sin(a)+t*cos(a),cy+r*cos(a)-t*sin(a)];
}

// Heights above the ground the piece lies on, metres. A roundel let into
// a bearing stone starts from the top of that stone, so it rises less.
// Nothing stands more than 6 mm proud: a quarter of the 25 mm the walk
// already allows between a sole and the paving it is drawn on.
export const relief={slab:.003,bronze:.0055,field:.003,ring:.005,sign:.0058,stud:.0045,boss:.006,sunk:.002,
 onStone:{field:.0015,ring:.0028,sign:.003,stud:.003}};
export const proud=.006;
// What is drawn follows the size a piece has on the screen, not its range
// alone. From eye height a stone d metres off is squeezed to 1.62/d of its
// depth, and a bright sliver thinner than half a pixel crawls as the eye
// moves. widths: the narrow dimension of what each pass of a mesh adds,
// metres. A pass is whole from `whole` pixels and gone below `gone`; each
// width is under gone/whole of the one before, so a leaving pass has gone
// before the next begins to thin. pixels: per radian on a 720-line screen
// with the walk's 53.8 degree lens (lite: the small-screen quality).
export const view={pixels:710,lite:430,whole:1,gone:.45,far:170,eye:1.2};
// The rule is 32 m long and the stones ring a 10 m circle, so each is cut
// into groups no longer than 8 m: the far end of a group never shows
// detail the near end has only just earned.
export const group={
 // A station, bar or stud of the rule by its plan y (north of the rose's centre).
 town:y=>y>-4?0:y>-11.9?1:y>-17.6?2:3,
 medai:{pier:'north',ruin:'north',town:'north',north:'north',east:'north',horunka:'west',market:'west',city:'west',south:'west',west:'west'},
 // A tick of the card by its bearing in degrees.
 tick:b=>b<=120||b>=300?'north':'west'
};
const stationPasses=[.76,.08,.035,.012];
export const meshes={
 // Pale margins, then the bronze between them, then every arris. All run
 // with the street, so they hold far longer seen along it than across.
 'town lines':{place:'town',widths:[.31,.06,.02],along:true},
 // Roundel fields, then rings, signs and bosses, then arrises, bars and
 // studs, last the arrises of the signs.
 'town stations 0':{place:'town',widths:stationPasses},
 'town stations 1':{place:'town',widths:stationPasses},
 'town stations 2':{place:'town',widths:stationPasses},
 'town stations 3':{place:'town',widths:stationPasses},
 // Bearing stones, then fields, rings, signs and darts, then arrises,
 // studs and the ticks of the card, last the arrises of the signs.
 'medai north':{place:'medai',widths:[.6,.08,.035,.012]},
 'medai west':{place:'medai',widths:[.6,.08,.035,.012]}
};
