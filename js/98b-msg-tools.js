'use strict';
/* v1.0: ответы, правка, удаление, реакции (нужен sql/ychat_v1_messages.sql) */
let REPLY=null,EDIT=0;
const QR=['👍','❤️','😂','🔥','😮','😢','🎉','👀'];
const mById=id=>((cur&&msgs[cur.toLowerCase()])||[]).find(x=>x.id==id);
function endCompose(){REPLY=null;EDIT=0;rbar()}
function rbar(){const b=$('rbar');if(!b)return;
  if(EDIT)b.innerHTML='✎ Редактирование <button data-a="mcx">✕</button>';
  else if(REPLY){const m=mById(REPLY);b.innerHTML='↩ '+esc(m?m.body.slice(0,60):'')+' <button data-a="mcx">✕</button>'}
  b.style.display=(EDIT||REPLY)?'flex':'none'}
async function syncState(n){
  const L=msgs[n.toLowerCase()];if(!L||!L.length)return;
  const r=await rpc('chat_state',{p_token:me.token,p_with:n});if(bad(r)||r.error||!r.items)return;
  let ch=0;for(const s of r.items){const m=L.find(x=>x.id==s.id);if(!m)continue;
    const sg=JSON.stringify([s.ed,s.del,s.re]);if(m.sg===sg)continue;m.sg=sg;ch=1;
    m.re=s.re||[];if(s.del){m.del=true;m.body=''}else if(s.ed&&s.body!=null&&s.ed!=m.ed){m.ed=s.ed;m.body=await unseal(n,s.body)}}
  if(ch&&cur&&cur.toLowerCase()==n.toLowerCase())renderMsgs()}
const mrpc=async(fn,b)=>{const e=chk(await rpc(fn,Object.assign({p_token:me.token},b)));if(e)toast(e);else if(cur){await syncState(cur)}};
function rpick(id){const o=document.getElementById('rpk');if(o)o.remove();
  const d=document.createElement('div');d.id='rpk';d.className='rpk';
  d.innerHTML=QR.map(e=>`<button data-a="mrx" data-n="${id}|${e}">${e}</button>`).join('');document.body.appendChild(d);
  setTimeout(()=>document.addEventListener('click',()=>d.remove(),{once:true}),0)}
Object.assign(ACT,{
  mrep:id=>{EDIT=0;REPLY=+id;rbar();$('in').focus()},
  med:id=>{const m=mById(id);if(!m||!m.mine)return;REPLY=null;EDIT=+id;rbar();$('in').value=m.body;$('in').focus()},
  mdel:id=>{if(confirm('Удалить сообщение у обоих?'))mrpc('chat_delete',{p_id:+id})},
  mre:id=>rpick(id),
  mrx:v=>{const i=v.indexOf('|');mrpc('chat_react',{p_id:+v.slice(0,i),p_emo:v.slice(i+1)})},
  mcx:()=>{endCompose();$('in').value=''}});
