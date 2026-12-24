// Módulo «informes» de Logos Intranet v328 · se carga solo cuando hace falta (fase 2)
// ← 01-intranet.js
async function jusExcel(){
  const D = window.__jusDatos; if(!D) return;
  const yo = String(CURRENT_USER.email || '').toLowerCase(), mios = window.__jus.solo === 'mios';
  const lista = (window.__jusVista || D.todos);
  const sxT = { mujer: 'Chica', hombre: 'Chico', otro: 'Otro' };
  const cab1 = ['Joven', 'Edad', 'Sexo', 'Familia', 'Teléfono familia', 'Actividades autorizadas', 'Trabajos apuntados', 'Último trabajo', 'Técnicos/as', 'Programa', 'Consentimiento', 'Seguimiento', 'Cierre del seguimiento'];
  const f1x = lista.map(m => { const f = D.fam[m.familiar_usuario_id] || D.fam['libre:' + m.id] || {}, tr = jusTrabajoDe(m); return [m.nombre_completo || '', (typeof plEdatAvui === 'function' ? (plEdatAvui(m) ?? '') : (m.fecha_nacimiento ? Number(jaEdad(m.fecha_nacimiento)) : '')), sxT[m.sexo] || 'No consta', f.nombre_completo || '', f.telefono || '', D.nAct[m.id] || 0, tr.length, tr[0] ? tr[0].fecha + ' · ' + (tr[0].objetivo || '') : '', [...new Set(tr.map(a => nombreTecnico(a.tecnico_email) || a.tecnico_email))].join(', ')]; });
  const consT = m => m.consentimiento_tipo === 'digital' ? 'Firmado digital' + (m.consentimiento_fecha ? ' ' + String(m.consentimiento_fecha).slice(0, 10) : '') : m.consentimiento_tipo === 'paper' ? 'En papel' : 'Pendiente';
  const f1 = f1x.map((r, i) => { const m = lista[i]; return r.concat([m.programa === 'petit_lleure' ? 'Petit Lleure' : (m.programa || 'Jóvenes en acción'), consT(m), m.seguimiento_estado === 'cerrado' ? 'Cerrado' : 'Abierto', m.seguimiento_estado === 'cerrado' ? [m.seguimiento_cierre_fecha || '', m.seguimiento_cierre_nota || ''].filter(Boolean).join(' · ') : '']); });
  const idsF = new Set(lista.map(m => m.familiar_usuario_id).filter(Boolean)), idsM = new Set(lista.map(m => String(m.id)));
  const cab2 = ['Fecha', 'Joven / familia', 'Qué se hizo', 'Explicación', 'Técnico/a'];
  const f2 = D.acts.filter(a => (a.menor_id ? idsM.has(String(a.menor_id)) : idsF.has(a.usuario_id)) && (!mios || String(a.tecnico_email).toLowerCase() === yo)).map(a => [a.fecha, a.menor_id ? ((D.todos.find(m => String(m.id) === String(a.menor_id)) || {}).nombre_completo || '') : ((D.fam[a.usuario_id] || {}).nombre_completo || '') + ' (familia)', a.objetivo || '', a.descripcion || '', nombreTecnico(a.tecnico_email) || a.tecnico_email]);
  if(!window.ExcelJS){ descargarXLSX(cab1, f1, 'Jovenes-en-accion-' + isoLocal() + '.xlsx', 'Jóvenes'); return; }
  const libro = new window.ExcelJS.Workbook(); libro.calcProperties = { fullCalcOnLoad: true };
  const hoja = (nom, titulo, cab, filas, anchos) => { const h = libro.addWorksheet(nom, { views: [{ state: 'frozen', ySplit: 3 }] });
    h.mergeCells(1, 1, 1, cab.length); h.getCell(1, 1).value = titulo; h.getCell(1, 1).font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } }; h.getCell(1, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D5E35' } }; h.getRow(1).height = 26;
    h.mergeCells(2, 1, 2, cab.length); h.getCell(2, 1).value = (mios ? 'Mis usuarios · ' + (nombreTecnico(CURRENT_USER.email) || CURRENT_USER.email) : 'Todos los de Jóvenes en acción') + ' · generado el ' + new Date().toLocaleDateString('es-ES') + ' · uso interno'; h.getCell(2, 1).font = { italic: true, size: 10, color: { argb: 'FF5D6B82' } };
    h.addRow(cab).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D5E35' } }; c.alignment = { wrapText: true, vertical: 'middle' }; });
    filas.forEach((f, i) => h.addRow(f).eachCell({ includeEmpty: true }, c => { c.border = { bottom: { style: 'thin', color: { argb: 'FFC9D6E6' } } }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F8F3' } }; }));
    anchos.forEach((w, i) => { h.getColumn(i + 1).width = w; }); h.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: cab.length } }; return h; };
  const h1 = hoja('Jóvenes', 'Jóvenes en acción · usuarios', cab1, f1, [30, 7, 10, 28, 15, 12, 12, 34, 28, 16, 22, 12, 34]);
  const rT = 4 + f1.length + 1; h1.getCell(rT, 1).value = 'Total jóvenes'; h1.getCell(rT, 2).value = { formula: `COUNTA(A4:A${3 + f1.length})`, result: f1.length };
  h1.getCell(rT, 6).value = { formula: `SUM(F4:F${3 + f1.length})`, result: f1.reduce((t, r) => t + r[5], 0) }; h1.getCell(rT, 7).value = { formula: `SUM(G4:G${3 + f1.length})`, result: f1.reduce((t, r) => t + r[6], 0) };
  h1.getCell(rT + 1, 1).value = 'Chicas'; h1.getCell(rT + 1, 2).value = { formula: `COUNTIF(C4:C${3 + f1.length},"Chica")`, result: f1.filter(r => r[2] === 'Chica').length };
  h1.getCell(rT + 2, 1).value = 'Chicos'; h1.getCell(rT + 2, 2).value = { formula: `COUNTIF(C4:C${3 + f1.length},"Chico")`, result: f1.filter(r => r[2] === 'Chico').length };
  [rT, rT + 1, rT + 2].forEach(r => h1.getRow(r).eachCell(c => { c.font = { bold: true, color: { argb: 'FF1D5E35' } }; }));
  hoja('Trabajo hecho', 'Jóvenes en acción · trabajo hecho', cab2, f2, [12, 30, 30, 60, 24]);
  // Actividades en grupo: una fila por actividad (misma fecha y mismo nombre), con cuántos niños/as y quién la hizo
  const grupos = {};
  D.acts.filter(a => a.menor_id && idsM.has(String(a.menor_id)) && /en grupo|en grup/.test(String(a.descripcion || '')) && (!mios || String(a.tecnico_email).toLowerCase() === yo)).forEach(a => {
    const k = a.fecha + '|' + (a.objetivo || ''); const g = grupos[k] = grupos[k] || { fecha: a.fecha, act: a.objetivo || '', n: 0, tec: new Set(), nombres: [] };
    g.n++; g.tec.add(nombreTecnico(a.tecnico_email) || a.tecnico_email || ''); const m = D.todos.find(x => String(x.id) === String(a.menor_id)); if(m) g.nombres.push(m.nombre_completo); });
  const f3 = Object.values(grupos).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha))).map(g => [g.fecha, g.act, g.n, [...g.tec].join(', '), g.nombres.join(', ')]);
  if(f3.length) hoja('Actividades en grupo', 'Jóvenes en acción · actividades en grupo', ['Fecha', 'Actividad', 'Niños/as', 'Técnico/a', 'Quiénes'], f3, [12, 40, 10, 24, 80]);
  const buf = await libro.xlsx.writeBuffer();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Jovenes-en-accion-' + (mios ? 'mis-usuarios-' : '') + isoLocal() + '.xlsx');
}

// ← 01-intranet.js
async function exportarAutorizacionesExcel(actId){
  const { cabecera, filas, titulo } = await datosExportAutorizaciones(actId);
  descargarXLSX(cabecera, filas, 'Autorizaciones-' + titulo.replace(/[^a-zA-Z0-9]+/g, '-') + '.xlsx', 'Autorizaciones');
}

// ← 01-intranet.js
function exportarSalidaExcel(){ const { cabecera, filas } = datosExportSalida(); descargarXLSX(cabecera, filas, 'Salida-sola-del-centro.xlsx', 'Salida sola'); }

// ← 01-intranet.js
async function exportarAtencionesExcel(uid){
  const ca = LANG_I === 'ca';
  const r = await traerTodoPaginado((a, b) => { let q = sb.from('atenciones').select('*').order('creado_en', { ascending: true }); if(uid) q = q.eq('usuario_id', uid); return q.range(a, b); });
  if(r.error){ alert(r.error.message); return; }
  const filas = r.data || [];
  if(!filas.length){ alert(acL('Todavía no hay atenciones registradas.', 'Encara no hi ha atencions registrades.')); return; }
  const ids = [...new Set(filas.map(f => f.usuario_id).filter(Boolean))];
  const perfiles = {};
  for(let i = 0; i < ids.length; i += 150){
    const { data } = await sb.from('perfiles').select('id, nombre_completo, email, telefono, dni_nie, fecha_nacimiento, sexo, municipio, situacion_laboral, nivel_ingresos').in('id', ids.slice(i, i + 150));
    (data || []).forEach(p => { perfiles[p.id] = p; });
  }
  const lista = (arr, opts) => (arr || []).map(v => etiquetaOpt(opts, v)).join(', ');
  const cabecera = ['Nº', 'Fecha', 'Hora', 'Técnico', 'Persona (referencia)', 'Nombre en la ficha', 'Correo', 'Teléfono', 'DNI/NIE', 'Fecha de nacimiento', 'Sexo', 'Municipio', 'Situación laboral', 'Ingresos',
    'Duración (min)', 'Prestaciones', 'Trámites Bretxa', 'Derivación a programas', 'Talleres', 'Situación residencial (ETHOS)', 'Derivación', 'Emprendeduría', 'Ha encontrado trabajo', 'Cómo nos conoció', 'Necesidades no catalogadas', 'Notas'];
  const filasXls = filas.map((a, i) => {
    const pf = perfiles[a.usuario_id] || {}, d = new Date(a.creado_en);
    return [i + 1, d.toLocaleDateString('es-ES'), d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }), nombreTecnico(a.creado_por_email), a.nombre_referencia || '',
      pf.nombre_completo || '', pf.email || '', pf.telefono || '', pf.dni_nie || '', pf.fecha_nacimiento || '', pf.sexo || '', pf.municipio || '', pf.situacion_laboral || '', pf.nivel_ingresos || '',
      a.duracion_minutos ?? '', lista(a.prestaciones, PRESTACIONES_OPTS), lista(a.tramites_bretxa, TRAMITES_BRETXA_OPTS), lista(a.derivacion_programas, PROGRAMAS_OPTS), lista(a.talleres, TALLERES_OPTS),
      a.ethos ? etiquetaOpt(ETHOS_OPTS, a.ethos) : '', a.derivacion ? etiquetaOpt(DERIVACION_OPTS, a.derivacion) : '', lista(a.emprendeduria, EMPRENDEDURIA_OPTS), a.encontro_trabajo ? trabajoEtiqueta(a.encontro_trabajo).replace('💼 ', '') : '',
      a.como_conocio ? etiquetaOpt(COMO_CONOCIO_OPTS, a.como_conocio) : '', a.necesidades_no_catalogadas || '', a.notas || ''];
  });
  const nombre = uid ? 'Atenciones-' + String((perfiles[uid] || {}).nombre_completo || 'persona').replace(/[^a-zA-Z0-9]+/g, '-') + '.xlsx' : 'Atenciones-Logos-' + isoLocal() + '.xlsx';
  await descargarXLSX(cabecera, filasXls, nombre, 'Atenciones');
}

// ← 01-intranet.js
async function obtenerPersonasParaExport(completo){
  const texto = (__personasUltimoTexto || '').trim(), hayTexto = texto.length >= 2, q = normTxt(texto);
  if(__personasVista === 'hist' && HISTORICAS_OK){
    const res = await traerTodoPaginado((a, b) => sb.from('personas_historicas').select('*').order('anio', { ascending:true }).order('nombre_completo', { ascending:true }).range(a, b));
    const datos = (res.data || []).filter(p => !hayTexto || normTxt(p.nombre_completo).includes(q));
    const extra = []; datos.forEach(p => { if(p.datos && typeof p.datos === 'object') Object.keys(p.datos).forEach(k => { if(!extra.includes(k) && !/^ethos$/i.test(k)) extra.push(k); }); });
    return { cabecera: ['Código', 'Año', 'Fecha de alta', 'Nombre', 'DNI/NIE', 'Teléfono', 'Correo', 'Código postal', 'Municipio', 'Sexo', 'Fecha de nacimiento', 'Edad en el alta', 'Nacionalidad', 'Tipo (trámite/servicio/proyecto)', 'Servicio', 'Proyecto', 'Notas', 'ETHOS', 'Lote de importación'].concat(extra),
      filas: datos.map(p => [p.codigo || '', p.anio || '', personaFecha(p.fecha_alta), p.nombre_completo || '', p.dni_nie || '', p.telefono || '', p.email || '', p.cp || '', p.municipio || '', p.sexo || '', personaFecha(p.fecha_nacimiento), p.edad_alta != null ? p.edad_alta : '', p.nacionalidad || '', p.tipo || '', p.servicio || '', p.proyecto || '', p.notas || '', ethosLargo(p.ethos) || ((p.datos && (p.datos.ETHOS || p.datos.Ethos || p.datos.ethos)) || ''), p.origen || ''].concat(extra.map(k => (p.datos && p.datos[k]) || ''))) };
  }
  const cols = completo ? '*' : 'id, nombre_completo, dni_nie, telefono, municipio, calle' + (FECHA_ALTA_OK ? ', fecha_alta' : '') + (PERFIL_ETHOS ? ', ethos' : '');
  const hoyIsoExp = isoLocal();
  const [perfRes, trRes, atRes, acRes, pyRes, ciRes, stRes] = await Promise.all([
    traerTodoPaginado((a, b) => sb.from('perfiles').select(cols).not('nombre_completo', 'is', null).order('nombre_completo', { ascending:true }).range(a, b)),
    traerTodoPaginado((a, b) => sb.from('tramites').select('usuario_id, nombre_servicio, estado').range(a, b)),
    traerTodoPaginado((a, b) => sb.from('atenciones').select('usuario_id, prestaciones, tramites_bretxa, emprendeduria').not('usuario_id', 'is', null).range(a, b)),
    traerTodoPaginado((a, b) => sb.from('actuaciones').select('id, usuario_id, categoria, proyecto_id').range(a, b)).then(r => r.error ? traerTodoPaginado((a, b) => sb.from('actuaciones').select('usuario_id, categoria, proyecto_id').range(a, b)) : r),
    sb.from('proyectos').select('id, nombre'),
    completo ? traerTodoPaginado((a, b) => sb.from('citas').select('usuario_id, fecha, hora, estado').gte('fecha', hoyIsoExp).order('fecha', { ascending:true }).range(a, b)) : Promise.resolve({ data: [] }),
    completo ? sb.from('staff').select('email, nombre') : Promise.resolve({ data: [] })
  ]);
  ((stRes && stRes.data) || []).forEach(x => { if(x.nombre) __mapaNombresTecnicos[x.email] = x.nombre; });
  const proximaCita = {}; sinBorrados(ciRes && ciRes.data).forEach(c => { if(c.usuario_id && !proximaCita[c.usuario_id]) proximaCita[c.usuario_id] = c; });
  const abiertos = {}; sinBorrados(trRes.data).forEach(r => { if(r.usuario_id && !trCerrado(r.estado)) abiertos[r.usuario_id] = (abiertos[r.usuario_id] || 0) + 1; });
  const nombreProy = {}; ((pyRes.data) || []).forEach(p => { nombreProy[p.id] = p.nombre; });
  const juntar = () => ({ tr: new Set(), sv: new Set(), py: new Set() });
  const porPersona = {};
  const de = id => (porPersona[id] = porPersona[id] || juntar());
  sinBorrados(trRes.data).forEach(r => { if(r.usuario_id && r.nombre_servicio) de(r.usuario_id).tr.add(r.nombre_servicio); });
  (atRes.data || []).forEach(r => { if(!r.usuario_id) return; [...(r.prestaciones || []), ...(r.tramites_bretxa || []), ...(r.emprendeduria || [])].forEach(s => s && de(r.usuario_id).sv.add(s)); });
  (acRes.data || []).forEach(r => { if(!r.usuario_id) return; if(r.categoria) de(r.usuario_id).sv.add(r.categoria); if(r.proyecto_id && nombreProy[r.proyecto_id]) de(r.usuario_id).py.add(nombreProy[r.proyecto_id]); });
  try { const acUid = {}; (acRes.data || []).forEach(r => { if(r.id) acUid[r.id] = r.usuario_id; }); (await apTodas()).forEach(x => { const u = acUid[x.actuacion_id]; if(u && nombreProy[x.proyecto_id]) de(u).py.add(nombreProy[x.proyecto_id]); }); } catch(e){}   // v350 · varios proyectos por actuación
  let perfiles = perfRes.data || [];
  if(hayTexto) perfiles = perfiles.filter(p => normTxt(p.nombre_completo).includes(q));
  const lista = s => [...s].join('; ');
  if(completo){
    const ca = LANG_I === 'ca';
    return {
      cabecera: CAMPOS_PERSONA.map(personaEtiqueta).concat(ca ? ['Any d\'alta', 'Mes d\'alta', 'Tràmits', 'Tràmits oberts', 'Serveis', 'Projectes', 'Propera cita', 'Tipus de fitxa'] : ['Año de alta', 'Mes de alta', 'Trámites', 'Trámites abiertos', 'Servicios', 'Proyectos', 'Próxima cita', 'Tipo de ficha']),
      filas: perfiles.map(p => { const x = porPersona[p.id] || juntar(); const d = new Date(p.fecha_alta || p.creado_en || ''); const ok = !isNaN(d); const pc = proximaCita[p.id];
        return CAMPOS_PERSONA.map(c => c[3](p)).concat([ok ? d.getFullYear() : '', ok ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : '', lista(x.tr), abiertos[p.id] ? String(abiertos[p.id]) : '', lista(x.sv), lista(x.py), pc ? personaFecha(pc.fecha) + (pc.hora ? ' ' + String(pc.hora).slice(0, 5) : '') : '', ca ? 'Amb compte' : 'Con cuenta']); })
        .concat(await histExportFilas(perfRes.data || [], hayTexto ? q : ''))
    };
  }
  return {
    cabecera: ['Nombre', 'DNI/NIE', 'Teléfono', 'Municipio', 'Dirección', 'Fecha de alta (primer registro)', 'Año de alta', 'Mes de alta', 'ETHOS', 'Trámites', 'Servicios', 'Proyectos'],
    filas: perfiles.map(p => { const x = porPersona[p.id] || juntar(); const d = p.fecha_alta ? new Date(p.fecha_alta) : null; const ok = d && !isNaN(d);
      return [p.nombre_completo || '', p.dni_nie || '', p.telefono || '', p.municipio || '', p.calle || '',
        ok ? d.toISOString().slice(0, 10) : '', ok ? d.getFullYear() : '', ok ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : '', ethosLargo(p.ethos), lista(x.tr), lista(x.sv), lista(x.py)]; })
  };
}

// ← 01-intranet.js
async function exportarPersonasExcel(){
  const { cabecera, filas } = await obtenerPersonasParaExport(true);
  descargarXLSX(cabecera, filas, __personasVista === 'hist' ? 'Personas-historico.xlsx' : 'Personas-usuarias.xlsx', __personasVista === 'hist' ? 'Histórico' : 'Personas');
}

// ← 01-intranet.js
async function exportarPersonasPDF(){
  // Mismos datos que el Excel, pero en formato ficha: un bloque por persona (se lee bien aunque haya muchos datos)
  const { cabecera, filas } = await obtenerPersonasParaExport(true);
  if(!(window.jspdf && window.jspdf.jsPDF && (new window.jspdf.jsPDF()).autoTable)){ alert(LANG_I === 'ca' ? 'No s\'ha pogut carregar el generador de PDF. Recarrega la pàgina i torna-ho a provar.' : 'No se ha podido cargar el generador de PDF. Recarga la página e inténtalo de nuevo.'); return; }
  const hist = __personasVista === 'hist';
  construirPDFFichas(hist ? 'Personas usuarias · Histórico' : 'Personas usuarias', cabecera, filas).save(hist ? 'Personas-historico.pdf' : 'Personas-usuarias.pdf');
}

// ← 01-intranet.js
function construirPDFFichas(titulo, cabecera, filas){
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const ca = LANG_I === 'ca';
  const limpia = v => String(expTexto(v)).replace(/[\u{1F000}-\u{1FFFF}←-⇿⌀-➿⬀-⯿️‍]/gu, '').replace(/[ \t]{2,}/g, ' ').trim();
  const iNom = Math.max(0, cabecera.findIndex(c => /^(nombre|nom)$/i.test(String(c).trim())));
  const W = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(30, 63, 102); pdf.rect(0, 0, W, 24, 'F');
  pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(16); pdf.text(limpia(titulo) + ' — Logos Intranet', 12, 12);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
  pdf.text(new Date().toLocaleString('es-ES') + '  ·  ' + filas.length + ' ' + (filas.length === 1 ? (ca ? 'persona' : 'persona') : (ca ? 'persones' : 'personas')), 12, 19);
  let y = 31;
  filas.forEach((f, n) => {
    const nombre = limpia(f[iNom]) || (ca ? 'Sense nom' : 'Sin nombre');
    const pares = cabecera.map((c, i) => [limpia(c), limpia(f[i])]).filter((x, i) => i !== iNom && x[1] !== '');
    const body = [];
    for(let k = 0; k < pares.length; k += 2){ const a = pares[k], b = pares[k + 1] || ['', '']; body.push([a[0], a[1], b[0], b[1]]); }
    if(!body.length) body.push([{ content: ca ? 'Sense més dades' : 'Sin más datos', colSpan: 4 }]);
    pdf.autoTable({
      startY: y, margin: { left: 12, right: 12, top: 14, bottom: 14 }, theme: 'grid', pageBreak: 'auto', rowPageBreak: 'avoid', showHead: 'everyPage',
      head: [[{ content: (n + 1) + '. ' + nombre, colSpan: 4, styles: { fillColor: [62, 111, 163], textColor: 255, fontStyle: 'bold', fontSize: 10.5, halign: 'left' } }]],
      body,
      styles: { fontSize: 8.5, cellPadding: 1.6, overflow: 'linebreak', valign: 'top', lineColor: [201, 214, 230], lineWidth: 0.2, textColor: [22, 35, 63] },
      columnStyles: { 0: { cellWidth: 34, fontStyle: 'bold', textColor: [70, 85, 110] }, 1: { cellWidth: 59 }, 2: { cellWidth: 34, fontStyle: 'bold', textColor: [70, 85, 110] }, 3: { cellWidth: 'auto' } },
      alternateRowStyles: { fillColor: [244, 247, 251] }
    });
    y = pdf.lastAutoTable.finalY + 5;
    // si el siguiente bloque no cabe ni empezado, se pasa a la página siguiente
    if(y > pdf.internal.pageSize.getHeight() - 40 && n < filas.length - 1){ pdf.addPage(); y = 16; }
  });
  const total = pdf.getNumberOfPages();
  for(let p = 1; p <= total; p++){
    pdf.setPage(p);
    const w = pdf.internal.pageSize.getWidth(), h = pdf.internal.pageSize.getHeight();
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(130, 130, 130);
    pdf.text('Logos Intranet · ' + (ca ? 'Document confidencial amb dades personals (RGPD)' : 'Documento confidencial con datos personales (RGPD)'), 12, h - 6);
    pdf.text((ca ? 'Pàgina ' : 'Página ') + p + (ca ? ' de ' : ' de ') + total, w - 12, h - 6, { align: 'right' });
  }
  return pdf;
}

// ← 01-intranet.js
async function alcancePersonasPintar(idHost){
  const host = document.getElementById(idHost); if(!host) return;
  const esCA = LANG_I === 'ca';
  try {
    const [h, perf] = await Promise.all([
      HISTORICAS_OK ? sb.rpc('historicos_resumen') : Promise.resolve({ data: null }),
      traerTodoPaginado((a, b) => sb.from('perfiles').select('fecha_alta').not('nombre_completo', 'is', null).range(a, b))
    ]);
    const hist = (h.data && h.data.por_anio) || [];
    const porAnio = {}, mesesAct = {}; let sinFecha = 0;
    hist.forEach(x => { (porAnio[x.anio] = porAnio[x.anio] || { h: 0, a: 0 }).h += (x.personas != null ? x.personas : x.total); });
    if(!perf.error){
      (perf.data || []).forEach(p => {
        const d = p.fecha_alta ? new Date(p.fecha_alta) : null;
        if(!d || isNaN(d)){ sinFecha++; return; }
        (porAnio[d.getFullYear()] = porAnio[d.getFullYear()] || { h: 0, a: 0 }).a++;
        mesesAct[d.getFullYear() + '-' + d.getMonth()] = (mesesAct[d.getFullYear() + '-' + d.getMonth()] || 0) + 1;
      });
    }
    // Por año: personas DISTINTAS atendidas cada año (con cuenta + histórico + sin ficha), igual que «Estadísticas» y la memoria
    let TR = null; try { TR = estTrayectoria((await estCargarPersonas()).filas); } catch(e){}
    if(TR && TR.anios.length){ Object.keys(porAnio).forEach(k => delete porAnio[k]); TR.anios.forEach(a => { const x = TR.por[a]; porAnio[a] = { h: x.papel, a: x.cuenta + x.sinficha + (x.joven || 0) }; }); }
    const anios = Object.keys(porAnio).map(Number).filter(estAnioOk).sort((a, b) => b - a);
    if(!anios.length){ host.innerHTML = ''; return; }
    const max = Math.max(...anios.map(a => porAnio[a].h + porAnio[a].a));
    const total = TR ? TR.total : anios.reduce((s, a) => s + porAnio[a].h + porAnio[a].a, 0);
    const anioAct = new Date().getFullYear();
    const meses = Array.from({ length: 12 }, (_, m) => [m, mesesAct[anioAct + '-' + m] || 0]).filter(([m, n], i, arr) => n > 0 || m <= new Date().getMonth());
    const maxMes = Math.max(1, ...meses.map(x => x[1]));
    const servicios = {};
    ((h.data && h.data.por_servicio) || []).forEach(x => { servicios[x.servicio] = (servicios[x.servicio] || 0) + x.total; });
    const topServ = Object.entries(servicios).filter(([s]) => s !== 'sin dato').sort((a, b) => b[1] - a[1]).slice(0, 8);
    host.innerHTML = `<div class="panel-card">
      <h3>👥 ${esCA?'Persones ateses per any':'Personas atendidas por año'} <span class="plegable-n" style="font-size:12px;">${total.toLocaleString()}</span></h3>
      <p class="subtle" style="margin:0 0 8px;font-size:12px;">${esCA?'Persones diferents (el total compta cada persona una vegada; per any, cada persona compta en cada any en què se l\'ha atès). Històric + amb compte + sense fitxa.':'Personas distintas (el total cuenta a cada persona una vez; por año, cada persona cuenta en cada año en que se la atendió). Histórico + con cuenta + sin ficha.'}${TR && TR.dudosas ? ' ' + (esCA ? `${TR.dudosas} amb data d'alta dubtosa (abans del ${EST_ANIO_MIN}): revisa-la a la fitxa.` : `${TR.dudosas} con fecha de alta dudosa (antes de ${EST_ANIO_MIN}): revísala en la ficha.`) : ''}${sinFecha ? ` ${sinFecha} ${esCA?'sense data d\'alta no compten.':'sin fecha de alta no cuentan.'}` : ''}</p>
      ${anios.map(a => barRow(`${a}${porAnio[a].a && porAnio[a].h ? ` <span class="subtle" style="font-size:11px;">(${porAnio[a].h.toLocaleString()} ${esCA?'històric':'histórico'} + ${porAnio[a].a.toLocaleString()})</span>` : ''}`, porAnio[a].h + porAnio[a].a, max)).join('')}
      <h4 style="margin:14px 0 6px;font-size:13px;">${esCA?'Altes per mes':'Altas por mes'} · ${anioAct}</h4>
      ${meses.map(([m, n]) => barRow(nombreMes(m), n, maxMes)).join('')}
      ${topServ.length ? `<h4 style="margin:14px 0 6px;font-size:13px;">${esCA?'Històric per servei / tràmit / projecte':'Histórico por servicio / trámite / proyecto'}</h4>${topServ.map(([s, n]) => barRow(escAttr(s), n, topServ[0][1])).join('')}` : ''}
    </div>`;
    activarBarras();
  } catch(e){ host.innerHTML = ''; }
}

// ← 01-intranet.js
let __seguimientoBusquedaTimeout = null;

// ← 01-intranet.js
function segRango(per){
  const hoy = new Date(), h = isoLocal(hoy);
  if(per === 'dia') return [h, h];
  if(per === 'semana'){ const l = new Date(hoy); l.setDate(l.getDate() - ((l.getDay() + 6) % 7)); return [isoLocal(l), h]; }
  if(per === 'mes') return [h.slice(0, 8) + '01', h];
  return null;
}

// ← 01-intranet.js
const segEnRango = (item, r) => { if(!r) return true; const f = String(item.fecha || '').slice(0, 10); return f >= r[0] && f <= r[1]; };

// ← 01-intranet.js
function segPeriodo(per){
  window.__segPeriodo = window.__segPeriodo === per ? null : per;
  renderResultadosSeguimiento(((document.getElementById('seguimiento-busqueda') || {}).value || '').trim().toLowerCase());
}

// ← 01-intranet.js
function segPeriodoBarra(){
  const host = document.getElementById('seg-per'); if(!host) return;
  const cuenta = per => { const r = segRango(per); return (__seguimientoPersonasOrdenadas || []).filter(([, l]) => l.some(x => segEnRango(x, r))).length; };
  host.innerHTML = [['dia', 'Hoy', 'Avui'], ['semana', 'Esta semana', 'Aquesta setmana'], ['mes', 'Este mes', 'Aquest mes'], ['todo', 'Todo', 'Tot']].map(([k, es, ca]) =>
    `<button type="button" class="seg-chip${window.__segPeriodo === k ? ' on' : ''}" onclick="segPeriodo('${k}')">${acL(es, ca)} <b>${cuenta(k)}</b></button>`).join('')
    + `<span class="subtle seg-per-t">${acL('personas con movimiento', 'persones amb moviment')}</span>`;
}

// ← 01-intranet.js
function toggleSoloTramitesSeguimiento(activo){
  __seguimientoSoloTramites = activo;
  const texto = document.getElementById('seguimiento-busqueda').value.trim().toLowerCase();
  renderResultadosSeguimiento(texto);
}

// ← 01-intranet.js
function filaItemSeguimiento(item){
  const t = TI[LANG_I];
  const fechaFmt = item.fecha ? new Date(item.fecha).toLocaleDateString(t.localeFecha) : '—';
  if(item.tipo === 'tramite'){
    return `<div class="panel-stat-row"><span>📄 ${fechaFmt} — ${item.data.nombre_servicio}</span><span class="chip ${item.data.estado==='hecho'?'good':'gold'}">${item.data.estado}</span></div>`;
  }
  const ac = item.data;
  return actuacionLineaHtml(ac, { vincular: !ac.usuario_id });
}

// ← 01-intranet.js
function buscarSeguimiento(texto){
  clearTimeout(__seguimientoBusquedaTimeout);
  __seguimientoBusquedaTimeout = setTimeout(() => renderResultadosSeguimiento(texto.trim().toLowerCase()), 250);
}

// ← 01-intranet.js
function renderResultadosSeguimiento(busqueda){
  const t = TI[LANG_I];
  const esCA = LANG_I === 'ca';
  const cont = document.getElementById('seguimiento-resultados');
  if(!cont) return;

  let personasFiltradas = busqueda
    ? __seguimientoPersonasOrdenadas.filter(([usuarioId]) => (__seguimientoNombres[usuarioId] || '').toLowerCase().includes(busqueda))
    : __seguimientoPersonasOrdenadas;

  let sinPersonaFiltrada = __seguimientoSinPersona;
  segPeriodoBarra();
  // v303 · sin búsqueda, sin periodo y sin «solo trámites»: no se despliega la lista (se pide arriba)
  if(!busqueda && !window.__segPeriodo && !__seguimientoSoloTramites){
    cont.innerHTML = `<div class="empty-note seg-pide">👆 ${acL('Elige <strong>Hoy</strong>, <strong>Esta semana</strong>, <strong>Este mes</strong> o <strong>Todo</strong>, o busca a una persona por su nombre.', 'Tria <strong>Avui</strong>, <strong>Aquesta setmana</strong>, <strong>Aquest mes</strong> o <strong>Tot</strong>, o cerca una persona pel seu nom.')}</div>`;
    return;
  }
  { const r = segRango(window.__segPeriodo);
    if(r){ personasFiltradas = personasFiltradas.map(([u, l]) => [u, l.filter(x => segEnRango(x, r))]).filter(([, l]) => l.length); sinPersonaFiltrada = sinPersonaFiltrada.filter(x => segEnRango(x, r)); } }

  if(__seguimientoSoloTramites){
    personasFiltradas = personasFiltradas
      .map(([usuarioId, lista]) => [usuarioId, lista.filter(item => item.tipo === 'tramite' && !trCerrado(item.data.estado))])
      .filter(([, lista]) => lista.length);
    sinPersonaFiltrada = sinPersonaFiltrada.filter(item => item.tipo === 'tramite' && !trCerrado(item.data.estado));
  }

  const enCursoDe = lista => lista.filter(x => x.tipo === 'tramite' && !trCerrado(x.data.estado)).length;
  const ultimaDe = lista => { const m = Math.max(...lista.map(x => new Date(x.fecha || 0).getTime())); return m ? new Date(m).toLocaleDateString(t.localeFecha) : '—'; };
  const abrirPorDefecto = __seguimientoSoloTramites || (!!busqueda && personasFiltradas.length <= 3);

  const carpetasPersonas = personasFiltradas.map(([usuarioId, lista]) => {
    const enCurso = enCursoDe(lista);
    return carpetaDesplegable({
      clave: 'exp:' + usuarioId, titulo: __seguimientoNombres[usuarioId] || t.sinNombre, cuenta: lista.length, forzar: abrirPorDefecto,
      etiquetas: (enCurso ? `<span class="chip gold" style="font-size:11px;">${enCurso} ${esCA ? (enCurso === 1 ? 'tràmit en curs' : 'tràmits en curs') : (enCurso === 1 ? 'trámite en curso' : 'trámites en curso')}</span>` : '')
        + `<span class="subtle" style="margin:0;font-size:11.5px;font-weight:400;">${esCA?'Última':'Última'}: ${ultimaDe(lista)}</span>`,
      cuerpo: `<div style="padding:8px 0 2px;"><button class="link-btn" style="font-size:12px;" onclick="verPersonaStaff('${usuarioId}','seguimiento')">${t.verInfoCompleta}</button></div>${lista.map(filaItemSeguimiento).join('')}`
    });
  }).join('');

  const carpetaSinPersona = (!busqueda && sinPersonaFiltrada.length)
    ? carpetaDesplegable({ clave: 'exp:__sin__', icono: '🔗', titulo: esCA?'Sense persona vinculada':'Sin persona vinculada', cuenta: sinPersonaFiltrada.length,
        cuerpo: sinPersonaFiltrada.slice().sort((a, b) => new Date(b.fecha || 0) - new Date(a.fecha || 0)).map(filaItemSeguimiento).join('') })
    : '';

  const barra = personasFiltradas.length > 1 ? carpetasBarra(`${personasFiltradas.length} ${esCA?'persones':'personas'}`) : '';

  const mensajeVacio = busqueda
    ? (esCA?'Cap resultat.':'Sin resultados.')
    : (__seguimientoSoloTramites ? (esCA?'Cap tràmit en curs.':'Sin trámites en curso.') : t.sinActuacionesRegistradas);

  cont.innerHTML = (carpetasPersonas || carpetaSinPersona)
    ? `<div class="carpetas-lista">${barra}${carpetasPersonas}${carpetaSinPersona}</div>`
    : `<div class="empty-note">${mensajeVacio}</div>`;
}

// ← 01-intranet.js
async function irAProyectoDesdeFuera(proyectoId){
  showScreen('proyectos');
  await renderProyectosScreen();
  verProyecto(proyectoId);
}

// ← 01-intranet.js
let __docsBusquedaTimeout = null;

// ← 01-intranet.js
let __docsIdsProyBusqueda = [];

// ← 01-intranet.js
let __docsIdsPersBusqueda = [];

// ← 01-intranet.js
async function renderDocsGlobalScreen(){
  const cont = document.getElementById('docsglobal-content');
  const esCA = LANG_I === 'ca';
  __docsBusqueda = '';
  cont.innerHTML = `
    <p class="subtle">${esCA
      ? "Tots els documents de l'entitat en un sol lloc: generals, de projectes i de persones."
      : 'Todos los documentos de la entidad en un solo sitio: generales, de proyectos y de personas.'}</p>

    <div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><button class="link-btn" style="font-size:12px;" onclick="cargarResultadosDocs()">↻ ${esCA?'Actualitzar':'Actualizar'}</button></div>

    <div class="field">
      <input type="text" id="docs-busqueda" placeholder="🔎 ${esCA?'Cerca per nom de fitxer, persona o projecte…':'Buscar por nombre de archivo, persona o proyecto…'}" oninput="buscarDocsGlobal(this.value)">
    </div>

    <details class="carpeta" style="background:var(--ochre-soft);border-color:var(--ochre);margin-bottom:12px;">
      <summary><span>⬆️</span><span>${esCA?'Pujar un document general':'Subir un documento general'}</span></summary>
      <div class="carpeta-cuerpo" style="border-top-color:var(--ochre);">
        <p class="subtle" style="margin:8px 0;">${esCA?"Plantilles, formularis, protocols... de tota l'entitat.":'Plantillas, formularios, protocolos... de toda la entidad.'}</p>
        <div class="field">
          <label>${esCA?'Carpeta':'Carpeta'}</label>
          <select id="docgen-categoria" onchange="elegirCarpetaGeneral(this)">${CATEGORIAS_DOC_GENERAL.map(c => `<option value="${c}">${c}</option>`).join('')}<option value="__nueva__">➕ ${esCA?'Nova carpeta…':'Nueva carpeta…'}</option></select>
        </div>
        <div class="field"><input type="file" id="docgen-file-input"></div>
        <button class="primary-btn" onclick="subirDocumentoGeneral()">⬆️ ${esCA?'Pujar':'Subir'}</button>
      </div>
    </details>

    <div id="docs-resultados"><div class="placeholder">${TI[LANG_I].cargando}</div></div>
  `;
  await cargarResultadosDocs();
}

// ← 01-intranet.js
function buscarDocsGlobal(valor){
  clearTimeout(__docsBusquedaTimeout);
  __docsBusquedaTimeout = setTimeout(() => {
    __docsBusqueda = valor.trim().replace(/[,()%]/g, ' ').trim();
    cargarResultadosDocs();
  }, 300);
}

// ← 01-intranet.js
function filtrarQDocsProyectos(q){
  const b = __docsBusqueda;
  if(!b) return q;
  return __docsIdsProyBusqueda.length
    ? q.or(`nombre_archivo.ilike.%${b}%,proyecto_id.in.(${__docsIdsProyBusqueda.join(',')})`)
    : q.ilike('nombre_archivo', `%${b}%`);
}

// ← 01-intranet.js
function filtrarQDocsPersonas(q){
  const b = __docsBusqueda;
  if(!b) return q;
  return __docsIdsPersBusqueda.length
    ? q.or(`nombre_archivo.ilike.%${b}%,usuario_id.in.(${__docsIdsPersBusqueda.join(',')})`)
    : q.ilike('nombre_archivo', `%${b}%`);
}

// ← 01-intranet.js
async function cargarNombresPersonasDocs(lista){
  const ids = [...new Set(lista.map(d => d.usuario_id).filter(Boolean))].filter(id => !(id in __docsNombresPersona));
  if(!ids.length) return;
  const { data: perfiles } = await sb.from('perfiles').select('id, nombre_completo').in('id', ids);
  (perfiles || []).forEach(p => { __docsNombresPersona[p.id] = p.nombre_completo; });
}

// ← 01-intranet.js
async function cargarResultadosDocs(){
  const cont = document.getElementById('docs-resultados');
  if(!cont) return;
  __docsUltimaCarga = Date.now();
  const t = TI[LANG_I];
  const esCA = LANG_I === 'ca';
  const b = __docsBusqueda;

  const [{ data: proyectosLista }, { data: staffList }] = await Promise.all([
    sb.from('proyectos').select('id, nombre'),
    sb.from('staff').select('email, nombre')
  ]);
  (staffList || []).forEach(s => { if(s.nombre) __mapaNombresTecnicos[s.email] = s.nombre; });
  __docsNombresProyecto = {};
  (proyectosLista || []).forEach(p => { __docsNombresProyecto[p.id] = p.nombre; });

  __docsIdsProyBusqueda = b ? (proyectosLista || []).filter(p => (p.nombre || '').toLowerCase().includes(b.toLowerCase())).map(p => p.id) : [];
  __docsIdsPersBusqueda = [];
  if(b){
    const { data: pm } = await buscarPerfiles(b, 50, true);
    __docsIdsPersBusqueda = (pm || []).map(p => p.id);
  }

  let qGen = sb.from('documentos_generales').select('*').order('creado_en', { ascending:false });
  if(b) qGen = qGen.ilike('nombre_archivo', `%${b}%`);
  const qProy = filtrarQDocsProyectos(sb.from('proyecto_documentos').select('*', { count:'exact' }).order('creado_en', { ascending:false }).range(0, DOCS_PAGE_SIZE - 1));
  const qPers = filtrarQDocsPersonas(sb.from('documentos').select('*', { count:'exact' }).order('subido_en', { ascending:false }).range(0, DOCS_PAGE_SIZE - 1));

  const [genRes, proyRes, persRes] = await Promise.all([qGen, qProy, qPers]);
  const erroresCarga = [
    genRes.error && ((esCA?'Documents generals: ':'Documentos generales: ') + genRes.error.message),
    proyRes.error && ((esCA?'Documents de projectes: ':'Documentos de proyectos: ') + proyRes.error.message),
    persRes.error && ((esCA?'Documents de persones: ':'Documentos de personas: ') + persRes.error.message)
  ].filter(Boolean);
  const avisoErroresHtml = erroresCarga.length ? `
    <div class="panel-card" style="background:var(--alert-soft);border-color:var(--alert);margin-bottom:12px;">
      <strong>⚠️ ${esCA?'No s\'han pogut llegir alguns documents':'No se han podido leer algunos documentos'}</strong>
      ${erroresCarga.map(e => `<div style="font-size:12.5px;margin-top:3px;">${escAttr(e)}</div>`).join('')}
      <div class="subtle" style="font-size:12px;margin-top:4px;">${esCA?'Pot ser un permís de la base de dades: vegeu el fitxer SQL de permisos de l\'equip.':'Puede ser un permiso de la base de datos: ver el archivo SQL de permisos del equipo.'}</div>
    </div>` : '';
  __docsProyectos = proyRes.data || [];
  __docsProyTotal = proyRes.count || 0;
  __docsPersonas = persRes.data || [];
  __docsPersTotal = persRes.count || 0;
  await cargarNombresPersonasDocs(__docsPersonas);

  const porCategoria = {};
  (genRes.data || []).forEach(d => {
    const cat = d.categoria || 'Otros';
    if(!porCategoria[cat]) porCategoria[cat] = [];
    porCategoria[cat].push(d);
  });
  const generalesHtml = [...CATEGORIAS_DOC_GENERAL, ...Object.keys(porCategoria).filter(k => !CATEGORIAS_DOC_GENERAL.includes(k)).sort((a, b) => a.localeCompare(b))].map(cat => {
    const items = porCategoria[cat] || [];
    if(!items.length) return '';
    return carpetaDesplegable({
      clave: 'docg:' + cat, titulo: cat, cuenta: items.length, forzar: !!b,
      cuerpo: items.map(d => `
          <div class="panel-stat-row">
            <span>${escAttr(d.nombre_archivo)}<br><span class="subtle" style="font-size:11px;margin:0;">${escAttr(nombreTecnico(d.subido_por_email))} · ${new Date(d.creado_en).toLocaleDateString(t.localeFecha)}</span></span>
            <span style="display:flex;gap:10px;align-items:center;">
              <button class="link-btn" style="font-size:12px;" onclick="verDocumentoStaff('${d.ruta_storage}')">${t.ver}</button>
              <button class="link-btn" style="font-size:12px;color:var(--alert);" onclick="borrarDocumentoGeneral('${d.id}')">${esCA?'Esborrar':'Borrar'}</button>
            </span>
          </div>`).join('')
    });
  }).join('');
  const totalGenerales = (genRes.data || []).length;

  const hayBusqueda = !!b;
  const seccion = (clave, icono, titulo, total, cuerpo) => carpetaDesplegable({ clave: 'sec:' + clave, icono, titulo, cuenta: total, forzar: hayBusqueda && total > 0, cuerpo });

  cont.innerHTML = `
    ${avisoErroresHtml}
    ${seccion('generales', '📁', esCA?'Documents generals':'Documentos generales', totalGenerales,
      `<div class="carpetas-lista" style="padding-top:8px;">${generalesHtml || `<div class="empty-note">${b ? (esCA?'Cap resultat.':'Sin resultados.') : (esCA?'Encara no hi ha documents generals.':'Todavía no hay documentos generales.')}</div>`}</div>`)}
    ${seccion('proyectos', '📎', esCA?'Documents de projectes':'Documentos de proyectos', __docsProyTotal,
      `<div id="docs-lista-proyectos" style="padding-top:8px;">${htmlDocsProyectos()}</div>
       <div style="text-align:center;margin-top:8px;" id="docs-mas-proyectos">${botonCargarMasDocs(__docsProyectos.length, __docsProyTotal, 'cargarMasDocsProyectos')}</div>`)}
    ${seccion('personas', '👤', esCA?'Documents de persones':'Documentos de personas', __docsPersTotal,
      `<div id="docs-lista-personas" style="padding-top:8px;">${htmlDocsPersonas()}</div>
       <div style="text-align:center;margin-top:8px;" id="docs-mas-personas">${botonCargarMasDocs(__docsPersonas.length, __docsPersTotal, 'cargarMasDocsPersonas')}</div>`)}
  `;
}

// ← 01-intranet.js
function elegirCarpetaGeneral(sel){
  if(sel.value !== '__nueva__') return;
  const n = prompt(acL('Nombre de la carpeta nueva (por ejemplo: Convenios, Memorias, Subvenciones)', 'Nom de la carpeta nova (per exemple: Convenis, Memòries, Subvencions)'));
  if(n && n.trim()){ const o = document.createElement('option'); o.value = o.textContent = n.trim(); sel.insertBefore(o, sel.querySelector('[value=__nueva__]')); sel.value = n.trim(); }
  else sel.value = CATEGORIAS_DOC_GENERAL[0];
}

// ← 01-intranet.js
async function subirDocumentoGeneral(){
  const esCA = LANG_I === 'ca';
  const input = document.getElementById('docgen-file-input');
  if(!input.files.length){ alert(esCA?'Tria un fitxer.':'Elige un archivo.'); return; }
  const file = input.files[0];
  const categoria = document.getElementById('docgen-categoria').value;
  const path = `generales/${Date.now()}_${rutaSeguraArchivo(file.name)}`;

  const { error: errorSubida } = await sb.storage.from('documentos').upload(path, file);
  if(errorSubida){ alert((esCA?'No s\'ha pogut pujar el fitxer: ':'No se pudo subir el archivo: ') + errorSubida.message); return; }

  const { error } = await sb.from('documentos_generales').insert({
    nombre_archivo: file.name,
    ruta_storage: path,
    categoria,
    subido_por_email: CURRENT_USER.email
  });
  if(error){
    await sb.storage.from('documentos').remove([path]);   // no dejar el archivo suelto si el registro no se guardó
    alert((esCA?'No s\'ha pogut desar el document: ':'No se pudo guardar el documento: ') + error.message);
    return;
  }
  input.value = '';
  cargarResultadosDocs();
}

// ← 01-intranet.js
async function borrarDocumentoGeneral(id){
  const esCA = LANG_I === 'ca';
  if(!confirm(esCA?'Segur que vols esborrar aquest document?':'¿Seguro que quieres borrar este documento?')) return;
  const { error } = await sb.from('documentos_generales').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  cargarResultadosDocs();
}

// ← 01-intranet.js
async function renderComunicacionScreenAsync(){
  const cont = document.getElementById('comunicacion-content');
  cont.innerHTML = `<div class="placeholder">Cargando…</div>`;
  if(!window.__plantillaDraft){
    try {
      const guardado = localStorage.getItem('logos_plantilla_borrador');
      if(guardado) window.__plantillaDraft = JSON.parse(guardado);
    } catch(e){}
  }
  const [{ data: plantillas }, { data: staffLista }, { data: misMensajes }] = await Promise.all([
    sb.from('plantillas_mensajes').select('*').eq('activo', true).order('creado_en', { ascending:true }),
    IS_ADMIN ? sb.from('staff').select('email, nombre').eq('activo', true).order('email', { ascending:true }) : Promise.resolve({ data: [] }),
    sb.from('mensajes_internos').select('*').or(`destinatario_email.eq.${CURRENT_USER.email},destinatario_email.is.null`).order('creado_en', { ascending:false }).limit(30)
  ]);

  const plantillasHtml = (plantillas && plantillas.length)
    ? plantillas.map(p => `
        <div class="panel-card">
          <h3 style="margin-bottom:6px;">${p.titulo}</h3>
          <p class="subtle" style="margin:0 0 8px;">${p.contenido}</p>
          ${IS_ADMIN ? `<button class="link-btn" style="font-size:11px;color:var(--alert);" onclick="borrarPlantilla('${p.id}')">${LANG_I==='ca'?'Esborrar':'Borrar'}</button>` : ''}
        </div>`).join('')
    : `<div class="empty-note">${LANG_I==='ca' ? 'Encara no hi ha plantilles.' : 'Todavía no hay plantillas.'}</div>`;

  const opcionesStaffHtml = (staffLista || []).map(s => `<option value="${s.email}">${s.nombre || s.email}</option>`).join('');

  const mensajesHtml = (misMensajes && misMensajes.length) ? misMensajes.map(m => `
    <div class="panel-card" style="${m.leido ? '' : 'border-color:var(--gold);background:var(--gold-soft);'}cursor:pointer;" onclick="marcarMensajeInternoLeido('${m.id}')">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <strong style="font-size:13.5px;">${m.destinatario_email ? '👤' : '📢'} ${m.asunto || (LANG_I==='ca'?'(sense assumpte)':'(sin asunto)')}</strong>
        ${!m.leido ? `<span class="chip" style="background:var(--gold);color:var(--navy-dark);font-size:10px;">${LANG_I==='ca'?'Nou':'Nuevo'}</span>` : ''}
      </div>
      <p style="margin:0 0 4px;font-size:13px;">${m.mensaje}</p>
      <p class="subtle" style="margin:0;font-size:11px;">${nombreTecnico(m.remitente_email)} · ${new Date(m.creado_en).toLocaleString(LANG_I==='ca'?'ca-ES':'es-ES')}</p>
    </div>`).join('') : `<div class="empty-note">${LANG_I==='ca' ? 'Encara no tens missatges.' : 'Todavía no tienes mensajes.'}</div>`;

  cont.innerHTML = `

    <div class="panel-card" style="background:var(--good-soft);border-color:var(--good);margin-bottom:16px;">
      <h3>📱 WhatsApp de Logos</h3>
      <p class="subtle" style="margin:0 0 12px;">${LANG_I==='ca'
        ? "Contacta directament amb el número oficial de Logos. S'obrirà WhatsApp amb la conversa ja preparada."
        : 'Contacta directamente con el número oficial de Logos. Se abrirá WhatsApp con la conversación ya preparada.'}</p>
      <p style="margin:0 0 12px;font-weight:700;font-size:14px;">+34 630 46 15 60</p>
      <a href="https://wa.me/34630461560" target="_blank" rel="noopener" class="primary-btn" style="display:inline-block;background:#25D366;text-decoration:none;">💬 ${LANG_I==='ca'?'Obrir xat de WhatsApp':'Abrir chat de WhatsApp'}</a>
    </div>

    <div class="panel-card" style="margin-bottom:16px;">
      <h3>💬 ${LANG_I==='ca' ? 'Enviar una plantilla per WhatsApp' : 'Enviar una plantilla por WhatsApp'}</h3>
      <p class="subtle" style="margin:0 0 10px;">${LANG_I==='ca'
        ? 'Tria una plantilla, revisa el text i obre WhatsApp per triar a qui enviar-la.'
        : 'Elige una plantilla, revisa el texto y abre WhatsApp para elegir a quién enviársela.'}</p>
      <div class="field">
        <select id="wa-plantilla-select" onchange="cargarPlantillaEnWhatsapp()">
          <option value="">${LANG_I==='ca' ? '— Missatge lliure —' : '— Mensaje libre —'}</option>
          ${(plantillas||[]).map(p => `<option value="${p.id}">${p.titulo}</option>`).join('')}
        </select>
      </div>
      <div class="field"><textarea id="wa-plantilla-texto" rows="3" placeholder="${LANG_I==='ca'?'Escriu o edita el missatge…':'Escribe o edita el mensaje…'}"></textarea></div>
      <button class="primary-btn" style="background:#25D366;" onclick="abrirWhatsappConTexto()">💬 ${LANG_I==='ca' ? 'Obrir WhatsApp amb aquest missatge' : 'Abrir WhatsApp con este mensaje'}</button>
    </div>

    ${IS_ADMIN ? `
    <div class="panel-card" style="margin-bottom:16px;">
      <h3>✉️ ${LANG_I==='ca' ? 'Enviar missatge intern' : 'Enviar mensaje interno'}</h3>
      <p class="subtle" style="margin:0 0 10px;">${LANG_I==='ca'
        ? "Envia un avís personalitzat a un tècnic/a concret, o un missatge general a tot l'equip."
        : 'Envía un aviso personalizado a un técnico/a concreto, o un mensaje general a todo el equipo.'}</p>
      <div class="field">
        <select id="msg-interno-destinatario">
          <option value="">📢 ${LANG_I==='ca' ? 'General (tot l\'equip)' : 'General (todo el equipo)'}</option>
          ${opcionesStaffHtml}
        </select>
      </div>
      <div class="field"><input type="text" id="msg-interno-asunto" placeholder="${LANG_I==='ca'?'Assumpte':'Asunto'}"></div>
      <div class="field"><textarea id="msg-interno-contenido" rows="3" placeholder="${LANG_I==='ca'?'Escriu el missatge…':'Escribe el mensaje…'}"></textarea></div>
      <button class="primary-btn" onclick="enviarMensajeInterno()">✉️ ${LANG_I==='ca' ? 'Enviar' : 'Enviar'}</button>
    </div>` : ''}

    <div class="section-label" style="margin-bottom:8px;">📥 ${LANG_I==='ca' ? 'Els meus missatges' : 'Mis mensajes'}</div>
    <div class="cards-grid" style="margin-bottom:16px;">${mensajesHtml}</div>

    <div class="section-label" style="margin-bottom:8px;">${LANG_I==='ca' ? 'Plantilles de missatges' : 'Plantillas de mensajes'}</div>
    <p class="subtle">${LANG_I==='ca'
      ? "Missatges ja escrits, per no haver de redactar-los cada vegada. S'usen des de la fitxa de cada persona, i queden registrats al seu Historial."
      : 'Mensajes ya escritos, para no tener que redactarlos cada vez. Se usan desde la ficha de cada persona, y quedan registrados en su Historial.'}</p>
    <div class="cards-grid" style="margin-bottom:16px;">${plantillasHtml}</div>

    ${IS_ADMIN ? `
    <div class="panel-card" style="margin-bottom:16px;">
      <h3>${LANG_I==='ca' ? 'Afegir plantilla nova' : 'Añadir plantilla nueva'}</h3>
      <p class="subtle" style="margin:0 0 10px;">${LANG_I==='ca' ? "Pots usar {nom} dins del text, i se substituirà pel nom real de la persona." : 'Puedes usar {nombre} dentro del texto, y se sustituirá por el nombre real de la persona.'}</p>
      <div class="field"><input type="text" id="plantilla-titulo" placeholder="${LANG_I==='ca'?'Títol':'Título'}" value="${(window.__plantillaDraft && window.__plantillaDraft.titulo) || ''}" oninput="guardarBorradorPlantilla()"></div>
      <div class="field"><textarea id="plantilla-contenido" rows="3" placeholder="${LANG_I==='ca'?'Ex: Hola {nom}, ...':'Ej: Hola {nombre}, ...'}" oninput="guardarBorradorPlantilla()">${(window.__plantillaDraft && window.__plantillaDraft.contenido) || ''}</textarea></div>
      <button class="primary-btn" onclick="crearPlantilla()">➕ ${LANG_I==='ca'?'Guardar plantilla':'Guardar plantilla'}</button>
    </div>` : ''}

    <div class="info-box" style="border-color:var(--line);background:var(--paper);">
      <div class="info-box-title" style="color:var(--ink-soft);">${LANG_I==='ca'?'Properament':'Próximamente'}</div>
      <p>${LANG_I==='ca'
        ? "Enviaments massius i historial de missatges de SMS i correu. L'enviament automàtic per WhatsApp requereix donar d'alta l'API de WhatsApp Business, que Logos encara ha de contractar."
        : 'Envíos masivos e historial de mensajes de SMS y correo. El envío automático por WhatsApp requiere dar de alta la API de WhatsApp Business, que Logos todavía tiene que contratar.'}</p>
    </div>
  `;
}

// ← 01-intranet.js
function cargarPlantillaEnWhatsapp(){
  const id = document.getElementById('wa-plantilla-select').value;
  const texto = document.getElementById('wa-plantilla-texto');
  if(!id){ return; }
  const opt = document.getElementById('wa-plantilla-select').selectedOptions[0];
  const titulo = opt ? opt.textContent : '';
  sb.from('plantillas_mensajes').select('contenido').eq('id', id).maybeSingle().then(({ data }) => {
    if(data) texto.value = data.contenido;
  });
}

// ← 01-intranet.js
function abrirWhatsappConTexto(){
  const texto = document.getElementById('wa-plantilla-texto').value.trim();
  if(!texto){ alert(LANG_I==='ca' ? 'Escriu o tria un missatge primer.' : 'Escribe o elige un mensaje primero.'); return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
}

// ← 01-intranet.js
async function enviarMensajeInterno(){
  const destinatario = document.getElementById('msg-interno-destinatario').value || null;
  const asunto = document.getElementById('msg-interno-asunto').value.trim();
  const mensaje = document.getElementById('msg-interno-contenido').value.trim();
  if(!mensaje){ alert(LANG_I==='ca' ? 'Escriu el missatge.' : 'Escribe el mensaje.'); return; }
  const { error } = await sb.from('mensajes_internos').insert({
    destinatario_email: destinatario,
    remitente_email: CURRENT_USER.email,
    asunto: asunto || null,
    mensaje,
    leido: false
  });
  if(error){ alert(error.message); return; }
  renderComunicacionScreenAsync();
}

// ← 01-intranet.js
async function marcarMensajeInternoLeido(id){
  await sb.from('mensajes_internos').update({ leido: true }).eq('id', id);
  renderComunicacionScreenAsync();
}

// ← 01-intranet.js
function guardarBorradorPlantilla(){
  window.__plantillaDraft = {
    titulo: document.getElementById('plantilla-titulo').value,
    contenido: document.getElementById('plantilla-contenido').value
  };
  try { localStorage.setItem('logos_plantilla_borrador', JSON.stringify(window.__plantillaDraft)); } catch(e){}
}

// ← 01-intranet.js
async function crearPlantilla(){
  const titulo = document.getElementById('plantilla-titulo').value.trim();
  const contenido = document.getElementById('plantilla-contenido').value.trim();
  if(!titulo || !contenido){ alert(LANG_I==='ca' ? 'Omple el títol i el contingut.' : 'Rellena el título y el contenido.'); return; }
  const { error } = await sb.from('plantillas_mensajes').insert({ titulo, contenido, creado_por_email: CURRENT_USER.email });
  if(error){ alert(error.message); return; }
  window.__plantillaDraft = null;
  try { localStorage.removeItem('logos_plantilla_borrador'); } catch(e){}
  renderComunicacionScreenAsync();
}

// ← 01-intranet.js
async function borrarPlantilla(id){
  if(!confirm(LANG_I==='ca' ? 'Segur que vols esborrar aquesta plantilla?' : '¿Seguro que quieres borrar esta plantilla?')) return;
  const { error } = await sb.from('plantillas_mensajes').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  renderComunicacionScreenAsync();
}

// ← 01-intranet.js
async function renderIndicadoresProyecto(){
  const wrap = document.getElementById('indicadores-proyecto-wrap');
  wrap.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;

  const { data: cursos } = await sb.from('cursos').select('*');
  const cursosConProyecto = (cursos || []).filter(c => c.proyecto);
  const proyectos = [...new Set(cursosConProyecto.map(c => c.proyecto))];

  if(!proyectos.length){
    wrap.innerHTML = `<div class="panel-card"><div class="empty-note">${LANG_I==='ca' ? 'Cap curs té un projecte assignat encara.' : 'Ningún curso tiene un proyecto asignado todavía.'}</div></div>`;
    wrap.scrollIntoView({ behavior:'smooth' });
    return;
  }

  const cursoIds = cursosConProyecto.map(c => c.id);
  const [{ data: inscripciones }, { data: modulos }] = await Promise.all([
    sb.from('cursos_inscripciones').select('*').in('curso_id', cursoIds).eq('estado', 'inscrito'),
    sb.from('curso_modulos').select('*').in('curso_id', cursoIds)
  ]);
  const moduloIds = (modulos || []).map(m => m.id);
  let contenidos = [], actividades = [];
  if(moduloIds.length){
    const [{ data: c }, { data: a }] = await Promise.all([
      sb.from('curso_contenidos').select('*').in('modulo_id', moduloIds),
      sb.from('curso_actividades').select('*').in('modulo_id', moduloIds)
    ]);
    contenidos = c || [];
    actividades = a || [];
  }
  const idsUsuarios = (inscripciones || []).map(i => i.usuario_id).filter(Boolean);
  const contenidoIds = contenidos.map(c => c.id);
  const actividadIds = actividades.map(a => a.id);
  let progresoContenido = [], entregas = [];
  if(idsUsuarios.length && contenidoIds.length){
    const { data } = await sb.from('curso_progreso_contenido').select('*').in('usuario_id', idsUsuarios).in('contenido_id', contenidoIds);
    progresoContenido = data || [];
  }
  if(idsUsuarios.length && actividadIds.length){
    const { data } = await sb.from('curso_actividad_entregas').select('*').in('usuario_id', idsUsuarios).in('actividad_id', actividadIds);
    entregas = data || [];
  }
  const { data: clasesTodas } = await sb.from('aula_virtual_clases').select('id, curso_id').in('curso_id', cursoIds);
  let asistencias = [];
  if(clasesTodas && clasesTodas.length){
    const { data } = await sb.from('aula_virtual_asistencia').select('*').in('clase_id', clasesTodas.map(cl => cl.id));
    asistencias = data || [];
  }

  const tarjetasHtml = proyectos.map(proyecto => {
    const cursosProyecto = cursosConProyecto.filter(c => c.proyecto === proyecto);
    const cursosProyectoIds = cursosProyecto.map(c => c.id);
    const inscripcionesProyecto = (inscripciones || []).filter(i => cursosProyectoIds.includes(i.curso_id));
    const personasParticipantes = new Set(inscripcionesProyecto.map(i => i.usuario_id || i.nombre_participante)).size;
    const horasImpartidas = cursosProyecto.reduce((s, c) => s + (Number(c.horas_totales) || 0), 0);

    let sumaHorasRealizadas = 0, sumaAsistencia = 0, personasConAsistencia = 0, personasQueFinalizan = 0;
    inscripcionesProyecto.forEach(ins => {
      const curso = cursosProyecto.find(c => c.id === ins.curso_id);
      const clasesCurso = (clasesTodas || []).filter(cl => cl.curso_id === ins.curso_id);
      const registrosPersona = asistencias.filter(a => a.usuario_id === ins.usuario_id && clasesCurso.some(cl => cl.id === a.clase_id));
      if(registrosPersona.length){
        const asistidas = registrosPersona.filter(a => a.estado === 'presente' || a.estado === 'justificada').length;
        const pctAsistencia = (asistidas / registrosPersona.length) * 100;
        sumaAsistencia += pctAsistencia;
        personasConAsistencia++;
        sumaHorasRealizadas += (Number(curso?.horas_totales) || 0) * (pctAsistencia / 100);
      }

      const modulosCurso = (modulos || []).filter(m => m.curso_id === ins.curso_id);
      const contenidosCurso = contenidos.filter(cc => modulosCurso.some(m => m.id === cc.modulo_id));
      const actividadesCurso = actividades.filter(aa => modulosCurso.some(m => m.id === aa.modulo_id));
      const totalItems = contenidosCurso.length + actividadesCurso.length;
      if(totalItems > 0){
        let completados = 0;
        contenidosCurso.forEach(cc => { if(progresoContenido.some(p => p.usuario_id === ins.usuario_id && p.contenido_id === cc.id)) completados++; });
        actividadesCurso.forEach(aa => {
          const entrega = entregas.find(e => e.usuario_id === ins.usuario_id && e.actividad_id === aa.id);
          if(entrega && (aa.tipo === 'test' || entrega.estado === 'aprobado')) completados++;
        });
        if((completados / totalItems) >= 0.8) personasQueFinalizan++;
      }
    });

    const asistenciaMediaProyecto = personasConAsistencia > 0 ? Math.round(sumaAsistencia / personasConAsistencia) : null;

    return `
      <div class="panel-card">
        <h3>${proyecto}</h3>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Persones participants':'Personas participantes'}</span><span><strong>${personasParticipantes}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Hores impartides':'Horas impartidas'}</span><span><strong>${horasImpartidas}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Hores realitzades':'Horas realizadas'}</span><span><strong>${Math.round(sumaHorasRealizadas)}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Assistència mitjana':'Asistencia media'}</span><span><strong>${asistenciaMediaProyecto !== null ? asistenciaMediaProyecto+'%' : '—'}</strong></span></div>
        <div class="panel-stat-row"><span>${LANG_I==='ca'?'Persones que finalitzen':'Personas que finalizan'}</span><span><strong>${personasQueFinalizan}</strong></span></div>
      </div>`;
  }).join('');

  wrap.innerHTML = `
    <div class="section-label" style="margin-bottom:8px;">📈 ${LANG_I==='ca'?'Indicadors per projecte':'Indicadores por proyecto'}</div>
    <p class="subtle">${LANG_I==='ca'
      ? "\"Persones que finalitzen\" compta les que han completat un 80% o més del curs."
      : '"Personas que finalizan" cuenta las que han completado un 80% o más del curso.'}</p>
    <div class="cards-grid" style="margin-bottom:20px;">${tarjetasHtml}</div>
  `;
  wrap.scrollIntoView({ behavior:'smooth' });
}

// ← 01-intranet.js
const pjResTxt = r => r === 'conseguido' ? 'Conseguido' : r === 'en_tramite' ? 'En trámite' : r === 'no_conseguido' ? 'No conseguido' : '';

// ← 01-intranet.js
async function pjExcel(proyectoId, nombreProyecto, btn){
  const esCA = LANG_I === 'ca';
  const txtBtn = btn ? btn.innerHTML : '';
  if(btn){ btn.disabled = true; btn.innerHTML = '⏳ ' + (esCA ? 'Preparant…' : 'Preparando…'); }
  try {
    const D = await pjCargarDatos(proyectoId);
    nombreProyecto = nombreProyecto || D.proyecto.nombre || 'Proyecto';
    if(!D.personas.length){ alert(esCA ? 'Aquest projecte encara no té ningú afegit.' : 'Este proyecto todavía no tiene a nadie añadido.'); return; }
    const nombreArchivo = `${nombreProyecto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')}-${isoLocal()}.xlsx`;
    // columnas de la hoja Participantes
    const campos = CAMPOS_PERSONA.filter(c => !['consentimiento_fecha'].includes(c[0]));
    const colsP = [['Nº', (x, i) => i + 1]]
      .concat(campos.map(c => [c[0] === 'fecha_alta' ? 'Alta en Logos' : c[1], x => c[0] === 'fecha_alta' ? pjFechaTxt(x.altaLogos) : c[3](x.p)]))
      .concat([
        ['Tramo de edad', x => estEdad(x.p.fecha_nacimiento, null, null)],
        ['Nacionalidad (agrupada)', x => estNacionalidad(x.p.nacionalidad) || ''],
        ['En la lista del proyecto', x => x.enLista ? 'Sí' : 'No'],
        ['Alta en el proyecto', x => pjFechaTxt(x.altaProy)],
        ['Días de asistencia', x => x.dias.length],
        ['Actuaciones', x => x.acts.length],
        ['Conseguidas', x => x.nOk], ['En trámite', x => x.nTr], ['No conseguidas', x => x.nNo],
        ['Primera actuación', x => pjFechaTxt(x.primera)], ['Última actuación', x => pjFechaTxt(x.ultima)],
        ['Técnicos/as', x => x.tecnicos.join(', ')]
      ]);
    const filasP = D.personas.map((x, i) => colsP.map(c => { const v = c[1](x, i); return v == null ? '' : v; }));
    if(!window.ExcelJS){ await descargarXLSX(colsP.map(c => c[0]), filasP, nombreArchivo, 'Participantes'); return; }

    const AZUL = 'FF1E3F66', ORO = 'FFF2BC2C', GRIS = 'FF5D6B82', BORDE = 'FFC9D6E6', ZEBRA = 'FFF6F8FB', AZUL2 = 'FFE8EEF6';
    const fino = { style: 'thin', color: { argb: BORDE } }, caja = { top: fino, left: fino, bottom: fino, right: fino };
    const libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.calcProperties = { fullCalcOnLoad: true };
    const cab = (h, fila, textos) => { textos.forEach((t, i) => { const c = h.getCell(fila, i + 1); c.value = t; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = caja; }); h.getRow(fila).height = 32; };
    const pintarFila = (r, i) => r.eachCell({ includeEmpty: true }, c => { c.border = caja; c.font = { size: 10 }; c.alignment = { vertical: 'top', wrapText: true }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; });
    const letra = n => { let s = ''; while(n > 0){ const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

    // 1) Indicadores (primera hoja, se rellena al final)
    const IN = libro.addWorksheet('Indicadores', { views: [{ showGridLines: false }] });

    // 2) Participantes
    const PA = libro.addWorksheet('Participantes', { views: [{ state: 'frozen', ySplit: 1, xSplit: 2 }] });
    cab(PA, 1, colsP.map(c => c[0]));
    filasP.forEach((f, i) => pintarFila(PA.addRow(f), i));
    colsP.forEach((c, i) => { PA.getColumn(i + 1).width = i === 0 ? 5 : Math.min(40, Math.max(11, String(c[0]).length + 2, ...filasP.slice(0, 200).map(f => String(f[i]).length + 2))); });
    PA.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: colsP.length } };
    const nP = filasP.length, colDe = t => colsP.findIndex(c => c[0] === t) + 1;
    const rango = t => `Participantes!$${letra(colDe(t))}$2:$${letra(colDe(t))}$${nP + 1}`;

    // 3) Actuaciones
    const AC = libro.addWorksheet('Actuaciones', { views: [{ state: 'frozen', ySplit: 1 }] });
    const cabAc = ['Fecha', 'Persona', 'Técnico/a', 'Tipo / categoría', 'Objetivo', 'Qué se ha hecho', 'Resultado', 'Derivado a', 'Próximo paso', 'Próxima revisión'];
    cab(AC, 1, cabAc);
    const nomPor = {}; D.personas.forEach(x => { nomPor[x.id] = x.p.nombre_completo || '—'; });
    const acsOrd = D.acs.slice().sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')));
    acsOrd.forEach((a, i) => pintarFila(AC.addRow([pjFechaTxt(String(a.fecha || '').slice(0, 10)), nomPor[a.usuario_id] || (a.usuario_id ? '—' : 'Sin persona vinculada'), nombreTecnico(a.tecnico_email), a.categoria || '', a.objetivo || '', a.descripcion || '', pjResTxt(a.resultado), a.derivado_a || '', a.proximo_paso || '', pjFechaTxt(String(a.fecha_proxima_revision || '').slice(0, 10))]), i));
    [11, 26, 20, 24, 26, 50, 13, 18, 30, 13].forEach((w, i) => { AC.getColumn(i + 1).width = w; });
    if(acsOrd.length) AC.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cabAc.length } };
    const nA = acsOrd.length;

    // 4) Asistencia: una fila por persona y una columna por día (✓). Cuenta sola con las actuaciones.
    const AS = libro.addWorksheet('Asistencia', { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
    const dias = D.sesiones;
    cab(AS, 1, ['Persona', 'Total días'].concat(dias.map(pjFechaTxt)));
    D.personas.forEach((x, i) => {
      const r = AS.addRow([x.p.nombre_completo || '—', null].concat(dias.map(d => x.dias.includes(d) ? '✓' : '')));
      r.getCell(2).value = dias.length ? { formula: `COUNTIF(C${r.number}:${letra(dias.length + 2)}${r.number},"✓")`, result: x.dias.length } : 0;
      pintarFila(r, i); r.getCell(2).font = { bold: true, size: 10 }; for(let c = 2; c <= dias.length + 2; c++) r.getCell(c).alignment = { horizontal: 'center' };
    });
    if(dias.length){
      const rt = AS.addRow(['Personas cada día', '']);
      dias.forEach((d, k) => { const L = letra(k + 3); rt.getCell(k + 3).value = { formula: `COUNTIF(${L}2:${L}${nP + 1},"✓")`, result: D.personas.filter(x => x.dias.includes(d)).length }; });
      rt.eachCell({ includeEmpty: true }, c => { c.font = { bold: true, color: { argb: AZUL } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; c.alignment = { horizontal: 'center' }; c.border = { top: { style: 'medium', color: { argb: AZUL } } }; });
      rt.getCell(1).alignment = { horizontal: 'left' };
    }
    AS.getColumn(1).width = 30; AS.getColumn(2).width = 10; dias.forEach((d, k) => { AS.getColumn(k + 3).width = 11; });
    const nota = AS.getCell(nP + 4, 1); nota.value = 'Un día cuenta como asistencia si la persona tiene ese día alguna actuación en el proyecto (individual o grupal) o si se le marcó a mano en la lista.'; nota.font = { italic: true, size: 9, color: { argb: GRIS } };

    // Indicadores (todas las cifras con fórmula sobre las otras hojas: si se corrige un dato, se recalculan)
    IN.mergeCells(1, 1, 1, 4); const t1 = IN.getCell(1, 1); t1.value = nombreProyecto + ' · Indicadores'; t1.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; t1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; t1.alignment = { vertical: 'middle', indent: 1 }; IN.getRow(1).height = 30;
    IN.mergeCells(2, 1, 2, 4); const t2 = IN.getCell(2, 1);
    const periodo = [D.proyecto.fecha_inicio, D.proyecto.fecha_final].some(Boolean) ? ` · ${pjFechaTxt(String(D.proyecto.fecha_inicio || '').slice(0, 10)) || '—'} – ${pjFechaTxt(String(D.proyecto.fecha_final || '').slice(0, 10)) || '—'}` : '';
    t2.value = `Generado el ${new Date().toLocaleDateString('es-ES')} por ${CURRENT_USER_NOMBRE || CURRENT_USER.email} desde la Intranet de Logos${periodo}`; t2.font = { italic: true, size: 10, color: { argb: GRIS } };
    for(let c = 1; c <= 4; c++) IN.getCell(3, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORO } }; IN.getRow(3).height = 4;
    let fila = 5;
    const seccion = (titulo) => { fila++; cab(IN, fila, [titulo, 'Número', '% del total', '']); IN.getCell(fila, 1).alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }; IN.getCell(fila, 4).fill = undefined; IN.getCell(fila, 4).border = {}; fila++; };
    const totRef = '$B$7';
    const linea = (txt, formula, result, conPct, fmt) => {
      const r = fila++; IN.getCell(r, 1).value = txt; IN.getCell(r, 2).value = { formula, result };
      if(conPct) IN.getCell(r, 3).value = { formula: `IF(${totRef}=0,0,B${r}/${totRef})`, result: nP ? result / nP : 0 };
      for(let c = 1; c <= 3; c++){ const cl = IN.getCell(r, c); cl.border = caja; cl.font = { size: 10.5, bold: c === 2 }; if(c > 1) cl.alignment = { horizontal: 'center' }; }
      IN.getCell(r, 3).numFmt = '0.0%'; if(fmt) IN.getCell(r, 2).numFmt = fmt;
      return r;
    };
    // Personas
    seccion('Personas');
    linea('Personas atendidas en el proyecto', `COUNTA(${rango('Nombre')})`, nP, false);
    linea('En la lista de beneficiarios', `COUNTIF(${rango('En la lista del proyecto')},"Sí")`, D.personas.filter(x => x.enLista).length, true);
    linea('Con al menos una actuación', `COUNTIF(${rango('Actuaciones')},">0")`, D.personas.filter(x => x.acts.length).length, true);
    linea('Profesionales del proyecto', `${D.prof.length}`, D.prof.length, false);
    // Tablas por categoría (cada valor con COUNTIF sobre Participantes)
    const tabla = (titulo, colTitulo, valores, orden) => {
      const cont = {}; D.personas.forEach((x, i) => { const v = String(filasP[i][colDe(colTitulo) - 1] || ''); cont[v] = (cont[v] || 0) + 1; });
      let ent = Object.keys(cont); if(orden) ent.sort((a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99)); else ent.sort((a, b) => (a === '') - (b === '') || cont[b] - cont[a]);
      if(valores) ent = valores.concat(ent.filter(v => !valores.includes(v)));
      seccion(titulo);
      ent.forEach(v => linea(v === '' ? 'No consta' : v, v === '' ? `COUNTBLANK(${rango(colTitulo)})` : `COUNTIF(${rango(colTitulo)},"${String(v).replace(/"/g, '""')}")`, cont[v] || 0, true));
    };
    tabla('Sexo', 'Sexo', [personaOpcion('mujer', PERSONA_SEXO), personaOpcion('hombre', PERSONA_SEXO)]);
    tabla('Edad', 'Tramo de edad', null, EST_TRAMOS.concat(''));
    tabla('Nacionalidad', 'Nacionalidad (agrupada)');
    tabla('Municipio', 'Municipio');
    tabla('Situación de regularización', 'Situación de regularización');
    tabla('Situación laboral', 'Situación laboral');
    tabla('Nivel de estudios', 'Nivel de estudios');
    tabla('Discapacidad reconocida', 'Discapacidad reconocida', ['Sí', 'No']);
    tabla('Hijos a cargo', 'Hijos a cargo', ['Sí', 'No']);
    tabla('Familia monoparental', 'Familia monoparental', ['Sí', 'No']);
    // Actuaciones y resultados
    seccion('Actuaciones y resultados');
    const rAc = linea('Actuaciones registradas', nA ? `COUNTA(Actuaciones!$A$2:$A$${nA + 1})` : '0', nA, false);
    const resAc = (t, k) => { const n = acsOrd.filter(a => a.resultado === k).length; const r = fila++; IN.getCell(r, 1).value = t; IN.getCell(r, 2).value = { formula: nA ? `COUNTIF(Actuaciones!$G$2:$G$${nA + 1},"${pjResTxt(k)}")` : '0', result: n }; IN.getCell(r, 3).value = { formula: `IF(B${rAc}=0,0,B${r}/B${rAc})`, result: nA ? n / nA : 0 }; for(let c = 1; c <= 3; c++){ const cl = IN.getCell(r, c); cl.border = caja; cl.font = { size: 10.5, bold: c === 2 }; if(c > 1) cl.alignment = { horizontal: 'center' }; } IN.getCell(r, 3).numFmt = '0.0%'; };
    resAc('Conseguidas', 'conseguido'); resAc('En trámite', 'en_tramite'); resAc('No conseguidas', 'no_conseguido');
    { const n = acsOrd.filter(a => !a.resultado).length; const r = fila++; IN.getCell(r, 1).value = 'Sin resultado apuntado'; IN.getCell(r, 2).value = { formula: nA ? `COUNTBLANK(Actuaciones!$G$2:$G$${nA + 1})` : '0', result: n }; IN.getCell(r, 3).value = { formula: `IF(B${rAc}=0,0,B${r}/B${rAc})`, result: nA ? n / nA : 0 }; for(let c = 1; c <= 3; c++){ const cl = IN.getCell(r, c); cl.border = caja; cl.font = { size: 10.5, bold: c === 2 }; if(c > 1) cl.alignment = { horizontal: 'center' }; } IN.getCell(r, 3).numFmt = '0.0%'; }
    linea('Personas con algún objetivo conseguido', `COUNTIF(${rango('Conseguidas')},">0")`, D.personas.filter(x => x.nOk).length, true);
    // Asistencia
    seccion('Asistencia');
    linea('Días con actividad en el proyecto', `${dias.length}`, dias.length, false);
    linea('Días de asistencia (suma de todas las personas)', `SUM(${rango('Días de asistencia')})`, D.personas.reduce((t, x) => t + x.dias.length, 0), false);
    linea('Media de días por persona', `IF(${totRef}=0,0,ROUND(AVERAGE(${rango('Días de asistencia')}),1))`, nP ? Math.round(D.personas.reduce((t, x) => t + x.dias.length, 0) / nP * 10) / 10 : 0, false, '0.0');
    linea('Personas que han venido 3 días o más', `COUNTIF(${rango('Días de asistencia')},">=3")`, D.personas.filter(x => x.dias.length >= 3).length, true);
    fila++;
    const n1 = IN.getCell(fila, 1); n1.value = 'Todas las cifras son fórmulas sobre las hojas «Participantes», «Actuaciones» y «Asistencia». «% del total» = sobre las personas atendidas en el proyecto (o sobre las actuaciones, en su apartado).'; n1.font = { italic: true, size: 9, color: { argb: GRIS } };
    IN.columns = [{ width: 46 }, { width: 12 }, { width: 13 }, { width: 4 }];
    [IN, PA, AC, AS].forEach(h => { h.pageSetup = { orientation: h === IN ? 'portrait' : 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }; });

    const buf = await libro.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    try { await guardarCopiaExportacion(proyectoId, nombreArchivo, blob, blob.type); } catch(e){}
    descargarBlob(blob, nombreArchivo);
    try { m3Toast('✅ ' + (esCA ? 'Excel del projecte descarregat' : 'Excel del proyecto descargado')); } catch(e){}
  } catch(e){ alert((esCA ? 'No s\'ha pogut fer l\'Excel: ' : 'No se ha podido hacer el Excel: ') + (e.message || e)); }
  finally { if(btn){ btn.disabled = false; btn.innerHTML = txtBtn; } }
}

// ← 01-intranet.js
async function exportarProyectoExcel(proyectoId, nombreProyecto, btn){
  await pjExcel(proyectoId, nombreProyecto, btn);
  if(window.__proyectoActual === proyectoId) verProyecto(proyectoId, { silencioso: true });
}

// ← 01-intranet.js
const IMP_AREAS = [
  ['empleo', '💼', 'Económica · empleo', 'Econòmica · ocupació'], ['aprendizaje', '🎓', 'Aprendizaje', 'Aprenentatge'],
  ['autonomia', '🧭', 'Autonomía', 'Autonomia'], ['bienestar', '💚', 'Bienestar emocional', 'Benestar emocional']];

// ← 01-intranet.js
const IMP_AREAS_POR_PROGRAMA = { insercion: ['empleo', 'aprendizaje'], formacion: ['aprendizaje'], digital: ['aprendizaje', 'autonomia'], psicologico: ['bienestar'],
  inclusion: ['autonomia', 'bienestar'], igualdad: ['empleo', 'bienestar'], juventud: ['aprendizaje', 'autonomia', 'bienestar'], general: ['empleo', 'aprendizaje', 'autonomia'], otro: [] };

// ← 01-intranet.js
const IMP_MOMENTOS = [['inicio', 'Situación inicial', 'Situació inicial'], ['final', 'Cierre', 'Tancament'], ['seg6', 'Seguimiento 6 meses', 'Seguiment 6 mesos'], ['seg12', 'Seguimiento 12 meses', 'Seguiment 12 mesos']];

// ← 01-intranet.js
const IMP_EMPLEO = [['sin_empleo', 'Sin empleo', 'Sense feina'], ['temporal', 'Empleo temporal', 'Feina temporal'], ['autonomo', 'Autónomo/a', 'Autònom/a'], ['indefinido', 'Empleo indefinido', 'Feina indefinida']];

// ← 01-intranet.js
const IMP_INGRESOS = [['0', 'Sin ingresos', 'Sense ingressos'], ['1', 'Hasta 700 €', 'Fins a 700 €'], ['2', '700 – 1.100 €', '700 – 1.100 €'], ['3', '1.100 – 1.600 €', '1.100 – 1.600 €'], ['4', 'Más de 1.600 €', 'Més de 1.600 €']];

// ← 01-intranet.js
const IMP_WHO5 = [
  ['Me he sentido alegre y de buen humor', "M'he sentit alegre i de bon humor"],
  ['Me he sentido tranquilo/a y relajado/a', "M'he sentit tranquil·l/a i relaxat/da"],
  ['Me he sentido activo/a y enérgico/a', "M'he sentit actiu/iva i enèrgic/a"],
  ['Me he despertado sintiéndome fresco/a y descansado/a', "M'he despertat sentint-me fresc/a i descansat/da"],
  ['Mi vida diaria ha estado llena de cosas que me interesan', 'La meva vida diària ha estat plena de coses que m\'interessen']];

// ← 01-intranet.js
const IMP_WHO5_OPC = [['0', 'En ningún momento', 'En cap moment'], ['1', 'Algunas veces', 'Algunes vegades'], ['2', 'Menos de la mitad del tiempo', 'Menys de la meitat del temps'],
  ['3', 'Más de la mitad del tiempo', 'Més de la meitat del temps'], ['4', 'La mayor parte del tiempo', 'La major part del temps'], ['5', 'Todo el tiempo', 'Tot el temps']];

// ← 01-intranet.js
const IMP_UCLA3 = [
  ['¿Con qué frecuencia sientes que te falta compañía?', 'Amb quina freqüència sents que et falta companyia?'],
  ['¿Con qué frecuencia te sientes excluido/a?', 'Amb quina freqüència et sents exclòs/a?'],
  ['¿Con qué frecuencia te sientes aislado/a de los demás?', 'Amb quina freqüència et sents aïllat/da dels altres?']];

// ← 01-intranet.js
const IMP_UCLA3_OPC = [['1', 'Casi nunca', 'Gairebé mai'], ['2', 'A veces', 'De vegades'], ['3', 'A menudo', 'Sovint']];

// ← 01-intranet.js
function impYo(){ return String((CURRENT_USER && CURRENT_USER.email) || '').toLowerCase(); }

// ← 01-intranet.js
function impMomento(k){ const m = IMP_MOMENTOS.find(x => x[0] === k); return m ? acL(m[1], m[2]) : k; }

// ← 01-intranet.js
async function impResultadosAuto(desde, hasta){
  const host = document.getElementById('imp-auto'); if(!host) return;
  const sig = hasta ? new Date(new Date(hasta + 'T00:00:00').getTime() + 86400000).toISOString().slice(0, 10) : null;
  const rango = (q, col) => { if(desde) q = q.gte(col, desde); if(sig) q = q.lt(col, sig); return q; };
  try {
    const [ac, tr, at, en] = await Promise.all([
      traerTodoPaginado((a, b) => rango(sb.from('actuaciones').select('usuario_id, categoria, resultado, derivado_a, fecha'), 'fecha').range(a, b)),
      traerTodoPaginado((a, b) => rango(sb.from('tramites').select('usuario_id, estado, creado_en'), 'creado_en').range(a, b)),
      traerTodoPaginado((a, b) => rango(sb.from('atenciones').select('usuario_id, derivacion, creado_en'), 'creado_en').range(a, b)),
      sb.from('stats_satisfaccion').select('*').maybeSingle().then(r => r, () => ({ data: null }))
    ]);
    const acts = ac.data || [], trams = sinBorrados(tr.data), ats = at.data || [];
    const conRes = acts.filter(x => x.resultado), conseguido = conRes.filter(x => x.resultado === 'conseguido');
    const empleo = conseguido.filter(x => /labor|empleo|ocupa|feina|treball|trabajo|inserci/i.test(x.categoria || ''));
    const personasLogro = new Set(conseguido.map(x => x.usuario_id).filter(Boolean)).size;
    const tramFin = trams.filter(x => x.estado === 'hecho').length;
    const deriv = ats.filter(a => derivacionReal(a.derivacion)).length + acts.filter(x => x.derivado_a && !/^no/i.test(x.derivado_a)).length;
    let satis = null, satisN = 0;
    if(en && en.data && Number(en.data.media_global) > 0){ satis = Math.round(Number(en.data.media_global) * 100) / 100; satisN = en.data.total_respuestas || 0; }
    const TR = estTrayectoria((await estCargarPersonas()).filas);
    const pct = (n, d) => d ? Math.round(n / d * 100) + '%' : '–';
    const tile = (v, t, s) => `<div class="imp-auto-t"><div class="imp-auto-v">${v}</div><div class="imp-auto-l">${t}</div><div class="imp-auto-s">${s}</div></div>`;
    host.innerHTML = `<section class="imp-auto">
      <div class="imp-auto-cab">⚙️ ${acL('Resultados registrados en el día a día (se calculan solos)', 'Resultats registrats en el dia a dia (es calculen sols)')}</div>
      <div class="imp-auto-g">
        ${tile(pct(conseguido.length, conRes.length), acL('actuaciones con el objetivo conseguido', 'actuacions amb l\'objectiu aconseguit'), `${conseguido.length} ${acL('de', 'de')} ${conRes.length} ${acL('con resultado', 'amb resultat')}`)}
        ${tile(personasLogro.toLocaleString(), acL('personas con algún logro', 'persones amb algun assoliment'), acL('trámite, ayuda, empleo… conseguido', 'tràmit, ajut, feina… aconseguit'))}
        ${tile(pct(tramFin, trams.length), acL('trámites finalizados', 'tràmits finalitzats'), `${tramFin} ${acL('de', 'de')} ${trams.length}`)}
        ${tile(empleo.length.toLocaleString(), acL('logros en empleo / orientación laboral', 'assoliments en ocupació / orientació laboral'), acL('actuaciones de empleo conseguidas', 'actuacions d\'ocupació aconseguides'))}
        ${tile(deriv.toLocaleString(), acL('derivaciones a otros recursos', 'derivacions a altres recursos'), acL('red de apoyo activada', 'xarxa de suport activada'))}
        ${tile(TR.repiten.toLocaleString(), acL('personas que han vuelto otro año', 'persones que han tornat un altre any'), acL('confianza y continuidad', 'confiança i continuïtat'))}
        ${satis !== null ? tile(satis.toString().replace('.', ',') + ' / 5', acL('satisfacción con el servicio', 'satisfacció amb el servei'), `${satisN} ${acL('respuestas', 'respostes')}`) : ''}
      </div>
      <p class="imp-auto-p">${acL('Estas cifras salen de lo que el equipo ya registra (actuaciones con su resultado, trámites, derivaciones y encuestas). El «cambio en las personas» de abajo (bienestar, empleo, autonomía…) necesita las fichas de impacto: situación inicial y cierre de cada persona.', 'Aquestes xifres surten del que l\'equip ja registra (actuacions amb el resultat, tràmits, derivacions i enquestes). El «canvi en les persones» de sota (benestar, ocupació, autonomia…) necessita les fitxes d\'impacte: situació inicial i tancament de cada persona.')}</p>
    </section>`;
  } catch(e){ host.innerHTML = ''; }
}

// ← 01-intranet.js
async function impAlcanceTotal(){
  const host = document.getElementById('imp-total'); if(!host) return;
  try {
    const per = await estCargarPersonas(); const T = estTrayectoria(per.filas);
    if(!T.total){ host.innerHTML = ''; return; }
    const mx = Math.max(1, ...T.anios.map(a => T.por[a].cuenta + T.por[a].papel + T.por[a].sinficha + (T.por[a].joven || 0)));
    host.innerHTML = `<div class="imp-total">
      <div class="imp-total-cab"><div><div class="imp-total-n">${T.total.toLocaleString()}</div><div>${acL(`personas acompañadas desde ${T.primero} hasta hoy`, `persones acompanyades des de ${T.primero} fins avui`)}</div></div>
        <div class="imp-total-chips"><span>📄 ${T.porOrigen.papel.toLocaleString()} ${acL('histórico', 'històric')}</span><span>💻 ${T.porOrigen.cuenta.toLocaleString()} ${acL('con cuenta', 'amb compte')}</span>${T.porOrigen.sinficha ? `<span>📝 ${T.porOrigen.sinficha.toLocaleString()} ${acL('sin ficha', 'sense fitxa')}</span>` : ''}<span>🔁 ${T.repiten.toLocaleString()} ${acL('han vuelto otro año', 'han tornat un altre any')}</span></div></div>
      <div class="mem-tray">${T.anios.map(a => { const x = T.por[a], t = x.cuenta + x.papel + x.sinficha + (x.joven || 0); return `<div class="mem-tray-f"><span class="mem-tray-a">${a}</span><span class="mem-tray-b"><i class="c1" style="width:${x.papel / mx * 100}%"></i><i class="c2" style="width:${x.cuenta / mx * 100}%"></i><i class="c3" style="width:${x.sinficha / mx * 100}%"></i></span><span class="mem-tray-n">${t.toLocaleString()}</span></div>`; }).join('')}</div>
      <p class="subtle" style="margin:6px 0 0;font-size:11.5px;">${acL('Personas atendidas cada año (una persona cuenta en cada año en que se la atendió). Los indicadores de cambio de abajo salen de las fichas de impacto.', 'Persones ateses cada any (una persona compta en cada any en què se l\'ha atès). Els indicadors de canvi de sota surten de les fitxes d\'impacte.')}</p>
    </div>`;
  } catch(e){ host.innerHTML = ''; }
}

// ← 01-intranet.js
function impIndicadoresCsv(r){
  const g = r.global || {}, d = r.dims || {}, m = r.medias || {}, ins = r.insercion || {}, fo = r.formacion || {};
  const filas = [['Dimensión', 'Indicador', 'Valor', 'n'],
    ['General', 'Personas con ficha', r.fichas, r.fichas], ['General', 'Con situación inicial', r.con_inicio, ''], ['General', 'Con cierre', r.con_final, ''], ['General', 'Con seguimiento 6 meses', r.con_seg6, ''], ['General', 'Con seguimiento 12 meses', r.con_seg12, ''],
    ['General', '% con mejora en alguna dimensión', g.mejora, g.n], ['General', '% que mantiene la mejora a 6 meses', g.mantenida, g.mantenida_n], ['General', '% que mantiene la mejora a 12 meses', g.mantenida12, g.mantenida12_n],
    ['Económica', '% con mejora', (d.empleo || {}).mejora, (d.empleo || {}).n], ['Económica', 'Tasa de inserción laboral (%)', ins.tasa, ins.base], ['Económica', 'Inserción sostenida a 6 meses (%)', ins.sostenida, ins.sostenida_n],
    ['Aprendizaje', '% con mejora', (d.aprendizaje || {}).mejora, (d.aprendizaje || {}).n], ['Aprendizaje', 'Horas de formación', fo.horas, fo.personas], ['Aprendizaje', 'Certificados o titulaciones', fo.certificaciones, fo.personas],
    ['Autonomía', '% con mejora', (d.autonomia || {}).mejora, (d.autonomia || {}).n],
    ['Bienestar', '% con mejora', (d.bienestar || {}).mejora, (d.bienestar || {}).n],
    ['Bienestar', 'WHO-5 medio al inicio', (m.who5 || {}).inicio, (m.who5 || {}).n], ['Bienestar', 'WHO-5 medio al cierre', (m.who5 || {}).final, (m.who5 || {}).n],
    ['Bienestar', 'Soledad media al inicio (3-9)', (m.ucla3 || {}).inicio, (m.ucla3 || {}).n], ['Bienestar', 'Soledad media al cierre (3-9)', (m.ucla3 || {}).final, (m.ucla3 || {}).n],
    ['Experiencia', 'Satisfacción media (1-5)', (m.satisfaccion || {}).media, (m.satisfaccion || {}).n]];
  return filas.map(f => f.map(c => { const s = (c === null || c === undefined) ? '' : String(c); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\n');
}

// ← 01-intranet.js
function impExportarCsv(){
  const r = window.__imp.resumen; if(!r) return;
  const blob = new Blob(['﻿' + impIndicadoresCsv(r)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'impacto-logos-' + isoLocal() + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
}

// ← 01-intranet.js
async function impCargaAdmin(){
  const host = document.getElementById('imp-carga'); if(!host) return;
  const [c, s] = await Promise.all([sb.rpc('impacto_carga'), sb.from('staff').select('email, nombre, activo, ambito')]);
  if(c.error || !Array.isArray(c.data)) return;
  const nombre = e => { const x = (s.data || []).find(y => String(y.email).toLowerCase() === String(e).toLowerCase()); return (x && x.nombre) || e; };
  const activos = (s.data || []).filter(x => x.activo !== false && x.ambito !== 'jovenes');
  host.innerHTML = `<div class="imp-seccion imp-noprint">${acL('Administración · reparto de fichas', 'Administració · repartiment de fitxes')}</div><div class="imp-card imp-noprint">
    <table class="imp-tabla"><thead><tr><th>${acL('Técnico', 'Tècnic')}</th><th>${acL('Abiertas', 'Obertes')}</th><th>${acL('Cerradas', 'Tancades')}</th></tr></thead><tbody>${c.data.map(x => `<tr><td>${escAttr(nombre(x.tecnico_email))}</td><td>${x.abiertas}</td><td>${x.cerradas}</td></tr>`).join('') || `<tr><td colspan="3">${acL('Aún no hay fichas.', 'Encara no hi ha fitxes.')}</td></tr>`}</tbody></table>
    <p class="imp-mini" style="margin-top:12px;">${acL('Si alguien no puede trabajar, pasa sus fichas abiertas a otra persona. La administración no ve el contenido de las fichas.', "Si algú no pot treballar, passa les seves fitxes obertes a una altra persona. L'administració no veu el contingut de les fitxes.")}</p>
    <div class="imp-filtros" style="margin:0"><label>${acL('De', 'De')}<select id="imp-de">${c.data.map(x => `<option value="${escAttr(x.tecnico_email)}">${escAttr(nombre(x.tecnico_email))}</option>`).join('')}</select></label>
    <label>${acL('A', 'A')}<select id="imp-a">${activos.map(x => `<option value="${escAttr(x.email)}">${escAttr(x.nombre || x.email)}</option>`).join('')}</select></label>
    <button class="link-btn" onclick="impReasignar()">${acL('Pasar fichas abiertas', 'Passar fitxes obertes')}</button></div></div>`;
}

// ← 01-intranet.js
async function impReasignar(){
  const de = document.getElementById('imp-de'), a = document.getElementById('imp-a');
  if(!de || !a || !de.value || !a.value || de.value.toLowerCase() === a.value.toLowerCase()) return;
  if(!confirm(acL(`¿Pasar las fichas abiertas de ${de.value} a ${a.value}?`, `Passar les fitxes obertes de ${de.value} a ${a.value}?`))) return;
  const r = await sb.rpc('impacto_reasignar', { p_desde: de.value, p_hacia: a.value });
  if(r.error){ alert(r.error.message); return; }
  alert(acL(`Fichas pasadas: ${r.data}`, `Fitxes passades: ${r.data}`));
  impCargaAdmin();
}

// ← 01-intranet.js
async function impRenderFichas(cuerpo){
  const st = window.__imp, yo = impYo();
  const fr = await sb.from('impacto_fichas').select('*').eq('tecnico_email', yo).order('creado_en', { ascending: false }).limit(400);
  if(fr.error){ cuerpo.innerHTML = gpAviso(escAttr(fr.error.message)); return; }
  const fichas = fr.data || [], ids = fichas.map(f => f.id);
  let medidas = [];
  if(ids.length){ const mr = await sb.from('impacto_medidas').select('ficha_id, momento, fecha').in('ficha_id', ids).limit(3000); medidas = mr.data || []; }
  const por = {};
  medidas.forEach(m => { (por[m.ficha_id] = por[m.ficha_id] || {})[m.momento] = m.fecha; });
  st.fichas = fichas; st.medidasPor = por;
  const pend = f => { const m = por[f.id] || {}; return f.estado === 'abierta' || (m.final && !m.seg6 && impVence(m.final, 6)) || (m.final && m.seg6 && !m.seg12 && impVence(m.final, 12)); };
  let lista = fichas;
  if(st.filtro === 'pendientes') lista = lista.filter(pend);
  else if(st.filtro === 'cerradas') lista = lista.filter(f => f.estado === 'cerrada');
  const q = (st.busca || '').trim().toLowerCase();
  if(q) lista = lista.filter(f => String(f.referencia).toLowerCase().includes(q));
  const fil = [['pendientes', acL('Pendientes', 'Pendents')], ['todas', acL('Todas', 'Totes')], ['cerradas', acL('Cerradas', 'Tancades')]];
  cuerpo.innerHTML = `<div class="imp-filtros"><button class="primary-btn" style="width:auto;margin:0;" onclick="impFormFicha()">➕ ${acL('Nueva ficha', 'Nova fitxa')}</button><span style="flex:1"></span>
      ${fil.map(([k, t]) => `<button class="imp-chip${st.filtro === k ? ' on' : ''}" onclick="window.__imp.filtro='${k}';renderImpacto('fichas')">${t}</button>`).join('')}
      <input class="imp-busca" id="imp-busca" placeholder="${escAttr(acL('Buscar por código…', 'Cercar per codi…'))}" value="${escAttr(st.busca || '')}" oninput="window.__imp.busca=this.value;impRefrescarLista()"></div>
    <div id="imp-form-host"></div><div id="imp-lista">${impListaFichasHtml(lista)}</div>
    <p class="imp-mini">${acL('Cada ficha pertenece a una persona atendida, identificada solo por un código o iniciales. Tus fichas solo las ves tú.', 'Cada fitxa pertany a una persona atesa, identificada només per un codi o inicials. Les teves fitxes només les veus tu.')}</p>`;
}

// ← 01-intranet.js
function impRefrescarLista(){
  const st = window.__imp, q = (st.busca || '').trim().toLowerCase(), por = st.medidasPor || {};
  let lista = st.fichas || [];
  if(st.filtro === 'pendientes') lista = lista.filter(f => { const m = por[f.id] || {}; return f.estado === 'abierta' || (m.final && !m.seg6 && impVence(m.final, 6)) || (m.final && m.seg6 && !m.seg12 && impVence(m.final, 12)); });
  else if(st.filtro === 'cerradas') lista = lista.filter(f => f.estado === 'cerrada');
  if(q) lista = lista.filter(f => String(f.referencia).toLowerCase().includes(q));
  const h = document.getElementById('imp-lista'); if(h) h.innerHTML = impListaFichasHtml(lista);
}

// ← 01-intranet.js
function impVence(fechaFinal, meses){
  const d = new Date(String(fechaFinal).slice(0, 10) + 'T00:00:00'); d.setMonth(d.getMonth() + meses);
  return d.getTime() <= Date.now();
}

// ← 01-intranet.js
function impListaFichasHtml(lista){
  if(!lista.length) return `<div class="empty-note">${acL('No hay fichas en esta vista.', 'No hi ha fitxes en aquesta vista.')}</div>`;
  const por = window.__imp.medidasPor || {};
  return lista.map(f => {
    const m = por[f.id] || {};
    const paso = (k, etq) => `<span class="imp-paso${m[k] ? ' ok' : ''}" title="${m[k] ? impFecha(m[k]) : ''}">${m[k] ? '✔' : '○'} ${etq}</span>`;
    const acciones = [];
    if(!m.inicio) acciones.push(['inicio', acL('Situación inicial', 'Situació inicial'), true]);
    else if(!m.final) acciones.push(['final', acL('Cerrar', 'Tancar'), true]);
    if(m.final && !m.seg6) acciones.push(['seg6', acL('Seguimiento 6 m', 'Seguiment 6 m'), impVence(m.final, 6)]);
    if(m.final && !m.seg12) acciones.push(['seg12', acL('Seguimiento 12 m', 'Seguiment 12 m'), impVence(m.final, 12)]);
    const areas = (f.areas || []).map(a => { const x = IMP_AREAS.find(y => y[0] === a); return x ? x[1] : ''; }).join(' ');
    return `<div class="imp-ficha"><div class="imp-ficha-h"><div><strong>${escAttr(f.referencia)}</strong> <span class="imp-sub">${impProg(f.programa)} ${areas}</span></div>
      <div class="imp-sub">${impFecha(f.creado_en)}${f.consentimiento ? '' : ' · ' + acL('sin consentimiento emocional', 'sense consentiment emocional')}</div></div>
      <div class="imp-pasos">${paso('inicio', acL('Inicio', 'Inici'))}${paso('final', acL('Cierre', 'Tancament'))}${paso('seg6', '6 m')}${paso('seg12', '12 m')}</div>
      <div class="imp-acc">${acciones.map(([k, t, ya]) => `<button class="${ya ? 'primary-btn' : 'link-btn'}" style="${ya ? 'width:auto;margin:0;padding:8px 16px;font-size:13px;' : ''}" onclick="impFormMedida('${f.id}','${k}')">${ya ? '' : '🕒 '}${t}</button>`).join('')}
        ${['inicio', 'final', 'seg6', 'seg12'].filter(k => m[k]).map(k => `<button class="link-btn" onclick="impFormMedida('${f.id}','${k}')">✏️ ${impMomento(k)}</button>`).join('')}
        <button class="link-btn" onclick="impAjustesFicha('${f.id}')">⚙️</button></div></div>`;
  }).join('');
}

// ← 01-intranet.js
function impFormFicha(){
  const host = document.getElementById('imp-form-host'); if(!host) return;
  const areasDe = p => IMP_AREAS_POR_PROGRAMA[p] || [];
  host.innerHTML = `<div class="imp-card imp-form"><h3 style="margin:0 0 12px;">➕ ${acL('Nueva ficha de cambio', 'Nova fitxa de canvi')}</h3>
    <div class="field"><label>${acL('Código o iniciales de la persona (no pongas el nombre completo)', 'Codi o inicials de la persona (no posis el nom complet)')}</label><input id="imp-ref" maxlength="40" placeholder="${escAttr(acL('p. ej. M.G.-2026-014', 'p. ex. M.G.-2026-014'))}"></div>
    <div class="imp-fila2"><div class="field"><label>${acL('Programa', 'Programa')}</label><select id="imp-prog" onchange="impMarcarAreas(this.value)">${IMP_PROGRAMAS.map(p => `<option value="${p[0]}">${acL(p[1], p[2])}</option>`).join('')}</select></div>
    <div class="field"><label>${acL('Género', 'Gènere')}</label><select id="imp-gen"><option value="">${acL('No indicado', 'No indicat')}</option><option value="mujer">${acL('Mujer', 'Dona')}</option><option value="hombre">${acL('Hombre', 'Home')}</option><option value="otro">${acL('Otro', 'Altre')}</option></select></div>
    <div class="field"><label>${acL('Edad', 'Edat')}</label><select id="imp-edad"><option value="">${acL('No indicada', 'No indicada')}</option>${['<18', '18-29', '30-44', '45-64', '65+'].map(x => `<option value="${x}">${x}</option>`).join('')}</select></div></div>
    <div class="field"><label>${acL('¿Qué cambios vas a medir?', 'Quins canvis mesuraràs?')}</label><div class="imp-opts">${IMP_AREAS.map(a => `<label class="imp-pill"><input type="checkbox" name="imp-area" value="${a[0]}"${areasDe('general').includes(a[0]) ? ' checked' : ''}><span>${a[1]} ${acL(a[2], a[3])}</span></label>`).join('')}</div></div>
    <div class="field"><label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;color:var(--ink);"><input type="checkbox" id="imp-cons" style="margin-top:3px;"> <span>${acL('La persona ha sido informada y acepta que se registren, de forma confidencial y solo para medir el cambio, sus respuestas sobre bienestar emocional y soledad. Es voluntario y puede retirarlo cuando quiera. <em>Sin este consentimiento no se mide el bienestar.</em>', "La persona ha estat informada i accepta que es registrin, de forma confidencial i només per mesurar el canvi, les seves respostes sobre benestar emocional i solitud. És voluntari i ho pot retirar quan vulgui. <em>Sense aquest consentiment no es mesura el benestar.</em>")}</span></label></div>
    <div style="display:flex;gap:10px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="impGuardarFicha()">${acL('Crear y pasar a la situación inicial', 'Crear i passar a la situació inicial')}</button><button class="link-btn" onclick="document.getElementById('imp-form-host').innerHTML=''">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  const pf = window.__impPrefill; window.__impPrefill = null;
  if(pf){ const g = id => document.getElementById(id); if(g('imp-ref')) g('imp-ref').value = pf.ref || ''; if(g('imp-gen') && pf.gen) g('imp-gen').value = pf.gen; if(g('imp-edad') && pf.edad) g('imp-edad').value = pf.edad; }
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ← 01-intranet.js
function impMarcarAreas(p){
  const sel = IMP_AREAS_POR_PROGRAMA[p] || [];
  document.querySelectorAll('input[name="imp-area"]').forEach(c => { c.checked = sel.includes(c.value); });
}

// ← 01-intranet.js
async function impGuardarFicha(){
  const ref = (document.getElementById('imp-ref').value || '').trim();
  if(!ref){ alert(acL('Pon un código o iniciales.', 'Posa un codi o inicials.')); return; }
  if(ref.length > 40 || ref.split(/\s+/).length > 3){ alert(acL('Usa un código o iniciales, no el nombre completo.', 'Fes servir un codi o inicials, no el nom complet.')); return; }
  const cons = document.getElementById('imp-cons').checked;
  let areas = [...document.querySelectorAll('input[name="imp-area"]:checked')].map(c => c.value);
  if(!cons && areas.includes('bienestar')){ areas = areas.filter(a => a !== 'bienestar'); alert(acL('Sin consentimiento no se medirá el bienestar emocional en esta ficha.', 'Sense consentiment no es mesurarà el benestar emocional en aquesta fitxa.')); }
  if(!areas.length){ alert(acL('Marca al menos un cambio que vayas a medir.', 'Marca almenys un canvi que mesuraràs.')); return; }
  const fila = { referencia: ref, tecnico_email: impYo(), programa: document.getElementById('imp-prog').value, genero: document.getElementById('imp-gen').value || null, tramo_edad: document.getElementById('imp-edad').value || null,
    areas, consentimiento: cons, consentimiento_fecha: cons ? isoLocal() : null };
  const r = await sb.from('impacto_fichas').insert(fila).select();
  if(r.error){ alert(r.error.message); return; }
  const f = Array.isArray(r.data) ? r.data[0] : r.data;
  window.__imp.filtro = 'pendientes';
  if(f && f.id){ await impRenderFichas(document.getElementById('imp-cuerpo')); impFormMedida(f.id, 'inicio'); } else renderImpacto('fichas');
}

// ← 01-intranet.js
async function impAjustesFicha(id){
  const f = (window.__imp.fichas || []).find(x => x.id === id); if(!f) return;
  const host = document.getElementById('imp-form-host'); if(!host) return;
  host.innerHTML = `<div class="imp-card imp-form"><h3 style="margin:0 0 6px;">⚙️ ${escAttr(f.referencia)}</h3>
    <p class="imp-mini" style="margin:0 0 12px;">${f.consentimiento ? acL('Hay consentimiento para medir el bienestar emocional.', 'Hi ha consentiment per mesurar el benestar emocional.') : acL('No hay consentimiento para medir el bienestar emocional.', "No hi ha consentiment per mesurar el benestar emocional.")}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
    ${f.consentimiento ? `<button class="link-btn" onclick="impConsentimiento('${id}',false)">${acL('Retirar consentimiento (borra las respuestas emocionales)', 'Retirar consentiment (esborra les respostes emocionals)')}</button>` : `<button class="link-btn" onclick="impConsentimiento('${id}',true)">${acL('La persona da su consentimiento', 'La persona dona el seu consentiment')}</button>`}
    <button class="link-btn" style="color:var(--alert);" onclick="impBorrarFicha('${id}')">🗑️ ${acL('Borrar ficha', 'Esborrar fitxa')}</button>
    <button class="link-btn" onclick="document.getElementById('imp-form-host').innerHTML=''">${acL('Cerrar', 'Tancar')}</button></div></div>`;
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ← 01-intranet.js
async function impConsentimiento(id, valor){
  if(!valor && !confirm(acL('Se borrarán las respuestas de bienestar y soledad de esta ficha. ¿Continuar?', 'S\'esborraran les respostes de benestar i solitud d\'aquesta fitxa. Continuar?'))) return;
  const f = (window.__imp.fichas || []).find(x => x.id === id);
  const areas = (f && f.areas) || [];
  const cambios = { consentimiento: valor, consentimiento_fecha: valor ? isoLocal() : null };
  if(!valor) cambios.areas = areas.filter(a => a !== 'bienestar');
  else if(!areas.includes('bienestar')) cambios.areas = areas.concat(['bienestar']);
  const r = await sb.from('impacto_fichas').update(cambios).eq('id', id);
  if(r.error){ alert(r.error.message); return; }
  renderImpacto('fichas');
}

// ← 01-intranet.js
async function impBorrarFicha(id){
  if(!confirm(acL('¿Borrar esta ficha y todas sus medidas? No se puede deshacer.', 'Esborrar aquesta fitxa i totes les seves mesures? No es pot desfer.'))) return;
  const r = await sb.from('impacto_fichas').delete().eq('id', id);
  if(r.error){ alert(r.error.message); return; }
  renderImpacto('fichas');
}

// ← 01-intranet.js
function impOpciones(nombre, opciones, actual, esAcL){
  return `<div class="imp-opts">${opciones.map(o => `<label class="imp-pill"><input type="radio" name="${nombre}" value="${o[0]}"${String(actual) === String(o[0]) ? ' checked' : ''}><span>${esAcL ? acL(o[1], o[2]) : o[1]}</span></label>`).join('')}</div>`;
}

// ← 01-intranet.js
const IMP_ESCALA_5 = ['1', '2', '3', '4', '5'].map(x => [x, x]);

// ← 01-intranet.js
async function impFormMedida(fichaId, momento){
  const f = (window.__imp.fichas || []).find(x => x.id === fichaId); if(!f) return;
  const ex = await sb.from('impacto_medidas').select('*').eq('ficha_id', fichaId).eq('momento', momento).maybeSingle();
  const m = (ex && ex.data) || {};
  window.__impMedida = { fichaId, momento, id: m.id || null };
  const areas = f.areas || [], cons = f.consentimiento;
  const sec = (ic, t, cuerpo) => `<div class="imp-sec"><div class="imp-sec-h">${ic} ${t}</div>${cuerpo}</div>`;
  let h = `<button class="link-btn" onclick="renderImpacto('fichas')">← ${acL('Volver a mis fichas', 'Tornar a les meves fitxes')}</button>
    <div class="imp-card imp-form"><h3 style="margin:0 0 2px;">${impMomento(momento)} · ${escAttr(f.referencia)}</h3><p class="imp-mini" style="margin:0 0 14px;">${impProg(f.programa)} · ${acL('Rellena solo lo que sepas; puedes completar el resto más tarde.', 'Omple només el que sàpigues; pots completar la resta més tard.')}</p>
    <div class="field" style="max-width:220px;"><label>${acL('Fecha', 'Data')}</label><input type="date" id="imp-fecha" value="${escAttr(m.fecha || isoLocal())}"></div>`;
  if(areas.includes('empleo')){
    h += sec('💼', acL('Situación económica', 'Situació econòmica'),
      `<div class="field"><label>${acL('Situación laboral', 'Situació laboral')}</label>${impOpciones('imp-empleo', IMP_EMPLEO, m.empleo, true)}</div>
       <div class="field"><label>${acL('Ingresos mensuales aproximados', 'Ingressos mensuals aproximats')}</label>${impOpciones('imp-ingresos', IMP_INGRESOS, m.ingresos_tramo, true)}</div>`);
  }
  if(areas.includes('aprendizaje')){
    h += sec('🎓', acL('Aprendizaje', 'Aprenentatge'),
      `<div class="field"><label>${acL('Competencia que se trabaja (1 = muy baja · 5 = muy alta)', 'Competència que es treballa (1 = molt baixa · 5 = molt alta)')}</label>${impOpciones('imp-comp', IMP_ESCALA_5, m.competencia, false)}</div>` +
      (momento === 'inicio' ? '' : `<div class="imp-fila2"><div class="field"><label>${acL('Horas de formación desde la medida anterior', 'Hores de formació des de la mesura anterior')}</label><input type="number" min="0" step="0.5" id="imp-horas" value="${m.horas_formacion ?? ''}"></div>
       <div class="field"><label>${acL('Certificados o titulaciones logrados', 'Certificats o titulacions assolits')}</label><input type="number" min="0" step="1" id="imp-cert" value="${m.certificaciones ?? ''}"></div></div>`));
  }
  if(areas.includes('autonomia')){
    h += sec('🧭', acL('Autonomía', 'Autonomia'),
      `<div class="field"><label>${acL('Autonomía para gestionar sus trámites (1 = necesita ayuda siempre · 5 = lo hace sola)', 'Autonomia per gestionar els seus tràmits (1 = necessita ajuda sempre · 5 = ho fa sola)')}</label>${impOpciones('imp-aut', IMP_ESCALA_5, m.autonomia, false)}</div>
       <div class="field"><label>${acL('Competencia digital (1 = ninguna · 5 = muy buena)', 'Competència digital (1 = cap · 5 = molt bona)')}</label>${impOpciones('imp-dig', IMP_ESCALA_5, m.competencia_digital, false)}</div>`);
  }
  if(areas.includes('bienestar') && cons){
    const w = m.who5_items || [], u = m.ucla3_items || [];
    h += sec('💚', acL('Bienestar emocional (confidencial)', 'Benestar emocional (confidencial)'),
      `<p class="imp-mini" style="margin:0 0 8px;"><strong>${acL('Durante las últimas dos semanas…', 'Durant les últimes dues setmanes…')}</strong></p>` +
      IMP_WHO5.map((q, i) => `<div class="field"><label>${i + 1}. ${acL(q[0], q[1])}</label>${impOpciones('imp-w' + i, IMP_WHO5_OPC, w[i], true)}</div>`).join('') +
      `<p class="imp-mini" style="margin:14px 0 8px;"><strong>${acL('Compañía y soledad', 'Companyia i solitud')}</strong></p>` +
      IMP_UCLA3.map((q, i) => `<div class="field"><label>${i + 1}. ${acL(q[0], q[1])}</label>${impOpciones('imp-u' + i, IMP_UCLA3_OPC, u[i], true)}</div>`).join(''));
  } else if(areas.includes('bienestar')){
    h += sec('💚', acL('Bienestar emocional', 'Benestar emocional'), `<div class="imp-mini">${acL('Esta ficha no tiene consentimiento; usa ⚙️ si la persona lo concede.', 'Aquesta fitxa no té consentiment; fes servir ⚙️ si la persona el concedeix.')}</div>`);
  }
  if(momento === 'final'){
    h += sec('⭐', acL('Experiencia', 'Experiència'), `<div class="field"><label>${acL('¿Cómo valora la persona el servicio recibido? (1 = muy mal · 5 = muy bien)', 'Com valora la persona el servei rebut? (1 = molt malament · 5 = molt bé)')}</label>${impOpciones('imp-sat', IMP_ESCALA_5, m.satisfaccion, false)}</div>`);
  }
  h += `<div style="display:flex;gap:10px;margin-top:14px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="impGuardarMedida()">💾 ${momento === 'final' ? acL('Guardar y cerrar la ficha', 'Desar i tancar la fitxa') : acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="renderImpacto('fichas')">${acL('Cancelar', 'Cancel·lar')}</button></div></div>`;
  document.getElementById('imp-cuerpo').innerHTML = h;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ← 01-intranet.js
async function impGuardarMedida(){
  const ctx = window.__impMedida; if(!ctx) return;
  const f = (window.__imp.fichas || []).find(x => x.id === ctx.fichaId); if(!f) return;
  const v = n => { const e = document.querySelector(`input[name="${n}"]:checked`); return e ? e.value : null; };
  const num = (id, ent) => { const e = document.getElementById(id); if(!e || e.value === '') return null; const x = Number(e.value); return isFinite(x) && x >= 0 ? (ent ? Math.round(x) : x) : null; };
  const nul = x => x === null ? null : Number(x);
  const fila = { ficha_id: ctx.fichaId, momento: ctx.momento, tecnico_email: impYo(), fecha: document.getElementById('imp-fecha').value || isoLocal(),
    empleo: v('imp-empleo'), ingresos_tramo: nul(v('imp-ingresos')), competencia: nul(v('imp-comp')), autonomia: nul(v('imp-aut')), competencia_digital: nul(v('imp-dig')),
    horas_formacion: num('imp-horas', false), certificaciones: num('imp-cert', true), satisfaccion: nul(v('imp-sat')) };
  if(f.consentimiento && (f.areas || []).includes('bienestar')){
    const w = [0, 1, 2, 3, 4].map(i => v('imp-w' + i)), u = [0, 1, 2].map(i => v('imp-u' + i));
    const wc = w.filter(x => x !== null).length, uc = u.filter(x => x !== null).length;
    if((wc && wc < 5) || (uc && uc < 3)){ alert(acL('Faltan respuestas en el cuestionario de bienestar: complétalo o déjalo en blanco.', 'Falten respostes al qüestionari de benestar: completa\'l o deixa\'l en blanc.')); return; }
    fila.who5_items = wc === 5 ? w.map(Number) : null; fila.ucla3_items = uc === 3 ? u.map(Number) : null;
  }
  const buit = ['empleo', 'ingresos_tramo', 'competencia', 'autonomia', 'competencia_digital', 'who5_items', 'ucla3_items', 'satisfaccion', 'horas_formacion', 'certificaciones'].every(k => fila[k] === null || fila[k] === undefined);
  if(buit){ alert(acL('Rellena al menos un dato.', 'Omple almenys una dada.')); return; }
  let r;
  if(ctx.id){ const { ficha_id, momento, ...cambios } = fila; r = await sb.from('impacto_medidas').update(cambios).eq('id', ctx.id); }
  else r = await sb.from('impacto_medidas').insert(fila);
  if(r.error){ alert(r.error.message); return; }
  if(ctx.momento === 'final' && f.estado !== 'cerrada'){
    const c = await sb.from('impacto_fichas').update({ estado: 'cerrada', cerrado_en: new Date().toISOString() }).eq('id', ctx.fichaId);
    if(c.error){ alert(c.error.message); return; }
  }
  window.__impMedida = null;
  renderImpacto('fichas');
}

// ← 01-intranet.js
function impRenderMetodo(cuerpo){
  const bloque = (t, html, abierto) => `<details class="imp-det"${abierto ? ' open' : ''}><summary>${t}</summary><div class="imp-det-c">${html}</div></details>`;
  const tabla = (cab, filas) => `<div class="imp-tabla-w"><table class="imp-tabla"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  cuerpo.innerHTML = `<div class="imp-hero" style="padding-bottom:18px;"><div class="imp-eyebrow">${acL('Cómo medimos el impacto de Logos', "Com mesurem l'impacte de Logos")}</div>
    <h2 class="imp-frase">${acL('Medimos a las mismas personas al empezar, al terminar y meses después. Así distinguimos lo que hacemos de lo que cambia en sus vidas.', 'Mesurem les mateixes persones en començar, en acabar i mesos després. Així distingim el que fem del que canvia en les seves vides.')}</h2></div>
    ${bloque(acL('1. Los cuatro niveles', '1. Els quatre nivells'), tabla([acL('Nivel', 'Nivell'), acL('Pregunta', 'Pregunta'), acL('Dónde lo vemos', 'On ho veiem')], [
      [acL('Recursos', 'Recursos'), acL('¿Qué invertimos?', 'Què invertim?'), acL('Contabilidad y fichajes', 'Comptabilitat i fitxatges')],
      [acL('Actividad', 'Activitat'), acL('¿Qué hacemos y a cuántas personas llegamos?', 'Què fem i a quantes persones arribem?'), acL('Bloque «Actividad registrada» del panel', 'Bloc «Activitat registrada» del panell')],
      [acL('Resultados', 'Resultats'), acL('¿Qué ha cambiado en las personas?', 'Què ha canviat en les persones?'), acL('Fichas de cambio: panel de impacto', "Fitxes de canvi: panell d'impacte")],
      [acL('Impacto', 'Impacte'), acL('¿Qué cambio sostenido hemos contribuido a generar?', 'Quin canvi sostingut hem contribuït a generar?'), acL('Seguimiento a 6 y 12 meses', 'Seguiment a 6 i 12 mesos')]]), true)}
    ${bloque(acL('2. Qué es «mejorar» en cada dimensión', '2. Què és «millorar» en cada dimensió'), tabla([acL('Dimensión', 'Dimensió'), acL('Se cuenta como mejora si…', 'Es compta com a millora si…')], [
      ['💼 ' + acL('Económica', 'Econòmica'), acL('Pasa de sin empleo a empleo, mejora su tipo de contrato (temporal o autónomo → indefinido) o sube de tramo de ingresos.', "Passa de sense feina a feina, millora el tipus de contracte (temporal o autònom → indefinit) o puja de tram d'ingressos.")],
      ['🎓 ' + acL('Aprendizaje', 'Aprenentatge'), acL('La competencia trabajada sube al menos 1 punto (escala 1-5). Además se suman horas de formación y certificados.', "La competència treballada puja almenys 1 punt (escala 1-5). A més se sumen hores de formació i certificats.")],
      ['🧭 ' + acL('Autonomía', 'Autonomia'), acL('La autonomía en trámites o la competencia digital suben al menos 1 punto (escala 1-5).', "L'autonomia en tràmits o la competència digital pugen almenys 1 punt (escala 1-5).")],
      ['💚 ' + acL('Bienestar', 'Benestar'), acL('El WHO-5 sube 10 puntos o más, o la soledad (3-9) baja 1 punto o más. Solo con consentimiento.', 'El WHO-5 puja 10 punts o més, o la solitud (3-9) baixa 1 punt o més. Només amb consentiment.')]]))}
    ${bloque(acL('3. Indicadores principales', '3. Indicadors principals'), tabla([acL('Indicador', 'Indicador'), acL('Cómo se calcula', 'Com es calcula')], [
      [acL('% con mejora', '% amb millora'), acL('personas que mejoran en al menos una dimensión ÷ personas con situación inicial y cierre comparables', 'persones que milloren en almenys una dimensió ÷ persones amb situació inicial i tancament comparables')],
      [acL('% mejora mantenida', '% millora mantinguda'), acL('de quienes mejoraron al cierre, las que siguen mejor que al inicio a los 6 (o 12) meses ÷ las que tienen seguimiento', 'de les que van millorar en el tancament, les que continuen millor que a l\'inici als 6 (o 12) mesos ÷ les que tenen seguiment')],
      [acL('Inserción laboral', 'Inserció laboral'), acL('personas sin empleo al inicio que tienen empleo al cierre ÷ personas sin empleo al inicio', 'persones sense feina a l\'inici que tenen feina al tancament ÷ persones sense feina a l\'inici')],
      [acL('Inserción sostenida', 'Inserció sostinguda'), acL('de las insertadas, las que siguen con empleo a los 6 meses', 'de les inserides, les que continuen amb feina als 6 mesos')],
      [acL('Cobertura', 'Cobertura'), acL('fichas que llegan al cierre y al seguimiento ÷ fichas abiertas', 'fitxes que arriben al tancament i al seguiment ÷ fitxes obertes')]]))}
    ${bloque(acL('4. Escalas breves (propuesta pendiente de validar por Logos)', '4. Escales breus (proposta pendent de validar per Logos)'),
      `<p>${acL('<strong>WHO-5</strong> (Organización Mundial de la Salud): 5 afirmaciones sobre las últimas dos semanas, cada una de 0 a 5. Se suman y se multiplican por 4 (0-100). Es de uso gratuito. Un cambio de 10 puntos o más se considera relevante y por debajo de 50 se suele revisar el bienestar; son criterios orientativos, no un diagnóstico.', '<strong>WHO-5</strong> (Organització Mundial de la Salut): 5 afirmacions sobre les últimes dues setmanes, cadascuna de 0 a 5. Se sumen i es multipliquen per 4 (0-100). És d\'ús gratuït. Un canvi de 10 punts o més es considera rellevant i per sota de 50 se sol revisar el benestar; són criteris orientatius, no un diagnòstic.')}</p>
       <p>${acL('<strong>Escala de soledad de 3 ítems</strong> (versión breve de la escala UCLA, Hughes 2004; la usa la oficina estadística británica como indicador nacional): 3 preguntas de 1 a 3 que se suman (3-9). Desde 6 se habla de soledad alta, también como criterio orientativo.', "<strong>Escala de solitud de 3 ítems</strong> (versió breu de l'escala UCLA, Hughes 2004; l'utilitza l'oficina estadística britànica com a indicador nacional): 3 preguntes d'1 a 3 que se sumen (3-9). A partir de 6 es parla de solitud alta, també com a criteri orientatiu.")}</p>
       <p class="imp-mini">${acL('La redacción en castellano y catalán es una propuesta de trabajo: conviene que el equipo de psicología de Logos la revise y la fije antes de usarla de forma continuada.', "La redacció en castellà i català és una proposta de treball: convé que l'equip de psicologia de Logos la revisi i la fixi abans d'utilitzar-la de forma continuada.")}</p>`)}
    ${bloque(acL('5. Cuándo se rellena la ficha', '5. Quan s\'omple la fitxa'), `<ol><li>${acL('<strong>Situación inicial:</strong> en las primeras sesiones, junto con el consentimiento.', '<strong>Situació inicial:</strong> en les primeres sessions, juntament amb el consentiment.')}</li><li>${acL('<strong>Cierre:</strong> al terminar el servicio. Aquí se recoge también la satisfacción.', '<strong>Tancament:</strong> en acabar el servei. Aquí es recull també la satisfacció.')}</li><li>${acL('<strong>Seguimiento a 6 y 12 meses:</strong> una llamada o cita breve. La ficha avisa cuando toca.', '<strong>Seguiment als 6 i 12 mesos:</strong> una trucada o cita breu. La fitxa avisa quan toca.')}</li></ol>`)}
    ${bloque(acL('6. Privacidad y límites', '6. Privadesa i límits'), `<ul><li>${acL('Cada técnico ve solo sus fichas. Ni la administración ve el contenido: solo cifras agregadas.', "Cada tècnic veu només les seves fitxes. Ni l'administració en veu el contingut: només xifres agregades.")}</li><li>${acL('Las fichas llevan un código o iniciales, nunca el nombre completo.', 'Les fitxes porten un codi o inicials, mai el nom complet.')}</li><li>${acL('Las respuestas emocionales requieren consentimiento y se borran si se retira.', 'Les respostes emocionals requereixen consentiment i s\'esborren si es retira.')}</li><li>${acL('Los grupos de menos de 5 personas no se muestran.', 'Els grups de menys de 5 persones no es mostren.')}</li><li>${acL('Los números muestran que el cambio va asociado al servicio, no que lo cause: otros factores influyen. En los informes se escribe «contribuimos a».', 'Els números mostren que el canvi va associat al servei, no que el causi: altres factors hi influeixen. En els informes s\'escriu «contribuïm a».')}</li></ul>`)}`;
}

// ← 01-intranet.js
const hsN = n => Number(n || 0).toLocaleString(TI[LANG_I].localeFecha);

// ← 01-intranet.js
function historiaFrase(d, ca){
  const t = (d || []).filter(x => x.visible && x.publicado > 0);
  if(!t.length) return ca ? 'Encara no hi ha cap xifra per publicar.' : 'Todavía no hay ninguna cifra para publicar.';
  const total = t.reduce((a, x) => a + x.publicado, 0), desde = t[0].anio;
  const at = t.reduce((a, x) => a + (x.atenciones || 0), 0);
  return ca ? `Des de ${desde}, Logos ha acompanyat ${hsN(total)} persones${at ? ` en ${hsN(at)} atencions` : ''}.` : `Desde ${desde}, Logos ha acompañado a ${hsN(total)} personas${at ? ` en ${hsN(at)} atenciones` : ''}.`;
}

// ← 01-intranet.js
function historiaCodigoWeb(){
  const cierre = '<' + '/script>';
  return [
    '<div id="logos-historia"></div>',
    '<script>',
    '(async()=>{const U=\'' + SUPABASE_URL + '\',K=\'' + SUPABASE_KEY + '\';',
    'const ca=(document.documentElement.lang||\'\').toLowerCase().indexOf(\'ca\')===0;',
    'try{const r=await fetch(U+\'/rest/v1/rpc/historia_publica\',{method:\'POST\',headers:{apikey:K,Authorization:\'Bearer \'+K,\'Content-Type\':\'application/json\'},body:\'{}\'});',
    'const d=await r.json();if(!d.por_anio||!d.por_anio.length)return;',
    'const f=n=>Number(n).toLocaleString(ca?\'ca-ES\':\'es-ES\');const m=Math.max.apply(null,d.por_anio.map(x=>x.personas));',
    'const t=ca?\'Des de \'+d.desde+\', hem acompanyat <strong>\'+f(d.total)+\'</strong> persones\'+(d.total_atenciones?\' en \'+f(d.total_atenciones)+\' atencions\':\'\')+\'.\':\'Desde \'+d.desde+\', hemos acompañado a <strong>\'+f(d.total)+\'</strong> personas\'+(d.total_atenciones?\' en \'+f(d.total_atenciones)+\' atenciones\':\'\')+\'.\';',
    'document.getElementById(\'logos-historia\').innerHTML=\'<p style="font-size:1.25em;margin:0 0 12px">\'+t+\'</p>\'+d.por_anio.map(x=>\'<div style="display:flex;align-items:center;gap:10px;margin:4px 0"><span style="width:44px">\'+x.anio+\'</span><span style="flex:1;background:#eee;border-radius:6px;height:12px"><i style="display:block;height:12px;border-radius:6px;background:#F2BC2C;width:\'+Math.max(3,Math.round(x.personas/m*100))+\'%"></i></span><strong style="min-width:56px;text-align:right">\'+f(x.personas)+\'</strong></div>\').join(\'\');',
    '}catch(e){}})();',
    cierre].join('\n');
}

// ← 01-intranet.js
async function historiaPintar(){
  const host = document.getElementById('historia-admin'); if(!host) return;
  const ca = LANG_I === 'ca';
  const { data, error } = await sb.rpc('historia_admin');
  if(error){ host.innerHTML = `<div class="empty-note">⚠️ ${escAttr(error.message)} · ${ca ? 'Cal executar el SQL 22.' : 'Falta ejecutar el SQL 22.'}</div>`; return; }
  const d = data || []; window.__historia = d;
  const tarjeta = x => `<div class="panel-card" style="margin-bottom:8px;">
    <div class="panel-stat-row"><strong style="font-size:16px;">${x.anio}</strong><span class="chip ${x.visible ? 'gold' : ''}">${x.visible ? (ca ? 'Publicat' : 'Publicado') : (ca ? 'Amagat' : 'Oculto')}: ${hsN(x.publicado)}</span></div>
    <p class="subtle" style="font-size:12px;margin:2px 0 8px;">${ca ? 'Històric' : 'Histórico'} ${hsN(x.historico)} · ${ca ? 'Amb compte' : 'Con cuenta'} ${hsN(x.cuentas)} · ${ca ? 'Sense compte' : 'Sin cuenta'} ${hsN(x.sin_cuenta)} = ${ca ? 'calculat' : 'calculado'} <strong>${hsN(x.calculado)}</strong></p>
    ${x.atenciones != null ? `<p class="subtle" style="font-size:12px;margin:0 0 8px;">📋 ${ca ? 'Atencions' : 'Atenciones'}: <strong>${hsN(x.atenciones)}</strong> (${ca ? 'històric' : 'histórico'} ${hsN(x.atenciones_hist)} + ${ca ? 'plataforma' : 'plataforma'} ${hsN(x.atenciones_plat)})</p>` : ''}
    ${(x.manual != null && Number(x.publicado) !== Number(x.calculado)) ? `<p style="font-size:12px;margin:0 0 8px;color:#7A4A1F;">✍️ ${ca
      ? `Es publica la <strong>xifra manual ${hsN(x.publicado)}</strong>, no la calculada (${hsN(x.calculado)}). Diferència: ${hsN(Number(x.publicado) - Number(x.calculado))}.`
      : `Se publica la <strong>cifra manual ${hsN(x.publicado)}</strong>, no la calculada (${hsN(x.calculado)}). Diferencia: ${hsN(Number(x.publicado) - Number(x.calculado))}.`}</p>` : ''}
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
      <label style="font-size:12.5px;">${ca ? 'Xifra manual' : 'Cifra manual'} <input type="number" min="0" id="hs-m-${x.anio}" value="${x.manual != null ? x.manual : ''}" style="width:110px;"></label>
      <label class="checkbox-row" style="margin:0;"><input type="checkbox" id="hs-f-${x.anio}" ${x.fijar ? 'checked' : ''}> ${ca ? 'Fer servir exactament aquesta xifra' : 'Usar exactamente esta cifra'}</label>
      <label class="checkbox-row" style="margin:0;"><input type="checkbox" id="hs-v-${x.anio}" ${x.visible ? 'checked' : ''}> ${ca ? 'Mostrar a la web' : 'Mostrar en la web'}</label>
    </div>
    <input type="text" id="hs-n-${x.anio}" value="${escAttr(x.nota || '')}" placeholder="${ca ? 'Nota (opcional): d\'on surt la xifra' : 'Nota (opcional): de dónde sale la cifra'}" style="width:100%;box-sizing:border-box;margin-top:8px;">
    <button class="link-btn" style="margin-top:6px;" onclick="historiaGuardar(${x.anio})">💾 ${ca ? 'Desar' : 'Guardar'}</button>
  </div>`;
  host.innerHTML = `
    <p class="subtle" style="margin:0 0 10px;">${ca
      ? 'Persones ateses per any, que es poden mostrar a la web de Logos. Es calcula sol (històric + persones amb compte + atencions sense compte). Si un any no està registrat, posa-hi la xifra manual: si després puges més dades, la xifra es posa al dia (la més alta guanya, llevat que marquis «exactament»).'
      : 'Personas atendidas por año, que se pueden mostrar en la web de Logos. Se calcula solo (histórico + personas con cuenta + atenciones sin cuenta). Si un año no está registrado, pon aquí la cifra manual: cuando después subas más datos, la cifra se pone al día (gana la más alta, salvo que marques «exactamente»). A la web solo llegan año y número, nunca nombres.'}</p>
    <div class="panel-card" style="background:var(--gold-soft);border-color:var(--gold);margin-bottom:10px;"><strong>${ca ? 'Així es veurà:' : 'Así se verá:'}</strong><br>${historiaFrase(d, ca)}<br><span class="subtle" style="font-size:12px;">${historiaFrase(d, !ca)}</span></div>
    ${d.length ? d.map(tarjeta).join('') : `<div class="empty-note">${ca ? 'Encara no hi ha anys.' : 'Todavía no hay años.'}</div>`}
    <button class="link-btn" onclick="historiaNuevoAnio()">➕ ${ca ? 'Afegir un any sense registrar' : 'Añadir un año sin registrar'}</button>
    <details style="margin-top:12px;"><summary style="cursor:pointer;font-weight:700;">🌐 ${ca ? 'Codi per enganxar a la web' : 'Código para pegar en la web'}</summary>
      <p class="subtle" style="font-size:12px;margin:6px 0;">${ca ? 'Enganxa\'l en un bloc «HTML» de la pàgina on vulguis mostrar-ho. S\'actualitza sol cada vegada que algú obre la pàgina.' : 'Pégalo en un bloque «HTML» de la página donde quieras mostrarlo. Se actualiza solo cada vez que alguien abre la página.'}</p>
      <textarea readonly rows="8" id="hs-codigo" style="width:100%;box-sizing:border-box;font-family:monospace;font-size:11px;" onclick="this.select()">${escAttr(historiaCodigoWeb())}</textarea>
      <button class="link-btn" onclick="historiaCopiar()">📋 ${ca ? 'Copiar el codi' : 'Copiar el código'}</button>
    </details>`;
}

// ← 01-intranet.js
async function historiaGuardar(anio){
  const ca = LANG_I === 'ca';
  const m = document.getElementById('hs-m-' + anio).value.trim();
  const fila = { anio, personas_manual: m === '' ? null : Math.max(0, parseInt(m, 10) || 0), fijar: document.getElementById('hs-f-' + anio).checked, visible: document.getElementById('hs-v-' + anio).checked, nota: document.getElementById('hs-n-' + anio).value.trim() || null, actualizado_en: new Date().toISOString(), actualizado_por: CURRENT_USER.email };
  if(fila.fijar && fila.personas_manual === null){ alert(ca ? 'Per fer servir exactament una xifra, cal escriure-la.' : 'Para usar exactamente una cifra, hay que escribirla.'); return; }
  const { error } = await sb.from('historia_cifras').upsert(fila);
  if(error){ alert(error.message); return; }
  historiaPintar();
}

// ← 01-intranet.js
async function historiaNuevoAnio(){
  const ca = LANG_I === 'ca';
  const a = parseInt(prompt(ca ? 'Any (p. ex. 2023):' : 'Año (por ejemplo 2023):') || '', 10);
  if(!(a >= 1990 && a <= new Date().getFullYear())) return;
  const n = parseInt(prompt((ca ? 'Persones ateses el ' : 'Personas atendidas en ') + a + ':') || '', 10);
  if(isNaN(n) || n < 0) return;
  const { error } = await sb.from('historia_cifras').upsert({ anio: a, personas_manual: n, fijar: true, visible: true, nota: ca ? 'Xifra manual (any no registrat)' : 'Cifra manual (año no registrado)', actualizado_en: new Date().toISOString(), actualizado_por: CURRENT_USER.email });
  if(error){ alert(error.message); return; }
  historiaPintar();
}

// ← 01-intranet.js
function historiaCopiar(){
  const t = document.getElementById('hs-codigo'); if(!t) return; t.select();
  try { navigator.clipboard.writeText(t.value); } catch(e){ document.execCommand('copy'); }
  alert(LANG_I === 'ca' ? 'Codi copiat.' : 'Código copiado.');
}

// ← 01-intranet.js
async function cargarMasActuacionesAdmin(){
  const t = TI[LANG_I];
  const wrap = document.getElementById('admin-actuaciones-cargar-mas-wrap');
  wrap.innerHTML = `<span class="subtle">${t.cargando}</span>`;

  const { data } = await sb.from('actuaciones').select('*').order('fecha', { ascending:false })
    .range(__adminActuacionesOffset, __adminActuacionesOffset + ADMIN_PAGE_SIZE - 1);

  const nuevas = data || [];
  __adminActuacionesTodas = __adminActuacionesTodas.concat(nuevas);
  __adminActuacionesOffset += nuevas.length;

  document.getElementById('admin-actuaciones-grid').innerHTML = renderFilasActuacionesAdmin(__adminActuacionesTodas);

  const { count } = await sb.from('actuaciones').select('id', { count: 'exact', head: true });
  wrap.innerHTML = (count || 0) > __adminActuacionesTodas.length
    ? `<button class="link-btn" onclick="cargarMasActuacionesAdmin()">${t.cargarTexto} ${Math.min(ADMIN_PAGE_SIZE, count - __adminActuacionesTodas.length)} ${t.masDeTexto} ${count} ${t.enTotalTexto}</button>`
    : '';
}

// ← 01-intranet.js
async function cargarMasAtenciones(){
  const t = TI[LANG_I];
  const wrap = document.getElementById('admin-cargar-mas-wrap');
  wrap.innerHTML = `<span class="subtle">${t.cargando}</span>`;

  const { data } = await sb.from('atenciones').select('*').order('creado_en', { ascending:false })
    .range(__adminAtencionesOffset, __adminAtencionesOffset + ADMIN_PAGE_SIZE - 1);

  const nuevas = data || [];
  __adminAtencionesTodas = __adminAtencionesTodas.concat(nuevas);
  __adminAtencionesOffset += nuevas.length;

  document.getElementById('admin-atenciones-grid').innerHTML = renderFilasAtenciones(__adminAtencionesTodas);

  const { count } = await sb.from('atenciones').select('id', { count: 'exact', head: true });
  wrap.innerHTML = (count || 0) > __adminAtencionesTodas.length
    ? `<button class="link-btn" onclick="cargarMasAtenciones()">${t.cargarTexto} ${Math.min(ADMIN_PAGE_SIZE, count - __adminAtencionesTodas.length)} ${t.masDeTexto} ${count} ${t.enTotalTexto}</button>`
    : '';
}

// ← 01-intranet.js
async function salasAbiertasPintar(){
  const host = document.getElementById('salas-abiertas'); if(!host) return;
  const ahora = new Date().toISOString();
  const { data } = await sb.from('fichajes_sala').select('*').is('fin', null).lte('inicio', ahora).order('inicio', { ascending: true });
  const L = data || [], hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
  const vieja = o => new Date(o.inicio) < hoy0 || (o.fin_previsto && o.fin_previsto < ahora) || (typeof ocupacionObsoleta === 'function' && ocupacionObsoleta(o));
  const fmt = iso => new Date(iso).toLocaleString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const olvidadas = L.filter(vieja);
  host.innerHTML = `<h4 style="margin:0 0 6px;">🔓 ${acL('Salas abiertas ahora', 'Sales obertes ara')} <span class="chip${olvidadas.length ? ' gold' : ''}">${L.length}</span></h4>
    <p class="subtle" style="font-size:12.5px;margin:0 0 10px;">${acL('Si alguien olvidó cerrar su sala, ciérrala aquí. Quedará anotado que la cerró la administración.', 'Si algú es va oblidar de tancar la seva sala, tanca-la aquí. Quedarà anotat que la va tancar l\'administració.')}</p>
    ${L.length ? L.map(o => `<div class="panel-stat-row"${vieja(o) ? ' style="background:#FFF6E5;"' : ''}><span>${vieja(o) ? '⚠️ ' : ''}<strong>${escAttr(nombreTecnico(o.tecnico_email))}</strong> · ${o.sala === 'reunion' ? acL('📅 Reunión', '📅 Reunió') : '🚪 ' + escAttr(nombrePlaza(o.sala))}<br><span class="subtle" style="font-size:12px;margin:0;">${acL('Abierta desde', 'Oberta des de')} ${fmt(o.inicio)}</span></span>
      <button class="link-btn" style="font-size:12px;font-weight:700;" onclick="salaCerrarAdmin('${o.id}')">🔒 ${acL('Cerrar', 'Tancar')}</button></div>`).join('') : `<div class="empty-note">✅ ${acL('Ninguna sala abierta.', 'Cap sala oberta.')}</div>`}
    ${olvidadas.length > 1 ? `<div style="text-align:right;margin-top:8px;"><button class="sv-btn" onclick="salaCerrarAdminTodas()">🔒 ${acL('Cerrar las ' + olvidadas.length + ' olvidadas', 'Tancar les ' + olvidadas.length + ' oblidades')}</button></div>` : ''}`;
  window.__salasAbiertas = L; window.__salasOlvidadas = olvidadas;
}

// ← 01-intranet.js
async function fichAbiertosPintar(){
  const host = document.getElementById('fich-abiertos'); if(!host) return;
  const { data } = await sb.from('fichajes').select('*').is('salida', null).order('entrada', { ascending: true });
  const L = data || [], hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
  const vieja = f => new Date(f.entrada) < hoy0 || (Date.now() - new Date(f.entrada)) / 3600000 >= 10;
  const fmt = iso => new Date(iso).toLocaleString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const olv = L.filter(vieja);
  host.innerHTML = `<h4 style="margin:0 0 6px;">🔓 ${acL('Fichajes sin salida', 'Fitxatges sense sortida')} <span class="chip${olv.length ? ' gold' : ''}">${L.length}</span></h4>
    <p class="subtle" style="font-size:12.5px;margin:0 0 10px;">${acL('Si alguien olvidó fichar la salida, ciérrala aquí con la hora real. Quedará anotado que lo hizo la administración.', 'Si algú es va oblidar de fitxar la sortida, tanca-la aquí amb l\'hora real. Quedarà anotat que ho va fer l\'administració.')}</p>
    ${L.length ? L.map(f => `<div class="panel-stat-row"${vieja(f) ? ' style="background:#FFF6E5;"' : ''}><span>${vieja(f) ? '⚠️ ' : '🟢 '}<strong>${escAttr(nombreTecnico(f.tecnico_email))}</strong><br><span class="subtle" style="font-size:12px;margin:0;">${acL('Entrada', 'Entrada')} ${fmt(f.entrada)}</span></span>
      <button class="link-btn" style="font-size:12px;font-weight:700;" onclick="fichCerrarAdmin('${f.id}')">🔒 ${acL('Cerrar', 'Tancar')}</button></div>`).join('') : `<div class="empty-note">✅ ${acL('Nadie tiene la jornada abierta.', 'Ningú té la jornada oberta.')}</div>`}
    ${olv.length > 1 ? `<div style="text-align:right;margin-top:8px;"><button class="sv-btn" onclick="fichCerrarAdminTodas()">🔒 ${acL('Cerrar los ' + olv.length + ' olvidados', 'Tancar els ' + olv.length + ' oblidats')}</button></div>` : ''}`;
  window.__fichAbiertos = L; window.__fichOlvidados = olv;
}

// ← 01-intranet.js
async function fichCerrarConNota(f, salidaIso, nota){
  const texto = '🔒 ' + acL('Salida puesta por la administración', 'Sortida posada per l\'administració') + ' (' + (CURRENT_USER.email || '') + ', ' + new Date().toLocaleString('es-ES') + ')' + (nota ? ': ' + nota : '');
  const { data, error } = await sb.from('fichajes').update({ salida: salidaIso, nota: ((f.nota ? f.nota + ' · ' : '') + texto).slice(0, 1000) }).eq('id', f.id).select('id');
  if(error) return error.message;
  if(!(data || []).length) return acL('No se ha cerrado: falta ejecutar el SQL-127 en Supabase (permiso de administración sobre los fichajes).', 'No s\'ha tancat: cal executar l\'SQL-127 a Supabase (permís d\'administració sobre els fitxatges).');
  return null;
}

// ← 01-intranet.js
function fichSalidaSugerida(f){
  const d = new Date(f.entrada), tope = new Date(d); tope.setHours(d.getHours() < 15 ? 14 : 20, 0, 0, 0);
  if(tope <= d) tope.setTime(d.getTime() + 4 * 3600000);
  return tope < new Date() ? tope : new Date();
}

// ← 01-intranet.js
async function fichCerrarAdmin(id){
  const f = (window.__fichAbiertos || []).find(x => x.id === id); if(!f) return;
  const pad = n => String(n).padStart(2, '0'), local = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ov = document.createElement('div'); ov.className = 'inact-ov'; ov.id = 'fich-cerrar-ov'; ov.style.zIndex = '10040';
  ov.innerHTML = `<div class="inact-card" style="max-width:460px;text-align:left;">
    <h3 style="margin:0 0 6px;">🔒 ${acL('Poner la salida', 'Posar la sortida')}</h3>
    <p class="subtle" style="margin:0 0 12px;">${escAttr(nombreTecnico(f.tecnico_email))} · ${acL('entrada', 'entrada')} ${new Date(f.entrada).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
    <div class="field"><label>${acL('Hora de salida', 'Hora de sortida')}</label><input type="datetime-local" id="fich-c-sal" value="${local(fichSalidaSugerida(f))}" min="${local(new Date(f.entrada))}" max="${local(new Date())}"></div>
    <div class="field"><label>${acL('Nota (opcional)', 'Nota (opcional)')}</label><input id="fich-c-nota" placeholder="${acL('Ej.: confirmado con la persona', 'Ex.: confirmat amb la persona')}"></div>
    <p class="subtle" style="font-size:12px;margin:4px 0 0;">${acL('Se anotará: «Salida puesta por la administración» con tu correo y la fecha.', 'S\'anotarà: «Sortida posada per l\'administració» amb el teu correu i la data.')}</p>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;"><button class="link-btn" onclick="document.getElementById('fich-cerrar-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button><button class="primary-btn" id="fich-c-ok">🔒 ${acL('Guardar salida', 'Desar sortida')}</button></div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#fich-c-ok').onclick = async () => {
    const v = ov.querySelector('#fich-c-sal').value; const d = v ? new Date(v) : new Date();
    if(d < new Date(f.entrada)){ alert(acL('La salida no puede ser anterior a la entrada.', 'La sortida no pot ser anterior a l\'entrada.')); return; }
    const err = await fichCerrarConNota(f, (d > new Date() ? new Date() : d).toISOString(), ov.querySelector('#fich-c-nota').value.trim());
    if(err){ alert(err); return; }
    ov.remove(); try { m3Toast('✅ ' + acL('Fichaje cerrado', 'Fitxatge tancat')); } catch(e){}
    fichAbiertosPintar();
  };
}

// ← 01-intranet.js
async function fichCerrarAdminTodas(){
  const L = window.__fichOlvidados || []; if(!L.length) return;
  if(!confirm(acL(`Se pondrá la salida a ${L.length} fichajes olvidados (a las 14:00 o 20:00 de su día, según la entrada). Después puedes corregir cualquiera. ¿Continuar?`, `Es posarà la sortida a ${L.length} fitxatges oblidats (a les 14:00 o 20:00 del seu dia, segons l'entrada). Després en pots corregir qualsevol. Continuar?`))) return;
  let ok = 0, err = null;
  for(const f of L){ const e = await fichCerrarConNota(f, fichSalidaSugerida(f).toISOString(), acL('cierre en bloque', 'tancament en bloc')); if(e) err = e; else ok++; }
  if(err) alert(err);
  try { m3Toast('✅ ' + ok + ' ' + acL('fichajes cerrados', 'fitxatges tancats')); } catch(e){}
  fichAbiertosPintar();
}

// ← 01-intranet.js
async function salaCerrarConNota(o, finIso, nota){
  const texto = '🔒 ' + acL('Cerrada por la administración', 'Tancada per l\'administració') + ' (' + (CURRENT_USER.email || '') + ', ' + new Date().toLocaleString('es-ES') + ')' + (nota ? ': ' + nota : '');
  let r = await sb.from('fichajes_sala').update({ fin: finIso, cerrado_por_email: CURRENT_USER.email, cerrado_nota: texto }).eq('id', o.id).select('id');
  if(r.error && /cerrado_/.test(r.error.message || '')) r = await sb.from('fichajes_sala').update({ fin: finIso, motivo: ((o.motivo ? o.motivo + ' · ' : '') + texto).slice(0, 500) }).eq('id', o.id).select('id');
  if(r.error) return r.error.message;
  if(!(r.data || []).length) return acL('No se ha cerrado: falta ejecutar el SQL-127 en Supabase (permiso de administración sobre las salas).', 'No s\'ha tancat: cal executar l\'SQL-127 a Supabase (permís d\'administració sobre les sales).');
  return null;
}

// ← 01-intranet.js
function salaFinSugerido(o){
  // hora de cierre propuesta: la prevista; si no, el final de ese día laborable (20:00) o ahora si es antes
  if(o.fin_previsto) return new Date(o.fin_previsto);
  const d = new Date(o.inicio); const tope = new Date(d); tope.setHours(20, 0, 0, 0);
  if(tope < d) tope.setTime(d.getTime() + 3600000);
  return tope < new Date() ? tope : new Date();
}

// ← 01-intranet.js
async function salaCerrarAdmin(id){
  const o = (window.__salasAbiertas || []).find(x => x.id === id); if(!o) return;
  const fin = salaFinSugerido(o), pad = n => String(n).padStart(2, '0');
  const local = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ov = document.createElement('div'); ov.className = 'inact-ov'; ov.id = 'sal-cerrar-ov'; ov.style.zIndex = '10040';
  ov.innerHTML = `<div class="inact-card" style="max-width:460px;text-align:left;">
    <h3 style="margin:0 0 6px;">🔒 ${acL('Cerrar la sala', 'Tancar la sala')}</h3>
    <p class="subtle" style="margin:0 0 12px;">${escAttr(nombreTecnico(o.tecnico_email))} · ${o.sala === 'reunion' ? acL('Reunión', 'Reunió') : escAttr(nombrePlaza(o.sala))}</p>
    <div class="field"><label>${acL('Hora de cierre', 'Hora de tancament')}</label><input type="datetime-local" id="sal-c-fin" value="${local(fin)}" min="${local(new Date(o.inicio))}" max="${local(new Date())}"></div>
    <div class="field"><label>${acL('Nota (opcional)', 'Nota (opcional)')}</label><input id="sal-c-nota" placeholder="${acL('Ej.: se olvidó de cerrar al irse', 'Ex.: es va oblidar de tancar en marxar')}"></div>
    <p class="subtle" style="font-size:12px;margin:4px 0 0;">${acL('Se anotará: «Cerrada por la administración» con tu correo y la fecha.', 'S\'anotarà: «Tancada per l\'administració» amb el teu correu i la data.')}</p>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;"><button class="link-btn" onclick="document.getElementById('sal-cerrar-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button><button class="primary-btn" id="sal-c-ok">🔒 ${acL('Cerrar sala', 'Tancar sala')}</button></div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#sal-c-ok').onclick = async () => {
    const v = ov.querySelector('#sal-c-fin').value; const f = v ? new Date(v) : new Date();
    if(f < new Date(o.inicio)){ alert(acL('La hora de cierre no puede ser anterior a la de entrada.', 'L\'hora de tancament no pot ser anterior a la d\'entrada.')); return; }
    const err = await salaCerrarConNota(o, (f > new Date() ? new Date() : f).toISOString(), ov.querySelector('#sal-c-nota').value.trim());
    if(err){ alert(err); return; }
    ov.remove(); try { m3Toast('✅ ' + acL('Sala cerrada', 'Sala tancada')); } catch(e){}
    salasAbiertasPintar(); try { salasDiaPintar(); } catch(e){}
  };
}

// ← 01-intranet.js
async function salaCerrarAdminTodas(){
  const L = window.__salasOlvidadas || []; if(!L.length) return;
  if(!confirm(acL(`Se cerrarán ${L.length} salas olvidadas, cada una a su hora prevista (o a las 20:00 de su día). ¿Continuar?`, `Es tancaran ${L.length} sales oblidades, cadascuna a la seva hora prevista (o a les 20:00 del seu dia). Continuar?`))) return;
  let ok = 0, err = null;
  for(const o of L){ const e = await salaCerrarConNota(o, salaFinSugerido(o).toISOString(), acL('cierre en bloque', 'tancament en bloc')); if(e) err = e; else ok++; }
  if(err) alert(err);
  try { m3Toast('✅ ' + ok + ' ' + acL('salas cerradas', 'sales tancades')); } catch(e){}
  salasAbiertasPintar(); try { salasDiaPintar(); } catch(e){}
}

// ← 01-intranet.js
async function salasDiaPintar(dia){
  if(dia) window.__salasDia = dia;
  const host = document.getElementById('salas-dia'); if(!host) return;
  const d = window.__salasDia, ini = new Date(d + 'T00:00:00'), fin = new Date(ini); fin.setDate(fin.getDate() + 1);
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const { data, error } = await sb.from('fichajes_sala').select('*').gte('inicio', ini.toISOString()).lt('inicio', fin.toISOString()).order('inicio', { ascending: true });
  if(error){ host.innerHTML = `<div class="auth-error">${escAttr(error.message)}</div>`; return; }
  await nombresEquipoAsegurar();
  const L = data || [], ahora = new Date();
  const hh = iso => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const finDe = o => o.fin ? new Date(o.fin) : new Date(Math.min(ahora, fin, new Date(new Date(o.inicio).getTime() + 10 * 3600000)));   // abierta: como mucho 10 h
  const mins = o => Math.max(0, Math.round((finDe(o) - new Date(o.inicio)) / 60000));
  const fijas = {}; (window.__staffLista || []).forEach(x => { if(x.sala_fija && x.activo !== false) fijas[x.sala_fija] = (x.nombre || x.email).split(' ')[0]; });
  const primerNombre = e => String(nombreTecnico(e) || e).split(' ')[0];
  const ocupHtml = lista => lista.map(o => `<div class="sd-oc${o.fin ? '' : ' on'}" title="${escAttr(nombreTecnico(o.tecnico_email))}"><b>${escAttr(primerNombre(o.tecnico_email))}</b> ${hh(o.inicio)}–${o.fin ? hh(o.fin) : acL('ahora', 'ara')}</div>`).join('');
  const plazaHtml = id => { const lista = L.filter(o => o.sala === id), libre = !lista.some(o => !o.fin);
    return `<div class="sd-plaza${lista.length ? ' usada' : ''}${!libre ? ' ocupada' : ''}"><div class="sd-pid">${escAttr(id)}${fijas[id] ? ` <span title="${acL('Plaza fija', 'Plaça fixa')}">🪑 ${escAttr(fijas[id])}</span>` : ''}</div>${ocupHtml(lista) || `<div class="sd-libre">${acL('libre', 'lliure')}</div>`}</div>`; };
  const reun = L.filter(o => o.sala === 'reunion');
  // resumen por persona
  const por = {}; L.forEach(o => { const k = String(o.tecnico_email).toLowerCase(); const x = por[k] = por[k] || { e: o.tecnico_email, min: 0, plazas: new Set(), reun: 0 }; x.min += mins(o); if(o.sala === 'reunion') x.reun++; else x.plazas.add(o.sala); });
  const filasRes = Object.values(por).sort((a, b) => b.min - a.min);
  const total = filasRes.reduce((t, x) => t + x.min, 0);
  const usadas = new Set(L.filter(o => o.sala !== 'reunion').map(o => o.sala)).size, totPlazas = PLAZAS_ATENCION.length;
  const dTxt = ini.toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const mover = n => { const x = new Date(ini); x.setDate(x.getDate() + n); return isoLocal(x); };
  host.innerHTML = `
    <h3 class="sd-tit">🚪 ${acL('Salas del día', 'Sales del dia')}</h3>
    <div class="sd-nav">
      <button class="sv-btn" onclick="salasDiaPintar('${mover(-1)}')">◀</button>
      <input type="date" value="${d}" max="${isoLocal()}" onchange="salasDiaPintar(this.value)" style="width:auto;margin:0;">
      <button class="sv-btn" ${d >= isoLocal() ? 'disabled' : ''} onclick="salasDiaPintar('${mover(1)}')">▶</button>
      ${d !== isoLocal() ? `<button class="link-btn" onclick="salasDiaPintar('${isoLocal()}')">${acL('Hoy', 'Avui')}</button>` : ''}
      <strong class="sd-dia">${escAttr(dTxt.charAt(0).toUpperCase() + dTxt.slice(1))}</strong>
    </div>
    <div class="sd-kpis"><div><b>${filasRes.length}</b><span>${acL('personas en sala', 'persones a sala')}</span></div><div><b>${usadas}/${totPlazas}</b><span>${acL('plazas usadas', 'places usades')}</span></div><div><b>${reun.length}</b><span>${acL('reuniones', 'reunions')}</span></div><div><b>${hrFmtMin(total)}</b><span>${acL('tiempo total en salas', 'temps total a sales')}</span></div></div>
    <div class="sd-grid">${SALAS_LOGOS.map(sl => `<div class="sd-sala"><div class="sd-st">${escAttr(nombreSala(sl))}</div><div class="sd-plazas">${sl.plazas.map(plazaHtml).join('')}</div></div>`).join('')}
      <div class="sd-sala"><div class="sd-st">👥 ${acL('Reuniones', 'Reunions')}</div><div class="sd-plazas"><div class="sd-plaza${reun.length ? ' usada' : ''}" style="flex:1;">${ocupHtml(reun) || `<div class="sd-libre">${acL('ninguna', 'cap')}</div>`}</div></div></div>
    </div>
    <h4 class="sp-h">📋 ${acL('Resumen del día', 'Resum del dia')}</h4>
    ${filasRes.length ? `<div class="imp-tabla-w"><table class="sl-t"><thead><tr><th>${acL('Persona', 'Persona')}</th><th>${acL('Plaza', 'Plaça')}</th><th class="n">${acL('Llegada', 'Arribada')}</th><th class="n">${acL('Última salida', 'Darrera sortida')}</th><th class="n">${acL('Tiempo en salas', 'Temps a sales')}</th><th class="n">${acL('Reuniones', 'Reunions')}</th></tr></thead>
      <tbody>${filasRes.map(x => { const mias = L.filter(o => String(o.tecnico_email).toLowerCase() === String(x.e).toLowerCase()), lleg = mias.map(o => o.inicio).sort()[0], abierta = mias.some(o => !o.fin), sal = mias.map(o => o.fin).filter(Boolean).sort().pop();
        return `<tr><td><strong>${escAttr(nombreTecnico(x.e))}</strong></td><td>${[...x.plazas].map(escAttr).join(', ') || '—'}</td><td class="n">${lleg ? hh(lleg) : '—'}</td><td class="n">${abierta ? `<span class="chip good">${acL('en sala', 'a sala')}</span>` : (sal ? hh(sal) : '—')}</td><td class="n"><strong>${hrFmtMin(x.min)}</strong></td><td class="n">${x.reun || '—'}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td>${acL('Total', 'Total')}</td><td></td><td></td><td></td><td class="n">${hrFmtMin(total)}</td><td class="n">${reun.length || '—'}</td></tr></tfoot></table></div>`
      : `<div class="empty-note">${acL('Nadie marcó sala este día.', 'Ningú va marcar sala aquest dia.')}</div>`}
    <div style="display:flex;justify-content:flex-end;margin-top:10px;"><button class="sv-btn" onclick="salasDiaExcel()">⬇️ ${acL('Excel de este día', 'Excel d\'aquest dia')}</button></div>`;
  window.__salasDiaDatos = L;
}

// ← 01-intranet.js
async function salasDiaExcel(){
  const L = window.__salasDiaDatos || [], hh = iso => iso ? new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
  const filas = L.map(o => [window.__salasDia, nombreTecnico(o.tecnico_email), o.sala === 'reunion' ? 'Reunión' : nombrePlaza(o.sala), hh(o.inicio), o.fin ? hh(o.fin) : 'en curso', o.fin ? Math.round((new Date(o.fin) - new Date(o.inicio)) / 60000) : '']);
  await descargarXLSX(['Día', 'Persona', 'Sala / plaza', 'Inicio', 'Fin', 'Minutos'], filas, 'salas_' + window.__salasDia + '.xlsx', 'Salas del día');
}

// ← 01-intranet.js
function salPRango(){
  const st = window.__salP, ref = st.ref ? new Date(st.ref + 'T00:00:00') : new Date(); ref.setHours(0, 0, 0, 0);
  if(st.modo === 'mes'){ const a = new Date(ref.getFullYear(), ref.getMonth(), 1), b = new Date(ref.getFullYear(), ref.getMonth() + 1, 1); return { a, b, txt: a.toLocaleDateString(TI[LANG_I].localeFecha, { month: 'long', year: 'numeric' }) }; }
  const a = new Date(ref); a.setDate(a.getDate() - ((a.getDay() + 6) % 7)); const b = new Date(a); b.setDate(b.getDate() + 7); const ult = new Date(b); ult.setDate(ult.getDate() - 1);
  const f = x => x.toLocaleDateString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short' });
  return { a, b, txt: acL('Semana del ', 'Setmana del ') + f(a) + acL(' al ', ' al ') + f(ult) + ' ' + ult.getFullYear() };
}

// ← 01-intranet.js
function salPMover(n){
  const st = window.__salP, { a } = salPRango(), x = new Date(a);
  if(st.modo === 'mes') x.setMonth(x.getMonth() + n); else x.setDate(x.getDate() + 7 * n);
  st.ref = isoLocal(x); salPPintar();
}

// ← 01-intranet.js
async function salPPintar(){
  const host = document.getElementById('sal-periodo'); if(!host) return;
  const st = window.__salP, { a, b, txt } = salPRango(), ahora = new Date();
  host.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  await nombresEquipoAsegurar();
  const r = await traerTodoPaginado((x, y) => sb.from('fichajes_sala').select('*').gte('inicio', a.toISOString()).lt('inicio', b.toISOString()).order('inicio', { ascending: true }).range(x, y));
  if(r.error){ host.innerHTML = `<div class="auth-error">${escAttr(r.error.message)}</div>`; return; }
  const L = (r.data || []).filter(o => new Date(o.inicio) <= ahora);
  const finDe = o => o.fin ? new Date(o.fin) : new Date(Math.min(ahora, new Date(o.inicio).getTime() + 10 * 3600000));
  const mins = o => Math.max(0, Math.round((finDe(o) - new Date(o.inicio)) / 60000));
  const hh = iso => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const lugar = o => o.sala === 'reunion' ? '👥 ' + acL('Reunión', 'Reunió') : nombrePlaza(o.sala);
  const por = {}; L.forEach(o => { const k = String(o.tecnico_email).toLowerCase(); const x = por[k] = por[k] || { e: o.tecnico_email, min: 0, dias: new Set(), plazas: {}, reun: 0 }; x.min += mins(o); x.dias.add(isoLocal(new Date(o.inicio))); if(o.sala === 'reunion') x.reun++; else x.plazas[o.sala] = (x.plazas[o.sala] || 0) + 1; });
  const res = Object.values(por).sort((p, q) => String(nombreTecnico(p.e)).localeCompare(String(nombreTecnico(q.e))));
  const total = res.reduce((t, x) => t + x.min, 0);
  const dias = {}; L.forEach(o => { (dias[isoLocal(new Date(o.inicio))] = dias[isoLocal(new Date(o.inicio))] || []).push(o); });
  window.__salPDatos = { L, res, txt, mins, lugar, hh };
  const diaTxt = d => { const t = new Date(d + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const futuro = b > ahora;
  host.innerHTML = `
    <div class="sp-cab">
      <div class="sp-modo" role="tablist"><button class="${st.modo === 'semana' ? 'on' : ''}" onclick="window.__salP.modo='semana';salPPintar()">${acL('Semana', 'Setmana')}</button><button class="${st.modo === 'mes' ? 'on' : ''}" onclick="window.__salP.modo='mes';salPPintar()">${acL('Mes', 'Mes')}</button></div>
      <div class="sp-nav"><button class="sv-btn" onclick="salPMover(-1)" aria-label="${acL('Anterior', 'Anterior')}">◀</button><strong>${escAttr(txt.charAt(0).toUpperCase() + txt.slice(1))}</strong><button class="sv-btn" ${futuro ? 'disabled' : ''} onclick="salPMover(1)" aria-label="${acL('Siguiente', 'Següent')}">▶</button></div>
      <button class="sv-btn pri" onclick="salPExcel()" ${L.length ? '' : 'disabled'}>⬇️ ${acL('Excel', 'Excel')}</button>
    </div>
    <div class="sd-kpis"><div><b>${L.length}</b><span>${acL('registros', 'registres')}</span></div><div><b>${res.length}</b><span>${acL('personas', 'persones')}</span></div><div><b>${Object.keys(dias).length}</b><span>${acL('días con actividad', 'dies amb activitat')}</span></div><div><b>${hrFmtMin(total)}</b><span>${acL('tiempo total en salas', 'temps total a sales')}</span></div></div>
    ${L.length ? `
    <h4 class="sp-h">👤 ${acL('Resumen por persona', 'Resum per persona')}</h4>
    <div class="imp-tabla-w"><table class="sl-t"><thead><tr><th>${acL('Persona', 'Persona')}</th><th class="n">${acL('Días', 'Dies')}</th><th class="n">${acL('Tiempo en salas', 'Temps a sales')}</th><th>${acL('Plaza más usada', 'Plaça més usada')}</th><th class="n">${acL('Reuniones', 'Reunions')}</th></tr></thead>
      <tbody>${res.map(x => { const top = Object.entries(x.plazas).sort((p, q) => q[1] - p[1])[0]; return `<tr><td><strong>${escAttr(nombreTecnico(x.e))}</strong></td><td class="n">${x.dias.size}</td><td class="n"><strong>${hrFmtMin(x.min)}</strong></td><td>${top ? escAttr(nombrePlaza(top[0])) : '—'}</td><td class="n">${x.reun || '—'}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td>${acL('Total', 'Total')}</td><td class="n"></td><td class="n">${hrFmtMin(total)}</td><td></td><td class="n">${res.reduce((t, x) => t + x.reun, 0) || '—'}</td></tr></tfoot></table></div>
    <h4 class="sp-h">📅 ${acL('Detalle día a día', 'Detall dia a dia')}</h4>
    ${Object.keys(dias).sort().reverse().map(d => `<details class="sp-dia"${st.modo === 'semana' ? ' open' : ''}><summary><span>${escAttr(diaTxt(d))}</span><span class="sp-dia-n">${dias[d].length} ${acL('registros', 'registres')} · ${hrFmtMin(dias[d].reduce((t, o) => t + mins(o), 0))}</span></summary>
      <div class="imp-tabla-w"><table class="sl-t"><thead><tr><th>${acL('Persona', 'Persona')}</th><th>${acL('Sala / plaza', 'Sala / plaça')}</th><th class="n">${acL('Entrada', 'Entrada')}</th><th class="n">${acL('Salida', 'Sortida')}</th><th class="n">${acL('Duración', 'Durada')}</th>${IS_ADMIN ? '<th></th>' : ''}</tr></thead>
      <tbody>${dias[d].map(o => `<tr><td>${escAttr(nombreTecnico(o.tecnico_email))}</td><td>${escAttr(lugar(o))}</td><td class="n">${hh(o.inicio)}</td><td class="n">${o.fin ? hh(o.fin) : `<span class="chip gold">${acL('en curso', 'en curs')}</span>`}</td><td class="n">${hrFmtMin(mins(o))}</td>${IS_ADMIN ? `<td class="n"><button class="link-btn sp-borrar" title="${acL('Borrar registro', 'Esborrar registre')}" onclick="borrarFichajeSala('${o.id}')">🗑️</button></td>` : ''}</tr>`).join('')}</tbody></table></div></details>`).join('')}`
    : `<div class="empty-note" style="padding:18px;text-align:center;">${acL('No hay registros de sala en este periodo.', 'No hi ha registres de sala en aquest període.')}</div>`}`;
}

// ← 01-intranet.js
async function salPExcel(){
  const D = window.__salPDatos; if(!D || !D.L.length) return;
  if(!window.ExcelJS){ await descargarXLSX(['Día', 'Persona', 'Sala / plaza', 'Entrada', 'Salida', 'Minutos'], D.L.map(o => [isoLocal(new Date(o.inicio)), nombreTecnico(o.tecnico_email), o.sala === 'reunion' ? 'Reunión' : nombrePlaza(o.sala), D.hh(o.inicio), o.fin ? D.hh(o.fin) : 'en curso', D.mins(o)]), 'Salas_' + isoLocal() + '.xlsx', 'Salas'); return; }
  const AZUL = 'FF1E3F66', ORO = 'FFF2BC2C', ZEBRA = 'FFF6F8FB', AZUL2 = 'FFE8EEF6', BORDE = 'FFC9D6E6';
  const fino = { style: 'thin', color: { argb: BORDE } }, caja = { top: fino, left: fino, bottom: fino, right: fino };
  const libro = new window.ExcelJS.Workbook(); libro.calcProperties = { fullCalcOnLoad: true };
  const cab = (h, fila, t) => { t.forEach((x, i) => { const c = h.getCell(fila, i + 1); c.value = x; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = caja; }); h.getRow(fila).height = 24; };
  const titulo = (h, t, n) => { h.mergeCells(1, 1, 1, n); const c = h.getCell(1, 1); c.value = t; c.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { vertical: 'middle', indent: 1 }; h.getRow(1).height = 30;
    h.mergeCells(2, 1, 2, n); h.getCell(2, 1).value = 'Generado el ' + new Date().toLocaleDateString('es-ES') + ' desde la Intranet de Logos · uso interno'; h.getCell(2, 1).font = { italic: true, size: 10, color: { argb: 'FF5D6B82' } };
    for(let k = 1; k <= n; k++) h.getCell(3, k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORO } }; h.getRow(3).height = 4; };
  const DT = libro.addWorksheet('Detalle', { views: [{ state: 'frozen', ySplit: 4 }] });
  titulo(DT, 'Registro de salas · ' + D.txt, 6); cab(DT, 4, ['Día', 'Persona', 'Sala / plaza', 'Entrada', 'Salida', 'Horas']);
  D.L.forEach((o, i) => { const e = new Date(o.inicio); const r = DT.addRow([new Date(Date.UTC(e.getFullYear(), e.getMonth(), e.getDate())), nombreTecnico(o.tecnico_email), o.sala === 'reunion' ? 'Reunión' : nombrePlaza(o.sala), D.hh(o.inicio), o.fin ? D.hh(o.fin) : 'en curso', Math.round(D.mins(o) / 60 * 100) / 100]);
    r.eachCell({ includeEmpty: true }, c => { c.border = caja; c.font = { size: 10 }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }); });
  const n = D.L.length; DT.getColumn(1).numFmt = 'dd/mm/yyyy'; DT.getColumn(6).numFmt = '0.00';
  [12, 26, 26, 9, 10, 9].forEach((w, i) => { DT.getColumn(i + 1).width = w; }); DT.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: 6 } };
  const RS = libro.addWorksheet('Resumen', { views: [{ showGridLines: false }] });
  titulo(RS, 'Salas por persona · ' + D.txt, 4); cab(RS, 5, ['Persona', 'Registros', 'Horas en salas', 'Reuniones']);
  D.res.forEach((x, k) => { const fr = 6 + k, nom = String(nombreTecnico(x.e)).replace(/"/g, '""'), reg = D.L.filter(o => String(o.tecnico_email).toLowerCase() === String(x.e).toLowerCase()).length;
    RS.getCell(fr, 1).value = nombreTecnico(x.e);
    RS.getCell(fr, 2).value = { formula: `COUNTIF(Detalle!$B$5:$B$${n + 4},"${nom}")`, result: reg };
    RS.getCell(fr, 3).value = { formula: `ROUND(SUMIF(Detalle!$B$5:$B$${n + 4},"${nom}",Detalle!$F$5:$F$${n + 4}),2)`, result: Math.round(x.min / 60 * 100) / 100 };
    RS.getCell(fr, 4).value = { formula: `COUNTIFS(Detalle!$B$5:$B$${n + 4},"${nom}",Detalle!$C$5:$C$${n + 4},"Reunión")`, result: x.reun };
    for(let c = 1; c <= 4; c++){ const cl = RS.getCell(fr, c); cl.border = caja; if(c > 1) cl.alignment = { horizontal: 'center' }; if(c === 3) cl.numFmt = '0.00'; if(k % 2) cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; } });
  const rT = 6 + D.res.length; RS.getCell(rT, 1).value = 'Total';
  [2, 3, 4].forEach(c => { const L = String.fromCharCode(64 + c); RS.getCell(rT, c).value = { formula: `SUM(${L}6:${L}${rT - 1})` }; });
  for(let c = 1; c <= 4; c++){ const cl = RS.getCell(rT, c); cl.font = { bold: true, color: { argb: AZUL } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; cl.border = { top: { style: 'medium', color: { argb: AZUL } } }; if(c > 1) cl.alignment = { horizontal: 'center' }; if(c === 3) cl.numFmt = '0.00'; }
  RS.columns = [{ width: 30 }, { width: 12 }, { width: 15 }, { width: 12 }];
  libro._worksheets.filter(Boolean).forEach(w => { w.orderNo = w.name === 'Resumen' ? 0 : 1; });
  const buf = await libro.xlsx.writeBuffer();
  const { a } = salPRango();
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Salas_' + (window.__salP.modo === 'mes' ? isoLocal(a).slice(0, 7) : 'semana_' + isoLocal(a)) + '.xlsx');
}

// ← 01-intranet.js
function salasListadoCompleto(det){
  if(!det.open || det.dataset.cargado) return;
  det.dataset.cargado = '1';
  document.getElementById('admin-salas-lista').innerHTML = renderFilasSalas(__adminSalasTodos);
}

// ← 01-intranet.js
function renderFilasSalas(lista){
  const esCA = LANG_I === 'ca';
  const horaFmt = iso => new Date(iso).toLocaleTimeString(esCA?'ca-ES':'es-ES', { hour:'2-digit', minute:'2-digit' });
  const fechaFmt = iso => new Date(iso).toLocaleDateString(esCA?'ca-ES':'es-ES', { weekday:'short', day:'numeric', month:'short' });
  const duracionFmt = (ini, fin) => {
    const min = Math.round((new Date(fin) - new Date(ini)) / 60000);
    return `${Math.floor(min/60)}h ${min%60}min`;
  };
  return lista.length
    ? lista.map(f => `
        <div class="panel-stat-row">
          <span>${nombreTecnico(f.tecnico_email)} · ${f.sala === 'reunion' ? (esCA?'📅 Reunió':'📅 Reunión') : '🚪 ' + nombrePlaza(f.sala)}${f.inicio > new Date().toISOString() ? ` <span class="chip" style="background:#2E5A8F;color:#fff;">${esCA?'reserva':'reserva'}</span>` : ''} · ${fechaFmt(f.inicio)}</span>
          <span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
            ${horaFmt(f.inicio)}
            ${f.fin ? `– ${horaFmt(f.fin)} (${duracionFmt(f.inicio, f.fin)})` : `<span class="chip gold">${LANG_I==='ca'?'En curs':'En curso'}</span>`}
            ${(f.cerrado_por_email || /Cerrada por la administración|Tancada per l'administració/.test(f.motivo || '')) ? `<span class="chip" title="${escAttr(f.cerrado_nota || f.motivo || '')}" style="background:#FFF1D6;color:#7A4A00;">🔒 ${esCA ? 'tancada per admin' : 'cerrada por admin'}</span>` : ''}
            <button class="link-btn" style="font-size:11px;color:var(--alert);" onclick="borrarFichajeSala('${f.id}')">${esCA?'Esborrar':'Borrar'}</button>
          </span>
        </div>`).join('')
    : `<div class="empty-note">—</div>`;
}

// ← 01-intranet.js
async function borrarFichajeSala(id){
  const esCA = LANG_I === 'ca';
  if(!confirm(esCA ? 'Segur que vols esborrar aquest registre?' : '¿Seguro que quieres borrar este registro?')) return;
  const { error } = await sb.from('fichajes_sala').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  __adminSalasTodos = __adminSalasTodos.filter(f => f.id !== id);
  { const l = document.getElementById('admin-salas-lista'); if(l) l.innerHTML = renderFilasSalas(__adminSalasTodos); }
  if(document.getElementById('sal-periodo')) salPPintar();
  if(document.getElementById('salas-dia')) salasDiaPintar();
}

// ← 01-intranet.js
async function cargarMasSalas(){
  const { data, count } = await sb.from('fichajes_sala').select('*', { count: 'exact' }).order('inicio', { ascending:false }).range(__adminSalasOffset, __adminSalasOffset + ADMIN_PAGE_SIZE - 1);
  __adminSalasTodos = __adminSalasTodos.concat(data || []);
  __adminSalasOffset = __adminSalasTodos.length;
  document.getElementById('admin-salas-lista').innerHTML = renderFilasSalas(__adminSalasTodos);
  document.getElementById('admin-salas-cargar-mas-wrap').innerHTML = (count || 0) > __adminSalasTodos.length
    ? `<button class="link-btn" onclick="cargarMasSalas()">${TI[LANG_I].cargarTexto} ${Math.min(ADMIN_PAGE_SIZE, count - __adminSalasTodos.length)} ${TI[LANG_I].masDeTexto} ${count} ${TI[LANG_I].enTotalTexto}</button>`
    : '';
}

// ← 01-intranet.js
async function borrarTraductorHistorial(id){
  const esCA = LANG_I === 'ca';
  if(!confirm(esCA ? 'Segur que vols esborrar aquest registre?' : '¿Seguro que quieres borrar este registro?')) return;
  const { error } = await sb.from('traductor_historial').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  __adminTraductorTodos = __adminTraductorTodos.filter(f => f.id !== id);
  document.getElementById('admin-traductor-lista').innerHTML = renderFilasTraductor(__adminTraductorTodos);
}

// ← 01-intranet.js
async function cargarMasTraductor(){
  const { data, count } = await sb.from('traductor_historial').select('*', { count: 'exact' }).order('creado_en', { ascending:false }).range(__adminTraductorOffset, __adminTraductorOffset + ADMIN_PAGE_SIZE - 1);
  __adminTraductorTodos = __adminTraductorTodos.concat(data || []);
  __adminTraductorOffset = __adminTraductorTodos.length;
  document.getElementById('admin-traductor-lista').innerHTML = renderFilasTraductor(__adminTraductorTodos);
  document.getElementById('admin-traductor-cargar-mas-wrap').innerHTML = (count || 0) > __adminTraductorTodos.length
    ? `<button class="link-btn" onclick="cargarMasTraductor()">${TI[LANG_I].cargarTexto} ${Math.min(ADMIN_PAGE_SIZE, count - __adminTraductorTodos.length)} ${TI[LANG_I].masDeTexto} ${count} ${TI[LANG_I].enTotalTexto}</button>`
    : '';
}

// ← 01-intranet.js
async function construirXLSXBuffer(cabecera, filas, nombreHoja){
  ({ cabecera, filas } = expQuitarVacias(cabecera, filas));
  const ExcelJS = window.ExcelJS;
  const libro = new ExcelJS.Workbook();
  libro.creator = 'Logos Intranet'; libro.created = new Date();
  const hoja = libro.addWorksheet(String(nombreHoja || 'Datos').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
  const anchos = expAnchos(cabecera, filas, 10, 48);
  hoja.columns = cabecera.map((c, i) => ({ header: String(c), key: 'c' + i, width: anchos[i] }));
  filas.forEach(f => hoja.addRow(cabecera.map((_, i) => expTexto(f[i]))));
  const borde = { style: 'thin', color: { argb: 'FF' + EXP_BORDE } };
  const cab = hoja.getRow(1);
  cab.height = 26;
  cab.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + EXP_VIOLETA } };
    c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    c.border = { top: borde, left: borde, bottom: borde, right: borde };
  });
  hoja.eachRow((fila, n) => {
    if(n === 1) return;
    fila.eachCell({ includeEmpty: true }, c => {
      c.alignment = { vertical: 'top', wrapText: true };
      c.border = { top: borde, left: borde, bottom: borde, right: borde };
      if(n % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + EXP_ZEBRA } };
    });
  });
  hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cabecera.length } };
  hoja.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  return await libro.xlsx.writeBuffer();
}

// ← 01-intranet.js
function expDescargarBlob(blob, nombre){
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url; enlace.download = nombre;
  document.body.appendChild(enlace); enlace.click(); document.body.removeChild(enlace);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ← 01-intranet.js
async function descargarXLSX(cabecera, filas, nombreArchivo, nombreHoja){
  try {
    if(window.ExcelJS){
      const buf = await construirXLSXBuffer(cabecera, filas, nombreHoja);
      expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombreArchivo);
      return;
    }
  } catch(e){ console.warn('Excel con estilo no disponible, se usa el sencillo', e); }
  // Respaldo (sin colores) si no ha cargado la librería de estilos
  ({ cabecera, filas } = expQuitarVacias(cabecera, filas));
  const hoja = XLSX.utils.aoa_to_sheet([cabecera, ...filas]);
  hoja['!cols'] = expAnchos(cabecera, filas, 10, 48).map(w => ({ wch: w }));
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, nombreHoja);
  const buf = XLSX.write(libro, { bookType: 'xlsx', type: 'array' });
  expDescargarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombreArchivo);
}

// ← 01-intranet.js
async function exportarFichajesExcel(){
  const { data } = await sb.from('fichajes').select('*').order('entrada', { ascending:false });
  const cabecera = ['Técnico','Entrada','Cómo (entrada)','Salida','Cómo (salida)','Duración (min)','Cerrado automático','Nota'];
  const of = window.__configOficina || await fichConfig();
  const como = (f, p) => { const m = f[p + '_modo']; if(m === 'puesto') return 'Ordenador de la oficina: ' + (f[p + '_puesto'] || ''); if(m === 'sala') return 'En la oficina: ' + (f[p + '_puesto'] || 'sala'); if(m === 'oficina') return 'En la oficina'; if(m === 'fuera') return 'Fuera: ' + (f[p + '_motivo'] || ''); if(m === 'sin_ubicacion' || f[p + '_lat'] == null) return 'Sin ubicación';
    return of && of.lat != null ? calcularDistanciaMetros(f[p + '_lat'], f[p + '_lng'], of.lat, of.lng) + ' m de la oficina' : 'Con ubicación'; };
  const filas = (data||[]).map(f => [
    nombreTecnico(f.tecnico_email), new Date(f.entrada).toLocaleString('es-ES'), como(f, 'entrada'),
    f.salida ? new Date(f.salida).toLocaleString('es-ES') : 'En curso', f.salida ? como(f, 'salida') : '',
    f.salida ? Math.round((new Date(f.salida)-new Date(f.entrada))/60000) : '',
    f.cerrado_automaticamente ? 'Sí' : 'No', f.nota || ''
  ]);
  descargarXLSX(cabecera, filas, 'Fichajes-personal.xlsx', 'Fichajes');
}

// ← 01-intranet.js
async function exportarFichajesPDF(){
  const { data } = await sb.from('fichajes').select('*').order('entrada', { ascending:false });
  const cabecera = ['Técnico','Entrada','Salida','Duración','Cerrado automático'];
  const filas = (data||[]).map(f => [
    nombreTecnico(f.tecnico_email), new Date(f.entrada).toLocaleString('es-ES'),
    f.salida ? new Date(f.salida).toLocaleString('es-ES') : 'En curso',
    f.salida ? `${Math.floor(Math.round((new Date(f.salida)-new Date(f.entrada))/60000)/60)}h ${Math.round((new Date(f.salida)-new Date(f.entrada))/60000)%60}min` : '',
    f.cerrado_automaticamente ? '⚠️ Sí' : ''
  ]);
  descargarPDFTabla('Fichajes de personal — Logos Intranet', cabecera, filas, 'Fichajes-personal.pdf');
}

// ← 01-intranet.js
async function exportarFichajesSalaExcel(){
  const { data } = await sb.from('fichajes_sala').select('*').order('inicio', { ascending:false });
  const cabecera = ['Técnico','Sala/Plaza','Motivo','Inicio','Fin','Duración (min)'];
  const filas = (data||[]).map(f => [
    nombreTecnico(f.tecnico_email), f.sala === 'reunion' ? 'Reunión' : nombrePlaza(f.sala), f.motivo || '',
    new Date(f.inicio).toLocaleString('es-ES'), f.fin ? new Date(f.fin).toLocaleString('es-ES') : 'En curso',
    f.fin ? Math.round((new Date(f.fin)-new Date(f.inicio))/60000) : ''
  ]);
  descargarXLSX(cabecera, filas, 'Salas-y-reuniones.xlsx', 'Salas');
}

// ← 01-intranet.js
async function exportarFichajesSalaPDF(){
  const { data } = await sb.from('fichajes_sala').select('*').order('inicio', { ascending:false });
  const cabecera = ['Técnico','Sala/Plaza','Motivo','Inicio','Fin'];
  const filas = (data||[]).map(f => [
    nombreTecnico(f.tecnico_email), f.sala === 'reunion' ? 'Reunión' : nombrePlaza(f.sala), f.motivo || '',
    new Date(f.inicio).toLocaleString('es-ES'), f.fin ? new Date(f.fin).toLocaleString('es-ES') : 'En curso'
  ]);
  descargarPDFTabla('Salas y reuniones — Logos Intranet', cabecera, filas, 'Salas-y-reuniones.pdf');
}

// ← 01-intranet.js
async function exportarTraductorExcel(){
  const { data } = await sb.from('traductor_historial').select('*').order('creado_en', { ascending:false });
  const cabecera = ['Técnico','Persona usuaria','Idioma técnico','Idioma persona','Fecha y hora'];
  const filas = (data||[]).map(f => [
    nombreTecnico(f.tecnico_email), f.nombre_persona || '', f.idioma_tecnico, f.idioma_persona, new Date(f.creado_en).toLocaleString('es-ES')
  ]);
  descargarXLSX(cabecera, filas, 'Traductor-historial.xlsx', 'Traductor');
}

// ← 01-intranet.js
async function exportarTraductorPDF(){
  const { data } = await sb.from('traductor_historial').select('*').order('creado_en', { ascending:false });
  const cabecera = ['Técnico','Persona usuaria','Idioma técnico','Idioma persona','Fecha y hora'];
  const filas = (data||[]).map(f => [
    nombreTecnico(f.tecnico_email), f.nombre_persona || '', f.idioma_tecnico, f.idioma_persona, new Date(f.creado_en).toLocaleString('es-ES')
  ]);
  descargarPDFTabla('Traductor en directo — historial — Logos Intranet', cabecera, filas, 'Traductor-historial.pdf');
}

// ← 01-intranet.js
async function fichValidarIds(ids){
  const quien = (CURRENT_USER_NOMBRE || CURRENT_USER.email) + ' · ' + new Date().toLocaleDateString('es-ES');
  let fallo = null;
  for(const id of ids){
    const f = (__adminFichajesTodos || []).find(x => String(x.id) === String(id)); if(!f) continue;
    const tramos = (window.__fichPorValidar || (() => []))(f); if(!tramos.length) continue;
    const upd = {}; tramos.forEach(p => { upd[p + '_modo'] = 'validado'; upd[p + '_puesto'] = quien; });
    const { error } = await sb.from('fichajes').update(upd).eq('id', id);
    if(error){ fallo = error; break; }
    Object.assign(f, upd);
  }
  if(fallo){ alert(/_modo|_puesto|schema cache|column/i.test(fallo.message || '') ? acL('Para validar fichajes falta ejecutar el SQL 77 en Supabase.', 'Per validar fitxatges cal executar l\'SQL 77 a Supabase.') : fallo.message); }
  fichRepintar();
}

// ← 01-intranet.js
function fichValidar(id){
  if(!confirm(acL('¿Confirmas que esta persona estaba en la oficina? El fichaje saldrá en verde como «validado» (queda apuntado quién lo valida).', 'Confirmes que aquesta persona era a l\'oficina? El fitxatge sortirà en verd com a «validat» (queda apuntat qui el valida).'))) return;
  fichValidarIds([id]);
}

// ← 01-intranet.js
function fichValidarVarios(){
  const fl = window.__fichFiltro || {}, pv = window.__fichPorValidar || (() => []);
  const ids = (__adminFichajesTodos || []).filter(f => (!fl.persona || f.tecnico_email === fl.persona) && pv(f).length).map(f => f.id);
  if(!ids.length) return;
  if(!confirm(acL(`¿Validar ${ids.length} fichajes como «en la oficina»? Revisa antes la lista (puedes elegir una sola persona arriba).`, `Validar ${ids.length} fitxatges com a «a l'oficina»? Revisa abans la llista (pots triar una sola persona a dalt).`))) return;
  fichValidarIds(ids);
}

// ← 01-intranet.js
function fichRepintar(){ const el = document.getElementById('admin-fichajes-lista'); if(el) el.innerHTML = renderFilasFichajes(__adminFichajesTodos); const rh = document.getElementById('rh-fichajes-lista'); if(rh) rh.innerHTML = renderFilasFichajes(window.__rhFich || [], true); }

// ← 01-intranet.js
async function fichAjustesPintar(){
  const host = document.getElementById('fich-ajustes'); if(!host) return;
  // v231: el fichaje sigue sencillo; aquí solo el radio de la oficina y los ordenadores de la oficina
  const ca = LANG_I === 'ca', L = (es, cc) => ca ? cc : es;
  const cfg = window.__configOficina || {};
  const sqlOk = 'radio_metros' in cfg;
  let puestos = [], puestosOk = true;
  try { const r = await sb.from('puestos_oficina').select('*').order('creado_en', { ascending: true }); if(r.error) puestosOk = false; else puestos = r.data || []; } catch(e){ puestosOk = false; }
  const tk = puestoToken(), este = puestos.find(p => p.token === tk && p.activo !== false);
  if(!sqlOk || !puestosOk){ host.innerHTML = `<div class="info-box info-box-gold" style="margin-top:12px;">${L('Para el fichaje preciso (radio, fichar fuera con motivo y ordenadores de la oficina) falta ejecutar el SQL 77 en Supabase.', 'Per al fitxatge precís (radi, fitxar fora amb motiu i ordinadors de l\'oficina) cal executar l\'SQL 77 a Supabase.')}</div>`; return; }
  host.innerHTML = `
    <div class="fich-aj">
      <h4>⚙️ ${L('Normas del fichaje', 'Normes del fitxatge')}</h4>
      <label>${L('Se ficha «en la oficina» a menos de', 'Es fitxa «a l\'oficina» a menys de')} <input type="number" id="fich-radio" min="30" max="1000" step="10" value="${cfg.radio_metros || 100}" style="width:90px;"> m</label>
      
      <button class="primary-btn" style="width:auto;margin:6px 0 0;" onclick="fichAjustesGuardar()">💾 ${L('Guardar normas', 'Desar normes')}</button>
      <p class="subtle" style="font-size:12px;margin:8px 0 0;">${cfg.precision_m != null ? L(`El punto de la oficina se guardó con una precisión de ± ${cfg.precision_m} m.`, `El punt de l'oficina es va desar amb una precisió de ± ${cfg.precision_m} m.`) + ' ' : ''}${L('Para que salga bien, guárdalo desde el MÓVIL dentro de la oficina (no desde un ordenador).', 'Perquè surti bé, desa\'l des del MÒBIL dins de l\'oficina (no des d\'un ordinador).')}</p>
    </div>
    <div class="fich-aj">
      <h4>💻 ${L('Ordenadores de la oficina', 'Ordinadors de l\'oficina')}</h4>
      <p class="subtle" style="font-size:12.5px;margin:0 0 8px;">${L('Los ordenadores fijos no tienen GPS y su ubicación sale a cientos de metros (por eso salen fichajes a 592 m o sin ubicación). Desde un ordenador marcado aquí se ficha siempre «en la oficina». Márcalo desde ESE ordenador.', 'Els ordinadors fixos no tenen GPS i la seva ubicació surt a centenars de metres (per això surten fitxatges a 592 m o sense ubicació). Des d\'un ordinador marcat aquí es fitxa «a l\'oficina» sense demanar la ubicació. Marca\'l des d\'AQUELL ordinador.')}</p>
      ${puestos.length ? puestos.map(p => `<div class="panel-stat-row"><span>${p.activo === false ? '⏸️' : '💻'} <strong>${escAttr(p.nombre)}</strong>${p.token === tk ? ` <span class="chip good">${L('este ordenador', 'aquest ordinador')}</span>` : ''}<br><small class="subtle" style="margin:0;">${L('alta', 'alta')}: ${new Date(p.creado_en).toLocaleDateString(TI[LANG_I].localeFecha)}${p.creado_por_email ? ' · ' + escAttr(nombreTecnico(p.creado_por_email)) : ''}</small></span>
        <span><button class="link-btn" style="font-size:12px;" onclick="puestoActivar(${p.id}, ${p.activo === false})">${p.activo === false ? L('Activar', 'Activar') : L('Pausar', 'Pausar')}</button> <button class="link-btn" style="font-size:12px;color:var(--alert);" onclick="puestoBorrar(${p.id})">${L('Quitar', 'Treure')}</button></span></div>`).join('') : `<div class="empty-note">${L('Todavía no hay ningún ordenador marcado.', 'Encara no hi ha cap ordinador marcat.')}</div>`}
      ${este ? `<p style="margin:10px 0 0;font-size:13px;">✅ ${L('Este ordenador ya es de la oficina', 'Aquest ordinador ja és de l\'oficina')}: <strong>${escAttr(este.nombre)}</strong></p>`
        : `<button class="primary-btn" style="width:auto;margin:10px 0 0;" onclick="puestoMarcarEste()">💻 ${L('Marcar ESTE ordenador como de la oficina', 'Marcar AQUEST ordinador com a de l\'oficina')}</button>`}
    </div>
    <div class="fich-aj" id="fich-red-aj">${await fichRedAjustesHtml()}</div>`;
}
// v356 · Fichar (y entrar) solo desde la red de la oficina (SQL-146). Lo comprueba la base de datos.
async function fichRedAjustesHtml(){
  const L = (es, cc) => LANG_I === 'ca' ? cc : es, cfg = window.__configOficina || {};
  const { data: st, error } = await sb.rpc('logos_red_estado');
  if(error || !('redes_oficina' in cfg)) return `<h4>🔒 ${L('Solo desde la red de la oficina', 'Només des de la xarxa de l\'oficina')}</h4><div class="info-box info-box-gold">${L('Para poder activarlo falta ejecutar el SQL-146 en Supabase.', 'Per poder-ho activar cal executar l\'SQL-146 a Supabase.')}</div>`;
  const redes = cfg.redes_oficina || [], yaEsta = st.red && redes.includes(st.red);
  return `<h4>🔒 ${L('Solo desde la red de la oficina', 'Només des de la xarxa de l\'oficina')}</h4>
    <p class="subtle" style="font-size:12.5px;margin:0 0 8px;">${L('La base de datos mira desde qué conexión a internet llega el fichaje. Fuera de la red de la oficina (datos del móvil, casa, otra ciudad) no deja fichar, aunque se use un móvil en «versión ordenador» o un portátil. No afecta a administración, RR. HH., Soporte ni a quien tenga «📱 Móvil» en Equipo.', 'La base de dades mira des de quina connexió a internet arriba el fitxatge. Fora de la xarxa de l\'oficina (dades del mòbil, casa, una altra ciutat) no deixa fitxar, encara que es faci servir un mòbil en «versió ordinador» o un portàtil. No afecta l\'administració, RR. HH., Suport ni qui tingui «📱 Mòbil» a Equip.')}</p>
    <div class="panel-stat-row"><span>🌐 ${L('Conexión desde la que estás ahora', 'Connexió des de la qual ets ara')}: <strong>${escAttr(st.red || L('no se sabe', 'no se sap'))}</strong></span><span>${st.red ? (yaEsta ? `<span class="chip good">${L('es de la oficina', 'és de l\'oficina')}</span>` : `<button class="link-btn" onclick="fichRedAnadir()">➕ ${L('Es de la oficina', 'És de l\'oficina')}</button>`) : ''}</span></div>
    ${redes.length ? redes.map(r => `<div class="panel-stat-row"><span>🏢 ${escAttr(r)}</span><span><button class="link-btn" style="font-size:12px;color:var(--alert);" onclick="fichRedQuitar('${escAttr(r)}')">${L('Quitar', 'Treure')}</button></span></div>`).join('') : `<p class="subtle" style="font-size:12.5px;">${L('Todavía no hay ninguna red guardada. Hazlo desde un ordenador conectado al wifi o al cable de la oficina.', 'Encara no hi ha cap xarxa desada. Fes-ho des d\'un ordinador connectat al wifi o al cable de l\'oficina.')}</p>`}
    <label style="display:flex;gap:8px;align-items:center;margin-top:10px;"><input type="checkbox" id="fich-solo-red" style="width:auto;" ${cfg.fichar_solo_red ? 'checked' : ''} ${redes.length ? '' : 'disabled'}> ${L('Solo se puede FICHAR desde la red de la oficina', 'Només es pot FITXAR des de la xarxa de l\'oficina')}</label>
    <label style="display:flex;gap:8px;align-items:center;"><input type="checkbox" id="entrar-solo-red" style="width:auto;" ${cfg.entrar_solo_red ? 'checked' : ''} ${redes.length ? '' : 'disabled'}> ${L('Y solo se puede ENTRAR en la Intranet desde la red de la oficina', 'I només es pot ENTRAR a la Intranet des de la xarxa de l\'oficina')}</label>
    <button class="primary-btn" style="width:auto;margin:8px 0 0;" onclick="fichRedGuardar()">💾 ${L('Guardar', 'Desar')}</button>
    <p class="subtle" style="font-size:12px;margin:8px 0 0;">⚠️ ${L('Si la compañía de internet cambia la dirección de la oficina (pasa a veces tras un corte), nadie podrá fichar hasta que añadas la nueva aquí. Si tenéis dos conexiones (wifi y cable, o dos locales), añadid las dos.', 'Si la companyia d\'internet canvia l\'adreça de l\'oficina (passa de vegades després d\'un tall), ningú no podrà fitxar fins que hi afegeixis la nova. Si teniu dues connexions (wifi i cable, o dos locals), afegiu-les totes dues.')}</p>`;
}
async function fichRedRepintar(){ window.__configOficina = null; await fichConfig(); const h = document.getElementById('fich-red-aj'); if(h) h.innerHTML = await fichRedAjustesHtml(); }
async function fichRedAnadir(){
  if(!confirm(acL('¿Seguro que ahora estás conectado/a a la red de la OFICINA (no a los datos del móvil ni a casa)?', 'Segur que ara estàs connectat/ada a la xarxa de l\'OFICINA (no a les dades del mòbil ni a casa)?'))) return;
  const { error } = await sb.rpc('logos_red_anadir_actual'); if(error){ alert(error.message); return; } await fichRedRepintar();
}
async function fichRedQuitar(r){ if(!confirm(acL('¿Quitar esta red?', 'Treure aquesta xarxa?'))) return; const { error } = await sb.rpc('logos_red_quitar', { p_red: r }); if(error){ alert(error.message); return; } await fichRedRepintar(); }
async function fichRedGuardar(){
  const f = document.getElementById('fich-solo-red'), e = document.getElementById('entrar-solo-red');
  const { error } = await sb.from('configuracion_oficina').update({ fichar_solo_red: !!(f && f.checked), entrar_solo_red: !!(e && e.checked) }).eq('id', 1);
  if(error){ alert(error.message); return; }
  alert(acL('Guardado.', 'Desat.')); await fichRedRepintar();
}

// ← 01-intranet.js
async function fichAjustesGuardar(){
  const L = (es, cc) => LANG_I === 'ca' ? cc : es;
  const radio = Math.max(30, Math.min(1000, parseInt(document.getElementById('fich-radio').value, 10) || 100));
  const ff = document.getElementById('fich-fuera'), fuera = ff ? ff.checked : true;
  const { error } = await sb.from('configuracion_oficina').update({ radio_metros: radio, permitir_fuera: fuera }).eq('id', 1);
  if(error){ alert(error.message); return; }
  window.__configOficina = Object.assign(window.__configOficina || {}, { radio_metros: radio, permitir_fuera: fuera });
  alert(L('Normas guardadas.', 'Normes desades.')); fichRepintar();
}

// ← 01-intranet.js
async function puestoMarcarEste(){
  const L = (es, cc) => LANG_I === 'ca' ? cc : es;
  const nombre = prompt(L('Nombre de este ordenador (por ejemplo: Recepción, Sala 2 · PC 1):', 'Nom d\'aquest ordinador (per exemple: Recepció, Sala 2 · PC 1):'), '');
  if(nombre === null || !nombre.trim()) return;
  const tk = (crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2))) + '-' + Math.random().toString(36).slice(2, 8);
  const { error } = await sb.from('puestos_oficina').insert({ token: tk, nombre: nombre.trim().slice(0, 60), creado_por_email: CURRENT_USER.email });
  if(error){ alert(error.message); return; }
  try { localStorage.setItem('logos_puesto_oficina', tk); } catch(e){ alert(L('Este navegador no deja guardar datos: no se puede marcar.', 'Aquest navegador no deixa desar dades: no es pot marcar.')); return; }
  alert(L('✅ Listo. Desde este ordenador (y este navegador) se fichará «en la oficina». Si se borran los datos del navegador, habrá que marcarlo otra vez.', '✅ Fet. Des d\'aquest ordinador (i aquest navegador) es fitxarà «a l\'oficina». Si s\'esborren les dades del navegador, caldrà marcar-lo una altra vegada.'));
  fichAjustesPintar();
}

// ← 01-intranet.js
async function puestoActivar(id, activar){ const { error } = await sb.from('puestos_oficina').update({ activo: !!activar }).eq('id', id); if(error){ alert(error.message); return; } fichAjustesPintar(); }

// ← 01-intranet.js
async function puestoBorrar(id){
  if(!confirm(acL('¿Quitar este ordenador de la lista? Desde él ya no se fichará «en la oficina».', 'Treure aquest ordinador de la llista? Des d\'aquest ja no es fitxarà «a l\'oficina».'))) return;
  const { error } = await sb.from('puestos_oficina').delete().eq('id', id); if(error){ alert(error.message); return; } fichAjustesPintar();
}

// ← 01-intranet.js
const FICH_CORR_MOTIVOS = [['transporte', 'Retraso por el transporte', 'Retard pel transport'], ['olvido', 'Se olvidó de fichar', 'Es va oblidar de fitxar'], ['sistema', 'Fallo de la intranet o del ordenador', 'Error de la intranet o de l\'ordinador'], ['fuera', 'Trabajo fuera de la oficina (visita, formación…)', 'Feina fora de l\'oficina (visita, formació…)'], ['medico', 'Cita médica o permiso', 'Visita mèdica o permís'], ['otro', 'Otro motivo', 'Un altre motiu']];

// ← 01-intranet.js
const fichHHMM = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');

// ← 01-intranet.js
function fichEditorAbrir(id){
  const f = id ? (__adminFichajesTodos || []).concat(window.__rhFich || []).find(x => String(x.id) === String(id)) : null;
  if(id && !f) return;
  const ent = f ? new Date(f.entrada) : new Date(), sal = f && f.salida ? new Date(f.salida) : null;
  const emails = [...new Set(Object.keys(__mapaNombresTecnicos || {}).concat((__adminFichajesTodos || []).map(x => x.tecnico_email)))].filter(Boolean).sort((a, b) => nombreTecnico(a).localeCompare(nombreTecnico(b)));
  const ov = document.createElement('div'); ov.className = 'inact-ov'; ov.id = 'fich-ed-ov';
  ov.innerHTML = `<div class="inact-card" style="max-width:460px;text-align:left;">
    <h3 style="margin:0 0 4px;">${f ? '✏️ ' + acL('Corregir o justificar el fichaje', 'Corregir o justificar el fitxatge') : '➕ ' + acL('Añadir un fichaje', 'Afegir un fitxatge')}</h3>
    <p class="subtle" style="font-size:12.5px;margin:0 0 12px;">${f ? escAttr(nombreTecnico(f.tecnico_email)) + ' · ' + ent.toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + acL('ahora:', 'ara:') + ' ' + fichHHMM(ent) + ' → ' + (sal ? fichHHMM(sal) : acL('sin salida', 'sense sortida')) : acL('Para cuando alguien no pudo fichar (olvido, fallo, trabajo fuera…).', 'Per quan algú no va poder fitxar (oblit, error, feina fora…).')}</p>
    ${f ? '' : `<label class="subtle" style="font-size:12.5px;font-weight:700;margin:0;">${acL('Persona', 'Persona')}</label><select id="fe-persona" style="margin:2px 0 8px;">${emails.map(e => `<option value="${escAttr(e)}">${escAttr(nombreTecnico(e))}</option>`).join('')}</select>
      <label class="subtle" style="font-size:12.5px;font-weight:700;margin:0;">${acL('Día', 'Dia')}</label><input type="date" id="fe-dia" value="${isoLocal(ent)}" max="${isoLocal()}" style="margin:2px 0 8px;">`}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <label class="subtle" style="font-size:12.5px;font-weight:700;margin:0;">${acL('Entrada', 'Entrada')}<input type="time" id="fe-ent" value="${f ? fichHHMM(ent) : '09:00'}" style="margin-top:2px;"></label>
      <label class="subtle" style="font-size:12.5px;font-weight:700;margin:0;">${acL('Salida', 'Sortida')}<input type="time" id="fe-sal" value="${sal ? fichHHMM(sal) : (f ? '' : '14:00')}" style="margin-top:2px;"></label>
    </div>
    ${f ? `<label class="subtle" style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin:8px 0 0;"><input type="checkbox" id="fe-solo" style="width:auto;margin:0;" onchange="document.getElementById('fe-ent').disabled=this.checked;document.getElementById('fe-sal').disabled=this.checked;"> ${acL('Solo justificar (dejar las horas como están)', 'Només justificar (deixar les hores com estan)')}</label>` : ''}
    <label class="subtle" style="font-size:12.5px;font-weight:700;margin:10px 0 0;display:block;">${acL('Motivo', 'Motiu')}</label>
    <select id="fe-motivo" style="margin:2px 0 6px;">${FICH_CORR_MOTIVOS.map(m => `<option value="${m[0]}">${acL(m[1], m[2])}</option>`).join('')}</select>
    <input type="text" id="fe-det" maxlength="200" placeholder="${acL('Detalle (opcional): p. ej. «el tren llegó con 30 min de retraso»', 'Detall (opcional): p. ex. «el tren va arribar amb 30 min de retard»')}">
    <p class="subtle" style="font-size:11.5px;margin:8px 0 0;">${acL('Queda apuntado quién lo cambia, cuándo, por qué y las horas de antes. El fichaje sale como «validado».', 'Queda apuntat qui ho canvia, quan, per què i les hores d\'abans. El fitxatge surt com a «validat».')}</p>
    <div class="sv-btns" style="margin-top:12px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="fichEditorGuardar(${f ? `'${f.id}'` : 'null'})">💾 ${acL('Guardar', 'Desar')}</button><button class="link-btn" onclick="document.getElementById('fich-ed-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div>
  </div>`;
  document.body.appendChild(ov);
}

// ← 01-intranet.js
async function fichEditorGuardar(id){
  const v = k => ((document.getElementById(k) || {}).value || '').trim();
  const f = id ? (__adminFichajesTodos || []).concat(window.__rhFich || []).find(x => String(x.id) === String(id)) : null;
  const solo = !!(document.getElementById('fe-solo') || {}).checked;
  const mot = FICH_CORR_MOTIVOS.find(m => m[0] === v('fe-motivo')) || FICH_CORR_MOTIVOS[5];
  const motivoTxt = mot[1] + (v('fe-det') ? ': ' + v('fe-det') : '');
  if(mot[0] === 'otro' && !v('fe-det')){ alert(acL('Escribe el motivo en el detalle.', 'Escriu el motiu al detall.')); return; }
  const base = f ? new Date(f.entrada) : new Date((v('fe-dia') || isoLocal()) + 'T00:00:00');
  const aFecha = hhmm => { if(!/^\d{1,2}:\d{2}$/.test(hhmm)) return null; const d = new Date(base); const [h, m] = hhmm.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };
  const quien = (CURRENT_USER_NOMBRE || CURRENT_USER.email) + ' · ' + new Date().toLocaleDateString('es-ES');
  let upd;
  if(solo && f){
    upd = { nota: [f.nota, `✅ Justificado por ${quien}: ${motivoTxt}.`].filter(Boolean).join(' · ').slice(0, 1000), entrada_modo: 'validado', entrada_puesto: quien };
    if(f.salida) Object.assign(upd, { salida_modo: 'validado', salida_puesto: quien });
  } else {
    const e = aFecha(v('fe-ent')), s = v('fe-sal') ? aFecha(v('fe-sal')) : null;
    if(!e){ alert(acL('Pon la hora de entrada (HH:MM).', 'Posa l\'hora d\'entrada (HH:MM).')); return; }
    if(s && s <= e){ alert(acL('La salida tiene que ser después de la entrada.', 'La sortida ha de ser després de l\'entrada.')); return; }
    if(e > new Date()){ alert(acL('La entrada no puede ser en el futuro.', 'L\'entrada no pot ser en el futur.')); return; }
    const antes = f ? `antes ${fichHHMM(new Date(f.entrada))}–${f.salida ? fichHHMM(new Date(f.salida)) : 'sin salida'}` : 'fichaje añadido';
    upd = { entrada: e.toISOString(), salida: s ? s.toISOString() : null, nota: [f && f.nota, `✏️ Corregido por ${quien}: ${motivoTxt} (${antes}; ahora ${fichHHMM(e)}–${s ? fichHHMM(s) : 'sin salida'}).`].filter(Boolean).join(' · ').slice(0, 1000),
      entrada_modo: 'validado', entrada_puesto: quien, salida_modo: s ? 'validado' : null, salida_puesto: s ? quien : null };
    if(f && f.cerrado_automaticamente && s) upd.cerrado_automaticamente = false;
    if(!f) upd.tecnico_email = v('fe-persona');
    if(!f && !upd.tecnico_email){ alert(acL('Elige la persona.', 'Tria la persona.')); return; }
  }
  const intentar = async (u) => f ? sb.from('fichajes').update(u).eq('id', f.id).select() : sb.from('fichajes').insert(u).select();
  let { data, error } = await intentar(upd);
  if(error && /_modo|_puesto|cerrado_automaticamente|schema cache|column/i.test(error.message || '')){
    const u2 = Object.assign({}, upd); ['entrada_modo', 'entrada_puesto', 'salida_modo', 'salida_puesto', 'cerrado_automaticamente'].forEach(k => delete u2[k]);
    ({ data, error } = await intentar(u2));
  }
  if(error){ alert(error.message); return; }
  if(!data || !data.length){ alert(acL('No se ha podido guardar: tu usuario no tiene permiso para cambiar fichajes. Habla con la administración.', 'No s\'ha pogut desar: el teu usuari no té permís per canviar fitxatges. Parla amb l\'administració.')); return; }
  const ov = document.getElementById('fich-ed-ov'); if(ov) ov.remove();
  const nuevo = data[0];
  [__adminFichajesTodos, window.__rhFich].forEach(arr => { if(!Array.isArray(arr)) return; const i = arr.findIndex(x => String(x.id) === String(nuevo.id)); if(i >= 0) arr[i] = nuevo; else if(!f) arr.unshift(nuevo); });
  fichRepintar();
}

// ← 01-intranet.js
async function fichajeCorregirAdmin(id, entradaIso){
  const ent = new Date(entradaIso);
  const v = prompt(acL(`Hora real de salida del ${ent.toLocaleDateString('es-ES')} (entrada a las ${ent.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}). Formato HH:MM:`, `Hora real de sortida del ${ent.toLocaleDateString('es-ES')} (entrada a les ${ent.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}). Format HH:MM:`));
  if(v === null) return;
  if(!/^\d{1,2}:\d{2}$/.test(v.trim())){ alert(acL('Formato: HH:MM, por ejemplo 14:00.', 'Format: HH:MM, per exemple 14:00.')); return; }
  const [h, m] = v.trim().split(':').map(Number); const sal = new Date(ent); sal.setHours(h, m, 0, 0);
  if(sal <= ent){ alert(acL('La salida tiene que ser después de la entrada.', 'La sortida ha de ser després de l\'entrada.')); return; }
  const { error } = await sb.from('fichajes').update({ salida: sal.toISOString(), nota: `Salida olvidada: corregida por RRHH/la administración a las ${v.trim()} (${CURRENT_USER.email}, ${new Date().toLocaleDateString('es-ES')}).` }).eq('id', id);
  if(error){ alert(error.message); return; }
  alert(acL('✅ Salida corregida.', '✅ Sortida corregida.'));
  try { if(typeof renderGestionPersonal === 'function' && document.getElementById('screen-gestionpersonal').classList.contains('active')) renderGestionPersonal(); else renderAdministrador(); } catch(e){}
}

// ← 01-intranet.js
async function borrarFichaje(fichajeId){
  const esCA = LANG_I === 'ca';
  if(!confirm(esCA ? 'Segur que vols esborrar aquest fitxatge?' : '¿Seguro que quieres borrar este fichaje?')) return;
  const { error } = await sb.from('fichajes').delete().eq('id', fichajeId);
  if(error){ alert(error.message); return; }
  __adminFichajesTodos = __adminFichajesTodos.filter(f => f.id !== fichajeId);
  document.getElementById('admin-fichajes-lista').innerHTML = renderFilasFichajes(__adminFichajesTodos);
}

// ← 01-intranet.js
async function cargarMasFichajes(){
  const t = TI[LANG_I];
  const wrap = document.getElementById('admin-fichajes-cargar-mas-wrap');
  wrap.innerHTML = `<span class="subtle">${t.cargando}</span>`;

  const { data } = await sb.from('fichajes').select('*').order('entrada', { ascending:false })
    .range(__adminFichajesOffset, __adminFichajesOffset + ADMIN_PAGE_SIZE - 1);

  const nuevos = data || [];
  __adminFichajesTodos = __adminFichajesTodos.concat(nuevos);
  __adminFichajesOffset += nuevos.length;

  document.getElementById('admin-fichajes-lista').innerHTML = renderFilasFichajes(__adminFichajesTodos);

  const { count } = await sb.from('fichajes').select('id', { count: 'exact', head: true });
  wrap.innerHTML = (count || 0) > __adminFichajesTodos.length
    ? `<button class="link-btn" onclick="cargarMasFichajes()">${t.cargarTexto} ${Math.min(ADMIN_PAGE_SIZE, count - __adminFichajesTodos.length)} ${t.masDeTexto} ${count} ${t.enTotalTexto}</button>`
    : '';
}

// ← 01-intranet.js
function refrescarAvisos(){
  const gp = document.getElementById('screen-gestionpersonal');
  if(gp && gp.classList.contains('active')) renderGestionPersonal('rrhh'); else renderAdministrador();
}

// ← 01-intranet.js
async function crearAviso(){
  const titulo = document.getElementById('aviso-titulo').value.trim();
  if(!titulo){ alert(LANG_I==='ca' ? 'Escriu un títol.' : 'Escribe un título.'); return; }
  const { error } = await sb.from('avisos_intranet').insert({
    titulo,
    descripcion: document.getElementById('aviso-descripcion').value.trim() || null,
    tipo: document.getElementById('aviso-tipo').value,
    fecha_limite: document.getElementById('aviso-fecha-limite').value || null,
    creado_por_email: CURRENT_USER.email
  });
  if(error){ alert(error.message); return; }
  refrescarAvisos();
}

// ← 01-intranet.js
async function toggleAvisoActivo(id, nuevoEstado){
  const { error } = await sb.from('avisos_intranet').update({ activo: nuevoEstado }).eq('id', id);
  if(error){ alert(error.message); return; }
  refrescarAvisos();
}

// ← 01-intranet.js
async function borrarAviso(id){
  if(!confirm(LANG_I==='ca' ? 'Segur que vols esborrar aquest avís?' : '¿Seguro que quieres borrar este aviso?')) return;
  const { error } = await sb.from('avisos_intranet').delete().eq('id', id);
  if(error){ alert(error.message); return; }
  refrescarAvisos();
}

// ← 01-intranet.js
async function agregarTecnico(){
  const t = TI[LANG_I];
  const input = document.getElementById('admin-nuevo-email');
  const email = input.value.trim().toLowerCase();
  if(!email){ alert(t.escribeCorreo); return; }
  const fila = { email, activo: true };
  const nombre = (document.getElementById('admin-nuevo-nombre') || {}).value;
  if(nombre && nombre.trim()) fila.nombre = nombre.trim();
  const ambito = (document.getElementById('admin-nuevo-ambito') || {}).value;
  if(JOVENES_OK && ambito === 'jovenes') fila.ambito = 'jovenes';
  if(JOVENES_OK && ambito === 'rrhh'){ fila.ambito = 'rrhh'; fila.es_rrhh = true; }
  if(ambito === 'docente'){ fila.ambito = 'docente'; fila.acepta_citas = false; }
  if(ambito === 'tecnico_rrhh') fila.es_rrhh = true;
  const { error } = await sb.from('staff').insert(fila);
  if(error){
    // v333 · Si el correo ya estaba (p. ej. desactivado y oculto de la lista), se ofrece reactivarlo con estos datos
    if(error.code === '23505' || /duplicate key|staff_pkey/i.test(error.message || '')){
      const { data: ya } = await sb.from('staff').select('email, nombre, activo').eq('email', email).maybeSingle();
      const quien = (ya && ya.nombre) ? `${ya.nombre} (${email})` : email;
      const msg = ya && ya.activo === false
        ? acL(`${quien} ya estaba en la plataforma pero desactivado/a.\n\n¿Reactivarlo/a con el nombre y el rol que has elegido?`, `${quien} ja era a la plataforma però desactivat/da.\n\nReactivar-lo/la amb el nom i el rol que has triat?`)
        : acL(`${quien} ya está en el equipo.\n\n¿Actualizar su nombre y rol con lo que has elegido?`, `${quien} ja és a l'equip.\n\nActualitzar-ne el nom i el rol amb el que has triat?`);
      if(!confirm(msg)) return;
      const { email: _e, ...cambios } = fila;
      const r = typeof staffCambiar === 'function' ? await staffCambiar(email, cambios) : await sb.from('staff').update(cambios).eq('email', email);
      if(r && r.error){ alert(r.error.message); return; }
      try { m3Toast('✅ ' + acL('Reactivado en el equipo', 'Reactivat a l\'equip')); } catch(e){}
      input.value = '';
      renderAdministrador();
      return;
    }
    alert(error.message); return;
  }
  renderAdministrador();
}

// ← 01-intranet.js
async function cambiarAmbitoTecnico(email, ambito){
  const s = (window.__staffLista || []).find(x => x.email === email), nombre = (s && s.nombre) || email;
  if(s && s.es_admin){ alert(acL('La administración siempre ve toda la plataforma.', 'L\'administració sempre veu tota la plataforma.')); renderAdministrador(); return; }
  if(ambito === 'jovenes' && !confirm(acL(`¿Dejar a ${nombre} solo con Jóvenes en acción?\n\nVerá únicamente su panel, la gestión de Jóvenes en acción y su fichaje. No verá personas usuarias, expedientes ni contabilidad, y las alertas de la convocatoria le llegarán a su panel.`, `Deixar ${nombre} només amb Joves en acció?\n\nVeurà únicament el seu panell, la gestió de Joves en acció i el seu fitxatge. No veurà persones usuàries, expedients ni comptabilitat, i les alertes de la convocatòria li arribaran al seu panell.`))){ renderAdministrador(); return; }
  if(ambito === 'rrhh' && !confirm(acL(`¿Dejar a ${nombre} solo con Recursos Humanos?\n\nPodrá subir nóminas y archivos, enviar comunicados y gestionar avisos y recordatorios. No verá personas usuarias, expedientes ni contabilidad.`, `Deixar ${nombre} només amb Recursos Humans?\n\nPodrà pujar nòmines i arxius, enviar comunicats i gestionar avisos i recordatoris. No veurà persones usuàries, expedients ni comptabilitat.`))){ renderAdministrador(); return; }
  if(ambito === 'tecnico_rrhh' && !confirm(acL(`¿${nombre} será técnico/a y también RR. HH.?\n\nAtenderá personas como el resto del equipo (fichas, citas, mesa, Aula Virtual…) y además tendrá nóminas, comunicados, personal e incidencias de RR. HH.`, `${nombre} serà tècnic/a i també RR. HH.?\n\nAtendrà persones com la resta de l'equip (fitxes, cites, taula, Aula Virtual…) i a més tindrà nòmines, comunicats, personal i incidències de RR. HH.`))){ renderAdministrador(); return; }
  if(ambito === 'docente' && !confirm(acL(`¿${nombre} será docente externo?\n\nSolo verá el Aula Virtual con los cursos que imparte (y a su alumnado). No verá fichas, expedientes, citas, contabilidad ni nada más. Para que vea un curso, ponle como docente del curso.`, `${nombre} serà docent extern?\n\nNomés veurà l'Aula Virtual amb els cursos que imparteix (i el seu alumnat). No veurà fitxes, expedients, cites, comptabilitat ni res més. Perquè vegi un curs, posa'l com a docent del curs.`))){ renderAdministrador(); return; }
  const cambios = { ambito: ambito === 'tecnico_rrhh' ? 'general' : ambito };
  if(ambito === 'docente'){ cambios.acepta_citas = false; cambios.orden_alertas = null; cambios.es_rrhh = false; }
  if(ambito === 'rrhh' || ambito === 'tecnico_rrhh') cambios.es_rrhh = true;
  if(ambito === 'jovenes' || ambito === 'rrhh') cambios.orden_alertas = null;     // sale del turno general
  const { error } = await staffCambiar(email, cambios);
  if(error){ alert(error.message); return; }
  if(ambito === 'jovenes') await repartoRenumerar(repartoTurnoActual().filter(x => x.email !== email));
  renderAdministrador();
}

// ← 01-intranet.js
function toggleAsistenteChat(){
  const panel = document.getElementById('asistente-panel');
  panel.classList.toggle('open');
  if(panel.classList.contains('open')) document.getElementById('asistente-input').focus();
}

// ← 01-intranet.js
function agregarMensajeAsistente(texto, quien){
  const msgs = document.getElementById('asistente-msgs');
  const div = document.createElement('div');
  div.className = 'asistente-msg ' + quien;
  div.textContent = texto;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

// ← 01-intranet.js
async function enviarMensajeAsistente(){
  const input = document.getElementById('asistente-input');
  const mensaje = input.value.trim();
  if(!mensaje) return;
  input.value = '';
  agregarMensajeAsistente(mensaje, 'user');
  const historialPrevio = window.__asistenteHistorial.slice();
  window.__asistenteHistorial.push({ role:'user', content: mensaje });
  const pensando = agregarMensajeAsistente('…', 'bot');
  try {
    const res = await fetch('https://foxtlpyfedwsvttzorql.supabase.co/functions/v1/asistente', {
      signal: AbortSignal.timeout(60000),
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (await tokenParaFunciones()), 'apikey': SUPABASE_KEY },
      body: JSON.stringify({
        mensaje,
        historial: historialPrevio,
        ambito: 'personal'
      })
    });
    const data = await res.json();
    const texto = data.respuesta || (LANG_I==='ca' ? 'No he pogut respondre ara mateix. Torna-ho a provar en un moment.' : 'No he podido responder ahora mismo. Inténtalo de nuevo en un momento.');
    pensando.textContent = texto;
    window.__asistenteHistorial.push({ role:'assistant', content: texto });
  } catch(e){
    pensando.textContent = LANG_I==='ca' ? 'Error de connexió. Torna-ho a provar en un moment.' : 'Error de conexión. Inténtalo de nuevo en un momento.';
  }
}

// ← 01-intranet.js
function enviarMensajeAsistenteEnter(ev){
  if(ev.key === 'Enter') enviarMensajeAsistente();
}

// ← 02-intranet.js
async function traerTodoParalelo(fabrica, aLaVez){
  const n = aLaVez || 4, todo = [];
  for(let base = 0; base < 60000; base += 1000 * n){
    const r = await Promise.all(Array.from({ length: n }, (_, k) => fabrica(base + k * 1000, base + k * 1000 + 999)));
    for(const x of r){ if(x.error) return { error: x.error, data: todo }; todo.push(...(x.data || [])); if(!x.data || x.data.length < 1000) return { data: todo }; }
  }
  return { data: todo };
}

// ← 02-intranet.js
async function histCargarParaListaServidor(){
  const base = 'id, codigo, anio, fecha_alta, nombre_completo, dni_nie, telefono, email, municipio, sexo, fecha_nacimiento, edad_alta, nacionalidad, tipo, servicio, proyecto'
    + (HIST_V2 ? ', cp' : '') + (HIST_ETHOS ? ', ethos' : '');
  let res = await traerTodoParalelo((a, b) => sb.from('personas_historicas').select(base + ', consentimiento_papel, consentimiento_fecha, perfil_id').order('id', { ascending: true }).range(a, b));
  if(res.error){ HIST_CONS = false; res = await traerTodoParalelo((a, b) => sb.from('personas_historicas').select(base).order('id', { ascending: true }).range(a, b)); }
  else HIST_CONS = true;
  return res.error ? [] : (res.data || []);
}

// ← 02-intranet.js
function histDarCita(id){
  const p = __histCache[id]; if(!p) return;
  const unif = (window.__personasHistUnif || []).find(x => x.histIds && x.histIds.includes(id)) || p;
  histCerrar();
  abrirNuevaCitaStaff(null, unif.nombre_completo, { hist: { id, nombre: unif.nombre_completo || '', telefono: unif.telefono || '', email: unif.email || '' } });
}

// ← 02-intranet.js
async function histVerDesdeCita(id){
  if(!id) return;
  if(!__histCache[id]){ const { data } = await sb.from('personas_historicas').select('*').eq('id', id).maybeSingle(); if(!data){ alert(acL('No se ha encontrado la ficha.', 'No s\'ha trobat la fitxa.')); return; } __histCache[id] = data; }
  histVer(id);
}

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
const FICHA_IMPRESCINDIBLES = ['sexo', 'fecha_nacimiento', 'nacionalidad', 'situacion_regularizacion', 'calle', 'codigo_postal', 'municipio', 'personas_hogar', 'numero_hijos', 'situacion_laboral', 'nivel_estudios'];

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
function estFiltrar(filas){
  const st = window.__est;
  return filas.filter(f => (st.origen === 'todas' || f.origen === st.origen) && (!st.anio || (st.anioModo === 'atendidas' ? (f.anios || [f.anio]).map(String).includes(String(st.anio)) : String(f.anio) === String(st.anio))));
}

// ← 02-intranet.js
async function estPintar(caja){
  const esCA = LANG_I === 'ca';
  caja.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const datos = await estCargarPersonas(); window.__estDatos = datos;
  estPintarDatos(caja);
}

// ← 02-intranet.js
const EST_CATS = [['sexo', '👥', 'Sexo', 'Sexe'], ['edad', '🎂', 'Edad', 'Edat'], ['nac', '🌍', 'Nacionalidad', 'Nacionalitat'], ['muni', '📍', 'Municipio', 'Municipi'], ['area', '🧩', 'Áreas y proyectos', 'Àrees i projectes'], ['anio', '📅', 'Por año', 'Per any'], ['todo', '📚', 'Todas', 'Totes']];

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
const LIS_EDADES = [['0-17', 0, 17], ['18-30', 18, 30], ['31-45', 31, 45], ['46-64', 46, 64], ['65+', 65, 200]];

// ← 02-intranet.js
function lisEdadTxt(n){ if(n == null || isNaN(n)) return 'No consta'; const r = LIS_EDADES.find(x => n >= x[1] && n <= x[2]); return r ? r[0] : 'No consta'; }

// ← 02-intranet.js
// v346 · Filtros avanzados, columnas y selección (modelo «Exportar empresas» de David). Se suman a los desplegables de siempre.
window.__lisAv = window.__lisAv || { abierto: false, comb: 'todos', filtros: [], cols: null, sel: new Set(), soloSel: false };
const LIS_CAMPOS = [
  ['nombre', 'Nombre', 'Nom', f => f.nombre],
  ['dni', 'DNI/NIE', 'DNI/NIE', f => f.dni],
  ['telefono', 'Teléfono', 'Telèfon', f => f.telefono],
  ['email', 'Correo', 'Correu', f => f.email],
  ['sexo', 'Sexo', 'Sexe', f => estSexoEt(f.sexo)],
  ['edad', 'Edad', 'Edat', f => f.edadHoy],
  ['nacionalidad', 'Nacionalidad', 'Nacionalitat', f => f.nacionalidad],
  ['municipio', 'Municipio', 'Municipi', f => f.municipio],
  ['tecnico', 'Técnico/a', 'Tècnic/a', f => (f.tecnicos || []).map(e => nombreTecnico(e) || e).join(', ')],
  ['alta', 'Fecha de alta', 'Data d\'alta', f => f.alta || (f.anio || '')],
  ['anios', 'Años atendida', 'Anys atesa', f => (f.anios || []).join(', ')],
  ['areas', 'Áreas / proyectos', 'Àrees / projectes', f => (f.areas || []).join(', ')],
  ['veces', 'Veces atendida', 'Vegades atesa', f => (f.nAt || 0) + (f.nAc || 0) + (f.nReg || 0)],
  ['ult', 'Última vez', 'Última vegada', f => f.ult || ''],
  ['origen', 'Tipo de ficha', 'Tipus de fitxa', f => ({ cuenta: 'Con cuenta', papel: 'Histórico (papel)', sinficha: 'Sin ficha', joven: 'Jóvenes en acción' }[f.origen] || f.origen)]
];
// v348 · Más datos de la ficha completa (mismos campos que «Excel de la ficha»), al final de la lista
(function(){ try {
  const ya = ['nombre_completo', 'dni_nie', 'edad', 'sexo', 'nacionalidad', 'telefono', 'email', 'municipio', 'fecha_alta'];
  CAMPOS_PERSONA.filter(c => !ya.includes(c[0])).forEach(c => { if(!LIS_CAMPOS.some(x => x[0] === 'fx_' + c[0])) LIS_CAMPOS.push(['fx_' + c[0], c[1], c[2], f => { try { return f.p ? c[3](f.p) : ''; } catch(e){ return ''; } }, true]); });
} catch(e){} })();
// Valores que existen en un campo (para elegirlos de una lista en vez de escribirlos)
function lisValores(campo){
  const m = {}; (window.__estDatos ? window.__estDatos.filas : []).forEach(f => { let v = lisCampo(campo)[3](f); v = v == null ? '' : String(v).trim(); if(!v) return;
    (campo === 'tecnico' || campo === 'areas' || campo === 'anios' ? v.split(/,\s*/) : [v]).forEach(x => { if(x) m[x] = (m[x] || 0) + 1; }); });
  const l = Object.entries(m); return l.length && l.length <= 400 ? l.sort((a, b) => b[1] - a[1]) : null;
}
const LIS_COLS_DEF = ['nombre', 'sexo', 'edad', 'nacionalidad', 'municipio', 'tecnico', 'alta', 'veces', 'origen'];
function lisColsVis(){ const A = window.__lisAv; if(!A.cols) A.cols = new Set(LIS_COLS_DEF); const l = LIS_CAMPOS.filter(c => A.cols.has(c[0])); return l.length ? l : LIS_CAMPOS.slice(0, 1); }
function lisCampo(k){ return LIS_CAMPOS.find(c => c[0] === k) || LIS_CAMPOS[0]; }
function lisAvActivo(){ const A = window.__lisAv; return A.soloSel || (A.filtros || []).some(x => x.op === 'buit' || x.op === 'ple' || String(x.valor || '').trim()); }
function lisFiltrarAv(filas){
  const A = window.__lisAv; let l = filas;
  const fs = (A.filtros || []).filter(x => x.op === 'buit' || x.op === 'ple' || String(x.valor || '').trim());
  if(fs.length) l = l.filter(f => A.comb === 'alguno' ? fs.some(x => lisAvCumple(f, x)) : fs.every(x => lisAvCumple(f, x)));
  if(A.soloSel) l = l.filter(f => A.sel.has(String(f.id)));
  return l;
}
function lisFiltrar(filas){ return lisFiltrarAv(lisFiltrarBase(filas)); }
function lisFiltrarBase(filas){
  const st = window.__lis;
  return filas.filter(f => (!st.sexo || (st.sexo === 'nc' ? !['mujer', 'hombre', 'otro'].includes(f.sexo) : f.sexo === st.sexo))
    && (!st.edad || lisEdadTxt(f.edadHoy) === st.edad)
    && (!st.tec || (st.tec === '__ninguno' ? !(f.tecnicos || []).length : (f.tecnicos || []).includes(st.tec)))
    && (!st.nac || (st.nac === '__esp' ? f.nacionalidad === 'España' : st.nac === '__otras' ? (f.nacionalidad && f.nacionalidad !== 'España') : st.nac === '__nc' ? !f.nacionalidad : f.nacionalidad === st.nac))
    && (!st.anio || (f.anios || []).includes(Number(st.anio)) || f.anio === Number(st.anio))
    && (!st.origen || f.origen === st.origen));
}

// ← 02-intranet.js
async function nombresEquipoAsegurar(){
  if(Object.keys(__mapaNombresTecnicos || {}).length > 1) return;
  try { const { data } = await sb.from('staff').select('email, nombre'); (data || []).forEach(x => { if(x.nombre) __mapaNombresTecnicos[x.email] = x.nombre; }); } catch(e){}
}

// ← 02-intranet.js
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
    ${(st.sexo || st.edad || st.tec || st.nac || st.anio || st.origen || lisAvActivo()) ? `<button class="link-btn" style="font-size:12.5px;" onclick="window.__lis={sexo:'',edad:'',tec:'',nac:'',anio:'',origen:'',ver:100};window.__lisAv.filtros=[];window.__lisAv.soloSel=false;lisPintar()">✕ ${acL('Quitar filtros', 'Treure filtres')}</button>` : ''}
    ${lisAvPanelHtml(lista)}
    <details class="pide" style="margin-top:10px;"${st.abierta ? ' open' : ''} ontoggle="window.__lis.abierta=this.open"><summary>👀 ${acL('Ver la lista con los nombres', 'Veure la llista amb els noms')} <span class="subtle" style="margin:0;font-weight:400;">· ${lista.length.toLocaleString()} ${acL('personas', 'persones')}</span></summary>
    <div class="imp-tabla-w" style="margin-top:8px;"><table class="imp-tabla"><thead><tr><th title="${acL('Seleccionar', 'Seleccionar')}">☑︎</th>${lisColsVis().map(c => `<th${c[0] === 'veces' ? ' class="n"' : ''}>${escAttr(LANG_I === 'ca' ? c[2] : c[1])}</th>`).join('')}</tr></thead>
    <tbody>${lista.slice(0, st.ver).map(f => `<tr${f.origen !== 'sinficha' ? ` style="cursor:pointer;" onclick="lisAbrir('${f.origen}', '${escAttr(f.id)}')"` : ''}><td onclick="event.stopPropagation()"><input type="checkbox" style="width:auto;margin:0;" ${window.__lisAv.sel.has(String(f.id)) ? 'checked' : ''} onchange="lisSelUna('${escAttr(f.id)}', this.checked)"></td>${lisColsVis().map(c => { const v = c[0] === 'tecnico' ? (f.tecnicos || []).map(e => String(nombreTecnico(e) || e).split(' ')[0]).join(', ') : c[0] === 'alta' ? (f.alta ? fechaCorta(f.alta) : (f.anio || '')) : c[3](f); const t = (v === '' || v == null) ? '—' : escAttr(String(v)); return c[0] === 'nombre' ? `<td><strong>${t}</strong></td>` : `<td${c[0] === 'veces' ? ' class="n"' : ''}>${t}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    ${lista.length > st.ver ? `<button class="link-btn" style="margin-top:8px;" onclick="window.__lis.ver+=200;lisPintar()">${acL('Ver más', 'Veure\'n més')} (${(lista.length - st.ver).toLocaleString()})</button>` : ''}
    </details>
    ${!lista.length ? `<div class="empty-note">${acL('Nadie con estos filtros.', 'Ningú amb aquests filtres.')}</div>` : ''}
  </div>`;
}

// v350 · Filtros avanzados más fáciles: se empieza tocando el dato («Nacionalidad», «Edad»…), los valores se eligen
//        de la lista como etiquetas (sin escribir), la edad va «de … a …», cada filtro dice cuántas personas salen
//        y los listados se pueden guardar con un nombre para repetirlos.
const LIS_RAPIDOS = ['nacionalidad', 'sexo', 'edad', 'municipio', 'fx_situacion_regularizacion', 'fx_situacion_laboral', 'tecnico', 'areas', 'origen'];
const LIS_LIBRES = ['nombre', 'dni', 'telefono', 'email'];
const LIS_MULTI = ['tecnico', 'areas', 'anios'];
function lisAvOpDef(campo){ return campo === 'edad' ? 'entre' : (LIS_LIBRES.includes(campo) || !lisValores(campo)) ? 'conte' : 'igual'; }
function lisAvAdd(campo){
  const A = window.__lisAv; A.filtros = (A.filtros || []).filter(x => x.op === 'buit' || x.op === 'ple' || String(x.valor || '').trim());
  A.filtros.push({ campo, op: lisAvOpDef(campo), valor: '' }); A.abierto = true; lisPintar();
  setTimeout(() => { const e = document.querySelector('.lav-fila:last-of-type select.lav-val, .lav-fila:last-of-type input.lav-txt'); if(e) e.focus(); }, 60);
}
function lisAvCampo(i, campo){ const F = window.__lisAv.filtros[i]; F.campo = campo; F.op = lisAvOpDef(campo); F.valor = ''; lisPintar(); }
function lisAvVals(F){ return String(F.valor || '').split(';').map(x => x.trim()).filter(Boolean); }
function lisAvValAdd(i, v){ if(!v) return; const F = window.__lisAv.filtros[i], l = lisAvVals(F); if(!l.includes(v)) l.push(v); F.valor = l.join('; '); lisPintar(); }
function lisAvValQuitar(i, k){ const F = window.__lisAv.filtros[i], l = lisAvVals(F); l.splice(k, 1); F.valor = l.join('; '); lisPintar(); }
function lisAvEdad(i){ const de = (document.getElementById('lav-de-' + i) || {}).value, a = (document.getElementById('lav-a-' + i) || {}).value; const F = window.__lisAv.filtros[i]; if(!F) return; const nv = (de || a) ? (de || 0) + '-' + (a || 120) : ''; if(nv === F.valor && F.op === 'entre') return; F.op = 'entre'; F.valor = nv; lisPintar(); }
function lisAvQuitar(i){ window.__lisAv.filtros.splice(i, 1); lisPintar(); }
function lisAvCumple(f, x){
  const v = lisCampo(x.campo)[3](f), t = normTxt(v == null ? '' : String(v));
  if(x.op === 'buit') return !t; if(x.op === 'ple') return !!t;
  const alts = String(x.valor).split(';').map(a => normTxt(a).trim()).filter(Boolean);
  const partes = LIS_MULTI.includes(x.campo) ? t.split(/,\s*/) : [t];
  const una = a => { if(x.campo === 'edad'){ const m = a.match(/^(\d+)\s*-\s*(\d+)$/), n = Number(v); if(m) return v !== '' && v != null && n >= +m[1] && n <= +m[2]; if(/^\d+$/.test(a)) return String(v) === a; }
    return (x.op === 'igual' || x.op === 'noigual') ? partes.includes(a) : t.includes(a); };
  return (x.op === 'noconte' || x.op === 'noigual') ? !alts.some(una) : alts.some(una);
}
const lisAvVivo = x => x.op === 'buit' || x.op === 'ple' || String(x.valor || '').trim();
// Listados guardados (en este ordenador), para repetirlos con un clic
function lisGuardados(){ try { return JSON.parse(localStorage.getItem('logos_lis_guardados') || '[]'); } catch(e){ return []; } }
function lisGuardar(){
  const A = window.__lisAv, n = prompt(acL('Nombre para este listado (por ejemplo «Mujeres 18-30 de Tarragona»):', 'Nom per a aquest llistat (per exemple «Dones 18-30 de Tarragona»):')); if(!n || !n.trim()) return;
  const l = lisGuardados().filter(x => x.nombre !== n.trim()); l.unshift({ nombre: n.trim(), filtros: A.filtros.filter(lisAvVivo), comb: A.comb, cols: [...(A.cols || [])], lis: Object.assign({}, window.__lis, { ver: 100 }) });
  try { localStorage.setItem('logos_lis_guardados', JSON.stringify(l.slice(0, 30))); } catch(e){}
  try { m3Toast('💾 ' + acL('Listado guardado', 'Llistat desat')); } catch(e){} lisPintar();
}
function lisCargar(k){
  const g = lisGuardados()[k]; if(!g) return; const A = window.__lisAv;
  A.filtros = (g.filtros || []).map(x => Object.assign({}, x)); A.comb = g.comb || 'todos'; A.cols = new Set(g.cols && g.cols.length ? g.cols : LIS_COLS_DEF); A.abierto = true;
  if(g.lis) window.__lis = Object.assign({}, g.lis, { ver: 100 }); lisPintar();
}
function lisBorrarGuardado(k){ const l = lisGuardados(), g = l[k]; if(!g || !confirm(acL('¿Borrar el listado «', 'Esborrar el llistat «') + g.nombre + '»?')) return; l.splice(k, 1); try { localStorage.setItem('logos_lis_guardados', JSON.stringify(l)); } catch(e){} lisPintar(); }
function lisAvPanelHtml(lista){
  const A = window.__lisAv; if(!A.cols) A.cols = new Set(LIS_COLS_DEF);
  A.filtros = A.filtros || [];
  const ca = LANG_I === 'ca', et = c => ca ? c[2] : c[1];
  const base = lisFiltrarBase(window.__estDatos.filas);
  const OPS_LISTA = [['igual', acL('es', 'és')], ['noigual', acL('no es', 'no és')], ['buit', acL('está vacío', 'està buit')], ['ple', acL('tiene algún dato', 'té alguna dada')]];
  const OPS_TXT = [['conte', acL('contiene', 'conté')], ['noconte', acL('no contiene', 'no conté')], ['buit', acL('está vacío', 'està buit')], ['ple', acL('tiene algún dato', 'té alguna dada')]];
  const OPS_EDAD = [['entre', acL('entre', 'entre')], ['buit', acL('no consta', 'no consta')], ['ple', acL('consta', 'consta')]];
  const fila = (x, i) => {
    const vs = (x.campo === 'edad' || LIS_LIBRES.includes(x.campo)) ? null : lisValores(x.campo);
    const ops = x.campo === 'edad' ? OPS_EDAD : vs ? OPS_LISTA : OPS_TXT;
    if(!ops.some(o => o[0] === x.op)) x.op = ops[0][0];
    const sinValor = x.op === 'buit' || x.op === 'ple';
    let val = '';
    if(!sinValor){
      if(x.campo === 'edad'){ const m = String(x.valor || '').match(/^(\d+)\s*-\s*(\d+)$/);
        val = `<span class="lav-edad" onfocusout="if(!this.contains(event.relatedTarget))lisAvEdad(${i})">${acL('de', 'de')} <input type="number" min="0" max="120" id="lav-de-${i}" value="${m ? m[1] : ''}" placeholder="18" onkeydown="if(event.key==='Enter')lisAvEdad(${i})"> ${acL('a', 'a')} <input type="number" min="0" max="120" id="lav-a-${i}" value="${m ? m[2] : ''}" placeholder="30" onkeydown="if(event.key==='Enter')lisAvEdad(${i})"> ${acL('años', 'anys')}</span>`; }
      else if(vs){ const elegidos = lisAvVals(x);
        val = `<span class="lav-chips">${elegidos.map((v, k) => `<span class="lav-chip">${escAttr(v)}<button type="button" title="${acL('Quitar', 'Treure')}" onclick="lisAvValQuitar(${i}, ${k})">✕</button></span>`).join('')}
          <select class="lav-val" onchange="lisAvValAdd(${i}, this.value)"><option value="">${elegidos.length ? acL('➕ o también…', '➕ o també…') : acL('▾ Elige…', '▾ Tria…')}</option>${vs.filter(([v]) => !elegidos.includes(v)).map(([v, n]) => `<option value="${escAttr(v)}">${escAttr(v)} (${n})</option>`).join('')}</select></span>`; }
      else val = `<input type="search" class="lav-txt" value="${escAttr(x.valor || '')}" placeholder="${acL('Escribe y pulsa Intro', 'Escriu i prem Intro')}" onkeydown="if(event.key==='Enter'){window.__lisAv.filtros[${i}].valor=this.value;lisPintar()}" onchange="window.__lisAv.filtros[${i}].valor=this.value;lisPintar()">`;
    }
    const n = lisAvVivo(x) ? base.filter(f => lisAvCumple(f, x)).length : null;
    return `<div class="lav-fila">
      <select class="lav-campo" onchange="lisAvCampo(${i}, this.value)">${LIS_CAMPOS.map(c => `<option value="${c[0]}"${c[0] === x.campo ? ' selected' : ''}>${escAttr(et(c))}</option>`).join('')}</select>
      <select class="lav-op" onchange="window.__lisAv.filtros[${i}].op=this.value;lisPintar()">${ops.map(o => `<option value="${o[0]}"${o[0] === x.op ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>
      ${val}
      ${n != null ? `<span class="lav-n" title="${acL('Personas que cumplen solo este filtro', 'Persones que compleixen només aquest filtre')}">→ ${n.toLocaleString()}</span>` : ''}
      <button class="link-btn lav-x" title="${acL('Quitar este filtro', 'Treure aquest filtre')}" onclick="lisAvQuitar(${i})">✕</button></div>`;
  };
  const nSel = A.sel.size, nRes = lista.length, gs = lisGuardados(), activos = A.filtros.filter(lisAvVivo).length;
  const rapido = k => { const c = LIS_CAMPOS.find(x => x[0] === k); return c ? `<button type="button" class="lav-rap" onclick="lisAvAdd('${k}')">${escAttr(et(c))}</button>` : ''; };
  return `<details class="pide" style="margin-top:10px;"${A.abierto ? ' open' : ''} ontoggle="window.__lisAv.abierto=this.open"><summary>⚙️ ${acL('Filtros avanzados, columnas y selección', 'Filtres avançats, columnes i selecció')}${lisAvActivo() ? ` <span class="chip gold" style="margin-left:6px;">${activos} ${acL(activos === 1 ? 'filtro' : 'filtros', activos === 1 ? 'filtre' : 'filtres')}</span>` : ''}</summary>
    <div class="lav">
      ${gs.length ? `<div class="lav-gs"><b>📂 ${acL('Mis listados guardados', 'Els meus llistats desats')}:</b> ${gs.map((g, k) => `<span class="lav-g"><button type="button" onclick="lisCargar(${k})">${escAttr(g.nombre)}</button><button type="button" class="lav-gx" title="${acL('Borrar', 'Esborrar')}" onclick="lisBorrarGuardado(${k})">✕</button></span>`).join('')}</div>` : ''}
      <div class="lav-paso"><span class="lav-num">1</span><div><b>${acL('¿Qué personas buscas?', 'Quines persones busques?')}</b> ${acL('Toca un dato y elige el valor de la lista. Puedes poner varios datos (por ejemplo Nacionalidad + Edad).', 'Toca una dada i tria el valor de la llista. Pots posar-hi diverses dades (per exemple Nacionalitat + Edat).')}</div></div>
      <div class="lav-raps">${LIS_RAPIDOS.map(rapido).join('')}<select class="lav-mas" onchange="if(this.value){lisAvAdd(this.value);}"><option value="">${acL('➕ Otro dato…', '➕ Una altra dada…')}</option>${LIS_CAMPOS.filter(c => !LIS_RAPIDOS.includes(c[0])).map(c => `<option value="${c[0]}">${escAttr(et(c))}</option>`).join('')}</select></div>
      ${A.filtros.length ? `<div class="lav-filas">${A.filtros.map(fila).join('')}</div>
        ${A.filtros.length > 1 ? `<div class="lav-comb">${acL('Que salgan las personas que cumplan', 'Que surtin les persones que compleixin')} <select onchange="window.__lisAv.comb=this.value;lisPintar()"><option value="todos"${A.comb === 'todos' ? ' selected' : ''}>${acL('TODOS los filtros', 'TOTS els filtres')}</option><option value="alguno"${A.comb === 'alguno' ? ' selected' : ''}>${acL('ALGUNO de los filtros', 'ALGUN dels filtres')}</option></select></div>` : ''}
        <div class="lav-res">= <strong>${nRes.toLocaleString()}</strong> ${acL('personas', 'persones')} <button class="link-btn" onclick="window.__lisAv.filtros=[];lisPintar()">🧹 ${acL('Quitar todos los filtros', 'Treure tots els filtres')}</button> <button class="link-btn" onclick="lisGuardar()">💾 ${acL('Guardar este listado', 'Desar aquest llistat')}</button></div>`
        : `<p class="subtle" style="font-size:12px;margin:2px 0 0;">${acL('Ejemplos: Nacionalidad es Marruecos o Senegal · Edad de 18 a 30 · Situación laboral está vacío = fichas por completar.', 'Exemples: Nacionalitat és Marruecos o Senegal · Edat de 18 a 30 · Situació laboral està buit = fitxes per completar.')}</p>`}
      <div class="lav-paso"><span class="lav-num">2</span><div><b>${acL('¿Qué datos quieres ver y sacar en el Excel?', 'Quines dades vols veure i treure a l\'Excel?')}</b> ${acL('Marca las columnas.', 'Marca les columnes.')}</div></div>
      <div class="lav-cols">${LIS_CAMPOS.filter(c => !c[4]).map(c => `<label><input type="checkbox" ${A.cols.has(c[0]) ? 'checked' : ''} onchange="if(this.checked)window.__lisAv.cols.add('${c[0]}');else window.__lisAv.cols.delete('${c[0]}');lisPintar()"> ${escAttr(et(c))}</label>`).join('')}</div>
      <details style="margin-top:6px;"${A.fichaAbierto ? ' open' : ''} ontoggle="window.__lisAv.fichaAbierto=this.open"><summary style="cursor:pointer;font-size:13px;font-weight:600;">➕ ${acL('Más datos de la ficha completa', 'Més dades de la fitxa completa')} (${LIS_CAMPOS.filter(c => c[4]).length})</summary>
      <div class="lav-cols" style="margin-top:6px;">${LIS_CAMPOS.filter(c => c[4]).map(c => `<label><input type="checkbox" ${A.cols.has(c[0]) ? 'checked' : ''} onchange="if(this.checked)window.__lisAv.cols.add('${c[0]}');else window.__lisAv.cols.delete('${c[0]}');lisPintar()"> ${escAttr(et(c))}</label>`).join('')}</div>
      <p class="subtle" style="font-size:11.5px;margin:4px 0 0;">${acL('Estos datos solo los tienen las personas con ficha (con cuenta o del histórico).', 'Aquestes dades només les tenen les persones amb fitxa (amb compte o de l\'històric).')}</p></details>
      <div class="lav-paso"><span class="lav-num">3</span><div><b>${acL('Descarga el Excel.', 'Descarrega l\'Excel.')}</b> ${acL('Si solo quieres algunas personas, márcalas en «Ver la lista con los nombres» (☑︎).', 'Si només vols algunes persones, marca-les a «Veure la llista amb els noms» (☑︎).')}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button class="sv-btn pri" onclick="lisExcelCols(false)">⬇️ ${acL('Excel de las', 'Excel de les')} ${nRes.toLocaleString()} ${acL('personas', 'persones')}</button>
        <button class="sv-btn" ${nSel ? '' : 'disabled'} onclick="lisExcelCols(true)">⬇️ ${acL('Excel solo de las seleccionadas', 'Excel només de les seleccionades')} (<span id="lis-nsel">${nSel.toLocaleString()}</span>)</button></div>
      <details style="margin-top:8px;"><summary style="cursor:pointer;font-size:12.5px;">☑︎ ${acL('Opciones de selección', 'Opcions de selecció')}</summary>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px;">
        <button class="sv-btn" onclick="lisSelResultados('solo')">${acL('Seleccionar solo los resultados', 'Seleccionar només resultats')}</button>
        <button class="sv-btn" onclick="lisSelResultados('anadir')">${acL('Añadir resultados a la selección', 'Afegir resultats a selecció')}</button>
        <button class="sv-btn" onclick="lisSelResultados('quitar')">${acL('Desmarcar resultados', 'Desmarcar resultats')}</button>
        <button class="sv-btn" onclick="window.__lisAv.sel.clear();window.__lisAv.soloSel=false;lisPintar()">${acL('Vaciar selección', 'Buidar selecció')}</button>
        <label style="display:flex;gap:6px;align-items:center;font-size:13px;"><input type="checkbox" style="width:auto;margin:0;" ${A.soloSel ? 'checked' : ''} onchange="window.__lisAv.soloSel=this.checked;lisPintar()"> ${acL('Ver solo las seleccionadas', 'Veure només les seleccionades')}</label></div></details>
      <p class="subtle" style="font-size:11.5px;margin:8px 0 0;">🔒 ${acL('Exporta solo las columnas que necesites: contiene datos personales. Los listados guardados se quedan en este ordenador.', 'Exporta només les columnes que necessitis: conté dades personals. Els llistats desats es queden en aquest ordinador.')}</p>
    </div></details>`;
}
function lisSelUna(id, on){ const A = window.__lisAv; if(on) A.sel.add(String(id)); else A.sel.delete(String(id)); const n = document.getElementById('lis-nsel'); if(n) n.textContent = A.sel.size.toLocaleString(); }
function lisSelResultados(modo){
  const A = window.__lisAv, ids = lisFiltrar(window.__estDatos.filas).map(f => String(f.id));
  if(modo === 'solo') A.sel = new Set(ids); else if(modo === 'anadir') ids.forEach(i => A.sel.add(i)); else ids.forEach(i => A.sel.delete(i));
  lisPintar();
}
async function lisExcelCols(soloSel){
  const A = window.__lisAv; if(!A.cols || !A.cols.size){ alert(acL('Marca al menos una columna.', 'Marca almenys una columna.')); return; }
  let l = lisFiltrar(window.__estDatos.filas);
  if(soloSel){ const todos = window.__estDatos.filas; l = todos.filter(f => A.sel.has(String(f.id))); }
  l = l.slice().sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)));
  if(!l.length){ alert(acL('La lista está vacía.', 'La llista és buida.')); return; }
  const cs = LIS_CAMPOS.filter(c => A.cols.has(c[0]));
  const cab = cs.map(c => c[1]), filas = l.map(f => cs.map(c => { const v = c[3](f); return v == null ? '' : v; }));
  await descargarXLSX(cab, filas, 'Listado-personas-' + (soloSel ? 'seleccion-' : '') + isoLocal() + '.xlsx', 'Listado');
}

// ← 02-intranet.js
function lisAbrir(origen, id){
  if(origen === 'cuenta'){ verPersonaStaff(id, 'personas'); return; }
  if(origen === 'papel'){ Promise.resolve(histVerDesdeCita(id)).catch(() => {}); }
  if(origen === 'joven'){ showScreen('jovenes'); renderJovenesScreen('usuarios'); }
}

// ← 02-intranet.js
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

// ← 02-intranet.js
function estAreasLista(filas){
  const c = {}; filas.forEach(f => (f.areas || []).forEach(a => { c[a] = (c[a] || 0) + 1; }));
  return Object.entries(c).sort((a, b) => (a[0] === EST_AREA_SIN) - (b[0] === EST_AREA_SIN) || (a[0] === EST_AREA_OTRAS) - (b[0] === EST_AREA_OTRAS) || b[1] - a[1]).map(x => x[0]);
}

// ← 02-intranet.js
const estGrupoNac = f => !f.nacionalidad ? 'No consta' : f.nacionalidad === 'España' ? 'Española' : 'Otras nacionalidades';

// ← 02-intranet.js
const estSexoEt = k => k === 'mujer' ? 'Mujer' : k === 'hombre' ? 'Hombre' : k === 'otro' ? 'Otro' : 'No consta';

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
function memCargarTextos(){ let t = memTextosDefecto(); try { const g = JSON.parse(localStorage.getItem('memoria-textos') || 'null'); if(g) t = Object.assign(t, g); } catch(e){} return t; }

// ← 02-intranet.js
function memGuardarTextos(){
  const t = {}; ['destinatario', 'proyecto', 'presentacion', 'objetivos', 'actividades', 'conclusiones'].forEach(k => { const el = document.getElementById('mem-' + k); if(el) t[k] = el.value; });
  try { localStorage.setItem('memoria-textos', JSON.stringify(t)); } catch(e){}
  return t;
}

// ← 02-intranet.js
function memRango(){
  const m = window.__mem;
  if(m.anio === 'rango' && m.desde && m.hasta) return { desde: m.desde, hasta: m.hasta };
  if(m.anio === 'todo') return { desde: '1990-01-01', hasta: isoLocal(), todo: true };
  const a = m.anio && m.anio !== 'rango' ? m.anio : String(new Date().getFullYear());
  const hoy = isoLocal();
  return { desde: a + '-01-01', hasta: (a + '-12-31') < hoy ? a + '-12-31' : hoy };
}

// ← 02-intranet.js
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

// ← 02-intranet.js
function memEnRango(f, desde, hasta){ if(!f) return false; const d = String(f).slice(0, 10); return d >= desde && d <= hasta; }

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
function memTablaHtml(cab, filas){ return `<table class="mem-tabla"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map((c, i) => `<td${i ? ' class="num"' : ''}>${escAttr(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }

// ← 02-intranet.js
function memTextoHtml(t){ return escAttr(t || '').split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join(''); }

// ← 02-intranet.js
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

// ← 02-intranet.js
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

// ← 02-intranet.js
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
;window.__modulosListos && window.__modulosListos('informes');
