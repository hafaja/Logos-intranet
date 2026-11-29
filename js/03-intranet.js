// ================= LOGOS 360 · Historial de cambios, papelera y «Deshacer» (SQL-73) =================
const HC_TABLAS = {
  perfiles: ['Ficha de la persona', 'Fitxa de la persona'], atenciones: ['Atención', 'Atenció'], actuaciones: ['Actuación / expediente', 'Actuació / expedient'],
  citas: ['Cita', 'Cita'], tramites: ['Trámite', 'Tràmit'], documentos: ['Documento', 'Document'], personas_historicas: ['Persona del histórico', 'Persona de l\'històric'],
  itinerario_proyectos: ['Itinerario', 'Itinerari'], itinerario_seguimientos: ['Seguimiento de itinerario', 'Seguiment d\'itinerari'],
  menores_familia: ['Menor de la familia', 'Menor de la família'], autorizaciones_familiares: ['Autorización familiar', 'Autorització familiar'],
  autorizaciones_salida: ['Autorización de salida', 'Autorització de sortida'], consultas_orientacion: ['Consulta', 'Consulta'], emprendimiento: ['Emprendimiento', 'Emprenedoria'],
  staff: ['Equipo', 'Equip'], personal: ['Personal', 'Personal'], personal_horarios: ['Horario', 'Horari'], personal_nominas: ['Nómina', 'Nòmina'],
  personal_documentos: ['Documento del personal', 'Document del personal'], personal_formaciones: ['Formación del personal', 'Formació del personal'],
  personal_comunicados: ['Comunicado', 'Comunicat'], vacaciones_solicitudes: ['Vacaciones', 'Vacances'], fichajes: ['Fichaje', 'Fitxatge'],
  proyectos: ['Proyecto', 'Projecte'], proyecto_participantes: ['Participante de proyecto', 'Participant de projecte'], proyecto_actividades: ['Actividad de proyecto', 'Activitat de projecte'],
  proyecto_documentos: ['Documento de proyecto', 'Document de projecte'], proyecto_asistencias: ['Asistencia', 'Assistència'], cursos: ['Curso', 'Curs'],
  curso_modulos: ['Módulo de curso', 'Mòdul de curs'], curso_contenidos: ['Contenido de curso', 'Contingut de curs'], curso_actividades: ['Actividad de curso', 'Activitat de curs'],
  cursos_inscripciones: ['Inscripción', 'Inscripció'], aula_virtual_clases: ['Clase', 'Classe'], canal_publicaciones: ['Publicación del canal', 'Publicació del canal'],
  conta_movimientos: ['Movimiento contable', 'Moviment comptable'], conta_cuentas: ['Cuenta', 'Compte'], conta_cuotistas: ['Socio/a', 'Soci/a'],
  conta_cuotas_pagos: ['Pago de cuota', 'Pagament de quota'], conta_cierres: ['Cierre contable', 'Tancament comptable'], subvenciones: ['Subvención', 'Subvenció'],
  incidencias: ['Incidencia', 'Incidència'], plantillas_mensajes: ['Plantilla', 'Plantilla'], documentos_generales: ['Documento general', 'Document general'],
  impacto_fichas: ['Ficha de impacto', 'Fitxa d\'impacte'], impacto_medidas: ['Medida de impacto', 'Mesura d\'impacte'], solicitudes_derechos: ['Solicitud RGPD', 'Sol·licitud RGPD'],
  horario_atencion: ['Horario de atención', 'Horari d\'atenció'], configuracion_oficina: ['Configuración de la oficina', 'Configuració de l\'oficina'],
  catalogo_ajustes: ['Catálogo', 'Catàleg'], alertas_tipos: ['Tipo de alerta', 'Tipus d\'alerta'], avisos_intranet: ['Aviso', 'Avís']
};
const hcTabla = t => { const x = HC_TABLAS[t]; return x ? (LANG_I === 'ca' ? x[1] : x[0]) : String(t || '').replace(/_/g, ' '); };
const HC_CAMPOS = { telefono: ['Teléfono', 'Telèfon'], telefono2: ['Teléfono 2', 'Telèfon 2'], direccion: ['Dirección', 'Adreça'], nombre_completo: ['Nombre y apellidos', 'Nom i cognoms'],
  dni_nie: ['DNI/NIE', 'DNI/NIE'], fecha_nacimiento: ['Fecha de nacimiento', 'Data de naixement'], codigo_postal: ['Código postal', 'Codi postal'], notas: ['Notas', 'Notes'],
  nombre_referencia: ['Nombre', 'Nom'], consentimiento_firma_imagen: ['Firma del consentimiento', 'Signatura del consentiment'], estado: ['Estado', 'Estat'], fecha: ['Fecha', 'Data'],
  hora: ['Hora', 'Hora'], descripcion: ['Descripción', 'Descripció'], titulo: ['Título', 'Títol'], tecnico_email: ['Técnico/a', 'Tècnic/a'], tecnico_responsable_email: ['Técnico/a responsable', 'Tècnic/a responsable'],
  situacion_laboral: ['Situación laboral', 'Situació laboral'], nacionalidad: ['Nacionalidad', 'Nacionalitat'], municipio: ['Municipio', 'Municipi'], salida: ['Salida', 'Sortida'], entrada: ['Entrada', 'Entrada'] };
const hcCampo = k => { const x = HC_CAMPOS[k]; return x ? (LANG_I === 'ca' ? x[1] : x[0]) : String(k).replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()); };
const hcFalta = m => /historial_|papelera|deshacer_mis|restaurar_cambio|posibles_duplicados|copia_tablas|schema cache|Could not find|does not exist|PGRST20/i.test(m || '');
const hcAvisoSQL = () => `<div class="info-box info-box-gold">${acL('Para tener historial, papelera y «Deshacer» falta ejecutar el <strong>SQL-73</strong> en Supabase.', 'Per tenir historial, paperera i «Desfer» cal executar l\'<strong>SQL-73</strong> a Supabase.')}</div>`;
function hcValor(v){
  if(v === null || v === undefined || v === '') return '—';
  if(typeof v === 'boolean') return v ? acL('sí', 'sí') : 'no';
  if(typeof v === 'object') v = JSON.stringify(v);
  v = String(v);
  if(/^data:image|^[A-Za-z0-9+/=]{300,}$/.test(v)) return acL('(imagen)', '(imatge)');
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)){ try { return new Date(v).toLocaleString(TI[LANG_I].localeFecha, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch(e){} }
  return v.length > 90 ? v.slice(0, 89) + '…' : v;
}
function hcCuando(iso){
  const d = new Date(iso), m = Math.round((Date.now() - d) / 60000);
  if(m < 1) return acL('ahora mismo', 'ara mateix');
  if(m < 60) return acL('hace ', 'fa ') + m + ' min';
  return d.toLocaleString(TI[LANG_I].localeFecha, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
const hcAdmin = () => !!(IS_ADMIN || (window.__staffYo || {}).es_soporte);
function hcPuedo(h){
  if(typeof VER_COMO !== 'undefined' && VER_COMO) return false;
  if(hcAdmin()) return true;
  return h.usuario_email === String((CURRENT_USER && CURRENT_USER.email) || '').toLowerCase() && (Date.now() - new Date(h.en)) < 30 * 86400000;
}
function hcFilaHtml(h, sinEtiqueta){
  const op = { crear: ['🆕', acL('Creado', 'Creat')], modificar: ['✏️', acL('Modificado', 'Modificat')], borrar: ['🗑️', acL('Borrado', 'Esborrat')] }[h.operacion] || ['•', h.operacion];
  const det = h.operacion === 'modificar' ? Object.keys(h.antes || {}).map(k => `<div class="hc-cambio"><b>${escAttr(hcCampo(k))}:</b> <s>${escAttr(hcValor(h.antes[k]))}</s> → <span>${escAttr(hcValor((h.despues || {})[k]))}</span></div>`).join('') : '';
  const quien = h.usuario_email === 'sistema' ? acL('el sistema', 'el sistema') : (h.usuario_email || '');
  const motivo = h.motivo ? ` · <span class="chip">${h.motivo === 'deshacer' ? acL('al deshacer', 'en desfer') : acL('al restaurar', 'en restaurar')}</span>` : '';
  let acc = '';
  if(h.restaurado_en) acc = `<span class="chip good">♻️ ${h.operacion === 'borrar' ? acL('Recuperado', 'Recuperat') : acL('Deshecho', 'Desfet')}</span>`;
  else if(hcPuedo(h) && h.operacion === 'borrar') acc = `<button class="hc-btn" onclick="hcRestaurar(${Number(h.id)})">♻️ ${acL('Recuperar', 'Recuperar')}</button>`;
  else if(hcPuedo(h) && h.operacion === 'modificar' && !h.motivo) acc = `<button class="hc-btn hc-btn-2" onclick="hcRestaurar(${Number(h.id)})">↶ ${acL('Volver a como estaba', 'Tornar a com estava')}</button>`;
  return `<div class="hc-fila hc-${h.operacion}">
    <div class="hc-ic" aria-hidden="true">${op[0]}</div>
    <div class="hc-cuerpo"><div class="hc-tit"><strong>${op[1]}</strong> · ${escAttr(hcTabla(h.tabla))}${h.etiqueta && !sinEtiqueta ? ' · <em>' + escAttr(hcValor(h.etiqueta)) + '</em>' : ''}</div>
      <div class="hc-meta">${hcCuando(h.en)} · ${escAttr(quien)}${motivo}</div>${det}</div>
    <div class="hc-acc">${acc}</div></div>`;
}

// ---------- recuperar / volver atrás ----------
async function hcRestaurar(id){
  const ok = confirm(acL('¿Recuperar este dato tal como estaba?\n\nSi alguien lo ha vuelto a cambiar después, esos cambios nuevos se respetan.', 'Recuperar aquesta dada tal com estava?\n\nSi algú l\'ha tornat a canviar després, aquests canvis nous es respecten.'));
  if(!ok) return;
  const { data, error } = await sb.rpc('restaurar_cambio', { p_id: id });
  if(error){ alert(hcFalta(error.message) ? acL('Falta ejecutar el SQL-73 en Supabase.', 'Cal executar l\'SQL-73 a Supabase.') : error.message); return; }
  hcResultado(data, acL('♻️ Recuperado', '♻️ Recuperat'));
}
function hcResultado(data, titulo){
  const av = (data && data.avisos) || [];
  const txt = av.map(a => /^parcial:/.test(a.aviso || '') ? acL('· Algunos campos no se han tocado porque alguien los cambió después: ', '· Alguns camps no s\'han tocat perquè algú els va canviar després: ') + a.aviso.slice(8).split(',').map(hcCampo).join(', ')
    : a.aviso === 'cambiado_despues' ? acL('· No se ha cambiado nada: alguien lo modificó después.', '· No s\'ha canviat res: algú ho va modificar després.')
    : a.aviso === 'ya_existia' ? acL('· Ya estaba recuperado.', '· Ja estava recuperat.')
    : a.aviso === 'ya_no_existe' ? acL('· Ese dato ya no existe (está en la papelera).', '· Aquesta dada ja no existeix (és a la paperera).')
    : '· ' + (a.etiqueta ? a.etiqueta + ': ' : '') + a.aviso).join('\n');
  hcToast(titulo + ((data && data.hechos > 1) ? ` (${data.hechos})` : ''), null, 3500);
  if(txt) setTimeout(() => alert(txt), 100);
  hcRefrescarVista();
}
function hcRefrescarVista(){
  try {
    const pant = navPantallaActiva();
    if(pant === 'persona' && window.__usuarioIdVisto){ verPersonaStaff(window.__usuarioIdVisto, window.__origenPersonaVista || 'personas'); return; }
    if(pant === 'papelera'){ renderPapelera(); return; }
    const b = document.querySelector('.sidebar nav button[data-target].active'); if(b) b.click();
  } catch(e){}
}

// ---------- aviso con «Deshacer» después de guardar o borrar ----------
let __hcRafaga = null, __hcToastT = null;
function hcToast(texto, boton, ms){
  let t = document.getElementById('hc-toast');
  if(!t){ t = document.createElement('div'); t.id = 'hc-toast'; t.className = 'hc-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.innerHTML = `<span>${texto}</span>${boton ? `<button type="button" onclick="hcDeshacer()">↶ ${acL('Deshacer', 'Desfer')}</button>` : ''}<button type="button" class="hc-toast-x" onclick="this.parentNode.classList.remove('on')" aria-label="${acL('Cerrar', 'Tancar')}">✕</button>`;
  t.classList.add('on'); clearTimeout(__hcToastT); __hcToastT = setTimeout(() => t.classList.remove('on'), ms || 12000);
}
async function hcAvisoDeshacer(metodo, tabla){
  if(!CURRENT_USER || !IS_STAFF || (typeof VER_COMO !== 'undefined' && VER_COMO) || window.__hcDeshaciendo) return;
  if(window.__hcOK === undefined){
    window.__hcOK = null;
    try { const r = await sb.rpc('historial_actividad', { p_limite: 1 }); window.__hcOK = !r.error; } catch(e){ window.__hcOK = false; }
  }
  if(!window.__hcOK) return;
  const ahora = Date.now();
  if(!__hcRafaga || ahora - __hcRafaga.ult > 4000) __hcRafaga = { t0: ahora, borrado: false };
  __hcRafaga.ult = ahora; if(metodo === 'DELETE') __hcRafaga.borrado = true;
  hcToast(__hcRafaga.borrado ? '🗑️ ' + acL('Borrado. Queda en la papelera.', 'Esborrat. Queda a la paperera.') : '✓ ' + acL('Guardado.', 'Desat.'), true);
}
async function hcDeshacer(){
  const r = __hcRafaga; if(!r) return;
  const seg = Math.ceil((Date.now() - r.t0) / 1000) + 5;
  window.__hcDeshaciendo = true;
  let res;
  try { res = await sb.rpc('deshacer_mis_ultimos', { p_segundos: seg }); } finally { window.__hcDeshaciendo = false; }
  __hcRafaga = null;
  if(res.error){ hcToast('⚠️ ' + (hcFalta(res.error.message) ? acL('Falta el SQL-73.', 'Falta l\'SQL-73.') : res.error.message), null, 6000); return; }
  if(!res.data || !res.data.hechos){ hcToast(acL('No había nada que deshacer.', 'No hi havia res a desfer.'), null, 4000); return; }
  hcResultado(res.data, '↶ ' + acL('Deshecho', 'Desfet'));
}

// ---------- historial en la ficha de cada persona ----------
function hcFichaPoner(){
  const c = document.getElementById('persona-content'); if(!c || !window.__usuarioIdVisto || c.querySelector('.hc-ficha')) return;
  const d = document.createElement('details'); d.className = 'plegable hc-ficha'; d.style.marginTop = '16px';
  d.innerHTML = `<summary><span>🕓 ${acL('Historial de cambios de esta persona', 'Historial de canvis d\'aquesta persona')}</span><span class="plegable-n">${acL('quién y cuándo', 'qui i quan')}</span></summary><div class="plegable-c"><div class="placeholder">${TI[LANG_I].cargando}</div></div>`;
  d.addEventListener('toggle', () => { if(d.open && !d.dataset.cargado){ d.dataset.cargado = '1'; hcFichaCargar(d, window.__usuarioIdVisto); } });
  c.appendChild(d);
}
async function hcFichaCargar(d, uid){
  const cont = d.querySelector('.plegable-c');
  const { data, error } = await sb.rpc('historial_persona', { p_usuario: String(uid), p_limite: 150 });
  if(error){ cont.innerHTML = hcFalta(error.message) ? hcAvisoSQL() : `<div class="auth-error">${escAttr(error.message)}</div>`; return; }
  cont.innerHTML = (data || []).length
    ? `<p class="subtle" style="margin:0 0 8px;">${acL('Todo lo que se ha creado, cambiado o borrado de esta persona (ficha, atenciones, actuaciones, citas, documentos…).', 'Tot el que s\'ha creat, canviat o esborrat d\'aquesta persona (fitxa, atencions, actuacions, cites, documents…).')}</p>` + data.map(h => hcFilaHtml(h, h.tabla === 'perfiles')).join('')
    : `<div class="empty-note">${acL('Aún no hay cambios apuntados (se apuntan desde que se activó el historial).', 'Encara no hi ha canvis apuntats (s\'apunten des que es va activar l\'historial).')}</div>`;
}
(function(){ const o = verPersonaStaff; verPersonaStaff = async function(){ const r = await o.apply(this, arguments); try { hcFichaPoner(); } catch(e){} return r; }; })();

// ---------- pantalla «Papelera e historial» ----------
window.__hcPest = 'papelera';
async function renderPapelera(pest){
  if(pest) window.__hcPest = pest;
  const c = document.getElementById('papelera-content'); if(!c) return;
  const admin = hcAdmin(), P = window.__hcPest;
  const pestanas = [['papelera', '🗑️ ' + acL('Papelera', 'Paperera')], ['actividad', '📜 ' + (admin ? acL('Registro de actividad', 'Registre d\'activitat') : acL('Mis cambios', 'Els meus canvis'))]].concat(admin ? [['duplicados', '🔁 ' + acL('Posibles duplicados', 'Possibles duplicats')]] : []);
  const q = (document.getElementById('hc-q') || {}).value || '';
  c.innerHTML = `
    <div class="info-box" style="margin-bottom:12px;">${acL('Aquí no se pierde nada: lo que se borra queda en la papelera y se puede recuperar, y cada cambio queda apuntado (quién, cuándo, cómo estaba antes). ', 'Aquí no es perd res: el que s\'esborra queda a la paperera i es pot recuperar, i cada canvi queda apuntat (qui, quan, com estava abans). ')}${admin ? '' : acL('Ves lo que has borrado o cambiado tú; lo de otras personas lo recupera la administración.', 'Veus el que has esborrat o canviat tu; el d\'altres persones ho recupera l\'administració.')}</div>
    <div class="canal-filtros" role="tablist">${pestanas.map(([k, t]) => `<button role="tab" aria-selected="${P === k}" class="${P === k ? 'on' : ''}" onclick="renderPapelera('${k}')">${t}</button>`).join('')}</div>
    ${P !== 'duplicados' ? `<div style="display:flex;gap:8px;margin:10px 0;"><input id="hc-q" type="search" placeholder="${acL('Buscar por nombre o título…', 'Cercar per nom o títol…')}" aria-label="${acL('Buscar', 'Cercar')}" value="${escAttr(q)}" style="flex:1;" onkeydown="if(event.key==='Enter')renderPapelera()"><button class="primary-btn" style="width:auto;margin:0;" onclick="renderPapelera()">🔎</button></div>` : ''}
    <div id="hc-lista"><div class="placeholder">${TI[LANG_I].cargando}</div></div>`;
  const lista = document.getElementById('hc-lista');
  if(P === 'duplicados'){ return hcDuplicados(lista); }
  const { data, error } = P === 'papelera' ? await sb.rpc('papelera', { p_texto: q || null, p_limite: 300 }) : await sb.rpc('historial_actividad', { p_texto: q || null, p_limite: 300 });
  if(error){ lista.innerHTML = hcFalta(error.message) ? hcAvisoSQL() : `<div class="auth-error">${escAttr(error.message)}</div>`; return; }
  const filas = data || [];
  if(!filas.length){ lista.innerHTML = `<div class="empty-note">${P === 'papelera' ? '🎉 ' + acL('La papelera está vacía.', 'La paperera és buida.') : acL('No hay cambios apuntados.', 'No hi ha canvis apuntats.')}</div>`; return; }
  // agrupar por día
  let dia = '', html = '';
  filas.forEach(h => {
    const d = new Date(h.en).toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if(d !== dia){ dia = d; html += `<h4 class="hc-dia">${escAttr(d)}</h4>`; }
    html += hcFilaHtml(h);
  });
  lista.innerHTML = (P === 'papelera' ? `<p class="subtle">${acL('Lo borrado se guarda 12 meses. Al recuperar algo, vuelve también lo que se borró con ello (por ejemplo, las actuaciones de una atención).', 'L\'esborrat es guarda 12 mesos. En recuperar alguna cosa, torna també el que es va esborrar amb això (per exemple, les actuacions d\'una atenció).')}</p>` : '') + html;
}
async function hcDuplicados(lista){
  const { data, error } = await sb.rpc('posibles_duplicados');
  if(error){ lista.innerHTML = hcFalta(error.message) ? hcAvisoSQL() : `<div class="auth-error">${escAttr(error.message)}</div>`; return; }
  const g = data || [];
  lista.innerHTML = `<p class="subtle">${acL('Personas con el mismo DNI/NIE, teléfono o correo. Revisa si son la misma persona dada de alta dos veces.', 'Persones amb el mateix DNI/NIE, telèfon o correu. Revisa si són la mateixa persona donada d\'alta dues vegades.')}</p>` +
    (g.length ? g.map(x => `<div class="hc-fila"><div class="hc-ic" aria-hidden="true">🔁</div><div class="hc-cuerpo"><div class="hc-tit"><strong>${escAttr(x.motivo)}</strong> · ${escAttr(x.valor)}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">${(x.personas || []).map(p => `<button class="hc-btn hc-btn-2" data-id="${escAttr(p.id)}" onclick="verPersonaStaff(this.dataset.id,'papelera')">👤 ${escAttr(p.nombre || '—')}${p.alta ? ' · ' + escAttr(String(p.alta).slice(0, 10)) : ''}</button>`).join('')}</div></div></div>`).join('')
      : `<div class="empty-note">🎉 ${acL('No se han encontrado duplicados.', 'No s\'han trobat duplicats.')}</div>`);
}

// ---------- Panel técnico: recuperación (copia de seguridad y versiones de la aplicación) ----------
const HC_REPOS = [['logos-intranet', 'Logos Intranet'], ['logos-acompana-digitalmente', 'Logos Acompanya'], ['logos-tarragona', acL('Web logostgn.cat', 'Web logostgn.cat')]];
function hcRecuperacionHtml(){
  return `<section class="hc-recup"><h3 class="pj-h">🛟 ${acL('Recuperación', 'Recuperació')}</h3>
    <div class="hc-recup-grid">
      <div class="panel-card"><h4>💾 ${acL('Copia de seguridad de los datos', 'Còpia de seguretat de les dades')}</h4>
        <p class="subtle">${acL('Descarga todas las tablas en un archivo. Lo cifrado sigue cifrado. Guárdalo en un lugar seguro (tiene datos personales). Recomendado: una vez por semana.', 'Descarrega totes les taules en un fitxer. El que està xifrat continua xifrat. Desa\'l en un lloc segur (té dades personals). Recomanat: un cop per setmana.')}</p>
        <button class="primary-btn" style="width:auto;" id="hc-copia-btn" onclick="hcCopiaSeguridad()">⬇️ ${acL('Descargar copia', 'Descarregar còpia')}</button>
        <div id="hc-copia-estado" class="subtle" style="margin-top:6px;"></div></div>
      <div class="panel-card"><h4>🗂️ ${acL('Papelera e historial', 'Paperera i historial')}</h4>
        <p class="subtle">${acL('Recuperar lo borrado, ver quién cambió qué y volver atrás un cambio.', 'Recuperar l\'esborrat, veure qui va canviar què i tornar enrere un canvi.')}</p>
        <button class="primary-btn" style="width:auto;" onclick="showScreen('papelera');renderPapelera('papelera')">🗑️ ${acL('Abrir', 'Obrir')}</button></div>
    </div>
    <div class="panel-card" style="margin-top:12px;"><h4>⏪ ${acL('Versiones anteriores de las aplicaciones (GitHub)', 'Versions anteriors de les aplicacions (GitHub)')}</h4>
      <p class="subtle">${acL('Cada vez que subes un index.html queda guardado. Si una versión nueva falla, descarga la anterior y vuelve a subirla con el mismo nombre (index.html).', 'Cada cop que puges un index.html queda desat. Si una versió nova falla, descarrega l\'anterior i torna-la a pujar amb el mateix nom (index.html).')}</p>
      <div id="hc-versiones"><div class="placeholder">${TI[LANG_I].cargando}</div></div></div></section>`;
}
async function hcVersionesPintar(){
  const c = document.getElementById('hc-versiones'); if(!c) return;
  const partes = await Promise.all(HC_REPOS.map(async ([repo, nombre]) => {
    const enlace = `https://github.com/hafaja/${repo}/commits/main/index.html`;
    try {
      const r = await fetch(`https://api.github.com/repos/hafaja/${repo}/commits?path=index.html&per_page=6`, { headers: { Accept: 'application/vnd.github+json' } });
      if(!r.ok) throw new Error(r.status);
      const lista = await r.json();
      return `<details class="hc-repo"><summary><strong>${escAttr(nombre)}</strong> · ${acL('última subida', 'darrera pujada')}: ${lista[0] ? hcCuando(lista[0].commit.committer.date) : '—'}</summary>
        <ol class="hc-vers">${lista.map((x, i) => `<li><span>${hcCuando(x.commit.committer.date)} · <code>${escAttr(x.sha.slice(0, 7))}</code> · ${escAttr(String(x.commit.message || '').split('\n')[0].slice(0, 70))}${i === 0 ? ` <span class="chip good">${acL('la de ahora', 'l\'actual')}</span>` : ''}</span>
          <button class="hc-btn hc-btn-2" onclick="hcBajarVersion('${escAttr(repo)}','${escAttr(x.sha)}')">⬇️ ${acL('Descargar', 'Descarregar')}</button></li>`).join('')}</ol>
        <a href="${enlace}" target="_blank" rel="noopener" class="link-btn">${acL('Ver todo el historial en GitHub', 'Veure tot l\'historial a GitHub')} ↗</a></details>`;
    } catch(e){
      return `<p><strong>${escAttr(nombre)}</strong>: <a href="${enlace}" target="_blank" rel="noopener">${acL('ver versiones en GitHub', 'veure versions a GitHub')} ↗</a></p>`;
    }
  }));
  c.innerHTML = partes.join('');
}
async function hcBajarVersion(repo, sha){
  try {
    const r = await fetch(`https://raw.githubusercontent.com/hafaja/${repo}/${sha}/index.html`); if(!r.ok) throw new Error(r.status);
    const blob = new Blob([await r.text()], { type: 'text/html' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `index-${repo}-${sha.slice(0, 7)}.html`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    alert(acL('Descargado. Para volver a esta versión: renómbralo a index.html y súbelo al repositorio en GitHub (Add file › Upload files).', 'Descarregat. Per tornar a aquesta versió: canvia-li el nom a index.html i puja\'l al repositori a GitHub (Add file › Upload files).'));
  } catch(e){ window.open(`https://github.com/hafaja/${repo}/blob/${sha}/index.html`, '_blank', 'noopener'); }
}
async function hcCopiaSeguridad(){
  const btn = document.getElementById('hc-copia-btn'), est = document.getElementById('hc-copia-estado');
  if(!confirm(acL('La copia lleva datos personales. Guárdala solo en un sitio seguro (no en el escritorio de un ordenador compartido). ¿Continuar?', 'La còpia porta dades personals. Desa-la només en un lloc segur (no a l\'escriptori d\'un ordinador compartit). Continuar?'))) return;
  btn.disabled = true;
  try {
    const { data: tablas, error } = await sb.rpc('copia_tablas');
    if(error) throw error;
    const copia = { app: 'Logos', creada: new Date().toISOString(), por: CURRENT_USER.email, nota: 'Los campos «enc:v1:» están cifrados con la clave de Supabase Vault (logos_cifrado_campos).', tablas: {} };
    let hechas = 0;
    for(const t of tablas || []){
      const filas = [];
      for(let desde = 0; desde < Number(t.filas); desde += 500){
        const r = await sb.rpc('copia_filas', { p_tabla: t.tabla, p_desde: desde, p_cuantas: 500 });
        if(r.error) throw r.error;
        filas.push(...(r.data || []));
        est.textContent = `${acL('Copiando', 'Copiant')} ${t.tabla} (${filas.length}/${t.filas}) · ${hechas + 1}/${tablas.length}`;
      }
      copia.tablas[t.tabla] = filas; hechas++;
    }
    // la copia descarga los datos tal como están guardados (sin descifrar)
    const blob = new Blob([JSON.stringify(copia)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `logos-copia-${isoLocal()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    est.textContent = '✅ ' + acL(`Copia descargada: ${hechas} tablas.`, `Còpia descarregada: ${hechas} taules.`);
  } catch(e){ est.textContent = '⚠️ ' + (hcFalta(e.message) ? acL('Falta ejecutar el SQL-73 en Supabase.', 'Cal executar l\'SQL-73 a Supabase.') : e.message); }
  finally { btn.disabled = false; }
}
