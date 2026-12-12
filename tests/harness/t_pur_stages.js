// (PUR-D06 · seq 1096 «خلي الموضوع اسهل» · B1287) شريط مراحل لكلّ فاتورة شراء — نفس شريط الأوردرات:
//  فوري: اشتريناها ⇐ بالطريق ⇐ وصلت الفرع ⇐ استلمناها · استيراد: انطلبت ⇐ انشحنت ⇐ بالجمارك ⇐ وصلت ⇐ استلمناها (من شحنتها)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const b = { currency: 'USD', total_amount: 10, cash_payment: 10, inv_date: '2026-11-20', items_snapshot: [{ id: 1, name: 'x', qty: 1, unit_price: 10 }], voided: false, dest_branch: 'haleb' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, b, { id: 8201, inv_number: 'PO-S-WAIT', inv_type: 'instant', status: 'transit' }),
    Object.assign({}, b, { id: 8202, inv_number: 'PO-S-ROAD', inv_type: 'instant', status: 'transit', shipping_company: 'المفتي', tracking_number: '1', carrier_live: { cls: 'road' } }),
    Object.assign({}, b, { id: 8203, inv_number: 'PO-S-ARR', inv_type: 'instant', status: 'transit', shipping_company: 'المفتي', tracking_number: '2', carrier_live: { cls: 'branch' } }),
    Object.assign({}, b, { id: 8204, inv_number: 'PO-S-DONE', inv_type: 'instant', status: 'arrived' }),
    Object.assign({}, b, { id: 8205, inv_number: 'CN-S-ORD', inv_type: 'china', status: 'transit' }),
    Object.assign({}, b, { id: 8206, inv_number: 'CN-S-SHIP', inv_type: 'china', status: 'transit' }),
    Object.assign({}, b, { id: 8207, inv_number: 'EU-S-CUS', inv_type: 'germany', status: 'transit' }),
    Object.assign({}, b, { id: 8208, inv_number: 'EU-S-DONE', inv_type: 'germany', status: 'arrived' })]);
  await H.call('/rest/v1/gmt_po_shipments', [{ ref: 'SH-1', status: 'transit', mode: 'sea', invoice_ids: [8206] }, { ref: 'SH-2', status: 'customs', mode: 'sea', invoice_ids: [8207] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 9000 });
  try { await pg.evaluate(async () => { if (window.GMTPoShip && GMTPoShip.loadAll) await GMTPoShip.loadAll(); if (typeof render === 'function') render(); }); } catch (_) {}
  await sleep(800);
  const st = await pg.evaluate(() => { const o = {}; document.querySelectorAll('[data-pur-stage]').forEach(el => { const c = el.closest('.card-shadow') || el.parentElement; const m = (c.innerText.match(/(PO|CN|EU)-S-[A-Z]+/) || [])[0]; if (m && !o[m]) o[m] = { lv: el.getAttribute('data-pur-stage'), t: el.getAttribute('title') }; }); return o; });
  const lv = k => st[k] && st[k].lv;
  ok(lv('PO-S-WAIT') === '1' && lv('PO-S-ROAD') === '2' && lv('PO-S-ARR') === '3' && lv('PO-S-DONE') === '4', 'فوري: بلا رقم ⇐ اشتريناها · برقم ⇐ بالطريق · الشركة قالت وصلت ⇐ وصلت الفرع · استلمناها: ' + JSON.stringify(['PO-S-WAIT', 'PO-S-ROAD', 'PO-S-ARR', 'PO-S-DONE'].map(lv)));
  /* (PUR-D12 · seq A1336) الصين ٨ مراحل بكلام المالك: انطلبت ⇐ جاهزة للإرسال (= مدفوعة) ⇐ بمستودع الشاحن ⇐ تحمّلت ⇐ انشحنت ⇐ وصلت سوريا ⇐ بالتخليص ⇐ بمستودعنا */
  ok(lv('CN-S-ORD') === '2' && lv('CN-S-SHIP') === '5' && lv('EU-S-CUS') === '7', 'استيراد من شحنته: صيني مدفوع بلا شحنة ⇐ جاهزة للإرسال · بالطريق ⇐ انشحنت (٥ من ٨) · أوروبي بالتخليص (٧ من ٨ · B1543 قالب أوروبا الجديد): ' + JSON.stringify(['CN-S-ORD', 'CN-S-SHIP', 'EU-S-CUS'].map(lv)));
  ok(!st['EU-S-DONE'] || lv('EU-S-DONE') === '8', 'المستلمة ⇐ استلمناها (إذا معروضة): ' + JSON.stringify(st['EU-S-DONE'] || null));
  /* (B1543) الشريط الموحّد .gsb بعنوان «📍 وين هي هلّق» ⇐ مو .ord-mini */
  const g = await pg.evaluate(() => ({ gsb: document.querySelectorAll('.gsb[data-gsb]').length, cur: (document.querySelector('[data-gsb-cur]') || {}).textContent || '', old: document.querySelectorAll('.ord-mini.om8').length, word: /انطلبت/.test(document.body.innerText) }));
  ok(g.gsb >= 6 && g.cur && !g.old, 'الشريط الجديد بكلّ الكروت: ' + JSON.stringify(g));
  ok(!g.word, 'كلمة «انطلبت» انشالت (B1543)');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
