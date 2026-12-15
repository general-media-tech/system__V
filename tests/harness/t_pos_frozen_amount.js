// (ORD-F31 · B1931) «🧊 مجمَّد»: فواتير «آجل (شحن)» غير المقبوضة تظهر بإحصائيات الفرع كمجمَّد (عرض بس) · النقدي ما بيدخل فيها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 6000 });
  const r = await pg.evaluate(async () => {
    const sleep = ms => new Promise(x => setTimeout(x, ms));
    if (!branch || !branch.key) branch = { key: 'daraa', name: 'درعا' };
    const mkInv = (a) => a;
    window.__inv = [{ total: 945, paid_amount: 0, paid_external: 0, sale_type: 'آجل (شحن)', customer_name: 'ز' }, { total: 100, paid_amount: 100, sale_type: 'نقدي', customer_name: 'ز' }, { total: 50, paid_amount: 20, paid_external: 0, sale_type: 'آجل (شحن)', customer_name: 'ز' }, { total: -160, paid_amount: -160, sale_type: 'مرتجع', customer_name: 'ز' }];
    const of = window.fetch;
    window.fetch = async (u, o) => { u = String(u); const json = a => ({ ok: true, status: 200, json: async () => a, text: async () => JSON.stringify(a) });
      if (/\/invoices\?/.test(u)) return json(window.__inv);
      return of(u, o); };
    await loadBranchStats(); await sleep(500);
    const e = document.getElementById('bs-frozen');
    const out = { shown: !!e && e.style.display !== 'none', txt: e ? e.textContent : '' };
    window.__inv = [{ total: 100, paid_amount: 100, sale_type: 'نقدي', customer_name: 'ز' }];
    await loadBranchStats(); await sleep(400);
    out.hiddenWhenNone = e.style.display === 'none';
    return out;
  });
  ok(r.shown && /975\.00/.test(r.txt) && /2 بانتظار/.test(r.txt), 'مجمَّد = 945 + 30 = 975 بعدد 2: ' + r.txt);
  ok(r.hiddenWhenNone, 'بلا آجل غير مقبوض ⇐ السطر مخفي');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
