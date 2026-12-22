// (TASK-0384 · CAT-F03/F04 · المالك س1170 «الاشياء اللي مكتوبه … فقط ارقام وحروف … عرّفها»)
//  ① تغيير الاسم لحروف وأرقام بلا أيّ عربي (لا بالاسم ولا بالأسماء الأخرى) ⇒ يُمنع الحفظ برسالة
//  ② نفس المنتج بلا عربي وتعديل السعر بس ⇒ يُحفظ مع تنبيه (ما بيوقف الشغل)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const inv = id => H.call('/rest/v1/products?id=eq.' + id + '&select=*', undefined, 'GET').then(r => r[0]);
(async () => {
  const { prods } = await H.seed();
  const A = prods[0];
  await H.call('/rest/v1/products?id=eq.' + A.id, { name: 'M777', alt_names: '', price: 50 }, 'PATCH');
  const { browser, pg, errs } = await H.open('inventory.html', { w: 390, h: 844, mobile: true, wait: 5000, init: H.ADMIN_INIT });
  const save = async () => {
    await pg.evaluate(() => { document.querySelector('#gmt-pe [data-pe-msg]').textContent = ''; document.querySelector('#gmt-pe [data-pe-save]').click(); });
    await pg.waitForFunction(() => /✅|❌/.test((document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
    return pg.evaluate(() => (document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || '');
  };
  await pg.evaluate(id => invOpenFullEdit(id), A.id);
  await pg.waitForSelector('#gmt-pe [data-pe-save]', { timeout: 10000 }).catch(() => {});
  // ①
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-f="name"]'); i.value = 'M888'; i.dispatchEvent(new Event('input')); });
  const m1 = await save(), a1 = await inv(A.id);
  ok(/أضف اسماً عربياً/.test(m1) && a1.name === 'M777', '① اسم حروف وأرقام بلا عربي ⇒ ممنوع والاسم ما تغيّر: ' + m1.slice(0, 50));
  // ② رجّع الاسم وعدّل السعر بس
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-f="name"]'); i.value = 'M777'; i.dispatchEvent(new Event('input'));
    const p = document.querySelector('#gmt-pe [data-f="price"]'); p.value = '55'; p.dispatchEvent(new Event('input')); });
  const m2 = await save(), a2 = await inv(A.id);
  ok(/حُفظ في الجرد/.test(m2) && /بلا اسم عربي/.test(m2) && Number(a2.price) === 55, '② تعديل السعر ⇒ يُحفظ مع تنبيه «بلا اسم عربي»: ' + m2.slice(0, 70));
  // ③ اسم بالحروف بس مع تعريف عربي بالأسماء الأخرى ⇒ مسموح
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-f="name"]'); i.value = 'M999'; i.dispatchEvent(new Event('input'));
    const t = document.querySelector('#gmt-pe [data-f="alt_names"]'); t.value = 'بانيل إضاءة ليد M999'; t.dispatchEvent(new Event('input')); });
  const m3 = await save(), a3 = await inv(A.id);
  ok(/حُفظ في الجرد/.test(m3) && !/بلا اسم عربي/.test(m3) && a3.name === 'M999', '③ الاسم لاتيني والتعريف العربي بالأسماء الأخرى ⇒ يُحفظ بلا تنبيه: ' + m3.slice(0, 70) + ' · ' + a3.name + ' · ' + a3.alt_names);
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
