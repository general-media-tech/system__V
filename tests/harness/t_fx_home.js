// (seq 2078) بطاقة سعر الصرف بالرئيسية (أدمن): السعر المعتمد + السوق بسهم ونسبة + خطّ القراءات + المقترح المعلّق · الموظّف ما بيشوفها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', [
    { id: 1, pair: 'USD/SYP', source: 'sp-today', raw: 138, proposed: 140, approved: 140, status: 'approved', decided_by: 'الأدمن', decided_at: '2026-12-19T09:00:00+00:00', fetched_at: '2026-12-19T09:00:00+00:00' },
    { id: 2, pair: 'USD/SYP', source: 'sp-today', raw: 143.5, proposed: 145, status: 'proposed', fetched_at: '2026-12-20T09:32:00+00:00' },
    /* seq 2111: رقم يدوي لاحق ما بيحلّ محلّ سعر السوق الحقيقي بالسهم */
    { id: 3, pair: 'USD/SYP', source: 'manual', raw: 160, proposed: 160, status: 'superseded', fetched_at: '2026-12-20T18:00:00+00:00' }]);
  const { browser, pg } = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 7000 });
  await pg.waitForFunction(() => document.querySelector('[data-fx-home-card]'), null, { timeout: 9000 }).catch(() => {});
  const r = await pg.evaluate(() => { const c = document.querySelector('[data-fx-home-card]'); return c ? { t: c.innerText.replace(/\s+/g, ' '), svg: !!c.querySelector('svg polyline'), pend: !!c.querySelector('[data-fx-home-pend]'), top: Math.round(c.getBoundingClientRect().top) } : null; });
  ok(r && /1\$ = 140 S\.P/.test(r.t), 'البطاقة: 1$ = 140 S.P ' + JSON.stringify(r && r.t));
  ok(r && /▲ صعود 3\.99%/.test(r.t) && /143\.5/.test(r.t), 'السوق 143.5 بسهم صعود ونسبة 3.99% (من 138) — والرقم اليدوي 160 ما بيحلّ محلّه');
  ok(r && r.svg && r.pend, 'خطّ القراءات + «سعر مقترح 145 بانتظار قرارك»');
  await pg.evaluate(() => document.querySelector('[data-fx-home-card]').click()); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => !!document.querySelector('[data-fx-settings]') || /اعتماد/.test(document.body.innerText)), 'الضغط بيفتح لوحة الصرف');
  await browser.close();
  const s = await H.open('home.html', { init: H.STAFF_INIT, w: 390, h: 900, mobile: true, wait: 6000 });
  ok(!(await s.pg.evaluate(() => !!document.querySelector('[data-fx-home-card]'))), 'الموظّف ما بيشوف بطاقة الصرف');
  await s.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
