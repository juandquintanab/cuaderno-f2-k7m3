/* app.js: la página principal. Cada sección es una ruta con # (#modelo/fichas, #hallazgos…)
   y lee su contenido de data/. Para actualizar el contenido se edita el archivo de datos. */
(async function () {
  'use strict';
  const { esc, rico, plano, json, preparar, miniatura } = ND;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#contenido');
  const cache = {};
  const dato = (n) => (cache[n] ??= json(`data/${n}.json`));
  let P, M;
  try { [P, M] = await Promise.all([dato('proyecto'), dato('modelo').then(preparar)]); } catch (e) {
    main.innerHTML = `<section class="seccion"><div class="tarjeta obra"><h2>No se pudieron leer los datos</h2><p>Al abrir el archivo con doble clic, el navegador bloquea la carpeta de datos. La página se abre con un servidor local, como indica el README.</p></div></section>`;
    return;
  }
  const ESTADO = { listo: ['ok', 'Listo'], propuesta: ['f2', 'Por revisar'], pendiente: ['nuevo', 'En construcción'] };
  const CORTO = { modelo: 'Modelo de datos', hallazgos: 'Hallazgos', alcance: 'Alcance', procesos: 'Procesos', prototipos: 'Prototipos', plan: 'Plan', tablas: 'Tablas' };
  $('#nav').innerHTML = P.secciones.map((s) => `<a data-s="${s.id}" href="#${s.id}">${esc(CORTO[s.id] || s.nombre)}</a>`).join('');
  const est = (e) => `<span class="chip ${ESTADO[e][0]}">${ESTADO[e][1]}</span>`;
  const tono = (b) => `--tono:var(--tono-${b.tono});--lav:var(--lav-${b.tono})`;
  const ftab = (t) => `<a href="#modelo/fichas/${t}"><code>${t}</code></a>`;
  const icono = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="4" width="7" height="6" rx="1.5"/><rect x="8.500" y="15" width="7" height="6" rx="1.5"/><path d="M6.500 10v2.500h11V10M12 12.500V15"/></svg>`;
  const cab = (t, p) => `<header class="cab"><span class="rotulo">NODO · Discovery</span><h1>${esc(t)}</h1><p>${rico(p)}</p></header>`;
  const n = { t: M.entidades.length, r: M.relaciones.length, f1: M.entidades.filter((e) => e.fase === 1).length, p: M.relaciones.filter((r) => r.puente).length };

  /* ---------------------------------------------------------- inicio -- */
  let quitar = () => {};
  async function inicio() {
    const mini = miniatura(M), { M: mp } = mini;
    const vb = `-20 -20 ${mp.W + 40} ${mp.H + 40}`;
    const H = await dato('hallazgos');
    const kpi = [[n.t, 'Tablas', `${n.f1} de fase 1 y ${n.t - n.f1} nuevas`], [n.r, 'Relaciones', `${n.p} unen las dos fases`], [M.modulos.length, 'Módulos', `En ${M.bandas.length} grupos`], [H.preguntas.length, 'Preguntas abiertas', 'Por responder en equipo']];
    main.innerHTML = `
<section class="heroe"><div class="heroe__c">
  <div><span class="rotulo">${esc(P.etiqueta)}</span><h1>${esc(P.nombre)}</h1><p class="lema">${esc(P.lema)}</p><p>${esc(P.texto)}</p>
    <p class="botones"><a class="btn-1" href="#modelo">Ver modelo de datos</a><a class="btn-3" href="explorador/index.html">Explorar ER</a></p></div>
  <a class="cuadro" style="aspect-ratio:${mp.W + 40}/${mp.H + 40}" href="explorador/index.html" aria-label="Abrir el explorador del ER"><svg viewBox="${vb}" role="img" aria-label="Mapa del ER con ${n.t} tablas en ${M.bandas.length} grupos">${mini.svg}</svg></a>
</div></section>
<section class="franja"><div class="kpis">${kpi.map((k) => `<div class="kpi"><span class="campo-r">${k[1]}</span><b>${k[0]}</b><small>${k[2]}</small></div>`).join('')}</div></section>
<section class="paseo" aria-label="Recorrido por el modelo"><div class="paseo__e"><div class="paseo__c">
    <div class="intro"><span class="rotulo">Recorrido por el modelo</span><h2>Un modelo, dos fases</h2></div>
    <div class="paradas">${M.bandas.map((b, i) => `<article class="tarjeta tono parada" data-i="${i}" style="${tono(b)}"><h3>${esc(b.nombre)}</h3><p>${esc(b.texto)}</p><p class="chips">${M.modulos.filter((m) => m.banda === b.id).map((m) => `<a class="chip" href="#modelo/diagramas/${m.id}">${esc(m.nombre)}</a>`).join('')}</p></article>`).join('')}</div>
    <div class="cuadro" aria-hidden="true"><svg preserveAspectRatio="xMidYMid meet" id="mapa-paseo">${mini.svg}</svg></div>
    <nav class="sendero" aria-label="Grupos del modelo"><span class="via" aria-hidden="true"><i id="andado"></i></span>
      ${M.bandas.map((b, i) => `<button class="paso-b" type="button" data-i="${i}" style="${tono(b)}"><span class="ic">${icono}</span><span>${esc(b.nombre.split(/,| y /)[0])}</span></button>`).join('')}</nav>
  </div></div></section>
<section class="estado"><div class="estado__c">
  <div class="dos">
    <div class="tarjeta"><span class="rotulo">Objetivo</span><p class="grande">${rico(P.objetivo)}</p><span class="campo-r">Participantes</span>${P.participantes.length ? `<ul>${P.participantes.map((x) => `<li>${rico(x)}</li>`).join('')}</ul>` : '<p class="vacio">— <i>Sin participantes registrados.</i></p>'}</div>
    <div class="tarjeta"><span class="rotulo">Alcance</span><p class="grande">${rico(P.alcance)}</p></div>
  </div>
  <div class="cabeza"><h2>Estado del levantamiento</h2><span class="campo-r">${P.secciones.filter((x) => x.estado !== 'pendiente').length} de ${P.secciones.length} con contenido</span></div>
  <div class="tarjetas">${P.secciones.map((s) => `<a class="tarjeta" href="#${s.id}">${est(s.estado)}<h3>${esc(s.nombre)}</h3><p>${esc(s.texto)}</p></a>`).join('')}</div></div>
</section>
<section class="cierre"><div><h2>Revisar antes de construir</h2><p>Cada tabla tiene su propio enlace. Se copia desde su ficha para comentar justo sobre ella.</p><p class="botones"><a class="btn-1" href="#modelo/fichas">Ver fichas</a><a class="btn-3" href="#hallazgos">Ver preguntas abiertas</a></p></div></section>`;
    const paseo = $('.paseo'), sv = $('#mapa-paseo');
    let k = -1, raf = 0, vista = null;
    const caja = (i) => {
      const B = mp.bandas[i], r = sv.clientWidth / sv.clientHeight || 1.4, m = 40;
      // En el recorrido, el cuadro se acerca al grupo y deja ver parte de los vecinos.
      const h = Math.max(B.h + m * 2, (mp.W * 0.86) / r), w = h * r;
      const y = h > mp.H + 40 ? mp.H / 2 - h / 2 : Math.max(-20, Math.min(mp.H + 20 - h, B.y + B.h / 2 - h / 2));
      return [mp.W / 2 - w / 2, y, w, h];
    };
    const ir = (i) => {
      k = i;
      $$('[data-i]', paseo).forEach((e) => { const j = +e.dataset.i; e.classList.toggle('si', j === i); e.classList.toggle('paso', j < i); if (e.matches('button')) j === i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'); });
      const id = M.bandas[i].id;
      $$('[data-banda],[data-de]', sv).forEach((e) => { e.style.opacity = (e.dataset.banda || e.dataset.de) === id ? 1 : .25; });
      const de = vista, a = caja(i), t0 = performance.now(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      cancelAnimationFrame(raf);
      const paso = (t) => { const p = !de || quieto ? 1 : Math.min(1, (t - t0) / 700), e = 1 - (1 - p) ** 3; vista = a.map((v, j) => (de ? de[j] + (v - de[j]) * e : v)); sv.setAttribute('viewBox', vista.join(' ')); if (p < 1) raf = requestAnimationFrame(paso); };
      paso(t0);
    };
    const mover = () => { const r = paseo.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); $('#andado').style.width = p * 100 + '%'; const i = Math.min(3, Math.floor(p * 4)); if (i !== k) ir(i); };
    const medir = () => { vista = null; if (k >= 0) ir(k); mover(); };
    addEventListener('scroll', mover, { passive: true }); addEventListener('resize', medir); mover();
    $$('.paso-b').forEach((b) => (b.onclick = () => scrollTo({ top: paseo.offsetTop + (paseo.offsetHeight - innerHeight) * (+b.dataset.i + .5) / 4, behavior: 'smooth' })));
    quitar = () => { removeEventListener('scroll', mover); removeEventListener('resize', medir); cancelAnimationFrame(raf); };
  }

  /* ---------------------------------------------------------- modelo -- */
  const SUB = [['diagramas', 'Diagramas'], ['fichas', 'Fichas por tabla'], ['relaciones', 'Relaciones'], ['fases', 'Fase 1 y fase 2']];
  async function modelo(sub = 'diagramas', arg) {
    if (!SUB.some((s) => s[0] === sub)) sub = 'diagramas';
    main.innerHTML = `<section class="seccion">${cab('Modelo de datos', `La propuesta de ER de NODO consolidado. Son ${n.t} tablas en ${M.modulos.length} módulos, unidas por ${n.r} relaciones.`)}
<nav class="pestanas" aria-label="Vistas del modelo">${SUB.map((s) => `<a href="#modelo/${s[0]}" ${s[0] === sub ? 'aria-current="page"' : ''}>${s[1]}</a>`).join('')}<a href="explorador/index.html">Explorador completo</a></nav><div id="vista"></div></section>`;
    await { diagramas, fichas, relaciones, fases }[sub]($('#vista'), arg);
  }

  const textoER = (mo, campos) => {
    const mias = M.entidades.filter((e) => e.modulo === mo.id), set = new Set(mias.map((e) => e.nombre));
    const rels = M.relaciones.filter((r) => set.has(r.de)); // las que salen del módulo; las que llegan se ven en la ficha
    const T = { 'fecha-hora': 'fecha_hora' };
    return 'erDiagram\n' + mias.map((e) => { const cs = campos ? e.campos : e.campos.filter((c) => c.llave); return `  ${e.nombre} {\n${cs.map((c) => `    ${T[c.tipo] || c.tipo} ${c.nombre}${c.llave ? ' ' + c.llave : ''}`).join('\n')}\n  }`; }).join('\n') + '\n'
      + rels.map((r) => `  ${r.a} ${r.opcional ? '|o' : '||'}--${r.tipo === '1:1' ? 'o|' : 'o{'} ${r.de} : ${r.campo}`).join('\n') + '\n';
  };
  let mermaidListo;
  const mermaidJs = () => (mermaidListo ??= new Promise((si, no) => {
    const s = document.createElement('script'); s.src = 'assets/vendor/mermaid.min.js'; s.onerror = no;
    s.onload = async () => {
      const c = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
      await Promise.all([document.fonts.load('16px Raleway'), document.fonts.load('700 16px Raleway')]);
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', maxTextSize: 200000, maxEdges: 1000, themeVariables: { fontFamily: 'Raleway, sans-serif', fontSize: '15px', primaryColor: c('--blue-100'), primaryBorderColor: c('--blue-300'), primaryTextColor: c('--navy-900'), lineColor: c('--slate-500'), secondaryColor: c('--slate-100'), tertiaryColor: c('--slate-50'), background: c('--white'), mainBkg: c('--blue-100'), nodeBorder: c('--blue-300'), rowOdd: c('--white'), rowEven: c('--slate-50'), edgeLabelBackground: c('--white') }, er: { useMaxWidth: false }, flowchart: { useMaxWidth: false } });
      si(mermaid);
    }; document.head.append(s);
  }));
  let serie = 0;
  // Dibuja un texto Mermaid en un lienzo que se arrastra, con zoom, texto fuente y copiar.
  async function dibujar(el, texto, extra = '') {
    el.innerHTML = `<div class="barrita"><button class="btn-2" data-z="-1" aria-label="Alejar">−</button><button class="btn-2" data-z="1" aria-label="Acercar">+</button><button class="btn-2" data-z="0">Ajustar</button>${extra}<button class="btn-2 fin" data-txt aria-pressed="false">Ver texto</button><button class="btn-2" data-cop>Copiar texto</button></div><div class="lienzo" tabindex="0" aria-label="Diagrama">Dibujando el diagrama…</div><pre hidden tabindex="0"></pre>`;
    const L = $('.lienzo', el), pre = $('pre', el); pre.textContent = texto;
    $('[data-txt]', el).onclick = (e) => { const v = pre.hidden; pre.hidden = !v; L.hidden = v; e.target.setAttribute('aria-pressed', v); };
    $('[data-cop]', el).onclick = (e) => copiar(texto, e.target);
    try {
      const mm = await mermaidJs(); const { svg } = await mm.render('mm' + ++serie, texto);
      if (!L.isConnected) return; L.innerHTML = svg;
    } catch (e) { L.textContent = 'Este diagrama tiene un error en su texto. ' + (e.message || ''); return; }
    const sv = $('svg', L), v = sv.viewBox.baseVal; let z = 1;
    const poner = (q) => { z = Math.min(2.5, Math.max(.15, q)); sv.setAttribute('width', v.width * z); sv.setAttribute('height', v.height * z); };
    const ajuste = () => poner(Math.min(1.1, (L.clientWidth - 32) / v.width, Math.max(.45, (innerHeight * .74 - 32) / v.height)));
    ajuste(); if (z < .62) { poner(.62); L.scrollLeft = (L.scrollWidth - L.clientWidth) / 2; }
    $$('[data-z]', el).forEach((b) => (b.onclick = () => (+b.dataset.z ? poner(z * (b.dataset.z > 0 ? 1.25 : .8)) : ajuste())));
    arrastrar(L);
  }
  async function copiar(t, b) { const v = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => (b.textContent = v), 1600); }

  let conCampos = true;
  const selector = (act) => `<nav class="tarjeta modsel" aria-label="Módulos">${M.bandas.map((b) => `<div style="${tono(b)}"><h4>${esc(b.nombre)}</h4>${M.modulos.filter((m) => m.banda === b.id).map((m) => `<a href="#modelo/diagramas/${m.id}" ${m.id === act ? 'aria-current="true"' : ''}>${esc(m.nombre)}<small>${M.entidades.filter((e) => e.modulo === m.id).length}</small></a>`).join('')}</div>`).join('')}</nav>`;
  function diagramas(v, id) {
    const mo = M.mod.get(id) || M.mod.get('personas');
    v.innerHTML = `${selector(mo.id)}<div class="tarjeta"><div class="cabeza m0"><div><h2>${esc(mo.nombre)}</h2><p>${esc(mo.descripcion)}. Al pasar sobre una tabla se resaltan sus relaciones, y al tocarla se abre su ficha.</p></div></div>
<div class="barrita"><button class="btn-2" data-z=".8" aria-label="Alejar">−</button><button class="btn-2" data-z="1.25" aria-label="Acercar">+</button><button class="btn-2" data-z="0">Ajustar</button><button class="btn-2" id="cc"></button><a class="btn-2" href="explorador/index.html#m-${mo.id}">Ver en el ER completo</a><button class="btn-2 fin" id="cop">Copiar como Mermaid</button></div>
<div class="lienzo er" tabindex="0" role="application" aria-label="Diagrama de ${esc(mo.nombre)}"></div>
<ul class="leyenda"><li><i class="l-f2" style="${tono(M.ban.get(mo.banda))}"></i>Fase 2</li><li><i class="l-f1"></i>Fase 1</li><li><i class="l-fu"></i>De otro módulo</li><li><i class="l-nu"></i>Campo nuevo</li><li><i class="l-li"></i>Obligatoria</li><li><i class="l-op"></i>Opcional</li></ul></div>`;
    const L = $('.er', v); let z = 1, D;
    const poner = (q) => { z = Math.min(2, Math.max(.2, q)); const s = $('svg', L); s.setAttribute('width', D.w * z); s.setAttribute('height', D.h * z); };
    const ajuste = () => poner(Math.min(1.1, (L.clientWidth - 34) / D.w));
    const pinta = () => {
      D = ND.diagrama(M, mo, conCampos); L.innerHTML = `<svg viewBox="0 0 ${D.w} ${D.h}">${D.svg}</svg>`; $('#cc').textContent = conCampos ? 'Ver solo nombres' : 'Ver todos los campos';
      ajuste(); if (z < .62) { poner(.62); L.scrollLeft = (L.scrollWidth - L.clientWidth) / 2; }
    };
    pinta();
    $('#cc').onclick = () => { conCampos = !conCampos; pinta(); };
    $('#cop').onclick = (e) => copiar(textoER(mo, true), e.target);
    $$('[data-z]', v).forEach((b) => (b.onclick = () => (+b.dataset.z ? poner(z * b.dataset.z) : ajuste())));
    const mov = arrastrar(L);
    const marca = (t) => { L.classList.toggle('foco', !!t); const on = new Set([t]); $$('.rl2', L).forEach((g) => { const si = g.dataset.de === t || g.dataset.a === t; g.classList.toggle('on', si); if (si) on.add(g.dataset.de).add(g.dataset.a); }); $$('.caja', L).forEach((c) => c.classList.toggle('on', on.has(c.dataset.t))); };
    L.onmouseover = (e) => { const c = e.target.closest('.caja'); marca(c?.dataset.t); }; L.onmouseleave = () => marca();
    L.onclick = (e) => { const c = e.target.closest('.caja'); if (c && !mov()) location.hash = `#modelo/fichas/${c.dataset.t}`; };
  }
  function arrastrar(L) {
    let a = null, mov = false;
    L.onpointerdown = (e) => { mov = false; if (e.pointerType === 'mouse' && !e.button) a = [e.clientX, e.clientY, L.scrollLeft, L.scrollTop]; };
    L.onpointermove = (e) => { if (!a) return; if (Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 4) { mov = true; L.classList.add('arrastra'); } L.scrollLeft = a[2] - e.clientX + a[0]; L.scrollTop = a[3] - e.clientY + a[1]; };
    L.onpointerup = L.onpointercancel = () => { a = null; L.classList.remove('arrastra'); };
    L.addEventListener('pointerleave', () => { a = null; L.classList.remove('arrastra'); });
    return () => mov;
  }

  const nomTipo = (r) => `${r.tipo === '1:1' ? 'Uno a uno' : 'Uno a muchos'}${r.opcional ? ', opcional' : ''}`;
  function ficha(e, abierta) {
    const b = M.bandaDe(e), sal = M.relaciones.filter((r) => r.de === e.nombre), ent = M.relaciones.filter((r) => r.a === e.nombre);
    return `<details class="ficha" id="f-${e.nombre}" data-t="${e.nombre}" style="${tono(b)}" ${abierta ? 'open' : ''}><summary><b>${e.nombre}</b><span class="chips"><span class="chip f${e.fase}">Fase ${e.fase}</span></span><p>${esc(e.descripcion)}</p></summary>${abierta ? cuerpo(e, sal, ent) : ''}</details>`;
  }
  const cuerpo = (e, sal = M.relaciones.filter((r) => r.de === e.nombre), ent = M.relaciones.filter((r) => r.a === e.nombre)) => `<div class="ficha__c">
<p><b>Módulo</b> ${esc(M.mod.get(e.modulo).nombre)} · <b>De dónde sale</b> ${esc(e.origen)}</p>
<div class="tabla"><table><thead><tr><th>Campo</th><th>Tipo</th><th>Llave</th><th>Regla o significado</th></tr></thead><tbody>${e.campos.map((c) => `<tr><td class="n"><b>${esc(c.nombre)}</b>${c.nuevo ? ' <span class="chip nuevo">nuevo</span>' : ''}</td><td class="n">${esc(c.tipo)}</td><td>${c.llave ? `<span class="llave ${c.llave}">${c.llave}</span>` : ''}</td><td>${rico(c.descripcion)}</td></tr>`).join('')}</tbody></table></div>
<div class="rel">${sal.length ? `<div><h4 class="rotulo">Apunta a</h4><ul>${sal.map((r) => `<li>${ftab(r.a)} por ${r.campo}. ${esc(r.descripcion)}</li>`).join('')}</ul></div>` : ''}${ent.length ? `<div><h4 class="rotulo">La usan</h4><ul>${ent.map((r) => `<li>${ftab(r.de)} por ${r.campo}. ${esc(r.descripcion)}</li>`).join('')}</ul></div>` : ''}</div>
<p class="botones"><a class="btn-2" href="explorador/index.html#${e.nombre}">Ver en el explorador</a><button class="btn-2" data-enlace="${e.nombre}">Copiar enlace</button></p></div>`;
  function fichas(v, arg) {
    const sola = M.ent.get(arg), mo = M.mod.get(arg);
    const ops = (a) => a.map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('');
    v.innerHTML = `<div class="tarjeta"><div class="filtros"><input type="search" id="q" placeholder="Buscar tabla, campo o descripción" aria-label="Buscar"><select id="fm" aria-label="Módulo"><option value="">Todos los módulos</option>${ops(M.modulos.map((m) => [m.id, m.nombre]))}</select><select id="ff" aria-label="Fase"><option value="">Las dos fases</option>${ops([['1', 'Fase 1'], ['2', 'Fase 2'], ['n', 'Con campos nuevos']])}</select><select id="fo" aria-label="Origen"><option value="">Cualquier origen</option>${ops([...new Set(M.entidades.map((e) => e.origen))].sort().map((o) => [o, o]))}</select><span class="cuenta" id="n" aria-live="polite"></span></div></div><div class="fichas" id="l"></div>`;
    if (mo) $('#fm').value = mo.id;
    const pinta = (abre) => {
      const q = plano($('#q').value.trim()), m = $('#fm').value, f = $('#ff').value, o = $('#fo').value;
      const r = M.entidades.filter((e) => (!m || e.modulo === m) && (!o || e.origen === o) && (!f || (f === 'n' ? e.campos.some((c) => c.nuevo) : e.fase === +f)) && (!q || plano(e.nombre + ' ' + e.descripcion + ' ' + e.campos.map((c) => c.nombre + ' ' + c.descripcion).join(' ')).includes(q)));
      if (q) r.sort((a, c) => (plano(c.nombre).includes(q) - plano(a.nombre).includes(q)));
      $('#n').innerHTML = `Mostrando <b>${r.length}</b> ${r.length === 1 ? 'tabla' : 'tablas'}`;
      $('#l').innerHTML = r.map((e) => ficha(e, e.nombre === abre || r.length === 1)).join('') || '<p class="tarjeta">Ninguna tabla coincide con esos filtros.</p>';
    };
    pinta(sola?.nombre);
    $$('.filtros input,.filtros select').forEach((x) => (x.oninput = () => pinta()));
    $('#l').addEventListener('toggle', (e) => { const d = e.target; if (d.open && !$('.ficha__c', d)) d.insertAdjacentHTML('beforeend', cuerpo(M.ent.get(d.dataset.t))); }, true);
    $('#l').onclick = (e) => { const b = e.target.closest('[data-enlace]'); if (b) copiar(location.href.split('#')[0] + '#modelo/fichas/' + b.dataset.enlace, b); };
    if (sola) requestAnimationFrame(() => $('#f-' + sola.nombre)?.scrollIntoView());
  }
  // Una tabla con búsqueda y filtros. Sirve para las relaciones, el plan y las tablas del levantamiento.
  function tabla(el, cols, filas, filtros = []) {
    el.innerHTML = `<div class="filtros"><input type="search" placeholder="Buscar" aria-label="Buscar en la tabla">${filtros.map((k) => `<select data-k="${esc(k)}" aria-label="${esc(cols.find((c) => c.k === k).t)}"><option value="">${esc(cols.find((c) => c.k === k).t)}, todo</option>${[...new Set(filas.map((f) => f[k]).filter(Boolean))].sort().map((o) => `<option>${esc(o)}</option>`).join('')}</select>`).join('')}<span class="cuenta" aria-live="polite"></span></div><div class="tabla"><table><thead><tr>${cols.map((c) => `<th>${esc(c.t)}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`;
    const pinta = () => {
      const q = plano($('input', el).value.trim()), fs = $$('select', el).filter((s) => s.value);
      const r = filas.filter((f) => fs.every((s) => String(f[s.dataset.k]) === s.value) && (!q || cols.some((c) => plano(f[c.k]).includes(q))));
      $('tbody', el).innerHTML = r.map((f) => `<tr>${cols.map((c) => `<td>${c.h ? c.h(f) : rico(f[c.k])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}">Nada coincide con esa búsqueda.</td></tr>`;
      $('.cuenta', el).innerHTML = `<b>${r.length}</b> ${r.length === 1 ? 'registro' : 'registros'}`;
    };
    $$('input,select', el).forEach((x) => (x.oninput = pinta)); pinta();
  }
  function relaciones(v, arg) {
    v.innerHTML = '<div class="tarjeta" id="r"></div>';
    tabla($('#r'), [{ k: 'a', t: 'Uno', h: (f) => ftab(f.a) }, { k: 'de', t: 'Muchos', h: (f) => ftab(f.de) }, { k: 'campo', t: 'Campo', h: (f) => `<b>${f.campo}</b>` }, { k: 'descripcion', t: 'Qué significa' }, { k: 'tn', t: 'Tipo' }, { k: 'fase', t: 'Fase', h: (f) => `<span class="chip ${f.puente ? 'nuevo' : f.fase === 'Fase 1' ? 'f1' : 'f2'}">${f.fase}</span>` }], M.relaciones.map((r) => ({ ...r, tn: nomTipo(r) })), ['tn', 'fase']);
    if (arg === 'puentes') { const s = $('[data-k="fase"]'); s.value = 'Entre fases'; s.oninput(); }
  }
  async function fases(v) {
    const H = await dato('hallazgos'); if (!v.isConnected) return;
    const nuevos = M.entidades.filter((e) => e.fase === 1).flatMap((e) => e.campos.filter((c) => c.nuevo).map((c) => ({ t: e.nombre, ...c })));
    v.innerHTML = `<div class="tarjeta"><h2>La fase 2 sigue las reglas de la fase 1</h2><div class="tabla"><table><thead><tr><th>Tema</th><th>Fase 1</th><th>Fase 2</th></tr></thead><tbody>${H.fases.map((f) => `<tr><td><b>${esc(f.tema)}</b></td><td>${rico(f.fase1)}</td><td>${rico(f.fase2)}</td></tr>`).join('')}</tbody></table></div></div>
<div class="tarjeta"><h2>Lo que la fase 2 le suma a las tablas de la fase 1</h2><p>Son ${nuevos.length} campos nuevos en tablas que ya existen. <a href="#modelo/relaciones/puentes">Ver las ${n.p} relaciones entre fases</a></p><div id="nv"></div></div>`;
    tabla($('#nv'), [{ k: 't', t: 'Tabla', h: (f) => ftab(f.t) }, { k: 'nombre', t: 'Campo nuevo', h: (f) => `<b>${f.nombre}</b>` }, { k: 'tipo', t: 'Tipo' }, { k: 'descripcion', t: 'Regla o significado' }], nuevos, ['t']);
  }

  /* ------------------------------------------------------ hallazgos -- */
  async function hallazgos() {
    const H = await dato('hallazgos');
    const conf = M.entidades.flatMap((e) => e.campos.filter((c) => /por confirmar|aún sin uso/i.test(c.descripcion)).map((c) => ({ t: e.nombre, ...c })));
    const cs = (t) => `<p class="chips">${t.map(ftab).join('')}</p>`;
    main.innerHTML = `<section class="seccion">${cab('Hallazgos y decisiones', 'Lo que ya definió el documento de descubrimiento, lo que falta responder y los datos que hay que confirmar.')}
<div class="tarjeta"><h2>Preguntas abiertas</h2><ol class="preg rejilla">${H.preguntas.map((p) => `<li><h3>${esc(p.titulo)}</h3><p>${rico(p.texto)}</p>${cs(p.tablas)}</li>`).join('')}</ol></div>
<div class="tarjeta"><h2>Decisiones tomadas</h2><div class="rejilla">${H.decisiones.map((d) => `<article class="decision"><span class="rotulo">${esc(d.tema)}</span><h3>${esc(d.titulo)}</h3><p>${rico(d.texto)}</p>${cs(d.tablas)}</article>`).join('')}</div></div>
<div class="tarjeta"><h2>Datos por confirmar</h2><p>Campos que ya existen en las bases de origen y cuyo significado o uso todavía no está claro.</p><div id="c"></div></div></section>`;
    tabla($('#c'), [{ k: 't', t: 'Tabla', h: (f) => ftab(f.t) }, { k: 'nombre', t: 'Campo', h: (f) => `<b>${f.nombre}</b>` }, { k: 'descripcion', t: 'Lo que se sabe' }], conf, ['t']);
  }

  /* ------------------------------ secciones que esperan su material -- */
  const obra = (id) => { const s = P.secciones.find((x) => x.id === id); main.innerHTML = `<section class="seccion"><div class="tarjeta obra"><span class="ic">${icono}</span><h2>${esc(s.nombre)}</h2><p>${est('pendiente')}</p><p>${esc(s.texto)}</p><p>Esta sección se llena cuando llegue el material.</p></div></section>`; };
  const elegir = (lista, id, ruta) => `<nav class="pestanas">${lista.map((x) => `<a href="#${ruta}/${x.id}" ${x.id === id ? 'aria-current="page"' : ''}>${esc(x.titulo)}</a>`).join('')}</nav>`;
  // data/procesos.json: [{ id, titulo, explicacion, archivo: "diagramas/x.mmd" }]
  async function procesos(id) {
    const L = await dato('procesos'); if (!L.length) return obra('procesos');
    const p = L.find((x) => x.id === id) || L[0];
    main.innerHTML = `<section class="seccion">${cab('Procesos', 'Un diagrama por proceso, con su explicación debajo.')}${elegir(L, p.id, 'procesos')}<div class="tarjeta"><h2>${esc(p.titulo)}</h2><div id="d"></div><p>${rico(p.explicacion)}</p></div></section>`;
    const d = $('#d'); await dibujar(d, await (await fetch(p.archivo, { cache: 'no-cache' })).text());
  }
  // data/prototipos.json: [{ id, titulo, nota, requisitos: ["RF-2.02"], versiones: [{ nombre, archivo: "prototipos/x.html" }] }]
  async function prototipos(id, ver) {
    const L = await dato('prototipos'); if (!L.length) return obra('prototipos');
    const plan = await dato('plan'), p = L.find((x) => x.id === id && x.versiones.length);
    const rfs = (x) => (x.requisitos || []).map((c) => { const q = plan.pilares.find((k) => k.requisitos.some((r) => r.id === c)); return q ? `<a class="chip" href="#plan/pilares/${q.id}">${esc(c)}</a>` : `<span class="chip">${esc(c)}</span>`; }).join('');
    if (!p) {
      const hay = L.filter((x) => x.versiones.length).length;
      main.innerHTML = `<section class="seccion">${cab('Prototipos', 'Cada botón abre las pantallas de un módulo, para navegarlas aquí mismo.')}<p>Mostrando <b>${hay}</b> de <b>${L.length}</b> prototipos</p><div class="tarjetas">${L.map((x) => { const v = x.versiones.length; return `<article class="tarjeta proto-c ${v ? '' : 'off'}"><span class="ic">${icono}</span><h3>${esc(x.titulo)}</h3><p>${rico(x.nota)}</p><p class="chips">${rfs(x)}</p>${v ? `<a class="btn-1" href="#prototipos/${x.id}">Abrir prototipo</a>` : '<span class="chip nuevo">Por recibir</span>'}</article>`; }).join('')}</div></section>`;
      return;
    }
    const i = Math.min(+ver || 0, p.versiones.length - 1), v = p.versiones[i];
    main.innerHTML = `<section class="seccion">${cab(p.titulo, p.nota)}<div class="barrita"><a class="btn-2" href="#prototipos">← Todos los prototipos</a>${p.versiones.length > 1 ? p.versiones.map((x, j) => `<a class="btn-2" href="#prototipos/${p.id}/${j}" ${j === i ? 'aria-current="true"' : ''}>${esc(x.nombre)}</a>`).join('') : ''}<button class="btn-2 fin" id="pc">Pantalla completa</button></div><div class="marco-p"><iframe title="${esc(p.titulo)}" src="${esc(v.archivo)}" sandbox="allow-scripts allow-forms allow-modals allow-downloads"></iframe><button class="btn-1 salir">Salir de pantalla completa</button></div><p class="chips">${rfs(p)}</p></section>`;
    const mp = $('.marco-p'), fr = $('iframe', mp), BASE = 1360;
    // Los prototipos son de escritorio: se dibujan a su ancho y se escalan para que quepan completos.
    const medir = () => { if (!mp.clientWidth) return; const k = Math.min(1, mp.clientWidth / BASE); fr.style.width = mp.clientWidth / k + 'px'; fr.style.height = mp.clientHeight / k + 'px'; fr.style.transform = `scale(${k})`; };
    const ro = new ResizeObserver(medir); ro.observe(mp); medir();
    const lleno = (v) => { mp.classList.toggle('lleno', v); document.body.style.overflow = v ? 'hidden' : ''; medir(); };
    const tecla = (e) => e.key === 'Escape' && lleno(false);
    $('#pc').onclick = () => lleno(true); $('.salir', mp).onclick = () => lleno(false); addEventListener('keydown', tecla);
    quitar = () => { ro.disconnect(); removeEventListener('keydown', tecla); document.body.style.overflow = ''; };
  }
  // data/plan.json: { fuente, semanas, hitos, pilares: [{ requisitos }], adicionales, correcciones, fueraDeAlcance, sinRequisito }
  const PV = [['cronograma', 'Cronograma y entregas'], ['pilares', 'Pilares y entregables'], ['cruce', 'Cruce con el modelo'], ['adicionales', 'Adicionales'], ['correcciones', 'Correcciones de Fase 1'], ['fuera', 'Fuera de alcance']];
  const CR = { Cubierto: 'ok', Parcial: 'nuevo', 'Falta en el ER': 'falta' };
  const chc = (c) => `<span class="chip ${CR[c]}">${c}</span>`;
  const tabs = (t) => (t.length ? `<p class="chips">${t.map(ftab).join('')}</p>` : '');
  async function plan(sub, arg) {
    const L = await dato('plan'); if (!L.hitos.length) return obra('plan');
    if (!PV.some((x) => x[0] === sub)) sub = 'cronograma';
    main.innerHTML = `<section class="seccion">${cab('Plan y funcionalidades', `${L.fuente ? `${L.fuente}. ` : ''}Las semanas se cuentan desde el arranque.`)}<nav class="pestanas" aria-label="Vistas del plan">${PV.map((x) => `<a href="#plan/${x[0]}" ${x[0] === sub ? 'aria-current="page"' : ''}>${x[1]}</a>`).join('')}</nav><div id="vista"></div></section>`;
    ({ cronograma, pilares, cruce, adicionales, correcciones, fuera })[sub]($('#vista'), L, arg);
  }
  const pilar = (L, id) => L.pilares.find((p) => p.id === id);
  function cronograma(v, L) {
    const N = L.semanas, sem = (h) => h.hasta - h.desde + 1, col = (h) => `grid-column:${h.desde + 1}/${h.hasta + 2}`;
    v.innerHTML = `<div class="tarjeta"><h2>Cronograma</h2><div class="gantt-w" tabindex="0" aria-label="Cronograma por semanas"><div class="gantt" style="--n:${N}"><span class="g-n"></span>${Array.from({ length: N }, (_, i) => `<span class="g-s">S${i + 1}</span>`).join('')}
${L.hitos.map((h) => `<div class="g-f"><div class="g-n"><b>${esc(h.nombre)}</b><small>${esc(h.detalle)}</small></div><div class="g-b ${h.opcional ? 'op' : h.pilares ? '' : 'ap'}" style="${col(h)}"><span>${sem(h)} sem</span></div>${h.produccion ? `<div class="g-p" style="grid-column:${h.produccion + 1}/span 3">En producción</div>` : ''}</div>`).join('')}</div></div><p class="nota">${esc(L.notas.cronograma)}</p></div>
<div class="entregas">${L.hitos.filter((h) => h.pilares).map((h) => `<article class="tarjeta"><span class="rotulo">Semanas ${h.desde} a ${h.hasta}</span><h2>${esc(h.nombre)}</h2>${h.pilares.map((id) => { const p = pilar(L, id); return `<div class="ent"><h3><a href="#plan/pilares/${id}">${p.codigo} · ${esc(p.nombre)}</a></h3><p>${esc(p.resumen)}</p><ul>${p.requisitos.filter((r) => r.entrega === h.nombre).map((r) => `<li>${esc(r.nombre)}</li>`).join('')}</ul></div>`; }).join('')}<p class="nota">${esc(h.nota)}</p></article>`).join('')}</div>`;
  }
  const req = (r) => `<article class="req"><header><span class="campo-r">${esc(r.id)} · ${esc(r.entrega)}</span>${chc(r.cruce)}</header><h3>${esc(r.nombre)}</h3><ul>${r.incluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${r.falta ? `<p class="hueco"><b>En el ER.</b> ${rico(r.falta)}</p>` : ''}${tabs(r.tablas)}</article>`;
  function pilares(v, L, id) {
    const p = pilar(L, id) || L.pilares[0];
    v.innerHTML = `<div class="lista-m"><nav class="tarjeta indice plano" aria-label="Pilares">${L.pilares.map((x) => `<a href="#plan/pilares/${x.id}" ${x === p ? 'aria-current="true"' : ''}>${x.codigo} · ${esc(x.nombre)}<small>${x.requisitos.length}</small></a>`).join('')}</nav><div class="tarjeta"><h2>${p.codigo} · ${esc(p.nombre)}</h2><p>${esc(p.resumen)}</p><div class="reqs">${p.requisitos.map(req).join('')}</div></div></div>`;
  }
  function cruce(v, L) {
    const R = L.pilares.flatMap((p) => p.requisitos.map((r) => ({ ...r, pilar: `${p.codigo} · ${p.nombre}` })));
    v.innerHTML = `<div class="tarjeta"><h2>Lo que se va a ejecutar frente a lo que hay en el ER</h2><p>Primera lectura, para discutir en equipo. Compara cada entregable con las tablas del modelo.</p><div class="kpis k3">${Object.keys(CR).map((c) => `<div class="kpi"><span class="campo-r">${c}</span><b>${R.filter((r) => r.cruce === c).length}</b><small>de ${R.length} entregables</small></div>`).join('')}</div><div id="cz"></div></div>
<div class="tarjeta"><h2>Lo que está en el ER y no aparece en el plan</h2><p>Se investigó y hay que analizarlo igual, aunque hoy ningún entregable lo cubra.</p><div class="rejilla">${L.sinRequisito.map((g) => `<article class="decision"><span class="chip ${g.estado[0] === 'F' ? 'falta' : 'nuevo'}">${esc(g.estado)}</span><h3>${esc(g.titulo)}</h3><p>${esc(g.texto)}</p>${tabs(g.tablas)}</article>`).join('')}</div></div>`;
    tabla($('#cz'), [{ k: 'id', t: 'Código', h: (f) => `<b>${esc(f.id)}</b>` }, { k: 'nombre', t: 'Entregable' }, { k: 'pilar', t: 'Pilar' }, { k: 'entrega', t: 'Entrega' }, { k: 'cruce', t: 'Cruce', h: (f) => chc(f.cruce) }, { k: 'falta', t: 'Qué falta o hay que definir', h: (f) => rico(f.falta || '—') }], R, ['pilar', 'entrega', 'cruce']);
  }
  function adicionales(v, L) {
    v.innerHTML = `<p>${esc(L.notas.adicionales)}</p>${L.adicionales.map((a) => `<div class="tarjeta"><span class="campo-r">${esc(a.codigo)} · ${esc(a.semanas)}</span><h2>${esc(a.nombre)}</h2><div class="rel"><div><h4 class="rotulo">Qué incluye</h4><ul>${a.incluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4 class="rotulo">Por levantar</h4><ul>${a.levantar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div><p class="hueco"><b>En el ER.</b> ${rico(a.falta)}</p>${tabs(a.tablas)}</div>`).join('')}`;
  }
  function correcciones(v, L) {
    v.innerHTML = `<div class="tarjeta"><h2>Correcciones de Fase 1</h2><p>${esc(L.notas.correcciones)}</p><div id="cx"></div></div>`;
    tabla($('#cx'), [{ k: 'n', t: 'N.º' }, { k: 'nombre', t: 'Corrección', h: (f) => `<b>${esc(f.nombre)}</b>` }, { k: 'ajuste', t: 'Qué se ajusta' }, { k: 'tt', t: 'Tablas', h: (f) => tabs(f.tablas) || '—' }], L.correcciones.map((c, i) => ({ ...c, n: i + 1, tt: c.tablas.join(' ') })));
  }
  function fuera(v, L) {
    v.innerHTML = `<div class="tarjeta"><h2>Fuera de alcance</h2><p>Lo que el plan excluye de forma expresa.</p><ul class="lista-f">${L.fueraDeAlcance.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  }
  // data/alcance.json: { version, secciones: [{ titulo, parrafos: [], puntos: [], porActualizar: "" }] }
  async function alcance() {
    const L = await dato('alcance'); if (!L.secciones.length) return obra('alcance');
    main.innerHTML = `<section class="seccion">${cab('Documento de alcance', L.version)}${L.secciones.map((x) => `<div class="tarjeta"><h2>${esc(x.titulo)}</h2>${(x.parrafos || []).map((p) => `<p>${rico(p)}</p>`).join('')}${x.puntos?.length ? `<ul>${x.puntos.map((p) => `<li>${rico(p)}</li>`).join('')}</ul>` : ''}${x.porActualizar ? `<p class="hueco"><b>Por actualizar.</b> ${rico(x.porActualizar)}</p>` : ''}</div>`).join('')}</section>`;
  }
  function csv(t) {
    const f = [[]]; let c = '', q = false; t = t.replace(/^\uFEFF/, '');
    const s = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === s) { f.at(-1).push(c); c = ''; } else if (x === '\n') { f.at(-1).push(c.replace(/\r$/, '')); c = ''; f.push([]); } else c += x; }
    f.at(-1).push(c.replace(/\r$/, '')); return f.filter((r) => r.some((x) => x.trim()));
  }
  // data/tablas.json: [{ id, titulo, texto, archivo: "data/x.csv", filtros: ["Columna"] }]
  async function tablas(id) {
    const L = await dato('tablas'); if (!L.length) return obra('tablas');
    const p = L.find((x) => x.id === id) || L[0], [h, ...r] = csv(await (await fetch(p.archivo, { cache: 'no-cache' })).text());
    main.innerHTML = `<section class="seccion">${cab('Tablas del levantamiento', 'Cada tabla se puede buscar y filtrar.')}${elegir(L, p.id, 'tablas')}<div class="tarjeta"><h2>${esc(p.titulo)}</h2><p>${rico(p.texto)}</p><div id="t"></div></div></section>`;
    tabla($('#t'), h.map((t) => ({ k: t, t })), r.map((f) => Object.fromEntries(h.map((k, i) => [k, f[i] ?? '']))), p.filtros || []);
  }

  /* ----------------------------------------------------------- rutas -- */
  const RUTAS = { inicio, modelo, hallazgos, procesos, prototipos, plan, tablas, alcance };
  let antes = null;
  async function ruta() {
    const [s, ...a] = decodeURIComponent(location.hash.slice(1)).split('/'), id = P.secciones.some((x) => x.id === s) ? s : 'inicio';
    quitar(); quitar = () => {};
    $$('#nav a').forEach((x) => { if (x.dataset.s === id) { x.setAttribute('aria-current', 'page'); x.scrollIntoView({ block: 'nearest', inline: 'center' }); } else x.removeAttribute('aria-current'); });
    document.title = id === 'inicio' ? 'NODO · Discovery' : `${P.secciones.find((x) => x.id === id).nombre} · NODO`;
    const lugar = id + '/' + (a[0] || ''), y = scrollY, queda = antes === lugar && a[0] !== 'fichas';
    antes = lugar;
    const hecho = RUTAS[id](...a);
    scrollTo(0, queda ? Math.min(y, 260) : 0);
    try { await hecho; } catch (e) { console.error(e); main.innerHTML = `<section class="seccion"><div class="tarjeta obra"><h2>No se pudo abrir esta sección</h2><p>${esc(e.message)}</p></div></section>`; }
  }
  $('#salto').onclick = (e) => { e.preventDefault(); main.focus(); };
  addEventListener('hashchange', ruta); ruta();
})();
