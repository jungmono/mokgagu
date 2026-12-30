/* 국외소재 한국 목가구 서가 — 국외소재문화유산재단 아카이브 목록(okchf-data.js)을 보여 준다.
   사진은 복사하지 않고 재단의 원본 주소에서 불러와 보인다(끄고 켜기는 okchf-img.js 맨 위 한 줄). 해설은 싣지 않고 원문으로 잇는다. 소장 박물관이 CC0로 공개한 것(D.ph)은 우리 저장소 사진을 쓴다. */
(function () {
  const ON = window.OKCHF_PHOTO_ON, IMG = window.OKCHF_IMG;
  const D = window.OKCHF, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const items = D.rows.map((r, i) => ({ n: i + 1, id: r[0], name: r[1], hj: r[2], cat: D.cats[r[3]], own: D.owners[r[4]], nat: D.nat[r[4]], era: r[5], mat: r[6], size: r[7], no: r[8], div: r[9], ph: D.ph[r[0]] })).sort((a, b) => D.cats.indexOf(a.cat) - D.cats.indexOf(b.cat) || a.n - b.n);   // 기종 차례로 보이기(분류를 바로잡은 기물도 제자리에)
  const src = (x) => `https://www.overseaschf.or.kr/archive/search/category.do?mode=view&srSearchTy=relic&id=${x.id}&iDivCd=${x.div}`;
  const face = (x) => `<span class="ok-hj">${esc(x.hj || x.name)}</span>`;
  $('lead').innerHTML = `<li>국외소재문화유산재단이 해외 박물관을 조사해 공개한 한국 유물 가운데 목가구와 나무 소품 <b>${items.length}</b>점</li>${ON ? '' : '<li>사진과 해설은 재단에 저작권이 있어 원문에서 보도록 이었습니다. 기물을 누르고 「원문에서 사진 보기」를 누르세요.</li>'}`;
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
    $('grid').innerHTML = view.slice(0, shown).map((x, n) => `<button type="button" class="card" data-n="${n}" data-cid="okchf/${x.id}"><div class="ph">${x.ph || ON ? `<img loading="lazy" src="${x.ph ? `thumbs/okchf/${x.n}.jpg` : esc(IMG.url(x.id, 0) || `thumbs/okchf/${x.n}.jpg`)}" data-n="${x.n}" alt="${esc(x.name)}">` : face(x)}</div><div class="bd"><span class="badge">${esc(x.nat)} · ${esc(x.own)}</span><span class="nm">${esc(x.name)}</span><span class="mt">${esc([x.era, x.mat].filter(Boolean).join(' · '))}</span></div></button>`).join('');
    more.hidden = view.length <= shown;
    more.innerHTML = more.hidden ? '' : `<button type="button" class="mr-btn">더 보기 (${view.length - shown}점 남음)</button><small>${shown} / ${view.length}점을 보고 있어요</small>`;
  }
  const dlg = $('dlg'); let cur = 0, pi = 0, pic = () => {};
  function open_(n) {
    cur = (n + view.length) % view.length; const x = view[cur], im = $('d-img');
    dlg.dataset.cid = 'okchf/' + x.id;
    const pics = x.ph ? [x.ph[1]] : Array.from({ length: IMG.count(x.id) }, (_, k) => IMG.url(x.id, k, true)), no = !pics.length;
    im.hidden = no; $('d-main').style.display = no ? 'none' : '';
    $('d-no').innerHTML = no ? `<div class="ok-no">${face(x)}<a class="ok-go" href="${src(x)}" target="_blank" rel="noopener">원문에서 사진 보기</a><small>국외소재문화유산재단 아카이브가 새 창으로 열립니다</small></div>` : '';
    $('d-strip').innerHTML = pics.length > 1 ? pics.map((u, k) => `<button type="button" data-k="${k}" aria-label="${k + 1}번째 사진"><img loading="lazy" src="${esc(IMG.url(x.id, k))}" alt=""></button>`).join('') : '';
    pic = (k) => {
      if (no) { im.removeAttribute('src'); $('d-cap').textContent = ''; $('p-prev').hidden = $('p-next').hidden = true; return; }
      pi = (k + pics.length) % pics.length; im.src = pics[pi]; im.alt = x.name;
      $('p-prev').hidden = $('p-next').hidden = pics.length < 2;
      $('d-cap').textContent = '사진: ' + (x.ph ? x.own + ' (CC0)' : '국외소재문화유산재단 · ' + x.own) + (pics.length > 1 ? ` · ${pi + 1} / ${pics.length}` : '');
      document.querySelectorAll('#d-strip button').forEach((b, i) => b.classList.toggle('on', i === pi));
    };
    pic(0);
    const dl = [['종류', x.cat], ['시대', x.era], ['재질', x.mat], [/×/.test(x.size) && !/[가-힣]/.test(x.size) ? '크기(가로×세로×높이)' : '크기', x.size ? x.size + ' cm' : ''], ['소장품번호', x.no], ['소장', x.own + '(' + x.nat + ')']];
    $('d-info').innerHTML = `<span class="badge">${esc(x.cat)}</span><h3>${esc(x.name)}</h3><div class="hj">${esc(x.hj)}</div><dl>${dl.filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><p style="margin:12px 0 0;padding:8px 12px;background:#f6f4ef;border-radius:10px;font-size:13px;line-height:1.6;color:#444">출처: ${esc(x.own)} · 국외소재문화유산재단 대국민 아카이브 · <a href="${src(x)}" target="_blank" rel="noopener" style="color:#1e4fd8">원문 보기</a></p>`;
    $('d-pos').textContent = `${cur + 1} / ${view.length}`;
    if (!dlg.open) dlg.showModal();
  }
  $('grid').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) open_(+c.dataset.n); });
  if (window.MOKGAGU_PHOTOZOOM) MOKGAGU_PHOTOZOOM.attach({ dialog: dlg, area: dlg.querySelector('.d-img'), next: () => open_(cur + 1), prev: () => open_(cur - 1), canNext: () => view.length > 1, canPrev: () => view.length > 1 });
  $('p-prev').onclick = () => pic(pi - 1); $('p-next').onclick = () => pic(pi + 1);
  $('d-strip').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pic(+b.dataset.k); });
  /* 재단 서버에서 못 받으면 안내 그림으로 */
  document.addEventListener('error', (e) => { const t = e.target; if (t.tagName !== 'IMG' || !/overseaschf/.test(t.src)) return; if (t.dataset.n) t.src = `thumbs/okchf/${t.dataset.n}.jpg`; else if (t.id === 'd-img') t.src = `thumbs/okchf/${view[cur].n}.jpg`; }, true);
  $('d-prev').onclick = () => open_(cur - 1); $('d-next').onclick = () => open_(cur + 1); $('d-close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  render();
})();
