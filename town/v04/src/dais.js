// Match the three 0.56 m treads in parapet.py. Ease the eye over the
// last 10 cm of each tread and the first 10 cm of the next one.
export function dais(x,y){
 const edge=Math.max(Math.abs(x+107.788)-2.24,y+169.31);
 const tread=distance=>{
  const u=Math.min(1,Math.max(0,.5+distance*5));
  return u*u*(3-2*u);
 };
 return (.53/3)*tread(y+172.055)*(tread(-edge)+tread(.56-edge)+tread(1.12-edge));
}
