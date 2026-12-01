// (ORD-B3 · المالك seq B1242) «السطر تبع الحاله اللي بتقراها من متجر سات نفسه اقراه من المفتي او من بابل»
// نصّ الحالة من موقع الشركة على البطاقة بكلّ المراحل ولكلّ شركة إلها تتبّع — مو بس سات عالطريق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const live = (cls, status, pv) => ({ cls, provider: pv, level: cls === 'road' ? 2 : 3, status, status_at: '21-11-2026 00:00', changed_at: new Date().toISOString(), checked_at: new Date().toISOString(), src: 'cron' });
(async () => {
  await H.seed();
  const base = { phone: '0933000111', product: 'x', qty: 1, price: 10, status: 'shipped', branch: 'haleb', shipped_at: new Date().toISOString() };
  const rows = await H.call('/rest/v1/gmt_orders', [
    Object.assign({}, base, { name: 'زبون مفتي فرع', shipping_company: 'المفتي', tracking_number: '243311', carrier_live: live('branch', 'تم وصول الشحنة إلى الفرع الوجهة', 'mufti') }),
    Object.assign({}, base, { name: 'زبون بابل طريق', shipping_company: 'بابل', tracking_number: 'BB1', carrier_live: live('road', 'الشحنة بالطريق إلى حمص', 'babel') }),
    Object.assign({}, base, { name: 'زبون سات فرع', shipping_company: 'سات', tracking_number: 'SAT9', carrier_live: live('branch', 'وصلت مدينتك — المندوب بيتواصل', 'sat') }),
    Object.assign({}, base, { name: 'زبون هافال', shipping_company: 'هافال', tracking_number: '55' }),
  ]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 4500 });
  const r = await pg.evaluate(ids => ids.map(id => { const o = orders.find(x => x.id == id); const d = document.createElement('div'); d.innerHTML = carrierChipHTML(o); const l = d.querySelector('[data-carrier-line]'), full = d.querySelector('[data-carrier-full]');
    return { line: l ? l.textContent.trim() : '', full: !!full, txt: d.textContent.replace(/\s+/g, ' ') }; }), rows.map(x => x.id));
  ok(/حالة الشحنة عند المفتي: تم وصول الشحنة إلى الفرع الوجهة/.test(r[0].line) && /21-11-2026/.test(r[0].line), 'المفتي بعد الوصول للفرع: سطر الحالة بنصّ المفتي وتاريخه: ' + r[0].line);
  ok(r[1].full && /الشحنة بالطريق إلى حمص/.test(r[1].txt), 'بابل عالطريق: الشريط الكامل بنصّ بابل');
  ok(/حالة الشحنة عند سات: وصلت مدينتك/.test(r[2].line), 'سات بعد الوصول: نفس السطر');
  ok(!r[3].line, 'هافال (بلا تتبّع): بلا سطر');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
