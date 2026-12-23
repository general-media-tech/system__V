// (INV-D06d · موافقة المالك ١٦ ك١) نافذة «سبب العجز» بعد اعتماد تسوية بعجز فوق العتبة (gmt_settings.inv_deficit_alert) — اختيارية، لا تمنع الاعتماد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const a = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 800, mobile: true, wait: 6000 }); const pg = a.pg;
  await pg.waitForFunction(() => !!window.GMTReconcile && !!window.GMTReconcile._deficitOver, null, { timeout: 8000 });
  // (أ) نقيّ
  const P = await pg.evaluate(() => {
    const f = GMTReconcile._deficitOver, cost = i => i.c || 0;
    return [
      f([{ diff: -2 }, { diff: -1 }], { qty: 3, usd: 0 }, cost),                                  // 0 تساوي العتبة بالقطع ⇒ over
      f([{ diff: -2 }], { qty: 3, usd: 0 }, cost),                                                 // 1 تحت
      f([{ diff: -1, c: 60 }], { qty: 3, usd: 50 }, cost),                                         // 2 فوق بالدولار
      f([{ diff: -2 }], { qty: 3, usd: 50 }, cost),                                                // 3 بلا كلفة ⇒ قطع بس
      f([{ diff: 5 }, { diff: 2 }], { qty: 1, usd: 1 }, cost),                                     // 4 زيادة بس ⇒ صفر
      f([{ diff: -1, c: 500 }], { qty: 0, usd: 0 }, cost),                                         // 5 عتبة مطفأة
      f([{ diff: -1, c: 500 }], null, cost)                                                        // 6 بلا عتبة
    ];
  });
  ok(P[0].over && P[0].qty === 3, 'أ0: عجز 3 قطع = العتبة ⇒ فوق');
  ok(!P[1].over, 'أ1: 2 قطعة تحت العتبة');
  ok(P[2].over && P[2].usd === 60, 'أ2: فوق بالدولار (60 ≥ 50)');
  ok(!P[3].over && P[3].usd === 0, 'أ3: بلا كلفة ⇒ بالقطع بس');
  ok(!P[4].over && P[4].qty === 0, 'أ4: زيادة بس ⇒ صفر');
  ok(!P[5].over && !P[6].over, 'أ5: عتبة مطفأة/غائبة ⇒ لا نافذة');
  // (ب) النافذة
  const [m1, m2] = await H.call('/rest/v1/stock_moves', [
    { item_name: 'عدسة', delta: -3, ref_type: 'transfer_out', ref_id: 'TRF-TEST1', branch: 'daraa' },
    { item_name: 'بطارية', delta: -2, ref_type: 'transfer_out', ref_id: 'TRF-TEST1', branch: 'daraa' }]);
  await pg.evaluate(p => { window.__mp = p; }, process.env.MOCK_PORT || 8197);   /* كان المنفذ مكتوب بإيد ⇐ بيفشل على غير 8197 */
  await pg.evaluate(async M => {
    window.__rows = [];
    const sbT = async (m, path, body) => { try { const r = await fetch('http://127.0.0.1:' + window.__mp + path, { method: m, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); return { data: t ? JSON.parse(t) : null }; } catch (e) { return { error: e.message }; } };
    window.__sbT = sbT;
    GMTReconcile._offerLoss({ operator: 'اختبار' }, sbT, 'TRF-TEST1', { qty: 5, usd: 0, over: true }, (a, r) => window.__rows.push([a, r]));
  }, H.M);
  await pg.waitForSelector('#gmt-rc-loss', { timeout: 8000 });
  const opts = await pg.evaluate(() => [...document.querySelectorAll('#gmt-rc-loss [data-lr] option')].map(o => o.value).filter(Boolean));
  const want = await pg.evaluate(() => GMTBalance.LOSS.map(x => x[0]));
  ok(opts.length && JSON.stringify(opts) === JSON.stringify(want), 'ب: خيارات النافذة = GMTBalance.LOSS (' + opts.length + ')');
  ok(await pg.evaluate(() => document.getElementById('gmt-rc-loss').hasAttribute('data-gmt-modal')), 'ب: النافذة data-gmt-modal');
  await pg.click('#gmt-rc-loss [data-ls]'); await sleep(300);
  ok(await pg.evaluate(() => !!document.getElementById('gmt-rc-loss')), 'ب: بلا سبب ⇒ ما بتسكّر ولا بتحفظ');
  await pg.selectOption('#gmt-rc-loss [data-lr]', 'damaged'); await pg.click('#gmt-rc-loss [data-ls]'); await sleep(700);
  const D = await dump(); const rs = (D.gmt_stock_loss_reasons || []);
  ok(rs.length === 2 && rs.every(r => r.reason === 'damaged'), 'ب: صفّان بـgmt_stock_loss_reasons = حركتا العجز (' + rs.length + ')');
  ok(await pg.evaluate(() => !document.getElementById('gmt-rc-loss') && window.__rows.length === 1 && window.__rows[0][0] === 'stock_loss_classify'), 'ب: سكّرت + سطر سجلّ stock_loss_classify');
  // (ج) المصنَّف ما بيطلع مرّة ثانية
  await pg.evaluate(() => GMTReconcile._offerLoss({ operator: 'ت' }, window.__sbT, 'TRF-TEST1', { qty: 5, usd: 0, over: true }, () => {})); await sleep(700);
  ok(await pg.evaluate(() => !document.getElementById('gmt-rc-loss')), 'ج: كلّ الحركات مصنَّفة ⇒ لا نافذة');
  const real = a.errs.filter(x => !/status of (400|401|404|406|409|503)|Failed to load resource/.test(x));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await a.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
