/* ---------- fotos ---------- */
let pendFotos = [], pendBusy = false, pendGas = null, gasBusy = false, gasSel = 'si';
function gasSelUI() {
  for (const b of $('dGasSel').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.gs === gasSel));
  $('dGasIn').classList.toggle('hide', gasSel === 'no'); $('dGasNo').classList.toggle('hide', gasSel !== 'no');
}
function renderGas() {
  const ex = drivers[dUid]?.days?.[$('dDate').value], old = ex && !libreOf(ex) && typeof ex.gasFoto === 'string' ? ex.gasFoto : '';
  $('dGasPrev').innerHTML = pendGas && okImg(pendGas) ? `<div class="thw"><img class="th" alt="Recibo de gasolina" src="${pendGas}"><button type="button" data-rmgas="1" aria-label="Quitar recibo">×</button></div>${old ? '<span class="note">Reemplaza al recibo que ya enviaste.</span>' : ''}`
    : old ? `<button type="button" class="thb" data-foto="${esc(dUid)}|${esc(old)}" aria-label="Ver recibo de gasolina enviado"><img class="th" alt=""></button><span class="note">✓ Recibo enviado</span>` : '';
  if (old && !pendGas) loadThumbs($('dGasPrev'));
}
const okImg = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
let capImg = null, capBusy = false, cuoTipo = null;
function renderCap() {
  $('aCapPrev').innerHTML = capImg && okImg(capImg) ? `<div class="thw"><img class="th" alt="Captura de la transferencia" src="${capImg}"><button type="button" data-rmcap="1" aria-label="Quitar captura">×</button></div>` : '';

}
async function shrink(file, maxSide) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    let max = maxSide || 1280, q = 0.72, out = '';
    for (let k = 0; k < 6; k++) {
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', q);
      if (out.length < 230000) return out;
      max = Math.round(max * 0.8); q = Math.max(0.5, q - 0.06);
    }
    return out.length < 250000 ? out : null;
  } finally { URL.revokeObjectURL(url); }
}
async function addFotos() {
  const files = [...$('dFoto').files]; $('dFoto').value = '';
  const msg = $('dMsg'), room = 4 - pendFotos.length;
  if (room <= 0) { msg.innerHTML = '<div class="warn">Máximo 4 fotos por reporte.</div>'; return; }
  pendBusy = true; msg.innerHTML = '<div class="note">Preparando fotos…</div>';
  let bad = 0;
  for (const f of files.slice(0, room)) { try { const d = await shrink(f); if (d) pendFotos.push(d); else bad++; } catch { bad++; } }
  pendBusy = false;
  msg.innerHTML = bad ? '<div class="warn">' + bad + (bad === 1 ? ' foto no se pudo abrir' : ' fotos no se pudieron abrir') + '. Prueba con otra o toma una captura.</div>' : (files.length > room ? '<div class="warn">Solo se agregaron ' + room + '; el máximo es 4.</div>' : '');
  renderPend();
}
function renderPend() {
  $('dThumbs').innerHTML = pendFotos.map((d, i) => `<div class="thw"><img class="th" alt="Foto ${i + 1}" src="${okImg(d) ? d : ''}"><button type="button" data-rm="${i}" aria-label="Quitar foto ${i + 1}">×</button></div>`).join('');
}
const fotoCache = {};
function loadThumbs(root) {
  for (const b of root.querySelectorAll('[data-foto]')) {
    const [uid, id] = b.dataset.foto.split('|'), img = b.querySelector('img'), key = uid + '/' + id;
    const put = s => { if (okImg(s)) img.src = s; else img.alt = 'Foto no disponible'; };
    if (key in fotoCache) { fotoCache[key].then(put); continue; }
    fotoCache[key] = db.doc(uid === '_g' ? 'privado/' + id : 'reportes/' + uid + '/fotos/' + id).get().then(s => s.exists ? s.data().img : null).catch(() => { delete fotoCache[key]; return null; });
    fotoCache[key].then(put);
  }
}

