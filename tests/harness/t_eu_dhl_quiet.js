// (PUR-F102 · سجلّ 3230) شحنة DHL ساكتة 3 أيام+ ⇒ بـ«لازم تتصرّف» مع سببها · وغيرها بمحلّه
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const day = d => new Date(Date.now() + 3 * 36e5 - d * 864e5).toISOString().slice(0, 10), now = new Date().toISOString();
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 985, inv_number: 'EU-Q', inv_type: 'germany', supplier: 'x', inv_date: day(9), status: 'transit', total_amount: 0, eur_rate: 1.1, items_snapshot: [], created_at: now }]);
  const P = (id, o) => Object.assign({ id, title: id, carrier: 'dhl', tracking: '35811284357' + id.slice(-1), status: 'bought', eur_price: 5, eur_total: 5, invoice_id: 985, stage_dates: {}, created_at: now, auto_checked_at: now, auto_code: 'NotFound' }, o);
  await H.call('/rest/v1/gmt_eu_parcels', [P('q1', { bought_at: day(6) }), P('q2', { bought_at: day(1) }), P('q3', { bought_at: day(6), auto_code: 'InTransit', status: 'transit' }), P('q4', { bought_at: day(6), carrier: 'hermes', tracking: '53356169400666' }), P('q5', { bought_at: day(6), status: 'arrived' }), P('q6', { bought_at: day(6), tracking: '' })]);
  const o = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 4500 }), pg = o.pg;
  await pg.evaluate(() => { const w = document.getElementById('gmt-wn-ov'); if (w) w.remove(); openEuParcels(); }); await pg.waitForSelector('[data-eu-card="q1"]', { timeout: 15000 });
  const r = await pg.evaluate(() => { const g = i => { const c = document.querySelector('[data-eu-card="' + i + '"]'); return c && c.closest('[data-eu-group]').getAttribute('data-eu-group'); }; const c = document.querySelector('[data-eu-card="q1"]'), b = c.querySelector('[data-eu-ribbon]'); return { g: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map(g), n: document.querySelectorAll('[data-eu-card="q1"]').length, t: b && b.textContent, wide: c.scrollWidth > c.clientWidth + 1, st: document.querySelector('[data-eu-stalled]').textContent }; });
  ok(r.g[0] === 'act' && r.n === 1, 'DHL ساكتة 6 أيام ⇒ «لازم تتصرّف» مرّة وحدة'); ok(/6 أيام/.test(r.t || '') && /شيك عليها/.test(r.t), 'الشريط بيقول ليش: ' + r.t); ok(!r.wide, 'بلا طفح عالموبايل');
  ok(r.g[1] === 'way', 'DHL من يوم ⇒ لسّا بدري'); ok(r.g[2] === 'way', 'DHL وصل عنها خبر ⇒ بالطريق'); ok(r.g[3] === 'way', 'هيرمس ⇒ متل قبل (بيجي عنها إشعار)'); ok(r.g[4] === 'done' && r.g[5] === 'way', 'المستلمة وبلا رقم ⇒ متل قبل');
  ok(/ما بيوصلك إشعار عنها/.test(r.st) && !/الرمز البريدي/.test(r.st), 'القائمة بتقول السبب الحقيقي');
  const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1)); await (await pg.$('[data-eu-card="q1"]')).screenshot({ path: process.env.SHOT || '/dev/null', type: 'png' }).catch(() => {}); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
