// (STO-F32) حارس: نتائج البحث أوّل شي بالصفحة، وأيّ شي جديد بينضاف للصفحة بيختفي وقت البحث، وبعد المسح كلّ شي بيرجع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-10-31T10:00:00Z', categories: [{ id: 'c1', name: 'الإضاءة', order: 1 }, { id: 'c2', name: 'الدرون', order: 2 }], products: [
    { id: 'a', name: 'إضاءة ليد A', price: 30, stock: 5, images: [H.BASE + 'logo.jpg'], category_id: 'c1', specs: [{ label: 'القدرة', value: '60W' }] }, { id: 'b', name: 'درون صغير', price: 90, stock: 1, images: [H.BASE + 'logo.jpg'], category_id: 'c2', specs: [{ label: 'الوزن', value: '249g' }] }] }]);
  await Promise.all([390, 1366].map(async W => {
    const { browser, pg, errs } = await H.open('store.html', { w: W, h: 844, mobile: W < 500, wait: 6500 });
    const S = () => pg.evaluate(() => { const m = document.getElementById('main-content'), r = document.getElementById('search-results-section'); return { top: r ? r.getBoundingClientRect().top : null, on: m.classList.contains('gmt-searching'), vis: [...m.children].filter(e => e.offsetHeight > 0).map(e => e.dataset.container || e.id || e.tagName), secs: [...m.querySelectorAll('section[data-category-section]')].filter(e => e.offsetHeight > 0).length, end: (document.getElementById('store-endless') || {}).offsetHeight || 0, hid: document.querySelectorAll('[data-sr-hid]').length, t: r ? r.innerText : '', hint: r ? /قد يهمك/.test(r.innerText) : false, sug: r ? r.querySelectorAll('button,a,[data-sr-id],[onclick]').length : 0 }; });
    await pg.evaluate(() => { window.scrollTo(0, 300); performSearch('إضاءة'); }); await sleep(800); let x = await S();
    ok(x.on && x.top !== null && x.top <= 200 && x.top >= 0, W + ': النتائج بأوّل الشاشة ' + Math.round(x.top)); ok(x.vis.join() === 'products-area', W + ': ما في غير النتائج: ' + x.vis.join()); ok(!x.secs && !x.end, W + ': الأقسام و«بلا نهاية» مخفيين');
    await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'zz'; d.style.height = '500px'; document.getElementById('main-content').prepend(d); performSearch('إضاءة'); }); await sleep(300);
    ok(await pg.evaluate(() => document.getElementById('zz').offsetHeight === 0), W + ': عنصر جديد بالصفحة بيختفي لحاله وقت البحث');
    await pg.evaluate(() => performSearch('xyzxyz')); await sleep(300); x = await S(); ok(/لا توجد نتائج/.test(x.t) && /واتساب/.test(x.t) && x.sug > 0, W + ': بلا نتائج ⇒ رسالة وواتساب واقتراحات'); ok(x.hint, W + ': بلا نتائج ⇒ عنوان «قد يهمك» ظاهر');
    await pg.evaluate(() => showAllProducts()); await sleep(300); x = await S(); ok(!x.on && x.top === null && x.secs >= 2 && !x.hid, W + ': بعد المسح كلّ شي رجع');
    const real = errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, W + ': لا أخطاء JS ' + real.slice(0, 2)); await browser.close();
  }));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
