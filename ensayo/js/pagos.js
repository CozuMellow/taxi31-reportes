/* ---------- entregas y datos de pago ---------- */
function nextDue(from) { let f = from || today(); for (let i = 0; i < 7; i++) { if (ENTREGA.includes(parse(f).getDay())) return f; f = addDays(f, 1); } return f; }
function nextDueText() { const n = nextDue(); return n === today() ? 'hoy' : nice(n); }
function renderDueDriver() {
  const days = drivers[dUid]?.days || {};
  const pend = Object.entries(days).filter(([, r]) => !r.pagado && !libreOf(r));
  const tot = pend.reduce((s, [, r]) => s + (+r.monto || 0), 0), totP = pend.reduce((s, [, r]) => s + (+r.pesos || 0), 0), cuo = sumC(cuotasPend(dUid));
  const n = nextDue(), isToday = n === today(), d = parse(n);
  $('dDue').innerHTML = `<div class="cal">${isToday ? 'HOY' : esc(DIA[d.getDay()])}<b>${d.getDate()}</b>${esc(MES[d.getMonth()].slice(0, 3))}</div>
    <div><strong>${isToday ? 'Hoy es día de entrega de reporte' : 'Próxima entrega de reporte: ' + esc(nice(n))}</strong></div>
    <div class="big">${esc(amt(tot, totP - cuo))} <span class="note" style="font:500 15px Barlow,sans-serif">por entregar${pend.length ? ' · ' + pend.length + (pend.length === 1 ? ' día' : ' días') : ''}</span></div>${cuo ? `<div class="note">Reportes: ${esc(amt(tot, totP))} · menos cuotas del sindicato: −${esc(money(cuo))} MXN</div>` : ''}
    <div class="note">Las entregas son los <strong>lunes y jueves</strong>, en efectivo o por transferencia.</div>`;
}
function renderDueOwner(rs, pend, pendTot, pendP, cuoP) {
  const groups = {};
  rs.filter(r => r.pagado).forEach(r => { const k = (r.pagadoEl || r.f) + '|' + r.metodo + '|' + r.uid; const g = groups[k] = groups[k] || {f: r.pagadoEl || r.f, m: r.metodo, uid: r.uid, det: r.detalle, s: 0, p: 0, n: 0}; g.s += r.monto; g.p += r.pesos; g.n++; });
  const hist = Object.values(groups).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 8);
  const multi = Object.keys(drivers).length > 1, n = nextDue();
  const avs = [];
  for (const [uid, d] of Object.entries(drivers)) if (sel === 'all' || sel === uid) for (const [id, a] of Object.entries(d.avisos || {})) if (!a.estado) avs.push({uid, id, ...a});
  avs.sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
  $('oDue').innerHTML = (avs.length ? avs.map(a => `<div class="cm new" style="margin-bottom:10px"><div><strong>${esc(nm(a.uid))} avisa que te hizo un${a.metodo === 'Depósito' ? ' depósito' : 'a transferencia'}</strong></div><div class="note">${(+a.monto > 0 || +a.pesos > 0) ? 'Tenía pendiente ' + esc(amt(+a.monto || 0, +a.pesos || 0)) + ' · revisa el monto en la captura' : 'Revisa el monto en la captura'}</div><div class="note">${validDate(a.fecha) ? esc(nice(a.fecha)) : ''}${a.ref ? ' · ' + esc(a.ref) : ''}</div>${typeof a.comprobante === 'string' && /^[\w.~:@+-]+$/.test(a.comprobante) ? `<div class="thumbs" style="margin:8px 0 0"><button type="button" class="thb" data-foto="${esc(a.uid)}|${esc(a.comprobante)}" aria-label="Ver captura de la transferencia"><img class="th" alt=""></button><span class="note" style="align-self:center">Toca la captura para verla en grande</span></div>` : '<div class="note">Sin captura</div>'}<div class="row" style="margin-top:8px"><button type="button" class="rowbtn" data-avdesc="${esc(a.uid)}|${esc(a.id)}">No me llegó</button><button type="button" class="rowbtn" style="background:var(--y);color:#fff;border-color:var(--y)" data-avok="${esc(a.uid)}|${esc(a.id)}">Ya me llegó · registrar</button></div></div>`).join('') : '') + `<div class="kpi" style="margin-bottom:12px"><span class="l">${n === today() ? 'Hoy es día de entrega' : 'Próxima entrega: ' + esc(nice(n))}</span><b>${esc(amt(pendTot, pendP))}</b>${cuoP ? `<span class="s">Ya se restaron ${esc(money(cuoP))} MXN de cuotas del sindicato</span>` : ''}<span class="s">${pend.length ? 'pendiente de ' + pend.length + (pend.length === 1 ? ' día' : ' días') + ' (desde el ' + esc(nice(pend[pend.length - 1].f)) + ')' : 'No hay nada pendiente'}</span></div>` +
    '<h3 style="font-size:18px;margin:6px 0 4px">Últimas entregas</h3><ul class="list">' +
    (hist.length ? hist.map(g => `<li><span>${esc(nice(g.f))} · ${esc(g.m || 'Entregado')}${multi ? ' · ' + esc(nm(g.uid)) : ''} <span class="note">(${g.n} ${g.n === 1 ? 'día' : 'días'})</span>${g.det ? `<br><span class="note">efectivo ${esc(amt(+g.det.efectivo.usd || 0, +g.det.efectivo.mxn || 0))} · ${esc(String(g.det.otro.metodo || '').toLowerCase())} ${esc(amt(+g.det.otro.usd || 0, +g.det.otro.mxn || 0))}</span>` : ''}</span><span class="num"><strong>${esc(amt(g.s, g.p))}</strong></span></li>`).join('') : '<li class="note">Cuando registres una entrega aparecerá aquí.</li>') + '</ul>';
  loadThumbs($('oDue'));
}
let pago = null;
const PAYF = [['beneficiario', 'Beneficiario', true], ['clabe', 'CLABE', true], ['institucion', 'Institución', true], ['celular', 'Celular (Dimo)', true], ['nota', 'Nota', false]];
function renderPay() {
  const html = pago && PAYF.some(([k]) => pago[k]) ? PAYF.filter(([k]) => pago[k]).map(([k, l, c]) => `<div><span><dt>${esc(l)}</dt><dd>${esc(pago[k])}</dd></span>${c ? `<button type="button" class="rowbtn" data-copy="${esc(k)}">Copiar</button>` : ''}</div>`).join('') : '<div class="note">Todavía no hay datos de pago.</div>';
  $('payList').innerHTML = html; $('oPayList').innerHTML = html;
  $('dWa').classList.add('hide');
}
let tcAuto = null, tcManual = null;
function calcFrom(src) {
  const r2 = n => String(Math.round(n * 100) / 100);
  if (src === 'usd') { const u = parseFloat($('cUsd').value); $('cMxn').value = u >= 0 ? r2(u * TC) : 0; }
  else { const m = parseFloat($('cMxn').value); $('cUsd').value = m >= 0 ? r2(m / TC) : 0; }
}
let tcPropio = false, tcEdit = false; // tcPropio: Fernando eligió su propio tipo de cambio aunque San Jorge cargue
function applyTc() {
  const sj = tcAuto && !tcPropio;
  TC = sj ? tcAuto.v : (tcManual || (tcAuto ? tcAuto.v : 18));
  if (document.activeElement !== $('oTc')) $('oTc').value = TC;
  $('oTcMan').classList.toggle('hide', !!sj && !tcEdit);
  $('oTcProp').classList.toggle('hide', !sj || tcEdit);
  $('oTcSJ').classList.toggle('hide', !tcAuto || (!tcPropio && !tcEdit));
  const sjTxt = tcAuto ? 'Divisas San Jorge (compra): ' + money(tcAuto.v) + ' MXN' : '';
  $('oTcInfo').innerHTML = sj && !tcEdit ? 'Tipo de cambio automático · <strong>Divisas San Jorge</strong> (compra): <strong>1 USD = ' + esc(money(TC)) + ' MXN</strong>' + (tcAuto.f ? ' · actualizado ' + esc(validDate(tcAuto.f.slice(0, 10)) ? nice(tcAuto.f.slice(0, 10)) + ' ' + tcAuto.f.slice(11) : tcAuto.f) : '')
    : tcPropio || tcEdit ? 'Tu tipo de cambio' + (tcPropio ? ' (en uso): <strong>1 USD = ' + esc(money(TC)) + ' MXN</strong>' : ':') + (sjTxt ? ' · <span class="note">' + esc(sjTxt) + '</span>' : '')
    : 'Tipo de cambio para sumar los pesos (ensayo manual):';
  const fTxt = tcAuto?.f ? (validDate(tcAuto.f.slice(0, 10)) ? nice(tcAuto.f.slice(0, 10)) + ' ' + tcAuto.f.slice(11) : tcAuto.f) : '';
  $('dTc').innerHTML = sj
    ? `<div class="tcdH"><strong>Tipo de cambio hoy</strong><span class="note">San Jorge Cozumel${fTxt ? ' · ' + esc(fTxt) : ''}</span></div><div class="tcdV"><div><span class="note">Compra</span><b>$${tcAuto.v.toFixed(2)}</b></div>${tcAuto.ve ? `<div><span class="note">Venta</span><b>$${tcAuto.ve.toFixed(2)}</b></div>` : ''}</div><div class="note">Tus pesos se cuentan a $${tcAuto.v.toFixed(2)} por dólar (precio de compra).</div>`
    : `<div class="tcdH"><strong>Tipo de cambio</strong></div><div class="tcdV"><div><span class="note">1 USD =</span><b>${esc(money(TC))} MXN</b></div></div>`;
  $('cTc').textContent = '1 USD = ' + money(TC) + ' MXN' + (sj ? ' · San Jorge' : '');
  calcFrom('usd');
  checkMin(); if (amOwner) renderOwner();
}
function applyMin() {
  for (const el of document.querySelectorAll('.minv')) el.textContent = money(MIN);
  for (const el of document.querySelectorAll('.minw')) el.textContent = money(MIN * 6);
  if ($('oMinV')) { const h = MIN_HIST.filter(x => x.desde <= today()), cur = h[h.length - 1], prev = h.length > 1 ? h[h.length - 2].usd : 35;
    $('oMinV').textContent = money(MIN) + ' USD';
    const rows = [{desde: '', usd: 35}].concat(MIN_HIST), hoy = today();
    $('oMinHist').innerHTML = '<table class="stack" style="margin-top:8px"><thead><tr><th>Mínimo</th><th>Desde</th><th>Hasta</th></tr></thead><tbody>' + rows.map((r, i) => { const nx = rows[i + 1], act = r.desde <= hoy && (!nx || nx.desde > hoy);
      return `<tr><td><strong>${esc(money(r.usd))} USD</strong>${act ? ' <span class="pill">actual</span>' : r.desde > hoy ? ' <span class="note">programado</span>' : ''}</td><td>${r.desde ? esc(nice(r.desde)) + ' ' + r.desde.slice(0, 4) : 'Inicio'}</td><td>${nx ? esc(nice(addDays(nx.desde, -1))) + ' ' + addDays(nx.desde, -1).slice(0, 4) : 'Hoy en adelante'}</td></tr>`; }).reverse().join('') + '</tbody></table>'; $('oMinH').textContent = cur ? '· desde el ' + nice(cur.desde) + ' (antes ' + money(prev) + ')' : ''; }
  checkMin(); renderDriverList(); if (amOwner) renderOwner();
}
function watchPay() {
  const cuoOk = v => +v >= 1 && +v < 100000, cuoTxt = k => money(CUOTAS[k].m) + ' MXN';
  const cuoPaint = () => { for (const el of document.querySelectorAll('[data-cm]')) el.textContent = cuoTxt(el.dataset.cm); $('oCuoS').textContent = cuoTxt('semanal'); $('oCuoD').textContent = cuoTxt('defuncion'); };
  db.doc('ajustes/cuotas').onSnapshot(s => { const d = s.exists ? s.data() : {}; CUOTAS.semanal.m = cuoOk(d.semanal) ? +d.semanal : 350; CUOTAS.defuncion.m = cuoOk(d.defuncion) ? +d.defuncion : 150; cuoPaint(); }, () => {});
  const cuoEd = on => { $('oCuoEd').classList.toggle('hide', !on); $('oCuoB').classList.toggle('hide', on); if (on) { $('oCuoSi').value = CUOTAS.semanal.m; $('oCuoDi').value = CUOTAS.defuncion.m; $('oCuoSi').focus(); } };
  $('oCuoB').onclick = () => cuoEd(true); $('oCuoX').onclick = () => cuoEd(false);
  $('fCuo').onsubmit = async e => { e.preventDefault(); const a = Math.round(parseFloat($('oCuoSi').value) * 100) / 100, b = Math.round(parseFloat($('oCuoDi').value) * 100) / 100;
    if (!cuoOk(a) || !cuoOk(b)) { $('oCuoMsg').textContent = 'Escribe cantidades válidas.'; return; }
    try { await db.doc('ajustes/cuotas').set({semanal: a, defuncion: b, actualizado: new Date().toISOString()}); cuoEd(false); $('oCuoMsg').textContent = 'Guardado ✓'; setTimeout(() => $('oCuoMsg').textContent = '', 2500); } catch { $('oCuoMsg').textContent = 'No se pudo guardar.'; } };
  db.doc('ajustes/minimo').onSnapshot(s => { const d = s.exists ? s.data() : {}, ok = v => +v >= 1 && +v < 10000;
    MIN_HIST = (Array.isArray(d.hist) ? d.hist : []).filter(h => h && validDate(h.desde) && ok(h.usd)).map(h => ({desde: h.desde, usd: +h.usd})).sort((a, b) => a.desde.localeCompare(b.desde));
    MIN = minDe(today()); applyMin(); }, () => {});
  const minEd = on => { $('oMinEd').classList.toggle('hide', !on); $('oMinB').classList.toggle('hide', on); if (on) { $('oMin').value = MIN; $('oMin').focus(); } };
  $('oMinHB').onclick = () => { const h = $('oMinHist').classList.toggle('hide'); $('oMinHB').textContent = h ? 'Ver historial' : 'Ocultar historial'; $('oMinHB').setAttribute('aria-expanded', String(!h)); };
  $('oMinB').onclick = () => minEd(true); $('oMinX').onclick = () => minEd(false);
  $('fMin').onsubmit = async e => { e.preventDefault(); const v = Math.round(parseFloat($('oMin').value) * 100) / 100;
    if (!(v >= 1 && v < 10000)) { $('oMinMsg').textContent = 'Escribe una cantidad válida.'; return; }
    const hist = MIN_HIST.filter(h => h.desde < today()).concat({desde: today(), usd: v}); try { await db.doc('ajustes/minimo').set({usd: v, hist, actualizado: new Date().toISOString()}); minEd(false); $('oMinMsg').textContent = 'Guardado ✓'; setTimeout(() => $('oMinMsg').textContent = '', 2500); } catch { $('oMinMsg').textContent = 'No se pudo guardar.'; } };
  db.doc('ajustes/cambio').onSnapshot(s => { const v = +(s.exists ? s.data().tc : 0); tcManual = v >= 1 && v < 1000 ? v : null; tcPropio = !!(s.exists && s.data().propio) && !!tcManual; applyTc(); }, () => {});
  applyTc();
  $('fTc').onsubmit = async e => { e.preventDefault(); const v = parseFloat($('oTc').value); if (!(v >= 1 && v < 1000)) { $('oTcMsg').textContent = 'Escribe un número válido.'; return; }
    try { await db.doc('ajustes/cambio').set({tc: v, propio: !!tcAuto || tcPropio, actualizado: new Date().toISOString()}); tcEdit = false; $('oTcMsg').textContent = 'Guardado ✓'; setTimeout(() => $('oTcMsg').textContent = '', 2500); } catch { $('oTcMsg').textContent = 'No se pudo guardar.'; } };
  $('oTcProp').onclick = () => { tcEdit = true; applyTc(); $('oTc').focus(); $('oTc').select(); };
  $('oTcSJ').onclick = async () => { if (tcEdit && !tcPropio) { tcEdit = false; applyTc(); return; }
    try { await db.doc('ajustes/cambio').set({tc: tcManual || TC, propio: false, actualizado: new Date().toISOString()}); tcEdit = false; $('oTcMsg').textContent = 'Usando San Jorge ✓'; setTimeout(() => $('oTcMsg').textContent = '', 2500); } catch { $('oTcMsg').textContent = 'No se pudo guardar.'; } };
  db.doc('ajustes/pago').onSnapshot(s => { pago = s.exists ? s.data() : null; renderPay(); }, () => {});
  const copy = async (e, out) => { const b = e.target.closest('[data-copy]'); if (!b || !pago) return; const raw = String(pago[b.dataset.copy] || ''), v = ['beneficiario', 'institucion'].includes(b.dataset.copy) ? raw.trim() : raw.replace(/\s+/g, '');
    try { await navigator.clipboard.writeText(v); b.textContent = 'Copiado ✓'; } catch { b.textContent = 'No se pudo'; } setTimeout(() => b.textContent = 'Copiar', 2000); };
  $('payList').onclick = copy; $('oPayList').onclick = copy;
}
function setupOwnerPay() {
  $('oBank').onclick = () => { PAYF.forEach(([k]) => { const el = $({beneficiario: 'bBen', clabe: 'bClabe', institucion: 'bInst', celular: 'bCel', nota: 'bNota'}[k]); el.value = pago?.[k] || ''; }); $('bWa').value = pago?.whatsapp || ''; $('bMsg').textContent = ''; $('ovBank').classList.remove('hide'); $('bBen').focus(); };
  $('bCancel').onclick = () => $('ovBank').classList.add('hide');
  $('fBank').onsubmit = async e => { e.preventDefault();
    const clabe = $('bClabe').value.replace(/\D/g, '');
    if (clabe && clabe.length !== 18) { $('bMsg').textContent = 'La CLABE debe tener 18 dígitos.'; return; }
    try { await db.doc('ajustes/pago').set({beneficiario: $('bBen').value.trim(), clabe, institucion: $('bInst').value.trim(), celular: $('bCel').value.trim(), whatsapp: $('bWa').value.trim(), nota: $('bNota').value.trim(), actualizado: new Date().toISOString()}); $('ovBank').classList.add('hide'); }
    catch { $('bMsg').textContent = 'No se pudo guardar.'; } };
  $('oPaid').onclick = openPaid;
  $('pDrv').onchange = sumPaid;
  $('pMetB').onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    const on = new Set(($('pMet').value || 'Efectivo').split(' + ')), m = b.dataset.m;
    if (on.has(m) && on.size > 1) on.delete(m);
    else if (!on.has(m)) { if (m !== 'Efectivo') { on.delete('Transferencia'); on.delete('Depósito'); } on.add(m); }
    $('pMet').value = ['Efectivo', 'Transferencia', 'Depósito'].filter(x => on.has(x)).join(' + '); mixPaid();
  };
  $('pDia').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { $('pDate').value = addDays(today(), +b.dataset.d); diaUI(); } };
  $('pDate').onchange = diaUI;
  $('pMet').onchange = mixPaid; for (const id of ['pEfU', 'pEfP', 'pOtP']) { $(id).oninput = mixPaid; $(id).onfocus = () => $(id).select(); }
  $('pCancel').onclick = () => { $('ovPay').classList.add('hide'); avisoRef = null; };
  $('oDue').onclick = async e => {
    const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } return; }
    const ok = e.target.closest('[data-avok]'), no = e.target.closest('[data-avdesc]');
    if (ok) { const [uid, id] = ok.dataset.avok.split('|'); const a = drivers[uid]?.avisos?.[id]; if (!a) return;
      openPaid(); avisoRef = {uid, id}; $('pDrv').value = uid; $('pMet').value = a.metodo === 'Depósito' ? 'Depósito' : 'Transferencia'; if (validDate(a.fecha)) $('pDate').value = a.fecha; sumPaid();
      if (!pendOf(uid).length) { $('pOk').disabled = false; $('pSum').innerHTML = '<p class="note">No hay días pendientes; solo se confirmará el aviso.</p>'; } }
    if (no) { const [uid, id] = no.dataset.avdesc.split('|'); no.disabled = true; try { await db.doc('reportes/' + uid + '/avisos/' + id).update({estado: 'descartado'}); } catch { no.disabled = false; } }
  };
  $('fPay').onsubmit = savePaid;
}
let avisoRef = null;
const pendOf = uid => Object.entries(drivers[uid]?.days || {}).filter(([, r]) => !r.pagado && !libreOf(r)).sort((a, b) => a[0].localeCompare(b[0]));
function openPaid() {
  const ids = Object.keys(drivers);
  $('pDrv').innerHTML = ids.map(id => `<option value="${esc(id)}">${esc(nm(id))}</option>`).join('');
  $('pDrv').value = sel !== 'all' && ids.includes(sel) ? sel : (ids.find(id => id !== me && pendOf(id).length) || ids.find(id => pendOf(id).length) || ids[0] || '');
  $('pDrv').classList.toggle('hide', ids.length < 2); $('pDrvL').classList.toggle('hide', ids.length < 2);
  $('pDate').value = today(); $('pDate').max = today(); $('pMsg').textContent = ''; $('pEfU').value = 0; $('pEfP').value = 0; otManual = false; $('pMet').value = 'Efectivo'; diaUI();
  sumPaid(); $('ovPay').classList.remove('hide');
}
function sumPaid() {
  const p = pendOf($('pDrv').value), tot = p.reduce((s, [, r]) => s + (+r.monto || 0), 0), totP = p.reduce((s, [, r]) => s + (+r.pesos || 0), 0), cu = cuotasPend($('pDrv').value), cuo = sumC(cu);
  $('pSum').innerHTML = p.length ? `<div class="kpi"><span class="l">Se marcarán como entregados</span><b>${esc(amt(tot, totP - cuo))}</b><span class="s">${p.length} ${p.length === 1 ? 'día' : 'días'}: del ${esc(nice(p[0][0]))} al ${esc(nice(p[p.length - 1][0]))}${cuo ? ' · reportes ' + esc(amt(tot, totP)) + ' menos ' + cu.length + (cu.length === 1 ? ' cuota' : ' cuotas') + ' del sindicato (−' + esc(money(cuo)) + ' MXN)' : ''}</span></div>` : '<p class="note">No hay reportes pendientes de entregar.</p>';
  $('pOk').disabled = !p.length;
  mixPaid(); diaUI();
}
// Pago combinado: efectivo (USD y MXN) + transferencia o depósito (solo MXN).
// Los dólares que no se dieron en efectivo se pasan a pesos con el tipo de cambio.
let otManual = false;
function diaUI() { for (const b of $('pDia').querySelectorAll('[data-d]')) b.setAttribute('aria-pressed', String($('pDate').value === addDays(today(), +b.dataset.d))); }
function mixPaid(e) {
  const met = $('pMet').value, mix = met.startsWith('Efectivo + ');
  for (const b of $('pMetB').querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', String(met.split(' + ').includes(b.dataset.m)));
  $('pMix').classList.toggle('hide', !mix);
  if (!mix) return null;
  const otro = met.slice(11), uid = $('pDrv').value, p = pendOf(uid);
  const u = p.reduce((s, [, r]) => s + (+r.monto || 0), 0), mx = p.reduce((s, [, r]) => s + (+r.pesos || 0), 0) - sumC(cuotasPend(uid));
  $('pOtL').textContent = 'Por ' + otro.toLowerCase() + ' (solo pesos)';
  const num = id => Math.max(0, parseFloat($(id).value) || 0), r2 = n => Math.round(n * 100) / 100;
  if (e?.target?.id === 'pOtP') otManual = true;
  const eu = num('pEfU'), ep = num('pEfP'), faltaU = Math.max(0, u - eu);
  if (!otManual) $('pOtP').value = r2(Math.max(0, mx - ep) + faltaU * TC);
  const op = num('pOtP'), dif = r2(eu * TC + ep + op - (u * TC + mx));
  $('pMixTxt').innerHTML = (faltaU ? `Los ${esc(money(faltaU))} USD que no fueron en efectivo se cuentan a ${esc(money(TC))} MXN por dólar. ` : '') +
    `Total recibido: <strong>${esc(amt(eu, ep + op))}</strong>` + (Math.abs(dif) >= 1 ? ` · <span class="warn" style="display:inline">${dif < 0 ? 'faltan' : 'sobran'} ${esc(money(Math.abs(dif)))} MXN</span>` : ' · <span style="color:var(--grn)">completo ✓</span>');
  return {efectivo: {usd: eu, mxn: ep}, otro: {metodo: otro, usd: 0, mxn: op}, tc: TC};
}
async function savePaid(e) {
  e.preventDefault();
  const uid = $('pDrv').value, p = pendOf(uid), f = $('pDate').value, metodo = $('pMet').value, detalle = mixPaid();
  if (!validDate(f)) { $('pMsg').textContent = 'Elige una fecha válida.'; return; }
  $('pOk').disabled = true;
  try {
    const ops=p.map(([d])=>({k:'reportes/'+uid+'/dias/'+d,op:'update',v:{pagado:true,pagadoEl:f,metodo,detalle:detalle||null}}));
    for(const c of cuotasPend(uid))ops.push({k:'reportes/'+uid+'/cuotas/'+c.id,op:'update',v:{descontada:true,descontadaEl:f}});
    if(avisoRef)ops.push({k:'reportes/'+avisoRef.uid+'/avisos/'+avisoRef.id,op:'update',v:{estado:'confirmado',confirmado:new Date().toISOString()}});
    if(!ops.length){$('pMsg').textContent='Sin entregas pendientes.';return}
    await db.batch(ops);
    avisoRef=null;$('ovPay').classList.add('hide');
  } catch { $('pMsg').textContent='No se pudo confirmar la entrega. Recarga para comprobar el saldo.'; }
  finally { $('pOk').disabled=false; }
}
