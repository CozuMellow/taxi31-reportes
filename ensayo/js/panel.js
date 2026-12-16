/* ---------- DUEÑO ---------- */
function setupViews() {
  $('views').classList.remove('hide');
  $('views').onclick = e => { const v = e.target.closest('[data-view]')?.dataset.view; if (v) { location.hash = v === 'chofer' ? 'chofer' : ''; setView(v); } };
  window.addEventListener('hashchange', () => setView(location.hash === '#chofer' ? 'chofer' : 'dueno'));
  $('dFor').onclick = e => { const b = e.target.closest('[data-uid]'); if (b) { dUid = b.dataset.uid; dChosen = true; renderDriverPreview(); } };
  setView(location.hash === '#chofer' ? 'chofer' : 'dueno');
}
function setView(v) {
  isOwnerView = v === 'chofer';
  for (const b of $('views').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.view === v));
  $('vOwner').classList.toggle('hide', isOwnerView || !ownerReady);
  $('vDriver').classList.toggle('hide', !isOwnerView || !ownerReady);
  $('dPrev').classList.toggle('hide', !isOwnerView);
  $('sub').textContent = isOwnerView ? 'Vista de Marco (chofer)' : 'Panel de control de los reportes';
  if (isOwnerView) renderDriverPreview(); else { drawDaily(); drawWeek(); drawMes(); drawAno(); }
}
function renderDriverPreview() {
  const ids = chIds();
  $('dFor').classList.toggle('hide', ids.length < 2); $('dForL').classList.toggle('hide', ids.length < 2);
  if (!dChosen || !ids.includes(dUid)) dUid = ids[0];
  $('dFor').innerHTML = ids.map(id => `<button type="button" data-uid="${esc(id)}" aria-pressed="${id === dUid}">${esc(nm(id))}</button>`).join('');
  renderDriverList(); fillExisting();
}
let ownerReady = false, dChosen = false;
function startOwner(timer) {
  $('who').textContent = 'Fernando';
  $('sub').textContent = 'Panel de control de los reportes';
  db.collection('reportes').onSnapshot(snap => {
    if (!snap.metadata.fromCache) clearTimeout(timer);
    const ids = snap.docs.filter(d => d.exists).map(d => d.id);
    ids.forEach(watchDriver);
    Object.keys(unsubs).forEach(id => { if (!ids.includes(id)) { unsubs[id](); delete unsubs[id]; delete drivers[id]; } });
    estadoApp('');
    ownerReady = true;
    setView(isOwnerView ? 'chofer' : 'dueno');
    resolveNames().then(renderOwner);
  }, err => { clearTimeout(timer); estadoApp('No se pudieron cargar los reportes (' + err.code + ').'); });
  $('oDrv').onchange = () => { sel = $('oDrv').value; renderOwner(); };
  $('oMonth').onchange = renderTable;
  $('oYear').onchange = renderYear;
  $('oAdd').onclick = () => openEdit(null);
  $('oCsv').onclick = copyCsv;
  setupGastos();
  $('eCancel').onclick = closeEdit;
  $('ov').onclick = e => { if (e.target.id === 'ov') closeEdit(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeEdit(); $('ovFoto').classList.add('hide'); $('ovGasto').classList.add('hide'); } });
  $('fEdit').onsubmit = saveEdit;
  $('eNoGas').onchange = () => { if ($('eNoGas').checked) $('eGas').value = 0; };
  $('eGas').oninput = () => { if (parseFloat($('eGas').value) > 0) $('eNoGas').checked = false; };
  $('oAtr').onclick = e => { const b = e.target.closest('[data-atr]'); if (b) { const [uid, f] = b.dataset.atr.split('|'); openEdit(null, {uid, f}); } };
  $('eDel').onclick = delEdit;
  $('cms').onclick = async e => {
    const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } return; }
    const b = e.target.closest('[data-read]'); if (!b) return;
    const [uid, f] = b.dataset.read.split('|');
    b.disabled = true;
    try { await db.doc('reportes/' + uid + '/dias/' + f).update({leido: true}); } catch { b.disabled = false; }
  };
  $('oCuo').onchange = async e => {
    const i = e.target.closest('[data-cfecha]'); if (!i) return;
    const [uid, id] = i.dataset.cfecha.split('|'), f = i.value;
    if (!validDate(f) || f > today()) { i.classList.add('bad'); return; }
    i.classList.remove('bad'); i.disabled = true;
    try { await db.doc('reportes/' + uid + '/cuotas/' + id).update({fecha: f, fechaCorregida: new Date().toISOString()}); } catch { i.classList.add('bad'); }
    i.disabled = false;
  };
  $('oCuo').onclick = async e => {
    const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } return; }
    const v = e.target.closest('[data-cvis],[data-cvall]'), d = e.target.closest('[data-codel]');
    if (v) { v.disabled = true; const list = v.dataset.cvall ? Object.keys(drivers).flatMap(cuotasOf).filter(c => !c.visto).map(c => [c.uid, c.id]) : [v.dataset.cvis.split('|')];
      try { for (const [uid, id] of list) await db.doc('reportes/' + uid + '/cuotas/' + id).update({visto: true}); } catch { v.disabled = false; } return; }
    if (d) { if (d.dataset.sure !== '1') { d.dataset.sure = '1'; d.textContent = '¿Seguro?'; setTimeout(() => { d.dataset.sure = ''; d.textContent = 'Borrar'; }, 4000); return; }
      const [uid, id] = d.dataset.codel.split('|'); try { await db.doc('reportes/' + uid + '/cuotas/' + id).delete(); } catch {} }
  };
  $('oFix').onclick = async e => {
    const b = e.target.closest('[data-fixok],[data-fixall]'); if (!b) return;
    const list = b.dataset.fixall ? rows().filter(r => !r.revisado && r.cambios.length).map(r => [r.uid, r.f]) : [b.dataset.fixok.split('|')];
    b.disabled = true;
    try { for (const [uid, f] of list) await db.doc('reportes/' + uid + '/dias/' + f).update({revisado: true}); } catch { b.disabled = false; }
  };
  $('tAll').onclick = e => { const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } return; } const b = e.target.closest('[data-edit]'); if (b) { const [uid, f] = b.dataset.edit.split('|'); openEdit({uid, f}); } };
}
function watchDriver(id) {
  if (unsubs[id]) return;
  drivers[id] = drivers[id] || {days: {}};
  unsubs[id] = db.doc('reportes/' + id).collection('dias').onSnapshot(snap => {
    const days = {};
    snap.docs.forEach(d => { if (d.exists && validDate(d.id)) days[d.id] = d.data(); });
    drivers[id].days = days;
    renderOwner();
  }, () => {});
  watchAvisos(id, renderOwner);
  watchCuotas(id, renderOwner);
}
async function resolveNames() {
  const ids = Object.keys(drivers);
  if (!ids.length) return;
  try { const ps = await user.profiles(ids); ids.forEach(id => names[id] = id === me ? 'Fernando' : (ps[id]?.name || 'Marco')); } catch { ids.forEach(id => names[id] = names[id] || 'Marco'); }
}
const chIds = () => { const o = Object.keys(drivers).filter(id => id !== me); return o.length ? o : [me]; }; // solo choferes: Fernando no es chofer
const nm = id => names[id] || (id === me ? 'Fernando' : 'Marco');

function rows() {
  const out = [];
  for (const [uid, d] of Object.entries(drivers)) {
    if (sel !== 'all' && sel !== uid) continue;
    for (const [f, r] of Object.entries(d.days)) if (!libreOf(r)) out.push({uid, f, turno: !!r.turno, monto: +r.monto || 0, pesos: +r.pesos || 0, gas: +r.gasolina > 0 ? +r.gasolina : 0, gasFoto: typeof r.gasFoto === 'string' ? r.gasFoto : '', sinGas: !!r.sinGas && !(+r.gasolina > 0), cambios: Array.isArray(r.cambios) ? r.cambios.filter(c => c && typeof c === 'object' && c.antes && c.despues) : [], revisado: r.revisado !== false, tc: +r.tc || 0, eq: eqUsd(r.monto, r.pesos, r.tc), comentario: String(r.comentario || ''), leido: !!r.leido, fotos: Array.isArray(r.fotos) ? r.fotos.filter(x => typeof x === 'string' && /^[\w.~:@+-]+$/.test(x)).slice(0, 12) : [], pagado: !!r.pagado, pagadoEl: validDate(r.pagadoEl) ? r.pagadoEl : '', metodo: String(r.metodo || ''), detalle: r.detalle && r.detalle.efectivo && r.detalle.otro ? r.detalle : null});
  }
  return out.sort((a, b) => b.f.localeCompare(a.f));
}
function libres() {
  const out = [];
  for (const [uid, d] of Object.entries(drivers)) {
    if (sel !== 'all' && sel !== uid) continue;
    for (const [f, r] of Object.entries(d.days)) if (libreOf(r)) out.push({uid, f, libre: libreOf(r), comentario: String(r.comentario || ''), leido: !!r.leido, fotos: Array.isArray(r.fotos) ? r.fotos.filter(x => typeof x === 'string' && /^[\w.~:@+-]+$/.test(x)).slice(0, 12) : []});
  }
  return out.sort((a, b) => b.f.localeCompare(a.f));
}
const libCount = ls => { const c = {}; ls.forEach(l => c[l.libre] = (c[l.libre] || 0) + 1); return Object.keys(LIBRE).filter(k => c[k]).map(k => c[k] + ' ' + LIBRE[k].toLowerCase()).join(' · '); };
const sumBy = (rs, keyFn) => rs.reduce((m, r) => { const k = keyFn(r); m[k] = (m[k] || 0) + r.eq; return m; }, {});

function renderFerFix() {
  const box = $('oFer'), dias = Object.keys(drivers[me]?.days || {}), otros = Object.keys(drivers).filter(id => id !== me);
  box.classList.toggle('hide', !dias.length || !otros.length);
  if (!dias.length || !otros.length) return;
  box.innerHTML = `<h2 style="margin-bottom:4px">Registros a nombre de Fernando</h2><p class="note" style="margin-top:0">Hay ${dias.length} ${dias.length === 1 ? 'registro guardado' : 'registros guardados'} a tu nombre como si fueras chofer. Pásalos a ${esc(nm(otros[0]))} para que cuenten como suyos.</p><ul class="list">${dias.sort().reverse().map(f => { const x = drivers[me].days[f], ch = drivers[otros[0]]?.days?.[f]; return `<li><span class="rl"><span class="dt">${esc(nice(f))}</span>${ch ? `<span class="chips"><span class="ch c-bajo">${esc(nm(otros[0]))} ya tiene reporte este día</span></span>` : ''}</span><span class="num">${libreOf(x) ? libTag(libreOf(x)) : amtI(+x.monto || 0, +x.pesos || 0)}<br><button type="button" class="rowbtn" data-feredit="${esc(f)}" style="margin-top:4px">Abrir</button></span></li>`; }).join('')}</ul><p class="note">Los que chocan con un reporte de ${esc(nm(otros[0]))} no se pasan: ábrelos para borrarlos o corregirlos.</p><button type="button" class="pri" id="oFerB" style="max-width:320px">Pasarlos a ${esc(nm(otros[0]))}</button><p class="note" id="oFerM"></p>`;
  box.onclick = e => { const x = e.target.closest('[data-feredit]'); if (x) openEdit({uid: me, f: x.dataset.feredit}); };
  $('oFerB').onclick = async () => {
    const to = otros[0], b = $('oFerB'); b.disabled = true; let n = 0, ch = [];
    try {
      for (const f of Object.keys(drivers[me]?.days || {})) {
        const x = drivers[me].days[f];
        if (drivers[to]?.days?.[f]) { ch.push(nice(f)); continue; }
        const fotos = (Array.isArray(x.fotos) ? x.fotos : []).concat(typeof x.gasFoto === 'string' && x.gasFoto ? [x.gasFoto] : []).filter(y => typeof y === 'string' && y);
        for (const id of fotos) { const d = await db.doc('reportes/' + me + '/fotos/' + id).get(); if (d.exists) await db.doc('reportes/' + to + '/fotos/' + id).set(d.data()); }
        await db.doc('reportes/' + to + '/dias/' + f).set(x);
        await db.doc('reportes/' + me + '/dias/' + f).delete();
        for (const id of fotos) { try { await db.doc('reportes/' + me + '/fotos/' + id).delete(); } catch {} }
        n++;
      }
      $('oFerM').textContent = n + ' pasados a ' + nm(to) + '.' + (ch.length ? ' No se pasaron porque ' + nm(to) + ' ya tiene reporte esos días: ' + ch.join(', ') + '. Ábrelos en el récord para borrarlos o editarlos.' : '');
    } catch { $('oFerM').textContent = 'No se pudo terminar. Intenta otra vez.'; }
    b.disabled = false;
  };
}
function renderOwner() {
  if (isOwnerView) renderDriverPreview();
  const ids = chIds();
  renderFerFix();
  const opts = ['<option value="all">Todos</option>'].concat(ids.map(id => `<option value="${esc(id)}">${esc(nm(id))}</option>`));
  $('oDrv').innerHTML = opts.join('');
  if (sel !== 'all' && !ids.includes(sel)) sel = 'all';
  $('oDrv').value = sel;
  $('drvBar').firstElementChild.classList.toggle('hide', ids.length < 2);

  const rs = rows();
  const t = today(), wk = monday(t), mo = t.slice(0, 7);
  const byDay = sumBy(rs, r => r.f), byDayP = {}, byDayMx = {};
  rs.forEach(r => { if (r.pesos) { byDayP[r.f] = (byDayP[r.f] || 0) + (r.eq - r.monto); byDayMx[r.f] = (byDayMx[r.f] || 0) + r.pesos; } });
  const wkRows = rs.filter(r => r.f >= wk && r.f <= t), moRows = rs.filter(r => r.f.startsWith(mo));
  const sumE = a => a.reduce((s, r) => s + r.eq, 0), sumU = a => a.reduce((s, r) => s + r.monto, 0), wkTot = sumE(wkRows), moTot = sumE(moRows);
  const sumP = a => a.reduce((s, r) => s + r.pesos, 0);
  const prevWk = addDays(wk, -7), prevWkSame = addDays(t, -7);
  const prevTot = sumE(rs.filter(r => r.f >= prevWk && r.f <= prevWkSame));
  const moDays = Object.keys(byDay).filter(f => f.startsWith(mo));
  const avg = moDays.length ? moTot / moDays.length : 0;
  const low = moRows.filter(isLow).length;
  const first = rs.length ? rs[rs.length - 1].f : t;
  let start = mo + '-01'; if (first > start) start = first;
  const ls = libres(), libSet = new Set(ls.map(l => l.f)), libMo = ls.filter(l => l.f.startsWith(mo) && l.f <= t);
  let missing = 0, elapsed = 0, libN = 0, expected = 0;
  for (let f = start; f <= t; f = addDays(f, 1)) { if (!byDay[f] && libSet.has(f)) { libN++; continue; } elapsed++; expected += minFor(f); if (!byDay[f]) missing++; }
  const gasMo = moRows.reduce((s, r) => s + r.gas, 0), gasWk = wkRows.reduce((s, r) => s + r.gas, 0), gasN = moRows.filter(r => r.gas).length;
  const libHoy = ls.find(l => l.f === t);
  const todayAmt = byDay[t];
  const delta = wkTot - prevTot;
  const pend = rs.filter(r => !r.pagado), pendTot = sumU(pend), pendP = sumP(pend), pendN = pend.length;
  const cuoP = sumC((sel === 'all' ? ids : [sel]).flatMap(cuotasPend));
  renderDueOwner(rs, pend, pendTot, pendP - cuoP, cuoP);
  renderFixes(rs, ids.length > 1);
  { const all = (sel === 'all' ? ids : [sel]).flatMap(cuotasOf).sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado)), yy = t.slice(0, 4);
    const mC = all.filter(c => c.fecha.startsWith(mo)), yC = all.filter(c => c.fecha.startsWith(yy)), nuevas = all.filter(c => !c.visto).length;
    $('cuKpis').innerHTML = [['Este mes · ' + MES[+mo.slice(5) - 1], money(sumC(mC)) + ' MXN', mC.length + (mC.length === 1 ? ' cuota' : ' cuotas')], ['Año ' + yy, money(sumC(yC)) + ' MXN', (n => n + (n === 1 ? ' semanal' : ' semanales'))(yC.filter(c => c.tipo === 'semanal').length) + ' · ' + yC.filter(c => c.tipo === 'defuncion').length + ' por defunción'], ['Por descontar', money(cuoP) + ' MXN', 'se restan en la próxima entrega']]
      .map(([l, v, x]) => `<div class="kpi"><span class="l">${esc(l)}</span><b>${esc(v).replace(/ (MXN)/g, '<small class="cu"> $1</small>')}</b><span class="s">${esc(x)}</span></div>`).join('');
    $('oCuo').innerHTML = (nuevas > 1 ? '<li><span class="note">' + nuevas + ' cuotas nuevas</span><button type="button" class="rowbtn" data-cvall="1">Marcar todas como vistas</button></li>' : '') + (all.length ? all.slice(0, 12).map(c => `<li class="culi ${c.visto ? '' : 'cunew'}">${c.foto ? `<button type="button" class="thb" data-foto="${esc(c.uid)}|${esc(c.foto)}" aria-label="Ver foto de la nota"><img class="th" alt=""></button>` : ''}<span class="cut">${c.visto ? '' : '<span class="tag">nueva</span> '}${esc(CUOTAS[c.tipo].n)}${ids.length > 1 ? ' · ' + esc(nm(c.uid)) : ''}${c.nota ? ' · <span class="note">' + esc(c.nota) + '</span>' : ''}<label class="cuf"><span class="note">Fecha del pago</span><input type="date" value="${esc(c.fecha)}" max="${today()}" data-cfecha="${esc(c.uid)}|${esc(c.id)}" aria-label="Fecha del pago"></label><span class="note">${c.descontada ? 'Descontada' + (c.descontadaEl ? ' el ' + esc(nice(c.descontadaEl)) : '') : 'Por descontar'}</span></span><span class="num">−${esc(money(c.monto))} MXN ${c.visto ? '' : `<button type="button" class="rowbtn" data-cvis="${esc(c.uid)}|${esc(c.id)}">Visto</button>`} <button type="button" class="rowbtn" data-codel="${esc(c.uid)}|${esc(c.id)}">Borrar</button></span></li>`).join('') : '<li class="note">Cuando Marco registre una cuota (semanal $350 o defunción $150) aparecerá aquí.</li>'); loadThumbs($('oCuo')); }

  if (!rs.length) {
    $('kpis').innerHTML = `<div class="kpi main" style="grid-column:1/-1"><span class="l">Todavía no hay reportes</span><b>$0</b><span class="s">Mándale a Marco su liga (abajo, en “Liga de Marco”). Cuando envíe su primer reporte aparecerá aquí al instante. También puedes registrar uno tú con “+ Registrar un reporte”.</span></div>`;
  } else {
    const todayRows = rs.filter(r => r.f === t), prevRows = rs.filter(r => r.f >= prevWk && r.f <= prevWkSame), nMo = moDays.length || 1;
    const two = (u, p) => [money(u) + ' USD', (p < 0 ? '−' + money(-p) : money(p)) + ' MXN'];
    const dl = (d, cur) => (d >= 0 ? '▲ ' : '▼ ') + money(Math.abs(d)) + ' ' + cur;
    const tur = moRows.filter(r => r.turno).sort((a, b) => a.f.localeCompare(b.f));
    $('kpis').innerHTML = [
      ['main', 'Por cobrar', two(pendTot, pendP - cuoP), (cuoP ? 'pesos ya con −' + money(cuoP) + ' MXN de cuotas · ' : '') + (pendN ? pendN + (pendN === 1 ? ' día' : ' días') + ' sin entregar · próxima entrega ' + nextDueText() : 'Todo entregado ✓')],
      ['', 'Hoy', todayRows.length ? two(sumU(todayRows), sumP(todayRows)) : [libHoy ? LIBRE[libHoy.libre] : '—'], todayRows.length ? (todayRows.some(isLow) ? 'Abajo del mínimo' : 'Reporte recibido') : libHoy ? 'Marco avisó que hoy no trabaja' : 'Aún no llega el reporte'],
      ['', 'Esta semana', two(sumU(wkRows), sumP(wkRows)), dl(sumU(wkRows) - sumU(prevRows), 'USD') + ' · ' + dl(sumP(wkRows) - sumP(prevRows), 'MXN') + ' vs. la semana pasada a esta altura'],
      ['', 'Este mes · ' + MES[+mo.slice(5) - 1], two(sumU(moRows), sumP(moRows)), 'Mínimo esperado: ' + money(expected) + ' USD' + (libN ? ' (sin contar ' + libN + (libN === 1 ? ' día' : ' días') + ' de descanso o incapacidad)' : '')],
      ['', 'Promedio diario del mes', two(sumU(moRows) / nMo, sumP(moRows) / nMo), moDays.length + ' días con reporte'],
      ['', 'Días abajo del mínimo', [String(low)], 'en ' + MES[+mo.slice(5) - 1] + ' · mínimo actual ' + money(MIN)],
      ['', 'Días sin reporte', [String(missing)], 'en ' + MES[+mo.slice(5) - 1] + ', hasta hoy, sin avisar'],
      ['', 'Descanso e incapacidad', [String(libMo.length)], libMo.length ? libCount(libMo) + ' en ' + MES[+mo.slice(5) - 1] : 'ninguno en ' + MES[+mo.slice(5) - 1]],
      ['', 'Días de turno', tur.length ? two(sumU(tur), sumP(tur)) : ['0'], tur.length ? tur.length + (tur.length === 1 ? ' día' : ' días') + ' en ' + MES[+mo.slice(5) - 1] + ': ' + tur.map(r => nice(r.f)).join(', ') : 'ninguno en ' + MES[+mo.slice(5) - 1]],
      ['', 'Gasolina del mes', [money(gasMo) + ' MXN'], (gasN ? gasN + (gasN === 1 ? ' día con carga' : ' días con carga') + ' · ' : '') + money(gasWk) + ' MXN esta semana']
    ].map(([c, l, v, s]) => `<div class="kpi ${c}"><span class="l">${esc(l)}</span>${v.map(x => `<b class="${v.length > 1 ? 'kv' : ''}">${esc(x).replace(/ (USD|MXN)/g, '<small class="cu"> $1</small>')}</b>`).join('')}<span class="s">${esc(s)}</span></div>`).join('');
  }

  daily = []; for (let i = 29; i >= 0; i--) { const f = addDays(t, -i); const dr = rs.filter(r => r.f === f); daily.push({f, rep: dr.length > 0, lib: (ls.find(l => l.f === f) || {}).libre || '', u: sumU(dr), mx: sumP(dr), pe: sumE(dr) - sumU(dr), low: dr.length > 0 && dr.every(isLow), tur: dr.some(r => r.turno)}); }
  weeks = []; for (let i = 11; i >= 0; i--) { const w = addDays(wk, -7 * i); const wr = rs.filter(r => r.f >= w && r.f <= addDays(w, 6)); weeks.push({f: w, u: sumU(wr), mx: sumP(wr), pe: sumE(wr) - sumU(wr)}); }
  const iniMin = rs.length && rs[rs.length - 1].f > INICIO ? rs[rs.length - 1].f : INICIO;
  const expMin = (a, b) => { let x = 0; for (let f = a < iniMin ? iniMin : a; f <= b && f <= t; f = addDays(f, 1)) if (byDay[f] || !libSet.has(f)) x += minFor(f); return x; };
  mons = []; for (let i = 11; i >= 0; i--) { const d = parse(t.slice(0, 8) + '01'); d.setMonth(d.getMonth() - i); const k = ymd(d).slice(0, 7), kp = (+k.slice(0, 4) - 1) + k.slice(4), mr = rs.filter(r => r.f.startsWith(k));
    mons.push({k, i: d.getMonth(), exp: expMin(k + '-01', k + '-31'), u: sumU(mr), mx: sumP(mr), pe: sumE(mr) - sumU(mr), prev: sumE(rs.filter(r => r.f.startsWith(kp))), n: mr.length}); }
  const ysAll = [...new Set(rs.map(r => r.f.slice(0, 4)).concat(t.slice(0, 4)))].sort().slice(-6);
  anos = ysAll.map(y => { const yr = rs.filter(r => r.f.startsWith(y)); return {y, exp: expMin(y + '-01-01', y + '-12-31'), u: sumU(yr), mx: sumP(yr), pe: sumE(yr) - sumU(yr), n: yr.length}; });
  drawDaily(); drawWeek(); drawMes(); drawAno();
  allByDay = byDay; allByDayP = byDayP; allByDayMx = byDayMx;
  renderYear();
  renderEgresos();
  renderAtrasados();

  const months = {};
  rs.forEach(r => { const k = r.f.slice(0, 7), m = months[k] = months[k] || {u: 0, p: 0, g: 0, d: new Set()}; m.u += r.monto; m.p += r.pesos; m.g += r.gas; m.d.add(r.f); });
  const mk = Object.keys(months).sort().reverse();
  resRows = rs; renderResumen();

  const mSel = $('oMonth'), cur = mSel.value;
  const mOpts = (mk.length ? mk : [mo]);
  mSel.innerHTML = mOpts.map(k => `<option value="${k}">${esc(monthName(k))}</option>`).join('') + '<option value="all">Todo</option>';
  mSel.value = cur && (mOpts.includes(cur) || cur === 'all') ? cur : mOpts[0];
  renderTable();

  const cms = rs.filter(r => r.comentario || r.fotos.length).concat(ls).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 60);
  $('cms').innerHTML = cms.length ? cms.map(r => `<div class="cm ${r.leido ? '' : 'new'}"><div class="note">${esc(nice(r.f))}${ids.length > 1 ? ' · ' + esc(nm(r.uid)) : ''} · ${r.libre ? libTag(r.libre) + ' no trabajó' : esc(amt(r.monto, r.pesos))}</div>${r.comentario ? `<p>${esc(r.comentario)}</p>` : ''}${r.fotos.length ? `<div class="thumbs" style="margin:6px 0 8px">${r.fotos.map(id => `<button type="button" class="thb" data-foto="${esc(r.uid)}|${esc(id)}" aria-label="Ver foto"><img class="th" alt=""></button>`).join('')}</div>` : ''}${r.leido ? '<span class="note">Leído</span>' : `<button class="rowbtn" data-read="${esc(r.uid)}|${esc(r.f)}">Marcar como leído</button>`}</div>`).join('') : '<p class="note">Cuando Marco escriba algo, mande fotos del taxi o avise un día de descanso o incapacidad, lo verás aquí.</p>';
  loadThumbs($('cms'));
}
function fmtWhen(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('es-MX', {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); }
function diffTxt(c) {
  const a = c.antes, d = c.despues, out = [];
  if (LIBRE[a.libre] || LIBRE[d.libre]) out.push(`<div>Día: <s>${esc(LIBRE[a.libre] || 'Reporte')}</s> → <strong>${esc(LIBRE[d.libre] || 'Trabajó')}</strong></div>`);
  if ((+a.monto || 0) !== (+d.monto || 0) || (+a.pesos || 0) !== (+d.pesos || 0)) out.push(`<div>Cantidad: <s>${esc(amt(+a.monto || 0, +a.pesos || 0))}</s> → <strong>${esc(amt(+d.monto || 0, +d.pesos || 0))}</strong></div>`);
  if ((+a.gasolina || 0) !== (+d.gasolina || 0)) out.push(`<div>Gasolina: <s>${esc(money(+a.gasolina || 0))}</s> → <strong>${esc(money(+d.gasolina || 0))} MXN</strong></div>`);
  if (String(a.comentario || '') !== String(d.comentario || '')) out.push(`<div>Comentario: ${a.comentario ? '<s>' + esc(a.comentario) + '</s> → ' : ''}<strong>${d.comentario ? esc(d.comentario) : '(lo borró)'}</strong></div>`);
  if (!!a.turno !== !!d.turno) out.push(`<div>De turno: <strong>${d.turno ? 'Sí' : 'No'}</strong></div>`);
  if (+c.fotos > 0) out.push(`<div>Agregó ${+c.fotos} ${+c.fotos === 1 ? 'foto' : 'fotos'}</div>`);
  return out.join('');
}
function renderFixes(rs, multi) {
  const pend = rs.filter(r => !r.revisado && r.cambios.length);
  $('oFix').classList.toggle('hide', !pend.length);
  if (!pend.length) { $('oFix').innerHTML = ''; return; }
  $('oFix').innerHTML = `<div class="card fixc"><div class="toolbar" style="justify-content:space-between;margin:0 0 8px"><h2 style="margin:0">✎ Marco corrigió ${pend.length === 1 ? 'un reporte' : pend.length + ' reportes'}</h2>${pend.length > 1 ? '<button type="button" class="rowbtn" data-fixall="1">Marcar todo como visto</button>' : ''}</div>` +
    pend.map(r => { const c = r.cambios[r.cambios.length - 1]; return `<div class="cm new"><div><strong>Reporte del ${esc(nice(r.f))}</strong>${multi ? ' · ' + esc(nm(r.uid)) : ''} <span class="note">· corregido el ${esc(fmtWhen(c.en))}</span></div>${diffTxt(c)}${c.pagado ? '<div class="warn" style="margin-top:4px">Ojo: ese día ya estaba marcado como entregado.</div>' : ''}<button type="button" class="rowbtn" style="margin-top:8px" data-fixok="${esc(r.uid)}|${esc(r.f)}">Visto</button></div>`; }).join('') + '</div>';
}
let daily = [], weeks = [], allByDay = {}, allByDayP = {}, allByDayMx = {}, yearData = null;

function renderTable() {
  const m = $('oMonth').value, multi = Object.keys(drivers).length > 1;
  const rs = rows().filter(r => m === 'all' || r.f.startsWith(m)), ls = libres().filter(r => (m === 'all' || r.f.startsWith(m)));
  const all = rs.concat(ls).sort((a, b) => b.f.localeCompare(a.f));
  const tot = rs.reduce((s, r) => s + r.monto, 0), totP = rs.reduce((s, r) => s + r.pesos, 0), totG = rs.reduce((s, r) => s + r.gas, 0);
  $('tAll').innerHTML = `<thead><tr><th>Fecha</th>${multi ? '<th>Chofer</th>' : ''}<th class="num">Cantidad</th><th class="num">Gasolina</th><th>Entregado</th><th>Comentario</th><th></th></tr></thead><tbody>` +
    (all.length ? all.map(r => r.libre ? `<tr><td class="${isSun(r.f) ? 'sun' : ''}">${esc(nice(r.f))}</td>${multi ? `<td>${esc(nm(r.uid))}</td>` : ''}<td class="num">${libTag(r.libre)}</td><td class="num"></td><td></td><td class="cCm">${r.comentario ? "💬 " + esc(r.comentario) : ""}</td><td class="num"><button class="rowbtn" data-edit="${esc(r.uid)}|${esc(r.f)}">Editar</button></td></tr>` : `<tr><td class="${isSun(r.f) ? 'sun' : ''}">${esc(nice(r.f))}</td>${multi ? `<td>${esc(nm(r.uid))}</td>` : ''}<td class="num ${isLow(r) ? 'low' : ''}">${amtI(r.monto, r.pesos)}${isLow(r) ? ' <span class="tag">bajo</span>' : ''}${r.turno ? ' ' + turTag : ''}${r.cambios.length ? ` <span class="tag fix" title="${esc(r.cambios.map(c => fmtWhen(c.en) + ': ' + amt(+c.antes.monto || 0, +c.antes.pesos || 0) + ' → ' + amt(+c.despues.monto || 0, +c.despues.pesos || 0)).join('\n'))}">corregido</span>` : ''}</td><td class="num">${r.gas ? '<span class="cGas">⛽ ' + esc(money(r.gas)) + ' MXN</span>' : r.sinGas ? '<span class="note">No cargó</span>' : ''}${r.gasFoto ? ` <button type="button" class="thb gth" data-foto="${esc(r.uid)}|${esc(r.gasFoto)}" aria-label="Ver recibo de gasolina"><img class="th" alt=""></button>` : ''}</td><td>${r.pagado ? `<span class="ch c-ok">💵 Entregado · ${esc(r.metodo || 'Sí')}${r.pagadoEl ? ' · ' + esc(nice(r.pagadoEl)) : ''}</span>` : '<span class="ch c-pend">⏳ Por entregar</span>'}</td><td class="cCm">${r.comentario ? "💬 " + esc(r.comentario) : ""}</td><td class="num"><button class="rowbtn" data-edit="${esc(r.uid)}|${esc(r.f)}">Editar</button></td></tr>`).join('') +
      `<tr><td><strong>Total</strong></td>${multi ? '<td></td>' : ''}<td class="num"><strong>${esc(amt(tot, totP))}</strong></td><td class="num">${totG ? '<strong>' + esc(money(totG)) + ' MXN</strong>' : ''}</td><td></td><td class="note">${rs.length} reportes${ls.length ? ' · ' + esc(libCount(ls)) : ''}</td><td></td></tr>` : '<tr><td colspan="7" class="note">No hay reportes en este periodo.</td></tr>') + '</tbody>';
  loadThumbs($('tAll'));
}




