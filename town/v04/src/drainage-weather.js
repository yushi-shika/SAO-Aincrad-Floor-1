// Dry-vs-active weathering parameters for wall-foot drainage outlets.
// Optional hook for wallfoot-weather.js so dry outlets keep a subtle
// weathered mineral trace instead of a heavy dark waterlogged stain.
export function wallfootOutletStain(b){
 if(b.faucet){
  return {wallZ:.748,wallW:1.15,wallH:1.68,groundY:6.42,groundW:1.22,groundD:2.22,wetGround:true};
 }
 return {wallZ:.48,wallW:.72,wallH:.56,groundY:6.05,groundW:.68,groundD:.85,wetGround:false};
}
