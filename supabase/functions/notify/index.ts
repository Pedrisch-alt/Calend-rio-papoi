// Edge Function "notify": envia push (FCM) para o OUTRO usuário do casal.
// Segredo necessário: FIREBASE_SERVICE_ACCOUNT (JSON da conta de serviço do Firebase).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const b64 = (b: ArrayBuffer | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = ''; bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function fcmAccessToken(sa: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claim}`));
  const jwt = `${head}.${claim}.${b64(sig)}`;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('token FCM: ' + JSON.stringify(j));
  return j.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const auth = req.headers.get('Authorization') ?? '';
    // cliente com a identidade de quem chamou (não depende da chave de serviço)
    const db = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: u, error: ue } = await db.auth.getUser(auth.replace('Bearer ', ''));
    if (!u?.user) return new Response(JSON.stringify({ error: 'não autenticado: ' + (ue?.message ?? '') }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
    const me = u.user.id;
    const { kind } = await req.json();

    const { data: prof } = await db.from('profiles').select('name').eq('id', me).maybeSingle();
    const nome = prof?.name ?? 'Seu amor';
    const msg = kind === 'call'
      ? { title: `${nome} te chamou! 💞`, body: 'Bora pro papoi? 😏' }
      : { title: 'Papoi registrado! 💞', body: `${nome} registrou um papoi.` };

    const { data: toks, error: te } = await db.from('push_tokens').select('token').neq('user_id', me);
    if (te) return new Response(JSON.stringify({ sent: 0, errors: ['erro ao ler celulares: ' + te.message] }), { headers: { ...cors, 'Content-Type': 'application/json' } });
    if (!toks?.length) return new Response(JSON.stringify({ sent: 0, errors: ['o outro usuário ainda não registrou o celular'] }), { headers: { ...cors, 'Content-Type': 'application/json' } });

    const sa = JSON.parse(Deno.env.get('FIREBASE_SERVICE_ACCOUNT')!);
    const access = await fcmAccessToken(sa);
    let sent = 0;
    let stale = 0;
    const errors: string[] = [];
    for (const { token } of toks) {
      const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token, notification: msg, android: { priority: 'HIGH', notification: { channel_id: 'default' } } } }),
      });
      if (r.ok) sent++;
      else {
        const t = await r.text();
        if (r.status === 404 || /UNREGISTERED|NotRegistered/.test(t)) {
          stale++;
          await db.from('push_tokens').delete().eq('token', token); // celular antigo: limpa
        } else errors.push(`FCM ${r.status}: ${t.slice(0, 300)}`);
      }
    }
    if (!sent && stale && !errors.length) errors.push('o celular do outro estava desatualizado e foi limpo. Peça para abrir o app atualizado (logada) e tente de novo.');
    return new Response(JSON.stringify({ sent, errors }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
});
