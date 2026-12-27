// Exclui a conta de quem está logado: arquivos, perfil, pedidos, conversas e login. Não dá para desfazer.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const out = (result: string, status = 200) => new Response(JSON.stringify({ result }), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return out('metodo', 405);
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    // só a própria pessoa: o id vem do login conferido aqui, nunca do que foi enviado
    const { data: { user } } = await db.auth.getUser((req.headers.get('Authorization') || '').replace(/^Bearer /, ''));
    if (!user) return out('sem_login', 401);
    const b = await req.json().catch(() => ({}));
    if (b.confirm !== 'EXCLUIR') return out('sem_confirmacao', 400);

    // arquivos primeiro: se falhar, a conta continua e a pessoa pode tentar de novo
    for (let turn = 0; turn < 20; turn++) {
      const { data: files, error } = await db.rpc('account_files', { p_uid: user.id });
      if (error) throw error;
      if (!files.length) break;
      const by: Record<string, string[]> = {};
      for (const f of files) (by[f.bucket] ??= []).push(f.path);
      let gone = 0;
      for (const [bucket, paths] of Object.entries(by)) for (let i = 0; i < paths.length; i += 100) {
        const r = await db.storage.from(bucket).remove(paths.slice(i, i + 100));
        if (r.error) throw r.error;
        gone += r.data.length;
      }
      if (!gone) break; // só restam referências a arquivos que já não existem
    }
    const w = await db.rpc('account_wipe', { p_uid: user.id });
    if (w.error) throw w.error;
    return out('ok');
  } catch (e) {
    console.error('excluir-conta', (e as Error).message);
    return out('erro', 500);
  }
});
