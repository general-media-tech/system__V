// (seq B1272) ① «لازم نستلمها» تبويباتها متل الأوردرات + صفّ المراحل (وصلت · على الطريق · بانتظار الشحن) بيفلتر المشتريات والنقل والمرتجعات
//  ② لمّا توصل شحنة ⇐ تنبيه بالصفحة (مرّة وحدة لكلّ شحنة) · ③ مربّعات أعلى الأوردرات بتنضغط متل الجرد: المرحلة ⇐ تبويبها · الفرع ⇐ فلتر الفرع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { inv_type: 'instant', status: 'transit', currency: 'USD', items_snapshot: [], total_qty: 1, items_count: 1, total_amount: 10, cash_payment: 10, inv_date: '2026-11-30', dest_branch: 'haleb' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7701, inv_number: 'PO-S-ARR', supplier: 'وصل', shipping_company: 'هافال', tracking_number: '1', carrier_live: { cls: 'branch', provider: 'mufti', status: 'وصلت' } }),
    Object.assign({}, base, { id: 7702, inv_number: 'PO-S-ROAD', supplier: 'بالطريق', shipping_company: 'هافال', tracking_number: '2' }),
    Object.assign({}, base, { id: 7703, inv_number: 'PO-S-WAIT', supplier: 'لسّا' })]);
  const ob = { phone: '0933000999', product: 'x', qty: 1, price: 10, branch: 'حلب', status: 'shipped', shipping_company: 'المفتي', shipped_at: new Date().toISOString() };
  await H.call('/rest/v1/gmt_orders', [Object.assign({ name: 'مرتجع واصل للمكتب', tracking_number: '9301', return_info: { stage: 'arrived', reason: 'رفض', at: new Date().toISOString() } }, ob),
    Object.assign({ name: 'زبون عادي بالطريق', tracking_number: '9302' }, ob), Object.assign({}, ob, { name: 'زبون درعا', tracking_number: '9303', branch: 'درعا' })]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 100 });
  await pg.addInitScript(() => { window.__toasts = []; const t = setInterval(() => { if (typeof window.showToast === 'function' && !window.showToast.__w) { const o = window.showToast; window.showToast = function (m) { window.__toasts.push(String(m)); return o.apply(this, arguments); }; window.showToast.__w = 1; clearInterval(t); } }, 50); try { localStorage.removeItem('gmt_inbound_arrived_seen'); } catch (_) {} });
  await pg.reload(); await sleep(10000);
  const t1 = await pg.evaluate(() => window.__toasts.filter(x => /لازم نستلمها/.test(x)));
  ok(t1.length === 1 && /PO-S-ARR/.test(t1[0]), '② تنبيه بالصفحة لمّا توصل شحنة: ' + JSON.stringify(t1));
  await pg.evaluate(() => GMTInbound.notifyNew()); await sleep(300);
  ok((await pg.evaluate(() => window.__toasts.filter(x => /لازم نستلمها/.test(x)).length)) === 1, '② مرّة وحدة بس لكلّ شحنة');
  await pg.evaluate(() => switchTab('inbound')); await sleep(800);
  const st = await pg.evaluate(() => [...document.querySelectorAll('#inbound-head [data-in-stage]')].map(b => b.getAttribute('data-in-stage') + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
  ok(st.length === 5 && /^done:/.test(st[4]) && /arr:.*2/.test(st[1]) && /road:.*1/.test(st[2]) && /wait:.*1/.test(st[3]), '① صفّ المراحل بعدّاداته (وصلت 2 = مشتريات + مرتجع · على الطريق 1 · بانتظار الشحن 1 · + «✅ استلمناها» ORD-F40): ' + JSON.stringify(st));
  ok(await pg.evaluate(() => /bg-dark/.test(document.querySelector('[data-in-sub="all"]').className) && /rounded-xl text-sm/.test(document.querySelector('[data-in-sub="all"]').className)), '① شكل التبويبات متل تبويبات الأوردرات');
  await pg.evaluate(() => document.querySelector('[data-in-stage="arr"]').click()); await sleep(600);
  const v = await pg.evaluate(() => ({ arr: document.getElementById('list-in-arr').style.display !== 'none' && /PO-S-ARR/.test(document.getElementById('list-in-arr').innerText), road: document.getElementById('list-in-road').style.display === 'none', wait: document.getElementById('list-in-wait').style.display === 'none', retArr: document.getElementById('list-ret-arrived').style.display !== 'none', retTr: document.getElementById('list-ret-transit').style.display === 'none' }));
  ok(v.arr && v.road && v.wait && v.retArr && v.retTr, '① «📍 وصلت» ⇐ الواصل بس (مشتريات + مرتجعات): ' + JSON.stringify(v));
  await pg.evaluate(() => { document.querySelector('[data-in-stage="all"]').click(); switchTab('all'); }); await sleep(500);
  // ③ المربّعات فوق
  await pg.evaluate(() => { const d = document.getElementById('stats-detail'); if (d) d.classList.remove('hidden'); document.querySelector('[data-stat-tab="shipped"]').click(); }); await sleep(600);
  ok(await pg.evaluate(() => currentTab === 'shipped'), '③ ضغط مربّع «في الطريق» ⇐ تبويب في الطريق');
  await pg.evaluate(() => document.querySelector('[data-stat-tab="shipped"]').click()); await sleep(400);
  ok(await pg.evaluate(() => currentTab === 'all'), '③ ضغطة تانية ⇐ رجع «الكل»');
  await pg.evaluate(() => { const b = document.querySelector('[data-stat-br="درعا"]'); b && b.click(); }); await sleep(600);
  const fb = await pg.evaluate(() => ({ v: document.getElementById('filter-branch').value, cards: [...document.querySelectorAll('[data-stat-br]')].map(b => b.getAttribute('data-stat-br')) }));
  ok(fb.v === 'درعا', '③ ضغط مربّع «درعا» ⇐ فلتر الفرع درعا: ' + JSON.stringify(fb));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
