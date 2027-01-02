// Xoriguer Galeria — graella virtual de fotos: només hi ha al DOM les files que es veuen (va ràpid amb desenes de milers de fotos).
// Agrupa per dia o per mes, pessic (o Ctrl + roda) per canviar el nombre de columnes, barra lateral per anar ràpid a una data,
// mantenir premut per seleccionar i arrossegar per seleccionar-ne moltes.
import * as PL from './plataforma.js';
import { ic, esc, textDia, textMes, textMesAny, inicDia, inicMes, durada, T_ } from './util.js';

const GAP = 2;
const ALT_CAP = { dia: 46, mes: 56 };
const ARA = () => performance.now();

export class Graella {
  /**
   * contenidor: element amb scroll (.desplaca).  opts: {cap: HTML o element per sobre la graella, cols, agrupa: 'auto'|'dia'|'mes'|'cap',
   * onObre(i), onCols(n), sel: {actiu, keys:Set}, onSel(), esFav(k), buit: HTML}
   */
  constructor(contenidor, items, opts) {
    this.el = contenidor;
    this.o = opts;
    this.items = items;
    this.cols = opts.cols || 4;
    this.files = [];
    this.grups = [];
    this.vius = new Map();
    this.W = 0;
    this.el.innerHTML = '';
    this.capEl = document.createElement('div');
    this.capEl.className = 'graella-cap';
    if (opts.cap) { if (typeof opts.cap === 'string') this.capEl.innerHTML = opts.cap; else this.capEl.appendChild(opts.cap); }
    this.llenc = document.createElement('div');
    this.llenc.className = 'llenc';
    this.el.append(this.capEl, this.llenc);
    this.rapid = document.createElement('div');
    this.rapid.className = 'rapid';
    this.rapid.innerHTML = '<div class="rapid-maneta"><div class="rapid-bombolla"></div></div>';
    this.el.parentElement.appendChild(this.rapid);
    this.maneta = this.rapid.firstChild;
    this.bombolla = this.maneta.firstChild;
    this._pendent = false;
    this._onScroll = () => { this.pinta(); this.mostraRapid(); };
    this.el.addEventListener('scroll', this._onScroll, { passive: true });
    this.ro = new ResizeObserver(() => { if (this.el.clientWidth && Math.abs(this.el.clientWidth - this.W) > 1) this.disposa(true); });
    this.ro.observe(this.el);
    this.events();
    this.disposa();
  }

  destrueix() {
    this.ro.disconnect();
    this.el.removeEventListener('scroll', this._onScroll);
    this.rapid.remove();
    for (const f of this._treu || []) f();
  }

  agrupacio() {
    const a = this.o.agrupa || 'auto';
    if (a !== 'auto') return a;
    return this.cols <= 5 ? 'dia' : 'mes';   // segons les columnes triades (no les efectives)
  }

  /** Torna a calcular la disposició. mantenir: conserva la foto que hi ha a dalt. */
  disposa(mantenir) {
    const ancora = mantenir ? this.ancora() : null;
    this.W = this.el.clientWidth || this.el.parentElement.clientWidth || 360;
    // les columnes triades són per a un mòbil dret (~420 px); en horitzontal o en una pantalla ampla se n'hi posen més
    const cols = this.colsEf = Math.max(this.cols, Math.min(14, Math.round(this.cols * this.W / 420)));
    this.cel = (this.W - GAP * (cols - 1)) / cols;
    const ag = this.agrupacio();
    const files = [], grups = [];
    let y = 0;
    const its = this.items;
    if (ag === 'cap') {
      for (let i = 0; i < its.length; i += cols) { files.push({ y, h: this.cel + GAP, a: i, z: Math.min(its.length, i + cols), g: -1 }); y += this.cel + GAP; }
    } else {
      const clau = ag === 'dia' ? inicDia : inicMes;
      let i = 0;
      while (i < its.length) {
        const k = clau(its[i].d);
        let j = i + 1;
        while (j < its.length && clau(its[j].d) === k) j++;
        const g = grups.length;
        grups.push({ a: i, z: j, t: k, ag });
        files.push({ y, h: ALT_CAP[ag], cap: true, g });
        y += ALT_CAP[ag];
        for (let x = i; x < j; x += cols) { files.push({ y, h: this.cel + GAP, a: x, z: Math.min(j, x + cols), g }); y += this.cel + GAP; }
        i = j;
      }
    }
    this.files = files;
    this.grups = grups;
    this.alt = y;
    this.llenc.style.height = y + 'px';
    this.px = this.cel * (devicePixelRatio || 1) <= 300 ? 256 : 512;
    for (const e of this.vius.values()) e.remove();
    this.vius.clear();
    if (!its.length && this.o.buit) this.llenc.innerHTML = this.o.buit; else if (!its.length) this.llenc.innerHTML = '';
    if (ancora) this.vesA(ancora.k, ancora.dy);
    this.pinta(true);
  }

  posa(items, mantenir = true) {
    this.items = items;
    this.llenc.innerHTML = '';
    this.disposa(mantenir);
  }

  ancora() {
    const top = this.el.scrollTop - this.llenc.offsetTop;
    const f = this.files[this.filaA(Math.max(0, top))];
    if (!f) return null;
    const i = f.cap ? this.grups[f.g].a : f.a;
    const it = this.items[i];
    return it ? { k: it.k, dy: this.yDe(i) - top } : null;
  }

  yDe(i) {
    // posició de l'element i dins del llenç
    let lo = 0, hi = this.files.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      const f = this.files[m];
      const a = f.cap ? this.grups[f.g].a : f.a;
      if (a <= i) lo = m; else hi = m - 1;
    }
    const f = this.files[lo];
    return f ? f.y : 0;
  }

  vesA(k, dy = 0) {
    const i = this.items.findIndex((x) => x.k === k);
    if (i < 0) return;
    this.el.scrollTop = this.llenc.offsetTop + this.yDe(i) - dy;
  }

  /** Fa que l'element i es vegi (en tornar del visor). */
  mostra(i) {
    const y = this.llenc.offsetTop + this.yDe(i);
    const h = this.el.clientHeight;
    if (y < this.el.scrollTop + 40 + (this.o.dalt?.() || 0) || y + this.cel > this.el.scrollTop + h - 80) this.el.scrollTop = y - h / 3;
  }

  rectDe(i) {
    const cel = this.llenc.querySelector(`.cel[data-i="${i}"]`);
    return cel ? cel.getBoundingClientRect() : null;
  }

  filaA(y) {
    let lo = 0, hi = this.files.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (this.files[m].y <= y) lo = m; else hi = m - 1;
    }
    return lo;
  }

  pinta(forca) {
    if (!this.files.length) return;
    const off = this.llenc.offsetTop;
    const top = this.el.scrollTop - off, h = this.el.clientHeight || innerHeight;
    const marge = h * 0.8;
    const a = this.filaA(Math.max(0, top - marge));
    let z = a;
    while (z < this.files.length - 1 && this.files[z + 1].y < top + h + marge) z++;
    for (const [i, e] of this.vius) if (i < a || i > z) { e.remove(); this.vius.delete(i); }
    const frag = document.createDocumentFragment();
    for (let i = a; i <= z; i++) {
      if (this.vius.has(i)) continue;
      const e = this.creaFila(this.files[i]);
      this.vius.set(i, e);
      frag.appendChild(e);
    }
    if (frag.childNodes.length) this.llenc.appendChild(frag);
    if (forca) this.marcaSel();
  }

  creaFila(f) {
    const e = document.createElement('div');
    e.style.transform = `translateY(${f.y}px)`;
    if (f.cap) {
      const g = this.grups[f.g];
      e.className = 'cap-grup' + (g.ag === 'mes' ? ' mes' : '');
      e.style.height = f.h + 'px';
      const n = g.z - g.a;
      const text = g.ag === 'mes' ? textMes(g.t) : textDia(g.t);
      e.innerHTML = `<span class="t">${esc(text)}${g.ag === 'mes' ? `<small>${n.toLocaleString()}</small>` : ''}</span><button class="tria-grup" data-g="${f.g}" title="${esc(T_('Selecciona-les totes'))}"></button>`;
      return e;
    }
    e.className = 'fila';
    e.style.height = this.cel + 'px';
    const s = this.cel + 'px';
    let h = '';
    const fav = this.o.esFav;
    for (let i = f.a; i < f.z; i++) {
      const it = this.items[i];
      h += `<div class="cel" data-i="${i}" style="width:${s};height:${s}"><img decoding="async" alt="" draggable="false" src="${esc(PL.mini(it, this.px))}">` +
        (it.t === 'v' ? `<span class="durada">${it.du ? durada(it.du) : ''}${ic('play')}</span>` : '') +
        (fav && fav(it.k) ? ic('cor-ple', 'fav') : '') + '<i class="marca-sel"></i></div>';
    }
    e.innerHTML = h;
    // sense onload/onerror en línia (CSP): els escoltadors es posen aquí
    for (const img of e.querySelectorAll('.cel > img')) {
      img.addEventListener('load', () => img.classList.add('ok'), { once: true });
      img.addEventListener('error', () => img.parentNode?.classList.add('err'), { once: true });
    }
    if (this.o.sel?.actiu) for (const c of e.children) c.classList.toggle('sel', this.o.sel.keys.has(this.items[+c.dataset.i].k));
    return e;
  }

  /** Torna a pintar les files visibles (preferides, canvis petits). */
  refresca() {
    for (const e of this.vius.values()) e.remove();
    this.vius.clear();
    this.pinta(true);
  }

  marcaSel() {
    const sel = this.o.sel;
    for (const c of this.llenc.querySelectorAll('.cel')) c.classList.toggle('sel', !!(sel?.actiu && sel.keys.has(this.items[+c.dataset.i]?.k)));
    for (const b of this.llenc.querySelectorAll('.tria-grup')) {
      const g = this.grups[+b.dataset.g];
      let tots = !!sel?.actiu;
      if (tots) for (let i = g.a; i < g.z; i++) if (!sel.keys.has(this.items[i].k)) { tots = false; break; }
      b.classList.toggle('on', tots);
    }
  }

  // ---------------- barra de desplaçament ràpid ----------------
  mostraRapid() {
    const max = this.el.scrollHeight - this.el.clientHeight;
    if (max < this.el.clientHeight * 2.5 || !this.grups.length && this.items.length < 200) return;
    const d = this.o.daltMin?.() || 0;
    this.rapid.style.top = this.el.offsetTop + d + 'px';
    this.rapid.style.bottom = 'auto';
    this.rapid.style.height = this.el.clientHeight - d + 'px';
    const h = this.el.clientHeight - d - 60;
    if (!this.arrossegant) this.maneta.style.top = (10 + (this.el.scrollTop / max) * (h - 36)) + 'px';
    this.rapid.classList.add('visible');
    clearTimeout(this._tRapid);
    this._tRapid = setTimeout(() => { if (!this.arrossegant) this.rapid.classList.remove('visible'); }, 1500);
  }

  textA(scrollTop) {
    const f = this.files[this.filaA(Math.max(0, scrollTop - this.llenc.offsetTop))];
    if (!f) return '';
    const i = f.cap ? this.grups[f.g].a : f.a;
    return this.items[i] ? textMesAny(this.items[i].d) : '';
  }

  // ---------------- gestos ----------------
  events() {
    const treu = [];
    const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); treu.push(() => el.removeEventListener(ev, fn, o)); };
    this._treu = treu;
    const sel = () => this.o.sel;

    // clic: obrir o (des)seleccionar
    on(this.llenc, 'click', (e) => {
      if (this._suprimeixClic && ARA() - this._suprimeixClic < 600) return;
      const b = e.target.closest('.tria-grup');
      if (b) { this.triaGrup(+b.dataset.g); return; }
      const c = e.target.closest('.cel');
      if (!c) return;
      const i = +c.dataset.i;
      if (sel()?.actiu) this.commuta(i);
      else this.o.onObre?.(i);
    });

    // mantenir premut -> seleccionar; després, arrossegar per seleccionar un interval
    let tPrem = 0, x0 = 0, y0 = 0, ancora = -1, darrer = -1, arrossegaSel = false, base = null, autoDesp = 0;
    const celA = (x, y) => {
      const el = document.elementFromPoint(x, y)?.closest?.('.cel');
      return el && this.llenc.contains(el) ? +el.dataset.i : -1;
    };
    const aplicaInterval = (i) => {
      if (i < 0 || i === darrer) return;
      darrer = i;
      const s = sel();
      const [a, z] = ancora <= i ? [ancora, i] : [i, ancora];
      s.keys = new Set(base);
      for (let k = a; k <= z; k++) s.keys.add(this.items[k].k);
      this.marcaSel();
      this.o.onSel?.();
    };
    const premut = (x, y) => {
      const i = celA(x, y);
      if (i < 0) return;
      navigator.vibrate?.(18);
      const s = sel();
      if (!s.actiu) { s.actiu = true; s.keys = new Set(); }
      base = new Set(s.keys);
      base.delete(this.items[i].k);
      ancora = i; darrer = -1; arrossegaSel = true;
      aplicaInterval(i);
      this._suprimeixClic = ARA();
    };
    let dits = 0, dist0 = 0, colsInici = 0;
    const distancia = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    on(this.el, 'touchstart', (e) => {
      dits = e.touches.length;
      if (dits === 2) {
        clearTimeout(tPrem);
        dist0 = distancia(e.touches);
        colsInici = this.cols;
        this._centre = { x: (e.touches[0].clientX + e.touches[1].clientX) / 2, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        return;
      }
      if (dits !== 1 || !e.target.closest('.cel')) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      clearTimeout(tPrem);
      tPrem = setTimeout(() => premut(x0, y0), 420);
    }, { passive: true });
    on(this.el, 'touchmove', (e) => {
      if (e.touches.length === 2 && dist0) {
        e.preventDefault();
        const r = distancia(e.touches) / dist0;
        const nou = Math.max(2, Math.min(8, Math.round(colsInici / r)));
        if (nou !== this.cols) this.canviaCols(nou, this._centre);
        return;
      }
      const t = e.touches[0];
      if (arrossegaSel) {
        e.preventDefault();
        aplicaInterval(celA(t.clientX, t.clientY));
        const r = this.el.getBoundingClientRect();
        autoDesp = t.clientY < r.top + 60 + (this.o.dalt?.() || 0) ? -1 : t.clientY > r.bottom - 60 ? 1 : 0;
        this._ultimTouch = t;
        if (autoDesp && !this._rafDesp) {
          const pas = () => {
            if (!autoDesp || !arrossegaSel) { this._rafDesp = 0; return; }
            this.el.scrollTop += autoDesp * 14;
            aplicaInterval(celA(this._ultimTouch.clientX, this._ultimTouch.clientY));
            this._rafDesp = requestAnimationFrame(pas);
          };
          this._rafDesp = requestAnimationFrame(pas);
        }
        return;
      }
      if (Math.abs(t.clientX - x0) > 10 || Math.abs(t.clientY - y0) > 10) clearTimeout(tPrem);
    }, { passive: false });
    const acaba = (e) => {
      clearTimeout(tPrem);
      if (e.touches && e.touches.length) return;
      if (dist0) { dist0 = 0; this.o.onCols?.(this.cols); }
      if (arrossegaSel) { arrossegaSel = false; autoDesp = 0; this._suprimeixClic = ARA(); }
    };
    on(this.el, 'touchend', acaba, { passive: true });
    on(this.el, 'touchcancel', acaba, { passive: true });
    // si l'app passa a segon pla a mig gest (compartir per Gmail, una trucada...), Android no sempre envia la fi del toc:
    // sense això la selecció per arrossegament o el pessic es podien quedar «enganxats» i la graella no responia
    this._reinicia = () => {
      clearTimeout(tPrem);
      arrossegaSel = false; autoDesp = 0; dist0 = 0; dits = 0;
      if (this._rafDesp) { cancelAnimationFrame(this._rafDesp); this._rafDesp = 0; }
      this.arrossegant = false;
      this.rapid.classList.remove('arrossega');
    };
    on(document, 'visibilitychange', () => { if (document.hidden) this._reinicia(); });
    on(window, 'blur', () => this._reinicia());
    on(window, 'mouseup', () => { if (arrossegaSel) this._reinicia(); });
    on(this.el, 'contextmenu', (e) => {
      if (!e.target.closest('.cel')) return;
      e.preventDefault();
      if (!('ontouchstart' in window) || !matchMedia('(pointer: coarse)').matches) {
        // ratolí: clic dret = seleccionar
        const i = +e.target.closest('.cel').dataset.i;
        const s = sel();
        if (!s.actiu) { s.actiu = true; s.keys = new Set(); }
        this.commuta(i);
      }
    });
    // ratolí: mantenir premut també selecciona; Maj + clic = interval
    on(this.llenc, 'mousedown', (e) => {
      if (e.button !== 0 || matchMedia('(pointer: coarse)').matches) return;
      const c = e.target.closest('.cel');
      if (!c) return;
      if (e.shiftKey && sel()?.actiu && this._darrerClic != null) {
        const i = +c.dataset.i, a = Math.min(i, this._darrerClic), z = Math.max(i, this._darrerClic);
        for (let k = a; k <= z; k++) sel().keys.add(this.items[k].k);
        this.marcaSel(); this.o.onSel?.(); this._suprimeixClic = ARA();
        return;
      }
      x0 = e.clientX; y0 = e.clientY;
      tPrem = setTimeout(() => premut(x0, y0), 480);
    });
    on(this.llenc, 'mousemove', (e) => {
      if (arrossegaSel && e.buttons === 1) { aplicaInterval(celA(e.clientX, e.clientY)); return; }
      if (Math.abs(e.clientX - x0) > 6 || Math.abs(e.clientY - y0) > 6) clearTimeout(tPrem);
    });
    on(window, 'mouseup', () => { clearTimeout(tPrem); if (arrossegaSel) { arrossegaSel = false; this._suprimeixClic = ARA(); } });
    // Ctrl + roda: columnes
    on(this.el, 'wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const n = Math.max(2, Math.min(8, this.cols + (e.deltaY > 0 ? 1 : -1)));
      if (n !== this.cols) { this.canviaCols(n, { x: e.clientX, y: e.clientY }); this.o.onCols?.(n); }
    }, { passive: false });

    // barra ràpida
    on(this.maneta, 'pointerdown', (e) => {
      e.preventDefault();
      this.maneta.setPointerCapture(e.pointerId);
      this.arrossegant = true;
      this.rapid.classList.add('arrossega', 'visible');
    });
    on(this.maneta, 'pointermove', (e) => {
      if (!this.arrossegant) return;
      const r = this.el.getBoundingClientRect();
      const d = this.o.daltMin?.() || 0;
      const h = this.el.clientHeight - d - 60;
      const y = Math.max(10, Math.min(h - 26, e.clientY - r.top - d - 23));
      this.maneta.style.top = y + 'px';
      const max = this.el.scrollHeight - this.el.clientHeight;
      this.el.scrollTop = ((y - 10) / (h - 36)) * max;
      this.bombolla.textContent = this.textA(this.el.scrollTop);
    });
    const deixa = () => {
      if (!this.arrossegant) return;
      this.arrossegant = false;
      this.rapid.classList.remove('arrossega');
      this.mostraRapid();
    };
    on(this.maneta, 'pointerup', deixa);
    on(this.maneta, 'pointercancel', deixa);
  }

  canviaCols(n, centre) {
    // manté la foto que hi ha sota els dits
    let k = null, dy = 0;
    if (centre) {
      const el = document.elementFromPoint(centre.x, centre.y)?.closest?.('.cel');
      if (el) { k = this.items[+el.dataset.i]?.k; dy = el.getBoundingClientRect().top - this.el.getBoundingClientRect().top; }
    }
    this.cols = n;
    this.disposa(!k);
    if (k) this.vesA(k, dy);
    this.pinta(true);
  }

  commuta(i) {
    const s = this.o.sel, k = this.items[i].k;
    if (s.keys.has(k)) s.keys.delete(k); else s.keys.add(k);
    this._darrerClic = i;
    this.marcaSel();
    this.o.onSel?.();
  }

  triaGrup(g) {
    const s = this.o.sel, gr = this.grups[g];
    let tots = true;
    for (let i = gr.a; i < gr.z; i++) if (!s.keys.has(this.items[i].k)) { tots = false; break; }
    for (let i = gr.a; i < gr.z; i++) { if (tots) s.keys.delete(this.items[i].k); else s.keys.add(this.items[i].k); }
    this.marcaSel();
    this.o.onSel?.();
  }
}
