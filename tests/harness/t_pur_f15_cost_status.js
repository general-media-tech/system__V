// (PUR-F15 · المالك seq A1195 «في بعض مصاريف ممكن اسجّلها مدفوعة … او الدفع عند الاستلام او غير مدفوعة») حالة لكلّ مصروف عالفاتورة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  // أوروبا: جمارك 100 · شحن 60 (أجور داخل أوروبا) · محلّي 40 — البضاعة مدفوعة
  await H.call('/rest/v1/import_log', [{ id: 9801, inv_number: 'EU-T-9801', inv_type: 'germany', supplier: 'متجر أوروبي', inv_date: '2026-11-20', status: 'transit', dest_branch: 'haleb', total_amount: 500, cash_payment: 500, cost_customs: 100, cost_shipping: 60, cost_local: 40, items_snapshot: [] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { window.GMT_BOX = null; GMTAsk.confirm = async () => true; });
  await pg.evaluate(() => openPoPay('9801')); await sleep(1200);
  let parts = await pg.evaluate(() => [...document.querySelectorAll('[data-cpart]')].map(r => r.getAttribute('data-cpart') + '=' + r.getAttribute('data-cstate')));
  ok(parts.join(',') === 'cost_customs=unpaid,cost_shipping=unpaid,cost_local=unpaid', '① كلّ مصروف بسطره وحالته «⏳ غير مدفوع»: ' + parts.join(','));
  // الشحن داخل أوروبا ⇐ مدفوع · الجمارك ⇐ عند الاستلام
  await pg.click('[data-popay-cst="cost_shipping:paid"]'); await sleep(1800);
  await pg.click('[data-popay-cst="cost_customs:on_receipt"]'); await sleep(1500);
  let D = await dump(); let inv = D.import_log.find(x => x.id === 9801); const cs = typeof inv.cost_status === 'string' ? JSON.parse(inv.cost_status) : inv.cost_status;
  let led = (D.gmt_expenses || []).filter(x => /\[PO:9801:c:/.test(x.note || '') && !x.voided).reduce((s, x) => s + Number(x.amount), 0);
  ok(cs.cost_shipping.state === 'paid' && cs.cost_customs.state === 'on_receipt' && cs.cost_local.state === 'unpaid' && inv.costs_paid === false, '② الشحن ✅ مدفوع · الجمارك 📦 عند الاستلام · المحلّي ⏳ — و«كلّها» لسّا لأ');
  ok(Math.abs(led - 60) < 0.01, '② الدفتر سجّل بس المدفوع (الشحن 60): ' + led);
  const S = await pg.evaluate(() => { const p = ships.find(x => String(x.id) === '9801'); return GMTPoPay.summary(Object.assign({}, p, { cost_status: null }), []).costsDue; });
  const S2 = await pg.evaluate(async () => { const r = await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.9801&select=*', { headers: { apikey: GMT_DB.MAIN.key } }); const p = (await r.json())[0]; return GMTPoPay.summary(p, []).costsDue; });
  ok(S2 === 140, '② الباقي من التكاليف 140 (الجمارك 100 + المحلّي 40): ' + S2);
  // ③ الرجوع عن «مدفوع» ⇐ إلغاء دفع (الدفتر بينزل بسببه)
  await pg.click('[data-popay-cst="cost_shipping:unpaid"]'); await sleep(1800);
  D = await dump(); led = (D.gmt_expenses || []).filter(x => /\[PO:9801:c:/.test(x.note || '') && !x.voided);
  const neg = led.find(x => Number(x.amount) < 0);
  ok(neg && Number(neg.amount) === -60 && /إلغاء دفع شحن/.test(neg.note), '③ الرجوع عن «مدفوع» ⇐ قيد −60 «إلغاء دفع شحن»: ' + (neg && neg.note));
  // ④ الوصول ⇐ تذكير «عند الاستلام»
  await pg.evaluate(() => { const w = document.getElementById('gmt-popay'); w && w.remove(); window.__rem = ''; GMTAsk.choose = async (m) => { window.__rem = m; return 'later'; }; });
  await H.call('/rest/v1/import_log?id=eq.9801', { status: 'arrived' }, 'PATCH');
  await pg.evaluate(async () => { const p = ships.find(x => String(x.id) === '9801'); const r = await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.9801&select=*', { headers: { apikey: GMT_DB.MAIN.key } }); Object.assign(p, (await r.json())[0]); await remindOnReceipt(9801); });
  ok(/عند الاستلام/.test(await pg.evaluate(() => window.__rem)) && /جمارك 100\.00\$/.test(await pg.evaluate(() => window.__rem)), '④ لمّا تنستلم ⇐ تذكير «عليك تدفع عند الاستلام: جمارك 100$»');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
