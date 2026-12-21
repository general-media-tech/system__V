// المالك ٢١ ك١ (seq 2193): «بدي أحدّد أيّ باركود وأطبعه» ⇒ لوحة اختيار بورقة الملصقات المشتركة (تحديد + عدد النسخ)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('labels.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4000 });
  try {
    const html = await pg.evaluate(() => GMTLabels.sheetHtml(GMTLabels.expand([
      { name: 'كاميرا A', barcode: '1111111111116', qty: 3 }, { name: 'فلاش B', barcode: '2222222222222', qty: 2 }, { name: 'حقيبة C', barcode: '3333333333338', qty: 1 }]),
      { base: 'http://127.0.0.1:8765/', title: 't' }));
    const p2 = await browser.newPage();
    await p2.setContent(html, { waitUntil: 'load' }); await p2.waitForTimeout(500);
    const cnt = () => p2.evaluate(() => document.getElementById('cnt').textContent);
    ok(/6 ملصق/.test(await cnt()), 'البداية: ٦ ملصقات (٣+٢+١)');
    ok(await p2.evaluate(() => document.querySelectorAll('#sel label.r').length) === 3, 'لوحة الاختيار فيها ٣ أصناف');
    await p2.click('#selbtn'); ok(await p2.evaluate(() => document.getElementById('sel').classList.contains('on')), 'زرّ «اختيار الباركودات» بيفتح اللوحة');
    await p2.evaluate(() => { var c = document.querySelector('#sel input[type=checkbox][data-i="0"]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); });
    ok(/3 ملصق/.test(await cnt()), 'إلغاء تحديد «كاميرا A» ⇒ ٣ ملصقات (فلاش ×٢ + حقيبة)');
    await p2.evaluate(() => { var q = document.querySelector('#sel input[type=number][data-i="1"]'); q.value = 5; q.dispatchEvent(new Event('change', { bubbles: true })); });
    ok(/6 ملصق/.test(await cnt()), 'عدد نسخ الفلاش ٥ ⇒ ٦ ملصقات');
    ok(await p2.evaluate(() => document.querySelectorAll('#pages svg[data-c="2222222222222"]').length) === 5 && await p2.evaluate(() => document.querySelectorAll('#pages svg[data-c="1111111111116"]').length) === 0, 'الورقة فعلاً فيها ٥ فلاش ولا كاميرا');
    await p2.click('#sel button[data-a="none"]'); ok(/0 ملصق/.test(await cnt()), 'إلغاء الكلّ ⇒ ٠');
    await p2.click('#sel button[data-a="all"]'); ok(/9 ملصق/.test(await cnt()), 'تحديد الكلّ ⇒ يرجّع التحديد وبيبقى عدد النسخ اللي حدّده (٣+٥+١)');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
