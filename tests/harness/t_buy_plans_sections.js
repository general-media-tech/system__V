// (PUR-D21c · المالك seq 1765 «خطه لشراء كثير تافهه» + C2598 «اي» = أداة خطط الشراء) البنود بتتجمّع حسب القسم متل إكسل المالك:
// عنوان قسم مع مجموعه (TOTAL) جوّا كلّ دفعة · «شاحن E6» شواحن مو بطاريات · «RL-24T مع ستاند» إضاءة مو ستاند · التوتال بيتحدّث وانت عم تكتب · زرّ «🗂️ حسب القسم» بيرجّع القائمة العاديّة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_buy_plans', { id: 'p-sc', name: '🇨🇳 تجربة الأقسام', origin: 'china', voided: false, updated_at: '2026-12-24T00:00:00Z' });
  await H.call('/rest/v1/gmt_buy_plan_items', [
    { id: 's1', plan_id: 'p-sc', name: 'EW-63C lens hood', qty: 10, sup_price: 1.5, status: 'bought', batch: 1, sort: 1, voided: false },
    { id: 's2', plan_id: 'p-sc', name: 'LP-E6 charger', spec: 'شاحن E6', qty: 4, sup_price: 3, status: 'want', batch: 1, sort: 2, voided: false },
    { id: 's3', plan_id: 'p-sc', name: 'LP-E6 copy', spec: 'بطارية كوبي ون E6', qty: 6, orig_qty: 10, sup_price: 4, status: 'want', batch: 1, sort: 3, voided: false },
    { id: 's4', plan_id: 'p-sc', name: 'RL-24T set with 1.6m stand', qty: 2, sup_price: 12, status: 'want', batch: 1, sort: 4, voided: false },
    { id: 's5', plan_id: 'p-sc', name: 'EW-83H lens hood', qty: 5, sup_price: 2, status: 'want', batch: 1, sort: 5, voided: false },
    { id: 's6', plan_id: 'p-sc', name: '2.1m stand', qty: 3, sup_price: 5, status: 'want', moved_from: 's2', batch: 2, sort: 6, voided: false },
    { id: 's7', plan_id: 'p-sc', name: 'ZU80', qty: 1, status: 'undecided', batch: 2, sort: 7, voided: false }]);
  const { browser, pg, errs } = await H.open('ما_يجب_شراؤه.html', { w: 390, h: 844, wait: 5000 });
  await pg.evaluate(() => { try { localStorage.removeItem('gmt_bp_bysec'); } catch (_) {} });
  await pg.click('.bp-card[data-plan="p-sc"]'); await sleep(1500);
  const secs = () => pg.evaluate(() => [...document.querySelectorAll('#bp-m .bp-sh')].map(e => e.getAttribute('data-sec') + ' = ' + e.querySelector('span').textContent));
  const S1 = await secs();
  ok(S1.length === 6, 'عناوين الأقسام (٤ بالدفعة ١ + ٢ بالدفعة ٢): ' + JSON.stringify(S1));
  ok(/^هودات = 2 بند · 15 قطعة · TOTAL \$25\.00/.test(S1[0] || ''), 'الهودات أوّل قسم ومجموعه 10×1.5 + 5×2 = 25$: ' + S1[0]);
  ok(S1.some(s => /^شواحن = 1 بند/.test(s)) && S1.some(s => /^بطاريات = 1 بند/.test(s)), '«شاحن E6» بالشواحن مو بالبطاريات');
  ok(S1.some(s => /^إضاءة = 1 بند/.test(s)), '«RL-24T مع ستاند 1.6م» إضاءة مو ستاند');
  ok(S1.some(s => /^متفرّقات = 1 بند .*1 بلا سعر/.test(s)), 'بند بلا قسم معروف ⇐ «متفرّقات» وبيبيّن إنو بلا سعر: ' + S1.slice(4));
  const order = await pg.evaluate(() => [...document.querySelectorAll('#bp-m [data-it]')].map(e => e.getAttribute('data-it')).join(','));
  ok(/^s1,s5,/.test(order), 'بنود القسم الواحد ورا بعض (الهودتين سوا): ' + order);
  /* التوتال بيتحدّث وانت عم تكتب */
  await pg.fill('[data-it="s5"] [data-f="qty"]', '10'); await sleep(300);
  const hood = await pg.evaluate(() => document.querySelector('#bp-m .bp-sh[data-sec="هودات"] span').textContent);
  ok(/TOTAL \$35\.00/.test(hood), 'مجموع القسم اتحدّث قبل الحفظ (10×1.5 + 10×2 = 35$): ' + hood);
  /* الزرّ بيرجّع القائمة العاديّة */
  await pg.keyboard.press('Tab'); await sleep(800);
  await pg.click('[data-a="bysec"]'); await sleep(500);
  ok((await secs()).length === 0, '«🗂️ حسب القسم» مطفى ⇐ القائمة العاديّة بلا عناوين أقسام');
  ok(await pg.evaluate(() => localStorage.getItem('gmt_bp_bysec') === '0'), 'الاختيار بينحفظ على الجهاز');
  await pg.click('[data-a="bysec"]'); await sleep(500);
  ok((await secs()).length === 6, 'رجع شغّله ⇐ الأقسام رجعت');
  /* (PUR-D21d) جداول إكسل المالك الأربعة كتبويبات */
  const vis = () => pg.evaluate(() => [...document.querySelectorAll('#bp-m [data-it]')].map(e => e.getAttribute('data-it')).join(','));
  const vwTxt = await pg.evaluate(() => [...document.querySelectorAll('#bp-m [data-vw]')].map(b => b.textContent.trim()));
  ok(vwTxt.length === 4 && /الفاتورة النهائية 1/.test(vwTxt[0]) && /غير محدّد 1/.test(vwTxt[1]) && /الكميات المخفّضة 1/.test(vwTxt[2]) && /المتبقّي للطلب القادم 1/.test(vwTxt[3]), 'التبويبات الأربعة مع عدد كلّ وحدة: ' + JSON.stringify(vwTxt));
  const tab = async (v, want, msg) => { await pg.click('[data-vw="' + v + '"]'); await sleep(400); const got = await vis(); ok(got === want, msg + ': ' + got); };
  await tab('final', 's1', '«الفاتورة النهائية» = اللي اشتريناه');
  await tab('undecided', 's7', '«غير محدّد» = لسّا ما قرّرنا');
  await tab('reduced', 's3', '«الكميات المخفّضة» = كمّيته نزلت عن الأصل (10 ⇐ 6)');
  await tab('next', 's6', '«المتبقّي للطلب القادم» = اللي نزل لدفعة بعدها');
  await pg.click('[data-vw="next"]'); await sleep(400);
  ok((await vis()).split(',').length === 7, 'كبسة تانية على نفس التبويب ⇐ رجع الكلّ');
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-it="s1"] [data-f="status"] option')].some(o => o.value === 'undecided' && /لسّا ما قرّرنا/.test(o.textContent))), 'حالة جديدة «لسّا ما قرّرنا» بقائمة الحالة');
  /* Excel بنفس الشكل: عنوان قسم + TOTAL لكلّ قسم ⇐ TOTAL الدفعة = مجموع الأقسام (بلا عدّ مرّتين) */
  const xl = await pg.evaluate(async () => {
    const items = GMTBuyPlans._S.items.filter(x => x.plan_id === 'p-sc' && !x.voided);
    const f = await GMTBuyPlans._build(items, 'invoice'); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await f.blob.arrayBuffer()); const ws = wb.worksheets[0];
    const out = []; ws.eachRow((r, n) => { if (n < 4) return; const a = String(r.getCell(1).value || ''), d = String(r.getCell(4).value || ''), g = r.getCell(7).value; out.push({ n, a, d, g: g && g.formula || '', id: String(r.getCell(9).value || '') }); });
    return out;
  });
  const heads = xl.filter(r => / — /.test(r.a)).map(r => r.a), tots = xl.filter(r => /^TOTAL/.test(r.d));
  ok(heads[0] === 'Batch 1' || /Lens hoods — هودات/.test(heads.join('|')), 'Excel: عنوان القسم بالإنكليزي والعربي: ' + JSON.stringify(heads));
  const b1 = tots.find(r => r.d === 'TOTAL Batch 1'), secRows = tots.filter(r => r.n < (b1 ? b1.n : 0) && r.d !== 'TOTAL Batch 1').map(r => r.n);
  ok(!!b1 && secRows.length === 4 && b1.g === secRows.map(n => 'G' + n).join('+'), 'Excel: TOTAL الدفعة ١ = مجموع TOTAL أقسامها الأربعة: ' + (b1 && b1.g) + ' ⇐ ' + secRows);
  ok(tots.some(r => r.d === 'TOTAL (all batches)'), 'Excel: TOTAL الكلّ بالآخر');
  ok(xl.filter(r => /^s[0-9]$/.test(r.id)).length === 7, 'Excel: كلّ البنود السبعة بعمود ID (رجوع عرض المورّد بيضلّ شغّال)');
  ok(!errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS ' + errs.slice(0, 2));
  await browser.close(); console.log(`\n${pass}/${pass + fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
