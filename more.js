/* 큰 도록·검색 결과 목록을 처음에는 60점만 보여 주고 「더 보기」로 이어 보여 준다.
   카드는 그대로 두고 숨기기만 하므로(번호·사진 창 넘기기·공유는 그대로) 어느 도록에서나 같은 방식으로 쓴다. */
(function () {
  var STEP = 60, SEL = ['grid', 'gallery'];   /* 첫 화면 검색 결과(r-grid)는 index.html 이 직접 나눠 그림 */   /* gallery = 도록 화면의 「사진으로 보기」 격자 */
  var ok = document.getElementById('ds-items') || /(^|\/)(index\.html)?$/.test(location.pathname);
  if (!ok) return;
  var css = document.createElement('style');
  css.textContent = '#grid>[hidden],#r-grid>[hidden],#gallery>[hidden]{display:none!important}';
  document.head.appendChild(css);
  function wire(g) {
    var shown = STEP, busy = false;
    var wrap = document.createElement('div'); wrap.className = 'mr-wrap'; wrap.hidden = true; g.parentNode.insertBefore(wrap, g.nextSibling);
    function apply() {
      var k = g.children, n = k.length;
      for (var i = 0; i < n; i++) k[i].hidden = i >= shown;
      var left = n - shown;
      if (left <= 0) { wrap.hidden = true; return; }
      wrap.hidden = false;
      wrap.innerHTML = '<button type="button" class="mr-btn" data-m="1">더 보기 (' + left.toLocaleString('ko-KR') + '점 남음)</button><small>' + shown.toLocaleString('ko-KR') + ' / ' + n.toLocaleString('ko-KR') + '점을 보고 있어요</small>';
    }
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      shown = b.dataset.all ? g.children.length : shown + STEP; apply();
    });
    new MutationObserver(function () { if (busy) return; busy = true; shown = STEP; apply(); busy = false; }).observe(g, { childList: true });
    apply();
  }
  function go() { SEL.forEach(function (id) { var g = document.getElementById(id); if (g && !g._mr) { g._mr = 1; wire(g); } }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
