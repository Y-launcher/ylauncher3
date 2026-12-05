'use strict';
/* v1.0: Liquid Glass (настройки → оформление): стеклянные панели, прозрачность и размытие */
function applyGlass(){const r=document.documentElement;r.classList.toggle('glass',!!SET.glass);r.style.setProperty('--gop',SET.gop);r.style.setProperty('--gbl',SET.gbl+'px')}
function glassUI(tg){return `<h4>Liquid Glass</h4>`+tg('glass','Liquid Glass','Стеклянные панели с бликами и размытием, как в iOS 26')+
  (SET.glass?`<div class="rng"><span>Прозрачность</span><input type="range" id="gop" min="0" max="85" value="${SET.gop}"><b>${SET.gop}%</b></div><div class="rng"><span>Размытие</span><input type="range" id="gbl" min="0" max="48" value="${SET.gbl}"><b>${SET.gbl}px</b></div>`:'')}
addEventListener('input',e=>{const t=e.target,k={gop:'gop',gbl:'gbl'}[t.id];if(!k)return;
  SET[k]=Math.max(0,Math.min(+t.value||0,k=='gop'?85:48));saveSet();applyGlass();const b=t.nextElementSibling;if(b)b.textContent=SET[k]+(k=='gop'?'%':'px')});
let gRaf=0,gEv=null;document.addEventListener('pointermove',e=>{if(!SET.glass||e.pointerType=='touch')return;gEv=e;if(gRaf)return;gRaf=requestAnimationFrame(()=>{gRaf=0;
  const t=gEv.target.closest&&gEv.target.closest('.rail,.inp,.rpk,.vbar');if(!t)return;const r=t.getBoundingClientRect();
  t.style.setProperty('--mx',(gEv.clientX-r.left)+'px');t.style.setProperty('--my',(gEv.clientY-r.top)+'px')})},{passive:true});
applyGlass();
