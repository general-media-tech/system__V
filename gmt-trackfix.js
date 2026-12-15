/* (ORD-F46a) توليد اقتراحات رقمية أحادية التبديل — وحدة نقية بلا اتصال. */
(function (global) {
  'use strict';
  if (global.GMTTrackFix) return;
  const MAP = Object.freeze({
    '3': Object.freeze(['5', '8']),
    '5': Object.freeze(['3', '8']),
    '8': Object.freeze(['3', '5', '0']),
    '0': Object.freeze(['8']),
    '1': Object.freeze(['7']),
    '7': Object.freeze(['1'])
  });
  function normalize(value) {
    return String(value == null ? '' : value)
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  }
  function variants(value, opts) {
    opts = opts || {};
    const raw = normalize(value);
    const max = Number.isFinite(Number(opts.max)) ? Math.max(0, Math.floor(Number(opts.max))) : 30;
    if (!raw || !max || !/\d/.test(raw)) return [];
    const out = [], seen = new Set([raw]);
    for (let i = 0; i < raw.length && out.length < max; i++) {
      const alts = MAP[raw[i]];
      if (!alts) continue;
      for (const alt of alts) {
        const candidate = raw.slice(0, i) + alt + raw.slice(i + 1);
        if (!seen.has(candidate)) { seen.add(candidate); out.push(candidate); if (out.length >= max) break; }
      }
    }
    return out;
  }
  const API = { normalize, variants, MAP };
  global.GMTTrackFix = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
