import {dais} from './dais.js';
// The rampart is reached via a separate overlook. It is never joined across the
// open air to the street path solver or treated as a walkable outer rim.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const wallTop=18.798;
export const wallFloor=(x,y)=>wallTop+dais(x,y);
export const bounds=Object.freeze({x0:-130,x1:-83.5,y0:-171.70,y1:-165.15});
export function rampart(){
 let street=null;
 return {
  get active(){return street!==null},
  enter(p,zoom){
   if(street)return;
   street={pose:{...p},zoom};
   Object.assign(p,{x:-107.788,y:-170.24,eye:wallFloor(-107.788,-170.24)+1.62,yaw:Math.PI,pitch:-.117});
  },
  step(p,dx,dy){
   if(!street)return;
   p.x=clamp(p.x+dx,bounds.x0,bounds.x1);
   p.y=clamp(p.y+dy,bounds.y0,bounds.y1);
  },
  exit(p){
   if(!street)return 0;
   const {pose,zoom}=street;
   Object.assign(p,pose);street=null;return zoom;
  }
 };
}
