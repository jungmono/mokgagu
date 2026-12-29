/* 거믄·힌의 방(공부방·통계·비교하기)은 거믄·힌만 (MONO 2026-12-29)
   - 「벗으로 보는 중」이면 가족 암호가 저장된 기기라도 열지 않는다. 비교하기는 자체 잠금이 없어 가족 암호가 없는 손님도 여기서 막는다.
   - 막힌 동안 window.MOKGAGU_BLOCKED = true. 각 화면은 이 값을 보고 자료를 부르지 않는다.
   - 거믄·힌을 고르면 새로 연다(암호를 넣어 둔 기기는 다시 묻지 않음). <head>에서 defer 없이 부른다. */
(function () {
  var d = document, w = window, CMP = /compare\.html$/.test(location.pathname);
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function beot() { try { return (ls('mokgagu_lk_shared') === '1' ? sessionStorage.getItem('mokgagu_lk_who_s') : ls('mokgagu_cm_who')) === '벗'; } catch (e) { return false; } }
  function fam() { return !!ls('mokgagu_study_pw') || (ls('mokgagu_cm_fam') === '1' && !!ls('mokgagu_cm_code')); }
  function blocked() { return beot() || (CMP && !fam()); }
  var was = w.MOKGAGU_BLOCKED = blocked();
  function again() { if (blocked() !== was) location.reload(); }
  w.addEventListener('mokgagu-who', function () { setTimeout(again, 400); });   /* 고르는 창이 닫히며 하는 「뒤로」(dlgback.js)가 끝난 뒤에. 겹치면 새로 열기가 취소된다 */
  w.addEventListener('pageshow', function (e) { if (e.persisted) again(); });
  if (!was) return;
  d.documentElement.classList.add('fg');
  var css = d.createElement('style');
  css.textContent = 'html.fg body>*:not(#ub):not(#ub-m):not(#fg):not(dialog){display:none!important}' +
    '#fg{max-width:380px;margin:60px auto;padding:30px 24px;text-align:center;border:1px solid #e6e1d9;border-radius:18px;background:#fff;color:#1d1b18}#fg img{width:84px}#fg h2{margin:10px 0 18px;font-size:19px;font-weight:900}' +
    '#fg a,#fg button{display:block;width:100%;box-sizing:border-box;margin-top:10px;padding:12px;border:1.5px solid #111;border-radius:12px;font:inherit;font-size:16px;font-weight:800;text-decoration:none;cursor:pointer;background:#fff;color:#111}#fg a{background:#111;color:#fff}';
  d.head.appendChild(css);
  function ask() {
    if (w.MOKGAGU_LIKES) { w.MOKGAGU_LIKES.ask(); return; }
    var s = d.createElement('script'); s.src = 'likes.js?v=20261229b'; s.onload = function () { if (w.MOKGAGU_LIKES) w.MOKGAGU_LIKES.ask(); }; d.head.appendChild(s);
  }
  d.addEventListener('DOMContentLoaded', function () {
    var b = d.createElement('div'); b.id = 'fg';
    b.innerHTML = '<img src="mark_angwe.png" alt=""><h2>거믄 · 힌만 볼 수 있는 방이에요</h2><a href="index.html">첫 화면으로</a><button type="button">거믄 · 힌 고르기</button>';
    b.querySelector('button').onclick = ask; d.body.appendChild(b);
  });
})();
