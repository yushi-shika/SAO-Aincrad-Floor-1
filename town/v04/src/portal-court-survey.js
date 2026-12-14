// Measured from the packed tower by worldgen/portal-court/survey.mjs and
// runs.mjs. The two flights of the old approach were centred on the left
// wicket (x = -5.2), not on the door. Their upper landing stood 1.2 m up
// the leaves and buried the foot of the right wicket. The leaves themselves
// are complete behind them. Retire the exact runs: nine treads to a flight
// (180 faces) and the balustrades, returns, posts and landings (33,452).
// The ground, the door, its jambs and the hung lamps are not in these runs.
export const towerFaces=197697;
export const runs=[[67111,67291],[159118,192570]];
export function retiredApproach(key,i,n){
 if(key!=='tower'||n!==towerFaces||i<runs[0][0]||i>=runs[1][1])return false;
 return i<runs[0][1]||i>=runs[1][0];
}
// Bounds of the retired stone: east, north, height.
export const retiredBox=[[-29.6,2954.66,-.41],[19.2,2970.09,3.5]];
