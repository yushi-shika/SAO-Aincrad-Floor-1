// Complete the surveyed lantern list through the arch and over the
// garden bridge. Dimensions are those of R18 and R17 in bridge.py.
export function streetSources(data){
 const lamps=data.lights.filter(l=>l.type!=='SUN');
 const light=(name,x,y,z,power)=>lamps.push({name,type:'POINT',power,c:[1,.708,.434],p:[x,y,z],r:.304});
 for(const row of data.objects)if(row.k==='R18'){
  for(const [x,y,z,,,,,,,scale] of row.instances){
   if(!lamps.some(l=>Math.hypot(l.p[0]-x,l.p[1]-y,l.p[2]-z-4.49*scale)<.46))
     light('Lantern',x,y,z+4.49*scale,93.);
  }
 }
 for(let i=0;i<10;i++){
  const y=218+11.7*i,z=3.842*Math.pow(Math.sin((y-218)*Math.PI/117),1.52);
  for(const s of [-1,1])light('Bridge',s*6.3,y,z+4.003,107.);
 }
 return lamps;
}

