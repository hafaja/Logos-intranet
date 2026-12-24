// =====================================================================================================
// ACTUACIÓN GRUPAL (v241): una sola ficha para varias personas (formación, taller, sesión de proyecto…)
// · Se elige el grupo: participantes de un proyecto, inscritos de un curso, o personas buscadas / sin ficha.
// · Se marca quién ha venido y, al guardar, se crea UNA ACTUACIÓN POR PERSONA con ficha (sale en su historial)
//   y UNA ATENCIÓN por cada persona sin ficha (cuenta en las cifras como «sin ficha»).
// · Pasar lista en un proyecto o en una clase del Aula Virtual hace lo mismo solo (sin duplicar).
// =====================================================================================================
const AG_TIPOS = [['Formación', '🎓', 'Formació'], ['Taller', '🛠️', 'Taller'], ['Sesión grupal', '👥', 'Sessió grupal'], ['Sesión de proyecto', '🧩', 'Sessió de projecte'],
  ['Charla informativa', '📢', 'Xerrada informativa'], ['Salida / visita', '🚌', 'Sortida / visita'], ['Actividad comunitaria', '🤝', 'Activitat comunitària'], ['Otra', '✏️', 'Altra']];
window.__ag = { personas: [], origen: '', origenId: null, origenNombre: '' };

async function agAbrir(preUsuarioId, preNombre){
  window.__ag = { personas: [], origen: '', origenId: null, origenNombre: '' };
  if(preUsuarioId) window.__ag.personas.push({ id: preUsuarioId, nombre: preNombre || '', presente: true });
  const [pr, cu] = await Promise.all([
    sb.from('proyectos').select('id, nombre').order('nombre').then(r => r, () => ({ data: [] })),
    sb.from('cursos').select('id, nombre, titulo').then(r => r, () => ({ data: [] }))
  ]);
  window.__agProyectos = pr.data || []; window.__agCursos = (cu.data || []).map(c => ({ id: c.id, nombre: c.nombre || c.titulo || '' })).filter(c => c.nombre);
  let ov = document.getElementById('ag-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ag-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja ag-modal m3-panel-ag" role="dialog" aria-modal="true">
    <button class="ag-x" onclick="agCerrar()" aria-label="${acL('Cerrar', 'Tancar')}">✕</button>
    <h3 style="margin:0 0 2px;">👥 ${acL('Actuación grupal', 'Actuació grupal')}</h3>
    <p class="subtle" style="margin:0 0 12px;font-size:13px;">${acL('Una sola ficha para todo el grupo. Al guardar, a cada persona presente se le apunta su actuación (y suma en las cifras de Logos).', 'Una sola fitxa per a tot el grup. En desar, a cada persona present se li apunta la seva actuació (i suma a les xifres de Logos).')}</p>
    <div class="ag-paso"><span>1</span><b>${acL('¿Quién es el grupo?', 'Qui és el grup?')}</b></div>
    <div class="ag-fuente">
      <select id="ag-proy" onchange="agCargarGrupo('proyecto', this.value)"><option value="">🧩 ${acL('Participantes de un proyecto…', 'Participants d\'un projecte…')}</option>${window.__agProyectos.map(p => `<option value="${escAttr(p.id)}">${escAttr(p.nombre)}</option>`).join('')}</select>
      <select id="ag-curso" onchange="agCargarGrupo('curso', this.value)"><option value="">🎓 ${acL('Inscritos en un curso…', 'Inscrits en un curs…')}</option>${window.__agCursos.map(c => `<option value="${escAttr(c.id)}">${escAttr(c.nombre)}</option>`).join('')}</select>
    </div>
    <div class="ag-busca"><input type="search" id="ag-q" placeholder="🔎 ${acL('Añadir persona: nombre, DNI o teléfono…', 'Afegir persona: nom, DNI o telèfon…')}" oninput="agBuscar(this.value)" autocomplete="off">
      <div id="ag-res" class="ag-res"></div></div>
    <div class="ag-sin"><input id="ag-sinficha" placeholder="${acL('¿No tiene ficha? Escribe su nombre y pulsa Añadir', 'No té fitxa? Escriu el seu nom i prem Afegir')}" onkeydown="if(event.key==='Enter'){event.preventDefault();agAnadirSinFicha();}"><button class="m4-btn" onclick="agAnadirSinFicha()">➕ ${acL('Añadir', 'Afegir')}</button></div>
    <div class="ag-paso"><span>2</span><b>${acL('Marca quién ha venido', 'Marca qui ha vingut')}</b> <small id="ag-cuenta"></small><button type="button" class="m4-btn ag-hoja" onclick="agHojaFirmas()">🖨️ ${acL('Hoja de asistencia y firmas', 'Full d\'assistència i signatures')}</button></div>
    <div id="ag-lista" class="ag-lista"></div>
    <div class="ag-paso"><span>3</span><b>${acL('La actuación (una vez para todo el grupo)', 'L\'actuació (un cop per a tot el grup)')}</b> <small class="subtle">${acL('· puedes marcar más de un tipo', '· pots marcar més d\'un tipus')}</small></div>
    <div class="ag-tipos">${AG_TIPOS.map((t, i) => `<label class="ra-tipo"><input type="checkbox" name="ag-tipo" value="${escAttr(t[0])}" ${i === 0 ? 'checked' : ''}> ${t[1]} ${acL(t[0], t[2])}</label>`).join('')}</div>
    <div class="ag-g3">
      <div class="field"><label>${acL('Fecha', 'Data')}</label><input type="date" id="ag-fecha" value="${isoLocal()}"></div>
      <div class="field"><label>${acL('Duración (min)', 'Durada (min)')}</label><input type="number" id="ag-dur" min="5" step="5" value="90"></div>
      <div class="field"><label>${acL('Proyecto (opcional)', 'Projecte (opcional)')}</label><select id="ag-proy-vinc"><option value="">—</option>${window.__agProyectos.map(p => `<option value="${escAttr(p.id)}">${escAttr(p.nombre)}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>${acL('Título (formación, taller…)', 'Títol (formació, taller…)')}</label><input id="ag-titulo" placeholder="${acL('Ej.: Taller de búsqueda de empleo · sesión 3', 'Ex.: Taller de recerca de feina · sessió 3')}"></div>
    <div class="field"><label>${acL('¿Qué se ha hecho?', 'Què s\'ha fet?')}</label><textarea id="ag-desc" rows="3"></textarea></div>
    <div class="field"><label>🌱 ${acL('¿Qué ha cambiado / qué se ha conseguido? (opcional)', 'Què ha canviat / què s\'ha aconseguit? (opcional)')}</label><input id="ag-logro"></div>
    ${typeof otrosTecHtml === 'function' ? otrosTecHtml('ag') : ''}
    <div id="ag-err"></div>
    <button class="primary-btn" id="ag-btn" onclick="agGuardar()">💾 ${acL('Guardar para todo el grupo', 'Desar per a tot el grup')}</button></div>`;
  document.body.appendChild(ov);
  agPintarLista();
}
async function agAbrirProyecto(id){ await agAbrir(); const s = document.getElementById('ag-proy'); if(s){ s.value = id; agCargarGrupo('proyecto', id); } }
function agCerrar(){
  if(window.__ag.personas.length && document.getElementById('ag-desc') && document.getElementById('ag-desc').value.trim() && !confirm(acL('No has guardado la actuación grupal. ¿Salir sin guardar?', 'No has desat l\'actuació grupal. Sortir sense desar?'))) return;
  const ov = document.getElementById('ag-ov'); if(ov) ov.remove();
}
function agPintarLista(){
  const host = document.getElementById('ag-lista'); if(!host) return;
  const P = window.__ag.personas;
  host.innerHTML = P.length ? `<div class="ag-todos"><button class="link-btn" onclick="agMarcarTodos(true)">✔️ ${acL('Todos', 'Tots')}</button><button class="link-btn" onclick="agMarcarTodos(false)">✖️ ${acL('Ninguno', 'Cap')}</button></div>` +
    P.map((p, i) => `<label class="ag-p${p.presente ? ' on' : ''}"><input type="checkbox" ${p.presente ? 'checked' : ''} onchange="window.__ag.personas[${i}].presente=this.checked;agPintarLista()">
      <span class="ag-av">${escAttr((p.nombre || '?').slice(0, 1).toUpperCase())}</span><span class="ag-n">${escAttr(p.nombre || '—')}${p.id ? '' : ` <small class="chip off">${acL('sin ficha', 'sense fitxa')}</small>`}
        ${p.id ? '' : p.cons ? `<small class="chip good">✅ ${acL('Consentimiento', 'Consentiment')} · ${p.cons.metodo === 'movil' ? acL('móvil', 'mòbil') : acL('papel', 'paper')}</small>`
          : `<span class="ag-cons"><small class="chip bad">⚠️ ${acL('No ha firmado el consentimiento de Logos', 'No ha signat el consentiment de Logos')}</small>
             <button type="button" class="ag-cb" onclick="event.preventDefault();agConsQr(${i})">📱 ${acL('Firmar con QR', 'Signar amb QR')}</button>
             <button type="button" class="ag-cb" onclick="event.preventDefault();agConsPapel(${i})">✍️ ${acL('Firmó en papel', 'Va signar en paper')}</button></span>`}</span>
      <button type="button" class="ag-q" onclick="event.preventDefault();window.__ag.personas.splice(${i},1);agPintarLista()" aria-label="${acL('Quitar', 'Treure')}">✕</button></label>`).join('')
    : `<div class="empty-note">${acL('Elige un proyecto o un curso, o añade personas.', 'Tria un projecte o un curs, o afegeix persones.')}</div>`;
  const n = P.filter(p => p.presente).length, c = document.getElementById('ag-cuenta');
  if(c) c.textContent = P.length ? `· ${n} ${acL('de', 'de')} ${P.length} ${acL('presentes', 'presents')}` : '';
  const b = document.getElementById('ag-btn'); if(b) b.textContent = '💾 ' + (n ? acL(`Guardar para ${n} persona${n === 1 ? '' : 's'}`, `Desar per a ${n} persona${n === 1 ? '' : 'es'}`) : acL('Guardar para todo el grupo', 'Desar per a tot el grup'));
}
function agMarcarTodos(v){ window.__ag.personas.forEach(p => p.presente = v); agPintarLista(); }
function agAnadir(p){
  const P = window.__ag.personas;
  if(p.id ? P.some(x => x.id === p.id) : P.some(x => !x.id && normTxt(x.nombre) === normTxt(p.nombre))) return;
  P.push(Object.assign({ presente: true }, p)); agPintarLista();
}
async function agCargarGrupo(tipo, id){
  if(!id) return;
  let ids = [], nombre = '';
  if(tipo === 'proyecto'){
    const r = await sb.from('proyecto_participantes').select('usuario_id').eq('proyecto_id', id).eq('rol', 'beneficiario');
    ids = (r.data || []).map(x => x.usuario_id).filter(Boolean);
    nombre = ((window.__agProyectos || []).find(p => String(p.id) === String(id)) || {}).nombre || '';
    const v = document.getElementById('ag-proy-vinc'); if(v) v.value = id;
    agTiposMarcar(['Sesión de proyecto']);
  } else {
    const r = await sb.from('cursos_inscripciones').select('usuario_id').eq('curso_id', id).eq('estado', 'inscrito');
    ids = (r.data || []).map(x => x.usuario_id).filter(Boolean);
    nombre = ((window.__agCursos || []).find(c => String(c.id) === String(id)) || {}).nombre || '';
    agTiposMarcar(['Formación']);
  }
  const tit = document.getElementById('ag-titulo'); if(tit && !tit.value) tit.value = nombre;
  window.__ag.origen = tipo; window.__ag.origenId = id; window.__ag.origenNombre = nombre;
  if(!ids.length){ agPintarLista(); alert(acL('Este grupo todavía no tiene personas.', 'Aquest grup encara no té persones.')); return; }
  const r = await sb.from('perfiles').select('id, nombre_completo').in('id', ids);
  (r.data || []).forEach(p => agAnadir({ id: p.id, nombre: p.nombre_completo || '' }));
}
let __agT = null;
function agBuscar(q){
  clearTimeout(__agT);
  const host = document.getElementById('ag-res');
  if(String(q || '').trim().length < 2){ host.innerHTML = ''; return; }
  __agT = setTimeout(async () => {
    const r = await buscarPerfiles(q, 8);
    host.innerHTML = (r.data || []).map(p => `<button type="button" onclick='agAnadir({id:${JSON.stringify(p.id)},nombre:${JSON.stringify(p.nombre_completo || "").replace(/'/g, "&#39;")}});document.getElementById("ag-res").innerHTML="";document.getElementById("ag-q").value=""'>➕ ${escAttr(p.nombre_completo || '')}${p.municipio ? ' · <small>' + escAttr(p.municipio) + '</small>' : ''}</button>`).join('') || `<small class="subtle">${acL('No aparece: añádela como «sin ficha».', 'No hi surt: afegeix-la com a «sense fitxa».')}</small>`;
  }, 250);
}
function agAnadirSinFicha(){
  const i = document.getElementById('ag-sinficha'), n = (i.value || '').trim();
  if(n.length < 3){ i.focus(); return; }
  agAnadir({ id: null, nombre: n }); i.value = '';
}

// ---------- Consentimiento de Logos para personas SIN ficha (SQL-88) ----------
// v357 · Se puede marcar más de un tipo: se guarda como «Formación + Taller (grupal)» (las cifras lo leen por palabras)
function agTipos(){ return Array.from(document.querySelectorAll('input[name="ag-tipo"]:checked')).map(x => x.value); }
function agTipoTxt(){ return agTipos().join(' + '); }
function agTiposMarcar(l){ document.querySelectorAll('input[name="ag-tipo"]').forEach(x => { x.checked = l.includes(x.value); }); }
function agActividad(){ const v = id => ((document.getElementById(id) || {}).value || '').trim(); return [v('ag-titulo') || agTipoTxt(), v('ag-fecha')].filter(Boolean).join(' · '); }
async function agConsGuardar(i, metodo, extra){
  const p = window.__ag.personas[i]; if(!p) return false;
  const fila = Object.assign({ nombre: p.nombre, metodo, actividad: agActividad() || null, fecha: ((document.getElementById('ag-fecha') || {}).value) || isoLocal(), registrado_por_email: CURRENT_USER.email }, extra || {});
  const r = await sb.from('consentimientos_sin_ficha').insert(fila).select('id');
  if(r.error){ alert(/consentimientos_sin_ficha|schema cache|does not exist/i.test(r.error.message || '') ? acL('Falta ejecutar el SQL-88 en Supabase.', 'Cal executar l\'SQL-88 a Supabase.') : r.error.message); return false; }
  p.cons = { metodo, id: ((r.data || [])[0] || {}).id }; agPintarLista(); return true;
}
async function agConsPapel(i){
  const p = window.__ag.personas[i]; if(!p) return;
  if(!confirm(acL(`¿${p.nombre} ha firmado la «Hoja de asistencia y firmas» con la cláusula de protección de datos de Logos?\n\nGuarda el papel firmado en la carpeta de la actividad.`, `${p.nombre} ha signat el «Full d'assistència i signatures» amb la clàusula de protecció de dades de Logos?\n\nGuarda el paper signat a la carpeta de l'activitat.`))) return;
  await agConsGuardar(i, 'papel');
}
async function agConsQr(i){
  const p = window.__ag.personas[i]; if(!p) return;
  if(typeof qrcode === 'undefined'){ alert(acL('No se ha podido cargar el generador de QR. Recarga la página.', 'No s\'ha pogut carregar el generador de QR. Recarrega la pàgina.')); return; }
  const b = new Uint8Array(24); crypto.getRandomValues(b); const token = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  const r = await sb.from('firmas_remotas').insert({ token, nombre: p.nombre, idioma: LANG_I === 'ca' ? 'ca' : 'es', creado_por_email: String(CURRENT_USER.email).toLowerCase() }).select('id');
  if(r.error){ alert(/firmas_remotas|schema cache|does not exist/i.test(r.error.message || '') ? acL('Para firmar con QR falta ejecutar el SQL-81 en Supabase.', 'Per signar amb QR cal executar l\'SQL-81 a Supabase.') : r.error.message); return; }
  const id = (Array.isArray(r.data) ? r.data[0] : r.data || {}).id;
  const url = (typeof acompUrl === 'function' ? acompUrl() : 'https://acompanya.logostgn.cat').replace(/[?#].*$/, '').replace(/\/?$/, '/') + '?firma=' + token;
  const ov = document.createElement('div'); ov.id = 'ag-qr-ov'; ov.className = 'ap-qr-ov'; ov.style.zIndex = '10060';
  ov.innerHTML = `<div class="ap-qr-card"><button type="button" class="link-btn ap-qr-x" onclick="agQrCerrar(true)">✕</button>
    <h3>📱 ${acL('Consentimiento de Logos', 'Consentiment de Logos')} · ${escAttr(p.nombre)}</h3>
    <p class="subtle" style="margin:0 0 10px;">${acL('Que abra la cámara del móvil y apunte al QR. Leerá el consentimiento y firmará con el dedo. No necesita cuenta.', 'Que obri la càmera del mòbil i apunti al QR. Llegirà el consentiment i signarà amb el dit. No cal compte.')}</p>
    <div class="ap-qr-img">${qrSvgDe(url, 7)}</div>
    <div class="ap-qr-est" id="ag-qr-est">⏳ ${acL('Esperando la firma…', 'Esperant la signatura…')}</div>
    <p class="subtle" style="font-size:12px;margin:8px 0 0;">${acL('El QR sirve una sola vez y caduca en 1 hora.', 'El QR serveix una sola vegada i caduca en 1 hora.')}</p></div>`;
  document.body.appendChild(ov);
  const fin = Date.now() + QR_FIRMA_MIN * 60000;
  window.__agQr = { id, timer: setInterval(async () => {
    const q = window.__agQr; if(!q) return;
    if(Date.now() > fin){ clearInterval(q.timer); const e = document.getElementById('ag-qr-est'); if(e) e.innerHTML = '⌛ ' + acL('El QR ha caducado.', 'El QR ha caducat.'); return; }
    const { data } = await sb.from('firmas_remotas').select('estado, firma, cons_tratamiento, cons_cesion, cons_contacto, cons_imagen').eq('id', q.id).maybeSingle();
    if(data && data.estado === 'firmada' && data.firma){
      clearInterval(q.timer);
      const ok = await agConsGuardar(i, 'movil', { firma: data.firma, cons_tratamiento: !!data.cons_tratamiento, cons_cesion: !!data.cons_cesion, cons_contacto: !!data.cons_contacto, cons_imagen: !!data.cons_imagen });
      if(ok){ try { await sb.from('firmas_remotas').delete().eq('id', q.id); } catch(e){} }
      window.__agQr = null;
      const e = document.getElementById('ag-qr-est'); if(e) e.innerHTML = '✅ ' + acL('¡Firmado!', 'Signat!');
      setTimeout(() => agQrCerrar(false), 1200);
    }
  }, 2500) };
}
function agQrCerrar(cancelar){
  const q = window.__agQr;
  if(q){ clearInterval(q.timer); if(cancelar){ try { sb.from('firmas_remotas').update({ estado: 'cancelada' }).eq('id', q.id).then(() => {}, () => {}); } catch(e){} } window.__agQr = null; }
  const o = document.getElementById('ag-qr-ov'); if(o) o.remove();
}
// Hoja de asistencia y firmas (con la cláusula de protección de datos de Logos)
function agHojaFirmas(){
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  const tipo = agTipoTxt();
  const P = window.__ag.personas, filas = P.map(p => p.nombre).concat(Array(Math.max(6, 18 - P.length)).fill(''));
  const fecha = v('ag-fecha') ? new Date(v('ag-fecha') + 'T00:00:00').toLocaleDateString('es-ES') : '';
  const cuerpo = `<div class="logo"><div><b>Logos λ</b><br>Associació Logos · Projectes Socials</div><div style="text-align:right">Hoja de asistencia y firmas<br>${escAttr(tipo)}</div></div>
    <h1>HOJA DE ASISTENCIA Y FIRMAS</h1>
    <table><tr><td class="k">Actividad</td><td>${escAttr(v('ag-titulo'))}</td><td class="k">Fecha</td><td>${escAttr(fecha)}</td></tr>
      <tr><td class="k">Proyecto</td><td>${escAttr(((document.getElementById('ag-proy-vinc') || {}).selectedOptions || [{}])[0].text || '')}</td><td class="k">Duración</td><td>${escAttr(v('ag-dur') ? v('ag-dur') + ' min' : '')}</td></tr></table>
    <p style="font-size:9.5pt;border:1px solid #999;padding:6px 8px;line-height:1.35;"><b>Protección de datos.</b> Responsable: Associació Logos – Projectes Socials (NIF G55725436), C/ de la Pau del Protectorat, 14 – 43004 Tarragona, info@logostgn.cat. Finalidad: gestionar su participación en esta actividad y en los servicios de Logos, y justificarla ante las entidades públicas o privadas que la financian. Legitimación: su consentimiento. Destinatarios: las entidades financiadoras y los organismos públicos que lo requieran legalmente. Derechos: acceso, rectificación, supresión, oposición, limitación y portabilidad en info@logostgn.cat o en la sede; puede reclamar ante la Agencia Española de Protección de Datos (www.aepd.es). <b>Con su firma confirma su asistencia y AUTORIZA el tratamiento de sus datos para estos fines.</b> Puede retirar el consentimiento cuando quiera.</p>
    <table><tr><th style="width:26px">Nº</th><th>Nombre y apellidos</th><th style="width:110px">DNI / NIE</th><th style="width:100px">Teléfono</th><th style="width:170px">Firma</th></tr>
      ${filas.map((n, i) => `<tr style="height:30px"><td class="c">${i + 1}</td><td>${escAttr(n)}</td><td></td><td></td><td></td></tr>`).join('')}</table>
    <div class="firma"><div>Profesional responsable: ${escAttr(CURRENT_USER_NOMBRE || '')}</div><div>Firma del/la profesional</div></div>
    <div class="pie">Associació Logos – Projectes Socials · NIF G55725436 · Carrer de la Pau del Protectorat, 14 · 43004 Tarragona · info@logostgn.cat</div>`;
  if(typeof raImprimir === 'function') raImprimir('Hoja de asistencia y firmas', cuerpo);
}
// Crea las actuaciones (con ficha) y atenciones (sin ficha) de un grupo. Devuelve { con, sin, error }
async function agRegistrar(op){
  const conFicha = op.personas.filter(p => p.id), sinFicha = op.personas.filter(p => !p.id);
  const base = { tecnico_email: CURRENT_USER.email, fecha: op.fecha, categoria: op.categoria, objetivo: op.titulo || null, descripcion: op.descripcion || null,
    resultado: op.logro ? 'conseguido' : null, proyecto_id: op.proyectoId || null };
  if(op.otros && op.otros.length) base.otros_tecnicos = op.otros;
  let error = null;
  if(conFicha.length){
    let filas = conFicha.map(p => Object.assign({ usuario_id: p.id }, base, op.logro ? { proximo_paso: null } : {}));
    if(op.logro) filas = filas.map(f => Object.assign(f, { descripcion: [f.descripcion, '🌱 ' + op.logro].filter(Boolean).join('\n') }));
    let r = await sb.from('actuaciones').insert(filas);
    if(r.error && /otros_tecnicos/.test(r.error.message || '')){ filas.forEach(f => delete f.otros_tecnicos); r = await sb.from('actuaciones').insert(filas); }
    if(r.error && /resultado/.test(r.error.message || '')){ filas.forEach(f => delete f.resultado); r = await sb.from('actuaciones').insert(filas); }
    if(r.error) error = r.error.message;
  }
  if(!error && sinFicha.length){
    let filas = sinFicha.map(p => ({ nombre_referencia: p.nombre, creado_por_email: CURRENT_USER.email, duracion_minutos: op.duracion || null, notas: [op.categoria, op.titulo, op.marca, p.cons ? 'consentimiento: ' + (p.cons.metodo === 'movil' ? 'firmado en el móvil' : 'firmado en papel') : ''].filter(Boolean).join(' · ') || null, programa: 'grupal', otros_tecnicos: op.otros && op.otros.length ? op.otros : null }));
    let r = await sb.from('atenciones').insert(filas);
    if(r.error && /programa|otros_tecnicos/.test(r.error.message || '')){ filas.forEach(f => { delete f.programa; delete f.otros_tecnicos; }); r = await sb.from('atenciones').insert(filas); }
    if(r.error) error = r.error.message;
  }
  return { con: conFicha.length, sin: sinFicha.length, error };
}
async function agGuardar(){
  const err = document.getElementById('ag-err'), fallo = m => { err.innerHTML = `<div class="auth-error">${m}</div>`; };
  const presentes = window.__ag.personas.filter(p => p.presente);
  if(!presentes.length) return fallo(acL('Marca al menos a una persona que haya venido.', 'Marca almenys una persona que hagi vingut.'));
  const sinCons = presentes.filter(p => !p.id && !p.cons);
  if(sinCons.length) return fallo('🔒 ' + acL(`Sin consentimiento firmado no se pueden guardar datos de: ${sinCons.map(p => escAttr(p.nombre)).join(', ')}. Que firme con el QR o en la hoja de papel, o desmárcala.`, `Sense consentiment signat no es poden desar dades de: ${sinCons.map(p => escAttr(p.nombre)).join(', ')}. Que signi amb el QR o al full de paper, o desmarca-la.`));
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  if(!agTipos().length) return fallo(acL('Marca al menos un tipo de actuación (Formación, Taller…).', 'Marca almenys un tipus d\'actuació (Formació, Taller…).'));
  const tipo = agTipoTxt() || 'Sesión grupal';
  const desc = v('ag-desc'), titulo = v('ag-titulo');
  if(!desc && !titulo) return fallo(acL('Escribe el título o qué se ha hecho.', 'Escriu el títol o què s\'ha fet.'));
  const b = document.getElementById('ag-btn'); b.disabled = true; b.textContent = '⏳ ' + acL('Guardando…', 'Desant…');
  const res = await agRegistrar({ personas: presentes, fecha: v('ag-fecha') || isoLocal(), categoria: tipo + ' (grupal)', titulo, descripcion: desc, logro: v('ag-logro'),
    proyectoId: v('ag-proy-vinc') || null, duracion: parseInt(v('ag-dur'), 10) || null, otros: typeof otrosTecValor === 'function' ? otrosTecValor('ag') : [] });
  b.disabled = false; agPintarLista();
  if(res.error) return fallo(escAttr(res.error));
  // si venía de un proyecto, se pasa lista también allí
  if(window.__ag.origen === 'proyecto' && window.__ag.origenId){
    const filas = presentes.filter(p => p.id).map(p => ({ proyecto_id: window.__ag.origenId, usuario_id: p.id, fecha: v('ag-fecha') || isoLocal(), registrado_por_email: CURRENT_USER.email }));
    if(filas.length) try { await sb.from('proyecto_asistencias').upsert(filas, { onConflict: 'proyecto_id,usuario_id,fecha' }); } catch(e){}
  }
  try { sgLimpiar(); } catch(e){}
  const ov = document.getElementById('ag-ov'); if(ov) ov.remove();
  const msg = '✅ ' + acL(`Guardado para ${presentes.length} persona${presentes.length === 1 ? '' : 's'}`, `Desat per a ${presentes.length} persona${presentes.length === 1 ? '' : 'es'}`) + (res.sin ? ' · ' + res.sin + ' ' + acL('sin ficha', 'sense fitxa') : '');
  try { m3Toast(msg); } catch(e){ alert(msg); }
  try { if(window.__usuarioIdVisto && document.getElementById('screen-persona').classList.contains('active')) verPersonaStaff(window.__usuarioIdVisto); } catch(e){}
}

// ---------- Pasar lista en un PROYECTO → también crea la actuación de cada persona (sin duplicar) ----------
(function(){
  const o = window.guardarAsistenciaProyecto; if(typeof o !== 'function') return;
  window.guardarAsistenciaProyecto = async function(proyectoId){
    const fecha = (document.getElementById('asistencia-fecha-input') || {}).value;
    const marcados = Array.from(document.querySelectorAll('[id^="asis-"]')).filter(x => x.checked).map(x => x.id.slice(5));
    const r = await o.apply(this, arguments);
    try {
      if(fecha && marcados.length){
        const nom = ((await sb.from('proyectos').select('nombre').eq('id', proyectoId).maybeSingle()).data || {}).nombre || '';
        const ya = await sb.from('actuaciones').select('usuario_id').eq('proyecto_id', proyectoId).eq('fecha', fecha).eq('categoria', 'Sesión de proyecto (grupal)').in('usuario_id', marcados);
        const yaIds = new Set((ya.data || []).map(x => x.usuario_id));
        const nuevos = marcados.filter(id => !yaIds.has(id));
        if(nuevos.length) await agRegistrar({ personas: nuevos.map(id => ({ id })), fecha, categoria: 'Sesión de proyecto (grupal)', titulo: nom, descripcion: acL('Asistencia a la sesión del proyecto', 'Assistència a la sessió del projecte') + (nom ? ' «' + nom + '»' : ''), proyectoId });
        if(nuevos.length) try { m3Toast('✅ ' + acL(`${nuevos.length} actuación(es) apuntada(s) en las fichas`, `${nuevos.length} actuació(ns) apuntada(es) a les fitxes`)); } catch(e){}
      }
    } catch(e){}
    return r;
  };
})();
// ---------- Pasar lista en una CLASE del Aula Virtual → actuación «Formación» de cada persona presente ----------
(function(){
  const o = window.guardarAsistencia; if(typeof o !== 'function') return;
  window.guardarAsistencia = async function(claseId){
    const pres = Array.from(document.querySelectorAll('[id^="asist-"]')).filter(s => s.value === 'presente').map(s => ({ id: s.dataset.usuario || null, nombre: s.dataset.nombre || '' }));
    const r = await o.apply(this, arguments);
    try {
      if(!pres.length) return r;
      const c = window.__asistenciaClaseActual || {}, tit = c.titulo || '', fecha = isoLocal();
      const marca = 'clase:' + claseId;
      const conId = pres.filter(p => p.id).map(p => p.id);
      const ya = conId.length ? await sb.from('actuaciones').select('usuario_id').eq('categoria', 'Formación (grupal)').eq('objetivo', tit || marca).in('usuario_id', conId) : { data: [] };
      const yaIds = new Set((ya.data || []).map(x => x.usuario_id));
      const yaSin = pres.some(p => !p.id) ? await sb.from('atenciones').select('nombre_referencia').ilike('notas', '%' + marca + '%') : { data: [] };
      const yaNom = new Set((yaSin.data || []).map(x => normTxt(x.nombre_referencia)));
      let conCons = new Set();
      if(pres.some(p => !p.id)){ try { const cs = await sb.from('consentimientos_sin_ficha').select('nombre'); conCons = new Set((cs.data || []).map(x => normTxt(x.nombre))); } catch(e){} }
      const sinConsN = pres.filter(p => !p.id && p.nombre && !conCons.has(normTxt(p.nombre))).length;
      const nuevos = pres.filter(p => p.id ? !yaIds.has(p.id) : (p.nombre && conCons.has(normTxt(p.nombre)) && !yaNom.has(normTxt(p.nombre)))).map(p => p.id ? p : Object.assign({}, p, { cons: { metodo: 'papel' } }));
      if(sinConsN) try { m3Toast('🔒 ' + acL(`${sinConsN} persona(s) sin ficha no cuentan hasta que firmen el consentimiento de Logos`, `${sinConsN} persona(es) sense fitxa no compten fins que signin el consentiment de Logos`)); } catch(e){}
      if(nuevos.length) await agRegistrar({ personas: nuevos, fecha, categoria: 'Formación (grupal)', titulo: tit || marca, descripcion: acL('Asistencia a la clase', 'Assistència a la classe') + (tit ? ' «' + tit + '»' : ''), marca });
    } catch(e){}
    return r;
  };
})();
