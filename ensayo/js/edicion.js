/* ---------- editar / registrar (dueño) ---------- */
let editing = null;
function eTipoUI() {
  const lib = $('eTipo').value !== 'rep';
  $('eMoney').classList.toggle('hide', lib); $('ePaidL').classList.toggle('hide', lib);
  $('eDate').max = lib ? addDays(today(), LIB_MAX) : today();
}
function openEdit(ref, preset) {
  $('eTipo').onchange = eTipoUI;
  editing = ref;
  const ids = chIds(); if (ref && !ids.includes(ref.uid)) ids.push(ref.uid);
  $('eDrvL').classList.toggle('hide', ids.length < 2); $('eDrvB').classList.toggle('hide', ids.length < 2);
  $('eDrv').innerHTML = ids.map(id => `<option value="${esc(id)}">${esc(nm(id))}</option>`).join('');
  $('eMsg').textContent = '';
  const drvB = () => { $('eDrvB').innerHTML = ids.map(id => `<button type="button" data-uid="${esc(id)}" aria-pressed="${id === $('eDrv').value}">${esc(nm(id))}</button>`).join(''); };
  $('eDrvB').onclick = e => { const b = e.target.closest('[data-uid]'); if (b) { $('eDrv').value = b.dataset.uid; drvB(); } };
  if (ref) {
    const r = drivers[ref.uid].days[ref.f];
    $('eTitle').textContent = 'Editar reporte';
    $('eDrv').value = ref.uid; $('eDate').value = ref.f; $('eTipo').value = libreOf(r) || 'rep'; $('eAmt').value = +r.monto || 0; $('ePes').value = +r.pesos || 0; $('eGas').value = +r.gasolina || 0; $('eNoGas').checked = !libreOf(r) && !!r.sinGas && !(+r.gasolina > 0); $('eCom').value = r.comentario || ''; $('eTur').checked = !!r.turno; $('ePaid').checked = !!r.pagado;
    $('eDrv').disabled = false; $('eDate').disabled = true; $('eDel').classList.remove('hide');
  } else {
    $('eTitle').textContent = 'Registrar un reporte';
    $('eDrv').value = preset?.uid || (sel !== 'all' ? sel : (Object.keys(drivers).find(id => id !== me) || me));
    $('eDate').value = preset?.f || today(); $('eTipo').value = 'rep'; $('eAmt').value = 0; $('ePes').value = 0; $('eGas').value = 0; $('eNoGas').checked = false; $('eCom').value = ''; $('ePaid').checked = false; $('eTur').checked = false;
    $('eDrv').disabled = $('eDate').disabled = false; $('eDel').classList.add('hide');
  }
  drvB(); eTipoUI();
  $('ov').classList.remove('hide'); ($('eTipo').value === 'rep' ? $('eAmt') : $('eCom')).focus();
}
function closeEdit() { $('ov').classList.add('hide'); editing = null; }
async function saveEdit(e) {
  e.preventDefault();
  const uid = $('eDrv').value, f = $('eDate').value, rawP = parseFloat($('ePes').value), pesos = rawP > 0 ? rawP : 0, rawU = parseFloat($('eAmt').value), monto = rawU > 0 ? rawU : 0, comentario = $('eCom').value.trim();
  if (!(monto >= 0)) { $('eMsg').textContent = 'Escribe una cantidad.'; return; }
  const tipo = $('eTipo').value, lib = LIBRE[tipo] ? tipo : '', rawG = parseFloat($('eGas').value), gasolina = rawG > 0 ? rawG : 0;
  if (!validDate(f) || f > (lib ? addDays(today(), LIB_MAX) : today())) { $('eMsg').textContent = 'Elige una fecha válida.'; return; }
  const mover = !!editing && uid !== editing.uid, prev = mover ? drivers[editing.uid]?.days?.[editing.f] : drivers[uid]?.days?.[f];
  if (!editing && prev) { $('eMsg').textContent = 'Ya hay un reporte ese día; usa “Editar” en el récord.'; return; }
  if (mover && drivers[uid]?.days?.[f]) { $('eMsg').textContent = nm(uid) + ' ya tiene un reporte ese día. Borra uno de los dos o edita el de ' + nm(uid) + '.'; return; }
  const now = new Date().toISOString();
  const fotoIds = mover ? (Array.isArray(prev?.fotos) ? prev.fotos : []).concat(typeof prev?.gasFoto === 'string' ? [prev.gasFoto] : []).filter(x => typeof x === 'string' && x) : [];
  try {
    if (mover) { // pasar el reporte a otro chofer: primero se copian sus fotos
      $('eMsg').textContent = 'Pasando el reporte a ' + nm(uid) + '…';
      for (const id of fotoIds) { const d = await db.doc('reportes/' + editing.uid + '/fotos/' + id).get(); if (d.exists) await db.doc('reportes/' + uid + '/fotos/' + id).set(d.data()); }
    }
    const quitarViejo = async () => { if (!mover) return; await db.doc('reportes/' + editing.uid + '/dias/' + editing.f).delete(); for (const id of fotoIds) { try { await db.doc('reportes/' + editing.uid + '/fotos/' + id).delete(); } catch {} } };
    if (lib) {
      await db.doc('reportes/' + uid + '/dias/' + f).set({libre: lib, monto: 0, pesos: 0, gasolina: 0, tc: null, comentario, fecha: f, fotos: Array.isArray(prev?.fotos) ? prev.fotos : [], cambios: Array.isArray(prev?.cambios) ? prev.cambios : [], revisado: true, creado: prev?.creado || now, editado: prev ? now : null, por: me, leido: true, pagado: false, pagadoEl: null, metodo: null});
      if (!drivers[uid]) await db.doc('reportes/' + uid).set({ultimo: f, actualizado: now});
      await quitarViejo(); closeEdit(); return;
    }
    const pagado = $('ePaid').checked;
    await db.doc('reportes/' + uid + '/dias/' + f).set({turno: $('eTur').checked, cambios: Array.isArray(prev?.cambios) ? prev.cambios : [], revisado: true, fotos: Array.isArray(prev?.fotos) ? prev.fotos : [], gasFoto: !libreOf(prev) && typeof prev?.gasFoto === 'string' ? prev.gasFoto : null, sinGas: gasolina > 0 ? false : $('eNoGas').checked, monto, pesos, gasolina, tc: pesos ? (prev?.pesos === pesos && +prev?.tc >= 1 ? +prev.tc : TC) : null, comentario, fecha: f, creado: prev?.creado || now, editado: prev ? now : null, por: me, leido: true, pagado, pagadoEl: pagado ? (prev?.pagadoEl || today()) : null, metodo: pagado ? (prev?.metodo || 'Efectivo') : null, detalle: pagado ? (prev?.detalle ?? null) : null});
    if (!drivers[uid]) await db.doc('reportes/' + uid).set({ultimo: f, actualizado: now});
    await quitarViejo(); closeEdit();
  } catch { $('eMsg').textContent = 'No se pudo guardar. Intenta otra vez.'; }
}
async function delEdit() {
  if (!editing) return;
  const b = $('eDel');
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Borrar'; }, 4000); return; }
  b.dataset.sure = ''; b.textContent = 'Borrar';
  try { await db.doc('reportes/' + editing.uid + '/dias/' + editing.f).delete(); closeEdit(); } catch { $('eMsg').textContent = 'No se pudo borrar.'; }
}
async function copyCsv() {
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const all = rows().concat(libres()).sort((a, b) => a.f.localeCompare(b.f));
  const csv = ['fecha,chofer,tipo,dolares,pesos,gasolina,comentario'].concat(all.map(r => [r.f, q(nm(r.uid)), q(r.libre ? LIBRE[r.libre] : 'Reporte'), r.libre ? 0 : r.monto, r.libre ? 0 : r.pesos, r.libre ? 0 : r.gas, q(r.comentario)].join(','))).join('\n');
  try { await navigator.clipboard.writeText(csv); $('oCsvMsg').textContent = 'Copiado. Pégalo en Excel o Google Sheets.'; }
  catch { $('oCsvMsg').textContent = 'Tu navegador no permitió copiar.'; }
  setTimeout(() => $('oCsvMsg').textContent = '', 4000);
}
