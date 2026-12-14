/* みんなの水やりガーデン — Firebase bridge.
   Gives the game the same db / user / room interface it uses on claude.ai, backed by
   Firebase Auth (Google or email), Cloud Firestore (everyone's plots) and the Realtime Database
   (who has the garden open right now: position, character, emotes, chat). */
const V = '13.5.0', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
const ready = window.__fbReady || (() => { });
const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('emu');

/* ---------- login screen ---------- */
const css = `
#auth{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(14,26,20,.42);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
#auth.show{display:flex}
#auth .adlg{width:min(400px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:22px 22px 18px}
#auth h1{margin:0 0 6px;font-size:22px}
#auth p{margin:0 0 14px;color:var(--mute);font-size:14px;line-height:1.6}
#auth .gbtn{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:#fff;color:#1f1f1f;border:1px solid #c9c9c9;box-shadow:none}
#auth .gbtn svg{width:20px;height:20px}
#auth .or{display:flex;align-items:center;gap:10px;margin:16px 0 12px;color:var(--mute);font-size:12px;font-weight:700}
#auth .or::before,#auth .or::after{content:"";flex:1;height:1px;background:var(--line)}
#auth label{display:block;font-size:12px;font-weight:700;color:var(--mute);margin:0 0 4px}
#auth input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--if);color:var(--ink);margin-bottom:10px}
#auth .row2{display:flex;gap:8px;margin-top:4px}
#auth .row2 .btn{flex:1}
#auth .lnk{border:0;background:none;color:var(--water);font:inherit;font-size:13px;font-weight:700;padding:8px 0 0;cursor:pointer}
#auth .err{min-height:1.4em;margin:10px 0 0;color:var(--bad);font-size:13px;font-weight:700;line-height:1.5}
#auth .ok{color:#2f7d4a}
#auth small{display:block;margin-top:10px;color:var(--mute);font-size:12px;line-height:1.6}
#auth .busy{opacity:.6;pointer-events:none}`;
const GICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
let ui = null;
function loginUI() {
  if (ui) return ui;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  const el = document.createElement('div'); el.id = 'auth'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'authh');
  el.innerHTML = `<div class="panel adlg">
<h1 id="authh">みんなの水やりガーデン</h1>
<p>アカウントでログインすると、ほかの人と同じ庭で花を育てたり、キャラクターで会ったりできます。</p>
<button class="btn gbtn" id="ag" type="button">${GICON}Googleでログイン</button>
<div class="or">またはメールアドレスで</div>
<form id="af" novalidate>
<label for="ae">メールアドレス</label><input id="ae" type="email" autocomplete="email" inputmode="email" required>
<label for="ap">パスワード（6文字以上）</label><input id="ap" type="password" autocomplete="current-password" minlength="6" required>
<div class="row2"><button class="btn" type="submit" id="ain">ログイン</button><button class="btn ghost" type="button" id="aup">新しく登録</button></div>
</form>
<button class="lnk" type="button" id="arst">パスワードを忘れたとき</button>
<p class="err" id="aerr" role="alert" aria-live="assertive"></p>
<small>メールアドレスはほかの人には表示されません。庭に表示されるのは、このあと決める名前だけです。<br>LINEなどのアプリ内ブラウザではGoogleログインができないことがあります。そのときはSafariやChromeで開くか、メールアドレスで登録してください。</small>
</div>`;
  document.body.append(el);
  ui = el; return el;
}
const ERR = {
  'auth/invalid-email': 'メールアドレスの形式が正しくありません。',
  'auth/missing-email': 'メールアドレスを入力してください。',
  'auth/missing-password': 'パスワードを入力してください。',
  'auth/weak-password': 'パスワードは6文字以上にしてください。',
  'auth/password-does-not-meet-requirements': 'パスワードの条件を満たしていません。もう少し長く・複雑にしてください。',
  'auth/email-already-in-use': 'このメールアドレスはすでに登録されています。「ログイン」を押してください。',
  'auth/invalid-credential': 'メールアドレスかパスワードが違います。はじめての人は「新しく登録」を押してください。',
  'auth/invalid-login-credentials': 'メールアドレスかパスワードが違います。はじめての人は「新しく登録」を押してください。',
  'auth/wrong-password': 'メールアドレスかパスワードが違います。',
  'auth/user-not-found': 'このメールアドレスは登録されていません。「新しく登録」を押してください。',
  'auth/user-disabled': 'このアカウントは利用できなくなっています。',
  'auth/too-many-requests': '何度も失敗したため、しばらく待ってからもう一度ためしてください。',
  'auth/popup-blocked': 'ログイン用の小さな画面がブロックされました。ブラウザでポップアップを許可してから、もう一度押してください。',
  'auth/network-request-failed': '通信できませんでした。電波のよい場所でもう一度ためしてください。',
  'auth/operation-not-allowed': 'このログイン方法はまだ有効になっていません（庭の管理者がFirebaseで設定する必要があります）。',
  'auth/unauthorized-domain': 'このアドレスからのログインが許可されていません（庭の管理者がFirebaseで設定する必要があります）。',
  'auth/web-storage-unsupported': 'このブラウザの設定ではログイン情報を保存できません。プライベートモードを解除するか、別のブラウザでためしてください。',
  'auth/operation-not-supported-in-this-environment': 'このブラウザではGoogleログインが使えません。SafariやChromeで開くか、メールアドレスで登録してください。',
};
const SILENT = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']);
const errMsg = e => { const c = e && e.code; return SILENT.has(c) ? '' : ERR[c] || `ログインできませんでした（${c || (e && e.message) || '不明なエラー'}）。`; };

/* ---------- start ---------- */
(async () => {
  let A, AU, FS, DB;
  try { [A, AU, FS, DB] = await Promise.all(['firebase-app', 'firebase-auth', 'firebase-firestore', 'firebase-database'].map(n => import(CDN + n + '.js'))); }
  catch (e) { console.error('Firebase SDK did not load', e); return ready(null); }
  let cfg;
  try {
    if (EMU) cfg = { apiKey: 'demo-key', authDomain: location.host, projectId: 'demo-garden', databaseURL: 'https://demo-garden-default-rtdb.firebaseio.com', appId: '1:0:web:0' };
    else if (window.FIREBASE_CONFIG) cfg = window.FIREBASE_CONFIG;
    else { const r = await fetch('/__/firebase/init.json', { cache: 'no-store' }); if (!r.ok) throw new Error('init.json ' + r.status); cfg = await r.json(); }
  } catch (e) { console.error('Firebase config not found', e); return ready(null); }
  const app = A.initializeApp(cfg);
  const auth = AU.getAuth(app); auth.languageCode = 'ja';
  const fs = FS.initializeFirestore(app, { ignoreUndefinedProperties: true });
  let rdb = null; try { if (cfg.databaseURL) rdb = DB.getDatabase(app); } catch (e) { console.warn('Realtime Database unavailable', e); }
  if (EMU) window.__fb = { app, auth, fs, rdb, FS, DB, AU };
  if (EMU) { AU.connectAuthEmulator(auth, `http://${location.hostname}:9099`, { disableWarnings: true }); FS.connectFirestoreEmulator(fs, location.hostname, 8080); if (rdb) DB.connectDatabaseEmulator(rdb, location.hostname, 9000); }

  /* login screen wiring */
  const el = loginUI(), $a = s => el.querySelector(s), errEl = $a('#aerr');
  const say = (t, ok) => { errEl.textContent = t; errEl.classList.toggle('ok', !!ok); };
  const busy = async (fn) => { el.querySelector('.adlg').classList.add('busy'); try { await fn(); } catch (e) { say(errMsg(e)); } finally { el.querySelector('.adlg').classList.remove('busy'); } };
  const creds = () => [$a('#ae').value.trim(), $a('#ap').value];
  $a('#ag').onclick = () => busy(async () => {
    say(''); const pv = new AU.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
    try { await AU.signInWithPopup(auth, pv); }
    catch (e) { if (e && e.code === 'auth/popup-blocked') { say('ログイン画面に移動します…', true); await AU.signInWithRedirect(auth, pv); } else throw e; }
  });
  $a('#af').onsubmit = ev => { ev.preventDefault(); busy(async () => { say(''); const [m, p] = creds(); await AU.signInWithEmailAndPassword(auth, m, p); }); };
  $a('#aup').onclick = () => busy(async () => { say(''); const [m, p] = creds(); if (p.length < 6) throw { code: 'auth/weak-password' }; await AU.createUserWithEmailAndPassword(auth, m, p); });
  $a('#arst').onclick = () => busy(async () => { const [m] = creds(); if (!m) throw { code: 'auth/missing-email' }; await AU.sendPasswordResetEmail(auth, m); say('パスワードを設定し直すメールを送りました（届かないときは迷惑メールフォルダも見てください）。', true); });
  AU.getRedirectResult(auth).catch(e => say(errMsg(e)));

  let started = false;
  AU.onAuthStateChanged(auth, u => {
    if (!u) { if (started) location.reload(); else { el.classList.add('show'); setTimeout(() => { if (!matchMedia('(pointer:coarse)').matches) $a('#ae').focus(); }, 50); } return; }
    el.classList.remove('show');
    if (started) return; started = true;
    addLogout(auth, AU, u);
    const room = makeRoom(DB, rdb, u.uid);
    ready({ use: async n => n === 'db' ? makeDb(FS, fs) : n === 'user' ? makeUser(u) : n === 'room' ? room : null });
  });
})();

/* ---------- db: plots in Cloud Firestore ---------- */
function makeDb(FS, fs) {
  const code = e => { const c = e && e.code; return { code: c === 'resource-exhausted' ? 'quota_exceeded' : c || 'upstream_error', message: e && e.message }; };
  const wrap = p => p.catch(e => { throw code(e); });
  return {
    collection: name => ({ onSnapshot: (next, err) => FS.onSnapshot(FS.collection(fs, name), next, e => { console.error('Firestore', e); if (err) err(code(e)); }) }),
    doc: path => { const r = FS.doc(fs, path); return { set: d => wrap(FS.setDoc(r, d)), update: d => wrap(FS.updateDoc(r, d)), delete: () => wrap(FS.deleteDoc(r)) }; },
  };
}
function makeUser(u) { return { id: async () => u.uid, isOwner: async () => false, can: async () => true }; }

/* ---------- logout button (next to the help button) ---------- */
function addLogout(auth, AU, u) {
  const help = document.getElementById('help'); if (!help || document.getElementById('logout')) return;
  const b = document.createElement('button'); b.className = 'ib'; b.id = 'logout'; b.type = 'button'; b.title = 'ログアウト'; b.setAttribute('aria-label', 'ログアウト');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>';
  b.onclick = async () => { if (!confirm(`${u.email || 'Googleアカウント'} でログイン中です。ログアウトしますか？`)) return; await AU.signOut(auth); location.reload(); };
  help.parentNode.insertBefore(b, help);
}

/* ---------- room: who is here now, in the Realtime Database ----------
   ps/{peer} holds the slow-changing part of a tab's presence (name, character, last emote/chat),
   pm/{peer} the fast part (position). Both are removed by the server when the tab disconnects. */
function makeRoom(DB, rdb, uid) {
  if (!rdb) return null;
  const me = Array.from(crypto.getRandomValues(new Uint8Array(14)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const DYN = new Set(['x', 'z', 'tx', 'tz']);
  const E = new Map(); let snap = Object.freeze([]), prev = new Map(); const dirty = new Set(); let qT = 0;
  const pl = new Set(), cl = new Set(), el = new Set();
  let conn = false, mine = {}, has = false, wrote = { s: null, m: null }, mT = 0, mTimer = 0;
  const parse = v => { if (!v || typeof v !== 'object' || typeof v.by !== 'string' || typeof v.j !== 'string') return null; try { const o = JSON.parse(v.j); return o && typeof o === 'object' && !Array.isArray(o) ? { by: v.by, o } : null; } catch { return null; } };
  const peerObj = (id, e) => e.obj || (e.obj = Object.freeze({ peer: id, by: e.by, isMe: e.by === uid, sameTab: id === me, kind: 'viewer', guest: false, presence: Object.freeze(Object.assign({}, e.m || {}, e.s)), updatedAt: e.at }));
  const touch = id => { dirty.add(id); if (!qT) qT = setTimeout(flush, 30); };
  function flush() {
    qT = 0; const joined = [], left = [], updated = [];
    for (const id of dirty) { const b = prev.get(id), e = E.get(id), a = e && e.s ? peerObj(id, e) : null; if (!b && a) joined.push(a); else if (b && !a) left.push(b); else if (b && a && b !== a) updated.push(a); }
    dirty.clear(); if (!joined.length && !left.length && !updated.length) return;
    prev = new Map(); const arr = []; for (const [id, e] of E) if (e.s) { const o = peerObj(id, e); prev.set(id, o); arr.push(o); }
    snap = Object.freeze(arr);
    const ch = Object.freeze({ peers: snap, joined: Object.freeze(joined), left: Object.freeze(left), updated: Object.freeze(updated) });
    for (const fn of pl) try { fn(ch); } catch (err) { console.error(err); }
  }
  const part = k => (s, rm) => {
    const id = s.key; let e = E.get(id);
    if (rm) { if (!e) return; e[k] = null; e.obj = null; if (!e.s && !e.m) E.delete(id); touch(id); return; }
    const v = parse(s.val()); if (!v) return;
    if (!e) { e = { by: v.by, s: null, m: null, at: 0, obj: null }; E.set(id, e); }
    if (e.by !== v.by) return;
    e[k] = v.o; e.at = Date.now(); e.obj = null; touch(id);
  };
  const fail = err => { console.error('Realtime Database', err); const x = { code: 'not_granted', message: String(err && err.message || err) }; for (const f of el) try { f(x); } catch { } el.clear(); };
  for (const [k, path] of [['s', 'ps'], ['m', 'pm']]) { const r = DB.ref(rdb, path), f = part(k); DB.onChildAdded(r, s => f(s), fail); DB.onChildChanged(r, s => f(s), fail); DB.onChildRemoved(r, s => f(s, true), fail); }
  const split = () => { const s = {}, m = {}; for (const k in mine) (DYN.has(k) ? m : s)[k] = mine[k]; return [JSON.stringify(s), JSON.stringify(m)]; };
  const put = (path, j) => DB.set(DB.ref(rdb, path + '/' + me), { by: uid, j, t: DB.serverTimestamp() }).catch(e => console.warn('presence write', e && e.code));
  function push(force) {
    if (!has) return;
    const [js, jm] = split();
    if (force || js !== wrote.s) { wrote.s = js; put('ps', js); }
    if (force || jm !== wrote.m) {
      const go = () => { mTimer = 0; mT = Date.now(); const j2 = split()[1]; if (j2 === wrote.m && !force) return; wrote.m = j2; put('pm', j2); };
      const wait = 110 - (Date.now() - mT); if (force || wait <= 0) go(); else if (!mTimer) mTimer = setTimeout(go, wait);
    }
  }
  DB.onValue(DB.ref(rdb, '.info/connected'), s => {
    const c = !!s.val();
    if (c) Promise.all([DB.onDisconnect(DB.ref(rdb, 'ps/' + me)).remove(), DB.onDisconnect(DB.ref(rdb, 'pm/' + me)).remove()]).catch(() => { }).then(() => push(true));
    if (c !== conn) { conn = c; for (const f of cl) try { f(c); } catch { } }
  });
  addEventListener('pagehide', () => { if (has) { DB.remove(DB.ref(rdb, 'ps/' + me)).catch(() => { }); DB.remove(DB.ref(rdb, 'pm/' + me)).catch(() => { }); } });
  return Object.freeze({
    presence(patch) {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return Promise.reject({ code: 'invalid_argument', message: 'patch must be an object' });
      const next = Object.assign({}, mine); for (const k of Object.keys(patch)) { if (patch[k] === null) delete next[k]; else next[k] = patch[k]; }
      let j; try { j = JSON.stringify(next); } catch { return Promise.reject({ code: 'invalid_argument', message: 'not JSON' }); }
      if (new TextEncoder().encode(j).length > 4096) return Promise.reject({ code: 'invalid_argument', message: 'presence over 4 KiB' });
      mine = next; has = true; push(false); return Promise.resolve();
    },
    peers: () => snap,
    onPeers(fn, onErr) { pl.add(fn); if (onErr) el.add(onErr); setTimeout(() => { if (pl.has(fn)) fn(Object.freeze({ peers: snap, joined: snap, left: Object.freeze([]), updated: Object.freeze([]) })); }, 0); return () => { pl.delete(fn); }; },
    connected: () => conn,
    onConnection(fn) { cl.add(fn); setTimeout(() => { if (cl.has(fn)) fn(conn); }, 0); return () => { cl.delete(fn); }; },
    /* watering is already shared live through Firestore, so moments on topics are not needed here */
    on: () => () => { },
    emit: () => Promise.resolve(),
  });
}
