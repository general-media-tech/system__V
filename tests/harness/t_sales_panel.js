// (QRP-D01 · س708/709) لوحة مبيعات واحدة: بحث منتج ⇒ سلّة ⇒ مكتب شحن ⇒ ردّ جاهز بنفس الصفحة (٤ خطوات بلا تبديل صفحة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('ردود_سريعة.html', { w: 1366, h: 900, wait: 2500, init: H.ADMIN_INIT });
  ok(await pg.$('#cartCard') && await pg.$('#offCard'), 'اللوحة فيها السلّة والمكاتب');
  ok((await pg.evaluate(() => document.querySelectorAll('#tpls .tpl').length)) >= 6, 'القوالب الستة (4 + سلّة + مكتب)');
  // ازرع منتجين بالنتائج مباشرةً (البحث الحقيقي يحتاج الشبكة) ثمّ اختر بالنقر
  await pg.evaluate(() => { window.__qrRows = [{ id: 1, name: 'كاميرا أ', price: 100 }, { id: 2, name: 'عدسة ب', price: 50 }]; document.getElementById('res').innerHTML = '<div class="ri" data-p="0">أ</div><div class="ri" data-p="1">ب</div>'; });
  await pg.click('[data-p="0"]'); await pg.waitForSelector('[data-addcart]');
  await pg.click('[data-addcart]'); await pg.click('[data-addcart]');
  await pg.click('[data-p="1"]'); await pg.waitForSelector('[data-addcart]'); await pg.click('[data-addcart]');
  const cart = await pg.$eval('#cartBox', e => e.innerText);
  ok(/كاميرا أ/.test(cart) && /عدسة ب/.test(cart) && /المجموع \$250/.test(cart), 'السلّة: منتجان والمجموع 250 (' + cart.replace(/\s+/g, ' ').slice(0, 80) + ')');
  const t = await pg.$eval('textarea[data-i="4"]', e => e.value);
  ok(/كاميرا أ ×2 — \$200/.test(t) && /عدسة ب — \$50/.test(t) && /المجموع: \$250/.test(t), 'قالب «عرض السلّة» يتعبّى بالمنتجات والمجموع');
  await pg.click('[data-ca="dec"][data-ci="0"]');
  ok(/المجموع \$150/.test(await pg.$eval('#cartBox', e => e.innerText)), 'تنقيص الكمّية يحدّث المجموع');
  await pg.click('[data-ca="rm"][data-ci="1"]');
  ok(!/عدسة ب/.test(await pg.$eval('#cartBox', e => e.innerText)), 'حذف سطر');
  // المكاتب
  await pg.fill('#offq', 'حلب'); await pg.waitForSelector('[data-o]', { timeout: 4000 });
  ok((await pg.$$('[data-o]')).length >= 1, 'بحث المكاتب بالمدينة يرجّع نتائج');
  await pg.click('[data-o="0"]');
  const o = await pg.$eval('textarea[data-i="5"]', e => e.value);
  ok(/📍/.test(o) && /حلب/.test(o) && !/\{المكتب\}/.test(o), 'قالب «مكتب الاستلام» يتعبّى بالمكتب المختار');
  await pg.click('[data-ca="clear"]');
  ok(/فاضية/.test(await pg.$eval('#cartBox', e => e.innerText)), 'فضّ السلّة');
  const m = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  ok(m.sw <= m.iw, 'بلا طفح أفقي على 1366');
  const real = errs.filter(x => !/Failed to load|status of|AudioContext/.test(x)); ok(!real.length, 'لا أخطاء JS ' + JSON.stringify(real.slice(0, 1)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
