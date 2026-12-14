// Shallow cold water over dark stones. The rooted edge and the gravel
// under the draining boards are deeper green than the scoured centre.
export function cressBasin(k,ring,level){
 const fine=k.detail===2,layers=fine?9:4,n=ring.length;
 const pos=[[0,0,level]],tone=[],ix=[],uv=[[0,0]];
 function tint(x,y,d){
  const r=Math.hypot(x+.523,y-.058);
  const bank=Math.min(1,Math.max(0,(d-.545)/.455));
  const rack=Math.max(0,1-Math.abs(x-.761)*3.285);
  const flow=Math.exp(-12*r*r);
  const ripple=Math.sin(14*x+1.6*Math.sin(8*y))*Math.cos(13*y-3.1*x);
  const shade=(1-.355*bank-.227*rack)*(1+.091*ripple);
  for(const c of [54+16*bank+47*flow,118+12*bank+27*flow,100-39*bank+18*flow])tone.push(Math.round(c*shade));
 }
 tint(0,0,0);
 for(let j=1;j<=layers;j++){
  const t=j/layers;
  for(let i=0;i<n;i++){
   const a=pos.length,b=i===n-1?a+1-n:a+1;
   const x=ring[i][0]*t,y=ring[i][1]*t;
   pos.push([x,y,level]);uv.push([x,y]);tint(x,y,t);
   if(j===1)ix.push(0,a,b);
   else ix.push(a-n,a,b,b,b-n,a-n);
  }
 }
 k.indexed(pos,'water',uv,ix,tone);
}

