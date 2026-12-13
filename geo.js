/* 통계 화면의 「손님 방문 지역」 — 2026-12-13
   시트 스크립트(action=geo, 가족 암호)로 애널리틱스 숫자를 받아 막대로 보여 준다. */
(function () {
  var days = '7', got = {}, box, api, code;
  var KO = { seoul: '서울', busan: '부산', incheon: '인천', daegu: '대구', daejeon: '대전', gwangju: '광주', ulsan: '울산', sejong: '세종',
    suwon: '수원', seongnam: '성남', goyang: '고양', yongin: '용인', bucheon: '부천', ansan: '안산', anyang: '안양', namyangju: '남양주', hwaseong: '화성',
    pyeongtaek: '평택', uijeongbu: '의정부', siheung: '시흥', paju: '파주', gimpo: '김포', gwangmyeong: '광명', gunpo: '군포', osan: '오산', icheon: '이천',
    yangju: '양주', guri: '구리', anseong: '안성', pocheon: '포천', uiwang: '의왕', hanam: '하남', yeoju: '여주', dongducheon: '동두천', gwacheon: '과천',
    chuncheon: '춘천', wonju: '원주', gangneung: '강릉', sokcho: '속초', cheongju: '청주', chungju: '충주', jecheon: '제천', cheonan: '천안', asan: '아산',
    gongju: '공주', seosan: '서산', jeonju: '전주', gunsan: '군산', iksan: '익산', mokpo: '목포', yeosu: '여수', suncheon: '순천', naju: '나주',
    pohang: '포항', gyeongju: '경주', andong: '안동', gumi: '구미', gyeongsan: '경산', changwon: '창원', jinju: '진주', tongyeong: '통영', gimhae: '김해',
    miryang: '밀양', geoje: '거제', yangsan: '양산', jeju: '제주', seogwipo: '서귀포' };
  var CN = { 'South Korea': '', 'United States': '미국', Japan: '일본', China: '중국' };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function name(r) {
    var country = CN.hasOwnProperty(r[0]) ? CN[r[0]] : r[0], city = r[1];
    if (!city || city === '(not set)') return (country || '') + ' 지역 모름';
    var k = city.toLowerCase().replace(/-(si|gun|gu)$/, '');
    var c = (!country && KO.hasOwnProperty(k)) ? KO[k] : city;
    return (country && country !== '(not set)') ? country + ' ' + c : c;
  }
  function paint() {
    if (!box) return;
    var j = got[days], h = '<h2 class="sec">손님 방문 지역 <small>거믄·힌 기기는 빼고 셉니다 · 2026년 12월 13일부터</small></h2><div style="max-width:520px">';
    h += '<p style="display:flex;gap:8px;margin:0 0 10px">' + [['7', '최근 7일'], ['30', '30일'], ['all', '전체']].map(function (d) {
      return '<button type="button" data-geo="' + d[0] + '" style="font:inherit;padding:5px 14px;border:1.5px solid #111;border-radius:999px;cursor:pointer;background:' + (d[0] === days ? '#111;color:#fff' : '#fff;color:#111') + '">' + d[1] + '</button>';
    }).join('') + '</p>';
    if (!j) h += '<p class="note">불러오는 중…</p>';
    else if (!j.rows) h += '<p class="note">지금은 지역 숫자를 가져오지 못했어요. 잠시 뒤 다시 눌러 주세요.</p>';
    else if (!j.rows.length) h += '<p class="note">아직 모인 숫자가 없어요. 손님이 다녀간 뒤 하루 이틀 지나면 나타납니다.</p>';
    else {
      var list = j.rows.slice(0, 10), rest = j.rows.slice(10).reduce(function (a, r) { return a + r[2]; }, 0);
      var rows = list.map(function (r) { return [name(r), r[2]]; });
      if (rest) rows.push(['그 밖', rest]);
      var max = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
      h += rows.map(function (r) {
        return '<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><span style="width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r[0]) + '</span><span style="flex:1"><i style="display:block;height:10px;border-radius:4px;background:#111;width:' + Math.round(r[1] / max * 100) + '%"></i></span><span style="width:48px;text-align:right">' + r[1] + '명</span></div>';
      }).join('');
    }
    box.innerHTML = h + '</div>';
  }
  function load() {
    var d = days;
    if (got[d] && got[d].rows) return paint();
    delete got[d]; paint();
    fetch(api, { method: 'POST', body: JSON.stringify({ action: 'geo', days: d, code: code }) }).then(function (r) { return r.json(); })
      .then(function (j) { got[d] = (j && j.ok && j.rows) ? j : {}; paint(); })
      .catch(function () { got[d] = {}; paint(); });
  }
  window.MOKGAGU_GEO = function (el, a, c) {
    if (!el || !c) return;
    box = el; api = a; code = c;
    el.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-geo]'); if (b) { days = b.getAttribute('data-geo'); load(); } };
    if (got[days]) paint(); else load();
  };
})();
