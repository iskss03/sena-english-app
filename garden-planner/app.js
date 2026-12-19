{
const D = window.GP_DATA, MAP = window.JP_MAP, I = window.GP_ICON, ART = window.GP_ART;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PL = Object.fromEntries(D.PLANTS.map(p => [p.id, p]));
const PF = Object.fromEntries(D.PREFS.map(p => [p.id, p]));
const CAT_KEYS = D.CATS.map(c => c[0]);
const ZONE_KEYS = Object.keys(D.ZONES);
const CAT_ICON = { veg: 'sprout', leaf: 'leafy', fruit: 'cherry', herb: 'mint', flower: 'bloom' };
const CAT_COL = { veg: '#5f8f52', leaf: '#6aa05a', fruit: '#c8463e', herb: '#7ab05a', flower: '#d0608a' };
const ALIAS = { tomato: 'トマト', goya: 'ニガウリ ツルレイシ', shiso: 'シソ 青じそ', pakuchi: 'コリアンダー シャンツァイ', nasu: '茄子', kyuri: '胡瓜', negi: 'ネギ 万能ねぎ', himawari: '向日葵 sunflower', asagao: '朝顔', ichigo: '苺 strawberry', suika: '西瓜 watermelon', kabocha: 'かぼちゃ 南瓜', corn: 'とうもろこし スイートコーン', rakkasei: 'ピーナッツ 落花生', satsuma: '薩摩芋', potato: 'じゃがいも 馬鈴薯', spinach: 'ほうれん草', komatsuna: '小松菜', mizuna: '水菜', kabu: 'かぶ 蕪', edamame: '枝豆 大豆', basil: 'バジリコ', hozuki: 'ほおずき ゴールデンベリー', blueberry: 'blueberry', raspberry: 'キイチゴ 木苺', melon: 'プリンスメロン マクワウリ' };
// Claudeで調べて追加した植物を一覧に加える
function regPlant(c) {
  if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !/^x_[a-z0-9]+$/.test(c.id)) return;
  if (D.PLANTS.some(p => p.id === c.id)) return;
  D.PLANTS.push(c); PL[c.id] = c;
}
const SHORT = {
  dragon: 'ドラゴン', passion: 'パッション', kiwi: 'キウイ', tomato: 'トマト', piman: 'ピーマン', nasu: 'ナス', kyuri: 'キュウリ', lettuce: 'レタス', carrot: 'ニンジン', edamame: 'エダマメ', potato: 'ジャガイモ', ingen: 'インゲン', goya: 'ゴーヤ', radish: 'ラディッシュ', zucchini: 'ズッキーニ', satsuma: 'サツマイモ', spinach: 'ホウレンソウ', basil: 'バジル', shiso: '大葉', pakuchi: 'パクチー', parsley: 'パセリ', mint: 'ミント', rosemary: 'ローズマリー', negi: '小ネギ', mitsuba: 'ミツバ', himawari: 'ヒマワリ', marigold: 'マリーゴールド', cosmos: 'コスモス', zinnia: 'ジニア', asagao: 'アサガオ', nasturtium: 'ナスタチウム', okra: 'オクラ', corn: 'トウモロコシ', kabocha: 'カボチャ', rakkasei: 'ラッカセイ', komatsuna: 'コマツナ', mizuna: 'ミズナ', kabu: '小カブ', broccoli: 'ブロッコリー', ichigo: 'イチゴ', suika: 'スイカ', melon: 'メロン', blueberry: 'ブルーベリー', raspberry: 'ラズベリー', hozuki: 'ホオズキ', lavender: 'ラベンダー', thyme: 'タイム', chamomile: 'カモミール', nira: 'ニラ', nichinichi: 'ニチニチソウ', petunia: 'ペチュニア', viola: 'ビオラ', dahlia: 'ダリア' };
const KEY = 'gp-ja-v1';
const sn = p => SHORT[p.id] || p.short || p.name;
const MQ = matchMedia('(max-width:860px)');
const RM = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 状態 ---------- */
const DEF = () => ({ pref: null, zone: null, ctype: 'bed', dims: { window: { w: 90 }, pots: { go: 10, n: 3 }, bed: { w: 120, l: 240 }, plot: { w: 300, l: 480 } }, plants: {}, nursery: {}, done: {}, shop: {}, sound: false, tab: 'veg', lib: [], custom: [] });
function merge(o) {
  const d = DEF();
  if (!o || typeof o !== 'object') return d;
  const r = Object.assign(d, o);
  r.dims = Object.assign(DEF().dims, o.dims || {});
  for (const k of Object.keys(DEF().dims)) r.dims[k] = Object.assign(DEF().dims[k], (o.dims || {})[k] || {});
  if (r.pref && !PF[r.pref]) r.pref = null;
  if (!D.CONTAINERS[r.ctype]) r.ctype = 'bed';
  if (!Array.isArray(r.custom)) r.custom = [];
  r.custom = r.custom.map(cleanPlant).filter(Boolean);
  r.custom.forEach(regPlant);
  for (const k of Object.keys(r.plants)) if (!PL[k]) delete r.plants[k];
  if (!Array.isArray(r.lib)) r.lib = [];
  return r;
}
let S = DEF();
try { S = merge(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { S = DEF(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動かす */ } }

/* ---------- 日付 ---------- */
const now = new Date();
const TODAY = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const YEAR = TODAY.getFullYear() + (TODAY.getMonth() >= 10 ? 1 : 0);
const Y0 = new Date(YEAR, 0, 1);
const DAYS = Math.round((new Date(YEAR + 1, 0, 1) - Y0) / 864e5);
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const doy = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5);
const fromDoy = n => new Date(YEAR, 0, 1 + Math.round(n));
const pct = d => clamp((d - Y0) / 864e5 / DAYS * 100, 0, 100);
const fmt = d => `${d.getMonth() + 1}月${d.getDate()}日`;
const ymd = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const TODAY_N = doy(new Date(YEAR, TODAY.getMonth(), TODAY.getDate()));

const zoneId = () => S.zone || (S.pref ? PF[S.pref].zone : 'chukanchi');
const Z = () => D.ZONES[zoneId()];
const frost = () => new Date(YEAR, Z().frost[0] - 1, Z().frost[1]);
const fall = () => Z().fall ? new Date(YEAR, Z().fall[0] - 1, Z().fall[1]) : null;
const lat = () => S.pref ? PF[S.pref].lat : 35.69;
const frostText = () => Z().noFrost ? '霜の心配はほぼなし' : `遅霜の目安 ${fmt(frost())}ごろ`;

function dayLen(la, n) {
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + n + 1) / 365) * Math.PI / 180, ph = la * Math.PI / 180;
  const c = (Math.sin(-0.833 * Math.PI / 180) - Math.sin(ph) * Math.sin(dec)) / (Math.cos(ph) * Math.cos(dec));
  return 24 * Math.acos(clamp(c, -1, 1)) / Math.PI;
}
const fmtH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}時間${m % 60}分`; };

/* ---------- 栽培スケジュール ---------- */
const mode = p => (p.start === 'indoor' && S.nursery[p.id]) ? 'nursery' : p.start;
const fallD = () => fall() || new Date(YEAR, 10, 30);
const pz = p => (p.alt && p.alt[zoneId()]) ? Object.assign({}, p, p.alt[zoneId()]) : p;
const bulbWord = p => p.bulb === true ? '球根' : p.bulb;
function sched(p0) {
  const p = pz(p0), F = frost(), m = mode(p), fl = fall(), years = p.years || 0;
  const J = new Date(YEAR, 0, 1), E = new Date(YEAR, 11, 31);
  if (p.over) {
    // 秋に植えて冬を越し、翌年に収穫（開花）する。表示する1年には「去年の秋に植えた株の収穫」と「今年の秋の植え付け」が入る
    let P = add(fallD(), p.plant); if (P > add(E, -3)) P = add(E, -3);
    const sow = m === 'indoor' ? add(P, -p.weeks * 7) : null;
    let h0 = add(F, p.grow); if (h0 < add(J, 7)) h0 = add(J, 7);
    let h1 = add(h0, p.window); if (h1 > E) h1 = E;
    return { sow, P, h0, h1, m, short: false, over: true, years, g: Math.round((add(h0, 365) - P) / 864e5) };
  }
  let P = p.anchor === 'fall' ? add(fallD(), p.plant) : add(F, p.plant);
  if (P < add(J, 9)) P = add(J, 9);
  let sow = m === 'indoor' ? add(P, -p.weeks * 7) : null;
  if (sow && sow < add(J, 2)) sow = add(J, 2);
  let h0 = add(P, p.grow), h1 = add(h0, p.window), short = false;
  if (p.plant >= 0 && fl) {
    if (h1 > fl) h1 = fl;
    if (h0 > add(fl, -14)) { short = true; h0 = add(fl, -14); h1 = fl; }
  }
  const end = new Date(YEAR, 11, 31);
  if (h1 > end) h1 = end;
  return { sow, P, h0, h1, m, short, years, g: p.grow };
}
function status(p, d) {
  const s = sched(p);
  if (s.over) {
    if (d < s.h0) return 'gr';
    if (d <= s.h1) return 'rd';
    if (s.sow && d >= s.sow && d < s.P) return 'in';
    return d >= s.P ? 'gr' : 'done';
  }
  if (p.perennial && d > s.h1) return 'gr';
  if (s.sow && d >= s.sow && d < s.P) return 'in';
  if (d < (s.sow || s.P)) return 'none';
  if (d < s.h0) return 'gr';
  if (d <= s.h1) return 'rd';
  return 'done';
}
const sel = () => D.PLANTS.filter(p => (S.plants[p.id] || 0) > 0);
const isCrop = p => p.cat === 'veg' || p.cat === 'leaf' || p.cat === 'fruit';
const canGrow = (p, z = zoneId()) => !(p.zones && !p.zones.includes(z)) && !(p.avoid && p.avoid.includes(z));
const zoneNames = p => ZONE_KEYS.filter(z => canGrow(p, z)).map(z => D.ZONES[z].name).join('・');
const total = () => sel().reduce((a, p) => a + S.plants[p.id], 0);

/* ---------- 置き場所と容量 ---------- */
function cap() {
  const t = S.ctype, d = S.dims[t];
  if (t === 'bed' || t === 'plot') { const a = Math.floor(Math.max(d.w, d.l) / 30), b = Math.floor(Math.min(d.w, d.l) / 30); return { unit: 'cell', cols: a, rows: b, n: a * b }; }
  if (t === 'pots') return { unit: 'pot', n: d.n };
  return { unit: 'slot', n: Math.max(1, Math.floor(d.w / 20)) };
}
const need = p => cap().unit === 'cell' ? p.cells : 1;
const used = () => sel().reduce((a, p) => a + need(p) * S.plants[p.id], 0);
function fmtUse(u, c) {
  if (c.unit === 'cell') return `${(u * 0.09).toFixed(2)} / ${(c.n * 0.09).toFixed(2)} ㎡`;
  return `${u} / ${c.n} ${c.unit === 'pot' ? '鉢' : '鉢分'}`;
}
function cdesc() {
  const t = S.ctype, d = S.dims[t];
  if (t === 'bed') return { t: 'レイズドベッド', s: `${d.w} × ${d.l} cm`, where: 'ベッド' };
  if (t === 'plot') return { t: '畑・市民農園', s: `${d.w} × ${d.l} cm`, where: '畑' };
  if (t === 'pots') return { t: '鉢・プランター', s: `${d.go}号鉢（直径 約${d.go * 3}cm）× ${d.n}`, where: '鉢' };
  return { t: '窓辺', s: `幅 ${d.w} cm`, where: '窓辺' };
}
function fit(p) {
  const t = S.ctype, notes = [];
  let ok = p.good.includes(t);
  if (t === 'window' && !p.win) { ok = false; notes.push('窓辺には不向き'); }
  if (t === 'pots' && S.dims.pots.go < p.pot) { ok = false; notes.push(`${p.pot}号以上の鉢向き`); }
  if (!canGrow(p)) { ok = false; notes.push('この地域では育てにくい'); }
  if (sched(p).short) { ok = false; notes.push('この地域では時期が短め'); }
  return { ok, notes };
}

/* ---------- 便利関数 ---------- */
let toastTimer = 0;
function toast(msg, label, fn) {
  const t = $('#toast'), b = $('#toastB');
  $('#toastT').textContent = msg;
  b.hidden = !label; t.classList.toggle('act', !!label);
  if (label) { b.textContent = label; b.onclick = () => { fn(); t.classList.remove('show'); }; }
  t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), label ? 5000 : 2600);
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg || 'コピーしました'); return true; } catch (e) { /* 次へ */ }
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove();
    if (ok) { toast(msg || 'コピーしました'); return true; }
  } catch (e) { /* 次へ */ }
  sheet('コピー用のテキスト', `<p>自動でコピーできなかったので、下の文章を長押しして選んでください。</p><pre>${esc(text)}</pre>`);
  return false;
}
let lastFocus = null;
function sheet(title, html, bind) {
  lastFocus = document.activeElement;
  $('#sheetT').textContent = title; $('#sheetB').innerHTML = html;
  $('#sheet').hidden = false; $('#sheetX').focus();
  if (bind) bind($('#sheetB'));
}
function closeSheet() { $('#sheet').hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

/* 効果音（初期はオフ） */
let AC = null;
function tone(freq, dur, vol, type) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.25));
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + (dur || 0.25) + 0.02);
  } catch (e) { /* 音が出せない環境 */ }
}
const NOTES = [523, 587, 659, 784, 880, 988, 1047];

/* 外部機能（Claudeのアーティファクト内でのみ使えるもの） */
let DL = null, SAMPLE = null;
function initCaps() {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') return;
  c.use('downloads').then(d => { DL = d; }).catch(() => {});
  c.use('sample').then(s => {
    if (!s) return;
    SAMPLE = s;
    $('#live').hidden = false;
    $('#askNote').textContent = 'プランの内容をふまえて、Claudeがこの場で答えます。続きはコピーしてチャットで聞くこともできます。';
    renderPrompts();
  }).catch(() => {});
}

/* ---------- 地図 ---------- */
function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
function mix(a, b, t) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const RAMP = [[0, '#d8733a'], [.28, '#e6a64a'], [.45, '#d9c26c'], [.6, '#a2bf9b'], [.76, '#86aac0'], [1, '#6a8fb2']];
function warm(la) {
  const t = clamp((la - 26) / (43.1 - 26), 0, 1);
  for (let i = 1; i < RAMP.length; i++) if (t <= RAMP[i][0]) { const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i]; return mix(ca, cb, (t - a) / (b - a)); }
  return RAMP[RAMP.length - 1][1];
}
function buildMap() {
  const [ix, iy, iw, ih] = MAP.inset;
  const ids = Object.keys(MAP.paths);
  $('#map').setAttribute('viewBox', MAP.viewBox);
  $('#map').innerHTML =
    `<defs><clipPath id="jpClip">${ids.map(id => `<use href="#pf${id}"/>`).join('')}</clipPath>` +
    `<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .22  0 0 0 0 .2  0 0 0 0 .14  1 0 0 0 -.42"/></filter></defs>` +
    `<rect class="inset" x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="10"/><text class="inset-l" x="${ix + 10}" y="${iy + 18}">沖縄県</text>` +
    `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="transparent" data-id="47" class="hit"/>` +
    ids.map(id => `<path id="pf${id}" class="pf" data-id="${id}" d="${MAP.paths[id]}"><title>${esc(PF[id].name)}</title></path>`).join('') +
    `<rect class="tex" x="58" y="0" width="600" height="552" filter="url(#grain)" clip-path="url(#jpClip)"/>` +
    `<g id="pin" hidden><circle class="pin-ring" r="12" fill="none" stroke="#1d211e" stroke-width="2"/><circle r="11" fill="#fff" stroke="#1d211e" stroke-width="3"/><circle r="4.5" fill="#1d211e"/></g>`;
  paintMap();
}
function paintMap() {
  const p = S.pref, zid = zoneId();
  for (const el of document.querySelectorAll('#map .pf')) {
    const id = +el.dataset.id, pr = PF[id];
    let c = warm(pr.lat);
    if (p) c = pr.zone === zid ? (id === p ? '#5f8f52' : '#7ea56b') : mix(c, '#d6d2c4', .62);
    el.style.fill = c;
    el.classList.toggle('sel', id === p);
  }
  const pin = $('#pin');
  if (p) {
    const c = MAP.centers[p];
    pin.setAttribute('transform', `translate(${c[0]} ${c[1]}) scale(${(vb[2] / 600).toFixed(3)})`); pin.hidden = false;
    $('#map').appendChild(pin);
  } else pin.hidden = true;
  $('#mapHint').hidden = !!p;
}
/* スマホでは選んだ地域を拡大して、細かい県も選びやすくする */
const FULL = MAP.viewBox.split(' ').map(Number);
let vb = FULL.slice(), vbRaf = 0;
function setVB(v) { vb = v; $('#map').setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' ')); if (S.pref) { const c = MAP.centers[S.pref]; $('#pin').setAttribute('transform', `translate(${c[0]} ${c[1]}) scale(${(v[2] / 600).toFixed(3)})`); } }
function zoomTo(t) {
  cancelAnimationFrame(vbRaf);
  $('#mapAll').hidden = t[2] >= FULL[2];
  if (RM.matches) { setVB(t); return; }
  const s = vb.slice(), t0 = performance.now();
  const stepZ = now2 => { const k = Math.min(1, (now2 - t0) / 380), e = 1 - Math.pow(1 - k, 3); setVB(s.map((v, i) => v + (t[i] - v) * e)); if (k < 1) vbRaf = requestAnimationFrame(stepZ); };
  vbRaf = requestAnimationFrame(stepZ);
}
function zoomPref(id) {
  if (!MQ.matches || !id) return;
  const c = MAP.centers[id], w = 230, h = w * FULL[3] / FULL[2];
  zoomTo([clamp(c[0] - w / 2, FULL[0], FULL[0] + FULL[2] - w), clamp(c[1] - h / 2, FULL[1], FULL[1] + FULL[3] - h), w, h]);
}
function selectPref(id, fromZip) {
  if (!PF[id]) return;
  const changed = S.pref !== id;
  S.pref = id; if (changed) S.zone = null;
  save(); paintMap(); renderLoc(); renderCta(); zoomPref(id);
  if (!fromZip) $('#zip').value = '';
  tone(NOTES[2], .2);
}
function renderLoc() {
  const opts = '<option value="">都道府県を選ぶ</option>' + D.PREFS.map(p => `<option value="${p.id}"${p.id === S.pref ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
  const select = `<select class="sel-pref" id="prefSel" aria-label="都道府県">${opts}</select>`;
  if (!S.pref) {
    $('#loc').innerHTML = `<div class="loc-top"><b>場所を選んでください</b></div><small>郵便番号を入れるか、地図をタップしてください。</small>${select}`;
  } else {
    const z = Z(), pz = PF[S.pref].zone;
    $('#loc').innerHTML = `<div class="loc-top"><b>${esc(PF[S.pref].name)}・${z.name}</b><span>${frostText()}</span></div>` +
      `<div class="zones" role="group" aria-label="地域区分">${Object.entries(D.ZONES).map(([k, v]) => `<button class="zone" data-z="${k}" aria-pressed="${k === zoneId()}">${v.name}</button>`).join('')}</div>` +
      `<small>${z.note}${S.zone ? `（${PF[S.pref].name}の標準は${D.ZONES[pz].name}）` : ' 標高の高い場所は、ひとつ寒い区分を選んでください。'}</small>${select}`;
  }
}
function zipInput() {
  const el = $('#zip'), dg = el.value.replace(/\D/g, '').slice(0, 7);
  el.value = dg.length > 3 ? dg.slice(0, 3) + '-' + dg.slice(3) : dg;
  if (dg.length < 3) return;
  const n = +dg.slice(0, 3), hit = D.POSTAL.find(r => n >= r[0] && n <= r[1]);
  if (hit) selectPref(hit[2], true);
  else toast('この郵便番号は見つかりませんでした');
}

/* ---------- 置き場所 ---------- */
const LIM = { 'window.w': [30, 300, 10], 'pots.go': [3, 15, 1], 'pots.n': [1, 30, 1], 'bed.w': [60, 240, 30], 'bed.l': [60, 600, 30], 'plot.w': [90, 1200, 30], 'plot.l': [90, 1200, 30] };
function renderOpts() {
  $('#opts').innerHTML = Object.entries(D.CONTAINERS).map(([k, c]) => `<button class="opt" role="radio" data-c="${k}" aria-checked="${k === S.ctype}" tabindex="${k === S.ctype ? 0 : -1}">${I(c.icon)}<span>${c.name}</span></button>`).join('');
}
function stepper(k, label, val) {
  return `<div class="stp"><span>${label}</span><button class="round" data-k="${k}" data-d="-1" aria-label="${label}を小さく">${I('minus')}</button><output>${val}</output><button class="round" data-k="${k}" data-d="1" aria-label="${label}を大きく">${I('plus')}</button></div>`;
}
function renderSize() {
  const t = S.ctype, d = S.dims[t];
  let h = '';
  if (t === 'bed' || t === 'plot') {
    h = `<div class="size-h"><div><div class="size-t">${t === 'bed' ? 'ベッドの大きさ' : '畑の大きさ'}</div><div class="size-s">${(d.w * d.l / 10000).toFixed(2)} ㎡・30cm角で${cap().n}マス</div></div><div class="size-v">${d.w} × ${d.l} cm</div></div>` +
      bedDiagram(d) + `<div class="steppers">${stepper(t + '.w', '幅', d.w + 'cm')}${stepper(t + '.l', '長さ', d.l + 'cm')}</div>`;
  } else if (t === 'pots') {
    h = `<div class="size-h"><div><div class="size-t">鉢の大きさ</div><div class="size-s">鉢の口の直径で測ります（1号＝約3cm）</div></div><div class="size-v">${d.go}号</div></div>` +
      potsDiagram(d) + `<div class="steppers">${stepper('pots.go', '大きさ', d.go + '号')}${stepper('pots.n', '数', d.n + '鉢')}</div>`;
  } else {
    const n = cap().n;
    h = `<div class="size-h"><div><div class="size-t">窓辺の幅</div><div class="size-s">小さめの鉢が${n}つ置けます（1鉢あたり約20cm）</div></div><div class="size-v">${d.w} cm</div></div>` +
      windowDiagram(d) + `<div class="steppers">${stepper('window.w', '幅', d.w + 'cm')}</div>`;
  }
  $('#size').innerHTML = h;
  renderCta();
}
function bedDiagram(d) {
  const L = Math.max(d.w, d.l), W = Math.min(d.w, d.l);
  const sc = Math.min(240 / L, 110 / W), lw = L * sc, wh = W * sc, x = 70 + (240 - lw) / 2, y = 40 + (110 - wh) / 2;
  let grid = '';
  const step = L / 30 > 24 ? 60 : 30;
  for (let c = step; c < L; c += step) grid += `M${(x + c * sc).toFixed(1)} ${y.toFixed(1)}v${wh.toFixed(1)}`;
  for (let r = step; r < W; r += step) grid += `M${x.toFixed(1)} ${(y + r * sc).toFixed(1)}h${lw.toFixed(1)}`;
  return `<svg class="diag" viewBox="0 0 336 170" aria-hidden="true">` +
    `<path d="M${x} 22h${lw}M${x} 17v10M${x + lw} 17v10" stroke="var(--muted)" stroke-width="1" fill="none"/><text x="${x + lw / 2}" y="13" text-anchor="middle" font-size="12" fill="var(--muted)">${L} cm</text>` +
    `<path d="M${x - 14} ${y}v${wh}M${x - 19} ${y}h10M${x - 19} ${y + wh}h10" stroke="var(--muted)" stroke-width="1" fill="none"/><text x="${x - 22}" y="${y + wh / 2 + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${W} cm</text>` +
    `<rect x="${x}" y="${y}" width="${lw}" height="${wh}" fill="var(--soft)" stroke="var(--ink)" stroke-width="2" rx="2"/><rect x="${x + 3}" y="${y + 3}" width="${lw - 6}" height="${wh - 6}" fill="none" stroke="var(--ink)" stroke-width=".6"/>` +
    `<path d="${grid}" stroke="var(--line)" stroke-width=".8"/>` +
    `<g id="resize" data-sc="${sc}" style="cursor:ew-resize;touch-action:none" transform="translate(${x + lw} ${y + wh / 2})"><circle r="16" fill="transparent"/><circle r="11" fill="var(--card)" stroke="var(--ink)" stroke-width="1.2"/><path d="M-5 0h10M-2.5-2.5L-5 0l2.5 2.5M2.5-2.5L5 0l-2.5 2.5" stroke="var(--ink)" stroke-width="1.1" fill="none"/></g></svg>`;
}
function potsDiagram(d) {
  const n = Math.min(d.n, 10), r = clamp(d.go * 2.2, 9, 30), gap = 10;
  const totalW = n * (r * 2) + (n - 1) * gap, sc = totalW > 300 ? 300 / totalW : 1, R = r * sc;
  let g = '';
  for (let i = 0; i < n; i++) {
    const cx = 168 - (n * 2 * R + (n - 1) * gap * sc) / 2 + R + i * (2 * R + gap * sc), top = 120 - R * 2.1;
    g += `<path d="M${cx - R} ${top}h${2 * R}l${-R * .22} ${R * 2.1}h${-R * 1.56}z" fill="#c98b62" stroke="var(--ink)" stroke-width="1"/><rect x="${cx - R * 1.08}" y="${top - 5}" width="${R * 2.16}" height="7" rx="2" fill="#b77852" stroke="var(--ink)" stroke-width="1"/><ellipse cx="${cx}" cy="${top - 1.5}" rx="${R * .9}" ry="2" fill="#6b5240"/>`;
  }
  const more = d.n > 10 ? `<text x="168" y="146" text-anchor="middle" font-size="12" fill="var(--muted)">ほか${d.n - 10}鉢</text>` : '';
  return `<svg class="diag" viewBox="0 0 336 150" aria-hidden="true"><path d="M20 120h296" stroke="var(--line)" stroke-width="2"/>${g}${more}<text x="168" y="16" text-anchor="middle" font-size="12" fill="var(--muted)">直径 約${d.go * 3} cm × ${d.n}鉢</text></svg>`;
}
function windowDiagram(d) {
  const w = clamp(d.w * 0.9, 60, 280), x = 168 - w / 2, n = Math.min(Math.max(1, Math.floor(d.w / 20)), 14), sw = w / n;
  let pots = '';
  for (let i = 0; i < n; i++) { const cx = x + sw * (i + .5), r = Math.min(9, sw * .36); pots += `<path d="M${cx - r} 118h${2 * r}l-2 14h${-(2 * r - 4)}z" fill="#c98b62" stroke="var(--ink)" stroke-width=".9"/>`; }
  return `<svg class="diag" viewBox="0 0 336 160" aria-hidden="true"><rect x="${x}" y="24" width="${w}" height="94" fill="var(--glass)" stroke="var(--ink)" stroke-width="1.6"/><path d="M168 24v94M${x} 70h${w}" stroke="var(--ink)" stroke-width="1.2"/>${pots}<rect x="${x - 8}" y="132" width="${w + 16}" height="7" fill="var(--soft)" stroke="var(--ink)" stroke-width="1.2"/><text x="168" y="16" text-anchor="middle" font-size="12" fill="var(--muted)">${d.w} cm</text></svg>`;
}
function bump(k, dir) {
  const [t, f] = k.split('.'), [mn, mx, st] = LIM[k];
  S.dims[t][f] = clamp(S.dims[t][f] + dir * st, mn, mx);
  save(); renderSize(); tone(dir > 0 ? NOTES[3] : NOTES[1], .12, .03);
}
function setType(t) {
  if (!D.CONTAINERS[t]) return;
  S.ctype = t; save(); renderOpts(); renderSize(); tone(NOTES[4], .15);
}

/* ---------- 1画面目の進行 ---------- */
let stepIdx = 0;
function renderCta() {
  const b = $('#ctaBtn');
  const mobile = MQ.matches;
  if (!S.pref) {
    b.disabled = true; b.innerHTML = mobile ? '場所を選んでください' : `植物を選ぶ ${I('next')}`;
    $('#ctaNote').textContent = 'まず、お庭の場所を選んでください';
  } else {
    b.disabled = false;
    b.innerHTML = mobile && stepIdx === 0 ? `次へ：何に植えますか？ ${I('next')}` : `植物を選ぶ ${I('next')}`;
    $('#ctaNote').textContent = `${PF[S.pref].name}・${Z().name}／${cdesc().t}`;
  }
  $('#libOpen').hidden = !S.lib.length;
  $('#libOpen').textContent = `保存したプラン（${S.lib.length}）`;
  document.querySelectorAll('#dots i').forEach((d, i) => d.classList.toggle('on', i === stepIdx));
}
function goStep(i) {
  const el = document.querySelectorAll('.step')[i];
  if (el) el.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
}

/* ---------- 2画面目：植物リスト ---------- */
let openId = null, query = '';
function renderSide() {
  $('#sideLoc').textContent = `${PF[S.pref].name}・${Z().name}`;
  $('#sideFrost').textContent = frostText();
  const counts = {};
  for (const p of sel()) counts[p.cat] = (counts[p.cat] || 0) + 1;
  $('#tabs').innerHTML = D.CATS.map(([k, n]) => `<button class="tab" role="tab" data-tab="${k}" aria-selected="${!query && S.tab === k}">${n}${counts[k] ? `<span class="cnt">${counts[k]}</span>` : ''}</button>`).join('') +
    `<button class="sbtn" id="sBtn" aria-label="植物を検索">${I('search')}</button>`;
  const on = $('#tabs [aria-selected=true]');
  if (on) { const tb = $('#tabs'); if (on.offsetLeft + on.offsetWidth > tb.scrollLeft + tb.clientWidth - 52 || on.offsetLeft < tb.scrollLeft) tb.scrollLeft = on.offsetLeft - 10; }
  renderList();
}
const kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
const norm = s => kata(String(s || '').toLowerCase()).replace(/[\s・ー\-（）()]/g, '');
function matches(p, q) {
  return [p.name, sn(p), p.sci, p.alias, ALIAS[p.id]].some(t => t && norm(t).includes(q));
}
let aiState = null; // { q, busy, msg, err }
function renderList() {
  const raw = query.trim(), q = norm(raw);
  if (q) {
    const items = D.PLANTS.filter(p => matches(p, q)).sort((a, b) => (canGrow(b) - canGrow(a)));
    $('#plist').innerHTML = (items.length ? items.map(rowHtml).join('') : `<li class="empty-list">「${esc(raw)}」は内蔵のリストにありません</li>`) + aiRow(raw, !items.length, items.some(p => norm(p.name) === norm(raw) || norm(sn(p)) === norm(raw)));
    return;
  }
  const all = D.PLANTS.filter(p => p.cat === S.tab);
  const items = all.filter(p => canGrow(p) || S.plants[p.id]);
  const hidden = all.length - items.length;
  $('#plist').innerHTML = items.map(rowHtml).join('') +
    (hidden ? `<li class="hidnote">${Z().name}では育てにくい${hidden}種は表示していません。名前で検索すると確認できます。</li>` : '');
}
function aiRow(raw, none, exact) {
  const st = aiState && aiState.q === raw ? aiState : null;
  if (st && st.done) return `<li class="ailook"><p>${esc(st.msg)}</p></li>`;
  if (exact) return '';
  if (!SAMPLE) {
    return none ? `<li class="ailook"><p>Claudeのアプリでこのページを開いているときは、ここからClaudeに「${esc(raw)}」の育て方を調べてもらい、一覧に追加できます。</p><button class="pill" data-act="aicopy">${I('copy')}質問をコピーしてClaudeに聞く</button></li>` : '';
  }
  return `<li class="ailook">${st && st.msg ? `<p class="${st.err ? 'warnline' : ''}">${esc(st.msg)}</p>` : `<p>${none ? '' : '探している植物がない場合は、'}Claudeに調べてもらって一覧に追加できます。</p>`}` +
    `<button class="pill" data-act="ai"${st && st.busy ? ' disabled' : ''}>${I('sparkle')}${st && st.busy ? '調べています…' : `「${esc(raw)}」をClaudeで調べる`}</button></li>`;
}
function cleanPlant(c) {
  if (!c || typeof c !== 'object') return null;
  const t = (v, n) => String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const num = (v, a, b, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? clamp(x, a, b) : d; };
  const name = t(c.name, 24); if (!name) return null;
  const cat = CAT_KEYS.includes(c.cat) ? c.cat : 'veg';
  const start = ['indoor', 'direct', 'seedling', 'tuber'].includes(c.start) ? c.start : 'seedling';
  const timing = ['spring', 'fall', 'over'].includes(c.timing) ? c.timing : (c.over ? 'over' : c.anchor === 'fall' ? 'fall' : 'spring');
  const zones = Array.isArray(c.zones) ? c.zones.filter(z => ZONE_KEYS.includes(z)) : [];
  const years = num(c.years, 0, 15, 0);
  const id = typeof c.id === 'string' && /^x_[a-z0-9]+$/.test(c.id) ? c.id : 'x_' + Array.from(name).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36);
  const p = {
    id, ai: true, cat, name, alias: t(c.alias, 80), sci: t(c.sci, 60) || '—', icon: CAT_ICON[cat], diff: num(c.diff, 0, 2, 1),
    color: /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : CAT_COL[cat], start, plant: num(c.plant, -200, 200, 0), grow: num(c.grow, timing === 'over' ? -120 : 5, 400, 60),
    window: num(c.window, 5, 300, 30), cells: [1, 2, 4].includes(+c.cells) ? +c.cells : 1, pot: num(c.pot, 3, 15, 8),
    win: !!(c.win || c.window_ok), sun: t(c.sun, 12) || '日なた', water: t(c.water, 8) || 'ふつう', spacing: t(c.spacing, 30) || '株間 30cm',
    how: t(c.how, 300) || '—', pests: t(c.pests, 80) || '—', good: []
  };
  if (start === 'indoor') p.weeks = num(c.weeks, 2, 14, 6);
  if (timing === 'over') p.over = true;
  if (timing === 'fall') p.anchor = 'fall';
  if (years) p.years = years;
  if (c.perennial || years) p.perennial = true;
  if (c.frostEnd) p.frostEnd = true;
  if (zones.length) p.zones = zones;
  p.good = Array.isArray(c.good) ? c.good.filter(g => D.CONTAINERS[g]) : [];
  if (!p.good.length) p.good = p.cells >= 4 ? ['bed', 'plot'] : ['pots', 'bed', 'plot'];
  if (p.win && !p.good.includes('window')) p.good.unshift('window');
  return p;
}
function aiPrompt(q) {
  return `あなたは日本の家庭菜園・園芸に詳しい専門家です。日本の家庭で「${q}」を育てるための目安データを、次の形のJSONオブジェクト1つだけで答えてください。説明文は不要です。
{"found": true,
 "name": "一般的な名前（カタカナや漢字。品種名ではなく植物名）",
 "alias": "別名や英名を空白区切り",
 "sci": "学名",
 "cat": "veg（実を食べる野菜・豆など）| leaf（葉物・根菜・イモ類）| fruit（果物・果樹）| herb（ハーブ・薬味）| flower（花・花木）のどれか",
 "start": "indoor（室内で種から育苗）| direct（じかまき）| seedling（苗を植える）| tuber（イモ・球根・根株を植える）のどれか",
 "weeks": 室内育苗の週数（startがindoorのときだけ）,
 "timing": "spring | fall | over のどれか",
 "plant": 整数（日数）, "grow": 整数（日数）, "window": 収穫または開花が続く日数,
 "years": 植えてから実がなるまでのおおよその年数（果樹など。植えた年から収穫できるなら0）,
 "perennial": 何年も育つならtrue, "frostEnd": 霜で枯れる・収穫が終わるならtrue,
 "zones": 育てられる地域区分の配列（kanchi=寒地・北海道 / kanreichi=寒冷地・東北や長野 / chukanchi=中間地・関東〜近畿 / danchi=暖地・四国九州 / anettai=亜熱帯・沖縄）。屋外で育つ地域に加え、鉢植えで冬に室内へ取り込むなど家庭で現実的な工夫をすれば育つ地域を含め、それでも難しい地域は含めない,
 "cells": 1・2・4のどれか（30cm角のマスをいくつ使うか）, "pot": 適した鉢の号数（3〜15）, "win": 窓辺の小さな鉢で育つならtrue,
 "good": ["window","pots","bed","plot"] のうち向いている置き場所,
 "sun": "日なた | 日なた〜半日陰 | 半日陰", "water": "控えめ | ふつう | たっぷり", "spacing": "株間 30cm のような短い説明",
 "diff": 0（育てやすい）〜2（難しい）,
 "how": "日本の家庭での育て方のコツを2〜3文で",
 "pests": "注意したい病害虫（短く）",
 "color": "#rrggbb（花や実の色）"}
日数の基準：timingがspringなら、plantは「遅霜の心配がなくなる目安日」（中間地では4月15日ごろ）から植え付け・種まきまでの日数（前なら負の数。例：ミニトマトの苗は14、ジャガイモは-40、果樹の苗の植え付けは-30前後）、growは植え付けから収穫（開花）が始まるまでの日数。timingがfallなら、plantは「秋の初霜の目安日」（中間地では11月15日ごろ）からの日数（例：秋まきダイコンは-70）、growは植え付けから収穫までの日数。timingがoverは秋に植えて冬を越し翌年に収穫するもので、plantは初霜日からの日数（例：タマネギの苗は-5）、growは翌年の遅霜日から収穫が始まるまでの日数（例：タマネギは40）。果樹は、実がなる株の場合に毎年の収穫が始まる時期になるようにgrowを決めてください。
「${q}」が植物として特定できない場合や、家庭で育てるものでない場合は {"found": false} とだけ答えてください。`;
}
async function aiLookup(raw) {
  if (!SAMPLE || !raw || (aiState && aiState.busy)) return;
  aiState = { q: raw, busy: true, msg: 'Claudeが調べています。30秒〜1分ほどかかることがあります。' };
  renderList();
  try {
    const r = await SAMPLE.json(aiPrompt(raw.slice(0, 40)));
    if (!r || typeof r !== 'object' || r.found === false) { aiState = { q: raw, err: true, msg: `「${raw}」は、育てる植物として見つけられませんでした。名前を変えて試してください。` }; renderList(); return; }
    const p = cleanPlant(Object.assign({}, r, { alias: [r.alias, raw].filter(Boolean).join(' ') }));
    if (!p) throw { code: 'invalid_json' };
    const same = D.PLANTS.find(x => !x.ai && (norm(x.name) === norm(p.name) || norm(sn(x)) === norm(p.name)));
    if (same) { aiState = null; query = same.name; $('#q').value = same.name; openId = same.id; renderSide(); toast(`「${same.name}」はすでに一覧にあります`); return; }
    S.custom = S.custom.filter(c => c.id !== p.id).concat([p]);
    const old = D.PLANTS.findIndex(x => x.id === p.id); if (old >= 0) D.PLANTS.splice(old, 1);
    regPlant(p); save();
    aiState = { q: raw, done: true, msg: `「${p.name}」を${D.CATS.find(c => c[0] === p.cat)[1]}に追加しました。内容はClaudeが調べた目安です。` };
    openId = p.id; renderSide();
  } catch (err) {
    if (err && err.code === 'not_granted') { SAMPLE = null; aiState = null; renderList(); return; }
    aiState = { q: raw, err: true, msg: err && err.code === 'rate_limited' ? '少し時間をおいてから、もう一度お試しください。' : 'うまく調べられませんでした。もう一度お試しください。' };
    renderList();
  }
}
function rowHtml(p) {
  const n = S.plants[p.id] || 0, f = fit(p), open = openId === p.id, ok = canGrow(p);
  const tags = (f.ok ? '<span class="tag">おすすめ</span>' : '') + (f.notes[0] ? `<span class="tag warn">${f.notes[0]}</span>` : '') +
    (p.years > 1 ? `<span class="tag soft">実がなるまで約${p.years}年</span>` : '') + (pz(p).over ? '<span class="tag soft">秋植え</span>' : '') + (p.ai ? '<span class="tag soft">Claudeが調べた目安</span>' : '');
  const ctl = n ? `<button class="round" data-act="sub" data-id="${p.id}" aria-label="${p.name}を${n > 1 ? '1つ減らす' : '外す'}">${I(n > 1 ? 'minus' : 'trash')}</button><output aria-label="数">${n}</output><button class="round" data-act="add" data-id="${p.id}" aria-label="${p.name}をもう1つ追加"${ok ? '' : ' disabled'}>${I('plus')}</button>`
    : `<button class="round" data-act="add" data-id="${p.id}" aria-label="${ok ? `${p.name}を追加` : `${p.name}はこの地域では育てにくいため追加できません`}"${ok ? '' : ' disabled'}>${I('plus')}</button>`;
  return `<li class="prow${n ? ' on' : ''}${ok ? '' : ' ng'}" data-id="${p.id}"><div class="pi" style="--c:${p.color}">${I(p.icon)}</div>` +
    `<button class="pname" data-act="exp" data-id="${p.id}" aria-expanded="${open}"><b>${p.name}${I('chevron')}</b><span class="pmeta">${p.diff ? '少し手がかかる' : '育てやすい'}${tags}</span></button>` +
    `<div class="pctl">${ctl}</div>${open ? moreHtml(p) : ''}</li>`;
}
function moreHtml(p) {
  const s = sched(p), isF = p.cat === 'flower';
  const steps = [];
  if (s.over) {
    steps.push(`${s.m === 'direct' ? '種まき' : '植え付け'} ${fmt(s.P)}ごろ（秋）`, `${isF ? '開花' : '収穫'} 翌年の${fmt(s.h0)}〜${fmt(s.h1)}`);
  } else {
    if (s.m === 'indoor') steps.push(`室内で種まき ${fmt(s.sow)}`);
    steps.push(`${s.m === 'direct' ? '種まき' : '植え付け'} ${fmt(s.P)}`);
    steps.push(`${isF ? '開花' : '収穫'} ${fmt(s.h0)}〜${fmt(s.h1)}`);
  }
  const nur = p.start === 'indoor' ? `<label class="switch"><input type="checkbox" data-act="nur" data-id="${p.id}"${S.nursery[p.id] ? ' checked' : ''}>苗を買って植える（室内の育苗をしない）</label>` : '';
  return `<div class="pmore"><div class="facts"><div class="fact"><span>${isF ? '開花まで' : '収穫まで'}</span>${s.years > 1 ? `実がなるまで約${s.years}年` : `植え付けから約${s.g}日`}</div><div class="fact"><span>日当たり</span>${p.sun}</div><div class="fact"><span>水やり</span>${p.water}</div><div class="fact"><span>広さ</span>${p.spacing}</div></div>` +
    `<div class="when">この地域の目安：${steps.join('・')}</div><div class="when zn">育てられる地域：${zoneNames(p) || 'なし'}</div>${p.ai ? '<div class="when zn">この植物のデータはClaudeが調べた目安です。苗のラベルなどでも確認してください。</div>' : ''}${nur}</div>`;
}
function setCount(id, n, quiet) {
  const prev = S.plants[id] || 0;
  if (n > 0) S.plants[id] = n; else delete S.plants[id];
  save(); renderSide(); renderPlan(); renderMbar();
  if (!quiet) tone(n > prev ? NOTES[Math.min(n, 6)] : NOTES[0], .18);
  if (n === 0 && prev > 0 && !quiet) toast(`${PL[id].name}を外しました`, '元に戻す', () => setCount(id, prev, true));
}
function renderMbar() {
  const n = total(), b = $('#toPlan');
  b.innerHTML = n ? `プランを見る（${n}）${I('next')}` : `セットから始める ${I('next')}`;
}

/* ---------- 2画面目：プラン ---------- */
let cur = TODAY_N, playing = false, layout = null;
function renderPlan() {
  const has = total() > 0;
  $('#empty').hidden = has; $('#plan').hidden = !has;
  if (!has) { stopPlay(); return; }
  renderNext(); renderCont(); renderTL(); renderBed(); renderTasks(); renderPrompts(); setDay(cur);
}
function tasks() {
  const out = [];
  for (const p of sel()) {
    const s = sched(p), n = S.plants[p.id], nm = p.name, isF = p.cat === 'flower';
    const nx = s.over ? (isF ? '（来年の春に咲かせる分）' : '（来年の収穫用）') : '';
    const sup = p.support === 'tall' ? '支柱（150cm以上）も立てておきます。' : p.support === 'short' ? '短い支柱で支えます。' : p.support === 'net' ? '支柱とネットを用意しておきます。' : '';
    if (s.m === 'indoor') {
      out.push({ key: p.id + ':sow', date: s.sow, text: `${nm}の種をまく（室内で育苗）${nx}`, sub: 'ポットに種をまき、日当たりのよい暖かい室内で苗を育てます。', p });
      out.push({ key: p.id + ':plant', date: s.P, text: `${nm}の苗を外に植え付ける${nx}`, sub: sup, p });
    } else if (s.m === 'nursery' || s.m === 'seedling') {
      out.push({ key: p.id + ':buy', date: add(s.P, -7), text: `${nm}の苗を買う${n > 1 ? `（${n}株）` : ''}`, sub: '葉の色が濃く、茎ががっしりした苗を選びます。', p });
      out.push({ key: p.id + ':plant', date: s.P, text: `${nm}の苗を植え付ける${nx}`, sub: sup + (s.years > 1 ? `実がなるのは植えてから約${s.years}年後からです。` : ''), p });
    } else if (s.m === 'tuber') out.push(p.bulb
      ? { key: p.id + ':plant', date: s.P, text: `${nm}の${bulbWord(p)}を植え付ける${nx}`, sub: '芽が出る部分を上に向けて植えます。' + sup, p }
      : { key: p.id + ':plant', date: s.P, text: `${nm}の種イモを植え付ける`, sub: '大きいイモは切り分け、切り口を乾かしてから植えます。', p });
    else out.push({ key: p.id + ':plant', date: s.P, text: `${nm}の種をまく${nx}`, sub: sup || '芽が出るまでは土を乾かさないようにします。', p });
    if (isCrop(p) && s.over) out.push({ key: p.id + ':feed', date: add(s.h0, -45), text: `${nm}に春の追肥をする`, sub: '冬を越した株のまわりに肥料をまきます。', p });
    else if (isCrop(p) && s.g >= 45) out.push({ key: p.id + ':feed', date: add(s.P, 21), text: `${nm}に追肥する`, sub: '株のまわりに肥料をまき、軽く土と混ぜます。', p });
    out.push({ key: p.id + ':h0', date: s.h0, text: isF ? `${nm}が咲きはじめる` : s.years > 1 ? `${nm}の収穫期（実がなる株の場合）` : `${nm}の収穫がはじまる`, sub: s.over ? (isF ? '去年の秋に植えた株が咲く時期です。' : '去年の秋に植えた株の収穫です。') : s.years > 1 ? `植えた年は実がならないことが多く、実がなるまで約${s.years}年かかります。` : '', p });
    if (isCrop(p) && !p.perennial) out.push({ key: p.id + ':h1', date: s.h1, text: `${nm}の収穫を終えて片付ける`, sub: '', p });
  }
  return out.filter(t => t.date && !isNaN(t.date)).sort((a, b) => a.date - b.date);
}
const nextTask = ts => ts.find(t => !S.done[t.key] && t.date >= TODAY) || null;
function renderNext() {
  const nx = nextTask(tasks());
  $('#next').innerHTML = nx
    ? `<div class="lbl">次にやること</div><div class="date">${fmt(nx.date)}</div><div class="what">${nx.text}</div>${nx.sub ? `<div class="sub">${nx.sub}</div>` : ''}<div class="acts"><button class="btn primary" id="icsOne">${I('calendar')}カレンダーに追加</button><button class="pill" id="doneOne" data-key="${nx.key}">${I('check')}済みにする</button></div>`
    : `<div class="lbl">次にやること</div><div class="date">おつかれさまでした</div><div class="what">${YEAR}年シーズンのやることは、すべて済んでいます。</div>`;
}
function renderCont() {
  const c = cap(), u = used(), cd = cdesc(), over = u > c.n;
  const seg = sel().map(p => `<i style="width:${(need(p) * S.plants[p.id] / Math.max(c.n, u) * 100).toFixed(2)}%;background:${p.color}"></i>`).join('');
  $('#cont').innerHTML = `<div class="cont-h"><div class="pi" style="--c:var(--muted)">${I(D.CONTAINERS[S.ctype].icon)}</div><div><b>${cd.t}</b><span>${cd.s}</span></div></div>` +
    `<div class="use"><span>使用スペース</span><b>${fmtUse(u, c)}</b></div><div class="ubar${over ? ' over' : ''}">${seg}</div>` +
    `<div class="chips">${sel().map(p => `<span class="chip" style="--c:${p.color}"><i></i>${p.name}${S.plants[p.id] > 1 ? ` ×${S.plants[p.id]}` : ''}</span>`).join('')}</div>` +
    (over ? '<div class="warnline">スペースが足りません。数を減らすか、置き場所を広げてください。</div>' : '');
}

/* 年間タイムライン */
const ROW = { m: 26, d: 38, p: 40, f: 34 };
const dlY = h => ROW.d - 4 - (h - 9) / 6.5 * (ROW.d - 10);
function renderTL() {
  const rows = sel(), la = lat(), F = frost();
  const lab = `<div class="tl-l"><div class="h-m"></div><div class="h-d dl">昼の長さ</div>${rows.map(p => `<div class="h-p${sn(p).length >= 5 ? ' lg' : ''}${sn(p).length >= 7 ? ' xl' : ''}" title="${p.name}">${sn(p)}</div>`).join('')}<div class="h-f"></div></div>`;
  let months = '', grid = '';
  for (let m = 0; m < 12; m++) {
    const s = new Date(YEAR, m, 1), mid = new Date(YEAR, m, 15);
    months += `<span class="mo" data-m="${m}" style="left:${pct(mid).toFixed(2)}%">${m + 1}<span class="msfx">月</span></span>`;
    if (m) grid += `<div class="gl" style="left:${pct(s).toFixed(2)}%"></div>`;
  }
  let line = '';
  for (let n = 0; n <= DAYS; n += 2) line += (n ? 'L' : 'M') + n + ' ' + dlY(dayLen(la, n)).toFixed(2);
  const dsvg = `<svg class="dsvg" viewBox="0 0 ${DAYS} ${ROW.d}" preserveAspectRatio="none" aria-hidden="true"><path d="${line}L${DAYS} ${ROW.d}L0 ${ROW.d}Z" fill="var(--sunfill)"/><path d="${line}" fill="none" stroke="#c9a23a" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
  const E = new Date(YEAR, 11, 31), J = new Date(YEAR, 0, 1);
  const mkBar = (p, from, to, parts, extra) => {
    const a = pct(from), w = Math.max(pct(to) - a, .5);
    const inner = parts.map(([x, y, cls, col]) => { const ww = Math.max(pct(y) - pct(x), 0) / w * 100; return ww > 0 ? `<i class="${cls}" style="width:${ww.toFixed(2)}%${col ? `;background:${col}` : ''}"></i>` : ''; }).join('');
    return `<div class="bar${extra || ''}" data-p="${p.id}" style="left:${a.toFixed(2)}%;width:${w.toFixed(2)}%" title="${esc(p.name)}">${inner}</div>`;
  };
  const bars = rows.map(p => {
    const s = sched(p);
    let html;
    if (s.over) {
      const st = s.sow || s.P;
      html = mkBar(p, J, s.h1, [[J, s.h0, 's-gr'], [s.h0, s.h1, '', p.color]], ' cont-l') +
        mkBar(p, st, E, [...(s.sow ? [[s.sow, s.P, 's-in']] : []), [s.P, E, 's-gr']], ' cont-r');
    } else {
      const st = s.sow || s.P, end = p.perennial ? E : s.h1;
      html = mkBar(p, st, end, [...(s.sow ? [[s.sow, s.P, 's-in']] : []), [s.P, s.h0, 's-gr'], [s.h0, s.h1, '', p.color], ...(p.perennial ? [[s.h1, E, 's-gr s-per']] : [])], p.perennial ? ' cont-r' : '');
    }
    return `<div class="h-p">${html}</div>`;
  }).join('');
  const fz = Z().noFrost ? '' : `<div class="fband" style="left:${pct(add(F, -35)).toFixed(2)}%;width:${(pct(F) - pct(add(F, -35))).toFixed(2)}%"></div><div class="fline" style="left:${pct(F).toFixed(2)}%"></div>`;
  const fico = Z().noFrost ? '' : `<span class="fico" style="left:${pct(F).toFixed(2)}%" title="${frostText()}">${I('snow')}</span>`;
  const hdTop = ROW.d + rows.length * ROW.p / 2 - 22;
  $('#tl').innerHTML = lab + `<div class="tl-t" id="tlt">${grid}${fz}<div class="h-m">${months}</div><div class="h-d">${dsvg}</div>${bars}` +
    `<div class="h-f">${fico}<span class="today" id="today" style="left:${(TODAY_N / DAYS * 100).toFixed(2)}%">今日</span><span class="pillx" id="pillx"></span></div>` +
    `<div class="scrub" id="scrub"><div class="ln" id="sl"></div><div class="dot" id="sdot"></div><div class="hd" id="shd" role="slider" tabindex="0" aria-label="日付" aria-valuemin="1" aria-valuemax="${DAYS}" style="top:${hdTop}px">${I('drag')}</div></div></div>`;
}
function setDay(n) {
  n = clamp(Math.round(n), 0, DAYS - 1);
  cur = n;
  const t = $('#tlt'); if (!t) return;
  const d = fromDoy(n), h = dayLen(lat(), n), x = n / DAYS * 100;
  const sc = $('#scrub'); sc.style.left = x + '%';
  const y = ROW.m + dlY(h);
  $('#sdot').style.top = (y - 7 - ROW.m) + 'px'; $('#sl').style.top = (y - ROW.m) + 'px';
  const txt = `${fmt(d)}・昼の長さ ${fmtH(h)}`;
  const pill = $('#pillx'); pill.textContent = txt;
  const tw = t.clientWidth, pw = pill.offsetWidth || 180, px = clamp(x / 100 * tw, pw / 2, tw - pw / 2);
  pill.style.left = px + 'px';
  const td = $('#today'), tdx = TODAY_N / DAYS * tw;
  td.style.visibility = Math.abs(tdx - px) < pw / 2 + 18 ? 'hidden' : 'visible';
  const hd = $('#shd'); hd.setAttribute('aria-valuenow', n + 1); hd.setAttribute('aria-valuetext', txt);
  const m = d.getMonth();
  document.querySelectorAll('#tlt .mo').forEach(el => el.classList.toggle('cur', +el.dataset.m === m));
  updateBed(d);
}
function dayFromX(ev) {
  const r = $('#tlt').getBoundingClientRect();
  return clamp((ev.clientX - r.left) / r.width, 0, 1) * DAYS;
}

let playT0 = 0, raf = 0, lastSt = {}, lastM = -1;
function renderPlay() { $('#playBtn').innerHTML = playing ? `${I('stop')}停止` : `${I('play')}1年を再生`; }
function startPlay() {
  playing = true; renderPlay();
  playT0 = performance.now(); lastSt = {}; lastM = -1;
  const DUR = 12000;
  const step = t => {
    const n = (t - playT0) / DUR * DAYS;
    if (n >= DAYS - 1) { setDay(DAYS - 1); stopPlay(); return; }
    setDay(n); soundTick();
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
function stopPlay() { playing = false; cancelAnimationFrame(raf); if ($('#playBtn')) renderPlay(); }
function soundTick() {
  if (!S.sound) return;
  const d = fromDoy(cur), m = d.getMonth();
  if (m !== lastM) { if (lastM >= 0) tone(392, .08, .02, 'sine'); lastM = m; }
  sel().forEach((p, i) => { const st = status(p, d); if (st === 'rd' && lastSt[p.id] && lastSt[p.id] !== 'rd') tone(NOTES[i % NOTES.length], .35, .05); lastSt[p.id] = st; });
}

/* ベッド図 */
function pack() {
  const c = cap(), items = [];
  sel().forEach(p => { for (let i = 0; i < S.plants[p.id]; i++) items.push(p); });
  if (c.unit !== 'cell') return { slots: items.slice(0, c.n), over: items.slice(c.n) };
  const occ = Array.from({ length: c.rows }, () => Array(c.cols).fill(false)), placed = [], over = [];
  const fp = p => p.cells >= 4 ? [2, 2] : p.cells === 2 ? [2, 1] : [1, 1];
  const sorted = items.map((p, i) => ({ p, i })).sort((a, b) => b.p.cells - a.p.cells || a.i - b.i);
  for (const { p } of sorted) {
    let [w, h] = fp(p), done = false;
    for (const [ww, hh] of [[w, h], [h, w]]) {
      for (let y = 0; y + hh <= c.rows && !done; y++) for (let x = 0; x + ww <= c.cols && !done; x++) {
        let free = true;
        for (let yy = y; yy < y + hh && free; yy++) for (let xx = x; xx < x + ww; xx++) if (occ[yy][xx]) { free = false; break; }
        if (free) { for (let yy = y; yy < y + hh; yy++) for (let xx = x; xx < x + ww; xx++) occ[yy][xx] = true; placed.push({ p, x, y, w: ww, h: hh }); done = true; }
      }
      if (done) break;
    }
    if (!done) over.push(p);
  }
  return { placed, over };
}
const lum = c => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
function label(p, maxW) {
  let t = sn(p); const n = Math.max(4, Math.floor(maxW / (7 * 1.02)));
  if (t.length > n) t = t.slice(0, n - 1) + '…';
  const fs = clamp(maxW / (t.length * 1.02), 7, 11);
  return { t, fs: fs.toFixed(1), col: lum(p.color) > .62 ? '#1d211e' : '#fff' };
}
function renderBed() {
  const c = cap(), pk = pack();
  let svg = '';
  if (c.unit === 'cell') {
    const cs = Math.min(560 / c.cols, 230 / c.rows, 46), W = c.cols * cs, H = c.rows * cs, ox = 62, oy = 30;
    let grid = '';
    for (let i = 1; i < c.cols; i++) grid += `M${ox + i * cs} ${oy}v${H}`;
    for (let i = 1; i < c.rows; i++) grid += `M${ox} ${oy + i * cs}h${W}`;
    const L = Math.max(S.dims[S.ctype].w, S.dims[S.ctype].l), Sh = Math.min(S.dims[S.ctype].w, S.dims[S.ctype].l);
    svg = `<svg class="bedd" style="max-width:${Math.round((W + ox + 12) * 1.25)}px" viewBox="0 0 ${W + ox + 12} ${H + oy + 14}" role="img" aria-label="${cdesc().where}の配置図">` +
      `<path d="M${ox} 14h${W}M${ox} 9v10M${ox + W} 9v10" stroke="var(--muted)" fill="none"/><text x="${ox + W / 2}" y="10" text-anchor="middle" font-size="12" fill="var(--muted)">${L} cm</text>` +
      `<path d="M${ox - 16} ${oy}v${H}M${ox - 21} ${oy}h10M${ox - 21} ${oy + H}h10" stroke="var(--muted)" fill="none"/><text x="${ox - 24}" y="${oy + H / 2 + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${Sh} cm</text>` +
      `<rect x="${ox - 4}" y="${oy - 4}" width="${W + 8}" height="${H + 8}" rx="3" fill="var(--soft)" stroke="var(--ink)" stroke-width="2"/><path d="${grid}" stroke="var(--line)"/>` +
      pk.placed.map(o => {
        const x = ox + o.x * cs + 2, y = oy + o.y * cs + 2, w = o.w * cs - 4, h = o.h * cs - 4, lb = label(o.p, w - 6);
        const full = sn(o.p), half = Math.ceil(full.length / 2), f2 = Math.min((w - 6) / (half * 1.02), (h - 4) / 2.3, 11);
        const two = (w - 6) / (full.length * 1.02) < 7 && full.length > 1 && f2 >= 5.5;
        const txt = two ? `<text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" font-size="${f2.toFixed(1)}" fill="${lb.col}"><tspan x="${x + w / 2}" dy="-0.15em">${full.slice(0, half)}</tspan><tspan x="${x + w / 2}" dy="1.1em">${full.slice(half)}</tspan></text>`
          : `<text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="central" font-size="${lb.fs}" fill="${lb.col}">${lb.t}</text>`;
        return `<g class="inst" data-p="${o.p.id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${o.p.color}" stroke="${o.p.color}" stroke-width="1.2"/>${txt}</g>`;
      }).join('') + '</svg>';
  } else if (c.unit === 'pot') {
    const n = c.n, per = Math.min(n, 8), rows = Math.ceil(n / per), R = 26, gap = 14, W = per * (2 * R + gap), H = rows * (2 * R + gap + 6);
    let g = '';
    for (let i = 0; i < n; i++) {
      const cx = gap / 2 + R + (i % per) * (2 * R + gap), cy = 8 + R + Math.floor(i / per) * (2 * R + gap + 6), p = pk.slots[i];
      g += `<circle cx="${cx}" cy="${cy}" r="${R + 3}" fill="#c98b62" stroke="var(--ink)" stroke-width="1"/>`;
      if (p) { const lb = label(p, 2 * R - 16); g += `<g class="inst" data-p="${p.id}"><circle cx="${cx}" cy="${cy}" r="${R - 2}" fill="${p.color}" stroke="${p.color}"/><text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="${lb.fs}" fill="${lb.col}">${lb.t}</text></g>`; }
      else g += `<circle cx="${cx}" cy="${cy}" r="${R - 2}" fill="#6b5240"/><text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="10" fill="#e9dccb">空き</text>`;
    }
    svg = `<svg class="bedd" style="max-width:${Math.round(W * 1.25)}px" viewBox="0 0 ${W} ${H + 6}" role="img" aria-label="鉢の配置図">${g}</svg>`;
  } else {
    const n = c.n, sw = Math.max(44, Math.min(70, 600 / n)), W = n * sw + 40;
    let g = '';
    for (let i = 0; i < n; i++) {
      const cx = 20 + sw * (i + .5), p = pk.slots[i], r = sw * .38;
      if (p) { const lb = label(p, sw - 6); g += `<g class="inst" data-p="${p.id}"><path class="slot" d="M${cx - r} 92h${2 * r}l-4 26h${-(2 * r - 8)}z" fill="${p.color}" stroke="${p.color}"/><text x="${cx}" y="82" text-anchor="middle" font-size="${lb.fs}" style="fill:var(--ink)">${lb.t}</text></g>`; }
      else g += `<path d="M${cx - r} 92h${2 * r}l-4 26h${-(2 * r - 8)}z" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/>`;
    }
    svg = `<svg class="bedd" style="max-width:${Math.round(W * 1.25)}px" viewBox="0 0 ${W} 132" role="img" aria-label="窓辺の配置図"><rect x="10" y="4" width="${W - 20}" height="66" fill="var(--glass)" stroke="var(--ink)" stroke-width="1.4"/><path d="M${W / 2} 4v66" stroke="var(--ink)"/>${g}<rect x="4" y="118" width="${W - 8}" height="8" fill="var(--soft)" stroke="var(--ink)" stroke-width="1.2"/></svg>`;
  }
  $('#bed').innerHTML = svg;
  layout = pk;
}
function updateBed(d) {
  const cd = cdesc();
  $('#bedTitle').textContent = `${fmt(d)}の${cd.where}`;
  const cnt = { in: 0, gr: 0, rd: 0, none: 0, done: 0 };
  const st = {};
  for (const p of sel()) { st[p.id] = status(p, d); cnt[st[p.id]] += S.plants[p.id]; }
  document.querySelectorAll('#bed .inst').forEach(g => { g.setAttribute('class', 'inst st-' + st[g.dataset.p]); });
  let cap1 = `${fmt(d)}の様子：生育中 ${cnt.gr}・収穫/開花 ${cnt.rd}・育苗中 ${cnt.in}。点線の枠は、まだ植えていないか片付けた植物です。`;
  if (layout && layout.over.length) {
    const o = {}; layout.over.forEach(p => { o[p.name] = (o[p.name] || 0) + 1; });
    cap1 += ` 入りきらない植物：${Object.entries(o).map(([k, v]) => `${k}×${v}`).join('、')}`;
  }
  $('#bedCap').textContent = cap1;
}
function fillBed() {
  const before = { ...S.plants };
  let cands = sel().filter(p => fit(p).ok);
  if (!cands.length) cands = (D.PRESETS.find(x => x.name === 'はじめての菜園') || D.PRESETS[0]).plants.map(id => PL[id]).filter(p => fit(p).ok);
  if (!cands.length) cands = D.PLANTS.filter(p => fit(p).ok).slice(0, 4);
  const c = cap();
  let added = 0, guard = 0, progress = true;
  while (progress && guard++ < 400) {
    progress = false;
    for (const p of cands) {
      if (used() + need(p) > c.n) continue;
      S.plants[p.id] = (S.plants[p.id] || 0) + 1;
      if (pack().over.length) { S.plants[p.id]--; if (!S.plants[p.id]) delete S.plants[p.id]; continue; }
      added++; progress = true;
    }
  }
  if (!added) { toast('空きスペースがありません'); return; }
  save(); renderSide(); renderPlan(); renderMbar(); tone(NOTES[5], .3);
  toast(`${added}株を追加しました`, '元に戻す', () => { S.plants = before; save(); renderSide(); renderPlan(); renderMbar(); });
}

/* やること */
let showAll = false;
function renderTasks() {
  const ts = tasks(), up = ts.filter(t => t.date >= TODAY && !S.done[t.key]);
  const list = showAll ? ts : ts.filter(t => t.date >= TODAY || !S.done[t.key]).slice(0, 8);
  $('#tasks').innerHTML = list.map(t => `<li class="task${S.done[t.key] ? ' done' : ''}${t.date < TODAY ? ' past' : ''}"><input type="checkbox" data-key="${t.key}" aria-label="${fmt(t.date)} ${t.text}を済みにする"${S.done[t.key] ? ' checked' : ''}><span class="d">${fmt(t.date)}</span><span class="t" style="--c:${t.p.color}"><i></i>${t.text}</span></li>`).join('');
  const mt = $('#moreTasks');
  mt.hidden = ts.length <= 8;
  mt.textContent = showAll ? '少なく表示' : `すべて表示（${ts.length}件・残り${up.length}件）`;
}

/* ---------- テキスト・ファイル ---------- */
function planText(withTasks = true) {
  const cd = cdesc();
  let t = `ガーデンプラン（${YEAR}年シーズン）\n場所：${PF[S.pref].name}（${Z().name}・${frostText()}）\n植える場所：${cd.t} ${cd.s}\n植物：${sel().map(p => `${p.name}×${S.plants[p.id]}${mode(p) === 'nursery' ? '（苗から）' : ''}`).join('、')}\n`;
  if (withTasks) t += '\nやること：\n' + tasks().map(x => `・${fmt(x.date)} ${x.text}`).join('\n') + '\n';
  return t;
}
function ics(list) {
  const e = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const st = new Date(), stamp = `${st.getUTCFullYear()}${String(st.getUTCMonth() + 1).padStart(2, '0')}${String(st.getUTCDate()).padStart(2, '0')}T${String(st.getUTCHours()).padStart(2, '0')}${String(st.getUTCMinutes()).padStart(2, '0')}00Z`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//garden-planner-ja//JA', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:ガーデンプラン',
    ...list.flatMap(t => ['BEGIN:VEVENT', `UID:${t.key.replace(':', '-')}-${ymd(t.date)}@garden-planner-ja`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(t.date)}`, `DTEND;VALUE=DATE:${ymd(add(t.date, 1))}`, `SUMMARY:${e(t.text)}`, `DESCRIPTION:${e(t.sub || 'ガーデンプランナーより')}`, 'END:VEVENT']),
    'END:VCALENDAR'].join('\r\n') + '\r\n';
}
async function saveIcs(list, name) {
  const text = ics(list);
  if (DL) {
    try { await DL.save({ filename: name, data: text }); toast('カレンダー用ファイルを保存しました。開くと予定に追加できます'); return; }
    catch (err) { if (err && err.code === 'declined') return; if (err && err.code === 'rate_limited') { toast('少し待ってからもう一度お試しください'); return; } }
  }
  if (!window.claude) {
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('カレンダー用ファイルを保存しました。開くと予定に追加できます'); return;
    } catch (err) { /* 次へ */ }
  }
  const lines = list.map(t => `${t.date.getFullYear()}/${t.date.getMonth() + 1}/${t.date.getDate()} ${t.text}`).join('\n');
  sheet('カレンダーに追加', `<p>この画面ではファイルを保存できませんでした。予定をコピーして、カレンダーアプリに登録してください。</p><pre>${esc(lines)}</pre><button class="btn primary big" id="cpEv">${I('copy')}予定をコピー</button>`, b => { b.querySelector('#cpEv').onclick = () => copy(lines, '予定をコピーしました'); });
}

/* 買い物リスト */
function shopItems() {
  const items = [], ps = sel(), t = S.ctype, d = S.dims[t];
  const g1 = ps.map(p => {
    const n = S.plants[p.id], m = mode(p);
    if (m === 'tuber' && p.bulb) return [p.id, `${p.name}の${bulbWord(p)}`, `${n}${['球根', '種球'].includes(bulbWord(p)) ? '球' : '株分'}`];
    if (m === 'tuber') return [p.id, '種イモ', `${n}片分（中くらいのイモなら約${Math.max(1, Math.ceil(n / 2))}個を半分に切って使う）`];
    if (p.id === 'satsuma') return [p.id, 'サツマイモの苗（さし穂）', `${n}本`];
    if (m === 'nursery' || m === 'seedling') return [p.id, `${p.name}の苗`, `${n}株`];
    return [p.id, `${p.name}の種`, '1袋'];
  });
  items.push(['種・苗', g1]);
  const g2 = [];
  if (t === 'pots') {
    const vol = Math.round(10 * Math.pow(d.go / 10, 3) * d.n);
    g2.push(['pot', `${d.go}号鉢（直径 約${d.go * 3}cm）`, `${d.n}鉢`], ['soil', '野菜用の培養土', `約${vol}L（目安）`], ['stone', '鉢底石', '鉢の底が隠れるくらい']);
  } else if (t === 'window') {
    const n = cap().n;
    g2.push(['pot', '小さめの鉢（4〜5号）と受け皿', `${n}つ`], ['soil', '野菜用の培養土', `約${Math.round(n * 1.3)}L（目安）`]);
  } else {
    const a = d.w * d.l / 10000;
    g2.push(['compost', '堆肥', `約${(a * 2).toFixed(1)}kg（1㎡あたり2kgが目安）`], ['lime', '苦土石灰', `約${Math.round(a * 100)}g（1㎡あたり100gが目安）`], ['fert', '元肥（化成肥料など）', `約${Math.round(a * 100)}g（1㎡あたり100gが目安）`]);
    if (t === 'bed') g2.push(['soil', '足し土用の培養土', '土が減っていたら']);
  }
  if (ps.some(isCrop)) g2.push(['top', '追肥用の肥料', '1袋']);
  if (ps.some(p => p.id === 'blueberry')) g2.push(['bbsoil', 'ブルーベリー用の土（酸性）', '植え付ける分。ブルーベリーのまわりには石灰をまかない']);
  items.push(['土・肥料', g2]);
  const g3 = [];
  const tall = ps.filter(p => p.support === 'tall').reduce((a, p) => a + S.plants[p.id], 0);
  const short = ps.filter(p => p.support === 'short').reduce((a, p) => a + S.plants[p.id], 0);
  const net = ps.filter(p => p.support === 'net');
  if (tall) g3.push(['tall', '支柱（150〜180cm）', `${tall}本`]);
  if (short) g3.push(['short', '支柱（120cm程度）', `${short * 2}本`]);
  if (net.length) g3.push(['net', '園芸ネットと支柱', `${net.map(p => p.name).join('・')}用`]);
  if (ps.some(p => p.net)) g3.push(['bugnet', '防虫ネット・防鳥ネット', `${ps.filter(p => p.net).map(p => sn(p)).join('・')}用`]);
  if (ps.some(p => p.support)) g3.push(['tie', '園芸用のひも（誘引用）', '1巻']);
  g3.push(['can', 'ジョウロ', 'はす口つき'], ['cut', '園芸用ハサミ', '収穫・剪定用']);
  items.push(['道具・資材', g3]);
  return items;
}
function openShop() {
  const items = shopItems();
  const html = `<ul class="shop">${items.map(([g, list]) => `<li class="grp">${g}</li>` + list.map(([k, n, q]) => `<li><label><input type="checkbox" data-s="${k}:${n}"${S.shop[k + ':' + n] ? ' checked' : ''}><span>${esc(n)}<small>${esc(q)}</small></span></label></li>`).join('')).join('')}</ul><p class="cap">量は一般的な目安です。</p><button class="btn primary big" id="cpShop">${I('copy')}リストをコピー</button>`;
  sheet('買い物リスト', html, b => {
    b.addEventListener('change', e => { const k = e.target.dataset.s; if (k) { if (e.target.checked) S.shop[k] = 1; else delete S.shop[k]; save(); } });
    b.querySelector('#cpShop').onclick = () => copy(`買い物リスト（${YEAR}年シーズン）\n` + items.map(([g, l]) => `【${g}】\n` + l.map(([, n, q]) => `□ ${n}：${q}`).join('\n')).join('\n'), '買い物リストをコピーしました');
  });
}

/* Claudeに聞く */
const PROMPTS = [
  ['病害虫の対策', 'このプランで気をつけたい病害虫と、できるだけ農薬に頼らない対策を教えてください。'],
  ['土づくりと肥料', 'このプランに合う土づくりと、肥料をあげるタイミングを教えてください。'],
  ['収穫のコツ', 'それぞれの植物の収穫のタイミングと、たくさんとるコツを教えてください。'],
  ['水やり', 'この置き場所での水やりの量とタイミングを、季節ごとに教えてください。'],
  ['相性のよい組み合わせ', 'このプランの植物どうしの相性（コンパニオンプランツ）と、配置の工夫を教えてください。']
];
const askText = q => `あなたは日本の家庭菜園にくわしいアドバイザーです。次の菜園プランをふまえて、質問に日本語で答えてください。初心者にもわかる言葉で、要点を箇条書き中心に、400字前後で。地域や品種で変わることは「目安」と伝えてください。\n\n${planText()}\n質問：${q}`;
function renderPrompts() {
  $('#prompts').innerHTML = PROMPTS.map(([l, q], i) => `<li><button class="rowb" data-pq="${i}">${I(SAMPLE ? 'chat' : 'copy')}<span>${l}</span><span class="r">${SAMPLE ? '聞く' : 'コピー'}</span></button></li>`).join('');
}
let askCtl = null;
async function ask(q) {
  if (!SAMPLE || !q.trim()) return;
  if (askCtl) askCtl.abort();
  askCtl = new AbortController();
  const out = $('#answer'); out.hidden = false; out.textContent = '考えています…';
  $('#askGo').disabled = true;
  try {
    const r = await SAMPLE(askText(q), { signal: askCtl.signal, cache: false, onText: ({ text }) => { out.textContent = text; } });
    out.textContent = r.text;
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    if (err && err.code === 'not_granted') { $('#live').hidden = true; SAMPLE = null; renderPrompts(); return; }
    out.textContent = err && err.code === 'rate_limited' ? '少し時間をおいてから、もう一度お試しください。' : ((err && err.text) || 'うまく答えを受け取れませんでした。コピーしてチャットで聞いてみてください。');
  } finally { $('#askGo').disabled = false; }
}

/* ---------- 3画面目：ガイド ---------- */
function renderGuide() {
  const ps = sel();
  const sec = ps.map(p => {
    const s = sched(p), isF = p.cat === 'flower', n = S.plants[p.id];
    const dates = [], ax = s.over ? '（秋）' : '';
    if (s.m === 'indoor') dates.push(['室内で種まき' + ax, s.sow], ['外に植え付け' + ax, s.P]);
    else if (s.m === 'nursery' || s.m === 'seedling') dates.push(['苗を買う' + ax, add(s.P, -7)], ['植え付け' + ax, s.P]);
    else if (s.m === 'tuber') dates.push([(p.bulb ? bulbWord(p) : '種イモ') + 'の植え付け' + ax, s.P]);
    else dates.push(['種まき' + ax, s.P]);
    const ny = s.over ? '（翌年）' : '';
    dates.push([(isF ? '咲きはじめ' : '収穫はじめ') + ny, s.h0], [(isF ? '咲きおわり' : '収穫おわり') + ny, s.h1]);
    return `<section class="gp" style="--c:${p.color}"><h2><i></i>${p.name}${n > 1 ? ` <small>×${n}</small>` : ''}</h2><div class="sci">${p.sci}</div>` +
      `<div class="gstats"><div><b>${s.years > 1 ? `約${s.years}年` : `約${s.g}日`}</b><span>${I('timer')}${isF ? '開花まで' : s.years > 1 ? '実がなるまで' : '収穫まで'}</span></div><div><b>${p.spacing}</b><span>${I('grid')}広さ</span></div><div><b>${p.sun}</b><span>${I('sun')}日当たり</span></div><div><b>${p.water}</b><span>${I('drop')}水やり</span></div></div>` +
      `<div class="gdates">${dates.map(([l, d]) => `<div><span>${l}</span><b>${fmt(d)}</b></div>`).join('')}</div>` +
      `${p.ai ? '<p class="warnline">この植物のデータはClaudeが調べた目安です。苗のラベルや専門の情報でも確認してください。</p>' : ''}<h3>育て方</h3><p>${p.how}</p><h3>気をつけたい病害虫</h3><p>${p.pests}</p>${s.short ? '<p class="warnline">この地域では栽培できる期間が短めです。早生の品種を選ぶと安心です。</p>' : ''}</section>`;
  }).join('');
  $('#doc').innerHTML = `<h1>菜園の植え付けガイド</h1><p class="lead">${PF[S.pref].name}・${Z().name}。${frostText()}。${YEAR}年シーズン。${cdesc().t}（${cdesc().s}）。</p>${sec}<p class="gnote">「収穫まで」「開花まで」の日数は、植え付け（じかまきは種まき）からの目安です。日付は地域区分ごとの一般的な目安です。品種やその年の天候、標高や日当たりで前後するので、種袋や苗のラベルもあわせて確認してください。</p>`;
  renderLib();
}
function guideText() {
  return `菜園の植え付けガイド（${YEAR}年シーズン）\n${PF[S.pref].name}・${Z().name}。${frostText()}。\n\n` + sel().map(p => {
    const s = sched(p), isF = p.cat === 'flower';
    return `■ ${p.name}（${p.sci}）\n${s.sow ? `室内で種まき ${fmt(s.sow)} / ` : ''}${s.m === 'direct' ? '種まき' : '植え付け'} ${fmt(s.P)}${s.over ? '（秋）' : ''} / ${isF ? '開花' : '収穫'} ${s.over ? '翌年の' : ''}${fmt(s.h0)}〜${fmt(s.h1)}${s.years > 1 ? `（実がなるまで約${s.years}年）` : ''}\n日当たり：${p.sun}　水やり：${p.water}　${p.spacing}\n${p.how}\n病害虫：${p.pests}`;
  }).join('\n\n');
}
function snapshot() { return { pref: S.pref, zone: S.zone, ctype: S.ctype, dims: JSON.parse(JSON.stringify(S.dims)), plants: { ...S.plants }, nursery: { ...S.nursery } }; }
function saveLib() {
  const d = new Date();
  S.lib.unshift({ id: Date.now().toString(36), title: `${PF[S.pref].name}の${cdesc().where}（${sel().map(p => sn(p)).slice(0, 4).join('・')}${sel().length > 4 ? ' ほか' : ''}）`, saved: `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`, snap: snapshot() });
  S.lib = S.lib.slice(0, 20); save(); renderLib(); renderCta(); tone(NOTES[4], .3);
  toast('ライブラリに保存しました');
}
function libHtml() {
  if (!S.lib.length) return '<li><span class="t"><span>保存したガイドはまだありません。</span></span></li>';
  return S.lib.map(e => `<li><span class="t">${esc(e.title)}<span>${esc(e.saved)} 保存</span></span><button class="pill" data-lopen="${esc(e.id)}">開く</button><button class="round" data-ldel="${esc(e.id)}" aria-label="削除">${I('trash')}</button></li>`).join('');
}
function renderLib() { $('#libl').innerHTML = libHtml(); }
function libAction(e) {
  const o = e.target.closest('[data-lopen]'), dl = e.target.closest('[data-ldel]');
  if (o) {
    const it = S.lib.find(x => x.id === o.dataset.lopen); if (!it) return;
    const before = snapshot();
    Object.assign(S, JSON.parse(JSON.stringify(it.snap))); S.dims = merge(S).dims; save();
    closeSheet(); go('plan'); toast('保存したプランを開きました', '元に戻す', () => { Object.assign(S, before); save(); route(); });
  } else if (dl) {
    const idx = S.lib.findIndex(x => x.id === dl.dataset.ldel); if (idx < 0) return;
    const [rm] = S.lib.splice(idx, 1); save(); renderLib(); renderCta();
    if (!$('#sheet').hidden) $('#sheetB').querySelector('.libl').innerHTML = libHtml();
    toast('削除しました', '元に戻す', () => { S.lib.splice(idx, 0, rm); save(); renderLib(); renderCta(); });
  }
}

/* ---------- 画面の切り替え ---------- */
const VIEWS = ['setup', 'plants', 'plan', 'guide'];
let shown = null;
function go(v) { if (location.hash.slice(1) === v) route(); else location.hash = v; }
function route() {
  let v = location.hash.slice(1);
  if (!VIEWS.includes(v)) v = S.pref ? (total() ? 'plan' : 'plants') : 'setup';
  if (v !== 'setup' && !S.pref) v = 'setup';
  if (v === 'guide' && !total()) v = 'plan';
  const scr = v === 'plants' || v === 'plan' ? 'planner' : v;
  if (playing && scr !== 'planner') stopPlay();
  $('#setup').hidden = scr !== 'setup'; $('#planner').hidden = scr !== 'planner'; $('#guide').hidden = scr !== 'guide';
  $('#planner').classList.toggle('v-list', v === 'plants'); $('#planner').classList.toggle('v-plan', v === 'plan');
  if (scr === 'setup') { renderLoc(); renderOpts(); renderSize(); paintMap(); renderCta(); }
  if (scr === 'planner') { renderSide(); renderPlan(); renderMbar(); }
  if (scr === 'guide') renderGuide();
  if (shown !== v) window.scrollTo(0, 0);
  shown = v;
}

/* ---------- 起動 ---------- */
function start(data) {
  if (data && data.S) S = merge(data.S);
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ S }));
  $('#defs').innerHTML = ART.defs();
  $('#heroL').innerHTML = ART.bouquet({ w: 330, h: 128, seed: 3, kinds: ['umbel', 'cornflower', 'poppy', 'daisy', 'chamomile', 'foxglove', 'wheat', 'kikyo', 'daisy', 'poppy'] });
  $('#heroR').innerHTML = ART.bouquet({ w: 330, h: 128, seed: 11, kinds: ['daffodil', 'rudbeckia', 'kikyo', 'lavender', 'umbel', 'cornflower', 'nadeshiko', 'daisy', 'wheat', 'kikyo'] });
  $('#emptyArt').innerHTML = ART.bouquet({ w: 420, h: 150, seed: 5, kinds: ['kikyo', 'daisy', 'poppy', 'cornflower', 'cornflower', 'umbel', 'daffodil', 'nadeshiko'] });
  $('#cornerArt').innerHTML = ART.bouquet({ w: 140, h: 96, seed: 9, kinds: ['poppy', 'daisy', 'cornflower', 'kikyo'] });
  $('#zipIc').innerHTML = I('pin');
  $('#backSetup').innerHTML = I('back'); $('#qClose').innerHTML = I('close'); $('#sheetX').innerHTML = I('close');
  $('#soundBtn').innerHTML = I(S.sound ? 'soundOn' : 'soundOff'); $('#soundBtn').setAttribute('aria-pressed', S.sound);
  $('#mBack').innerHTML = `${I('back')}植物`;
  $('#goGuides').innerHTML = `${I('book')}ガイド`; $('#goAsk').innerHTML = `${I('chat')}Claudeに聞く`;
  $('#fillBtn').innerHTML = `${I('sparkle')}おまかせで埋める`; $('#icsAll').innerHTML = `${I('calendar')}すべてカレンダーへ`;
  $('#openGuide').innerHTML = `${I('book')}<span>育て方ガイド</span>${I('chevron', 'go')}`;
  $('#openShop').innerHTML = `${I('list')}<span>買い物リスト</span>${I('chevron', 'go')}`;
  $('#copyPlan').innerHTML = `${I('copy')}<span>プランをテキストでコピー</span>`;
  $('#askIc').innerHTML = I('chat'); $('#askGo').innerHTML = `${I('send')}聞く`;
  $('#copyOpen').innerHTML = `${I('external')}<span>プランをコピーしてClaudeを開く</span>`;
  $('#gBack').innerHTML = `${I('back')}プランに戻る`; $('#gCopy').innerHTML = `${I('copy')}コピー`; $('#gSave').innerHTML = `${I('library')}ライブラリに保存`;
  $('#presets').innerHTML = D.PRESETS.map((p, i) => `<button class="preset" data-preset="${i}">${p.name}</button>`).join('');
  renderPlay(); renderPrompts();
  buildMap();
  bind();
  route();
  initCaps();
}

function bind() {
  window.addEventListener('hashchange', route);
  MQ.addEventListener('change', () => { renderCta(); if (!MQ.matches) zoomTo(FULL); });
  window.addEventListener('resize', () => { if (!$('#plan').hidden) setDay(cur); });

  // 地図・郵便番号
  $('#map').addEventListener('click', e => { const el = e.target.closest('[data-id]'); if (el) selectPref(+el.dataset.id); });
  $('#mapAll').addEventListener('click', () => zoomTo(FULL));
  $('#zip').addEventListener('input', zipInput);
  $('#loc').addEventListener('change', e => { if (e.target.id === 'prefSel' && e.target.value) selectPref(+e.target.value); });
  $('#loc').addEventListener('click', e => {
    const b = e.target.closest('[data-z]'); if (!b) return;
    S.zone = b.dataset.z === PF[S.pref].zone ? null : b.dataset.z; save(); renderLoc(); paintMap(); renderCta(); tone(NOTES[3], .12);
  });

  // 置き場所
  $('#opts').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) setType(b.dataset.c); });
  $('#opts').addEventListener('keydown', e => {
    const keys = Object.keys(D.CONTAINERS), i = keys.indexOf(S.ctype);
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return; e.preventDefault();
    setType(keys[(i + d + keys.length) % keys.length]); $('#opts [aria-checked=true]').focus();
  });
  $('#size').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) bump(b.dataset.k, +b.dataset.d); });
  let rz = null;
  $('#size').addEventListener('pointerdown', e => {
    const g = e.target.closest('#resize'); if (!g) return;
    const d = S.dims[S.ctype], f = d.l >= d.w ? 'l' : 'w';
    const svg = g.ownerSVGElement, k = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
    rz = { x: e.clientX, v: d[f], f, sc: +g.dataset.sc, k }; svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  $('#size').addEventListener('pointermove', e => {
    if (!rz) return;
    const key = S.ctype + '.' + rz.f, [mn, mx, st] = LIM[key];
    const v = clamp(Math.round((rz.v + (e.clientX - rz.x) * rz.k / rz.sc) / st) * st, mn, mx);
    if (v !== S.dims[S.ctype][rz.f]) { S.dims[S.ctype][rz.f] = v; save(); const keep = rz; renderSize(); rz = keep; const svg = $('#size svg'); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ } }
  });
  const endRz = () => { rz = null; };
  $('#size').addEventListener('pointerup', endRz); $('#size').addEventListener('pointercancel', endRz);

  // 1画面目の進行
  $('#steps').addEventListener('scroll', () => {
    const el = $('#steps'), w = el.firstElementChild.getBoundingClientRect().width;
    const i = Math.round(el.scrollLeft / Math.max(w, 1)); if (i !== stepIdx) { stepIdx = clamp(i, 0, 1); renderCta(); }
  }, { passive: true });
  $('#steps').addEventListener('keydown', e => {
    if (!MQ.matches || e.target.closest('input,select')) return;
    if (e.key === 'ArrowRight') goStep(1); if (e.key === 'ArrowLeft') goStep(0);
  });
  $('#ctaBtn').addEventListener('click', () => {
    if (!S.pref) return;
    if (MQ.matches && stepIdx === 0) { stepIdx = 1; goStep(1); renderCta(); return; }
    go(total() ? 'plan' : 'plants');
  });
  $('#libOpen').addEventListener('click', () => sheet('保存したプラン', `<ul class="libl">${libHtml()}</ul>`));
  $('#sheetB').addEventListener('click', libAction);
  $('#libl').addEventListener('click', libAction);

  // 植物リスト
  $('#backSetup').addEventListener('click', () => go('setup'));
  $('#soundBtn').addEventListener('click', () => {
    S.sound = !S.sound; save();
    $('#soundBtn').innerHTML = I(S.sound ? 'soundOn' : 'soundOff'); $('#soundBtn').setAttribute('aria-pressed', S.sound);
    if (S.sound) { tone(NOTES[0], .2); setTimeout(() => tone(NOTES[2], .2), 110); setTimeout(() => tone(NOTES[4], .3), 220); }
  });
  $('#tabs').addEventListener('click', e => {
    if (e.target.closest('#sBtn')) { $('#searchBox').hidden = false; $('#q').focus(); return; }
    const t = e.target.closest('[data-tab]'); if (!t) return;
    S.tab = t.dataset.tab; query = ''; $('#q').value = ''; $('#searchBox').hidden = true; save(); renderSide();
  });
  $('#tabs').addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const ks = D.CATS.map(c => c[0]), i = ks.indexOf(S.tab);
    S.tab = ks[(i + d + ks.length) % ks.length]; save(); renderSide(); $(`#tabs [data-tab=${S.tab}]`).focus();
  });
  $('#q').addEventListener('input', e => { query = e.target.value; renderSide(); $('#q').focus(); });
  $('#qClose').addEventListener('click', () => { query = ''; $('#q').value = ''; $('#searchBox').hidden = true; renderSide(); });
  $('#plist').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const id = b.dataset.id, n = S.plants[id] || 0;
    if (b.dataset.act === 'ai') { aiLookup(query.trim()); return; }
    if (b.dataset.act === 'aicopy') { copy(`日本の家庭で「${query.trim()}」を育てたいです。${Z().name}（${S.pref ? PF[S.pref].name : ''}）で育てられるか、植え付けや収穫の時期、育て方のコツを教えてください。`, '質問をコピーしました。Claudeに貼り付けてください'); return; }
    if (b.dataset.act === 'add') setCount(id, n + 1);
    else if (b.dataset.act === 'sub') setCount(id, n - 1);
    else if (b.dataset.act === 'exp') { openId = openId === id ? null : id; renderList(); const nb = $(`#plist [data-act=exp][data-id=${id}]`); if (nb) nb.focus(); }
  });
  $('#plist').addEventListener('change', e => {
    if (e.target.dataset.act !== 'nur') return;
    const id = e.target.dataset.id; if (e.target.checked) S.nursery[id] = 1; else delete S.nursery[id];
    save(); renderList(); renderPlan();
  });
  const hl = id => { const tl = $('#tl'); if (!tl) return; tl.classList.toggle('hl', !!id && !!S.plants[id]); tl.querySelectorAll('.bar').forEach(b => b.classList.toggle('hl', b.dataset.p === id)); };
  $('#plist').addEventListener('mouseover', e => { const r = e.target.closest('.prow'); hl(r ? r.dataset.id : null); });
  $('#plist').addEventListener('mouseleave', () => hl(null));
  $('#toPlan').addEventListener('click', () => go('plan'));
  $('#mBack').addEventListener('click', () => go('plants'));

  // プラン
  $('#presets').addEventListener('click', e => {
    const b = e.target.closest('[data-preset]'); if (!b) return;
    const pr = D.PRESETS[+b.dataset.preset], before = { ...S.plants };
    const skip = pr.plants.filter(id => !canGrow(PL[id]));
    pr.plants.forEach(id => { if (!S.plants[id] && canGrow(PL[id])) S.plants[id] = 1; });
    save(); renderSide(); renderPlan(); renderMbar(); tone(NOTES[4], .3);
    toast(`「${pr.name}」を追加しました${skip.length ? `（${skip.map(id => sn(PL[id])).join('・')}はこの地域では育てにくいので除きました）` : ''}`, '元に戻す', () => { S.plants = before; save(); renderSide(); renderPlan(); renderMbar(); });
  });
  $('#goGuides').addEventListener('click', () => { if (!total()) { toast('先に植物を選んでください'); return; } $('#guidesSec').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' }); });
  $('#goAsk').addEventListener('click', () => { if (!total()) { toast('先に植物を選んでください'); return; } $('#askSec').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' }); });
  $('#next').addEventListener('click', e => {
    if (e.target.closest('#icsOne')) { const nx = nextTask(tasks()); if (nx) saveIcs([nx], `garden-${ymd(nx.date)}.ics`); }
    const d = e.target.closest('#doneOne');
    if (d) { const k = d.dataset.key; S.done[k] = 1; save(); renderNext(); renderTasks(); toast('済みにしました', '元に戻す', () => { delete S.done[k]; save(); renderNext(); renderTasks(); }); }
  });
  $('#playBtn').addEventListener('click', () => { if (playing) stopPlay(); else startPlay(); });
  let drag = false;
  $('#tl').addEventListener('pointerdown', e => {
    const t = e.target.closest('#tlt'); if (!t) return;
    drag = true; stopPlay(); setDay(dayFromX(e));
    try { t.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ }
  });
  $('#tl').addEventListener('pointermove', e => { if (drag && e.buttons) setDay(dayFromX(e)); });
  const endDrag = () => { drag = false; };
  $('#tl').addEventListener('pointerup', endDrag); $('#tl').addEventListener('pointercancel', endDrag);
  $('#tl').addEventListener('keydown', e => {
    if (!e.target.closest('#shd')) return;
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7 }[e.key];
    if (d) { e.preventDefault(); stopPlay(); setDay(cur + d); }
    if (e.key === 'Home') { e.preventDefault(); setDay(0); }
    if (e.key === 'End') { e.preventDefault(); setDay(DAYS - 1); }
  });
  $('#fillBtn').addEventListener('click', fillBed);
  $('#tasks').addEventListener('change', e => { const k = e.target.dataset.key; if (!k) return; if (e.target.checked) S.done[k] = 1; else delete S.done[k]; save(); renderTasks(); renderNext(); });
  $('#moreTasks').addEventListener('click', () => { showAll = !showAll; renderTasks(); });
  $('#icsAll').addEventListener('click', () => { const ts = tasks().filter(t => t.date >= TODAY && !S.done[t.key]); if (!ts.length) { toast('これからの予定はありません'); return; } saveIcs(ts, `garden-plan-${YEAR}.ics`); });
  $('#openGuide').addEventListener('click', () => go('guide'));
  $('#openShop').addEventListener('click', openShop);
  $('#copyPlan').addEventListener('click', () => copy(planText(), 'プランをコピーしました'));
  $('#copyOpen').addEventListener('click', () => { copy(askText('このプランについて相談させてください。'), 'プランをコピーしました。Claudeに貼り付けてください'); });
  $('#prompts').addEventListener('click', e => {
    const b = e.target.closest('[data-pq]'); if (!b) return;
    const [, q] = PROMPTS[+b.dataset.pq];
    if (SAMPLE) { $('#askQ').value = q; ask(q); } else copy(askText(q), '質問をコピーしました。Claudeに貼り付けてください');
  });
  $('#askGo').addEventListener('click', () => ask($('#askQ').value));
  $('#askQ').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ask($('#askQ').value); });

  // ガイド
  $('#gBack').addEventListener('click', () => go('plan'));
  $('#gCopy').addEventListener('click', () => copy(guideText(), 'ガイドをコピーしました'));
  $('#gSave').addEventListener('click', saveLib);

  // シート
  $('#sheetX').addEventListener('click', closeSheet);
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (!$('#searchBox').hidden) $('#qClose').click(); } });
}

const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
