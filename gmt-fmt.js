/* gmt-fmt.js — GMTFmt: تنسيق المبالغ للعرض فقط (SH-X10 · SH-D08 · docs/الخطط/حزم/INV_SH_ADMIN.md) — نقيّ: بلا DOM ولا شبكة ولا حساب مال.
   GMTFmt.round2(v) · GMTFmt.num(v, dec) · GMTFmt.money(v, { cur:'$', pos:'after'|'before', dec:2|0|'auto', group:false, sign:false }) · غير رقم ⇒ '—' · أرقام لاتينيّة
   التقريب = Math.round(v*100)/100 (نفس GMTCash) لا toFixed. لا يُستعمل لجمع أو مقارنة. */
(function (global) {
  'use strict';
  if (global.GMTFmt) return;
  function isNum(v) { return v !== null && v !== '' && v !== undefined && typeof v !== 'boolean' && isFinite(Number(v)); }
  function round2(v) { return Math.round(Number(v) * 100) / 100; }
  function body(v, dec, group) {
    var n = Math.abs(round2(v)), d = dec === 'auto' ? (Math.round(n) === n ? 0 : 2) : (dec == null ? 2 : dec);
    var f = Math.pow(10, d), s = (Math.round(n * f) / f).toFixed(d);
    if (group) { var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
    return s;
  }
  function num(v, dec) { if (!isNum(v)) return '—'; var neg = round2(v) < 0; var s = body(v, dec, false); return (neg && Number(s) !== 0 ? '-' : '') + s; }
  function money(v, o) {
    if (!isNum(v)) return '—'; o = o || {};
    var cur = o.cur == null ? '$' : String(o.cur), pos = o.pos || 'after', r = round2(v), b = body(v, o.dec, o.group), zero = Number(b.replace(/,/g, '')) === 0;
    var sign = zero ? '' : (r < 0 ? '−' : (o.sign ? '+' : ''));
    var sp = /^[A-Za-z؀-ۿ]{2,}$/.test(cur) && cur !== 'USD' ? ' ' : (cur.length > 1 && /^[A-Za-z]+$/.test(cur) ? ' ' : '');
    return pos === 'before' ? sign + cur + sp + b : sign + b + sp + cur;
  }
  var api = { round2: round2, num: num, money: money };
  global.GMTFmt = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
