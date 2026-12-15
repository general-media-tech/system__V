// (B1869) أوردرات: الرجوع لنفس المكان بعد ما التطبيق راح بالخلفية — المرحلة · البحث · الفلتر · التمرير · الأوردر المفتوح · خلال ساعتين · وإذا سكّر المالك النافذة ما ترجع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const KEY = 'gmt_orders_resume';
(async () => {
  await H.seed();
  const rows = [];
  for (let i = 0; i < 30; i++) rows.push({ name: 'زبون ' + i, phone: '09330' + String(10000 + i), product: 'منتج ' + i, qty: 1, price: 10 + i, collect_amount: 10 + i, status: i % 2 ? 'shipped' : 'pending', branch: 'حلب', address: 'حلب · حي ' + i });
  const created = await H.call('/rest/v1/gmt_orders', rows);
  const targetId = created[3].id;
  const boot = async (preset) => {
    const r = await H.open('orders.html', { init: H.ADMIN_INIT + (preset ? `;try{localStorage.setItem('${KEY}',${JSON.stringify(JSON.stringify(preset))})}catch(_){}` : ''), w: 390, h: 800, mobile: true, wait: 4000 });
    await r.pg.waitForFunction(() => typeof orders !== 'undefined' && orders.length >= 30 && document.querySelectorAll('.order-card').length, null, { timeout: 20000 });
    await r.pg.waitForTimeout(1500);
    return r;
  };
  // ① حفظ: tab + بحث + تمرير + نافذة تعديل مفتوحة
  let { browser, pg, errs } = await boot();
  await pg.evaluate(id => { switchTab('pending'); document.getElementById('searchInput').value = 'زبون'; render(); openEditModal(id); }, targetId);
  await pg.waitForTimeout(500);
  await pg.evaluate(() => { document.body.style.minHeight = '4000px'; window.scrollTo(0, 600); });
  await pg.waitForTimeout(300);
  await pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  let st = await pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  ok(st && st.tab === 'pending' && st.q === 'زبون' && st.y >= 500 && st.open && st.open.k === 'edit' && String(st.open.id) === String(targetId), '① اللقطة انحفظت (مرحلة+بحث+تمرير+أوردر مفتوح): ' + JSON.stringify(st));
  await browser.close();
  // ② استرجاع من لقطة (خلال ساعتين)
  const snap = { at: Date.now() - 600000, tab: 'pending', q: 'زبون', y: 500, open: { k: 'edit', id: targetId }, co: '', br: '', sb: '', tr: '' };
  ({ browser, pg, errs } = await boot(snap));
  await pg.evaluate(() => { document.body.style.minHeight = '4000px'; });
  await pg.waitForTimeout(1500);
  const rs = await pg.evaluate(() => ({ tab: currentTab, q: document.getElementById('searchInput').value, y: window.scrollY, edit: !document.getElementById('editModal').classList.contains('hidden'), eid: document.getElementById('edit-id').value }));
  ok(rs.tab === 'pending' && rs.q === 'زبون', '② المرحلة ونصّ البحث انرجعوا: ' + JSON.stringify(rs));
  ok(rs.edit && String(rs.eid) === String(targetId), '② نافذة الأوردر المفتوح انفتحت لحالها');
  ok(rs.y >= 300, '② التمرير رجع (' + rs.y + ')');
  // ③ إغلاق صريح ⇒ ما بترجع تفتح النافذة
  await pg.evaluate(() => { closeModal('editModal'); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  st = await pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  ok(st && st.open === null && st.tab === 'pending', '③ بعد الإغلاق الصريح اللقطة بلا أوردر مفتوح (والمرحلة بتضلّ)');
  await browser.close();
  // ④ أقدم من ساعتين ⇒ ما بيرجع + بيتمسح
  ({ browser, pg, errs } = await boot({ at: Date.now() - 3 * 3600000, tab: 'shipped', q: 'x', y: 500, open: null }));
  const old = await pg.evaluate(k => ({ tab: currentTab, q: document.getElementById('searchInput').value, k: localStorage.getItem(k) }), KEY);
  ok(old.tab === 'all' && old.q === '' && old.k === null, '④ لقطة أقدم من ساعتين ⇒ ما بترجع وبتنمسح');
  // ⑤ الحالة العادية (كلّ شي افتراضي) ⇒ ما في لقطة
  await pg.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  ok(await pg.evaluate(k => localStorage.getItem(k) === null, KEY), '⑤ حالة افتراضية ⇒ ما بنخزّن شي');
  const jsErr = errs.filter(e => !/Failed to load resource/.test(e)); ok(!jsErr.length, 'بلا أخطاء JS ' + jsErr.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
