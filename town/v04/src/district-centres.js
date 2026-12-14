// Only translate surveyed districts. Doorways, steps, shopfronts, trees and
// people are built in actual metres. The paths between them have been redrawn.
export const centres={"horunka":[-885,1170],"medai":[806,1060],"town":[94,2700],"pass":[-1050,2070],"ruin":[1100,2140],"join":[-90,2460],"tower":[0,3120]};
export const originals={"horunka":[-2380,2640],"medai":[2320,2270],"town":[160,8150],"pass":[-2660,5500],"ruin":[3060,5610],"join":[-250,7300],"tower":[0,9490]};
export const shifts=Object.fromEntries(Object.entries(centres).map(([k,a])=>[k,a.map((v,i)=>v-originals[k][i])]));
export const radius=1800, latitude=Math.sqrt(radius**2-451.6**2)-172.7;
export function relocated(key,point){
 const [dx,dy]=shifts[key];
 return {...point,x:point.x+dx,y:point.y+dy};
}
export function placeBuffer(row){
 const [dx,dy]=shifts[row.key];
 return {...row,at:[...centres[row.key]],origin:[row.origin[0]+dx,row.origin[1]+dy,row.origin[2]]};
}

