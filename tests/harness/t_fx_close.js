// (ACC-D14 · seq 2077) «الصندوق كلّه بالليرة ثمّ التقفيل بيتحوّل دولار»: عدّ الليرة + الدولار ⇒ المعدود بالدولار بسعر الإدارة · الليرة المتوقّعة من مبيعات اليوم · الحمولة بتحفظ الليرة والسعر · الطباعة بلا سعر صرف
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('pos.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 6000 });
  const r = await pg.evaluate(async () => {
    const sleep = ms => new Promise(x => setTimeout(x, ms));
    window.__posts = []; window.__html = '';
    window.GMTReceiptPrint = { open(o) { window.__html += o.make(80); } };   /* (PRT-F56) الطباعة صارت بمعاينة */
    window.open = () => ({ document: { write(h) { window.__html += h; }, close() {} }, focus() {}, print() {} });
    window.showToast = () => {};
    if (!branch || !branch.key) branch = { key: 'alp', name: 'فرع حلب' };
    window.GMTFx.rate = () => 140;
    const now = new Date().toISOString();
    window.fetch = async (u, o) => { u = String(u); const json = a => ({ ok: true, status: 200, json: async () => a, text: async () => '' });
      if (/gmt_daily_closes/.test(u) && o && o.method === 'POST') { window.__posts.push(JSON.parse(o.body)); return json([]); }
      if (/\/invoices\?/.test(u)) return json([
        { total: 100, paid_amount: 100, customer_name: 'ز١', sale_type: 'نقدي', currency: 'syp', syp_total: 14000, created_at: now },
        { total: 50, paid_amount: 50, customer_name: 'ز٢', sale_type: 'نقدي', currency: 'usd', created_at: now },
        { total: -10, paid_amount: -10, customer_name: 'ز١', sale_type: 'مرتجع', currency: 'syp', syp_total: -1400, created_at: now },
        { total: 20, paid_amount: 0, customer_name: 'ز٣', sale_type: 'آجل', currency: 'syp', syp_total: 2800, created_at: now }]);
      if (/gmt_expenses/.test(u)) return json([{ amount: 700, currency: 'syp', exchange_rate: 140, is_general: false, created_at: now, note: 'ضيافة' }]);
      return json([]); };
    await openDailyClose(); await sleep(200);
    const m = document.getElementById('daily-close-modal');
    const R = { exp: (m.querySelector('[data-dc-syp-exp]') || {}).textContent };
    const sy = document.getElementById('dc-count-syp'), us = document.getElementById('dc-count-usd');
    sy.value = '11900'; sy.dispatchEvent(new Event('input')); us.value = '50'; us.dispatchEvent(new Event('input'));
    R.counted = document.getElementById('dc-counted').value;
    R.lab = (m.querySelector('[data-dc-syp-usd]') || {}).textContent;
    /* (PRT-F56) الورقة بتمرّ على معاينة الحراري (_thermalShow) مو window.open ⇒ منقرا نفس الورقة على المقاسين */
    { const f = _thermalShow; _thermalShow = window._thermalShow = function (make) { window.__html = make(80) + make(58); return f.apply(this, arguments); }; }
    await saveDailyClose(); await sleep(400);
    R.post = window.__posts[0] || null; R.html = window.__html;
    return R; });
  ok(r.exp === '11,900 S.P', 'الليرة المتوقّعة = 14,000 − 1,400 مرتجع − 700 مصروف (الآجل ما بيدخل): ' + r.exp);
  ok(r.counted === '135.00', 'المعدود بالدولار = 50$ + 11,900/140 = 135.00: ' + r.counted);
  ok(/≈ 85\.00 \$/.test(r.lab || ''), 'الليرة المعدودة ≈ 85.00 $: ' + r.lab);
  const p = r.post || {};
  ok(p.counted_syp === 11900 && p.counted_usd === 50 && p.close_rate === 140 && p.expected_syp === 11900 && p.counted_cash === 135, 'الحمولة: counted_syp/usd + close_rate + expected_syp: ' + JSON.stringify({ a: p.counted_syp, b: p.counted_usd, c: p.close_rate, d: p.expected_syp, e: p.counted_cash }));
  ok(/11,900 S\.P/.test(r.html) && !/سعر الصرف|140/.test((r.html.match(/منها ليرة[^<]*<\/td><td[^>]*>[^<]*/) || [''])[0]), 'الطباعة: «منها ليرة معدودة 11,900 S.P» بلا سعر صرف');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
