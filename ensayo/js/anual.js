/* ---------- resumen anual ---------- */
function renderYear() {
  const t = today(), cy = t.slice(0, 4);
  const yrs = [...new Set(Object.keys(allByDay).map(f => f.slice(0, 4)).concat(cy))].sort().reverse();
  const ys = $('oYear'), cur = ys.value;
  ys.innerHTML = yrs.map(y => `<option value="${esc(y)}">${esc(y)}</option>`).join('');
  ys.value = yrs.includes(cur) ? cur : cy;
  const y = ys.value, py = String(+y - 1);
  $('yTitle').textContent = 'Resumen anual ' + y;
  const ent = Object.entries(allByDay);
  const inY = ent.filter(([f]) => f.startsWith(y));
  const tot = inY.reduce((s, [, v]) => s + v, 0);
  const yP = rows().filter(r => r.f.startsWith(y)).reduce((s, r) => s + r.pesos, 0);
  const prevSame = ent.filter(([f]) => f.startsWith(py) && f.slice(5) <= (y === cy ? t.slice(5) : '12-31')).reduce((s, [, v]) => s + v, 0);
  const libY = libres().filter(l => l.f.startsWith(y) && l.f <= t && !allByDay[l.f]).map(l => l.f), libYset = [...new Set(libY)];
  const months = Array.from({length: 12}, (_, i) => { const k = y + '-' + pad(i + 1), kp = py + '-' + pad(i + 1);
    const v = inY.filter(([f]) => f.startsWith(k)).reduce((s, [, x]) => s + x, 0), vp = inY.filter(([f]) => f.startsWith(k)).reduce((s, [f]) => s + (allByDayP[f] || 0), 0), vmx = inY.filter(([f]) => f.startsWith(k)).reduce((s, [f]) => s + (allByDayMx[f] || 0), 0);
    const pv = ent.filter(([f]) => f.startsWith(kp)).reduce((s, [, x]) => s + x, 0);
    const dim = new Date(+y, i + 1, 0).getDate();
    let days = dim; if (k === t.slice(0, 7)) days = +t.slice(8); else if (k > t.slice(0, 7)) days = 0;
    let expM = 0; for (let d = 1; d <= days; d++) { const f = k + '-' + pad(d); if (!libYset.includes(f)) expM += minFor(f); }
    return {i, k, v, vp, vmx, pv, exp: expM, n: inY.filter(([f]) => f.startsWith(k)).length}; });
  const withData = months.filter(m => m.n);
  const best = withData.slice().sort((a, b) => b.v - a.v)[0];
  const low = inY.filter(([f, v]) => v < minFor(f)).length;
  const firstF = ent.length ? ent.map(e => e[0]).sort()[0] : t;
  let start = y + '-01-01'; if (firstF > start) start = firstF;
  const end = y === cy ? t : y + '-12-31';
  let elapsed = 0; if (start <= end) for (let f = start; f <= end; f = addDays(f, 1)) elapsed++;
  const span = elapsed;
  elapsed -= libYset.filter(f => f >= start && f <= end).length;
  let exp = 0, nExp = 0; if (start <= end) for (let f = start; f <= end; f = addDays(f, 1)) if (!libYset.includes(f) && minFor(f)) { exp += minFor(f); nExp++; }
  const allR = rows(), yR = allR.filter(r => r.f.startsWith(y)), pR = allR.filter(r => r.f.startsWith(py) && r.f.slice(5) <= (y === cy ? t.slice(5) : '12-31'));
  const sU = a => a.reduce((x, r) => x + r.monto, 0), sP = a => a.reduce((x, r) => x + r.pesos, 0);
  const two = (u, p) => [money(u) + ' USD', money(p) + ' MXN'];
  const dl = (d, cur) => (d >= 0 ? '▲ ' : '▼ ') + money(Math.abs(d)) + ' ' + cur;
  const nM = withData.length || 1, nD = inY.length || 1;
  const bestR = best ? yR.filter(r => r.f.startsWith(y + '-' + pad(best.i + 1))) : [];
  const kp = ([c, l, v, x]) => `<div class="kpi ${c}"><span class="l">${esc(l)}</span>${v.map(z => `<b class="${v.length > 1 ? 'kv' : ''}">${esc(z).replace(/ (USD|MXN)/g, '<small class="cu"> $1</small>')}</b>`).join('')}<span class="s">${esc(x)}</span></div>`;
  const grp = (h, items) => `<h3 class="kgh">${esc(h)}</h3><div class="kpis">${items.map(kp).join('')}</div>`;
  if (!inY.length) $('yKpis').innerHTML = grp('Totales del año', [['main', 'Ganancia bruta ' + y, ['$0'], 'No hay reportes en ' + y]]);
  else {
    const nW = Math.max(1, span / 7), e = finanzas(k => k.startsWith(y)), sg = n => (n < 0 ? '−' : '') + money(Math.abs(n)) + ' MXN';
    const wk = {}; yR.forEach(r => { const k = monday(r.f), o = wk[k] = wk[k] || {u: 0, p: 0, eq: 0}; o.u += r.monto; o.p += r.pesos; o.eq += r.eq; });
    const bw = Object.entries(wk).sort((a, b) => b[1].eq - a[1].eq)[0];
    const libYr = libres().filter(l => l.f.startsWith(y) && l.f <= t);
    const cuoY = sumC((sel === 'all' ? Object.keys(drivers) : [sel]).flatMap(cuotasOf).filter(c => c.fecha.startsWith(y)));
    const gasY = yR.reduce((x, r) => x + r.gas, 0), gasN = yR.filter(r => r.gas).length;
    $('yKpis').innerHTML =
      grp('Totales del año', [
        ['main', 'Ganancia bruta ' + y, two(sU(yR), sP(yR)), pR.length ? dl(sU(yR) - sU(pR), 'USD') + ' · ' + dl(sP(yR) - sP(pR), 'MXN') + ' vs. ' + py + (y === cy ? ' a la misma fecha' : '') : 'Sin datos de ' + py + ' para comparar'],
        ['', 'Ganancia neta ' + y, [money(e.usd) + ' USD', sg(e.netP)], 'bruta menos egresos (se restan de los pesos)'],
        ['', 'Egresos', [money(e.egr) + ' MXN'], 'cuotas ' + money(e.cuo) + ' · otros ' + money(e.otr)]
      ]) +
      grp('Promedios', [
        ['', 'Promedio diario', two(sU(yR) / nD, sP(yR) / nD), 'por día trabajado · ' + inY.length + ' días'],
        ['', 'Promedio semanal', two(sU(yR) / nW, sP(yR) / nW), Math.round(nW * 10) / 10 + ' semanas'],
        ['', 'Promedio mensual', two(sU(yR) / nM, sP(yR) / nM), withData.length + (withData.length === 1 ? ' mes' : ' meses') + ' con reportes'],
        ['', 'Mejor semana', bw ? two(bw[1].u, bw[1].p) : ['—'], bw ? 'semana del ' + nice(bw[0]) : ''],
        ['', 'Mejor mes', best ? two(sU(bestR), sP(bestR)) : ['—'], best ? MES[best.i][0].toUpperCase() + MES[best.i].slice(1) : '']
      ]) +
      grp('Días', [
        ['', 'Días con reporte', [String(inY.length)], 'de ' + span + ' días' + (libYr.length ? ' · ' + libYr.length + ' de descanso o incapacidad' : '')],
        ['', 'Días abajo del mínimo', [String(low)], 'en ' + y],
        ['', 'Descanso e incapacidad', [String(libYr.length)], libCount(libYr) || 'ninguno en ' + y],
        ['', 'Mínimo esperado', [money(exp) + ' USD'], nExp + ' días con mínimo · domingos y turnos sin mínimo'],
        ['', 'Días de turno', [String(yR.filter(r => r.turno).length)], yR.some(r => r.turno) ? money(sU(yR.filter(r => r.turno))) + ' USD · ' + money(sP(yR.filter(r => r.turno))) + ' MXN' : 'ninguno en ' + y]
      ]) +
      grp('Gastos', [
        ['', 'Cuotas del sindicato', [money(cuoY) + ' MXN'], 'pagadas por Marco y descontadas'],
        ['', 'Otros gastos', [money(e.otr) + ' MXN'], 'los que registras tú'],
        ['', 'Gasolina', [money(gasY) + ' MXN'], gasN + (gasN === 1 ? ' día con carga' : ' días con carga') + ' · solo control']
      ]);
  }
  yearData = months;
  drawYear();
  const byYear = {};
  allR.forEach(r => { const k = r.f.slice(0, 4), o = byYear[k] = byYear[k] || {u: 0, p: 0, d: new Set(), m: new Set()}; o.u += r.monto; o.p += r.pesos; o.d.add(r.f); o.m.add(r.f.slice(0, 7)); });
  const yk = Object.keys(byYear).sort().reverse();
  $('tYear').innerHTML = '<thead><tr><th>Año</th><th class="num">Días</th><th class="num">Ganancia bruta</th><th class="num">Egresos</th><th class="num">Ganancia neta</th></tr></thead><tbody>' +
    (yk.length ? yk.map(k => { const o = byYear[k], nm = o.m.size, fy = finanzas(f => f.startsWith(k)); return `<tr><td>${esc(k)}</td><td class="num">${o.d.size}</td><td class="num"><strong class="cPes">${esc(money(o.u))} USD</strong><br><strong>${esc(money(o.p))} MXN</strong><br><span class="note">${esc(money(o.u / nm))} USD · ${esc(money(o.p / nm))} MXN por mes</span></td><td class="num"><strong>${esc(money(fy.egr))} MXN</strong><br><span class="note">cuotas ${esc(money(fy.cuo))} · otros ${esc(money(fy.otr))}</span></td><td class="num"><strong class="cPes">${esc(money(fy.usd))} USD</strong><br><strong class="${fy.netP < 0 ? 'low' : ''}">${esc((fy.netP < 0 ? '−' : '') + money(Math.abs(fy.netP)))} MXN</strong></td></tr>`; }).join('') : '<tr><td colspan="5" class="note">Sin datos todavía.</td></tr>') + '</tbody>';
}
function drawYear() {
  const s = $('cYear'); if (!s || !yearData) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const L = 54, R = 8, T = 12, B = 26, iw = W - L - R, ih = H - T - B;
  const eg = yearData.map(m => egrUsd(f => f.startsWith(m.k)));
  const max = Math.max(35 * 31, ...yearData.map((m, i) => Math.max(m.v, m.pv, eg[m.i])));
  const {top, step} = axis(max);
  const y = v => T + ih - v / top * ih, bw = iw / 12;
  let g = HATCH('hxY');
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">$${v >= 1000 ? (v / 1000) + 'k' : v}</text>`;
  yearData.forEach(m => {
    const x = L + m.i * bw;
    if (m.pv) g += `<rect x="${x + bw * .1}" y="${y(m.pv)}" width="${bw * .8}" height="${y(0) - y(m.pv)}" rx="3" fill="var(--line)"><title>${esc(MES[m.i])} año anterior: ${esc(money(m.pv))}</title></rect>`;
    const e = eg[m.i], tt = `<title>${esc(MES[m.i])}: ${esc(money(m.v))} USD (${m.n} días)${m.vp ? ' · incluye ' + esc(money(m.vmx)) + ' MXN' : ''}${esc(egrTip(e))}</title>`;
    if (m.v) {
      g += `<rect x="${x + bw * .25}" y="${y(m.v)}" width="${bw * .5}" height="${y(0) - y(m.v)}" rx="2" fill="var(--y)">${tt}</rect>`;
      if (m.vp) g += `<rect x="${x + bw * .25}" y="${y(m.v)}" width="${bw * .5}" height="${y(m.v - m.vp) - y(m.v)}" rx="2" fill="var(--pes)">${tt}</rect>`; }
    if (e > 0) g += `<rect x="${x + bw * .25}" y="${y(e)}" width="${bw * .5}" height="${y(0) - y(e)}" rx="2" fill="url(#hxY)"${e > m.v ? ' stroke="var(--yd)" stroke-width="1.5"' : ''}>${tt}</rect>`;
    if (m.exp) g += `<line x1="${x + bw * .08}" x2="${x + bw * .92}" y1="${y(m.exp)}" y2="${y(m.exp)}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    const lab = W < 520 ? MES[m.i][0].toUpperCase() : MES[m.i].slice(0, 3);
    g += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--mute)">${lab}</text>`;
  });
  s.innerHTML = g;
}

