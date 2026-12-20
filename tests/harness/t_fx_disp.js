// (ACC-D14 · seq 2056–2058) عملة العرض لكلّ مستخدم: الأوردرات $ أو ل.س (عرض بس — الحساب بالدولار) · غير المحصّل بالليرة بسعر اليوم (للإدارة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00+00:00' });
  await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون العرض', phone: '0933900001', status: 'pending', price: 92, serial_code: 'FXD-1', created_at: '2026-12-20T08:00:00Z' },
    { name: 'زبون مكتمل', phone: '0933900002', status: 'completed', price: 50, serial_code: 'FXD-2', created_at: '2026-12-19T08:00:00Z' }]);
  const A = 'try{if(!sessionStorage.__fxd){sessionStorage.__fxd=1;localStorage.removeItem("gmt_fx_rate_v1");localStorage.removeItem("gmt_disp_cur");Object.keys(localStorage).filter(k=>/^gmt_disp_cur/.test(k)).forEach(k=>localStorage.removeItem(k))}}catch(e){};';
  const a = await H.open('orders.html', { init: H.ADMIN_INIT + A, w: 1366, h: 900, mobile: false, wait: 6000 });
  const pg = a.pg;
  await pg.waitForFunction(() => /\$92/.test(document.body.innerText) && document.querySelector('[data-fx-disp="syp"]'), null, { timeout: 8000 }).catch(() => {});
  const u = await pg.evaluate(() => ({ card: !!/\$92/.test(document.body.innerText), unc: (document.getElementById('fx-uncollected') || {}).textContent || '' }));
  ok(u.card && /\$92/.test(u.unc) && /12,880 ل\.س/.test(u.unc), 'بالدولار: الكرت $92 · «غير محصّل (1): $92 ≈ 12,880 ل.س» (المكتمل ما انحسب): ' + JSON.stringify(u));
  await pg.evaluate(() => document.querySelector('[data-fx-disp="syp"]').click());
  await pg.waitForFunction(() => /12,880 ل\.س/.test((document.querySelector('[data-amt-card]') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  const s = await pg.evaluate(() => ({ card: (document.querySelector('[data-amt-card]') || {}).textContent || '', pref: GMTFx.disp() }));
  ok(/12,880 ل\.س/.test(s.card) && s.pref === 'syp', 'كبسة «ل.س» ⇒ الكرت 12,880 ل.س (92×140 بلا تدوير): ' + JSON.stringify(s));
  const db = await (await fetch(H.M + '/rest/v1/gmt_orders?select=price&serial_code=eq.FXD-1')).json();
  ok(db[0] && Number(db[0].price) === 92, 'العرض بس — المبلغ المخزّن ضلّ $92');
  /* إعادة تحميل الصفحة: الاختيار محفوظ لنفس المستخدم */
  await pg.reload(); await pg.waitForTimeout(5000);
  await pg.waitForFunction(() => /ل\.س/.test((document.querySelector('[data-amt-card]') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => /12,880 ل\.س/.test((document.querySelector('[data-amt-card]') || {}).textContent || '')), 'إعادة فتح الصفحة ⇒ ضلّ العرض بالليرة');
  await a.browser.close();
  /* الجرد: سعر المنتج بالليرة = مجبور حسب وحدته (4.99$ ⇐ 700 ل.س) */
  await H.call('/rest/v1/products', [{ name: 'منتج عرض الليرة', barcode: 'FXDISP1', price: 4.99, cost_price: 2, daraa: 3 }]);
  const iv = await H.open('inventory.html', { init: H.ADMIN_INIT + 'try{localStorage.setItem("gmt_disp_cur","syp")}catch(e){};', w: 1366, h: 900, mobile: false, wait: 7000 });
  await iv.pg.waitForFunction(() => /(^|\n|\s)700 ل\.س/.test(document.body.innerText), null, { timeout: 9000 }).catch(() => {});
  ok(await iv.pg.evaluate(() => /(^|\n|\s)700 ل\.س/.test(document.body.innerText) && !/\$4\.99/.test(document.body.innerText)), 'الجرد بالليرة: 4.99$ ⇐ «700 ل.س» (مجبور لأقرب 50)');
  await iv.browser.close();
  const st = await H.open('orders.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  ok(await st.pg.evaluate(() => { const e = document.getElementById('fx-uncollected'); return !e || e.classList.contains('hidden'); }), 'الموظّف: ما بيشوف مجموع غير المحصّل');
  await st.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
