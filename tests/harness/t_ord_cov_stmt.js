// (ORD-S6 + ORD-S2 · دراسة سات وبابل seq B1267 · نُفّذ seq B1275 «كمل»)
//  S6: شركة ما إلها مكتب مسجّل بمدينة الزبون ⇐ تنبيه تحت الشركة (إضافة · شاشة الشحن) مع اللي بتوصل لهونيك · منطقة مغطّاة/مجهولة ⇐ ولا شي
//  S2: سطر بكشف شركات الشحن ⇐ بيفتح بطاقة الأوردر بتبويبها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  global.window = global; require('../../gmt-shipping-offices.js'); const O = global.GMTOffices;
  const a = O.coverage('سات', 'السويداء'), b = O.coverage('القدموس', 'السليمانية'), c = O.coverage('شوفير', 'حلب'), d = O.coverage('سات', 'مكان مو معروف');
  ok(a && !a.covered && a.others[0] === 'المفتي' && b && b.covered && c === null && d === null, '① سات ما بتوصل السويداء (المفتي أوّل البدائل) · القدموس بحلب لـ«السليمانية» مغطّاة · شوفير/منطقة مجهولة ⇐ ما منعرف (بلا تنبيه)');
  await H.seed();
  await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون السويداء', phone: '0933000001', product: 'x', qty: 1, price: 50, status: 'pending', shipping_company: 'سات', address: 'السويداء — المفتي السويداء', serial_code: 'G-COV1' },
    { name: 'زبون الكشف', phone: '0933000002', product: 'x', qty: 1, price: 80, status: 'shipped', shipping_company: 'المفتي', shipped_at: '2026-11-15T10:00:00Z', serial_code: 'G-KSHF2', address: 'حلب' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 8000 });
  const r1 = await pg.evaluate(async () => {
    const ad = document.getElementById('in-addr'), co = document.getElementById('in-company');
    if (![...co.options].some(o => o.value === 'سات')) co.add(new Option('سات', 'سات'));
    ad.value = 'السويداء — المفتي السويداء ☎ 1'; co.value = 'سات'; co.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(r => setTimeout(r, 700)); const box = document.getElementById('in-cov'), t1 = box.classList.contains('hidden') ? '' : box.innerText;
    co.value = 'المفتي'; co.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700));
    return { t1, hid2: box.classList.contains('hidden') };
  });
  ok(/سات ما إلها مكتب مسجّل عنّا بـ«السويداء»/.test(r1.t1) && /المفتي/.test(r1.t1) && /كمّل عادي/.test(r1.t1) && r1.hid2, '② الإضافة: سات للسويداء ⇐ تنبيه + البدائل · رجعت للمفتي ⇐ اختفى: ' + JSON.stringify(r1));
  const id = await pg.evaluate(() => orders.find(o => o.serial_code === 'G-COV1').id);
  await pg.evaluate(i => openShipModal(i), id); await sleep(500);
  const r2 = await pg.evaluate(() => { const b = document.getElementById('ship-cov'); return b.classList.contains('hidden') ? '' : b.innerText; });
  ok(/سات ما إلها مكتب/.test(r2), '③ شاشة الشحن بتنبّه لنفس الشي: ' + r2.slice(0, 80));
  await pg.evaluate(() => { document.getElementById('shipModal').classList.add('hidden'); GMTCarrierStmt.open(orders); }); await sleep(500);
  await pg.evaluate(() => [...document.querySelectorAll('#gmt-carrier [data-cs-row]')].find(t => /G-KSHF2/.test(t.innerText)).click()); await sleep(900);
  const r3 = await pg.evaluate(() => { const o = orders.find(x => x.serial_code === 'G-KSHF2'), c = document.getElementById('card-' + o.id); return { gone: !document.getElementById('gmt-carrier'), tab: currentTab, mark: !!(c && /245|f59e0b/.test(c.style.outline)) }; });
  ok(r3.gone && r3.tab === 'shipped' && r3.mark, '④ سطر بالكشف ⇐ تبويب «في الطريق» + البطاقة معلَّمة: ' + JSON.stringify(r3));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
