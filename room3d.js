/* 우리 집에 놓아 보기 — 3D로 보기 (room.html에서 「3D로 보기」를 누를 때만 불러온다)
   · 방 크기·기물·위치·회전은 모두 room.html의 배치(window.MOKGAGU_ROOM)를 그대로 읽는다. 여기서 옮기면 평면도도 함께 바뀐다.
   · 앞면 사진이 준비된 기물(faces/faces.js: 이름·가로·높이가 같은 것)은 사진을 붙이고,
     도록에서 담아 온 기물은 도록 사진의 앞면을 펴서 붙이고(faces/q/도록.json: 앞면이 사진 어디에 있는지. tools/faces_auto/),
     나머지는 이름을 보고 반닫이·장·서안·탁자·소반 모양을 실제 치수로 빚는다.
   · 단위: 화면 안은 m, 배치는 cm. 평면도의 아래쪽이 3D의 앞(+z)이다.
   MOKGAGU_3D.open(host) · close() · sync() */
(function () {
  const T = window.THREE, INK = 0x1b1916, U = .01;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let host, cv, tags, bar, ren, scene, cam, ctl, sun, room, person, opened = false, queued = 0, tween = null, view = 'all', names = true;
  let walkIn = false, roomSig = '', walls = [], man = null, manSel = false;
  const objs = new Map(), ray = new T.Raycaster(), floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const R = () => window.MOKGAGU_ROOM;
  /* 3D에는 앞면 사진이 있는 기물과 기본 가구만 세운다(MONO 2026-12-22). 사진 없는 기물은 배치·평면도에는 그대로 있고,
     「모양으로 보기」를 누르면 치수대로 빚은 모양으로 함께 선다.
     도록에서 담아 온 기물(o.k)은 늘 세운다. 앞면 사진을 펴지 못한 것은 모양에 사진 이름표를 붙인다(basket.js) */
  let shapes = false; try { shapes = localStorage.getItem('mokgagu_room_shapes') === '1'; } catch (e) {}
  function S() {
    const s = R().state(), cur = s.items[s.sel]; s.bare = s.items.filter(o => !o.home && !o.k && !faceOf(o));
    if (!shapes) s.items = s.items.filter(o => o.home || o.k || faceOf(o));
    s.up = o => R().base(o, p => s.items.includes(p)); s.sel = cur ? s.items.indexOf(cur) : -1; return s;
  }

  /* ───── 결(텍스처) ───── */
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); return c; }
  function tex(c, repeat) {
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy());
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function grain(x, w, h, tone, seed) {   /* 가로로 흐르는 나뭇결 */
    const r = rnd(seed || 7); x.fillStyle = tone; x.fillRect(0, 0, w, h);
    for (let i = 0, n = Math.round(h / 2.2); i < n; i++) {
      const y = r() * h, a = 1 + r() * 5, l = r() < .5;
      x.strokeStyle = l ? 'rgba(255,240,215,' + (.02 + r() * .05) + ')' : 'rgba(0,0,0,' + (.04 + r() * .12) + ')'; x.lineWidth = .6 + r() * 1.6;
      x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(w * k / 8, y + Math.sin(k * .9 + i) * a); x.stroke();
    }
  }
  const woods = {};
  function wood(tone) {
    if (!woods[tone]) { const c = canvas(512, 256); grain(c.getContext('2d'), 512, 256, tone, 11); woods[tone] = new T.MeshStandardMaterial({ map: tex(c), roughness: .72 }); }
    return woods[tone];
  }
  const plain = {};
  const flat = (c, r) => plain[c + '/' + r] || (plain[c + '/' + r] = new T.MeshStandardMaterial({ color: c, roughness: r || .9 }));

  /* ───── 부재 ───── */
  function add(g, geo, mat, x, y, z) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
  function box(g, w, h, d, x, y, z, mat, line) {   /* y는 밑면 높이. 모두 cm */
    const geo = new T.BoxGeometry(w * U, h * U, d * U), m = add(g, geo, mat, x * U, (y + h / 2) * U, z * U);
    if (line) { const e = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: INK, transparent: true, opacity: .55 })); m.add(e); }
    return m;
  }
  function soft(g, w, h, d, x, y, z, mat, r) { return add(g, new T.RoundedBoxGeometry(w * U, h * U, d * U, 3, Math.min(r || 4, w / 2.1, h / 2.1, d / 2.1) * U), mat, x * U, (y + h / 2) * U, z * U); }
  function plate(g, w, h, y, z, mat) { const m = new T.Mesh(new T.PlaneGeometry(w * U, h * U), mat); m.position.set(0, (y + h / 2) * U, z * U); m.receiveShadow = true; g.add(m); return m; }
  function legs(g, w, d, h, t, fx, mat) { [-1, 1].forEach(a => [-1, 1].forEach(b => box(g, t, h, t, a * (w / 2 - t / 2 - fx * w), 0, b * (d / 2 - t / 2 - .3), mat))); }

  /* ───── 이름을 보고 모양 고르기 ───── */
  const FL = { 단: 1, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };
  function floors(n, def) { const m = /([단일이삼사오1-5])\s*층/.exec(n); return m ? FL[m[1]] : def; }
  function shapeOf(o) {
    const n = o.n;
    if (/소반|[주영족판]반$|두레반/.test(n)) return 'soban';
    if (/반닫이|반다지|돈궤|궤$|뒤주/.test(n)) return 'bandaji';
    if (/탁자장|찬장|책장/.test(n)) return 'jang';
    if (/탁자|책탁|찬탁|시렁/.test(n)) return 'takja';
    if (/서안|경상|책상|안궤|궤안/.test(n)) return 'seoan';
    if (/문갑|장$|농$|장롱|각게수리|갑게수리/.test(n)) return 'jang';
    if (/함$|상자|합$/.test(n)) return 'ham';
    return 'box';
  }
  const TONE = '#5a4c40', PX = 7;
  /* 사진이 없는 기물의 앞면: 나뭇결 위에 먹선으로 짜임만 그린다 */
  function front(kind, o, w, h, tone) {
    const c = canvas(w * PX, h * PX), x = c.getContext('2d'), W = c.width, H = c.height; grain(x, W, H, tone, 5);
    const ln = (a, b, p, q, t) => { x.lineWidth = t || 3; x.strokeStyle = 'rgba(20,16,12,.8)'; x.beginPath(); x.moveTo(a, b); x.lineTo(p, q); x.stroke(); };
    const rc = (a, b, p, q, t) => { x.lineWidth = t || 3; x.strokeStyle = 'rgba(20,16,12,.8)'; x.strokeRect(a, b, p, q); };
    const iron = (a, b, r) => { x.fillStyle = '#26221e'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    rc(2, 2, W - 4, H - 4, 5);
    if (kind === 'bandaji') {
      const m = H * .47; ln(0, m, W, m, 4); [.2, .5, .8].forEach(f => iron(W * f, m, W * .055)); x.strokeStyle = '#8b8073'; x.lineWidth = 2; [.2, .5, .8].forEach(f => { x.beginPath(); x.moveTo(W * f - W * .055, m); x.lineTo(W * f + W * .055, m); x.stroke(); });
      x.fillStyle = '#26221e'; x.beginPath(); x.moveTo(W * .43, 0); x.lineTo(W * .57, 0); x.lineTo(W * .6, H * .2); x.lineTo(W * .4, H * .2); x.fill();
    } else if (kind === 'ham') {
      ln(0, H * .3, W, H * .3, 4); iron(W / 2, H * .36, Math.min(W, H) * .13);
    } else if (kind === 'jang') {
      const n = /문갑|머릿장/.test(o.n) ? 1 : floors(o.n, h > 95 ? 2 : 1), s = H / n;
      for (let i = 0; i < n; i++) {
        const y = i * s; if (i) ln(0, y, W, y, 7);
        rc(W * .05, y + s * .06, W * .9, s * .16); ln(W / 3, y + s * .06, W / 3, y + s * .22); ln(W * 2 / 3, y + s * .06, W * 2 / 3, y + s * .22);
        rc(W * .2, y + s * .29, W * .6, s * .5); ln(W / 2, y + s * .29, W / 2, y + s * .79); rc(W * .05, y + s * .29, W * .13, s * .5); rc(W * .82, y + s * .29, W * .13, s * .5);
        iron(W / 2, y + s * .54, Math.min(W, s) * .065); rc(W * .05, y + s * .85, W * .9, s * .09);
      }
    }
    return new T.MeshStandardMaterial({ map: tex(c), roughness: .72 });
  }

  const faceMats = {};
  function faceOf(o) { return (window.MOKGAGU_FACES || []).find(f => f.n === o.n && Math.abs(f.w - o.w) < 1 && Math.abs(f.h - o.h) < 1); }
  function faceMat(f) {
    if (!faceMats[f.src]) {
      const m = faceMats[f.src] = new T.MeshStandardMaterial({ color: f.tone, roughness: .7, alphaTest: .5 });
      new T.TextureLoader().load(f.src, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); m.map = t; m.color.set(0xffffff); m.needsUpdate = true; ask(); });
    }
    return faceMats[f.src];
  }

  /* ───── 도록에서 담아 온 기물: 도록 사진에서 앞면(과 보이는 옆면)을 반듯이 펴서 붙인다 ─────
     자료 한 칸 {q:앞면 네 모서리(사진 가로세로의 만분율, 왼위부터 시계 방향), a:비치는 곳을 뺀 틀(작은 그림), t:나무 색,
       l:다리 높이, i:천판보다 몸통이 들어온 폭, c:천판 두께, s·d:옆면 네 모서리와 어느 쪽(1 오른쪽), b:트인 탁자의 층널·서랍 칸(위에서부터)} */
  const PHOTOS = 'https://jungmono.github.io/mokgagu-photos/photos/', books = {}, prints = {}, tones = {};
  function quadOf(o) {
    if (!o.k || typeof o.k !== 'string' || o.k.indexOf('/') < 0) return null; const i = o.k.indexOf('/'), c = o.k.slice(0, i);
    if (books[c] === undefined) { books[c] = null; fetch('faces/q/' + encodeURIComponent(c) + '.json?v=20261223').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { books[c] = j; sync(); }); }
    return books[c] && books[c][o.k.slice(i + 1)] || null;
  }
  const picture = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
  /* 네 모서리 q 안을 W×H로 편다 */
  function flatten(px, sw, sh, q, W, H) {
    const p = i => [q[i * 2] / 1e4 * sw, q[i * 2 + 1] / 1e4 * sh], [x0, y0] = p(0), [x1, y1] = p(1), [x2, y2] = p(2), [x3, y3] = p(3);
    const ax = x1 - x2, bx = x3 - x2, cx = x0 - x1 + x2 - x3, ay = y1 - y2, by = y3 - y2, cy = y0 - y1 + y2 - y3, D = ax * by - bx * ay || 1e-9, g = (cx * by - bx * cy) / D, k = (ax * cy - cx * ay) / D;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3, c = canvas(W, H), X = c.getContext('2d'), out = X.createImageData(c.width, c.height), t = out.data; W = c.width; H = c.height;
    for (let j = 0, n = 0; j < H; j++) for (let i = 0; i < W; i++, n += 4) {
      const u = (i + .5) / W, v = (j + .5) / H, w = g * u + k * v + 1, x = Math.max(0, Math.min(sw - 1.01, (a * u + b * v + x0) / w - .5)), y = Math.max(0, Math.min(sh - 1.01, (d * u + e * v + y0) / w - .5));
      const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, m = (yi * sw + xi) * 4, r = m + sw * 4, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, E = fx * fy;
      for (let z = 0; z < 3; z++) t[n + z] = px[m + z] * A + px[m + 4 + z] * B + px[r + z] * C + px[r + 4 + z] * E; t[n + 3] = 255;
    }
    X.putImageData(out, 0, 0); return c;
  }
  /* 다리 사이와 가장자리에 남은 밝은 바탕을 비운다. 백동 장석이 다치지 않게 다리 높이와 테두리만 본다 */
  function rinse(c, f) {
    const x = c.getContext('2d'), W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), t = im.data, n = parseInt(f.t.slice(1), 16), lum = Math.max(n >> 16, n >> 8 & 255, n & 255); if (lum > 170) return;
    const lim = Math.max(130, lum + 45), leg = H * (f.b ? f.b[f.b.length - 1][0] : 1 - (f.l || 0) * 1.05), e = Math.max(2, W * .012);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (j < leg && j > e && i > e && i < W - e) i = Math.ceil(W - e);
      const m = (j * W + i) * 4, a = Math.max(t[m], t[m + 1], t[m + 2]); if (a > lim && a - Math.min(t[m], t[m + 1], t[m + 2]) < 40) t[m + 3] = 0;
    }
    x.putImageData(im, 0, 0);
  }
  function print(k, f, o) {   /* 한 기물의 앞면·옆면 재질. 사진이 오기 전에는 나무 색 */
    if (prints[k]) return prints[k]; const P = prints[k] = { front: new T.MeshStandardMaterial({ color: f.t, roughness: .7, alphaTest: .5 }), side: f.s && new T.MeshStandardMaterial({ color: f.t, roughness: .75 }) };
    const i = k.indexOf('/');
    Promise.all([picture(PHOTOS + k.slice(0, i + 1) + encodeURIComponent(k.slice(i + 1)) + '.jpg'), picture('data:image/png;base64,' + f.a)]).then(([im, al]) => {
      const z = Math.min(1, 2200 / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * z, im.naturalHeight * z), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
      const px = x.getImageData(0, 0, c.width, c.height).data, len = (q, a, b) => Math.hypot((q[a * 2] - q[b * 2]) * c.width, (q[a * 2 + 1] - q[b * 2 + 1]) * c.height) / 1e4;
      const cut = (q, w, h) => { const s = Math.min(1100, Math.max(len(q, 0, 3), len(q, 1, 2), len(q, 0, 1) * h / w)) / h; return flatten(px, c.width, c.height, q, w * s, h * s); };
      const put = (m, cv) => { const t = tex(cv); m.map = t; m.color.set(0xffffff); m.needsUpdate = true; };
      const fr = cut(f.q, o.w, o.h), y = fr.getContext('2d'); y.globalCompositeOperation = 'destination-in'; y.imageSmoothingQuality = 'high'; const mk = canvas(al.width, al.height), my = mk.getContext('2d'); my.drawImage(al, 0, 0); const md = my.getImageData(0, 0, mk.width, mk.height); for (let n = 0; n < md.data.length; n += 4) md.data[n + 3] = md.data[n]; my.putImageData(md, 0, 0);
      const e = .5; y.drawImage(mk, e, e, mk.width - 2 * e, mk.height - 2 * e, 0, 0, fr.width, fr.height); rinse(fr, f); put(P.front, fr); if (f.s) put(P.side, cut(f.s, o.d, o.h)); ask();
    }).catch(() => {});
    return P;
  }
  /* 재질의 위에서 y0~y1(비율)만 쓰는 판. flip이면 좌우를 뒤집는다 */
  function slice(g, w, h, y, z, mat, y0, y1, flip) { const m = plate(g, w, h, y, z, mat), u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, flip ? 1 - u.getX(i) : u.getX(i), 1 - (u.getY(i) > .5 ? y0 : y1)); return m; }
  function printed(g, o, f) {
    const w = o.w, d = o.d, h = o.h, P = print(o.k, f, o), side = wood(f.t);
    if (f.b) {   /* 트인 탁자: 기둥과 층널은 빚고, 서랍이나 장이 있는 칸만 사진을 붙인다 */
      const t = Math.max(2, Math.min(3.6, w * .08)); [-1, 1].forEach(a => [-1, 1].forEach(b => box(g, t, h - 1, t, a * (w - t) / 2, 0, b * (d - t) / 2, side)));
      f.b.forEach(([a, b], i) => {
        const deep = (b - a) * h > 9; let H = deep ? (b - a) * h : 2.2; const y = i ? Math.max(0, h * (1 - b)) : h - H;
        box(g, w - (i ? t * .4 : 0), H, d - (i ? t * .4 : 0), 0, y, 0, side); if (deep) slice(g, w, H, y, d / 2 + .1, P.front, a, b).castShadow = false;
      });
      return;
    }
    const lg = (f.l || 0) * h, inw = (f.i || 0) * w, lid = (f.c || 0) * h, bw = w - 2 * inw - .6;
    box(g, bw, h - lg - lid, d - .6, 0, lg, -.3, side); if (lid) box(g, w - .4, lid, d - .4, 0, h - lid, -.2, side); if (lg) legs(g, bw, d - 1.2, lg, Math.min(5, w * .06), 0, side);
    slice(g, w, h, 0, d / 2 + .1, P.front, 0, 1).castShadow = false;
    if (f.s) [1, -1].forEach(s => { const m = slice(g, d - .6, h - lg, lg, 0, P.side, 0, 1 - (f.l || 0), s !== f.d); m.position.set(s * (bw / 2 + .1) * U, m.position.y, -.3 * U); m.rotation.y = s * Math.PI / 2; m.castShadow = false; });
  }
  /* 앞면을 펴지 못한 기물은 작은 사진 가운데의 나무 색이라도 따온다 */
  function toneOf(o) {
    const u = o.k && R().thumb(o.k); if (!u) return TONE; if (tones[u] !== undefined) return tones[u] || TONE; tones[u] = '';
    picture(u).then(i => { const c = canvas(24, 24), x = c.getContext('2d'); x.drawImage(i, i.naturalWidth * .3, i.naturalHeight * .35, i.naturalWidth * .4, i.naturalHeight * .35, 0, 0, 24, 24); const p = x.getImageData(0, 0, 24, 24).data, mid = z => { const a = []; for (let n = z; n < p.length; n += 4) a.push(p[n]); return a.sort((q, r) => q - r)[a.length >> 1]; }; const v = [mid(0), mid(1), mid(2)]; if (Math.max(...v) < 190) { tones[u] = 'rgb(' + v + ')'; sync(); } }).catch(() => {});
    return TONE;
  }

  function build(o) {
    const g = new T.Group(), w = o.w, d = o.d, h = o.h || 40, cloth = flat(0xd9d4c8), quad = !o.home && o.h && !faceOf(o) && quadOf(o), tone = o.home || quad ? TONE : toneOf(o), dark = wood(tone);
    if (o.kind === 'sofa') {
      const am = Math.min(18, w * .1), bk = Math.min(22, d * .27), n = Math.max(1, Math.round((w - 2 * am) / 65)), cw = (w - 2 * am) / n, seat = h * .5, side = flat(0xcac4b7);
      box(g, w - 4, 6, d - 6, 0, 0, 0, flat(0x4a453e)); soft(g, w, h - 6, bk, 0, 6, -d / 2 + bk / 2, side, 6);
      [-1, 1].forEach(s => soft(g, am, h * .7 - 6, d - bk * .5, s * (w / 2 - am / 2), 6, bk * .25, side, 6));
      for (let i = 0; i < n; i++) { const x = -w / 2 + am + cw * (i + .5); soft(g, cw - .6, seat - 6, d - bk, x, 6, bk / 2, cloth, 5); soft(g, cw - 2, h - seat - 2, 13, x, seat, -d / 2 + bk + 5, cloth, 6); }
    } else if (o.kind === 'tv') {
      const cab = Math.min(h, 50); box(g, w, cab - 6, d, 0, 6, 0, flat(0xc9c2b4), true); box(g, w - 8, 6, d - 8, 0, 0, 0, flat(0x4a453e));
      const tw = w * .8, th = tw * .56; box(g, tw * .3, 1.5, 22, 0, cab, -d / 2 + 14, flat(0x1a1a1a, .5)); box(g, 6, 6, 3, 0, cab, -d / 2 + 8, flat(0x1a1a1a, .5)); box(g, tw, th, 4, 0, cab + 6, -d / 2 + 8, flat(0x151515, .35));
    } else if (o.kind === 'bed') {
      const base = h * .5, white = flat(0xf5f2ea), two = w >= 130; box(g, w, base, d, 0, 0, 0, flat(0xb9b1a2), true); box(g, w, 95, 5, 0, 0, -d / 2 + 2.5, flat(0xa9a192), true);
      soft(g, w - 4, h - base, d - 8, 0, base, 2, white, 5); soft(g, w + 2, h - base - 2, d - 62, 0, base + 4, 29, cloth, 6);
      (two ? [-1, 1] : [0]).forEach(s => soft(g, two ? w / 2 - 14 : w - 26, 12, 36, s * w / 4, h - 1, -d / 2 + 28, white, 6));
    } else {
      const f = faceOf(o), kind = shapeOf(o);
      if (f) {
        const side = wood(f.tone); box(g, w - .8, h - f.leg, d - .6, 0, f.leg, -.3, side); legs(g, w, d - 1.5, f.leg, 4.5, f.fx, side);
        const p = plate(g, w, h, 0, d / 2 + .1, faceMat(f)); p.castShadow = false;
      } else if (quad) { printed(g, o, quad);
      } else if (!o.h) {   /* 높이를 모르면 흐린 상자로만 */
        box(g, w, h, d, 0, 0, 0, new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .5 }), true);
      } else if (kind === 'takja') {
        const n = floors(o.n, 4), t = Math.min(3.4, w * .09), ft = Math.min(10, h * .07);
        [-1, 1].forEach(a => [-1, 1].forEach(b => box(g, t, h, t, a * (w - t) / 2, 0, b * (d - t) / 2, dark, true)));
        for (let i = 0; i <= n; i++) { const y = ft + (h - ft - 2) * i / n; box(g, w - .4, 2, d - .4, 0, y, 0, dark, true); }
      } else if (kind === 'seoan') {
        const t = 2.4, ix = w * .07, dr = h * .34; box(g, w, t, d, 0, h - t, 0, dark, true);
        if (/경상/.test(o.n)) [-1, 1].forEach(s => { const m = box(g, 5, 1.6, d, s * (w / 2 - 1.5), h - 1, 0, dark); m.rotation.z = s * .6; });
        [-1, 1].forEach(s => box(g, t, h - t, d * .84, s * (w / 2 - ix), 0, 0, dark, true));
        box(g, w - 2 * ix - t, dr, d * .8, 0, h - t - dr, 0, dark, true); box(g, 3, 1.2, 1.2, 0, h - t - dr / 2, d * .4 + .6, flat(0x26221e, .5));
      } else if (kind === 'soban') {
        const round = Math.abs(w - d) < 4, t = 2.2, r = w / 2;
        if (round) add(g, new T.CylinderGeometry(r * U, r * .97 * U, t * U, 12), dark, 0, (h - t / 2) * U, 0); else box(g, w, t, d, 0, h - t, 0, dark, true);
        const lw = (round ? w * .7 : w * .84), ld = (round ? d * .7 : d * .8); legs(g, lw, ld, h - t, 2.6, 0, dark); box(g, lw - 1, 1.4, ld - 1, 0, h * .18, 0, dark);
      } else {
        const lg = kind === 'jang' ? Math.min(12, h * .09) : kind === 'bandaji' ? Math.min(4, h * .05) : 0;
        box(g, w, h - lg, d, 0, lg, 0, dark, true); if (lg) legs(g, w, d, lg, 5, kind === 'bandaji' ? .08 : 0, dark);
        plate(g, w, h - lg, lg, d / 2 + .1, front(kind, o, w, h - lg, tone));
      }
    }
    return g;
  }
  function drop(g) { scene.remove(g); g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }

  /* ───── 방 ───── */
  function hanjiFloor(W, D) {   /* 한지 장판: 90×60cm 장을 어긋나게 겹쳐 바른 자국 */
    const s = Math.min(1.6, 1300 / Math.max(W, D)), c = canvas(W * s, D * s), x = c.getContext('2d'), r = rnd(23); x.fillStyle = '#d3cdc0'; x.fillRect(0, 0, c.width, c.height);
    for (let j = 0, y = 0; y < D; j++, y += 60) for (let k = (j % 2 ? -45 : 0); k < W; k += 90) {
      x.fillStyle = 'rgba(' + (r() < .5 ? '100,88,70' : '255,252,244') + ',' + (r() * .09).toFixed(3) + ')'; x.fillRect(k * s, y * s, 90 * s, 60 * s);
      x.fillStyle = 'rgba(70,60,45,.17)'; x.fillRect(k * s, y * s, 90 * s, 2.4 * s); x.fillRect(k * s, y * s, 2.4 * s, 60 * s);
    }
    return tex(c);
  }
  function hanjiWall() {
    const c = canvas(512, 512), x = c.getContext('2d'), r = rnd(31); x.fillStyle = '#f7f3e9'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) { const a = r() * 6.3, l = 8 + r() * 30, p = r() * 512, q = r() * 512; x.strokeStyle = 'rgba(' + (r() < .5 ? '150,135,105' : '255,255,255') + ',' + (.05 + r() * .13) + ')'; x.lineWidth = .8; x.beginPath(); x.moveTo(p, q); x.quadraticCurveTo(p + Math.cos(a) * l / 2 + 4, q + Math.sin(a) * l / 2, p + Math.cos(a) * l, q + Math.sin(a) * l); x.stroke(); }
    return c;
  }
  let wallCv = null;
  const paper = (w, h) => new T.MeshStandardMaterial({ map: tex(wallCv, [w / 180, h / 180]), roughness: 1 }), DARK = 0x3a352f;
  /* 창밖 풍경(outside.js): 때와 계절이 바뀌면 같은 그림판에 다시 그리고, 방에 드는 빛도 조금 따라간다 */
  let pane = null, fins = [];
  function paintSky(s) {
    const O = window.MOKGAGU_OUTSIDE; if (!pane || !O) { sun.color.set(0xfffaf0); sun.intensity = 1.9; return; } const st = O.at(s.out.t, s.out.s); if (pane.key === st.key) return; pane.key = st.key;
    O.draw(pane.c, st); pane.t.needsUpdate = true; if (sideTags.win) sideTags.win.textContent = '베란다 창 · ' + st.label;
    const low = Math.max(0, 1 - Math.abs(st.alt - 1) / 11), night = Math.max(0, Math.min(1, (-1 - st.alt) / 8)); sun.color.set(0xfffaf0).lerp(new T.Color(0xffc48a), Math.max(low * .55, night * .3)); sun.intensity = 1.9 - night * .45; ask();
  }
  /* 주름 잡아 옆으로 모아 둔 커튼 */
  function curtain(g, w, h, x, y, z, mat) {
    const n = 72, geo = new T.PlaneGeometry(w * U, h * U, n, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = i % (n + 1) / n; p.setZ(i, (Math.sin(k * Math.PI * 2 * w / 9) * 2.6 + Math.sin(k * 17) * .7) * U); } geo.computeVertexNormals();
    return add(g, geo, mat, x * U, (y + h / 2) * U, z * U);
  }
  /* 한 면을 짓는다. g는 마주 보일 때의 온 모습, low는 앞을 가려 걷었을 때 남는 낮은 테두리. 앞(방 안쪽)이 +z */
  const SIDE = {
    wall(g, low, len, C) {
      plate(g, len, C, 0, 0, paper(len, C)); box(g, len, 7, 1.2, 0, 0, .6, flat(DARK)); box(g, len, 2.5, 1.2, 0, C - 2.5, .6, flat(DARK));
      box(low, len, 10, 3, 0, 0, -1.5, flat(0xe4decf)); box(low, len, 1.6, 3.4, 0, 10, -1.5, flat(DARK));
    },
    win(g, low, len, C) {
      const jamb = 14, top = 20, w = len - jamb * 2, h = C - top, fr = flat(0x8d8578), cloth = new T.MeshStandardMaterial({ color: 0xece5d6, roughness: 1, side: T.DoubleSide }), cw = Math.min(60, len * .14);
      [-1, 1].forEach(a => { const p = plate(g, jamb, C, 0, 0, paper(jamb, C)); p.position.x = a * (len - jamb) / 2 * U; }); plate(g, w, top, h, 0, paper(w, top)); box(g, len, 2.5, 1.2, 0, C - 2.5, .6, flat(DARK));
      const pc = canvas(1400, 1400 * h / w), pt = tex(pc), v = plate(g, w, h, 0, -2, new T.MeshBasicMaterial({ map: pt })); v.receiveShadow = false; pane = { c: pc, t: pt, key: '' };
      const n = w > 300 ? 4 : 3; for (let i = 0; i <= n; i++) box(g, i % n ? 5 : 4, h, 4, (i / n - .5) * (w - 4), 0, 0, fr); box(g, w, 6, 4, 0, 0, 0, fr); box(g, w, 4, 4, 0, h - 4, 0, fr);
      box(g, w, 7, 7, 0, h, 3.5, flat(0xd9d2c3)); [-1, 1].forEach(a => curtain(g, cw, h - 2, a * (w - cw) / 2, 2, 5, cloth));
      box(low, len, 5, 4, 0, 0, -2, fr); box(low, len, 1.2, 1.2, 0, 11, -2, fr); for (let i = 0; i <= n; i++) box(low, 4, 12, 4, (i / n - .5) * (len - 4), 0, -2, fr);
    },
    kit(g, low, len, C) {   /* 거실과 한 칸으로 이어진 부엌: 식탁을 지나 3.6m 안쪽 벽에 싱크대가 있다 */
      const dp = 360, bz = -dp, white = flat(0xece7dc), oak = flat(0xb9a182), stone = flat(0xd8d4cb, .5), steel = flat(0xb4b6b5, .35), gap = flat(0x857c6e), seat = flat(0x8a6f52);
      const pc = canvas(512, 512), x = pc.getContext('2d'), r = rnd(61); for (let i = 0; i < 8; i++) for (let k = -1; k < 3; k++) { const u = k * 256 + (i * 97) % 256; x.fillStyle = ['#cdbb9e', '#c5b193', '#d3c2a7', '#c9b698'][r() * 4 | 0]; x.fillRect(u, i * 64, 256, 64); x.fillStyle = 'rgba(80,60,38,.28)'; x.fillRect(u, i * 64, 256, 1.5); x.fillRect(u, i * 64, 1.5, 64); }
      const planks = (q, w, d, z) => { const m = add(q, new T.PlaneGeometry(w * U, d * U), new T.MeshStandardMaterial({ map: tex(pc, [w / 180, d / 180]), roughness: .7 }), 0, .0006, z * U); m.rotation.x = -Math.PI / 2; box(q, w, 4.6, d, 0, -5.2, z, flat(0x8f8573)); };
      planks(g, len, dp, -dp / 2); plate(g, len, C, 0, bz, paper(len, C)); box(g, len, 2.5, 1.2, 0, C - 2.5, bz + .6, flat(DARK));
      /* 옆벽은 거실 옆벽과 한 줄이라, 거실 벽이 걷히면 함께 걷힌다 */
      [-1, 1].forEach(a => { const f = new T.Group(), e = new T.Group(); [f, e].forEach(q => { q.position.set(a * len / 2 * U, 0, -dp / 2 * U); q.rotation.y = -a * Math.PI / 2; g.add(q); }); SIDE.wall(f, e, dp, C); fins.push({ g, f, e, a, x: len / 2 * U }); });
      const shade = (w, d, px, z) => { const m = add(g, new T.PlaneGeometry(w * U, d * U), new T.MeshBasicMaterial({ color: 0x2b2116, transparent: true, opacity: .13, depthWrite: false }), px * U, .003, z * U); m.rotation.x = -Math.PI / 2; };
      /* 왼쪽부터 냉장고와 키큰장, 싱크대와 위 찬장 */
      const L = -len / 2, fw = 92, tw = 50, s0 = L + fw + tw + 6, cl = len / 2 - s0 - 2, cx = s0 + cl / 2; shade(len - 4, 80, 0, bz + 42);
      box(g, fw, 180, 68, L + fw / 2 + 2, 2, bz + 36, steel); box(g, .8, 180, .6, L + fw / 2 + 2, 2, bz + 70.3, gap); box(g, fw, .8, .6, L + fw / 2 + 2, 72, bz + 70.3, gap); [-1, 1].forEach(a => box(g, 1.6, 42, 2.4, L + fw / 2 + 2 + a * 5, 88, bz + 71, gap)); box(g, fw + 2, 34, 60, L + fw / 2 + 2, 186, bz + 30, white);
      box(g, tw, 220, 62, L + fw + tw / 2 + 5, 0, bz + 31, white); box(g, tw, .8, .6, L + fw + tw / 2 + 5, 110, bz + 62.3, gap);
      box(g, cl, 8, 54, cx, 0, bz + 27, gap); box(g, cl, 76, 60, cx, 8, bz + 30, oak); box(g, cl + 1, 4, 63, cx, 84, bz + 31.5, stone); plate(g, cl, 58, 88, bz + .4, flat(0xe3e4df, .45)).position.x = cx * U; box(g, cl, 74, 35, cx, 146, bz + 17.5, white);
      const m = Math.max(3, Math.round(cl / 50)); for (let i = 0; i <= m; i++) { const u = s0 + cl * i / m; if (i && i < m) { box(g, .8, 74, .6, u, 9, bz + 60.3, gap); box(g, .8, 72, .6, u, 147, bz + 35.3, gap); } } box(g, cl, .8, .6, cx, 62, bz + 60.3, gap); for (let y = 100; y < 146; y += 15) box(g, cl, .4, .3, cx, y, bz + .6, flat(0xc9c9c2));
      const sk = s0 + cl * .3, ct = s0 + cl * .74; box(g, Math.min(66, cl * .34), .6, 40, sk, 88, bz + 32, flat(0x8d9190, .3)); box(g, 2.4, 26, 2.4, sk, 88, bz + 9, steel); box(g, 2.2, 2.2, 20, sk, 113, bz + 18, steel); box(g, Math.min(58, cl * .3), .8, 48, ct, 88, bz + 32, flat(0x22211f, .3)); box(g, Math.min(60, cl * .32), 9, 46, ct, 137, bz + 23, steel);
      /* 식탁과 의자, 매단 등 */
      const tz = -165, tl = Math.min(150, len * .42); shade(tl + 50, 130, 0, tz); box(g, tl, 3.5, 80, 0, 70.5, tz, oak); [-1, 1].forEach(a => [-1, 1].forEach(b => box(g, 5, 70.5, 5, a * (tl / 2 - 6), 0, tz + b * 34, oak)));
      [-1, 1].forEach(a => [-1, 1].forEach(b => { const u = a * tl * .24, z = tz + b * 52; box(g, 42, 4, 42, u, 42, z, seat); box(g, 42, 34, 3, u, 50, z + b * 20, seat); [-1, 1].forEach(i => [-1, 1].forEach(j => box(g, 3, 42, 3, u + i * 19, 0, z + j * 19, seat))); }));
      [-1, 1].forEach(a => { box(g, .6, C - 168, .6, a * tl * .22, 168, tz, gap); add(g, new T.CylinderGeometry(6 * U, 15 * U, 14 * U, 24), new T.MeshStandardMaterial({ color: 0xf6ecd4, emissive: 0xffdf9e, emissiveIntensity: .45 }), a * tl * .22 * U, 1.62, tz * U); });
      /* 걷었을 때는 턱 없이 이어진 바닥만 남아 벽이 아닌 줄 알게 한다 */
      planks(low, len, 60, -30);
    }
  };
  function buildRoom(s) {
    if (room) drop(room); room = new T.Group(); walls = []; fins = []; pane = null; scene.add(room);
    const W = s.W.w, D = s.W.d, C = s.ceil, base = box(room, W + 8, 5, D + 8, W / 2, -5.2, D / 2, flat(0x2a2723)); base.castShadow = false;
    const fl = new T.Mesh(new T.PlaneGeometry(W * U, D * U), new T.MeshStandardMaterial({ roughness: .62, color: 0xffffff })); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2 * U, 0, D / 2 * U); fl.receiveShadow = true; room.add(fl);
    if (s.photo) new T.TextureLoader().load(s.photo, t => { t.colorSpace = T.SRGBColorSpace; fl.material.map = t; fl.material.needsUpdate = true; ask(); }); else fl.material.map = hanjiFloor(W, D);
    if (!s.photo) {   /* 평면도 사진 위에서는 어디가 벽인지 모르므로 벽을 세우지 않는다 */
      wallCv = wallCv || hanjiWall();
      /* 네 면의 구실은 방에 붙박이다. 거실은 평면도 위쪽이 베란다 창, 마주 보는 아래쪽이 부엌으로 트인 쪽, 나머지 둘이 벽(MONO 2026-12-30) */
      const live = s.rt === 'living';
      [[W, W / 2, 0, 0, 0, 1, live ? 'win' : 'wall'], [D, W, D / 2, -Math.PI / 2, -1, 0, 'wall'], [W, W / 2, D, Math.PI, 0, -1, live ? 'kit' : 'wall'], [D, 0, D / 2, Math.PI / 2, 1, 0, 'wall']].forEach(([len, x, z, ry, nx, nz, role]) => {
        const at = () => { const q = new T.Group(); q.position.set(x * U, 0, z * U); q.rotation.y = ry; room.add(q); return q; }, g = at(), low = at();
        SIDE[role](g, low, len, C); [g, low].forEach(q => q.traverse(m => { m.castShadow = false; }));   /* 걷힐 때마다 그림자가 바뀌지 않게 */
        g.userData = { x: x * U, z: z * U, nx, nz, low, role, C }; walls.push(g);
      });
    }
    const L = Math.max(W, D) * U; sun.position.set(W * U * .5 + L * .55, L * 1.25 + 1.5, D * U + L * .35); sun.target.position.set(W / 2 * U, 0, D / 2 * U);
    const sc = sun.shadow.camera, q = L * .95; sc.left = sc.bottom = -q; sc.right = sc.top = q; sc.near = .1; sc.far = L * 4 + 4; sc.updateProjectionMatrix();
  }

  /* ───── 사람: room.html의 「사람 키」·「사람」 설정대로 ───── */
  let manSig = '';
  function buildPerson(s) {
    const P = window.MOKGAGU_PERSON, sig = [s.man, s.who, s.sit].join(); if (!P || sig === manSig) return; manSig = sig;
    if (person) drop(person); person = new T.Group(); person.userData.id = 'man'; scene.add(person);
    const w = P.width(s.man, s.who, s.sit) + 4, h = P.top(s.man, s.who, s.sit) + 2, k = 5, img = new Image();
    const mat = new T.MeshStandardMaterial({ transparent: true, alphaTest: .35, roughness: 1, opacity: 0 }), m = plate(person, w, h, 0, 0, mat); m.name = 'fig'; m.receiveShadow = false;
    const sh = new T.Mesh(new T.CircleGeometry(.26, 32), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .2, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .004; person.add(sh);
    img.onload = () => { const c = canvas(w * k, h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); mat.map = tex(c); mat.opacity = 1; mat.needsUpdate = true; ask(); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w * k + '" height="' + h * k + '" viewBox="0 0 ' + w + ' ' + h + '">' + P.svg(w / 2, h, 1, s.man, s.who, s.sit) + '</svg>');
  }
  const manFoot = (x, y) => ({ cx: x, cy: y, w: 50, d: 40, r: 0 });
  function placeMan(s) {   /* 넣은 기물 옆 빈자리. 끌어 옮긴 뒤에는 그 자리를 지킨다 */
    const free = (x, y) => !s.items.some(o => R().overlap(manFoot(x, y), o)), W = s.W;
    const fit = p => p && p.x >= 25 && p.y >= 20 && p.x <= W.w - 25 && p.y <= W.d - 20;
    if (fit(man) && (man.own || free(man.x, man.y))) return;
    const o = s.items[s.sel] && !s.items[s.sel].home ? s.items[s.sel] : s.items.filter(q => !q.home).pop(), t = o ? o.r * Math.PI / 180 : 0, side = o ? [1, -1].map(k => [o.cx + k * (o.w / 2 + 45) * Math.cos(t), o.cy + k * (o.w / 2 + 45) * Math.sin(t)]) : [[W.w / 2, W.d / 2]]; let best = null;
    for (let y = 25; y <= W.d - 25; y += 10) for (let x = 30; x <= W.w - 30; x += 10) { const ahead = o ? (y - o.cy) * Math.cos(t) - (x - o.cx) * Math.sin(t) - o.d / 2 : 0, q = Math.min(...side.map(([p, v]) => Math.hypot(x - p, y - v))) + Math.max(0, ahead) * 6;   /* 기물 앞을 가리지 않게 */ if ((!best || q < best.q) && free(x, y)) best = { x, y, q }; }
    man = best || { x: W.w / 2, y: W.d / 2 };
  }

  /* ───── 배치 읽어 맞추기 ───── */
  function sync() {
    if (!opened) return; const s = S();
    const sig = [s.W.w, s.W.d, s.ceil, s.rt, s.photo || ''].join(), fresh = sig !== roomSig; if (fresh) { roomSig = sig; buildRoom(s); } paintSky(s);
    const seen = new Set();
    s.items.forEach(o => {
      const k = [o.n, o.w, o.d, o.h, o.kind || '', o.k && !faceOf(o) ? quadOf(o) ? 'q' : toneOf(o) : ''].join('|'); let e = objs.get(o.id); seen.add(o.id);
      if (!e || e.k !== k) { if (e) { drop(e.g); e.tag.remove(); } e = { k, g: build(o), tag: document.createElement('span') }; e.g.userData.id = o.id; scene.add(e.g); tags.appendChild(e.tag); objs.set(o.id, e); }
      e.o = o; e.g.position.set(o.cx * U, s.up(o) * U, o.cy * U); e.g.rotation.y = -o.r * Math.PI / 180;
    });
    objs.forEach((e, id) => { if (!seen.has(id)) { drop(e.g); e.tag.remove(); objs.delete(id); } });
    buildPerson(s); placeMan(s); if (person) person.position.set(man.x * U, 0, man.y * U);
    if (walkIn && !fresh && !tween) { const y = eyeH(view, s) * U, d = y - eyeY; if (d) { eyeY = y; cam.position.y += d; ctl.target.y += d; } }
    paintTags(s); paintBar(s); if (fresh) go(view, true); ask();
  }
  let manTag; const sideTags = {};
  function paintTags(s) {
    objs.forEach(e => { const on = s.items[s.sel] === e.o; e.tag.className = 'r3t' + (on ? ' on' : '') + (on && s.items.some(q => q !== e.o && R().clash(q, e.o)) ? ' bad' : ''); e.tag.textContent = e.o.n + (on ? ' ' + e.o.w + '×' + e.o.d + (e.o.h ? '×' + e.o.h : '') + 'cm' : '') + (e.o.h ? '' : ' (높이 모름)') + (e.o.est ? ' (어림)' : '') + (e.tag.classList.contains('bad') ? ' · 겹침' : ''); const u = e.o.k && !faceOf(e.o) && !quadOf(e.o) && R().thumb(e.o.k); if (u) { const i = new Image(); i.className = 'tb'; i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onload = ask; i.onerror = () => i.remove(); i.src = u; e.tag.prepend(i); } });
    manTag.textContent = (s.sit ? '앉은 ' : '') + (s.who === 'w' ? '여인 ' : '선비 ') + s.man + 'cm'; manTag.className = 'r3t mn' + (manSel ? ' on' : '');
  }
  function paintBar(s) {
    const o = s.items[s.sel], b = bar.querySelector('.r3s');
    const h = bar.querySelector('.r3h'); h.hidden = !s.bare.length;
    if (s.bare.length) { h.querySelector('span').textContent = shapes ? '사진이 없는 기물은 치수대로 빚은 모양입니다.' : '앞면 사진이 없어 3D에서 뺀 기물: ' + s.bare.map(q => q.n).join(', ') + ' (평면도에는 그대로 있습니다)'; h.querySelector('button').textContent = shapes ? '사진 없는 기물 빼기' : '모양으로 보기'; }
    b.hidden = !o && !manSel; const on = o && R().par(o); b.querySelectorAll('button').forEach(x => { x.hidden = !o || x.dataset.a === 'down' && !on; });
    b.querySelector('b').textContent = o ? o.n : '사람'; b.querySelector('span').textContent = on ? on.n + ' 위에 올려 두었습니다' : o ? '끌면 옮기기 · 다시 누르면 겹친 다음 기물' : '누른 채 끌면 옮겨집니다';
    const e = host.querySelector('.r3e'); e.hidden = !walkIn; if (walkIn) e.innerHTML = '<b>' + EYES[view].t + ' ' + eyeH(view, s) + 'cm</b>끌면 둘러보고, ' + (matchMedia('(pointer:coarse)').matches ? '두 손가락을 벌리면' : '바퀴를 굴리면') + ' 다가갑니다';
    bar.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === view));
  }

  /* ───── 그리기: 바뀐 때만 ───── */
  setInterval(() => { if (opened && !document.hidden) paintSky(S()); }, 60000);
  function ask() { if (opened && !queued) queued = requestAnimationFrame(frame); }
  const v3 = new T.Vector3();
  function put(tag, x, y, z, show) {
    v3.set(x, y, z).project(cam); const ok = show && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; tag.hidden = !ok;
    if (ok) tag.style.transform = 'translate(' + ((v3.x + 1) / 2 * cv.clientWidth).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * cv.clientHeight).toFixed(1) + 'px) translate(-50%,-115%)';
  }
  /* 이름표가 겹치면 위로 비켜 세운다 */
  function spread() {
    const done = []; [...tags.children].filter(t => !t.hidden).map(t => { const b = t.getBoundingClientRect(); return { t, x: b.left, y: b.top, w: b.width, h: b.height }; }).sort((a, b) => b.y - a.y).forEach(a => {
      const y0 = a.y; for (let i = 0; i < 8; i++) { const c = done.find(b => a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && a.y < b.y + b.h + 2 && b.y < a.y + a.h + 2); if (!c) break; a.y = c.y - a.h - 3; }
      if (a.y !== y0) a.t.style.transform += ' translateY(' + (a.y - y0).toFixed(1) + 'px)'; done.push(a);
    });
  }
  function frame(t) {
    queued = 0; if (!opened) return; let more = false;
    if (tween) { const k = Math.min(1, (t - (tween.t0 = tween.t0 || t)) / 600), e = 1 - Math.pow(1 - k, 3); cam.position.lerpVectors(tween.p0, tween.p1, e); ctl.target.lerpVectors(tween.c0, tween.c1, e); cam.fov = tween.f0 + (tween.f1 - tween.f0) * e; cam.updateProjectionMatrix(); if (k < 1) more = true; else { tween = null; limits(); } }
    if (ctl.update()) more = true;
    /* 보는 쪽을 가리는 면은 걷고 낮은 테두리만 남긴다. 어느 면이 무엇인지는 그대로다 */
    walls.forEach(g => { const u = g.userData; g.visible = (cam.position.x - u.x) * u.nx + (cam.position.z - u.z) * u.nz > 0; u.low.visible = !g.visible; });
    fins.forEach(q => { const on = q.g.worldToLocal(v3.copy(cam.position)).x * q.a < q.x; q.f.visible = on; q.e.visible = !on; });
    if (person) { person.visible = !walkIn; person.getObjectByName('fig').visible = ctl.getPolarAngle() > .4; }   /* 사람의 눈으로 볼 때는 내가 그 자리라 사람을 뺀다 */
    if (person) person.rotation.y = Math.atan2(cam.position.x - person.position.x, cam.position.z - person.position.z);
    ren.render(scene, cam);
    const s = S(), sel = s.items[s.sel];
    objs.forEach(e => put(e.tag, e.g.position.x, ((e.o.kind === 'tv' ? 60 + e.o.w * .45 : e.o.h || 40) + 3) * U + e.g.position.y, e.g.position.z, e.o === sel || names && !e.o.home));
    if (person) put(manTag, person.position.x, (window.MOKGAGU_PERSON.top(s.man, s.who, s.sit) + 4) * U, person.position.z, !walkIn && (names || manSel));
    walls.forEach(g => { const u = g.userData, t = sideTags[u.role]; if (t) put(t, u.x - u.nx * .2, (g.visible ? u.C : 12) * U, u.z - u.nz * .2, names && !walkIn); }); if (!walls.some(g => sideTags[g.userData.role])) for (const k in sideTags) sideTags[k].hidden = true;
    spread();
    paintKnob(sel, sel ? s.up(sel) * U : 0);
    if (more) ask();
  }

  /* ───── 보는 자리 ───── */
  /* 선비는 서서, 여인은 바닥에 앉아서 본다. 눈높이(cm)는 키에 견준 값. 키는 방에 선 사람과 같으면 적은 키, 다르면 기준 키(선비 170, 여인 160) */
  const EYES = { m: { t: '서서 보는 선비의 눈높이', k: .935 }, w: { t: '앉아서 보는 여인의 눈높이', k: .47 } }, ARM = .05;
  let eyeY = 0;
  const eyeH = (v, s) => Math.round((s.who === v ? s.man : s.tall[v]) * EYES[v].k);
  /* 눈으로 볼 때는 눈 바로 앞(ARM)을 축으로 돌려 고개를 돌리는 것처럼 보이게 하고, 나머지는 방 가운데를 축으로 돈다 */
  function limits() {
    ctl.minDistance = walkIn ? ARM : .6; ctl.maxDistance = walkIn ? ARM : 25; ctl.minPolarAngle = walkIn ? .7 : 0; ctl.maxPolarAngle = walkIn ? 2.3 : Math.PI / 2 - .02;
    ctl.enableZoom = ctl.enablePan = !walkIn;
  }
  const loose = () => { ctl.minDistance = 0; ctl.maxDistance = Infinity; ctl.minPolarAngle = 0; ctl.maxPolarAngle = Math.PI; };
  const stand = (s, x, y) => x >= 25 && y >= 25 && x <= s.W.w - 25 && y <= s.W.d - 25 && !s.items.some(o => R().overlap(manFoot(x, y), o));
  /* 설 자리와 볼 곳: 고른 기물, 없으면 가장 많은 기물이 놓인 벽 쪽을 마주 본다. 사람을 끌어다 놓았으면 그 자리에서 본다 */
  function eyeSpot(s, half) {
    const W = s.W, all = s.items.filter(o => !o.home), pick = s.items[s.sel], group = r => all.filter(o => o.r === r), L = pick && !pick.home ? [pick] : all.map(o => group(o.r)).sort((a, b) => b.length - a.length)[0] || [];
    if (!L.length) return { x: W.w / 2, y: W.d - 25, cx: W.w / 2, cy: 0, h: 120 };
    const a = L[0].r * Math.PI / 180, nx = -Math.sin(a), ny = Math.cos(a), along = L.map(o => o.cx * ny - o.cy * nx), lo = Math.min(...L.map((o, i) => along[i] - o.w / 2)), hi = Math.max(...L.map((o, i) => along[i] + o.w / 2)), mid = (lo + hi) / 2;
    const front = Math.max(...L.map(o => o.cx * nx + o.cy * ny + o.d / 2)), h = Math.max(...L.map(o => s.up(o) + (o.h || 40))), at = d => ({ x: mid * ny + (front + d) * nx, y: -mid * nx + (front + d) * ny }), c = at(0);
    if (man && man.own) return { x: man.x, y: man.y, cx: c.x, cy: c.y, h };
    const want = at(Math.max(200, ((hi - lo) / 2 + 30) / half)), x0 = Math.max(25, Math.min(W.w - 25, want.x)), y0 = Math.max(25, Math.min(W.d - 25, want.y)); let best = null;
    /* 소파·침대 같은 다른 것이 앞을 가리는 자리는 피한다: 기물의 앞 양 끝까지 곧은 길이 막히는지 본다 */
    const rest = s.items.filter(o => !L.includes(o)), ends = [lo + 5, mid, hi - 5].map(t => ({ x: t * ny + (front + 5) * nx, y: -t * nx + (front + 5) * ny }));
    const blocked = (x, y) => ends.filter(q => { const dx = q.x - x, dy = q.y - y; return rest.some(o => R().overlap({ cx: x + dx / 2, cy: y + dy / 2, w: Math.hypot(dx, dy), d: 8, r: Math.atan2(dy, dx) * 180 / Math.PI }, o)); }).length;
    for (let y = 25; y <= W.d - 25; y += 10) for (let x = 25; x <= W.w - 25; x += 10) {
      if ((x - c.x) * nx + (y - c.y) * ny < 20 || !stand(s, x, y)) continue; let q = Math.hypot(x - x0, y - y0); if (best && q >= best.q) continue; q += 80 * blocked(x, y); if (!best || q < best.q) best = { x, y, q };
    }
    return { x: best ? best.x : x0, y: best ? best.y : y0, cx: c.x, cy: c.y, h };
  }
  /* 바퀴나 두 손가락으로 보는 쪽으로 다가가고 물러난다. 기물과 벽은 뚫지 않는다 */
  function step(m) {
    const s = S(), d = ctl.target.clone().sub(cam.position).setY(0); if (d.length() < 1e-4) return; d.normalize().multiplyScalar(m);
    const x = cam.position.x / U, y = cam.position.z / U, nx = x + d.x / U, ny = y + d.z / U; if (!stand(s, nx, ny) && stand(s, x, y)) return;
    d.x = Math.max(.25, Math.min(s.W.w * U - .25, nx * U)) - cam.position.x; d.z = Math.max(.25, Math.min(s.W.d * U - .25, ny * U)) - cam.position.z;
    tween = null; limits(); cam.position.add(d); ctl.target.add(d); ask();
  }
  function go(v, now) {
    view = v; walkIn = !!EYES[v]; const s = S(), W = s.W.w * U, D = s.W.d * U, asp = cam.aspect, p = new T.Vector3(), c = new T.Vector3(W / 2, .45, D / 2); let f = 38;
    if (walkIn) {
      f = asp < 1 ? 78 : 60; const q = eyeSpot(s, Math.tan(f * Math.PI / 360) * asp); eyeY = eyeH(v, s) * U; p.set(q.x * U, eyeY, q.y * U);
      c.set(q.cx * U, eyeY + (q.h * .5 * U - eyeY) * .6, q.cy * U).sub(p).normalize().multiplyScalar(ARM).add(p);
    }
    else if (v === 'near') {
      const o = s.items[s.sel] || s.items.filter(q => !q.home).pop(); if (!o) return go('all', now);
      if (person && !man.own) { man = null; placeMan(s); person.position.set(man.x * U, 0, man.y * U); }
      f = 45; const a = -o.r * Math.PI / 180, h = ((o.h || 40) + s.up(o)) * U, vf = f * Math.PI / 360, need = Math.max(Math.max(h, 1.9) * .6 / Math.tan(vf), (o.w * U * .5 + .75) / (Math.tan(vf) * asp)) + o.d * U / 2, t = a + .32;
      c.set(o.cx * U, Math.max(h, 1.9) * .5, o.cy * U); p.set(c.x + Math.sin(t) * need, 1.35, c.z + Math.cos(t) * need);
    } else {
      const dir = v === 'top' ? new T.Vector3(0, 1, .02) : new T.Vector3(asp < 1 ? .3 : .55, asp < 1 ? .95 : .75, 1); dir.normalize();
      const vf = f * Math.PI / 360, hf = Math.atan(Math.tan(vf) * asp), H = v === 'top' ? .3 : s.photo ? 1.8 : s.ceil * U; if (v === 'top') c.y = 0;
      /* 방의 모서리가 모두 들어올 때까지 물러난다 */
      const fw = dir.clone().negate(), rt = new T.Vector3().crossVectors(fw, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(rt, fw); let far = 1; if (v !== 'top') c.y = H * .08;
      for (const x of [0, W]) for (const y of [0, H]) for (const z of [0, D]) { if (v !== 'top' && y && x && z) continue; /* 앞쪽 모서리의 벽은 걷혀 있다 */ const q = new T.Vector3(x, y, z).sub(c), dep = q.dot(dir); far = Math.max(far, dep + Math.abs(q.dot(rt)) / Math.tan(hf), dep + Math.abs(q.dot(up)) / Math.tan(vf)); }
      p.copy(c).addScaledVector(dir, far * 1.05);
    }
    if (now || still) { tween = null; limits(); cam.position.copy(p); ctl.target.copy(c); cam.fov = f; cam.updateProjectionMatrix(); }
    else { loose(); tween = { p0: cam.position.clone(), p1: p, c0: ctl.target.clone(), c1: c, f0: cam.fov, f1: f }; }
    paintBar(s); ask();
  }

  /* ───── 누르기·끌기: 고른 것만 끌리고, 나머지는 돌려 보기 ───── */
  let press = null;
  const ndc = e => { const b = cv.getBoundingClientRect(); return new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
  function cast(p) {   /* 한 점에서 앞에서부터 걸리는 것들의 id */
    ray.setFromCamera(p, cam); const list = [...objs.values()].map(x => x.g), ids = []; if (person && person.visible) list.push(person);
    for (const h of ray.intersectObjects(list, true)) { if (!h.object.isMesh) continue; /* 윤곽선은 1m 둘레까지 걸리므로 뺀다 */ let m = h.object; while (m && m.userData.id === undefined) m = m.parent; if (m && !ids.includes(m.userData.id)) ids.push(m.userData.id); } return ids;
  }
  /* 누른 자리의 후보를 고르기 좋은 차례로: 손끝 둘레나 서로 겹친 것 가운데 작은 것 → 앞에 있는 것 → 그 뒤에 가린 것.
     near = 바로 끌 수 있는 것의 수(뒤에 가린 것은 빼고) */
  function hits(e) {
    const c = ndc(e), b = cv.getBoundingClientRect(), all = cast(c), first = all[0], g = e.pointerType === 'touch' ? 16 : 7, near = new Set(first === undefined ? [] : [first]);
    const at = id => (objs.get(id) || {}).o, size = id => { const o = at(id); return o ? o.w * o.d * (o.h || 40) : 5e5; };
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, id = cast(new T.Vector2(c.x + Math.cos(t) * g * 2 / b.width, c.y + Math.sin(t) * g * 2 / b.height))[0]; if (id !== undefined && (first === undefined || size(id) < size(first))) near.add(id); }
    all.slice(1).forEach(id => { if (at(id) && [...near].some(k => at(k) && size(id) < size(k) && R().overlap(at(id), at(k)))) near.add(id); });
    const ids = [...near].sort((p, q) => size(p) - size(q)); return { ids: ids.concat(all.filter(id => !near.has(id))), near: ids.length };
  }
  function tagAt(e, own) {   /* 누른 자리의 이름표. 이름표 위에서 끌면 방이 그대로 돌아가도록 이름표는 손길을 가로채지 않는다 */
    const on = t => { if (t.hidden || t.classList.contains('on') !== !!own) return false; const b = t.getBoundingClientRect(); return e.clientX > b.left - 3 && e.clientX < b.right + 3 && e.clientY > b.top - 5 && e.clientY < b.bottom + 5; };
    const x = [...objs.values()].find(q => on(q.tag)); return x ? x.o.id : on(manTag) ? 'man' : null;
  }
  const ground = (p, up) => { floorPlane.constant = -(up || 0); ray.setFromCamera(p, cam); return ray.ray.intersectPlane(floorPlane, new T.Vector3()); };
  /* 끄는 기물의 밑면 가운데가 갈 곳. 올릴 수 있는 기물을 가리키면 그 윗면, 아니면 바닥 */
  function landing(p, o, s) {
    if (o) {
      const list = s.items.filter(q => R().can(o, q) && !R().above(q, o)).map(q => objs.get(q.id).g); ray.setFromCamera(p, cam);
      for (const h of ray.intersectObjects(list, true)) {
        if (!h.object.isMesh) continue; let m = h.object; while (m.userData.id === undefined) m = m.parent; const t = objs.get(m.userData.id).o, q = ground(p, (s.up(t) + R().topOf(t)) * U);
        return { x: (q ? q.x : h.point.x) / U, y: (q ? q.z : h.point.z) / U, on: t.id };
      }
    }
    const q = ground(p); return q && { x: q.x / U, y: q.z / U, on: 0 };
  }
  function down(e) {
    if (e.target.closest('.r3k')) return;
    if (press) { press.many = true; return; }
    tween = null; const c = hits(e), s = S(), sel = s.items[s.sel], cur = manSel ? 'man' : sel ? sel.id : null, k = c.ids.indexOf(cur), held = cur !== null && tagAt(e, true) === cur, mine = held || k >= 0 && k < c.near;   /* 고른 기물은 이름표를 잡고 끌어도 된다 */
    /* 이미 고른 것을 다시 누르면 그 자리의 다음 기물로 넘어간다 */
    const tag = tagAt(e), id = tag !== null ? tag : held && k < 0 ? cur : c.ids.length ? c.ids[k >= 0 ? (k + 1) % c.ids.length : 0] : null; press = { x: e.clientX, y: e.clientY, id, cur, p: e.pointerId };
    if (mine) {   /* 손끝과 밑면 가운데의 화면 거리를 지키며 끈다 */
      const b = cur === 'man' ? new T.Vector3(man.x * U, 0, man.y * U) : new T.Vector3(sel.cx * U, s.up(sel) * U, sel.cy * U); b.project(cam); const n = ndc(e); press.drag = { x: b.x - n.x, y: b.y - n.y }; ctl.enabled = false; cv.setPointerCapture(e.pointerId); }
  }
  function moved() { if (walkIn) { if (tween) { tween = null; limits(); } return; } if (view) { view = ''; paintBar(S()); } }   /* 손으로 돌리거나 확대하면 보기 단추의 눌림을 푼다 */
  function moveP(e) {
    if (!press || e.pointerId !== press.p) return; if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) { press.far = true; if (!press.drag) moved(); }
    if (!press.drag || !press.far) return; const s = S(), n = ndc(e); n.x += press.drag.x; n.y += press.drag.y;
    const q = landing(n, press.cur === 'man' ? null : s.items.find(o => o.id === press.cur), s); if (!q) return; const x = q.x, y = q.y;
    if (press.cur === 'man') { man = { x: Math.max(25, Math.min(s.W.w - 25, x)), y: Math.max(20, Math.min(s.W.d - 20, y)), own: 1 }; person.position.set(man.x * U, 0, man.y * U); ask(); }
    else R().move(press.cur, x, y, q.on);
  }
  function upP(e) {
    if (!press || e.pointerId !== press.p) return; const p = press; press = null; ctl.enabled = true;
    if (p.drag && p.far) { if (p.cur !== 'man') R().done(); return; }
    if (p.far || p.many || e.type === 'pointercancel') return; pick(p.id);
  }
  function pick(id) { manSel = id === 'man'; R().select(manSel ? null : id); }

  /* ───── 돌리기 손잡이: 고른 기물의 앞 바닥에 뜬다. 잡고 끌면 앞면이 손끝을 따라 돈다 ───── */
  let knob, ring, turning = null;
  const reach = o => Math.hypot(o.w, o.d) / 2 + 16;
  function paintKnob(sel, up) {
    ring.visible = !!sel; if (!sel) { knob.hidden = true; return; }
    const q = reach(sel), a = sel.r * Math.PI / 180, x = sel.cx - Math.sin(a) * q, y = sel.cy + Math.cos(a) * q;
    ring.position.set(sel.cx * U, up + .006, sel.cy * U); ring.scale.set(q * U, 1, q * U);
    v3.set(x * U, up + .01, y * U).project(cam); knob.hidden = v3.z >= 1; if (knob.hidden) return;
    const W = cv.clientWidth, H = cv.clientHeight, m = 26; let kx = (v3.x + 1) / 2 * W, ky = (1 - v3.y) / 2 * H;
    /* 작은 기물이 손잡이에 가려 못 잡히는 일이 없도록 화면에서 늘 이만큼은 떨어뜨린다 */
    v3.set(sel.cx * U, up + (sel.h || 40) * U / 2, sel.cy * U).project(cam); const ox = (v3.x + 1) / 2 * W, oy = (1 - v3.y) / 2 * H, len = Math.hypot(kx - ox, ky - oy) || 1, far = Math.max(1, 64 / len); kx = ox + (kx - ox) * far; ky = oy + (ky - oy) * far;
    const px = Math.max(m, Math.min(W - m, kx)), py = Math.max(m, Math.min(H - m, ky));   /* 화면 밖이면 가장자리에 */
    knob.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) translate(-50%,-50%)'; knob.dataset.deg = turning ? sel.r + '°' : '';
  }
  function aim(e, o) { const q = ground(ndc(e), S().up(o) * U); return q ? Math.atan2(-(q.x / U - o.cx), q.z / U - o.cy) * 180 / Math.PI : null; }
  function knobDown(e) {
    e.preventDefault(); e.stopPropagation(); if (turning) return; const s = S(), o = s.items[s.sel]; if (!o) return; const a = aim(e, o); if (a === null) return;
    tween = null; turning = { id: o.id, p: e.pointerId, off: o.r - a }; knob.setPointerCapture(e.pointerId); ask();
  }
  function knobMove(e) {
    if (!turning || e.pointerId !== turning.p) return; e.stopPropagation(); const o = S().items.find(q => q.id === turning.id), a = o && aim(e, o); if (a === null || a === undefined) return;
    let d = ((a + turning.off) % 360 + 360) % 360; const n = Math.round(d / 90) * 90; if (Math.abs(d - n) < 4) d = n % 360;   /* 벽과 나란한 자리에는 착 붙는다 */
    R().spin(o.id, Math.round(d) % 360);
  }
  function knobUp(e) { if (!turning || e.pointerId !== turning.p) return; e.stopPropagation(); turning = null; R().done(); ask(); }

  /* ───── 화면 틀 ───── */
  const CSS = '.r3{position:relative;background:#efe9db;border:1px solid var(--line);border-radius:10px;overflow:hidden}.r3v{position:relative;height:min(68vh,560px);overflow:hidden}.r3v canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}.r3v{user-select:none;-webkit-user-select:none}.r3v canvas:active{cursor:grabbing}' +
    '.r3tags{position:absolute;inset:0;overflow:hidden;pointer-events:none}.r3t{position:absolute;left:0;top:0;white-space:nowrap;font-size:13px;font-weight:700;line-height:1.3;color:#111;background:rgba(255,255,255,.86);border-radius:6px;padding:2px 7px}.r3t.on{background:#111;color:#fff;z-index:2}.r3t.on.bad{background:#d12b2b}.r3t.mn:not(.on){color:#555;font-weight:400}.r3t.sd{color:#666;font-weight:400;background:rgba(255,255,255,.6)}.r3t[hidden]{display:none}.r3t .tb{width:30px;height:30px;object-fit:cover;border-radius:4px;margin:0 6px 0 -4px;vertical-align:middle}.r3t.on .tb{display:block;width:92px;height:92px;margin:3px auto 2px}@media(max-width:600px){.r3t{font-size:12px}.r3t .tb{width:24px;height:24px;margin-right:4px}}' +
    '.r3k{position:absolute;left:0;top:0;width:46px;height:46px;border-radius:50%;border:2px solid #111;background:#fff;color:#111;padding:0;display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;z-index:3;box-shadow:0 2px 8px rgba(0,0,0,.25)}.r3k:active{cursor:grabbing;background:#111;color:#fff}.r3k[data-deg]:not([data-deg=""])::after{content:attr(data-deg);position:absolute;bottom:calc(100% + 6px);background:#111;color:#fff;font-size:14px;font-weight:700;border-radius:6px;padding:2px 8px}.r3k[hidden]{display:none}' +
    '.r3e{position:absolute;left:10px;top:10px;right:10px;font-size:13px;line-height:1.4;color:#444;pointer-events:none}.r3e b{display:block;font-size:14px;color:#111}.r3e[hidden]{display:none}' +
    '.r3b{display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#fbfaf7;border-top:1px solid var(--line)}.r3b button{font:inherit;font-size:14px;font-weight:700;border:1.5px solid #111;background:#fff;color:#111;border-radius:10px;padding:6px 12px;min-height:44px;cursor:pointer}.r3b button[aria-pressed=true]{background:#111;color:#fff}.r3b [hidden]{display:none!important}' +
    '.r3h{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;width:100%;font-size:14px;color:#444}.r3h span{flex:1 1 200px}' +
    '.r3s{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;width:100%;font-size:14px}.r3s div{flex:1;min-width:0;line-height:1.35}.r3s span{display:block;font-size:13px;color:#666}' +
    '.r3.full{position:fixed;inset:0;z-index:2147482500;border:0;border-radius:0;display:flex;flex-direction:column}.r3.full .r3v{flex:1;height:auto;min-height:0}.r3.full .r3b{padding-bottom:calc(10px + env(safe-area-inset-bottom))}';
  function full(on) { host.classList.toggle('full', on); document.documentElement.style.overflow = on ? 'hidden' : ''; const b = bar.querySelector('[data-a=full]'); b.textContent = on ? '작게 보기' : '크게 보기'; }
  function setup(el) {
    host = el; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); host.classList.add('r3');
    host.innerHTML = '<div class="r3v"><canvas aria-label="3D 방 그림. 끌면 돌아가고, 두 손가락이나 바퀴로 확대합니다"></canvas><div class="r3tags"></div><div class="r3e" hidden></div><button type="button" class="r3k" hidden aria-label="끌어서 기물 돌리기"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.8 3.2v4.6h-4.6"/></svg></button></div>' +
      '<div class="r3b"><div class="r3h" hidden><span></span><button data-a="shapes"></button></div><div class="r3s" hidden><div><b></b><span></span></div><button data-a="l" aria-label="왼쪽으로 15도 돌리기">↺ 15°</button><button data-a="r" aria-label="오른쪽으로 15도 돌리기">↻ 15°</button><button data-a="down">내리기</button><button data-a="del">빼기</button></div>' +
      '<button data-v="all">방 전체</button><button data-v="m">선비의 눈</button><button data-v="w">여인의 눈</button><button data-v="near">기물 앞</button><button data-v="top">위에서</button><button data-a="names" aria-pressed="true">이름표</button><button data-a="full">크게 보기</button></div>';
    cv = host.querySelector('canvas'); tags = host.querySelector('.r3tags'); bar = host.querySelector('.r3b'); manTag = document.createElement('span'); tags.appendChild(manTag); [['win', '베란다 창'], ['kit', '부엌 쪽']].forEach(([k, n]) => { const t = sideTags[k] = document.createElement('span'); t.className = 'r3t sd'; t.textContent = n; t.hidden = true; tags.appendChild(t); });
    ren = new T.WebGLRenderer({ canvas: cv, antialias: true }); ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
    scene = new T.Scene(); scene.background = new T.Color(0xefe9db); cam = new T.PerspectiveCamera(38, 1, .05, 80);
    scene.add(new T.HemisphereLight(0xffffff, 0xd2ccc0, 2.1)); sun = new T.DirectionalLight(0xfffaf0, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4; scene.add(sun, sun.target);
    ring = new T.Mesh(new T.RingGeometry(.975, 1, 72), new T.MeshBasicMaterial({ color: INK, transparent: true, opacity: .45, depthWrite: false })); ring.geometry.rotateX(-Math.PI / 2); ring.visible = false; scene.add(ring);
    knob = host.querySelector('.r3k'); knob.addEventListener('pointerdown', knobDown); knob.addEventListener('pointermove', knobMove); knob.addEventListener('pointerup', knobUp); knob.addEventListener('pointercancel', knobUp);
    knob.addEventListener('keydown', e => { const a = { ArrowLeft: -15, ArrowRight: 15 }[e.key]; if (a) { e.preventDefault(); R().turn(a); } });
    const w = host.querySelector('.r3v'); w.addEventListener('pointerdown', down, true); w.addEventListener('wheel', e => { if (!walkIn) return moved(); e.preventDefault(); step(-Math.sign(e.deltaY) * Math.min(.25, Math.abs(e.deltaY) * .0025 + .03)); }, { passive: false });
    const tips = new Map(); let gap = 0; const span = () => { const [a, b] = [...tips.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, lift = e => { tips.delete(e.pointerId); gap = 0; };
    w.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { tips.set(e.pointerId, { x: e.clientX, y: e.clientY }); gap = tips.size === 2 ? span() : 0; } }, true);
    w.addEventListener('pointermove', e => { if (!tips.has(e.pointerId)) return; tips.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (walkIn && gap && tips.size === 2) { const g = span(); step((g - gap) * .005); gap = g; } });
    window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift); w.addEventListener('pointermove', moveP); w.addEventListener('pointerup', upP); w.addEventListener('pointercancel', upP);
    ctl = new T.OrbitControls(cam, cv); ctl.enableDamping = !still; ctl.dampingFactor = .12; limits(); ctl.addEventListener('change', ask);
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) return go(b.dataset.v); const a = b.dataset.a;
      if (a === 'names') { names = !names; b.setAttribute('aria-pressed', names); ask(); } else if (a === 'full') full(!host.classList.contains('full'));
      else if (a === 'shapes') { shapes = !shapes; try { localStorage.setItem('mokgagu_room_shapes', shapes ? '1' : '0'); } catch (x) {} sync(); }
      else if (a === 'del') R().remove(); else if (a === 'down') R().down(); else R().turn(a === 'r' ? 15 : -15);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && host.classList.contains('full')) full(false); });
    let was = 0;
    new ResizeObserver(() => { const W = w.clientWidth, H = w.clientHeight; if (!W || !H) return; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (view && Math.abs(cam.aspect - was) > .02) { if (walkIn && !tween) { cam.fov = cam.aspect < 1 ? 78 : 60; cam.updateProjectionMatrix(); } else go(view, true); } was = cam.aspect; ask(); }).observe(w);
  }
  window.MOKGAGU_3D = {
    open(el) { if (!host) setup(el); opened = true; sync(); },
    /* 켜 둔 동안 창밖이 시각을 따라간다 */
    close() { opened = false; if (host) full(false); },
    sync
  };
})();
