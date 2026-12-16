if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
(() => { let ev = null; const box = document.getElementById('instalar');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; let no = 0; try { no = +localStorage.getItem('taxi31_beta_noinst') || 0; } catch {} if (Date.now() - no > 7 * 864e5) box.classList.remove('hide'); });
  document.getElementById('instalarB').onclick = async () => { if (!ev) return; ev.prompt(); try { await ev.userChoice; } catch {} ev = null; box.classList.add('hide'); };
  document.getElementById('instalarX').onclick = () => { box.classList.add('hide'); try { localStorage.setItem('taxi31_beta_noinst', Date.now()); } catch {} };
  addEventListener('appinstalled', () => box.classList.add('hide')); })();
