// (BRAIN-F58 · 6ت · سجلّ 3287) «مكتب المدير»: ≥١٠٠ صيغة لكلّ عيلة + المتابعة + الأجوبة الحقيقية جوّا الصفحة (بلا ذكاء خارجي)
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js'), P = require('./brain_patterns.js'), D = require('../../gmt-brain-desk.js');
const T = mkRunner('t_brain_desk'), ok = T.ok, txt = s => String(s).replace(/<[^>]+>/g, ' ').replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ');
for (const k of Object.keys(P.desk)) {
  const L = P.desk[k], bad = [];
  for (const [q, want] of L) { D._last(null); const r = D.intent(q); if (!r || r.kind !== k || Object.keys(want).some(f => f === 'has' ? !D.norm(r.term).includes(want.has) || /شبكه|علاقات/.test(r.term) : r[f] !== want[f])) bad.push(q + ' ⇒ ' + JSON.stringify(r)); }
  ok(L.length >= 100 && !bad.length, k + ': ' + (L.length - bad.length) + '/' + L.length + (bad.length ? ' · ' + bad.slice(0, 5).join(' ¦ ') : ''));
}
D._last(null); { const b = P.deskNot.filter(q => D.intent(q)); ok(!b.length, 'ما بياخد أسئلة غيره (' + P.deskNot.length + ') ' + b.map(q => q + JSON.stringify(D.intent(q))).slice(0, 4).join(' ¦ ')); }
const fol = (L, q) => { D._last(Object.assign({ at: Date.now() }, L)); return D.intent(q) || {}; };
ok(fol({ kind: 'carrier' }, 'والمفتي؟').co === 'المفتي' && fol({ kind: 'carrier' }, 'كم منهم بالطريق').only === 'way' && fol({ kind: 'orders' }, 'واللي بالطريق؟').st === 'way' && /شهر/.test(fol({ kind: 'orders' }, 'وهالشهر؟').per) && fol({ kind: 'errors' }, 'اشرح التاني').n === 2 && fol({ kind: 'errors' }, '3').n === 3 && !fol({ kind: 'errors' }, 'كم فلاش عنا').kind, 'المتابعة بتنفهم'); D._last(null);
ok(D.ltrNums('عدسة 24-105 <a href="x?a=24-105">و 18-55mm</a>').split('\u2066').length === 3 && D.ltrNums('PO-2026-0024 · 2/10/2026 · 0933-000-111') === 'PO-2026-0024 · 2/10/2026 · 0933-000-111' && /href="x\?a=24-105"/.test(D.ltrNums('<a href="x?a=24-105">1</a>')), 'مدى الأرقام بينعزل بالنصّ بس');
ok([{ msg: 'عمود phone غير موجود بالقاعدة' }, { msg: 'POST x/gmt_audit', detail: 'Failed to fetch' }, { msg: 'تجمّدت الواجهة 3 ثانية' }, { msg: 'SyntaxError: Invalid flags' }, { msg: 'غريب' }].every(x => { const e = D.explain(x); return e.what && e.effect && e.act; }), 'كلّ خطأ إله شرح وأثر وحلّ');
(async () => {
  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا']] });
  const post = (t, b) => H.call('/rest/v1/' + t, b), cat = ['عدسات', 'العدسات › عدسات كانون'], hc = ['هودات', 'إكسسوارات الكاميرا › هودات العدسات'];
  await post('products', [{ name: 'Canon RF 24-105mm f/4-7.1 IS STM', barcode: 'L1', price: 290, group_name: cat[0], category: cat[1], haleb: 1 }, { name: 'EW-73D lens hood هود', barcode: 'H1', price: 6, group_name: hc[0], category: hc[1], haleb: 3, compat: 'Canon RF 24-105mm f/4-7.1 IS STM (67مم) · Canon EF-S 18-135mm f/3.5-5.6 IS USM (67مم)' }, { name: 'EW-83N lens hood هود', barcode: 'H2', price: 6, group_name: hc[0], category: hc[1], compat: 'Canon RF 24-105mm f/4L IS USM (77مم)' }]);
  const now = new Date().toISOString(), o = (name, status, price, co) => ({ name, status, price, shipping_company: co, created_at: now, shipped_at: now, branch: 'haleb' });
  await post('gmt_orders', [o('سامر', 'shipped', 100, 'المفتي'), o('رامي', 'delivered', 250, 'المفتي'), o('خالد', 'completed', 400, 'القدموس'), o('محمود', 'pending', 50, null)]);
  await post('gmt_telemetry', [{ page: 'نقطة البيع', err_type: 'JS', severity: 'crit', message: 'SyntaxError: Invalid flags supplied to RegExp constructor.', created_at: now, session_id: 's1', count: 1 }, { page: 'الجرد', err_type: 'شبكة', severity: 'error', message: 'GET products', detail: 'Failed to fetch', created_at: now, session_id: 's2', count: 2 }]);
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 4500 }); let llm = 0; pg.on('request', r => { if (/functions\/v1\/gmt-brain/.test(r.url())) llm++; });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const ask = async q => txt(await pg.evaluate(async q => String(await GMTBrain.ask(q)), q)); let a;
  const all = (await H.call('/rest/v1/gmt_orders?select=price,collect_amount,status,is_deleted,shipping_company', undefined, 'GET')).filter(x => !x.is_deleted && !/cancel|returned|draft/.test(x.status)), amt = x => Number(x.collect_amount != null && x.collect_amount !== '' ? x.collect_amount : x.price) || 0;
  a = await ask('شو مجموع الاوردرات'); ok(a.replace(/,/g, '').includes('$' + all.reduce((s, x) => s + amt(x), 0)) && a.includes('بـ ' + all.length), 'مجموع الأوردرات رقم: ' + a.slice(0, 120));
  a = await ask('بقصد شقد النا مع شركات الشحن'); ok(/\$350/.test(a) && /\$250 وصلت/.test(a) && /\$100 لسّا/.test(a), 'شركات الشحن: ' + a.slice(0, 130));
  a = await ask('والمفتي؟'); ok(/رامي/.test(a) && /سامر/.test(a) && !/خالد/.test(a), 'متابعة بالشركة');
  a = await ask('شو الاخطاء يلي عم تصير'); ok(/2 نوع خطأ/.test(a) && /الجهاز قديم/.test(a) && /النت قطع/.test(a) && /شو بتعمل/.test(a), 'الأخطاء بشرحها: ' + a.slice(0, 110));
  a = await ask('اشرح الاول'); ok(/Invalid flags/.test(a) && /بدّه إصلاح/.test(a), 'تفاصيل خطأ برقمه');
  a = await ask('في هود لل ٢٤*١٠٥ رينغ فضي قطر ٦٧'); ok(/إي، عنا/.test(a) && /EW-73D/.test(a) && !/EW-83N/.test(a), 'الهود الصحّ: ' + a.slice(0, 120));
  a = await ask('عطيني شبكة علاقات عدسة 24-105 rf'); ok(/Canon RF 24-105/.test(a) && /افتح الشبكة/.test(a), 'الشبكة: ' + a.slice(0, 130));
  ok(!llm, 'ولا سؤال راح للذكاء الخارجي (' + llm + ')');
  await pg.evaluate(() => { localStorage.removeItem('gmt_desk_warned'); GMTBrain.open(); }); await pg.waitForFunction(() => /خطأ حرج بآخر يومين/.test((document.getElementById('gb-log') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
  ok(await pg.evaluate(() => /خطأ حرج بآخر يومين/.test(document.getElementById('gb-log').innerText)), 'بينبّه من حاله على الخطأ الحرج');
  await pg.fill('#gb-in', 'شبكة علاقات عدسة 24-105 rf'); await pg.press('#gb-in', 'Enter'); await pg.locator('[data-desk-net]').first().click({ timeout: 20000 }); await pg.waitForSelector('#gmt-relnet', { timeout: 20000 }).catch(() => {});
  ok(await pg.locator('#gmt-relnet').count() === 1, 'الزرّ بيفتح الشبكة'); if (process.env.SHOT) { await pg.evaluate(() => { const m = document.getElementById('gmt-relnet'); if (m) (m._gmtClose || (() => m.remove()))(); }); await pg.fill('#gb-in', 'شو الاخطاء يلي عم تصير'); await pg.press('#gb-in', 'Enter'); await pg.waitForTimeout(1500); await pg.screenshot({ path: process.env.SHOT + '/desk.png' }); }
  await browser.close(); T.done();
})().catch(e => { console.error('CRASH', e); process.exit(2); });
