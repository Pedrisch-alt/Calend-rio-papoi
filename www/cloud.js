/* Camada de nuvem (Supabase): login por usuário, sync em tempo real e comentários.
   Só ativa quando window.PAPOI_CLOUD estiver definido (app instalado). Carregar DEPOIS do script principal. */
(function(){
if(!window.PAPOI_CLOUD||!window.supabase)return;
const SB_URL='https://vugpxwgjmkgydaqnmbsh.supabase.co';
const SB_KEY='sb_publishable_e0ZrATsxRIZkI064igyBNQ_OqijnkAc';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storage:window.localStorage}});
let me=null,names={},comments={},channel=null;
const q=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const toEntry=r=>({id:r.id,day:r.day,time:Number(r.time),period:r.period,dur:r.dur||0,rating:r.rating||0,moods:r.moods||[],note:r.note||'',by:r.created_by});
const toRow=e=>({id:e.id,day:e.day,time:e.time,period:e.period,dur:e.dur||null,rating:e.rating||null,moods:e.moods||[],note:e.note||null});
const nameOf=id=>names[id]||'—';
window.authorOf=e=>e.by?{name:names[e.by]||'—',mine:!!me&&e.by===me.id}:null;
function status(t){const s=$('st');if(s)s.textContent=t}
function toast(m){let t=document.getElementById('cl-toast');if(!t){t=el('div');t.id='cl-toast';t.style.cssText='position:fixed;left:10px;right:10px;bottom:80px;z-index:99;background:#b3261e;color:#fff;border-radius:12px;padding:10px 14px;font-size:13px;word-break:break-word';document.body.appendChild(t)}t.textContent=m;t.style.display='';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',9000)}

/* ---- tela de login ---- */
const ov=el('div');ov.style.cssText='position:fixed;inset:0;z-index:50;background:var(--bg,#fff);display:none;align-items:center;justify-content:center;padding:24px';
ov.innerHTML='<form id="lg" style="width:100%;max-width:320px;text-align:center"><h1 style="color:var(--p);margin:0 0 6px">Papoi 💞</h1><p style="color:var(--muted);margin:0 0 22px">Entre com seu e-mail</p>'+
 '<input id="lg-e" type="email" autocomplete="email" placeholder="E-mail" required style="width:100%;padding:13px;border:1px solid var(--soft);border-radius:12px;font:inherit;margin-bottom:10px;background:var(--inp,#fff);color:var(--text)">'+
 '<input id="lg-p" type="password" autocomplete="current-password" placeholder="Senha" required style="width:100%;padding:13px;border:1px solid var(--soft);border-radius:12px;font:inherit;margin-bottom:12px;background:var(--inp,#fff);color:var(--text)">'+
 '<button style="width:100%;border:0;border-radius:14px;background:var(--p);color:#fff;padding:14px;font:800 16px inherit;cursor:pointer">Entrar</button><div id="lg-m" style="color:#d33;margin-top:12px;min-height:20px;font-size:14px"></div></form>';
document.body.appendChild(ov);
q('#lg').onsubmit=async ev=>{
  ev.preventDefault();q('#lg-m').textContent='Entrando…';
  const {error}=await sb.auth.signInWithPassword({email:q('#lg-e').value.trim(),password:q('#lg-p').value});
  q('#lg-m').textContent=error?'E-mail ou senha incorretos':'';
};


function askName(def){
  return new Promise(res=>{
    const d=el('div');d.style.cssText='position:fixed;inset:0;z-index:60;background:var(--bg,#fff);display:flex;align-items:center;justify-content:center;padding:24px';
    d.innerHTML='<form style="width:100%;max-width:320px;text-align:center"><h2 style="color:var(--p);margin:0 0 6px">Como você quer ser chamado(a)?</h2><p style="color:var(--muted);margin:0 0 18px">Esse nome aparece nos seus comentários.</p><input id="nm" required maxlength="20" style="width:100%;padding:13px;border:1px solid var(--soft);border-radius:12px;font:inherit;margin-bottom:12px;background:var(--inp,#fff);color:var(--text)"><button style="width:100%;border:0;border-radius:14px;background:var(--p);color:#fff;padding:14px;font:800 16px inherit;cursor:pointer">Continuar</button></form>';
    document.body.appendChild(d);d.querySelector('#nm').value=def;
    d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=d.querySelector('#nm').value.trim()||def;d.remove();res(v)};
  });
}

/* ---- notificações ---- */
async function saveToken(){
  if(!me||!window.PAPOI_PUSH_TOKEN)return;
  const r=await sb.from('push_tokens').upsert({token:window.PAPOI_PUSH_TOKEN,user_id:me.id,updated_at:new Date().toISOString()});
  if(r.error)toast('Erro ao registrar notificações: '+r.error.message);
}
addEventListener('papoi-token',saveToken);
async function notify(kind){
  const r=await sb.functions.invoke('notify',{body:{kind}});
  if(r.error){toast('Erro ao notificar: '+(r.error.message||r.error));return null}
  return r.data;
}
const callBtn=q('#call');
if(callBtn){
  callBtn.onclick=async()=>{
    callBtn.disabled=true;const d=await notify('call');callBtn.disabled=false;
    const f=$('flash');f.textContent=d&&d.sent?'Chamado enviado! 💌':(d?'Chamado enviado, mas o outro ainda não ativou as notificações':'');
    f.classList.add('on');setTimeout(()=>f.classList.remove('on'),3500);
  };
}

/* ---- sair ---- */
const out=el('button',null,'sair');out.style.cssText='position:fixed;bottom:calc(env(safe-area-inset-bottom) + 70px);right:10px;z-index:3;border:0;background:none;color:var(--muted);font-size:11px;text-decoration:underline;display:none';
out.onclick=()=>sb.auth.signOut();document.body.appendChild(out);

/* ---- dados ---- */
async function loadAll(){
  const [p,c,pr]=await Promise.all([
    sb.from('papois').select('*').order('time'),
    sb.from('comments').select('*').order('created_at'),
    sb.from('profiles').select('*')]);
  if(p.error){toast('Erro ao carregar: '+p.error.message);return}
  entries=p.data.map(toEntry);
  names={};(pr.data||[]).forEach(x=>names[x.id]=x.name);
  comments={};(c.data||[]).forEach(x=>(comments[x.papoi_id]=comments[x.papoi_id]||[]).push(x));
  render();
}
async function start(session){
  me=session.user;ov.style.display='none';out.style.display='';if(callBtn)callBtn.style.display='';
  const NK='papoi:name:'+me.id;
  const pr=await sb.from('profiles').select('name').eq('id',me.id).maybeSingle();
  if(pr.error)toast('Erro ao ler perfil: '+pr.error.message);
  let nm=pr.data&&pr.data.name&&pr.data.name!=='Eu'?pr.data.name:null;
  if(!nm&&pr.error){try{nm=localStorage.getItem(NK)}catch(_){}}
  if(!nm&&!pr.error){
    nm=await askName(me.email.split('@')[0]);
    const up=await sb.from('profiles').upsert({id:me.id,name:nm});
    if(up.error)toast('Erro ao salvar nome: '+up.error.message);
  }
  if(nm){try{localStorage.setItem(NK,nm)}catch(_){}}
  backend={
    add:e=>{entries.push(e);render();sb.from('papois').insert(toRow(e)).then(r=>{if(r.error){toast('Erro ao salvar: '+r.error.message)}else if(!e.noNotify&&Date.now()-e.time<60000)notify('registered')})},
    upd:e=>{entries=entries.map(x=>x.id===e.id?e:x);render();sb.from('papois').update(toRow(e)).eq('id',e.id).then(r=>{if(r.error)toast('Erro ao salvar: '+r.error.message)})},
    del:id=>{entries=entries.filter(x=>x.id!==id);render();sb.from('papois').delete().eq('id',id).then(r=>{if(r.error)toast('Erro ao apagar: '+r.error.message)})}
  };
  // envia registros antigos guardados só neste aparelho (uma vez)
  try{const old=lsLoad();if(old.length){await sb.from('papois').upsert(old.map(toRow));localStorage.removeItem(LS)}}catch(_){}
  saveToken();
  await loadAll();status('sincronizado ☁️');
  if(channel)sb.removeChannel(channel);
  channel=sb.channel('papoi').on('postgres_changes',{event:'*',schema:'public'},()=>loadAll()).subscribe();
}
function stop(){
  me=null;entries=[];render();out.style.display='none';if(callBtn)callBtn.style.display='none';ov.style.display='flex';
  if(channel){sb.removeChannel(channel);channel=null}
}
sb.auth.onAuthStateChange((ev,session)=>{if(session)start(session);else stop()});
sb.auth.getSession().then(({data})=>{if(!data.session)ov.style.display='flex'});
addEventListener('online',()=>{if(me)loadAll()});

/* ---- comentários no editor de cada registro ---- */
const baseEditor=editor;
editor=function(e){
  const box=baseEditor(e);
  const sec=el('div','lab','Comentários');box.appendChild(sec);
  (comments[e.id]||[]).forEach(c=>{
    const mine=me&&c.author_id===me.id;
    const row=el('div');row.style.cssText='margin:6px 0;padding:8px 12px;border-radius:12px;background:'+(mine?'var(--soft)':'transparent')+';border:1px solid var(--soft);text-align:left';
    const h=el('div',null,nameOf(c.author_id)+' · '+new Date(c.created_at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}));
    h.style.cssText='font-size:11px;color:var(--muted);margin-bottom:2px';
    row.append(h,el('div',null,c.body));
    if(mine){const x=el('button',null,'apagar');x.style.cssText='border:0;background:none;color:var(--muted);font-size:11px;padding:0;cursor:pointer;text-decoration:underline';
      x.onclick=async()=>{await sb.from('comments').delete().eq('id',c.id);loadAll()};row.appendChild(x)}
    box.appendChild(row);
  });
  const ta=document.createElement('textarea');ta.placeholder='Escreva um comentário…';ta.style.marginTop='6px';
  const b=el('button','chip on','Comentar');b.style.marginTop='8px';
  b.onclick=async()=>{
    const t=ta.value.trim();if(!t)return;b.disabled=true;
    const r=await sb.from('comments').insert({papoi_id:e.id,body:t});
    b.disabled=false;if(r.error){toast('Erro ao comentar: '+r.error.message);return}
    ta.value='';loadAll();
  };
  box.append(ta,b);
  return box;
};
})();
