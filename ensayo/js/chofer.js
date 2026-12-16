/* ---------- CHOFER ---------- */
let dUid = null, isOwnerView = false, amOwner = false;
function initDriverUI() {
  $('dDate').value = today();
  $('dDate').max = today();
  $('cFoto').onchange = async () => {
    const f = $('cFoto').files[0], tipo = cuoTipo; $('cFoto').value = ''; cuoTipo = null; if (!f || !tipo) return;
    const fecha = today(), uid = dUid || me;
    const bs = $('dCuo').querySelectorAll('[data-cuota]'); bs.forEach(x => x.disabled = true);
    $('cMsg').innerHTML = '<div class="note">Guardando ' + esc(CUOTAS[tipo].n.toLowerCase()) + '…</div>';
    try {
      const img = await shrink(f, 1800);
      if (!img) { $('cMsg').innerHTML = '<div class="warn">La foto es muy pesada. Prueba otra vez.</div>'; }
      else {
        const now = new Date().toISOString(), foto = fecha + '_nota_' + Math.random().toString(36).slice(2, 9);
        await db.doc('reportes/' + uid + '/fotos/' + foto).set({img, fecha, creado: now, tipo: 'nota-sindicato'});
        await db.doc('reportes/' + uid).collection('cuotas').add({tipo, monto: CUOTAS[tipo].m, fecha, foto, creado: now, por: me, descontada: false, visto: isOwnerView});
        $('cMsg').innerHTML = `<div class="ok">✓ ${esc(CUOTAS[tipo].n)} de ${esc(money(CUOTAS[tipo].m))} MXN registrada. Se descuenta en tu próxima entrega.</div>`;
      }
    } catch { $('cMsg').innerHTML = '<div class="warn">No se pudo registrar. Intenta otra vez.</div>'; }
    bs.forEach(x => x.disabled = false);
  };
  let cSure = false;
  $('dCuo').onclick = async e => {
    const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } return; }
    const del = e.target.closest('[data-cdel]');
    if (del) { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '¿Seguro?'; setTimeout(() => { del.dataset.sure = ''; del.textContent = 'Borrar'; }, 4000); return; }
      try { await db.doc('reportes/' + (dUid || me) + '/cuotas/' + del.dataset.cdel).delete(); } catch { $('cMsg').innerHTML = '<div class="warn">No se pudo borrar.</div>'; } return; }
    const b = e.target.closest('[data-cuota]'); if (!b) return;
    const tipo = b.dataset.cuota, fecha = today(), uid = dUid || me;
    if (tipo === 'semanal' && !cSure) {
      const wk = monday(fecha), ya = cuotasOf(uid).find(c => c.tipo === 'semanal' && c.fecha >= wk && c.fecha <= addDays(wk, 6));
      if (ya) { cSure = true; $('cMsg').innerHTML = `<div class="warn">Ya registraste la cuota semanal el ${esc(nice(ya.fecha))}. Si de verdad pagaste otra, toca otra vez.</div>`; setTimeout(() => cSure = false, 6000); return; }
    }
    cSure = false; $('cMsg').innerHTML = '';
    cuoTipo = tipo; const i = $('cFoto');
    if (b.dataset.cfuente === 'cam') i.setAttribute('capture', 'environment'); else i.removeAttribute('capture');
    i.click();
  };
  $('dAmt').oninput = checkMin; $('dPes').oninput = checkMin;
  $('cUsd').oninput = () => calcFrom('usd'); $('cMxn').oninput = () => calcFrom('mxn');
  $('dRec').onclick = e => { if (e.target.closest('[data-rec]')) { $('dDate').value = today(); fillExisting(); setModo('rep'); $('fDriver').scrollIntoView({behavior: 'smooth', block: 'start'}); } };
  setInterval(() => { if (dUid) renderRec(); }, 60000);
  $('dModo').onclick = e => { const b = e.target.closest('[data-modo]'); if (b) { setModo(b.dataset.modo); $('dMsg').innerHTML = ''; } };
  $('dTurT').onclick = e => { const b = e.target.closest('[data-tur]'); if (b) setTurno(b.dataset.tur === 'si'); };
  $('dLibT').onclick = e => { const b = e.target.closest('[data-lib]'); if (b) setLib(b.dataset.lib); };
  $('dList').onclick = async e => {
    const ir = e.target.closest('[data-ir]');
    if (ir) { $('dDate').value = ir.dataset.ir; fillExisting(); $('fDriver').scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
    const b = e.target.closest('[data-libdel]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Quitar'; }, 4000); return; }
    b.disabled = true;
    try { await db.doc('reportes/' + (dUid || me) + '/dias/' + b.dataset.libdel).delete(); lastFilled = ''; fillExisting(); } catch { b.disabled = false; b.textContent = 'No se pudo'; }
  };
  for (const el of [$('dAmt'), $('dPes'), $('dGas'), $('cUsd'), $('cMxn')]) { el.onfocus = () => el.select(); el.onblur = () => { if (el.value === '') el.value = 0; }; }
  $('dDate').onchange = fillExisting;
  $('fDriver').onsubmit = sendDriver;
  $('dFoto').onchange = addFotos;
  $('dGasFoto').onchange = async () => {
    const f = $('dGasFoto').files[0]; $('dGasFoto').value = ''; if (!f) return;
    gasBusy = true; $('dGasPrev').innerHTML = '<span class="note">Preparando foto…</span>';
    try { pendGas = await shrink(f); } catch { pendGas = null; }
    gasBusy = false; renderGas(); if (!pendGas) $('dGasPrev').innerHTML = '<span class="warn">No se pudo abrir la foto. Prueba con otra.</span>';
  };
  $('dGasSel').onclick = e => { const b = e.target.closest('[data-gs]'); if (!b) return; gasSel = b.dataset.gs; if (gasSel === 'no') { $('dGas').value = 0; pendGas = null; renderGas(); } gasSelUI(); };
  $('dGasPrev').onclick = e => {
    if (e.target.closest('[data-rmgas]')) { pendGas = null; renderGas(); return; }
    const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } }
  };
  /* fotos: botón de cámara y botón de galería */
  const CAM_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/></svg>', GAL_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8.5" r="1.5"/></svg>';
  const fotoPar = id => {
    const inp = $(id), lab = document.querySelector('label.fotobtn[for="' + id + '"]'); if (!inp || !lab) return;
    const cam = document.createElement('input'); cam.type = 'file'; cam.accept = 'image/*'; cam.setAttribute('capture', 'environment'); cam.className = 'vh'; cam.id = id + 'Cam';
    cam.onchange = () => { if (cam.files.length) { inp.files = cam.files; inp.dispatchEvent(new Event('change')); } cam.value = ''; };
    const cl = document.createElement('label'); cl.htmlFor = cam.id; cl.className = 'fotobtn'; cl.innerHTML = CAM_I + 'Cámara';
    const pair = document.createElement('div'); pair.className = 'fotopair'; lab.replaceWith(pair);
    lab.innerHTML = GAL_I + 'Galería'; pair.append(cam, cl, lab);
  };
  fotoPar('dFoto'); fotoPar('gFoto'); fotoPar('aCap'); fotoPar('dGasFoto');
  $('aCap').onchange = async () => {
    const f = $('aCap').files[0]; $('aCap').value = ''; if (!f) return;
    capBusy = true; $('payMsg').innerHTML = '<div class="note">Preparando captura…</div>';
    try { capImg = await shrink(f, 1800); $('payMsg').innerHTML = capImg ? '' : '<div class="warn">La imagen es muy pesada. Prueba recortándola.</div>'; }
    catch { capImg = null; $('payMsg').innerHTML = '<div class="warn">No se pudo abrir la imagen. Prueba con otra captura.</div>'; }
    capBusy = false; renderCap();
  };
  $('aCapPrev').onclick = e => { if (e.target.closest('[data-rmcap]')) { capImg = null; renderCap(); } };
  $('dThumbs').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { pendFotos.splice(+b.dataset.rm, 1); renderPend(); } };
  $('fotoClose').onclick = () => $('ovFoto').classList.add('hide');
  $('ovFoto').onclick = e => { if (e.target.id === 'ovFoto') $('ovFoto').classList.add('hide'); };
  $('fAviso').onsubmit = async e => {
    e.preventDefault();
    const pendD = Object.values(drivers[dUid]?.days || {}).filter(r => !r.pagado && !libreOf(r)), monto = pendD.reduce((s, r) => s + (+r.monto || 0), 0), pesos = pendD.reduce((s, r) => s + (+r.pesos || 0), 0);
    $('aOk').disabled = true;
    try {
      if (capBusy) { $('payMsg').innerHTML = '<div class="note">Espera, se está preparando la captura…</div>'; $('aOk').disabled = false; return; }
      if (!capImg) { $('payMsg').innerHTML = '<div class="warn">Adjunta la captura de la transferencia para que Fernando pueda revisarla.</div>'; $('aOk').disabled = false; return; }
      const uid = dUid || me, now = new Date().toISOString();
      let comprobante = null;
      if (capImg) { comprobante = today() + '_cap_' + Math.random().toString(36).slice(2, 9); $('payMsg').innerHTML = '<div class="note">Subiendo captura…</div>'; await db.doc('reportes/' + uid + '/fotos/' + comprobante).set({img: capImg, fecha: today(), creado: now, tipo: 'comprobante'}); }
      await db.doc('reportes/' + uid).collection('avisos').add({monto, pesos, metodo: 'Transferencia', ref: '', comprobante, fecha: today(), creado: now, por: me, estado: null});
      capImg = null; renderCap();
      $('payMsg').innerHTML = '<div class="ok">Aviso guardado en el ensayo. Puedes revisarlo en el panel.</div>';
    } catch { $('payMsg').innerHTML = '<div class="warn">No se pudo enviar el aviso. Intenta otra vez.</div>'; }
    $('aOk').disabled = false;
  };
}
function startDriver(timer) {
  $('who').textContent = 'Chofer';
  $('sub').textContent = 'Hola, Marco. Envía tu reporte de hoy';
  initDriverUI();
  dUid = me;
  if (me) { watchAvisos(me, renderDriverList); watchCuotas(me, renderDriverList); }
  if (!me) { clearTimeout(timer); estadoApp('No se pudo identificar tu cuenta. Vuelve a abrir la página.'); return; }
  const col = db.doc('reportes/' + me).collection('dias');
  col.onSnapshot(snap => {
    if (!snap.metadata.fromCache) clearTimeout(timer);
    estadoApp('');
    $('vDriver').classList.remove('hide');
    const days = {};
    snap.docs.forEach(d => { if (d.exists && validDate(d.id)) days[d.id] = d.data(); });
    drivers[me] = {...drivers[me], days};
    renderDriverList();
    fillExisting();
  }, err => { clearTimeout(timer); estadoApp('No se pudieron cargar tus reportes (' + err.code + '). Pide a Fernando una liga nueva.'); $('vDriver').classList.remove('hide'); });
}
function watchCuotas(uid, after) {
  return db.doc('reportes/' + uid).collection('cuotas').onSnapshot(snap => {
    const cu = {};
    snap.docs.forEach(d => { if (d.exists) cu[d.id] = d.data(); });
    drivers[uid] = {...(drivers[uid] || {days: {}}), cuotas: cu};
    after();
  }, () => {});
}
function watchAvisos(uid, after) {
  return db.doc('reportes/' + uid).collection('avisos').onSnapshot(snap => {
    const av = {};
    snap.docs.forEach(d => { if (d.exists) av[d.id] = d.data(); });
    drivers[uid] = {...(drivers[uid] || {days: {}}), avisos: av};
    after();
  }, () => {});
}
function checkMin() {
  const v = parseFloat($('dAmt').value) || 0, p = parseFloat($('dPes').value) || 0;
  const sun = isSun($('dDate').value), mn = minDe($('dDate').value);
  for (const el of $('dWarn').querySelectorAll('.minv')) el.textContent = money(mn);
  $('dWarn').classList.toggle('hide', sun || dTurno || !(v || p) || eqUsd(v, p) >= mn);
  $('dSun').classList.toggle('hide', !sun);
}
let lastFilled = '', dModo = 'rep', dLib = 'descanso', dTurno = false;
function setTurno(v) {
  dTurno = !!v;
  for (const b of $('dTurT').querySelectorAll('[data-tur]')) b.setAttribute('aria-pressed', String((b.dataset.tur === 'si') === dTurno));
  checkMin();
}
function setModo(m) {
  dModo = m === 'libre' ? 'libre' : 'rep';
  for (const b of $('dModo').querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', String(b.dataset.modo === dModo));
  $('dLib').classList.toggle('hide', dModo !== 'libre'); $('dRep').classList.toggle('hide', dModo === 'libre');
  $('dTur').classList.toggle('hide', dModo === 'libre');
  const lim = addDays(today(), LIB_MAX);
  $('dDate').max = dModo === 'libre' ? lim : today();
  if (dModo === 'rep' && $('dDate').value > today()) { $('dDate').value = today(); fillExisting(); }
  $('dHasta').min = $('dDate').value; $('dHasta').max = lim;
  if (!validDate($('dHasta').value) || $('dHasta').value < $('dDate').value) $('dHasta').value = $('dDate').value;
  setLib(dLib);
}
function setLib(t) {
  dLib = LIBRE[t] ? t : 'descanso';
  for (const b of $('dLibT').querySelectorAll('[data-lib]')) b.setAttribute('aria-pressed', String(b.dataset.lib === dLib));
  const ex = drivers[dUid]?.days?.[$('dDate').value];
  $('dComL').innerHTML = dModo === 'libre' && dLib === 'otro' ? 'Motivo <span class="note">(escríbelo aquí)</span>' : 'Comentario o sugerencia <span class="note">(opcional)</span>';
  $('dSend').textContent = dModo === 'libre' ? 'Marcar como ' + (dLib === 'otro' ? 'día sin trabajar' : LIBRE[dLib].toLowerCase()) : (ex && !libreOf(ex) ? 'Corregir reporte de ese día' : 'Enviar reporte');
}
function fillExisting() {
  const f = $('dDate').value, ex = drivers[dUid]?.days?.[f], lib = libreOf(ex);
  const key = dUid + '|' + f + '|' + (ex ? lib + ex.monto + '/' + (ex.pesos || 0) + '/' + (ex.gasolina || 0) + ex.comentario + !!ex.turno + !!ex.pagado : '');
  if (key === lastFilled) return;
  lastFilled = key; pendGas = null; renderGas(); gasSel = ex && !lib && ex.sinGas ? 'no' : 'si'; gasSelUI();
  $('dAmt').value = 0; $('dPes').value = 0; $('dGas').value = 0; $('dCom').value = '';
  $('dHasta').value = f;
  setTurno(!lib && ex?.turno);
  if (lib) { dLib = lib; setModo('libre'); }
  else if (ex || f > today()) setModo(f > today() ? 'libre' : 'rep');
  else setModo(dModo);
  $('dMsg').innerHTML = lib ? `<div class="ok">Marcaste el ${esc(nice(f))} como <strong>${esc(LIBRE[lib].toLowerCase())}</strong>${ex.comentario ? ': “' + esc(ex.comentario) + '”' : ''}. Si sí trabajaste, toca “Trabajé” y envía tu reporte.</div>`
    : ex ? `<div class="ok">Ya enviaste el reporte del ${esc(nice(f))}: ${esc(amt(+ex.monto || 0, +ex.pesos || 0))}${+ex.gasolina ? ' · gasolina ' + esc(money(+ex.gasolina)) + ' MXN' : ex.sinGas ? ' · sin cargar gasolina' : ''}. Si te equivocaste, escribe las cantidades correctas y toca “Corregir”.</div>` : '';
  if(ex?.pagado) $('dMsg').textContent='Este reporte ya se liquidó. Solo el dueño puede corregirlo desde el panel.';
  checkMin();
}
async function sendLibre() {
  const uid = dUid || me, desde = $('dDate').value, h0 = $('dHasta').value, hasta = validDate(h0) && h0 > desde ? h0 : desde;
  const tipo = dLib, comentario = $('dCom').value.trim(), msg = $('dMsg'), lim = addDays(today(), LIB_MAX);
  if (!validDate(desde) || desde > lim || hasta > lim) { msg.innerHTML = `<div class="warn">Elige una fecha válida (puede ser hasta ${LIB_MAX} días adelante).</div>`; return; }
  const dias = []; for (let f = desde; f <= hasta && dias.length < 32; f = addDays(f, 1)) dias.push(f);
  if (dias.length > 31) { msg.innerHTML = '<div class="warn">Marca máximo 31 días a la vez.</div>'; return; }
  if (tipo === 'otro' && !comentario) { msg.innerHTML = '<div class="warn">Escribe el motivo en el comentario.</div>'; $('dCom').focus(); return; }
  if (pendBusy) { msg.innerHTML = '<div class="note">Espera, se están preparando las fotos…</div>'; return; }
  const days = drivers[uid]?.days || {};
  const conRep = dias.filter(f => days[f] && !libreOf(days[f])), libres = dias.filter(f => !conRep.includes(f));
  if (!libres.length) { const r = days[desde]; msg.innerHTML = `<div class="warn">${dias.length === 1 ? `El ${esc(nice(desde))} ya tiene reporte de ${esc(amt(+r.monto || 0, +r.pesos || 0))}. Si ese día no trabajaste, pídele a Fernando que lo borre.` : 'Todos esos días ya tienen reporte.'}</div>`; return; }
  $('dSend').disabled = true;
  try {
    const now = new Date().toISOString(), nuevas = [];
    for (const img of pendFotos) { const id = libres[0] + '_' + Math.random().toString(36).slice(2, 9); msg.innerHTML = `<div class="note">Subiendo foto ${nuevas.length + 1} de ${pendFotos.length}…</div>`; await db.doc('reportes/' + uid + '/fotos/' + id).set({img, fecha: libres[0], creado: now}); nuevas.push(id); }
    for (const f of libres) {
      const prev = days[f], fotos = (Array.isArray(prev?.fotos) ? prev.fotos : []).concat(f === libres[0] ? nuevas : []);
      const igual = prev && prev.libre === tipo && String(prev.comentario || '') === comentario && !(f === libres[0] && nuevas.length);
      await db.doc('reportes/' + uid + '/dias/' + f).set({libre: tipo, monto: 0, pesos: 0, gasolina: 0, tc: null, comentario, fecha: f, fotos, cambios: Array.isArray(prev?.cambios) ? prev.cambios : [], revisado: prev?.revisado ?? true, creado: prev?.creado || now, editado: prev ? now : null, por: me, leido: isOwnerView ? true : (igual ? !!prev.leido : false), pagado: false, pagadoEl: null, metodo: null});
    }
    await db.doc('reportes/' + uid).set({ultimo: libres[0], actualizado: now});
    lastFilled = ''; pendFotos = []; renderPend();
    const nom = tipo === 'otro' ? 'día sin trabajar' : LIBRE[tipo].toLowerCase();
    msg.innerHTML = `<div class="ok">¡Listo! ${libres.length === 1 ? 'El ' + esc(nice(libres[0])) + ' quedó' : esc(libres.length) + ' días (del ' + esc(nice(libres[0])) + ' al ' + esc(nice(libres[libres.length - 1])) + ') quedaron'} marcados como ${esc(nom)}.${conRep.length ? ' No se cambi' + (conRep.length === 1 ? 'ó el ' : 'aron ') + esc(conRep.map(nice).join(', ')) + ' porque ya ' + (conRep.length === 1 ? 'tiene' : 'tienen') + ' reporte.' : ''}</div>`;
  } catch (err) {
    msg.innerHTML = `<div class="warn">${err.code === 'invalid_argument' ? 'No tienes permiso para enviar. Pide a Fernando una liga nueva.' : 'No se pudo guardar. Intenta otra vez.'}</div>`;
  }
  $('dSend').disabled = false;
}
async function sendDriver(e) {
  e.preventDefault();
  if (dModo === 'libre') return sendLibre();
  const rawU = parseFloat($('dAmt').value), rawP = parseFloat($('dPes').value), fecha = $('dDate').value, comentario0 = $('dCom').value.trim();
  const exPrev = drivers[dUid || me]?.days?.[fecha], keepAmt = exPrev && !(rawU > 0) && !(rawP > 0);
  const rawG = gasSel === 'no' ? 0 : parseFloat($('dGas').value), prevOk = exPrev && !libreOf(exPrev);
  const gasolina = gasSel === 'no' ? 0 : rawG > 0 ? Math.round(rawG * 100) / 100 : (prevOk ? +exPrev.gasolina || 0 : 0); // en 0 conserva la gasolina ya enviada
  const sinGas = gasSel === 'no' ? true : (gasSel === 'si' || rawG > 0) ? false : !!(prevOk && exPrev.sinGas);
  const comentario = comentario0 || (exPrev && !libreOf(exPrev) ? String(exPrev.comentario || '') : '');
  const pesos = keepAmt ? (+exPrev.pesos || 0) : (rawP > 0 ? rawP : 0), monto = keepAmt ? (+exPrev.monto || 0) : (rawU > 0 ? rawU : 0);
  const msg = $('dMsg');
  if (exPrev?.pagado) { msg.textContent='Reporte liquidado. Solicita la corrección al dueño.'; return; }
  if (!(monto >= 0)) { msg.innerHTML = '<div class="warn">Escribe la cantidad que reportas.</div>'; $('dAmt').focus(); return; }
  if (!validDate(fecha) || fecha > today()) { msg.innerHTML = '<div class="warn">Elige una fecha válida (hoy o antes).</div>'; return; }
  if (pendBusy || gasBusy) { msg.innerHTML = '<div class="note">Espera, se están preparando las fotos…</div>'; return; }
  if (eqUsd(monto, pesos, drivers[dUid || me]?.days?.[fecha]?.pesos === pesos ? drivers[dUid || me]?.days?.[fecha]?.tc : 0) < (dTurno || isSun(fecha) ? 0 : minDe(fecha)) && !comentario) { msg.innerHTML = '<div class="warn">Como es menos del mínimo de ' + money(minDe(fecha)) + ' USD, escribe el motivo en el comentario.</div>'; $('dCom').focus(); return; }
  const turno = dTurno;
  $('dSend').disabled = true;
  try {
    const uid = dUid || me, prev = drivers[uid]?.days?.[fecha];
    const now = new Date().toISOString();
    const nuevas = [];
    for (const img of pendFotos) { const id = fecha + '_' + Math.random().toString(36).slice(2, 9); msg.innerHTML = `<div class="note">Subiendo foto ${nuevas.length + 1} de ${pendFotos.length}…</div>`; await db.doc('reportes/' + uid + '/fotos/' + id).set({img, fecha, creado: now}); nuevas.push(id); }
    const fotos = (Array.isArray(prev?.fotos) ? prev.fotos : []).concat(nuevas);
    let gasFoto = prev && !libreOf(prev) && typeof prev.gasFoto === 'string' ? prev.gasFoto : null; const gasNueva = !!pendGas;
    if (sinGas) gasFoto = null;
    if (pendGas && !sinGas) { const id = fecha + '_gas_' + Math.random().toString(36).slice(2, 9); msg.innerHTML = '<div class="note">Subiendo recibo de gasolina…</div>'; await db.doc('reportes/' + uid + '/fotos/' + id).set({img: pendGas, fecha, creado: now, tipo: 'gasolina'}); gasFoto = id; }
    const prevCambios = Array.isArray(prev?.cambios) ? prev.cambios : [];
    const cambio = prev && !isOwnerView && (libreOf(prev) || (+prev.monto || 0) !== monto || (+prev.pesos || 0) !== pesos || (+prev.gasolina || 0) !== gasolina || String(prev.comentario || '') !== comentario || !!prev.turno !== turno || nuevas.length)
      ? {en: now, antes: {turno: !!prev.turno, libre: libreOf(prev) || null, monto: +prev.monto || 0, pesos: +prev.pesos || 0, gasolina: +prev.gasolina || 0, comentario: String(prev.comentario || '')}, despues: {turno, monto, pesos, gasolina, comentario}, fotos: nuevas.length, pagado: !!prev.pagado} : null;
    const cambios = cambio ? prevCambios.concat(cambio).slice(-10) : prevCambios, revisado = cambio ? false : (prev?.revisado ?? true);
    await db.doc('reportes/' + uid + '/dias/' + fecha).set({turno, cambios, revisado, fotos, gasFoto, monto, pesos, gasolina, sinGas, tc: pesos ? (prev?.pesos === pesos && +prev?.tc >= 1 ? +prev.tc : TC) : null, comentario, fecha, creado: prev?.creado || now, editado: prev ? now : null, por: me, leido: isOwnerView ? true : (prev && !libreOf(prev) && prev.comentario === comentario ? !!prev.leido : false), pagado: !!prev?.pagado, pagadoEl: prev?.pagadoEl || null, metodo: prev?.metodo || null});
    await db.doc('reportes/' + uid).set({ultimo: fecha, actualizado: now});
    lastFilled = '';
    pendFotos = []; renderPend(); pendGas = null;
    msg.innerHTML = `<div class="ok">¡Listo! Reporte del ${esc(nice(fecha))} guardado en el ensayo: ${esc(amt(monto, pesos))}${gasolina ? ' · gasolina ' + esc(money(gasolina)) + ' MXN' : sinGas ? ' · sin cargar gasolina' : ''}${gasNueva && !sinGas ? ' con recibo' : ''}${nuevas.length ? ' con ' + nuevas.length + (nuevas.length === 1 ? ' foto' : ' fotos') : ''}.</div>`;
  } catch (err) {
    msg.innerHTML = `<div class="warn">${err.code === 'invalid_argument' ? 'No tienes permiso para enviar. Pide a Fernando una liga nueva.' : 'No se pudo enviar. Intenta otra vez.'}</div>`;
  }
  $('dSend').disabled = false;
}
const INICIO = '2026-12-13'; // Marco empezó a entregar reportes este día
const REC_DESDE = 18, REC_LIMITE = 22; // aviso desde las 6 pm; el reporte va antes de las 10 pm
function renderRec() {
  const el = $('dRec'), now = new Date(), h = now.getHours() + now.getMinutes() / 60, hoy = drivers[dUid]?.days?.[today()];
  if (hoy || h < REC_DESDE) { el.classList.add('hide'); return; }
  const late = h >= REC_LIMITE, min = Math.max(0, Math.round((REC_LIMITE - h) * 60)), q = min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min';
  el.classList.remove('hide'); el.classList.toggle('late', late);
  el.innerHTML = late
    ? '<b>Aún falta tu reporte de hoy</b><span>Todavía puedes enviarlo.</span><button type="button" class="pri" data-rec="1">Enviar reporte de hoy</button>'
    : `<b>Recuerda enviar tu reporte de hoy antes de las 10 pm</b><span>Te quedan <strong>${esc(q)}</strong>.</span><button type="button" class="pri" data-rec="1">Enviar reporte de hoy</button>`;
}
function renderDriverList() {
  renderRec();
  renderDueDriver();
  const cu = cuotasOf(dUid).slice(0, 6);
  $('cList').innerHTML = cu.length ? cu.map(c => `<li class="culi">${c.foto ? `<button type="button" class="thb" data-foto="${esc(c.uid)}|${esc(c.foto)}" aria-label="Ver foto de la nota"><img class="th" alt=""></button>` : ''}<span class="cut">${esc(CUOTAS[c.tipo].n)}${c.nota ? ' · <span class="note">' + esc(c.nota) + '</span>' : ''}<br><span class="note">${c.descontada ? 'Descontada' + (c.descontadaEl ? ' el ' + esc(nice(c.descontadaEl)) : '') : 'Se descuenta en la próxima entrega'}</span></span><span class="num">−${esc(money(c.monto))} MXN${c.descontada || !amOwner ? '' : ` <button type="button" class="rowbtn" data-cdel="${esc(c.id)}">Borrar</button>`}</span></li>`).join('') : '';
  loadThumbs($('cList'));
  const av = Object.entries(drivers[dUid]?.avisos || {}).sort((a, b) => String(b[1].creado).localeCompare(String(a[1].creado))).slice(0, 3);
  $('dAvisos').innerHTML = av.map(([, a]) => `<li><span>${esc(a.metodo || 'Transferencia')} · ${validDate(a.fecha) ? esc(nice(a.fecha)) : ''} <span class="note">${a.comprobante ? '· con captura ' : ''}${a.estado === 'confirmado' ? '' : a.estado === 'descartado' ? '· no confirmado' : '· esperando confirmación'}</span></span><span class="num">${a.estado === 'confirmado' ? '<span class="pill">Recibido ✓</span>' : ''}</span></li>`).join('');
  const all = drivers[dUid]?.days || {}, t = today();
  // descansos ya marcados a futuro, y luego hoy y los 6 días anteriores (null = sin reporte)
  // los días antes de que Marco empezara (INICIO) sin reporte no se muestran
  const days = Object.entries(all).filter(([f]) => f > t).sort((a, b) => b[0].localeCompare(a[0])).concat(Array.from({length: 7}, (_, i) => { const f = addDays(t, -i); return [f, all[f] || null]; }).filter(([f, d]) => d || f >= INICIO));
  const tarde = f => f < t || new Date().getHours() >= REC_LIMITE, nAtr = days.filter(([f, d]) => !d && tarde(f)).length;
  $('dAtr').innerHTML = nAtr ? `<div class="warn" style="margin:0 0 10px">⚠ Tienes ${nAtr === 1 ? 'un reporte atrasado' : nAtr + ' reportes atrasados'}. Toca “Reportar” para enviarlo${nAtr === 1 ? '' : 's'}.</div>` : '';
  $('dList').innerHTML = days.length ? days.map(([f, d]) => !d ? `<li class="${tarde(f) ? 'atr' : ''}"><span class="rl"><span class="dt ${isSun(f) ? 'sun' : ''}">${esc(nice(f))}</span><span class="chips">${tarde(f) ? '<span class="ch c-bajo">⚠ Atrasado</span>' : '<span class="ch c-nog">⏳ Pendiente · antes de las 10 pm</span>'}</span></span><span class="num"><button type="button" class="rowbtn${tarde(f) ? ' atrB' : ''}" data-ir="${esc(f)}">Reportar</button></span></li>` : libreOf(d) ? `<li><span class="rl"><span class="dt ${isSun(f) ? 'sun' : ''}">${esc(nice(f))}</span><span class="chips">${libTag(libreOf(d))}</span>${d.comentario ? '<span class="note">' + esc(d.comentario) + '</span>' : ''}</span><span class="num"><button type="button" class="rowbtn" data-libdel="${esc(f)}">Quitar</button></span></li>` : `<li class="rep"><span class="dt ${isSun(f) ? 'sun' : ''}" style="font-weight:800;font-size:16px">${esc(nice(f))}</span><span class="u">${+d.monto || !+d.pesos ? esc(money(+d.monto || 0)) + '<small>USD</small>' : ''}</span><span class="chips"><span class="ch c-nog">✓ Enviado</span>${d.pagado ? `<span class="ch c-ok">💵 Entregado${d.metodo ? ' · ' + esc(d.metodo) : ''}${validDate(d.pagadoEl) ? ' · ' + esc(nice(d.pagadoEl)) : ''}</span>` : '<span class="ch c-pend">⏳ Por entregar</span>'}${repChips(d)}</span><span class="p">${+d.pesos ? esc(money(+d.pesos)) + '<small>MXN</small>' : ''}</span></li>`).join('') : '<li class="note">Aún no has enviado reportes.</li>';
}

