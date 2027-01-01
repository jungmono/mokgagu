/* 보던 화면 위에 기물 사진 창만 띄운다 — 닫으면(✕·뒤로가기·Esc) 있던 자리 그대로.
   index.html#see=… 링크와 「최근 본 기물」「좋아요 모아보기」에서 씀 (공부방·통계).
   data-seq 가 붙은 링크는 통계가 자기 사진 창(좌우 넘기기)으로 열므로 건드리지 않는다 */
(function () {
  if (window.MOKGAGU_SEE) return;
  var box = null, timer = 0, pushed = false;
  function url(see) {   // see = '<도록>/<id>' (주소용으로 인코딩된 값)
    var p = see.split('/'), rest = p.slice(1).join('/');
    return p[0] === 'col' ? 'collection.html?embed=1#open=' + rest : 'index.html?embed=1#see=' + see;
  }
  function remove() { clearInterval(timer); if (box) box.remove(); box = null; document.documentElement.style.overflow = ''; }
  function close() { if (!box) return; remove(); if (pushed) { pushed = false; history.back(); } }
  function open(see) {
    var b = decodeURIComponent(see.split('/')[0]);
    if (b === 'seoul' || b === 'overseas') { window.open(b === 'seoul' ? 'seoulauction.html' : 'overseas.html', '_blank'); return; }
    remove();
    box = document.createElement('div'); box.id = 'see-box';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.35)';
    box.innerHTML = '<p style="position:absolute;top:45%;width:100%;text-align:center;color:#fff;font-size:16px">사진을 불러오는 중…</p>' +
      '<button type="button" style="position:absolute;top:14px;right:14px;font:inherit;font-size:14px;background:#fff;border:1px solid #111;border-radius:999px;padding:8px 16px;cursor:pointer">닫기</button>';
    box.querySelector('button').onclick = close;
    var f = document.createElement('iframe'); f.title = '기물 사진'; f.src = url(see);
    f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;color-scheme:normal;opacity:0';
    box.appendChild(f); document.body.appendChild(box); document.documentElement.style.overflow = 'hidden';
    if (!pushed) { history.pushState({ mksee: 1 }, '', location.href); pushed = true; }
    var n = 0;
    timer = setInterval(function () {   // 사진 창이 열리면 보여 주고 임시 「닫기」는 치운다
      var d = null; try { d = f.contentDocument.querySelector('dialog[open]'); } catch (e) {}
      if (d) { clearInterval(timer); f.style.opacity = '1'; box.style.background = 'none'; box.querySelector('p').remove(); box.querySelector('button').remove(); f.focus(); }
      else if (++n === 150) box.querySelector('p').textContent = '사진을 열지 못했어요. 오른쪽 위 「닫기」를 눌러 주세요.';
    }, 100);
  }
  window.MOKGAGU_SEE = open;
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'mokgagu-see-close') close(); });
  window.addEventListener('popstate', function () { if (box) { pushed = false; remove(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="index.html#see="]');
    if (!a || a.dataset.seq || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); open(a.getAttribute('href').slice('index.html#see='.length));
  }, true);
})();
