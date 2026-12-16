/* ---------- arranque ---------- */
(async () => {
  let timer;
  try {
    [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  } catch (e) { db = null; }
  timer = setTimeout(() => estadoApp('Los datos tardan en llegar. Revisa tu conexión; la página seguirá intentando.'), 10000);
  if (!db || !user) { clearTimeout(timer); estadoApp('No se pudo conectar. Vuelve a abrir la liga que te mandó Fernando.'); $('who').textContent = 'Sin sesión'; return; }
  me = await user.id();
  const owner = (await user.isOwner()) ?? false;
  amOwner = owner;
  if (owner) { initDriverUI(); startOwner(timer); setupViews(); setupOwnerPay(); } else startDriver(timer);
  watchPay();
})();
