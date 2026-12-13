/* 방문 지역 통계(Google 애널리틱스) — 2026-12-13
   - 거믄·힌(가족 비밀번호)으로 들어온 기기, 창 안에 띄운 화면, 공개 주소가 아닌 곳에서는 켜지 않는다
   - 광고 기능은 끄고, 주소는 화면 이름까지만 보낸다(# ? 뒤는 보내지 않음) */
(function () {
  if (window.MOKGAGU_GA) return; window.MOKGAGU_GA = 1;
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  if (location.hostname !== 'jungmono.github.io' || /[?&]embed=1/.test(location.search)) return;
  if (ls('mokgagu_study_pw') || (ls('mokgagu_cm_fam') === '1' && ls('mokgagu_cm_code'))) return;
  var ID = 'G-DCV6FL6W8C';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, page_location: location.origin + location.pathname });
  var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
})();
