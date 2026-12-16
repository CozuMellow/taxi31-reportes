/* ---------- gráficas ---------- */
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function axis(max) { const step = max <= 100 ? 20 : max <= 300 ? 50 : max <= 1000 ? 200 : Math.ceil(max / 5 / 100) * 100; return {top: Math.ceil(max / step) * step || step, step}; }
// Barra apilada (dólares abajo, pesos arriba) con solo las esquinas de arriba redondeadas.
const barP = (x, w, yt, yb, r) => { const h = yb - yt; if (h <= 0.3) return ''; r = Math.min(r, w / 2, h); return `M${x},${yb}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + w - r}Q${x + w},${yt} ${x + w},${yt + r}V${yb}Z`; };
const colStack = (x, w, u, pe, y, op, t, r = 3) => { const tot = u + pe; let o = op < 1 && tot > 0 ? `<path d="${barP(x, w, y(tot), y(0), r)}" fill="var(--card)"/>` : ''; if (u > 0) o += `<path d="${pe > 0 ? `M${x},${y(0)}V${y(u)}H${x + w}V${y(0)}Z` : barP(x, w, y(u), y(0), r)}" fill="var(--y)" opacity="${op}">${t}</path>`; if (pe > 0) o += `<path d="${u > 0 ? barP(x, w, y(tot), y(u), r) : barP(x, w, y(tot), y(0), r)}" fill="var(--pes)" opacity="${op}">${t}</path>`; return o; };
const refLbl = (x, yy, txt) => `<text x="${x}" y="${yy}" text-anchor="start" font-size="12" font-weight="600" fill="var(--mute)" stroke="var(--card)" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${txt}</text>`;
const HATCH = id => `<defs><pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="rgba(0,0,0,.45)"/><line x1="0" y1="0" x2="0" y2="7" stroke="#fff" stroke-width="3" stroke-opacity=".8"/></pattern></defs>`;
const egrUsd = inK => { const r = finanzas(inK); return r.egr > 0 ? r.egr / TC : 0; };
const egrTip = e => e > 0 ? `\nEgresos (cuotas y gastos): ${money(Math.round(e * TC))} MXN ≈ ${money(e)} USD` : '';
const axLbl = v => '$' + (v >= 1000 ? (v / 1000) + 'k' : v);
function stackTip(lbl, u, mx) { return `<title>${esc(lbl)}: ${esc(money(u))} USD${mx ? ' + ' + esc(money(mx)) + ' MXN' : ''}</title>`; }
function drawDaily() {
  const s = $('cDaily'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const L = 44, R = 8, T = 12, B = 26, iw = W - L - R, ih = H - T - B;
  const {top, step} = axis(Math.max(...daily.map(d => minDe(d.f) * 1.6), ...daily.map(d => d.u + d.pe)));
  const y = v => T + ih - v / top * ih, bw = iw / daily.length;
  let g = '';
  daily.forEach((d, i) => { if (isSun(d.f)) g += `<rect x="${L + i * bw + 1}" y="${T}" width="${bw - 2}" height="${ih}" rx="3" fill="var(--sun)" opacity=".7"><title>${esc(nice(d.f))}: domingo, sin mínimo</title></rect>`; });
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${axLbl(v)}</text>`;
  daily.forEach((d, i) => { const mn = minDe(d.f); if (!isSun(d.f) && !esTurno(d.f)) g += `<line x1="${L + i * bw}" x2="${L + (i + 1) * bw}" y1="${y(mn)}" y2="${y(mn)}" stroke="var(--mute)" stroke-dasharray="5 4" stroke-width="1.5" opacity=".8"><title>Mínimo del ${esc(nice(d.f))}: ${esc(money(mn))} USD</title></line>`; });
  daily.forEach((d, i) => {
    const x = L + i * bw, t = d.rep ? stackTip(nice(d.f), d.u, d.mx) : `<title>${esc(nice(d.f))}: sin reporte</title>`;
    if (!d.rep && d.lib) g += `<text x="${x + bw / 2}" y="${y(0) - 4}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--lib)"><title>${esc(nice(d.f))}: ${esc(LIBRE[d.lib].toLowerCase())}</title>${LIBRE_C[d.lib]}</text>`;
    else if (!d.rep) g += `<circle cx="${x + bw / 2}" cy="${y(0) - 4}" r="1.6" fill="var(--mute)" opacity=".55">${t}</circle>`;
    else {
      const tot = d.u + d.pe;
      if (d.tur) g += `<text x="${x + bw / 2}" y="${y(tot) - 4}" text-anchor="middle" font-size="12" font-weight="800" stroke="var(--card)" stroke-width="3" paint-order="stroke" fill="var(--lib)"><title>${esc(nice(d.f))}: de turno, sin mínimo</title>T</text>`;
      g += `<rect x="${x}" y="${T}" width="${bw}" height="${ih}" fill="transparent">${t}</rect>` + colStack(x + bw * .15, bw * .7, d.u, d.pe, y, 1, t, 2);
      if (d.low) g += `<text x="${x + bw / 2}" y="${y(tot) - 4}" text-anchor="middle" font-size="11" fill="var(--red)" stroke="var(--card)" stroke-width="3" paint-order="stroke">▼${t}</text>`;
    }
    const every = Math.max(5, Math.ceil(40 / bw));
    if ((daily.length - 1 - i) % every === 0) { const dt = parse(d.f); g += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--mute)">${dt.getDate()}/${dt.getMonth() + 1}</text>`; }
  });
  s.innerHTML = g;
}
const minSem = w => { let x = 0; for (let k = 0; k < 7; k++) x += minFor(addDays(w, k)); return x; };
function drawWeek() {
  const s = $('cWeek'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const L = 50, R = 8, T = 18, B = 26, iw = W - L - R, ih = H - T - B;
  const eg = weeks.map(w => egrUsd(f => f >= w.f && f <= addDays(w.f, 6)));
  const {top, step} = axis(Math.max(...weeks.map((w, i) => Math.max(w.u + w.pe, eg[i], minSem(w.f)))));
  const y = v => T + ih - v / top * ih, bw = iw / weeks.length;
  let g = HATCH('hxW');
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${axLbl(v)}</text>`;
  weeks.forEach((wk, i) => { const mn = minSem(wk.f); g += `<line x1="${L + i * bw}" x2="${L + (i + 1) * bw}" y1="${y(mn)}" y2="${y(mn)}" stroke="var(--mute)" stroke-dasharray="5 4" stroke-width="1.5" opacity=".8"><title>Mínimo de la semana del ${esc(nice(wk.f))}: ${esc(money(mn))} USD</title></line>`; });
  weeks.forEach((wk, i) => {
    const x = L + i * bw, last = i === weeks.length - 1, tot = wk.u + wk.pe, t = stackTip('Semana del ' + nice(wk.f) + (last ? ' (actual)' : ''), wk.u, wk.mx).replace('</title>', esc(egrTip(eg[i])) + '</title>');
    g += `<rect x="${x}" y="${T}" width="${bw}" height="${ih}" fill="transparent">${t}</rect>` + colStack(x + bw * .18, bw * .64, wk.u, wk.pe, y, last ? .5 : 1, t);
    if (eg[i] > 0) g += `<rect x="${x + bw * .18}" y="${y(eg[i])}" width="${bw * .64}" height="${Math.max(0, y(0) - y(eg[i]))}" rx="3" fill="url(#hxW)"${eg[i] > tot ? ' stroke="var(--yd)" stroke-width="1.5"' : ''}>${t}</rect>`;
    if ((weeks.length - 1 - i) % Math.max(1, Math.ceil(40 / bw)) === 0) { const dt = parse(wk.f); g += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--mute)">${dt.getDate()}/${dt.getMonth() + 1}</text>`; }
  });
  s.innerHTML = g;
}
function barsChart(svgId, items, opt) {
  const s = $(svgId); if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const hx = 'hx' + svgId, L = 54, R = 8, T = 14, B = 26, iw = W - L - R, ih = H - T - B;
  const eg = items.map(opt.egr), {top, step} = axis(Math.max(50, ...items.map((m, i) => Math.max(m.u + m.pe, m.prev || 0, eg[i], m.exp || 0))));
  const y = v => T + ih - v / top * ih, bw = iw / items.length;
  let g = HATCH(hx);
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${axLbl(v)}</text>`;
  items.forEach((m, i) => { if (m.exp) g += `<line x1="${L + i * bw + bw * .08}" x2="${L + i * bw + bw * .92}" y1="${y(m.exp)}" y2="${y(m.exp)}" stroke="var(--mute)" stroke-width="2" stroke-dasharray="4 3"><title>${esc(opt.tit(m))}: mínimo esperado ${esc(money(m.exp))} USD</title></line>`; });
  items.forEach((m, i) => {
    const x = L + i * bw, tot = m.u + m.pe, last = i === items.length - 1, t = stackTip(opt.tit(m) + (last ? ' (en curso)' : '') + (m.n ? ' · ' + m.n + (m.n === 1 ? ' día' : ' días') : ''), m.u, m.mx).replace('</title>', esc((m.prev ? '\nMismo mes del año anterior: ' + money(m.prev) + ' USD' : '') + (m.exp ? '\nMínimo esperado: ' + money(m.exp) + ' USD' : '') + egrTip(eg[i])) + '</title>');
    g += `<rect x="${x}" y="${T}" width="${bw}" height="${ih}" fill="transparent">${t}</rect>`;
    if (m.prev) g += `<rect x="${x + bw * .1}" y="${y(m.prev)}" width="${bw * .8}" height="${y(0) - y(m.prev)}" rx="3" fill="var(--line)">${t}</rect>`;
    g += colStack(x + bw * .22, bw * .56, m.u, m.pe, y, last ? .5 : 1, t);
    if (eg[i] > 0) g += `<rect x="${x + bw * .22}" y="${y(eg[i])}" width="${bw * .56}" height="${Math.max(0, y(0) - y(eg[i]))}" rx="3" fill="url(#${hx})"${eg[i] > tot ? ' stroke="var(--yd)" stroke-width="1.5"' : ''}>${t}</rect>`;
    g += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(opt.lbl(m, W))}</text>`;
  });
  s.innerHTML = g;
}
function drawMes() { barsChart('cMes', mons, {egr: m => egrUsd(f => f.startsWith(m.k)), tit: m => MES[m.i][0].toUpperCase() + MES[m.i].slice(1) + ' ' + m.k.slice(0, 4), lbl: (m, W) => W < 520 ? MES[m.i][0].toUpperCase() : MES[m.i].slice(0, 3)}); }
function drawAno() { barsChart('cAno', anos, {egr: m => egrUsd(f => f.startsWith(m.y)), tit: m => 'Año ' + m.y, lbl: m => m.y}); }
const roCharts = new ResizeObserver(() => { drawDaily(); drawWeek(); drawMes(); drawAno(); drawGas(); drawEgr(); });
setupGasModo(); roCharts.observe($('cGas')); roCharts.observe($('cEgr'));
$('entModo').onclick = e => { const b = e.target.closest('[data-em]'); if (!b) return; const m = b.dataset.em;
  for (const x of $('entModo').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
  for (const [k, id] of [['dia', 'entDia'], ['sem', 'entSem'], ['mes', 'entMes'], ['ano', 'entAno']]) $(id).classList.toggle('hide', k !== m);
  ({dia: drawDaily, sem: drawWeek, mes: drawMes, ano: drawAno})[m](); }; roCharts.observe($('cDaily')); roCharts.observe($('cWeek')); roCharts.observe($('cMes')); roCharts.observe($('cAno'));

