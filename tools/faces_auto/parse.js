  function parse(text) {
    var sz = String(text == null ? '' : text).replace(/cm|㎝/g, '').replace(/\s+/g, ' ');
    if (!sz.trim() || /순서 미확인|[①②③]/.test(sz)) return null;
    var tri = sz.match(/(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)/g) || [];
    if (tri.length > 1 || (sz.match(/높이/g) || []).length > 1) return null;      /* 한 쌍·여러 부재 */
    var m = sz.match(/^\s*(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)/), o;
    if (m) o = pair(+m[1], +m[2], +m[3]);
    else {
      var m2 = sz.match(/높이\s*(\d+(?:\.\d+)?)\s*[·,/]?\s*(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)/);
      if (m2) o = pair(+m2[2], +m2[3], +m2[1]);
      else {
        var h = sz.match(/높이\s*(\d+(?:\.\d+)?)/), dia = sz.match(/(?:지름|직경)\s*(\d+(?:\.\d+)?)/);
        if (dia && h) o = { w: +dia[1], d: +dia[1], h: +h[1], round: 1 };
        else if (!h) return null;
        else {
          var hs = [], re = /(?:가로|세로|너비|길이|옆너비|깊이|폭)\s*(\d+(?:\.\d+)?)/g, x;
          while ((x = re.exec(sz))) hs.push(+x[1]);
          if (!hs.length) return null;
          if (hs.length === 1) o = { w: hs[0], d: null, h: +h[1] };
          else if (hs.length > 2) return null;
          else o = pair(hs[0], hs[1], +h[1]);
        }
      }
    }
    if (!o || !(o.w >= 2 && o.h >= 1) || o.w > 400 || o.h > 400) return null;
    return o;
  }
  function pair(x, y, h) { return { w: Math.max(x, y), d: Math.min(x, y), h: h }; }

  
module.exports=parse;