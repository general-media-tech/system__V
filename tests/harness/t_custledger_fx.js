// (seq 2087) دفتر الزبون — سند القبض بالليرة: تحت المبلغ «≈ $X بالدولار» فوراً (بسعر الإدارة اليوم، أو بالسعر المكتوب)
// وبالدولار ما بيطلع شي · الحفظ بيحفظ الليرة والسعر متل ما هو
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', [{ id: 1, pair: 'USD/SYP', source: 'manual', raw: 150, proposed: 150, approved: 150, status: 'approved', decided_by: 'الأدمن', decided_at: '2026-12-20T09:00:00+00:00', fetched_at: '2026-12-20T09:00:00+00:00' }]);
  const { browser, pg } = await H.open('admin_pos.html?tab=customers', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.waitForFunction(() => window.GMTCustLedger && window.GMTFx && window.GMTAsk, null, { timeout: 9000 }).catch(() => {});
  await pg.evaluate(() => GMTFx.ready);
  pg.evaluate(() => { window._rc = GMTCustLedger.addReceipt({ id: 'c-fx-1', name: 'زبون الليرة', phone: '0999' }, 'aleppo'); });
  await pg.waitForFunction(() => document.querySelector('#gcl-rc-cur'), null, { timeout: 6000 }).catch(() => {});
  const amt = await pg.$('[data-fx-usd-hint="#gcl-rc-cur"]');
  ok(!!amt, 'خانة المبلغ مربوطة بالعملة والسعر');
  const lbl = await pg.evaluate(() => [...document.querySelectorAll('.gmtask-lb')].map(x => x.textContent).join(' | '));
  ok(/سعر الإدارة اليوم 150/.test(lbl), 'تسمية السعر: «فاضي = سعر الإدارة اليوم 150» ' + lbl.slice(0, 160));
  await pg.selectOption('#gcl-rc-cur', 'SYP');
  await amt.type('30000');
  const hint = () => pg.evaluate(() => { const o = document.querySelector('[data-fx-usd-hint="#gcl-rc-cur"]').nextElementSibling; return o && o.hasAttribute('data-fx-usd-out') ? o.textContent : ''; });
  let h = await hint();
  ok(/≈ \$200\.00 بالدولار/.test(h), '30,000 S.P بسعر 150 ⇒ «≈ $200.00 بالدولار» ' + JSON.stringify(h));
  await pg.type('#gcl-rc-rate', '120'); await pg.waitForTimeout(100);
  h = await hint();
  ok(/≈ \$250\.00/.test(h), 'كتبت سعر 120 ⇒ «≈ $250.00» ' + JSON.stringify(h));
  await pg.selectOption('#gcl-rc-cur', 'USD'); await pg.waitForTimeout(100);
  h = await hint();
  ok(h === '', 'بالدولار ما بيطلع تلميح ' + JSON.stringify(h));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
