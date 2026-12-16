/* ---------- egresos y ganancia ---------- */
const GCAT = {mantenimiento: 'Mantenimiento', llantas: 'Llantas', refacciones: 'Refacciones', seguro: 'Seguro', tramites: 'Placas y trámites', lavado: 'Lavado', otro: 'Otro'};
let gastos = {}, gEditing = null, gImg = null, gBusy = false;
const gastosList = () => Object.entries(gastos).filter(([, g]) => g && validDate(g.fecha)).map(([id, g]) => ({id, fecha: g.fecha, cat: GCAT[g.cat] ? g.cat : 'otro', monto: +g.monto > 0 ? +g.monto : 0, desc: String(g.desc || ''), foto: typeof g.foto === 'string' && /^gf_[\w-]+$/.test(g.foto) ? g.foto : '', creado: String(g.creado || '')})).sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado));
let resModo = 'mes', resRows = [];
function renderResumen() {
  const sem = resModo === 'sem', g = {}, dash = v => v ? esc(money(v)) : '—';
  resRows.forEach(r => { const k = sem ? monday(r.f) : r.f.slice(0, 7), m = g[k] = g[k] || {u: 0, p: 0, g: 0, d: new Set()}; m.u += r.monto; m.p += r.pesos; m.g += r.gas; m.d.add(r.f); });
  const ks = Object.keys(g).sort().reverse().slice(0, sem ? 26 : 999);
  $('resTit').textContent = sem ? 'Resumen por semana' : 'Resumen por mes';
  for (const x of $('resModo').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x.dataset.rm === resModo));
  const lbl = k => sem ? 'Semana del ' + nice(k) : monthName(k), inK = k => sem ? (f => f >= k && f <= addDays(k, 6)) : (f => f.startsWith(k));
  $('tMonth').innerHTML = `<thead><tr><th>${sem ? 'Semana' : 'Mes'}</th><th class="num">Días</th><th class="num">Ganancia bruta</th><th class="num">Cuotas</th><th class="num">Otros gastos</th><th class="num">Ganancia neta</th><th class="num">Gasolina</th></tr></thead><tbody>` +
    (ks.length ? ks.map(k => { const m = g[k], n = m.d.size, r = finanzas(inK(k)); return `<tr><td>${esc(lbl(k))}</td><td class="num">${n}</td><td class="num"><strong class="cPes">${esc(money(m.u))} USD</strong><br><strong>${esc(money(m.p))} MXN</strong><br><span class="note">${esc(money(m.u / n))} USD · ${esc(money(m.p / n))} MXN por día</span></td><td class="num">${dash(r.cuo)}</td><td class="num">${dash(r.otr)}</td><td class="num"><strong class="cPes">${esc(money(r.usd))} USD</strong><br><strong class="${r.netP < 0 ? 'low' : ''}">${esc((r.netP < 0 ? '−' : '') + money(Math.abs(r.netP)))} MXN</strong></td><td class="num"><span class="note">${m.g ? esc(money(m.g)) + ' MXN' : '—'}</span></td></tr>`; }).join('') : '<tr><td colspan="7" class="note">Sin datos todavía.</td></tr>') + '</tbody>';
}
// Ingresos (en pesos) y egresos de todos los choferes en las fechas que cumplen inK(fecha).
function finanzas(inK) {
  const r = {ing: 0, usd: 0, mxn: 0, gas: 0, cuo: 0, otr: 0};
  for (const d of Object.values(drivers)) for (const [f, x] of Object.entries(d.days || {})) if (!libreOf(x) && inK(f)) { r.ing += (+x.monto || 0) * (+x.tc >= 1 ? +x.tc : TC) + (+x.pesos || 0); r.usd += +x.monto || 0; r.mxn += +x.pesos || 0; r.gas += +x.gasolina > 0 ? +x.gasolina : 0; }
  r.cuo = sumC(Object.keys(drivers).flatMap(cuotasOf).filter(c => c.fecha && inK(c.fecha)));
  r.otr = gastosList().filter(g => inK(g.fecha)).reduce((s, g) => s + g.monto, 0);
  r.egr = r.cuo + r.otr; r.net = r.ing - r.egr; r.netP = r.mxn - r.egr; // ganancia sin convertir: los dólares quedan en dólares y los egresos se restan de los pesos // la gasolina es solo de control: no se resta
  return r;
}
function gasWeeks() {
  const wk = monday(today()), rs = rows();
  return Array.from({length: 12}, (_, k) => { const w = addDays(wk, -7 * (11 - k)), e = addDays(w, 6), wr = rs.filter(r => r.f >= w && r.f <= e), con = wr.filter(r => r.gas > 0).length, noC = wr.filter(r => r.sinGas).length;
    return {f: w, g: wr.reduce((a, r) => a + r.gas, 0), dias: wr.length, con, noC, sin: wr.length - con - noC}; });
}
let gasModo = 'sem';
function gasPeriods() {
  const rs = rows(), t = today(), mk = (f, e, lbl, tit, last) => { const wr = rs.filter(r => r.f >= f && r.f <= e), con = wr.filter(r => r.gas > 0).length, noC = wr.filter(r => r.sinGas).length; return {f, lbl, tit, last, g: wr.reduce((a, r) => a + r.gas, 0), dias: wr.length, con, noC, sin: wr.length - con - noC}; };
  if (gasModo === 'mes') return Array.from({length: 12}, (_, k) => { const d = parse(t.slice(0, 8) + '01'); d.setMonth(d.getMonth() - (11 - k)); const m = ymd(d).slice(0, 7), n = MES[d.getMonth()];
    return mk(m + '-01', m + '-31', n[0].toUpperCase(), n[0].toUpperCase() + n.slice(1) + ' ' + m.slice(0, 4), k === 11); });
  if (gasModo === 'dia') return Array.from({length: 30}, (_, k) => { const f = addDays(t, k - 29), dt = parse(f); return mk(f, f, dt.getDate() + '/' + (dt.getMonth() + 1), nice(f), k === 29); });
  if (gasModo === 'ano') { const y0 = +t.slice(0, 4), first = rs.reduce((a, r) => Math.min(a, +r.f.slice(0, 4)), y0), ys = []; for (let y = Math.max(first, y0 - 5); y <= y0; y++) ys.push(y);
    return ys.map(y => mk(y + '-01-01', y + '-12-31', String(y), 'Año ' + y, y === y0)); }
  return gasWeeks().map((w, k) => { const dt = parse(w.f); return {...w, lbl: dt.getDate() + '/' + (dt.getMonth() + 1), tit: 'Semana del ' + nice(w.f), last: k === 11}; });
}
function drawGas() {
  const s = $('cGas'); if (!s || !amOwner) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const ws = gasPeriods(), conG = ws.filter(w => w.g > 0), avg = conG.length ? conG.reduce((a, w) => a + w.g, 0) / conG.length : 0;
  const L = 54, R = 8, T = 20, B = 26, iw = W - L - R, ih = H - T - B, {top, step} = axis(Math.max(200, ...ws.map(w => w.g * 1.12)));
  const y = v => T + ih - v / top * ih, bw = iw / ws.length;
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${axLbl(v)}</text>`;
  if (avg) g += `<line x1="${L}" x2="${W - R}" y1="${y(avg)}" y2="${y(avg)}" stroke="var(--mute)" stroke-dasharray="5 4" stroke-width="1.5" opacity=".8"/>`;
  ws.forEach((w, i) => {
    const x = L + i * bw, last = w.last;
    const tt = `<title>${esc(w.tit + (last ? ' (en curso)' : '') + ': ' + money(w.g) + ' MXN\n' + w.con + (w.con === 1 ? ' día con carga' : ' días con carga') + ' de ' + w.dias + ' trabajados' + (w.dias ? '\n' + money(Math.round(w.g / w.dias)) + ' MXN por día trabajado' : '') + (w.noC ? '\n' + w.noC + (w.noC === 1 ? ' día' : ' días') + ' sin cargar' : '') + (w.sin ? '\n' + w.sin + (w.sin === 1 ? ' día' : ' días') + ' sin gasolina anotada' : ''))}</title>`;
    g += `<rect x="${x}" y="${T}" width="${bw}" height="${ih}" fill="transparent">${tt}</rect>`;
    if (w.g > 0) g += `<path d="${barP(x + bw * .18, bw * .64, y(w.g), y(0), 3)}" fill="var(--gas)" opacity="${last ? .55 : 1}">${tt}</path>`;
    if (w.sin && w.dias) g += `<text x="${x + bw / 2}" y="${y(w.g) - 5}" text-anchor="middle" font-size="13" font-weight="800" fill="var(--yd)">?${tt}</text>`;
    const every = Math.max(gasModo === 'dia' ? 5 : 1, Math.ceil((gasModo === 'ano' ? 34 : 40) / bw));
    if ((ws.length - 1 - i) % every === 0) g += `<text x="${every > 1 && i === ws.length - 1 ? W - R : x + bw / 2}" y="${H - 8}" text-anchor="${every > 1 && i === ws.length - 1 ? 'end' : 'middle'}" font-size="12" fill="var(--mute)">${esc(w.lbl)}</text>`;
  });
  $('gasAvgL').textContent = {dia: 'Promedio por día con carga', sem: 'Promedio semanal', mes: 'Promedio mensual', ano: 'Promedio anual'}[gasModo];
  $('gasRango').textContent = {dia: 'Últimos 30 días.', sem: 'Últimas 12 semanas, de lunes a domingo.', mes: 'Últimos 12 meses.', ano: 'Por año (hasta 6 años).'}[gasModo];
  if (avg) g += refLbl(L + 4, y(avg) - 5, 'promedio ' + esc(money(Math.round(avg))));
  s.innerHTML = g;
}
let egModo = 'mes';
function periodos(modo) {
  const t = today();
  if (modo === 'dia') return Array.from({length: 30}, (_, k) => { const f = addDays(t, k - 29), dt = parse(f); return {f, e: f, lbl: dt.getDate() + '/' + (dt.getMonth() + 1), tit: nice(f), last: k === 29}; });
  if (modo === 'sem') { const wk = monday(t); return Array.from({length: 12}, (_, k) => { const w = addDays(wk, -7 * (11 - k)), dt = parse(w); return {f: w, e: addDays(w, 6), lbl: dt.getDate() + '/' + (dt.getMonth() + 1), tit: 'Semana del ' + nice(w), last: k === 11}; }); }
  if (modo === 'mes') return Array.from({length: 12}, (_, k) => { const d = parse(t.slice(0, 8) + '01'); d.setMonth(d.getMonth() - (11 - k)); const m = ymd(d).slice(0, 7), n = MES[d.getMonth()]; return {f: m + '-01', e: m + '-31', lbl: n[0].toUpperCase(), tit: n[0].toUpperCase() + n.slice(1) + ' ' + m.slice(0, 4), last: k === 11}; });
  const y0 = +t.slice(0, 4), fechas = gastosList().map(g => g.fecha).concat(Object.keys(drivers).flatMap(cuotasOf).map(c => c.fecha)).filter(Boolean);
  const first = fechas.reduce((a, f) => Math.min(a, +f.slice(0, 4)), y0), out = [];
  for (let y = Math.max(first, y0 - 5); y <= y0; y++) out.push({f: y + '-01-01', e: y + '-12-31', lbl: String(y), tit: 'Año ' + y, last: y === y0});
  return out;
}
function drawEgr() {
  const s = $('cEgr'); if (!s || !amOwner) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const cu = Object.keys(drivers).flatMap(cuotasOf).filter(c => c.fecha), gl = gastosList();
  const ps = periodos(egModo).map(p => { const c = cu.filter(x => x.fecha >= p.f && x.fecha <= p.e), g = gl.filter(x => x.fecha >= p.f && x.fecha <= p.e), cats = {};
    g.forEach(x => cats[x.cat] = (cats[x.cat] || 0) + x.monto); return {...p, cuo: sumC(c), otr: g.reduce((a, x) => a + x.monto, 0), nC: c.length, cats}; });
  const conE = ps.filter(p => p.cuo + p.otr > 0), avg = conE.length ? conE.reduce((a, p) => a + p.cuo + p.otr, 0) / conE.length : 0;
  const L = 54, R = 8, T = 20, B = 26, iw = W - L - R, ih = H - T - B, {top, step} = axis(Math.max(200, ...ps.map(p => (p.cuo + p.otr) * 1.12)));
  const y = v => T + ih - v / top * ih, bw = iw / ps.length, every = Math.max(egModo === 'dia' ? 5 : 1, Math.ceil((egModo === 'mes' ? 14 : 40) / bw));
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${axLbl(v)}</text>`;
  if (avg) g += `<line x1="${L}" x2="${W - R}" y1="${y(avg)}" y2="${y(avg)}" stroke="var(--mute)" stroke-dasharray="5 4" stroke-width="1.5" opacity=".8"/>`;
  ps.forEach((p, i) => {
    const x = L + i * bw, tot = p.cuo + p.otr, op = p.last ? .55 : 1;
    const tt = `<title>${esc(p.tit + (p.last ? ' (en curso)' : '') + ': ' + money(tot) + ' MXN' + (p.cuo ? '\nCuotas del sindicato: ' + money(p.cuo) + ' MXN (' + p.nC + ')' : '') + Object.entries(p.cats).map(([k, v]) => '\n' + GCAT[k] + ': ' + money(v) + ' MXN').join(''))}</title>`;
    g += `<rect x="${x}" y="${T}" width="${bw}" height="${ih}" fill="transparent">${tt}</rect>`;
    const bx = x + bw * .18, bwd = bw * .64;
    if (p.cuo > 0) g += `<path d="${p.otr > 0 ? `M${bx},${y(0)}V${y(p.cuo)}H${bx + bwd}V${y(0)}Z` : barP(bx, bwd, y(p.cuo), y(0), 3)}" fill="var(--lib)" opacity="${op}">${tt}</path>`;
    if (p.otr > 0) g += `<path d="${barP(bx, bwd, y(tot), y(p.cuo), 3)}" fill="var(--red)" opacity="${op}">${tt}</path>`;
    if ((ps.length - 1 - i) % every === 0) g += `<text x="${every > 1 && p.last ? W - R : x + bw / 2}" y="${H - 8}" text-anchor="${every > 1 && p.last ? 'end' : 'middle'}" font-size="12" fill="var(--mute)">${esc(p.lbl)}</text>`;
  });
  if (avg) g += refLbl(L + 4, y(avg) - 5, 'promedio ' + esc(money(Math.round(avg))));
  if (!conE.length) g += `<text x="${L + iw / 2}" y="${T + ih / 2}" text-anchor="middle" font-size="14" fill="var(--mute)" stroke="var(--card)" stroke-width="6" stroke-linejoin="round" paint-order="stroke">Sin egresos</text>`;
  $('egAvgL').textContent = {dia: 'Promedio por día con egresos', sem: 'Promedio semanal', mes: 'Promedio mensual', ano: 'Promedio anual'}[egModo];
  $('egRango').textContent = {dia: 'Últimos 30 días.', sem: 'Últimas 12 semanas, de lunes a domingo.', mes: 'Últimos 12 meses.', ano: 'Por año (hasta 6 años).'}[egModo];
  s.innerHTML = g;
}
function setupGasModo() {
  $('resModo').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; resModo = b.dataset.rm; renderResumen(); };
  $('egModo').onclick = e => { const b = e.target.closest('[data-xm]'); if (!b) return; egModo = b.dataset.xm; for (const x of $('egModo').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b)); drawEgr(); };
  $('gasModo').onclick = e => { const b = e.target.closest('[data-gm]'); if (!b) return; gasModo = b.dataset.gm; for (const x of $('gasModo').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b)); drawGas(); };
}
function atrasadosDe(uid) {
  const t = today(), days = drivers[uid]?.days || {}, out = [], late = new Date().getHours() >= REC_LIMITE;
  for (let f = addDays(t, -30) < INICIO ? INICIO : addDays(t, -30); f <= t; f = addDays(f, 1)) if (!days[f] && (f < t || late)) out.push(f);
  return out.reverse();
}
function renderAtrasados() {
  const ids = Object.keys(drivers).filter(id => id !== me), all = ids.flatMap(uid => atrasadosDe(uid).map(f => ({uid, f})));
  $('oAtr').classList.toggle('hide', !all.length);
  $('oAtr').innerHTML = all.length ? `<h2 style="margin-bottom:4px">⚠ ${all.length === 1 ? 'Reporte atrasado' : all.length + ' reportes atrasados'}</h2><p class="note" style="margin-top:0">Días sin reporte ni aviso de descanso, desde que ${esc(ids.length > 1 ? 'empezaron' : nm(ids[0]) + ' empezó')} (${esc(nice(INICIO))}). Pasa a atrasado a las 10 pm.</p><ul class="list">` +
    all.map(a => `<li class="atr"><span><span class="${isSun(a.f) ? 'sun' : ''}">${esc(nice(a.f))}</span>${ids.length > 1 ? ' · ' + esc(nm(a.uid)) : ''} · <span class="atrT">Atrasado</span></span><span class="num"><button type="button" class="rowbtn" data-atr="${esc(a.uid)}|${esc(a.f)}">Registrar</button></span></li>`).join('') + '</ul>' : '';
}
function renderGasKpis(mo, m) {
  const ws = gasWeeks(), tg = ws.reduce((a, w) => a + w.g, 0), td = ws.reduce((a, w) => a + w.dias, 0);
  const cargas = rows().filter(r => r.f.startsWith(mo) && r.gas > 0), noCm = rows().filter(r => r.f.startsWith(mo) && r.sinGas).length, mesN = MES[+mo.slice(5) - 1];
  $('gasKpis').innerHTML = [
    ['Promedio por día trabajado', td ? money(Math.round(tg / td)) + ' MXN' : '—', 'últimas 12 semanas · ' + td + ' días'],
    ['Cargas en ' + mesN, String(cargas.length), money(m.gas) + ' MXN en total' + (noCm ? ' · ' + noCm + (noCm === 1 ? ' día' : ' días') + ' sin cargar' : '')]
  ].map(([l, v, x]) => `<div class="kpi"><span class="l">${esc(l)}</span><b>${esc(v).replace(/ (MXN)/g, '<small class="cu"> $1</small>')}</b><span class="s">${esc(x)}</span></div>`).join('');
  drawGas();
}
function renderEgresos() {
  if (!amOwner) return;
  const t = today(), mo = t.slice(0, 7), sg = n => (n < 0 ? '−' : '') + money(Math.abs(n)) + ' MXN';
  const m = finanzas(f => f.startsWith(mo)), pm = finanzas(f => f.startsWith(addDays(mo + '-01', -1).slice(0, 7)));
  const mesN = MES[+mo.slice(5) - 1];
  renderGasKpis(mo, m); drawEgr();
  $('egKpis').innerHTML = [
    ['', 'Ganancia bruta · ' + mesN, [money(m.usd) + ' USD', money(m.mxn) + ' MXN'], 'todo lo que entró, antes de egresos · mes pasado: ' + money(pm.usd) + ' USD · ' + money(pm.mxn) + ' MXN'],
    ['main', 'Ganancia neta · ' + mesN, [money(m.usd) + ' USD', sg(m.netP)], 'ya sin egresos · mes pasado: ' + money(pm.usd) + ' USD · ' + sg(pm.netP)],
    ['', 'Egresos · ' + mesN, money(m.egr) + ' MXN', 'mes pasado: ' + money(pm.egr) + ' MXN'],
    ['', 'Cuotas del sindicato', money(m.cuo) + ' MXN', 'semanales y defunción'],
    ['', 'Otros gastos', money(m.otr) + ' MXN', 'los que registras tú'],
    ['', 'Gasolina', money(m.gas) + ' MXN', 'solo control, no se resta']
  ].map(([c, l, v, x]) => `<div class="kpi ${c}"><span class="l">${esc(l)}</span>${[].concat(v).map(y => `<b class="${Array.isArray(v) ? 'kv' : ''}">${esc(y).replace(/ (USD|MXN)/g, '<small class="cu"> $1</small>')}</b>`).join('')}<span class="s">${esc(x)}</span></div>`).join('');
  const gl = gastosList().slice(0, 15);
  $('oGastos').innerHTML = gl.length ? gl.map(g => `<li class="culi">${g.foto ? `<button type="button" class="thb" data-foto="_g|${esc(g.foto)}" aria-label="Ver foto del ticket"><img class="th" alt=""></button>` : ''}<span class="cut">${esc(GCAT[g.cat])}${g.desc ? ' · <span class="note">' + esc(g.desc) + '</span>' : ''}<br><span class="note">${esc(nice(g.fecha))}</span></span><span class="num">−${esc(money(g.monto))} MXN <button type="button" class="rowbtn" data-gedit="${esc(g.id)}">Editar</button></span></li>`).join('') : '<li class="note">Toca “Registrar un gasto” para anotar mantenimiento, llantas, seguro, etc.</li>';
  loadThumbs($('oGastos'));
}
function renderGFoto() {
  $('gFotoPrev').innerHTML = gImg && okImg(gImg) ? `<div class="thw"><img class="th" alt="Foto del ticket" src="${gImg}"><button type="button" data-rmg="1" aria-label="Quitar foto">×</button></div>` : '';
}
function openGasto(id) {
  const g = id ? gastosList().find(x => x.id === id) : null;
  gEditing = g ? g.id : null; gImg = null; renderGFoto();
  $('gCat').innerHTML = Object.entries(GCAT).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  $('gTitle').textContent = g ? 'Editar gasto' : 'Registrar un gasto';
  $('gDate').value = g ? g.fecha : today(); $('gDate').max = today();
  $('gCat').value = g ? g.cat : 'mantenimiento'; $('gMonto').value = g ? g.monto : ''; $('gDesc').value = g ? g.desc : '';
  $('gFotoPrev').innerHTML = g?.foto ? `<button type="button" class="thb" data-foto="_g|${esc(g.foto)}" aria-label="Ver foto del ticket"><img class="th" alt=""></button>` : '';
  if (g?.foto) loadThumbs($('gFotoPrev'));
  $('gDel').classList.toggle('hide', !g); $('gMsg').textContent = '';
  $('ovGasto').classList.remove('hide'); $('gMonto').focus();
}
function setupGastos() {
  const ref = db.doc('privado/gastos');
  ref.onSnapshot(snap => { gastos = snap.exists ? (snap.data().items || {}) : {}; renderOwner(); }, () => {});
  $('oGasto').onclick = () => openGasto(null); $('oGasto2').onclick = () => openGasto(null);
  $('gCancel').onclick = () => $('ovGasto').classList.add('hide');
  $('ovGasto').onclick = e => { if (e.target.id === 'ovGasto') $('ovGasto').classList.add('hide'); };
  $('oGastos').onclick = e => {
    const fb = e.target.closest('[data-foto]'); if (fb) { const img = fb.querySelector('img'); if (img.src) { $('fotoBig').src = img.src; $('ovFoto').classList.remove('hide'); $('fotoClose').focus(); } return; }
    const b = e.target.closest('[data-gedit]'); if (b) openGasto(b.dataset.gedit);
  };
  $('gFotoPrev').onclick = e => { if (e.target.closest('[data-rmg]')) { gImg = null; renderGFoto(); } };
  $('gFoto').onchange = async () => {
    const f = $('gFoto').files[0]; $('gFoto').value = ''; if (!f) return;
    gBusy = true; $('gMsg').textContent = 'Preparando foto…';
    try { gImg = await shrink(f, 1800); $('gMsg').textContent = gImg ? '' : 'La foto es muy pesada. Prueba otra.'; } catch { gImg = null; $('gMsg').textContent = 'No se pudo abrir la foto.'; }
    gBusy = false; renderGFoto();
  };
  const save = async items => ref.set({items, actualizado: new Date().toISOString()});
  $('fGasto').onsubmit = async e => {
    e.preventDefault();
    const fecha = $('gDate').value, monto = parseFloat($('gMonto').value), cat = $('gCat').value, desc = $('gDesc').value.trim();
    if (!validDate(fecha) || fecha > today()) { $('gMsg').textContent = 'Elige una fecha válida (hoy o antes).'; return; }
    if (!(monto > 0)) { $('gMsg').textContent = 'Escribe el monto del gasto.'; $('gMonto').focus(); return; }
    if (gBusy) { $('gMsg').textContent = 'Espera, se está preparando la foto…'; return; }
    $('gOk').disabled = true;
    try {
      const now = new Date().toISOString(), id = gEditing || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), prev = gastos[id] || {};
      let foto = prev.foto || null;
      if (gImg) { foto = 'gf_' + id + '_' + Math.random().toString(36).slice(2, 7); await db.doc('privado/' + foto).set({img: gImg, fecha, creado: now}); if (prev.foto) db.doc('privado/' + prev.foto).delete().catch(() => {}); }
      await save({...gastos, [id]: {fecha, cat: GCAT[cat] ? cat : 'otro', monto: Math.round(monto * 100) / 100, desc, foto, creado: prev.creado || now, editado: gEditing ? now : null}});
      $('ovGasto').classList.add('hide'); gImg = null;
    } catch { $('gMsg').textContent = 'No se pudo guardar. Intenta otra vez.'; }
    $('gOk').disabled = false;
  };
  $('gDel').onclick = async () => {
    const b = $('gDel'); if (!gEditing) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Borrar'; }, 4000); return; }
    b.dataset.sure = ''; b.textContent = 'Borrar';
    try { const items = {...gastos}, foto = items[gEditing]?.foto; delete items[gEditing]; await save(items); if (foto) db.doc('privado/' + foto).delete().catch(() => {}); $('ovGasto').classList.add('hide'); }
    catch { $('gMsg').textContent = 'No se pudo borrar.'; }
  };
}

