// Boot, resume, and recovery helpers shared by walk.js.
// Keep pure classification and recovery decisions testable on Node CPU.

export const CONTEXT_LOST_MESSAGE='グラフィックの接続が切れました。軽量表示で再開できます。';

export function isEngineContextLost(engine){
 try{return !!engine?.renderer?.getContext?.()?.isContextLost?.()}
 catch{return true}
}

export function yieldFrame(preferPaint=false){
 return new Promise(resolve=>{
  if(!preferPaint&&typeof document!=='undefined'&&document.hidden)setTimeout(resolve,0);
  else requestAnimationFrame(resolve);
 });
}

export function reloadEconomy(loc=location){
 const url=new URL(loc.href);
 if(url.searchParams.get('safe')==='lite'){
  loc.reload();
  return 'reload';
 }
 url.searchParams.set('safe','lite');
 loc.replace(url.href);
 return 'replace';
}

export function fallbackQuality(requestedTarget,loaded){
 return Math.max(0,Math.min(requestedTarget|0,loaded|0));
}

export function classifyBootError(err,{contextLost=false,hasEngine=false}={}){
 const name=String(err?.name||'');
 const msg=String(err?.message||err||'');
 if(contextLost||/context\s*lost/i.test(msg)){
  return {kind:'context-lost',message:CONTEXT_LOST_MESSAGE,showEconomy:true,keepGuard:true};
 }
 if(!hasEngine&&/webgl|creating.*context|getContext|unsupported.*context/i.test(msg)&&!/fetch|network|http/i.test(msg)){
  return {kind:'webgl',message:'WebGL 2 を開始できませんでした。対応ブラウザや設定をご確認ください。',showEconomy:false,keepGuard:false};
 }
 const fetchTypeError=(name==='TypeError'||err instanceof TypeError)&&/fetch|load failed|network/i.test(msg);
 const networkError=fetchTypeError||name==='AbortError'||name==='TimeoutError'||
  /(?:^|\s)[45]\d\d(?:\s|$)|\bHTTP\s*[45]\d\d\b|failed to fetch|fetch failed|load failed|networkerror|err_network|timeout|timed out/i.test(msg);
 if(networkError){
  return {kind:'network',message:'街のデータを読み込めませんでした。通信を確認して「読み直す」をお試しください。',showEconomy:true,keepGuard:false};
 }
 const decodeError=name==='RangeError'||err instanceof RangeError||
  /Lane archive|Missing archive|invalid block type|FSE accuracy|match distance|window size too large|Canopy data|Truncated canopy|村の測量データ|街道の建物データ|First floor data|Forest survey|Ground surfaces|Counter lighting|Workshop |Block length|Invalid archive|Invalid lane|Invalid scene|Missing zstd|Unknown frame|unexpected EOF|CRC|zstd|gzip|decompress|corrupt|JSON|Unexpected token|Unexpected end/i.test(msg);
 if(decodeError){
  return {kind:'decode',message:'街データの展開に失敗しました。「読み直す」で再度お試しください。',showEconomy:true,keepGuard:false};
 }
 if(/out of memory|allocation|createImageBitmap|cannot allocate|memory/i.test(msg)){
  return {kind:'memory',message:'メモリ不足のため開けませんでした。「軽量表示で開く」をお試しください。',showEconomy:true,keepGuard:false};
 }
 return {kind:'unknown',message:'街を開けませんでした。「読み直す」か「軽量表示で開く」をお試しください。',showEconomy:true,keepGuard:false};
}
