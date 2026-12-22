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
  const licTxt = (o) => { const c = code(o); return !c ? '이용조건 원문 확인' : c === 'CC0' ? 'CC0(퍼블릭 도메인)' : c === 'VA-TERMS' ? 'V&A 이용조건(비상업)' : (o.license.label || c); };
  let ALL = [], view = [], shown = 0, kind = '', cur = 0;
  const PAGE = 120;
  function match(o) {
    const q = $('q').value.trim().toLowerCase(), m = $('mu').value, l = $('li').value, c = code(o);
    if (m && mus(o) !== m) return false;
    if (l === 'ph' && !thumb(o)) return false;
    if (l === 'CC0' && c !== 'CC0') return false;
    if (l === 'KOGL' && !/^KOGL/.test(c)) return false;
    if (l === 'none' && c) return false;
    if (kind && (o.kind || '') !== kind) return false;
    if (q && [o.title, o.title_alt, mus(o), o.museum_en, o.kind, o.material, o.classification, o.period, o.accession_no].join(' ').toLowerCase().indexOf(q) < 0) return false;
    return true;
  }
  function card(o, n) {
    const s = thumb(o);
    return `<button type="button" class="card" data-n="${n}" data-cid="${esc(cid(o))}"><div class="ph">${s ? `<img loading="lazy" src="${esc(s)}" alt="${esc(o.title)}" onerror="this.outerHTML='<span class=no>사진 없음</span>'">` : '<span class="no">원문 링크만</span>'}</div><div class="bd">${o.kind ? `<span class="badge">${esc(o.kind)}</span>` : ''}<span class="nm">${esc(o.title)}</span><span class="mu">${esc(mus(o))}</span><span class="mt">${esc([o.accession_no, o.period].filter(Boolean).join(' · '))}</span></div></button>`;
  }
  function render() {
    view = ALL.filter(match); shown = 0; $('grid').innerHTML = '';
    $('cnt').textContent = view.length.toLocaleString() + '점 / 전체 ' + ALL.length.toLocaleString() + '점';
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
      $('d-cap').textContent = ['1 / 1', licTxt(o), mus(o), SRC[o.source] || o.source].filter((v, i, a) => a.indexOf(v) === i).join(' · ');
    } else {
      im.removeAttribute('src'); im.hidden = true;
      $('d-cap').textContent = code(o) ? '원문에 사진이 없습니다.' : '이용조건이 원문에 없어 사진을 싣지 않았습니다. 원문 링크에서 보세요.';
    }
    const L = o.license || {};
    $('d-info').innerHTML = `${o.kind ? `<span class="badge">${esc(o.kind)}</span>` : ''}<h3>${esc(o.title)}</h3><div class="hj">${esc(o.title_alt || '')}</div><dl>${row('시대', o.period)}${row('재질', o.material)}${row('크기', o.dimensions)}${row('분류', o.classification)}${row('소장품번호', o.accession_no)}${row('소장', mus(o))}</dl>${o.description ? `<p class="ds">${esc(o.description)}</p>` : ''}<div class="src">출처: ${esc(SRC[o.source] || o.source)}${safe(o.url) ? ` · <a href="${esc(o.url)}" target="_blank" rel="noopener">원문 보기</a>` : ''}<br>이용조건: ${L.url ? `<a href="${esc(L.url)}" target="_blank" rel="noopener">${esc(L.label)}</a>` : esc(L.label || '원문 확인')}${o.rights_note ? '<br>' + esc(o.rights_note) : ''}</div>`;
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
  $('kinds').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; kind = b.dataset.k; [].forEach.call($('kinds').querySelectorAll('.chip'), (c) => c.classList.toggle('on', c === b)); render(); };
  function setup() {
    const m = {}, k = {};
    ALL.forEach((o) => { const x = mus(o); if (x) m[x] = (m[x] || 0) + 1; if (o.kind) k[o.kind] = (k[o.kind] || 0) + 1; });
    $('mu').insertAdjacentHTML('beforeend', Object.keys(m).sort((a, b) => m[b] - m[a]).map((x) => `<option value="${esc(x)}">${esc(x)} (${m[x]})</option>`).join(''));
    $('kinds').innerHTML = '<span class="lab">종류</span><button type="button" class="chip on" data-k="">전체</button>' + Object.keys(k).filter((x) => k[x] >= 3).sort((a, b) => k[b] - k[a]).slice(0, 30).map((x) => `<button type="button" class="chip" data-k="${esc(x)}">${esc(x)}<span class="n">${k[x]}</span></button>`).join('');
    render();
  }
  fetch('data/museums/index.json', { cache: 'no-cache' }).then((r) => r.json()).then((ix) => {
    $('srcs').innerHTML = ix.sources.map((s) => { const n = Object.keys(s.museums || {}).length; return `<div class="tile src"><div class="k">${esc(SRC[s.source] || s.name)}</div><div class="v">${s.count.toLocaleString()}<small>점</small></div><div class="s">${n > 1 ? '박물관 ' + n + '곳 · ' : ''}${esc(s.license || '')}</div></div>`; }).join('');
    return Promise.all(ix.sources.map((s) => fetch('data/museums/' + s.file, { cache: 'no-cache' }).then((r) => r.json()).catch(() => ({ items: [] }))));
  }).then((ds) => {
    const seen = {};
    ds.forEach((d) => d.items.forEach((o) => { if (!seen[o.uid]) { seen[o.uid] = 1; ALL.push(o); } }));
    ALL.sort((a, b) => (thumb(b) ? 1 : 0) - (thumb(a) ? 1 : 0));
    setup();
  }).catch(() => { $('cnt').textContent = '자료를 불러오지 못했어요. 새로 고침해 주세요.'; });
})();
