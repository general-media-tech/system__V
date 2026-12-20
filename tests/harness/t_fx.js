// (ACC-D14) سعر الصرف المركزي: البذرة 140 بدون تغيير · اقتراح ⇒ مقترح لأعلى لأقرب ٥ · اعتماد/إبقاء · رفض أرقام الليرة القديمة · الصفحات تقرأ المركزي · الشارة للأدمن فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00+00:00' });
  const A = 'try{localStorage.removeItem("gmt_fx_rate_v1")}catch(e){};';
  const a = await H.open('home.html', { init: H.ADMIN_INIT + A, w: 1366, h: 900, mobile: false, wait: 4500 });
  const pg = a.pg;
  await pg.waitForFunction(() => window.GMTFx && document.getElementById('gmt-fx-chip'), null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => window.GMT_DEFAULT_RATE === 140 && /140/.test(document.getElementById('gmt-fx-chip').textContent)), 'البذرة: السعر المركزي 140 (ما تغيّر شي) + شارة الرئيسية');
  await pg.evaluate(() => { window.__ans = []; window.GMTAsk = { prompt: () => Promise.resolve(window.__ans.shift()), confirm: () => Promise.resolve(true) }; window.GMTFx.openPanel(); });
  await pg.waitForFunction(() => document.querySelector('[data-fx-panel]'), null, { timeout: 6000 }).catch(() => {});
  ok(await pg.evaluate(() => /1\$ = 140/.test(document.querySelector('[data-fx-rate]').textContent) && !document.querySelector('[data-fx-pending]')), 'اللوحة: المعتمد 140 وما في اقتراح معلّق');
  /* رقم بالليرة القديمة مرفوض */
  await pg.evaluate(() => { window.__ans = ['14700']; document.querySelector('[data-fx-manual]').click(); });
  await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => !document.querySelector('[data-fx-pending]')), 'سعر بالليرة القديمة (14700) مرفوض — ما انضاف اقتراح');
  /* سعر السوق 147 ⇒ المقترح 150 */
  await pg.evaluate(() => { window.__ans = ['١٤٧']; document.querySelector('[data-fx-manual]').click(); });
  await pg.waitForFunction(() => document.querySelector('[data-fx-pending]'), null, { timeout: 6000 }).catch(() => {});
  const pd = await pg.evaluate(() => ({ t: (document.querySelector('[data-fx-pending]') || {}).textContent || '', rate: window.GMT_DEFAULT_RATE, dot: !!document.querySelector('#gmt-fx-chip [data-fx-dot]') }));
  ok(/147/.test(pd.t) && /150/.test(pd.t) && pd.rate === 140 && pd.dot, 'سوق ١٤٧ (أرقام عربية) ⇒ مقترح 150 · المعتمد بعده 140 · نقطة تنبيه بالشارة: ' + JSON.stringify(pd).slice(0, 160));
  /* إبقاء الحالي */
  await pg.evaluate(() => { window.__ans = ['عمرو']; document.querySelector('[data-fx-keep]').click(); });
  await pg.waitForFunction(() => !document.querySelector('[data-fx-pending]'), null, { timeout: 6000 }).catch(() => {});
  ok(await pg.evaluate(() => window.GMT_DEFAULT_RATE === 140 && !document.querySelector('[data-fx-pending]')), '⏸️ إبقاء ⇒ ضلّ 140');
  /* اقتراح جديد ⇒ اعتماد */
  await pg.evaluate(() => { window.__ans = ['148']; document.querySelector('[data-fx-manual]').click(); });
  await pg.waitForFunction(() => document.querySelector('[data-fx-approve]'), null, { timeout: 6000 }).catch(() => {});
  await pg.evaluate(() => { window.__ans = ['عمرو']; document.querySelector('[data-fx-approve]').click(); });
  await pg.waitForFunction(() => window.GMT_DEFAULT_RATE === 150 && document.querySelectorAll('[data-fx-log] > div').length >= 4, null, { timeout: 6000 }).catch(() => {});
  const ap = await pg.evaluate(() => ({ rate: window.GMT_DEFAULT_RATE, cache: JSON.parse(localStorage.getItem('gmt_fx_rate_v1') || '{}').rate, log: [...document.querySelectorAll('[data-fx-log] > div')].length, chip: document.getElementById('gmt-fx-chip').textContent }));
  ok(ap.rate === 150 && ap.cache === 150 && ap.log >= 4 && /150/.test(ap.chip), '✅ اعتماد ⇒ 150 بالنظام + الكاش + السجلّ (اقتراح/إبقاء/اقتراح/اعتماد): ' + JSON.stringify(ap));
  const db = await (await fetch(H.M + '/rest/v1/gmt_fx_log?select=action,old_rate,new_rate&order=id.asc')).json();
  ok(db.map(x => x.action).join() === 'propose,keep,propose,approve' && db[3].old_rate === 140 && db[3].new_rate === 150, 'سجلّ الاعتماد بالقاعدة: ' + JSON.stringify(db));
  await a.browser.close();
  /* نقطة البيع (موظّف): تقرأ المركزي من القاعدة بلا كاش + ملاحظة نافذة العملة */
  const s = await H.open('pos.html', { init: H.STAFF_INIT + A, w: 1366, h: 900, mobile: false, wait: 5000 });
  await s.pg.waitForFunction(() => window.GMT_DEFAULT_RATE === 150, null, { timeout: 8000 }).catch(() => {});
  const ps = await s.pg.evaluate(() => { try { openCurrencyModal(); } catch (e) {} return { rate: window.GMT_DEFAULT_RATE, ex: typeof exchangeRate !== 'undefined' ? exchangeRate : null, note: (document.getElementById('fx-central-note') || {}).textContent || '' }; });
  ok(ps.rate === 150 && ps.ex === 150 && /150/.test(ps.note), 'نقطة البيع: السعر الافتراضي = المركزي 150 + «سعر الإدارة المعتمد اليوم»: ' + JSON.stringify(ps));
  await s.browser.close();
  const h2 = await H.open('home.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
  ok(await h2.pg.evaluate(() => !document.getElementById('gmt-fx-chip')), 'الموظّف: ما في شارة/لوحة سعر الصرف');
  await h2.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
