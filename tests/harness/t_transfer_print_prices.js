// (POS-D07 · seq B1469 «ليش عم تظهر انت الراسمال … فقط سعر الجمله ولحد الادنى وسعر المبيع … دوما يراجع السيستم في الباركود لانه الاسعار بتتغير»)
// فاتورة النقل المطبوعة: لا رأس مال (unit_cost) ولا ربح · ٣ أسعار حيّة من المنتج وقت الطباعة (لا المحفوظة بالبند)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1280, h: 900, mobile: false, wait: 6000 });
  const html = await pg.evaluate(async () => {
    let buf = ''; const fake = { closed: false, document: { write: s => { buf += s; }, open: () => { buf = ''; }, close: () => {} }, close: () => {} };
    window.open = () => fake;
    const t = { id: 77, transfer_number: 'TRF-T77', status: 'pending', created_at: new Date().toISOString(), from_branch: 'warehouse', to_branch: 'daraa' };
    await GMTTransferPrint.print(t, {
      products: [{ id: 'a1b2c3d4-0000-4000-8000-000000000001', price: 1, wholesale_price: 1, net_cost: 1 }],
      fetchItems: async () => [{ product_id: 'a1b2c3d4-0000-4000-8000-000000000001', product_name: 'كاميرا اختبار', qty: 2, unit_cost: 333.33, sale_price: 90 }],
      fetchPrices: async ids => ids.includes('a1b2c3d4-0000-4000-8000-000000000001') ? [{ id: 'a1b2c3d4-0000-4000-8000-000000000001', price: 120, wholesale_price: 100, net_cost: 110 }] : []
    });
    return buf;
  });
  ok(!/333\.33|666\.66/.test(html), '① رأس المال (unit_cost 333.33) ما بيطلع بالفاتورة');
  ok(!/الربح المتوقع/.test(html), '② ما في «الربح المتوقع»');
  ok(/سعر الجملة/.test(html) && /الحدّ الأدنى/.test(html) && /سعر المبيع/.test(html), '③ ٣ أعمدة: الجملة · الحدّ الأدنى · المبيع');
  ok(/100\.00/.test(html) && /110\.00/.test(html) && /120\.00/.test(html) && /240\.00/.test(html), '④ الأسعار حيّة من المنتج وقت الطباعة (100/110/120 · إجمالي المبيع 240) مو المحفوظة (90)');
  ok(!/>90\.00</.test(html), '⑤ سعر المبيع القديم المحفوظ بالبند (90) ما انطبع');
  const html2 = await pg.evaluate(async () => {
    let buf = ''; const fake = { closed: false, document: { write: s => { buf += s; }, open: () => { buf = ''; }, close: () => {} }, close: () => {} };
    window.open = () => fake;
    await GMTTransferPrint.print({ id: 78, transfer_number: 'TRF-T78', status: 'pending', created_at: new Date().toISOString() }, {
      products: [], fetchItems: async () => [{ product_id: 'gone', product_name: 'منتج محذوف', qty: 1, unit_cost: 50, sale_price: 75 }] });
    return buf;
  });
  ok(/75\.00/.test(html2) && !/>50\.00</.test(html2), '⑥ منتج مو لاقيينه ⇐ سعر المبيع المحفوظ بس · بلا رأس مال');
  const real = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
