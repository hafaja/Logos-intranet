// Módulo «admin» de Logos Intranet v327 · se carga solo cuando hace falta (fase 2)
// ← 01-intranet.js
let __vcAvisoT = 0;

// ← 01-intranet.js
function vcAviso(){ const b = document.getElementById('vc-barra'); if(!b) return; b.classList.add('vc-pulso'); clearTimeout(__vcAvisoT); __vcAvisoT = setTimeout(() => b.classList.remove('vc-pulso'), 1600); }

// ← 01-intranet.js
async function verComo(email){
  if(!IS_ADMIN || VER_COMO) return;
  const { data: p } = await sb.from('staff').select('*').eq('email', email).maybeSingle();
  if(!p){ alert(acL('No se encuentra a esta persona.', 'No es troba aquesta persona.')); return; }
  VER_COMO = { orig: CURRENT_USER, email: p.email, nombre: p.nombre || p.email };
  CURRENT_USER = Object.assign({}, CURRENT_USER, { email: p.email });
  await checkStaff();
  document.getElementById('vc-barra')?.remove();
  document.body.insertAdjacentHTML('afterbegin', `<div id="vc-barra" class="vc-barra" role="status">
    <span>👁️ ${acL('Estás viendo la intranet como', 'Estàs veient la intranet com')} <strong>${escAttr(VER_COMO.nombre)}</strong> · ${acL('solo para mirar, no se guarda nada', 'només per mirar, no es desa res')}</span>
    <button onclick="verComoSalir()">${acL('Salir y volver a mi cuenta', 'Sortir i tornar al meu compte')}</button></div>`);
  document.body.classList.add('vc-on');
  try { bloqueoPintar(); } catch(e){}
  toggleSidebarVisible(true); irAPantallaInicial();
}

// ← 01-intranet.js
async function verComoSalir(){
  if(!VER_COMO) return;
  CURRENT_USER = VER_COMO.orig; VER_COMO = null;
  document.getElementById('vc-barra')?.remove(); document.body.classList.remove('vc-on');
  await checkStaff();
  try { bloqueoPintar(); } catch(e){}
  toggleSidebarVisible(true);
  if(IS_ADMIN){ showScreen('admin'); try { renderAdministrador(); } catch(e){ irAPantallaInicial(); } } else irAPantallaInicial();
}

// ← 01-intranet.js
function logosHorarioTexto(){
  const ca = LANG_I === 'ca';
  return ca ? 'Dilluns, dimarts i dijous: 8–14 h i 16–20 h (amb cita). Dimecres: de 9 a 13:30 h sense cita prèvia (atenció al públic) i de 16 a 20 h amb cita. Divendres: 8–14 h (amb cita); tarda tancat.'
            : 'Lunes, martes y jueves: 8–14 h y 16–20 h (con cita). Miércoles: de 9 a 13:30 h sin cita previa (atención al público) y de 16 a 20 h con cita. Viernes: 8–14 h (con cita); tarde cerrado.';
}

// ← 01-intranet.js
async function staffCambiar(email, cambios){
  const r = await sb.rpc('staff_cambiar', { p_email: email, p_cambios: cambios });
  if(!r.error) return { error: null };
  if(/staff_cambiar|schema cache|could not find/i.test(r.error.message || '')) return await sb.from('staff').update(cambios).eq('email', email);
  return { error: r.error };
}

// ← 01-intranet.js
function claveModal(html, cerrable){
  cerrarClaveModal();
  const ov = document.createElement('div');
  ov.id = 'clave-overlay';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,15,20,.6);z-index:9996;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow-y:auto;';
  if(cerrable) ov.onclick = e => { if(e.target === ov) cerrarClaveModal(); };
  ov.innerHTML = `<div class="panel-card" style="background:var(--paper);width:100%;max-width:440px;margin:auto;opacity:1;transform:none;animation:none;">${html}</div>`;
  document.body.appendChild(ov);
}

// ← 01-intranet.js
function cerrarClaveModal(){ const o = document.getElementById('clave-overlay'); if(o) o.remove(); }

// ← 01-intranet.js
function abrirCambioClave(obligatorio){
  const primera = !CLAVE_CAMBIADA && !obligatorio;
  claveModal(`
    <h3 style="margin-top:0;">🔑 ${obligatorio ? acL('Elige tu nueva contraseña', 'Tria la teva nova contrasenya') : acL('Elige tu propia contraseña', 'Tria la teva pròpia contrasenya')}</h3>
    ${primera ? `<p class="subtle" style="margin:0 0 10px;">${acL('Ahora entras con la contraseña inicial que te dio la administración. Elige una que solo conozcas tú.', 'Ara entres amb la contrasenya inicial que et va donar l\'administració. Tria\'n una que només coneguis tu.')}</p>` : ''}
    <div class="field"><label>${acL('Nueva contraseña (mínimo 8 caracteres)', 'Nova contrasenya (mínim 8 caràcters)')}</label><input type="password" id="clave-nueva" autocomplete="new-password"></div>
    <div class="field"><label>${acL('Repítela', 'Repeteix-la')}</label><input type="password" id="clave-repite" autocomplete="new-password"></div>
    <div class="subtle" style="font-size:12px;">${acL('Mejor si mezcla letras y números. No la compartas con nadie.', 'Millor si barreja lletres i números. No la comparteixis amb ningú.')}</div>
    <div id="clave-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;margin:6px 0;"></div>
    <button class="primary-btn" id="clave-btn" onclick="guardarNuevaClave()">${acL('Guardar mi contraseña', 'Desar la meva contrasenya')}</button>
    ${obligatorio ? '' : `<button class="link-btn" style="display:block;margin:10px auto 0;" onclick="cerrarClaveModal()">${primera ? acL('Más tarde', 'Més tard') : acL('Cancelar', 'Cancel·lar')}</button>`}`, !obligatorio);
  setTimeout(() => { const i = document.getElementById('clave-nueva'); if(i) i.focus(); }, 80);
}

// ← 01-intranet.js
async function guardarNuevaClave(){
  const a = (document.getElementById('clave-nueva') || {}).value || '', b = (document.getElementById('clave-repite') || {}).value || '';
  const falla = txt => { const e = document.getElementById('clave-error'); if(e){ e.textContent = txt; e.style.display = ''; } };
  if(a.length < 8) return falla(acL('La contraseña tiene que tener al menos 8 caracteres.', 'La contrasenya ha de tenir almenys 8 caràcters.'));
  if(/^(.)\1+$/.test(a) || a.toLowerCase() === String(CURRENT_USER.email || '').toLowerCase()) return falla(acL('Esa contraseña es demasiado fácil de adivinar. Elige otra.', 'Aquesta contrasenya és massa fàcil d\'endevinar. Tria\'n una altra.'));
  if(a !== b) return falla(acL('Las dos contraseñas no coinciden.', 'Les dues contrasenyes no coincideixen.'));
  const btn = document.getElementById('clave-btn'); if(btn) btn.disabled = true;
  let { error } = await sb.auth.updateUser({ password: a });
  // Con la app de verificación configurada, Supabase exige el código (nivel AAL2) para cambiar la contraseña,
  // aunque la verificación esté en pausa. Se pide el código aquí mismo y se vuelve a intentar.
  if(error && /AAL2|aal2/i.test(String(error.message || ''))){
    const r = await claveVerificarCodigo();
    if(r === 'pedido'){ if(btn) btn.disabled = false; return; }   // se ha mostrado la casilla del código
    if(r === 'ok') ({ error } = await sb.auth.updateUser({ password: a }));
    else if(r) error = { message: r };
  }
  if(error){
    if(btn) btn.disabled = false;
    const m = String(error.message || '');
    return falla(/different from the old|same as the old/i.test(m) ? acL('Elige una contraseña distinta de la que tienes ahora.', 'Tria una contrasenya diferent de la que tens ara.')
      : /weak|easy to guess|pwned|least/i.test(m) ? acL('Esa contraseña es demasiado débil. Prueba con más letras y números.', 'Aquesta contrasenya és massa dèbil. Prova amb més lletres i números.')
      : acL('No se pudo cambiar: ', 'No s\'ha pogut canviar: ') + m);
  }
  try { await sb.rpc('marcar_mi_clave_cambiada'); } catch(e) { /* si el SQL aún no está, no pasa nada */ }
  CLAVE_CAMBIADA = true;
  claveModal(`<h3 style="margin-top:0;">✓ ${acL('Contraseña cambiada', 'Contrasenya canviada')}</h3><p>${acL('A partir de ahora entras con tu nueva contraseña.', 'A partir d\'ara entres amb la teva nova contrasenya.')}</p><button class="primary-btn" onclick="cerrarClaveModal()">${acL('Entendido', 'Entesos')}</button>`, true);
}

// ← 01-intranet.js
async function claveVerificarCodigo(){
  let caja = document.getElementById('clave-mfa');
  if(!caja){
    const err = document.getElementById('clave-error');
    if(err){ err.style.display = 'none'; err.insertAdjacentHTML('beforebegin', `<div id="clave-mfa" class="field" style="background:#EEF4FF;border:1.5px solid #B9CCF5;border-radius:12px;padding:10px 12px;margin:8px 0;">
      <label>🔐 ${acL('Para cambiar la contraseña, escribe el código de 6 cifras de tu app (Microsoft Authenticator)', 'Per canviar la contrasenya, escriu el codi de 6 xifres de la teva app (Microsoft Authenticator)')}</label>
      <input id="clave-mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="font-size:22px;letter-spacing:6px;text-align:center;" oninput="this.value=this.value.replace(/\\D/g,'')"></div>`); }
    setTimeout(() => { const i = document.getElementById('clave-mfa-code'); if(i) i.focus(); }, 60);
    return 'pedido';
  }
  const code = ((document.getElementById('clave-mfa-code') || {}).value || '').replace(/\D/g, '');
  if(code.length !== 6) return acL('Escribe los 6 números del código de tu app.', 'Escriu els 6 números del codi de la teva app.');
  try {
    const { data: f } = await sb.auth.mfa.listFactors();
    const factor = ((f && f.totp) || [])[0];
    if(!factor) return acL('No se encuentra tu app de verificación. Pide a la administración que te la reinicie.', 'No es troba la teva app de verificació. Demana a l\'administració que te la reiniciï.');
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if(error){ const i = document.getElementById('clave-mfa-code'); if(i){ i.value = ''; i.focus(); } return acL('Código incorrecto o caducado. Prueba con el siguiente.', 'Codi incorrecte o caducat. Prova amb el següent.'); }
    return 'ok';
  } catch(e){ return e.message; }
}

// ← 01-intranet.js
async function recuperarClave(){
  const email = ((document.getElementById('login-email') || {}).value || '').trim();
  if(!email){ renderLogin(acL('Escribe tu correo arriba y vuelve a pulsar «¿Has olvidado la contraseña?».', 'Escriu el teu correu a dalt i torna a prémer «Has oblidat la contrasenya?».')); return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
  renderLogin(error ? error.message : '');
  if(!error) document.getElementById('login-content').insertAdjacentHTML('afterbegin', `<div class="auth-ok">${acL('Si ese correo tiene acceso, te hemos enviado un enlace para elegir una contraseña nueva. Revisa también la carpeta de spam.', 'Si aquest correu té accés, t\'hem enviat un enllaç per triar una contrasenya nova. Revisa també la carpeta de correu brossa.')}</div>`);
}

// ← 01-intranet.js
function claveProvisionalSugerida(){
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', n = '23456789', r = m => m[Math.floor(Math.random() * m.length)];
  return 'Logos-' + r(a) + r(a) + r(n) + r(n) + r(a) + '-' + new Date().getFullYear();
}

// ← 01-intranet.js
function claveAyudaAbrir(){
  const lista = (window.__staffLista || []).filter(s => s.activo !== false && String(s.email).toLowerCase() !== String(CURRENT_USER.email || '').toLowerCase())
    .sort((a, b) => String(a.nombre || a.email).localeCompare(String(b.nombre || b.email)));
  let ov = document.getElementById('cprov-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'cprov-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja" style="text-align:left;border-top-color:#2463B8;">
    <h3 style="margin-top:0;">🔑 ${acL('Alguien no puede entrar', 'Algú no pot entrar')}</h3>
    <p>${acL('Para quien ha olvidado la contraseña o no puede abrir su correo. Le pones una contraseña provisional y entra <strong>sin necesidad del correo</strong>. Si aún no tenía cuenta, se le crea.', 'Per a qui ha oblidat la contrasenya o no pot obrir el seu correu. Li poses una contrasenya provisional i entra <strong>sense necessitat del correu</strong>. Si encara no tenia compte, se li crea.')}</p>
    <div class="field"><label>${acL('¿Quién?', 'Qui?')}</label>
      <select id="cprov-quien" style="width:100%;font-size:15px;"><option value="">${acL('Elige la persona…', 'Tria la persona…')}</option>${lista.map(s => `<option value="${escAttr(s.email)}">${escAttr(s.nombre || s.email)} · ${escAttr(s.email)}</option>`).join('')}</select></div>
    <button class="primary-btn" onclick="const v=document.getElementById('cprov-quien').value; if(!v){document.getElementById('cprov-quien').focus();return;} clavePrevAbrir(v)">${acL('Continuar', 'Continuar')} →</button>
    <p class="subtle" style="font-size:12px;margin:10px 0 0;">${acL('¿No sale en la lista? Primero añádela al equipo con «➕ Añadir persona».', 'No surt a la llista? Primer afegeix-la a l\'equip amb «➕ Afegir persona».')}</p>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="document.getElementById('cprov-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div>`;
  document.body.appendChild(ov);
  setTimeout(() => { const q = document.getElementById('cprov-quien'); if(q) q.focus(); }, 30);
}

// ← 01-intranet.js
function clavePrevAbrir(email){
  const s = (window.__staffLista || []).find(x => x.email === email), nombre = (s && s.nombre) || email;
  let ov = document.getElementById('cprov-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'cprov-ov'; ov.className = 'sg-ov';
  ov.innerHTML = `<div class="sg-caja" style="text-align:left;border-top-color:#2463B8;">
    <h3 style="margin-top:0;">🔑 ${acL('Contraseña provisional para', 'Contrasenya provisional per a')} ${escAttr(nombre)}</h3>
    <p>${acL('Ponle esta contraseña y díselo en persona o por teléfono. Al entrar, la intranet le pedirá que elija una suya.', 'Posa-li aquesta contrasenya i digues-l\'hi en persona o per telèfon. En entrar, la intranet li demanarà que en triï una de seva.')}</p>
    <div class="field"><label>${acL('Contraseña provisional (mínimo 8)', 'Contrasenya provisional (mínim 8)')}</label>
      <input id="cprov-clave" value="${claveProvisionalSugerida()}" autocomplete="off" style="font-size:18px;font-family:monospace;letter-spacing:1px;"></div>
    <div id="cprov-msg"></div>
    <button class="primary-btn" id="cprov-btn" onclick="clavePrevGuardar('${escAttr(email)}')">💾 ${acL('Poner esta contraseña', 'Posar aquesta contrasenya')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="document.getElementById('cprov-ov').remove()">${acL('Cancelar', 'Cancel·lar')}</button></div>`;
  document.body.appendChild(ov);
}

// ← 01-intranet.js
async function clavePrevGuardar(email){
  const clave = ((document.getElementById('cprov-clave') || {}).value || '').trim(), msg = document.getElementById('cprov-msg'), btn = document.getElementById('cprov-btn');
  if(clave.length < 8){ msg.innerHTML = `<div class="auth-error">${acL('Tiene que tener al menos 8 caracteres.', 'Ha de tenir almenys 8 caràcters.')}</div>`; return; }
  btn.disabled = true;
  const { data: resRpc, error } = await sb.rpc('admin_poner_clave_provisional', { p_email: email, p_clave: clave });
  btn.disabled = false;
  if(error){
    const falta = /does not exist|schema cache|could not find/i.test(error.message || '');
    msg.innerHTML = `<div class="auth-error">${falta ? acL('Falta ejecutar el SQL-83 en Supabase (una sola vez).', 'Cal executar l\'SQL-83 a Supabase (una sola vegada).') : escAttr(error.message)}</div>`;
    return;
  }
  const caja = document.querySelector('#cprov-ov .sg-caja');
  const urlIntra = location.origin + location.pathname;
  const instrucciones = acL(`Para entrar en la intranet de Logos:\n1. Abre ${urlIntra}\n2. Correo: ${email}\n3. Contraseña: ${clave}\n4. Te pedirá elegir una contraseña nueva, solo tuya. Apúntala en un sitio seguro.`,
    `Per entrar a la intranet de Logos:\n1. Obre ${urlIntra}\n2. Correu: ${email}\n3. Contrasenya: ${clave}\n4. Et demanarà triar una contrasenya nova, només teva. Apunta-la en un lloc segur.`);
  caja.innerHTML = `<div class="sg-ic">✅</div><h3>${resRpc === 'creada' ? acL('Cuenta creada', 'Compte creat') : acL('Contraseña puesta', 'Contrasenya posada')}</h3>
    ${resRpc === 'creada' ? `<p style="font-size:13px;">${acL('Esta persona aún no tenía cuenta: ya la tiene, lista para entrar.', 'Aquesta persona encara no tenia compte: ja el té, a punt per entrar.')}</p>` : ''}
    <p>${acL('Dile que entre con su correo y esta contraseña:', 'Digues-li que entri amb el seu correu i aquesta contrasenya:')}</p>
    <p style="font-size:14px;margin:0;">✉️ <strong>${escAttr(email)}</strong></p>
    <p style="font-family:monospace;font-size:22px;font-weight:800;background:#FFF8E1;border:1.5px dashed #E9C766;border-radius:10px;padding:10px;margin:8px 0 14px;user-select:all;">${escAttr(clave)}</p>
    <p class="subtle" style="font-size:12.5px;">${acL('Al entrar le pedirá elegir una contraseña nueva que solo conozca él/ella. Si tiene la app de verificación, también le pedirá el código.', 'En entrar li demanarà triar una contrasenya nova que només conegui ell/ella. Si té l\'app de verificació, també li demanarà el codi.')}</p>
    <button class="primary-btn" onclick="try{navigator.clipboard.writeText(${JSON.stringify(clave).replace(/"/g, '&quot;')})}catch(e){};this.textContent='✅ ${acL('Copiada', 'Copiada')}'">📋 ${acL('Copiar la contraseña', 'Copiar la contrasenya')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;font-weight:700;" onclick="try{navigator.clipboard.writeText(${JSON.stringify(instrucciones).replace(/"/g, '&quot;')})}catch(e){};this.textContent='✅ ${acL('Instrucciones copiadas: pégalas en un WhatsApp', 'Instruccions copiades: enganxa-les en un WhatsApp')}'">📋 ${acL('Copiar las instrucciones para enviárselas (WhatsApp)', 'Copiar les instruccions per enviar-les-hi (WhatsApp)')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="document.getElementById('cprov-ov').remove()">${acL('Cerrar', 'Tancar')}</button>`;
}

// ← 01-intranet.js
async function enviarEnlaceClave(email){
  if(!confirm(acL(`¿Enviar a ${email} un enlace para que elija una contraseña nueva?`, `Enviar a ${email} un enllaç perquè triï una contrasenya nova?`))) return;
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
  alert(error ? error.message : acL(`Enlace enviado a ${email}.`, `Enllaç enviat a ${email}.`));
}

// ← 01-intranet.js
function adminesActivos(){ return (window.__staffLista || []).filter(s => s.es_admin && s.activo !== false); }

// ← 01-intranet.js
async function liberarAlertas(email){
  if(REPARTO_OK) await sb.from('notificaciones').update({ asignada_a_email: null }).eq('asignada_a_email', email).eq('leida', false);
}

// ← 01-intranet.js
async function toggleActivoTecnico(email, nuevoEstadoActivo){
  const s = (window.__staffLista || []).find(x => x.email === email), nombre = (s && s.nombre) || email;
  if(!nuevoEstadoActivo){
    if(email === CURRENT_USER.email){ alert(acL('No puedes desactivarte a ti mismo/a. Pide a otro administrador que lo haga si hace falta.', 'No et pots desactivar a tu mateix/a. Demana a un altre administrador que ho faci si cal.')); return; }
    if(s && s.es_admin && adminesActivos().length <= 1){ alert(acL('No puedes desactivar a la única persona administradora activa.', 'No pots desactivar l\'única persona administradora activa.')); return; }
    if(!confirm(acL(`¿Desactivar a ${nombre}?\n\nNo podrá entrar a la Intranet ni al panel de personal de Acompanya hasta que la reactives. Todo lo que hizo se conserva.`, `Desactivar ${nombre}?\n\nNo podrà entrar a la Intranet ni al panell de personal d'Acompanya fins que la reactivis. Tot el que va fer es conserva.`))) return;
  }
  const { error } = await sb.from('staff').update({ activo: nuevoEstadoActivo }).eq('email', email);
  if(error){ alert(error.message); return; }
  if(!nuevoEstadoActivo) await liberarAlertas(email);
  renderAdministrador();
}

// ← 01-intranet.js
async function quitarTecnico(email){
  const s = (window.__staffLista || []).find(x => x.email === email), nombre = (s && s.nombre) || email;
  if(email === CURRENT_USER.email){ alert(acL('No puedes quitarte a ti mismo/a.', 'No et pots treure a tu mateix/a.')); return; }
  if(s && s.es_admin && s.activo !== false && adminesActivos().length <= 1){ alert(acL('No puedes quitar a la única persona administradora activa.', 'No pots treure l\'única persona administradora activa.')); return; }
  if(!confirm(acL(`¿Quitar a ${nombre} de la lista del personal?\n\nSu correo dejará de tener acceso. Todo lo que hizo (fichajes, actuaciones…) se conserva. Si solo se ausenta un tiempo, es mejor «Desactivar».`, `Treure ${nombre} de la llista del personal?\n\nEl seu correu deixarà de tenir accés. Tot el que va fer (fitxatges, actuacions…) es conserva. Si només s'absenta un temps, és millor «Desactivar».`))) return;
  const { error } = await sb.from('staff').delete().eq('email', email);
  if(error){ alert(error.message); return; }
  await liberarAlertas(email);
  renderAdministrador();
}

// ← 01-intranet.js
async function comprobarSigueActiva(){
  if(!CURRENT_USER || !IS_STAFF) return true;
  const { data, error } = await sb.from('staff').select('activo').eq('email', CURRENT_USER.email).maybeSingle();
  if(error) return true;                      // si falla la red, no se la echa
  if(data && data.activo !== false) return true;
  await sb.auth.signOut();
  setTimeout(() => renderLogin(acL('Tu acceso al personal ya no está activo. Habla con la administración.', 'El teu accés al personal ja no està actiu. Parla amb l\'administració.')), 400);
  return false;
}

// ← 01-intranet.js
async function reasignarAlerta(id, valor){
  if(!valor) return;
  // Cualquier persona activa del equipo puede pasar una alerta (función de la base de datos); si el SQL 11 aún no está, se usa el método anterior
  let { error } = await sb.rpc('alerta_pasar', { p_id: String(id), p_email: valor === '__todos__' ? '' : valor });
  if(error && /alerta_pasar|schema cache|could not find/i.test(error.message || '')){
    const cambios = valor === '__todos__' ? { asignada_a_email: null, para_todos: true } : { asignada_a_email: valor, para_todos: false };
    ({ error } = await sb.from('notificaciones').update(cambios).eq('id', id));
  }
  if(error){ alert(error.message); return; }
  await recargarSinSaltar('panel-content', renderPanelGeneral); actualizarBadgePanel();
}

// ← 01-intranet.js
async function tomarAlerta(id){
  let { error } = await sb.rpc('alerta_tomar', { p_id: String(id) });
  if(error && /alerta_tomar|schema cache|could not find/i.test(error.message || '')){
    ({ error } = await sb.from('notificaciones').update({ asignada_a_email: CURRENT_USER.email, para_todos: false }).eq('id', id));
  }
  if(error){ alert(error.message); return; }
  await recargarSinSaltar('panel-content', renderPanelGeneral); actualizarBadgePanel();
}

// ← 01-intranet.js
function alternarAlertasTodas(){ window.__alertasTodas = !window.__alertasTodas; recargarSinSaltar('panel-content', renderPanelGeneral); }

// ← 01-intranet.js
async function repartoRenumerar(lista){
  await Promise.all(lista.map((s, i) => s.orden_alertas === i + 1 ? null : staffCambiar(s.email, { orden_alertas: i + 1 })));
}

// ← 01-intranet.js
async function repartoMover(email, delta){
  const l = repartoTurnoActual(), i = l.findIndex(s => s.email === email), j = i + delta;
  if(i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]];
  await repartoRenumerar(l); renderAdministrador();
}

// ← 01-intranet.js
async function repartoEntrar(email){
  const l = repartoTurnoActual();
  const { error } = await staffCambiar(email, { orden_alertas: l.length + 1 });
  if(error){ alert(error.message); return; }
  renderAdministrador();
}

// ← 01-intranet.js
async function repartoSalir(email){
  const { error } = await staffCambiar(email, { orden_alertas: null });
  if(error){ alert(error.message); return; }
  await repartoRenumerar(repartoTurnoActual().filter(s => s.email !== email)); renderAdministrador();
}

// ← 01-intranet.js
async function repartoAusente(email, fecha){
  const { error } = await staffCambiar(email, { ausente_hasta: fecha || null });
  if(error){ alert(error.message); return; }
  renderAdministrador();
}

// ← 01-intranet.js
async function repartoModo(tipo, modo){
  const { error } = await sb.from('alertas_tipos').upsert({ tipo, modo }, { onConflict: 'tipo' });
  if(error){ alert(error.message); return; }
  renderAdministrador();
}

// ← 01-intranet.js
const gpCat = c => { const x = GP_CATEGORIAS.find(k => k[0] === c) || GP_CATEGORIAS[4]; return LANG_I === 'ca' ? x[2] : x[1]; };

// ← 01-intranet.js
const gpYo = () => String((CURRENT_USER && CURRENT_USER.email) || '').toLowerCase();

// ← 01-intranet.js
const gpFecha = iso => iso ? new Date(iso).toLocaleDateString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES') : '';

// ← 01-intranet.js
const GP_MAX_BYTES = 10 * 1024 * 1024;

// ← 01-intranet.js
function gpPestanasHtml(){
  const tabs = [['inicio', '🏠', acL('Resumen', 'Resum')], ['nominas', '🧾', acL('Nóminas', 'Nòmines')], ['archivos', '📁', acL('Mis archivos', 'Els meus arxius')],
    ['formacion', '🎓', acL('Formación', 'Formació')], ['comunicaciones', '📣', acL('Comunicaciones', 'Comunicacions')]];
  if(IS_RRHH || IS_ADMIN) tabs.push(['rrhh', '🗂️', IS_RRHH ? 'RR. HH.' : acL('Comunicados', 'Comunicats')]);
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">${tabs.map(([k, ic, t]) =>
    `<button class="link-btn" style="font-size:13px;border:1px solid ${window.__gpTab === k ? 'var(--gold)' : 'var(--line)'};background:${window.__gpTab === k ? 'var(--gold-soft)' : 'transparent'};border-radius:999px;padding:5px 13px;" onclick="renderGestionPersonal('${k}')">${ic} ${t}</button>`).join('')}</div>`;
}

// ← 01-intranet.js
async function gpRegistrar(accion, objeto, persona, detalle){
  try { await sb.from('personal_registro').insert({ quien_email: gpYo(), persona_email: persona || null, accion, objeto, detalle: detalle || null }); } catch(e) {}
}

// ← 01-intranet.js
async function gpAbrirArchivo(ruta, persona, objeto, nominaId){
  const { data, error } = await sb.storage.from('personal').createSignedUrl(ruta, 60);
  if(error || !data || !data.signedUrl){ alert(acL('No se ha podido abrir el archivo. Inténtalo de nuevo.', 'No s\'ha pogut obrir l\'arxiu. Torna-ho a provar.')); return; }
  await gpRegistrar('descarga', objeto, persona, ruta);
  if(nominaId && persona === gpYo()) { try { await sb.rpc('marcar_nomina_vista', { p_id: nominaId }); } catch(e) {} }
  window.open(data.signedUrl, '_blank');
}

// ← 01-intranet.js
function gpArchivoValido(f){
  if(!f) return acL('Elige un archivo.', 'Tria un arxiu.');
  if(f.size > GP_MAX_BYTES) return acL('El archivo pesa más de 10 MB.', 'L\'arxiu pesa més de 10 MB.');
  return '';
}

// ← 01-intranet.js
async function gpPintarKpis(t){
  const host = document.getElementById('gp-kpis'); if(!host) return;
  const k = (ic, v, tx, on, cls) => `<button class="pj-kpi${cls ? ' ' + cls : ''}" onclick="${on}"><span class="pj-kpi-i">${ic}</span><span><strong>${v}</strong><small>${tx}</small></span></button>`;
  try {
    if(t === 'rrhh'){
      const hoy = new Date(), mes = hoy.getMonth() === 0 ? 12 : hoy.getMonth(), anio = hoy.getMonth() === 0 ? hoy.getFullYear() - 1 : hoy.getFullYear(), hoyIso = isoLocal(), en30 = isoLocal(new Date(Date.now() + 30 * 864e5));
      const [st, nm, vp, va] = await Promise.all([
        sb.from('staff').select('email').eq('activo', true),
        sb.from('personal_nominas').select('persona_email').eq('anio', anio).eq('mes', mes),
        sb.from('vacaciones_solicitudes').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente'),
        sb.from('vacaciones_solicitudes').select('persona_email, desde, hasta, desde_aprobado, hasta_aprobado, estado').in('estado', ['aprobada', 'modificada'])
      ]);
      const act = (st.data || []).map(x => String(x.email).toLowerCase()), con = new Set((nm.data || []).map(x => String(x.persona_email).toLowerCase()));
      const faltan = act.filter(e => !con.has(e)).length, pend = vp.error ? 0 : (vp.count || 0);
      const ausentes = va.error ? 0 : new Set((va.data || []).filter(v => (v.desde_aprobado || v.desde) <= en30 && (v.hasta_aprobado || v.hasta) >= hoyIso).map(v => v.persona_email)).size;
      host.innerHTML = k('👥', act.length, acL('Personas en el equipo', 'Persones a l\'equip'), "window.__gpSub='personas';renderGestionPersonal('rrhh')")
        + k(faltan ? '🧾' : '✅', faltan || acL('Todas', 'Totes'), faltan ? acL(`Sin nómina de ${gpMes(mes)}`, `Sense nòmina de ${gpMes(mes)}`) : acL(`Nóminas de ${gpMes(mes)} subidas`, `Nòmines de ${gpMes(mes)} pujades`), "window.__gpSub='nominas';renderGestionPersonal('rrhh')", faltan ? 'ct-kpi-av' : '')
        + k('🌴', pend, acL('Vacaciones por revisar', 'Vacances per revisar'), "window.__gpSub='vacaciones';renderGestionPersonal('rrhh')", pend ? 'ct-kpi-av' : '')
        + k('🗓️', ausentes, acL('Ausencias en los próximos 30 días', 'Absències els propers 30 dies'), "window.__gpSub='vacaciones';renderGestionPersonal('rrhh')");
      const b = document.getElementById('gp-n-rhvac'); if(b && pend){ b.textContent = pend; b.style.display = ''; }
    } else {
      const r = await gpResumen(), n = r.nomina;
      host.innerHTML = k('🧾', n ? `${escAttr(gpMes(n.mes))} ${n.anio}` : '—', n ? (n.visto_en ? acL('Tu última nómina', 'La teva darrera nòmina') : '🔵 ' + acL('Nómina nueva sin abrir', 'Nòmina nova sense obrir')) : acL('Aún no hay nóminas', 'Encara no hi ha nòmines'), "renderGestionPersonal('nominas')", n && !n.visto_en ? 'ct-kpi-av' : '')
        + k('📣', r.sinLeer, r.sinLeer ? (r.pendientesConfirmar ? acL('Comunicaciones por confirmar', 'Comunicacions per confirmar') : acL('Comunicaciones sin leer', 'Comunicacions sense llegir')) : acL('Comunicaciones al día', 'Comunicacions al dia'), "renderGestionPersonal('comunicaciones')", r.sinLeer ? 'ct-kpi-av' : '')
        + k('📁', r.docs, acL('Mis archivos', 'Els meus arxius'), "renderGestionPersonal('archivos')")
        + k('🎓', r.forms, acL('Cursos y certificados', 'Cursos i certificats'), "renderGestionPersonal('formacion')");
      const sc = document.getElementById('gp-n-comunicaciones'); if(sc && r.sinLeer){ sc.textContent = r.sinLeer; sc.style.display = ''; }
      const sn = document.getElementById('gp-n-nominas'); if(sn && n && !n.visto_en){ sn.textContent = '1'; sn.style.display = ''; }
    }
  } catch(e){ host.innerHTML = ''; }
}

// ← 01-intranet.js
async function gpResumen(){
  const yo = gpYo();
  const [nom, com, lec, doc, form] = await Promise.all([
    sb.from('personal_nominas').select('id, anio, mes, visto_en').eq('persona_email', yo).order('anio', { ascending: false }).order('mes', { ascending: false }).limit(1),
    sb.from('personal_comunicados').select('id, requiere_lectura').or(`para_todos.eq.true,persona_email.eq."${yo}"`),
    sb.from('personal_comunicados_lecturas').select('comunicado_id').eq('persona_email', yo),
    sb.from('personal_documentos').select('id', { count: 'exact', head: true }).eq('persona_email', yo),
    sb.from('personal_formaciones').select('id', { count: 'exact', head: true }).eq('persona_email', yo)
  ]);
  const leidos = new Set((lec.data || []).map(x => x.comunicado_id));
  const sinLeer = (com.data || []).filter(c => !leidos.has(c.id));
  return { nomina: (nom.data || [])[0] || null, sinLeer: sinLeer.length, pendientesConfirmar: sinLeer.filter(c => c.requiere_lectura).length, docs: doc.count || 0, forms: form.count || 0 };
}

// ← 01-intranet.js
function gpTarjetasHtml(r){
  const card = (ic, titulo, valor, sub, tab) => `<div class="panel-card" style="margin:0;cursor:pointer;" onclick="showScreen('gestionpersonal');renderGestionPersonal('${tab}')">
      <div class="subtle" style="margin:0;font-size:11.5px;">${ic} ${titulo}</div><div style="font-size:19px;font-weight:700;margin:4px 0 2px;">${valor}</div><div class="subtle" style="margin:0;font-size:11.5px;">${sub}</div></div>`;
  const n = r.nomina;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:14px;">
    ${card('🧾', acL('Última nómina', 'Última nòmina'), n ? `${escAttr(gpMes(n.mes))} ${n.anio}` : '—', n ? (n.visto_en ? acL('Ya la has abierto', 'Ja l\'has oberta') : '🔵 ' + acL('Nueva, sin abrir', 'Nova, sense obrir')) : acL('Aún no hay ninguna', 'Encara no n\'hi ha cap'), 'nominas')}
    ${card('📣', acL('Comunicaciones', 'Comunicacions'), r.sinLeer, r.sinLeer ? (r.pendientesConfirmar ? acL('Hay que confirmar lectura', 'Cal confirmar lectura') : acL('Sin leer', 'Sense llegir')) : acL('Todo al día', 'Tot al dia'), 'comunicaciones')}
    ${card('📁', acL('Mis archivos', 'Els meus arxius'), r.docs, acL('Documentos guardados', 'Documents guardats'), 'archivos')}
    ${card('🎓', acL('Formación', 'Formació'), r.forms, acL('Cursos y certificados', 'Cursos i certificats'), 'formacion')}
  </div>`;
}

// ← 01-intranet.js
async function gpPintarTarjetas(cont){
  if(!GP_OK || !cont) return;
  try {
    const r = await gpResumen();
    if(!document.getElementById('gp-tarjetas-inicio')) cont.insertAdjacentHTML('afterbegin', `<div id="gp-tarjetas-inicio">${gpTarjetasHtml(r)}</div>`);
  } catch(e) {}
}

// ← 01-intranet.js
async function gpRenderInicio(cuerpo){
  const ca = LANG_I === 'ca';
  const ir = (k, ic, t, d) => `<button class="gp-ir" onclick="renderGestionPersonal('${k}')"><span>${ic}</span><strong>${t}</strong><small>${d}</small></button>`;
  cuerpo.innerHTML = `<div class="gp-irs">
      ${ir('nominas', '🧾', acL('Mis nóminas', 'Les meves nòmines'), acL('Ábrelas y descárgalas en PDF', 'Obre-les i descarrega-les en PDF'))}
      ${ir('archivos', '📁', acL('Mis archivos', 'Els meus arxius'), acL('Contrato, certificados y documentos', 'Contracte, certificats i documents'))}
      ${ir('formacion', '🎓', acL('Mi formación', 'La meva formació'), acL('Cursos y certificados', 'Cursos i certificats'))}
      ${ir('comunicaciones', '📣', acL('Comunicaciones', 'Comunicacions'), acL('Avisos de RR. HH. para leer', 'Avisos de RR. HH. per llegir'))}
      ${ir('misvac', '🌴', acL('Mis vacaciones', 'Les meves vacances'), acL('Pedir días y ver si están aprobados', 'Demanar dies i veure si estan aprovats'))}
      ${ir('misfich', '🕒', acL('Mis fichajes', 'Els meus fitxatges'), acL('Historial y horas de cada semana', 'Historial i hores de cada setmana'))}
    </div>` + `<div class="panel-card"><h3 style="margin-top:0;">🔒 ${acL('Tu información es privada', 'La teva informació és privada')}</h3>
    <p class="subtle" style="margin:0;font-size:13px;line-height:1.55;">${acL('Solo tú ves tus nóminas, tus archivos y tus formaciones; y quien lleva Recursos Humanos para poder gestionarlas. Cada apertura queda anotada.', 'Només tu veus les teves nòmines, els teus arxius i les teves formacions; i qui porta Recursos Humans per poder gestionar-les. Cada obertura queda anotada.')}</p></div>`;
}

// ← 01-intranet.js
function mfLunes(off){ const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (hrDiaSemanaJS(d) - 1) + 7 * (off || 0)); return d; }

// ← 01-intranet.js
function mfMin(f, ahora){ return Math.max(0, Math.round((fichajeFin(f, ahora) - new Date(f.entrada)) / 60000)); }

// ← 01-intranet.js
function mfHora(iso){ return new Date(iso).toLocaleTimeString(TI[LANG_I].localeFecha, { hour: '2-digit', minute: '2-digit' }); }

// ← 01-intranet.js
function mfSemanaTxt(l){ const d = new Date(l); d.setDate(d.getDate() + 6); const o = { day: 'numeric', month: 'short' }; return l.toLocaleDateString(TI[LANG_I].localeFecha, o) + ' – ' + d.toLocaleDateString(TI[LANG_I].localeFecha, Object.assign({ year: 'numeric' }, o)); }

// ← 01-intranet.js
async function gpRenderMisFichajes(cuerpo, off){
  if(typeof off === 'number') window.__mf.off = Math.min(0, off);
  const st = window.__mf, yo = String(CURRENT_USER.email || '').toLowerCase(), ahora = new Date();
  const lunes = mfLunes(st.off), domingoFin = new Date(lunes); domingoFin.setDate(domingoFin.getDate() + 7);
  const desdeHist = mfLunes(st.off - 11);   // 12 semanas para el historial
  cuerpo.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const [fr, h] = await Promise.all([
    sb.from('fichajes').select('*').eq('tecnico_email', CURRENT_USER.email).gte('entrada', desdeHist.toISOString()).lt('entrada', domingoFin.toISOString()).order('entrada', { ascending: true }),
    (typeof hrHorarioDe === 'function' && HR_OK ? hrHorarioDe(yo).catch(() => null) : Promise.resolve(null))
  ]);
  if(fr.error){ cuerpo.innerHTML = gpAviso(escAttr(fr.error.message)); return; }
  const todos = sinBorrados(fr.data || []);
  st.datos = todos;
  const tramos = (h && h.tramos) || [];
  const previstaDia = dia => tramos.filter(t => t.dia === dia).reduce((s, t) => s + Math.max(0, hrMin(t.hasta) - hrMin(t.desde)), 0);
  const previstaSemana = [1, 2, 3, 4, 5, 6, 7].reduce((s, d) => s + previstaDia(d), 0);
  st.previstaSemana = previstaSemana; st.desde = isoLocal(desdeHist); st.hasta = isoLocal(new Date(domingoFin.getTime() - 86400000));
  const deSemana = l => { const fin = new Date(l); fin.setDate(fin.getDate() + 7); return todos.filter(f => new Date(f.entrada) >= l && new Date(f.entrada) < fin); };
  const semana = deSemana(lunes), total = semana.reduce((s, f) => s + mfMin(f, ahora), 0);
  const esActual = st.off === 0, abierto = semana.find(f => !f.salida);
  // previstas hasta hoy (solo en la semana en curso) para comparar de forma justa
  const hoyDia = hrDiaSemanaJS(ahora), minHoy = ahora.getHours() * 60 + ahora.getMinutes();
  const previstaHastaHoy = esActual ? [1, 2, 3, 4, 5, 6, 7].filter(d => d < hoyDia).reduce((s, d) => s + previstaDia(d), 0) + tramos.filter(t => t.dia === hoyDia).reduce((s, t) => s + Math.max(0, Math.min(hrMin(t.hasta), minHoy) - hrMin(t.desde)), 0) : previstaSemana;
  const dif = total - previstaHastaHoy;
  const difTxt = (dif >= 0 ? '+' : '−') + hrTxtMin(Math.abs(dif));
  const dias = [];
  for(let i = 0; i < 7; i++){
    const d = new Date(lunes); d.setDate(d.getDate() + i);
    const lista = semana.filter(f => { const e = new Date(f.entrada); return e.getFullYear() === d.getFullYear() && e.getMonth() === d.getMonth() && e.getDate() === d.getDate(); });
    dias.push({ d, lista, min: lista.reduce((s, f) => s + mfMin(f, ahora), 0), prev: previstaDia(i + 1) });
  }
  const diasTrab = dias.filter(x => x.min > 0).length;
  const kpi = (v, t, color) => `<div class="mf-kpi"><b style="${color ? 'color:' + color : ''}">${v}</b><span>${t}</span></div>`;
  const fila = x => {
    const nomDia = x.d.toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long', day: 'numeric', month: 'short' });
    const esHoy = x.d.toDateString() === ahora.toDateString();
    const tramosTxt = x.lista.map(f => `<span class="mf-tramo${!f.salida ? ' on' : ''}">${mfHora(f.entrada)} → ${f.salida ? mfHora(f.salida) : (fichajeFin(f, ahora) < ahora ? acL('sin salida', 'sense sortida') : acL('ahora', 'ara'))}${f.cerrado_automaticamente ? ' ⚠️' : ''}</span>`).join('');
    const notas = x.lista.map(f => f.nota).filter(Boolean);
    if(!x.lista.length && !x.prev) return '';
    return `<tr${esHoy ? ' class="mf-hoy"' : ''}><td class="mf-dia">${escAttr(nomDia.charAt(0).toUpperCase() + nomDia.slice(1))}${esHoy ? ` <span class="chip" style="font-size:10.5px;">${acL('hoy', 'avui')}</span>` : ''}</td>
      <td>${tramosTxt || `<span class="subtle" style="margin:0;font-size:12.5px;">${x.d > ahora ? '—' : acL('sin fichajes', 'sense fitxatges')}</span>`}${notas.length ? `<div class="subtle" style="font-size:11.5px;margin:3px 0 0;">📝 ${notas.map(escAttr).join(' · ')}</div>` : ''}</td>
      <td class="mf-num"><strong>${x.min ? hrTxtMin(x.min) : '—'}</strong>${x.prev ? `<div class="subtle" style="font-size:11px;margin:0;">${acL('previstas', 'previstes')} ${hrTxtMin(x.prev)}</div>` : ''}</td></tr>`;
  };
  // historial de 12 semanas
  const hist = [];
  for(let k = 0; k < 12; k++){ const l = mfLunes(st.off - k); const m = deSemana(l).reduce((s, f) => s + mfMin(f, ahora), 0); hist.push({ l, m, off: st.off - k }); }
  const maxH = Math.max(previstaSemana, ...hist.map(x => x.m), 60);
  cuerpo.innerHTML = `
    <div class="mf-nav">
      <button class="sv-btn" onclick="gpRenderMisFichajes(document.getElementById('gp-cuerpo'), ${st.off - 1})">← ${acL('Semana anterior', 'Setmana anterior')}</button>
      <strong class="mf-sem">${esActual ? acL('Esta semana', 'Aquesta setmana') + ' · ' : ''}${escAttr(mfSemanaTxt(lunes))}</strong>
      <button class="sv-btn" ${esActual ? 'disabled' : ''} onclick="gpRenderMisFichajes(document.getElementById('gp-cuerpo'), ${st.off + 1})">${acL('Siguiente', 'Següent')} →</button>
    </div>
    <div class="mf-kpis">
      ${kpi(hrTxtMin(total), (esActual ? acL('trabajadas esta semana', 'treballades aquesta setmana') : acL('trabajadas esa semana', 'treballades aquella setmana')) + (abierto && esActual ? ' · ' + acL('contando ahora', 'comptant ara') : ''), 'var(--navy)')}
      ${previstaSemana ? kpi(hrTxtMin(previstaSemana), acL('previstas en tu horario', 'previstes al teu horari')) : ''}
      ${previstaSemana ? kpi(difTxt, esActual ? acL('frente a lo previsto hasta hoy', 'respecte al previst fins avui') : acL('frente a lo previsto', 'respecte al previst'), dif >= 0 ? '#17663A' : 'var(--alert)') : ''}
      ${kpi(diasTrab, acL('días con fichaje', 'dies amb fitxatge'))}
    </div>
    <div class="panel-card" style="margin:0 0 14px;padding:6px 10px;overflow-x:auto;">
      <table class="mf-tabla"><thead><tr><th>${acL('Día', 'Dia')}</th><th>${acL('Entrada → salida', 'Entrada → sortida')}</th><th class="mf-num">${acL('Horas', 'Hores')}</th></tr></thead>
      <tbody>${dias.map(fila).join('') || `<tr><td colspan="3" class="subtle">${acL('Sin fichajes esta semana.', 'Sense fitxatges aquesta setmana.')}</td></tr>`}</tbody>
      <tfoot><tr><td colspan="2"><strong>${acL('Total de la semana', 'Total de la setmana')}</strong></td><td class="mf-num"><strong>${hrTxtMin(total)}</strong></td></tr></tfoot></table>
      ${semana.some(f => f.cerrado_automaticamente) ? `<p class="subtle" style="font-size:12px;margin:6px 4px;">⚠️ ${acL('Fichaje cerrado automáticamente porque faltaba la salida. Si las horas no son correctas, avisa a Recursos Humanos.', 'Fitxatge tancat automàticament perquè faltava la sortida. Si les hores no són correctes, avisa Recursos Humans.')}</p>` : ''}
    </div>
    <div class="panel-card" style="margin:0 0 14px;">
      <h3 style="margin:0 0 10px;font-size:15px;">📊 ${acL('Últimas 12 semanas', 'Últimes 12 setmanes')}</h3>
      ${hist.map(x => `<button class="mf-barra${x.off === st.off ? ' on' : ''}" onclick="gpRenderMisFichajes(document.getElementById('gp-cuerpo'), ${x.off})">
        <span class="mf-bl">${escAttr(x.l.toLocaleDateString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short' }))}</span>
        <span class="mf-bt"><i style="width:${Math.round(x.m / maxH * 100)}%"></i>${previstaSemana ? `<em style="left:${Math.round(previstaSemana / maxH * 100)}%"></em>` : ''}</span>
        <span class="mf-bv">${x.m ? hrTxtMin(x.m) : '—'}</span></button>`).join('')}
      ${previstaSemana ? `<p class="subtle" style="font-size:11.5px;margin:6px 0 0;">${acL('La raya marca las horas previstas en tu horario', 'La ratlla marca les hores previstes al teu horari')} (${hrTxtMin(previstaSemana)}).</p>` : ''}
    </div>
    <details class="pide"><summary>📅 ${acL('Resumen del mes en Excel', 'Resum del mes en Excel')}</summary>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0;"><input type="month" id="mf-mes" value="${isoLocal(lunes).slice(0, 7)}" max="${isoLocal().slice(0, 7)}" style="width:auto;margin:0;">
      <button class="sv-btn pri" onclick="fmExcel(CURRENT_USER.email, document.getElementById('mf-mes').value)">⬇️ ${acL('Descargar el Excel del mes', 'Descarregar l\'Excel del mes')}</button></div>
      <button class="link-btn" style="font-size:12.5px;" onclick="mfDescargar()">${acL('o todos mis fichajes de las 12 semanas (CSV)', 'o tots els meus fitxatges de les 12 setmanes (CSV)')}</button></details>
    <p class="subtle" style="font-size:12px;margin:6px 0 0;">${acL('Las horas se suman solas a partir de tus fichajes de entrada y salida. Solo tú y Recursos Humanos las veis. Para corregir un fichaje, avisa a Recursos Humanos.', 'Les hores se sumen soles a partir dels teus fitxatges d\'entrada i sortida. Només tu i Recursos Humans les veieu. Per corregir un fitxatge, avisa Recursos Humans.')}</p>`;
}

// ← 01-intranet.js
async function mfDescargar(){
  const st = window.__mf, ahora = new Date(), L = (st.datos || []).slice().sort((a, b) => a.entrada.localeCompare(b.entrada));
  if(!L.length){ alert(acL('No hay fichajes en este periodo.', 'No hi ha fitxatges en aquest període.')); return; }
  if(window.ExcelJS){
    try {
      const AZUL = 'FF1E3F66', ORO = 'FFF2BC2C', GRIS = 'FF5D6B82', BORDE = 'FFC9D6E6', ZEBRA = 'FFF6F8FB', AZUL2 = 'FFE8EEF6';
      const fino = { style: 'thin', color: { argb: BORDE } }, caja = { top: fino, left: fino, bottom: fino, right: fino };
      const libro = new window.ExcelJS.Workbook(); libro.creator = 'Logos Intranet'; libro.calcProperties = { fullCalcOnLoad: true };
      const cab = (h, fila, t) => { t.forEach((x, i) => { const c = h.getCell(fila, i + 1); c.value = x; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = caja; }); h.getRow(fila).height = 30; };
      const fecha = d => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const lunesDe = e => { const l = new Date(e); l.setHours(0, 0, 0, 0); l.setDate(l.getDate() - (hrDiaSemanaJS(l) - 1)); return l; };
      const SM = libro.addWorksheet(acL('Por semanas', 'Per setmanes'), { views: [{ showGridLines: false }] });   // primera hoja
      // Detalle
      const DT = libro.addWorksheet(acL('Detalle', 'Detall'), { views: [{ state: 'frozen', ySplit: 1 }] });
      cab(DT, 1, [acL('Semana (lunes)', 'Setmana (dilluns)'), acL('Fecha', 'Data'), acL('Día', 'Dia'), acL('Entrada', 'Entrada'), acL('Salida', 'Sortida'), acL('Horas', 'Hores'), acL('Nota', 'Nota')]);
      L.forEach((f, i) => { const e = new Date(f.entrada), m = mfMin(f, ahora);
        const r = DT.addRow([fecha(lunesDe(e)), fecha(e), e.toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'long' }), mfHora(f.entrada), f.salida ? mfHora(f.salida) : acL('en curso', 'en curs'), Math.round(m / 60 * 100) / 100, (f.cerrado_automaticamente ? acL('[salida olvidada] ', '[sortida oblidada] ') : '') + (f.nota || '')]);
        r.eachCell({ includeEmpty: true }, c => { c.border = caja; c.font = { size: 10 }; if(i % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; }); });
      DT.getColumn(1).numFmt = 'dd/mm/yyyy'; DT.getColumn(2).numFmt = 'dd/mm/yyyy'; DT.getColumn(6).numFmt = '0.00';
      [14, 12, 12, 9, 10, 9, 40].forEach((w, i) => { DT.getColumn(i + 1).width = w; });
      const n = L.length, rS = `${acL('Detalle', 'Detall')}!$A$2:$A$${n + 1}`, rH = `${acL('Detalle', 'Detall')}!$F$2:$F$${n + 1}`, rD = `${acL('Detalle', 'Detall')}!$B$2:$B$${n + 1}`;
      // Por semanas (primera hoja)
      SM.mergeCells(1, 1, 1, 6); const t1 = SM.getCell(1, 1); t1.value = acL('Mis fichajes · ', 'Els meus fitxatges · ') + (CURRENT_USER_NOMBRE || CURRENT_USER.email); t1.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; t1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; t1.alignment = { vertical: 'middle', indent: 1 }; SM.getRow(1).height = 30;
      SM.mergeCells(2, 1, 2, 6); const t2 = SM.getCell(2, 1); t2.value = acL(`Generado el ${new Date().toLocaleDateString('es-ES')} desde la Intranet de Logos · horario previsto: ${hrTxtMin(st.previstaSemana || 0)} por semana`, `Generat el ${new Date().toLocaleDateString('ca-ES')} des de la Intranet de Logos · horari previst: ${hrTxtMin(st.previstaSemana || 0)} per setmana`); t2.font = { italic: true, size: 10, color: { argb: GRIS } };
      for(let c = 1; c <= 6; c++) SM.getCell(3, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORO } }; SM.getRow(3).height = 4;
      cab(SM, 5, [acL('Semana del', 'Setmana del'), acL('al', 'al'), acL('Días con fichaje', 'Dies amb fitxatge'), acL('Horas fichadas', 'Hores fitxades'), acL('Previstas (horario)', 'Previstes (horari)'), acL('Diferencia', 'Diferència')]);
      const semanas = [...new Set(L.map(f => isoLocal(lunesDe(new Date(f.entrada)))))].sort();
      const prevH = Math.round((st.previstaSemana || 0) / 60 * 100) / 100;
      semanas.forEach((iso, k) => { const l = new Date(iso + 'T00:00:00'), dom = new Date(l); dom.setDate(dom.getDate() + 6); const r = 6 + k;
        const deEsa = L.filter(f => isoLocal(lunesDe(new Date(f.entrada))) === iso), hEsa = Math.round(deEsa.reduce((t, f) => t + mfMin(f, ahora), 0) / 60 * 100) / 100;
        const diasEsa = new Set(deEsa.map(f => isoLocal(new Date(f.entrada)))).size;
        SM.getCell(r, 1).value = fecha(l); SM.getCell(r, 2).value = fecha(dom);
        SM.getCell(r, 3).value = { formula: `SUMPRODUCT((${rS}=A${r})/COUNTIFS(${rS},${rS},${rD},${rD}))`, result: diasEsa };
        SM.getCell(r, 4).value = { formula: `ROUND(SUMIFS(${rH},${rS},A${r}),2)`, result: hEsa };
        SM.getCell(r, 5).value = prevH || '';
        SM.getCell(r, 6).value = prevH ? { formula: `ROUND(D${r}-E${r},2)`, result: Math.round((hEsa - prevH) * 100) / 100 } : '';
        for(let c = 1; c <= 6; c++){ const cl = SM.getCell(r, c); cl.border = caja; cl.font = { size: 10.5, bold: c === 4 }; cl.alignment = { horizontal: 'center' }; if(k % 2) cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }; } });
      const rT = 6 + semanas.length;
      SM.getCell(rT, 1).value = 'Total'; SM.getCell(rT, 3).value = { formula: `SUM(C6:C${rT - 1})` }; SM.getCell(rT, 4).value = { formula: `SUM(D6:D${rT - 1})` };
      if(prevH){ SM.getCell(rT, 5).value = { formula: `SUM(E6:E${rT - 1})` }; SM.getCell(rT, 6).value = { formula: `SUM(F6:F${rT - 1})` }; }
      for(let c = 1; c <= 6; c++){ const cl = SM.getCell(rT, c); cl.font = { bold: true, color: { argb: AZUL } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL2 } }; cl.border = { top: { style: 'medium', color: { argb: AZUL } } }; cl.alignment = { horizontal: 'center' }; }
      SM.getColumn(1).numFmt = 'dd/mm/yyyy'; SM.getColumn(2).numFmt = 'dd/mm/yyyy'; [4, 5, 6].forEach(c => { SM.getColumn(c).numFmt = '0.00'; });
      SM.getCell(rT + 2, 1).value = acL('Las horas salen de la hoja «Detalle». La semana en curso cuenta hasta ahora.', 'Les hores surten del full «Detall». La setmana en curs compta fins ara.'); SM.getCell(rT + 2, 1).font = { italic: true, size: 9, color: { argb: GRIS } };
      SM.columns.forEach((c, i) => { c.width = [14, 12, 12, 14, 16, 12][i]; });
      const buf = await libro.xlsx.writeBuffer();
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = 'mis-fichajes-' + isoLocal() + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      return;
    } catch(e){ console.warn('Excel de fichajes no disponible, se usa CSV', e); }
  }
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const filas = [[acL('Semana (lunes)', 'Setmana (dilluns)'), acL('Día', 'Dia'), acL('Entrada', 'Entrada'), acL('Salida', 'Sortida'), acL('Minutos', 'Minuts'), acL('Horas', 'Hores'), acL('Nota', 'Nota')]];
  L.forEach(f => { const e = new Date(f.entrada), l = new Date(e); l.setHours(0, 0, 0, 0); l.setDate(l.getDate() - (hrDiaSemanaJS(l) - 1)); const m = mfMin(f, ahora);
    filas.push([isoLocal(l), e.toLocaleDateString(TI[LANG_I].localeFecha), mfHora(f.entrada), f.salida ? mfHora(f.salida) : '', m, (m / 60).toFixed(2).replace('.', ','), (f.cerrado_automaticamente ? '[auto] ' : '') + (f.nota || '')]); });
  const csv = '﻿' + filas.map(r => r.map(q).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'mis-fichajes.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// ← 01-intranet.js
async function gpRenderNominas(cuerpo){
  const { data, error } = await sb.from('personal_nominas').select('*').eq('persona_email', gpYo()).order('anio', { ascending: false }).order('mes', { ascending: false });
  if(error){ cuerpo.innerHTML = gpAviso(escAttr(error.message)); return; }
  window.__gpDatos.nominas = data || [];
  if(!data.length){ cuerpo.innerHTML = `<div class="nom-vacio"><div style="font-size:34px;">🧾</div><strong>${acL('Todavía no tienes nóminas publicadas', 'Encara no tens nòmines publicades')}</strong><br>${acL('Cuando RR. HH. las suba, aparecerán aquí y te avisaremos.', 'Quan RR. HH. les pugi, apareixeran aquí i t\'avisarem.')}</div>`; return; }
  const anios = [...new Set(data.map(n => n.anio))].sort((a, b) => b - a);
  if(!window.__gpAnio || !anios.includes(window.__gpAnio)) window.__gpAnio = anios[0];
  const anio = window.__gpAnio, ultima = data[0], nuevas = data.filter(n => !n.visto_en).length;
  const corto = m => ({ es: ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Paga verano', 'Paga Navidad'], ca: ['', 'Gen', 'Febr', 'Març', 'Abr', 'Maig', 'Juny', 'Jul', 'Ag', 'Set', 'Oct', 'Nov', 'Des', 'Paga estiu', 'Paga Nadal'] })[LANG_I === 'ca' ? 'ca' : 'es'][m] || String(m);
  const delAnio = data.filter(n => n.anio === anio);
  const porMes = {}; delAnio.forEach(n => { (porMes[n.mes] = porMes[n.mes] || []).push(n); });
  const meses = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].concat([13, 14].filter(m => porMes[m]));
  const hoy = new Date(), esteAnio = hoy.getFullYear(), mesActual = hoy.getMonth() + 1;
  const idx = n => data.indexOf(n);
  const baldosa = m => {
    const lista = porMes[m];
    if(!lista) {
      const futuro = anio > esteAnio || (anio === esteAnio && m > mesActual && m <= 12);
      return `<div class="nom-mes vacio${futuro ? ' futuro' : ''}" title="${futuro ? '' : escAttr(acL('Aún no publicada', 'Encara no publicada'))}"><div class="nom-mes-n">${corto(m)}</div><div class="nom-mes-e">${futuro ? '' : '—'}</div></div>`;
    }
    const n = lista[0], nueva = lista.some(x => !x.visto_en);
    return `<button class="nom-mes ok${nueva ? ' nueva' : ''}" onclick="gpAbrirNomina(${idx(n)})" title="${escAttr(acL('Abrir la nómina de ', 'Obrir la nòmina de ') + gpMes(m) + ' ' + anio)}">
      <div class="nom-mes-n">${corto(m)}</div><div class="nom-mes-e">${nueva ? `<span class="nom-punto"></span>${acL('Nueva', 'Nova')}` : '✔ ' + acL('Vista', 'Vista')}</div>${lista.length > 1 ? `<div class="nom-mas">+${lista.length - 1}</div>` : ''}</button>`;
  };
  const hayVarias = Object.values(porMes).some(l => l.length > 1) || delAnio.some(n => n.concepto);
  cuerpo.innerHTML = `
    <section class="nom-hero"><div>
      <div class="nom-eyebrow">${acL('Tu última nómina', 'La teva darrera nòmina')}${ultima.visto_en ? '' : ` <span class="nom-nueva">${acL('Nueva', 'Nova')}</span>`}</div>
      <div class="nom-titulo">${escAttr(gpMes(ultima.mes))} ${ultima.anio}</div>
      <div class="nom-sub">${acL('Publicada el', 'Publicada el')} ${gpFecha(ultima.subido_en)}${nuevas > 1 ? ' · ' + acL(`${nuevas} nóminas sin abrir`, `${nuevas} nòmines sense obrir`) : ''}</div></div>
      <button class="nom-abrir" onclick="gpAbrirNomina(0)">⬇️ ${acL('Abrir PDF', 'Obrir PDF')}</button></section>
    <div class="nom-anios">${anios.map(a => `<button class="nom-anio${a === anio ? ' on' : ''}" onclick="window.__gpAnio=${a};renderGestionPersonal('nominas')">${a}</button>`).join('')}<span class="nom-cuenta">${delAnio.length} ${acL(delAnio.length === 1 ? 'nómina' : 'nóminas', delAnio.length === 1 ? 'nòmina' : 'nòmines')}</span></div>
    <div class="nom-grid">${meses.map(baldosa).join('')}</div>
    ${hayVarias ? `<details class="nom-det" ${Object.values(porMes).some(l => l.length > 1) ? 'open' : ''}><summary>${acL('Ver detalle de', 'Veure detall de')} ${anio}</summary>${delAnio.map(n => `<div class="nom-fila"><span><strong>${escAttr(gpMes(n.mes))}</strong>${n.concepto ? ' · ' + escAttr(n.concepto) : ''}<br><span class="nom-fila-s">${acL('Publicada el', 'Publicada el')} ${gpFecha(n.subido_en)}${n.visto_en ? ' · ' + acL('vista el', 'vista el') + ' ' + gpFecha(n.visto_en) : ''}</span></span>
      <button class="link-btn" onclick="gpAbrirNomina(${idx(n)})">⬇️ ${acL('Abrir', 'Obrir')}</button></div>`).join('')}</details>` : ''}
    <p class="nom-priv">🔒 ${acL('Solo tú ves tus nóminas. Los PDF se abren con un enlace que caduca al minuto y cada apertura queda anotada en un registro que consulta RR. HH.', 'Només tu veus les teves nòmines. Els PDF s\'obren amb un enllaç que caduca al minut i cada obertura queda anotada en un registre que consulta RR. HH.')}</p>`;
}

// ← 01-intranet.js
async function gpAbrirNomina(i){
  const n = (window.__gpDatos.nominas || [])[i]; if(!n) return;
  await gpAbrirArchivo(n.archivo_ruta, n.persona_email, 'nómina', n.id);
  setTimeout(() => { if(window.__gpTab === 'nominas') renderGestionPersonal('nominas'); }, 600);
}

// ← 01-intranet.js
async function gpRenderArchivos(cuerpo){
  const { data, error } = await sb.from('personal_documentos').select('*').eq('persona_email', gpYo()).order('subido_en', { ascending: false });
  if(error){ cuerpo.innerHTML = gpAviso(escAttr(error.message)); return; }
  window.__gpDatos.docs = data || [];
  cuerpo.innerHTML = `
    <div class="panel-card" style="margin-bottom:12px;"><h3 style="margin-top:0;">${acL('Mis archivos', 'Els meus arxius')}</h3>
    ${data.length ? data.map((d, i) => `<div class="panel-stat-row" style="align-items:center;gap:8px;flex-wrap:wrap;">
      <span><strong>${escAttr(d.nombre)}</strong> <span class="chip" style="font-size:10.5px;">${escAttr(gpCat(d.categoria))}</span><br><span class="subtle" style="font-size:11px;margin:0;">${gpFecha(d.subido_en)} · ${d.subido_por_la_persona ? acL('subido por ti', 'pujat per tu') : acL('subido por RR. HH.', 'pujat per RR. HH.')}</span></span>
      <span style="display:flex;gap:10px;"><button class="link-btn" onclick="gpAbrirDoc(${i})">⬇️ ${acL('Abrir', 'Obrir')}</button>${d.subido_por_la_persona ? `<button class="link-btn" style="color:var(--alert);" onclick="gpBorrarDoc(${i})">${acL('Borrar', 'Esborrar')}</button>` : ''}</span></div>`).join('')
      : `<div class="empty-note">${acL('Aún no hay archivos.', 'Encara no hi ha arxius.')}</div>`}</div>
    <div class="panel-card"><h3 style="margin-top:0;">${acL('Añadir un archivo', 'Afegir un arxiu')}</h3>
      <div class="field"><label>${acL('Tipo', 'Tipus')}</label><select id="gp-doc-cat">${GP_CATEGORIAS.map(c => `<option value="${c[0]}">${LANG_I === 'ca' ? c[2] : c[1]}</option>`).join('')}</select></div>
      <div class="field"><label>${acL('Nombre (opcional)', 'Nom (opcional)')}</label><input type="text" id="gp-doc-nombre"></div>
      <div class="field"><label>${acL('Archivo (máx. 10 MB)', 'Arxiu (màx. 10 MB)')}</label><input type="file" id="gp-doc-file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"></div>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="gpSubirDocPropio()">⬆️ ${acL('Subir', 'Pujar')}</button></div>`;
}

// ← 01-intranet.js
async function gpAbrirDoc(i){ const d = (window.__gpDatos.docs || [])[i]; if(d) await gpAbrirArchivo(d.archivo_ruta, d.persona_email, 'archivo'); }

// ← 01-intranet.js
async function gpSubirDocPropio(){
  const f = document.getElementById('gp-doc-file').files[0], err = gpArchivoValido(f);
  if(err){ alert(err); return; }
  const ruta = `${gpYo()}/archivos/${Date.now()}_${rutaSeguraArchivo(f.name)}`;
  const up = await sb.storage.from('personal').upload(ruta, f);
  if(up.error){ alert(up.error.message); return; }
  const nombre = document.getElementById('gp-doc-nombre').value.trim() || f.name;
  const ins = await sb.from('personal_documentos').insert({ persona_email: gpYo(), categoria: document.getElementById('gp-doc-cat').value, nombre, archivo_ruta: ruta, subido_por_email: gpYo(), subido_por_la_persona: true });
  if(ins.error){ await sb.storage.from('personal').remove([ruta]); alert(ins.error.message); return; }
  await gpRegistrar('subida', 'archivo', gpYo(), nombre);
  renderGestionPersonal('archivos');
}

// ← 01-intranet.js
async function gpBorrarDoc(i){
  const d = (window.__gpDatos.docs || [])[i]; if(!d) return;
  if(!confirm(acL('¿Borrar este archivo?', 'Esborrar aquest arxiu?'))) return;
  const r = await sb.from('personal_documentos').delete().eq('id', d.id);
  if(r.error){ alert(r.error.message); return; }
  await sb.storage.from('personal').remove([d.archivo_ruta]);
  await gpRegistrar('borrado', 'archivo', d.persona_email, d.nombre);
  renderGestionPersonal('archivos');
}

// ← 01-intranet.js
function gpFormacionFormHtml(prefijo, persona){
  return `<div class="field"><label>${acL('Título del curso', 'Títol del curs')}</label><input type="text" id="${prefijo}-titulo"></div>
    <div class="field"><label>${acL('Entidad', 'Entitat')}</label><input type="text" id="${prefijo}-entidad"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;"><div class="field" style="flex:1;min-width:130px;"><label>${acL('Fecha', 'Data')}</label><input type="date" id="${prefijo}-fecha"></div>
      <div class="field" style="flex:1;min-width:100px;"><label>${acL('Horas', 'Hores')}</label><input type="number" min="0" step="0.5" id="${prefijo}-horas"></div></div>
    <label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0;"><input type="checkbox" id="${prefijo}-oblig"> ${acL('Formación obligatoria', 'Formació obligatòria')}</label>
    <div class="field"><label>${acL('Certificado (opcional, máx. 10 MB)', 'Certificat (opcional, màx. 10 MB)')}</label><input type="file" id="${prefijo}-file" accept=".pdf,.jpg,.jpeg,.png"></div>`;
}

// ← 01-intranet.js
async function gpGuardarFormacion(prefijo, persona, carpeta, recargar){
  const v = id => (document.getElementById(`${prefijo}-${id}`) || {}).value;
  const titulo = (v('titulo') || '').trim();
  if(!titulo){ alert(acL('Escribe el título del curso.', 'Escriu el títol del curs.')); return; }
  const f = document.getElementById(`${prefijo}-file`).files[0];
  let ruta = null;
  if(f){
    const err = gpArchivoValido(f); if(err){ alert(err); return; }
    ruta = `${persona}/${carpeta}/${Date.now()}_${rutaSeguraArchivo(f.name)}`;
    const up = await sb.storage.from('personal').upload(ruta, f);
    if(up.error){ alert(up.error.message); return; }
  }
  const ins = await sb.from('personal_formaciones').insert({ persona_email: persona, titulo, entidad: (v('entidad') || '').trim() || null, fecha: v('fecha') || null,
    horas: v('horas') ? Number(v('horas')) : null, obligatoria: !!document.getElementById(`${prefijo}-oblig`).checked, archivo_ruta: ruta, creado_por_email: gpYo() });
  if(ins.error){ if(ruta) await sb.storage.from('personal').remove([ruta]); alert(ins.error.message); return; }
  await gpRegistrar('subida', 'formación', persona, titulo);
  recargar();
}

// ← 01-intranet.js
function gpListaFormacionesHtml(lista, clave){
  if(!lista.length) return `<div class="empty-note">${acL('Aún no hay formaciones.', 'Encara no hi ha formacions.')}</div>`;
  return lista.map((f, i) => `<div class="panel-stat-row" style="align-items:center;gap:8px;flex-wrap:wrap;">
    <span><strong>${escAttr(f.titulo)}</strong>${f.obligatoria ? ` <span class="chip gold" style="font-size:10.5px;">${acL('obligatoria', 'obligatòria')}</span>` : ''}<br><span class="subtle" style="font-size:11px;margin:0;">${[f.entidad ? escAttr(f.entidad) : '', f.fecha ? gpFecha(f.fecha) : '', f.horas ? f.horas + ' h' : ''].filter(Boolean).join(' · ')}</span></span>
    <span style="display:flex;gap:10px;">${f.archivo_ruta ? `<button class="link-btn" onclick="gpAbrirFormacion('${clave}', ${i})">⬇️ ${acL('Certificado', 'Certificat')}</button>` : ''}<button class="link-btn" style="color:var(--alert);" onclick="gpBorrarFormacion('${clave}', ${i})">${acL('Borrar', 'Esborrar')}</button></span></div>`).join('');
}

// ← 01-intranet.js
async function gpRenderFormacion(cuerpo){
  const { data, error } = await sb.from('personal_formaciones').select('*').eq('persona_email', gpYo()).order('fecha', { ascending: false });
  if(error){ cuerpo.innerHTML = gpAviso(escAttr(error.message)); return; }
  window.__gpDatos.forms = data || [];
  const horas = (data || []).reduce((s, f) => s + (Number(f.horas) || 0), 0);
  cuerpo.innerHTML = `<div class="panel-card" style="margin-bottom:12px;"><h3 style="margin-top:0;">${acL('Mi historial de formación', 'El meu historial de formació')}${horas ? ` <span class="subtle" style="font-size:12px;">· ${horas} h</span>` : ''}</h3>
      ${gpListaFormacionesHtml(data, 'forms')}
      ${IS_JOVENES ? '' : `<p style="margin:12px 0 0;"><button class="link-btn" onclick="showScreen('aulavirtual');renderAulaVirtualScreen()">🎥 ${acL('Ir al Aula Virtual', 'Anar a l\'Aula Virtual')}</button></p>`}</div>
    <div class="panel-card"><h3 style="margin-top:0;">${acL('Añadir una formación', 'Afegir una formació')}</h3>${gpFormacionFormHtml('gp-f', gpYo())}
      <button class="primary-btn" style="width:auto;margin:0;" onclick="gpGuardarFormacion('gp-f', gpYo(), 'archivos', () => renderGestionPersonal('formacion'))">➕ ${acL('Guardar', 'Desar')}</button></div>`;
}

// ← 01-intranet.js
async function gpAbrirFormacion(clave, i){ const f = (window.__gpDatos[clave] || [])[i]; if(f && f.archivo_ruta) await gpAbrirArchivo(f.archivo_ruta, f.persona_email, 'formación'); }

// ← 01-intranet.js
async function gpBorrarFormacion(clave, i){
  const f = (window.__gpDatos[clave] || [])[i]; if(!f) return;
  if(!confirm(acL('¿Borrar esta formación?', 'Esborrar aquesta formació?'))) return;
  const r = await sb.from('personal_formaciones').delete().eq('id', f.id);
  if(r.error){ alert(r.error.message); return; }
  if(f.archivo_ruta) await sb.storage.from('personal').remove([f.archivo_ruta]);
  await gpRegistrar('borrado', 'formación', f.persona_email, f.titulo);
  if(clave === 'forms') renderGestionPersonal('formacion'); else gpRrhhAbrirPersona();
}

// ← 01-intranet.js
function gpMesClave(iso){ const d = new Date(iso || 0); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }

// ← 01-intranet.js
function gpMesTexto(k){ const [a, m] = k.split('-').map(Number); const t = new Date(a, m - 1, 1).toLocaleDateString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); }

// ← 01-intranet.js
function gpPorMesHtml(items, fecha, html, abiertos){
  const g = {}; items.forEach((x, i) => { const k = gpMesClave(fecha(x)); (g[k] = g[k] || []).push(i); });
  return Object.keys(g).sort().reverse().map((k, n) => `<details class="gp-mes"${n < (abiertos == null ? 1 : abiertos) ? ' open' : ''}><summary><span>🗓️ <strong>${escAttr(gpMesTexto(k))}</strong></span><span class="chip">${g[k].length}</span></summary><div class="gp-mes-c">${g[k].map(i => html(items[i], i)).join('')}</div></details>`).join('');
}

// ← 01-intranet.js
async function gpRenderComunicaciones(cuerpo){
  const yo = gpYo();
  const [com, lec] = await Promise.all([
    sb.from('personal_comunicados').select('*').or(`para_todos.eq.true,persona_email.eq."${yo}"`).order('creado_en', { ascending: false }).limit(60),
    sb.from('personal_comunicados_lecturas').select('comunicado_id').eq('persona_email', yo)
  ]);
  if(com.error){ cuerpo.innerHTML = gpAviso(escAttr(com.error.message)); return; }
  const leidos = new Set((lec.data || []).map(x => x.comunicado_id));
  window.__gpDatos.com = com.data || [];
  const comHtml = (c, i) => {
    const leido = leidos.has(c.id);
    return `<details class="gp-com${leido ? '' : ' nuevo'}"${leido ? '' : ' open'}><summary><span class="gp-com-t">${leido ? '✔️' : '🔵'} <strong>${escAttr(c.titulo)}</strong></span><span class="subtle" style="margin:0;font-size:11.5px;">${gpFecha(c.creado_en)}</span></summary><div class="gp-com-c">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;"><strong>${escAttr(c.titulo)}</strong><span class="subtle" style="margin:0;font-size:11.5px;">${gpFecha(c.creado_en)}${c.para_todos ? '' : ' · ' + acL('para ti', 'per a tu')}</span></div>
      <p style="margin:8px 0;font-size:13.5px;line-height:1.55;white-space:pre-wrap;">${escAttr(c.texto)}</p>
      ${leido ? `<span class="chip good" style="font-size:11px;">✔ ${acL('Leído', 'Llegit')}</span>` : `<button class="primary-btn" style="width:auto;margin:0;" onclick="gpConfirmarLectura(${i})">${c.requiere_lectura ? '✔ ' + acL('Confirmo que lo he leído', 'Confirmo que ho he llegit') : acL('Marcar como leído', 'Marcar com a llegit')}</button>`}</div></details>`;
  };
  const todos = com.data || [], sinLeer = todos.map((c, i) => [c, i]).filter(([c]) => !leidos.has(c.id)), leidosL = todos.map((c, i) => [c, i]).filter(([c]) => leidos.has(c.id));
  cuerpo.innerHTML = todos.length ? (sinLeer.length ? `<div class="gp-sec-t">📬 ${acL('Sin leer', 'Sense llegir')} <span class="chip gold">${sinLeer.length}</span></div>${sinLeer.map(([c, i]) => comHtml(c, i)).join('')}` : `<div class="gp-al-dia">✅ ${acL('Lo tienes todo leído.', 'Ho tens tot llegit.')}</div>`)
    + (leidosL.length ? `<div class="gp-sec-t">📂 ${acL('Leídas, por mes', 'Llegides, per mes')}</div>${gpPorMesHtml(leidosL, x => x[0].creado_en, x => comHtml(x[0], x[1]), sinLeer.length ? 0 : 1)}` : '')
    : `<div class="empty-note">${acL('No hay comunicaciones.', 'No hi ha comunicacions.')}</div>`;
}

// ← 01-intranet.js
async function gpConfirmarLectura(i){
  const c = (window.__gpDatos.com || [])[i]; if(!c) return;
  const r = await sb.from('personal_comunicados_lecturas').insert({ comunicado_id: c.id, persona_email: gpYo() });
  if(r.error && !/duplicate/i.test(r.error.message)){ alert(r.error.message); return; }
  renderGestionPersonal('comunicaciones');
}

// ← 01-intranet.js
function gpIrASeccion(){
  const h = document.querySelector('#gestionpersonal-content .gp-sec'); if(!h) return;
  const y = h.getBoundingClientRect().top, alto = window.innerHeight || 800;
  if(y < 8 || y > alto * 0.55){
    window.scrollTo({ top: Math.max(0, window.scrollY + y - 12), behavior: 'auto' });   // salto directo: el desplazamiento suave se cortaba al marcar el menú
  }
}

// ← 01-intranet.js
async function gpRenderRrhh(cuerpo, sinPestanas){
  const subs = gpRrhhSubs();
  if(!subs.some(s => s[0] === window.__gpSub)) window.__gpSub = subs[0][0];
  if(sinPestanas) cuerpo.innerHTML = '<div id="gp-rrhh-cuerpo"></div>';
  else cuerpo.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">${subs.map(([k, t]) => `<button class="link-btn" style="font-size:12.5px;border:1px solid ${window.__gpSub === k ? 'var(--gold)' : 'var(--line)'};background:${window.__gpSub === k ? 'var(--gold-soft)' : 'transparent'};border-radius:999px;padding:3px 12px;" onclick="window.__gpSub='${k}';renderGestionPersonal('rrhh')">${t}</button>`).join('')}</div><div id="gp-rrhh-cuerpo"></div>`;
  const c = document.getElementById('gp-rrhh-cuerpo');
  if(window.__gpSub === 'resumen') await gpRrhhResumen(c);
  else if(window.__gpSub === 'avisos') await gpRrhhAvisos(c);
  else if(window.__gpSub === 'docgen') await gpRrhhDocGen(c);
  else if(window.__gpSub === 'nominas') await gpRrhhNominas(c);
  else if(window.__gpSub === 'personas') await gpRrhhPersonas(c);
  else if(window.__gpSub === 'registro') await gpRrhhRegistro(c);
  else if(window.__gpSub === 'horarios') await gpRrhhHorarios(c);
  else if(window.__gpSub === 'fichajes') await gpRrhhFichajes(c);
  else if(window.__gpSub === 'vacaciones') await gpRrhhVacaciones(c);
  else if(window.__gpSub === 'fichajes') await gpRrhhFichajes(c);
  else await gpRrhhComunicados(c);
}

// ← 01-intranet.js
async function gpPersonasActivas(){
  const { data } = await sb.from('staff').select('email, nombre, activo').eq('activo', true).order('nombre', { ascending: true });
  window.__gpPersonas = (data || []).map(s => ({ email: String(s.email).toLowerCase(), nombre: s.nombre || s.email }));
  return window.__gpPersonas;
}

// ← 01-intranet.js
const gpNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ← 01-intranet.js
function gpAdivinar(nombreArchivo, personas){
  const f = ' ' + gpNorm(nombreArchivo.replace(/\.[^.]+$/, '')) + ' ';
  let mejor = null, mejorN = 0, empate = false;
  personas.forEach(p => {
    const palabras = gpNorm(p.nombre).split(' ').filter(w => w.length >= 3);
    let n = palabras.filter(w => f.includes(' ' + w + ' ')).length;
    const local = gpNorm(p.email.split('@')[0]);
    if(local.length >= 4 && f.includes(local)) n += 2;
    if(n > mejorN){ mejor = p; mejorN = n; empate = false; } else if(n === mejorN && n > 0) empate = true;
  });
  return (mejor && !empate) ? mejor.email : '';
}

// ← 01-intranet.js
async function gpRrhhResumen(c){
  const hoy = new Date();
  const mes = hoy.getMonth() === 0 ? 12 : hoy.getMonth(), anio = hoy.getMonth() === 0 ? hoy.getFullYear() - 1 : hoy.getFullYear();
  const [personas, nom, com, lec, avi] = await Promise.all([
    gpPersonasActivas(),
    sb.from('personal_nominas').select('persona_email').eq('anio', anio).eq('mes', mes),
    sb.from('personal_comunicados').select('*').eq('requiere_lectura', true).order('creado_en', { ascending: false }).limit(20),
    sb.from('personal_comunicados_lecturas').select('comunicado_id, persona_email'),
    sb.from('avisos_intranet').select('*').eq('activo', true).not('fecha_limite', 'is', null).order('fecha_limite', { ascending: true })
  ]);
  const con = new Set((nom.data || []).map(x => String(x.persona_email).toLowerCase()));
  const sinNomina = personas.filter(p => !con.has(p.email));
  window.__gpSinNomina = sinNomina;
  const lecturas = {}; (lec.data || []).forEach(l => { (lecturas[l.comunicado_id] = lecturas[l.comunicado_id] || new Set()).add(String(l.persona_email).toLowerCase()); });
  window.__gpPend = [];
  const pendCom = (com.data || []).map(x => {
    const destino = x.para_todos ? personas : personas.filter(p => p.email === String(x.persona_email || '').toLowerCase());
    const faltan = destino.filter(p => !(lecturas[x.id] || new Set()).has(p.email));
    return { x, faltan };
  }).filter(o => o.faltan.length);
  window.__gpPend = pendCom;
  const limite = new Date(hoy.getTime() + 7 * 86400000).toISOString().slice(0, 10), hoyIso = hoy.toISOString().slice(0, 10);
  const proximos = (avi.data || []).filter(a => a.fecha_limite <= limite);
  const subvR = await subvencionesResumenHtml();
  const bloque = (titulo, cuerpo, ok) => `<div class="panel-card" style="margin-bottom:12px;${ok ? '' : 'border-color:var(--ochre);'}"><h3 style="margin-top:0;">${titulo}</h3>${cuerpo}</div>`;
  c.innerHTML = `<p class="subtle" style="margin:0 0 12px;">${acL('Esto se calcula solo cada vez que abres este panel: no tienes que acordarte de nada.', 'Això es calcula sol cada cop que obres aquest panell: no t\'has de recordar de res.')}</p>
    ${bloque(`🧾 ${acL('Nóminas de', 'Nòmines de')} ${escAttr(gpMes(mes))} ${anio}`, sinNomina.length
      ? `<p style="margin:0 0 8px;">${acL(`Faltan ${sinNomina.length} de ${personas.length} personas:`, `Falten ${sinNomina.length} de ${personas.length} persones:`)} <strong>${sinNomina.map(p => escAttr(p.nombre)).join(', ')}</strong></p><button class="primary-btn" style="width:auto;margin:0;" onclick="window.__gpSub='nominas';renderGestionPersonal('rrhh')">⬆️ ${acL('Cargar nóminas', 'Carregar nòmines')}</button>`
      : `<div class="empty-note" style="margin:0;">✅ ${acL('Todas las nóminas del mes están subidas.', 'Totes les nòmines del mes estan pujades.')}</div>`, !sinNomina.length)}
    ${bloque(`📣 ${acL('Comunicados sin confirmar', 'Comunicats sense confirmar')}`, pendCom.length
      ? pendCom.map((o, i) => `<div class="panel-stat-row" style="align-items:flex-start;gap:8px;flex-wrap:wrap;"><span><strong>${escAttr(o.x.titulo)}</strong><br><span class="subtle" style="font-size:11.5px;margin:0;">${acL('Sin confirmar:', 'Sense confirmar:')} ${o.faltan.map(p => escAttr(p.nombre)).join(', ')}</span></span><button class="link-btn" onclick="gpRecordarComunicado(${i})">🔔 ${acL('Recordar a quien falta', 'Recordar a qui falta')}</button></div>`).join('')
      : `<div class="empty-note" style="margin:0;">✅ ${acL('Nadie tiene confirmaciones pendientes.', 'Ningú té confirmacions pendents.')}</div>`, !pendCom.length)}
    ${subvR.html ? bloque(`💶 ${acL('Subvenciones: plazos y páginas por revisar', 'Subvencions: terminis i pàgines per revisar')}`, subvR.html + `<div style="margin-top:8px;"><span class="link-btn" onclick="showScreen('subvenciones');renderSubvencionesScreen()">${acL('Abrir subvenciones →', 'Obrir subvencions →')}</span></div>`, !subvR.n) : ''}
    ${bloque(`📢 ${acL('Avisos que caducan pronto', 'Avisos que caduquen aviat')}`, proximos.length
      ? proximos.map(a => `<div class="panel-stat-row"><span><strong>${escAttr(a.titulo)}</strong></span><span class="chip ${a.fecha_limite < hoyIso ? '' : 'gold'}" style="font-size:11px;">${a.fecha_limite < hoyIso ? acL('Caducado', 'Caducat') : acL('Hasta', 'Fins')} ${gpFecha(a.fecha_limite)}</span></div>`).join('')
      : `<div class="empty-note" style="margin:0;">${acL('No hay avisos que caduquen esta semana.', 'No hi ha avisos que caduquin aquesta setmana.')}</div>`, !proximos.length)}`;
}

// ← 01-intranet.js
async function gpRecordarComunicado(i){
  const o = (window.__gpPend || [])[i]; if(!o) return;
  if(!confirm(acL(`¿Enviar un recordatorio a ${o.faltan.length} persona(s)?`, `Enviar un recordatori a ${o.faltan.length} persona(es)?`))) return;
  const r = await Promise.all(o.faltan.map(p => sb.from('personal_comunicados').insert({ titulo: acL('Recordatorio: ', 'Recordatori: ') + o.x.titulo, texto: acL('Todavía no has confirmado la lectura de este comunicado. Búscalo en Mi gestión personal › Comunicados y confírmalo.\n\n', 'Encara no has confirmat la lectura d\'aquest comunicat. Cerca\'l a La meva gestió personal › Comunicats i confirma\'l.\n\n') + (o.x.texto || ''), para_todos: false, persona_email: p.email, requiere_lectura: false, creado_por_email: gpYo() })));
  const fallo = r.find(x => x.error);
  if(fallo){ alert(fallo.error.message); return; }
  alert(acL('Recordatorios enviados.', 'Recordatoris enviats.'));
}

// ← 01-intranet.js
async function gpRrhhAvisos(c){
  const { data } = await sb.from('avisos_intranet').select('*').order('creado_en', { ascending: false }).limit(60);
  const ca = LANG_I === 'ca';
  c.innerHTML = `<div class="panel-card"><h3 style="margin-top:0;">${ca ? 'Notícies i recordatoris' : 'Noticias y recordatorios'}</h3>
    <p class="subtle" style="margin:0 0 10px;">${ca ? 'Els avisos actius es veuen al Panell general de tot el personal.' : 'Los avisos activos se ven en el Panel general de todo el personal.'}</p>
    ${(() => { const fila = a => `<div class="panel-stat-row"><span><strong>${escAttr(a.titulo)}</strong>${a.descripcion ? `<br><span class="subtle" style="font-size:11px;margin:0;">${escAttr(a.descripcion)}</span>` : ''}${a.fecha_limite ? `<br><span class="subtle" style="font-size:11px;margin:0;">${acL('Hasta', 'Fins')} ${gpFecha(a.fecha_limite)}</span>` : ''}</span>
      <span style="display:flex;align-items:center;gap:8px;"><span class="chip ${a.activo ? 'good' : 'off'}">${a.activo ? (ca ? 'Actiu' : 'Activo') : (ca ? 'Ocult' : 'Oculto')}</span>
      <button class="link-btn" style="font-size:11px;" onclick="toggleAvisoActivo('${a.id}', ${!a.activo})">${a.activo ? 'Ocultar' : 'Mostrar'}</button>
      <button class="link-btn" style="font-size:11px;color:var(--alert);" onclick="borrarAviso('${a.id}')">${ca ? 'Esborrar' : 'Borrar'}</button></span></div>`;
      const act = (data || []).filter(a => a.activo), ocu = (data || []).filter(a => !a.activo);
      return (data && data.length) ? (act.length ? act.map(fila).join('') : '') + (ocu.length ? `<details class="gp-mes"><summary><span>🙈 <strong>${ca ? 'Ocults' : 'Ocultos'}</strong></span><span class="chip">${ocu.length}</span></summary><div class="gp-mes-c">${ocu.map(fila).join('')}</div></details>` : '') : `<div class="empty-note">${ca ? 'Encara no hi ha avisos.' : 'Todavía no hay avisos.'}</div>`; })()}
    <details class="gp-nuevo" style="margin-top:12px;"><summary><strong>➕ ${ca ? 'Publicar un avís nou' : 'Publicar un aviso nuevo'}</strong></summary><div style="margin-top:10px;">
      <div class="field"><input type="text" id="aviso-titulo" placeholder="${ca ? "Títol de l'avís" : 'Título del aviso'}"></div>
      <div class="field"><textarea id="aviso-descripcion" rows="2" placeholder="${ca ? 'Descripció (opcional)' : 'Descripción (opcional)'}"></textarea></div>
      <div class="field"><label>${ca ? 'Tipus' : 'Tipo'}</label><select id="aviso-tipo"><option value="info">${ca ? 'Informació' : 'Información'}</option><option value="convocatoria">${ca ? 'Convocatòria' : 'Convocatoria'}</option><option value="curso">${ca ? 'Curs' : 'Curso'}</option><option value="recordatorio">${ca ? 'Recordatori' : 'Recordatorio'}</option></select></div>
      <div class="field"><label>${ca ? 'Data límit (opcional)' : 'Fecha límite (opcional)'}</label><input type="date" id="aviso-fecha-limite"></div>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="crearAviso()">${ca ? '➕ Publicar avís' : '➕ Publicar aviso'}</button></div></details></div>`;
}

// ← 01-intranet.js
async function gpRrhhDocGen(c){
  const { data } = await sb.from('documentos_generales').select('*').order('creado_en', { ascending: false }).limit(80);
  window.__gpDocGen = data || [];
  c.innerHTML = `<div class="panel-card"><h3 style="margin-top:0;">${acL('Documentos generales', 'Documents generals')}</h3>
    <p class="subtle" style="margin:0 0 10px;">${acL('Plantillas, formularios, protocolos… para todo el equipo. Los ve todo el personal en Gestión documental.', 'Plantilles, formularis, protocols… per a tot l\'equip. Els veu tot el personal a Gestió documental.')}</p>
    <div class="field"><label>📁 ${acL('Carpeta', 'Carpeta')}</label><select id="gp-dg-cat" onchange="elegirCarpetaGeneral(this)">${[...new Set([...CATEGORIAS_DOC_GENERAL, ...(data || []).map(d => d.categoria).filter(Boolean)])].map(k => `<option value="${escAttr(k)}">${escAttr(k)}</option>`).join('')}<option value="__nueva__">➕ ${acL('Nueva carpeta…', 'Nova carpeta…')}</option></select></div>
    <div class="field"><input type="file" id="gp-dg-file" multiple></div>
    <button class="primary-btn" style="width:auto;margin:0 0 12px;" onclick="gpSubirDocGen()">⬆️ ${acL('Subir', 'Pujar')}</button>
    ${(data || []).length ? data.map((d, i) => `<div class="panel-stat-row" style="align-items:center;gap:8px;"><span><strong>${escAttr(d.nombre_archivo)}</strong><br><span class="subtle" style="font-size:11px;margin:0;">${escAttr(d.categoria || '')} · ${gpFecha(d.creado_en)}</span></span><span style="display:flex;gap:10px;"><button class="link-btn" onclick="verDocumentoStaff(window.__gpDocGen[${i}].ruta_storage)">⬇️ ${acL('Abrir', 'Obrir')}</button><button class="link-btn" style="color:var(--alert);" onclick="gpBorrarDocGen(${i})">${acL('Borrar', 'Esborrar')}</button></span></div>`).join('') : `<div class="empty-note">${acL('Todavía no hay documentos generales.', 'Encara no hi ha documents generals.')}</div>`}</div>`;
}

// ← 01-intranet.js
async function gpSubirDocGen(){
  const input = document.getElementById('gp-dg-file');
  if(!input || !input.files.length){ alert(acL('Elige uno o varios archivos.', 'Tria un o diversos fitxers.')); return; }
  const categoria = document.getElementById('gp-dg-cat').value, fallos = [];
  for(const f of [...input.files]){
    if(f.size > GP_MAX_BYTES){ fallos.push(`${f.name}: >10 MB`); continue; }
    const path = `generales/${Date.now()}_${rutaSeguraArchivo(f.name)}`;
    const up = await sb.storage.from('documentos').upload(path, f);
    if(up.error){ fallos.push(`${f.name}: ${up.error.message}`); continue; }
    const ins = await sb.from('documentos_generales').insert({ nombre_archivo: f.name, ruta_storage: path, categoria, subido_por_email: gpYo() });
    if(ins.error){ await sb.storage.from('documentos').remove([path]); fallos.push(`${f.name}: ${ins.error.message}`); }
  }
  if(fallos.length) alert(acL('No se pudieron subir:\n', 'No s\'han pogut pujar:\n') + fallos.join('\n'));
  renderGestionPersonal('rrhh');
}

// ← 01-intranet.js
async function gpBorrarDocGen(i){
  const d = (window.__gpDocGen || [])[i]; if(!d) return;
  if(!confirm(acL('¿Borrar este documento?', 'Esborrar aquest document?'))) return;
  const r = await sb.from('documentos_generales').delete().eq('id', d.id).select();
  if(r.error || !r.data || !r.data.length){ alert(r.error ? r.error.message : acL('No se ha podido borrar (falta ejecutar el SQL 25).', 'No s\'ha pogut esborrar (cal executar l\'SQL 25).')); return; }
  try { await sb.storage.from('documentos').remove([d.ruta_storage]); } catch(e){}
  renderGestionPersonal('rrhh');
}

// ← 01-intranet.js
async function gpRrhhNominas(c){
  const personas = await gpPersonasActivas();
  const hoy = new Date(), anioAct = hoy.getFullYear();
  const mesPrev = hoy.getMonth() === 0 ? 12 : hoy.getMonth();
  c.innerHTML = `<div class="panel-card"><h3 style="margin-top:0;">${acL('Cargar nóminas', 'Carregar nòmines')}</h3>
    <p class="subtle" style="margin:0 0 10px;font-size:12.5px;">${acL('Elige el mes, selecciona de una vez todos los PDF que te manda la gestoría (un PDF por persona) y revisa a quién corresponde cada uno. Para que se asignen solos, el nombre del archivo debe llevar el nombre de la persona.', 'Tria el mes, selecciona d\'una vegada tots els PDF que envia la gestoria (un PDF per persona) i revisa a qui correspon cadascun. Perquè s\'assignin sols, el nom de l\'arxiu ha de portar el nom de la persona.')}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <div class="field" style="flex:1;min-width:110px;"><label>${acL('Año', 'Any')}</label><select id="gp-n-anio">${[anioAct + 1, anioAct, anioAct - 1, anioAct - 2].map(a => `<option value="${a}"${a === anioAct ? ' selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="field" style="flex:2;min-width:150px;"><label>${acL('Mes o paga', 'Mes o paga')}</label><select id="gp-n-mes">${Array.from({ length: 14 }, (_, i) => i + 1).map(m => `<option value="${m}"${m === mesPrev ? ' selected' : ''}>${gpMes(m)}</option>`).join('')}</select></div></div>
    <div class="field"><label>👤 ${acL('¿A quién se la subes?', 'A qui la puges?')}</label>
      <select id="gp-n-persona" onchange="gpPrepararNominas()"><option value="">${acL('— Cada PDF a la persona que le corresponda (elegir abajo) —', '— Cada PDF a la persona que li correspongui (triar a sota) —')}</option>${personas.map(p => `<option value="${escAttr(p.email)}">${escAttr(p.nombre)}</option>`).join('')}</select>
      <div class="subtle" style="font-size:11.5px;margin-top:4px;">${acL('Si es una sola nómina, elige aquí a la persona. Si subes varias de golpe, déjalo así y asigna cada PDF abajo.', 'Si és una sola nòmina, tria aquí la persona. Si en puges diverses de cop, deixa-ho així i assigna cada PDF a sota.')}</div></div>
    <div class="field"><label>${acL('PDF de nóminas', 'PDF de nòmines')}</label><input type="file" id="gp-n-files" accept=".pdf" multiple onchange="gpPrepararNominas()"></div>
    <div id="gp-n-previa"></div></div>
    <div class="panel-card gp-hist" id="gp-n-hist"><div class="placeholder">${TI[LANG_I].cargando}</div></div>`;
  window.__gpHist = window.__gpHist || { anio: String(anioAct), mes: '', persona: '' };
  gpNomHistorial();
}

// ← 01-intranet.js
function gpNomArchivo(ruta){ const n = String(ruta || '').split('/').pop() || ''; return n.replace(/^\d{4}-\d{2}_\d+_/, ''); }

// ← 01-intranet.js
function gpNomPersona(email){ const p = (window.__gpPersonas || []).find(x => x.email === String(email || '').toLowerCase()); return p ? p.nombre : (email || '—'); }

// ← 01-intranet.js
async function gpNomHistorial(){
  const host = document.getElementById('gp-n-hist'); if(!host) return;
  const F = window.__gpHist || {};
  if(!window.__gpPersonas) await gpPersonasActivas();
  let q = sb.from('personal_nominas').select('*');
  if(F.anio) q = q.eq('anio', Number(F.anio));
  if(F.mes) q = q.eq('mes', Number(F.mes));
  if(F.persona) q = q.eq('persona_email', F.persona);
  const { data, error } = await q.order('anio', { ascending: false }).order('mes', { ascending: false }).limit(2000);
  const lista = (data || []).slice().sort((a, b) => (b.anio - a.anio) || (b.mes - a.mes) || String(b.subido_en || '').localeCompare(String(a.subido_en || '')));
  window.__gpDatos = window.__gpDatos || {}; window.__gpDatos.hn = lista;
  const anioAct = new Date().getFullYear();
  const grupos = {}; lista.forEach((n, i) => { const k = n.anio + '-' + String(n.mes).padStart(2, '0'); (grupos[k] = grupos[k] || []).push(i); });
  const filtros = `<div class="gp-hist-f">
      <select onchange="window.__gpHist.anio=this.value;gpNomHistorial()"><option value="">${acL('Todos los años', 'Tots els anys')}</option>${[anioAct + 1, anioAct, anioAct - 1, anioAct - 2, anioAct - 3].map(a => `<option value="${a}"${String(F.anio) === String(a) ? ' selected' : ''}>${a}</option>`).join('')}</select>
      <select onchange="window.__gpHist.mes=this.value;gpNomHistorial()"><option value="">${acL('Todos los meses', 'Tots els mesos')}</option>${Array.from({ length: 14 }, (_, i) => i + 1).map(m => `<option value="${m}"${String(F.mes) === String(m) ? ' selected' : ''}>${escAttr(gpMes(m))}</option>`).join('')}</select>
      <select onchange="window.__gpHist.persona=this.value;gpNomHistorial()"><option value="">${acL('Todas las personas', 'Totes les persones')}</option>${(window.__gpPersonas || []).map(p => `<option value="${escAttr(p.email)}"${F.persona === p.email ? ' selected' : ''}>${escAttr(p.nombre)}</option>`).join('')}</select>
    </div>`;
  const fila = i => { const n = lista[i];
    return `<div class="gp-hist-r" id="gp-hn-${i}">
      <div class="gp-hist-x"><strong>${escAttr(gpNomPersona(n.persona_email))}</strong>
        <span>📄 ${escAttr(gpNomArchivo(n.archivo_ruta))}</span>
        <small>${acL('Subida el', 'Pujada el')} ${gpFecha(n.subido_en)}${n.subido_por_email ? ' · ' + acL('por', 'per') + ' ' + escAttr(gpNomPersona(n.subido_por_email)) : ''} · ${n.visto_en ? '👁️ ' + acL('ya abierta', 'ja oberta') : '🔵 ' + acL('sin abrir', 'sense obrir')}</small></div>
      <div class="gp-hist-a">
        <button onclick="gpRrhhAbrir('hn', ${i}, 'nómina')">👁️ ${acL('Ver', 'Veure')}</button>
        <button onclick="gpNomCorregir(${i})">✏️ ${acL('Corregir', 'Corregir')}</button>
        <button class="gp-hist-del" onclick="gpNomBorrar([${i}])">🗑️ ${acL('Borrar', 'Esborrar')}</button>
      </div></div>`; };
  host.innerHTML = `<div class="gp-hist-cab"><h3 style="margin:0;">📚 ${acL('Histórico de nóminas subidas', 'Històric de nòmines pujades')}</h3><span class="chip">${lista.length}</span></div>
    <p class="subtle" style="margin:4px 0 10px;font-size:12.5px;">${acL('Todas las nóminas que se han subido, por mes. Si alguna está mal, pulsa <strong>✏️ Corregir</strong> (otra persona u otro mes) o <strong>🗑️ Borrar</strong>.', 'Totes les nòmines que s\'han pujat, per mes. Si n\'hi ha alguna malament, prem <strong>✏️ Corregir</strong> (una altra persona o un altre mes) o <strong>🗑️ Esborrar</strong>.')}</p>
    ${filtros}
    ${error ? `<div class="auth-error">${escAttr(error.message)}</div>` : ''}
    ${lista.length ? Object.keys(grupos).sort().reverse().map(k => { const ids = grupos[k], n0 = lista[ids[0]];
      return `<details class="gp-hist-g" ${Object.keys(grupos).length <= 3 ? 'open' : ''}><summary><span>🗓️ <strong>${escAttr(gpMes(n0.mes))} ${n0.anio}</strong> · ${ids.length} ${ids.length === 1 ? acL('nómina', 'nòmina') : acL('nóminas', 'nòmines')}</span>
        <button class="gp-hist-del" onclick="event.preventDefault();event.stopPropagation();gpNomBorrar([${ids.join(',')}], true)">🗑️ ${acL('Borrar todo el mes', 'Esborrar tot el mes')}</button></summary>
        ${ids.map(fila).join('')}</details>`; }).join('')
      : `<div class="empty-note">${acL('No hay nóminas con estos filtros.', 'No hi ha nòmines amb aquests filtres.')}</div>`}`;
}

// ← 01-intranet.js
function gpNomCorregir(i){
  const n = (window.__gpDatos.hn || [])[i], r = document.getElementById('gp-hn-' + i); if(!n || !r) return;
  const a = r.querySelector('.gp-hist-a'), anioAct = new Date().getFullYear();
  a.innerHTML = `<div class="gp-hist-ed">
    <label>👤 ${acL('Persona', 'Persona')}<select id="gp-hc-p-${i}">${(window.__gpPersonas || []).map(p => `<option value="${escAttr(p.email)}"${p.email === String(n.persona_email).toLowerCase() ? ' selected' : ''}>${escAttr(p.nombre)}</option>`).join('')}</select></label>
    <label>🗓️ ${acL('Mes', 'Mes')}<span style="display:flex;gap:6px;"><select id="gp-hc-m-${i}">${Array.from({ length: 14 }, (_, k) => k + 1).map(m => `<option value="${m}"${m === n.mes ? ' selected' : ''}>${escAttr(gpMes(m))}</option>`).join('')}</select><select id="gp-hc-a-${i}">${[anioAct + 1, anioAct, anioAct - 1, anioAct - 2, anioAct - 3].map(y => `<option value="${y}"${y === n.anio ? ' selected' : ''}>${y}</option>`).join('')}</select></span></label>
    <span style="display:flex;gap:6px;"><button class="gp-hist-ok" onclick="gpNomGuardarCorreccion(${i})">💾 ${acL('Guardar', 'Desar')}</button><button onclick="gpNomHistorial()">${acL('Cancelar', 'Cancel·lar')}</button></span></div>`;
}

// ← 01-intranet.js
const gpSinPermisoNom = () => acL('No tienes permiso para cambiar o borrar nóminas. Hay que ejecutar el SQL 50 en Supabase.', 'No tens permís per canviar o esborrar nòmines. Cal executar l\'SQL 50 a Supabase.');

// ← 01-intranet.js
async function gpNomGuardarCorreccion(i){
  const n = (window.__gpDatos.hn || [])[i]; if(!n) return;
  const persona = document.getElementById('gp-hc-p-' + i).value, mes = Number(document.getElementById('gp-hc-m-' + i).value), anio = Number(document.getElementById('gp-hc-a-' + i).value);
  const cambiaPersona = persona && persona !== String(n.persona_email).toLowerCase();
  if(!cambiaPersona && mes === n.mes && anio === n.anio) { gpNomHistorial(); return; }
  const cambios = { mes, anio };
  let rutaNueva = n.archivo_ruta;
  if(cambiaPersona){
    // el PDF se mueve a la carpeta de la persona correcta (así solo la ve ella)
    rutaNueva = persona + '/nominas/' + String(n.archivo_ruta).split('/').pop();
    const mv = await sb.storage.from('personal').move(n.archivo_ruta, rutaNueva);
    if(mv.error){ alert(/row-level|permission|policy|not found/i.test(mv.error.message || '') ? gpSinPermisoNom() : mv.error.message); return; }
    Object.assign(cambios, { persona_email: persona, archivo_ruta: rutaNueva, visto_en: null });
  }
  const up = await sb.from('personal_nominas').update(cambios).eq('id', n.id).select('id');
  if(up.error || !(up.data || []).length){
    if(cambiaPersona) await sb.storage.from('personal').move(rutaNueva, n.archivo_ruta);
    alert(up.error && !/row-level|permission|policy/i.test(up.error.message || '') ? up.error.message : gpSinPermisoNom()); return;
  }
  await gpRegistrar('corrección', 'nómina', cambiaPersona ? persona : n.persona_email, `${gpMes(n.mes)} ${n.anio} ${n.persona_email} → ${gpMes(mes)} ${anio} ${cambiaPersona ? persona : ''}`.trim());
  if(cambiaPersona){
    try { await sb.from('personal_comunicados').insert({ titulo: acL('Nueva nómina disponible', 'Nova nòmina disponible'), texto: acL(`Ya puedes consultar tu nómina de ${gpMes(mes)} ${anio} en Mi gestión personal › Nóminas.`, `Ja pots consultar la teva nòmina de ${gpMes(mes)} ${anio} a La meva gestió personal › Nòmines.`), para_todos: false, persona_email: persona, requiere_lectura: false, creado_por_email: gpYo() }); } catch(e){}
  }
  gpNomHistorial();
}

// ← 01-intranet.js
async function gpNomBorrar(idx, todoElMes){
  const lista = (window.__gpDatos.hn || []), sel = idx.map(i => lista[i]).filter(Boolean); if(!sel.length) return;
  const n0 = sel[0];
  const msg = todoElMes
    ? acL(`¿Borrar las ${sel.length} nóminas de ${gpMes(n0.mes)} ${n0.anio}? Se borran también los PDF. No se puede deshacer.`, `Esborrar les ${sel.length} nòmines de ${gpMes(n0.mes)} ${n0.anio}? També s'esborren els PDF. No es pot desfer.`)
    : acL(`¿Borrar la nómina de ${gpMes(n0.mes)} ${n0.anio} de ${gpNomPersona(n0.persona_email)}? Se borra también el PDF. No se puede deshacer.`, `Esborrar la nòmina de ${gpMes(n0.mes)} ${n0.anio} de ${gpNomPersona(n0.persona_email)}? També s'esborra el PDF. No es pot desfer.`);
  if(!confirm(msg)) return;
  const r = await gpNomBorrarFilas(sel);
  if(r.sinPermiso) alert(gpSinPermisoNom());
  else if(r.fallos.length) alert(r.fallos.join('\n'));
  gpNomHistorial();
}

// ← 01-intranet.js
async function gpNomBorrarFilas(sel){
  const res = { ok: 0, fallos: [], sinPermiso: false };
  for(const n of sel){
    const d = await sb.from('personal_nominas').delete().eq('id', n.id).select('id');
    if(d.error){ if(/row-level|permission|policy/i.test(d.error.message || '')) res.sinPermiso = true; else res.fallos.push(d.error.message); continue; }
    if(!(d.data || []).length){ res.sinPermiso = true; continue; }   // la base de datos no lo ha dejado borrar
    try { await sb.storage.from('personal').remove([n.archivo_ruta]); } catch(e){}
    await gpRegistrar('borrado', 'nómina', n.persona_email, `${gpMes(n.mes)} ${n.anio} · ${gpNomArchivo(n.archivo_ruta)}`);
    res.ok++;
  }
  return res;
}

// ← 01-intranet.js
async function gpNomDeshacer(){
  const sel = window.__gpUltimaSubida || []; if(!sel.length) return;
  if(!confirm(acL(`¿Deshacer esta subida? Se borran las ${sel.length} nóminas que acabas de subir.`, `Desfer aquesta pujada? S'esborren les ${sel.length} nòmines que acabes de pujar.`))) return;
  const r = await gpNomBorrarFilas(sel);
  window.__gpUltimaSubida = [];
  const box = document.getElementById('gp-n-res');
  if(box) box.innerHTML = `<div class="info-box" style="margin-top:10px;">${r.sinPermiso ? '⚠️ ' + gpSinPermisoNom() : '↩️ ' + acL(`Subida deshecha: ${r.ok} nóminas borradas.`, `Pujada desfeta: ${r.ok} nòmines esborrades.`)}</div>`;
  gpNomHistorial();
}

// ← 01-intranet.js
function gpPrepararNominas(){
  const files = [...document.getElementById('gp-n-files').files];
  window.__gpNomFiles = files;
  const previa = document.getElementById('gp-n-previa');
  if(!files.length){ previa.innerHTML = ''; return; }
  const personas = window.__gpPersonas || [];
  const fija = (document.getElementById('gp-n-persona') || {}).value || '';
  const opciones = sel => `<option value="">${acL('— elegir persona —', '— triar persona —')}</option>${personas.map(p => `<option value="${escAttr(p.email)}"${p.email === sel ? ' selected' : ''}>${escAttr(p.nombre)}</option>`).join('')}`;
  previa.innerHTML = files.map((f, i) => {
    const sel = fija || gpAdivinar(f.name, personas), grande = f.size > GP_MAX_BYTES;
    return `<div class="panel-stat-row" style="align-items:center;gap:8px;flex-wrap:wrap;"><span style="min-width:0;word-break:break-all;">📄 ${escAttr(f.name)}${grande ? ` <span class="chip" style="color:var(--alert);">&gt;10 MB</span>` : ''}</span>
      <select class="gp-n-sel" data-i="${i}" style="font-size:12.5px;max-width:230px;">${opciones(sel)}</select></div>`;
  }).join('') + `<p class="subtle" style="font-size:12px;">${acL('Los que queden sin persona no se subirán.', 'Els que quedin sense persona no es pujaran.')}</p>
    <button class="primary-btn" style="width:auto;margin:0;" id="gp-n-subir" onclick="gpSubirNominas()">⬆️ ${acL('Subir y avisar', 'Pujar i avisar')}</button><div id="gp-n-res"></div>`;
}

// ← 01-intranet.js
async function gpSubirNominas(){
  const files = window.__gpNomFiles || [], anio = Number(document.getElementById('gp-n-anio').value), mes = Number(document.getElementById('gp-n-mes').value);
  const asign = [...document.querySelectorAll('.gp-n-sel')].map(s => ({ f: files[Number(s.dataset.i)], persona: s.value })).filter(x => x.persona && x.f && x.f.size <= GP_MAX_BYTES);
  if(!asign.length){ alert(acL('No hay ninguna nómina con persona asignada.', 'No hi ha cap nòmina amb persona assignada.')); return; }
  const dup = {};
  asign.forEach(x => { dup[x.persona] = (dup[x.persona] || 0) + 1; });
  const repetidas = Object.keys(dup).filter(k => dup[k] > 1);
  if(repetidas.length && !confirm(acL(`Hay personas con más de una nómina en este mes (${repetidas.length}). ¿Subir todas igualmente?`, `Hi ha persones amb més d'una nòmina aquest mes (${repetidas.length}). Pujar-les totes igualment?`))) return;
  const btn = document.getElementById('gp-n-subir'); btn.disabled = true;
  const ok = [], fallo = []; window.__gpUltimaSubida = [];
  for(const x of asign){
    const ruta = `${x.persona}/nominas/${anio}-${String(mes).padStart(2, '0')}_${Date.now()}_${rutaSeguraArchivo(x.f.name)}`;
    const up = await sb.storage.from('personal').upload(ruta, x.f);
    if(up.error){ fallo.push(`${x.f.name}: ${up.error.message}`); continue; }
    const ins = await sb.from('personal_nominas').insert({ persona_email: x.persona, anio, mes, archivo_ruta: ruta, subido_por_email: gpYo() }).select('*');
    if(ins.error){ await sb.storage.from('personal').remove([ruta]); fallo.push(`${x.f.name}: ${ins.error.message}`); continue; }
    ok.push(x.persona);
    window.__gpUltimaSubida.push(((ins.data || [])[0]) || { persona_email: x.persona, anio, mes, archivo_ruta: ruta });
  }
  await gpRegistrar('subida', 'nóminas', null, `${gpMes(mes)} ${anio}: ${ok.length}`);
  if(ok.length){
    // Aviso interno a cada persona para que sepa que tiene una nómina nueva
    try { await Promise.all(ok.map(p => sb.from('personal_comunicados').insert({ titulo: acL('Nueva nómina disponible', 'Nova nòmina disponible'), texto: acL(`Ya puedes consultar tu nómina de ${gpMes(mes)} ${anio} en Mi gestión personal › Nóminas.`, `Ja pots consultar la teva nòmina de ${gpMes(mes)} ${anio} a La meva gestió personal › Nòmines.`), para_todos: false, persona_email: p, requiere_lectura: false, creado_por_email: gpYo() }))); } catch(e) {}
  }
  document.getElementById('gp-n-res').innerHTML = `<div class="info-box info-box-gold" style="margin-top:10px;">✅ ${ok.length} ${acL('nóminas subidas.', 'nòmines pujades.')}${fallo.length ? '<br>⚠️ ' + fallo.map(escAttr).join('<br>') : ''}
    ${ok.length ? `<br><button class="link-btn" style="margin-top:6px;color:var(--alert);" onclick="gpNomDeshacer()">↩️ ${acL('Me he equivocado: deshacer esta subida', 'M\'he equivocat: desfer aquesta pujada')}</button>` : ''}</div>`;
  btn.disabled = false;
  window.__gpHist = { anio: String(anio), mes: String(mes), persona: '' };
  gpNomHistorial();
}

// ← 01-intranet.js
async function gpRrhhPersonas(c){
  const personas = await gpPersonasActivas();
  c.innerHTML = `<div class="panel-card"><div class="field"><label>${acL('Persona', 'Persona')}</label><select id="gp-p-sel" onchange="gpRrhhAbrirPersona()"><option value="">${acL('— elegir —', '— triar —')}</option>${personas.map(p => `<option value="${escAttr(p.email)}">${escAttr(p.nombre)}</option>`).join('')}</select></div></div><div id="gp-p-ficha"></div>`;
}

// ← 01-intranet.js
async function gpRrhhAbrirPersona(){
  const sel = document.getElementById('gp-p-sel'); if(!sel) return;
  const p = sel.value, ficha = document.getElementById('gp-p-ficha');
  if(!p){ ficha.innerHTML = ''; return; }
  ficha.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  const [nom, doc, frm] = await Promise.all([
    sb.from('personal_nominas').select('*').eq('persona_email', p).order('anio', { ascending: false }).order('mes', { ascending: false }),
    sb.from('personal_documentos').select('*').eq('persona_email', p).order('subido_en', { ascending: false }),
    sb.from('personal_formaciones').select('*').eq('persona_email', p).order('fecha', { ascending: false })
  ]);
  window.__gpDatos.rn = nom.data || []; window.__gpDatos.rd = doc.data || []; window.__gpDatos.rf = frm.data || [];
  const fila = (txt, sub, abrir, borrar) => `<div class="panel-stat-row" style="align-items:center;gap:8px;flex-wrap:wrap;"><span><strong>${txt}</strong><br><span class="subtle" style="font-size:11px;margin:0;">${sub}</span></span><span style="display:flex;gap:10px;"><button class="link-btn" onclick="${abrir}">⬇️ ${acL('Abrir', 'Obrir')}</button><button class="link-btn" style="color:var(--alert);" onclick="${borrar}">${acL('Borrar', 'Esborrar')}</button></span></div>`;
  ficha.innerHTML = `
    <div class="panel-card" style="margin-bottom:12px;"><h3 style="margin-top:0;">🧾 ${acL('Nóminas', 'Nòmines')}</h3>${(nom.data || []).length ? nom.data.map((n, i) => fila(`${escAttr(gpMes(n.mes))} ${n.anio}`, `${acL('Subida el', 'Pujada el')} ${gpFecha(n.subido_en)} · ${n.visto_en ? acL('abierta por la persona', 'oberta per la persona') : acL('aún sin abrir', 'encara sense obrir')}`, `gpRrhhAbrir('rn', ${i}, 'nómina')`, `gpRrhhBorrar('rn', ${i})`)).join('') : `<div class="empty-note">${acL('Sin nóminas.', 'Sense nòmines.')}</div>`}
      <h4 style="margin:14px 0 6px;">${acL('Subir una nómina a esta persona', 'Pujar una nòmina a aquesta persona')}</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;"><select id="gp-rn-anio">${[new Date().getFullYear() + 1, new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map(a => `<option value="${a}"${a === new Date().getFullYear() ? ' selected' : ''}>${a}</option>`).join('')}</select>
        <select id="gp-rn-mes">${Array.from({ length: 14 }, (_, i) => i + 1).map(m => `<option value="${m}"${m === (new Date().getMonth() === 0 ? 12 : new Date().getMonth()) ? ' selected' : ''}>${gpMes(m)}</option>`).join('')}</select></div>
      <input type="file" id="gp-rn-file" accept=".pdf" style="margin:6px 0;"><button class="link-btn" onclick="gpRrhhSubirNomina()">⬆️ ${acL('Subir y avisar', 'Pujar i avisar')}</button></div>
    <div class="panel-card" style="margin-bottom:12px;"><h3 style="margin-top:0;">📁 ${acL('Archivos', 'Arxius')}</h3>${(doc.data || []).length ? doc.data.map((d, i) => fila(escAttr(d.nombre), `${escAttr(gpCat(d.categoria))} · ${gpFecha(d.subido_en)}`, `gpRrhhAbrir('rd', ${i}, 'archivo')`, `gpRrhhBorrar('rd', ${i})`)).join('') : `<div class="empty-note">${acL('Sin archivos.', 'Sense arxius.')}</div>`}
      <div class="field" style="margin-top:12px;"><label>${acL('Subir un archivo a esta persona', 'Pujar un arxiu a aquesta persona')}</label>
        <select id="gp-rd-cat" style="margin-bottom:6px;">${GP_CATEGORIAS.map(k => `<option value="${k[0]}">${LANG_I === 'ca' ? k[2] : k[1]}</option>`).join('')}</select>
        <input type="text" id="gp-rd-nombre" placeholder="${acL('Nombre (opcional)', 'Nom (opcional)')}" style="margin-bottom:6px;"><input type="file" id="gp-rd-file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"></div>
      <button class="link-btn" onclick="gpRrhhSubirDoc()">⬆️ ${acL('Subir', 'Pujar')}</button></div>
    <div class="panel-card"><h3 style="margin-top:0;">🎓 ${acL('Formaciones', 'Formacions')}</h3>${gpListaFormacionesHtml(frm.data || [], 'rf')}
      <h4 style="margin:14px 0 6px;">${acL('Añadir formación', 'Afegir formació')}</h4>${gpFormacionFormHtml('gp-rf', p)}
      <button class="link-btn" onclick="gpGuardarFormacion('gp-rf', document.getElementById('gp-p-sel').value, 'formaciones', gpRrhhAbrirPersona)">➕ ${acL('Guardar', 'Desar')}</button></div>`;
}

// ← 01-intranet.js
async function gpRrhhAbrir(clave, i, objeto){ const x = (window.__gpDatos[clave] || [])[i]; if(x) await gpAbrirArchivo(x.archivo_ruta, x.persona_email, objeto); }

// ← 01-intranet.js
async function gpRrhhBorrar(clave, i){
  const x = (window.__gpDatos[clave] || [])[i]; if(!x) return;
  if(!confirm(acL('¿Borrar definitivamente? No se puede deshacer.', 'Esborrar definitivament? No es pot desfer.'))) return;
  const tabla = clave === 'rn' ? 'personal_nominas' : 'personal_documentos';
  const r = await sb.from(tabla).delete().eq('id', x.id).select('id');
  if(r.error){ alert(r.error.message); return; }
  if(!(r.data || []).length){ alert(clave === 'rn' ? gpSinPermisoNom() : acL('No se ha podido borrar (sin permiso).', 'No s\'ha pogut esborrar (sense permís).')); return; }
  await sb.storage.from('personal').remove([x.archivo_ruta]);
  await gpRegistrar('borrado', clave === 'rn' ? 'nómina' : 'archivo', x.persona_email, x.archivo_ruta);
  gpRrhhAbrirPersona();
}

// ← 01-intranet.js
async function gpRrhhSubirNomina(){
  const p = document.getElementById('gp-p-sel').value, f = document.getElementById('gp-rn-file').files[0];
  if(!p) return; if(!f){ alert(acL('Elige el PDF de la nómina.', 'Tria el PDF de la nòmina.')); return; }
  if(f.size > GP_MAX_BYTES){ alert(acL('El archivo pesa más de 10 MB.', 'L\'arxiu pesa més de 10 MB.')); return; }
  const anio = Number(document.getElementById('gp-rn-anio').value), mes = Number(document.getElementById('gp-rn-mes').value);
  const ruta = `${p}/nominas/${anio}-${String(mes).padStart(2, '0')}_${Date.now()}_${rutaSeguraArchivo(f.name)}`;
  const up = await sb.storage.from('personal').upload(ruta, f);
  if(up.error){ alert(up.error.message); return; }
  const ins = await sb.from('personal_nominas').insert({ persona_email: p, anio, mes, archivo_ruta: ruta, subido_por_email: gpYo() });
  if(ins.error){ await sb.storage.from('personal').remove([ruta]); alert(ins.error.message); return; }
  await gpRegistrar('subida', 'nóminas', p, `${gpMes(mes)} ${anio}: 1`);
  try { await sb.from('personal_comunicados').insert({ titulo: acL('Nueva nómina disponible', 'Nova nòmina disponible'), texto: acL(`Ya puedes consultar tu nómina de ${gpMes(mes)} ${anio} en Mi gestión personal › Nóminas.`, `Ja pots consultar la teva nòmina de ${gpMes(mes)} ${anio} a La meva gestió personal › Nòmines.`), para_todos: false, persona_email: p, requiere_lectura: false, creado_por_email: gpYo() }); } catch(e) {}
  gpRrhhAbrirPersona();
}

// ← 01-intranet.js
async function gpRrhhSubirDoc(){
  const p = document.getElementById('gp-p-sel').value, f = document.getElementById('gp-rd-file').files[0], err = gpArchivoValido(f);
  if(!p) return; if(err){ alert(err); return; }
  const ruta = `${p}/documentos/${Date.now()}_${rutaSeguraArchivo(f.name)}`;
  const up = await sb.storage.from('personal').upload(ruta, f);
  if(up.error){ alert(up.error.message); return; }
  const nombre = document.getElementById('gp-rd-nombre').value.trim() || f.name;
  const ins = await sb.from('personal_documentos').insert({ persona_email: p, categoria: document.getElementById('gp-rd-cat').value, nombre, archivo_ruta: ruta, subido_por_email: gpYo(), subido_por_la_persona: false });
  if(ins.error){ await sb.storage.from('personal').remove([ruta]); alert(ins.error.message); return; }
  await gpRegistrar('subida', 'archivo', p, nombre);
  gpRrhhAbrirPersona();
}

// ← 01-intranet.js
async function gpRrhhComunicados(c){
  const [personas, com, lec] = await Promise.all([
    gpPersonasActivas(),
    sb.from('personal_comunicados').select('*').order('creado_en', { ascending: false }).limit(40),
    sb.from('personal_comunicados_lecturas').select('comunicado_id, persona_email')
  ]);
  const lecturas = {};
  (lec.data || []).forEach(l => { (lecturas[l.comunicado_id] = lecturas[l.comunicado_id] || []).push(l.persona_email); });
  window.__gpDatos.rc = com.data || [];
  c.innerHTML = `<details class="panel-card gp-nuevo" style="margin-bottom:12px;"><summary><h3 style="margin:0;display:inline;">➕ ${acL('Nuevo comunicado', 'Nou comunicat')}</h3></summary><div style="margin-top:10px;">
      <div class="field"><label>${acL('Título', 'Títol')}</label><input type="text" id="gp-c-titulo"></div>
      <div class="field"><label>${acL('Mensaje', 'Missatge')}</label><textarea id="gp-c-texto" rows="4"></textarea></div>
      <div class="field"><label>${acL('Para', 'Per a')}</label><select id="gp-c-dest"><option value="">${acL('Todo el personal', 'Tot el personal')}</option>${personas.map(p => `<option value="${escAttr(p.email)}">${escAttr(p.nombre)}</option>`).join('')}</select></div>
      <label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0 10px;"><input type="checkbox" id="gp-c-lect"> ${acL('Pedir confirmación de lectura', 'Demanar confirmació de lectura')}</label>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="gpCrearComunicado()">📣 ${acL('Publicar', 'Publicar')}</button></div></details>
    <div class="gp-sec-t">📣 ${acL('Comunicados publicados', 'Comunicats publicats')} <span class="chip">${(com.data || []).length}</span></div>
    ${gpPorMesHtml(com.data || [], x => x.creado_en, (x, i) => {
      const leyeron = (lecturas[x.id] || []).length, total = x.para_todos ? personas.length : 1;
      return `<details class="gp-com"><summary><span class="gp-com-t"><strong>${escAttr(x.titulo)}</strong></span><span class="chip ${leyeron >= total ? 'good' : ''}" style="font-size:11px;">${leyeron}/${total}</span></summary><div class="gp-com-c"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;"><strong>${escAttr(x.titulo)}</strong><span class="subtle" style="margin:0;font-size:11.5px;">${gpFecha(x.creado_en)} · ${x.para_todos ? acL('todo el personal', 'tot el personal') : escAttr(nombreTecnico(x.persona_email))}</span></div>
        <p style="margin:6px 0;font-size:13px;white-space:pre-wrap;">${escAttr(x.texto)}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><span class="chip ${leyeron >= total ? 'good' : ''}" style="font-size:11px;">${x.requiere_lectura ? acL('Confirmaciones', 'Confirmacions') : acL('Leído por', 'Llegit per')}: ${leyeron}/${total}</span>
        <button class="link-btn" style="color:var(--alert);font-size:12px;" onclick="gpBorrarComunicado(${i})">${acL('Borrar', 'Esborrar')}</button></div></div></details>`;
    })}`;
}

// ← 01-intranet.js
async function gpCrearComunicado(){
  const titulo = document.getElementById('gp-c-titulo').value.trim(), texto = document.getElementById('gp-c-texto').value.trim(), dest = document.getElementById('gp-c-dest').value;
  if(!titulo || !texto){ alert(acL('Escribe el título y el mensaje.', 'Escriu el títol i el missatge.')); return; }
  const r = await sb.from('personal_comunicados').insert({ titulo, texto, para_todos: !dest, persona_email: dest || null, requiere_lectura: !!document.getElementById('gp-c-lect').checked, creado_por_email: gpYo() });
  if(r.error){ alert(r.error.message); return; }
  renderGestionPersonal('rrhh');
}

// ← 01-intranet.js
async function gpBorrarComunicado(i){
  const x = (window.__gpDatos.rc || [])[i]; if(!x) return;
  if(!confirm(acL('¿Borrar este comunicado?', 'Esborrar aquest comunicat?'))) return;
  const r = await sb.from('personal_comunicados').delete().eq('id', x.id);
  if(r.error){ alert(r.error.message); return; }
  renderGestionPersonal('rrhh');
}

// ← 01-intranet.js
async function gpRrhhFichajes(c){
  if(!IS_ADMIN) return gpRrhhFichajesLectura(c);   // v261: RR. HH. solo consulta, sin cambiar nada
  const t = TI[LANG_I];
  c.innerHTML = `<div class="placeholder">${t.cargando}</div>`;
  // nunca dos listas a la vez (la de Administración usa los mismos identificadores)
  document.querySelectorAll('#admin-fichajes-lista, #admin-fichajes-cargar-mas-wrap, #adm-horas-equipo').forEach(e => { e.innerHTML = ''; e.removeAttribute('id'); });
  try { await cerrarFichajesCaducados(); } catch(e){}
  if(!window.__configOficina){ try { window.__configOficina = await fichConfig(); } catch(e){} }
  if(!window.__staffLista || !window.__staffLista.length){ try { window.__staffLista = (await sb.from('staff').select('email, nombre, activo').order('nombre', { ascending: true })).data || []; } catch(e){} }
  const [pag, cnt] = await Promise.all([
    sb.from('fichajes').select('*').order('entrada', { ascending: false }).range(0, ADMIN_PAGE_SIZE - 1),
    sb.from('fichajes').select('id', { count: 'exact', head: true })
  ]);
  if(pag.error){ c.innerHTML = `<div class="panel-card" style="background:var(--alert-soft);border-color:var(--alert);">⚠️ ${escAttr(pag.error.message)}</div>`; return; }
  __adminFichajesTodos = pag.data || []; __adminFichajesOffset = __adminFichajesTodos.length;
  const total = cnt.count || 0;
  if(!total && !IS_ADMIN){
    c.innerHTML = `<div class="panel-card" style="background:var(--ochre-soft);border-color:var(--ochre);">⚠️ ${acL('No se ve ningún fichaje. Si el equipo ya ficha, falta ejecutar el SQL-91 en Supabase (permiso de RR. HH. para ver los fichajes).', 'No es veu cap fitxatge. Si l\'equip ja fitxa, cal executar l\'SQL-91 a Supabase (permís de RR. HH. per veure els fitxatges).')}</div>`;
    return;
  }
  c.innerHTML = `<p class="subtle" style="margin:0 0 10px;font-size:12.5px;">${acL('Entradas y salidas de todo el equipo, horas trabajadas y salidas olvidadas.', 'Entrades i sortides de tot l\'equip, hores treballades i sortides oblidades.')}</p>
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
      <strong>${total} ${acL('fichajes', 'fitxatges')}</strong>
      <div style="display:flex;gap:10px;"><button class="link-btn" style="font-weight:700;" onclick="fmExcel('', isoLocal().slice(0, 7))" title="${acL('Horas de cada técnico este mes, por semanas, con totales', 'Hores de cada tècnic aquest mes, per setmanes, amb totals')}">📅 ${acL('Excel del mes (horas por técnico)', 'Excel del mes (hores per tècnic)')}</button><button class="link-btn" onclick="exportarFichajesExcel()">⬇️ ${acL('Excel (lista)', 'Excel (llista)')}</button><button class="link-btn" onclick="exportarFichajesPDF()">⬇️ PDF</button></div>
    </div>
    <div class="panel-card" id="admin-fichajes-lista">${renderFilasFichajes(__adminFichajesTodos)}</div>
    <div style="text-align:center;margin-top:8px;margin-bottom:18px;" id="admin-fichajes-cargar-mas-wrap">
      ${total > __adminFichajesTodos.length ? `<button class="link-btn" onclick="cargarMasFichajes()">${t.cargarTexto} ${Math.min(ADMIN_PAGE_SIZE, total - __adminFichajesTodos.length)} ${t.masDeTexto} ${total} ${t.enTotalTexto}</button>` : ''}
    </div>
    <details class="pide" ontoggle="if(this.open && !this.dataset.c){ this.dataset.c = 1; fmPintar(); }"><summary>📅 ${acL('Listado mensual de fichajes (con Excel)', 'Llistat mensual de fitxatges (amb Excel)')}</summary><div id="fm-host"></div></details>
    <details class="pide"><summary>⏱️ ${acL('Resumen de horas por persona (semana, mes e historial)', 'Resum d\'hores per persona (setmana, mes i historial)')}</summary><div id="adm-horas-equipo"></div></details>`;
  try { await renderHorasEquipo(); } catch(e){}
}

// ← 01-intranet.js
async function gpRrhhHorarios(c){
  c.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  // a la vez: lista del equipo (si falta) y horarios
  await Promise.all([
    (!window.__staffLista || !window.__staffLista.length) ? Promise.resolve(sb.from('staff').select('email, nombre, activo').order('nombre', { ascending: true })).then(r => { window.__staffLista = r.data || []; }) : null,
    hrCargarAdmin()
  ]);
  document.querySelectorAll('#hr-admin-card').forEach(e => { e.innerHTML = ''; e.removeAttribute('id'); });   // nunca dos editores a la vez
  window.__hrSoloYo = false; { const o = document.getElementById('hr-mio-ov'); if(o) o.remove(); }
  { const m = document.getElementById('mihorario-content'); if(m) m.innerHTML = ''; }
  c.innerHTML = `<p class="subtle" style="margin:0 0 10px;font-size:12.5px;">${acL('Horario general y horarios propios de cada persona. Se usa para el fichaje (horas previstas, salida olvidada) y para las horas de cita de cada técnico.', 'Horari general i horaris propis de cada persona. Es fa servir per al fitxatge (hores previstes, sortida oblidada) i per a les hores de cita de cada tècnic.')}</p>
    <div class="panel-card" id="hr-admin-card">${hrAdminHtml()}</div>`;
  hrActualizarTotal();
}

// ← 01-intranet.js
const RH_FICH_PAG = 200;

// ← 01-intranet.js
async function gpRrhhFichajesLectura(c){
  c.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;
  if(!window.__configOficina){ try { window.__configOficina = await fichConfig(); } catch(e){} }
  if(!window.__staffLista || !window.__staffLista.length){ try { const r = await sb.from('staff').select('email, nombre, activo').order('nombre', { ascending: true }); window.__staffLista = r.data || []; } catch(e){} }
  const [r, n] = await Promise.all([
    sb.from('fichajes').select('*').order('entrada', { ascending: false }).range(0, RH_FICH_PAG - 1),
    sb.from('fichajes').select('id', { count: 'exact', head: true })
  ]);
  if(r.error){ c.innerHTML = gpAviso(escAttr(r.error.message)); return; }
  window.__rhFich = r.data || []; window.__rhFichTotal = n.count || window.__rhFich.length;
  c.innerHTML = `<div class="info-box" style="margin:0 0 10px;font-size:12.5px;">👁️ ${acL('Solo consulta: aquí puedes ver y descargar los fichajes de todo el equipo, pero no cambiarlos. Las correcciones las hace la administración.', 'Només consulta: aquí pots veure i descarregar els fitxatges de tot l\'equip, però no canviar-los. Les correccions les fa l\'administració.')}</div>
    <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin:0 0 8px;">
      <button class="link-btn" style="font-weight:700;" onclick="fmExcel('', isoLocal().slice(0, 7))" title="${acL('Horas de cada técnico este mes, por semanas, con totales', 'Hores de cada tècnic aquest mes, per setmanes, amb totals')}">📅 ${acL('Excel del mes (horas por técnico)', 'Excel del mes (hores per tècnic)')}</button><button class="link-btn" onclick="exportarFichajesExcel()">⬇️ ${acL('Excel (lista)', 'Excel (llista)')}</button>
      <button class="link-btn" onclick="exportarFichajesPDF()">⬇️ PDF</button>
    </div>
    <div class="panel-card" id="rh-fichajes-lista">${renderFilasFichajes(window.__rhFich, true)}</div>
    <div style="text-align:center;margin:8px 0 18px;" id="rh-fichajes-mas">${rhFichMasBtn()}</div>`;
}

// ← 01-intranet.js
function rhFichMasBtn(){
  const falta = (window.__rhFichTotal || 0) - (window.__rhFich || []).length;
  return falta > 0 ? `<button class="link-btn" onclick="rhFichCargarMas()">${acL('Cargar', 'Carregar')} ${Math.min(RH_FICH_PAG, falta)} ${acL('más', 'més')} (${window.__rhFichTotal} ${acL('en total', 'en total')})</button>` : '';
}

// ← 01-intranet.js
async function rhFichCargarMas(){
  const w = document.getElementById('rh-fichajes-mas'); if(w) w.innerHTML = `<span class="subtle">${TI[LANG_I].cargando}</span>`;
  const desde = (window.__rhFich || []).length;
  const { data } = await sb.from('fichajes').select('*').order('entrada', { ascending: false }).range(desde, desde + RH_FICH_PAG - 1);
  window.__rhFich = (window.__rhFich || []).concat(data || []);
  fichRepintar();
  if(w) w.innerHTML = rhFichMasBtn();
}

// ← 01-intranet.js
async function gpRrhhRegistro(c){
  const { data, error } = await sb.from('personal_registro').select('*').order('cuando', { ascending: false }).limit(100);
  if(error){ c.innerHTML = gpAviso(escAttr(error.message)); return; }
  c.innerHTML = `<div class="panel-card"><h3 style="margin-top:0;">${acL('Registro de accesos (últimos 100)', 'Registre d\'accessos (últims 100)')}</h3>${(data || []).length ? gpPorMesHtml(data, r => r.cuando, r => `<div class="panel-stat-row" style="gap:8px;flex-wrap:wrap;font-size:12.5px;"><span><strong>${escAttr(r.accion)}</strong> · ${escAttr(r.objeto || '')}${r.persona_email ? ' · ' + escAttr(nombreTecnico(r.persona_email)) : ''}<br><span class="subtle" style="font-size:11px;margin:0;">${escAttr(nombreTecnico(r.quien_email))}</span></span><span class="subtle" style="margin:0;font-size:11px;">${new Date(r.cuando).toLocaleString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES')}</span></div>`) : `<div class="empty-note">${acL('Sin movimientos.', 'Sense moviments.')}</div>`}</div>`;
}

// ← 01-intranet.js
async function toggleRRHH(email, valor){
  const s = (window.__staffLista || []).find(x => x.email === email), nombre = (s && s.nombre) || email;
  if(!valor && !confirm(acL(`¿Quitar el permiso de RR. HH. a ${nombre}? Dejará de poder ver y gestionar nóminas y archivos del personal.`, `Treure el permís de RR. HH. a ${nombre}? Deixarà de poder veure i gestionar nòmines i arxius del personal.`))) return;
  if(valor && !confirm(acL(`¿Dar a ${nombre} el permiso de RR. HH.? Podrá ver y gestionar las nóminas y los archivos de TODO el personal.`, `Donar a ${nombre} el permís de RR. HH.? Podrà veure i gestionar les nòmines i els arxius de TOT el personal.`))) return;
  const { error } = await staffCambiar(email, { es_rrhh: valor });
  if(error){ alert(error.message); return; }
  await gpRegistrar(valor ? 'permiso' : 'permiso', 'RR. HH.', email, valor ? 'concedido' : 'retirado');
  renderAdministrador();
}

// ← 01-intranet.js
const VAC_TIPOS = { vacaciones: ['🌴', 'Vacaciones', 'Vacances'], asuntos_propios: ['🗓️', 'Asuntos propios', 'Assumptes propis'], formacion: ['🎓', 'Formación', 'Formació'], otro: ['📝', 'Otro', 'Altre'] };

// ← 01-intranet.js
const VAC_EST = { pendiente: ['⏳', 'Pendiente', 'Pendent', '#8A6100', '#FFF4D6'], aprobada: ['✅', 'Aprobada', 'Aprovada', '#17663A', '#E3F5E8'], modificada: ['✏️', 'Aprobada con cambios', 'Aprovada amb canvis', '#1B4E95', '#E6EEF9'], rechazada: ['✖️', 'No aprobada', 'No aprovada', '#9B1C1C', '#FBE4E4'], cancelada: ['↩️', 'Cancelada', 'Cancel·lada', '#6B7280', '#F1F3F6'] };

// ← 01-intranet.js
function vacDiasLab(d, h){ let n = 0; const x = new Date(d + 'T12:00:00'), y = new Date(h + 'T12:00:00'); while(x <= y){ const w = x.getDay(); if(w >= 1 && w <= 5) n++; x.setDate(x.getDate() + 1); } return n; }

// ← 01-intranet.js
function vacFecha(d){ return d ? new Date(d + 'T00:00:00').toLocaleDateString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }

// ← 01-intranet.js
function vacRango(v){ const d = v.desde_aprobado || v.desde, h = v.hasta_aprobado || v.hasta; return d === h ? vacFecha(d) : `${vacFecha(d)} → ${vacFecha(h)}`; }

// ← 01-intranet.js
function vacChip(v){ const e = VAC_EST[v.estado] || VAC_EST.pendiente; return `<span class="vac-chip" style="color:${e[3]};background:${e[4]};">${e[0]} ${acL(e[1], e[2])}</span>`; }

// ← 01-intranet.js
async function vacPintarMias(){
  const host = document.getElementById('vac-mias'); if(!host) return;
  const { data, error } = await sb.from('vacaciones_solicitudes').select('*').eq('persona_email', String(CURRENT_USER.email).toLowerCase()).order('desde', { ascending: false }).limit(40);
  if(error){ host.innerHTML = `<h3>🌴 ${acL('Mis vacaciones y días libres', 'Les meves vacances i dies lliures')}</h3><p class="subtle" style="margin:0;">${/vacaciones_solicitudes|schema cache|does not exist/i.test(error.message || '') ? acL('Se activa con el SQL-60 en Supabase.', 'S\'activa amb l\'SQL-60 a Supabase.') : escAttr(error.message)}</p>`; return; }
  const hoy = isoLocal(), lista = data || [];
  const aprobadasAnio = lista.filter(v => (v.estado === 'aprobada' || v.estado === 'modificada') && String(v.desde_aprobado || v.desde).slice(0, 4) === hoy.slice(0, 4) && v.tipo === 'vacaciones').reduce((a, v) => a + vacDiasLab(v.desde_aprobado || v.desde, v.hasta_aprobado || v.hasta), 0);
  host.innerHTML = `<div class="vac-cab"><h3 style="margin:0;">🌴 ${acL('Mis vacaciones y días libres', 'Les meves vacances i dies lliures')}</h3><span class="vac-tot">${aprobadasAnio} ${acL('días laborables de vacaciones aprobados en', 'dies laborables de vacances aprovats el')} ${hoy.slice(0, 4)}</span></div>
    <div class="vac-form">
      <label>${acL('Tipo', 'Tipus')}<select id="vac-tipo">${Object.entries(VAC_TIPOS).map(([k, t]) => `<option value="${k}">${t[0]} ${acL(t[1], t[2])}</option>`).join('')}</select></label>
      <label>${acL('Desde', 'Des de')}<input type="date" id="vac-desde" min="${hoy}" onchange="const h=document.getElementById('vac-hasta'); if(!h.value || h.value < this.value) h.value=this.value; vacContar()"></label>
      <label>${acL('Hasta', 'Fins a')}<input type="date" id="vac-hasta" min="${hoy}" onchange="vacContar()"></label>
      <label class="vac-motivo">${acL('Comentario (opcional)', 'Comentari (opcional)')}<input type="text" id="vac-motivo" maxlength="300" placeholder="${acL('Ej.: viaje familiar', 'Ex.: viatge familiar')}"></label>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="vacPedir()">📨 ${acL('Pedir', 'Demanar')}</button>
    </div>
    <div id="vac-cuenta" class="subtle" style="font-size:12px;margin:-4px 0 10px;"></div>
    ${lista.length ? `<div class="vac-lista">${lista.map(v => { const t = VAC_TIPOS[v.tipo] || VAC_TIPOS.otro; return `<div class="vac-f">
      <span class="vac-i">${t[0]}</span>
      <span class="vac-x"><strong>${vacRango(v)}</strong> <small>· ${vacDiasLab(v.desde_aprobado || v.desde, v.hasta_aprobado || v.hasta)} ${acL('días lab.', 'dies lab.')} · ${acL(t[1], t[2])}</small>
        ${v.estado === 'modificada' ? `<small class="vac-orig">${acL('Pediste', 'Vas demanar')}: ${vacFecha(v.desde)} → ${vacFecha(v.hasta)}</small>` : ''}
        ${v.respuesta ? `<small class="vac-resp">💬 ${escAttr(v.respuesta)}</small>` : ''}</span>
      ${vacChip(v)}
      ${v.estado === 'pendiente' ? `<button class="link-btn" style="font-size:12px;color:var(--alert);" onclick="vacCancelar('${v.id}')">${acL('Cancelar', 'Cancel·lar')}</button>` : ''}
    </div>`; }).join('')}</div>` : `<p class="subtle" style="margin:0;">${acL('Aún no has pedido ningún día.', 'Encara no has demanat cap dia.')}</p>`}
    <p class="subtle" style="font-size:11.5px;margin:10px 0 0;">${acL('RR. HH. / administración la revisa y te llega la respuesta en Comunicación.', 'RR. HH. / administració la revisa i et arriba la resposta a Comunicació.')}</p>`;
}

// ← 01-intranet.js
function vacContar(){ const d = (document.getElementById('vac-desde') || {}).value, h = (document.getElementById('vac-hasta') || {}).value, el = document.getElementById('vac-cuenta'); if(el) el.textContent = d && h && h >= d ? `= ${vacDiasLab(d, h)} ${acL('días laborables', 'dies laborables')}` : ''; }

// ← 01-intranet.js
async function vacPedir(){
  const d = document.getElementById('vac-desde').value, h = document.getElementById('vac-hasta').value, tipo = document.getElementById('vac-tipo').value, motivo = document.getElementById('vac-motivo').value.trim();
  if(!d || !h || h < d){ alert(acL('Elige las fechas (desde y hasta).', 'Tria les dates (des de i fins a).')); return; }
  const fila = { persona_email: String(CURRENT_USER.email).toLowerCase(), persona_nombre: CURRENT_USER_NOMBRE || CURRENT_USER.email, tipo, desde: d, hasta: h, motivo: motivo || null, estado: 'pendiente' };
  const { data: nueva, error } = await sb.from('vacaciones_solicitudes').insert(fila).select().maybeSingle();
  if(error){ alert(error.message); return; }
  const avisados = await vacAvisarRevisores(fila);
  // v297 · también por CORREO a administración y RR. HH. (función «avisos-clases», tipo «vacaciones»)
  try {
    let id = nueva && nueva.id;
    if(!id){ const r = await sb.from('vacaciones_solicitudes').select('id').eq('persona_email', fila.persona_email).eq('desde', d).eq('hasta', h).order('creado_en', { ascending: false }).limit(1); id = ((r.data || [])[0] || {}).id; }
    if(id) sb.functions.invoke('avisos-clases', { body: { tipo: 'vacaciones', solicitud_id: id } }).catch(() => {});
  } catch(e){}
  alert('✅ ' + acL(`Solicitud enviada (${vacDiasLab(d, h)} días laborables).`, `Sol·licitud enviada (${vacDiasLab(d, h)} dies laborables).`) + (avisados.length ? ' ' + acL(`Ya le ha llegado el aviso a: ${avisados.join(', ')}.`, `Ja li ha arribat l'avís a: ${avisados.join(', ')}.`) : '') + ' ' + acL('Te avisaremos cuando esté revisada.', 'T\'avisarem quan estigui revisada.'));
  vacPintarMias();
}

// ← 01-intranet.js
async function vacAvisarRevisores(fila){
  try {
    const yo = String(CURRENT_USER.email || '').toLowerCase();
    const { data } = await sb.from('staff').select('*').eq('activo', true);
    const rev = (data || []).filter(x => (x.es_admin || x.es_rrhh || x.ambito === 'rrhh') && String(x.email || '').toLowerCase() !== yo);
    if(!rev.length) return [];
    const t = VAC_TIPOS[fila.tipo] || VAC_TIPOS.otro;
    const asunto = '🌴 ' + acL('Nueva solicitud de días: ', 'Nova sol·licitud de dies: ') + (fila.persona_nombre || fila.persona_email);
    const mensaje = `${t[0]} ${acL(t[1], t[2])} · ${vacFecha(fila.desde)} → ${vacFecha(fila.hasta)} (${vacDiasLab(fila.desde, fila.hasta)} ${acL('días laborables', 'dies laborables')})${fila.motivo ? '\n«' + fila.motivo + '»' : ''}\n${acL('Para aprobarla: Recursos Humanos → 🌴 Vacaciones (o el aviso de Inicio).', 'Per aprovar-la: Recursos Humans → 🌴 Vacances (o l\'avís d\'Inici).')}`;
    const { error } = await sb.from('mensajes_internos').insert(rev.map(x => ({ destinatario_email: String(x.email).toLowerCase(), remitente_email: CURRENT_USER.email, asunto, mensaje, leido: false })));
    return error ? [] : rev.map(x => String(x.nombre || x.email).split(' ')[0]);
  } catch(e){ return []; }
}

// ← 01-intranet.js
async function vacAvisoInicio(){
  const host = document.getElementById('vac-aviso-host'); if(!host) return;
  if(!(IS_ADMIN || IS_RRHH || IS_RRHH_SOLO)){ host.innerHTML = ''; return; }
  try {
    const { data, error } = await sb.from('vacaciones_solicitudes').select('persona_nombre, persona_email, desde, hasta, tipo').eq('estado', 'pendiente').order('desde', { ascending: true }).limit(20);
    const L = error ? [] : (data || []);
    host.innerHTML = L.length ? `<button class="ayc-aviso vac-aviso" onclick="rrhhIr('vacaciones', null)">🌴 <strong>${L.length} ${L.length === 1 ? acL('solicitud de días por revisar', 'sol·licitud de dies per revisar') : acL('solicitudes de días por revisar', 'sol·licituds de dies per revisar')}</strong> · ${L.slice(0, 3).map(v => `${escAttr(String(v.persona_nombre || v.persona_email).split(' ')[0])} (${vacFecha(v.desde)} → ${vacFecha(v.hasta)})`).join(', ')}${L.length > 3 ? '…' : ''} <span class="vac-aviso-ir">${acL('Revisar', 'Revisar')} →</span></button>` : '';
  } catch(e){ host.innerHTML = ''; }
}

// ← 01-intranet.js
async function vacCancelar(id){
  if(!confirm(acL('¿Cancelar esta solicitud?', 'Cancel·lar aquesta sol·licitud?'))) return;
  const { error } = await sb.from('vacaciones_solicitudes').update({ estado: 'cancelada' }).eq('id', id);
  if(error){ alert(error.message); return; }
  vacPintarMias();
}

// ← 01-intranet.js
async function gpRrhhVacaciones(c){
  const { data, error } = await sb.from('vacaciones_solicitudes').select('*').neq('estado', 'cancelada').or(`estado.eq.pendiente,hasta.gte.${isoLocal()},hasta_aprobado.gte.${isoLocal()}`).order('desde', { ascending: true }).limit(500);
  if(error){ c.innerHTML = `<div class="empty-note">${/vacaciones_solicitudes|schema cache|does not exist/i.test(error.message || '') ? acL('Se activa con el SQL-60 en Supabase.', 'S\'activa amb l\'SQL-60 a Supabase.') : escAttr(error.message)}</div>`; return; }
  const hoy = isoLocal(), lista = data || [];
  const pend = lista.filter(v => v.estado === 'pendiente');
  const prox = lista.filter(v => (v.estado === 'aprobada' || v.estado === 'modificada') && (v.hasta_aprobado || v.hasta) >= hoy);
  const fila = v => { const t = VAC_TIPOS[v.tipo] || VAC_TIPOS.otro; return `<div class="vac-f vac-rev" id="vacr-${v.id}">
    <span class="vac-i">${t[0]}</span>
    <span class="vac-x"><strong>${escAttr(v.persona_nombre || v.persona_email)}</strong> <small>· ${acL(t[1], t[2])}</small><br>${vacRango(v)} <small>· ${vacDiasLab(v.desde_aprobado || v.desde, v.hasta_aprobado || v.hasta)} ${acL('días lab.', 'dies lab.')}</small>${v.motivo ? `<small class="vac-resp">«${escAttr(v.motivo)}»</small>` : ''}${v.respuesta ? `<small class="vac-resp">💬 ${escAttr(v.respuesta)}</small>` : ''}</span>
    ${vacChip(v)}
    ${v.estado === 'pendiente' ? `<div class="vac-acc">
      <label>${acL('Desde', 'Des de')}<input type="date" id="vacd-${v.id}" value="${v.desde}"></label>
      <label>${acL('Hasta', 'Fins a')}<input type="date" id="vach-${v.id}" value="${v.hasta}"></label>
      <input type="text" id="vacm-${v.id}" maxlength="300" placeholder="${acL('Mensaje para la persona (opcional)', 'Missatge per a la persona (opcional)')}">
      <button class="primary-btn" style="width:auto;margin:0;background:var(--good);" onclick="vacResolver('${v.id}','aprobada')">✅ ${acL('Aprobar', 'Aprovar')}</button>
      <button class="link-btn" style="color:var(--alert);" onclick="vacResolver('${v.id}','rechazada')">✖️ ${acL('No aprobar', 'No aprovar')}</button>
    </div>` : `<button class="link-btn" style="font-size:12px;" onclick="vacReabrir('${v.id}')">✏️ ${acL('Cambiar', 'Canviar')}</button>`}
  </div>`; };
  c.innerHTML = `<h3 style="margin:0 0 8px;">⏳ ${acL('Por revisar', 'Per revisar')} ${pend.length ? `<span class="chip gold">${pend.length}</span>` : ''}</h3>
    <p class="subtle" style="font-size:12.5px;margin:0 0 8px;">${acL('Si cambias las fechas antes de aprobar, se aprueba con tus fechas y la persona ve lo que pidió y lo aprobado.', 'Si canvies les dates abans d\'aprovar, s\'aprova amb les teves dates i la persona veu el que va demanar i l\'aprovat.')}</p>
    ${pend.length ? pend.map(fila).join('') : `<div class="empty-note">${acL('No hay solicitudes pendientes.', 'No hi ha sol·licituds pendents.')}</div>`}
    <h3 style="margin:18px 0 8px;">📅 ${acL('Próximas ausencias aprobadas', 'Properes absències aprovades')}</h3>
    ${prox.length ? prox.map(fila).join('') : `<div class="empty-note">${acL('Nadie tiene vacaciones aprobadas próximamente.', 'Ningú té vacances aprovades properament.')}</div>`}`;
}

// ← 01-intranet.js
async function vacResolver(id, decision){
  const v = { desde: document.getElementById('vacd-' + id).value, hasta: document.getElementById('vach-' + id).value, msg: document.getElementById('vacm-' + id).value.trim() };
  const { data: orig } = await sb.from('vacaciones_solicitudes').select('*').eq('id', id).maybeSingle();
  if(!orig) return;
  if(decision === 'aprobada' && (!v.desde || !v.hasta || v.hasta < v.desde)){ alert(acL('Revisa las fechas.', 'Revisa les dates.')); return; }
  const cambiada = decision === 'aprobada' && (v.desde !== orig.desde || v.hasta !== orig.hasta);
  const cambios = { estado: decision === 'aprobada' ? (cambiada ? 'modificada' : 'aprobada') : 'rechazada', respuesta: v.msg || null, revisado_por: CURRENT_USER.email, revisado_en: new Date().toISOString(),
    desde_aprobado: decision === 'aprobada' ? v.desde : null, hasta_aprobado: decision === 'aprobada' ? v.hasta : null };
  const { error } = await sb.from('vacaciones_solicitudes').update(cambios).eq('id', id);
  if(error){ alert(error.message); return; }
  const tit = cambios.estado === 'rechazada' ? acL('Tu solicitud de días no se ha aprobado', 'La teva sol·licitud de dies no s\'ha aprovat') : acL('Tus días están aprobados', 'Els teus dies estan aprovats');
  const rango = decision === 'aprobada' ? `${vacFecha(v.desde)} → ${vacFecha(v.hasta)}` : `${vacFecha(orig.desde)} → ${vacFecha(orig.hasta)}`;
  try { await sb.from('mensajes_internos').insert({ destinatario_email: orig.persona_email, remitente_email: CURRENT_USER.email, asunto: '🌴 ' + tit, mensaje: `${rango}${cambiada ? ' (' + acL('fechas ajustadas; pediste', 'dates ajustades; vas demanar') + ' ' + vacFecha(orig.desde) + ' → ' + vacFecha(orig.hasta) + ')' : ''}${v.msg ? '\n' + v.msg : ''}`, leido: false }); } catch(e){}
  renderGestionPersonal('rrhh');
}

// ← 01-intranet.js
async function vacReabrir(id){
  if(!confirm(acL('¿Volver a dejarla pendiente para cambiarla?', 'Tornar-la a deixar pendent per canviar-la?'))) return;
  const { error } = await sb.from('vacaciones_solicitudes').update({ estado: 'pendiente', revisado_por: null, revisado_en: null }).eq('id', id);
  if(error){ alert(error.message); return; }
  renderGestionPersonal('rrhh');
}

// ← 01-intranet.js
async function mhPintarPrevia(){
  const host = document.getElementById('mh-previa'); if(!host) return;
  const ca = LANG_I === 'ca', yo = String(CURRENT_USER.email || '').toLowerCase();
  const dias = []; const d = new Date(); while(dias.length < 5){ d.setDate(d.getDate() + 1); const w = d.getDay(); if(w >= 1 && w <= 5) dias.push(isoLocal(d)); }
  let citas = [];
  try { const r = await sb.from('citas').select('*').gte('fecha', dias[0]).lte('fecha', dias[dias.length - 1]); citas = (r.data || []).filter(c => c.estado !== 'cancelada' && (String(c.tecnico_email || '').toLowerCase() === yo || String(c.tecnico2_email || '').toLowerCase() === yo)); } catch(e){}
  const { tramos, propio } = hrTramosAmbito(yo);
  const filas = dias.map(f => {
    const dt = new Date(f + 'T00:00:00'), dia = dt.getDay() === 0 ? 7 : dt.getDay();
    const t = hrTramosDia(tramos, dia);
    const mias = citas.filter(c => c.fecha === f).map(c => String(c.hora).slice(0, 5));
    return `<div class="mh-pv-dia hr-d${dia}${t.length ? '' : ' hr-libre'}">
      <div class="mh-pv-f"><span>${dt.toLocaleDateString(TI[LANG_I].localeFecha, { weekday: 'short' })}</span><strong>${dt.getDate()}</strong><small>${dt.toLocaleDateString(TI[LANG_I].localeFecha, { month: 'short' })}</small></div>
      <div class="mh-pv-c">${t.length ? t.map(x => `<span class="mh-pv-t ${hrMin(x.desde) < 14 * 60 ? 'm' : 't'}">${x.desde}–${x.hasta}</span>`).join('') : `<span class="mh-pv-t off">${ca ? 'Sense cites' : 'Sin citas'}</span>`}
        ${mias.length ? `<div class="mh-pv-citas">📅 ${mias.length} ${ca ? 'cita(es)' : 'cita(s)'}: ${mias.join(', ')}</div>` : ''}</div>
    </div>`;
  }).join('');
  host.innerHTML = `<h3 style="margin:0 0 6px;">📅 ${ca ? 'Així et veuen a les cites (propers dies)' : 'Así te ven en las citas (próximos días)'}</h3>
    ${propio ? '' : `<p class="subtle" style="font-size:12px;margin:0 0 6px;">${ca ? 'Encara fas servir l\'horari general. Desa el teu per personalitzar-lo.' : 'Todavía usas el horario general. Guarda el tuyo para personalizarlo.'}</p>`}
    <div class="mh-pv">${filas}</div>
    <p class="subtle" style="font-size:11.5px;margin:8px 0 0;">${ca ? 'Les hores de cita també tenen en compte l\'horari d\'obertura de Logos i les cites que ja tens.' : 'Las horas de cita también tienen en cuenta el horario de apertura de Logos y las citas que ya tienes.'}</p>`;
}

// ← 01-intranet.js
async function hrAbrirMiHorario(){
  window.__hrSoloYo = true;
  window.__hrSel = String(CURRENT_USER.email || '').toLowerCase();
  await hrCargarAdmin();
  document.querySelectorAll('#hr-admin-card').forEach(e => { e.innerHTML = ''; e.removeAttribute('id'); });
  let ov = document.getElementById('hr-mio-ov'); if(ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'hr-mio-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px;';
  ov.addEventListener('click', e => { if(e.target === ov) hrCerrarMiHorario(); });
  ov.innerHTML = `<div class="panel-card" style="width:100%;max-width:560px;margin:16px 0;background:var(--card,#fff);">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><h3 style="margin:0;">✏️ ${acL('Ajustar mi horario', 'Ajustar el meu horari')}</h3><button class="link-btn" onclick="hrCerrarMiHorario()">✕</button></div>
    <div id="hr-admin-card">${hrAdminHtml()}</div></div>`;
  document.body.appendChild(ov);
  hrActualizarTotal();
}

// ← 01-intranet.js
function hrCerrarMiHorario(){
  const o = document.getElementById('hr-mio-ov'); if(o) o.remove();
  window.__hrSoloYo = false;
  try { if(document.getElementById('screen-miespacio').classList.contains('active')) recargarSinSaltar('miespacio-content', renderMiEspacio); } catch(e){}
}

// ← 01-intranet.js
function hrLeerEditor(){
  const porDia = {};
  document.querySelectorAll('.hr-in').forEach(i => {
    const d = Number(i.dataset.dia), n = Number(i.dataset.i);
    porDia[d] = porDia[d] || [{}, {}];
    porDia[d][n][i.dataset.k] = i.value;
  });
  const tramos = [], errores = [];
  Object.entries(porDia).forEach(([d, pares]) => {
    const validos = [];
    pares.forEach(p => {
      if(!p.desde && !p.hasta) return;
      if(!p.desde || !p.hasta || hrMin(p.hasta) <= hrMin(p.desde)){ errores.push(`${hrDia(Number(d))}: ${acL('revisa las horas (la salida debe ser posterior a la entrada)', 'revisa les hores (la sortida ha de ser posterior a l\'entrada)')}`); return; }
      validos.push({ dia: Number(d), desde: p.desde, hasta: p.hasta });
    });
    validos.sort((a, b) => hrMin(a.desde) - hrMin(b.desde));
    if(validos.length === 2 && hrMin(validos[1].desde) < hrMin(validos[0].hasta)) errores.push(`${hrDia(Number(d))}: ${acL('los dos tramos se solapan', 'els dos trams se sobreposen')}`);
    tramos.push(...validos);
  });
  return { tramos, errores };
}

// ← 01-intranet.js
function hrVaciar(d, i){ document.querySelectorAll(`.hr-in[data-dia="${d}"][data-i="${i}"]`).forEach(x => { x.value = ''; }); hrActualizarTotal(); }

// ← 01-intranet.js
function hrSoloMananas(){ for(let d = 1; d <= 7; d++) hrVaciar(d, 1); }

// ← 01-intranet.js
function hrVaciarTodo(){ if(!confirm(acL('¿Vaciar todo el horario de la semana?', 'Buidar tot l\'horari de la setmana?'))) return; document.querySelectorAll('.hr-in').forEach(x => { x.value = ''; }); hrActualizarTotal(); }

// ← 01-intranet.js
function hrCopiarLunes(){
  const v = (i, k) => ((document.querySelector(`.hr-in[data-dia="1"][data-i="${i}"][data-k="${k}"]`) || {}).value || '');
  for(let d = 2; d <= 5; d++) [0, 1].forEach(i => ['desde', 'hasta'].forEach(k => { const el = document.querySelector(`.hr-in[data-dia="${d}"][data-i="${i}"][data-k="${k}"]`); if(el) el.value = v(i, k); }));
  hrActualizarTotal();
}

// ← 01-intranet.js
function hrActualizarTotal(){
  const el = document.getElementById('hr-total'); if(!el) return;
  const { tramos } = hrLeerEditor();
  const totMin = tramos.reduce((s, t) => s + (hrMin(t.hasta) - hrMin(t.desde)), 0);
  const total = hrTxtMin(totMin);
  const sel = window.__hrSel || '', contrato = sel ? (window.__hrContrato || {})[sel] : null;
  el.textContent = `⏱ ${acL('Total semanal', 'Total setmanal')}: ${total}` + (contrato != null ? ` · ${acL('contrato', 'contracte')}: ${contrato} h ${Math.abs(totMin - contrato * 60) <= 30 ? '✅' : '⚠️'}` : '');
  el.classList.toggle('hr-total-mal', contrato != null && Math.abs(totMin - contrato * 60) > 30);
  const heroT = document.getElementById('mh-hero-total'); if(heroT) heroT.textContent = total;
  // Barra de colores de cada día (de 7:00 a 22:00) y horas del día
  const INI = 7 * 60, FIN = 22 * 60, pct = m => Math.max(0, Math.min(100, (m - INI) / (FIN - INI) * 100));
  for(let d = 1; d <= 7; d++){
    const td = tramos.filter(t => t.dia === d);
    const b = document.getElementById('hr-barra-' + d), h = document.getElementById('hr-dh-' + d);
    const card = b && b.closest('.hr-dia');
    if(card) card.classList.toggle('hr-libre', !td.length);
    if(h) h.textContent = td.length ? hrTxtMin(td.reduce((s, t) => s + (hrMin(t.hasta) - hrMin(t.desde)), 0)) : acL('Libre', 'Lliure');
    if(b) b.innerHTML = `<i class="hr-marca" style="left:${pct(9 * 60)}%">9</i><i class="hr-marca" style="left:${pct(14 * 60)}%">14</i><i class="hr-marca" style="left:${pct(19 * 60)}%">19</i>` +
      td.map(t => { const a = pct(hrMin(t.desde)), z = pct(hrMin(t.hasta)); return `<span class="hr-seg ${hrMin(t.desde) < 14 * 60 ? 'm' : 't'}" style="left:${a}%;width:${Math.max(0, z - a)}%" title="${t.desde}–${t.hasta}"></span>`; }).join('');
  }
}

// ← 01-intranet.js
async function hrGuardar(){
  const sel = window.__hrSel || '';
  const { tramos, errores } = hrLeerEditor();
  if(errores.length){ alert(errores.join('\n')); return; }
  if(!tramos.length && !confirm(acL('No hay ninguna hora. ¿Guardar un horario vacío?', 'No hi ha cap hora. Desar un horari buit?'))) return;
  const antiguos = (window.__hrTodos || []).filter(f => sel ? (f.persona_email && String(f.persona_email).toLowerCase() === sel) : !f.persona_email).map(f => f.id);
  // Primero se guarda lo nuevo y solo después se quita lo viejo, para no dejar nunca a nadie sin horario si algo falla
  if(tramos.length){
    const ins = await sb.from('personal_horarios').insert(tramos.map(t => ({ persona_email: sel || null, dia: t.dia, desde: t.desde, hasta: t.hasta })));
    if(ins.error){ alert(/row-level security|permission/i.test(ins.error.message || '') ? acL('No tienes permiso para guardar horarios. Hay que ejecutar en Supabase el SQL 40 (RR. HH.) y el SQL 45 (cada técnico su horario).', 'No tens permís per desar horaris. Cal executar a Supabase l\'SQL 40 (RR. HH.) i l\'SQL 45 (cada tècnic el seu horari).') : ins.error.message); return; }
  }
  if(antiguos.length){
    const del = await sb.from('personal_horarios').delete().in('id', antiguos).select('id');
    if(del.error){ alert(del.error.message); return; }
    if(Array.isArray(del.data) && del.data.length < antiguos.length) alert(acL('El horario nuevo se ha guardado, pero no se ha podido borrar el anterior (falta permiso). Ejecuta el SQL 40 en Supabase y vuelve a guardar.', 'L\'horari nou s\'ha desat, però no s\'ha pogut esborrar l\'anterior (falta permís). Executa l\'SQL 40 a Supabase i torna a desar.'));
  }
  await hrCargarAdmin();
  document.getElementById('hr-admin-card').innerHTML = hrAdminHtml();
  hrActualizarTotal();
  try { mhPintarPrevia(); } catch(e){}
  alert(acL('Horario guardado. Las citas ya usan este horario.', 'Horari desat. Les cites ja fan servir aquest horari.'));
}

// ← 01-intranet.js
async function hrQuitarPropio(){
  const sel = window.__hrSel; if(!sel) return;
  if(!confirm(acL('¿Quitar el horario propio de esta persona? Volverá a usar el horario general.', 'Treure l\'horari propi d\'aquesta persona? Tornarà a fer servir l\'horari general.'))) return;
  const ids = (window.__hrTodos || []).filter(f => f.persona_email && String(f.persona_email).toLowerCase() === sel).map(f => f.id);
  const del = await sb.from('personal_horarios').delete().in('id', ids).select('id');
  if(del.error){ alert(del.error.message); return; }
  if(Array.isArray(del.data) && del.data.length < ids.length){ alert(acL('No tienes permiso para cambiar horarios. Hay que ejecutar el SQL 40 en Supabase (una sola vez).', 'No tens permís per canviar horaris. Cal executar l\'SQL 40 a Supabase (una sola vegada).')); return; }
  await hrCargarAdmin();
  document.getElementById('hr-admin-card').innerHTML = hrAdminHtml();
  hrActualizarTotal();
}

// ← 01-intranet.js
const CONTA_CODIGOS_BASE = [
  ['710', 'Cuotas de socios y socias', 'ingreso', null],
  ['711', 'Subvenciones y ayudas públicas', 'ingreso', null],
  ['712', 'Donaciones de personas o entidades', 'ingreso', null],
  ['713', 'Ingresos por actividades y servicios', 'ingreso', null],
  ['714', 'Otros ingresos', 'ingreso', null],
  ['602', 'Material y suministros', 'gasto', null],
  ['603', 'Transporte y desplazamientos', 'gasto', null],
  ['604for', 'Formación', 'gasto', '604 Formación y actividades'],
  ['604act', 'Actividades y talleres', 'gasto', '604 Formación y actividades'],
  ['604mat', 'Material de trabajo y fotocopias', 'gasto', '604 Formación y actividades'],
  ['607', 'Ayudas a personas atendidas', 'gasto', null],
  ['612', 'Publicaciones y suscripciones', 'gasto', null],
  ['621', 'Alquileres', 'gasto', null],
  ['628', 'Suministros (luz, agua, internet)', 'gasto', null],
  ['634', 'Informática y mantenimiento', 'gasto', null],
  ['640', 'Personal y colaboraciones', 'gasto', null],
  ['669', 'Otros gastos', 'gasto', null],
  ['560', 'Traspaso enviado (sale de una cuenta)', 'traspaso', null],
  ['570', 'Traspaso recibido (entra en una cuenta)', 'traspaso', null]
];

// ← 01-intranet.js
const CONTA_MEDIOS = ['efectivo', 'tarjeta', 'transferencia', 'bizum', 'domiciliacion', 'otro'];

// ← 01-intranet.js
const contaMedioTxt = m => m ? `${CONTA_ICONO_MEDIO[m] || '•'} ${ct('medio_' + m)}` : `${CONTA_ICONO_MEDIO.sin} ${ct('sinIndicar')}`;

// ← 01-intranet.js
const contaTipoCuentaTxt = t => t === 'caja' ? ct('caja') : t === 'banco' ? ct('banco') : t === 'tarjeta' ? ct('tarjetaCredito') : ct('monedero');

// ← 01-intranet.js
function contaMedioCompatible(medio, cuenta){
  if(!medio || medio === 'otro' || !cuenta) return true;
  return medio === 'efectivo' ? cuenta.tipo === 'caja' : cuenta.tipo !== 'caja';
}

// ← 01-intranet.js
function contaMesCerrado(fecha){ return __conta.sqlNuevo && __conta.cierres.some(c => c.periodo === String(fecha).slice(0, 7)); }

// ← 01-intranet.js
const contaCent = x => Math.round(Number(x || 0) * 100);

// ← 01-intranet.js
const contaPad = n => String(n).padStart(2, '0');

// ← 01-intranet.js
function contaFmt(cent, moneda){
  const n = cent / 100, loc = LANG_I === 'ca' ? 'ca-ES' : 'es-ES';
  const op = { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' };   // siempre con céntimos y punto de miles
  try { return new Intl.NumberFormat(loc, Object.assign({ style: 'currency', currency: moneda || 'EUR' }, op)).format(n); }
  catch(e) { return n.toLocaleString(loc, op) + ' ' + (moneda || ''); }
}

// ← 01-intranet.js
function contaNum(texto, esTasa){
  let t = String(texto == null ? '' : texto).trim().replace(/[\s'’]/g, '');
  if(!t) return null;
  const punto = t.includes('.'), coma = t.includes(',');
  if(punto && coma){
    const dec = t.lastIndexOf(',') > t.lastIndexOf('.') ? ',' : '.';
    const mil = dec === ',' ? '.' : ',';
    t = t.split(mil).join('').replace(dec, '.');
  } else if(coma){
    t = (t.match(/,/g).length > 1) ? t.split(',').join('') : t.replace(',', '.');
  } else if(punto){
    if(t.match(/\./g).length > 1) t = t.split('.').join('');
    else if(!esTasa && /^\d{1,3}\.\d{3}$/.test(t)) t = t.replace('.', '');   // 1.000 -> mil
  }
  if(!/^-?\d*\.?\d+$/.test(t)) return null;
  return parseFloat(t);
}

// ← 01-intranet.js
function contaFechaCorta(iso){ const p = String(iso).split('-'); return `${p[2]}/${p[1]}`; }

// ← 01-intranet.js
function contaNombreMes(m){ return new Date(2000, m - 1, 1).toLocaleDateString(LANG_I === 'ca' ? 'ca-ES' : 'es-ES', { month: 'long' }); }

// ← 01-intranet.js
function contaCodigoPorId(id){ return __conta.codigos.find(c => c.id === id); }

// ← 01-intranet.js
function contaCuentaPorId(id){ return __conta.cuentas.find(c => c.id === id); }

// ← 01-intranet.js
function contaEsSecundaria(cuenta){ const aj = __conta.ajustes; return !!(aj && cuenta && cuenta.moneda !== aj.moneda_principal); }

// ← 01-intranet.js
function contaTasa(mov, cuenta){
  const aj = __conta.ajustes;
  if(!aj || !cuenta) return null;
  if(cuenta.moneda === aj.moneda_principal) return 1;
  if(mov.tipo_cambio != null && Number(mov.tipo_cambio) > 0) return Number(mov.tipo_cambio);
  const t = __conta.tipos.find(x => x.periodo === String(mov.fecha).slice(0, 7));
  if(t) return Number(t.tasa);
  if(aj.tipo_cambio_defecto != null && Number(aj.tipo_cambio_defecto) > 0) return Number(aj.tipo_cambio_defecto);
  return null;
}

// ← 01-intranet.js
function contaTasaSugerida(fecha){
  const aj = __conta.ajustes; if(!aj) return null;
  const t = __conta.tipos.find(x => x.periodo === String(fecha).slice(0, 7));
  if(t) return Number(t.tasa);
  return aj.tipo_cambio_defecto != null ? Number(aj.tipo_cambio_defecto) : null;
}

// ← 01-intranet.js
function contaAPrincipal(cent, mov, cuenta){ const t = contaTasa(mov, cuenta); return t == null ? null : Math.round(cent / t); }

// ← 01-intranet.js
function contaRango(){
  const a = __conta.anio, m = __conta.mes;
  if(!m) return [`${a}-01-01`, `${a}-12-31`];
  return [`${a}-${contaPad(m)}-01`, `${a}-${contaPad(m)}-${contaPad(new Date(a, m, 0).getDate())}`];
}

// ← 01-intranet.js
function contaMovsDeCuenta(cuentaId){
  return __conta.movs.filter(m => m.cuenta_id === cuentaId).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.creado_en || '').localeCompare(String(b.creado_en || '')));
}

// ← 01-intranet.js
function contaSaldoAnteriorCent(cuenta, desde){
  let s = contaCent(cuenta.saldo_inicial);
  __conta.movs.forEach(m => { if(m.cuenta_id === cuenta.id && String(m.fecha) < desde) s += contaCent(m.entrada) - contaCent(m.salida); });
  return s;
}

// ← 01-intranet.js
function contaDiario(cuenta){
  const [desde, hasta] = contaRango();
  const saldoAnt = contaSaldoAnteriorCent(cuenta, desde);
  let saldo = saldoAnt, ent = 0, sal = 0;
  const filas = [];
  contaMovsDeCuenta(cuenta.id).forEach(m => {
    if(String(m.fecha) < desde) return;
    saldo += contaCent(m.entrada) - contaCent(m.salida);
    if(String(m.fecha) <= hasta){ ent += contaCent(m.entrada); sal += contaCent(m.salida); filas.push({ m, saldo }); }
  });
  return { saldoAnt, ent, sal, saldoFin: saldoAnt + ent - sal, filas };
}

// ← 01-intranet.js
function contaBalance(){
  const [desde, hasta] = contaRango();
  const cuentas = __conta.cuentas.filter(c => c.activo || __conta.movs.some(m => m.cuenta_id === c.id));
  const por = {};
  let sinTasa = 0, futuros = 0, devoluciones = 0;
  const hoy = isoLocal();
  const trasp = {};
  const res = { cuentas, filas: por, porMedio: {}, saldoAnt: {}, ingresos: {}, gastos: {}, traspasos: {}, saldoFin: {}, total: { saldoAnt: 0, ingresos: 0, gastos: 0, traspasos: 0, saldoFin: 0 }, avisos: [] };
  cuentas.forEach(c => { res.saldoAnt[c.id] = contaSaldoAnteriorCent(c, desde); res.ingresos[c.id] = 0; res.gastos[c.id] = 0; res.traspasos[c.id] = 0; });

  __conta.movs.forEach(m => {
    if(m.traspaso_id) trasp[m.traspaso_id] = (trasp[m.traspaso_id] || 0) + 1;
    if(String(m.fecha) < desde || String(m.fecha) > hasta) return;
    const cu = contaCuentaPorId(m.cuenta_id), co = contaCodigoPorId(m.codigo_id);
    if(!cu || !co || !res.saldoAnt.hasOwnProperty(cu.id)) return;
    if(String(m.fecha) > hoy) futuros++;
    const e = contaCent(m.entrada), s = contaCent(m.salida);
    if((co.tipo === 'gasto' && e > 0) || (co.tipo === 'ingreso' && s > 0)) devoluciones++;
    if(!por[co.id]) por[co.id] = { cuentas: {}, totEnt: 0, totSal: 0 };
    const celda = por[co.id].cuentas[cu.id] || (por[co.id].cuentas[cu.id] = { ent: 0, sal: 0 });
    celda.ent += e; celda.sal += s;
    const neto = co.tipo === 'ingreso' ? e - s : co.tipo === 'gasto' ? s - e : e - s;
    const clave = co.tipo === 'ingreso' ? 'ingresos' : co.tipo === 'gasto' ? 'gastos' : 'traspasos';
    res[clave][cu.id] += neto;
    const ep = contaAPrincipal(e, m, cu), sp = contaAPrincipal(s, m, cu);
    if(ep == null || sp == null) { sinTasa++; return; }
    por[co.id].totEnt += ep; por[co.id].totSal += sp;
    res.total[clave] += (co.tipo === 'ingreso' ? ep - sp : co.tipo === 'gasto' ? sp - ep : ep - sp);
    if(co.tipo !== 'traspaso'){
      const mk = m.medio_pago || 'sin';
      const x = res.porMedio[mk] || (res.porMedio[mk] = { ent: 0, sal: 0 });
      x.ent += ep; x.sal += sp;
    }
  });

  cuentas.forEach(c => {
    res.saldoFin[c.id] = res.saldoAnt[c.id] + res.ingresos[c.id] - res.gastos[c.id] + res.traspasos[c.id];
    const tasa = contaEsSecundaria(c) ? contaTasaSugerida(desde) : 1;
    if(tasa != null && tasa > 0) res.total.saldoAnt += Math.round(res.saldoAnt[c.id] / tasa);
    else if(res.saldoAnt[c.id] !== 0) sinTasa++;
  });
  res.total.saldoFin = res.total.saldoAnt + res.total.ingresos - res.total.gastos + res.total.traspasos;

  const incompletos = Object.keys(trasp).filter(k => trasp[k] !== 2).length;
  if(sinTasa) res.avisos.push({ nivel: 'aviso', texto: `${sinTasa} ${ct('sinTasaAviso')}` });
  if(incompletos) res.avisos.push({ nivel: 'aviso', texto: `${incompletos} ${ct('traspasoIncompleto')}` });
  if(futuros) res.avisos.push({ nivel: 'aviso', texto: `${futuros} ${ct('fechaFutura')}` });
  cuentas.forEach(c => {
    if(res.saldoFin[c.id] < 0){
      if(c.tipo === 'tarjeta') res.avisos.push({ nivel: 'info', texto: `${c.nombre}: ${contaFmt(-res.saldoFin[c.id], c.moneda)} ${ct('tarjetaPendiente')}` });
      else res.avisos.push({ nivel: 'aviso', texto: `${c.nombre}: ${ct('saldoNegativo')} (${contaFmt(res.saldoFin[c.id], c.moneda)})` });
    }
    const aq = __conta.sqlNuevo ? contaUltimoArqueo(c.id, hasta) : null;
    if(aq && contaCent(aq.diferencia) !== 0) res.avisos.push({ nivel: 'aviso', texto: `${c.nombre}: ${ct('descuadre')} (${aq.fecha}, ${ct('diferencia')} ${contaFmt(contaCent(aq.diferencia), c.moneda)})` });
  });
  if(devoluciones) res.avisos.push({ nivel: 'info', texto: `${devoluciones} ${ct('devolucionesAviso')}` });
  cuentas.forEach(c => { const d = contaDiario(c); if(d.saldoFin !== res.saldoFin[c.id]) res.avisos.push({ nivel: 'aviso', texto: `${c.nombre}: descuadre entre diario y balance` }); });
  return res;
}

// ← 01-intranet.js
async function contaCargarTodo(){
  const [aj, cu, co, ti] = await Promise.all([
    sb.from('conta_ajustes').select('*').eq('id', 1).maybeSingle(),
    sb.from('conta_cuentas').select('*').order('orden', { ascending: true }).order('creado_en', { ascending: true }),
    sb.from('conta_codigos').select('*').order('codigo', { ascending: true }),
    sb.from('conta_tipos_cambio').select('*').order('periodo', { ascending: true })
  ]);
  const err = aj.error || cu.error || co.error || ti.error;
  if(err) return { error: err };
  const movs = [];
  for(let d = 0; d < 50000; d += 1000){
    const r = await sb.from('conta_movimientos').select('*').order('fecha', { ascending: true }).order('id', { ascending: true }).range(d, d + 999);
    if(r.error) return { error: r.error };
    movs.push(...(r.data || []));
    if(!r.data || r.data.length < 1000) break;
  }
  // Novedades (medios de pago, arqueo, cierre de mes, cuotas): si el SQL nuevo aún no se ha ejecutado, sigue funcionando lo básico
  const [ar, ci, cuo, pag, sonda] = await Promise.all([
    sb.from('conta_arqueos').select('*').order('fecha', { ascending: false }),
    sb.from('conta_cierres').select('*').order('periodo', { ascending: true }),
    sb.from('conta_cuotistas').select('*').order('nombre', { ascending: true }),
    sb.from('conta_cuotas_pagos').select('*'),
    sb.from('conta_movimientos').select('medio_pago').limit(1)
  ]);
  const nuevoOk = !(ar.error || ci.error || cuo.error || pag.error || sonda.error);
  Object.assign(__conta, {
    ajustes: aj.data || null, cuentas: cu.data || [], codigos: co.data || [], tipos: ti.data || [], movs, cargado: true, error: null,
    arqueos: nuevoOk ? (ar.data || []) : [], cierres: nuevoOk ? (ci.data || []) : [], cuotistas: nuevoOk ? (cuo.data || []) : [], pagos: nuevoOk ? (pag.data || []) : [], sqlNuevo: nuevoOk
  });
  return {};
}

// ← 01-intranet.js
async function contaRecargar(){
  const r = await contaCargarTodo();
  if(r.error){ __conta.error = r.error; }
  contaRender();
}

// ← 01-intranet.js
async function renderContabilidad(tab){
  const cont = document.getElementById('contabilidad-content');
  if(!cont) return;
  if(!IS_ADMIN){ cont.innerHTML = `<div class="empty-note">${ct('soloAdmin')}</div>`; return; }
  if(tab) __conta.tab = tab;
  cont.innerHTML = `<div class="placeholder">${ct('cargando')}</div>`;
  const r = await contaCargarTodo();
  if(r.error) __conta.error = r.error;
  contaRender();
}

// ← 01-intranet.js
function contaRender(){
  const cont = document.getElementById('contabilidad-content');
  if(!cont) return;
  if(__conta.error){
    cont.innerHTML = `<div class="panel-card" style="background:var(--alert-soft);border-color:var(--alert);"><strong>⚠️ ${ct('faltaTablas')}</strong><div style="font-size:12.5px;margin-top:4px;">${escAttr(__conta.error.message || '')}</div></div>`;
    return;
  }
  if(!__conta.ajustes){ cont.innerHTML = contaHtmlInicio(); return; }
  const tabs = [['diario', 'tabDiario'], ['balance', 'tabBalance']].concat(__conta.sqlNuevo ? [['cuotas', 'tabCuotas']] : []).concat([['codigos', 'tabCodigos'], ['cuentas', 'tabCuentas'], ['ajustes', 'tabAjustes']]);
  if(!tabs.some(t => t[0] === __conta.tab)) __conta.tab = 'diario';
  const periodo = (__conta.tab === 'diario' || __conta.tab === 'balance') ? contaHtmlPeriodo() : (__conta.tab === 'cuotas' ? contaHtmlPeriodo(true) : '');
  const cuerpo = { diario: contaHtmlDiario, balance: contaHtmlBalance, cuotas: contaHtmlCuotas, codigos: contaHtmlCodigos, cuentas: contaHtmlCuentas, ajustes: contaHtmlAjustes }[__conta.tab]();
  // Cabecera azul con las cifras del periodo y menú lateral (como Proyectos y el Aula Virtual)
  const ca = LANG_I === 'ca', aj = __conta.ajustes, mon = aj.moneda_principal;
  let bal = null; try { bal = contaBalance(); } catch(e){}
  const iconos = { diario: '📒', balance: '📊', cuotas: '🤝', codigos: '🏷️', cuentas: '🏦', ajustes: '⚙️' };
  const nAvisos = bal ? bal.avisos.filter(a => a.nivel === 'aviso').length : 0;
  const kpiC = (ic, v, t, tab, cls) => `<button class="pj-kpi${cls ? ' ' + cls : ''}" onclick="__conta.tab='${tab}';contaRender()"><span class="pj-kpi-i">${ic}</span><span><strong>${v}</strong><small>${t}</small></span></button>`;
  const periodoTxt = __conta.mes ? contaMayus(contaNombreMes(__conta.mes)) + ' ' + __conta.anio : String(__conta.anio);
  cont.innerHTML = `
    <div class="pj-hero ct-hero">
      <div class="pj-hero-top">
        <span class="pj-ic">🧾</span>
        <div class="pj-hero-t"><small>${ct('titulo')} · ${escAttr(periodoTxt)}</small><h2>${escAttr(aj.nombre_entidad)}</h2><p>${ca ? 'Diari, balanç, quotes i comptes de l\'entitat. Només ho veu l\'administració.' : 'Diario, balance, cuotas y cuentas de la entidad. Solo lo ve la administración.'}</p></div>
      </div>
      <div class="pj-kpis">
        ${kpiC('💰', bal ? contaFmt(bal.total.saldoFin, mon) : '—', ca ? 'Saldo al final del període' : 'Saldo al final del periodo', 'balance')}
        ${kpiC('⬆️', bal ? contaFmt(bal.total.ingresos, mon) : '—', ca ? 'Ingressos' : 'Ingresos', 'balance')}
        ${kpiC('⬇️', bal ? contaFmt(bal.total.gastos, mon) : '—', ca ? 'Despeses' : 'Gastos', 'balance')}
        ${kpiC(nAvisos ? '⚠️' : '✅', nAvisos ? String(nAvisos) : (ca ? 'Tot quadra' : 'Todo cuadra'), nAvisos ? (ca ? 'Avisos per revisar' : 'Avisos para revisar') : (ca ? 'Sense avisos' : 'Sin avisos'), 'balance', nAvisos ? 'ct-kpi-av' : '')}
      </div>
      <div class="pj-acc">
        <button class="pj-btn" onclick="contaAbrirMovimiento()">➕ ${ct('nuevoMov')}</button>
        <button class="pj-borrar" style="margin-left:0;" onclick="contaAbrirTraspaso()">↔️ ${ct('traspaso')}</button>
        <button class="pj-borrar" style="margin-left:auto;" onclick="contaExportarBalance('xlsx')">⬇️ ${ca ? 'Balanç en Excel' : 'Balance en Excel'}</button>
      </div>
    </div>
    ${__conta.sqlNuevo ? '' : `<div class="info-box info-box-gold" style="margin-bottom:10px;">⚠️ ${ct('sqlViejo')}</div>`}
    <div class="cmp pj-cmp ct-cmp">
      <nav class="cmp-menu">${tabs.map(([id, k], n) => `${id === 'codigos' ? '<div class="cmp-mi-sep"></div>' : ''}<button class="cmp-mi${__conta.tab === id ? ' on' : ''}" onclick="__conta.tab='${id}';contaRender()"><span>${iconos[id] || '•'}</span>${ct(k)}${id === 'balance' && nAvisos ? `<span class="cmp-n" style="background:#E5484D;color:#fff;">${nAvisos}</span>` : ''}</button>`).join('')}</nav>
      <div class="cmp-main">
        <section class="ct-sec">
          <h3 class="pj-h">${iconos[__conta.tab] || ''} ${ct(tabs.find(t => t[0] === __conta.tab)[1])}</h3>
          ${periodo}
          <div id="conta-cuerpo">${cuerpo}</div>
        </section>
      </div>
    </div>`;
}

// ← 01-intranet.js
function contaHtmlPeriodo(soloAnio){
  const y0 = new Date().getFullYear();
  const ys = new Set([y0 - 1, y0, y0 + 1, __conta.anio]);
  __conta.movs.forEach(m => ys.add(+String(m.fecha).slice(0, 4)));
  const anios = [...ys].sort();
  const meses = `<option value="0"${__conta.mes === 0 ? ' selected' : ''}>${ct('todoAnio')}</option>` + Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${__conta.mes === i + 1 ? ' selected' : ''}>${contaMayus(contaNombreMes(i + 1))}</option>`).join('');
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
    <div class="field" style="margin:0;"><label>${ct('anio')}</label><select onchange="__conta.anio=+this.value;contaRender()">${anios.map(a => `<option value="${a}"${a === __conta.anio ? ' selected' : ''}>${a}</option>`).join('')}</select></div>
    ${soloAnio ? '' : `<div class="field" style="margin:0;"><label>${ct('mes')}</label><select onchange="__conta.mes=+this.value;contaRender()">${meses}</select></div>`}</div>`;
}

// ← 01-intranet.js
function contaHtmlInicio(){
  return `<div class="panel-card">
    <h3>🧾 ${ct('bienvenida')}</h3>
    <p class="subtle">${ct('bienvenidaTxt')}</p>
    <div class="field"><label>${ct('nombreEntidad')}</label><input type="text" id="ci-nombre" value="Logos"></div>
    <div class="field"><label>${ct('monedaPrincipal')}</label><input type="text" id="ci-moneda" value="EUR" maxlength="3" style="text-transform:uppercase;"></div>
    <div class="field"><label>${ct('monedaSecundaria')}</label><input type="text" id="ci-moneda2" maxlength="3" placeholder="XAF" style="text-transform:uppercase;"></div>
    <div class="field"><label>${ct('tipoCambioDef')}</label><input type="text" inputmode="decimal" id="ci-cambio" placeholder="655,957"><div class="subtle" style="font-size:12px;">${ct('ayudaCambio')}</div></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaCrearInicial()">${ct('crearBasico')}</button></div>`;
}

// ← 01-intranet.js
async function contaCrearInicial(){
  const v = id => (document.getElementById(id) || {}).value || '';
  const nombre = v('ci-nombre').trim() || 'Logos', m1 = v('ci-moneda').trim().toUpperCase() || 'EUR', m2 = v('ci-moneda2').trim().toUpperCase();
  if(!/^[A-Z]{3}$/.test(m1) || (m2 && !/^[A-Z]{3}$/.test(m2)) || m2 === m1) return contaErrorModal(LANG_I === 'ca' ? 'Les monedes són codis de 3 lletres (EUR, XAF…) i han de ser diferents.' : 'Las monedas son códigos de 3 letras (EUR, XAF…) y deben ser distintas.');
  const tc = contaNum(v('ci-cambio'), true);
  if(m2 && tc != null && tc <= 0) return contaErrorModal(ct('avisoCambio'));
  let r = await sb.from('conta_ajustes').upsert({ id: 1, nombre_entidad: nombre, moneda_principal: m1, moneda_secundaria: m2 || null, tipo_cambio_defecto: m2 ? tc : null }, { onConflict: 'id' });
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  if(!__conta.cuentas.length){
    r = await sb.from('conta_cuentas').insert([{ nombre: LANG_I === 'ca' ? 'Caixa comuna' : 'Caja común', tipo: 'caja', moneda: m1, orden: 1 }, { nombre: 'Banco 1', tipo: 'banco', moneda: m1, orden: 2 }]);
    if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  }
  r = await contaInsertarPlanBasico();
  if(r && r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  await contaRecargar();
}

// ← 01-intranet.js
async function contaInsertarPlanBasico(){
  const existentes = new Set(__conta.codigos.map(c => String(c.codigo).trim().toLowerCase()));
  const filas = CONTA_CODIGOS_BASE.filter(x => !existentes.has(x[0].toLowerCase())).map(([codigo, concepto, tipo, grupo]) => ({ codigo, concepto, tipo, grupo, es_sistema: tipo === 'traspaso' }));
  if(!filas.length) return {};
  return await sb.from('conta_codigos').insert(filas);
}

// ← 01-intranet.js
async function contaCargarPlanBasico(){
  const r = await contaInsertarPlanBasico();
  if(r && r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaModal(html){
  contaCerrarModal();
  const ov = document.createElement('div');
  ov.id = 'conta-overlay';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,15,20,.55);z-index:400;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow-y:auto;';
  ov.innerHTML = `<div class="panel-card" style="background:var(--paper);width:100%;max-width:480px;margin:auto;opacity:1;transform:none;animation:none;">${html}</div>`;
  document.body.appendChild(ov);
}

// ← 01-intranet.js
function contaCerrarModal(){ const o = document.getElementById('conta-overlay'); if(o) o.remove(); }

// ← 01-intranet.js
function contaErrorModal(txt){ const e = document.getElementById('conta-error'); if(e){ e.textContent = txt || ''; e.style.display = txt ? '' : 'none'; } else if(txt) alert(txt); }

// ← 01-intranet.js
const contaV = id => (document.getElementById(id) || {}).value || '';

// ← 01-intranet.js
const contaRedondea = x => Math.round(x * 100) / 100;

// ← 01-intranet.js
function contaHtmlDiario(){
  const cuentas = __conta.cuentas.filter(c => c.activo);
  if(!cuentas.length) return `<div class="empty-note">${ct('sinCuentas')}</div>`;
  if(!cuentas.some(c => c.id === __conta.cuentaId)) __conta.cuentaId = cuentas[0].id;
  const cu = contaCuentaPorId(__conta.cuentaId), d = contaDiario(cu), mon = cu.moneda;
  const ym = __conta.mes ? `${__conta.anio}-${contaPad(__conta.mes)}` : null;
  const tile = (t, v, extra) => `<div style="flex:1;min-width:120px;background:var(--bg);border-radius:10px;padding:8px 10px;"><div class="subtle" style="margin:0;font-size:11px;">${t}</div><div style="font-weight:800;${extra || ''}">${contaFmt(v, mon)}</div></div>`;
  // filtro por medio de pago (solo salen los medios que hay en este periodo)
  const presentes = new Set(d.filas.map(f => f.m.medio_pago || 'sin'));
  if(__conta.filtroMedio !== 'todos' && !presentes.has(__conta.filtroMedio)) __conta.filtroMedio = 'todos';
  const claves = ['todos'].concat(CONTA_MEDIOS.concat(['sin']).filter(k => presentes.has(k)));
  const chips = (__conta.sqlNuevo && claves.length > 2) ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">${claves.map(k => `<button class="link-btn" style="font-size:12px;border:1px solid ${__conta.filtroMedio === k ? 'var(--gold)' : 'var(--line)'};background:${__conta.filtroMedio === k ? 'var(--gold-soft)' : 'transparent'};border-radius:999px;padding:3px 11px;" onclick="__conta.filtroMedio='${k}';contaRender()">${k === 'todos' ? ct('todosMedios') : contaMedioTxt(k === 'sin' ? '' : k)}</button>`).join('')}</div>` : '';
  const filas = __conta.filtroMedio === 'todos' ? d.filas : d.filas.filter(f => (f.m.medio_pago || 'sin') === __conta.filtroMedio);
  let lista;
  if(!filas.length) lista = `<div class="empty-note">${ct('sinMovs')}</div>`;
  else if(__conta.mes) lista = filas.map(f => contaFilaMov(f, mon)).join('');
  else {
    const grupos = {};
    filas.forEach(f => { const k = String(f.m.fecha).slice(0, 7); (grupos[k] = grupos[k] || []).push(f); });
    const ks = Object.keys(grupos).sort();
    lista = `<div class="carpetas-lista">${ks.length > 1 ? carpetasBarra('') : ''}${ks.map((k, i) => carpetaDesplegable({
      clave: `conta:d:${cu.id}:${k}`, icono: contaMesCerrado(k) ? '🔒' : '🗓️', titulo: contaMayus(contaNombreMes(+k.slice(5))) + ' ' + k.slice(0, 4), cuenta: grupos[k].length, abierta: i === ks.length - 1,
      cuerpo: grupos[k].map(f => contaFilaMov(f, mon)).join('') })).join('')}</div>`;
  }
  return `
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px;">
      <div class="field" style="margin:0;flex:1;min-width:160px;"><label>${ct('cuenta')}</label><select onchange="__conta.cuentaId=this.value;contaRender()">${cuentas.map(c => `<option value="${c.id}"${c.id === cu.id ? ' selected' : ''}>${escAttr(c.nombre)} (${c.moneda})</option>`).join('')}</select></div>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="contaAbrirMovimiento()">➕ ${ct('nuevoMov')}</button>
      <button class="link-btn" style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;" onclick="contaAbrirTraspaso()">↔️ ${ct('traspaso')}</button>
    </div>
    ${ym && contaMesCerrado(ym) ? `<div class="info-box" style="margin-bottom:10px;">🔒 ${ct('mesCerradoTxt')}</div>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">${tile(ct('saldoAnterior'), d.saldoAnt)}${tile(ct('entradas'), d.ent, 'color:var(--good);')}${tile(ct('salidas'), d.sal, 'color:var(--alert);')}${tile(ct('saldo'), d.saldoFin)}</div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-bottom:6px;"><button class="link-btn" style="font-size:12px;" onclick="contaExportarDiario('xlsx')">⬇️ Excel</button><button class="link-btn" style="font-size:12px;" onclick="contaExportarDiario('pdf')">⬇️ PDF</button></div>
    ${chips}
    ${lista}`;
}

// ← 01-intranet.js
function contaFilaMov(f, mon){
  const m = f.m, co = contaCodigoPorId(m.codigo_id), esT = !!m.traspaso_id, cerrado = contaMesCerrado(m.fecha);
  const ent = contaCent(m.entrada), sal = contaCent(m.salida);
  const dev = co && ((co.tipo === 'gasto' && ent > 0) || (co.tipo === 'ingreso' && sal > 0));
  const detalle = [m.detalle ? escAttr(m.detalle) : '', m.referencia ? '#' + escAttr(m.referencia) : '', m.tipo_cambio ? `${ct('tipoCambio')} ${escAttr(String(Number(m.tipo_cambio)))}` : ''].filter(Boolean).join(' · ');
  const acciones = cerrado ? '<span title="' + escAttr(ct('mesCerradoTxt')) + '">🔒</span>' : `${esT ? '' : `<button class="link-btn" style="font-size:11px;" onclick="contaAbrirMovimiento('${m.id}')">${ct('editar')}</button> `}<button class="link-btn" style="font-size:11px;color:var(--alert);" onclick="contaBorrarMovimiento('${m.id}')">✕</button>`;
  return `<div class="panel-stat-row" style="align-items:flex-start;gap:8px;flex-wrap:nowrap;">
    <span style="min-width:0;flex:1 1 auto;overflow-wrap:anywhere;"><strong>${contaFechaCorta(m.fecha)}</strong> · <span class="chip" style="font-size:11px;">${escAttr(co ? co.codigo : '?')}</span> ${escAttr(co ? co.concepto : '')}${dev ? ` <span class="subtle" style="margin:0;font-size:11px;">(${ct('devolucion')})</span>` : ''}${esT ? ' ↔️' : ''}${m.medio_pago ? ` <span class="subtle" style="margin:0;font-size:11px;white-space:nowrap;">${contaMedioTxt(m.medio_pago)}</span>` : ''}<br><span class="subtle" style="font-size:11.5px;margin:0;">${detalle}</span></span>
    <span style="text-align:right;white-space:nowrap;flex:0 0 auto;"><span class="${ent ? 'conta-pos' : 'conta-neg'}" style="font-weight:700;">${ent ? '+' + contaFmt(ent, mon) : '−' + contaFmt(sal, mon)}</span><br><span class="subtle" style="font-size:11px;margin:0;">${contaFmt(f.saldo, mon)}</span><br>${acciones}</span></div>`;
}

// ← 01-intranet.js
function contaAbrirMovimiento(id){
  const m = id ? __conta.movs.find(x => x.id === id) : null;
  if(m && contaMesCerrado(m.fecha)){ alert(ct('mesCerrado')); return; }
  const nuevo = __conta.sqlNuevo;
  const cuentaBase = (m ? contaCuentaPorId(m.cuenta_id) : contaCuentaPorId(__conta.cuentaId)) || __conta.cuentas.find(c => c.activo);
  if(!cuentaBase){ alert(ct('sinCuentas')); return; }
  const dir = m ? (contaCent(m.entrada) > 0 ? 'entrada' : 'salida') : 'salida';
  const importe = m ? String(contaCent(m.entrada) > 0 ? m.entrada : m.salida) : '';
  const medio = m ? (m.medio_pago || '') : (__conta.ultimoMedio[cuentaBase.id] || (cuentaBase.tipo === 'caja' ? 'efectivo' : 'tarjeta'));
  const opcionesMedio = (m && !m.medio_pago ? `<option value="">${ct('sinIndicar')}</option>` : '') + CONTA_MEDIOS.map(k => `<option value="${k}"${k === medio ? ' selected' : ''}>${contaMedioTxt(k)}</option>`).join('');
  contaModal(`
    <h3 style="margin-top:0;">${m ? ct('editar') : ct('nuevoMov')}</h3>
    <div class="field"><label>&nbsp;</label>
      <label style="display:inline-flex;gap:6px;align-items:center;margin-right:16px;"><input type="radio" name="cm-dir" value="entrada"${dir === 'entrada' ? ' checked' : ''} onchange="contaRellenarCodigosMov()"> ${ct('entrada')}</label>
      <label style="display:inline-flex;gap:6px;align-items:center;"><input type="radio" name="cm-dir" value="salida"${dir === 'salida' ? ' checked' : ''} onchange="contaRellenarCodigosMov()"> ${ct('salida')}</label></div>
    ${nuevo ? `<div class="field"><label>${ct('medioPago')} *</label><select id="cm-medio" onchange="contaCambioMedioMov()">${opcionesMedio}</select></div>` : ''}
    <div class="field"><label>${ct('cuenta')}</label><select id="cm-cuenta" onchange="contaCambioMov(true)"></select></div>
    <div class="field"><label>${ct('fecha')} *</label><input type="date" id="cm-fecha" value="${m ? m.fecha : isoLocal()}" onchange="contaCambioMov(true)"></div>
    <div class="field"><label>${ct('codigo')} *</label><select id="cm-codigo"></select></div>
    <div class="field"><label>${ct('detalle')}</label><input type="text" id="cm-detalle" value="${escAttr(m ? m.detalle || '' : '')}"></div>
    ${nuevo ? `<div class="field"><label>${ct('referencia')}</label><input type="text" id="cm-ref" value="${escAttr(m ? m.referencia || '' : '')}"></div>` : ''}
    <div class="field"><label>${ct('importe')} *</label><input type="text" inputmode="decimal" id="cm-importe" value="${escAttr(importe)}" oninput="contaCambioMov(false)"></div>
    <div class="field" id="cm-cambio-wrap" style="display:none;"><label>${ct('tipoCambio')}</label><input type="text" inputmode="decimal" id="cm-cambio" value="${m && m.tipo_cambio ? escAttr(String(Number(m.tipo_cambio))) : ''}" oninput="this.dataset.tocado='1';contaCambioMov(false)"><div class="subtle" id="cm-equiv" style="font-size:12px;"></div></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarMovimiento('${id || ''}')">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
  contaRellenarCuentasMov(cuentaBase.id);
  contaRellenarCodigosMov(m ? m.codigo_id : '');
  if(m && m.tipo_cambio) document.getElementById('cm-cambio').dataset.tocado = '1';
  contaCambioMov(true);
}

// ← 01-intranet.js
function contaRellenarCodigosMov(seleccionado){
  const sel = document.getElementById('cm-codigo'); if(!sel) return;
  const actual = seleccionado != null && typeof seleccionado === 'string' ? seleccionado : sel.value;
  const dir = (document.querySelector('input[name="cm-dir"]:checked') || {}).value || 'salida';
  const visibles = __conta.codigos.filter(c => c.tipo !== 'traspaso' && (c.activo || c.id === actual));
  const orden = dir === 'entrada' ? ['ingreso', 'gasto'] : ['gasto', 'ingreso'];
  const natural = (a, b) => String(a.codigo).localeCompare(String(b.codigo), undefined, { numeric: true });
  sel.innerHTML = `<option value="">${ct('elegirCodigo')}</option>` + orden.map(t => {
    const l = visibles.filter(c => c.tipo === t).sort(natural);
    return l.length ? `<optgroup label="${t === 'ingreso' ? ct('ingresos') : ct('gastos')}">${l.map(c => `<option value="${c.id}"${c.id === actual ? ' selected' : ''}>${escAttr(c.codigo)} · ${escAttr(c.concepto)}${c.activo ? '' : ' (—)'}</option>`).join('')}</optgroup>` : '';
  }).join('');
}

// ← 01-intranet.js
function contaCambioMov(cambioCuentaOFecha){
  const cu = contaCuentaPorId(contaV('cm-cuenta')); if(!cu) return;
  const wrap = document.getElementById('cm-cambio-wrap'), inp = document.getElementById('cm-cambio');
  const sec = contaEsSecundaria(cu);
  wrap.style.display = sec ? '' : 'none';
  if(!sec) return;
  if(cambioCuentaOFecha && !inp.dataset.tocado){
    const s = contaTasaSugerida(contaV('cm-fecha'));
    inp.value = s != null ? String(s) : '';
  }
  const tc = contaNum(inp.value, true), imp = contaNum(contaV('cm-importe'));
  document.getElementById('cm-equiv').textContent = (tc > 0 && imp > 0) ? `≈ ${contaFmt(Math.round(imp * 100 / tc), __conta.ajustes.moneda_principal)}` : '';
}

// ← 01-intranet.js
async function contaGuardarMovimiento(id){
  const cuentaId = contaV('cm-cuenta'), fecha = contaV('cm-fecha'), codigoId = contaV('cm-codigo'), detalle = contaV('cm-detalle').trim();
  const dir = (document.querySelector('input[name="cm-dir"]:checked') || {}).value;
  const imp = contaNum(contaV('cm-importe'));
  const orig = id ? __conta.movs.find(x => x.id === id) : null;
  const nuevo = __conta.sqlNuevo, medio = nuevo ? contaV('cm-medio') : '';
  const fechaOk = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && +fecha.slice(0, 4) >= 2000 && +fecha.slice(0, 4) <= 2100 && !isNaN(new Date(fecha).getTime()) && new Date(fecha).toISOString().slice(0, 10) === fecha;
  if(!fechaOk) return contaErrorModal(ct('avisoFecha'));
  if(nuevo && !medio && !(orig && !orig.medio_pago)) return contaErrorModal(ct('avisoMedio'));
  const cu = contaCuentaPorId(cuentaId);
  if(!cu) return contaErrorModal(ct('sinCuentaMedio'));
  if(medio === 'efectivo' && cu.tipo !== 'caja') return contaErrorModal(ct('medioCajaAviso'));
  if(medio && medio !== 'efectivo' && medio !== 'otro' && cu.tipo === 'caja') return contaErrorModal(ct('medioBancoAviso'));
  if(!codigoId) return contaErrorModal(ct('avisoCodigo'));
  if(imp == null || !(imp > 0)) return contaErrorModal(ct('avisoImporte'));
  if(contaMesCerrado(fecha) || (orig && contaMesCerrado(orig.fecha))) return contaErrorModal(ct('mesCerrado'));
  let tc = null;
  if(contaEsSecundaria(cu)){ tc = contaNum(contaV('cm-cambio'), true); if(!(tc > 0)) return contaErrorModal(ct('avisoCambio')); }
  const fila = { cuenta_id: cuentaId, fecha, codigo_id: codigoId, detalle: detalle || null, entrada: dir === 'entrada' ? contaRedondea(imp) : 0, salida: dir === 'salida' ? contaRedondea(imp) : 0, tipo_cambio: tc };
  if(nuevo){ fila.medio_pago = medio || null; fila.referencia = contaV('cm-ref').trim() || null; }
  let r;
  if(id) r = await sb.from('conta_movimientos').update(fila).eq('id', id);
  else r = await sb.from('conta_movimientos').insert(Object.assign(fila, { creado_por_email: CURRENT_USER.email }));
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  __conta.cuentaId = cuentaId;
  if(medio) __conta.ultimoMedio[cuentaId] = medio;
  contaCerrarModal();
  await contaRecargar();
}

// ← 01-intranet.js
async function contaBorrarMovimiento(id){
  const m = __conta.movs.find(x => x.id === id); if(!m) return;
  if(contaMesCerrado(m.fecha)){ alert(ct('mesCerrado')); return; }
  if(!confirm(m.traspaso_id ? ct('confirmBorrarTraspaso') : ct('confirmBorrarMov'))) return;
  const r = m.traspaso_id ? await sb.from('conta_movimientos').delete().eq('traspaso_id', m.traspaso_id) : await sb.from('conta_movimientos').delete().eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaAbrirTraspaso(){
  const cuentas = __conta.cuentas.filter(c => c.activo);
  if(cuentas.length < 2){ alert(ct('sinCuentas')); return; }
  const opt = (sel) => cuentas.map(c => `<option value="${c.id}"${c.id === sel ? ' selected' : ''}>${escAttr(c.nombre)} (${c.moneda})</option>`).join('');
  const orig = __conta.cuentaId && cuentas.some(c => c.id === __conta.cuentaId) ? __conta.cuentaId : cuentas[0].id;
  const dest = (cuentas.find(c => c.id !== orig) || cuentas[1]).id;
  contaModal(`
    <h3 style="margin-top:0;">↔️ ${ct('traspaso')}</h3>
    <p class="subtle" style="margin:0 0 8px;">${ct('traspasoNota')}</p>
    <div class="field"><label>${ct('origen')}</label><select id="ct-origen" onchange="contaCambioTraspaso(true)">${opt(orig)}</select></div>
    <div class="field"><label>${ct('destino')}</label><select id="ct-destino" onchange="contaCambioTraspaso(true)">${opt(dest)}</select></div>
    ${__conta.sqlNuevo ? `<div class="field"><label>${ct('medioPago')}</label><select id="ct-medio" onchange="this.dataset.tocado='1'">${['efectivo', 'transferencia', 'bizum', 'otro'].map(k => `<option value="${k}">${contaMedioTxt(k)}</option>`).join('')}</select></div>` : ''}
    <div class="field"><label>${ct('fecha')} *</label><input type="date" id="ct-fecha" value="${isoLocal()}" onchange="contaCambioTraspaso(true)"></div>
    <div class="field"><label>${ct('importeOrigen')} *</label><input type="text" inputmode="decimal" id="ct-imp-o" oninput="contaCambioTraspaso(false)"></div>
    <div class="field" id="ct-imp-d-wrap" style="display:none;"><label>${ct('importeDestino')} *</label><input type="text" inputmode="decimal" id="ct-imp-d" oninput="this.dataset.tocado='1'"><div class="subtle" id="ct-tasa" style="font-size:12px;"></div></div>
    <div class="field"><label>${ct('detalle')}</label><input type="text" id="ct-detalle"></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarTraspaso()">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
  contaCambioTraspaso(true);
}

// ← 01-intranet.js
function contaCambioTraspaso(recalcular){
  const o = contaCuentaPorId(contaV('ct-origen')), d = contaCuentaPorId(contaV('ct-destino'));
  if(!o || !d) return;
  const medio = document.getElementById('ct-medio');
  if(medio && !medio.dataset.tocado) medio.value = (o.tipo === 'caja' || d.tipo === 'caja') ? 'efectivo' : 'transferencia';
  const distinta = o.moneda !== d.moneda;
  document.getElementById('ct-imp-d-wrap').style.display = distinta ? '' : 'none';
  if(!distinta) return;
  const inp = document.getElementById('ct-imp-d');
  const tasa = contaTasaSugerida(contaV('ct-fecha'));
  const imp = contaNum(contaV('ct-imp-o'));
  document.getElementById('ct-tasa').textContent = tasa ? `1 ${__conta.ajustes.moneda_principal} = ${tasa} ${__conta.ajustes.moneda_secundaria}` : '';
  if(recalcular !== undefined && !inp.dataset.tocado && imp > 0 && tasa){
    const v = contaEsSecundaria(d) ? imp * tasa : imp / tasa;
    inp.value = String(contaRedondea(v));
  }
}

// ← 01-intranet.js
async function contaGuardarTraspaso(){
  const o = contaCuentaPorId(contaV('ct-origen')), d = contaCuentaPorId(contaV('ct-destino'));
  const fecha = contaV('ct-fecha'), detalle = contaV('ct-detalle').trim();
  const fechaOk = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !isNaN(new Date(fecha).getTime()) && new Date(fecha).toISOString().slice(0, 10) === fecha && +fecha.slice(0, 4) >= 2000 && +fecha.slice(0, 4) <= 2100;
  if(!fechaOk) return contaErrorModal(ct('avisoFecha'));
  if(!o || !d || o.id === d.id) return contaErrorModal(ct('distintas'));
  const impO = contaNum(contaV('ct-imp-o'));
  if(impO == null || !(impO > 0)) return contaErrorModal(ct('avisoImporte'));
  let impD = impO;
  if(o.moneda !== d.moneda){ impD = contaNum(contaV('ct-imp-d')); if(impD == null || !(impD > 0)) return contaErrorModal(ct('avisoImporte')); }
  if(contaMesCerrado(fecha)) return contaErrorModal(ct('mesCerrado'));
  const c560 = __conta.codigos.find(c => String(c.codigo).trim() === '560'), c570 = __conta.codigos.find(c => String(c.codigo).trim() === '570');
  if(!c560 || !c570) return contaErrorModal(ct('codigoSistema'));
  let tcO = null, tcD = null;
  if(o.moneda !== d.moneda){
    const imp = contaEsSecundaria(o) ? impO / impD : impD / impO;
    if(contaEsSecundaria(o)) tcO = Math.round(imp * 1e6) / 1e6; else tcD = Math.round(imp * 1e6) / 1e6;
  } else if(contaEsSecundaria(o)){ tcO = tcD = contaTasaSugerida(fecha); }
  const tid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ Math.random() * 16 >> c / 4).toString(16));
  const base = { fecha, detalle: detalle || null, traspaso_id: tid, creado_por_email: CURRENT_USER.email };
  if(__conta.sqlNuevo) base.medio_pago = contaV('ct-medio') || null;
  const r = await sb.from('conta_movimientos').insert([
    Object.assign({}, base, { cuenta_id: o.id, codigo_id: c560.id, entrada: 0, salida: contaRedondea(impO), tipo_cambio: tcO }),
    Object.assign({}, base, { cuenta_id: d.id, codigo_id: c570.id, entrada: contaRedondea(impD), salida: 0, tipo_cambio: tcD })
  ]);
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  contaCerrarModal();
  await contaRecargar();
}

// ← 01-intranet.js
function contaPeriodoTexto(){ return __conta.mes ? `${__conta.anio}-${contaPad(__conta.mes)}` : String(__conta.anio); }

// ← 01-intranet.js
function contaBalanceTabla(b){
  const natural = (a, c) => String(a.codigo).localeCompare(String(c.codigo), undefined, { numeric: true });
  const cols = b.cuentas, filas = [];
  [['ingreso', ct('ingresos')], ['gasto', ct('gastos')], ['traspaso', ct('traspasos')]].forEach(([tipo, titulo]) => {
    const cods = __conta.codigos.filter(c => c.tipo === tipo && b.filas[c.id]).sort(natural);
    if(!cods.length) return;
    filas.push({ t: 'sec', texto: titulo });
    cods.forEach(co => {
      const f = b.filas[co.id];
      const celdas = cols.map(cu => { const x = f.cuentas[cu.id]; return x ? (tipo === 'gasto' ? x.sal - x.ent : x.ent - x.sal) : 0; });
      filas.push({ t: 'fila', codigo: co.codigo, concepto: co.concepto, celdas, total: tipo === 'gasto' ? f.totSal - f.totEnt : f.totEnt - f.totSal });
    });
  });
  filas.push({ t: 'sec', texto: ct('saldo') });
  [[ct('saldoAnterior'), b.saldoAnt, b.total.saldoAnt], [ct('ingresosNetos'), b.ingresos, b.total.ingresos], [ct('gastosNetos'), b.gastos, b.total.gastos], [ct('traspasosNetos'), b.traspasos, b.total.traspasos], [ct('saldoActual'), b.saldoFin, b.total.saldoFin]]
    .forEach(([txt, obj, tot]) => filas.push({ t: 'tot', codigo: '', concepto: txt, celdas: cols.map(cu => obj[cu.id] || 0), total: tot }));
  return filas;
}

// ← 01-intranet.js
function contaHtmlBalance(){
  const b = contaBalance(), cols = b.cuentas, prin = __conta.ajustes.moneda_principal;
  if(!cols.length) return `<div class="empty-note">${ct('sinCuentas')}</div>`;
  const tabla = contaBalanceTabla(b);
  const hayActividad = tabla.some(f => f.t === 'fila');
  const cab = `<tr><th>${ct('codigo')}</th><th>${ct('concepto')}</th>${cols.map(c => `<th>${escAttr(c.nombre)}<br>${escAttr(c.moneda)}</th>`).join('')}<th>${ct('total')}<br>${escAttr(prin)}</th></tr>`;
  const cuerpo = tabla.map(f => f.t === 'sec'
    ? `<tr class="sec"><td colspan="${cols.length + 3}">${escAttr(f.texto)}</td></tr>`
    : `<tr class="${f.t === 'tot' ? 'tot' : ''}"><td>${escAttr(f.codigo)}</td><td>${escAttr(f.concepto)}</td>${f.celdas.map((c, i) => `<td>${(f.t === 'tot' || c) ? contaFmt(c, cols[i].moneda) : ''}</td>`).join('')}<td>${(f.t === 'tot' || f.total) ? contaFmt(f.total, prin) : ''}</td></tr>`).join('');
  const avisos = b.avisos.length
    ? b.avisos.map(a => `<div class="panel-stat-row"><span>${a.nivel === 'aviso' ? '⚠️' : 'ℹ️'} ${escAttr(a.texto)}</span></div>`).join('')
    : `<div class="panel-stat-row"><span>✓ ${ct('todoBien')}</span></div>`;
  const ym = __conta.mes ? `${__conta.anio}-${contaPad(__conta.mes)}` : null;
  return `
    ${__conta.sqlNuevo ? contaHtmlCierre(ym) : ''}
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-bottom:6px;"><button class="link-btn" style="font-size:12px;" onclick="contaExportarBalance('xlsx')">⬇️ Excel</button><button class="link-btn" style="font-size:12px;" onclick="contaExportarBalance('pdf')">⬇️ PDF</button></div>
    ${hayActividad ? '' : `<div class="empty-note">${ct('sinActividad')}</div>`}
    <div style="overflow-x:auto;"><table class="conta-tabla"><thead>${cab}</thead><tbody>${cuerpo}</tbody></table></div>
    <p class="subtle" style="font-size:12px;">${ct('notaTotales')}</p>
    ${__conta.sqlNuevo ? contaHtmlPorMedio(b) : ''}
    <div class="panel-card" style="margin-top:10px;"><h3>${ct('comprobaciones')}</h3>${avisos}</div>`;
}

// ← 01-intranet.js
function contaExportarBalance(formato){
  const b = contaBalance(), cols = b.cuentas, aj = __conta.ajustes, prin = aj.moneda_principal;
  const tabla = contaBalanceTabla(b), num = formato === 'xlsx';
  const cabecera = [ct('codigo'), ct('concepto'), ...cols.map(c => `${c.nombre} (${c.moneda})`), `${ct('total')} (${prin})`];
  const filas = tabla.map(f => f.t === 'sec' ? [f.texto, '', ...cols.map(() => ''), ''] :
    [f.codigo, f.concepto, ...f.celdas.map((c, i) => num ? c / 100 : ((f.t === 'tot' || c) ? contaFmt(c, cols[i].moneda) : '')), num ? f.total / 100 : ((f.t === 'tot' || f.total) ? contaFmt(f.total, prin) : '')]);
  const titulo = `${aj.nombre_entidad} · ${ct('tabBalance')} ${contaPeriodoTexto()}`;
  const nombre = rutaSeguraArchivo(`Balance ${aj.nombre_entidad} ${contaPeriodoTexto()}`);
  if(!num) return descargarPDFTabla(titulo, cabecera, filas, nombre + '.pdf');
  const hojas = [{ nombre: ct('tabBalance'), cabecera, filas }];
  const pm = __conta.sqlNuevo ? contaPorMedioFilas(b) : [];
  if(pm.length) hojas.push({ nombre: ct('porMedio'), cabecera: [ct('medioPago'), `${ct('cobros')} (${prin})`, `${ct('pagos')} (${prin})`, `${ct('neto')} (${prin})`],
    filas: pm.map(x => [x.medio === 'sin' ? ct('sinIndicar') : ct('medio_' + x.medio), x.ent / 100, x.sal / 100, (x.ent - x.sal) / 100]) });
  contaDescargarLibro(hojas, nombre + '.xlsx');
}

// ← 01-intranet.js
function contaExportarDiario(formato){
  const cu = contaCuentaPorId(__conta.cuentaId); if(!cu) return;
  const aj = __conta.ajustes, d = contaDiario(cu), num = formato === 'xlsx', loc = LANG_I === 'ca' ? 'ca-ES' : 'es-ES';
  const cabecera = [ct('fecha'), ct('codigo'), ct('concepto'), ct('detalle'), ct('medioPago'), ct('referencia'), ct('entrada'), ct('salida'), ct('saldo'), ct('tipoCambio')];
  const fm = c => num ? c / 100 : contaFmt(c, cu.moneda);
  const filas = [['', '', ct('saldoAnterior'), '', '', '', '', '', fm(d.saldoAnt), '']].concat(d.filas.map(({ m, saldo }) => {
    const co = contaCodigoPorId(m.codigo_id);
    return [new Date(m.fecha + 'T00:00:00').toLocaleDateString(loc), co ? co.codigo : '', co ? co.concepto : '', m.detalle || '', m.medio_pago ? ct('medio_' + m.medio_pago) : '', m.referencia || '', contaCent(m.entrada) ? fm(contaCent(m.entrada)) : '', contaCent(m.salida) ? fm(contaCent(m.salida)) : '', fm(saldo), m.tipo_cambio ? Number(m.tipo_cambio) : ''];
  }));
  const titulo = `${aj.nombre_entidad} · ${cu.nombre} (${cu.moneda}) · ${ct('tabDiario')} ${contaPeriodoTexto()}`;
  const nombre = rutaSeguraArchivo(`Diario ${cu.nombre} ${contaPeriodoTexto()}`);
  if(num) descargarXLSX(cabecera, filas, nombre + '.xlsx', ct('tabDiario')); else descargarPDFTabla(titulo, cabecera, filas, nombre + '.pdf');
}

// ← 01-intranet.js
function contaHtmlCodigos(){
  const natural = (a, c) => String(a.codigo).localeCompare(String(c.codigo), undefined, { numeric: true });
  if(!__conta.codigos.length) return `<div class="empty-note">${LANG_I === 'ca' ? 'Encara no hi ha codis.' : 'Todavía no hay códigos.'}</div><button class="primary-btn" style="width:auto;" onclick="contaCargarPlanBasico()">${ct('planBasico')}</button> <button class="link-btn" onclick="contaAbrirCodigo()">➕ ${ct('nuevoCodigo')}</button>`;
  const usados = new Set(__conta.movs.map(m => m.codigo_id));
  const fila = c => `<div class="panel-stat-row" style="align-items:center;gap:8px;">
      <span style="min-width:0;${c.activo ? '' : 'opacity:.55;'}"><span class="chip" style="font-size:11px;">${escAttr(c.codigo)}</span> ${escAttr(c.concepto)}${c.grupo ? `<br><span class="subtle" style="font-size:11px;margin:0;">${escAttr(c.grupo)}</span>` : ''}${c.activo ? '' : ` <span class="subtle" style="margin:0;font-size:11px;">(${LANG_I === 'ca' ? 'inactiu' : 'inactivo'})</span>`}</span>
      <span style="white-space:nowrap;"><button class="link-btn" style="font-size:11.5px;" onclick="contaAbrirCodigo('${c.id}')">${ct('editar')}</button>
      ${c.es_sistema ? '' : `<button class="link-btn" style="font-size:11.5px;" onclick="contaActivarCodigo('${c.id}', ${c.activo ? 'false' : 'true'})">${c.activo ? ct('desactivar') : ct('activar')}</button><button class="link-btn" style="font-size:11.5px;color:var(--alert);" onclick="contaBorrarCodigo('${c.id}')">🗑</button>`}</span></div>`;
  return `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="contaAbrirCodigo()">➕ ${ct('nuevoCodigo')}</button></div>
    <div class="carpetas-lista">${[['ingreso', ct('ingresos'), '⬇️'], ['gasto', ct('gastos'), '⬆️'], ['traspaso', ct('traspasos'), '↔️']].map(([t, tit, ic]) => {
      const l = __conta.codigos.filter(c => c.tipo === t).sort(natural);
      return carpetaDesplegable({ clave: 'conta:cod:' + t, icono: ic, titulo: tit, cuenta: l.length, abierta: t !== 'traspaso', cuerpo: l.length ? l.map(fila).join('') : `<div class="empty-note">—</div>` });
    }).join('')}</div>
    <p class="subtle" style="font-size:12px;">${ct('codigoSistema')}</p>`;
}

// ← 01-intranet.js
function contaAbrirCodigo(id){
  const c = id ? __conta.codigos.find(x => x.id === id) : null, sis = !!(c && c.es_sistema), ca = LANG_I === 'ca';
  contaModal(`
    <h3 style="margin-top:0;">${c ? ct('editar') : ct('nuevoCodigo')}</h3>
    <div class="field"><label>${ct('codigo')} *</label><input type="text" id="cc-codigo" maxlength="20" value="${escAttr(c ? c.codigo : '')}"${sis ? ' disabled' : ''}></div>
    <div class="field"><label>${ct('concepto')} *</label><input type="text" id="cc-concepto" value="${escAttr(c ? c.concepto : '')}"></div>
    <div class="field"><label>${ct('tipo')}</label><select id="cc-tipo"${sis ? ' disabled' : ''}>
      ${sis ? `<option value="traspaso" selected>${ct('traspasos')}</option>` : `<option value="ingreso"${c && c.tipo === 'ingreso' ? ' selected' : ''}>${ca ? 'Ingrés' : 'Ingreso'}</option><option value="gasto"${c && c.tipo === 'gasto' ? ' selected' : ''}>${ca ? 'Despesa' : 'Gasto'}</option>`}</select></div>
    <div class="field"><label>${ct('grupo')}</label><input type="text" id="cc-grupo" value="${escAttr(c ? c.grupo || '' : '')}"></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarCodigo('${id || ''}')">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
}

// ← 01-intranet.js
async function contaGuardarCodigo(id){
  const c = id ? __conta.codigos.find(x => x.id === id) : null, sis = !!(c && c.es_sistema);
  const codigo = contaV('cc-codigo').trim(), concepto = contaV('cc-concepto').trim(), tipo = contaV('cc-tipo'), grupo = contaV('cc-grupo').trim();
  if((!sis && !codigo) || !concepto) return contaErrorModal(ct('faltaCodigo'));
  if(!sis && __conta.codigos.some(x => x.id !== id && String(x.codigo).trim().toLowerCase() === codigo.toLowerCase())) return contaErrorModal(ct('codigoRepetido'));
  const fila = sis ? { concepto, grupo: grupo || null } : { codigo, concepto, tipo, grupo: grupo || null };
  const r = id ? await sb.from('conta_codigos').update(fila).eq('id', id) : await sb.from('conta_codigos').insert(Object.assign(fila, { es_sistema: false }));
  if(r.error) return contaErrorModal(/codigo_unico|duplicate/i.test(r.error.message) ? ct('codigoRepetido') : ct('errorGuardar') + r.error.message);
  contaCerrarModal(); await contaRecargar();
}

// ← 01-intranet.js
async function contaActivarCodigo(id, activo){
  const r = await sb.from('conta_codigos').update({ activo }).eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
async function contaBorrarCodigo(id){
  const c = __conta.codigos.find(x => x.id === id); if(!c || c.es_sistema) return;
  if(__conta.movs.some(m => m.codigo_id === id)){ alert(ct('codigoUsado')); return; }
  if(!confirm(`${ct('borrar')}: ${c.codigo} · ${c.concepto}?`)) return;
  const r = await sb.from('conta_codigos').delete().eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaHtmlCuentas(){
  const usadas = new Set(__conta.movs.map(m => m.cuenta_id));
  const fila = c => {
    const aq = __conta.sqlNuevo ? contaUltimoArqueo(c.id) : null;
    const ultimo = aq ? `<br><span class="subtle" style="font-size:11px;margin:0;">${ct('ultimaComprobacion')}: ${escAttr(aq.fecha)} · ${contaCent(aq.diferencia) === 0 ? '✓ ' + ct('cuadra') : '⚠️ ' + ct('diferencia') + ' ' + contaFmt(contaCent(aq.diferencia), c.moneda)}</span>` : '';
    return `<div class="panel-stat-row" style="align-items:center;gap:8px;">
      <span style="${c.activo ? '' : 'opacity:.55;'}"><strong>${escAttr(c.nombre)}</strong> <span class="chip" style="font-size:11px;">${contaTipoCuentaTxt(c.tipo)} · ${escAttr(c.moneda)}</span><br><span class="subtle" style="font-size:11.5px;margin:0;">${ct('saldoInicial')}: ${contaFmt(contaCent(c.saldo_inicial), c.moneda)}${c.activo ? '' : ' · ' + ct('desactivado')}</span>${ultimo}</span>
      <span style="white-space:nowrap;text-align:right;">${__conta.sqlNuevo && c.activo ? `<button class="link-btn" style="font-size:11.5px;" onclick="contaAbrirArqueo('${c.id}')">${c.tipo === 'caja' ? ct('arqueo') : ct('conciliar')}</button>` : ''}${aq ? `<button class="link-btn" style="font-size:11.5px;" onclick="contaVerArqueos('${c.id}')">${ct('historial')}</button>` : ''}<br><button class="link-btn" style="font-size:11.5px;" onclick="contaAbrirCuenta('${c.id}')">${ct('editar')}</button><button class="link-btn" style="font-size:11.5px;" onclick="contaActivarCuenta('${c.id}', ${c.activo ? 'false' : 'true'})">${c.activo ? ct('desactivar') : ct('activar')}</button>${usadas.has(c.id) ? '' : `<button class="link-btn" style="font-size:11.5px;color:var(--alert);" onclick="contaBorrarCuenta('${c.id}')">🗑</button>`}</span></div>`;
  };
  return `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="contaAbrirCuenta()">➕ ${ct('nuevaCuenta')}</button></div>
    <div class="panel-card">${__conta.cuentas.length ? __conta.cuentas.map(fila).join('') : `<div class="empty-note">${ct('sinCuentas')}</div>`}</div>
    <p class="subtle" style="font-size:12px;">💳 ${LANG_I === 'ca' ? 'La targeta de dèbit es paga amb el compte del banc. La de crèdit és un compte a part: les compres la deixen en negatiu i es liquida amb un traspàs des del banc.' : 'La tarjeta de débito se paga con la cuenta del banco. La de crédito es una cuenta aparte: las compras la dejan en negativo y se liquida con un traspaso desde el banco.'}</p>`;
}

// ← 01-intranet.js
function contaAbrirCuenta(id){
  const c = id ? contaCuentaPorId(id) : null, aj = __conta.ajustes;
  const monedas = [aj.moneda_principal].concat(aj.moneda_secundaria ? [aj.moneda_secundaria] : []);
  const conMovs = !!(c && __conta.movs.some(m => m.cuenta_id === c.id));
  const saldoBloqueado = !!(c && __conta.sqlNuevo && __conta.cierres.length);
  contaModal(`
    <h3 style="margin-top:0;">${c ? ct('editar') : ct('nuevaCuenta')}</h3>
    <div class="field"><label>${ct('nombre')} *</label><input type="text" id="cu-nombre" value="${escAttr(c ? c.nombre : '')}"></div>
    <div class="field"><label>${ct('tipo')}</label><select id="cu-tipo">${['caja', 'banco', 'tarjeta', 'monedero'].map(t => `<option value="${t}"${(c ? c.tipo : 'banco') === t ? ' selected' : ''}>${contaTipoCuentaTxt(t)}</option>`).join('')}</select></div>
    <div class="field"><label>${ct('moneda')}</label><select id="cu-moneda"${conMovs ? ' disabled' : ''}>${monedas.map(m => `<option value="${m}"${c && c.moneda === m ? ' selected' : ''}>${m}</option>`).join('')}</select></div>
    <div class="field"><label>${ct('saldoInicial')}</label><input type="text" inputmode="decimal" id="cu-saldo" value="${c ? escAttr(String(Number(c.saldo_inicial))) : '0'}"${saldoBloqueado ? ' disabled' : ''}>${saldoBloqueado ? `<div class="subtle" style="font-size:12px;">${ct('saldoInicialBloqueado')}</div>` : ''}</div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarCuenta('${id || ''}')">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
}

// ← 01-intranet.js
async function contaGuardarCuenta(id){
  const nombre = contaV('cu-nombre').trim(), tipo = contaV('cu-tipo'), saldo = contaNum(contaV('cu-saldo'));
  if(!nombre) return contaErrorModal(ct('faltaNombre'));
  if(saldo == null) return contaErrorModal(ct('avisoImporte'));
  const c = id ? contaCuentaPorId(id) : null;
  const fila = { nombre, tipo };
  if(!(c && __conta.sqlNuevo && __conta.cierres.length)) fila.saldo_inicial = contaRedondea(saldo);
  if(!c || !__conta.movs.some(m => m.cuenta_id === c.id)) fila.moneda = contaV('cu-moneda') || __conta.ajustes.moneda_principal;
  const r = id ? await sb.from('conta_cuentas').update(fila).eq('id', id) : await sb.from('conta_cuentas').insert(Object.assign(fila, { orden: __conta.cuentas.length + 1 }));
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  contaCerrarModal(); await contaRecargar();
}

// ← 01-intranet.js
async function contaActivarCuenta(id, activo){
  const r = await sb.from('conta_cuentas').update({ activo }).eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
async function contaBorrarCuenta(id){
  const c = contaCuentaPorId(id); if(!c) return;
  if(__conta.movs.some(m => m.cuenta_id === id)){ alert(ct('cuentaUsada')); return; }
  if(!confirm(`${ct('borrar')}: ${c.nombre}?`)) return;
  const r = await sb.from('conta_cuentas').delete().eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaHtmlAjustes(){
  const aj = __conta.ajustes, ca = LANG_I === 'ca';
  const hayMovs = __conta.movs.length > 0;
  const m2EnUso = !!(aj.moneda_secundaria && __conta.cuentas.some(c => c.moneda === aj.moneda_secundaria));
  const tipos = __conta.tipos.slice().sort((a, b) => b.periodo.localeCompare(a.periodo));
  const bloqueTipos = aj.moneda_secundaria ? `
    <h3 style="margin-top:18px;">${ct('cambiosPorMes')}</h3>
    <p class="subtle" style="font-size:12.5px;">1 ${escAttr(aj.moneda_principal)} = X ${escAttr(aj.moneda_secundaria)}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px;">
      <div class="field" style="margin:0;"><label>${ct('mesLbl')}</label><input type="month" id="ca-mes" value="${new Date().toISOString().slice(0, 7)}"></div>
      <div class="field" style="margin:0;"><label>${ct('tasa')}</label><input type="text" inputmode="decimal" id="ca-tasa" placeholder="655,957" style="max-width:130px;"></div>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="contaGuardarTipoMes()">${ct('añadirTipo')}</button></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    ${tipos.length ? tipos.map(t => `<div class="panel-stat-row" style="align-items:center;"><span>${escAttr(t.periodo)}${contaMesCerrado(t.periodo + '-01') ? ' 🔒' : ''}</span><span style="display:flex;gap:10px;align-items:center;"><strong>${escAttr(String(Number(t.tasa)))}</strong><button class="link-btn" style="font-size:11.5px;color:var(--alert);" onclick="contaBorrarTipoMes('${t.id}')">✕</button></span></div>`).join('') : `<div class="empty-note">${ct('sinTipos')}</div>`}` : '';
  const bloqueCierres = __conta.sqlNuevo ? `
    <h3 style="margin-top:18px;">🔒 ${ct('mesesCerrados')}</h3>
    ${__conta.cierres.length ? __conta.cierres.slice().sort((a, b) => b.periodo.localeCompare(a.periodo)).map(c => `<div class="panel-stat-row" style="align-items:center;"><span>${contaMayus(contaNombreMes(+c.periodo.slice(5)))} ${c.periodo.slice(0, 4)}</span><button class="link-btn" style="font-size:11.5px;" onclick="contaReabrirMes('${c.periodo}')">${ct('reabrirMes')}</button></div>`).join('') : `<div class="empty-note">${ct('ningunMesCerrado')}</div>`}` : '';
  const ayuda = ca
    ? ['Cada moviment va amb un <strong>codi</strong> (ingrés o despesa) i un <strong>mitjà de pagament</strong>. Tu crees els teus codis a la pestanya Codis.', 'L\'<strong>efectiu</strong> mou una caixa. <strong>Targeta, transferència, Bizum i domiciliació</strong> mouen un compte de banc (o de targeta o moneder).', 'La <strong>targeta de crèdit</strong> és un compte a part que queda en negatiu fins que es liquida amb un traspàs des del banc.', 'Els <strong>traspassos</strong> mouen diners entre comptes i no compten com a ingrés ni com a despesa.', 'El <strong>saldo anterior</strong> d\'un any es calcula sol amb tot el que hi ha abans.', 'Una <strong>devolució</strong> es registra com una entrada en un codi de despesa (o una sortida en un d\'ingrés) i resta del total d\'aquest codi.', 'Amb l\'<strong>arqueig</strong> (caixa) o la <strong>conciliació</strong> (banc) comproves que el saldo real quadra amb el dels llibres.', 'En <strong>tancar un mes</strong> ningú pot canviar-ne els moviments fins que es reobri.', 'Només l\'administració veu aquesta secció.']
    : ['Cada movimiento lleva un <strong>código</strong> (ingreso o gasto) y un <strong>medio de pago</strong>. Tú creas tus códigos en la pestaña Códigos.', 'El <strong>efectivo</strong> mueve una caja. <strong>Tarjeta, transferencia, Bizum y domiciliación</strong> mueven una cuenta de banco (o de tarjeta o monedero).', 'La <strong>tarjeta de crédito</strong> es una cuenta aparte que queda en negativo hasta que se liquida con un traspaso desde el banco.', 'Los <strong>traspasos</strong> mueven dinero entre cuentas y no cuentan como ingreso ni como gasto.', 'El <strong>saldo anterior</strong> de un año se calcula solo con todo lo que hay antes.', 'Una <strong>devolución</strong> se registra como una entrada en un código de gasto (o una salida en uno de ingreso) y resta del total de ese código.', 'Con el <strong>arqueo</strong> (caja) o la <strong>conciliación</strong> (banco) compruebas que el saldo real cuadra con el de los libros.', 'Al <strong>cerrar un mes</strong> nadie puede cambiar sus movimientos hasta que se reabra.', 'Solo la administración ve esta sección.'];
  return `<div class="panel-card">
    <div class="field"><label>${ct('nombreEntidad')}</label><input type="text" id="ca-nombre" value="${escAttr(aj.nombre_entidad)}"></div>
    <div class="field"><label>${ct('monedaPrincipal')}</label><input type="text" id="ca-moneda" maxlength="3" value="${escAttr(aj.moneda_principal)}" style="text-transform:uppercase;"${hayMovs ? ' disabled' : ''}>${hayMovs ? `<div class="subtle" style="font-size:12px;">${ct('monedaBloqueada')}</div>` : ''}</div>
    <div class="field"><label>${ct('monedaSecundaria')}</label><input type="text" id="ca-moneda2" maxlength="3" value="${escAttr(aj.moneda_secundaria || '')}" style="text-transform:uppercase;"${m2EnUso ? ' disabled' : ''}></div>
    <div class="field"><label>${ct('tipoCambioDef')}</label><input type="text" inputmode="decimal" id="ca-cambio" value="${aj.tipo_cambio_defecto != null ? escAttr(String(Number(aj.tipo_cambio_defecto))) : ''}" placeholder="655,957"><div class="subtle" style="font-size:12px;">${ct('ayudaCambio')}</div></div>
    <button class="primary-btn" onclick="contaGuardarAjustes()">${ct('guardar')}</button>
    ${bloqueTipos}
    ${bloqueCierres}
    <div id="conta-aviso-ajustes" class="subtle" style="font-weight:700;"></div></div>
    <div class="carpetas-lista" style="margin-top:12px;">${carpetaDesplegable({ clave: 'conta:ayuda', icono: 'ℹ️', titulo: ct('ayudaTitulo'), cuerpo: `<ul style="margin:8px 0 0 18px;padding:0;font-size:13px;">${ayuda.map(x => `<li style="margin-bottom:4px;">${x}</li>`).join('')}</ul>` })}</div>`;
}

// ← 01-intranet.js
async function contaGuardarAjustes(){
  const aj = __conta.ajustes, hayMovs = __conta.movs.length > 0;
  const nombre = contaV('ca-nombre').trim() || 'Logos';
  const m1 = hayMovs ? aj.moneda_principal : (contaV('ca-moneda').trim().toUpperCase() || aj.moneda_principal);
  const m2enUso = !!(aj.moneda_secundaria && __conta.cuentas.some(c => c.moneda === aj.moneda_secundaria));
  const m2 = m2enUso ? aj.moneda_secundaria : contaV('ca-moneda2').trim().toUpperCase();
  const tc = contaNum(contaV('ca-cambio'), true);
  const aviso = document.getElementById('conta-aviso-ajustes');
  const falla = txt => { if(aviso){ aviso.textContent = txt; aviso.style.color = 'var(--alert)'; } else alert(txt); };
  if(!/^[A-Z]{3}$/.test(m1) || (m2 && !/^[A-Z]{3}$/.test(m2)) || m2 === m1) return falla(LANG_I === 'ca' ? 'Les monedes són codis de 3 lletres (EUR, XAF…) i han de ser diferents.' : 'Las monedas son códigos de 3 letras (EUR, XAF…) y deben ser distintas.');
  if(m2 && tc != null && !(tc > 0)) return falla(ct('avisoCambio'));
  let r = await sb.from('conta_ajustes').upsert({ id: 1, nombre_entidad: nombre, moneda_principal: m1, moneda_secundaria: m2 || null, tipo_cambio_defecto: m2 ? tc : null, actualizado_en: new Date().toISOString() }, { onConflict: 'id' });
  if(r.error) return falla(ct('errorGuardar') + r.error.message);
  if(m1 !== aj.moneda_principal){ r = await sb.from('conta_cuentas').update({ moneda: m1 }).eq('moneda', aj.moneda_principal); if(r.error) return falla(ct('errorGuardar') + r.error.message); }
  await contaRecargar();
  const a2 = document.getElementById('conta-aviso-ajustes'); if(a2){ a2.textContent = '✓ ' + ct('ajustesGuardados'); a2.style.color = 'var(--good)'; }
}

// ← 01-intranet.js
async function contaGuardarTipoMes(){
  const periodo = contaV('ca-mes'), tasa = contaNum(contaV('ca-tasa'), true);
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) return contaErrorModal(ct('avisoFecha'));
  if(!(tasa > 0)) return contaErrorModal(ct('avisoCambio'));
  if(contaMesCerrado(periodo + '-01')) return contaErrorModal(ct('mesCerrado'));
  const r = await sb.from('conta_tipos_cambio').upsert({ periodo, tasa }, { onConflict: 'periodo' });
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  await contaRecargar();
}

// ← 01-intranet.js
async function contaBorrarTipoMes(id){
  const t = __conta.tipos.find(x => x.id === id);
  if(t && contaMesCerrado(t.periodo + '-01')){ alert(ct('mesCerrado')); return; }
  const r = await sb.from('conta_tipos_cambio').delete().eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaSaldoEnCent(cuenta, fechaIso){
  let s = contaCent(cuenta.saldo_inicial);
  __conta.movs.forEach(m => { if(m.cuenta_id === cuenta.id && String(m.fecha) <= fechaIso) s += contaCent(m.entrada) - contaCent(m.salida); });
  return s;
}

// ← 01-intranet.js
function contaUltimoArqueo(cuentaId, hastaFecha){
  return __conta.arqueos.filter(a => a.cuenta_id === cuentaId && (!hastaFecha || String(a.fecha) <= hastaFecha))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || String(b.creado_en || '').localeCompare(String(a.creado_en || '')))[0];
}

// ← 01-intranet.js
function contaRellenarCuentasMov(seleccion){
  const sel = document.getElementById('cm-cuenta'); if(!sel) return;
  const medioEl = document.getElementById('cm-medio'), medio = medioEl ? medioEl.value : '';
  const l = __conta.cuentas.filter(c => (c.activo || c.id === seleccion) && contaMedioCompatible(medio, c));
  if(!l.length){ sel.innerHTML = '<option value="">—</option>'; contaErrorModal(ct('sinCuentaMedio')); return; }
  contaErrorModal('');
  const actual = l.some(c => c.id === seleccion) ? seleccion : l[0].id;
  sel.innerHTML = l.map(c => `<option value="${c.id}"${c.id === actual ? ' selected' : ''}>${escAttr(c.nombre)} (${c.moneda})</option>`).join('');
}

// ← 01-intranet.js
function contaCambioMedioMov(){
  contaRellenarCuentasMov(contaV('cm-cuenta')); contaCambioMov(true);
}

// ← 01-intranet.js
function contaPorMedioFilas(b){
  return CONTA_MEDIOS.concat(['sin']).filter(k => b.porMedio[k]).map(k => ({ medio: k, ent: b.porMedio[k].ent, sal: b.porMedio[k].sal }));
}

// ← 01-intranet.js
function contaHtmlPorMedio(b){
  const f = contaPorMedioFilas(b), prin = __conta.ajustes.moneda_principal;
  if(!f.length) return '';
  const te = f.reduce((s, x) => s + x.ent, 0), ts = f.reduce((s, x) => s + x.sal, 0);
  return `<div class="panel-card" style="margin-top:10px;"><h3>${ct('porMedio')} (${escAttr(prin)})</h3>
    <div style="overflow-x:auto;"><table class="conta-tabla simple"><thead><tr><th>${ct('medioPago')}</th><th>${ct('cobros')}</th><th>${ct('pagos')}</th><th>${ct('neto')}</th></tr></thead><tbody>
    ${f.map(x => `<tr><td>${contaMedioTxt(x.medio === 'sin' ? '' : x.medio)}</td><td>${contaFmt(x.ent, prin)}</td><td>${contaFmt(x.sal, prin)}</td><td>${contaFmt(x.ent - x.sal, prin)}</td></tr>`).join('')}
    <tr class="tot"><td>${ct('total')}</td><td>${contaFmt(te, prin)}</td><td>${contaFmt(ts, prin)}</td><td>${contaFmt(te - ts, prin)}</td></tr></tbody></table></div>
    <p class="subtle" style="font-size:12px;margin:6px 0 0;">${ct('traspasosNoIncluidos')}</p></div>`;
}

// ← 01-intranet.js
function contaHtmlCierre(ym){
  const loc = LANG_I === 'ca' ? 'ca-ES' : 'es-ES';
  if(!ym){
    const cs = __conta.cierres.filter(c => c.periodo.startsWith(String(__conta.anio)));
    return `<div class="info-box" style="margin-bottom:10px;">🔒 ${ct('eligeMes')}${cs.length ? ` · ${ct('mesesCerrados')}: ${cs.map(c => contaMayus(contaNombreMes(+c.periodo.slice(5)))).join(', ')}` : ''}</div>`;
  }
  const c = __conta.cierres.find(x => x.periodo === ym);
  if(c) return `<div class="info-box" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><span>🔒 ${ct('mesCerradoTxt')} · ${new Date(c.cerrado_en).toLocaleDateString(loc)}${c.cerrado_por_email ? ' · ' + escAttr(nombreTecnico(c.cerrado_por_email)) : ''}</span><button class="link-btn" onclick="contaReabrirMes('${ym}')">${ct('reabrirMes')}</button></div>`;
  return `<div style="margin-bottom:10px;"><button class="link-btn" style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;" onclick="contaCerrarMes('${ym}')">🔒 ${ct('cerrarMes')}</button></div>`;
}

// ← 01-intranet.js
function contaProblemasMes(ym){
  const movs = __conta.movs.filter(m => String(m.fecha).slice(0, 7) === ym);
  let sinTasa = 0;
  movs.forEach(m => { if(contaTasa(m, contaCuentaPorId(m.cuenta_id)) == null) sinTasa++; });
  const partes = {}; __conta.movs.forEach(m => { if(m.traspaso_id) partes[m.traspaso_id] = (partes[m.traspaso_id] || 0) + 1; });
  const incompletos = new Set(movs.filter(m => m.traspaso_id && partes[m.traspaso_id] !== 2).map(m => m.traspaso_id)).size;
  return { sinTasa, incompletos };
}

// ← 01-intranet.js
async function contaCerrarMes(ym){
  const p = contaProblemasMes(ym), bloqueos = [];
  if(p.sinTasa) bloqueos.push(`${p.sinTasa} ${ct('sinTasaAviso')}`);
  if(p.incompletos) bloqueos.push(`${p.incompletos} ${ct('traspasoIncompleto')}`);
  if(bloqueos.length){ alert(ct('cierreBloqueado') + '\n· ' + bloqueos.join('\n· ')); return; }
  const fin = `${ym}-${contaPad(new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate())}`;
  const lineas = [], avisos = [];
  __conta.cuentas.filter(c => c.activo).forEach(c => {
    const s = contaSaldoEnCent(c, fin);
    lineas.push(`${c.nombre}: ${contaFmt(s, c.moneda)}`);
    if(s < 0 && c.tipo !== 'tarjeta') avisos.push(`⚠ ${c.nombre}: ${ct('saldoNegativo')}`);
    const aq = contaUltimoArqueo(c.id, fin);
    if(aq && contaCent(aq.diferencia) !== 0) avisos.push(`⚠ ${c.nombre}: ${ct('descuadre')} (${aq.fecha})`);
  });
  if(!confirm(`${ct('cerrarMes')}: ${contaMayus(contaNombreMes(+ym.slice(5)))} ${ym.slice(0, 4)}\n\n${lineas.join('\n')}${avisos.length ? '\n\n' + avisos.join('\n') : ''}\n\n${ct('confirmarCierre')}`)) return;
  const r = await sb.from('conta_cierres').insert({ periodo: ym, cerrado_por_email: CURRENT_USER.email });
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
async function contaReabrirMes(ym){
  if(!confirm(ct('confirmarReabrir'))) return;
  const r = await sb.from('conta_cierres').delete().eq('periodo', ym);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaDescargarLibro(hojas, nombre){
  const libro = XLSX.utils.book_new();
  hojas.forEach(h => XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([h.cabecera, ...h.filas]), String(h.nombre).slice(0, 31)));
  const buf = XLSX.write(libro, { bookType: 'xlsx', type: 'array' });
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
}

// ← 01-intranet.js
function contaAbrirArqueo(cuentaId){
  const cu = contaCuentaPorId(cuentaId); if(!cu) return;
  const desglose = cu.moneda === 'EUR' && cu.tipo === 'caja';
  window.__arqueoCuenta = cuentaId;
  contaModal(`
    <h3 style="margin-top:0;">${cu.tipo === 'caja' ? ct('arqueoTitulo') : ct('conciliacionTitulo')} · ${escAttr(cu.nombre)}</h3>
    <div class="field"><label>${ct('fecha')}</label><input type="date" id="aq-fecha" value="${isoLocal()}" onchange="contaCambioArqueo()"></div>
    ${desglose
      ? `<div class="field"><label>${ct('desgloseTxt')}</label><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:6px;">${CONTA_DENOM_EUR.map((d, i) => `<label style="font-size:12px;">${contaFmt(d, 'EUR')}<input type="text" inputmode="numeric" id="aq-d-${i}" oninput="contaCambioArqueo()" style="width:100%;"></label>`).join('')}</div></div>`
      : `<div class="field"><label>${cu.tipo === 'caja' ? ct('totalContado') : ct('segunExtracto')}</label><input type="text" inputmode="decimal" id="aq-total" oninput="contaCambioArqueo()"></div>`}
    <div class="panel-stat-row"><span>${ct('totalContado')}</span><strong id="aq-contado">—</strong></div>
    <div class="panel-stat-row"><span>${ct('saldoLibros')}</span><strong id="aq-libros">—</strong></div>
    <div class="panel-stat-row"><span>${ct('diferencia')}</span><strong id="aq-dif">—</strong></div>
    <div class="field" style="margin-top:8px;"><label>${ct('nota')}</label><input type="text" id="aq-nota"></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarArqueo()">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
  contaCambioArqueo();
}

// ← 01-intranet.js
function contaContadoArqueoCent(){
  if(document.getElementById('aq-total')){ const v = contaNum(contaV('aq-total')); return v == null ? null : contaCent(v); }
  let tot = 0, hay = false;
  CONTA_DENOM_EUR.forEach((d, i) => { const n = parseInt(contaV('aq-d-' + i) || '0', 10); if(n > 0){ tot += n * d; hay = true; } else if(contaV('aq-d-' + i).trim() === '0') hay = true; });
  return hay ? tot : null;
}

// ← 01-intranet.js
function contaCambioArqueo(){
  const cu = contaCuentaPorId(window.__arqueoCuenta); if(!cu) return;
  const libros = contaSaldoEnCent(cu, contaV('aq-fecha') || isoLocal());
  const contado = contaContadoArqueoCent();
  document.getElementById('aq-libros').textContent = contaFmt(libros, cu.moneda);
  document.getElementById('aq-contado').textContent = contado == null ? '—' : contaFmt(contado, cu.moneda);
  const dif = document.getElementById('aq-dif');
  if(contado == null){ dif.textContent = '—'; dif.style.color = ''; return; }
  const d = contado - libros;
  dif.textContent = d === 0 ? `✓ ${ct('cuadra')}` : contaFmt(d, cu.moneda);
  dif.style.color = d === 0 ? 'var(--good)' : 'var(--alert)';
}

// ← 01-intranet.js
async function contaGuardarArqueo(){
  const cu = contaCuentaPorId(window.__arqueoCuenta); if(!cu) return;
  const fecha = contaV('aq-fecha'), contado = contaContadoArqueoCent();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(new Date(fecha).getTime())) return contaErrorModal(ct('avisoFecha'));
  if(contado == null) return contaErrorModal(ct('avisoImporte'));
  const libros = contaSaldoEnCent(cu, fecha);
  const fila = { cuenta_id: cu.id, fecha, contado: contado / 100, saldo_libros: libros / 100, diferencia: (contado - libros) / 100, nota: contaV('aq-nota').trim() || null, creado_por_email: CURRENT_USER.email };
  if(!document.getElementById('aq-total')){
    const d = {}; CONTA_DENOM_EUR.forEach((v, i) => { const n = parseInt(contaV('aq-d-' + i) || '0', 10); if(n > 0) d[String(v / 100)] = n; });
    fila.desglose = d;
  }
  const r = await sb.from('conta_arqueos').insert(fila);
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  contaCerrarModal(); await contaRecargar();
}

// ← 01-intranet.js
function contaVerArqueos(cuentaId){
  const cu = contaCuentaPorId(cuentaId); if(!cu) return;
  const l = __conta.arqueos.filter(a => a.cuenta_id === cuentaId).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 30);
  contaModal(`<h3 style="margin-top:0;">${ct('historial')} · ${escAttr(cu.nombre)}</h3>
    ${l.length ? l.map(a => `<div class="panel-stat-row" style="align-items:flex-start;"><span><strong>${escAttr(a.fecha)}</strong><br><span class="subtle" style="font-size:11.5px;margin:0;">${ct('totalContado')} ${contaFmt(contaCent(a.contado), cu.moneda)} · ${ct('saldoLibros')} ${contaFmt(contaCent(a.saldo_libros), cu.moneda)}${a.nota ? ' · ' + escAttr(a.nota) : ''}</span></span><strong class="${contaCent(a.diferencia) === 0 ? 'conta-pos' : 'conta-neg'}">${contaCent(a.diferencia) === 0 ? '✓ ' + ct('cuadra') : contaFmt(contaCent(a.diferencia), cu.moneda)}</strong></div>`).join('') : `<div class="empty-note">${ct('sinArqueos')}</div>`}
    <button class="link-btn" style="display:block;margin:12px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
}

// ← 01-intranet.js
const CONTA_DENOM_EUR = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

// ← 01-intranet.js
function contaPeriodosCuota(q, anio){
  const paso = CONTA_PASO[q.periodicidad] || 1, d = String(q.desde).slice(0, 7).split('-').map(Number), res = [];
  const hasta = q.hasta ? String(q.hasta).slice(0, 7) : null;
  for(let k = 0; k < 3000; k++){
    const total = d[0] * 12 + (d[1] - 1) + k * paso, y = Math.floor(total / 12), m = total % 12 + 1;
    if(y > anio) break;
    const ym = `${y}-${contaPad(m)}`;
    if(y === anio && (!hasta || ym <= hasta)) res.push(ym);
  }
  return res;
}

// ← 01-intranet.js
function contaEstadoCuota(q, ym){
  return contaPagoDe(q, ym) ? 'cobrada' : (ym <= new Date().toISOString().slice(0, 7) ? 'pendiente' : 'futura');
}

// ← 01-intranet.js
function contaCuotaPrincipal(q, ym){
  const aj = __conta.ajustes;
  if(q.moneda === aj.moneda_principal) return contaCent(q.importe);
  const t = contaTasaSugerida(ym + '-01');
  return t ? Math.round(contaCent(q.importe) / t) : null;
}

// ← 01-intranet.js
function contaResumenCuotas(){
  const r = { previsto: 0, cobrado: 0, pendiente: 0, lista: [], sinTasa: 0 };
  __conta.cuotistas.filter(q => q.activo).forEach(q => {
    contaPeriodosCuota(q, __conta.anio).forEach(ym => {
      const est = contaEstadoCuota(q, ym);
      if(est === 'futura') return;
      const imp = contaCuotaPrincipal(q, ym);
      if(imp == null){ r.sinTasa++; return; }
      r.previsto += imp;
      if(est === 'cobrada'){
        const p = contaPagoDe(q, ym), m = __conta.movs.find(x => x.id === p.movimiento_id), cu = m && contaCuentaPorId(m.cuenta_id);
        const cob = m && cu ? contaAPrincipal(contaCent(m.entrada), m, cu) : null;
        r.cobrado += cob == null ? imp : cob;
      } else { r.pendiente += imp; r.lista.push({ q, ym, imp }); }
    });
  });
  r.lista.sort((a, b) => a.ym.localeCompare(b.ym) || a.q.nombre.localeCompare(b.q.nombre));
  return r;
}

// ← 01-intranet.js
function contaHtmlCuotas(){
  const aj = __conta.ajustes, prin = aj.moneda_principal, loc = LANG_I === 'ca' ? 'ca-ES' : 'es-ES';
  const todos = __conta.cuotistas.slice().sort((a, b) => a.nombre.localeCompare(b.nombre));
  const act = todos.filter(q => q.activo);
  const res = contaResumenCuotas();
  const tile = (t, v, extra) => `<div style="flex:1;min-width:130px;background:var(--bg);border-radius:10px;padding:8px 10px;"><div class="subtle" style="margin:0;font-size:11px;">${t}</div><div style="font-weight:800;${extra || ''}">${contaFmt(v, prin)}</div></div>`;
  const mesCab = Array.from({ length: 12 }, (_, i) => `<th>${contaMayus(contaNombreMes(i + 1)).slice(0, 3)}</th>`).join('');
  const celda = (q, ym, periodos) => {
    if(!periodos.includes(ym)) return '<td style="color:var(--ink-soft);">·</td>';
    const est = contaEstadoCuota(q, ym);
    if(est === 'cobrada') return `<td><button class="link-btn" style="font-size:15px;color:var(--good);" title="${escAttr(ct('cobrada'))}" onclick="contaVerCobro('${q.id}','${ym}')">✓</button></td>`;
    return `<td><button class="link-btn" style="font-size:15px;${est === 'pendiente' ? '' : 'opacity:.45;'}" title="${escAttr(est === 'pendiente' ? ct('pendienteTxt') : ct('cobrar'))}" onclick="contaAbrirCobro('${q.id}','${ym}')">${est === 'pendiente' ? '⏳' : '○'}</button></td>`;
  };
  const filas = act.map(q => { const per = contaPeriodosCuota(q, __conta.anio); return `<tr><td>${escAttr(q.nombre)}<br><span class="subtle" style="font-size:11px;margin:0;">${contaFmt(contaCent(q.importe), q.moneda)} · ${ct(q.periodicidad)}</span></td>${Array.from({ length: 12 }, (_, i) => celda(q, `${__conta.anio}-${contaPad(i + 1)}`, per)).join('')}</tr>`; }).join('');
  const pendientes = res.lista.length ? res.lista.map(x => `<div class="panel-stat-row" style="align-items:center;"><span><strong>${escAttr(x.q.nombre)}</strong> · ${contaMayus(contaNombreMes(+x.ym.slice(5)))} ${x.ym.slice(0, 4)}<br><span class="subtle" style="font-size:11.5px;margin:0;">${contaFmt(contaCent(x.q.importe), x.q.moneda)}</span></span><button class="primary-btn" style="width:auto;margin:0;padding:6px 12px;font-size:12.5px;" onclick="contaAbrirCobro('${x.q.id}','${x.ym}')">${ct('cobrar')}</button></div>`).join('') : `<div class="empty-note">${ct('nada')}</div>`;
  const lista = todos.map(q => `<div class="panel-stat-row" style="align-items:center;gap:8px;"><span style="${q.activo ? '' : 'opacity:.55;'}"><strong>${escAttr(q.nombre)}</strong> <span class="chip" style="font-size:11px;">${contaFmt(contaCent(q.importe), q.moneda)} · ${ct(q.periodicidad)}</span>${q.activo ? '' : ` <span class="subtle" style="margin:0;font-size:11px;">(${ct('desactivado')})</span>`}</span><span style="white-space:nowrap;"><button class="link-btn" style="font-size:11.5px;" onclick="contaAbrirCuotista('${q.id}')">${ct('editar')}</button><button class="link-btn" style="font-size:11.5px;" onclick="contaActivarCuotista('${q.id}', ${q.activo ? 'false' : 'true'})">${q.activo ? ct('desactivar') : ct('activar')}</button><button class="link-btn" style="font-size:11.5px;color:var(--alert);" onclick="contaBorrarCuotista('${q.id}')">🗑</button></span></div>`).join('');
  return `
    <div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button class="primary-btn" style="width:auto;margin:0;" onclick="contaAbrirCuotista()">➕ ${ct('nuevoCuotista')}</button></div>
    ${act.length ? `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">${tile(ct('previstoTot'), res.previsto)}${tile(ct('cobradoTot'), res.cobrado, 'color:var(--good);')}${tile(ct('pendienteTot'), res.pendiente, res.pendiente ? 'color:var(--alert);' : '')}</div>
    ${res.sinTasa ? `<div class="info-box info-box-gold" style="margin-bottom:10px;">⚠️ ${res.sinTasa} ${ct('sinTasaAviso')}</div>` : ''}
    <div style="overflow-x:auto;"><table class="conta-tabla cuotas"><thead><tr><th>${ct('nombre')}</th>${mesCab}</tr></thead><tbody>${filas}</tbody></table></div>
    <div class="carpetas-lista" style="margin-top:12px;">${carpetaDesplegable({ clave: 'conta:cuotas:pend', icono: '⏳', titulo: ct('pendientesDeCobro'), cuenta: res.lista.length, abierta: res.lista.length > 0 && res.lista.length <= 8, cuerpo: pendientes })}</div>` : `<div class="empty-note">${ct('sinCuotistas')}</div>`}
    ${todos.length ? `<div class="carpetas-lista" style="margin-top:12px;">${carpetaDesplegable({ clave: 'conta:cuotas:lista', icono: '👥', titulo: ct('cuotistas'), cuenta: todos.length, cuerpo: lista })}</div>` : ''}`;
}

// ← 01-intranet.js
function contaAbrirCuotista(id){
  const q = id ? __conta.cuotistas.find(x => x.id === id) : null, aj = __conta.ajustes;
  const monedas = [aj.moneda_principal].concat(aj.moneda_secundaria ? [aj.moneda_secundaria] : []);
  const ingresos = __conta.codigos.filter(c => c.tipo === 'ingreso' && (c.activo || (q && c.id === q.codigo_id))).sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), undefined, { numeric: true }));
  const defCodigo = q ? q.codigo_id : ((ingresos.find(c => String(c.codigo).trim() === '710') || {}).id || '');
  const cuentas = __conta.cuentas.filter(c => c.activo || (q && c.id === q.cuenta_id));
  contaModal(`
    <h3 style="margin-top:0;">${q ? ct('editar') : ct('nuevoCuotista')}</h3>
    <div class="field"><label>${ct('nombre')} *</label><input type="text" id="cq-nombre" value="${escAttr(q ? q.nombre : '')}"><div class="subtle" style="font-size:12px;">${ct('soloNombre')}</div></div>
    <div class="field"><label>${ct('importeCuota')} *</label><input type="text" inputmode="decimal" id="cq-importe" value="${q ? escAttr(String(Number(q.importe))) : ''}"></div>
    <div class="field"><label>${ct('moneda')}</label><select id="cq-moneda">${monedas.map(m => `<option value="${m}"${q && q.moneda === m ? ' selected' : ''}>${m}</option>`).join('')}</select></div>
    <div class="field"><label>${ct('periodicidad')}</label><select id="cq-per">${Object.keys(CONTA_PASO).map(k => `<option value="${k}"${(q ? q.periodicidad : 'mensual') === k ? ' selected' : ''}>${ct(k)}</option>`).join('')}</select></div>
    <div class="field"><label>${ct('desde')} *</label><input type="month" id="cq-desde" value="${q ? String(q.desde).slice(0, 7) : new Date().toISOString().slice(0, 4) + '-01'}"></div>
    <div class="field"><label>${ct('hasta')}</label><input type="month" id="cq-hasta" value="${q && q.hasta ? String(q.hasta).slice(0, 7) : ''}"></div>
    <div class="field"><label>${ct('codigoIngreso')} *</label><select id="cq-codigo"><option value="">${ct('elegirCodigo')}</option>${ingresos.map(c => `<option value="${c.id}"${c.id === defCodigo ? ' selected' : ''}>${escAttr(c.codigo)} · ${escAttr(c.concepto)}</option>`).join('')}</select></div>
    <div class="field"><label>${ct('cuentaHabitual')}</label><select id="cq-cuenta"><option value="">—</option>${cuentas.map(c => `<option value="${c.id}"${q && q.cuenta_id === c.id ? ' selected' : ''}>${escAttr(c.nombre)} (${c.moneda})</option>`).join('')}</select></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarCuotista('${id || ''}')">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
}

// ← 01-intranet.js
async function contaGuardarCuotista(id){
  const nombre = contaV('cq-nombre').trim(), importe = contaNum(contaV('cq-importe')), desde = contaV('cq-desde'), hasta = contaV('cq-hasta'), codigo = contaV('cq-codigo');
  if(!nombre) return contaErrorModal(ct('faltaNombre'));
  if(importe == null || !(importe > 0)) return contaErrorModal(ct('avisoImporte'));
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(desde)) return contaErrorModal(ct('faltaDesde'));
  if(hasta && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(hasta) || hasta < desde)) return contaErrorModal(ct('avisoFecha'));
  if(!codigo) return contaErrorModal(ct('faltaCodigoIngreso'));
  const fila = { nombre, importe: contaRedondea(importe), moneda: contaV('cq-moneda'), periodicidad: contaV('cq-per'), desde: desde + '-01', hasta: hasta ? hasta + '-01' : null, codigo_id: codigo, cuenta_id: contaV('cq-cuenta') || null };
  const r = id ? await sb.from('conta_cuotistas').update(fila).eq('id', id) : await sb.from('conta_cuotistas').insert(fila);
  if(r.error) return contaErrorModal(ct('errorGuardar') + r.error.message);
  contaCerrarModal(); await contaRecargar();
}

// ← 01-intranet.js
async function contaActivarCuotista(id, activo){
  const r = await sb.from('conta_cuotistas').update({ activo }).eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
async function contaBorrarCuotista(id){
  const q = __conta.cuotistas.find(x => x.id === id); if(!q) return;
  if(__conta.pagos.some(p => p.cuotista_id === id)){ alert(ct('cuotistaConCobros')); return; }
  if(!confirm(`${ct('borrar')}: ${q.nombre}?`)) return;
  const r = await sb.from('conta_cuotistas').delete().eq('id', id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await contaRecargar();
}

// ← 01-intranet.js
function contaAbrirCobro(qId, ym){
  const q = __conta.cuotistas.find(x => x.id === qId); if(!q) return;
  if(contaMesCerrado(isoLocal())) { /* se avisa al guardar si la fecha cae en un mes cerrado */ }
  const medioIni = q.cuenta_id && contaCuentaPorId(q.cuenta_id) && contaCuentaPorId(q.cuenta_id).tipo === 'caja' ? 'efectivo' : (__conta.ultimoMedio['cuota'] || 'transferencia');
  window.__cobro = { qId, ym };
  contaModal(`
    <h3 style="margin-top:0;">${ct('cobrar')} · ${escAttr(q.nombre)}</h3>
    <p class="subtle" style="margin:0 0 8px;">${contaMayus(contaNombreMes(+ym.slice(5)))} ${ym.slice(0, 4)} · ${contaFmt(contaCent(q.importe), q.moneda)}</p>
    <div class="field"><label>${ct('fecha')} *</label><input type="date" id="cb-fecha" value="${isoLocal()}" onchange="contaCambioCobro(true)"></div>
    <div class="field"><label>${ct('medioPago')} *</label><select id="cb-medio" onchange="contaCambioMedioCobro()">${CONTA_MEDIOS.map(k => `<option value="${k}"${k === medioIni ? ' selected' : ''}>${contaMedioTxt(k)}</option>`).join('')}</select></div>
    <div class="field"><label>${ct('cuentaCuota')}</label><select id="cb-cuenta" onchange="contaCambioCobro(true)"></select></div>
    <div class="field"><label>${ct('importeCobrado')} *</label><input type="text" inputmode="decimal" id="cb-importe" oninput="this.dataset.tocado='1'"></div>
    <div class="field" id="cb-cambio-wrap" style="display:none;"><label>${ct('tipoCambio')}</label><input type="text" inputmode="decimal" id="cb-cambio" oninput="this.dataset.tocado='1'"></div>
    <div class="field"><label>${ct('referencia')}</label><input type="text" id="cb-ref"></div>
    <div id="conta-error" class="subtle" style="display:none;color:var(--alert);font-weight:700;"></div>
    <button class="primary-btn" onclick="contaGuardarCobro()">${ct('guardar')}</button>
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
  contaRellenarCuentasCobro(q.cuenta_id);
  contaCambioCobro(true);
}

// ← 01-intranet.js
function contaRellenarCuentasCobro(seleccion){
  const sel = document.getElementById('cb-cuenta'), medio = contaV('cb-medio');
  const l = __conta.cuentas.filter(c => (c.activo || c.id === seleccion) && contaMedioCompatible(medio, c));
  if(!l.length){ sel.innerHTML = '<option value="">—</option>'; contaErrorModal(ct('sinCuentaMedio')); return; }
  contaErrorModal('');
  const actual = l.some(c => c.id === seleccion) ? seleccion : l[0].id;
  sel.innerHTML = l.map(c => `<option value="${c.id}"${c.id === actual ? ' selected' : ''}>${escAttr(c.nombre)} (${c.moneda})</option>`).join('');
}

// ← 01-intranet.js
function contaCambioMedioCobro(){
  contaRellenarCuentasCobro(contaV('cb-cuenta')); contaCambioCobro(true);
}

// ← 01-intranet.js
function contaCambioCobro(recalcular){
  const q = __conta.cuotistas.find(x => x.id === window.__cobro.qId), cu = contaCuentaPorId(contaV('cb-cuenta'));
  const imp = document.getElementById('cb-importe'), tcw = document.getElementById('cb-cambio-wrap'), tci = document.getElementById('cb-cambio');
  if(!q || !cu){ return; }
  const sec = contaEsSecundaria(cu);
  tcw.style.display = sec ? '' : 'none';
  const tasa = contaTasaSugerida(contaV('cb-fecha'));
  if(recalcular && sec && !tci.dataset.tocado) tci.value = tasa != null ? String(tasa) : '';
  if(recalcular && !imp.dataset.tocado){
    let v = Number(q.importe);
    if(q.moneda !== cu.moneda){
      const t = sec ? (contaNum(tci.value, true) || tasa) : tasa;
      v = t ? (contaEsSecundaria(cu) ? v * t : v / t) : null;
    }
    imp.value = v == null ? '' : String(contaRedondea(v));
  }
}

// ← 01-intranet.js
async function contaGuardarCobro(){
  const { qId, ym } = window.__cobro, q = __conta.cuotistas.find(x => x.id === qId), cu = contaCuentaPorId(contaV('cb-cuenta'));
  const fecha = contaV('cb-fecha'), medio = contaV('cb-medio'), imp = contaNum(contaV('cb-importe'));
  const fechaOk = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !isNaN(new Date(fecha).getTime()) && new Date(fecha).toISOString().slice(0, 10) === fecha && +fecha.slice(0, 4) >= 2000 && +fecha.slice(0, 4) <= 2100;
  if(!fechaOk) return contaErrorModal(ct('avisoFecha'));
  if(!q || !cu) return contaErrorModal(ct('sinCuentaMedio'));
  if(!contaMedioCompatible(medio, cu)) return contaErrorModal(medio === 'efectivo' ? ct('medioCajaAviso') : ct('medioBancoAviso'));
  if(imp == null || !(imp > 0)) return contaErrorModal(ct('avisoImporte'));
  if(contaMesCerrado(fecha)) return contaErrorModal(ct('mesCerrado'));
  let tc = null;
  if(contaEsSecundaria(cu)){ tc = contaNum(contaV('cb-cambio'), true); if(!(tc > 0)) return contaErrorModal(ct('avisoCambio')); }
  if(contaPagoDe(q, ym)) return contaErrorModal(ct('cobrada'));
  const fila = { cuenta_id: cu.id, fecha, codigo_id: q.codigo_id, detalle: `${q.nombre} · ${ct('tabCuotas')} ${contaNombreMes(+ym.slice(5))} ${ym.slice(0, 4)}`, entrada: contaRedondea(imp), salida: 0, tipo_cambio: tc, medio_pago: medio, referencia: contaV('cb-ref').trim() || null, creado_por_email: CURRENT_USER.email };
  const r = await sb.from('conta_movimientos').insert(fila).select('id').single();
  if(r.error || !r.data) return contaErrorModal(ct('errorGuardar') + (r.error ? r.error.message : ''));
  const r2 = await sb.from('conta_cuotas_pagos').insert({ cuotista_id: q.id, periodo: ym, movimiento_id: r.data.id });
  if(r2.error){
    await sb.from('conta_movimientos').delete().eq('id', r.data.id);   // no dejar el cobro a medias
    return contaErrorModal(ct('errorGuardar') + r2.error.message);
  }
  __conta.ultimoMedio['cuota'] = medio;
  contaCerrarModal(); await contaRecargar();
}

// ← 01-intranet.js
function contaVerCobro(qId, ym){
  const q = __conta.cuotistas.find(x => x.id === qId), p = q && contaPagoDe(q, ym), m = p && __conta.movs.find(x => x.id === p.movimiento_id), cu = m && contaCuentaPorId(m.cuenta_id);
  if(!m || !cu) return;
  contaModal(`<h3 style="margin-top:0;">✓ ${ct('cobrada')} · ${escAttr(q.nombre)}</h3>
    <div class="panel-stat-row"><span>${ct('fecha')}</span><strong>${escAttr(m.fecha)}</strong></div>
    <div class="panel-stat-row"><span>${ct('importe')}</span><strong>${contaFmt(contaCent(m.entrada), cu.moneda)}</strong></div>
    <div class="panel-stat-row"><span>${ct('cuenta')}</span><strong>${escAttr(cu.nombre)}</strong></div>
    <div class="panel-stat-row"><span>${ct('medioPago')}</span><strong>${contaMedioTxt(m.medio_pago)}</strong></div>
    ${contaMesCerrado(m.fecha) ? `<p class="subtle">🔒 ${ct('mesCerradoTxt')}</p>` : `<button class="link-btn" style="color:var(--alert);display:block;margin:12px auto 0;" onclick="contaDeshacerCobro('${p.id}')">${ct('deshacerCobro')}</button>`}
    <button class="link-btn" style="display:block;margin:10px auto 0;" onclick="contaCerrarModal()">${ct('cancelar')}</button>`);
}

// ← 01-intranet.js
async function contaDeshacerCobro(pagoId){
  const p = __conta.pagos.find(x => x.id === pagoId); if(!p) return;
  if(!confirm(ct('confirmDeshacer'))) return;
  const r = await sb.from('conta_movimientos').delete().eq('id', p.movimiento_id);
  if(r.error){ alert(ct('errorGuardar') + r.error.message); return; }
  await sb.from('conta_cuotas_pagos').delete().eq('id', pagoId);   // (en la base de datos ya se borra sola con el movimiento)
  contaCerrarModal(); await contaRecargar();
}

// ← 01-intranet.js
const CONTA_PASO = { mensual: 1, bimestral: 2, trimestral: 3, semestral: 6, anual: 12 };

// ← 01-intranet.js
const contaPagoDe = (q, ym) => __conta.pagos.find(p => p.cuotista_id === q.id && p.periodo === ym);

// ← 01-intranet.js
function pjEquipoContar(){
  const n = document.querySelectorAll('#pj-equipo-ops input:checked').length, b = document.getElementById('pj-equipo-btn'); if(!b) return;
  const esCA = LANG_I === 'ca';
  b.disabled = !n; b.textContent = '➕ ' + (n > 1 ? (esCA ? `Afegir els ${n} marcats` : `Añadir los ${n} marcados`) : (esCA ? 'Afegir els marcats' : 'Añadir los marcados'));
}

// ← 01-intranet.js
async function anadirProfesionalesAProyecto(proyectoId){
  const emails = Array.from(document.querySelectorAll('#pj-equipo-ops input:checked')).map(i => i.value).filter(Boolean);
  if(!emails.length) return;
  const b = document.getElementById('pj-equipo-btn'); if(b) b.disabled = true;
  const nuevos = [];
  for(const email of emails){ if(!(await yaEnProyecto(proyectoId, 'tecnico_email', email, 'profesional'))) nuevos.push(email); }
  if(nuevos.length){
    const { error } = await sb.from('proyecto_participantes').insert(nuevos.map(email => ({ proyecto_id: proyectoId, rol: 'profesional', tecnico_email: email, anadido_por_email: CURRENT_USER.email })));
    if(error){ alert(error.message); if(b) b.disabled = false; return; }
  }
  verProyecto(proyectoId);
}

// ← 01-intranet.js
async function anadirProfesionalAProyecto(proyectoId){
  const email = document.getElementById('select-anadir-profesional').value;
  if(!email) return;
  if(await yaEnProyecto(proyectoId, 'tecnico_email', email, 'profesional')){ verProyecto(proyectoId); return; }
  const { error } = await sb.from('proyecto_participantes').insert({
    proyecto_id: proyectoId, rol: 'profesional', tecnico_email: email, anadido_por_email: CURRENT_USER.email
  });
  if(error){ alert(error.message); return; }
  verProyecto(proyectoId);
}

// ← 01-intranet.js
async function anadirActividadProyecto(proyectoId){
  const esCA = LANG_I === 'ca';
  const titulo = document.getElementById('actividad-proyecto-titulo').value.trim();
  if(!titulo){ alert(esCA ? 'Escriu el títol.' : 'Escribe el título.'); return; }
  const { error } = await sb.from('proyecto_actividades').insert({
    proyecto_id: proyectoId, titulo,
    descripcion: document.getElementById('actividad-proyecto-descripcion').value.trim() || null,
    fecha: document.getElementById('actividad-proyecto-fecha').value || null,
    creado_por_email: CURRENT_USER.email
  });
  if(error){ alert(error.message); return; }
  verProyecto(proyectoId);
}

// ← 01-intranet.js
async function enviarAvisoProyecto(proyectoId){
  const esCA = LANG_I === 'ca';
  const titulo = document.getElementById('aviso-proyecto-titulo').value.trim();
  const mensaje = document.getElementById('aviso-proyecto-mensaje').value.trim();
  if(!titulo || !mensaje){ alert(esCA ? 'Omple el títol i el missatge.' : 'Rellena el título y el mensaje.'); return; }

  // Mensajes personales (si repiten a la misma persona, se juntan)
  const mapa = {};
  document.querySelectorAll('#aviso-personales-filas .aviso-personal-fila').forEach(fila => {
    const uid = fila.querySelector('select').value;
    const txt = fila.querySelector('input').value.trim();
    if(uid && txt) mapa[uid] = mapa[uid] ? mapa[uid] + ' ' + txt : txt;
  });
  const personales = Object.entries(mapa).map(([usuario_id, msg]) => ({ usuario_id, mensaje: msg }));

  const { data: nuevo, error } = await sb.from('proyecto_avisos').insert({
    proyecto_id: proyectoId, titulo, mensaje, creado_por_email: CURRENT_USER.email
  }).select('id').single();
  if(error){ alert(error.message); return; }

  if(personales.length){
    if(!nuevo || !nuevo.id){
      alert(esCA ? 'L\'avís general s\'ha enviat, però no s\'han pogut desar els missatges personals.' : 'El aviso general se ha enviado, pero no se pudieron guardar los mensajes personales.');
    } else {
      const { error: errorPers } = await sb.from('proyecto_avisos_personales').insert(personales.map(p => ({ aviso_id: nuevo.id, usuario_id: p.usuario_id, mensaje: p.mensaje })));
      if(errorPers) alert((esCA ? 'L\'avís general s\'ha enviat, però no s\'han pogut desar els missatges personals: ' : 'El aviso general se ha enviado, pero no se pudieron guardar los mensajes personales: ') + errorPers.message);
    }
  }
  await verProyecto(proyectoId, { silencioso: true });
}

// ← 01-intranet.js
async function equipoFichajesHoy(hoyIso){
  try {
    const r = await sb.rpc('equipo_fichajes_hoy');
    if(!r.error && Array.isArray(r.data)) return { data: r.data, error: null };
  } catch(e) {}
  return await sb.from('fichajes').select('tecnico_email, entrada, salida').gte('entrada', hoyIso);
}

// ← 01-intranet.js
async function renderEquipoScreen(){
  const cont = document.getElementById('equipo-content');
  cont.innerHTML = `<div class="placeholder">${TI[LANG_I].cargando}</div>`;

  const hoy = new Date();
  const hoyIso = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0).toISOString();
  // Vacaciones de Logos: 15 días en agosto (del 1 al 15). Si hace falta otro rango, se ajusta aquí.
  const enPeriodoVacaciones = hoy.getMonth() === 7 && hoy.getDate() <= 15;

  const [staffRes, fichajesHoyRes, ocupacionesRes, salasHoyRes, actividadHoyRes, atendidosHoyRes] = await Promise.all([
    sb.from('staff').select('*').order('email', { ascending:true }),
    equipoFichajesHoy(hoyIso),
    sb.from('fichajes_sala').select('*').is('fin', null),
    sb.from('fichajes_sala').select('*').gte('inicio', hoyIso).order('inicio', { ascending:true }),
    (async () => { try { const r = await sb.rpc('equipo_actividad_hoy'); return (!r.error && Array.isArray(r.data)) ? r.data : null; } catch(e){ return null; } })(),
    (async () => { try { const r = await sb.rpc('equipo_atendidos_hoy'); return (!r.error && Array.isArray(r.data)) ? r.data : []; } catch(e){ return []; } })()
  ]);

  const fichajesPorEmail = {};
  (fichajesHoyRes.data || []).forEach(f => {
    if(!fichajesPorEmail[f.tecnico_email]) fichajesPorEmail[f.tecnico_email] = [];
    fichajesPorEmail[f.tecnico_email].push(f);
  });

  const ocupacionesPorEmail = {};
  const ahoraIsoEquipo = new Date().toISOString();
  (ocupacionesRes.data || []).forEach(o => {
    if(ocupacionObsoleta(o)) return; // plazas que ya no existen (p. ej. 2B) u ocupaciones olvidadas (12 h o más)
    if(!ocupacionesPorEmail[o.tecnico_email]) ocupacionesPorEmail[o.tecnico_email] = [];
    ocupacionesPorEmail[o.tecnico_email].push(o);
  });

  const horaFmtEquipo = iso => new Date(iso).toLocaleTimeString(LANG_I==='ca'?'ca-ES':'es-ES', { hour:'2-digit', minute:'2-digit' });

  const estadoDe = (email, esAdmin) => {
    // El fichaje real manda siempre: si ha fichado hoy, está disponible, esté o no en periodo de vacaciones.
    const fichajes = (fichajesPorEmail[email] || []).slice().sort((a,b) => new Date(a.entrada) - new Date(b.entrada));
    const fichajeAbierto = fichajes.find(f => !f.salida);

    // Puede haber varias cosas a la vez: lo que está en curso ahora, y una o varias reservas futuras.
    // Se muestran todas, no solo una.
    const actividades = (ocupacionesPorEmail[email] || []).map(ocup => {
      if(ocup.sala === 'reunion'){
        return { color:'#7A3FA0', texto: LANG_I==='ca' ? '📅 En reunió' : '📅 En reunión' };
      }
      if(ocup.inicio > ahoraIsoEquipo){
        return { color:'#2E5A8F', texto: (LANG_I==='ca' ? '🔵 Reserva (' : '🔵 Reserva (') + nombrePlaza(ocup.sala) + ') ' + new Date(ocup.inicio).toLocaleString(LANG_I==='ca'?'ca-ES':'es-ES', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) };
      }
      return { color:'var(--gold)', texto: (LANG_I==='ca' ? '🟡 Atenent (' : '🟡 Atendiendo (') + nombrePlaza(ocup.sala) + ')' };
    });

    if(fichajes.length){
      const sesionesTexto = fichajes.map(f => f.salida
        ? `${horaFmtEquipo(f.entrada)}–${horaFmtEquipo(f.salida)}`
        : `${horaFmtEquipo(f.entrada)}–${LANG_I==='ca'?'ara':'ahora'}`
      ).join(' · ');
      const base = {
        color: fichajeAbierto ? 'var(--good)' : '#94A3B8',
        texto: (fichajeAbierto ? '🟢 ' : '⏸️ ') + sesionesTexto
      };
      return { base, actividades };
    }
    if(enPeriodoVacaciones && !esAdmin){
      return { base: { color:'#94A3B8', texto: LANG_I==='ca' ? '🏖️ Vacances' : '🏖️ Vacaciones' }, actividades };
    }
    return { base: { color:'var(--alert)', texto: LANG_I==='ca' ? '🔴 No disponible' : '🔴 No disponible' }, actividades };
  };

  // Activa = no marcada como inactiva (una persona con el campo vacío también cuenta como activa, igual que al entrar)
  const data = (staffRes.data || []).filter(s => s.activo !== false);
  const soloUna = !!(CURRENT_USER && data.length === 1 && String(data[0].email).toLowerCase() === String(CURRENT_USER.email).toLowerCase());
  const listaHtml = (data && data.length)
    ? data.map(s => {
        const estado = estadoDe(s.email, s.es_admin);
        return `<div class="panel-stat-row">
          <span>${s.nombre ? `<strong>${s.nombre}</strong><br><span class="subtle" style="font-size:11px;margin:0;">${s.email}</span>` : s.email}${s.es_admin ? ' <span class="chip gold">admin</span>' : ''}</span>
          <span style="display:flex;flex-direction:column;gap:4px;align-items:flex-end;">
            <span class="chip" style="background:${estado.base.color};color:#fff;">${estado.base.texto}</span>
            ${estado.actividades.map(a => `<span class="chip" style="background:${a.color};color:#fff;">${a.texto}</span>`).join('')}
          </span>
        </div>`;
      }).join('')
    : `<div class="empty-note">—</div>`;

  // Resumen del día en texto: quién ha entrado y salido, qué salas ha ocupado y cuántas atenciones/actuaciones ha registrado (solo cifras)
  const esCAeq = LANG_I === 'ca';
  const nombreCorto = s => (s.nombre && s.nombre.trim()) ? s.nombre.trim() : String(s.email).split('@')[0];
  const ahoraEq = Date.now();
  const frases = data.map(s => {
    const em = String(s.email).toLowerCase();
    const fich = (fichajesPorEmail[s.email] || fichajesPorEmail[em] || []).slice().sort((a, b) => new Date(a.entrada) - new Date(b.entrada));
    const salas = (salasHoyRes.data || []).filter(o => String(o.tecnico_email).toLowerCase() === em && o.sala !== 'reunion' && new Date(o.inicio).getTime() <= ahoraEq && !(o.fin == null && ocupacionObsoleta(o)));
    const act = (actividadHoyRes || []).find(x => String(x.tecnico_email).toLowerCase() === em);
    if(!fich.length && !salas.length && !(act && (act.atenciones || act.actuaciones))) return '';
    const partes = [];
    if(fich.length){
      const primera = fich[0], ultima = fich[fich.length - 1];
      partes.push(ultima.salida
        ? (esCAeq ? `ha entrat a les ${horaFmtEquipo(primera.entrada)} i ha sortit a les ${horaFmtEquipo(ultima.salida)}` : `ha entrado a las ${horaFmtEquipo(primera.entrada)} y ha salido a las ${horaFmtEquipo(ultima.salida)}`)
        : (esCAeq ? `ha entrat a les ${horaFmtEquipo(primera.entrada)} i continua al centre` : `ha entrado a las ${horaFmtEquipo(primera.entrada)} y sigue en el centro`));
    }
    if(salas.length){
      const txt = salas.map(o => `${nombrePlaza(o.sala)} (${horaFmtEquipo(o.inicio)}${o.fin ? '–' + horaFmtEquipo(o.fin) : (esCAeq ? '–ara' : '–ahora')})`).join(', ');
      partes.push((esCAeq ? 'ha ocupat ' : 'ha ocupado ') + txt);
    }
    if(act && (act.atenciones || act.actuaciones)){
      const tr = [];
      if(act.atenciones) tr.push(`${act.atenciones} ` + (act.atenciones === 1 ? (esCAeq ? 'atenció' : 'atención') : (esCAeq ? 'atencions' : 'atenciones')));
      if(act.actuaciones) tr.push(`${act.actuaciones} ` + (act.actuaciones === 1 ? (esCAeq ? 'actuació' : 'actuación') : (esCAeq ? 'actuacions' : 'actuaciones')));
      partes.push((esCAeq ? 'ha registrat ' : 'ha registrado ') + tr.join(esCAeq ? ' i ' : ' y '));
    }
    const atendidos = (atendidosHoyRes || []).filter(x => String(x.tecnico_email).toLowerCase() === em);
    const detalleHtml = atendidos.length ? `<details style="margin:4px 0 0;"><summary style="cursor:pointer;font-size:12.5px;color:var(--navy,#1d3557);">${esCAeq ? `Veure amb qui ha treballat (${atendidos.length})` : `Ver con quién ha trabajado (${atendidos.length})`}</summary><div style="margin-top:6px;">${atendidos.map(x => `<div class="panel-stat-row" style="font-size:13px;"><span>${escAttr(x.hora || '')} · ${x.tipo === 'atencion' ? (esCAeq ? 'Atenció' : 'Atención') : (esCAeq ? 'Actuació' : 'Actuación')}${x.detalle ? ' · ' + escAttr(x.detalle) : ''} · <strong>${escAttr(x.nombre || '—')}</strong></span>${x.usuario_id ? `<button class="link-btn" style="font-size:12px;" data-id="${escAttr(x.usuario_id)}" onclick="verPersonaStaff(this.dataset.id,'equipo')">${esCAeq ? 'Veure fitxa' : 'Ver ficha'}</button>` : ''}</div>`).join('')}</div></details>` : '';
    return `<div style="margin:0 0 10px;"><p style="margin:0;font-size:13.5px;line-height:1.5;"><strong>${escAttr(nombreCorto(s))}</strong> ${partes.join('; ')}.</p>${detalleHtml}</div>`;
  }).filter(Boolean);
  const resumenDiaHtml = `<div class="panel-card" style="margin-top:14px;"><h3 style="margin:0 0 8px;">📝 ${esCAeq ? 'Resum d\'avui' : 'Resumen de hoy'}</h3>${frases.length ? frases.join('') : `<div class="empty-note">${esCAeq ? 'Encara no hi ha activitat registrada avui.' : 'Todavía no hay actividad registrada hoy.'}</div>`}${actividadHoyRes === null ? `<p class="subtle" style="font-size:11px;margin:6px 0 0;">${esCAeq ? 'Per veure les atencions i actuacions de cada persona cal executar l\'SQL 19 a Supabase.' : 'Para ver las atenciones y actuaciones de cada persona hay que ejecutar el SQL 19 en Supabase.'}</p>` : ''}</div>`;

  cont.innerHTML = `
    <p class="subtle">${LANG_I==='ca' ? 'El teu equip de Logos.' : 'Tu equipo de Logos.'}</p>
    <div class="panel-card">${listaHtml}</div>
    ${resumenDiaHtml}
    ${soloUna ? `<div class="info-box info-box-gold" style="margin-top:12px;">${LANG_I==='ca' ? 'Només et veus a tu. Si hi ha més persones actives, falta executar l\'SQL «equipo-visible» a Supabase perquè tot el personal vegi l\'equip.' : 'Solo te ves a ti. Si hay más personas activas, falta ejecutar el SQL «equipo-visible» en Supabase para que todo el personal vea al equipo.'}</div>` : ''}
  `;
}

// ← 01-intranet.js
function aplicarColorFondoIntranet(valor, guardar){
  document.documentElement.style.setProperty('--bg', valor);
  if(guardar){
    try { localStorage.setItem('logos_intranet_color_fondo', valor); } catch(e){}
  }
}

// ← 01-intranet.js
async function rgpdPintar(){
  const host = document.getElementById('rgpd-admin'); if(!host) return;
  const ca = LANG_I === 'ca', L = (es, c) => ca ? c : es;
  const [sol, cif, ret] = await Promise.all([
    sb.from('solicitudes_derechos').select('*').order('creado_en', { ascending: false }).limit(200),
    sb.rpc('cifrado_estado'),
    sb.from('perfiles').select('id, nombre_completo, consentimiento_retirado_en, anonimizado_en, consentimiento_version').not('consentimiento_retirado_en', 'is', null).order('consentimiento_retirado_en', { ascending: false }).limit(200)
  ]);
  if(sol.error && /solicitudes_derechos|schema cache|does not exist/i.test(sol.error.message || '')){ host.innerHTML = `<div class="info-box info-box-gold">${L('Se activa con el SQL-71 en Supabase.', 'S\'activa amb l\'SQL-71 a Supabase.')}</div>`; return; }
  const lista = sol.data || [], nombres = {};
  const ids = [...new Set(lista.map(x => x.usuario_id))];
  if(ids.length){ try { const { data } = await sb.from('perfiles').select('id, nombre_completo, anonimizado_en, consentimiento_imagen_voz').in('id', ids); (data || []).forEach(p => nombres[p.id] = p); } catch(e){} }
  const TT = { retirada: ['✋', L('Retira su consentimiento', 'Retira el seu consentiment')], supresion: ['🗑️', L('Pide que se borren sus datos', 'Demana que s\'esborrin les seves dades')], imagen_si: ['📸', L('Autoriza su imagen', 'Autoritza la seva imatge')], imagen_no: ['🚫', L('Retira la autorización de imagen', 'Retira l\'autorització d\'imatge')], contacto_si: ['📩', L('Acepta recibir información', 'Accepta rebre informació')], contacto_no: ['🔕', L('Ya no quiere recibir información', 'Ja no vol rebre informació')] };
  const pend = lista.filter(x => x.estado === 'pendiente');
  const fd = d => new Date(d).toLocaleDateString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short', year: 'numeric' });
  const limite = d => { const x = new Date(d); x.setMonth(x.getMonth() + 1); return x; };
  const fila = x => { const t = TT[x.tipo] || ['•', x.tipo], p = nombres[x.usuario_id] || {}, vence = limite(x.creado_en), dias = Math.ceil((vence - new Date()) / 864e5);
    return `<div class="rgpd-f ${x.estado}">
      <div class="rgpd-t"><strong>${t[0]} ${t[1]}</strong> · <a href="#" onclick="event.preventDefault();showScreen('personas');verPersonaStaff('${x.usuario_id}','personas')">${escAttr(p.nombre_completo || '—')}</a>${p.anonimizado_en ? ` <span class="chip">${L('anonimizada', 'anonimitzada')}</span>` : ''}
        <small>${L('Pedido el', 'Demanat el')} ${fd(x.creado_en)}${x.estado === 'pendiente' ? ` · <b style="color:${dias <= 7 ? '#B91C1C' : '#7A5300'};">${dias >= 0 ? L(`quedan ${dias} días para responder`, `queden ${dias} dies per respondre`) : L('¡plazo vencido!', 'termini vençut!')}</b>` : ` · ${x.estado === 'hecha' ? '✅ ' + L('hecha', 'feta') : '✖️ ' + L('rechazada', 'rebutjada')}${x.resuelto_en ? ' ' + fd(x.resuelto_en) : ''}`}</small>
        ${x.motivo ? `<small>«${escAttr(x.motivo)}»</small>` : ''}${x.respuesta ? `<small>💬 ${escAttr(x.respuesta)}</small>` : ''}</div>
      ${x.estado === 'pendiente' ? `<div class="rgpd-acc">
        ${x.tipo === 'supresion' && !p.anonimizado_en ? `<button class="primary-btn" style="width:auto;margin:0;background:#B91C1C;" onclick="rgpdAnonimizar('${x.usuario_id}')">🗑️ ${L('Anonimizar sus datos', 'Anonimitzar les seves dades')}</button>` : ''}
        <button class="link-btn" onclick="rgpdResolver('${x.id}','hecha')">✅ ${L('Marcar como hecha', 'Marcar com a feta')}</button>
        <button class="link-btn" style="color:#6B7280;" onclick="rgpdResolver('${x.id}','rechazada')">✖️ ${L('Rechazar (con motivo legal)', 'Rebutjar (amb motiu legal)')}</button></div>` : ''}
    </div>`; };
  const c = cif && !cif.error ? cif.data : null;
  const cifHtml = c ? `<div class="rgpd-cif"><strong>🔐 ${L('Cifrado de campos sensibles', 'Xifratge de camps sensibles')}:</strong> ${c.clave ? '✅ ' + L('clave guardada en Vault', 'clau guardada a Vault') : '❌ ' + L('falta la clave', 'falta la clau')}
      <div class="rgpd-cif-l">${(c.campos || []).map(f => `<span class="chip ${f.activo ? 'good' : ''}" title="${escAttr(f.nota || '')}">${f.activo ? '🔒' : '○'} ${escAttr(f.tabla)}.${escAttr(f.columna)}</span>`).join(' ')}</div>
      <small>${L('Además, toda la base de datos está cifrada en disco (AES-256) y todas las conexiones van cifradas (HTTPS/TLS).', 'A més, tota la base de dades està xifrada en disc (AES-256) i totes les connexions van xifrades (HTTPS/TLS).')}</small></div>`
    : `<div class="info-box info-box-gold">🔐 ${L('El cifrado de campos sensibles se activa con el SQL-70.', 'El xifratge de camps sensibles s\'activa amb l\'SQL-70.')}</div>`;
  host.innerHTML = `
    <p class="subtle" style="margin:0 0 10px;">${L('Lo que las personas piden desde Logos Acompanya (Mi consentimiento). Plazo legal para responder: 1 mes (art. 12.3 RGPD).', 'El que les persones demanen des de Logos Acompanya (El meu consentiment). Termini legal per respondre: 1 mes (art. 12.3 RGPD).')}</p>
    ${cifHtml}
    <h4 style="margin:14px 0 6px;">⏳ ${L('Pendientes', 'Pendents')} (${pend.length})</h4>
    ${pend.map(fila).join('') || `<div class="empty-note">${L('No hay peticiones pendientes.', 'No hi ha peticions pendents.')}</div>`}
    <details style="margin-top:12px;"><summary style="cursor:pointer;font-weight:700;">${L('Historial de peticiones', 'Historial de peticions')} (${lista.length - pend.length})</summary>${lista.filter(x => x.estado !== 'pendiente').map(fila).join('') || `<div class="empty-note">—</div>`}</details>
    <details style="margin-top:8px;"><summary style="cursor:pointer;font-weight:700;">${L('Personas que han retirado el consentimiento', 'Persones que han retirat el consentiment')} (${(ret.data || []).length})</summary>
      ${(ret.data || []).map(p => `<div class="rgpd-f"><div class="rgpd-t"><strong>${escAttr(p.nombre_completo || '—')}</strong><small>${L('Retirado el', 'Retirat el')} ${fd(p.consentimiento_retirado_en)}${p.anonimizado_en ? ' · ' + L('anonimizada el', 'anonimitzada el') + ' ' + fd(p.anonimizado_en) : ''}</small></div>${p.anonimizado_en ? '' : `<div class="rgpd-acc"><button class="link-btn" style="color:#B91C1C;" onclick="rgpdAnonimizar('${p.id}')">🗑️ ${L('Anonimizar', 'Anonimitzar')}</button></div>`}</div>`).join('') || `<div class="empty-note">—</div>`}</details>`;
}

// ← 01-intranet.js
async function rgpdResolver(id, estado){
  const r = prompt(estado === 'hecha' ? acL('Respuesta para la persona (qué se ha hecho):', 'Resposta per a la persona (què s\'ha fet):') : acL('Motivo legal por el que no se puede (p. ej. obligación de conservar datos de una subvención, art. 17.3 RGPD):', 'Motiu legal pel qual no es pot (p. ex. obligació de conservar dades d\'una subvenció, art. 17.3 RGPD):'));
  if(r === null) return;
  const { error } = await sb.from('solicitudes_derechos').update({ estado, respuesta: r.slice(0, 2000) || null, resuelto_por: String(CURRENT_USER.email).toLowerCase(), resuelto_en: new Date().toISOString() }).eq('id', id);
  if(error){ alert(error.message); return; }
  rgpdPintar();
}

// ← 01-intranet.js
async function rgpdAnonimizar(uid){
  if(!confirm(acL('¿ANONIMIZAR a esta persona?\n\nSe borran su nombre, DNI/NIE, teléfono, correo, dirección, firma y los nombres de sus menores. Quedan solo datos sin nombre (sexo, año, nacionalidad, municipio) para las estadísticas y la justificación de subvenciones.\n\nNO se puede deshacer.', 'ANONIMITZAR aquesta persona?\n\nS\'esborren el seu nom, DNI/NIE, telèfon, correu, adreça, signatura i els noms dels seus menors. Queden només dades sense nom (sexe, any, nacionalitat, municipi) per a les estadístiques i la justificació de subvencions.\n\nNO es pot desfer.'))) return;
  if(prompt(acL('Para confirmar, escribe BORRAR', 'Per confirmar, escriu ESBORRAR')) !== acL('BORRAR', 'ESBORRAR')) return;
  const { data, error } = await sb.rpc('anonimizar_persona', { p_usuario: uid });
  if(error){ alert(/anonimizar_persona|schema cache|Could not find/i.test(error.message || '') ? acL('Falta ejecutar el SQL-71 en Supabase.', 'Cal executar l\'SQL-71 a Supabase.') : error.message); return; }
  alert('✅ ' + acL('Datos anonimizados.', 'Dades anonimitzades.') + (data && data.documentos_pendientes ? '\n\n' + acL(`Tiene ${data.documentos_pendientes} documentos subidos: revísalos en su ficha y bórralos si no hay obligación de conservarlos.`, `Té ${data.documentos_pendientes} documents pujats: revisa'ls a la seva fitxa i esborra'ls si no hi ha obligació de conservar-los.`) : ''));
  rgpdPintar();
}

// ← 01-intranet.js
const TEC_SQL = [
  ['53', 'Mesa compartida', () => sb.from('fichajes_sala').select('personas').limit(1)],
  ['55', 'Encuesta y límites anti-abuso', () => sb.rpc('encuesta_puedo_responder')],
  ['56', 'Quién actualiza las atenciones', () => sb.from('atenciones').select('actualizado_por_email').limit(1)],
  ['57', 'Mensajes de proyectos', () => sb.rpc('participa_en_curso', { p_curso: 'proy:0' })],
  ['58', 'Verificación en dos pasos (servidor)', () => sb.rpc('mfa_cumple')],
  ['59', 'Docentes externos', () => sb.rpc('es_docente_externo')],
  ['60', 'Vacaciones', () => sb.from('vacaciones_solicitudes').select('id').limit(1)],
  ['64', 'Cifras públicas por año', async () => { const r = await sb.rpc('cifras_publicas'); if(!r.error && r.data && !('por_anio' in r.data)) return { error: { message: 'versión antigua de cifras_publicas' } }; return r; }],
  ['65', 'Canal: noticias y agenda', () => sb.from('canal_publicaciones').select('id').limit(1)],
  ['66', 'Canal: publicidad', () => sb.from('canal_publicaciones').select('entidad').limit(1)],
  ['67', 'Canal: vídeo', async () => { const r = await sb.from('canal_publicaciones').select('video_url').limit(1); if(r.error) return r; const p = await sb.rpc('canal_publico', { p_donde: 'web' }); if(!p.error && Array.isArray(p.data) && p.data.length && !('video_url' in p.data[0])) return { error: { message: 'canal_publico does not exist (versión antigua: vuelve a ejecutar el SQL-67)' } }; return r; }],
  ['68', 'Panel técnico', () => sb.rpc('errores_abiertos')],
  ['69', 'Interruptor de los dos pasos', () => sb.rpc('mfa_en_pausa')],
  ['70', 'Cifrado de campos sensibles', async () => { const r = await sb.rpc('cifrado_estado'); if(!r.error && r.data && !r.data.clave) return { error: { message: 'falta la clave de cifrado en Vault: does not exist' } }; return r; }],
  ['71', 'Consentimiento v2 y derechos', () => sb.from('solicitudes_derechos').select('id').limit(1)],
  ['73', 'Historial, papelera y deshacer', () => sb.rpc('historial_actividad', { p_limite: 1 })],
  ['98', 'Atención: ¿ha encontrado trabajo?', () => sb.from('atenciones').select('encontro_trabajo').limit(1)],
  ['87', 'Canal: centro editorial', () => sb.from('canal_publicaciones').select('ia_asistido').limit(1)],
  ['89', 'Canal: idiomas y portadas', () => sb.rpc('canal_idiomas', { p_donde: 'web' })]
];

// ← 01-intranet.js
const TEC_FALTA = /does not exist|schema cache|Could not find|PGRST20[0-9]|42P01|42703|42883|versión antigua/i;

// ← 01-intranet.js
async function tecComprobar(){
  const ca = LANG_I === 'ca', L = (es, c) => ca ? c : es, out = [];
  try { await mfaLeerPausa(); } catch(e){}
  const add = (grupo, ic, nombre, estado, det) => out.push({ grupo, ic, nombre, estado, det });
  const conTiempo = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error(L('No responde a tiempo', 'No respon a temps'))), ms))]);
  // 1) Conexión y sesión
  try { const t0 = performance.now(); const r = await conTiempo(sb.from('staff').select('email', { count: 'exact', head: true }), 8000); const ms = Math.round(performance.now() - t0);
    if(r.error) add('base', '🗄️', L('Conexión con la base de datos', 'Connexió amb la base de dades'), 'fallo', r.error.message);
    else add('base', '🗄️', L('Conexión con la base de datos', 'Connexió amb la base de dades'), ms > 2500 ? 'aviso' : 'ok', `${ms} ms${ms > 2500 ? ' · ' + L('va lenta', 'va lenta') : ''}`);
  } catch(e){ add('base', '🗄️', L('Conexión con la base de datos', 'Connexió amb la base de dades'), 'fallo', e.message); }
  try { const { data } = await sb.auth.getSession(); add('base', '🔐', L('Sesión iniciada', 'Sessió iniciada'), data && data.session ? 'ok' : 'fallo', data && data.session ? L('caduca', 'caduca') + ' ' + new Date(data.session.expires_at * 1000).toLocaleTimeString(TI[LANG_I].localeFecha, { hour: '2-digit', minute: '2-digit' }) : L('sin sesión', 'sense sessió')); } catch(e){ add('base', '🔐', L('Sesión iniciada', 'Sessió iniciada'), 'fallo', e.message); }
  add('base', '📱', L('Verificación en dos pasos', 'Verificació en dos passos'), typeof MFA_PAUSADA !== 'undefined' && MFA_PAUSADA ? 'aviso' : 'ok', typeof MFA_PAUSADA !== 'undefined' && MFA_PAUSADA ? L('En pausa: todo el equipo entra solo con contraseña.', 'En pausa: tot l\'equip entra només amb contrasenya.') : L('Activa', 'Activa'));
  // 2) ¿Está subida la última versión?
  try { const html = await conTiempo(fetch(location.href.split('#')[0].split('?')[0] + '?nc=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : ''), 8000);
    const subida = (html.match(/APP_VERSION_INTRANET = '[^']*?(v\d+)/) || [])[1], aqui = (String(APP_VERSION_INTRANET).match(/v\d+/) || [])[0];
    if(!subida) add('base', '🆕', L('Versión de la intranet', 'Versió de la intranet'), 'ok', aqui);
    else if(subida !== aqui) add('base', '🆕', L('Versión de la intranet', 'Versió de la intranet'), 'aviso', L(`Estás usando la ${aqui} y está subida la ${subida}: pulsa Ctrl+F5.`, `Fas servir la ${aqui} i està pujada la ${subida}: prem Ctrl+F5.`));
    else add('base', '🆕', L('Versión de la intranet', 'Versió de la intranet'), 'ok', aqui + ' · ' + L('es la última subida', 'és la darrera pujada'));
  } catch(e){ add('base', '🆕', L('Versión de la intranet', 'Versió de la intranet'), 'ok', (String(APP_VERSION_INTRANET).match(/v\d+/) || [''])[0]); }
  // 3) SQL ejecutados en Supabase
  await Promise.all(TEC_SQL.map(async ([n, nombre, fn]) => {
    try { const r = await conTiempo(Promise.resolve(fn()), 8000);
      if(r && r.error){ if(TEC_FALTA.test(r.error.message || '') || TEC_FALTA.test(r.error.code || '')) add('sql', '🧩', `SQL-${n} · ${nombre}`, 'fallo', L(`Falta ejecutar el SQL-${n} en Supabase.`, `Cal executar l'SQL-${n} a Supabase.`)); else add('sql', '🧩', `SQL-${n} · ${nombre}`, 'ok', L('instalado', 'instal·lat')); }
      else add('sql', '🧩', `SQL-${n} · ${nombre}`, 'ok', L('instalado', 'instal·lat'));
    } catch(e){ add('sql', '🧩', `SQL-${n} · ${nombre}`, 'aviso', e.message); }
  }));
  out.sort((a, b) => a.grupo !== 'sql' || b.grupo !== 'sql' ? 0 : Number(a.nombre.slice(4, 6)) - Number(b.nombre.slice(4, 6)));
  // 4) Carpetas de archivos
  await Promise.all([['documentos', L('Documentos de las personas', 'Documents de les persones')], ['personal', L('Nóminas y archivos del personal', 'Nòmines i arxius del personal')], ['canal', L('Fotos y vídeos del Canal', 'Fotos i vídeos del Canal')]].map(async ([b, t]) => {
    try { const r = await conTiempo(sb.storage.from(b).list('', { limit: 1 }), 8000);
      add('arch', '📦', `${L('Carpeta', 'Carpeta')} «${b}» · ${t}`, r.error && /not found|no existe/i.test(r.error.message || '') ? 'fallo' : 'ok', r.error && /not found|no existe/i.test(r.error.message || '') ? L('No existe: hay que crearla en Supabase › Storage.', 'No existeix: cal crear-la a Supabase › Storage.') : L('disponible', 'disponible'));
    } catch(e){ add('arch', '📦', `${L('Carpeta', 'Carpeta')} «${b}»`, 'aviso', e.message); }
  }));
  // 5) Funciones del servidor (asistentes, traductor, altas)
  await Promise.all([['asistente', L('Asistente de la intranet', 'Assistent de la intranet')], ['asistente-tecnico', L('Asistente de Logos Acompanya y autocorrección', 'Assistent de Logos Acompanya i autocorrecció')], ['traducir', L('Traductor en directo', 'Traductor en directe')], ['alta-presencial', L('Alta presencial de personas', 'Alta presencial de persones')], ['avisos-subvenciones', L('Avisos de subvenciones', 'Avisos de subvencions')]].map(async ([f, t]) => {
    try { const r = await conTiempo(fetch(SUPABASE_URL + '/functions/v1/' + f, { method: 'OPTIONS' }), 9000);
      add('fun', '⚙️', `${t} (${f})`, r.status === 404 ? 'fallo' : 'ok', r.status === 404 ? L('No está publicada en Supabase › Edge Functions.', 'No està publicada a Supabase › Edge Functions.') : L('responde', 'respon'));
    } catch(e){ add('fun', '⚙️', `${t} (${f})`, 'fallo', L('No responde (¿no está publicada o falla al arrancar?).', 'No respon (no està publicada o falla en arrencar?).')); }
  }));
  // 6) Webs públicas
  await Promise.all([['https://acompanya.logostgn.cat/', 'Logos Acompanya'], ['https://logostgn.cat/', L('Web de la asociación', 'Web de l\'associació')]].map(async ([u, t]) => {
    try { await conTiempo(fetch(u + '?nc=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }), 9000); add('web', '🌐', t, 'ok', u.replace('https://', '').replace(/\/$/, '')); }
    catch(e){ add('web', '🌐', t, 'fallo', L('No se abre: ', 'No s\'obre: ') + u); }
  }));
  // 7) Datos que se quedan colgados
  try { const lim = new Date(Date.now() - 14 * 3600e3).toISOString(); const r = await sb.from('fichajes').select('id', { count: 'exact', head: true }).is('salida', null).lt('entrada', lim);
    const n = r.error ? 0 : (r.count || 0); add('datos', '🕒', L('Fichajes abiertos desde hace más de 14 h', 'Fitxatges oberts des de fa més de 14 h'), n ? 'aviso' : 'ok', n ? L(`${n}: alguien no fichó la salida (se cierran solos en Administración › Fichajes).`, `${n}: algú no va fitxar la sortida (es tanquen sols a Administració › Fitxatges).`) : L('ninguno', 'cap')); } catch(e){}
  try { const r = await sb.from('citas').select('id', { count: 'exact', head: true }).eq('fecha', isoLocal()).is('tecnico_email', null).neq('estado', 'cancelada');
    const n = r.error ? 0 : (r.count || 0); add('datos', '📅', L('Citas de hoy sin técnico asignado', 'Cites d\'avui sense tècnic assignat'), n ? 'aviso' : 'ok', n ? String(n) : L('ninguna', 'cap')); } catch(e){}
  try { const r = await sb.from('incidencias').select('id', { count: 'exact', head: true }).eq('destino', 'tecnica').neq('estado', 'resuelta');
    const n = r.error ? 0 : (r.count || 0); add('datos', '🆘', L('Incidencias técnicas sin resolver', 'Incidències tècniques sense resoldre'), n ? 'aviso' : 'ok', n ? String(n) : L('ninguna', 'cap')); } catch(e){}
  // 8) Este dispositivo
  let ls = true; try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch(e){ ls = false; }
  add('disp', '💻', L('Este navegador', 'Aquest navegador'), ls && navigator.onLine ? 'ok' : 'aviso', `${navigator.onLine ? L('con internet', 'amb internet') : L('SIN internet', 'SENSE internet')} · ${ls ? L('guarda preferencias', 'desa preferències') : L('no guarda preferencias (modo privado)', 'no desa preferències (mode privat)')} · ${window.innerWidth}×${window.innerHeight}`);
  // Los fallos se apuntan solos (y abren una incidencia técnica)
  out.filter(x => x.estado === 'fallo').forEach(x => { try { reportarFallo('salud', `${x.nombre}: ${x.det}`, ''); } catch(e){} });
  window.__tec.res = out; window.__tec.cuando = new Date();
  return out;
}

// ← 01-intranet.js
async function tecAlIniciar(){
  if(!tecPuede()) return;
  tecBadge(); clearInterval(window.__tecInt); window.__tecInt = setInterval(tecBadge, 5 * 60000);
  let ult = null; try { ult = localStorage.getItem('tec-comprobado'); } catch(e){}
  if(ult !== isoLocal()){ try { localStorage.setItem('tec-comprobado', isoLocal()); } catch(e){}
    setTimeout(async () => { const r = await tecComprobar(); const f = r.filter(x => x.estado === 'fallo').length; if(f) tecToast(acL(`🩺 La comprobación diaria ha encontrado ${f} fallo${f > 1 ? 's' : ''} técnico${f > 1 ? 's' : ''}.`, `🩺 La comprovació diària ha trobat ${f} error${f > 1 ? 's' : ''} tècnic${f > 1 ? 's' : ''}.`)); tecBadge(); }, 4000);
  }
}

// ← 01-intranet.js
async function tecBadge(){
  const el = document.getElementById('tec-nav-n'); if(!el || !tecPuede()) return;
  try { const { data, error } = await sb.rpc('errores_abiertos'); const n = error ? 0 : (data || 0);
    const antes = Number(el.textContent || 0); el.textContent = n; el.style.display = n ? '' : 'none';
    if(n > antes && antes >= 0 && el.dataset.visto === '1') tecToast(acL(`🩺 Nuevo fallo técnico apuntado (${n} abiertos).`, `🩺 Nou error tècnic apuntat (${n} oberts).`));
    el.dataset.visto = '1';
  } catch(e){}
}

// ← 01-intranet.js
function tecToast(txt){
  document.getElementById('tec-toast')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="tec-toast" id="tec-toast" role="status"><span>${escAttr(txt)}</span><button onclick="document.getElementById('tec-toast').remove();showScreen('tecnico');renderPanelTecnico()">${acL('Ver el panel', 'Veure el panell')}</button><button aria-label="${acL('Cerrar', 'Tancar')}" onclick="this.parentNode.remove()">✕</button></div>`);
  setTimeout(() => document.getElementById('tec-toast')?.remove(), 15000);
}

// ← 01-intranet.js
async function renderPanelTecnico(recomprobar){
  const c = document.getElementById('tecnico-content'); if(!c) return;
  if(!tecPuede()){ c.innerHTML = `<div class="empty-note">${acL('Solo para Soporte técnico.', 'Només per a Suport tècnic.')}</div>`; return; }
  const ca = LANG_I === 'ca', L = (es, cc) => ca ? cc : es;
  c.innerHTML = `<div class="placeholder">🩺 ${L('Comprobando el sistema…', 'Comprovant el sistema…')}</div>`;
  const res = (!window.__tec.res || recomprobar) ? await tecComprobar() : window.__tec.res;
  const er = await sb.from('errores_tecnicos').select('*').order('ultima', { ascending: false }).limit(300);
  const sinSQL = er.error && TEC_FALTA.test(er.error.message || '');
  const errores = er.data || [];
  const nF = res.filter(x => x.estado === 'fallo').length, nA = res.filter(x => x.estado === 'aviso').length, nOk = res.length - nF - nA;
  const abiertos = errores.filter(e => e.estado === 'abierto').length, revis = errores.filter(e => e.estado === 'revisando').length;
  const semaforo = nF ? ['rojo', '🔴', L('Hay fallos que arreglar', 'Hi ha errors per arreglar')] : (nA || abiertos ? ['ambar', '🟡', L('Funciona, con avisos', 'Funciona, amb avisos')] : ['verde', '🟢', L('Todo funciona bien', 'Tot funciona bé')]);
  const kpi = (ic, v, t) => `<div class="pj-kpi"><span class="pj-kpi-i">${ic}</span><span><strong>${v}</strong><small>${t}</small></span></div>`;
  const GR = { base: L('Básico', 'Bàsic'), sql: L('Instalación en Supabase (SQL)', 'Instal·lació a Supabase (SQL)'), arch: L('Carpetas de archivos', 'Carpetes d\'arxius'), fun: L('Funciones del servidor', 'Funcions del servidor'), web: L('Webs', 'Webs'), datos: L('Datos colgados', 'Dades penjades'), disp: L('Este dispositivo', 'Aquest dispositiu') };
  const fila = x => `<div class="tec-ck tec-${x.estado}"><span class="tec-ck-e" aria-hidden="true">${x.estado === 'ok' ? '✅' : x.estado === 'aviso' ? '⚠️' : '❌'}</span><span class="tec-ck-n">${x.ic} ${escAttr(x.nombre)}</span><span class="tec-ck-d">${escAttr(x.det || '')}</span></div>`;
  const grupos = Object.keys(GR).map(g => { const xs = res.filter(x => x.grupo === g); if(!xs.length) return ''; const mal = xs.filter(x => x.estado !== 'ok').length;
    return `<details class="tec-grp" ${mal ? 'open' : ''}><summary><strong>${GR[g]}</strong><span class="tec-grp-n ${xs.some(x => x.estado === 'fallo') ? 'rojo' : mal ? 'ambar' : 'verde'}">${xs.length - mal}/${xs.length}</span></summary>${xs.map(fila).join('')}</details>`; }).join('');
  const f = window.__tec.filtro;
  const lista = errores.filter(e => f === 'todos' || e.estado === f);
  const fd = d => new Date(d).toLocaleString(TI[LANG_I].localeFecha, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const est = { abierto: ['🔴', L('Abierto', 'Obert')], revisando: ['👀', L('Lo estoy mirando', 'L\'estic mirant')], resuelto: ['✅', L('Resuelto', 'Resolt')], ignorado: ['🙈', L('Ignorado', 'Ignorat')] };
  const tipoTx = { js: L('Fallo de la app', 'Error de l\'app'), red: L('Conexión', 'Connexió'), datos: L('Servidor', 'Servidor'), salud: L('Comprobación', 'Comprovació') };
  const tarjeta = e => `<article class="tec-err tec-err-${e.estado}">
      <div class="tec-err-top"><span class="tec-chip app-${e.app}">${e.app === 'acompanya' ? '📱 Logos Acompanya' : '🖥️ Intranet'}</span><span class="tec-chip">${tipoTx[e.tipo] || e.tipo}</span><span class="tec-chip">${est[e.estado][0]} ${est[e.estado][1]}</span><span class="tec-veces"><b>${e.veces}</b> ${e.veces === 1 ? L('vez', 'vegada') : L('veces', 'vegades')} · ${e.personas} ${e.personas === 1 ? L('persona', 'persona') : L('personas', 'persones')}</span></div>
      <h4>${escAttr(e.mensaje)}</h4>
      <p class="tec-err-m">${L('Primera', 'Primera')}: ${fd(e.primera)} · ${L('última', 'darrera')}: ${fd(e.ultima)}${e.pantalla ? ' · ' + L('pantalla', 'pantalla') + ' «' + escAttr(e.pantalla) + '»' : ''}${e.version ? ' · ' + escAttr(e.version) : ''}${e.incidencia_id ? ' · 🆘 ' + L('incidencia abierta', 'incidència oberta') : ''}</p>
      ${e.nota ? `<p class="tec-err-nota">📝 ${escAttr(e.nota)}${e.revisado_por ? ' — ' + escAttr(nombreTecnico(e.revisado_por) || e.revisado_por) : ''}</p>` : ''}
      ${e.detalle || e.navegador ? `<details class="tec-det"><summary>${L('Detalle técnico', 'Detall tècnic')}</summary><pre>${escAttr((e.detalle || '') + (e.navegador ? '\n\n' + e.navegador : ''))}</pre></details>` : ''}
      <div class="tec-acc">${e.estado !== 'revisando' && e.estado !== 'resuelto' ? `<button class="link-btn" onclick="tecEstado(${e.id},'revisando')">👀 ${L('Lo miro yo', 'M\'ho miro jo')}</button>` : ''}${e.estado !== 'resuelto' ? `<button class="link-btn" style="color:var(--good);" onclick="tecEstado(${e.id},'resuelto')">✅ ${L('Arreglado', 'Arreglat')}</button>` : `<button class="link-btn" onclick="tecEstado(${e.id},'abierto')">↩️ ${L('Volver a abrir', 'Tornar a obrir')}</button>`}${e.estado === 'abierto' ? `<button class="link-btn" style="color:#6B7280;" onclick="tecEstado(${e.id},'ignorado')">🙈 ${L('No es importante', 'No és important')}</button>` : ''}</div>
    </article>`;
  c.innerHTML = `
    <div class="pj-hero tec-hero tec-${semaforo[0]}">
      <div class="pj-hero-top"><span class="pj-ic">🩺</span><div class="pj-hero-t"><small>${L('Soporte técnico', 'Suport tècnic')} · ${L('comprobado', 'comprovat')} ${window.__tec.cuando ? window.__tec.cuando.toLocaleTimeString(TI[LANG_I].localeFecha, { hour: '2-digit', minute: '2-digit' }) : ''}</small><h2>${semaforo[1]} ${semaforo[2]}</h2>
        <p>${L('La intranet y Logos Acompanya apuntan solos cada fallo. Si un fallo se repite 3 veces, o falla una comprobación, se abre sola una incidencia técnica y te avisa.', 'La intranet i Logos Acompanya apunten sols cada error. Si un error es repeteix 3 vegades, o falla una comprovació, s\'obre sola una incidència tècnica i t\'avisa.')}</p></div></div>
      <div class="pj-kpis">${kpi('❌', nF, L('Comprobaciones que fallan', 'Comprovacions que fallen'))}${kpi('⚠️', nA, L('Avisos', 'Avisos'))}${kpi('✅', nOk, L('Todo bien', 'Tot bé'))}${kpi('🐞', abiertos + revis, L('Fallos apuntados sin cerrar', 'Errors apuntats sense tancar'))}</div>
      <div class="pj-acc"><button class="pj-btn" onclick="renderPanelTecnico(true)">🔄 ${L('Comprobar ahora', 'Comprovar ara')}</button><button class="pj-borrar" style="margin-left:0;" onclick="tecPrueba()">🧪 ${L('Probar el aviso', 'Provar l\'avís')}</button><button class="pj-borrar" style="margin-left:auto;" onclick="tecInforme()">⬇️ ${L('Informe en Excel', 'Informe en Excel')}</button></div>
    </div>
    <div class="tec-mfa ${MFA_PAUSADA ? 'pausa' : 'activa'}">
      <span class="tec-mfa-ic" aria-hidden="true">${MFA_PAUSADA ? '⏸️' : '🔐'}</span>
      <div><strong>${L('Verificación en dos pasos', 'Verificació en dos passos')}: ${MFA_PAUSADA ? L('EN PAUSA', 'EN PAUSA') : L('ACTIVA', 'ACTIVA')}</strong>
        <small>${MFA_PAUSADA ? L('Ahora se entra solo con correo y contraseña. Actívala cuando acabéis de revisar.', 'Ara s\'entra només amb correu i contrasenya. Activa-la quan acabeu de revisar.') : L('Quien tiene la app en el móvil pone el código al entrar.', 'Qui té l\'app al mòbil posa el codi en entrar.')}</small></div>
      ${(window.__staffYo || {}).es_soporte ? (MFA_PAUSADA ? `<button class="primary-btn" style="width:auto;margin:0 0 0 auto;background:#2E8B57;" onclick="mfaCambiarPausa(false)">🔐 ${L('Activar ahora', 'Activar ara')}</button>` : `<button class="link-btn" style="margin:0 0 0 auto;" onclick="mfaCambiarPausa(true)">⏸️ ${L('Poner en pausa', 'Posar en pausa')}</button>`) : ''}
    </div>
    <div class="tec-correo">
      <div><strong>📧 ${L('Correos de las citas', 'Correus de les cites')}</strong>
        <small>${L('Envía un correo de prueba a tu dirección y dice exactamente qué falla, si falla algo.', 'Envia un correu de prova a la teva adreça i diu exactament què falla, si falla alguna cosa.')}</small></div>
      <button class="primary-btn" style="width:auto;margin:0;" onclick="correoCitasPrueba(this)">✉️ ${L('Enviarme un correo de prueba', 'Envia\'m un correu de prova')}</button>
      <div id="tec-correo-res" aria-live="polite" style="flex-basis:100%;"></div>
    </div>
    <div class="tec-cols">
      <section><h3 class="pj-h">🧪 ${L('Comprobaciones', 'Comprovacions')}</h3>${grupos}</section>
      <section><h3 class="pj-h">🐞 ${L('Fallos apuntados solos', 'Errors apuntats sols')}</h3>
        ${sinSQL ? `<div class="info-box info-box-gold">${L('Para apuntar los fallos solos falta ejecutar el SQL-68 en Supabase.', 'Per apuntar els errors sols cal executar l\'SQL-68 a Supabase.')}</div>` : `
        <div class="canal-filtros">${[['abierto', L('Abiertos', 'Oberts'), abiertos], ['revisando', L('Mirándolos', 'Mirant-los'), revis], ['resuelto', L('Arreglados', 'Arreglats'), errores.filter(e => e.estado === 'resuelto').length], ['todos', L('Todos', 'Tots'), errores.length]].map(([k, t, n]) => `<button class="${f === k ? 'on' : ''}" onclick="window.__tec.filtro='${k}';renderPanelTecnico()">${t} (${n})</button>`).join('')}</div>
        ${lista.map(tarjeta).join('') || `<div class="empty-note">🎉 ${L('No hay fallos aquí.', 'No hi ha errors aquí.')}</div>`}`}
      </section>
    </div>`;
  try { c.insertAdjacentHTML('beforeend', hcRecuperacionHtml()); hcVersionesPintar(); } catch(e){}
  tecBadge();
}

// ← 01-intranet.js
async function tecEstado(id, estado){
  let nota = null;
  if(estado === 'resuelto'){ nota = prompt(acL('¿Qué se ha hecho para arreglarlo? (opcional, queda apuntado)', 'Què s\'ha fet per arreglar-ho? (opcional, queda apuntat)')); if(nota === null) return; }
  const cambios = { estado, revisado_por: String(CURRENT_USER.email).toLowerCase(), revisado_en: new Date().toISOString() };
  if(nota) cambios.nota = nota.slice(0, 2000);
  const { error } = await sb.from('errores_tecnicos').update(cambios).eq('id', id);
  if(error){ alert(error.message); return; }
  renderPanelTecnico();
}

// ← 01-intranet.js
function tecPrueba(){
  window.__tecPruebaN = (window.__tecPruebaN || 0) + 1;
  reportarFallo('js', acL('Prueba del panel técnico', 'Prova del panell tècnic') + ' ' + new Date().toLocaleTimeString() , acL('Fallo de prueba creado a mano desde el Panel técnico. Se puede marcar como arreglado.', 'Error de prova creat a mà des del Panell tècnic. Es pot marcar com a arreglat.'));
  setTimeout(() => renderPanelTecnico(), 1200);
}

// ← 01-intranet.js
async function tecInforme(){
  const res = window.__tec.res || [], { data } = await sb.from('errores_tecnicos').select('*').order('ultima', { ascending: false }).limit(1000);
  const cab = [acL('Tipo', 'Tipus'), acL('Qué', 'Què'), acL('Estado', 'Estat'), acL('Detalle', 'Detall'), acL('Veces', 'Vegades'), acL('Primera', 'Primera'), acL('Última', 'Darrera'), 'App', acL('Pantalla', 'Pantalla'), acL('Versión', 'Versió'), acL('Nota', 'Nota')];
  const filas = res.map(x => [acL('Comprobación', 'Comprovació'), x.nombre, x.estado, x.det || '', '', '', '', '', '', '', ''])
    .concat((data || []).map(e => [acL('Fallo', 'Error') + ' ' + e.tipo, e.mensaje, e.estado, (e.detalle || '').slice(0, 500), e.veces, new Date(e.primera).toLocaleString('es-ES'), new Date(e.ultima).toLocaleString('es-ES'), e.app, e.pantalla || '', e.version || '', e.nota || '']));
  await descargarXLSX(cab, filas, `Panel-tecnico_${isoLocal()}.xlsx`, acL('Panel técnico', 'Panell tècnic'));
}
;window.__modulosListos && window.__modulosListos('admin');
