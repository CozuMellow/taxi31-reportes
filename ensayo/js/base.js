let MIN = 35, MIN_HIST = []; // mínimo diario vigente (USD) e historial [{desde, usd}]: cada cambio aplica desde su fecha, no hacia atrás
const minDe = f => { let v = 35; for (const h of MIN_HIST) if (h.desde <= f) v = h.usd; return v; };
const ENTREGA = [1, 4]; // lunes y jueves
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + (Math.round(n * 100) / 100).toLocaleString('es-MX', {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2});
const amt = (u, p) => { let t = (u || !p) ? money(u || 0) + ' USD' : ''; if (p > 0) t += (t ? ' + ' : '') + money(p) + ' MXN'; else if (p < 0) t += ' − ' + money(-p) + ' MXN'; return t; };
const CUOTAS = {semanal: {n: 'Cuota semanal', m: 350}, defuncion: {n: 'Cuota por defunción', m: 150}};
const cuotasOf = uid => Object.entries(drivers[uid]?.cuotas || {}).map(([id, c]) => ({uid, id, tipo: CUOTAS[c.tipo] ? c.tipo : 'semanal', monto: +c.monto || 0, fecha: validDate(c.fecha) ? c.fecha : '', nota: String(c.nota || ''), foto: typeof c.foto === 'string' && /^[\w.~:@+-]+$/.test(c.foto) ? c.foto : '', creado: String(c.creado || ''), descontada: !!c.descontada, descontadaEl: validDate(c.descontadaEl) ? c.descontadaEl : '', visto: !!c.visto})).sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado));
const cuotasPend = uid => cuotasOf(uid).filter(c => !c.descontada);
const sumC = a => a.reduce((s, c) => s + c.monto, 0);
const mxn = p => p ? ' · + ' + money(p) + ' MXN' : '';
let TC = 18;
const eqUsd = (u, p, tc) => (+u || 0) + (+p || 0) / (+tc >= 1 ? +tc : TC);
const isSun = f => /^\d{4}-\d{2}-\d{2}$/.test(f || '') && parse(f).getDay() === 0; // los domingos no hay mínimo
// Día de turno (lo marca Marco en su reporte): no hay mínimo.
const esTurno = f => Object.values(drivers).some(d => d.days?.[f]?.turno && !libreOf(d.days[f]));
const minFor = f => isSun(f) || esTurno(f) ? 0 : minDe(f);
const isLow = r => eqUsd(r.monto, r.pesos, r.tc) < minFor(r.f || r.fecha);
const usdEq = n => money(n) + ' USD';
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const monday = s => { const d = parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
const MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIA = ['dom','lun','mar','mié','jue','vie','sáb'];
const nice = s => { const d = parse(s); return DIA[d.getDay()] + ' ' + d.getDate() + ' ' + MES[d.getMonth()].slice(0, 3); };
const monthName = k => { const [y, m] = k.split('-'); return MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1) + ' ' + y; };
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const LIBRE = {descanso: 'Descanso', incapacidad: 'Incapacidad', otro: 'No trabajó'};
const LIBRE_C = {descanso: 'D', incapacidad: 'I', otro: 'N'};
const libreOf = r => r && LIBRE[r.libre] ? r.libre : '';
const LIB_MAX = 60; // días hacia adelante que se pueden marcar
const amtH = (u, p) => `<span class="amt2">${u || !p ? `<span class="u">${esc(money(u || 0))}<small>USD</small></span>` : ''}${p ? `<span class="p">${p < 0 ? '−' : ''}${esc(money(Math.abs(p)))}<small>MXN</small></span>` : ''}</span>`;
const amtI = (u, p) => `<span class="amtI">${u || !p ? `<b class="usd">${esc(money(u || 0))}</b> USD` : ''}${p ? `${u ? ' + ' : ''}<b class="pes">${p < 0 ? '−' : ''}${esc(money(Math.abs(p)))}</b> MXN` : ''}</span>`;
const turTag = '<span class="ch c-cm">🚕 De turno</span>';
const repChips = d => [d.turno ? turTag : '', +d.gasolina ? `<span class="ch c-gas">⛽ ${esc(money(+d.gasolina))}</span>` : d.sinGas ? '<span class="ch c-nog">🚫 Sin gasolina</span>' : '', d.comentario ? '<span class="ch c-cm">💬 Comentario</span>' : '', Array.isArray(d.fotos) && d.fotos.length ? `<span class="ch c-cm">📷 ${d.fotos.length} ${d.fotos.length === 1 ? 'foto' : 'fotos'}</span>` : '', isLow(d) ? '<span class="ch c-bajo">▼ Abajo del mínimo</span>' : ''].join('');
const libTag = t => `<span class="tag lib">${esc(LIBRE[t])}</span>`;

let db = null, user = null, me = null;
let mons = [], anos = []; // gráficas por mes y por año
let drivers = {};      // uid -> {name, days: {fecha: data}}
let unsubs = {};
let sel = 'all';
let names = {};

/* ---------- tamaño de letra: Normal, Grande, Muy grande ---------- */
{
  const SZ = [1, 1.15, 1.3], NOM = ['normal', 'grande', 'muy grande'], root = document.documentElement;
  const cur = () => Math.max(0, SZ.indexOf(+root.style.zoom || 1));
  const label = () => { const i = cur(); $('letra').setAttribute('aria-label', 'Letra ' + NOM[i] + '. Tocar para ' + (i === SZ.length - 1 ? 'volver a normal' : 'agrandar')); $('letra').setAttribute('aria-pressed', String(i > 0)); };
  $('letra').onclick = () => { const z = SZ[(cur() + 1) % SZ.length]; root.style.zoom = z === 1 ? '' : z; try { localStorage.setItem('taxi31_beta_letra', z); } catch {} label(); };
  label();
}
/* ---------- modo día / noche ---------- */
{
  const root = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : mq.matches;
  const paint = () => { root.classList.toggle('dk', isDark()); $('tema').setAttribute('aria-label', isDark() ? 'Cambiar a modo día' : 'Cambiar a modo noche'); if (typeof drawDaily === 'function') { drawDaily(); drawWeek(); drawMes(); drawAno(); } };
  $('tema').onclick = () => { root.dataset.theme = isDark() ? 'light' : 'dark'; try { localStorage.setItem('taxi31_beta_tema', root.dataset.theme); } catch {} paint(); };
  mq.addEventListener('change', paint); paint();
}
const estadoApp = (t) => { const s = $('status'); s.textContent = t; s.classList.toggle('hide', !t); };

