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

window.__histCacheLista = null;   // { t, filas, cons }: el histórico casi no cambia; se guarda 5 minutos
async function histCargarParaLista(){
  if(!HISTORICAS_OK) return [];
  const c = window.__histCacheLista;
  if(c && Date.now() - c.t < 5 * 60000){ HIST_CONS = c.cons; return c.filas; }
  const filas = await histCargarParaListaServidor();
  window.__histCacheLista = { t: Date.now(), filas, cons: HIST_CONS };
  return filas;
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

// Abre la ficha del histórico desde una cita (aunque no esté en la lista cargada)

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


// Tras crear la cuenta: une la ficha del histórico con el perfil nuevo y le pasa los datos que faltan
// v253: ¿esta persona ya tiene una ficha SIN CUENTA (consentimiento en papel o histórico)? Mismo DNI/NIE, o mismo teléfono y mismo nombre de pila

// v299 · Todos los datos del histórico (columnas y «otros datos del archivo») traducidos a los campos de la ficha
const HIST_A_FICHA_TXT = { telefono: ['Teléfono', 'Telèfon'], email: ['Correo', 'Correu'], calle: ['Dirección', 'Adreça'], codigo_postal: ['Código postal', 'Codi postal'], municipio: ['Municipio', 'Municipi'], provincia: ['Provincia', 'Província'],
  sexo: ['Sexo', 'Sexe'], fecha_nacimiento: ['Fecha de nacimiento', 'Data de naixement'], nacionalidad: ['Nacionalidad', 'Nacionalitat'], situacion_regularizacion: ['Situación de regularización', 'Situació de regularització'],
  personas_hogar: ['Personas en el hogar', 'Persones a la llar'], numero_hijos: ['Número de hijos', 'Nombre de fills'], situacion_laboral: ['Situación laboral', 'Situació laboral'], nivel_estudios: ['Nivel de estudios', 'Nivell d\'estudis'],
  discapacidad_reconocida: ['Discapacidad reconocida', 'Discapacitat reconeguda'], porcentaje_discapacidad: ['% de discapacidad', '% de discapacitat'], ethos: ['ETHOS', 'ETHOS'], fecha_alta: ['Fecha de alta', 'Data d\'alta'] };
// Lo que conviene tener en toda ficha (para decir qué falta completar)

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
    nacionalidad: estNacionalidad(p.nacionalidad), nacTxt: p.nacionalidad || '', municipio: estMunicipio(p.municipio), anio: alta ? Number(String(alta).slice(0, 4)) : null, alta: alta ? String(alta).slice(0, 10) : null,
    telefono: p.telefono || '', email: p.email || '', dni: p.dni_nie || '', p };
}
function estPersonaDeHist(h){
  return { origen: 'papel', id: h.id, histIds: h.histIds || [h.id], nombre: h.nombre_completo || '', edadHoy: estEdadNum(h.fecha_nacimiento, null, h.edad, h.anio_alta || (h.fecha_alta ? String(h.fecha_alta).slice(0, 4) : null)), regs: h.regs || [], sexo: histSexo(h.sexo) || '', tramo: estEdad(h.fecha_nacimiento, h.fecha_alta || (h.anio_alta ? h.anio_alta + '-07-01' : null), h.edad_alta),
    nacionalidad: estNacionalidad(h.nacionalidad), nacTxt: h.nacionalidad || '', municipio: estMunicipio(h.municipio), anio: h.anio_alta || null, alta: h.fecha_alta ? String(h.fecha_alta).slice(0, 10) : null,
    telefono: h.telefono || '', email: h.email || '', dni: h.dni_nie || h.dni || '', p: h };
}
// TODAS las personas atendidas hasta la fecha: con cuenta + histórico (papel) + atendidas sin ficha (solo nombre en la atención).
// Cada persona cuenta una vez; además se apunta en qué años se la atendió (para «personas atendidas cada año»).
const estClaveNombre = n => normTxt(n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
async function estCargarPersonas(){
  if(window.__estCache && Date.now() - window.__estCache.t < 120000) return window.__estCache.d;
  const cols = 'id, nombre_completo, sexo, nacionalidad, fecha_nacimiento, municipio, creado_en' + (FECHA_ALTA_OK ? ', fecha_alta' : '') + ', dni_nie';
  const [pr, at, ac] = await Promise.all([
    (() => {   // v348 · también los datos de la ficha completa (para los listados); si falta alguna columna, como antes
      const extra = (typeof CAMPOS_PERSONA !== 'undefined' ? CAMPOS_PERSONA.map(c => c[0]).filter(k => !['edad', 'nombre_completo', 'sexo', 'nacionalidad', 'fecha_nacimiento', 'municipio', 'fecha_alta', 'dni_nie'].includes(k)) : ['telefono', 'email']).join(', ');
      const q = c => traerTodoPaginado((a, b) => sb.from('perfiles').select(c).not('nombre_completo', 'is', null).range(a, b));
      return q(cols + ', ' + extra).then(r => r.error ? q(cols + ', telefono, email') : r).then(r => r.error ? q(cols) : r);
    })(),
    traerTodoPaginado((a, b) => sb.from('atenciones').select('usuario_id, nombre_referencia, creado_en, creado_por_email, prestaciones, tramites_bretxa, emprendeduria, talleres, derivacion_programas').order('creado_en', { ascending: true }).range(a, b))
      .then(r => r.error ? traerTodoPaginado((a, b) => sb.from('atenciones').select('usuario_id, nombre_referencia, creado_en, creado_por_email').order('creado_en', { ascending: true }).range(a, b)) : r).catch(() => ({ data: [] })),
    traerTodoPaginado((a, b) => sb.from('actuaciones').select('id, usuario_id, fecha, categoria, proyecto_id, tecnico_email').not('usuario_id', 'is', null).range(a, b))
      .then(r => r.error ? traerTodoPaginado((a, b) => sb.from('actuaciones').select('usuario_id, fecha').not('usuario_id', 'is', null).range(a, b)) : r).catch(() => ({ data: [] }))
  ]);
  const [trA, pyA, apRel] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('tramites').select('usuario_id').not('usuario_id', 'is', null).range(a, b)).catch(() => ({ data: [] })),
    sb.from('proyectos').select('id, nombre').then(r => r, () => ({ data: [] })),
    (typeof apTodas === 'function' ? apTodas() : Promise.resolve([])).catch(() => [])   // v350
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
    { const acUid = {}; (ac.data || []).forEach(a => { if(a.id) acUid[a.id] = a.usuario_id; }); (apRel || []).forEach(x => { const u = acUid[x.actuacion_id]; if(u && nomProy[x.proyecto_id]) pon(u, estAreasDeTexto(nomProy[x.proyecto_id])); }); }   // v350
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

function estBarras(filas, max){
  const m = max || Math.max(1, ...filas.map(f => f[1]));
  return filas.map(f => `<div class="est-row"><span class="est-l">${escAttr(String(f[0]))}</span><span class="est-track"><span class="est-fill" style="width:${Math.max(f[1] ? 2 : 0, f[1] / m * 100)}%"></span></span><span class="est-v">${f[1].toLocaleString()} <small>${f[2] || ''}</small></span></div>`).join('');
}

// v278 · Las estadísticas se piden por categoría: al abrir solo sale el resumen y los botones


// v270 · Completar el sexo que falta (personas con ficha). Lo marca una persona del equipo; nunca se deduce del nombre.



// ---------- v276 · LISTADOS de personas: por sexo, por rango de edad, por técnico/a (desplegables) y su Excel ----------

window.__lis = window.__lis || { sexo: '', edad: '', tec: '', nac: '', anio: '', origen: '', ver: 100 };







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




// Excel profesional: hoja «Datos» (una fila por persona, sin nombres) y todas las tablas calculadas con FÓRMULAS
// (CONTAR.SI.CONJUNTO / SUMA) sobre esa hoja: todo suma y se puede comprobar, filtrar o ampliar en Excel.



// ---------- 3) MEMORIA DE IMPACTO PARA ORGANISMOS ----------




window.__mem = window.__mem || { anio: String(new Date().getFullYear()), desde: '', hasta: '', programa: '' };










// Filas del histórico para el Excel/PDF de «Personas usuarias» (mismas columnas que las personas con cuenta)

