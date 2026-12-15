// (seq A1762 · صورة المالك) «كم عندنا dji mini 4k ؟» ⇐ «ما لقيت هالمعلومة بالسياق» — «عندنا» ما كانت سؤال مخزون
// ① كلّ صيغ «كم عندنا/في عنا/شو باقي» ⇐ جواب فوريّ من المنتجات بالمجموع والفروع  ② أكتر من ٦ تطابق ⇐ أوّل ٦ + «و… كمان» (مو «ما لقيت»)
// ③ غلطة حرف ⇐ البحث التقريبي  ④ سؤال مو مخزون ما بيتأثّر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const many = []; for (let i = 1; i <= 8; i++) many.push({ name: 'Godox Softbox ' + i, barcode: 'SB' + i, price: 20, haleb: 1 });
  await H.call('/rest/v1/products', [{ name: 'DJI Mini 4K', barcode: 'DM4K', price: 300, haleb: 2, daraa: 1 }, { name: 'YM-600SS Light', barcode: 'YM6', price: 90, haleb: 3 }].concat(many));
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 5000 });
  const A = (q) => pg.evaluate(async (q) => String(await GMTBrain._localAnswer(q) || ''), q);
  for (const q of ['كم عندنا dji mini 4k ؟', 'في عنا dji mini 4k', 'شو باقي من dji mini 4k', 'كم عنا dji mini 4k', 'كم dji mini 4k عنا', 'كم mini 4k عندنا ؟']) {
    const a = await A(q);
    ok(/DJI Mini 4K/.test(a) && /المجموع <b>3<\/b>/.test(a) && !/Softbox/.test(a), '«' + q + '» ⇐ جواب فوريّ بالمجموع 3');
  }
  const m = await A('كم عندنا godox softbox');
  ok(/Godox Softbox/.test(m) && /و2 منتج كمان/.test(m), 'أكتر من ٦ ⇐ أوّل ٦ + «و2 منتج كمان» (مو «ما لقيت»)');
  const f = await A('كم عندنا 60ss');
  ok(/YM-600SS/.test(f), 'غلطة حرف «60ss» ⇐ البحث التقريبي لقى YM-600SS');
  const n = await A('كيف بعمل فاتورة نقل');
  ok(!/المجموع <b>/.test(n), 'سؤال مو مخزون ما صار جواب مخزون');
  ok(!errs.filter(e => !/favicon|404/.test(e)).length, 'بلا أخطاء جافاسكربت: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
