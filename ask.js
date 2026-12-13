/* 공부방 「질문하기」 (study.html 이 불러 쓴다) 2026-12-13
   - 선생님께 여쭤볼 것을 바로 적고 수업 날짜별로 쌓는다. 여쭤봤어요 · 선생님 말씀 · 고치기 · 지우기 · 사진.
   - 저장은 통계의 「선생님께 여쭤볼 것」과 같은 구글 시트 「질문」 탭(stats · qadd · qedit · qdel) — 두 화면이 같은 질문을 본다.
   - MOKGAGU_ASK.load(바뀌면)  /  count()  /  mount(요소, 그린 뒤)  */
(function () {
  if (window.MOKGAGU_ASK) return;
  var API = 'https://script.google.com/macros/s/AKfycbyQoDpYNaIA034Inb2J-SaW5-dhstcZQBJWOug7FxJKnP-evddQtprYUontg5GlSvkyBA/exec';
  var K_CACHE = 'mokgagu_study_ask_v1', K_DRAFT = 'mokgagu_study_ask_draft_v1';
  var CL = window.MOKGAGU_CLASS;
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  function json(k) { try { return JSON.parse(ls.get(k) || 'null'); } catch (e) { return null; } }
  var pw = '';   // 「이 기기에서 기억하기」를 끄고 연 경우
  function code() { return ls.get('mokgagu_cm_code') || ls.get('mokgagu_study_pw') || pw; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function isMemo(q) { return String(q.id).indexOf('memo_') === 0; }
  function md(d) { if (!d) return '날짜 없음'; var x = new Date(d + 'T00:00:00Z'); return x.getUTCFullYear() + '. ' + (x.getUTCMonth() + 1) + '. ' + x.getUTCDate() + '. (' + '일월화수목금토'[x.getUTCDay()] + ')'; }
  function short(d) { var p = d.split('-'); return (+p[1]) + '월 ' + (+p[2]) + '일'; }

  var Q = json(K_CACHE), failed = false, el = null, after = null, onChange = null;
  var D = json(K_DRAFT) || {};   // 적는 중인 질문(저장 전까지 이 기기에 남김): {id, who, cls, text, photos}
  D.photos = D.photos || [];
  var editId = '', ansId = '', editVal = '', busy = '', saving = false;

  function saveDraft() { ls.set(K_DRAFT, JSON.stringify(D)); }
  function keep() { if (Q) ls.set(K_CACHE, JSON.stringify(Q)); }
  function who() {
    var me = D.who || (window.MOKGAGU_LIKES && window.MOKGAGU_LIKES.me && window.MOKGAGU_LIKES.me()) || ls.get('mokgagu_cm_who');
    return me === '힌' ? '힌' : '거믄';
  }
  function post(body) {
    body.code = code();
    return fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function load(cb, entered) {
    onChange = cb || onChange; pw = entered || pw;
    if (!code()) return;
    failed = false;
    post({ action: 'stats' }).then(function (j) {
      if (!j || !j.ok) { failed = true; draw(true); return; }
      Q = j.questions || []; keep(); draw(true);
      if (onChange) onChange();
    });
  }
  function count() { return Q ? Q.filter(function (q) { return !isMemo(q); }).length : ''; }
  function toast(t) {
    var e = document.getElementById('ask-toast');
    if (!e) { e = document.createElement('div'); e.id = 'ask-toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
    e.textContent = t; e.className = 'on'; clearTimeout(e._t); e._t = setTimeout(function () { e.className = ''; }, 2600);
  }

  var css = document.createElement('style');
  css.textContent =
    '#ask .af{border:1.5px solid #111;border-radius:18px;padding:16px;margin:0 0 22px;background:#fbfaf7}' +
    '#ask textarea{font:inherit;font-size:16px;line-height:1.65;width:100%;box-sizing:border-box;border:1px solid #cfc8bd;border-radius:10px;padding:10px 12px;resize:vertical;background:#fff}' +
    '#ask .r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}' +
    '#ask button,#ask select{font:inherit;font-size:13px;font-weight:700;border:1px solid #d9d4cc;background:#fff;color:#111;border-radius:999px;padding:7px 14px;cursor:pointer}' +
    '#ask .seg{display:inline-flex}#ask .seg button{border:1.5px solid #111;border-radius:0;padding:5px 16px}#ask .seg button:first-child{border-radius:8px 0 0 8px}#ask .seg button+button{border-left:0;border-radius:0 8px 8px 0}#ask .seg button.on{background:#111;color:#fff}' +
    '#ask button.go{margin-left:auto;background:#111;border-color:#111;color:#fff;font-size:15px;padding:8px 20px}#ask button:disabled{opacity:.5}' +
    '#ask .aq{border:1px solid #e6e1d9;border-radius:12px;padding:12px 14px;margin:8px 0;background:#fff}' +
    '#ask .aq .t{font-weight:700;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '#ask .an{margin-top:8px;border-left:3px solid #2f6b45;background:#f3f8f4;border-radius:0 10px 10px 0;padding:6px 12px;white-space:pre-wrap}#ask .an b{display:block;font-size:12px;color:#2f6b45}' +
    '#ask .aq.done>.t{color:#4a463f}#ask button.ck.on{background:#2f6b45;border-color:#2f6b45;color:#fff}' +
    '#ask .aq .r button{padding:5px 11px}#ask a.see{font-size:13px;color:#4a463f}#ask .busy{font-size:13px;color:#756e65}' +
    '#ask-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#111;color:#fff;font-size:15px;border-radius:999px;padding:10px 18px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:80;max-width:90vw}#ask-toast.on{opacity:1}';
  document.head.appendChild(css);

  function owTag(w) { return '<i class="ow ' + (w === '힌' ? 'h' : 'g') + '">' + esc(w) + '</i>'; }
  function photos(list, gid, o) { return window.MOKGAGU_PHOTO && list && list.length ? '<div class="mp-row">' + window.MOKGAGU_PHOTO.thumbs(list, gid, o) + '</div>' : ''; }
  function classDays() {   // 고를 수 있는 수업 날: 앞으로 4번 + 지난 수업 1번
    var up = CL.upcoming(4), t = CL.today(), past = [], x = new Date(t + 'T00:00:00Z');
    x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - 1);
    [0, 1].forEach(function (i) { var y = new Date(x); y.setUTCMonth(y.getUTCMonth() + i); CL.days(y.getUTCFullYear(), y.getUTCMonth()).forEach(function (d) { if (d < t) past.push(d); }); });
    return up.concat(past.slice(-1));
  }
  function formHTML() {
    var days = classDays(), cls = days.indexOf(D.cls) >= 0 ? D.cls : days[0], t = CL.today(), w = who();
    return '<div class="af"><textarea id="ask-new" rows="3" maxlength="2000" placeholder="선생님께 여쭤볼 것을 적어 주세요" aria-label="새 질문">' + esc(D.text || '') + '</textarea>' +
      photos(D.photos, 'ask-new', { del: true }) +
      '<div class="r"><span class="seg">' + ['거믄', '힌'].map(function (n) { return '<button type="button" data-aw="' + n + '" aria-pressed="' + (w === n) + '" class="' + (w === n ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</span>' +
      '<select id="ask-cls" aria-label="여쭤볼 수업 날">' + days.map(function (d) { return '<option value="' + d + '"' + (d === cls ? ' selected' : '') + '>' + short(d) + (d < t ? ' (지난 수업)' : ' 수업') + '</option>'; }).join('') + '</select>' +
      '<button type="button" data-a="pic">📷 사진</button>' + (busy ? '<span class="busy">' + esc(busy) + '</span>' : '') +
      '<button type="button" class="go" data-a="add"' + (saving ? ' disabled' : '') + '>' + (saving ? '저장 중…' : '질문 저장') + '</button></div></div>';
  }
  function itemHTML(q) {
    var id = esc(q.id), b = '<div class="aq' + (q.done ? ' done' : '') + '">';
    if (editId === q.id) return b + '<textarea data-ev rows="3" maxlength="2000" aria-label="질문 고치기">' + esc(editVal) + '</textarea><div class="r"><button type="button" data-a="esave" data-id="' + id + '">저장</button><button type="button" data-a="cancel">그만두기</button></div></div>';
    b += '<div class="t">' + owTag(q.who) + esc(q.text) + '</div>' + photos(q.photos, 'ask-' + q.id);
    if (ansId === q.id) return b + '<div class="r"><textarea data-ev rows="4" maxlength="4000" placeholder="선생님 말씀을 적어 주세요" aria-label="선생님 말씀">' + esc(editVal) + '</textarea><button type="button" data-a="asave" data-id="' + id + '">말씀 저장</button><button type="button" data-a="cancel">그만두기</button></div></div>';
    if (q.ans) b += '<div class="an"><b>선생님 말씀</b>' + esc(q.ans) + '</div>';
    return b + '<div class="r"><button type="button" class="ck' + (q.done ? ' on' : '') + '" data-a="done" data-id="' + id + '" aria-pressed="' + !!q.done + '">' + (q.done ? '✓ 여쭤봤어요' : '여쭤봤어요') + '</button>' +
      '<button type="button" data-a="ans" data-id="' + id + '">선생님 말씀 ' + (q.ans ? '고치기' : '적기') + '</button>' +
      '<button type="button" data-a="edit" data-id="' + id + '">고치기</button>' +
      (!q.done && q.cls && q.cls < CL.today() ? '<button type="button" data-a="later" data-id="' + id + '">다음 수업으로</button>' : '') +
      '<button type="button" data-a="pics" data-id="' + id + '">📷</button><button type="button" data-a="del" data-id="' + id + '">지우기</button>' +
      (q.cid ? '<a class="see" href="index.html#see=' + String(q.cid).split('/').map(encodeURIComponent).join('/') + '">기물 사진 보기 ›</a>' : '') + '</div></div>';
  }
  function listHTML() {
    if (!Q) return '<div class="ses"><div class="body"><p>' + (failed ? '질문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요. <button type="button" data-a="reload">다시 불러오기</button>' : '질문을 불러오는 중…') + '</p></div></div>';
    var m = {}, t = CL.today();
    Q.forEach(function (q) { var d = CL.fix(q.cls) || ''; (m[d] = m[d] || []).push(q); });
    var days = Object.keys(m).sort().reverse();
    var h = failed ? '<p class="foot">새로 불러오지 못해, 이 기기에 남아 있는 질문을 보여 드려요.</p>' : '';
    h += '<nav class="toc">' + days.map(function (d) { return '<a href="#talk-' + d + '">' + (d ? short(d) : '날짜 없음') + '<small>' + m[d].length + '</small></a>'; }).join('') + '</nav><div id="list">';
    if (!days.length) h += '<div class="ses"><div class="body"><p>아직 적은 질문이 없어요. 위 칸에 첫 질문을 적어 보세요.</p></div></div>';
    days.forEach(function (d) {
      var L = m[d].slice().sort(function (a, b) { return String(a.t) < String(b.t) ? -1 : 1; });
      var qa = L.filter(function (q) { return !isMemo(q); }), memos = L.filter(isMemo);
      var left = qa.filter(function (q) { return !q.done; }).length;
      h += '<article class="ses tk" id="talk-' + d + '" data-date="' + d + '"><div class="dt"><span class="no">' + (d >= t ? '여쭤볼 것' : '수업') + '</span><b>' + md(d) + '</b><span>' + (qa.length ? '질문 ' + qa.length + (left ? ' · 아직 ' + left : '') : '') + '</span></div><div class="body">' +
        qa.map(itemHTML).join('') +
        memos.map(function (x) { return '<h3>' + owTag(x.who) + '수업 메모 — 그 밖에 배운 것</h3><p class="tk-memo">' + esc(x.text) + '</p>'; }).join('') +
        '</div></article>';
    });
    return h + '</div>';
  }
  /* soft: 뒤에서 새로 받아 온 경우 — 글을 적는 중이면 화면을 다시 그리지 않는다 */
  function draw(soft) {
    if (!el || !el.isConnected) return;
    var a = document.activeElement;
    if (soft && a && el.contains(a) && /TEXTAREA|SELECT/.test(a.tagName)) return;
    el.innerHTML = formHTML() + listHTML();
    if (window.MOKGAGU_PHOTO) window.MOKGAGU_PHOTO.fill(el);
    if (after) after();
  }

  function find(id) { return (Q || []).filter(function (q) { return q.id === id; })[0]; }
  function set(id, patch, msg) {
    var q = find(id); if (!q) return;
    var old = JSON.parse(JSON.stringify(q)); Object.keys(patch).forEach(function (k) { q[k] = patch[k]; });
    editId = ansId = ''; keep(); draw();
    var body = { action: 'qedit', id: id }; Object.keys(patch).forEach(function (k) { body[k] = patch[k]; });
    post(body).then(function (j) {
      if (!j || !j.ok) { Object.keys(patch).forEach(function (k) { q[k] = old[k]; }); keep(); draw(); toast('저장하지 못했어요. 다시 해 주세요'); return; }
      if (msg) toast(msg);
    });
  }
  function add() {
    var text = (D.text || '').trim();
    if (!text) { el.querySelector('#ask-new').focus(); toast('질문을 먼저 적어 주세요'); return; }
    if (busy) { toast('사진을 올리는 중이에요. 잠깐만 기다려 주세요'); return; }
    D.id = D.id || uid(); saveDraft();   // 다시 눌러도 같은 번호라 두 번 쌓이지 않는다
    var q = { id: D.id, who: who(), text: text, cid: '', cls: el.querySelector('#ask-cls').value, t: new Date().toISOString(), done: false, ans: '', photos: D.photos.slice() };
    saving = true; draw();
    post({ action: 'qadd', q: q }).then(function (j) {
      saving = false;
      if (!j || !j.ok) { draw(); toast('저장하지 못했어요. 적은 글은 남아 있으니 다시 눌러 주세요'); return; }
      var sent = D.text.trim();
      D = { who: q.who, photos: [] }; saveDraft();
      if (j.dup) { toast('이미 저장된 질문이에요'); D.text = sent === q.text ? '' : sent; load(); draw(); return; }
      Q = Q || []; Q.push(q); keep(); draw(); if (onChange) onChange();
      toast(short(q.cls) + ' 수업 질문에 저장했어요');
    });
  }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.aw) { D.who = b.dataset.aw; saveDraft(); draw(); return; }
    if (b.dataset.mpx != null) { D.photos.splice(+b.dataset.mpx, 1); saveDraft(); draw(); return; }
    var a = b.dataset.a, id = b.dataset.id, q = id && find(id); if (!a) return;
    if (a === 'add') add();
    else if (a === 'reload') { failed = false; draw(); load(); }
    else if (a === 'pic') window.MOKGAGU_PHOTO.pick(6, D.photos.length, function (m) { busy = /올리는 중/.test(m) ? m : ''; if (m && !busy) toast(m); draw(); }, function (n) { busy = ''; D.photos = D.photos.concat(n); saveDraft(); draw(); });
    else if (a === 'cancel') { editId = ansId = ''; draw(); }
    else if (!q) return;
    else if (a === 'edit') { editId = id; ansId = ''; editVal = q.text; draw(); }
    else if (a === 'ans') { ansId = id; editId = ''; editVal = q.ans || ''; draw(); }
    else if (a === 'esave') { var v = editVal.trim(); if (v) set(id, { text: v }, '고쳤어요'); else toast('질문을 적어 주세요'); }
    else if (a === 'asave') { var s = editVal.trim(); set(id, s ? { ans: s, done: true } : { ans: '' }, s ? '선생님 말씀을 적어 두었어요' : '말씀을 비웠어요'); }
    else if (a === 'done') set(id, { done: !q.done }, q.done ? '' : '여쭤봤어요 ✓');
    else if (a === 'later') { var nx = CL.next(); set(id, { cls: nx }, short(nx) + ' 수업으로 옮겼어요'); }
    else if (a === 'pics') window.MOKGAGU_PHOTO.pick(6, (q.photos || []).length, function (m) { if (m) toast(m); }, function (n) { if (n.length) set(id, { photos: (find(id).photos || []).concat(n) }, '사진을 붙였어요'); });
    else if (a === 'del') {
      if (!window.confirm('이 질문을 지울까요?\n' + q.text.slice(0, 60))) return;
      post({ action: 'qdel', id: id }).then(function (j) {
        if (!j || !j.ok) { toast('지우지 못했어요. 다시 해 주세요'); return; }
        Q = Q.filter(function (x) { return x.id !== id; }); keep(); draw(); if (onChange) onChange(); toast('지웠어요');
      });
    }
  }
  function onInput(e) {
    if (e.target.id === 'ask-new') { D.text = e.target.value; saveDraft(); }
    else if (e.target.hasAttribute('data-ev')) editVal = e.target.value;
  }
  function mount(node, cb) {
    el = node; after = cb;
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', function (e) { if (e.target.id === 'ask-cls') { D.cls = e.target.value; saveDraft(); } });
    draw();
  }
  window.MOKGAGU_ASK = { load: load, count: count, mount: mount };
})();
