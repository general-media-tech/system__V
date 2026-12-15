// (PUR-F35 ⑫⑬ · B1910) شريط «صحّح الأعمدة» يطلع حتى بلا ترويسة + منتقي الورقة لملفّ بعدّة أوراق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  await pg.evaluate(async () => { await GMTLazyLib.need('xlsx'); });
  const b64 = await pg.evaluate(() => {
    const S1 = [['ملاحظة فقط'], ['ما في جدول هون']];
    const S2 = [['اسم المنتج', 'الكمية', 'سعر الشراء'], ['عدسة تجريبية ورقة٢', 3, 5], ['حامل تجريبي ورقة٢', 2, 7]];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(S1), 'ملاحظات'); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(S2), 'الأصناف');
    return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  });
  const f = { name: 'two.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(b64, 'base64') };
  await pg.setInputFiles('#excel-file', f); await sleep(2500);
  ok(await pg.evaluate(() => !!document.querySelector('#excel-map-bar [data-xl-sheet]')), '⑬ منتقي الورقة ظاهر لملفّ بورقتين');
  ok(await pg.evaluate(() => !!document.querySelector('#excel-map-bar [data-xl-field]')), '⑫ شريط الأعمدة ظاهر حتى لمّا الورقة الأولى بلا ترويسة');
  await pg.evaluate(() => { const s = document.querySelector('[data-xl-sheet]'); s.value = '1'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(2500);
  const ex = await pg.evaluate(() => (typeof exRows !== 'undefined' ? exRows : []).map(r => r.name));
  ok(ex.length === 2 && ex.some(n => /ورقة٢/.test(n)), '⑬ اختيار الورقة الثانية ⇐ بنودها انقرت: ' + ex.join(' ¦ '));
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 150));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
