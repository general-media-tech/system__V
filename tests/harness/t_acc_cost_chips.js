// (ACC #١ · seq A1226 «كتبت تكاليف … منين بسجّل إنّه دفعتها أو لا؟») جنب كلّ خانة تكلفة: ⏳ غير مدفوع · 📦 عند الاستلام · ✅ مدفوع ⇐ بتنحفظ بـcost_status + الدفتر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/import_log', [{ inv_number: 'CN-T-77', inv_type: 'china', status: 'transit', supplier: 'مورّد', currency: 'USD', total_amount: 500, cost_shipping: 80, cost_customs: 20, cash_payment: 0, costs_paid: false, items_snapshot: [] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { w: 390, h: 844, mobile: true, wait: 6000, init: H.ADMIN_INIT + ' window.GMT_BOX={cash:100000};' });
  // ① نموذج جديد: الخانة الفاضية بلا أزرار · لمّا تنكتب ⇐ ٣ أزرار والافتراضي «غير مدفوع»
  await pg.evaluate(() => openAddModal()); await pg.waitForTimeout(400);
  const e0 = await pg.evaluate(() => document.querySelectorAll('[data-cst-row="cost_shipping"] [data-cst-set]').length);
  await pg.fill('#cost-shipping', '50'); await pg.waitForTimeout(200);
  const e1 = await pg.evaluate(() => [...document.querySelectorAll('[data-cst-row="cost_shipping"] [data-cst-set]')].map(b => b.textContent + (b.className.includes('text-white') ? '*' : '')));
  ok(e0 === 0 && e1.length === 3 && /غير مدفوع\*/.test(e1[0]), 'جنب «شحن إلى سوريا»: ⏳ · 📦 · ✅ بعد ما ينكتب الرقم (الافتراضي غير مدفوع): ' + e1.join(' | '));
  await pg.click('[data-cst-set="cost_shipping:paid"]');
  ok(await pg.evaluate(() => window.__formCst.cost_shipping === 'paid'), 'الضغط على ✅ ⇐ مختار «مدفوع»');
  await pg.evaluate(() => closeAddModal && closeAddModal());
  // ② فتح فاتورة محفوظة للتعديل ⇐ الحالات من القاعدة · اختيار ✅ للشحن و📦 للجمارك ⇐ بعد الحفظ بتنحفظ
  await pg.evaluate(async id => { if (!ships.find(x => String(x.id) === String(id))) ships.unshift((await sb('GET', '/rest/v1/import_log?id=eq.' + id))[0]); openEdit(id); }, P.id); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => window.__formCst.cost_shipping === 'unpaid' && window.__formCst.cost_customs === 'unpaid'), 'فاتورة محفوظة بلا دفع ⇐ الخانتين «غير مدفوع»');
  await pg.click('[data-cst-set="cost_shipping:paid"]'); await pg.click('[data-cst-set="cost_customs:on_receipt"]');
  await pg.evaluate(async id => applyFormCst(ships.find(x => String(x.id) === String(id))), P.id); await pg.waitForTimeout(800);
  const d = await H.call('/__dump', undefined, 'GET'), row = d.import_log.find(x => x.id === P.id);
  const cs = typeof row.cost_status === 'string' ? JSON.parse(row.cost_status) : row.cost_status;
  ok(cs && cs.cost_shipping.state === 'paid' && cs.cost_customs.state === 'on_receipt' && row.costs_paid === false, 'انحفظ: الشحن ✅ مدفوع · الجمارك 📦 عند الاستلام: ' + JSON.stringify(cs));
  const led = (d.gmt_expenses || []).filter(e => /\[PO:/.test(e.note || e.title || '') && !e.voided);
  ok(led.some(e => Math.abs(Number(e.amount) - 80) < 0.01), 'الدفتر: قيد 80$ للشحن المدفوع ' + JSON.stringify(led.map(e => e.amount)));
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
