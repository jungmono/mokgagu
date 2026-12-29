/* 우리 집에 담기 — 도록 목록·사진 창·좋아요 모아보기에서 기물을 담아 room.html(우리 집에 놓아 보기)로 가져간다 (2026-12-22)
   · 목록과 좋아요: 사진 오른쪽 아래 집 단추. 사진 창: measure.js 의 「우리 집에 담기」.
   · 담은 것: localStorage mokgagu_room_basket = [{k:'도록/번호', n, u(작은 사진), w, d, h, est(어림값 있음), wait(아직 방에 안 놓음), seen(놓아 보기를 누름)}], 10점까지.
     열쇠(k)는 좋아요·기물 이야기의 cid 와 같다.
   · 담는 것은 반닫이(궤 포함)·장·농·탁자뿐(MONO 2026-12-22). 이름으로 가리는 규칙은 fits() 한 곳에.
   · 치수: 검색 색인(search.js) → 화면에 적힌 글 차례로 읽는다. 빠진 치수는 비슷한 기물의 가운데값을 넣어 두고 묻는다.
   · common.js 가 모든 도록에, room.html 은 직접 불러온다. 도자기에는 붙이지 않는다. */
(function () {
  if (window.MOKGAGU_BASKET) return;
  var d = document, KEY = 'mokgagu_room_basket', MAX = 10, ROOM = /\/room\.html$/.test(location.pathname), TOP = window.top === window;
  var SKIP = /^(dojagi|open|col)\//;   /* 도자기, 해외 박물관(대부분 도자기·다른 공예), 소장품(잠긴 사진 — 사진 창에서만) */
  var P = '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5', E = '"/>';
  var svg = function (p) { return '<svg class="hb-i" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
  var HOUSE = svg(P + 'M12 11.5v5M9.5 14h5' + E), OK = svg(P + 'M9 14.5l2.2 2.2L15.2 12' + E);
  var B = read(), painted = '';
  function read() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && x.k && x.w > 0 && x.d > 0; }) : []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(B)); } catch (e) {} changed(); }
  function changed() { paint(); d.dispatchEvent(new Event('mokgagu-basket')); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(k) { k = String(k || ''); return k.replace(/^[^\/]+\/(?=PS01)/, 'emuseum/'); }   /* e뮤지엄 기물은 어느 서가에서 담아도 하나로 */
  function get(k) { k = norm(k); return B.filter(function (x) { return x.k === k; })[0]; }
  /* 담을 수 있는 기물인가: 반닫이·궤 / 장(층장·머릿장·의걸이장·책장·찬장·약장) / 농 / 탁자(사방탁자·탁자장·찬탁·책탁).
     함·소반·서안·문갑·뒤주·책궤·문서궤, 애기장·휴대용 약장, 긴 변이 45cm에 못 미치는 작은 것은 뺀다 */
  function fits(name, size) {
    var s = String(name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[\s①-⑩\d~-]+$/, '').replace(/\s*(Set|세트|한 ?쌍|일괄|\d+점.*)\s*$/i, '').trim(), t = s.replace(/\s+/g, '');
    if (/애기|휴대용|소형|미니|모형|(연상|받침|함|감실|안장|담장)$/.test(t)) return false;
    var ok = /반닫이|반다지|[윗앞업]닫이$|살레$/.test(t) || /궤(짝)?$/.test(t) && !/(책|문서|서류|서|인|경|안|약|연장|찬|당주|회계)궤/.test(t) || /(농|장롱)$/.test(t) || /탁자|찬탁|책탁$/.test(t) ||
      /(층|머릿|머리|책|찬|약)장/.test(t) && !/문갑장$/.test(t) || /(^|\s)장$|(의걸이|의거리)$|(의걸이|옷|의|관복|양복|판복|버선|찻|이불|서랍|원앙|전주|통영|나전|자개|괴목|오동|먹감|용목|죽|화각|칠|무늬|문|화초|나비|공간|종이|한지|지|불경)장$/.test(s) && !/(문갑|뒤주)장$/.test(t);
    var o = ok && size && window.MOKGAGU_MEASURE && window.MOKGAGU_MEASURE.parse(size); return ok && !(o && o.h && Math.max(o.w, o.h) < 45);
  }
  function eul(s) { var c = String(s).slice(-1).charCodeAt(0) - 0xAC00; return c >= 0 && c <= 11171 ? (c % 28 ? '을' : '를') : '을(를)'; }

  var css = d.createElement('style');
  css.textContent = '.hb-i{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}' +
    '.hb-pin{position:absolute;right:6px;bottom:6px;z-index:5;width:36px;height:36px;border-radius:50%;border:1.5px solid #111;background:rgba(255,255,255,.94);color:#111;display:grid;place-items:center;cursor:pointer;box-sizing:border-box;-webkit-tap-highlight-color:transparent}.hb-pin::after{content:"";position:absolute;inset:-6px}.hb-pin[aria-pressed=true]{background:#111;color:#fff}' +
    '#hb-tray{position:fixed;left:12px;bottom:12px;z-index:2147482000;display:flex;align-items:center;gap:10px;background:#fff;color:#111;border:2px solid #111;border-radius:16px;padding:8px 10px;box-shadow:0 6px 18px rgba(0,0,0,.18);max-width:calc(100vw - 24px);box-sizing:border-box;font-family:"Noto Sans KR",system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}#hb-tray[hidden]{display:none}' +
    '#hb-tray .ths{display:flex;gap:9px;overflow-x:auto;min-width:0;padding:9px 9px 2px 0;margin-top:-9px;max-width:420px}#hb-tray .th{position:relative;flex:none}#hb-tray .th img{width:40px;height:40px;object-fit:cover;border-radius:8px;border:1px solid #e5e1da;display:block;background:#f1efea}' +
    '#hb-tray .th button{position:absolute;top:-9px;right:-9px;width:22px;height:22px;border-radius:50%;border:1.5px solid #111;background:#fff;color:#111;font-size:12px;line-height:1;padding:0;cursor:pointer}#hb-tray .th button::after{content:"";position:absolute;inset:-7px}' +
    '#hb-tray .tx{font-size:13px;font-weight:700;white-space:nowrap;flex:none}#hb-tray .x{display:block;border:0;background:none;color:#6b665e;font:inherit;font-weight:400;font-size:13px;text-decoration:underline;cursor:pointer;padding:6px 6px 4px 0}' +
    '.hb-go{font:inherit;font-size:14px;font-weight:800;border:1.5px solid #111;background:#111;color:#fff;border-radius:999px;padding:9px 16px;min-height:44px;cursor:pointer;white-space:nowrap;flex:none}.hb-go:disabled{background:#bdb8ae;border-color:#bdb8ae;cursor:default}' +
    '@media (max-width:720px){#hb-tray{bottom:68px;width:calc(100vw - 80px);max-width:330px;flex-wrap:wrap;gap:4px 8px}#hb-tray .ths{flex:1 0 100%}#hb-tray .hb-go{margin-left:auto}}' +
    '.hb-foot{flex:none;display:flex;align-items:center;gap:12px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #e5e1da;background:#fff;font-size:15px;font-weight:700}.hb-foot .hb-go{margin-left:auto}' +
    '#hb-ask{border:0;border-radius:14px;padding:16px;background:#fff;color:#111;width:min(420px,calc(100vw - 20px));box-sizing:border-box;max-height:calc(100dvh - 20px);overflow:auto;font:15px/1.6 "Noto Sans KR",system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;text-align:left}#hb-ask::backdrop{background:rgba(0,0,0,.6)}#hb-ask h2{margin:0 0 6px;font-size:19px}#hb-ask p{margin:0 0 8px}#hb-ask label{display:flex;align-items:center;gap:10px;margin:8px 0}#hb-ask label span:first-child{width:44px}#hb-ask input{font:inherit;font-size:16px;width:110px;min-height:46px;box-sizing:border-box;border:1.5px solid #bbb;border-radius:9px;padding:6px 10px;background:#fff;color:#111}#hb-ask input.est{border-style:dashed;border-color:#111}#hb-ask .bt{display:flex;gap:8px;margin-top:14px}#hb-ask .hb-no{background:#fff;color:#111}' +
    '#hb-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);background:#111;color:#fff;padding:10px 18px;border-radius:18px;font:14px/1.4 "Noto Sans KR",system-ui,sans-serif;z-index:2147483600;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;text-align:center;pointer-events:none}' +
    '#hb-room{width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:0;background:#fbf6ea}#hb-room[open]{display:flex;flex-direction:column}#hb-room .rb{flex:none;display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #e4e0d8;background:#fff;color:#111;font:700 16px "Noto Sans KR",system-ui,sans-serif}#hb-room .rb button{font:inherit;font-size:15px;border:1.5px solid #111;border-radius:999px;background:#fff;color:#111;min-height:44px;padding:0 18px;cursor:pointer}#hb-room iframe{flex:1;width:100%;border:0}' +
    '@media print{.hb-pin,#hb-tray{display:none!important}}';
  d.head.appendChild(css);

  /* 지금 맨 위에 떠 있는 창 안에 넣어야 가려지지 않는다 */
  function layer() { var a = d.querySelectorAll('dialog[open]:not(#hb-ask)'), c = d.querySelector('#lk-col.on'); return a[a.length - 1] || c || d.body; }
  var toastT;
  function say(t) {
    var e = d.getElementById('hb-toast'); if (!e) { e = d.createElement('div'); e.id = 'hb-toast'; e.setAttribute('role', 'status'); }
    e.textContent = t; layer().appendChild(e); clearTimeout(toastT); toastT = setTimeout(function () { e.remove(); }, 2000);
  }

  /* ───── 이름·치수 찾기 ───── */
  var loads = {};
  function js(src, has) { if (has()) return Promise.resolve(); return loads[src] = loads[src] || new Promise(function (ok, no) { var s = d.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { loads[src] = null; s.remove(); no(); }; d.head.appendChild(s); }); }
  var IX = null, STD = null;
  function index() {
    return Promise.all([js('search.js', function () { return window.SEARCH; }), js('measure.js?v=20261228', function () { return window.MOKGAGU_MEASURE; })]).then(function () {
      if (!IX) { IX = {}; window.SEARCH.forEach(function (r) { IX[norm(r.b + '/' + r.pid)] = r; }); }
    });
  }
  function std() { return STD ? Promise.resolve(STD) : fetch('std.json').then(function (r) { return r.json(); }).then(function (j) { return STD = j; }).catch(function () { return {}; }); }
  function kindIn(S, r) { return r && (S[r.b + ':' + r.n] || [])[0] || ''; }
  function mid(a) { a.sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
  /* 같은 종류에서 아는 치수가 가까운 것(15% 안)의 가운데값. 다섯 점이 안 되면 어림하지 않는다 */
  function guess(S, kind, have) {
    if (!kind) return null; var M = window.MOKGAGU_MEASURE, near = [];
    window.SEARCH.forEach(function (r) {
      if (kindIn(S, r) !== kind) return; var o = r.size && M.parse(r.size); if (!o || !o.w || !o.d || !o.h || o.round) return;
      if (have.w && Math.abs(o.w / have.w - 1) > .15 || have.h && !have.w && Math.abs(o.h / have.h - 1) > .15) return; near.push(o);
    });
    if (near.length < 5) return null;
    var g = { n: near.length, by: have.w ? '가로가 비슷한 ' : have.h ? '높이가 비슷한 ' : '', kind: kind };
    ['w', 'd', 'h'].forEach(function (k) { if (!have[k]) g[k] = mid(near.map(function (o) { return o[k]; })); });
    return g;
  }

  /* ───── 담기·빼기 ───── */
  var busy = {};
  function toggle(k, src) {
    k = norm(k); src = src || {};
    if (get(k)) { B = B.filter(function (x) { return x.k !== k; }); save(); say('담은 기물에서 뺐습니다'); return; }
    if (B.length >= MAX) { say('한 번에 ' + MAX + '점까지 담을 수 있습니다'); return; }
    if (busy[k]) return; busy[k] = 1;
    index().then(function () {
      var r = IX[k], M = window.MOKGAGU_MEASURE, size = r && r.size || src.size || '', name = (r && r.name || src.name || '기물').slice(0, 30), o = M.parse(size);
      if (!fits(name, size) && !fits(src.name, size)) { say(fits(name) ? '작은 기물이라 담지 않습니다' : '반닫이, 장, 농, 탁자만 담을 수 있습니다'); return; }
      if (!o && src.texts) src.texts.some(function (t) { var q = M.parse(t); if (q) { o = q; size = t; } return q; });
      var it = { k: k, n: name, u: src.u || '' };
      if (o && o.w && o.d && o.h) { put(it, o); return; }
      return std().then(function (S) {
        var kind = kindIn(S, r), have = o ? { w: o.w, d: o.d, h: o.h } : {};
        if (!kind && M.kindOf(name).k === 'pot') { say('도자기는 아직 담을 수 없습니다'); return; }
        if (!o) { var hs = String(size).match(/높이\s*\d+(?:\.\d+)?/g) || []; if (hs.length === 1) have.h = +hs[0].replace(/[^\d.]/g, ''); }
        ask(it, have, guess(S, kind, have), size);
      });
    }).catch(function () { say('치수 자료를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요'); }).then(function () { delete busy[k]; });
  }
  function put(it, s) {
    B = read(); if (get(it.k)) return; if (B.length >= MAX) { say('한 번에 ' + MAX + '점까지 담을 수 있습니다'); return; }
    B.push({ k: it.k, n: it.n, u: it.u, w: s.w, d: s.d, h: s.h, est: s.est ? 1 : 0, wait: 1 }); save(); say(it.n + eul(it.n) + ' 담았습니다. 모두 ' + B.length + '점');
  }
  function ask(it, have, g, size) {
    var old = d.getElementById('hb-ask'); if (old) old.remove();
    var F = [['w', '가로'], ['d', '깊이'], ['h', '높이']], a = d.createElement('dialog'); a.id = 'hb-ask'; a.setAttribute('data-noshare', ''); a.setAttribute('aria-label', '치수 넣기');
    a.innerHTML = '<h2>' + esc(it.n) + '</h2><p>자료에서 ' + F.filter(function (f) { return !have[f[0]]; }).map(function (f) { return f[1]; }).join(', ') + ' 치수를 찾지 못했습니다.</p>' + (size ? '<p>적힌 치수: ' + esc(String(size).replace(/cm\s*cm/g, 'cm')) + '</p>' : '') +
      '<p>' + (g ? '점선 칸은 ' + esc(g.by + g.kind + ' ' + g.n + '점') + '의 가운데값으로 어림했습니다. 아는 값이 있으면 수정해 주세요.' : '아는 치수를 넣어 주세요.') + '</p>' +
      F.map(function (f) { var v = have[f[0]] || g && g[f[0]] || '', e = !have[f[0]] && v; return '<label><span>' + f[1] + '</span><input type="number" inputmode="decimal" min="2" max="400" step="any" data-f="' + f[0] + '" value="' + v + '"' + (e ? ' class="est"' : '') + '><span>cm' + (e ? ' 어림' : '') + '</span></label>'; }).join('') +
      '<div class="bt"><button type="button" class="hb-go ok">이 치수로 담기</button><button type="button" class="hb-go hb-no">그만두기</button></div>';
    a.querySelector('.hb-no').onclick = function () { a.close(); };
    a.addEventListener('close', function (e) { e.stopPropagation(); a.remove(); });
    a.querySelector('.ok').onclick = function () {
      var s = {}, bad = null; a.querySelectorAll('input').forEach(function (i) { var v = +i.value; if (!(v >= 2 && v <= 400)) bad = bad || i; s[i.dataset.f] = v; });
      if (bad) { bad.focus(); bad.style.borderColor = '#d12b2b'; return; }
      s.est = g && F.some(function (f) { return g[f[0]] && s[f[0]] === g[f[0]]; }); a.close(); put(it, s);
    };
    layer().appendChild(a); a.showModal();
  }

  /* 카드에 적힌 이름과 치수 글 */
  function nameOf(c) { var n = c.querySelector('.nm,.lc-nm'), p = c.querySelector('.lk-cap'); return (n ? n.textContent : p && p.firstChild ? p.firstChild.textContent : c.getAttribute('aria-label') || '').trim(); }
  function sizes(c) { return [].map.call(c.querySelectorAll('span,.lc-ct'), function (s) { return s.childElementCount ? '' : s.textContent.split(' · ').filter(function (z) { return /\d/.test(z) && /높이|[×xX]/.test(z); })[0] || ''; }).filter(Boolean); }

  /* ───── 그리기 ───── */
  var CARDS = '[data-cid],#lk-col .lc-it[data-key]', tray;
  function paint() {
    d.querySelectorAll(CARDS).forEach(function (el) {
      if (el.tagName === 'DIALOG' || el.closest('#rv')) return;
      var k = el.dataset.cid || el.dataset.key, ph = el.querySelector('.ph,.lk-ph,.lc-ph'); if (!ph) return;
      var b = ph.querySelector(':scope > .hb-pin'); if (SKIP.test(k) || !get(k) && !fits(nameOf(el), sizes(el)[0])) { if (b) b.remove(); return; }   /* 전에 담아 둔 것은 뺄 수 있게 남긴다 */
      var on = !!get(k); if (b && b.getAttribute('aria-pressed') === String(on) && b.dataset.hb === k) return;
      if (!b) { b = d.createElement('span'); b.className = 'hb-pin'; b.setAttribute('role', 'button'); b.tabIndex = 0; ph.appendChild(b); }   /* 카드가 button 이라 안에는 span 으로 */
      b.dataset.hb = k; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? '우리 집에 담은 것 빼기' : '우리 집에 담기'); b.title = on ? '담은 것 빼기' : '우리 집에 담기'; b.innerHTML = on ? OK : HOUSE;
    });
    d.querySelectorAll('.hb-win').forEach(function (b) { win(b); });
    foot(); paintTray();
  }
  function foot() {   /* 좋아요 모아보기 아래 줄 */
    var p = d.querySelector('#lk-col.on .lc-panel'); if (!p || !p.querySelector('.lc-grid')) return;
    var f = p.querySelector('.hb-foot'), w = ROOM ? B.filter(function (x) { return x.wait; }).length : B.length;
    var h = '<span>' + (B.length ? B.length + '점 담음' : '집 단추로 골라 담으세요') + '</span><button type="button" class="hb-go" data-hbgo' + (w ? '' : ' disabled') + '>' + (ROOM ? '방에 놓기' + (w ? ' ' + w + '점' : '') : '우리 집에 놓기') + '</button>';
    if (!f) { f = d.createElement('div'); f.className = 'hb-foot'; p.appendChild(f); } if (f._h !== h) { f._h = h; f.innerHTML = h; }
  }
  function paintTray() {
    if (ROOM || !TOP) return; if (!tray) { tray = d.createElement('div'); tray.id = 'hb-tray'; tray.hidden = true; tray.setAttribute('role', 'region'); tray.setAttribute('aria-label', '우리 집에 담은 기물'); d.body.appendChild(tray); }
    /* 「놓아 보기」를 눌렀거나 이미 방에 놓은 것만 남으면 띄우지 않는다. 새로 담으면 다시 뜬다(MONO 2026-12-23) */
    var fresh = B.some(function (x) { return x.wait && !x.seen; }), sig = fresh + B.map(function (x) { return x.k; }).join('|');
    if (sig !== painted) { painted = sig; tray.hidden = !fresh;
      tray.innerHTML = '<div class="ths">' + B.map(function (x) { return '<span class="th" title="' + esc(x.n) + '"><img src="' + esc(x.u) + '" alt="' + esc(x.n) + '" referrerpolicy="no-referrer"><button type="button" data-hb="' + esc(x.k) + '" aria-label="' + esc(x.n) + ' 빼기">×</button></span>'; }).join('') + '</div><div class="tx">우리 집에 ' + B.length + '점<button type="button" class="x" data-hbclr>비우기</button></div><button type="button" class="hb-go" data-hbgo>놓아 보기</button>'; }
    /* 비교 띠가 떠 있으면 그 위로 올라간다 */
    var c = d.getElementById('cmp-tray'), up = c && c.style.display !== 'none' && c.offsetHeight ? Math.round(innerHeight - c.getBoundingClientRect().top + 8) + 'px' : ''; if (tray.style.bottom !== up) tray.style.bottom = up;
  }

  /* ───── 사진 창 단추 (measure.js 가 자리를 만든다) ───── */
  function win(b) { var on = !!get(b.dataset.hb), h = (on ? OK : HOUSE) + '<span>' + (on ? '담았습니다' : '우리 집에 담기') + '</span>', go = b.parentNode.querySelector('.hb-see'); b.setAttribute('aria-pressed', on); if (b._h !== h) { b._h = h; b.innerHTML = h; }
    if (go) { go.hidden = !B.length; var t = '놓아 보기 ' + B.length + '점'; if (go.textContent !== t) go.textContent = t; } }
  function thumb(k, dlg) {
    var i, a = d.querySelectorAll('[data-cid],.lc-it[data-key]');
    for (i = 0; i < a.length; i++) if (a[i].tagName !== 'DIALOG' && norm(a[i].dataset.cid || a[i].dataset.key) === norm(k)) { var m = a[i].querySelector('img'); if (m && m.getAttribute('src')) return /overseaschf/.test(m.src) ? m.dataset.okchf || '' : m.getAttribute('src'); }
    var im = dlg && dlg.querySelector('#v-main img,img'); if (!im) return '';
    if (/^(data|blob):/.test(im.src)) { try { var r = Math.min(1, 200 / Math.max(im.naturalWidth, im.naturalHeight)), c = d.createElement('canvas'); c.width = im.naturalWidth * r; c.height = im.naturalHeight * r; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .7); } catch (e) { return ''; } }
    return /overseaschf/.test(im.src) ? im.dataset.okchf || '' : im.getAttribute('src') || '';
  }

  /* ───── 방 열기 ───── */
  function open() {
    if (ROOM) { d.dispatchEvent(new Event('mokgagu-basket-go')); return; }
    var lc = d.querySelector('#lk-col.on .lc-x'); if (lc) lc.click();   /* 좋아요 창은 다른 것을 모두 가리므로 먼저 닫는다 */
    B.forEach(function (x) { x.seen = 1; }); save();   /* 떠 있는 창을 닫는다 */
    var x = d.getElementById('hb-room');
    if (!x) {
      x = d.createElement('dialog'); x.id = 'hb-room'; x.setAttribute('data-noshare', ''); x.setAttribute('aria-label', '우리 집에 놓아 보기');
      x.innerHTML = '<div class="rb"><span>우리 집에 놓아 보기</span><button type="button">닫기</button></div><iframe title="우리 집에 놓아 보기"></iframe>';
      x.querySelector('button').onclick = function () { x.close(); };
      x.addEventListener('close', function () { x.querySelector('iframe').src = 'about:blank'; B = read(); changed(); }); d.body.appendChild(x);
    }
    x.querySelector('iframe').src = 'room.html?embed=1'; if (!x.open) x.showModal();
  }

  /* 누르기: 카드가 받기 전에 먼저 */
  function press(e) {
    var t = e.target.closest && e.target.closest('.hb-pin,[data-hbgo],[data-hbclr],#hb-tray [data-hb]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.hasAttribute('data-hbgo')) return open(); if (t.hasAttribute('data-hbclr')) { B = []; save(); return; }
    if (!t.classList.contains('hb-pin')) return toggle(t.dataset.hb);
    var c = t.closest('[data-cid],[data-key]'), im = c.querySelector('img');
    toggle(t.dataset.hb, { u: im && im.getAttribute('src'), name: nameOf(c), texts: sizes(c) });
  }
  d.addEventListener('click', press, true);
  d.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('hb-pin')) press(e); }, true);

  var tm = 0;
  function start() {
    paint(); new MutationObserver(function () { if (!tm) tm = setTimeout(function () { tm = 0; paint(); }, 60); }).observe(d.body, { childList: true, subtree: true });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { B = read(); changed(); } });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { B = read(); changed(); } });
  }
  window.MOKGAGU_BASKET = {
    list: function () { return B; }, get: get, fits: fits, toggle: toggle, save: save, paint: paint, say: say, open: open,
    close: function () { var x = d.getElementById('hb-room'); if (x) x.close(); },
    /* 사진 창에 단추 두 개를 놓는다. ctx = {name, size, kind} */
    winRow: function (row, k, ctx) {
      if (/^(dojagi|open)\//.test(k) || !get(k) && !fits(ctx.name, ctx.size)) return; var b = d.createElement('button'), g = d.createElement('button'); b.type = g.type = 'button'; b.className = 'mz-btn hb-win'; g.className = 'mz-btn hb-see'; b.dataset.hb = k;
      b.onclick = function (e) { e.stopPropagation(); toggle(k, { name: ctx.name, size: ctx.size, u: thumb(k, row.closest('dialog')) }); }; g.onclick = function (e) { e.stopPropagation(); open(); };
      row.appendChild(b); row.appendChild(g); win(b);
    }
  };
  if (d.body) start(); else d.addEventListener('DOMContentLoaded', start);
})();
