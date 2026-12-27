// أزرار المشاركة والإعدادات: «أرسل التطبيق» بالرئيسية · «إعدادات نقطتي» و«أظهر الحدّ الأدنى والجملة» بنقطة البيع ·
// «مشاركة مكاتب شركة» ثمّ «إرسال عبر واتساب» بأماكن الوصول
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  { const { browser, pg } = await H.open('home.html', { w: 1366, h: 850, mobile: false, wait: 5000 });
    const a = await pg.evaluate(() => { const x = [...document.querySelectorAll('a.btn')].find(e => /أرسل التطبيق/.test(e.textContent)); return x && x.getAttribute('href'); });
    ok(a === 'install.html?share=1', 'الرئيسية: «أرسل التطبيق» موجود: ' + a);
    if (a) { await pg.click('a.btn[href="install.html?share=1"]');   /* كبسة «أرسل التطبيق» */
      await pg.waitForTimeout(1500); const u = pg.url(), tabs = pg.context().pages().map(x => x.url()), fr = pg.frames().map(f => f.url()); ok([u, ...tabs, ...fr].some(x => /install(\.html)?\?share=1/.test(x)), 'كبسة «أرسل التطبيق» بتفتح صفحة التثبيت للمشاركة: ' + [u, ...fr].join(' · ').slice(0, 200)); }
    await browser.close(); }
  { const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
    await pg.evaluate(() => document.getElementById('gmt-posset-menu').click()); /* كبسة «إعدادات نقطتي» */ await pg.waitForTimeout(1200);
    ok(await pg.evaluate(() => !!document.querySelector('#pos-settings [data-ps]') && /إعدادات نقطتي/.test(document.getElementById('pos-settings').textContent)), '«إعدادات نقطتي» بتفتح نافذتها');
    await pg.evaluate(() => { const m = document.getElementById('pos-settings'); if (m && m._gmtClose) m._gmtClose(); });
    const id = await pg.evaluate(() => String((allProducts.find(p => !p._is_offer) || {}).id || '')); await pg.evaluate(i => openProductDetail(i), id); await pg.waitForTimeout(1200);
    const b = await pg.$('[data-px-btn]'); ok(!!b && /أظهر الحدّ الأدنى والجملة/.test(await b.textContent()), 'بطاقة المنتج: «أظهر الحدّ الأدنى والجملة»');
    if (b) { await pg.click('[data-px-btn]'); await pg.waitForTimeout(400); ok(await pg.evaluate(() => document.body.classList.contains('pos-px')), 'كبسة «أظهر الحدّ الأدنى والجملة» بتبيّنهم'); }
    await browser.close(); }
  { const { browser, pg } = await H.open('أماكن_الوصول.html', { w: 390, h: 844, mobile: true, wait: 5000 });
    await pg.evaluate(() => { try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch (_) {} });
    const co = await pg.$('[data-share-co]'); ok(!!co && /مشاركة مكاتب شركة/.test(await co.getAttribute('aria-label')), 'زرّ «مشاركة مكاتب شركة» موجود');
    if (co) { await pg.click('[data-share-co] >> nth=0'); /* كبسة «مشاركة مكاتب شركة» */ await pg.waitForTimeout(900);
      const w = await pg.evaluate(() => { const a = [...document.querySelectorAll('.shbar a')].find(x => /إرسال عبر واتساب/.test(x.textContent)); return a && a.getAttribute('href'); });
      ok(/^https:\/\/wa\.me\/\?text=/.test(w || ''), 'بلا مشاركة الجهاز ⇒ «إرسال عبر واتساب» جاهز بالنصّ');
      const [tab] = await Promise.all([pg.context().waitForEvent('page', { timeout: 8000 }).catch(() => null), pg.click('.shbar a.act')]);   /* كبسة «إرسال عبر واتساب» */
      ok(!!tab, 'كبسة «إرسال عبر واتساب» بتفتح تبويب'); if (tab) await tab.close().catch(() => {}); }
    await browser.close(); }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
