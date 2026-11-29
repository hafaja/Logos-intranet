// ================= SOLO DESDE EL ORDENADOR (v232) =================
// La intranet se usa desde el ordenador. En el móvil o la tableta solo pueden entrar la administración y Soporte.
function esMovilOTableta(){
  try {
    const ua = navigator.userAgent || '';
    if(/Android|iPhone|iPod|iPad|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return true;
    if(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true;          // iPad que se presenta como Mac
    if(navigator.userAgentData && navigator.userAgentData.mobile) return true;
    // v270: móvil en «versión de escritorio» (o con lápiz, que cuenta como puntero fino): pantalla táctil y pequeña
    // v275: 1000 y no 1100 — un portátil táctil con el zoom de Windows al 125 % (1366×768 → 1093×614) no es un móvil
    if(navigator.maxTouchPoints > 0 && Math.max(screen.width, screen.height) < 1000) return true;
    const fino = window.matchMedia && matchMedia('(any-pointer: fine)').matches;   // ratón o panel táctil del portátil
    return !fino && Math.min(screen.width, screen.height) < 820;
  } catch(e){ return false; }
}
function soloOrdenadorBloquea(){
  if(!CURRENT_USER || !IS_STAFF) return false;
  const yo = window.__staffYo || {};
  if(yo.es_soporte) return false;
  // v273: con el SQL-103, solo entra desde el móvil quien tenga «📱 Móvil» marcado en Equipo (Luis, David…),
  // aunque sea administrador. Sin el SQL-103, como antes: administración sí, técnicos no.
  if('movil_permitido' in yo) return yo.movil_permitido !== true && esMovilOTableta();
  if(IS_ADMIN) return false;
  return esMovilOTableta();
}
function soloOrdenadorPintar(){
  try { showScreen('login'); toggleSidebarVisible(false); } catch(e){}
  const c = document.getElementById('login-content'); if(!c) return;
  const nombre = String(CURRENT_USER_NOMBRE || (CURRENT_USER && CURRENT_USER.email) || '').split(/[ @]/)[0];
  c.innerHTML = `<div class="mfa"><div class="mfa-ic">💻</div>
    <h3>${acL('La intranet se usa desde el ordenador', 'La intranet es fa servir des de l\'ordinador')}</h3>
    <p>${acL(`Hola, ${escAttr(nombre)}. Logos Intranet solo funciona en los <strong>ordenadores de la oficina</strong>. En el móvil o la tableta solo puede entrar la administración.`, `Hola, ${escAttr(nombre)}. Logos Intranet només funciona als <strong>ordinadors de l'oficina</strong>. Al mòbil o a la tauleta només hi pot entrar l'administració.`)}</p>
    <p class="mfa-pie">${acL('Si necesitas algo urgente, llama a la oficina o habla con la administración.', 'Si necessites alguna cosa urgent, truca a l\'oficina o parla amb l\'administració.')}</p>
    <button class="primary-btn" onclick="soloOrdenadorSalir()">${acL('Salir', 'Sortir')}</button></div>`;
  document.body.classList.add('solo-ordenador');
  setTimeout(() => { try { c.scrollIntoView({ block: 'start' }); } catch(e){} }, 50);
}
async function soloOrdenadorSalir(){ try { await sb.auth.signOut(); } catch(e){} location.reload(); }

// ================= MI JORNADA: guía de trabajo paso a paso (v232) =================
// Botón fijo «🧭 Mi jornada» con los pasos del día. Cada paso se marca solo cuando se hace, y «Llévame» lleva
// a la pantalla y señala el botón. Se guarda por persona y por día en este navegador.
const JOR_PASOS = [
  { id: 'entrar',  i: '🔑', es: 'Entrar en la intranet', ca: 'Entrar a la intranet', d_es: 'Ya está: has entrado con tu correo.', d_ca: 'Fet: has entrat amb el teu correu.' },
  { id: 'fichar',  i: '⏱️', es: 'Fichar la entrada', ca: 'Fitxar l\'entrada', d_es: 'Sin fichar no se puede trabajar en la intranet.', d_ca: 'Sense fitxar no es pot treballar a la intranet.' },
  { id: 'alertas', i: '🔔', es: 'Mirar las alertas', ca: 'Mirar les alertes', d_es: 'En «Inicio», la campana 🔔: personas que piden ayuda o cita.', d_ca: 'A «Inici», la campana 🔔: persones que demanen ajuda o cita.' },
  { id: 'ficha',   i: '👤', es: 'Abrir la ficha de la persona', ca: 'Obrir la fitxa de la persona', d_es: '«👥 Personas usuarias» → busca por nombre o teléfono → ábrela. ¿No aparece? Hazle el alta presencial.', d_ca: '«👥 Persones usuàries» → cerca pel nom o el telèfon → obre-la. No hi surt? Fes-li l\'alta presencial.' },
  { id: 'atencion',i: '📝', es: 'Rellenar la ficha de atención y GUARDAR', ca: 'Omplir la fitxa d\'atenció i DESAR', d_es: 'En la ficha, lado izquierdo. Al acabar, pulsa «💾 Guardar».', d_ca: 'A la fitxa, a l\'esquerra. En acabar, prem «💾 Desar».' },
  { id: 'actuacion',i: '🗂️', es: 'Registrar la actuación y GUARDAR', ca: 'Registrar l\'actuació i DESAR', d_es: 'En la ficha: «Trámite / actuación» → «💾 Guardar». ¿Varias personas a la vez (formación, taller)? Elige «👥 Grupal».', d_ca: 'A la fitxa: «Tràmit / actuació» → «💾 Desar». Diverses persones alhora (formació, taller)? Tria «👥 Grupal».' },
  { id: 'salida',  i: '🚪', es: 'Antes de irte: fichar la salida', ca: 'Abans de marxar: fitxar la sortida', d_es: 'Con todo guardado, ficha la salida antes de apagar el ordenador.', d_ca: 'Amb tot desat, fitxa la sortida abans d\'apagar l\'ordinador.' }
];
function jorClave(){ return 'logos_jornada_' + (CURRENT_USER ? CURRENT_USER.id : '') + '_' + isoLocal(); }
function jorLeer(){ try { return JSON.parse(localStorage.getItem(jorClave()) || '{}') || {}; } catch(e){ return {}; } }
function jorMarcar(id){
  if(!CURRENT_USER) return;
  const h = jorLeer(); if(h[id]) return;
  h[id] = Date.now(); try { localStorage.setItem(jorClave(), JSON.stringify(h)); } catch(e){}
  jorPintarBoton(); if(document.getElementById('jor-panel')) jorAbrir(true);
}
function jorHecho(id, h){
  if(id === 'entrar') return true;
  if(id === 'fichar') return !!(window.__fichajeAbierto || h.fichar || h.salida);
  return !!h[id];
}
function jorVisible(){ return !!(CURRENT_USER && IS_STAFF && !IS_DOCENTE && document.body && !document.getElementById('screen-login').classList.contains('active')); }
function jorPintarBoton(){
  let b = document.getElementById('jor-btn');
  if(!jorVisible()){ if(b) b.remove(); const pn = document.getElementById('jor-panel'); if(pn) pn.remove(); return; }
  const h = jorLeer(), n = JOR_PASOS.filter(x => jorHecho(x.id, h)).length;
  if(!b){ b = document.createElement('button'); b.id = 'jor-btn'; b.className = 'jor-btn'; b.onclick = () => document.getElementById('jor-panel') ? jorCerrar() : jorAbrir(); document.body.appendChild(b); }
  const sig = JOR_PASOS.find(x => !jorHecho(x.id, h));
  b.innerHTML = `🧭 <span>${acL('Mi jornada', 'La meva jornada')}</span> <b>${n}/${JOR_PASOS.length}</b>`;
  b.title = sig ? acL('Siguiente: ', 'Següent: ') + (LANG_I === 'ca' ? sig.ca : sig.es) : acL('¡Todo hecho!', 'Tot fet!');
  b.classList.toggle('completo', !sig);
}
function jorAbrir(repintar){
  const h = jorLeer(), ca = LANG_I === 'ca';
  const sig = JOR_PASOS.find(x => !jorHecho(x.id, h));
  let pn = document.getElementById('jor-panel');
  if(!pn){ if(repintar) return; pn = document.createElement('div'); pn.id = 'jor-panel'; pn.className = 'jor-panel'; document.body.appendChild(pn); }
  pn.innerHTML = `<div class="jor-cab"><strong>🧭 ${acL('Mi jornada en la intranet', 'La meva jornada a la intranet')}</strong><button class="jor-x" onclick="jorCerrar()" aria-label="${acL('Cerrar', 'Tancar')}">✕</button></div>
    <p class="jor-sub">${acL('Sigue los pasos en orden. Se marcan solos cuando los haces. Si te pierdes, pulsa «Llévame».', 'Segueix els passos en ordre. Es marquen sols quan els fas. Si et perds, prem «Porta-m\'hi».')}</p>
    <ol class="jor-lista">${JOR_PASOS.map((x, k) => { const ok = jorHecho(x.id, h), act = sig && sig.id === x.id;
      return `<li class="${ok ? 'ok' : ''}${act ? ' act' : ''}"><span class="jor-n">${ok ? '✓' : k + 1}</span><div><b>${x.i} ${ca ? x.ca : x.es}</b><small>${ca ? x.d_ca : x.d_es}</small>
        ${!ok && x.id !== 'entrar' ? `<button class="jor-ir" onclick="jorIr('${x.id}')">${acL('Llévame', 'Porta-m\'hi')} →</button>` : ''}</div></li>`; }).join('')}</ol>
    <div class="jor-rec"><strong>📌 ${acL('Recuerda', 'Recorda')}</strong>
      <div class="jor-rec-i"><span>🖊️</span><div><b>${acL('La persona no tiene teléfono (o no sabe usarlo)', 'La persona no té telèfon (o no el sap fer servir)')}</b><small>${acL('Hazle el <strong>alta presencial</strong> aquí, con ella delante, y que firme el consentimiento.', 'Fes-li l\'<strong>alta presencial</strong> aquí, amb ella al davant, i que signi el consentiment.')}</small><button class="jor-ir" onclick="jorIr('alta')">🖊️ ${acL('Alta presencial', 'Alta presencial')} →</button></div></div>
      <div class="jor-rec-i"><span>📅</span><div><b>${acL('Tiene teléfono', 'Té telèfon')}</b><small>${acL('Dale la <strong>próxima cita</strong> antes de que se vaya: le llega al móvil (Logos Acompanya).', 'Dona-li la <strong>propera cita</strong> abans que marxi: li arriba al mòbil (Logos Acompanya).')}</small><button class="jor-ir" onclick="jorIr('cita')">📅 ${acL('Nueva cita', 'Nova cita')} →</button></div></div>
      <div class="jor-rec-i"><span>👥</span><div><b>${acL('La habéis atendido entre varios', 'L\'heu atès entre diversos')}</b><small>${acL('En la atención o la actuación, «👥 ¿Te ha ayudado otro técnico? Añádelo».', 'A l\'atenció o l\'actuació, «👥 T\'ha ajudat un altre tècnic? Afegeix-lo».')}</small></div></div>
      <div class="jor-rec-i"><span>👤</span><div><b>${acL('Técnico responsable', 'Tècnic responsable')}</b><small>${acL('Si la persona no tiene, se te asigna sola al guardar su atención o actuación.', 'Si la persona no en té, se t\'assigna sola en desar la seva atenció o actuació.')}</small></div></div>
    </div>
    ${typeof tourPantallaActual === 'function' && tourPantallaActual() ? `<button class="tour-lanzar" style="width:100%;margin:10px 0 0;" onclick="tourIniciar(tourPantallaActual())">🎯 ${acL('Visita guiada de esta pantalla', 'Visita guiada d\'aquesta pantalla')}</button>` : ''}
    <div class="jor-pie">💡 ${acL('Regla de oro: <strong>nada se guarda solo</strong>. Antes de cambiar de pantalla o de persona, pulsa siempre «💾 Guardar».', 'Regla d\'or: <strong>res no es desa sol</strong>. Abans de canviar de pantalla o de persona, prem sempre «💾 Desar».')}</div>`;
}
function jorCerrar(){ const pn = document.getElementById('jor-panel'); if(pn) pn.remove(); }
function jorSenalar(sel, intentos){
  const el = document.querySelector(sel);
  if(!el || !el.offsetParent){ if((intentos || 0) < 12) setTimeout(() => jorSenalar(sel, (intentos || 0) + 1), 250); return; }
  try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch(e){}
  el.classList.add('jor-senal'); setTimeout(() => el.classList.remove('jor-senal'), 4500);
}
function jorMenu(target){ const b = document.querySelector('.sidebar nav button[data-target="' + target + '"]'); if(b) b.click(); }
function jorIr(id){
  jorCerrar();
  if(id === 'fichar'){ try { bloqueoPintar(); } catch(e){} jorSenalar('#bloqueo-ov button, [onclick^="ficharEntrada"]'); return; }
  if(id === 'alertas'){ jorMenu('panel'); setTimeout(() => { try { pgBandeja('alertas'); } catch(e){} jorSenalar('.sn-ic[data-b="alertas"]'); }, 600); return; }
  if(id === 'ficha'){ jorMenu('personas'); jorSenalar('#screen-personas input[type="search"], #screen-personas input'); return; }
  if(id === 'atencion' || id === 'actuacion'){
    const enFicha = document.getElementById('screen-persona') && document.getElementById('screen-persona').classList.contains('active');
    if(!enFicha){ alert(acL('Primero abre la ficha de la persona (paso 4).', 'Primer obre la fitxa de la persona (pas 4).')); jorIr('ficha'); return; }
    jorSenalar(id === 'atencion' ? '#screen-persona [data-guardar="atencion"], #screen-persona .m4-split > :first-child' : '#screen-persona [onclick^="m3NuevaActuacion"]');
    return;
  }
  if(id === 'salida'){ jorSenalar('[onclick^="ficharSalida"]'); }
  if(id === 'alta'){ try { showScreen('altapresencial'); renderAltaPresencial(); } catch(e){} return; }
  if(id === 'cita'){ try { abrirNuevaCitaStaff(); } catch(e){ jorMenu('agenda'); } return; }
}
// Se marcan solos: se «envuelven» las funciones de cada paso (si dentro sale un aviso de error, no cuenta)
function jorEnvolver(nombre, paso, conAviso){
  const orig = window[nombre]; if(typeof orig !== 'function' || orig.__jor) return;
  const w = async function(){
    let avisos = 0; const al = window.alert;
    if(conAviso) window.alert = function(){ avisos++; return al.apply(this, arguments); };
    try { const r = await orig.apply(this, arguments); if(!conAviso || !avisos) jorMarcar(paso); return r; }
    finally { if(conAviso) window.alert = al; }
  };
  w.__jor = true; window[nombre] = w;
}
jorEnvolver('pgBandeja', 'alertas', false);
jorEnvolver('verPersonaStaff', 'ficha', false);
jorEnvolver('guardarAtencion', 'atencion', true);
jorEnvolver('m3GuardarActuacion', 'actuacion', true);
// fichar entrada / salida: se mira el estado tras refrescar el fichaje
(function(){
  const o = window.fichajeRefrescar; if(typeof o !== 'function') return;
  window.fichajeRefrescar = async function(){ const r = await o.apply(this, arguments); try { if(window.__fichajeAbierto) jorMarcar('fichar'); jorPintarBoton(); } catch(e){} return r; };
  const s = window.ficharSalida;
  if(typeof s === 'function') window.ficharSalida = async function(){ const r = await s.apply(this, arguments); try { if(!window.__fichajeAbierto) jorMarcar('salida'); } catch(e){} return r; };
})();
setInterval(() => { try { jorPintarBoton(); } catch(e){} }, 3000);
