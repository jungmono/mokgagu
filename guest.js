/* 통계 화면의 「손님」 — 2026-12-20
   지역·이용 현황·발자취 세 탭을 한 화면으로 모았다. 기간 버튼 하나로 모두 바뀐다.
   - 숫자(손님·지역·들어온 길·기기·시간대·날짜별·많이 본 화면): 시트 스크립트 action=usage, geo (애널리틱스, 거믄·힌 기기는 수집하지 않음)
   - 발자취: action=trail(벗의 검색·열람 + 애널리틱스 접속) + 통계 화면이 이미 받은 거믄·힌 기록(opt.fam)을 날짜별로 묶는다 */
(function () {
  var days = '7', got = {}, box, opt, more = false;
  var KO = { seoul: '서울', busan: '부산', incheon: '인천', daegu: '대구', daejeon: '대전', gwangju: '광주', ulsan: '울산', sejong: '세종',
    suwon: '수원', seongnam: '성남', goyang: '고양', yongin: '용인', bucheon: '부천', ansan: '안산', anyang: '안양', namyangju: '남양주', hwaseong: '화성',
    pyeongtaek: '평택', uijeongbu: '의정부', siheung: '시흥', paju: '파주', gimpo: '김포', gwangmyeong: '광명', gunpo: '군포', osan: '오산', icheon: '이천',
    yangju: '양주', guri: '구리', anseong: '안성', pocheon: '포천', uiwang: '의왕', hanam: '하남', yeoju: '여주', dongducheon: '동두천', gwacheon: '과천',
    chuncheon: '춘천', wonju: '원주', gangneung: '강릉', sokcho: '속초', cheongju: '청주', chungju: '충주', jecheon: '제천', cheonan: '천안', asan: '아산',
    gongju: '공주', seosan: '서산', jeonju: '전주', gunsan: '군산', iksan: '익산', mokpo: '목포', yeosu: '여수', suncheon: '순천', naju: '나주',
    pohang: '포항', gyeongju: '경주', andong: '안동', gumi: '구미', gyeongsan: '경산', changwon: '창원', jinju: '진주', tongyeong: '통영', gimhae: '김해',
    miryang: '밀양', geoje: '거제', yangsan: '양산', jeju: '제주', seogwipo: '서귀포' };
  var CN = { 'South Korea': '', 'United States': '미국', Japan: '일본', China: '중국' };
  var CH = { 'Direct': '바로 접속', 'Organic Search': '검색', 'Organic Social': '카카오톡 등', 'Referral': '다른 사이트', 'Unassigned': '알 수 없음', 'Email': '메일', 'Paid Search': '광고 검색' };
  var DV = { mobile: '휴대폰', desktop: '컴퓨터', tablet: '패드' };
  var DAYN = ['일', '월', '화', '수', '목', '금', '토'], HB = ['0', '3', '6', '9', '12', '15', '18', '21'], COL = ['#111', '#756e65', '#c9c1b4', '#e6e1d9'];
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function dur(s) { s = Math.round(s); if (s < 60) return s + '초'; return Math.floor(s / 60) + '분 ' + String(s % 60).padStart(2, '0') + '초'; }
  function title(t) { return String(t || '').replace(/\s*[—–|-]\s*조선의 목가구\s*$/, '').replace(/^\(not set\)$/, '(제목 없음)'); }
  function cityKo(c) { if (!c || c === '(not set)') return '지역 모름'; var k = c.toLowerCase().replace(/-(si|gun|gu)$/, ''); return KO[k] || c; }
  function geoName(r) {
    var country = CN.hasOwnProperty(r[0]) ? CN[r[0]] : r[0];
    if (!r[1] || r[1] === '(not set)') return (country ? country + ' ' : '') + '지역 모름';
    var c = country ? r[1] : cityKo(r[1]);
    return (country && country !== '(not set)') ? country + ' ' + c : c;
  }
  function from(s) {
    s = String(s || '');
    if (/kakao/i.test(s)) return '카카오톡';
    if (/naver/i.test(s)) return '네이버';
    if (/google/i.test(s)) return '구글';
    if (s === '(direct)') return '바로 접속';
    return (!s || s === '(not set)') ? '경로 모름' : s;
  }
  function kst(t) { return new Date(Date.parse(t) + 9 * 3600e3); }
  function ymd(d) { return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0'); }
  function dayLabel(k) { var d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8))); return (+k.slice(4, 6)) + '월 ' + (+k.slice(6, 8)) + '일(' + DAYN[d.getUTCDay()] + ')'; }
  function classDays() {
    var C = window.MOKGAGU_CLASS, o = {}; if (!C) return o;
    var y = new Date().getFullYear();
    for (var yy = y - 1; yy <= y; yy++) for (var m = 0; m < 12; m++) C.days(yy, m).forEach(function (d) { o[d.replace(/-/g, '')] = 1; });
    return o;
  }
  function bars(rows) {
    var tot = rows.reduce(function (a, r) { return a + r[1]; }, 0), m = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
    return rows.map(function (r) {
      return '<div class="gs-r"><span class="n" title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="b"><i style="width:' + Math.max(4, pct(r[1], m)) + '%"></i></span><span class="v"><b>' + fmt(r[1]) + '</b> · ' + pct(r[1], tot) + '%</span></div>';
    }).join('');
  }
  function item(cid) {
    var label = opt.book(cid) ? opt.name(cid) + ' (' + opt.book(cid) + ')' : opt.name(cid);
    return '<a href="' + esc(opt.link(cid)) + '">' + esc(label) + '</a>';
  }
  function did(x) {
    if (x.kind === 'search') return '검색 「' + esc(x.q) + '」';
    if (x.kind === 'compare') return '비교 ' + String(x.cid).split(' ').map(item).join(' · ');
    return '열람 ' + item(x.cid);
  }
  var NOW = '<p class="note">불러오는 중…</p>', FAIL = '<p class="note">지금은 가져오지 못했어요. 잠시 뒤 다시 눌러 주세요.</p>';

  function summary(u, g) {
    var t = u.total, lbl = { '7': '최근 7일', '30': '최근 30일', all: '지금까지' }[days];
    var s = lbl + ' <b>손님 ' + fmt(t.users) + '명</b>이 다녀갔어요.';
    if (g && g.length) s += ' <b>' + g.slice(0, 3).map(function (r) { return esc(geoName(r)); }).join('·') + '</b> 순으로 많아요.';
    var dt = u.devices.reduce(function (a, r) { return a + r[1]; }, 0);
    if (u.devices.length) s += ' 기기는 <b>' + esc(DV[u.devices[0][0]] || u.devices[0][0]) + ' ' + pct(u.devices[0][1], dt) + '%</b>,';
    if (u.channels.length) s += ' 들어온 길은 <b>' + esc(CH[u.channels[0][0]] || u.channels[0][0]) + '</b>이 가장 많아요.';
    if (u.pages.length) s += ' 가장 많이 본 화면은 <b>「' + esc(title(u.pages[0][0])) + '」</b>.';
    var hb = {}, best = null;
    u.heat.forEach(function (r) { var k = r[0] + '_' + Math.floor(r[1] / 3); hb[k] = (hb[k] || 0) + r[2]; if (!best || hb[k] > hb[best]) best = k; });
    if (best) { var p = best.split('_'); s += ' ' + DAYN[+p[0]] + '요일 ' + HB[+p[1]] + '시 무렵이 가장 붐빕니다.'; }
    return '<div class="gs-say">' + s + '</div>';
  }
  function tiles(t) {
    var again = Math.max(0, t.users - t.newUsers);
    return '<div class="gs-tiles">' +
      '<div class="gs-t"><div class="k">방문한 손님</div><div class="v">' + fmt(t.users) + '명</div><div class="s">처음 ' + fmt(t.newUsers) + ' · 다시 ' + fmt(again) + '</div></div>' +
      '<div class="gs-t"><div class="k">다시 온 손님</div><div class="v">' + pct(again, t.users) + '%</div><div class="s">재방문 ' + fmt(again) + '명</div></div>' +
      '<div class="gs-t"><div class="k">화면 조회수</div><div class="v">' + fmt(t.views) + '</div><div class="s">1인 평균 ' + (t.views / t.users).toFixed(1) + '화면</div></div>' +
      '<div class="gs-t"><div class="k">평균 머문 시간</div><div class="v">' + dur(t.engage / t.users) + '</div><div class="s">손님 1명당</div></div></div>';
  }
  function cards(u, g) {
    var geo = '';
    if (!g) geo = got[days].geoErr ? FAIL : NOW;
    else if (!g.length) geo = '<p class="note">아직 없어요.</p>';
    else {
      var rows = g.slice(0, 6).map(function (r) { return [geoName(r), r[2]]; }), rest = g.slice(6).reduce(function (a, r) { return a + r[2]; }, 0);
      if (rest) rows.push(['그 밖', rest]);
      geo = bars(rows);
    }
    var dv = u.devices.map(function (r) { return [DV[r[0]] || r[0], r[1]]; }), dt = dv.reduce(function (a, r) { return a + r[1]; }, 0) || 1;
    var hb = {}, hx = 1, hm = '<b></b>' + HB.map(function (x) { return '<b>' + x + '</b>'; }).join('');
    u.heat.forEach(function (r) { var k = r[0] + '_' + Math.floor(r[1] / 3); hb[k] = (hb[k] || 0) + r[2]; if (hb[k] > hx) hx = hb[k]; });
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) { hm += '<b>' + DAYN[d] + '</b>'; for (var b = 0; b < 8; b++) hm += '<span style="opacity:' + (0.06 + (hb[d + '_' + b] || 0) / hx * 0.94).toFixed(2) + '"></span>'; });
    return '<div class="gs-g3">' +
      '<div class="gs-c"><h3>어디서 <small>지역</small></h3>' + geo + '</div>' +
      '<div class="gs-c"><h3>어떻게 왔나 <small>들어온 길</small></h3>' + bars(u.channels.map(function (r) { return [CH[r[0]] || r[0], r[1]]; })) + '</div>' +
      '<div class="gs-c"><h3>무엇으로 <small>기기</small></h3><div class="gs-stk">' + dv.map(function (r, i) { return '<i style="flex:' + r[1] + ';background:' + COL[i % 4] + ';color:' + (i > 1 ? '#111' : '#fff') + '">' + (pct(r[1], dt) >= 8 ? pct(r[1], dt) + '%' : '') + '</i>'; }).join('') + '</div>' +
      '<div class="gs-lg">' + dv.map(function (r, i) { return '<span style="--c:' + COL[i % 4] + '">' + esc(r[0]) + ' ' + fmt(r[1]) + '</span>'; }).join('') + '</div>' +
      '<h3 style="margin-top:14px">언제 <small>진할수록 많음</small></h3><div class="gs-hm">' + hm + '</div></div></div>';
  }
  function daily(u) {
    var cd = classDays(), dl = u.daily, mx = Math.max.apply(null, dl.map(function (r) { return r[1]; }).concat(1)), many = dl.length > 10;
    var lab = function (k) { return (+k.slice(4, 6)) + '/' + (+k.slice(6)); };
    var ax = !dl.length ? '' : many ? '<span style="text-align:left">' + lab(dl[0][0]) + '</span><span>' + lab(dl[dl.length >> 1][0]) + '</span><span style="text-align:right">' + lab(dl[dl.length - 1][0]) + '</span>'
      : dl.map(function (r) { return '<span>' + lab(r[0]) + '</span>'; }).join('');
    return '<div class="gs-g2"><div class="gs-c"><h3>날짜별 방문 <small>빨간 막대 = 수업 날</small></h3><div class="gs-ch">' +
      dl.map(function (r) { return '<div><i class="' + (cd[r[0]] ? 'cls' : '') + '" title="' + lab(r[0]) + ' · ' + r[1] + '명" style="height:' + Math.max(2, pct(r[1], mx)) + '%">' + (r[1] && !many ? '<em>' + r[1] + '</em>' : '') + '</i></div>'; }).join('') +
      '</div><div class="gs-ax">' + ax + '</div></div>' +
      '<div class="gs-c"><h3>많이 본 화면 <small>조회 · 평균 머문 시간</small></h3><ol class="gs-top">' +
      u.pages.slice(0, 5).map(function (p) { return '<li><span>' + esc(title(p[0])) + '</span><span class="m">' + fmt(p[1]) + '회 · ' + (p[3] ? dur(p[2] / p[3]) : '-') + '</span></li>'; }).join('') + '</ol></div></div>';
  }
  /* 발자취: 날짜별로 접속(애널리틱스) · 손님 검색·열람(벗) · 거믄·힌 기록을 묶는다. 서로 다른 자료라 잇지는 않는다 */
  function trail(tr) {
    var D = {}, cd = classDays();
    function day(k) { return D[k] = D[k] || { v: {}, vo: [], g: [], f: { '거믄': [], '힌': [] } }; }
    if (tr && tr.visits) tr.visits.forEach(function (r) {
      var h = String(r[0]), d = day(h.slice(0, 8)), k = r.slice(0, 4).join('|');
      if (!d.v[k]) { d.v[k] = { h: +h.slice(8, 10), city: cityKo(r[1]), dev: DV[r[2]] || r[2], src: from(r[3]), pages: [] }; d.vo.push(k); }
      var t = title(String(r[4] || '').split(/\s+[—|]\s+/)[0]);
      if (t && t !== '(제목 없음)' && d.v[k].pages.indexOf(t) < 0) d.v[k].pages.push(t);
    });
    if (tr && tr.logs) tr.logs.forEach(function (x) { day(ymd(kst(x.t))).g.push(x); });
    var since = days === 'all' ? '' : new Date(Date.now() - Number(days) * 86400000).toISOString();
    (opt.fam ? opt.fam() : []).forEach(function (x) {
      if ((x.who !== '거믄' && x.who !== '힌') || !x.t || x.t < since) return;
      if (x.kind === 'compare' && String(x.q).indexOf('__del__') === 0) return;
      day(ymd(kst(x.t))).f[x.who].push(x);
    });
    var keys = Object.keys(D).sort().reverse();
    if (!keys.length) return '<div class="gs-c gs-day"><h3>최근 발자취</h3>' + (tr ? '<p class="note">이 기간에는 기록이 없어요.</p>' : (got[days].trailErr ? FAIL : NOW)) + '</div>';
    var show = more ? keys : keys.slice(0, 3);
    function logs(list) { var a = list.slice().reverse(), cut = a.slice(0, 8); return cut.map(did).join(' · ') + (a.length > cut.length ? ' <span class="pg">외 ' + (a.length - cut.length) + '건</span>' : ''); }
    var h = '<div class="gs-c gs-day"><h3>최근 발자취 <small>날짜별 · 손님 접속과 검색·열람, 거믄·힌 기록</small></h3>' + show.map(function (k) {
      var d = D[k], s = '<div class="gs-dh">' + dayLabel(k) + (cd[k] ? '<span class="tag">수업 날</span>' : '') + '</div>';
      ['거믄', '힌'].forEach(function (w) {
        var L = d.f[w]; if (!L.length) return;
        var hs = L.map(function (x) { return kst(x.t).getUTCHours(); }), a = Math.min.apply(null, hs), b = Math.max.apply(null, hs);
        s += '<div class="gs-v"><span class="h">' + (b !== a ? a + '~' + b : a) + '시</span><div><span class="gs-who ' + (w === '거믄' ? 'g' : 'w') + '">' + w + '</span><span class="pg">' + L.length + '건</span><div class="gs-lg2">' + logs(L) + '</div></div></div>';
      });
      d.vo.sort(function (a, b) { return d.v[b].h - d.v[a].h; }).forEach(function (vk) {
        var v = d.v[vk];
        s += '<div class="gs-v"><span class="h">' + v.h + '시</span><div><span class="gs-chip k">' + esc(v.city) + '</span><span class="gs-chip">' + esc(v.dev) + '</span><span class="gs-chip">' + esc(v.src) + '</span>' + (v.pages.length ? '<div class="pg">본 화면 · ' + esc(v.pages.join(', ')) + '</div>' : '') + '</div></div>';
      });
      if (d.g.length) s += '<div class="gs-v"><span class="h">손님</span><div><span class="gs-chip">검색·열람</span><div class="gs-lg2">' + logs(d.g) + '</div></div></div>';
      return s;
    }).join('') + (keys.length > show.length ? '<button type="button" class="gs-more" data-gmore="1">' + (keys.length - show.length) + '일 더 보기</button>' : '') + '</div>';
    return h;
  }
  function paint() {
    if (!box) return;
    var j = got[days] || {}, h = '<div class="gs-top-row"><p class="gs-sub">거믄·힌 기기는 숫자에서 빼고 셉니다 · 2026년 12월 13일부터</p><div class="gs-seg" role="group" aria-label="기간">' +
      [['7', '최근 7일'], ['30', '30일'], ['all', '전체']].map(function (d) { return '<button type="button" data-gdays="' + d[0] + '" aria-pressed="' + (d[0] === days) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    var u = j.usage;
    if (!u) h += j.usageErr ? FAIL : NOW;
    else if (!u.total.users) h += '<p class="note">아직 모인 숫자가 없어요. 손님이 다녀간 뒤 하루 이틀 지나면 나타납니다.</p>';
    else h += summary(u, j.geo) + tiles(u.total) + cards(u, j.geo) + daily(u);
    h += trail(j.trail);
    box.innerHTML = h;
  }
  function post(action) { return fetch(opt.api, { method: 'POST', body: JSON.stringify({ action: action, days: days, code: opt.code }) }).then(function (r) { return r.json(); }); }
  function load() {
    var d = days, g = got[d];
    if (g && !(g.usageErr || g.geoErr || g.trailErr)) return paint();   // 받는 중이거나 다 받았으면 그대로 그린다
    g = got[d] = {}; paint();
    post('usage').then(function (j) { if (j && j.ok && j.total) g.usage = j; else g.usageErr = 1; }, function () { g.usageErr = 1; }).then(function () { if (days === d) paint(); });
    post('geo').then(function (j) { if (j && j.ok && j.rows) g.geo = j.rows; else g.geoErr = 1; }, function () { g.geoErr = 1; }).then(function () { if (days === d) paint(); });
    post('trail').then(function (j) { if (j && j.ok && j.logs) g.trail = j; else g.trailErr = 1; }, function () { g.trailErr = 1; }).then(function () { if (days === d) paint(); });
  }
  function css() {
    if (document.getElementById('gs-css')) return;
    var s = document.createElement('style'); s.id = 'gs-css';
    s.textContent = '#guest-box{--track:#eee8dc}.gs-top-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin:-6px 0 12px}.gs-sub{margin:0;font-size:13px;color:var(--muted)}' +
      '.gs-seg{display:inline-flex;border:1.5px solid #111;border-radius:999px;overflow:hidden;background:#fff}.gs-seg button{font:inherit;font-weight:700;font-size:15px;border:0;background:none;padding:8px 18px;min-height:40px;cursor:pointer;color:#111}.gs-seg button[aria-pressed=true]{background:#111;color:#fff}' +
      '.gs-say{background:#111;color:#fff;border-radius:16px;padding:16px 20px;font-size:17px;line-height:1.65}.gs-say b{font-weight:900}' +
      '.gs-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px}.gs-t{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px}.gs-t .k{font-size:13px;color:var(--muted);font-weight:700}.gs-t .v{font-size:28px;font-weight:900;letter-spacing:-.02em;line-height:1.25;font-variant-numeric:tabular-nums}.gs-t .s{font-size:13px;color:var(--muted)}' +
      '.gs-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}.gs-g2{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;margin-top:12px}' +
      '.gs-c{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px;min-width:0}.gs-c h3{margin:0 0 10px;font-size:16px;font-weight:900;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.gs-c h3 small{font-size:12px;font-weight:500;color:var(--muted)}' +
      '.gs-r{display:grid;grid-template-columns:5.5em minmax(0,1fr) 4.6em;align-items:center;gap:8px;font-size:14px;margin:7px 0}.gs-r .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gs-r .b{height:10px;background:var(--track);border-radius:5px;overflow:hidden}.gs-r .b i{display:block;height:100%;background:#111}.gs-r .v{text-align:right;color:var(--muted);font-size:13px;white-space:nowrap}.gs-r .v b{color:var(--fg)}' +
      '.gs-stk{display:flex;height:28px;border-radius:8px;overflow:hidden;margin:4px 0 8px}.gs-stk i{display:flex;align-items:center;justify-content:center;font-size:12px;font-style:normal;font-weight:700;min-width:0}' +
      '.gs-lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--muted)}.gs-lg span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;background:var(--c);vertical-align:-1px;border:1px solid #ccc}' +
      '.gs-hm{display:grid;grid-template-columns:1.6em repeat(8,minmax(0,1fr));gap:3px;font-size:11px;color:var(--muted);align-items:center}.gs-hm span{height:16px;border-radius:3px;background:#111}.gs-hm b{font-weight:500;text-align:center}' +
      '.gs-ch{display:flex;align-items:flex-end;gap:4px;height:130px;padding-top:18px}.gs-ch div{flex:1;display:flex;align-items:flex-end;height:100%;min-width:0}.gs-ch i{width:100%;background:#111;border-radius:3px 3px 0 0;min-height:2px;position:relative}.gs-ch i.cls{background:var(--red)}.gs-ch i em{position:absolute;top:-17px;left:0;right:0;text-align:center;font-size:11px;font-style:normal;font-weight:700}' +
      '.gs-ax{display:flex;gap:4px;margin-top:4px}.gs-ax span{flex:1;text-align:center;font-size:11px;color:var(--muted);white-space:nowrap}' +
      '.gs-top{list-style:none;margin:0;padding:0;counter-reset:n}.gs-top li{display:grid;grid-template-columns:1.6em minmax(0,1fr) auto;gap:8px;padding:8px 0;border-bottom:1px solid var(--line);font-size:14px;align-items:center}.gs-top li:last-child{border:0}.gs-top li:before{counter-increment:n;content:counter(n);font-weight:900;font-size:16px}.gs-top .m{color:var(--muted);font-size:13px;white-space:nowrap}' +
      '.gs-day{margin-top:12px}.gs-dh{font-weight:900;font-size:15px;margin:14px 0 6px;display:flex;gap:8px;align-items:center}.gs-dh .tag{font-size:12px;background:var(--red);color:#fff;border-radius:999px;padding:1px 8px;font-weight:700}' +
      '.gs-v{display:grid;grid-template-columns:4.6em minmax(0,1fr);gap:4px 10px;padding:9px 0;border-top:1px solid var(--line);font-size:14px}.gs-v .h{font-weight:700;font-variant-numeric:tabular-nums}' +
      '.gs-chip{display:inline-block;border:1px solid var(--line);background:var(--paper);border-radius:999px;padding:0 9px;font-size:12.5px;margin:0 4px 3px 0}.gs-chip.k{background:#111;color:#fff;border-color:#111}' +
      '.gs-who{display:inline-block;min-width:2.9em;text-align:center;font-weight:900;font-size:13px;padding:0 8px;border:1.5px solid #111;line-height:1.5;margin:0 6px 3px 0}.gs-who.g{background:#111;color:#fff}.gs-who.w{background:#fff;color:#111}' +
      '.gs-v .pg{color:var(--muted);font-size:13.5px}.gs-lg2{margin-top:2px;line-height:1.7}.gs-lg2 a{text-underline-offset:2px}' +
      '.gs-more{font:inherit;font-size:14px;font-weight:700;background:#fff;border:1.5px solid #111;border-radius:999px;padding:8px 18px;min-height:40px;margin-top:12px;cursor:pointer}' +
      '@media(max-width:820px){.gs-g3{grid-template-columns:1fr 1fr}.gs-g3 .gs-c:last-child{grid-column:1/-1}.gs-g2{grid-template-columns:1fr}}' +
      '@media(max-width:560px){.gs-tiles{grid-template-columns:1fr 1fr}.gs-g3{grid-template-columns:1fr}.gs-say{font-size:16px}}';
    document.head.appendChild(s);
  }
  window.MOKGAGU_GUEST = function (el, o) {
    if (!el || !o.code) return;
    css(); box = el; opt = o;
    el.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-gdays]'), m = e.target.closest && e.target.closest('[data-gmore]');
      if (b) { days = b.getAttribute('data-gdays'); more = false; load(); }
      else if (m) { more = true; paint(); }
    };
    if (got[days]) paint(); else load();
  };
})();
