// (B1866/B1867) سطر ملاحظات ظاهر بنافذة «طلب جديد» (نفس عمود notes) + الملاحظة بيّنة على بطاقة الأوردر (مهروبة · بلا سطور النظام الآلية)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون ملاحظة', phone: '0933000111', product: 'كاميرا', qty: 1, price: 100, collect_amount: 100, status: 'pending', branch: 'حلب', address: 'حلب · الجميلية', notes: 'تسليم بعد العصر <b>x</b>\nتم إنشاء هذا الأوردر بواسطة: موظف\nأجور شحن مضافة على التحصيل: $2' },
    { name: 'زبون بلا ملاحظة', phone: '0933000222', product: 'عدسة', qty: 1, price: 50, collect_amount: 50, status: 'pending', branch: 'حلب', address: 'حلب', notes: 'تم إنشاء هذا الأوردر بواسطة: موظف' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  await pg.waitForFunction(() => typeof orders !== 'undefined' && orders.length >= 2 && document.querySelectorAll('.order-card').length >= 2, null, { timeout: 20000 });
  // B1867: البطاقة
  const cards = await pg.evaluate(() => [...document.querySelectorAll('.order-card')].map(c => ({ t: c.innerText, n: (c.querySelector('[data-order-note]') || {}).innerText || null, html: (c.querySelector('[data-order-note]') || {}).innerHTML || '' })));
  const c1 = cards.find(c => /زبون ملاحظة/.test(c.t)), c2 = cards.find(c => /زبون بلا ملاحظة/.test(c.t));
  ok(c1 && /ملاحظة: تسليم بعد العصر/.test(c1.n || ''), 'B1867 البطاقة بتعرض «📝 ملاحظة: …» ظاهرة: ' + JSON.stringify(c1 && c1.n));
  ok(c1 && !/<b>/.test(c1.html) && /&lt;b&gt;/.test(c1.html), 'الملاحظة مهروبة (لا HTML حيّ)');
  ok(c1 && !/تم إنشاء هذا الأوردر/.test(c1.n) && !/أجور شحن/.test(c1.n), 'سطور النظام الآلية (المنشئ/الشحن) ما بتزحم السطر');
  ok(c2 && c2.n === null, 'أوردر ملاحظته آلية بس ⇒ بلا سطر ملاحظة');
  // B1866: الحقل ظاهر + بيتحفظ بعمود notes
  const vis = await pg.evaluate(() => { const e = document.getElementById('in-notes'); return !!e && !e.hidden && e.getAttribute('aria-hidden') !== 'true'; });
  ok(vis, 'B1866 حقل الملاحظات بنموذج «طلب جديد» مو مخفي');
  await pg.evaluate(() => { try { const f = document.getElementById('in-notes').closest('form'); window.__f = f; } catch (_) {} });
  const sub = await pg.evaluate(async () => {
    window.blockIfUnconfirmed = () => false; window.checkPhoneBeforeSave = () => true; window.askOldOrNewAddress = async () => 'new'; window.getItemsFromModal = () => [{ name: 'كاميرا', qty: 1, price: 75 }];
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    set('in-name', 'زبون جديد'); set('in-phone', '0944123456'); set('in-addr', 'دمشق · المزة'); set('in-price', '75'); set('in-notes', 'ملاحظة من النموذج');
    const f = document.getElementById('in-notes').closest('form');
    f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await new Promise(r => setTimeout(r, 2500));
    return typeof f.onsubmit;
  });
  const d = await H.call('/__dump', undefined, 'GET');
  const mine = (d.gmt_orders || []).find(o => o.name === 'زبون جديد');
  ok(!!mine && /ملاحظة من النموذج/.test(mine.notes || ''), 'B1866 الملاحظة انحفظت بعمود notes: ' + JSON.stringify(mine ? mine.notes : sub));
  const jsErr = errs.filter(e => !/Failed to load resource/.test(e)); ok(!jsErr.length, 'بلا أخطاء JS ' + jsErr.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
