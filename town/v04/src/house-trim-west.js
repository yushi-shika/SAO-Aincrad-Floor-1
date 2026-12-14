// Horunka: a sawyer's village. Every upper window already has plain plank
// shutters, all alike. Each household now braces and pierces its own, and
// hangs a hood, a trough of marigolds, a nesting box or a rail of drying
// bunches from the frame. Timber only, in the paints the house already has.
import {WOOD,IRON,UMBRA,tint,lin,iron,dark,hash,
 tall,leafHeight,headroom,slab,plate,figure} from './house-trim-kit.js';
import {bracketedFlowerBox,wallDryingRail,pentHood,timberNestBox} from './house-trim-hooks.js';

const blooms=[lin(.823,.591,.109),lin(.779,.184,.107),lin(.72,.33,.06)];
const motifs=['fir','heart','diamond','trefoil'];

function pierced(L,kind,z){
 const y=-.0455,m=[UMBRA,dark];
 if(kind==='fir'){
  figure(L,0,y,z,[[-.075,-.045],[.075,-.045],[0,.105]],m);
  figure(L,0,y,z,[[-.013,-.085],[.013,-.085],[.013,-.045],[-.013,-.045]],m);
 }else if(kind==='heart'){
  figure(L,0,y,z,[[-.074,.022],[0,-.092],[.074,.022]],m);
  for(const s of [-1,1])figure(L,0,y,z,[[s*.074,.022],[0,.022],[s*.006,.062],[s*.04,.082],[s*.07,.058]],m);
 }else if(kind==='diamond'){
  figure(L,0,y,z,[[0,-.1],[.062,0],[0,.1],[-.062,0]],m);
 }else for(const [u,v] of [[0,.05],[-.046,-.03],[.046,-.03]]){
  figure(L,u,y,z+v,[[0,-.034],[.03,-.017],[.03,.017],[0,.034],[-.03,.017],[-.03,-.017]],m);
 }
}
// The recipe's leaf: 0.082 m thick about its own frame, ledges 0.03 m proud.
function leaf(L,w,s,hs,tier){
 const brace=hs.variant%3,light=[WOOD,tint(hs.paint,1.17)],h=leafHeight;
 if(tier===1){
  if(brace===0)L.beam([s*w*.34,-.058,.214],[-s*w*.34,-.058,h-.19],.034,.072,light);
  else if(brace===1)slab(L,0,h*.5-.04,w,.08,-.071,-.041,[WOOD,tint(hs.paint,.74)],false);
  else for(const u of [-1,1])plate(L,u*(w*.5-.032),.205,.058,h-.39,-.0565,light);
 }else if(tier===2){
  pierced(L,motifs[hs.seed&3],brace===1?h*.74:h*.69);
  // Strap hinges, forged to a leaf point on the lane side.
  for(const v of [.147,h-.153]){
   plate(L,s*w*.17,v,w*.6,.03,-.0745,[IRON,iron]);
   figure(L,-s*w*.13,-.0745,v+.015,[[0,-.015],[-s*.07,0],[0,.015]],[IRON,iron]);
  }
 }
}
export function west(K,hs,wl,tier){
 const room=headroom(hs,1),hooded=hs.seed%5<2&&room>.38,mode=hs.variant%4;
 const wallSeed=hash(hs.seed,wl.side);
 for(let row=1;row<hs.levels;row++){
  const z=wl.sill(row),rail=wallSeed%wl.count;
  for(let j=0;j<wl.count;j++){
   const x=wl.bay(j),seed=hash(hs.seed,wl.side,row,j);
   if(tier>0)for(const s of [-1,1])
    leaf(K.frame(x+s*(wl.opening+wl.leaf+.102)*.5,-.098,z+.04,s*wl.slant(j)),wl.leaf,s,hs,tier);
   if(hooded)pentHood(K,x,z+tall+.108,wl.opening+.52,Math.min(.3,room-.12),hs,tier);
   const boxed=mode===0?j===wl.count>>1:mode===1?(j+row)%2===0:mode===2?j===0||j===wl.count-1:false;
   if(boxed)bracketedFlowerBox(K,x,z,wl.opening+.1,hs,seed,tier,blooms);
   else if(j===rail&&(mode===3||wl.side===2))wallDryingRail(K,x,z,wl.opening*.8,hs,seed,tier);
  }
  // Posts stand between the shutters of neighbouring bays.
  if(wallSeed%3!==1)timberNestBox(K,wl.post(1+(wallSeed>>>3)%(wl.count-1)),z+.86,hs,tier);
 }
}
