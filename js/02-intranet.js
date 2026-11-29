// =====================================================================================
// v135 · HISTÓRICO COMO FICHAS SIN CUENTA + ESTADÍSTICAS DE PERSONAS + MEMORIA DE IMPACTO
// =====================================================================================

// ---------- 1) Histórico dentro de «Personas usuarias» (fichas sin cuenta, consentimiento en papel) ----------
let HIST_CONS = false;                 // true cuando existe el SQL 38 (consentimiento_papel, perfil_id)
let __personasFiltro = 'todas';        // todas | cuenta | papel
window.__personasHistUnif = null;      // fichas del histórico ya unificadas (una por persona)

const pNormDni = v => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const pSoloDigitos = v => String(v || '').replace(/\D/g, '');

// Trae todas las filas pidiendo varias tandas de 1000 A LA VEZ (antes, una detrás de otra)
async function traerTodoParalelo(fabrica, aLaVez){
  const n = aLaVez || 4, todo = [];
  for(let base = 0; base < 60000; base += 1000 * n){
    const r = await Promise.all(Array.from({ length: n }, (_, k) => fabrica(base + k * 1000, base + k * 1000 + 999)));
    for(const x of r){ if(x.error) return { error: x.error, data: todo }; todo.push(...(x.data || [])); if(!x.data || x.data.length < 1000) return { data: todo }; }
  }
  return { data: todo };
}
window.__histCacheLista = null;   // { t, filas, cons }: el histórico casi no cambia; se guarda 5 minutos
async function histCargarParaLista(){
  if(!HISTORICAS_OK) return [];
  const c = window.__histCacheLista;
  if(c && Date.now() - c.t < 5 * 60000){ HIST_CONS = c.cons; return c.filas; }
  const filas = await histCargarParaListaServidor();
  window.__histCacheLista = { t: Date.now(), filas, cons: HIST_CONS };
  return filas;
}
async function histCargarParaListaServidor(){
  const base = 'id, codigo, anio, fecha_alta, nombre_completo, dni_nie, telefono, email, municipio, sexo, fecha_nacimiento, edad_alta, nacionalidad, tipo, servicio, proyecto'
    + (HIST_V2 ? ', cp' : '') + (HIST_ETHOS ? ', ethos' : '');
  let res = await traerTodoParalelo((a, b) => sb.from('personas_historicas').select(base + ', consentimiento_papel, consentimiento_fecha, perfil_id').order('id', { ascending: true }).range(a, b));
  if(res.error){ HIST_CONS = false; res = await traerTodoParalelo((a, b) => sb.from('personas_historicas').select(base).order('id', { ascending: true }).range(a, b)); }
  else HIST_CONS = true;
  return res.error ? [] : (res.data || []);
}
// Una ficha por persona: une los registros de varios años y quita a quien ya tiene cuenta (mismo DNI o cuenta activada)
function histUnificar(perfiles, filas){
  const dniPerfil = new Set((perfiles || []).map(p => pNormDni(p.dni_nie)).filter(d => d.length >= 5));
  const idsPerfil = new Set((perfiles || []).map(p => p.id));
  const pila = n => normTxt(n || '').split(/\s+/)[0] || '';
  const telPila = new Set((perfiles || []).map(p => { const t = pSoloDigitos(p.telefono).slice(-9); return t.length >= 9 ? t + '|' + pila(p.nombre_completo) : ''; }).filter(Boolean));
  const grupos = {};
  (filas || []).forEach(h => {
    if(!h.nombre_completo) return;
    if(h.perfil_id && idsPerfil.has(h.perfil_id)) return;
    const d = pNormDni(h.dni_nie);
    if(d.length >= 5 && dniPerfil.has(d)) return;
    { const t = pSoloDigitos(h.telefono).slice(-9); if(t.length >= 9 && telPila.has(t + '|' + pila(h.nombre_completo))) return; }   // v253: misma persona (teléfono + nombre)
    const k = d.length >= 5 ? 'd:' + d : 'n:' + normTxt(h.nombre_completo).replace(/\s+/g, ' ').trim() + '|' + pSoloDigitos(h.telefono);
    (grupos[k] = grupos[k] || []).push(h);
  });
  return Object.values(grupos).map(rows => {
    rows.sort((a, b) => String(a.fecha_alta || (a.anio ? a.anio + '-12-31' : '9999')).localeCompare(String(b.fecha_alta || (b.anio ? b.anio + '-12-31' : '9999'))));
    const ult = rows[rows.length - 1], pri = rows[0];
    const val = k => { for(let i = rows.length - 1; i >= 0; i--){ const v = rows[i][k]; if(v !== null && v !== undefined && String(v).trim() !== '') return v; } return null; };
    rows.forEach(r => { __histCache[r.id] = r; });
    const anios = [...new Set(rows.map(r => r.anio).filter(Boolean))].sort();
    const conF = rows.map(r => r.fecha_alta).filter(Boolean).sort();
    return {
      __hist: true, id: 'h:' + ult.id, histId: ult.id, histIds: rows.map(r => r.id), registros: rows.length,
      nombre_completo: val('nombre_completo'), dni_nie: val('dni_nie'), telefono: val('telefono'), email: val('email'), municipio: val('municipio'),
      codigo_postal: val('cp'), sexo: histSexo(val('sexo')) || val('sexo'), fecha_nacimiento: val('fecha_nacimiento'), edad_alta: val('edad_alta'),
      nacionalidad: val('nacionalidad'), servicio: val('servicio'), proyecto: val('proyecto'), codigo: val('codigo'),
      fecha_alta: conF[0] || null, anio_alta: conF[0] ? Number(conF[0].slice(0, 4)) : (anios[0] || null), anios,
      consentimiento_papel: rows.every(r => r.consentimiento_papel !== false),
      regs: rows.map(r => ({ anio: Number(r.anio) || (r.fecha_alta ? Number(String(r.fecha_alta).slice(0, 4)) : null), txt: [r.servicio, r.proyecto, r.tipo].filter(Boolean).join(' · ') })),
      consentimiento_fecha: rows.map(r => r.consentimiento_fecha).filter(Boolean).sort()[0] || conF[0] || null
    };
  });
}
function personasFiltradas(){
  const t = __personasTodas || [];
  if(__personasFiltro === 'cuenta') return t.filter(p => !p.__hist);
  if(__personasFiltro === 'papel') return t.filter(p => p.__hist);
  if(__personasFiltro === 'sinatencion') return t.filter(p => !p.__hist && window.__conAtencion && !window.__conAtencion.has(p.id));
  return t;
}
function personasResumenTxt(lista){
  const esCA = LANG_I === 'ca', h = lista.filter(p => p.__hist).length, c = lista.length - h;
  return `${lista.length.toLocaleString()} ${esCA ? 'persones' : 'personas'}${h ? ` · ${c.toLocaleString()} ${esCA ? 'amb compte' : 'con cuenta'} · ${h.toLocaleString()} ${esCA ? 'fitxa sense compte (paper)' : 'ficha sin cuenta (papel)'}` : ''}`;
}
function personasFiltroHtml(){
  const esCA = LANG_I === 'ca';
  const hayHist = window.__personasHistUnif && window.__personasHistUnif.length;
  const nSin = window.__conAtencion ? (__personasTodas || []).filter(p => !p.__hist && !window.__conAtencion.has(p.id)).length : 0;
  if(!hayHist && !nSin) return '';
  const op = [['todas', esCA ? 'Totes' : 'Todas'], ...(hayHist ? [['cuenta', esCA ? 'Amb compte' : 'Con cuenta'], ['papel', esCA ? 'Sense compte · consentiment en paper' : 'Sin cuenta · consentimiento en papel']] : []), ...(nSin ? [['sinatencion', `⚠️ ${esCA ? 'Sense fitxa d\'atenció' : 'Sin ficha de atención'} (${nSin})`]] : [])];
  return `<label class="subtle" style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin:0 0 10px;">${esCA ? 'Mostrar' : 'Mostrar'}
    <select style="width:auto;max-width:300px;padding:5px 8px;font-size:12.5px;" onchange="__personasFiltro=this.value;pintarListaPersonas((document.getElementById('personas-buscar')||{}).value||'')">${op.map(([k, t]) => `<option value="${k}"${__personasFiltro === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
}
function filaPersonaHist(p){
  const esCA = LANG_I === 'ca';
  const alta = p.fecha_alta ? ' · ' + (esCA ? 'alta ' : 'alta ') + fechaCorta(p.fecha_alta) : '';
  const anys = p.anios && p.anios.length ? ' · ' + (esCA ? 'històric ' : 'histórico ') + p.anios.join(', ') : '';
  return `<div class="panel-stat-row"><span>${escAttr(p.nombre_completo)} <span class="chip" style="font-size:10px;background:#EEF2F7;color:var(--navy);" title="${esCA ? 'Va signar el consentiment en paper. No té compte a Logos Acompanya.' : 'Firmó el consentimiento en papel. No tiene cuenta en Logos Acompanya.'}">📄 ${p.consentimiento_papel ? (esCA ? 'Consentiment en paper' : 'Consentimiento en papel') : (esCA ? 'Sense consentiment' : 'Sin consentimiento')}</span><br><span class="subtle" style="font-size:11px;margin:0;">${escAttr(p.municipio || '')}${p.telefono ? ' · ' + escAttr(p.telefono) : ''}${alta}${anys}</span></span><button class="link-btn" style="font-size:12px;" onclick="histVer('${p.histId}')">${TI[LANG_I].ver}</button></div>`;
}
function filaPersonaUnif(p){ return p.__hist ? filaPersonaHist(p) : filaPersonaActual(p); }

// Ficha del histórico: consentimiento y botón para activar su cuenta
function histVerExtraHtml(p){
  const esCA = LANG_I === 'ca';
  const unif = (window.__personasHistUnif || []).find(x => x.histIds && x.histIds.includes(p.id));
  const fecha = (unif && unif.consentimiento_fecha) || p.consentimiento_fecha || p.fecha_alta;
  const firmado = p.consentimiento_papel !== false;
  return `<div class="panel-card" style="margin:0 0 10px;padding:10px 12px;background:${firmado ? 'var(--good-soft,#E8F5EC)' : 'var(--alert-soft)'};">
      <strong>${firmado ? '✅ ' + (esCA ? 'Consentiment signat en paper' : 'Consentimiento firmado en papel') : '⚠️ ' + (esCA ? 'Consentiment pendent' : 'Consentimiento pendiente')}</strong>${firmado && fecha ? ` · ${fechaCorta(fecha)}` : ''}
      <div class="subtle" style="font-size:12px;margin:4px 0 0;">${esCA ? 'Fitxa sense compte: és a «Persones usuàries» i a les estadístiques, però no té usuari a Logos Acompanya.' : 'Ficha sin cuenta: aparece en «Personas usuarias» y en las estadísticas, pero no tiene usuario en Logos Acompanya.'}${unif && unif.registros > 1 ? ' ' + (esCA ? `Té ${unif.registros} registres (${unif.anios.join(', ')}).` : `Tiene ${unif.registros} registros (${unif.anios.join(', ')}).`) : ''}</div>
      ${p.datos && p.datos.consentimiento_archivo ? `<button class="link-btn" style="font-size:12px;margin:6px 10px 0 0;" data-r="${escAttr(p.datos.consentimiento_archivo)}" onclick="histVerConsentimiento(this.dataset.r)">📷 ${esCA ? 'Veure el paper signat' : 'Ver el papel firmado'}</button>` : ''}
      ${HIST_CONS && IS_ADMIN ? `<button class="link-btn" style="font-size:12px;margin:6px 0 0;" onclick="histMarcarConsentimiento('${p.id}', ${firmado ? 'false' : 'true'})">✏️ ${firmado ? (esCA ? 'Corregir: encara no l\'ha signat' : 'Corregir: todavía no lo ha firmado') : (esCA ? 'Marcar com a signat en paper' : 'Marcar como firmado en papel')}</button>` : ''}
    </div>
    ${histContactoHtml(unif || p)}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px;">
      ${firmado ? `<button class="primary-btn" style="width:100%;margin:0 0 2px;font-size:15px;" onclick="histFichaTrabajo('${p.id}')">📂 ${esCA ? 'Obrir la seva fitxa de treball (atencions, actuacions…)' : 'Abrir su ficha de trabajo (atenciones, actuaciones…)'}</button>
      <div class="subtle" style="width:100%;font-size:11.5px;margin:0 0 4px;">${esCA ? 'Ja va signar en paper: no cal que torni a signar ni que sigui aquí.' : 'Ya firmó en papel: no hace falta que vuelva a firmar ni que esté aquí.'}</div>` : ''}
      <button class="primary-btn" style="width:auto;margin:0;" onclick="histDarCita('${p.id}')">📅 ${esCA ? 'Donar-li cita' : 'Darle cita'}</button>
      <button class="primary-btn" style="width:auto;margin:0;background:var(--good);" onclick="histActivarCuenta('${p.id}')">🖊️ ${esCA ? 'Activar-li el compte (alta presencial)' : 'Activar su cuenta (alta presencial)'}</button>
    </div>`;
}
// Personas sin cuenta: se las contacta por teléfono, WhatsApp o correo (no pueden recibir avisos en Logos Acompanya)
function histContactoHtml(p){
  if(!p || (!p.telefono && !p.email)) return `<p class="subtle" style="font-size:12px;margin:0 0 10px;">${acL('Sin teléfono ni correo en la ficha: para avisarle de una cita habrá que conseguir un contacto.', 'Sense telèfon ni correu a la fitxa: per avisar-la d\'una cita caldrà aconseguir un contacte.')}</p>`;
  const tel = String(p.telefono || '').replace(/[^\d+]/g, '');
  return `<div class="cita-acciones" style="margin:0 0 10px;">
    ${tel ? `<a class="cita-acc" style="text-decoration:none;" href="tel:${escAttr(tel)}">📞 ${acL('Llamar', 'Trucar')}</a>` : ''}
    ${tel ? `<a class="cita-acc" style="text-decoration:none;color:#1E9E52;" target="_blank" rel="noopener" href="${escAttr(enlaceWhatsApp(p.telefono, p.nombre_completo))}">💬 WhatsApp</a>` : ''}
    ${p.email ? `<a class="cita-acc" style="text-decoration:none;" href="mailto:${escAttr(p.email)}?subject=${encodeURIComponent('Logos')}">✉️ ${acL('Correo', 'Correu')}</a>` : ''}
  </div>`;
}
function histDarCita(id){
  const p = __histCache[id]; if(!p) return;
  const unif = (window.__personasHistUnif || []).find(x => x.histIds && x.histIds.includes(id)) || p;
  histCerrar();
  abrirNuevaCitaStaff(null, unif.nombre_completo, { hist: { id, nombre: unif.nombre_completo || '', telefono: unif.telefono || '', email: unif.email || '' } });
}
// Abre la ficha del histórico desde una cita (aunque no esté en la lista cargada)
async function histVerDesdeCita(id){
  if(!id) return;
  if(!__histCache[id]){ const { data } = await sb.from('personas_historicas').select('*').eq('id', id).maybeSingle(); if(!data){ alert(acL('No se ha encontrado la ficha.', 'No s\'ha trobat la fitxa.')); return; } __histCache[id] = data; }
  histVer(id);
}
// Datos para pintar una cita: persona con cuenta (perfiles) o ficha sin cuenta (nombre y teléfono guardados en la cita)
function citaPersona(c, perfiles){
  if(c.usuario_id && perfiles[c.usuario_id]) return perfiles[c.usuario_id];
  if(!c.usuario_id && (c.nombre_contacto || c.historico_id)) return { nombre_completo: c.nombre_contacto || '', telefono: c.telefono_contacto || '', email: c.email_contacto || '', sinCuenta: true };
  return {};
}
function chipSinCuenta(p){ return p && p.sinCuenta ? ` <span class="chip" style="font-size:10px;background:#EEF2F7;color:var(--navy);">📄 ${acL('sin cuenta', 'sense compte')}</span>` : ''; }
function botonFichaCita(c, origen){
  if(c.usuario_id) return `<button class="link-btn" style="font-size:12px;margin-top:8px;" onclick="verPersonaStaff('${c.usuario_id}','${origen}')">${TI[LANG_I].verInfoCompleta}</button>`;
  if(c.historico_id) return `<button class="link-btn" style="font-size:12px;margin-top:8px;" onclick="histVerDesdeCita('${escAttr(c.historico_id)}')">📄 ${acL('Ver ficha (sin cuenta)', 'Veure fitxa (sense compte)')}</button>`;
  return '';
}
async function histMarcarConsentimiento(id, valor){
  const unif = (window.__personasHistUnif || []).find(x => x.histIds && x.histIds.includes(id));
  const ids = unif ? unif.histIds : [id];
  const { error } = await sb.from('personas_historicas').update({ consentimiento_papel: !!valor }).in('id', ids);
  if(error){ alert(error.message); return; }
  ids.forEach(i => { if(__histCache[i]) __histCache[i].consentimiento_papel = !!valor; });
  window.__histCacheLista = null;
  if(unif) unif.consentimiento_papel = !!valor;
  if(__histCache[id] && document.getElementById('hist-overlay')) histVer(id);
}
function histActivarCuenta(id){
  const p = __histCache[id]; if(!p) return;
  const unif = (window.__personasHistUnif || []).find(x => x.histIds && x.histIds.includes(id)) || p;
  histCerrar();
  showScreen('altapresencial'); renderAltaPresencial();
  window.__histActivarId = id;
  const pon = (i, v) => { const el = document.getElementById(i); if(el && v) el.value = v; };
  pon('ap-nombre', unif.nombre_completo); pon('ap-telefono', unif.telefono); pon('ap-dni', unif.dni_nie); pon('ap-email', unif.email); pon('ap-municipio', unif.municipio); pon('ap-sexo', histSexo(unif.sexo) || '');
  const cont = document.getElementById('altapresencial-content');
  if(cont) cont.insertAdjacentHTML('afterbegin', `<div class="info-box info-box-gold" style="margin-bottom:12px;">📄 ${acL('Estás activando la cuenta de una persona del histórico. Hemos rellenado sus datos; al terminar, su ficha antigua quedará unida a la nueva cuenta (fecha de alta, sexo, nacionalidad…).', 'Estàs activant el compte d\'una persona de l\'històric. Hem omplert les seves dades; en acabar, la fitxa antiga quedarà unida al compte nou (data d\'alta, sexe, nacionalitat…).')}</div>`);
}
// Tras crear la cuenta: une la ficha del histórico con el perfil nuevo y le pasa los datos que faltan
// v253: ¿esta persona ya tiene una ficha SIN CUENTA (consentimiento en papel o histórico)? Mismo DNI/NIE, o mismo teléfono y mismo nombre de pila
async function apBuscarFichaPapel(nombre, telefono, dni){
  if(typeof HISTORICAS_OK !== 'undefined' && !HISTORICAS_OK) return null;
  const nd = pNormDni(dni), nt = pSoloDigitos(telefono).slice(-9), pila = normTxt(nombre).split(/\s+/)[0] || '';
  const ors = [nd.length >= 5 ? `dni_nie.ilike.%${nd.slice(-7)}%` : '', nt.length >= 9 ? `telefono.ilike.%${nt.slice(-9)}%` : ''].filter(Boolean).join(',');
  if(!ors) return null;
  const { data, error } = await sb.from('personas_historicas').select('*').or(ors).limit(20);
  if(error || !data) return null;
  const libres = data.filter(h => !h.perfil_id);
  return libres.find(h => nd.length >= 5 && pNormDni(h.dni_nie) === nd)
    || libres.find(h => nt.length >= 9 && pSoloDigitos(h.telefono).slice(-9) === nt && (normTxt(h.nombre_completo).split(/\s+/)[0] || '') === pila)
    || null;
}
// v299 · Todos los datos del histórico (columnas y «otros datos del archivo») traducidos a los campos de la ficha
const HIST_A_FICHA_TXT = { telefono: ['Teléfono', 'Telèfon'], email: ['Correo', 'Correu'], calle: ['Dirección', 'Adreça'], codigo_postal: ['Código postal', 'Codi postal'], municipio: ['Municipio', 'Municipi'], provincia: ['Provincia', 'Província'],
  sexo: ['Sexo', 'Sexe'], fecha_nacimiento: ['Fecha de nacimiento', 'Data de naixement'], nacionalidad: ['Nacionalidad', 'Nacionalitat'], situacion_regularizacion: ['Situación de regularización', 'Situació de regularització'],
  personas_hogar: ['Personas en el hogar', 'Persones a la llar'], numero_hijos: ['Número de hijos', 'Nombre de fills'], situacion_laboral: ['Situación laboral', 'Situació laboral'], nivel_estudios: ['Nivel de estudios', 'Nivell d\'estudis'],
  discapacidad_reconocida: ['Discapacidad reconocida', 'Discapacitat reconeguda'], porcentaje_discapacidad: ['% de discapacidad', '% de discapacitat'], ethos: ['ETHOS', 'ETHOS'], fecha_alta: ['Fecha de alta', 'Data d\'alta'] };
// Lo que conviene tener en toda ficha (para decir qué falta completar)
const FICHA_IMPRESCINDIBLES = ['sexo', 'fecha_nacimiento', 'nacionalidad', 'situacion_regularizacion', 'calle', 'codigo_postal', 'municipio', 'personas_hogar', 'numero_hijos', 'situacion_laboral', 'nivel_estudios'];
function histFechaISO(v){
  const t = String(v || '').trim(); if(!t) return null;
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/); if(m){ let y = Number(m[3]); if(y < 100) y += y > 30 ? 1900 : 2000; const d = `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`; return isNaN(new Date(d + 'T00:00:00')) ? null : d; }
  return null;
}
function histDatosParaFicha(rows){
  rows = (rows || []).slice().sort((a, b) => String(a.fecha_alta || a.anio || '').localeCompare(String(b.fecha_alta || b.anio || '')));
  const ult = k => { for(let i = rows.length - 1; i >= 0; i--){ const v = rows[i][k]; if(v !== null && v !== undefined && String(v).trim() !== '') return v; } return null; };
  const out = {};
  const pon = (k, v) => { if(v === null || v === undefined || String(v).trim() === '' || out[k] !== undefined) return; out[k] = v; };
  pon('telefono', ult('telefono'));
  { const e = String(ult('email') || '').trim(); if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) pon('email', e.toLowerCase()); }
  pon('municipio', ult('municipio') ? estMunicipio(ult('municipio')) : null);
  pon('codigo_postal', ult('cp') || ult('codigo_postal'));
  pon('sexo', histSexo(ult('sexo')));
  pon('fecha_nacimiento', histFechaISO(ult('fecha_nacimiento')));
  pon('nacionalidad', ult('nacionalidad'));
  pon('ethos', ult('ethos'));
  { const f = rows.map(r => histFechaISO(r.fecha_alta)).filter(Boolean).sort()[0]; if(f) pon('fecha_alta', f); }
  // «Otros datos del archivo» (columnas del Excel importado)
  const extra = []; rows.forEach(r => { if(r.datos && typeof r.datos === 'object') Object.entries(r.datos).forEach(([k, v]) => extra.push([k, v])); });
  const n = x => normTxt(String(x == null ? '' : x)).trim();
  const num = v => { const m = String(v).match(/\d+/); return m ? Number(m[0]) : null; };
  for(let i = extra.length - 1; i >= 0; i--){
    const [k0, v0] = extra[i]; const k = n(k0), v = n(v0); if(!v || /^(no consta|nc|n\/c|-|desconocido)$/.test(v)) continue;
    if(/(direcc|adreca|domicili|calle|carrer|^via$)/.test(k)) pon('calle', String(v0).trim());
    else if(/(provinc)/.test(k)) pon('provincia', String(v0).trim());
    else if(/(codi.*postal|codigo.*postal|^c\.?p\.?$)/.test(k)) pon('codigo_postal', String(v0).trim());
    else if(/(laboral|ocupaci|situacio.*feina|trabaj|emple|feina)/.test(k)) pon('situacion_laboral', String(v0).trim());
    else if(/(estudi|nivel.*form|formacio.*academ|escolar)/.test(k)){
      const e = /sin estud|sense estud|^no$|analfab/.test(v) ? 'sin_estudios' : /univers|grau|grado univ|licenc|master|doctor/.test(v) ? 'universitarios' : /bachill|batxill|fp|formacio prof|formacion prof|cicle|ciclo|grado medio|grado superior/.test(v) ? 'bachillerato_fp' : /eso|secundar|graduat escolar|graduado escolar/.test(v) ? 'eso' : /primar/.test(v) ? 'primaria' : null;
      if(e && PERSONA_ESTUDIOS[e]) pon('nivel_estudios', e);
    }
    else if(/(hijo|fill)/.test(k) && num(v0) !== null) pon('numero_hijos', num(v0));
    else if(/(convivi|hogar|llar|unitat familiar|unidad familiar|membres|miembros|persones a casa|personas en casa)/.test(k) && num(v0) !== null) pon('personas_hogar', num(v0));
    else if(/(regulari|administrativ|permis|residenc|documentaci)/.test(k)){
      const r = /irregular|sense papers|sin papeles/.test(v) ? 'irregular' : /tramit|en curs|en curso|pendent|pendiente/.test(v) ? 'en_tramite' : /regular|residen|permis|nie|nacional|dni|arraigo|arrelament|asil|proteccio/.test(v) ? 'regularizada' : null;
      if(r && PERSONA_REGULARIZACION[r]) pon('situacion_regularizacion', r);
    }
    else if(/(discapac|minusval)/.test(k)){
      const pct = String(v0).match(/(\d{1,3})\s*%/); if(pct) pon('porcentaje_discapacidad', Number(pct[1]));
      if(/^(si|sí|yes|true|1)\b/.test(v) || pct) pon('discapacidad_reconocida', true); else if(/^(no|false|0)\b/.test(v)) pon('discapacidad_reconocida', false);
    }
  }
  if(out.nivel_estudios && !PERSONA_ESTUDIOS[out.nivel_estudios]) delete out.nivel_estudios;
  return out;
}
function histDatosResumenHtml(datos){
  const ca = LANG_I === 'ca', ks = Object.keys(datos).filter(k => HIST_A_FICHA_TXT[k]);
  if(!ks.length) return '';
  const val = (k, v) => k === 'sexo' ? personaOpcion(v, PERSONA_SEXO) : k === 'nivel_estudios' ? personaOpcion(v, PERSONA_ESTUDIOS) : k === 'situacion_regularizacion' ? personaOpcion(v, PERSONA_REGULARIZACION) : (k === 'fecha_nacimiento' || k === 'fecha_alta') ? new Date(v + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha) : typeof v === 'boolean' ? (v ? (ca ? 'Sí' : 'Sí') : 'No') : String(v);
  return `<div class="ap-hist-datos"><strong>📄 ${ca ? 'Dades que ja tenim del seu històric · passaran soles a la fitxa nova:' : 'Datos que ya tenemos de su histórico · pasarán solos a la ficha nueva:'}</strong>
    <div class="ap-hd-l">${ks.map(k => `<span><small>${HIST_A_FICHA_TXT[k][ca ? 1 : 0]}</small>${escAttr(val(k, datos[k]))}</span>`).join('')}</div></div>`;
}
// v300 · Lo que se apuntó cuando la persona aún no tenía cuenta pasa a su ficha:
//  · citas pedidas desde su ficha del histórico (historico_id) → se ven en su ficha nueva
//  · atenciones de «persona sin cuenta» con su MISMO nombre completo → cuentan como suyas (y no como otra persona en las estadísticas)
async function unirLoAnteriorSinCuenta(usuarioId, nombres, histIds){
  const res = { citas: 0, atenciones: 0 }; if(!usuarioId) return res;
  const hids = [...new Set((histIds || []).filter(Boolean).map(String))];
  if(hids.length){ try { const r = await sb.from('citas').update({ usuario_id: usuarioId }).in('historico_id', hids).is('usuario_id', null).select('id'); if(!r.error) res.citas = (r.data || []).length; } catch(e){} }
  const claves = [...new Set((nombres || []).map(n => estClaveNombre(n)).filter(k => k.split(' ').length >= 2 && k.length >= 6))];
  if(claves.length){
    try {
      const pilas = [...new Set(claves.map(k => k.split(' ')[0]))];
      const { data } = await sb.from('atenciones').select('id, nombre_referencia').is('usuario_id', null).or(pilas.map(x => `nombre_referencia.ilike.%${x}%`).join(',')).limit(200);
      const ids = (data || []).filter(a => claves.includes(estClaveNombre(a.nombre_referencia))).map(a => a.id);
      if(ids.length){ const r = await sb.from('atenciones').update({ usuario_id: usuarioId }).in('id', ids).is('usuario_id', null).select('id'); if(!r.error) res.atenciones = (r.data || []).length; }
    } catch(e){}
  }
  return res;
}
async function histVincularPerfil(histId, usuarioId){
  const unif = (window.__personasHistUnif || []).find(x => x.histIds && x.histIds.includes(histId));
  const p = unif || __histCache[histId]; if(!usuarioId) return null;
  let ids = unif ? unif.histIds.slice() : [histId];
  // todas las filas de esa persona en el histórico (mismo DNI), con sus «otros datos»
  let rows = [];
  try {
    const base = p || (await sb.from('personas_historicas').select('*').eq('id', histId).maybeSingle()).data || {};
    const nd = pNormDni(base.dni_nie);
    const q = nd.length >= 5 ? sb.from('personas_historicas').select('*').or(`id.in.(${ids.join(',')}),dni_nie.ilike.%${nd.slice(-7)}%`) : sb.from('personas_historicas').select('*').in('id', ids);
    const { data } = await q; rows = (data || []).filter(r => r.id === histId || ids.includes(r.id) || (nd.length >= 5 && pNormDni(r.dni_nie) === nd));
    rows = rows.filter(r => !r.perfil_id || r.perfil_id === usuarioId);
    ids = [...new Set(ids.concat(rows.map(r => r.id)))];
  } catch(e){ rows = p ? [p] : []; }
  try { await sb.from('personas_historicas').update({ perfil_id: usuarioId }).in('id', ids); } catch(e){}
  window.__histCacheLista = null;
  const datos = histDatosParaFicha(rows.length ? rows : (p ? [p] : []));
  if(!FECHA_ALTA_OK) delete datos.fecha_alta;
  // no se pisa nada de lo que ya tiene la ficha (lo escrito en el alta manda)
  const { data: actual } = await sb.from('perfiles').select('*').eq('id', usuarioId).maybeSingle();
  const vacio = v => v === null || v === undefined || String(v).trim() === '';
  const cambios = {}; Object.keys(datos).forEach(k => { if(!actual || !(k in actual) || vacio(actual[k])) cambios[k] = datos[k]; });
  if(actual && /@(sin-correo|provisional|logos-provisional)|^provisional/i.test(String(actual.email || '')) && datos.email) cambios.email = datos.email;
  let copiados = [];
  if(Object.keys(cambios).length){
    let r = await sb.from('perfiles').update(cambios).eq('id', usuarioId);
    if(r.error){   // alguna columna no existe en esta base de datos: se prueba campo a campo
      for(const k of Object.keys(cambios)){ const r1 = await sb.from('perfiles').update({ [k]: cambios[k] }).eq('id', usuarioId); if(!r1.error) copiados.push(k); }
    } else copiados = Object.keys(cambios);
  }
  const final = Object.assign({}, actual || {}, ...copiados.map(k => ({ [k]: cambios[k] })));
  const faltan = FICHA_IMPRESCINDIBLES.filter(k => vacio(final[k]));
  window.__personasHistUnif = null;
  const unidos = await unirLoAnteriorSinCuenta(usuarioId, rows.map(r => r.nombre_completo).concat(p && p.nombre_completo ? [p.nombre_completo] : []), ids);
  return { copiados, faltan, filas: rows.length, unidos };
}

// ---------- 2) ESTADÍSTICAS DE PERSONAS (sexo, edad, nacionalidad, municipio, año) ----------
const EST_TRAMOS = ['0-17', '18-24', '25-29', '30-44', '45-54', '55-64', '65+'];
const NAC_MAPA = [
  [/^(espan|spain|espa$)/, 'España'], [/^(marr|moroc|marroqu)/, 'Marruecos'], [/^seneg/, 'Senegal'], [/^colomb/, 'Colombia'], [/^(ucra|ukra)/, 'Ucrania'],
  [/^(ruman|romani|roman[ae]s|rumana)/, 'Rumanía'], [/^(argel|alger)/, 'Argelia'], [/^pakist/, 'Pakistán'], [/^hondur/, 'Honduras'], [/^venez/, 'Venezuela'],
  [/^peru/, 'Perú'], [/^ecuad/, 'Ecuador'], [/^bolivi/, 'Bolivia'], [/^argent/, 'Argentina'], [/^nigeri/, 'Nigeria'], [/^gambi/, 'Gambia'], [/^mali/, 'Mali'],
  [/^ghan/, 'Ghana'], [/^guinea ec/, 'Guinea Ecuatorial'], [/^guin/, 'Guinea'], [/^(rusi|russ|rus$|rusa)/, 'Rusia'], [/^(china|xina|chin)/, 'China'],
  [/^bangl/, 'Bangladés'], [/^paragu/, 'Paraguay'], [/^(rep.*domin|domin)/, 'República Dominicana'], [/^cub/, 'Cuba'], [/^bras/, 'Brasil'], [/^chil/, 'Chile'],
  [/^maurit/, 'Mauritania'], [/^(india|indi$)/, 'India'], [/^georg/, 'Georgia'], [/^armen/, 'Armenia'], [/^ital/, 'Italia'], [/^(franc|fran[cç]a)/, 'Francia'],
  [/^portug/, 'Portugal'], [/^bulgar/, 'Bulgaria'], [/^ruand|^rwand/, 'Ruanda'], [/^camer/, 'Camerún'], [/^costa de marfil|^costa d.ivori|^ivory/, 'Costa de Marfil'],
  [/^nicarag/, 'Nicaragua'], [/^salvad|^el salvad/, 'El Salvador'], [/^guatem/, 'Guatemala'], [/^mexic|^mejic/, 'México'], [/^urugu/, 'Uruguay'], [/^tunez|^tunisi|^tuni/, 'Túnez'],
  [/^egipt|^egypt/, 'Egipto'], [/^siria|^syri/, 'Siria'], [/^afgan|^afghan/, 'Afganistán'], [/^iran/, 'Irán'], [/^irak|^iraq/, 'Irak'], [/^filipin/, 'Filipinas'], [/^polon|^polsk/, 'Polonia'],
  [/^aleman|^alemany|^german/, 'Alemania'], [/^reino unido|^regne unit|^uk$|^brit/, 'Reino Unido']
];
function estNacionalidad(v){
  const s = normTxt(v).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if(!s || /^(no consta|nc|n\/c|desconoc|sin dato|-)$/.test(s)) return '';
  const m = NAC_MAPA.find(([re]) => re.test(s));
  if(m) return m[1];
  return String(v).trim().toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
}
function estMunicipio(v){
  const s = String(v || '').trim(); if(!s) return '';
  return s.toLowerCase().replace(/(^|[\s'·-])\S/g, c => c.toUpperCase());
}
function estEdad(fnac, ref, edadDada){
  let e = null;
  if(fnac){ const n = new Date(String(fnac).slice(0, 10) + 'T00:00:00'), r = ref ? new Date(String(ref).slice(0, 10) + 'T00:00:00') : new Date();
    if(!isNaN(n) && !isNaN(r)){ e = r.getFullYear() - n.getFullYear(); if(r.getMonth() < n.getMonth() || (r.getMonth() === n.getMonth() && r.getDate() < n.getDate())) e--; } }
  if((e === null || isNaN(e)) && edadDada !== null && edadDada !== undefined && edadDada !== '') e = Number(edadDada);
  if(e === null || isNaN(e) || e < 0 || e > 110) return '';
  return e < 18 ? '0-17' : e < 25 ? '18-24' : e < 30 ? '25-29' : e < 45 ? '30-44' : e < 55 ? '45-54' : e < 65 ? '55-64' : '65+';
}
// v276 · edad de HOY (para los listados): por fecha de nacimiento o, si solo hay la edad del alta, sumando los años pasados
function estEdadNum(fnac, ref, edadDada, anioDato){
  if(fnac){ const n = new Date(String(fnac).slice(0, 10) + 'T00:00:00'), r = ref ? new Date(ref) : new Date();
    if(!isNaN(n)){ let e = r.getFullYear() - n.getFullYear(); if(r.getMonth() < n.getMonth() || (r.getMonth() === n.getMonth() && r.getDate() < n.getDate())) e--; if(e >= 0 && e <= 110) return e; } }
  if(edadDada !== null && edadDada !== undefined && edadDada !== '' && !isNaN(Number(edadDada))){ const e = Number(edadDada) + (anioDato ? Math.max(0, new Date().getFullYear() - Number(anioDato)) : 0); if(e >= 0 && e <= 110) return e; }
  return null;
}
function estSexoTxt(k){ return k === 'mujer' ? acL('Mujeres', 'Dones') : k === 'hombre' ? acL('Hombres', 'Homes') : k === 'otro' ? acL('Otro', 'Altre') : acL('No consta', 'No consta'); }
// Registro común para estadísticas y memoria: una persona = una fila
function estPersonaDePerfil(p){
  const alta = p.fecha_alta || p.creado_en || null;
  return { origen: 'cuenta', id: p.id, nombre: p.nombre_completo || '', edadHoy: estEdadNum(p.fecha_nacimiento, null, null, null), sexo: histSexo(p.sexo) || '', tramo: estEdad(p.fecha_nacimiento, alta, null),
    nacionalidad: estNacionalidad(p.nacionalidad), municipio: estMunicipio(p.municipio), anio: alta ? Number(String(alta).slice(0, 4)) : null, alta: alta ? String(alta).slice(0, 10) : null };
}
function estPersonaDeHist(h){
  return { origen: 'papel', id: h.id, histIds: h.histIds || [h.id], nombre: h.nombre_completo || '', edadHoy: estEdadNum(h.fecha_nacimiento, null, h.edad, h.anio_alta || (h.fecha_alta ? String(h.fecha_alta).slice(0, 4) : null)), regs: h.regs || [], sexo: histSexo(h.sexo) || '', tramo: estEdad(h.fecha_nacimiento, h.fecha_alta || (h.anio_alta ? h.anio_alta + '-07-01' : null), h.edad_alta),
    nacionalidad: estNacionalidad(h.nacionalidad), municipio: estMunicipio(h.municipio), anio: h.anio_alta || null, alta: h.fecha_alta ? String(h.fecha_alta).slice(0, 10) : null };
}
// TODAS las personas atendidas hasta la fecha: con cuenta + histórico (papel) + atendidas sin ficha (solo nombre en la atención).
// Cada persona cuenta una vez; además se apunta en qué años se la atendió (para «personas atendidas cada año»).
const estClaveNombre = n => normTxt(n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
async function estCargarPersonas(){
  if(window.__estCache && Date.now() - window.__estCache.t < 120000) return window.__estCache.d;
  const cols = 'id, nombre_completo, sexo, nacionalidad, fecha_nacimiento, municipio, creado_en' + (FECHA_ALTA_OK ? ', fecha_alta' : '') + ', dni_nie';
  const [pr, at, ac] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('perfiles').select(cols).not('nombre_completo', 'is', null).range(a, b)),
    traerTodoPaginado((a, b) => sb.from('atenciones').select('usuario_id, nombre_referencia, creado_en, creado_por_email, prestaciones, tramites_bretxa, emprendeduria, talleres, derivacion_programas').order('creado_en', { ascending: true }).range(a, b))
      .then(r => r.error ? traerTodoPaginado((a, b) => sb.from('atenciones').select('usuario_id, nombre_referencia, creado_en, creado_por_email').order('creado_en', { ascending: true }).range(a, b)) : r).catch(() => ({ data: [] })),
    traerTodoPaginado((a, b) => sb.from('actuaciones').select('usuario_id, fecha, categoria, proyecto_id, tecnico_email').not('usuario_id', 'is', null).range(a, b))
      .then(r => r.error ? traerTodoPaginado((a, b) => sb.from('actuaciones').select('usuario_id, fecha').not('usuario_id', 'is', null).range(a, b)) : r).catch(() => ({ data: [] }))
  ]);
  const [trA, pyA] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('tramites').select('usuario_id').not('usuario_id', 'is', null).range(a, b)).catch(() => ({ data: [] })),
    sb.from('proyectos').select('id, nombre').then(r => r, () => ({ data: [] }))
  ]);
  const perfiles = pr.data || [];
  if(!window.__personasHistUnif) window.__personasHistUnif = histUnificar(perfiles, await histCargarParaLista());
  const hist = window.__personasHistUnif;
  // años de actividad de cada persona con cuenta
  const aniosCuenta = {};
  const marca = (id, f) => { if(!id || !f) return; const y = Number(String(f).slice(0, 4)); if(y > 1990) (aniosCuenta[id] = aniosCuenta[id] || new Set()).add(y); };
  (at.data || []).forEach(a => marca(a.usuario_id, a.creado_en));
  (ac.data || []).forEach(a => marca(a.usuario_id, a.fecha));
  const filasCuenta = perfiles.map(p => { const f = estPersonaDePerfil(p); const s = aniosCuenta[p.id] || new Set(); if(f.anio) s.add(f.anio); f.anios = [...s].sort(); return f; });
  const filasHist = hist.map(h => { const f = estPersonaDeHist(h); const s = new Set((h.anios || []).map(Number).filter(Boolean)); if(f.anio) s.add(f.anio); f.anios = [...s].sort(); return f; });
  // atendidas sin ficha: se agrupan por nombre y no se cuentan si ese nombre ya está en una ficha (con cuenta o del histórico)
  const conocidos = new Set(perfiles.map(p => estClaveNombre(p.nombre_completo)).concat(hist.map(h => estClaveNombre(h.nombre_completo))));
  const sinFicha = {};
  (at.data || []).forEach(a => {
    if(a.usuario_id) return;
    const k = estClaveNombre(a.nombre_referencia); if(k.length < 3 || conocidos.has(k)) return;
    const x = sinFicha[k] = sinFicha[k] || { fechas: [], nombre: String(a.nombre_referencia || '').trim() }; if(a.creado_en) x.fechas.push(String(a.creado_en).slice(0, 10));
  });
  const filasSinFicha = Object.entries(sinFicha).map(([k, x]) => {
    const f = x.fechas.sort(); const anios = [...new Set(f.map(d => Number(d.slice(0, 4))))].sort();
    return { origen: 'sinficha', id: 'sf:' + k, nombre: x.nombre, sexo: '', tramo: '', nacionalidad: '', municipio: '', anio: anios[0] || null, alta: f[0] || null, anios, fechas: f };
  });
  // v279 · Jóvenes en acción (registrados por sus familias): suman como personas usuarias
  let filasJoven = [];
  try {
    const mj = await sb.from('menores_familia').select('*');
    const [asg, acJ] = await Promise.all([sb.from('familias_asignaciones').select('familia_ref, tecnico_email').eq('tipo', 'jovenes').then(r => r, () => ({ data: [] })),
      sb.from('actuaciones').select('usuario_id, tecnico_email, fecha, menor_id').eq('categoria', 'Jóvenes en acción').then(r => r.error ? sb.from('actuaciones').select('usuario_id, tecnico_email, fecha').eq('categoria', 'Jóvenes en acción') : r).then(r => r, () => ({ data: [] }))]);
    const tecFam = {}; ((asg && asg.data) || []).forEach(a => { (tecFam[a.familia_ref] = tecFam[a.familia_ref] || new Set()).add(String(a.tecnico_email).toLowerCase()); });
    const acs = sinBorrados((acJ && acJ.data) || []);
    const vistos = new Set(conocidos);
    filasJoven = ((mj && mj.data) || []).filter(m => { const k = estClaveNombre(m.nombre_completo); if(k.length < 3 || vistos.has(k)) return false; vistos.add(k); return true; }).map(m => {
      const mias = acs.filter(a => a.menor_id ? String(a.menor_id) === String(m.id) : (m.familiar_usuario_id && a.usuario_id === m.familiar_usuario_id));
      const alta = String(m.creado_en || m.created_at || (mias.map(a => a.fecha).sort()[0]) || '').slice(0, 10) || null;
      const anios = [...new Set(mias.map(a => Number(String(a.fecha).slice(0, 4))).concat(alta ? [Number(alta.slice(0, 4))] : []).filter(Boolean))].sort();
      const tecs = new Set(tecFam[m.familiar_usuario_id] || []); if(m.tecnico_email) tecs.add(String(m.tecnico_email).toLowerCase()); mias.forEach(a => { if(a.tecnico_email) tecs.add(String(a.tecnico_email).toLowerCase()); });
      return { origen: 'joven', id: 'j:' + m.id, menorId: m.id, familiaId: m.familiar_usuario_id, nombre: m.nombre_completo || '', sexo: histSexo(m.sexo) || '', tramo: estEdad(m.fecha_nacimiento, alta, null), edadHoy: estEdadNum(m.fecha_nacimiento, null, null, null),
        nacionalidad: '', municipio: '', anio: anios[0] || null, alta, anios, areas: ['Jóvenes en acción'], tecnicos: [...tecs], nAc: mias.length, ult: mias.map(a => String(a.fecha || '').slice(0, 10)).sort().pop() || '', acts: mias };
    });
  } catch(e){ filasJoven = []; }
  // v271 · Áreas (proyectos y servicios) de cada persona
  try {
    const nomProy = {}; ((pyA && pyA.data) || []).forEach(x => { nomProy[x.id] = x.nombre; });
    const ar = {}; const pon = (id, set) => { if(!id || !set || !set.size) return; const s0 = ar[id] = ar[id] || new Set(); set.forEach(x => s0.add(x)); };
    (at.data || []).forEach(a => pon(a.usuario_id, estAreasDeAtencion(a)));
    (ac.data || []).forEach(a => { const s1 = estAreasDeTexto(a.categoria); if(a.proyecto_id && nomProy[a.proyecto_id]) estAreasDeTexto(nomProy[a.proyecto_id]).forEach(x => s1.add(x)); if(!s1.size && a.categoria) s1.add(EST_AREA_OTRAS); pon(a.usuario_id, s1); });
    sinBorrados((trA && trA.data) || []).forEach(t => pon(t.usuario_id, new Set([EST_AREA_TRAMITES])));
    // registros del histórico ya unidos a una cuenta: sus áreas pasan a la cuenta
    try { (await histCargarParaLista()).forEach(h => { if(h.perfil_id) pon(h.perfil_id, estAreasDeTexto([h.servicio, h.proyecto, h.tipo].filter(Boolean).join(' · '))); }); } catch(e){}
    filasCuenta.forEach(f => { f.areas = [...(ar[f.id] || [])]; });
    filasHist.forEach((f, i) => { const s2 = new Set(); (hist[i].regs || []).forEach(r => estAreasDeTexto(r.txt).forEach(x => s2.add(x))); if(!s2.size && (hist[i].regs || []).some(r => r.txt)) s2.add(EST_AREA_OTRAS); f.areas = [...s2]; });
    const arSF = {}; (at.data || []).forEach(a => { if(a.usuario_id) return; const k = 'sf:' + estClaveNombre(a.nombre_referencia); const s3 = arSF[k] = arSF[k] || new Set(); estAreasDeAtencion(a).forEach(x => s3.add(x)); });
    filasSinFicha.forEach(f => { f.areas = [...(arSF[f.id] || [])]; });
    filasCuenta.concat(filasHist).concat(filasSinFicha).forEach(f => { if(!f.areas.length) f.areas = [EST_AREA_SIN]; });
  } catch(e){ console.warn('áreas', e); }
  // v276 · técnicos/as que atendieron a cada persona (para los listados)
  try {
    const tc = {}; const ponT = (k, e) => { if(!k || !e) return; (tc[k] = tc[k] || new Set()).add(String(e).toLowerCase()); };
    (at.data || []).forEach(a => { ponT(a.usuario_id || ('sf:' + estClaveNombre(a.nombre_referencia)), a.creado_por_email); });
    (ac.data || []).forEach(a => ponT(a.usuario_id, a.tecnico_email));
    filasCuenta.concat(filasSinFicha).forEach(f => { f.tecnicos = [...(tc[f.id] || [])]; });
    filasHist.forEach(f => { f.tecnicos = f.tecnicos || []; });
  } catch(e){}
  // v286 · Cuántas veces se ha atendido a cada persona (atenciones, actuaciones, registros del histórico) y la última vez
  try {
    const cnt = {}; const pon = (k, tipo, f) => { if(!k) return; const x = cnt[k] = cnt[k] || { at: 0, ac: 0, ult: '' }; x[tipo]++; const d0 = String(f || '').slice(0, 10); if(d0 > x.ult) x.ult = d0; };
    (at.data || []).forEach(a => pon(a.usuario_id || ('sf:' + estClaveNombre(a.nombre_referencia)), 'at', a.creado_en));
    (ac.data || []).forEach(a => pon(a.usuario_id, 'ac', a.fecha));
    filasCuenta.concat(filasSinFicha).forEach(f => { const x = cnt[f.id] || {}; f.nAt = x.at || 0; f.nAc = x.ac || 0; f.ult = x.ult || ''; });
    filasHist.forEach(f => { f.nAt = 0; f.nAc = 0; f.nReg = (f.regs || []).length || 1; f.ult = String(Math.max(0, ...(f.regs || []).map(r => Number(r.anio) || 0)) || f.anio || ''); });
    const acJ = {}; (ac.data || []).forEach(a => { if(a.menor_id) acJ[a.menor_id] = (acJ[a.menor_id] || 0) + 1; });
    filasJoven.forEach(f => { f.nAt = 0; f.nAc = f.nAc || acJ[f.menorId] || 0; f.ult = f.ult || ''; });
  } catch(e){}
  const d = { perfiles, hist, at: at.data || [], ac: ac.data || [], filas: filasCuenta.concat(filasHist).concat(filasSinFicha).concat(filasJoven) };
  window.__estCache = { t: Date.now(), d };
  return d;
}
// Personas atendidas cada año (una persona cuenta en cada año en que se la atendió) y cuántas han vuelto en más de un año
const EST_ANIO_MIN = 2000;   // años anteriores = fecha mal escrita (p. ej. la de nacimiento en el alta)
const estAnioOk = a => a >= EST_ANIO_MIN && a <= new Date().getFullYear() + 1;
function estTrayectoria(filas){
  const por = {}; let repiten = 0, dudosas = 0;
  filas.forEach(f => { const bruto = (f.anios && f.anios.length) ? f.anios : (f.anio ? [f.anio] : []); const an = [...new Set(bruto.map(Number).filter(estAnioOk))];
    if(bruto.length && !an.length) dudosas++; if(an.length > 1) repiten++;
    an.forEach(a => { const x = por[a] = por[a] || { cuenta: 0, papel: 0, sinficha: 0, joven: 0, mujer: 0, hombre: 0 }; x[f.origen]++; if(f.sexo === 'mujer' || f.sexo === 'hombre') x[f.sexo]++; }); });
  const anios = Object.keys(por).map(Number).sort((a, b) => a - b);
  return { anios, por, repiten, dudosas, primero: anios[0] || null, total: filas.length,
    porOrigen: { cuenta: filas.filter(f => f.origen === 'cuenta').length, papel: filas.filter(f => f.origen === 'papel').length, sinficha: filas.filter(f => f.origen === 'sinficha').length, joven: filas.filter(f => f.origen === 'joven').length } };
}
function estContar(filas, clave, orden){
  const c = {}; filas.forEach(f => { const k = f[clave] || ''; c[k] = (c[k] || 0) + 1; });
  let ent = Object.entries(c);
  if(orden) ent.sort((a, b) => orden.indexOf(a[0] === '' ? '~' : a[0]) - orden.indexOf(b[0] === '' ? '~' : b[0]));
  else ent.sort((a, b) => (a[0] === '') - (b[0] === '') || b[1] - a[1]);
  return ent;
}
function estTablas(filas){
  const tot = filas.length;
  const pct = n => tot ? (Math.round(n / tot * 1000) / 10).toString().replace('.', ',') + ' %' : '0 %';
  const sexo = estContar(filas, 'sexo', ['mujer', 'hombre', 'otro', '~']).map(([k, n]) => [estSexoTxt(k), n, pct(n)]);
  const edad = estContar(filas, 'tramo', EST_TRAMOS.concat('~')).map(([k, n]) => [k ? k + ' ' + acL('años', 'anys') : acL('No consta', 'No consta'), n, pct(n)]);
  const sx = (campo, k) => { const g = filas.filter(f => (f[campo] || '') === k); return [g.filter(f => f.sexo === 'mujer').length, g.filter(f => f.sexo === 'hombre').length]; };
  const nac = estContar(filas, 'nacionalidad').map(([k, n]) => [k || acL('No consta', 'No consta'), n, pct(n), ...sx('nacionalidad', k)]);
  const conNac = filas.filter(f => f.nacionalidad), esp = conNac.filter(f => f.nacionalidad === 'España').length;
  const sxG = g => [g.filter(f => f.sexo === 'mujer').length, g.filter(f => f.sexo === 'hombre').length];
  const origen = [[acL('Nacionalidad española', 'Nacionalitat espanyola'), esp, pct(esp), ...sxG(conNac.filter(f => f.nacionalidad === 'España'))], [acL('Otras nacionalidades', 'Altres nacionalitats'), conNac.length - esp, pct(conNac.length - esp), ...sxG(conNac.filter(f => f.nacionalidad !== 'España'))], [acL('No consta', 'No consta'), tot - conNac.length, pct(tot - conNac.length), ...sxG(filas.filter(f => !f.nacionalidad))]].filter((r, i) => i < 2 || r[1] > 0);
  const muni = estContar(filas, 'municipio').map(([k, n]) => [k || acL('No consta', 'No consta'), n, pct(n), ...sx('municipio', k)]);
  const anios = {}; filas.forEach(f => { const a = f.anio || 0; anios[a] = anios[a] || { cuenta: 0, papel: 0, sinficha: 0, joven: 0, mujer: 0, hombre: 0 }; anios[a][f.origen]++; if(f.sexo === 'mujer' || f.sexo === 'hombre') anios[a][f.sexo]++; });
  const anio = Object.keys(anios).map(Number).sort((a, b) => (a === 0) - (b === 0) || a - b).map(a => [a || acL('Sin fecha', 'Sense data'), anios[a].cuenta + anios[a].papel + anios[a].sinficha + (anios[a].joven || 0), anios[a].cuenta, anios[a].papel, anios[a].sinficha, anios[a].mujer, anios[a].hombre]);
  const cruce = EST_TRAMOS.concat('').map(tr => { const g = filas.filter(f => (f.tramo || '') === tr); return [tr ? tr + ' ' + acL('años', 'anys') : acL('No consta', 'No consta'), g.filter(f => f.sexo === 'mujer').length, g.filter(f => f.sexo === 'hombre').length, g.filter(f => f.sexo !== 'mujer' && f.sexo !== 'hombre').length, g.length]; }).filter(r => r[4] > 0);
  return { tot, sexo, edad, nac, origen, muni, anio, cruce };
}
window.__est = window.__est || { origen: 'todas', anio: '' };
function estFiltrar(filas){
  const st = window.__est;
  return filas.filter(f => (st.origen === 'todas' || f.origen === st.origen) && (!st.anio || (st.anioModo === 'atendidas' ? (f.anios || [f.anio]).map(String).includes(String(st.anio)) : String(f.anio) === String(st.anio))));
}
function estBarras(filas, max){
  const m = max || Math.max(1, ...filas.map(f => f[1]));
  return filas.map(f => `<div class="est-row"><span class="est-l">${escAttr(String(f[0]))}</span><span class="est-track"><span class="est-fill" style="width:${Math.max(f[1] ? 2 : 0, f[1] / m * 100)}%"></span></span><span class="est-v">${f[1].toLocaleString()} <small>${f[2] || ''}</small></span></div>`).join('');
}
async function estPintar(caja){
  const esCA = LANG_I === 'ca';
  caja.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const datos = await estCargarPersonas(); window.__estDatos = datos;
  estPintarDatos(caja);
}
// v278 · Las estadísticas se piden por categoría: al abrir solo sale el resumen y los botones
const EST_CATS = [['sexo', '👥', 'Sexo', 'Sexe'], ['edad', '🎂', 'Edad', 'Edat'], ['nac', '🌍', 'Nacionalidad', 'Nacionalitat'], ['muni', '📍', 'Municipio', 'Municipi'], ['area', '🧩', 'Áreas y proyectos', 'Àrees i projectes'], ['anio', '📅', 'Por año', 'Per any'], ['todo', '📚', 'Todas', 'Totes']];
function estPintarDatos(caja){
  caja = caja || document.getElementById('personas-lista'); if(!caja || !window.__estDatos) return;
  const st = window.__est, esCA = LANG_I === 'ca';
  const todas = window.__estDatos.filas, filas = estFiltrar(todas), T = estTablas(filas);
  const anios = [...new Set(todas.flatMap(f => (f.anios && f.anios.length) ? f.anios : [f.anio]).filter(Boolean))].sort((a, b) => b - a);
  const TR = estTrayectoria(todas), TRf = estTrayectoria(filas);
  const nacTop = T.nac.slice(0, 15), nacResto = T.nac.slice(15).reduce((s, r) => s + r[1], 0);
  const muniTop = T.muni.slice(0, 12);
  const sel = (id, ops, val, fn) => `<select style="width:auto;padding:6px 8px;font-size:13px;" onchange="${fn}">${ops.map(([k, t]) => `<option value="${k}"${String(val) === String(k) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  caja.innerHTML = `
    <div class="est-filtros imp-noprint">
      <label>${esCA ? 'Persones' : 'Personas'} ${sel('o', [['todas', esCA ? 'Totes' : 'Todas'], ['cuenta', esCA ? 'Amb compte (actuals)' : 'Con cuenta (actuales)'], ['papel', esCA ? 'Històric (paper)' : 'Histórico (papel)'], ['sinficha', esCA ? 'Ateses sense fitxa' : 'Atendidas sin ficha'], ['joven', esCA ? 'Joves en acció' : 'Jóvenes en acción']], st.origen, "window.__est.origen=this.value;estPintarDatos()")}</label>
      <label>${esCA ? 'Any' : 'Año'} ${sel('a', [['', esCA ? 'Tots (fins avui)' : 'Todos (hasta hoy)']].concat(anios.map(a => [a, a])), st.anio, "window.__est.anio=this.value;estPintarDatos()")}</label>
      ${st.anio ? `<label>${sel('m', [['alta', esCA ? 'Altes d\'aquell any' : 'Altas de ese año'], ['atendidas', esCA ? 'Ateses aquell any' : 'Atendidas ese año']], st.anioModo || 'alta', "window.__est.anioModo=this.value;estPintarDatos()")}</label>` : ''}
      <span style="flex:1"></span>
      <button class="link-btn" style="font-weight:700;" onclick="estExcelPro()">⬇️ ${esCA ? 'Excel complet: persones, atencions i àrees (sexe, edat, nacionalitat)' : 'Excel completo: personas, atenciones y áreas (sexo, edad, nacionalidad)'}</button>
      <button class="link-btn" onclick="showScreen('impacto');window.__imp.tab='memoria';renderImpacto('memoria')">📄 ${esCA ? 'Memòria d\'impacte' : 'Memoria de impacto'}</button>
    </div>
    <div class="est-hero"><div><div class="est-big">${T.tot.toLocaleString()}</div><div class="est-sub">${esCA ? 'persones' : 'personas'}${st.anio ? ' · ' + ((st.anioModo === 'atendidas') ? (esCA ? 'ateses el ' : 'atendidas en ') : (esCA ? 'alta el ' : 'alta en ')) + st.anio : (TR.primero ? ' ' + (esCA ? `ateses des de ${TR.primero} fins avui` : `atendidas desde ${TR.primero} hasta hoy`) : '')}</div></div>
      ${T.sexo.filter(r => r[1]).map(r => `<div><div class="est-big sm">${r[2]}</div><div class="est-sub">${r[0]}</div></div>`).join('')}
      <div><div class="est-big sm">${T.origen[1][2]}</div><div class="est-sub">${esCA ? 'altres nacionalitats' : 'otras nacionalidades'}</div></div></div>
    <div class="est-cats imp-noprint" role="tablist">${EST_CATS.map(([k, ic, es, ca]) => `<button type="button" class="est-cat${st.cat === k ? ' on' : ''}" onclick="window.__est.cat=${st.cat === k ? "''" : `'${k}'`};estPintarDatos()">${ic} ${esCA ? ca : es}</button>`).join('')}</div>
    <div class="xl-nota">💡 ${acL('¿Quieres sacar un <strong>Excel por categoría</strong> (por sexo, edad, técnico, nacionalidad…)? Lo encuentras en <strong>Personas usuarias → 📋 Listados</strong>: eliges la categoría en los desplegables y pulsas «Excel» (o «Excel con una hoja por…»).', 'Vols treure un <strong>Excel per categoria</strong> (per sexe, edat, tècnic, nacionalitat…)? El trobes a <strong>Persones usuàries → 📋 Llistats</strong>: tries la categoria als desplegables i prems «Excel» (o «Excel amb un full per…»).')} <button class="link-btn" style="font-weight:800;" onclick="showScreen('personas');__personasVista='listados';renderPersonasScreen()">${acL('Ir a Listados', 'Anar a Llistats')} →</button></div>
    ${!st.cat ? `<div class="empty-note" style="text-align:center;padding:18px 8px;">👆 ${esCA ? 'Tria quina estadística vols veure. Només surt la que demanes.' : 'Elige qué estadística quieres ver. Solo sale la que pides.'}</div>` : ''}
    <div class="est-grid" data-ver="${st.cat || ''}">
      <div class="panel-card" data-cat="sexo"><h3>👥 ${esCA ? 'Per sexe' : 'Por sexo'}</h3>${estBarras(T.sexo)}
        ${(() => { const n = filas.filter(f => !f.sexo && f.origen !== 'sinficha').length; return n ? `<button class="link-btn imp-noprint" style="font-size:12.5px;font-weight:700;margin-top:8px;" onclick="estSexoCompletar()">✏️ ${esCA ? `Completar el sexe que falta (${n.toLocaleString()} persones)` : `Completar el sexo que falta (${n.toLocaleString()} personas)`}</button>` : ''; })()}</div>
      <div class="panel-card" data-cat="edad"><h3>🎂 ${esCA ? 'Per edat (en el moment de l\'alta)' : 'Por edad (en el momento del alta)'}</h3>${estBarras(T.edad)}</div>
      <div class="panel-card" data-cat="nac"><h3>🌍 ${esCA ? 'Per nacionalitat' : 'Por nacionalidad'}</h3>${estBarras(T.origen)}<div style="height:10px"></div>${estBarras(nacTop.concat(nacResto ? [[esCA ? 'Altres' : 'Otras', nacResto, '']] : []))}</div>
      <div class="panel-card" data-cat="muni"><h3>📍 ${esCA ? 'Per municipi' : 'Por municipio'}</h3>${estBarras(muniTop)}</div>
      ${(() => { const ars = estAreasLista(filas); if(!ars.length) return ''; const n = a => filas.filter(f => (f.areas || []).includes(a));
        return `<div class="panel-card est-ancha" data-cat="area"><h3>🧩 ${esCA ? 'Per àrea (projectes i serveis)' : 'Por área (proyectos y servicios)'}</h3>
        <p class="subtle" style="margin:0 0 8px;font-size:12px;">${esCA ? 'Una persona compta una vegada a cada àrea on ha participat (pot ser a més d\'una).' : 'Una persona cuenta una vez en cada área en la que ha participado (puede estar en más de una).'}</p>
        <div class="imp-tabla-w"><table class="imp-tabla"><thead><tr><th>${esCA ? 'Àrea' : 'Área'}</th><th>${esCA ? 'Persones' : 'Personas'}</th><th>${esCA ? 'Dones' : 'Mujeres'}</th><th>${esCA ? 'Homes' : 'Hombres'}</th><th>${esCA ? 'Altre / no consta' : 'Otro / no consta'}</th><th>${esCA ? 'Altres nacionalitats' : 'Otras nacionalidades'}</th></tr></thead>
        <tbody>${ars.map(a => { const g = n(a), m = g.filter(f => f.sexo === 'mujer').length, h = g.filter(f => f.sexo === 'hombre').length; return `<tr><td>${escAttr(a)}</td><td><strong>${g.length.toLocaleString()}</strong></td><td>${m.toLocaleString()}</td><td>${h.toLocaleString()}</td><td>${(g.length - m - h).toLocaleString()}</td><td>${g.filter(f => estGrupoNac(f) === 'Otras nacionalidades').length.toLocaleString()}</td></tr>`; }).join('')}</tbody></table></div></div>`; })()}
      <div class="panel-card est-ancha" data-cat="anio"><h3>📅 ${esCA ? 'Altes per any' : 'Altas por año'}</h3>
        <div class="imp-tabla-w"><table class="imp-tabla"><thead><tr><th>${esCA ? 'Any' : 'Año'}</th><th>${esCA ? 'Total' : 'Total'}</th><th>${esCA ? 'Amb compte' : 'Con cuenta'}</th><th>${esCA ? 'Històric (paper)' : 'Histórico (papel)'}</th><th>${esCA ? 'Sense fitxa' : 'Sin ficha'}</th><th>${esCA ? 'Dones' : 'Mujeres'}</th><th>${esCA ? 'Homes' : 'Hombres'}</th></tr></thead>
        <tbody>${T.anio.map(r => `<tr><td>${r[0]}</td><td><strong>${r[1].toLocaleString()}</strong></td><td>${r[2].toLocaleString()}</td><td>${r[3].toLocaleString()}</td><td>${r[4].toLocaleString()}</td><td>${r[5].toLocaleString()}</td><td>${r[6].toLocaleString()}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="panel-card est-ancha" data-cat="anio"><h3>🧭 ${esCA ? 'Persones ateses cada any (trajectòria)' : 'Personas atendidas cada año (trayectoria)'}</h3>
        <p class="subtle" style="margin:0 0 8px;font-size:12px;">${esCA ? `Una persona compta en cada any en què se l'ha atès. ${TRf.repiten.toLocaleString()} persones han tornat en més d'un any.` : `Una persona cuenta en cada año en que se la atendió. ${TRf.repiten.toLocaleString()} personas han vuelto en más de un año.`}</p>
        ${estBarras(TRf.anios.slice().reverse().map(a => [a, TRf.por[a].cuenta + TRf.por[a].papel + TRf.por[a].sinficha + (TRf.por[a].joven || 0), '']))}</div>
      <div class="panel-card est-ancha" data-cat="edad"><h3>⚖️ ${esCA ? 'Sexe per tram d\'edat' : 'Sexo por tramo de edad'}</h3>
        <div class="imp-tabla-w"><table class="imp-tabla"><thead><tr><th>${esCA ? 'Edat' : 'Edad'}</th><th>${esCA ? 'Dones' : 'Mujeres'}</th><th>${esCA ? 'Homes' : 'Hombres'}</th><th>${esCA ? 'Altre / no consta' : 'Otro / no consta'}</th><th>Total</th></tr></thead>
        <tbody>${T.cruce.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><strong>${r[4]}</strong></td></tr>`).join('')}</tbody></table></div></div>
    </div>
    <p class="subtle" style="font-size:12px;">${esCA ? 'Cada persona compta una sola vegada (encara que tingui registres de diversos anys). L\'edat es calcula en el moment de l\'alta. Les nacionalitats escrites de maneres diferents (Marroc, Marruecos…) s\'agrupen.' : 'Cada persona cuenta una sola vez (aunque tenga registros de varios años). La edad se calcula en el momento del alta. Las nacionalidades escritas de formas distintas (Marroc, Marruecos…) se agrupan.'}</p>`;
}
// v270 · Completar el sexo que falta (personas con ficha). Lo marca una persona del equipo; nunca se deduce del nombre.
function estSexoCompletar(){
  const filas = estFiltrar(window.__estDatos.filas).filter(f => !f.sexo && f.origen !== 'sinficha').sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)));
  window.__estSx = { filas, pag: 0 };
  const ov = document.createElement('div'); ov.className = 'inact-ov'; ov.id = 'est-sx-ov';
  ov.innerHTML = `<div class="inact-card" style="max-width:560px;text-align:left;max-height:88vh;display:flex;flex-direction:column;">
    <h3 style="margin:0 0 4px;">✏️ ${acL('Completar el sexo que falta', 'Completar el sexe que falta')}</h3>
    <p class="subtle" style="font-size:12.5px;margin:0 0 8px;">${acL('Marca el sexo que consta en su documento o que la persona indicó. Se guarda al momento en su ficha. Si no lo sabes, déjalo.', 'Marca el sexe que consta al seu document o que la persona va indicar. Es desa al moment a la seva fitxa. Si no ho saps, deixa-ho.')}</p>
    <input type="search" id="est-sx-q" placeholder="${acL('Buscar por nombre…', 'Cercar per nom…')}" oninput="window.__estSx.pag=0;estSexoLista()" style="margin:0 0 8px;">
    <div id="est-sx-lista" style="overflow:auto;flex:1;"></div>
    <div class="sv-btns" style="margin-top:10px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="document.getElementById('est-sx-ov').remove();window.__estCache=null;estPintar(document.getElementById('personas-lista'))">${acL('Hecho', 'Fet')}</button></div></div>`;
  document.body.appendChild(ov); estSexoLista();
}
function estSexoLista(){
  const st = window.__estSx, q = normTxt((document.getElementById('est-sx-q') || {}).value || '');
  const lista = st.filas.filter(f => !q || normTxt(f.nombre).includes(q)), POR = 40, ver = lista.slice(0, (st.pag + 1) * POR);
  const b = (f, k, t) => `<button class="sv-btn${f.sexo === k ? ' pri' : ''}" style="padding:5px 10px;font-size:12.5px;" onclick="estSexoPoner('${f.origen}', '${f.id}', '${k}', this)">${t}</button>`;
  document.getElementById('est-sx-lista').innerHTML = ver.map(f => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 2px;border-bottom:1px solid var(--line);flex-wrap:wrap;">
      <span style="font-size:13.5px;"><strong>${escAttr(f.nombre || '—')}</strong> <span class="subtle" style="font-size:11.5px;margin:0;">${f.origen === 'papel' ? acL('histórico', 'històric') : f.origen === 'joven' ? acL('Jóvenes en acción', 'Joves en acció') : acL('con cuenta', 'amb compte')}</span></span>
      <span style="display:flex;gap:4px;">${b(f, 'mujer', acL('Mujer', 'Dona'))}${b(f, 'hombre', acL('Hombre', 'Home'))}${b(f, 'otro', acL('Otro', 'Altre'))}</span></div>`).join('')
    + (lista.length > ver.length ? `<button class="link-btn" style="margin:8px 0;" onclick="window.__estSx.pag++;estSexoLista()">${acL('Ver más', 'Veure\'n més')} (${(lista.length - ver.length).toLocaleString()})</button>` : '')
    + (!lista.length ? `<div class="empty-note">${acL('No queda nadie sin sexo.', 'No queda ningú sense sexe.')}</div>` : '');
}
async function estSexoPoner(origen, id, k, btn){
  const f = window.__estSx.filas.find(x => String(x.id) === String(id)); if(!f) return;
  if(origen === 'joven'){ let rj = await sb.rpc('menor_poner_sexo', { p_id: String(f.menorId), p_sexo: k }); if(rj.error && /menor_poner_sexo|schema cache|could not find/i.test(rj.error.message || '')) rj = await sb.from('menores_familia').update({ sexo: k }).eq('id', f.menorId).select('id');
    if(rj.error){ alert(/sexo/.test(rj.error.message || '') ? acL('Falta ejecutar el SQL-107 en Supabase.', 'Cal executar l\'SQL-107 a Supabase.') : rj.error.message); return; }
    f.sexo = k; const fl = btn.parentElement; fl.querySelectorAll('button').forEach(x => x.classList.remove('pri')); btn.classList.add('pri'); return; }
  const r = origen === 'papel' ? await sb.from('personas_historicas').update({ sexo: k }).in('id', (f.histIds && f.histIds.length) ? f.histIds : [id]).select('id') : await sb.from('perfiles').update({ sexo: k }).eq('id', id).select('id');
  if(r.error){ alert(r.error.message); return; }
  if(!r.data || !r.data.length){ alert(acL('No se ha podido guardar (permisos).', 'No s\'ha pogut desar (permisos).')); return; }
  f.sexo = k; window.__personasHistUnif = null; window.__histCacheLista = null;
  const fila = btn.parentElement; fila.querySelectorAll('button').forEach(x => x.classList.remove('pri')); btn.classList.add('pri');
}
// ---------- v276 · LISTADOS de personas: por sexo, por rango de edad, por técnico/a (desplegables) y su Excel ----------
const LIS_EDADES = [['0-17', 0, 17], ['18-30', 18, 30], ['31-45', 31, 45], ['46-64', 46, 64], ['65+', 65, 200]];
window.__lis = window.__lis || { sexo: '', edad: '', tec: '', nac: '', anio: '', origen: '', ver: 100 };
function lisEdadTxt(n){ if(n == null || isNaN(n)) return 'No consta'; const r = LIS_EDADES.find(x => n >= x[1] && n <= x[2]); return r ? r[0] : 'No consta'; }
function lisFiltrar(filas){
  const st = window.__lis;
  return filas.filter(f => (!st.sexo || (st.sexo === 'nc' ? !['mujer', 'hombre', 'otro'].includes(f.sexo) : f.sexo === st.sexo))
    && (!st.edad || lisEdadTxt(f.edadHoy) === st.edad)
    && (!st.tec || (st.tec === '__ninguno' ? !(f.tecnicos || []).length : (f.tecnicos || []).includes(st.tec)))
    && (!st.nac || (st.nac === '__esp' ? f.nacionalidad === 'España' : st.nac === '__otras' ? (f.nacionalidad && f.nacionalidad !== 'España') : st.nac === '__nc' ? !f.nacionalidad : f.nacionalidad === st.nac))
    && (!st.anio || (f.anios || []).includes(Number(st.anio)) || f.anio === Number(st.anio))
    && (!st.origen || f.origen === st.origen));
}
async function nombresEquipoAsegurar(){
  if(Object.keys(__mapaNombresTecnicos || {}).length > 1) return;
  try { const { data } = await sb.from('staff').select('email, nombre'); (data || []).forEach(x => { if(x.nombre) __mapaNombresTecnicos[x.email] = x.nombre; }); } catch(e){}
}
async function lisPintar(caja){
  caja = caja || document.getElementById('personas-lista'); if(!caja) return;
  if(!window.__estDatos){ caja.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`; try { await nombresEquipoAsegurar(); window.__estDatos = await estCargarPersonas(); } catch(e){ caja.innerHTML = `<div class="auth-error">${escAttr(e.message || e)}</div>`; return; } }
  const st = window.__lis, todas = window.__estDatos.filas, lista = lisFiltrar(todas);
  const tecs = [...new Set(todas.flatMap(f => f.tecnicos || []))].sort((a, b) => String(nombreTecnico(a)).localeCompare(String(nombreTecnico(b))));
  const nacs = estContar(todas, 'nacionalidad').map(x => x[0]).filter(Boolean);
  const anios = [...new Set(todas.flatMap(f => f.anios || []))].sort((a, b) => b - a);
  const sel = (k, opts, et) => `<label class="lis-f"><span>${et}</span><select onchange="window.__lis.${k}=this.value;window.__lis.ver=100;lisPintar()">${opts.map(([v, t]) => `<option value="${escAttr(v)}"${String(st[k]) === String(v) ? ' selected' : ''}>${escAttr(t)}</option>`).join('')}</select></label>`;
  const m = lista.filter(f => f.sexo === 'mujer').length, h = lista.filter(f => f.sexo === 'hombre').length;
  const ORI = { cuenta: acL('Con cuenta', 'Amb compte'), papel: acL('Histórico (papel)', 'Històric (paper)'), sinficha: acL('Sin ficha', 'Sense fitxa'), joven: acL('Jóvenes en acción', 'Joves en acció') };
  caja.innerHTML = `<div class="panel-card">
    <h3 style="margin:0 0 4px;">📋 ${acL('Listados', 'Llistats')}</h3>
    <p class="subtle" style="font-size:12.5px;margin:0 0 10px;">${acL('Elige en los desplegables y sale la lista con nombres. Cada lista tiene su Excel.', 'Tria als desplegables i surt la llista amb noms. Cada llista té el seu Excel.')}</p>
    <div class="lis-filtros">
      ${sel('sexo', [['', acL('Todos', 'Tots')], ['mujer', acL('Mujeres', 'Dones')], ['hombre', acL('Hombres', 'Homes')], ['otro', acL('Otro', 'Altre')], ['nc', acL('No consta', 'No consta')]], acL('Sexo', 'Sexe'))}
      ${sel('edad', [['', acL('Todas', 'Totes')]].concat(LIS_EDADES.map(x => [x[0], x[0] + ' ' + acL('años', 'anys')])).concat([['No consta', acL('No consta', 'No consta')]]), acL('Rango de edad (hoy)', 'Franja d\'edat (avui)'))}
      ${sel('tec', [['', acL('Todos', 'Tots')]].concat(tecs.map(e => [e, nombreTecnico(e) || e])).concat([['__ninguno', acL('Sin técnico registrado', 'Sense tècnic registrat')]]), acL('Técnico/a que la atendió', 'Tècnic/a que la va atendre'))}
      ${sel('nac', [['', acL('Todas', 'Totes')], ['__esp', acL('Española', 'Espanyola')], ['__otras', acL('Otras nacionalidades', 'Altres nacionalitats')], ['__nc', acL('No consta', 'No consta')]].concat(nacs.map(n => [n, n])), acL('Nacionalidad', 'Nacionalitat'))}
      ${sel('anio', [['', acL('Todos', 'Tots')]].concat(anios.map(a => [String(a), String(a)])), acL('Año de atención', 'Any d\'atenció'))}
      ${sel('origen', [['', acL('Todas', 'Totes')], ['cuenta', ORI.cuenta], ['papel', ORI.papel], ['sinficha', ORI.sinficha], ['joven', ORI.joven]], acL('Tipo de ficha', 'Tipus de fitxa'))}
    </div>
    <div class="lis-res"><strong>${lista.length.toLocaleString()} ${acL('personas', 'persones')}</strong> · 👩 ${m.toLocaleString()} · 👨 ${h.toLocaleString()} · ${acL('otro/no consta', 'altre/no consta')} ${(lista.length - m - h).toLocaleString()}
      <span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;">
        <button class="sv-btn pri" onclick="lisExcel('')">⬇️ ${acL('Excel de esta lista', 'Excel d\'aquesta llista')}</button>
        <select onchange="if(this.value){ lisExcel(this.value); this.value=''; }" style="width:auto;margin:0;padding:6px 8px;font-size:12.5px;"><option value="">⬇️ ${acL('Excel con una hoja por…', 'Excel amb un full per…')}</option><option value="sexo">${acL('sexo', 'sexe')}</option><option value="edad">${acL('rango de edad', 'franja d\'edat')}</option><option value="tec">${acL('técnico/a', 'tècnic/a')}</option><option value="nac">${acL('nacionalidad', 'nacionalitat')}</option></select>
      </span></div>
    ${(st.sexo || st.edad || st.tec || st.nac || st.anio || st.origen) ? `<button class="link-btn" style="font-size:12.5px;" onclick="window.__lis={sexo:'',edad:'',tec:'',nac:'',anio:'',origen:'',ver:100};lisPintar()">✕ ${acL('Quitar filtros', 'Treure filtres')}</button>` : ''}
    <details class="pide" style="margin-top:10px;"${st.abierta ? ' open' : ''} ontoggle="window.__lis.abierta=this.open"><summary>👀 ${acL('Ver la lista con los nombres', 'Veure la llista amb els noms')} <span class="subtle" style="margin:0;font-weight:400;">· ${lista.length.toLocaleString()} ${acL('personas', 'persones')}</span></summary>
    <div class="imp-tabla-w" style="margin-top:8px;"><table class="imp-tabla"><thead><tr><th>${acL('Nombre', 'Nom')}</th><th>${acL('Sexo', 'Sexe')}</th><th>${acL('Edad', 'Edat')}</th><th>${acL('Nacionalidad', 'Nacionalitat')}</th><th>${acL('Municipio', 'Municipi')}</th><th>${acL('Técnico/a', 'Tècnic/a')}</th><th>${acL('Alta', 'Alta')}</th><th class="n">${acL('Veces atendida', 'Vegades atesa')}</th><th>${acL('Ficha', 'Fitxa')}</th></tr></thead>
    <tbody>${lista.slice(0, st.ver).map(f => `<tr${f.origen !== 'sinficha' ? ` style="cursor:pointer;" onclick="lisAbrir('${f.origen}', '${escAttr(f.id)}')"` : ''}><td><strong>${escAttr(f.nombre || '—')}</strong></td><td>${escAttr(estSexoEt(f.sexo))}</td><td>${f.edadHoy != null ? f.edadHoy : '—'}</td><td>${escAttr(f.nacionalidad || '—')}</td><td>${escAttr(f.municipio || '—')}</td><td>${escAttr((f.tecnicos || []).map(e => String(nombreTecnico(e) || e).split(' ')[0]).join(', ') || '—')}</td><td>${f.alta ? fechaCorta(f.alta) : (f.anio || '—')}</td><td class="n" title="${acL('Atenciones', 'Atencions')} ${f.nAt || 0} · ${acL('Actuaciones', 'Actuacions')} ${f.nAc || 0}${f.nReg ? ' · ' + acL('Histórico', 'Històric') + ' ' + f.nReg : ''}">${(f.nAt || 0) + (f.nAc || 0) + (f.nReg || 0)}</td><td>${escAttr(ORI[f.origen] || '')}</td></tr>`).join('')}</tbody></table></div>
    ${lista.length > st.ver ? `<button class="link-btn" style="margin-top:8px;" onclick="window.__lis.ver+=200;lisPintar()">${acL('Ver más', 'Veure\'n més')} (${(lista.length - st.ver).toLocaleString()})</button>` : ''}
    </details>
    ${!lista.length ? `<div class="empty-note">${acL('Nadie con estos filtros.', 'Ningú amb aquests filtres.')}</div>` : ''}
  </div>`;
}
function lisAbrir(origen, id){
  if(origen === 'cuenta'){ verPersonaStaff(id, 'personas'); return; }
  if(origen === 'papel'){ Promise.resolve(histVerDesdeCita(id)).catch(() => {}); }
  if(origen === 'joven'){ showScreen('jovenes'); renderJovenesScreen('usuarios'); }
}
async function lisExcel(agrupar){
  if(!window.ExcelJS){ alert(acL('No se ha podido cargar el generador de Excel. Recarga la página.', 'No s\'ha pogut carregar el generador d\'Excel. Recarrega la pàgina.')); return; }
  if(!window.__estDatos || !window.__estDatos.filas){ try { window.__estDatos = await estCargarPersonas(); } catch(e){ alert(e.message || e); return; } }
  window.__lis = window.__lis || {};
  const st = window.__lis, lista = lisFiltrar(window.__estDatos.filas).slice().sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)));
  if(!lista.length){ alert(acL('La lista está vacía.', 'La llista és buida.')); return; }
  const ORI = { cuenta: 'Con cuenta', papel: 'Histórico (papel)', sinficha: 'Atendida sin ficha', joven: 'Jóvenes en acción' };
  const filtros = [st.sexo && 'Sexo: ' + (st.sexo === 'nc' ? 'No consta' : estSexoEt(st.sexo)), st.edad && 'Edad: ' + st.edad, st.tec && 'Técnico/a: ' + (st.tec === '__ninguno' ? 'sin técnico' : nombreTecnico(st.tec)), st.nac && 'Nacionalidad: ' + ({ __esp: 'Española', __otras: 'Otras', __nc: 'No consta' }[st.nac] || st.nac), st.anio && 'Año: ' + st.anio, st.origen && 'Ficha: ' + ORI[st.origen]].filter(Boolean).join(' · ') || 'Todas las personas';
  const AZUL = 'FF1E3F66', ORO = 'FFF2BC2C', GRIS = 'FF5D6B82', BORDE = 'FFC9D6E6', ZEBRA = 'FFF6F8FB', AZUL2 = 'FFE8EEF6';
  const fino = { style: 'thin', color: { argb: BORDE } }, caja = { top: fino, left: fino, bottom: fino, right: fino };
  const libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.calcProperties = { fullCalcOnLoad: true };
  const CAB = ['Nº', 'Nombre', 'Sexo', 'Edad', 'Rango de edad', 'Nacionalidad', 'Municipio', 'Técnicos/as que la atendieron', 'Fecha de alta', 'Años atendida', 'Tipo de ficha', 'Atenciones', 'Actuaciones', 'Registros del histórico', 'Total veces atendida', 'Última vez', 'Áreas (proyectos y servicios)'];
  const hoja = (nombre, filas, sub) => {
    const h = libro.addWorksheet(String(nombre).replace(/[\\\/\?\*\[\]:']/g, ' ').slice(0, 31), { views: [{ state: 'frozen', ySplit: 4 }] });
    h.mergeCells(1, 1, 1, CAB.length); const t = h.getCell(1, 1); t.value = 'Listado de personas · ' + nombre; t.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; t.alignment = { vertical: 'middle', indent: 1 }; h.getRow(1).height = 30;
    h.mergeCells(2, 1, 2, CAB.length); const s2 = h.getCell(2, 1); s2.value = sub + ' · ' + filas.length + ' personas · generado el ' + new Date().toLocaleDateString('es-ES') + ' desde la Intranet de Logos (uso interno)'; s2.font = { italic: true, size: 10, color: { argb: GRIS } };
    for(let c = 1; c <= CAB.length; c++){ h.getCell(3, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORO } }; } h.getRow(3).height = 4;
    CAB.forEach((x, i) => { const c = h.getCell(4, i + 1); c.value = x; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = caja; });
    h.getRow(4).height = 30;
    filas.forEach((f, i) => { const r = h.addRow([i + 1, f.nombre || '', estSexoEt(f.sexo), f.edadHoy ?? '', lisEdadTxt(f.edadHoy), f.nacionalidad || 'No consta', f.municipio || 'No consta', (f.tecnicos || []).map(e => nombreTecnico(e) || e).join(', '), f.alta || '', (f.anios || []).join(', '), ORI[f.origen] || f.origen, f.nAt || 0, f.nAc || 0, f.nReg || 0, { formula: `L${5 + i}+M${5 + i}+N${5 + i}`, result: (f.nAt || 0) + (f.nAc || 0) + (f.nReg || 0) }, f.ult || '', (f.areas || []).filter(a => a !== EST_AREA_SIN).join(', ')]);
      r.eachCell({ includeEmpty: true }, c => { c.border = caja; c.font = { size: 10 }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }); });
    const n = filas.length, r1 = 5, rN = 4 + n, rt = rN + 2;
    const tot = [['Total personas', `COUNT(A${r1}:A${rN})`, n], ['Mujeres', `COUNTIF(C${r1}:C${rN},"Mujer")`, filas.filter(f => f.sexo === 'mujer').length], ['Hombres', `COUNTIF(C${r1}:C${rN},"Hombre")`, filas.filter(f => f.sexo === 'hombre').length], ['Edad media', `IFERROR(ROUND(AVERAGE(D${r1}:D${rN}),1),"")`, null]];
    tot.push(['Atenciones', `SUM(L${r1}:L${rN})`, filas.reduce((t, f) => t + (f.nAt || 0), 0)], ['Actuaciones', `SUM(M${r1}:M${rN})`, filas.reduce((t, f) => t + (f.nAc || 0), 0)], ['Registros del histórico', `SUM(N${r1}:N${rN})`, filas.reduce((t, f) => t + (f.nReg || 0), 0)], ['Total veces atendidas', `SUM(O${r1}:O${rN})`, filas.reduce((t, f) => t + (f.nAt || 0) + (f.nAc || 0) + (f.nReg || 0), 0)]);
    tot.forEach(([et, fo, v], k) => { const a = h.getCell(rt + k, 2), b = h.getCell(rt + k, 3); a.value = et; a.font = { bold: true, color: { argb: AZUL } }; b.value = { formula: fo, result: v ?? undefined }; b.font = { bold: true, color: { argb: AZUL } }; b.alignment = { horizontal: 'center' }; a.fill = b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; });
    [6, 32, 11, 7, 12, 18, 16, 30, 12, 14, 18, 11, 11, 12, 12, 12, 40].forEach((w, i) => { h.getColumn(i + 1).width = w; });
    h.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: CAB.length } };
    h.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '4:4' };
    h.headerFooter = { oddFooter: '&L&8Associació Logos · uso interno&R&8Página &P de &N' };
  };
  if(!agrupar) hoja('Listado', lista, filtros);
  else {
    const clave = { sexo: f => estSexoEt(f.sexo), edad: f => lisEdadTxt(f.edadHoy), tec: null, nac: f => f.nacionalidad || 'No consta' }[agrupar];
    const grupos = {};
    lista.forEach(f => { const ks = agrupar === 'tec' ? ((f.tecnicos || []).length ? f.tecnicos.map(e => nombreTecnico(e) || e) : ['Sin técnico registrado']) : [clave(f)]; ks.forEach(k => { (grupos[k] = grupos[k] || []).push(f); }); });
    const orden = agrupar === 'edad' ? LIS_EDADES.map(x => x[0]).concat(['No consta']) : Object.keys(grupos).sort((a, b) => grupos[b].length - grupos[a].length);
    // hoja resumen con el recuento de cada grupo
    const R = libro.addWorksheet('Resumen', { views: [{ showGridLines: false }] });
    R.getCell(1, 1).value = 'Listado por ' + ({ sexo: 'sexo', edad: 'rango de edad', tec: 'técnico/a', nac: 'nacionalidad' }[agrupar]); R.getCell(1, 1).font = { bold: true, size: 15, color: { argb: AZUL } };
    R.getCell(2, 1).value = filtros; R.getCell(2, 1).font = { italic: true, size: 10, color: { argb: GRIS } };
    ['Grupo', 'Personas', 'Mujeres', 'Hombres'].forEach((x, i) => { const c = R.getCell(4, i + 1); c.value = x; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.border = caja; c.alignment = { horizontal: 'center' }; });
    let r = 5; orden.filter(k => grupos[k]).forEach(k => { const g = grupos[k]; [k, g.length, g.filter(f => f.sexo === 'mujer').length, g.filter(f => f.sexo === 'hombre').length].forEach((v, i) => { const c = R.getCell(r, i + 1); c.value = v; c.border = caja; if(i) c.alignment = { horizontal: 'center' }; }); r++; });
    R.getCell(r, 1).value = 'Total'; [2, 3, 4].forEach(c => { R.getCell(r, c).value = { formula: `SUM(${String.fromCharCode(64 + c)}5:${String.fromCharCode(64 + c)}${r - 1})` }; });
    for(let c = 1; c <= 4; c++){ const x = R.getCell(r, c); x.font = { bold: true, color: { argb: AZUL } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; if(c > 1) x.alignment = { horizontal: 'center' }; }
    if(agrupar === 'tec'){ R.getCell(r + 2, 1).value = 'Una persona atendida por varios técnicos sale en la hoja de cada uno.'; R.getCell(r + 2, 1).font = { italic: true, size: 9, color: { argb: GRIS } }; }
    R.columns = [{ width: 34 }, { width: 12 }, { width: 12 }, { width: 12 }];
    orden.filter(k => grupos[k]).forEach(k => hoja(k, grupos[k], filtros));
  }
  // v286 · Detalle: cada atención, actuación y registro del histórico de las personas de la lista
  try {
    const E = window.__estDatos || {}, porId = {}; lista.forEach(f => { porId[f.id] = f; });
    const det = [];
    (E.at || []).forEach(a => { const f = porId[a.usuario_id || ('sf:' + estClaveNombre(a.nombre_referencia))]; if(f) det.push([String(a.creado_en || '').slice(0, 10), f.nombre, 'Atención', [...estAreasDeAtencion(a)].join(', ') || 'Atención', nombreTecnico(a.creado_por_email) || a.creado_por_email || '']); });
    (E.ac || []).forEach(a => { const f = porId[a.usuario_id] || (a.menor_id ? porId['j:' + a.menor_id] : null); if(f) det.push([String(a.fecha || '').slice(0, 10), f.nombre, 'Actuación', a.categoria || '', nombreTecnico(a.tecnico_email) || a.tecnico_email || '']); });
    lista.filter(f => f.origen === 'joven').forEach(f => (f.acts || []).forEach(a => det.push([String(a.fecha || '').slice(0, 10), f.nombre, 'Actuación', 'Jóvenes en acción', nombreTecnico(a.tecnico_email) || a.tecnico_email || ''])));
    lista.filter(f => f.origen === 'papel').forEach(f => (f.regs || []).forEach(r => det.push([r.anio ? String(r.anio) : '', f.nombre, 'Registro del histórico', r.txt || '', ''])));
    det.sort((x, y) => String(y[0]).localeCompare(String(x[0])) || String(x[1]).localeCompare(String(y[1])));
    const DH = libro.addWorksheet('Atenciones y actuaciones', { views: [{ state: 'frozen', ySplit: 4 }] });
    const CD = ['Fecha', 'Persona', 'Tipo', 'Qué (área, servicio o categoría)', 'Técnico/a'];
    DH.mergeCells(1, 1, 1, CD.length); const t1 = DH.getCell(1, 1); t1.value = 'Atenciones y actuaciones · ' + filtros; t1.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } }; t1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; DH.getRow(1).height = 28;
    DH.mergeCells(2, 1, 2, CD.length); DH.getCell(2, 1).value = det.length + ' registros de ' + lista.length + ' personas · del más reciente al más antiguo'; DH.getCell(2, 1).font = { italic: true, size: 10, color: { argb: GRIS } };
    CD.forEach((x, i) => { const c = DH.getCell(4, i + 1); c.value = x; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.border = caja; });
    det.forEach((r, i) => DH.addRow(r).eachCell({ includeEmpty: true }, c => { c.border = caja; c.font = { size: 10 }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }));
    const rD = 5 + det.length + 1;
    [['Atenciones', 'Atención'], ['Actuaciones', 'Actuación'], ['Registros del histórico', 'Registro del histórico']].forEach(([et, v], k) => { DH.getCell(rD + k, 2).value = et; DH.getCell(rD + k, 3).value = { formula: `COUNTIF(C5:C${4 + det.length},"${v}")`, result: det.filter(r => r[2] === v).length }; DH.getRow(rD + k).font = { bold: true, color: { argb: AZUL } }; });
    [12, 32, 20, 50, 26].forEach((w, i) => { DH.getColumn(i + 1).width = w; });
    DH.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: CD.length } };
  } catch(e){ console.warn('detalle atenciones', e); }
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Logos-listado' + (agrupar ? '-por-' + agrupar : '') + '-' + isoLocal() + '.xlsx');
}

// ===== v271 · ÁREAS (proyectos y servicios de Logos) para estadísticas y Excel =====
// Cada persona cuenta UNA vez en cada área en la que ha participado (puede estar en varias áreas).
const EST_AREA_TRAMITES = 'Bretxa Digital · trámites', EST_AREA_PRESTACIONES = 'Prestaciones y ayudas', EST_AREA_FORMACION = 'Formación y talleres',
  EST_AREA_EMPRENDE = 'Emprendeduría', EST_AREA_EMPLEO = 'Empleo e inserción', EST_AREA_OTRAS = 'Otras actuaciones', EST_AREA_SIN = 'Sin área registrada';
const EST_PROG_AREA = { nomes_bretxa: EST_AREA_TRAMITES, convo: 'Mirada Endavant', raices: 'Projecte Arrels: Reconnexió Familiar', la_caixa: 'Futur en Xarxa', job_club: 'JOB CLUB A3', ibercaja: 'Autonomia Digital Activa', red_arana: 'Red Araña (Ruraliza-T / YoEmprendo / Impulsa-T)', cuidem: 'Cuidem en igualtat' };
function estAreasDeTexto(txt){
  const out = new Set(), t = ' ' + proyNorm(txt) + ' '; if(t.trim().length < 2) return out;
  (typeof PROYECTOS_LOGOS !== 'undefined' ? PROYECTOS_LOGOS : []).forEach(n => { const k = proyNorm(n); if(k.length >= 4 && t.includes(' ' + k + ' ')) out.add(n); });
  if(/ (jovenes|joves) en accio/.test(t)) out.add('Jóvenes en acción');
  if(/ (red arana|ruraliza|yoemprendo|impulsa t) /.test(t)) out.add(EST_PROG_AREA.red_arana);
  if(/ (bretxa|tramit|tramite|tramites|cita previa|sepe|seguretat social|seguridad social|certificat digital|certificado digital|idcat|cl@ve|clave|padro|empadron|hisenda|hacienda|renda|extranjeria|estrangeria)/.test(t)) out.add(EST_AREA_TRAMITES);
  if(/ (formacio|formacion|curs |curso|taller|tic |capacitacio|alfabetitzacio)/.test(t)) out.add(EST_AREA_FORMACION);
  if(/ (emprend)/.test(t)) out.add(EST_AREA_EMPRENDE);
  if(/ (prestaci|ajut|ayuda|imv|ingres minim|renda garantida|beca)/.test(t) && !out.has(EST_AREA_TRAMITES)) out.add(EST_AREA_PRESTACIONES);
  if(/ (ocupaci|empleo|feina|treball|insercio|insercion|curriculum|cv |orientacio laboral|orientacion laboral)/.test(t)) out.add(EST_AREA_EMPLEO);
  return out;
}
function estAreasDeAtencion(a){
  const out = new Set(), arr = v => Array.isArray(v) ? v.filter(Boolean) : (v ? String(v).split('|').filter(Boolean) : []);
  if(arr(a.prestaciones).length) out.add(EST_AREA_PRESTACIONES);
  if(arr(a.tramites_bretxa).length) out.add(EST_AREA_TRAMITES);
  if(arr(a.emprendeduria).length) out.add(EST_AREA_EMPRENDE);
  if(arr(a.talleres).length) out.add(EST_AREA_FORMACION);
  arr(a.derivacion_programas).forEach(c => { if(EST_PROG_AREA[c]) out.add(EST_PROG_AREA[c]); else estAreasDeTexto(c).forEach(x => out.add(x)); });
  return out;
}
function estAreasLista(filas){
  const c = {}; filas.forEach(f => (f.areas || []).forEach(a => { c[a] = (c[a] || 0) + 1; }));
  return Object.entries(c).sort((a, b) => (a[0] === EST_AREA_SIN) - (b[0] === EST_AREA_SIN) || (a[0] === EST_AREA_OTRAS) - (b[0] === EST_AREA_OTRAS) || b[1] - a[1]).map(x => x[0]);
}
const estGrupoNac = f => !f.nacionalidad ? 'No consta' : f.nacionalidad === 'España' ? 'Española' : 'Otras nacionalidades';
const estSexoEt = k => k === 'mujer' ? 'Mujer' : k === 'hombre' ? 'Hombre' : k === 'otro' ? 'Otro' : 'No consta';

// Excel profesional: hoja «Datos» (una fila por persona, sin nombres) y todas las tablas calculadas con FÓRMULAS
// (CONTAR.SI.CONJUNTO / SUMA) sobre esa hoja: todo suma y se puede comprobar, filtrar o ampliar en Excel.
async function estExcelPro(){
  if(!window.ExcelJS){ alert(acL('No se ha podido cargar el generador de Excel. Recarga la página.', 'No s\'ha pogut carregar el generador d\'Excel. Recarrega la pàgina.')); return; }
  const st = window.__est, filas = estFiltrar(window.__estDatos.filas), N = filas.length;
  if(!N){ alert(acL('No hay personas con este filtro.', 'No hi ha persones amb aquest filtre.')); return; }
  const areas = estAreasLista(filas), TR = EST_TRAMOS.concat(['No consta']);
  const ORIG = { cuenta: 'Con cuenta', papel: 'Histórico (papel)', sinficha: 'Atendida sin ficha', joven: 'Jóvenes en acción' };
  const libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.created = new Date(); libro.title = 'Estadísticas de personas atendidas por área'; libro.calcProperties = { fullCalcOnLoad: true };
  const AZUL = 'FF1E3F66', AZUL2 = 'FFE8EEF6', ORO = 'FFF2BC2C', GRIS = 'FF5D6B82', BORDE = 'FFC9D6E6', ZEBRA = 'FFF6F8FB';
  const fino = { style: 'thin', color: { argb: BORDE } }, caja = { top: fino, left: fino, bottom: fino, right: fino };
  const colL = n => { let s = ''; while(n > 0){ const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const nomHoja = t => String(t).replace(/[\\\/\?\*\[\]:']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31);
  const filtroTxt = (st.origen === 'todas' ? 'Todas las personas' : ORIG[st.origen]) + (st.anio ? ' · ' + (st.anioModo === 'atendidas' ? 'atendidas en ' : 'alta en ') + st.anio : ' · hasta hoy');

  // ---------- Hoja «Datos» ----------
  const D = libro.addWorksheet('Datos', { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }], properties: { tabColor: { argb: GRIS } } });
  const cabD = ['Código', 'Origen', 'Año de alta', 'Años atendida', 'Sexo', 'Tramo de edad', 'Nacionalidad', 'Grupo nacionalidad', 'Municipio'].concat(areas);
  D.addRow(cabD);
  filas.forEach((f, i) => D.addRow([
    'P-' + String(i + 1).padStart(5, '0'), ORIG[f.origen] || f.origen, f.anio || '', (f.anios && f.anios.length ? f.anios : (f.anio ? [f.anio] : [])).join(', '),
    estSexoEt(f.sexo), f.tramo || 'No consta', f.nacionalidad || 'No consta', estGrupoNac(f), f.municipio || 'No consta'
  ].concat(areas.map(a => (f.areas || []).includes(a) ? 1 : 0))));
  D.columns.forEach((c, i) => { c.width = i < 9 ? [10, 18, 11, 16, 11, 13, 20, 20, 18][i] : Math.min(26, Math.max(12, String(cabD[i]).length * 0.9)); });
  D.getRow(1).height = 42;
  D.getRow(1).eachCell((c, i) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i > 9 ? 'FF2E5A8F' : AZUL } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; c.border = caja; });
  for(let r = 2; r <= N + 1; r++){ const row = D.getRow(r); row.eachCell({ includeEmpty: true }, (c, i) => { c.border = caja; c.font = { size: 10 }; if(i > 9 || i === 3) c.alignment = { horizontal: 'center' }; if(r % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }); }
  D.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cabD.length } };
  const RNG = k => `Datos!$${colL(k)}$2:$${colL(k)}$${N + 1}`;          // columna k (1 = A)
  const cSexo = RNG(5), cTramo = RNG(6), cNac = RNG(7), cGrupo = RNG(8), cMuni = RNG(9), cArea = a => RNG(10 + areas.indexOf(a));
  const cuenta = (conds, valor) => ({ formula: 'COUNTIFS(' + conds.map(([r, v]) => r + ',' + (typeof v === 'number' ? v : '"' + String(v).replace(/"/g, '""') + '"')).join(',') + ')', result: valor });
  let BASE = filas; const real = (pred) => BASE.filter(pred).length;
  const conArea = (a, f) => !a || (f.areas || []).includes(a);

  // ---------- utilidades de formato ----------
  const titulo = (h, txt, sub, ancho) => {
    h.mergeCells(1, 1, 1, ancho); const t = h.getCell(1, 1); t.value = txt; t.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; t.alignment = { vertical: 'middle', indent: 1 }; h.getRow(1).height = 32;
    h.mergeCells(2, 1, 2, ancho); const s2 = h.getCell(2, 1); s2.value = sub; s2.font = { italic: true, size: 10, color: { argb: GRIS } }; s2.alignment = { indent: 1 };
    h.getRow(3).height = 4; for(let c = 1; c <= ancho; c++) h.getCell(3, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORO } };
  };
  // Tabla con fórmulas. filasDef = [{ et, conds:[[rango,valor]...], real }]; cols = [{ et, conds, pred }]; añade Total (SUMA) y % sobre el total
  const tabla = (h, fila0, tituloT, cabPrim, filasDef, cols, conPct) => {
    h.getCell(fila0, 1).value = tituloT; h.getCell(fila0, 1).font = { bold: true, size: 12, color: { argb: AZUL } };
    const cab = [cabPrim].concat(cols.map(c => c.et)).concat(['Total']).concat(conPct ? ['% del total'] : []);
    const rC = fila0 + 1;
    cab.forEach((t, i) => { const c = h.getCell(rC, i + 1); c.value = t; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: i ? 'center' : 'left', vertical: 'middle', wrapText: true }; c.border = caja; });
    h.getRow(rC).height = 30;
    const r1 = rC + 1, nC = cols.length, cTot = nC + 2;
    filasDef.forEach((fd, k) => {
      const r = r1 + k; h.getCell(r, 1).value = fd.et;
      cols.forEach((c, j) => { h.getCell(r, j + 2).value = cuenta(fd.conds.concat(c.conds), real(f => fd.pred(f) && c.pred(f))); });
      h.getCell(r, cTot).value = { formula: `SUM(${colL(2)}${r}:${colL(nC + 1)}${r})`, result: real(fd.pred) };
      h.getCell(r, cTot).font = { bold: true, size: 10 };
      for(let i = 1; i <= cTot + (conPct ? 1 : 0); i++){ const c = h.getCell(r, i); c.border = caja; if(!c.font || !c.font.bold) c.font = { size: 10 }; if(k % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; if(i > 1) c.alignment = { horizontal: 'center' }; }
    });
    const rT = r1 + filasDef.length;
    h.getCell(rT, 1).value = 'Total';
    for(let i = 2; i <= cTot; i++) h.getCell(rT, i).value = { formula: `SUM(${colL(i)}${r1}:${colL(i)}${rT - 1})`, result: i === cTot ? filasDef.reduce((s0, fd) => s0 + real(fd.pred), 0) : filasDef.reduce((s0, fd) => s0 + real(f => fd.pred(f) && cols[i - 2].pred(f)), 0) };
    if(conPct){
      for(let r = r1; r <= rT; r++){ const c = h.getCell(r, cTot + 1); c.value = { formula: `IF($${colL(cTot)}$${rT}=0,0,${colL(cTot)}${r}/$${colL(cTot)}$${rT})` }; c.numFmt = '0.0%'; c.alignment = { horizontal: 'center' }; }
    }
    for(let i = 1; i <= cTot + (conPct ? 1 : 0); i++){ const c = h.getCell(rT, i); c.font = { bold: true, size: 10, color: { argb: AZUL } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; c.border = { top: { style: 'medium', color: { argb: AZUL } }, bottom: fino, left: fino, right: fino }; if(i > 1) c.alignment = { horizontal: 'center' }; }
    return rT + 2;
  };
  const SEXOS = [['Mujer', 'mujer'], ['Hombre', 'hombre'], ['Otro', 'otro'], ['No consta', '']];
  const colsSexo = SEXOS.map(([et, k]) => ({ et: et === 'Mujer' ? 'Mujeres' : et === 'Hombre' ? 'Hombres' : et, conds: [[cSexo, et]], pred: f => k ? f.sexo === k : !['mujer', 'hombre', 'otro'].includes(f.sexo) }));
  const nacs = estContar(filas, 'nacionalidad').map(x => x[0]).filter(Boolean);
  const munis = estContar(filas, 'municipio').map(x => x[0]).filter(Boolean);
  const bloqueArea = (h, a, fila0) => {
    const base = a ? [[cArea(a), 1]] : [], pb = f => conArea(a, f);
    let r = fila0;
    r = tabla(h, r, '1. Por sexo', 'Sexo', [{ et: 'Personas', conds: base, pred: pb }], colsSexo, false);
    r = tabla(h, r, '2. Por edad y sexo (edad en el momento del alta)', 'Tramo de edad', TR.map(t => ({ et: t === 'No consta' ? 'No consta' : t + ' años', conds: base.concat([[cTramo, t]]), pred: f => pb(f) && (f.tramo || 'No consta') === t })), colsSexo, true);
    r = tabla(h, r, '3. Por origen y sexo', 'Nacionalidad', ['Española', 'Otras nacionalidades', 'No consta'].map(g => ({ et: g, conds: base.concat([[cGrupo, g]]), pred: f => pb(f) && estGrupoNac(f) === g })), colsSexo, true);
    const nacA = nacs.filter(n => filas.some(f => pb(f) && f.nacionalidad === n)).concat(filas.some(f => pb(f) && !f.nacionalidad) ? ['No consta'] : []);
    r = tabla(h, r, '4. Por nacionalidad y sexo', 'Nacionalidad', nacA.map(n => ({ et: n, conds: base.concat([[cNac, n]]), pred: f => pb(f) && (f.nacionalidad || 'No consta') === n })), colsSexo, true);
    const munA = munis.filter(n => filas.some(f => pb(f) && f.municipio === n)).concat(filas.some(f => pb(f) && !f.municipio) ? ['No consta'] : []);
    r = tabla(h, r, '5. Por municipio y sexo', 'Municipio', munA.map(n => ({ et: n, conds: base.concat([[cMuni, n]]), pred: f => pb(f) && (f.municipio || 'No consta') === n })), colsSexo, true);
    return r;
  };
  const prep = (h, anchoPrim) => { h.columns = [{ width: anchoPrim }].concat(Array(7).fill({ width: 14 })); h.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 } }; h.headerFooter = { oddFooter: '&L&8Associació Logos · Intranet&R&8Página &P de &N' }; };

  // ---------- Hoja «Resumen» ----------
  const RS = libro.addWorksheet('Resumen', { views: [{ showGridLines: false }], properties: { tabColor: { argb: ORO } } });
  prep(RS, 34); titulo(RS, 'Personas atendidas · estadísticas por área', `Associació Logos – Projectes Socials · ${filtroTxt} · generado el ${new Date().toLocaleDateString('es-ES')} desde la Intranet`, 7);
  const kp = [['Personas distintas', { formula: `COUNTA(Datos!$A$2:$A$${N + 1})`, result: N }], ['Mujeres', cuenta([[cSexo, 'Mujer']], real(f => f.sexo === 'mujer'))], ['Hombres', cuenta([[cSexo, 'Hombre']], real(f => f.sexo === 'hombre'))],
    ['Otras nacionalidades', cuenta([[cGrupo, 'Otras nacionalidades']], real(f => estGrupoNac(f) === 'Otras nacionalidades'))], ['Áreas con actividad', areas.filter(a => a !== EST_AREA_SIN).length]];
  kp.forEach(([et, v], i) => { const r = 5 + i; RS.getCell(r, 1).value = et; RS.getCell(r, 1).font = { size: 11, color: { argb: GRIS } }; const c = RS.getCell(r, 2); c.value = v; c.font = { bold: true, size: 14, color: { argb: AZUL } }; c.alignment = { horizontal: 'center' }; c.border = { bottom: fino }; RS.getCell(r, 1).border = { bottom: fino }; });
  let rr = 11;
  rr = tabla(RS, rr, 'Personas por área y sexo', 'Área', areas.map(a => ({ et: a, conds: [[cArea(a), 1]], pred: f => conArea(a, f) })), colsSexo, false);
  RS.getCell(rr - 1, 1).value = 'Una persona cuenta una vez en cada área en la que ha participado: como puede estar en varias, la suma de las áreas puede ser mayor que el número de personas distintas.';
  RS.getCell(rr - 1, 1).font = { italic: true, size: 9, color: { argb: GRIS } };
  rr += 1;
  rr = tabla(RS, rr, 'Personas por área y edad', 'Área', areas.map(a => ({ et: a, conds: [[cArea(a), 1]], pred: f => conArea(a, f) })), TR.map(t => ({ et: t === 'No consta' ? 'No consta' : t, conds: [[cTramo, t]], pred: f => (f.tramo || 'No consta') === t })), false);
  rr = tabla(RS, rr, 'Personas por área y origen', 'Área', areas.map(a => ({ et: a, conds: [[cArea(a), 1]], pred: f => conArea(a, f) })), ['Española', 'Otras nacionalidades', 'No consta'].map(g => ({ et: g, conds: [[cGrupo, g]], pred: f => estGrupoNac(f) === g })), false);
  RS.columns = [{ width: 40 }].concat(Array(10).fill({ width: 14 }));

  // ---------- Hoja «Todas las personas» (por sexo, edad, nacionalidad y municipio) ----------
  const TT = libro.addWorksheet('Todas las personas', { views: [{ showGridLines: false }] });
  prep(TT, 30); titulo(TT, 'Todas las personas atendidas', filtroTxt + ' · cada persona cuenta una sola vez', 7); bloqueArea(TT, null, 5);

  // ---------- Una hoja por área ----------
  const usados = new Set(['Datos', 'Resumen', 'Todas las personas']);
  areas.forEach(a => {
    let nm = nomHoja(a), k = 2; while(usados.has(nm)){ nm = nomHoja(a).slice(0, 28) + ' ' + k++; } usados.add(nm);
    const h = libro.addWorksheet(nm, { views: [{ showGridLines: false }] });
    prep(h, 30); titulo(h, a, `${real(f => conArea(a, f)).toLocaleString('es-ES')} personas · ${filtroTxt}`, 7); bloqueArea(h, a, 5);
  });

  // ---------- v272 · Atenciones, actuaciones y registros del histórico: TODO el detalle ----------
  const codigo = {}, personaDe = {}; filas.forEach((f, i) => { codigo[f.id] = 'P-' + String(i + 1).padStart(5, '0'); personaDe[f.id] = f; });
  const [atR, acR, pyR, stR] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('atenciones').select('*').order('creado_en', { ascending: true }).range(a, b)).catch(() => ({ data: [] })),
    traerTodoPaginado((a, b) => sb.from('actuaciones').select('*').order('fecha', { ascending: true }).range(a, b)).catch(() => ({ data: [] })),
    sb.from('proyectos').select('id, nombre').then(r => r, () => ({ data: [] })),
    sb.from('staff').select('email, nombre').then(r => r, () => ({ data: [] }))
  ]);
  ((stR && stR.data) || []).forEach(x => { if(x.nombre) __mapaNombresTecnicos[x.email] = x.nombre; });
  const nomProy = {}; ((pyR && pyR.data) || []).forEach(x => { nomProy[x.id] = x.nombre; });
  const enAnio = iso => !st.anio || String(iso || '').slice(0, 4) === String(st.anio);
  const mesDe = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const lst = (arr, opts) => (Array.isArray(arr) ? arr : (arr ? String(arr).split('|') : [])).filter(Boolean).map(v => etiquetaOpt(opts, v)).join(', ');
  const AT_GENERAL = 'Atención general';
  const atRows = sinBorrados(atR.data || []).map(a => {
    const pid = a.usuario_id || ('sf:' + estClaveNombre(a.nombre_referencia)), f = personaDe[pid];
    if(!f || !a.creado_en || !enAnio(a.creado_en)) return null;
    const d = new Date(a.creado_en), ar = [...estAreasDeAtencion(a)];
    return { f, cod: codigo[pid], d, anio: d.getFullYear(), mes: mesDe(d), tec: nombreTecnico(a.creado_por_email) || '', dur: Number(a.duracion_minutos) || 0, areas: ar.length ? ar : [AT_GENERAL],
      prest: lst(a.prestaciones, PRESTACIONES_OPTS), tram: lst(a.tramites_bretxa, TRAMITES_BRETXA_OPTS), prog: lst(a.derivacion_programas, PROGRAMAS_OPTS), tall: lst(a.talleres, TALLERES_OPTS), empr: lst(a.emprendeduria, EMPRENDEDURIA_OPTS),
      ethos: a.ethos ? etiquetaOpt(ETHOS_OPTS, a.ethos) : '', deriv: a.derivacion ? etiquetaOpt(DERIVACION_OPTS, a.derivacion) : '', trabajo: a.encontro_trabajo ? String(trabajoEtiqueta(a.encontro_trabajo)).replace('💼 ', '') : '',
      conocio: a.como_conocio ? etiquetaOpt(COMO_CONOCIO_OPTS, a.como_conocio) : '', necesidades: a.necesidades_no_catalogadas || '', notas: a.notas || '' };
  }).filter(Boolean);
  const acRows = sinBorrados(acR.data || []).map(a => {
    const f = personaDe[a.usuario_id]; if(!f || !a.fecha || !enAnio(a.fecha)) return null;
    const d = new Date(String(a.fecha).slice(0, 10) + 'T00:00:00'), proy = (a.proyecto_id && nomProy[a.proyecto_id]) || a.categoria || '';
    const ar = [...estAreasDeTexto([a.categoria, a.proyecto_id ? nomProy[a.proyecto_id] : ''].filter(Boolean).join(' · '))];
    return { f, cod: codigo[a.usuario_id], d, anio: d.getFullYear(), mes: mesDe(d), tec: nombreTecnico(a.tecnico_email) || '', proy: proy || 'Sin proyecto/servicio', area: ar[0] || (proy ? EST_AREA_OTRAS : EST_AREA_SIN),
      desc: a.descripcion || '', estado: a.estado || '', revision: a.fecha_proxima_revision ? String(a.fecha_proxima_revision).slice(0, 10) : '' };
  }).filter(Boolean);
  const hiRows = [];
  filas.forEach(f => { if(f.origen !== 'papel') return; (f.regs || []).forEach(r => { if(st.anio && String(r.anio) !== String(st.anio)) return; hiRows.push({ f, cod: codigo[f.id], anio: r.anio || '', txt: r.txt || '', areas: [...estAreasDeTexto(r.txt)].join(', ') || (r.txt ? EST_AREA_OTRAS : EST_AREA_SIN) }); }); });

  // hoja de datos con estilo (para tablas grandes, sin colores celda a celda)
  const hojaDatos = (nombre, cab, rows, anchos, color) => {
    const h = libro.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 1, xSplit: 2 }], properties: { tabColor: { argb: color || GRIS } } });
    h.addRow(cab); rows.forEach(r => h.addRow(r));
    h.columns.forEach((c, i) => { c.width = anchos[i] || 14; });
    h.getRow(1).height = 36;
    h.getRow(1).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; c.border = caja; });
    const grande = rows.length > 4000;
    for(let r = 2; r <= rows.length + 1; r++){ const row = h.getRow(r); row.font = { size: 10 }; if(!grande) row.eachCell({ includeEmpty: true }, c => { c.border = caja; c.alignment = { vertical: 'top', wrapText: c.col > 12 }; if(r % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }); }
    h.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cab.length } };
    h.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
    return h;
  };
  const areasAt = [...new Set(atRows.flatMap(r => r.areas))].sort((a, b) => (a === AT_GENERAL) - (b === AT_GENERAL) || a.localeCompare(b));
  const cabAt = ['Nº', 'Código persona', 'Fecha', 'Año', 'Mes', 'Hora', 'Técnico/a', 'Sexo', 'Tramo de edad', 'Nacionalidad', 'Grupo nacionalidad', 'Municipio', 'Duración (min)', 'Prestaciones', 'Trámites Bretxa', 'Derivación a programas', 'Talleres', 'Emprendeduría', 'Situación residencial (ETHOS)', 'Derivación', 'Ha encontrado trabajo', 'Cómo nos conoció', 'Necesidades no catalogadas', 'Notas'].concat(areasAt);
  const HAT = hojaDatos('Atenciones', cabAt, atRows.map((r, i) => [i + 1, r.cod, new Date(Date.UTC(r.d.getFullYear(), r.d.getMonth(), r.d.getDate())), r.anio, r.mes, r.d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }), r.tec, estSexoEt(r.f.sexo), r.f.tramo || 'No consta', r.f.nacionalidad || 'No consta', estGrupoNac(r.f), r.f.municipio || 'No consta', r.dur || '',
    r.prest, r.tram, r.prog, r.tall, r.empr, r.ethos, r.deriv, r.trabajo, r.conocio, r.necesidades, r.notas].concat(areasAt.map(a => r.areas.includes(a) ? 1 : 0))),
    [6, 12, 11, 7, 9, 7, 20, 10, 12, 16, 18, 14, 10, 30, 30, 26, 22, 18, 22, 18, 16, 18, 28, 50].concat(areasAt.map(() => 13)), 'FF2463B8');
  HAT.getColumn(3).numFmt = 'dd/mm/yyyy';
  const cabAc = ['Nº', 'Código persona', 'Fecha', 'Año', 'Mes', 'Técnico/a', 'Sexo', 'Tramo de edad', 'Nacionalidad', 'Grupo nacionalidad', 'Municipio', 'Proyecto / servicio', 'Área', 'Descripción', 'Estado', 'Próxima revisión'];
  const HAC = hojaDatos('Actuaciones', cabAc, acRows.map((r, i) => [i + 1, r.cod, new Date(Date.UTC(r.d.getFullYear(), r.d.getMonth(), r.d.getDate())), r.anio, r.mes, r.tec, estSexoEt(r.f.sexo), r.f.tramo || 'No consta', r.f.nacionalidad || 'No consta', estGrupoNac(r.f), r.f.municipio || 'No consta', r.proy, r.area, r.desc, r.estado, r.revision]),
    [6, 12, 11, 7, 9, 20, 10, 12, 16, 18, 14, 30, 24, 60, 12, 13], 'FF1E8A4C');
  HAC.getColumn(3).numFmt = 'dd/mm/yyyy';
  if(hiRows.length) hojaDatos('Histórico (registros)', ['Código persona', 'Año', 'Servicio / proyecto / tipo', 'Áreas', 'Sexo', 'Tramo de edad', 'Nacionalidad', 'Grupo nacionalidad', 'Municipio'],
    hiRows.map(r => [r.cod, r.anio, r.txt, r.areas, estSexoEt(r.f.sexo), r.f.tramo || 'No consta', r.f.nacionalidad || 'No consta', estGrupoNac(r.f), r.f.municipio || 'No consta']), [12, 7, 60, 30, 10, 12, 16, 18, 14], 'FF8A6D1D');

  // ---------- Resúmenes de atenciones y actuaciones (fórmulas sobre esas hojas) ----------
  const RA = (k, NN) => `Atenciones!$${colL(k)}$2:$${colL(k)}$${Math.max(2, NN + 1)}`;
  const nAt = atRows.length, aSexo = RA(8, nAt), aMes = RA(5, nAt), aTec = RA(7, nAt), aArea = a => RA(25 + areasAt.indexOf(a), nAt);
  const esc = t => String(t).replace(/[~*?]/g, '~$&');
  const sexoCols = (rango, get) => SEXOS.map(([et, k]) => ({ et: et === 'Mujer' ? 'Mujeres' : et === 'Hombre' ? 'Hombres' : et, conds: [[rango, et]], pred: r => k ? get(r) === k : !['mujer', 'hombre', 'otro'].includes(get(r)) }));
  const RES = libro.addWorksheet('Atenciones · resumen', { views: [{ showGridLines: false }], properties: { tabColor: { argb: 'FF2463B8' } } });
  prep(RES, 40); titulo(RES, 'Atenciones recibidas', `${nAt.toLocaleString('es-ES')} atenciones · ${filtroTxt}`, 7);
  BASE = atRows;
  const kpA = [['Atenciones', { formula: `COUNTA(Atenciones!$B$2:$B$${Math.max(2, nAt + 1)})`, result: nAt }], ['Personas atendidas', new Set(atRows.map(r => r.cod)).size],
    ['Horas de atención registradas', { formula: `ROUND(SUM(Atenciones!$M$2:$M$${Math.max(2, nAt + 1)})/60,1)`, result: Math.round(atRows.reduce((s0, r) => s0 + r.dur, 0) / 6) / 10 }],
    ['Atenciones a mujeres', cuenta([[aSexo, 'Mujer']], atRows.filter(r => r.f.sexo === 'mujer').length)], ['Atenciones a hombres', cuenta([[aSexo, 'Hombre']], atRows.filter(r => r.f.sexo === 'hombre').length)]];
  kpA.forEach(([et, v], i) => { const r = 5 + i; RES.getCell(r, 1).value = et; RES.getCell(r, 1).font = { size: 11, color: { argb: GRIS } }; const c = RES.getCell(r, 2); c.value = v; c.font = { bold: true, size: 14, color: { argb: AZUL } }; c.alignment = { horizontal: 'center' }; RES.getCell(r, 1).border = { bottom: fino }; c.border = { bottom: fino }; });
  let ra = 11;
  if(nAt){
    const cs = sexoCols(aSexo, r => r.f.sexo);
    ra = tabla(RES, ra, '1. Atenciones por mes y sexo', 'Mes', [...new Set(atRows.map(r => r.mes))].sort().map(m => ({ et: m, conds: [[aMes, m]], pred: r => r.mes === m })), cs, true);
    ra = tabla(RES, ra, '2. Atenciones por área y sexo', 'Área', areasAt.map(a => ({ et: a, conds: [[aArea(a), 1]], pred: r => r.areas.includes(a) })), cs, false);
    RES.getCell(ra - 1, 1).value = 'Una atención puede tocar varias áreas: la suma puede ser mayor que el número de atenciones.'; RES.getCell(ra - 1, 1).font = { italic: true, size: 9, color: { argb: GRIS } };
    ra = tabla(RES, ra + 1, '3. Atenciones por técnico/a y sexo', 'Técnico/a', [...new Set(atRows.map(r => r.tec))].sort().map(t => ({ et: t || 'Sin técnico', conds: [[aTec, t]], pred: r => r.tec === t })), cs, true);
    let num = 4;
    [['Prestaciones', 14, PRESTACIONES_OPTS, 'prest'], ['Trámites Bretxa', 15, TRAMITES_BRETXA_OPTS, 'tram'], ['Derivación a programas', 16, PROGRAMAS_OPTS, 'prog'], ['Talleres', 17, TALLERES_OPTS, 'tall'], ['Emprendeduría', 18, EMPRENDEDURIA_OPTS, 'empr']].forEach(([et, col, opts, k]) => {
      const usados = opts.map(o => o[1]).filter(l => atRows.some(r => String(r[k]).includes(l)));
      if(!usados.length) return;
      ra = tabla(RES, ra, `${num++}. ${et}: cuántas atenciones, por sexo`, et, usados.map(l => ({ et: l, conds: [[RA(col, nAt), '*' + esc(l) + '*']], pred: r => String(r[k]).includes(l) })), cs, false);
    });
  }
  const RC = libro.addWorksheet('Actuaciones · resumen', { views: [{ showGridLines: false }], properties: { tabColor: { argb: 'FF1E8A4C' } } });
  prep(RC, 40); titulo(RC, 'Actuaciones (trámites, proyectos y formaciones)', `${acRows.length.toLocaleString('es-ES')} actuaciones · ${filtroTxt}`, 7);
  BASE = acRows;
  if(acRows.length){
    const RAC = k => `Actuaciones!$${colL(k)}$2:$${colL(k)}$${acRows.length + 1}`, cs2 = sexoCols(RAC(7), r => r.f.sexo);
    let rc = 5;
    rc = tabla(RC, rc, '1. Actuaciones por proyecto / servicio y sexo', 'Proyecto / servicio', [...new Set(acRows.map(r => r.proy))].sort().map(pn => ({ et: pn, conds: [[RAC(12), pn]], pred: r => r.proy === pn })), cs2, true);
    rc = tabla(RC, rc, '2. Actuaciones por área y sexo', 'Área', [...new Set(acRows.map(r => r.area))].sort().map(a => ({ et: a, conds: [[RAC(13), a]], pred: r => r.area === a })), cs2, true);
    rc = tabla(RC, rc, '3. Actuaciones por mes y sexo', 'Mes', [...new Set(acRows.map(r => r.mes))].sort().map(m => ({ et: m, conds: [[RAC(5), m]], pred: r => r.mes === m })), cs2, true);
    rc = tabla(RC, rc, '4. Actuaciones por técnico/a y sexo', 'Técnico/a', [...new Set(acRows.map(r => r.tec))].sort().map(t => ({ et: t || 'Sin técnico', conds: [[RAC(6), t]], pred: r => r.tec === t })), cs2, true);
  } else { RC.getCell(5, 1).value = 'No hay actuaciones con este filtro.'; }
  BASE = filas;
  usados.add('Atenciones · resumen'); usados.add('Actuaciones · resumen');

  // ---------- Notas ----------
  const NT = libro.addWorksheet('Notas', { views: [{ showGridLines: false }] });
  NT.columns = [{ width: 110 }];
  ['Cómo se ha hecho este Excel',
   '• Hoja «Datos»: una fila por persona, sin nombres ni datos de contacto (código P-00001…). Columnas de área: 1 = ha participado, 0 = no.',
   '• Todas las tablas están calculadas con fórmulas (CONTAR.SI.CONJUNTO y SUMA) sobre la hoja «Datos»: se pueden comprobar, y si se corrige un dato en «Datos», las tablas se recalculan solas.',
   '• Cada persona cuenta una sola vez en total y una vez en cada área. Una persona puede estar en varias áreas.',
   '• La edad es la del momento del alta. Las nacionalidades escritas de formas distintas (Marroc, Marruecos…) están agrupadas.',
   '• Origen: «Con cuenta» = ficha actual de la intranet; «Histórico (papel)» = registros importados o altas con consentimiento en papel; «Atendida sin ficha» = solo hay su nombre en una atención.',
   '• «Sin área registrada» = personas sin proyecto, servicio ni trámite apuntado. «Otras actuaciones» = actuaciones con un nombre que no corresponde a un proyecto o servicio de la lista.',
   '• Hojas «Atenciones» y «Actuaciones»: TODO el detalle de cada atención y actuación (fecha, técnico/a, servicios, prestaciones, trámites, derivaciones, talleres, ETHOS, notas…) con el código de la persona; no llevan nombre. Con el código se cruzan con «Datos».',
   '• «Atenciones · resumen» y «Actuaciones · resumen»: por mes, por área, por técnico/a y por servicio, siempre por sexo, con fórmulas sobre esas hojas.',
   '• «Histórico (registros)»: lo que consta de cada persona del histórico en cada año (servicio, proyecto, tipo).',
   '• Con un filtro de año, las atenciones y actuaciones son solo las de ese año.',
   '• Filtro aplicado: ' + filtroTxt + '.'
  ].forEach((t, i) => { const c = NT.getCell(i + 1, 1); c.value = t; c.alignment = { wrapText: true, vertical: 'top' }; c.font = i ? { size: 10.5 } : { bold: true, size: 14, color: { argb: AZUL } }; });

  // orden de las pestañas: Resumen, Todas, áreas…, Datos, Notas
  const orden = ['Resumen', 'Todas las personas', 'Atenciones · resumen', 'Actuaciones · resumen'].concat([...usados].filter(n => !['Datos', 'Resumen', 'Todas las personas', 'Atenciones · resumen', 'Actuaciones · resumen'].includes(n))).concat(['Datos', 'Atenciones', 'Actuaciones', 'Histórico (registros)', 'Notas']);
  libro._worksheets.filter(Boolean).forEach(w => { w.orderNo = orden.indexOf(w.name) < 0 ? 999 : orden.indexOf(w.name); });
  libro.views = [{ activeTab: 0 }];
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Logos-estadisticas-y-atenciones-' + isoLocal() + '.xlsx');
}
async function estExcel(){
  if(!window.ExcelJS){ alert(acL('No se ha podido cargar el generador de Excel. Recarga la página.', 'No s\'ha pogut carregar el generador d\'Excel. Recarrega la pàgina.')); return; }
  const T = estTablas(estFiltrar(window.__estDatos.filas)), st = window.__est, esCA = LANG_I === 'ca';
  const libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.created = new Date();
  const filtro = (st.origen === 'todas' ? acL('Todas las personas', 'Totes les persones') : st.origen === 'cuenta' ? acL('Con cuenta', 'Amb compte') : st.origen === 'sinficha' ? acL('Atendidas sin ficha', 'Ateses sense fitxa') : acL('Histórico (papel)', 'Històric (paper)')) + (st.anio ? ' · ' + acL('alta en ', 'alta el ') + st.anio : '');
  fichaHoja(libro, acL('Resumen', 'Resum'), [acL('Indicador', 'Indicador'), acL('Valor', 'Valor')], [[acL('Filtro', 'Filtre'), filtro], [acL('Total personas', 'Total persones'), T.tot], [acL('Fecha del informe', 'Data de l\'informe'), new Date().toLocaleDateString('es-ES')]].concat(T.sexo.map(r => [r[0], r[1] + ' (' + r[2] + ')'])));
  const cab = [acL('Categoría', 'Categoria'), acL('Personas', 'Persones'), '%'];
  fichaHoja(libro, acL('Sexo', 'Sexe'), cab, T.sexo);
  fichaHoja(libro, acL('Edad', 'Edat'), cab, T.edad);
  const cabS = cab.concat([acL('Mujeres', 'Dones'), acL('Hombres', 'Homes')]);
  fichaHoja(libro, acL('Nacionalidad', 'Nacionalitat'), cabS, T.origen.concat([['', '', '', '', '']]).concat(T.nac));
  fichaHoja(libro, acL('Municipio', 'Municipi'), cabS, T.muni);
  fichaHoja(libro, acL('Altas por año', 'Altes per any'), [acL('Año', 'Any'), 'Total', acL('Con cuenta', 'Amb compte'), acL('Histórico (papel)', 'Històric (paper)'), acL('Sin ficha', 'Sense fitxa'), acL('Mujeres', 'Dones'), acL('Hombres', 'Homes')], T.anio);
  { const TR = estTrayectoria(estFiltrar(window.__estDatos.filas)); fichaHoja(libro, acL('Atendidas cada año', 'Ateses cada any'), [acL('Año', 'Any'), 'Total', acL('Con cuenta', 'Amb compte'), acL('Histórico (papel)', 'Històric (paper)'), acL('Sin ficha', 'Sense fitxa'), acL('Mujeres', 'Dones'), acL('Hombres', 'Homes')], TR.anios.map(a => [a, TR.por[a].cuenta + TR.por[a].papel + TR.por[a].sinficha + (TR.por[a].joven || 0), TR.por[a].cuenta, TR.por[a].papel, TR.por[a].sinficha, TR.por[a].mujer, TR.por[a].hombre])); }
  fichaHoja(libro, acL('Sexo x edad', 'Sexe x edat'), [acL('Edad', 'Edat'), acL('Mujeres', 'Dones'), acL('Hombres', 'Homes'), acL('Otro / no consta', 'Altre / no consta'), 'Total'], T.cruce);
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Estadisticas-personas-' + isoLocal() + '.xlsx');
}

// ---------- 3) MEMORIA DE IMPACTO PARA ORGANISMOS ----------
const MEM_ODS = [
  ['1', 'Fin de la pobreza', 'Fi de la pobresa', ['inclusion', 'insercion', 'general']],
  ['4', 'Educación de calidad', 'Educació de qualitat', ['formacion', 'digital', 'juventud', 'general']],
  ['5', 'Igualdad de género', 'Igualtat de gènere', ['igualdad', 'general']],
  ['8', 'Trabajo decente y crecimiento económico', 'Treball digne i creixement econòmic', ['insercion', 'general']],
  ['10', 'Reducción de las desigualdades', 'Reducció de les desigualtats', ['inclusion', 'igualdad', 'digital', 'juventud', 'general']],
  ['3', 'Salud y bienestar', 'Salut i benestar', ['psicologico']],
  ['16', 'Paz, justicia e instituciones sólidas (acceso a derechos)', 'Pau, justícia i institucions sòlides (accés a drets)', ['inclusion', 'general']],
  ['17', 'Alianzas para lograr los objetivos', 'Aliances per assolir els objectius', ['general']]
];
function memTextosDefecto(){
  return {
    destinatario: '', proyecto: '',
    presentacion: acL('Associació Logos – Projectes Socials (NIF G55725436) es una entidad sin ánimo de lucro con sede en Carrer de la Pau del Protectorat, 14, 43004 Tarragona. Acompaña a personas y familias en situación de vulnerabilidad en el acceso a derechos, trámites, formación, empleo y participación comunitaria, con una atención cercana, profesional y orientada a la autonomía de cada persona.',
      'Associació Logos – Projectes Socials (NIF G55725436) és una entitat sense ànim de lucre amb seu al Carrer de la Pau del Protectorat, 14, 43004 Tarragona. Acompanya persones i famílies en situació de vulnerabilitat en l\'accés a drets, tràmits, formació, ocupació i participació comunitària, amb una atenció propera, professional i orientada a l\'autonomia de cada persona.'),
    objetivos: acL('• Facilitar el acceso a derechos, prestaciones y trámites administrativos.\n• Mejorar la empleabilidad y la inserción sociolaboral.\n• Reducir la brecha digital y aumentar la autonomía de las personas.\n• Favorecer el bienestar emocional y la participación comunitaria.',
      '• Facilitar l\'accés a drets, prestacions i tràmits administratius.\n• Millorar l\'ocupabilitat i la inserció sociolaboral.\n• Reduir la bretxa digital i augmentar l\'autonomia de les persones.\n• Afavorir el benestar emocional i la participació comunitària.'),
    actividades: acL('Atención individual (presencial y a distancia), acompañamiento en trámites, orientación sociolaboral, formación, derivación a recursos y seguimiento de cada itinerario. Toda la actividad se registra en la Intranet de Logos, lo que permite medir el volumen y los resultados con datos reales.',
      'Atenció individual (presencial i a distància), acompanyament en tràmits, orientació sociolaboral, formació, derivació a recursos i seguiment de cada itinerari. Tota l\'activitat es registra a la Intranet de Logos, cosa que permet mesurar el volum i els resultats amb dades reals.'),
    conclusiones: ''
  };
}
function memCargarTextos(){ let t = memTextosDefecto(); try { const g = JSON.parse(localStorage.getItem('memoria-textos') || 'null'); if(g) t = Object.assign(t, g); } catch(e){} return t; }
function memGuardarTextos(){
  const t = {}; ['destinatario', 'proyecto', 'presentacion', 'objetivos', 'actividades', 'conclusiones'].forEach(k => { const el = document.getElementById('mem-' + k); if(el) t[k] = el.value; });
  try { localStorage.setItem('memoria-textos', JSON.stringify(t)); } catch(e){}
  return t;
}
window.__mem = window.__mem || { anio: String(new Date().getFullYear()), desde: '', hasta: '', programa: '' };
function memRango(){
  const m = window.__mem;
  if(m.anio === 'rango' && m.desde && m.hasta) return { desde: m.desde, hasta: m.hasta };
  if(m.anio === 'todo') return { desde: '1990-01-01', hasta: isoLocal(), todo: true };
  const a = m.anio && m.anio !== 'rango' ? m.anio : String(new Date().getFullYear());
  const hoy = isoLocal();
  return { desde: a + '-01-01', hasta: (a + '-12-31') < hoy ? a + '-12-31' : hoy };
}
async function memRenderControles(cuerpo){
  const m = window.__mem, t = memCargarTextos(), esCA = LANG_I === 'ca';
  const anioAct = new Date().getFullYear(), anios = []; for(let a = anioAct; a >= anioAct - 8; a--) anios.push(a);
  cuerpo.innerHTML = `<div class="imp-noprint">
    <div class="panel-card" style="border-color:var(--gold);">
      <h3 style="margin-top:0;">📄 ${acL('Memoria de impacto para organismos', 'Memòria d\'impacte per a organismes')}</h3>
      <p class="subtle" style="margin:0 0 12px;">${acL('Genera un informe listo para presentar a la Generalitat, la Diputació, el Ajuntament o una fundación: alcance, perfil de las personas, actividad, resultados de impacto y alineación con los ODS. Solo usa cifras agregadas.', 'Genera un informe llest per presentar a la Generalitat, la Diputació, l\'Ajuntament o una fundació: abast, perfil de les persones, activitat, resultats d\'impacte i alineació amb els ODS. Només fa servir xifres agregades.')}</p>
      <div class="est-filtros">
        <label>${acL('Periodo', 'Període')}<select id="mem-anio" onchange="window.__mem.anio=this.value;document.getElementById('mem-rango').style.display=this.value==='rango'?'flex':'none'">${anios.map(a => `<option value="${a}"${String(m.anio) === String(a) ? ' selected' : ''}>${a}</option>`).join('')}<option value="todo"${m.anio === 'todo' ? ' selected' : ''}>${acL('Desde el inicio hasta hoy', 'Des de l\'inici fins avui')}</option><option value="rango"${m.anio === 'rango' ? ' selected' : ''}>${acL('Fechas concretas…', 'Dates concretes…')}</option></select></label>
        <span id="mem-rango" style="display:${m.anio === 'rango' ? 'flex' : 'none'};gap:6px;align-items:center;"><input type="date" id="mem-desde" value="${m.desde}" onchange="window.__mem.desde=this.value" style="width:auto;"> – <input type="date" id="mem-hasta" value="${m.hasta}" onchange="window.__mem.hasta=this.value" style="width:auto;"></span>
        <label>${acL('Programa', 'Programa')}<select onchange="window.__mem.programa=this.value"><option value="">${acL('Todo Logos', 'Tot Logos')}</option>${IMP_PROGRAMAS.filter(p => p[0] !== 'general').map(p => `<option value="${p[0]}"${m.programa === p[0] ? ' selected' : ''}>${acL(p[1], p[2])}</option>`).join('')}</select></label>
      </div>
      <div class="mem-campos">
        <div class="field"><label>${acL('Organismo destinatario (opcional)', 'Organisme destinatari (opcional)')}</label><input type="text" id="mem-destinatario" value="${escAttr(t.destinatario)}" placeholder="${acL('Ej.: Diputació de Tarragona', 'Ex.: Diputació de Tarragona')}"></div>
        <div class="field"><label>${acL('Proyecto o subvención (opcional)', 'Projecte o subvenció (opcional)')}</label><input type="text" id="mem-proyecto" value="${escAttr(t.proyecto)}" placeholder="${acL('Ej.: Mirada Endavant 2026', 'Ex.: Mirada Endavant 2026')}"></div>
      </div>
      <details class="plegable"><summary><span>✏️ ${acL('Textos de la memoria (editables)', 'Textos de la memòria (editables)')}</span></summary><div class="plegable-c">
        <div class="field"><label>${acL('1. Presentación de la entidad', '1. Presentació de l\'entitat')}</label><textarea id="mem-presentacion" rows="4">${escAttr(t.presentacion)}</textarea></div>
        <div class="field"><label>${acL('2. Objetivos', '2. Objectius')}</label><textarea id="mem-objetivos" rows="4">${escAttr(t.objetivos)}</textarea></div>
        <div class="field"><label>${acL('4. Actividades y metodología', '4. Activitats i metodologia')}</label><textarea id="mem-actividades" rows="4">${escAttr(t.actividades)}</textarea></div>
        <div class="field"><label>${acL('8. Valoración y conclusiones (si lo dejas vacío, se redacta solo con los datos)', '8. Valoració i conclusions (si ho deixes buit, es redacta sol amb les dades)')}</label><textarea id="mem-conclusiones" rows="4">${escAttr(t.conclusiones)}</textarea></div>
        <button class="link-btn" onclick="if(confirm('${acL('¿Volver a los textos por defecto?', 'Tornar als textos per defecte?')}')){try{localStorage.removeItem('memoria-textos')}catch(e){};renderImpacto('memoria')}">↺ ${acL('Textos por defecto', 'Textos per defecte')}</button>
      </div></details>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
        <button class="primary-btn" style="width:auto;margin:0;" onclick="memGenerar()">📊 ${acL('Generar memoria', 'Generar memòria')}</button>
        <button class="link-btn" id="mem-imprimir" style="display:none;" onclick="window.print()">🖨️ ${acL('Descargar PDF / imprimir', 'Descarregar PDF / imprimir')}</button>
        <button class="link-btn" id="mem-excel" style="display:none;" onclick="memExcel()">⬇️ ${acL('Anexo de datos (Excel)', 'Annex de dades (Excel)')}</button>
      </div>
    </div></div>
    <div id="mem-doc"></div>`;
}
function memEnRango(f, desde, hasta){ if(!f) return false; const d = String(f).slice(0, 10); return d >= desde && d <= hasta; }
async function memDatos(desde, hasta, programa){
  const sig = new Date(new Date(hasta + 'T00:00:00').getTime() + 86400000).toISOString().slice(0, 10);
  const rango = (q, col) => q.gte(col, desde).lt(col, sig);
  const [per, at, ac, tr, ci, imp, act] = await Promise.all([
    estCargarPersonas(),
    traerTodoPaginado((a, b) => rango(sb.from('atenciones').select('usuario_id, creado_en, prestaciones, tramites_bretxa, derivacion, como_conocio, duracion_minutos'), 'creado_en').range(a, b)),
    traerTodoPaginado((a, b) => rango(sb.from('actuaciones').select('usuario_id, fecha, categoria, resultado, derivado_a'), 'fecha').range(a, b)),
    traerTodoPaginado((a, b) => rango(sb.from('tramites').select('usuario_id, nombre_servicio, estado, creado_en, fecha_fin'), 'creado_en').range(a, b)),
    traerTodoPaginado((a, b) => rango(sb.from('citas').select('usuario_id, fecha, estado'), 'fecha').range(a, b)),
    IMPACTO_OK ? sb.rpc('impacto_resumen', { p_desde: desde, p_hasta: hasta, p_programa: programa || null }) : Promise.resolve({ data: null }),
    impActividad(desde, hasta)
  ]);
  const autoCambio = await impCambioAuto(desde, hasta).catch(() => null);
  const ambitos = await ambitosPeriodo(desde, hasta).catch(() => null);
  const atenciones = at.data || [], actuaciones = ac.data || [], tramites = sinBorrados(tr.data), citas = sinBorrados(ci.data);
  // Personas atendidas en el periodo: con alguna atención, actuación, trámite o cita + fichas del histórico con alta en el periodo
  const idsAtendidas = new Set([...atenciones, ...actuaciones, ...tramites, ...citas].map(x => x.usuario_id).filter(Boolean));
  const perfPorId = {}; per.filas.filter(f => f.origen === 'cuenta').forEach(f => { perfPorId[f.id] = f; });
  // con cuenta: con actividad en el periodo o dadas de alta en el periodo (todas, si es «desde el inicio»)
  per.filas.filter(f => f.origen === 'cuenta' && memEnRango(f.alta, desde, hasta)).forEach(f => idsAtendidas.add(f.id));
  const filasCuenta = [...idsAtendidas].map(id => perfPorId[id]).filter(Boolean);
  const anioD = Number(desde.slice(0, 4)), anioH = Number(hasta.slice(0, 4));
  const enAnios = f => (f.anios && f.anios.length ? f.anios : (f.anio ? [f.anio] : [])).some(a => a >= anioD && a <= anioH);
  // histórico: se le atendió en algún año del periodo (o se dio de alta dentro del periodo)
  const filasHist = per.filas.filter(f => f.origen === 'papel' && (memEnRango(f.alta, desde, hasta) || enAnios(f)));
  // atendidas sin ficha: alguna atención dentro del periodo
  const filasSinFicha = per.filas.filter(f => f.origen === 'sinficha' && (f.fechas || []).some(x => x >= desde && x <= hasta));
  const sinCuenta = filasSinFicha.length;
  const atendidas = filasCuenta.concat(filasHist).concat(filasSinFicha);
  const nuevas = per.filas.filter(f => memEnRango(f.alta || (f.origen === 'papel' && f.anio ? f.anio + '-07-01' : null), desde, hasta));
  // Servicios más frecuentes
  const cuenta = {}; const suma = k => { if(!k) return; cuenta[k] = (cuenta[k] || 0) + 1; };
  atenciones.forEach(a => { [...(a.prestaciones || []), ...(a.tramites_bretxa || [])].forEach(suma); });
  tramites.forEach(t => suma(t.nombre_servicio));
  actuaciones.forEach(x => suma(x.categoria));
  const servicios = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const conocio = {}; atenciones.forEach(a => { multiPartes(a.como_conocio).forEach(cv => { const o = COMO_CONOCIO_OPTS.find(x => x[0] === cv); const k = o ? ((typeof TXT_ES_CA !== 'undefined' && LANG_I === 'ca' && TXT_ES_CA[o[1]]) ? TXT_ES_CA[o[1]] : o[1]) : String(cv).replace(/^otro:/, ''); conocio[k] = (conocio[k] || 0) + 1; }); });
  const minutos = atenciones.reduce((s, a) => s + (Number(a.duracion_minutos) || 0), 0);
  const tramFin = tramites.filter(t => t.estado === 'hecho').length;
  const derivaciones = atenciones.filter(a => derivacionReal(a.derivacion)).length + actuaciones.filter(x => x.derivado_a && !/^no/i.test(x.derivado_a)).length;
  const resultados = {}; actuaciones.forEach(x => { if(x.resultado) resultados[x.resultado] = (resultados[x.resultado] || 0) + 1; });
  const tray = estTrayectoria(per.filas);
  return { desde, hasta, programa, atendidas, filasHist, sinCuenta, tray, nuevas, T: estTablas(atendidas), act: act || {}, atencionesN: atenciones.length, actuacionesN: actuaciones.length,
    tramitesN: tramites.length, tramFin, citasN: citas.length, minutos, servicios, conocio: Object.entries(conocio).sort((a, b) => b[1] - a[1]), derivaciones, resultados,
    imp: (imp && imp.data) || null, autoCambio, ambitos };
}
function memFrasesConclusion(d){
  const r = d.imp || {}, g = r.global || {}, T = d.T, esCA = LANG_I === 'ca';
  const muj = (T.sexo.find(x => x[0] === estSexoTxt('mujer')) || [0, 0, '0 %'])[2];
  const ext = T.origen[1][2];
  const f = [];
  f.push(acL(`Durante el periodo, Logos ha acompañado a ${T.tot.toLocaleString()} personas (${muj} mujeres; ${ext} de nacionalidad extranjera), con ${d.atencionesN.toLocaleString()} atenciones, ${d.actuacionesN.toLocaleString()} actuaciones y ${d.tramitesN.toLocaleString()} trámites iniciados.`,
    `Durant el període, Logos ha acompanyat ${T.tot.toLocaleString()} persones (${muj} dones; ${ext} de nacionalitat estrangera), amb ${d.atencionesN.toLocaleString()} atencions, ${d.actuacionesN.toLocaleString()} actuacions i ${d.tramitesN.toLocaleString()} tràmits iniciats.`));
  if(g.mejora !== null && g.mejora !== undefined) f.push(acL(`De las ${g.n} personas con medición inicial y de cierre, el ${impPct(g.mejora)} mejoró al menos en una dimensión (empleo, aprendizaje, autonomía o bienestar).`, `De les ${g.n} persones amb mesura inicial i de tancament, el ${impPct(g.mejora)} ha millorat almenys en una dimensió (ocupació, aprenentatge, autonomia o benestar).`));
  const ins = r.insercion || {};
  if(ins.tasa !== null && ins.tasa !== undefined) f.push(acL(`La tasa de inserción laboral de las personas que empezaron sin empleo fue del ${impPct(ins.tasa)}.`, `La taxa d'inserció laboral de les persones que van començar sense feina va ser del ${impPct(ins.tasa)}.`));
  f.push(acL('Estos resultados muestran la contribución de Logos a la inclusión y la autonomía de las personas atendidas; la entidad seguirá ampliando la medición de seguimiento a 6 y 12 meses para reforzar la evidencia de impacto.', 'Aquests resultats mostren la contribució de Logos a la inclusió i l\'autonomia de les persones ateses; l\'entitat continuarà ampliant la mesura de seguiment a 6 i 12 mesos per reforçar l\'evidència d\'impacte.'));
  return f.join('\n\n');
}
function memTablaHtml(cab, filas){ return `<table class="mem-tabla"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map((c, i) => `<td${i ? ' class="num"' : ''}>${escAttr(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
function memTextoHtml(t){ return escAttr(t || '').split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join(''); }
async function memGenerar(){
  const t = memGuardarTextos(), m = window.__mem;
  if(m.anio === 'rango' && !(m.desde && m.hasta)){ alert(acL('Elige las dos fechas del periodo.', 'Tria les dues dates del període.')); return; }
  const { desde, hasta } = memRango();
  const doc = document.getElementById('mem-doc');
  doc.innerHTML = `<div class="placeholder">${acL('Preparando la memoria… (puede tardar unos segundos)', 'Preparant la memòria… (pot trigar uns segons)')}</div>`;
  let d; try { d = await memDatos(desde, hasta, m.programa); } catch(e){ doc.innerHTML = gpAviso(escAttr(e.message || String(e))); return; }
  window.__memDatos = d; window.__memTextos = t;
  const r = d.imp || {}, g = r.global || {}, T = d.T, esCA = LANG_I === 'ca';
  const logo = (document.querySelector('.brand-logo-sidebar') || {}).src || '';
  const periodo = m.anio === 'todo' ? `${acL('Desde el inicio', 'Des de l\'inici')}${d.tray && d.tray.primero ? ' (' + d.tray.primero + ')' : ''} – ${impFecha(hasta)}` : `${impFecha(desde)} – ${impFecha(hasta)}`;
  const prog = m.programa ? impProg(m.programa) : acL('Todos los programas', 'Tots els programes');
  const kpi = (v, l) => `<div class="mem-kpi"><div class="mem-kpi-v">${v}</div><div class="mem-kpi-l">${l}</div></div>`;
  const pct = (n, tot) => tot ? (Math.round(n / tot * 1000) / 10).toString().replace('.', ',') + ' %' : '–';
  const nacTop = T.nac.slice(0, 12), nacResto = T.nac.slice(12).reduce((s, x) => s + x[1], 0);
  const ods = MEM_ODS.filter(o => !m.programa ? o[3].includes('general') : o[3].includes(m.programa));
  const horas = Math.round(d.minutos / 60);
  const dims = r.dims || {};
  const dimFila = (k, nom) => { const x = dims[k] || {}; return [nom, x.n || 0, x.mejora === null || x.mejora === undefined ? acL('datos insuficientes', 'dades insuficients') : impPct(x.mejora)]; };
  let n = 0; const sec = tit => `<h2 class="mem-h2"><span>${++n}</span> ${tit}</h2>`;
  doc.innerHTML = `<article class="mem-doc">
    <section class="mem-portada">
      ${logo ? `<div class="mem-logo-band"><img src="${logo}" alt="Logos" class="mem-logo"></div>` : ''}
      <div class="mem-eyebrow">${acL('Memoria de impacto social', 'Memòria d\'impacte social')}</div>
      <h1 class="mem-h1">${t.proyecto ? escAttr(t.proyecto) : 'Associació Logos – Projectes Socials'}</h1>
      <div class="mem-meta">${acL('Periodo', 'Període')}: <strong>${periodo}</strong> · ${escAttr(prog)}${t.destinatario ? `<br>${acL('Presentada a', 'Presentada a')}: <strong>${escAttr(t.destinatario)}</strong>` : ''}</div>
      <div class="mem-kpis">
        ${kpi(T.tot.toLocaleString(), acL('personas atendidas', 'persones ateses'))}
        ${kpi(d.atencionesN.toLocaleString(), acL('atenciones', 'atencions'))}
        ${kpi(d.actuacionesN.toLocaleString(), acL('actuaciones', 'actuacions'))}
        ${kpi(g.mejora === null || g.mejora === undefined ? '–' : impPct(g.mejora), acL('mejora en alguna dimensión', 'millora en alguna dimensió'))}
      </div>
      <div class="mem-fecha">Associació Logos – Projectes Socials · NIF G55725436 · Carrer de la Pau del Protectorat, 14 · 43004 Tarragona · ${acL('Informe generado el', 'Informe generat el')} ${new Date().toLocaleDateString(esCA ? 'ca-ES' : 'es-ES')}</div>
    </section>
    ${sec(acL('Presentación de la entidad', 'Presentació de l\'entitat'))}${memTextoHtml(t.presentacion)}
    ${sec(acL('Objetivos', 'Objectius'))}${memTextoHtml(t.objetivos)}
    ${sec(acL('Alcance y perfil de las personas atendidas', 'Abast i perfil de les persones ateses'))}
    <div class="mem-kpis sm">${kpi(T.tot.toLocaleString(), acL('personas distintas atendidas', 'persones diferents ateses'))}${kpi(d.nuevas.length.toLocaleString(), acL('nuevas altas en el periodo', 'noves altes en el període'))}${kpi(pct((T.sexo.find(x => x[0] === estSexoTxt('mujer')) || [0, 0])[1], T.tot), acL('mujeres', 'dones'))}${kpi(T.origen[1][2], acL('nacionalidad extranjera', 'nacionalitat estrangera'))}</div>
    <div class="mem-2col">
      <div><h3>${acL('Por sexo', 'Per sexe')}</h3>${memTablaHtml([acL('Sexo', 'Sexe'), acL('Personas', 'Persones'), '%'], T.sexo)}</div>
      <div><h3>${acL('Por edad', 'Per edat')}</h3>${memTablaHtml([acL('Tramo', 'Tram'), acL('Personas', 'Persones'), '%'], T.edad)}</div>
      <div><h3>${acL('Por nacionalidad', 'Per nacionalitat')}</h3>${memTablaHtml([acL('Nacionalidad', 'Nacionalitat'), acL('Personas', 'Persones'), '%'], T.origen.concat(nacTop).concat(nacResto ? [[acL('Otras', 'Altres'), nacResto, pct(nacResto, T.tot)]] : []))}</div>
      <div><h3>${acL('Por municipio', 'Per municipi')}</h3>${memTablaHtml([acL('Municipio', 'Municipi'), acL('Personas', 'Persones'), '%'], T.muni.slice(0, 10))}</div>
    </div>
    <h3>${acL('Sexo por tramo de edad', 'Sexe per tram d\'edat')}</h3>${memTablaHtml([acL('Edad', 'Edat'), acL('Mujeres', 'Dones'), acL('Hombres', 'Homes'), acL('Otro / no consta', 'Altre / no consta'), 'Total'], T.cruce)}
    ${d.sinCuenta ? `<p class="mem-nota">${acL(`El total incluye ${d.sinCuenta} personas atendidas sin ficha completa (solo consta su nombre en la atención): cuentan como atendidas, con «no consta» en sexo, edad y nacionalidad.`, `El total inclou ${d.sinCuenta} persones ateses sense fitxa completa (només hi consta el nom a l'atenció): compten com a ateses, amb «no consta» en sexe, edat i nacionalitat.`)}</p>` : ''}
    ${d.ambitos && d.ambitos.total ? `<h3>${acL('Personas acompañadas por ámbito', 'Persones acompanyades per àmbit')}</h3>${memTablaHtml([acL('Ámbito', 'Àmbit'), acL('Personas', 'Persones'), '%', acL('Con logro registrado', 'Amb assoliment registrat')], Object.keys(AMBITOS_TXT).map(k => [acL(AMBITOS_TXT[k][1], AMBITOS_TXT[k][2]), d.ambitos.acomp[k].toLocaleString(), Math.round(d.ambitos.acomp[k] / d.ambitos.total * 100) + ' %', d.ambitos.logro[k].toLocaleString()]))}<p class="mem-nota">${acL('Incluye el histórico (según el servicio de cada registro) y la actividad de la plataforma. Una persona puede estar en varios ámbitos.', 'Inclou l\'històric (segons el servei de cada registre) i l\'activitat de la plataforma. Una persona pot ser a diversos àmbits.')}</p>` : ''}
    ${sec(acL('Trayectoria: personas acompañadas hasta la fecha', 'Trajectòria: persones acompanyades fins avui'))}
    <div class="mem-kpis sm">${kpi(d.tray.total.toLocaleString(), acL(`personas distintas desde ${d.tray.primero || ''}`, `persones diferents des de ${d.tray.primero || ''}`))}${kpi(d.tray.repiten.toLocaleString(), acL('han vuelto en más de un año', 'han tornat en més d\'un any'))}${kpi(d.tray.anios.length.toLocaleString(), acL('años de actividad', 'anys d\'activitat'))}</div>
    <div class="mem-tray">${(() => { const mx = Math.max(1, ...d.tray.anios.map(a => d.tray.por[a].cuenta + d.tray.por[a].papel + d.tray.por[a].sinficha + (d.tray.por[a].joven || 0))); return d.tray.anios.map(a => { const x = d.tray.por[a], t = x.cuenta + x.papel + x.sinficha + (x.joven || 0); return `<div class="mem-tray-f"><span class="mem-tray-a">${a}</span><span class="mem-tray-b"><i class="c1" style="width:${x.papel / mx * 100}%"></i><i class="c2" style="width:${x.cuenta / mx * 100}%"></i><i class="c3" style="width:${x.sinficha / mx * 100}%"></i></span><span class="mem-tray-n">${t.toLocaleString()}</span></div>`; }).join(''); })()}
      <div class="mem-tray-ley"><span><i class="c1"></i>${acL('Histórico (consentimiento en papel)', 'Històric (consentiment en paper)')}</span><span><i class="c2"></i>${acL('Con cuenta en la plataforma', 'Amb compte a la plataforma')}</span><span><i class="c3"></i>${acL('Atendidas sin ficha', 'Ateses sense fitxa')}</span></div></div>
    ${memTablaHtml([acL('Año', 'Any'), acL('Personas atendidas', 'Persones ateses'), acL('Histórico', 'Històric'), acL('Con cuenta', 'Amb compte'), acL('Sin ficha', 'Sense fitxa')], d.tray.anios.map(a => [a, (d.tray.por[a].cuenta + d.tray.por[a].papel + d.tray.por[a].sinficha + (d.tray.por[a].joven || 0)).toLocaleString(), d.tray.por[a].papel.toLocaleString(), d.tray.por[a].cuenta.toLocaleString(), d.tray.por[a].sinficha.toLocaleString()]))}
    <p class="mem-nota">${acL('Una persona cuenta en cada año en que fue atendida; en el total de arriba, una sola vez. Incluye el histórico anterior a la plataforma (fichas en papel con consentimiento firmado).', 'Una persona compta en cada any en què va ser atesa; en el total de dalt, una sola vegada. Inclou l\'històric anterior a la plataforma (fitxes en paper amb consentiment signat).')}</p>
    ${'' ? `<p class="mem-nota">${acL(`Además, se registraron ${d.sinCuenta} atenciones a personas sin ficha en la plataforma (consultas puntuales), que no se incluyen en el perfil.`, `A més, es van registrar ${d.sinCuenta} atencions a persones sense fitxa a la plataforma (consultes puntuals), que no s'inclouen en el perfil.`)}</p>` : ''}
    ${sec(acL('Actividades y metodología', 'Activitats i metodologia'))}${memTextoHtml(t.actividades)}
    <div class="mem-kpis sm">${kpi(d.atencionesN.toLocaleString(), acL('atenciones', 'atencions'))}${kpi(horas.toLocaleString() + ' h', acL('de atención registrada', 'd\'atenció registrada'))}${kpi(d.tramitesN.toLocaleString(), acL('trámites iniciados', 'tràmits iniciats'))}${kpi(d.tramFin.toLocaleString(), acL('trámites finalizados', 'tràmits finalitzats'))}${kpi(d.citasN.toLocaleString(), acL('citas', 'cites'))}${kpi(d.derivaciones.toLocaleString(), acL('derivaciones a recursos', 'derivacions a recursos'))}${d.act.certificados ? kpi(d.act.certificados.toLocaleString(), acL('certificados de formación', 'certificats de formació')) : ''}</div>
    ${d.servicios.length ? `<h3>${acL('Servicios y trámites más frecuentes', 'Serveis i tràmits més freqüents')}</h3>${memTablaHtml([acL('Servicio / trámite', 'Servei / tràmit'), acL('Veces', 'Vegades')], d.servicios)}` : ''}
    ${d.conocio.length ? `<h3>${acL('Cómo llegan las personas a Logos', 'Com arriben les persones a Logos')}</h3>${memTablaHtml([acL('Vía', 'Via'), acL('Atenciones', 'Atencions')], d.conocio.slice(0, 10))}` : ''}
    ${sec(acL('Resultados e impacto', 'Resultats i impacte'))}
    ${(() => { const rs = d.resultados || {}, conR = Object.values(rs).reduce((x, v) => x + v, 0), cons = rs.conseguido || 0;
      return `<h3>${acL('Resultados registrados en la actividad diaria', 'Resultats registrats a l\'activitat diària')}</h3><div class="mem-kpis sm">${kpi(conR ? Math.round(cons / conR * 100) + ' %' : '–', acL(`actuaciones con el objetivo conseguido (${cons} de ${conR})`, `actuacions amb l'objectiu aconseguit (${cons} de ${conR})`))}${kpi(d.tramitesN ? Math.round(d.tramFin / d.tramitesN * 100) + ' %' : '–', acL(`trámites finalizados (${d.tramFin} de ${d.tramitesN})`, `tràmits finalitzats (${d.tramFin} de ${d.tramitesN})`))}${kpi(d.derivaciones.toLocaleString(), acL('derivaciones a otros recursos', 'derivacions a altres recursos'))}${kpi((d.tray ? d.tray.repiten : 0).toLocaleString(), acL('personas que han vuelto otro año', 'persones que han tornat un altre any'))}</div>`; })()}
    ${(g.mejora === null || g.mejora === undefined) && d.autoCambio && d.autoCambio.base ? `<h3>${acL('Logros por dimensión (registro automático)', 'Assoliments per dimensió (registre automàtic)')}</h3>
      <p>${acL(`De ${d.autoCambio.base} personas atendidas en el periodo, el ${impPct(d.autoCambio.pct)} logró al menos un resultado registrado.`, `De ${d.autoCambio.base} persones ateses en el període, el ${impPct(d.autoCambio.pct)} ha aconseguit almenys un resultat registrat.`)}</p>
      ${memTablaHtml([acL('Dimensión', 'Dimensió'), acL('Personas con logro', 'Persones amb assoliment'), '%'], [['empleo', acL('Económica (empleo, inserción o prestación)', 'Econòmica (feina, inserció o prestació)')], ['aprendizaje', acL('Aprendizaje (formación, certificados)', 'Aprenentatge (formació, certificats)')], ['autonomia', acL('Autonomía y acceso a derechos (trámites resueltos)', 'Autonomia i accés a drets (tràmits resolts)')], ['bienestar', acL('Bienestar y apoyo', 'Benestar i suport')]].map(([k, n]) => [n, d.autoCambio.dims[k].n, impPct(d.autoCambio.dims[k].pct)]))}` : ''}
    <h3>${acL('Cambio medido en las personas (fichas de impacto)', 'Canvi mesurat en les persones (fitxes d\'impacte)')}</h3>
    ${g.mejora === null || g.mejora === undefined
      ? `<p>${acL('En este periodo todavía no hay suficientes personas con medición inicial y de cierre (mínimo 5) para presentar resultados de cambio. La entidad está implantando las fichas de impacto (bienestar WHO-5, soledad UCLA-3, empleo, competencias y autonomía), que permitirán mostrarlos en próximas memorias.', 'En aquest període encara no hi ha prou persones amb mesura inicial i de tancament (mínim 5) per presentar resultats de canvi. L\'entitat està implantant les fitxes d\'impacte (benestar WHO-5, solitud UCLA-3, ocupació, competències i autonomia), que permetran mostrar-los en properes memòries.')}</p>`
      : `<div class="mem-kpis sm">${kpi(impPct(g.mejora), acL('mejoró en al menos una dimensión', 'ha millorat en almenys una dimensió'))}${kpi(g.n, acL('personas con inicio y cierre', 'persones amb inici i tancament'))}${(r.insercion || {}).tasa !== null && (r.insercion || {}).tasa !== undefined ? kpi(impPct(r.insercion.tasa), acL('inserción laboral', 'inserció laboral')) : ''}${((r.medias || {}).satisfaccion || {}).media ? kpi(impNum(r.medias.satisfaccion.media, 1) + ' / 5', acL('satisfacción', 'satisfacció')) : ''}</div>
        ${memTablaHtml([acL('Dimensión', 'Dimensió'), 'n', acL('Con mejora', 'Amb millora')], [dimFila('empleo', acL('Económica · empleo', 'Econòmica · ocupació')), dimFila('aprendizaje', acL('Aprendizaje', 'Aprenentatge')), dimFila('autonomia', acL('Autonomía', 'Autonomia')), dimFila('bienestar', acL('Bienestar emocional', 'Benestar emocional'))])}`}
    ${(r.equidad && ((r.equidad.genero || []).length || (r.equidad.edad || []).length)) ? `<h3>${acL('Equidad: mejora por grupo', 'Equitat: millora per grup')}</h3>${memTablaHtml([acL('Grupo', 'Grup'), 'n', acL('Con mejora', 'Amb millora')], [...(r.equidad.genero || []).map(x => [estSexoTxt(x.clave), x.n, x.mejora === null || x.mejora === undefined ? '<5' : impPct(x.mejora)]), ...(r.equidad.edad || []).map(x => [x.clave + ' ' + acL('años', 'anys'), x.n, x.mejora === null || x.mejora === undefined ? '<5' : impPct(x.mejora)])])}` : ''}
    ${sec(acL('Contribución a los Objetivos de Desarrollo Sostenible', 'Contribució als Objectius de Desenvolupament Sostenible'))}
    <div class="mem-ods">${ods.map(o => `<div class="mem-ods-i"><span class="mem-ods-n">${o[0]}</span><span>${acL(o[1], o[2])}</span></div>`).join('')}</div>
    ${sec(acL('Metodología de medición y protección de datos', 'Metodologia de mesura i protecció de dades'))}
    <p>${acL('Los datos proceden de los registros diarios de la Intranet de Logos (atenciones, actuaciones, trámites y citas) y de las fichas de impacto, que recogen la situación de cada persona al inicio, al cierre y a los 6 y 12 meses con instrumentos validados (WHO-5 para el bienestar, UCLA-3 para la soledad) y escalas de competencias y autonomía. Cada persona se cuenta una sola vez en el periodo; la edad se calcula en el momento del alta.', 'Les dades provenen dels registres diaris de la Intranet de Logos (atencions, actuacions, tràmits i cites) i de les fitxes d\'impacte, que recullen la situació de cada persona a l\'inici, al tancament i als 6 i 12 mesos amb instruments validats (WHO-5 per al benestar, UCLA-3 per a la solitud) i escales de competències i autonomia. Cada persona es compta una sola vegada en el període; l\'edat es calcula en el moment de l\'alta.')}</p>
    <p>${acL('La memoria solo contiene cifras agregadas: no incluye nombres ni datos que permitan identificar a nadie, y los resultados de grupos de menos de 5 personas no se muestran. Todas las personas atendidas han firmado su consentimiento de protección de datos (en papel o de forma digital), conforme al RGPD y a la LOPDGDD. Las cifras de cambio muestran asociación entre el acompañamiento y la mejora, no causalidad.', 'La memòria només conté xifres agregades: no inclou noms ni dades que permetin identificar ningú, i els resultats de grups de menys de 5 persones no es mostren. Totes les persones ateses han signat el consentiment de protecció de dades (en paper o de forma digital), d\'acord amb el RGPD i la LOPDGDD. Les xifres de canvi mostren associació entre l\'acompanyament i la millora, no causalitat.')}</p>
    ${sec(acL('Valoración y conclusiones', 'Valoració i conclusions'))}${memTextoHtml(t.conclusiones || memFrasesConclusion(d))}
    <div class="mem-firma"><div>${acL('Tarragona,', 'Tarragona,')} ${new Date().toLocaleDateString(esCA ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</div><div class="mem-firma-l">${acL('Firma y sello de la entidad', 'Signatura i segell de l\'entitat')}</div></div>
  </article>`;
  // Cada título con su tabla, juntos (para que al imprimir no queden separados en páginas distintas)
  doc.querySelectorAll('.mem-doc > h3').forEach(h => { const t = h.nextElementSibling; if(t && t.classList.contains('mem-tabla')){ const w = document.createElement('div'); w.className = 'mem-blq'; h.before(w); w.appendChild(h); w.appendChild(t); } });
  ['mem-imprimir', 'mem-excel'].forEach(id => { const b = document.getElementById(id); if(b) b.style.display = ''; });
  doc.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function memExcel(){
  const d = window.__memDatos; if(!d) return;
  if(!window.ExcelJS){ alert(acL('No se ha podido cargar el generador de Excel. Recarga la página.', 'No s\'ha pogut carregar el generador d\'Excel. Recarrega la pàgina.')); return; }
  const T = d.T, r = d.imp || {}, g = r.global || {}, libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.created = new Date();
  const cab = [acL('Categoría', 'Categoria'), acL('Personas', 'Persones'), '%'];
  fichaHoja(libro, acL('Indicadores', 'Indicadors'), [acL('Indicador', 'Indicador'), acL('Valor', 'Valor')], [
    [acL('Periodo', 'Període'), impFecha(d.desde) + ' – ' + impFecha(d.hasta)], [acL('Programa', 'Programa'), d.programa ? impProg(d.programa) : acL('Todos', 'Tots')],
    [acL('Personas distintas atendidas', 'Persones diferents ateses'), T.tot], [acL('Nuevas altas en el periodo', 'Noves altes en el període'), d.nuevas.length],
    [acL('Atenciones', 'Atencions'), d.atencionesN], [acL('Horas de atención registradas', 'Hores d\'atenció registrades'), Math.round(d.minutos / 60)],
    [acL('Actuaciones', 'Actuacions'), d.actuacionesN], [acL('Trámites iniciados', 'Tràmits iniciats'), d.tramitesN], [acL('Trámites finalizados', 'Tràmits finalitzats'), d.tramFin],
    [acL('Citas', 'Cites'), d.citasN], [acL('Derivaciones a recursos', 'Derivacions a recursos'), d.derivaciones], [acL('Certificados de formación', 'Certificats de formació'), d.act.certificados || 0],
    [acL('% mejora en alguna dimensión', '% millora en alguna dimensió'), g.mejora === null || g.mejora === undefined ? acL('datos insuficientes', 'dades insuficients') : impPct(g.mejora)],
    [acL('Personas con inicio y cierre (n)', 'Persones amb inici i tancament (n)'), g.n || 0],
    [acL('Inserción laboral', 'Inserció laboral'), (r.insercion || {}).tasa === null || (r.insercion || {}).tasa === undefined ? '–' : impPct(r.insercion.tasa)]]);
  fichaHoja(libro, acL('Sexo', 'Sexe'), cab, T.sexo);
  fichaHoja(libro, acL('Edad', 'Edat'), cab, T.edad);
  fichaHoja(libro, acL('Nacionalidad', 'Nacionalitat'), cab, T.origen.concat([['', '', '']]).concat(T.nac));
  fichaHoja(libro, acL('Municipio', 'Municipi'), cab, T.muni);
  fichaHoja(libro, acL('Sexo x edad', 'Sexe x edat'), [acL('Edad', 'Edat'), acL('Mujeres', 'Dones'), acL('Hombres', 'Homes'), acL('Otro / no consta', 'Altre / no consta'), 'Total'], T.cruce);
  fichaHoja(libro, acL('Servicios', 'Serveis'), [acL('Servicio / trámite', 'Servei / tràmit'), acL('Veces', 'Vegades')], d.servicios);
  if(d.conocio.length) fichaHoja(libro, acL('Cómo nos conocen', 'Com ens coneixen'), [acL('Vía', 'Via'), acL('Atenciones', 'Atencions')], d.conocio);
  if(d.tray) fichaHoja(libro, acL('Trayectoria', 'Trajectòria'), [acL('Año', 'Any'), acL('Personas atendidas', 'Persones ateses'), acL('Histórico', 'Històric'), acL('Con cuenta', 'Amb compte'), acL('Sin ficha', 'Sense fitxa')], d.tray.anios.map(a => [a, d.tray.por[a].cuenta + d.tray.por[a].papel + d.tray.por[a].sinficha + (d.tray.por[a].joven || 0), d.tray.por[a].papel, d.tray.por[a].cuenta, d.tray.por[a].sinficha]).concat([[acL('Personas distintas (total)', 'Persones diferents (total)'), d.tray.total, d.tray.porOrigen.papel, d.tray.porOrigen.cuenta, d.tray.porOrigen.sinficha]]));
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Memoria-impacto-anexo-' + d.desde + '_' + d.hasta + '.xlsx');
}

// Filas del histórico para el Excel/PDF de «Personas usuarias» (mismas columnas que las personas con cuenta)
async function histExportFilas(perfiles, q){
  if(!HISTORICAS_OK) return [];
  if(!window.__personasHistUnif) window.__personasHistUnif = histUnificar(perfiles, await histCargarParaLista());
  const ca = LANG_I === 'ca';
  const iC = CAMPOS_PERSONA.findIndex(c => c[0] === 'consentimiento_firmado');
  return window.__personasHistUnif.filter(h => !q || normTxt(h.nombre_completo).includes(q)).map(h => {
    const p = { nombre_completo: h.nombre_completo, dni_nie: h.dni_nie, fecha_nacimiento: h.fecha_nacimiento, sexo: histSexo(h.sexo), nacionalidad: h.nacionalidad,
      telefono: h.telefono, email: h.email, codigo_postal: h.codigo_postal, municipio: h.municipio, fecha_alta: h.fecha_alta,
      consentimiento_firmado: h.consentimiento_papel, consentimiento_fecha: h.consentimiento_fecha };
    const fila = CAMPOS_PERSONA.map(c => c[3](p));
    if(iC >= 0 && h.consentimiento_papel) fila[iC] = ca ? 'Signat en paper' : 'Firmado en papel';
    return fila.concat([h.anio_alta || '', h.fecha_alta ? String(h.fecha_alta).slice(0, 7) : '', '', '', h.servicio || '', h.proyecto || '', '', ca ? 'Històric (paper)' : 'Histórico (papel)']);
  });
}
