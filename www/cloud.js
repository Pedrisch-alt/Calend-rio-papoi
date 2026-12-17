/* Camada de nuvem (Supabase): login por usuário, sync em tempo real e comentários.
   Só ativa quando window.PAPOI_CLOUD estiver definido (app instalado). Carregar DEPOIS do script principal. */
(function(){
if(!window.PAPOI_CLOUD||!window.supabase)return;
const SB_URL='https://vugpxwgjmkgydaqnmbsh.supabase.co';
const SB_KEY='sb_publishable_e0ZrATsxRIZkI064igyBNQ_OqijnkAc';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storage:window.localStorage}});
let me=null,names={},avatars={},colors={},comments={},channel=null;
const BLUE='#2F80ED',PURPLE='#7B61FF';
const colorOf=id=>colors[id]||(/rafael/i.test(names[id]||'')?BLUE:PURPLE);
const q=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const toEntry=r=>({id:r.id,day:r.day,time:Number(r.time),period:r.period,dur:r.dur||0,rating:r.rating||0,moods:r.moods||[],note:r.note||'',by:r.created_by});
const toRow=e=>({id:e.id,day:e.day,time:e.time,period:e.period,dur:e.dur||null,rating:e.rating||null,moods:e.moods||[],note:e.note||null});
const nameOf=id=>names[id]||'—';
window.authorOf=e=>e.by?{name:names[e.by]||'—',mine:!!me&&e.by===me.id,color:colorOf(e.by),avatar:avatars[e.by]||null}:null;
function status(t){const s=$('st');if(s)s.textContent=/^sincroniz/.test(t)?'✓':t}
function toast(m){let t=document.getElementById('cl-toast');if(!t){t=el('div');t.id='cl-toast';t.style.cssText='position:fixed;left:10px;right:10px;bottom:80px;z-index:99;background:#b3261e;color:#fff;border-radius:12px;padding:10px 14px;font-size:13px;word-break:break-word';document.body.appendChild(t)}t.textContent=m;t.style.display='';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',9000)}

/* ---- tela de login ---- */
const ov=el('div');ov.style.cssText='position:fixed;inset:0;z-index:50;background:var(--bg,#fff);display:none;align-items:center;justify-content:center;padding:24px;overflow:hidden';
const IN='width:100%;padding:14px;border:1px solid var(--line);border-radius:14px;font:inherit;background:var(--inp,#fff);color:var(--text);box-sizing:border-box';
ov.innerHTML='<div style="position:absolute;top:-90px;right:-80px;width:240px;height:240px;border-radius:50%;background:var(--soft)"></div><div style="position:absolute;bottom:-100px;left:-90px;width:260px;height:260px;border-radius:50%;background:var(--ylw,#FFF3CC)"></div>'+
 '<form id="lg" style="position:relative;width:100%;max-width:340px;text-align:center"><img alt="" src="mn.jpg" style="width:120px;height:120px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 7px var(--yel,#FFF0B8),0 10px 26px var(--shadow)"><h1 style="color:var(--p);margin:18px 0 4px;font-size:34px">Papoi</h1><p style="color:var(--muted);margin:0 0 22px">Oiii meu amor, já tá querendo papoi</p>'+
 '<label style="display:block;text-align:left;font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--muted);margin-bottom:5px">E-MAIL</label><input id="lg-e" type="email" autocomplete="email" placeholder="seu@email.com" required style="'+IN+';margin-bottom:14px">'+
 '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px"><label style="font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--muted)">SENHA</label><a id="lg-f" href="#" style="font-size:12px;color:var(--p);font-weight:700;text-decoration:none">Esqueci a senha</a></div>'+
 '<div style="position:relative;margin-bottom:16px"><input id="lg-p" type="password" autocomplete="current-password" placeholder="••••••••" required style="'+IN+';padding-right:48px"><button type="button" id="lg-eye" aria-label="Mostrar senha" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:20px;padding:6px 10px;cursor:pointer">👁</button></div>'+
 '<button style="width:100%;border:0;border-radius:16px;background:var(--p);color:#fff;padding:16px;font-weight:800;font-size:17px;font-family:inherit;cursor:pointer;box-shadow:0 8px 20px var(--shadow)">Entrar →</button><div id="lg-m" style="color:#d33;margin-top:12px;min-height:20px;font-size:14px"></div></form>';
document.body.appendChild(ov);
q('#lg-eye').onclick=()=>{const i=q('#lg-p');i.type=i.type==='password'?'text':'password'};
q('#lg-f').onclick=e=>{e.preventDefault();q('#lg-m').style.color='var(--muted)';q('#lg-m').textContent='Para redefinir a senha, peça pro Rafael (Supabase > Authentication > Users).'};
q('#lg').onsubmit=async ev=>{
  ev.preventDefault();q('#lg-m').textContent='Entrando…';
  const {error}=await sb.auth.signInWithPassword({email:q('#lg-e').value.trim(),password:q('#lg-p').value});
  q('#lg-m').style.color='#d33';q('#lg-m').textContent=error?'E-mail ou senha incorretos':'';
};


function askName(def){
  return new Promise(res=>{
    const d=el('div');d.style.cssText='position:fixed;inset:0;z-index:60;background:var(--bg,#fff);display:flex;align-items:center;justify-content:center;padding:24px';
    d.innerHTML='<form style="width:100%;max-width:320px;text-align:center"><h2 style="color:var(--p);margin:0 0 6px">Como você quer ser chamado(a)?</h2><p style="color:var(--muted);margin:0 0 18px">Esse nome aparece nos seus comentários.</p><input id="nm" required maxlength="20" style="width:100%;padding:13px;border:1px solid var(--line);border-radius:12px;font:inherit;margin-bottom:12px;background:var(--inp,#fff);color:var(--text)"><button style="width:100%;border:0;border-radius:14px;background:var(--p);color:#fff;padding:14px;font-weight:800;font-size:16px;font-family:inherit;cursor:pointer">Continuar</button></form>';
    document.body.appendChild(d);d.querySelector('#nm').value=def;
    d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=d.querySelector('#nm').value.trim()||def;d.remove();res(v)};
  });
}


/* ---- perfil: foto e apelido ---- */
const pb=$('pbtn');
function refreshProfileBtn(){
  if(!me)return;
  pb.innerHTML='';
  if(avatars[me.id]){const i=document.createElement('img');i.src=avatars[me.id];pb.appendChild(i)}
  else pb.textContent=(names[me.id]||'?').trim().charAt(0).toUpperCase()||'👤';
  pb.style.borderColor=colorOf(me.id);
  const h=$('hname');if(h)h.textContent=names[me.id]||'Papoi';
}
function shrink(file){
  return new Promise((res,rej)=>{
    const img=new Image(),u=URL.createObjectURL(file);
    img.onload=()=>{const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
      const m=Math.min(img.width,img.height),sx=(img.width-m)/2,sy=(img.height-m)/2;x.drawImage(img,sx,sy,m,m,0,0,S,S);
      URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.8))};
    img.onerror=rej;img.src=u;
  });
}
pb.onclick=()=>{
  if(!me)return;
  let pic=avatars[me.id]||null;
  const d=el('div');d.style.cssText='position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end';
  d.innerHTML='<div style="background:var(--card,#fff);width:100%;border-radius:24px 24px 0 0;padding:22px 22px calc(26px + env(safe-area-inset-bottom));text-align:center"><h3 style="margin:0 0 14px">Meu perfil</h3><div id="pf-av" style="width:96px;height:96px;border-radius:50%;margin:0 auto 10px;background:var(--soft);color:var(--p);display:flex;align-items:center;justify-content:center;font-size:40px;overflow:hidden"></div><button id="pf-pick" class="chip" style="margin-bottom:14px">📷 Trocar foto</button><input id="pf-file" type="file" accept="image/*" style="display:none"><input id="pf-nm" maxlength="20" placeholder="Apelido" style="width:100%;padding:13px;border:1px solid var(--line);border-radius:12px;font:inherit;margin-bottom:12px;background:var(--inp,#fff);color:var(--text)"><button id="pf-ok" style="width:100%;border:0;border-radius:14px;background:var(--p);color:#fff;padding:14px;font-weight:800;font-size:16px;font-family:inherit;cursor:pointer">Salvar</button><button id="pf-x" style="margin-top:8px;border:0;background:none;color:var(--muted);font:inherit;cursor:pointer">Cancelar</button><div style="border-top:1px solid var(--line);margin-top:12px;padding-top:12px"><button id="pf-out" style="width:100%;border:1px solid var(--p);border-radius:14px;background:none;color:var(--p);padding:12px;font-weight:800;font-size:15px;font-family:inherit;cursor:pointer">Sair da conta</button></div></div>';
  document.body.appendChild(d);
  const av=d.querySelector('#pf-av'),show=()=>{av.innerHTML='';if(pic){const i=document.createElement('img');i.src=pic;i.style.cssText='width:100%;height:100%;object-fit:cover';av.appendChild(i)}else av.textContent='👤'};
  show();d.querySelector('#pf-nm').value=names[me.id]||'';
  d.querySelector('#pf-pick').onclick=()=>d.querySelector('#pf-file').click();
  d.querySelector('#pf-file').onchange=async e=>{const f=e.target.files[0];if(f){try{pic=await shrink(f);show()}catch(_){toast('Não consegui ler a imagem')}}};
  d.querySelector('#pf-x').onclick=()=>d.remove();
  d.querySelector('#pf-out').onclick=()=>{d.remove();sb.auth.signOut()};
  d.onclick=ev=>{if(ev.target===d)d.remove()};
  d.querySelector('#pf-ok').onclick=async()=>{
    const nm=d.querySelector('#pf-nm').value.trim()||names[me.id]||'Eu';
    const row={id:me.id,name:nm,avatar:pic};
    let r=await sb.from('profiles').upsert(row);
    if(r.error&&/avatar/.test(r.error.message)){toast('Falta ativar fotos no Supabase (rode o SQL perfil.sql). O apelido foi salvo.');r=await sb.from('profiles').upsert({id:me.id,name:nm})}
    else if(r.error)toast('Erro ao salvar perfil: '+r.error.message);
    d.remove();loadAll();
  };
};

/* ---- notificações ---- */
async function saveToken(){
  if(!me||!window.PAPOI_PUSH_TOKEN)return;
  const r=await sb.from('push_tokens').upsert({token:window.PAPOI_PUSH_TOKEN,user_id:me.id,updated_at:new Date().toISOString()});
  if(r.error)toast('Erro ao registrar notificações: '+r.error.message);
  else await sb.from('push_tokens').delete().eq('user_id',me.id).neq('token',window.PAPOI_PUSH_TOKEN); // remove instalações antigas
}
addEventListener('papoi-token',saveToken);
async function notify(kind){
  const r=await sb.functions.invoke('notify',{body:{kind}});
  if(r.error){toast('Erro ao notificar: '+(r.error.message||r.error));return null}
  if(r.data&&r.data.error)toast('Erro ao notificar: '+r.data.error);
  else if(r.data&&r.data.errors&&r.data.errors.length)toast('Notificação não enviada: '+r.data.errors.join(' | '));
  return r.data;
}
const callBtn=q('#call');
if(callBtn){
  callBtn.addEventListener('pointerdown',()=>{if(typeof playPapoi==='function')playPapoi();window.__pc=Date.now()});
  callBtn.onclick=async()=>{
    if(Date.now()-(window.__pc||0)>800&&typeof playPapoi==='function')playPapoi();
    callBtn.disabled=true;const d=await notify('call');callBtn.disabled=false;
    const f=$('flash');f.textContent=d&&d.sent?'Chamado enviado! 💌':(d?'Não consegui enviar (veja o aviso vermelho)':'');
    f.classList.add('on');setTimeout(()=>f.classList.remove('on'),3500);
  };
}

/* ---- dados ---- */
async function loadAll(){
  const [p,c,pr]=await Promise.all([
    sb.from('papois').select('*').order('time'),
    sb.from('comments').select('*').order('created_at'),
    sb.from('profiles').select('*')]);
  if(p.error){toast('Erro ao carregar: '+p.error.message);return}
  entries=p.data.map(toEntry);
  const mv=await sb.from('movies').select('*').order('created_at');
  if(mv.error){if(!window.__mvw){window.__mvw=1;toast('Filmes: falta rodar o filmes.sql no Supabase ('+mv.error.message+')')}}
  else{movies=mv.data.map(r=>({id:r.id,title:r.title,watched:!!r.watched,at:new Date(r.created_at).getTime(),by:r.created_by}));if(typeof renderMovies==='function')renderMovies()}
  names={};avatars={};colors={};(pr.data||[]).forEach(x=>{names[x.id]=x.name;if(x.avatar)avatars[x.id]=x.avatar;if(x.color)colors[x.id]=x.color});refreshProfileBtn();
  comments={};(c.data||[]).forEach(x=>(comments[x.papoi_id]=comments[x.papoi_id]||[]).push(x));
  render();
}
async function start(session){
  me=session.user;window.__me=me.id;ov.style.display='none';if(callBtn)callBtn.style.display='flex';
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
  const mrow=m=>({id:m.id,title:m.title,watched:!!m.watched});
  mvBackend={
    add:m=>{movies.push(m);renderMovies();sb.from('movies').insert(mrow(m)).then(r=>{if(r.error)toast('Erro ao salvar filme: '+r.error.message)})},
    upd:m=>{movies=movies.map(x=>x.id===m.id?m:x);renderMovies();sb.from('movies').update({watched:!!m.watched,title:m.title}).eq('id',m.id).then(r=>{if(r.error)toast('Erro ao salvar filme: '+r.error.message)})},
    del:id=>{movies=movies.filter(x=>x.id!==id);renderMovies();sb.from('movies').delete().eq('id',id).then(r=>{if(r.error)toast('Erro ao apagar filme: '+r.error.message)})}
  };
  saveToken();
  await loadAll();status('sincronizado ☁️');
  if(channel)sb.removeChannel(channel);
  channel=sb.channel('papoi').on('postgres_changes',{event:'*',schema:'public'},()=>loadAll()).subscribe();
}
function stop(){
  me=null;window.__me=null;entries=[];movies=[];renderMovies();render();if(callBtn)callBtn.style.display='none';const h=$('hname');if(h)h.textContent='Papoi';pb.textContent='Foto';const st=$('st');if(st)st.textContent='';ov.style.display='flex';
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
