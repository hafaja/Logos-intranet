// Adaptador de LogosNav para la intranet (qué es una página, dónde poner la ruta, qué páginas van juntas)
window.LOGOSNAV_APP = {
  id: 'intranet',
  lang: () => LANG_I,
  usuario: () => (CURRENT_USER && CURRENT_USER.email) || '',
  dentro: () => !!(CURRENT_USER && IS_STAFF && navPantallaActiva() && navPantallaActiva() !== 'login' && !document.getElementById('bloqueo-ov')),
  pantalla: () => document.querySelector('.screen.active'),
  contenedor: pant => pant.querySelector(':scope > .main-content') || pant,
  ponerRuta: (cont, r) => { const tb = cont.querySelector(':scope > .topbar'); if(tb) tb.after(r); else cont.insertBefore(r, cont.firstChild); },
  rutaEnSuSitio: (cont, r) => { const tb = cont.querySelector(':scope > .topbar'); return tb ? tb.nextElementSibling === r : cont.firstElementChild === r; },
  botones: () => Array.from(document.querySelectorAll('.sidebar nav button[data-target]')),
  clave: b => b.dataset.target + (b.dataset.adm ? ':' + b.dataset.adm : '') + (b.dataset.rh ? ':' + b.dataset.rh : ''),
  grupo: b => { const g = b.closest('details.nav-grupo'); const s = g && g.querySelector('summary'); if(!s) return ''; let t = ''; s.childNodes.forEach(n => { if(n.nodeType === 3) t += n.textContent; }); return t.replace(/^[^A-Za-zÀ-ÿ]+/, '').trim(); },
  botonActivo: () => document.querySelector('.sidebar nav button[data-target].active'),
  claveInicio: () => { const b = document.querySelector('.sidebar nav button[data-target="panel"]'); return (b && !b.classList.contains('rol-oculto') && b.style.display !== 'none' && !(typeof IS_DOCENTE !== 'undefined' && IS_DOCENTE)) ? 'panel' : navPantallaInicio(); },
  subtitulo: p => {
    const pant = document.querySelector('.screen.active'); if(!pant) return '';
    if(pant.id.replace('screen-', '') === p.el.dataset.target) return '';
    const h = pant.querySelector('.screen-title, .topbar .brand'); if(!h) return '';
    return h.textContent.replace(/^[^A-Za-zÀ-ÿ0-9¿¡]+/, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  },
  persona: () => { const id = navPantallaActiva() === 'persona' && window.__usuarioIdVisto; return id ? { id, nombre: window.__nombrePersonaVista || '' } : null; },
  clavePersonas: 'personas',
  abrirPersona: id => verPersonaStaff(id, 'personas'),
  personas: async q => { const r = await buscarPerfiles(q, 6, false); return ((r && r.data) || []).map(x => ({ id: x.id, nombre: x.nombre_completo || '—', det: [x.municipio, x.telefono].filter(Boolean).join(' · ') })); },
  envolver: ['navMarcar', 'setLangI', 'verPersonaStaff', 'irAPantallaInicial'],
  iconos: { panel: '🏠', miespacio: '🧑‍💼' },
  // «Sigue con…»: páginas que suelen venir después
  relacionados: {
    panel: ['miespacio', 'agenda', 'personas', 'informes'],
    miespacio: ['agenda', 'personas', 'seguimiento', 'comunicacion'],
    agenda: ['mihorario', 'personas', 'miespacio'],
    mihorario: ['agenda', 'gestionpersonal', 'miespacio'],
    personas: ['seguimiento', 'agenda', 'docsglobal'],
    _persona: ['personas', 'agenda', 'seguimiento', 'docsglobal'],
    seguimiento: ['personas', 'informes', 'docsglobal'],
    docsglobal: ['personas', 'seguimiento'],
    comunicacion: ['equipo', 'canal', 'incidencias'],
    canal: ['comunicacion', 'impacto'],
    equipo: ['comunicacion', 'proyectos'],
    gestionpersonal: ['mihorario', 'miformacion', 'comunicacion'],
    miformacion: ['formaciones', 'aulavirtual'],
    incidencias: ['comunicacion', 'tecnico'],
    proyectos: ['mipropioproyecto', 'subvenciones', 'informes'],
    mipropioproyecto: ['proyectos', 'ideasproyecto'],
    ideasproyecto: ['proyectos', 'mipropioproyecto'],
    jovenes: ['proyectos', 'agenda'],
    aulavirtual: ['formaciones', 'miformacion'],
    formaciones: ['aulavirtual', 'miformacion'],
    admin: ['admin:personal', 'admin:atenciones', 'contabilidad', 'tecnico'],
    'admin:personal': ['gestionpersonal:personas', 'admin:reparto', 'admin'],
    'admin:reparto': ['admin:personal', 'admin'],
    'admin:atenciones': ['informes', 'seguimiento', 'admin'],
    contabilidad: ['subvenciones', 'informes'],
    'gestionpersonal:resumen': ['gestionpersonal:vacaciones', 'gestionpersonal:nominas', 'gestionpersonal:horarios'],
    'gestionpersonal:nominas': ['gestionpersonal:personas', 'gestionpersonal:registro'],
    'gestionpersonal:personas': ['gestionpersonal:nominas', 'gestionpersonal:horarios', 'gestionpersonal:vacaciones'],
    'gestionpersonal:horarios': ['gestionpersonal:vacaciones', 'gestionpersonal:registro'],
    'gestionpersonal:vacaciones': ['gestionpersonal:horarios', 'gestionpersonal:resumen'],
    'gestionpersonal:comunicados': ['gestionpersonal:avisos', 'comunicacion'],
    'gestionpersonal:avisos': ['gestionpersonal:comunicados', 'canal'],
    'gestionpersonal:docgen': ['docsglobal', 'gestionpersonal:personas'],
    'gestionpersonal:registro': ['gestionpersonal:horarios', 'informes'],
    impacto: ['informes', 'canal'],
    informes: ['impacto', 'subvenciones', 'seguimiento'],
    subvenciones: ['proyectos', 'contabilidad', 'informes'],
    noticias: ['canal', 'subvenciones'],
    tecnico: ['incidencias', 'papelera', 'config'],
    papelera: ['personas', 'seguimiento', 'tecnico'],
    qrapp: ['personas', 'canal'],
    config: ['gestionpersonal', 'tecnico']
  },
  // palabras con las que también se encuentra cada página en el buscador
  sinonimos: {
    panel: 'inicio portada resumen cifras', miespacio: 'fichar fichaje sala alertas atender atencion trabajo hoy',
    agenda: 'citas calendario cita', mihorario: 'horario disponibilidad', personas: 'usuarios usuarias personas fichas buscar persona alta',
    seguimiento: 'expedientes actuaciones revisiones casos', docsglobal: 'documentos archivos gestion documental papeles',
    comunicacion: 'mensajes correo whatsapp plantillas', canal: 'noticias agenda eventos publicidad anuncios',
    equipo: 'trabajo en equipo compañeros', gestionpersonal: 'nominas vacaciones contrato mi ficha rrhh personal',
    miformacion: 'cursos formacion', incidencias: 'problemas ayuda fallos soporte', proyectos: 'proyectos programas participantes',
    mipropioproyecto: 'crear proyecto', ideasproyecto: 'emprendimiento ideas negocio', jovenes: 'jovenes accion',
    aulavirtual: 'aula clases cursos docentes', formaciones: 'formacion talleres', admin: 'administracion permisos ajustes',
    'admin:personal': 'equipo permisos personal voluntarios', 'admin:reparto': 'alertas reparto', 'admin:atenciones': 'registros atenciones memoria',
    contabilidad: 'contabilidad cuentas facturas gastos ingresos cuotas', impacto: 'impacto indicadores', informes: 'informes datos memoria estadisticas excel',
    subvenciones: 'subvenciones ayudas justificacion', noticias: 'portales prensa noticias', tecnico: 'panel tecnico errores fallos soporte',
    qrapp: 'qr acompanya', papelera: 'papelera borrado recuperar restaurar deshacer historial cambios duplicados copia seguridad', config: 'configuracion ajustes contraseña idioma',
    'gestionpersonal:nominas': 'nominas sueldo', 'gestionpersonal:vacaciones': 'vacaciones dias libres permisos', 'gestionpersonal:horarios': 'horarios turnos',
    'gestionpersonal:registro': 'registro jornada fichajes', 'gestionpersonal:docgen': 'documentos generales', 'gestionpersonal:personas': 'personal trabajadores voluntarios'
  }
};

/* ================= LogosNav · navegación común de Logos Intranet y Logos Acompanya =================
   · Ruta («Inicio › Grupo › Página»): cada nivel se puede pulsar.
   · ☆ Favoritas y 🕘 Mis páginas (últimas visitadas), guardadas en este navegador para cada persona.
   · 🔎 Buscador de páginas (Ctrl + K): solo muestra lo que cada perfil puede ver; en la intranet también busca personas.
   · «Sigue con…»: accesos a las páginas relacionadas al final de cada pantalla.
   · Móvil: 🏠 🔎 🕘 en la barra de abajo, junto al botón «Menú».
   Cada aplicación define window.LOGOSNAV_APP (adaptador) antes de este bloque. */
(function(){
  const A = window.LOGOSNAV_APP; if(!A) return;
  const L = (es, ca) => A.lang() === 'ca' ? ca : es;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ICONO = /^\s*((?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:️|‍(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})|\p{Emoji_Modifier})*)\s*/u;

  // ---------- páginas que ve esta persona (salen de su menú: así se respetan los permisos) ----------
  function textoBoton(b){
    let t = ''; b.childNodes.forEach(n => { if(n.nodeType === 3 || !(n.classList && (n.classList.contains('cmp-n') || n.classList.contains('nav-badge') || n.classList.contains('nav-solo')))) t += n.textContent; });
    return t.replace(/\s+/g, ' ').trim();
  }
  function oculto(b){
    if(b.classList.contains('rol-oculto') || b.style.display === 'none') return true;
    let x = b.parentElement;
    while(x && !x.classList.contains('sidebar')){ if(x.classList.contains('rol-oculto') || (x.style && x.style.display === 'none')) return true; x = x.parentElement; }
    return false;
  }
  function paginas(){
    const vistos = {};
    return A.botones().filter(b => !oculto(b)).map(b => {
      const base = A.clave(b); vistos[base] = (vistos[base] || 0) + 1;
      const k = vistos[base] > 1 ? base + '#' + vistos[base] : base;
      const txt = textoBoton(b); const m = ICONO.exec(txt);
      return { k, el: b, ic: m ? m[1] : ((A.iconos || {})[k] || (A.iconos || {})[base] || '•'), l: (m ? txt.slice(m[0].length) : txt).trim(), g: A.grupo(b) || '' };
    }).filter(p => p.l);
  }
  function pagina(k){ return paginas().find(p => p.k === k); }

  // ---------- dónde estoy ----------
  function actual(){
    if(!A.dentro()) return null;
    const per = A.persona && A.persona();
    if(per) return { k: 'p:' + per.id, ic: '👤', l: per.nombre || L('Ficha', 'Fitxa'), g: L('Personas usuarias', 'Persones usuàries'), padre: A.clavePersonas, persona: per.id };
    const b = A.botonActivo(); if(!b) return null;
    const p = paginas().find(x => x.el === b); if(!p) return null;
    const sub = A.subtitulo ? A.subtitulo(p) : '';
    return Object.assign({}, p, { sub: sub && norm(sub) !== norm(p.l) ? sub : '' });
  }

  // ---------- favoritas y últimas páginas ----------
  const CLAVE = () => 'logosnav:' + A.id + ':' + (A.usuario() || '');
  function leer(){ try { const d = JSON.parse(localStorage.getItem(CLAVE()) || '{}'); return { fav: d.fav || [], rec: d.rec || [] }; } catch(e){ return { fav: [], rec: [] }; } }
  function guardar(d){ try { localStorage.setItem(CLAVE(), JSON.stringify(d)); } catch(e){} }
  const corto = p => ({ k: p.k, ic: p.ic, l: p.l, g: p.g || '', t: Date.now() });
  function anotar(p){
    if(!p) return; const d = leer();
    if(d.rec[0] && d.rec[0].k === p.k){ if(d.rec[0].l !== p.l){ d.rec[0].l = p.l; guardar(d); } return; }
    d.rec = [corto(p)].concat(d.rec.filter(x => x.k !== p.k)).slice(0, 12); guardar(d);
  }
  function esFav(k){ return leer().fav.some(x => x.k === k); }
  function cambiarFav(p){
    if(!p) return; const d = leer();
    if(d.fav.some(x => x.k === p.k)) d.fav = d.fav.filter(x => x.k !== p.k); else d.fav = d.fav.concat([corto(p)]).slice(-12);
    guardar(d); pintar(true);
    aviso(esFav(p.k) ? L('⭐ Añadida a favoritas', '⭐ Afegida a preferides') : L('Quitada de favoritas', 'Treta de preferides'));
  }

  // ---------- ir a una página ----------
  function ir(k){
    cerrarTodo();
    if(String(k).indexOf('p:') === 0){ A.abrirPersona(k.slice(2)); return; }
    const p = pagina(k);
    if(!p){ aviso(L('Esta página ya no está en tu menú.', 'Aquesta pàgina ja no és al teu menú.')); return; }
    try { document.querySelector('.sidebar') && document.querySelector('.sidebar').classList.remove('menu-open'); } catch(e){}
    p.el.click();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch(e){ window.scrollTo(0, 0); }
  }
  window.lnavIr = ir;

  // ---------- barra de ruta ----------
  function rutaHtml(p){
    const inicio = A.claveInicio();
    const partes = [`<li><button type="button" class="lnav-mig" onclick="lnavIr('${esc(inicio)}')">🏠 ${L('Inicio', 'Inici')}</button></li>`];
    if(p.k !== inicio){
      if(p.padre){ const pp = pagina(p.padre); if(pp) partes.push(`<li><button type="button" class="lnav-mig" onclick="lnavIr('${esc(pp.k)}')">${esc(pp.l)}</button></li>`); }
      else if(p.g) partes.push(`<li><button type="button" class="lnav-mig lnav-mig-g" onclick="lnavBuscar(${esc(JSON.stringify(p.g))})" title="${esc(L('Ver las páginas de este grupo', 'Veure les pàgines d\'aquest grup'))}">${esc(p.g)}</button></li>`);
      if(p.sub) partes.push(`<li><button type="button" class="lnav-mig" onclick="lnavIr('${esc(p.k)}')">${esc(p.l)}</button></li><li aria-current="page"><span>${esc(p.sub)}</span></li>`);
      else partes.push(`<li aria-current="page"><span>${esc(p.l)}</span></li>`);
    }
    const fav = esFav(p.k);
    return `<ol class="lnav-migas">${partes.join('')}</ol>
      <button type="button" class="lnav-estrella${fav ? ' on' : ''}" onclick="lnavFav()" aria-pressed="${fav}" title="${esc(fav ? L('Quitar de favoritas', 'Treure de preferides') : L('Añadir a favoritas', 'Afegir a preferides'))}" aria-label="${esc(fav ? L('Quitar de favoritas', 'Treure de preferides') : L('Añadir a favoritas', 'Afegir a preferides'))}">${fav ? '★' : '☆'}</button>
      <span class="lnav-hueco"></span>
      <button type="button" class="lnav-acc" onclick="lnavBuscar()" title="${esc(L('Buscar una página', 'Cercar una pàgina'))} (Ctrl + K)">🔎 <span>${L('Buscar', 'Cercar')}</span> <kbd>Ctrl K</kbd></button>
      <button type="button" class="lnav-acc" onclick="lnavMis()">🕘 <span>${L('Mis páginas', 'Les meves pàgines')}</span></button>`;
  }
  window.lnavFav = () => cambiarFav(actual());

  // ---------- «Sigue con…» ----------
  function relHtml(p){
    const claves = (A.relacionados[p.persona ? '_persona' : String(p.k).split('#')[0]] || []);
    const items = claves.map(pagina).filter(Boolean).filter(x => x.k !== p.k).slice(0, 4);
    if(!items.length) return '';
    return `<span class="lnav-rel-t">➡️ ${L('Sigue con', 'Continua amb')}</span>` + items.map(x => `<button type="button" class="lnav-chip" onclick="lnavIr('${esc(x.k)}')">${x.ic} ${esc(x.l)}</button>`).join('');
  }

  // ---------- pintar en la pantalla activa ----------
  let ultimaFirma = '', tAnotar = null;
  function pintar(forzar){
    const pant = A.pantalla();
    document.body.classList.toggle('lnav-on', !!(pant && A.dentro()));
    dock();
    if(!pant || !A.dentro()) return;
    const p = actual(); if(!p) { quitar(pant); return; }
    // se apunta en «últimas páginas» solo si se queda en ella (no los pasos intermedios)
    clearTimeout(tAnotar); tAnotar = setTimeout(() => { const q = actual(); if(q && q.k === p.k) anotar(q); }, 900);
    const firma = [p.k, p.sub || '', p.l, A.lang(), esFav(p.k)].join('|');
    let r = pant.querySelector('.lnav-ruta'), rel = pant.querySelector('.lnav-rel');
    const cont = A.contenedor(pant);
    if(!cont) return;
    if(!r){ r = document.createElement('nav'); r.className = 'lnav-ruta'; r.setAttribute('aria-label', L('Dónde estás', 'On ets')); }
    if(!rel){ rel = document.createElement('div'); rel.className = 'lnav-rel'; }
    if(r.parentNode !== cont || !A.rutaEnSuSitio(cont, r)) A.ponerRuta(cont, r);
    if(rel.parentNode !== cont || cont.lastElementChild !== rel) cont.appendChild(rel);
    if(forzar || firma !== ultimaFirma || !r.firstChild){ r.innerHTML = rutaHtml(p); const h = relHtml(p); rel.innerHTML = h; rel.style.display = h ? '' : 'none'; ultimaFirma = firma; }
    document.querySelectorAll('.lnav-ruta, .lnav-rel').forEach(x => { if(!pant.contains(x)) x.remove(); });
  }
  function quitar(pant){ (pant || document).querySelectorAll('.lnav-ruta, .lnav-rel').forEach(x => x.remove()); }
  let tPintar = null;
  function programar(ms, suave){
    if(suave && tPintar) return;   // cambios seguidos (cifras animadas…): no se retrasa sin fin
    clearTimeout(tPintar); tPintar = setTimeout(() => { tPintar = null; try { pintar(); } catch(e){ console.warn('LogosNav', e); } }, ms == null ? 60 : ms);
  }
  window.lnavRefrescar = () => programar(0);

  // ---------- móvil: botones en la barra de abajo ----------
  function dock(){
    const sb = document.querySelector('.sidebar'); if(!sb) return;
    let d = document.getElementById('lnav-dock');
    if(!d){
      d = document.createElement('div'); d.id = 'lnav-dock'; d.className = 'lnav-dock';
      const tg = sb.querySelector('.mobile-menu-toggle');
      if(tg) tg.parentNode.insertBefore(d, tg); else sb.appendChild(d);
    }
    const firma = A.lang();
    if(d.dataset.f !== firma){
      d.dataset.f = firma;
      d.innerHTML = `<button type="button" onclick="lnavIr(window.LOGOSNAV_APP.claveInicio())" aria-label="${esc(L('Inicio', 'Inici'))}">🏠</button>
        <button type="button" onclick="lnavBuscar()" aria-label="${esc(L('Buscar una página', 'Cercar una pàgina'))}">🔎</button>
        <button type="button" onclick="lnavMis()" aria-label="${esc(L('Mis páginas', 'Les meves pàgines'))}">🕘</button>`;
    }
  }

  // ---------- ventanas: buscador y «Mis páginas» ----------
  let volverFoco = null;
  function cerrarTodo(){ const o = document.getElementById('lnav-ov'); if(o){ o.remove(); if(volverFoco && document.contains(volverFoco)) try { volverFoco.focus(); } catch(e){} } }
  function ventana(html, etiqueta){
    cerrarTodo(); volverFoco = document.activeElement;
    const ov = document.createElement('div'); ov.id = 'lnav-ov'; ov.className = 'lnav-ov';
    ov.innerHTML = `<div class="lnav-caja" role="dialog" aria-modal="true" aria-label="${esc(etiqueta)}">${html}</div>`;
    ov.addEventListener('mousedown', e => { if(e.target === ov) cerrarTodo(); });
    document.body.appendChild(ov); return ov;
  }
  function filaHtml(x, i, extra){
    return `<li role="option" id="lnav-op-${i}" class="lnav-op" data-k="${esc(x.k)}" aria-selected="false"><span class="lnav-op-ic">${x.ic || '•'}</span><span class="lnav-op-t">${esc(x.l)}${x.g ? `<small>${esc(x.g)}</small>` : ''}</span>${extra || ''}</li>`;
  }
  const SIN = x => norm(x).replace(/[^a-z0-9ñç ]/g, ' ');
  function puntuar(p, q){
    const t = SIN(p.l), g = SIN(p.g), sin = SIN((A.sinonimos[String(p.k).split('#')[0]] || ''));
    const palabras = q.split(/\s+/).filter(Boolean); let s = 0;
    for(const w of palabras){
      if(t.startsWith(w)) s += 6; else if(t.split(' ').some(x => x.startsWith(w))) s += 5; else if(w.length >= 4 && t.includes(w)) s += 3;
      else if(sin.split(' ').some(x => x.startsWith(w))) s += 3; else if(g.includes(w)) s += 1; else return 0;
    }
    return s;
  }
  let tPersonas = null, nBusq = 0;
  window.lnavBuscar = function(inicial){
    const ov = ventana(`
      <div class="lnav-bus"><span aria-hidden="true">🔎</span>
        <input id="lnav-q" type="text" role="combobox" aria-expanded="true" aria-controls="lnav-lista" aria-autocomplete="list" autocomplete="off" spellcheck="false"
          placeholder="${esc(A.personas ? L('¿Adónde quieres ir? Página o persona…', 'On vols anar? Pàgina o persona…') : L('¿Adónde quieres ir?', 'On vols anar?'))}">
        <button type="button" class="lnav-x" onclick="lnavCerrar()" aria-label="${esc(L('Cerrar', 'Tancar'))}">✕</button></div>
      <ul id="lnav-lista" class="lnav-lista" role="listbox" aria-label="${esc(L('Resultados', 'Resultats'))}"></ul>
      <div class="lnav-pie">↑ ↓ ${L('para moverte', 'per moure\'t')} · Enter ${L('para abrir', 'per obrir')} · Esc ${L('para cerrar', 'per tancar')}</div>`, L('Buscar una página', 'Cercar una pàgina'));
    const inp = ov.querySelector('#lnav-q'), lista = ov.querySelector('#lnav-lista');
    let sel = 0;
    const marcar = i => {
      const ops = [...lista.querySelectorAll('.lnav-op')]; if(!ops.length){ inp.removeAttribute('aria-activedescendant'); return; }
      sel = Math.max(0, Math.min(ops.length - 1, i));
      ops.forEach((o, j) => o.setAttribute('aria-selected', j === sel ? 'true' : 'false'));
      inp.setAttribute('aria-activedescendant', ops[sel].id); ops[sel].scrollIntoView({ block: 'nearest' });
    };
    const pintarLista = (q) => {
      const qq = SIN(q).trim(), todas = paginas(); let html = '', i = 0;
      const sec = (t, items, extra) => { if(!items.length) return; html += `<li class="lnav-sec" role="presentation">${t}</li>` + items.map(x => filaHtml(x, i++, extra)).join(''); };
      if(!qq){
        const d = leer(), vale = x => String(x.k).indexOf('p:') === 0 || todas.some(p => p.k === x.k);
        sec('⭐ ' + L('Favoritas', 'Preferides'), d.fav.filter(vale));
        sec('🕘 ' + L('Últimas páginas', 'Darreres pàgines'), d.rec.filter(vale).filter(x => !d.fav.some(f => f.k === x.k)).slice(0, 6));
        sec('📂 ' + L('Todas tus páginas', 'Totes les teves pàgines'), todas);
      } else {
        sec('📂 ' + L('Páginas', 'Pàgines'), todas.map(p => [p, puntuar(p, qq)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 12));
        html += '<li class="lnav-sec lnav-pers" role="presentation" style="display:none"></li>';
      }
      if(!html) html = `<li class="lnav-vacio" role="presentation">${L('No hay ninguna página con ese nombre.', 'No hi ha cap pàgina amb aquest nom.')}</li>`;
      lista.innerHTML = html; marcar(0);
      // personas (solo intranet; con los permisos de cada uno)
      clearTimeout(tPersonas);
      if(A.personas && qq.length >= 2){
        const n = ++nBusq;
        tPersonas = setTimeout(async () => {
          let ps = []; try { ps = await A.personas(q.trim()); } catch(e){}
          if(n !== nBusq || !document.contains(lista) || !ps.length) return;
          const vacio = lista.querySelector('.lnav-vacio'); if(vacio) vacio.remove();
          const base = lista.querySelectorAll('.lnav-op').length;
          const cab = lista.querySelector('.lnav-pers'); cab.style.display = ''; cab.textContent = '👤 ' + L('Personas', 'Persones');
          cab.insertAdjacentHTML('afterend', ps.map((x, j) => filaHtml({ k: 'p:' + x.id, ic: '👤', l: x.nombre, g: x.det || '' }, base + j)).join(''));
          if(!base) marcar(0);
        }, 220);
      }
    };
    inp.addEventListener('input', () => pintarLista(inp.value));
    inp.addEventListener('keydown', e => {
      if(e.key === 'ArrowDown'){ e.preventDefault(); marcar(sel + 1); }
      else if(e.key === 'ArrowUp'){ e.preventDefault(); marcar(sel - 1); }
      else if(e.key === 'Enter'){ e.preventDefault(); const o = lista.querySelectorAll('.lnav-op')[sel]; if(o) abrirOp(o); }
      else if(e.key === 'Escape'){ e.preventDefault(); cerrarTodo(); }
    });
    lista.addEventListener('click', e => { const o = e.target.closest('.lnav-op'); if(o) abrirOp(o); });
    lista.addEventListener('mousemove', e => { const o = e.target.closest('.lnav-op'); if(o){ const i = [...lista.querySelectorAll('.lnav-op')].indexOf(o); if(i !== sel) marcar(i); } });
    if(typeof inicial === 'string'){ inp.value = inicial; }
    pintarLista(inp.value); setTimeout(() => inp.focus(), 20);
  };
  function abrirOp(o){
    const k = o.dataset.k;
    if(k.indexOf('p:') === 0){ const d = leer(); const x = { k, ic: '👤', l: (o.querySelector('.lnav-op-t').firstChild || {}).textContent || '', g: L('Personas usuarias', 'Persones usuàries') }; d.rec = [corto(x)].concat(d.rec.filter(r => r.k !== k)).slice(0, 12); guardar(d); }
    ir(k);
  }
  window.lnavCerrar = cerrarTodo;

  window.lnavMis = function(){
    const d = leer(), todas = paginas(), vale = x => String(x.k).indexOf('p:') === 0 || todas.some(p => p.k === x.k);
    const fav = d.fav.filter(vale), rec = d.rec.filter(vale).slice(0, 10);
    const cuando = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? L('ahora', 'ara') : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; };
    const fila = (x, quitar) => `<li class="lnav-mi"><button type="button" class="lnav-mi-b" onclick="lnavIr('${esc(x.k)}')"><span class="lnav-op-ic">${x.ic || '•'}</span><span class="lnav-op-t">${esc(x.l)}${x.g ? `<small>${esc(x.g)}</small>` : ''}</span>${quitar ? '' : `<small class="lnav-cuando">${cuando(x.t)}</small>`}</button>${quitar ? `<button type="button" class="lnav-quitar" onclick="lnavQuitarFav('${esc(x.k)}')" aria-label="${esc(L('Quitar de favoritas', 'Treure de preferides') + ': ' + x.l)}">✕</button>` : ''}</li>`;
    const ov = ventana(`
      <div class="lnav-cab"><h2>🕘 ${L('Mis páginas', 'Les meves pàgines')}</h2><button type="button" class="lnav-x" onclick="lnavCerrar()" aria-label="${esc(L('Cerrar', 'Tancar'))}">✕</button></div>
      <h3>⭐ ${L('Favoritas', 'Preferides')}</h3>
      ${fav.length ? `<ul class="lnav-mis">${fav.map(x => fila(x, true)).join('')}</ul>` : `<p class="lnav-nota">${L('Aún no tienes. Pulsa la ☆ al lado de la ruta de cualquier página para tenerla aquí siempre.', 'Encara no en tens. Prem la ☆ al costat de la ruta de qualsevol pàgina per tenir-la aquí sempre.')}</p>`}
      <h3>🕘 ${L('Últimas páginas visitadas', 'Darreres pàgines visitades')}</h3>
      ${rec.length ? `<ul class="lnav-mis">${rec.map(x => fila(x, false)).join('')}</ul>` : `<p class="lnav-nota">${L('Todavía no hay ninguna.', 'Encara no n\'hi ha cap.')}</p>`}
      <div class="lnav-pie2"><button type="button" class="lnav-link" onclick="lnavBuscar()">🔎 ${L('Buscar otra página', 'Cercar una altra pàgina')} <kbd>Ctrl K</kbd></button>${rec.length ? `<button type="button" class="lnav-link" onclick="lnavBorrarHist()">${L('Borrar historial', 'Esborrar historial')}</button>` : ''}</div>`, L('Mis páginas', 'Les meves pàgines'));
    ov.addEventListener('keydown', e => { if(e.key === 'Escape'){ e.preventDefault(); cerrarTodo(); } });
    setTimeout(() => { const b = ov.querySelector('.lnav-mi-b, .lnav-x'); if(b) b.focus(); }, 20);
  };
  window.lnavQuitarFav = k => { const d = leer(); d.fav = d.fav.filter(x => x.k !== k); guardar(d); pintar(true); window.lnavMis(); };
  window.lnavBorrarHist = () => { const d = leer(); d.rec = []; guardar(d); window.lnavMis(); };

  // ---------- aviso corto ----------
  function aviso(t){
    let a = document.getElementById('lnav-aviso');
    if(!a){ a = document.createElement('div'); a.id = 'lnav-aviso'; a.className = 'lnav-aviso'; a.setAttribute('role', 'status'); document.body.appendChild(a); }
    a.textContent = t; a.classList.add('on'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('on'), 2200);
  }

  // ---------- teclado: Ctrl + K (o ⌘ + K) ----------
  document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')){
      if(!A.dentro()) return;
      e.preventDefault();
      if(document.getElementById('lnav-ov') && document.getElementById('lnav-q')) cerrarTodo(); else window.lnavBuscar();
    }
  });

  // ---------- cuándo repintar ----------
  ['showScreen'].concat(A.envolver || []).forEach(nombre => {
    const orig = window[nombre]; if(typeof orig !== 'function') return;
    window[nombre] = function(){ const r = orig.apply(this, arguments); programar(); return r; };
  });
  document.addEventListener('click', e => { if(e.target.closest && e.target.closest('.sidebar nav button, .sidebar-public-nav button')) programar(); }, true);
  window.addEventListener('popstate', () => programar(120));
  window.addEventListener('resize', () => programar(200));
  // las pantallas se vuelven a dibujar al cargar sus datos: si la ruta desaparece, se vuelve a poner
  const main = document.querySelector('.main');
  if(main && window.MutationObserver){
    new MutationObserver(() => {
      const pant = A.pantalla();
      if(!pant || !A.dentro()) return;
      const cont = A.contenedor(pant);
      if(cont && (!cont.querySelector(':scope > .lnav-ruta') || cont.lastElementChild == null || !cont.lastElementChild.classList.contains('lnav-rel'))) programar(150, true);
      else if(A.persona && A.persona() && ultimaFirma.split('|')[2] !== (A.persona().nombre || ultimaFirma.split('|')[2])) programar(150, true);
    }).observe(main, { childList: true, subtree: true });
  }
  programar(400);
})();
