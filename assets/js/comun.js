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

  const ANCHO = 224, CAB = 40, FILA = 23, GX = 88;

  // Ordena las tablas en columnas: a la izquierda las que otras usan, a la derecha las que apuntan a ellas.
  function columnas(tablas, rels, alto, max) {
    const set = new Set(tablas.map((t) => t.nombre));
    const padres = new Map(tablas.map((t) => [t.nombre, []])), hijos = new Map(tablas.map((t) => [t.nombre, []]));
    rels.forEach((r) => { if (set.has(r.de) && set.has(r.a) && r.de !== r.a) { padres.get(r.de).push(r.a); hijos.get(r.a).push(r.de); } });
    const nivel = new Map();
    const ver = (n, pila) => {
      if (nivel.has(n)) return nivel.get(n);
      if (pila.has(n)) return 0;
      pila.add(n);
      const ps = padres.get(n), v = ps.length ? 1 + Math.max(...ps.map((p) => ver(p, pila))) : 0;
      pila.delete(n); nivel.set(n, v); return v;
    };
    tablas.forEach((t) => ver(t.nombre, new Set()));
    // Un catálogo sin padres se acerca a quien lo usa.
    tablas.forEach((t) => { const h = hijos.get(t.nombre); if (!padres.get(t.nombre).length && h.length) nivel.set(t.nombre, Math.min(...h.map((x) => nivel.get(x))) - 1); });
    const porNivel = [];
    tablas.forEach((t) => (porNivel[nivel.get(t.nombre)] ??= []).push(t));
    const cols = porNivel.filter(Boolean), y = new Map();
    const medir = () => cols.forEach((c) => { const H = c.reduce((s, t) => s + alto(t), 0); let a = -H / 2; c.forEach((t) => { y.set(t.nombre, a + alto(t) / 2); a += alto(t); }); });
    medir();
    // Varias pasadas acercan cada tabla a sus vecinas, para cruzar menos líneas.
    for (let i = 0; i < 8; i++) {
      (i % 2 ? [...cols].reverse() : cols).forEach((c) => {
        const peso = new Map(c.map((t) => { const v = (i % 2 ? hijos : padres).get(t.nombre).map((n) => y.get(n)); return [t, v.length ? v.reduce((s, n) => s + n, 0) / v.length : y.get(t.nombre)]; }));
        c.sort((m, n) => peso.get(m) - peso.get(n)); medir();
      });
    }
    // Una columna muy alta se parte en dos.
    return cols.flatMap((c) => { const out = []; let act = [], acc = 0; c.forEach((t) => { if (act.length && acc + alto(t) > max) { out.push(act); act = []; acc = 0; } act.push(t); acc += alto(t); }); out.push(act); return out; });
  }

  const altoDe = (e, completa) => (e.fuera ? CAB : completa ? CAB + e.campos.length * FILA + 8 : CAB);
  const redonda = (p) => {
    p = p.filter((q, i) => !i || Math.abs(q[0] - p[i - 1][0]) > .5 || Math.abs(q[1] - p[i - 1][1]) > .5);
    let d = `M${p[0]}`;
    for (let i = 1; i < p.length - 1; i++) {
      const [u, v, w] = [p[i - 1], p[i], p[i + 1]], l1 = Math.hypot(u[0] - v[0], u[1] - v[1]), l2 = Math.hypot(w[0] - v[0], w[1] - v[1]), r = Math.min(8, l1 / 2, l2 / 2);
      d += `L${v[0] + (u[0] - v[0]) * r / l1} ${v[1] + (u[1] - v[1]) * r / l1}Q${v} ${v[0] + (w[0] - v[0]) * r / l2} ${v[1] + (w[1] - v[1]) * r / l2}`;
    }
    return d + `L${p.at(-1)}`;
  };
  const fila = (c, campo, completa) => (!completa || c.e.fuera ? c.y + c.h / 2 : c.y + CAB + Math.max(0, c.e.campos.findIndex((f) => f.nombre === campo)) * FILA + FILA / 2 + 3);

  // Traza las relaciones entre columnas. Las líneas van por los pasillos y por los huecos entre tablas, nunca por encima de una tabla.
  // Las que llegan a una misma tabla comparten tronco, así se leen como un solo camino.
  function rutas(cols, rels, completa, borde) {
    const en = new Map(); cols.forEach((c, i) => c.forEach((k) => en.set(k.e.nombre, [k, i])));
    const troncos = new Map(), huecos = new Map();
    const carril = (g, clave) => { const m = troncos.get(g) || troncos.set(g, new Map()).get(g); if (!m.has(clave)) m.set(clave, m.size); return m.get(clave); };
    const izq = (g) => (g < cols.length ? cols[g][0].x : cols[g - 1][0].x + ANCHO + GX);
    const X = (g, clave) => izq(g) - 20 - (carril(g, clave) % 7) * 8;
    const res = new Map();
    rels.filter((r) => en.has(r.de) && en.has(r.a)).sort((r, q) => Math.abs(en.get(r.de)[1] - en.get(r.a)[1]) - Math.abs(en.get(q.de)[1] - en.get(q.a)[1])).forEach((r) => {
      const [a, ca] = en.get(r.de), [b, cb] = en.get(r.a), y1 = fila(a, r.campo, completa), y2 = fila(b, b.e.campos?.[0]?.nombre, completa);
      if (a === b) { const x = a.x + a.w, d = 18; return res.set(r.i, { d: redonda([[x, y1 + (completa ? 0 : 9)], [x + d, y1 + (completa ? 0 : 9)], [x + d, y2 - (completa ? 0 : 9)], [x, y2 - (completa ? 0 : 9)]]), x1: x, x2: x, y1: y1 + (completa ? 0 : 9), y2: y2 - (completa ? 0 : 9), s1: 1, s2: 1 }); }
      const s1 = cb > ca ? 1 : -1, s2 = cb === ca ? -1 : -s1, x1 = s1 > 0 ? a.x + a.w : a.x, x2 = s2 > 0 ? b.x + b.w : b.x;
      const g1 = s1 > 0 ? ca + 1 : ca, g2 = s2 > 0 ? cb + 1 : cb;
      let p;
      if (g1 === g2) { const x = X(g1, r.a); p = [[x1, y1], [x, y1], [x, y2], [x2, y2]]; } else {
        const medio = cols.slice(Math.min(g1, g2), Math.max(g1, g2)).flat(), HX = 17;
        const libre = (y) => medio.every((k) => y < k.y - 8 || y > k.y + k.h + 8);
        const cand = [y2, y1, ...medio.flatMap((k) => [k.y - HX, k.y + k.h + HX])].filter((y) => libre(y) && y > borde[0] && y < borde[1]);
        let y = cand.sort((m, n) => Math.abs(m - y1) + Math.abs(m - y2) - Math.abs(n - y1) - Math.abs(n - y2))[0] ?? borde[1] - 12;
        if (y !== y1 && y !== y2) { const k = Math.round(y / 12) + ':' + Math.min(g1, g2), m = huecos.get(k) || huecos.set(k, new Map()).get(k); if (!m.has(r.a)) m.set(r.a, m.size); const n = m.get(r.a); y += (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 6; }
        const xa = X(g1, r.a), xb = X(g2, r.a); p = [[x1, y1], [xa, y1], [xa, y], [xb, y], [xb, y2], [x2, y2]];
      }
      res.set(r.i, { d: redonda(p), x1, y1, x2, y2, s1, s2 });
    });
    return res;
  }

  function mapa(m, completa) {
    const GY = completa ? 34 : 30, PAD = 66, TIT = 58, max = completa ? 760 : 590;
    const cajas = new Map(), marcos = [], bandas = [], dentro = new Map();
    let y = 0, W = 0;
    m.bandas.forEach((b) => {
      const f = m.modulos.filter((x) => x.banda === b.id).map((mo) => {
        const cols = columnas(m.entidades.filter((e) => e.modulo === mo.id), m.relaciones, (e) => altoDe(e, completa) + GY, max);
        const hs = cols.map((c) => c.reduce((s, e) => s + altoDe(e, completa) + GY, -GY));
        return { mo, cols, w: PAD * 2 + cols.length * ANCHO + (cols.length - 1) * GX, h: TIT + Math.max(...hs) + 34 };
      });
      const h = Math.max(...f.map((k) => k.h));
      bandas.push({ b, y, h: h + 96, fila: f, w: f.reduce((s, k) => s + k.w, 0) });
      W = Math.max(W, bandas.at(-1).w + (f.length + 1) * 40);
      y += h + 96 + 22;
    });
    bandas.forEach((B) => {
      const g = (W - B.w) / (B.fila.length + 1); let x = g;
      B.fila.forEach((f) => {
        const my = B.y + 68; marcos.push({ mo: f.mo, b: B.b, x, y: my, w: f.w, h: f.h });
        const cc = f.cols.map((c, i) => { let cy = my + TIT; return c.map((e) => { const k = { e, b: B.b, x: x + PAD + i * (ANCHO + GX), y: cy, w: ANCHO, h: altoDe(e, completa) }; cajas.set(e.nombre, k); cy += k.h + GY; return k; }); });
        rutas(cc, m.relaciones, completa, [my + TIT - 24, my + f.h - 6]).forEach((v, k) => dentro.set(k, v));
        x += f.w + g;
      });
      B.w = W; B.x = 0;
    });
    return { W, H: y - 22, bandas, marcos, cajas, completa, dentro };
  }

  // El camino de una relación. Dentro de un módulo ya está trazado; entre módulos va directo.
  function camino(M, r) {
    if (M.dentro.has(r.i)) return M.dentro.get(r.i);
    const a = M.cajas.get(r.de), b = M.cajas.get(r.a), y1 = fila(a, r.campo, M.completa), y2 = fila(b, b.e.campos[0].nombre, M.completa), off = 18 + (r.i % 5) * 7;
    let s1, s2, x1, x2, mx;
    if (b.x > a.x + a.w) { s1 = 1; s2 = -1; x1 = a.x + a.w; x2 = b.x; mx = x2 - off; } else if (b.x + b.w < a.x) { s1 = -1; s2 = 1; x1 = a.x; x2 = b.x + b.w; mx = x1 - off; } else { s1 = s2 = -1; x1 = a.x; x2 = b.x; mx = Math.min(x1, x2) - off; }
    return { d: redonda([[x1, y1], [mx, y1], [mx, y2], [x2, y2]]), x1, y1, x2, y2, s1, s2 };
  }
  const pata = (x, y, s, muchos) => (muchos ? `M${x + 13 * s} ${y}L${x} ${y - 6}M${x + 13 * s} ${y}L${x} ${y + 6}` : `M${x + 8 * s} ${y - 6}v12`);
  const patas = (r, c) => pata(c.x1, c.y1, c.s1, r.tipo !== '1:1') + pata(c.x2, c.y2, c.s2);

  // Primero el halo de todo un grupo y luego sus líneas: así un tronco compartido no se corta a sí mismo.
  const porDestino = (rels) => [...Map.groupBy(rels, (r) => r.a).values()];

  // Una tabla dibujada. La usan el explorador y el diagrama de cada módulo.
  function caja({ e, b, x, y, w, h }, completa) {
    const f1 = e.fase === 1, t = e.fuera ? 'var(--slate-400)' : f1 ? 'var(--navy-900)' : `var(--tono-${b.tono})`, lleno = !e.fuera && completa;
    const cab = e.fuera ? 'var(--slate-50)' : f1 ? 'var(--navy-900)' : lleno ? `var(--lav-${b.tono})` : 'var(--white)', n = e.nombre;
    return `<g class="caja" data-t="${n}" transform="translate(${x} ${y})"><rect class="fo" width="${w}" height="${h}" rx="8" fill="var(--white)" stroke="${t}" stroke-width="${e.fuera ? 1.5 : 2}" ${e.fuera ? 'stroke-dasharray="5 4"' : ''}/>`
      + `<path d="M1 ${CAB}V9a8 8 0 0 1 8-8H${w - 9}a8 8 0 0 1 8 8V${lleno ? CAB : CAB - 9}${lleno ? 'Z' : `a8 8 0 0 1-8 8H9a8 8 0 0 1-8-8Z`}" fill="${cab}"/>`
      + `<text class="tt" x="12" y="26" font-size="${Math.min(16, 200 / (n.length * .56))}" ${f1 && !e.fuera ? 'style="fill:var(--white)"' : ''}>${esc(n)}</text>`
      + (lleno ? `<g class="campo">${e.campos.map((c, i) => { const cy = CAB + 3 + i * FILA; return `${c.nuevo ? `<rect x="2" y="${cy}" width="${w - 4}" height="${FILA}" fill="var(--yellow-100)"/>` : ''}${i ? `<path d="M2 ${cy}H${w - 2}" stroke="var(--slate-200)"/>` : ''}${c.llave ? `<rect x="7" y="${cy + 5}" width="24" height="14" rx="3" fill="${c.llave === 'PK' ? 'var(--navy-900)' : 'var(--white)'}" stroke="var(--navy-900)" stroke-width="1"/><text x="19" y="${cy + 15.500}" font-size="9.500" text-anchor="middle" style="font-weight:700${c.llave === 'PK' ? ';fill:var(--white)' : ''}">${c.llave}</text>` : ''}<text x="38" y="${cy + 16.500}" font-size="${Math.min(14, 128 / (c.nombre.length * .54))}" ${c.llave ? 'style="font-weight:700"' : ''}>${esc(c.nombre)}</text><text x="${w - 9}" y="${cy + 16.500}" font-size="11.500" text-anchor="end" class="ty">${esc(c.tipo)}</text>`; }).join('')}</g>` : '') + '</g>';
  }

  // El diagrama de un solo módulo, con las tablas de otros módulos a las que apunta.
  function diagrama(m, mo, completa) {
    const mias = m.entidades.filter((e) => e.modulo === mo.id), set = new Set(mias.map((e) => e.nombre)), b = m.ban.get(mo.banda);
    const rels = m.relaciones.filter((r) => set.has(r.de));
    const fuera = [...new Set(rels.map((r) => r.a).filter((n) => !set.has(n)))].map((n) => ({ nombre: n, fuera: true, fase: m.ent.get(n).fase }));
    const GY = 34, alto = (e) => altoDe(e, completa) + GY, todas = [...fuera, ...mias];
    // Prueba varias alturas de columna y se queda con la que mejor llena la pantalla.
    let mejor = null;
    for (let max = 420; max <= 1700; max += 80) {
      const cols = columnas(todas, rels, alto, max), hs = cols.map((c) => c.reduce((s, e) => s + alto(e), -GY));
      const w = cols.length * ANCHO + (cols.length - 1) * GX + 150, h = Math.max(...hs) + 90, z = Math.min(1.05, 1230 / w, 900 / h) - cols.length * .004;
      if (!mejor || z > mejor.z + .001) mejor = { cols, hs, w, h, z };
    }
    const { cols, hs, w, h } = mejor;
    const cc = cols.map((c, i) => { let y = 45 + (h - 90 - hs[i]) / 2; return c.map((e) => { const k = { e, b, x: 75 + i * (ANCHO + GX), y, w: ANCHO, h: altoDe(e, completa) }; y += k.h + GY; return k; }); });
    const R = rutas(cc, rels, completa, [8, h - 8]);
    return { w, h, rels, svg: porDestino(rels).map((g) => g.map((r) => `<path class="halo" d="${R.get(r.i).d}"/>`).join('') + g.map((r) => { const c = R.get(r.i); return `<g class="rl2 ${r.opcional ? 'op' : ''}" data-de="${r.de}" data-a="${r.a}"><path d="${c.d}"/><path class="pt" d="${patas(r, c)}"/><title>${esc(r.de)}.${esc(r.campo)} → ${esc(r.a)}. ${esc(r.descripcion)}</title></g>`; }).join('')).join('') + cc.flat().map((k) => caja(k, completa)).join('') };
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

  window.ND = { esc, rico, plano, json, preparar, mapa, camino, patas, caja, diagrama, porDestino, miniatura };
})();
