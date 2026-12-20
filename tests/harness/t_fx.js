// (ACC-D14) سعر الصرف المركزي: البذرة 140 بدون تغيير · اقتراح ⇒ مقترح لأعلى لأقرب ٥ · اعتماد/إبقاء · رفض أرقام الليرة القديمة · الصفحات تقرأ المركزي · الشارة للأدمن فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00+00:00' });
  const A = 'try{localStorage.removeItem("gmt_fx_rate_v1")}catch(e){};';
  await H.call('/rest/v1/gmt_settings', { key: 'fx_cfg', value: JSON.stringify({ default_unit: 50, times: ['12:00', '19:30'], off_days: [5], holidays: [] }) });
  await H.call('/rest/v1/invoices', { invoice_number: 'OLD-FX-1', total: 103.27, currency: 'SYP', exchange_rate: 140, branch_key: 'haleb' });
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
  /* سعر السوق اليدوي 147 ⇒ المقترح 147 نفسه (seq 2107: اليدوي ما بينرفع لأقرب ٥) */
  await pg.evaluate(() => { window.__ans = ['١٤٧']; document.querySelector('[data-fx-manual]').click(); });
  await pg.waitForFunction(() => document.querySelector('[data-fx-pending]'), null, { timeout: 6000 }).catch(() => {});
  const pd = await pg.evaluate(() => ({ t: (document.querySelector('[data-fx-pending]') || {}).textContent || '', rate: window.GMT_DEFAULT_RATE, dot: !!document.querySelector('#gmt-fx-chip [data-fx-dot]') }));
  ok(/147/.test(pd.t) && !/150/.test(pd.t) && pd.rate === 140 && pd.dot, 'سوق ١٤٧ (أرقام عربية) يدوي ⇒ مقترح 147 بلا رفع · المعتمد بعده 140 · نقطة تنبيه بالشارة: ' + JSON.stringify(pd).slice(0, 160));
  /* إبقاء الحالي */
  await pg.evaluate(() => { window.__ans = ['عمرو']; document.querySelector('[data-fx-keep]').click(); });
  await pg.waitForFunction(() => !document.querySelector('[data-fx-pending]'), null, { timeout: 6000 }).catch(() => {});
  ok(await pg.evaluate(() => window.GMT_DEFAULT_RATE === 140 && !document.querySelector('[data-fx-pending]')), '⏸️ إبقاء ⇒ ضلّ 140');
  ok((await (await fetch(H.M + '/rest/v1/gmt_product_syp?select=product_id')).json()).length === 0, '⏸️ الإبقاء ما سعّر ولا منتج');
  /* اقتراح جديد ⇒ اعتماد */
  await pg.evaluate(() => { window.__ans = ['150']; document.querySelector('[data-fx-manual]').click(); });
  await pg.waitForFunction(() => document.querySelector('[data-fx-approve]'), null, { timeout: 6000 }).catch(() => {});
  await pg.evaluate(() => { window.__ans = ['عمرو']; document.querySelector('[data-fx-approve]').click(); });
  await pg.waitForFunction(() => window.GMT_DEFAULT_RATE === 150 && document.querySelectorAll('[data-fx-log] > div').length >= 4, null, { timeout: 6000 }).catch(() => {});
  const ap = await pg.evaluate(() => ({ rate: window.GMT_DEFAULT_RATE, cache: JSON.parse(localStorage.getItem('gmt_fx_rate_v1') || '{}').rate, log: [...document.querySelectorAll('[data-fx-log] > div')].length, chip: document.getElementById('gmt-fx-chip').textContent }));
  ok(ap.rate === 150 && ap.cache === 150 && ap.log >= 4 && /150/.test(ap.chip), '✅ اعتماد ⇒ 150 بالنظام + الكاش + السجلّ (اقتراح/إبقاء/اقتراح/اعتماد): ' + JSON.stringify(ap));
  const mvT = await pg.evaluate(() => ({ raw: (document.querySelector('[data-fx-raw]') || {}).textContent, up: /صعود/.test((document.querySelector('[data-fx-raw]') || {}).parentElement.textContent), rows: document.querySelectorAll('[data-fx-hist] tbody tr').length, next: (document.querySelector('[data-fx-next]') || {}).textContent, run: (document.querySelector('[data-fx-run]') || {}).textContent }));
  ok(mvT.raw === '—' && !mvT.up && mvT.rows === 3 && /12:00|19:30/.test(mvT.next) && /انسعّر 12/.test(mvT.run), '«آخر سعر سوق» بلا قراءة موقع حقيقية = «—» (الأرقام اليدوية مو سعر سوق · seq 2111) · سجلّ القراءات · المزامنة القادمة · ملخّص التسعير: ' + JSON.stringify(mvT));
  const sy = await (await fetch(H.M + '/rest/v1/gmt_product_syp?select=product_id,syp_price,unit,rate')).json();
  const pr = await (await fetch(H.M + '/rest/v1/products?select=id,price')).json(), byP = Object.fromEntries(pr.map(x => [x.id, x.price]));
  const bad = sy.filter(x => x.syp_price !== Math.ceil(byP[x.product_id] * 150 / 50) * 50 || x.rate !== 150);
  ok(sy.length === 12 && !bad.length, 'الاعتماد سعّر كلّ منتج = لأعلى(السعر$×150÷50)×50 · الدولار ما تغيّر: ' + sy.length + ' منتج، غلط ' + bad.length);
  const inv = await (await fetch(H.M + '/rest/v1/invoices?select=total,exchange_rate&invoice_number=eq.OLD-FX-1')).json();
  ok(inv[0] && inv[0].total === 103.27 && inv[0].exchange_rate === 140, 'الفاتورة القديمة ما تغيّرت (103.27$ بسعر 140): ' + JSON.stringify(inv));
  /* وحدة جبر خاصّة لمنتج */
  await pg.evaluate(() => { const q = document.querySelector('[data-fx-q]'); q.value = 'تجربة 1'; document.querySelector('[data-fx-find]').click(); });
  await pg.waitForFunction(() => document.querySelector('[data-fx-unit]'), null, { timeout: 6000 }).catch(() => {});
  const un = await pg.evaluate(async () => { const sel = document.querySelector('[data-fx-prow] [data-fx-unit]'), id = sel.getAttribute('data-fx-unit'); window.__ans = ['عمرو']; sel.value = '100'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 150)); const x = await (await fetch('http://127.0.0.1:8197/rest/v1/gmt_product_syp?select=unit,syp_price,usd_price&product_id=eq.' + id)).json(); if (x[0] && x[0].unit === 100) return x[0]; } return null; });
  ok(un && un.syp_price === Math.ceil(un.usd_price * 150 / 100) * 100, 'وحدة جبر 100 لمنتج ⇒ انحسب لحاله: ' + JSON.stringify(un));
  const db = await (await fetch(H.M + '/rest/v1/gmt_fx_log?select=action,old_rate,new_rate&order=id.asc')).json();
  ok(db.map(x => x.action).slice(0, 4).join() === 'propose,keep,propose,approve' && db[3].old_rate === 140 && db[3].new_rate === 150, 'سجلّ الاعتماد بالقاعدة: ' + JSON.stringify(db));
  /* حالة الاتصال: ما في جلب بعد ⇒ بانتظار المفتاح · آخر محاولة no_key ⇒ 🔑 */
  ok(await pg.evaluate(() => /بانتظار مفتاح/.test((document.querySelector('[data-fx-conn]') || {}).textContent || '')), 'حالة الاتصال: ما صار جلب ⇒ «بانتظار مفتاح الـAPI»');
  await H.call('/rest/v1/gmt_fx_sync_runs', { id: 1, day: '2026-12-20', slot: '12:00', status: 'no_key', message: 'SPTODAY_API_KEY غير مضبوط', started_at: '2026-12-20T09:00:00+00:00' });
  /* سعر سوق = المعتمد ⇒ «نفس المعتمد» بلا قرار */
  await pg.evaluate(() => { window.__ans = ['150']; document.querySelector('[data-fx-manual]').click(); });
  await pg.waitForFunction(() => /نفس المعتمد/.test((document.querySelector('[data-fx-hist]') || {}).textContent || ''), null, { timeout: 6000 }).catch(() => {});
  const sm = await pg.evaluate(() => ({ same: /نفس المعتمد/.test(document.querySelector('[data-fx-hist]').textContent), pend: !!document.querySelector('[data-fx-pending]'), conn: document.querySelector('[data-fx-conn]').textContent }));
  ok(sm.same && !sm.pend && /🔑/.test(sm.conn), 'سوق 150 يدوي = المعتمد ⇒ «نفس المعتمد» بلا قرار · حالة الاتصال 🔑 من آخر محاولة: ' + JSON.stringify(sm));
  /* ⚙️ الإعدادات: مواعيد · عطلة · وحدة افتراضية ⇒ القاعدة + السجلّ */
  await pg.evaluate(() => { const d = document.querySelector('[data-fx-settings]'); d.open = true; d.querySelector('[data-fx-t1]').value = '11:45'; d.querySelector('[data-fx-off="5"]').checked = false; d.querySelector('[data-fx-off="6"]').checked = true; d.querySelector('[data-fx-hol]').value = '2027-01-01, 2027-04-10'; d.querySelector('[data-fx-defunit]').value = '100'; window.__ans = ['عمرو']; d.querySelector('[data-fx-savecfg]').click(); });
  let cf = {};
  for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 150)); const r = await (await fetch(H.M + '/rest/v1/gmt_settings?select=value&key=eq.fx_cfg')).json(); cf = JSON.parse(r[0].value); if (cf.default_unit === 100) break; }
  const lg = await (await fetch(H.M + '/rest/v1/gmt_fx_log?select=action&order=id.desc&limit=1')).json();
  ok(cf.times[0] === '11:45' && cf.times[1] === '19:30' && cf.off_days.join() === '6' && cf.holidays.length === 2 && cf.default_unit === 100 && lg[0].action === 'cfg', '⚙️ حفظ الإعدادات ⇒ القاعدة + سجلّ «إعدادات»: ' + JSON.stringify(cf));
  await pg.waitForFunction(() => /11:45|19:30/.test((document.querySelector('[data-fx-next]') || {}).textContent || '') && document.querySelector('[data-fx-settings]').open, null, { timeout: 5000 }).catch(() => {});
  ok(await pg.evaluate(() => document.querySelector('[data-fx-settings]').open && document.querySelector('[data-fx-defunit]').value === '100'), 'بعد الحفظ: قسم الإعدادات ضلّ مفتوح بالقيم الجديدة');
  /* 🔄 إعادة التسعير بالسعر المعتمد ⇒ الوحدة الافتراضية الجديدة 100 (إلا الخاصّ) */
  await pg.evaluate(() => { window.__ans = ['عمرو']; document.querySelector('[data-fx-reprice]').click(); });
  let rp = [];
  for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 150)); rp = await (await fetch(H.M + '/rest/v1/gmt_fx_reprice_runs?select=id,repriced')).json(); if (rp.length >= 2) break; }
  const sy2 = await (await fetch(H.M + '/rest/v1/gmt_product_syp?select=product_id,syp_price,unit,usd_price')).json();
  ok(rp.length >= 2 && sy2.every(x => x.syp_price === Math.ceil(x.usd_price * 150 / (x.unit || 100)) * (x.unit || 100)), '🔄 أعد التسعير ⇒ كلّ منتج بالسعر 150 ووحدة 100 الجديدة: ' + rp.length + ' تشغيل');
  /* 🔌 اختبار الاتصال: مرّة باليوم */
  await pg.evaluate(() => { window.__fx = 0; const f = window.fetch; window.fetch = function (u, o) { if (/gmt-fx-sync/.test(String(u))) { window.__fx++; return Promise.resolve(new Response(JSON.stringify({ ok: true, status: 'no_key', message: 'بانتظار المفتاح' }), { status: 200 })); } return f.apply(this, arguments); }; localStorage.removeItem('gmt_fx_test_day'); document.querySelector('[data-fx-test]').click(); });
  await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const b = document.querySelector('[data-fx-test]'); b.disabled = false; b.click(); });
  await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => window.__fx === 1), '🔌 اختبار الاتصال: طلب واحد بس باليوم (الكبسة التانية ما طلبت)');
  await a.browser.close();
  /* ?fx=1 من الإشعار ⇒ اللوحة بتفتح لحالها */
  const dl = await H.open('home.html?fx=1', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
  await dl.pg.waitForFunction(() => document.querySelector('[data-fx-panel]'), null, { timeout: 6000 }).catch(() => {});
  ok(await dl.pg.evaluate(() => !!document.querySelector('[data-fx-panel]')), 'رابط الإشعار home.html?fx=1 ⇒ لوحة الليرة بتفتح لحالها');
  await dl.browser.close();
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
