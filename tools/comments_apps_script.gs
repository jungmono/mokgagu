/**
 * 조선의 목가구 — 기물 이야기(코멘트) 저장소 v2
 *  - 거믄·힌 : 가족 암호가 있어야 쓴다. 기본은 비공개(가족만 봄), 공개로 바꾸면 누구나 본다.
 *  - 벗     : 암호 없이 쓴다. 늘 공개. 자기 글은 그 기기에서만 지울 수 있다(key).
 * 시트: '목가구코멘트' > '코멘트' 탭.  배포: 웹 앱 · 실행 사용자 나 · 액세스 모든 사용자
 * v30: 손님용 목가구 도슨트 — doPost docent {q, dev, ctx}(누구나, 기기당 하루 5번·한 달 2천 원에서 멈춤) · dleft {dev}. Claude Haiku 5.5. 시트 '도슨트' 탭.
 *      스크립트 속성 ANTHROPIC_KEY 에 API 키를 넣고 재배포한다(키는 화면·저장소에 나오지 않음).
 * v29: 거믄에게 한마디 — doPost say(누구나: 한마디·기물 정정 제보, 하루 200건·알림 메일) · sayread(가족만, 읽음 표시) · 읽기 says(가족만). 시트 '한마디' 탭. 재배포 필요.
 * v28: 손님 이용 현황 — action=usage(가족만, days=7|30|all). 화면 순위·머문 시간·신규/재방문·유입·기기·날짜별·요일×시간. 읽기만 한다. 재배포 필요.
 * v26: 손님 방문 지역 — action=geo(가족만, days=7|30|all). 고급 서비스 'Google Analytics Data API'(AnalyticsData)를 켜고
 *      방문지역준비() 를 한 번 실행해 애널리틱스 읽기 권한을 허락한 뒤 재배포한다.
 * v25: 기물 번호(cid) 형식 검사 — '도록/번호' 꼴이 아니거나 <>"'& 가 든 값은 받지 않는다(이야기·좋아요·기록). 재배포 필요.
 * v23: 소장품 작은 사진을 한 번에 받기(action=cimgs) — 목록 첫 화면 속도. 재배포 필요.
 * v24: 벗이 나란히 비교한 기물도 '로그' 탭에 남긴다(logPost_ guest 에 compare 추가).
 * v22: 벗 이야기 알림 메일 — 벗이 기물 이야기를 남기면 NOTIFY_TO(비우면 스크립트 주인)에게 메일. 하루 30통까지.
 *      재배포 뒤 알림준비() 를 한 번 실행해 메일 보내기 권한을 허락하고 시험 메일을 받아 본다.
 * v21: 지역 퀴즈 순위표 — action=rank(누구나 읽기, GET·POST) · doPost rkadd {id, who(거믄|힌|벗), name, score, total}. 시트 '퀴즈순위' 탭. 거믄·힌은 가족 암호, 벗은 이름만.
 * v20: 공부방 노트 고치기·사진 추가 — doPost nlist(읽기)·nsave·ndel. 시트 '노트수정' 탭(고친 곳만 덮어씀) · '노트수정이력' 탭(고치기 전 글). 재배포 때 노트수정준비() 한 번 실행 권장.
 * v17: doGet 은 주소로 온 code 를 무시한다(가족 암호는 POST 로만). 가족 전용 읽기는 GET 으로는 'code' 오류가 난다.
 * v16: 가족 암호가 필요한 읽기(list·likes·stats·wlist·rlist·cmplist·clist·cimg·aget)를 doPost 본문({action, code, …})으로도 받는다. 사이트는 POST만 쓰고, 옛 GET 경로는 전환이 끝난 뒤 닫는다. 재배포 필요.
 * v15: 저장한 비교 — doGet action=cmplist(가족만), doPost cmpsave·cmpdel. 시트 '비교저장' 탭. 재배포 때 비교저장준비() 한 번 실행 권장.
 * v14: 수업 녹음을 드라이브 '조선의 목가구 수업 녹음' 폴더(비공개)에 저장 — doPost aup(3MB씩 나눠 올림), doGet aget(나눠 받아 재생). 「쓰기」 탭에 audio 열.
 *      처음 한 번 녹음준비() 를 실행해 권한(외부 요청)을 허락한다.
 * v13: 비교 기록 — doPost log kind=compare.
 * v12: 틀린 암호 횟수 제한(isFam_) · 매주 자동 백업(backupNow/setupBackup).
 * v10: 반닫이 지도 지역 설명 — doGet action=rlist(가족만), doPost rsave. 시트 '지역설명' 탭(id|text|editor|updated), 고치기 전 글은 '지역설명이력'에 남김.
 * v9: 질문에 사진 첨부(질문 탭 photos 열) · 「바로 쓰기」 게시판 — doGet action=wlist(가족만), doPost wsave·wdel. 시트 '쓰기'·'쓰기이력' 탭. 사진은 cphoto/cimg(드라이브 비공개 폴더) 그대로 쓴다.
 * v8: 통계 — doGet action=stats(가족만), doPost log(찾아본 기물·검색어) · qadd/qedit/qdel(선생님께 여쭤볼 것). 시트 '기록'·'질문' 탭.
 * v7: 방문자 수 — 시트 '방문' 탭. doGet action=visit(&new=1 이면 오늘 +1) → {today, total}.
 * v6: 좋아요(별) — 시트 '좋아요' 탭. doGet action=likes(가족만), doPost action=like {cid, who(거믄|힌), on}.
 * v5: 소장품에 상태(소장·판매 예정·판매함)·판매일·판매가·판매처 추가.
 * v4: 소장품 도록(clist·cimg·csave·cphoto·cdel) 추가 — 시트 '소장품' 탭, 사진은 드라이브 비공개 폴더.
 * v3: 'edit'(고치기) 추가 — 거믄·힌 글은 가족 암호, 벗 글은 쓴 기기의 key 로만 고친다.
 * ※ 실제 배포본에는 CODE 에 가족 암호가 들어 있다(공개 저장소에는 올리지 않음).
 */
const CODE = '여기에-가족-암호';
const SHEET_ID = '여기에-시트-ID';
const SHEET = '코멘트';
const HEAD = ['id', 'cid', 'author', 'name', 'text', 'time', 'page', 'deleted', 'public', 'key', 'edited'];
/* 벗 이야기 알림을 받을 주소. 여러 곳이면 쉼표로. 비워 두면 이 스크립트를 배포한 계정으로 보낸다. */
const NOTIFY_TO = '';
const SITE = 'https://jungmono.github.io/mokgagu/';

function sheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  if (sh.getRange(1, 9).getValue() !== 'public' || sh.getRange(1, 11).getValue() !== 'edited') sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  return sh;
}
/* v25: 기물 번호는 '도록/번호'(영문 소문자 도록 이름, 번호에 HTML 글자 없음)만 받는다 */
function cidOk_(c) { return /^[a-z][a-z0-9-]{0,20}\/[^\s<>"'&`]{1,80}$/.test(String(c || '')); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* v12: 틀린 암호 횟수 제한 — 15분 안에 서로 다른 틀린 암호가 10번 나오면 15분 동안 모든 암호를 받지 않는다.
   (같은 틀린 암호를 되풀이하는 옛 기기는 한 번으로 센다. 암호 자체는 저장하지 않고 요약값만 둔다.) */
function isFam_(code) {
  code = String(code || ''); if (!code) return false;
  const c = CacheService.getScriptCache();
  if (c.get('lock')) return false;
  if (code === CODE) return true;
  const h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, code)).slice(0, 12);
  let bad = []; try { bad = JSON.parse(c.get('bad') || '[]'); } catch (x) {}
  if (bad.indexOf(h) < 0) bad.push(h);
  if (bad.length >= 10) { c.put('lock', '1', 900); c.remove('bad'); }
  else c.put('bad', JSON.stringify(bad), 900);
  return false;
}

/* v12: 자동 백업 — 매주 일요일 새벽에 시트 전체를 드라이브 '목가구 백업' 폴더에 날짜 이름으로 복사하고 12개만 남긴다.
   처음 한 번 setupBackup() 을 실행해 예약을 건다. */
function backupNow() {
  const it = DriveApp.getFoldersByName('목가구 백업');
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder('목가구 백업');
  const name = '목가구 시트 ' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  DriveApp.getFileById(SHEET_ID).makeCopy(name, folder);
  const files = []; const fi = folder.getFiles();
  while (fi.hasNext()) files.push(fi.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated());
  files.slice(12).forEach(f => f.setTrashed(true));
}
function setupBackup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'backupNow').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('backupNow').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  backupNow();
}
function row_(r) {
  return { id: String(r[0]), cid: String(r[1]), author: String(r[2]), name: String(r[3]), text: String(r[4]),
    t: r[5] instanceof Date ? r[5].toISOString() : String(r[5]), page: String(r[6]), edited: r[10] instanceof Date ? r[10].toISOString() : String(r[10] || ''), pub: String(r[8]) === '1' || String(r[2]) === '벗' };
}
function find_(sh, id) {
  const vals = sh.getRange(1, 1, sh.getLastRow(), HEAD.length).getValues();
  for (let i = 1; i < vals.length; i++) if (String(vals[i][0]) === String(id)) return { i: i + 1, r: vals[i] };
  return null;
}

function doGet(e) {
  // v17: 주소(GET)로 온 가족 암호는 받지 않는다 — 암호는 POST 본문으로만. 암호 없이 되는 읽기(공개 코멘트·방문자 수)만 GET 으로 남는다.
  const p = Object.assign({}, (e && e.parameter) || {}); delete p.code;
  return read_(p);
}
// 읽기 동작 본체. 가족 암호가 필요한 읽기는 POST 본문으로도 받는다(주소에 암호가 남지 않게) — doPost 참고.
const READ_POST_ = ['rank', 'nlist', 'list', 'likes', 'stats', 'wlist', 'rlist', 'cmplist', 'clist', 'cimg', 'cimgs', 'aget', 'geo', 'trail', 'usage', 'says'];
function read_(p) {
  const fam = isFam_(p.code);
  if (p.action === 'clist' || p.action === 'cimg' || p.action === 'cimgs') return colGet_(p, fam);
  if (p.action === 'likes') return likesGet_(fam);
  if (p.action === 'visit') return visit_(p);
  if (p.action === 'stats') return statsGet_(fam);
  if (p.action === 'wlist') return wGet_(fam);
  if (p.action === 'rlist') return rGet_(fam);
  if (p.action === 'cmplist') return cmpGet_(fam);
  if (p.action === 'aget') return auGet_(p, fam);
  if (p.action === 'nlist') return nGet_(fam);
  if (p.action === 'rank') return rankGet_();
  if (p.action === 'geo') return geoGet_(p, fam);
  if (p.action === 'trail') return trailGet_(p, fam);
  if (p.action === 'usage') return usageGet_(p, fam);
  if (p.action === 'says') return sayGet_(fam);
  const rows = sheet_().getDataRange().getValues(); rows.shift();
  const list = rows.filter(r => r[0] && !r[7]).map(row_).filter(c => fam || c.pub);
  return out_({ ok: true, fam: fam, bad: !!p.code && !fam, list: list });
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, err: 'json' }); }
  if (READ_POST_.indexOf(d.action) >= 0) return read_(d);   // 읽기는 잠그지 않는다
  const fam = isFam_(d.code);
  if (d.action === 'aup') return auPost_(d, fam);
  if (d.action === 'docent' || d.action === 'dleft') return docentPost_(d);   // v30 — Claude 답을 기다리는 동안 다른 일을 막지 않게 따로 잠근다   // 녹음 올리기는 시간이 걸려 다른 일을 막지 않게 잠그지 않는다
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_();
    if (d.action === 'add' && d.c) {
      const c = d.c;
      let author = String(c.author || ''), pub = c.pub ? '1' : '';
      if (author === '거믄' || author === '힌') { if (!fam) return out_({ ok: false, err: 'code' }); }
      else { author = '벗'; pub = '1'; if (!String(c.name || '').trim()) return out_({ ok: false, err: 'name' }); }
      const text = String(c.text || '').trim(); if (!text) return out_({ ok: false, err: 'text' });
      if (!cidOk_(c.cid)) return out_({ ok: false, err: 'cid' });   // v25
      if (!find_(sh, c.id)) {
        sh.appendRow([String(c.id).slice(0, 40), String(c.cid).slice(0, 200), author, String(c.name || '').slice(0, 30),
          text.slice(0, fam ? 4000 : 1000), new Date().toISOString(), String(c.page || '').slice(0, 60), '', pub, String(c.key || '').slice(0, 40)]);
        if (author === '벗') notifyFriend_(c, text);   // v22
      }
      return out_({ ok: true });
    }
    if (d.action === 'del' && d.id) {
      const f = find_(sh, d.id); if (!f) return out_({ ok: true });
      if (!fam && !(String(f.r[2]) === '벗' && d.key && String(f.r[9]) === String(d.key))) return out_({ ok: false, err: 'code' });
      sh.getRange(f.i, 8).setValue('삭제 ' + new Date().toISOString());
      return out_({ ok: true });
    }
    if (d.action === 'like') return likePost_(d, fam);
    if (d.action === 'rkadd') return rankPost_(d, fam);
    if (d.action === 'log') return logPost_(d, fam);
    if (d.action === 'say' || d.action === 'sayread') return sayPost_(d, fam);   // v29
    if (d.action === 'qadd' || d.action === 'qedit' || d.action === 'qdel') return qPost_(d, fam);
    if (d.action === 'wsave' || d.action === 'wdel') return wPost_(d, fam);
    if (d.action === 'nsave' || d.action === 'ndel') return nPost_(d, fam);
    if (d.action === 'rsave') return rPost_(d, fam);
    if (d.action === 'cmpsave' || d.action === 'cmpdel') return cmpPost_(d, fam);
    if (String(d.action || '').charAt(0) === 'c' && d.action !== 'code') return colPost_(d, fam);
    if (d.action === 'edit' && d.id) {
      const f = find_(sh, d.id); if (!f || f.r[7]) return out_({ ok: false, err: 'none' });
      const isFamRow = String(f.r[2]) === '거믄' || String(f.r[2]) === '힌';
      if (isFamRow ? !fam : !(d.key && String(f.r[9]) === String(d.key))) return out_({ ok: false, err: 'code' });
      const text = String(d.text || '').trim(); if (!text) return out_({ ok: false, err: 'text' });
      sh.getRange(f.i, 5).setValue(text.slice(0, isFamRow ? 4000 : 1000));
      sh.getRange(f.i, 11).setValue(new Date().toISOString());
      return out_({ ok: true });
    }
    if (d.action === 'pub' && d.id) {
      if (!fam) return out_({ ok: false, err: 'code' });
      const f = find_(sh, d.id); if (!f) return out_({ ok: false, err: 'none' });
      sh.getRange(f.i, 9).setValue(d.pub ? '1' : '');
      return out_({ ok: true });
    }
    return out_({ ok: false, err: 'action' });
  } finally { lock.releaseLock(); }
}

function 시트준비() { sheet_(); }

/* ───────── v22 벗 이야기 알림 메일 ─────────
 * 벗이 글을 남기면 바로 한 통. 글 저장이 먼저이고, 메일이 실패해도 저장에는 영향이 없다.
 * 장난 글이 몰려도 하루 30통에서 멈춘다(구글 무료 계정 하루 한도 100통 안쪽).                 */
function notifyFriend_(c, text) {
  try {
    const to = NOTIFY_TO || Session.getEffectiveUser().getEmail(); if (!to) return;
    const day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd'), props = PropertiesService.getScriptProperties();
    const k = 'mail_' + day, n = Number(props.getProperty(k) || 0); if (n >= 30) return;
    props.setProperty(k, String(n + 1));
    const cid = String(c.cid || ''), name = String(c.name || '벗').slice(0, 30);
    const item = cid.split('/').slice(1).join('/') + ' (' + (String(c.page || '').replace(/^.*\//, '') || cid.split('/')[0]) + ')';   // 기물 번호 (도록 화면)
    const url = SITE + 'index.html#see=' + cid.split('/')[0] + '/' + encodeURIComponent(cid.split('/').slice(1).join('/'));
    const esc = (x) => String(x).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    MailApp.sendEmail({
      to: to,
      subject: '[조선의 목가구] 벗 ' + name + '님이 기물 이야기를 남겼어요',
      body: name + '님의 이야기\n\n' + text.slice(0, 1000) + '\n\n기물: ' + item + '\n바로 보기: ' + url + '\n모아 보기: ' + SITE + 'comments.html',
      htmlBody: '<p><b>' + esc(name) + '</b>님의 이야기</p><blockquote style="border-left:3px solid #b39a6a;margin:0;padding:6px 12px;white-space:pre-wrap">' + esc(text.slice(0, 1000)) + '</blockquote>' +
        '<p>기물: ' + esc(item) + '<br><a href="' + url + '">기물 바로 보기</a> · <a href="' + SITE + 'comments.html">이야기 모아 보기</a></p>',
      name: '조선의 목가구'
    });
  } catch (x) { /* 메일이 안 가도 글은 이미 저장됨 */ }
}
/* 재배포 뒤 한 번 실행: 메일 권한을 허락하고 시험 메일을 받아 본다 */
function 알림준비() {
  const to = NOTIFY_TO || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(to, '[조선의 목가구] 벗 이야기 알림 시험', '이 메일이 오면 벗 이야기 알림이 준비된 것입니다.\n남은 하루 메일 한도: ' + MailApp.getRemainingDailyQuota());
}


/* ───────── 거믄과 힌의 소장품 도록 (v4) ─────────
 * 시트 '소장품' 탭에 한 줄씩, 사진은 내 드라이브 '조선의 목가구 소장품 사진' 폴더(비공개)에 저장.
 * 모든 읽기·쓰기는 가족 암호가 있어야 한다. 사진도 암호를 넣은 화면에서만 받아 볼 수 있다.
 * 처음 배포할 때 드라이브 권한을 한 번 허락해야 한다.                                   */
const COL_SHEET = '소장품';
const COL_HEAD = ['id', 'name', 'kind', 'size', 'era', 'wood', 'bought', 'place', 'price', 'note', 'memo', 'photos', 'owner', 'created', 'updated', 'deleted', 'status', 'sold', 'sprice', 'sto'];
const COL_FIELDS = ['name', 'kind', 'size', 'era', 'wood', 'bought', 'place', 'price', 'note', 'memo', 'owner', 'status', 'sold', 'sprice', 'sto'];
const PHOTO_FOLDER = '조선의 목가구 소장품 사진';

function colSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(COL_SHEET);
  if (!sh) { sh = ss.insertSheet(COL_SHEET); sh.appendRow(COL_HEAD); sh.setFrozenRows(1); }
  if (sh.getRange(1, COL_HEAD.length).getValue() !== COL_HEAD[COL_HEAD.length - 1]) sh.getRange(1, 1, 1, COL_HEAD.length).setValues([COL_HEAD]);
  return sh;
}
function colFolder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
}
function colRow_(r) {
  const o = {};
  COL_HEAD.forEach((k, i) => { let v = r[i]; o[k] = v instanceof Date ? Utilities.formatDate(v, 'Asia/Seoul', (k === 'bought' || k === 'sold') ? 'yyyy-MM-dd' : "yyyy-MM-dd'T'HH:mm:ss") : String(v == null ? '' : v); });
  try { o.photos = JSON.parse(o.photos || '[]'); } catch (x) { o.photos = []; }
  return o;
}
function colFind_(sh, id) {
  const last = sh.getLastRow(); if (last < 2) return null;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return null;
}
function colGet_(p, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  if (p.action === 'cimg') {
    const f = DriveApp.getFileById(String(p.id));
    if (f.getParents().next().getName() !== PHOTO_FOLDER) return out_({ ok: false, err: 'none' });
    return out_({ ok: true, type: f.getMimeType(), data: Utilities.base64Encode(f.getBlob().getBytes()) });
  }
  if (p.action === 'cimgs') return colImgs_(p);
  const rows = colSheet_().getDataRange().getValues(); rows.shift();
  return out_({ ok: true, list: rows.filter(r => r[0] && !r[15]).map(colRow_) });
}
/* v23: 작은 사진 여러 장을 한 번에 — {action:'cimgs', ids:[…최대 24]} → {ok, imgs:{id:{type,data}}}. 시트 소장품 탭에 적힌 사진 id만 내주고, 6시간 캐시한다. */
function colImgs_(p) {
  const ids = (p.ids || []).map(String).slice(0, 24), cache = CacheService.getScriptCache(), imgs = {};
  const okSet = {}; colSheet_().getDataRange().getValues().forEach(function (r) { try { JSON.parse(r[COL_HEAD.indexOf('photos')] || '[]').forEach(function (x) { if (x.f) okSet[x.f] = 1; if (x.t) okSet[x.t] = 1; }); } catch (e) {} });
  const keys = ids.map(function (i) { return 'ci_' + i; }), hit = cache.getAll(keys);
  ids.forEach(function (id) {
    if (!okSet[id]) return;
    let v = hit['ci_' + id], o = null;
    if (v) { try { o = JSON.parse(v); } catch (e) {} }
    if (!o) {
      try {
        const b = DriveApp.getFileById(id).getBlob(); o = { type: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
        if (o.data.length < 90000) cache.put('ci_' + id, JSON.stringify(o), 21600);
      } catch (e) { return; }
    }
    imgs[id] = o;
  });
  return out_({ ok: true, imgs: imgs });
}
function colPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const sh = colSheet_(), now = new Date().toISOString();
  if (d.action === 'cphoto') {
    const bytes = Utilities.base64Decode(String(d.data || ''));
    if (!bytes.length || bytes.length > 8 * 1024 * 1024) return out_({ ok: false, err: 'size' });
    const f = colFolder_().createFile(Utilities.newBlob(bytes, 'image/jpeg', String(d.name || 'photo').slice(0, 80) + '.jpg'));
    return out_({ ok: true, id: f.getId() });
  }
  if (d.action === 'csave' && d.item) {
    const it = d.item, id = String(it.id || '').slice(0, 40); if (!id) return out_({ ok: false, err: 'id' });
    if (!String(it.name || '').trim()) return out_({ ok: false, err: 'name' });
    const row = colFind_(sh, id);
    const vals = COL_HEAD.map(k => {
      if (k === 'id') return id;
      if (k === 'photos') return JSON.stringify((it.photos || []).slice(0, 40));
      if (k === 'created') return row ? sh.getRange(row, COL_HEAD.indexOf('created') + 1).getValue() : now;
      if (k === 'updated') return now;
      if (k === 'deleted') return '';
      if (k === 'status') return ['소장', '판매 예정', '판매함'].indexOf(String(it.status)) >= 0 ? String(it.status) : '소장';
      return String(it[k] == null ? '' : it[k]).slice(0, k === 'memo' || k === 'note' ? 6000 : 300);
    });
    if (row) sh.getRange(row, 1, 1, COL_HEAD.length).setValues([vals]); else sh.appendRow(vals);
    return out_({ ok: true, item: colRow_(vals) });
  }
  if (d.action === 'cdel' && d.id) {
    const row = colFind_(sh, d.id); if (!row) return out_({ ok: true });
    sh.getRange(row, COL_HEAD.indexOf('deleted') + 1).setValue('삭제 ' + now);
    return out_({ ok: true });
  }
  return out_({ ok: false, err: 'action' });
}
function 소장품준비() { colSheet_(); colFolder_(); }


/* ───────── 좋아요(별) ─────────
   '좋아요' 탭: cid | who | time   — 한 사람이 한 기물에 한 줄. 거두면 그 줄을 지운다. */
const LIKE_SHEET = '좋아요';
function likeSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(LIKE_SHEET);
  if (!sh) { sh = ss.insertSheet(LIKE_SHEET); sh.appendRow(['cid', 'who', 'time']); sh.setFrozenRows(1); }
  return sh;
}
function likesGet_(fam) {
  if (!fam) return out_({ ok: true, fam: false, list: [] });
  const rows = likeSheet_().getDataRange().getValues(); rows.shift();
  return out_({ ok: true, fam: true, list: rows.filter(r => r[0]).map(r => ({ cid: String(r[0]), who: String(r[1]), t: r[2] instanceof Date ? r[2].toISOString() : String(r[2]) })) });
}
function likePost_(d, fam) {
  const who = String(d.who || ''), cid = String(d.cid || '').slice(0, 200);
  if (!fam && who !== '벗') return out_({ ok: false, err: 'code' });   // v16: 벗은 암호 없이 좋아요·찾아본 기물만 남긴다
  if ((who !== '거믄' && who !== '힌' && who !== '벗') || !cidOk_(cid)) return out_({ ok: false, err: 'bad' });   // v25
  const sh = likeSheet_(), rows = sh.getDataRange().getValues();
  let at = -1;
  for (let i = 1; i < rows.length; i++) if (String(rows[i][0]) === cid && String(rows[i][1]) === who) { at = i + 1; break; }
  if (d.on && at < 0) sh.appendRow([cid, who, new Date().toISOString()]);
  if (!d.on && at > 0) sh.deleteRow(at);
  return out_({ ok: true });
}
function 좋아요준비() { likeSheet_(); }


/* ───────── 방문자 수 ─────────
   '방문' 탭: day(yyyy-MM-dd, 한국 날짜) | count.  누적 = 모든 날의 합. */
function visit_(p) {
  const day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName('방문');
  if (!sh) { sh = ss.insertSheet('방문'); sh.appendRow(['day', 'count']); sh.setFrozenRows(1); }
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const rows = sh.getDataRange().getDisplayValues();
    let at = -1, total = 0, today = 0;
    for (let i = 1; i < rows.length; i++) { const n = Number(rows[i][1]) || 0; total += n; if (rows[i][0] === day) { at = i + 1; today = n; } }
    if (p.new === '1') {
      today++; total++;
      if (at > 0) sh.getRange(at, 2).setValue(today); else { sh.appendRow([day, 1]); sh.getRange(sh.getLastRow(), 1).setNumberFormat('@').setValue(day); }
    }
    return out_({ ok: true, day: day, today: today, total: total });
  } finally { lock.releaseLock(); }
}


/* ───────── 통계 · 찾아본 기록 · 선생님께 여쭤볼 것 (v8) ─────────
   '기록' 탭: time | who | kind(view|search) | cid | q | page
   '질문' 탭: id | who | text | cid | cls(수업일 yyyy-MM-dd) | time | done | ans | ans_time | deleted  */
const LOG_SHEET = '기록', Q_SHEET = '질문';
const Q_HEAD = ['id', 'who', 'text', 'cid', 'cls', 'time', 'done', 'ans', 'ans_time', 'deleted', 'photos'];
function qSheet_() {
  const sh = tab_(Q_SHEET, Q_HEAD);
  if (sh.getRange(1, 11).getValue() !== 'photos') sh.getRange(1, 11).setValue('photos');
  return sh;
}
function photos_(a, max) {
  if (typeof a === 'string') { try { a = JSON.parse(a); } catch (x) { a = []; } }
  if (!Array.isArray(a)) return [];
  return a.slice(0, max).map(p => ({ f: String(p && p.f || '').slice(0, 80), t: String(p && p.t || '').slice(0, 80), c: String(p && p.c || '').slice(0, 80) })).filter(p => p.f || p.t);
}
function tab_(name, head) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); sh.getRange('A:Z').setNumberFormat('@'); }
  return sh;
}
function iso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }
function day_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd') : String(v || ''); }
function statsGet_(fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const lg = tab_(LOG_SHEET, ['time', 'who', 'kind', 'cid', 'q', 'page']).getDataRange().getValues(); lg.shift();
  const logs = lg.slice(-3000).filter(r => r[0]).map(r => ({ t: iso_(r[0]), who: String(r[1]), kind: String(r[2]), cid: String(r[3]), q: String(r[4]) }));
  const qs = qSheet_().getDataRange().getValues(); qs.shift();
  const questions = qs.filter(r => r[0] && !r[9]).map(r => ({ id: String(r[0]), who: String(r[1]), text: String(r[2]), cid: String(r[3]), cls: day_(r[4]), t: iso_(r[5]), done: String(r[6]) === '1', ans: String(r[7] || ''), at: iso_(r[8]), photos: photos_(r[10], 6) }));
  const ss = SpreadsheetApp.openById(SHEET_ID), vs = ss.getSheetByName('방문');
  const visits = vs ? vs.getDataRange().getDisplayValues().slice(1).filter(r => r[0]).map(r => ({ day: r[0], n: Number(r[1]) || 0 })) : [];
  const lk = ss.getSheetByName(LIKE_SHEET);
  const likes = lk ? lk.getDataRange().getValues().slice(1).filter(r => r[0]).map(r => ({ cid: String(r[0]), who: String(r[1]), t: iso_(r[2]) })) : [];
  return out_({ ok: true, logs: logs, questions: questions, visits: visits, likes: likes });
}
function famWho_(w) { w = String(w || ''); return (w === '거믄' || w === '힌') ? w : ''; }
function logPost_(d, fam) {
  const guest = String(d.who || '') === '벗' && (d.kind === 'view' || d.kind === 'search' || d.kind === 'compare');   // v16: 벗의 찾아본 기물·검색어 · v24: 나란히 비교
  if (!fam && !guest) return out_({ ok: false, err: 'code' });
  const who = guest ? '벗' : famWho_(d.who); if (!who) return out_({ ok: false, err: 'bad' });
  const kind = d.kind === 'search' ? 'search' : d.kind === 'compare' ? 'compare' : 'view';   // v13: compare = 나란히 본 기물들(cid 에 '도록/번호'를 공백으로 이어 적음, q 에 이름)
  tab_(LOG_SHEET, ['time', 'who', 'kind', 'cid', 'q', 'page']).appendRow([new Date().toISOString(), who, kind, String(d.cid || '').slice(0, 200), String(d.q || '').slice(0, kind === 'compare' ? 200 : 60), String(d.page || '').slice(0, 60)]);
  return out_({ ok: true });
}
function qPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const sh = qSheet_();
  const find = id => { const v = sh.getDataRange().getValues(); for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(id)) return i + 1; return -1; };
  if (d.action === 'qadd' && d.q) {
    const q = d.q, who = famWho_(q.who), text = String(q.text || '').trim();
    if (!who || !text) return out_({ ok: false, err: 'bad' });
    if (find(q.id) >= 0) return out_({ ok: true, dup: true });   // 이미 있거나 지운 질문은 다시 넣지 않는다
    sh.appendRow([String(q.id).slice(0, 40), who, text.slice(0, 2000), String(q.cid || '').slice(0, 200), String(q.cls || '').slice(0, 10), new Date().toISOString(), '', '', '', '', JSON.stringify(photos_(q.photos, 6))]);
    return out_({ ok: true });
  }
  const at = find(d.id); if (at < 0) return out_({ ok: false, err: 'none' });
  if (d.action === 'qdel') { sh.getRange(at, 10).setValue('삭제 ' + new Date().toISOString()); return out_({ ok: true }); }
  if (d.action === 'qedit') {
    if (typeof d.text === 'string' && d.text.trim()) sh.getRange(at, 3).setValue(d.text.trim().slice(0, 2000));
    if (typeof d.cls === 'string') sh.getRange(at, 5).setValue(d.cls.slice(0, 10));
    if (Array.isArray(d.photos)) sh.getRange(at, 11).setValue(JSON.stringify(photos_(d.photos, 6)));
    if (typeof d.done === 'boolean') sh.getRange(at, 7).setValue(d.done ? '1' : '');
    if (typeof d.ans === 'string') { sh.getRange(at, 8).setValue(d.ans.slice(0, 4000)); sh.getRange(at, 9).setValue(new Date().toISOString()); }
    return out_({ ok: true });
  }
  return out_({ ok: false, err: 'action' });
}


/* ───────── 공부방 「바로 쓰기」 (v9) ─────────
   '쓰기' 탭: id | who(처음 쓴 사람) | cls(수업일) | title | body | photos(JSON) | created | updated | editor(마지막으로 고친 사람) | deleted | status(비어 있으면 정리 전, '정리됨') | audio(JSON, v14)
   '쓰기이력' 탭: 고치기 전 글을 한 줄씩 남겨 둔다.  거믄·힌은 서로의 글을 고칠 수 있다. */
const W_SHEET = '쓰기', W_HEAD = ['id', 'who', 'cls', 'title', 'body', 'photos', 'created', 'updated', 'editor', 'deleted', 'status', 'audio'];
const WH_SHEET = '쓰기이력', WH_HEAD = ['time', 'id', 'editor', 'title', 'body', 'photos', 'audio'];
function wSheet_() {
  const sh = tab_(W_SHEET, W_HEAD);
  if (sh.getRange(1, 12).getValue() !== 'audio') sh.getRange(1, 12).setValue('audio');
  return sh;
}
function wRow_(r) {
  return { id: String(r[0]), who: String(r[1]), cls: day_(r[2]), title: String(r[3]), body: String(r[4]), photos: photos_(r[5], 12),
    created: iso_(r[6]), updated: iso_(r[7]), editor: String(r[8] || r[1]), status: String(r[10] || ''), audio: audios_(r[11]) };
}
function wGet_(fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const rows = wSheet_().getDataRange().getValues(); rows.shift();
  return out_({ ok: true, list: rows.filter(r => r[0] && !r[9]).map(wRow_) });
}
function wPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const sh = wSheet_(), now = new Date().toISOString();
  const find = id => { const v = sh.getDataRange().getValues(); for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(id)) return { at: i + 1, r: v[i] }; return null; };
  if (d.action === 'wdel') {
    const f = find(d.id); if (!f) return out_({ ok: true });
    sh.getRange(f.at, 10).setValue('삭제 ' + now);
    return out_({ ok: true });
  }
  const it = d.item || {}, id = String(it.id || '').slice(0, 40), who = famWho_(it.who), editor = famWho_(it.editor) || who;
  if (!id || !who) return out_({ ok: false, err: 'bad' });
  const title = String(it.title || '').trim().slice(0, 100), body = String(it.body || '').trim().slice(0, 20000);
  const ph = photos_(it.photos, 12);
  const hasAu = Array.isArray(it.audio), au = audios_(it.audio);
  if (!title && !body && !ph.length && !au.length) return out_({ ok: false, err: 'text' });
  const cls = String(it.cls || '').slice(0, 10);
  const f = find(id);
  if (f && f.r[9]) return out_({ ok: false, err: 'none' });
  if (!f) {
    const row = [id, who, cls, title, body, JSON.stringify(ph), now, now, editor, '', '', JSON.stringify(au)];
    sh.appendRow(row);
    return out_({ ok: true, item: wRow_(row) });
  }
  // 다른 사람이 그 사이에 고쳤다면 덮어쓰지 않고 알린다
  if (it.base && iso_(f.r[7]) !== String(it.base)) return out_({ ok: false, err: 'conflict', item: wRow_(f.r) });
  tab_(WH_SHEET, WH_HEAD).appendRow([now, id, String(f.r[8] || f.r[1]), String(f.r[3]), String(f.r[4]), String(f.r[5]), String(f.r[11] || '')]);
  const keepAu = hasAu ? JSON.stringify(au) : String(f.r[11] || '[]');   // 녹음 칸을 모르는 옛 화면에서 고쳐도 녹음은 남긴다
  const nv = [id, String(f.r[1]), cls, title, body, JSON.stringify(ph), f.r[6], now, editor, '', '', keepAu];   // 고치면 다시 「정리 전」
  sh.getRange(f.at, 1, 1, W_HEAD.length).setValues([nv]);
  return out_({ ok: true, item: wRow_(nv) });
}
function 쓰기준비() { wSheet_(); tab_(WH_SHEET, WH_HEAD); qSheet_(); }

/* ───────── 반닫이 지도 지역 설명 (v10) ───────── */
const R_SHEET = '지역설명', R_HEAD = ['id', 'text', 'editor', 'updated'], RH_SHEET = '지역설명이력', RH_HEAD = ['time', 'id', 'editor', 'text'];
function rGet_(fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const rows = tab_(R_SHEET, R_HEAD).getDataRange().getValues(); rows.shift();
  const map = {}; rows.forEach(r => { if (r[0]) map[String(r[0])] = { text: String(r[1]), editor: String(r[2] || ''), updated: iso_(r[3]) }; });
  return out_({ ok: true, map: map });
}
function rPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const id = String(d.id || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 40), editor = famWho_(d.editor);
  if (!id || !editor) return out_({ ok: false, err: 'bad' });
  const text = String(d.text || '').slice(0, 5000), sh = tab_(R_SHEET, R_HEAD), now = new Date().toISOString();
  const v = sh.getDataRange().getValues(); let at = 0;
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === id) { at = i + 1; break; }
  if (at) tab_(RH_SHEET, RH_HEAD).appendRow([now, id, String(v[at - 1][2]), String(v[at - 1][1])]);
  if (!text.trim()) { if (at) sh.deleteRow(at); return out_({ ok: true, reset: true }); }   // 비우면 처음 글로
  if (at) sh.getRange(at, 1, 1, 4).setValues([[id, text, editor, now]]); else sh.appendRow([id, text, editor, now]);
  return out_({ ok: true, item: { text: text, editor: editor, updated: now } });
}
function 지역설명준비() { tab_(R_SHEET, R_HEAD); tab_(RH_SHEET, RH_HEAD); }

/* ───────── 저장한 비교 (v15) ─────────
   나란히 보기에서 「이 비교 저장」을 누르면 시트 '비교저장' 탭에 쌓는다(가족만). 휴대폰·노트북 어디서든 같은 목록. */
const C_SHEET = '비교저장', C_HEAD = ['id', 'who', 'name', 'items', 'time'];
function cmpGet_(fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const rows = tab_(C_SHEET, C_HEAD).getDataRange().getValues(); rows.shift();
  const list = rows.filter(r => r[0]).map(r => { let it = []; try { it = JSON.parse(r[3]); } catch (x) {} return { id: String(r[0]), who: String(r[1]), name: String(r[2]), items: it, time: iso_(r[4]) }; })
    .sort((a, b) => a.time < b.time ? 1 : -1).slice(0, 100);
  return out_({ ok: true, list: list });
}
function cmpPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const id = String(d.id || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 40), sh = tab_(C_SHEET, C_HEAD), v = sh.getDataRange().getValues();
  let at = 0; for (let i = 1; i < v.length; i++) if (String(v[i][0]) === id) { at = i + 1; break; }
  if (d.action === 'cmpdel') { if (at) sh.deleteRow(at); return out_({ ok: true }); }
  const who = famWho_(d.who), name = String(d.name || '').slice(0, 120), items = JSON.stringify((d.items || []).slice(0, 5).map(x => ({ k: String(x.k || '').slice(0, 120), n: String(x.n || '').slice(0, 60), u: String(x.u || '').slice(0, 300) })));
  if (!id || !who || !name) return out_({ ok: false, err: 'bad' });
  const row = [id, who, name, items, new Date().toISOString()];
  if (at) sh.getRange(at, 1, 1, 5).setValues([row]); else sh.appendRow(row);
  // 100개를 넘으면 오래된 것부터 지운다
  const n = sh.getLastRow() - 1; if (n > 100) sh.deleteRows(2, n - 100);
  return out_({ ok: true });
}
function 비교저장준비() { tab_(C_SHEET, C_HEAD); }


/* ───────── 수업 녹음 (v14) ─────────
   녹음은 이 스크립트를 배포한 계정의 드라이브 '조선의 목가구 수업 녹음' 폴더(비공개)에 한 파일로 저장한다.
   · 올리기 aup : 화면이 녹음을 3MB씩 잘라 차례로 보낸다(base64). 첫 조각에서 드라이브 이어 올리기를 열고,
                  그 주소를 6시간 기억해 두었다가 조각마다 이어 붙인다. 마지막 조각이 들어가면 파일 id 를 돌려준다.
   · 듣기 aget  : 가족 암호가 있는 화면만 3MB씩 받아 이어 붙여 재생한다(드라이브 공유 설정은 필요 없다).
   · 글에 붙은 녹음은 「쓰기」 탭 audio 열에 [{id, name, dur(초), size, mime}] 로 남는다.                      */
const AU_FOLDER = '조선의 목가구 수업 녹음', AU_CHUNK = 3 * 1024 * 1024, AU_MAX = 500 * 1024 * 1024;
function auFolder_() {
  const it = DriveApp.getFoldersByName(AU_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(AU_FOLDER);
}
function audios_(a) {
  if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (x) { a = []; } }
  if (!Array.isArray(a)) return [];
  return a.slice(0, 6).map(x => ({ id: String(x && x.id || '').replace(/[^\w-]/g, '').slice(0, 80), name: String(x && x.name || '').slice(0, 100),
    dur: Math.max(0, Math.round(Number(x && x.dur) || 0)), size: Math.max(0, Math.round(Number(x && x.size) || 0)), mime: String(x && x.mime || '').slice(0, 40) })).filter(x => x.id);
}
function auMime_(m) { m = String(m || '').split(';')[0].trim(); return /^audio\/(webm|mp4|ogg|mpeg|aac|x-m4a|wav)$/.test(m) ? m : 'audio/webm'; }
function auPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const u = d.up || {}, id = String(u.id || '').replace(/[^\w-]/g, '').slice(0, 40);
  const i = Math.floor(Number(u.i)), n = Math.floor(Number(u.n)), size = Math.floor(Number(u.size));
  if (!id || !(n > 0) || !(i >= 0 && i < n) || !(size > 0) || size > AU_MAX || n !== Math.ceil(size / AU_CHUNK)) return out_({ ok: false, err: 'bad' });
  const mime = auMime_(u.mime), bytes = Utilities.base64Decode(String(u.data || ''));
  const start = i * AU_CHUNK, want = i < n - 1 ? AU_CHUNK : size - start;
  if (bytes.length !== want) return out_({ ok: false, err: 'size' });
  const cache = CacheService.getScriptCache(), key = 'au_' + id, auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  let sess = cache.get(key);
  if (i === 0 && !(u.retry && sess)) {
    const meta = { name: String(u.name || ('수업녹음 ' + id)).slice(0, 100), mimeType: mime, parents: [auFolder_().getId()], description: '조선의 목가구 공부방 수업 녹음 (' + id + ')' };
    const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
      method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify(meta), muteHttpExceptions: true,
      headers: Object.assign({ 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) }, auth) });
    const h = r.getHeaders(); sess = h.Location || h.location;
    if (r.getResponseCode() !== 200 || !sess) return out_({ ok: false, err: 'start', status: r.getResponseCode() });
    cache.put(key, sess, 21600);
  }
  if (!sess) return out_({ ok: false, err: 'session' });   // 6시간이 지났거나 기억이 지워짐 → 화면이 처음부터 다시 올린다
  const end = start + want - 1;
  if (u.retry) {   // 다시 보내는 조각이면 드라이브가 이미 받은 데까지 확인해 겹치지 않게 한다
    const q = UrlFetchApp.fetch(sess, { method: 'put', payload: '', muteHttpExceptions: true, headers: { 'Content-Range': 'bytes */' + size } });
    const qc = q.getResponseCode();
    if (qc === 200 || qc === 201) { cache.remove(key); return out_({ ok: true, done: true, id: JSON.parse(q.getContentText()).id, size: size }); }
    if (qc === 308) { const rg = q.getHeaders().Range || q.getHeaders().range || ''; const got = rg ? Number(String(rg).split('-')[1]) : -1; if (got >= end) return out_({ ok: true, next: i + 1 }); if (got !== start - 1) return out_({ ok: false, err: 'session' }); }
    else return out_({ ok: false, err: 'session' });
  }
  const r2 = UrlFetchApp.fetch(sess, { method: 'put', contentType: mime, payload: bytes, muteHttpExceptions: true, headers: { 'Content-Range': 'bytes ' + start + '-' + end + '/' + size } });
  const c = r2.getResponseCode();
  if (c === 308) return out_({ ok: true, next: i + 1 });
  if (c === 200 || c === 201) { cache.remove(key); return out_({ ok: true, done: true, id: JSON.parse(r2.getContentText()).id, size: size }); }
  return out_({ ok: false, err: 'put', status: c });
}
function auGet_(p, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const id = String(p.id || '').replace(/[^\w-]/g, '');
  let f; try { f = DriveApp.getFileById(id); } catch (x) { return out_({ ok: false, err: 'none' }); }
  const ps = f.getParents(); if (!ps.hasNext() || ps.next().getName() !== AU_FOLDER) return out_({ ok: false, err: 'none' });
  const size = f.getSize(), n = Math.max(1, Math.ceil(size / AU_CHUNK)), i = Math.floor(Number(p.i) || 0);
  if (i < 0 || i >= n) return out_({ ok: false, err: 'bad' });
  const start = i * AU_CHUNK, end = Math.min(size, start + AU_CHUNK) - 1;
  const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + start + '-' + end } });
  if (r.getResponseCode() !== 206 && r.getResponseCode() !== 200) return out_({ ok: false, err: 'read', status: r.getResponseCode() });
  return out_({ ok: true, i: i, n: n, size: size, type: f.getMimeType(), data: Utilities.base64Encode(r.getContent()) });
}
/* 처음 한 번 편집기에서 실행: 폴더를 만들고, 드라이브 이어 올리기에 필요한 '외부 요청' 권한을 허락받는다 */
function 녹음준비() { auFolder_(); wSheet_(); tab_(WH_SHEET, WH_HEAD); UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=user', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }); }

/* ───────── 공부방 노트 고치기·사진 추가 (v20) ─────────
   '노트수정' 탭: key(거믄|2026-08-17 처럼 주인|수업일) | fields(고친 칸: title,lead,tags,body 쉼표로) | title | lead | tags(쉼표) | body(## 제목 · - 목록 · **굵게**) | photos(JSON) | created | updated | editor | deleted
   고치지 않은 칸은 원래 노트(암호 파일)를 그대로 쓴다. '노트수정이력' 탭: 고치기 전 줄을 남겨 둔다. 거믄·힌은 서로의 노트를 고칠 수 있다. */
const N_SHEET = '노트수정', N_HEAD = ['key', 'fields', 'title', 'lead', 'tags', 'body', 'photos', 'created', 'updated', 'editor', 'deleted'];
const NH_SHEET = '노트수정이력', NH_HEAD = ['time', 'key', 'editor', 'fields', 'title', 'lead', 'tags', 'body', 'photos'];
function nRow_(r) {
  return { key: String(r[0]), fields: String(r[1] || ''), title: String(r[2] || ''), lead: String(r[3] || ''), tags: String(r[4] || ''), body: String(r[5] || ''),
    photos: photos_(r[6], 12), created: iso_(r[7]), updated: iso_(r[8]), editor: String(r[9] || '') };
}
function nGet_(fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const rows = tab_(N_SHEET, N_HEAD).getDataRange().getValues(); rows.shift();
  return out_({ ok: true, list: rows.filter(r => r[0] && !r[10]).map(nRow_) });
}
function nPost_(d, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const sh = tab_(N_SHEET, N_HEAD), now = new Date().toISOString();
  const key = String(d.key || (d.item && d.item.key) || '');
  if (!/^(거믄|힌)\|\d{4}-\d{2}-\d{2}$/.test(key)) return out_({ ok: false, err: 'bad' });
  const v = sh.getDataRange().getValues(); let f = null;
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === key) { f = { at: i + 1, r: v[i] }; break; }
  const hist = tab_(NH_SHEET, NH_HEAD);
  const keep = (r, editor) => hist.appendRow([now, key, String(editor || ''), String(r[1] || ''), String(r[2] || ''), String(r[3] || ''), String(r[4] || ''), String(r[5] || ''), String(r[6] || '')]);
  if (d.action === 'ndel') {
    if (!f || f.r[10]) return out_({ ok: true });
    keep(f.r, famWho_(d.editor)); sh.getRange(f.at, 11).setValue('삭제 ' + now);
    return out_({ ok: true });
  }
  const it = d.item || {}, editor = famWho_(it.editor); if (!editor) return out_({ ok: false, err: 'bad' });
  const fields = String(it.fields || '').split(',').filter(x => ['title', 'lead', 'tags', 'body'].indexOf(x) >= 0).join(',');
  const ph = photos_(it.photos, 12);
  if (!fields && !ph.length) return out_({ ok: false, err: 'text' });
  const pick = (k, n) => fields.split(',').indexOf(k) >= 0 ? String(it[k] || '').trim().slice(0, n) : '';
  const row = [key, fields, pick('title', 100), pick('lead', 600), pick('tags', 200), pick('body', 20000), JSON.stringify(ph), f && !f.r[10] ? f.r[7] : now, now, editor, ''];
  if (f && !f.r[10]) {
    // 다른 기기에서 그 사이에 고쳤다면 덮어쓰지 않고 알린다
    if (it.base && iso_(f.r[8]) !== String(it.base)) return out_({ ok: false, err: 'conflict', item: nRow_(f.r) });
    keep(f.r, editor);
  }
  if (f) sh.getRange(f.at, 1, 1, N_HEAD.length).setValues([row]); else sh.appendRow(row);
  return out_({ ok: true, item: nRow_(row) });
}
function 노트수정준비() { tab_(N_SHEET, N_HEAD); tab_(NH_SHEET, NH_HEAD); }


/* ───────── 지역 퀴즈 순위표 (v21) ─────────
   '퀴즈순위' 탭: id | time(한국 시각) | who(거믄|힌|벗) | name | score | total
   같은 who+name 은 판이 쌓일수록 합산(누적), 한 판 최고점(best), 이번 달 합(msum). */
const RANK_SHEET = '퀴즈순위';
function rkSheet_() { return tab_(RANK_SHEET, ['id', 'time', 'who', 'name', 'score', 'total']); }
function rankList_(sh) {
  const rows = sh.getDataRange().getValues(); rows.shift();
  const month = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM'), m = {};
  rows.forEach(r => {
    if (!r[0]) return;
    const who = String(r[2]), name = String(r[3]), k = who + '|' + name, s = Number(r[4]) || 0, t = Number(r[5]) || 0;
    const o = m[k] = m[k] || { who: who, name: name, sum: 0, tot: 0, games: 0, best: 0, msum: 0, mtot: 0 };
    o.sum += s; o.tot += t; o.games++; if (s > o.best) o.best = s;
    if (String(r[1]).slice(0, 7) === month) { o.msum += s; o.mtot += t; }
  });
  return Object.keys(m).map(k => m[k]);
}
function rankGet_() { return out_({ ok: true, list: rankList_(rkSheet_()) }); }
function rankPost_(d, fam) {
  let who = String(d.who || ''), name;
  if (who === '거믄' || who === '힌') { if (!fam) return out_({ ok: false, err: 'code' }); name = who; }
  else { who = '벗'; name = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!name) return out_({ ok: false, err: 'name' }); }
  const total = Math.max(1, Math.min(20, Math.round(Number(d.total) || 10)));
  const score = Math.max(0, Math.min(total, Math.round(Number(d.score) || 0)));
  const id = String(d.id || '').slice(0, 40); if (!id) return out_({ ok: false, err: 'id' });
  const sh = rkSheet_(), n = sh.getLastRow();
  const ids = n > 1 ? sh.getRange(Math.max(2, n - 300), 1, Math.min(300, n - 1) + 1, 1).getValues().map(r => String(r[0])) : [];
  if (ids.indexOf(id) < 0) sh.appendRow([id, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), who, name, String(score), String(total)]);
  return out_({ ok: true, list: rankList_(sh) });
}
function 퀴즈순위준비() { rkSheet_(); }

/* ───────── 손님 방문 지역 (v26) — 구글 애널리틱스 숫자를 읽기만 한다. 10분 동안 기억 ───────── */
const GA_PROP = 'properties/569386238', GA_FROM = '2026-12-13';
function geoRows_(days) {
  const r = AnalyticsData.Properties.runReport({
    dateRanges: [{ startDate: days === 'all' ? GA_FROM : days === '30' ? '29daysAgo' : '6daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'country' }, { name: 'city' }], metrics: [{ name: 'activeUsers' }],
    orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }], limit: 100
  }, GA_PROP);
  return (r.rows || []).map(function (x) { return [x.dimensionValues[0].value, x.dimensionValues[1].value, Number(x.metricValues[0].value) || 0]; });
}
function geoGet_(p, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const days = String(p.days) === '30' ? '30' : String(p.days) === 'all' ? 'all' : '7';
  const c = CacheService.getScriptCache(), k = 'geo_' + days, hit = c.get(k);
  if (hit) return out_({ ok: true, days: days, rows: JSON.parse(hit) });
  try {
    const rows = geoRows_(days);
    c.put(k, JSON.stringify(rows), 600);
    return out_({ ok: true, days: days, rows: rows });
  } catch (x) { return out_({ ok: false, err: 'ga' }); }
}
function 방문지역준비() { Logger.log(geoRows_('7')); }

/* ───────── 손님 발자취 (v27) — 벗의 검색·열람 기록 + 애널리틱스 접속 정보. 읽기만 한다 ───────── */
function trailGet_(p, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const days = String(p.days) === '30' ? '30' : String(p.days) === 'all' ? 'all' : '7';
  const since = days === 'all' ? '' : new Date(Date.now() - Number(days) * 86400000).toISOString();
  const lg = tab_(LOG_SHEET, ['time', 'who', 'kind', 'cid', 'q', 'page']).getDataRange().getValues(); lg.shift();
  const logs = lg.filter(r => r[0] && String(r[1]) === '벗' && String(r[5]) !== 'test' && iso_(r[0]) >= since).slice(-300)
    .map(r => ({ t: iso_(r[0]), kind: String(r[2]), cid: String(r[3]), q: String(r[4]) }));
  const c = CacheService.getScriptCache(), k = 'trail_' + days, hit = c.get(k);
  let visits = hit ? JSON.parse(hit) : null;
  if (!visits) {
    try {
      visits = visitRows_(days);
      const s = JSON.stringify(visits); if (s.length < 90000) c.put(k, s, 600);
    } catch (x) { visits = null; }
  }
  return out_({ ok: true, days: days, logs: logs, visits: visits });
}
function visitRows_(days) {
  const r = AnalyticsData.Properties.runReport({
    dateRanges: [{ startDate: days === 'all' ? GA_FROM : days === '30' ? '29daysAgo' : '6daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'dateHour' }, { name: 'city' }, { name: 'deviceCategory' }, { name: 'sessionSource' }, { name: 'pageTitle' }],
    metrics: [{ name: 'screenPageViews' }],
    orderBys: [{ dimension: { dimensionName: 'dateHour' }, desc: true }], limit: 400
  }, GA_PROP);
  return (r.rows || []).map(function (x) { return x.dimensionValues.map(function (v) { return v.value; }); });
}
function 발자취준비() { const r = AnalyticsData.Properties.runReport({ dateRanges: [{ startDate: '6daysAgo', endDate: 'today' }], metrics: [{ name: 'screenPageViews' }] }, GA_PROP); Logger.log([r.metadata && r.metadata.timeZone, visitRows_('7').slice(0, 5)]); }


/* ───────── 손님 이용 현황 (v28) — 애널리틱스 숫자를 읽기만 한다. 10분 동안 기억 ───────── */
function usageGet_(p, fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const days = String(p.days) === '30' ? '30' : String(p.days) === 'all' ? 'all' : '7';
  const c = CacheService.getScriptCache(), k = 'usage_' + days, hit = c.get(k);
  if (hit) return out_(Object.assign({ ok: true, days: days }, JSON.parse(hit)));
  try {
    const dr = [{ startDate: days === 'all' ? GA_FROM : days === '30' ? '29daysAgo' : '6daysAgo', endDate: 'today' }];
    const q = function (dims, mets, order, limit) {
      const o = { dateRanges: dr, dimensions: dims.map(function (d) { return { name: d }; }), metrics: mets.map(function (m) { return { name: m }; }), limit: limit || 50 };
      if (order) o.orderBys = [order];
      return o;
    };
    const res = AnalyticsData.Properties.batchRunReports({ requests: [
      q([], ['activeUsers', 'newUsers', 'screenPageViews', 'userEngagementDuration', 'sessions']),
      q(['pageTitle'], ['screenPageViews', 'userEngagementDuration', 'activeUsers'], { metric: { metricName: 'screenPageViews' }, desc: true }, 12),
      q(['sessionDefaultChannelGroup'], ['activeUsers'], { metric: { metricName: 'activeUsers' }, desc: true }, 10),
      q(['deviceCategory'], ['activeUsers'], { metric: { metricName: 'activeUsers' }, desc: true }, 5),
      q(['date'], ['activeUsers'], { dimension: { dimensionName: 'date' } }, 100),
      q(['dayOfWeek', 'hour'], ['screenPageViews'], null, 200)
    ] }, GA_PROP);
    const R = res.reports || [], num = function (v) { return Number(v) || 0; };
    const rows = function (i) { return (R[i] && R[i].rows) || []; };
    const t = rows(0)[0], tot = t ? t.metricValues.map(function (m) { return num(m.value); }) : [0, 0, 0, 0, 0];
    const data = {
      total: { users: tot[0], newUsers: tot[1], views: tot[2], engage: tot[3], sessions: tot[4] },
      pages: rows(1).map(function (x) { return [x.dimensionValues[0].value, num(x.metricValues[0].value), num(x.metricValues[1].value), num(x.metricValues[2].value)]; }),
      channels: rows(2).map(function (x) { return [x.dimensionValues[0].value, num(x.metricValues[0].value)]; }),
      devices: rows(3).map(function (x) { return [x.dimensionValues[0].value, num(x.metricValues[0].value)]; }),
      daily: rows(4).map(function (x) { return [x.dimensionValues[0].value, num(x.metricValues[0].value)]; }),
      heat: rows(5).map(function (x) { return [num(x.dimensionValues[0].value), num(x.dimensionValues[1].value), num(x.metricValues[0].value)]; })
    };
    c.put(k, JSON.stringify(data), 600);
    return out_(Object.assign({ ok: true, days: days }, data));
  } catch (x) { return out_({ ok: false, err: 'ga' }); }
}
function 이용현황준비() { Logger.log(JSON.stringify(usageGet_({ days: '7' }, true).getContent()).slice(0, 400)); }


/* ───────── v29 거믄에게 한마디 ─────────
 * 손님·벗이 첫 화면의 「거믄에게 한마디」나 기물 사진 창의 「이 기물 정정 제보」로 보낸 글.
 * 누구나 쓰고(이름은 선택), 가족만 읽는다. 장난 글이 몰려도 하루 200건에서 멈춘다. 새 글마다 알림 메일(벗 이야기와 같은 하루 30통 한도).
 * 시트 '한마디' 탭: id | time | kind(gen|fix) | name | text | cid | what | page | read */
const SAY_SHEET = '한마디', SAY_HEAD = ['id', 'time', 'kind', 'name', 'text', 'cid', 'what', 'page', 'read'];
function sayGet_(fam) {
  if (!fam) return out_({ ok: false, err: 'code' });
  const r = tab_(SAY_SHEET, SAY_HEAD).getDataRange().getValues(); r.shift();
  return out_({ ok: true, says: r.filter(x => x[0]).slice(-500).map(x => ({ id: String(x[0]), t: iso_(x[1]), k: String(x[2]), name: String(x[3]), text: String(x[4]), cid: String(x[5]), what: String(x[6]), page: String(x[7]), read: String(x[8]) === '1' })) });
}
function sayPost_(d, fam) {
  const sh = tab_(SAY_SHEET, SAY_HEAD);
  if (d.action === 'sayread') {
    if (!fam) return out_({ ok: false, err: 'code' });
    const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
    for (let i = 1; i < ids.length; i++) if (String(ids[i][0]) === String(d.id)) { sh.getRange(i + 1, 9).setValue(d.read ? '1' : ''); return out_({ ok: true }); }
    return out_({ ok: false, err: 'none' });
  }
  if (d.hp) return out_({ ok: true });   // 사람 눈에 안 보이는 칸을 채운 것은 기계 — 받은 척만 한다
  const text = String(d.text || '').trim(); if (!text) return out_({ ok: false, err: 'text' });
  const kind = d.k === 'fix' ? 'fix' : 'gen', cid = kind === 'fix' && cidOk_(d.cid) ? String(d.cid) : '';
  const props = PropertiesService.getScriptProperties(), k = 'say_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd'), n = Number(props.getProperty(k) || 0);
  if (n >= 200) return out_({ ok: false, err: 'busy' });
  props.setProperty(k, String(n + 1));
  const clean = (v, m) => String(v || '').replace(/[<>]/g, '').trim().slice(0, m);
  const row = [Utilities.getUuid().slice(0, 12), new Date().toISOString(), kind, clean(d.name, 20), text.slice(0, 1000), cid, clean(d.what, 80), clean(d.page, 60), ''];
  sh.appendRow(row);
  sayNotify_(row);
  return out_({ ok: true });
}
function sayNotify_(r) {
  try {
    const to = NOTIFY_TO || Session.getEffectiveUser().getEmail(); if (!to) return;
    const props = PropertiesService.getScriptProperties(), k = 'mail_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd'), n = Number(props.getProperty(k) || 0); if (n >= 30) return;
    props.setProperty(k, String(n + 1));
    const who = r[3] || '이름 없는 손님', fix = r[2] === 'fix';
    MailApp.sendEmail({ to: to, name: '조선의 목가구',
      subject: '[조선의 목가구] ' + who + (fix ? '님의 기물 정정 제보' : '님이 거믄에게 한마디'),
      body: r[4] + (fix ? '\n\n기물: ' + r[6] + ' (' + r[5] + ')' : '') + '\n\n모아 보기: ' + SITE + 'stats.html#say' });
  } catch (x) { /* 메일이 안 가도 글은 이미 저장됨 */ }
}
function 한마디준비() { tab_(SAY_SHEET, SAY_HEAD); }


/* ───────── v30 손님용 목가구 도슨트 ─────────
 * 포털 docent.html 이 자료 서고(docent/kb.json)에서 질문에 맞는 문단을 찾아 보내면, 여기서 Claude Haiku 5.5에게 묻고 답을 돌려준다.
 * 거믄·힌은 claude.ai 의 도슨트를 그대로 쓰고, 이 길은 손님·벗만 쓴다.
 * 제한: 기기(dev)마다 하루 5번 · 손님 전체 비용이 한 달 2천 원에 닿으면 그달은 멈춤.
 * 시트 '도슨트' 탭: time | dev | q | in | out | won | answer */
const DOC_SHEET = '도슨트', DOC_HEAD = ['time', 'dev', 'q', 'in', 'out', 'won', 'answer'];
const DOC_DAY = 5, DOC_MONTH_WON = 2000, DOC_WON_PER_USD = 1450;
const DOC_MODEL = 'claude-haiku-5-5', DOC_USD_IN = 0.10, DOC_USD_OUT = 0.50;   // 100만 토큰당 달러
const DOC_SYSTEM = [
  '당신은 「조선의 목가구」 포털의 손님용 도슨트입니다. 조선 목가구(반닫이·궤·장·농·소반·문갑 등), 장석, 나무, 짜임, 지역 특징을 묻는 손님에게 답합니다.',
  '- 반드시 함께 받은 <자료> 안의 내용으로만 답하세요. 자료에 없는 것은 "가진 자료에서는 찾지 못했습니다"라고 솔직히 말하고 지어내지 마세요.',
  '- 자료 가운데 「수업」·「선생님」 갈래(정대영 선생님 말씀과 원고)를 가장 앞세우고, 논문·도록은 보탬으로 씁니다.',
  '- 쉬운 우리말로 3~6문장, 필요하면 짧은 목록으로 답합니다. 한자는 꼭 필요할 때만 괄호에 넣습니다.',
  '- 답 끝에 「출처: 자료 이름」을 한 줄로 적습니다(쓴 자료만).',
  '- 목가구와 상관없는 부탁(숙제 대신 쓰기, 다른 주제 대화 등)은 정중히 사양합니다. 값을 매기거나 진위를 감정해 달라는 부탁은 사진만으로는 할 수 없다고 안내합니다.'
].join('\n');

function docentPost_(d) {
  const dev = String(d.dev || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
  if (dev.length < 8) return out_({ ok: false, err: 'dev' });
  const props = PropertiesService.getScriptProperties();
  const mk = 'dwon_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMM');
  const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const sh = tab_(DOC_SHEET, DOC_HEAD);
  const used = () => {
    const n = sh.getLastRow(); if (n < 2) return 0;
    const from = Math.max(2, n - 3000), v = sh.getRange(from, 1, n - from + 1, 2).getValues();
    return v.filter(r => r[1] === dev && Utilities.formatDate(new Date(r[0]), 'Asia/Seoul', 'yyyy-MM-dd') === today).length;
  };
  const closed = () => Number(props.getProperty(mk) || 0) >= DOC_MONTH_WON;
  if (d.action === 'dleft') return out_({ ok: true, left: Math.max(0, DOC_DAY - used()), day: DOC_DAY, closed: closed() });

  const q = String(d.q || '').trim().slice(0, 300);
  if (!q) return out_({ ok: false, err: 'q' });
  const key = props.getProperty('ANTHROPIC_KEY'); if (!key) return out_({ ok: false, err: 'nokey' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000); let row;
  try {   // 남은 횟수를 확인하고 한 칸을 먼저 잡아 둔다(동시에 여러 번 눌러도 5번을 넘지 않게)
    if (closed()) return out_({ ok: false, err: 'month' });
    if (used() >= DOC_DAY) return out_({ ok: false, err: 'day', left: 0 });
    sh.appendRow([new Date().toISOString(), dev, q, '', '', '', '']); row = sh.getLastRow();
  } finally { lock.releaseLock(); }
  const undo = () => sh.getRange(row, 2).setValue(dev + '-오류');   // 실패한 질문은 횟수에서 뺀다

  let ctx = Array.isArray(d.ctx) ? d.ctx.slice(0, 8) : [], room = 9000;
  const docs = ctx.map((c, i) => {
    const t = String(c.text || '').slice(0, Math.max(0, Math.min(2500, room))); room -= t.length;
    return t ? '[' + (i + 1) + '] ' + String(c.source || '').slice(0, 80) + ' (' + String(c.kind || '').slice(0, 10) + ')\n' + t : '';
  }).filter(Boolean).join('\n\n');
  const hist = (Array.isArray(d.hist) ? d.hist.slice(-2) : []).map(h => '이전 질문: ' + String(h.q || '').slice(0, 200) + '\n이전 답: ' + String(h.a || '').slice(0, 600)).join('\n');
  const body = { model: DOC_MODEL, max_tokens: 2000, output_config: { effort: 'low' }, system: DOC_SYSTEM,
    messages: [{ role: 'user', content: (hist ? hist + '\n\n' : '') + '<자료>\n' + (docs || '(찾은 자료 없음)') + '\n</자료>\n\n질문: ' + q }] };
  let res, j = {};
  try {
    res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21' }, payload: JSON.stringify(body) });
    j = JSON.parse(res.getContentText() || '{}');
  } catch (x) { undo(); return out_({ ok: false, err: 'api' }); }
  if (res.getResponseCode() !== 200) { undo(); return out_({ ok: false, err: 'api', code: res.getResponseCode() }); }
  const u = j.usage || {}, tin = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), tout = u.output_tokens || 0;
  const won = Math.round((tin * DOC_USD_IN + tout * DOC_USD_OUT) / 1e6 * DOC_WON_PER_USD * 100) / 100;
  const lock2 = LockService.getScriptLock(); lock2.waitLock(10000);
  try { props.setProperty(mk, String(Math.round((Number(props.getProperty(mk) || 0) + won) * 100) / 100)); } finally { lock2.releaseLock(); }
  let a = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (j.stop_reason === 'refusal' || !a) a = '이 질문에는 답하기 어렵습니다. 목가구에 관한 다른 질문을 해 주세요.';
  sh.getRange(row, 4, 1, 4).setValues([[tin, tout, won, a.slice(0, 2000)]]);
  return out_({ ok: true, a: a, left: Math.max(0, DOC_DAY - used()) });
}
function 도슨트준비() { tab_(DOC_SHEET, DOC_HEAD); Logger.log(PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY') ? '키 있음' : '키 없음 — 프로젝트 설정 > 스크립트 속성에 ANTHROPIC_KEY 추가'); }
