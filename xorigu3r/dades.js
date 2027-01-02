// Catàleg de dades (el número és el mateix que fa servir el camp de dades del Garmin)
// z: 'p' = zones de potència, 'f' = zones de freqüència cardíaca, 'r' = perill del radar
// req: el que ha de tenir l'Edge (gran = prou memòria, radar, canvi, meteo, pot = sensor de potència ANT+)
window.DADES = [
  { id: 0,  k: 'd_vel',      u: 'km/h', dec: 1, mn: 0, mx: 60, g: 'g_vel' },
  { id: 36, k: 'd_vel3',     u: 'km/h', dec: 1, mn: 0, mx: 60, g: 'g_vel', req: 'gran' },
  { id: 37, k: 'd_vel10',    u: 'km/h', dec: 1, mn: 0, mx: 60, g: 'g_vel', req: 'gran' },
  { id: 1,  k: 'd_velmit',   u: 'km/h', dec: 1, mn: 0, mx: 60, g: 'g_vel' },
  { id: 38, k: 'd_velmov',   u: 'km/h', dec: 1, mn: 0, mx: 60, g: 'g_vel', req: 'gran' },
  { id: 2,  k: 'd_velmax',   u: 'km/h', dec: 1, mn: 0, mx: 80, g: 'g_vel' },
  // ritme (1.21.0, per als rellotges): segons per km, s'escriu m:ss
  { id: 100, k: 'd_ritme',    u: '/km', dec: 0, mn: 180, mx: 600, g: 'g_vel', temps: true },
  { id: 101, k: 'd_ritmemit', u: '/km', dec: 0, mn: 180, mx: 600, g: 'g_vel', temps: true },
  { id: 102, k: 'd_ritmev',   u: '/km', dec: 0, mn: 180, mx: 600, g: 'g_vel', temps: true },
  { id: 103, k: 'd_ritmeva',  u: '/km', dec: 0, mn: 180, mx: 600, g: 'g_vel', temps: true },
  { id: 121, k: 'd_ritme30',   u: '/km', dec: 0, mn: 180, mx: 600, g: 'g_vel', temps: true, req: 'gran' },

  { id: 3,  k: 'd_pot',      u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_pot', z: 'p' },
  { id: 4,  k: 'd_pot3',     u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_pot', z: 'p' },
  { id: 5,  k: 'd_pot10',    u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_pot', z: 'p' },
  { id: 39, k: 'd_pot30',    u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_pot', z: 'p', req: 'gran' },
  { id: 6,  k: 'd_potmit',   u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_pot', z: 'p' },
  { id: 7,  k: 'd_potmax',   u: 'W', dec: 0, mn: 0, mx: 1000, g: 'g_pot', z: 'p' },
  { id: 40, k: 'd_np',       u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_pot', z: 'p', req: 'gran' },
  { id: 41, k: 'd_if',       u: '', dec: 2, mn: 0, mx: 1.5, g: 'g_pot', req: 'gran' },
  { id: 42, k: 'd_tss',      u: '', dec: 0, mn: 0, mx: 300, g: 'g_pot', req: 'gran' },
  { id: 43, k: 'd_kj',       u: 'kJ', dec: 0, mn: 0, mx: 3000, g: 'g_pot', req: 'gran' },
  { id: 44, k: 'd_wkg',      u: 'W/kg', dec: 1, mn: 0, mx: 8, g: 'g_pot', req: 'gran' },
  { id: 26, k: 'd_potpct',   u: '%', dec: 0, mn: 0, mx: 160, g: 'g_pot', z: 'p' },
  { id: 24, k: 'd_potzona',  u: '', dec: 0, mn: 1, mx: 7, g: 'g_pot', z: 'p' },
  { id: 45, k: 'd_balanc',   u: '', dec: 0, mn: 0, mx: 1, g: 'g_pot', txt: true, req: 'pot' },
  { id: 46, k: 'd_teff',     u: '%', dec: 0, mn: 0, mx: 100, g: 'g_pot', req: 'pot' },
  { id: 47, k: 'd_suau',     u: '%', dec: 0, mn: 0, mx: 100, g: 'g_pot', req: 'pot' },
  { id: 48, k: 'd_batpot',   u: '%', dec: 0, mn: 0, mx: 100, g: 'g_pot', req: 'pot' },

  { id: 8,  k: 'd_fc',       u: 'ppm', dec: 0, mn: 60, mx: 200, g: 'g_fc', z: 'f' },
  { id: 9,  k: 'd_fcmit',    u: 'ppm', dec: 0, mn: 60, mx: 200, g: 'g_fc', z: 'f' },
  { id: 10, k: 'd_fcmax',    u: 'ppm', dec: 0, mn: 60, mx: 200, g: 'g_fc', z: 'f' },
  { id: 27, k: 'd_fcpct',    u: '%', dec: 0, mn: 40, mx: 100, g: 'g_fc', z: 'f' },
  { id: 49, k: 'd_fcr',      u: '%', dec: 0, mn: 0, mx: 100, g: 'g_fc', req: 'gran' },
  { id: 25, k: 'd_fczona',   u: '', dec: 0, mn: 1, mx: 5, g: 'g_fc', z: 'f' },
  { id: 50, k: 'd_tzona',    u: '', dec: 0, mn: 0, mx: 3600, g: 'g_fc', temps: true, req: 'gran' },
  { id: 131, k: 'd_tz1', u: '', dec: 0, mn: 0, mx: 3600, g: 'g_fc', temps: true, req: 'gran' },
  { id: 132, k: 'd_tz2', u: '', dec: 0, mn: 0, mx: 3600, g: 'g_fc', temps: true, req: 'gran' },
  { id: 133, k: 'd_tz3', u: '', dec: 0, mn: 0, mx: 3600, g: 'g_fc', temps: true, req: 'gran' },
  { id: 134, k: 'd_tz4', u: '', dec: 0, mn: 0, mx: 3600, g: 'g_fc', temps: true, req: 'gran' },
  { id: 135, k: 'd_tz5', u: '', dec: 0, mn: 0, mx: 3600, g: 'g_fc', temps: true, req: 'gran' },
  { id: 136, k: 'd_pz1', u: '%', dec: 0, mn: 0, mx: 100, g: 'g_fc', req: 'gran' },
  { id: 137, k: 'd_pz2', u: '%', dec: 0, mn: 0, mx: 100, g: 'g_fc', req: 'gran' },
  { id: 138, k: 'd_pz3', u: '%', dec: 0, mn: 0, mx: 100, g: 'g_fc', req: 'gran' },
  { id: 139, k: 'd_pz4', u: '%', dec: 0, mn: 0, mx: 100, g: 'g_fc', req: 'gran' },
  { id: 140, k: 'd_pz5', u: '%', dec: 0, mn: 0, mx: 100, g: 'g_fc', req: 'gran' },

  { id: 11, k: 'd_cad',      u: 'rpm', dec: 0, mn: 0, mx: 130, g: 'g_cad' },
  { id: 12, k: 'd_cadmit',   u: 'rpm', dec: 0, mn: 0, mx: 130, g: 'g_cad' },
  { id: 51, k: 'd_cadmax',   u: 'rpm', dec: 0, mn: 0, mx: 160, g: 'g_cad', req: 'gran' },

  { id: 23, k: 'd_marxes',   u: '', dec: 0, mn: 0, mx: 1, g: 'g_canvi', txt: true },
  { id: 52, k: 'd_plat',     u: 'd', dec: 0, mn: 30, mx: 56, g: 'g_canvi', req: 'gran' },
  { id: 53, k: 'd_pinyo',    u: 'd', dec: 0, mn: 10, mx: 36, g: 'g_canvi', req: 'gran' },
  { id: 54, k: 'd_platpos',  u: '', dec: 0, mn: 1, mx: 2, g: 'g_canvi', req: 'gran' },
  { id: 55, k: 'd_pinyopos', u: '', dec: 0, mn: 1, mx: 12, g: 'g_canvi', req: 'gran' },
  { id: 56, k: 'd_batcanvi', u: '%', dec: 0, mn: 0, mx: 100, g: 'g_canvi', req: 'canvi' },
  { id: 57, k: 'd_fallits',  u: '', dec: 0, mn: 0, mx: 10, g: 'g_canvi', req: 'canvi' },

  { id: 58, k: 'd_llumd',    u: '', dec: 0, mn: 0, mx: 1, g: 'g_llums', txt: true, req: 'gran' },
  { id: 59, k: 'd_llumr',    u: '', dec: 0, mn: 0, mx: 1, g: 'g_llums', txt: true, req: 'gran' },
  { id: 60, k: 'd_batllum',  u: '%', dec: 0, mn: 0, mx: 100, g: 'g_llums', req: 'gran' },
  { id: 61, k: 'd_nllums',   u: '', dec: 0, mn: 0, mx: 4, g: 'g_llums', req: 'gran' },

  { id: 62, k: 'd_cotxes',   u: '', dec: 0, mn: 0, mx: 5, g: 'g_radar', req: 'radar' },
  { id: 63, k: 'd_cotxedist', u: 'm', dec: 0, mn: 0, mx: 140, g: 'g_radar', req: 'radar' },
  { id: 64, k: 'd_cotxevel', u: 'km/h', dec: 0, mn: 0, mx: 80, g: 'g_radar', req: 'radar' },
  { id: 65, k: 'd_perill',   u: '', dec: 0, mn: 0, mx: 2, g: 'g_radar', z: 'r', req: 'radar' },

  { id: 66, k: 'd_temp',     u: '°C', dec: 0, mn: -10, mx: 45, g: 'g_temp', req: 'meteo' },
  { id: 67, k: 'd_tempmin',  u: '°C', dec: 0, mn: -10, mx: 45, g: 'g_temp', req: 'meteo' },
  { id: 68, k: 'd_tempmax',  u: '°C', dec: 0, mn: -10, mx: 45, g: 'g_temp', req: 'meteo' },
  { id: 70, k: 'd_msens',    u: '°C', dec: 0, mn: -10, mx: 45, g: 'g_temp', req: 'meteo' },
  { id: 71, k: 'd_vent',     u: 'km/h', dec: 0, mn: 0, mx: 60, g: 'g_temp', req: 'meteo' },
  { id: 72, k: 'd_ventcara', u: 'km/h', dec: 0, mn: -40, mx: 40, g: 'g_temp', req: 'meteo' },
  { id: 73, k: 'd_pluja',    u: '%', dec: 0, mn: 0, mx: 100, g: 'g_temp', req: 'meteo' },
  { id: 74, k: 'd_humitat',  u: '%', dec: 0, mn: 0, mx: 100, g: 'g_temp', req: 'meteo' },
  { id: 75, k: 'd_cel',      u: '', dec: 0, mn: 0, mx: 1, g: 'g_temp', txt: true, req: 'meteo' },
  { id: 76, k: 'd_solsurt',  u: '', dec: 0, mn: 0, mx: 1, g: 'g_temp', txt: true, req: 'gran' },
  { id: 77, k: 'd_solpost',  u: '', dec: 0, mn: 0, mx: 1, g: 'g_temp', txt: true, req: 'gran' },
  { id: 78, k: 'd_finsposta', u: '', dec: 0, mn: 0, mx: 36000, g: 'g_temp', temps: true, req: 'gran' },

  { id: 17, k: 'd_alt',      u: 'm', dec: 0, mn: 0, mx: 3000, g: 'g_alt' },
  { id: 18, k: 'd_desn',     u: 'm', dec: 0, mn: 0, mx: 3000, g: 'g_alt' },
  { id: 19, k: 'd_desnb',    u: 'm', dec: 0, mn: 0, mx: 3000, g: 'g_alt' },
  { id: 20, k: 'd_pend',     u: '%', dec: 1, mn: -10, mx: 20, g: 'g_alt' },
  { id: 79, k: 'd_vam',      u: 'm/h', dec: 0, mn: 0, mx: 1800, g: 'g_alt', req: 'gran' },
  { id: 80, k: 'd_pressio',  u: 'hPa', dec: 0, mn: 950, mx: 1050, g: 'g_alt', req: 'gran' },
  { id: 107, k: 'd_barometre', u: 'hPa', dec: 0, mn: 700, mx: 1050, g: 'g_alt', req: 'gran' },
  { id: 130, k: 'd_velvert',  u: 'm/min', dec: 1, mn: 0, mx: 30, g: 'g_alt', req: 'gran' },

  { id: 13, k: 'd_dist',     u: 'km', dec: 1, mn: 0, mx: 200, g: 'g_rec' },
  { id: 14, k: 'd_temps',    u: '', dec: 0, mn: 0, mx: 14400, g: 'g_rec', temps: true },
  { id: 91, k: 'd_tmov',     u: '', dec: 0, mn: 0, mx: 14400, g: 'g_rec', temps: true, req: 'gran' },
  { id: 92, k: 'd_tatur',    u: '', dec: 0, mn: 0, mx: 3600, g: 'g_rec', temps: true, req: 'gran' },
  { id: 15, k: 'd_tempstot', u: '', dec: 0, mn: 0, mx: 14400, g: 'g_rec', temps: true },
  { id: 16, k: 'd_hora',     u: '', dec: 0, mn: 0, mx: 1, g: 'g_rec', txt: true },
  { id: 93, k: 'd_data',     u: '', dec: 0, mn: 0, mx: 1, g: 'g_rec', txt: true, req: 'gran' },
  { id: 35, k: 'd_cal',      u: 'kcal', dec: 0, mn: 0, mx: 4000, g: 'g_rec' },
  { id: 97, k: 'd_te',       u: '', dec: 1, mn: 0, mx: 5, g: 'g_rec', req: 'gran' },
  // 1.22.0: per a les esferes de rellotge (agulles: hora 0-12, minuts i segons 0-60)
  { id: 109, k: 'd_diasetm',  u: '', dec: 0, mn: 0, mx: 1, g: 'g_rec', txt: true, req: 'gran' },
  { id: 108, k: 'd_passes',   u: '', dec: 0, mn: 0, mx: 10000, g: 'g_rec', req: 'gran' },
  { id: 104, k: 'd_hagulla',  u: '', dec: 1, mn: 0, mx: 12, g: 'g_rec', req: 'gran' },
  { id: 105, k: 'd_magulla',  u: '', dec: 1, mn: 0, mx: 60, g: 'g_rec', req: 'gran' },
  { id: 106, k: 'd_segons',   u: 's', dec: 0, mn: 0, mx: 60, g: 'g_rec', req: 'gran' },

  { id: 34, k: 'd_desti',    u: 'km', dec: 1, mn: 0, mx: 200, g: 'g_nav' },
  { id: 81, k: 'd_tdesti',   u: '', dec: 0, mn: 0, mx: 14400, g: 'g_nav', temps: true, req: 'gran' },
  { id: 82, k: 'd_arribada', u: '', dec: 0, mn: 0, mx: 1, g: 'g_nav', txt: true, req: 'gran' },
  { id: 145, k: 'd_tproper',  u: '', dec: 0, mn: 0, mx: 7200, g: 'g_nav', temps: true, req: 'gran' },
  { id: 146, k: 'd_hproper',  u: '', dec: 0, mn: 0, mx: 1, g: 'g_nav', txt: true, req: 'gran' },
  { id: 83, k: 'd_proper',   u: 'km', dec: 1, mn: 0, mx: 50, g: 'g_nav', req: 'gran' },
  { id: 84, k: 'd_nomproper', u: '', dec: 0, mn: 0, mx: 1, g: 'g_nav', txt: true, req: 'gran' },
  { id: 85, k: 'd_altdesti', u: 'm', dec: 0, mn: 0, mx: 3000, g: 'g_nav', req: 'gran' },
  { id: 86, k: 'd_pujaproper', u: 'm', dec: 0, mn: -500, mx: 1500, g: 'g_nav', req: 'gran' },
  { id: 87, k: 'd_foraruta', u: 'm', dec: 0, mn: 0, mx: 500, g: 'g_nav', req: 'gran' },
  { id: 99, k: 'd_rumbg',    u: '°', dec: 0, mn: 0, mx: 360, g: 'g_nav', req: 'gran' },
  { id: 88, k: 'd_rumb',     u: '', dec: 0, mn: 0, mx: 1, g: 'g_nav', txt: true, req: 'gran' },
  { id: 89, k: 'd_distsort', u: 'km', dec: 1, mn: 0, mx: 100, g: 'g_nav', req: 'gran' },
  { id: 90, k: 'd_dirsort',  u: '', dec: 0, mn: 0, mx: 1, g: 'g_nav', txt: true, req: 'gran' },
  { id: 120, k: 'd_nomdesti', u: '', dec: 0, mn: 0, mx: 1, g: 'g_nav', txt: true, req: 'gran' },

  { id: 28, k: 'd_volta',    u: '', dec: 0, mn: 0, mx: 50, g: 'g_volta' },
  { id: 29, k: 'd_vtemps',   u: '', dec: 0, mn: 0, mx: 3600, g: 'g_volta', temps: true },
  { id: 30, k: 'd_vdist',    u: 'km', dec: 2, mn: 0, mx: 50, g: 'g_volta' },
  { id: 31, k: 'd_vpot',     u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_volta', z: 'p' },
  { id: 32, k: 'd_vfc',      u: 'ppm', dec: 0, mn: 60, mx: 200, g: 'g_volta', z: 'f' },
  { id: 33, k: 'd_vvel',     u: 'km/h', dec: 1, mn: 0, mx: 60, g: 'g_volta' },
  { id: 94, k: 'd_vprevt',   u: '', dec: 0, mn: 0, mx: 3600, g: 'g_volta', temps: true, req: 'gran' },
  { id: 95, k: 'd_vprevd',   u: 'km', dec: 2, mn: 0, mx: 50, g: 'g_volta', req: 'gran' },
  { id: 96, k: 'd_vprevp',   u: 'W', dec: 0, mn: 0, mx: 400, g: 'g_volta', z: 'p', req: 'gran' },

  { id: 21, k: 'd_bat',      u: '%', dec: 0, mn: 0, mx: 100, g: 'g_edge' },
  { id: 98, k: 'd_batdies',  u: 'd', dec: 0, mn: 0, mx: 60, g: 'g_edge', req: 'gran' },
  { id: 22, k: 'd_gps',      u: '', dec: 0, mn: 0, mx: 4, g: 'g_edge' },
  // 1.29.0: icones d'estat (la peça «Valor» les dibuixa; es poden pintar segons el valor)
  { id: 147, k: 'd_bt',       u: '', dec: 0, mn: 0, mx: 1, g: 'g_edge', req: 'gran' },
  { id: 148, k: 'd_msg',      u: '', dec: 0, mn: 0, mx: 20, g: 'g_edge', req: 'gran' },
  { id: 149, k: 'd_gpsic',    u: '', dec: 0, mn: 0, mx: 4, g: 'g_edge', req: 'gran' },

  // 1.23.0: cursa i objectiu (l'objectiu es posa a la configuració del camp: km i minuts)
  { id: 122, k: 'd_eta5',     u: '', dec: 0, mn: 0, mx: 3600, g: 'g_cursa', temps: true, req: 'gran' },
  { id: 123, k: 'd_eta10',    u: '', dec: 0, mn: 0, mx: 7200, g: 'g_cursa', temps: true, req: 'gran' },
  { id: 124, k: 'd_eta21',    u: '', dec: 0, mn: 0, mx: 14400, g: 'g_cursa', temps: true, req: 'gran' },
  { id: 125, k: 'd_eta42',    u: '', dec: 0, mn: 0, mx: 28800, g: 'g_cursa', temps: true, req: 'gran' },
  { id: 126, k: 'd_etaobj',   u: '', dec: 0, mn: 0, mx: 14400, g: 'g_cursa', temps: true, req: 'gran' },
  { id: 127, k: 'd_ritmeobj', u: '/km', dec: 0, mn: 180, mx: 600, g: 'g_cursa', temps: true, req: 'gran' },
  { id: 128, k: 'd_avantatge', u: '', dec: 0, mn: -300, mx: 300, g: 'g_cursa', temps: true, req: 'gran' },
  // esforç i energia
  { id: 144, k: 'd_esforc',   u: '', dec: 0, mn: 0, mx: 300, g: 'g_esforc', req: 'gran' },
  { id: 141, k: 'd_greix',    u: 'kcal', dec: 0, mn: 0, mx: 1500, g: 'g_esforc', req: 'gran' },
  { id: 142, k: 'd_hidrats',  u: 'kcal', dec: 0, mn: 0, mx: 3000, g: 'g_esforc', req: 'gran' },
  { id: 143, k: 'd_pgreix',   u: '%', dec: 0, mn: 0, mx: 100, g: 'g_esforc', req: 'gran' },
  { id: 111, k: 'd_kcalmin',  u: 'kcal/min', dec: 1, mn: 0, mx: 20, g: 'g_esforc', req: 'gran' },
  // salut i dia (del rellotge; molts Edge no en tenen)
  { id: 110, k: 'd_spo2',     u: '%', dec: 0, mn: 80, mx: 100, g: 'g_salut', req: 'gran' },
  { id: 112, k: 'd_resp',     u: '/min', dec: 0, mn: 0, mx: 60, g: 'g_salut', req: 'gran' },
  { id: 113, k: 'd_estres',   u: '', dec: 0, mn: 0, mx: 100, g: 'g_salut', req: 'gran' },
  { id: 114, k: 'd_recup',    u: 'h', dec: 0, mn: 0, mx: 96, g: 'g_salut', req: 'gran' },
  { id: 115, k: 'd_objpasses', u: '', dec: 0, mn: 0, mx: 20000, g: 'g_salut', req: 'gran' },
  { id: 116, k: 'd_pisos',    u: '', dec: 0, mn: 0, mx: 50, g: 'g_salut', req: 'gran' },
  { id: 117, k: 'd_minactius', u: 'min', dec: 0, mn: 0, mx: 300, g: 'g_salut', req: 'gran' },
  { id: 118, k: 'd_kcaldia',  u: 'kcal', dec: 0, mn: 0, mx: 4000, g: 'g_salut', req: 'gran' },
  { id: 119, k: 'd_distdia',  u: 'km', dec: 1, mn: 0, mx: 40, g: 'g_salut', req: 'gran' },
];
window.ICONES = { 147: 1, 148: 1, 149: 1 };
window.DADA = {};
DADES.forEach(d => DADA[d.id] = d);
// la dada es pot fer servir en aquest Edge?
window.dadaPot = (d, dev) => !d.req || !dev || (dev.cap ? dev.cap[d.req] !== false : true);

// Zones (iguals que al camp de dades)
window.ZONES = {
  p: { pct: [55, 75, 90, 105, 120, 150], col: ['#9AA3AE', '#2E8BFF', '#22B14C', '#FFD200', '#FF8A00', '#F0281E', '#B040FF'] },
  f: { pct: [60, 70, 80, 90], col: ['#9AA3AE', '#2E8BFF', '#22B14C', '#FF8A00', '#F0281E'] },
  r: { pct: [0.5, 1.5], col: ['#22B14C', '#FF8A00', '#F0281E'], fix: true },
};

// Valors de mostra que es mouen (per veure el disseny "en marxa")
window.valorsSimulats = function (t, ftp, fcm) {
  const s = Math.sin, v = {};
  v[0] = 29.4 + 7 * s(t / 3.1);
  v[1] = 27.8; v[2] = 58.2;
  const p = ftp * (0.85 + 0.45 * s(t / 2.3) + 0.12 * s(t * 1.7));
  v[3] = Math.max(0, p + 12 * s(t * 3)); v[4] = Math.max(0, p); v[5] = Math.max(0, p * 0.98);
  v[6] = ftp * 0.78; v[7] = ftp * 3.1;
  v[8] = fcm * (0.78 + 0.1 * s(t / 4)); v[9] = fcm * 0.74; v[10] = fcm * 0.95;
  v[11] = 88 + 6 * s(t / 1.5); v[12] = 86;
  v[13] = 42.37 + t / 120; v[14] = 5025 + t; v[15] = 5530 + t;
  v[17] = 812 + 20 * s(t / 9); v[18] = 1236; v[19] = 1180; v[20] = 5.2 + 4.5 * s(t / 5);
  v[21] = 76; v[22] = 4; v[23] = '50-17';
  v[24] = zonaDe('p', v[4] * 100 / ftp) + 1; v[25] = zonaDe('f', v[8] * 100 / fcm) + 1;
  v[26] = v[4] * 100 / ftp; v[27] = v[8] * 100 / fcm;
  v[28] = 3; v[29] = 742 + t; v[30] = 5.91; v[31] = ftp * 0.92; v[32] = fcm * 0.81; v[33] = 28.7;
  v[34] = 18.4; v[35] = 1350;
  v[36] = v[0] - 0.4; v[37] = v[0] - 0.9; v[38] = 29.6;
  v[39] = ftp * (0.85 + 0.2 * s(t / 6)); v[40] = ftp * 0.86; v[41] = 0.86; v[42] = 104; v[43] = 1120; v[44] = v[4] / 72;
  v[45] = '49/51'; v[46] = 78; v[47] = 24; v[48] = 80;
  v[49] = 70 + 8 * s(t / 4); v[50] = 312 + t; v[51] = 124;
  v[52] = 50; v[53] = 17; v[54] = 2; v[55] = 7; v[56] = 80; v[57] = 0;
  v[58] = 'Flaix'; v[59] = 'Auto'; v[60] = 55; v[61] = 2;
  const c = Math.max(0, Math.round(1.5 + 1.5 * s(t / 3)));
  v[62] = c; v[63] = c ? 60 + 40 * s(t / 2) : null; v[64] = c ? 18 : null; v[65] = c ? (c > 2 ? 2 : 1) : 0;
  v[66] = 21.5; v[67] = 14.2; v[68] = 26.8;
  v[69] = 22; v[70] = 23; v[71] = 14; v[72] = 9; v[73] = 10; v[74] = 48; v[75] = 'Sol';
  v[76] = '7:58'; v[77] = '17:21'; v[78] = 9240 - t;
  v[79] = 920 + 80 * s(t / 7); v[80] = 1016;
  v[81] = 2240 - t; v[82] = '19:42'; v[83] = 1.3; v[84] = 'Coll de Rates'; v[85] = 640; v[86] = 212; v[87] = 0; v[88] = 'NE'; v[89] = 23.6; v[90] = 'SO';
  v[91] = 4710 + t; v[92] = 315; v[93] = '25/11';
  v[94] = 1104; v[95] = 9.84; v[96] = ftp * 0.95; v[97] = 3.2; v[98] = 12; v[99] = (40 + 25 * s(t / 6) + 360) % 360;
  v[100] = 312 + 18 * s(t / 3.3); v[101] = 318; v[102] = 306; v[103] = 309;
  // rellotge: l'hora real de l'ordinador (com al Garmin)
  const n = new Date();
  v[104] = n.getHours() % 12 + n.getMinutes() / 60; v[105] = n.getMinutes() + n.getSeconds() / 60; v[106] = n.getSeconds();
  v[107] = 942 + 2 * s(t / 20); v[108] = 8432 + Math.trunc(t / 2);
  v[109] = n.toLocaleDateString(document.documentElement.lang || 'ca', { weekday: 'short' }).replace('.', '');
  v[110] = 97; v[111] = 11.4 + 2 * s(t / 4); v[112] = 38 + 4 * s(t / 5); v[113] = 34; v[114] = 26; v[115] = 10000; v[116] = 7;
  v[117] = 184; v[118] = 2140; v[119] = 14.6; v[120] = 'Coll de Rates';
  v[121] = 315 + 6 * s(t / 9);
  v[122] = 1572; v[123] = 3171; v[124] = 6705; v[125] = 13460 + t; v[126] = 3171; v[127] = 296; v[128] = 42 - Math.trunc(t / 10) % 90;
  v[130] = 15.3 + 1.3 * s(t / 7);
  v[131] = 312; v[132] = 1184; v[133] = 2051; v[134] = 1278; v[135] = 200 + t;
  const tz = v[131] + v[132] + v[133] + v[134] + v[135]; for (let i = 0; i < 5; i++) v[136 + i] = v[131 + i] * 100 / tz;
  v[141] = 402; v[142] = 948 + t / 10; v[143] = 50; v[144] = 138 + t / 20;
  v[145] = 156 - Math.trunc(t) % 150; v[146] = '18:07'; v[147] = 1; v[148] = 3; v[149] = 4;
  return v;
};
window.zonaDe = function (z, pct) { const l = ZONES[z].pct; let i = 0; while (i < l.length && pct >= l[i]) i++; return i; };
