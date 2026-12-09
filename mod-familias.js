// Módulo «familias» de Logos Intranet v328 · se carga solo cuando hace falta (fase 2)
// ← 01-intranet.js
const JM_MARCADORES = ['familia', 'menor', 'actividad', 'cuando', 'donde', 'dias', 'llevar_frase', 'falta', 'plazo_frase'];

// ← 01-intranet.js
function jmPlantilla(tipo){
  const ca = LANG_I === 'ca';
  const P = {
    recordatorio: ca
      ? { asunto: 'Recordatori: {actividad}', texto: 'Hola {familia}, us recordem que {menor} participa a «{actividad}» {cuando} {donde} ({dias}). {llevar_frase} Us hi esperem!' }
      : { asunto: 'Recordatorio: {actividad}', texto: 'Hola {familia}, os recordamos que {menor} participa en «{actividad}» {cuando} {donde} ({dias}). {llevar_frase} ¡Os esperamos!' },
    falta: ca
      ? { asunto: 'Falta l\'autorització de {menor}', texto: 'Hola {familia}, perquè {menor} pugui participar a «{actividad}» {cuando} encara falta signar l\'autorització{plazo_frase}. Podeu fer-ho des de Logos Acompanya, a l\'apartat Famílies. Si teniu qualsevol dubte, escriviu-nos.' }
      : { asunto: 'Falta la autorización de {menor}', texto: 'Hola {familia}, para que {menor} pueda participar en «{actividad}» {cuando} todavía falta firmar la autorización{plazo_frase}. Podéis hacerlo desde Logos Acompanya, en el apartado Familias. Si tenéis cualquier duda, escribidnos.' },
    requisitos: ca
      ? { asunto: 'Què cal saber de {actividad}', texto: 'Hola {familia}, això és el que cal saber sobre «{actividad}» ({menor}): {cuando} {donde}. {llevar_frase} Pendent: {falta}.' }
      : { asunto: 'Qué hay que saber de {actividad}', texto: 'Hola {familia}, esto es lo que hay que saber sobre «{actividad}» ({menor}): {cuando} {donde}. {llevar_frase} Pendiente: {falta}.' },
    cambio: ca
      ? { asunto: 'Canvi a {actividad}', texto: 'Hola {familia}, us informem d\'un canvi a «{actividad}»: ' }
      : { asunto: 'Cambio en {actividad}', texto: 'Hola {familia}, os informamos de un cambio en «{actividad}»: ' },
    libre: ca ? { asunto: '', texto: 'Hola {familia}, ' } : { asunto: '', texto: 'Hola {familia}, ' }
  };
  return P[tipo] || P.libre;
}

// ← 01-intranet.js
const jmNombreTipo = t => ({ recordatorio: jmL('Recordatorio de la actividad', 'Recordatori de l\'activitat'), falta: jmL('Falta la autorización', 'Falta l\'autorització'), requisitos: jmL('Qué hay que saber y llevar', 'Què cal saber i portar'), cambio: jmL('Cambio de información', 'Canvi d\'informació'), libre: jmL('Mensaje libre', 'Missatge lliure') }[t]);

// ← 01-intranet.js
function jmFechaTxt(iso, ca){
  if(!iso) return '';
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00'), op = { weekday: 'long', day: 'numeric', month: 'long' };
  if(d.getFullYear() !== new Date().getFullYear()) op.year = 'numeric';
  return d.toLocaleDateString(ca ? 'ca-ES' : 'es-ES', op).replace(/^([^\s,]+),\s*/, '$1 ');
}

// ← 01-intranet.js
function jmDias(a){
  if(!a || !a.fecha_salida) return null;
  return Math.round((new Date(a.fecha_salida + 'T00:00:00') - new Date(isoLocal() + 'T00:00:00')) / 86400000);
}

// ← 01-intranet.js
function jmValores(a, fam){
  const ca = LANG_I === 'ca', y = ca ? ' i ' : ' y ';
  const lista = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + y + arr[arr.length - 1];
  const d = jmDias(a), hora = (a && a.hora_salida) || '', donde = (a && (a.punto_salida || a.lugar)) || '';
  const sal = a && a.fecha_salida ? jmFechaTxt(a.fecha_salida, ca) : '', reg = a && a.fecha_regreso && a.fecha_regreso !== a.fecha_salida ? jmFechaTxt(a.fecha_regreso, ca) : '';
  const fecha = sal && reg ? (ca ? `del ${sal} al ${reg}` : `del ${sal} al ${reg}`) : sal;
  return {
    familia: String(fam.nombre || '').split(' ')[0] || (ca ? 'família' : 'familia'),
    menor: lista(fam.menoresSel || []),
    actividad: (a && a.titulo) || '',
    fecha, hora, lugar: (a && a.lugar) || '', punto: (a && a.punto_salida) || '',
    cuando: sal ? (reg ? fecha : 'el ' + fecha) + (hora ? (ca ? ' a les ' : ' a las ') + hora : '') : '',
    donde: donde ? (ca ? 'a ' : 'en ') + donde : '',
    dias: d == null || d < 0 ? '' : d === 0 ? (ca ? 'avui' : 'hoy') : d === 1 ? (ca ? 'demà' : 'mañana') : (ca ? `d'aquí a ${d} dies` : `en ${d} días`),
    llevar_frase: a && a.que_llevar ? (ca ? 'Recordeu portar: ' : 'Recordad llevar: ') + a.que_llevar + '.' : '',
    que_llevar: (a && a.que_llevar) || '',
    plazo_frase: a && a.plazo_autorizacion ? (ca ? ' abans del ' : ' antes del ') + jmFechaTxt(a.plazo_autorizacion, ca) : '',
    falta: (fam.faltan || []).length ? fam.faltan.map(m => (ca ? 'signar l\'autorització de ' : 'firmar la autorización de ') + m).join('; ') : (ca ? 'res, tot a punt!' : 'nada, ¡todo listo!')
  };
}

// ← 01-intranet.js
function jmAplicar(texto, vals){
  return String(texto || '').replace(/\{(\w+)\}/g, (m, k) => (k in vals ? vals[k] : m))
    .replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').replace(/\(\s*\)/g, '').replace(/ +\n/g, '\n').replace(/\s+$/g, '').replace(/^\s+/g, '');
}

// ← 01-intranet.js
function jmFamilias(ctx, audiencia, familiaId){
  const por = {};
  ctx.menores.forEach(m => { (por[m.familiar_usuario_id] = por[m.familiar_usuario_id] || []).push(m); });
  const out = [];
  Object.entries(por).forEach(([fid, ms]) => {
    const aut = ms.filter(m => ctx.autorizados.has(m.id)), pend = ms.filter(m => !ctx.autorizados.has(m.id));
    const p = ctx.perfiles[fid] || {};
    const sel = audiencia === 'participan' ? aut : audiencia === 'pendientes' ? pend : audiencia === 'una' ? (fid === familiaId ? ms : []) : ms;
    if(!sel.length) return;
    out.push({ id: fid, nombre: p.nombre_completo || '', telefono: p.telefono || '', menoresSel: sel.map(m => m.nombre_completo), faltan: pend.map(m => m.nombre_completo) });
  });
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// ← 01-intranet.js
async function jmCargarCtx(actId){
  const [men, aut] = await Promise.all([
    sb.from('menores_familia').select('id, nombre_completo, familiar_usuario_id'),
    actId ? sb.from('autorizaciones_familiares').select('menor_id, estado').eq('actividad_id', actId) : Promise.resolve({ data: [] })
  ]);
  if(men.error || aut.error) return { error: men.error || aut.error };
  const ids = [...new Set((men.data || []).map(m => m.familiar_usuario_id))];
  const perfiles = {};
  if(ids.length){ const { data } = await sb.from('perfiles').select('id, nombre_completo, telefono').in('id', ids); (data || []).forEach(p => { perfiles[p.id] = p; }); }
  return { menores: men.data || [], perfiles, autorizados: new Set((aut.data || []).filter(x => x.estado === 'autorizada').map(x => x.menor_id)) };
}

// ← 01-intranet.js
function jmModal(html){
  jmCerrar();
  const ov = document.createElement('div');
  ov.id = 'jm-overlay';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,15,20,.55);z-index:400;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow-y:auto;';
  ov.innerHTML = `<div class="panel-card" style="background:var(--paper);width:100%;max-width:560px;margin:auto;opacity:1;transform:none;animation:none;">${html}</div>`;
  document.body.appendChild(ov);
}

// ← 01-intranet.js
function jmCerrar(){ const o = document.getElementById('jm-overlay'); if(o) o.remove(); }

// ← 01-intranet.js
const jmV = id => (document.getElementById(id) || {}).value || '';

// ← 01-intranet.js
function jmError(txt){ const e = document.getElementById('jm-error'); if(e){ e.textContent = txt || ''; e.style.display = txt ? '' : 'none'; } else if(txt) alert(txt); }

// ← 01-intranet.js
async function jmAbrir(opts){
  opts = opts || {};
  jmModal(`<div class="placeholder">${TI[LANG_I].cargando}</div>`);
  const { data: acts, error } = await sb.from('actividades_jovenes').select('*').order('fecha_salida', { ascending: false });
  if(error){ jmModal(`<div class="auth-error">${escAttr(error.message)}</div><button class="link-btn" onclick="jmCerrar()">${jmL('Cerrar', 'Tancar')}</button>`); return; }
  const actId = opts.actId || '';
  const ctx = await jmCargarCtx(actId);
  if(ctx.error){ jmModal(`<div class="auth-error">${escAttr(ctx.error.message)}</div><button class="link-btn" onclick="jmCerrar()">${jmL('Cerrar', 'Tancar')}</button>`); return; }
  window.__jm = { acts: acts || [], actId, ctx, audiencia: opts.audiencia || (opts.familiaId ? 'una' : (actId ? 'participan' : 'todas')), familiaId: opts.familiaId || '', desmarcadas: new Set(), enviado: null };
  const tipo = opts.plantilla || (opts.familiaId || !actId ? 'libre' : 'recordatorio');
  const ca = LANG_I === 'ca';
  const aud = (v, txt) => `<label style="display:flex;gap:6px;align-items:center;margin:3px 0;font-size:13.5px;"><input type="radio" name="jm-aud" value="${v}"${window.__jm.audiencia === v ? ' checked' : ''} onchange="jmCambioAudiencia(this.value)"> ${txt} <span class="subtle" id="jm-n-${v}" style="margin:0;font-size:12px;"></span></label>`;
  jmModal(`
    <h3 style="margin-top:0;">💬 ${jmL('Escribir a las familias', 'Escriure a les famílies')}</h3>
    <div class="field"><label>${jmL('Actividad', 'Activitat')}</label>
      <select id="jm-act" onchange="jmCambioActividad(this.value)"><option value="">${jmL('— Sin actividad —', '— Sense activitat —')}</option>${(acts || []).map(a => `<option value="${a.id}"${a.id === actId ? ' selected' : ''}>${escAttr(a.titulo)}</option>`).join('')}</select></div>
    <div class="field"><label>${jmL('¿A quién?', 'A qui?')}</label>
      ${aud('participan', jmL('Familias de quienes participan (ya autorizado)', 'Famílies de qui participa (ja autoritzat)'))}
      ${aud('pendientes', jmL('Familias que aún no han autorizado', 'Famílies que encara no han autoritzat'))}
      ${aud('todas', jmL('Todas las familias con menores registrados', 'Totes les famílies amb menors registrats'))}
      ${aud('una', jmL('Una familia concreta', 'Una família concreta'))}
      <select id="jm-familia" style="display:${window.__jm.audiencia === 'una' ? '' : 'none'};margin-top:4px;" onchange="window.__jm.familiaId=this.value;jmRefrescar()"></select></div>
    <div class="field"><label>${jmL('Tipo de mensaje', 'Tipus de missatge')}</label>
      <select id="jm-plantilla" onchange="jmAplicarPlantilla(this.value)">${['recordatorio', 'falta', 'requisitos', 'cambio', 'libre'].map(t => `<option value="${t}"${t === tipo ? ' selected' : ''}>${jmNombreTipo(t)}</option>`).join('')}</select></div>
    <div class="field"><label>${jmL('Asunto', 'Assumpte')}</label><input type="text" id="jm-asunto" oninput="jmRefrescar()"></div>
    <div class="field"><label>${jmL('Mensaje', 'Missatge')} *</label><textarea id="jm-texto" rows="6" oninput="jmRefrescar()"></textarea>
      <div style="margin-top:4px;font-size:11.5px;" class="subtle">${jmL('Pulsa para insertar (se rellena con los datos de cada familia):', 'Prem per inserir (s\'omple amb les dades de cada família):')}<br>
        ${JM_MARCADORES.map(m => `<button type="button" class="link-btn" style="font-size:11px;border:1px solid var(--line);border-radius:999px;padding:1px 8px;margin:2px 2px 0 0;" onclick="jmInsertar('{${m}}')">{${m}}</button>`).join('')}</div></div>
    <label class="checkbox-row" style="margin:6px 0;"><input type="checkbox" id="jm-enapp" checked onchange="document.getElementById('jm-visible-wrap').style.display=this.checked?'':'none'"> ${jmL('Mostrar en la app de las familias (Logos Acompanya)', 'Mostrar a l\'app de les famílies (Logos Acompanya)')}</label>
    <div class="field" id="jm-visible-wrap"><label>${jmL('Visible desde (opcional, para programarlo)', 'Visible des de (opcional, per programar-ho)')}</label><input type="datetime-local" id="jm-visible"></div>
    <div id="jm-dest"></div>
    <div id="jm-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" id="jm-btn" onclick="jmEnviar()">${jmL('Enviar', 'Enviar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="jmCerrar()">${jmL('Cancelar', 'Cancel·lar')}</button>`);
  jmAplicarPlantilla(tipo);
}

// ← 01-intranet.js
function jmAplicarPlantilla(tipo){
  const p = jmPlantilla(tipo);
  document.getElementById('jm-asunto').value = p.asunto; document.getElementById('jm-texto').value = p.texto;
  jmRefrescar();
}

// ← 01-intranet.js
function jmInsertar(marca){
  const t = document.getElementById('jm-texto'), i = t.selectionStart == null ? t.value.length : t.selectionStart;
  t.value = t.value.slice(0, i) + marca + t.value.slice(t.selectionEnd == null ? i : t.selectionEnd);
  t.focus(); t.selectionStart = t.selectionEnd = i + marca.length; jmRefrescar();
}

// ← 01-intranet.js
async function jmCambioActividad(id){
  const J = window.__jm; jmError('');
  const ctx = await jmCargarCtx(id);
  if(ctx.error){ jmError(ctx.error.message); return; }
  J.actId = id; J.ctx = ctx; J.desmarcadas = new Set();
  if(!id && (J.audiencia === 'participan')) { J.audiencia = 'todas'; const r = document.querySelector('input[name="jm-aud"][value="todas"]'); if(r) r.checked = true; }
  jmRefrescar();
}

// ← 01-intranet.js
function jmCambioAudiencia(v){
  const J = window.__jm; J.audiencia = v; J.desmarcadas = new Set();
  document.getElementById('jm-familia').style.display = v === 'una' ? '' : 'none';
  jmRefrescar();
}

// ← 01-intranet.js
function jmRefrescar(){
  const J = window.__jm; if(!J) return;
  const ca = LANG_I === 'ca', a = J.acts.find(x => x.id === J.actId) || {};
  ['participan', 'pendientes', 'todas'].forEach(v => { const n = jmFamilias(J.ctx, v, '').length, el = document.getElementById('jm-n-' + v); if(el) el.textContent = `(${n})`; });
  const sel = document.getElementById('jm-familia');
  if(sel && !sel.dataset.listo){
    const todas = jmFamilias(J.ctx, 'todas', '');
    sel.innerHTML = todas.map(f => `<option value="${f.id}">${escAttr(f.nombre || '—')} · ${escAttr(f.menoresSel.join(', '))}</option>`).join('');
    sel.dataset.listo = '1';
    if(!J.familiaId && todas[0]) J.familiaId = todas[0].id;
    if(J.familiaId) sel.value = J.familiaId;
  }
  const fams = jmFamilias(J.ctx, J.audiencia, J.familiaId);
  const marcadas = fams.filter(f => !J.desmarcadas.has(f.id));
  const texto = jmV('jm-texto'), asunto = jmV('jm-asunto');
  const prim = marcadas[0];
  const previa = prim ? jmAplicar(texto, jmValores(a, prim)) : '';
  const previaAsunto = prim ? jmAplicar(asunto, jmValores(a, prim)) : '';
  document.getElementById('jm-dest').innerHTML = `
    <div class="subtle" style="font-weight:700;margin:8px 0 4px;">${jmL('Familias', 'Famílies')} (${marcadas.length}/${fams.length})</div>
    ${fams.length ? `<div style="max-height:150px;overflow-y:auto;border:1px solid var(--line);border-radius:10px;padding:4px 10px;margin-bottom:8px;">${fams.map(f => `<label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:3px 0;"><input type="checkbox"${J.desmarcadas.has(f.id) ? '' : ' checked'} onchange="jmMarcar('${f.id}', this.checked)"><span><strong>${escAttr(f.nombre || '—')}</strong> · ${escAttr(f.menoresSel.join(', '))}${f.telefono ? '' : ` <span class="subtle" style="margin:0;font-size:11px;">(${jmL('sin teléfono', 'sense telèfon')})</span>`}</span></label>`).join('')}</div>`
      : `<div class="empty-note">${jmL('No hay ninguna familia en ese grupo.', 'No hi ha cap família en aquest grup.')}</div>`}
    ${prim ? `<div class="subtle" style="font-weight:700;margin:6px 0 4px;">${jmL('Así lo recibirá', 'Així ho rebrà')} ${escAttr(prim.nombre.split(' ')[0] || '')}:</div>
      <div style="background:var(--bg);border-radius:10px;padding:10px 12px;font-size:13.5px;white-space:pre-line;line-height:1.5;">${previaAsunto ? `<strong>${escAttr(previaAsunto)}</strong><br>` : ''}${escAttr(previa) || `<span class="subtle">${jmL('(escribe el mensaje)', '(escriu el missatge)')}</span>`}</div>` : ''}`;
  const b = document.getElementById('jm-btn'); if(b){ b.textContent = `${jmL('Enviar a', 'Enviar a')} ${marcadas.length} ${marcadas.length === 1 ? jmL('familia', 'família') : jmL('familias', 'famílies')}`; b.disabled = !marcadas.length; }
}

// ← 01-intranet.js
function jmMarcar(id, on){ const J = window.__jm; if(on) J.desmarcadas.delete(id); else J.desmarcadas.add(id); jmRefrescar(); }

// ← 01-intranet.js
async function jmEnviar(){
  const J = window.__jm, a = J.acts.find(x => x.id === J.actId) || {};
  const texto = jmV('jm-texto').trim(), asunto = jmV('jm-asunto').trim(), tipo = jmV('jm-plantilla') || 'libre';
  const fams = jmFamilias(J.ctx, J.audiencia, J.familiaId).filter(f => !J.desmarcadas.has(f.id));
  if(!texto || texto.replace(/\{\w+\}|,|\s|hola/gi, '').length < 3) return jmError(jmL('Escribe el mensaje.', 'Escriu el missatge.'));
  if(!fams.length) return jmError(jmL('No hay ninguna familia seleccionada.', 'No hi ha cap família seleccionada.'));
  const enApp = document.getElementById('jm-enapp').checked, vis = jmV('jm-visible');
  const visible = enApp && vis ? new Date(vis).toISOString() : new Date().toISOString();
  const lote = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now());
  const filas = fams.map(f => { const v = jmValores(a, f); return { lote_id: lote, actividad_id: J.actId || null, familiar_usuario_id: f.id, tipo, asunto: jmAplicar(asunto, v) || jmL('Mensaje de Jóvenes en acción', 'Missatge de Joves en acció'), mensaje: jmAplicar(texto, v), en_app: enApp, visible_desde: visible, creado_por_email: CURRENT_USER.email }; });
  const b = document.getElementById('jm-btn'); if(b) b.disabled = true;
  const r = await sb.from('jovenes_mensajes').insert(filas).select('id, familiar_usuario_id');
  if(r.error){ if(b) b.disabled = false; return jmError(jmL('No se pudo enviar: ', 'No s\'ha pogut enviar: ') + r.error.message + (/relation|does not exist|column/i.test(r.error.message) ? jmL(' (falta ejecutar el SQL de comunicación con familias)', ' (falta executar l\'SQL de comunicació amb famílies)') : '')); }
  const idDe = {}; (r.data || []).forEach(x => { idDe[x.familiar_usuario_id] = x.id; });
  J.enviado = { lote, fams, filas, idDe };
  jmPanelEnviado();
  if(J.actId) jmPintarZonaRecarga();
}

// ← 01-intranet.js
function jmPanelEnviado(){
  const J = window.__jm, E = J.enviado, ca = LANG_I === 'ca', prog = E.filas[0] && new Date(E.filas[0].visible_desde) > new Date(Date.now() + 60000);
  jmModal(`
    <h3 style="margin-top:0;">✓ ${jmL('Enviado a', 'Enviat a')} ${E.fams.length} ${E.fams.length === 1 ? jmL('familia', 'família') : jmL('familias', 'famílies')}</h3>
    <p class="subtle" style="margin:0 0 8px;">${E.filas[0].en_app ? (prog ? jmL('Lo verán en la app a partir del ', 'Ho veuran a l\'app a partir del ') + new Date(E.filas[0].visible_desde).toLocaleString(ca ? 'ca-ES' : 'es-ES') + '.' : jmL('Ya lo tienen en la app (Logos Acompanya → Familias).', 'Ja ho tenen a l\'app (Logos Acompanya → Famílies).')) : jmL('No se muestra en la app (solo queda registrado).', 'No es mostra a l\'app (només queda registrat).')}</p>
    <div class="subtle" style="font-weight:700;margin:8px 0 4px;">${jmL('Si además quieres enviarlo por WhatsApp, pulsa en cada familia:', 'Si a més vols enviar-ho per WhatsApp, prem a cada família:')}</div>
    ${E.fams.map((f, i) => { const fila = E.filas[i], id = E.idDe[f.id] || ''; const txt = (fila.asunto ? `*${fila.asunto}*\n` : '') + fila.mensaje;
      return `<div class="panel-stat-row" style="align-items:center;"><span><strong>${escAttr(f.nombre || '—')}</strong><br><span class="subtle" style="font-size:11.5px;margin:0;">${escAttr(f.menoresSel.join(', '))}</span></span>${f.telefono ? `<a class="link-btn" style="font-size:12.5px;color:#1E9E52;" target="_blank" rel="noopener" href="${escAttr(enlaceWhatsAppTexto(f.telefono, txt))}" onclick="jmMarcarWhatsApp('${id}')">💬 WhatsApp</a>` : `<span class="subtle" style="font-size:11.5px;margin:0;">${jmL('sin teléfono', 'sense telèfon')}</span>`}</div>`; }).join('')}
    <button class="primary-btn" style="margin-top:12px;" onclick="jmCerrar()">${jmL('Cerrar', 'Tancar')}</button>`);
}

// ← 01-intranet.js
async function jmMarcarWhatsApp(id){ if(id) await sb.from('jovenes_mensajes').update({ whatsapp_en: new Date().toISOString() }).eq('id', id); }

// ← 01-intranet.js
let __jmZona = null;

// ← 01-intranet.js
function jmPintarZonaRecarga(){ if(__jmZona) jmPintarZona(__jmZona.actId, __jmZona.nPart, __jmZona.nPend); }

// ← 01-intranet.js
async function jmPintarZona(actId, nPart, nPend){
  const zona = document.getElementById('jm-zona'); if(!zona) return;
  __jmZona = { actId, nPart, nPend };
  const a = (typeof __jaiActividades !== 'undefined' ? __jaiActividades : []).find(x => x.id === actId) || {};
  const ca = LANG_I === 'ca', d = jmDias(a), hoy = isoLocal();
  const vencido = !!(a.plazo_autorizacion && a.plazo_autorizacion < hoy);
  const avisos = [];
  if(a.estado !== 'cerrada' && d != null && d >= 0 && d <= 7 && nPart > 0)
    avisos.push({ txt: `📅 ${jmL('La actividad es', 'L\'activitat és')} ${d === 0 ? jmL('hoy', 'avui') : d === 1 ? jmL('mañana', 'demà') : jmL(`en ${d} días`, `d'aquí a ${d} dies`)}`, btn: jmL('Recordar a quienes participan', 'Recordar a qui participa'), op: `{actId:'${actId}',audiencia:'participan',plantilla:'recordatorio'}` });
  if(nPend > 0)
    avisos.push({ txt: `⏳ ${nPend} ${nPend === 1 ? jmL('menor sin autorización', 'menor sense autorització') : jmL('menores sin autorización', 'menors sense autorització')}${vencido ? ' · ' + jmL('plazo vencido', 'termini vençut') : ''}`, btn: jmL('Recordar a esas familias', 'Recordar a aquestes famílies'), op: `{actId:'${actId}',audiencia:'pendientes',plantilla:'falta'}` });
  zona.innerHTML = `
    <div class="panel-card" style="margin:14px 0 4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:${avisos.length ? 8 : 0}px;">
        <strong>💬 ${jmL('Comunicación con las familias', 'Comunicació amb les famílies')}</strong>
        <button class="primary-btn" style="width:auto;margin:0;padding:7px 14px;font-size:13px;" onclick="jmAbrir({actId:'${actId}'})">✉️ ${jmL('Escribir a las familias', 'Escriure a les famílies')}</button>
      </div>
      ${avisos.map(x => `<div class="panel-stat-row" style="align-items:center;gap:8px;"><span>${x.txt}</span><button class="link-btn" style="font-size:12.5px;" onclick="jmAbrir(${x.op})">${x.btn} →</button></div>`).join('')}
      <div id="jm-historial"></div>
    </div>`;
  const r = await sb.from('jovenes_mensajes').select('*').eq('actividad_id', actId).order('creado_en', { ascending: false }).limit(400);
  const h = document.getElementById('jm-historial'); if(!h) return;
  if(r.error){ h.innerHTML = /relation|does not exist|column/i.test(r.error.message) ? `<p class="subtle" style="font-size:12px;margin:6px 0 0;">⚠️ ${jmL('Para enviar mensajes a las familias hay que ejecutar el SQL de comunicación con familias en Supabase.', 'Per enviar missatges a les famílies cal executar l\'SQL de comunicació amb famílies a Supabase.')}</p>` : ''; return; }
  const lotes = {};
  (r.data || []).forEach(m => { const l = lotes[m.lote_id] || (lotes[m.lote_id] = { lote: m.lote_id, asunto: m.asunto, creado_en: m.creado_en, filas: [] }); l.filas.push(m); });
  const lista = Object.values(lotes).sort((x, y) => String(y.creado_en).localeCompare(String(x.creado_en)));
  window.__jmLotes = lotes;
  if(!lista.length) return;
  h.innerHTML = `<div class="carpetas-lista" style="margin-top:8px;">${carpetaDesplegable({ clave: 'jm:hist:' + actId, icono: '📨', titulo: jmL('Mensajes enviados', 'Missatges enviats'), cuenta: lista.length, cuerpo: lista.map(l => {
      const leidos = l.filas.filter(m => m.leido_en).length, prog = l.filas.some(m => new Date(m.visible_desde) > new Date());
      return `<div class="panel-stat-row" style="align-items:center;gap:8px;"><span><strong>${escAttr(l.asunto || '—')}</strong><br><span class="subtle" style="font-size:11.5px;margin:0;">${new Date(l.creado_en).toLocaleDateString(ca ? 'ca-ES' : 'es-ES')} · ${l.filas.length} ${jmL('familias', 'famílies')} · ${l.filas[0].en_app ? `${leidos} ${leidos === 1 ? jmL('ha leído', 'ha llegit') : jmL('han leído', 'han llegit')}${prog ? ' · ' + jmL('programado', 'programat') : ''}` : jmL('solo WhatsApp', 'només WhatsApp')}</span></span><button class="link-btn" style="font-size:12px;" onclick="jmVerLote('${l.lote}')">${jmL('Ver', 'Veure')}</button></div>`; }).join('') })}</div>`;
}

// ← 01-intranet.js
async function jmVerLote(lote){
  const l = (window.__jmLotes || {})[lote]; if(!l) return;
  const ids = [...new Set(l.filas.map(m => m.familiar_usuario_id))], per = {};
  if(ids.length){ const { data } = await sb.from('perfiles').select('id, nombre_completo, telefono').in('id', ids); (data || []).forEach(p => { per[p.id] = p; }); }
  const ca = LANG_I === 'ca';
  jmModal(`<h3 style="margin-top:0;">📨 ${escAttr(l.asunto || '—')}</h3>
    <p class="subtle" style="margin:0 0 8px;">${new Date(l.creado_en).toLocaleString(ca ? 'ca-ES' : 'es-ES')}</p>
    ${l.filas.map(m => { const p = per[m.familiar_usuario_id] || {}; const txt = (m.asunto ? `*${m.asunto}*\n` : '') + m.mensaje;
      return `<div class="panel-stat-row" style="align-items:flex-start;gap:8px;"><span><strong>${escAttr(p.nombre_completo || '—')}</strong><br><span class="subtle" style="font-size:11.5px;margin:0;white-space:pre-line;">${escAttr(m.mensaje)}</span><br><span style="font-size:11.5px;color:${m.leido_en ? 'var(--good)' : 'var(--ink-soft)'};">${m.en_app ? (m.leido_en ? '✓ ' + jmL('Leído', 'Llegit') + ' · ' + new Date(m.leido_en).toLocaleString(ca ? 'ca-ES' : 'es-ES') : jmL('Sin leer', 'Sense llegir')) : jmL('Solo WhatsApp', 'Només WhatsApp')}${m.whatsapp_en ? ' · 💬 ' + jmL('WhatsApp enviado', 'WhatsApp enviat') : ''}</span></span>${p.telefono ? `<a class="link-btn" style="font-size:12px;color:#1E9E52;" target="_blank" rel="noopener" href="${escAttr(enlaceWhatsAppTexto(p.telefono, txt))}" onclick="jmMarcarWhatsApp('${m.id}')">💬</a>` : ''}</div>`; }).join('')}
    <button class="link-btn" style="color:var(--alert);display:block;margin:12px auto 0;" onclick="jmBorrarLote('${lote}')">${jmL('Borrar este envío', 'Esborrar aquest enviament')}</button>
    <button class="link-btn" style="display:block;margin:8px auto 0;" onclick="jmCerrar()">${jmL('Cerrar', 'Tancar')}</button>`);
}

// ← 01-intranet.js
async function jmBorrarLote(lote){
  if(!confirm(jmL('¿Borrar este envío? Las familias dejarán de verlo en la app.', 'Esborrar aquest enviament? Les famílies deixaran de veure\'l a l\'app.'))) return;
  const r = await sb.from('jovenes_mensajes').delete().eq('lote_id', lote);
  if(r.error){ alert(r.error.message); return; }
  jmCerrar(); jmPintarZonaRecarga();
}

// ← 08-intranet.js
const RA_TIPOS = [
  ['caracterizacion', '🗂️', 'Ficha de caracterización'], ['diagnostico', '🩺', 'Entrevista diagnóstico'], ['beca', '🎓', 'Beca'],
  ['mediacion', '🤝', 'Mediación familiar'], ['psicologica', '🧠', 'Atención psicológica'], ['ludoteca', '🧸', 'Ludoteca'],
  ['campamento', '⛺', 'Campamento'], ['excursion', '🚌', 'Excursión'], ['grupal', '👥', 'Intervención grupal'], ['otra', '📝', 'Otra actuación']
];

// ← 08-intranet.js
const RA_MOTIVOS = ['Renuncia voluntaria', 'Propuesta del profesional', 'Abandono no comunicado', 'Fin de la intervención'];

// ← 08-intranet.js
const RA_PLAN = ['Situación familiar', 'Formación y empleo', 'Salud y bienestar', 'Participación social y actividades', 'Habilidades y fortalezas', 'Necesidades o dificultades principales', 'Objetivos a alcanzar con el proyecto'];

// ← 08-intranet.js
const RA_DECL = [
  'Cuento con el consentimiento expreso del otro progenitor/ representante legal para otorgar la presente autorización.',
  'Ostento la patria potestad en exclusiva sobre los/las menores indicados en virtud de resolución judicial firme.',
  'Existe resolución judicial que suspende o limita la patria potestad del otro progenitor/ representante legal, permitiéndome adoptar decisiones en materia de participación en proyectos de intervención social.',
  'Actúo al amparo de una autorización judicial expresa que me faculta para decidir unilateralmente sobre la participación de los/as menores en intervenciones sociales.',
  'Actúo al amparo de lo dispuesto en el art. 156 del Código Civil, en relación a situaciones de violencia de género y violencia contra los hijos/as menores de edad y declaro haber comunicado previamente al segundo progenitor la participación de los/as menores en el proyecto.'
];

// ← 08-intranet.js
const RA_BLOQUES = [
  { id: 'ad', t: '1. Bienestar emocional de la persona o personas adultas', quien: 'adultos', ayuda: 'Individual y en privado. «Dígame cuánto describe cómo se siente ahora y cuánto describía cómo se sentía justo antes de comenzar en Raíces.»',
    items: ['Me siento con ánimo para afrontar el día a día.', 'Puedo mantener la calma cuando aparece una dificultad.', 'Tengo energía para realizar mis actividades habituales.', 'Soy capaz de reconocer y expresar lo que siento.', 'Tengo alguna persona con la que puedo hablar cuando lo necesito.', 'Veo posibilidades de que mi situación y la de mi familia mejore.'] },
  { id: 'me', t: '2. Bienestar de la persona menor de edad', quien: 'menores', ayuda: 'Menores de 13 años: responde una persona adulta (marcar «proxy»). De 13 a 17: responde el/la adolescente, en privado.',
    items: ['Se muestra contento/a o de buen humor en distintos momentos del día.', 'Ante una situación difícil fuera de casa consigue recuperar la calma y continuar con sus actividades habituales en un tiempo razonable.', 'Muestra interés y ganas de participar en actividades propias de su edad.', 'Expresa lo que siente o busca ayuda cuando algo le preocupa.', 'Se siente escuchado/a y tomado/a en serio dentro de la familia.', 'Después de una discusión o conflicto en casa consigue recuperar la calma y volver a relacionarse con normalidad con las personas de la familia en un tiempo razonable.', 'Tiene al menos una persona adulta de confianza a la que puede acudir.'] },
  { id: 'inc', t: '3. Inclusión social y capacidad de afrontamiento familiar', quien: 'familia', ayuda: 'Respuesta consensuada de las personas adultas de referencia. «Piense en su familia en conjunto.»',
    items: ['Sabemos a qué servicio o profesional acudir cuando necesitamos ayuda.', 'Podemos realizar trámites de servicios sociales, educación, salud, vivienda o prestaciones.', 'Contamos con alguna persona, entidad o recurso comunitario al que pedir apoyo.', 'Participamos en actividades educativas, sociales, culturales o comunitarias.', 'Nos sentimos capaces de tomar decisiones y defender nuestros derechos ante los servicios.', 'Tenemos un plan para afrontar los principales problemas de la familia.', 'Nuestra familia puede hacer frente a los gastos básicos necesarios, como vivienda, suministros, alimentación, medicación, gastos escolares o transporte.', 'Nuestra familia dispone de una vivienda estable y puede prever que continuará en ella durante los próximos meses.', 'Las personas adultas de la familia que desean trabajar cuentan con un empleo o con oportunidades y apoyos para buscarlo.', 'Las personas de nuestra familia pueden acudir a las citas sanitarias, educativas o sociales que necesitan.', 'Nuestra familia cuenta con alguna persona de confianza fuera del hogar a la que puede pedir ayuda ante un problema importante.'] },
  { id: 'coh', t: '4. Cohesión y funcionamiento familiar', quien: 'familia', ayuda: 'Respuesta consensuada de las personas adultas de referencia.',
    items: ['En nuestra familia podemos hablar de las cosas que nos preocupan.', 'Cuando alguien tiene un problema, encuentra apoyo en las demás personas de la familia.', 'Podemos expresar lo que sentimos sin miedo a empeorar la situación.', 'Los intereses y opiniones de los miembros de la familia son tenidos en cuenta y respetados.', 'Las necesidades de los miembros de la familia son tenidas en cuenta y respetadas en la toma de decisiones.', 'Somos capaces de resolver los desacuerdos sin insultos, amenazas o violencia.', 'Las personas adultas se ponen de acuerdo sobre las normas y responsabilidades principales.', 'Cuando surge un cambio o una dificultad, somos capaces de reorganizarnos.', 'En general, sentimos que formamos un equipo para afrontar las dificultades.'] }
];

// ← 08-intranet.js
const RA_CUALI = ['Además de Raíces, ¿qué otras circunstancias han influido en estos cambios?', '¿Qué apoyo recibido en Raíces le ha resultado más útil?', '¿Cuál es la principal dificultad que continúa sin resolverse?', '¿Qué añadiría al Proyecto Raíces para que resultara más útil para otras familias?'];

// ← 08-intranet.js
const RA_VALOR = ['Sin necesidad de seguimiento adicional al cierre.', 'Requiere información, orientación o derivación adicional.', 'Requiere valoración inmediata conforme al protocolo aplicable.'];

// ← 08-intranet.js
let __ra = { vista: 'familias', familias: [], sesiones: [], evals: {}, equipo: [], fam: null, ok: true };

// ← 08-intranet.js
async function raicesComprobar(){
  try { const r = await sb.rpc('raices_soy_miembro'); window.__raicesMiembro = !r.error && r.data === true; window.__raicesSql = !r.error || !/does not exist|schema cache|could not find/i.test(r.error.message || ''); }
  catch(e){ window.__raicesMiembro = false; }
  try { aplicarMenuPorRol(); } catch(e){}
}

// ← 08-intranet.js
function raNombre(p){ return p ? [p.nombre, p.apellidos].filter(Boolean).join(' ').trim() : ''; }

// ← 08-intranet.js
function raPersonas(f){
  const out = [];
  (f.adultos || []).forEach((p, i) => { if(raNombre(p)) out.push({ k: 'a' + (i + 1), n: raNombre(p), tipo: 'adulto' }); });
  (f.menores || []).forEach((p, i) => { if(raNombre(p)) out.push({ k: 'm' + (i + 1), n: raNombre(p), tipo: 'menor' }); });
  return out;
}

// ← 08-intranet.js
function raFamNombre(f){ const a = (f.adultos || [])[0]; return a ? (a.apellidos || a.nombre || f.codigo) : f.codigo; }

// ← 08-intranet.js
function raFecha(d){ return d ? new Date(String(d).slice(0, 10) + 'T00:00:00').toLocaleDateString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'; }

// ← 08-intranet.js
function raTipo(id){ return RA_TIPOS.find(t => t[0] === id) || ['otra', '📝', id || 'Actuación']; }

// ← 08-intranet.js
function raEdad(f){ if(!f) return ''; const d = new Date(f); if(isNaN(d)) return ''; const h = new Date(); let e = h.getFullYear() - d.getFullYear(); if(h < new Date(h.getFullYear(), d.getMonth(), d.getDate())) e--; return e >= 0 ? e : ''; }

// ← 08-intranet.js
async function raCargar(){
  const [f, s, e, q] = await Promise.all([
    sb.from('raices_familias').select('*').neq('estado', 'anulada').order('creado_en', { ascending: false }),
    sb.from('raices_sesiones').select('*').eq('anulada', false).order('fecha', { ascending: false }),
    sb.from('raices_evaluaciones').select('*'),
    sb.from('raices_equipo').select('*').order('creado_en')
  ]);
  __ra.ok = !f.error;
  __ra.error = f.error ? f.error.message : '';
  __ra.familias = f.data || []; __ra.sesiones = s.data || []; __ra.equipo = q.data || [];
  __ra.evals = {}; (e.data || []).forEach(x => { __ra.evals[x.familia_id] = x; });
  if(!window.__staffLista || !window.__staffLista.length){ try { const r = await sb.from('staff').select('email, nombre, activo, es_admin').order('nombre'); window.__staffLista = r.data || []; } catch(e){} }
}

// ← 08-intranet.js
async function renderRaices(vista, famId){
  if(vista) __ra.vista = vista;
  const cont = document.getElementById('raices-content'); if(!cont) return;
  cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  await raicesComprobar();
  if(!window.__raicesMiembro){
    if(IS_ADMIN){ await raCargar(); cont.innerHTML = raCabeceraHtml(false) + raNoMiembroHtml() + raEquipoHtml(); return; }
    cont.innerHTML = `<div class="panel-card"><h3>🔒 ${acL('Proyecto Raíces', 'Projecte Raíces')}</h3><p>${acL('Solo lo ve el equipo del proyecto. Si tienes que trabajar en él, pide a la administración que te añada.', 'Només ho veu l\'equip del projecte. Si hi has de treballar, demana a l\'administració que t\'hi afegeixi.')}</p></div>`;
    return;
  }
  await raCargar();
  if(!__ra.ok){ cont.innerHTML = `<div class="panel-card"><h3>⚠️</h3><p>${escAttr(__ra.error)}</p></div>`; return; }
  if(famId) __ra.fam = famId;
  let cuerpo = '';
  if(__ra.vista === 'familia' && __ra.fam) cuerpo = raFamiliaHtml(__ra.familias.find(x => x.id === __ra.fam));
  else if(__ra.vista === 'evaluacion' && __ra.fam) cuerpo = raEvaluacionHtml(__ra.familias.find(x => x.id === __ra.fam));
  else if(__ra.vista === 'sesiones') cuerpo = raSesionesHtml();
  else if(__ra.vista === 'equipo') cuerpo = raEquipoHtml();
  else if(__ra.vista === 'impacto') cuerpo = '<div id="ra-imp-host"><div class="placeholder">' + TI[LANG_I].cargando + '</div></div>';
  else cuerpo = raFamiliasHtml();
  cont.innerHTML = raCabeceraHtml(true) + cuerpo;
  if(__ra.vista === 'evaluacion') raPuntuar();
  if(__ra.vista === 'familia' && __ra.fam) raFirmasPintar(__ra.fam);
  if(__ra.vista === 'impacto') raImpactoPintar('ra-imp-host', null, null, true);
}

// ← 08-intranet.js
const RA_MOD_NOM = { ad: ['💚', 'Bienestar emocional de las personas adultas', 'Benestar emocional de les persones adultes'], me: ['🧒', 'Bienestar de las niñas, niños y jóvenes', 'Benestar de les nenes, nens i joves'],
  inc: ['🧭', 'Inclusión social y afrontamiento familiar', 'Inclusió social i afrontament familiar'], coh: ['🏡', 'Cohesión y funcionamiento familiar', 'Cohesió i funcionament familiar'] };

// ← 08-intranet.js
async function raImpactoPintar(hostId, desde, hasta, completo){
  const host = document.getElementById(hostId); if(!host) return;
  const r = await sb.rpc('raices_impacto', { p_desde: desde || null, p_hasta: hasta || null });
  if(r.error){ host.innerHTML = /does not exist|schema cache|could not find/i.test(r.error.message || '') ? (completo ? `<div class="panel-card ra-aviso">${acL('Falta ejecutar el SQL-86 en Supabase para ver el impacto.', 'Cal executar l\'SQL-86 a Supabase per veure l\'impacte.')}</div>` : '') : ''; return; }
  const d = r.data || {}; if(!d.familias && !completo){ host.innerHTML = ''; return; }
  host.innerHTML = raImpactoHtml(d, completo);
}

// ← 08-intranet.js
function raImpactoHtml(d, completo){
  const pct = (n, t) => t ? Math.round(n / t * 100) + ' %' : '–';
  const n2 = v => v == null ? '–' : Number(v).toFixed(2).replace('.', ',');
  const M = d.modulos || {};
  const mod = k => { const m = M[k] || { n: 0 }, x = RA_MOD_NOM[k];
    const barra = (v, c) => `<span class="ra-im-b"><i style="width:${v == null ? 0 : (Number(v) - 1) / 4 * 100}%;background:${c}"></i></span>`;
    return `<div class="ra-im-m"><div class="ra-im-mt">${x[0]} ${acL(x[1], x[2])}</div>
      ${m.pct == null ? `<div class="ra-im-poco">${m.n ? m.n + ' ' + acL('casos evaluados · se muestra a partir de 5', 'casos avaluats · es mostra a partir de 5') : acL('Aún sin evaluaciones finales', 'Encara sense avaluacions finals')}</div>`
        : `<div class="ra-im-pct"><b>${String(m.pct).replace('.', ',')} %</b> ${acL('mejora ≥ 15 %', 'millora ≥ 15 %')} <small>(${m.mejoran} ${acL('de', 'de')} ${m.n})</small></div>
           <div class="ra-im-ad"><span>${acL('Antes', 'Abans')} ${n2(m.antes)}</span>${barra(m.antes, '#C9CFDA')}</div><div class="ra-im-ad"><span>${acL('Después', 'Després')} ${n2(m.despues)}</span>${barra(m.despues, '#1F8A4C')}</div>`}</div>`; };
  const t = d.tipos || {};
  return `<section class="ra-im"><div class="ra-im-cab">🌳 ${acL('Proyecto Raíces · Jóvenes en acción', 'Projecte Raíces · Joves en acció')} <small>${acL('cifras agregadas, sin nombres', 'xifres agregades, sense noms')}</small></div>
    <div class="ra-im-g">${[[d.familias, acL('familias acompañadas', 'famílies acompanyades')], [(d.adultos || 0) + (d.menores || 0), acL('personas', 'persones') + ` (${d.menores || 0} ${acL('menores', 'menors')})`],
      [d.sesiones, acL('sesiones', 'sessions')], [d.atenciones, acL('atenciones (suman en Logos)', 'atencions (sumen a Logos)')], [pct(d.consentimiento || 0, d.familias), acL('con consentimiento firmado', 'amb consentiment signat')],
      [`${d.eval_finales || 0} / ${d.familias || 0}`, acL('evaluaciones finales', 'avaluacions finals')]].map(x => `<div class="imp-auto-t"><div class="imp-auto-v">${x[0] == null ? 0 : x[0]}</div><div class="imp-auto-l">${x[1]}</div></div>`).join('')}</div>
    <div class="ra-im-cab2">${acL('Cambio en las personas (evaluación ANTES / DESPUÉS de Raíces)', 'Canvi en les persones (avaluació ABANS / DESPRÉS de Raíces)')}</div>
    <div class="ra-im-mods">${['ad', 'me', 'inc', 'coh'].map(mod).join('')}</div>
    ${completo ? `<div class="ra-im-cab2">${acL('Actuaciones realizadas', 'Actuacions realitzades')}</div><div class="ra-im-tipos">${RA_TIPOS.filter(x => t[x[0]]).map(x => `<span class="chip">${x[1]} ${escAttr(x[2])} · <b>${t[x[0]]}</b></span>`).join('') || '—'}</div>` : ''}
    <p class="imp-auto-p">${acL('Indicador del proyecto: una persona o familia «mejora» en un módulo si su media DESPUÉS supera a la de ANTES en un 15 % o más. Los módulos no se suman entre sí. Con menos de 5 casos no se muestra el porcentaje.', 'Indicador del projecte: una persona o família «millora» en un mòdul si la seva mitjana DESPRÉS supera la d\'ABANS en un 15 % o més. Els mòduls no se sumen entre ells. Amb menys de 5 casos no es mostra el percentatge.')}</p></section>`;
}

// ← 08-intranet.js
function raKpis(){
  const act = __ra.familias.filter(f => f.estado === 'activa');
  const mes = isoLocal().slice(0, 7);
  const sesMes = __ra.sesiones.filter(s => String(s.fecha).slice(0, 7) === mes);
  const pres = __ra.sesiones.reduce((n, s) => n + (s.asistentes || []).length, 0);
  const sinCons = act.filter(f => !f.consentimiento_firmado).length;
  const finales = Object.values(__ra.evals).filter(e => e.fecha_final).length;
  return { act: act.length, menores: act.reduce((n, f) => n + raPersonas(f).filter(p => p.tipo === 'menor').length, 0), sesMes: sesMes.length, pres, sinCons, finales };
}

// ← 08-intranet.js
function raCabeceraHtml(miembro){
  const k = miembro ? raKpis() : null;
  const tab = (id, t) => `<button class="imp-tab${__ra.vista === id || (id === 'familias' && ['familia', 'evaluacion'].includes(__ra.vista)) ? ' on' : ''}" onclick="renderRaices('${id}')">${t}</button>`;
  return `<div class="ra-hero"><div><div class="ra-sup">📁 Proyectos de Logos · FSE+ · familias de Jóvenes en acción</div><h2>🌳 Proyecto Raíces: Reconexión Familiar</h2>
      <p>${acL('Familias con niñas, niños y jóvenes: fichas, presencia, actuaciones y evaluación. 🔒 Solo lo ve el equipo del proyecto.', 'Famílies amb nenes, nens i joves: fitxes, presència, actuacions i avaluació. 🔒 Només ho veu l\'equip del projecte.')}</p></div>
      ${k ? `<div class="ra-kpis">${[['👨‍👩‍👧', k.act, acL('familias activas', 'famílies actives')], ['🧒', k.menores, acL('menores', 'menors')], ['🗓️', k.sesMes, acL('sesiones este mes', 'sessions aquest mes')], ['✅', k.pres, acL('atenciones sumadas', 'atencions sumades')], ['✍️', k.sinCons, acL('sin consentimiento', 'sense consentiment')], ['📈', k.finales, acL('evaluaciones finales', 'avaluacions finals')]].map(x => `<div class="ra-kpi"><span>${x[0]}</span><b>${x[1]}</b><small>${x[2]}</small></div>`).join('')}</div>` : ''}</div>
    ${miembro ? `<div class="imp-tabs">${tab('familias', '👨‍👩‍👧 ' + acL('Familias', 'Famílies'))}${tab('sesiones', '🗓️ ' + acL('Presencia y actuaciones', 'Presència i actuacions'))}${tab('impacto', '📈 ' + acL('Impacto', 'Impacte'))}${tab('equipo', '👥 ' + acL('Equipo del proyecto', 'Equip del projecte'))}</div>` : ''}`;
}

// ← 08-intranet.js
function raNoMiembroHtml(){
  return `<div class="panel-card ra-aviso">🔒 <strong>${acL('No estás en el equipo de Raíces', 'No ets a l\'equip de Raíces')}</strong><p>${acL('Como administración puedes decidir quién trabaja en el proyecto, pero los datos de las familias solo los ve el equipo. Si tú también trabajas en él, añádete abajo.', 'Com a administració pots decidir qui treballa al projecte, però les dades de les famílies només les veu l\'equip. Si tu també hi treballes, afegeix-t\'hi a sota.')}</p></div>`;
}

// ← 08-intranet.js
function raEquipoHtml(){
  const puede = IS_ADMIN;
  const nombre = e => escAttr(((window.__staffLista || []).find(s => s.email === e) || {}).nombre || e);
  const libres = (window.__staffLista || []).filter(s => s.activo !== false && !__ra.equipo.some(m => m.email.toLowerCase() === s.email.toLowerCase()));
  return `<div class="panel-card"><h3>👥 ${acL('Equipo del proyecto Raíces', 'Equip del projecte Raíces')}</h3>
    <p class="subtle">${acL('Solo estas personas ven las familias, las fichas y las evaluaciones de Raíces.', 'Només aquestes persones veuen les famílies, les fitxes i les avaluacions de Raíces.')}</p>
    ${__ra.equipo.length ? `<div class="ra-eq">${__ra.equipo.map(m => `<div class="ra-eq-i"><span class="ra-av">${nombre(m.email).slice(0, 1).toUpperCase()}</span><div><b>${nombre(m.email)}</b><small>${escAttr(m.email)} · ${m.rol === 'direccion' ? acL('Dirección', 'Direcció') : acL('Equipo', 'Equip')}</small></div>${puede ? `<button class="link-btn" style="color:#B42318" onclick="raEquipoQuitar('${escAttr(m.email)}')">${acL('Quitar', 'Treure')}</button>` : ''}</div>`).join('')}</div>` : `<div class="empty-note">${acL('Todavía no hay nadie. Empieza por David y las profesionales del proyecto.', 'Encara no hi ha ningú. Comença per en David i les professionals del projecte.')}</div>`}
    ${puede ? `<div class="ra-fila" style="margin-top:12px;"><select id="ra-eq-email"><option value="">${acL('— Elige a una persona del equipo de Logos —', '— Tria una persona de l\'equip de Logos —')}</option>${libres.map(s => `<option value="${escAttr(s.email)}">${escAttr(s.nombre || s.email)}</option>`).join('')}</select>
      <select id="ra-eq-rol"><option value="equipo">${acL('Equipo', 'Equip')}</option><option value="direccion">${acL('Dirección', 'Direcció')}</option></select>
      <button class="primary-btn" style="margin:0;" onclick="raEquipoAnadir()">➕ ${acL('Añadir', 'Afegir')}</button></div>` : ''}</div>`;
}

// ← 08-intranet.js
async function raEquipoAnadir(){
  const email = (document.getElementById('ra-eq-email') || {}).value, rol = (document.getElementById('ra-eq-rol') || {}).value || 'equipo';
  if(!email) return;
  const { error } = await sb.from('raices_equipo').insert({ email, rol, anadido_por: CURRENT_USER.email });
  if(error){ alert(/does not exist|schema cache/i.test(error.message) ? acL('Falta ejecutar el SQL-84 en Supabase.', 'Cal executar l\'SQL-84 a Supabase.') : error.message); return; }
  renderRaices('equipo');
}

// ← 08-intranet.js
async function raEquipoQuitar(email){
  if(!confirm(acL(`¿Quitar a ${email} del equipo de Raíces? Dejará de ver las familias.`, `Treure ${email} de l'equip de Raíces? Deixarà de veure les famílies.`))) return;
  const { error } = await sb.from('raices_equipo').delete().eq('email', email);
  if(error){ alert(error.message); return; }
  renderRaices('equipo');
}

// ← 08-intranet.js
function raFamiliasHtml(){
  const ses = id => __ra.sesiones.filter(s => s.familia_id === id);
  const tarjeta = f => {
    const ps = raPersonas(f), n = ses(f.id), ult = n[0], ev = __ra.evals[f.id];
    return `<button class="ra-fam" onclick="renderRaices('familia','${f.id}')">
      <div class="ra-fam-t"><span class="ra-cod">${escAttr(f.codigo || '')}</span>${f.estado === 'baja' ? `<span class="chip off">${acL('Baja', 'Baixa')} ${raFecha(f.fecha_salida)}</span>` : ''}${f.consentimiento_firmado ? `<span class="chip good">✍️ ${acL('Consentimiento', 'Consentiment')}</span>` : `<span class="chip bad">✍️ ${acL('Falta consentimiento', 'Falta consentiment')}</span>`}</div>
      <strong>${acL('Familia', 'Família')} ${escAttr(raFamNombre(f))}</strong>
      <small>${ps.map(p => (p.tipo === 'menor' ? '🧒 ' : '🧑 ') + escAttr(p.n)).join(' · ') || '—'}</small>
      <small>🗓️ ${n.length} ${acL('sesiones', 'sessions')}${ult ? ' · ' + acL('última', 'darrera') + ' ' + raFecha(ult.fecha) : ''} · 📈 ${ev && ev.fecha_final ? acL('evaluación final hecha', 'avaluació final feta') : ev && ev.fecha_inicial ? acL('evaluación inicial', 'avaluació inicial') : acL('sin evaluación', 'sense avaluació')}</small>
      <small>👤 ${escAttr(nombreTecnico(f.tecnico_email || ''))}${otrosTecTxt(f.otros_tecnicos)}</small></button>`;
  };
  const act = __ra.familias.filter(f => f.estado !== 'baja'), bajas = __ra.familias.filter(f => f.estado === 'baja');
  return `<div class="ra-barra"><input type="search" id="ra-q" placeholder="🔎 ${acL('Buscar familia, nombre o código…', 'Cercar família, nom o codi…')}" oninput="raFiltrar(this.value)"><button class="primary-btn" style="margin:0;" onclick="raFamiliaForm()">➕ ${acL('Nueva familia', 'Nova família')}</button></div>
    <div class="ra-grid" id="ra-grid">${act.map(tarjeta).join('') || `<div class="empty-note">${acL('Todavía no hay familias. Pulsa «➕ Nueva familia».', 'Encara no hi ha famílies. Prem «➕ Nova família».')}</div>`}</div>
    ${bajas.length ? `<details class="plegable" style="margin-top:14px;"><summary>${acL('Familias de baja', 'Famílies de baixa')} <span class="chip off">${bajas.length}</span></summary><div class="ra-grid">${bajas.map(tarjeta).join('')}</div></details>` : ''}`;
}

// ← 08-intranet.js
function raFiltrar(q){
  q = String(q || '').toLowerCase();
  document.querySelectorAll('#ra-grid .ra-fam').forEach(b => { b.style.display = !q || b.textContent.toLowerCase().includes(q) ? '' : 'none'; });
}

// ← 08-intranet.js
function raPersonaCampos(pref, i, p, adulto){
  p = p || {};
  const c = (k, lab, tipo, ph) => `<div class="field"><label>${lab}</label><input ${tipo ? `type="${tipo}"` : ''} id="${pref}${i}-${k}" value="${escAttr(p[k] || '')}" ${ph ? `placeholder="${ph}"` : ''}></div>`;
  return `<fieldset class="ra-pers"><legend>${adulto ? '🧑 ' + acL('Persona adulta / representante legal', 'Persona adulta / representant legal') : '🧒 ' + acL('Persona menor de edad', 'Persona menor d\'edat')} ${i}</legend>
    <div class="ra-g3">${c('nombre', acL('Nombre', 'Nom'))}${c('apellidos', acL('Apellidos', 'Cognoms'))}${c('nif', 'NIF / NIE')}${c('fecha_nac', acL('Fecha de nacimiento', 'Data de naixement'), 'date')}
    ${adulto ? c('telefono', acL('Teléfono', 'Telèfon'), 'tel') + c('domicilio', acL('Domicilio', 'Domicili')) + c('municipio', acL('Municipio', 'Municipi')) + c('cp', 'CP') : ''}</div></fieldset>`;
}

// ← 08-intranet.js
function raFamiliaForm(id){
  const f = id ? __ra.familias.find(x => x.id === id) : null;
  const cont = document.getElementById('raices-content');
  cont.innerHTML = raCabeceraHtml(true) + `<div class="panel-card"><h3>${f ? '✏️ ' + acL('Datos de la familia', 'Dades de la família') + ' ' + escAttr(f.codigo) : '➕ ' + acL('Nueva familia', 'Nova família')}</h3>
    <p class="subtle">${acL('Hasta 2 personas adultas y 3 menores. Solo hace falta el nombre; el resto se puede completar después.', 'Fins a 2 persones adultes i 3 menors. Només cal el nom; la resta es pot completar després.')}</p>
    ${[1, 2].map(i => raPersonaCampos('ra-a', i, f && (f.adultos || [])[i - 1], true)).join('')}
    ${[1, 2, 3].map(i => raPersonaCampos('ra-m', i, f && (f.menores || [])[i - 1], false)).join('')}
    <div class="ra-g3"><div class="field"><label>${acL('Fecha de entrada en la operación', 'Data d\'entrada a l\'operació')}</label><input type="date" id="ra-entrada" value="${escAttr((f && f.fecha_entrada) || isoLocal())}"></div>
    <div class="field" style="grid-column:span 2"><label>${acL('Notas', 'Notes')}</label><input id="ra-notas" value="${escAttr((f && f.notas) || '')}"></div></div>
    ${otrosTecHtml('rf')}
    <div class="ra-fila"><button class="primary-btn" style="margin:0;" onclick="raFamiliaGuardar(${f ? `'${f.id}'` : ''})">💾 ${acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="${f ? `renderRaices('familia','${f.id}')` : `renderRaices('familias')`}">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  if(f && Array.isArray(f.otros_tecnicos)) f.otros_tecnicos.forEach(e => { const x = document.querySelector(`input[name="rf-otros"][value="${CSS.escape(e)}"]`); if(x) x.checked = true; });
  try { otrosTecContar('rf'); } catch(e){}
}

// ← 08-intranet.js
function raLeerPersona(pref, i, adulto){
  const v = k => ((document.getElementById(`${pref}${i}-${k}`) || {}).value || '').trim();
  const p = { nombre: v('nombre'), apellidos: v('apellidos'), nif: v('nif').toUpperCase(), fecha_nac: v('fecha_nac') };
  if(adulto) Object.assign(p, { telefono: v('telefono'), domicilio: v('domicilio'), municipio: v('municipio'), cp: v('cp') });
  return p.nombre || p.apellidos ? p : null;
}

// ← 08-intranet.js
async function raFamiliaGuardar(id){
  const adultos = [1, 2].map(i => raLeerPersona('ra-a', i, true)).filter(Boolean);
  const menores = [1, 2, 3].map(i => raLeerPersona('ra-m', i, false)).filter(Boolean);
  if(!adultos.length){ alert(acL('Escribe al menos el nombre de una persona adulta.', 'Escriu almenys el nom d\'una persona adulta.')); return; }
  const fila = { adultos, menores, fecha_entrada: (document.getElementById('ra-entrada') || {}).value || isoLocal(), notas: ((document.getElementById('ra-notas') || {}).value || '').trim() || null, otros_tecnicos: otrosTecValor('rf') };
  let r;
  if(id) r = await sb.from('raices_familias').update(Object.assign(fila, { actualizado_en: new Date().toISOString() })).eq('id', id).select('id');
  else r = await sb.from('raices_familias').insert(fila).select('id');
  if(r.error){ alert(r.error.message); return; }
  try { sgLimpiar(); } catch(e){}
  renderRaices('familia', id || (r.data && r.data[0] && r.data[0].id));
}

// ← 08-intranet.js
function raFamiliaHtml(f){
  if(!f) return `<div class="empty-note">—</div>`;
  const ps = raPersonas(f), ses = __ra.sesiones.filter(s => s.familia_id === f.id), ev = __ra.evals[f.id];
  const fila = p => { const d = (p.tipo === 'adulto' ? f.adultos : f.menores)[Number(p.k.slice(1)) - 1] || {}; const e = raEdad(d.fecha_nac);
    return `<div class="ra-p"><span class="ra-av ${p.tipo}">${p.tipo === 'menor' ? '🧒' : '🧑'}</span><div><b>${escAttr(p.n)}</b><small>${[d.nif, e !== '' ? e + ' ' + acL('años', 'anys') : '', d.telefono ? '📞 ' + d.telefono : ''].filter(Boolean).map(escAttr).join(' · ') || '—'}</small></div><span class="ra-n">${ses.filter(s => (s.asistentes || []).includes(p.k)).length}</span></div>`; };
  return `<div class="ra-fila" style="margin-bottom:10px;"><button class="link-btn" onclick="renderRaices('familias')">← ${acL('Todas las familias', 'Totes les famílies')}</button></div>
  <div class="ra-ficha">
    <section class="panel-card"><div class="ra-ft"><div><span class="ra-cod">${escAttr(f.codigo)}</span><h3 style="margin:6px 0 2px;">${acL('Familia', 'Família')} ${escAttr(raFamNombre(f))}</h3>
      <small class="subtle">${acL('Entrada', 'Entrada')}: ${raFecha(f.fecha_entrada)}${f.fecha_salida ? ' · ' + acL('Salida', 'Sortida') + ': ' + raFecha(f.fecha_salida) : ''} · 👤 ${escAttr(nombreTecnico(f.tecnico_email || ''))}${otrosTecTxt(f.otros_tecnicos)}</small></div>
      <button class="link-btn" onclick="raFamiliaForm('${f.id}')">✏️ ${acL('Editar datos', 'Editar dades')}</button></div>
      <h4 class="ra-h4">${acL('Personas participantes', 'Persones participants')} <small>(${acL('nº = veces atendida', 'nº = vegades atesa')})</small></h4>
      <div class="ra-ps">${ps.map(fila).join('')}</div>
      <h4 class="ra-h4">✍️ ${acL('Consentimiento (protección de datos)', 'Consentiment (protecció de dades)')}</h4>
      ${f.consentimiento_firmado ? `<div class="ra-ok">✅ ${acL('Firmado el', 'Signat el')} ${raFecha(f.consentimiento_fecha)}${f.consentimiento_declaracion ? `<br><small>${escAttr(f.consentimiento_declaracion)}</small>` : ''}</div>` : `<div class="ra-mal">⚠️ ${acL('Falta el consentimiento firmado. Imprímelo, que lo firmen y márcalo aquí.', 'Falta el consentiment signat. Imprimeix-lo, que el signin i marca-ho aquí.')}</div>`}
      <div id="ra-firmas-${f.id}" class="ra-firmas"></div>
      <div class="ra-fila"><button class="m4-btn m4-btn-pri" onclick="raFirmaMovilAbrir('${f.id}')">📱 ${acL('Firmar en el móvil (QR)', 'Signar al mòbil (QR)')}</button><button class="m4-btn" onclick="raConsentimientoImprimir('${f.id}')">🖨️ ${acL('Imprimir autorización', 'Imprimir autorització')}</button>
        ${f.consentimiento_firmado ? '' : `<button class="m4-btn" onclick="raConsentimientoMarcar('${f.id}')">✅ ${acL('Firmado en papel', 'Signat en paper')}</button>`}</div>
      <h4 class="ra-h4">📈 ${acL('Evaluación', 'Avaluació')}</h4>
      <div class="ra-fila"><span class="chip ${ev && ev.fecha_final ? 'good' : ev && ev.fecha_inicial ? 'gold' : 'off'}">${ev && ev.fecha_final ? acL('Final hecha', 'Final feta') + ' · ' + raFecha(ev.fecha_final) : ev && ev.fecha_inicial ? acL('Inicial hecha', 'Inicial feta') + ' · ' + raFecha(ev.fecha_inicial) : acL('Sin empezar', 'Sense començar')}</span>
        <button class="m4-btn m4-btn-pri" onclick="renderRaices('evaluacion','${f.id}')">📈 ${ev ? acL('Abrir evaluación', 'Obrir avaluació') : acL('Empezar la evaluación', 'Començar l\'avaluació')}</button></div>
      <h4 class="ra-h4">🚪 ${acL('Salida del proyecto', 'Sortida del projecte')}</h4>
      ${f.estado === 'baja' ? `<div class="ra-mal" style="background:#F3F4F6;border-color:#D1D5DB;color:#374151;">${escAttr(f.motivo_baja || '')} · ${raFecha(f.fecha_salida)}${f.hechos_baja ? '<br><small>' + escAttr(f.hechos_baja) + '</small>' : ''}</div><button class="link-btn" onclick="raReactivar('${f.id}')">↩️ ${acL('Volver a activar', 'Tornar a activar')}</button>`
        : `<button class="link-btn" onclick="raBajaForm('${f.id}')">🚪 ${acL('Registrar la salida / baja', 'Registrar la sortida / baixa')}</button>`}
    </section>
    <section class="panel-card"><div class="ra-ft"><h3 style="margin:0;">🗓️ ${acL('Presencia y actuaciones', 'Presència i actuacions')} <span class="chip">${ses.length}</span></h3>
      <button class="m4-btn m4-btn-pri" onclick="raSesionForm('${f.id}')">➕ ${acL('Ficha de presencia y actuación', 'Fitxa de presència i actuació')}</button></div>
      <p class="subtle" style="font-size:12.5px;">${acL('Cada persona presente suma una atención en las cifras de Logos.', 'Cada persona present suma una atenció a les xifres de Logos.')}</p>
      <div class="ra-tl">${ses.map(s => raSesionItem(s, f)).join('') || `<div class="empty-note">${acL('Aún no hay sesiones.', 'Encara no hi ha sessions.')}</div>`}</div></section>
  </div>`;
}

// ← 08-intranet.js
function raSesionItem(s, f){
  const t = raTipo(s.tipo), ps = raPersonas(f || __ra.familias.find(x => x.id === s.familia_id) || {});
  const quien = (s.asistentes || []).map(k => (ps.find(p => p.k === k) || { n: k.toUpperCase() }).n);
  return `<div class="ra-tl-i"><span class="ra-tl-ic">${t[1]}</span><div class="ra-tl-b"><div class="ra-tl-h"><b>${escAttr(t[2])}</b><small>${raFecha(s.fecha)}${s.hora ? ' · ' + escAttr(s.hora) : ''}${s.duracion_minutos ? ' · ' + s.duracion_minutos + ' min' : ''}</small></div>
    <small>👥 ${quien.map(escAttr).join(', ') || '—'}</small>
    ${s.que_se_hizo ? `<p><strong>${acL('Qué se hizo', 'Què es va fer')}:</strong> ${escAttr(s.que_se_hizo)}</p>` : ''}
    ${s.cambios ? `<p class="ra-cambio">🌱 <strong>${acL('Qué ha cambiado', 'Què ha canviat')}:</strong> ${escAttr(s.cambios)}</p>` : ''}
    ${s.proximo_paso ? `<p><strong>➡️ ${acL('Próximo paso', 'Proper pas')}:</strong> ${escAttr(s.proximo_paso)}</p>` : ''}
    <small>👤 ${escAttr(nombreTecnico(s.tecnico_email || ''))}${otrosTecTxt(s.otros_tecnicos)}</small>
    <button class="link-btn ra-anular" onclick="raSesionAnular('${s.id}','${s.familia_id}')">${acL('Anular', 'Anul·lar')}</button></div></div>`;
}

// ← 08-intranet.js
function raSesionForm(famId){
  const f = __ra.familias.find(x => x.id === famId); if(!f) return;
  const ps = raPersonas(f);
  let ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ra-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja ra-modal">
    <h3 style="margin-top:0;">🗓️ ${acL('Ficha de presencia y actuación', 'Fitxa de presència i actuació')} · ${escAttr(f.codigo)}</h3>
    <div class="ra-g3"><div class="field"><label>${acL('Fecha', 'Data')}</label><input type="date" id="ras-fecha" value="${isoLocal()}"></div>
      <div class="field"><label>${acL('Hora', 'Hora')}</label><input type="time" id="ras-hora" value="${new Date().toTimeString().slice(0, 5)}"></div>
      <div class="field"><label>${acL('Duración (min)', 'Durada (min)')}</label><input type="number" id="ras-dur" min="5" step="5" value="45"></div></div>
    <div class="field"><label>${acL('Actuación', 'Actuació')}</label><div class="ra-tipos">${RA_TIPOS.map((t, i) => `<label class="ra-tipo"><input type="radio" name="ras-tipo" value="${t[0]}" ${i === 0 && !__ra.sesiones.some(s => s.familia_id === famId) ? 'checked' : ''}> ${t[1]} ${t[2]}</label>`).join('')}</div></div>
    <div class="field"><label>👥 ${acL('¿Quién ha venido? (ficha de presencia)', 'Qui ha vingut? (fitxa de presència)')}</label><div class="ra-tipos">${ps.map(p => `<label class="ra-tipo"><input type="checkbox" name="ras-asis" value="${p.k}" checked> ${p.tipo === 'menor' ? '🧒' : '🧑'} ${escAttr(p.n)}</label>`).join('')}</div></div>
    <div class="field"><label>${acL('¿Qué se ha hecho?', 'Què s\'ha fet?')}</label><textarea id="ras-que" rows="3"></textarea></div>
    <div class="field"><label>🌱 ${acL('¿Qué ha cambiado en la persona / la familia?', 'Què ha canviat en la persona / la família?')}</label><textarea id="ras-cambios" rows="2" placeholder="${acL('Ej.: el niño se expresa mejor; la madre ya sabe pedir cita en Servicios Sociales…', 'Ex.: el nen s\'expressa millor; la mare ja sap demanar cita a Serveis Socials…')}"></textarea></div>
    <div class="field"><label>➡️ ${acL('Próximo paso', 'Proper pas')}</label><input id="ras-prox"></div>
    ${otrosTecHtml('ras')}
    <div id="ras-err"></div>
    <div class="ra-fila"><button class="primary-btn" style="margin:0;" onclick="raSesionGuardar('${famId}')">💾 ${acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="raSesionCerrar()">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  document.body.appendChild(ov);
}

// ← 08-intranet.js
function raSesionCerrar(){
  if(window.__sinGuardar && window.__sinGuardar.actuacion && !confirm(acL('Has escrito en la ficha y no la has guardado. ¿Salir sin guardar?', 'Has escrit a la fitxa i no l\'has desat. Sortir sense desar?'))) return;
  try { sgLimpiar('actuacion'); } catch(e){}
  const ov = document.getElementById('ra-ov'); if(ov) ov.remove();
}

// ← 08-intranet.js
async function raSesionGuardar(famId){
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  const tipo = (document.querySelector('input[name="ras-tipo"]:checked') || {}).value;
  const asistentes = Array.from(document.querySelectorAll('input[name="ras-asis"]:checked')).map(x => x.value);
  const err = document.getElementById('ras-err');
  if(!tipo){ err.innerHTML = `<div class="auth-error">${acL('Elige la actuación.', 'Tria l\'actuació.')}</div>`; return; }
  if(!asistentes.length){ err.innerHTML = `<div class="auth-error">${acL('Marca quién ha venido.', 'Marca qui ha vingut.')}</div>`; return; }
  const fila = { familia_id: famId, fecha: v('ras-fecha') || isoLocal(), hora: v('ras-hora') || null, duracion_minutos: parseInt(v('ras-dur'), 10) || null, tipo, asistentes,
    tecnico_email: CURRENT_USER.email, otros_tecnicos: otrosTecValor('ras'), que_se_hizo: v('ras-que') || null, cambios: v('ras-cambios') || null, proximo_paso: v('ras-prox') || null };
  const { error } = await sb.from('raices_sesiones').insert(fila);
  if(error){ err.innerHTML = `<div class="auth-error">${escAttr(error.message)}</div>`; return; }
  try { sgLimpiar('actuacion'); } catch(e){}
  const ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  try { m3Toast('✅ ' + acL(`Guardado · suma ${asistentes.length} atención(es)`, `Desat · suma ${asistentes.length} atenció(ns)`)); } catch(e){}
  renderRaices('familia', famId);
}

// ← 08-intranet.js
async function raSesionAnular(id, famId){
  if(!confirm(acL('¿Anular esta sesión? Queda guardada pero deja de contar en las cifras.', 'Anul·lar aquesta sessió? Queda desada però deixa de comptar a les xifres.'))) return;
  const { error } = await sb.from('raices_sesiones').update({ anulada: true }).eq('id', id);
  if(error){ alert(error.message); return; }
  renderRaices(__ra.vista === 'sesiones' ? 'sesiones' : 'familia', famId);
}

// ← 08-intranet.js
function raSesionesHtml(){
  const fam = id => __ra.familias.find(f => f.id === id);
  const porMes = {};
  __ra.sesiones.forEach(s => { const m = String(s.fecha).slice(0, 7); (porMes[m] = porMes[m] || []).push(s); });
  const meses = Object.keys(porMes).sort().reverse();
  const nomMes = m => new Date(m + '-01T00:00:00').toLocaleDateString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { month: 'long', year: 'numeric' });
  return `<div class="ra-fila" style="margin-bottom:10px;"><button class="m4-btn" onclick="raExportarSesiones()">⬇️ ${acL('Descargar registro (Excel)', 'Descarregar registre (Excel)')}</button></div>` +
    (meses.map((m, i) => `<details class="plegable" ${i === 0 ? 'open' : ''}><summary>🗓️ ${escAttr(nomMes(m))} <span class="chip">${porMes[m].length}</span> <span class="chip good">${porMes[m].reduce((n, s) => n + (s.asistentes || []).length, 0)} ${acL('atenciones', 'atencions')}</span></summary>
      <div class="ra-tl">${porMes[m].map(s => { const f = fam(s.familia_id); return `<div class="ra-tl-fam"><button class="link-btn" onclick="renderRaices('familia','${s.familia_id}')">${escAttr(f ? f.codigo + ' · ' + raFamNombre(f) : '')}</button></div>` + raSesionItem(s, f); }).join('')}</div></details>`).join('') || `<div class="empty-note">${acL('Aún no hay sesiones registradas.', 'Encara no hi ha sessions registrades.')}</div>`);
}

// ← 08-intranet.js
function raExportarSesiones(){
  const fam = id => __ra.familias.find(f => f.id === id) || {};
  const filas = [['Fecha', 'Hora', 'Duración (min)', 'Código familia', 'Actuación', 'Personas presentes', 'Nº presentes', 'Técnico/a', 'Otros técnicos', 'Qué se hizo', 'Qué ha cambiado', 'Próximo paso']];
  __ra.sesiones.forEach(s => { const f = fam(s.familia_id), ps = raPersonas(f);
    filas.push([s.fecha, s.hora || '', s.duracion_minutos || '', f.codigo || '', raTipo(s.tipo)[2], (s.asistentes || []).map(k => (ps.find(p => p.k === k) || { n: k }).n).join(', '), (s.asistentes || []).length, nombreTecnico(s.tecnico_email || ''), (s.otros_tecnicos || []).map(nombreTecnico).join(', '), s.que_se_hizo || '', s.cambios || '', s.proximo_paso || '']); });
  const csv = '﻿' + filas.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'raices-registro-' + isoLocal() + '.csv'; a.click();
}

// ← 08-intranet.js
async function raConsentimientoMarcar(id){
  let ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ra-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja ra-modal"><h3 style="margin-top:0;">✅ ${acL('Consentimiento firmado', 'Consentiment signat')}</h3>
    <div class="ra-g3"><div class="field"><label>${acL('Fecha de la firma', 'Data de la signatura')}</label><input type="date" id="rac-fecha" value="${isoLocal()}"></div>
    <div class="field" style="grid-column:span 2"><label>${acL('Lugar', 'Lloc')}</label><input id="rac-lugar" value="Tarragona"></div></div>
    <div class="field"><label>${acL('Solo si firma una sola persona representante legal: declaración responsable', 'Només si signa una sola persona representant legal: declaració responsable')}</label>
      <select id="rac-decl"><option value="">${acL('— Firman las dos personas / no aplica —', '— Signen les dues persones / no s\'aplica —')}</option>${RA_DECL.map(d => `<option>${escAttr(d)}</option>`).join('')}</select></div>
    <p class="subtle" style="font-size:12.5px;">${acL('Guarda el papel firmado en la carpeta del proyecto (o súbelo escaneado a Documentos).', 'Guarda el paper signat a la carpeta del projecte (o puja\'l escanejat a Documents).')}</p>
    <div class="ra-fila"><button class="primary-btn" style="margin:0;" onclick="raConsentimientoGuardar('${id}')">💾 ${acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="document.getElementById('ra-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  document.body.appendChild(ov);
}

// ← 08-intranet.js
async function raConsentimientoGuardar(id){
  const v = k => ((document.getElementById(k) || {}).value || '').trim();
  const { error } = await sb.from('raices_familias').update({ consentimiento_firmado: true, consentimiento_fecha: v('rac-fecha') || isoLocal(), consentimiento_lugar: v('rac-lugar') || null, consentimiento_declaracion: v('rac-decl') || null }).eq('id', id);
  if(error){ alert(error.message); return; }
  const ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  renderRaices('familia', id);
}

// ← 08-intranet.js
function raImprimir(titulo, cuerpo){
  const css = `body{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:11.5pt;line-height:1.4;margin:0;} .pg{max-width:780px;margin:0 auto;padding:18px 26px;}
    h1{font-size:15pt;text-align:center;margin:4px 0;} h2{font-size:12.5pt;margin:16px 0 6px;} .c{text-align:center;} .logo{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1B4E95;padding-bottom:6px;margin-bottom:10px;font-size:9.5pt;color:#1B4E95;}
    .logo b{font-size:14pt;} table{width:100%;border-collapse:collapse;margin:6px 0 10px;} td,th{border:1px solid #777;padding:4px 6px;vertical-align:top;font-size:10pt;} th{background:#E8EEFB;text-align:left;}
    .k{width:32%;background:#F4F6FA;font-weight:bold;} .box{display:inline-block;width:11px;height:11px;border:1px solid #333;margin-right:6px;vertical-align:-1px;text-align:center;font-size:9px;line-height:11px;}
    .firma{display:flex;gap:24px;margin-top:26px;} .firma div{flex:1;border-top:1px solid #333;padding-top:4px;font-size:9.5pt;min-height:60px;} small{color:#444;} .pie{font-size:8.5pt;color:#555;margin-top:18px;border-top:1px solid #ccc;padding-top:4px;}
    @page{size:A4;margin:12mm;} .salto{page-break-before:always;}`;
  let fr = document.getElementById('ra-print'); if(fr) fr.remove();
  fr = document.createElement('iframe'); fr.id = 'ra-print'; fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(fr);
  const d = fr.contentWindow.document;
  d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escAttr(titulo)}</title><style>${css}</style></head><body><div class="pg">${cuerpo}</div></body></html>`); d.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch(e){} }, 350);
}

// ← 08-intranet.js
function raCabPrint(){ return `<div class="logo"><div><b>Logos λ</b><br>Associació Logos · Projectes Socials</div><div style="text-align:right">Proyecto Raíces: Reconexión Familiar<br>Programa FSE+ · Jóvenes en acción</div></div>`; }

// ← 08-intranet.js
async function raConsentimientoImprimir(id){
  const f = __ra.familias.find(x => x.id === id); if(!f) return;
  const FIR = await raFirmasCargar(id), firmaDe = k => { const x = FIR.find(z => z.firmante === k); return x ? `<img src="${escAttr(x.firma)}" style="max-width:220px;max-height:80px;display:block;"><small>Firmado en el móvil · ${new Date(x.firmado_en).toLocaleString('es-ES')}</small>` : ''; };
  const x = (v) => escAttr(v || '');
  const men = i => { const p = (f.menores || [])[i] || {}; return `<tr><th colspan="4">DATOS DE LA PERSONA MENOR DE EDAD ${i + 1}</th></tr><tr><td class="k">APELLIDOS</td><td>${x(p.apellidos)}</td><td class="k">NOMBRE</td><td>${x(p.nombre)}</td></tr><tr><td class="k">NIF</td><td>${x(p.nif)}</td><td class="k">Fecha nacimiento</td><td>${p.fecha_nac ? raFecha(p.fecha_nac) : ''}</td></tr>`; };
  const adu = i => { const p = (f.adultos || [])[i] || {}; return `<tr><th colspan="4">DATOS DE LA PERSONA REPRESENTANTE LEGAL ${i + 1}</th></tr><tr><td class="k">APELLIDOS</td><td>${x(p.apellidos)}</td><td class="k">NOMBRE</td><td>${x(p.nombre)}</td></tr><tr><td class="k">NIF</td><td>${x(p.nif)}</td><td class="k">Fecha nacimiento</td><td>${p.fecha_nac ? raFecha(p.fecha_nac) : ''}</td></tr><tr><td class="k">Teléfono</td><td>${x(p.telefono)}</td><td class="k">CP</td><td>${x(p.cp)}</td></tr><tr><td class="k">Domicilio</td><td>${x(p.domicilio)}</td><td class="k">Municipio</td><td>${x(p.municipio)}</td></tr>`; };
  raImprimir('Autorización LOPD · ' + f.codigo, `${raCabPrint()}
    <h1>AUTORIZACIÓN PARA LA RECOGIDA Y TRATAMIENTO DE DATOS DE CARÁCTER PERSONAL</h1><p class="c"><b>Proyecto Raíces: Reconexión Familiar</b> · Expediente ${x(f.codigo)}</p>
    <h2>DOCUMENTO DE INFORMACIÓN PARA LA PARTICIPACIÓN EN EL PROYECTO</h2>
    <p>Este documento sirve para que el representante legal o representantes legales, en su caso, dé/den su consentimiento para la recogida y tratamiento de los datos personales necesarios para la participación en el proyecto Raíces: Reconexión familiar. Puede usted retirar este consentimiento cuando lo desee.</p>
    <p>Antes de firmar, es importante que lea despacio la información siguiente. Díganos si tiene alguna duda o necesita más información. Le atenderemos con mucho gusto.</p>
    <p>El Proyecto Raíces: Reconexión Familiar tiene como finalidad ofrecer a las familias un espacio multidisciplinar, presencial y virtual, donde puedan recibir apoyo psicológico, educativo, social y recreativo. Sus servicios están orientados a fortalecer la convivencia, mejorar el bienestar emocional y favorecer relaciones familiares saludables, especialmente en hogares con niñas, niños o jóvenes en situación de vulnerabilidad.</p>
    <p>El proyecto incluye atención psicológica, mediación familiar, talleres formativos, ludotecas y actividades de ocio como campus de verano y Navidad. Además, se dispone de una plataforma digital para asesoría y seguimiento de familias en riesgo, facilitando un acceso rápido a recursos de apoyo. La participación en este proyecto busca contribuir al desarrollo integral de las familias y proporcionarles herramientas para mejorar su calidad de vida y sus dinámicas relacionales.</p>
    <p>Los datos consignados en este documento serán tratados de acuerdo con el Reglamento General de Protección de Datos 2016/679 del Parlamento Europeo y del Consejo y a la Ley Orgánica 3/2018, de 5 de diciembre, de Protección de Datos Personales y Garantía de los Derechos Digitales:</p>
    <table><tr><th colspan="2">INFORMACIÓN BÁSICA SOBRE EL TRATAMIENTO DE DATOS</th></tr>
      <tr><td class="k">Responsable del tratamiento</td><td>ASSOCIACIÓ LOGOS – PROJECTES SOCIALS · NIF G55725436<br>Carrer de la Pau del Protectorat, 14 – 43004 Tarragona<br>Teléfono: 630 46 15 60<br>Dirección de correo electrónico: info@logostgn.cat</td></tr>
      <tr><td class="k">Contacto de protección de datos</td><td>info@logostgn.cat</td></tr>
      <tr><td class="k">Finalidad del tratamiento</td><td>Gestión de la participación en el proyecto Raíces: Reconexión Familiar cofinanciado por el Programa FSE+ de Inclusión Social, Garantía Infantil y lucha contra la pobreza, así como su seguimiento, gestión financiera, verificación y auditoría de las operaciones cofinanciadas por el Fondo Social Europeo Plus.</td></tr>
      <tr><td class="k">Legitimación del tratamiento</td><td>El artículo 6.1 letras c) y e) del Reglamento 2016/679 del Parlamento Europeo y del Consejo, en cumplimiento de las obligaciones legales derivadas los artículos 8 y 72 del Reglamento (UE) 2021/1060 y en ejercicio de poderes públicos.</td></tr>
      <tr><td class="k">Destinatarios de cesiones</td><td>Los datos serán cedidos a la UAFSE Unidad Administradora del Fondo Social Europeo (Autoridad de Gestión y Autoridad de Certificación), Ministerio de Derechos Sociales, Consumo y Agenda 2030, Comisión Europea, Autoridad de Auditoría del FSE+, Tribunal de Cuentas Europeo y Nacional, empresas adjudicatarias contratadas por Hogar SI, otros organismos públicos, y a otros Organismos de control interno o externo de la Administración Autonómica, Estatal o de la Unión Europea.</td></tr>
      <tr><td class="k">Procedencia de los datos y tipología de datos</td><td>Los datos proceden de los aportados por el propio interesado.<br>Los datos objeto de tratamiento son: datos personales y de categorías especiales de datos personales (art. 9, Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo).</td></tr>
      <tr><td class="k">Derechos de las personas interesadas</td><td>Los interesados tienen derechos de acceso, rectificación, supresión, limitación del tratamiento y portabilidad de datos, oposición y decisiones individuales automatizadas, en los términos previstos en los artículos 15 a 23 del Reglamento (UE) 2016/679.<br>Puede ejercer estos derechos a través de los siguientes medios:<br><span class="box">✓</span>Por correo electrónico info@logostgn.cat<br><span class="box">✓</span>Presencialmente, en Carrer de la Pau del Protectorat, 14 – 43004 Tarragona.<br><span class="box">✓</span>Asimismo, tiene derecho a reclamar ante la Agencia Española de Protección de Datos: C/ Jorge Juan, 6, 28001 MADRID. https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos</td></tr></table>
    <h2 class="salto">DATOS DE LAS PERSONAS PARTICIPANTES</h2>
    <table>${[0, 1, 2].map(men).join('')}</table>
    <table>${[0, 1].map(adu).join('')}</table>
    <p>Con la firma del presente documento manifiesto haber sido informado/a sobre el tratamiento y cesión de mis datos y mis derechos al respecto y estoy conforme con los mismo así como con la participación en el proyecto de las personas arriba indicadas, incluidos las personas menores de edad.</p>
    <p>He leído y comprendido la información anterior. He podido preguntar y aclarar todas mis dudas. Por eso he tomado consciente y libremente la decisión de autorizarla. También sé que puedo retirar mi consentimiento cuando lo estime oportuno.</p>
    <p><i>Cumplimentar sólo en caso de no poder recabar la firma del segundo responsable legal:</i><br>Por último, DECLARO RESPONSABLEMENTE, (indicar según corresponda):</p>
    <table>${RA_DECL.map(d => `<tr><td style="width:22px;"><span class="box">${f.consentimiento_declaracion === d ? '✓' : ''}</span></td><td>${escAttr(d)}</td></tr>`).join('')}</table>
    <p>En ${x(f.consentimiento_lugar || 'Tarragona')}, a ${f.consentimiento_fecha ? raFecha(f.consentimiento_fecha) : '____ de ________________ de 202__'}</p>
    <div class="firma"><div>Consentimiento de los representantes legales:<br>${firmaDe('a1') || '<br>'}Firma representante legal 1</div><div><br>${firmaDe('a2') || '<br>'}Firma representante legal 2</div></div>
    <div class="firma"><div>Asentimiento de las personas menores de edad (proporcional a la edad):</div></div>
    <div class="pie">Associació Logos – Projectes Socials · NIF G55725436 · Carrer de la Pau del Protectorat, 14 · 43004 Tarragona · info@logostgn.cat · Expediente ${x(f.codigo)}</div>`);
}

// ← 08-intranet.js
async function raFirmasCargar(famId){
  try { const r = await sb.from('raices_firmas').select('firmante, firma, firmado_en, declaracion').eq('familia_id', famId).eq('estado', 'firmada').order('firmado_en'); return r.error ? [] : (r.data || []); } catch(e){ return []; }
}

// ← 08-intranet.js
async function raFirmasPintar(famId){
  const host = document.getElementById('ra-firmas-' + famId); if(!host) return;
  const f = __ra.familias.find(x => x.id === famId) || {}, L = await raFirmasCargar(famId);
  if(!L.length){ host.innerHTML = ''; return; }
  host.innerHTML = L.map(x => { const p = (f.adultos || [])[x.firmante === 'a2' ? 1 : 0] || {};
    return `<div class="ra-firma"><img src="${escAttr(x.firma)}" alt=""><div><b>📱 ${escAttr(raNombre(p) || x.firmante)}</b><small>${acL('Firmado en el móvil', 'Signat al mòbil')} · ${new Date(x.firmado_en).toLocaleString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { dateStyle: 'short', timeStyle: 'short' })}</small></div></div>`; }).join('');
}

// ← 08-intranet.js
function raFirmaMovilAbrir(famId){
  const f = __ra.familias.find(x => x.id === famId); if(!f) return;
  const ad = (f.adultos || []).map((p, i) => ({ k: 'a' + (i + 1), n: raNombre(p) })).filter(x => x.n);
  if(!ad.length){ alert(acL('Falta el nombre de la persona adulta.', 'Falta el nom de la persona adulta.')); return; }
  if(ad.length === 1) return raFirmaMovilQr(famId, ad[0]);
  let ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ra-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja ra-modal"><h3 style="margin-top:0;">📱 ${acL('¿Quién va a firmar?', 'Qui signarà?')}</h3>
    <p class="subtle">${acL('Cada persona adulta firma en su móvil. Si firman las dos, haz un QR para cada una.', 'Cada persona adulta signa al seu mòbil. Si signen les dues, fes un QR per a cadascuna.')}</p>
    <div class="ra-fila" style="flex-direction:column;align-items:stretch;">${ad.map(x => `<button class="m4-btn m4-btn-pri" onclick="raFirmaMovilQr('${famId}',{k:'${x.k}',n:${JSON.stringify(x.n).replace(/"/g, '&quot;')}})">🧑 ${escAttr(x.n)}</button>`).join('')}</div>
    <button class="link-btn" style="display:block;margin:12px auto 0;" onclick="document.getElementById('ra-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div>`;
  document.body.appendChild(ov);
}

// ← 08-intranet.js
async function raFirmaMovilQr(famId, quien){
  const esCA = LANG_I === 'ca';
  if(typeof qrcode === 'undefined'){ alert(acL('No se ha podido cargar el generador de QR. Recarga la página.', 'No s\'ha pogut carregar el generador de QR. Recarrega la pàgina.')); return; }
  const b = new Uint8Array(24); crypto.getRandomValues(b); const token = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  const r = await sb.from('raices_firmas').insert({ token, familia_id: famId, firmante: quien.k, idioma: esCA ? 'ca' : 'es', creado_por_email: String(CURRENT_USER.email).toLowerCase() }).select('id');
  if(r.error){ alert(/raices_firmas|schema cache|does not exist/i.test(r.error.message || '') ? acL('Para firmar en el móvil falta ejecutar el SQL-87 en Supabase.', 'Per signar al mòbil cal executar l\'SQL-87 a Supabase.') : r.error.message); return; }
  const id = (Array.isArray(r.data) ? r.data[0] : r.data || {}).id;
  const url = (typeof acompUrl === 'function' ? acompUrl() : 'https://acompanya.logostgn.cat').replace(/[?#].*$/, '').replace(/\/?$/, '/') + '?raices=' + token;
  let ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ra-ov'; ov.className = 'ap-qr-ov';
  ov.innerHTML = `<div class="ap-qr-card"><button type="button" class="link-btn ap-qr-x" onclick="raFirmaMovilCerrar()">✕</button>
    <h3>📱 ${acL('Autorización de Raíces', 'Autorització de Raíces')} · ${escAttr(quien.n)}</h3>
    <p class="subtle" style="margin:0 0 10px;">${acL('Que abra la cámara del móvil y apunte al QR. Leerá la autorización y firmará con el dedo. No necesita cuenta.', 'Que obri la càmera del mòbil i apunti al QR. Llegirà l\'autorització i signarà amb el dit. No cal compte.')}</p>
    <div class="ap-qr-img">${qrSvgDe(url, 7)}</div>
    <p class="ap-qr-url">${escAttr(url.replace(/^https:\/\//, ''))}</p>
    <div class="ap-qr-est" id="ra-qr-est">⏳ ${acL('Esperando la firma…', 'Esperant la signatura…')} <small id="ra-qr-t"></small></div>
    <p class="subtle" style="font-size:12px;margin:8px 0 0;">${acL('El QR sirve una sola vez y caduca en 1 hora.', 'El QR serveix una sola vegada i caduca en 1 hora.')}</p></div>`;
  document.body.appendChild(ov);
  const fin = Date.now() + QR_FIRMA_MIN * 60000;
  window.__raQr = { id, timer: setInterval(async () => {
    const q = window.__raQr; if(!q) return;
    const t = document.getElementById('ra-qr-t'); if(t) t.textContent = '· ' + Math.max(0, Math.round((fin - Date.now()) / 60000)) + ' min';
    if(Date.now() > fin){ const e = document.getElementById('ra-qr-est'); if(e) e.innerHTML = '⌛ ' + acL('El QR ha caducado. Cierra y vuelve a generarlo.', 'El QR ha caducat. Tanca i torna a generar-lo.'); clearInterval(q.timer); return; }
    const { data } = await sb.from('raices_firmas').select('estado').eq('id', q.id).maybeSingle();
    if(data && data.estado === 'firmada'){
      clearInterval(q.timer); window.__raQr = null;
      const e = document.getElementById('ra-qr-est'); if(e) e.innerHTML = '✅ ' + acL('¡Firmado! La autorización ya consta en la ficha.', 'Signat! L\'autorització ja consta a la fitxa.');
      setTimeout(() => { const o = document.getElementById('ra-ov'); if(o) o.remove(); renderRaices('familia', famId); }, 1500);
    }
  }, 2500) };
}

// ← 08-intranet.js
function raFirmaMovilCerrar(){
  const q = window.__raQr;
  if(q){ clearInterval(q.timer); try { sb.from('raices_firmas').update({ estado: 'cancelada' }).eq('id', q.id).then(() => {}, () => {}); } catch(e){} window.__raQr = null; }
  const o = document.getElementById('ra-ov'); if(o) o.remove();
}

// ← 08-intranet.js
function raBajaForm(id){
  let ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ra-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja ra-modal"><h3 style="margin-top:0;">🚪 ${acL('Salida de la operación', 'Sortida de l\'operació')}</h3>
    <div class="field"><label>${acL('Fecha de salida', 'Data de sortida')}</label><input type="date" id="rab-fecha" value="${isoLocal()}"></div>
    <div class="field"><label>${acL('Motivo de la baja', 'Motiu de la baixa')}</label><div class="ra-tipos">${RA_MOTIVOS.map((m, i) => `<label class="ra-tipo"><input type="radio" name="rab-mot" value="${escAttr(m)}" ${i === 3 ? 'checked' : ''}> ${escAttr(m)}</label>`).join('')}</div></div>
    <div class="field"><label>${acL('Descripción de hechos que motivan la baja', 'Descripció dels fets que motiven la baixa')}</label><textarea id="rab-hechos" rows="3"></textarea></div>
    <p class="subtle" style="font-size:12.5px;">💡 ${acL('Antes de la baja, haz la evaluación final.', 'Abans de la baixa, fes l\'avaluació final.')}</p>
    <div class="ra-fila"><button class="primary-btn" style="margin:0;" onclick="raBajaGuardar('${id}')">💾 ${acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="document.getElementById('ra-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  document.body.appendChild(ov);
}

// ← 08-intranet.js
async function raBajaGuardar(id){
  const { error } = await sb.from('raices_familias').update({ estado: 'baja', fecha_salida: (document.getElementById('rab-fecha') || {}).value || isoLocal(), motivo_baja: (document.querySelector('input[name="rab-mot"]:checked') || {}).value || null, hechos_baja: ((document.getElementById('rab-hechos') || {}).value || '').trim() || null }).eq('id', id);
  if(error){ alert(error.message); return; }
  const ov = document.getElementById('ra-ov'); if(ov) ov.remove();
  renderRaices('familia', id);
}

// ← 08-intranet.js
async function raReactivar(id){
  const { error } = await sb.from('raices_familias').update({ estado: 'activa', fecha_salida: null }).eq('id', id);
  if(error){ alert(error.message); return; }
  renderRaices('familia', id);
}

// ← 08-intranet.js
function raSujetos(b, f){
  if(b.quien === 'familia') return [{ k: 'fam', n: acL('Familia (consensuada)', 'Família (consensuada)') }];
  return raPersonas(f).filter(p => p.tipo === (b.quien === 'adultos' ? 'adulto' : 'menor'));
}

// ← 08-intranet.js
function raValSel(name, val){
  const ops = ['', '1', '2', '3', '4', '5', 'NS', 'NP'];
  return `<select class="ra-v" data-k="${name}" onchange="raPuntuar()">${ops.map(o => `<option value="${o}" ${String(val || '') === o ? 'selected' : ''}>${o || '·'}</option>`).join('')}</select>`;
}

// ← 08-intranet.js
function raEvaluacionHtml(f){
  if(!f) return '';
  const ev = __ra.evals[f.id] || {}, R = ev.respuestas || {}, P = ev.plan || {}, Q = ev.cualitativas || {}, O = ev.observaciones || {}, X = ev.proxy || {};
  const ses = __ra.sesiones.filter(s => s.familia_id === f.id);
  const recibidas = RA_TIPOS.filter(t => t[0] !== 'otra').map(t => { const ss = ses.filter(s => s.tipo === t[0]); return `<tr><td>${ss.length ? '☑' : '☐'} ${t[1]} ${escAttr(t[2].toUpperCase())}</td><td>${ss.map(s => raFecha(s.fecha).slice(0, 5)).join(', ') || '—'}</td><td>${ss.length ? ss.length + ' ' + acL('sesión(es)', 'sessió(ns)') : ''}</td></tr>`; }).join('');
  const bloque = b => {
    const suj = raSujetos(b, f);
    if(!suj.length) return `<div class="panel-card"><h3>${escAttr(b.t)}</h3><div class="empty-note">${acL('No aplica: no hay personas de este grupo en la familia.', 'No s\'aplica: no hi ha persones d\'aquest grup a la família.')}</div></div>`;
    return `<div class="panel-card ra-bloque"><h3>${escAttr(b.t)}</h3><p class="subtle" style="font-size:12.5px;">${escAttr(b.ayuda)}</p>
      <div class="ra-tabla-w"><table class="ra-tabla"><thead><tr><th rowspan="2">${acL('Afirmación', 'Afirmació')}</th>${suj.map(s => `<th colspan="2">${escAttr(s.n)}${b.id === 'me' ? `<br><label class="ra-proxy"><input type="checkbox" data-proxy="${s.k}" ${X[s.k] ? 'checked' : ''}> proxy</label>` : ''}</th>`).join('')}</tr>
        <tr>${suj.map(() => `<th>${acL('Antes', 'Abans')}</th><th>${acL('Tras', 'Després')}</th>`).join('')}</tr></thead>
        <tbody>${b.items.map((it, i) => `<tr><td>${i + 1}. ${escAttr(it)}</td>${suj.map(s => { const k = `${b.id}.${s.k}.${i + 1}`, r = R[k] || {}; return `<td>${raValSel(k + '.a', r.a)}</td><td>${raValSel(k + '.t', r.t)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="field"><label>${acL('Observación breve', 'Observació breu')}</label><textarea data-obs="${b.id}" rows="2">${escAttr(O[b.id] || '')}</textarea></div></div>`;
  };
  return `<div class="ra-fila" style="margin-bottom:10px;"><button class="link-btn" onclick="renderRaices('familia','${f.id}')">← ${acL('Volver a la familia', 'Tornar a la família')} ${escAttr(f.codigo)}</button></div>
  <div class="panel-card ra-ev-cab"><h3 style="margin:0;">📈 ${acL('Evaluación', 'Avaluació')} · ${acL('Familia', 'Família')} ${escAttr(raFamNombre(f))} <span class="ra-cod">${escAttr(f.codigo)}</span></h3>
    <p class="subtle">${acL('Cada afirmación se valora «ANTES DE RAÍCES» (al entrar, o de forma retrospectiva) y «TRAS RAÍCES» (al salir). Escala: 1 Nada · 2 Poco · 3 Algo · 4 Bastante · 5 Mucho · NS No sabe · NP No procede. No sugerir que ha habido mejora.', 'Cada afirmació es valora «ABANS DE RAÍCES» (en entrar, o de manera retrospectiva) i «DESPRÉS DE RAÍCES» (en sortir). Escala: 1 Gens · 2 Poc · 3 Una mica · 4 Bastant · 5 Molt · NS No ho sap · NP No escau.')}</p>
    ${raGuionHtml()}
    <div class="ra-g3"><div class="field"><label>${acL('Fecha de evaluación inicial', 'Data d\'avaluació inicial')}</label><input type="date" id="rae-fi" value="${escAttr(ev.fecha_inicial || '')}"></div>
      <div class="field"><label>${acL('Fecha de evaluación final', 'Data d\'avaluació final')}</label><input type="date" id="rae-ff" value="${escAttr(ev.fecha_final || '')}"></div>
      <div class="field"><label>&nbsp;</label><div class="ra-fila"><button class="primary-btn" style="margin:0;" onclick="raEvaluacionGuardar('${f.id}')">💾 ${acL('Guardar', 'Desar')}</button><button class="m4-btn" onclick="raEvaluacionImprimir('${f.id}')">🖨️ ${acL('Imprimir', 'Imprimir')}</button></div></div></div></div>
  <div class="panel-card"><h3>${acL('Evaluación de consecución del Plan de intervención', 'Avaluació de consecució del Pla d\'intervenció')}</h3>
    ${RA_PLAN.map((a, i) => { const p = P[i + 1] || {}; return `<div class="ra-plan"><b>${i + 1}. ${escAttr(a.toUpperCase())}</b>
      <div class="ra-plan-g"><div class="field"><label>${acL('Definición del objetivo', 'Definició de l\'objectiu')}</label><textarea data-plan="${i + 1}.objetivo" rows="2">${escAttr(p.objetivo || '')}</textarea></div>
      <div class="field"><label>${acL('Alcance de las necesidades', 'Abast de les necessitats')}</label><div class="ra-tipos">${['SI', 'NO', 'PARCIALMENTE'].map(g => `<label class="ra-tipo"><input type="radio" name="rae-g${i + 1}" value="${g}" ${p.grado === g ? 'checked' : ''}> ${g}</label>`).join('')}</div>
      <input data-plan="${i + 1}.obs" placeholder="${acL('Observaciones', 'Observacions')}" value="${escAttr(p.obs || '')}"></div></div></div>`; }).join('')}</div>
  <div class="panel-card"><h3>${acL('Actuaciones recibidas durante la participación', 'Actuacions rebudes durant la participació')}</h3><p class="subtle" style="font-size:12.5px;">${acL('Se rellena solo con las fichas de presencia y actuación.', 'S\'omple sol amb les fitxes de presència i actuació.')}</p>
    <div class="ra-tabla-w"><table class="ra-tabla"><thead><tr><th>${acL('Actuaciones', 'Actuacions')}</th><th>${acL('Fecha/s', 'Data/es')}</th><th>${acL('Observaciones', 'Observacions')}</th></tr></thead><tbody>${recibidas}</tbody></table></div></div>
  ${RA_BLOQUES.map(bloque).join('')}
  <div class="panel-card"><h3>5. ${acL('Valoración cualitativa global y cierre', 'Valoració qualitativa global i tancament')}</h3>${RA_CUALI.map((q, i) => `<div class="field"><label>${i + 1}. ${escAttr(q)}</label><textarea data-cuali="${i + 1}" rows="2">${escAttr(Q[i + 1] || '')}</textarea></div>`).join('')}</div>
  <div class="panel-card"><h3>📊 ${acL('Hoja de puntuación y registro profesional', 'Full de puntuació i registre professional')} <small class="subtle">(${acL('uso interno, se calcula solo', 'ús intern, es calcula sol')})</small></h3><div id="rae-punt"></div>
    <p class="subtle" style="font-size:12px;">${acL('Media de los ítems válidos de cada módulo. Si en un bloque faltan más de dos respuestas, no computa. Cambio = después − antes. Mejora relativa = (después − antes) / antes × 100: computa para el indicador si es igual o superior al 15 %. No se suman los módulos.', 'Mitjana dels ítems vàlids de cada mòdul. Si en un bloc falten més de dues respostes, no computa. Canvi = després − abans. Millora relativa = (després − abans) / abans × 100: computa per a l\'indicador si és igual o superior al 15 %.')}</p></div>
  <div class="panel-card"><h3>${acL('Valoración profesional final', 'Valoració professional final')}</h3><div class="ra-tipos" style="flex-direction:column;">${RA_VALOR.map(v => `<label class="ra-tipo"><input type="radio" name="rae-val" value="${escAttr(v)}" ${ev.valoracion === v ? 'checked' : ''}> ${escAttr(v)}</label>`).join('')}</div>
    <div class="field"><label>${acL('Actuación acordada / derivación', 'Actuació acordada / derivació')}</label><textarea id="rae-acu" rows="2">${escAttr(ev.actuacion_acordada || '')}</textarea></div>
    <button class="primary-btn" onclick="raEvaluacionGuardar('${f.id}')">💾 ${acL('Guardar la evaluación', 'Desar l\'avaluació')}</button></div>`;
}

// ← 08-intranet.js
function raGuionHtml(){
  const li = a => a.map(x => `<li>${x}</li>`).join('');
  return `<details class="ra-guion"><summary>🗒️ Guion de la entrevista · leer antes de empezar (máx. 30 min)</summary>
    <p><b>Finalidad.</b> Valorar el cambio percibido en bienestar emocional, cohesión familiar y capacidad para afrontar situaciones relacionadas con la exclusión social. Es una herramienta de evaluación del proyecto, no un instrumento diagnóstico.</p>
    <p><b>Comprobaciones antes de empezar</b></p><ul class="ra-check">${li(['La persona ha recibido la información y acepta participar.', 'Se garantiza un espacio suficientemente privado.', 'Se ha explicado que puede detener la entrevista o no responder.'])}</ul>
    <p><b>Guion de apertura</b> (leer en voz alta):<br><i>«Queremos conocer cómo se encuentra usted y su familia antes de comenzar / al finalizar su participación en Raíces. No hay respuestas correctas o incorrectas. Le preguntaré primero por cómo están ahora y después por cómo recuerda que estaban justo antes de comenzar. Sus respuestas se utilizarán para evaluar y mejorar el proyecto. Puede no responder cualquier pregunta.»</i></p>
    <p><b>Ruta y tiempos orientativos:</b> 1. Apertura (3 min) · 2. Bienestar emocional de las personas adultas (5 min) · 3. Bienestar de la persona menor (5 min, omitir si no hay menores) · 4. Cohesión y funcionamiento familiar (7 min) · 5. Inclusión social y afrontamiento (7 min) · 6. Valoración global y cierre (3 min).</p>
    <p><b>Criterios de aplicación</b></p><ul>${li(['Cada afirmación se pregunta en dos momentos: «ANTES DE RAÍCES» (al entrar) y «TRAS RAÍCES» (al salir). Si no se pudo tomar el dato inicial, se pregunta de forma retrospectiva: «en el momento de entrada en el proyecto, ¿cómo se hubiera identificado…?».', 'Evite sugerir que necesariamente ha existido mejora.', 'Si la persona no comprende una pregunta, repítala de forma neutral, sin interpretar ni poner ejemplos dirigidos.', 'Marque «NS» si no sabe o no desea responder y «NP» si no procede.', 'Bienestar adulto: individual y en privado, sin otras personas participantes delante.', 'Menores de 13 años: responde una persona adulta (marcar «proxy»). De 13 a 17: responde el/la adolescente, en privado.', 'Inclusión y cohesión: respuesta consensuada de las personas adultas; si no hay acuerdo, anotar las valoraciones por separado en «Observación».', 'Las preguntas no son diagnóstico clínico ni cálculo del indicador AROPE. Si aparece una situación de riesgo o desprotección, aplique el protocolo profesional correspondiente.'])}</ul>
    <p><b>Guion de cierre:</b><br><i>«Gracias por compartir su valoración. Sus respuestas ayudarán a conocer los resultados y mejorar el proyecto. Si alguna cuestión tratada requiere apoyo o seguimiento, la trasladaremos siguiendo el procedimiento correspondiente.»</i></p>
    <p class="subtle" style="font-size:12px;margin:0;">La hoja de puntuación es de uso interno: no la rellenes delante de la persona si pudiera condicionar la entrevista.</p></details>`;
}

// ← 08-intranet.js
const RA_ESCALA = [['1', 'Nada', 'No describe la situación'], ['2', 'Poco', 'La describe en pequeña medida'], ['3', 'Algo', 'La describe parcialmente'], ['4', 'Bastante', 'La describe claramente'], ['5', 'Mucho', 'La describe por completo']];

// ← 08-intranet.js
let __raEnt = null;

// ← 08-intranet.js
function raEntAbrir(famId){
  const f = __ra.familias.find(x => x.id === famId); if(!f) return;
  const pasos = [{ tipo: 'inicio' }];
  RA_BLOQUES.forEach(b => raSujetos(b, f).forEach(su => b.items.forEach((it, i) => pasos.push({ tipo: 'item', b, su, i, it, k: `${b.id}.${su.k}.${i + 1}` }))));
  pasos.push({ tipo: 'fin' });
  __raEnt = { famId, pasos, n: 0, momento: (__raEnt && __raEnt.famId === famId && __raEnt.momento) || 'ambos' };
  let ov = document.getElementById('ra-ent'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ra-ent'; ov.className = 'ra-ent-ov';
  document.body.appendChild(ov);
  document.addEventListener('keydown', raEntTecla);
  raEntPintar();
}

// ← 08-intranet.js
function raEntCerrar(){ const ov = document.getElementById('ra-ent'); if(ov) ov.remove(); document.removeEventListener('keydown', raEntTecla); try { raPuntuar(); } catch(e){} }

// ← 08-intranet.js
function raEntTecla(e){
  if(!document.getElementById('ra-ent')) return;
  if(e.key === 'Escape') raEntCerrar();
  else if(e.key === 'ArrowRight') raEntIr(1); else if(e.key === 'ArrowLeft') raEntIr(-1);
}

// ← 08-intranet.js
const raEntSel = k => document.querySelector(`select.ra-v[data-k="${k}"]`);

// ← 08-intranet.js
function raEntVal(k){ const s = raEntSel(k); return s ? s.value : ''; }

// ← 08-intranet.js
function raEntPoner(k, v){
  const s = raEntSel(k); if(!s) return;
  s.value = (s.value === v) ? '' : v;   // tocar otra vez el mismo botón lo quita
  try { raPuntuar(); } catch(e){}
  const p = __raEnt.pasos[__raEnt.n];
  const lados = __raEnt.momento === 'ambos' ? ['a', 't'] : [__raEnt.momento];
  const completo = p && p.tipo === 'item' && lados.every(m => raEntVal(`${p.k}.${m}`));
  raEntPintar();
  if(completo && s.value) setTimeout(() => { if(__raEnt && __raEnt.pasos[__raEnt.n] === p) raEntIr(1); }, 380);   // con la pantalla completa, pasa sola a la siguiente
}

// ← 08-intranet.js
function raEntIr(d){ if(!__raEnt) return; __raEnt.n = Math.max(0, Math.min(__raEnt.pasos.length - 1, __raEnt.n + d)); raEntPintar(); }

// ← 08-intranet.js
function raEntReset(){ const p = __raEnt.pasos[__raEnt.n]; if(!p || p.tipo !== 'item') return; ['a', 't'].forEach(m => { const s = raEntSel(`${p.k}.${m}`); if(s) s.value = ''; }); try { raPuntuar(); } catch(e){} raEntPintar(); }

// ← 08-intranet.js
function raEntMomento(m){ __raEnt.momento = m; raEntPintar(); }

// ← 08-intranet.js
function raEntProxy(k, on){ const c = document.querySelector(`[data-proxy="${k}"]`); if(c) c.checked = on; }

// ← 08-intranet.js
function raEntFila(p, m){
  const v = raEntVal(`${p.k}.${m}`);
  const tit = m === 'a' ? acL('ANTES DE RAÍCES', 'ABANS DE RAÍCES') : acL('TRAS RAÍCES', 'DESPRÉS DE RAÍCES');
  const sub = m === 'a' ? acL('Cómo estaba justo antes de empezar', 'Com estava just abans de començar') : acL('Cómo está ahora', 'Com està ara');
  return `<div class="ra-ent-mom ${m === 'a' ? 'ante' : 'tras'}"><div class="ra-ent-mom-t"><b>${tit}</b><small>${sub}</small></div>
    <div class="ra-ent-btns">${RA_ESCALA.map(([n, t, d]) => `<button class="ra-ent-b e${n}${v === n ? ' on' : ''}" title="${escAttr(d)}" onclick="raEntPoner('${p.k}.${m}','${n}')"><b>${n}</b><span>${t}</span></button>`).join('')}</div>
    <div class="ra-ent-otros">${[['NS', acL('No está seguro/a', 'No n\'està segur/a')], ['NP', acL('No procede', 'No escau')]].map(([n, t]) => `<button class="ra-ent-o${v === n ? ' on' : ''}" onclick="raEntPoner('${p.k}.${m}','${n}')">${n} · ${t}</button>`).join('')}</div></div>`;
}

// ← 08-intranet.js
function raEntPintar(){
  const ov = document.getElementById('ra-ent'); if(!ov || !__raEnt) return;
  const E = __raEnt, p = E.pasos[E.n], f = __ra.familias.find(x => x.id === E.famId) || {};
  const items = E.pasos.filter(x => x.tipo === 'item'), lados = E.momento === 'ambos' ? ['t', 'a'] : [E.momento];   // retrospectiva: primero «ahora», después «antes» (como dice el guion)
  const hechos = items.filter(x => lados.every(m => raEntVal(`${x.k}.${m}`))).length;
  const pct = items.length ? Math.round(hechos / items.length * 100) : 0;
  let cuerpo = '';
  if(p.tipo === 'inicio'){
    cuerpo = `<div class="ra-ent-card ra-ent-intro"><h2>🎙️ ${acL('Entrevista de evaluación', 'Entrevista d\'avaluació')}</h2>
      <p class="subtle">${acL('Familia', 'Família')} ${escAttr(raFamNombre(f))} · <span class="ra-cod">${escAttr(f.codigo || '')}</span> · ${items.length} ${acL('afirmaciones', 'afirmacions')}</p>
      <h4>${acL('¿Qué momento vas a registrar?', 'Quin moment registraràs?')}</h4>
      <div class="ra-ent-momsel">${[['a', '🟦 ' + acL('Entrada (ANTES)', 'Entrada (ABANS)'), acL('Al empezar en Raíces', 'En començar a Raíces')], ['t', '🟧 ' + acL('Salida (TRAS)', 'Sortida (DESPRÉS)'), acL('Al terminar, si ya hay datos de entrada', 'En acabar, si ja hi ha dades d\'entrada')], ['ambos', '🔁 ' + acL('Los dos (retrospectiva)', 'Els dos (retrospectiva)'), acL('Al salir: «ahora» y «justo antes de empezar»', 'En sortir: «ara» i «just abans de començar»')]].map(([k, t, d]) => `<button class="${E.momento === k ? 'on' : ''}" onclick="raEntMomento('${k}')"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
      <div class="ra-ent-guion"><b>${acL('Comprueba antes', 'Comprova abans')}:</b> ${acL('ha recibido la información y acepta · espacio privado · sabe que puede parar o no responder.', 'ha rebut la informació i accepta · espai privat · sap que pot aturar-se o no respondre.')}<br><br>
        <b>${acL('Lee en voz alta', 'Llegeix en veu alta')}:</b> <i>«Queremos conocer cómo se encuentra usted y su familia antes de comenzar / al finalizar su participación en Raíces. No hay respuestas correctas o incorrectas. Le preguntaré primero por cómo están ahora y después por cómo recuerda que estaban justo antes de comenzar. Sus respuestas se utilizarán para evaluar y mejorar el proyecto. Puede no responder cualquier pregunta.»</i></div>
      <button class="ra-ent-empezar" onclick="raEntIr(1)">${hechos ? acL('Continuar', 'Continuar') : acL('Empezar', 'Començar')} ›</button></div>`;
  } else if(p.tipo === 'fin'){
    const faltan = items.filter(x => !lados.every(m => raEntVal(`${x.k}.${m}`))).length;
    cuerpo = `<div class="ra-ent-card ra-ent-intro"><h2>✅ ${acL('Fin de la entrevista', 'Fi de l\'entrevista')}</h2>
      <p>${faltan ? `⚠️ ${acL(`Quedan ${faltan} afirmaciones sin respuesta. Puedes volver con «Anterior» o dejarlas en blanco (si en un bloque faltan más de 2, ese bloque no computa).`, `Queden ${faltan} afirmacions sense resposta. Pots tornar amb «Anterior» o deixar-les en blanc (si en un bloc en falten més de 2, aquell bloc no computa).`)}` : acL('Todas las afirmaciones tienen respuesta.', 'Totes les afirmacions tenen resposta.')}</p>
      <div class="ra-ent-guion"><b>${acL('Lee en voz alta', 'Llegeix en veu alta')}:</b> <i>«Gracias por compartir su valoración. Sus respuestas ayudarán a conocer los resultados y mejorar el proyecto. Si alguna cuestión tratada requiere apoyo o seguimiento, la trasladaremos siguiendo el procedimiento correspondiente.»</i></div>
      <p class="subtle" style="font-size:12.5px;">${acL('Después, en la página, rellena las preguntas abiertas, el plan de intervención y la valoración profesional. La hoja de puntuación no se enseña a la persona.', 'Després, a la pàgina, omple les preguntes obertes, el pla d\'intervenció i la valoració professional. El full de puntuació no s\'ensenya a la persona.')}</p>
      <button class="ra-ent-empezar" onclick="raEntCerrar();raEvaluacionGuardar('${E.famId}')">💾 ${acL('Guardar y volver a la evaluación', 'Desar i tornar a l\'avaluació')}</button></div>`;
  } else {
    const b = p.b, X = (__ra.evals[E.famId] || {}).proxy || {};
    const proxyOn = !!(document.querySelector(`[data-proxy="${p.su.k}"]`) || {}).checked || (!document.querySelector(`[data-proxy="${p.su.k}"]`) && X[p.su.k]);
    cuerpo = `<div class="ra-ent-card">
      <div class="ra-ent-bloque">${escAttr(b.t)}</div>
      <div class="ra-ent-quien">👤 ${escAttr(p.su.n)}${b.id === 'me' ? ` <label class="ra-ent-proxy"><input type="checkbox" ${proxyOn ? 'checked' : ''} onchange="raEntProxy('${p.su.k}', this.checked)"> ${acL('responde una persona adulta (proxy)', 'respon una persona adulta (proxy)')}</label>` : ''}</div>
      ${p.i === 0 ? `<p class="ra-ent-ayuda">${escAttr(b.ayuda)}</p>` : ''}
      <div class="ra-ent-frase"><span>${p.i + 1}/${b.items.length}</span>${escAttr(p.it)}</div>
      ${lados.map(m => raEntFila(p, m)).join('')}</div>`;
  }
  ov.innerHTML = `<div class="ra-ent-caja">
    <div class="ra-ent-top"><span>🌳 Raíces · ${escAttr(f.codigo || '')}</span><button class="ra-ent-x" onclick="raEntCerrar()" aria-label="${acL('Cerrar', 'Tancar')}">✕</button></div>
    <div class="ra-ent-prog"><span>${acL('Progreso', 'Progrés')}</span><b>${hechos}/${items.length}</b><div class="ra-ent-barra"><i style="width:${pct}%"></i></div></div>
    ${cuerpo}
    <div class="ra-ent-pie"><button class="ra-ent-reset" onclick="raEntReset()" ${p.tipo === 'item' ? '' : 'disabled'}>Reset</button>
      <div><button class="ra-ent-nav" onclick="raEntIr(-1)" ${E.n === 0 ? 'disabled' : ''}>‹ ${acL('Anterior', 'Anterior')}</button><button class="ra-ent-nav" onclick="raEntIr(1)" ${E.n === E.pasos.length - 1 ? 'disabled' : ''}>${acL('Siguiente', 'Següent')} ›</button></div></div>
  </div>`;
}

// ← 08-intranet.js
function raEvalLeer(){
  const R = {};
  document.querySelectorAll('select.ra-v').forEach(s => { const k = s.dataset.k, i = k.lastIndexOf('.'), base = k.slice(0, i), m = k.slice(i + 1); if(!s.value) return; (R[base] = R[base] || {})[m] = s.value; });
  return R;
}

// ← 08-intranet.js
function raModulos(f, R){
  const mods = [];
  RA_BLOQUES.forEach(b => raSujetos(b, f).forEach(s => {
    const n = b.items.length, vals = m => b.items.map((_, i) => (R[`${b.id}.${s.k}.${i + 1}`] || {})[m]).map(v => /^[1-5]$/.test(v || '') ? Number(v) : null);
    const A = vals('a'), T = vals('t'), vA = A.filter(v => v != null), vT = T.filter(v => v != null);
    const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const comp = (n - vA.length) <= 2 && (n - vT.length) <= 2 && vA.length && vT.length;
    const ma = media(vA), mt = media(vT);
    const rel = comp && ma ? (mt - ma) / ma * 100 : null;
    const nom = { ad: 'Bienestar emocional · ', me: 'Bienestar emocional menor · ', inc: 'Inclusión social', coh: 'Cohesión familiar' }[b.id] + (b.quien === 'familia' ? '' : s.n);
    mods.push({ bloque: b.id, nom, ma, mt, comp: !!comp, cambio: comp ? mt - ma : null, rel, computa: !!(comp && rel != null && rel >= 15) });
  }));
  return mods;
}

// ← 08-intranet.js
function raPuntuar(){
  const host = document.getElementById('rae-punt'); if(!host) return;
  const f = __ra.familias.find(x => x.id === __ra.fam); if(!f) return;
  const mods = raModulos(f, raEvalLeer()), n = v => v == null ? '—' : v.toFixed(2).replace('.', ',');
  host.innerHTML = `<div class="ra-tabla-w"><table class="ra-tabla ra-punt"><thead><tr><th>${acL('Módulo', 'Mòdul')}</th><th>${acL('Media ANTES', 'Mitjana ABANS')}</th><th>${acL('Media DESPUÉS', 'Mitjana DESPRÉS')}</th><th>${acL('Cambio', 'Canvi')}</th><th>${acL('Mejora relativa', 'Millora relativa')}</th><th>${acL('Mejora (indicador)', 'Millora (indicador)')}</th></tr></thead>
    <tbody>${mods.map(m => `<tr><td>${escAttr(m.nom)}</td><td>${n(m.ma)}</td><td>${n(m.mt)}</td><td>${m.cambio == null ? '—' : (m.cambio > 0 ? '+' : '') + n(m.cambio)}</td><td>${m.rel == null ? '—' : (m.rel > 0 ? '+' : '') + m.rel.toFixed(1).replace('.', ',') + ' %'}</td>
      <td>${!m.comp ? `<span class="chip off">${acL('No computable', 'No computable')}</span>` : m.computa ? `<span class="chip good">✅ ${acL('Sí', 'Sí')}</span>` : `<span class="chip ${m.cambio > 0 ? 'gold' : 'bad'}">${m.cambio > 0 ? acL('Cambio positivo (< 15 %)', 'Canvi positiu (< 15 %)') : acL('No', 'No')}</span>`}</td></tr>`).join('')}</tbody></table></div>`;
}

// ← 08-intranet.js
async function raEvaluacionGuardar(famId){
  const plan = {}, cuali = {}, obs = {}, proxy = {};
  document.querySelectorAll('[data-plan]').forEach(el => { const [i, k] = el.dataset.plan.split('.'); (plan[i] = plan[i] || {})[k] = el.value.trim(); });
  RA_PLAN.forEach((_, i) => { const g = document.querySelector(`input[name="rae-g${i + 1}"]:checked`); if(g) (plan[i + 1] = plan[i + 1] || {}).grado = g.value; });
  document.querySelectorAll('[data-cuali]').forEach(el => { if(el.value.trim()) cuali[el.dataset.cuali] = el.value.trim(); });
  document.querySelectorAll('[data-obs]').forEach(el => { if(el.value.trim()) obs[el.dataset.obs] = el.value.trim(); });
  document.querySelectorAll('[data-proxy]').forEach(el => { if(el.checked) proxy[el.dataset.proxy] = true; });
  const fila = { familia_id: famId, fecha_inicial: (document.getElementById('rae-fi') || {}).value || null, fecha_final: (document.getElementById('rae-ff') || {}).value || null,
    respuestas: raEvalLeer(), plan, cualitativas: cuali, observaciones: obs, proxy,
    resultados: raModulos(__ra.familias.find(x => x.id === famId) || {}, raEvalLeer()).map(m => ({ bloque: m.bloque, comp: m.comp, ma: m.ma == null ? null : Math.round(m.ma * 100) / 100, mt: m.mt == null ? null : Math.round(m.mt * 100) / 100, rel: m.rel == null ? null : Math.round(m.rel * 10) / 10, computa: m.computa })),
    valoracion: (document.querySelector('input[name="rae-val"]:checked') || {}).value || null, actuacion_acordada: ((document.getElementById('rae-acu') || {}).value || '').trim() || null,
    actualizado_por_email: CURRENT_USER.email, actualizado_en: new Date().toISOString() };
  let { error } = await sb.from('raices_evaluaciones').upsert(fila, { onConflict: 'familia_id' });
  if(error && /resultados/.test(error.message || '')){ delete fila.resultados; ({ error } = await sb.from('raices_evaluaciones').upsert(fila, { onConflict: 'familia_id' })); }   // sin el SQL-86
  if(error){ alert(error.message); return; }
  try { sgLimpiar(); } catch(e){}
  __ra.evals[famId] = fila;
  try { m3Toast('✅ ' + acL('Evaluación guardada', 'Avaluació desada')); } catch(e){ alert(acL('Evaluación guardada', 'Avaluació desada')); }
}

// ← 08-intranet.js
function raEvaluacionImprimir(famId){
  const f = __ra.familias.find(x => x.id === famId); if(!f) return;
  const ev = Object.assign({}, __ra.evals[famId] || {}, { respuestas: raEvalLeer() }), R = ev.respuestas;
  const mods = raModulos(f, R), n = v => v == null ? '' : v.toFixed(2).replace('.', ',');
  const ses = __ra.sesiones.filter(s => s.familia_id === f.id);
  const pers = (t, arr) => arr.map((p, i) => `<tr><th colspan="4">DATOS DE ${t} ${i + 1}</th></tr><tr><td class="k">APELLIDOS</td><td>${escAttr(p.apellidos || '')}</td><td class="k">NOMBRE</td><td>${escAttr(p.nombre || '')}</td></tr><tr><td class="k">NIF</td><td colspan="3">${escAttr(p.nif || '')}</td></tr>`).join('');
  const bloque = b => { const suj = raSujetos(b, f); if(!suj.length) return '';
    return `<h2>${escAttr(b.t)}</h2><table><tr><th>Afirmación</th>${suj.map(s => `<th colspan="2">${escAttr(s.n)}${b.id === 'me' && (ev.proxy || {})[s.k] ? ' (proxy)' : ''}</th>`).join('')}</tr><tr><th></th>${suj.map(() => '<th>ANTES</th><th>TRAS</th>').join('')}</tr>
      ${b.items.map((it, i) => `<tr><td>${i + 1}. ${escAttr(it)}</td>${suj.map(s => { const r = R[`${b.id}.${s.k}.${i + 1}`] || {}; return `<td class="c">${escAttr(r.a || '')}</td><td class="c">${escAttr(r.t || '')}</td>`; }).join('')}</tr>`).join('')}</table>
      ${(ev.observaciones || {})[b.id] ? `<p><b>Observación:</b> ${escAttr(ev.observaciones[b.id])}</p>` : ''}`; };
  raImprimir('Evaluación final · ' + f.codigo, `${raCabPrint()}<h1>EVALUACIÓN FINAL</h1><p class="c"><b>Proyecto Raíces: Reconexión Familiar</b> · Expediente ${escAttr(f.codigo)}</p>
    <table>${pers('LA PERSONA PARTICIPANTE', f.adultos || [])}${pers('LA PERSONA MENOR DE EDAD', f.menores || [])}</table>
    <table><tr><td class="k">FECHA DE ENTRADA EN LA OPERACIÓN</td><td>${raFecha(f.fecha_entrada)}</td></tr><tr><td class="k">FECHA DE SALIDA DE LA OPERACIÓN</td><td>${f.fecha_salida ? raFecha(f.fecha_salida) : ''}</td></tr>
      <tr><td class="k">MOTIVO DE LA BAJA</td><td>${RA_MOTIVOS.map(m => `<span class="box">${f.motivo_baja === m ? '✓' : ''}</span>${escAttr(m)}`).join('<br>')}</td></tr><tr><td class="k">DESCRIPCIÓN DE HECHOS QUE MOTIVAN LA BAJA</td><td>${escAttr(f.hechos_baja || '')}</td></tr></table>
    <h2>1. Evaluación de consecución del Plan de intervención</h2><table><tr><th>PLAN DE INTERVENCIÓN</th><th>GRADO DE CONSECUCIÓN</th></tr>
      ${RA_PLAN.map((a, i) => { const p = (ev.plan || {})[i + 1] || {}; return `<tr><td><b>${i + 1}. ${escAttr(a.toUpperCase())}</b><br>Definición del objetivo: ${escAttr(p.objetivo || '')}</td><td>Alcance de las necesidades:<br>${['SI', 'NO', 'PARCIALMENTE'].map(g => `<span class="box">${p.grado === g ? '✓' : ''}</span>${g}`).join(' ')}<br>Observaciones: ${escAttr(p.obs || '')}</td></tr>`; }).join('')}</table>
    <h2>ACTUACIONES RECIBIDAS DURANTE LA PARTICIPACIÓN</h2><table><tr><th>ACTUACIONES</th><th>FECHA/S</th><th>OBSERVACIONES</th></tr>${RA_TIPOS.filter(t => t[0] !== 'otra').map(t => { const ss = ses.filter(s => s.tipo === t[0]); return `<tr><td><span class="box">${ss.length ? '✓' : ''}</span>${escAttr(t[2].toUpperCase())}</td><td>${ss.map(s => raFecha(s.fecha)).join(', ')}</td><td>${ss.length ? ss.length + ' sesión(es)' : ''}</td></tr>`; }).join('')}</table>
    <h2 class="salto">2. Entrevista de evaluación</h2><p>Fecha de evaluación inicial: ${ev.fecha_inicial ? raFecha(ev.fecha_inicial) : '________'} · Fecha de evaluación final: ${ev.fecha_final ? raFecha(ev.fecha_final) : '________'}</p><p><small>Escala: 1 Nada · 2 Poco · 3 Algo · 4 Bastante · 5 Mucho · NS No está seguro/a · NP No procede</small></p>
    ${RA_BLOQUES.map(bloque).join('')}
    <h2>5. Valoración cualitativa global y cierre</h2>${RA_CUALI.map((q, i) => `<p><b>${i + 1}. ${escAttr(q)}</b><br>${escAttr((ev.cualitativas || {})[i + 1] || '')}</p>`).join('')}
    <h2>Hoja de puntuación y registro profesional</h2><table><tr><th>Módulo</th><th>Media ANTES</th><th>Media DESPUÉS</th><th>Cambio (DESPUÉS − ANTES)</th><th>Mejora (Sí/No/No computable)</th></tr>
      ${mods.map(m => `<tr><td>${escAttr(m.nom)}</td><td class="c">${n(m.ma)}</td><td class="c">${n(m.mt)}</td><td class="c">${m.cambio == null ? '' : n(m.cambio)}${m.rel == null ? '' : ' (' + m.rel.toFixed(1).replace('.', ',') + ' %)'}</td><td class="c">${!m.comp ? 'No computable' : m.computa ? 'Sí' : (m.cambio > 0 ? 'No (cambio positivo < 15 %)' : 'No')}</td></tr>`).join('')}</table>
    <h2>Valoración profesional final</h2>${RA_VALOR.map(v => `<span class="box">${ev.valoracion === v ? '✓' : ''}</span>${escAttr(v)}`).join('<br>')}<p><b>Actuación acordada / derivación:</b> ${escAttr(ev.actuacion_acordada || '')}</p>
    <p>En Tarragona, a ${ev.fecha_final ? raFecha(ev.fecha_final) : '____ de ______________ de 202__'}</p>
    <div class="firma"><div>Profesional: ${escAttr(nombreTecnico(f.tecnico_email || ''))}</div><div>Persona/s usuaria/s adulta/s:</div></div><div class="firma"><div>Persona/s usuaria/s menor/es (si &gt; 13 años):</div></div>
    <div class="pie">Associació Logos – Projectes Socials · NIF G55725436 · Carrer de la Pau del Protectorat, 14 · 43004 Tarragona</div>`);
}

// ← 08-intranet.js
const evMomTit = m => acL(EV_MOM[m][0], EV_MOM[m][3]), evMomNom = m => acL(EV_MOM[m][1], EV_MOM[m][4]), evMomSub = m => acL(EV_MOM[m][2], EV_MOM[m][5]);

// ← 08-intranet.js
const EV_BLOQ_NOM = { ad: ['Bienestar emocional (personas adultas)', 'Benestar emocional (persones adultes)'], me: ['Bienestar emocional (menores)', 'Benestar emocional (menors)'], inc: ['Inclusión social y afrontamiento', 'Inclusió social i afrontament'], coh: ['Cohesión familiar', 'Cohesió familiar'] };

// ← 08-intranet.js
function evBloques(prog){ return RA_BLOQUES.map(b => Object.assign({}, b, { ayuda: String(b.ayuda || '').replace(/Raíces/g, prog || 'el programa') })); }

// ← 08-intranet.js
function evCuali(prog){ return RA_CUALI.map(q => q.replace(/el Proyecto Raíces/g, prog).replace(/Raíces/g, prog)); }

// ← 08-intranet.js
function evSujetos(b, ev){
  const s = ev.sujetos || {};
  if(b.quien === 'familia') return [{ k: 'fam', n: (s.menores || []).length || (s.adultos || []).length > 1 ? acL('Familia (consensuada)', 'Família (consensuada)') : ((s.adultos || [])[0] || {}).n || acL('Persona', 'Persona') }];
  return (b.quien === 'adultos' ? (s.adultos || []) : (s.menores || [])).filter(p => p && p.n);
}

// ← 08-intranet.js
function evBloquesActivos(ev){ const act = ev.bloques && ev.bloques.length ? ev.bloques : ['ad', 'me', 'inc', 'coh']; return evBloques(ev.programa).filter(b => act.includes(b.id) && evSujetos(b, ev).length); }

// ← 08-intranet.js
const evNum = v => /^[1-5]$/.test(String(v || '')) ? Number(v) : null;

// ← 08-intranet.js
function evModulos(ev){
  const R = ev.respuestas || {}, mods = [];
  evBloquesActivos(ev).forEach(b => evSujetos(b, ev).forEach(su => {
    const n = b.items.length, col = m => b.items.map((_, i) => evNum((R[`${b.id}.${su.k}.${i + 1}`] || {})[m])).filter(v => v != null);
    const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const A = col('a'), T = col('t'), S = col('s');
    const ok = a => a.length && (n - a.length) <= 2;
    const ma = ok(A) ? media(A) : null, mt = ok(T) ? media(T) : null, ms = ok(S) ? media(S) : null;
    const rel = (x, y) => x != null && y != null && x ? (y - x) / x * 100 : null;
    const relT = rel(ma, mt), relS = rel(ma, ms);
    mods.push({ bloque: b.id, nom: acL(EV_BLOQ_NOM[b.id][0], EV_BLOQ_NOM[b.id][1]) + (b.quien === 'familia' ? '' : ' · ' + su.n), ma, mt, ms,
      cambio: ma != null && mt != null ? mt - ma : null, relT, mejora: relT != null && relT >= 15,
      cambioS: ma != null && ms != null ? ms - ma : null, relS, mantiene: relS != null && relS >= 15 });
  }));
  return mods;
}

// ← 08-intranet.js
function evEstado(ev){
  const R = (ev && ev.respuestas) || {}, hay = m => Object.values(R).some(r => r && r[m]);
  const e = { a: hay('a'), t: hay('t'), s: hay('s') };
  e.tocaSeg = !e.s && e.t && ev.fecha_final && (Date.now() - new Date(ev.fecha_final + 'T00:00:00').getTime()) > EV_SEG_MESES * 30.4 * 86400000;
  return e;
}

// ← 08-intranet.js
function evChips(ev){
  if(!ev) return `<span class="chip off">${acL('Sin evaluar', 'Sense avaluar')}</span>`;
  const e = evEstado(ev), c = (on, t) => `<span class="chip ${on ? 'good' : 'off'}">${on ? '✓' : '○'} ${t}</span>`;
  return c(e.a, evMomNom('a')) + ' ' + c(e.t, evMomNom('t')) + ' ' + c(e.s, evMomNom('s')) + (e.tocaSeg ? ` <span class="chip gold">⏰ ${acL('Toca el seguimiento', 'Toca el seguiment')}</span>` : '');
}

// ← 08-intranet.js
async function evCargar(contexto, proyectoId){
  let q = sb.from('evaluaciones_impacto').select('*').eq('contexto', contexto).eq('anulada', false);
  if(proyectoId) q = q.eq('proyecto_id', String(proyectoId));
  const r = await q;
  __ev.sql = !(r.error && /evaluaciones_impacto|does not exist|schema cache/i.test(r.error.message || ''));
  const map = {}; (r.data || []).forEach(e => { map[e.clave] = e; });
  return map;
}

// ← 08-intranet.js
function evAvisoSql(){ return `<div class="info-box info-box-gold">${acL('Para guardar las evaluaciones falta ejecutar en Supabase el SQL-85 «evaluaciones-impacto».', 'Per desar les avaluacions cal executar a Supabase l\'SQL-85 «evaluaciones-impacto».')}</div>`; }

// ← 08-intranet.js
function evPanelHtml(evals, prog){
  const lista = Object.values(evals || {});
  const conA = lista.filter(e => evEstado(e).a).length, conT = lista.filter(e => evEstado(e).t).length, conS = lista.filter(e => evEstado(e).s).length;
  const porB = {};
  lista.forEach(e => evModulos(e).forEach(m => { const x = porB[m.bloque] = porB[m.bloque] || { n: 0, mej: 0, sumC: 0, nS: 0, mant: 0 };
    if(m.relT != null){ x.n++; x.sumC += m.cambio; if(m.mejora) x.mej++; }
    if(m.relS != null){ x.nS++; if(m.mantiene) x.mant++; } }));
  const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–';
  const tarjetas = ['ad', 'me', 'inc', 'coh'].filter(k => porB[k] && (porB[k].n || porB[k].nS)).map(k => { const x = porB[k];
    return `<div class="ev-imp-c"><div class="ev-imp-t">${acL(EV_BLOQ_NOM[k][0], EV_BLOQ_NOM[k][1])}</div>
      <div class="ev-imp-big">${pct(x.mej, x.n)}</div><div class="ev-imp-s">${acL('mejora ≥ 15 % al salir', 'millora ≥ 15 % en sortir')} · n = ${x.n}${x.n ? ` · ${acL('cambio medio', 'canvi mitjà')} ${(x.sumC / x.n > 0 ? '+' : '') + (x.sumC / x.n).toFixed(2).replace('.', ',')}` : ''}</div>
      <div class="ev-imp-bar"><i style="width:${x.n ? Math.round(x.mej / x.n * 100) : 0}%"></i></div>
      <div class="ev-imp-s">🔁 ${acL('Se mantiene en el seguimiento', 'Es manté en el seguiment')}: <b>${pct(x.mant, x.nS)}</b> · n = ${x.nS}</div></div>`; }).join('');
  return `<div class="ev-imp"><div class="ev-imp-h"><div><div class="ev-imp-sup">📈 ${acL('Impacto en las personas beneficiarias', 'Impacte en les persones beneficiàries')}</div><h3>${escAttr(prog)}</h3></div>
      <div class="ev-imp-kpis"><span><b>${lista.length}</b>${acL('evaluaciones', 'avaluacions')}</span><span><b>${conA}</b>${acL('con entrada', 'amb entrada')}</span><span><b>${conT}</b>${acL('con salida', 'amb sortida')}</span><span><b>${conS}</b>${acL('con seguimiento', 'amb seguiment')}</span></div></div>
    ${tarjetas ? `<div class="ev-imp-g">${tarjetas}</div>` : `<p class="subtle" style="margin:6px 0 0;">${acL('Las cifras aparecen cuando haya evaluaciones con entrada y salida.', 'Les xifres apareixen quan hi hagi avaluacions amb entrada i sortida.')}</p>`}
    <p class="ev-imp-nota">${acL('Mejora: la media al salir es al menos un 15 % más alta que al entrar. Se mantiene: en el seguimiento sigue al menos un 15 % por encima de la entrada. Con pocas personas, los porcentajes cambian mucho: mira siempre la n. Muestra cambio percibido, no demuestra causalidad.', 'Millora: la mitjana en sortir és almenys un 15 % més alta que en entrar. Es manté: en el seguiment continua almenys un 15 % per sobre de l\'entrada. Amb poques persones, els percentatges canvien molt: mira sempre la n. Mostra canvi percebut, no demostra causalitat.')}</p></div>`;
}

// ← 08-intranet.js
function evAbrir(clave){
  const base = (window.__evBases || {})[clave]; if(!base) return;
  const guardada = __ev.evals[clave];
  __ev.cur = JSON.parse(JSON.stringify(Object.assign({ respuestas: {}, proxy: {}, observaciones: {}, plan: {}, cualitativas: {} }, base, guardada ? { id: guardada.id, respuestas: guardada.respuestas || {}, proxy: guardada.proxy || {}, observaciones: guardada.observaciones || {}, plan: guardada.plan || {}, cualitativas: guardada.cualitativas || {},
    valoracion: guardada.valoracion, actuacion_acordada: guardada.actuacion_acordada, fecha_inicial: guardada.fecha_inicial, fecha_final: guardada.fecha_final, fecha_seguimiento: guardada.fecha_seguimiento,
    sujetos: guardada.sujetos || base.sujetos, bloques: guardada.bloques && guardada.bloques.length ? guardada.bloques : base.bloques, tecnico_email: guardada.tecnico_email, actuaciones: guardada.actuaciones || {} } : {})));
  let ov = document.getElementById('ev-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ev-ov'; ov.className = 'ev-ov'; document.body.appendChild(ov);
  evPintar();
}

// ← 08-intranet.js
function evCerrar(){ const ov = document.getElementById('ev-ov'); if(ov) ov.remove(); __ev.cur = null; }

// ← 08-intranet.js
function evSel(k, val){
  const ops = ['', '1', '2', '3', '4', '5', 'NS', 'NP'];
  return `<select class="ev-v" data-k="${k}" onchange="evSet('${k}', this.value)">${ops.map(o => `<option value="${o}" ${String(val || '') === o ? 'selected' : ''}>${o || '·'}</option>`).join('')}</select>`;
}

// ← 08-intranet.js
function evSet(k, v){ const i = k.lastIndexOf('.'), base = k.slice(0, i), m = k.slice(i + 1); const R = __ev.cur.respuestas; R[base] = R[base] || {}; if(v) R[base][m] = v; else delete R[base][m]; evPuntPintar(); }

// ← 08-intranet.js
function evLeerCampos(){
  const E = __ev.cur, ov = document.getElementById('ev-ov'); if(!E || !ov) return;
  const v = id => (ov.querySelector('#' + id) || {}).value;
  ['fecha_inicial', 'fecha_final', 'fecha_seguimiento'].forEach(c => { const x = v('ev-' + c); if(x !== undefined) E[c] = x || null; });
  ov.querySelectorAll('[data-evobs]').forEach(el => { E.observaciones[el.dataset.evobs] = el.value.trim(); });
  ov.querySelectorAll('[data-evcuali]').forEach(el => { E.cualitativas[el.dataset.evcuali] = el.value.trim(); });
  ov.querySelectorAll('[data-evplan]').forEach(el => { const [i, k] = el.dataset.evplan.split('.'); (E.plan[i] = E.plan[i] || {})[k] = el.value.trim(); });
  RA_PLAN.forEach((_, i) => { const g = ov.querySelector(`input[name="ev-g${i + 1}"]:checked`); if(g) (E.plan[i + 1] = E.plan[i + 1] || {}).grado = g.value; });
  ov.querySelectorAll('[data-evproxy]').forEach(el => { E.proxy[el.dataset.evproxy] = el.checked; });
  const val = ov.querySelector('input[name="ev-val"]:checked'); E.valoracion = val ? val.value : (E.valoracion || null);
  const acu = ov.querySelector('#ev-acu'); if(acu) E.actuacion_acordada = acu.value.trim() || null;
}

// ← 08-intranet.js
function evConfig(){
  evLeerCampos();
  const E = __ev.cur, ov = document.getElementById('ev-ov');
  E.bloques = [...ov.querySelectorAll('[data-evbloq]:checked')].map(x => x.dataset.evbloq);
  const nombres = sel => [...ov.querySelectorAll(sel)].map((x, i) => ({ k: x.dataset.k, n: x.value.trim() })).filter(p => p.n);
  E.sujetos = { adultos: nombres('[data-evadu]'), menores: nombres('[data-evmen]') };
  evPintar();
}

// ← 08-intranet.js
function evQuitarMenor(k){ evLeerCampos(); const E = __ev.cur; E.sujetos.menores = (E.sujetos.menores || []).filter(p => p.k !== k).map((p, i) => Object.assign(p, { n: acL('Menor', 'Menor') + ' ' + (i + 1) })); evPintar(); }

// ← 08-intranet.js
function evAnadirSujeto(tipo){
  evLeerCampos();
  const E = __ev.cur, l = E.sujetos[tipo === 'a' ? 'adultos' : 'menores'] = E.sujetos[tipo === 'a' ? 'adultos' : 'menores'] || [];
  const n = tipo === 'a' ? prompt(acL('Nombre de la persona adulta:', 'Nom de la persona adulta:'), '') : acL('Menor', 'Menor') + ' ' + (l.length + 1);   // los menores nunca con su nombre
  if(!n || !n.trim()) return;
  l.push({ k: (tipo === 'a' ? 'a' : 'm') + Date.now().toString(36), n: n.trim() });
  evPintar();
}

// ← 08-intranet.js
function evPuntPintar(){
  const host = document.getElementById('ev-punt'); if(!host || !__ev.cur) return;
  const mods = evModulos(__ev.cur), n = v => v == null ? '—' : v.toFixed(2).replace('.', ','), p = v => v == null ? '—' : (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' %';
  const chip = (rel, ok, cam) => rel == null ? `<span class="chip off">${acL('No computable', 'No computable')}</span>` : ok ? `<span class="chip good">✅ ${acL('Sí', 'Sí')}</span>` : `<span class="chip ${cam > 0 ? 'gold' : 'bad'}">${cam > 0 ? acL('Positivo < 15 %', 'Positiu < 15 %') : 'No'}</span>`;
  host.innerHTML = `<div class="ra-tabla-w"><table class="ra-tabla ra-punt"><thead><tr><th>${acL('Módulo', 'Mòdul')}</th><th>${evMomNom('a')}</th><th>${evMomNom('t')}</th><th>${acL('Mejora relativa', 'Millora relativa')}</th><th>${acL('Mejora', 'Millora')}</th><th>${evMomNom('s')}</th><th>${acL('Respecto a la entrada', 'Respecte a l\'entrada')}</th><th>${acL('Se mantiene', 'Es manté')}</th></tr></thead>
    <tbody>${mods.map(m => `<tr><td>${escAttr(m.nom)}</td><td>${n(m.ma)}</td><td>${n(m.mt)}</td><td>${p(m.relT)}</td><td>${chip(m.relT, m.mejora, m.cambio)}</td><td>${n(m.ms)}</td><td>${p(m.relS)}</td><td>${chip(m.relS, m.mantiene, m.cambioS)}</td></tr>`).join('') || `<tr><td colspan="8" class="subtle">${acL('Elige arriba los bloques y las personas.', 'Tria a dalt els blocs i les persones.')}</td></tr>`}</tbody></table></div>`;
}

// ← 08-intranet.js
function evPintar(){
  const ov = document.getElementById('ev-ov'), E = __ev.cur; if(!ov || !E) return;
  const prog = E.programa, bloques = evBloques(prog), act = E.bloques && E.bloques.length ? E.bloques : ['ad', 'me', 'inc', 'coh'];
  const adu = (E.sujetos || {}).adultos || [], men = (E.sujetos || {}).menores || [];
  const tabla = b => { const suj = evSujetos(b, E); if(!act.includes(b.id) || !suj.length) return '';
    return `<div class="panel-card"><h3>${escAttr(b.t)}</h3><p class="subtle" style="font-size:12.5px;">${escAttr(b.ayuda)}</p>
      <div class="ra-tabla-w"><table class="ra-tabla"><thead><tr><th rowspan="2">${acL('Afirmación', 'Afirmació')}</th>${suj.map(s => `<th colspan="3">${escAttr(s.n)}${b.id === 'me' ? `<br><label class="ra-proxy"><input type="checkbox" data-evproxy="${s.k}" ${(E.proxy || {})[s.k] ? 'checked' : ''}> proxy</label>` : ''}</th>`).join('')}</tr>
      <tr>${suj.map(() => `<th>${evMomNom('a')}</th><th>${evMomNom('t')}</th><th>${acL('Seguim.', 'Seguim.')}</th>`).join('')}</tr></thead>
      <tbody>${b.items.map((it, i) => `<tr><td>${i + 1}. ${escAttr(it)}</td>${suj.map(s => { const k = `${b.id}.${s.k}.${i + 1}`, r = E.respuestas[k] || {}; return ['a', 't', 's'].map(m => `<td>${evSel(k + '.' + m, r[m])}</td>`).join(''); }).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="field"><label>${acL('Observación breve', 'Observació breu')}</label><textarea data-evobs="${b.id}" rows="2">${escAttr((E.observaciones || {})[b.id] || '')}</textarea></div></div>`; };
  ov.innerHTML = `<div class="ev-pag">
    <div class="ev-top"><div><div class="ev-sup">📈 ${acL('Evaluación de impacto · Logos', 'Avaluació d\'impacte · Logos')} · ${escAttr(prog)}</div><h2>${escAttr(E.nombre)}</h2></div>
      <div class="ev-top-a"><button class="primary-btn" style="margin:0;width:auto;" onclick="evGuardar()">💾 ${acL('Guardar', 'Desar')}</button><button class="m4-btn" onclick="evImprimir()">🖨️ ${acL('Imprimir', 'Imprimir')}</button><button class="ra-ent-x" style="background:#1B4E95;" onclick="evCerrar()" aria-label="${acL('Cerrar', 'Tancar')}">✕</button></div></div>
    ${__ev.sql ? '' : evAvisoSql()}
    <div class="panel-card ev-lanzar"><button class="ra-ent-go" onclick="evLeerCampos();evEntAbrir()">🎙️ ${acL('Hacer la entrevista pantalla a pantalla', 'Fer l\'entrevista pantalla a pantalla')}</button>
      <span>${acL('Una afirmación cada vez, con botones grandes y barra de progreso. Eliges el momento: entrada, salida o seguimiento.', 'Una afirmació cada vegada, amb botons grans i barra de progrés. Tries el moment: entrada, sortida o seguiment.')}</span>
      <div class="ev-chips">${evChips(Object.keys(E.respuestas).length ? E : null)}</div></div>
    <div class="panel-card"><h3>👥 ${acL('Personas y bloques que se evalúan', 'Persones i blocs que s\'avaluen')}</h3>
      <div class="ev-cfg"><div><b>${acL('Personas adultas', 'Persones adultes')}</b>${adu.map(p => `<input data-evadu data-k="${p.k}" value="${escAttr(p.n)}" onchange="evConfig()">`).join('')}<button class="link-btn" onclick="evAnadirSujeto('a')">➕ ${acL('Añadir', 'Afegir')}</button></div>
        <div><b>${acL('Personas menores', 'Persones menors')} <small class="subtle">(${acL('sin nombre', 'sense nom')})</small></b>${men.map(p => `<input data-evmen data-k="${p.k}" value="${escAttr(p.n)}" readonly title="${acL('Los menores no se identifican por su nombre', 'Els menors no s\'identifiquen pel seu nom')}"><button class="link-btn" style="font-size:12px;align-self:flex-start;" onclick="evQuitarMenor('${p.k}')">✕ ${acL('Quitar', 'Treure')}</button>`).join('') || `<small class="subtle">${acL('Ninguna', 'Cap')}</small>`}<button class="link-btn" onclick="evAnadirSujeto('m')">➕ ${acL('Añadir', 'Afegir')}</button></div>
        <div><b>${acL('Bloques', 'Blocs')}</b>${bloques.map(b => `<label class="ev-bq"><input type="checkbox" data-evbloq="${b.id}" ${act.includes(b.id) ? 'checked' : ''} onchange="evConfig()"> ${escAttr(acL(EV_BLOQ_NOM[b.id][0], EV_BLOQ_NOM[b.id][1]))}</label>`).join('')}</div></div>
      <div class="ra-g3"><div class="field"><label>📅 ${acL('Fecha de entrada', 'Data d\'entrada')}</label><input type="date" id="ev-fecha_inicial" value="${escAttr(E.fecha_inicial || '')}"></div>
        <div class="field"><label>📅 ${acL('Fecha de salida', 'Data de sortida')}</label><input type="date" id="ev-fecha_final" value="${escAttr(E.fecha_final || '')}"></div>
        <div class="field"><label>📅 ${acL(`Fecha de seguimiento (≈ ${EV_SEG_MESES} meses después)`, `Data de seguiment (≈ ${EV_SEG_MESES} mesos després)`)}</label><input type="date" id="ev-fecha_seguimiento" value="${escAttr(E.fecha_seguimiento || '')}"></div></div></div>
    <div class="panel-card"><h3>📊 ${acL('Resultado', 'Resultat')} <small class="subtle">(${acL('se calcula solo · uso interno', 'es calcula sol · ús intern')})</small></h3><div id="ev-punt"></div>
      <p class="subtle" style="font-size:12px;">${acL('Media de los ítems válidos de cada módulo; si faltan más de dos respuestas no computa. Mejora relativa = (salida − entrada) / entrada × 100; cuenta como mejora si es del 15 % o más. En el seguimiento se compara con la entrada: si sigue un 15 % o más por encima, la mejora se mantiene. Los módulos no se suman.', 'Mitjana dels ítems vàlids de cada mòdul; si falten més de dues respostes no computa. Millora relativa = (sortida − entrada) / entrada × 100; compta com a millora si és del 15 % o més. En el seguiment es compara amb l\'entrada: si continua un 15 % o més per sobre, la millora es manté. Els mòduls no se sumen.')}</p></div>
    <div class="panel-card"><h3>🎯 ${acL('Plan de intervención y grado de consecución', 'Pla d\'intervenció i grau de consecució')}</h3>
      ${RA_PLAN.map((a, i) => { const p = (E.plan || {})[i + 1] || {}; return `<div class="ra-plan"><b>${i + 1}. ${escAttr(a)}</b>
        <div class="ra-plan-g"><div class="field"><label>${acL('Objetivo', 'Objectiu')}</label><textarea data-evplan="${i + 1}.objetivo" rows="2">${escAttr(p.objetivo || '')}</textarea></div>
        <div class="field"><label>${acL('¿Se ha alcanzado?', 'S\'ha assolit?')}</label><div class="ra-tipos">${['SI', 'NO', 'PARCIALMENTE'].map(g => `<label class="ra-tipo"><input type="radio" name="ev-g${i + 1}" value="${g}" ${p.grado === g ? 'checked' : ''}> ${g}</label>`).join('')}</div>
        <input data-evplan="${i + 1}.obs" placeholder="${acL('Observaciones', 'Observacions')}" value="${escAttr(p.obs || '')}"></div></div></div>`; }).join('')}</div>
    ${bloques.map(tabla).join('')}
    <div class="panel-card"><h3>💬 ${acL('Valoración cualitativa y cierre', 'Valoració qualitativa i tancament')}</h3>${evCuali(prog).map((q, i) => `<div class="field"><label>${i + 1}. ${escAttr(q)}</label><textarea data-evcuali="${i + 1}" rows="2">${escAttr((E.cualitativas || {})[i + 1] || '')}</textarea></div>`).join('')}
      <div class="field"><label>${acL('Impacto en el seguimiento: ¿qué ha cambiado en su vida desde que terminó? (trabajo, estudios, familia, salud, red de apoyo…)', 'Impacte en el seguiment: què ha canviat a la seva vida des que va acabar? (feina, estudis, família, salut, xarxa de suport…)')}</label><textarea data-evcuali="seg" rows="2">${escAttr((E.cualitativas || {}).seg || '')}</textarea></div></div>
    <div class="panel-card"><h3>🧭 ${acL('Valoración profesional final', 'Valoració professional final')}</h3><div class="ra-tipos" style="flex-direction:column;">${RA_VALOR.map(v => `<label class="ra-tipo"><input type="radio" name="ev-val" value="${escAttr(v)}" ${E.valoracion === v ? 'checked' : ''}> ${escAttr(v)}</label>`).join('')}</div>
      <div class="field"><label>${acL('Actuación acordada / derivación', 'Actuació acordada / derivació')}</label><textarea id="ev-acu" rows="2">${escAttr(E.actuacion_acordada || '')}</textarea></div>
      <button class="primary-btn" onclick="evGuardar()">💾 ${acL('Guardar la evaluación', 'Desar l\'avaluació')}</button></div>
  </div>`;
  evPuntPintar();
}

// ← 08-intranet.js
async function evGuardar(){
  evLeerCampos();
  const E = __ev.cur; if(!E) return;
  const fila = { clave: E.clave, contexto: E.contexto, proyecto_id: E.proyecto_id ? String(E.proyecto_id) : null, ref_id: E.ref_id ? String(E.ref_id) : null, nombre: E.nombre, programa: E.programa,
    sujetos: E.sujetos, bloques: E.bloques && E.bloques.length ? E.bloques : ['ad', 'me', 'inc', 'coh'], respuestas: E.respuestas, proxy: E.proxy, observaciones: E.observaciones, plan: E.plan, cualitativas: E.cualitativas,
    valoracion: E.valoracion || null, actuacion_acordada: E.actuacion_acordada || null, fecha_inicial: E.fecha_inicial || null, fecha_final: E.fecha_final || null, fecha_seguimiento: E.fecha_seguimiento || null,
    tecnico_email: E.tecnico_email || CURRENT_USER.email, actualizado_por_email: CURRENT_USER.email, actualizado_en: new Date().toISOString() };
  const { data, error } = await sb.from('evaluaciones_impacto').upsert(fila, { onConflict: 'clave' }).select('*');
  if(error){ alert(/evaluaciones_impacto|does not exist|schema cache/i.test(error.message || '') ? acL('Falta ejecutar en Supabase el SQL-85 «evaluaciones-impacto».', 'Cal executar a Supabase l\'SQL-85 «evaluaciones-impacto».') : error.message); return; }
  const g = (data && data[0]) || fila; __ev.evals[E.clave] = g; E.id = g.id; E.tecnico_email = fila.tecnico_email; E.actuaciones = g.actuaciones || E.actuaciones || {};
  try { await evRegistrarActuaciones(E); __ev.evals[E.clave].actuaciones = E.actuaciones; } catch(e){}
  try { m3Toast('✅ ' + acL('Evaluación guardada', 'Avaluació desada')); } catch(e){ alert(acL('Evaluación guardada', 'Avaluació desada')); }
  try { if(typeof __ev.refrescar === 'function') __ev.refrescar(); } catch(e){}
  evPintar();
}

// ← 08-intranet.js
function evImprimir(){
  evLeerCampos();
  const E = __ev.cur; if(!E) return;
  const x = v => escAttr(v || ''), n = v => v == null ? '' : v.toFixed(2).replace('.', ','), p = v => v == null ? '' : (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' %', f = d => d ? raFecha(d) : '________';
  const bloque = b => { const suj = evSujetos(b, E); if(!(E.bloques || []).includes(b.id) || !suj.length) return '';
    return `<h2>${x(b.t)}</h2><table><tr><th>Afirmación</th>${suj.map(s => `<th colspan="3">${x(s.n)}${b.id === 'me' && (E.proxy || {})[s.k] ? ' (proxy)' : ''}</th>`).join('')}</tr><tr><th></th>${suj.map(() => '<th>ENTRADA</th><th>SALIDA</th><th>SEGUIM.</th>').join('')}</tr>
      ${b.items.map((it, i) => `<tr><td>${i + 1}. ${x(it)}</td>${suj.map(s => { const r = E.respuestas[`${b.id}.${s.k}.${i + 1}`] || {}; return ['a', 't', 's'].map(m => `<td class="c">${x(r[m])}</td>`).join(''); }).join('')}</tr>`).join('')}</table>
      ${(E.observaciones || {})[b.id] ? `<p><b>Observación:</b> ${x(E.observaciones[b.id])}</p>` : ''}`; };
  raImprimir('Evaluación de impacto · ' + E.nombre, `<div class="logo"><div><b>Logos λ</b><br>Associació Logos · Projectes Socials</div><div style="text-align:right">Evaluación de impacto<br>${x(E.programa)}</div></div>
    <h1>EVALUACIÓN DE IMPACTO</h1><p class="c"><b>${x(E.programa)}</b> · ${x(E.nombre)}</p>
    <table><tr><td class="k">Personas adultas</td><td>${((E.sujetos || {}).adultos || []).map(s => x(s.n)).join(', ')}</td></tr><tr><td class="k">Personas menores</td><td>${((E.sujetos || {}).menores || []).map(s => x(s.n)).join(', ') || '—'}</td></tr>
      <tr><td class="k">Fecha de entrada</td><td>${f(E.fecha_inicial)}</td></tr><tr><td class="k">Fecha de salida</td><td>${f(E.fecha_final)}</td></tr><tr><td class="k">Fecha de seguimiento</td><td>${f(E.fecha_seguimiento)}</td></tr></table>
    <h2>Plan de intervención</h2><table><tr><th>Área y objetivo</th><th>Grado de consecución</th></tr>${RA_PLAN.map((a, i) => { const q = (E.plan || {})[i + 1] || {}; return `<tr><td><b>${i + 1}. ${x(a)}</b><br>${x(q.objetivo)}</td><td>${['SI', 'NO', 'PARCIALMENTE'].map(g => `<span class="box">${q.grado === g ? '✓' : ''}</span>${g}`).join(' ')}<br>${x(q.obs)}</td></tr>`; }).join('')}</table>
    <p><small>Escala: 1 Nada · 2 Poco · 3 Algo · 4 Bastante · 5 Mucho · NS No está seguro/a · NP No procede</small></p>
    ${evBloques(E.programa).map(bloque).join('')}
    <h2>Valoración cualitativa y cierre</h2>${evCuali(E.programa).map((q, i) => `<p><b>${i + 1}. ${x(q)}</b><br>${x((E.cualitativas || {})[i + 1])}</p>`).join('')}<p><b>Impacto en el seguimiento:</b><br>${x((E.cualitativas || {}).seg)}</p>
    <h2>Resultado</h2><table><tr><th>Módulo</th><th>Entrada</th><th>Salida</th><th>Mejora relativa</th><th>Mejora</th><th>Seguimiento</th><th>Respecto a la entrada</th><th>Se mantiene</th></tr>
      ${evModulos(E).map(m => `<tr><td>${x(m.nom)}</td><td class="c">${n(m.ma)}</td><td class="c">${n(m.mt)}</td><td class="c">${p(m.relT)}</td><td class="c">${m.relT == null ? 'No computable' : m.mejora ? 'Sí' : (m.cambio > 0 ? 'No (positivo < 15 %)' : 'No')}</td><td class="c">${n(m.ms)}</td><td class="c">${p(m.relS)}</td><td class="c">${m.relS == null ? '' : m.mantiene ? 'Sí' : 'No'}</td></tr>`).join('')}</table>
    <h2>Valoración profesional final</h2>${RA_VALOR.map(v => `<span class="box">${E.valoracion === v ? '✓' : ''}</span>${x(v)}`).join('<br>')}<p><b>Actuación acordada / derivación:</b> ${x(E.actuacion_acordada)}</p>
    <p>En Tarragona, a ${E.fecha_seguimiento || E.fecha_final ? raFecha(E.fecha_seguimiento || E.fecha_final) : '____ de ______________ de 202__'}</p>
    <div class="firma"><div>Profesional: ${x(nombreTecnico(E.tecnico_email || CURRENT_USER.email))}</div><div>Persona/s participante/s:</div></div>
    <div class="pie">Associació Logos – Projectes Socials · Carrer de la Pau del Protectorat, 14 · 43004 Tarragona · info@logostgn.cat</div>`);
}

// ← 08-intranet.js
function evEntAbrir(){
  const E = __ev.cur; if(!E) return;
  const pasos = [{ tipo: 'inicio' }];
  evBloquesActivos(E).forEach(b => evSujetos(b, E).forEach(su => b.items.forEach((it, i) => pasos.push({ tipo: 'item', b, su, i, it, k: `${b.id}.${su.k}.${i + 1}` }))));
  pasos.push({ tipo: 'fin' });
  const e = evEstado(E);
  __evEnt = { pasos, n: 0, momento: (__evEnt && __evEnt.clave === E.clave && __evEnt.momento) || (!e.a ? 'a' : !e.t ? 't' : 's'), clave: E.clave };
  let ov = document.getElementById('ev-ent'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'ev-ent'; ov.className = 'ra-ent-ov'; document.body.appendChild(ov);
  document.addEventListener('keydown', evEntTecla);
  evEntPintar();
}

// ← 08-intranet.js
function evEntCerrar(){ const ov = document.getElementById('ev-ent'); if(ov) ov.remove(); document.removeEventListener('keydown', evEntTecla); evPintar(); }

// ← 08-intranet.js
function evEntTecla(e){ if(!document.getElementById('ev-ent')) return; if(e.key === 'Escape') evEntCerrar(); else if(e.key === 'ArrowRight') evEntIr(1); else if(e.key === 'ArrowLeft') evEntIr(-1); }

// ← 08-intranet.js
const evEntLados = () => __evEnt.momento === 'retro' ? ['t', 'a'] : [__evEnt.momento];

// ← 08-intranet.js
const evEntVal = k => { const i = k.lastIndexOf('.'); return ((__ev.cur.respuestas[k.slice(0, i)] || {})[k.slice(i + 1)]) || ''; };

// ← 08-intranet.js
function evEntPoner(k, v){
  const actual = evEntVal(k); evSet(k, actual === v ? '' : v);
  const p = __evEnt.pasos[__evEnt.n], completo = p && p.tipo === 'item' && evEntLados().every(m => evEntVal(`${p.k}.${m}`));
  evEntPintar();
  if(completo && actual !== v) setTimeout(() => { if(__evEnt && __evEnt.pasos[__evEnt.n] === p) evEntIr(1); }, 380);
}

// ← 08-intranet.js
function evEntIr(d){ if(!__evEnt) return; __evEnt.n = Math.max(0, Math.min(__evEnt.pasos.length - 1, __evEnt.n + d)); evEntPintar(); }

// ← 08-intranet.js
function evEntReset(){ const p = __evEnt.pasos[__evEnt.n]; if(!p || p.tipo !== 'item') return; evEntLados().forEach(m => evSet(`${p.k}.${m}`, '')); evEntPintar(); }

// ← 08-intranet.js
function evEntMomento(m){ __evEnt.momento = m; evEntPintar(); }

// ← 08-intranet.js
function evEntFila(p, m){
  const v = evEntVal(`${p.k}.${m}`), cls = m === 'a' ? 'ante' : m === 't' ? 'tras' : 'seg';
  return `<div class="ra-ent-mom ${cls}"><div class="ra-ent-mom-t"><b>${evMomTit(m)}</b><small>${evMomSub(m)}</small></div>
    <div class="ra-ent-btns">${RA_ESCALA.map(([nn, t, d]) => `<button class="ra-ent-b e${nn}${v === nn ? ' on' : ''}" title="${escAttr(d)}" onclick="evEntPoner('${p.k}.${m}','${nn}')"><b>${nn}</b><span>${t}</span></button>`).join('')}</div>
    <div class="ra-ent-otros">${[['NS', acL('No está seguro/a', 'No n\'està segur/a')], ['NP', acL('No procede', 'No escau')]].map(([nn, t]) => `<button class="ra-ent-o${v === nn ? ' on' : ''}" onclick="evEntPoner('${p.k}.${m}','${nn}')">${nn} · ${t}</button>`).join('')}</div></div>`;
}

// ← 08-intranet.js
function evEntPintar(){
  const ov = document.getElementById('ev-ent'), E = __ev.cur; if(!ov || !__evEnt || !E) return;
  const S = __evEnt, p = S.pasos[S.n], prog = E.programa, items = S.pasos.filter(x => x.tipo === 'item'), lados = evEntLados();
  const hechos = items.filter(x => lados.every(m => evEntVal(`${x.k}.${m}`))).length, pct = items.length ? Math.round(hechos / items.length * 100) : 0;
  let cuerpo = '';
  if(p.tipo === 'inicio'){
    const ops = [['a', '🟦 ' + acL('Entrada', 'Entrada'), acL('Al empezar: cómo está antes del programa', 'En començar: com està abans del programa')], ['t', '🟧 ' + acL('Salida', 'Sortida'), acL('Al terminar: cómo está ahora', 'En acabar: com està ara')],
      ['s', '🟩 ' + acL('Seguimiento', 'Seguiment'), acL(`Unos ${EV_SEG_MESES} meses después: ¿se mantiene el cambio?`, `Uns ${EV_SEG_MESES} mesos després: es manté el canvi?`)], ['retro', '🔁 ' + acL('Salida + entrada (retrospectiva)', 'Sortida + entrada (retrospectiva)'), acL('Si no se hizo la entrada: «ahora» y «justo antes de empezar»', 'Si no es va fer l\'entrada: «ara» i «just abans de començar»')]];
    cuerpo = `<div class="ra-ent-card ra-ent-intro"><h2>🎙️ ${acL('Entrevista de evaluación', 'Entrevista d\'avaluació')}</h2>
      <p class="subtle">${escAttr(prog)} · ${escAttr(E.nombre)} · ${items.length} ${acL('afirmaciones', 'afirmacions')}</p>
      <h4>${acL('¿Qué momento vas a registrar?', 'Quin moment registraràs?')}</h4>
      <div class="ra-ent-momsel">${ops.map(([k, t, d]) => `<button class="${S.momento === k ? 'on' : ''}" onclick="evEntMomento('${k}')"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
      <div class="ra-ent-guion"><b>${acL('Comprueba antes', 'Comprova abans')}:</b> ${acL('ha recibido la información y acepta · espacio privado · sabe que puede parar o no responder.', 'ha rebut la informació i accepta · espai privat · sap que pot aturar-se o no respondre.')}<br><br>
        <b>${acL('Lee en voz alta', 'Llegeix en veu alta')}:</b> <i>«${S.momento === 's' ? `Hace un tiempo que terminó su participación en ${escAttr(prog)}. Queremos saber cómo se encuentran ahora usted y su familia.` : `Queremos conocer cómo se encuentra usted y su familia ${S.momento === 'a' ? 'al empezar' : 'al finalizar'} su participación en ${escAttr(prog)}.`} No hay respuestas correctas o incorrectas. Sus respuestas se utilizarán para evaluar y mejorar el programa. Puede no responder cualquier pregunta.»</i></div>
      <button class="ra-ent-empezar" onclick="evEntIr(1)">${hechos ? acL('Continuar', 'Continuar') : acL('Empezar', 'Començar')} ›</button></div>`;
  } else if(p.tipo === 'fin'){
    const faltan = items.length - hechos;
    cuerpo = `<div class="ra-ent-card ra-ent-intro"><h2>✅ ${acL('Fin de la entrevista', 'Fi de l\'entrevista')}</h2>
      <p>${faltan ? `⚠️ ${acL(`Quedan ${faltan} afirmaciones sin respuesta. Puedes volver con «Anterior» o dejarlas en blanco (si en un bloque faltan más de 2, ese bloque no computa).`, `Queden ${faltan} afirmacions sense resposta. Pots tornar amb «Anterior» o deixar-les en blanc (si en un bloc en falten més de 2, aquell bloc no computa).`)}` : acL('Todas las afirmaciones tienen respuesta.', 'Totes les afirmacions tenen resposta.')}</p>
      <div class="ra-ent-guion"><b>${acL('Lee en voz alta', 'Llegeix en veu alta')}:</b> <i>«Gracias por compartir su valoración. Sus respuestas ayudarán a conocer los resultados y mejorar el programa. Si alguna cuestión tratada requiere apoyo o seguimiento, la trasladaremos siguiendo el procedimiento correspondiente.»</i></div>
      ${S.momento === 's' ? `<p class="subtle" style="font-size:12.5px;">💡 ${acL('En la ficha, apunta también qué ha cambiado en su vida desde que terminó (trabajo, estudios, familia, red de apoyo).', 'A la fitxa, apunta també què ha canviat a la seva vida des que va acabar (feina, estudis, família, xarxa de suport).')}</p>` : ''}
      <button class="ra-ent-empezar" onclick="evEntFin()">💾 ${acL('Guardar y volver a la ficha', 'Desar i tornar a la fitxa')}</button></div>`;
  } else {
    const b = p.b;
    cuerpo = `<div class="ra-ent-card"><div class="ra-ent-bloque">${escAttr(b.t)}</div>
      <div class="ra-ent-quien">👤 ${escAttr(p.su.n)}${b.id === 'me' ? ` <label class="ra-ent-proxy"><input type="checkbox" ${(E.proxy || {})[p.su.k] ? 'checked' : ''} onchange="__ev.cur.proxy['${p.su.k}']=this.checked"> ${acL('responde una persona adulta (proxy)', 'respon una persona adulta (proxy)')}</label>` : ''}</div>
      ${p.i === 0 ? `<p class="ra-ent-ayuda">${escAttr(b.ayuda)}</p>` : ''}
      <div class="ra-ent-frase"><span>${p.i + 1}/${b.items.length}</span>${escAttr(p.it)}</div>
      ${lados.map(m => evEntFila(p, m)).join('')}</div>`;
  }
  ov.innerHTML = `<div class="ra-ent-caja">
    <div class="ra-ent-top"><span>📈 ${escAttr(prog)} · ${escAttr(E.nombre)}</span><button class="ra-ent-x" onclick="evEntCerrar()" aria-label="${acL('Cerrar', 'Tancar')}">✕</button></div>
    <div class="ra-ent-prog"><span>${acL('Progreso', 'Progrés')}${p.tipo === 'inicio' ? '' : ' · ' + lados.map(evMomNom).join(' + ')}</span><b>${hechos}/${items.length}</b><div class="ra-ent-barra"><i style="width:${pct}%"></i></div></div>
    ${cuerpo}
    <div class="ra-ent-pie"><button class="ra-ent-reset" onclick="evEntReset()" ${p.tipo === 'item' ? '' : 'disabled'}>Reset</button>
      <div><button class="ra-ent-nav" onclick="evEntIr(-1)" ${S.n === 0 ? 'disabled' : ''}>‹ ${acL('Anterior', 'Anterior')}</button><button class="ra-ent-nav" onclick="evEntIr(1)" ${S.n === S.pasos.length - 1 ? 'disabled' : ''}>${acL('Siguiente', 'Següent')} ›</button></div></div></div>`;
}

// ← 08-intranet.js
async function evEntFin(){
  const E = __ev.cur, m = __evEnt.momento, hoy = isoLocal();
  if((m === 'a' || m === 'retro') && !E.fecha_inicial) E.fecha_inicial = hoy;
  if((m === 't' || m === 'retro') && !E.fecha_final) E.fecha_final = hoy;
  if(m === 's' && !E.fecha_seguimiento) E.fecha_seguimiento = hoy;
  const ov = document.getElementById('ev-ent'); if(ov) ov.remove(); document.removeEventListener('keydown', evEntTecla);
  evPintar(); await evGuardar();
}

// ← 08-intranet.js
function jaContacto(fid, canal){
  setTimeout(async () => {
    const txt = canal === 'telefono' ? acL('Llamada telefónica con la familia', 'Trucada telefònica amb la família') : acL('Mensaje de WhatsApp a la familia', 'Missatge de WhatsApp a la família');
    if(!confirm(acL(`¿Apuntar este contacto en el historial de la familia?\n\n«${txt}» · Jóvenes en acción\n\nCuenta como actuación y la familia lo verá en Logos Acompanya.`, `Apuntar aquest contacte a l'historial de la família?\n\n«${txt}» · Joves en acció\n\nCompta com a actuació i la família ho veurà a Logos Acompanya.`))) return;
    const { error } = await sb.from('actuaciones').insert({ usuario_id: fid, tecnico_email: CURRENT_USER.email, fecha: isoLocal(), categoria: 'Jóvenes en acción', objetivo: acL('Contacto con la familia', 'Contacte amb la família'), descripcion: txt });
    if(error){ alert(error.message); return; }
    try { m3Toast('✅ ' + acL('Contacto apuntado en el historial', 'Contacte apuntat a l\'historial')); } catch(e){}
  }, 600);
}

// ← 08-intranet.js
async function evRegistrarActuaciones(E){
  const uid = E.ref_id; if(!uid) return;
  const est = evEstado(E), hechas = Object.assign({}, E.actuaciones || {}), nuevas = [];
  const nom = { a: acL('entrada', 'entrada'), t: acL('salida', 'sortida'), s: acL('seguimiento', 'seguiment') }, fecha = { a: E.fecha_inicial, t: E.fecha_final, s: E.fecha_seguimiento };
  for(const m of ['a', 't', 's']){
    if(!est[m] || hechas[m]) continue;
    const fila = { usuario_id: uid, tecnico_email: CURRENT_USER.email, fecha: fecha[m] || isoLocal(), categoria: E.programa, objetivo: acL('Evaluación de impacto', 'Avaluació d\'impacte'),
      descripcion: acL(`Evaluación de ${nom[m]} · ${E.programa}`, `Avaluació de ${nom[m]} · ${E.programa}`) };
    if(E.contexto === 'proyecto' && E.proyecto_id) fila.proyecto_id = E.proyecto_id;
    let r = await sb.from('actuaciones').insert(fila).select('id');
    if(r.error && fila.proyecto_id){ delete fila.proyecto_id; r = await sb.from('actuaciones').insert(fila).select('id'); }
    if(r.error){ console.warn('actuación de evaluación', r.error.message); continue; }
    hechas[m] = (r.data && r.data[0] && r.data[0].id) || true; nuevas.push(m);
  }
  if(nuevas.length){
    E.actuaciones = hechas;
    const u = await sb.from('evaluaciones_impacto').update({ actuaciones: hechas }).eq('clave', E.clave);
    if(u.error) console.warn('evaluaciones_impacto.actuaciones', u.error.message);
    try { m3Toast('📝 ' + acL('Apuntado en el historial de la persona', 'Apuntat a l\'historial de la persona')); } catch(e){}
  }
}

// ← 08-intranet.js
function evBaseJovenes(fid, nom, ms){
  const clave = 'jovenes:' + fid;
  return { clave, contexto: 'jovenes', proyecto_id: null, ref_id: fid, nombre: acL('Familia', 'Família') + ' ' + nom, programa: 'Jóvenes en acción',
    sujetos: { adultos: [{ k: 'a1', n: nom }], menores: (ms || []).map((m, i) => ({ k: 'm_' + m.id, n: acL('Menor', 'Menor') + ' ' + (i + 1) })) }, bloques: ['ad', 'me', 'inc', 'coh'] };
}

// ← 08-intranet.js
async function evJovenesAbrir(fid){
  const [men, per, evals] = await Promise.all([sb.from('menores_familia').select('id').eq('familiar_usuario_id', fid).order('fecha_nacimiento', { ascending: true }),
    sb.from('perfiles').select('nombre_completo').eq('id', fid).maybeSingle(), evCargar('jovenes')]);
  const nom = (per.data || {}).nombre_completo || acL('sin nombre', 'sense nom');
  __ev.evals = evals; __ev.refrescar = null;
  const base = evBaseJovenes(fid, nom, men.data || []);
  window.__evBases = { [base.clave]: base };
  evAbrir(base.clave);
}

// ← 08-intranet.js
async function renderJovenesImpacto(cont){
  const prog = 'Jóvenes en acción';
  cont.innerHTML = jaiTabsHtml() + `<div id="ja-impacto"><div class="placeholder">${TI[LANG_I].cargando}</div></div>`;
  const box = document.getElementById('ja-impacto');
  const [men, evals] = await Promise.all([sb.from('menores_familia').select('*').order('nombre_completo', { ascending: true }), evCargar('jovenes')]);
  if(men.error){ box.innerHTML = `<div class="auth-error">${escAttr(men.error.message)}</div>`; return; }
  try { if(!window.__famAsig) await famCargarAsig(); } catch(e){}
  const lista = (men.data || []).filter(m => m.familiar_usuario_id && famVeo('jovenes:' + m.familiar_usuario_id, true)), ids = [...new Set(lista.map(m => m.familiar_usuario_id).filter(Boolean))];
  let fam = {};
  if(ids.length){ const { data } = await sb.from('perfiles').select('id, nombre_completo').in('id', ids); (data || []).forEach(p => { fam[p.id] = p; }); }
  __ev.evals = evals; __ev.refrescar = () => { if(document.getElementById('ja-impacto')) renderJovenesImpacto(document.getElementById('jovenes-content')); };
  const porF = {}; lista.forEach(m => { (porF[m.familiar_usuario_id] = porF[m.familiar_usuario_id] || []).push(m); });
  window.__evBases = {};
  const filas = Object.entries(porF).map(([fid, ms]) => {
    const nom = (fam[fid] || {}).nombre_completo || acL('sin nombre', 'sense nom'), clave = 'jovenes:' + fid;
    ms.sort((a, b) => String(a.fecha_nacimiento || '').localeCompare(String(b.fecha_nacimiento || '')));
    window.__evBases[clave] = evBaseJovenes(fid, nom, ms);
    return { clave, nom, ms, ev: evals[clave] };
  }).sort((a, b) => a.nom.localeCompare(b.nom));
  box.innerHTML = (__ev.sql ? '' : evAvisoSql()) + evPanelHtml(evals, prog) + `
    <div class="ja-barra"><div class="field" style="flex:1;min-width:200px;margin:0;"><input type="text" placeholder="🔎 ${acL('Buscar familia…', 'Cercar família…')}" oninput="evFiltrar(this.value)"></div></div>
    <div id="ev-lista">${filas.length ? filas.map(f => `<div class="ev-fila" data-q="${escAttr(normTxt(f.nom))}">
      <div class="ev-fila-c"><strong>👨‍👩‍👧 ${acL('Familia', 'Família')} ${escAttr(f.nom)}</strong><small>${f.ms.length} ${f.ms.length === 1 ? acL('menor', 'menor') : acL('menores', 'menors')}</small><div class="ev-chips">${evChips(f.ev)}</div></div>
      <button class="primary-btn" style="margin:0;width:auto;" onclick="evAbrir('${f.clave}')">📈 ${f.ev ? acL('Abrir evaluación', 'Obrir avaluació') : acL('Empezar evaluación', 'Començar avaluació')}</button></div>`).join('')
      : `<div class="empty-note">${acL('Todavía no hay familias con menores registrados.', 'Encara no hi ha famílies amb menors registrats.')}</div>`}</div>`;
}

// ← 08-intranet.js
function evFiltrar(t){ const q = normTxt(String(t || '').trim()); document.querySelectorAll('#ev-lista .ev-fila, #pj-ev-lista .ev-fila').forEach(el => { el.style.display = !q || el.dataset.q.includes(q) ? '' : 'none'; }); }

// ← 08-intranet.js
async function evProyectoSeccion(proyectoId){
  const w = document.getElementById('proyecto-detalle-wrap'); if(!w) return;
  let host = document.getElementById('pj-ev'); if(host) host.remove();
  host = document.createElement('div'); host.id = 'pj-ev'; host.className = 'panel-card pj-ev'; w.appendChild(host);
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const [pr, part, evals] = await Promise.all([sb.from('proyectos').select('id, nombre').eq('id', proyectoId).maybeSingle(),
    sb.from('proyecto_participantes').select('usuario_id, rol').eq('proyecto_id', proyectoId).eq('rol', 'beneficiario'), evCargar('proyecto', proyectoId)]);
  if(window.__proyectoActual !== proyectoId) return;
  const prog = (pr.data || {}).nombre || acL('Proyecto', 'Projecte');
  const ids = [...new Set((part.data || []).map(x => x.usuario_id).filter(Boolean))];
  let per = {};
  if(ids.length){ const { data } = await sb.from('perfiles').select('id, nombre_completo').in('id', ids); (data || []).forEach(p => { per[p.id] = p; }); }
  __ev.evals = evals; __ev.refrescar = () => { if(window.__proyectoActual === proyectoId) evProyectoSeccion(proyectoId); };
  window.__evBases = {};
  const filas = ids.map(uid => { const nom = (per[uid] || {}).nombre_completo || acL('Persona', 'Persona'), clave = `proyecto:${proyectoId}:${uid}`;
    window.__evBases[clave] = { clave, contexto: 'proyecto', proyecto_id: proyectoId, ref_id: uid, nombre: nom, programa: prog, sujetos: { adultos: [{ k: 'a1', n: nom }], menores: [] }, bloques: ['ad', 'inc'] };
    return { clave, nom, ev: evals[clave] }; }).sort((a, b) => a.nom.localeCompare(b.nom));
  host.innerHTML = `<h3 style="margin-top:0;">📈 ${acL('Evaluación e impacto en las personas beneficiarias', 'Avaluació i impacte en les persones beneficiàries')}</h3>
    <p class="subtle" style="font-size:12.5px;margin:0 0 10px;">${acL(`Las mismas preguntas en tres momentos: entrada, salida y seguimiento (≈ ${EV_SEG_MESES} meses después). Por defecto: bienestar emocional e inclusión social; si es una familia, se pueden añadir menores y cohesión familiar.`, `Les mateixes preguntes en tres moments: entrada, sortida i seguiment (≈ ${EV_SEG_MESES} mesos després). Per defecte: benestar emocional i inclusió social; si és una família, es poden afegir menors i cohesió familiar.`)}</p>
    ${__ev.sql ? '' : evAvisoSql()}${evPanelHtml(evals, prog)}
    ${filas.length > 6 ? `<div class="field" style="margin:10px 0 6px;"><input type="text" placeholder="🔎 ${acL('Buscar persona…', 'Cercar persona…')}" oninput="evFiltrar(this.value)"></div>` : ''}
    <div id="pj-ev-lista">${filas.length ? filas.map(f => `<div class="ev-fila" data-q="${escAttr(normTxt(f.nom))}"><div class="ev-fila-c"><strong>👤 ${escAttr(f.nom)}</strong><div class="ev-chips">${evChips(f.ev)}</div></div>
      <button class="primary-btn" style="margin:0;width:auto;" onclick="evAbrir('${f.clave}')">📈 ${f.ev ? acL('Abrir', 'Obrir') : acL('Evaluar', 'Avaluar')}</button></div>`).join('')
      : `<div class="empty-note">${acL('Añade personas beneficiarias al proyecto para poder evaluarlas.', 'Afegeix persones beneficiàries al projecte per poder avaluar-les.')}</div>`}</div>`;
}

// ← 08-intranet.js
let __famL = { filtro: 'todas', q: '', lista: [], sel: new Set(), modoSel: false };

// ← 08-intranet.js
async function famCargarAsig(){
  try {
    const r = await sb.from('familias_asignaciones').select('tipo, familia_ref, tecnico_email');
    if(r.error){ window.__famAsig = null; return; }
    const m = {}, mias = new Set(), yo = String((CURRENT_USER || {}).email || '').toLowerCase();
    (r.data || []).forEach(a => { const k = a.tipo + ':' + a.familia_ref; (m[k] = m[k] || []).push(String(a.tecnico_email).toLowerCase()); if(String(a.tecnico_email).toLowerCase() === yo) mias.add(k); });
    window.__famAsig = m; window.__famMias = mias;
  } catch(e){ window.__famAsig = null; }
  try { aplicarMenuPorRol(); } catch(e){}
}

// ← 08-intranet.js
function famAsigChips(clave){
  const l = ((window.__famAsig || {})[clave] || []);
  return l.length ? `<span class="chip fam-asig-chip">👥 ${l.map(e => escAttr(String(nombreTecnico(e) || e).split(' ')[0])).join(', ')}</span>` : (IS_ADMIN && window.__famAsig ? `<span class="chip bad">👥 ${acL('Sin técnico', 'Sense tècnic')}</span>` : '');
}

// ← 08-intranet.js
async function famAsignarAbrir(claves){
  if(!IS_ADMIN) return;
  if(!window.__famAsig){ alert(acL('Para asignar familias falta ejecutar en Supabase el SQL-86 «familias-asignaciones».', 'Per assignar famílies cal executar a Supabase l\'SQL-86 «familias-asignaciones».')); return; }
  claves = (claves || []).filter(Boolean); if(!claves.length){ alert(acL('Marca primero alguna familia.', 'Marca primer alguna família.')); return; }
  const { data: st } = await sb.from('staff').select('email, nombre, activo, ambito').eq('activo', true).order('nombre', { ascending: true });
  const una = claves.length === 1, ya = una ? ((window.__famAsig || {})[claves[0]] || []) : [];
  const nom = una ? ((__famL.lista.find(x => x.clave === claves[0]) || {}).nombre || '') : '';
  let ov = document.getElementById('fam-asig-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'fam-asig-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja fam-asig-caja"><h3 style="margin-top:0;">👥 ${una ? acL('Técnicos de la familia', 'Tècnics de la família') + ' ' + escAttr(nom) : acL(`Asignar ${claves.length} familias`, `Assignar ${claves.length} famílies`)}</h3>
    <p class="subtle" style="font-size:12.5px;">${una ? acL('Solo estas personas (y la administración) verán la familia. Puede compartirse entre varias.', 'Només aquestes persones (i l\'administració) veuran la família. Es pot compartir entre diverses.') : acL('Se añaden a las familias marcadas; no se quita a nadie.', 'S\'afegeixen a les famílies marcades; no es treu ningú.')}</p>
    <div class="fam-asig-l">${(st || []).filter(s => s.ambito !== 'docente').map(s => `<label><input type="checkbox" value="${escAttr(String(s.email).toLowerCase())}" ${ya.includes(String(s.email).toLowerCase()) ? 'checked' : ''}> ${escAttr(s.nombre || s.email)}${s.ambito === 'jovenes' ? ' <small>🌱</small>' : ''}</label>`).join('')}</div>
    <div class="ra-fila" style="justify-content:center;"><button class="primary-btn" style="margin:0;width:auto;" onclick="famAsignarGuardar(${escAttr(JSON.stringify(claves))}, ${una})">💾 ${acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="document.getElementById('fam-asig-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  document.body.appendChild(ov);
}

// ← 08-intranet.js
async function famAsignarGuardar(claves, una){
  const ov = document.getElementById('fam-asig-ov'); if(!ov) return;
  const marcados = [...ov.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value);
  const filas = [], quitar = [];
  claves.forEach(cl => { const i = cl.indexOf(':'), tipo = cl.slice(0, i), ref = cl.slice(i + 1), ya = (window.__famAsig || {})[cl] || [];
    marcados.filter(e => !ya.includes(e)).forEach(e => filas.push({ tipo, familia_ref: ref, tecnico_email: e, asignado_por_email: CURRENT_USER.email }));
    if(una) ya.filter(e => !marcados.includes(e)).forEach(e => quitar.push({ tipo, ref, e })); });
  if(filas.length){ const r = await sb.from('familias_asignaciones').insert(filas); if(r.error){ alert(r.error.message); return; } }
  for(const q of quitar){ const r = await sb.from('familias_asignaciones').delete().eq('tipo', q.tipo).eq('familia_ref', q.ref).eq('tecnico_email', q.e); if(r.error){ alert(r.error.message); return; } }
  ov.remove(); __famL.sel = new Set(); __famL.modoSel = false;
  try { m3Toast('✅ ' + acL('Asignación guardada', 'Assignació desada')); } catch(e){}
  await famCargarAsig(); renderFamiliasLogos();
}

// ← 08-intranet.js
function famSelToggle(clave, on){ __famL.sel = __famL.sel || new Set(); if(on) __famL.sel.add(clave); else __famL.sel.delete(clave); const b = document.getElementById('fam-sel-n'); if(b) b.textContent = __famL.sel.size; }

// ← 08-intranet.js
async function renderFamiliasLogos(filtro){
  if(filtro) __famL.filtro = filtro;
  const cont = document.getElementById('familias-content'); if(!cont) return;
  cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  await famCargarAsig();
  const misJ = [...window.__famMias].some(k => k.startsWith('jovenes:'));
  const puedeJ = !!(IS_ADMIN || IS_JOVENES || misJ), puedeR = !!(window.__raicesMiembro || IS_ADMIN);
  const vacio = Promise.resolve({ data: [] });
  const [men, ra, evals] = await Promise.all([
    puedeJ ? sb.from('menores_familia').select('*') : vacio,
    puedeR ? sb.from('raices_familias').select('id, codigo, adultos, menores, estado').neq('estado', 'anulada').then(r => r, () => ({ data: [] })) : vacio,
    puedeJ ? evCargar('jovenes').catch(() => ({})) : Promise.resolve({})
  ]);
  __ev.evals = evals || {}; __ev.refrescar = () => { if(document.getElementById('familias-content') && document.getElementById('screen-familias').classList.contains('active')) renderFamiliasLogos(); };
  const porF = {}; ((men && men.data) || []).forEach(m => { if(m.familiar_usuario_id) (porF[m.familiar_usuario_id] = porF[m.familiar_usuario_id] || []).push(m); });
  const ids = Object.keys(porF); let per = {};
  if(ids.length){ const { data } = await sb.from('perfiles').select('id, nombre_completo, telefono').in('id', ids); (data || []).forEach(p => { per[p.id] = p; }); }
  let lista = ids.map(fid => ({ key: 'j:' + fid, clave: 'jovenes:' + fid, nombre: (per[fid] || {}).nombre_completo || acL('sin nombre', 'sense nom'), tel: (per[fid] || {}).telefono || '', jov: fid, nMen: porF[fid].length, ra: null, ev: (evals || {})['jovenes:' + fid] }));
  // v334 · Familias de Joves sin cuenta en Acompanya (p. ej. Petit Lleure): se agrupan por teléfono o por el nombre del tutor
  const libres = {};
  ((men && men.data) || []).filter(m => !m.familiar_usuario_id && (m.familia_nombre || m.familia_telefono)).forEach(m => {
    const k = famTel(m.familia_telefono) || normTxt(m.familia_nombre || '') || String(m.id);
    (libres[k] = libres[k] || { key: 'jl:' + k, clave: 'jovenesl:' + k, nombre: m.familia_nombre || acL('sin nombre', 'sense nom'), tel: m.familia_telefono || '', jov: null, jovLibre: true, nMen: 0, ra: null, pl: false }).nMen++;
    if(m.programa === 'petit_lleure') libres[k].pl = true;
  });
  lista = lista.concat(Object.values(libres));
  ((ra && ra.data) || []).forEach(f => {
    const a = (f.adultos || [])[0] || {}, tel = (f.adultos || []).map(x => famTel(x && x.telefono)).filter(Boolean);
    const igual = tel.length && lista.find(x => x.jov && tel.includes(famTel(x.tel)));
    const nMen = (f.menores || []).filter(m => raNombre(m)).length;
    if(igual){ igual.ra = f; igual.nMen = Math.max(igual.nMen, nMen); }
    else lista.push({ key: 'r:' + f.id, clave: 'raices:' + f.id, nombre: raNombre(a) || f.codigo, tel: a.telefono || '', jov: null, nMen, ra: f });
  });
  // solo las familias asignadas (la administración, todas). Sin SQL-86: como antes (por equipo).
  lista = lista.filter(x => (x.jovLibre && (IS_ADMIN || IS_JOVENES)) || famVeo(x.clave, x.jov ? IS_JOVENES : !!window.__raicesMiembro) || (x.ra && x.jov && famVeo('raices:' + x.ra.id, !!window.__raicesMiembro)));
  lista.sort((x, y) => x.nombre.localeCompare(y.nombre));
  __famL.lista = lista;
  const nJ = lista.filter(x => x.jov || x.jovLibre).length, nR = lista.filter(x => x.ra).length, nAm = lista.filter(x => x.jov && x.ra).length;
  const tab = (k, t, n) => `<button class="imp-tab${__famL.filtro === k ? ' on' : ''}" onclick="__famL.filtro='${k}';famPintar()">${t} <b>${n}</b></button>`;
  cont.innerHTML = `<div class="fam-hero"><div><div class="ra-sup">👨‍👩‍👧 ${acL('Familias de Logos', 'Famílies de Logos')}</div><h2>${acL('Todas las familias en un solo sitio', 'Totes les famílies en un sol lloc')}</h2>
      <p>${acL('Las de Jóvenes en acción y las de los demás programas. Contacto por teléfono, WhatsApp o Logos Acompanya, evaluación de impacto y ficha.', 'Les de Joves en acció i les dels altres programes. Contacte per telèfon, WhatsApp o Logos Acompanya, avaluació d\'impacte i fitxa.')}</p></div>
      <div class="ev-imp-kpis"><span><b>${lista.length}</b>${acL('familias', 'famílies')}</span>${puedeJ ? `<span><b>${nJ}</b>${acL('familias de Jóvenes en acción', 'famílies de Joves en acció')}</span><span><b>${((men && men.data) || []).length}</b>${acL('jóvenes (niños/as)', 'joves (nens/es)')}</span>` : ''}${puedeR ? `<span><b>${nR}</b>Raíces</span>` : ''}${puedeJ && puedeR ? `<span><b>${nAm}</b>${acL('en los dos', 'als dos')}</span>` : ''}</div></div>
    <div class="fam-barra"><div class="imp-tabs" style="margin:0;">${tab('todas', acL('Todas', 'Totes'), lista.length)}${puedeJ ? tab('jovenes', '🌱 Jóvenes en acción', nJ) : ''}${puedeR ? tab('raices', '🌳 Raíces', nR) : ''}</div>
      <input type="search" placeholder="🔎 ${acL('Buscar familia…', 'Cercar família…')}" value="${escAttr(__famL.q)}" oninput="__famL.q=this.value;famPintar()">
      ${puedeJ ? `<button class="m4-btn m4-btn-pri" onclick="showScreen('jovenes');renderJovenesScreen('usuarios')">🌱 ${acL('Abrir Jóvenes en acción', 'Obrir Joves en acció')}</button><button class="m4-btn" onclick="showScreen('jovenes');renderJovenesScreen('impacto')">📈 ${acL('Impacto', 'Impacte')}</button><button class="m4-btn" onclick="jmAbrir({audiencia:'todas'})">📲 ${acL('Escribir a todas', 'Escriure a totes')}</button>` : ''}
      ${puedeR ? `<button class="m4-btn" onclick="showScreen('raices');renderRaices('familias')">🌳 ${acL('Abrir Raíces', 'Obrir Raíces')}</button>` : ''}
      ${IS_ADMIN ? (__famL.modoSel ? `<button class="m4-btn m4-btn-pri" onclick="famAsignarAbrir([...__famL.sel])">👥 ${acL('Asignar las marcadas', 'Assignar les marcades')} (<span id="fam-sel-n">${__famL.sel.size}</span>)</button><button class="link-btn" onclick="__famL.modoSel=false;__famL.sel=new Set();renderFamiliasLogos()">${acL('Cancelar', 'Cancel·lar')}</button>` : `<button class="m4-btn" onclick="__famL.modoSel=true;renderFamiliasLogos()">☑ ${acL('Asignar varias', 'Assignar-ne diverses')}</button>`) : ''}</div>
    ${IS_ADMIN && !window.__famAsig ? `<div class="info-box info-box-gold" style="margin-bottom:10px;">${acL('Para que cada técnico vea solo sus familias falta ejecutar en Supabase el SQL-86 «familias-asignaciones». Mientras tanto, cada equipo ve todas las de su programa.', 'Perquè cada tècnic vegi només les seves famílies cal executar a Supabase l\'SQL-86 «familias-asignaciones». Mentrestant, cada equip veu totes les del seu programa.')}</div>` : ''}
    ${IS_ADMIN && window.__famAsig ? `<p class="subtle" style="font-size:12.5px;margin:0 0 10px;">🔒 ${acL('Cada técnico ve solo las familias que tiene asignadas (si se comparten, las ven todos los asignados). Tú las ves todas.', 'Cada tècnic veu només les famílies que té assignades (si es comparteixen, les veuen tots els assignats). Tu les veus totes.')}</p>` : ''}
    <div id="fam-lista"></div>`;
  famPintar();
}

// ← 08-intranet.js
function famPintar(){
  const host = document.getElementById('fam-lista'); if(!host) return;
  const q = normTxt(String(__famL.q || '').trim()), f = __famL.filtro;
  const vis = __famL.lista.filter(x => (f === 'todas' || (f === 'jovenes' && (x.jov || x.jovLibre)) || (f === 'raices' && x.ra)) && (!q || normTxt(x.nombre).includes(q)));
  host.innerHTML = vis.length ? vis.map(x => {
    const tel = String(x.tel || '').replace(/[^\d+]/g, '');
    return `<div class="fam-card">
      <div class="fam-card-c"><strong>${IS_ADMIN && __famL.modoSel ? `<input type="checkbox" class="fam-sel" ${__famL.sel.has(x.clave) ? 'checked' : ''} onchange="famSelToggle('${x.clave}', this.checked)"> ` : ''}👨‍👩‍👧 ${acL('Familia', 'Família')} ${escAttr(x.nombre)}</strong>
        <div class="fam-chips">${x.jov || x.jovLibre ? '<span class="chip good">🌱 Jóvenes en acción</span>' : ''}${x.pl ? '<span class="chip gold">Petit Lleure</span>' : ''}${x.jovLibre ? `<span class="chip off">${acL('sin cuenta en Acompanya', 'sense compte a Acompanya')}</span>` : ''}${x.ra ? `<span class="chip gold">🌳 Raíces · ${escAttr(x.ra.codigo || '')}</span>` : ''}<span class="chip off">${x.nMen} ${x.nMen === 1 ? acL('menor', 'menor') : acL('menores', 'menors')}</span>${tel ? `<span class="chip off">📞 ${escAttr(x.tel)}</span>` : ''}${famAsigChips(x.clave)}</div>
        ${x.jov ? `<div class="ev-chips">${evChips(x.ev)}</div>` : ''}</div>
      <div class="fam-acc">
        ${tel ? `<a class="m4-btn" href="tel:${escAttr(tel)}" ${x.jov ? `onclick="jaContacto('${x.jov}','telefono')"` : ''}>📞 ${acL('Llamar', 'Trucar')}</a><a class="m4-btn" style="color:#1E9E52;" href="${chWaLink(x.tel, '')}" target="_blank" rel="noopener" ${x.jov ? `onclick="jaContacto('${x.jov}','whatsapp')"` : ''}>🟢 WhatsApp</a>` : ''}
        ${x.jov ? `<button class="m4-btn" onclick="jmAbrir({familiaId:'${x.jov}',audiencia:'una'})">📲 Acompanya</button><button class="m4-btn m4-btn-pri" onclick="evJovenesAbrir('${x.jov}')">📈 ${acL('Evaluar', 'Avaluar')}</button><button class="m4-btn" onclick="verPersonaStaff('${x.jov}','familias')">👤 ${acL('Ficha', 'Fitxa')}</button>` : ''}
        ${x.jovLibre ? `<button class="m4-btn m4-btn-pri" onclick="window.__jus=window.__jus||{};window.__jus.q=${escAttr(JSON.stringify(x.nombre))};window.__jus.solo='todos';showScreen('jovenes');renderJovenesScreen('usuarios')">🌱 ${acL('Ver sus jóvenes', 'Veure els seus joves')}</button>` : ''}
        ${x.ra ? `<button class="m4-btn" onclick="showScreen('raices');renderRaices('familia','${x.ra.id}')">🌳 ${acL('Ficha Raíces', 'Fitxa Raíces')}</button>` : ''}
        ${IS_ADMIN ? `<button class="m4-btn" onclick="famAsignarAbrir(['${x.clave}'])">👥 ${acL('Técnicos', 'Tècnics')}</button>` : ''}</div></div>`;
  }).join('') : `<div class="empty-note">${__famL.lista.length ? acL('Ninguna familia con este filtro.', 'Cap família amb aquest filtre.') : (!IS_ADMIN && window.__famAsig) ? acL('La administración todavía no te ha asignado ninguna familia.', 'L\'administració encara no t\'ha assignat cap família.') : acL('Todavía no hay familias. Las familias de Jóvenes en acción aparecen cuando registran a sus hijos/as en Logos Acompanya.', 'Encara no hi ha famílies. Les famílies de Joves en acció apareixen quan registren els seus fills/es a Logos Acompanya.')}</div>`;
}
;window.__modulosListos && window.__modulosListos('familias');
