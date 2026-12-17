/* (PUR-D08a) GMTPoCompare — مقارنة نصّ الرسالة ببنود فاتورة شراء. وحدة نقية بلا DOM أو شبكة أو كتابة. */
(function (g) {
  'use strict';
  if (g.GMTPoCompare) return;
  var DIGITS = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹';
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[٠-٩۰-۹]/g, function (c) { var n = DIGITS.indexOf(c); return n >= 0 ? String(n % 10) : c; })
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[×*]/g, ' ').replace(/[‐‑‒–—−]/g, ' ').replace(/[_/\\,;()[\]{}]+/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function parse(text) {
    if (typeof text !== 'string') return [];
    var out = [], lines = text.replace(/[٠-٩۰-۹]/g, function (c) { var n = DIGITS.indexOf(c); return n >= 0 ? String(n % 10) : c; }).split(/[\r\n]+/);
    lines.forEach(function (line) {
      var raw = line.trim(); if (!raw) return;
      if (/^(?:المجموع|الإجمالي|الاجمالي|total)(?:\s|:|$)/i.test(raw)) return;
      var s = raw.replace(/^[-•*\s]+/, '').trim(), name = s, qty = 1, m;
      var patterns = [/(.*?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*$/,
        /(.*?)\s*:\s*(\d+(?:[.,]\d+)?)\s*$/,
        /(.*?)\s+-\s*(\d+(?:[.,]\d+)?)\s*$/,
        /(.*?)\s+(\d+(?:[.,]\d+)?)\s*(?:قطعة|قطع|حبة|حبات|pcs?)\s*$/i,
        /^(\d+(?:[.,]\d+)?)\s+(.+)$/];
      for (var i = 0; i < patterns.length; i++) { m = patterns[i].exec(s); if (m) { if (i === 4) { qty = Number(m[1].replace(',', '.')); name = m[2]; } else { name = m[1]; qty = Number(m[2].replace(',', '.')); } break; } }
      name = String(name || '').replace(/^[:\-–]+|[:\-–]+$/g, '').trim();
      if (!/[\p{L}\p{N}]/u.test(name)) return;
      if (!isFinite(qty) || qty <= 0) qty = 1;
      out.push({ raw: raw, name: name, qty: qty });
    });
    return out;
  }
  function model(s) { var a = norm(s).split(' '); return a.filter(function (w) { return /[a-z\u0600-\u06ff]/i.test(w) && /\d/.test(w); }); }
  function matchScore(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 100;
    var aa = a.split(' ').filter(Boolean), bb = b.split(' ').filter(Boolean);
    var short = aa.length <= bb.length ? aa : bb, long = aa.length <= bb.length ? bb : aa;
    if (short.length && short.every(function (w) { return w.length >= 3 && long.indexOf(w) >= 0; })) return 80;
    var ma = model(a), mb = model(b);
    if (ma.length && mb.length && ma.some(function (w) { return mb.indexOf(w) >= 0; })) return 70;
    return 0;
  }
  function compare(parsed, invoiceItems) {
    var msg = Array.isArray(parsed) ? parsed.slice() : parse(parsed), inv = Array.isArray(invoiceItems) ? invoiceItems.slice() : [], used = {}, matched = [], less = [], more = [], missing = [], ambiguous = [];
    msg.forEach(function (m) {
      var candidates = [];
      inv.forEach(function (it, idx) { if (used[idx]) return; var nm = norm(it && (it.name || it.product_name)); var score = matchScore(norm(m && m.name), nm); if (score) candidates.push({ idx: idx, it: it, score: score }); });
      if (!candidates.length) { missing.push({ msg: m, qtyMsg: Number(m.qty) || 1 }); return; }
      var top = Math.max.apply(null, candidates.map(function (x) { return x.score; })); var best = candidates.filter(function (x) { return x.score === top; });
      if (best.length !== 1) { ambiguous.push({ msg: m, candidates: best.map(function (x) { return x.it; }) }); return; }
      var hit = best[0], qM = Number(m.qty) || 1, qI = Number(hit.it && hit.it.qty) || 0; used[hit.idx] = true;
      var row = { msg: m, inv: hit.it, qtyMsg: qM, qtyInv: qI };
      matched.push(row); if (qI < qM) less.push(row); if (qI > qM) more.push(row);
    });
    inv.forEach(function (it, idx) { if (!used[idx]) { var row = { inv: it, qtyInv: Number(it && it.qty) || 0 }; if (!ambiguous.some(function (a) { return a.candidates.indexOf(it) >= 0; })) missing.length >= 0 && (row.extra = true); if (row.extra) { /* extra reported separately below */ } } });
    var extra = inv.filter(function (it, idx) { return !used[idx] && !ambiguous.some(function (a) { return a.candidates.indexOf(it) >= 0; }); }).map(function (it) { return { inv: it, qtyInv: Number(it && it.qty) || 0 }; });
    return { matched: matched, less: less, more: more, missing: missing, extra: extra, ambiguous: ambiguous };
  }
  var api = { parse: parse, compare: compare, norm: norm };
  g.GMTPoCompare = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
