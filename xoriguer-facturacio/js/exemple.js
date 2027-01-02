// Dades d'exemple per provar l'app sense haver d'escriure res (es poden esborrar a Opcions).
import { D, nouEmissor, nouClient, nouProducte, nouDocument, assignaNumero, avui } from './dades.js';
import { PEU_RGPD } from './importa.js';

export function carregaExemple(llengua = 'ca') {
  const e = nouEmissor({ nom: 'Fleca i Càtering Exemple', nif: 'B12345678', adreca: 'Carrer Major, 12', cp: '43800', poblacio: 'Valls', provincia: 'Tarragona',
    telefon: '977 000 000', email: 'hola@exemple.cat', iban: 'ES12 3456 7890 1234 5678 9012', ivaDefecte: 10, color: '#1F4E79', notes: 'Gràcies per la vostra confiança.' });
  e.peu = (PEU_RGPD[llengua] || PEU_RGPD.ca).replace('{email}', e.email);
  D.emissors.push(e);
  const c1 = nouClient({ nom: 'Ajuntament de Vallmoll', nif: 'P4316200G', adreca: 'Plaça Major, 3', cp: '43144', poblacio: 'Vallmoll', provincia: 'Tarragona', departament: 'Regidoria de Cultura', email: 'cultura@exemple.cat' });
  const c2 = nouClient({ nom: 'Associació de Veïns del Barri', nif: 'G87654321', adreca: 'Carrer de la Cort, 45', cp: '43800', poblacio: 'Valls', provincia: 'Tarragona', email: 'veins@exemple.cat' });
  D.clients.push(c1, c2);
  const ps = [['EV', 'Entrepans variats', 1.5, 10], ['ET', 'Entrepà de truita', 2, 10], ['ETO', 'Entrepà de tonyina', 1.75, 10], ['PD', 'Pastes dolces', 1.5, 10],
    ['AIG', 'Aigua 50 cl', 0.8, 10], ['CAT', 'Servei de càtering (hora)', 25, 21]].map(([ref, nom, preu, iva]) => nouProducte({ ref, nom, preu, iva }));
  D.productes.push(...ps);
  const d0 = avui();
  const dia = (n) => { const [y, m, d] = d0.split('-').map(Number); const x = new Date(y, m - 1, d - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const l = (p, q) => ({ prodId: p.id, ref: p.ref, desc: p.nom, q, preu: p.preu, dte: 0, iva: p.iva });
  const fes = (ext) => { const d = nouDocument({ emissorId: e.id, emissor: { ...e, logo: '' }, idioma: llengua, ...ext }); if (d.estat !== 'esborrany') assignaNumero(d); D.documents.push(d); return d; };
  fes({ clientId: c1.id, client: { ...c1 }, data: dia(40), venciment: dia(10), concepte: 'Festa Major: esmorzar popular', estat: 'cobrada', cobrada: dia(15), linies: [l(ps[0], 120), l(ps[3], 60), l(ps[4], 150)] });
  fes({ clientId: c2.id, client: { ...c2 }, data: dia(12), venciment: dia(-18), concepte: 'Assemblea anual', estat: 'emesa', linies: [l(ps[1], 40), l(ps[2], 40), l(ps[5], 3)] });
  fes({ clientId: c1.id, client: { ...c1 }, data: dia(3), concepte: 'Castanyada', estat: 'esborrany', linies: [l(ps[0], 80)] });
}
