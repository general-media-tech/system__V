// PUR-F86 (المالك seq 2653 «مافي بحث داخل فاتورة الشراء ابدا … وايضا شو ناقصها»): gmt-invsearch.js
// خانة بحث فوق بنود الفاتورة (اسم · باركود · سيريال · أرقام عربية) + أزرار «شو ناقصها» بعددها + عرض بس (ما بيشيل بند)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SRC = fs.readFileSync(path.join(__dirname, '../../gmt-invsearch.js'), 'utf8');
(async () => {
  const browser = await chromium.launch(); const pg = await browser.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setContent('<!doctype html><html dir="rtl"><head></head><body><div id="host"></div><table><tbody id="tb"></tbody></table></body></html>');
  await pg.addScriptTag({ content: SRC });
  await pg.evaluate(() => {
    window.L = [
      { id: 'p1', name: 'Canon 700D body', barcode: 'CAN700', qty: 3, unitPrice: 300, salePrice: 420, image_url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', serials: [{ code: '063031001611' }] },
      { id: 'p2', name: 'بطارية LP-E6', barcode: '', qty: 2, unitPrice: 15, salePrice: 25, image_url: 'y.jpg' },
      { id: '', name: 'شاحن جديد مو بالجرد', barcode: 'NEW1', qty: 1, unitPrice: 0, salePrice: 0 },
      { id: 'p1', name: 'Canon 700D body', barcode: 'CAN700', qty: 1, unitPrice: 300, salePrice: 420, image_url: 'x.jpg' },
      { id: '', name: 'كرتونة شحن فارغة', qty: 4, unitPrice: 1 },
    ];
    const tb = document.getElementById('tb'); tb.innerHTML = L.map(l => '<tr><td>' + l.name + '</td></tr>').join('');
    window.B = GMTInvSearch.bar({ key: 't', host: document.getElementById('host'), tbody: () => tb, data: i => L[i], money: true, chips: ['buy', 'sale', 'bc', 'link', 'img', 'dup', 'asset'] });
  });
  const vis = () => pg.evaluate(() => [...document.querySelectorAll('#tb tr')].filter(t => !t.classList.contains('gis-off')).length);
  const sum = () => pg.evaluate(() => document.querySelector('.gis-s').textContent);
  ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.gis')).display !== 'none' && !!document.querySelector('.gis input[type=search]')), 'الخانة بتطلع فوق الفاتورة (٥ بنود ≥ الحدّ)');
  const chips = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-gis-c]')].map(b => [b.dataset.gisC, b.textContent])));
  ok(/1$/.test(chips.buy) && /2$/.test(chips.dup) && /1$/.test(chips.asset) && /1$/.test(chips.link) && /1$/.test(chips.bc), '«شو ناقصها» بعددها: بلا سعر 1 · مكرّر 2 · أصول 1 · مو مربوط 1 · بلا باركود 1 — ' + JSON.stringify(chips));
  ok(!('img' in chips) || /1$/.test(chips.img), 'الكرتونة الفاضية ما بتنعدّ «بلا صورة/باركود» (أصل مو للبيع)');
  await pg.evaluate(() => B.set('700d')); ok(await vis() === 2 && /طلع 2 من 5/.test(await sum()) && /4 قطعة/.test(await sum()), 'بحث بالاسم (حروف صغيرة): ' + await sum());
  await pg.evaluate(() => B.set('٠٦٣٠٣١٠٠١٦١١')); ok(await vis() === 1, 'بحث بالسيريال بأرقام عربية بيلاقي سطر الكاميرا');
  await pg.evaluate(() => B.set('بطاريه')); ok(await vis() === 1, 'التاء المربوطة/الهاء نفس الشي («بطاريه» = «بطارية»)');
  await pg.evaluate(() => B.set('zzz')); ok(await vis() === 0 && /ما في بند/.test(await sum()), 'ما في نتيجة ⇐ رسالة واضحة');
  await pg.evaluate(() => B.clear()); await pg.click('[data-gis-c="dup"]'); ok(await vis() === 2, 'زرّ «مكرّر» بيعرض السطرين بس');
  await pg.click('[data-gis-c="dup"]'); ok(await vis() === 5, 'كبسة تانية بترجّع الكلّ');
  ok(await pg.evaluate(() => document.querySelectorAll('#tb tr').length) === 5, 'عرض بس: ولا بند انشال من الجدول');
  ok(await pg.evaluate(() => B.has(['can700']) && !B.has(['nope'])), 'has(): المسحة بتعرف إذا القطعة بالفاتورة');
  await pg.evaluate(() => B.clear());
  const pre = await pg.evaluate(() => { const e = new CustomEvent('gmt-scan', { detail: { code: 'CAN700' }, cancelable: true }); document.dispatchEvent(e); return e.defaultPrevented; });
  const card = await pg.evaluate(() => { const c = document.querySelector('.gis-card'); return c && { img: c.querySelector('img') && c.querySelector('img').getAttribute('src'), t: c.textContent }; });
  ok(pre && card && /^data:image/.test(card.img) && /Canon 700D/.test(card.t) && /بالفاتورة: 4 قطعة/.test(card.t), 'المسحة (seq 2676): بطاقة المنتج بصورته واسمه وكمّيته بالفاتورة — ' + JSON.stringify(card));
  ok(await pg.evaluate(() => { window.__pc = null; window.GMTProdCard = { open: id => { __pc = id; } }; document.querySelector('[data-gis-pc]').click(); return __pc === 'p1'; }), '«تفاصيل المنتج» من البطاقة بتفتح GMTProdCard للمنتج نفسه (شبكة)');
  await pg.click('[data-gis-hx]'); ok(await pg.evaluate(() => !document.querySelector('.gis-card')), '✕ بتسكّر البطاقة');
  ok(await pg.evaluate(() => { const e = new CustomEvent('gmt-scan', { detail: { code: 'NOTHERE' }, cancelable: true }); document.dispatchEvent(e); return !e.defaultPrevented && !document.querySelector('.gis-card'); }), 'مسحة لقطعة مو بالفاتورة ⇐ ما بتنمسك (بطاقة المسح العادية)');
  ok(!errs.length, 'بلا أخطاء JS ' + errs.join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
