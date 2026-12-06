'use strict';
/* v1.2: «жидкая» вкладка внизу (Liquid Glass, как в iOS): стеклянная капля перетекает между «Чаты» и «Серверы»,
   а содержимое экрана плавно уезжает и приезжает с пружиной и размытием. */
const railEl=document.querySelector('.rail'),pill=document.createElement('i');pill.className='rpill';railEl.insertBefore(pill,railEl.firstChild);
let plX=null,plW=0,plT=0;
const pillSet=(x,w,y,h)=>{pill.style.transform=`translate3d(${x}px,${y}px,0)`;pill.style.width=w+'px';pill.style.height=h+'px'};
function movePill(anim){
  const b=railEl.querySelector('.rb.on');if(!b){pill.style.opacity='0';return}
  const x=b.offsetLeft,w=b.offsetWidth,y=b.offsetTop,h=b.offsetHeight;pill.style.opacity='1';
  if(!anim||plX==null||document.documentElement.classList.contains('nomo')){pill.classList.add('snap');pillSet(x,w,y,h);void pill.offsetWidth;pill.classList.remove('snap')}
  else{ /* капля сначала растягивается до новой кнопки, потом стягивается — эффект жидкого стекла */
    const l=Math.min(plX,x),r=Math.max(plX+plW,x+w);pill.classList.add('stretch');pillSet(l,r-l,y,h);
    clearTimeout(plT);plT=setTimeout(()=>{pill.classList.remove('stretch');pillSet(x,w,y,h)},170)}
  plX=x;plW=w;
}
function tabMark(t){document.querySelector('.rail .rb[data-a=chats]').classList.toggle('on',t=='chats');$('srvBtn').classList.toggle('on',t=='srv');
  railEl.querySelectorAll('.rb').forEach(b=>{if(b.classList.contains('on')){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}});movePill(true)}
/* плавный переход содержимого: dir=1 — вперёд (вправо), -1 — назад */
function tabSwap(dir){
  if(document.documentElement.classList.contains('nomo')||!Element.prototype.animate)return;
  const els=[...document.querySelectorAll('.side .sh,.side .gstrip,.side .sl,.main>.hd,.main>.chat')];
  els.forEach((el,i)=>{el.animate([
    {opacity:0,transform:`translate3d(${dir*46}px,0,0) scale(.965)`,filter:'blur(10px)'},
    {opacity:1,transform:'translate3d(0,0,0) scale(1)',filter:'blur(0)'}],
    {duration:560,delay:Math.min(i,5)*28,easing:'cubic-bezier(.22,1.25,.36,1)',fill:'backwards'})});
  railEl.animate([{transform:'scale(1)'},{transform:'scale(1.045,.97)',offset:.35},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.3,1.4,.5,1)'});
}
{const c98=ACT.chats,s98=ACT.srv;
  ACT.chats=function(){if(SRV){SRV=false;tabMark('chats');renderAll();requestAnimationFrame(()=>tabSwap(-1));return}c98()};
  ACT.srv=async function(){const was=SRV;if(!was)tabMark('srv');const p=s98();if(!was)requestAnimationFrame(()=>tabSwap(1));await p}}
new ResizeObserver(()=>movePill(false)).observe(railEl);
addEventListener('resize',()=>movePill(false));addEventListener('load',()=>movePill(false));
movePill(false);setTimeout(()=>movePill(false),300);
