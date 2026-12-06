// (POS-D01 · الخطّ٢ م٥ · seq A1390) 🔁 الاستبدال بنقطة البيع = مرتجع + بيع بالفرق
//  ① «🔁 استبدال» ⇐ نفس الإرجاع: فاتورة R-… + المخزون رجع + الشريط برصيد الزبون + اسمه انكتب
//  ② الجديدة أغلى ⇐ «خود من الزبون الفرق» · الفاتورة الجديدة مدفوعة كاملة + ملاحظة الاستبدال ⇐ الصندوق (−رصيد + الجديدة) = الفرق
//  ③ الجديدة أرخص ⇐ «رجّع للزبون الفرق» · ④ الاستبدال بفاتورة آجل ⇐ الرصيد بينحسب مدفوع
//  ⑤ «✕ إلغاء الاستبدال» ⇐ المرتجع بيضل والشريط بيروح · ⑥ ما في استبدال تاني فوق مفتوح · سطور بالسجلّ · ٣٩٠px
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.011;
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
const stock = async id => Number((((await dump()).products || []).find(p => String(p.id) === String(id)) || {}).daraa);
async function waitInv(pg, cust) {
  for (let i = 0; i < 40; i++) { const d = await dump(); const iv = (d.invoices || []).find(x => x.customer_name === cust && !x.original_invoice_id && Number(x.total) > 0 && !/استبدال/.test(x.notes || '') === !waitInv.exch); if (iv && (d.invoice_items || []).some(it => String(it.invoice_id) === String(iv.id))) return iv; await pg.waitForTimeout(250); }
  return null;
}
async function sale(pg, pid, cust, qty) {
  await pg.evaluate(([pid, cust, qty]) => { newInvoice(); for (let k = 0; k < qty; k++) addToCartFromDetail(pid); saleType = 'نقدي'; document.getElementById('custName').value = cust; document.getElementById('custPhone').value = ''; }, [pid, cust, qty]);
  await pg.evaluate(() => saveAndFinish());
  waitInv.exch = false; const iv = await waitInv(pg, cust); await pg.waitForTimeout(600); await closeDialogs(pg); return iv;
}
async function openRefund(pg, invId) {
  await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1500)); });
  await pg.evaluate(id => startRefundFromHistory(id), invId); await pg.waitForTimeout(1500);
}
const barOf = pg => pg.evaluate(() => { const b = document.getElementById('exch-bar'); return b ? { t: b.innerText, credit: (b.querySelector('[data-exch-credit]') || {}).textContent, due: (b.querySelector('[data-exch-due]') || {}).textContent, back: (b.querySelector('[data-exch-back]') || {}).textContent } : null; });
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'عدسة الاستبدال القديمة', barcode: 'EXA1', price: 100, wholesale_price: 80, net_cost: 70, cost_price: 70, daraa: 10 }]);
  const [B] = await H.call('/rest/v1/products', [{ name: 'عدسة الاستبدال الأغلى', barcode: 'EXB1', price: 160, wholesale_price: 130, net_cost: 110, cost_price: 110, daraa: 10 }]);
  const [C] = await H.call('/rest/v1/products', [{ name: 'غطاء الاستبدال الأرخص', barcode: 'EXC1', price: 30, wholesale_price: 20, net_cost: 15, cost_price: 15, daraa: 10 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  await pg.evaluate(() => { try { sessionStorage.removeItem('gmt_pos_exchange'); } catch (_) {} });

  /* ① استبدال: رجّع القديمة */
  let inv = await sale(pg, A.id, 'زبون الاستبدال', 1);
  ok(inv && near(inv.total, 100), 'بيع القديمة 100');
  const sA = await stock(A.id);
  await openRefund(pg, inv.id); await pg.evaluate(() => setRefundType('full')); await pg.waitForTimeout(300);
  const btn = await pg.evaluate(() => { const b = document.getElementById('btn-exchange'); return b && b.offsetParent !== null; });
  ok(btn, '① زرّ «🔁 استبدال» بشاشة المرتجع جنب «تأكيد الإرجاع»');
  await pg.evaluate(() => startExchange()); await pg.waitForTimeout(2600); await closeDialogs(pg);
  let D = await dump(); const rf = (D.invoices || []).filter(i => String(i.original_invoice_id) === String(inv.id));
  ok(rf.length === 1 && near(rf[0].total, -100) && near(rf[0].paid_amount, -100), '① المرتجع انعمل متل العادة: R- بـ−100 (paid −100): ' + JSON.stringify(rf.map(x => [x.total, x.paid_amount])));
  ok(await stock(A.id) === sA + 1, '① القديمة رجعت عالمخزون: ' + sA + ' ⇐ ' + await stock(A.id));
  let bar = await barOf(pg);
  const nm = await pg.evaluate(() => document.getElementById('custName').value);
  ok(bar && bar.credit === '$100.00' && /ضيف البضاعة الجديدة/.test(bar.t) && nm === 'زبون الاستبدال', '① الشريط: رصيد $100 + «ضيف البضاعة» + اسم الزبون انكتب: ' + JSON.stringify(bar) + ' · ' + nm);
  const au1 = (D.gmt_audit || []).find(a => a.action === 'pos_exchange_start');
  ok(!!au1, '① سطر بالسجلّ pos_exchange_start: ' + (au1 && au1.reason));

  /* ⑥ ما في استبدال تاني فوق المفتوح */
  const toasts = []; await pg.exposeFunction('__tq', m => toasts.push(m)).catch(() => {});
  await pg.evaluate(() => { const st = window.showToast; window.showToast = (m, k) => { try { window.__tq(m); } catch (_) {} return st(m, k); }; startExchange(); });
  await pg.waitForTimeout(500);
  ok(toasts.some(m => /في استبدال مفتوح/.test(m)), '⑥ استبدال تاني وفي واحد مفتوح ⇐ مرفوض: ' + toasts.join(' | '));

  /* ② الجديدة أغلى ⇐ خود الفرق */
  await pg.evaluate(id => addToCartFromDetail(id), B.id); await pg.waitForTimeout(1200);
  bar = await barOf(pg);
  ok(bar && bar.due === '$60.00', '② الجديدة 160 − رصيد 100 ⇐ «خود من الزبون $60»: ' + JSON.stringify(bar));
  await pg.evaluate(() => { saleType = 'نقدي'; saveAndFinish(); });
  waitInv.exch = true; let nv = await waitInv(pg, 'زبون الاستبدال'); await pg.waitForTimeout(800);
  const dlg = await pg.evaluate(() => { const o = document.querySelector('.gmtask-ov'); return o ? o.innerText : ''; });
  await closeDialogs(pg);
  ok(nv && near(nv.total, 160) && near(nv.paid_amount, 160) && /🔁 استبدال من #/.test(nv.notes || '') && /قبضنا الفرق \$60\.00/.test(nv.notes || ''), '② الجديدة انحفظت 160 مدفوعة كاملة + ملاحظة الاستبدال: ' + (nv && nv.notes));
  ok(/خود من الزبون: \$60\.00/.test(dlg), '② بعد الحفظ: «خود من الزبون $60»: ' + dlg.replace(/\n/g, ' '));
  ok(near(Number(rf[0].paid_amount) + Number(nv.paid_amount), 60), '② الصندوق: −100 + 160 = 60 (الفرق بس)');
  bar = await barOf(pg);
  D = await dump();
  ok(!bar && (D.gmt_audit || []).some(a => a.action === 'pos_exchange_done'), '② الشريط راح + سطر pos_exchange_done');

  /* ③ الجديدة أرخص ⇐ رجّع الفرق */
  inv = await sale(pg, A.id, 'زبون الأرخص', 1);
  await openRefund(pg, inv.id); await pg.evaluate(() => setRefundType('full')); await pg.waitForTimeout(300);
  await pg.evaluate(() => startExchange()); await pg.waitForTimeout(2600); await closeDialogs(pg);
  await pg.evaluate(id => addToCartFromDetail(id), C.id); await pg.waitForTimeout(1200);
  bar = await barOf(pg);
  ok(bar && bar.back === '$70.00', '③ الجديدة 30 − رصيد 100 ⇐ «رجّع للزبون $70»: ' + JSON.stringify(bar));
  await pg.evaluate(() => { saleType = 'نقدي'; saveAndFinish(); });
  waitInv.exch = true; nv = await waitInv(pg, 'زبون الأرخص'); await pg.waitForTimeout(800); await closeDialogs(pg);
  ok(nv && /رجّعنا للزبون \$70\.00/.test(nv.notes || ''), '③ ملاحظة «رجّعنا للزبون $70»: ' + (nv && nv.notes));

  /* ④ استبدال بفاتورة آجل ⇐ الرصيد مدفوع */
  inv = await sale(pg, A.id, 'زبون الآجل', 1);
  await openRefund(pg, inv.id); await pg.evaluate(() => setRefundType('full')); await pg.waitForTimeout(300);
  await pg.evaluate(() => startExchange()); await pg.waitForTimeout(2600); await closeDialogs(pg);
  await pg.evaluate(id => addToCartFromDetail(id), B.id); await pg.waitForTimeout(600);
  await pg.evaluate(() => { saleType = 'آجل (شحن)'; document.getElementById('custPhone').value = '0999000111'; const p = document.getElementById('partialPaymentAmount'); if (p) p.value = '0'; saveAndFinish(); });
  waitInv.exch = true; nv = await waitInv(pg, 'زبون الآجل'); await pg.waitForTimeout(800); await closeDialogs(pg);
  ok(nv && near(nv.paid_amount, 100) && near(nv.remaining_amount, 60), '④ آجل: الرصيد 100 انحسب مدفوع والباقي دين 60: ' + (nv && [nv.paid_amount, nv.remaining_amount]));

  /* ⑤ إلغاء الاستبدال */
  inv = await sale(pg, A.id, 'زبون الإلغاء', 1);
  await openRefund(pg, inv.id); await pg.evaluate(() => setRefundType('full')); await pg.waitForTimeout(300);
  await pg.evaluate(() => startExchange()); await pg.waitForTimeout(2600); await closeDialogs(pg);
  const ov = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await pg.screenshot({ path: '/tmp/exch_bar_390.png' }).catch(() => {});
  await pg.evaluate(() => document.querySelector('#exch-bar [data-exch-cancel]').click()); await pg.waitForTimeout(500);
  const cdlg = await pg.evaluate(() => { const o = document.querySelector('.gmtask-ov'); return o ? o.innerText : ''; });
  await closeDialogs(pg); await pg.waitForTimeout(400);
  D = await dump();
  ok(/رجّع للزبون رصيده كاش: \$100\.00/.test(cdlg) && !(await barOf(pg)) && (D.invoices || []).some(i => String(i.original_invoice_id) === String(inv.id)) && (D.gmt_audit || []).some(a => a.action === 'pos_exchange_cancel'),
    '⑤ «✕ إلغاء الاستبدال» ⇐ تأكيد «رجّعله $100 كاش» · المرتجع ضلّ · الشريط راح · سطر بالسجلّ: ' + cdlg.replace(/\n/g, ' '));
  ok(ov <= 1, '٣٩٠px بلا تمرير أفقي مع الشريط: ' + ov);

  const e2 = errs.filter(e => !/favicon|404|Failed to load resource|ERR_|503|400|409/.test(e));
  ok(e2.length === 0, 'بلا أخطاء JS: ' + e2.slice(0, 3).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} · PASS ${pass}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
