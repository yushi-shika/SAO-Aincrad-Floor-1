// Keep a short-lived marker for this tab only while the renderer is
// starting or growing. A successful frame sequence or normal navigation
// clears it. An interrupted web process cannot fire pagehide.
export function startupGuard(enabled){
 const key='rainy-gate.trial.pending';
 let next='',mine=null,lost=false;
 if(enabled){
  try{
   const value=sessionStorage.getItem(key);
   if(value){
    sessionStorage.removeItem(key);
    const [when,level]=value.split('/');
    const age=Date.now()-Number(when);
    if(age>=0&&age<10*60000&&['hd','reduced','lite'].includes(level))next=level;
   }
  }catch{}
 }
 function arm(quality,mode,failed=false){
  if(!enabled||lost)return;
  lost=failed;
  const fallback=quality>0?'hd':mode==='reduced'||mode==='lite'?'lite':'reduced';
  mine=Date.now()+'/'+fallback;
  try{sessionStorage.setItem(key,mine)}catch{}
 }
 function clear(){
  if(!mine||lost)return;
  try{if(sessionStorage.getItem(key)===mine)sessionStorage.removeItem(key)}catch{}
  mine=null;
 }
 return {next,arm,clear,get pending(){return !!mine&&!lost}};
}
