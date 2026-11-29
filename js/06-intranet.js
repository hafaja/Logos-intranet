// ================= AVISO «NO HAS GUARDADO» en la ficha de atención y en la actuación (v233) =================
// Si se escribe algo en la ficha (atención) o en el panel de la actuación y se intenta salir sin pulsar «Guardar»,
// sale un aviso con dos opciones: volver a guardar o salir sin guardar.
window.__sinGuardar = { atencion: false, actuacion: false };
let __avisosN = 0;
// v249: solo cuentan los avisos de ERROR. Los de «✅ guardado correctamente» no (antes, al guardar bien, el aviso de
// «¿Has olvidado guardar?» seguía saliendo porque el mensaje de éxito contaba como error).
const SG_EXITO = /^\s*✅|correctament|^\s*(Guardad|Desad|Desat)/i;
(function(){ const al = window.alert; window.alert = function(m){ if(!SG_EXITO.test(String(m == null ? '' : m))) __avisosN++; return al.apply(this, arguments); }; })();
function sgZona(el){
  if(!el || !el.closest) return null;
  if(el.closest('.m3-panel, .ra-modal')) return 'actuacion';
  if(el.closest('#screen-raices')) return 'atencion';
  if(el.closest('#screen-persona, #screen-atencion')) return 'atencion';
  return null;
}
function sgIgnorar(el){
  const id = (el.id || '') + ' ' + (el.name || '');
  return el.type === 'search' || /buscar|busca|filtro|filtre|search/i.test(id) || el.hasAttribute('data-no-sucio');
}
['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
  const el = e.target; if(!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || sgIgnorar(el)) return;
  const z = sgZona(el); if(z) window.__sinGuardar[z] = true;
}, true));
// botones de opción del formulario (resultado, tipo…) cuentan como cambio
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('button'); if(!b) return;
  const z = sgZona(b); if(!z) return;
  const txt = b.textContent || '';
  if(/Guardar|Desar|💾/.test(txt) || b.hasAttribute('data-guardar')){
    // al guardar: si en 2 s no ha salido ningún aviso de error, se da por guardado
    const n0 = __avisosN; window.__sgGuardando = true;
    setTimeout(() => { window.__sgGuardando = false; if(__avisosN === n0) window.__sinGuardar[z] = false; }, 2000);
    return;
  }
  if(b.classList.contains('resultado-btn') || b.closest('#m3-tipos')) window.__sinGuardar[z] = true;
}, true);
function sgHay(zona){ return zona ? window.__sinGuardar[zona] : (window.__sinGuardar.atencion || window.__sinGuardar.actuacion); }
function sgLimpiar(zona){ if(zona) window.__sinGuardar[zona] = false; else window.__sinGuardar = { atencion: false, actuacion: false }; }
// Ventana del aviso. continuar() = lo que se iba a hacer (salir)
function sgAviso(zona, continuar){
  const ca = LANG_I === 'ca', z = zona || (window.__sinGuardar.actuacion ? 'actuacion' : 'atencion');
  const que = z === 'actuacion' ? acL('la actuación', 'l\'actuació') : acL('la ficha de atención', 'la fitxa d\'atenció');
  let ov = document.getElementById('sg-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'sg-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja" role="alertdialog" aria-modal="true">
    <div class="sg-ic">⚠️</div>
    <h3>${acL('¿Has olvidado guardar?', 'Has oblidat desar?')}</h3>
    <p>${acL(`Has escrito en <strong>${que}</strong> y todavía <strong>no lo has guardado</strong>. Si sales ahora, se perderá.`, `Has escrit a <strong>${que}</strong> i encara <strong>no ho has desat</strong>. Si surts ara, es perdrà.`)}</p>
    <button class="primary-btn" id="sg-volver">💾 ${acL('Volver y guardar', 'Tornar i desar')}</button>
    <button class="link-btn sg-salir" id="sg-salir">${acL('Salir sin guardar', 'Sortir sense desar')}</button></div>`;
  document.body.appendChild(ov);
  document.getElementById('sg-volver').onclick = () => {
    ov.remove();
    const sel = z === 'actuacion' ? '.m3-panel [onclick*="m3GuardarActuacion"], .m3-panel .primary-btn' : '#screen-persona [data-guardar="atencion"], #screen-atencion [data-guardar="atencion"], #at-save-btn';
    try { jorSenalar(sel); } catch(e){ const b = document.querySelector(sel); if(b) b.scrollIntoView({ block: 'center' }); }
  };
  document.getElementById('sg-salir').onclick = () => { ov.remove(); sgLimpiar(z === 'actuacion' ? 'actuacion' : null); continuar(); };
  setTimeout(() => { const b = document.getElementById('sg-volver'); if(b) b.focus(); }, 30);
}
// Salir de la pantalla de la ficha
(function(){
  const o = window.showScreen; if(typeof o !== 'function') return;
  window.showScreen = function(name){
    const act = document.querySelector('.screen.active'), desde = act ? act.id : '';
    const saliendo = (desde === 'screen-persona' || desde === 'screen-atencion' || desde === 'screen-raices') && ('screen-' + name) !== desde;
    if(saliendo && sgHay() && !window.__sgGuardando && name !== 'login'){
      const args = arguments, self = this;
      sgAviso(null, () => o.apply(self, args));
      return;
    }
    if(saliendo) sgLimpiar();
    return o.apply(this, arguments);
  };
})();
// Cerrar el panel de la actuación
(function(){
  const o = window.m3CerrarActuacion; if(typeof o !== 'function') return;
  window.m3CerrarActuacion = function(){
    if(sgHay('actuacion') && !window.__sgGuardando){ const args = arguments, self = this; sgAviso('actuacion', () => o.apply(self, args)); return; }
    sgLimpiar('actuacion'); return o.apply(this, arguments);
  };
})();
// Abrir otra persona con cambios sin guardar
(function(){
  const o = window.verPersonaStaff; if(typeof o !== 'function') return;
  window.verPersonaStaff = function(id){
    const otra = String(id) !== String(window.__sgPersona || '');
    if(otra && sgHay() && !window.__sgGuardando){ const args = arguments, self = this; return new Promise(res => sgAviso(null, () => res(o.apply(self, args)))); }
    if(otra) sgLimpiar();
    window.__sgPersona = id;
    return o.apply(this, arguments);
  };
})();
// Guardado correcto: se limpia
['guardarAtencion', 'm3GuardarActuacion'].forEach(nombre => {
  const o = window[nombre]; if(typeof o !== 'function') return;
  const zona = nombre === 'guardarAtencion' ? 'atencion' : 'actuacion';
  const w = async function(){ const n0 = __avisosN, e0 = document.querySelectorAll('.auth-error').length; window.__sgGuardando = true;
    try { const r = await o.apply(this, arguments);
      if(__avisosN === n0 && document.querySelectorAll('.auth-error').length <= e0){ sgLimpiar(zona); setTimeout(() => sgLimpiar(zona), 400); }   // también tras volver a abrir la ficha ya guardada
      return r; } finally { window.__sgGuardando = false; } };
  Object.assign(w, o); window[nombre] = w;
});
// Datos de la persona guardados bien → tampoco hay nada pendiente en la ficha
(function(){
  const o = window.guardarDatosPersonaStaff; if(typeof o !== 'function') return;
  const w = async function(){ const r = await o.apply(this, arguments); if(r === true){ sgLimpiar('atencion'); setTimeout(() => sgLimpiar('atencion'), 400); } return r; };
  Object.assign(w, o); window.guardarDatosPersonaStaff = w;
})();
// Cerrar la pestaña o recargar
window.addEventListener('beforeunload', e => { if(sgHay()){ e.preventDefault(); e.returnValue = ''; return ''; } });
