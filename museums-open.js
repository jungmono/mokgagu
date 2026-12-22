/* 박물관 공개자료 모음(museums-open.html) — data/museums/*.json 을 읽어 카드·사진 창을 그린다. 사진 창은 다른 도록(emu-shelf.js)과 같은 #dlg 양식 */
(function () {
  const $ = (i) => document.getElementById(i);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SRC = { emuseum: 'e뮤지엄', khs: '국가유산청', seoulhm: '서울역사박물관', gogung: '국립고궁박물관', met: '메트로폴리탄', vam: 'V&A', aic: '시카고 미술관', cleveland: '클리블랜드 미술관' };
  const safe = (u) => (/^https:\/\//.test(u || '') || /^thumbs\//.test(u || '') ? u : '');
  const code = (o) => (o.license && o.license.code) || '';
  const thumb = (o) => (code(o) ? safe(o.image) : '');
  const full = (o) => (code(o) ? safe(o.image_full) || safe(o.image) : '');
  const cid = (o) => (o.source === 'emuseum' ? 'emuseum/' + o.object_id : 'open/' + o.uid.replace(/[^\w.-]+/g, '-'));
  const mus = (o) => o.museum || o.museum_en || SRC[o.source] || '';
  const licTxt = (o) => { const c = code(o); return c === 'CC0' ? 'CC0' : c === 'VA-TERMS' ? 'V&A 비상업' : /^KOGL-(\d)/.test(c) ? '공공누리 ' + c.slice(5) + '유형' : (o.license && o.license.label) || c; };
  const SRCLIC = { emuseum: '공공누리', met: 'CC0(누구나 자유 이용)', aic: 'CC0(누구나 자유 이용)', cleveland: 'CC0(누구나 자유 이용)', vam: 'V&A 비상업 이용', khs: '출처 표시', seoulhm: '공공누리', gogung: '공공누리' };
  let ALL = [], view = [], shown = 0, kind = '', src = '', cur = 0;
  const PAGE = 120;
  function match(o) {
    const q = $('q').value.trim().toLowerCase(), m = $('mu').value, l = $('li').value, c = code(o);
    if (src && o.source !== src) return false;
    if (m && mus(o) !== m) return false;
    if (l === 'CC0' && c !== 'CC0') return false;
    if (l === 'KOGL' && !/^KOGL/.test(c)) return false;
    if (kind && (o.kind || '') !== kind) return false;
    if (q && [o.title, o.title_alt, mus(o), o.museum_en, o.kind, o.material, o.classification, o.period, o.accession_no].join(' ').toLowerCase().indexOf(q) < 0) return false;
    return true;
  }
  function card(o, n) {
    const s = thumb(o);
    return `<button type="button" class="card" data-n="${n}" data-cid="${esc(cid(o))}"><div class="ph"><img loading="lazy" src="${esc(s)}" alt="${esc(o.title)}" onerror="this.closest('.card').hidden=true"></div><div class="bd">${o.kind ? `<span class="badge">${esc(o.kind)}</span>` : ''}<span class="nm">${esc(o.title)}</span><span class="mu">${esc(mus(o))}</span><span class="mt">${esc([o.accession_no, o.period].filter(Boolean).join(' · '))}</span></div></button>`;
  }
  function render() {
    view = ALL.filter(match); shown = 0; $('grid').innerHTML = '';
    $('cnt').textContent = view.length.toLocaleString() + '점 / 전체 ' + ALL.length.toLocaleString() + '점';
    if (!view.length) { $('more').hidden = true; $('grid').innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px 10px;color:#6b665e">고른 조건에 맞는 기물이 없어요.<br><button type="button" class="mr-btn" id="reset" style="margin-top:14px">전체 보기</button></div>'; return; }
    more();
  }
  function more() {
    let h = ''; const end = Math.min(shown + PAGE, view.length);
    for (let i = shown; i < end; i++) h += card(view[i], i);
    $('grid').insertAdjacentHTML('beforeend', h); shown = end; $('more').hidden = shown >= view.length;
    $('more').innerHTML = shown < view.length ? `<button type="button" class="mr-btn">더 보기 (${(view.length - shown).toLocaleString('ko-KR')}점 남음)</button><small>${shown.toLocaleString('ko-KR')} / ${view.length.toLocaleString('ko-KR')}점을 보고 있어요</small>` : '';
  }
  const dlg = $('dlg');
  const row = (k, v) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '');
  function open_(n) {
    if (!view.length) return;
    cur = (n + view.length) % view.length; const o = view[cur], im = $('d-img'), t = thumb(o), f = full(o);
    dlg.dataset.cid = cid(o);
    $('d-strip').innerHTML = ''; $('p-prev').hidden = $('p-next').hidden = true;
    if (t || f) {
      im.hidden = false; im.alt = o.title; im.src = t || f;
      if (f && f !== t) { const hi = new Image(); hi.onload = () => { if (view[cur] === o) im.src = hi.src; }; hi.src = f; }
      $('d-cap').textContent = '';
    } else {
      im.removeAttribute('src'); im.hidden = true;
      $('d-cap').textContent = code(o) ? '원문에 사진이 없습니다.' : '이용조건이 원문에 없어 사진을 싣지 않았습니다. 원문 링크에서 보세요.';
    }
    const L = o.license || {}, lt = esc(licTxt(o));
    const credit = [esc(mus(o)), esc(SRC[o.source] || o.source)].filter((v, i, a) => v && a.indexOf(v) === i).join(' · ') + ' · ' + (L.url ? `<a href="${esc(L.url)}" target="_blank" rel="noopener">${lt}</a>` : lt) + (safe(o.url) ? ` · <a href="${esc(o.url)}" target="_blank" rel="noopener">원문 보기</a>` : '');
    $('d-info').innerHTML = `${o.kind ? `<span class="badge">${esc(o.kind)}</span>` : ''}<h3>${esc(o.title)}</h3><div class="hj">${esc(o.title_alt || '')}</div><dl>${row('시대', o.period)}${row('재질', o.material)}${row('크기', o.dimensions)}${row('분류', o.classification)}${row('소장품번호', o.accession_no)}${row('소장', mus(o))}</dl>${o.description ? `<p class="ds">${esc(o.description)}</p>` : ''}<div class="src">출처: ${credit}</div>`;
    $('d-pos').textContent = `${cur + 1} / ${view.length}`;
    if (!dlg.open) dlg.showModal();
  }
  $('grid').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) open_(+c.dataset.n); });
  $('more').onclick = (e) => { if (e.target.closest('.mr-btn')) more(); };
  if (window.MOKGAGU_PHOTOZOOM) MOKGAGU_PHOTOZOOM.attach({ dialog: dlg, area: $('d-main'), next: () => open_(cur + 1), prev: () => open_(cur - 1), canNext: () => view.length > 1, canPrev: () => view.length > 1 });
  $('d-prev').onclick = () => open_(cur - 1);
  $('d-next').onclick = () => open_(cur + 1);
  $('d-close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  let tm; $('q').oninput = () => { clearTimeout(tm); tm = setTimeout(render, 200); };
  $('mu').onchange = render; $('li').onchange = render;
  $('srcs').onclick = (e) => { const b = e.target.closest('.tile'); if (!b) return; src = src === b.dataset.s ? '' : b.dataset.s; kind = ''; [].forEach.call($('srcs').children, (t) => t.classList.toggle('on', t.dataset.s === src)); drawFilters(); render(); };
  $('kinds').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; kind = b.dataset.k; [].forEach.call($('kinds').querySelectorAll('.chip'), (c) => c.classList.toggle('on', c === b)); render(); };
  /* 박물관 고르기·종류 단추는 고른 출처 안에서 센다(0점은 숨김) */
  function drawFilters() {
    const m = {}, k = {}, base = ALL.filter((o) => !src || o.source === src);
    base.forEach((o) => { const x = mus(o); if (x) m[x] = (m[x] || 0) + 1; if (o.kind) k[o.kind] = (k[o.kind] || 0) + 1; });
    $('mu').innerHTML = '<option value="">모든 박물관</option>' + Object.keys(m).sort((a, b) => m[b] - m[a]).map((x) => `<option value="${esc(x)}">${esc(x)} (${m[x]})</option>`).join('');
    const min = base.length > 300 ? 3 : 1;
    $('kinds').innerHTML = '<span class="lab">종류</span><button type="button" class="chip on" data-k="">전체</button>' + Object.keys(k).filter((x) => k[x] >= min).sort((a, b) => k[b] - k[a]).slice(0, 30).map((x) => `<button type="button" class="chip" data-k="${esc(x)}">${esc(x)}<span class="n">${k[x]}</span></button>`).join('');
  }
  function resetAll() {
    src = ''; kind = ''; $('q').value = ''; $('li').value = '';
    [].forEach.call($('srcs').children, (t) => t.classList.toggle('on', t.dataset.s === ''));
    drawFilters(); render();
  }
  $('grid').addEventListener('click', (e) => { if (e.target.closest('#reset')) resetAll(); });
  function setup() { drawFilters(); render(); }
  fetch('data/museums/index.json', { cache: 'no-cache' }).then((r) => r.json()).then((ix) => {
    $('srcs').innerHTML = `<button type="button" class="tile src on" data-s=""><div class="k">전체</div><div class="v">${ix.count.toLocaleString()}<small>점</small></div><div class="s">출처 ${ix.sources.length}곳</div></button>` + ix.sources.filter((s) => s.count).map((s) => { const n = Object.keys(s.museums || {}).length; return `<button type="button" class="tile src" data-s="${esc(s.source)}"><div class="k">${esc(SRC[s.source] || s.name)}</div><div class="v">${s.count.toLocaleString()}<small>점</small></div><div class="s">${n > 1 ? '박물관 ' + n + '곳 · ' : ''}${esc(SRCLIC[s.source] || '')}</div></button>`; }).join('');
    return Promise.all(ix.sources.map((s) => fetch('data/museums/' + s.file, { cache: 'no-cache' }).then((r) => r.json()).catch(() => ({ items: [] }))));
  }).then((ds) => {
    const seen = {};
    ds.forEach((d) => d.items.forEach((o) => { if (!seen[o.uid]) { seen[o.uid] = 1; ALL.push(o); } }));
    ALL.sort((a, b) => (thumb(b) ? 1 : 0) - (thumb(a) ? 1 : 0));
    setup();
  }).catch(() => { $('cnt').textContent = '자료를 불러오지 못했어요. 새로 고침해 주세요.'; });
})();
