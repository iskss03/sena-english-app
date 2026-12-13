/* 植物画（ボタニカルアート風）をSVGで描く。シード付き乱数で毎回同じ絵になります。 */
(function () {
  const INK = '#3b3a2c';
  const f = n => Math.round(n * 10) / 10;

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // 共有のグラデーション（ページに一度だけ置く）
  function defs() {
    const lg = (id, a, b, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 || 0}" y2="${y2 == null ? 1 : y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      lg('gpRed', '#e2503a', '#a82a1b') + lg('gpBlue', '#5a72c0', '#2f4290') + lg('gpPurple', '#bf6c96', '#7a2f5c') +
      lg('gpViolet', '#8d90dc', '#5459ad') + lg('gpYellow', '#f6dc6a', '#e0a92a') + lg('gpPink', '#f3bcd0', '#d67e9f') +
      lg('gpLeaf', '#93a97a', '#5e7849', 1, 0) + lg('gpLeafD', '#7a9262', '#4d6a3d', 1, 0) + lg('gpWheat', '#e2cf98', '#b89a5a') +
      lg('gpLav', '#a493d4', '#6c5aa6') + lg('gpOrange', '#f4b35a', '#d9762a') +
      '<pattern id="gpDots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.15" style="fill:var(--dot,#3d7050)"/></pattern>' +
      '</defs></svg>';
  }

  /* ---- 部品 ---- */
  function leaf(x, y, ang, L, W, r, kind) {
    let d;
    if (kind === 'lobed') {
      const pts = [], n = 9;
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1), w = W * Math.sin(Math.PI * t) * (i % 2 ? 1 : 0.4);
        pts.push([L * t, w]);
      }
      d = 'M0 0' + pts.map(p => ` L${f(p[0])} ${f(-p[1])}`).join('') + ` L${f(L)} 0` + pts.slice().reverse().map(p => ` L${f(p[0])} ${f(p[1] * 0.9)}`).join('') + 'Z';
    } else {
      d = `M0 0C${f(L * .25)} ${f(-W)} ${f(L * .7)} ${f(-W * .8)} ${f(L)} 0C${f(L * .7)} ${f(W * .8)} ${f(L * .25)} ${f(W)} 0 0Z`;
    }
    const lower = kind === 'lobed' ? '' : `<path d="M0 0C${f(L * .25)} ${f(W)} ${f(L * .7)} ${f(W * .8)} ${f(L)} 0Q${f(L / 2)} ${f(W * .08)} 0 0Z" fill="#4f6a3e" opacity=".45"/>`;
    let veins = '';
    if (kind !== 'grass') {
      const n = Math.max(2, Math.round(L / 9));
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1) * .9;
        const s = (i % 2 ? -1 : 1);
        veins += `M${f(L * t)} 0l${f(L * .1)} ${f(s * W * .55)}`;
      }
    }
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="${d}" fill="url(#gpLeaf)" stroke="${INK}" stroke-width=".55"/>${lower}<path d="M0 0Q${f(L / 2)} ${f(W * .12)} ${f(L * .96)} 0${veins ? veins : ''}" fill="none" stroke="${INK}" stroke-width=".35" opacity=".7"/></g>`;
  }

  function stemPath(x0, y0, x1, y1, bend) {
    const cx = (x0 + x1) / 2 + bend, cy = (y0 + y1) / 2;
    return { d: `M${f(x0)} ${f(y0)}Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}`, at: t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1] };
  }

  function rot(svg, x, y, a, sy) { return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})${sy ? ` scale(1 ${sy})` : ''}">${svg}</g>`; }

  function poppy(s, r) {
    const petal = `M0 0C${f(-s * .78)} ${f(-s * .12)} ${f(-s * .9)} ${f(-s * .95)} ${f(-s * .12)} ${f(-s * 1.02)}C${f(s * .25)} ${f(-s * 1.1)} ${f(s * .88)} ${f(-s * .9)} ${f(s * .7)} ${f(-s * .18)}C${f(s * .5)} 0 ${f(s * .2)} ${f(s * .05)} 0 0Z`;
    const wr = `M0 ${f(-s * .15)}Q${f(-s * .25)} ${f(-s * .5)} ${f(-s * .35)} ${f(-s * .85)}M0 ${f(-s * .15)}Q${f(s * .05)} ${f(-s * .55)} ${f(s * .05)} ${f(-s * .9)}M0 ${f(-s * .15)}Q${f(s * .3)} ${f(-s * .5)} ${f(s * .45)} ${f(-s * .75)}`;
    let g = '';
    [-130, -55, 30, 110, 175].forEach((a, i) => {
      g += rot(`<path d="${petal}" fill="url(#gpRed)" stroke="#6e1a10" stroke-width=".55"/><path d="${wr}" fill="none" stroke="#8a2214" stroke-width=".35" opacity=".65"/>`, 0, 0, a + (r() - .5) * 18);
    });
    let st = '';
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; st += `<circle cx="${f(Math.cos(a) * s * .3)}" cy="${f(Math.sin(a) * s * .3)}" r="${f(s * .05)}" fill="#26241f"/>`; }
    g += st + `<circle r="${f(s * .22)}" fill="#4a4a33" stroke="#1f1e18" stroke-width=".5"/>`;
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g += `<path d="M0 0L${f(Math.cos(a) * s * .2)} ${f(Math.sin(a) * s * .2)}" stroke="#bdb88a" stroke-width=".5"/>`; }
    return g;
  }

  function poppyBud(s) {
    return `<path d="M0 0C${f(-s * .35)} ${f(s * .1)} ${f(-s * .38)} ${f(s * .75)} 0 ${f(s * .9)}C${f(s * .38)} ${f(s * .75)} ${f(s * .35)} ${f(s * .1)} 0 0Z" fill="#8aa06c" stroke="${INK}" stroke-width=".5"/><path d="M0 ${f(s * .05)}L0 ${f(s * .85)}M${f(-s * .15)} ${f(s * .3)}l-2 -1M${f(s * .15)} ${f(s * .45)}l2 -1" stroke="${INK}" stroke-width=".35" fill="none"/>`;
  }

  function cornflower(s, r) {
    let g = `<path d="M${f(-s * .32)} ${f(s * .05)}C${f(-s * .32)} ${f(s * .6)} ${f(s * .32)} ${f(s * .6)} ${f(s * .32)} ${f(s * .05)}Z" fill="#8f9a6c" stroke="${INK}" stroke-width=".5"/>`;
    for (let i = 0; i < 4; i++) g += `<path d="M${f(-s * .26 + i * s * .17)} ${f(s * .2)}q${f(s * .06)} ${f(s * .08)} ${f(s * .12)} 0" fill="none" stroke="${INK}" stroke-width=".35"/>`;
    const fl = `M0 0L${f(-s * .15)} ${f(-s * .78)}L${f(-s * .22)} ${f(-s * .96)}L${f(-s * .1)} ${f(-s * .88)}L0 ${f(-s * 1.02)}L${f(s * .1)} ${f(-s * .88)}L${f(s * .22)} ${f(-s * .96)}L${f(s * .15)} ${f(-s * .78)}Z`;
    let head = '';
    for (let i = 0; i < 9; i++) head += rot(`<path d="${fl}" fill="url(#gpBlue)" stroke="#1d2960" stroke-width=".45"/>`, 0, 0, -150 + i * 37 + (r() - .5) * 10);
    for (let i = 0; i < 6; i++) head += rot(`<path d="${fl}" fill="#5b3f8c" stroke="#2c1d4d" stroke-width=".35" transform="scale(.42)"/>`, 0, 0, -120 + i * 48);
    return g + `<g transform="scale(1 .72)">${head}</g>`;
  }

  function daisy(s, r, center) {
    let g = '';
    const n = 17;
    const pet = `M0 0C${f(-s * .13)} ${f(-s * .3)} ${f(-s * .11)} ${f(-s * .95)} 0 ${f(-s)}C${f(s * .11)} ${f(-s * .95)} ${f(s * .13)} ${f(-s * .3)} 0 0Z`;
    for (let i = 0; i < n; i++) g += rot(`<path d="${pet}" fill="#fbfaf3" stroke="#8d8b7a" stroke-width=".45"/><path d="M0 ${f(-s * .3)}L0 ${f(-s * .85)}" stroke="#c9c6b4" stroke-width=".35"/>`, 0, 0, i * 360 / n + (r() - .5) * 8);
    g += `<circle r="${f(s * .3)}" fill="${center || '#e3b23c'}" stroke="#9a7316" stroke-width=".5"/>`;
    for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = r() * s * .22; g += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(s * .035)}" fill="#a77b18"/>`; }
    return g;
  }

  function foxglove(h, r, len) {
    let g = '';
    for (let i = 0; i < 9; i++) {
      const t = .12 + i * .095, s = len * (.12 - i * .0075);
      const y = -h * t, x = (r() - .5) * 2;
      if (i > 6) { g += `<ellipse cx="${f(x + 2)}" cy="${f(y)}" rx="${f(s * .35)}" ry="${f(s * .55)}" fill="#9c6c86" stroke="${INK}" stroke-width=".4"/>`; continue; }
      const bell = `<path d="M0 0C${f(s * .2)} ${f(-s * .35)} ${f(s * .8)} ${f(-s * .45)} ${f(s * 1.1)} ${f(-s * .5)}C${f(s * 1.28)} ${f(-s * .3)} ${f(s * 1.28)} ${f(s * .2)} ${f(s * 1.1)} ${f(s * .3)}C${f(s * .8)} ${f(s * .28)} ${f(s * .2)} ${f(s * .22)} 0 0Z" fill="url(#gpPurple)" stroke="#4a1c36" stroke-width=".45"/><ellipse cx="${f(s * 1.16)}" cy="${f(-s * .1)}" rx="${f(s * .1)}" ry="${f(s * .36)}" fill="#efd3df" stroke="#4a1c36" stroke-width=".35"/><circle cx="${f(s * 1.15)}" cy="${f(-s * .2)}" r="${f(s * .04)}" fill="#5a1e3e"/><circle cx="${f(s * 1.17)}" cy="${f(0)}" r="${f(s * .04)}" fill="#5a1e3e"/>`;
      g += rot(bell, x, y, 55 + (r() - .5) * 20 + (i % 2 ? 8 : -6));
    }
    return g;
  }

  function kikyo(s, r, sy) {
    let d = '';
    const pt = (a, rad) => [Math.cos(a * Math.PI / 180) * rad, Math.sin(a * Math.PI / 180) * rad];
    for (let k = 0; k < 5; k++) {
      const a = -90 + k * 72;
      const v0 = pt(a - 36, s * .5), c1 = pt(a - 16, s * .88), tip = pt(a, s), c2 = pt(a + 16, s * .88), v1 = pt(a + 36, s * .5);
      d += (k === 0 ? `M${f(v0[0])} ${f(v0[1])}` : '') + `Q${f(c1[0])} ${f(c1[1])} ${f(tip[0])} ${f(tip[1])}Q${f(c2[0])} ${f(c2[1])} ${f(v1[0])} ${f(v1[1])}`;
    }
    let veins = '';
    for (let k = 0; k < 5; k++) { const tip = pt(-90 + k * 72, s * .92); veins += `M0 0L${f(tip[0])} ${f(tip[1])}`; }
    return `<g transform="scale(1 ${sy || .82})"><path d="${d}Z" fill="url(#gpViolet)" stroke="#333777" stroke-width=".5"/><path d="${veins}" stroke="#3a3e8c" stroke-width=".4" opacity=".7"/><circle r="${f(s * .14)}" fill="#efeaf8" stroke="#5a5ea8" stroke-width=".4"/></g>`;
  }

  function balloon(s) {
    return `<path d="M0 0C${f(-s * .4)} ${f(-s * .1)} ${f(-s * .45)} ${f(-s * .8)} 0 ${f(-s)}C${f(s * .45)} ${f(-s * .8)} ${f(s * .4)} ${f(-s * .1)} 0 0Z" fill="#9a9ee0" stroke="#3b3f86" stroke-width=".45"/><path d="M0 0L0 ${f(-s)}M${f(-s * .22)} ${f(-s * .15)}Q${f(-s * .3)} ${f(-s * .6)} 0 ${f(-s)}M${f(s * .22)} ${f(-s * .15)}Q${f(s * .3)} ${f(-s * .6)} 0 ${f(-s)}" fill="none" stroke="#3b3f86" stroke-width=".35"/>`;
  }

  function umbel(s, r) {
    let g = '';
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = (t - .5) * s * 2, y = -s * .55 + Math.abs(t - .5) * s * .25 + (r() - .5) * 2;
      g += `<path d="M0 0L${f(x)} ${f(y)}" stroke="#6e7e57" stroke-width=".45"/>`;
      for (let j = 0; j < 6; j++) g += `<circle cx="${f(x + (r() - .5) * s * .32)}" cy="${f(y - r() * s * .2)}" r="${f(s * .075)}" fill="#f6f4ec" stroke="#8b8a7a" stroke-width=".35"/>`;
    }
    return g;
  }

  function daffodil(s, r) {
    const pet = `M0 0C${f(-s * .3)} ${f(-s * .3)} ${f(-s * .22)} ${f(-s * .82)} 0 ${f(-s)}C${f(s * .22)} ${f(-s * .82)} ${f(s * .3)} ${f(-s * .3)} 0 0Z`;
    let g = '';
    for (let i = 0; i < 6; i++) g += rot(`<path d="${pet}" fill="url(#gpYellow)" stroke="#9c7c14" stroke-width=".45"/><path d="M0 ${f(-s * .2)}L0 ${f(-s * .85)}" stroke="#c49a25" stroke-width=".35"/>`, 0, 0, i * 60 + 15);
    let ruf = '';
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, rr = s * (i % 2 ? .36 : .31); ruf += (i ? 'L' : 'M') + f(Math.cos(a) * rr) + ' ' + f(Math.sin(a) * rr); }
    return `<g transform="scale(.82 1)">${g}<path d="${ruf}Z" fill="#eaa02a" stroke="#8f5e10" stroke-width=".5"/><circle r="${f(s * .18)}" fill="#d07f16" stroke="#8f5e10" stroke-width=".4"/></g>`;
  }

  function nadeshiko(s, r) {
    let g = '';
    for (let k = 0; k < 5; k++) {
      let fr = '';
      for (let i = 0; i <= 10; i++) { const x = -s * .34 + i * s * .068, y = -s * (i % 2 ? .78 : 1.0) + Math.abs(i - 5) * s * .045; fr += `L${f(x)} ${f(y)}`; }
      g += rot(`<path d="M0 0L${f(-s * .2)} ${f(-s * .6)}${fr}L${f(s * .2)} ${f(-s * .6)}Z" fill="url(#gpPink)" stroke="#a04d6c" stroke-width=".45"/><path d="M0 ${f(-s * .1)}L0 ${f(-s * .5)}" stroke="#a04d6c" stroke-width=".4"/>`, 0, 0, k * 72 + (r() - .5) * 8);
    }
    return `<g transform="scale(1 .85)">${g}<circle r="${f(s * .12)}" fill="#b2456c"/></g>`;
  }

  function rudbeckia(s, r) {
    const pet = `M0 0C${f(-s * .16)} ${f(-s * .25)} ${f(-s * .14)} ${f(-s * .95)} 0 ${f(-s)}C${f(s * .14)} ${f(-s * .95)} ${f(s * .16)} ${f(-s * .25)} 0 0Z`;
    let g = '';
    for (let i = 0; i < 13; i++) g += rot(`<path d="${pet}" fill="url(#gpOrange)" stroke="#9a6010" stroke-width=".45"/>`, 0, 0, i * 360 / 13);
    return `<g transform="scale(1 .62)">${g}</g><ellipse cy="${f(-s * .08)}" rx="${f(s * .28)}" ry="${f(s * .26)}" fill="#4a2f1d" stroke="#21140b" stroke-width=".5"/><path d="M${f(-s * .15)} ${f(-s * .15)}h.01M0 ${f(-s * .2)}h.01M${f(s * .14)} ${f(-s * .1)}h.01" stroke="#a07a5a" stroke-width="1.4" stroke-linecap="round"/>`;
  }

  function lavender(h, r) {
    let g = '';
    for (let i = 0; i < 12; i++) {
      const y = -h * (.62 + i * .03), x = (r() - .5) * 2.5;
      g += `<ellipse cx="${f(x - 1.5)}" cy="${f(y)}" rx="1.6" ry="2.4" fill="url(#gpLav)" stroke="#4e3f7a" stroke-width=".3"/><ellipse cx="${f(x + 1.5)}" cy="${f(y - 1)}" rx="1.6" ry="2.4" fill="url(#gpLav)" stroke="#4e3f7a" stroke-width=".3"/>`;
    }
    return g;
  }

  function wheat(h, r) {
    let g = '';
    for (let i = 0; i < 9; i++) {
      const y = -h * (.72 + i * .028), side = i % 2 ? 1 : -1;
      g += rot(`<ellipse cx="2.2" cy="0" rx="2.6" ry="1.3" fill="url(#gpWheat)" stroke="#8a7542" stroke-width=".3"/><path d="M4.5 0l6 -2" stroke="#9c8650" stroke-width=".3"/>`, 0, y, side > 0 ? -60 : -120);
    }
    return g;
  }

  /* ---- 花束（野の花が並ぶ構図） ---- */
  const KIND = {
    poppy:     { leaf: 'lobed', hMin: .55, hMax: .8 },
    cornflower:{ leaf: 'lance', hMin: .55, hMax: .9 },
    daisy:     { leaf: 'lobed', hMin: .5, hMax: .85 },
    foxglove:  { leaf: 'lance', hMin: .85, hMax: 1, spike: true },
    kikyo:     { leaf: 'lance', hMin: .55, hMax: .8 },
    umbel:     { leaf: 'lobed', hMin: .7, hMax: .95 },
    daffodil:  { leaf: 'grass', hMin: .5, hMax: .7 },
    nadeshiko: { leaf: 'grass', hMin: .55, hMax: .85 },
    rudbeckia: { leaf: 'lance', hMin: .55, hMax: .85 },
    lavender:  { leaf: 'grass', hMin: .75, hMax: .95, spike: true },
    wheat:     { leaf: 'grass', hMin: .8, hMax: 1, spike: true },
    chamomile: { leaf: 'lobed', hMin: .4, hMax: .6 }
  };

  function bouquet(opts) {
    const w = opts.w, h = opts.h, r = rng(opts.seed || 7), kinds = opts.kinds;
    const n = kinds.length, stems = [], heads = [];
    const sz = opts.size || h * .12;
    kinds.forEach((k, i) => {
      const K = KIND[k];
      const bx = w * (.06 + .88 * (i + .5) / n) + (r() - .5) * w / n * .5;
      const H = h * (K.hMin + r() * (K.hMax - K.hMin)) - 4;
      const lean = (r() - .5) * w * .05 + (bx < w / 2 ? -1 : 1) * w * .015;
      const top = [bx + lean, h - H];
      const sp = stemPath(bx, h + 2, top[0], top[1], (r() - .5) * 10);
      let g = `<path d="${sp.d}" fill="none" stroke="#56703f" stroke-width="1.5" stroke-linecap="round"/><path d="${sp.d}" fill="none" stroke="#2f3f22" stroke-width=".45" transform="translate(.6 0)"/>`;
      // 葉
      const nl = K.leaf === 'grass' ? 2 : 2 + Math.floor(r() * 3);
      for (let j = 0; j < nl; j++) {
        const t = .12 + j * (.5 / nl) + r() * .06;
        const p = sp.at(t), side = (j % 2 ? 1 : -1) * (i % 2 ? 1 : -1);
        if (K.leaf === 'grass') {
          const L = H * (.45 + r() * .25);
          g += leaf(bx + side * 1.5, h + 1, -90 + side * (8 + r() * 14), L, L * .06, r, 'grass');
        } else {
          const L = sz * (1 + r() * .8) * (K.leaf === 'lobed' ? .9 : 1);
          g += leaf(p[0], p[1], -90 + side * (35 + r() * 30), L, L * (K.leaf === 'lobed' ? .22 : .2), r, K.leaf);
        }
      }
      stems.push(g);
      const s = sz * (.8 + r() * .45);
      let head = '';
      if (k === 'poppy') {
        head = rot(poppy(s, r), top[0], top[1], (r() - .5) * 30, .78);
        if (r() > .4) { const p = sp.at(.55); stems.push(`<path d="M${f(p[0])} ${f(p[1])}q${f(sz * .6)} ${f(-sz * .4)} ${f(sz * .8)} ${f(sz * .2)}" fill="none" stroke="#56703f" stroke-width="1.1"/>` + rot(poppyBud(sz * .55), p[0] + sz * .8, p[1] + sz * .2, -15)); }
      } else if (k === 'cornflower') head = rot(cornflower(s * .85, r), top[0], top[1], (r() - .5) * 30);
      else if (k === 'daisy') head = rot(daisy(s * .85, r), top[0], top[1], (r() - .5) * 40, .55 + r() * .3);
      else if (k === 'chamomile') { head = rot(daisy(s * .5, r), top[0], top[1], (r() - .5) * 40, .6); const p = sp.at(.75); head += rot(daisy(s * .4, r), p[0] + 6, p[1] + 2, 20, .6); }
      else if (k === 'foxglove') head = rot(foxglove(H, r, h), bx, h, (top[0] - bx) / H * 57);
      else if (k === 'kikyo') { head = rot(kikyo(s * .85, r), top[0], top[1], (r() - .5) * 40); const p = sp.at(.7); head += rot(balloon(sz * .55), p[0] + sz * .35, p[1], 30); }
      else if (k === 'umbel') head = rot(umbel(s * .9, r), top[0], top[1] + 2, (r() - .5) * 10);
      else if (k === 'daffodil') head = rot(daffodil(s * .9, r), top[0], top[1], -25 + (r() - .5) * 40);
      else if (k === 'nadeshiko') head = rot(nadeshiko(s * .75, r), top[0], top[1], (r() - .5) * 30);
      else if (k === 'rudbeckia') head = rot(rudbeckia(s * .9, r), top[0], top[1], (r() - .5) * 20);
      else if (k === 'lavender') head = rot(lavender(H, r), bx, h, (top[0] - bx) / H * 57);
      else if (k === 'wheat') head = rot(wheat(H, r), bx, h, (top[0] - bx) / H * 57);
      heads.push(head);
    });
    return `<svg class="${opts.cls || 'art'}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${stems.join('')}${heads.join('')}</svg>`;
  }

  window.GP_ART = { defs, bouquet };
})();
