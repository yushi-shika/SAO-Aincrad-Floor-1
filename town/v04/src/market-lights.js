import {stalls} from './market-hours.js';

// The two lamps of each trading bay switch together. Bits 0..3 run
// along the quay, 4..9 and 10..15 along either side of the north street.
export const tradingBays=stalls.filter(([key])=>key==='medai'||key==='town');
export function shutterMask(closed){
 let bits=0;
 if(closed)for(let i=0;i<tradingBays.length;i++){
  const [key,n]=tradingBays[i];
  if(closed(key,n))bits|=1<<i;
 }
 return bits;
}

// The amber panes in the old survey hang from a fixed bracket 2.084 m
// above the stall floor, opposite the portable pendant. Use the centre
// of the pane assembly, never a fragment position at an edge.
export function postLamp(x,y,z){
 const first=y>2000?4:0;
 if(first?(x<72||x>117||Math.abs(z-17.084)>.022):(x<812||x>825||Math.abs(z-10.887)>.022))return -1;
 for(let i=first,end=first?16:4;i<end;i++){
  const p=tradingBays[i],d=(x-p[3])**2+(y-p[4])**2;
  if(d>2.75**2&&d<3.05**2)return i;
 }
 return -1;
}

