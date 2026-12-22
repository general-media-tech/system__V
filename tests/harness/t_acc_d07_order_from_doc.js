// (ACC-D07 · seq A1212) «📦 أوردر شحن من هالفاتورة» بصفحة الإدارة: مبيع ونقل ⇐ نموذج أوردر معبّى · إلها أوردر ⇐ بيفتحه بدل واحد تاني
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const inv = (n, o) => Object.assign({ inv_number: n, customer_name: 'زبون تجربة', customer_phone: '0900000001', total: 250, branch_key: 'haleb', branch_name: 'حلب', payment_status: 'paid', created_at: new Date().toISOString() }, o);
  const [A, B, R] = await H.call('/rest/v1/invoices', [inv('S-7001'), inv('S-7002'), inv('S-7003', { total: -20, is_refund: true })]);
  const [T, X] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-7001', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'homs', to_branch_name: 'حمص', status: 'pending', created_at: new Date().toISOString() },
    { transfer_number: 'TRF-7002', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'homs', to_branch_name: 'حمص', status: 'cancelled', created_at: new Date().toISOString() }]);
  const [O] = await H.call('/rest/v1/gmt_orders', [{ name: 'أوردر موجود', product: 'x', qty: 1, branch: 'حلب', status: 'pending', invoice_id: B.id, invoice_number: 'S-7002', serial_code: 'ORD-77', is_deleted: false }]);
  for (const W of [390, 1366]) {
    const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: W, h: 844, mobile: W < 500, wait: 5000 });
    const btn = '#modal [data-order-from]', n = () => pg.locator(btn).count();
    await pg.evaluate(id => openInvoiceDetail(id), R.id); await pg.waitForTimeout(700); ok(await n() === 0, W + ': فاتورة مرتجع ⇒ بلا زرّ');
    await pg.evaluate(async id => { if (!allStockTransfersAdmin.length) await loadStockTransfersAdmin(); await openStockTransferDetailAdmin(id); }, X.id); await pg.waitForTimeout(500); ok(await n() === 0, W + ': نقل ملغى ⇒ بلا زرّ');
    await pg.evaluate(id => openInvoiceDetail(id), B.id); await pg.waitForSelector(btn); await pg.click(btn); await pg.waitForSelector('.gmtask-ov'); 
    ok(/ORD-77/.test(await pg.evaluate(() => document.querySelector('.gmtask-ov').innerText)) && /admin_pos/.test(pg.url()), W + ': إلها أوردر ⇒ بيقلّك ومابيعمل واحد تاني');
    await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov button')].find(b => /رجوع/.test(b.textContent)).click()); await pg.waitForTimeout(400);
    ok(await pg.evaluate(s => !document.querySelector(s).disabled, btn), W + ': «رجوع» ⇒ الزرّ بيرجع يشتغل');
    await pg.evaluate(id => openInvoiceDetail(id), A.id); await pg.waitForSelector(btn);
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, W + ': بلا تمرير أفقي');
    if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/d07_' + W + '.png' });
    await pg.click(btn); await pg.waitForURL(/orders\.html/, { timeout: 8000 }); await pg.waitForFunction(() => window.__pendingDoc && document.getElementById('in-name').value, null, { timeout: 20000 });
    const f = await pg.evaluate(() => ({ n: document.getElementById('in-name').value, pr: document.getElementById('in-price').value, l: window.__pendingDoc.fields }));
    ok(f.n === 'زبون تجربة' && Number(f.pr) === 250 && String(f.l.invoice_id) === String(A.id), W + ': مبيع ⇒ أوردر معبّى ومربوط: ' + JSON.stringify(f));
    if (W === 390) {
      await pg.goto(pg.url().replace(/orders\.html.*/, 'admin_pos.html')); await pg.waitForTimeout(5000);
      await pg.evaluate(async id => { if (!allStockTransfersAdmin.length) await loadStockTransfersAdmin(); await openStockTransferDetailAdmin(id); }, T.id); await pg.waitForSelector(btn); await pg.click(btn);
      await pg.waitForURL(/orders\.html/, { timeout: 8000 }); await pg.waitForFunction(() => window.__pendingDoc, null, { timeout: 20000 });
      ok(await pg.evaluate(() => window.__pendingDoc.fields.transfer_invoice_no) === 'TRF-7001', '390: نقل ⇒ أوردر مربوط بـTRF-7001');
    }
    const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, W + ': بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
