// Módulo «contenidos» de Logos Intranet v328 · se carga solo cuando hace falta (fase 2)
// ← 01-intranet.js
async function renderFormacionesScreen(){
  const cont = document.getElementById('formaciones-content'); if(!cont) return;
  const ca = LANG_I === 'ca';
  const puedeGestionar = IS_ADMIN || IS_RRHH;
  cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const { data, error } = await sb.from('formaciones_enlaces').select('*').order('categoria', { ascending: true }).order('orden', { ascending: true }).order('creado_en', { ascending: true });
  if(error){
    cont.innerHTML = `<div class="auth-error">${/formaciones_enlaces|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL 26 en Supabase para activar las formaciones.', 'Cal executar l\'SQL 26 a Supabase per activar les formacions.') : escAttr(error.message)}</div>`;
    return;
  }
  window.__formEnlaces = data || [];
  const visibles = (data || []).filter(f => f.activo !== false || puedeGestionar);
  const porCat = {};
  visibles.forEach(f => { const k = (f.categoria || '').trim() || acL('Otras formaciones', 'Altres formacions'); (porCat[k] = porCat[k] || []).push(f); });
  const cats = Object.keys(porCat).sort((a, b) => a.localeCompare(b));
  const tarjeta = f => `<div class="panel-card" style="margin:0 0 8px;${f.activo === false ? 'opacity:.55;' : ''}">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;">
        <div style="min-width:0;"><strong>${escAttr(f.titulo)}</strong>${f.activo === false ? ` <span class="chip off">${acL('Oculta', 'Oculta')}</span>` : ''}${f.descripcion ? `<div class="subtle" style="font-size:12.5px;margin:3px 0 0;">${escAttr(f.descripcion)}</div>` : ''}</div>
        <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;"><a class="primary-btn" style="width:auto;margin:0;padding:7px 14px;text-decoration:none;font-size:13px;" href="${escAttr(f.url)}" target="_blank" rel="noopener noreferrer">${acL('Abrir', 'Obrir')} ↗</a>
        ${puedeGestionar ? `<button class="link-btn" style="font-size:11.5px;" onclick="formacionAlternar('${f.id}', ${f.activo === false})">${f.activo === false ? acL('Mostrar', 'Mostrar') : acL('Ocultar', 'Ocultar')}</button><button class="link-btn" style="font-size:11.5px;color:var(--alert);" onclick="formacionBorrar('${f.id}')">${acL('Borrar', 'Esborrar')}</button>` : ''}</span></div></div>`;
  cont.innerHTML = `
    <h2 class="screen-title">🎓 ${acL('Formaciones', 'Formacions')}</h2>
    <p class="subtle" style="margin:0 0 14px;">${acL('Enlaces a las formaciones que recomienda Logos. Se abren en una pestaña nueva.', 'Enllaços a les formacions que recomana Logos. S\'obren en una pestanya nova.')}</p>
    ${cats.length ? cats.map(k => `<details class="plegable" style="margin-bottom:10px;" open><summary>📂 ${escAttr(k)} <span class="chip">${porCat[k].length}</span></summary><div style="padding-top:8px;">${porCat[k].map(tarjeta).join('')}</div></details>`).join('') : `<div class="empty-note">${acL('Todavía no hay formaciones publicadas.', 'Encara no hi ha formacions publicades.')}</div>`}
    ${puedeGestionar && visibles.length ? `<div class="panel-card" style="background:#E7ECFF;border-color:#33449E;margin:14px 0;"><strong>🎥 ${acL('Pasar estas formaciones al Aula Virtual del equipo', 'Passar aquestes formacions a l\'Aula Virtual de l\'equip')}</strong><p class="subtle" style="margin:4px 0 8px;font-size:12.5px;">${acL('Crea un curso para el equipo con un módulo por categoría y cada enlace como contenido, para que cada persona vea su progreso en «Mi formación». Esta lista no se borra.', 'Crea un curs per a l\'equip amb un mòdul per categoria i cada enllaç com a contingut, perquè cada persona vegi el seu progrés a «La meva formació». Aquesta llista no s\'esborra.')}</p><button class="primary-btn" style="width:auto;margin:0;background:#33449E;" onclick="formacionesAlAula()">📥 ${acL('Pasar al Aula Virtual', 'Passar a l\'Aula Virtual')}</button></div>` : ''}
    ${puedeGestionar ? `
    <div class="panel-card" style="margin-top:16px;background:var(--ochre-soft);border-color:var(--ochre);">
      <h3 style="margin-top:0;color:#7A4A1F;">➕ ${acL('Añadir formaciones', 'Afegir formacions')}</h3>
      <div class="field"><label>${acL('Una formación', 'Una formació')}</label>
        <input type="text" id="form-e-titulo" placeholder="${acL('Título', 'Títol')}" style="margin-bottom:6px;">
        <input type="url" id="form-e-url" placeholder="https://…" style="margin-bottom:6px;">
        <input type="text" id="form-e-cat" list="form-e-cats" placeholder="${acL('Categoría (opcional, ej.: Informática)', 'Categoria (opcional, ex.: Informàtica)')}" style="margin-bottom:6px;"><datalist id="form-e-cats">${cats.map(k => `<option value="${escAttr(k)}">`).join('')}</datalist>
        <input type="text" id="form-e-desc" placeholder="${acL('Descripción (opcional)', 'Descripció (opcional)')}"></div>
      <button class="primary-btn" style="width:auto;margin:0 0 14px;" onclick="formacionAnadir()">${acL('Añadir', 'Afegir')}</button>
      <div class="field"><label>${acL('O pega varias de golpe', 'O enganxa\'n diverses de cop')}</label>
        <textarea id="form-e-masivo" rows="5" placeholder="${acL('Una por línea:\nTítulo | https://enlace | Categoría\no solo el enlace', 'Una per línia:\nTítol | https://enllaç | Categoria\no només l\'enllaç')}"></textarea></div>
      <button class="primary-btn" style="width:auto;margin:0;background:var(--gold);" onclick="formacionAnadirVarias()">${acL('Añadir todas', 'Afegir-les totes')}</button>
    </div>` : ''}`;
}

// ← 01-intranet.js
async function renderHorasEquipo(){
  const host = document.getElementById('adm-horas-equipo'); if(!host) return;
  const ahora = new Date(), dia = hrDiaSemanaJS(ahora);
  const lunes = new Date(ahora); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - (dia - 1));
  const mes1 = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const nSem = window.__hsSemanas || 12;
  const desdeHist = new Date(lunes); desdeHist.setDate(desdeHist.getDate() - 7 * (nSem - 1));
  const hastaCitas = new Date(lunes); hastaCitas.setDate(hastaCitas.getDate() + 14);   // + las 2 semanas siguientes (citas ya pedidas)
  const desde = new Date(Math.min(desdeHist, lunes, mes1));
  const [fr, hc, st, ph, ci, ha] = await Promise.all([
    sb.from('fichajes').select('tecnico_email, entrada, salida').gte('entrada', desde.toISOString()),
    sb.from('horas_contrato').select('*'),
    sb.from('staff').select('email, nombre, activo'),
    HR_OK ? sb.from('personal_horarios').select('persona_email, dia, desde, hasta').then(r => r, () => ({ data: [] })) : Promise.resolve({ data: [] }),
    sb.from('citas').select('fecha, hora, estado, tecnico_email, tecnico2_email').gte('fecha', isoLocal(desdeHist)).lt('fecha', isoLocal(hastaCitas)).then(r => r.error ? sb.from('citas').select('fecha, hora, estado, tecnico_email').gte('fecha', isoLocal(desdeHist)).lt('fecha', isoLocal(hastaCitas)) : r, () => ({ data: [] })),
    sb.from('horario_atencion').select('duracion_cita_minutos').eq('id', 1).maybeSingle().then(r => r, () => ({ data: null }))
  ]);
  window.__hsDatos = { fr: fr.data || [], ph: ph.data || [], ci: (ci && ci.data) || [], dur: Number((ha && ha.data || {}).duracion_cita_minutos) || 45, lunes, nSem, ahora };
  if(hc.error){
    host.innerHTML = `<div class="auth-error">${/horas_contrato|schema cache|does not exist/i.test(hc.error.message || '') ? acL('Falta ejecutar el SQL 28 en Supabase para ver las horas del equipo.', 'Cal executar l\'SQL 28 a Supabase per veure les hores de l\'equip.') : escAttr(hc.error.message)}</div>`;
    return;
  }
  const semana = {}, mes = {};
  (fr.data || []).forEach(f => {
    const e = String(f.tecnico_email || '').toLowerCase(), ini = new Date(f.entrada), fin = fichajeFin(f, ahora);
    const m = Math.max(0, (fin - ini) / 60000);
    if(ini >= mes1) mes[e] = (mes[e] || 0) + m;
    if(ini >= lunes) semana[e] = (semana[e] || 0) + m;
  });
  const contrato = {}; (hc.data || []).forEach(h => { contrato[String(h.email).toLowerCase()] = h; });
  const personas = {};
  (st.data || []).filter(x => x.activo !== false).forEach(x => { personas[String(x.email).toLowerCase()] = x.nombre || x.email; });
  if(!(st.data || []).length) Object.keys(contrato).forEach(e => { if(!personas[e]) personas[e] = contrato[e].nombre || e; });   // v282: solo personas del equipo (no correos antiguos o repetidos)
  const emails = Object.keys(personas).sort((a, b) => personas[a].localeCompare(personas[b]));
  const total = emails.reduce((s, e) => s + (Number((contrato[e] || {}).horas_semana) || 0), 0);
  window.__hsPersonas = personas; window.__hsContrato = contrato;
  const fila = e => {
    const c = contrato[e], h = c ? Number(c.horas_semana) : null, sem = semana[e] || 0;
    const pct = h ? Math.min(100, Math.round(sem / (h * 60) * 100)) : 0;
    return `<div class="panel-card" style="margin:0 0 8px;">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
        <strong>${escAttr(personas[e])}</strong>
        <span style="display:flex;gap:6px;align-items:center;font-size:13px;">${acL('Contrato', 'Contracte')}: <input type="number" min="0" max="60" step="0.5" id="hc-${escAttr(e)}" value="${h ?? ''}" placeholder="—" style="width:70px;padding:4px 6px;"> ${acL('h/semana', 'h/setmana')}
          <button class="link-btn" style="font-size:12px;" onclick="guardarHorasContrato('${escAttr(e)}')">💾</button></span></div>
      <div style="margin:8px 0 4px;height:8px;background:#e8e4d8;border-radius:4px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:${pct >= 100 ? 'var(--ochre)' : 'var(--gold,#C99A2E)'};"></div></div>
      <div class="subtle" style="font-size:12.5px;margin:0;">${acL('Esta semana', 'Aquesta setmana')}: <strong>${hrFmtMin(sem)}</strong>${h ? ` ${acL('de', 'de')} ${h} h` : ''} · ${acL('Este mes', 'Aquest mes')}: <strong>${hrFmtMin(mes[e] || 0)}</strong></div>
      ${hsDetalleHtml(e)}</div>`;
  };
  host.innerHTML = `<h3 style="margin:14px 0 6px;">⏱️ ${acL('Horas por persona', 'Hores per persona')}</h3>
    <div class="hs-barra">
      <label>${acL('Historial de', 'Historial de')} <select onchange="window.__hsSemanas=Number(this.value);recargarSinSaltar('adm-horas-equipo', renderHorasEquipo)">${[4, 8, 12, 26, 52].map(n => `<option value="${n}"${n === nSem ? ' selected' : ''}>${n} ${acL('semanas', 'setmanes')}</option>`).join('')}</select></label>
      <button class="link-btn" onclick="hsExportar('', 'xlsx')">⬇️ ${acL('Excel de todo el equipo', 'Excel de tot l\'equip')}</button>
      <button class="link-btn" onclick="hsExportar('', 'pdf')">⬇️ ${acL('PDF de todo el equipo', 'PDF de tot l\'equip')}</button>
    </div>
    <p class="subtle" style="margin:0 0 10px;font-size:12.5px;">${acL('Las horas hechas salen de los fichajes (la semana empieza el lunes). El contrato lo puedes cambiar aquí.', 'Les hores fetes surten dels fitxatges (la setmana comença el dilluns). El contracte el pots canviar aquí.')} ${acL('Total contratado', 'Total contractat')}: <strong>${total} h/${acL('semana', 'setmana')}</strong>.</p>
    ${emails.map(fila).join('') || `<div class="empty-note">${acL('Sin personas.', 'Sense persones.')}</div>`}`;
}

// ← 01-intranet.js
function fmComo(f, p){ const m = f[p + '_modo']; if(p === 'salida' && !f.salida) return ''; if(m === 'sala') return 'Oficina · ' + (f[p + '_puesto'] || 'sala'); if(m === 'puesto') return 'Ordenador de la oficina'; if(m === 'validado') return 'Validado (' + (f[p + '_puesto'] || '') + ')'; if(m === 'fuera') return 'Fuera: ' + (f[p + '_motivo'] || ''); if(m === 'oficina') return 'Oficina (ubicación)'; return 'Sin ubicación'; }

// ← 01-intranet.js
async function fmDatos(mes, email){
  const ini = new Date(mes + '-01T00:00:00'), fin = new Date(ini.getFullYear(), ini.getMonth() + 1, 1);
  let q = sb.from('fichajes').select('*').gte('entrada', ini.toISOString()).lt('entrada', fin.toISOString()).order('entrada', { ascending: true });
  if(email) q = q.eq('tecnico_email', email);
  const [fr, hc, st] = await Promise.all([q, sb.from('horas_contrato').select('*').then(r => r, () => ({ data: [] })), sb.from('staff').select('email, nombre, activo').then(r => r, () => ({ data: [] }))]);
  if(fr.error) throw fr.error;
  const nombres = {}; ((st && st.data) || []).forEach(x => { nombres[String(x.email).toLowerCase()] = x.nombre || x.email; });
  const contrato = {}; ((hc && hc.data) || []).forEach(h => { contrato[String(h.email).toLowerCase()] = Number(h.horas_semana) || null; });
  const ahora = new Date(), F = sinBorrados(fr.data || []);
  // días laborables (lunes a viernes) del mes, hasta hoy si es el mes en curso
  let lab = 0; for(let d = new Date(ini); d < fin && d <= ahora; d.setDate(d.getDate() + 1)){ const w = d.getDay(); if(w >= 1 && w <= 5) lab++; }
  const por = {};
  F.forEach(f => { const e = String(f.tecnico_email).toLowerCase(); const x = por[e] = por[e] || { e, nombre: nombres[e] || f.tecnico_email, min: 0, dias: new Set(), n: 0, auto: 0, cambios: 0, sinUb: 0 };
    x.min += Math.max(0, (fichajeFin(f, ahora) - new Date(f.entrada)) / 60000); x.dias.add(isoLocal(new Date(f.entrada))); x.n++;
    if(f.cerrado_automaticamente) x.auto++; if(/Corregido por|Justificado por|corregida por/i.test(f.nota || '')) x.cambios++;
    if(!['sala', 'puesto', 'validado', 'fuera', 'oficina'].includes(f.entrada_modo || '')) x.sinUb++; });
  const filas = Object.values(por).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)))
    .map(x => { const c = contrato[x.e]; const prev = c ? Math.round(c * 60 * lab / 5) : null; return Object.assign(x, { contrato: c, prevMin: prev, dif: prev == null ? null : Math.round(x.min - prev) }); });
  return { mes, ini, fin, F, filas, lab, nombres };
}

// ← 01-intranet.js
async function fmPintar(mes){
  if(mes) window.__fmMes = mes;
  const host = document.getElementById('fm-host'); if(!host) return;
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  let D; try { D = await fmDatos(window.__fmMes); } catch(e){ host.innerHTML = `<div class="auth-error">${escAttr(e.message || e)}</div>`; return; }
  const mesTxt = D.ini.toLocaleDateString(TI[LANG_I].localeFecha, { month: 'long', year: 'numeric' });
  host.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0;">
      <label class="subtle" style="margin:0;font-size:13px;">${acL('Mes', 'Mes')} <input type="month" value="${D.mes}" max="${isoLocal().slice(0, 7)}" onchange="fmPintar(this.value)" style="width:auto;margin:0 0 0 4px;"></label>
      <button class="sv-btn pri" onclick="fmExcel('', '${D.mes}')">⬇️ ${acL('Excel del mes (todo el equipo)', 'Excel del mes (tot l\'equip)')}</button>
      <span class="subtle" style="margin:0;font-size:12px;">${D.lab} ${acL('días laborables', 'dies laborables')}${D.mes === isoLocal().slice(0, 7) ? ' ' + acL('hasta hoy', 'fins avui') : ''}</span></div>
    ${D.filas.length ? `<div class="imp-tabla-w"><table class="imp-tabla"><thead><tr><th>${acL('Persona', 'Persona')}</th><th>${acL('Días', 'Dies')}</th><th>${acL('Horas fichadas', 'Hores fitxades')}</th><th>${acL('Previstas (contrato)', 'Previstes (contracte)')}</th><th>${acL('Diferencia', 'Diferència')}</th><th>${acL('Salidas olvidadas', 'Sortides oblidades')}</th><th>${acL('Corregidos', 'Corregits')}</th><th></th></tr></thead>
      <tbody>${D.filas.map(x => `<tr><td>${escAttr(x.nombre)}</td><td>${x.dias.size}</td><td><strong>${hrFmtMin(x.min)}</strong></td><td>${x.prevMin == null ? '—' : hrFmtMin(x.prevMin)}</td><td style="color:${x.dif == null ? 'inherit' : x.dif >= 0 ? '#17663A' : 'var(--alert)'};font-weight:700;">${x.dif == null ? '—' : hsDif(x.dif)}</td><td>${x.auto || '—'}</td><td>${x.cambios || '—'}</td><td><button class="link-btn" style="font-size:12px;" onclick="fmExcel('${escAttr(x.e)}', '${D.mes}')">⬇️ Excel</button></td></tr>`).join('')}</tbody>
      <tfoot><tr><td><strong>Total</strong></td><td></td><td><strong>${hrFmtMin(D.filas.reduce((t, x) => t + x.min, 0))}</strong></td><td colspan="5"></td></tr></tfoot></table></div>
      <p class="subtle" style="font-size:11.5px;margin:6px 0 0;">${acL('Previstas = horas de contrato por semana × días laborables del mes ÷ 5. Sin contrato apuntado sale «—».', 'Previstes = hores de contracte per setmana × dies laborables del mes ÷ 5. Sense contracte apuntat surt «—».')} ${escAttr(mesTxt)}.</p>`
      : `<div class="empty-note">${acL('No hay fichajes este mes.', 'No hi ha fitxatges aquest mes.')}</div>`}`;
}

// ← 01-intranet.js
async function fmExcel(email, mes){
  mes = mes || window.__fmMes || isoLocal().slice(0, 7);
  if(!window.ExcelJS){ alert(acL('No se ha podido cargar el generador de Excel. Recarga la página.', 'No s\'ha pogut carregar el generador d\'Excel. Recarrega la pàgina.')); return; }
  let D; try { D = await fmDatos(mes, email || null); } catch(e){ alert(e.message || e); return; }
  const mesTxt = D.ini.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  const quien = email ? (D.nombres[String(email).toLowerCase()] || email) : 'Todo el equipo';
  const AZUL = 'FF1E3F66', ORO = 'FFF2BC2C', GRIS = 'FF5D6B82', BORDE = 'FFC9D6E6', ZEBRA = 'FFF6F8FB', AZUL2 = 'FFE8EEF6';
  const fino = { style: 'thin', color: { argb: BORDE } }, caja = { top: fino, left: fino, bottom: fino, right: fino };
  const libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.calcProperties = { fullCalcOnLoad: true };
  const cab = (h, fila, textos) => { textos.forEach((t, i) => { const c = h.getCell(fila, i + 1); c.value = t; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = caja; }); h.getRow(fila).height = 30; };
  const titulo = (h, t, sub, ancho) => { h.mergeCells(1, 1, 1, ancho); const a = h.getCell(1, 1); a.value = t; a.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; a.alignment = { vertical: 'middle', indent: 1 }; h.getRow(1).height = 30;
    h.mergeCells(2, 1, 2, ancho); const b = h.getCell(2, 1); b.value = sub; b.font = { italic: true, size: 10, color: { argb: GRIS } }; for(let c = 1; c <= ancho; c++) h.getCell(3, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORO } }; h.getRow(3).height = 4; };
  // Detalle
  const DT = libro.addWorksheet('Detalle', { views: [{ state: 'frozen', ySplit: 1 }] });
  cab(DT, 1, ['Persona', 'Fecha', 'Día', 'Entrada', 'Salida', 'Horas', 'Cómo fichó la entrada', 'Cómo fichó la salida', 'Salida olvidada', 'Nota']);
  const ahora = new Date();
  D.F.forEach((f, i) => { const e = new Date(f.entrada), s2 = f.salida ? new Date(f.salida) : null; const h = Math.round(Math.max(0, (fichajeFin(f, ahora) - e) / 3600000) * 100) / 100;
    const r = DT.addRow([D.nombres[String(f.tecnico_email).toLowerCase()] || f.tecnico_email, new Date(Date.UTC(e.getFullYear(), e.getMonth(), e.getDate())), e.toLocaleDateString('es-ES', { weekday: 'long' }), e.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }), s2 ? s2.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : 'en curso', h, fmComo(f, 'entrada'), fmComo(f, 'salida'), f.cerrado_automaticamente ? 'Sí' : '', f.nota || '']);
    r.eachCell({ includeEmpty: true }, c => { c.border = caja; c.font = { size: 10 }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }); });
  const n = D.F.length;
  const rt = DT.addRow(['TOTAL', '', '', '', '', { formula: `SUM(F2:F${n + 1})`, result: Math.round(D.F.reduce((t, f) => t + Math.max(0, (fichajeFin(f, ahora) - new Date(f.entrada)) / 3600000), 0) * 100) / 100 }]);
  rt.eachCell(c => { c.font = { bold: true, color: { argb: AZUL } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; c.border = { top: { style: 'medium', color: { argb: AZUL } } }; });
  DT.getColumn(2).numFmt = 'dd/mm/yyyy'; DT.getColumn(6).numFmt = '0.00';
  [24, 12, 12, 9, 10, 9, 30, 30, 10, 50].forEach((w, i) => { DT.getColumn(i + 1).width = w; });
  DT.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 10 } };
  // Resumen (fórmulas sobre Detalle)
  const RS = libro.addWorksheet('Resumen', { views: [{ showGridLines: false }] });
  titulo(RS, 'Fichajes de ' + mesTxt, `${quien} · ${D.lab} días laborables${mes === isoLocal().slice(0, 7) ? ' hasta hoy' : ''} · generado el ${new Date().toLocaleDateString('es-ES')} desde la Intranet de Logos`, 7);
  cab(RS, 5, ['Persona', 'Días fichados', 'Horas fichadas', 'Contrato (h/semana)', 'Horas previstas', 'Diferencia (h)', 'Salidas olvidadas']);
  const rngP = `Detalle!$A$2:$A$${n + 1}`, rngH = `Detalle!$F$2:$F$${n + 1}`, rngO = `Detalle!$I$2:$I$${n + 1}`;
  D.filas.forEach((x, k) => { const r = 6 + k, nom = String(x.nombre).replace(/"/g, '""');
    RS.getCell(r, 1).value = x.nombre; RS.getCell(r, 2).value = x.dias.size;
    RS.getCell(r, 3).value = { formula: `ROUND(SUMIFS(${rngH},${rngP},"${nom}"),2)`, result: Math.round(x.min / 60 * 100) / 100 };
    RS.getCell(r, 4).value = x.contrato ?? '';
    RS.getCell(r, 5).value = x.contrato ? { formula: `ROUND(D${r}*${D.lab}/5,2)`, result: Math.round(x.contrato * D.lab / 5 * 100) / 100 } : '';
    RS.getCell(r, 6).value = x.contrato ? { formula: `ROUND(C${r}-E${r},2)`, result: Math.round((x.min / 60 - x.contrato * D.lab / 5) * 100) / 100 } : '';
    RS.getCell(r, 7).value = { formula: `COUNTIFS(${rngP},"${nom}",${rngO},"Sí")`, result: x.auto };
    for(let c = 1; c <= 7; c++){ const cl = RS.getCell(r, c); cl.border = caja; cl.font = { size: 10.5, bold: c === 3 }; if(c > 1) cl.alignment = { horizontal: 'center' }; if(k % 2) cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; if([3, 5, 6].includes(c)) cl.numFmt = '0.00'; } });
  const rT = 6 + D.filas.length;
  RS.getCell(rT, 1).value = 'Total';
  [2, 3, 5, 6, 7].forEach(c => { RS.getCell(rT, c).value = { formula: `SUM(${String.fromCharCode(64 + c)}6:${String.fromCharCode(64 + c)}${rT - 1})` }; });
  for(let c = 1; c <= 7; c++){ const cl = RS.getCell(rT, c); cl.font = { bold: true, color: { argb: AZUL } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; cl.border = { top: { style: 'medium', color: { argb: AZUL } }, bottom: fino }; if(c > 1){ cl.alignment = { horizontal: 'center' }; cl.numFmt = '0.00'; } }
  RS.getCell(rT + 2, 1).value = 'Horas previstas = contrato semanal × días laborables ÷ 5. Las horas de «Detalle» son las de cada fichaje; si se corrige una, el resumen se recalcula.';
  RS.getCell(rT + 2, 1).font = { italic: true, size: 9, color: { argb: GRIS } };
  RS.columns = [{ width: 28 }, { width: 12 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }];
  RS.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }; DT.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  // v277 · Horas por semana de cada técnico (lunes a domingo), con totales
  RS.getCell(5, 8).value = 'Horas (h y min)'; { const c = RS.getCell(5, 8); c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = caja; }
  const hm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
  for(let r = 6; r <= rT; r++){ const hv = r < rT ? Math.round(D.filas[r - 6].min) / 60 : D.filas.reduce((t, x) => t + x.min, 0) / 60;
    const c = RS.getCell(r, 8); c.value = { formula: `INT(ROUND(C${r}*60,0)/60)&" h "&TEXT(MOD(ROUND(C${r}*60,0),60),"00")&" min"`, result: hm(hv) }; c.border = caja; c.alignment = { horizontal: 'center' }; c.font = { bold: true, size: 10.5, color: r === rT ? { argb: AZUL } : undefined };
    if(r === rT) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; else if((r - 6) % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }
  RS.getColumn(8).width = 16;
  const semanas = []; { const finMes = new Date(D.fin.getTime() - 86400000); let d = new Date(D.ini);
    while(d <= finMes){ const a = new Date(d), b = new Date(d); b.setDate(b.getDate() + ((7 - b.getDay()) % 7)); if(b > finMes) b.setTime(finMes.getTime()); semanas.push([a, b]); d = new Date(b); d.setDate(d.getDate() + 1); } }
  const SM = libro.addWorksheet('Horas por semana', { views: [{ showGridLines: false, state: 'frozen', xSplit: 1, ySplit: 5 }] });
  titulo(SM, 'Horas por semana · ' + mesTxt, quien + ' · semanas de lunes a domingo · horas decimales (7,50 = 7 h 30 min)', semanas.length + 2);
  const dm = x => x.getDate() + '/' + (x.getMonth() + 1);
  cab(SM, 5, ['Persona'].concat(semanas.map(([a, b], i) => `Semana ${i + 1}\n${dm(a)} – ${dm(b)}`)).concat(['Total del mes']));
  SM.getRow(5).height = 32;
  const rngF = `Detalle!$B$2:$B$${n + 1}`, DATEF = x => `DATE(${x.getFullYear()},${x.getMonth() + 1},${x.getDate()})`;
  D.filas.forEach((x, k) => { const r = 6 + k, nom = String(x.nombre).replace(/"/g, '""'), fx = D.F.filter(f => String(f.tecnico_email).toLowerCase() === x.e);
    SM.getCell(r, 1).value = x.nombre;
    semanas.forEach(([a, b], i) => { const b2 = new Date(b); b2.setDate(b2.getDate() + 1);
      const res = Math.round(fx.filter(f => { const e = new Date(f.entrada); return e >= a && e < b2; }).reduce((t, f) => t + Math.max(0, (fichajeFin(f, ahora) - new Date(f.entrada)) / 3600000), 0) * 100) / 100;
      SM.getCell(r, i + 2).value = { formula: `ROUND(SUMIFS(${rngH},${rngP},"${nom}",${rngF},">="&${DATEF(a)},${rngF},"<="&${DATEF(b)}),2)`, result: res }; });
    const cT = semanas.length + 2, L1 = String.fromCharCode(66), L2 = String.fromCharCode(64 + semanas.length + 1);
    SM.getCell(r, cT).value = { formula: `SUM(${L1}${r}:${L2}${r})`, result: Math.round(x.min / 60 * 100) / 100 };
    for(let c = 1; c <= cT; c++){ const cl = SM.getCell(r, c); cl.border = caja; cl.font = { size: 10.5, bold: c === 1 || c === cT }; if(c > 1){ cl.alignment = { horizontal: 'center' }; cl.numFmt = '0.00'; } if(k % 2) cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; } });
  { const rS = 6 + D.filas.length, cT = semanas.length + 2; SM.getCell(rS, 1).value = 'Total';
    for(let c = 2; c <= cT; c++){ const L = String.fromCharCode(64 + c); SM.getCell(rS, c).value = { formula: `SUM(${L}6:${L}${rS - 1})` }; }
    for(let c = 1; c <= cT; c++){ const cl = SM.getCell(rS, c); cl.font = { bold: true, color: { argb: AZUL } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; cl.border = { top: { style: 'medium', color: { argb: AZUL } }, bottom: fino }; if(c > 1){ cl.alignment = { horizontal: 'center' }; cl.numFmt = '0.00'; } } }
  SM.getColumn(1).width = 28; for(let c = 2; c <= semanas.length + 2; c++) SM.getColumn(c).width = 15;
  SM.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  libro._worksheets.filter(Boolean).forEach(w => { w.orderNo = w.name === 'Resumen' ? 0 : w.name === 'Horas por semana' ? 1 : 2; });
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Fichajes_' + (email ? String(quien).replace(/[^\wÀ-ÿ]+/g, '_') : 'equipo') + '_' + mes + '.xlsx');
}

// ← 01-intranet.js
function hsHorarioSemanalMin(e){
  const ph = (window.__hsDatos || {}).ph || [];
  const propio = ph.filter(f => f.persona_email && String(f.persona_email).toLowerCase() === e);
  const general = ph.filter(f => !f.persona_email);
  const tr = propio.length ? propio : (general.length ? general : (typeof HR_GENERAL_BASE !== 'undefined' ? HR_GENERAL_BASE : []));
  return { min: tr.reduce((s, t) => s + Math.max(0, hrMin(String(t.hasta).slice(0, 5)) - hrMin(String(t.desde).slice(0, 5))), 0), propio: !!propio.length };
}

// ← 01-intranet.js
function hsSemanas(e){
  const D = window.__hsDatos; if(!D) return [];
  const fmt = d => d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
  const h = (window.__hsContrato || {})[e], contrato = h ? Number(h.horas_semana) : null;
  const hor = hsHorarioSemanalMin(e);
  const out = [];
  for(let k = -2; k < D.nSem; k++){   // -2 y -1 = las 2 semanas siguientes (solo citas ya pedidas)
    const ini = new Date(D.lunes); ini.setDate(ini.getDate() - 7 * k); const fin = new Date(ini); fin.setDate(fin.getDate() + 7);
    const fich = D.fr.filter(f => String(f.tecnico_email || '').toLowerCase() === e && new Date(f.entrada) >= ini && new Date(f.entrada) < fin);
    const min = fich.reduce((s, f) => s + Math.max(0, (fichajeFin(f, D.ahora) - new Date(f.entrada)) / 60000), 0);
    const dias = new Set(fich.map(f => isoLocal(new Date(f.entrada)))).size;
    const citas = D.ci.filter(c => c.estado !== 'cancelada' && [c.tecnico_email, c.tecnico2_email].some(x => x && String(x).toLowerCase() === e) && c.fecha >= isoLocal(ini) && c.fecha < isoLocal(fin));
    const minCitas = citas.length * D.dur;
    const ref = contrato != null ? contrato * 60 : hor.min;
    out.push({ futura: k < 0, actual: k === 0, ini, txt: `${fmt(ini)}–${fmt(new Date(fin.getTime() - 86400000))}`, previstoMin: hor.min, contrato, min, dias, citas: citas.length, minCitas,
      dif: k < 0 ? null : Math.round(min - ref), pctCitas: hor.min ? Math.round(minCitas / hor.min * 100) : null });
  }
  return out;
}

// ← 01-intranet.js
function hsDif(m){ if(m == null) return ''; const a = Math.abs(m); return (m >= 0 ? '+' : '−') + Math.floor(a / 60) + ' h ' + String(a % 60).padStart(2, '0'); }

// ← 01-intranet.js
function hsDetalleHtml(e){
  const L = hsSemanas(e); if(!L.length) return '';
  const hor = hsHorarioSemanalMin(e);
  const pasadas = L.filter(w => !w.futura), tot = pasadas.reduce((s, w) => s + w.min, 0), media = pasadas.length ? tot / pasadas.length : 0;
  return `<details class="hs-det"><summary>📊 ${acL('Historial por semanas', 'Historial per setmanes')} <span class="subtle" style="margin:0;font-size:12px;">· ${acL('media', 'mitjana')} ${hrFmtMin(media)}/${acL('semana', 'setmana')} · ${acL('horario', 'horari')} ${hrFmtMin(hor.min)}${hor.propio ? '' : ' (' + acL('general', 'general') + ')'}</span></summary>
    <div class="hs-tabla-w"><table class="hs-tabla"><thead><tr><th>${acL('Semana', 'Setmana')}</th><th>${acL('Fichadas', 'Fitxades')}</th><th>${acL('Días', 'Dies')}</th><th>${acL('Diferencia', 'Diferència')}</th><th>${acL('Citas', 'Cites')}</th><th>${acL('Horas de citas', 'Hores de cites')}</th></tr></thead><tbody>
    ${L.map(w => `<tr class="${w.futura ? 'hs-fut' : ''}${w.actual ? ' hs-act' : ''}"><td>${w.txt}${w.actual ? ' · ' + acL('esta', 'aquesta') : ''}${w.futura ? ' · ' + acL('próxima', 'propera') : ''}</td><td>${w.futura ? '—' : hrFmtMin(w.min)}</td><td>${w.futura ? '—' : w.dias}</td><td class="${w.dif == null ? '' : (w.dif < -30 ? 'hs-neg' : (w.dif > 30 ? 'hs-pos' : ''))}">${w.futura || w.actual ? (w.actual ? '<span class="subtle" style="margin:0">' + acL('en curso', 'en curs') + '</span>' : '—') : hsDif(w.dif)}</td><td>${w.citas || '—'}</td><td>${w.citas ? hrFmtMin(w.minCitas) + (w.pctCitas != null ? ` <span class="subtle" style="margin:0">(${w.pctCitas} %)</span>` : '') : '—'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="subtle" style="font-size:11.5px;margin:6px 0 8px;">${acL('«Diferencia»: horas fichadas menos las del contrato (o las del horario si no hay contrato). «Horas de citas»: citas de esa semana × la duración de cada cita; el % es sobre su horario. Las próximas semanas solo enseñan las citas ya pedidas.', '«Diferència»: hores fitxades menys les del contracte (o les de l\'horari si no hi ha contracte). «Hores de cites»: cites d\'aquella setmana × la durada de cada cita; el % és sobre el seu horari. Les properes setmanes només ensenyen les cites ja demanades.')}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;"><button class="link-btn" onclick="hsExportar('${escAttr(e)}', 'xlsx')">⬇️ Excel</button><button class="link-btn" onclick="hsExportar('${escAttr(e)}', 'pdf')">⬇️ PDF</button></div>
  </details>`;
}

// ← 01-intranet.js
async function hsExportar(e, tipo){
  const personas = window.__hsPersonas || {}, emails = e ? [e] : Object.keys(personas).sort((a, b) => String(personas[a]).localeCompare(String(personas[b])));
  const cab = ['Persona', 'Semana', 'Contrato (h)', 'Horario (h)', 'Fichadas (h)', 'Días fichados', 'Diferencia (h)', 'Citas', 'Horas de citas', '% del horario en citas'];
  const h2 = m => m == null ? '' : Math.round(m / 60 * 100) / 100;
  const filas = [];
  emails.forEach(x => hsSemanas(x).forEach(w => filas.push([personas[x] || x, w.txt + (w.actual ? ' (en curso)' : '') + (w.futura ? ' (próxima)' : ''), w.contrato ?? '', h2(w.previstoMin), w.futura ? '' : h2(w.min), w.futura ? '' : w.dias, w.futura || w.actual ? '' : h2(w.dif), w.citas, h2(w.minCitas), w.pctCitas ?? ''])));
  const nom = (e ? String(personas[e] || e).replace(/[^\w\-]+/g, '_') : 'equipo') + '_horas_por_semana_' + isoLocal();
  if(tipo === 'pdf') await descargarPDFTabla('Horas por semana · ' + (e ? (personas[e] || e) : 'todo el equipo'), cab, filas, nom + '.pdf');
  else await descargarXLSX(cab, filas, nom + '.xlsx', 'Horas por semana');
}

// ← 01-intranet.js
async function guardarHorasContrato(email){
  const el = document.getElementById('hc-' + email); if(!el) return;
  const h = el.value === '' ? null : Number(el.value);
  if(h !== null && (isNaN(h) || h < 0 || h > 60)){ alert(acL('Pon un número de horas entre 0 y 60.', 'Posa un nombre d\'hores entre 0 i 60.')); return; }
  const nombre = (window.__mapaNombresTecnicos || __mapaNombresTecnicos || {})[email] || null;
  let r;
  if(h === null) r = await sb.from('horas_contrato').delete().eq('email', email).select();
  else r = await sb.from('horas_contrato').upsert({ email, ...(nombre ? { nombre } : {}), horas_semana: h, actualizado_por: CURRENT_USER.email, actualizado_en: new Date().toISOString() }, { onConflict: 'email' }).select();
  if(r.error){ alert(r.error.message); return; }
  if(h !== null && (!r.data || !r.data.length)){ alert(acL('No se pudo guardar (permisos).', 'No s\'ha pogut desar (permisos).')); return; }
  await recargarSinSaltar('adm-horas-equipo', renderHorasEquipo);
}

// ← 01-intranet.js
function acompUrlInstalar(){ const u = acompUrl(); return u + (u.includes('?') ? '&' : '?') + 'instalar=1'; }

// ← 01-intranet.js
function renderQrAppScreen(){
  const cont = document.getElementById('qrapp-content'); if(!cont) return;
  cont.innerHTML = `
    <h2 class="screen-title">📲 ${acL('QR para instalar Logos Acompanya', 'QR per instal·lar Logos Acompanya')}</h2>
    <p class="subtle" style="margin:0 0 14px;">${acL('Quien escanee este código con el móvil entra en Logos Acompanya y se le propone instalar la aplicación en su pantalla de inicio.', 'Qui escanegi aquest codi amb el mòbil entra a Logos Acompanya i se li proposa instal·lar l\'aplicació a la pantalla d\'inici.')}</p>
    <div class="panel-card" style="text-align:center;">
      <div id="qrapp-svg" style="width:240px;max-width:70%;margin:0 auto 10px;"></div>
      <div class="field" style="text-align:left;"><label>${acL('Dirección de Logos Acompanya', 'Adreça de Logos Acompanya')}</label>
        <input type="url" id="qrapp-url" value="${escAttr(acompUrl())}" oninput="qrAppActualizar()"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
        <button class="primary-btn" style="width:auto;margin:0;" onclick="qrAppImprimir()">🖨️ ${acL('Imprimir cartel', 'Imprimir cartell')}</button>
        <button class="primary-btn" style="width:auto;margin:0;background:var(--gold);" onclick="qrAppCompartir()">🔗 ${acL('Copiar / compartir enlace', 'Copiar / compartir enllaç')}</button></div>
    </div>`;
  qrAppActualizar(true);
}

// ← 01-intranet.js
function qrAppActualizar(sinGuardar){
  const i = document.getElementById('qrapp-url'); if(!i) return;
  let u = i.value.trim(); if(u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
  if(!sinGuardar){ try { localStorage.setItem('logos-acomp-url', u || ACOMP_URL_DEFECTO); } catch(e){} }
  const h = document.getElementById('qrapp-svg'); if(h) h.innerHTML = qrSvgDe(acompUrlInstalar(), 6) || `<span class="subtle">${acL('No se pudo cargar el generador de QR.', 'No s\'ha pogut carregar el generador de QR.')}</span>`;
}

// ← 01-intranet.js
async function qrAppCompartir(){
  const u = acompUrl();
  try { if(navigator.share){ await navigator.share({ title: 'Logos Acompanya', url: u }); return; } } catch(e){ return; }
  try { await navigator.clipboard.writeText(u); alert(acL('Enlace copiado.', 'Enllaç copiat.')); } catch(e){ prompt(acL('Copia el enlace:', 'Copia l\'enllaç:'), u); }
}

// ← 01-intranet.js
function qrAppImprimir(){
  const svg = qrSvgDe(acompUrlInstalar(), 8);
  if(!svg){ alert(acL('No se ha podido cargar el generador de QR.', 'No s\'ha pogut carregar el generador de QR.')); return; }
  const w = window.open('', '_blank');
  if(!w){ alert(acL('El navegador ha bloqueado la ventana de impresión. Permite las ventanas emergentes.', 'El navegador ha bloquejat la finestra d\'impressió. Permet les finestres emergents.')); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Logos Acompanya</title><style>
    body{font-family:Arial,sans-serif;margin:0;padding:28px;text-align:center;color:#16233F}
    h1{font-size:26px;margin:0 0 4px} h2{font-size:17px;margin:0 0 18px;font-weight:400;color:#555}
    .q{width:9cm;height:9cm;margin:0 auto 14px} .q svg{width:100%;height:100%}
    .p{display:flex;gap:18px;justify-content:center;text-align:left;font-size:14px;line-height:1.5;margin-top:10px}
    .p div{flex:1;max-width:8cm;border:1.5px solid #C99A2E;border-radius:10px;padding:10px 12px}
    .f{margin-top:18px;font-size:12px;color:#666}
    @media print{.no{display:none}}
  </style></head><body>
    <h1>Logos Acompanya</h1><h2>Instala la app en tu móvil · Instal·la l'app al teu mòbil</h2>
    <div class="q">${svg}</div>
    <div style="font-size:15px;font-weight:700;">Escanea el código con la cámara · Escaneja el codi amb la càmera</div>
    <div class="p">
      <div><strong>Android</strong><br>Chrome ⋮ → «Instalar aplicación» / «Instal·lar aplicació»</div>
      <div><strong>iPhone</strong><br>Safari → Compartir ⬆️ → «Añadir a pantalla de inicio» / «Afegir a la pantalla d'inici»</div>
    </div>
    <div class="f">Associació Logos · Projectes Socials · Carrer de la Pau del Protectorat, 14, Tarragona</div>
    <p class="no"><button onclick="window.print()">🖨️ Imprimir</button></p>
    <script>setTimeout(function(){window.print()},500)<\/script></body></html>`);
  w.document.close();
}

// ← 01-intranet.js
const SUBV_CORREO_AVISOS = 'bretxalogos@gmail.com';

// ← 01-intranet.js
function subvEtapasEnviadasTxt(f){
  const env = Array.isArray(f.avisos_enviados) ? f.avisos_enviados : [];
  const n = SUBV_ETAPAS.filter(e => env.includes(e.k)).map(e => LANG_I === 'ca' ? e.ca : e.es);
  return n.length ? '📧 ' + acL('Correo enviado:', 'Correu enviat:') + ' ' + n.join(' · ') : '';
}

// ← 01-intranet.js
async function subvCorreoPrueba(){
  const btn = document.getElementById('subv-prueba-btn'); if(btn){ btn.disabled = true; btn.textContent = acL('Enviando…', 'Enviant…'); }
  try {
    const res = await fetch(SUPABASE_URL + '/functions/v1/avisos-subvenciones', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (await tokenParaFunciones()), 'apikey': SUPABASE_KEY }, body: JSON.stringify({ prueba: true }) });
    let data = {}; try { data = await res.json(); } catch(e){}
    if(res.status === 404) alert(acL('Todavía no está instalada la función «avisos-subvenciones» en Supabase (mira la guía de instalación).', 'Encara no està instal·lada la funció «avisos-subvenciones» a Supabase (mira la guia d\'instal·lació).'));
    else if(!res.ok || data.error) alert('⚠️ ' + (data.error || ('Error ' + res.status)));
    else alert(data.enviados ? acL(`✅ Correo de prueba enviado a ${(data.a || []).join(', ')} con ${data.enviados} convocatoria(s).`, `✅ Correu de prova enviat a ${(data.a || []).join(', ')} amb ${data.enviados} convocatòria(es).`) : (data.mensaje || acL('No hay nada que avisar.', 'No hi ha res a avisar.')));
  } catch(e){ alert(acL('No se ha podido conectar con la función de avisos.', 'No s\'ha pogut connectar amb la funció d\'avisos.')); }
  if(btn){ btn.disabled = false; btn.textContent = '📧 ' + acL('Enviar correo de prueba', 'Enviar correu de prova'); }
}

// ← 01-intranet.js
const SUBV_FUENTES_BASE = [
  { titulo: 'Xarxanet · Finançament', organismo: 'Xarxanet.org', url: 'https://xarxanet.org/financament' }
];

// ← 01-intranet.js
const SUBV_ESTADOS = { seguimiento: ['En seguimiento', 'En seguiment'], abierta: ['Abierta', 'Oberta'], presentada: ['Presentada', 'Presentada'], concedida: ['Concedida', 'Concedida'], denegada: ['Denegada', 'Denegada'], cerrada: ['Cerrada', 'Tancada'] };

// ← 01-intranet.js
const SUBV_CATEGORIAS = ['Generalitat', 'Estado', 'Europa', 'Diputació y municipios', 'Fundaciones y empresas', 'Premios', 'Donaciones en especie', 'Otros'];

// ← 01-intranet.js
const SUBV_CAT_DON = 'Donaciones en especie';

// ← 01-intranet.js
function subvEsDon(f){ return (f && f.categoria) === SUBV_CAT_DON; }

// ← 01-intranet.js
function subvImporteNum(t){ const m = String(t || '').replace(/\u00a0/g, ' ').match(/\d{1,3}(?:[.\s]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/); if(!m) return 0; const n = Number(m[0].replace(/[.\s]/g, '').replace(',', '.')); return isFinite(n) ? n : 0; }

// ← 01-intranet.js
function subvPrioridad(f){
  if(subvEsDon(f)) return { n: 5, t: acL('Todo el año', 'Tot l\'any'), c: 'don' };
  const d = subvDias(subvPlazo(f));
  if(d === null) return { n: 4, t: acL('Sin fecha', 'Sense data'), c: 'sin' };
  if(d < 0) return { n: 9, t: acL('Vencida', 'Vençuda'), c: 'sin' };
  if(!f.fecha_limite) return { n: 3, t: acL('Prevista', 'Prevista'), c: 'p3' };
  if(d <= 15) return { n: 1, t: acL('Prioridad 1', 'Prioritat 1'), c: 'p1' };
  if(d <= 45) return { n: 2, t: acL('Prioridad 2', 'Prioritat 2'), c: 'p2' };
  return { n: 3, t: acL('Prioridad 3', 'Prioritat 3'), c: 'p3' };
}

// ← 01-intranet.js
function subvAccion(f){
  if(subvEsDon(f)){
    if(f.estado === 'presentada') return acL('Esperar respuesta (y llamar si tarda)', 'Esperar resposta (i trucar si triga)');
    if(f.estado === 'concedida') return acL('Recoger y apuntar lo recibido', 'Recollir i apuntar el que s\'ha rebut');
    return f.contacto_email ? acL('Enviar la carta de petición (1 clic)', 'Enviar la carta de petició (1 clic)') : acL('Buscar el correo de la entidad', 'Buscar el correu de l\'entitat');
  }
  if(f.estado === 'presentada') return acL('Esperar la resolución', 'Esperar la resolució');
  if(!f.fecha_limite) return acL('Vigilar: aún no se ha publicado', 'Vigilar: encara no s\'ha publicat');
  const sol = f.solicitud && Array.isArray(f.solicitud.apartados) && f.solicitud.apartados.length;
  if(!sol) return acL('Preparar la solicitud con IA', 'Preparar la sol·licitud amb IA');
  const faltan = subvDocs(f).filter(x => !x.ok).length;
  if(faltan) return acL(`Reunir ${faltan} documento${faltan === 1 ? '' : 's'}`, `Reunir ${faltan} document${faltan === 1 ? '' : 's'}`);
  if(subvAntes(f).length < SUBV_ANTES.length) return acL('Repasar «Antes de presentar»', 'Repassar «Abans de presentar»');
  return acL('Presentar y marcarla como presentada', 'Presentar i marcar-la com a presentada');
}

// ← 01-intranet.js
// v354 · Ideas del nuevo panel de Kizuna: entidad que pide, hora límite, contador en tiempo real,
//        pestañas Pendientes / Pedidas / Todas y «¿Pedida?» con un clic en el calendario.
const SUBV_ENTIDADES = [['logos', 'Associació Logos', 'Associació Logos'], ['joves', 'Joves en Acció', 'Joves en Acció'], ['otra', 'Otra entidad', 'Una altra entitat']];
function subvEntidadTxt(f){ const e = SUBV_ENTIDADES.find(x => x[0] === (f && f.entidad)); return e ? acL(e[1], e[2]) : acL('Associació Logos', 'Associació Logos'); }
function subvEntidadChip(f){ const k = (f && f.entidad) || 'logos'; return `<span class="sv-ent sv-ent-${escAttr(k)}">${k === 'joves' ? '🧡' : k === 'otra' ? '🏢' : '🏛️'} ${escAttr(subvEntidadTxt(f))}</span>`; }
function subvHora(f){ const h = String((f && f.hora_limite) || '').slice(0, 5); return /^\d{2}:\d{2}$/.test(h) ? h : ''; }
// Momento exacto del cierre (si no hay hora: a las 23:59)
function subvFin(f){ if(!f || !f.fecha_limite) return null; const h = subvHora(f) || '23:59'; const d = new Date(f.fecha_limite + 'T' + h + ':00'); return isNaN(d) ? null : d.getTime(); }
function subvQuedaTxt(fin){
  const ms = fin - Date.now();
  if(ms <= 0) return acL('cerrada', 'tancada');
  const min = Math.floor(ms / 60000), d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if(d >= 2) return acL(`quedan ${d} días`, `queden ${d} dies`);
  if(d === 1) return acL(`queda 1 día y ${h} h`, `queda 1 dia i ${h} h`);
  if(h >= 1) return acL(`quedan ${h} h ${m} min`, `queden ${h} h ${m} min`);
  return acL(`quedan ${m} min`, `queden ${m} min`);
}
function subvTick(){
  const els = document.querySelectorAll('[data-sv-fin]');
  if(!els.length){ clearInterval(window.__subvTimer); window.__subvTimer = null; return; }
  els.forEach(e => { const fin = Number(e.getAttribute('data-sv-fin')); e.textContent = subvQuedaTxt(fin); e.classList.toggle('sv-cerrada', fin <= Date.now()); });
}
function subvTickIniciar(){ if(!window.__subvTimer) window.__subvTimer = setInterval(subvTick, 30000); setTimeout(subvTick, 50); }
const subvPedida = f => ['presentada', 'concedida'].includes(f.estado);
// Barra de plazos (fichas de colores) + contador en tiempo real de lo que cierra en 7 días
function subvUrgentesHtml(conv){
  const vivas = conv.filter(f => !subvEsDon(f) && f.activo !== false && ['seguimiento', 'abierta'].includes(f.estado) && subvPlazo(f));
  const conD = vivas.map(f => ({ f, d: subvDias(subvPlazo(f)), fin: subvFin(f) })).filter(o => o.d !== null && o.d >= 0).sort((a, b) => a.d - b.d || (a.fin || 0) - (b.fin || 0));
  if(!conD.length) return '';
  const color = o => !o.f.fecha_limite ? 'gris' : o.d <= 7 ? 'roja' : o.d <= 30 ? 'naranja' : 'verde';
  const chips = conD.slice(0, 14).map(o => `<button type="button" class="sv-chip sv-chip-${color(o)}" onclick="subvSel('${o.f.id}');const d=document.getElementById('sv-det');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})">${o.f.fecha_limite ? '' : '≈ '}${escAttr(o.f.titulo)}: ${o.f.fecha_limite ? acL('cierra', 'tanca') : acL('prevista', 'prevista')} ${subvFecha(subvPlazo(o.f))}${subvHora(o.f) ? ' ' + subvHora(o.f) + 'h' : ''}${subvImporteNum(o.f.importe) ? ' (' + subvEur(subvImporteNum(o.f.importe)) + ')' : ''}</button>`).join('');
  const urg = conD.filter(o => o.f.fecha_limite && o.d <= 7);
  const total = urg.reduce((t, o) => t + subvImporteNum(o.f.importe), 0);
  setTimeout(subvTickIniciar, 0);
  return `<div class="sv-chips">${chips}</div>
    ${urg.length ? `<div class="sv-urg"><b>⏱️ ${acL('Contador en tiempo real', 'Comptador en temps real')}:</b> ${urg.map(o => `<button class="link-btn" onclick="subvSel('${o.f.id}');document.getElementById('sv-det').scrollIntoView({behavior:'smooth',block:'start'})"><b>${escAttr(o.f.titulo)}</b></button>${subvImporteNum(o.f.importe) ? ' (' + subvEur(subvImporteNum(o.f.importe)) + ')' : ''} ${acL('cierra el', 'tanca el')} ${subvFecha(o.f.fecha_limite)}${subvHora(o.f) ? ' ' + acL('a las', 'a les') + ' ' + subvHora(o.f) : ''} · <b data-sv-fin="${o.fin}">${subvQuedaTxt(o.fin)}</b>`).join(' · ')}
      ${total ? `<div style="margin-top:4px;"><b>${acL('En juego en estos plazos', 'En joc en aquests terminis')}: ${subvEur(total)}</b></div>` : ''}</div>` : ''}`;
}
async function subvPedidaToggle(id, ev){
  if(ev) ev.stopPropagation();
  const f = subvFila(id); if(!f) return;
  if(f.estado === 'concedida') return;
  if(f.estado === 'presentada'){
    if(!confirm(acL('¿Volver a ponerla como «pendiente» (no pedida)?', 'Tornar-la a posar com a «pendent» (no demanada)?'))) return;
    await subvGuardar(id, { estado: 'abierta', presentada_en: null }, true); return;
  }
  await subvMarcarPresentada(id);
}
function subvCalendarioHtml(conv){
  const st = window.__subv, filtro = st.calFiltro || 'pend';
  const activa = f => f.activo !== false;
  const pend = conv.filter(f => activa(f) && ['seguimiento', 'abierta'].includes(f.estado));
  const ped = conv.filter(f => activa(f) && subvPedida(f));
  const base = filtro === 'pedidas' ? ped : filtro === 'todas' ? pend.concat(ped) : pend;
  const filas = base.map(f => ({ f, p: subvPrioridad(f), d: subvDias(subvPlazo(f)), fin: subvFin(f) }))
    .sort((a, b) => (subvPedida(a.f) - subvPedida(b.f)) || a.p.n - b.p.n || (a.d === null ? 9e9 : a.d) - (b.d === null ? 9e9 : b.d));
  if(!pend.length && !ped.length) return '';
  const tab = (k, ic, t, n) => `<button type="button" class="sv-ftab${filtro === k ? ' on' : ''}" onclick="window.__subv.calFiltro='${k}';renderSubvencionesScreen()">${ic} ${t} (${n})</button>`;
  const resto = o => {
    if(subvPedida(o.f)) return o.f.estado === 'concedida' ? `<b style="color:#1E7A46;">🎉 ${acL('Concedida', 'Concedida')}</b>` : `<span class="subtle">${acL('Pedida', 'Demanada')}${o.f.presentada_en ? ' ' + subvFecha(o.f.presentada_en) : ''}</span>`;
    if(subvEsDon(o.f)) return acL('Abierto todo el año', 'Obert tot l\'any');
    if(o.d === null) return '—'; if(o.d < 0) return acL('Plazo terminado', 'Termini finalitzat');
    if(o.f.fecha_limite && o.d <= 2 && o.fin) return `<b class="sv-r-${o.p.c}" data-sv-fin="${o.fin}">${subvQuedaTxt(o.fin)}</b>`;
    const t = o.d === 0 ? acL('Hoy', 'Avui') : o.d === 1 ? acL('Mañana', 'Demà') : (o.f.fecha_limite ? '' : '≈ ') + o.d + ' ' + acL('días', 'dies'); return `<b class="sv-r-${o.p.c}">${t}</b>`; };
  const pedidaBtn = f => f.estado === 'concedida' ? `<span class="sv-ped sv-ped-ok">🎉 ${acL('Concedida', 'Concedida')}</span>`
    : subvPedida(f) ? `<button type="button" class="sv-ped sv-ped-ok" title="${acL('Tocar para volver a pendiente', 'Tocar per tornar a pendent')}" onclick="subvPedidaToggle('${f.id}', event)">✅ ${acL('Pedida', 'Demanada')}</button>`
    : `<button type="button" class="sv-ped" title="${acL('Tocar cuando ya se haya presentado', 'Tocar quan ja s\'hagi presentat')}" onclick="subvPedidaToggle('${f.id}', event)">⏳ ${acL('No pedida', 'No demanada')}</button>`;
  return `<div class="panel-card sv-cal">
    <h3>📅 ${acL('Calendario y prioridades', 'Calendari i prioritats')} <small>${acL('toca una fila para abrirla, o «No pedida» cuando ya se haya presentado', 'toca una fila per obrir-la, o «No demanada» quan ja s\'hagi presentat')}</small></h3>
    <div class="sv-ftabs">${tab('pend', '⏳', acL('Pendientes', 'Pendents'), pend.length)}${tab('pedidas', '✅', acL('Pedidas', 'Demanades'), ped.length)}${tab('todas', '📋', acL('Todas', 'Totes'), pend.length + ped.length)}</div>
    ${filas.length ? `<div class="sv-cal-w"><table>
      <thead><tr><th>${acL('Prioridad', 'Prioritat')}</th><th>${acL('Entidad que pide', 'Entitat que demana')}</th><th>${acL('Convocatoria', 'Convocatòria')}</th><th>${acL('Importe / qué pedimos', 'Import / què demanem')}</th><th>${acL('Fecha límite', 'Data límit')}</th><th>${acL('Tiempo restante', 'Temps restant')}</th><th>${acL('Siguiente paso', 'Següent pas')}</th><th>${acL('¿Pedida?', 'Demanada?')}</th></tr></thead>
      <tbody>${filas.map(o => `<tr class="${subvPedida(o.f) ? 'sv-tr-ped' : ''}" onclick="subvSel('${o.f.id}');const d=document.getElementById('sv-det');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});">
        <td><span class="sv-pri sv-pri-${o.p.c}">${o.p.t}</span></td>
        <td>${subvEntidadChip(o.f)}</td>
        <td><strong>${escAttr(o.f.titulo)}</strong><br><small class="subtle">${escAttr(o.f.organismo || '')}</small></td>
        <td>${escAttr(o.f.importe || '—')}</td>
        <td>${subvEsDon(o.f) ? '—' : (o.f.fecha_limite ? '<b>' + subvFecha(o.f.fecha_limite) + '</b>' + (subvHora(o.f) ? '<br><small>' + subvHora(o.f) + ' h</small>' : '') : (o.f.fecha_prevista ? '≈ ' + subvFecha(o.f.fecha_prevista) : '—'))}</td>
        <td>${resto(o)}</td>
        <td>${subvPedida(o.f) ? '' : escAttr(subvAccion(o.f))}</td>
        <td>${pedidaBtn(o.f)}</td></tr>`).join('')}</tbody>
    </table></div>` : `<p class="subtle" style="margin:6px 0;">${filtro === 'pedidas' ? acL('Todavía no hay ninguna pedida.', 'Encara no n\'hi ha cap de demanada.') : acL('No hay pendientes.', 'No n\'hi ha de pendents.')}</p>`}
    <p class="subtle" style="font-size:11.5px;margin:6px 0 0;">${acL('Prioridad 1: cierra en 15 días o menos · Prioridad 2: en 45 días · Prioridad 3: más adelante o con fecha aún prevista. Las fechas salen siempre de la convocatoria oficial.', 'Prioritat 1: tanca en 15 dies o menys · Prioritat 2: en 45 dies · Prioritat 3: més endavant o amb data encara prevista. Les dates surten sempre de la convocatòria oficial.')}</p>
  </div>`;
}

// ← 01-intranet.js
async function subvResumenEjecutivo(id, btn){
  const f = subvFila(id); if(!f) return;
  let perfil = ''; try { perfil = await subvPerfilTexto(); } catch(e){}
  const aps = f.solicitud && Array.isArray(f.solicitud.apartados) ? f.solicitud.apartados.filter(a => a && a.texto) : [];
  const corto = (t, n) => { t = String(t || '').replace(/\s+\n/g, '\n').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
  const txt = [
    acL('RESUMEN EJECUTIVO', 'RESUM EXECUTIU') + ' · ' + f.titulo,
    '',
    acL('Entidad solicitante: ', 'Entitat sol·licitant: ') + 'Associació Logos - Projectes Socials (Tarragona)',
    acL('Convocatoria: ', 'Convocatòria: ') + f.titulo + (f.organismo ? ' — ' + f.organismo : ''),
    f.importe ? acL('Importe solicitado: ', 'Import sol·licitat: ') + f.importe : '',
    f.fecha_limite ? acL('Plazo de presentación: ', 'Termini de presentació: ') + subvFecha(f.fecha_limite) : '',
    f.proyecto ? acL('Proyecto: ', 'Projecte: ') + f.proyecto : '',
    f.linea ? acL('Encaje con la convocatoria: ', 'Encaix amb la convocatòria: ') + f.linea : '',
    aps.length ? '' : null,
    ...aps.slice(0, 4).map(a => `${a.titulo}:\n${corto(a.texto, 900)}\n`),
    perfil ? acL('Sobre la entidad:', 'Sobre l\'entitat:') + '\n' + corto(perfil, 900) : ''
  ].filter(x => x !== null && x !== '').join('\n');
  await subvCopiar(txt, btn);
}

// ← 01-intranet.js
const SUBV_DON_IDEAS = [
  { t: 'CaixaBank · programa Reutilízame', o: 'Fundació «la Caixa» / CaixaBank', u: 'https://www.caixabank.com/es/actualidad/noticias/caixabank-impulsa-un-programa-para-canalizar-excedentes-de-material-de-las-empresas-a-entidades-sociales', q: 'Ordenadores y mobiliario de excedentes de empresas' },
  { t: 'Labdoo', o: 'Labdoo (red solidaria de portátiles)', u: 'https://platform.labdoo.org', q: 'Portátiles reacondicionados para formación' }
];

// ← 01-intranet.js
function subvDonIdea(i){ const x = SUBV_DON_IDEAS[i]; if(!x) return; const s0 = (id, v) => { const e = document.getElementById(id); if(e) e.value = v; }; s0('svd-ent', x.t); s0('svd-org', x.o); s0('svd-url', x.u); s0('svd-que', x.q); }

// ← 01-intranet.js
async function subvAnadirDonacion(){
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  const titulo = v('svd-ent'); if(!titulo){ alert(acL('Escribe la entidad donante.', 'Escriu l\'entitat donant.')); return; }
  const url = v('svd-url'); if(url && !formacionUrlValida(url)){ alert(acL('El enlace debe empezar por https://', 'L\'enllaç ha de començar per https://')); return; }
  const fila = { tipo: 'convocatoria', titulo, organismo: v('svd-org') || null, categoria: SUBV_CAT_DON, url: url || null, importe: v('svd-que') || null, notas: v('svd-notas') || null, estado: 'abierta' };
  if(v('svd-mail')) fila.contacto_email = v('svd-mail');
  if(await subvInsertarSeguro(fila)) renderSubvencionesScreen();
}

// ← 01-intranet.js
const SUBV_DOCS_BASICOS = ['Estatutos de la entidad', 'NIF de la entidad', 'Inscripción en el registro de entidades', 'Certificado de estar al corriente con Hacienda (AEAT)', 'Certificado de estar al corriente con la Seguridad Social (TGSS)', 'Certificado de la ATC (Generalitat), si lo piden', 'DNI y acreditación de la persona representante', 'Certificado digital de la entidad o idCAT del representante', 'Memoria del proyecto (formulario oficial)', 'Presupuesto del proyecto', 'Declaración responsable', 'Datos bancarios de la entidad'];

// ← 01-intranet.js
const SUBV_TEMA_IA = 'Innovación y talento al servicio de la ciudadanía y de las personas vulnerables: inclusión digital, personas mayores y cuidados, acompañamiento, empleo, formación de adultos e IA con control humano.';

// ← 01-intranet.js
const SUBV_IA_ESTADO = { abierta: ['🟢 Abierta', '🟢 Oberta'], proxima: ['🟡 Se abre pronto', '🟡 S\'obre aviat'], prevista: ['⚪ Prevista', '⚪ Prevista'] };

// ← 01-intranet.js
const SUBV_DOT = { seguimiento: '#9AA6B8', abierta: '#2E9E5B', presentada: '#2463B8', concedida: '#C98A1B', denegada: '#C0392B', cerrada: '#CBD2DC' };

// ← 01-intranet.js
function subvEur(n){ return (Number(n) || 0).toLocaleString(TI[LANG_I].localeFecha, { maximumFractionDigits: 0 }) + ' €'; }

// ← 01-intranet.js
function subvDocs(f){ return (Array.isArray(f.documentos) ? f.documentos : []).map(d => typeof d === 'string' ? { t: d, ok: false } : { t: String(d.t || ''), ok: !!d.ok }).filter(d => d.t); }

// ← 01-intranet.js
function subvPasos(f){ return (Array.isArray(f.pasos) ? f.pasos : []).map(String).filter(Boolean); }

// ← 01-intranet.js
function subvNorm(t){ return normTxt(String(t || '')).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }

// ← 01-intranet.js
function subvPareceIgual(a, b){ const x = subvNorm(a), y = subvNorm(b); if(!x || !y) return false; if(x === y || x.includes(y) || y.includes(x)) return true; const wx = new Set(x.split(' ').filter(w => w.length > 3)), wy = y.split(' ').filter(w => w.length > 3); if(!wx.size || !wy.length) return false; return wy.filter(w => wx.has(w)).length / Math.max(wx.size, wy.length) >= 0.6; }

// ← 01-intranet.js
const SUBV_ANTES = [
  ['licencia', 'Acuerdo de licencia del software Jean–Logos firmado: de quién es y qué puede hacer cada parte', 'Acord de llicència del programari Jean–Logos signat: de qui és i què pot fer cada part'],
  ['vinculo', 'Si la ayuda paga desarrollo de la plataforma: autorización previa del financiador por vinculación y precios de mercado (Ley 38/2003, art. 29); mirar el % máximo de subcontratación en las bases', 'Si l\'ajut paga desenvolupament de la plataforma: autorització prèvia del finançador per vinculació i preus de mercat (Llei 38/2003, art. 29); mirar el % màxim de subcontractació a les bases'],
  ['rgpd', 'Evaluación de impacto en protección de datos y política escrita de uso de la IA (qué datos ve, quién revisa)', 'Avaluació d\'impacte en protecció de dades i política escrita d\'ús de la IA (quines dades veu, qui revisa)'],
  ['soporte', 'Documentación técnica y plan de soporte: que la plataforma no dependa de una sola persona', 'Documentació tècnica i pla de suport: que la plataforma no depengui d\'una sola persona'],
  ['coste_ia', 'Partida para el coste de la IA en el presupuesto y límites de uso por cuenta', 'Partida per al cost de la IA al pressupost i límits d\'ús per compte'],
  ['cofin', 'Aportación propia de Logos cuadrada con el presupuesto (y compatibilidad con otras ayudas)', 'Aportació pròpia de Logos quadrada amb el pressupost (i compatibilitat amb altres ajuts)'],
  ['firma', 'Aprobación de la junta y firma digital de la persona representante preparadas', 'Aprovació de la junta i signatura digital de la persona representant preparades'],
  ['criterios', 'Solicitud revisada contra los criterios de valoración, con [COMPLETAR] y [VERIFICAR] resueltos', 'Sol·licitud revisada contra els criteris de valoració, amb [COMPLETAR] i [VERIFICAR] resolts']
];

// ← 01-intranet.js
function subvDiaSig(iso){ const n = new Date(iso + 'T00:00:00'); n.setDate(n.getDate() + 1); return n.getFullYear() + String(n.getMonth() + 1).padStart(2, '0') + String(n.getDate()).padStart(2, '0'); }

// ← 01-intranet.js
function subvGcalUrl(f){
  const d = subvPlazo(f); if(!d) return '';
  const t = (f.fecha_limite ? '' : acL('(Prevista) ', '(Prevista) ')) + acL('Plazo subvención: ', 'Termini subvenció: ') + f.titulo;
  const det = [f.organismo, f.importe, f.url, acL('Prepararla en Intranet Logos → 💶 Subvenciones', 'Preparar-la a Intranet Logos → 💶 Subvencions')].filter(Boolean).join('\n');
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t) + '&dates=' + d.replace(/-/g, '') + '/' + subvDiaSig(d) + '&details=' + encodeURIComponent(det);
}

// ← 01-intranet.js
function subvIcs(lista){
  const e = t => String(t || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const ev = lista.filter(subvPlazo).map(f => { const d = subvPlazo(f); return ['BEGIN:VEVENT', 'UID:subv-' + f.id + '@logostgn.cat', 'DTSTAMP:' + ahora, 'DTSTART;VALUE=DATE:' + d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + subvDiaSig(d),
    'SUMMARY:' + e((f.fecha_limite ? '' : '(Prevista) ') + 'Plazo subvención: ' + f.titulo), 'DESCRIPTION:' + e([f.organismo, f.importe, f.url].filter(Boolean).join('\n')), ...(f.url ? ['URL:' + f.url] : []),
    'BEGIN:VALARM', 'TRIGGER:-P30D', 'ACTION:DISPLAY', 'DESCRIPTION:' + e('Falta 1 mes: ' + f.titulo), 'END:VALARM', 'BEGIN:VALARM', 'TRIGGER:-P7D', 'ACTION:DISPLAY', 'DESCRIPTION:' + e('Falta 1 semana: ' + f.titulo), 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
  if(!ev.length){ alert(acL('No hay plazos con fecha.', 'No hi ha terminis amb data.')); return; }
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Logos//Intranet//ES', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = lista.length === 1 ? 'plazo-subvencion.ics' : 'plazos-subvenciones.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// ← 01-intranet.js
function subvIcsTodas(){ subvIcs(window.__subv.filas.filter(f => f.tipo === 'convocatoria' && ['seguimiento', 'abierta'].includes(f.estado) && f.activo !== false)); }

// ← 01-intranet.js
function subvAntes(f){ return Array.isArray(f.antes_presentar) ? f.antes_presentar.map(String) : []; }

// ← 01-intranet.js
async function subvAntesMarcar(id, k, ok){ const a = new Set(subvAntes(subvFila(id))); if(ok) a.add(k); else a.delete(k); await subvGuardar(id, { antes_presentar: [...a] }); }

// ← 01-intranet.js
async function subvInsertarSeguro(fila){
  const base = ['tipo', 'titulo', 'organismo', 'url', 'fecha_limite', 'importe', 'notas', 'estado'];
  let { error } = await sb.from('subvenciones').insert(Object.assign({ creado_por_email: CURRENT_USER.email }, fila));
  if(error && /column|schema cache/i.test(error.message || '')){
    const f2 = {}; base.forEach(k => { if(fila[k] !== undefined) f2[k] = fila[k]; });
    if(fila.linea) f2.notas = [fila.notas, fila.linea].filter(Boolean).join(' · ');
    ({ error } = await sb.from('subvenciones').insert(Object.assign({ creado_por_email: CURRENT_USER.email }, f2)));
  }
  if(error){ alert(error.message); return false; } return true;
}

// ← 01-intranet.js
async function renderSubvencionesScreen(tab){
  const cont = document.getElementById('subvenciones-content'); if(!cont) return;
  if(!(IS_ADMIN || IS_RRHH)){ cont.innerHTML = `<div class="empty-note">${acL('Esta pantalla es solo para la dirección y Recursos Humanos.', 'Aquesta pantalla és només per a la direcció i Recursos Humans.')}</div>`; return; }
  const st = window.__subv; if(typeof tab === 'string') st.tab = tab;
  if(!cont.querySelector('.sv-stats')) cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const { data, error } = await sb.from('subvenciones').select('*').order('fecha_limite', { ascending: true, nullsFirst: false }).order('creado_en', { ascending: true });
  if(error){
    cont.innerHTML = `<div class="auth-error">${/subvenciones|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL 27 en Supabase para activar las subvenciones.', 'Cal executar l\'SQL 27 a Supabase per activar les subvencions.') : escAttr(error.message)}</div>`;
    return;
  }
  const filas = data || []; st.filas = filas;
  const fuentes = filas.filter(f => f.tipo === 'fuente');
  for(const fb of SUBV_FUENTES_BASE){
    const clave = 'subv-auto:' + fb.url; let hecho = false; try { hecho = localStorage.getItem(clave) === '1'; } catch(e){}
    if(hecho || fuentes.some(f => String(f.url || '').replace(/\/+$/, '').toLowerCase() === fb.url.toLowerCase())) { try { localStorage.setItem(clave, '1'); } catch(e){} continue; }
    try { localStorage.setItem(clave, '1'); } catch(e){}
    if(await subvInsertar({ tipo: 'fuente', titulo: fb.titulo, organismo: fb.organismo, url: fb.url })) return renderSubvencionesScreen();
  }
  st.sql100 = !filas.length || filas.some(f => 'pasos' in f);
  const conv = filas.filter(f => f.tipo === 'convocatoria'), red = filas.filter(f => f.tipo === 'entidad');
  const av = subvCalcularAvisos(filas);
  const vivas = conv.filter(f => ['seguimiento', 'abierta'].includes(f.estado));
  const prox = vivas.filter(f => !subvEsDon(f)).map(f => subvDias(subvPlazo(f))).filter(d => d !== null && d >= 0).sort((a, b) => a - b)[0];
  const pres = conv.filter(f => ['presentada', 'concedida', 'denegada'].includes(f.estado));
  const conc = conv.filter(f => f.estado === 'concedida' && !subvEsDon(f));
  // v293 · cifras como el panel de Kizuna: presentadas / total, dinero en juego y donaciones en especie aparte
  const vivasEco = vivas.filter(f => !subvEsDon(f)), presEco = conv.filter(f => !subvEsDon(f) && ['presentada', 'concedida', 'denegada'].includes(f.estado));
  const enJuego = vivasEco.concat(conv.filter(f => !subvEsDon(f) && f.estado === 'presentada')).reduce((t, f) => t + subvImporteNum(f.importe), 0);
  const dons = conv.filter(f => subvEsDon(f) && f.activo !== false && f.estado !== 'cerrada'), donsOk = dons.filter(f => f.estado === 'concedida').length;
  const stat = (n, t) => `<div class="sv-stat"><b>${n}</b><span>${t}</span></div>`;
  const tabs = [['panel', '🎯', acL('Panel de acción', 'Panell d\'acció')], ['buscar', '🔎', acL('Buscar con IA', 'Cercar amb IA')], ['fuentes', '🌐', acL('Páginas que vigilamos', 'Pàgines que vigilem') + ` (${fuentes.length})`], ['red', '🤝', acL('Nuestra red', 'La nostra xarxa') + ` (${red.length})`], ['perfil', '🏛️', acL('Datos de Logos para la IA', 'Dades de Logos per a la IA')]];
  cont.innerHTML = `
    <h2 class="screen-title">💶 ${acL('Subvenciones', 'Subvencions')}</h2>
    <p class="subtle" style="margin:0 0 12px;">${acL('Para la dirección y Recursos Humanos. Encontrar convocatorias, preparar la solicitud con el formulario oficial y no perder ningún plazo. La IA propone; una persona revisa y presenta.', 'Per a la direcció i Recursos Humans. Trobar convocatòries, preparar la sol·licitud amb el formulari oficial i no perdre cap termini. La IA proposa; una persona revisa i presenta.')}</p>
    ${st.sql100 ? '' : `<div class="auth-error" style="margin-bottom:12px;">${acL('Falta ejecutar el SQL-100 en Supabase: sin él no se guardan los pasos, los documentos ni el borrador de la solicitud.', 'Cal executar l\'SQL-100 a Supabase: sense ell no es desen els passos, els documents ni l\'esborrany de la sol·licitud.')}</div>`}
    <div class="sv-stats">
      ${stat(vivasEco.length, acL('convocatorias en marcha', 'convocatòries en marxa'))}
      ${stat(prox === undefined ? '—' : prox + ' ' + acL('días', 'dies'), acL('al próximo plazo', 'al proper termini'))}
      ${stat(presEco.length + ' / ' + (vivasEco.length + presEco.length), acL('presentadas', 'presentades'))}
      ${stat(`<em style="font-style:normal;color:#1E7A46;">${subvEur(enJuego)}</em>`, acL('en juego (lo que pedimos)', 'en joc (el que demanem)'))}
      ${stat(subvEur(conc.reduce((s, f) => s + (Number(f.importe_concedido) || 0), 0)), acL('conseguido', 'aconseguit') + ` · ${conc.length} ${acL('concedidas', 'concedides')}`)}
      ${stat(`<em style="font-style:normal;color:#B3700E;">${dons.length}</em>`, acL('donaciones en especie', 'donacions en espècie') + (donsOk ? ` · ${donsOk} ${acL('conseguidas', 'aconseguides')}` : ''))}
    </div>
    <div class="imp-tabs">${tabs.map(([k, ic, t]) => `<button class="imp-tab${st.tab === k ? ' on' : ''}" onclick="renderSubvencionesScreen('${k}')">${ic} ${t}</button>`).join('')}</div>
    <div id="sv-cuerpo"></div>`;
  const cuerpo = document.getElementById('sv-cuerpo');
  if(st.tab === 'buscar'){ await subvVigilanciaCargar(); cuerpo.innerHTML = subvBuscarHtml(fuentes, conv); }
  else if(st.tab === 'fuentes') cuerpo.innerHTML = subvFuentesHtml(fuentes);
  else if(st.tab === 'red') cuerpo.innerHTML = subvRedHtml(red);
  else if(st.tab === 'perfil') await subvPerfilPintar(cuerpo);
  else cuerpo.innerHTML = subvPanelHtml(conv, av);
}

// ← 01-intranet.js
function subvPanelHtml(conv, av){
  const st = window.__subv;
  const visibles = conv.filter(f => st.verCerradas || !['cerrada', 'denegada'].includes(f.estado));
  if(!visibles.some(f => f.id === st.sel)){
    const orden = visibles.slice().sort((a, b) => { const da = subvDias(subvPlazo(a)), db = subvDias(subvPlazo(b)); return (da === null || da < 0 ? 9e9 : da) - (db === null || db < 0 ? 9e9 : db); });
    st.sel = orden[0] ? orden[0].id : null;
  }
  const grupos = {};
  visibles.forEach(f => { const k = f.categoria || acL('Sin categoría', 'Sense categoria'); (grupos[k] = grupos[k] || []).push(f); });
  const ordenCat = Object.keys(grupos).sort((a, b) => { const ia = SUBV_CATEGORIAS.indexOf(a), ib = SUBV_CATEGORIAS.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  const item = f => { const d = subvDias(subvPlazo(f)), prev = !f.fecha_limite && f.fecha_prevista; const chip = d === null ? '' : ` · <span style="font-weight:800;color:${d < 0 ? 'var(--ink-soft)' : d <= 7 ? 'var(--alert)' : d <= 30 ? 'var(--ochre)' : 'var(--navy)'}">${d < 0 ? acL('vencida', 'vençuda') : (prev ? '≈' : '') + d + ' ' + acL('días', 'dies')}</span>${prev ? ' <span style="font-size:10.5px;">' + acL('(prevista)', '(prevista)') + '</span>' : ''}`;
    return `<button class="sv-item${f.id === st.sel ? ' on' : ''}" onclick="subvSel('${f.id}')"><b><span class="sv-dot" style="background:${SUBV_DOT[f.estado] || '#9AA6B8'}"></span>${escAttr(f.titulo)}</b><small>${escAttr(f.organismo || '')}${chip}</small></button>`; };
  const sel = visibles.find(f => f.id === st.sel);
  return `
    ${subvUrgentesHtml(conv)}
    ${subvCalendarioHtml(conv)}
    ${(av.plazos.length || av.revisar.length) ? `<div class="panel-card" style="border-color:var(--ochre);margin-bottom:14px;padding:14px 18px;"><h3 style="margin:0 0 6px;font-size:15px;">🔔 ${acL('Avisos', 'Avisos')}</h3>${subvAvisosHtml(av)}
      <p class="subtle" style="font-size:12px;margin:8px 0 0;">⏰ ${acL(`Recordatorios por correo 5 meses, 1 mes y 1 semana antes, a ${SUBV_CORREO_AVISOS} y a Recursos Humanos.`, `Recordatoris per correu 5 mesos, 1 mes i 1 setmana abans, a ${SUBV_CORREO_AVISOS} i a Recursos Humans.`)}${IS_ADMIN ? ` <button class="link-btn" id="subv-prueba-btn" style="font-size:12px;" onclick="subvCorreoPrueba()">📧 ${acL('Enviar correo de prueba', 'Enviar correu de prova')}</button>` : ''}</p></div>` : ''}
    <div class="sv-grid">
      <aside class="sv-lista">
        ${visibles.length ? ordenCat.map(k => `<div class="sv-cat">${escAttr(k)} · ${grupos[k].length}</div>${grupos[k].map(item).join('')}`).join('') : `<div class="empty-note" style="margin:6px;">${acL('Todavía no hay convocatorias. Búscalas con la IA o apúntalas a mano.', 'Encara no hi ha convocatòries. Cerca-les amb la IA o apunta-les a mà.')}</div>`}
        <label class="subtle" style="display:flex;gap:6px;align-items:center;font-size:12px;margin:10px 6px 4px;"><input type="checkbox" ${st.verCerradas ? 'checked' : ''} onchange="window.__subv.verCerradas=this.checked;renderSubvencionesScreen()" style="width:auto;margin:0;"> ${acL('Ver también cerradas y denegadas', 'Veure també tancades i denegades')}</label>
        <div class="sv-btns" style="margin:8px 4px 2px;"><button class="sv-btn pri" onclick="renderSubvencionesScreen('buscar')">🔎 ${acL('Buscar con IA', 'Cercar amb IA')}</button><button class="sv-btn" onclick="subvIcsTodas()" title="${acL('Para Google Calendar, Outlook o el iPhone', 'Per a Google Calendar, Outlook o l\'iPhone')}">📅 ${acL('Todos los plazos', 'Tots els terminis')} (.ics)</button></div>
        <details style="margin:4px 6px;"><summary class="link-btn" style="font-size:12.5px;cursor:pointer;">➕ ${acL('Apuntar una a mano', 'Apuntar-ne una a mà')}</summary>
          <div style="margin-top:8px;">
            <input type="text" id="sv-titulo" placeholder="${acL('Nombre de la convocatoria', 'Nom de la convocatòria')}" style="margin-bottom:6px;">
            <input type="text" id="sv-org" placeholder="${acL('Organismo (Generalitat, Diputació, SOC…)', 'Organisme (Generalitat, Diputació, SOC…)')}" style="margin-bottom:6px;">
            <select id="sv-cat" style="margin-bottom:6px;">${SUBV_CATEGORIAS.map(c => `<option>${c}</option>`).join('')}</select>
            <input type="url" id="sv-url" placeholder="https://… (${acL('web oficial', 'web oficial')})" style="margin-bottom:6px;">
            <label class="subtle" style="font-size:12px;">${acL('Fecha límite', 'Data límit')}</label><input type="date" id="sv-limite" style="margin-bottom:6px;">
            <input type="text" id="sv-importe" placeholder="${acL('Importe (opcional)', 'Import (opcional)')}" style="margin-bottom:6px;">
            <input type="text" id="sv-notas" placeholder="${acL('Notas (opcional)', 'Notes (opcional)')}" style="margin-bottom:8px;">
            <button class="primary-btn" style="width:auto;margin:0;" onclick="subvAnadir()">${acL('Añadir', 'Afegir')}</button></div></details>
        <details style="margin:4px 6px;"><summary class="link-btn" style="font-size:12.5px;cursor:pointer;">🎁 ${acL('Pedir una donación (ordenadores, mobiliario…)', 'Demanar una donació (ordinadors, mobiliari…)')}</summary>
          <div style="margin-top:8px;">
            <div class="subtle" style="font-size:11.5px;margin:0 0 6px;">${acL('Ideas:', 'Idees:')} ${SUBV_DON_IDEAS.map((x, i) => `<button type="button" class="link-btn" style="font-size:11.5px;" onclick="subvDonIdea(${i})">${escAttr(x.t)}</button>`).join(' · ')}</div>
            <input type="text" id="svd-ent" placeholder="${acL('Entidad o empresa donante', 'Entitat o empresa donant')}" style="margin-bottom:6px;">
            <input type="text" id="svd-org" placeholder="${acL('Quién es (opcional)', 'Qui és (opcional)')}" style="margin-bottom:6px;">
            <input type="text" id="svd-que" placeholder="${acL('Qué pedimos: p. ej. 15 ordenadores, 10 mesas y 15 sillas', 'Què demanem: p. ex. 15 ordinadors, 10 taules i 15 cadires')}" style="margin-bottom:6px;">
            <input type="email" id="svd-mail" placeholder="${acL('Correo de contacto (para la carta)', 'Correu de contacte (per a la carta)')}" style="margin-bottom:6px;">
            <input type="url" id="svd-url" placeholder="https://… (${acL('web', 'web')})" style="margin-bottom:6px;">
            <input type="text" id="svd-notas" placeholder="${acL('Notas (opcional)', 'Notes (opcional)')}" style="margin-bottom:8px;">
            <button class="primary-btn" style="width:auto;margin:0;" onclick="subvAnadirDonacion()">${acL('Añadir', 'Afegir')}</button>
            <div class="subtle" style="font-size:11.5px;margin:6px 0 0;">${acL('En su ficha sale la carta de petición lista para enviar por correo.', 'A la seva fitxa surt la carta de petició a punt per enviar per correu.')}</div></div></details>
      </aside>
      <section class="sv-det" id="sv-det">${sel ? subvDetalleHtml(sel) : `<div class="empty-note" style="margin:0;">${acL('Elige una convocatoria de la lista.', 'Tria una convocatòria de la llista.')}</div>`}</section>
    </div>`;
}

// ← 01-intranet.js
function subvSel(id){
  window.__subv.sel = id;
  document.querySelectorAll('.sv-item').forEach(b => b.classList.toggle('on', (b.getAttribute('onclick') || '').includes(id)));
  const f = window.__subv.filas.find(x => x.id === id), det = document.getElementById('sv-det');
  if(f && det){ det.innerHTML = subvDetalleHtml(f); if(window.innerWidth < 820) det.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}

// ← 01-intranet.js
function subvMensajeBase(f){
  if(subvEsDon(f)) return acL(`Buenos días:\n\nOs escribimos desde la Associació Logos - Projectes Socials (Tarragona), entidad sin ánimo de lucro que acompaña a personas en situación de vulnerabilidad: trámites, búsqueda de empleo, formación digital y cuidados.\n\nQueremos ampliar nuestra aula de formación y, por eso, os pedimos si podéis donarnos: ${f.importe || '[ordenadores, móviles, mesas, sillas…]'}.\n\nNos encargamos de la recogida y os enviamos el certificado de donación y una pequeña memoria del uso que les damos.\n\nMuchas gracias por vuestra atención.\n\n${CURRENT_USER_NOMBRE || ''}\nAssociació Logos - Projectes Socials · Tarragona`,
    `Bon dia,\n\nUs escrivim des de l'Associació Logos - Projectes Socials (Tarragona), entitat sense ànim de lucre que acompanya persones en situació de vulnerabilitat: tràmits, recerca de feina, formació digital i cures.\n\nVolem ampliar la nostra aula de formació i, per això, us demanem si ens podeu donar: ${f.importe || '[ordinadors, mòbils, taules, cadires…]'}.\n\nNosaltres ens encarreguem de la recollida i us enviem el certificat de donació i una petita memòria de l'ús que en fem.\n\nMoltes gràcies per la vostra atenció.\n\n${CURRENT_USER_NOMBRE || ''}\nAssociació Logos - Projectes Socials · Tarragona`);
  return acL(`Buenos días:\n\nOs escribimos desde la Associació Logos - Projectes Socials (Tarragona). Estamos preparando la solicitud para «${f.titulo}» y querríamos confirmar:\n\n- [Escribe aquí la duda: plazo, gastos que se pueden incluir, formulario, documentación…]\n\nMuchas gracias.\n\n${CURRENT_USER_NOMBRE || ''}\nAssociació Logos - Projectes Socials`,
    `Bon dia,\n\nUs escrivim des de l'Associació Logos - Projectes Socials (Tarragona). Estem preparant la sol·licitud per a «${f.titulo}» i voldríem confirmar:\n\n- [Escriu aquí el dubte: termini, despeses que es poden incloure, formulari, documentació…]\n\nMoltes gràcies.\n\n${CURRENT_USER_NOMBRE || ''}\nAssociació Logos - Projectes Socials`);
}

// ← 01-intranet.js
function subvDetalleHtml(f){
  const d = subvDias(subvPlazo(f)), docs = subvDocs(f), pasos = subvPasos(f), sol = f.solicitud && Array.isArray(f.solicitud.apartados) ? f.solicitud : null;
  const hechos = docs.filter(x => x.ok).length, msg = f.mensaje || subvMensajeBase(f);
  const asunto = acL('Consulta: ', 'Consulta: ') + f.titulo;
  const mailto = f.contacto_email ? `mailto:${encodeURIComponent(f.contacto_email)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(msg)}` : '';
  const estadoOpts = Object.entries(SUBV_ESTADOS).map(([k, v]) => `<option value="${k}" ${k === f.estado ? 'selected' : ''}>${acL(v[0], v[1])}</option>`).join('');
  const inp = (id, val, ph, type) => `<input type="${type || 'text'}" id="${id}" value="${escAttr(val || '')}" placeholder="${escAttr(ph)}" style="margin-bottom:6px;">`;
  return `
    <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start;">
      <div style="min-width:0;flex:1;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">${subvEntidadChip(f)}${f.categoria ? `<span class="chip">${escAttr(f.categoria)}</span>` : ''}${f.origen === 'ia' ? `<span class="chip gold" title="${acL('Comprobar en la web oficial', 'Comprovar a la web oficial')}">🤖 ${acL('Encontrada con IA', 'Trobada amb IA')}</span>` : ''}</div>
        <h3 style="margin:0 0 4px;font-size:18px;line-height:1.3;">${escAttr(f.titulo)}</h3>
        <div class="subtle" style="font-size:13px;margin:0;">${escAttr(f.organismo || '')}${f.importe ? ' · <strong>' + escAttr(f.importe) + '</strong>' : ''}</div>
        <div style="font-size:13px;margin-top:6px;">📅 ${f.fecha_apertura ? acL('Abre', 'Obre') + ' ' + subvFecha(f.fecha_apertura) + ' · ' : ''}${!f.fecha_limite && f.fecha_prevista ? `${acL('Plazo previsto:', 'Termini previst:')} <strong>≈ ${subvFecha(f.fecha_prevista)}</strong> <span class="chip" style="font-size:11px;background:#EEF0F4;color:var(--ink-soft);">${acL('prevista, sin publicar', 'prevista, sense publicar')}</span>` : `${acL('Plazo:', 'Termini:')} <strong>${subvFecha(f.fecha_limite)}</strong>`}${d !== null && ['seguimiento', 'abierta'].includes(f.estado) ? ` <span class="chip ${d < 0 ? '' : (d <= 7 ? 'off' : 'gold')}" style="font-size:11px;">${d < 0 ? acL('vencido', 'vençut') : subvQuedan(d)}</span>` : ''}</div>
        ${!f.fecha_limite && f.prevista_nota ? `<div class="subtle" style="font-size:12px;margin:2px 0 0;">🔮 ${escAttr(f.prevista_nota)}</div>` : ''}
        ${f.verificada_en ? `<div class="subtle" style="font-size:11.5px;margin:2px 0 0;">🤖 ${acL('La IA lo comprobó el', 'La IA ho va comprovar el')} ${new Date(f.verificada_en).toLocaleDateString(TI[LANG_I].localeFecha)}${f.fecha_limite ? '' : ' · ' + acL('aún no publicada; vuelve a mirarlo cada lunes', 'encara no publicada; ho torna a mirar cada dilluns')}</div>` : ''}
      </div>
      <select onchange="subvEstado('${f.id}', this.value)" style="width:auto;padding:6px 10px;font-size:13px;">${estadoOpts}</select>
    </div>
    ${f.linea ? `<div style="background:#EEF4FC;border-radius:10px;padding:9px 12px;margin-top:10px;font-size:13.5px;">🎯 <strong>${acL('Encaje con Logos:', 'Encaix amb Logos:')}</strong> ${escAttr(f.linea)}</div>` : ''}
    <div class="sv-acc-top">
      <span class="sv-pri sv-pri-${subvPrioridad(f).c}">${subvPrioridad(f).t}</span>
      <span class="sv-acc-txt">➡️ ${escAttr(subvAccion(f))}</span>
      ${f.url ? `<a class="sv-btn" href="${escAttr(f.url)}" target="_blank" rel="noopener">🌐 ${subvEsDon(f) ? acL('Web de la entidad', 'Web de l\'entitat') : acL('Abrir la convocatoria', 'Obrir la convocatòria')}</a>` : ''}
      ${subvEsDon(f) ? '' : `<button class="sv-btn pri" onclick="subvResumenEjecutivo('${f.id}', this)" title="${acL('Datos de la entidad, importe, plazo y los primeros apartados de la solicitud, listos para pegar', 'Dades de l\'entitat, import, termini i els primers apartats de la sol·licitud, a punt per enganxar')}">📋 ${acL('Copiar resumen ejecutivo para el formulario', 'Copiar resum executiu per al formulari')}</button>`}
    </div>
    ${f.notas ? `<div class="subtle" style="font-size:12.5px;margin:8px 0 0;">📝 ${escAttr(f.notas)}</div>` : ''}
    ${subvEtapasEnviadasTxt(f) ? `<div class="subtle" style="font-size:11.5px;margin:4px 0 0;">${subvEtapasEnviadasTxt(f)}</div>` : ''}

    <div class="sv-sec"><h4>📇 ${acL('Contacto y enlaces', 'Contacte i enllaços')}</h4>
      <div style="font-size:13.5px;">${f.contacto_email ? '📧 ' + escAttr(f.contacto_email) : `<span class="subtle" style="margin:0;">${acL('Sin correo de contacto todavía (la IA lo saca de las bases al preparar la solicitud).', 'Encara sense correu de contacte (la IA el treu de les bases en preparar la sol·licitud).')}</span>`}${f.contacto_tel ? ' · ☎ ' + escAttr(f.contacto_tel) : ''}</div>
      <div class="sv-btns">
        ${mailto ? `<a class="sv-btn pri" href="${escAttr(mailto)}">📧 ${acL('Abrir en el correo', 'Obrir al correu')}</a>` : `<button class="sv-btn" disabled>📧 ${acL('Abrir en el correo', 'Obrir al correu')}</button>`}
        <button class="sv-btn" ${f.contacto_email ? '' : 'disabled'} onclick="subvCopiar(${escAttr(JSON.stringify(f.contacto_email || ''))}, this)">📋 ${acL('Copiar correo', 'Copiar correu')}</button>
        ${f.url ? `<a class="sv-btn" href="${escAttr(f.url)}" target="_blank" rel="noopener noreferrer">🌐 ${acL('Web oficial', 'Web oficial')} ↗</a>` : ''}
        ${subvPlazo(f) ? `<a class="sv-btn" href="${escAttr(subvGcalUrl(f))}" target="_blank" rel="noopener noreferrer">📅 Google Calendar</a><button class="sv-btn" onclick="subvIcs([subvFila('${f.id}')])" title="Outlook, iPhone…">⬇️ .ics</button>` : ''}
      </div>
      <details><summary class="link-btn" style="font-size:12.5px;cursor:pointer;">✏️ ${acL('Editar los datos de la convocatoria', 'Editar les dades de la convocatòria')}</summary>
        <div style="margin-top:8px;">
          ${inp('svf-titulo', f.titulo, acL('Nombre', 'Nom'))}${inp('svf-org', f.organismo, acL('Organismo', 'Organisme'))}
          <select id="svf-cat" style="margin-bottom:6px;"><option value="">${acL('Categoría…', 'Categoria…')}</option>${SUBV_CATEGORIAS.map(c => `<option ${c === f.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select>
          ${inp('svf-url', f.url, 'https://…', 'url')}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><label class="subtle" style="font-size:12px;margin:0;">${acL('Abre', 'Obre')}${inp('svf-ap', f.fecha_apertura, '', 'date')}</label><label class="subtle" style="font-size:12px;margin:0;">${acL('Fecha límite', 'Data límit')}${inp('svf-lim', f.fecha_limite, '', 'date')}</label></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><label class="subtle" style="font-size:12px;margin:0;">${acL('Hora límite (si la dice: p. ej. 14:00)', 'Hora límit (si la diu: p. ex. 14:00)')}${inp('svf-hora', subvHora(f), '', 'time')}</label>
            <label class="subtle" style="font-size:12px;margin:0;">${acL('Entidad que la pide', 'Entitat que la demana')}<select id="svf-ent" style="margin-bottom:6px;">${SUBV_ENTIDADES.map(e => `<option value="${e[0]}" ${(f.entidad || 'logos') === e[0] ? 'selected' : ''}>${acL(e[1], e[2])}</option>`).join('')}</select></label></div>
          <label class="subtle" style="font-size:12px;margin:0;">${acL('Fecha prevista (si aún no está publicada)', 'Data prevista (si encara no està publicada)')}${inp('svf-prev', f.fecha_prevista, '', 'date')}</label>
          ${inp('svf-imp', f.importe, acL('Importe', 'Import'))}${inp('svf-linea', f.linea, acL('Encaje con Logos', 'Encaix amb Logos'))}${inp('svf-notas', f.notas, acL('Notas', 'Notes'))}
          ${inp('svf-mail', f.contacto_email, acL('Correo de contacto', 'Correu de contacte'), 'email')}${inp('svf-tel', f.contacto_tel, acL('Teléfono', 'Telèfon'))}
          <div class="sv-btns"><button class="sv-btn pri" onclick="subvGuardarFicha('${f.id}')">💾 ${acL('Guardar', 'Desar')}</button><button class="sv-btn" style="color:var(--alert);" onclick="subvBorrar('${f.id}')">🗑 ${acL('Borrar', 'Esborrar')}</button></div>
        </div></details>
    </div>

    <div class="sv-sec"><h4>🪜 ${acL('Pasos para presentarla', 'Passos per presentar-la')}</h4>
      ${pasos.length ? `<ol style="margin:0 0 6px;padding-left:20px;font-size:13.5px;line-height:1.55;">${pasos.map(p => `<li>${escAttr(p)}</li>`).join('')}</ol>` : `<p class="subtle" style="font-size:12.5px;margin:0 0 6px;">${acL('Todavía sin pasos. Al preparar la solicitud con IA se rellenan solos con lo que dicen las bases.', 'Encara sense passos. En preparar la sol·licitud amb IA s\'omplen sols amb el que diuen les bases.')}</p>`}
      <details><summary class="link-btn" style="font-size:12.5px;cursor:pointer;">✏️ ${acL('Editar los pasos (uno por línea)', 'Editar els passos (un per línia)')}</summary>
        <textarea id="svf-pasos" rows="5" style="margin-top:6px;">${escAttr(pasos.join('\n'))}</textarea>
        <div class="sv-btns"><button class="sv-btn pri" onclick="subvGuardarPasos('${f.id}')">💾 ${acL('Guardar pasos', 'Desar passos')}</button></div></details>
    </div>

    <div class="sv-sec"><h4>📎 ${acL('Documentos', 'Documents')} <span class="chip" style="font-size:11px;">${hechos}/${docs.length}</span></h4>
      ${docs.map((x, i) => `<label class="sv-doc${x.ok ? ' ok' : ''}"><input type="checkbox" ${x.ok ? 'checked' : ''} onchange="subvDocMarcar('${f.id}', ${i}, this.checked)" style="width:auto;margin:0;"><span style="flex:1;">${escAttr(x.t)}</span><button class="link-btn" style="font-size:12px;color:var(--ink-soft);" onclick="event.preventDefault();subvDocQuitar('${f.id}', ${i})" title="${acL('Quitar', 'Treure')}">✕</button></label>`).join('') || `<p class="subtle" style="font-size:12.5px;margin:0;">${acL('Lista vacía.', 'Llista buida.')}</p>`}
      <div style="display:flex;gap:6px;margin-top:6px;"><input type="text" id="svf-doc" placeholder="${acL('Añadir un documento…', 'Afegir un document…')}" style="margin:0;" onkeydown="if(event.key==='Enter')subvDocAnadir('${f.id}')"><button class="sv-btn" onclick="subvDocAnadir('${f.id}')">➕</button></div>
      ${docs.length < 3 ? `<button class="link-btn" style="font-size:12.5px;margin-top:6px;" onclick="subvDocBasicos('${f.id}')">📋 ${acL('Añadir la lista básica de documentos de una entidad', 'Afegir la llista bàsica de documents d\'una entitat')}</button>` : ''}
    </div>

    <div class="sv-sec"><h4>✉️ ${acL('Mensaje al organismo (consulta)', 'Missatge a l\'organisme (consulta)')}</h4>
      <textarea id="svf-msg" rows="7">${escAttr(msg)}</textarea>
      <div class="sv-btns"><button class="sv-btn" onclick="subvGuardarMensaje('${f.id}')">💾 ${acL('Guardar mensaje', 'Desar missatge')}</button><button class="sv-btn" onclick="subvCopiar(document.getElementById('svf-msg').value, this)">📋 ${acL('Copiar mensaje', 'Copiar missatge')}</button></div>
    </div>

    <div class="sv-sec" id="sv-sol"><h4>✍️ ${acL('Solicitud según el formulario oficial', 'Sol·licitud segons el formulari oficial')}</h4>
      ${subvSolicitudHtml(f, sol)}
    </div>

    <div class="sv-sec"><h4>🛡️ ${acL('Antes de presentar', 'Abans de presentar')} <span class="chip" style="font-size:11px;">${SUBV_ANTES.filter(a => subvAntes(f).includes(a[0])).length}/${SUBV_ANTES.length}</span></h4>
      <p class="subtle" style="font-size:12px;margin:0 0 6px;">${acL('Propiedad del software, subcontratación, datos y sostenibilidad: lo que preguntan los financiadores y lo que puede dar problemas después.', 'Propietat del programari, subcontractació, dades i sostenibilitat: el que pregunten els finançadors i el que pot donar problemes després.')}</p>
      ${SUBV_ANTES.map(a => { const ok = subvAntes(f).includes(a[0]); return `<label class="sv-doc${ok ? ' ok' : ''}"><input type="checkbox" ${ok ? 'checked' : ''} onchange="subvAntesMarcar('${f.id}', '${a[0]}', this.checked)" style="width:auto;margin:0;"><span style="flex:1;">${escAttr(acL(a[1], a[2]))}</span></label>`; }).join('')}
    </div>

    <div class="sv-sec" style="background:var(--bg);border-radius:12px;padding:12px 14px;">
      ${['presentada', 'concedida', 'denegada'].includes(f.estado)
        ? `<div style="font-size:13.5px;">📨 ${acL('Presentada', 'Presentada')}${f.presentada_en ? ' ' + acL('el', 'el') + ' ' + subvFecha(f.presentada_en) : ''}${f.importe_solicitado ? ' · ' + acL('solicitado', 'sol·licitat') + ' <strong>' + subvEur(f.importe_solicitado) + '</strong>' : ''}${f.estado === 'concedida' ? ' · 🎉 ' + acL('concedido', 'concedit') + ' <strong>' + subvEur(f.importe_concedido) + '</strong>' : f.estado === 'denegada' ? ' · ' + acL('denegada', 'denegada') : ''}</div>
           ${f.estado === 'presentada' ? `<div class="sv-btns"><button class="sv-btn pri" onclick="subvResolucion('${f.id}', 'concedida')">🎉 ${acL('Concedida', 'Concedida')}</button><button class="sv-btn" onclick="subvResolucion('${f.id}', 'denegada')">${acL('Denegada', 'Denegada')}</button></div>` : ''}`
        : `<button class="sv-btn pri" onclick="subvMarcarPresentada('${f.id}')">✅ ${acL('Marcar como presentada', 'Marcar com a presentada')}</button>
           <span class="subtle" style="font-size:12px;margin:0 0 0 6px;">${acL('Se para el aviso de plazo y queda en «Presentadas».', 'S\'atura l\'avís de termini i queda a «Presentades».')}</span>`}
    </div>`;
}

// ← 01-intranet.js
function subvSolicitudHtml(f, sol){
  const st = window.__subv, pdf = st.pdf[f.id];
  const form = `
    <p class="subtle" style="font-size:12.5px;margin:0 0 8px;">${acL('1) Dale a la IA el <strong>formulario oficial</strong> (PDF o texto copiado) o las bases. Si no le das nada, lo busca en la web oficial. 2) Revisa el proyecto. 3) La IA rellena cada apartado con el mismo número, nombre y límite que el original, con los datos de Logos.', '1) Dona a la IA el <strong>formulari oficial</strong> (PDF o text copiat) o les bases. Si no li dones res, el cerca a la web oficial. 2) Revisa el projecte. 3) La IA omple cada apartat amb el mateix número, nom i límit que l\'original, amb les dades de Logos.')}</p>
    <label class="subtle" style="font-size:12.5px;font-weight:700;margin:0;">📄 ${acL('Formulario oficial o bases', 'Formulari oficial o bases')}</label>
    <div class="sv-btns" style="margin:4px 0 6px;"><label class="sv-btn" style="cursor:pointer;">📎 ${pdf ? escAttr(pdf.nombre) + ' ✓' : acL('Subir el PDF del formulario', 'Pujar el PDF del formulari')}<input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" style="display:none;" onchange="subvArchivo('${f.id}', this)"></label>${pdf ? `<button class="link-btn" style="font-size:12px;" onclick="delete window.__subv.pdf['${f.id}'];subvSel('${f.id}')">${acL('Quitar PDF', 'Treure PDF')}</button>` : ''}</div>
    <textarea id="svs-form" rows="4" placeholder="${acL('…o pega aquí el texto de los apartados del formulario (Ctrl+A, Ctrl+C en el PDF o en la web)', '…o enganxa aquí el text dels apartats del formulari (Ctrl+A, Ctrl+C al PDF o a la web)')}"></textarea>
    <label class="subtle" style="font-size:12.5px;font-weight:700;margin:8px 0 0;display:block;">🧩 ${acL('Proyecto que presentamos', 'Projecte que presentem')}</label>
    <textarea id="svs-proy" rows="4" placeholder="${acL('Qué haremos, para quién, con quién, cuánto cuesta… (si lo dejas vacío, usa el proyecto de referencia de «Datos de Logos»)', 'Què farem, per a qui, amb qui, quant costa… (si ho deixes buit, fa servir el projecte de referència de «Dades de Logos»)')}">${escAttr(f.proyecto || f.linea || '')}</textarea>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0;">
      <label class="subtle" style="font-size:12.5px;margin:0;">${acL('Idioma', 'Idioma')} <select id="svs-idioma" style="width:auto;padding:5px 8px;font-size:12.5px;"><option value="auto">${acL('El del formulario', 'El del formulari')}</option><option value="es">Castellano</option><option value="ca">Català</option></select></label>
      <label class="subtle" style="font-size:12.5px;margin:0;display:flex;gap:6px;align-items:center;"><input type="checkbox" id="svs-cifras" checked style="width:auto;margin:0;"> ${acL('Usar cifras de la intranet (12 meses)', 'Fer servir xifres de la intranet (12 mesos)')}</label>
    </div>
    <div class="sv-btns"><button class="sv-btn pri" id="svs-btn" onclick="subvRedactar('${f.id}')">✍️ ${sol ? acL('Volver a redactar con IA', 'Tornar a redactar amb IA') : acL('Redactar la solicitud con IA', 'Redactar la sol·licitud amb IA')}</button></div>
    <div id="svs-est" class="subtle" style="font-size:12.5px;margin:0;"></div>`;
  if(!sol) return form;
  const e = sol.estructura || {};
  return `
    <div style="background:#F3F8F1;border:1.5px solid #CFE3C8;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:13px;">
      <strong>📋 ${acL('Borrador preparado', 'Esborrany preparat')}</strong> · ${sol.creado_en ? new Date(sol.creado_en).toLocaleString(TI[LANG_I].localeFecha, { dateStyle: 'short', timeStyle: 'short' }) : ''} · ${sol.apartados.length} ${acL('apartados', 'apartats')}${e.formulario_detectado === false ? ' · ⚠️ ' + acL('no se encontró un formulario: apartados sacados de las bases', 'no s\'ha trobat un formulari: apartats trets de les bases') : ''}
      ${e.resumen ? `<div style="margin-top:6px;">${escAttr(e.resumen)}</div>` : ''}
      ${e.criterios && e.criterios.length ? `<details style="margin-top:6px;"><summary style="cursor:pointer;font-weight:700;">⚖️ ${acL('Criterios de valoración', 'Criteris de valoració')} (${e.criterios.length})</summary><ul style="margin:6px 0 0;padding-left:18px;">${e.criterios.map(c => `<li>${escAttr(c)}</li>`).join('')}</ul></details>` : ''}
      ${e.requisitos && e.requisitos.length ? `<details style="margin-top:4px;"><summary style="cursor:pointer;font-weight:700;">✔️ ${acL('Requisitos de la entidad', 'Requisits de l\'entitat')} (${e.requisitos.length})</summary><ul style="margin:6px 0 0;padding-left:18px;">${e.requisitos.map(c => `<li>${escAttr(c)}</li>`).join('')}</ul></details>` : ''}
      ${e.gastos_elegibles ? `<div style="margin-top:4px;">💶 <strong>${acL('Gastos elegibles:', 'Despeses elegibles:')}</strong> ${escAttr(e.gastos_elegibles)}</div>` : ''}
      ${e.fuentes && e.fuentes.length ? `<div style="margin-top:4px;">🔗 ${e.fuentes.map(x => `<a href="${escAttr(x.url)}" target="_blank" rel="noopener noreferrer">${escAttr(x.titulo)}</a>`).join(' · ')}</div>` : ''}
    </div>
    ${sol.apartados.map((a, i) => { const n = (a.texto || '').length, falta = /\[(COMPLETAR|VERIFICAR)/.test(a.texto || '');
      return `<div class="sv-ap"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap;"><strong style="font-size:13.5px;">${a.n ? escAttr(a.n) + '. ' : ''}${escAttr(a.titulo)}</strong><span class="subtle" style="font-size:11.5px;margin:0;"><span id="svs-n-${i}">${n}</span> ${acL('caracteres', 'caràcters')}${a.limite ? ' · ' + acL('límite', 'límit') + ': ' + escAttr(a.limite) : ''}</span></div>
        ${a.pide ? `<div class="subtle" style="font-size:12px;margin:2px 0 6px;">${escAttr(a.pide)}</div>` : ''}
        <textarea id="svs-ap-${i}" rows="${Math.min(14, Math.max(4, Math.ceil(n / 90)))}" oninput="document.getElementById('svs-n-${i}').textContent=this.value.length">${escAttr(a.texto || '')}</textarea>
        ${a.consejo ? `<div class="subtle" style="font-size:12px;margin:4px 0 0;">💡 ${escAttr(a.consejo)}</div>` : ''}${falta ? `<div style="font-size:12px;margin:4px 0 0;color:var(--ochre);font-weight:700;">⚠️ ${acL('Tiene datos por completar o verificar', 'Té dades per completar o verificar')}</div>` : ''}
        <div class="sv-btns" style="margin:6px 0 0;"><button class="sv-btn" onclick="subvCopiar(document.getElementById('svs-ap-${i}').value, this)">📋 ${acL('Copiar', 'Copiar')}</button><button class="sv-btn" onclick="subvRehacer('${f.id}', ${i}, this)">↻ ${acL('Rehacer este apartado', 'Refer aquest apartat')}</button></div></div>`; }).join('')}
    <div class="sv-btns"><button class="sv-btn pri" onclick="subvGuardarTextos('${f.id}')">💾 ${acL('Guardar cambios', 'Desar canvis')}</button><button class="sv-btn" onclick="subvCopiar(subvTextoCompleto('${f.id}'), this)">📋 ${acL('Copiar todo', 'Copiar-ho tot')}</button><button class="sv-btn" onclick="subvImprimir('${f.id}')">🖨️ ${acL('Imprimir / PDF', 'Imprimir / PDF')}</button></div>
    <details style="margin-top:10px;"><summary class="link-btn" style="font-size:12.5px;cursor:pointer;">✍️ ${acL('Volver a preparar con otro formulario o proyecto', 'Tornar a preparar amb un altre formulari o projecte')}</summary><div style="margin-top:8px;">${form}</div></details>`;
}

// ← 01-intranet.js
async function subvCopiar(t, btn){
  const ok = () => { if(btn){ const o = btn.innerHTML; btn.innerHTML = '✅ ' + acL('Copiado', 'Copiat'); setTimeout(() => { btn.innerHTML = o; }, 1500); } };
  try { await navigator.clipboard.writeText(String(t || '')); ok(); } catch(e){ prompt(acL('Copia el texto:', 'Copia el text:'), String(t || '')); }
}

// ← 01-intranet.js
function subvFila(id){ return window.__subv.filas.find(x => x.id === id); }

// ← 01-intranet.js
async function subvGuardar(id, cambios, repintarTodo){
  const { data, error } = await sb.from('subvenciones').update(cambios).eq('id', id).select();
  if(error){ alert(/column|schema cache/i.test(error.message || '') ? acL('Falta ejecutar el SQL-100 en Supabase.', 'Cal executar l\'SQL-100 a Supabase.') : error.message); return false; }
  if(!data || !data.length){ alert(acL('No se pudo guardar el cambio (permisos).', 'No s\'ha pogut desar el canvi (permisos).')); return false; }
  const i = window.__subv.filas.findIndex(x => x.id === id); if(i >= 0) window.__subv.filas[i] = data[0];
  if(repintarTodo) await renderSubvencionesScreen(); else subvSel(id);
  return true;
}

// ← 01-intranet.js
async function subvGuardarFicha(id){
  const f = subvFila(id), v = k => ((document.getElementById(k) || {}).value || '').trim();
  const titulo = v('svf-titulo'); if(!titulo){ alert(acL('Falta el nombre.', 'Falta el nom.')); return; }
  const url = v('svf-url'); if(url && !formacionUrlValida(url)){ alert(acL('El enlace debe empezar por https://', 'L\'enllaç ha de començar per https://')); return; }
  const mail = v('svf-mail'); if(mail && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(mail)){ alert(acL('El correo no es válido.', 'El correu no és vàlid.')); return; }
  const c = { titulo, organismo: v('svf-org') || null, categoria: v('svf-cat') || null, url: url || null, fecha_apertura: v('svf-ap') || null, fecha_limite: v('svf-lim') || null, fecha_prevista: v('svf-prev') || null, importe: v('svf-imp') || null, linea: v('svf-linea') || null, notas: v('svf-notas') || null, contacto_email: mail || null, contacto_tel: v('svf-tel') || null };
  // v354 · hora límite y entidad (SQL-145): solo si la tabla ya tiene las columnas
  const hora = v('svf-hora'), ent = v('svf-ent') || 'logos';
  if('hora_limite' in f) c.hora_limite = hora || null; else if(hora){ alert(acL('Para guardar la hora límite hay que ejecutar el SQL-145 en Supabase.', 'Per desar l\'hora límit cal executar l\'SQL-145 a Supabase.')); }
  if('entidad' in f) c.entidad = ent === 'logos' ? null : ent; else if(ent !== 'logos'){ alert(acL('Para guardar la entidad hay que ejecutar el SQL-145 en Supabase.', 'Per desar l\'entitat cal executar l\'SQL-145 a Supabase.')); }
  if((f.fecha_limite || null) !== c.fecha_limite) c.avisos_enviados = [];
  await subvGuardar(id, c, true);
}

// ← 01-intranet.js
async function subvGuardarPasos(id){ await subvGuardar(id, { pasos: ((document.getElementById('svf-pasos') || {}).value || '').split('\n').map(s => s.replace(/^\s*\d+[.)-]\s*/, '').trim()).filter(Boolean) }); }

// ← 01-intranet.js
async function subvGuardarMensaje(id){ await subvGuardar(id, { mensaje: (document.getElementById('svf-msg') || {}).value || null }); }

// ← 01-intranet.js
async function subvDocMarcar(id, i, ok){ const d = subvDocs(subvFila(id)); if(d[i]) d[i].ok = ok; await subvGuardar(id, { documentos: d }); }

// ← 01-intranet.js
async function subvDocQuitar(id, i){ const d = subvDocs(subvFila(id)); d.splice(i, 1); await subvGuardar(id, { documentos: d }); }

// ← 01-intranet.js
async function subvDocAnadir(id){ const t = ((document.getElementById('svf-doc') || {}).value || '').trim(); if(!t) return; const d = subvDocs(subvFila(id)); d.push({ t, ok: false }); await subvGuardar(id, { documentos: d }); }

// ← 01-intranet.js
async function subvDocBasicos(id){ const d = subvDocs(subvFila(id)); SUBV_DOCS_BASICOS.forEach(t => { if(!d.some(x => subvNorm(x.t) === subvNorm(t))) d.push({ t, ok: false }); }); await subvGuardar(id, { documentos: d }); }

// ← 01-intranet.js
async function subvMarcarPresentada(id){
  const f = subvFila(id);
  const faltan = SUBV_ANTES.filter(a => !subvAntes(f).includes(a[0])).length;
  if(faltan && !confirm(acL(`Quedan ${faltan} puntos sin marcar en «Antes de presentar». ¿Marcarla como presentada igualmente?`, `Queden ${faltan} punts sense marcar a «Abans de presentar». Marcar-la com a presentada igualment?`))) return;
  const imp = prompt(acL('¿Cuánto se ha solicitado? (en euros, opcional)', 'Quant s\'ha sol·licitat? (en euros, opcional)'), f.importe_solicitado || '');
  if(imp === null) return;
  const n = parseFloat(String(imp).replace(/\./g, '').replace(',', '.'));
  await subvGuardar(id, { estado: 'presentada', presentada_en: isoLocal(), importe_solicitado: isNaN(n) ? null : n }, true);
}

// ← 01-intranet.js
async function subvResolucion(id, estado){
  const c = { estado };
  if(estado === 'concedida'){ const imp = prompt(acL('¿Cuánto se ha concedido? (euros)', 'Quant s\'ha concedit? (euros)'), ''); if(imp === null) return; const n = parseFloat(String(imp).replace(/\./g, '').replace(',', '.')); c.importe_concedido = isNaN(n) ? null : n; }
  await subvGuardar(id, c, true);
}

// ← 01-intranet.js
function subvArchivo(id, input){
  const file = input.files && input.files[0]; if(!file) return;
  if(/\.pdf$/i.test(file.name) || file.type === 'application/pdf'){
    if(file.size > 6 * 1024 * 1024){ alert(acL('El PDF pesa más de 6 MB. Copia y pega el texto de los apartados.', 'El PDF pesa més de 6 MB. Copia i enganxa el text dels apartats.')); return; }
    const r = new FileReader(); r.onload = () => { window.__subv.pdf[id] = { nombre: file.name, data: String(r.result).split(',')[1] }; const t = document.getElementById('svs-form') ? document.getElementById('svs-form').value : ''; const p = document.getElementById('svs-proy') ? document.getElementById('svs-proy').value : null; subvSel(id); if(t) document.getElementById('svs-form').value = t; if(p !== null) document.getElementById('svs-proy').value = p; }; r.readAsDataURL(file);
  } else { const r = new FileReader(); r.onload = () => { const el = document.getElementById('svs-form'); if(el) el.value = String(r.result).slice(0, 60000); }; r.readAsText(file); }
}

// ← 01-intranet.js
async function subvPerfilTexto(){ const { data } = await sb.from('subvenciones_perfil').select('texto').eq('id', 1).maybeSingle(); return (data && data.texto) || ''; }

// ← 01-intranet.js
async function subvCifras(){
  const hoy = new Date(), d = new Date(hoy); d.setFullYear(d.getFullYear() - 1);
  const a = await impActividad(d.toISOString().slice(0, 10), hoy.toISOString().slice(0, 10));
  const c = {}; if(a.atenciones != null) c.atenciones_ultimos_12_meses = a.atenciones; if(a.actuaciones != null) c.actuaciones_ultimos_12_meses = a.actuaciones; if(a.tramites != null) c.tramites_ultimos_12_meses = a.tramites; if(a.certificados != null) c.certificados_de_formacion_12_meses = a.certificados;
  return Object.keys(c).length ? c : null;
}

// ← 01-intranet.js
async function subvRedactar(id){
  const f = subvFila(id); if(!f) return;
  if(!window.__subv.sql100){ alert(acL('Primero hay que ejecutar el SQL-100 en Supabase.', 'Primer cal executar l\'SQL-100 a Supabase.')); return; }
  const est = document.getElementById('svs-est'), btn = document.getElementById('svs-btn');
  const pon = t => { if(est) est.innerHTML = t; };
  const formulario = ((document.getElementById('svs-form') || {}).value || '').trim(), proyecto = ((document.getElementById('svs-proy') || {}).value || '').trim();
  const idiomaSel = (document.getElementById('svs-idioma') || {}).value || 'auto', conCifras = !!(document.getElementById('svs-cifras') || {}).checked;
  const pdf = window.__subv.pdf[id];
  if(!formulario && !pdf && !f.url){ alert(acL('Sube el PDF del formulario, pega su texto o pon la web oficial en «Editar los datos».', 'Puja el PDF del formulari, enganxa\'n el text o posa la web oficial a «Editar les dades».')); return; }
  if(btn) btn.disabled = true;
  try {
    pon('⏳ ' + acL('Preparando los datos de Logos…', 'Preparant les dades de Logos…'));
    const perfil = await subvPerfilTexto();
    if(proyecto !== (f.proyecto || '')) await sb.from('subvenciones').update({ proyecto: proyecto || null }).eq('id', id);
    const cifras = conCifras ? await subvCifras() : null;
    const conv = { titulo: f.titulo, organismo: f.organismo, url: f.url, importe: f.importe };
    pon('⏳ ' + (formulario || pdf ? acL('Leyendo el formulario oficial… (1 minuto aprox.)', 'Llegint el formulari oficial… (1 minut aprox.)') : acL('Buscando las bases y el formulario en la web oficial… (1-2 minutos)', 'Cercant les bases i el formulari a la web oficial… (1-2 minuts)')));
    const e = await canalIaLlamar({ accion: 'subv_estructura', conv, formulario, pdf: pdf ? pdf.data : '' });
    if(!e.apartados || !e.apartados.length) throw new Error(acL('No he encontrado los apartados del formulario. Sube el PDF oficial o pega su texto.', 'No he trobat els apartats del formulari. Puja el PDF oficial o enganxa\'n el text.'));
    const idioma = idiomaSel === 'auto' ? (e.idioma_formulario || 'es') : idiomaSel;
    const aps = e.apartados.map(a => Object.assign({}, a, { texto: '', consejo: '' }));
    const guardarSol = async () => {
      const cambios = { solicitud: { creado_en: new Date().toISOString(), idioma, estructura: { resumen: e.resumen, criterios: e.criterios, requisitos: e.requisitos, gastos_elegibles: e.gastos_elegibles, plazo: e.plazo, importe_max: e.importe_max, formulario_detectado: e.formulario_detectado, fuentes: e.fuentes }, apartados: aps } };
      const cur = subvFila(id) || f;
      if(!cur.contacto_email && e.contacto_email) cambios.contacto_email = e.contacto_email;
      if(!cur.contacto_tel && e.contacto_tel) cambios.contacto_tel = e.contacto_tel;
      if(!subvPasos(cur).length && e.pasos && e.pasos.length) cambios.pasos = e.pasos;
      if(e.documentos && e.documentos.length){ const d = subvDocs(cur); e.documentos.forEach(t => { if(!d.some(x => subvPareceIgual(x.t, t))) d.push({ t, ok: false }); }); cambios.documentos = d; }
      const { data, error } = await sb.from('subvenciones').update(cambios).eq('id', id).select();
      if(error) throw error;
      const i = window.__subv.filas.findIndex(x => x.id === id); if(i >= 0 && data && data[0]) window.__subv.filas[i] = data[0];
    };
    const TROZO = 3;
    for(let k = 0; k < aps.length; k += TROZO){
      const lote = aps.slice(k, k + TROZO);
      pon(`⏳ ${acL('Redactando apartados', 'Redactant apartats')} ${k + 1}–${Math.min(k + TROZO, aps.length)} ${acL('de', 'de')} ${aps.length}…`);
      try {
        const r = await canalIaLlamar({ accion: 'subv_apartados', conv, estructura: { resumen: e.resumen, criterios: e.criterios, gastos_elegibles: e.gastos_elegibles }, apartados: lote.map(a => ({ n: a.n, titulo: a.titulo, limite: a.limite, pide: a.pide })), perfil, proyecto, cifras, idioma });
        (r.apartados || []).forEach((x, j) => { const a = lote.find(y => y.n && y.n === x.n) || lote[j]; if(a){ a.texto = x.texto || ''; a.consejo = x.consejo || ''; } });
      } catch(err){ await guardarSol(); throw new Error(acL(`Se ha parado en los apartados ${k + 1}–${Math.min(k + TROZO, aps.length)}: ${err.message}. Lo hecho está guardado; usa «Rehacer este apartado» en los que estén vacíos.`, `S'ha aturat als apartats ${k + 1}–${Math.min(k + TROZO, aps.length)}: ${err.message}. El que s'ha fet està desat; fes servir «Refer aquest apartat» als que estiguin buits.`)); }
    }
    await guardarSol();
    subvSel(id);
    const s = document.getElementById('sv-sol'); if(s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch(err){
    subvSel(id);
    const e2 = document.getElementById('svs-est'); if(e2) e2.innerHTML = '<span style="color:var(--alert);">⚠️ ' + escAttr(err.message || String(err)) + '</span>';
  } finally { const b = document.getElementById('svs-btn'); if(b) b.disabled = false; }
}

// ← 01-intranet.js
function subvTextosEditados(id){ const f = subvFila(id); return (f.solicitud.apartados || []).map((a, i) => Object.assign({}, a, { texto: (document.getElementById('svs-ap-' + i) || {}).value ?? a.texto })); }

// ← 01-intranet.js
async function subvGuardarTextos(id){ const f = subvFila(id); await subvGuardar(id, { solicitud: Object.assign({}, f.solicitud, { apartados: subvTextosEditados(id) }) }); }

// ← 01-intranet.js
async function subvRehacer(id, i, btn){
  const f = subvFila(id), sol = f.solicitud; if(!sol) return;
  const aps = subvTextosEditados(id), a = aps[i]; if(btn){ btn.disabled = true; btn.textContent = '⏳ ' + acL('Redactando…', 'Redactant…'); }
  try {
    const perfil = await subvPerfilTexto(), e = sol.estructura || {};
    const r = await canalIaLlamar({ accion: 'subv_apartados', conv: { titulo: f.titulo, organismo: f.organismo }, estructura: { resumen: e.resumen, criterios: e.criterios, gastos_elegibles: e.gastos_elegibles }, apartados: [{ n: a.n, titulo: a.titulo, limite: a.limite, pide: a.pide }], perfil, proyecto: f.proyecto || f.linea || '', cifras: await subvCifras(), idioma: sol.idioma || 'es' });
    const x = (r.apartados || [])[0]; if(x){ a.texto = x.texto || a.texto; a.consejo = x.consejo || a.consejo; }
    await subvGuardar(id, { solicitud: Object.assign({}, sol, { apartados: aps }) });
  } catch(err){ alert('⚠️ ' + (err.message || err)); if(btn){ btn.disabled = false; btn.textContent = '↻ ' + acL('Rehacer este apartado', 'Refer aquest apartat'); } }
}

// ← 01-intranet.js
function subvTextoCompleto(id){ const f = subvFila(id); return f.titulo + '\n' + (f.organismo || '') + '\n\n' + subvTextosEditados(id).map(a => `${a.n ? a.n + '. ' : ''}${a.titulo}\n${a.texto || ''}`).join('\n\n'); }

// ← 01-intranet.js
function subvImprimir(id){
  const f = subvFila(id), aps = subvTextosEditados(id), w = window.open('', '_blank'); if(!w){ alert(acL('Permite las ventanas emergentes para imprimir.', 'Permet les finestres emergents per imprimir.')); return; }
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(f.titulo)}</title><style>body{font-family:Georgia,serif;max-width:760px;margin:30px auto;padding:0 20px;color:#1B2A44;line-height:1.55}h1{font-size:20px}h2{font-size:15px;margin:22px 0 6px;border-bottom:1px solid #ccd;padding-bottom:3px}p{white-space:pre-wrap;margin:0}.s{color:#5D6B82;font-size:13px}.l{color:#5D6B82;font-size:11px;font-weight:normal}</style></head><body>
    <h1>${esc(f.titulo)}</h1><div class="s">${esc(f.organismo)} · ${acL('Borrador de solicitud de la Associació Logos', 'Esborrany de sol·licitud de l\'Associació Logos')} · ${new Date().toLocaleDateString(TI[LANG_I].localeFecha)}</div>
    ${aps.map(a => `<h2>${esc(a.n ? a.n + '. ' : '')}${esc(a.titulo)} <span class="l">${(a.texto || '').length} ${acL('caracteres', 'caràcters')}${a.limite ? ' · ' + esc(a.limite) : ''}</span></h2><p>${esc(a.texto)}</p>`).join('')}
    <script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}

// ← 01-intranet.js
async function subvVigilanciaCargar(){
  const st = window.__subv; st.vig = null;
  try {
    const { data, error } = await sb.from('subvenciones_vigilancia').select('*').order('creado_en', { ascending: false }).limit(12);
    if(error || !data) return;
    const nue = data.find(v => v.tipo === 'nuevas'), ver = data.find(v => v.tipo === 'verificar');
    st.vig = { nue, ver };
    if(nue && nue.resultado && Array.isArray(nue.resultado.convocatorias) && (!st.ia || !st.ia.fecha || new Date(nue.creado_en) > new Date(st.ia.fecha)))
      st.ia = { fecha: nue.creado_en, convocatorias: nue.resultado.convocatorias, nota: nue.resultado.nota || '', auto: true };
  } catch(e){}
}

// ← 01-intranet.js
function subvVigilanciaHtml(){
  const v = window.__subv.vig;
  const fh = x => new Date(x).toLocaleString(TI[LANG_I].localeFecha, { dateStyle: 'short', timeStyle: 'short' });
  if(!v || (!v.ver && !v.nue)) return `<div class="panel-card" style="margin-bottom:14px;padding:14px 18px;background:#F4F7FB;"><strong>🤖 ${acL('Vigilancia automática de los lunes', 'Vigilància automàtica dels dilluns')}</strong><p class="subtle" style="font-size:12.5px;margin:4px 0 0;">${acL('Cada lunes la IA comprueba si se han publicado las convocatorias previstas, busca nuevas en estas páginas y manda un correo con lo que haya. Empieza a funcionar al ejecutar el SQL-102; el primer resultado saldrá aquí el lunes.', 'Cada dilluns la IA comprova si s\'han publicat les convocatòries previstes, en cerca de noves en aquestes pàgines i envia un correu amb el que hi hagi. Comença a funcionar en executar l\'SQL-102; el primer resultat sortirà aquí dilluns.')}</p></div>`;
  const c = (v.ver && v.ver.resultado && v.ver.resultado.cambios) || [];
  return `<div class="panel-card" style="margin-bottom:14px;padding:14px 18px;background:#F4F7FB;"><strong>🤖 ${acL('Vigilancia automática de los lunes', 'Vigilància automàtica dels dilluns')}</strong>
    <div class="subtle" style="font-size:12.5px;margin:4px 0 0;">${v.ver ? acL('Última comprobación:', 'Última comprovació:') + ' ' + fh(v.ver.creado_en) + ' · ' + ((v.ver.resultado || {}).revisadas || 0) + ' ' + acL('convocatorias revisadas', 'convocatòries revisades') : ''}${v.nue ? ' · ' + acL('búsqueda de nuevas:', 'cerca de noves:') + ' ' + fh(v.nue.creado_en) : ''}</div>
    ${c.length ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:13px;">${c.map(x => `<li><strong>${escAttr(x.titulo)}</strong> — ${x.tipo === 'publicada' ? '✅ ' + acL('publicada, plazo hasta el', 'publicada, termini fins al') + ' ' + subvFecha(x.fecha_limite) : '🔮 ' + acL('prevista para el', 'prevista per al') + ' ' + subvFecha(x.fecha_prevista)}</li>`).join('')}</ul>` : ''}</div>`;
}

// ← 01-intranet.js
function subvBuscarHtml(fuentes, conv){
  const st = window.__subv;
  if(!st.ia){ try { const g = JSON.parse(localStorage.getItem('subv-ia-ultima') || 'null'); if(g && g.convocatorias) st.ia = g; } catch(e){} }
  const lista = subvFuentesOrdenadas(fuentes).slice(0, 15);
  const res = st.ia;
  const tarjeta = (c, i) => {
    const ya = conv.find(f => subvPareceIgual(f.titulo, c.titulo) || (c.url && f.url === c.url));
    const plazo = c.fecha_limite ? subvFecha(c.fecha_limite) : (c.plazo_texto || acL('sin fecha confirmada', 'sense data confirmada'));
    return `<div class="sv-res"${c.descartada ? ' style="opacity:.45;"' : ''}>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;"><span class="chip" style="font-size:11px;">${acL(...(SUBV_IA_ESTADO[c.estado] || SUBV_IA_ESTADO.prevista))}</span><span class="chip ${c.prioridad === 'alta' ? 'gold' : ''}" style="font-size:11px;">${acL('Prioridad', 'Prioritat')} ${escAttr(c.prioridad)}</span>${c.categoria ? `<span class="chip" style="font-size:11px;">${escAttr(c.categoria)}</span>` : ''}</div>
      <strong>${escAttr(c.titulo)}</strong><div class="subtle" style="font-size:12.5px;margin:2px 0;">${escAttr(c.organismo || '')}${c.importe ? ' · ' + escAttr(c.importe) : ''}</div>
      <div style="font-size:13px;">📅 ${c.fecha_apertura ? acL('Abre', 'Obre') + ' ' + subvFecha(c.fecha_apertura) + ' · ' : ''}${acL('Plazo:', 'Termini:')} <strong>${escAttr(plazo)}</strong></div>
      ${c.encaje ? `<div style="font-size:13px;margin-top:4px;">🎯 ${escAttr(c.encaje)}</div>` : ''}${c.requisitos ? `<div class="subtle" style="font-size:12.5px;margin:4px 0 0;">✔️ ${escAttr(c.requisitos)}</div>` : ''}
      <div class="sv-btns">${ya ? `<button class="sv-btn" onclick="window.__subv.sel='${ya.id}';renderSubvencionesScreen('panel')">✅ ${acL('Ya apuntada: abrir', 'Ja apuntada: obrir')}</button>` : `<button class="sv-btn pri" onclick="subvIaApuntar(${i})">➕ ${acL('Apuntar', 'Apuntar')}</button>`}
        <a class="sv-btn" href="${escAttr(c.url)}" target="_blank" rel="noopener noreferrer">🌐 ${acL('Ver la fuente', 'Veure la font')} ↗</a>${!ya && !c.descartada ? `<button class="sv-btn" onclick="window.__subv.ia.convocatorias[${i}].descartada=true;renderSubvencionesScreen('buscar')">${acL('Descartar', 'Descartar')}</button>` : ''}</div></div>`; };
  return `${subvVigilanciaHtml()}
    <div class="panel-card" style="margin-bottom:14px;">
      <h3 style="margin-top:0;">🔎 ${acL('Buscar próximas convocatorias con IA', 'Cercar properes convocatòries amb IA')}</h3>
      <p class="subtle" style="font-size:12.5px;margin:0 0 10px;">${acL('La IA revisa estas páginas en este orden (empieza por el SOC) y busca convocatorias abiertas o que se abrirán en los próximos 6 meses. Solo propone: tú decides cuáles se apuntan. Comprueba siempre la fecha en la web oficial.', 'La IA revisa aquestes pàgines en aquest ordre (comença pel SOC) i cerca convocatòries obertes o que s\'obriran en els propers 6 mesos. Només proposa: tu decideixes quines s\'apunten. Comprova sempre la data a la web oficial.')}</p>
      <label class="subtle" style="font-size:12.5px;font-weight:700;margin:0;">${acL('¿Qué buscamos?', 'Què cerquem?')}</label>
      <textarea id="svb-tema" rows="2" style="width:100%;margin:4px 0 10px;">${escAttr(SUBV_TEMA_IA)}</textarea>
      <div style="display:grid;gap:4px;margin-bottom:10px;">${lista.map((f, i) => `<label style="display:flex;gap:8px;align-items:center;font-size:13px;"><input type="checkbox" class="svb-f" value="${i}" checked style="width:auto;margin:0;"><span><strong>${i + 1}.</strong> ${escAttr(f.titulo)} <span class="subtle" style="font-size:11.5px;margin:0;">${escAttr(f.organismo || '')}</span></span></label>`).join('') || `<div class="empty-note">${acL('No hay páginas en la lista. Añádelas en «Páginas que vigilamos».', 'No hi ha pàgines a la llista. Afegeix-les a «Pàgines que vigilem».')}</div>`}</div>
      <div class="sv-btns"><button class="sv-btn pri" id="svb-btn" onclick="subvIaBuscar()">🔎 ${acL('Buscar ahora', 'Cercar ara')}</button><span id="svb-est" class="subtle" style="font-size:12.5px;margin:0;align-self:center;"></span></div>
    </div>
    ${res ? `<h3 style="margin:0 0 8px;">${res.auto ? '🤖 ' + acL('Propuestas de la vigilancia del lunes', 'Propostes de la vigilància del dilluns') : acL('Resultados', 'Resultats')} <span class="chip">${res.convocatorias.length}</span> <span class="subtle" style="font-size:12px;font-weight:400;margin:0;">${res.fecha ? new Date(res.fecha).toLocaleString(TI[LANG_I].localeFecha, { dateStyle: 'short', timeStyle: 'short' }) : ''}</span></h3>
      ${res.nota ? `<p class="subtle" style="font-size:12.5px;margin:0 0 10px;">💬 ${escAttr(res.nota)}</p>` : ''}
      ${res.convocatorias.length ? res.convocatorias.map(tarjeta).join('') : `<div class="empty-note">${acL('No ha encontrado convocatorias nuevas que encajen. Prueba con otro enfoque o más páginas.', 'No ha trobat convocatòries noves que encaixin. Prova amb un altre enfocament o més pàgines.')}</div>`}` : ''}`;
}

// ← 01-intranet.js
async function subvIaBuscar(){
  const st = window.__subv, lista = subvFuentesOrdenadas(st.filas.filter(f => f.tipo === 'fuente')).slice(0, 15);
  const elegidas = [...document.querySelectorAll('.svb-f:checked')].map(x => lista[+x.value]).filter(Boolean);
  const btn = document.getElementById('svb-btn'), est = document.getElementById('svb-est');
  if(btn) btn.disabled = true; if(est) est.textContent = '⏳ ' + acL('Buscando… suele tardar 1-2 minutos. Puedes seguir en otra pestaña.', 'Cercant… sol trigar 1-2 minuts. Pots continuar en una altra pestanya.');
  try {
    const r = await canalIaLlamar({ accion: 'subv_buscar', tema: (document.getElementById('svb-tema') || {}).value || SUBV_TEMA_IA, fuentes: elegidas.map(f => ({ titulo: f.titulo, url: f.url })), ya: st.filas.filter(f => f.tipo === 'convocatoria' && !['cerrada', 'denegada'].includes(f.estado)).map(f => f.titulo) });
    st.ia = { fecha: new Date().toISOString(), convocatorias: r.convocatorias || [], nota: r.nota || '' };
    try { localStorage.setItem('subv-ia-ultima', JSON.stringify(st.ia)); } catch(e){}
    const hoy = isoLocal(); for(const f of elegidas) await sb.from('subvenciones').update({ ultima_revision: hoy }).eq('id', f.id);
    renderSubvencionesScreen('buscar');
  } catch(err){ if(est) est.innerHTML = '<span style="color:var(--alert);">⚠️ ' + escAttr(err.message || String(err)) + '</span>'; if(btn) btn.disabled = false; }
}

// ← 01-intranet.js
async function subvIaApuntar(i){
  const c = window.__subv.ia.convocatorias[i]; if(!c) return;
  const notas = [c.plazo_texto, c.requisitos, '🤖 ' + acL('Encontrada con IA: comprobar en la web oficial', 'Trobada amb IA: comprovar a la web oficial')].filter(Boolean).join(' · ');
  if(await subvInsertarSeguro({ tipo: 'convocatoria', titulo: c.titulo, organismo: c.organismo || null, url: c.url || null, categoria: c.categoria || null, importe: c.importe || null, fecha_apertura: c.fecha_apertura || null, fecha_limite: c.fecha_limite || null, linea: c.encaje || null, notas, estado: c.estado === 'abierta' ? 'abierta' : 'seguimiento', origen: 'ia' })) renderSubvencionesScreen('buscar');
}

// ← 01-intranet.js
async function subvPerfilPintar(cuerpo){
  const { data, error } = await sb.from('subvenciones_perfil').select('*').eq('id', 1).maybeSingle();
  if(error){ cuerpo.innerHTML = `<div class="auth-error">${/subvenciones_perfil|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL-100 en Supabase.', 'Cal executar l\'SQL-100 a Supabase.') : escAttr(error.message)}</div>`; return; }
  const t = (data && data.texto) || '';
  cuerpo.innerHTML = `<div class="panel-card">
    <h3 style="margin-top:0;">🏛️ ${acL('Datos de Logos que usa la IA para redactar', 'Dades de Logos que fa servir la IA per redactar')}</h3>
    <p class="subtle" style="font-size:12.5px;margin:0 0 8px;">${acL('La IA solo escribe con lo que hay aquí, con el proyecto de cada convocatoria y con las cifras de la intranet. Lo que falte lo marca como [COMPLETAR]. Rellena NIF, registro, representante y equipo, y quita lo que no quieras que salga. No pongas datos de personas atendidas.', 'La IA només escriu amb el que hi ha aquí, amb el projecte de cada convocatòria i amb les xifres de la intranet. El que falti ho marca com a [COMPLETAR]. Omple NIF, registre, representant i equip, i treu el que no vulguis que surti. No hi posis dades de persones ateses.')}</p>
    <textarea id="svp-texto" rows="22" style="width:100%;font-size:13px;line-height:1.5;">${escAttr(t)}</textarea>
    <div class="sv-btns"><button class="sv-btn pri" onclick="subvPerfilGuardar()">💾 ${acL('Guardar', 'Desar')}</button><span class="subtle" style="font-size:12px;margin:0;align-self:center;">${data && data.actualizado_en ? acL('Última modificación:', 'Última modificació:') + ' ' + new Date(data.actualizado_en).toLocaleString(TI[LANG_I].localeFecha, { dateStyle: 'short', timeStyle: 'short' }) + (data.actualizado_por ? ' · ' + escAttr(data.actualizado_por) : '') : ''}</span></div></div>`;
}

// ← 01-intranet.js
async function subvPerfilGuardar(){
  const texto = ((document.getElementById('svp-texto') || {}).value || '').slice(0, 15000);
  const { error } = await sb.from('subvenciones_perfil').upsert({ id: 1, texto, actualizado_en: new Date().toISOString(), actualizado_por: CURRENT_USER.email });
  if(error){ alert(error.message); return; }
  renderSubvencionesScreen('perfil');
}

// ← 01-intranet.js
async function subvInsertar(fila){
  const { error } = await sb.from('subvenciones').insert(Object.assign({ creado_por_email: CURRENT_USER.email }, fila));
  if(error){ alert(error.message); return false; } return true;
}

// ← 01-intranet.js
async function subvAnadir(){
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  const titulo = v('sv-titulo'); if(!titulo){ alert(acL('Escribe el nombre de la convocatoria.', 'Escriu el nom de la convocatòria.')); return; }
  const url = v('sv-url'); if(url && !formacionUrlValida(url)){ alert(acL('El enlace debe empezar por https://', 'L\'enllaç ha de començar per https://')); return; }
  if(await subvInsertarSeguro({ tipo: 'convocatoria', titulo, organismo: v('sv-org') || null, categoria: v('sv-cat') || null, url: url || null, fecha_limite: v('sv-limite') || null, importe: v('sv-importe') || null, notas: v('sv-notas') || null, estado: 'seguimiento' })) renderSubvencionesScreen();
}

// ← 01-intranet.js
async function subvAnadirFuente(){
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  const url = v('sv-f-url'); if(!formacionUrlValida(url)){ alert(acL('Escribe un enlace válido que empiece por https://', 'Escriu un enllaç vàlid que comenci per https://')); return; }
  if(await subvInsertar({ tipo: 'fuente', titulo: v('sv-f-titulo') || url, organismo: v('sv-f-org') || null, url })) renderSubvencionesScreen();
}

// ← 01-intranet.js
async function subvActualizar(id, cambios){
  const { data, error } = await sb.from('subvenciones').update(cambios).eq('id', id).select();
  if(error){ alert(error.message); return false; }
  if(!data || !data.length){ alert(acL('No se pudo guardar el cambio (permisos).', 'No s\'ha pogut desar el canvi (permisos).')); return false; }
  return true;
}

// ← 01-intranet.js
async function subvEstado(id, estado){ if(await subvActualizar(id, { estado })) renderSubvencionesScreen(); }

// ← 01-intranet.js
async function subvRevisada(id){ if(await subvActualizar(id, { ultima_revision: isoLocal() })) renderSubvencionesScreen(); }

// ← 01-intranet.js
async function subvEditarPlazo(id){
  const nuevo = prompt(acL('Nueva fecha límite (AAAA-MM-DD). Déjalo vacío para quitarla:', 'Nova data límit (AAAA-MM-DD). Deixa-ho buit per treure-la:'));
  if(nuevo === null) return;
  const f = nuevo.trim();
  if(f && !/^\d{4}-\d{2}-\d{2}$/.test(f)){ alert(acL('Formato: AAAA-MM-DD, por ejemplo 2026-12-15.', 'Format: AAAA-MM-DD, per exemple 2026-12-15.')); return; }
  // Plazo nuevo: los recordatorios por correo vuelven a empezar (si la columna aún no existe, se guarda solo la fecha)
  let r = await sb.from('subvenciones').update({ fecha_limite: f || null, avisos_enviados: [] }).eq('id', id).select('id');
  if(r.error && /avisos_enviados/.test(r.error.message || '')) return (await subvActualizar(id, { fecha_limite: f || null })) && renderSubvencionesScreen();
  if(r.error){ alert(r.error.message); return; }
  renderSubvencionesScreen();
}

// ← 01-intranet.js
async function subvBorrar(id){
  if(!confirm(acL('¿Borrar esta entrada?', 'Esborrar aquesta entrada?'))) return;
  const { error } = await sb.from('subvenciones').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  renderSubvencionesScreen();
}

// ← 01-intranet.js
async function formacionInsertar(filas){
  const { error } = await sb.from('formaciones_enlaces').insert(filas.map(f => Object.assign({ creado_por_email: CURRENT_USER.email }, f)));
  if(error){ alert(/formaciones_enlaces|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL 26 en Supabase.', 'Cal executar l\'SQL 26 a Supabase.') : error.message); return false; }
  return true;
}

// ← 01-intranet.js
async function formacionAnadir(){
  const v = id => (document.getElementById(id) || {}).value || '';
  const url = v('form-e-url').trim(), titulo = v('form-e-titulo').trim() || url;
  if(!formacionUrlValida(url)){ alert(acL('Escribe un enlace válido que empiece por https://', 'Escriu un enllaç vàlid que comenci per https://')); return; }
  if(await formacionInsertar([{ titulo, url, categoria: v('form-e-cat').trim() || null, descripcion: v('form-e-desc').trim() || null }])) renderFormacionesScreen();
}

// ← 01-intranet.js
async function formacionesAlAula(){
  const activas = (window.__formEnlaces || []).filter(f => f.activo !== false && f.url);
  if(!activas.length){ alert(acL('No hay formaciones para pasar.', 'No hi ha formacions per passar.')); return; }
  const nombre = acL('Formaciones del equipo', 'Formacions de l\'equip');
  const { data: ya } = await sb.from('cursos').select('id').eq('nombre', nombre).eq('audiencia', 'equipo').limit(1);
  if(ya && ya.length && !confirm(acL('Ya existe un curso «' + nombre + '». ¿Crear otro igualmente?', 'Ja existeix un curs «' + nombre + '». Vols crear-ne un altre igualment?'))) return;
  if(!confirm(acL(`Se creará el curso «${nombre}» para el equipo con ${activas.length} formaciones. ¿Continuar?`, `Es crearà el curs «${nombre}» per a l'equip amb ${activas.length} formacions. Continuar?`))) return;
  const { data: curso, error: e1 } = await sb.from('cursos').insert({ nombre, modalidad: 'online', estado: 'activo', audiencia: 'equipo', docente_email: CURRENT_USER.email, docente_nombre: CURRENT_USER_NOMBRE || null, creado_por_email: CURRENT_USER.email, descripcion: acL('Formaciones recopiladas por el equipo.', 'Formacions recopilades per l\'equip.') }).select().single();
  if(e1){ alert(/audiencia/i.test(e1.message) ? acL('Falta ejecutar el SQL 36 en Supabase.', 'Cal executar el SQL 36 a Supabase.') : e1.message); return; }
  const porCat = {};
  activas.forEach(f => { const k = (f.categoria || '').trim() || acL('Otras formaciones', 'Altres formacions'); (porCat[k] = porCat[k] || []).push(f); });
  let orden = 0, n = 0;
  for(const cat of Object.keys(porCat).sort((a, b) => a.localeCompare(b))){
    const { data: mod, error: e2 } = await sb.from('curso_modulos').insert({ curso_id: curso.id, titulo: cat, orden: orden++ }).select().single();
    if(e2){ alert(e2.message); return; }
    const filas = porCat[cat].map((f, i) => ({ modulo_id: mod.id, tipo: /youtu|vimeo/i.test(f.url) ? 'video' : 'documento', titulo: f.titulo, url_externa: f.url, orden: i }));
    const { error: e3 } = await sb.from('curso_contenidos').insert(filas);
    if(e3){ alert(e3.message); return; }
    n += filas.length;
  }
  alert(acL(`Listo: curso creado con ${n} formaciones. Lo encuentras en «Mi formación».`, `Fet: curs creat amb ${n} formacions. El trobaràs a «La meva formació».`));
  showScreen('miformacion'); renderMiFormacion();
}

// ← 01-intranet.js
async function formacionAnadirVarias(){
  const lineas = ((document.getElementById('form-e-masivo') || {}).value || '').split('\n').map(l => l.trim()).filter(Boolean);
  const filas = [], malas = [];
  lineas.forEach((l, i) => {
    const partes = l.split('|').map(x => x.trim());
    let titulo, url, categoria;
    if(partes.length === 1){ url = partes[0]; titulo = url; }
    else { titulo = partes[0]; url = partes[1]; categoria = partes[2] || null; }
    if(!formacionUrlValida(url)) malas.push(l); else filas.push({ titulo: titulo || url, url, categoria: categoria || null, orden: i });
  });
  if(!filas.length){ alert(acL('No he encontrado ningún enlace válido. Pon uno por línea.', 'No he trobat cap enllaç vàlid. Posa\'n un per línia.')); return; }
  if(malas.length && !confirm(acL(`Hay ${malas.length} línea(s) sin enlace válido que se saltarán. ¿Añadir las otras ${filas.length}?`, `Hi ha ${malas.length} línia(es) sense enllaç vàlid que s\'ometran. Afegir les altres ${filas.length}?`))) return;
  if(await formacionInsertar(filas)) renderFormacionesScreen();
}

// ← 01-intranet.js
async function formacionAlternar(id, activar){
  const { data, error } = await sb.from('formaciones_enlaces').update({ activo: activar }).eq('id', id).select();
  if(error || !data || !data.length){ alert(error ? error.message : acL('No se ha podido cambiar.', 'No s\'ha pogut canviar.')); return; }
  recargarSinSaltar('formaciones-content', renderFormacionesScreen);
}

// ← 01-intranet.js
async function formacionBorrar(id){
  if(!confirm(acL('¿Borrar esta formación?', 'Esborrar aquesta formació?'))) return;
  const { data, error } = await sb.from('formaciones_enlaces').delete().eq('id', id).select();
  if(error || !data || !data.length){ alert(error ? error.message : acL('No se ha podido borrar.', 'No s\'ha pogut esborrar.')); return; }
  recargarSinSaltar('formaciones-content', renderFormacionesScreen);
}

// ← 01-intranet.js
function avTab(t, sinScroll){
  document.querySelectorAll('#aulavirtual-content .av-tab').forEach(b => b.classList.toggle('av-tab-on', b.dataset.tab === t));
  document.querySelectorAll('#aulavirtual-content .av-sec').forEach(sc => { sc.style.display = sc.dataset.sec === t ? '' : 'none'; });
  try { localStorage.setItem('logos_aula_tab', t); } catch(e){}
  if(!sinScroll){ const tabs = document.querySelector('#aulavirtual-content .cmp-main') || document.querySelector('#aulavirtual-content .av-tabs'); if(tabs && window.innerWidth < 820) tabs.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}

// ← 01-intranet.js
const AV_EST_AYUDA = {
  preparacion: ['🛠️ <b>En preparación</b>: solo lo ve el equipo. Nadie puede apuntarse todavía. Cuando tenga contenido, pásalo a «Inscripción».', '🛠️ <b>En preparació</b>: només el veu l\'equip. Ningú no s\'hi pot apuntar encara. Quan tingui contingut, passa\'l a «Inscripció».'],
  inscripcion: ['📝 <b>Inscripción</b>: sale en Logos Acompanya y la gente se puede apuntar.', '📝 <b>Inscripció</b>: surt a Logos Acompanya i la gent s\'hi pot apuntar.'],
  activo: ['▶️ <b>Activo</b>: el curso está en marcha; las personas inscritas ven el contenido y hacen las actividades.', '▶️ <b>Actiu</b>: el curs està en marxa; les persones inscrites veuen el contingut i fan les activitats.'],
  finalizado: ['🏁 <b>Finalizado</b>: ya terminó; se puede consultar y sacar certificados, pero no apuntarse.', '🏁 <b>Finalitzat</b>: ja ha acabat; es pot consultar i treure certificats, però no apuntar-s\'hi.'],
  cerrado: ['🔒 <b>Cerrado</b>: no se muestra a la gente ni admite inscripciones.', '🔒 <b>Tancat</b>: no es mostra a la gent ni admet inscripcions.']
};

// ← 01-intranet.js
function avEstado(k){
  window.__avEstado = window.__avEstado === k ? null : k;
  avFiltrar(window.__avFiltro || 'todos');
}

// ← 01-intranet.js
function avFiltrar(f){
  window.__avFiltro = f;
  const est = window.__avEstado || null;
  document.querySelectorAll('#aulavirtual-content .av-filtro').forEach(b => b.classList.toggle('av-filtro-on', b.dataset.f === f));
  let visibles = 0;
  const q = normTxt((document.getElementById('av-q') || {}).value || '');
  const favs = (() => { try { return JSON.parse(localStorage.getItem('logos_av_fav') || '[]'); } catch(e){ return []; } })();
  document.querySelectorAll('#aulavirtual-content .av-curso').forEach(c => {
    const okBase = (f === 'todos' || (f === 'fav' ? favs.includes(c.dataset.id) : (f === 'mios' ? c.dataset.mio === '1' : c.dataset.aud === f))) && (!q || normTxt(c.dataset.txt || '').includes(q));
    c.__okBase = okBase;
    const ok = okBase && (!est || c.dataset.est === est);
    c.style.display = ok ? '' : 'none'; if(ok) visibles++;
  });
  // contadores por estado (con los demás filtros aplicados) y ayuda del estado elegido
  document.querySelectorAll('#aulavirtual-content .av-est-b').forEach(b => {
    const n = [...document.querySelectorAll('#aulavirtual-content .av-curso')].filter(c => c.__okBase && c.dataset.est === b.dataset.est).length;
    const on = est === b.dataset.est; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    const nEl = b.querySelector('.av-est-n'); if(nEl) nEl.textContent = n; b.classList.toggle('cero', !n);
  });
  const ay = document.getElementById('av-est-ayuda');
  if(ay){ ay.hidden = !est; ay.innerHTML = est ? `${acL(AV_EST_AYUDA[est][0], AV_EST_AYUDA[est][1])} <button type="button" class="link-btn" style="font-size:12px;" onclick="avEstado('${est}')">✕ ${acL('Ver todos los estados', 'Veure tots els estats')}</button>` : ''; }
  document.querySelectorAll('#aulavirtual-content .section-label, #aulavirtual-content .av-grupo-eq').forEach(l => { if(/Formació de l|Formación del equipo/.test(l.textContent)){ const lista = l.nextElementSibling; l.style.display = (lista && [...lista.children].some(x => x.style.display !== 'none')) ? '' : 'none'; } });
  const v = document.querySelector('#aulavirtual-content .av-vacio'); if(v) v.style.display = visibles ? 'none' : '';
}

// ← 01-intranet.js
function avVista(v){
  try { localStorage.setItem('logos_av_vista', v); } catch(e){}
  document.querySelectorAll('#aulavirtual-content .av-lista').forEach(l => l.classList.toggle('cmp-grid', v === 'grid'));
  document.querySelectorAll('#aulavirtual-content .cmp-vista button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}

// ← 01-intranet.js
function avMas(btn){ const r = btn.closest('.cmp-row'); const m = r && r.querySelector('.cmp-mas'); if(!m) return; m.hidden = !m.hidden; btn.textContent = m.hidden ? acL('Más información ⌄', 'Més informació ⌄') : acL('Menos información ⌃', 'Menys informació ⌃'); }

// ← 01-intranet.js
function avFav(id, btn){
  let f = []; try { f = JSON.parse(localStorage.getItem('logos_av_fav') || '[]'); } catch(e){}
  const i = f.indexOf(id); if(i >= 0) f.splice(i, 1); else f.push(id);
  try { localStorage.setItem('logos_av_fav', JSON.stringify(f)); } catch(e){}
  if(btn){ btn.classList.toggle('on', i < 0); btn.textContent = i < 0 ? '★' : '☆'; }
}

// ← 01-intranet.js
const AV_GUIA = [
  { c: 'av-g-azul', i: '🎓', es: ['Bienvenida al Aula Virtual', 'Aquí se crean los cursos para la ciudadanía (los ven en Logos Acompanya) y para el equipo (los ven en «Mi formación»), y se programan las clases en línea.'], ca: ['Benvinguda a l\'Aula Virtual', 'Aquí es creen els cursos per a la ciutadania (els veuen a Logos Acompanya) i per a l\'equip (els veuen a «La meva formació»), i es programen les classes en línia.'] },
  { c: 'av-g-verde', i: '➕', es: ['1. Crea el curso', 'Pestaña «➕ Crear»: pon el nombre y elige a quién va dirigido: ciudadanía, todo el equipo o personas concretas del equipo. Fechas, horas y plazas son opcionales.'], ca: ['1. Crea el curs', 'Pestanya «➕ Crear»: posa el nom i tria a qui va adreçat: ciutadania, tot l\'equip o persones concretes de l\'equip. Dates, hores i places són opcionals.'] },
  { c: 'av-g-oro', i: '📚', es: ['2. Añade el contenido', 'En la tarjeta del curso pulsa «📚 Contenido»: crea módulos y dentro sube vídeos, PDF o presentaciones, y actividades o tests.'], ca: ['2. Afegeix el contingut', 'A la targeta del curs prem «📚 Contingut»: crea mòduls i a dins puja vídeos, PDF o presentacions, i activitats o tests.'] },
  { c: 'av-g-morado', i: '🎥', es: ['3. Programa las clases', '«➕ Crear» → «Crear clase en línea»: fecha, hora y enlace de Meet, Zoom o Teams. Salen en «📅 Clases», y desde allí se pasa asistencia.'], ca: ['3. Programa les classes', '«➕ Crear» → «Crear classe en línia»: data, hora i enllaç de Meet, Zoom o Teams. Surten a «📅 Classes», i des d\'allà es passa assistència.'] },
  { c: 'av-g-coral', i: '🚦', es: ['4. Cambia el estado', 'Cada curso tiene un color: gris = en preparación (nadie lo ve), amarillo = inscripción abierta, verde = activo, azul = finalizado. Se cambia en el desplegable de la tarjeta.'], ca: ['4. Canvia l\'estat', 'Cada curs té un color: gris = en preparació (ningú el veu), groc = inscripció oberta, verd = actiu, blau = finalitzat. Es canvia al desplegable de la targeta.'] },
  { c: 'av-g-verde', i: '💬', es: ['Mensajes y WhatsApp', 'Cada curso tiene su chat «💬 Mensajes»: escriben el docente, el equipo y las personas inscritas (también desde Logos Acompanya). Desde «Participantes» puedes escribir a cada persona por WhatsApp.'], ca: ['Missatges i WhatsApp', 'Cada curs té el seu xat «💬 Missatges»: hi escriuen el docent, l\'equip i les persones inscrites (també des de Logos Acompanya). Des de «Participants» pots escriure a cada persona per WhatsApp.'] },
  { c: 'av-g-azul', i: '📊', es: ['5. Sigue el progreso', '«👥 Inscritos» muestra quién participa y «📊 Progreso» cuánto ha avanzado cada persona. En «📈 Indicadores» tienes las cifras por proyecto.'], ca: ['5. Segueix el progrés', '«👥 Inscrits» mostra qui hi participa i «📊 Progrés» quant ha avançat cada persona. A «📈 Indicadors» tens les xifres per projecte.'] }
];

// ← 01-intranet.js
function avMostrarGuia(){
  try { localStorage.setItem('logos_aula_guia_vista', '1'); } catch(e){}
  let ov = document.getElementById('av-guia-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'av-guia-ov';
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
  window.__avG = 0; avPintarGuia();
  let x0 = null;
  ov.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  ov.addEventListener('touchend', e => { if(x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if(Math.abs(dx) > 50) avPasoGuia(dx < 0 ? 1 : -1); x0 = null; });
  document.addEventListener('keydown', avTeclaGuia);
}

// ← 01-intranet.js
function avTeclaGuia(e){
  if(!document.getElementById('av-guia-ov')){ document.removeEventListener('keydown', avTeclaGuia); return; }
  if(e.key === 'ArrowRight') avPasoGuia(1); else if(e.key === 'ArrowLeft') avPasoGuia(-1); else if(e.key === 'Escape') document.getElementById('av-guia-ov').remove();
}

// ← 01-intranet.js
function avPasoGuia(d){ const n = window.__avG + d; if(n < 0) return; if(n >= AV_GUIA.length){ const o = document.getElementById('av-guia-ov'); if(o) o.remove(); return; } window.__avG = n; avPintarGuia(); }

// ← 01-intranet.js
function avPintarGuia(){
  const ov = document.getElementById('av-guia-ov'); if(!ov) return;
  const ca = LANG_I === 'ca', i = window.__avG, d = AV_GUIA[i], tx = ca ? d.ca : d.es, ult = i === AV_GUIA.length - 1;
  ov.innerHTML = `<div class="av-guia ${d.c}" role="dialog" aria-label="${ca ? 'Guia de l\'Aula Virtual' : 'Guía del Aula Virtual'}">
    <button class="av-guia-x" onclick="document.getElementById('av-guia-ov').remove()" aria-label="${ca ? 'Tancar' : 'Cerrar'}">✕</button>
    <div class="av-guia-ico">${d.i}</div>
    <h3>${tx[0]}</h3>
    <p>${tx[1]}</p>
    <div class="av-guia-dots">${AV_GUIA.map((_, k) => `<button class="${k === i ? 'on' : ''}" onclick="window.__avG=${k};avPintarGuia()" aria-label="${k + 1}"></button>`).join('')}</div>
    <div class="av-guia-nav">
      <button class="av-guia-b2" ${i === 0 ? 'style="visibility:hidden"' : ''} onclick="avPasoGuia(-1)">‹ ${ca ? 'Anterior' : 'Anterior'}</button>
      <span>${i + 1} / ${AV_GUIA.length}</span>
      <button class="av-guia-b1" onclick="avPasoGuia(1)">${ult ? (ca ? 'Començar ✓' : 'Empezar ✓') : (ca ? 'Següent ›' : 'Siguiente ›')}</button>
    </div>
  </div>`;
}

// ← 01-intranet.js
function chYoEsStaff(){ return (typeof IS_STAFF !== 'undefined' && IS_STAFF) || (typeof LANG_I !== 'undefined'); }

// ← 01-intranet.js
function chMiNombre(){
  if(typeof CURRENT_USER_NOMBRE !== 'undefined' && CURRENT_USER_NOMBRE) return CURRENT_USER_NOMBRE;
  const p = window.__perfilActual || {}; return p.nombre_completo || (CURRENT_USER && CURRENT_USER.email ? CURRENT_USER.email.split('@')[0] : '');
}

// ← 01-intranet.js
async function cursoChatIniciar(cursoId){
  const st = window.__chat[cursoId] = window.__chat[cursoId] || { msgs: [], canal: null, timer: null };
  await cursoChatCargar(cursoId);
  cursoChatContactos(cursoId);
  try {
    if(st.canal) sb.removeChannel(st.canal);
    st.canal = sb.channel('cchat-' + cursoId).on('postgres_changes', { event: '*', schema: 'public', table: 'curso_mensajes', filter: 'curso_id=eq.' + cursoId }, () => cursoChatCargar(cursoId)).subscribe();
  } catch(e){}
  clearInterval(st.timer);
  st.timer = setInterval(() => { if(!document.getElementById('cchat-lista-' + cursoId)){ clearInterval(st.timer); try { if(st.canal) sb.removeChannel(st.canal); } catch(e){} return; } cursoChatCargar(cursoId); }, 20000);
}

// ← 01-intranet.js
async function cursoChatCargar(cursoId){
  const lista = document.getElementById('cchat-lista-' + cursoId); if(!lista) return;
  const { data, error } = await sb.from('curso_mensajes').select('*').eq('curso_id', String(cursoId)).order('creado_en', { ascending: true }).limit(300);
  if(error){ lista.innerHTML = `<div class="cchat-vacio">${/curso_mensajes|does not exist|schema cache/i.test(error.message || '') ? chT('Los mensajes del curso se activan con el SQL 47 en Supabase.', 'Els missatges del curs s\'activen amb l\'SQL 47 a Supabase.') : chEsc(error.message)}</div>`; return; }
  const st = window.__chat[cursoId] || (window.__chat[cursoId] = {});
  st.msgs = (data || []).filter(m => !m.borrado);
  const yo = CURRENT_USER && CURRENT_USER.id, staffVe = typeof LANG_I !== 'undefined';
  const abajo = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60;
  let diaPrev = '';
  lista.innerHTML = st.msgs.length ? st.msgs.map(m => {
    const mio = m.autor_id && m.autor_id === yo, d = m.creado_en ? new Date(m.creado_en) : new Date();
    const dia = d.toLocaleDateString(chL() === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    const sep = dia !== diaPrev ? `<div class="cchat-dia">${dia}</div>` : ''; diaPrev = dia;
    const tel = m.es_staff && st.tels ? st.tels[String(m.autor_email || '').toLowerCase()] : '';
    return `${sep}<div class="cchat-m ${mio ? 'mio' : ''} ${m.es_staff ? 'staff' : ''}">
      ${mio ? '' : `<div class="cchat-a">${chEsc(m.autor_nombre || chT('Participante', 'Participant'))}${m.es_staff ? ` <span class="cchat-tag">Logos</span>` : ''}${tel ? ` <a class="cchat-wa-mini" href="${chWaLink(tel)}" target="_blank" rel="noopener" title="WhatsApp">🟢 WhatsApp</a>` : ''}</div>`}
      <div class="cchat-t">${chEsc(m.texto).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</div>
      <div class="cchat-h">${d.toLocaleTimeString(chL() === 'ca' ? 'ca-ES' : 'es-ES', { hour: '2-digit', minute: '2-digit' })}${(mio || staffVe) ? ` · <button onclick="cursoChatBorrar('${chEsc(cursoId)}','${m.id}')">${chT('borrar', 'esborrar')}</button>` : ''}</div></div>`;
  }).join('') : `<div class="cchat-vacio">${chT('Todavía no hay mensajes. ¡Escribe el primero para saludar al grupo!', 'Encara no hi ha missatges. Escriu el primer per saludar el grup!')}</div>`;
  if(abajo || !st.yaVisto){ lista.scrollTop = lista.scrollHeight; st.yaVisto = true; }
  try { localStorage.setItem(chVistoClave(cursoId), String(st.msgs.length ? st.msgs[st.msgs.length - 1].creado_en : '')); } catch(e){}
}

// ← 01-intranet.js
async function cursoChatContactos(cursoId){
  const host = document.getElementById('cchat-wa-' + cursoId); if(!host) return;
  try {
    const { data, error } = await sb.rpc('curso_contactos', { p_curso: String(cursoId) });
    if(error || !Array.isArray(data)) return;
    const st = window.__chat[cursoId]; st.tels = {}; data.forEach(c => { st.tels[c.email] = c.telefono; });
    const doc = data[0];
    host.innerHTML = data.slice(0, 2).map(c => `<a class="cchat-wa-btn" href="${chWaLink(c.telefono, chT('Hola ' + c.nombre + ', te escribo por el curso.', 'Hola ' + c.nombre + ', t\'escric pel curs.'))}" target="_blank" rel="noopener">🟢 WhatsApp ${chEsc(String(c.nombre).split(' ')[0])}</a>`).join('');
    if(doc) cursoChatCargar(cursoId);
  } catch(e){}
}

// ← 01-intranet.js
async function cursoChatEnviar(cursoId){
  const ta = document.getElementById('cchat-txt-' + cursoId); if(!ta) return;
  const texto = ta.value.trim(); if(!texto) return;
  if(/\b\d{8}[A-Z]\b|\b[XYZ]\d{7}[A-Z]\b/i.test(texto) && !confirm(chT('Parece que el mensaje contiene un DNI/NIE. Lo verá todo el grupo. ¿Enviar igualmente?', 'Sembla que el missatge conté un DNI/NIE. Ho veurà tot el grup. Enviar igualment?'))) return;
  ta.disabled = true;
  const fila = { curso_id: String(cursoId), autor_id: CURRENT_USER.id, autor_email: CURRENT_USER.email, autor_nombre: chMiNombre(), es_staff: typeof LANG_I !== 'undefined' || !!(typeof IS_STAFF !== 'undefined' && IS_STAFF), texto };
  const { error } = await sb.from('curso_mensajes').insert(fila);
  ta.disabled = false;
  if(error){ alert(/curso_mensajes|does not exist|schema cache/i.test(error.message || '') ? chT('Falta ejecutar el SQL 47 en Supabase.', 'Cal executar l\'SQL 47 a Supabase.') : (/row-level|permission/i.test(error.message || '') ? chT('Solo pueden escribir las personas inscritas en el curso.', 'Només hi poden escriure les persones inscrites al curs.') : error.message)); return; }
  ta.value = ''; ta.style.height = 'auto'; ta.focus();
  const st = window.__chat[cursoId]; if(st) st.yaVisto = false;
  await cursoChatCargar(cursoId);
}

// ← 01-intranet.js
async function cursoChatBorrar(cursoId, id){
  if(!confirm(chT('¿Borrar este mensaje?', 'Esborrar aquest missatge?'))) return;
  const { error } = await sb.from('curso_mensajes').update({ borrado: true }).eq('id', id);
  if(error){ alert(error.message); return; }
  cursoChatCargar(cursoId);
}

// ← 01-intranet.js
async function cursoChatAbrir(cursoId, nombre){
  let ov = document.getElementById('cchat-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'cchat-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:14px;';
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  ov.innerHTML = `<div style="width:100%;max-width:720px;margin:10px 0;background:var(--card,#fff);border-radius:18px;padding:12px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px;"><strong>${chEsc(nombre || '')}</strong><button class="link-btn" onclick="document.getElementById('cchat-ov').remove()">✕</button></div>
    ${cursoChatHtml(cursoId)}
    <details class="plegable"><summary><span>👥 ${chT('Participantes y WhatsApp', 'Participants i WhatsApp')}</span><span class="plegable-n" id="cchat-np">…</span></summary><div class="plegable-c" id="cchat-part"><div class="placeholder">${TI[LANG_I].cargando}</div></div></details>
  </div>`;
  document.body.appendChild(ov);
  cursoChatIniciar(cursoId);
  try {
    const { data: ins } = await sb.from('cursos_inscripciones').select('usuario_id').eq('curso_id', cursoId).eq('estado', 'inscrito');
    const ids = [...new Set((ins || []).map(i => i.usuario_id).filter(Boolean))];
    const { data: ps } = ids.length ? await sb.from('perfiles').select('id, nombre_completo, telefono').in('id', ids) : { data: [] };
    const host = document.getElementById('cchat-part'), n = document.getElementById('cchat-np'); if(n) n.textContent = (ps || []).length;
    if(host) host.innerHTML = (ps || []).length ? (ps || []).sort((a, b) => String(a.nombre_completo).localeCompare(String(b.nombre_completo))).map(p => `<div class="panel-stat-row"><span>${chEsc(p.nombre_completo || '—')}</span>${p.telefono ? `<a class="cchat-wa-btn" href="${chWaLink(p.telefono, chT('Hola ' + String(p.nombre_completo || '').split(' ')[0] + ', te escribo por el curso «' + (nombre || '') + '».', 'Hola ' + String(p.nombre_completo || '').split(' ')[0] + ', t\'escric pel curs «' + (nombre || '') + '».'))}" target="_blank" rel="noopener">🟢 WhatsApp</a>` : `<span class="subtle" style="margin:0;font-size:11.5px;">${chT('sin teléfono', 'sense telèfon')}</span>`}</div>`).join('')
      : `<div class="empty-note">${chT('Todavía no hay personas inscritas (en los cursos del equipo participa todo el equipo).', 'Encara no hi ha persones inscrites (als cursos de l\'equip hi participa tot l\'equip).')}</div>`;
  } catch(e){}
}

// ← 01-intranet.js
async function cursoChatInsignias(){
  for(const b of document.querySelectorAll('[data-chat-curso]')){
    const n = await cursoChatNuevos(b.dataset.chatCurso);
    const viejo = b.querySelector('.cchat-badge'); if(viejo) viejo.remove();
    if(n) b.insertAdjacentHTML('beforeend', `<span class="cchat-badge">${n}</span>`);
  }
}

// ← 01-intranet.js
async function staffGuardarTelefono(tel){
  let r = await sb.rpc('staff_mi_telefono', { p_tel: tel });
  if(r.error){ r = await sb.from('staff').update({ telefono: tel }).eq('email', CURRENT_USER.email).select('email'); if(!r.error && !(r.data || []).length) r = { error: { message: acL('Falta ejecutar el SQL 47 en Supabase.', 'Cal executar l\'SQL 47 a Supabase.') } }; }
  if(r.error){ alert(/staff_mi_telefono|telefono|schema cache/i.test(r.error.message || '') ? acL('Falta ejecutar el SQL 47 en Supabase.', 'Cal executar l\'SQL 47 a Supabase.') : r.error.message); return false; }
  if(window.__staffYo) window.__staffYo.telefono = tel;
  return true;
}

// ← 01-intranet.js
function staffPedirTelefono(forzar){
  const yo = window.__staffYo; if(!yo || !('telefono' in yo)) { if(forzar) alert(acL('Falta ejecutar el SQL 47 en Supabase.', 'Cal executar l\'SQL 47 a Supabase.')); return; }
  if(!forzar){ if(yo.telefono) return; try { if(localStorage.getItem('logos_tel_preguntado') === isoLocal()) return; localStorage.setItem('logos_tel_preguntado', isoLocal()); } catch(e){} }
  let ov = document.getElementById('tel-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'tel-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9600;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.innerHTML = `<div class="panel-card" style="width:100%;max-width:420px;margin:0;background:#fff;">
    <h3 style="margin:0 0 6px;">📱 ${acL('Tu número de móvil (WhatsApp)', 'El teu número de mòbil (WhatsApp)')}</h3>
    <p class="subtle" style="margin:0 0 10px;font-size:13px;">${acL('Lo usarán los participantes de tus cursos y el equipo para escribirte por WhatsApp desde la plataforma (botón «🟢 WhatsApp»). No se muestra a nadie más.', 'El faran servir els participants dels teus cursos i l\'equip per escriure\'t per WhatsApp des de la plataforma (botó «🟢 WhatsApp»). No es mostra a ningú més.')}</p>
    <input type="tel" id="tel-input" placeholder="600 000 000" value="${chEsc(yo.telefono || '')}" style="width:100%;box-sizing:border-box;font-size:16px;padding:10px;border:1.5px solid var(--line);border-radius:10px;">
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
      <button class="primary-btn" style="margin:0;width:auto;" onclick="(async()=>{const v=document.getElementById('tel-input').value.trim(); if(v.replace(/[^0-9]/g,'').length<9){alert(acL('Escribe un número válido (9 cifras o con prefijo).','Escriu un número vàlid (9 xifres o amb prefix).'));return;} if(await staffGuardarTelefono(v)){document.getElementById('tel-ov').remove();alert(acL('✅ Guardado.','✅ Desat.'));}})()">${acL('Guardar', 'Desar')}</button>
      <button class="primary-btn" style="margin:0;width:auto;background:#bbb;" onclick="document.getElementById('tel-ov').remove()">${acL('Más tarde', 'Més tard')}</button>
    </div></div>`;
  document.body.appendChild(ov);
  setTimeout(() => { const i = document.getElementById('tel-input'); if(i) i.focus(); }, 50);
}

// ← 01-intranet.js
const INC_ES_INTRA = typeof LANG_I !== 'undefined';

// ← 01-intranet.js
function incDestinos(){
  return INC_ES_INTRA
    ? [['rrhh', '🧑‍💼', incT('RR. HH.', 'RR. HH.'), incT('Nóminas, contrato, horarios, vacaciones, fichajes…', 'Nòmines, contracte, horaris, vacances, fitxatges…')],
       ['administracion', '🏢', incT('Administración', 'Administració'), incT('Material, salas, organización, permisos…', 'Material, sales, organització, permisos…')],
       ['tecnica', '🛠️', incT('Soporte técnico', 'Suport tècnic'), incT('La intranet no funciona bien: errores, no carga, no deja guardar…', 'La intranet no funciona bé: errors, no carrega, no deixa desar…')]]
    : [['administracion', '🏢', incT('Administración de Logos', 'Administració de Logos'), incT('Citas, atención, tus datos, una queja o sugerencia…', 'Cites, atenció, les teves dades, una queixa o suggeriment…')],
       ['tecnica', '🛠️', incT('La app no funciona bien', 'L\'app no funciona bé'), incT('Errores, no carga, no deja entrar o guardar…', 'Errors, no carrega, no deixa entrar o desar…')]];
}

// ← 01-intranet.js
const incNombreDestino = d => ({ rrhh: incT('RR. HH.', 'RR. HH.'), administracion: incT('Administración', 'Administració'), tecnica: incT('Soporte técnico', 'Suport tècnic') }[d] || d);

// ← 01-intranet.js
const incEsc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ← 01-intranet.js
function incAbrir(destinoInicial){
  if(!CURRENT_USER){ alert(incT('Para enviar un aviso tienes que entrar con tu cuenta. También puedes llamar al 630 46 15 60.', 'Per enviar un avís has d\'entrar amb el teu compte. També pots trucar al 630 46 15 60.')); return; }
  let ov = document.getElementById('inc-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'inc-ov'; ov.className = 'inc-ov';
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  window.__incDestino = destinoInicial || '';
  ov.innerHTML = `<div class="inc-card" role="dialog" aria-modal="true">
    <div class="inc-cab"><span class="inc-cab-i">🆘</span><div><h3>${incT('Avisar de una incidencia', 'Avisar d\'una incidència')}</h3><small>${incT('Cuéntanos qué pasa y quién debe ocuparse.', 'Explica\'ns què passa i qui se n\'ha d\'ocupar.')}</small></div><button class="inc-x" onclick="document.getElementById('inc-ov').remove()" aria-label="${incT('Cerrar', 'Tancar')}">✕</button></div>
    <div class="inc-paso">1 · ${incT('¿A quién va dirigida?', 'A qui va adreçada?')}</div>
    <div class="inc-dest" id="inc-dest">${incDestinos().map(d => `<button type="button" class="inc-d ${window.__incDestino === d[0] ? 'sel' : ''}" data-d="${d[0]}" onclick="window.__incDestino='${d[0]}';document.querySelectorAll('#inc-dest .inc-d').forEach(b=>b.classList.toggle('sel', b.dataset.d==='${d[0]}'))"><span class="inc-d-i">${d[1]}</span><span><strong>${d[2]}</strong><small>${d[3]}</small></span></button>`).join('')}</div>
    <div class="inc-paso">2 · ${incT('¿Qué pasa?', 'Què passa?')}</div>
    <input id="inc-asunto" maxlength="120" placeholder="${incT('En pocas palabras (ej.: no puedo subir un documento)', 'En poques paraules (ex.: no puc pujar un document)')}">
    <textarea id="inc-texto" rows="4" maxlength="3000" placeholder="${incT('Explícalo con detalle: qué hacías, qué esperabas y qué ha pasado.', 'Explica-ho amb detall: què feies, què esperaves i què ha passat.')}"></textarea>
    <div class="inc-nota">ℹ️ ${incT('Se adjunta sola la pantalla en la que estás y el tipo de dispositivo, para encontrar el problema más rápido. No compartas contraseñas.', 'S\'adjunta sola la pantalla on ets i el tipus de dispositiu, per trobar el problema més ràpid. No comparteixis contrasenyes.')}</div>
    <div id="inc-msg"></div>
    <button class="inc-env" id="inc-env" onclick="incEnviar()">📨 ${incT('Enviar aviso', 'Enviar avís')}</button>
  </div>`;
  document.body.appendChild(ov);
  setTimeout(() => { const i = document.getElementById('inc-asunto'); if(i) i.focus(); }, 60);
}

// ← 01-intranet.js
async function incEnviar(){
  const msg = document.getElementById('inc-msg'), btn = document.getElementById('inc-env');
  const destino = window.__incDestino, asunto = (document.getElementById('inc-asunto').value || '').trim(), texto = (document.getElementById('inc-texto').value || '').trim();
  if(!destino){ msg.innerHTML = `<div class="auth-error">${incT('Elige a quién va dirigida.', 'Tria a qui va adreçada.')}</div>`; return; }
  if(asunto.length < 3){ msg.innerHTML = `<div class="auth-error">${incT('Escribe en pocas palabras qué pasa.', 'Escriu en poques paraules què passa.')}</div>`; document.getElementById('inc-asunto').focus(); return; }
  btn.disabled = true;
  const act = document.querySelector('.screen.active');
  const nombre = INC_ES_INTRA ? (typeof CURRENT_USER_NOMBRE !== 'undefined' && CURRENT_USER_NOMBRE) || CURRENT_USER.email : ((window.__perfilActual || {}).nombre_completo || CURRENT_USER.email);
  const ver = INC_ES_INTRA ? (typeof APP_VERSION_INTRANET !== 'undefined' ? APP_VERSION_INTRANET : '') : (typeof APP_VERSION_ACOMP !== 'undefined' ? APP_VERSION_ACOMP : '');
  const fila = { origen: INC_ES_INTRA ? 'intranet' : 'acompanya', destino, asunto, texto: texto || null, pantalla: act ? act.id.replace('screen-', '') : '', version: (String(ver).match(/v\d+/) || [String(ver).slice(0, 20)])[0],
    dispositivo: `${window.innerWidth}x${window.innerHeight} · ${/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'móvil' : 'ordenador'} · ${(navigator.userAgent.match(/(Chrome|Firefox|Safari|Edg)\/[\d.]+/) || [''])[0]}`,
    autor_id: CURRENT_USER.id, autor_email: CURRENT_USER.email, autor_nombre: nombre };
  const { error } = await sb.from('incidencias').insert(fila);
  if(error){
    btn.disabled = false;
    msg.innerHTML = `<div class="auth-error">${/incidencias|schema cache|does not exist/i.test(error.message || '') ? incT('Los avisos de incidencias aún no están activados (falta el SQL 51). Mientras tanto llama al 630 46 15 60.', 'Els avisos d\'incidències encara no estan activats (falta l\'SQL 51). Mentrestant truca al 630 46 15 60.') : incEsc(error.message)}</div>`;
    return;
  }
  if(!INC_ES_INTRA){ try { await sb.from('notificaciones').insert({ usuario_id: CURRENT_USER.id, tipo: 'incidencia', mensaje: `🆘 ${nombre} avisa de una incidencia (${incNombreDestino(destino)}): ${asunto}` }); } catch(e){} }
  document.querySelector('#inc-ov .inc-card').innerHTML = `<div class="inc-ok"><div class="inc-ok-i">✅</div><h3>${incT('Aviso enviado', 'Avís enviat')}</h3>
    <p>${incT(`Lo ha recibido ${incNombreDestino(destino)}. Verás la respuesta en «Mis avisos».`, `L'ha rebut ${incNombreDestino(destino)}. Veuràs la resposta a «Els meus avisos».`)}</p>
    <button class="inc-env" onclick="document.getElementById('inc-ov').remove();if(typeof incRefrescar==='function')incRefrescar()">${incT('Entendido', 'Entesos')}</button></div>`;
}

// ← 01-intranet.js
async function incMisAvisosHtml(){
  if(!CURRENT_USER) return '';
  const { data, error } = await sb.from('incidencias').select('*').eq('autor_id', CURRENT_USER.id).order('creado_en', { ascending: false }).limit(30);
  if(error) return '';
  const lista = data || [];
  if(!lista.length) return `<div class="inc-vacio">${incT('No has enviado ningún aviso.', 'No has enviat cap avís.')}</div>`;
  return lista.map(i => `<div class="inc-it inc-${i.estado || 'abierta'}"><div class="inc-it-c"><strong>${incEsc(i.asunto)}</strong><span class="inc-est">${incEstado(i.estado || 'abierta')}</span></div>
    <small>${incNombreDestino(i.destino)} · ${new Date(i.creado_en || Date.now()).toLocaleDateString(INC_L() === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
    ${i.respuesta ? `<div class="inc-resp">💬 ${incEsc(i.respuesta)}</div>` : ''}</div>`).join('');
}

// ← 01-intranet.js
const incEstado = e => ({ abierta: '🔴 ' + incT('Abierta', 'Oberta'), en_curso: '🟡 ' + incT('En curso', 'En curs'), resuelta: '🟢 ' + incT('Resuelta', 'Resolta') }[e] || e);

// ← 01-intranet.js
function incSoyResponsable(){ const yo = window.__staffYo || {}; return IS_ADMIN || IS_RRHH || IS_RRHH_SOLO || !!yo.es_soporte; }

// ← 01-intranet.js
function incRefrescar(){ if(document.getElementById('incidencias-content') && document.getElementById('screen-incidencias').classList.contains('active')) renderIncidencias(); incBadge(); }

// ← 01-intranet.js
async function incBadge(){
  const el = document.getElementById('inc-nav-n'); if(!el || !incSoyResponsable()) return;
  try {
    const { data, error } = await sb.from('incidencias').select('id, destino, autor_id').neq('estado', 'resuelta').limit(500);
    const n = error ? 0 : (data || []).filter(i => i.autor_id !== CURRENT_USER.id && incMeToca(i.destino)).length;
    el.textContent = n; el.style.display = n ? '' : 'none';
  } catch(e){}
}

// ← 01-intranet.js
async function renderIncidencias(){
  const cont = document.getElementById('incidencias-content'); if(!cont) return;
  cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const resp = incSoyResponsable();
  let porAtender = [], err = null;
  if(resp){
    const r = await sb.from('incidencias').select('*').order('creado_en', { ascending: false }).limit(400);
    err = r.error; porAtender = (r.data || []).filter(i => incMeToca(i.destino));
  }
  window.__incLista = porAtender;
  const f = window.__incFiltro;
  const vis = porAtender.filter(i => f === 'todas' ? true : (f === 'resueltas' ? i.estado === 'resuelta' : i.estado !== 'resuelta'));
  const quienAtiende = [IS_ADMIN ? acL('todas menos los fallos técnicos (administración)', 'totes menys els errors tècnics (administració)') : '', (IS_RRHH || IS_RRHH_SOLO) && !IS_ADMIN ? 'RR. HH.' : '', (window.__staffYo || {}).es_soporte && !IS_ADMIN ? acL('soporte técnico', 'suport tècnic') : ''].filter(Boolean).join(' · ');
  const tarjeta = (i, k) => `<div class="inc-it inc-${i.estado}">
      <div class="inc-it-c"><strong>${incEsc(i.asunto)}</strong><span class="inc-est">${incEstado(i.estado)}</span></div>
      <small>${i.origen === 'acompanya' ? '🧑‍🤝‍🧑 ' + acL('Ciudadanía', 'Ciutadania') : '👥 ' + acL('Equipo', 'Equip')} · ${incEsc(i.autor_nombre || i.autor_email || '')} · ${incNombreDestino(i.destino)} · ${new Date(i.creado_en).toLocaleString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>
      ${i.texto ? `<div class="inc-txt">${incEsc(i.texto)}</div>` : ''}
      <div class="inc-meta">${i.pantalla ? '🖥️ ' + incEsc(i.pantalla) : ''}${i.dispositivo ? ' · ' + incEsc(i.dispositivo) : ''}${i.version ? ' · ' + incEsc(String(i.version).slice(0, 20)) : ''}${i.autor_email ? ` · <a href="mailto:${incEsc(i.autor_email)}?subject=${encodeURIComponent('Logos · ' + i.asunto)}">✉️ ${incEsc(i.autor_email)}</a>` : ''}</div>
      ${i.respuesta ? `<div class="inc-resp">💬 ${incEsc(i.respuesta)}${i.respondido_por ? `<br><small>— ${incEsc(equipoNombre ? equipoNombre(i.respondido_por) : i.respondido_por)}</small>` : ''}</div>` : ''}
      <div class="inc-gest">
        <textarea id="inc-r-${k}" rows="2" placeholder="${acL('Respuesta para la persona (la verá en «Mis avisos»)', 'Resposta per a la persona (la veurà a «Els meus avisos»)')}"></textarea>
        <select id="inc-e-${k}">${['abierta', 'en_curso', 'resuelta'].map(e => `<option value="${e}"${e === i.estado ? ' selected' : ''}>${incEstado(e)}</option>`).join('')}</select>
        <button onclick="incGuardar(${k})">💾 ${acL('Guardar', 'Desar')}</button>
      </div></div>`;
  cont.innerHTML = `
    <div class="inc-intro">
      <button class="inc-boton" onclick="incAbrir()"><span class="inc-cab-i">🆘</span><span><strong>${acL('Avisar de una incidencia', 'Avisar d\'una incidència')}</strong><small>${acL('A RR. HH., a Administración o a Soporte técnico', 'A RR. HH., a Administració o a Suport tècnic')}</small></span></button>
    </div>
    ${resp ? `<div class="panel-card" style="margin-top:14px;">
      <h3 style="margin-top:0;">📥 ${acL('Por atender', 'Per atendre')} <span class="subtle" style="font-size:12px;">${quienAtiende}</span></h3>
      ${err ? `<div class="auth-error">${/incidencias|schema cache|does not exist/i.test(err.message || '') ? acL('Falta ejecutar el SQL 51 en Supabase.', 'Cal executar l\'SQL 51 a Supabase.') : escAttr(err.message)}</div>` : ''}
      <div class="inc-filtros">${[['pendientes', acL('Pendientes', 'Pendents')], ['resueltas', acL('Resueltas', 'Resoltes')], ['todas', acL('Todas', 'Totes')]].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" onclick="window.__incFiltro='${k}';renderIncidencias()">${t} ${k === 'pendientes' ? porAtender.filter(i => i.estado !== 'resuelta').length : (k === 'resueltas' ? porAtender.filter(i => i.estado === 'resuelta').length : porAtender.length)}</button>`).join('')}</div>
      ${vis.length ? vis.map(i => tarjeta(i, porAtender.indexOf(i))).join('') : `<div class="inc-vacio">${acL('Nada por aquí. 👍', 'Res per aquí. 👍')}</div>`}
    </div>` : ''}
    <div class="panel-card" style="margin-top:14px;"><h3 style="margin-top:0;">📤 ${acL('Mis avisos', 'Els meus avisos')}</h3><div id="inc-mios">${await incMisAvisosHtml()}</div></div>
    ${IS_ADMIN ? `<p class="subtle" style="font-size:12.5px;">🛠️ ${acL('Quién recibe las de soporte técnico se elige en Administrador › Gestión de personal («🛠️ Soporte técnico»).', 'Qui rep les de suport tècnic es tria a Administrador › Gestió de personal («🛠️ Suport tècnic»).')}</p>` : ''}`;
  incBadge();
}

// ← 01-intranet.js
async function incGuardar(k){
  const i = (window.__incLista || [])[k]; if(!i) return;
  const respuesta = (document.getElementById('inc-r-' + k).value || '').trim(), estado = document.getElementById('inc-e-' + k).value;
  const cambios = { estado };
  if(respuesta){ cambios.respuesta = respuesta; cambios.respondido_por = CURRENT_USER.email; cambios.respondido_en = new Date().toISOString(); }
  const { data, error } = await sb.from('incidencias').update(cambios).eq('id', i.id).select('id');
  if(error || !(data || []).length){ alert(error ? error.message : acL('No se ha podido guardar (sin permiso).', 'No s\'ha pogut desar (sense permís).')); return; }
  if(respuesta && i.origen === 'acompanya' && i.autor_id){
    try { await sb.from('notificaciones').insert({ usuario_id: i.autor_id, tipo: 'incidencia_respuesta', mensaje: `Logos ha respondido a tu aviso «${i.asunto}»: ${respuesta}` }); } catch(e){}
  }
  renderIncidencias();
}

// ← 01-intranet.js
async function eqVistaPintar(forzar){
  const host = document.getElementById('eq-vista'); if(!host) return;
  if(window.__eqvDatos && !forzar){ eqVistaTabla(); return; }
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const hoy = new Date(), mes1 = new Date(hoy.getFullYear(), hoy.getMonth(), 1), anio1 = new Date(hoy.getFullYear(), 0, 1);
  const q = p => p.then(r => r, () => ({ data: [] }));
  const [st, hc, ph, fi, va, nom, doc, frm] = await Promise.all([
    q(sb.from('staff').select('*')), q(sb.from('horas_contrato').select('*')), q(sb.from('personal_horarios').select('persona_email, dia, desde, hasta')),
    q(traerTodoPaginado((a, b) => sb.from('fichajes').select('tecnico_email, entrada, salida, cerrado_automaticamente').gte('entrada', anio1.toISOString()).range(a, b))),
    q(sb.from('vacaciones_solicitudes').select('persona_email, estado')), q(sb.from('personal_nominas').select('persona_email')), q(sb.from('personal_documentos').select('persona_email')), q(sb.from('personal_formaciones').select('persona_email'))]);
  const lc = e => String(e || '').toLowerCase(), cnt = (r, k) => { const m = {}; ((r && r.data) || []).forEach(x => { m[lc(x[k])] = (m[lc(x[k])] || 0) + 1; }); return m; };
  const contrato = {}; ((hc && hc.data) || []).forEach(h => { contrato[lc(h.email)] = Number(h.horas_semana) || null; });
  const dias = ['', 'L', 'M', 'X', 'J', 'V', 'S', 'D'], horario = {};
  ((ph && ph.data) || []).slice().sort((a, b) => a.dia - b.dia || String(a.desde).localeCompare(String(b.desde))).forEach(t => { (horario[lc(t.persona_email)] = horario[lc(t.persona_email)] || []).push(`${dias[t.dia] || t.dia} ${String(t.desde).slice(0, 5)}–${String(t.hasta).slice(0, 5)}`); });
  const F = sinBorrados((fi && fi.data) || []), fich = {};
  F.forEach(f => { const e = lc(f.tecnico_email), x = fich[e] = fich[e] || { mes: 0, anio: 0, diasMes: new Set(), ult: null, olv: 0 }; const m = Math.max(0, (fichajeFin(f, hoy) - new Date(f.entrada)) / 60000);
    x.anio += m; if(new Date(f.entrada) >= mes1){ x.mes += m; x.diasMes.add(isoLocal(new Date(f.entrada))); } if(!x.ult || f.entrada > x.ult) x.ult = f.entrada; if(f.cerrado_automaticamente) x.olv++; });
  const vacP = {}; ((va && va.data) || []).forEach(v => { if(/pend/i.test(v.estado || '')) vacP[lc(v.persona_email)] = (vacP[lc(v.persona_email)] || 0) + 1; });
  window.__eqvDatos = { staff: (st && st.data && st.data.length ? st.data : (window.__staffLista || [])), contrato, horario, fich, vacP, nom: cnt(nom, 'persona_email'), doc: cnt(doc, 'persona_email'), frm: cnt(frm, 'persona_email') };
  eqVistaTabla();
}

// ← 01-intranet.js
function eqVistaFilas(){
  const D = window.__eqvDatos, st = window.__eqv, q = normTxt(st.q || ''), lc = e => String(e || '').toLowerCase();
  const rol = s => s.es_admin ? acL('Administración', 'Administració') : s.ambito === 'docente' ? acL('Docente', 'Docent') : s.ambito === 'rrhh' ? 'RR. HH.' : s.ambito === 'jovenes' ? acL('Jóvenes en acción', 'Joves en acció') : s.es_rrhh ? acL('Técnico/a + RR. HH.', 'Tècnic/a + RR. HH.') : acL('Técnico/a', 'Tècnic/a');
  return D.staff.filter(s => (!st.activas || s.activo !== false) && (!q || normTxt([s.nombre, s.email, s.telefono, s.correo_personal].join(' ')).includes(q)))
    .sort((a, b) => (a.activo === false) - (b.activo === false) || String(a.nombre || a.email).localeCompare(String(b.nombre || b.email)))
    .map(s => { const e = lc(s.email), f = D.fich[e] || { mes: 0, anio: 0, diasMes: new Set(), ult: null, olv: 0 };
      return { s, e, rol: rol(s), contrato: D.contrato[e], horario: (D.horario[e] || []).join(' · '), f, nom: D.nom[e] || 0, doc: D.doc[e] || 0, frm: D.frm[e] || 0, vac: D.vacP[e] || 0 }; });
}

// ← 01-intranet.js
function eqVistaTabla(){
  const host = document.getElementById('eq-vista'); if(!host || !window.__eqvDatos) return;
  const st = window.__eqv, L = eqVistaFilas(), si = b => b ? '✅' : '<span class="eqv-no">—</span>', ED = !!(st.edit && eqvPuedeEditar());
  const fh = iso => iso ? new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
  host.innerHTML = `
    <div class="eqv-barra">
      <input type="search" value="${escAttr(st.q)}" placeholder="🔎 ${acL('Buscar por nombre, correo o teléfono…', 'Cercar per nom, correu o telèfon…')}" oninput="window.__eqv.q=this.value;clearTimeout(window.__eqvT);window.__eqvT=setTimeout(eqVistaTabla,250)">
      <label><input type="checkbox" ${st.activas ? 'checked' : ''} onchange="window.__eqv.activas=this.checked;eqVistaTabla()"> ${acL('Solo personas activas', 'Només persones actives')}</label>
      <span style="flex:1"></span>
      <button class="link-btn" onclick="document.getElementById('eq-vista').classList.toggle('eqv-full');document.body.classList.toggle('eqv-abierta')">⛶ ${acL('Pantalla completa', 'Pantalla completa')}</button>
      <button class="link-btn" onclick="eqVistaPintar(true)">🔄 ${acL('Actualizar', 'Actualitzar')}</button>
      ${eqvPuedeEditar() && st.edit ? `<button class="sv-btn" onclick="eqCambiarDominio()">🌐 ${acL('Cambiar el dominio de todos', 'Canviar el domini de tots')}</button>` : ''}
      ${eqvPuedeEditar() ? `<button class="sv-btn${st.edit ? ' pri' : ''}" onclick="window.__eqv.edit=!window.__eqv.edit;eqVistaTabla()">${st.edit ? '✅ ' + acL('Terminar de editar', 'Acabar d\'editar') : '✏️ ' + acL('Editar teléfonos y correos', 'Editar telèfons i correus')}</button>` : ''}
      <button class="sv-btn pri" onclick="eqVistaExcel()">⬇️ Excel</button>
    </div>
    ${st.edit && eqvPuedeEditar() ? `<div class="info-box" style="margin:0 0 8px;font-size:12.5px;">✏️ ${acL('Escribe el teléfono o el correo personal y sal de la casilla (o pulsa Intro): se guarda solo. El <strong>correo de la intranet</strong> (el de entrar) se cambia con ✏️ a su lado, o el de todos con «Cambiar el dominio de todos».', 'Escriu el telèfon o el correu personal i surt de la casella (o prem Intro): es desa sol. El <strong>correu de la intranet</strong> és el d\'entrar i no es canvia aquí.')}</div>` : ''}
    <p class="subtle" style="font-size:12px;margin:0 0 8px;">${L.length} ${acL('personas', 'persones')} · ${acL('Desliza la tabla a la derecha para ver todas las columnas. Pulsa un nombre para abrir su ficha completa.', 'Llisca la taula a la dreta per veure totes les columnes. Prem un nom per obrir-ne la fitxa completa.')}</p>
    <div class="eqv-w"><table class="sl-t eqv-t"><thead><tr>
      <th>${acL('Nombre y apellidos', 'Nom i cognoms')}</th><th>${acL('Teléfono', 'Telèfon')}</th><th>${acL('Correo de la intranet', 'Correu de la intranet')}</th><th>${acL('Correo personal', 'Correu personal')}</th><th>${acL('Rol', 'Rol')}</th>
      <th class="c">${acL('Admin.', 'Admin.')}</th><th class="c">RR. HH.</th><th class="c">${acL('Soporte', 'Suport')}</th><th class="c">${acL('Móvil', 'Mòbil')}</th><th class="c">${acL('Citas', 'Cites')}</th><th>${acL('Plaza fija', 'Plaça fixa')}</th>
      <th class="n">${acL('Contrato', 'Contracte')}</th><th>${acL('Horario', 'Horari')}</th><th class="n">${acL('Fichado este mes', 'Fitxat aquest mes')}</th><th class="n">${acL('Días', 'Dies')}</th><th class="n">${acL('Fichado este año', 'Fitxat aquest any')}</th><th>${acL('Último fichaje', 'Darrer fitxatge')}</th><th class="n">${acL('Salidas olvidadas', 'Sortides oblidades')}</th>
      <th class="n">${acL('Nóminas', 'Nòmines')}</th><th class="n">${acL('Documentos', 'Documents')}</th><th class="n">${acL('Formaciones', 'Formacions')}</th><th class="n">${acL('Vacaciones pendientes', 'Vacances pendents')}</th><th>${acL('Contraseña', 'Contrasenya')}</th><th>${acL('Estado', 'Estat')}</th></tr></thead>
    <tbody>${L.map(x => { const s = x.s; return `<tr${s.activo === false ? ' class="eqv-baja"' : ''}>
      <td><button class="link-btn eqv-nom" onclick="eqFichaAbrir('${escAttr(s.email)}')">${escAttr(s.nombre || s.email)}</button></td>
      ${ED ? `<td><input class="eqv-in" type="tel" inputmode="tel" value="${escAttr(s.telefono || '')}" placeholder="${acL('Teléfono', 'Telèfon')}" onkeydown="if(event.key==='Enter')this.blur()" onchange="eqVistaCampo('${escAttr(s.email)}','telefono',this)"></td>` : `<td>${s.telefono ? `<a href="tel:${escAttr(String(s.telefono).replace(/[^\d+]/g, ''))}">${escAttr(s.telefono)}</a>` : '—'}</td>`}<td>${escAttr(s.email)}${ED ? ` <button class="link-btn" style="font-size:12px;" title="${acL('Cambiar el correo de entrada', 'Canviar el correu d\'entrada')}" onclick="eqCambiarCorreo('${escAttr(s.email)}')">✏️</button>` : ''}</td>${ED ? `<td><input class="eqv-in" type="email" value="${escAttr(s.correo_personal || '')}" placeholder="${acL('correo@personal', 'correu@personal')}" onkeydown="if(event.key==='Enter')this.blur()" onchange="eqVistaCampo('${escAttr(s.email)}','correo_personal',this)"></td>` : `<td>${escAttr(s.correo_personal || '—')}</td>`}<td>${escAttr(x.rol)}</td>
      <td class="c">${si(s.es_admin)}</td><td class="c">${si(s.es_rrhh || s.ambito === 'rrhh')}</td><td class="c">${si(s.es_soporte)}</td><td class="c">${si(s.movil_permitido)}</td><td class="c">${si(typeof atiendeCitas === 'function' ? atiendeCitas(s) : s.acepta_citas)}</td><td>${escAttr(s.sala_fija || '—')}</td>
      <td class="n">${x.contrato ? x.contrato + ' h' : '—'}</td><td class="eqv-hor">${escAttr(x.horario || '—')}</td><td class="n"><strong>${hrFmtMin(x.f.mes)}</strong></td><td class="n">${x.f.diasMes.size}</td><td class="n">${hrFmtMin(x.f.anio)}</td><td>${fh(x.f.ult)}</td><td class="n">${x.f.olv || '—'}</td>
      <td class="n">${x.nom || '—'}</td><td class="n">${x.doc || '—'}</td><td class="n">${x.frm || '—'}</td><td class="n">${x.vac ? `<span class="chip gold">${x.vac}</span>` : '—'}</td>
      <td>${s.clave_cambiada === false ? `<span class="chip gold">${acL('provisional', 'provisional')}</span>` : acL('propia', 'pròpia')}</td><td>${s.activo === false ? `<span class="chip off">${acL('de baja', 'de baixa')}</span>` : `<span class="chip good">${acL('activa', 'activa')}</span>`}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="subtle" style="font-size:11.5px;margin:8px 0 0;">🔒 ${acL('Las contraseñas están cifradas: nadie puede verlas. «Provisional» = aún usa la que le puso la administración.', 'Les contrasenyes estan xifrades: ningú no les pot veure. «Provisional» = encara fa servir la que li va posar l\'administració.')}</p>`;
}

// v343 · La administración cambia el correo de entrada (SQL-141): cuenta, ficha y todo lo que guarda ese correo. La contraseña no cambia.
async function eqCambiarCorreo(viejo){
  const nuevo = prompt(acL(`Nuevo correo de entrada para ${viejo}:\n\n(Seguirá con la misma contraseña. El buzón nuevo tiene que existir para poder recuperar la contraseña.)`, `Nou correu d'entrada per a ${viejo}:\n\n(Seguirà amb la mateixa contrasenya. La bústia nova ha d'existir per poder recuperar la contrasenya.)`), viejo);
  if(nuevo === null) return;
  const v = String(nuevo).trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){ alert(acL('El correo no parece correcto.', 'El correu no sembla correcte.')); return; }
  if(v === String(viejo).toLowerCase()) return;
  if(!confirm(acL(`Cambiar ${viejo} → ${v}?\n\nA partir de ahora tendrá que entrar con ${v}.`, `Canviar ${viejo} → ${v}?\n\nA partir d'ara haurà d'entrar amb ${v}.`))) return;
  const { data, error } = await sb.rpc('admin_cambiar_correo', { p_viejo: viejo, p_nuevo: v });
  if(error){ alert(/admin_cambiar_correo|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL-141 en Supabase.', 'Cal executar l\'SQL-141 a Supabase.') : error.message); return; }
  if(!data || !data.ok){ alert((data && data.msg) || acL('No se ha podido cambiar.', 'No s\'ha pogut canviar.')); return; }
  alert('✅ ' + acL(`Correo cambiado. ${v} ya puede entrar con su contraseña de siempre.`, `Correu canviat. ${v} ja pot entrar amb la contrasenya de sempre.`) + (data.cuenta ? '' : '\n\n' + acL('(Esta persona aún no tenía cuenta: la creará con el correo nuevo.)', '(Aquesta persona encara no tenia compte: el crearà amb el correu nou.)')));
  window.__staffLista = null;
  try { await eqVistaPintar(true); } catch(e){}
}
async function eqCambiarDominio(){
  const doms = [...new Set(((window.__eqvDatos && window.__eqvDatos.staff) || window.__staffLista || []).map(s => String(s.email || '').split('@')[1]).filter(Boolean))];
  const viejo = prompt(acL('¿Qué dominio quieres cambiar? (el que hay ahora)\n\nDominios en el equipo: ', 'Quin domini vols canviar? (el que hi ha ara)\n\nDominis a l\'equip: ') + doms.join(', '), doms.includes('logostgn.cat') ? 'logostgn.cat' : (doms[0] || ''));
  if(!viejo) return;
  const nuevo = prompt(acL('Nuevo dominio (sin @), por ejemplo: logos.org', 'Nou domini (sense @), per exemple: logos.org'), '');
  if(!nuevo) return;
  const dv = viejo.replace(/^@/, '').trim().toLowerCase(), dn = nuevo.replace(/^@/, '').trim().toLowerCase();
  const afect = ((window.__eqvDatos && window.__eqvDatos.staff) || window.__staffLista || []).filter(s => String(s.email || '').toLowerCase().endsWith('@' + dv));
  if(!confirm(acL(`Se cambiará @${dv} → @${dn} para ${afect.length} personas del equipo.\n\nCada una entrará con su nombre@${dn} y la misma contraseña. Los buzones nuevos tienen que existir.\n\n¿Seguir?`, `Es canviarà @${dv} → @${dn} per a ${afect.length} persones de l'equip.\n\nCadascuna entrarà amb el seu nom@${dn} i la mateixa contrasenya. Les bústies noves han d'existir.\n\nSeguir?`))) return;
  const { data, error } = await sb.rpc('admin_cambiar_dominio', { p_viejo: dv, p_nuevo: dn });
  if(error){ alert(/admin_cambiar_dominio|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL-141 en Supabase.', 'Cal executar l\'SQL-141 a Supabase.') : error.message); return; }
  if(!data || !data.ok){ alert((data && data.msg) || '—'); return; }
  const errs = data.errores || [];
  alert('✅ ' + acL(`Cambiados: ${data.cambiados}.`, `Canviats: ${data.cambiados}.`) + (errs.length ? '\n\n' + acL('No se han podido cambiar:\n', 'No s\'han pogut canviar:\n') + errs.join('\n') : '') + (afect.some(s => String(s.email).toLowerCase() === String(CURRENT_USER.email).toLowerCase()) ? '\n\n' + acL('Tu correo también ha cambiado: la próxima vez entra con el nuevo.', 'El teu correu també ha canviat: la propera vegada entra amb el nou.') : ''));
  window.__staffLista = null;
  try { await eqVistaPintar(true); } catch(e){}
}

// ← 01-intranet.js
function eqvPuedeEditar(){ try { return !!IS_ADMIN && !VER_COMO; } catch(e){ return false; } }

// ← 01-intranet.js
async function eqVistaCampo(email, campo, inp){
  const v = String(inp.value || '').trim();
  if(campo === 'correo_personal' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){ inp.classList.add('err'); alert(acL('El correo no parece correcto.', 'El correu no sembla correcte.')); inp.focus(); return; }
  if(campo === 'telefono' && v && v.replace(/[^\d]/g, '').length < 9){ inp.classList.add('err'); alert(acL('El teléfono parece incompleto (mínimo 9 cifras).', 'El telèfon sembla incomplet (mínim 9 xifres).')); inp.focus(); return; }
  inp.classList.remove('err', 'ok'); inp.disabled = true;
  const err = await staffAdminCambiar(email, campo, v);
  inp.disabled = false;
  if(err){ inp.classList.add('err'); alert(err); return; }
  inp.classList.add('ok');
  [window.__eqvDatos && window.__eqvDatos.staff, window.__staffLista].forEach(l => { const x = (l || []).find(p => p.email === email); if(x) x[campo] = v || null; });
  try { m3Toast('✅ ' + acL('Guardado', 'Desat')); } catch(e){}
}

// ← 01-intranet.js
async function eqVistaExcel(){
  const L = eqVistaFilas(); if(!L.length) return;
  const cab = ['Nombre y apellidos', 'Teléfono', 'Correo de la intranet', 'Correo personal', 'Rol', 'Administración', 'RR. HH.', 'Soporte', 'Móvil', 'Atiende citas', 'Plaza fija', 'Contrato (h/semana)', 'Horario', 'Horas fichadas este mes', 'Días fichados este mes', 'Horas fichadas este año', 'Último fichaje', 'Salidas olvidadas (año)', 'Nóminas', 'Documentos', 'Formaciones', 'Vacaciones pendientes', 'Contraseña', 'Estado'];
  const sn = b => b ? 'Sí' : 'No', h2 = m => Math.round(m / 60 * 100) / 100;
  const filas = L.map(x => { const s = x.s; return [s.nombre || '', s.telefono || '', s.email, s.correo_personal || '', x.rol, sn(s.es_admin), sn(s.es_rrhh || s.ambito === 'rrhh'), sn(s.es_soporte), sn(s.movil_permitido), sn(typeof atiendeCitas === 'function' ? atiendeCitas(s) : s.acepta_citas), s.sala_fija || '', x.contrato || '', x.horario || '', h2(x.f.mes), x.f.diasMes.size, h2(x.f.anio), x.f.ult ? new Date(x.f.ult).toLocaleString('es-ES') : '', x.f.olv, x.nom, x.doc, x.frm, x.vac, s.clave_cambiada === false ? 'Provisional' : 'Propia', s.activo === false ? 'De baja' : 'Activa']; });
  if(!window.ExcelJS){ await descargarXLSX(cab, filas, 'Logos-equipo-completo-' + isoLocal() + '.xlsx', 'Equipo'); return; }
  const libro = new window.ExcelJS.Workbook(); libro.calcProperties = { fullCalcOnLoad: true };
  const h = libro.addWorksheet('Equipo', { views: [{ state: 'frozen', xSplit: 1, ySplit: 3 }] });
  h.mergeCells(1, 1, 1, cab.length); h.getCell(1, 1).value = 'Equipo de Logos · todos los datos'; h.getCell(1, 1).font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; h.getCell(1, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3F66' } }; h.getRow(1).height = 28;
  h.mergeCells(2, 1, 2, cab.length); h.getCell(2, 1).value = 'Generado el ' + new Date().toLocaleDateString('es-ES') + ' · uso interno · contiene datos personales'; h.getCell(2, 1).font = { italic: true, size: 10, color: { argb: 'FF5D6B82' } };
  h.addRow(cab).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3F66' } }; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; });
  h.getRow(3).height = 32;
  filas.forEach((f, i) => h.addRow(f).eachCell({ includeEmpty: true }, c => { c.border = { bottom: { style: 'thin', color: { argb: 'FFC9D6E6' } } }; c.font = { size: 10 }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF6F8FB' } }; }));
  const n = filas.length, rT = 4 + n + 1;
  h.getCell(rT, 1).value = 'Totales'; h.getCell(rT, 1).font = { bold: true };
  [14, 16, 18, 19, 20, 21, 22].forEach(c => { const L2 = h.getColumn(c).letter; h.getCell(rT, c).value = { formula: `SUM(${L2}4:${L2}${3 + n})` }; h.getCell(rT, c).font = { bold: true }; });
  [14, 16].forEach(c => { h.getColumn(c).numFmt = '0.00'; });
  [28, 14, 28, 26, 18, 9, 8, 8, 8, 8, 9, 10, 34, 11, 9, 11, 16, 10, 9, 10, 10, 10, 11, 9].forEach((w, i) => { h.getColumn(i + 1).width = w; });
  h.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: cab.length } };
  h.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Logos-equipo-completo-' + isoLocal() + '.xlsx');
}

// ← 01-intranet.js
async function unirPintar(){
  const host = document.getElementById('unir-host'); if(!host) return;
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const r = await sb.rpc('staff_correos_huerfanos');
  if(r.error){ host.innerHTML = `<div class="info-box info-box-gold">${/staff_correos_huerfanos|schema cache|could not find/i.test(r.error.message || '') ? acL('Falta ejecutar el SQL-109 en Supabase.', 'Cal executar l\'SQL-109 a Supabase.') : escAttr(r.error.message)}</div>`; return; }
  const EQUIPO_TABLAS = ['fichajes', 'fichajes_sala', 'horas_contrato', 'personal_horarios', 'personal_nominas', 'personal_documentos', 'personal_formaciones', 'vacaciones_solicitudes', 'personal_registro', 'atenciones', 'actuaciones', 'citas', 'familias_asignaciones', 'perfiles_tecnico'];
  const NOMBRE_T = { fichajes: acL('fichajes', 'fitxatges'), fichajes_sala: acL('salas', 'sales'), horas_contrato: acL('contrato', 'contracte'), personal_horarios: acL('horario', 'horari'), personal_nominas: acL('nóminas', 'nòmines'), personal_documentos: acL('documentos', 'documents'), personal_formaciones: acL('formaciones', 'formacions'), vacaciones_solicitudes: acL('vacaciones', 'vacances'), atenciones: acL('atenciones', 'atencions'), actuaciones: acL('actuaciones', 'actuacions'), citas: acL('citas', 'cites'), familias_asignaciones: acL('familias asignadas', 'famílies assignades') };
  r.data = (r.data || []).filter(x => EQUIPO_TABLAS.includes(String(x.tabla).split('.')[0]));   // solo registros del equipo (nunca personas usuarias)
  const por = {}; (r.data || []).forEach(x => { const p = por[x.email] = por[x.email] || { email: x.email, total: 0, tablas: [] }; p.total += Number(x.registros) || 0; p.tablas.push((NOMBRE_T[x.tabla.split('.')[0]] || x.tabla.split('.')[0]) + ' (' + x.registros + ')'); });
  const lista = Object.values(por).sort((a, b) => b.total - a.total);
  const equipo = (window.__staffLista || []).filter(s => s.activo !== false).sort((a, b) => String(a.nombre || a.email).localeCompare(String(b.nombre || b.email)));
  const bajas = {}; (window.__staffLista || []).filter(s => s.activo === false).forEach(s => { bajas[String(s.email).toLowerCase()] = s; });
  const pista = e => { const b = bajas[e], n0 = b ? normTxt(b.nombre || '').split(' ')[0] : '';
    if(n0.length >= 3){ const s = equipo.find(x => normTxt(x.nombre || '').split(' ')[0] === n0); if(s) return s.email; }
    const loc = String(e).split('@')[0].toLowerCase().replace(/[^a-z]/g, ''); const s = equipo.find(x => { const n = normTxt(x.nombre || '').split(' ')[0]; return n.length >= 3 && loc.includes(n); }); return s ? s.email : ''; };
  host.innerHTML = lista.length ? `<p class="subtle" style="font-size:12.5px;margin:0 0 10px;">${acL('Sirve para cuando una persona del equipo tenía <strong>dos cuentas</strong> (dos correos) y una se borró o se dio de baja: sus horarios, fichajes, salas… se quedaron con el correo viejo y por eso sale repetida. Elige de quién es cada correo y pulsa «Unir»: todo pasa a su correo bueno y la cuenta de baja repetida se quita del equipo. No se pierde ningún registro.', 'Serveix per quan una persona de l\'equip tenia <strong>dos comptes</strong> (dos correus) i un es va esborrar o donar de baixa: els seus horaris, fitxatges, sales… es van quedar amb el correu vell i per això surt repetida. Tria de qui és cada correu i prem «Unir»: tot passa al seu correu bo i el compte de baixa repetit es treu de l\'equip. No es perd cap registre.')}</p>
    ${lista.map((x, i) => { const g = pista(x.email); return `<div class="unir-fila">
      <div class="unir-c"><strong>${escAttr(x.email)}</strong>${bajas[x.email] ? `<span class="unir-baja">⛔ ${acL('Cuenta de baja', 'Compte de baixa')}: ${escAttr(bajas[x.email].nombre || '')}</span>` : `<span class="unir-baja">${acL('Ya no está en el equipo', 'Ja no és a l\'equip')}</span>`}<span>${x.total} ${acL('registros', 'registres')}: ${escAttr(x.tablas.join(' · '))}</span></div>
      <div class="unir-a"><label>${acL('Es de…', 'És de…')}</label><select id="unir-${i}"><option value="">${acL('— elegir persona —', '— triar persona —')}</option>${equipo.map(s => `<option value="${escAttr(s.email)}"${s.email === g ? ' selected' : ''}>${escAttr(s.nombre || s.email)} · ${escAttr(s.email)}</option>`).join('')}</select>
        <button class="sv-btn pri" onclick="unirHacer('${escAttr(x.email)}', document.getElementById('unir-${i}').value)">🔗 ${acL('Unir', 'Unir')}</button></div></div>`; }).join('')}`
    : `<div class="empty-note">✅ ${acL('No hay correos antiguos ni repetidos del equipo: todo está en orden.', 'No hi ha correus antics ni repetits de l\'equip: tot està en ordre.')}</div>`;
}

// ← 01-intranet.js
async function unirHacer(viejo, nuevo){
  if(!nuevo){ alert(acL('Elige de quién es este correo.', 'Tria de qui és aquest correu.')); return; }
  const s = (window.__staffLista || []).find(x => x.email === nuevo);
  if(!confirm(acL(`¿Pasar todos los registros de\n${viejo}\na ${s ? (s.nombre || s.email) : nuevo} (${nuevo})?\n\nHorarios, fichajes, salas, atenciones, actuaciones, nóminas… quedarán a su nombre. Si es una cuenta de baja repetida, se quita del equipo.`, `Passar tots els registres de\n${viejo}\na ${s ? (s.nombre || s.email) : nuevo} (${nuevo})?\n\nFitxatges, sales, atencions, actuacions, nòmines… quedaran al seu nom.`))) return;
  let r = await sb.rpc('staff_unir_correos', { p_viejo: viejo, p_nuevo: nuevo, p_quitar_vieja: true });
  if(r.error && /p_quitar_vieja|function .* does not exist|could not find/i.test(r.error.message || '')) r = await sb.rpc('staff_unir_correos', { p_viejo: viejo, p_nuevo: nuevo });
  if(r.error){ alert(/ACTIVA/.test(r.error.message || '') ? acL('Ese correo es de una cuenta activa. Primero dala de baja en Equipo y después únela.', 'Aquest correu és d\'un compte actiu. Primer dona\'l de baixa a Equip i després uneix-lo.') : r.error.message); return; }
  const n = (r.data || []).filter(x => !/^staff/.test(x.tabla)).reduce((t, x) => t + Math.abs(Number(x.cambiados) || 0), 0);
  if((r.data || []).some(x => /^staff/.test(x.tabla))){ window.__staffLista = (window.__staffLista || []).filter(s => String(s.email).toLowerCase() !== String(viejo).toLowerCase()); }
  window.__eqvDatos = null;
  try { m3Toast('✅ ' + acL(`${n} registros unidos`, `${n} registres units`)); } catch(e){}
  unirPintar();
}

// ← 01-intranet.js
async function eqDatosGuardar(email){
  const nombre = document.getElementById('eqd-nombre').value.trim(), tel = document.getElementById('eqd-tel').value.trim(), correo = document.getElementById('eqd-correo').value.trim();
  if(!nombre){ alert(acL('Pon el nombre y apellidos.', 'Posa el nom i cognoms.')); return; }
  if(correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)){ alert(acL('El correo personal no parece correcto.', 'El correu personal no sembla correcte.')); return; }
  if(tel && tel.replace(/[^\d]/g, '').length < 9){ alert(acL('El teléfono parece incompleto.', 'El telèfon sembla incomplet.')); return; }
  const s = (window.__staffLista || []).find(x => x.email === email) || {};
  const cambios = [['nombre', nombre, s.nombre], ['telefono', tel, s.telefono], ['correo_personal', correo, s.correo_personal]].filter(([, n, a]) => String(n || '') !== String(a || ''));
  for(const [campo, valor] of cambios){
    const err = await staffAdminCambiar(email, campo, valor);
    if(err){ alert(/correo_personal/.test(err) || /Campo no permitido/.test(err) ? acL('Falta ejecutar el SQL-106 en Supabase.', 'Cal executar l\'SQL-106 a Supabase.') : err); return; }
    s[campo] = valor || null;
  }
  if(nombre) __mapaNombresTecnicos[email] = nombre;
  const ov = document.getElementById('eq-datos-ov'); if(ov) ov.remove();
  renderAdministrador();
}

// ← 01-intranet.js
async function eqDatosExcel(){
  const L = (window.__staffLista || []).slice().sort((a, b) => (a.activo === false) - (b.activo === false) || String(a.nombre || a.email).localeCompare(String(b.nombre || b.email)));
  const rol = s => s.es_admin ? 'Administración' : s.ambito === 'docente' ? 'Docente' : s.ambito === 'rrhh' ? 'RR. HH.' : s.ambito === 'jovenes' ? 'Jóvenes en acción' : 'Técnico/a';
  const cab = ['Nombre y apellidos', 'Teléfono', 'Correo de la intranet', 'Correo personal', 'Rol', 'Recursos Humanos', 'Plaza fija', 'Puede usar el móvil', 'Estado'];
  const filas = L.map(s => [s.nombre || '', s.telefono || '', s.email, s.correo_personal || '', rol(s), s.es_rrhh ? 'Sí' : 'No', s.sala_fija || '', s.movil_permitido ? 'Sí' : 'No', s.activo === false ? 'De baja' : 'Activa']);
  if(window.ExcelJS){
    const libro = new window.ExcelJS.Workbook(), h = libro.addWorksheet('Equipo', { views: [{ state: 'frozen', ySplit: 3 }] });
    h.mergeCells(1, 1, 1, cab.length); h.getCell(1, 1).value = 'Equipo de Logos · datos de contacto'; h.getCell(1, 1).font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; h.getCell(1, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3F66' } }; h.getRow(1).height = 28;
    h.mergeCells(2, 1, 2, cab.length); h.getCell(2, 1).value = 'Generado el ' + new Date().toLocaleDateString('es-ES') + ' · uso interno · contiene datos personales'; h.getCell(2, 1).font = { italic: true, size: 10, color: { argb: 'FF5D6B82' } };
    h.addRow(cab).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3F66' } }; });
    filas.forEach((f, i) => h.addRow(f).eachCell({ includeEmpty: true }, c => { c.border = { bottom: { style: 'thin', color: { argb: 'FFC9D6E6' } } }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF6F8FB' } }; }));
    const r = h.addRow(['Total activas', { formula: `COUNTIF(I4:I${3 + filas.length},"Activa")`, result: L.filter(s => s.activo !== false).length }]); r.font = { bold: true };
    [30, 16, 30, 30, 18, 12, 10, 12, 10].forEach((w, i) => { h.getColumn(i + 1).width = w; }); h.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: cab.length } };
    const buf = await libro.xlsx.writeBuffer();
    expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Logos-equipo-' + isoLocal() + '.xlsx');
  } else descargarXLSX(cab, filas, 'Logos-equipo-' + isoLocal() + '.xlsx', 'Equipo');
}

// ← 01-intranet.js
async function staffAdminCambiar(email, campo, valor){
  const r = await sb.rpc('staff_admin_cambiar', { p_email: email, p_campo: campo, p_valor: String(valor ?? '') });
  if(!r.error) return null;
  if(/staff_admin_cambiar|schema cache|could not find/i.test(r.error.message || '')){
    const cambios = {}; cambios[campo] = ['sala_fija', 'nombre', 'telefono', 'correo_personal'].includes(campo) ? (String(valor ?? '').trim() || null) : !!valor;
    const u = await sb.from('staff').update(cambios).eq('email', email).select('email');
    if(u.error) return /correo_personal/.test(u.error.message || '') ? acL('Falta ejecutar el SQL-106 en Supabase.', 'Cal executar l\'SQL-106 a Supabase.') : /sala_fija|movil_permitido/.test(u.error.message || '') ? acL('Falta ejecutar el SQL-105 en Supabase.', 'Cal executar l\'SQL-105 a Supabase.') : u.error.message;
    if(!(u.data || []).length) return acL('No se ha podido guardar (permisos). Ejecuta el SQL-105.', 'No s\'ha pogut desar (permisos). Executa l\'SQL-105.');
    return null;
  }
  return r.error.message;
}

// ← 01-intranet.js
async function toggleAdmin(email, valor){
  const s = (window.__staffLista || []).find(x => x.email === email), nom = (s && s.nombre) || email;
  const esYo = String(email).toLowerCase() === String(CURRENT_USER.email).toLowerCase();
  if(!confirm(valor ? acL(`¿Dar «Administración» a ${nom}?\n\nVerá y podrá cambiar toda la intranet: equipo, fichajes, horarios, permisos y datos.`, `Donar «Administració» a ${nom}?\n\nVeurà i podrà canviar tota la intranet: equip, fitxatges, horaris, permisos i dades.`)
    : acL(`¿Quitar «Administración» a ${nom}?${esYo ? '\n\n⚠️ Eres tú: dejarás de ver esta pantalla.' : ''}`, `Treure «Administració» a ${nom}?${esYo ? '\n\n⚠️ Ets tu: deixaràs de veure aquesta pantalla.' : ''}`))) { renderAdministrador(); return; }
  const err = await staffAdminCambiar(email, 'es_admin', valor);
  if(err){ alert(err); renderAdministrador(); return; }
  renderAdministrador();
}

// ← 01-intranet.js
async function cambiarSalaFija(email, plaza){
  if(plaza){ const otro = (window.__staffLista || []).find(x => x.sala_fija === plaza && x.email !== email && x.activo !== false);
    if(otro && !confirm(acL(`La plaza ${plaza} ya es la plaza fija de ${otro.nombre || otro.email}. ¿Compartirla igualmente?`, `La plaça ${plaza} ja és la plaça fixa de ${otro.nombre || otro.email}. Compartir-la igualment?`))){ renderAdministrador(); return; } }
  const err = await staffAdminCambiar(email, 'sala_fija', plaza || '');
  if(err){ alert(err); }
  renderAdministrador();
}

// ← 01-intranet.js
async function eqFichaAbrir(email){
  const s = (window.__staffLista || []).find(x => x.email === email) || { email };
  const ov = document.createElement('div'); ov.className = 'inact-ov'; ov.id = 'eq-ficha-ov';
  ov.innerHTML = `<div class="inact-card" style="max-width:720px;text-align:left;max-height:90vh;overflow:auto;"><div class="placeholder">${TI[LANG_I].cargando}</div></div>`;
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
  const hoy = new Date(), mes1 = new Date(hoy.getFullYear(), hoy.getMonth(), 1), anio1 = new Date(hoy.getFullYear(), 0, 1);
  const q = p => p.then(r => r, () => ({ data: [] }));
  const [hc, ph, fi, va, nom, doc, frm] = await Promise.all([
    q(sb.from('horas_contrato').select('*').eq('email', email).maybeSingle()),
    q(sb.from('personal_horarios').select('dia, desde, hasta').eq('persona_email', email)),
    q(sb.from('fichajes').select('entrada, salida, cerrado_automaticamente, entrada_modo').eq('tecnico_email', email).gte('entrada', anio1.toISOString()).order('entrada', { ascending: false })),
    q(sb.from('vacaciones_solicitudes').select('*').eq('persona_email', email).order('creado_en', { ascending: false }).limit(20)),
    q(sb.from('personal_nominas').select('id', { count: 'exact', head: true }).eq('persona_email', email)),
    q(sb.from('personal_documentos').select('id', { count: 'exact', head: true }).eq('persona_email', email)),
    q(sb.from('personal_formaciones').select('id', { count: 'exact', head: true }).eq('persona_email', email))
  ]);
  const F = sinBorrados((fi && fi.data) || []), min = L => L.reduce((t, f) => t + Math.max(0, (fichajeFin(f, new Date()) - new Date(f.entrada)) / 60000), 0);
  const delMes = F.filter(f => new Date(f.entrada) >= mes1);
  const dias = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const horario = ((ph && ph.data) || []).slice().sort((a, b) => a.dia - b.dia || String(a.desde).localeCompare(String(b.desde))).map(t => `${dias[t.dia] || t.dia} ${String(t.desde).slice(0, 5)}–${String(t.hasta).slice(0, 5)}`).join(' · ');
  const rk = s.es_admin ? 'admin' : s.ambito === 'docente' ? 'docente' : s.ambito === 'rrhh' ? 'rrhh' : s.ambito === 'jovenes' ? 'jovenes' : s.es_rrhh ? 'tecrh' : 'tec';
  const r = ({ admin: ['🛡️', 'Administración', 'Administració'], docente: ['🎓', 'Docente', 'Docent'], rrhh: ['🧑‍💼', 'Recursos Humanos', 'Recursos Humans'], jovenes: ['🌱', 'Jóvenes en acción', 'Joves en acció'], tecrh: ['🧑‍💼', 'Técnico/a + RR. HH.', 'Tècnic/a + RR. HH.'], tec: ['🧑‍💻', 'Técnico/a', 'Tècnic/a'] })[rk], vac = (va && va.data) || [];
  const fila = (k, v) => `<tr><td style="padding:6px 8px;color:var(--ink-soft);white-space:nowrap;vertical-align:top;">${k}</td><td style="padding:6px 8px;font-weight:600;">${v || '—'}</td></tr>`;
  const si = b => b ? '✅ ' + acL('Sí', 'Sí') : acL('No', 'No');
  ov.querySelector('.inact-card').innerHTML = `
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;"><div><h3 style="margin:0;">📇 ${escAttr(s.nombre || email)}</h3><div class="subtle" style="margin:2px 0 0;">${escAttr(email)}</div></div>
      <button class="link-btn" onclick="document.getElementById('eq-ficha-ov').remove()">✕</button></div>
    <h4 style="margin:14px 0 4px;">☎️ ${acL('Datos de contacto', 'Dades de contacte')} ${IS_ADMIN ? `<button class="link-btn" style="font-size:12px;" onclick="document.getElementById('eq-ficha-ov').remove();eqDatosAbrir('${escAttr(email)}')">✏️ ${acL('Editar', 'Editar')}</button>` : ''}</h4>
    <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
      ${fila(acL('Nombre y apellidos', 'Nom i cognoms'), escAttr(s.nombre || ''))}${fila(acL('Teléfono', 'Telèfon'), s.telefono ? `<a href="tel:${escAttr(String(s.telefono).replace(/[^\d+]/g, ''))}">${escAttr(s.telefono)}</a>` : '')}${fila(acL('Correo de la intranet', 'Correu de la intranet'), escAttr(email))}${fila(acL('Correo personal', 'Correu personal'), escAttr(s.correo_personal || ''))}
    </table>
    <h4 style="margin:14px 0 4px;">👤 ${acL('Cuenta y permisos', 'Compte i permisos')}</h4>
    <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
      ${fila(acL('Rol', 'Rol'), `${r[0] || ''} ${acL(r[1] || '', r[2] || '')}`)}${fila(acL('Activa', 'Activa'), si(s.activo !== false))}${fila(acL('Administración', 'Administració'), si(s.es_admin))}
      ${fila(acL('Recursos Humanos', 'Recursos Humans'), si(s.es_rrhh))}${fila(acL('Soporte técnico', 'Suport tècnic'), si(s.es_soporte))}${fila(acL('Parte de la plataforma', 'Part de la plataforma'), escAttr(s.ambito || 'general'))}
      ${fila(acL('Puede entrar desde el móvil', 'Pot entrar des del mòbil'), si(s.movil_permitido))}${fila(acL('Plaza fija', 'Plaça fixa'), s.sala_fija ? escAttr(nombrePlaza(s.sala_fija)) : '')}
      ${('acepta_citas' in s) ? fila(acL('Atiende citas', 'Atén cites'), si(atiendeCitas(s))) : ''}
      ${fila(acL('Contraseña', 'Contrasenya'), (s.clave_cambiada === false ? acL('🔑 Todavía la inicial/provisional', '🔑 Encara la inicial/provisional') : acL('La ha cambiado ella misma', 'L\'ha canviada ella mateixa')) + `<div class="subtle" style="font-size:11.5px;margin:2px 0 0;font-weight:400;">${acL('Las contraseñas están cifradas: nadie puede verlas, ni la administración. Si la ha olvidado, ponle una provisional.', 'Les contrasenyes estan xifrades: ningú les pot veure, ni l\'administració. Si l\'ha oblidada, posa-li una de provisional.')}</div>`)}
      ${s.creado_en ? fila(acL('En la intranet desde', 'A la intranet des de'), new Date(s.creado_en).toLocaleDateString(TI[LANG_I].localeFecha)) : ''}
    </table>
    <h4 style="margin:14px 0 4px;">🕘 ${acL('Horario y horas', 'Horari i hores')}</h4>
    <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
      ${fila(acL('Contrato', 'Contracte'), hc && hc.data && hc.data.horas_semana != null ? hc.data.horas_semana + ' h/' + acL('semana', 'setmana') : '')}
      ${fila(acL('Horario', 'Horari'), escAttr(horario))}
      ${fila(acL('Fichado este mes', 'Fitxat aquest mes'), hrFmtMin(min(delMes)) + ` · ${new Set(delMes.map(f => isoLocal(new Date(f.entrada)))).size} ${acL('días', 'dies')}`)}
      ${fila(acL('Fichado este año', 'Fitxat aquest any'), hrFmtMin(min(F)) + ` · ${new Set(F.map(f => isoLocal(new Date(f.entrada)))).size} ${acL('días', 'dies')}`)}
      ${fila(acL('Último fichaje', 'Últim fitxatge'), F[0] ? new Date(F[0].entrada).toLocaleString(TI[LANG_I].localeFecha, { dateStyle: 'medium', timeStyle: 'short' }) + (F[0].salida ? '' : ' · ' + acL('en curso', 'en curs')) : '')}
      ${fila(acL('Salidas olvidadas este año', 'Sortides oblidades aquest any'), String(F.filter(f => f.cerrado_automaticamente).length))}
    </table>
    <h4 style="margin:14px 0 4px;">🗂️ ${acL('Gestión personal', 'Gestió personal')}</h4>
    <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
      ${fila(acL('Nóminas', 'Nòmines'), String((nom && nom.count) || 0))}${fila(acL('Documentos', 'Documents'), String((doc && doc.count) || 0))}${fila(acL('Formaciones', 'Formacions'), String((frm && frm.count) || 0))}
      ${fila(acL('Vacaciones y permisos', 'Vacances i permisos'), vac.length ? vac.slice(0, 6).map(v => `${escAttr(v.fecha_inicio || v.desde || '')}${(v.fecha_fin || v.hasta) ? '→' + escAttr(v.fecha_fin || v.hasta) : ''} <span class="subtle" style="margin:0;font-weight:400;">(${escAttr(v.estado || '')})</span>`).join('<br>') : '')}
    </table>
    <div class="sv-btns" style="margin-top:14px;">
      <button class="sv-btn" onclick="document.getElementById('eq-ficha-ov').remove();clavePrevAbrir('${escAttr(email)}')">🔑 ${acL('Poner contraseña provisional', 'Posar contrasenya provisional')}</button>
      <button class="sv-btn" onclick="enviarEnlaceClave('${escAttr(email)}')">✉️ ${acL('Enviar enlace de contraseña', 'Enviar enllaç de contrasenya')}</button>
      <button class="sv-btn" onclick="document.getElementById('eq-ficha-ov').remove();fmExcel('${escAttr(email)}')">⬇️ ${acL('Fichajes del mes (Excel)', 'Fitxatges del mes (Excel)')}</button>
    </div>`;
}

// ← 01-intranet.js
async function toggleMovil(email, valor){
  { const err = await staffAdminCambiar(email, 'movil_permitido', valor); if(!err){ renderAdministrador(); return; } }
  let r = await sb.from('staff').update({ movil_permitido: valor }).eq('email', email).select('email');
  if(r.error || !(r.data || []).length){ const r2 = await staffCambiar(email, { movil_permitido: valor }); if(r2.error){ alert(/movil_permitido/.test((r.error || r2.error).message || '') ? acL('Falta ejecutar el SQL-103 en Supabase.', 'Cal executar l\'SQL-103 a Supabase.') : (r.error || r2.error).message); return; } }
  renderAdministrador();
}

// ← 01-intranet.js
async function toggleSoporte(email, valor){
  let r = await sb.from('staff').update({ es_soporte: valor }).eq('email', email).select('email');
  if(r.error || !(r.data || []).length){ const r2 = await staffCambiar(email, { es_soporte: valor }); if(r2.error){ alert(/es_soporte/.test((r.error || r2.error).message || '') ? acL('Falta ejecutar el SQL 51 en Supabase.', 'Cal executar l\'SQL 51 a Supabase.') : (r.error || r2.error).message); return; } }
  renderAdministrador();
}

// ← 01-intranet.js
async function renderMiFormacion(){
  const cont = document.getElementById('miformacion-content'); if(!cont) return;
  const ca = LANG_I === 'ca';
  cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const { data: cursos, error } = await sb.from('cursos').select('*').eq('audiencia', 'equipo').order('creado_en', { ascending: false });
  if(error){
    cont.innerHTML = `<div class="auth-error">${/audiencia|schema cache|does not exist/i.test(error.message || '') ? acL('Falta ejecutar el SQL 36 en Supabase para activar la formación del equipo.', 'Cal executar el SQL 36 a Supabase per activar la formació de l\'equip.') : escAttr(error.message)}</div>`;
    return;
  }
  const lista = (cursos || []).filter(c => (c.estado !== 'preparacion' || IS_ADMIN || c.docente_email === CURRENT_USER.email) && cursoEsParaMi(c));
  if(lista.some(c => (c.destinatarios || []).length)) await cargarEquipoTodo();
  const intro = `<p class="subtle" style="margin:0 0 12px;">${acL('Formación para el equipo de Logos: técnicos y administradores. Abre el contenido, márcalo como visto y sigue donde lo dejaste.', 'Formació per a l\'equip de Logos: tècnics i administradors. Obre el contingut, marca\'l com a vist i continua on ho vas deixar.')}</p>`;
  const crear = `<button class="link-btn" style="margin-bottom:12px;" onclick="showScreen('aulavirtual');renderAulaVirtualScreen()">➕ ${acL('Crear o gestionar cursos (Aula Virtual)', 'Crear o gestionar cursos (Aula Virtual)')}</button>`;
  if(!lista.length){
    cont.innerHTML = formSwitchHtml('alumno') + intro + `<div class="empty-note">${acL('Todavía no tienes cursos de formación asignados.', 'Encara no tens cursos de formació assignats.')}</div>`;
    return;
  }
  const ids = lista.map(c => c.id);
  const { data: modulos } = await sb.from('curso_modulos').select('*').in('curso_id', ids).order('orden', { ascending: true });
  const modIds = (modulos || []).map(m => m.id);
  let contenidos = [], actividades = [], progresos = [], entregas = [];
  if(modIds.length){
    const [c1, a1] = await Promise.all([
      sb.from('curso_contenidos').select('*').in('modulo_id', modIds).order('orden', { ascending: true }),
      sb.from('curso_actividades').select('*').in('modulo_id', modIds).order('orden', { ascending: true })
    ]);
    contenidos = c1.data || []; actividades = a1.data || [];
    if(contenidos.length){
      const { data } = await sb.from('curso_progreso_contenido').select('*').eq('usuario_id', CURRENT_USER.id).in('contenido_id', contenidos.map(c => c.id));
      progresos = data || [];
    }
    if(actividades.length){
      const { data } = await sb.from('curso_actividad_entregas').select('*').eq('usuario_id', CURRENT_USER.id).in('actividad_id', actividades.map(a => a.id));
      entregas = data || [];
    }
  }
  const icono = { video:'🎬', pdf:'📄', presentacion:'📊', documento:'📎' };
  const actHecha = a => entregas.some(e => e.actividad_id === a.id && (a.tipo === 'test' || e.estado === 'aprobado'));
  const tarjeta = c => {
    const mods = (modulos || []).filter(m => m.curso_id === c.id);
    const modIdsC = mods.map(m => m.id);
    const cont_c = contenidos.filter(x => modIdsC.includes(x.modulo_id));
    const act_c = actividades.filter(x => modIdsC.includes(x.modulo_id));
    const total = cont_c.length + act_c.length;
    const hechos = cont_c.filter(x => progresos.some(p => p.contenido_id === x.id)).length + act_c.filter(actHecha).length;
    const pct = total ? Math.round(hechos / total * 100) : 0;
    const modsHtml = mods.map((m, i) => {
      const cs = cont_c.filter(x => x.modulo_id === m.id), as = act_c.filter(x => x.modulo_id === m.id);
      const filasC = cs.map(x => {
        const visto = progresos.some(p => p.contenido_id === x.id);
        const abrir = x.url_externa ? `<a href="${escAttr(x.url_externa)}" target="_blank" rel="noopener" class="link-btn" style="font-size:12px;">${acL('Abrir', 'Obrir')}</a>`
          : (x.ruta_storage ? `<button class="link-btn" style="font-size:12px;" onclick="mfAbrirArchivo('${escAttr(x.ruta_storage)}')">${acL('Abrir', 'Obrir')}</button>` : '');
        return `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line,#E8EAF0);"><span style="flex:1;min-width:0;">${icono[x.tipo] || '📎'} ${escAttr(x.titulo)}</span>${abrir}${visto
          ? `<span class="chip hecho" style="font-size:10px;">✅ ${acL('Visto', 'Vist')}</span>`
          : `<button class="link-btn" style="font-size:12px;" onclick="mfMarcarVisto('${x.id}')">${acL('Marcar visto', 'Marcar vist')}</button>`}</div>`;
      }).join('');
      const filasA = as.map(a => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line,#E8EAF0);"><span style="flex:1;min-width:0;">${a.tipo === 'test' ? '📝' : '📋'} ${escAttr(a.titulo)}</span>${actHecha(a)
        ? `<span class="chip hecho" style="font-size:10px;">✅ ${acL('Hecha', 'Feta')}</span>`
        : `<a class="link-btn" style="font-size:12px;" href="https://acompanya.logostgn.cat" target="_blank" rel="noopener">${acL('Hacer en Logos Acompanya ↗', 'Fer a Logos Acompanya ↗')}</a>`}</div>`).join('');
      return `<div style="margin:10px 0 0;"><strong style="font-size:13px;">${acL('Módulo', 'Mòdul')} ${i + 1}. ${escAttr(m.titulo)}</strong>${m.descripcion ? `<p class="subtle" style="margin:2px 0 4px;font-size:12px;">${escAttr(m.descripcion)}</p>` : ''}${filasC}${filasA}${!filasC && !filasA ? `<div class="empty-note">${acL('Todavía sin contenido.', 'Encara sense contingut.')}</div>` : ''}</div>`;
    }).join('') || `<div class="empty-note">${acL('Este curso todavía no tiene módulos.', 'Aquest curs encara no té mòduls.')}</div>`;
    // v315 · tarjeta estilo campus (IEPP): barra de color, código, título, estado · docente · «Más información»
    const fav = mfFavs().includes(c.id);
    const estado = c.estado === 'finalizado' ? acL('Finalizado', 'Finalitzat') : c.estado === 'preparacion' ? acL('En preparación', 'En preparació') : acL('Abierto', 'Obert');
    const codigo = c.codigo || ('LOGOS-' + String(c.id).replace(/-/g, '').slice(0, 4).toUpperCase());
    window.__mfMeta = window.__mfMeta || {}; window.__mfMeta[c.id] = { nombre: c.nombre || '', docente: c.docente_nombre || '', codigo, pct, fav, fin: pct >= 100 && total > 0, abierto: c.estado !== 'finalizado' };
    return `<article class="mf-card" data-id="${c.id}" style="--mf-c:${mfColor(c)};">
      <div class="mf-card-top">
        <div class="mf-card-txt">
          <div class="mf-cod">${escAttr(codigo)}</div>
          <h3 class="mf-tit">${escAttr(c.nombre)}</h3>
          <div class="mf-meta"><span>${estado}</span>${c.docente_nombre ? `<span>${escAttr(c.docente_nombre)}</span>` : ''}${total ? `<span>${hechos}/${total} · ${pct}%</span>` : ''}
            <button type="button" class="mf-mas" aria-expanded="${window.__mfAbiertos[c.id] ? 'true' : 'false'}" onclick="mfToggle('${c.id}', this)">${acL('Más información', 'Més informació')} <b>⌄</b></button></div>
          ${total ? `<div class="mf-bar"><i style="width:${pct}%"></i></div>` : ''}
        </div>
        <button type="button" class="mf-star${fav ? ' on' : ''}" title="${acL('Favorito', 'Preferit')}" aria-pressed="${fav}" onclick="mfFav('${c.id}', this)">${fav ? '★' : '☆'}</button>
      </div>
      <div class="mf-det" id="mf-det-${c.id}" ${window.__mfAbiertos[c.id] ? '' : 'hidden'}>
        ${c.descripcion ? `<p class="subtle" style="margin:0 0 4px;">${escAttr(c.descripcion)}</p>` : ''}
        <p class="subtle" style="font-size:12px;margin:0;">${total ? `${hechos}/${total} ${acL('completados', 'completats')}` : ''}${c.docente_nombre ? ` · ${acL('Docente', 'Docent')}: ${escAttr(c.docente_nombre)}` : ''}${c.horas_totales ? ` · ${c.horas_totales} h` : ''}</p>
        ${modsHtml}
        <button class="link-btn" style="margin-top:12px;font-size:12.5px;font-weight:800;" data-chat-curso="${c.id}" data-n="${escAttr(c.nombre || '')}" onclick="cursoChatAbrir(this.dataset.chatCurso, this.dataset.n)">💬 ${acL('Mensajes del curso', 'Missatges del curs')}</button>
        ${IS_ADMIN ? `<button class="link-btn" style="margin-top:12px;font-size:12px;" onclick="mfSeguimiento('${c.id}')">📊 ${acL('Ver seguimiento del equipo', 'Veure seguiment de l\'equip')}</button><div id="mf-seg-${c.id}"></div>` : ''}
      </div>
    </article>`;
  };
  // v318 · Clases en directo de mis cursos: enlace para entrar + «A mi calendario»
  let clasesMF = [];
  try { const r = await sb.from('aula_virtual_clases').select('*').in('curso_id', ids).gte('fecha', isoLocal()).order('fecha', { ascending: true }).order('hora', { ascending: true }).limit(20); clasesMF = ((r && r.data) || []).filter(x => x.estado !== 'cancelada'); } catch(e){}
  // v315 · Tareas pendientes (actividades con fecha límite que aún no están hechas)
  const hoyIso = isoLocal(), en7 = isoLocal(new Date(Date.now() + 7 * 864e5));
  const pend = actividades.filter(a => a.fecha_limite && !actHecha(a)).map(a => {
    const m = (modulos || []).find(x => x.id === a.modulo_id) || {}; const c = lista.find(x => x.id === m.curso_id) || {};
    return { t: a.titulo || '', f: String(a.fecha_limite).slice(0, 10), curso: c.nombre || '', cid: c.id };
  });
  const grupo = (tit, l, vacio) => `<div class="mf-tp-g"><h4>${tit}</h4>${l.length ? l.map(x => `<button type="button" class="mf-tp-i" onclick="mfIr('${x.cid}')"><strong>${escAttr(x.t)}</strong><span>${escAttr(x.curso)} · ${new Date(x.f + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span></button>`).join('') : `<div class="mf-tp-v">${vacio}</div>`}</div>`;
  const tareas = `<aside class="mf-tp"><h3>${acL('Tareas pendientes', 'Tasques pendents')}</h3>
    ${grupo(acL('Vencida', 'Vençuda'), pend.filter(x => x.f < hoyIso), acL('No hay elementos vencidos.', 'No hi ha elements vençuts.')).replace(/class="mf-tp-i"/g, 'class="mf-tp-i venc"')}
    ${grupo(acL('Vence hoy', 'Venç avui'), pend.filter(x => x.f === hoyIso), acL('No hay elementos pendientes para hoy.', 'No hi ha elements pendents per avui.'))}
    ${grupo(acL('Vence pronto', 'Venç aviat'), pend.filter(x => x.f > hoyIso && x.f <= en7), acL('No hay elementos pendientes para los próximos 7 días.', 'No hi ha elements pendents per als propers 7 dies.'))}
    <h3 style="margin-top:20px;">🟢 ${acL('Clases en directo', 'Classes en directe')}</h3>
    ${clasesMF.length ? clasesMF.map(cl => mfClaseHtml(cl, lista)).join('') : `<div class="mf-tp-v">${acL('No hay clases programadas.', 'No hi ha classes programades.')}</div>`}
    <p class="subtle" style="font-size:11.5px;margin:8px 0 0;">${acL('También te llega por correo una invitación con el enlace y un recordatorio el día antes.', 'També et arriba per correu una invitació amb l\'enllaç i un recordatori el dia abans.')}</p></aside>`;
  const F = window.__mfFiltro || (window.__mfFiltro = { q: '', f: 'todos', vista: 'lista' });
  cont.innerHTML = formSwitchHtml('alumno') + `<div class="mf-wrap">
    <div class="mf-main">
      <h2 class="mf-h">${acL('Cursos', 'Cursos')}</h2>
      ${intro}
      <div class="mf-tool">
        <div class="mf-vistas" role="group"><button type="button" class="${F.vista === 'lista' ? 'on' : ''}" title="${acL('Lista', 'Llista')}" onclick="mfVista('lista')">☰</button><button type="button" class="${F.vista === 'rejilla' ? 'on' : ''}" title="${acL('Cuadrícula', 'Quadrícula')}" onclick="mfVista('rejilla')">▦</button></div>
        <label class="mf-busca"><span>🔍</span><input type="search" id="mf-q" placeholder="${acL('Busque sus cursos', 'Cerqui els seus cursos')}" value="${escAttr(F.q)}" oninput="window.__mfFiltro.q=this.value;mfFiltrar()"></label>
        <label class="mf-sel"><small>${acL('Filtros', 'Filtres')}</small><select onchange="window.__mfFiltro.f=this.value;mfFiltrar()">
          ${[['todos', 'Todos los cursos', 'Tots els cursos'], ['curso', 'En curso', 'En curs'], ['hechos', 'Completados', 'Completats'], ['favs', 'Favoritos', 'Preferits']].map(([k, es, cat]) => `<option value="${k}"${F.f === k ? ' selected' : ''}>${acL(es, cat)}</option>`).join('')}</select></label>
      </div>
      <div class="mf-res"><span id="mf-n"></span></div>
      <div id="mf-lista" class="mf-lista${F.vista === 'rejilla' ? ' rejilla' : ''}">${lista.map(tarjeta).join('')}</div>
      <div id="mf-vacio" class="empty-note" hidden>${acL('Ningún curso coincide con la búsqueda.', 'Cap curs no coincideix amb la cerca.')}</div>
    </div>
    ${tareas}
  </div>`;
  mfFiltrar();
  cursoChatInsignias();
}

// ← 01-intranet.js
function mfClaseHtml(cl, cursos){
  const c = (cursos || []).find(x => x.id === cl.curso_id) || {};
  const [y, m, d] = String(cl.fecha).split('-').map(Number), [hh, mm] = String(cl.hora || '00:00').slice(0, 5).split(':').map(Number);
  const ini = new Date(y, m - 1, d, hh, mm), fin = new Date(ini.getTime() + (Number(cl.duracion_min) || 60) * 60000), ahora = new Date();
  const enDirecto = ahora >= new Date(ini.getTime() - 15 * 60000) && ahora <= fin;
  const hoy = String(cl.fecha) === isoLocal();
  const fTxt = hoy ? acL('Hoy', 'Avui') : ini.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  return `<div class="mf-cl${enDirecto ? ' vivo' : ''}">
    <div class="mf-cl-t"><strong>${fTxt} · ${String(cl.hora || '').slice(0, 5)}</strong>${enDirecto ? ` <span class="mf-cl-vivo">● ${acL('En directo', 'En directe')}</span>` : ''}</div>
    <div class="mf-cl-n">${escAttr(cl.titulo || c.nombre || '')}${cl.titulo && c.nombre ? `<small>${escAttr(c.nombre)}</small>` : ''}</div>
    <div class="mf-cl-acc">${cl.enlace_meet ? `<a class="mf-cl-entrar" href="${escAttr(cl.enlace_meet)}" target="_blank" rel="noopener">▶ ${acL('Entrar a la clase', 'Entrar a la classe')}</a>` : `<span class="subtle" style="font-size:12px;margin:0;">${acL('El enlace saldrá aquí', 'L\'enllaç sortirà aquí')}</span>`}
      <a href="${escAttr(avGcal(Object.assign({ docente_nombre: c.docente_nombre }, cl)))}" target="_blank" rel="noopener">📅 ${acL('A mi calendario', 'Al meu calendari')}</a></div>
  </div>`;
}

// ← 01-intranet.js
function mfFavs(){ try { return JSON.parse(localStorage.getItem('mf_favs_' + (CURRENT_USER && CURRENT_USER.id)) || '[]'); } catch(e){ return []; } }

// ← 01-intranet.js
function mfFav(id, btn){
  let l = mfFavs(); const on = !l.includes(id); l = on ? l.concat(id) : l.filter(x => x !== id);
  try { localStorage.setItem('mf_favs_' + (CURRENT_USER && CURRENT_USER.id), JSON.stringify(l)); } catch(e){}
  if(window.__mfMeta && window.__mfMeta[id]) window.__mfMeta[id].fav = on;
  btn.classList.toggle('on', on); btn.textContent = on ? '★' : '☆'; btn.setAttribute('aria-pressed', on);
  mfFiltrar();
}

// ← 01-intranet.js
function mfColor(c){ const pal = ['#1F66C1', '#5BC0EB', '#E0A526', '#2E9E6A', '#8E5CC2', '#D9534F', '#14919B', '#C2185B']; let h = 0; String(c.id).split('').forEach(ch => h = (h * 31 + ch.charCodeAt(0)) >>> 0); return c.color || pal[h % pal.length]; }

// ← 01-intranet.js
function mfToggle(id, btn){ const d = document.getElementById('mf-det-' + id); if(!d) return; const abrir = d.hidden; d.hidden = !abrir; btn.setAttribute('aria-expanded', abrir); window.__mfAbiertos[id] = abrir; }

// ← 01-intranet.js
function mfVista(v){ window.__mfFiltro.vista = v; const l = document.getElementById('mf-lista'); if(l) l.classList.toggle('rejilla', v === 'rejilla'); document.querySelectorAll('.mf-vistas button').forEach((b, i) => b.classList.toggle('on', (i === 0) === (v === 'lista'))); }

// ← 01-intranet.js
function mfIr(id){ const card = document.querySelector(`.mf-card[data-id="${id}"]`); if(!card) return; const btn = card.querySelector('.mf-mas'); const d = document.getElementById('mf-det-' + id); if(d && d.hidden && btn) mfToggle(id, btn); card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

// ← 01-intranet.js
function mfFiltrar(){
  const F = window.__mfFiltro || { q: '', f: 'todos' }, q = normTxt(F.q || ''), M = window.__mfMeta || {};
  let n = 0;
  document.querySelectorAll('#mf-lista .mf-card').forEach(card => {
    const m = M[card.dataset.id] || {};
    const okQ = !q || normTxt(m.nombre + ' ' + m.docente + ' ' + m.codigo).includes(q);
    const okF = F.f === 'todos' || (F.f === 'curso' && m.abierto && !m.fin) || (F.f === 'hechos' && m.fin) || (F.f === 'favs' && m.fav);
    card.hidden = !(okQ && okF); if(!card.hidden) n++;
  });
  const e = document.getElementById('mf-n'); if(e) e.textContent = n + ' ' + acL(n === 1 ? 'resultado' : 'resultados', n === 1 ? 'resultat' : 'resultats');
  const v = document.getElementById('mf-vacio'); if(v) v.hidden = n > 0;
}

// ← 01-intranet.js
async function mfResumenEspacio(){
  const el = document.getElementById('mi-formacion-n'); if(!el) return;
  try {
    let r = await sb.from('cursos').select('id, destinatarios, docente_email, creado_por_email').eq('audiencia', 'equipo').in('estado', ['inscripcion', 'activo']);
    if(r.error) r = await sb.from('cursos').select('id').eq('audiencia', 'equipo').in('estado', ['inscripcion', 'activo']);
    const data = (r.data || []).filter(cursoEsParaMi);
    if(data && data.length) el.textContent = '· ' + data.length + (LANG_I==='ca' ? ' en marxa' : ' en marcha');
  } catch(e){}
}

// ← 01-intranet.js
async function mfAbrirArchivo(ruta){
  const { data, error } = await sb.storage.from('documentos').createSignedUrl(ruta, 60);
  if(error){ alert(error.message); return; }
  window.open(data.signedUrl, '_blank');
}

// ← 01-intranet.js
async function mfMarcarVisto(contenidoId){
  const { error } = await sb.from('curso_progreso_contenido').insert({ usuario_id: CURRENT_USER.id, contenido_id: contenidoId });
  if(error && !/duplicate/i.test(error.message)){ alert(error.message); return; }
  renderMiFormacion();
}

// ← 01-intranet.js
async function mfSeguimiento(cursoId){
  const host = document.getElementById('mf-seg-' + cursoId); if(!host) return;
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const [{ data: mods }, { data: equipo }] = await Promise.all([
    sb.from('curso_modulos').select('id').eq('curso_id', cursoId),
    sb.from('staff').select('email, nombre, activo').order('nombre', { ascending: true })
  ]);
  const modIds = (mods || []).map(m => m.id);
  const [c1, a1] = modIds.length ? await Promise.all([
    sb.from('curso_contenidos').select('id').in('modulo_id', modIds), sb.from('curso_actividades').select('id, tipo').in('modulo_id', modIds)
  ]) : [{ data: [] }, { data: [] }];
  const cids = (c1.data || []).map(x => x.id), acts = a1.data || [];
  const total = cids.length + acts.length;
  const personal = (equipo || []).filter(p => p.activo !== false);
  const { data: perf } = personal.length ? await sb.from('perfiles').select('id, email').in('email', personal.map(p => p.email)) : { data: [] };
  const idPorEmail = {}; (perf || []).forEach(p => { idPorEmail[String(p.email).toLowerCase()] = p.id; });
  const uids = Object.values(idPorEmail);
  const { data: prog } = (uids.length && cids.length) ? await sb.from('curso_progreso_contenido').select('usuario_id, contenido_id').in('usuario_id', uids).in('contenido_id', cids) : { data: [] };
  const { data: ent } = (uids.length && acts.length) ? await sb.from('curso_actividad_entregas').select('usuario_id, actividad_id, estado').in('usuario_id', uids).in('actividad_id', acts.map(a => a.id)) : { data: [] };
  if(!total){ host.innerHTML = `<div class="empty-note">${acL('El curso todavía no tiene contenido.', 'El curs encara no té contingut.')}</div>`; return; }
  const filas = personal.map(p => {
    const uid = idPorEmail[String(p.email).toLowerCase()];
    const hechasAct = (ent || []).filter(e => e.usuario_id === uid && (((acts.find(a => a.id === e.actividad_id) || {}).tipo === 'test') || e.estado === 'aprobado')).length;
    const h = uid ? (prog || []).filter(x => x.usuario_id === uid).length + hechasAct : 0;
    const pct = Math.min(100, Math.round(h / total * 100));
    return `<div class="panel-stat-row"><span>${escAttr(p.nombre || p.email)}</span><span><strong>${pct}%</strong> ${pct >= 100 ? '✅' : (pct > 0 ? '🟡' : '⬜')}</span></div>`;
  }).join('');
  host.innerHTML = `<div class="panel-card" style="margin-top:8px;"><h4 style="margin:0 0 6px;font-size:13px;">📊 ${acL('Seguimiento del equipo', 'Seguiment de l\'equip')}</h4>${filas || `<div class="empty-note">${acL('Sin personal.', 'Sense personal.')}</div>`}</div>`;
}

// ← 01-intranet.js
const COLORES_FONDO_DISPONIBLES_INTRANET = [
  { id:'gris', nombre: LANG_I==='ca'?'Gris (original)':'Gris (original)', valor:'#F7F7F5' },
  { id:'blanco', nombre:'Blanco', valor:'#FFFFFF' },
  { id:'azul', nombre: LANG_I==='ca'?'Blau suau':'Azul suave', valor:'#EAF1F8' },
  { id:'verde', nombre: LANG_I==='ca'?'Verd suau':'Verde suave', valor:'#EAF5EC' },
  { id:'lavanda', nombre: LANG_I==='ca'?'Lavanda suau':'Lavanda suave', valor:'#F0EAF8' },
  { id:'melocoton', nombre: LANG_I==='ca'?'Préssec suau':'Melocotón suave', valor:'#FBEEE3' }
];

// ← 01-intranet.js
function guiaUsoHtml(){
  const L = acL;
  const filaGuia = (a, b) => `<div class="panel-stat-row"><span>${a}</span><span style="text-align:right;max-width:55%;">${b}</span></div>`;
  const pasos = [
    [L('Ficha la entrada y elige sala.', 'Fitxa l\'entrada i tria sala.'), L('En «Mi espacio» ves tu horario, el botón de fichar y las salas: Empezar ahora, Reservar para más tarde o Bloquear toda la sala.', 'A «El meu espai» veus el teu horari, el botó de fitxar i les sales: Començar ara, Reservar per més tard o Bloquejar tota la sala.')],
    [L('Revisa el Inicio.', 'Revisa l\'Inici.'), L('Alertas nuevas, consultas de orientación pendientes y próximas revisiones. Cada bloque se pliega.', 'Alertes noves, consultes d\'orientació pendents i properes revisions. Cada bloc es plega.')],
    [L('Atiende a la persona.', 'Atén la persona.'), L('Búscala en «Personas usuarias» por nombre, DNI o teléfono. Si viene sin cuenta, usa «Alta presencial».', 'Cerca-la a «Persones usuàries» per nom, DNI o telèfon. Si ve sense compte, fes servir «Alta presencial».')],
    [L('Registra lo que haces.', 'Registra el que fas.'), L('Una persona, una sola ficha: busca a la persona, completa su «Ficha de atención» y apunta cada visita o gestión como actuación en su «Expediente». Las citas, en «Citas y calendario».', 'Una persona, una sola fitxa: cerca la persona, completa la seva «Fitxa d\'atenció» i apunta cada visita o gestió com a actuació al seu «Expedient». Les cites, a «Cites i calendari».')],
    [L('Mide el cambio.', 'Mesura el canvi.'), L('En «Impacto» → «Mis fichas», crea la ficha con un código o iniciales, nunca con el nombre.', 'A «Impacte» → «Les meves fitxes», crea la fitxa amb un codi o inicials, mai amb el nom.')],
    [L('Cierra bien.', 'Tanca bé.'), L('Ficha la salida y cierra la sesión si el equipo es compartido.', 'Fitxa la sortida i tanca la sessió si l\'equip és compartit.')]
  ];
  const quiero = [
    [L('Fichar entrada o salida', 'Fitxar entrada o sortida'), L('Mi espacio', 'El meu espai')],
    [L('Ver mi horario y mis nóminas', 'Veure el meu horari i les meves nòmines'), L('Mi gestión personal', 'La meva gestió personal')],
    [L('Abrir la ficha de alguien con su QR', 'Obrir la fitxa d\'algú amb el seu QR'), L('Cámara del móvil, o Mi espacio → 📷 Escanear QR', 'Càmera del mòbil, o El meu espai → 📷 Escanejar QR')],
    [L('Ver mis alertas y avisos de un vistazo', 'Veure les meves alertes i avisos d\'un cop d\'ull'), L('Mi espacio → 🔔 Avisos y accesos', 'El meu espai → 🔔 Avisos i accessos')],
    [L('Dar una cita urgente y avisar a la persona', 'Donar una cita urgent i avisar la persona'), L('➕ Nueva cita → 🔴 Urgente → WhatsApp o correo', '➕ Nova cita → 🔴 Urgent → WhatsApp o correu')],
    [L('Buscar a una persona', 'Cercar una persona'), L('Personas usuarias (por fecha de alta, A–Z o histórico)', 'Persones usuàries (per data d\'alta, A–Z o històric)')],
    [L('Cifras de personas atendidas para la web (administración)', 'Xifres de persones ateses per a la web (administració)'), L('Administración → 🏛️ Nuestra historia (web): cifra por año, cifra manual para años sin registrar y código para pegar en la web.', 'Administració → 🏛️ La nostra història (web): xifra per any, xifra manual per a anys sense registrar i codi per enganxar a la web.')],
    [L('Indicar el ETHOS de una persona', 'Indicar l\'ETHOS d\'una persona'), L('Su ficha → Datos personales → Situación residencial (ETHOS). También se guarda al registrar una atención vinculada.', 'La seva fitxa → Dades personals → Situació residencial (ETHOS). També es desa en registrar una atenció vinculada.')],
    [L('Avisar a quien espera', 'Avisar qui espera'), L('Mi espacio → 🕓 En espera → Avisar (o en su ficha, pestaña Citas)', 'El meu espai → 🕓 En espera → Avisar (o a la seva fitxa, pestanya Cites)')],
    [L('Dar de alta a quien viene sin cuenta', 'Donar d\'alta qui ve sense compte'), L('Mi espacio → Alta presencial', 'El meu espai → Alta presencial')],
    [L('Contestar una consulta de orientación', 'Respondre una consulta d\'orientació'), L('Inicio → Consultas de orientación pendientes', 'Inici → Consultes d\'orientació pendents')],
    [L('Revisar o crear una cita', 'Revisar o crear una cita'), L('Citas y calendario', 'Cites i calendari')],
    [L('Seguir un trámite', 'Seguir un tràmit'), L('Expedientes', 'Expedients')],
    [L('Trabajar con jóvenes y familias', 'Treballar amb joves i famílies'), L('Jóvenes en acción', 'Joves en acció')],
    [L('Subir o consultar un documento', 'Pujar o consultar un document'), L('Gestión documental', 'Gestió documental')],
    [L('Saber quién está disponible', 'Saber qui està disponible'), L('Trabajo en equipo', 'Treball en equip')]
  ];
  const oro = [
    L('No envíes datos de personas por WhatsApp ni por correo personal.', 'No enviïs dades de persones per WhatsApp ni per correu personal.'),
    L('Un Excel o PDF descargado contiene datos personales: guárdalo en un lugar seguro y bórralo al terminar.', 'Un Excel o PDF descarregat conté dades personals: desa\'l en un lloc segur i esborra\'l en acabar.'),
    L('No pegues datos de salud ni de menores en el asistente de IA.', 'No enganxis dades de salut ni de menors a l\'assistent d\'IA.'),
    L('En Impacto usa un código o iniciales, no el nombre.', 'A Impacte fes servir un codi o inicials, no el nom.'),
    L('Si sospechas que algo ha salido mal, avisa de inmediato a administración.', 'Si sospites que alguna cosa ha anat malament, avisa de seguida l\'administració.')
  ];
  const admin = IS_ADMIN ? `
    <h4 style="margin:16px 0 6px;">${L('Administración', 'Administració')}</h4>
    ${filaGuia(L('Gestionar el equipo: activar y desactivar, ámbito Jóvenes, alertas', 'Gestionar l\'equip: activar i desactivar, àmbit Joves, alertes'), L('Administrador', 'Administrador'))}
    ${filaGuia(L('Importar o deshacer un lote del histórico', 'Importar o desfer un lot de l\'històric'), L('Personas usuarias → Importar histórico', 'Persones usuàries → Importar històric'))}
    ${filaGuia(L('Personas atendidas por año y por mes', 'Persones ateses per any i per mes'), L('Informes y datos, e Impacto', 'Informes i dades, i Impacte'))}
    ${filaGuia(L('Contabilidad y cuotas', 'Comptabilitat i quotes'), L('Contabilidad', 'Comptabilitat'))}
    ${filaGuia(L('Nóminas, comunicados y documentos del personal', 'Nòmines, comunicats i documents del personal'), L('Mi gestión personal (rol de RR. HH.)', 'La meva gestió personal (rol de RR. HH.)'))}
    ${filaGuia(L('Comprobar la versión instalada', 'Comprovar la versió instal·lada'), L('Configuración → Versión de la app', 'Configuració → Versió de l\'app'))}
    <p class="subtle" style="font-size:12px;margin:8px 0 0;">${L('Por diseño, administración no puede leer las fichas individuales de impacto: solo ve cifras agregadas.', 'Per disseny, l\'administració no pot llegir les fitxes individuals d\'impacte: només veu xifres agregades.')}</p>
    <h4 style="margin:14px 0 6px;">${L('Revisión mensual de seguridad (15 minutos)', 'Revisió mensual de seguretat (15 minuts)')}</h4>
    <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;">
      <li>${L('Las personas que han dejado el equipo están desactivadas.', 'Les persones que han deixat l\'equip estan desactivades.')}</li>
      <li>${L('Solo las personas necesarias tienen rol de administración o de RR. HH.', 'Només les persones necessàries tenen rol d\'administració o de RR. HH.')}</li>
      <li>${L('Se han borrado las exportaciones que ya no hacen falta.', 'S\'han esborrat les exportacions que ja no calen.')}</li>
      <li>${L('No hay incidentes sin cerrar.', 'No hi ha incidents sense tancar.')}</li>
      <li>${L('Existe una copia de seguridad reciente.', 'Hi ha una còpia de seguretat recent.')}</li>
    </ul>` : '';
  return `
    <h4 style="margin:0 0 6px;">${L('Tu jornada en seis pasos', 'La teva jornada en sis passos')}</h4>
    <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.6;display:flex;flex-direction:column;gap:6px;">
      ${pasos.map(p => `<li><strong>${p[0]}</strong> ${p[1]}</li>`).join('')}
    </ol>
    <h4 style="margin:16px 0 6px;">${L('Quiero… → voy a…', 'Vull… → vaig a…')}</h4>
    ${quiero.map(q => filaGuia(q[0], q[1])).join('')}
    <h4 style="margin:16px 0 6px;">${L('Reglas de oro con los datos', 'Regles d\'or amb les dades')}</h4>
    <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;">${oro.map(o => `<li>${o}</li>`).join('')}</ul>
    ${admin}`;
}

// ← 01-intranet.js
function privacidadPersonalHtml(){
  const L = acL;
  const li = (a) => `<li>${a}</li>`;
  const ul = items => `<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;">${items.map(li).join('')}</ul>`;
  return `
    <p style="font-size:13px;margin:0 0 10px;">${L('En Logos se tratan datos de personas en situación de vulnerabilidad: contacto, situación social y, a veces, de salud o de menores. Cuidarlos es parte del trabajo de todo el equipo.', 'A Logos es tracten dades de persones en situació de vulnerabilitat: contacte, situació social i, de vegades, de salut o de menors. Cuidar-les és part de la feina de tot l\'equip.')}</p>
    <h4 style="margin:0 0 6px;">${L('Cómo se protegen los datos', 'Com es protegeixen les dades')}</h4>
    ${ul([
      L('Cada persona del equipo solo accede a lo que su función necesita. Lo hace cumplir la propia base de datos.', 'Cada persona de l\'equip només accedeix al que la seva funció necessita. Ho fa complir la mateixa base de dades.'),
      L('Quien deja el equipo se desactiva y pierde el acceso.', 'Qui deixa l\'equip es desactiva i perd l\'accés.'),
      L('Los archivos del personal están en un almacén privado, con carpeta por persona.', 'Els arxius del personal són en un magatzem privat, amb carpeta per persona.'),
      L('Las fichas de impacto no llevan nombre y la administración no puede leerlas una a una.', 'Les fitxes d\'impacte no porten nom i l\'administració no les pot llegir una a una.'),
      L('La conexión va cifrada y la contraseña se guarda protegida, nunca en claro.', 'La connexió va xifrada i la contrasenya es desa protegida, mai en clar.')
    ])}
    <h4 style="margin:16px 0 6px;">${L('Tus responsabilidades', 'Les teves responsabilitats')}</h4>
    ${ul([
      L('Tu cuenta y tu contraseña son personales: no las compartas.', 'El teu compte i la teva contrasenya són personals: no els comparteixis.'),
      L('Cierra la sesión en equipos compartidos y bloquea la pantalla cuando te alejes.', 'Tanca la sessió en equips compartits i bloqueja la pantalla quan t\'allunyis.'),
      L('Accede solo a las fichas que necesitas para tu trabajo.', 'Accedeix només a les fitxes que necessites per a la teva feina.'),
      L('Descarga listados solo cuando sea imprescindible y bórralos al terminar.', 'Descarrega llistats només quan sigui imprescindible i esborra\'ls en acabar.'),
      L('No uses WhatsApp ni el correo personal para datos de personas.', 'No facis servir WhatsApp ni el correu personal per a dades de persones.')
    ])}
    <h4 style="margin:16px 0 6px;">${L('Si una persona pide sus derechos', 'Si una persona demana els seus drets')}</h4>
    <p style="font-size:13px;margin:0;">${L('Acceso, rectificación, supresión, oposición, limitación, portabilidad o retirar el consentimiento: no los resuelvas tú. Pásalo a administración o a info@logostgn.cat el mismo día. Hay un mes para responder.', 'Accés, rectificació, supressió, oposició, limitació, portabilitat o retirar el consentiment: no els resolguis tu. Passa-ho a l\'administració o a info@logostgn.cat el mateix dia. Hi ha un mes per respondre.')}</p>
    <h4 style="margin:16px 0 6px;">${L('Si algo sale mal', 'Si alguna cosa va malament')}</h4>
    <p style="font-size:13px;margin:0;">${L('Pérdida o robo de un equipo, un correo enviado a la persona equivocada, una cuenta que no reconoces o un listado que no encuentras: avisa de inmediato a administración. Si hay riesgo para las personas, Logos debe notificarlo a la Agencia Española de Protección de Datos en un máximo de 72 horas.', 'Pèrdua o robatori d\'un equip, un correu enviat a la persona equivocada, un compte que no reconeixes o un llistat que no trobes: avisa de seguida l\'administració. Si hi ha risc per a les persones, Logos ha de notificar-ho a l\'Agència Espanyola de Protecció de Dades en un màxim de 72 hores.')}</p>
    <p class="subtle" style="font-size:12px;margin:14px 0 0;">${L('El texto completo de la política de privacidad se está revisando y se añadirá aquí cuando se publique.', 'El text complet de la política de privacitat s\'està revisant i s\'afegirà aquí quan es publiqui.')}</p>`;
}

// ← 01-intranet.js
function renderConfigScreen(){
  const cont = document.getElementById('config-content');
  const esCA = LANG_I === 'ca';
  const actual = (() => { try { return localStorage.getItem('logos_intranet_color_fondo') || '#F7F7F5'; } catch(e){ return '#F7F7F5'; } })();

  setTimeout(async () => { try { const h = await mfaConfigHtml(); const c = document.getElementById('config-content'); if(h && c && !c.querySelector('.mfa-conf')) c.insertAdjacentHTML('afterbegin', h); } catch(e){} }, 0);
  cont.innerHTML = `
    <div class="panel-card">
      <h3>${esCA?'El teu nom':'Tu nombre'}</h3>
      <p class="subtle" style="margin:0 0 10px;">${CURRENT_USER_NOMBRE ? `${esCA?'Apareixes com':'Apareces como'} <strong>${CURRENT_USER_NOMBRE}</strong>.` : (esCA?'Encara apareixes amb el teu correu.':'Todavía apareces con tu correo.')}</p>
      <div style="display:flex;gap:8px;">
        <input type="text" id="config-nombre-input" placeholder="${esCA?'Ex: Irene M.':'Ej: Irene M.'}" value="${CURRENT_USER_NOMBRE || ''}" style="flex:1;border:1.5px solid var(--line);border-radius:10px;padding:9px 12px;font-family:var(--font-body);font-size:14px;">
        <button class="link-btn" onclick="guardarMiNombreConfig()">${esCA?'Desar':'Guardar'}</button>
      </div>
    </div>

    <div class="panel-card" style="margin-top:14px;">
      <h3>📱 ${esCA?'El meu WhatsApp':'Mi WhatsApp'}</h3>
      <p class="subtle" style="margin:0 0 10px;">${(window.__staffYo && window.__staffYo.telefono) ? (esCA?'Número: ':'Número: ') + '<strong>' + chEsc(window.__staffYo.telefono) + '</strong>' : (esCA?'Encara no l\'has posat. Els participants dels teus cursos et podran escriure per WhatsApp.':'Todavía no lo has puesto. Los participantes de tus cursos podrán escribirte por WhatsApp.')}</p>
      <button class="link-btn" onclick="staffPedirTelefono(true)">${(window.__staffYo && window.__staffYo.telefono) ? (esCA?'Canviar el número':'Cambiar el número') : (esCA?'Afegir el meu número':'Añadir mi número')}</button>
    </div>

    <div class="panel-card" style="margin-top:14px;">
      <h3>🔑 ${esCA?'La meva contrasenya':'Mi contraseña'}</h3>
      <p class="subtle" style="margin:0 0 10px;">${CLAVE_CAMBIADA ? (esCA?'Pots canviar-la quan vulguis.':'Puedes cambiarla cuando quieras.') : (esCA?'Encara fas servir la contrasenya inicial. Tria\'n una de pròpia.':'Todavía usas la contraseña inicial. Elige una propia.')}</p>
      <button class="link-btn" onclick="abrirCambioClave(false)">${esCA?'Canviar la meva contrasenya':'Cambiar mi contraseña'}</button>
    </div>

    <details class="plegable" style="margin-top:14px;" ${plegableAbierto('cfg-guia') ? 'open' : ''} ontoggle="plegableGuardar('cfg-guia', this.open)">
      <summary><span>📘 ${esCA ? 'Guia d\'ús' : 'Guía de uso'}</span></summary>
      <div class="plegable-c"><button class="primary-btn" style="margin:0 0 12px;" onclick="guiaAbrirIntranet()">▶ ${esCA ? 'Veure la guia pas a pas' : 'Ver la guía paso a paso'}</button>${guiaUsoHtml()}</div>
    </details>
    <details class="plegable" ${plegableAbierto('cfg-priv') ? 'open' : ''} ontoggle="plegableGuardar('cfg-priv', this.open)">
      <summary><span>🔒 ${esCA ? 'Privacitat i seguretat' : 'Privacidad y seguridad'}</span></summary>
      <div class="plegable-c">${privacidadPersonalHtml()}</div>
    </details>

    <p class="subtle" style="margin:14px 0 0;font-size:11.5px;">${esCA?'Versió de l\'app':'Versión de la app'}: <strong>${APP_VERSION_INTRANET}</strong></p>

    <div class="panel-card" style="margin-top:14px;">
      <h3>🎨 ${esCA ? 'Color de fons' : 'Color de fondo'}</h3>
      <p class="subtle" style="margin:0 0 12px;">${esCA
        ? 'Tria el color de fons que et resulti més còmode. Es queda desat en aquest dispositiu, només per a tu.'
        : 'Elige el color de fondo que te resulte más cómodo. Se queda guardado en este dispositivo, solo para ti.'}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:10px;">
        ${COLORES_FONDO_DISPONIBLES_INTRANET.map(c => `
          <button onclick="aplicarColorFondoIntranet('${c.valor}', true); renderConfigScreen();" style="border:2px solid ${actual===c.valor ? 'var(--gold)' : 'var(--line)'};border-radius:12px;padding:8px;background:var(--paper);cursor:pointer;text-align:center;">
            <div style="width:100%;height:36px;border-radius:8px;background:${c.valor};border:1px solid var(--line);margin-bottom:6px;"></div>
            <span style="font-size:11px;">${c.nombre}${actual===c.valor ? ' ✓' : ''}</span>
          </button>`).join('')}
      </div>
    </div>
  `;
}

// ← 01-intranet.js
async function infRegistroCargar(){
  const f = window.__infReg, desde = f.desde, hasta = f.hasta || isoLocal();
  const [at, ac] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('atenciones').select('id, usuario_id, nombre_referencia, creado_en, creado_por_email, derivacion_programas, prestaciones, tramites_bretxa').gte('creado_en', desde + 'T00:00:00').lte('creado_en', hasta + 'T23:59:59').order('creado_en', { ascending: true }).range(a, b)).catch(() => ({ data: [] })),
    traerTodoPaginado((a, b) => sb.from('actuaciones').select('id, usuario_id, fecha, tecnico_email, categoria, descripcion, proyecto_id').gte('fecha', desde).lte('fecha', hasta).order('fecha', { ascending: true }).range(a, b)).catch(() => ({ data: [] }))
  ]);
  const ev = [];
  // Histórico (Excel antiguos): cada fila importada = una vez que la persona fue atendida
  try {
    let hr = await traerTodoPaginado((a, b) => sb.from('personas_historicas').select('id, nombre_completo, dni_nie, telefono, perfil_id, anio, fecha_alta, servicio, proyecto, tipo').order('id', { ascending: true }).range(a, b));
    if(hr.error) hr = await traerTodoPaginado((a, b) => sb.from('personas_historicas').select('id, nombre_completo, dni_nie, telefono, anio, fecha_alta, servicio, proyecto, tipo').order('id', { ascending: true }).range(a, b));
    const filasH = (hr && hr.data) || [];
    if(filasH.length){
      const dniPerfil = new Map();
      const pr = await traerTodoPaginado((a, b) => sb.from('perfiles').select('id, dni_nie').not('dni_nie', 'is', null).range(a, b)).catch(() => ({ data: [] }));
      ((pr && pr.data) || []).forEach(x => { const d = pNormDni(x.dni_nie); if(d.length >= 5) dniPerfil.set(d, x.id); });
      filasH.forEach(h => {
        const anio = Number(h.anio) || (h.fecha_alta ? Number(String(h.fecha_alta).slice(0, 4)) : 0);
        const fecha = h.fecha_alta ? String(h.fecha_alta).slice(0, 10) : (anio ? anio + '-01-01' : null);
        if(!fecha || fecha < desde || fecha > hasta) return;
        const d = pNormDni(h.dni_nie);
        const uid = h.perfil_id || (d.length >= 5 && dniPerfil.get(d)) || (d.length >= 5 ? 'h:d:' + d : 'h:n:' + normTxt(h.nombre_completo || '').replace(/\s+/g, ' ').trim() + '|' + pSoloDigitos(h.telefono));
        ev.push({ tipo: 'historico', fecha, soloAnio: !h.fecha_alta, uid, nombre: h.nombre_completo || '', tec: '', cat: [h.servicio, h.proyecto, h.tipo].filter(Boolean).join(' · ') || acL('Atención (histórico)', 'Atenció (històric)'), det: '' });
      });
    }
  } catch(e){}
  (at.data || []).forEach(a => ev.push({ tipo: 'atencion', fecha: String(a.creado_en).slice(0, 10), uid: a.usuario_id, nombre: a.nombre_referencia || '', tec: a.creado_por_email || '', cat: 'Atención', det: [...(a.prestaciones || []), ...(a.tramites_bretxa || []), ...(a.derivacion_programas || [])].join(', ') }));
  (ac.data || []).forEach(a => ev.push({ tipo: 'actuacion', fecha: String(a.fecha).slice(0, 10), uid: a.usuario_id, nombre: '', tec: a.tecnico_email || '', cat: a.categoria || 'Actuación', det: a.descripcion || '' }));
  const ids = [...new Set(ev.map(e => e.uid).filter(u => u && !String(u).startsWith('h:')))], nom = {};
  for(let i = 0; i < ids.length; i += 300){ try { const { data } = await sb.from('perfiles').select('id, nombre_completo').in('id', ids.slice(i, i + 300)); (data || []).forEach(p => { nom[p.id] = p.nombre_completo; }); } catch(e){} }
  ev.forEach(e => { if(e.uid && nom[e.uid]) e.nombre = nom[e.uid]; });
  const diaPlat = new Set(ev.filter(e => e.tipo !== 'historico' && e.uid).map(e => e.uid + '|' + e.fecha));
  const ev2 = ev.filter(e => !(e.tipo === 'historico' && !e.soloAnio && diaPlat.has(e.uid + '|' + e.fecha)));
  f.repetidasHist = ev.length - ev2.length;
  f.dudosas = ev2.filter(e => e.tipo === 'historico' && Number(e.fecha.slice(0, 4)) < 2000);
  ev2.sort((a, b) => a.fecha.localeCompare(b.fecha));
  f.datos = ev2;
  return ev2;
}

// ← 01-intranet.js
async function infRegistroPintar(recargar){
  const host = document.getElementById('inf-registro'); if(!host) return;
  const f = window.__infReg;
  if(!f.datos || recargar){ host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`; await infRegistroCargar(); }
  const todos = f.datos || [], ev = f.tec ? todos.filter(e => e.tec === f.tec) : todos;
  const nAt = ev.filter(e => e.tipo === 'atencion').length, nH = ev.filter(e => e.tipo === 'historico').length, nAc = ev.length - nAt - nH;
  const pp = infRegPorPersona(ev), personas = pp.length;
  const tk = e => e.tipo === 'atencion' ? 'at' : (e.tipo === 'historico' ? 'h' : 'ac');
  const porMes = {}; ev.forEach(e => { const m = e.soloAnio ? e.fecha.slice(0, 4) : e.fecha.slice(0, 7); const x = porMes[m] = porMes[m] || { at: 0, ac: 0, h: 0 }; x[tk(e)]++; });
  const porTec = {}; ev.filter(e => e.tipo !== 'historico').forEach(e => { const x = porTec[e.tec] = porTec[e.tec] || { at: 0, ac: 0 }; x[tk(e)]++; });
  const porCat = {}; ev.filter(e => e.tipo === 'actuacion').forEach(e => { porCat[e.cat] = (porCat[e.cat] || 0) + 1; });
  const tecs = [...new Set(todos.map(e => e.tec).filter(Boolean))].sort();
  const mesTxt = m => { if(m.length === 4) return m + ' · ' + acL('histórico, sin mes', 'històric, sense mes'); const [y, mm] = m.split('-'); return new Date(+y, +mm - 1, 1).toLocaleDateString(TI[LANG_I].localeFecha, { month: 'long', year: 'numeric' }); };
  const maxMes = Math.max(1, ...Object.values(porMes).map(x => x.at + x.ac + x.h));
  const primerAnio = todos.length ? todos[0].fecha.slice(0, 4) : '';
  host.innerHTML = `
    <p class="subtle" style="margin:0 0 10px;font-size:12.5px;">${acL('Cada atención y cada actuación cuenta, aunque sea la misma persona: así se presenta a los organismos. Las personas distintas se cuentan aparte.', 'Cada atenció i cada actuació compta, encara que sigui la mateixa persona: així es presenta als organismes. Les persones diferents es compten a part.')}</p>
    <div class="inf-reg-f">
      <label>${acL('Desde', 'Des de')} <input type="date" value="${f.desde}" onchange="window.__infReg.desde=this.value;infRegistroPintar(true)"></label>
      <label>${acL('Hasta', 'Fins a')} <input type="date" value="${f.hasta || isoLocal()}" onchange="window.__infReg.hasta=this.value;infRegistroPintar(true)"></label>
      <span class="inf-reg-rap">
        <button type="button" class="link-btn" onclick="window.__infReg.desde='${new Date().getFullYear()}-01-01';window.__infReg.hasta=null;infRegistroPintar(true)">${acL('Este año', 'Aquest any')}</button>
        <button type="button" class="link-btn" onclick="window.__infReg.desde='${new Date().getFullYear() - 1}-01-01';window.__infReg.hasta='${new Date().getFullYear() - 1}-12-31';infRegistroPintar(true)">${acL('Año pasado', 'Any passat')}</button>
        <button type="button" class="link-btn" style="font-weight:800;" onclick="window.__infReg.desde='1990-01-01';window.__infReg.hasta=null;infRegistroPintar(true)">${acL('Desde el inicio (con el histórico)', 'Des de l\'inici (amb l\'històric)')}</button>
      </span>
      <label>${acL('Técnico/a', 'Tècnic/a')} <select onchange="window.__infReg.tec=this.value;infRegistroPintar()"><option value="">${acL('Todo el equipo', 'Tot l\'equip')}</option>${tecs.map(e => `<option value="${escAttr(e)}"${f.tec === e ? ' selected' : ''}>${escAttr(nombreTecnico(e) || e)}</option>`).join('')}</select></label>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="infRegistroExcel()">⬇️ ${acL('Excel (cada intervención)', 'Excel (cada intervenció)')}</button>
      <button class="primary-btn" style="width:auto;margin:0;background:var(--gold);" onclick="infRegistroExcelPersonas()">⬇️ ${acL('Excel (por persona)', 'Excel (per persona)')}</button>
    </div>
    <div class="inf-reg-k">
      <div><strong class="stat-num">${nAt + nAc}</strong><span>${acL('intervenciones en total', 'intervencions en total')}</span></div>
      <div><strong class="stat-num">${nAt}</strong><span>${acL('atenciones', 'atencions')}</span></div>
      <div><strong class="stat-num">${nAc}</strong><span>${acL('actuaciones', 'actuacions')}</span></div>
      ${nH ? `<div><strong class="stat-num">${nH}</strong><span>${acL('del histórico (Excel antiguos)', 'de l\'històric (Excel antics)')}</span></div>` : ''}
      <div><strong class="stat-num">${personas}</strong><span>${acL('personas distintas', 'persones diferents')}</span></div>
      <div><strong>${pp.length ? (ev.length / pp.length).toLocaleString('es-ES', { maximumFractionDigits: 1 }) : 0}</strong><span>${acL('veces por persona (media)', 'vegades per persona (mitjana)')}</span></div>
    </div>
    ${ev.length ? `<div class="inf-reg-mem"><div class="inf-reg-mem-c"><strong>📝 ${acL('Texto para la memoria', 'Text per a la memòria')}</strong><button class="link-btn" onclick="infRegCopiarMemoria(this)">📋 ${acL('Copiar texto', 'Copiar text')}</button></div>
      <p id="inf-reg-memoria">${escAttr(infRegTextoMemoria(ev, pp))}</p>
      <small class="subtle">${acL('Pégalo en la memoria y adjunta los dos Excel como anexo (registro de cada intervención y resumen por persona).', 'Enganxa\'l a la memòria i adjunta els dos Excel com a annex (registre de cada intervenció i resum per persona).')}</small></div>` : ''}
    ${(f.dudosas || []).length ? `<div class="nota-trabajo" style="margin-bottom:12px;"><strong class="t">⚠️ ${acL('Fechas que revisar en el histórico', 'Dates per revisar a l\'històric')}</strong>${f.dudosas.map(e => `${escAttr(e.nombre || '—')} · ${e.fecha.slice(0, 4)}`).join('; ')} — ${acL('parece una fecha mal escrita (quizá la de nacimiento). Cuenta igual, pero conviene corregirla.', 'sembla una data mal escrita (potser la de naixement). Compta igual, però convé corregir-la.')}</div>` : ''}
    ${f.repetidasHist ? `<p class="subtle" style="font-size:12px;margin:-6px 0 10px;">${acL(`${f.repetidasHist} filas del histórico no se suman porque ese mismo día ya está registrada en la intranet (no se cuenta dos veces).`, `${f.repetidasHist} files de l'històric no se sumen perquè aquell mateix dia ja està registrada a la intranet (no es compta dues vegades).`)}</p>` : ''}
    <details class="plegable" open><summary><span>🧑 ${acL('Por persona: todas las veces que ha sido atendida', 'Per persona: totes les vegades que ha estat atesa')}</span><span class="plegable-n">${pp.length}</span></summary><div class="plegable-c">
      <div class="inf-reg-tramos" role="group" aria-label="${acL('Filtrar por número de veces', 'Filtrar per nombre de vegades')}">${infRegTramos(pp).map((x, k) => `<button type="button" aria-pressed="false" data-t="${k}" onclick="infRegTramo(${k})"${x.n ? '' : ' disabled'}><b>${x.n}</b> ${x.txt}</button>`).join('')}</div>
      <input type="search" class="inf-reg-q" placeholder="🔍 ${acL('Buscar persona…', 'Cercar persona…')}" oninput="infRegFiltrarPersonas(this.value)">
      <div class="inf-reg-info" id="inf-reg-info" role="status"></div><div id="inf-reg-pp"></div><div class="inf-reg-mas" id="inf-reg-mas"></div>
    </div></details>
    <details class="plegable"><summary><span>📅 ${acL('Por mes', 'Per mes')}</span><span class="plegable-n">${Object.keys(porMes).length}</span></summary><div class="plegable-c">
      ${Object.keys(porMes).sort((a, b) => b.slice(0, 4).localeCompare(a.slice(0, 4)) || b.length - a.length || b.localeCompare(a)).map(m => { const x = porMes[m]; return `<div class="inf-reg-mes"><span>${escAttr(contaMayus(mesTxt(m)))}</span><span class="inf-reg-bar"><i class="a" style="width:${x.at / maxMes * 100}%"></i><i class="b" style="width:${x.ac / maxMes * 100}%"></i></span><span><b>${x.at + x.ac + x.h}</b> <small>(${x.h ? x.h + ' ' + acL('hist.', 'hist.') + ' · ' : ''}${x.at} ${acL('aten.', 'aten.')} · ${x.ac} ${acL('actu.', 'actu.')})</small></span></div>`; }).join('') || `<div class="empty-note">${acL('Sin registros en estas fechas.', 'Sense registres en aquestes dates.')}</div>`}
    </div></details>
    <details class="plegable"><summary><span>👥 ${acL('Por técnico/a', 'Per tècnic/a')}</span><span class="plegable-n">${Object.keys(porTec).length}</span></summary><div class="plegable-c">
      ${Object.entries(porTec).sort((a, b) => (b[1].at + b[1].ac) - (a[1].at + a[1].ac)).map(([e, x]) => `<div class="panel-stat-row"><span>${escAttr(nombreTecnico(e) || e || '—')}</span><span><b>${x.at + x.ac}</b> <small class="subtle">(${x.at} · ${x.ac})</small></span></div>`).join('')}
    </div></details>
    <details class="plegable"><summary><span>🏷️ ${acL('Actuaciones por tipo / proyecto', 'Actuacions per tipus / projecte')}</span><span class="plegable-n">${Object.keys(porCat).length}</span></summary><div class="plegable-c">
      ${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="panel-stat-row"><span>${escAttr(c)}</span><span><b>${n}</b></span></div>`).join('')}
    </div></details>`;
  infRegListaIniciar(pp);
}

// ← 01-intranet.js
var BLOG_COLORES = {
  azul:    { a: '#1E4FA8', s: '#E8EEFB', t: '#14306B' },
  verde:   { a: '#1F8A4C', s: '#E3F5EA', t: '#145C33' },
  dorado:  { a: '#C98A00', s: '#FFF3DD', t: '#6B4A00' },
  morado:  { a: '#6D3FC0', s: '#EFE8FB', t: '#43237D' },
  rojo:    { a: '#C0392B', s: '#FDECEA', t: '#7A2218' },
  turquesa:{ a: '#0E8C8C', s: '#E0F4F4', t: '#0A5858' },
  negro:   { a: '#1B2333', s: '#EEF0F4', t: '#1B2333' }
};

// ← 01-intranet.js
function blogEsc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

// ← 01-intranet.js
function blogUrlOk(u){ return /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')); }

// ← 01-intranet.js
function blogInline(t){
  var s = blogEsc(t);
  s = s.replace(/\[([^\]\n]{1,200})\]\((https:\/\/[^\s)"'<>]{1,500})\)/g, function(_, x, u){ return '<a href="' + u + '" target="_blank" rel="noopener">' + x + '</a>'; });
  s = s.replace(/\*\*([^*\n]{1,400})\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(])\*([^*\n]{1,300})\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  return s;
}

// ← 01-intranet.js
function blogLeerMin(md){ var n = String(md || '').replace(/[#>*\[\]()!|-]/g, ' ').split(/\s+/).filter(Boolean).length; return Math.max(1, Math.round(n / 200)); }

// ← 01-intranet.js
function blogRender(md, op){
  op = op || {};
  var lineas = String(md || '').replace(/\r\n?/g, '\n').split('\n'), out = [], par = [], lista = null;
  var cierraPar = function(){ if(par.length){ out.push('<p>' + par.map(blogInline).join('<br>') + '</p>'); par = []; } };
  var cierraLista = function(){ if(lista){ out.push('<' + lista.t + '>' + lista.items.map(function(i){ return '<li>' + blogInline(i) + '</li>'; }).join('') + '</' + lista.t + '>'); lista = null; } };
  var cierra = function(){ cierraPar(); cierraLista(); };
  for(var i = 0; i < lineas.length; i++){
    var l = lineas[i], tl = l.trim(), m;
    if(!tl){ cierra(); continue; }
    if((m = tl.match(/^(#{2,3})\s+(.+)$/))){ cierra(); out.push(m[1].length === 2 ? '<h2>' + blogInline(m[2]) + '</h2>' : '<h3>' + blogInline(m[2]) + '</h3>'); continue; }
    if(/^-{3,}$/.test(tl)){ cierra(); out.push('<hr>'); continue; }
    if((m = tl.match(/^!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/))){ cierra(); out.push('<figure class="blog-fig"><img src="' + blogEsc(m[2]) + '" alt="' + blogEsc(m[1]) + '" loading="lazy">' + (m[1] ? '<figcaption>' + blogInline(m[1]) + '</figcaption>' : '') + '</figure>'); continue; }
    if((m = tl.match(/^\[(?:video|vídeo|vídeo)\]\((https:\/\/[^\s)]+)\)$/i))){ cierra(); var vh = op.video ? op.video(m[1], '', op.titulo || 'Vídeo', op.etiquetaVideo || 'Vídeo', blogEsc) : ''; if(vh) out.push('<div class="blog-video">' + vh + '</div>'); continue; }
    if((m = tl.match(/^\[\[([^|\]]{1,80})\|(https:\/\/[^\]\s]{1,500})\]\]$/))){ cierra(); out.push('<p class="blog-boton"><a href="' + blogEsc(m[2]) + '" target="_blank" rel="noopener">' + blogEsc(m[1]) + ' →</a></p>'); continue; }
    if((m = tl.match(/^!!!\s*(.+)$/))){ cierra(); out.push('<div class="blog-caja">' + blogInline(m[1]) + '</div>'); continue; }
    if((m = tl.match(/^>\s?(.*)$/))){ cierra(); var q = [m[1]]; while(i + 1 < lineas.length && /^\s*>/.test(lineas[i + 1])){ i++; q.push(lineas[i].replace(/^\s*>\s?/, '')); } out.push('<blockquote>' + q.map(blogInline).join('<br>') + '</blockquote>'); continue; }
    if((m = tl.match(/^[-•*]\s+(.+)$/))){ cierraPar(); if(!lista || lista.t !== 'ul'){ cierraLista(); lista = { t: 'ul', items: [] }; } lista.items.push(m[1]); continue; }
    if((m = tl.match(/^\d+[.)]\s+(.+)$/))){ cierraPar(); if(!lista || lista.t !== 'ol'){ cierraLista(); lista = { t: 'ol', items: [] }; } lista.items.push(m[1]); continue; }
    cierraLista(); par.push(tl);
  }
  cierra();
  return out.join('\n');
}

// ← 01-intranet.js
function blogArticuloHtml(x, ca, op){
  op = op || {};
  var c = BLOG_COLORES[x.color] || BLOG_COLORES.azul;
  var tit = (ca && x.titulo_ca) || x.titulo || '', sub = (ca && x.subtitulo_ca) || x.subtitulo || '', ent = (ca && x.texto_ca) || x.texto || '';
  var cuerpo = (ca && x.cuerpo_ca) || x.cuerpo || '';
  var f = x.publicar_desde ? new Date(x.publicar_desde) : null;
  var fecha = f ? f.toLocaleDateString(op.locale || (ca ? 'ca-ES' : 'es-ES'), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  var min = blogLeerMin(cuerpo + ' ' + ent);
  var portada = x.video_url && op.video && !x.imagen_url ? '<div class="blog-portada blog-portada--video">' + op.video(x.video_url, '', tit, op.etiquetaVideo || 'Vídeo', blogEsc) + '</div>'
    : (x.imagen_url ? '<div class="blog-portada"><img src="' + blogEsc(x.imagen_url) + '" alt=""></div>' : '');
  return '<article class="blog-art" style="--b-a:' + c.a + ';--b-s:' + c.s + ';--b-t:' + c.t + '">' +
    '<header class="blog-cab">' + (x.categoria ? '<span class="blog-cat">' + blogEsc(x.categoria) + '</span>' : '') +
    '<h1>' + blogEsc(tit) + '</h1>' + (sub ? '<p class="blog-sub">' + blogInline(sub) + '</p>' : '') +
    '<p class="blog-meta">' + [x.autor_nombre ? blogEsc(x.autor_nombre) : 'Logos', fecha, min + ' min ' + (op.lectura || (ca ? 'de lectura' : 'de lectura'))].filter(Boolean).join(' · ') + '</p></header>' +
    portada +
    (ent ? '<p class="blog-entradilla">' + blogInline(ent).replace(/\n/g, '<br>') + '</p>' : '') +
    '<div class="blog-cuerpo">' + blogRender(cuerpo, { video: op.video, titulo: tit, etiquetaVideo: op.etiquetaVideo }) + '</div>' +
    (x.video_url && x.imagen_url && op.video ? '<div class="blog-video">' + op.video(x.video_url, x.imagen_url, tit, op.etiquetaVideo || 'Vídeo', blogEsc) + '</div>' : '') +
    (x.enlace ? '<p class="blog-boton"><a href="' + blogEsc(x.enlace) + '" target="_blank" rel="noopener">' + blogEsc(x.enlace_texto || (ca ? 'Més informació' : 'Más información')) + ' →</a></p>' : '') +
    '</article>';
}

// ← 01-intranet.js
function blogTarjetaHtml(x, ca, href, op){
  op = op || {};
  var c = BLOG_COLORES[x.color] || BLOG_COLORES.azul;
  var tit = (ca && x.titulo_ca) || x.titulo || '', sub = (ca && x.subtitulo_ca) || x.subtitulo || (ca && x.texto_ca) || x.texto || '';
  var f = x.publicar_desde ? new Date(x.publicar_desde).toLocaleDateString(op.locale || (ca ? 'ca-ES' : 'es-ES'), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  var img = x.imagen_url || ((typeof canalVid === 'function' && x.video_url && (canalVid(x.video_url) || {}).thumb) || '');
  return '<a class="blog-tarjeta" href="' + blogEsc(href) + '" style="--b-a:' + c.a + ';--b-s:' + c.s + '"' + (op.onclick ? ' onclick="' + op.onclick + '"' : '') + '>' +
    (img ? '<span class="blog-tarjeta__img" style="background-image:url(\'' + blogEsc(img) + '\')"></span>' : '<span class="blog-tarjeta__img blog-tarjeta__img--color"><span>📝</span></span>') +
    '<span class="blog-tarjeta__b">' + (x.categoria ? '<span class="blog-cat">' + blogEsc(x.categoria) + '</span>' : '<span class="blog-cat">Blog</span>') +
    '<strong>' + blogEsc(tit) + '</strong>' + (sub ? '<span class="blog-tarjeta__s">' + blogEsc(String(sub).slice(0, 160)) + (String(sub).length > 160 ? '…' : '') + '</span>' : '') +
    '<small>' + blogEsc(f) + (op.leer ? ' · ' + blogEsc(op.leer) + ' →' : '') + '</small></span></a>';
}

// ← 01-intranet.js
const CANAL_TIPOS = { noticia: ['📰', 'Noticia', 'Notícia'], articulo: ['✍️', 'Artículo del blog', 'Article del blog'], evento: ['📅', 'Evento', 'Esdeveniment'], anuncio: ['📢', 'Anuncio', 'Anunci'], convocatoria: ['📝', 'Convocatoria', 'Convocatòria'], publicidad: ['💼', 'Publicidad', 'Publicitat'] };

// ← 01-intranet.js
function canalVid(u){
  u = String(u || '').trim(); let m;
  if((m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i))) return { t: 'yt', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' };
  if((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i))) return { t: 'vimeo', src: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&dnt=1' };
  if(/^https:\/\/[^\s"'<>]+\.(mp4|webm|mov|m4v)(\?[^\s"'<>]*)?$/i.test(u)) return { t: 'mp4', src: u };
  return null;
}

// ← 01-intranet.js
function canalVidHtml(url, poster, nombre, etiqueta, esc){
  const v = canalVid(url); if(!v) return '';
  const p = poster || v.thumb || '';
  return '<div class="vid" data-src="' + esc(v.src) + '" data-t="' + v.t + '"><button type="button" class="vid-play" aria-label="' + esc(etiqueta + ': ' + nombre) + '"' + (p ? ' style="background-image:url(\'' + esc(p) + '\')"' : '') + '><span aria-hidden="true">▶</span></button></div>';
}

// ← 01-intranet.js
const CANAL_ESTILOS = { azul: ['#16325A', '#1F66C1', '#FFFFFF', '#F2BC2C', 'Azul Logos'], oro: ['#F2BC2C', '#FFE08A', '#16325A', '#16325A', 'Dorado'], verde: ['#14532D', '#2E8B57', '#FFFFFF', '#FDE68A', 'Verde'], coral: ['#9A3412', '#EA580C', '#FFFFFF', '#FFF4D6', 'Coral'], violeta: ['#3B0764', '#7C3AED', '#FFFFFF', '#FDE68A', 'Violeta'], noche: ['#0F172A', '#334155', '#FFFFFF', '#F2BC2C', 'Noche'] };

// ← 01-intranet.js
function canalAnuncioHtml(x, ca){
  if(x && !x.video_url && x.imagen_url && canalVid(x.imagen_url)) x = Object.assign({}, x, { video_url: x.imagen_url, imagen_url: null });
  const e = CANAL_ESTILOS[x.estilo] || CANAL_ESTILOS.azul, tit = ca && x.titulo_ca ? x.titulo_ca : x.titulo, tx = ca && x.texto_ca ? x.texto_ca : (x.texto || '');
  const et = `<span class="anu-et">${ca ? 'Publicitat' : 'Publicidad'} · ${escAttr(x.entidad || '')}</span>`;
  const cta = x.enlace ? `<span class="anu-cta" style="background:${e[3]};color:${e[0]};">${escAttr(x.enlace_texto || (ca ? 'Més informació' : 'Más información'))} →</span>` : '';
  if(x.video_url && canalVid(x.video_url)) return `<div class="anu anu-vid" style="background:linear-gradient(135deg,${e[0]},${e[1]});color:${e[2]};">${et}${canalVidHtml(x.video_url, x.imagen_url, tit, ca ? 'Veure el vídeo' : 'Ver el vídeo', escAttr)}<div class="anu-t"><strong>${escAttr(tit)}</strong>${tx ? `<p>${escAttr(tx.slice(0, 160))}</p>` : ''}${cta}</div></div>`;
  if(x.imagen_url && x.formato !== 'cuadrado') return `<div class="anu anu-img">${et}<img src="${escAttr(x.imagen_url)}" alt="${escAttr(tit)}"></div>`;
  return `<div class="anu anu-${x.formato === 'cuadrado' ? 'cua' : 'hor'}" style="background:linear-gradient(135deg,${e[0]},${e[1]});color:${e[2]};">${et}
    ${x.imagen_url ? `<img class="anu-foto" src="${escAttr(x.imagen_url)}" alt="">` : '<i class="anu-deco" aria-hidden="true"></i>'}
    <div class="anu-t"><strong>${escAttr(tit)}</strong>${tx ? `<p>${escAttr(tx.slice(0, 160))}</p>` : ''}${cta}</div></div>`;
}

// ← 01-intranet.js
function canalEstado(x){
  const hoy = isoLocal(), ahora = new Date().toISOString();
  if(x.estado === 'borrador') return ['borrador', acL('Borrador', 'Esborrany'), '#6B7280'];
  if(x.estado === 'retirado') return ['retirado', acL('Retirada', 'Retirada'), '#9CA3AF'];
  if(x.publicar_desde && x.publicar_desde > ahora) return ['prog', acL('Programada', 'Programada'), '#7C5CD6'];
  if((x.publicar_hasta && x.publicar_hasta <= ahora) || (x.fecha_evento && (x.fecha_fin || x.fecha_evento) < hoy)) return ['caducada', acL('Ya pasó', 'Ja ha passat'), '#9CA3AF'];
  return ['vivo', acL('Publicada', 'Publicada'), '#2E8B47'];
}

// ← 01-intranet.js
function canalFechaTxt(x){
  if(!x.fecha_evento) return '';
  const f = d => new Date(d + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return f(x.fecha_evento) + (x.fecha_fin && x.fecha_fin !== x.fecha_evento ? ' → ' + f(x.fecha_fin) : '') + (x.hora_inicio ? ' · ' + String(x.hora_inicio).slice(0, 5) + (x.hora_fin ? '–' + String(x.hora_fin).slice(0, 5) : '') : '');
}

// ← 01-intranet.js
async function renderCanal(){
  const c = document.getElementById('canal-content'); if(!c) return;
  c.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const { data, error } = await sb.from('canal_publicaciones').select('*').order('creado_en', { ascending: false }).limit(400);
  if(error){ c.innerHTML = `<div class="empty-note">${/canal_publicaciones|schema cache|does not exist/i.test(error.message || '') ? acL('El canal se activa con el SQL-65 en Supabase.', 'El canal s\'activa amb l\'SQL-65 a Supabase.') : escAttr(error.message)}</div>`; return; }
  const st = window.__canal; st.lista = (data || []).map(x => (!x.video_url && x.imagen_url && canalVid(x.imagen_url)) ? Object.assign(x, { video_url: x.imagen_url, imagen_url: null }) : x);
  st.sql87 = !(await sb.from('canal_publicaciones').select('ia_asistido').limit(1)).error;
  st.sql89 = !(await sb.from('canal_publicaciones').select('portadas').limit(1)).error;
  st.sqlAr = !(await sb.from('canal_publicaciones').select('titulo_ar').limit(1)).error;
  st.sqlBlogAnu = !(await sb.from('canal_publicaciones').select('en_blog').limit(1)).error;
  const hoy = isoLocal(), L = st.lista;
  const vivas = L.filter(x => canalEstado(x)[0] === 'vivo'), prox = L.filter(x => x.tipo === 'evento' && x.estado === 'publicado' && (x.fecha_fin || x.fecha_evento) >= hoy);
  const borr = L.filter(x => x.estado === 'borrador');
  c.innerHTML = `
    <div class="canal-hero">
      <div><h2>LOGOS 360</h2><p style="font-weight:800;color:var(--gold);margin:0 0 6px;">${acL('Centro Inteligente de Conocimiento y Acción Social', 'Centre Intel·ligent de Coneixement i Acció Social')}</p>
        <p>${acL('Lo que publiques aquí sale solo en la <strong>web logostgn.cat</strong> y en <strong>Logos Acompanya</strong>: noticias, eventos con su fecha en la agenda, anuncios y convocatorias.', 'El que publiquis aquí surt sol al <strong>web logostgn.cat</strong> i a <strong>Logos Acompanya</strong>: notícies, esdeveniments amb la data a l\'agenda, anuncis i convocatòries.')}</p></div>
      <button class="primary-btn" style="width:auto;margin:0;background:var(--gold);color:#16325A;" onclick="canalEditar()">➕ ${acL('Nueva publicación', 'Nova publicació')}</button>${IS_ADMIN ? `<button class="primary-btn" style="width:auto;margin:0;background:#fff;color:#16325A;" onclick="canalLoteAbrir()">⚡ ${acL('Generar varios', 'Generar-ne uns quants')}</button><button class="primary-btn" style="width:auto;margin:0;background:#fff;color:#16325A;" onclick="canalProgAbrir()">🗓️ ${acL('Programación semanal', 'Programació setmanal')}</button><button class="primary-btn" style="width:auto;margin:0;background:#fff;color:#16325A;" onclick="canalExcel()">📊 Excel</button>` : ''}
    </div>
    <div class="canal-kpis">
      <div><strong class="stat-num">${vivas.length}</strong><span>${acL('publicadas ahora', 'publicades ara')}</span></div>
      <div><strong class="stat-num">${prox.length}</strong><span>${acL('eventos próximos', 'esdeveniments propers')}</span></div>
      <div><strong class="stat-num">${borr.length}</strong><span>${acL('borradores', 'esborranys')}</span></div>
      <div><strong class="stat-num">${L.filter(canalPorRevisar).length}</strong><span>${acL('por revisar', 'per revisar')}</span></div>
    </div>
    <div class="canal-cols">
      <div>
        <div class="canal-filtros" role="tablist">${[['todas', acL('Todas', 'Totes')], ['vivo', acL('Publicadas', 'Publicades')], ['evento', acL('Agenda', 'Agenda')], ['articulo', acL('Blog', 'Blog')], ['publicidad', acL('Publicidad', 'Publicitat')], ['borrador', acL('Borradores', 'Esborranys')], ['revisar', '✨ ' + acL('Por revisar', 'Per revisar') + ' (' + L.filter(canalPorRevisar).length + ')'], ['retirado', acL('Retiradas y pasadas', 'Retirades i passades')]].map(([k, t]) => `<button role="tab" aria-selected="${st.filtro === k}" class="${st.filtro === k ? 'on' : ''}" onclick="window.__canal.filtro='${k}';canalPintarLista()">${t}</button>`).join('')}</div>
        <div id="canal-lista"></div>
      </div>
      <aside class="canal-cal-box"><h3>🗓️ ${acL('Calendario', 'Calendari')}</h3><div id="canal-cal"></div><p class="subtle" style="font-size:12px;margin:8px 0 0;"><span class="canal-ley"><i class="ev"></i> ${acL('evento', 'esdeveniment')} <i class="pu"></i> ${acL('artículo o publicación', 'article o publicació')}</span> ${acL('Toca un día para ver lo de ese día.', 'Toca un dia per veure el d\'aquell dia.')}</p></aside>
    </div>`;
  canalPintarLista(); canalPintarCal();
}

// ← 01-intranet.js
function canalPintarLista(){
  const st = window.__canal, host = document.getElementById('canal-lista'); if(!host) return;
  document.querySelectorAll('.canal-filtros button').forEach(b => { const on = b.getAttribute('onclick').includes(`'${st.filtro}'`); b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  const hoy = isoLocal();
  let L = st.lista.slice();
  if(st.filtro === 'vivo') L = L.filter(x => ['vivo', 'prog'].includes(canalEstado(x)[0]));
  else if(st.filtro === 'evento') L = L.filter(x => x.tipo === 'evento' && x.estado !== 'retirado' && (x.fecha_fin || x.fecha_evento) >= hoy).sort((a, b) => a.fecha_evento.localeCompare(b.fecha_evento));
  else if(st.filtro === 'borrador') L = L.filter(x => x.estado === 'borrador');
  else if(st.filtro === 'revisar') L = L.filter(canalPorRevisar);
  else if(st.filtro === 'publicidad') L = L.filter(x => x.tipo === 'publicidad');
  else if(st.filtro === 'articulo') L = L.filter(x => x.tipo === 'articulo');
  else if(st.filtro === 'retirado') L = L.filter(x => ['retirado', 'caducada'].includes(canalEstado(x)[0]));
  if(st.dia) L = L.filter(x => (x.fecha_evento && x.estado !== 'retirado' && x.fecha_evento <= st.dia && (x.fecha_fin || x.fecha_evento) >= st.dia) || canalDiaPub(x) === st.dia);
  const yo = String(CURRENT_USER.email || '').toLowerCase();
  host.innerHTML = (st.dia ? `<div class="canal-dia">📅 ${new Date(st.dia + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long', day: 'numeric', month: 'long' })} <button class="link-btn" onclick="window.__canal.dia=null;canalPintarLista();canalPintarCal()">✕ ${acL('Quitar filtro', 'Treure filtre')}</button></div>` : '')
    + (L.map(x => {
      const t = CANAL_TIPOS[x.tipo] || CANAL_TIPOS.noticia, e = canalEstado(x), mio = String(x.autor_email || '').toLowerCase() === yo, puede = IS_ADMIN || mio;
      return `<article class="canal-item">
        ${x.tipo === 'publicidad' ? `<div class="canal-anu-mini">${canalAnuncioHtml(x, LANG_I === 'ca')}</div>` : (x.imagen_url ? `<img src="${escAttr(x.imagen_url)}" alt="" loading="lazy">` : `<div class="canal-ic" aria-hidden="true">${t[0]}</div>`)}
        <div class="canal-x">
          <div class="canal-meta"><span class="canal-tipo t-${x.tipo}">${t[0]} ${acL(t[1], t[2])}</span><span class="canal-est" style="--c:${e[2]}">● ${e[1]}</span>${canalPorRevisar(x) ? `<span class="canal-dest" style="color:#B45309;">✨ ${acL('IA · por revisar', 'IA · per revisar')}</span>` : ''}${x.destacado ? `<span class="canal-dest">⭐ ${acL('Destacada', 'Destacada')}</span>` : ''}${x.video_url ? `<span class="canal-dest" style="color:#7C3AED;">🎬 ${acL('Con vídeo', 'Amb vídeo')}</span>` : ''}</div>
          <h4>${escAttr(LANG_I === 'ca' && x.titulo_ca ? x.titulo_ca : x.titulo)}</h4>
          ${x.fecha_evento ? `<p class="canal-cuando">🗓️ ${escAttr(canalFechaTxt(x))}${x.lugar ? ' · 📍 ' + escAttr(x.lugar) : ''}</p>` : ''}
          ${x.texto ? `<p class="canal-txt">${escAttr((LANG_I === 'ca' && x.texto_ca ? x.texto_ca : x.texto).slice(0, 220))}${(x.texto || '').length > 220 ? '…' : ''}</p>` : ''}
          ${x.tipo === 'publicidad' ? `<p class="canal-cuando">💼 ${escAttr(x.entidad || '')}${x.publicar_hasta ? ' · ' + acL('contrato hasta el', 'contracte fins al') + ' ' + new Date(x.publicar_hasta).toLocaleDateString(TI[LANG_I].localeFecha) : ''} · 👁️ ${(x.vistas || 0).toLocaleString('es-ES')} ${acL('vistas', 'vistes')} · 👆 ${(x.clics || 0).toLocaleString('es-ES')} ${acL('clics', 'clics')}</p>` : ''}
          <p class="canal-donde">${x.en_web ? '🌐 Web' : ''}${x.en_web && x.en_acompanya ? ' · ' : ''}${x.en_acompanya ? '📱 Logos Acompanya' : ''}${x.en_blog ? ' · 📝 Blog' : ''}${!x.en_web && !x.en_acompanya ? acL('No sale en ningún sitio', 'No surt enlloc') : ''} · ${acL('por', 'per')} ${escAttr(x.autor_nombre || x.autor_email || '—')}</p>
          ${puede ? `<div class="canal-acc">
            <button class="link-btn" onclick="canalEditar('${x.id}')">✏️ ${acL('Editar', 'Editar')}</button>
            <button class="link-btn" onclick="canalEditar('${x.id}', true)">📄 ${acL('Duplicar', 'Duplicar')}</button>
            ${x.estado === 'publicado' ? `<button class="link-btn" onclick="canalCambiarEstado('${x.id}','retirado')">🙈 ${acL('Retirar', 'Retirar')}</button>` : (canalPorRevisar(x) ? `<button class="link-btn" onclick="canalEditar('${x.id}')">✅ ${acL('Revisar y publicar', 'Revisar i publicar')}</button>` : `<button class="link-btn" onclick="canalCambiarEstado('${x.id}','publicado')">🚀 ${acL('Publicar', 'Publicar')}</button>`)}
            <button class="link-btn" style="color:var(--alert);" onclick="canalBorrar('${x.id}')">🗑️ ${acL('Borrar', 'Esborrar')}</button>
          </div>` : ''}
        </div></article>`; }).join('') || `<div class="empty-note">${acL('No hay publicaciones aquí todavía.', 'Encara no hi ha publicacions aquí.')}</div>`);
}

// ← 01-intranet.js
function canalDiaPub(x){
  if(!x || x.fecha_evento || x.estado === 'borrador' || x.estado === 'retirado') return null;
  const f = x.publicar_desde || x.publicado_en || x.creado_en; if(!f) return null;
  const d = new Date(f); return isNaN(d) ? String(f).slice(0, 10) : isoLocal(d);
}

// ← 01-intranet.js
function canalPintarCal(){
  const st = window.__canal, host = document.getElementById('canal-cal'); if(!host) return;
  const base = st.mes ? new Date(st.mes + '-01T00:00:00') : new Date(); base.setDate(1);
  const y = base.getFullYear(), m = base.getMonth(), hoy = isoLocal();
  const ev = st.lista.filter(x => x.fecha_evento && x.estado !== 'retirado');
  const dias = new Date(y, m + 1, 0).getDate(), ini = (new Date(y, m, 1).getDay() + 6) % 7;
  const iso = d => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const nom = base.toLocaleDateString(TI[LANG_I].localeFecha, { month: 'long', year: 'numeric' });
  const mov = k => { const d = new Date(y, m + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  let celdas = ''; for(let i = 0; i < ini; i++) celdas += '<span></span>';
  for(let d = 1; d <= dias; d++){
    const f = iso(d), nEv = ev.filter(x => x.fecha_evento <= f && (x.fecha_fin || x.fecha_evento) >= f), nPub = st.lista.filter(x => canalDiaPub(x) === f), n = nEv.concat(nPub);
    celdas += n.length ? `<button class="${f === hoy ? 'hoy ' : ''}con${nEv.length ? '' : ' solo-pub'}${st.dia === f ? ' sel' : ''}" title="${escAttr(n.map(x => x.titulo).join(' · '))}" aria-label="${d}: ${escAttr(n.map(x => x.titulo).join(', '))}" onclick="window.__canal.dia='${f}';window.__canal.filtro='todas';canalPintarLista();canalPintarCal()">${d}<i></i></button>` : `<span class="${f === hoy ? 'hoy' : ''}">${d}</span>`;
  }
  const sem = LANG_I === 'ca' ? ['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg'] : ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];
  host.innerHTML = `<div class="canal-cal-h"><button class="link-btn" aria-label="${acL('Mes anterior', 'Mes anterior')}" onclick="window.__canal.mes='${mov(-1)}';canalPintarCal()">‹</button><strong>${escAttr(contaMayus(nom))}</strong><button class="link-btn" aria-label="${acL('Mes siguiente', 'Mes següent')}" onclick="window.__canal.mes='${mov(1)}';canalPintarCal()">›</button></div>
    <div class="canal-cal-g">${sem.map(x => `<b>${x}</b>`).join('')}${celdas}</div>`;
}

// ← 01-intranet.js
function canalEditar(id, duplicar){
  const x0 = id ? (window.__canal.lista.find(x => x.id === id) || {}) : {};
  const x = duplicar ? Object.assign({}, x0, { id: null, estado: 'borrador', titulo: x0.titulo, revisado_en: null, revisado_por: null }) : x0;
  const v = k => escAttr(x[k] == null ? '' : String(x[k]));
  const dt = k => { if(!x[k]) return ''; const d = new Date(x[k]); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  document.getElementById('canal-ov')?.remove();
  window.__canalIA = { credito: '', fuentes: Array.isArray(x.fuentes) ? x.fuentes.slice() : [], asistido: !!x.ia_asistido, portadas: x.portadas || {}, cats: Object.assign({}, x.categorias || {}) };
  document.body.insertAdjacentHTML('beforeend', `<div class="canal-ov" id="canal-ov" onclick="if(event.target===this)this.remove()">
    <form class="canal-form" onsubmit="event.preventDefault();canalGuardar('${x.id || ''}', 'publicado')">
      <div class="canal-form-h"><h3>${x.id ? '✏️ ' + acL('Editar publicación', 'Editar publicació') : '➕ ' + acL('Nueva publicación', 'Nova publicació')}</h3><button type="button" class="link-btn" aria-label="${acL('Cerrar', 'Tancar')}" onclick="document.getElementById('canal-ov').remove()">✕</button></div>
      <div class="canal-tipos">${Object.entries(CANAL_TIPOS).map(([k, t]) => `<label><input type="radio" name="cf-tipo" value="${k}" ${(x.tipo || 'noticia') === k ? 'checked' : ''} onchange="canalFormTipo()"><span>${t[0]} ${acL(t[1], t[2])}</span></label>`).join('')}</div>
      ${canalIaPanelHtml()}
      <div class="field"><label>${acL('Título (castellano)', 'Títol (castellà)')} *</label><input id="cf-titulo" required minlength="3" maxlength="160" value="${v('titulo')}" oninput="canalPrevia()"></div>
      <div class="field"><label>${acL('Título en catalán (opcional; si no, sale el castellano)', 'Títol en català (opcional; si no, surt el castellà)')}</label><input id="cf-titulo-ca" maxlength="160" value="${v('titulo_ca')}"></div>
      <div class="field"><label>${acL('Texto (castellano)', 'Text (castellà)')}</label><textarea id="cf-texto" rows="4" maxlength="5000" oninput="canalPrevia()">${v('texto')}</textarea></div>
      <div class="field"><label>${acL('Texto en catalán (opcional)', 'Text en català (opcional)')}</label><textarea id="cf-texto-ca" rows="3" maxlength="5000">${v('texto_ca')}</textarea></div>
      <fieldset class="canal-ev" id="cf-ev"><legend>🗓️ ${acL('Fecha del evento (sale en la agenda y el calendario)', 'Data de l\'esdeveniment (surt a l\'agenda i al calendari)')}</legend>
        <div class="canal-fila"><label>${acL('Día', 'Dia')}<input type="date" id="cf-fecha" value="${v('fecha_evento')}" oninput="canalPrevia()"></label><label>${acL('Hasta (si dura varios días)', 'Fins a (si dura uns quants dies)')}<input type="date" id="cf-fecha-fin" value="${v('fecha_fin')}"></label></div>
        <div class="canal-fila"><label>${acL('Hora inicio', 'Hora inici')}<input type="time" id="cf-hi" value="${x.hora_inicio ? String(x.hora_inicio).slice(0, 5) : ''}"></label><label>${acL('Hora fin', 'Hora final')}<input type="time" id="cf-hf" value="${x.hora_fin ? String(x.hora_fin).slice(0, 5) : ''}"></label></div>
        <label>${acL('Lugar', 'Lloc')}<input id="cf-lugar" maxlength="200" value="${v('lugar')}" placeholder="${acL('Ej.: Sede de Logos, C/ … Tarragona', 'Ex.: Seu de Logos, C/ … Tarragona')}"></label>
      </fieldset>
      <fieldset class="canal-ev canal-pub" id="cf-pub"><legend>💼 ${acL('Publicidad de una entidad con contrato', 'Publicitat d\'una entitat amb contracte')}</legend>
        <label>${acL('Entidad anunciante', 'Entitat anunciant')} *<input id="cf-entidad" maxlength="120" value="${v('entidad')}" oninput="canalPrevia()" placeholder="${acL('Ej.: Fundació …', 'Ex.: Fundació …')}"></label>
        <div class="canal-fila" style="margin-top:8px;"><label>${acL('Formato', 'Format')}<select id="cf-formato" onchange="canalPrevia()"><option value="horizontal"${x.formato !== 'cuadrado' ? ' selected' : ''}>${acL('Banner ancho', 'Bàner ample')}</option><option value="cuadrado"${x.formato === 'cuadrado' ? ' selected' : ''}>${acL('Tarjeta con foto al lado', 'Targeta amb foto al costat')}</option></select></label>
          <div class="cf-lab" role="radiogroup" aria-label="${acL('Diseño', 'Disseny')}">${acL('Diseño (si no hay imagen, o de fondo)', 'Disseny (si no hi ha imatge, o de fons)')}<span class="canal-estilos">${Object.entries(CANAL_ESTILOS).map(([k, e]) => `<label title="${e[4]}"><input type="radio" name="cf-estilo" value="${k}" ${(x.estilo || 'azul') === k ? 'checked' : ''} onchange="canalPrevia()"><span style="background:linear-gradient(135deg,${e[0]},${e[1]});"></span><i class="sr-only">${e[4]}</i></label>`).join('')}</span></div></div>
        <p class="subtle" style="font-size:12px;margin:6px 0 0;">${acL('Si la entidad os da su anuncio ya diseñado, súbelo como imagen (mejor ancho, 1600×500). Si no, escribe el título, el texto y el botón y la app lo diseña con estos colores. Siempre sale la etiqueta «Publicidad». En «Quitar el» pon el fin del contrato.', 'Si l\'entitat us dona l\'anunci ja dissenyat, puja\'l com a imatge (millor ample, 1600×500). Si no, escriu el títol, el text i el botó i l\'app el dissenya amb aquests colors. Sempre surt l\'etiqueta «Publicitat». A «Treure el» posa el final del contracte.')}</p>
      </fieldset>
      <fieldset class="canal-ev" id="cf-blog"><legend>✍️ ${acL('Artículo del blog (sale en la página «Blog» de la web y en Logos Acompanya)', 'Article del blog (surt a la pàgina «Blog» del web i a Logos Acompanya)')}</legend>
        <div class="field"><label>${acL('Subtítulo (castellano)', 'Subtítol (castellà)')}</label><input id="cf-sub" maxlength="300" value="${v('subtitulo')}" oninput="canalPrevia()" placeholder="${acL('Una frase que explique de qué va', 'Una frase que expliqui de què va')}"></div>
        <div class="field"><label>${acL('Subtítulo en catalán (opcional)', 'Subtítol en català (opcional)')}</label><input id="cf-sub-ca" maxlength="300" value="${v('subtitulo_ca')}"></div>
        <div class="canal-fila"><label>${acL('Categoría', 'Categoria')}<input id="cf-cat" maxlength="60" list="cf-cats" value="${v('categoria')}" oninput="canalPrevia()" placeholder="${acL('Ej.: Formación', 'Ex.: Formació')}"></label>
          <datalist id="cf-cats">${['Salut i benestar', 'Nutrició', 'Esport', 'Cures i acompanyament', 'Serveis socials', 'Psicologia positiva', 'Salud y bienestar', 'Nutrición', 'Deporte', 'Cuidados y acompañamiento', 'Servicios sociales', 'Formació', 'Ocupació', 'Bretxa digital', 'Català', 'Històries', 'Projectes', 'Comunitat', 'Formación', 'Empleo', 'Historias', 'Proyectos', 'Comunidad'].map(c => `<option value="${c}">`).join('')}</datalist>
          <div class="cf-lab">${acL('Color del artículo', 'Color de l\'article')}<span class="cf-colores">${Object.entries(BLOG_COLORES).map(([k, c]) => `<label><input type="radio" name="cf-color" value="${k}" ${(x.color || 'azul') === k ? 'checked' : ''} onchange="canalPrevia()"><i style="background:${c.a}"></i>${k.charAt(0).toUpperCase() + k.slice(1)}</label>`).join('')}</span></div></div>
        <div class="field" style="margin-top:10px;"><label>${acL('Cuerpo del artículo (castellano)', 'Cos de l\'article (castellà)')}</label>
          ${blogBarraHtml('cf-cuerpo')}
          <textarea id="cf-cuerpo" class="cf-cuerpo" maxlength="60000" onfocus="window.__blogTA=this.id" oninput="canalPrevia()" placeholder="${acL('Escribe aquí el artículo. Deja una línea en blanco entre párrafos. Usa los botones de arriba para subtítulos, imágenes, vídeos, citas, cajas de color y botones.', 'Escriu aquí l\'article. Deixa una línia en blanc entre paràgrafs. Fes servir els botons de dalt per a subtítols, imatges, vídeos, cites, caixes de color i botons.')}">${v('cuerpo')}</textarea></div>
        <details class="field"><summary style="cursor:pointer;font-weight:700;">${acL('Cuerpo en catalán (opcional; si no, sale el castellano)', 'Cos en català (opcional; si no, surt el castellà)')}</summary>
          ${blogBarraHtml('cf-cuerpo-ca')}
          <textarea id="cf-cuerpo-ca" class="cf-cuerpo" maxlength="60000" onfocus="window.__blogTA=this.id">${v('cuerpo_ca')}</textarea></details>
        <input type="file" id="cf-blog-img" accept="image/*" style="display:none" onchange="blogSubirImgCuerpo(this)">
        <input type="file" id="cf-blog-vid" accept="video/mp4,video/webm,video/quicktime" style="display:none" onchange="blogSubirVidCuerpo(this)">
        <p style="margin:8px 0 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap;"><button type="button" class="primary-btn" style="width:auto;margin:0;background:#16325A;" onclick="blogVerPrevia()">👁️ ${acL('Ver el artículo completo', 'Veure l\'article complet')}</button><span class="subtle" id="cf-blog-est" style="font-size:12px;"></span></p>
        <p class="subtle" style="font-size:12px;margin:6px 0 0;">${acL('La «Imagen» de abajo es la portada. El «Texto» de arriba es la entradilla (el resumen que sale en la lista).', 'La «Imatge» de sota és la portada. El «Text» de dalt és l\'entradeta (el resum que surt a la llista).')}</p>
      </fieldset>
      <div class="field"><label>${acL('Imagen (opcional)', 'Imatge (opcional)')}</label>
        <div class="canal-img"><input type="file" id="cf-img-f" accept="image/*" onchange="canalSubirImagen(this)"><input id="cf-img" type="url" placeholder="https://…" value="${v('imagen_url')}" oninput="canalImgOVideo(this)"><span id="cf-img-est" class="subtle" style="font-size:12px;"></span></div>
        <div class="ed-acc" id="cf-portada" style="margin-top:8px;"><button type="button" class="link-btn" style="font-weight:800;" onclick="canalPortadaGenerar()">🎨 ${acL('Generar portada automática', 'Generar portada automàtica')}</button>
          <label style="font-size:12.5px;">${acL('Idioma del título', 'Idioma del títol')} <select id="cf-portada-l" aria-label="${acL('Idioma del título en la portada', 'Idioma del títol a la portada')}" onchange="canalPortadaSiAuto()"><option value="ca" selected>Català</option><option value="es">Castellano</option><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label></div>
        <button type="button" class="link-btn" style="font-weight:800;margin-top:6px;" onclick="canalBancoAbrir()">📷 ${acL('Elegir foto del banco', 'Triar foto del banc')}</button>
        <div id="cf-banco" style="display:none;"></div>
        <img id="cf-portada-img" alt="${acL('Vista previa de la imagen', 'Vista prèvia de la imatge')}" style="display:none;width:100%;max-width:420px;aspect-ratio:16/9;object-fit:cover;border-radius:12px;margin-top:8px;"></div>
      <div class="field"><label>🎬 ${acL('Vídeo (opcional): enlace de YouTube o Vimeo, o sube un vídeo corto', 'Vídeo (opcional): enllaç de YouTube o Vimeo, o puja un vídeo curt')}</label>
        <div class="canal-img"><input id="cf-video" type="url" placeholder="https://www.youtube.com/watch?v=…" value="${v('video_url')}" oninput="canalPrevia()"><input type="file" id="cf-video-f" accept="video/mp4,video/webm,video/quicktime" onchange="canalSubirVideo(this)"><span id="cf-video-est" class="subtle" style="font-size:12px;">${acL('Mejor YouTube o Vimeo (no ocupa espacio). Si lo subes: MP4, máximo 50 MB. La imagen de arriba se usa como portada del vídeo.', 'Millor YouTube o Vimeo (no ocupa espai). Si el puges: MP4, màxim 50 MB. La imatge de dalt es fa servir com a portada del vídeo.')}</span></div></div>
      <div class="canal-fila"><label>${acL('Enlace (opcional)', 'Enllaç (opcional)')}<input id="cf-enlace" type="url" placeholder="https://…" value="${v('enlace')}"></label><label>${acL('Texto del botón', 'Text del botó')}<input id="cf-enlace-t" maxlength="60" placeholder="${acL('Inscríbete', 'Inscriu-t\'hi')}" value="${v('enlace_texto')}"></label></div>
      <div class="canal-checks">
        <label><input type="checkbox" id="cf-web" ${x.en_web === false ? '' : 'checked'}> 🌐 ${acL('Web logostgn.cat', 'Web logostgn.cat')}</label>
        <label><input type="checkbox" id="cf-acomp" ${x.en_acompanya === false ? '' : 'checked'}> 📱 Logos Acompanya</label>
 ${window.__canal.sqlBlogAnu ? `<label id="cf-enblog-l"><input type="checkbox" id="cf-enblog" ${(x.id ? x.en_blog : true) ? 'checked' : ''}> 📝 ${acL('También dentro del blog', 'També dins del blog')}</label>` : ''}
        <label><input type="checkbox" id="cf-dest" ${x.destacado ? 'checked' : ''}> ⭐ ${acL('Destacada (sale la primera)', 'Destacada (surt la primera)')}</label>
      </div>
      <div class="canal-fila"><label>${acL('Publicar desde', 'Publicar des de')}<input type="datetime-local" id="cf-desde" value="${dt('publicar_desde')}"></label><label>${acL('Quitar el (opcional)', 'Treure el (opcional)')}<input type="datetime-local" id="cf-hasta" value="${dt('publicar_hasta')}"></label></div>
      <div class="canal-previa-box"><span class="subtle" style="font-size:12px;">${acL('Así se verá', 'Així es veurà')}:</span><div id="cf-previa"></div></div>
      ${canalIdiomasHtml(x)}
      <div class="ed-rev" id="cf-rev-box" style="display:none"><label><input type="checkbox" id="cf-rev"> <span>${acL('He leído todo el contenido y sus traducciones, y he comprobado los datos, plazos y fuentes. Me hago responsable de esta revisión.', 'He llegit tot el contingut i les traduccions, i he comprovat les dades, terminis i fonts. Em faig responsable d\'aquesta revisió.')}</span></label><div id="cf-fuentes"></div></div>
      <div id="cf-err"></div>
      <div class="canal-form-pie">
        <button type="button" class="link-btn" onclick="canalGuardar('${x.id || ''}', 'borrador')">💾 ${acL('Guardar como borrador', 'Desar com a esborrany')}</button>
        <button type="submit" class="primary-btn" style="width:auto;margin:0;">🚀 ${acL('Publicar', 'Publicar')}</button>
      </div>
    </form></div>`);
  canalFormTipo(); canalPrevia(); canalIaPintar();
  setTimeout(() => document.getElementById('cf-titulo')?.focus(), 30);
}

// ← 01-intranet.js
function canalPorRevisar(x){ return !!x.ia_asistido && !x.revisado_en && x.estado === 'borrador'; }

// ← 01-intranet.js
function canalIaPanelHtml(){
  if(!window.__canal.sql87) return `<div class="info-box info-box-gold" style="margin-bottom:12px;">${acL('Para usar el asistente editorial falta ejecutar en Supabase el SQL-87.', 'Per fer servir l\'assistent editorial cal executar a Supabase l\'SQL-87.')}</div>`;
  return `<fieldset class="ed-ia" id="cf-ia"><legend>✨ ${acL('Asistente editorial', 'Assistent editorial')}</legend>
    <div id="cf-ia-red">
      <label>${acL('¿Sobre qué quieres publicar?', 'Sobre què vols publicar?')}<textarea id="cf-ia-tema" rows="2" maxlength="1500" placeholder="${acL('Ej.: Cómo cuidar la alimentación de una persona mayor en casa', 'Ex.: Com cuidar l\'alimentació d\'una persona gran a casa')}"></textarea></label>
      <label>${acL('¿De dónde sale la información?', 'D\'on surt la informació?')}<select id="cf-ia-modo"><option value="web">${acL('Investigar en internet', 'Investigar a internet')}</option><option value="texto">${acL('Solo el texto que pego abajo (resumir una fuente)', 'Només el text que enganxo a sota (resumir una font)')}</option></select></label>
      <label>${acL('Material o enlaces de Logos (opcional)', 'Material o enllaços de Logos (opcional)')}<textarea id="cf-ia-notas" rows="3" maxlength="30000"></textarea></label>
    </div>
    <div class="ed-acc"><button type="button" class="primary-btn" id="cf-ia-b1" style="width:auto;margin:0;background:#16325A;" onclick="canalIaRedactar()">✨ ${acL('Preparar borrador', 'Preparar esborrany')}</button>
      <button type="button" class="primary-btn" id="cf-ia-b2" style="width:auto;margin:0;background:var(--gold);color:#16325A;" onclick="canalIaTraducir()">🌍 ${acL('Traducir a catalán, francés, inglés y árabe', 'Traduir a català, francès, anglès i àrab')}</button>
      <span class="ed-est" id="cf-ia-est" role="status"></span></div>
    <p class="ed-aviso">${acL('No escribas datos de personas atendidas: el texto se envía a un servicio de IA. Nada se publica sin revisión.', 'No escriguis dades de persones ateses: el text s\'envia a un servei d\'IA. Res es publica sense revisió.')}</p>
  </fieldset>`;
}

// ← 01-intranet.js
function canalIdiomasHtml(x){
  const v = k => escAttr(x[k] == null ? '' : String(x[k]));
  const b = (c, n) => `<h5>${n}</h5>
    <div class="ed-c"><input id="cf-titulo-${c}" maxlength="160" aria-label="${acL('Título', 'Títol')} ${n}" placeholder="${acL('Título', 'Títol')}" value="${v('titulo_' + c)}"></div>
    <div class="ed-c ed-art"><input id="cf-sub-${c}" maxlength="300" aria-label="${acL('Subtítulo', 'Subtítol')} ${n}" placeholder="${acL('Subtítulo', 'Subtítol')}" value="${v('subtitulo_' + c)}"></div>
    <div class="ed-c"><textarea id="cf-texto-${c}" rows="2" maxlength="5000" aria-label="${acL('Texto', 'Text')} ${n}" placeholder="${acL('Texto', 'Text')}">${v('texto_' + c)}</textarea></div>
    <div class="ed-c ed-art"><textarea id="cf-cuerpo-${c}" rows="5" maxlength="60000" aria-label="${acL('Cuerpo', 'Cos')} ${n}" placeholder="${acL('Cuerpo del artículo', 'Cos de l\'article')}">${v('cuerpo_' + c)}</textarea></div>`;
  if(!window.__canal.sql87) return '';
  return `<details class="ed-idiomas" id="cf-idiomas"><summary>🌍 ${acL('Francés, inglés y árabe (se guardan y se revisan aquí)', 'Francès, anglès i àrab (es desen i es revisen aquí)')}</summary>${b('fr', 'Français')}${b('en', 'English')}${window.__canal.sqlAr ? '<div dir="rtl">' + b('ar', 'العربية') + '</div>' : ''}</details>`;
}

// ← 01-intranet.js
function canalIaPintar(){
  const st = window.__canalIA || { fuentes: [], asistido: false }, box = document.getElementById('cf-rev-box'), h = document.getElementById('cf-fuentes');
  if(!box || !h) return;
  box.style.display = st.asistido ? '' : 'none';
  h.innerHTML = st.fuentes.length ? `<ul class="ed-fuentes">${st.fuentes.map((f, i) => `<li><a href="${escAttr(f.url)}" target="_blank" rel="noopener">${escAttr(f.titulo || f.url)}</a><button type="button" class="link-btn" aria-label="${acL('Quitar fuente', 'Treure font')}" onclick="window.__canalIA.fuentes.splice(${i},1);canalIaPintar()">✕</button></li>`).join('')}</ul>` : `<p class="ed-aviso">${acL('Este contenido no tiene fuentes guardadas: compruébalo con especial cuidado.', 'Aquest contingut no té fonts desades: comprova\'l amb especial cura.')}</p>`;
}

// ← 01-intranet.js
const CANAL_TIPO_L = { fr: { noticia: 'Actualité', articulo: 'Article', evento: 'Événement', anuncio: 'Annonce', convocatoria: 'Appel' }, en: { noticia: 'News', articulo: 'Article', evento: 'Event', anuncio: 'Notice', convocatoria: 'Call' }, ar: { noticia: 'خبر', articulo: 'مقال', evento: 'فعالية', anuncio: 'إعلان', convocatoria: 'دعوة' } };

// ← 01-intranet.js
function canalPortadaDatos(lang){
  const g = k => ((document.getElementById(k) || {}).value || '').trim();
  const l = lang || g('cf-portada-l') || 'ca', tipo = (document.querySelector('input[name=cf-tipo]:checked') || {}).value || 'noticia', t = CANAL_TIPOS[tipo] || CANAL_TIPOS.noticia;
  const cats = (window.__canalIA && window.__canalIA.cats) || {};
  return { titulo: (l !== 'es' && g('cf-titulo-' + l)) || g('cf-titulo'), categoria: (l !== 'es' && cats[l]) || (tipo === 'articulo' ? g('cf-cat') : '') || (CANAL_TIPO_L[l] && CANAL_TIPO_L[l][tipo]) || (l === 'ca' ? t[2] : t[1]), color: (document.querySelector('input[name=cf-color]:checked') || {}).value || 'azul' };
}

// ← 01-intranet.js
async function canalPortadaDibujar(d){
  const W = 1600, H = 900, M = 110, c = BLOG_COLORES[d.color] || BLOG_COLORES.azul, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), F = 'Figtree, "Segoe UI", Arial, sans-serif';
  try { await Promise.all([document.fonts.load('800 80px Figtree'), document.fonts.load('700 34px Figtree')]); } catch(_){}
  let gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, c.t); gr.addColorStop(.62, c.t); gr.addColorStop(1, c.a); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.globalAlpha = .16; x.fillStyle = c.s; x.beginPath(); x.arc(W - 90, 130, 330, 0, 7); x.fill();
  x.globalAlpha = .10; x.beginPath(); x.arc(W - 330, H + 40, 300, 0, 7); x.fill();
  x.globalAlpha = .20; x.fillStyle = '#F2BC2C'; x.font = '800 430px Georgia, serif'; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillText('λ', W - 95, 500);
  x.globalAlpha = 1; x.textAlign = 'left'; x.fillStyle = '#F2BC2C'; x.fillRect(M, 118, 12, 56);
  const rtlP = /[\u0600-\u06FF]/.test(String(d.titulo || '')); try { x.direction = rtlP ? 'rtl' : 'ltr'; } catch(_){}
  const cat = String(d.categoria || '').toUpperCase().slice(0, 42); x.font = '800 38px ' + F; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF'; x.fillText(cat, M + 34, 148);
  const texto = String(d.titulo || ''), ancho = W - 2 * M - 110, partir = fs => { x.font = '800 ' + fs + 'px ' + F; const li = []; let a = ''; texto.split(/\s+/).filter(Boolean).forEach(p => { const n = a ? a + ' ' + p : p; if(x.measureText(n).width > ancho && a){ li.push(a); a = p; } else a = n; }); if(a) li.push(a); return li; };
  let fs = 104, li = partir(fs); while((li.length > 4 || li.some(l => x.measureText(l).width > ancho)) && fs > 50){ fs -= 4; li = partir(fs); }
  if(li.length > 5){ li = li.slice(0, 5); li[4] = li[4].replace(/\s*\S*$/, '') + '…'; }
  const lh = Math.round(fs * 1.14), y0 = 450 - (li.length - 1) * lh / 2; x.fillStyle = '#FFFFFF'; x.textBaseline = 'middle'; li.forEach((l, i) => x.fillText(l, M, y0 + i * lh));
  try { x.direction = 'ltr'; } catch(_){}
  x.fillStyle = '#F2BC2C'; x.font = '800 40px ' + F; x.textBaseline = 'alphabetic'; x.fillText('LOGOS 360', M, H - 92); const w = x.measureText('LOGOS 360').width;
  x.fillStyle = 'rgba(255,255,255,.86)'; x.font = '600 32px ' + F; x.fillText('Associació Logos · Tarragona', M + w + 34, H - 92);
  return cv.toDataURL('image/jpeg', .9);
}

// ← 01-intranet.js
async function canalPortadaGenerar(){
  const d = canalPortadaDatos(), est = document.getElementById('cf-img-est'), inp = document.getElementById('cf-img');
  if(d.titulo.length < 3){ est.textContent = '⚠️ ' + acL('Escribe primero el título.', 'Escriu primer el títol.'); return; }
  est.textContent = '⏳ ' + acL('Generando la portada…', 'Generant la portada…');
  try { inp.value = await canalPortadaDibujar(d); inp.style.color = 'transparent'; }
  catch(e){ est.textContent = '⚠️ ' + acL('No se ha podido generar la portada: ', 'No s\'ha pogut generar la portada: ') + (e.message || e); return; }
  est.textContent = '✅ ' + acL('Portada generada: se guarda al guardar o publicar.', 'Portada generada: es desa en desar o publicar.'); canalPrevia();
}

// ← 01-intranet.js
function canalPortadaSiAuto(){ const v = (document.getElementById('cf-img') || {}).value || ''; if(!v || v.startsWith('data:image/')) return canalPortadaGenerar(); }

// ← 01-intranet.js
async function canalPortadaSubir(dataUrl){
  const bin = atob(dataUrl.split(',')[1]), bytes = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: 'image/jpeg' }), ruta = `${new Date().getFullYear()}/portada-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('canal').upload(ruta, blob, { contentType: 'image/jpeg', upsert: false });
  if(error) throw error;
  return sb.storage.from('canal').getPublicUrl(ruta).data.publicUrl;
}

// ← 01-intranet.js
function canalExcel(){
  const f = d => d ? new Date(d).toLocaleString('es-ES') : '';
  const cab = ['Creado', 'Tipo', 'Estado', 'Título', 'Títol (català)', 'Title (English)', 'Titre (français)', 'Categoría', 'Autoría', 'Preparado con IA', 'Revisado por', 'Revisado el', 'Publicar desde', 'Publicar hasta', 'Web', 'Logos Acompanya', 'Enlace en la web', 'Imagen', 'Fuentes'];
  const filas = window.__canal.lista.map(x => [f(x.creado_en), (CANAL_TIPOS[x.tipo] || [])[1] || x.tipo, canalPorRevisar(x) ? 'Por revisar' : canalEstado(x)[1], x.titulo || '', x.titulo_ca || '', x.titulo_en || '', x.titulo_fr || '', x.categoria || '', x.autor_nombre || x.autor_email || '', x.ia_asistido ? 'Sí' : 'No', x.revisado_por || '', f(x.revisado_en), f(x.publicar_desde), f(x.publicar_hasta), x.en_web ? 'Sí' : 'No', x.en_acompanya ? 'Sí' : 'No', x.tipo === 'articulo' && x.estado === 'publicado' ? 'https://logostgn.cat/blog.html?a=' + x.id : '', x.imagen_url || '', (Array.isArray(x.fuentes) ? x.fuentes : []).map(y => y.url).join(' | ')]);
  descargarXLSX(cab, filas, 'LOGOS360-publicaciones-' + isoLocal() + '.xlsx', 'Publicaciones');
}

// ← 01-intranet.js
async function canalProgAbrir(){
  const { data, error } = await sb.rpc('editorial_config_get');
  if(error){ alert(/editorial_config|does not exist|schema cache/i.test(error.message || '') ? acL('Falta ejecutar en Supabase el SQL-90.', 'Cal executar a Supabase l\'SQL-90.') : error.message); return; }
  const c = (data && data[0]) || { activo: false, por_semana: 3, temas: '' };
  document.getElementById('canal-prog')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="canal-ov" id="canal-prog"><div class="canal-form">
    <div class="canal-form-h"><h3>🗓️ ${acL('Programación semanal', 'Programació setmanal')}</h3><button type="button" class="link-btn" aria-label="${acL('Cerrar', 'Tancar')}" onclick="document.getElementById('canal-prog').remove()">✕</button></div>
    <p class="subtle" style="font-size:13px;margin:0 0 10px;">${acL('Cada lunes por la mañana se preparan los artículos y quedan en «Por revisar». Ninguno se publica sin vuestra revisión.', 'Cada dilluns al matí es preparen els articles i queden a «Per revisar». Cap no es publica sense la vostra revisió.')}</p>
    <div class="canal-checks"><label><input type="checkbox" id="pr-on" ${c.activo ? 'checked' : ''}> ${acL('Activar la preparación semanal', 'Activar la preparació setmanal')}</label></div>
    <div class="field"><label>${acL('Artículos por semana', 'Articles per setmana')}</label><select id="pr-n">${[1, 2, 3, 4, 5, 8, 10].map(n => `<option ${n === c.por_semana ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="field"><label>${acL('Temas, uno por línea (opcional; si lo dejas vacío, rotan los temas de Logos)', 'Temes, un per línia (opcional; si ho deixes buit, roten els temes de Logos)')}</label><textarea id="pr-t" rows="5" maxlength="3000" style="width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #CBD5E1;border-radius:10px;font:inherit;">${escAttr(c.temas || '')}</textarea></div>
    <div class="field"><label>${acL('Correos que reciben el aviso del lunes y el Excel (separados por comas; vacío: toda la administración)', 'Correus que reben l\'avís del dilluns i l\'Excel (separats per comes; buit: tota l\'administració)')}</label><input id="pr-e" maxlength="500" style="width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #CBD5E1;border-radius:10px;font:inherit;" value="${escAttr(c.avisos_email || '')}"></div>
    <p class="ed-aviso">${c.ultimo_en ? acL('Última actividad', 'Última activitat') + ': ' + new Date(c.ultimo_en).toLocaleString(TI[LANG_I].localeFecha) + ' · ' + escAttr(c.ultimo_resultado || '') : acL('Aún no se ha preparado ninguno.', 'Encara no se n\'ha preparat cap.')}</p>
    <p class="ed-aviso">${acL('Se pausa sola si hay 15 artículos sin revisar, para no gastar de más.', 'Es pausa sola si hi ha 15 articles sense revisar, per no gastar de més.')}</p>
    <div id="pr-err"></div>
    <div class="canal-form-pie"><span></span><button type="button" class="primary-btn" style="width:auto;margin:0;" onclick="canalProgGuardar()">💾 ${acL('Guardar', 'Desar')}</button></div>
  </div></div>`);
}

// ← 01-intranet.js
async function canalProgGuardar(){
  const { error } = await sb.rpc('editorial_config_set', { p_activo: document.getElementById('pr-on').checked, p_por_semana: +document.getElementById('pr-n').value, p_temas: document.getElementById('pr-t').value, p_avisos_email: document.getElementById('pr-e').value.trim() });
  if(error){ document.getElementById('pr-err').innerHTML = `<div class="auth-error">${escAttr(error.message)}</div>`; return; }
  document.getElementById('canal-prog').remove();
}

// ← 01-intranet.js
const CANAL_LOTE_TEMAS = [['Alimentación saludable', 'Alimentació saludable', 'verde'], ['Cuidados y acompañamiento en casa', 'Cures i acompanyament a casa', 'turquesa'], ['Deporte y actividad física', 'Esport i activitat física', 'verde'], ['Psicología positiva y bienestar', 'Psicologia positiva i benestar', 'dorado'], ['Envejecimiento activo', 'Envelliment actiu', 'turquesa'], ['Servicios sociales: cómo orientarse y pedir ayuda', 'Serveis socials: com orientar-se i demanar ajuda', 'azul'], ['Educación, infancia y juventud', 'Educació, infància i joventut', 'dorado'], ['Familias e inclusión', 'Famílies i inclusió', 'morado'], ['Voluntariado y comunidad', 'Voluntariat i comunitat', 'morado']];

// ← 01-intranet.js
function canalLoteAbrir(){
  if(!window.__canal.sql87 || !window.__canal.sql89 || !window.__canal.sqlAr){ alert(acL('Antes hay que ejecutar en Supabase el SQL de instalación de LOGOS 360.', 'Abans cal executar a Supabase l\'SQL d\'instal·lació de LOGOS 360.')); return; }
  document.getElementById('canal-lote')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="canal-ov" id="canal-lote"><div class="canal-form">
    <div class="canal-form-h"><h3>⚡ ${acL('Generar varios artículos breves', 'Generar uns quants articles breus')}</h3><button type="button" class="link-btn" id="lote-x" aria-label="${acL('Cerrar', 'Tancar')}" onclick="document.getElementById('canal-lote').remove()">✕</button></div>
    <p class="subtle" style="font-size:13px;margin:0 0 10px;">${acL('Cada artículo se prepara con su portada y en cuatro idiomas, y queda en «Por revisar». No se publica ninguno sin vuestra revisión.', 'Cada article es prepara amb la portada i en quatre idiomes, i queda a «Per revisar». No se\'n publica cap sense la vostra revisió.')}</p>
    <div class="canal-checks" style="flex-direction:column;gap:6px;">${CANAL_LOTE_TEMAS.map((t, i) => `<label><input type="checkbox" class="lote-t" value="${i}" ${i < 5 ? 'checked' : ''}> ${LANG_I === 'ca' ? t[1] : t[0]}</label>`).join('')}</div>
    <div class="field"><label>${acL('O escribe tus propios temas, uno por línea (máximo 10)', 'O escriu els teus propis temes, un per línia (màxim 10)')}</label><textarea id="lote-propios" rows="4" maxlength="3000" style="width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #CBD5E1;border-radius:10px;font:inherit;" placeholder="${acL('Si escribes aquí, se hace un artículo por línea y se ignoran las casillas y la cantidad.', 'Si escrius aquí, es fa un article per línia i s\'ignoren les caselles i la quantitat.')}"></textarea></div>
    <div class="field"><label>${acL('¿Cuántos artículos?', 'Quants articles?')}</label><select id="lote-n"><option>3</option><option selected>5</option><option>8</option><option>10</option></select></div>
    <div class="field"><label>${acL('Imagen', 'Imatge')}</label><select id="lote-img"><option value="foto">${acL('Foto real del banco (Pixabay)', 'Foto real del banc (Pixabay)')}</option><option value="diseno">${acL('Portada de diseño con título', 'Portada de disseny amb títol')}</option></select></div>
    <p class="ed-aviso">${acL('Tarda unos 2 minutos por artículo y gasta saldo de la API. Deja esta ventana abierta hasta que termine.', 'Triga uns 2 minuts per article i gasta saldo de l\'API. Deixa aquesta finestra oberta fins que acabi.')}</p>
    <ul class="ed-fuentes" id="lote-prog" role="status"></ul>
    <div class="canal-form-pie"><span></span><button type="button" class="primary-btn" id="lote-go" style="width:auto;margin:0;" onclick="canalLoteIniciar()">⚡ ${acL('Empezar', 'Començar')}</button></div>
  </div></div>`);
}

// ← 01-intranet.js
async function canalLoteUno(tema, evitar, usadas, conFoto){
  const d = await canalIaLlamar({ accion: 'redactar', breve: true, modo: 'web', tipo: 'articulo', evitar, tema: tema[0] + '. Artículo breve, práctico y atemporal, con un enfoque concreto, útil para las personas y familias de Tarragona.' });
  if(!d.titulo || !d.cuerpo) throw new Error(acL('Respuesta incompleta', 'Resposta incompleta'));
  const color = BLOG_COLORES[d.color] ? d.color : tema[2], campos = { titulo: d.titulo, subtitulo: d.subtitulo, texto: d.texto, cuerpo: d.cuerpo, categoria: d.categoria };
  const tr = {}, fallos = [];
  await Promise.all(['ca', 'fr', 'en', 'ar'].map(async l => { try { tr[l] = await canalIaLlamar({ accion: 'traducir', idioma: l, campos }); } catch(e){ fallos.push(l); tr[l] = {}; } }));
  const portadas = {}, cats = {};
  let foto = null, sinFoto = false; if(conFoto){ try { foto = await canalLoteFoto(tema, usadas); } catch(_){} sinFoto = !foto; }
  for(const l of ['es', 'ca', 'fr', 'en', 'ar']){ if(l !== 'es' && tr[l].categoria) cats[l] = canalLimpiar(tr[l].categoria); if(foto) continue; portadas[l] = await canalPortadaSubir(await canalPortadaDibujar({ titulo: canalLimpiar(l === 'es' ? d.titulo : (tr[l].titulo || d.titulo)), categoria: l === 'es' ? canalLimpiar(d.categoria) : (cats[l] || canalLimpiar(d.categoria)), color })); }
  const c = (o, k) => canalLimpiar(o[k] || '') || null;
  const fila = { tipo: 'articulo', estado: 'borrador', titulo: canalLimpiar(d.titulo), subtitulo: c(d, 'subtitulo'), texto: c(d, 'texto'), cuerpo: canalLimpiar(d.cuerpo), categoria: c(d, 'categoria'), color, imagen_url: foto ? foto.url : portadas.ca, portadas: foto ? {} : portadas, categorias: cats, fuentes: d.fuentes || [], ia_asistido: true, en_web: true, en_acompanya: true, destacado: false, publicar_desde: new Date().toISOString(), autor_email: String(CURRENT_USER.email).toLowerCase(), autor_nombre: CURRENT_USER_NOMBRE || null };
  ['ca', 'fr', 'en', 'ar'].forEach(l => ['titulo', 'subtitulo', 'texto', 'cuerpo'].forEach(k => { fila[k + '_' + l] = c(tr[l], k); }));
  if(foto && foto.credito) ['cuerpo', 'cuerpo_ca', 'cuerpo_fr', 'cuerpo_en', 'cuerpo_ar'].forEach(k => { if(fila[k]) fila[k] += '\n\n' + foto.credito; });
  const r = await sb.from('canal_publicaciones').insert(fila);
  if(r.error) throw new Error(r.error.message);
  return { titulo: fila.titulo, fallos, sinFoto };
}

// ← 01-intranet.js
async function canalLoteIniciar(){
  const propios = document.getElementById('lote-propios').value.split('\n').map(t => t.trim()).filter(t => t.length >= 5).slice(0, 10).map(t => [t, t, 'azul', canalLoteCarpetaDe(t)]), sel = propios.length ? propios : [...document.querySelectorAll('.lote-t:checked')].map(i => CANAL_LOTE_TEMAS[+i.value]), n = propios.length || +document.getElementById('lote-n').value, go = document.getElementById('lote-go'), x = document.getElementById('lote-x'), pr = document.getElementById('lote-prog');
  if(!sel.length){ pr.innerHTML = `<li>⚠️ ${acL('Elige al menos un tema.', 'Tria almenys un tema.')}</li>`; return; }
  go.disabled = true; x.style.display = 'none'; pr.innerHTML = '';
  const evitar = window.__canal.lista.map(y => y.titulo).filter(Boolean).slice(0, 60), usadas = new Set(), conFoto = document.getElementById('lote-img').value === 'foto'; let ok = 0;
  for(let i = 0; i < n; i++){
    const tema = sel[i % sel.length], li = document.createElement('li'); li.textContent = `⏳ ${i + 1}/${n} · ${LANG_I === 'ca' ? tema[1] : tema[0]}…`; pr.appendChild(li);
    try { const r = await canalLoteUno(tema, evitar, usadas, conFoto); evitar.push(r.titulo); ok++; li.textContent = '✅ ' + r.titulo + (r.sinFoto ? ' · ⚠️ ' + acL('sin foto: lleva portada de diseño', 'sense foto: porta portada de disseny') : '') + (r.fallos.length ? ' · ⚠️ ' + acL('falta traducir: ', 'falta traduir: ') + r.fallos.join(', ') : ''); }
    catch(e){ li.textContent = '⚠️ ' + (e.message || e); if(/l[ií]mite/i.test(e.message || '')) break; }
  }
  x.style.display = ''; go.style.display = 'none';
  const fin = document.createElement('li'); fin.innerHTML = `<strong>${ok} ${acL('listos en «Por revisar».', 'llestos a «Per revisar».')}</strong>`; pr.appendChild(fin);
  window.__canal.filtro = 'revisar'; renderCanal();
}

// ← 01-intranet.js
const CANAL_BANCO = [['01_SOCIALES', 'Sociales'], ['02_EDUCACION', 'Educación'], ['03_ADMINISTRACION', 'Administración'], ['04_ALIMENTACION', 'Alimentación'], ['05_MAYORES_CUIDADOS', 'Mayores y cuidados'], ['06_JUVENTUD_FAMILIAS', 'Juventud y familias'], ['07_TECNOLOGIA', 'Tecnología'], ['08_COMUNIDAD_CULTURA', 'Comunidad y cultura'], ['09_DISCAPACIDAD', 'Discapacidad'], ['10_VIVIENDA', 'Vivienda'], ['11_ORIENTACION', 'Orientación'], ['12_DEPORTE_OCIO', 'Deporte y ocio'], ['13_MEDIOAMBIENTE', 'Medio ambiente'], ['14_VOLUNTARIADO', 'Voluntariado']];

// ← 01-intranet.js
function canalCredito(nombre){ const m = String(nombre || '').match(/^pixabay-(\d+)--(.+)\.jpg$/i); return m ? `*Foto: [${m[2].replace(/-/g, ' ')}](https://pixabay.com/photos/id-${m[1]}/) · Pixabay*` : ''; }

// ← 01-intranet.js
function canalBancoAbrir(){
  const h = document.getElementById('cf-banco'); if(!h) return;
  if(h.style.display === 'block'){ h.style.display = 'none'; return; }
  h.style.display = 'block';
  h.innerHTML = `<div class="ed-ia" style="margin-top:8px;"><div class="canal-fila"><label>${acL('Carpeta', 'Carpeta')}<select id="bn-c" style="padding:9px;border-radius:10px;" onchange="canalBancoCargar()">${CANAL_BANCO.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('')}</select></label><label>${acL('Buscar (opcional)', 'Cercar (opcional)')}<input id="bn-q" maxlength="80" placeholder="${acL('Ej.: mujer mayor cocinando', 'Ex.: dona gran cuinant')}"></label></div>
    <div class="ed-acc"><button type="button" class="primary-btn" style="width:auto;margin:0;background:#16325A;" onclick="canalBancoBuscar()">🔎 ${acL('Buscar fotos libres', 'Cercar fotos lliures')}</button><button type="button" class="primary-btn" style="width:auto;margin:0;background:#16325A;" onclick="canalBancoBuscar(true)">🎬 ${acL('Buscar vídeos libres', 'Cercar vídeos lliures')}</button>${IS_ADMIN ? `<label class="link-btn" style="cursor:pointer;">⬆️ ${acL('Añadir al banco', 'Afegir al banc')}<input type="file" accept="image/*" style="display:none" onchange="canalBancoSubir(this)"></label>` : ''}<span class="ed-est" id="bn-est" role="status"></span></div>
    <div id="bn-g" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-top:10px;"></div>
    <p class="ed-aviso">${acL('Sube solo fotos propias o con licencia, y con consentimiento de las personas que aparecen. Nunca menores reconocibles.', 'Puja només fotos pròpies o amb llicència, i amb consentiment de les persones que hi apareixen. Mai menors reconeixibles.')}</p></div>`;
  canalBancoCargar();
}

// ← 01-intranet.js
function canalBancoPintar(items, pexels){
  const g = document.getElementById('bn-g'); if(!g) return; window.__bnItems = items;
  g.innerHTML = items.map((it, i) => `<button type="button" title="${escAttr(it.alt || '')}" aria-label="${escAttr(it.alt || acL('Foto', 'Foto'))}" style="padding:0;border:2px solid transparent;border-radius:10px;overflow:hidden;cursor:pointer;background:none;aspect-ratio:4/3;" onclick="canalBancoElegir(${i},${pexels ? 1 : 0})" ${it.video ? 'data-video="1"' : ''}>${it.thumb ? `<img src="${escAttr(it.thumb)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;">` : `<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;background:#16325A;color:#fff;font-size:28px;">🎬</span>`}</button>`).join('');
}

// ← 01-intranet.js
async function canalBancoCargar(){
  const c = document.getElementById('bn-c').value, e = document.getElementById('bn-est'); e.textContent = '⏳';
  const { data, error } = await sb.storage.from('canal').list('banco/' + c, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
  const L = (data || []).filter(f => /\.(jpe?g|png|webp|mp4)$/i.test(f.name)).map(f => { const url = sb.storage.from('canal').getPublicUrl(`banco/${c}/${f.name}`).data.publicUrl, video = /\.mp4$/i.test(f.name); return { url, thumb: video ? '' : url, nombre: f.name, video }; });
  canalBancoPintar(L, false); e.textContent = error ? '⚠️ ' + error.message : (L.length ? L.length + ' ' + acL('fotos en esta carpeta', 'fotos en aquesta carpeta') : acL('Carpeta vacía: busca fotos libres.', 'Carpeta buida: cerca fotos lliures.'));
}

// ← 01-intranet.js
async function canalBancoBuscar(video){
  const e = document.getElementById('bn-est'); e.textContent = '⏳ ' + acL('Buscando…', 'Cercant…');
  try { const d = await canalIaLlamar({ accion: video ? 'videos' : 'imagenes', carpeta: document.getElementById('bn-c').value, q: document.getElementById('bn-q').value.trim() }); canalBancoPintar((d.fotos || []).map(f => Object.assign({ thumb: f.miniatura, video: !!video }, f)), true); e.textContent = (d.fotos || []).length ? acL('Toca una foto para usarla.', 'Toca una foto per fer-la servir.') : acL('Sin resultados.', 'Sense resultats.'); }
  catch(x){ e.textContent = '⚠️ ' + x.message; }
}

// ← 01-intranet.js
async function canalBancoElegir(i, pexels){
  const it = window.__bnItems[i], e = document.getElementById('bn-est'), inp = document.getElementById('cf-img'); let url = it.url, nombre = it.nombre;
  if(pexels){ e.textContent = '⏳ ' + acL('Guardando en el banco…', 'Desant al banc…'); try { const d = await canalIaLlamar({ accion: it.video ? 'video_guardar' : 'imagen_guardar', carpeta: document.getElementById('bn-c').value, foto: it }); url = d.url; nombre = d.nombre; } catch(x){ e.textContent = '⚠️ ' + x.message; return; } }
  if(it.video){ document.getElementById('cf-video').value = url; e.textContent = '✅ ' + acL('Vídeo elegido.', 'Vídeo triat.'); canalPrevia(); return; }
  inp.value = url; inp.style.color = ''; window.__canalIA.credito = canalCredito(nombre); e.textContent = '✅ ' + acL('Foto elegida.', 'Foto triada.'); canalPrevia();
}

// ← 01-intranet.js
async function canalBancoSubir(inp){
  const file = inp.files && inp.files[0], e = document.getElementById('bn-est'); if(!file) return; e.textContent = '⏳';
  try {
    const blob = await new Promise((ok, ko) => { const img = new Image(); img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); cv.toBlob(b => b ? ok(b) : ko(new Error('imagen')), 'image/jpeg', .85); }; img.onerror = () => ko(new Error(acL('No es una imagen válida', 'No és una imatge vàlida'))); img.src = URL.createObjectURL(file); });
    const { error } = await sb.storage.from('canal').upload(`banco/${document.getElementById('bn-c').value}/${Date.now()}.jpg`, blob, { contentType: 'image/jpeg', upsert: false }); if(error) throw error; canalBancoCargar();
  } catch(x){ e.textContent = '⚠️ ' + (x.message || x); }
}

// ← 01-intranet.js
const CANAL_LOTE_CARPETA = ['04_ALIMENTACION', '05_MAYORES_CUIDADOS', '12_DEPORTE_OCIO', '11_ORIENTACION', '05_MAYORES_CUIDADOS', '01_SOCIALES', '02_EDUCACION', '06_JUVENTUD_FAMILIAS', '14_VOLUNTARIADO'];

// ← 01-intranet.js
function canalLoteCarpetaDe(t){ const R = [[/aliment|nutric|comer|cocina|dieta/i, '04_ALIMENTACION'], [/deport|ejercicio|actividad f[ií]sica|caminar/i, '12_DEPORTE_OCIO'], [/discapacid|inclusi[oó]n laboral|accesib/i, '09_DISCAPACIDAD'], [/mayor|anciano|cuidad(o|or|ora)s?\b|envejec|dependencia/i, '05_MAYORES_CUIDADOS'], [/educaci|aprender|formaci|escuela|curso/i, '02_EDUCACION'], [/famili|infancia|joven|juventud|ni[nñ]/i, '06_JUVENTUD_FAMILIAS'], [/tecnolog|digital|m[oó]vil|internet/i, '07_TECNOLOGIA'], [/ciudad|barrio|comunidad|cultura|convivencia/i, '08_COMUNIDAD_CULTURA'], [/medio ?ambiente|natura|clima|reciclar/i, '13_MEDIOAMBIENTE'], [/voluntari/i, '14_VOLUNTARIADO'], [/vivienda|alquiler/i, '10_VIVIENDA'], [/tr[aá]mite|papeles|administraci/i, '03_ADMINISTRACION'], [/psicolog|bienestar|orientaci|emoci/i, '11_ORIENTACION']]; const m = R.find(r => r[0].test(t)); return m ? m[1] : '01_SOCIALES'; }

// ← 01-intranet.js
async function canalLoteFoto(tema, usadas){
  const carpeta = tema[3] || CANAL_LOTE_CARPETA[CANAL_LOTE_TEMAS.indexOf(tema)], d = await canalIaLlamar({ accion: 'imagenes', carpeta, pagina: 1 + Math.floor(Math.random() * 3) });
  const f = (d.fotos || []).find(x => !usadas.has(x.id)); if(!f) return null; usadas.add(f.id);
  const g = await canalIaLlamar({ accion: 'imagen_guardar', carpeta, foto: f }); return { url: g.url, credito: canalCredito(g.nombre) };
}

// ← 01-intranet.js
async function canalIaLlamar(body){
  let res;
  try { res = await fetch(SUPABASE_URL + '/functions/v1/editorial-ia', { signal: AbortSignal.timeout(170000), method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (await tokenParaFunciones()), 'apikey': SUPABASE_KEY }, body: JSON.stringify(body) }); }
  catch(e){ throw new Error(acL('No se ha podido conectar con el asistente. Comprueba que la función «editorial-ia» está desplegada.', 'No s\'ha pogut connectar amb l\'assistent. Comprova que la funció «editorial-ia» està desplegada.')); }
  const d = await res.json().catch(() => ({}));
  if(!res.ok) throw new Error(d.error || (res.status === 404 ? acL('Falta desplegar la función «editorial-ia».', 'Cal desplegar la funció «editorial-ia».') : acL('El asistente no ha podido responder.', 'L\'assistent no ha pogut respondre.')));
  return d;
}

// ← 01-intranet.js
function canalIaOcupado(on, msg){
  ['cf-ia-b1', 'cf-ia-b2'].forEach(k => { const b = document.getElementById(k); if(b) b.disabled = on; });
  const e = document.getElementById('cf-ia-est'); if(e) e.textContent = msg || '';
}

// ← 01-intranet.js
function canalLimpiar(t){ return String(t == null ? '' : t).replace(/<\/?cite\b[^>]*>/gi, ''); }

// ← 01-intranet.js
function canalPon(id, val){ const el = document.getElementById(id); if(el && val != null) el.value = canalLimpiar(val); }

// ← 01-intranet.js
async function canalIaRedactar(){
  const tema = document.getElementById('cf-ia-tema').value.trim(), notas = document.getElementById('cf-ia-notas').value.trim(), modo = document.getElementById('cf-ia-modo').value;
  let tipo = (document.querySelector('input[name=cf-tipo]:checked') || {}).value || 'noticia';
  if(tipo === 'noticia'){ const ra = document.querySelector('input[name=cf-tipo][value=articulo]'); if(ra){ ra.checked = true; tipo = 'articulo'; canalFormTipo(); } }
  if(tema.length < 5){ canalIaOcupado(false, '⚠️ ' + acL('Escribe primero el tema.', 'Escriu primer el tema.')); return; }
  if(modo === 'texto' && notas.length < 40){ canalIaOcupado(false, '⚠️ ' + acL('Pega el texto de la fuente.', 'Enganxa el text de la font.')); return; }
  if((document.getElementById('cf-titulo').value.trim() || document.getElementById('cf-texto').value.trim()) && !confirm(acL('Ya hay texto escrito y se va a sustituir. ¿Continuar?', 'Ja hi ha text escrit i se substituirà. Continuar?'))) return;
  canalIaOcupado(true, '⏳ ' + acL('Investigando y redactando… puede tardar un par de minutos.', 'Investigant i redactant… pot trigar un parell de minuts.'));
  try {
    const d = await canalIaLlamar({ accion: 'redactar', tema, notas, modo, tipo });
    canalPon('cf-titulo', d.titulo); canalPon('cf-texto', d.texto); canalPon('cf-sub', d.subtitulo); canalPon('cf-cuerpo', d.cuerpo); canalPon('cf-cat', d.categoria);
    if(d.color && BLOG_COLORES[d.color]){ const c = document.querySelector('input[name=cf-color][value="' + d.color + '"]'); if(c) c.checked = true; }
    window.__canalIA.asistido = true; window.__canalIA.fuentes = d.fuentes || [];
    canalIaPintar(); canalPrevia(); if(tipo !== 'publicidad') await canalPortadaSiAuto();
    canalIaOcupado(false, '✅ ' + acL('Borrador listo. Revísalo y corrige lo marcado con [VERIFICAR].', 'Esborrany llest. Revisa\'l i corregeix el que està marcat amb [VERIFICAR].'));
  } catch(e){ canalIaOcupado(false, '⚠️ ' + e.message); }
}

// ← 01-intranet.js
async function canalIaTraducir(){
  const g = k => ((document.getElementById(k) || {}).value || '').trim();
  const art = ((document.querySelector('input[name=cf-tipo]:checked') || {}).value) === 'articulo';
  const campos = { titulo: g('cf-titulo'), texto: g('cf-texto'), subtitulo: art ? g('cf-sub') : '', cuerpo: art ? g('cf-cuerpo') : '', categoria: g('cf-cat') };
  if(campos.titulo.length < 3){ canalIaOcupado(false, '⚠️ ' + acL('Escribe primero el título en castellano.', 'Escriu primer el títol en castellà.')); return; }
  if(['ca', 'fr', 'en', 'ar'].some(l => g('cf-titulo-' + l)) && !confirm(acL('Se sustituirán las traducciones que ya hay. ¿Continuar?', 'Se substituiran les traduccions que ja hi ha. Continuar?'))) return;
  const nom = { ca: 'català', fr: 'français', en: 'English', ar: 'العربية' };
  for(const l of (window.__canal.sqlAr ? ['ca', 'fr', 'en', 'ar'] : ['ca', 'fr', 'en'])){
    canalIaOcupado(true, '⏳ ' + acL('Traduciendo a ', 'Traduint a ') + nom[l] + '…');
    try {
      const d = await canalIaLlamar({ accion: 'traducir', idioma: l, campos });
      canalPon('cf-titulo-' + l, d.titulo); canalPon('cf-texto-' + l, d.texto); if(art){ canalPon('cf-sub-' + l, d.subtitulo); canalPon('cf-cuerpo-' + l, d.cuerpo); }
      window.__canalIA.asistido = true; canalIaPintar(); if(d.categoria){ window.__canalIA.cats = window.__canalIA.cats || {}; window.__canalIA.cats[l] = d.categoria; }
    } catch(e){ canalIaOcupado(false, '⚠️ ' + nom[l] + ': ' + e.message); return; }
  }
  const det = document.getElementById('cf-idiomas'); if(det) det.open = true;
  await canalPortadaSiAuto();
  canalIaOcupado(false, '✅ ' + acL('Traducciones listas para revisar.', 'Traduccions llestes per revisar.'));
}

// ← 01-intranet.js
function canalFormTipo(){
  const t = (document.querySelector('input[name=cf-tipo]:checked') || {}).value || 'noticia';
  const ev = document.getElementById('cf-ev'); if(ev) ev.style.display = t === 'evento' ? '' : 'none';
  const pb = document.getElementById('cf-pub'); if(pb) pb.style.display = t === 'publicidad' ? '' : 'none';
  const bl = document.getElementById('cf-blog'); if(bl) bl.style.display = t === 'articulo' ? '' : 'none';
  const po = document.getElementById('cf-portada'); if(po) po.style.display = t === 'publicidad' ? 'none' : '';
  const ebl = document.getElementById('cf-enblog-l'); if(ebl) ebl.style.display = t === 'publicidad' ? '' : 'none';
  const en = document.getElementById('cf-entidad'); if(en) en.required = t === 'publicidad';
  const red = document.getElementById('cf-ia-red'), b1 = document.getElementById('cf-ia-b1'); if(red) red.style.display = t === 'publicidad' ? 'none' : ''; if(b1) b1.style.display = t === 'publicidad' ? 'none' : '';
  document.querySelectorAll('#cf-idiomas .ed-art').forEach(e => { e.style.display = t === 'articulo' ? '' : 'none'; });
  const f = document.getElementById('cf-fecha'); if(f) f.required = t === 'evento';
  canalPrevia();
}

// ← 01-intranet.js
function canalImgOVideo(inp){
  inp.style.color = '';
  const u = (inp.value || '').trim();
  if(u && canalVid(u) && canalVid(u).t !== 'mp4'){ const v = document.getElementById('cf-video'); if(v && !v.value.trim()) v.value = u; inp.value = ''; const e = document.getElementById('cf-img-est'); if(e) e.textContent = '🎬 ' + acL('Era un vídeo: lo he puesto en el campo «Vídeo».', 'Era un vídeo: l\'he posat al camp «Vídeo».'); }
  canalPrevia();
}

// ← 01-intranet.js
function canalPrevia(){
  const host = document.getElementById('cf-previa'); if(!host) return;
  const thumb = document.getElementById('cf-portada-img'), thumbV = ((document.getElementById('cf-img') || {}).value || '').trim(); if(thumb){ if(thumbV){ if(thumb.getAttribute('src') !== thumbV) thumb.src = thumbV; thumb.style.display = 'block'; } else { thumb.removeAttribute('src'); thumb.style.display = 'none'; } }
  const t = CANAL_TIPOS[(document.querySelector('input[name=cf-tipo]:checked') || {}).value || 'noticia'];
  const tit = document.getElementById('cf-titulo').value.trim(), tx = document.getElementById('cf-texto').value.trim(), img = document.getElementById('cf-img').value.trim(), f = document.getElementById('cf-fecha').value;
  const tipo = (document.querySelector('input[name=cf-tipo]:checked') || {}).value;
  const vid = ((document.getElementById('cf-video') || {}).value || '').trim();
  if(tipo === 'articulo'){ host.innerHTML = `<div style="max-width:340px">${blogTarjetaHtml(blogFilaForm(), LANG_I === 'ca', '#', { onclick: 'event.preventDefault();blogVerPrevia()', leer: acL('Ver completo', 'Veure complet') })}</div>`; return; }
  if(tipo === 'publicidad'){ host.innerHTML = canalAnuncioHtml({ video_url: vid, titulo: tit || acL('Título del anuncio', 'Títol de l\'anunci'), texto: tx, imagen_url: img, entidad: (document.getElementById('cf-entidad') || {}).value || acL('Entidad', 'Entitat'), formato: (document.getElementById('cf-formato') || {}).value, estilo: (document.querySelector('input[name=cf-estilo]:checked') || {}).value, enlace: (document.getElementById('cf-enlace') || {}).value, enlace_texto: (document.getElementById('cf-enlace-t') || {}).value }, LANG_I === 'ca'); return; }
  if(vid && !canalVid(vid)){ host.innerHTML = `<div class="auth-error">${acL('El enlace del vídeo no es de YouTube, de Vimeo ni un archivo de vídeo (.mp4).', 'L\'enllaç del vídeo no és de YouTube, de Vimeo ni un fitxer de vídeo (.mp4).')}</div>`; return; }
  host.innerHTML = `<div class="canal-prev">${vid ? `<div style="width:200px;flex:0 0 200px;border-radius:10px;overflow:hidden;">${canalVidHtml(vid, img, tit, acL('Ver el vídeo', 'Veure el vídeo'), escAttr)}</div>` : (img ? `<img src="${escAttr(img)}" alt="">` : '')}<div><small>${t[0]} ${acL(t[1], t[2])}${f ? ' · ' + new Date(f + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short' }) : ''}</small><strong>${escAttr(tit || acL('Título…', 'Títol…'))}</strong><p>${escAttr(tx.slice(0, 140))}${tx.length > 140 ? '…' : ''}</p></div></div>`;
}

// ← 01-intranet.js
function blogBarraHtml(ta){
  const b = (txt, t, fn) => `<button type="button" title="${t}" onclick="window.__blogTA='${ta}';${fn}">${txt}</button>`;
  return `<div class="cf-blog-barra">${[
    b('H', acL('Subtítulo', 'Subtítol'), "blogPoner('\\n## ', '', acL('Subtítulo', 'Subtítol'))"),
    b('<b>B</b>', acL('Negrita', 'Negreta'), "blogPoner('**', '**', acL('texto en negrita', 'text en negreta'))"),
    b('<i>I</i>', acL('Cursiva', 'Cursiva'), "blogPoner('*', '*', acL('texto en cursiva', 'text en cursiva'))"),
    b('🔗', acL('Enlace', 'Enllaç'), "blogEnlace()"),
    b('❝', acL('Cita', 'Cita'), "blogPoner('\\n> ', '', acL('Una frase importante', 'Una frase important'))"),
    b('• ' + acL('Lista', 'Llista'), acL('Lista', 'Llista'), "blogPoner('\\n- ', '', acL('Primer punto', 'Primer punt'))"),
    b('🖼️ ' + acL('Imagen', 'Imatge'), acL('Subir una imagen', 'Pujar una imatge'), "document.getElementById('cf-blog-img').click()"),
    b('🎬 ' + acL('Vídeo', 'Vídeo'), acL('Vídeo de YouTube, Vimeo o subido', 'Vídeo de YouTube, Vimeo o pujat'), "blogVideo()"),
    b('🟦 ' + acL('Caja de color', 'Caixa de color'), acL('Texto destacado en color', 'Text destacat en color'), "blogPoner('\\n!!! ', '', acL('Texto destacado', 'Text destacat'))"),
    b('🔘 ' + acL('Botón', 'Botó'), acL('Botón con enlace', 'Botó amb enllaç'), "blogBoton()"),
    b('―', acL('Separador', 'Separador'), "blogPoner('\\n---\\n', '', '')")
  ].join('')}</div>`;
}

// ← 01-intranet.js
function blogPoner(antes, despues, ejemplo){
  const ta = document.getElementById(window.__blogTA || 'cf-cuerpo'); if(!ta) return;
  const a = ta.selectionStart || 0, z = ta.selectionEnd || 0, sel = ta.value.slice(a, z) || ejemplo || '';
  const pre = ta.value.slice(0, a), ins = (antes.startsWith('\n') && (!pre || pre.endsWith('\n\n')) ? antes.replace(/^\n/, '') : (antes.startsWith('\n') && !pre.endsWith('\n') ? '\n' + antes : antes)) + sel + despues;
  ta.value = pre + ins + ta.value.slice(z);
  const p = pre.length + ins.length - despues.length; ta.focus(); ta.setSelectionRange(p - sel.length, p);
  canalPrevia();
}

// ← 01-intranet.js
function blogEnlace(){ const u = prompt(acL('Pega el enlace (https://…)', 'Enganxa l\'enllaç (https://…)'), 'https://'); if(!u || !blogUrlOk(u)) return; blogPoner('[', '](' + u.trim() + ')', acL('texto del enlace', 'text de l\'enllaç')); }

// ← 01-intranet.js
function blogBoton(){ const t = prompt(acL('Texto del botón (ej.: Inscríbete)', 'Text del botó (ex.: Inscriu-t\'hi)')); if(!t) return; const u = prompt(acL('Enlace del botón (https://…)', 'Enllaç del botó (https://…)'), 'https://'); if(!u || !blogUrlOk(u)) return; blogPoner('\n[[' + t.replace(/[|\]]/g, ' ').trim() + '|' + u.trim() + ']]\n', '', ''); }

// ← 01-intranet.js
function blogVideo(){
  const u = prompt(acL('Pega el enlace de YouTube o Vimeo.\nSi quieres subir un vídeo del ordenador, deja esto vacío y pulsa Aceptar.', 'Enganxa l\'enllaç de YouTube o Vimeo.\nSi vols pujar un vídeo de l\'ordinador, deixa-ho buit i prem Acceptar.'), '');
  if(u === null) return;
  if(!u.trim()){ document.getElementById('cf-blog-vid').click(); return; }
  if(!canalVid(u.trim())){ alert(acL('Ese enlace no es de YouTube, de Vimeo ni un .mp4.', 'Aquest enllaç no és de YouTube, de Vimeo ni un .mp4.')); return; }
  blogPoner('\n[video](' + u.trim() + ')\n', '', '');
}

// ← 01-intranet.js
async function blogSubirArchivo(file, carpeta, tipo){
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const ruta = `${carpeta}/${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from('canal').upload(ruta, file, { contentType: tipo || file.type, upsert: false });
  if(error) throw error;
  return sb.storage.from('canal').getPublicUrl(ruta).data.publicUrl;
}

// ← 01-intranet.js
async function blogSubirImgCuerpo(inp){
  const file = inp.files && inp.files[0]; inp.value = ''; if(!file) return;
  const est = document.getElementById('cf-blog-est'); est.textContent = '⏳ ' + acL('Subiendo la imagen…', 'Pujant la imatge…');
  try {
    const blob = await new Promise((ok, ko) => { const img = new Image(); img.onload = () => { const k = Math.min(1, 1800 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); cv.toBlob(b => b ? ok(b) : ko(new Error('imagen')), 'image/jpeg', 0.86); }; img.onerror = () => ko(new Error(acL('No es una imagen', 'No és una imatge'))); img.src = URL.createObjectURL(file); });
    const url = await blogSubirArchivo(new File([blob], 'img.jpg', { type: 'image/jpeg' }), 'blog', 'image/jpeg');
    const pie = prompt(acL('Pie de foto (opcional)', 'Peu de foto (opcional)'), '') || '';
    blogPoner('\n![' + pie.replace(/[\]\n]/g, ' ').trim() + '](' + url + ')\n', '', '');
    est.textContent = '✅ ' + acL('Imagen añadida', 'Imatge afegida');
  } catch(e){ est.textContent = '⚠️ ' + (e.message || e); }
}

// ← 01-intranet.js
async function blogSubirVidCuerpo(inp){
  const file = inp.files && inp.files[0]; inp.value = ''; if(!file) return;
  const est = document.getElementById('cf-blog-est');
  if(file.size > 50 * 1024 * 1024){ est.textContent = '⚠️ ' + acL('El vídeo pesa más de 50 MB. Súbelo a YouTube (puede ser «oculto») y pega el enlace.', 'El vídeo pesa més de 50 MB. Puja\'l a YouTube (pot ser «ocult») i enganxa l\'enllaç.'); return; }
  est.textContent = '⏳ ' + acL('Subiendo el vídeo… no cierres esta ventana.', 'Pujant el vídeo… no tanquis aquesta finestra.');
  try { const url = await blogSubirArchivo(file, 'video', file.type || 'video/mp4'); blogPoner('\n[video](' + url + ')\n', '', ''); est.textContent = '✅ ' + acL('Vídeo añadido', 'Vídeo afegit'); }
  catch(e){ est.textContent = '⚠️ ' + (e.message || e); }
}

// ← 01-intranet.js
function blogFilaForm(){
  const g = k => ((document.getElementById(k) || {}).value || '').trim();
  return { titulo: g('cf-titulo'), titulo_ca: g('cf-titulo-ca'), texto: g('cf-texto'), texto_ca: g('cf-texto-ca'), subtitulo: g('cf-sub'), subtitulo_ca: g('cf-sub-ca'), cuerpo: g('cf-cuerpo'), cuerpo_ca: g('cf-cuerpo-ca'),
    categoria: g('cf-cat'), color: (document.querySelector('input[name=cf-color]:checked') || {}).value || 'azul', imagen_url: g('cf-img'), video_url: g('cf-video'), enlace: g('cf-enlace'), enlace_texto: g('cf-enlace-t'),
    publicar_desde: g('cf-desde') ? new Date(g('cf-desde')).toISOString() : new Date().toISOString(), autor_nombre: CURRENT_USER_NOMBRE || '' };
}

// ← 01-intranet.js
function blogVerPrevia(){
  document.getElementById('blog-prev-ov')?.remove();
  const ca = LANG_I === 'ca';
  document.body.insertAdjacentHTML('beforeend', `<div class="blog-prev-ov" id="blog-prev-ov" onclick="if(event.target===this)this.remove()"><div class="blog-prev-box"><button type="button" class="link-btn" onclick="document.getElementById('blog-prev-ov').remove()">✕ ${acL('Cerrar', 'Tancar')}</button>
    <p class="subtle" style="font-size:12px;margin:0 0 6px;">👁️ ${acL('Así se verá en la web y en Logos Acompanya', 'Així es veurà al web i a Logos Acompanya')}</p>
    ${blogArticuloHtml(blogFilaForm(), ca, { video: canalVidHtml, etiquetaVideo: acL('Ver el vídeo', 'Veure el vídeo') })}</div></div>`);
}

// ← 01-intranet.js
async function canalSubirImagen(inp){
  const file = inp.files && inp.files[0]; if(!file) return;
  const est = document.getElementById('cf-img-est'); est.textContent = '⏳ ' + acL('Subiendo…', 'Pujant…');
  try {
    const blob = await new Promise((ok, ko) => { const img = new Image(); img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); cv.toBlob(b => b ? ok(b) : ko(new Error('imagen')), 'image/jpeg', .85); }; img.onerror = () => ko(new Error(acL('No es una imagen válida', 'No és una imatge vàlida'))); img.src = URL.createObjectURL(file); });
    const ruta = `${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await sb.storage.from('canal').upload(ruta, blob, { contentType: 'image/jpeg', upsert: false });
    if(error) throw error;
    const { data } = sb.storage.from('canal').getPublicUrl(ruta);
    document.getElementById('cf-img').value = data.publicUrl; document.getElementById('cf-img').style.color = ''; est.textContent = '✅ ' + acL('Imagen subida', 'Imatge pujada'); canalPrevia();
  } catch(e){ est.textContent = '⚠️ ' + (/bucket|not found/i.test(e.message || '') ? acL('Falta la carpeta «canal» (SQL-65).', 'Falta la carpeta «canal» (SQL-65).') : (e.message || e)); }
}

// ← 01-intranet.js
async function canalSubirVideo(inp){
  const file = inp.files && inp.files[0]; if(!file) return;
  const est = document.getElementById('cf-video-est');
  if(file.size > 50 * 1024 * 1024){ est.textContent = '⚠️ ' + acL(`Pesa ${(file.size / 1048576).toFixed(0)} MB y el máximo son 50 MB. Mejor súbelo a YouTube (puede ser «oculto») y pega aquí el enlace.`, `Pesa ${(file.size / 1048576).toFixed(0)} MB i el màxim són 50 MB. Millor puja'l a YouTube (pot ser «ocult») i enganxa aquí l'enllaç.`); inp.value = ''; return; }
  est.textContent = '⏳ ' + acL('Subiendo el vídeo… no cierres esta ventana.', 'Pujant el vídeo… no tanquis aquesta finestra.');
  try {
    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
    const ruta = `video/${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext === 'mov' ? 'mov' : (ext === 'webm' ? 'webm' : 'mp4')}`;
    const { error } = await sb.storage.from('canal').upload(ruta, file, { contentType: file.type || 'video/mp4', upsert: false });
    if(error) throw error;
    const { data } = sb.storage.from('canal').getPublicUrl(ruta);
    document.getElementById('cf-video').value = data.publicUrl; est.textContent = '✅ ' + acL('Vídeo subido', 'Vídeo pujat'); canalPrevia();
  } catch(e){ est.textContent = '⚠️ ' + (/size|large|exceed/i.test(e.message || '') ? acL('Es demasiado grande para vuestro plan de Supabase. Súbelo a YouTube y pega el enlace.', 'És massa gran per al vostre pla de Supabase. Puja\'l a YouTube i enganxa l\'enllaç.') : (e.message || e)); }
}

// ← 01-intranet.js
async function canalGuardar(id, estado){
  const g = k => (document.getElementById(k) || {}).value, err = document.getElementById('cf-err');
  const tipo = (document.querySelector('input[name=cf-tipo]:checked') || {}).value || 'noticia';
  const titulo = (g('cf-titulo') || '').trim();
  const fallo = m => { err.innerHTML = `<div class="auth-error">${m}</div>`; };
  if(titulo.length < 3) return fallo(acL('Pon un título.', 'Posa un títol.'));
  if(tipo === 'evento' && !g('cf-fecha')) return fallo(acL('Un evento necesita su día.', 'Un esdeveniment necessita el dia.'));
  const vurl = (g('cf-video') || '').trim(); if(vurl && !canalVid(vurl)) return fallo(acL('El enlace del vídeo no es válido: pega el enlace de YouTube o Vimeo, o sube un MP4.', 'L\'enllaç del vídeo no és vàlid: enganxa l\'enllaç de YouTube o Vimeo, o puja un MP4.'));
  if(tipo === 'publicidad' && (g('cf-entidad') || '').trim().length < 2) return fallo(acL('Escribe la entidad anunciante.', 'Escriu l\'entitat anunciant.'));
  const enl = (g('cf-enlace') || '').trim(); if(enl && !/^https?:\/\//i.test(enl)) return fallo(acL('El enlace tiene que empezar por https://', 'L\'enllaç ha de començar per https://'));
  const nz = v => (v || '').trim() || null;
  const fila = { tipo, titulo, titulo_ca: nz(g('cf-titulo-ca')), texto: nz(g('cf-texto')), texto_ca: nz(g('cf-texto-ca')), imagen_url: nz(g('cf-img')), enlace: enl || null, enlace_texto: nz(g('cf-enlace-t')),
    fecha_evento: tipo === 'evento' ? g('cf-fecha') : (g('cf-fecha') || null), fecha_fin: tipo === 'evento' ? (g('cf-fecha-fin') || null) : null, hora_inicio: tipo === 'evento' ? (g('cf-hi') || null) : null, hora_fin: tipo === 'evento' ? (g('cf-hf') || null) : null, lugar: tipo === 'evento' ? nz(g('cf-lugar')) : null,
    en_web: document.getElementById('cf-web').checked, en_acompanya: document.getElementById('cf-acomp').checked, destacado: document.getElementById('cf-dest').checked,
    publicar_desde: g('cf-desde') ? new Date(g('cf-desde')).toISOString() : new Date().toISOString(), publicar_hasta: g('cf-hasta') ? new Date(g('cf-hasta')).toISOString() : null, estado };
  if(vurl) fila.video_url = vurl; else if(id) fila.video_url = null;
  if(tipo === 'articulo'){
    const cu = (g('cf-cuerpo') || '').trim();
    if(estado === 'publicado' && cu.length < 40) return fallo(acL('El artículo necesita un cuerpo (al menos unas líneas).', 'L\'article necessita un cos (almenys unes línies).'));
    Object.assign(fila, { subtitulo: nz(g('cf-sub')), subtitulo_ca: nz(g('cf-sub-ca')), cuerpo: cu || null, cuerpo_ca: nz(g('cf-cuerpo-ca')), categoria: nz(g('cf-cat')), color: (document.querySelector('input[name=cf-color]:checked') || {}).value || 'azul' });
  }
  if(tipo === 'publicidad' && window.__canal.sqlBlogAnu){ fila.en_blog = !!document.getElementById('cf-enblog').checked; if(fila.en_blog) fila.en_web = true; }
  if(tipo === 'publicidad') Object.assign(fila, { entidad: (g('cf-entidad') || '').trim(), formato: g('cf-formato') || 'horizontal', estilo: (document.querySelector('input[name=cf-estilo]:checked') || {}).value || 'azul' });
  if(tipo !== 'evento'){ fila.fecha_evento = null; }
  Object.keys(fila).forEach(k => { if(/^(titulo|subtitulo|texto|cuerpo)(_|$)/.test(k) && typeof fila[k] === 'string') fila[k] = canalLimpiar(fila[k]); });
  const ia = window.__canalIA || { fuentes: [], asistido: false };
  if(ia.credito && tipo === 'articulo' && fila.imagen_url && String(fila.imagen_url).includes('/banco/')) ['cuerpo', 'cuerpo_ca'].forEach(k => { if(fila[k] && !fila[k].includes(ia.credito)) fila[k] += '\n\n' + ia.credito; });
  if(window.__canal.sql87){
    Object.assign(fila, { titulo_fr: nz(g('cf-titulo-fr')), titulo_en: nz(g('cf-titulo-en')), texto_fr: nz(g('cf-texto-fr')), texto_en: nz(g('cf-texto-en')), fuentes: ia.fuentes, ia_asistido: !!ia.asistido });
    if(tipo === 'articulo'){ Object.assign(fila, { subtitulo_fr: nz(g('cf-sub-fr')), subtitulo_en: nz(g('cf-sub-en')), cuerpo_fr: nz(g('cf-cuerpo-fr')), cuerpo_en: nz(g('cf-cuerpo-en')) }); if(ia.credito && String(fila.imagen_url || '').includes('/banco/')) ['cuerpo_fr', 'cuerpo_en'].forEach(k => { if(fila[k] && !fila[k].includes(ia.credito)) fila[k] += '\n\n' + ia.credito; }); }
    if(window.__canal.sqlAr){ Object.assign(fila, { titulo_ar: nz(g('cf-titulo-ar')), texto_ar: nz(g('cf-texto-ar')) }); if(tipo === 'articulo'){ Object.assign(fila, { subtitulo_ar: nz(g('cf-sub-ar')), cuerpo_ar: nz(g('cf-cuerpo-ar')) }); if(ia.credito && fila.cuerpo_ar && String(fila.imagen_url || '').includes('/banco/') && !fila.cuerpo_ar.includes(ia.credito)) fila.cuerpo_ar += '\n\n' + ia.credito; } }
    const rev = !!(document.getElementById('cf-rev') || {}).checked && !!ia.asistido;
    if(ia.asistido && estado === 'publicado'){
      if(!rev) return fallo(acL('Este contenido se ha preparado con IA: marca la casilla de revisión antes de publicar.', 'Aquest contingut s\'ha preparat amb IA: marca la casella de revisió abans de publicar.'));
      const edLen = [['', acL('Castellano', 'Castellà')], ['-ca', 'Català'], ['-fr', 'Français'], ['-en', 'English'], ['-ar', 'العربية']], edCam = [['cf-titulo', acL('Título', 'Títol')], ['cf-texto', acL('Texto', 'Text')]].concat(tipo === 'articulo' ? [['cf-sub', acL('Subtítulo', 'Subtítol')], ['cf-cuerpo', acL('Cuerpo', 'Cos')]] : []);
      const edPend = []; edLen.forEach(([sf, ln]) => edCam.forEach(([k, n]) => { if(/\[VERIFICAR\]/i.test(g(k + sf) || '')) edPend.push(n + ' · ' + ln); }));
      if(edPend.length) return fallo(acL('Quita o resuelve [VERIFICAR] en: ', 'Treu o resol [VERIFICAR] a: ') + escAttr(edPend.join(', ')));
    }
    fila.revisado_en = rev ? new Date().toISOString() : null;
    fila.revisado_por = rev ? String(CURRENT_USER.email).toLowerCase() : null;
  }
  if(fila.fecha_fin && fila.fecha_fin < fila.fecha_evento) return fallo(acL('La fecha «hasta» es anterior al día del evento.', 'La data «fins a» és anterior al dia de l\'esdeveniment.'));
  if(estado === 'publicado' && !fila.en_web && !fila.en_acompanya) return fallo(acL('Marca dónde sale: web, Logos Acompanya o las dos.', 'Marca on surt: web, Logos Acompanya o les dues.'));
  if(String(fila.imagen_url || '').startsWith('data:image/') && window.__canal.sql89){
    try {
      const map = {};
      for(const l of ['es', 'ca', 'fr', 'en', 'ar']) map[l] = await canalPortadaSubir(await canalPortadaDibujar(canalPortadaDatos(l)));
      fila.imagen_url = map.ca; fila.portadas = map; const ci = document.getElementById('cf-img'); ci.value = map.ca; ci.style.color = ''; ia.portadas = map;
    } catch(e){ return fallo(acL('No se ha podido guardar la portada: ', 'No s\'ha pogut desar la portada: ') + escAttr(e.message || e)); }
  } else if(window.__canal.sql89){ fila.portadas = Object.values(ia.portadas || {}).includes(fila.imagen_url) ? ia.portadas : {}; }
  if(window.__canal.sql89) fila.categorias = ia.cats || {};
  if(String(fila.imagen_url || '').startsWith('data:image/')){
    try { fila.imagen_url = await canalPortadaSubir(fila.imagen_url); const ci = document.getElementById('cf-img'); ci.value = fila.imagen_url; ci.style.color = ''; }
    catch(e){ return fallo(acL('No se ha podido guardar la portada: ', 'No s\'ha pogut desar la portada: ') + escAttr(e.message || e)); }
  }
  let r;
  if(id) r = await sb.from('canal_publicaciones').update(fila).eq('id', id);
  else r = await sb.from('canal_publicaciones').insert(Object.assign(fila, { autor_email: String(CURRENT_USER.email).toLowerCase(), autor_nombre: CURRENT_USER_NOMBRE || null }));
  if(r.error && tipo === 'articulo' && /cuerpo|subtitulo|categoria|color|canal_tipo|articulo/i.test(r.error.message || '')) return fallo(acL('Para publicar artículos del blog falta ejecutar el SQL-80 en Supabase.', 'Per publicar articles del blog cal executar l\'SQL-80 a Supabase.'));
  if(r.error && /video_url/i.test(r.error.message || '')) return fallo(acL('Para poner vídeos falta ejecutar el SQL-67 en Supabase.', 'Per posar vídeos cal executar l\'SQL-67 a Supabase.'));
  if(r.error && /EDITORIAL_SIN_REVISAR/.test(r.error.message || '')) return fallo(acL('Este contenido necesita la revisión humana antes de publicarse.', 'Aquest contingut necessita la revisió humana abans de publicar-se.'));
  if(r.error) return fallo(/entidad|formato|estilo|canal_tipo|publicidad/i.test(r.error.message || '') && tipo === 'publicidad' ? acL('Para publicar publicidad falta ejecutar el SQL-66 en Supabase.', 'Per publicar publicitat cal executar l\'SQL-66 a Supabase.') : escAttr(r.error.message));
  document.getElementById('canal-ov')?.remove();
  renderCanal();
}

// ← 01-intranet.js
async function canalCambiarEstado(id, estado){
  if(estado === 'retirado' && !confirm(acL('¿Retirar esta publicación? Deja de verse en la web y en Logos Acompanya (puedes volver a publicarla).', 'Retirar aquesta publicació? Deixa de veure\'s al web i a Logos Acompanya (la pots tornar a publicar).'))) return;
  const { error } = await sb.from('canal_publicaciones').update({ estado }).eq('id', id);
  if(error){ alert(/EDITORIAL_SIN_REVISAR/.test(error.message || '') ? acL('Este contenido necesita la revisión humana: ábrelo con «Revisar y publicar».', 'Aquest contingut necessita la revisió humana: obre\'l amb «Revisar i publicar».') : error.message); return; }
  renderCanal();
}

// ← 01-intranet.js
async function canalBorrar(id){
  if(!confirm(acL('¿Borrar del todo esta publicación? No se puede deshacer.', 'Esborrar del tot aquesta publicació? No es pot desfer.'))) return;
  const { error } = await sb.from('canal_publicaciones').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  renderCanal();
}

// ← 01-intranet.js
async function atBorrarPrueba(id){
  const a = (window.__atencionesPersona || []).find(x => String(x.id) === String(id));
  const cuando = a && a.creado_en ? new Date(a.creado_en).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const quien = a ? ' (' + (nombreTecnico(a.creado_por_email) || a.creado_por_email || '') + ')' : '';
  if(!confirm(acL(`¿Borrar la atención del ${cuando}${quien}?\n\nÚsalo solo para atenciones de PRUEBA o hechas por error. Deja de contar en las estadísticas. Queda en la papelera (Administración › Historial y papelera) y se puede restaurar.`,
    `Esborrar l'atenció del ${cuando}${quien}?\n\nFes-ho servir només per a atencions de PROVA o fetes per error. Deixa de comptar a les estadístiques. Queda a la paperera (Administració › Historial i paperera) i es pot restaurar.`))) return;
  const { data, error } = await sb.from('atenciones').delete().eq('id', id).select('id');
  if(error || !data || !data.length){ alert(acL('No se ha podido borrar: ', 'No s\'ha pogut esborrar: ') + (error ? error.message : acL('no tienes permiso para borrar atenciones (falta el SQL-95).', 'no tens permís per esborrar atencions (falta l\'SQL-95).'))); return; }
  window.__estCache = null;
  alert('🗑️ ' + acL('Atención borrada. Si ha sido un error, está en la papelera.', 'Atenció esborrada. Si ha estat un error, és a la paperera.'));
  const uid = window.__usuarioIdVisto; if(uid) verPersonaStaff(uid, 'personas');
}

// ← 01-intranet.js
function vecesAbrir(tipo, id){
  if(tipo === 'ac'){
    mostrarTabPersona('actuaciones');
    setTimeout(() => { const t = document.getElementById('ptab-actuaciones'); if(t) t.scrollIntoView({ behavior:'smooth', block:'start' }); }, 60);
    return;
  }
  const lista = window.__atencionesPersona || [];
  const a = lista.find(x => String(x.id) === String(id));
  // la última se abre para revisarla o cambiarla; las anteriores se enseñan tal como se guardaron
  if(!a || a === lista[0]){ abrirAtencionEnFicha(); return; }
  verAtencionGuardada(a);
}

// ← 01-intranet.js
function verAtencionGuardada(a){
  const ca = LANG_I === 'ca';
  const lst = (opts, v) => [].concat(v || []).filter(Boolean).map(x => escAttr(etiquetaOpt(opts, x))).join(', ');
  const fila = (t, v) => v ? `<div class="panel-stat-row" style="align-items:flex-start;"><span>${t}</span><span style="text-align:right;"><strong>${v}</strong></span></div>` : '';
  const f = a.creado_en ? new Date(a.creado_en).toLocaleString(TI[LANG_I].localeFecha, { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
  const cuerpo = [
    fila(acL('Atendió', 'Va atendre'), escAttr(nombreTecnico(a.creado_por_email || ''))),
    fila(acL('Duración', 'Durada'), a.duracion_minutos ? a.duracion_minutos + ' min' : ''),
    fila(acL('Prestaciones', 'Prestacions'), lst(PRESTACIONES_OPTS, a.prestaciones)),
    fila(acL('Trámites Bretxa', 'Tràmits Bretxa'), lst(TRAMITES_BRETXA_OPTS, a.tramites_bretxa)),
    fila(acL('Derivación a programas', 'Derivació a programes'), lst(PROGRAMAS_OPTS, a.derivacion_programas)),
    fila(acL('Talleres', 'Tallers'), lst(TALLERES_OPTS, a.talleres)),
    fila('ETHOS', lst(ETHOS_OPTS, a.ethos)),
    fila(acL('Derivación', 'Derivació'), lst(DERIVACION_OPTS, a.derivacion)),
    fila(acL('Emprendeduría', 'Emprenedoria'), lst(EMPRENDEDURIA_OPTS, a.emprendeduria)),
    fila(acL('Ha encontrado trabajo', 'Ha trobat feina'), a.encontro_trabajo ? trabajoEtiqueta(a.encontro_trabajo) : ''),
    fila(acL('Cómo nos conoció', 'Com ens va conèixer'), lst(COMO_CONOCIO_OPTS, a.como_conocio)),
    fila(acL('Necesidades no catalogadas', 'Necessitats no catalogades'), escAttr(a.necesidades_no_catalogadas || '')),
    fila(acL('Observaciones', 'Observacions'), typeof a.notas === 'string' && !/^\\x|^enc:/.test(a.notas) ? escAttr(a.notas) : '')
  ].join('') || `<div class="empty-note">${acL('Esta ficha no tiene datos marcados.', 'Aquesta fitxa no té dades marcades.')}</div>`;
  const ov = document.createElement('div'); ov.id = 'at-vista-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', acL('Ficha de atención', 'Fitxa d\'atenció'));
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  ov.addEventListener('keydown', e => { if(e.key === 'Escape') ov.remove(); });
  ov.innerHTML = `<div class="panel-card" style="width:100%;max-width:520px;max-height:88vh;overflow:auto;background:var(--card,#fff);margin:0;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><h3 style="margin:0;">📋 ${acL('Ficha de atención', 'Fitxa d\'atenció')}</h3><button class="link-btn" aria-label="${acL('Cerrar', 'Tancar')}" onclick="document.getElementById('at-vista-ov').remove()">✕</button></div>
    <p class="subtle" style="margin:4px 0 10px;">${escAttr(f)}</p>
    ${cuerpo}
    <p class="subtle" style="font-size:12px;margin:12px 0 0;">${acL('Es una ficha anterior: se enseña tal como se guardó. Para cambiar datos, usa la ficha de atención más reciente.', 'És una fitxa anterior: es mostra tal com es va desar. Per canviar dades, fes servir la fitxa d\'atenció més recent.')}</p>
    <button class="primary-btn" style="margin-top:10px;" onclick="document.getElementById('at-vista-ov').remove();abrirAtencionEnFicha()">📋 ${acL('Ir a la ficha de atención actual', 'Anar a la fitxa d\'atenció actual')}</button>
  </div>`;
  document.body.appendChild(ov);
  setTimeout(() => { const b = ov.querySelector('.link-btn'); if(b) b.focus(); }, 30);
}

// ← 01-intranet.js
function infRegPorPersona(ev){
  const m = {};
  ev.forEach(e => { const k = e.uid || ('n:' + normTxt(e.nombre)); if(k === 'n:') return;
    const x = m[k] = m[k] || { k, nombre: e.nombre || '', at: 0, ac: 0, h: 0, fechas: [], tecs: new Set() };
    if(!x.nombre && e.nombre) x.nombre = e.nombre;
    x[e.tipo === 'atencion' ? 'at' : (e.tipo === 'historico' ? 'h' : 'ac')]++; x.fechas.push(e); if(e.tec) x.tecs.add(e.tec); });
  return Object.values(m).map(x => Object.assign(x, { total: x.at + x.ac + x.h, primera: x.fechas[0].fecha, ultima: x.fechas[x.fechas.length - 1].fecha })).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
}

// ← 01-intranet.js
function infRegTramos(pp){
  const t = [[1, 1, acL('1 vez', '1 vegada')], [2, 5, acL('de 2 a 5 veces', 'de 2 a 5 vegades')], [6, 10, acL('de 6 a 10 veces', 'de 6 a 10 vegades')], [11, 20, acL('de 11 a 20 veces', 'd\'11 a 20 vegades')], [21, 1e9, acL('más de 20 veces', 'més de 20 vegades')]];
  return t.map(([a, b, txt]) => ({ txt, n: pp.filter(p => p.total >= a && p.total <= b).length }));
}

// ← 01-intranet.js
function infRegTextoMemoria(ev, pp){
  const f = window.__infReg, nAt = ev.filter(e => e.tipo === 'atencion').length, nH = ev.filter(e => e.tipo === 'historico').length, nAc = ev.length - nAt - nH;
  const okF = ev.find(e => Number(e.fecha.slice(0, 4)) >= 2000);
  const desdeTxt = f.desde <= '1990-01-01' && okF ? okF.fecha : f.desde;
  const fd = d => new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const media = pp.length ? (ev.length / pp.length) : 0, rep = pp.filter(p => p.total > 1).length, mas10 = pp.filter(p => p.total > 10).length;
  const pct = n => pp.length ? Math.round(n / pp.length * 100) : 0;
  const tr = infRegTramos(pp).filter(x => x.n).map(x => `${x.n} ${x.n === 1 ? 'persona atendida' : 'personas atendidas'} ${x.txt}`).join('; ');
  return `Del ${f.desde <= '1990-01-01' ? 'inicio del servicio (' + desdeTxt.slice(0, 4) + ')' : fd(f.desde)} al ${fd(f.hasta || isoLocal())}, el servicio de Associació Logos realizó ${ev.length} intervenciones (${nH ? nH + ' registradas en el histórico anterior a la plataforma, ' : ''}${nAt} ${nAt === 1 ? 'atención' : 'atenciones'} y ${nAc} ${nAc === 1 ? 'actuación' : 'actuaciones'}) a ${pp.length} ${pp.length === 1 ? 'persona' : 'personas distintas'}, con una media de ${media.toLocaleString('es-ES', { maximumFractionDigits: 1 })} intervenciones por persona. `
    + `El ${pct(rep)} % de las personas (${rep}) fue atendida en más de una ocasión${mas10 ? `, y ${mas10} ${mas10 === 1 ? 'persona recibió' : 'personas recibieron'} un acompañamiento intensivo de más de 10 intervenciones` : ''}. `
    + `Distribución por número de intervenciones: ${tr}. `
    + `Cada intervención queda registrada con fecha, profesional y tipo, y puede consultarse en el registro detallado adjunto.`;
}

// ← 01-intranet.js
function infRegCopiarMemoria(btn){
  const t = document.getElementById('inf-reg-memoria').innerText;
  const ok = () => { btn.textContent = '✅ ' + acL('Copiado', 'Copiat'); setTimeout(() => { btn.textContent = '📋 ' + acL('Copiar texto', 'Copiar text'); }, 1800); };
  if(navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => {}); else { const r = document.createRange(); r.selectNodeContents(document.getElementById('inf-reg-memoria')); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy'); ok(); }
}

// ← 01-intranet.js
const INF_PP_PRIMERO = 10, INF_PP_PASO = 20;

// ← 01-intranet.js
function infRegPersonaHtml(p){ return `<details class="inf-reg-p" data-n="${escAttr(p.nombre)}"><summary><span class="inf-reg-pn">${escAttr(p.nombre || '—')}</span><span class="inf-reg-pt"><b>${p.total}</b> ${p.total === 1 ? acL('vez', 'vegada') : acL('veces', 'vegades')} <small>(${p.h ? p.h + ' ' + acL('hist.', 'hist.') + ' · ' : ''}${p.at} ${acL('aten.', 'aten.')} · ${p.ac} ${acL('actu.', 'actu.')})</small></span></summary>
        <ol class="veces-lista" reversed>${p.fechas.slice().reverse().map(e => `<li><span class="veces-f">${e.soloAnio ? e.fecha.slice(0, 4) : new Date(e.fecha + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short', year: 'numeric' })}</span><span class="veces-t ${e.tipo === 'atencion' ? 'at' : (e.tipo === 'historico' ? 'h' : 'ac')}">${e.tipo === 'atencion' ? '📋 ' + acL('Atención', 'Atenció') : (e.tipo === 'historico' ? '🗂️ ' + escAttr(e.cat) : '📝 ' + escAttr(e.cat || acL('Actuación', 'Actuació')))}</span><span class="veces-tec">${escAttr(nombreTecnico(e.tec) || e.tec || '')}</span></li>`).join('')}</ol></details>`; }

// ← 01-intranet.js
function infRegListaPintar(){
  const st = window.__infPP; if(!st) return;
  const cont = document.getElementById('inf-reg-pp'); if(!cont) return;
  const tr = st.tramo == null ? null : [[1, 1], [2, 5], [6, 10], [11, 20], [21, 1e9]][st.tramo];
  const q = normTxt(st.q || '');
  const lista = st.pp.filter(p => (!tr || (p.total >= tr[0] && p.total <= tr[1])) && (!q || normTxt(p.nombre || '').includes(q)));
  const ver = lista.slice(0, st.limite);
  cont.innerHTML = ver.map(infRegPersonaHtml).join('') || `<div class="empty-note">${st.pp.length ? acL('Nadie coincide con la búsqueda.', 'Ningú coincideix amb la cerca.') : acL('Sin registros en estas fechas.', 'Sense registres en aquestes dates.')}</div>`;
  const info = document.getElementById('inf-reg-info');
  if(info) info.textContent = lista.length ? acL(`Mostrando ${ver.length} de ${lista.length}${lista.length !== st.pp.length ? ' (filtradas)' : ''} · las más atendidas primero`, `Es mostren ${ver.length} de ${lista.length}${lista.length !== st.pp.length ? ' (filtrades)' : ''} · les més ateses primer`) : '';
  const mas = document.getElementById('inf-reg-mas');
  if(mas){
    const quedan = lista.length - ver.length;
    mas.innerHTML = (quedan > 0 ? `<button type="button" class="link-btn" onclick="infRegMas(${INF_PP_PASO})">➕ ${acL('Ver', 'Veure')} ${Math.min(INF_PP_PASO, quedan)} ${acL('más', 'més')}</button><button type="button" class="link-btn" onclick="infRegMas(1e9)">${acL('Ver todas', 'Veure-les totes')} (${lista.length})</button>` : '')
      + (st.limite > INF_PP_PRIMERO && ver.length > INF_PP_PRIMERO ? `<button type="button" class="link-btn" onclick="infRegMas(0)">➖ ${acL('Ver menos', 'Veure\'n menys')}</button>` : '');
  }
}

// ← 01-intranet.js
function infRegListaIniciar(pp){ window.__infPP = { pp: pp.slice().sort((a, b) => b.total - a.total || String(a.nombre || '').localeCompare(String(b.nombre || ''))), q: '', tramo: null, limite: INF_PP_PRIMERO }; infRegListaPintar(); }

// ← 01-intranet.js
function infRegMas(n){ const st = window.__infPP; if(!st) return; st.limite = n ? st.limite + n : INF_PP_PRIMERO; infRegListaPintar(); }

// ← 01-intranet.js
function infRegTramo(k){
  const st = window.__infPP; if(!st) return;
  st.tramo = st.tramo === k ? null : k; st.limite = INF_PP_PRIMERO;
  document.querySelectorAll('.inf-reg-tramos button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.t) === st.tramo)));
  infRegListaPintar();
}

// ← 01-intranet.js
function infRegFiltrarPersonas(q){
  const st = window.__infPP; if(!st) return;
  st.q = q || ''; st.limite = INF_PP_PRIMERO; infRegListaPintar();
}

// ← 01-intranet.js
async function infRegistroExcelPersonas(){
  const f = window.__infReg, ev = (f.datos || []).filter(e => !f.tec || e.tec === f.tec), pp = infRegPorPersona(ev);
  const fd = d => new Date(d + 'T00:00:00').toLocaleDateString('es-ES');
  const cab = [acL('Persona', 'Persona'), acL('Total veces atendida', 'Total vegades atesa'), acL('Histórico', 'Històric'), acL('Atenciones', 'Atencions'), acL('Actuaciones', 'Actuacions'), acL('Primera', 'Primera'), acL('Última', 'Última'), acL('Profesionales', 'Professionals'), acL('Fechas', 'Dates')];
  const filas = pp.map(p => [p.nombre || '—', p.total, p.h, p.at, p.ac, fd(p.primera), fd(p.ultima), [...p.tecs].map(e => nombreTecnico(e) || e).join(', '), p.fechas.map(e => (e.soloAnio ? e.fecha.slice(0, 4) : fd(e.fecha)) + (e.tipo === 'atencion' ? ' (at.)' : (e.tipo === 'historico' ? ' (hist.)' : ' (act.)'))).join('; ')]);
  await descargarXLSX(cab, filas, `Personas-y-veces-atendidas_${f.desde}_${f.hasta || isoLocal()}.xlsx`, acL('Por persona', 'Per persona'));
}

// ← 01-intranet.js
async function infRegistroExcel(){
  const f = window.__infReg, ev = (f.datos || []).filter(e => !f.tec || e.tec === f.tec);
  const cab = [acL('Fecha', 'Data'), acL('Tipo', 'Tipus'), acL('Persona', 'Persona'), acL('Técnico/a', 'Tècnic/a'), acL('Categoría / proyecto', 'Categoria / projecte'), acL('Detalle', 'Detall')];
  const filas = ev.map(e => [e.soloAnio ? e.fecha.slice(0, 4) : new Date(e.fecha + 'T00:00:00').toLocaleDateString('es-ES'), e.tipo === 'atencion' ? acL('Atención', 'Atenció') : (e.tipo === 'historico' ? acL('Histórico (Excel antiguo)', 'Històric (Excel antic)') : acL('Actuación', 'Actuació')), e.nombre || '', nombreTecnico(e.tec) || e.tec || '', e.cat || '', e.det || '']);
  await descargarXLSX(cab, filas, `Atenciones-y-actuaciones_${f.desde}_${f.hasta || isoLocal()}.xlsx`, acL('Atenciones y actuaciones', 'Atencions i actuacions'));
}

// ← 01-intranet.js
const usoNom = (k, accion) => accion && k === 'cita' ? acL('Pedir una cita', 'Demanar una cita') : (USO_NOMBRES[k] ? acL(USO_NOMBRES[k][0], USO_NOMBRES[k][1]) : k);

// ← 01-intranet.js
async function usoAcompPintar(dias){
  const host = document.getElementById('uso-acomp'); if(!host) return;
  window.__usoDias = dias;
  const hasta = new Date(), desde = new Date(); desde.setDate(desde.getDate() - (dias - 1));
  host.innerHTML = `<div class="placeholder">${acL('Cargando…', 'Carregant…')}</div>`;
  const { data: d, error } = await sb.rpc('acompanya_estadisticas', { p_desde: isoLocal(desde), p_hasta: isoLocal(hasta) });
  if(error){ host.innerHTML = `<div class="auth-error">${/acompanya_estadisticas|function|schema cache/i.test(error.message || '') ? acL('Falta ejecutar el SQL-122 en Supabase.', 'Cal executar el SQL-122 a Supabase.') : escAttr(error.message)}</div>`; return; }
  const n = v => Number(v || 0).toLocaleString('es-ES');
  const tile = (num, txt, sub) => `<div class="uso-tile"><strong>${num}</strong><span>${txt}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const pct = (a, b) => b ? Math.round(a * 100 / b) + '%' : '—';
  // barras por día (todos los días del periodo, también los que no hubo nadie)
  const mapa = {}; (d.por_dia || []).forEach(x => { mapa[x.dia] = x.personas; });
  const serie = []; for(let i = 0; i < dias; i++){ const f = new Date(desde); f.setDate(f.getDate() + i); const k = isoLocal(f); serie.push([k, mapa[k] || 0]); }
  const max = Math.max(1, ...serie.map(x => x[1]));
  const barras = `<div class="uso-barras" role="img" aria-label="${acL('Personas que usaron la app cada día', 'Persones que van fer servir l\'app cada dia')}">${serie.map(([k, v]) => `<span class="uso-b" style="height:${Math.max(v ? 6 : 2, Math.round(v * 100 / max))}%" title="${new Date(k + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}: ${v}"></span>`).join('')}</div>
    <div class="uso-ejes"><span>${new Date(serie[0][0] + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span><span>${acL('máx.', 'màx.')} ${max} ${acL('personas en un día', 'persones en un dia')}</span><span>${acL('hoy', 'avui')}</span></div>`;
  const lista = (rows, k, campo, sufijo, accion) => rows && rows.length ? rows.map(r => barRow(escAttr(usoNom(r[k], accion)), Number(r[campo] || 0), Number(rows[0][campo] || 0))).join('') : `<div class="empty-note">${acL('Todavía no hay datos en este periodo.', 'Encara no hi ha dades en aquest període.')}</div>`;
  const sigDesde = d.seguimiento_desde ? new Date(d.seguimiento_desde + 'T00:00:00').toLocaleDateString('es-ES') : null;
  host.innerHTML = `
    <div class="uso-per">${[[7, '7 días', '7 dies'], [30, '30 días', '30 dies'], [90, '3 meses', '3 mesos'], [365, '1 año', '1 any']].map(([x, es, ca]) => `<button type="button" class="est-cat${x === dias ? ' on' : ''}" onclick="usoAcompPintar(${x})">${acL(es, ca)}</button>`).join('')}
      <button type="button" class="link-btn" style="margin-left:auto;" onclick="usoAcompExcel()">⬇️ Excel</button></div>
    <h4 style="margin:12px 0 6px;">👤 ${acL('Cuentas', 'Comptes')}</h4>
    <div class="uso-tiles">
      ${tile(n(d.cuentas_total), acL('personas con cuenta', 'persones amb compte'))}
      ${tile(n(d.cuentas_nuevas), acL('cuentas nuevas en el periodo', 'comptes nous en el període'))}
      ${tile(n(d.han_entrado_alguna_vez), acL('han entrado alguna vez', 'han entrat alguna vegada'), pct(d.han_entrado_alguna_vez, d.cuentas_total) + ' ' + acL('de las cuentas', 'dels comptes'))}
      ${tile(n(d.nunca_han_entrado), acL('nunca han entrado', 'no han entrat mai'), acL('p. ej. alta presencial sin usar la app', 'p. ex. alta presencial sense fer servir l\'app'))}
    </div>
    <h4 style="margin:16px 0 6px;">📱 ${acL('Uso en el periodo', 'Ús en el període')}</h4>
    <div class="uso-tiles">
      ${tile(n(d.personas_activas), acL('personas han usado la app', 'persones han fet servir l\'app'))}
      ${tile(n(d.vuelven), acL('han vuelto otro día', 'han tornat un altre dia'), pct(d.vuelven, d.personas_activas))}
      ${tile(n(d.activas_7d), acL('últimos 7 días', 'últims 7 dies'))}
      ${tile(n(d.activas_30d), acL('últimos 30 días', 'últims 30 dies'))}
    </div>
    ${barras}
    <div class="uso-cols">
      <div><h4 style="margin:16px 0 6px;">✅ ${acL('Qué hacen desde la app', 'Què fan des de l\'app')} <small class="subtle">(${acL('veces', 'vegades')})</small></h4>${lista(d.acciones, 'accion', 'veces', '', true)}</div>
      <div><h4 style="margin:16px 0 6px;">🧭 ${acL('Qué apartados abren', 'Quins apartats obren')} <small class="subtle">(${acL('personas', 'persones')})</small></h4>${lista(d.secciones, 'seccion', 'personas')}</div>
    </div>
    <p class="subtle" style="font-size:11.5px;margin:12px 0 0;">ℹ️ ${sigDesde ? acL(`El uso se cuenta desde el ${sigDesde}.`, `L'ús es compta des del ${sigDesde}.`) : acL('El uso empezará a contarse cuando se suba la versión nueva de Acompanya (v128).', 'L\'ús es començarà a comptar quan es pugi la versió nova d\'Acompanya (v128).')} ${acL('Las cuentas («han entrado alguna vez») cuentan desde siempre. El equipo de Logos no cuenta. Solo se guardan números por día, sin nombres.', 'Els comptes («han entrat alguna vegada») compten des de sempre. L\'equip de Logos no compta. Només es guarden números per dia, sense noms.')}</p>`;
  window.__usoDatos = { d, serie };
  try { activarBarras(); } catch(e){}
}

// ← 01-intranet.js
async function usoAcompExcel(){
  const x = window.__usoDatos; if(!x) return;
  if(typeof ExcelJS === 'undefined'){ alert(acL('No se ha podido preparar el Excel.', 'No s\'ha pogut preparar l\'Excel.')); return; }
  const d = x.d, wb = new ExcelJS.Workbook(), neg = { bold: true };
  const r = wb.addWorksheet(acL('Resumen', 'Resum'));
  r.columns = [{ width: 46 }, { width: 14 }];
  r.addRow([acL('Uso de Logos Acompanya', 'Ús de Logos Acompanya')]).font = { bold: true, size: 14 };
  r.addRow([acL('Periodo', 'Període'), `${d.desde} → ${d.hasta}`]);
  [['Personas con cuenta', 'Persones amb compte', d.cuentas_total], ['Cuentas nuevas en el periodo', 'Comptes nous en el període', d.cuentas_nuevas], ['Han entrado alguna vez', 'Han entrat alguna vegada', d.han_entrado_alguna_vez],
   ['Nunca han entrado', 'No han entrat mai', d.nunca_han_entrado], ['Personas que han usado la app en el periodo', 'Persones que han fet servir l\'app en el període', d.personas_activas], ['Han vuelto otro día', 'Han tornat un altre dia', d.vuelven],
   ['Activas últimos 7 días', 'Actives últims 7 dies', d.activas_7d], ['Activas últimos 30 días', 'Actives últims 30 dies', d.activas_30d], ['Días de uso (suma)', 'Dies d\'ús (suma)', d.dias_uso_total]].forEach(([es, ca, v]) => r.addRow([acL(es, ca), Number(v || 0)]));
  // filas: 3 cuentas · 5 han entrado · 7 activas · 8 vuelven
  r.addRow([]); r.addRow([acL('% de cuentas que han entrado alguna vez', '% de comptes que han entrat alguna vegada'), { formula: 'IF(B3=0,0,B5/B3)', result: d.cuentas_total ? d.han_entrado_alguna_vez / d.cuentas_total : 0 }]).getCell(2).numFmt = '0%';
  r.addRow([acL('% que vuelven otro día', '% que tornen un altre dia'), { formula: 'IF(B7=0,0,B8/B7)', result: d.personas_activas ? d.vuelven / d.personas_activas : 0 }]).getCell(2).numFmt = '0%';
  const dd = wb.addWorksheet(acL('Por día', 'Per dia')); dd.columns = [{ header: acL('Día', 'Dia'), width: 14 }, { header: acL('Personas', 'Persones'), width: 12 }]; dd.getRow(1).font = neg;
  x.serie.forEach(([k, v]) => { const [y, m, dd2] = k.split('-').map(Number); dd.addRow([new Date(Date.UTC(y, m - 1, dd2)), v]); });   // fecha sin hora: sin saltos por la zona horaria dd.getColumn(1).numFmt = 'dd/mm/yyyy';
  dd.addRow([acL('Total días-persona', 'Total dies-persona'), { formula: `SUM(B2:B${x.serie.length + 1})`, result: x.serie.reduce((a, b) => a + b[1], 0) }]).font = neg;
  const ac = wb.addWorksheet(acL('Qué hacen', 'Què fan')); ac.columns = [{ header: acL('Acción', 'Acció'), width: 34 }, { header: acL('Veces', 'Vegades'), width: 10 }, { header: acL('Personas', 'Persones'), width: 10 }]; ac.getRow(1).font = neg;
  (d.acciones || []).forEach(a => ac.addRow([usoNom(a.accion, true), a.veces, a.personas]));
  const se = wb.addWorksheet(acL('Apartados', 'Apartats')); se.columns = [{ header: acL('Apartado', 'Apartat'), width: 34 }, { header: acL('Personas', 'Persones'), width: 10 }]; se.getRow(1).font = neg;
  (d.secciones || []).forEach(a => se.addRow([usoNom(a.seccion), a.personas]));
  const buf = await wb.xlsx.writeBuffer();
  descargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `uso-logos-acompanya-${d.desde}-a-${d.hasta}.xlsx`);
}

// ← 01-intranet.js
async function renderInformesScreen(){
  const cont = document.getElementById('informes-content');
  const t = TI[LANG_I];
  cont.innerHTML = `<div class="placeholder">${t.cargando}</div>`;
  const atNuevos = await statsAtencionNuevos(null, null);

  const [porSexo, porNacionalidad, depDis, situFam, tramEstado, interesesForm, satisfaccion, prestaciones, tramitesBretxa, derivacion, emprendeduria, comoConocio, actTotal, actResultado, actCategoria, actDerivado, proyectosRes, proyectoParticipantesRes, cursosStatsRes, inscripcionesCountRes, entregasEstadoRes] = await Promise.all([
    sb.from('stats_por_sexo').select('*'),
    sb.from('stats_por_nacionalidad').select('*'),
    sb.from('stats_dependencia_discapacidad').select('*').maybeSingle(),
    sb.from('stats_situaciones_familiares').select('*').maybeSingle(),
    sb.from('stats_tramites_por_estado').select('*'),
    sb.from('stats_intereses_formativos').select('*'),
    sb.from('stats_satisfaccion').select('*').maybeSingle(),
    sb.from('stats_prestaciones').select('*'),
    sb.from('stats_tramites_bretxa').select('*'),
    sb.from('stats_derivacion').select('*'),
    sb.from('stats_emprendeduria').select('*'),
    sb.from('stats_como_conocio').select('*'),
    sb.from('stats_actuaciones_total').select('*').maybeSingle(),
    sb.from('stats_actuaciones_resultado').select('*'),
    sb.from('stats_actuaciones_categoria').select('*'),
    sb.from('stats_actuaciones_derivado').select('*'),
    sb.from('proyectos').select('id, nombre, estado'),
    sb.from('proyecto_participantes').select('proyecto_id, rol, usuario_id, tecnico_email').then(dedupPart),
    sb.from('cursos').select('id, estado'),
    sb.from('cursos_inscripciones').select('id', { count:'exact', head:true }).eq('estado', 'inscrito'),
    sb.from('curso_actividad_entregas').select('estado')
  ]);

  const dd = depDis.data || {}; const sf = situFam.data || {}; const sat = satisfaccion.data || {};

  const filaLista = (rows, labelKey, totalKey) => (rows && rows.length)
    ? rows.map(r => `<div class="panel-stat-row"><span>${r[labelKey] || '—'}</span><span><strong>${r[totalKey]}</strong></span></div>`).join('')
    : `<div class="empty-note">${t.sinDatos}</div>`;

  const graficoBarras = (rows, labelKey, totalKey) => {
    if(!rows || !rows.length) return `<div class="empty-note">${t.sinDatos}</div>`;
    const max = Math.max(...rows.map(r => r[totalKey]));
    return rows.map(r => barRow(r[labelKey] || '—', r[totalKey], max)).join('');
  };

  const graficoCircular = (datos, colores) => {
    const total = datos.reduce((s,d) => s + d.value, 0);
    if(!total) return `<div class="empty-note">${t.sinDatos}</div>`;
    const radio = 48, circunferencia = 2 * Math.PI * radio;
    let acumulado = 0;
    const segmentos = datos.map((d, i) => {
      const frac = d.value / total;
      const dash = frac * circunferencia;
      const offset = -acumulado * circunferencia;
      acumulado += frac;
      const color = colores[i % colores.length];
      return `<circle cx="65" cy="65" r="${radio}" fill="none" stroke="${color}" stroke-width="20" stroke-dasharray="${dash} ${circunferencia - dash}" stroke-dashoffset="${offset}" transform="rotate(-90 65 65)"/>`;
    }).join('');
    const leyenda = datos.map((d, i) => `<span style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--ink);"><span style="width:10px;height:10px;border-radius:3px;background:${colores[i % colores.length]};flex-shrink:0;"></span>${d.label} — ${d.value} (${Math.round(d.value/total*100)}%)</span>`).join('');
    return `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
      <svg width="120" height="120" viewBox="0 0 130 130" style="flex-shrink:0;">
        <circle cx="65" cy="65" r="${radio}" fill="none" stroke="var(--line)" stroke-width="20"/>
        ${segmentos}
        <text x="65" y="61" text-anchor="middle" font-size="18" font-weight="700" fill="var(--navy-dark)" font-family="Georgia,serif">${total}</text>
        <text x="65" y="76" text-anchor="middle" font-size="9" fill="var(--ink-soft)">total</text>
      </svg>
      <div style="display:flex;flex-direction:column;gap:8px;">${leyenda}</div>
    </div>`;
  };

  const totalActStats = actTotal.data ? actTotal.data.total_actuaciones : 0;
  const resultadoMap = {};
  (actResultado.data || []).forEach(r => { resultadoMap[r.resultado] = r.total; });
  const resultadosHtml = graficoCircular([
    { label: t.conseguido, value: resultadoMap.conseguido || 0 },
    { label: t.enTramite, value: resultadoMap.en_tramite || 0 },
    { label: t.noConseguido, value: resultadoMap.no_conseguido || 0 }
  ].filter(d => d.value > 0), ['var(--good)', 'var(--gold)', 'var(--alert)']);
  const categoriaHtml = filaLista(actCategoria.data, 'categoria', 'total');
  const derivadoHtml = filaLista(actDerivado.data, 'derivado_a', 'total');

  const proyectosLista = proyectosRes.data || [];
  const conteoPorProyecto = {};
  (proyectoParticipantesRes.data || []).forEach(pp => {
    if(!conteoPorProyecto[pp.proyecto_id]) conteoPorProyecto[pp.proyecto_id] = { beneficiarios: 0, profesionales: 0 };
    conteoPorProyecto[pp.proyecto_id][pp.rol === 'profesional' ? 'profesionales' : 'beneficiarios']++;
  });
  const proyectosActivos = proyectosLista.filter(pr => pr.estado === 'activo').length;
  // Personas por proyecto contando TODAS las vías: inscritas, actuaciones de proyecto y derivación en la ficha de atención
  const [actProyRes, atDerivRes] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('actuaciones').select('id, usuario_id, categoria').in('categoria', PROYECTOS_LOGOS).range(a, b)).catch(() => ({ data: [] })),
    traerTodoPaginado((a, b) => sb.from('atenciones').select('id, usuario_id, nombre_referencia, derivacion_programas').not('derivacion_programas', 'is', null).range(a, b)).catch(() => ({ data: [] }))
  ]);
  const vincTodos = proyVinculos({ participaciones: proyectoParticipantesRes.data || [], actuaciones: actProyRes.data || [], atenciones: atDerivRes.data || [], proyectos: proyectosLista });
  proyectosLista.forEach(pr => { if(!vincTodos.some(e => e.proyectoId === pr.id)) vincTodos.push({ nombre: pr.nombre, proyectoId: pr.id, estado: pr.estado, personas: new Set(), fuente: { inscrita: new Set(), actuacion: new Set(), derivacion: new Set() } }); });
  const personasEnProyectos = new Set(); vincTodos.forEach(e => e.personas.forEach(k => personasEnProyectos.add(k)));
  const totalBeneficiariosProyectos = personasEnProyectos.size;
  const maxProy = Math.max(1, ...vincTodos.map(e => e.personas.size));
  const proyectosResumenHtml = vincTodos.length
    ? vincTodos.map(e => `<div class="proy-st"><div class="proy-st-f"><span><strong>${escAttr(e.nombre)}</strong>${e.estado && e.estado !== 'activo' ? ` <span class="chip off" style="font-size:9px;">${escAttr(e.estado)}</span>` : ''}${!e.proyectoId ? ` <span class="chip" style="font-size:9px;">${acL('sin ficha de proyecto', 'sense fitxa de projecte')}</span>` : ''}</span><span><strong>${e.personas.size}</strong> ${acL('personas', 'persones')}</span></div>
        <div class="proy-st-b"><i style="width:${Math.round(e.personas.size / maxProy * 100)}%"></i></div><div class="proy-st-c">${proyFuentesChips(e, false)}</div></div>`).join('')
    : `<div class="empty-note">${LANG_I==='ca'?'Encara no hi ha projectes.':'Todavía no hay proyectos.'}</div>`;

  // Formación (Aula Virtual): estadísticas propias, separadas de Proyectos
  const cursosLista = cursosStatsRes.data || [];
  const totalCursos = cursosLista.length;
  const cursosPorEstadoCount = {};
  cursosLista.forEach(c => { cursosPorEstadoCount[c.estado] = (cursosPorEstadoCount[c.estado] || 0) + 1; });
  const totalInscripciones = inscripcionesCountRes.count || 0;
  const entregasLista = entregasEstadoRes.data || [];
  const entregasAprobadas = entregasLista.filter(e => e.estado === 'aprobado').length;
  const entregasCorreccion = entregasLista.filter(e => e.estado === 'necesita_correccion').length;
  const entregasPendientes = entregasLista.length - entregasAprobadas - entregasCorreccion;
  const textoEstadoCursoInf = {
    preparacion: LANG_I==='ca' ? 'Preparació' : 'Preparación',
    inscripcion: LANG_I==='ca' ? 'Inscripció' : 'Inscripción',
    activo: LANG_I==='ca' ? 'Actiu' : 'Activo',
    finalizado: LANG_I==='ca' ? 'Finalitzat' : 'Finalizado',
    cerrado: LANG_I==='ca' ? 'Tancat' : 'Cerrado'
  };
  const cursosPorEstadoHtml = Object.keys(textoEstadoCursoInf)
    .filter(k => cursosPorEstadoCount[k])
    .map(k => `<div class="panel-stat-row"><span>${textoEstadoCursoInf[k]}</span><span><strong>${cursosPorEstadoCount[k]}</strong></span></div>`).join('')
    || `<div class="empty-note">${t.sinDatos}</div>`;

  setTimeout(() => infRegistroPintar(), 0);
  cont.innerHTML = `
    ${estadisticasCtaHtml()}
    <div class="inf-menu" role="tablist" aria-label="${acL('Categorías', 'Categories')}">
      <span class="inf-menu-t">👇 ${acL('O abre solo la categoría que necesites:', 'O obre només la categoria que necessitis:')}</span>
      ${[['anio', '📅', 'Por año y por mes', 'Per any i per mes'], ['reg', '📋', 'Atenciones y actuaciones', 'Atencions i actuacions'], ['proy', '📁', 'Proyectos', 'Projectes'], ['form', '🎓', 'Formación', 'Formació'], ['pers', '👥', 'Personas atendidas', 'Persones ateses'], ['app', '📱', 'Uso de Logos Acompanya', 'Ús de Logos Acompanya']].map(([k, ic, es, ca]) => `<button type="button" class="est-cat" data-icat="${k}" onclick="infCat('${k}')">${ic} ${acL(es, ca)}</button>`).join('')}
    </div>
    <details class="pide inf-cat" data-icat="anio" ontoggle="if(this.open && !this.dataset.c){ this.dataset.c = 1; alcancePersonasPintar('inf-alcance'); } if(this.open) activarBarras();"><summary>📅 ${acL('Personas atendidas por año, altas por mes e histórico por servicio', 'Persones ateses per any, altes per mes i històric per servei')}</summary><div id="inf-alcance"><div class="placeholder">${TI[LANG_I].cargando}</div></div></details>
    <details class="pide inf-cat" data-icat="reg" ontoggle="if(this.open) activarBarras();"><summary>📋 ${acL('Atenciones y actuaciones (todas las veces)', 'Atencions i actuacions (totes les vegades)')}</summary>
    <div class="panel-card inf-reg" id="inf-registro" style="margin-bottom:20px;"><div class="placeholder">${t.cargando}</div></div>
    </details>

    <details class="pide inf-cat" data-icat="app" ontoggle="if(this.open && !this.dataset.c){ this.dataset.c = 1; usoAcompPintar(30); }"><summary>📱 ${acL('Uso de Logos Acompanya (personas que usan la app)', 'Ús de Logos Acompanya (persones que fan servir l\'app)')}</summary>
    <div class="panel-card" id="uso-acomp" style="margin-bottom:20px;"><div class="placeholder">${t.cargando}</div></div>
    </details>

    <details class="pide inf-cat" data-icat="proy" ontoggle="if(this.open) activarBarras();"><summary>📁 ${LANG_I==='ca'?'Projectes':'Proyectos'}</summary>
    <div class="panel-card" style="margin-bottom:20px;">
      <div class="panel-stat-row"><span>${LANG_I==='ca'?'Projectes actius':'Proyectos activos'}</span><span><strong>${proyectosActivos}</strong> / ${proyectosLista.length}</span></div>
      <div class="panel-stat-row"><span>${LANG_I==='ca'?'Persones diferents en projectes':'Personas distintas en proyectos'}</span><span><strong>${totalBeneficiariosProyectos}</strong></span></div>
      <p class="subtle" style="font-size:11.5px;margin:4px 0 8px;">${acL('Cuenta a cada persona inscrita en el proyecto, con actuaciones del proyecto o derivada desde su ficha de atención.', 'Compta cada persona inscrita al projecte, amb actuacions del projecte o derivada des de la seva fitxa d\'atenció.')}</p>
      ${proyectosResumenHtml}
    </div>
    </details>

    <details class="pide inf-cat" data-icat="form" ontoggle="if(this.open) activarBarras();"><summary>🎓 ${LANG_I==='ca'?'Formació (Aula Virtual)':'Formación (Aula Virtual)'}</summary>
    <div class="cards-grid" style="margin-bottom:20px;">
      <div class="panel-card">
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Cursos totals':'Cursos totales'}</span><span><strong>${totalCursos}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Inscripcions actives':'Inscripciones activas'}</span><span><strong>${totalInscripciones}</strong></span></div>
        ${cursosPorEstadoHtml}
      </div>
      <div class="panel-card">
        <h3>${LANG_I==='ca'?"Entregues d'activitats":'Entregas de actividades'}</h3>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Total entregues':'Total entregas'}</span><span><strong>${entregasLista.length}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Aprovades':'Aprobadas'}</span><span><strong style="color:var(--good);">${entregasAprobadas}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Necessiten correcció':'Necesitan corrección'}</span><span><strong style="color:var(--alert);">${entregasCorreccion}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Pendents de revisar':'Pendientes de revisar'}</span><span><strong>${entregasPendientes}</strong></span></div>
      </div>
      <div class="panel-card"><h3>${t.interesesFormativos}</h3>${graficoCircular((interesesForm.data||[]).map(r => ({label: r.interes || '—', value: r.total})), ['var(--navy)', 'var(--gold)', '#888780', 'var(--good)', '#B5651D'])}</div>
    </div>
    </details>

    <details class="pide inf-cat" data-icat="pers" ontoggle="if(this.open) activarBarras();"><summary>👥 ${LANG_I==='ca'?'Persones ateses':'Personas atendidas'}</summary>
    <div id="inf-total"></div>
    <div class="cards-grid" style="margin-bottom:24px;">
      <div class="panel-card" id="inf-sexo"><h3>${t.porSexo}</h3><div class="placeholder">${t.cargando}</div></div>
      <div class="panel-card" id="inf-edad"><h3>${LANG_I==='ca'?'Per edat':'Por edad'}</h3><div class="placeholder">${t.cargando}</div></div>
      <div class="panel-card" id="inf-nac"><h3>${t.porNacionalidad}</h3><div class="placeholder">${t.cargando}</div></div>
      <div class="panel-card" id="inf-depdis">
        <h3>${t.dependenciaDiscapacidad}</h3>
        <div class="panel-stat-row"><span>${t.conDependencia}</span><span><strong>${dd.con_dependencia_reconocida || 0}</strong></span></div>
        <div class="panel-stat-row"><span>${t.conDiscapacidad}</span><span><strong>${dd.con_discapacidad_reconocida || 0}</strong></span></div>
      </div>
      <div class="panel-card" id="inf-familia">
        <h3>${t.situFamiliares}</h3>
        <div class="panel-stat-row"><span>${t.monoparentales}</span><span><strong>${sf.monoparentales || 0}</strong></span></div>
        <div class="panel-stat-row"><span>${t.familiasNumerosas}</span><span><strong>${sf.numerosas || 0}</strong></span></div>
        <div class="panel-stat-row"><span>${t.conHijosCargo}</span><span><strong>${sf.con_hijos_a_cargo || 0}</strong></span></div>
        <div class="panel-stat-row"><span>${t.enDesempleo}</span><span><strong>${sf.en_desempleo || 0}</strong></span></div>
        <div class="panel-stat-row"><span>${t.violenciaGenero}</span><span><strong>${sf.violencia_genero || 0}</strong></span></div>
        <div class="panel-stat-row"><span>${t.dificultadesEmocionales}</span><span><strong>${sf.dificultades_emocionales || 0}</strong></span></div>
      </div>
      <div class="panel-card">
        <h3>${t.satisfaccionTitulo}</h3>
        <div class="panel-stat-row"><span>${t.mediaGlobal}</span><span><strong>${sat.media_global || '—'} / 5</strong></span></div>
        <div class="panel-stat-row"><span>${t.respuestasRecibidas}</span><span><strong>${sat.total_respuestas || 0}</strong></span></div>
      </div>
      <div class="panel-card" id="inf-tram"><h3>${t.tramitesPorEstado}</h3>${(tramEstado.data||[]).length ? graficoCircular((tramEstado.data||[]).map(r => ({label: r.estado || '—', value: r.total})), ['var(--gold)', 'var(--navy)', 'var(--good)']) : `<div class="placeholder">${t.cargando}</div>`}</div>
      <div class="panel-card"><h3>${t.prestacionesEconomicas}</h3>${graficoCircular((prestaciones.data||[]).map(r => ({label: etiquetaOpt(PRESTACIONES_OPTS, r.prestacion) || '—', value: r.total})), ['var(--navy)', 'var(--gold)', '#888780', 'var(--good)', '#B5651D'])}</div>
      <div class="panel-card"><h3>${t.tramitesBretxaTitulo}</h3>${graficoCircular((tramitesBretxa.data||[]).map(r => ({label: etiquetaOpt(TRAMITES_BRETXA_OPTS, r.tramite) || '—', value: r.total})), ['var(--navy)', 'var(--gold)', '#888780', 'var(--good)', '#B5651D'])}</div>
      <div class="panel-card"><h3>${t.derivacionRecursos}</h3>${graficoCircular(sumarMulti(derivacion.data, 'derivacion', DERIVACION_OPTS), ['var(--navy)', 'var(--gold)', '#888780', 'var(--good)', '#B5651D'])}</div>
      <div class="panel-card"><h3>${t.emprendeduriaTitulo}</h3>${graficoCircular((emprendeduria.data||[]).map(r => ({label: etiquetaOpt(EMPRENDEDURIA_OPTS, r.accion) || '—', value: r.total})), ['var(--navy)', 'var(--gold)', '#888780', 'var(--good)', '#B5651D'])}</div>
      <div class="panel-card"><h3>${t.comoConocioTitulo}</h3>${graficoCircular(sumarMulti(comoConocio.data, 'como_conocio', COMO_CONOCIO_OPTS), ['var(--navy)', 'var(--gold)', '#888780', 'var(--good)', '#B5651D'])}</div>
      ${bloqueAtencionNuevos(atNuevos)}
      <p class="subtle" style="grid-column:1/-1;margin:4px 0 0;font-size:12px;">ℹ️ ${LANG_I==='ca' ? 'Prestacions, tràmits de Bretxa, derivacions, emprenedoria i com ens coneixen surten de les atencions registrades a la plataforma (l\'històric en paper no té aquestes dades).' : 'Prestaciones, trámites de Bretxa, derivaciones, emprendeduría y cómo nos conocen salen de las atenciones registradas en la plataforma (el histórico en papel no tiene estos datos).'}</p>
      <div class="panel-card"><h3>${t.resultadosActuaciones}</h3><p class="subtle" style="margin:0 0 8px;">${totalActStats} ${t.actuacionesRegistradasTotal}</p>${resultadosHtml}</div>
      <div class="panel-card"><h3>${t.actuacionesPorCategoria}</h3>${categoriaHtml}</div>
      <div class="panel-card"><h3>${t.derivacionesDeActuaciones}</h3>${derivadoHtml}</div>
    </div>
    </details>
  `;
  activarBarras();
  infPerfilTodas();
}

// ← 01-intranet.js
function estadisticasCtaHtml(){
  return `<div class="est-cta">
    <div class="est-cta-t"><strong>📊 ${acL('Estadísticas por categoría', 'Estadístiques per categoria')}</strong><span>${acL('Sexo, edad, nacionalidad, municipio, áreas y año. Eliges la categoría y sale solo esa.', 'Sexe, edat, nacionalitat, municipi, àrees i any. Tries la categoria i surt només aquesta.')}</span></div>
    <div class="est-cta-b"><button class="est-cta-btn" onclick="showScreen('personas');__personasVista='stats';renderPersonasScreen()">📊 ${acL('Ver estadísticas por categoría', 'Veure estadístiques per categoria')} →</button>
      <button class="est-cta-btn sec" onclick="showScreen('personas');__personasVista='listados';renderPersonasScreen()">📋 ${acL('Listados con nombres y Excel', 'Llistats amb noms i Excel')}</button></div></div>
  <div class="xl-nota">💡 ${acL('¿Quieres sacar un <strong>Excel por categoría</strong> (por sexo, edad, técnico, nacionalidad…)? Lo encuentras en <strong>Personas usuarias → 📋 Listados</strong>: eliges la categoría en los desplegables y pulsas «Excel» (o «Excel con una hoja por…»).', 'Vols treure un <strong>Excel per categoria</strong> (per sexe, edat, tècnic, nacionalitat…)? El trobes a <strong>Persones usuàries → 📋 Llistats</strong>: tries la categoria als desplegables i prems «Excel» (o «Excel amb un full per…»).')} <button class="link-btn" style="font-weight:800;" onclick="showScreen('personas');__personasVista='listados';renderPersonasScreen()">${acL('Ir a Listados', 'Anar a Llistats')} →</button></div>`;
}

// ← 01-intranet.js
function infCat(k){
  const ds = [...document.querySelectorAll('#informes-content details.inf-cat')];
  const d = ds.find(x => x.dataset.icat === k); if(!d) return;
  const abrir = !d.open; ds.forEach(x => { x.open = false; }); d.open = abrir;
  document.querySelectorAll('#informes-content .inf-menu .est-cat').forEach(b => b.classList.toggle('on', abrir && b.dataset.icat === k));
  if(abrir) setTimeout(() => d.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}

// ← 01-intranet.js
async function infPerfilTodas(){
  try {
    const per = await estCargarPersonas(); const T = estTablas(per.filas), t = TI[LANG_I], ca = LANG_I === 'ca';
    // Total de personas atendidas hasta hoy (con cuenta + histórico + sin ficha)
    const TR = estTrayectoria(per.filas), tot = document.getElementById('inf-total');
    if(tot) tot.innerHTML = `<div class="imp-total" style="margin-bottom:14px;"><div class="imp-total-cab"><div><div class="imp-total-n">${TR.total.toLocaleString()}</div><div>${ca ? `persones ateses${TR.primero ? ' des de ' + TR.primero : ''} fins avui` : `personas atendidas${TR.primero ? ' desde ' + TR.primero : ''} hasta hoy`}</div></div>
      <div class="imp-total-chips"><span>📄 ${TR.porOrigen.papel.toLocaleString()} ${ca ? 'històric' : 'histórico'}</span><span>💻 ${TR.porOrigen.cuenta.toLocaleString()} ${ca ? 'amb compte' : 'con cuenta'}</span>${TR.porOrigen.sinficha ? `<span>📝 ${TR.porOrigen.sinficha.toLocaleString()} ${ca ? 'sense fitxa' : 'sin ficha'}</span>` : ''}<span>🔁 ${TR.repiten.toLocaleString()} ${ca ? 'han tornat un altre any' : 'han vuelto otro año'}</span></div></div>
      <button class="est-cta-btn" style="margin-top:10px;" onclick="showScreen('personas');__personasVista='stats';renderPersonasScreen()">📊 ${ca ? 'Veure estadístiques per categoria (sexe, edat, nacionalitat, municipi, any…)' : 'Ver estadísticas por categoría (sexo, edad, nacionalidad, municipio, año…)'} →</button></div>`;
    // Dependencia, discapacidad y situación familiar: con todas las fichas (no solo las de las atenciones)
    const si = v => v === true || /^(s[ií]|si|yes|true|1)$/i.test(String(v || '').trim());
    const pr = await traerTodoPaginado((a, b) => sb.from('perfiles').select('*').not('nombre_completo', 'is', null).range(a, b));
    const ps = pr.data || [];
    const cuenta = f => ps.filter(f).length;
    const conDato = k => ps.filter(p => p[k] !== null && p[k] !== undefined && String(p[k]).trim() !== '').length;
    const fila = (txt, n, base) => `<div class="panel-stat-row"><span>${txt}</span><span><strong>${n.toLocaleString()}</strong>${base ? ` <span class="subtle" style="font-size:11px;margin:0;">${ca ? 'de' : 'de'} ${base.toLocaleString()}</span>` : ''}</span></div>`;
    const dd = document.getElementById('inf-depdis');
    if(dd && ps.length) dd.innerHTML = `<h3>${t.dependenciaDiscapacidad}</h3>
      ${fila(t.conDependencia, cuenta(p => si(p.dependencia_reconocida)), conDato('dependencia_reconocida'))}
      ${fila(t.conDiscapacidad, cuenta(p => si(p.discapacidad_reconocida)), conDato('discapacidad_reconocida'))}
      <p class="subtle" style="font-size:11.5px;margin:6px 0 0;">${ca ? '«de» = persones amb aquesta dada a la fitxa.' : '«de» = personas con este dato en la ficha.'}</p>`;
    const fam = document.getElementById('inf-familia');
    const paro = p => si(p.situacion_desempleo) || /paro|desemple|atur|sin empleo|sense feina|desocupad/i.test(String(p.situacion_laboral || ''));
    const prev = fam ? [...fam.querySelectorAll('.panel-stat-row')].map(r => r.textContent) : [];
    const vistaN = txt => { const r = prev.find(x => x.includes(txt)); const m = r && r.match(/(\d+)\s*$/); return m ? Number(m[1]) : 0; };
    if(fam && ps.length) fam.innerHTML = `<h3>${t.situFamiliares}</h3>
      ${fila(t.monoparentales, cuenta(p => si(p.familia_monoparental)), conDato('familia_monoparental'))}
      ${fila(t.familiasNumerosas, cuenta(p => si(p.familia_numerosa)), conDato('familia_numerosa'))}
      ${fila(t.conHijosCargo, cuenta(p => si(p.hijos_a_cargo) || Number(p.numero_hijos) > 0), ps.filter(p => p.hijos_a_cargo != null || p.numero_hijos != null).length)}
      ${fila(t.enDesempleo, cuenta(paro), ps.filter(p => p.situacion_desempleo != null || p.situacion_laboral).length)}
      ${fila(t.violenciaGenero, vistaN(t.violenciaGenero))}
      ${fila(t.dificultadesEmocionales, vistaN(t.dificultadesEmocionales))}
      <p class="subtle" style="font-size:11.5px;margin:6px 0 0;">${ca ? 'Sobre les fitxes amb compte (' + ps.length.toLocaleString() + '). L\'històric en paper no té aquestes dades.' : 'Sobre las fichas con cuenta (' + ps.length.toLocaleString() + '). El histórico en papel no tiene estos datos.'}</p>`;
    const pinta = (id, titulo, filas) => { const el = document.getElementById(id); if(el) el.innerHTML = `<h3>${titulo}</h3><p class="subtle" style="margin:0 0 6px;font-size:12px;">${T.tot.toLocaleString()} ${ca ? 'persones (amb compte, històric i sense fitxa)' : 'personas (con cuenta, histórico y sin ficha)'}</p>${estBarras(filas)}`; };
    pinta('inf-sexo', t.porSexo, T.sexo);
    pinta('inf-edad', ca ? 'Per edat (en l\'alta)' : 'Por edad (en el alta)', T.edad);
    try {
      const am = await ambitosPeriodo(null, null);
      const host = document.getElementById('inf-total');
      if(host && am.total) host.insertAdjacentHTML('afterend', `<div style="margin-bottom:14px;">${ambitosTarjetasHtml(am, ca ? 'Persones acompanyades per àmbit (des de l\'inici, històric + plataforma)' : 'Personas acompañadas por ámbito (desde el inicio, histórico + plataforma)')}</div>`);
    } catch(e){}
    const sinEsp = T.nac.filter(x => x[0] !== 'España'), nacTop = sinEsp.slice(0, 10), resto = sinEsp.slice(10).reduce((x, r) => x + r[1], 0);
    pinta('inf-nac', t.porNacionalidad, T.origen.slice(0, 1).concat(nacTop).concat(resto ? [[ca ? 'Altres' : 'Otras', resto, '']] : []));
    const tr = document.getElementById('inf-tram');
    if(tr && tr.querySelector('.placeholder')){
      const r = await traerTodoPaginado((a, b) => sb.from('tramites').select('estado').range(a, b));
      const c = {}; sinBorrados(r.data).forEach(x => { const k = x.estado || '—'; c[k] = (c[k] || 0) + 1; });
      const nom = { en_curso: ca ? 'En curs' : 'En curso', hecho: ca ? 'Fet' : 'Hecho', pendiente: ca ? 'Pendent' : 'Pendiente' };
      const filas = Object.entries(c).sort((x, y) => y[1] - x[1]).map(([k, n]) => [nom[k] || k, n, '']);
      tr.innerHTML = `<h3>${t.tramitesPorEstado}</h3>${filas.length ? estBarras(filas) : `<div class="empty-note">${t.sinDatos}</div>`}`;
    }
  } catch(e){}
}

// ← 01-intranet.js
function snCitaHtml(c, nombre, onclick){
  const d = new Date(c.fecha + 'T00:00:00'), ca = (typeof LANG_I !== 'undefined' ? LANG_I : LANG) === 'ca';
  const mes = d.toLocaleDateString(ca ? 'ca-ES' : 'es-ES', { month: 'short' }).replace('.', '');
  return `<div class="sn-cita" onclick="${onclick || ''}"><div class="sn-cita-f"><div class="sn-cita-d">${d.getDate()}</div><div class="sn-cita-m">${mes}</div><div class="sn-cita-h">${String(c.hora || '').slice(0, 5)}h</div></div>
    <div class="sn-cita-i"><div class="sn-cita-p">${nombre || ''}</div><div class="sn-cita-t">${c.motivo && !/^📞 Cita por teléfono/.test(c.motivo) ? String(c.motivo).replace(/</g, '&lt;') : (citaEsTelefono(c) ? (ca ? 'Cita per telèfon' : 'Cita por teléfono') : (ca ? 'Cita a Logos' : 'Cita en Logos'))}</div>
    ${c.tecnico_nombre ? `<div class="sn-cita-tec">${String([c.tecnico_nombre, c.tecnico2_nombre].filter(Boolean).join(' y ')).replace(/</g, '&lt;')}</div>` : ''}${citaEsTelefono(c)
      ? `<div class="sn-cita-l" style="color:#5B3FA0;font-weight:600;">📞 ${ca ? 'Per telèfon · truca-li' : 'Por teléfono · llámale'}${citaTelDe(c) ? ' al ' + String(citaTelDe(c)).replace(/</g, '&lt;') : ''}</div>`
      : `<div class="sn-cita-l">🏢 Associació Logos · C/ de la Pau del Protectorat, 14</div>`}</div></div>`;
}

// ← 01-intranet.js
async function snIntranetCitas(){
  const host = document.getElementById('sn-mis-citas'); if(!host) return;
  const ca = LANG_I === 'ca', yo = String(CURRENT_USER.email || '').toLowerCase();
  try {
    const { data } = await sb.from('citas').select('*').gte('fecha', isoLocal()).neq('estado', 'cancelada').order('fecha', { ascending: true }).order('hora', { ascending: true }).limit(80);
    const mias = (data || []).filter(c => ('tecnico_email' in c && c.tecnico_email) ? c.tecnico_email.toLowerCase() === yo : c.creada_por_email === CURRENT_USER.email).slice(0, 3);
    if(!mias.length){ host.innerHTML = `<div class="sn-vacio">${ca ? 'No tens cites properes.' : 'No tienes citas próximas.'}</div>`; return; }
    const ids = mias.map(c => c.usuario_id).filter(Boolean), nom = {};
    if(ids.length){ const { data: ps } = await sb.from('perfiles').select('id, nombre_completo').in('id', ids); (ps || []).forEach(p => { nom[p.id] = p.nombre_completo; }); }
    host.innerHTML = mias.map(c => snCitaHtml(c, escAttr(nom[c.usuario_id] || c.nombre_contacto || ''), c.usuario_id ? `verPersonaStaff('${c.usuario_id}','panel')` : `showScreen('agenda');renderAgendaCitas('${c.fecha}')`)).join('');
  } catch(e){ host.innerHTML = ''; }
}

// ← 01-intranet.js
async function pgAreaPrivada(){
  const host = document.getElementById('pg-area'); if(!host) return;
  if(!GP_OK){ host.remove(); return; }
  host.innerHTML = `<div class="pg-area-t">🔒 ${acL('Mi área privada', 'La meva àrea privada')}</div><div class="pg-area-g"><div class="pg-ap pg-ap-load"></div><div class="pg-ap pg-ap-load"></div><div class="pg-ap pg-ap-load"></div><div class="pg-ap pg-ap-load"></div></div>`;
  let r = null; try { r = await gpResumen(); } catch(e){}
  if(!document.getElementById('pg-area')) return;
  const n = r && r.nomina;
  const tile = (ic, tit, val, sub, tab, nuevo) => `<button class="pg-ap" onclick="showScreen('gestionpersonal');renderGestionPersonal('${tab}')"><span class="pg-ap-i">${ic}${nuevo ? '<i class="pg-ap-dot"></i>' : ''}</span><span class="pg-ap-x"><strong>${tit}</strong><span>${val}</span><small>${sub}</small></span></button>`;
  host.innerHTML = `<div class="pg-area-t">🔒 ${acL('Mi área privada', 'La meva àrea privada')}<small>${acL('Solo la ves tú', 'Només la veus tu')}</small></div><div class="pg-area-g">
    ${tile('🧾', acL('Última nómina', 'Última nòmina'), n ? `${escAttr(window.innerWidth < 520 ? String(gpMes(n.mes)).slice(0, 3) + '.' : gpMes(n.mes))} ${n.anio}` : '—', n ? (n.visto_en ? acL('Ya abierta', 'Ja oberta') : acL('Nueva, sin abrir', 'Nova, sense obrir')) : acL('Aún no hay', 'Encara no n\'hi ha'), 'nominas', n && !n.visto_en)}
    ${tile('📣', acL('Comunicación', 'Comunicació'), r ? String(r.sinLeer) : '—', r && r.sinLeer ? (r.pendientesConfirmar ? acL('Confirma la lectura', 'Confirma la lectura') : acL('Sin leer', 'Sense llegir')) : acL('Todo al día', 'Tot al dia'), 'comunicaciones', r && r.sinLeer)}
    ${tile('📁', acL('Mis archivos', 'Els meus arxius'), r ? String(r.docs) : '—', acL('Documentos', 'Documents'), 'archivos')}
    ${tile('🎓', acL('Formación', 'Formació'), r ? String(r.forms) : '—', acL('Cursos y certificados', 'Cursos i certificats'), 'formacion')}
  </div>`;
}

// ← 01-intranet.js
async function snIntranetInteres(){
  const host = document.getElementById('sn-interes'); if(!host) return;
  const ca = LANG_I === 'ca', items = [];
  try {
    const { data: cursos } = await sb.from('cursos').select('id, nombre, audiencia, estado, destinatarios').eq('audiencia', 'equipo').in('estado', ['inscripcion', 'activo']).limit(3);
    (cursos || []).filter(c => typeof cursoEsParaMi !== 'function' || cursoEsParaMi(c)).forEach(c => items.push(['sn-b2', '🎓 ' + escAttr(c.nombre), ca ? 'Formació per a l\'equip: continua on ho vas deixar.' : 'Formación para el equipo: sigue donde lo dejaste.', "showScreen('miformacion');renderMiFormacion()"]));
  } catch(e){}
  try {
    const hoy = isoLocal(), lim = isoLocal(new Date(Date.now() + 45 * 864e5));
    const { data: sv } = await sb.from('subvenciones').select('titulo, fecha_limite').gte('fecha_limite', hoy).lte('fecha_limite', lim).order('fecha_limite', { ascending: true }).limit(2);
    (sv || []).forEach(x => items.push(['sn-b4', '⏰ ' + escAttr(x.titulo), (ca ? 'Termini: ' : 'Plazo: ') + new Date(x.fecha_limite + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha), "showScreen('subvenciones');renderSubvencionesScreen()"]));
  } catch(e){}
  items.push(['sn-b2', '🕘 ' + (ca ? 'El meu horari de cites' : 'Mi horario de citas'), ca ? 'Marca quins dies i hores pots atendre: les cites s\'hi ajusten.' : 'Marca qué días y horas puedes atender: las citas se ajustan.', "showScreen('mihorario');renderMiHorario()"]);
  items.push(['sn-b4', '🎥 Aula Virtual', ca ? 'Cursos, materials i missatges amb els participants.' : 'Cursos, materiales y mensajes con los participantes.', "showScreen('aulavirtual');renderAulaVirtualScreen()"]);
  items.push(['', '📖 ' + (ca ? 'Guia ràpida de la intranet' : 'Guía rápida de la intranet'), ca ? 'Com fer cada cosa, pas a pas.' : 'Cómo hacer cada cosa, paso a paso.', "typeof guiaAbrirIntranet==='function'?guiaAbrirIntranet():null"]);
  items.push(['sn-b3', '📊 ' + (ca ? 'Impacte de Logos' : 'Impacto de Logos'), ca ? 'Persones acompanyades i resultats, fins avui.' : 'Personas acompañadas y resultados, hasta hoy.', "showScreen('impacto');renderImpacto()"]);
  host.innerHTML = items.map(([c, t, d, on]) => snFichaHtml(c, t, d, on)).join('');
  snCarrusel(host);
}

// ← 01-intranet.js
function snCarrusel(el, ms){
  if(typeof el === 'string') el = document.querySelector(el);
  if(!el || el.dataset.snk) return; el.dataset.snk = '1';
  ms = ms || 4500;
  const ca = (typeof LANG_I !== 'undefined' ? LANG_I : (typeof LANG !== 'undefined' ? LANG : 'es')) === 'ca';
  const wrap = document.createElement('div'); wrap.className = 'snk';
  el.parentNode.insertBefore(wrap, el); wrap.appendChild(el); el.classList.add('snk-pista');
  const ctr = document.createElement('div'); ctr.className = 'snk-ctr';
  ctr.innerHTML = `<button type="button" class="snk-b" data-a="prev" aria-label="${ca ? 'Anterior' : 'Anterior'}">‹</button><button type="button" class="snk-b snk-p" data-a="pp"></button><button type="button" class="snk-b" data-a="next" aria-label="${ca ? 'Següent' : 'Siguiente'}">›</button>`;
  wrap.appendChild(ctr);
  const reducir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let parado = !!reducir, encima = false, soltar = null;
  const paso = () => { const c = el.children[0]; const gap = parseFloat(getComputedStyle(el).columnGap) || 12; return c ? c.getBoundingClientRect().width + gap : el.clientWidth; };
  const hayMas = () => el.scrollWidth - el.clientWidth > 6;
  const mover = dir => {
    if(!hayMas()) return;
    const max = el.scrollWidth - el.clientWidth;
    let x = el.scrollLeft + dir * paso();
    if(dir > 0 && el.scrollLeft >= max - 6) x = 0;
    else if(dir < 0 && el.scrollLeft <= 6) x = max;
    el.scrollTo({ left: x, behavior: reducir ? 'auto' : 'smooth' });
  };
  const pintar = () => {
    const pp = ctr.querySelector('.snk-p');
    pp.textContent = parado ? '▶' : '❚❚';
    pp.setAttribute('aria-label', parado ? (ca ? 'Reprendre' : 'Reanudar') : (ca ? 'Pausa' : 'Pausa'));
    pp.title = pp.getAttribute('aria-label');
    ctr.style.display = hayMas() ? '' : 'none';
  };
  el.__snkPintar = pintar;
  const timer = setInterval(() => {
    if(!document.body.contains(el)){ clearInterval(timer); return; }
    if(!parado && !encima && !document.hidden) mover(1);
  }, ms);
  ctr.addEventListener('click', e => {
    const b = e.target.closest('.snk-b'); if(!b) return;
    if(b.dataset.a === 'pp'){ parado = !parado; pintar(); }
    else mover(b.dataset.a === 'next' ? 1 : -1);
  });
  el.addEventListener('mouseenter', () => { encima = true; });
  el.addEventListener('mouseleave', () => { encima = false; });
  el.addEventListener('focusin', () => { encima = true; });
  el.addEventListener('focusout', () => { encima = false; });
  el.addEventListener('touchstart', () => { encima = true; clearTimeout(soltar); }, { passive: true });
  el.addEventListener('touchend', () => { clearTimeout(soltar); soltar = setTimeout(() => { encima = false; }, 5000); }, { passive: true });
  pintar(); setTimeout(pintar, 400);
  if(!window.__snkResize){ window.__snkResize = true; window.addEventListener('resize', () => document.querySelectorAll('.snk-pista').forEach(x => x.__snkPintar && x.__snkPintar())); }
}

// ← 01-intranet.js
function snFichaHtml(c, t, d, on){
  const m = String(t).match(/^(\S+)\s+([\s\S]*)$/);
  const ic = m && !/[A-Za-zÀ-ÿ0-9]/.test(m[1]) ? m[1] : '✨', tit = m && ic === m[1] ? m[2] : t;
  return `<button class="sn-ficha ${c}" onclick="${on}"><span class="sn-ficha-i">${ic}</span><strong>${tit}</strong><span class="d">${d}</span></button>`;
}

// ← 01-intranet.js
async function rrhhTiraContar(){
  try {
    const { data, error } = await sb.from('incidencias').select('id, destino, autor_id').neq('estado', 'resuelta').eq('destino', 'rrhh').limit(300);
    const n = error ? 0 : (data || []).filter(i => i.autor_id !== CURRENT_USER.id).length;
    document.querySelectorAll('#rh-tira-inc').forEach(e => { e.textContent = n; e.style.display = n ? '' : 'none'; });
  } catch(e){}
}

// ← 01-intranet.js
const GI_IMGS = {casa:'data:image/webp;base64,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',prof:'data:image/webp;base64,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',av:'data:image/webp;base64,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'};

// ← 01-intranet.js
let __GI = { i: 0, slides: [], clave: '', L: (a) => a };

// ← 01-intranet.js
function giStore(op, k, v){ try { return op === 'get' ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch(e){ return null; } }

// ← 01-intranet.js
function guiaAbrir(slides, clave, L, desde){
  clearTimeout(__GI.t);
  const quieto = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  __GI = { i: desde || 0, slides, clave, L, auto: !quieto, pausa: false, dir: 1, t: null };
  let ov = document.getElementById('guia-ov');
  if(!ov){
    ov = document.createElement('div'); ov.id = 'guia-ov';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.addEventListener('click', e => { if(e.target === ov) guiaCerrar(); });
    let x0 = null;
    ov.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; giPausar(true); }, { passive: true });
    ov.addEventListener('touchend', e => { giPausar(false, 5000); if(x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if(Math.abs(dx) > 60) guiaIr(__GI.i + (dx < 0 ? 1 : -1)); }, { passive: true });
    ov.addEventListener('pointerdown', e => { if(e.pointerType === 'mouse' && e.target.closest('.gi-body')) giPausar(false, 8000); });
    document.body.appendChild(ov);
  }
  ov.classList.add('open'); guiaPintar();
  document.addEventListener('keydown', giTecla);
}

// ← 01-intranet.js
function giTecla(e){
  const ov = document.getElementById('guia-ov'); if(!ov || !ov.classList.contains('open')) return;
  if(e.key === 'Escape') guiaCerrar();
  else if(e.key === 'ArrowRight') guiaIr(__GI.i + 1);
  else if(e.key === 'ArrowLeft') guiaIr(__GI.i - 1);
}

// ← 01-intranet.js
function guiaCerrar(){
  clearTimeout(__GI.t);
  const ov = document.getElementById('guia-ov'); if(ov) ov.classList.remove('open');
  document.removeEventListener('keydown', giTecla);
  giStore('set', __GI.clave, '1');
}

// ← 01-intranet.js
function guiaIr(n, auto){
  if(n < 0) return;
  if(n >= __GI.slides.length){ if(auto){ n = 0; } else { guiaCerrar(); return; } }
  __GI.dir = n >= __GI.i ? 1 : -1;
  __GI.i = n; guiaPintar();
}

// ← 01-intranet.js
function giTemporizar(){
  clearTimeout(__GI.t);
  const ov = document.getElementById('guia-ov'); if(!ov || !ov.classList.contains('open')) return;
  const barra = ov.querySelector('.gi-prog i'); if(!barra) return;
  barra.style.animation = 'none'; void barra.offsetWidth;
  if(!__GI.auto || __GI.pausa){ barra.style.width = '0'; return; }
  const s = __GI.slides[__GI.i] || {};
  const n = String(JSON.stringify([s.t, s.p, s.l, s.hero]) || '').replace(/<[^>]+>/g, '').length;
  const ms = Math.min(18000, Math.max(6000, 3500 + n * 24));
  barra.style.animation = 'giProg ' + ms + 'ms linear forwards';
  __GI.t = setTimeout(() => guiaIr(__GI.i + 1, true), ms);
}

// ← 01-intranet.js
function giPausar(si, reanudarEn){
  clearTimeout(__GI.rt);
  __GI.pausa = !!si;
  if(!si && reanudarEn){ __GI.pausa = true; __GI.rt = setTimeout(() => { __GI.pausa = false; giTemporizar(); }, reanudarEn); }
  giTemporizar();
}

// ← 01-intranet.js
function guiaAuto(){
  __GI.auto = !__GI.auto; __GI.pausa = false;
  const b = document.querySelector('#guia-ov .gi-pp'); if(b){ b.textContent = __GI.auto ? '❚❚' : '▶'; b.setAttribute('aria-label', __GI.auto ? __GI.L('Pausa', 'Pausa') : __GI.L('Automático', 'Automàtic')); }
  giTemporizar();
}

// ← 01-intranet.js
function guiaIrA(n){
  const s = __GI.slides[__GI.i]; const go = s && s.go;
  guiaCerrar();
  if(go && go.run) setTimeout(go.run, 60);
}

// ← 01-intranet.js
function giTxt(x){ return String(x || '').replace(/<[^>]+>/g, ''); }

// ← 01-intranet.js
function giPortada(s){
  if(!s) return '';
  if(s.img && GI_IMGS[s.img]) return `<img class="gi-cov-img" src="${GI_IMGS[s.img]}" alt="">`;
  if(s.hero && GI_IMGS.av) return `<img class="gi-cov-av" src="${GI_IMGS.av}" alt=""><span class="gi-cov-e gi-cov-e2">${s.e || '👋'}</span>`;
  return `<span class="gi-cov-e">${s.e || '✨'}</span>`;
}

// ← 01-intranet.js
function guiaPintar(){
  const { i, slides, L } = __GI; const s = slides[i]; const ult = i === slides.length - 1;
  const ov = document.getElementById('guia-ov');
  const lado = (k, cls) => {
    const x = slides[k];
    if(!x) return `<div class="gi-side ${cls} gi-vacia" aria-hidden="true"></div>`;
    return `<button class="gi-side ${cls}" onclick="guiaIr(${k})" aria-label="${escAttr(giTxt(x.t))}"><div class="gi-cov">${giPortada(x)}</div><span class="gi-cap">${giTxt(x.t)}</span></button>`;
  };
  ov.innerHTML = `<div class="gi-wrap">
    <div class="gi-head">
      <div><h2>${L('Guía rápida', 'Guia ràpida')}</h2><p>${L('Todo lo que puedes hacer, paso a paso.', 'Tot el que pots fer, pas a pas.')}</p></div>
      <button class="gi-x" onclick="guiaCerrar()" aria-label="${L('Cerrar', 'Tancar')}">✕</button>
    </div>
    <div class="gi-stage">
      ${lado(i - 1, 'gi-izq')}
      <div class="gi-card" style="${__GI.dir < 0 ? 'animation-name:giCovL;' : ''}">
        <div class="gi-cov gi-cov-main">${giPortada(s)}<span class="gi-cap">${i + 1} / ${slides.length} · ${giTxt(s.t)}</span></div>
        <div class="gi-prog"><i></i></div>
        <div class="gi-body" id="gi-body" onscroll="giPausar(false, 12000)">
          ${s.hero ? `<div class="gi-bub">${s.hero}</div>` : ''}
          <h3 class="gi-t">${s.t}</h3>
          ${s.p ? `<p class="gi-p">${s.p}</p>` : ''}
          ${s.l ? `<ul class="gi-l">${s.l.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
          ${s.go ? `<button class="gi-go" onclick="guiaIrA()">${s.go.txt} →</button>` : ''}
        </div>
        <div class="gi-nav">
          <button class="gi-prev" ${i === 0 ? 'disabled' : ''} onclick="guiaIr(${i - 1})">← ${L('Anterior', 'Anterior')}</button>
          <button class="gi-next" onclick="guiaIr(${i + 1})">${ult ? L('¡Listo!', 'Fet!') : L('Siguiente', 'Següent') + ' →'}</button>
        </div>
      </div>
      ${lado(i + 1, 'gi-der')}
      <button class="gi-arr gi-arr-l" ${i === 0 ? 'disabled' : ''} onclick="guiaIr(${i - 1})" aria-label="${L('Anterior', 'Anterior')}">‹</button>
      <button class="gi-arr gi-arr-r" onclick="guiaIr(${i + 1})" aria-label="${L('Siguiente', 'Següent')}">›</button>
    </div>
    <div class="gi-foot">
      <div class="gi-dots">${slides.map((_, k) => `<button class="gi-dot${k === i ? ' on' : ''}" onclick="guiaIr(${k})" aria-label="${k + 1}"></button>`).join('')}</div>
      <button class="gi-pp" onclick="guiaAuto()" aria-label="${__GI.auto ? L('Pausa', 'Pausa') : L('Automático', 'Automàtic')}">${__GI.auto ? '❚❚' : '▶'}</button>
    </div>
  </div>`;
  giTemporizar();
}

// ← 01-intranet.js
function guiaSlidesIntranet(){
  const L = acL;
  const ir = (target, fn) => () => { showScreen(target); try { fn(); } catch(e){} };
  const s = [
    { e: '👋', hero: L('¡Hola! Estoy aquí para ayudarte a usar Logos.', 'Hola! Sóc aquí per ajudar-te a fer servir Logos.'), t: L('Bienvenido/a a Logos Intranet', 'Benvingut/da a Logos Intranet'),
      p: L('Tu espacio de trabajo en Logos. En dos minutos sabrás dónde está todo.', 'El teu espai de treball a Logos. En dos minuts sabràs on és tot.'),
      l: [L('El <strong>menú</strong> está a la izquierda. En el móvil, pulsa <strong>☰ Menú</strong>.', 'El <strong>menú</strong> és a l\'esquerra. Al mòbil, prem <strong>☰ Menú</strong>.'),
          L('🔔 arriba: tus <strong>alertas</strong>.', '🔔 a dalt: les teves <strong>alertes</strong>.'),
          L('💬 abajo a la derecha: el <strong>asistente</strong>, que te orienta si te pierdes.', '💬 a baix a la dreta: l\'<strong>assistent</strong>, que t\'orienta si et perds.')] },
    { e: '🕘', t: L('Tu página de trabajo: «Mi espacio»', 'La teva pàgina de feina: «El meu espai»'),
      l: [L('Al entrar, el equipo técnico llega directamente aquí. Pulsa <strong>🕐 Fichar entrada</strong> al llegar y ficha la salida al terminar.', 'En entrar, l\'equip tècnic arriba directament aquí. Prem <strong>🕐 Fitxar entrada</strong> en arribar i fitxa la sortida en acabar.'),
          L('Arriba tienes los <strong>botones rápidos</strong>: 📷 Escanear QR, 🔎 Buscar persona, ➕ Atención, 📝 Actuación, 🖊️ Alta presencial y 📅 Nueva cita.', 'A dalt tens els <strong>botons ràpids</strong>: 📷 Escanejar QR, 🔎 Cercar persona, ➕ Atenció, 📝 Actuació, 🖊️ Alta presencial i 📅 Nova cita.'),
          L('<strong>🕓 En espera</strong>: quién ha terminado el registro y espera. Pulsa <strong>Avisar</strong> para enviarle un mensaje amable («te atendemos en breve», «unos 10 minutos», «te llamamos») por la app o por WhatsApp, y <strong>Ya atendido</strong> cuando le atiendas.', '<strong>🕓 En espera</strong>: qui ha acabat el registre i espera. Prem <strong>Avisar</strong> per enviar-li un missatge amable («t\'atendrem en breu», «uns 10 minuts», «et truquem») per l\'app o per WhatsApp, i <strong>Ja atès</strong> quan l\'atenguis.'),
          L('<strong>🔔 Avisos y accesos</strong>: cuántas alertas, consultas y revisiones tienes, y atajos a Expedientes, Agenda, Proyectos, Comunicación, Trabajo en equipo y Gestión documental.', '<strong>🔔 Avisos i accessos</strong>: quantes alertes, consultes i revisions tens, i dreceres a Expedients, Agenda, Projectes, Comunicació, Treball en equip i Gestió documental.'),
          L('<strong>📅 Mis citas (7 días)</strong>, con las urgentes en rojo, y debajo el fichaje y las salas: <strong>Empezar ahora</strong>, <strong>Reservar</strong> o <strong>Bloquear</strong>.', '<strong>📅 Les meves cites (7 dies)</strong>, amb les urgents en vermell, i a sota el fitxatge i les sales: <strong>Començar ara</strong>, <strong>Reservar</strong> o <strong>Bloquejar</strong>.')],
      go: { txt: L('Ir a Mi espacio', 'Anar a El meu espai'), run: ir('miespacio', renderMiEspacio) } },
    { e: '🏠', t: L('Inicio: lo que te espera', 'Inici: el que t\'espera'),
      l: [L('<strong>Alertas nuevas</strong>: pulsa <strong>✋ Me encargo yo</strong>, <strong>Marcar leída</strong> o <strong>Pasar a…</strong> otro técnico.', '<strong>Alertes noves</strong>: prem <strong>✋ Me n\'encarrego</strong>, <strong>Marcar llegida</strong> o <strong>Passar a…</strong> un altre tècnic.'),
          L('También verás las <strong>consultas de orientación</strong> pendientes y las próximas revisiones.', 'També veuràs les <strong>consultes d\'orientació</strong> pendents i les properes revisions.'),
          L('Los <strong>accesos rápidos</strong> te llevan a los módulos más usados.', 'Els <strong>accessos ràpids</strong> et porten als mòduls més utilitzats.')],
      go: { txt: L('Ir al Inicio', 'Anar a l\'Inici'), run: ir('panel', renderPanelGeneral) } },
    { e: '👥', t: L('Personas usuarias', 'Persones usuàries'),
      l: [L('Búscala por <strong>nombre, DNI o teléfono</strong>.', 'Cerca-la per <strong>nom, DNI o telèfon</strong>.'),
          L('Ordena por <strong>fecha de alta</strong>, <strong>A–Z</strong> o mira el <strong>🗄️ Histórico</strong>.', 'Ordena per <strong>data d\'alta</strong>, <strong>A–Z</strong> o mira l\'<strong>🗄️ Històric</strong>.'),
          L('Si viene <strong>sin cuenta</strong>: <strong>🖊️ Alta presencial</strong>, desde «Mi espacio».', 'Si ve <strong>sense compte</strong>: <strong>🖊️ Alta presencial</strong>, des d\'«El meu espai».'),
          L('Abre su ficha: se abre en <strong>🔎 Vista única</strong>, con el resumen y todo el historial (atenciones, actuaciones, trámites, citas, mensajes y documentos) en una sola pantalla.', 'Obre la seva fitxa: s\'obre a <strong>🔎 Visió única</strong>, amb el resum i tot l\'historial (atencions, actuacions, tràmits, cites, missatges i documents) en una sola pantalla.'),
          L('<strong>Código QR</strong>: la persona enseña su «Mi QR»; lo lees con la cámara del móvil o con <strong>📷 Escanear QR</strong> y se abre su ficha. Para quien no lleve el móvil, <strong>🖨️ Tarjeta QR</strong> en la ficha.', '<strong>Codi QR</strong>: la persona ensenya el seu «El meu QR»; el llegeixes amb la càmera del mòbil o amb <strong>📷 Escanejar QR</strong> i s\'obre la seva fitxa. Per a qui no porti el mòbil, <strong>🖨️ Targeta QR</strong> a la fitxa.')],
      go: { txt: L('Ir a Personas usuarias', 'Anar a Persones usuàries'), run: ir('personas', renderPersonasScreen) } },
    { e: '📝', t: L('Registra lo que haces', 'Registra el que fas'),
      p: L('Cada atención cuenta: así Logos puede mostrar su trabajo.', 'Cada atenció compta: així Logos pot mostrar la seva feina.'),
      l: [L('<strong>Ficha de atención</strong> (en la ficha de la persona): sus datos y los indicadores (prestaciones, trámites, programas, talleres, emprendeduría…). Es una sola ficha: se completa y se actualiza.', '<strong>Fitxa d\'atenció</strong> (a la fitxa de la persona): les seves dades i els indicadors (prestacions, tràmits, programes, tallers, emprenedoria…). És una sola fitxa: es completa i s\'actualitza.'),
          L('<strong>Expediente</strong>: cada actuación (visita, llamada, trámite o paso) hasta el cierre.', '<strong>Expedient</strong>: cada actuació (visita, trucada, tràmit o pas) fins al tancament.'),
          L('Si la persona tiene cuenta, <strong>búscala</strong> arriba para vincularla.', 'Si la persona té compte, <strong>cerca-la</strong> a dalt per vincular-la.')],
      go: { txt: L('Buscar a una persona', 'Cercar una persona'), run: ir('atencion', renderAtencionForm) } },
    { e: '📂', t: L('Expedientes y citas', 'Expedients i cites'),
      l: [L('<strong>Expedientes</strong>: los trámites agrupados por persona. Usa <strong>📄 Mostrar solo trámites en curso</strong> para ver lo pendiente.', '<strong>Expedients</strong>: els tràmits agrupats per persona. Fes servir <strong>📄 Mostrar només tràmits en curs</strong> per veure el pendent.'),
          L('<strong>Citas y calendario</strong>: mira el día o las próximas citas. Cambia de día con las flechas. Con «➕ Nueva cita» (o desde la ficha de la persona) creas una cita a su nombre.', '<strong>Cites i calendari</strong>: mira el dia o les properes cites. Canvia de dia amb les fletxes. Amb «➕ Nova cita» (o des de la fitxa de la persona) crees una cita al seu nom.')],
      go: { txt: L('Ir a Expedientes', 'Anar a Expedients'), run: ir('seguimiento', renderSeguimientoScreen) } },
    { e: '🌱', t: L('Formación y proyectos', 'Formació i projectes'),
      l: [L('<strong>Aula Virtual</strong>: cursos, clases con enlace de videollamada y asistencia.', '<strong>Aula Virtual</strong>: cursos, classes amb enllaç de videotrucada i assistència.'),
          L('<strong>Proyectos</strong> y <strong>Crea un proyecto de Logos</strong>: método guiado de la idea al proyecto en marcha.', '<strong>Projectes</strong> i <strong>Crea un projecte de Logos</strong>: mètode guiat de la idea al projecte en marxa.'),
          L('<strong>Emprendimiento</strong>: el itinerario de las personas que emprenden desde Logos Acompanya.', '<strong>Emprenedoria</strong>: l\'itinerari de les persones que emprenen des de Logos Acompanya.')],
      go: { txt: L('Ir a Proyectos', 'Anar a Projectes'), run: ir('proyectos', renderProyectosScreen) } },
    { e: '🛠️', t: L('Herramientas del equipo', 'Eines de l\'equip'),
      l: [L('<strong>Gestión documental</strong>: documentos generales, de proyectos y de personas, en un solo sitio.', '<strong>Gestió documental</strong>: documents generals, de projectes i de persones, en un sol lloc.'),
          L('<strong>Comunicación</strong>: WhatsApp de Logos, plantillas de mensajes (con {nombre}) y mensajes internos al equipo.', '<strong>Comunicació</strong>: WhatsApp de Logos, plantilles de missatges (amb {nombre}) i missatges interns a l\'equip.'),
          L('<strong>Trabajo en equipo</strong>: quién está disponible ahora y, abajo, el <strong>resumen de hoy</strong> (quién ha entrado y salido, qué salas ha ocupado y cuántas atenciones y actuaciones ha registrado).', '<strong>Treball en equip</strong>: qui està disponible ara i, a sota, el <strong>resum d\'avui</strong> (qui ha entrat i sortit, quines sales ha ocupat i quantes atencions i actuacions ha registrat).'),
          L('<strong>Portales del día</strong>: enlaces de interés; cualquiera puede añadir uno.', '<strong>Portals del dia</strong>: enllaços d\'interès; qualsevol pot afegir-ne un.')],
      go: { txt: L('Ir a Comunicación', 'Anar a Comunicació'), run: ir('comunicacion', renderComunicacionScreen) } },
    { e: '📊', t: L('Impacto e informes', 'Impacte i informes'),
      l: [L('<strong>Impacto → Mis fichas</strong>: mide el cambio de cada persona con un <strong>código o iniciales</strong>, nunca con el nombre.', '<strong>Impacte → Les meves fitxes</strong>: mesura el canvi de cada persona amb un <strong>codi o inicials</strong>, mai amb el nom.'),
          L('<strong>Informes y datos</strong>: cifras de personas atendidas, proyectos, formación y satisfacción.', '<strong>Informes i dades</strong>: xifres de persones ateses, projectes, formació i satisfacció.'),
          L('Puedes descargar CSV o imprimir el informe.', 'Pots descarregar CSV o imprimir l\'informe.')],
      go: { txt: L('Ir a Impacto', 'Anar a Impacte'), run: ir('impacto', renderImpacto) } },
    { e: '👤', t: L('Tu gestión personal y Configuración', 'La teva gestió personal i Configuració'),
      l: [L('<strong>Mi gestión personal</strong>: tus nóminas, archivos, formación y comunicados (algunos piden confirmar lectura).', '<strong>La meva gestió personal</strong>: les teves nòmines, arxius, formació i comunicats (alguns demanen confirmar lectura).'),
          L('Es <strong>privado</strong>: solo tú lo ves, y quien lleva RR. HH. para gestionarlo.', 'És <strong>privat</strong>: només tu ho veus, i qui porta RR. HH. per gestionar-ho.'),
          L('<strong>Configuración</strong>: tu nombre, contraseña, color de fondo y la guía completa.', '<strong>Configuració</strong>: el teu nom, contrasenya, color de fons i la guia completa.')],
      go: { txt: L('Ir a Configuración', 'Anar a Configuració'), run: ir('config', renderConfigScreen) } },
    { e: '🔒', t: L('Reglas de oro con los datos', 'Regles d\'or amb les dades'),
      p: L('Trabajamos con datos de personas. Cuidarlos es parte del trabajo.', 'Treballem amb dades de persones. Cuidar-les és part de la feina.'),
      l: [L('No envíes datos de personas por WhatsApp ni por correo personal.', 'No enviïs dades de persones per WhatsApp ni per correu personal.'),
          L('Un Excel o PDF descargado contiene datos personales: guárdalo bien y bórralo al terminar.', 'Un Excel o PDF descarregat conté dades personals: desa\'l bé i esborra\'l en acabar.'),
          L('No pegues datos de salud ni de menores en el asistente de IA.', 'No enganxis dades de salut ni de menors a l\'assistent d\'IA.'),
          L('Si sospechas que algo ha salido mal, avisa de inmediato a administración.', 'Si sospites que alguna cosa ha anat malament, avisa de seguida l\'administració.')] }
  ];
  if(IS_ADMIN) s.push({ e: '🛡️', t: L('Si eres administración', 'Si ets administració'),
    l: [L('<strong>Administrador</strong>: activa o desactiva al equipo, ámbito Jóvenes, reparto de alertas, horarios, fichajes y salas.', '<strong>Administrador</strong>: activa o desactiva l\'equip, àmbit Joves, repartiment d\'alertes, horaris, fitxatges i sales.'),
        L('<strong>Personas usuarias → Importar histórico</strong>: sube un Excel; puedes «Deshacer el lote» si algo sale mal.', '<strong>Persones usuàries → Importar històric</strong>: puja un Excel; pots «Desfer el lot» si alguna cosa surt malament.'),
        L('<strong>Contabilidad</strong> y cuotas, y <strong>Configuración → Versión de la app</strong> para saber qué versión tienes.', '<strong>Comptabilitat</strong> i quotes, i <strong>Configuració → Versió de l\'app</strong> per saber quina versió tens.')],
    go: { txt: L('Ir a Administrador', 'Anar a Administrador'), run: ir('admin', renderAdministrador) } });
  s.push({ e: '💬', img: 'prof', t: L('¿Te pierdes? Pregunta', 'Et perds? Pregunta'),
    p: L('El asistente 💬 (abajo a la derecha) conoce toda esta guía. Pregúntale con tus palabras:', 'L\'assistent 💬 (a baix a la dreta) coneix tota aquesta guia. Pregunta-li amb les teves paraules:'),
    l: [L('«¿Dónde registro una atención?»', '«On registro una atenció?»'),
        L('«¿Cómo doy de alta a alguien sin cuenta?»', '«Com dono d\'alta algú sense compte?»'),
        L('«¿Cómo veo mis nóminas?»', '«Com veig les meves nòmines?»'),
        L('Esta guía completa siempre está en el menú: <strong>📖 Guía rápida</strong>.', 'Aquesta guia completa sempre és al menú: <strong>📖 Guia ràpida</strong>.')],
    go: { txt: L('Abrir el asistente', 'Obrir l\'assistent'), run: () => { const p = document.getElementById('asistente-panel'); if(p && !p.classList.contains('open')) toggleAsistenteChat(); } } });
  return s;
}

// ← 01-intranet.js
function guiaAbrirIntranet(desde){ guiaAbrir(guiaSlidesIntranet(), 'logos_guia_intranet_v1', acL, desde); }

// ← 01-intranet.js
function guiaPrimeraVezIntranet(){
  if(giStore('get', 'logos_guia_intranet_v1')) return;
  setTimeout(() => { if(!giStore('get', 'logos_guia_intranet_v1') && !document.getElementById('screen-login').classList.contains('active')) guiaAbrirIntranet(); }, 1800);
}

// ← 07-intranet.js
let __tour = null;

// ← 07-intranet.js
function tourElemento(p){
  let lista = [];
  try { lista = Array.from(document.querySelectorAll(p.sel)); } catch(e){}
  const vis = el => el && el.offsetParent !== null && el.getBoundingClientRect().width > 0;
  if(p.txt){ const re = new RegExp(p.txt, 'i'); lista = lista.filter(el => re.test(el.textContent || '')); }
  return lista.find(vis) || null;
}

// ← 07-intranet.js
function tourVisto(n){ try { return !!localStorage.getItem('logos_tour_' + n + '_' + (CURRENT_USER ? CURRENT_USER.id : '')); } catch(e){ return true; } }

// ← 07-intranet.js
function tourMarcarVisto(n){ try { localStorage.setItem('logos_tour_' + n + '_' + (CURRENT_USER ? CURRENT_USER.id : ''), '1'); } catch(e){} }

// ← 07-intranet.js
function tourIniciar(nombre){
  const t = TOURS[nombre]; if(!t) return;
  const pasos = t.pasos.filter(p => tourElemento(p));
  if(!pasos.length) return;
  tourCerrar(true); try { jorCerrar(); } catch(e){}
  __tour = { nombre, pasos, i: 0 };
  const ov = document.createElement('div'); ov.id = 'tour-ov'; ov.className = 'tour-ov';
  ov.innerHTML = '<div class="tour-luz" id="tour-luz"></div><div class="tour-punto" id="tour-punto"></div><div class="tour-globo" id="tour-globo" role="dialog" aria-live="polite"></div>';
  ov.addEventListener('click', e => { if(e.target === ov) tourCerrar(); });
  document.body.appendChild(ov);
  document.addEventListener('keydown', tourTeclas);
  window.addEventListener('resize', tourPintar);
  tourPintar();
}

// ← 07-intranet.js
function tourTeclas(e){ if(!__tour) return; if(e.key === 'Escape') tourCerrar(); else if(e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); tourMover(1); } else if(e.key === 'ArrowLeft') tourMover(-1); }

// ← 07-intranet.js
function tourMover(d){
  if(!__tour) return;
  const n = __tour.i + d;
  if(n >= __tour.pasos.length){ tourCerrar(); return; }
  if(n < 0) return;
  __tour.i = n; tourPintar();
}

// ← 07-intranet.js
function tourPintar(){
  if(!__tour) return;
  const p = __tour.pasos[__tour.i], el = tourElemento(p), ca = LANG_I === 'ca';
  if(!el){ tourMover(1); return; }
  try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch(e){}
  const r = el.getBoundingClientRect(), m = 6;
  const luz = document.getElementById('tour-luz'), punto = document.getElementById('tour-punto'), g = document.getElementById('tour-globo');
  Object.assign(luz.style, { left: (r.left - m) + 'px', top: (r.top - m) + 'px', width: (r.width + m * 2) + 'px', height: (r.height + m * 2) + 'px' });
  const grande = r.height > 220;
  Object.assign(punto.style, { left: (grande ? r.left + r.width / 2 : r.left + Math.min(r.width / 2, 60)) - 18 + 'px', top: (grande ? r.top + 90 : r.top + r.height / 2) - 18 + 'px' });
  const N = __tour.pasos.length, ult = __tour.i === N - 1;
  const nom = String(CURRENT_USER_NOMBRE || '').trim().split(/\s+/)[0];
  const t = TOURS[__tour.nombre], tit = t ? (ca ? t.titulo[1] : t.titulo[0]) : '';
  g.innerHTML = `<button class="tour-x" onclick="tourCerrar()" title="${acL('Cerrar la visita (Esc)', 'Tancar la visita (Esc)')}" aria-label="${acL('Cerrar', 'Tancar')}">✕</button><div class="tour-cab"><span class="tour-lam">λ</span><span>${__tour.i === 0 && nom ? acL('¡Hola, ', 'Hola, ') + escAttr(nom) + '! ' : ''}${acL('Logos te guía', 'Logos et guia')} · ${escAttr(tit)}</span></div>
    <div class="tour-barra"><i style="width:${Math.round((__tour.i + 1) / __tour.pasos.length * 100)}%"></i></div>
    <div class="tour-txt">${ca ? p.ca : p.es}</div>
    <div class="tour-pie"><span class="tour-n">${__tour.i + 1} / ${N}</span>
      <span class="tour-bts">${__tour.i ? `<button class="tour-b tour-b2" onclick="tourMover(-1)">←</button>` : `<button class="tour-b tour-b2" onclick="tourCerrar()">${acL('Saltar', 'Saltar')}</button>`}
      <button class="tour-b" onclick="tourMover(1)">${ult ? acL('¡Entendido!', 'Entesos!') : acL('Siguiente', 'Següent') + ' →'}</button></span></div>`;
  // colocación del globo: a la derecha si es el menú o algo alto; si no, debajo o encima
  const gw = Math.min(330, innerWidth - 24); g.style.width = gw + 'px';
  const gh = g.offsetHeight || 140;
  let x, y, flecha;
  if(p.lado === 'der' || (grande && r.right + gw + 24 < innerWidth)){ x = r.right + 18; y = Math.max(12, Math.min(r.top + 40, innerHeight - gh - 12)); flecha = 'izq'; }
  else if(r.bottom + gh + 22 < innerHeight){ x = r.left + r.width / 2 - gw / 2; y = r.bottom + 16; flecha = 'arriba'; }
  else { x = r.left + r.width / 2 - gw / 2; y = r.top - gh - 16; flecha = 'abajo'; }
  x = Math.max(12, Math.min(x, innerWidth - gw - 12)); y = Math.max(12, y);
  Object.assign(g.style, { left: x + 'px', top: y + 'px' });
  g.dataset.flecha = flecha;
  const fx = flecha === 'izq' ? 0 : Math.max(18, Math.min(r.left + r.width / 2 - x, gw - 18));
  g.style.setProperty('--fx', fx + 'px');
  const b = g.querySelector('.tour-b:not(.tour-b2)'); if(b) b.focus({ preventScroll: true });
}

// ← 07-intranet.js
function tourCerrar(silencio){
  if(__tour && !silencio) tourMarcarVisto(__tour.nombre);
  __tour = null;
  const ov = document.getElementById('tour-ov'); if(ov) ov.remove();
  document.removeEventListener('keydown', tourTeclas);
  window.removeEventListener('resize', tourPintar);
}

// ← 07-intranet.js
function tourAuto(nombre){
  if(!CURRENT_USER || !IS_STAFF || tourVisto(nombre) || __tour) return;
  let n = 0;
  const intentar = () => {
    if(tourPantallaActual() !== nombre || __tour || tourVisto(nombre)) return;
    // si hay otra ventana delante (bienvenida del Aula, aviso de fichar…), se espera a que se cierre
    if(document.querySelector('#av-guia-ov, .sg-ov, .mfa, #bloqueo-ov, .gi-ov, .guia-ov, #jor-panel')){ if(++n < 300) setTimeout(intentar, 1000); return; }
    tourIniciar(nombre);
  };
  setTimeout(intentar, 900);
}

// ← 07-intranet.js
function tourBoton(nombre, host, antes){
  if(!host || host.querySelector('.tour-lanzar')) return;
  const b = document.createElement('button'); b.className = 'tour-lanzar'; b.type = 'button';
  b.innerHTML = '🎯 ' + acL('Visita guiada', 'Visita guiada'); b.onclick = () => tourIniciar(nombre);
  if(antes) host.insertBefore(b, antes); else host.appendChild(b);
}
;window.__modulosListos && window.__modulosListos('contenidos');
