import { createClient } from 'jsr:@supabase/supabase-js@2';
import { cleanCnpj, decide, validCnpj } from './rules.js';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (result: string, extra = {}) => new Response(JSON.stringify({ result, ...extra }), { headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return new Response('', { status: 405, headers: cors });
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    // a função confere o login por conta própria
    const { data: { user } } = await db.auth.getUser((req.headers.get('Authorization') || '').replace(/^Bearer /, ''));
    if (!user) return new Response(JSON.stringify({ result: 'sem_login' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });

    const b = await req.json().catch(() => ({}));
    const cnpj = cleanCnpj(b.cnpj), cpf = String(b.cpf || '').replace(/\D/g, ''), name = String(b.name || '').trim().slice(0, 120);
    if (!validCnpj(cnpj)) return out('invalido');
    const { data: prof } = await db.from('profiles').select('role').eq('id', user.id).single();
    const pre = await db.rpc('company_precheck', { p_uid: user.id, p_cpf: cpf, p_cnpj: cnpj });
    if (pre.error) throw pre.error;
    if (pre.data !== 'ok') return out(pre.data);

    // consulta pública da Receita: só o CNPJ é enviado
    const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'cnpj-check/1.0' } });
    if (r.status === 404) return out('nao_encontrado');
    if (!r.ok) { console.error('consulta cnpj', r.status); return out('indisponivel'); }
    const d = await r.json();
    const result = decide(d, { role: prof!.role, name, cpf });
    if (result !== 'ok') return out(result);

    const saved = await db.rpc('company_save', { p_uid: user.id, p: {
      kind: prof!.role, cnpj, razao_social: d.razao_social, nome_fantasia: d.nome_fantasia || null, natureza: d.natureza_juridica || null, atividade: d.cnae_fiscal_descricao || null,
      abertura: d.data_inicio_atividade || null, municipio: d.municipio || null, uf: d.uf || null, is_mei: d.opcao_pelo_mei === true, owner_name: name } });
    if (saved.error) throw saved.error;
    return out(saved.data);
  } catch (e) {
    console.error('verificar-cnpj', (e as Error).message);
    return out('indisponivel');
  }
});
