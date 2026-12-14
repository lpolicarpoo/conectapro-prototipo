// Regras da conferência de CNPJ. Sem rede e sem banco, para poder testar.
export const cleanCnpj = (v) => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
export function validCnpj(c) { // aceita também o CNPJ com letras, em uso desde 2026
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const dv = (s) => { let w = 2, t = 0; for (let i = s.length - 1; i >= 0; i--) { t += (s.charCodeAt(i) - 48) * w; w = w === 9 ? 2 : w + 1; } const r = t % 11; return r < 2 ? 0 : 11 - r; };
  const a = dv(c.slice(0, 12));
  return c.slice(12) === `${a}${dv(c.slice(0, 12) + a)}`;
}
export const normName = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();

// CPF completo (11 dígitos) ou mascarado (***123456**). null = o registro não traz CPF.
export function cpfMatches(text, cpf) {
  const full = String(text || '').replace(/[.\-]/g, '').match(/(?:^|\D)(\d{11})(?:\D|$)/);
  if (full) return full[1] === cpf;
  const mask = String(text || '').match(/\*{3}\.?(\d{3})\.?(\d{3})-?\*{2}/);
  if (mask) return mask[1] + mask[2] === cpf.slice(3, 9);
  return null;
}
// d = dados públicos da Receita; me = { role, name, cpf } informados por quem está se cadastrando
export function decide(d, me) {
  if (Number(d.situacao_cadastral) !== 2) return 'inativa';
  const mei = d.opcao_pelo_mei === true;
  if (me.role === 'prestador' && !mei) return 'nao_mei';
  if (me.role === 'empresa' && mei) return 'e_mei';
  const name = normName(me.name);
  if (name.split(' ').length < 2) return 'nome_incompleto';
  const partners = (d.qsa || []).filter((s) => s.nome_socio);
  // com quadro de sócios: precisa ser um deles, no nome e no CPF
  if (partners.length) return partners.some((s) => normName(s.nome_socio) === name && cpfMatches(s.cnpj_cpf_do_socio, me.cpf) === true) ? 'ok' : 'dono_diferente';
  // MEI e empresário individual: a razão social é o nome da pessoa
  return normName(d.razao_social) === name && cpfMatches(d.razao_social, me.cpf) !== false ? 'ok' : 'dono_diferente';
}
