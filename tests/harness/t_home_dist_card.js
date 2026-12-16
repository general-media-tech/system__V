// (HOME-D01e) بطاقة «توزيع المخزون» (GMTDist compact) بالرئيسية للأدمن: الأرقام = مجموع الجرد · الموظّف ما بيشوفها · فشل القراءة ⇒ تختفي (لا صفر كاذب)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();   /* ١٢ منتج: حلب ٦ + درعا ٢ لكلّ واحد ⇒ حلب ٧٢ · درعا ٢٤ · المجموع ٩٦ */
  let { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 5000, mobile: false });
  const a = await pg.evaluate(() => { const s = document.getElementById('dist-slot'); return { has: !!s, txt: s ? s.textContent.replace(/\s+/g, ' ') : '', href: s && s.querySelector('a') ? s.querySelector('a').getAttribute('href') : '', line: !!(s && s.querySelector('.gd-line')) }; });
  ok(a.has && a.line, 'الأدمن: البطاقة موجودة وبوضع compact');
  ok(/بالمخزن\s*96/.test(a.txt), 'الرقم = مجموع الجرد (96): ' + a.txt.slice(0, 80));
  ok(/حلب\s*72/.test(a.txt) && /درعا\s*24/.test(a.txt), 'تفصيل الفروع: حلب 72 · درعا 24');
  ok(a.href === 'inventory.html', 'النقر ⇒ الجرد');
  const w = await pg.evaluate(() => { const r = performance.getEntriesByType('resource').map(e => e.name).filter(n => /products\?/.test(n)); return r.find(n => /select=id,price,cost_price/.test(n)) || ''; });
  ok(!!w && !/select=\*/.test(w) && !/image/.test(w), 'select ضيّق (بلا صور ولا *)');
  let real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS: ' + real.slice(0, 1).join(''));
  await browser.close();
  ({ browser, pg, errs } = await H.open('home.html', { init: H.STAFF_INIT, w: 1100, h: 900, wait: 4000, mobile: false }));
  const s = await pg.evaluate(() => !!document.getElementById('dist-slot'));
  ok(!s, 'الموظّف: ما في بطاقة توزيع');
  await browser.close();
  /* فشل القراءة */
  ({ browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT + ";window.__blockCols=1;", w: 1100, h: 900, wait: 1500, mobile: false }));
  await pg.route('**/rest/v1/inv_columns*', r => r.fulfill({ status: 401, body: '{"message":"rls"}', contentType: 'application/json' }));
  await pg.reload(); await pg.waitForTimeout(5000);
  const f = await pg.evaluate(() => { const x = document.getElementById('dist-slot'); return x ? x.textContent.trim() : null; });
  ok(f === '' || f === null, 'inv_columns فاشل ⇒ البطاقة فاضية (مو «0»): «' + f + '»');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
