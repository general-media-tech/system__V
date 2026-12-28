// (المركز المالي F2 · المالك seq A1175 · A1178 · A1193) الديون v2: الباقي من الدفعات · الأشخاص · الصندوق · الواجهة
//  «ما فيها اشخاص … ما في سجل … ما في فلتره … ولا تاريخ» · «تسجيل دفعات من ديون سواء اخذت منه او اخذ مني … سجل تعديل الديون»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
global.window = globalThis; require('../../gmt-debts.js');
const D = window.GMTDebts;
(async () => {
  // ── أ) المنطق (بلا متصفّح) ──
  const d1 = { id: 'a', direction: 'owed_to_me', person_name: 'صفاء  شيخ محمد', amount: 70, created_at: '2026-11-28T10:00:00Z' };
  const d2 = { id: 'b', direction: 'i_owe', person_name: 'صفاء شيخ محمد', amount: 20, created_at: '2026-11-29T10:00:00Z' };
  const d3 = { id: 'c', direction: 'i_owe', person_name: 'قديم', amount: 50, settled: true, created_at: '2026-01-01T10:00:00Z' };
  const ev = [{ id: 'e1', debt_id: 'a', direction: 'owed_to_me', kind: 'payment', amount: 30, cash_box: 'admin', at: '2026-11-29', created_at: '2026-11-29T11:00:00Z' },
              { id: 'e2', debt_id: 'a', direction: 'owed_to_me', kind: 'payment', amount: 10, cash_box: 'admin', at: '2026-11-29', created_at: '2026-11-29T12:00:00Z' },
              { id: 'e3', debt_id: 'a', direction: 'owed_to_me', kind: 'reverse', ref_event: 'e2', amount: 10, cash_box: 'admin', at: '2026-11-29', created_at: '2026-11-29T13:00:00Z' },
              { id: 'e4', debt_id: 'b', direction: 'i_owe', kind: 'create', amount: 20, cash_box: 'admin', at: '2026-11-29', created_at: '2026-11-29T10:00:00Z' }];
  D.enrich([d1, d2, d3], ev);
  ok(d1.remaining === 40 && d1._paid === 30, 'دفعة جزئية 30 + دفعة 10 معكوسة ⇒ الباقي 40: ' + d1.remaining);
  ok(d3.remaining === 0 && !D.isOpen(d3), 'دين قديم «تمّت التسوية» بلا أحداث = مسدَّد');
  const P = D.persons([d1, d2, d3]);
  const s = P.find(p => p.key === D.normName('صفاء شيخ محمد'));
  ok(s && s.owedMe === 40 && s.iOwe === 20 && s.net === 20 && s.count === 2, 'نفس الشخص بمسافة زايدة = شخص واحد: إلي 40 · إلو 20 · صافي 20');
  const C = D.cashMoves(ev);
  ok(C.in === 50 && C.out === 0 && C.net === 50, 'الصندوق: رجّعلي 30 (+) · 10 معكوسة (0) · استلفت 20 نقداً (+) ⇒ +50: ' + JSON.stringify(C));
  ok(D.cashMoves([{ id: 'x', debt_id: 'z', direction: 'owed_to_me', kind: 'create', amount: 100, cash_box: null }]).out === 0, 'دين بلا حركة كاش ما بيمسّ الصندوق');
  ok(D.overdue({ remaining: 5, due_date: '2026-01-01' }, '2026-11-29') && !D.overdue({ remaining: 0, due_date: '2026-01-01' }, '2026-11-29'), 'متأخّر = مفتوح وفات موعده');

  // (ACC-F03) سند الدين: الدفعة المعكوسة ما بتنطبع · الباقي بعد كلّ دفعة · الاسم مأمّن · الاتجاه صحّ
  { const h = D._docHTML(Object.assign({}, d1, { person_name: 'صفاء <i>', phone: '0999', due_date: '2026-12-30' }), ev.filter(e => e.debt_id === 'a'));
    ok(h.includes('70.00$') && h.includes('30.00$') && (h.match(/40\.00\$/g) || []).length === 2 && !h.includes('10.00$') && h.includes('صفاء &lt;i&gt;') && /مترتّب للشركة بذمّة/.test(h) && !/undefined|null|NaN/.test(h), 'سند الدين: أصل 70 · دفعة 30 · باقي 40 · بلا المعكوسة');
    ok(/مترتّب على الشركة لصالح/.test(D._docHTML(d2, [])) && /مسدَّد بالكامل/.test(D._docHTML(d3, [])), 'السند بالاتجاهين والمسدَّد'); }
  // (ACC-F03b) كشف الشخص: نفس أرقام الشاشة · المعكوسة ما بتنطبع · فصحى · بلا ملاحظات داخلية ولا الصندوق
  { const sale = { src: 'sale', id: 's1', direction: 'owed_to_me', person_name: 'صفاء', amount: 200, remaining: 150, _paid: 50, created_at: '2026-12-01T10:00:00Z', ref: '#77', note: '📞 0999' };
    const X = { ds: [Object.assign({}, d1, { note: 'سرّ داخلي' }), d2, sale], p: { name: 'صفاء <i>', owedMe: 190, iOwe: 20, net: 170 }, evs: ev.map(e => ({ e, d: e.debt_id === 'a' ? d1 : d2 })) }, h = D._personHTML(X), pays = h.split('data-st="pays"')[1] || '';
    ok(/190\.00\$/.test(h) && /20\.00\$/.test(h) && /170\.00\$<\/span> \(لصالح الشركة/.test(h) && h.includes('#77') && h.includes('150.00$') && h.includes('صفاء &lt;i&gt;') && !/undefined|null|NaN/.test(h), 'كشف الشخص: نفس الملخّص، والدين والفاتورة بجدولها');
    ok(pays.includes('30.00$') && !pays.includes('10.00$') && !/سرّ داخلي|0999|صندوق|إلي عنده|إلو/.test(h), 'الدفعة المعكوسة والملاحظات الداخلية ما بتنطبع، واللغة رسمية');
    ok(/50\.00\$<\/span> \(لصالح صفاء/.test(D._personHTML({ ds: [d2], p: { name: 'صفاء', owedMe: 0, iOwe: 50, net: -50 }, evs: [] })) && !/-50|−50/.test(D._personHTML({ ds: [d2], p: { name: 'صفاء', owedMe: 0, iOwe: 50, net: -50 }, evs: [] })), 'إلو عنّا ⇒ مكتوب لصالح مين، بلا سالب'); if (process.env.SHOT) require('fs').writeFileSync(process.env.SHOT + '/person.html', h); }
  // (F1ج · A1196) أوردرات الشحن بانتظار التحصيل: المشحونة/الواصلة بس · المبلغ = المراد تحصيله · بلا المحذوفة
  const ORD = [{ id: 1, status: 'shipped', price: 100, collect_amount: 87, shipping_company: 'الحضارة', serial_code: 'S-1', name: 'زبون' },
               { id: 2, status: 'delivered', price: 3000, collect_amount: null, shipping_company: '', ship_from_office: 'المفتي', transfer_state: 'asked' },
               { id: 3, status: 'completed', price: 50 }, { id: 4, status: 'shipped', price: 40, is_deleted: true }, { id: 5, status: 'returned', price: 60 }, { id: 6, status: 'pending', price: 70 },
               { id: 7, status: 'shipped', price: 30, collect_amount: 0 }];
  const OO = D.openOrders(ORD);
  ok(OO.length === 2 && OO[0]._due === 87 && OO[1]._due === 3000, 'أوردرات بانتظار التحصيل: المشحون (87 = المراد تحصيله) + الواصل (3000) · بلا المحصَّل/المحذوف/المرتجع/المعلّق/المدفوع مسبقاً');
  const R2 = D.fromOrder(OO[1]);
  ok(R2.src === 'order' && R2.direction === 'owed_to_me' && R2.person_name === 'المفتي' && R2.remaining === 3000 && /انطلبت الحوالة/.test(R2.note), 'صفّ الأوردر: «إلي عند» المكتب/الشركة · الباقي 3000 · «انطلبت الحوالة»');
  window.GMTDebts = D; require('../../gmt-ledger.js'); require('../../gmt-books.js');
  const PB = window.GMTBooks.position({ invoices: [], transfers: [], comm: [], expenses: [], purchases: [], manualDebts: [], debts: [], reservations: [], orders: ORD,
    assetsList: [{ name: 'فان', value: 6000 }, { name: 'لابتوبات', value: 300 }, { name: 'قديم', value: 999, voided: true }], isMgmt: () => true, opening: 0 });
  ok(PB.receivables.orders === 3087 && PB.assets === 6300, 'الميزانية: «لنا» فيها الأوردرات 3087 · الأصول من سجلّها 6300 (بلا الملغى): ' + JSON.stringify({ o: PB.receivables.orders, a: PB.assets }));

  // ── ب) الواجهة (390 و1366) ──
  for (const W of [390, 1366]) {
    await H.seed();
    const rows = await H.call('/rest/v1/gmt_manual_debts', [
      { direction: 'i_owe', person_name: 'هادي', amount: 2300, note: 'ايداع', settled: false, created_at: '2026-11-28T10:00:00Z' },
      { direction: 'owed_to_me', person_name: 'صفاء شيخ محمد', amount: 70, note: 'كمالة حساب', settled: false, created_at: '2026-11-28T11:00:00Z' }]);
    const safa = rows.find(r => r.person_name === 'صفاء شيخ محمد');
    /* (seq A1197) فواتير بالدين بنفس التبويب: شراء مو مدفوع (إلو عندي) + بيع آجل غير محصَّل (إلي عنده) + تسوية (مستثناة) */
    await H.call('/rest/v1/import_log', [
      { id: 9301, inv_number: 'PO-2026-9301', inv_type: 'instant', status: 'arrived', supplier: 'مورّد بالدين', total_amount: 100, cash_payment: 0, items_snapshot: [], inv_date: '2026-11-20', created_at: '2026-11-20T10:00:00Z' },
      { id: 9302, inv_number: 'PO-2026-9302', inv_type: 'instant', status: 'arrived', supplier: 'تسوية حلب — قائمة', total_amount: 500, cash_payment: 0, items_snapshot: [], created_at: '2026-11-21T10:00:00Z' }]);
    await H.call('/rest/v1/invoices', [{ inv_number: 'S-777', branch_key: 'haleb', branch_name: 'حلب', total: 50, remaining_amount: 50, payment_status: 'partial', sale_type: 'آجل (شحن)', customer_name: 'زبون آجل', created_at: '2026-11-25T10:00:00Z' }]);
    const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 });
    await pg.evaluate(() => switchTab('debts', 'fin')); await pg.waitForTimeout(700);
    const t0 = await pg.evaluate(() => ({ owed: (document.querySelector('[data-gd-tot-owed]') || {}).textContent, iowe: (document.querySelector('[data-gd-tot-iowe]') || {}).textContent, n: document.querySelectorAll('[data-debt-row]').length }));
    ok(t0.owed === '120.00$' && t0.iowe === '2400.00$' && t0.n === 4, W + ': التبويب: إلي عندن 70 + فاتورة بيع آجل 50 · إلن عندي 2300 + فاتورة شراء 100 (التسوية مستثناة) · ٤ سطور: ' + JSON.stringify(t0));
    const srcs = await pg.evaluate(() => [...document.querySelectorAll('[data-debt-row]')].map(r => r.getAttribute('data-debt-src') || 'manual').sort().join(','));
    ok(srcs === 'manual,manual,purchase,sale', W + ': (A1197) فواتير البيع والشراء بالدين بنفس التبويب: ' + srcs);
    await pg.selectOption('[data-gd-src]', 'purchase'); await pg.waitForTimeout(250);
    const fp = await pg.evaluate(() => [...document.querySelectorAll('[data-debt-row]')].map(r => r.innerText.replace(/\s+/g, ' ')));
    ok(fp.length === 1 && /مورّد بالدين/.test(fp[0]) && / \d+\/\d+\/\d{4}/.test(fp[0]) && !/PO-2026-9301/.test(fp[0]) && /دفعة للمورّد/.test(fp[0]), W + ': فلتر «فواتير شراء» ⇐ الفاتورة بزرّ دفعة للمورّد');
    await pg.click('[data-debt-src="purchase"] [data-gd-inv]'); await pg.waitForTimeout(500);
    ok(await pg.evaluate(() => !!document.getElementById('gmt-popay')), W + ': زرّ الدفعة بيفتح نافذة دفعات الفاتورة نفسها (GMTPoPay)');
    await pg.evaluate(() => { const w = document.getElementById('gmt-popay'); w && w.remove(); });
    await pg.selectOption('[data-gd-src]', 'all'); await pg.waitForTimeout(250);
    // دفعة جزئية 30 من صفاء
    await pg.click(`[data-gd-pay="${safa.id}"]`);
    await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    const ins = await pg.$$('.gmtask-ov .gmtask-in'); await ins[1].fill('30');
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(1500);
    const t1 = await pg.evaluate(id => ({ owed: (document.querySelector('[data-gd-tot-owed]') || {}).textContent, rem: (document.querySelector(`[data-debt-row="${id}"] [data-debt-remain]`) || {}).textContent }), safa.id);
    ok(t1.owed === '90.00$' && t1.rem === '40.00$', W + ': دفعة جزئية 30 ⇒ الباقي 40 (مو «تمّت التسوية» كلّ أو لا شي): ' + JSON.stringify(t1));
    const evs = await H.call('/rest/v1/gmt_debt_events?debt_id=eq.' + safa.id, undefined, 'GET');
    ok(Array.isArray(evs) && evs.some(e => e.kind === 'payment' && Number(e.amount) === 30 && e.cash_box === 'admin'), W + ': الدفعة انكتبت بسجلّ الأحداث (مع صندوق الإدارة)');
    // دفعة أكبر من الباقي ⇒ ترفض داخل النافذة
    await pg.click(`[data-gd-pay="${safa.id}"]`); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    const ins2 = await pg.$$('.gmtask-ov .gmtask-in'); await ins2[1].fill('500');
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(600);
    const er = await pg.evaluate(() => (document.querySelector('.gmtask-er') || {}).textContent || '');
    ok(/أكبر من الباقي/.test(er), W + ': دفعة أكبر من الباقي ⇒ رسالة واضحة بالنافذة: ' + er.slice(0, 50));
    await pg.evaluate(() => { const c = [...document.querySelectorAll('.gmtask-ov .gmtask-b')].find(b => !b.classList.contains('pri')); c && c.click(); }); await pg.waitForTimeout(300);
    // كشف الشخص
    await pg.evaluate(() => { const a = document.querySelector('[data-gd-person]'); a && a.click(); }); await pg.waitForTimeout(500);
    const ps = await pg.evaluate(() => { const o = document.getElementById('gdebt-ov'); return o ? { modal: o.hasAttribute('data-gmt-modal'), txt: o.innerText } : null; });
    ok(ps && ps.modal && /كشف حساب/.test(ps.txt) && /الأحدث فوق/.test(ps.txt), W + ': كشف الشخص بنافذة برجوع (data-gmt-modal) والحركات الأحدث فوق');
    await pg.evaluate(() => { const o = document.getElementById('gdebt-ov'); o && o.remove(); });
    // دين جديد: الاتجاه بكلام واضح + اسم موجود بيقترح رصيده
    await pg.click('[data-gd-newbtn]'); await pg.waitForTimeout(300);
    const nw = await pg.evaluate(() => [...document.querySelectorAll('#gdebt-ov [data-gd-d]')].map(b => b.innerText.replace(/\s+/g, ' ')));
    ok(nw.length === 2 && /إلي عنده.*بيدفعلي/.test(nw[0]) && /إلو عندي.*بدفعله/.test(nw[1]), W + ': اتجاه الدين بكلام واضح (كانت «مدين لي (دائن)» وانعكست ٣ مرّات): ' + nw.join(' | '));
    await pg.click('#gdebt-ov [data-gd-d="i_owe"]');
    await pg.fill('#gd-name', 'رؤى'); await pg.fill('#gd-amount', '10'); await pg.selectOption('#gd-cash', '');
    await pg.click('#gdebt-ov [data-gd-save]'); await pg.waitForTimeout(1200);
    const t2 = await pg.evaluate(() => ({ iowe: (document.querySelector('[data-gd-tot-iowe]') || {}).textContent, ov: !!document.getElementById('gdebt-ov') }));
    ok(t2.iowe === '2410.00$' && !t2.ov, W + ': دين جديد «إلو عندي» 10 ⇒ المجموع 2410: ' + JSON.stringify(t2));
    // البحث والفلتر
    await pg.fill('[data-gd-q]', 'هادي'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => document.querySelectorAll('[data-debt-row]').length) === 1, W + ': بحث واحد بالاسم');
    // المحاسبة: الملخّص بيقرأ الباقي
    await pg.evaluate(() => switchTab('accounting')); await pg.waitForTimeout(600);
    const acc = await pg.evaluate(() => { const d = document.querySelector('[data-book-balance]'); if (d) d.open = true; return document.getElementById('app-content').innerText; });   /* (A1213 ب٨) الدفتري منطوي — منفتحه للقراءة */
    ok(/ديون رجعت للصندوق/.test(acc), W + ': المحاسبة: الدفعة اللي دخلت صندوق الإدارة بسطر بالصندوق');
    const hscroll = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(hscroll <= 1, W + ': لا تمرير أفقي');
    const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
    ok(!real.length, W + ': لا أخطاء JS ' + real.slice(0, 2).join(' / '));
    { await pg.evaluate(() => switchTab('debts', 'fin')); await pg.waitForSelector('[data-gd-q]'); await pg.fill('[data-gd-q]', ''); await new Promise(r => setTimeout(r, 400)); await pg.evaluate(() => { window.__doc = []; window.open = () => ({ closed: false, focus() {}, print() {}, document: { open() {}, close() {}, write(h) { window.__doc.push(h); } } }); const b = document.querySelector('[data-gd-doc]'); if (b) b.click(); }); await new Promise(r => setTimeout(r, 400));
      const h = await pg.evaluate(() => window.__doc[0] || ''); ok(/سند دين/.test(h) && /التوقيع/.test(h), W + ': «⋯» ⇐ «🖨️ سند الدين» بيطبعه'); if (process.env.SHOT && W < 500) { const p2 = await pg.context().newPage(); await p2.setViewportSize({ width: 1000, height: 1250 }); await p2.goto('http://127.0.0.1:' + (process.env.BASE_PORT || 8765) + '/css/style.css'); await p2.setContent(h); await new Promise(r => setTimeout(r, 700)); await p2.screenshot({ path: process.env.SHOT + '/debt.png' }); await pg.screenshot({ path: process.env.SHOT + '/debtui.png' }); } }
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
