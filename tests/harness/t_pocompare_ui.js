// PUR-D08b — «🔍 قارن رسالتي»: الزرّ موجود ⇐ نافذة ⇐ لصق رسالة ⇐ أقسام (أقلّ · ما انسجّل · مطابق) · بلا كتابة بالقاعدة · ٣٩٠px بلا تمرير أفقي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 5000 });
  const writes = []; pg.on('request', r => { if (/rest\/v1\//.test(r.url()) && r.method() !== 'GET' && r.method() !== 'HEAD') writes.push(r.method() + ' ' + r.url()); });
  ok(await pg.$('#btn-po-compare') !== null, 'زرّ «قارن رسالتي» موجود بشريط الفاتورة');
  ok(await pg.evaluate(() => !!window.GMTPoCompare), 'وحدة GMTPoCompare محمّلة');
  await pg.evaluate(() => { d_items_ref = [{ name: 'Canon 50mm 1.8', qty: 2 }, { name: 'Godox V1 فلاش', qty: 1 }, { name: 'رفّ عرض', qty: 1, _raw: { asset: true } }]; openPoCompare(); });
  await pg.waitForSelector('[data-pc-txt]', { timeout: 4000 }).catch(() => {});
  ok(await pg.$('[data-gmt-modal] [data-pc-txt]') !== null, 'النافذة انفتحت (data-gmt-modal) وفيها خانة اللصق');
  await pg.fill('[data-pc-txt]', 'Canon 50mm 1.8 × 3\nGodox V1 فلاش × 1\nSony 85mm × 2');
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-gmt-modal] button')].find(x => x.textContent.trim() === 'قارن'); b && b.click(); });
  await pg.waitForSelector('[data-pc-res]', { timeout: 3000 }).catch(() => {});
  const txt = await pg.evaluate(() => (document.querySelector('[data-pc-out]') || {}).innerText || '');
  ok(/أقلّ بالفاتورة/.test(txt) && /Canon 50mm/.test(txt), 'قسم «أقلّ بالفاتورة» (Canon 3 ⇄ 2)');
  ok(/ما انسجّل/.test(txt) && /Sony 85mm/.test(txt), 'قسم «بالرسالة وما انسجّل» (Sony)');
  ok(/مطابق/.test(txt) && /Godox/.test(txt), 'قسم «مطابق» (Godox)');
  ok(!/رفّ عرض/.test(txt), 'الأصل (asset) ما بيدخل المقارنة');
  ok(/في 2 فرق/.test(txt), 'العنوان بيعدّ الفروق (2)');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '٣٩٠px بلا تمرير أفقي');
  ok(writes.length === 0, 'ولا كتابة بالقاعدة' + (writes.length ? ' — ' + writes.slice(0, 2).join(' · ') : ''));
  ok(!errs.filter(e => !/favicon|net::|Failed to load/.test(e)).length, 'بلا أخطاء JS' + (errs.length ? ' — ' + errs[0] : ''));
  await browser.close();
  console.log(fails ? `✘ ${fails} فشل` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
