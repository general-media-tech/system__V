// (ORD-F31 · B1939) بطاقة «🧊 مجمَّد» بنظرة إدارة النقاط: فواتير آجل (شحن) غير المقبوضة · تغيب إذا ما في
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 7000, mobile: false });
  const r = await pg.evaluate(async () => {
    const sleep = ms => new Promise(x => setTimeout(x, ms));
    const bk = (window.branches && branches[0] && (branches[0].key || branches[0].key_name)) || 'daraa';
    const base = { branch_key: bk, created_at: new Date().toISOString(), customer_name: 'ز' };
    window.allInvoices = [Object.assign({}, base, { id: 'a1', total: 945, paid_amount: 0, sale_type: 'آجل (شحن)' }), Object.assign({}, base, { id: 'a2', total: 100, paid_amount: 100, sale_type: 'نقدي' })];
    try { if (typeof renderOverview === 'function') renderOverview(); } catch (e) { return { err: String(e) }; }
    await sleep(300);
    const gr = () => [...document.querySelectorAll('.overview-grid')].map(e => e.innerHTML).join(''); const html = gr(); const m = /مجمَّد/.test(html) && /بانتظار الاستلام/.test(html), v = /945\.00\$/.test(html);
    window.allInvoices = [Object.assign({}, base, { id: 'a2', total: 100, paid_amount: 100, sale_type: 'نقدي' })];
    renderOverview(); await sleep(300);
    return { shown: m && v, hiddenWhenNone: !document.getElementById('ov-frozen') };
  });
  ok(!r.err, 'renderOverview بلا خطأ ' + (r.err || ''));
  ok(r.shown, 'البطاقة ظاهرة بـ945$');
  ok(r.hiddenWhenNone, 'بلا آجل غير مقبوض ⇒ ما في بطاقة');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
