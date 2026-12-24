// PUR-F21 «خطط الشراء» (المالك seq 1393–1395): خطط · دفعات · «الباقي بينزل للدفعة التالية» · دراسة المخزون/على الطريق · اشترينا بتاريخ · تصدير/استيراد عرض السعر · ربط «الناقص»
const H = require('./h.js');
const OUT = __dirname + '/';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = async t => ((await H.call('/__dump', undefined, 'GET'))[t] || []);
const btn = (pg, re) => pg.evaluate(src => { const b = [...document.querySelectorAll('.gmtask-bx button')].find(x => new RegExp(src).test(x.textContent)); if (b) b.click(); return !!b; }, re.source);
(async () => {
  const { prods } = await H.seed();
  await H.call('/rest/v1/inv_columns', { key_name: 'china', display_name: 'الصين', include_in_total: true, is_branch: true, sort_order: 9 });
  const hood = (await H.call('/rest/v1/products', { name: 'هود عدسة EW-63C', barcode: 'HOOD63', haleb: 3, daraa: 0, china: 4, price: 5 }))[0];
  const p0 = prods[0];
  await H.call('/rest/v1/import_log', { inv_number: 'CN-2026-0099', inv_type: 'china', inv_date: '2026-11-03', status: 'transit', items_snapshot: [{ name: 'Canon EW-63C lens hood', qty: 7, unit_price: 0.45, barcode: 'X' }] });
  await H.call('/rest/v1/invoice_items', { product_id: hood.id, qty: 6, created_at: new Date().toISOString() });
  const plan = (await H.call('/rest/v1/gmt_buy_plans', { id: 'p-1', name: '🇨🇳 الصين — تجربة', origin: 'china', voided: false, batch_names: { 1: 'الدفعة ١ — عرض ZD', 2: 'الدفعة ٢ — الباقي' }, updated_at: '2026-12-06T00:00:00Z' }))[0];
  await H.call('/rest/v1/gmt_buy_plan_items', [
    { id: 'i-a', plan_id: plan.id, product_id: p0.id, name: p0.name, qty: 30, sup_price: 2, status: 'want', batch: 1, sort: 1, voided: false },
    { id: 'i-b', plan_id: plan.id, name: 'EW-63C lens hood', spec: 'EW-63C lens hood', qty: 20, sup_price: 0.45, status: 'want', batch: 1, sort: 2, voided: false },
    { id: 'i-b2', plan_id: plan.id, name: 'EW-63C lens hood', spec: 'EW-63C lens hood', qty: 5, sup_price: 0.45, status: 'want', batch: 2, sort: 2, voided: false },
    { id: 'i-c', plan_id: plan.id, name: 'ستاند ٢٨٠ سم', qty: 2, status: 'want', batch: 2, sort: 3, voided: false }]);
  await H.call('/rest/v1/gmt_buy_plans', { id: 'p-2', name: '⭐ أمنيات', origin: 'other', voided: false, updated_at: '2026-12-01T00:00:00Z' });

  const { browser, pg, errs } = await H.open('ما_يجب_شراؤه.html', { w: 390, h: 844, wait: 5000 });
  ok(await pg.evaluate(() => !document.getElementById('tab-plans').hidden && document.getElementById('tab-low').hidden), 'التبويب الافتراضي «🛒 خطط الشراء»');
  const cards = await pg.evaluate(() => [...document.querySelectorAll('.bp-card h3')].map(x => x.textContent));
  ok(cards.length === 2 && /الصين/.test(cards[0]), '(٣) الخطط: الأحدث تعديلاً فوق ' + JSON.stringify(cards));
  ok(/٢ دفعات|2 دفعات/.test(await pg.evaluate(() => document.querySelector('.bp-card').innerText)), 'بطاقة الخطّة بتبيّن عدد الدفعات');
  await pg.fill('#bp-q', 'ستاند'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelectorAll('.bp-card').length === 1 && /ستاند/.test(document.querySelector('.bp-card').innerText)), '(٤) بحث واحد بيلاقي البند جوّا الخطط');
  await pg.fill('#bp-q', ''); await sleep(150);
  await pg.click('.bp-card[data-plan="p-1"]'); await sleep(1500);
  ok(await pg.evaluate(() => { const m = document.getElementById('bp-m'); return !!m && m.hasAttribute('data-gmt-modal'); }), '(١) الخطّة بنافذة data-gmt-modal');
  ok(await pg.evaluate(() => document.querySelectorAll('.bp-bh').length === 2 && /عرض ZD/.test(document.querySelector('.bp-bh').innerText)), 'الدفعات بأسمائها (٢)');
  const rb = await pg.evaluate(() => document.querySelector('[data-it="i-b"]').innerText);
  ok(/عنّا 3/.test(rb) && /على الطريق 4/.test(rb), 'دراسة: عنّا (الفروع) + على الطريق (الصين) — ' + rb.replace(/\s+/g, ' ').slice(0, 120));
  ok(/مبيع ٩٠ يوم 6/.test(rb), 'دراسة: مبيع ٩٠ يوم');
  ok(/اشترينا 7/.test(rb) && /CN-2026-0099/.test(rb), '«اشترينا 7 · بتاريخ · رقم الفاتورة» من فواتير الشراء (مطابقة الموديل)');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '(٩) ٣٩٠px بلا تمرير أفقي');
  await pg.screenshot({ path: OUT + 'buyplans_390.png' });
  /* (PUR-F22 · A1400 «فورا يظهر عندي توتال الفاتوره … نفس ملف الاكسل») */
  const T0 = await pg.evaluate(() => ({ r: document.querySelector('[data-tt-row="i-a"]').textContent, c: document.querySelector('[data-tt-row="i-c"]').textContent,
    b1: document.querySelector('[data-tt-bt="1"]').innerText, b2: document.querySelector('[data-tt-bt="2"]').innerText, sum: document.querySelector('[data-tt-sum]').innerText.replace(/\s+/g, ' ') }));
  ok(T0.r === '$60.00' && /بلا سعر/.test(T0.c), 'PUR-F22 توتال السطر = الكمّية × سعر المورّد (30×2) · بلا سعر ⇐ «بلا سعر» (ما منخمّن): ' + JSON.stringify([T0.r, T0.c]));
  ok(/TOTAL/.test(T0.b1) && /\$69\.00/.test(T0.b1) && /\$2\.25/.test(T0.b2) && /1 بند بلا سعر/.test(T0.b2), 'PUR-F22 سطر TOTAL بآخر كلّ دفعة متل الإكسل (١ = 69$ · ٢ = 2.25$ + بند بلا سعر): ' + JSON.stringify([T0.b1, T0.b2]).replace(/\s+/g, ' '));
  ok(/\$69\.00/.test(T0.sum) && /\$2\.25/.test(T0.sum) && /\$71\.25/.test(T0.sum), 'PUR-F22 شريط فوق: حجم كلّ دفعة + الخطّة كلّها: ' + T0.sum);
  await pg.evaluate(() => { const i = document.querySelector('[data-it="i-b"] [data-f="qty"]'); i.value = '15'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(100);
  const T1 = await pg.evaluate(() => ({ r: document.querySelector('[data-tt-row="i-b"]').textContent, b1: document.querySelector('[data-tt-bt="1"]').innerText }));
  ok(T1.r === '$6.75' && /\$66\.75/.test(T1.b1), 'PUR-F22 «فوراً»: وأنا عم أكتب 15 (قبل الحفظ) ⇐ التوتال صار 66.75$: ' + JSON.stringify(T1).replace(/\s+/g, ' '));
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'PUR-F22 ٣٩٠px بلا تمرير أفقي مع عمود التوتال');
  await pg.evaluate(() => { const i = document.querySelector('[data-it="i-b"] [data-f="qty"]'); i.value = '20'; i.dispatchEvent(new Event('input', { bubbles: true })); });

  /* ١٣٩٥: تنقيص 20 ⇐ 15 ⇐ الخمسة بتنزل للدفعة ٢ (نفس الصنف ⇐ بتنجمع) */
  await pg.fill('[data-it="i-b"] [data-f="qty"]', '15'); await pg.press('[data-it="i-b"] [data-f="qty"]', 'Tab'); await sleep(900);
  let its = await dump('gmt_buy_plan_items');
  ok(+its.find(x => x.id === 'i-b').qty === 15 && +its.find(x => x.id === 'i-b2').qty === 10, '20⇐15: الباقي (5) نزل للدفعة ٢ وانجمع مع نفس الصنف (5⇐10)');
  const T2 = await pg.evaluate(() => ({ b1: document.querySelector('[data-tt-bt="1"]').innerText, b2: document.querySelector('[data-tt-bt="2"]').innerText }));
  ok(/\$66\.75/.test(T2.b1) && /\$4\.50/.test(T2.b2), 'PUR-F22 بعد ما نزل الباقي ⇐ توتال الدفعتين اتحدّث (66.75$ · 4.50$): ' + JSON.stringify(T2).replace(/\s+/g, ' '));
  /* تصفير ⇐ الكلّ بينزل (بند جديد بالدفعة ٢ · moved_from) والقديم بينلغى بلا حذف */
  await pg.fill('[data-it="i-a"] [data-f="qty"]', '0'); await pg.press('[data-it="i-a"] [data-f="qty"]', 'Tab'); await sleep(900);
  its = await dump('gmt_buy_plan_items');
  const mv = its.find(x => x.moved_from === 'i-a');
  ok(its.find(x => x.id === 'i-a').voided === true && mv && +mv.qty === 30 && mv.batch === 2 && !mv.voided, 'صفّرت المنتج ⇐ الـ30 كلّها نزلت للدفعة ٢ (بند جديد) والقديم انلغى بلا حذف');
  ok(await pg.evaluate(() => /نزل 30 للدفعة 2/.test(document.getElementById('bp-toast').innerText)), 'رسالة واضحة + زرّ تراجع');
  const bpN0 = await pg.evaluate(() => (window.GMTUndoCore ? GMTUndoCore.list('buyplans').undo.length : -1));
  ok(bpN0 >= 1, 'buyplans: خطوة «نزل للدفعة» مسجَّلة بالمكوّن الموحّد (Ctrl+Z/القائمة): ' + bpN0);
  await pg.click('#bp-toast button'); await sleep(1200);
  ok(await pg.evaluate(() => GMTUndoCore.list('buyplans').undo.length) === bpN0 - 1, 'buyplans: زرّ التراجع مرّ من المكوّن (الخطوة طلعت من الكومة — لا تراجع مزدوج)');
  its = await dump('gmt_buy_plan_items');
  ok(its.find(x => x.id === 'i-a').voided === false && +its.find(x => x.id === 'i-a').qty === 30 && its.find(x => x.moved_from === 'i-a').voided === true, '(٥) ↶ تراجع: رجع البند 30 وانلغى المنقول');
  /* ✅ اشترينا 8 من 15 ⇐ 7 بتنزل */
  await pg.selectOption('[data-it="i-b"] [data-f="status"]', 'bought'); await sleep(400);
  await pg.evaluate(() => { const i = document.querySelectorAll('.gmtask-in'); i[0].value = '8'; i[1].value = '0.5'; }); await btn(pg, /تمّ/); await sleep(1000);
  its = await dump('gmt_buy_plan_items');
  ok(its.find(x => x.id === 'i-b').status === 'bought' && +its.find(x => x.id === 'i-b').qty === 8 && +its.find(x => x.id === 'i-b').sup_price === 0.5 && +its.find(x => x.id === 'i-b2').qty === 17, '«اشترينا 8» من 15 ⇐ الـ7 نزلت للدفعة ٢ (10⇐17) والسعر انحفظ');
  /* ملاحظة + سعرنا ⇐ انحفظ · السجلّ التلقائي */
  await pg.fill('[data-it="i-c"] [data-f="our_price"]', '9.5'); await pg.press('[data-it="i-c"] [data-f="our_price"]', 'Tab'); await sleep(700);
  its = await dump('gmt_buy_plan_items');
  ok(+its.find(x => x.id === 'i-c').our_price === 9.5, 'تعديل «سعرنا» انحفظ');
  /* لصق من الإكسل/نصّ */
  const pl = await pg.evaluate(() => GMTBuyPlans._parseLines('شنطة كتف L\t25\t5.43\nهودات EW-63C × 20\nترايبود\nستاند 280\nبطارية LP-E6 10 قطع'));
  ok(pl.length === 5 && pl[0].qty === 25 && pl[0].price === 5.43 && pl[1].qty === 20 && pl[1].name === 'هودات EW-63C' && pl[2].qty === 1 && pl[3].name === 'ستاند 280' && pl[3].qty === 1 && pl[4].qty === 10 && pl[4].name === 'بطارية LP-E6', 'لصق: إكسل (اسم⇥كمّية⇥سعر) · «× 20» · أمنية بلا كمّية ' + JSON.stringify(pl));
  /* التصدير: عرض سعر بلا أسعار · فاتورة بالأسعار · عمود ID للرجوع */
  const xl = await pg.evaluate(async () => {
    localStorage.setItem('gmt_bp_bysec', '0');   /* (PUR-D21c) هون منفحص الشكل العادي — الأقسام بـt_buy_plans_sections */
    const items = GMTBuyPlans._S.items.filter(x => x.plan_id === 'p-1' && !x.voided);
    const q = await GMTBuyPlans._build(items, 'quote'), iv = await GMTBuyPlans._build(items, 'invoice');
    const rd = async f => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await f.blob.arrayBuffer()); const ws = wb.worksheets[0]; let fr = 0, tots = [];
      ws.eachRow((r, n) => { const v = r.values; if (!fr && n > 3 && v[9] && !/^Batch/.test(String(v[9]))) fr = n; if (/^TOTAL/.test(String(v[4] || ''))) tots.push(String(v[4])); });
      return { h: ws.getRow(3).values.slice(1), r: ws.getRow(fr).values.slice(1), name: f.name, b1: String(ws.getCell('A4').value || ''), tots }; };
    return { q: await rd(q), iv: await rd(iv) };
  });
  ok(xl.q.h[8] === 'ID' && xl.q.r[5] == null && /RFQ/.test(xl.q.name), 'Excel عرض سعر: السعر فاضي للمورّد + عمود ID ' + JSON.stringify(xl.q.r.slice(2, 6)));
  ok(xl.iv.r[5] != null && /PO/.test(xl.iv.name), 'Excel فاتورة: بأسعار المورّد');
  ok(/Batch 1/.test(xl.iv.b1) && xl.iv.tots.length === 3 && /TOTAL Batch 1/.test(xl.iv.tots[0]) && /all batches/.test(xl.iv.tots[2]), 'PUR-F22 Excel: كلّ دفعة لحالها مع TOTAL تبعها + TOTAL الكلّ: ' + JSON.stringify(xl.iv.tots));
  /* رجوع عرض المورّد: ملف بالأسعار ⇐ sup_price */
  const n = await pg.evaluate(async () => {
    const items = GMTBuyPlans._S.items.filter(x => x.id === 'i-c');
    const f = await GMTBuyPlans._build(items, 'quote'); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await f.blob.arrayBuffer());
    wb.worksheets[0].getRow(4).getCell(6).value = 12.75; wb.worksheets[0].getRow(4).getCell(8).value = 'MOQ 5';
    const p = GMTBuyPlans._applyQuote(wb); await new Promise(r => setTimeout(r, 300));
    const b = [...document.querySelectorAll('.gmtask-bx button')].find(x => /طبّق/.test(x.textContent)); if (b) b.click(); return p;
  });
  await sleep(600); its = await dump('gmt_buy_plan_items');
  ok(n === 1 && +its.find(x => x.id === 'i-c').sup_price === 12.75 && /المورّد: MOQ 5/.test(its.find(x => x.id === 'i-c').note || ''), '📥 عرض المورّد رجع: السعر + ملاحظته انطبّقوا');
  /* زرّ رجوع الهاتف بيسكّر الخطّة وبنضلّ بالصفحة */
  const u0 = pg.url(); await pg.goBack(); await sleep(600);
  ok(pg.url() === u0 && await pg.evaluate(() => !document.getElementById('bp-m')), '(١) رجوع ⇐ الخطّة انسكّرت وضلّينا بالصفحة');
  /* ربط «الناقص بالمخزون»: شارة «🛒 بخطّة» + زرّ «لخطّة شراء» */
  await pg.click('[data-tab="low"]'); await sleep(1500);
  const lowRow = await pg.evaluate(id => (document.querySelector('.row[data-id="' + id + '"]') || {}).innerText || '', String(p0.id));
  ok(/30 بـ.*الصين/.test(lowRow), '«الناقص» بيبيّن إنّو المنتج بخطّة شراء (🛒 30 بالدفعة) — ' + lowRow.replace(/\s+/g, ' ').slice(0, 90));
  await pg.click('#f-none'); await sleep(200);
  await pg.evaluate(id => { const c = document.querySelector('.row[data-id="' + id + '"] .ck'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }, String(prods[1].id)); await sleep(300);
  await pg.click('#b-plan'); await sleep(400); await btn(pg, /أمنيات/); await sleep(1500);
  its = await dump('gmt_buy_plan_items');
  ok(its.some(x => x.plan_id === 'p-2' && x.product_id === prods[1].id && x.src === 'lowstock'), '«🛒 لخطّة شراء» من «الناقص» ⇐ انضاف للخطّة وانفتحت');
  await pg.setViewportSize({ width: 1366, height: 900 }); await sleep(500);
  await pg.screenshot({ path: OUT + 'buyplans_1366.png' });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '(٩) ١٣٦٦ بلا تمرير أفقي');
  const bad = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e));
  ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
