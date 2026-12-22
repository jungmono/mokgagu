/* 거믄에게 한마디 — 2026-12-20
   - 첫 화면(index.html) 왼쪽 아래에 「거믄에게 한마디」 단추: 이름(선택)과 내용만 받는다
   - 모든 도록의 기물 사진 창(dialog[data-cid])에 「이 기물 정정 제보」 단추: 어느 기물인지 저절로 붙는다
   - 저장: 시트 스크립트 action=say → 시트 '한마디' 탭. 읽기는 가족만(action=says), 통계 화면의 「거믄에게 온 글」
   comments.js 가 불러온다(기물 이야기가 붙는 모든 화면). */
(function () {
  if (window.MOKGAGU_SAY) return;
  var API = 'https://script.google.com/macros/s/AKfycbyQoDpYNaIA034Inb2J-SaW5-dhstcZQBJWOug7FxJKnP-evddQtprYUontg5GlSvkyBA/exec';
  var d = document, P = location.pathname.split('/').pop() || 'index.html';
  var KINDS = ['이름·분류', '지역', '시대', '크기·재질', '사진', '기타'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var MAIL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';

  var css = d.createElement('style');
  css.textContent = [
    '.say-fab{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));z-index:950;display:inline-flex;align-items:center;gap:7px;font:700 14px/1 "Noto Sans KR",system-ui,sans-serif;color:#111;background:#fff;border:1.5px solid #111;border-radius:999px;padding:0 14px;min-height:44px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.14)}',
    '.say-fab:hover,.say-fab:focus-visible{background:#111;color:#fff}',
    '@media (max-width:640px){.say-fab{font-size:13px;padding:0 12px;gap:5px;min-height:40px}.say-fab .lg{display:none}}',
    'html.emb .say-fab,html.solo .say-fab{display:none}',
    '.say-fix{display:inline-flex;align-items:center;gap:6px;margin-top:14px;font-family:inherit;font-size:14px;font-weight:700;line-height:1.2;color:#111;background:#fff;border:1.5px dashed #111;border-radius:10px;padding:9px 14px;min-height:44px;cursor:pointer}',
    '.say-fix:hover{border-style:solid}',
    '.say-back{display:inline-flex;align-items:center;margin-top:14px;font-family:inherit;font-size:14px;font-weight:700;line-height:1.2;color:#fff;background:#1d1b18;border:1.5px solid #1d1b18;border-radius:10px;padding:9px 14px;min-height:44px;cursor:pointer;text-decoration:none}',
    '.say-gap{margin-left:12px!important}',
    '.say-ov{position:fixed;inset:0;z-index:2147483600;background:rgba(20,20,24,.55);display:flex;align-items:center;justify-content:center;padding:3vh 3vw;visibility:visible}',
    '.say-ov[hidden]{display:none!important}',
    '.say-dlg{background:#fff;border-radius:18px;width:min(460px,94vw);max-height:92vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3);color:#1f2433;font-family:"Noto Sans KR",system-ui,sans-serif;text-align:left}',
    '.say-ov *{visibility:visible}',
    '.say-dlg .sh{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 12px 20px;border-bottom:1px solid #e6e8f0}',
    '.say-dlg .sh b{font-size:18px;font-weight:900;letter-spacing:-.03em}',
    '.say-dlg .sx{font:inherit;font-size:22px;background:none;border:none;cursor:pointer;width:44px;height:44px;color:#111}',
    '.say-dlg form{padding:16px 20px 20px;display:grid;gap:12px}',
    '.say-dlg label{font-size:14px;font-weight:700;display:grid;gap:5px}',
    '.say-dlg label small{font-weight:400;color:#6b7183}',
    '.say-dlg input,.say-dlg textarea,.say-dlg select{font:inherit;font-size:16px;border:1px solid #d8dbe4;border-radius:10px;padding:10px 12px;width:100%;box-sizing:border-box;color:#1f2433;background:#fff}',
    '.say-dlg input:focus,.say-dlg textarea:focus,.say-dlg select:focus{outline:2px solid #111;border-color:#111}',
    '.say-dlg textarea{min-height:130px;resize:vertical}',
    '.say-dlg .ref{background:#f9f4e6;border:1px solid #d9cfb4;border-radius:10px;padding:8px 12px;font-size:14px}',
    '.say-dlg .go{font:inherit;font-weight:900;font-size:16px;background:#111;color:#fff;border:none;border-radius:12px;min-height:48px;cursor:pointer}',
    '.say-dlg .go:disabled{opacity:.5;cursor:default}',
    '.say-dlg .hint{font-size:13px;color:#6b7183;margin:0}',
    '.say-dlg .err{font-size:14px;color:#b0412e;margin:0}',
    '.say-dlg .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
    '.say-dlg .done{padding:34px 20px;text-align:center;font-size:15px}',
    '.say-dlg .done b{display:block;font-size:19px;font-weight:900;margin-bottom:6px}',
    '.say-dlg [hidden]{display:none!important}'
  ].join('');
  d.head.appendChild(css);

  /* ── 보내는 창 하나를 한마디·정정 제보가 같이 쓴다 ── */
  /* <dialog> 를 쓰지 않는다 — 다른 단추(공유·비교 등)가 모든 dialog 에 붙기 때문 */
  var ov, dlg, cur = {}, back = null;
  function close() { if (ov) ov.hidden = true; if (back && back.focus) try { back.focus(); } catch (e) {} }
  function build() {
    ov = d.createElement('div'); ov.className = 'say-ov'; ov.hidden = true;
    dlg = d.createElement('div'); dlg.className = 'say-dlg'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); ov.appendChild(dlg);
    dlg.innerHTML = '<div class="sh"><b class="st"></b><button type="button" class="sx" aria-label="닫기">×</button></div>' +
      '<form novalidate><div class="ref" hidden></div>' +
      '<label>이름 또는 닉네임<input class="sn" maxlength="20" placeholder="예: 소목장 박" autocomplete="name"></label>' +
      '<label class="kl" hidden>무엇이 틀렸나요<select class="sk">' + KINDS.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></label>' +
      '<label><span class="ml"></span><textarea class="tx" maxlength="1000"></textarea></label>' +
      '<label class="hp" aria-hidden="true">비워 두세요<input class="hpv" tabindex="-1" autocomplete="off"></label>' +
      '<p class="hint">답장이 필요하면 연락처를 글에 함께 적어 주세요. 글은 거믄만 봅니다.</p><p class="err" hidden></p>' +
      '<button type="submit" class="go">보내기</button></form>' +
      '<div class="done" hidden><b>잘 받았습니다. 고맙습니다.</b>거믄이 읽고 살펴보겠습니다.</div>';
    d.body.appendChild(ov);
    var q = function (s) { return dlg.querySelector(s); };
    q('.sx').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.addEventListener('keydown', function (e) {
      e.stopPropagation();   // 사진 창의 화살표 넘기기·닫기로 새지 않게
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    ['pointerdown', 'touchstart', 'touchmove', 'touchend', 'wheel'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    q('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var text = q('.tx').value.trim(), err = q('.err'), btn = q('.go');
      if (!text) { q('.tx').focus(); return; }
      var name = q('.sn').value.trim(); lsSet('mokgagu_say_name', name);
      var body = { action: 'say', k: cur.k, name: name, text: (cur.k === 'fix' ? '[' + q('.sk').value + '] ' : '') + text, cid: cur.cid || '', what: cur.what || '', page: P, hp: q('.hpv').value };
      btn.disabled = true; err.hidden = true;
      fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (j) {
        btn.disabled = false;
        if (!j || !j.ok) throw new Error(j && j.err === 'busy' ? 'busy' : 'x');
        q('.tx').value = ''; q('form').hidden = true; q('.done').hidden = false;
      }).catch(function (x) {
        btn.disabled = false; err.hidden = false;
        err.textContent = x && x.message === 'busy' ? '오늘은 글이 많이 와서 더 받지 못해요. 내일 다시 보내 주세요.' : '보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
      });
    });
  }
  function open(o) {
    if (!dlg) build();
    cur = o; var fix = o.k === 'fix', q = function (s) { return dlg.querySelector(s); };
    q('.st').textContent = fix ? '이 기물 정정 제보' : '거믄에게 한마디';
    q('.ref').hidden = !fix; q('.ref').textContent = fix ? '기물: ' + (o.what || o.cid) : '';
    q('.kl').hidden = !fix; q('.sk').selectedIndex = 0;
    q('.ml').textContent = fix ? '바로잡을 내용' : '하고 싶은 말 또는 수정 제안';
    q('.tx').placeholder = fix ? '예: 크기가 90이 아니라 96cm입니다(도록 54쪽).' : '자유롭게 적어 주세요.';
    if (!q('.sn').value) q('.sn').value = lsGet('mokgagu_say_name');
    q('form').hidden = false; q('.done').hidden = true; q('.err').hidden = true;
    var top = d.querySelector('dialog[open]');
    var host = top || d.body; if (ov.parentNode !== host) host.appendChild(ov);   // 사진 창이 열려 있으면 그 안에 띄워야 위에 보인다
    back = d.activeElement; ov.hidden = false; setTimeout(function () { q('.tx').focus(); }, 30);
  }

  /* ── 첫 화면 단추 ── */
  function fab() {
    if (P !== 'index.html' || d.querySelector('.say-fab')) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'say-fab'; b.innerHTML = MAIL + '<span class="lg">거믄에게 </span>한마디'; b.setAttribute('aria-label', '거믄에게 한마디');
    b.addEventListener('click', function () { open({ k: 'gen' }); });
    d.body.appendChild(b);
  }

  /* ── 기물 사진 창의 정정 제보 단추 ── */
  function infoBox(g) { return g.querySelector('#d-info') || g.querySelector('.d-info') || (g.querySelector('dl') && g.querySelector('dl').parentElement) || g.querySelector('.d-body') || g; }
  function whatOf(g) {
    var h = g.querySelector('h3'), c = g.querySelector('.cat');
    var nm = h ? (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent : h.textContent) : '';
    return [(c && c.textContent || '').trim(), String(nm).trim()].filter(Boolean).join(' · ').slice(0, 80);
  }
  /* 사진 창 정보 칸 이름·순서를 모든 도록에서 같게: 종류 · 시대 · 재질 · 크기 · 분류 · 소장품번호 · 소장, 나머지는 그 뒤 원래 순서 */
  var DT = { '기종': '종류', '연대': '시대', '치수': '크기', '소장품 번호': '소장품번호', '소장처': '소장', '도록 번호': '도록' };
  var ORD = ['종류', '시대', '재질', '크기', '분류', '소장품번호', '소장'];
  function normDl(box) {
    var dl = box.querySelector('dl'); if (!dl || dl.dataset.norm === dl.innerHTML.length + '') return;
    var rows = [];
    dl.querySelectorAll(':scope > dt').forEach(function (dt) {
      var dd = dt.nextElementSibling; if (!dd || dd.tagName !== 'DD') return;
      var t = dt.textContent.trim(), m = t.match(/^(치수|크기)(\(.*\))?$/);
      if (m) t = '크기' + (m[2] || ''); else if (DT[t]) t = DT[t];
      if (dt.textContent !== t) dt.textContent = t;
      rows.push([dt, dd, t.replace(/\(.*$/, '')]);
    });
    rows.forEach(function (r, i) { r[3] = ORD.indexOf(r[2]); if (r[3] < 0) r[3] = 100 + i; });
    rows.slice().sort(function (a, b) { return a[3] - b[3]; }).forEach(function (r) { dl.appendChild(r[0]); dl.appendChild(r[1]); });
    dl.dataset.norm = dl.innerHTML.length + '';
  }
  /* 「도록으로 돌아가기」: 첫 화면처럼 이미 링크가 있으면 그대로, 도록 화면에서는 사진 창을 닫고 그 도록 목록으로 */
  var NOBACK = /^(stats|comments|compare)\.html$/.test(P);
  function addFix(g) {
    if (!g.open || !g.dataset.cid) return;
    var box = infoBox(g);
    if (box.id === 'd-info') normDl(box);
    if (box.querySelector(':scope > .say-fix')) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'say-fix'; b.textContent = '이 기물 정정 제보';
    b.addEventListener('click', function () { open({ k: 'fix', cid: g.dataset.cid, what: whatOf(g) }); });
    var cm = box.querySelector(':scope > .cm');
    if (cm) box.insertBefore(b, cm); else box.appendChild(b);
    var back = [].filter.call(box.querySelectorAll(':scope > a'), function (a) { return /도록으로 돌아가기/.test(a.textContent); })[0];
    if (!back && !NOBACK && P !== 'index.html') {
      back = d.createElement('button'); back.type = 'button'; back.className = 'say-back'; back.textContent = '도록으로 돌아가기 →';
      back.addEventListener('click', function () { g.close(); });
      box.insertBefore(back, b);
    }
    if (b.previousElementSibling && b.previousElementSibling.tagName === 'A' || b.previousElementSibling === back && back) b.classList.add('say-gap');
  }
  function watch() {
    d.querySelectorAll('dialog').forEach(function (g) {
      if (g.dataset.sayWatch) return; g.dataset.sayWatch = '1';
      var go = function () { setTimeout(function () { addFix(g); }, 30); };
      new MutationObserver(go).observe(g, { attributes: true, attributeFilter: ['open', 'data-cid'] });
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].target.closest && ms[i].target.closest('.say-fix,.say-ov')) return;
        if (g.open && g.dataset.cid && !infoBox(g).querySelector(':scope > .say-fix')) go();
      }).observe(g, { childList: true, subtree: true });
      if (g.open) go();
    });
  }

  /* ── 통계 화면: 거믄에게 온 글 ── */
  var SC = { at: 0 };
  function stats(box, opt) {
    if (!box) return;
    var list = SC.list, f = SC.f || 'all', err = '';
    function post(b) { return fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ code: opt.code }, b)) }).then(function (r) { return r.json(); }); }
    function when(t) { var x = new Date(t); if (isNaN(x)) return ''; return (x.getMonth() + 1) + '월 ' + x.getDate() + '일 ' + String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); }
    function draw() {
      if (err) { box.innerHTML = '<p class="say-empty">' + esc(err) + '</p>'; return; }
      if (!list) { box.innerHTML = '<p class="say-empty">불러오는 중…</p>'; return; }
      var n = list.filter(function (m) { return !m.read; }).length, nf = list.filter(function (m) { return m.k === 'fix'; }).length;
      var rows = list.filter(function (m) { return f === 'all' || f === m.k; }).slice().sort(function (a, b) { return a.read === b.read ? (a.t < b.t ? 1 : -1) : (a.read ? 1 : -1); });
      box.innerHTML = '<div class="say-card"><div class="say-h"><b>모두 ' + list.length + '통</b>' + (n ? '<span class="say-new">새 글 ' + n + '</span>' : '') +
        '<span class="say-f">' + [['all', '전체'], ['gen', '한마디'], ['fix', '정정 제보 ' + nf]].map(function (x) { return '<button type="button" data-f="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</span></div>' +
        (rows.length ? rows.map(function (m) {
          var item = m.k === 'fix' && m.cid ? ' · <a href="' + esc(opt.link ? opt.link(m.cid) : 'index.html#see=' + m.cid) + '">' + esc(m.what || m.cid) + '</a>' : '';
          return '<div class="say-m' + (m.read ? ' read' : '') + '"><span class="dot"></span><div class="mh"><span class="tag' + (m.k === 'fix' ? ' fx' : '') + '">' + (m.k === 'fix' ? '정정 제보' : '한마디') + '</span><b>' + esc(m.name || '이름 없음') + '</b> · ' + esc(when(m.t)) + item + '</div>' +
            '<div class="mt">' + esc(m.text) + '</div><button type="button" class="chk" data-id="' + esc(m.id) + '">' + (m.read ? '안 읽음으로' : '읽음') + '</button></div>';
        }).join('') : '<p class="say-empty">아직 온 글이 없어요. 손님은 첫 화면 왼쪽 아래 「거믄에게 한마디」, 기물 사진 창의 「이 기물 정정 제보」로 보낼 수 있어요.</p>') + '</div>';
    }
    if (!box.dataset.sayOn) {
      box.dataset.sayOn = '1';
      if (!SC.css) { SC.css = 1;
      var s = d.createElement('style');
      s.textContent = '.say-card{border:1.5px solid #111;border-radius:16px;padding:14px 18px;background:#fff}.say-h{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:8px}.say-h b{font-size:16px;font-weight:900}' +
        '.say-new{font-size:12px;font-weight:900;color:#fff;background:#e04848;border-radius:5px;padding:2px 7px}.say-f{margin-left:auto;display:flex;flex-wrap:wrap;gap:6px}.say-f button{font:inherit;font-size:13px;border:1px solid #e6e8f0;background:#fff;border-radius:999px;padding:6px 12px;min-height:36px;cursor:pointer}.say-f button[aria-pressed=true]{background:#111;color:#fff;border-color:#111}' +
        '.say-m{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;padding:12px 0;border-top:1px solid #e6e8f0;align-items:start}.say-m .dot{width:9px;height:9px;border-radius:50%;background:#e04848;margin-top:8px}.say-m.read .dot{background:transparent;border:1.5px solid #d9cfb4}' +
        '.say-m .mh{font-size:14px;color:#6b7183}.say-m .mh b{color:#1f2433}.say-m .mh a{color:#111}.say-m .tag{font-size:12px;font-weight:700;border:1px solid #111;border-radius:5px;padding:1px 6px;margin-right:6px;color:#111}.say-m .tag.fx{background:#111;color:#fff}' +
        '.say-m .mt{grid-column:2;font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere}.say-m.read .mt{color:#6b7183}.say-m .chk{grid-row:1/3;grid-column:3;font:inherit;font-size:13px;background:#fff;border:1px solid #e6e8f0;border-radius:8px;padding:6px 10px;min-height:36px;cursor:pointer}.say-empty{color:#6b7183;font-size:15px;margin:8px 0}';
      d.head.appendChild(s); }
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.f) { f = SC.f = b.dataset.f; draw(); return; }
        if (b.dataset.id) {
          var m = list.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!m) return;
          m.read = !m.read; draw(); if (opt.onCount) opt.onCount(list.filter(function (x) { return !x.read; }).length);
          post({ action: 'sayread', id: m.id, read: m.read }).then(function (j) { if (!j || !j.ok) throw 0; }).catch(function () { m.read = !m.read; draw(); });
        }
      });
    }
    draw();
    if (list && Date.now() - SC.at < 60000) return;   // 통계 화면이 다시 그려질 때마다 받지 않게 1분은 그대로 쓴다
    SC.at = Date.now();
    post({ action: 'says' }).then(function (j) {
      if (!j || !j.ok) { err = j && j.err === 'code' ? '가족 암호를 넣은 기기에서만 보여요.' : '글을 불러오지 못했어요.'; draw(); return; }
      list = SC.list = j.says || []; draw(); if (opt.onCount) opt.onCount(list.filter(function (x) { return !x.read; }).length);
    }).catch(function () { err = '글을 불러오지 못했어요. 시트 스크립트를 새 버전으로 배포했는지 확인해 주세요.'; draw(); });
  }

  function start() {
    fab(); watch();
    var wt = 0; new MutationObserver(function () { clearTimeout(wt); wt = setTimeout(watch, 200); }).observe(d.body, { childList: true, subtree: true });
  }
  window.MOKGAGU_SAY = { open: open, stats: stats };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
