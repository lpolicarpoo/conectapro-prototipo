// Envia os e-mails da fila public.email_outbox pelo Resend.
// Não recebe dados de quem chama: só processa a fila. Precisa dos segredos RESEND_API_KEY e EMAIL_FROM.
// claim_emails reserva as linhas, então duas chamadas ao mesmo tempo nunca enviam o mesmo e-mail.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const APP_URL = 'https://lpolicarpoo.github.io/conectapro-prototipo/';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

Deno.serve(async () => {
  const key = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('EMAIL_FROM');
  if (!key || !from) return Response.json({ ok: true, skipped: true });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: rows, error } = await db.rpc('claim_emails');
  if (error) { console.error('claim_emails', error.message); return Response.json({ ok: false }, { status: 500 }); }
  for (const r of rows ?? []) {
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1b2430;max-width:520px"><p style="font-weight:700;color:#0f7a3d;font-size:18px">ConectaPro</p><p>${esc(r.body)}</p><p><a href="${APP_URL}" style="display:inline-block;background:#0f7a3d;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Abrir o app</a></p><p style="color:#6b7480;font-size:12px">Você recebe este aviso porque tem ou teve um serviço no ConectaPro.</p></div>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': r.id },
      body: JSON.stringify({ from, to: [r.to_email], subject: r.subject, html, text: `${r.body}\n\n${APP_URL}` }),
    });
    await db.from('email_outbox').update(res.ok ? { sent_at: new Date().toISOString(), last_error: null } : { last_error: (await res.text()).slice(0, 300) }).eq('id', r.id);
  }
  return Response.json({ ok: true });
});
