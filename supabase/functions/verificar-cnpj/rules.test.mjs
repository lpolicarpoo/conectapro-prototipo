// node rules.test.mjs — pessoas e empresas fictícias
import { decide, validCnpj, cleanCnpj } from './rules.js';
const cpf = '52998224725', P = { role: 'prestador', name: 'Pedro da Conceição', cpf }, E = { ...P, role: 'empresa' };
const mei = { situacao_cadastral: 2, opcao_pelo_mei: true, razao_social: '12.345.678 PEDRO DA CONCEICAO', qsa: [] };
const ltda = { situacao_cadastral: 2, opcao_pelo_mei: false, razao_social: 'TINTAS LTDA', qsa: [{ nome_socio: 'ANA LIMA', cnpj_cpf_do_socio: '***111222**' }, { nome_socio: 'PEDRO DA CONCEICAO', cnpj_cpf_do_socio: '***982247**' }] };
const t = [
  ['MEI do próprio Pedro', decide(mei, P), 'ok'],
  ['MEI formato antigo com CPF', decide({ ...mei, razao_social: 'PEDRO DA CONCEICAO 52998224725' }, P), 'ok'],
  ['MEI de outra pessoa', decide({ ...mei, razao_social: '12.345.678 ANA LIMA' }, P), 'dono_diferente'],
  ['homônimo com outro CPF', decide({ ...mei, razao_social: 'PEDRO DA CONCEICAO 11144477735' }, P), 'dono_diferente'],
  ['MEI baixada', decide({ ...mei, situacao_cadastral: 8 }, P), 'inativa'],
  ['prestador com LTDA', decide(ltda, P), 'nao_mei'],
  ['empresa com MEI', decide(mei, E), 'e_mei'],
  ['sócio da LTDA', decide(ltda, E), 'ok'],
  ['não é sócio', decide(ltda, { ...E, name: 'Carlos Souza' }), 'dono_diferente'],
  ['nome de sócio, CPF de outro', decide(ltda, { ...E, name: 'Ana Lima' }), 'dono_diferente'],
  ['só o primeiro nome', decide(mei, { ...P, name: 'Pedro' }), 'nome_incompleto'],
  ['CNPJ válido', validCnpj(cleanCnpj('00.000.000/0001-91')), true],
  ['CNPJ com letras', validCnpj(cleanCnpj('12.ABC.345/01DE-35')), true],
  ['CNPJ com dígito errado', validCnpj('00000000000192'), false],
];
let bad = 0; for (const [n, got, want] of t) { if (got !== want) bad++; console.log(got === want ? 'OK   ' : 'FALHA', n, got); }
process.exit(bad ? 1 : 0);
