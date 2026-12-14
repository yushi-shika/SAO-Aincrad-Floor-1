const style=`
#worldMap{width:var(--wide,100vw);height:var(--short,100dvh);max-width:none;max-height:none;overflow:hidden;background:#e1e8e7;user-select:none;-webkit-user-select:none;--wit:clamp(284px,calc(var(--wide,100vw)*.26),364px)}
#worldMap[open]{display:grid;grid-template-columns:minmax(0,1fr) calc(var(--wit) + var(--east,0px));grid-template-rows:minmax(0,1fr)}
#worldMap button{min-width:0}#worldList small em{font-style:normal}#worldMap button:focus-visible,#wayFinder:focus-visible{outline-offset:-4px}
#worldSheet{position:relative;min-width:0;overflow:hidden;isolation:isolate}
#worldPaper{display:block;width:100%;height:100%;outline:none;cursor:grab;touch-action:none}
#worldPaper:active{cursor:grabbing}
#worldTools,#worldZoom{position:absolute;display:flex;gap:7px;align-items:center}
#worldTools{left:max(15px,var(--west,0px));top:var(--insetT)}
#worldZoom{right:15px;bottom:var(--insetB);flex-direction:column}
#worldMap :is(#worldTools,#worldZoom) button{width:42px;height:42px;display:grid;place-items:center;color:#fff9e6;border-radius:50%;background:#203632eb;box-shadow:0 2px 9px #2538312b;border:1px solid #fcf7de6b}
#worldMap #worldTools #worldFit{font-size:13px;letter-spacing:.09em;font-weight:500;border-radius:25px;width:auto;padding:0 17px}
#worldMap #worldZoom button{font:300 24px/1 var(--sans)}
#worldMap #worldZoom button:disabled{opacity:.46;cursor:default}
#worldScale{position:absolute;background:linear-gradient(transparent,#fff8dfb8);pointer-events:none;bottom:calc(var(--insetB) + 4px);left:max(17px,var(--west,0px));text-align:center;color:#163631;font:600 11px/1.55 var(--sans);font-variant-numeric:tabular-nums;border:solid #203c36;border-width:0 1px 2px;text-shadow:0 0 2px #fff,0 0 5px #fff;white-space:nowrap}
#worldSide{background:linear-gradient(150deg,#2c433f 2%,#192a28);box-shadow:-4px 0 30px #1f372e40;position:relative;display:flex;flex-direction:column;padding:var(--insetT) max(22px,var(--east,0px)) calc(var(--insetB) + 3px) 22px;color:#fff9eb;overflow:hidden;min-height:0}
#worldHeading{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:11px}
#worldHeading h2{font:500 21px/1.45 var(--serif);letter-spacing:.08em;margin:0;white-space:nowrap}
#worldMap #worldTown{display:flex;align-items:center;gap:5px;font-size:12px;line-height:1.2;color:#f2d79f;min-height:41px;white-space:nowrap}
#worldTown svg{width:16px;height:16px}
#worldLegend{display:flex;align-items:center;justify-content:space-between;font-size:11px;gap:6px;color:#d8e0d4;margin:0 0 12px}
#worldLegend span{display:flex;align-items:center;gap:5px;white-space:nowrap}
#worldLegend i{width:16px;border-top:2px solid #efdcaf}
#worldLegend span:last-child i{border-top-style:dashed}
#worldLegend svg{width:13px;height:13px;stroke:#fcf6e1;stroke-width:1.8;fill:#217b9c}
#worldRegions{display:flex;flex:none;gap:3px;padding:0 0 10px}
#worldRegions button{flex:1;white-space:nowrap;border:1px solid #f7ecd12e;border-radius:5px;color:#e1e6d9;padding:1px;min-height:34px;font-size:12px;letter-spacing:.04em}
#worldMap #worldRegions button:first-child,#worldMap #worldRegions button[data-region=plain],#worldMap #worldRegions button[data-region=ramble]{flex:1.58;letter-spacing:0}#worldRegions button[data-region=ramble]{color:#f4d294}
#worldRegions button[aria-pressed=true]{background:#f7e8c4;color:#213936;font-weight:600}
#worldRegions button:not([aria-pressed=true]):hover{background:#fff5d415}
#worldSelection{min-width:0}
#worldMap #worldDetailZoom{flex:none;border:1px solid #f6e2a85c;border-radius:5px;width:34px;height:31px;display:grid;place-items:center;color:#efd29c}
#worldMap #worldDetailZoom:disabled{visibility:hidden}
#worldDetailZoom svg{width:17px;height:17px}
#worldDetailZoom:hover{background:#fff5d415}
#worldList{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#677e70 transparent;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;border-block:var(--rule);touch-action:pan-y}
#worldList button{width:100%;display:flex;align-items:center;min-height:46px;gap:10px;text-align:left;letter-spacing:.04em;line-height:1.45;padding:9px 8px 9px 6px;font-size:14px}
#worldList button+button{border-top:var(--rule)}
#worldList button[aria-pressed=true]{background:#f7d68d1b;color:#ffe1a8}
#worldList button:after{content:'';margin-left:auto;width:5px;height:5px;border:solid currentColor;border-width:0 1px 1px 0;transform:rotate(-45deg);opacity:.42}
#worldList button[aria-pressed=true]:after{opacity:1}
#worldList small{display:flex;align-items:center;gap:8px;min-width:47px;color:#d2dace;font-size:11px;letter-spacing:.03em}
#worldList small:before{content:'';display:inline-block;width:8px;height:8px;transform:rotate(45deg);background:var(--road);border:1px solid #fcf3d9cf;border-radius:2px}
#worldDetail{flex:none;padding-top:13px}
#worldSelection{display:flex;align-items:center;justify-content:space-between;gap:6px}
#worldChosen{flex:1;min-width:0;font:500 17px/1.5 var(--serif);letter-spacing:.03em;overflow-wrap:anywhere;text-wrap:balance}
#worldDistance{color:#efd29c;font-variant-numeric:tabular-nums;white-space:nowrap;font-size:11px}
#worldNote{text-wrap:balance;max-height:4.86em;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;font-size:12px;line-height:1.62;letter-spacing:.025em;color:#dde3d9;min-height:3.24em;margin:6px 0 0}
#worldActions{display:grid;grid-template-columns:.87fr 1.36fr;gap:8px;margin-top:14px}
#worldActions button{display:flex;align-items:center;justify-content:center;gap:3px;background:transparent;border:1px solid #fff5d84a;border-radius:7px;font-size:13px;letter-spacing:.025em;min-height:46px;white-space:nowrap}
#worldActions button:disabled{cursor:default;opacity:.55}
#worldActions button svg{width:17px;height:17px}
#worldActions #worldJump{background:#f5e1b6;color:#203631;font-weight:600;outline-color:#645126}
#worldTrace[aria-pressed=true]{color:#ffdb97}
#wayRibbon{position:absolute;display:flex;align-items:center;left:50%;top:var(--insetT);transform:translateX(-50%);background:#162e29bd;box-shadow:0 2px 8px #16231e2b;backdrop-filter:blur(7px);border:1px solid #ffffff3b;border-radius:26px;white-space:nowrap;line-height:1.45;font-size:13px;color:#fff8e9}
#wayFinder svg{color:#ffdea0;width:19px;height:19px;stroke-width:2.3}
#wayRange{font-size:12px;color:#f6d89f;font-variant-numeric:tabular-nums}
#hud.onWall #wayRibbon{display:none}
@media(max-width:1000px) and (pointer:fine),(pointer:coarse) and (max-width:990px) and (max-height:990px){
 #hud:has(#sundial:not([hidden])) #wayRibbon{visibility:hidden}
}
@media(hover:hover){#worldMap :is(#worldZoom,#worldTools) button:not(:disabled):hover{background:#16362d}#worldList button:hover,#worldTrace:not(:disabled):hover{background:#ffefd91a}#worldActions #worldJump:hover{background:#fff0d0}#worldTown:hover{color:#fff6df}}
@media(pointer:coarse){#worldMap{--wit:clamp(218px,calc(var(--wide)*.30),310px)}
 #worldSide{padding:var(--insetT) max(15px,var(--east)) var(--insetB) 15px}
 #worldMap #worldTown{font-size:11.5px}
 #worldHeading h2{font-size:18px;letter-spacing:.05em}
 #worldList button{font-size:13px;gap:6px;padding:8px 5px;min-height:42px}
 #worldList small{font-size:10px;min-width:41px;gap:7px}
 #worldDetail{padding-top:10px}#worldChosen{font-size:15px}
 #worldActions{gap:6px;margin-top:8px}#worldActions button{font-size:12px;letter-spacing:0;min-height:42px}
 #worldDistance{font-size:10.5px}#worldNote{font-size:11px}
 #worldZoom{gap:5px;right:12px}
}
@media(max-height:590px),(pointer:coarse) and (max-width:590px){
 #worldRegions{gap:2px;padding:1px 0 6px}
 #worldRegions button{font-size:11px;min-height:31px;letter-spacing:0}
 #worldMap #worldDetailZoom{width:31px;height:30px}
 #worldLegend,#worldNote{display:none}#worldHeading{margin:-3px 0 3px}
 #worldSide{padding-top:max(6px,var(--north,0px));padding-bottom:max(9px,var(--south,0px))}
 #worldDetail{padding-top:8px}#worldActions{margin-top:7px}
 #worldMap #worldTools #worldFit{font-size:12px;padding:0 13px}
}
@media(max-width:740px) and (max-height:740px){
 #worldMap{--wit:212px}#worldHeading h2{font-size:16px}
 #worldMap #worldTown{font-size:11px}#worldTown svg{width:15px;height:15px}
 #worldSide{padding-left:11px;padding-right:max(11px,var(--east,0px))}
 #worldList button{font-size:12.5px;min-height:40px;padding:7px 4px}
 #worldChosen{font-size:13px}#worldDistance{font-size:10.5px}
 #worldMap #worldActions button{font-size:12px;min-height:40px}
 #worldActions button svg{display:none}
 #worldTools{left:max(10px,var(--west,0px));gap:5px;top:max(9px,var(--north,0px))}
 #worldZoom{right:9px;bottom:max(9px,var(--south,0px))}#worldScale{left:max(11px,var(--west,0px))}
 #worldMap :is(#worldTools,#worldZoom) button{width:38px;height:38px}
}
@media(pointer:fine) and (max-width:700px) and (orientation:portrait){
 #worldMap[open]{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
 #worldSide{padding:4px 15px 10px}#worldHeading{margin:0}#worldHeading h2{font-size:17px}
 #worldNote,#worldLegend{display:none}
 #worldList{display:flex;flex:none;overflow-x:auto;overflow-y:hidden;gap:6px;touch-action:pan-x;padding:4px 0}
 #worldList button{width:auto;flex:none;padding:6px;align-items:center;border:1px solid #ece4d438;border-radius:5px;gap:5px;font-size:12px;min-height:36px}
 #worldList button:after{display:none}#worldList small{font-size:10px;min-width:auto;gap:5px}
 #worldRegions{padding-bottom:4px}#worldDetail{padding-top:6px}#worldActions{margin-top:5px}#worldActions button{min-height:38px}
 #worldChosen{font-size:14px}
}
@media(max-width:490px) and (max-height:490px){
 #worldMap{--wit:175px}#worldHeading h2{font-size:14px}#worldTown svg,#worldList small em{display:none!important}
 #worldMap #worldTown{font-size:10px}#worldList small{min-width:13px}
 #worldMap #worldTools #worldFit{padding:0 9px}
 #worldMap #worldActions button{font-size:10.5px}
 #worldChosen{font-size:12px}#worldRegions button{font-size:10px;min-height:28px}#worldDistance{font-size:9.75px}
}
#worldMap #worldActions{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
#worldActions #worldJump{grid-column:1/-1}
#worldAuto[aria-pressed=true]{color:#ffdb97}
#worldAuto:hover:not(:disabled){background:#ffefd91a}
#wayFinder,#wayPlay{display:flex;align-items:center;justify-content:center;min-height:41px}
#wayFinder{gap:8px;padding:0 12px 0 14px}
#wayPlay{color:#f9e1b8;gap:5px;position:relative;padding:0 14px 0 11px;font-size:12px}
#wayPlay:before{content:"";display:block;border-left:1px solid #eee0cc5c;position:absolute;left:0;top:25%;height:50%}
#wayPlay svg{width:13px;height:13px;stroke:none;fill:currentColor}
#wayPlay[aria-pressed=false] .pause,#wayPlay[aria-pressed=true] .start{display:none}
#wayPlay[aria-pressed=true]{color:#fff2d7}
#wayGoal{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:min(260px,calc(var(--wide,100vw) - 222px))}
#wayRibbon button:hover{color:#ffffff}
#wayRibbon button:focus-visible{outline-offset:-3px;border-radius:23px}
@media(max-width:1050px) and (max-height:1050px),(pointer:fine) and (max-width:1180px){
 #wayRibbon{top:calc(var(--insetT) + 53px);font-size:12px}
 #wayFinder,#wayPlay{min-height:39px}
 #wayFinder{gap:7px;padding:0 10px 0 12px}
 #wayPlay{font-size:11.5px;padding:0 12px 0 10px}
 #wayFinder svg{width:16px;height:16px}#wayRange{font-size:11px}
}
@media(max-height:400px),(pointer:coarse) and (max-width:400px){
 #worldActions{gap:5px}#worldActions button{min-height:38px}
}
@media(pointer:fine) and (max-width:700px) and (orientation:portrait){
 #worldMap #worldActions{grid-template-columns:1fr 1fr 1.23fr}#worldActions #worldJump{grid-column:auto}
 #worldMap #worldActions button{font-size:12px}#worldJump svg{display:none}
}
@media(pointer:coarse) and (min-height:360px) and (min-width:360px) and (max-height:590px),
 (pointer:coarse) and (min-height:360px) and (min-width:360px) and (max-width:590px),
 (pointer:fine) and (min-height:360px) and (max-height:590px) and (orientation:landscape){
 #worldNote{display:block;max-height:6em;min-height:3em;line-height:1.5;margin-top:3px;letter-spacing:0}
 #worldActions{margin-top:6px}
}
@media(pointer:coarse) and (max-height:510px),(pointer:coarse) and (max-width:510px){
 #worldChosen{white-space:normal;line-height:1.27;text-wrap:balance}
}
@media(max-height:379px) and (min-width:520px),(pointer:coarse) and (max-width:379px) and (min-height:520px){
 #worldMap #worldActions{grid-template-columns:1fr 1fr 1.23fr;gap:4px;margin-top:5px}
 #worldMap #worldActions button{min-height:39px;font-size:11px;letter-spacing:0}
 #worldMap #worldActions #worldJump{grid-column:auto}
 #worldJump svg{display:none}
 #worldNote{display:block;font-size:10.5px;min-height:2.9em;max-height:5.8em;line-height:1.45;margin-top:3px;letter-spacing:0}
}
@media(max-width:510px) and (max-height:510px){
 #worldMap #worldActions button{font-size:11px;min-height:32px}
 #worldSelection{gap:3px}#worldMap #worldDetailZoom{width:24px;height:24px}
 #worldMap #worldHeading{margin-bottom:0}#worldDetail{padding-top:3px}
 #worldActions{margin-top:3px}
}
`;

const icon=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
export function controls(){
 const css=document.createElement('style');
 css.textContent=style;document.head.appendChild(css);
 const panel=document.createElement('dialog');
 panel.id='worldMap';panel.setAttribute('aria-labelledby','worldHeadingText');
 panel.innerHTML='<div id="worldSheet">'+
 '<canvas id="worldPaper" tabindex="0" aria-label="第一層の地図。地名か街道を選択。矢印キーで行き先を選び、Enter で移動。"></canvas>'+
 '<div id="worldTools"><button id="worldClose" aria-label="地図を閉じる" title="閉じる　Esc">'+icon('close')+'</button>'+
 '<button id="worldFit" title="第一層の全体を表示　0">全域</button></div>'+
 '<div id="worldZoom"><button id="worldLocate" title="現在地" aria-label="現在地を拡大">'+icon('locate')+'</button>'+
 '<button id="worldPlus" aria-label="拡大">＋</button><button id="worldMinus" aria-label="縮小">−</button></div>'+
 '<div id="worldScale"></div></div>'+
 '<section id="worldSide"><div id="worldHeading"><h2 id="worldHeadingText">第一層の地図</h2>'+
 '<button id="worldTown" title="広場や街路の詳細を見る">'+icon('map')+'街の地図</button></div>'+
 '<div id="worldLegend"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 22 22 12 17 2 22Z"/></svg>現在地</span><span><i></i>街道</span><span><i></i>外壁への小道</span></div>'+
 '<div id="worldRegions" role="group" aria-label="地域で絞り込む"></div>'+
 '<div id="worldList" role="group" aria-label="行き先"></div>'+
 '<div id="worldDetail"><div id="worldSelection" aria-live="polite"><b id="worldChosen"></b><span id="worldDistance"></span><button id="worldDetailZoom" title="行き先の周辺を表示" aria-label="行き先の周辺を表示"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg></button></div>'+
 '<p id="worldNote"></p><div id="worldActions"><button id="worldTrace">道案内</button><button id="worldAuto" title="街道を自動で進む　T">自動で進む</button>'+
 '<button id="worldJump" title="選んだ場所へ移動">'+icon('walk')+'ここから歩く</button></div></div></section>';
 document.body.appendChild(panel);
 const ribbon=document.createElement('div');ribbon.id='wayRibbon';ribbon.hidden=true;
 const hud=document.createElement('button');
 hud.id='wayFinder';hud.hidden=true;
 hud.title='第一層の地図で経路を確認';
 hud.innerHTML=icon('arrow')+'<span id="wayGoal"></span><span id="wayRange"></span>';
 const play=document.createElement('button');play.id='wayPlay';
 play.innerHTML='<svg aria-hidden="true" viewBox="0 0 16 16"><path class="start" d="M3 1 15 8 3 15Z"/><path class="pause" d="M3 2h4v12H3zM9 2h4v12H9z"/></svg><span></span>';
 ribbon.append(hud,play);document.getElementById('hud').append(ribbon);
 return {panel,hud,play,ribbon};
}

