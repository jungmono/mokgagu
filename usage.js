/* 통계 화면의 「손님 이용 현황」 — 2026-12-18
   시트 스크립트(action=usage, 가족 암호)로 애널리틱스 숫자를 받아 보여 준다. 거믄·힌 기기는 수집에서 빠져 있다. */
(function () {
  var days = '7', got = {}, box, api, code;
  var CH = { 'Direct': '직접 입력·즐겨찾기', 'Organic Search': '검색(네이버·구글 등)', 'Organic Social': '소셜·카카오톡 등', 'Referral': '다른 사이트 링크', 'Unassigned': '알 수 없음', 'Email': '메일', 'Paid Search': '광고 검색' };
  var DV = { mobile: '휴대폰', desktop: '컴퓨터', tablet: '패드' };
  var DAYN = ['일', '월', '화', '수', '목', '금', '토'], HB = ['0-3', '3-6', '6-9', '9-12', '12-15', '15-18', '18-21', '21-24'];
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  function dur(s) { s = Math.round(s); if (s < 60) return s + '초'; var m = Math.floor(s / 60); return m + '분 ' + String(s % 60).padStart(2, '0') + '초'; }
  function title(t) { return String(t || '').replace(/\s*[—–-]\s*조선의 목가구\s*$/, '').replace(/^\(not set\)$/, '(제목 없음)'); }
  function bars(rows, fmtv) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
    return rows.map(function (r) {
      return '<div class="us-r"><span class="n" title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="b"><i style="width:' + Math.max(3, Math.round(r[1] / max * 100)) + '%"></i></span><span class="c">' + (fmtv ? fmtv(r) : fmt(r[1])) + '</span></div>';
    }).join('');
  }
  function classDays() {
    var C = window.MOKGAGU_CLASS, o = {}; if (!C) return o;
    var y = new Date().getFullYear();
    for (var yy = y - 1; yy <= y; yy++) for (var m = 0; m < 12; m++) C.days(yy, m).forEach(function (d) { o[d.replace(/-/g, '')] = 1; });
    return o;
  }
  function paint() {
    if (!box) return;
    var j = got[days], h = '<h2 class="sec">손님 이용 현황 <small>거믄·힌 기기는 빼고 셉니다 · 2026년 12월 13일부터</small></h2>';
    h += '<p style="display:flex;gap:8px;margin:0 0 12px">' + [['7', '최근 7일'], ['30', '30일'], ['all', '전체']].map(function (d) {
      return '<button type="button" data-us="' + d[0] + '" style="font:inherit;padding:5px 14px;border:1.5px solid #111;border-radius:999px;cursor:pointer;background:' + (d[0] === days ? '#111;color:#fff' : '#fff;color:#111') + '">' + d[1] + '</button>';
    }).join('') + '</p>';
    if (!j) h += '<p class="note">불러오는 중…</p>';
    else if (!j.total) h += '<p class="note">지금은 숫자를 가져오지 못했어요. 잠시 뒤 다시 눌러 주세요.</p>';
    else if (!j.total.users) h += '<p class="note">아직 모인 숫자가 없어요. 손님이 다녀간 뒤 하루 이틀 지나면 나타납니다.</p>';
    else {
      var t = j.total, again = Math.max(0, t.users - t.newUsers);
      h += '<div class="us-tiles">' +
        '<div class="us-t"><div class="k">방문한 손님</div><div class="v">' + fmt(t.users) + '명</div></div>' +
        '<div class="us-t"><div class="k">다시 온 손님</div><div class="v">' + Math.round(again / t.users * 100) + '%</div><div class="s">처음 ' + fmt(t.newUsers) + '명 · 재방문 ' + fmt(again) + '명</div></div>' +
        '<div class="us-t"><div class="k">화면 조회수</div><div class="v">' + fmt(t.views) + '</div><div class="s">1인 평균 ' + (t.views / t.users).toFixed(1) + '화면</div></div>' +
        '<div class="us-t"><div class="k">평균 머문 시간</div><div class="v">' + dur(t.engage / t.users) + '</div><div class="s">손님 1명당</div></div></div>';
      var pages = j.pages.map(function (r) { return [title(r[0]), r[1], r[2], r[3]]; });
      var dv = j.devices.map(function (r) { return [DV[r[0]] || r[0], r[1]]; }), dt = dv.reduce(function (a, r) { return a + r[1]; }, 0) || 1;
      h += '<div class="us-g"><div class="us-b"><h3>인기 화면 순위</h3>' + bars(pages, function (r) { return fmt(r[1]) + ' · ' + (r[3] ? dur(r[2] / r[3]) : '-'); }) + '<div class="note">조회수 · 1인 평균 머문 시간</div></div>' +
        '<div class="us-b"><h3>어디서 왔나요</h3>' + bars(j.channels.map(function (r) { return [CH[r[0]] || r[0], r[1]]; }), function (r) { return fmt(r[1]) + '명'; }) +
        '<h3 style="margin-top:16px">기기</h3>' + bars(dv, function (r) { return Math.round(r[1] / dt * 100) + '%'; }) + '</div></div>';
      var cd = classDays(), dl = j.daily, mx = Math.max.apply(null, dl.map(function (r) { return r[1]; })) || 1;
      var heat = {}, hm = 1;
      j.heat.forEach(function (r) { var k = r[0] + '_' + Math.floor(r[1] / 3); heat[k] = (heat[k] || 0) + r[2]; if (heat[k] > hm) hm = heat[k]; });
      var hh = '<b></b>' + HB.map(function (x) { return '<b>' + x + '</b>'; }).join('');
      [1, 2, 3, 4, 5, 6, 0].forEach(function (d) { hh += '<b>' + DAYN[d] + '</b>'; for (var b = 0; b < 8; b++) hh += '<span style="opacity:' + (.06 + (heat[d + '_' + b] || 0) / hm * .94).toFixed(2) + '"></span>'; });
      h += '<div class="us-g" style="grid-template-columns:1.3fr 1fr"><div class="us-b"><h3>날짜별 방문자 <small>빨간 막대 = 수업 날</small></h3><div class="us-ch">' +
        dl.map(function (r) { return '<i class="' + (cd[r[0]] ? 'cls' : '') + '" title="' + r[0].slice(4, 6) + '/' + r[0].slice(6) + ' · ' + r[1] + '명" style="height:' + Math.max(4, Math.round(r[1] / mx * 100)) + '%"></i>'; }).join('') +
        '</div><div class="us-ax"><span>' + (dl.length ? dl[0][0].slice(4, 6) + '/' + dl[0][0].slice(6) : '') + '</span><span>' + (dl.length ? dl[dl.length - 1][0].slice(4, 6) + '/' + dl[dl.length - 1][0].slice(6) : '') + '</span></div></div>' +
        '<div class="us-b"><h3>언제 들어오나요 <small>진할수록 많음</small></h3><div class="us-hm">' + hh + '</div></div></div>';
    }
    box.innerHTML = h;
  }
  function load() {
    var d = days;
    if (got[d] && got[d].total) return paint();
    delete got[d]; paint();
    fetch(api, { method: 'POST', body: JSON.stringify({ action: 'usage', days: d, code: code }) }).then(function (r) { return r.json(); })
      .then(function (j) { got[d] = (j && j.ok && j.total) ? j : {}; paint(); })
      .catch(function () { got[d] = {}; paint(); });
  }
  function css() {
    if (document.getElementById('us-css')) return;
    var s = document.createElement('style'); s.id = 'us-css';
    s.textContent = '#usage{max-width:1000px}.us-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.us-t{border:1px solid #e6e1d9;border-radius:14px;padding:14px;background:#fff}.us-t .k{font-size:13px;color:#756e65;font-weight:700}.us-t .v{font-size:28px;font-weight:900;margin-top:4px}.us-t .s{font-size:12px;color:#756e65}' +
      '.us-g{display:grid;grid-template-columns:1.1fr 1fr;gap:14px;margin-top:14px}.us-b{border:1px solid #e6e1d9;border-radius:14px;padding:14px;background:#fbfaf7;min-width:0}.us-b h3{margin:0 0 10px;font-size:15px}.us-b h3 small{font-weight:400;color:#756e65;font-size:12px}' +
      '.us-r{display:flex;align-items:center;gap:8px;font-size:14px;margin:6px 0}.us-r .n{width:140px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.us-r .b{flex:1;height:12px;background:#eee8dc;border-radius:6px;overflow:hidden}.us-r .b i{display:block;height:100%;background:#111}.us-r .c{min-width:90px;text-align:right;color:#756e65;font-size:13px;white-space:nowrap}' +
      '.us-ch{display:flex;align-items:flex-end;gap:3px;height:120px}.us-ch i{flex:1;background:#111;border-radius:3px 3px 0 0;opacity:.85;min-width:2px}.us-ch i.cls{background:#d8432f;opacity:1}.us-ax{display:flex;justify-content:space-between;font-size:11px;color:#756e65;margin-top:4px}' +
      '.us-hm{display:grid;grid-template-columns:28px repeat(8,1fr);gap:3px;font-size:11px;color:#756e65;align-items:center}.us-hm b{font-weight:500}.us-hm span{height:20px;border-radius:4px;background:#111}' +
      '@media(max-width:700px){.us-tiles{grid-template-columns:repeat(2,1fr)}.us-g,.us-g[style]{grid-template-columns:1fr!important}.us-r .n{width:110px}}';
    document.head.appendChild(s);
  }
  window.MOKGAGU_USAGE = function (el, a, c) {
    if (!el || !c) return;
    css(); box = el; api = a; code = c;
    el.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-us]'); if (b) { days = b.getAttribute('data-us'); load(); } };
    if (got[days]) paint(); else load();
  };
})();
