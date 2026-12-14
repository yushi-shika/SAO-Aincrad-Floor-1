// Medai: a harbour of limewashed walls and blue-green paint. One window in
// three had shutters. Where the quoins leave room the rest now get
// louvred leaves in the household's own paint, and the tighter walls a
// half-drawn canvas blind. Sills carry pots, and a wall here and there has
// the day's work on it: net floats, split fish on a pole, a pair of oars.
import {WOOD,POST,BOARDS,CLOTH,UMBRA,tint,mix,lin,dark,cream,hash,dice,
 tall,leafHeight,slab,plate,figure,straps} from './house-trim-kit.js';
import {oarsRack,dryingFishRack,netFloatLine,seatedSillPots} from './house-trim-hooks.js';

const blooms=[lin(.814,.674,.639),lin(.563,.364,.663),lin(.646,.121,.22)];
const fir=lin(.2,.12,.06);

// Joinery on a leaf whose lane face is at `face`, existing or new.
function leafWork(L,w,s,face,ledge,hs,tier){
 const style=hs.seed%3,h=leafHeight,pale=[WOOD,tint(hs.paint,1.17)];
 if(tier===1){
  if(style<2){
   const low=style?h*.52:.225,n=style?4:7,pitch=(h-.3-low)/n,w0=w-.11;
   for(const u of [-1,1])plate(L,u*(w*.5-.03),.205,.056,h-.39,face-.028,[POST,tint(hs.paint,1.1)]);
   for(let i=0;i<n;i++){
    const v=low+i*pitch;
    L.face([[-w0*.5,face-.052,v],[w0*.5,face-.052,v],[w0*.5,face-.008,v+pitch*.78],[-w0*.5,face-.008,v+pitch*.78]],pale);
   }
   if(style){
    plate(L,0,h*.47,w-.11,.05,face-.028,[POST,tint(hs.paint,1.1)]);
    plate(L,0,.25,w-.2,h*.47-.3,face-.012,[POST,tint(hs.paint,.86)]);
   }
  }else L.beam([s*w*.34,face-.02,.214],[-s*w*.34,face-.02,h-.19],.036,.07,pale);
 }else if(tier===2){
  if(style===2){
   const z=h*.7,ring=[0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*Math.PI/4+.39),Math.sin(i*Math.PI/4+.39)]);
   figure(L,0,face-.004,z,ring.map(([a,b])=>[a*.078,b*.078]),pale);
   figure(L,0,face-.008,z,ring.map(([a,b])=>[a*.054,b*.054]),[UMBRA,dark]);
  }
  straps(L,w,s,ledge-.0035);
 }
}
function newLeaf(K,x,z,w,s,angle,hs,tier){
 const H=K.frame(x,-.098,z+.04,s*angle),L=H.frame(s*w*.5,0,0,0),h=leafHeight;
 if(tier===0){
  slab(L,0,0,w,h,-.035,.035,[BOARDS,hs.paint]);
  if(angle>.2)plate(L,0,0,w,h,.035,[BOARDS,tint(hs.paint,.8)]);
 }else if(tier===1)for(const v of [.12,h-.18])plate(L,0,v,w,.082,-.062,[WOOD,tint(hs.paint,.73)]);
 leafWork(L,w,s,-.035,-.062,hs,tier);
}
// Striped canvas pelmet under the stone cap.
function pelmet(K,x,z,w,hs,tier){
 const n=6,top=z+tall-.018,low=top-.135;
 for(let i=0;i<n;i++){
  const a=x+w*(i/n-.5),b=a+w/n,m=[CLOTH,i%2?mix(cream,hs.dye,.12):hs.dye];
  if(tier===0)K.face([[a,-.196,low],[b,-.196,low],[b,-.19,top],[a,-.19,top]],m);
  else if(tier===1)K.face([[a+.022,-.199,low-.05],[b-.022,-.199,low-.05],[b,-.196,low],[a,-.196,low]],m);
 }
}
// Canvas blind rolled under the cap, let down as far as the room wants.
function blind(K,x,z,w,hs,seed,tier){
 const g=dice(seed),top=z+tall-.075,drop=.2+.34*g(),n=6,low=top-drop;
 for(let i=0;i<n;i++){
  const a=x+w*(i/n-.5),b=a+w/n,m=[CLOTH,i%2?hs.dye:mix(cream,hs.dye,.1)];
  if(tier===0)K.face([[a,-.078,low],[b,-.078,low],[b,-.07,top],[a,-.07,top]],m);
  else if(tier===1)K.face([[a+.02,-.08,low-.045],[b-.02,-.08,low-.045],[b,-.078,low],[a,-.078,low]],m);
 }
 if(tier===1)K.rod([x-w*.5-.02,-.07,top+.012],[x+w*.5+.02,-.07,top+.012],.042,[CLOTH,mix(cream,hs.dye,.3)],6);
 else if(tier===2){
  plate(K,x+w*.5-.07,low-.2,.012,drop+.2,-.084,[CLOTH,cream]);
  figure(K,x+w*.5-.07,-.086,low-.22,[[0,-.03],[.018,0],[0,.03],[-.018,0]],[WOOD,fir]);
 }
}
export function east(K,hs,wl,tier){
 const hung=wl.room>=.3,wallSeed=hash(hs.seed,wl.side),accent=wallSeed%4,valance=hs.variant%2===0;
 for(let row=1;row<hs.levels;row++){
  const z=wl.sill(row),loose=hash(wallSeed,row),work=(wallSeed>>>5)%wl.count;
  for(let j=0;j<wl.count;j++){
   const x=wl.bay(j),seed=hash(hs.seed,wl.side,row,j),had=wl.shuttered(j);
   if(had){
    if(tier>0)for(const s of [-1,1])
     leafWork(K.frame(x+s*(wl.opening+wl.leaf+.102)*.5,-.098,z+.04,s*wl.slant(j)),wl.leaf,s,-.041,-.071,hs,tier);
   }else if(hung){
    for(const s of [-1,1]){
     // One leaf on a wall has slipped its catch.
     const ajar=loose%wl.count===j&&(loose>>>8&1?1:-1)===s;
     newLeaf(K,x+s*wl.hinge,z,wl.room,s,ajar?.3+.12*(seed%7)/7:.04+.09*((seed>>>(s+2))%8)/8,hs,tier);
    }
   }else blind(K,x,z,wl.opening-.1,hs,seed,tier);
   if(valance&&(had||hung))pelmet(K,x,z,wl.opening-.04,hs,tier);
   const dry=row===1&&j===work&&accent<2;
   if(!dry&&(j+hs.variant+row)%2===0)seatedSillPots(K,x,z,wl.opening,hs,seed,tier,blooms);
   if(dry&&accent===0)netFloatLine(K,x,z,wl.opening+.12,seed,tier);
   if(dry&&accent===1)dryingFishRack(K,x,z,wl.opening+.1,hs,seed,tier);
  }
  if(row===1&&accent===2)oarsRack(K,wl.post(1),hs.step+.36,hs,tier);
 }
}
