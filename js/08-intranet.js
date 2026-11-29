// =====================================================================================================
// PROYECTO RAÍCES: RECONEXIÓN FAMILIAR (Jóvenes en acción) · v238 · SQL-84
// Familias (2 personas adultas + 3 menores), consentimiento (con Logos como responsable), fichas de presencia
// y actuación, evaluación inicial/final con puntuación automática. Solo lo ve el equipo del proyecto.
// =====================================================================================================








window.__raicesMiembro = false;













// ---------- impacto de Raíces (solo cifras agregadas; las mismas que ve el panel de Impacto) ----------







// ---------- equipo ----------




// ---------- familias ----------
















// ---------- consentimiento ----------






// ---------- firma en el móvil con QR (SQL-87) ----------






// ---------- salida / baja ----------




// ---------- evaluación ----------



// Guion de la entrevista (del documento «Evaluación final» de Raíces): apertura, tiempos, criterios, comprobaciones y cierre


// ---------- Modo entrevista: una afirmación por pantalla, botones de colores, progreso, Anterior/Siguiente ----------
// Escribe en los mismos desplegables de la tabla (select.ra-v), así la puntuación y el guardado no cambian.





















// =====================================================================================================
// EVALUACIÓN DE IMPACTO LOGOS · Jóvenes en acción y Proyectos · v243 · SQL-85
// Mismas preguntas que la evaluación final que ya teníamos (bienestar adultos, bienestar menores, inclusión
// social, cohesión familiar), pero de Logos. Tres momentos: ENTRADA (antes), SALIDA (tras) y SEGUIMIENTO
// (unos 6 meses después) para ver si el cambio se mantiene. Entrevista pantalla a pantalla y panel de impacto.
// =====================================================================================================
const EV_SEG_MESES = 6;
const EV_MOM = {
  a: ['ANTES', 'Entrada', 'Cómo estaba justo antes de empezar', 'ABANS', 'Entrada', 'Com estava just abans de començar'],
  t: ['TRAS', 'Salida', 'Cómo está ahora, al terminar', 'DESPRÉS', 'Sortida', 'Com està ara, en acabar'],
  s: ['SEGUIMIENTO', 'Seguimiento', `Cómo está ahora, unos ${EV_SEG_MESES} meses después de terminar`, 'SEGUIMENT', 'Seguiment', `Com està ara, uns ${EV_SEG_MESES} mesos després d'acabar`]
};


let __ev = { ctx: null, lista: [], evals: {}, sql: true, cur: null };

// Las preguntas son las de la evaluación que ya teníamos; donde decía «Raíces» ahora sale el programa





// Puntuación: misma regla que la evaluación de partida (media de ítems válidos, no computa si faltan más de 2, mejora relativa ≥ 15 %)






// ---------- Panel de impacto (resumen de todas las evaluaciones de un programa o proyecto) ----------


// ---------- Ficha de evaluación (pantalla completa) ----------
// base = { clave, contexto, proyecto_id, ref_id, nombre, programa, sujetos:{adultos,menores}, bloques }













// ---------- Entrevista pantalla a pantalla (entrada, salida, seguimiento o retrospectiva) ----------
let __evEnt = null;



   // retrospectiva: primero «ahora», después «antes»










// ---------- Contacto con la familia (teléfono / WhatsApp): se puede apuntar como actuación ----------
// Así cuenta en las cifras de la Intranet y la familia lo ve en «Mi historial con Logos» (Logos Acompanya).

// ---------- Evaluación de impacto → actuación en el historial (una por momento: entrada, salida, seguimiento) ----------


// ---------- Jóvenes en acción: pestaña «Evaluación e impacto» (una evaluación por familia) ----------
// Los menores NO aparecen con su nombre en la evaluación: «Familia X» y «Menor 1», «Menor 2»…





// ---------- Proyectos: sección «Evaluación e impacto» dentro de cada proyecto (una por persona beneficiaria) ----------



// =====================================================================================================
// FAMILIAS DE LOGOS · v245 — un solo apartado con todas las familias: las de Jóvenes en acción y las de
// Raíces. Si una familia está en los dos (mismo teléfono), sale una sola vez con los dos programas.
// Los menores no salen con su nombre: solo cuántos son.
// =====================================================================================================

// ---------- Familias: técnicos asignados (v246 · SQL-86) ----------
// Cada técnico ve solo las familias que tiene asignadas (si se comparten, las ven todos los asignados).
// La administración las ve todas y es quien asigna.
window.__famAsig = null;   // null = aún sin SQL-86 (se mantiene lo de antes); objeto = { 'jovenes:<id>': [emails] }
window.__famMias = new Set();

// ¿Puedo ver esta familia? (administración: todas; resto: solo las asignadas; sin SQL-86: como antes)
function famVeo(clave, sinSqlPorDefecto){ if(IS_ADMIN) return true; if(!window.__famAsig) return !!sinSqlPorDefecto; return window.__famMias.has(clave); }
function famTieneAlguna(){ return window.__famMias && window.__famMias.size > 0; }





const famTel = t => String(t || '').replace(/\D/g, '').slice(-9);



// ---------- enganches: menú, entrada, Jóvenes en acción ----------
(function(){
  const ip = window.impRenderPanel;
  if(typeof ip === 'function') window.impRenderPanel = async function(cuerpo){
    const r = await ip.apply(this, arguments);
    try {
      const st = window.__imp || {};
      if(!st.programa || st.programa === 'juventud'){
        const anc = document.getElementById('imp-auto');
        if(anc && !document.getElementById('imp-raices')){ anc.insertAdjacentHTML('afterend', '<div id="imp-raices"></div>'); const g = impRango(); raImpactoPintar('imp-raices', g.desde, g.hasta, false); }
      }
    } catch(e){}
    return r;
  };
  const o = window.entrarIntranet;
  if(typeof o === 'function') window.entrarIntranet = async function(){ const r = await o.apply(this, arguments); try { await raicesComprobar(); } catch(e){} try { await famCargarAsig(); } catch(e){} return r; };
  // Raíces (familias) entra por «Proyectos»: tarjeta arriba de la lista y botón dentro del proyecto «Arrels / Raíces»
  const raPuede = () => !!(window.__raicesMiembro || IS_ADMIN);
  const raTarjeta = () => `<div class="ra-pj-card"><div><div class="ra-sup">🌳 ${acL('Proyecto con familias', 'Projecte amb famílies')} · FSE+</div><strong>Proyecto Raíces: Reconexión Familiar</strong>
      <small>${acL('Familias (2 personas adultas + 3 menores), consentimiento, actuaciones y evaluación final. Solo lo ve el equipo del proyecto.', 'Famílies (2 persones adultes + 3 menors), consentiment, actuacions i avaluació final. Només ho veu l\'equip del projecte.')}</small></div>
      <button class="primary-btn" style="margin:0;width:auto;" onclick="showScreen('raices');renderRaices('familias')">👨‍👩‍👧 ${acL('Abrir familias', 'Obrir famílies')}</button></div>`;
  const rp = window.renderProyectosScreen;
  if(typeof rp === 'function') window.renderProyectosScreen = async function(){ const r = await rp.apply(this, arguments);
    try { if(raPuede()){ const c = document.getElementById('proyectos-content'); if(c && !c.querySelector('.ra-pj-card')) c.insertAdjacentHTML('afterbegin', raTarjeta()); } } catch(e){}
    try { if(IS_ADMIN || IS_JOVENES){ const c = document.getElementById('proyectos-content'); if(c && !c.querySelector('.ja-pj-card')) c.insertAdjacentHTML('afterbegin', `<div class="ra-pj-card ja-pj-card"><div><div class="ra-sup">🌱 ${acL('Programa de Logos', 'Programa de Logos')}</div><strong>Jóvenes en acción</strong>
      <small>${acL('Actividades, familias y menores, salidas y la evaluación de impacto (entrada, salida y seguimiento).', 'Activitats, famílies i menors, sortides i l\'avaluació d\'impacte (entrada, sortida i seguiment).')}</small></div>
      <div class="ra-fila"><button class="primary-btn" style="margin:0;width:auto;" onclick="showScreen('jovenes');renderJovenesScreen('impacto')">📈 ${acL('Evaluación e impacto', 'Avaluació i impacte')}</button><button class="m4-btn" onclick="showScreen('jovenes');renderJovenesScreen('actividades')">🌱 ${acL('Abrir', 'Obrir')}</button></div></div>`); } } catch(e){}
    return r; };
  const vp = window.verProyecto;
  if(typeof vp === 'function') window.verProyecto = async function(id){ const r = await vp.apply(this, arguments);
    try { await evProyectoSeccion(id); } catch(e){}
    try { if(raPuede()){ const { data } = await sb.from('proyectos').select('nombre').eq('id', id).maybeSingle(); const w = document.getElementById('proyecto-detalle-wrap');
      if(data && /arrels|ra[ií]ces/i.test(data.nombre || '') && w && !w.querySelector('.ra-pj-card')) w.insertAdjacentHTML('afterbegin', raTarjeta()); } } catch(e){}
    return r; };
  const j = window.jaiTabsHtml;
  if(typeof j === 'function') window.jaiTabsHtml = function(){ const h = j.apply(this, arguments);
    return (window.__raicesMiembro || IS_ADMIN) ? h.replace(/<\/div>\s*$/, `<button class="imp-tab" onclick="showScreen('raices');renderRaices('familias')">🌳 Raíces</button></div>`) : h; };
})();
