/* gmt-weeklyhealth.js — (SH-D03 · المالك A977-١١) «صحّة النظام» بالتقرير الأسبوعي: بطاقة وحدة تجمع
   الاختبارات (تغطية الأزرار) · دقّة العدسة (آخر ٧ أيام) · فجوات السجلّ (تعديل بلا «كم كان قبل») · تقييم الأدوات بالدستور.
   قراءة فقط. مصدر وقع ⇒ سطره بيقول «ما قدرت أقرأ» وباقي الأسطر بتكمّل — ما منعرض صفر بدل المجهول. */
(function (g) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : null; };
  /* ── صافٍ ── */
  function lens(L) {
    var pk = L.filter(function (r) { return r.picked_id; }), at = function (n) { return pk.filter(function (r) { return Number(r.picked_rank) >= 1 && Number(r.picked_rank) <= n; }).length; };
    return { n: L.length, picked: pk.length, r1: pct(at(1), pk.length), r3: pct(at(3), pk.length) };
  }
  function isEdit(r) { return /^update:|_edit$/.test(r.action || '') && r.new_value != null && r.new_value !== ''; }
  function gaps(A) {
    var E = A.filter(isEdit), no = E.filter(function (r) { return r.old_value == null || r.old_value === ''; }), m = {};
    no.forEach(function (r) { var k = r.entity || r.action; m[k] = (m[k] || 0) + 1; });
    return { edits: E.length, missing: no.length, pct: pct(E.length - no.length, E.length), top: Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3).map(function (k) { return { k: k, n: m[k] }; }) };
  }
  function charter(S) {
    var K = Object.keys(S || {}).filter(function (k) { return S[k] && isFinite(S[k].score); }), sum = K.reduce(function (a, k) { return a + Number(S[k].score); }, 0);
    return { n: K.length, avg: K.length ? Math.round(sum / K.length) : null, low: K.sort(function (a, b) { return S[a].score - S[b].score; }).slice(0, 3).map(function (k) { return { k: k, score: S[k].score }; }) };
  }
  /* ── القراءة ── */
  async function rest(path) {
    var M = (g.GMT_DB || {}).MAIN; if (!M) throw new Error('لا قاعدة');
    var out = [];
    for (var from = 0; from < 10000; from += 1000) {   /* الخادم بيرجّع ١٠٠٠ سطر بالمرّة */
      var r = await fetch(M.url + '/rest/v1/' + path + '&limit=1000&offset=' + from, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key }, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var a = await r.json(); out = out.concat(a); if (a.length < 1000) break;
    }
    return out;
  }
  async function file(p) { var r = await fetch(p, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  var AR = { products: 'المنتجات', gmt_orders: 'الأوردرات', invoices: 'الفواتير', import_log: 'فواتير الشراء', gmt_eu_parcels: 'قطع أوروبا', gmt_customers: 'العملاء', branch_stock_transfers: 'النقل', gmt_settings: 'الإعدادات', stock_counts: 'الجرد', gmt_manual_debts: 'الديون', invoice_commissions: 'العمولات' };
  function row(k, ic, name, val, sub, tone) {
    var c = { ok: '#15803d', warn: '#b45309', bad: '#b91c1c', off: '#64748b' }[tone];
    return '<div data-wh="' + k + '" style="display:flex;gap:10px;align-items:center;padding:10px 2px;border-top:1px solid #eef0f3"><span style="flex:1;min-width:0"><b>' + ic + ' ' + name + '</b><br><span style="font-size:12px;color:#64748b;overflow-wrap:anywhere">' + sub + '</span></span><b dir="ltr" style="font-size:18px;color:' + c + '">' + val + '</b></div>';
  }
  function tone(p) { return p == null ? 'off' : p >= 90 ? 'ok' : p >= 60 ? 'warn' : 'bad'; }
  async function load(host) {
    if (!host) return;
    var since = new Date(Date.now() - 7 * 864e5).toISOString(), safe = function (p) { return p.then(function (v) { return { v: v }; }, function (e) { return { e: e }; }); };
    var R = await Promise.all([safe(rest('gmt_lens_log?select=id,picked_id,picked_rank&created_at=gte.' + since + '&order=id.desc')), safe(rest('gmt_audit?select=id,action,entity,old_value,new_value&at=gte.' + since + '&order=id.desc')), safe(file('data/btn_coverage.json')), safe(file('data/charter_scores.json'))]);
    var fail = function (k, ic, n) { return row(k, ic, n, '؟', 'ما قدرت أقرأها هلّق — جرّب «تحديث التقرير»', 'off'); }, h = '';
    if (R[0].e) h += fail('lens', '🎯', 'دقّة العدسة');
    else { var l = lens(R[0].v); h += !l.n ? row('lens', '🎯', 'دقّة العدسة', '—', 'ما انعمل ولا بحث بالعدسة هالأسبوع', 'off') : row('lens', '🎯', 'دقّة العدسة', l.r1 == null ? '—' : l.r1 + '%', l.n + ' بحث · انختار ' + l.picked + (l.r3 == null ? '' : ' · من أوّل ٣ اقتراحات ' + l.r3 + '%'), tone(l.r1)); }
    if (R[1].e) h += fail('log', '📜', 'السجلّ: «كم كان قبل»');
    else { var q = gaps(R[1].v); h += !q.edits ? row('log', '📜', 'السجلّ: «كم كان قبل»', '—', 'ما في تعديلات هالأسبوع', 'off') : row('log', '📜', 'السجلّ: «كم كان قبل»', q.pct + '%', q.edits + ' تعديل · ' + (q.missing ? q.missing + ' بلا القيمة القديمة (' + q.top.map(function (x) { return esc(AR[x.k] || x.k) + ' ' + x.n; }).join(' · ') + ')' : 'كلّها فيها القيمة القديمة'), tone(q.pct)); }
    if (R[2].e) h += fail('tests', '🧪', 'أزرار إلها اختبار');
    else { var b = R[2].v.summary || {}; h += row('tests', '🧪', 'أزرار إلها اختبار', Number(b.pct || 0) + '%', Number(b.covered || 0) + ' من ' + Number(b.buttons || 0) + ' · آخر قياس محفوظ', tone(Number(b.pct || 0))); }
    if (R[3].e) h += fail('charter', '📐', 'الأدوات حسب الدستور');
    else { var c = charter(R[3].v); h += row('charter', '📐', 'الأدوات حسب الدستور', c.avg == null ? '—' : c.avg + '%', c.n + ' أداة' + (c.low.length ? ' · الأضعف: ' + c.low.map(function (x) { return '<span style="display:inline-block"><span dir="ltr">' + esc(x.k) + '</span> <span dir="ltr">' + Number(x.score) + '%</span></span>'; }).join(' · ') : ''), tone(c.avg)); }
    host.innerHTML = '<div class="card"><h2>🩺 صحّة النظام — آخر ٧ أيام</h2>' + h + '</div>';
  }
  g.GMTWeeklyHealth = { load: load, _lens: lens, _gaps: gaps, _charter: charter };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTWeeklyHealth;
})(typeof window !== 'undefined' ? window : globalThis);
