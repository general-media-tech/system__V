// (seq 2532) عدّ الاستلام ما بيضيع إذا تسكّرت الصفحة · وما بينعدّ مرّتين بعد ترحيل جزئي
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed(); await H.call('/__opts', { transit_trigger: true });
  const P = await H.call('/rest/v1/products', [{ name: 'صنف أ', barcode: 'DR-A', price: 5, china: 3 }, { name: 'صنف ب', barcode: 'DR-B', price: 5, china: 4 }]);
  await H.call('/rest/v1/import_log', [{ id: 971, inv_number: 'CN-DRAFT-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 9, cash_payment: 0, transferred: false, items_snapshot: P.map((p, i) => ({ id: p.id, name: p.name, barcode: p.barcode, qty: 3 + i, unit_price: 1 })) }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{if(!localStorage.getItem('gmt_blind_recv'))localStorage.setItem('gmt_blind_recv','0')}catch(e){}", w: 390, h: 820, mobile: true, wait: 6000 });
  const t = ms => pg.waitForTimeout(ms), mv = () => pg.evaluate(() => [...document.querySelectorAll('#arr-body [data-mv]')].map(i => i.value).join());
  const openA = async () => { await pg.waitForFunction(() => window.GMTAsk && typeof markArrived === 'function' && (window.ships || true), null, { timeout: 15000 }); await pg.evaluate(() => { window.__c = []; window.__y = true; GMTAsk.confirm = async m => { __c.push(m); return __y; }; return markArrived('971'); }); await pg.waitForSelector('#gmt-arrival-ov [data-sr-start]', { timeout: 15000 }); await t(200); };
  const scan = async c => { await pg.fill('[data-sr-in]', c); await pg.press('[data-sr-in]', 'Enter'); };
  await openA(); ok(await mv() === '3,4' && await pg.evaluate(() => !document.querySelector('[data-sr-draft]').textContent), 'أوّل مرّة: بلا مسودّة');
  await pg.click('[data-sr-start]'); for (const c of ['DR-A', 'DR-B', 'DR-B', 'ZZZ']) await scan(c);
  await pg.evaluate(() => { const x = document.querySelectorAll('#arr-body [data-dest]')[1]; x.value = 'daraa'; x.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.reload(); await t(6000); await openA();
  ok(await mv() === '1,2', 'بعد ما تسكّرت الصفحة رجع العدّ: ' + await mv());
  ok(await pg.evaluate(() => /رجّعنا عدّك: 4 قطعة/.test(document.querySelector('[data-sr-draft]').textContent) && /ZZZ/.test(document.querySelector('[data-sr-unk]').textContent) && document.querySelectorAll('#arr-body [data-dest]')[1].value === 'daraa'), 'ومعه الغريب والفرع المختار');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await pg.click('[data-sr-undo]'); await scan('DR-B'); ok(await mv() === '1,3', 'التراجع والمسح بيكمّلوا: ' + await mv());
  await pg.click('[data-sr-start]'); await t(200); ok(await mv() === '0,0' && await pg.evaluate(() => !__c.length), 'كبسة «صفّر»: فوراً بلا سؤال (SH-F08)'); await pg.click('[data-gmt-undo-bar] [data-u]'); await t(300);
  ok(await mv() === '1,3' && await pg.evaluate(() => { const k = Object.keys(localStorage).find(x => /^gmt_recv_draft:/.test(x)), j = JSON.parse(localStorage.getItem(k) || '{}'); return Object.values(j.c || {}).reduce((a, b) => a + b, 0) === 4; }), 'بالغلط ⇒ «↶ تراجع» رجّع العدّ والمسودّة: ' + await mv());
  await pg.evaluate(() => { __y = true; }); await pg.click('#arr-go'); await t(4500);
  let D = await H.call('/__dump', undefined, 'GET'); ok(D.stock_receipts.filter(r => String(r.import_id) === '971').reduce((a, r) => a + Number(r.qty), 0) === 4, 'اترحّل ٤');
  await pg.reload(); await t(6000); await openA(); ok(await mv() === '2,1' && await pg.evaluate(() => !document.querySelector('[data-sr-draft]').textContent), 'بعد الترحيل الجزئي: الباقي بس، والمسودّة القديمة ما رجعت: ' + await mv());
  await pg.click('[data-sr-start]'); await scan('DR-A'); await pg.evaluate(() => document.querySelector('[data-sr-start]').click()); await t(300); ok(await mv() === '0,0', '«نعم» بتبلّش من الصفر');
  await pg.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('quota'); }; }); await scan('DR-A'); ok(await pg.evaluate(() => /ما عم يحفظ العدّ/.test(document.querySelector('[data-sr-draft]').textContent)) && await mv() === '1,0', 'الذاكرة ممتلئة ⇐ تنبيه والعدّ شغّال');
  const E = errs.filter(e => !/favicon|ERR_|40[0-9]|status of 50|Failed to load/i.test(e)); ok(!E.length, 'لا أخطاء JS ' + E.slice(0, 2)); await browser.close();
  console.log(fails ? `FAILED ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
