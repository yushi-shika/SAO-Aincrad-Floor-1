import {centres} from './district-centres.js';
export const spireXY=centres.tower;

// Eye-level flight clearance in metres, including the projecting bosses.
// Keep the approach steps and localized guard rails in the walking solver.
// Interpolate inward past the finials so a descending pilot meets a slope
// rather than crossing a sudden 25 m step between two collision cylinders.
const section=[
 [2.9,149.59],[5.2,152.22],[34,152.22],[46,150.42],[86,150.42],
 [96,149.26],[104,149.26],[117,146.89],[195,146.89],[221,143.86],
 [447,143.86],[472,138.46],[505,132.08],[553,105.17],[645,105.17],
 [680,96],[720,82],[759,71],[937,71],[1000,67],[3600,67]
];
export function spireRadius(eyeZ){
 for(let i=1;i<section.length;i++){
  if(eyeZ<=section[i][0]){
   const [h,r]=section[i-1],[z,u]=section[i];
   return r+(u-r)*Math.max(0,(eyeZ-h)/(z-h));
  }
 }
 return section[section.length-1][1];
}
