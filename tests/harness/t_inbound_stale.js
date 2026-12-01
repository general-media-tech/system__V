// (B1273 · شبكة تأثيرات مركز الشحن ⑤) شحنة جاية بالطريق وحالتها ما تغيّرت عند الشركة من ٤٨ ساعة ⇐ تنبيه بالمربّع فوق + عالبطاقة
//  والشحنة اللي تحرّكت اليوم ⇐ بلا تنبيه
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const old = new Date(Date.now() - 4 * 86400000).toISOString(), now = new Date().toISOString();
  const base = { inv_type: 'instant', status: 'transit', currency: 'USD', items_snapshot: [], total_qty: 1, items_count: 1, total_amount: 10, cash_payment: 10, inv_date: '2026-11-25', dest_branch: 'haleb', shipping_company: 'هافال' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7801, inv_number: 'PO-ST-OLD', supplier: 'راكدة', tracking_number: '11', carrier_live: { cls: 'road', provider: 'mufti', status: 'بالطريق', changed_at: old } }),
    Object.assign({}, base, { id: 7802, inv_number: 'PO-ST-NEW', supplier: 'تحرّكت', tracking_number: '12', carrier_live: { cls: 'road', provider: 'mufti', status: 'بالطريق', changed_at: now } })]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  const box = await pg.evaluate(() => document.getElementById('inbound-strip').innerText);
  ok(/1 شحنة جاية ما تحرّكت عند الشركة من ٤٨ ساعة/.test(box), '① المربّع فوق: «⚠️ 1 شحنة جاية ما تحرّكت من ٤٨ ساعة»');
  await pg.evaluate(() => switchTab('inbound')); await sleep(800);
  const r = await pg.evaluate(() => ({ old: !!document.querySelector('[data-inbound-card="7801"] [data-inbound-stale]'), nw: !!document.querySelector('[data-inbound-card="7802"] [data-inbound-stale]'), t: (document.querySelector('[data-inbound-card="7801"] [data-inbound-stale]') || {}).innerText || '' }));
  ok(r.old && !r.nw && /4 يوم/.test(r.t), '② عالبطاقة الراكدة بس «ما تحرّكت من 4 يوم»: ' + JSON.stringify(r));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
