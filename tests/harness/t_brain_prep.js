/* BRAIN-Y03 — «جهّز»: فهم الأمر · مطابقة القطع (الجهاز قبل ملحقه) · رابط صفحة العرض معبّاية بالاسم والكمّيات · بلا أيّ كتابة */
const H = require('./h');
let bad = 0; const ok = (c, t) => { console.log((c ? '✔ ' : '✘ ') + t); if (!c) bad++; };
(async () => {
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, wait: 2000 });
  const writes = []; pg.on('request', r => { if (/rest\/v1\/(?!rpc\/)(products|gmt_quotes|invoices)/.test(r.url()) && r.method() !== 'GET') writes.push(r.method() + ' ' + r.url().slice(-60)); });
  for (const f of ['gmt-suggest.js', 'gmt-brain-prep.js']) if (!await pg.evaluate(f => !!window[f === 'gmt-suggest.js' ? 'GMTSuggest' : 'GMTBrainPrep'], f)) await pg.addScriptTag({ url: f });
  const I = q => pg.evaluate(q => JSON.stringify(GMTBrainPrep.intent(q)), q);
  ok(await I('جهّز عرض سعر لأحمد: R50 و2 بطارية LP-E17') === '{"kind":"quote","name":"أحمد","items":[{"q":1,"term":"R50"},{"q":2,"term":"بطارية LP-E17"}]}', 'اسم + قطع + كمّية');
  ok(await I('حضّر عرض أسعار للزبون أبو علي: بطاريتين وشاحن') === '{"kind":"quote","name":"أبو علي","items":[{"q":2,"term":"بطارية"},{"q":1,"term":"شاحن"}]}', 'المثنّى = 2');
  ok(await I('جهّز سحب من فرع درعا') === '{"kind":"withdraw","branch":"درعا"}' && await I('جهّز مصروف') === '{"kind":"expense"}', 'سحب ومصروف');
  for (const q of ['كيف بعمل عرض سعر', 'اعمل بوست عن الكاميرا', 'جهّز اوردر', 'كم سعر 250D']) ok(await I(q) === 'null', 'مو «جهّز»: ' + q);
  const run = (q, admin) => pg.evaluate(async ([q, admin]) => {
    const P = [{ id: 'c', name: 'كفر سيليكون EOS 250D', price: 15 }, { id: 'b', name: 'Canon 250D body only', price: 550, group_name: 'كاميرات' }, { id: 'k', name: 'Canon 250D مع عدسة 18-55', price: 600, group_name: 'كاميرات' },
      { id: 't', name: 'LP-E17 Battery Copy', price: 25, group_name: 'بطاريات وشواحن' }, { id: 'h', name: 'ES-68 lens hood هود', price: 6, group_name: 'عدسات' }, { id: 'l', name: 'Canon 50mm f/1.8', price: 100, group_name: 'عدسات' }];
    const d = document.createElement('div'); d.id = 'x'; (document.getElementById('x') || { remove() {} }).remove();
    d.innerHTML = await GMTBrainPrep.answer(GMTBrainPrep.intent(q), { admin, products: async () => P, search: (t, l, n) => GMTSuggest.search(t, l, n), branches: async () => [{ key_name: 'daraa', display_name: 'درعا' }, { key_name: 'haleb', display_name: 'حلب' }] }, s => String(s).replace(/</g, '&lt;'));
    document.body.appendChild(d);
    return { text: d.textContent, href: [...d.querySelectorAll('a')].map(a => decodeURIComponent(a.getAttribute('href'))) };
  }, [q, admin !== false]);
  let a = await run('جهّز عرض سعر لأحمد: 250D و2 بطارية LP-E17');
  ok(a.href[0] === 'quote.html?add=b,t*2&name=أحمد' && /\$600/.test(a.text), 'الكاميرا مو الكفر · 2 بطارية · المجموع 600: ' + a.href[0]);
  await pg.selectOption('#x select', 'k');
  ok(await pg.evaluate(() => decodeURIComponent(document.querySelector('#x a').getAttribute('href'))) === 'quote.html?add=k,t*2&name=أحمد' && /650/.test(await pg.textContent('#x [data-gbp-total]')), 'تغيير الاختيار ⇒ الرابط والمجموع');
  a = await run('جهّز عرض سعر زززز'); ok(/ما لقيت/.test(a.text) && !a.href.length, 'ما انلقت ⇒ بلا رابط');
  a = await run('جهّز سحب من فرع درعا'); ok(a.href.join() === 'admin_pos.html?tab=transfers&withdraw=daraa', 'سحب ⇒ خانة درعا');
  a = await run('جهّز سحب من فرع درعا', false); ok(/للإدارة/.test(a.text) && !a.href.length, 'الموظّف ⇒ للإدارة');
  await pg.goto(H.M + '/quote.html?add=b,t*2&name=' + encodeURIComponent('أحمد')).catch(() => {});
  ok(!writes.length, 'ولا كتابة: ' + writes.join());
  ok(!errs.filter(e => !/Failed to load resource/.test(e)).length, 'بلا أخطاء');
  await browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
