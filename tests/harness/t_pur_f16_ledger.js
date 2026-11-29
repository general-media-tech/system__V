// (PUR-F16 · المالك seq A1202 «مافي دفعة عليها تخفيض») الدفتر بينزل بس بإلغاء دفعة حقيقي — وبسببه · تغيّر/ربط ما بيكتب «تخفيض»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [I] = await H.call('/rest/v1/import_log', [{ id: 9701, inv_number: 'PO-T-9701', inv_type: 'instant', supplier: 'مورّد الدفتر', inv_date: '2026-11-20', status: 'arrived', dest_branch: 'haleb', total_amount: 100, cash_payment: 0, items_snapshot: [] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { window.__ans = []; GMTAsk.form = async (m, o) => window.__ans.shift() || null; GMTAsk.prompt = async () => 'انكتبت غلط'; GMTAsk.confirm = async () => true; window.GMT_BOX = null; });
  const rows = async () => ((await dump()).gmt_expenses || []).filter(e => /\[PO:9701:g:/.test(e.note || '') && !e.voided);
  await pg.evaluate(id => openPoPay(id), I.id); await pg.waitForSelector('[data-popay-add]', { timeout: 8000 });
  await pg.evaluate(() => { window.__ans.push({ amount: '100', currency: 'USD', fx_rate: '', method: 'cash', ref_no: '', paid_at: '2026-11-25', due_at: '', paid_by: 'المالك', note: '' }); document.querySelector('[data-popay-add]').click(); });
  await sleep(2500);
  let R = await rows();
  ok(R.length === 1 && Number(R[0].amount) === 100, '① دفعة 100 ⇐ قيد +100 بالدفتر');
  await pg.evaluate(() => document.querySelector('[data-popay-void]').click()); await sleep(2500);
  R = await rows();
  const neg = R.find(e => Number(e.amount) < 0);
  ok(neg && Number(neg.amount) === -100 && /إلغاء دفعة: انكتبت غلط/.test(neg.note), '② إلغاء الدفعة ⇐ قيد −100 مكتوب «إلغاء دفعة: السبب» (مو «تخفيض»): ' + (neg && neg.note));
  // ③ تغيّر بلا إلغاء دفعة (مثلاً حفظ فاتورة بدفعة أقلّ) ⇐ الدفتر ما بينزل لحاله (بيسأل بسبب)
  await H.call('/rest/v1/gmt_po_payments', [{ purchase_id: 9701, kind: 'partial', amount: 60, currency: 'USD', usd: 60, paid_at: '2026-11-26', paid_by: 'المالك', voided: false }]);
  await H.call('/rest/v1/import_log?id=eq.9701', { cash_payment: 60 }, 'PATCH');
  await pg.evaluate(() => ledgerSyncId(9701, {})); await sleep(1500);
  R = await rows(); const sum1 = R.reduce((s, e) => s + Number(e.amount), 0);
  await H.call('/rest/v1/import_log?id=eq.9701', { cash_payment: 20 }, 'PATCH');
  await pg.evaluate(() => { window.__p = 0; GMTAsk.prompt = async () => { window.__p++; return null; }; return ledgerSyncId(9701, {}); }); await sleep(1500);
  R = await rows(); const sum2 = R.reduce((s, e) => s + Number(e.amount), 0);
  ok(Math.abs(sum1 - 60) < 0.01 && Math.abs(sum2 - 60) < 0.01 && await pg.evaluate(() => window.__p) === 1, '③ تخفيض بلا إلغاء دفعة ⇐ بيسأل بسبب — وبلا سبب الدفتر ما بيتغيّر: ' + sum1 + ' → ' + sum2);
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
