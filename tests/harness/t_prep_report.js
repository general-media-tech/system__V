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
    ok(/ناقصها: كرتونتين/.test(html) && /ناقصها: شاحن/.test(html), 'النواقص انقرأت من الملاحظات');
    ok(!/كلفتها مفصولة/.test(html) && !/بطاريتها داخلها/.test(html), 'جمل غير النواقص (كلفة/بطاريتها داخلها) ما دخلت كنواقص');
    ok(/مراوح/.test(html) && /وصلات/.test(html), 'حقل missing المنظَّم انقرأ');
    ok(/📦 كراتين/.test(html) && /👁️ جلدة/.test(html) && /🔌 شاحن/.test(html) && /🌀 مراوح/.test(html), 'ملخّص أنواع النواقص (كراتين/جلدة/شاحن/مراوح)');
    ok(/⚠️ بلا باركود/.test(html), 'بند بلا باركود مُعلَّم');
    ok(/كرتونة فارغة — مو للبيع/.test(html), 'الكرتونة الفارغة ما بتنطلب لها باركود');
    ok(/قطعة 1/.test(html) && /قطعة 2/.test(html) && /قطعة 3/.test(html), 'كلّ قطعة بسطر لحالها (٣ كاميرات ⇒ قطعة ١ و٢ و٣)');
    const u=html.split('Canon 700D جديد')[1].split('<tr class="h"')[0];
    ok((u.match(/ناقصها: كرتونتين|ناقصها: كرتون/g) || []).length === 2 && /✅ كاملة/.test(u), '«ناقص كرتونتين» من ٣ ⇒ قطعتان ناقصتين والثالثة كاملة');
    ok(/ناقصها: شاحن/.test(html) && /ناقصها: جلدة فيو فايندر/.test(html), 'أوبن بوكس: «شاحن + جلدة» انفصلوا لنقصين على القطعة');
    ok(/IMEI \/ S-N/.test(html), 'خانة رقم القطعة (IMEI) بكلّ سطر');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
