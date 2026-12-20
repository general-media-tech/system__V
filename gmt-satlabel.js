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
  /* نص OCR: نسمح بمسافات بين مجموعات الأرقام المطبوعة (مثلاً SAT 115 861 072)،
     لكن لا نلتقط أي رقم بلا بادئة SAT ولا نسمح بخانة عاشرة. */
  function fromText(text) {
    const t = normalizeDigits(text), re = /S\s*A\s*T\s*[-:.]?\s*([0-9OoIl|](?:\s*[0-9OoIl|]){8})(?!\s*[0-9OoIl|])/gi;
    const out = [], seen = Object.create(null); let m;
    while ((m = re.exec(t)) !== null) {
      const digits = String(m[1]).replace(/\s/g, '').replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
      if (digits.length !== 9) continue;
      const number = 'SAT' + digits;
      if (!seen[number]) { seen[number] = true; out.push(number); }
    }
    return out;
  }
  function decide(src) {
    src = src && typeof src === 'object' ? src : {};
    const b = parse(src.barcode, { company: src.company }), texts = fromText(src.text), barcode = b.ok ? b.number : null;
    const uniq = a => a.filter((x, i, l) => !!x && l.indexOf(x) === i);
    if (barcode) {
      const candidates = uniq([barcode].concat(texts));
      if (texts.some(x => x !== barcode)) return { status: 'differ', number: null, candidates };
      if (texts.length) return { status: 'match', number: barcode, candidates: [barcode] };
      return { status: 'barcode', number: barcode, candidates: [barcode] };
    }
    if (texts.length === 1) return { status: 'printed', number: texts[0], candidates: [texts[0]] };
    if (texts.length > 1) return { status: 'ambiguous', number: null, candidates: texts.slice() };
    return { status: 'none', number: null, candidates: [] };
  }
  const API = { normalize, parse, looksSat, fromText, decide };
  global.GMTSatLabel = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
