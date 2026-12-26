// (seq 2850) فتح الأوردرات كان يعيد بناء كلّ البطاقات كذا مرّة: رسم الخلفية (شحنات · حجوزات · تحصيل) بيخلّي البطاقات محلّها ويحدّث العدّادات بس،
// وأيّ تغيير حقيقي (أوردر · تبويب · فلتر) بيرسم كامل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const old = new Date(Date.now() - 12 * 864e5).toISOString(), st = ['pending', 'prepared', 'shipped', 'delivered'];
  await H.call('/rest/v1/gmt_orders', Array.from({ length: 160 }, (_, i) => ({ name: 'زبون ' + i, phone: '09330' + (10000 + i), product: 'منتج ' + i, qty: 1, price: 20 + i, status: st[i % 4], branch: 'حلب', shipping_company: ['شركة المفتي', 'المفتي للشحن', 'سات'][i % 3], address: 'دمشق', created_at: old, shipped_at: old })));
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 9000 });
  const mark = () => pg.evaluate(() => document.querySelectorAll('#list-pending .order-card').forEach(c => { c.dataset.mk = '1'; }));
  const kept = () => pg.evaluate(() => { const a = [...document.querySelectorAll('#list-pending .order-card')]; return [a.length, a.filter(c => c.dataset.mk).length]; });
  await pg.evaluate(() => { render(); }); await mark(); let k = await kept(); ok(k[0] > 0 && k[0] === k[1], 'في بطاقات للتجربة: ' + k);
  await pg.evaluate(() => { reservations = [{ id: 1, status: 'reserved', created_at: new Date().toISOString() }]; renderBg(); });
  k = await kept(); ok(k[0] > 0 && k[0] === k[1], 'رسم الخلفية ⇒ البطاقات نفسها ضلّت محلّها: ' + k);
  ok(await pg.evaluate(() => /(^|\D)1(\D|$)/.test(document.getElementById('kind-res').textContent)), 'وعدّاد الحجوزات تحدّث');
  /* الباقي مع النزول بيضلّ يكمّل بعد رسم الخلفية */
  const more = await pg.evaluate(async () => { const l = document.getElementById('list-pending'), a = l.querySelectorAll('.order-card').length; const m = l.querySelector('[data-cards-more]'); if (m) m.scrollIntoView(); await new Promise(r => setTimeout(r, 900)); return [a, l.querySelectorAll('.order-card').length, !!m]; });
  ok(more[2] && more[1] > more[0], 'والباقي بيكمّل مع النزول بعد رسم الخلفية: ' + more);
  /* تغيير حقيقي قبل رسم الخلفية بتبويب تاني ⇒ كامل */
  await pg.evaluate(() => { const o = orders.find(x => x.status === 'pending'); o.name = 'اسم جديد'; render(); });
  k = await kept(); ok(k[1] === 0 && await pg.evaluate(() => /اسم جديد/.test(document.getElementById('list-pending').textContent)), 'أوردر تغيّر ⇒ رسم كامل والاسم الجديد مبيّن');
  await mark(); await pg.evaluate(() => { currentTab = 'pending'; renderBg(); }); k = await kept(); ok(k[1] === 0, 'التبويب تغيّر ⇒ رسم الخلفية بيرسم كامل');
  await pg.evaluate(() => { currentTab = 'all'; render(); }); await mark(); await pg.evaluate(() => { orders = orders.slice(); renderBg(); }); k = await kept(); ok(k[1] === 0, 'قائمة جديدة من القاعدة ⇒ كامل');
  /* «بدّو تدخّل»: العدد على الزرّ = البطاقات جوّا */
  const n = await pg.evaluate(() => Number((document.getElementById('tab-stuck').textContent.match(/\d+/) || [0])[0]));
  await pg.evaluate(() => setOrdKind('stuck')); await pg.waitForTimeout(500);
  const c = await pg.evaluate(() => [document.querySelectorAll('#list-stuck .order-card').length, document.querySelectorAll('#list-stuck [data-stuck-group] ').length, (document.getElementById('list-stuck').textContent.match(/زبون \d+/) || [''])[0]]);
  ok(n > 0 && c[0] === n && c[1] > 0 && c[2], '«بدّو تدخّل»: الزرّ ' + n + ' = البطاقات ' + c[0] + ' وفيها أسماء');
  /* تنضيف اسم الشركة: نفس الجواب قبل الحفظ وبعده */
  ok(await pg.evaluate(() => { const f = GMTOffices.canonCompany, a = ['شركة المفتي', 'المفتي للشحن', 'سات', 'SAT', 'شركة غريبة', '', null]; const x = a.map(f), y = a.map(f); return JSON.stringify(x) === JSON.stringify(y) && x[0] === 'المفتي' && x[1] === 'المفتي' && x[3] === 'سات' && x[4] === 'شركة غريبة'; }), 'أسماء الشركات بتطلع صحّ، أوّل مرّة وتاني مرّة');
  const real = errs.filter(e => !/favicon|404|400|406|status of|net::ERR/.test(e)); ok(!real.length, 'بلا أخطاء ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
