/* 기물 나란히 비교 (최대 5점) — 모든 페이지 공통.
   · 기물 사진 창에 「비교에 담기」 단추를 단다 (공유 단추 옆).
   · 담은 기물은 이 기기에 기억하고, 화면 아래 작은 띠에 보여 준다. 「비교하기」는 compare.html. */
(function () {
  if (window.MOKGAGU_CMP) return;
  var KEY = 'mokgagu_cmp', MAX = 5;
  var path = location.pathname.split('/').pop();
  /* 비교 목록은 기기마다 따로. 가족 기기에서 「벗으로 보는 중」이면 거믄·힌의 목록과 섞이지 않게 다른 칸을 쓰고, 손님·벗에게는 소장품(col/)을 빼고 보인다 (2026-12-30) */
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function beot() { try { return (ls('mokgagu_lk_shared') === '1' ? sessionStorage.getItem('mokgagu_lk_who_s') : ls('mokgagu_cm_who')) === '벗'; } catch (e) { return false; } }
  function famDev() { return !!ls('mokgagu_study_pw') || (ls('mokgagu_cm_fam') === '1' && !!ls('mokgagu_cm_code')); }
  function mine() { return famDev() && !beot(); }
  function key() { return famDev() && beot() ? KEY + '_beot' : KEY; }
  function load() { try { var a = JSON.parse(ls(key()) || '[]'), m = mine(); return Array.isArray(a) ? a.filter(function (x) { return m || String(x.k).indexOf('col/') !== 0; }).slice(0, MAX) : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(key(), JSON.stringify(a)); } catch (e) {} }
  var api = window.MOKGAGU_CMP = { list: load, max: MAX, remove: function (k) { save(load().filter(function (x) { return x.k !== k; })); paint(); }, clear: function () { save([]); paint(); } };

  var css = document.createElement('style');
  css.textContent =
    '#cmp-tray{position:fixed;left:12px;bottom:12px;z-index:2147482000;display:none;align-items:center;gap:8px;background:#fff;border:2px solid #111;border-radius:16px;padding:8px 10px;box-shadow:0 6px 18px rgba(0,0,0,.18);max-width:calc(100vw - 24px);font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
    '#cmp-tray .th{position:relative;width:40px;height:40px;flex:none}#cmp-tray .th img{width:40px;height:40px;object-fit:cover;border-radius:8px;border:1px solid #e5e1da;display:block}' +
    '#cmp-tray .th button{position:absolute;top:-9px;right:-9px;width:22px;height:22px;border-radius:50%;border:1.5px solid #111;background:#fff;font-size:12px;line-height:1;padding:0;cursor:pointer}#cmp-tray .th button::after{content:"";position:absolute;inset:-8px}' +
    '#cmp-tray .tx{font-size:13px;color:#6b665e;white-space:nowrap}#cmp-tray .tx b{color:#111;font-size:13px;display:block}' +
    '#cmp-tray a.go{background:#111;color:#fff;border-radius:999px;padding:8px 14px;font-weight:800;font-size:13px;text-decoration:none;white-space:nowrap}' +
    '#cmp-tray a.go.off{background:#bdb8ae;pointer-events:none}' +
    '#cmp-tray .x{border:0;background:none;color:#6b665e;font-size:13px;text-decoration:underline;cursor:pointer;padding:12px 6px;font-family:inherit;white-space:nowrap;flex:none}' +
    '#cmp-tray .ths{display:flex;gap:8px;flex:none}#cmp-tray a.go{flex:none}' +
    '@media (max-width:720px){#cmp-tray{bottom:68px;width:calc(100vw - 80px);max-width:330px;flex-wrap:wrap;gap:8px 8px;padding:10px 10px 6px}#cmp-tray .ths{flex:1 0 100%;gap:12px}#cmp-tray .th,#cmp-tray .th img{width:36px;height:36px}#cmp-tray .tx{font-size:0;margin-right:auto}#cmp-tray .tx b{font-size:13px}#cmp-tray a.go{padding:10px 14px}#cmp-tray .x{padding:10px 4px}}' +
    '#cmp-toast{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);background:#111;color:#fff;padding:9px 16px;border-radius:999px;font-size:13px;z-index:2147483600;font-family:inherit}';
  document.head.appendChild(css);

  function say(t) { var d = document.createElement('div'); d.id = 'cmp-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1800); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* 검색 색인(search.js)은 필요할 때만 불러온다 */
  var idxP = null;
  function loadIdx() {
    if (window.SEARCH) return Promise.resolve();
    if (!idxP) idxP = new Promise(function (ok) { var s = document.createElement('script'); s.src = 'search.js'; s.onload = ok; s.onerror = function () { idxP = null; ok(); }; document.head.appendChild(s); });
    return idxP;
  }
  /* 지금 사진 창이 보여 주는 기물: 큰 사진(…/photos/<도록>/<번호>.jpg)이거나 작은 사진(thumbs/<도록>/<순번>.jpg) 주소에서 읽는다 */
  function parse(dlg) {
    if (dlg.id === 'vw' && window.MOKGAGU_COLCUR) { var x = window.MOKGAGU_COLCUR(); return x ? { col: x, pid: String(x.id), b: 'col', u: '' } : null; }
    if (dlg.id === 'hv' && window.MOKGAGU_HPCUR) { var h = window.MOKGAGU_HPCUR(); return h ? { hp: h.o, pid: h.pid, b: 'hpt', u: h.u } : null; }
    var ims = dlg.querySelectorAll('img'), th = null;
    for (var i = 0; i < ims.length; i++) {
      var src = ims[i].currentSrc || ims[i].src || '', m = src.match(/\/photos\/([^\/]+)\/([^\/?#]+)\.jpg/);
      if (m) return { b: m[1], pid: decodeURIComponent(m[2]), u: src };
      var t = src.match(/\/thumbs\/([^\/]+)\/(\d+)\.jpg/);
      if (t && !th) th = { b: t[1], n: +t[2], u: src };
    }
    return th;
  }
  function resolve(c) {
    if (!c || c.pid) return Promise.resolve(c);
    return loadIdx().then(function () {
      var r = (window.SEARCH || []).filter(function (x) { return x.b === c.b && +x.n === c.n; })[0];
      return r ? { b: c.b, pid: String(r.pid), u: c.u } : null;
    });
  }
  function current(dlg) {   /* 이미 알 수 있으면 바로(동기) */
    var c = parse(dlg); if (!c) return null; if (c.pid) return c;
    if (window.SEARCH) { var r = window.SEARCH.filter(function (x) { return x.b === c.b && +x.n === c.n; })[0]; return r ? { b: c.b, pid: String(r.pid), u: c.u } : null; }
    return c;
  }
  window.MOKGAGU_WHO = function (dlg) { return resolve(parse(dlg)); };
  function nameOf(dlg) {
    var e = dlg.querySelector('#d-info h1,#d-info h2,#d-info h3,#d-info b,#d-info strong,h1,h2,h3,.d-name,.d-title');
    return (e && e.textContent.trim().split('\n')[0]) || '';
  }
  function has(k) { return load().some(function (x) { return x.k === k; }); }

  /* 창 단추 공통 모양(common.js 의 MOKGAGU_WB) */
  function btnHtml(on) { var W = window.MOKGAGU_WB; return W ? W.html(on ? 'check' : 'scale', on ? '담김' : '비교') : (on ? '✓ 담김' : '비교'); }
  function attach(dlg) {
    if (path === 'compare.html') return;
    if (dlg.id === 'lk-who' || dlg.hasAttribute('data-noshare')) { var o = dlg.querySelector('.cmpbtn'); if (o) o.remove(); return; }   /* 「누구세요?」 같은 안내 창에는 비교 단추를 붙이지 않는다 */
    var b = dlg.querySelector('.cmpbtn');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'cmpbtn wb'; b.innerHTML = btnHtml(false);
      b.onclick = function (ev) {
        ev.stopPropagation();
        resolve(parse(dlg)).then(function (c) {
          if (!c || !c.pid) { say('이 기물은 사진이 없어 비교에 담을 수 없어요'); return; }
          var k = c.b + '/' + c.pid, a = load();
          if (has(k)) { a = a.filter(function (x) { return x.k !== k; }); save(a); say('비교에서 뺐어요'); }
          else {
            if (a.length >= MAX) { say('비교는 ' + MAX + '점까지예요. 띠에서 하나를 빼 주세요'); return; }
            var ent = { k: k, n: nameOf(dlg), u: c.u };
            if (c.b === 'col') { var x = window.MOKGAGU_COLCUR(), im = dlg.querySelector('#v-main img');
              ent.rec = { name: x.name, kind: x.kind || '', era: x.era || '', size: x.size || '', wood: x.wood || '', owner: '우리 소장품', cat: '우리 소장품' };
              try { var cv = document.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight, r = Math.min(1, 220 / Math.max(w, h)); cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); ent.u = cv.toDataURL('image/jpeg', .7); } catch (e) { ent.u = ''; } }
            if (c.b === 'hpt') { var hh = window.MOKGAGU_HPCUR().o; ent.rec = { name: hh.n, kind: '', era: hh.e || '', size: hh.s || '', wood: '', owner: hh.h || '', cat: '국가유산포털 목가구' }; }
            a.push(ent); save(a); say(a.length + '점 담았어요' + (a.length > 1 ? ' — 아래 「비교하기」' : ''));
          }
          paint(); sync(dlg);
        });
      };
      dlg.appendChild(b);
    }
    sync(dlg);
  }
  function sync(dlg) {
    var b = dlg.querySelector('.cmpbtn'); if (!b) return;
    var s = dlg.querySelector('.shr'); b.style.left = s ? (s.offsetLeft + s.offsetWidth + 6) + 'px' : '8px';
    var p = parse(dlg), c = current(dlg), on = c && c.pid && has(c.b + '/' + c.pid);
    if (p && !p.pid && !window.SEARCH) loadIdx().then(function () { sync(dlg); });
    b.className = 'cmpbtn wb' + (on ? ' on' : ''); b.innerHTML = btnHtml(on);
    b.style.display = p ? '' : 'none';
  }
  function scan() { document.querySelectorAll('dialog[open]').forEach(attach); }
  new MutationObserver(function () { scan(); }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['open', 'src'] });
  document.addEventListener('DOMContentLoaded', function () { scan(); setTimeout(scan, 600); });
  document.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG') { var d = t.closest && t.closest('dialog[open]'); if (d) sync(d); } }, true);

  var tray, fillTried = false;
  function paint() {
    if (path === 'compare.html') return;
    var a = load();
    if (!tray) { tray = document.createElement('div'); tray.id = 'cmp-tray'; tray.setAttribute('role', 'region'); tray.setAttribute('aria-label', '비교에 담은 기물'); document.body.appendChild(tray); }
    if (!a.length) { tray.style.display = 'none'; return; }
    /* 통계의 「다시 비교하기」로 담긴 것은 사진 주소·이름이 비어 있으니 색인에서 채운다 */
    if (a.some(function (x) { return !x.u && x.k.indexOf('col/') !== 0; }) && !fillTried) {
      fillTried = true;
      loadIdx().then(function () {
        var by = {}; (window.SEARCH || []).forEach(function (r) { by[r.b + '/' + r.pid] = r; });
        var b = load().map(function (x) { var r = by[x.k]; if (r && !x.u) { x.u = (/^(nfm|gjfolk|dgu|yecheon|sokcho|miribeol|andong|jeonjudae|busancity|wonjuemu|sangju|gimhae|namgaram|bupyeong|gyeongun|tongyeong|ulsan|snu|cheonan|dolmun|gwangju|gbforest|sooltema|jnagri|busanpo|jejufolk|nmdaegu|songpa|hwaseong|cwfolk|chuncheon|samcheok|sosu|nmjeonju|hanbat|ojukheon|nmjeju|dgcity|daegwallyeong|eunpyeong|haenyeo|unjoru|jeonjuhist|dgmodern|hanlim|cheongsong|yeungnam|sookmyung|dgedu|yeongcheon|changnyeong|ghfolk|masan|miryang|nmjinju|onyang|silpae|sopum)$/.test(r.b) ? 'thumbs/emu/' + r.pid + '.jpg' : 'thumbs/' + r.b + '/' + r.n + '.jpg'); if (!x.n) x.n = r.name || ''; } return x; });
        save(b); fillTried = false; if (!b.some(function (x) { return !x.u && x.k.indexOf('col/') !== 0; })) paint();
      });
    }
    tray.style.display = 'flex';
    tray.innerHTML = '<span class="ths">' + a.map(function (x) { return '<span class="th" title="' + esc(x.n) + '"><img src="' + esc(x.u) + '" alt="' + esc(x.n) + '"><button type="button" data-rm="' + esc(x.k) + '" aria-label="' + esc(x.n) + ' 빼기">×</button></span>'; }).join('') + '</span>' +
      '<span class="tx"><b>' + a.length + '/' + MAX + '점</b>비교에 담음</span>' +
      '<a class="go' + (a.length < 2 ? ' off' : '') + '" href="compare.html" target="_blank" rel="noopener">' + (a.length < 2 ? '2점부터' : '비교하기') + '</a><button type="button" class="x" data-clr="1">비우기</button>';
  }
  /* 「비교하기」를 누르면 (고르지 않은 손님은 「벗」으로) 무엇을 비교했는지 통계에 남긴다 */
  function logCmp() {
    try {
      var L = window.MOKGAGU_LIKES, a = load(); if (!L || !L.me || !L.post || a.length < 2) return;
      var w = L.me() || '벗'; if (w !== '거믄' && w !== '힌' && w !== '벗') return;
      var keys = a.map(function (x) { return x.k; }).join(' '), S = JSON.parse(sessionStorage.getItem('mokgagu_cmp_seen') || '{}'), sk = w + '|' + keys;
      if (S[sk]) return; S[sk] = 1; sessionStorage.setItem('mokgagu_cmp_seen', JSON.stringify(S));
      L.post({ action: 'log', who: w, kind: 'compare', cid: keys, q: a.map(function (x) { return (x.n || '').slice(0, 14); }).join(' | '), page: path || 'index.html' });
    } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#cmp-tray a.go')) logCmp();
    var r = e.target.closest && e.target.closest('[data-rm]'); if (r) { api.remove(r.getAttribute('data-rm')); scan(); return; }
    if (e.target.closest && e.target.closest('[data-clr]')) { api.clear(); scan(); }
  });
  window.addEventListener('mokgagu-who', function () { paint(); scan(); });
  window.addEventListener('storage', function (e) { if (e.key === key()) { paint(); scan(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
