// (BAL-B1 · seq A1177 / A1342) «📊 الموازنة»: لقطة مخزون ⇐ البداية + شراء ± نقل − مبيعات ± تسويات الجرد = المتوقَّع مقابل الحالي
// + «فرق السجلّ» لأيّ كمّية تغيّرت بلا سطر · إلغاء اللقطة بسبب (ما بتنحذف) · Excel · دستور الأداة (data-gmt-modal · رجوع · موبايل 390).
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { prods } = await H.seed();
  const P = prods.map(p => String(p.id));
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT + `window.__ask=[];`, w: 390, h: 820, wait: 5000 });
  ok(await pg.evaluate(() => { const b = document.getElementById('balance-btn'), r = document.getElementById('reconcile-btn'); return !!b && b.style.display === r.style.display; }), 'زرّ «📊 الموازنة» جنب «مطابقة الجرد» وبنفس ظهوره (أدمن)');

  /* ١) بلا لقطات ⇐ شرح + زرّ لقطة */
  await pg.evaluate(() => openBalance()); await pg.waitForTimeout(900);
  const empty = await pg.evaluate(() => { const r = document.getElementById('gmt-bal'); return r && { modal: r.hasAttribute('data-gmt-modal'), t: r.innerText }; });
  ok(empty && empty.modal && /ما في لقطة مخزون لسّا/.test(empty.t) && /افتتاحي/.test(empty.t), 'بلا لقطات: شرح شو يعمل + «لقطة افتتاحي» (data-gmt-modal)');

  /* ٢) لقطة افتتاحي */
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'افتتاحي بعد تسويات الفروع'; });
  await pg.click('#gmt-bal [data-snap]'); await pg.waitForTimeout(1200);
  const s1 = await H.call('/__dump', undefined, 'GET');
  const snap = (s1.gmt_stock_snapshots || [])[0];
  ok(snap && snap.kind === 'opening' && snap.taken_by === 'فاحص النظام' && (s1.gmt_stock_snapshot_lines || []).length === 24, 'اللقطة انحفظت «افتتاحي» باسم المشغّل + سطر لكلّ منتج × فرع (24): ' + (snap && snap.kind));
  ok(/انأخدت «افتتاحي بعد تسويات الفروع».*حلب 72/.test(await pg.locator('#gmt-bal [data-msg]').innerText()), 'رسالة تأكيد بمجاميع الفروع');

  /* ٣) حركات بعد اللقطة: شراء +5 · بيع −2 · تسوية جرد −1 (عجز) · تغيير بلا سطر (+3) */
  const at = '2099-01-01T00:00:00+00:00';
  await H.call('/rest/v1/stock_moves', [
    { branch_key: 'haleb', item_id: P[0], delta: 5, reason: 'purchase', ref_type: 'purchase', created_at: at },
    { branch_key: 'haleb', item_id: P[0], delta: -2, reason: 'sale', ref_type: 'sale', created_at: at },
    { branch_key: 'daraa', item_id: P[1], delta: -1, reason: 'adjust_down', ref_type: 'rebuild', created_at: at }]);
  await H.call('/rest/v1/products?id=eq.' + P[0], { haleb: 9 }, 'PATCH');          // 6 + 5 − 2 = 9 ✔
  await H.call('/rest/v1/products?id=eq.' + P[1], { daraa: 1 }, 'PATCH');          // 2 − 1 = 1 ✔
  await H.call('/rest/v1/products?id=eq.' + P[2], { haleb: 9 }, 'PATCH');          // 6 ⇐ 9 بلا سطر ⇐ فرق +3
  await pg.selectOption('#gmt-bal [data-s]', String(snap.id)); await pg.waitForTimeout(1000);
  const t = await pg.evaluate(() => document.getElementById('gmt-bal').innerText);
  ok(/عجز الجرد\s*1 قطعة/.test(t) && !/(^|\s)-0 /.test(t), 'بطاقة «🔻 عجز الجرد» = 1 قطعة (من فاتورة التسوية بعد اللقطة)');
  ok(/سلامة السجلّ\s*\S*\s*1 منتج تغيّر بلا سطر/.test(t), 'سلامة السجلّ: ⚠️ 1 منتج تغيّر بلا سطر');
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-bal-rows] tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.trim())));
  ok(rows.length === 3, 'فلتر «فيه حركة» بيعرض بس المنتجات اللي تحرّكت (3): ' + rows.length);
  ok(rows[0] && rows[0][0] === 'كاميرا تجربة 2' && rows[0][13] === '+3', 'فرق السجلّ أوّلاً (+3 لكاميرا 2) ومعلَّم أحمر: ' + JSON.stringify(rows[0]));
  const r0 = rows.find(r => r[0] === 'كاميرا تجربة 0' && r[1] === 'حلب');
  ok(r0 && r0[2] === '6' && r0[3] === '+5' && r0[6] === '−2' && r0[11] === '9' && r0[12] === '9' && r0[13] === '·', 'حلب/كاميرا 0: البداية 6 + شراء 5 − بيع 2 = المتوقَّع 9 = الحالي 9: ' + JSON.stringify(r0));
  await pg.click('#gmt-bal [data-f] [data-k="short"]'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => document.querySelectorAll('#gmt-bal [data-bal-rows] tr').length) === 2, 'فلتر «🔻 عجز» ⇐ سطر واحد');
  await pg.click('#gmt-bal [data-f] [data-k="all"]'); await pg.fill('#gmt-bal [data-q]', 'تجربة 11'); await pg.waitForTimeout(200);
  /* البحث بالاسم أو المعرّف: معرّف المنتج بالمحاكاة ممكن يحوي 11 صدفة ⇒ المتوقَّع بينحسب من البيانات */
  const h11 = await pg.evaluate(ts => ts.filter(t => GMTSuggest.hits('تجربة 11', t)).length * 2, prods.map(p => p.name + ' ' + p.id)), g11 = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-bal-rows] tr')].slice(1).map(r => r.cells[0].textContent));
  ok(g11.length === h11 && g11.filter(x => /تجربة 11/.test(x)).length === 2, 'البحث بالاسم ⇐ منتج 11 بفرعيه');
  await pg.fill('#gmt-bal [data-q]', '');
  await pg.click('#gmt-bal [data-csv]'); await pg.waitForTimeout(200);
  const csv = await pg.evaluate(() => document.getElementById('gmt-bal')._lastCsv || '');
  ok(csv.charCodeAt(0) === 0xfeff && csv.split('\n').length === 25 && /فرق السجلّ/.test(csv), 'Excel: BOM + عنوان + 24 سطر بالأعمدة');

  /* ٣ب) BAL-B2 (seq A1344): فاتورة تسوية انستلمت بنقطة البيع كـ«نقل وارد» ⇐ تنحسب تسوية · تعديل يدوي ⇐ «بلا مستند» · أسباب العجز */
  await H.call('/rest/v1/branch_stock_transfers', { id: 'trf-rb-1', transfer_number: 'TRF-00099', from_branch: 'rebuild', to_branch: 'haleb', status: 'received' });
  await H.call('/rest/v1/stock_moves', [
    { branch_key: 'haleb', item_id: P[3], delta: 2, reason: 'transfer_in', ref_type: 'transfer_in', ref_id: 'trf-rb-1', created_at: at },
    { branch_key: 'haleb', item_id: P[4], delta: -1, reason: 'adjust_down', ref_type: 'products_update', user_name: 'سامر', detail: { page: '/inventory.html' }, created_at: at }]);
  await H.call('/rest/v1/products?id=eq.' + P[3], { haleb: 8 }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + P[4], { haleb: 5 }, 'PATCH');
  await pg.fill('#gmt-bal [data-q]', ''); await pg.click('#gmt-bal [data-f] [data-k="moved"]');
  await pg.selectOption('#gmt-bal [data-s]', String(snap.id)); await pg.waitForTimeout(1200);
  const r3 = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-bal-rows] tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.trim())).find(r => r[0] === 'كاميرا تجربة 3'));
  ok(r3 && r3[4] === '·' && r3[9] === '+2' && r3[13] === '·', 'فاتورة تسوية مستلَمة بنقطة البيع ⇐ «🔺 زيادة الجرد» مو «نقل وارد»: ' + JSON.stringify(r3));
  await pg.click('#gmt-bal [data-tab="cats"]'); await pg.waitForTimeout(400);
  const cats = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-bal-cats] tr')].slice(1).map(r => r.cells[0].textContent + '/' + r.cells[1].textContent));
  ok(cats.length === 4 && cats.includes('حلب/كاميرات') && cats.includes('درعا/إضاءة'), '🗂️ الأقسام: فرع × قسم (4): ' + JSON.stringify(cats));
  await pg.click('#gmt-bal [data-tab="loss"]'); await pg.waitForTimeout(800);
  let L = await pg.evaluate(() => ({ n: document.querySelectorAll('#gmt-bal [data-loss-rows] [data-ck]').length, lbl: document.querySelector('#gmt-bal [data-nl]').textContent, t: document.getElementById('gmt-bal').innerText }));
  ok(L.n === 2 && /2 بلا سبب/.test(L.lbl) && /تسوية TRF|تسوية/.test(L.t) && /تعديل يدوي — سامر/.test(L.t), '🔻 العجز: حركتين (تسوية + تعديل سامر) · التبويب «(2 بلا سبب)»: ' + L.n + ' ' + L.lbl);
  await pg.click('#gmt-bal [data-cls]'); await pg.waitForTimeout(300);
  ok(/حدّد حركة/.test(await pg.locator('#gmt-bal [data-msg]').innerText()), 'بلا تحديد ⇐ رسالة واضحة، ما بيصير شي');
  await pg.click('#gmt-bal [data-allun]'); await pg.waitForTimeout(200);
  await pg.click('#gmt-bal [data-cls]'); await pg.waitForTimeout(300);
  ok(/اختار السبب/.test(await pg.locator('#gmt-bal [data-msg]').innerText()), 'بلا سبب ⇐ «اختار السبب»');
  await pg.selectOption('#gmt-bal [data-lr]', 'damaged'); await pg.fill('#gmt-bal [data-ln]', 'انكسرت بالرفّ'); await pg.click('#gmt-bal [data-cls]'); await pg.waitForTimeout(900);
  L = await pg.evaluate(() => ({ t: document.getElementById('gmt-bal').innerText, lbl: document.querySelector('#gmt-bal [data-nl]').textContent }));
  let d = await H.call('/__dump', undefined, 'GET');
  ok((d.gmt_stock_loss_reasons || []).length === 2 && d.gmt_stock_loss_reasons.every(r => r.reason === 'damaged' && r.by_name === 'فاحص النظام' && r.note === 'انكسرت بالرفّ'), 'صنّف الاتنين «تالف» + الملاحظة + اسم المشغّل');
  ok(/انصنّف 2 حركة: تالف/.test(L.t) && !/بلا سبب/.test(L.lbl), 'رسالة ✅ + التبويب ما عاد فيه «بلا سبب»: ' + L.lbl);
  await pg.locator('#gmt-bal [data-loss-rows] [data-ck]').first().check(); await pg.selectOption('#gmt-bal [data-lr]', 'gift'); await pg.click('#gmt-bal [data-cls]'); await pg.waitForTimeout(900);
  d = await H.call('/__dump', undefined, 'GET');
  const sumT = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-loss-sum] tr')].slice(1).map(r => r.cells[0].textContent.trim() + ':' + r.cells[1].textContent));
  ok(d.gmt_stock_loss_reasons.length === 3 && sumT.length === 2 && sumT.some(x => /هديّة/.test(x)) && sumT.some(x => /تالف:1/.test(x)), 'إعادة التصنيف: الجديد بيغلب والقديم محفوظ (3 أسطر) · الملخّص حسب السبب: ' + JSON.stringify(sumT));
  await pg.click('#gmt-bal [data-csv]'); await pg.waitForTimeout(200);
  const lcsv = await pg.evaluate(() => document.getElementById('gmt-bal')._lastCsv || '');
  ok(/^﻿التاريخ,الفرع/.test(lcsv) && lcsv.split('\n').length === 3 && /تالف|هديّة/.test(lcsv), 'Excel من تبويب العجز ⇐ الحركات بأسبابها');
  await pg.click('#gmt-bal [data-tab="unsrc"]'); await pg.waitForTimeout(800);
  const un = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-uns-rows] tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.trim())));
  ok(un.length === 1 && un[0][2] === 'كاميرا تجربة 4' && un[0][4] === 'سامر' && /inventory/.test(un[0][5]), '❔ بلا مستند: التعديل اليدوي بس (مين ومن وين): ' + JSON.stringify(un[0]));
  await pg.click('#gmt-bal [data-tab="sheet"]'); await pg.fill('#gmt-bal [data-to]', '2098-12-31'); await pg.dispatchEvent('#gmt-bal [data-to]', 'change'); await pg.waitForTimeout(1000);
  const dt = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-bal [data-bal-rows] tr').length, t: document.getElementById('gmt-bal').innerText }));
  ok(/المتوقَّع بـ2098-12-31/.test(dt.t) && !/سلامة السجلّ/.test(dt.t), '«حتى تاريخ» (ورقة شهريّة): الحركات بعده ما بتنحسب · بلا «الحالي» ولا فرق السجلّ');
  await pg.fill('#gmt-bal [data-to]', ''); await pg.dispatchEvent('#gmt-bal [data-to]', 'change'); await pg.waitForTimeout(800);

  /* ٤) إلغاء اللقطة بسبب ⇐ بتضلّ معلَّمة */
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'لقطة تجريبية'; });
  await pg.click('#gmt-bal [data-void]'); await pg.waitForTimeout(1000);
  const s2 = await H.call('/__dump', undefined, 'GET');
  ok(s2.gmt_stock_snapshots.length === 1 && s2.gmt_stock_snapshots[0].void_reason === 'لقطة تجريبية', 'الإلغاء بسبب — اللقطة ما انحذفت');
  ok(/هاللقطة ملغاة: لقطة تجريبية/.test(await pg.evaluate(() => document.getElementById('gmt-bal').innerText)) && await pg.evaluate(() => document.querySelector('#gmt-bal [data-void]').hidden), 'معلَّمة ملغاة + زرّ الإلغاء اختفى');

  /* ٤ب) BAL-B4 (seq A1345): نقل معلّق + 🔒 إقفال الموازنة ⇐ لقطة ختامي + نتيجة ثابتة + بداية الفترة الجاية */
  await H.call('/__opts', { bal_now: '2099-02-01T00:00:00+00:00' });
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'افتتاحي ٢٠٩٩'; });
  await pg.click('#gmt-bal [data-snap]'); await pg.waitForTimeout(1200);
  await H.call('/rest/v1/branch_stock_transfers', { id: 'trf-p1', transfer_number: 'TRF-00100', from_branch: 'haleb', to_branch: 'daraa', status: 'pending', created_by: 'سامر', created_at: '2099-02-10T00:00:00+00:00' });
  await H.call('/rest/v1/stock_transfer_items', { transfer_id: 'trf-p1', product_id: P[6], qty: 3, unit_cost: 60 });
  await H.call('/rest/v1/stock_moves', { branch_key: 'haleb', item_id: P[5], delta: -2, reason: 'adjust_down', ref_type: 'rebuild', created_at: '2099-03-01T00:00:00+00:00' });
  await H.call('/rest/v1/products?id=eq.' + P[5], { haleb: 4 }, 'PATCH');
  const op2 = (await H.call('/__dump', undefined, 'GET')).gmt_stock_snapshots.find(s => s.label === 'افتتاحي ٢٠٩٩');
  await pg.selectOption('#gmt-bal [data-s]', String(op2.id)); await pg.waitForTimeout(1200);
  ok(/طلع ولسّا ما وصل\s*3 قطعة · 1 نقل/.test(await pg.evaluate(() => document.querySelector('#gmt-bal .cards').innerText)), 'بطاقة «🚚 طلع ولسّا ما وصل»: 3 قطع · نقل واحد');
  await pg.click('#gmt-bal [data-tab="pend"]'); await pg.waitForTimeout(300);
  const pr = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-pend-rows] tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.trim())));
  ok(pr.length === 1 && pr[0][0] === 'TRF-00100' && pr[0][1] === 'حلب' && pr[0][2] === 'درعا' && pr[0][5] === 'سامر' && pr[0][7] === '3', '🚚 نقل معلّق: الرقم · من/لـ · مين · القطع: ' + JSON.stringify(pr[0]));
  ok(await pg.evaluate(() => !document.querySelector('#gmt-bal [data-close]').hidden && document.querySelector('#gmt-bal [data-void]').hidden === false), 'زرّ «🔒 إقفال الموازنة» ظاهر للفترة المفتوحة');
  await H.call('/__opts', { bal_now: '2099-04-01T00:00:00+00:00' });
  await pg.evaluate(() => { window.__cf = []; GMTAsk.confirm = async (m) => { window.__cf.push(m); return true; }; GMTAsk.prompt = async () => 'ختامي ٢٠٩٩'; });
  await pg.click('#gmt-bal [data-close]'); await pg.waitForTimeout(1800);
  const cf = await pg.evaluate(() => window.__cf[0] || '');
  ok(/1 عجز بلا سبب/.test(cf) && /1 نقل لسّا ما وصل/.test(cf) && /بداية الفترة الجاية/.test(cf), 'قبل الإقفال: تنبيه بالناقص (عجز بلا سبب · نقل معلّق) + شو رح يصير');
  let d4 = await H.call('/__dump', undefined, 'GET');
  const cl = (d4.gmt_stock_closings || [])[0] || {}, cs = d4.gmt_stock_snapshots.find(s => s.id === cl.to_snapshot) || {};
  ok(cl.label === 'ختامي ٢٠٩٩' && cl.from_snapshot === op2.id && cs.kind === 'closing' && cl.closed_by === 'فاحص النظام', 'الإقفال انحفظ: من الافتتاحي ⇐ لقطة «ختامي» جديدة + اسم المشغّل');
  ok(cl.summary && cl.summary.short_qty === 2 && cl.summary.unclassified === 1 && cl.summary.pending_transfers === 1 && /عجز بلا سبب/.test(cl.note || ''), 'النتيجة الثابتة: عجز 2 · 1 بلا سبب · 1 نقل معلّق (ومكتوبة بملاحظة الإقفال)');
  const after = await pg.evaluate(() => ({ sel: document.querySelector('#gmt-bal [data-s]').value, tab: document.querySelector('#gmt-bal [data-tab].on').getAttribute('data-tab'), t: document.getElementById('gmt-bal').innerText, msg: document.querySelector('#gmt-bal [data-msg]').textContent }));
  ok(after.sel === String(cl.to_snapshot) && after.tab === 'arch' && /انقفلت «ختامي ٢٠٩٩»/.test(after.msg), 'بعد الإقفال: الموازنة صارت من الختاميّة (بداية الفترة الجاية) + تبويب الإقفالات + رسالة');
  const en = d4.gmt_stocktake_entries || [];   // (BAL-F05) الإقفال بيرحّل قيود الجرد: خسارة مخزون بند منفصل = ملخّص الإقفال
  ok(en.length >= 1 && en.every(e => e.closing_id === cl.id) && Math.round(en.reduce((t, e) => t + e.effect_usd, 0)) === -120 && en.some(e => e.entry_type === 'shortage' && e.effect_usd < 0), 'BAL-F05: قيد جرد «عجز» بأثر سالب = ملخّص الإقفال (−120$)');
  ok(/قيد جرد/.test(after.msg), 'BAL-F05: رسالة الإقفال بتذكر قيود الجرد');
  ok(/عجز 2 قطعة · 120\$/.test(after.t) && /1 عجز بلا سبب ساعة الإقفال/.test(after.t), '🗄️ بطاقة الإقفال: العجز بالقيمة + اللي كان ناقص ساعتها');
  await pg.click('#gmt-bal [data-arx]'); await pg.waitForTimeout(500);
  let dlf = await pg.evaluate(() => document.getElementById('gmt-bal')._lastDl || {});
  ok(/^إقفال-ختامي ٢٠٩٩\.csv$/.test(dlf.name) && /كاميرا تجربة 5/.test(dlf.text) && !/الحالي/.test(dlf.text.split('\n')[0]), '⬇️ Excel الإقفال من النسخة المحفوظة (بلا «الحالي»)');
  await pg.click('#gmt-bal [data-arj]'); await pg.waitForTimeout(500);
  dlf = await pg.evaluate(() => document.getElementById('gmt-bal')._lastDl || {});
  ok(/\.json$/.test(dlf.name) && JSON.parse(dlf.text).hash === 'abcdef1234' && JSON.parse(dlf.text).rows.length > 0, '⬇️ نسخة الأرشيف JSON فيها البصمة والأسطر');
  await pg.selectOption('#gmt-bal [data-s]', String(op2.id)); await pg.waitForTimeout(1000);
  const cl2 = await pg.evaluate(() => ({ c: document.querySelector('#gmt-bal [data-close]').hidden, v: document.querySelector('#gmt-bal [data-void]').hidden, o: document.querySelector('#gmt-bal [data-s] option[selected], #gmt-bal [data-s]').selectedOptions[0].textContent }));
  ok(cl2.c && cl2.v && /^\S*\s*مقفولة/.test(cl2.o), 'الفترة المقفولة: لا إقفال تاني ولا إلغاء · معلَّمة 🔒 بالقائمة: ' + JSON.stringify(cl2));
  const v1 = await fetch(H.M + '/rest/v1/rpc/gmt_stock_snapshot_void', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: op2.id, p_reason: 'x' }) });
  const c2 = await fetch(H.M + '/rest/v1/rpc/gmt_stock_close', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p_snapshot: op2.id, p_label: 'تاني' }) });
  ok(v1.status === 400 && c2.status === 400, 'القاعدة كمان بترفض: إلغاء لقطة مقفولة · إقفال نفس الفترة مرّتين');
  await H.call('/__opts', { bal_now: null });

  /* ٥) موبايل + رجوع */
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'موبايل 390: بلا تمرير أفقي للصفحة');
  await pg.click('#gmt-bal [data-x]'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => !document.getElementById('gmt-bal')), '«→ رجوع» بيسكّرها');
  ok(!errs.filter(e => !/favicon|net::|Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
