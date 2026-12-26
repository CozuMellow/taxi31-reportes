// Taxi 31 Reportes: conexión con Firebase (acceso y base de datos).
// La página principal (index.html) habla con "claude.use('db')" y "claude.use('user')";
// este archivo entrega esas mismas funciones usando Firebase.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { runTransaction, getFirestore, doc as fdoc, collection as fcol, getDoc, setDoc, updateDoc, deleteDoc, addDoc, onSnapshot as fsnap } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig, OWNER_UID } from './config.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'taxi31_clave';

function card(html) {
  const s = $('status');
  s.classList.remove('hide', 'note');
  s.innerHTML = html;
}

if (!firebaseConfig || !firebaseConfig.apiKey) {
  card('<h2>Falta configurar Firebase</h2><p class="note">Pega la configuración de tu proyecto en <code>config.js</code>.</p>');
  throw new Error('Sin configuración de Firebase');
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const fs = getFirestore(app);

/* ---------- adaptador: mismas funciones que usa la página ---------- */
const mapErr = e => ({ code: e?.code === 'permission-denied' ? 'invalid_argument' : (e?.code === 'unavailable' ? 'unavailable' : (e?.code || 'unavailable')), message: e?.message || '' });
const wrapDoc = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
const wrapQuery = q => ({ docs: q.docs.map(wrapDoc), size: q.size, empty: q.empty, metadata: q.metadata, docChanges: () => q.docChanges() });
const guard = p => p.catch(e => { throw mapErr(e); });

function docRef(path) {
  const r = fdoc(fs, path);
  return {
    id: r.id, path,
    get: () => guard(getDoc(r).then(wrapDoc)),
    set: d => guard(setDoc(r, d)),
    update: d => guard(updateDoc(r, d)),
    delete: () => guard(deleteDoc(r)),
    onSnapshot: (next, err) => fsnap(r, s => next(wrapDoc(s)), e => err && err(mapErr(e))),
    collection: sub => colRef(path + '/' + sub)
  };
}
function colRef(path) {
  const r = fcol(fs, path);
  return {
    path,
    doc: id => docRef(path + '/' + (id || fdoc(r).id)),
    add: d => guard(addDoc(r, d).then(x => docRef(path + '/' + x.id))),
    onSnapshot: (next, err) => fsnap(r, q => next(wrapQuery(q)), e => err && err(mapErr(e)))
  };
}
// La entrega solo se confirma si cada registro sigue igual que al revisarlo.
function stable(value) {
  return JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}
async function confirmDelivery(items) {
  if (!items.length) throw new Error('Entrega vacía');
  const refs = items.map(item => fdoc(fs, item.path));
  return runTransaction(fs, async tx => {
    const snapshots = await Promise.all(refs.map(ref => tx.get(ref)));
    if (snapshots.some((s, i) => !s.exists() || stable(s.data()) !== stable(items[i].before))) {
      throw Object.assign(new Error('Registro actualizado'), {code: 'changed'});
    }
    items.forEach((item, i) => tx.update(refs[i], item.patch));
  });
}
const db = Object.freeze({ doc: docRef, collection: colRef, confirmDelivery });

function makeUser(role, uid) {
  const myId = role === 'marco' ? 'marco' : uid;
  return Object.freeze({
    id: async () => myId,
    isOwner: async () => role === 'owner',
    canEdit: async () => role === 'owner',
    can: async () => true,
    me: async () => ({ id: myId, name: role === 'owner' ? 'Fernando' : 'Marco' }),
    profiles: async ids => Object.fromEntries(ids.map(i => [i, { id: i, name: i === 'marco' ? 'Marco' : (i === uid && role === 'owner' ? 'Fernando' : 'Chofer') }]))
  });
}

/* ---------- acceso ---------- */
const params = new URLSearchParams(location.search);
const fromUrl = params.get('c');
if (fromUrl && /^[A-Za-z0-9_-]{24,64}$/.test(fromUrl)) { try { localStorage.setItem(KEY, fromUrl); } catch {} }
let clave = fromUrl;
try { clave = clave || localStorage.getItem(KEY); } catch {}

let started = false;
function start(role, u) {
  if (started) return;
  started = true;
  $('status').innerHTML = ''; $('status').classList.add('note');
  $('status').textContent = 'Conectando con los datos…';
  window.__t31r({ db, user: makeUser(role, u.uid) });
  if (role === 'owner') ownerExtras(u);
}

async function asMarco() {
  card('<p class="note">Entrando…</p>');
  try {
    const cred = auth.currentUser && auth.currentUser.isAnonymous ? { user: auth.currentUser } : await signInAnonymously(auth);
    await setDoc(fdoc(fs, 'accesos/' + cred.user.uid), { clave, visto: new Date().toISOString() });
    start('marco', cred.user);
  } catch (e) {
    try { localStorage.removeItem(KEY); } catch {}
    card('<h2>Esta liga ya no sirve</h2><p>Pídele a Fernando la liga nueva de Taxi 31 y ábrela otra vez.</p>');
  }
}

function loginScreen(msg) {
  card(`<h2>Entrar</h2>
    ${msg ? `<p class="warn">${esc(msg)}</p>` : ''}
    <p><strong>¿Eres Fernando?</strong> Entra con tu cuenta de Google.</p>
    <button class="pri" id="gIn" type="button" style="max-width:360px">Entrar con Google</button>
    <p class="note" style="margin-top:18px"><strong>¿Eres el chofer?</strong> Abre la liga que te mandó Fernando por WhatsApp. No necesitas cuenta.</p>`);
  $('gIn').onclick = async () => {
    const p = new GoogleAuthProvider();
    try { await signInWithPopup(auth, p); }
    catch (e) {
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment' || e?.code === 'auth/cancelled-popup-request') { await signInWithRedirect(auth, p); }
      else if (e?.code !== 'auth/popup-closed-by-user') loginScreen('No se pudo entrar: ' + (e?.code || 'error'));
    }
  };
}

getRedirectResult(auth).catch(() => {});
onAuthStateChanged(auth, u => {
  if (started) return;
  if (u && !u.isAnonymous) {
    if (!OWNER_UID) {
      card(`<h2>Casi listo</h2><p>Entraste con Google. Este es tu <strong>ID</strong>; cópialo y pégaselo a Claude para terminar la configuración:</p>
        <p style="font:600 18px/1.4 monospace;overflow-wrap:anywhere;background:var(--bg);padding:10px;border-radius:10px;border:1px solid var(--line)">${esc(u.uid)}</p>
        <button class="rowbtn" id="cpUid" type="button">Copiar ID</button> <button class="rowbtn" id="gOut" type="button">Cerrar sesión</button>`);
      $('cpUid').onclick = () => navigator.clipboard.writeText(u.uid).then(() => $('cpUid').textContent = 'Copiado ✓', () => {});
      $('gOut').onclick = () => signOut(auth).then(() => location.reload());
      return;
    }
    if (u.uid === OWNER_UID) return start('owner', u);
    if (clave) return asMarco();
    card('<h2>Esta cuenta no es la de Fernando</h2><p class="note">Entra con la cuenta de Google de Fernando.</p><button class="rowbtn" id="gOut" type="button">Cerrar sesión</button>');
    $('gOut').onclick = () => signOut(auth).then(() => location.reload());
    return;
  }
  if (clave) return asMarco();
  loginScreen();
});

/* ---------- extras del dueño: liga de Marco y cerrar sesión ---------- */
function rnd() { const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b & 63]).join(''); }
function ownerExtras(u) {
  const box = document.createElement('div');
  box.className = 'card';
  box.innerHTML = `<div class="toolbar" style="justify-content:space-between;margin:0"><h2 style="margin:0">Liga de Marco</h2><button type="button" class="rowbtn" id="fbOut">Cerrar sesión</button></div>
    <p class="note" style="margin-top:4px">Mándale esta liga a Marco. Con abrirla ya puede enviar reportes, fotos y avisos; no necesita cuenta. Que la guarde en la pantalla de inicio de su celular.</p>
    <div id="fbLink"><p class="note">Cargando…</p></div>`;
  const v = $('vOwner'); v.appendChild(box);
  $('fbOut').onclick = () => signOut(auth).then(() => location.reload());
  const ref = fdoc(fs, 'privado/choferes');
  const base = location.origin + location.pathname;
  fsnap(ref, s => {
    const k = s.exists() ? s.data().marco : '';
    const url = k ? base + '?c=' + k : '';
    $('fbLink').innerHTML = k
      ? `<dl class="pay"><div><span><dt>Liga privada</dt><dd style="font-size:15px">${esc(url)}</dd></span><button type="button" class="rowbtn" id="fbCopy">Copiar</button></div></dl>
         <div class="row"><a class="rowbtn" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none;color:#fff;background:#1f9d55;border-radius:10px;flex:1" href="https://wa.me/?text=${encodeURIComponent('Marco, esta es la liga para enviar tus reportes de Taxi 31: ' + url)}" target="_blank" rel="noopener">Mandar por WhatsApp</a><button type="button" class="rowbtn" id="fbNew">Crear liga nueva</button></div>
         <p class="note">“Crear liga nueva” sirve si la liga se perdió o alguien más la tiene: la anterior deja de funcionar y sus reportes se conservan.</p>`
      : `<p>Todavía no hay liga para Marco.</p><button type="button" class="pri" id="fbNew" style="max-width:320px">Crear liga de Marco</button>`;
    const c = $('fbCopy'); if (c) c.onclick = () => navigator.clipboard.writeText(url).then(() => { c.textContent = 'Copiado ✓'; setTimeout(() => c.textContent = 'Copiar', 2000); }, () => {});
    const n = $('fbNew');
    n.onclick = async () => {
      if (k && n.dataset.sure !== '1') { n.dataset.sure = '1'; n.textContent = '¿Seguro? La anterior dejará de servir'; setTimeout(() => { n.dataset.sure = ''; n.textContent = 'Crear liga nueva'; }, 5000); return; }
      n.disabled = true;
      try { await setDoc(ref, { marco: rnd(), creado: new Date().toISOString() }); } catch { n.disabled = false; n.textContent = 'No se pudo, intenta otra vez'; }
    };
  }, () => { $('fbLink').innerHTML = '<p class="warn">No se pudo leer la liga. Revisa que las reglas de Firestore estén publicadas.</p>'; });
}
