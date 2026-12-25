/* gmt-codeinfo.js — «فحص الباركود» (LNS-F60 · المالك seq 2720): نوع الرمز وصحّته من نصّه، بلا نت وبلا قاعدة.
   صافٍ: GMTCodeInfo.read(code, format?, known?) ⇒ { kind, ok: true|false|null, note }  (null = هالنوع ما إله رقم تحقّق بالنصّ) */
(function (g) {
  'use strict';
  function dig(s) { var t = 0, i = s.length - 2, w = 3; for (; i >= 0; i--) { t += +s[i] * w; w = 4 - w; } return (10 - t % 10) % 10 === +s[s.length - 1]; }   /* EAN/UPC/GTIN */
  function luhn(s) { var t = 0; for (var i = 0; i < s.length; i++) { var d = +s[s.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } t += d; } return t % 10 === 0; }
  var FMT = { ean_13: 'EAN-13', ean_8: 'EAN-8', upc_a: 'UPC-A', upc_e: 'UPC-E', code_128: 'Code 128', code_39: 'Code 39', code_93: 'Code 93', codabar: 'Codabar', itf: 'ITF', qr_code: 'QR', data_matrix: 'Data Matrix', pdf417: 'PDF417', aztec: 'Aztec' };
  function read(code, format, known) {   /* known: مربوط بمنتج عنّا ⇒ رقم داخلي (باركوداتنا ١٣–١٤ رقم بلا رقم تحقّق)، مو غلط قراءة */
    var c = String(code == null ? '' : code).trim(), f = FMT[String(format || '').toLowerCase()] || '', K = function (k, ok, note) { return { kind: f && k.indexOf(f) < 0 ? k + ' (' + f + ')' : k, ok: ok, note: note || '' }; }, bad = 'رقم التحقّق مو زابط: يا انقرا غلط، يا باركود داخلي مو تبع مصنع.';
    if (!c) return K('فاضي', false, 'ما انقرا شي.');
    if (/^https?:\/\//i.test(c)) return K('رابط QR', null);
    if (known && /^\d{8,14}$/.test(c) && !(c.length !== 14 && dig(c))) return K('باركود داخلي من نظامنا', true);
    if (/^\d+$/.test(c)) {
      if (c.length === 13) return K('باركود منتج EAN-13', dig(c), dig(c) ? '' : bad);
      if (c.length === 12) return K('باركود منتج UPC-A', dig(c), dig(c) ? '' : bad);
      if (c.length === 8) return K('باركود منتج EAN-8', dig(c), dig(c) ? '' : bad);
      if (c.length === 15) return K('رقم جهاز IMEI', luhn(c) || null, luhn(c) ? '' : 'مو IMEI نظامي، وممكن يكون رقم تاني بنفس الطول.');
      if (c.length === 14) return dig(c) ? K('باركود كرتونة GTIN-14', true) : K('باركود داخلي', null);   /* باركودات نظامنا ١٤ رقم */
    }
    if (/^(?:IN-|OR-)/i.test(c)) return K('باركود فاتورة أو أوردر من نظامنا', null);
    return K(f || 'رقم أو سيريال', null);
  }
  g.GMTCodeInfo = { read: read, FMT: FMT };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTCodeInfo;
})(typeof window !== 'undefined' ? window : globalThis);
