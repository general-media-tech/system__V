// (المالك seq A1212) «كلّ فاتورة ممكن ربطها بأوردر وكلّ أوردر مربوط بفاتورة شو ما كان (عدا الاستيراد) · نافذة الربط بتصنّفهم · لمّا بربط لحاله بيتعبّى الأوردر (الاسم والرقم والمبلغ)»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [O1, O2] = await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون موجود', phone: '', price: 0, product: 'كاميرا', qty: 1, branch: 'حلب', status: 'pending', address: 'دمشق' },
    { name: '', phone: '', price: 0, product: '', qty: 1, branch: 'حلب', status: 'pending', address: 'حمص' }]);
  await H.call('/rest/v1/import_log', [{ id: 9601, inv_number: 'PO-T-9601', inv_type: 'instant', status: 'arrived', supplier: 'شركة مدى', supplier_phone: '0944000111', total_amount: 59.89, inv_date: '2026-11-20', items_snapshot: [] }]);
  const [S] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-5001', customer_name: 'أحمد', customer_phone: '0933111222', total: 250, branch_key: 'haleb', branch_name: 'حلب' }]);
  const [Dt] = await H.call('/rest/v1/gmt_manual_debts', [{ direction: 'owed_to_me', person_name: 'بلال بكور', phone: '0955000999', amount: 129, settled: false }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  // ① القائمة ⋮ فيها «ربط بمستند» والنافذة مصنّفة
  const it = await pg.evaluate(id => cardMoreItems(orders.find(o => o.id == id)).map(x => x.t).join(' | '), O1.id);
  ok(/ربط بمستند \(فاتورة مبيع · نقل · شراء · دين\)/.test(it), '① ⋮ فيه «🔗 ربط بمستند (فاتورة مبيع · نقل · شراء · دين)»');
  await pg.evaluate(id => openLinkDoc(id, 'purchase'), O1.id); await pg.waitForTimeout(800);
  const tabs = await pg.evaluate(() => [...document.querySelectorAll('#doc-link-ov [data-k]')].map(b => b.textContent.trim()));
  ok(tabs.join(',') === 'مبيع,نقل,شراء فوري,دين' && await pg.evaluate(() => !!document.querySelector('#doc-link-ov[data-gmt-modal]')), '① النافذة مصنّفة: مبيع · نقل · شراء فوري · دين (بزرّ رجوع)');
  // ② شراء فوري ⇐ الرابط + تعبئة الفاضي بس (الاسم الموجود ما انمسح)
  await pg.click('#doc-link-ov [data-i="0"]'); await pg.waitForTimeout(1000);
  let D = await dump(); let o1 = D.gmt_orders.find(o => o.id === O1.id);
  ok(o1.doc_type === 'purchase' && o1.doc_ref === 'PO-T-9601' && o1.phone === '0944000111' && Number(o1.price) === 59.89 && o1.name === 'زبون موجود', '② ربط بشراء فوري ⇐ تعبّى الرقم والمبلغ — والاسم المكتوب ما انمسح: ' + JSON.stringify({ t: o1.doc_type, p: o1.phone, pr: o1.price, n: o1.name }));
  // ③ مبيع ⇐ نفس ربط نقطة البيع (invoice_id · قفل) + تعبئة كاملة لأوردر فاضي
  await pg.evaluate(id => openLinkDoc(id, 'sale'), O2.id); await pg.waitForTimeout(800);
  await pg.click('#doc-link-ov [data-i="0"]'); await pg.waitForTimeout(1000);
  D = await dump(); const o2 = D.gmt_orders.find(o => o.id === O2.id);
  ok(String(o2.invoice_id) === String(S.id) && o2.invoice_number === 'S-5001' && o2.is_locked === true && o2.name === 'أحمد' && o2.phone === '0933111222' && Number(o2.price) === 250, '③ ربط بفاتورة مبيع ⇐ invoice_id + قفل + الاسم والرقم والمبلغ من الفاتورة');
  // ④ نفس الفاتورة لأوردر تاني ⇐ ممنوع
  await pg.evaluate(id => openLinkDoc(id, 'sale'), O1.id); await pg.waitForTimeout(800);
  await pg.click('#doc-link-ov [data-i="0"]'); await pg.waitForTimeout(800);
  D = await dump(); o1 = D.gmt_orders.find(o => o.id === O1.id);
  ok(!o1.invoice_id, '④ فاتورة المبيع مربوطة بأوردر تاني ⇐ ما بتنربط مرّتين');
  // ⑤ من المستند ⇐ أوردر جديد معبّى (?fromdoc=debt:ID)
  await pg.goto('http://127.0.0.1:' + (process.env.BASE_PORT || 8765) + '/orders.html?fromdoc=debt:' + Dt.id); await pg.waitForTimeout(5000);
  const f = await pg.evaluate(() => ({ open: !document.getElementById('addModal').classList.contains('hidden'), n: document.getElementById('in-name').value, p: document.getElementById('in-phone').value, pr: document.getElementById('in-price').value, pend: window.__pendingDoc }));
  ok(f.open && f.n === 'بلال بكور' && f.p === '0955000999' && f.pr === '129' && f.pend && f.pend.fields.doc_type === 'debt', '⑤ «📦 أوردر من الدين» ⇐ نموذج أوردر جديد معبّى (الاسم · الرقم · المبلغ) والرابط معلّق للحفظ: ' + JSON.stringify(f));
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
