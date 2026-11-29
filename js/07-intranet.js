// ================= VISITA GUIADA (globos naranjas que señalan cada parte de la pantalla) · v235 =================
// Cada paso: { sel: 'selector CSS', txt: 'texto del elemento (opcional)', es, ca }. Si el elemento no está en pantalla, el paso se salta.
const TOURS = {
  panel: { titulo: ['Inicio', 'Inici'], pasos: [
    { sel: '.sidebar nav', es: 'Este es el <b>menú</b>. Desde aquí llegas a todas las partes de la intranet.', ca: 'Aquest és el <b>menú</b>. Des d\'aquí arribes a totes les parts de la intranet.', lado: 'der' },
    { sel: '.sn-acc', txt: 'Fichar', es: 'Lo primero del día: <b>fichar la entrada</b>. Sin fichar no se puede trabajar.', ca: 'El primer del dia: <b>fitxar l\'entrada</b>. Sense fitxar no es pot treballar.' },
    { sel: '.sn-ic', txt: '🔔', es: 'La <b>campana</b>: alertas de personas que piden ayuda o cita. Mírala al empezar.', ca: 'La <b>campana</b>: alertes de persones que demanen ajuda o cita. Mira-la en començar.' },
    { sel: '.sn-ic', txt: '📅', es: 'Tus <b>citas</b> de hoy y de los próximos días.', ca: 'Les teves <b>cites</b> d\'avui i dels propers dies.' },
    { sel: '#topbar-search-input', es: '<b>Busca a una persona</b> por nombre, DNI o teléfono.', ca: '<b>Cerca una persona</b> pel nom, el DNI o el telèfon.' },
    { sel: '.sn-cta', es: 'Pulsa aquí para <b>dar una cita</b> o buscar a una persona.', ca: 'Prem aquí per <b>donar una cita</b> o cercar una persona.' },
    { sel: '.sn-acc', txt: 'Nueva atención|Nova atenció', es: 'Para <b>registrar una atención</b> nueva.', ca: 'Per <b>registrar una atenció</b> nova.' },
    { sel: '.sn-acc', txt: 'Personas|Persones', es: 'Todas las <b>fichas de las personas</b> usuarias.', ca: 'Totes les <b>fitxes de les persones</b> usuàries.' },
    { sel: '#plg-fichas-pend', es: '<b>Fichas incompletas</b>: personas a las que les faltan datos. Pulsa «✏️ Completar».', ca: '<b>Fitxes incompletes</b>: persones a qui falten dades. Prem «✏️ Completar».' },
    { sel: '#jor-btn', es: '<b>Mi jornada</b>: los pasos del día. Si te pierdes, ábrela y pulsa «Llévame».', ca: '<b>La meva jornada</b>: els passos del dia. Si et perds, obre-la i prem «Porta-m\'hi».' },
    { sel: '.asistente-btn', es: 'El <b>asistente</b>: pregúntale cómo se hace algo.', ca: 'L\'<b>assistent</b>: pregunta-li com es fa alguna cosa.' }
  ]},
  aulavirtual: { titulo: ['Aula Virtual', 'Aula Virtual'], pasos: [
    { sel: '#screen-aulavirtual nav.cmp-menu', es: 'Como puedes observar, el <b>menú del Aula</b> está a la izquierda. Desde aquí accedes a las distintas áreas.', ca: 'Com pots observar, el <b>menú de l\'Aula</b> és a l\'esquerra. Des d\'aquí accedeixes a les diferents àrees.', lado: 'der' },
    { sel: '.av-tab', txt: 'Cursos', es: 'Al entrar ves <b>todos los cursos</b>. Desde aquí accedes directamente a su contenido.', ca: 'En entrar veus <b>tots els cursos</b>. Des d\'aquí accedeixes directament al contingut.' },
    { sel: '.av-tab', txt: 'Calendario|Calendari', es: 'El <b>calendario</b> de las clases y las fechas de entrega.', ca: 'El <b>calendari</b> de les classes i les dates de lliurament.' },
    { sel: '.av-tab', txt: 'Mensajes|Missatges', es: 'Los <b>mensajes</b> con el alumnado y el equipo docente.', ca: 'Els <b>missatges</b> amb l\'alumnat i l\'equip docent.' },
    { sel: '.av-tab', txt: 'Calificaciones|Qualificacions', es: 'Las <b>calificaciones</b> y el progreso de cada persona.', ca: 'Les <b>qualificacions</b> i el progrés de cada persona.' },
    { sel: '.av-tab', txt: 'Crear', es: 'Para <b>crear</b> un curso, una clase o un contenido nuevo.', ca: 'Per <b>crear</b> un curs, una classe o un contingut nou.' },
    { sel: '#av-q', es: '<b>Busca</b> un curso por su nombre.', ca: '<b>Cerca</b> un curs pel seu nom.' },
    { sel: '.av-filtro', txt: 'Favoritos|Preferits', es: 'Filtra: <b>favoritos</b>, ciudadanía o equipo.', ca: 'Filtra: <b>preferits</b>, ciutadania o equip.' },
    { sel: '.cmp-pri', es: 'Pulsa aquí para acceder a los <b>contenidos</b> del curso.', ca: 'Prem aquí per accedir als <b>continguts</b> del curs.' },
    { sel: '.cmp-star', es: 'Marca la <b>estrella</b> para tener el curso en favoritos.', ca: 'Marca l\'<b>estrella</b> per tenir el curs als preferits.' },
    { sel: '.cmp-der h3, #screen-aulavirtual h3', txt: 'Tareas pendientes|Tasques pendents', es: '<b>Tareas pendientes</b>: entregas por revisar y clases de hoy.', ca: '<b>Tasques pendents</b>: lliuraments per revisar i classes d\'avui.' }
  ]}
};
Object.assign(TOURS, {
  persona: { titulo: ['Ficha de la persona', 'Fitxa de la persona'], pasos: [
    { sel: '#screen-persona .m3-nom', es: 'Esta es la <b>ficha de la persona</b>: su nombre, teléfono y técnico responsable, siempre arriba.', ca: 'Aquesta és la <b>fitxa de la persona</b>: el nom, el telèfon i el tècnic responsable, sempre a dalt.' },
    { sel: '#screen-persona .m3-chip.aviso', es: 'Los <b>avisos</b> te dicen qué le falta. Púlsalos y te llevan a completarlo.', ca: 'Els <b>avisos</b> et diuen què li falta. Prem-los i et porten a completar-ho.' },
    { sel: '#screen-persona .m4-kpi', es: 'Sus <b>números</b>: atenciones, actuaciones, trámites abiertos y la próxima cita.', ca: 'Els seus <b>números</b>: atencions, actuacions, tràmits oberts i la propera cita.' },
    { sel: '#screen-persona .m4-at', es: 'A la izquierda, la <b>ficha de atención</b>. Rellénala y pulsa <b>💾 Guardar</b>.', ca: 'A l\'esquerra, la <b>fitxa d\'atenció</b>. Omple-la i prem <b>💾 Desar</b>.', lado: 'der' },
    { sel: '#screen-persona .m4-ac', es: 'A la derecha, las <b>actuaciones</b>: todo lo que se hace por ella, en orden.', ca: 'A la dreta, les <b>actuacions</b>: tot el que es fa per ella, en ordre.' },
    { sel: '#screen-persona .m3-pri', es: 'Para apuntar un <b>trámite o una actuación</b> nueva. Si te ha ayudado otro técnico, añádelo ahí.', ca: 'Per apuntar un <b>tràmit o una actuació</b> nova. Si t\'ha ajudat un altre tècnic, afegeix-lo allà.' },
    { sel: '#screen-persona button', txt: 'Nueva cita|Nova cita', es: 'Antes de que se vaya, dale la <b>próxima cita</b>.', ca: 'Abans que marxi, dona-li la <b>propera cita</b>.' },
    { sel: '#screen-persona .ptab-btn', es: 'Las <b>pestañas</b>: actuaciones, citas, documentos, datos personales e historial.', ca: 'Les <b>pestanyes</b>: actuacions, cites, documents, dades personals i historial.' },
    { sel: '#screen-persona h3', txt: 'Acceso a Logos Acompanya|Accés a Logos Acompanya', es: 'Su <b>acceso a Logos Acompanya</b>. Si no tiene teléfono, se hace el alta presencial.', ca: 'El seu <b>accés a Logos Acompanya</b>. Si no té telèfon, es fa l\'alta presencial.' },
    { sel: '#tecnico-responsable-select', es: 'El <b>técnico responsable</b>. Si no tiene, se te asigna solo al guardar.', ca: 'El <b>tècnic responsable</b>. Si no en té, se t\'assigna sol en desar.' }
  ]},
  personas: { titulo: ['Personas usuarias', 'Persones usuàries'], pasos: [
    { sel: '#personas-buscar', es: '<b>Busca</b> por nombre, DNI o teléfono. ¿No aparece? Hazle el alta presencial.', ca: '<b>Cerca</b> pel nom, el DNI o el telèfon. No hi surt? Fes-li l\'alta presencial.' },
    { sel: '#personas-pestanas', es: 'Ordénalas <b>por fecha de alta</b>, de la A a la Z o mira las estadísticas.', ca: 'Ordena-les <b>per data d\'alta</b>, de l\'A a la Z o mira\'n les estadístiques.' },
    { sel: '#screen-personas .aviso-at', es: '<b>⚠️ Sin ficha de atención</b>: pulsa y la haces directamente.', ca: '<b>⚠️ Sense fitxa d\'atenció</b>: prem i la fas directament.' },
    { sel: '#screen-personas .link-btn', txt: '^Ver$|^Veure$', es: 'Pulsa <b>Ver</b> para abrir su ficha.', ca: 'Prem <b>Veure</b> per obrir la seva fitxa.' },
    { sel: '#screen-personas .link-btn', txt: 'Excel', es: 'Descarga la lista en <b>Excel o PDF</b>.', ca: 'Descarrega la llista en <b>Excel o PDF</b>.' }
  ]},
  miespacio: { titulo: ['Mi espacio', 'El meu espai'], pasos: [
    { sel: '#screen-miespacio .hero-title', es: '<b>Tu espacio</b>: lo tuyo del día, en una sola pantalla.', ca: '<b>El teu espai</b>: el teu del dia, en una sola pantalla.' },
    { sel: '#screen-miespacio h3', txt: 'Fichaje de hoy|Fitxatge d', es: 'Tu <b>fichaje</b>: entrada y salida. Si algo falla, «🆘 ¿Algún problema con el fichaje?».', ca: 'El teu <b>fitxatge</b>: entrada i sortida. Si alguna cosa falla, «🆘 Algun problema amb el fitxatge?».' },
    { sel: '#screen-miespacio .primary-btn', txt: 'Empezar ahora|Començar ara', es: 'Las <b>salas</b>: pulsa «Empezar ahora» al entrar en una con una persona, o resérvala.', ca: 'Les <b>sales</b>: prem «Començar ara» en entrar-hi amb una persona, o reserva-la.' }
  ]},
  gestionpersonal: { titulo: ['Recursos Humanos', 'Recursos Humans'], pasos: [
    { sel: '#screen-gestionpersonal nav.cmp-menu', es: 'El <b>menú de RRHH</b>: «Lo mío» (nóminas, vacaciones, horario) y, si gestionas, «Recursos Humanos».', ca: 'El <b>menú de RRHH</b>: «El meu» (nòmines, vacances, horari) i, si gestiones, «Recursos Humans».', lado: 'der' },
    { sel: '#screen-gestionpersonal nav.cmp-menu summary', es: 'Cada grupo se <b>abre y se cierra</b>: así las listas largas no estorban.', ca: 'Cada grup s\'<b>obre i es tanca</b>: així les llistes llargues no molesten.' }
  ]}
});
let __tour = null;
function tourElemento(p){
  let lista = [];
  try { lista = Array.from(document.querySelectorAll(p.sel)); } catch(e){}
  const vis = el => el && el.offsetParent !== null && el.getBoundingClientRect().width > 0;
  if(p.txt){ const re = new RegExp(p.txt, 'i'); lista = lista.filter(el => re.test(el.textContent || '')); }
  return lista.find(vis) || null;
}
function tourVisto(n){ try { return !!localStorage.getItem('logos_tour_' + n + '_' + (CURRENT_USER ? CURRENT_USER.id : '')); } catch(e){ return true; } }
function tourMarcarVisto(n){ try { localStorage.setItem('logos_tour_' + n + '_' + (CURRENT_USER ? CURRENT_USER.id : ''), '1'); } catch(e){} }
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
function tourTeclas(e){ if(!__tour) return; if(e.key === 'Escape') tourCerrar(); else if(e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); tourMover(1); } else if(e.key === 'ArrowLeft') tourMover(-1); }
function tourMover(d){
  if(!__tour) return;
  const n = __tour.i + d;
  if(n >= __tour.pasos.length){ tourCerrar(); return; }
  if(n < 0) return;
  __tour.i = n; tourPintar();
}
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
function tourCerrar(silencio){
  if(__tour && !silencio) tourMarcarVisto(__tour.nombre);
  __tour = null;
  const ov = document.getElementById('tour-ov'); if(ov) ov.remove();
  document.removeEventListener('keydown', tourTeclas);
  window.removeEventListener('resize', tourPintar);
}
function tourPantallaActual(){ const a = document.querySelector('.screen.active'); const n = a ? a.id.replace('screen-', '') : ''; return TOURS[n] ? n : null; }
// Primera vez en cada pantalla: la visita empieza sola (una vez por persona)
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
// Botón «🎯 Visita guiada» en cada pantalla con visita
function tourBoton(nombre, host, antes){
  if(!host || host.querySelector('.tour-lanzar')) return;
  const b = document.createElement('button'); b.className = 'tour-lanzar'; b.type = 'button';
  b.innerHTML = '🎯 ' + acL('Visita guiada', 'Visita guiada'); b.onclick = () => tourIniciar(nombre);
  if(antes) host.insertBefore(b, antes); else host.appendChild(b);
}
(function(){
  const envolver = (fn, nombre, ponerBoton) => {
    const o = window[fn]; if(typeof o !== 'function') return;
    window[fn] = async function(){ const r = await o.apply(this, arguments); try { ponerBoton(); tourAuto(nombre); } catch(e){} return r; };
  };
  envolver('renderPanelGeneral', 'panel', () => {
    const cta = document.querySelector('#screen-panel .sn-cta');
    if(cta && cta.parentElement) tourBoton('panel', cta.parentElement);
  });
  const conBoton = (nombre, sel) => () => { const h = document.querySelector(sel); if(h) tourBoton(nombre, h, h.firstChild); };
  envolver('renderPersonasScreen', 'personas', conBoton('personas', '#screen-personas #personas-content'));
  envolver('renderMiEspacio', 'miespacio', conBoton('miespacio', '#screen-miespacio #miespacio-content'));
  envolver('renderGestionPersonal', 'gestionpersonal', () => {});
  envolver('verPersonaStaff', 'persona', () => { const h = document.querySelector('#screen-persona .m3-nom'); if(h && h.parentElement) tourBoton('persona', h.parentElement); });
  envolver('renderAulaVirtualScreen', 'aulavirtual', () => {
    const como = Array.from(document.querySelectorAll('#screen-aulavirtual .cmp-mi')).find(x => /funciona/i.test(x.textContent));
    if(como && como.parentElement) tourBoton('aulavirtual', como.parentElement, como.nextSibling);
  });
})();
