// المالك ٢١ ك١ (seq 2185): تقرير تجهيز المستودع عند ختم الفاتورة — النواقص من الملاحظات + حالة الباركودات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  try {
    const html = await pg.evaluate(() => {
      let buf = ''; window.open = () => ({ document: { write: s => { buf += s; }, close() {} } });
      d_items_ref = [
        { name: 'Canon 700D جديد', qty: 3, barcode: '2230998299331', product: { id: 'p1', barcode: '2230998299331' }, notes: '٣ كاميرات · ⚠️ ناقص كرتونتين · كلفتها مفصولة' },
        { name: 'Canon 700D أوبن بوكس', qty: 1, barcode: '5357603141641', product: { id: 'p2', barcode: '5357603141641' }, notes: '⚠️ ناقصها شاحن + جلدة فيو فايندر · بطاريتها داخلها' },
        { name: 'DJI Flip', qty: 1, product: { id: 'p3', barcode: '4847472464208' }, notes: '', _raw: { missing: ['مراوح', 'وصلات'] } },
        { name: 'كرتونة فارغة DJI Neo 2', qty: 2, unlinked: true, notes: '' },
        { name: 'منتج بلا باركود', qty: 1, product: { id: 'p4' }, notes: 'ملاحظة عادية' }];
      prepReport(); return buf;
    });
    ok(/كرتونة/.test(html) && /شاحن/.test(html), 'النواقص انقرأت من الملاحظات');
    ok(!/كلفتها مفصولة/.test(html) && !/بطاريتها داخلها/.test(html), 'جمل غير النواقص (كلفة/بطاريتها داخلها) ما دخلت كنواقص');
    ok(/مراوح/.test(html) && /وصلات/.test(html), 'حقل missing المنظَّم انقرأ');
    ok(/📦 كراتين/.test(html) && /👁️ جلدة/.test(html) && /🔌 شاحن/.test(html) && /🌀 مراوح/.test(html), 'ملخّص أنواع النواقص (كراتين/جلدة/شاحن/مراوح)');
    ok(/⚠️ بلا باركود/.test(html), 'بند بلا باركود مُعلَّم');
    ok(/كرتونة فارغة — مو للبيع/.test(html), 'الكرتونة الفارغة ما بتنطلب لها باركود');
    ok(/⚠️ كرتونة<\/td><td class="c"><b>×2<\/b><\/td><td>Canon 700D جديد/.test(html), '«ناقص كرتونتين» ⇒ سطر «كرتونة ×2» + اسم البند Canon 700D جديد');
    ok(/⚠️ شاحن<\/td><td class="c"><b>×1/.test(html) && /⚠️ جلدة فيو فايندر<\/td><td class="c"><b>×1/.test(html), 'أوبن بوكس: شاحن ×1 وجلدة ×1 كلّ واحد بسطر مع بنده');
    ok(!/قطعة 1|IMEI \/ S-N/.test(html), 'ما في سطر لكلّ قطعة (قائمة نقص بالعدد فقط)');
    // زرّ «طباعة الباركودات» بالتقرير لازم يشتغل من نافذة التقرير نفسها (بلا opener)
    const pg2 = await browser.newPage();
    await pg2.setContent(html, { waitUntil: 'domcontentloaded' });
    const r2 = await pg2.evaluate(() => { let b = ''; window.open = () => ({ document: { write: s => { b += s; }, close() {} } }); window.alert = () => {}; printLabels(); return { len: b.length, hasCode: /2230998299331/.test(b), hasName: /Canon 700D/.test(b), noBox: !/كرتونة فارغة DJI Neo 2/.test(b) }; });
    ok(r2.len > 2000 && r2.hasCode && r2.hasName, 'زرّ طباعة الباركودات بنافذة التقرير بيبني ورقة الملصقات بنفسه (بلا opener) · ' + r2.len);
    const r3 = await pg2.evaluate(async () => { let got = null; window.GMTPhomemo = { open: (it, o) => { got = { it, base: o && o.base }; } }; printRoll(); return got; });
    ok(r3 && r3.it.length === 3 && r3.it[0].qty === 3 && !!r3.base && !/فارغة/.test(JSON.stringify(r3.it)), 'زرّ «الباركودات عالطابعة» بالتقرير بيبعت البنود بعددها لنافذة الطابعة · ' + JSON.stringify(r3).slice(0, 120));
    await pg2.close();
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
