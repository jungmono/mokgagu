/* 새 자료 표시 — new-data.js(tools/build_new.js 가 만듦)를 읽어
   · 올린 지 30일이 안 된 자료에 NEW 를 붙이고(날이 지나면 저절로 사라짐)
   · 첫 화면 「마지막 업데이트」를 누르면 날짜별 새 자료 목록을 연다.
   첫 화면은 index.html 이, 도록 화면은 site.js 가 이 파일을 부른다. */
(function () {
  if (window.MKNEW) return;
  var DAYS = 30, L = (window.MOKGAGU_NEW || []).slice(), BOOKS = window.MOKGAGU_BOOKS || [], BY = {};
  BOOKS.forEach(function (b) { BY[b.path] = b; });
  var t = new Date(), today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  function age(d) { return Math.round((today - Date.parse(d)) / 864e5); }
  function fresh(d) { return age(d) < DAYS; }
  /* new-data.js 에 아직 없어도 books.js 의 added 날짜가 있으면 새 서가로 본다 */
  BOOKS.forEach(function (b) { if (b.added && !L.some(function (e) { return e.b === b.path; })) L.push({ d: b.added, b: b.path, n: b.items, all: 1 }); });
  L = L.filter(function (e) { return BY[e.b]; }).sort(function (x, y) { return x.d < y.d ? 1 : x.d > y.d ? -1 : y.n - x.n; });
  var N = {};   /* 서가 → 새로 올린 것들 */
  L.forEach(function (e) { if (!fresh(e.d)) return; if (e.ids && !e.set) { e.set = {}; e.ids.forEach(function (i) { e.set[i] = 1; }); } (N[e.b] = N[e.b] || []).push(e); });
  function has(e, id) { return !!(e.all || (e.set && e.set[id])); }

  var css = document.createElement('style');
  css.textContent = [
    '.mk-new{display:inline-block;font:900 12px/1.3 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;letter-spacing:0;color:#fff;background:#d83a3a;border-radius:5px;padding:1px 6px;margin-left:6px;vertical-align:2px;white-space:nowrap}',
    '.mk-new-line{margin-top:6px!important;font-weight:700!important;font-size:15px!important;color:#c22f2f!important}',
    '#mk-upd{border:0;padding:0;border-radius:18px;width:min(620px,94vw);max-height:86vh;color:#1f2433;box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:"Noto Sans KR",system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}',
    '#mk-upd[open]{display:flex;flex-direction:column}#mk-upd::backdrop{background:rgba(20,20,24,.55)}',
    '#mk-upd .u-hd{display:flex;align-items:center;gap:12px;padding:16px 20px 12px;border-bottom:1px solid #e6e8f0}#mk-upd h2{margin:0;font-size:21px;font-weight:900;letter-spacing:-.03em}#mk-upd .u-hd small{display:block;margin-top:2px;font-size:13px;font-weight:400;letter-spacing:0;color:#6b7183}',
    '#mk-upd button{font:inherit;cursor:pointer}#mk-upd .u-x{margin-left:auto;flex:none;font-size:15px;background:#fff;border:1px solid #d9d4cc;border-radius:10px;min-height:44px;padding:6px 16px;color:#111}',
    '#mk-upd .u-bd{overflow:auto;padding:4px 20px 20px}#mk-upd h3{margin:18px 0 6px;font-size:16px;font-weight:900}#mk-upd h3 small{font-size:13px;font-weight:400;color:#6b7183;margin-left:6px}',
    '#mk-upd .u-r{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;width:100%;min-height:44px;box-sizing:border-box;padding:8px 6px;border:0;border-top:1px solid #eef0f4;background:none;text-align:left;text-decoration:none;color:inherit;font-size:15px}#mk-upd .u-r:hover{background:#f6f4ef}',
    '#mk-upd .u-r i{font-style:normal;font-size:12px;font-weight:700;text-align:center;border-radius:6px;padding:3px 0;background:#f1f0ed;color:#2e2b28}#mk-upd .u-r i.auction{background:#fbeeea;color:#b0412e}#mk-upd .u-r i.museum{background:#ecf0f8;color:#2f4f8a}',
    '#mk-upd .u-r b{font-weight:700}#mk-upd .u-r span small{display:block;margin-top:2px;font-size:13px;color:#6b7183}#mk-upd .u-r em{font-style:normal;font-weight:700;font-size:14px;white-space:nowrap}',
    '#mk-upd .mk-new{margin:0 6px 0 0;vertical-align:1px}',
    '#mk-upd .u-m{display:block;width:100%;min-height:44px;margin-top:6px;background:#fff;border:1px solid #d9d4cc;border-radius:10px;font-size:14px;font-weight:700;color:#3b3833}',
    '@media print{#mk-upd{display:none}}'
  ].join('');
  document.head.appendChild(css);
  var TAG = '<span class="mk-new">NEW</span>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return Number(n).toLocaleString('ko-KR'); }
  function md(d) { var p = d.split('-'); return +p[1] + '월 ' + +p[2] + '일'; }

  var api = window.MKNEW = {
    TAG: TAG, latest: L.length ? L[0].d : '',
    book: function (b) { return !!N[b]; },
    item: function (b, id) { return (N[b] || []).some(function (e) { return has(e, String(id)); }); },
    open: openList, go: null   /* go(e): 첫 화면이 넣어 준다 — 보탠 기물만 모아 보기 */
  };

  /* ── 날짜별 목록 ── */
  var dlg, older = false, more = {}, GR = { museum: '박물관', auction: '경매', ref: '도움' }, TOP = 5;
  function row(e, i) {
    var b = BY[e.b], nm = e.all ? '새로 연 서가' : (e.note ? e.note + ' ' : '') + '추가';
    var inn = '<i class="' + (b.group || '') + '">' + (GR[b.group] || '도록') + '</i><span><b>' + esc(b.title) + '</b><small>' + (fresh(e.d) ? TAG : '') + esc(nm) + '</small></span><em>' + num(e.n) + '점</em>';
    return e.ids && api.go ? '<button type="button" class="u-r" data-e="' + i + '">' + inn + '</button>' : '<a class="u-r" href="' + e.b + '.html">' + inn + '</a>';
  }
  function draw() {
    var days = {}, order = [];
    L.forEach(function (e, i) { if (!older && !fresh(e.d)) return; if (!days[e.d]) { days[e.d] = []; order.push(e.d); } days[e.d].push(i); });
    var rest = L.filter(function (e) { return !fresh(e.d); }).length;
    dlg.querySelector('.u-bd').innerHTML = (order.length ? '' : '<p>요즘 30일 동안 새로 올린 자료가 없습니다.</p>') + order.map(function (d) {
      var I = days[d], cut = !more[d] && I.length > TOP + 2, V = cut ? I.slice(0, TOP) : I, y = d.slice(0, 4) !== String(t.getFullYear()) ? d.slice(0, 4) + '년 ' : '';
      return '<section><h3>' + y + md(d) + '<small>' + num(I.reduce(function (s, i) { return s + L[i].n; }, 0)) + '점</small></h3>' + V.map(function (i) { return row(L[i], i); }).join('') +
        (cut ? '<button type="button" class="u-m" data-d="' + d + '">더 보기 (' + (I.length - TOP) + '곳)</button>' : '') + '</section>';
    }).join('') + (!older && rest ? '<button type="button" class="u-m" data-old="1" style="margin-top:18px">30일이 지난 자료도 보기</button>' : '');
  }
  function openList() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'mk-upd'; dlg.setAttribute('data-noshare', ''); dlg.setAttribute('aria-label', '날짜별 새 자료');
      dlg.innerHTML = '<div class="u-hd"><h2>새로 올린 자료<small>올린 지 30일 동안 NEW가 붙습니다</small></h2><button type="button" class="u-x">닫기</button></div><div class="u-bd"></div>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (ev) {
        if (ev.target === dlg || ev.target.closest('.u-x')) { dlg.close(); return; }
        var m = ev.target.closest('.u-m'), r = ev.target.closest('[data-e]');
        if (m) { if (m.dataset.old) older = true; else more[m.dataset.d] = 1; draw(); }
        else if (r) { var e = L[+r.dataset.e]; dlg.close(); setTimeout(function () { api.go(e, md(e.d)); }, 200); }   /* 창이 닫히며 뒤로가기 기록을 정리한 다음에 */
      });
    }
    older = false; more = {}; draw(); dlg.showModal(); dlg.querySelector('.u-bd').scrollTop = 0;
  }

  /* ── 도록 화면: 머리에 NEW 와 올린 날짜, 있던 서가에 보탠 기물은 카드마다 NEW ── */
  var slug = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), mine = N[slug];
  if (!mine) return;
  function paint() {
    [].forEach.call(document.querySelectorAll('.card[data-cid]'), function (c) {
      var id = c.dataset.cid.replace(/^[^/]*\//, ''), nm = c.querySelector('.nm');
      if (nm && !nm.querySelector('.mk-new') && mine.some(function (e) { return !e.all && has(e, id); })) nm.insertAdjacentHTML('beforeend', TAG);
    });
  }
  function start() {
    var h = document.querySelector('.st-cover h2'), n = document.querySelector('.st-cover .st-n');
    if (h) h.insertAdjacentHTML('beforeend', TAG);
    if (n) n.insertAdjacentHTML('afterend', mine.map(function (e) { return '<p class="mk-new-line">' + md(e.d) + (e.all ? '에 새로 연 서가' : ' ' + (e.note ? esc(e.note) + ' ' : '') + num(e.n) + '점 추가') + '</p>'; }).join(''));
    if (mine.every(function (e) { return e.all; })) return;   /* 서가 전체가 새 자료면 머리에만 */
    paint(); var w = 0;
    new MutationObserver(function () { if (!w) w = requestAnimationFrame(function () { w = 0; paint(); }); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
