// Triangle runs of the old market fruit in the village survey, proved corner
// by corner in worldgen/market-orchard/survey.py: sixty dishes, ten hexagonal
// fruit of 24 triangles on each. The dishes, jars and counters stay.
const dish=240,runs={
 medai:[462083,[2214,2510,2806,4076,4372,4668,5236,6239,6535,7103,7399,8402,8970,9266,9562]],
 town:[688382,[1438,1734,2030,3300,3596,3892,4460,5463,5759,6327,6623,7626,8194,8490,8786,10056,10352,10648,11923,12219,12515,13083,14086,14382,14950,15246,16244,16812,17108,17404,18679,18975,19271,20546,20842,21138,21706,22704,23000,23568,23864,24867,25435,25731,26027]]
};
// key, triangle index and triangle count of a district in villages.bin.
export function retiredFruit(key,i,n){
 const row=runs[key];
 if(!row||row[0]!==n)return false;
 const first=row[1];
 let hi=first.length-1;
 if(i<first[0]||i>=first[hi]+dish)return false;
 let lo=0;
 while(lo<hi){
  const mid=lo+hi+1>>1;
  if(first[mid]<=i)lo=mid;else hi=mid-1;
 }
 return i<first[lo]+dish;
}
export const retiredRuns=runs,retiredDish=dish;
