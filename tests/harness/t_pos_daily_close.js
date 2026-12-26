// (POS-D05 · seq A1424 «كمل» · الخطّ٢ §٥-٢) — «تقفيل اليوم» بنقطة البيع
//  ① النافذة: data-gmt-modal (رجوع الهاتف) · زرّ × بـtitle · بلا تمرير أفقي بـ390 · تاريخ الترويسة = close_date (الخادم، P22)
//  ② المطابقة (F7): الصفوف المعروضة بتجمع فعلاً (المقبوض + التحصيلات − المُرحّل − المصاريف = المتوقّع) · «خارج الدرج» · تحذير الرصيد السالب
//  ③ الفرق: مطابق/عجز/زيادة · الملاحظة بتطلب التفسير عند الفرق (تلميح)
//  ④ openDailyClose: مصدر الصندوق GMTCash بس · فشل الفواتير/الحركات ⇐ لا نافذة (OWN-NO-SILENT) · غياب GMTCash ⇐ لا نافذة
//  ⑤ الحفظ: ضغطتين = POST واحد (P17) · الحمولة · GMTAudit · الفاعل P21 · 409 مو نجاح كاذب (OWN-NO-FALSE-SUCCESS)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 6000 });
  const r = await pg.evaluate(async () => {
    const R = {}, sleep = ms => new Promise(x => setTimeout(x, ms));
    window.__posts = []; window.__audit = []; window.__toasts = []; window.__printed = 0; window.__mode = {};
    window.GMTReceiptPrint = { open(o) { o.make(80); window.__printed++; } };   /* (PRT-F56) الطباعة صارت بمعاينة */
    window.open = () => { window.__printed++; return { document: { write() {}, close() {} }, focus() {}, print() {} }; };
    window.GMTAudit = { log: o => window.__audit.push(o) };
    const realToast = window.showToast; window.showToast = (m, t) => { window.__toasts.push([String(m), t]); };
    if (!branch || !branch.key) branch = { key: 'alp', name: 'فرع حلب' };   // الاختبار بيعيّن فرعه بنفسه (ما بيعتمد على جلسة الدخول)
    const now = new Date().toISOString();
    window.fetch = async (u, o) => { u = String(u); const M = window.__mode; const json = a => ({ ok: true, status: 200, json: async () => a, text: async () => '' });
      if (/gmt_daily_closes/.test(u) && o && o.method === 'POST') { window.__posts.push(JSON.parse(o.body)); await sleep(200); return M.post409 ? { ok: false, status: 409, text: async () => 'dup' } : { ok: true, status: 201, text: async () => '' }; }
      if (/gmt_daily_closes/.test(u)) return json(M.existing || []);
      if (/\/invoices\?/.test(u)) return M.invFail ? { ok: false, status: 500, json: async () => [], text: async () => '' } : json([{ total: 100, paid_amount: 100, customer_name: 'ز', sale_type: 'نقدي', created_at: now }]);
      if (/branch_transfers/.test(u)) return json([{ amount: 30, type: 'collection', created_at: now }, { amount: -10, type: 'expense', created_at: now }]);
      if (/invoice_commissions|gmt_expenses/.test(u)) return M.secFail ? { ok: false, status: 404, json: async () => [], text: async () => '' } : json([]);
      return json([]); };
    const rowsNum = () => { const c = [...document.querySelectorAll('#daily-close-modal span')]; const g = t => { const e = c.find(x => x.textContent.includes(t)); return e ? parseFloat(e.nextElementSibling.textContent) : null; };
      return { rec: g('المقبوض فعلياً'), col: g('تحصيلات'), tr: g('− المُرحّل'), ex: g('− مصاريف الصندوق'), exp: g('المتوقّع بالدرج') }; };
    const close = () => { const m = document.getElementById('daily-close-modal'); if (m) m._gmtClose(); };

    // ④ openDailyClose الطبيعي: فاتورة نقدي ١٠٠ + تحصيل ٣٠ + مصروف ١٠ ⇒ المتوقّع ١٢٠ (GMTCash)
    await openDailyClose(); const m0 = document.getElementById('daily-close-modal');
    R.open = { shown: !!m0, nums: m0 ? rowsNum() : null, expected: _dcData && _dcData.box && _dcData.box.expected, hdr: m0 ? m0.textContent : '' };
    R.hdrDate = new Date(_srvToday() + 'T00:00:00').toLocaleDateString('ar-EG');
    close();
    // ④ فشل الفواتير ⇒ لا نافذة وبرسالة
    window.__mode = { invFail: true }; window.__toasts.length = 0; await openDailyClose();
    R.invFail = { shown: !!document.getElementById('daily-close-modal'), toast: window.__toasts.map(t => t[0]).join('|') }; close();
    // ④ فشل العمولات/المصاريف ⇒ بتفتح مع تحذير
    window.__mode = { secFail: true }; await openDailyClose(); const m1 = document.getElementById('daily-close-modal');
    R.secFail = { shown: !!m1, warn: m1 ? /تعذّر جلب العمولات والمصاريف/.test(m1.textContent) : false }; close();
    // ④ GMTCash غائب ⇒ لا نافذة
    window.__mode = {}; const keep = window.GMTCash; window.GMTCash = undefined; window.__toasts.length = 0; await openDailyClose();
    R.noCash = { shown: !!document.getElementById('daily-close-modal'), toast: window.__toasts.map(t => t[0]).join('|') }; window.GMTCash = keep; close();

    // ① + ② النافذة بأرقام يدويّة: تحصيلات ٥٠ وخارج الدرج ٢٠
    _dcData = { box: { cashReceived: 1000, collected: 50, external: 20, transferred: 200, cashExpenses: 30, expected: 820 }, S: { salesTotal: 1500, invCount: 12, cashSales: 1000, creditSales: 500, refunds: 20, discounts: 15, coupons: 2, commissions: 40, expenses: 30 }, branchName: 'فرع حلب', branchKey: 'alp', warn: [] };
    renderDailyCloseModal();
    const m = document.getElementById('daily-close-modal'), card = m.firstElementChild.getBoundingClientRect();
    R.modal = { attr: m.hasAttribute('data-gmt-modal'), role: m.getAttribute('role'), closeFn: typeof m._gmtClose, xTitle: /title="إغلاق"/.test(m.innerHTML), fits: card.left >= 0 && card.right <= innerWidth, hscroll: document.documentElement.scrollWidth > document.documentElement.clientWidth, hasHdrDate: m.textContent.includes(R.hdrDate) };
    R.sum = rowsNum(); R.ext = /مقبوض خارج الدرج.*20\.00/.test(m.textContent);
    // سالب
    _dcData.box = { cashReceived: 10, collected: 0, external: 0, transferred: 40, cashExpenses: 0, expected: 0 }; renderDailyCloseModal();
    R.neg = /سالب/.test(document.getElementById('daily-close-modal').textContent);
    // ③ الفرق
    _dcData.box = { cashReceived: 1004.5, collected: 0, external: 0, transferred: 0, cashExpenses: 0, expected: 1004.5 }; renderDailyCloseModal();
    const inp = document.getElementById('dc-counted'), vr = document.getElementById('dc-variance'), nt = document.getElementById('dc-note');
    R.v0 = vr.textContent; inp.value = '1004.5'; dcUpdateVariance(); R.vMatch = vr.textContent; R.phMatch = nt.placeholder;
    inp.value = '1000'; dcUpdateVariance(); R.vShort = vr.textContent; R.phShort = nt.placeholder;
    inp.value = '1010'; dcUpdateVariance(); R.vOver = vr.textContent; inp.value = ''; dcUpdateVariance(); R.phReset = nt.placeholder;
    close(); R.closed = !document.getElementById('daily-close-modal');

    // ⑤ الحفظ: فاعل = أدمن باسمه، ضغطتين = POST واحد
    renderDailyCloseModal(); document.getElementById('dc-counted').value = '1000';
    try { sessionStorage.setItem('gmt_admin_mode', '1'); sessionStorage.setItem('gmt_admin_name', 'سامر'); } catch (_) {}
    window.__printed = 0; await Promise.all([saveDailyClose(), saveDailyClose()]);
    R.posts1 = window.__posts.length; R.p = window.__posts[0]; R.audit = window.__audit.slice(); R.printed1 = window.__printed;
    // فاعل = «جهاز فرع X»
    try { sessionStorage.removeItem('gmt_admin_mode'); sessionStorage.removeItem('gmt_admin_name'); } catch (_) {}
    window.currentUser = null; renderDailyCloseModal(); document.getElementById('dc-counted').value = '1004.5'; await saveDailyClose(); R.p2 = window.__posts[1];
    // ⑤ 409 بلا سجلّ ⇒ فشل صريح وبلا طباعة
    window.__mode = { post409: true, existing: [] }; window.__toasts.length = 0; window.__printed = 0; renderDailyCloseModal(); document.getElementById('dc-counted').value = '900'; await saveDailyClose();
    R.c409 = { printed: window.__printed, err: window.__toasts.some(t => t[1] === 'err' && /409|لم يُحفظ/.test(t[0])), ok: window.__toasts.some(t => /تم حفظ/.test(t[0])), modal: !!document.getElementById('daily-close-modal') }; close();
    // ⑤ 409 والسجلّ موجود بنفس المعدود ⇒ نجاح حقيقي
    window.__mode = { post409: true, existing: [{ counted_cash: 900 }] }; window.__toasts.length = 0; window.__printed = 0; renderDailyCloseModal(); document.getElementById('dc-counted').value = '900'; await saveDailyClose();
    R.c409ok = { printed: window.__printed, ok: window.__toasts.some(t => /تم حفظ/.test(t[0])) };
    window.showToast = realToast; return R; });

  const n = r.open.nums || {};
  ok(r.open.shown && Math.abs(r.open.expected - 120) < 0.01 && Math.abs(n.exp - 120) < 0.01 && Math.abs(n.col - 30) < 0.01, '④ openDailyClose: المتوقّع من GMTCash = 120 (١٠٠ + تحصيل ٣٠ − مصروف ١٠) ومعروض مع صفّ التحصيلات: ' + JSON.stringify(n));
  ok(!r.invFail.shown && /الفواتير/.test(r.invFail.toast), '④ فشل جلب الفواتير ⇒ لا نافذة + رسالة: ' + r.invFail.toast);
  ok(r.secFail.shown && r.secFail.warn, '④ فشل العمولات/المصاريف ⇒ تفتح مع تحذير صريح');
  ok(!r.noCash.shown && /GMTCash/.test(r.noCash.toast), '④ GMTCash غائب ⇒ لا نافذة: ' + r.noCash.toast);
  ok(r.modal.attr && r.modal.role === 'dialog' && r.modal.closeFn === 'function' && r.closed, '① النافذة data-gmt-modal + _gmtClose بيسكّرها');
  ok(r.modal.xTitle, '① زرّ × إله title (P10)'); ok(r.modal.fits && !r.modal.hscroll, '① بلا تمرير أفقي بـ390');
  ok(r.modal.hasHdrDate, '① تاريخ الترويسة = تاريخ الخادم (P22): ' + r.hdrDate);
  ok(r.sum.rec === 1000 && r.sum.col === 50 && r.sum.tr === 200 && r.sum.ex === 30 && Math.abs(r.sum.rec + r.sum.col - r.sum.tr - r.sum.ex - r.sum.exp) < 0.01, '② المطابقة بتجمع: ' + JSON.stringify(r.sum));
  ok(r.ext, '② «مقبوض خارج الدرج» مشروح (20.00)'); ok(r.neg, '② الرصيد الحسابي السالب بيطلع تحذير');
  ok(/أدخل/.test(r.v0) && /مطابق/.test(r.vMatch) && /عجز 4\.50/.test(r.vShort) && /زيادة 5\.50/.test(r.vOver), '③ الفرق: ' + [r.v0, r.vMatch, r.vShort, r.vOver].join(' | '));
  ok(/فسّر/.test(r.phShort) && !/فسّر/.test(r.phMatch) && !/فسّر/.test(r.phReset), '③ الملاحظة بتطلب التفسير عند الفرق بس');
  ok(r.posts1 === 1 && r.printed1 === 1, '⑤ ضغطتين = POST واحد + طباعة وحدة (P17): ' + r.posts1 + '/' + r.printed1);
  ok(r.p && /^\d{4}-\d{2}-\d{2}$/.test(r.p.close_date) && r.p.variance === -4.5 && r.p.counted_cash === 1000 && !('collected' in r.p), '⑤ الحمولة: close_date ISO · variance · بلا أعمدة غير موجودة بالجدول');
  ok(r.audit.length === 1 && r.audit[0].action === 'daily_close' && /عجز|الفرق/.test(r.audit[0].reason), '⑤ GMTAudit.log(daily_close) مرّة وحدة');
  ok(r.p && r.p.closed_by === 'الأدمن سامر', '⑤ P21 الأدمن باسمه: ' + (r.p && r.p.closed_by));
  ok(r.p2 && r.p2.closed_by === 'جهاز فرع فرع حلب', '⑤ P21 بلا أدمن/موظّف ⇒ «جهاز فرع X»: ' + (r.p2 && r.p2.closed_by));
  ok(r.c409.err && !r.c409.ok && r.c409.printed === 0 && r.c409.modal, '⑤ 409 بلا سجلّ ⇒ فشل صريح، بلا «تم الحفظ» وبلا طباعة، والنافذة بتضلّ');
  ok(r.c409ok.ok && r.c409ok.printed === 1, '⑤ 409 والسجلّ موجود بنفس المعدود ⇒ نجاح حقيقي');
  const bad = errs.filter(e => !/favicon|404|400|406|503|تعارض \(409\)/.test(e));
  ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
