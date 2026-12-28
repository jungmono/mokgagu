/* 「우리 집에 놓아 보기」 배치를 짧은 주소로 줄이고 푼다(room.html?z=…).
   배치를 글자 그대로 주소에 실으면 기물 다섯 점에 1,000자를 넘어 QR이 너무 촘촘해지고 휴대폰이 읽지 못한다.
   그래서 room.html의 pack()이 내는 값을 비트로 눌러 담는다. 칸 차례를 바꾸면 이미 보낸 링크가 열리지 않으니,
   바꿀 일이 생기면 끝 글자(END)를 새로 정하고 옛 것도 함께 풀 것 */
window.MOKGAGU_LINK = (function () {
  const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', END = 'k';
  const RT = ['living', 'bed', 'small'], KIND = ['', 'show', 'sofa', 'tv', 'bed', 'bed1'];
  /* 도록 이름은 번호로 싣는다. 새 도록은 맨 뒤에만 보탤 것(없는 도록은 글자로 실려 조금 길어질 뿐이다) */
  const CAT = 'auction busan dugaheon emuseum enar ewha goin97 gyeonggistyle gyohwan8081 heritage hoam horim ijo joseongwe kwon lee migam minsok mukgallery munui myart najeon namu nmk salm seonbi seoulhm wonju yakjang yangsan yerang'.split(' '), RAW = 63;
  function writer() {
    let s = '', v = 0, n = 0;
    return { put(x, b) { for (let i = b - 1; i >= 0; i--) { v = v * 2 + (Math.floor(x / 2 ** i) & 1); if (++n === 6) { s += A64[v]; v = n = 0; } } }, end() { while (n) this.put(0, 1); return s; } };
  }
  function reader(s) {
    let p = 0;
    return b => { let x = 0; for (; b > 0; b--, p++) { const c = A64.indexOf(s[p / 6 | 0] || '?'); if (c < 0) throw new Error('잘린 링크'); x = x * 2 + (c >> (5 - p % 6) & 1); } return x; };
  }
  const near = (x, top) => Math.max(0, Math.min(top, Math.round(+x || 0)));
  /* 이름: 한글 한 글자 15비트, 그 밖은 17비트 */
  function putName(w, s) { s = s.slice(0, 30); w.put(s.length, 5); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i), h = c - 0xAC00; if (h >= 0 && h < 11172) { w.put(0, 1); w.put(h, 14); } else { w.put(1, 1); w.put(c, 16); } } }
  function getName(r) { let s = ''; for (let n = r(5); n > 0; n--) s += String.fromCharCode(r(1) ? r(16) : 0xAC00 + r(14)); return s; }
  /* 번호: 숫자는 4비트. 10 끝, 11 붙임표, 12 PS01, 13 영문, 14 그 밖 */
  function putKey(w, k) {
    const i = k.indexOf('/'), c = CAT.indexOf(k.slice(0, i)); w.put(c < 0 ? RAW : c, 6); if (c >= 0) k = k.slice(i + 1);
    for (let j = 0; j < k.length; j++) { const u = k.charCodeAt(j); if (u > 47 && u < 58) w.put(u - 48, 4); else if (k[j] === '-') w.put(11, 4); else if (k.startsWith('PS01', j)) { w.put(12, 4); j += 3; } else if (u < 128) { w.put(13, 4); w.put(u, 7); } else { w.put(14, 4); w.put(u, 16); } }
    w.put(10, 4);
  }
  function getKey(r) { const c = r(6); let s = c === RAW ? '' : CAT[c] + '/'; for (;;) { const x = r(4); if (x === 10) return s; s += x < 10 ? x : x === 11 ? '-' : x === 12 ? 'PS01' : String.fromCharCode(r(x === 13 ? 7 : 16)); } }
  /* room.html pack()의 한 칸: [이름, 가로, 깊이, 높이, 돌림, 가운데x, 가운데y, 종류, 옮김, 받침 순번, 도록 열쇠, 어림] */
  function encode(p) {
    const w = writer(), I = p.i.slice(0, 40); w.put(near(p.r[0], 1023), 10); w.put(near(p.r[1], 1023), 10); w.put(Math.max(0, RT.indexOf(p.r[2])), 2); w.put(I.length, 6);
    I.forEach(a => {
      const t = Math.max(0, KIND.indexOf(a[7] || '')); w.put(t, 3); w.put(a[8] ? 1 : 0, 1);
      if (t < 2) putName(w, String(a[0]));
      [1, 2, 3].forEach(i => w.put(near(a[i] * 10, 8191), 13));
      w.put(near(a[4], 9999) % 360, 9); w.put(near(a[5], 1023), 10); w.put(near(a[6], 1023), 10);
      w.put(a[9] ? 1 : 0, 1); if (a[9]) w.put(a[9], 6);
      w.put(a[10] ? 1 : 0, 1); if (a[10]) { putKey(w, String(a[10])); w.put(a[11] ? 1 : 0, 1); }
    });
    return w.end() + END;   /* 끝 글자가 없으면 옮기다 잘린 링크다. 기호로 끝나 주소가 끊기는 일도 막는다 */
  }
  function decode(s) {
    if (s.slice(-1) !== END) throw new Error('잘린 링크'); const r = reader(s.slice(0, -1)), p = { r: [r(10), r(10), RT[r(2)]], i: [] };
    for (let n = r(6); n > 0; n--) {
      const t = r(3), moved = r(1), a = [t < 2 ? getName(r) : '', r(13) / 10, r(13) / 10, r(13) / 10, r(9), r(10), r(10), KIND[t] || '', moved, 0];
      if (r(1)) a[9] = r(6); if (r(1)) { a[10] = getKey(r); a[11] = r(1); } p.i.push(a);
    }
    return p;
  }
  return { encode, decode };
})();
