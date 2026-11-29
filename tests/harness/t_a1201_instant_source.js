// (المالك seq A1196 · A1200 · A1201) الشراء الفوري: «من وين؟» + الخانة الفاضية = غير مدفوعة
//  ① دفعة فاضية ⇐ cash_payment = 0 (كانت «مدفوعة كلها» ⇐ الكروما PO-0058 انكتبت مدفوعة 180$ «دفعها: محمد خير» بلا ما حدا يكتب)
//  ② «🏦 صندوق الإدارة» ⇐ قيد الدفتر عليه «من: الصندوق» ⇐ بينقص الصندوق
//  ③ «💼 من جيبي» ⇐ «من: جيب المالك» ⇐ تمويل من المالك (ما بينقص الصندوق)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كروما تجربة', barcode: 'KR-T1', price: 80, wholesale_price: 65, net_cost: 24, cost_price: 18, haleb: 0 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; GMTAsk.choose = async (m, o) => (o.choices && o.choices[0] && o.choices[0].k) || null; });
  const save = async (cash, payer, sup) => {
    await pg.evaluate(([a, cash, payer, sup]) => {
      openInstantModal(); insCart = []; insAddToCart(a); const c = insCart[0]; c.qty = 2; c.unitPrice = 50;
      document.getElementById('ins-supplier').value = sup; document.getElementById('ins-cash-payment').value = cash;
      const sel = document.getElementById('ins-payer'); sel.value = payer; if (sel.onchange) sel.onchange();
      return saveInstantPurchase();
    }, [A.id, cash, payer, sup]);
    await sleep(3500);
  };
  const lab = await pg.evaluate(() => { openInstantModal(); return { opts: [...document.querySelectorAll('#ins-payer option')].map(o => o.value + '=' + o.textContent), ph: document.getElementById('ins-cash-payment').placeholder }; });
  ok(lab.opts.some(o => /^pocket=.*ضخّ منّي/.test(o)) && lab.opts.some(o => /^=.*من صندوق الإدارة/.test(o)) && lab.opts.some(o => /^loan=.*دين من شخص/.test(o)), '«من دفع؟» بنفس خيارات «من وين؟»: 🏦 من صندوق الإدارة · 💼 ضخّ منّي · 🤝 دين من شخص: ' + lab.opts.slice(0, 3).join(' | '));
  await pg.evaluate(() => { const m = document.getElementById('instantModal'); m && m.classList.remove('open'); });
  await save('', '', 'مورّد فاضي');
  let D = await H.call('/__dump', undefined, 'GET');
  const i1 = (D.import_log || []).find(x => x.supplier === 'مورّد فاضي');
  ok(i1 && Number(i1.cash_payment) === 0, '① الخانة الفاضية ⇐ غير مدفوعة (cash_payment 0): ' + (i1 && i1.cash_payment));
  ok(!(D.gmt_expenses || []).some(e => i1 && new RegExp('\\[PO:' + i1.id + ':').test(e.note || '') && Number(e.amount) > 0), '① وما في قيد دفع بالدفتر');
  await save('100', '', 'مورّد صندوق');
  D = await H.call('/__dump', undefined, 'GET');
  const i2 = (D.import_log || []).find(x => x.supplier === 'مورّد صندوق');
  const e2 = (D.gmt_expenses || []).find(e => i2 && new RegExp('\\[PO:' + i2.id + ':g').test(e.note || ''));
  ok(e2 && /من: الصندوق/.test(e2.note) && Number(e2.amount) === 100, '② «صندوق الإدارة» ⇐ قيد 100 عليه «من: الصندوق»: ' + (e2 && e2.note));
  await save('100', 'pocket', 'مورّد جيب');
  D = await H.call('/__dump', undefined, 'GET');
  const i3 = (D.import_log || []).find(x => x.supplier === 'مورّد جيب');
  const e3 = (D.gmt_expenses || []).find(e => i3 && new RegExp('\\[PO:' + i3.id + ':g').test(e.note || ''));
  const f3 = (D.gmt_fin_moves || []).find(f => i3 && f.ref === 'po:' + i3.id);
  ok(e3 && /من: الصندوق/.test(e3.note) && f3 && f3.kind === 'owner_in' && Number(f3.amount) === 100, '③ «ضخّ منّي» (A1213 ب٣ نموذج واحد) ⇐ ضخّ مالك 100 مربوط بالفاتورة + الدفعة من الصندوق: ' + (e3 && e3.note));
  const src = await pg.evaluate(([n2, n3]) => [GMTLedger.fundSource({ note: n2, amount: 100, created_at: new Date().toISOString() }), GMTLedger.fundSource({ note: n3, amount: 100, created_at: new Date().toISOString() })], [e2 && e2.note, e3 && e3.note]);
  ok(src[0] === 'cash' && src[1] === 'cash', '②③ الدفعتين من الصندوق — والضخّ بحساب المالك (gmt_fin_moves): ' + src.join(','));
  // (A1203) «🤝 دين من شخص» بالشراء الفوري ⇐ دين + دخل للصندوق
  await pg.evaluate(([a]) => { openInstantModal(); insCart = []; insAddToCart(a); const c = insCart[0]; c.qty = 1; c.unitPrice = 70;
    document.getElementById('ins-supplier').value = 'مورّد سلفة'; document.getElementById('ins-cash-payment').value = '70';
    const sel = document.getElementById('ins-payer'); sel.value = 'loan'; if (sel.onchange) sel.onchange();
    sel.closest('[data-payer-box]').querySelector('[data-payer-name]').value = 'خالد'; return saveInstantPurchase(); }, [A.id]);
  await sleep(3500);
  D = await H.call('/__dump', undefined, 'GET');
  const dl = (D.gmt_manual_debts || []).find(d => d.person_name === 'خالد'), ev = dl && (D.gmt_debt_events || []).find(e => String(e.debt_id) === String(dl.id));
  ok(dl && dl.direction === 'i_owe' && Number(dl.amount) === 70 && ev && ev.cash_box === 'admin', '④ «🤝 دين من شخص» ⇐ دين «إلو عندي» 70 لخالد + دخل لصندوق الإدارة');
  // الكاش ما بيكفّي ⇐ سؤال «من وين؟»
  let asked = '';
  await pg.evaluate(() => { window.GMT_BOX = { cash: 10, from: '2026-11-29', cached: true }; window.__asked = ''; GMTAsk.choose = async (m) => { window.__asked = m; return null; }; });
  await pg.evaluate(([a]) => { openInstantModal(); insCart = []; insAddToCart(a); insCart[0].qty = 1; insCart[0].unitPrice = 90; document.getElementById('ins-supplier').value = 'مورّد كاش';
    document.getElementById('ins-cash-payment').value = '90'; const sel = document.getElementById('ins-payer'); sel.value = ''; if (sel.onchange) sel.onchange(); return saveInstantPurchase(); }, [A.id]);
  await sleep(800); asked = await pg.evaluate(() => window.__asked);
  D = await H.call('/__dump', undefined, 'GET');
  ok(/الكاش الفعلي بالصندوق 10\.00\$/.test(asked) && /من وين المصاري/.test(asked) && !(D.import_log || []).some(x => x.supplier === 'مورّد كاش'), '⑤ الدفعة أكبر من الكاش ⇐ بيسأل «من وين؟» (وإلغاء السؤال ما بيحفظ)');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
