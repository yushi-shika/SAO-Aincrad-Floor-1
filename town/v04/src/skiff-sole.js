// The internal face of the strakes is wet below the thwarts. The removable
// sole follows the same rocker as the keel, 66 mm above the static lake in
// the middle and higher at either end. Each beam lands on a sawn station.
export function fitSole(k,station,n){
 const tar=['walnut','#423127'],edge=['walnut','#674d39'];
 const boards=['#986844','#ae7b50','#a37957','#9a6746','#b58052','#ae7953','#956445','#a98159'];
 const stations=[];
 for(let i=0;i<=n;i++){
  const a=station(i,1,1),b=station(i,2,1);
  stations.push(a.map((v,j)=>v+(b[j]-v)*.421));
 }
 const point=(i,v,lift=0)=>{const [x,y,z]=stations[i];return [x,v*y,z+lift]};
 const count=k.detail===2?8:k.detail?5:1;
 for(let i=0;i<n;i++){
  const end=i===0||i===n-1;
  const slope=(a,b,d,u=0)=>[point(i,a,d),point(i+1,a,d),point(i+1,b,d+u),point(i,b,d+u)];
  k.face(slope(-1,1,0),k.detail?tar:edge);
  if(!k.detail)continue;
  for(let j=0;j<count;j++){
   const v=2*j/count-1,e=.003,a=v+e,b=v+2/count-e;
   const lift=.023+.003*Math.sin(13.3*j);
   const corners=slope(a,b,lift);
   k.face(corners,['wood',boards[j]]);
   if(k.detail===2){
    // Dark caulking between boards. Put the screws on frames, never
    // on the seam that is open for drainage.
    for(const r of [a,b]){
     const p=[point(i,r,0),point(i+1,r,0),point(i+1,r,lift),point(i,r,lift)];
     k.face(r===a?p:p.reverse(),edge);
    }
    if(!end&&i%2===0&&j%2===0){
     const [x,y,z]=point(i,a+.052,lift);
     k.post(x,y,z-.005,.009,.011,'brass',6,.009);
    }
   }
  }
  for(const sign of [-1,1]){
   // Bend the edge cover up to the inner face instead of intersecting the
   // outside paint with a rectangular floor.
   const s=point(i,sign*.922,.018),t=point(i+1,sign*.922,.018);
   const shoulder=j=>{const [x,y,z]=station(j,2,sign);return [x,y*.98,z-.023]};
   const g=[s,t,shoulder(i+1),shoulder(i)];
   k.face(sign>0?g:g.reverse(),edge);
   if(!end&&k.detail===2)k.beam(s,t,.021,.021,edge);
  }
 }
}

