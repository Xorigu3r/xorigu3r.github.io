// Acta inventada amb el mateix format que les de fcf.cat (classes, colors de les icones i ordre), per a les proves.
// Mai dades reals: equips i jugadors inventats.
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pilota = c => `<svg viewBox="0 0 24 24" class="w-[18px] h-[18px]" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" fill="#333333"></circle><circle cx="12" cy="6.5" r="2.8" fill="${c}"></circle><path d="M12 10.5Z" fill="#111111"></path></svg>`;
const ICONA = {
  normal: pilota('#00FF73'), penal: pilota('#82E4FF'), propia: pilota('#F30000'),
  groga: '<div class="w-[12px] h-[16px] bg-[#FFEB3B] border border-gray-400/80 rounded-[2px]" title="Targeta groga"></div>',
  vermella: '<div class="w-[12px] h-[16px] bg-[#F30000] border border-gray-400/80 rounded-[2px]" title="Targeta vermella"></div>',
  entra: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M19 12H5" stroke="#007AFF" stroke-width="3.5"></path></svg>',
  surt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12H19" stroke="#E50011" stroke-width="3.5"></path></svg>',
};
// jugador: [dorsal, 'COGNOMS, NOM', {c: true, ev: [[minut, 'normal'|'penal'|'propia'|'groga'|'vermella'|'entra'|'surt'], ...]}]
const fila = ([d, nom, o = {}]) => `<div class="py-2 px-1 flex items-center justify-between"><div class="flex items-center gap-1.5"><span class="w-5 text-center font-bold text-[#E50011]">${d}</span>`
  + `<div class="min-w-0"><span class="font-bold text-[#181D50]" title="${esc(nom)}">${esc(nom)}</span></div>${o.c ? '<span class="rounded-full">C</span>' : ''}</div>`
  + `<div class="flex items-center gap-1 shrink-0">${(o.ev || []).map(([m, k]) => `<div class="flex items-center gap-1"><span class="text-[11px] font-bold text-gray-500">${m}’</span>${ICONA[k]}</div>`).join('')}</div></div>`;
const bloc = (nom, tit, sup, tec) => `<details open><summary><h3>TITULARS</h3></summary><div><span>${esc(nom)}</span><img alt="${esc(nom)}" src="escut.png"></div>${tit.map(fila).join('')}</details>`
  + `<details open><summary><h3>SUPLENTS</h3></summary>${sup.map(fila).join('')}</details>`
  + `<details open><summary><h3>EQUIP TÈCNIC</h3></summary>${tec.map(([r, n]) => `<div><span>${r}</span><span title="${esc(n)}">${esc(n)}</span></div>`).join('')}</details>`;
export function actaHtml(A) {
  const gols = A.gols.map(([sc, eq, min, d, nom, k]) => `<div class="flex"><span>${sc}</span><div><img alt="${esc(eq)}" src="e.png"></div><span>(${min}')</span><span>${d}</span><div><span title="${esc(nom)}">${esc(nom)}</span></div></div><div>${ICONA[k || 'normal']}</div>`).join('');
  const marcador = `<div><a title="${esc(A.local)}">${esc(A.local)}</a><a>${esc(A.visitant)}</a></div><div><img alt="${esc(A.local)}" src="l.png"><span>${A.res[0]}</span><span>-</span><span>${A.res[1]}</span><img alt="${esc(A.visitant)}" src="v.png"></div><span>FINALITZAT</span>`;
  const cap = `<h1>ACTA DEL PARTIT</h1><div>COMPETICIÓ</div><div>/</div><div>${esc(A.competicio || 'COMPETICIÓ INVENTADA')}</div><div>Jornada ${A.jornada || 1}</div>`
    + `<div>DATA: ${A.data.split('-').reverse().join('.')}</div><div>HORARI: ${A.hora.replace(':', '.')}h</div><div>ESTADI: ${esc(A.estadi || 'CAMP INVENTAT')}</div>`;
  const cos = bloc(A.local, A.titL, A.supL, A.tecL || []) + marcador + `<h3>ÀRBITRES</h3><div>ÀRBITRE INVENTAT</div><h3>GOLS</h3>${gols}` + bloc(A.visitant, A.titV, A.supV, A.tecV || []);
  // com la de la FCF: la pàgina repeteix el contingut (versió d'ordinador i de mòbil)
  return `<!DOCTYPE html><html lang="ca"><head><meta charset="utf-8"><title>Acta: ${esc(A.local)} vs ${esc(A.visitant)} | Federació Catalana de Futbol</title><script>self.__next_f=[];</script><style>.x{}</style></head>`
    + `<body><nav><a>Notícies</a></nav><main>${cap}${cos}<div class="lg:hidden">${cos}</div></main><footer><div>Targetes Grogues</div></footer></body></html>`;
}
