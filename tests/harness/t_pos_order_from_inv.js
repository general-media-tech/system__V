// (ACC-D07 · seq A1212) «📦 أوردر شحن من هالفاتورة» بنقطة البيع: أوردر معبّى · إلها أوردر ⇒ بيفتحه · مرتجع ⇒ بلا زرّ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const inv = (n, o) => Object.assign({ inv_number: n, customer_name: 'زبون تجربة', customer_phone: '0900000001', total: 250, branch_key: 'daraa', branch_name: 'درعا', payment_status: 'paid', sale_type: 'نقدي', created_at: new Date().toISOString() }, o);
  const [A, B, R] = await H.call('/rest/v1/invoices', [inv('S-7001'), inv('S-7002'), inv('S-7003', { total: -20, is_refund: true, sale_type: 'مرتجع' })]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'أوردر موجود', product: 'x', qty: 1, branch: 'درعا', status: 'pending', invoice_id: B.id, serial_code: 'ORD-77', is_deleted: false }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6500 });
  try {
    const btn = '#idm-actions [data-order-from]';
    await pg.evaluate(() => openInvoiceHistory()); await pg.waitForFunction(() => typeof allHistoryInvoices !== 'undefined' && allHistoryInvoices.length >= 3, null, { timeout: 15000 });
    await pg.evaluate(id => openInvDetailModal(id), R.id); await pg.waitForTimeout(600); ok(await pg.locator(btn).count() === 0, 'مرتجع ⇒ بلا زرّ');
    await pg.evaluate(id => openInvDetailModal(id), B.id); await pg.waitForSelector(btn); await pg.click(btn); await pg.waitForSelector('.gmtask-ov');
    ok(/ORD-77/.test(await pg.evaluate(() => document.querySelector('.gmtask-ov').innerText)) && /pos\.html/.test(pg.url()), 'إلها أوردر ⇒ بيقلّك رقمه وما بيعمل واحد تاني');
    await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov button')].find(b => /رجوع/.test(b.textContent)).click()); await pg.waitForTimeout(400);
    ok(await pg.evaluate(s => !document.querySelector(s).disabled, btn), '«رجوع» ⇒ الزرّ بيرجع يشتغل');
    await pg.evaluate(id => openInvDetailModal(id), A.id); await pg.waitForSelector(btn); await pg.waitForTimeout(500);
    ok(await pg.evaluate(() => { const m = document.getElementById('idm-actions'); return m.scrollWidth - m.clientWidth <= 1 && document.documentElement.scrollWidth - innerWidth <= 0; }), 'بلا شي طالع برّا الشاشة');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    await pg.click(btn); await pg.waitForURL(/orders\.html/, { timeout: 10000 }); await pg.waitForFunction(() => window.__pendingDoc && document.getElementById('in-name').value, null, { timeout: 20000 });
    const f = await pg.evaluate(() => ({ n: document.getElementById('in-name').value, pr: document.getElementById('in-price').value, l: window.__pendingDoc.fields }));
    ok(f.n === 'زبون تجربة' && Number(f.pr) === 250 && String(f.l.invoice_id) === String(A.id), 'أوردر معبّى ومربوط بالفاتورة: ' + JSON.stringify(f));
    const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
