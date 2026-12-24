/* gmt-code128.js — باركود (CODE128) كنصّ SVG فوراً بلا مكتبة ولا انتظار (LNS-F49 · المالك seq 2647/2655)
   لرقم فاتورة البيع والأوردر على الورق: مسحة وحدة بتفتحها. أسود بمستطيلات ⇒ بينطبع حتى لو «بلا خلفيات».
     GMTCode128.svg(text, { h: ارتفاع, style }) ⇒ '<svg…>' أو '' إذا النصّ ما بينكتب باركود
     GMTCode128.sale(no) · .order(serial_code) ⇒ شكل قصير بلا فراغ (القارئ بيقطع عند الفراغ) · .doc(code) ⇒ { kind, no } بالعكس */
(function (g) {
  'use strict';
  if (g.GMTCode128) return;
  var W = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(/.{6}/g);
  function values(t) {
    if (!/^[\x20-\x7e]+$/.test(t)) return null; var v = [], set = '', i = 0;
    while (i < t.length) {
      var d = (/^\d+/.exec(t.slice(i)) || [''])[0].length;
      if (d >= 4 && !(set !== 'C' && d % 2)) { if (set !== 'C') { v.push(set ? 99 : 105); set = 'C'; } }
      else if (!(set === 'C' && d >= 2) && set !== 'B') { v.push(set ? 100 : 104); set = 'B'; }
      if (set === 'C') { v.push(+t.substr(i, 2)); i += 2; } else { v.push(t.charCodeAt(i) - 32); i++; }
    }
    return v.concat(v.reduce(function (a, x, n) { return a + x * (n || 1); }, 0) % 103);
  }
  function svg(text, o) {
    var v = values(String(text == null ? '' : text)); if (!v) return ''; o = o || {}; var h = o.h || 30, x = 10, r = '';
    (v.map(function (n) { return W[n]; }).join('') + '2331112').split('').forEach(function (w, i) { if (!(i % 2)) r += '<rect x="' + x + '" y="0" width="' + w + '" height="' + h + '"/>'; x += +w; });
    return '<svg class="gmt-c128" data-code="' + String(text).replace(/[&"<>]/g, '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (x + 10) + ' ' + h + '" preserveAspectRatio="none" shape-rendering="crispEdges" fill="#000" style="display:block;' + (o.style || 'width:44mm;height:7mm') + '">' + r + '</svg>';
  }
  function pack(m) { return m[1] + m[2] + m[3] + m[4]; }
  g.GMTCode128 = { svg: svg, _v: values,
    sale: function (no) { var m = /^(\d\d)-(\d\d)-(\d{4})#(\d{6})$/, s = String(no || '').trim(), a = /^([\x21-\x7e]{1,3}) (.+)$/.exec(s), k = a && m.exec(a[2]); return k ? 'IN-' + a[1] + '-' + pack(k) : ''; },
    order: function (no) { var k = /^(\d\d)-(\d\d)-(\d{4})#(\d{6})$/.exec(String(no || '').trim()); return k ? 'OR-' + pack(k) : /^ORD-\d{6,}$/.test(no || '') ? String(no) : ''; },
    doc: function (c) { var m = /^(?:IN-([\x21-\x7e]{1,3})|OR)-(\d\d)(\d\d)(\d{4})(\d{6})$/i.exec(String(c || '')); return m ? { kind: m[1] ? 'sale' : 'order', no: (m[1] ? m[1] + ' ' : '') + m[2] + '-' + m[3] + '-' + m[4] + '#' + m[5] } : null; } };
})(typeof window !== 'undefined' ? window : globalThis);
