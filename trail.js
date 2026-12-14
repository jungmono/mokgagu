/* 통계 화면의 「손님 발자취」 — 2026-12-14
   시트 스크립트(action=trail, 가족 암호)에서 손님의 검색·열람 기록과 애널리틱스 접속 정보를 받아 보여 준다.
   두 자료는 따로 모이므로 서로 잇지 않는다. */
(function () {
  var days = '7', got = {}, box, opt, all = { s: false, v: false };
  var KO = { seoul: '서울', busan: '부산', incheon: '인천', daegu: '대구', daejeon: '대전', gwangju: '광주', ulsan: '울산', sejong: '세종', suwon: '수원', seongnam: '성남', goyang: '고양', yongin: '용인', bucheon: '부천', ansan: '안산', anyang: '안양', hwaseong: '화성', osan: '오산', paju: '파주', gimpo: '김포', siheung: '시흥', pyeongtaek: '평택', jeonju: '전주', cheongju: '청주', cheonan: '천안', changwon: '창원', jinju: '진주', jeju: '제주' };
  var DEV = { mobile: '휴대폰', desktop: 'PC', tablet: '태블릿' };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function when(t) {
    var d = new Date(Date.parse(t) + 9 * 3600e3);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }
  function city(c) {
    if (!c || c === '(not set)') return '지역 모름';
    return KO[c.toLowerCase().replace(/-(si|gun|gu)$/, '')] || c;
  }
  function from(s) {
    s = String(s || '');
    if (/kakao/i.test(s)) return '카카오톡';
    if (/naver/i.test(s)) return '네이버';
    if (/google/i.test(s)) return '구글';
    if (s === '(direct)') return '바로 접속';
    return (!s || s === '(not set)') ? '경로 모름' : s;
  }
  function item(cid) {
    var label = opt.book(cid) ? opt.name(cid) + ' (' + opt.book(cid) + ')' : opt.name(cid);
    return '<a href="' + opt.link(cid) + '">' + esc(label) + '</a>';
  }
  function did(x) {
    if (x.kind === 'search') return '검색 「' + esc(x.q) + '」';
    if (x.kind === 'compare') return '비교: ' + String(x.cid).split(' ').map(item).join(' · ');
    return '열람: ' + item(x.cid);
  }
  function table(head, rows, key) {
    var show = all[key] ? rows : rows.slice(0, 15);
    var td = 'style="padding:7px 10px 7px 0;border-bottom:1px solid #ddd;vertical-align:top;text-align:left"';
    return '<table style="width:100%;border-collapse:collapse"><tr>' + head.map(function (h) { return '<th ' + td + '>' + h + '</th>'; }).join('') + '</tr>' +
      show.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td ' + td.slice(0, -1) + (i === 0 ? ';white-space:nowrap' : '') + '">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' +
      (rows.length > show.length ? '<p><button type="button" data-more="' + key + '" style="font:inherit;background:none;border:0;text-decoration:underline;cursor:pointer;padding:4px 0">' + (rows.length - show.length) + '줄 더 보기</button></p>' : '');
  }
  /* 같은 시각·지역·기기·경로를 한 줄로 묶는다 */
  function visits(rows) {
    var G = {}, order = [];
    rows.forEach(function (r) {
      var k = r.slice(0, 4).join('|');
      if (!G[k]) { G[k] = { r: r, pages: [] }; order.push(k); }
      var t = String(r[4] || '').split(/\s+[—|]\s+/)[0];
      if (t && t !== '(not set)' && G[k].pages.indexOf(t) < 0) G[k].pages.push(t);
    });
    return order.sort(function (a, b) { return b.localeCompare(a); }).map(function (k) {
      var g = G[k], h = String(g.r[0]);
      return [(+h.slice(4, 6)) + '/' + (+h.slice(6, 8)) + ' ' + h.slice(8, 10) + '시', esc(city(g.r[1]) + ' · ' + (DEV[g.r[2]] || g.r[2]) + ' · ' + from(g.r[3])), esc(g.pages.join(', '))];
    });
  }
  function paint() {
    if (!box) return;
    var j = got[days], h = '<h2 class="sec">손님 발자취 <small>거믄·힌을 고르지 않았거나 「벗」인 손님</small></h2>';
    h += '<p style="display:flex;gap:8px;margin:0 0 10px">' + [['7', '최근 7일'], ['30', '30일'], ['all', '전체']].map(function (d) {
      return '<button type="button" data-trail="' + d[0] + '" style="font:inherit;padding:5px 14px;border:1.5px solid #111;border-radius:999px;cursor:pointer;background:' + (d[0] === days ? '#111;color:#fff' : '#fff;color:#111') + '">' + d[1] + '</button>';
    }).join('') + '</p>';
    if (!j) h += '<p class="note">불러오는 중…</p>';
    else if (!j.logs) h += '<p class="note">지금은 가져오지 못했어요. 잠시 뒤 다시 눌러 주세요.</p>';
    else {
      h += '<h3>검색·열람</h3>' + (j.logs.length ? table(['시각', '한 일'], j.logs.slice().reverse().map(function (x) { return [when(x.t), did(x)]; }), 's') : '<p class="note">이 기간에는 기록이 없어요.</p>');
      h += '<h3>접속 <small>2026년 12월 13일부터 · 하루 이틀 늦게 나타날 수 있어요</small></h3>';
      if (!j.visits) h += '<p class="note">접속 정보는 지금 가져오지 못했어요.</p>';
      else h += j.visits.length ? table(['시각', '지역 · 기기 · 경로', '본 화면'], visits(j.visits), 'v') : '<p class="note">이 기간에는 접속 정보가 없어요.</p>';
    }
    box.innerHTML = h;
  }
  function load() {
    var d = days;
    if (got[d] && got[d].logs) return paint();
    delete got[d]; paint();
    fetch(opt.api, { method: 'POST', body: JSON.stringify({ action: 'trail', days: d, code: opt.code }) }).then(function (r) { return r.json(); })
      .then(function (j) { got[d] = (j && j.ok && j.logs) ? j : {}; paint(); })
      .catch(function () { got[d] = {}; paint(); });
  }
  window.MOKGAGU_TRAIL = function (el, o) {
    if (!el || !o.code) return;
    box = el; opt = o;
    el.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-trail]'), m = e.target.closest && e.target.closest('[data-more]');
      if (b) { days = b.getAttribute('data-trail'); all = { s: false, v: false }; load(); }
      else if (m) { all[m.getAttribute('data-more')] = true; paint(); }
    };
    if (got[days]) paint(); else load();
  };
})();
