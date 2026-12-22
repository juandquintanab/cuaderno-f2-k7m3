/* explorador.js: el ER completo en un mapa. Se arrastra, se acerca y se sigue cada relación. */
(async function () {
  'use strict';
  const { esc, rico, plano, json, preparar, mapa, camino, CAB, FILA } = ND;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  let M; try { M = preparar(await json('../data/modelo.json')); } catch { $('#pista').textContent = 'No se pudieron leer los datos. El sitio se abre con un servidor local, como dice el README.'; return; }
  const cv = $('#cv'), vp = $('#vp'), rot = $('#rot'), panel = $('#panel');
  let G, v = { x: 0, y: 0, k: 1 }, sel = null, completa = false;
  $('#meta').textContent = `${M.entidades.length} tablas · ${M.relaciones.length} relaciones`;
  $('#hl').innerHTML = '<option value="">Sin resaltar</option>' + `<optgroup label="Fase"><option value="f:1">Fase 1</option><option value="f:2">Fase 2</option><option value="n:">Campos nuevos en fase 1</option><option value="p:">Relaciones entre fases</option></optgroup><optgroup label="Módulo">${M.modulos.map((m) => `<option value="m:${m.id}">${esc(m.nombre)}</option>`).join('')}</optgroup><optgroup label="De dónde sale">${[...new Set(M.entidades.map((e) => e.origen))].sort().map((o) => `<option value="o:${esc(o)}">${esc(o)}</option>`).join('')}</optgroup>`;

  const pata = (x, y, s, muchos) => (muchos ? `M${x + 12 * s} ${y}L${x} ${y - 6}M${x + 12 * s} ${y}L${x} ${y + 6}` : `M${x + 7 * s} ${y - 6}v12`);
  function dibujar() {
    G = mapa(M, completa);
    const t = (b) => `var(--tono-${b.tono})`, l = (b) => `var(--lav-${b.tono})`;
    vp.innerHTML = G.bandas.map((B) => `<rect y="${B.y}" width="${B.w}" height="${B.h}" rx="10" fill="${l(B.b)}" fill-opacity=".6" stroke="${t(B.b)}" stroke-width="2.5"/>`).join('')
      + G.marcos.map((f) => `<g class="marco" data-m="${f.mo.id}"><rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="8" fill="${l(f.b)}" stroke="${t(f.b)}" stroke-width="1.5"/></g>`).join('')
      + M.relaciones.map((r) => { const c = camino(G, r), cz = M.ent.get(r.de).modulo !== M.ent.get(r.a).modulo; r.c = r.puente ? 'puente' : cz ? 'cruza' : 'dentro'; return `<path class="rl ${cz ? 'cruza' : 'dentro'} ${r.puente ? 'puente' : ''} ${r.opcional ? 'op' : ''}" data-r="${r.i}" d="${c.d}"/><path class="rl ${cz ? 'cruza' : 'dentro'} ${r.puente ? 'puente' : ''}" data-r="${r.i}" d="${pata(c.x1, c.y1, c.s1, r.tipo !== '1:1')}${pata(c.x2, c.y2, c.s2)}"/>`; }).join('')
      + [...G.cajas.values()].map(({ e, b, x, y, w, h }) => `<g class="caja" tabindex="-1" data-t="${e.nombre}" transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="7" fill="${e.fase === 1 && !completa ? 'var(--navy-900)' : '#fff'}" stroke="${e.fase === 1 ? 'var(--navy-900)' : t(b)}" stroke-width="2"/><path d="${completa ? `M1 ${CAB - 1}V8a7 7 0 0 1 7-7H${w - 8}a7 7 0 0 1 7 7V${CAB - 1}Z` : ''}" fill="${e.fase === 1 ? 'var(--navy-900)' : l(b)}"/><text class="tt" x="12" y="26" font-size="${e.nombre.length > 24 ? 12.5 : 15.5}" ${e.fase === 1 ? 'style="fill:#fff"' : ''}>${e.nombre}</text>`
        + (completa ? `<g class="campo">${e.campos.map((c, i) => { const cy = CAB + i * FILA; return `<g>${c.nuevo ? `<rect x="2" y="${cy + 2}" width="${w - 4}" height="${FILA}" fill="var(--yellow-500)" fill-opacity=".22"/>` : ''}<text x="10" y="${cy + 18}" font-size="10.5" font-weight="700">${c.llave || ''}</text><text x="32" y="${cy + 18}" font-size="14" ${c.llave ? 'font-weight="650"' : ''}>${esc(c.nombre)}</text><text x="${w - 8}" y="${cy + 18}" font-size="12" text-anchor="end" opacity=".65">${esc(c.tipo)}</text></g>`; }).join('')}</g>` : '') + '</g>').join('');
    rot.innerHTML = G.bandas.map((B, i) => `<span class="b" data-b="${i}" style="--tono:${t(B.b)};--lav:${l(B.b)}">${esc(B.b.nombre)}</span>`).join('') + G.marcos.map((f, i) => `<span data-f="${i}" style="--tono:${t(f.b)}">${esc(f.mo.nombre)}</span>`).join('');
    lineas();
  }
  function poner() {
    vp.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.k})`);
    cv.classList.toggle('lej', v.k < .5);
    // Los rótulos quedan legibles a cualquier zoom, sin pasar del ancho de su marco.
    $$('#rot span').forEach((s) => {
      const b = s.dataset.b, o = b ? G.bandas[b] : G.marcos[s.dataset.f];
      s.w ??= s.offsetWidth; s.h ??= s.offsetHeight;
      const q = b ? Math.min(1.15, 54 * v.k / s.h) : Math.min(1.25, 42 * v.k / s.h, (o.w * v.k - 6) / s.w), e = b ? Math.max(.62, q) : Math.max(.5, q);
      s.style.transform = `translate(${v.x + ((b ? 0 : o.x) + 12) * v.k}px,${v.y + (o.y + (b ? 9 : 8)) * v.k}px) scale(${e})`;
      s.hidden = !b && o.w * v.k < 34;
    });
  }
  let raf;
  function volar(x, y, w, h, max = 1.15) {
    const r = cv.getBoundingClientRect(), lado = !panel.hidden && innerWidth > 760 ? panel.offsetWidth : 0, bajo = !panel.hidden && innerWidth <= 760 ? panel.offsetHeight : 0, W = r.width - lado, H = r.height - bajo;
    const k = Math.min(max, W / w, H / h), a = { k, x: W / 2 - (x + w / 2) * k, y: H / 2 - (y + h / 2) * k }, de = { ...v }, t0 = performance.now(), D = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 420;
    cancelAnimationFrame(raf);
    const paso = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - (1 - p) ** 3; for (const c in a) v[c] = de[c] + (a[c] - de[c]) * e; poner(); if (p < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
  }
  const ajustar = () => volar(-30, -30, G.W + 60, G.H + 60);
  const zoom = (f, cx, cy) => { cancelAnimationFrame(raf); const k = Math.min(3, Math.max(.06, v.k * f)); v.x = cx - (cx - v.x) * k / v.k; v.y = cy - (cy - v.y) * k / v.k; v.k = k; poner(); };
  const usado = () => { $('#pista').hidden = true; };

  function foco(tablas, rels) {
    cv.classList.toggle('foco', !!tablas);
    $$('.caja').forEach((c) => c.classList.toggle('on', !!tablas?.has(c.dataset.t)));
    $$('.rl').forEach((p) => p.classList.toggle('on', !!rels?.has(+p.dataset.r)));
  }
  function lineas() { const s = Object.fromEntries($$('[data-l]').map((i) => [i.dataset.l, i.checked])); $$('.rl').forEach((p) => { p.style.display = s[M.relaciones[p.dataset.r].c] ? '' : 'none'; }); }
  function elegir(t, vuela = true) {
    const e = M.ent.get(t); if (!e) return; sel = t; $('#hl').value = ''; usado();
    const rs = M.relaciones.filter((r) => r.de === t || r.a === t);
    foco(new Set([t, ...rs.flatMap((r) => [r.de, r.a])]), new Set(rs.map((r) => r.i)));
    $$('.caja').forEach((c) => c.classList.toggle('sel', c.dataset.t === t));
    const li = (r, o) => `<li><button class="ir" data-ir="${o}">${o}</button> por ${r.campo}<small>${esc(r.descripcion)}</small></li>`;
    const sal = rs.filter((r) => r.de === t), ent = rs.filter((r) => r.a === t && r.de !== t);
    panel.innerHTML = `<button class="btn x" aria-label="Cerrar">✕</button><p class="chips"><span class="chip f${e.fase}">Fase ${e.fase}</span><span class="chip">${esc(M.mod.get(e.modulo).nombre)}</span></p><h2>${t}</h2><p>${esc(e.descripcion)}</p><p><b>De dónde sale</b> ${esc(e.origen)}</p><p><a class="btn-2" href="../index.html#modelo/fichas/${t}">Abrir ficha</a></p><div><h3 class="rotulo">Campos</h3><ul>${e.campos.map((c) => `<li>${c.llave ? `<span class="llave ${c.llave}">${c.llave}</span> ` : ''}<b>${esc(c.nombre)}</b> · ${esc(c.tipo)}${c.nuevo ? ' <span class="chip nuevo">nuevo</span>' : ''}<small>${rico(c.descripcion)}</small></li>`).join('')}</ul></div>${sal.length ? `<div><h3 class="rotulo">Apunta a</h3><ul>${sal.map((r) => li(r, r.a)).join('')}</ul></div>` : ''}${ent.length ? `<div><h3 class="rotulo">La usan</h3><ul>${ent.map((r) => li(r, r.de)).join('')}</ul></div>` : ''}`;
    panel.hidden = false; panel.scrollTop = 0; history.replaceState(null, '', '#' + t);
    if (vuela) { const c = G.cajas.get(t), m = 260; volar(c.x - m, c.y - m, c.w + 2 * m, c.h + 2 * m, 1.1); }
  }
  function limpiar() { sel = null; panel.hidden = true; $('#hl').value = ''; foco(null); $$('.caja.sel').forEach((c) => c.classList.remove('sel')); history.replaceState(null, '', location.pathname); }
  const verModulo = (id) => { const f = G.marcos.find((x) => x.mo.id === id); volar(f.x - 30, f.y - 30, f.w + 60, f.h + 60, 1.3); };
  $('#hl').onchange = (ev) => {
    const val = ev.target.value; if (!val) return limpiar();
    const [t, x] = [val[0], val.slice(2)]; limpiar(); ev.target.value = val; usado();
    const T = t === 'p' ? new Set(M.relaciones.filter((r) => r.puente).flatMap((r) => [r.de, r.a])) : new Set(M.entidades.filter((e) => (t === 'f' ? e.fase === +x : t === 'm' ? e.modulo === x : t === 'o' ? e.origen === x : e.fase === 1 && e.campos.some((c) => c.nuevo))).map((e) => e.nombre));
    foco(T, new Set(M.relaciones.filter((r) => (t === 'p' ? r.puente : T.has(r.de) && T.has(r.a))).map((r) => r.i)));
    t === 'm' ? verModulo(x) : ajustar();
  };

  // Arrastrar, rueda y pellizco
  const dedos = new Map(); let mov = 0, dist = 0;
  cv.onpointerdown = (e) => { if (e.button) return; cancelAnimationFrame(raf); dedos.set(e.pointerId, [e.clientX, e.clientY]); mov = dedos.size > 1 ? 99 : 0; dist = 0; };
  addEventListener('pointermove', (e) => {
    const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; mov += Math.abs(dx) + Math.abs(dy);
    dedos.set(e.pointerId, [e.clientX, e.clientY]); if (mov < 5) return; cv.classList.add('arr'); usado();
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect(); if (dist) zoom(d / dist, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); dist = d; v.x += dx / 2; v.y += dy / 2; } else { v.x += dx; v.y += dy; }
    poner();
  });
  const suelta = (e) => { dedos.delete(e.pointerId); dist = 0; if (!dedos.size) cv.classList.remove('arr'); }; addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); usado(); const r = cv.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  cv.onclick = (e) => { if (mov > 5) return; const c = e.target.closest('.caja'), m = e.target.closest('.marco'); if (c) return c.dataset.t === sel ? limpiar() : elegir(c.dataset.t, v.k < .55); if (sel || $('#hl').value) return limpiar(); if (m) { usado(); verModulo(m.dataset.m); } };
  cv.onkeydown = (e) => { const d = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key], r = cv.getBoundingClientRect(); if (d) { v.x += d[0]; v.y += d[1]; poner(); e.preventDefault(); } else if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.3 : .77, r.width / 2, r.height / 2); };
  $$('[data-z]').forEach((b) => (b.onclick = () => { const r = cv.getBoundingClientRect(); usado(); +b.dataset.z ? zoom(+b.dataset.z, r.width / 2, r.height / 2) : ajustar(); }));
  $$('[data-l]').forEach((i) => (i.onchange = lineas));
  $$('[data-d]').forEach((b) => (b.onclick = () => { completa = b.dataset.d === '1'; $$('[data-d]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const s = sel, h = $('#hl').value; dibujar(); poner(); if (s) elegir(s); else if (h) $('#hl').onchange({ target: $('#hl') }); else ajustar(); }));
  panel.onclick = (e) => { if (e.target.closest('.x')) limpiar(); const i = e.target.closest('[data-ir]'); if (i) elegir(i.dataset.ir); };

  // Búsqueda
  const q = $('#q'), res = $('#res'); let act = 0;
  const abrir = (s) => { res.hidden = !s; q.setAttribute('aria-expanded', s); };
  const marcar = () => [...res.children].forEach((l, i) => { l.setAttribute('aria-selected', i === act); if (i === act) l.scrollIntoView({ block: 'nearest' }); });
  q.oninput = () => {
    const s = plano(q.value.trim()); if (!s) return abrir(false); act = 0;
    const r = M.entidades.map((e) => { const nm = plano(e.nombre), c = e.campos.find((x) => plano(x.nombre).includes(s)); return { e, c: nm.includes(s) ? null : c, p: nm === s ? 0 : nm.startsWith(s) ? 1 : nm.includes(s) ? 2 : c ? 3 : 9 }; }).filter((x) => x.p < 9).sort((a, b) => a.p - b.p).slice(0, 30);
    res.innerHTML = r.map((x) => `<li role="option" data-t="${x.e.nombre}">${x.e.nombre}<small>${x.c ? 'Campo ' + esc(x.c.nombre) : esc(M.mod.get(x.e.modulo).nombre)}</small></li>`).join('') || '<li>Nada coincide.</li>'; abrir(true); marcar();
  };
  const tomar = (l) => { if (l?.dataset.t) { q.value = ''; abrir(false); q.blur(); elegir(l.dataset.t); } };
  q.onkeydown = (e) => { const c = res.children.length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : c - 1)) % c; marcar(); } else if (e.key === 'Enter' && !res.hidden) tomar(res.children[act]); else if (e.key === 'Escape') { q.value = ''; abrir(false); } };
  res.onpointerdown = (e) => { e.preventDefault(); tomar(e.target.closest('li')); }; q.onblur = () => abrir(false);
  addEventListener('keydown', (e) => { if (e.target.matches('input,select')) return; if (e.key === '/') { e.preventDefault(); q.focus(); } if (e.key === 'Escape') limpiar(); });
  addEventListener('hashchange', () => elegir(location.hash.slice(1)));
  addEventListener('resize', () => { if (!sel) ajustar(); });
  document.addEventListener('click', (e) => $$('details[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; }));

  await document.fonts.ready; dibujar();
  { const r = cv.getBoundingClientRect(), k = Math.min(r.width / (G.W + 60), r.height / (G.H + 60)); v = { k, x: (r.width - G.W * k) / 2, y: (r.height - G.H * k) / 2 }; poner(); }
  if (location.hash) elegir(decodeURIComponent(location.hash.slice(1)));
})();
