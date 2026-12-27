// (C2540) شحنة بالطريق عدّت موعد وصولها ⇐ شارة «⏰ متأخّرة N يوم» على بطاقتها (والواصلة/اللي موعدها جاي بلا شارة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [
    { inv_number: 'EU-LATE-1', inv_type: 'germany', supplier: 'متأخّر', inv_date: d(-60), eta_date: d(-8), status: 'transit', items_snapshot: [] },
    { inv_number: 'EU-SOON-1', inv_type: 'germany', supplier: 'جاي', inv_date: d(-5), eta_date: d(10), status: 'transit', items_snapshot: [] },
    { inv_number: 'EU-DONE-1', inv_type: 'germany', supplier: 'واصل', inv_date: d(-60), eta_date: d(-8), status: 'arrived', transferred: true, items_snapshot: [] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  const r = await pg.evaluate(() => { const cards = [...document.querySelectorAll('h4')]; const f = n => { const h = cards.find(x => x.parentElement.parentElement.textContent.includes(n)); const c = h && h.closest('[class*="rounded"]'); return c ? ((c.querySelector('[data-eta-late]') || {}).textContent || '') : null; }; return { late: f('EU-LATE-1'), soon: f('EU-SOON-1'), done: f('EU-DONE-1') }; });
  ok(r.late !== null && /متأخّرة 8 يوم/.test(r.late), 'بالطريق وعدّت موعدها بـ8 أيّام ⇐ «⏰ متأخّرة 8 يوم»: ' + r.late);
  ok(r.soon === '' , 'موعدها جاي ⇐ بلا شارة');
  ok(r.done === '' || r.done === null, 'واصلة ⇐ بلا شارة');
  const real = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
