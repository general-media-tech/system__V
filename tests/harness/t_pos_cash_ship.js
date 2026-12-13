// POS-D08b — «📦 شحن» لفاتورة نقدي ⇐ أوردر شحن بلا تحصيل (seq B1472)
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  const pg = o.pg;
  const st = () => pg.evaluate(() => {
    const vis = id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none'; };
    return { btn: vis('cashShipBtn'), box: vis('partialPaymentBox'), pay: vis('partialPayField'), sec: vis('order-new-section'), linked: isOrderLinkedNew() };
  });
  let s = await st();
  ok(s.btn && !s.box, 'نقدي: زرّ «📦 شحن» ظاهر وصندوق الأوردر مخفي');
  await pg.evaluate(() => toggleCashShip());
  s = await st();
  ok(s.box && !s.pay && s.sec && s.linked, 'شحن نقدي: صندوق الأوردر الجديد ظاهر بلا دفعة جزئية');
  await pg.evaluate(() => setSaleType('آجل (شحن)', document.querySelector('.sale-type-btn[data-type="آجل (شحن)"]')));
  s = await st();
  ok(!s.btn && s.box && s.pay, 'آجل: الزرّ بيختفي والدفعة الجزئية بترجع');
  await pg.evaluate(() => setSaleType('نقدي', document.querySelector('.sale-type-btn[data-type="نقدي"]')));
  s = await st();
  ok(s.btn && !s.box && !s.linked, 'رجوع لنقدي: الشحن بينطفى لحاله');
  const pay = await pg.evaluate(async () => {
    toggleCashShip();
    const f0 = window.fetch; let body = null;
    window.fetch = async (u, opt) => { if (String(u).includes('gmt_orders')) { body = JSON.parse(opt.body); return new Response('[{"id":1}]', { status: 201 }); } return f0(u, opt); };
    await createOrderFromInvoice({ id: 'x', inv_number: 'INV-T', sale_type: 'نقدي' }, [{ prod: { name: 'م' }, qty: 1, price: 10 }], 10);
    const cash = body; body = null;
    await createOrderFromInvoice({ id: 'y', inv_number: 'INV-U', sale_type: 'آجل (شحن)' }, [{ prod: { name: 'م' }, qty: 1, price: 10 }], 10);
    window.fetch = f0;
    return { cash: cash && cash.collect_amount, ajil: body && ('collect_amount' in body) };
  });
  ok(pay.cash === 0 && pay.ajil === false, 'أوردر الفاتورة النقدي: collect_amount=0 · الآجل ما بيتغيّر');
  const real = o.errs.filter(x => !/status of (400|401|404|406|409|503)|Failed to load resource/.test(x));
  ok(!real.length, 'لا أخطاء JavaScript: ' + JSON.stringify(real.slice(0, 2)));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
