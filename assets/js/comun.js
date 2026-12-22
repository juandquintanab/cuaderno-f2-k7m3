/* comun.js: ayudas compartidas y el cálculo del mapa del ER.
   Lo usan la página principal y el explorador. El mapa se calcula desde data/modelo.json,
   así que una tabla nueva en ese archivo aparece sola, sin tocar el código. */
(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // Texto con `código`: los nombres de tablas y campos van entre acentos graves.
  const rico = (s) => esc(s).replace(/&#96;|`([^`]+)`/g, (m, c) => (c ? `<code>${c}</code>` : '`'));
  const plano = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const TONOS = [1, 2, 3, 4]; // el orden de los tonos de cada banda

  async function json(ruta) {
    const r = await fetch(ruta, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`No se pudo leer ${ruta}`);
    return r.json();
  }

  function preparar(m) {
    m.ent = new Map(m.entidades.map((e) => [e.nombre, e]));
    m.mod = new Map(m.modulos.map((x) => [x.id, x]));
    m.ban = new Map(m.bandas.map((b, i) => [b.id, Object.assign(b, { tono: TONOS[i % 4] })]));
    m.relaciones.forEach((r, i) => {
      r.i = i;
      const a = m.ent.get(r.de), b = m.ent.get(r.a);
      r.puente = a.fase !== b.fase;
      r.fase = r.puente ? 'Entre fases' : `Fase ${a.fase}`;
    });
    m.bandaDe = (e) => m.ban.get(m.mod.get(e.modulo).banda);
    return m;
  }

  const ANCHO = 216, CAB = 40, FILA = 22;

  // Ordena las tablas de un módulo en columnas: a la izquierda las que otras usan, a la derecha las que apuntan.
  function columnas(tablas, rels, alto) {
    const set = new Set(tablas.map((t) => t.nombre));
    const padres = new Map(tablas.map((t) => [t.nombre, []]));
    rels.forEach((r) => { if (set.has(r.de) && set.has(r.a) && r.de !== r.a) padres.get(r.de).push(r.a); });
    const nivel = new Map();
    const ver = (n, pila) => {
      if (nivel.has(n)) return nivel.get(n);
      if (pila.has(n)) return 0;
      pila.add(n);
      const ps = padres.get(n);
      const v = ps.length ? 1 + Math.max(...ps.map((p) => ver(p, pila))) : 0;
      pila.delete(n); nivel.set(n, v); return v;
    };
    tablas.forEach((t) => ver(t.nombre, new Set()));
    // Un catálogo sin padres se acerca a quien lo usa.
    tablas.forEach((t) => {
      if (padres.get(t.nombre).length) return;
      const hijos = tablas.filter((h) => padres.get(h.nombre).includes(t.nombre));
      if (hijos.length) nivel.set(t.nombre, Math.min(...hijos.map((h) => nivel.get(h.nombre))) - 1);
    });
    const cols = [];
    tablas.forEach((t) => (cols[nivel.get(t.nombre)] ??= []).push(t));
    const pos = new Map();
    const salida = [];
    cols.filter(Boolean).forEach((c) => {
      const peso = (t) => { const ps = padres.get(t.nombre).filter((p) => pos.has(p)); return ps.length ? ps.reduce((s, p) => s + pos.get(p), 0) / ps.length : 0; };
      c.sort((a, b) => peso(a) - peso(b));
      let acc = 0, act = [];
      c.forEach((t) => {
        const h = alto(t);
        if (act.length && acc + h > columnas.max) { salida.push(act); act = []; acc = 0; }
        pos.set(t.nombre, acc); acc += h; act.push(t);
      });
      salida.push(act);
    });
    return salida;
  }

  function mapa(m, completa) {
    const alto = (e) => (completa ? CAB + e.campos.length * FILA + 8 : CAB);
    const GX = 60, GY = completa ? 28 : 30, PAD = 22, TIT = 58;
    columnas.max = completa ? 1250 : 590;
    const cajas = new Map(), marcos = [], bandas = [];
    let y = 0, W = 0;
    m.bandas.forEach((b) => {
      const fila = m.modulos.filter((x) => x.banda === b.id).map((mo) => {
        const cols = columnas(m.entidades.filter((e) => e.modulo === mo.id), m.relaciones, (e) => alto(e) + GY);
        const hs = cols.map((c) => c.reduce((s, e) => s + alto(e) + GY, -GY));
        return { mo, cols, hs, w: PAD * 2 + cols.length * ANCHO + (cols.length - 1) * GX, h: TIT + Math.max(...hs) + PAD };
      });
      const h = Math.max(...fila.map((f) => f.h));
      bandas.push({ b, y, h: h + 96, fila, w: fila.reduce((s, f) => s + f.w, 0) });
      W = Math.max(W, bandas.at(-1).w + (fila.length + 1) * 40);
      y += h + 96 + 22;
    });
    bandas.forEach((B) => {
      const g = (W - B.w) / (B.fila.length + 1);
      let x = g;
      B.fila.forEach((f) => {
        const my = B.y + 68;
        marcos.push({ mo: f.mo, b: B.b, x, y: my, w: f.w, h: f.h });
        f.cols.forEach((c, i) => {
          let cy = my + TIT;
          c.forEach((e) => { cajas.set(e.nombre, { e, b: B.b, x: x + PAD + i * (ANCHO + GX), y: cy, w: ANCHO, h: alto(e) }); cy += alto(e) + GY; });
        });
        x += f.w + g;
      });
      B.w = W; B.x = 0;
    });
    return { W, H: y - 22, bandas, marcos, cajas, completa };
  }

  // El camino de una relación: sale del campo y llega a la llave, con esquinas redondeadas.
  function camino(M, r) {
    const a = M.cajas.get(r.de), b = M.cajas.get(r.a);
    const fila = (c, campo) => {
      if (!M.completa) return c.y + c.h / 2;
      return c.y + CAB + Math.max(0, c.e.campos.findIndex((f) => f.nombre === campo)) * FILA + FILA / 2 + 2;
    };
    const y1 = fila(a, r.campo), y2 = fila(b, b.e.campos[0].nombre);
    if (a === b) { const x = a.x + a.w, d = 20; return { d: `M${x} ${y1 + (M.completa ? 0 : 7)}h${d}V${y2 - (M.completa ? 0 : 7)}h${-d}`, y1: y1 + (M.completa ? 0 : 7), y2: y2 - (M.completa ? 0 : 7), x1: x, x2: x, s1: 1, s2: 1 }; }
    let s1, s2, x1, x2, mx;
    const off = 14 + (r.i % 5) * 6;
    if (b.x > a.x + a.w) { s1 = 1; s2 = -1; x1 = a.x + a.w; x2 = b.x; mx = x2 - off; }
    else if (b.x + b.w < a.x) { s1 = -1; s2 = 1; x1 = a.x; x2 = b.x + b.w; mx = x1 - off; }
    else { s1 = s2 = -1; x1 = a.x; x2 = b.x; mx = Math.min(x1, x2) - off; }
    const R = Math.min(8, Math.abs(y2 - y1) / 2, Math.abs(mx - x1), Math.abs(x2 - mx)), v = Math.sign(y2 - y1) || 1, h1 = Math.sign(mx - x1), h2 = Math.sign(x2 - mx);
    return { d: `M${x1} ${y1}H${mx - h1 * R}Q${mx} ${y1} ${mx} ${y1 + v * R}V${y2 - v * R}Q${mx} ${y2} ${mx + h2 * R} ${y2}H${x2}`, x1, y1, x2, y2, s1, s2 };
  }

  // Una versión chica del mapa, para la portada.
  function miniatura(m) {
    const M = mapa(m, false);
    const s = [];
    M.bandas.forEach((B) => s.push(`<g data-banda="${B.b.id}"><rect x="0" y="${B.y}" width="${M.W}" height="${B.h}" rx="14" fill="var(--lav-${B.b.tono})" stroke="var(--tono-${B.b.tono})" stroke-width="3"/>`
      + `<text x="26" y="${B.y + 45}" font-size="34" font-weight="700" fill="var(--navy-900)">${esc(B.b.nombre)}</text>`
      + M.marcos.filter((f) => f.b === B.b).map((f) => `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="10" fill="var(--white)"/><text x="${f.x + 22}" y="${f.y + 38}" font-size="26" font-weight="700" fill="var(--navy-900)">${esc(f.mo.nombre)}</text>`).join('') + '</g>'));
    s.push('<g fill="none" stroke="var(--slate-400)" stroke-width="2">' + m.relaciones.filter((r) => m.ent.get(r.de).modulo === m.ent.get(r.a).modulo).map((r) => `<path d="${camino(M, r).d}"/>`).join('') + '</g>');
    M.cajas.forEach((c) => s.push(`<g data-de="${c.b.id}"><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="7" fill="var(--white)" stroke="var(--tono-${c.b.tono})" stroke-width="2.5"/><text x="${c.x + 12}" y="${c.y + 26}" font-size="${c.e.nombre.length > 22 ? 14 : 17}" font-weight="600" fill="var(--navy-900)">${esc(c.e.nombre)}</text></g>`));
    return { M, svg: s.join('') };
  }

  window.ND = { esc, rico, plano, json, preparar, mapa, camino, miniatura, ANCHO, CAB, FILA };
})();
