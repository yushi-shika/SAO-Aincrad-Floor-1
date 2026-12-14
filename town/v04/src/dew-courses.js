// Gravity-driven water for the northern airshed stations (fog bow and rain
// tiles). Registered in the same construction frames as their troughs so
// each bead detaches from the actual lip and ripples on the actual water.
import {mouth,stage,spillY,mouthRadius,drainArc} from './rain-tiles.js';
import {spoutArc,spoutPrimaryToX,spoutSecondaryToX,spoutPrimaryRadius,spoutSecondaryRadius,
 spoutPrimaryLimit,spoutSecondaryLimit,spoutPrimaryEcho,spoutSecondaryEcho,
 strandDropFrom,strandDropTo,strandDropRadius,strandDropLimit,strandEcho} from './fog-dew.js';
export function dewCourses(frame,path){
 const {form,params=[]}=frame;
 switch(form){
 case 'hazel':{
  // Primary spout pendant drop from the bevelled wooden nose into the jar.
  const water=params[0]??.3572;
  const primary=spoutArc(water,spoutPrimaryToX,spoutPrimaryRadius,spoutPrimaryLimit,spoutPrimaryEcho);
  path(primary.from,primary.to,primary.r,primary.sweep,primary.options);
  // Snapped warp strand (i=7) dripping past the lower iron rod into the trough.
  path(strandDropFrom,strandDropTo,strandDropRadius,strandDropFrom[2]-strandDropTo[2],
   {drip:true,echo:strandEcho,limit:strandDropLimit,filmBed:true});
  // Smaller staggered secondary drop from the same wet spout nose.
  const secondary=spoutArc(water,spoutSecondaryToX,spoutSecondaryRadius,spoutSecondaryLimit,spoutSecondaryEcho);
  path(secondary.from,secondary.to,secondary.r,secondary.sweep,secondary.options);
  break;
 }
 case 'chalk':{
  // Water already running down the open tile leaves a continuous thread.
  const to=[0,spillY,stage];
  path(mouth,to,mouthRadius,mouth[2]-stage,{limit:.102,thread:true});
  // Same flux leaves the cistern through the broken tile. The first
  // plant has been set back to leave room for this small watering basin.
  const tail=drainArc(params[0]);
  path(tail.from,tail.to,tail.r,tail.sweep,{limit:.041,thread:true,outflow:true});
  break;
 }
 }
}
