/* 메뉴 목록 — 한 곳. 머리줄 메뉴(homebtn.js)·탐색 도구 머리(tools-head.js)·첫 화면(index.html)이 함께 읽는다.
   탐색 도구를 더하거나 이름을 바꿀 때는 아래 TOOLS 한 곳만 고친다. 2026-11-16
   k 도구 키 · href 화면 · ext 다른 사이트(새 창, ↗ 표시) · lock 거믄·힌 전용(🔒 표시) · n 메뉴·탭 이름 · s 휴대폰 짧은 이름 · d 첫 화면 타일 설명 · title/sub 도구 화면 제목·설명(없으면 생략) */
window.MOKGAGU_TOOLS = [
  { k: 'map', href: 'bandaji-map.html', n: '반닫이여지도', s: '여지도', d: '지역별 반닫이(궤)', title: '반닫이(궤)여지도', sub: '' },
  { k: 'ruler', href: 'region-ruler.html', n: '비례로 보는 반닫이', s: '비례', d: '가로 세로 비율로 보는 반닫이', title: '비례로 보는 반닫이', sub: '가로 세로 비율로 보는 반닫이' },
  { k: 'quiz', href: 'region-quiz.html', n: '반닫이 퀴즈', s: '퀴즈', d: '사진으로 반닫이 지역 맞추기', title: '반닫이 퀴즈', sub: '사진으로 반닫이 지역 맞추기' },
  { k: 'room', href: 'room.html', n: '우리 집에 놓아 보기', s: '집에 배치', d: '내 방에 기물을 놓아 봅니다', title: '우리 집에 놓아 보기', sub: '암호 없이 누구나 씁니다. 방 크기와 기물 치수만 넣으면 됩니다.' },
  { k: 'docent', href: '#docent', ext: 1, lock: 1, n: '목가구 도슨트', s: '도슨트', d: '묻고 사진으로 보는 목가구 이야기' },
  { k: 'find', href: 'https://claude.ai/artifact/7JrHGKPQ72y4djSvgSACyB', ext: 1, n: '장석 감정실', s: '감정실', d: '장석 사진으로 반닫이 지역 감정' },
  { k: 'auction', href: 'auction-stats.html', n: '경매 시세', s: '경매시세', d: '종류별 낙찰가 흐름', title: '경매 시세', sub: '아이옥션·마이아트옥션·서울옥션 낙찰가를 종류별로 봅니다' }
];
/* 자료 묶음 이름 (books.js 의 group 값과 짝) */
window.MOKGAGU_FOLDERS = [['museum', '박물관자료'], ['auction', '경매자료'], ['ref', '도움자료']];
/* 자료 묶음 펼침 메뉴에 쓰는 짧은 도록 이름 */
window.MOKGAGU_SHORT = { 'museums-open': '공개자료 모음', seoulhm: '서울역사박물관', nfm: '국립민속박물관', gjfolk: '광주민속박물관', dgu: '대구대박물관', yecheon: '예천박물관', sokcho: '속초박물관', miribeol: '미리벌민속박물관', andong: '안동시립민속박물관', jeonjudae: '전주대박물관', busancity: '부산시립박물관', wonjuemu: '원주역사박물관', wonju: '우리 나전', sangju: '상주박물관', gimhae: '김해목재박물관', namgaram: '남가람박물관', bupyeong: '부평역사박물관', gyeongun: '경운박물관', tongyeong: '통영시립박물관', ulsan: '울산박물관', snu: '서울대학교박물관', cheonan: '천안박물관', dolmun: '제주돌문화공원', gwangju: '국립광주박물관', gbforest: '경북산림과학박물관', sooltema: '술테마박물관', jnagri: '전남농업박물관', busanpo: '부산포민속박물관', jejufolk: '제주민속자연사박물관', nmdaegu: '국립대구박물관', songpa: '송파책박물관', hwaseong: '화성역사박물관', cwfolk: '창원역사민속관', chuncheon: '국립춘천박물관', samcheok: '삼척시립박물관', sosu: '소수박물관', nmjeonju: '국립전주박물관', hanbat: '한밭교육박물관', ojukheon: '오죽헌시립박물관', nmjeju: '국립제주박물관', dgcity: '대구향토역사관', daegwallyeong: '대관령박물관', eunpyeong: '은평한옥박물관', haenyeo: '해녀박물관', unjoru: '운조루유물전시관', jeonjuhist: '전주역사박물관', dgmodern: '대구근대역사관', hanlim: '김해한림박물관', cheongsong: '청송민속박물관', yeungnam: '영남대박물관', sookmyung: '숙명여대박물관', dgedu: '대구교육박물관', yeongcheon: '영천역사박물관', changnyeong: '창녕박물관', ghfolk: '김해민속박물관', masan: '마산박물관', miryang: '밀양시립박물관', nmjinju: '국립진주박물관', onyang: '온양민속박물관', silpae: '실패(실감개)', sopum: '나무 소품(국립)', okchf: '국외소재 목가구', nmk: '국립중앙박물관', heritage: '국가유산', ewha: '이화여대박물관', horim: '호림박물관', yerang: '예랑방·고목당', enar: '예나르', dugaheon: '두가헌', hoam: '호암미술관', mukgallery: '묵갤러리', seoulauction: '서울옥션', overseas: '해외경매', kauction: 'K옥션', myart: '마이아트옥션', auction: '아이옥션', jikmul: '직물', dojagi: '도자기', najeon: '나전·화각', geumsok: '금속공예', wajeon: '와전', seokjo: '궁능석조물' };

/* 목가구 도슨트는 거믄·힌만 (2026-12-17) — 「누구세요?」에서 거믄·힌으로 들어온 기기만 열고, 그 밖에는 안내 창.
   세 곳(첫 화면 타일·머리줄 메뉴·탐색 도구 머리)의 링크가 모두 href="#docent" 라서 여기 한 곳에서 거른다. */
(function () {
  if (window.MOKGAGU_DOCENT_GATE) return; window.MOKGAGU_DOCENT_GATE = 1;
  var URL_D = 'https://claude.ai/artifact/BebeJ2nif712TWophLRKfn', dlg;
  function get(st, k) { try { return window[st].getItem(k) || ''; } catch (e) { return ''; } }
  function allowed() {   /* likes.js 의 me() 와 같은 기준 */
    var who = get('localStorage', 'mokgagu_lk_shared') === '1' ? get('sessionStorage', 'mokgagu_lk_who_s') : get('localStorage', 'mokgagu_cm_who');
    return (who === '거믄' || who === '힌') && get('localStorage', 'mokgagu_cm_fam') === '1' && !!get('localStorage', 'mokgagu_cm_code');
  }
  function askWho() {
    if (window.MOKGAGU_LIKES) { window.MOKGAGU_LIKES.ask(); return; }
    var s = document.createElement('script'); s.src = 'likes.js'; s.onload = function () { if (window.MOKGAGU_LIKES) window.MOKGAGU_LIKES.ask(); }; document.head.appendChild(s);
  }
  function deny() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.setAttribute('aria-label', '목가구 도슨트 안내'); dlg.setAttribute('data-noshare', '1');
      dlg.style.cssText = 'max-width:300px;border:1px solid #d8c9a3;border-radius:14px;padding:22px 20px 16px;text-align:center;color:#111;background:#fff;font-family:inherit';
      var b = 'font:inherit;font-weight:700;font-size:15px;border-radius:999px;padding:9px 18px;cursor:pointer;';
      dlg.innerHTML = '<p style="margin:0 0 6px;font-weight:700;font-size:17px">사용할 수 없습니다</p><p style="margin:0 0 16px;font-size:14px;line-height:1.6">목가구 도슨트는 거믄과 힌만<br>사용할 수 있습니다.</p>' +
        '<button type="button" data-x style="' + b + 'border:1.5px solid #111;background:#111;color:#fff">닫기</button>' +
        '<p style="margin:12px 0 0"><button type="button" data-who style="font:inherit;font-size:12.5px;border:0;background:none;color:#6b6252;text-decoration:underline;cursor:pointer">거믄·힌이면 여기서 확인</button></p>';
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg || e.target.closest('[data-x]')) dlg.close();
        else if (e.target.closest('[data-who]')) { dlg.close(); askWho(); }
      });
      document.body.appendChild(dlg);
    }
    if (!dlg.open) dlg.showModal();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#docent"]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    if (allowed()) window.open(URL_D, '_blank', 'noopener'); else deny();
  }, true);
})();

/* 장석 감정실 「사진 찍기」가 바로 카메라로 열리게 (2026-12-29) — 거믄으로 들어온 기기만. 힌·벗은 전과 같은 감정실이 열린다.
   · 컴퓨터: 카메라 권한이 있는 거믄 소유 감정실(PC)로 연다.
   · 안드로이드: Claude 앱 안에서는 카메라가 열리지 않아, 앱 대신 크롬으로 연다.
   크롬이 아닌 곳에서도 MOKGAGU_FIND.chrome(주소) 로 쓸 수 있다(jangseok-find.html?cam). */
(function () {
  if (window.MOKGAGU_FIND) return;
  var ALL = 'https://claude.ai/artifact/7JrHGKPQ72y4djSvgSACyB', PC = 'https://claude.ai/artifact/12ACbjcNjDEmsmu77AA1RM';
  var android = /Android/i.test(navigator.userAgent), phone = android || /iPhone|iPad/i.test(navigator.userAgent) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function get(st, k) { try { return window[st].getItem(k) || ''; } catch (e) { return ''; } }
  function black() {   /* likes.js 의 me() 와 같은 기준 */
    var who = get('localStorage', 'mokgagu_lk_shared') === '1' ? get('sessionStorage', 'mokgagu_lk_who_s') : get('localStorage', 'mokgagu_cm_who');
    return who === '거믄' && get('localStorage', 'mokgagu_cm_fam') === '1' && !!get('localStorage', 'mokgagu_cm_code');
  }
  function chrome(u) { return 'intent://' + u.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u) + ';end'; }
  window.MOKGAGU_FIND = { url: ALL, android: android, chrome: chrome };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="' + ALL + '"]'); if (!a || !black()) return;
    if (!phone) { a.href = PC; return; }
    if (android) { e.preventDefault(); e.stopPropagation(); location.href = chrome(ALL); }
  }, true);
})();
