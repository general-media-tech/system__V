// (POS-F06 · seq A1160/A1348) «نقطة البيع كمان + سجلّ كامل»: كلّ فاتورة بيع ⇐ سطر بسجلّ العمليات (مين · فرع · جهاز · المبلغ)
// + «عمود الجهاز» بكلّ سطر بالسجلّ (GMTAudit) + الوقت من ساعة الخادم · وفحص ثابت إنّ البيع/المرتجع/الجرد/الأوفلاين كلّهم بيسجّلوا.
const H = require('./h.js');
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const view = pg => pg.evaluate(() => (document.querySelector('.view.active') || {}).id || '');
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'كاميرا سجلّ', barcode: 'AUD1', price: 300, wholesale_price: 250, net_cost: 200, daraa: 5 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT + ';try{localStorage.setItem("gmt_device_fp","FP-TEST-123")}catch(_){};', w: 390, mobile: true, wait: 7000 });
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(300);
  await pg.evaluate(i => toggleProd(i), P.id); await pg.waitForTimeout(150);
  await pg.evaluate(() => { goTo('v-cart'); renderCart(); }); await pg.waitForTimeout(300);
  await pg.evaluate(() => { goTo('v-checkout'); renderCheckout(); }); await pg.waitForTimeout(300);
  await pg.fill('#custName', ''); await pg.type('#custName', 'زبون السجلّ', { delay: 10 });
  await pg.evaluate(() => { if (validateCheckout()) { goTo('v-print'); renderPrint(); } }); await pg.waitForTimeout(300);
  await pg.click('#btn-save-invoice');
  for (let i = 0; i < 40 && (await view(pg)) !== 'v-success'; i++) await pg.waitForTimeout(250);
  ok((await view(pg)) === 'v-success', 'البيع انحفظ');
  await pg.waitForTimeout(800);
  const D = await dump();
  const inv = (D.invoices || []).find(i => i.customer_name === 'زبون السجلّ');
  const a = (D.gmt_audit || []).filter(x => x.action === 'pos_invoice');
  const row = a.find(x => inv && String(x.entity_id) === String(inv.id));
  ok(!!row, 'الفاتورة إلها سطر «pos_invoice» بالسجلّ: ' + (row && row.entity_name));
  const meta = row && (typeof row.meta === 'string' ? JSON.parse(row.meta) : row.meta) || {};
  ok(meta.device === 'FP-TEST-123' && !!meta.device_kind, 'عمود الجهاز: ' + JSON.stringify({ d: meta.device, k: meta.device_kind }));
  ok(row && row.actor === 'سامر' && /300/.test(String(row.new_value)) && /قطعة/.test(row.reason || ''), 'مين باع + المبلغ + عدد القطع: ' + (row && row.actor + ' · ' + row.reason));
  ok(row && row.sovereign === false, 'سطر عادي مو «سيادي»');
  /* فحص ثابت: كلّ مسار بيكتب فاتورة/مرتجع/جرد بنقطة البيع ⇐ بيسجّل */
  const src = fs.readFileSync(path.join(__dirname, '../../pos.html'), 'utf8');
  const need = { pos_invoice: 2, pos_refund: 1, pos_count_submit: 1, pos_rebuild: 1 };
  const got = Object.fromEntries(Object.keys(need).map(k => [k, (src.match(new RegExp("action: '" + k + "'", 'g')) || []).length]));
  ok(Object.keys(need).every(k => got[k] >= need[k]), 'البيع (مباشر + أوفلاين) · المرتجع · الجرد · التسوية كلّهم بيسجّلوا: ' + JSON.stringify(got));
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
