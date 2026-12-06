// (INV-F05 · SH-F12 · seq A1366) «بالطريق» (in_transit) — كتابة شرطيّة من مسار واحد
//  ① نقلتين لنفس المنتج بنفس اللحظة ⇐ الاتنين بينجمعوا (كانت وحدة بتمسح التانية)
//  ② وصول/إلغاء (سالب) بنفس اللحظة مع إرسال ⇐ الحساب صحيح وما بينزل تحت الصفر
//  ③ صيد النمط: ولا مكان بيكتب in_transit مباشرة غير gmt-stock.js (المفتّش العميق بيجرّب على منتج اختبار بس)
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  const ROOT = path.join(__dirname, '../..'), bad = [];
  fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f) && !/^gmt-(stock|deep-inspector)\.js$/.test(f)).forEach(f => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (/(sbFetch|sb|rest|fetch)\(\s*['"`]PATCH['"`][^\n]*in_transit|method:\s*'PATCH'[^\n]*in_transit|\{\s*in_transit\s*:\s*(nt|newTransit|\{\s*\.\.\.cur)/.test(s)) bad.push(f);
  });
  ok(!bad.length, '③ ولا صفحة بتكتب «بالطريق» مباشرة (كلّه عبر GMTStock.transit): ' + bad.join(','));
  await H.seed();
  await H.call('/__opts', { touch_updated: ['products'] });
  const [p] = await H.call('/rest/v1/products', [{ name: 'Transit Race Cam', barcode: '6291000000991', price: 10, haleb: 5, in_transit: { homs: 2 }, updated_at: '2026-12-01T10:00:00.000000+00:00' }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  await pg.waitForFunction(() => !!(window.GMTStock && GMTStock.transit), null, { timeout: 10000 });
  const r1 = await pg.evaluate(id => Promise.all([GMTStock.transit(id, 'homs', 3), GMTStock.transit(id, 'homs', 4), GMTStock.transit(id, 'daraa', 1)]), p.id);
  let [row] = await get('products', 'id=eq.' + p.id);
  ok(r1.every(x => x.ok) && row.in_transit.homs === 9 && row.in_transit.daraa === 1, '① ٣ نقلات بنفس اللحظة ⇐ كلّها انجمعت (حمص ٢+٣+٤=٩ · درعا ١): ' + JSON.stringify({ it: row.in_transit, tries: r1.map(x => x.tries) }));
  const r2 = await pg.evaluate(id => Promise.all([GMTStock.transit(id, 'homs', -5), GMTStock.transit(id, 'homs', 2), GMTStock.transit(id, 'daraa', -4)]), p.id);
  [row] = await get('products', 'id=eq.' + p.id);
  ok(r2.every(x => x.ok) && row.in_transit.homs === 6 && row.in_transit.daraa === 0, '② وصول وإرسال بنفس اللحظة ⇐ حمص ٦ · درعا ما نزلت تحت الصفر: ' + JSON.stringify(row.in_transit));
  const r3 = await pg.evaluate(() => GMTStock.transit('no-such-id', 'homs', 1));
  ok(!r3.ok && /غير موجود/.test(r3.error || ''), '② منتج مو موجود ⇐ خطأ واضح مو نجاح كاذب: ' + JSON.stringify(r3));
  const real = errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
