/* 「우리 집에 놓아 보기」 거실 베란다 창밖 풍경.
   화성시(북위 37.20, 동경 126.83)의 해 높이를 셈해 새벽·일출·아침·낮·일몰·저녁·밤 하늘을 그리고, 산과 나무는 달에 맞춰 사철로 바뀐다.
   사진을 받아 오지 않고 그림으로만 그리므로 날씨(비·구름)는 따르지 않는다.
   MOKGAGU_OUTSIDE.at(때, 계절) → {label, alt, key, …} · draw(canvas, 상태) */
window.MOKGAGU_OUTSIDE = (function () {
  const LAT = 37.20, LON = 126.83, RAD = Math.PI / 180, DAY = 864e5, KST = 9 * 36e5;
  /* 해의 높이와 방위(도). 방위는 북 0, 동 90, 남 180 */
  function sun(ms) {
    const n = ms / DAY + 2440587.5 - 2451545, g = (357.529 + .98560028 * n) * RAD, l = (280.459 + .98564736 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
    const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), H = (280.46062 + 360.98564737 * n + LON) * RAD - ra, f = LAT * RAD;
    const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
    return { alt: alt / RAD, az: (az / RAD + 360) % 360, am: Math.sin(H) < 0 };
  }
  const SEASON = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }, MID = { spring: [3, 14], summer: [6, 20], autumn: [9, 30], winter: [0, 15] };
  const seasonOf = m => m < 2 || m > 10 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
  const AIM = { rise: [1.5, true], morning: [17, true], set: [1.5, false] };
  /* t: ''(지금) · rise · morning · noon · set · night,  s: ''(지금) · spring … */
  function at(t, s, now) {
    now = now || Date.now(); let k = new Date(now + KST), y = k.getUTCFullYear(), m = k.getUTCMonth(), d = k.getUTCDate();
    if (s && s !== seasonOf(m)) { m = MID[s][0]; d = MID[s][1]; } s = s || seasonOf(m);
    const day0 = Date.UTC(y, m, d) - KST; let ms = day0 + (now + KST) % DAY;
    if (t === 'noon') ms = day0 + 12.5 * 36e5; else if (t === 'night') ms = day0 + 22 * 36e5;
    else if (AIM[t]) { let best = 1e9; for (let i = 0; i < 1440; i += 4) { const q = sun(day0 + i * 6e4), e = Math.abs(q.alt - AIM[t][0]); if (q.am === AIM[t][1] && e < best) { best = e; ms = day0 + i * 6e4; } } }
    const q = sun(ms), a = q.alt, name = a > 24 ? '낮' : a > 7 ? (q.am ? '아침' : '늦은 오후') : a > -1.5 ? (q.am ? '일출' : '일몰') : a > -12 ? (q.am ? '새벽' : '저녁') : '밤';
    const moon = ((ms / DAY + 2440587.5 - 2451550.1) / 29.530588853 % 1 + 1) % 1;
    return { alt: a, az: q.az, am: q.am, season: s, moon, label: SEASON[s] + ' ' + name, key: [Math.round(a), Math.round(q.az / 2), s, Math.round(moon * 28)].join() };
  }

  /* ───── 빛깔 ───── */
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = (c, o) => 'rgba(' + c.map(v => Math.round(Math.max(0, Math.min(255, v)))) + ',' + (o === undefined ? 1 : o) + ')';
  /* 해 높이마다 하늘 위·가운데·지평선 빛과 땅의 밝기 */
  const SKY = [[-18, '#0a1120', '#111b30', '#1d2a42', .23], [-9, '#17233f', '#33405f', '#665c74', .28], [-3, '#3b4d76', '#9d8597', '#e39a76', .42], [1.5, '#6580a8', '#e2ad93', '#f8ab62', .66], [8, '#93b5cf', '#dcdcd0', '#f8dfb4', .88], [22, '#a5c7e0', '#d0e1ea', '#f1f0e5', 1], [80, '#93bfdf', '#c5ddeb', '#edf1eb', 1]].map(r => [r[0], hex(r[1]), hex(r[2]), hex(r[3]), r[4]]);
  function light(a) { let i = 0; while (i < SKY.length - 2 && a > SKY[i + 1][0]) i++; const p = SKY[i], q = SKY[i + 1], k = Math.max(0, Math.min(1, (a - p[0]) / (q[0] - p[0]))); return { top: mix(p[1], q[1], k), mid: mix(p[2], q[2], k), low: mix(p[3], q[3], k), amb: p[4] + (q[4] - p[4]) * k }; }
  const LAND = {
    spring: { hill: ['#aebfa6', '#93ad7f', '#7fa065'], tree: ['#f0c9cf', '#e9b3bd', '#a9c07c', '#8fb06a'], ground: '#9db77c' },
    summer: { hill: ['#9db8a6', '#6d9670', '#48784a'], tree: ['#3f6e3d', '#55864a', '#2f5a35', '#6d9a55'], ground: '#5f8a4c' },
    autumn: { hill: ['#c0b29a', '#b48a58', '#a5653a'], tree: ['#c9612f', '#dba03c', '#a94428', '#8d7a3c'], ground: '#b99a5c' },
    winter: { hill: ['#cdd1d2', '#b3b1aa', '#96907f'], tree: ['#6e6457', '#7d7364'], ground: '#e4e5e2' }
  };
  const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  function branch(x, u, v, len, a, w, r) { const p = u + Math.cos(a) * len, q = v + Math.sin(a) * len; x.lineWidth = w; x.beginPath(); x.moveTo(u, v); x.lineTo(p, q); x.stroke(); if (w > .7) for (let i = 0; i < 3; i++) branch(x, p, q, len * (.6 + r() * .2), a + (i - 1) * .5 + (r() - .5) * .35, w * .6, r); }

  function draw(c, st) {
    const x = c.getContext('2d'), W = c.width, H = c.height, L = light(st.alt), land = LAND[st.season], night = Math.max(0, Math.min(1, (2 - st.alt) / 7)), r = rnd(47);
    const seen = (col, haze) => mix(mix(hex(col), [58, 78, 122], (1 - L.amb) * .55).map(v => v * L.amb), L.low, haze);   /* 어두울수록 푸르게, 멀수록 하늘빛으로 */
    const sky = x.createLinearGradient(0, 0, 0, H * .62); sky.addColorStop(0, css(L.top)); sky.addColorStop(.55, css(L.mid)); sky.addColorStop(1, css(L.low)); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    if (st.alt < -7) { for (let i = 0; i < 150; i++) { x.fillStyle = 'rgba(255,250,235,' + (.2 + r() * .7) * Math.min(1, (-7 - st.alt) / 6) + ')'; const z = .6 + r() * 1.5; x.beginPath(); x.arc(r() * W, r() * H * .42, z, 0, 7); x.fill(); }
      const f = (1 - Math.cos(st.moon * 2 * Math.PI)) / 2, R = H * .032, u = W * .66, v = H * .15; if (f > .04) { const g = x.createRadialGradient(u, v, R, u, v, R * 5); g.addColorStop(0, 'rgba(240,236,214,' + .28 * f + ')'); g.addColorStop(1, 'rgba(240,236,214,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H * .5);
        x.save(); x.translate(u, v); if (st.moon > .5) x.scale(-1, 1); x.fillStyle = '#f3eeda'; x.beginPath(); x.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, R * Math.abs(1 - 2 * f), R, 0, Math.PI / 2, -Math.PI / 2, f < .5); x.fill(); x.restore(); } }
    /* 해: 창이 남향이라 왼쪽(동)에서 떠 오른쪽(서)으로 진다. 커튼에 가리지 않게 조금 안쪽으로 당긴다 */
    if (st.alt > -4 && st.alt < 26) {
      const u = W * Math.max(.24, Math.min(.76, (st.az - 90) / 180)), v = H * (.4 - st.alt * .0165), warm = Math.max(0, 1 - Math.abs(st.alt - 1) / 12), g = x.createRadialGradient(u, v, 0, u, v, H * .55); g.addColorStop(0, 'rgba(255,' + Math.round(225 - 55 * warm) + ',' + Math.round(180 - 90 * warm) + ',' + (.35 + .5 * warm) + ')'); g.addColorStop(1, 'rgba(255,190,130,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = css(mix([255, 250, 232], [255, 176, 96], warm)); x.beginPath(); x.arc(u, v, H * .036, 0, 7); x.fill();
    }
    /* 옅은 구름 띠 */
    for (let i = 0; i < 7; i++) { const u = r() * W, v = H * (.1 + r() * .28), w = W * (.1 + r() * .16); x.save(); x.translate(u, v); x.scale(1, .07); const g = x.createRadialGradient(0, 0, 0, 0, 0, w), col = mix(L.low, [255, 255, 255], .5 * L.amb); g.addColorStop(0, css(col, .5 - night * .32)); g.addColorStop(1, css(col, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, w, 0, 7); x.fill(); x.restore(); }
    /* 나지막한 산 두 겹, 아파트, 가까운 언덕 */
    const ridge = (y, a, col, haze, seed) => { const p = seed * 2.3, f = t => H * (y - a * (Math.sin(t * 5 + p) * .55 + Math.sin(t * 12 + p * 2) * .28 + Math.sin(t * 31 + p) * .08)); x.fillStyle = css(seen(col, haze)); x.beginPath(); x.moveTo(0, H); for (let k = 0; k <= 220; k++) x.lineTo(W * k / 220, f(k / 220)); x.lineTo(W, H); x.fill(); };
    ridge(.47, .06, land.hill[0], .62, 1); ridge(.54, .045, land.hill[1], .38, 2.2);
    for (let u = W * .02; u < W;) {
      const w = W * (.028 + r() * .02), h = H * (.1 + r() * .09), v = H * .62 - h; if (r() < .3) { u += w * (1 + r() * 2); continue; }
      x.fillStyle = css(seen('#e2ded4', .3)); x.fillRect(u, v, w, h + H * .06); x.fillStyle = css(seen('#b9b4a8', .3)); x.fillRect(u + w * .8, v, w * .2, h + H * .06);
      const cols = 4, rows = Math.round(h / (H * .0125)); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const on = r() < .5; x.fillStyle = night > .25 && on ? 'rgba(255,' + (205 + Math.round(r() * 35)) + ',140,' + (.35 + night * .6) + ')' : css(seen('#8d9aa3', .25), .8); x.fillRect(u + w * (.08 + i * .175), v + H * .008 + j * H * .0125, w * .11, H * .0062); }
      u += w * (1.15 + r() * .5);
    }
    ridge(.655, .02, land.hill[2], .14, 3.7);
    /* 창 앞 뜰의 나무. 겨울에는 잎 진 가지와 눈 */
    const gr = x.createLinearGradient(0, H * .7, 0, H); gr.addColorStop(0, css(seen(land.ground, .12))); gr.addColorStop(1, css(seen(land.ground, 0))); x.fillStyle = gr; x.fillRect(0, H * .74, W, H * .26);
    if (st.season === 'winter') {
      x.fillStyle = css(seen('#eef0ef', .1), .75); for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(r() * W, H * (.655 + r() * .09), W * (.01 + r() * .03), H * .006, 0, 0, 7); x.fill(); }
      x.lineCap = 'round'; for (let i = 0; i < 17; i++) { x.strokeStyle = css(seen(land.tree[i % 2], .06)); branch(x, W * (i + r() * .8) / 17, H * (.9 + r() * .1), H * (.075 + r() * .03), -Math.PI / 2 + (r() - .5) * .2, 7, r); }
    } else for (let i = 0; i < 26; i++) {
      const u = W * (i + r()) / 26, v = H * (.75 + r() * .13), R = H * (.045 + r() * .035), col = land.tree[r() * land.tree.length | 0]; x.fillStyle = css(seen('#6b5a48', .05)); x.fillRect(u - 3, v, 6, H - v);
      for (let j = 0; j < 46; j++) { const a = r() * 6.3, q = Math.sqrt(r()) * R, up = Math.sin(a) * q; x.fillStyle = css(mix(seen(col, .04), up < 0 ? L.low : [20, 26, 30], up < 0 ? .16 * r() : .22 * r()), .75); x.beginPath(); x.ellipse(u + Math.cos(a) * q * 1.15, v + up, R * (.16 + r() * .2), R * (.12 + r() * .16), 0, 0, 7); x.fill(); }
    }
    /* 베란다 난간 */
    x.fillStyle = css(seen('#74716a', 0)); x.fillRect(0, H * .59, W, H * .012); x.fillRect(0, H * .985, W, H * .015); for (let u = 0; u < W; u += W / 46) x.fillRect(u, H * .59, W * .0022, H * .41);
  }
  return { at, draw, sun };
})();
