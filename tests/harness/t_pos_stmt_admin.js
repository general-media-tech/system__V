// (POS-S01k الباقي) كشف الأدمن الشهري: عمود الربح + عدّاد «بلا كلفة» · أوّل/آخر الصندوق · «تعديل خلفي بعد القفل» · «تصحيحات أشهر سابقة» · كشف الصندوق الكامل للأدمن.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa', SHOT = process.env.SHOT_DIR;
const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)), PM = prev.toISOString().slice(0, 7), CM = now.toISOString().slice(0, 7);
const d = (day) => PM + '-' + day + 'T10:00:00Z', recent = new Date(Date.now() - 5 * 60000).toISOString();
const REM = 'bbbbbbb1-0000-4000-8000-000000000001', REV = 'bbbbbbb2-0000-4000-8000-000000000002';
const inv = (id, no, total, day) => ({ id, inv_number: no, branch_key: BK, total, paid_amount: total, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', sale_type: total < 0 ? 'مرتجع' : 'نقدي', created_at: day });
async function open() {
  const r = await H.open('admin_pos.html', { init: H.ADMIN_INIT + ';window.GMTSandbox={active:true};', w: 390, h: 860, wait: 6000 });
  await r.pg.waitForFunction(() => window.allInvoices && window.allInvoices.length && window.GMTSettlements, null, { timeout: 20000 }).catch(() => {});
  return r;
}
/* نافذة الطباعة وهمية: منلقط الورقة كنصّ */
const sheet = (pg, ym, bk = BK) => pg.evaluate(async ([m, b]) => { let h = ''; await buildStatement(m, b, '', '', { document: { open() {}, write(x) { h += x; }, close() {} } }); return h; }, [ym, bk]);
const plain = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
(async () => {
  await H.seed();
  const PR = await H.call('/rest/v1/products', [{ name: 'منتج كلفته 30', barcode: 'SA1', price: 50, cost_price: 30, daraa: 5 }, { name: 'منتج مجهول', barcode: 'SA2', price: 70, cost_price: 0, daraa: 5 }]);
  await H.call('/rest/v1/invoices', [inv(9301, 'A-1', 100, d('05')), inv(9302, 'A-2', 50, d('06')), inv(9303, 'A-3', 70, d('07')), inv(9304, 'A-4', -50, d('08'))]);
  await H.call('/rest/v1/invoice_items', [
    { invoice_id: 9301, product_id: PR[0].id, product_name: PR[0].name, qty: 1, unit_price: 100, cost_price: 60 },
    { invoice_id: 9302, product_id: PR[0].id, product_name: PR[0].name, qty: 1, unit_price: 50 },
    { invoice_id: 9303, product_id: PR[1].id, product_name: PR[1].name, qty: 1, unit_price: 70 },
    { invoice_id: 9304, product_id: PR[0].id, product_name: PR[0].name, qty: -1, unit_price: 50, cost_price: 30 }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 8301, invoice_id: 9301, branch_key: BK, amount: 10, approved: true, approved_at: d('05'), paid: false, created_at: d('05') }]);
  await H.call('/rest/v1/branch_transfers', [{ id: REM, branch_key: BK, type: 'remit', kind: 'withdraw', status: 'received', amount: 120, created_at: d('20'), transfer_date: PM + '-20' }]);
  let o = await open(), pg = o.pg;
  // ① عمود الربح
  let h = await sheet(pg, PM), t = plain(h);
  const row = (no) => { const m = new RegExp('<tr class="(?:inv|ret)">(?:(?!</tr>)[\\s\\S])*?' + no + '[\\s\\S]*?</tr>').exec(h); return m ? plain(m[0]) : ''; };
  ok(/30\.00\s*$/.test(row('A-1')), '① لقطة الكلفة: 100 − 60 − عمولة 10 = 30: ' + row('A-1'));
  ok(/20\.00\s+كلفة حالية\s*$/.test(row('A-2')), '① بلا لقطة ⇐ الكلفة الحالية ومعلَّمة: 50 − 30 = 20: ' + row('A-2'));
  ok(/بلا كلفة\s*$/.test(row('A-3')), '① كلفة غير معروفة ⇐ «⚠️ بلا كلفة»: ' + row('A-3'));
  ok(/-20\.00\s*$/.test(row('A-4')), '① المرتجع بيرجّع ربحه: −50 + 30 = −20');
  const sum = plain((/<div id="pf-sum"[\s\S]*?<\/div>/.exec(h) || [''])[0]);
  ok(/\$30\.00\s*من 3 فاتورة/.test(sum) && /1\s*فاتورة بلا كلفة/.test(sum) && /70\.00/.test(sum) && /1 فاتورة انحسبت على الكلفة الحالية/.test(sum), '① المجموع 30 من ٣ · وفاتورة وحدة بلا كلفة (70) ما دخلت: ' + sum);
  /* نفس قاعدة invProfit بباقي شاشات الأدمن */
  ok(await pg.evaluate(() => [9301, 9302, 9304].reduce((s, id) => s + invProfit(allInvoices.find((i) => i.id === id)), 0)) === 30, '① نفس invProfit تبع باقي الشاشات');
  /* الورقة بتنعطى للموظّف ⇒ الربح مخفي لحدّ ما الأدمن يكبس */
  { const p2 = await o.ctx.newPage(); await p2.setContent(h.replace(/<script[\s\S]*?<\/script>/g, '')); const vis = () => p2.evaluate(() => [...document.querySelectorAll('.pf,.pfb')].filter((e) => e.getClientRects().length).length);
    const before = await vis(); await p2.click('#pf-btn'); const after = await vis(); await p2.setViewportSize({ width: 1100, height: 900 }); if (SHOT) await p2.screenshot({ path: SHOT + '/sheet.png', fullPage: true });
    await p2.emulateMedia({ media: 'print' }); const bar = await p2.evaluate(() => getComputedStyle(document.querySelector('.np')).display); await p2.close();
    ok(before === 0 && after > 5 && bar === 'none', '① الربح مخفي افتراضياً (A1806) · زرّ «💰 أظهر» بيبيّنه · والزرّ ما بينطبع'); }
  const h2 = await pg.evaluate(async (m) => { const f = GMTRole.isAdmin; GMTRole.isAdmin = () => false; let x = ''; try { await buildStatement(m, 'daraa', '', '', { document: { open() {}, write(y) { x += y; }, close() {} } }); } finally { GMTRole.isAdmin = f; } return x; }, PM);
  ok(h2.length > 500 && !/الربح|ربح الفواتير|pf-btn|بلا كلفة/.test(h2.replace(/<style[\s\S]*?<\/style>/g, '')), '① غير الأدمن: ولا كلمة ربح/كلفة بالورقة');
  // ② أوّل/آخر الشهر
  ok(/الصندوق أوّل الشهر \$0\.00/.test(t) && /الصندوق آخر الشهر \$50\.00/.test(t) && !/شهر مقفول/.test(t), '② الصندوق: أوّله 0 وآخره 170 − 120 = 50 · لسّا مو مقفول');
  // ③ القفل ⇐ مطابق
  await pg.evaluate((bk) => { window.__gmtCashLocks = {}; return GMTSettlements.open(bk); }, BK); await pg.waitForTimeout(700);
  await pg.evaluate(async (m) => { await GMTSettlements.closePeriod('month'); const e = document.getElementById('cp-month'); e.value = m; e.dispatchEvent(new Event('change')); document.getElementById('cp-go').click(); }, PM);
  await pg.waitForSelector('.gmtask-ov button', { timeout: 8000 }).catch(() => {}); await pg.evaluate(() => { const b = document.querySelector('.gmtask-ov button'); if (b) b.click(); }); await pg.waitForTimeout(1500);
  t = plain(await sheet(pg, PM)); ok(/شهر مقفول/.test(t) && !/تعديل خلفي/.test(t), '③ بعد القفل: «🔒 شهر مقفول» بلا شارة تعديل');
  // ④ دفع جزئي بعد القفل (تقسيم عمولة) + عكس بالشهر الحالي ⇒ مو «تعديل خلفي»
  const quiet = await pg.evaluate(async ([bk, rem, rev, at]) => {
    const c = allComm.find((x) => String(x.id) === '8301'); c.amount = 6; allComm.push({ id: 8399, invoice_id: 9301, branch_key: bk, amount: 4, approved: true, paid: false, created_at: at, created_by: 'auto_split', origin_key: 'split:8301:GMT-S-1' });
    allTransfers.push({ id: rev, branch_key: bk, type: 'reversal', kind: 'reversal:' + rem, status: 'received', amount: 120, created_at: at, transfer_date: at.slice(0, 10) });
    const [r] = await sb('GET', '/rest/v1/gmt_settlements?kind=eq.month_close'); return GMTSettlements.closeDrift(bk, r); }, [BK, REM, REV, recent]);
  ok(quiet && quiet.drift === false, '④ دفع جزئي بعد القفل + عكس بالشهر الحالي ⇐ ما بيطلع إنذار غلط: ' + JSON.stringify((quiet || {}).diffs));
  h = await sheet(pg, CM); t = plain(h);
  ok(/تصحيحات أشهر سابقة \(1\) \$120\.00/.test(t) && /الصندوق أوّل الشهر \$50\.00/.test(t) && /الصندوق آخر الشهر \$170\.00/.test(t), '④ كشف هالشهر: «تصحيحات أشهر سابقة 120» · 50 ⇐ 170');
  const M = await pg.evaluate(([pm, cm]) => { const R = GMTSettlements.statementRows('daraa', ''), a = GMTSettlements.statementMonth(R, pm), b = GMTSettlements.statementMonth(R, cm); return { wd: a.cats.wd && a.cats.wd.sum, afix: !!a.cats.fix, aclose: a.close, prev: b.prevFix, bopen: b.open, bclose: b.close }; }, [PM, CM]);
  ok(M.wd === -120 && !M.afix && M.aclose === 50 && M.prev.n === 1 && M.prev.sum === 120 && M.bclose === 170, '④ كشف الشهر المقفول ما تغيّر (السحب بفئته) والعكس بيبان بالشهر الجديد: ' + JSON.stringify(M));
  // ⑤ تعديل خلفي حقيقي ⇒ الشارة بكلّ الأماكن
  await pg.evaluate((x) => { allInvoices.push(x); }, inv(9310, 'A-9', 25, d('15')));
  h = await sheet(pg, PM); t = plain(h); ok(/تعديل خلفي بعد القفل/.test(t) && /المبيعات: كان \$170\.00 وصار \$195\.00/.test(t), '⑤ فاتورة انزادت بتاريخ شهر مقفول ⇐ «⚠️ تعديل خلفي» بالأرقام: ' + (/⚠️ في تعديل.{0,160}/.exec(t) || [''])[0]);
  await pg.evaluate((bk) => GMTSettlements.open(bk), BK); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => /تعديل خلفي/.test((document.getElementById('st-history') || {}).innerText || '')), '⑤ والشارة على سطر القفل بسجلّ التسويات');
  await pg.evaluate(() => GMTSettlements.statement()); await pg.waitForTimeout(900);
  await pg.evaluate((m) => { const s = document.querySelector('#st-dlg [data-stmt-mon]'); s.value = m; s.dispatchEvent(new Event('change')); }, PM);
  ok(await pg.evaluate(() => !!document.querySelector('#st-dlg [data-stmt-closed] [data-close-drift]')), '⑤ وبـ«📜 كشف تفصيلي» لمّا تختار الشهر المقفول');
  await pg.evaluate((m) => { const s = document.querySelector('#st-dlg [data-stmt-mon]'); s.value = m; s.dispatchEvent(new Event('change')); }, CM);
  ok(await pg.evaluate(() => /أشهر سابقة/.test((document.querySelector('#st-dlg [data-stmt-prevfix]') || {}).innerText || '')), '⑤ وسطر «تصحيحات أشهر سابقة» بكشف هالشهر');
  await pg.evaluate(() => document.querySelector('#st-dlg #stmt-x').click()); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => document.querySelectorAll('[id="settl-ov"]').length) === 1, '⑥ الحساب الجاري نافذة وحدة (كانت تتراكم مع كلّ عملية)');
  // ⑥ كبسة على رقم الصندوق عند الأدمن ⇐ الكشف الكامل
  await pg.click('[data-box-why]'); await pg.waitForTimeout(500);
  const cv = await pg.evaluate(() => ({ bal: (document.querySelector('#st-dlg [data-cash-bal]') || {}).innerText, box: GMTCash.expected(allInvoices.filter((i) => i.branch_key === 'daraa'), allTransfers.filter((x) => x.branch_key === 'daraa')).balance, sign: !!document.querySelector('#st-dlg [data-cash-per="last"]'), bad: !!document.querySelector('[data-cash-bad]') }));
  ok(cv.bal === '$' + cv.box && cv.sign && !cv.bad, '⑥ (F25) كبسة على «بصندوق الفرع الآن» ⇐ كشف بنفس الرقم + «الشهر الماضي» للأدمن: ' + JSON.stringify(cv));
  if (SHOT) await pg.screenshot({ path: SHOT + '/admincash390.png' });
  await pg.click('[data-cash-x]'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !document.getElementById('st-dlg') && !!document.getElementById('st-full-stmt')), '⑥ «رجوع» بيسكّر · وزرّ «📒 الكشف الكامل» موجود بـ«حركات الصندوق»');
  await pg.click('[data-settl-x]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !document.getElementById('settl-ov')), '⑥ زرّ «إغلاق» بالحساب الجاري بيسكّر (كان ميّت)');
  // ⑦ مطابقة المعرّف تامّة: عكس الحركة 1 ما بيمسّ الحركة 12 (كانت بادئة)
  const ids = await pg.evaluate(() => { const T = (id, type, amount, kind, at) => ({ id, branch_key: 'x', type, kind, amount, status: 'received', created_at: at });
    const R = GMTSettlements.statementCore({ transfers: [T(1, 'remit', 5, 'withdraw', '2026-01-01T10:00:00Z'), T(12, 'remit', 7, 'withdraw', '2026-01-02T10:00:00Z'), T(20, 'reversal', 5, 'reversal:1', '2026-01-03T10:00:00Z')] }), M = GMTSettlements.statementMonth(R, 'ALL');
    return { wd: M.cats.wd && M.cats.wd.sum, fix: M.cats.fix, close: M.close, exp: R.expected }; });
  ok(ids.wd === -7 && ids.fix.n === 2 && ids.fix.sum === 0 && ids.close === -7 && ids.exp === -7, '⑦ عكس بـkind بس (زرّ ↩️ عكس) ⇐ الأصل وعكسه «تصحيح» صافيه صفر والحركة 12 ما انلمست: ' + JSON.stringify(ids));
  ok(!o.errs.filter((e) => !/404|400|Failed|favicon|ERR_/.test(e)).length, 'بلا أخطاء JS: ' + o.errs.filter((e) => !/404|400|Failed|favicon|ERR_/.test(e)).slice(0, 2).join(' | '));
  await o.browser.close();
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
