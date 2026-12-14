// All dimensions relative to the frame at the mouth of the well head.
// Continue the jet backwards inside the last straight length of copper.
const h=1.061,reach=.545,r=.038,y=.673,level=.580,sweep=.382;
const slope=(h-level-sweep)/(y-reach),run=1/Math.hypot(1,slope),fall=run*slope;
export const cressExit={h,reach,r,run,fall,slope,depth:.049};
export function cressCourse(path){
 path([0,-reach,h],[0,-y,level],r,sweep,{limit:.327,bore:cressExit.depth*run});
}

