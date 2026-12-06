// (POS-D04 · seq A1380) لوحة عروض الأسعار «المطلوب منك»: مفتوحة · بدها متابعة · ⏰ خلصت صلاحيتها · نسبة التحويل آخر ٣٠ يوم
//  ① العرض المفتوح اللي خلصت صلاحيته (تاريخه + أيّام الصلاحية < اليوم) ⇐ «⏰ خلصت صلاحيته من N يوم» + فلتره · المحوّل/الخسران مو منتهي
//  ② الشارة بالصفحة: «📅 بدّو متابعة · ⏰ خلصت صلاحيته» · وبتفتح الفلتر الصح
//  ③ «📈 تحويل آخر ٣٠ يوم» = المحوّل ÷ اللي انعمل بالفترة (القديم برّا الفترة ما بينحسب)
//  ④ الترتيب: متابعة اليوم ثمّ المنتهي ثمّ الباقي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
(async () => {
  await H.seed();
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset()); const T = today.toISOString().slice(0, 10);
  await H.call('/rest/v1/gmt_quotes', [
    { ref: 'Q-EXP', status: 'open', customer_name: 'زبون منتهي', created_at: ago(12), valid_days: 7, total: 100, items: [{ name: 'كاميرا', qty: 1 }] },
    { ref: 'Q-DUE', status: 'sent', customer_name: 'زبون متابعة', created_at: ago(2), valid_days: 7, follow_up_at: T, total: 50, items: [] },
    { ref: 'Q-NEW', status: 'open', customer_name: 'زبون جديد', created_at: ago(1), valid_days: 7, total: 30, items: [] },
    { ref: 'Q-CNV', status: 'converted', customer_name: 'زبون اشترى', created_at: ago(20), valid_days: 7, total: 200, items: [] },
    { ref: 'Q-LST', status: 'lost', customer_name: 'زبون راح', created_at: ago(15), valid_days: 3, total: 80, items: [] },
    { ref: 'Q-OLD', status: 'converted', customer_name: 'قديم', created_at: ago(60), valid_days: 7, total: 999, items: [] }]);
  const { browser, pg, errs } = await H.open('quote.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3500 });
  await sleep(800);
  const badge = await pg.evaluate(() => { const b = document.getElementById('q-due'); return b && b.style.display !== 'none' ? b.textContent : ''; });
  ok(/1 عرض بدّو متابعة/.test(badge) && /1 عرض خلصت صلاحيته/.test(badge), '② الشارة: ' + badge);
  await pg.click('#q-due'); await sleep(1200);
  const onDue = await pg.evaluate(() => (document.querySelector('#q-list-f .chip.on') || {}).dataset.f);
  ok(onDue === 'due', '② الشارة بتفتح «بدها متابعة» أوّلاً: ' + onDue);
  const st = await pg.evaluate(() => document.getElementById('q-stats').innerText.replace(/\s+/g, ' '));
  ok(/مفتوحة 3/.test(st) && /بدها متابعة 1/.test(st) && /خلصت صلاحيتها 1/.test(st) && /تحويل آخر ٣٠ يوم: 20٪ \(1 من 5 · \$200\.00\)/.test(st), '③ الشريط + نسبة التحويل (١ من ٥ — القديم برّا): ' + st);
  await pg.click('#q-stats [data-qs="expired"]'); await sleep(400);
  const ex = await pg.evaluate(() => [...document.querySelectorAll('#q-list-b [data-qref]')].map(e => e.dataset.qref + ':' + (e.querySelector('[data-q-exp]') ? e.querySelector('[data-q-exp]').textContent.slice(0, 30) : '')));
  ok(ex.length === 1 && /^Q-EXP:⏰ خلصت صلاحيته من 5 يوم/.test(ex[0]), '① فلتر «⏰ خلصت صلاحيتها» ⇐ بس المنتهي ومن كم يوم: ' + JSON.stringify(ex));
  await pg.click('#q-list-f .chip[data-f="active"]'); await sleep(400);
  const order = await pg.evaluate(() => [...document.querySelectorAll('#q-list-b [data-qref]')].map(e => e.dataset.qref));
  ok(JSON.stringify(order.slice(0, 2)) === '["Q-DUE","Q-EXP"]' && order.length === 3, '④ «المطلوب منك» أوّلاً: ' + JSON.stringify(order));
  const real = errs.filter(e => !/favicon|404|400|406|409|503|Failed to load|Failed to fetch|net::ERR/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
