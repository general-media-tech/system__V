// (ACC-F26 · seq 2863) السعر الآلي: 142 ⇐ 145 ⇐ 150 بلا موافقة · اليدوي بيضلّ والقراءة ما بتغيّره · «رجّعه آلي» بيرجّعه
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const rpc = (f, b) => H.call('/rest/v1/rpc/' + f, b), sp = raw => rpc('gmt_fx_propose', { p_raw: raw, p_source: 'sp-today', p_actor: 'SP-Today' }), cur = () => rpc('gmt_fx_current', {});
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'sp-today', raw: 138, proposed: 140, approved: 140, status: 'approved', decided_by: 'آلي', decided_at: '2026-12-20T00:00:00+00:00', fetched_at: '2026-12-20T00:00:00+00:00' });
  await H.call('/rest/v1/products', [{ name: 'كابل', barcode: 'FXA1', price: 10, cost_price: 2 }]);
  await sp(142); ok(await cur() === 150, '142 ⇐ 150 بلا موافقة: ' + await cur());
  await sp(145.5); ok(await cur() === 155, '145.5 ⇐ 155: ' + await cur());
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT || '', w: 390, mobile: true, wait: 5000 });
  await pg.evaluate(async () => { window.__asks = []; window.GMTRole = Object.assign({}, window.GMTRole, { isAdmin: () => true, name: () => 'المالك' }); window.GMTAsk = Object.assign({}, window.GMTAsk, { confirm: async m => { __asks.push(m); return true; }, prompt: async () => '158' }); await GMTFx.openPanel(); });
  const P = () => pg.evaluate(() => ({ on: !!document.querySelector('[data-fx-auto-on]'), man: !!document.querySelector('[data-fx-manual-on]'), b: (document.querySelector('[data-fx-auto]') || {}).textContent, ap: !!document.querySelector('[data-fx-approve]'), r: GMTFx.rate(), over: document.documentElement.scrollWidth - innerWidth }));
  let p = await P(); ok(p.on && !p.man && !p.ap && p.r === 155, 'اللوحة: «السعر آلي» وبلا زرّ اعتماد: ' + JSON.stringify(p));
  await pg.click('[data-fx-manual]'); await pg.waitForSelector('[data-fx-approve]', { timeout: 6000 }); await pg.click('[data-fx-approve]'); await pg.waitForSelector('[data-fx-manual-on]', { timeout: 6000 });
  await sp(141); await pg.evaluate(() => GMTFx.openPanel()); await pg.waitForTimeout(900);
  p = await P(); ok(await cur() === 158 && p.man && /150/.test(p.b || '') && !p.ap, 'يدوي 158 والسوق 141 ⇒ ضلّ 158، والزرّ بيقول 150: ' + JSON.stringify(p));
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-fx-auto]')].pop(); b.click(); }); await pg.waitForTimeout(1500);
  ok(await cur() === 150 && await pg.evaluate(() => GMTFx.rate()) === 150 && /150/.test(await pg.evaluate(() => __asks.pop())), '«رجّعه آلي» ⇒ 150 بعد تأكيد: ' + await cur());
  await sp(146); ok(await cur() === 155, 'وبعدها رجع بيتحدّث لحاله: 146 ⇐ 155');
  const s = ((await H.call('/__dump', undefined, 'GET')).gmt_product_syp || []).find(x => Number(x.usd_price) === 10); ok(s && s.rate === 155 && s.syp_price === 1550, 'سعر المنتج بالليرة لحق السعر: ' + JSON.stringify(s && [s.rate, s.syp_price]));
  const real = errs.filter(e => !/favicon|status of|net::ERR|Failed to/.test(e)); ok(!real.length && p.over <= 0, 'بلا أخطاء ولا طفح ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
