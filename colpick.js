/* 손님이 첫 화면에서 「소장품」을 누르면 공개한 기물만 작은 창으로 보여 준다 (2026-12-29)
   - 가족 암호를 넣어 둔 기기는 전처럼 소장품 화면으로 간다(「벗으로 보는 중」이면 손님과 같다).
   - 기물을 누르면 사진 창(collection.html?embed=1&pick=1)이 그 위에 뜨고, 닫으면 고르는 창으로 돌아온다. */
(function () {
  if (window.MOKGAGU_COLPICK || document.documentElement.classList.contains('emb')) return;
  var API = 'https://script.google.com/macros/s/AKfycbyQoDpYNaIA034Inb2J-SaW5-dhstcZQBJWOug7FxJKnP-evddQtprYUontg5GlSvkyBA/exec';
  var box = null, fr = null, timer = 0, req = null, last = null;
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  /* 「벗으로 보는 중」이면 가족 암호가 있는 기기라도 손님과 똑같이 본다 (2026-12-29) */
  function beot() { try { return (ls('mokgagu_lk_shared') === '1' ? sessionStorage.getItem('mokgagu_lk_who_s') : ls('mokgagu_cm_who')) === '벗'; } catch (e) { return false; } }
  function fam() { return !beot() && (!!ls('mokgagu_study_pw') || (ls('mokgagu_cm_fam') === '1' && !!ls('mokgagu_cm_code'))); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load() {
    if (!req) req = fetch(API, { method: 'POST', body: JSON.stringify({ action: 'cpub' }) }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.pub || !Array.isArray(j.list)) throw new Error('list');
      /* 안궤는 소장품 화면처럼 맨 앞에 */
      var L = j.list.filter(function (x) { return /언양|안궤/.test(x.name); }).concat(j.list.filter(function (x) { return !/언양|안궤/.test(x.name); }));
      try { sessionStorage.setItem('mokgagu_pub', JSON.stringify(L)); } catch (e) {}
      L.priv = typeof j.priv === 'number' ? j.priv : null;
      return L;
    }).catch(function (e) { req = null; throw e; });
    return req;
  }
  var css = document.createElement('style');
  css.textContent = '#cpk{position:fixed;inset:0;z-index:2147482000;background:rgba(20,20,24,.58);display:grid;place-items:center;padding:16px}' +
    '#cpk .bx{position:relative;background:#fff;color:#1d1b18;border-radius:18px;width:min(560px,100%);max-height:90vh;overflow:auto;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.3);outline:none}' +
    '#cpk h3{margin:0 44px 16px 0;font-size:22px;font-weight:900;letter-spacing:-.03em}' +
    '#cpk .x{position:absolute;right:14px;top:14px;width:38px;height:38px;border-radius:50%;border:1px solid #d9d4cc;background:#fff;color:#1d1b18;font:inherit;font-size:16px;cursor:pointer}' +
    '#cpk .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:14px}' +
    '#cpk .c{width:100%;max-width:280px;justify-self:center;font:inherit;color:inherit;text-align:left;background:#fff;border:1px solid #e6e1d9;border-radius:14px;padding:0;overflow:hidden;cursor:pointer}' +
    '#cpk .c:hover{box-shadow:0 8px 22px rgba(0,0,0,.12)}#cpk .c:focus-visible,#cpk .x:focus-visible{outline:3px solid #1d1b18;outline-offset:2px}' +
    '#cpk .p{display:grid;place-items:center;aspect-ratio:1;background:#f6f4f0}#cpk .p img{width:100%;height:100%;object-fit:contain;display:block;min-height:0}#cpk .p img.none{width:46%;opacity:.25}' +
    '#cpk .c b{display:block;padding:10px 12px 12px;font-size:16px;font-weight:900}' +
    '#cpk .n{margin:16px 0 0;text-align:center;font-size:14px;color:#7a736a}#cpk .n b{color:#1d1b18}' +
    '#cpk .m{margin:0;padding:34px 0;text-align:center;color:#7a736a}' +
    '#cpk-f{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147482001;background:transparent;color-scheme:normal;opacity:0}#cpk.ld .g{opacity:.45;pointer-events:none}';
  document.head.appendChild(css);
  function draw(L) {
    if (!box) return; var b = box.querySelector('.b');
    b.innerHTML = L.length ? '<div class="g">' + L.map(function (x) {
      var p = (x.photos || [])[0], s = p && /^data:image\/jpeg;base64,[\w+\/=]+$/.test(p.s || '') ? p.s : '';
      return '<button type="button" class="c" data-id="' + esc(x.id) + '"><span class="p"><img ' + (s ? 'src="' + s + '"' : 'class="none" src="mark_angwe.png"') + (!s && p ? ' data-t="' + esc(p.t || p.f) + '"' : '') + ' alt=""></span><b>' + esc(x.name) + '</b></button>';
    }).join('') + '</div>' : '<p class="m">아직 공개한 소장품이 없어요.</p>';
    if (L.priv != null) b.insertAdjacentHTML('beforeend', '<p class="n">공개 <b>' + L.length + '</b>점 · 비공개 <b>' + L.priv + '</b>점</p>');
    /* 선명한 작은 사진으로 바꾼다 */
    var ids = L.map(function (x) { var p = (x.photos || [])[0]; return p ? p.t || p.f : ''; });
    for (var i = 0; i < ids.length; i += 6) (function (at, part) {
      var want = part.filter(Boolean); if (!want.length) return;
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'cimgs', ids: want }) }).then(function (r) { return r.json(); }).then(function (j) {
        if (!box || !j || !j.imgs) return; var im = box.querySelectorAll('.p img');
        part.forEach(function (id, k) { var o = j.imgs[id]; if (o && im[at + k]) { im[at + k].className = ''; im[at + k].src = 'data:' + (/^image\/[\w+.-]+$/.test(o.type) ? o.type : 'image/jpeg') + ';base64,' + o.data; } });
      }).catch(function () {});
    })(i, ids.slice(i, i + 6));
  }
  function open() {
    if (box) return;
    last = document.activeElement;
    box = document.createElement('div'); box.id = 'cpk';
    box.innerHTML = '<div class="bx" role="dialog" aria-modal="true" aria-label="거믄 · 힌의 소장품" tabindex="-1"><h3>거믄 · 힌의 소장품</h3><button type="button" class="x" aria-label="닫기">✕</button><div class="b"><p class="m">불러오는 중…</p></div></div>';
    document.body.appendChild(box); document.documentElement.style.overflow = 'hidden'; box.firstChild.focus();
    history.pushState({ mkpick: 1 }, '', location.href);
    box.addEventListener('click', function (e) {
      var c = e.target.closest('.c');
      if (c) see(c.dataset.id); else if (e.target === box || e.target.closest('.x')) history.back();
    });
    load().then(draw, function () { if (box) box.querySelector('.b').innerHTML = '<p class="m">불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</p>'; });
  }
  function see(id) {
    if (fr) return; box.classList.add('ld');
    fr = document.createElement('iframe'); fr.id = 'cpk-f'; fr.title = '소장품 사진'; fr.src = 'collection.html?embed=1&pick=1#open=' + encodeURIComponent(id);
    fr.style.pointerEvents = 'none'; document.body.appendChild(fr); history.pushState({ mkpick: 2 }, '', location.href);
    var n = 0, f = fr;
    timer = setInterval(function () {   // 사진 창이 열리면 보여 준다. 20초가 지나도 안 열리면 고르는 창으로 되돌린다
      var d = null; try { d = f.contentDocument.querySelector('dialog[open]'); } catch (e) {}
      if (d) { clearInterval(timer); f.style.opacity = '1'; f.style.pointerEvents = ''; box.firstChild.style.visibility = 'hidden'; f.focus(); }
      else if (++n === 200) { clearInterval(timer); history.back(); }
    }, 100);
  }
  function unsee() { clearInterval(timer); if (fr) fr.remove(); fr = null; if (box) { box.classList.remove('ld'); box.firstChild.style.visibility = ''; box.firstChild.focus(); } }
  function close() { unsee(); if (box) box.remove(); box = null; document.documentElement.style.overflow = ''; if (last && last.focus) last.focus(); }
  window.addEventListener('popstate', function () { if (fr) unsee(); else if (box) close(); });
  window.addEventListener('message', function (e) { if (fr && e.origin === location.origin && e.source === fr.contentWindow && e.data === 'mokgagu-see-close') history.back(); });
  document.addEventListener('keydown', function (e) {
    if (!box) return;
    if (e.key === 'Escape') { e.preventDefault(); history.back(); return; }
    if (e.key === 'Tab' && !fr) {   // 창 안에서만 옮겨 다니게
      var F = box.querySelectorAll('button,a'), a = document.activeElement;
      if (e.shiftKey && (a === F[0] || a === box.firstChild)) { e.preventDefault(); F[F.length - 1].focus(); } else if (!e.shiftKey && a === F[F.length - 1]) { e.preventDefault(); F[0].focus(); }
    }
  });
  function link(e) { var a = e.target.closest && e.target.closest('a[href="collection.html"]'); return a && !fam() ? a : null; }
  document.addEventListener('pointerover', function (e) { if (link(e)) load().catch(function () {}); });   // 가리키는 순간부터 미리 받는다
  document.addEventListener('click', function (e) {
    if (!link(e) || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); open();
  });
  window.MOKGAGU_COLPICK = open;
  /* 소장품 주소로 바로 들어온 손님은 첫 화면의 이 창으로 보낸다(index.html#own) */
  if (location.hash === '#own') { history.replaceState(null, '', location.pathname + location.search); open(); }
})();
