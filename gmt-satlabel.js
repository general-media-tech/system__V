/* (ORD-D04b) تطبيع ملصق SAT المسبق والتحقق من رقمه — وحدة نقية. */
(function (global) {
  'use strict';
  if (global.GMTSatLabel) return;
  function normalizeDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  }
  function normalize(value) {
    return normalizeDigits(value).replace(/[\s\-.]/g, '').toUpperCase();
  }
  function parse(value, opts) {
    opts = opts || {};
    const v = normalize(value);
    if (/^SAT\d{9}$/.test(v)) return { ok: true, number: v };
    if (/^\d{9}$/.test(v) && String(opts.company || '').trim() === 'سات') return { ok: true, number: 'SAT' + v };
    return { ok: false };
  }
  function looksSat(value) { return parse(value).ok; }
  const API = { normalize, parse, looksSat };
  global.GMTSatLabel = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
