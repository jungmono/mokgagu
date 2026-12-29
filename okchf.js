/* 국외소재 한국 목가구 서가 — 국외소재문화유산재단 아카이브 목록(okchf-data.js)을 보여 준다.
   사진·해설의 저작권은 재단에 있어 싣지 않고 원문으로 잇는다. 소장 박물관이 CC0로 공개한 것(D.ph)만 사진을 보인다. */
(function () {
  const D = window.OKCHF, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const items = D.rows.map((r, i) => ({ n: i + 1, id: r[0], name: r[1], hj: r[2], cat: D.cats[r[3]], own: D.owners[r[4]], nat: D.nat[r[4]], era: r[5], mat: r[6], size: r[7], no: r[8], div: r[9], ph: D.ph[r[0]] }));
  const src = (x) => `https://www.overseaschf.or.kr/archive/search/category.do?mode=view&srSearchTy=relic&id=${x.id}&iDivCd=${x.div}`;
  const face = (x) => `<span class="ok-hj">${esc(x.hj || x.name)}</span>`;
  $('lead').innerHTML = `<li>국외소재문화유산재단이 해외 박물관을 조사해 공개한 한국 유물 가운데 목가구와 나무 소품 <b>${items.length}</b>점</li><li>사진과 해설은 재단에 저작권이 있어 원문에서 보도록 이었습니다. 기물을 누르고 「원문에서 사진 보기」를 누르세요.</li>`;
  let cat = '', own = '', q = '', shown = 60, view = [];
  const count = (f) => items.filter(f).length;
  function tiles() {
    const t = (k, v, on, n) => `<button type="button" class="tile${on ? ' on' : ''}" data-${k}="${esc(v)}"><div class="k">${esc(v || '전체')}</div><div class="v">${n}<small>점</small></div></button>`;
    $('tiles').innerHTML = t('c', '', !cat && !own, items.length) + D.cats.map((c) => t('c', c, cat === c, count((x) => x.cat === c && (!own || x.own === own)))).join('') + D.owners.map((o) => t('o', o, own === o, count((x) => x.own === o && (!cat || x.cat === cat)))).join('');
  }
  $('tiles').addEventListener('click', (e) => {
    const b = e.target.closest('.tile'); if (!b) return;
    if (b.dataset.o) own = own === b.dataset.o ? '' : b.dataset.o; else if (b.dataset.c) cat = cat === b.dataset.c ? '' : b.dataset.c; else cat = own = '';
    shown = 60; render();
  });
  $('q').addEventListener('input', (e) => { q = e.target.value.trim(); shown = 60; render(); });
  const more = document.createElement('div'); more.className = 'mr-wrap'; $('grid').after(more);
  more.addEventListener('click', (e) => { if (e.target.closest('.mr-btn')) { shown += 120; render(); } });
  function render() {
    tiles();
    view = items.filter((x) => (!cat || x.cat === cat) && (!own || x.own === own) && (!q || [x.name, x.hj, x.mat, x.era, x.own, x.nat, x.no].join(' ').includes(q)));
    $('cnt').textContent = view.length + '점';
    $('grid').innerHTML = view.slice(0, shown).map((x, n) => `<button type="button" class="card" data-n="${n}" data-cid="okchf/${x.id}"><div class="ph">${x.ph ? `<img loading="lazy" src="thumbs/okchf/${x.n}.jpg" alt="${esc(x.name)}">` : face(x)}</div><div class="bd"><span class="badge">${esc(x.nat)} · ${esc(x.own)}</span><span class="nm">${esc(x.name)}</span><span class="mt">${esc([x.era, x.mat].filter(Boolean).join(' · '))}</span></div></button>`).join('');
    more.hidden = view.length <= shown;
    more.innerHTML = more.hidden ? '' : `<button type="button" class="mr-btn">더 보기 (${view.length - shown}점 남음)</button><small>${shown} / ${view.length}점을 보고 있어요</small>`;
  }
  const dlg = $('dlg'); let cur = 0;
  function open_(n) {
    cur = (n + view.length) % view.length; const x = view[cur], im = $('d-img');
    dlg.dataset.cid = 'okchf/' + x.id;
    $('p-prev').hidden = $('p-next').hidden = true; $('d-strip').innerHTML = '';
    if (x.ph) { im.src = x.ph[1]; im.alt = x.name; } else im.removeAttribute('src');
    im.hidden = !x.ph; $('d-main').style.display = x.ph ? '' : 'none';
    $('d-cap').textContent = x.ph ? '사진: ' + x.own + ' (CC0)' : '';
    $('d-no').innerHTML = x.ph ? '' : `<div class="ok-no">${face(x)}<a class="ok-go" href="${src(x)}" target="_blank" rel="noopener">원문에서 사진 보기</a><small>국외소재문화유산재단 아카이브가 새 창으로 열립니다</small></div>`;
    const dl = [['종류', x.cat], ['시대', x.era], ['재질', x.mat], [/×/.test(x.size) && !/[가-힣]/.test(x.size) ? '크기(가로×세로×높이)' : '크기', x.size ? x.size + ' cm' : ''], ['소장품번호', x.no], ['소장', x.own + '(' + x.nat + ')']];
    $('d-info').innerHTML = `<span class="badge">${esc(x.cat)}</span><h3>${esc(x.name)}</h3><div class="hj">${esc(x.hj)}</div><dl>${dl.filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><p style="margin:12px 0 0;padding:8px 12px;background:#f6f4ef;border-radius:10px;font-size:13px;line-height:1.6;color:#444">출처: 국외소재문화유산재단 대국민 아카이브 · <a href="${src(x)}" target="_blank" rel="noopener" style="color:#1e4fd8">원문 보기</a></p>`;
    $('d-pos').textContent = `${cur + 1} / ${view.length}`;
    if (!dlg.open) dlg.showModal();
  }
  $('grid').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) open_(+c.dataset.n); });
  if (window.MOKGAGU_PHOTOZOOM) MOKGAGU_PHOTOZOOM.attach({ dialog: dlg, area: dlg.querySelector('.d-img'), next: () => open_(cur + 1), prev: () => open_(cur - 1), canNext: () => view.length > 1, canPrev: () => view.length > 1 });
  $('d-prev').onclick = () => open_(cur - 1); $('d-next').onclick = () => open_(cur + 1); $('d-close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  render();
})();
