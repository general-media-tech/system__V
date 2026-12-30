// (ADM-X06 · SH-D07 · seq A1939) نقطة البيع والأدمن: openExpenseRequest · openPrintThermal · executeAdminInvoice · openStockTransferDetailAdmin — فعل + حالة سلبيّة لكلّ دالّة.
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
const get = q => H.call('/rest/v1/' + q, undefined, 'GET');
(async () => {
  await H.seed();
  const [P, Q] = await H.call('/rest/v1/products', [{ name: 'صنف حراري', barcode: 'THR1', price: 25, wholesale_price: 20, net_cost: 15, cost_price: 10, daraa: 4 }, { name: 'صنف ثاني', barcode: 'THR2', price: 7, wholesale_price: 6, net_cost: 5, cost_price: 3, daraa: 4 }]);
  const [I1, I2] = await H.call('/rest/v1/invoices', ['ADM-T1', 'ADM-T2'].map(n => ({ inv_number: n, branch_key: 'daraa', branch: 'daraa', total_usd: 25, total: 25, status: 'paid', admin_exec_status: 'pending', created_at: new Date().toISOString(), items: [] })));
  const [T, T0] = await H.call('/rest/v1/branch_stock_transfers', ['TRF-DT1', 'TRF-DT2'].map(n => ({ transfer_number: n, from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', created_at: new Date().toISOString() })));
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: T.id, product_id: P.id, product_name: P.name, qty: 2, unit_cost: 10, sale_price: 25 }, { transfer_id: T.id, product_id: Q.id, product_name: Q.name, qty: 3, unit_cost: 3, sale_price: 7 }, { transfer_id: T0.id, product_id: Q.id, product_name: 'بند نقل ثاني', qty: 9, unit_cost: 1, sale_price: 1 }]);

  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 }), pg = o.pg;
  let down = '', code = 503;
  await pg.route(/\/rest\/v1\/(gmt_expenses|invoices)(\?|$)/, r => down && r.request().url().includes(down) && r.request().method() !== 'GET' ? r.fulfill({ status: code, contentType: 'application/json', body: '{"message":"down"}' }) : r.fallback());
  await pg.evaluate(() => { window.__m = []; window.__p = []; const t0 = showToast; showToast = window.showToast = function (m) { __m.push(String(m)); return t0.apply(this, arguments); };
    GMTUI.confirm = async () => window.__yes !== false; _posPrintHtml = window._posPrintHtml = h => { __p.push(h); }; _thermalShow = window._thermalShow = mk => { __p.push(mk(80)); }; });
  const msgs = () => pg.evaluate(() => __m.splice(0).join(' | '));

  /* openExpenseRequest */
  const exp = async (t, a) => { await pg.fill('#ex-title', t); await pg.fill('#ex-amount', a); await pg.selectOption('#ex-cur', 'usd'); await pg.click('#ex-save'); await pg.waitForTimeout(700); return pg.evaluate(() => document.getElementById('ex-err').textContent); };
  const rows = () => get('gmt_expenses?title=eq.' + encodeURIComponent('أجرة اختبار') + '&select=*');
  await pg.evaluate(() => openExpenseRequest()); await pg.waitForSelector('#ex-title');
  let e = await exp('أجرة اختبار', '0'); ok(/مبلغ/.test(e) && !(await rows()).length, 'openExpenseRequest: صفر مرفوض: ' + e);
  e = await exp('أجرة اختبار', '-5'); ok(/مبلغ/.test(e) && !(await rows()).length, 'openExpenseRequest: سالب مرفوض');
  e = await exp('', '5'); ok(/البند/.test(e) && !(await rows()).length, 'openExpenseRequest: بلا بند مرفوض');
  /* القاعدة رفضت الطلب نفسه ⇐ بيقولها واللي انكتب بيضلّ */
  code = 400; down = 'gmt_expenses'; e = await exp('أجرة اختبار', '12'); down = ''; let m = await msgs();
  ok(/تعذّر/.test(e) && !/✅/.test(m) && !(await rows()).length && await pg.inputValue('#ex-title') === 'أجرة اختبار', 'openExpenseRequest: القاعدة رفضت ⇐ بيقولها واللي انكتب بيضلّ');
  /* القاعدة واقفة ⇐ بينحفظ عالجهاز مرّة وحدة وما بيقول «انبعت» */
  code = 503; down = 'gmt_expenses'; await exp('أجرة اختبار', '12'); down = ''; m = await msgs();
  const q = await pg.evaluate(async () => { const a = (await GMTOfflineOps.list()).filter(o => o.type === 'expense'); for (const o of a) await GMTOfflineOps.remove(o.id); return a.map(o => o.row.title + '|' + o.row.amount); });
  ok(/انحفظ المصروف على الجهاز/.test(m) && !/✅/.test(m) && !(await rows()).length && q.length === 1 && q[0] === 'أجرة اختبار|12', 'openExpenseRequest: القاعدة واقفة ⇐ محفوظ عالجهاز مرّة وحدة بلا «تمّ»: ' + m);
  await exp('أجرة اختبار', '12'); let r = await rows(); m = await msgs();
  ok(r.length === 1 && Number(r[0].amount) === 12 && r[0].currency === 'usd' && r[0].approved === false && r[0].branch_key === await pg.evaluate(() => branch.key) && /✅/.test(m), 'openExpenseRequest: سطر واحد لفرعه وناطر الموافقة');
  await pg.click('#ex-x'); await pg.waitForTimeout(300);

  /* openPrintThermal */
  await pg.evaluate(() => { cart = {}; openPrintThermal(); }); m = await msgs();
  ok(/فارغة/.test(m) && !(await pg.evaluate(() => __p.length)), 'openPrintThermal: سلّة فاضية ⇐ لا طباعة');
  await pg.evaluate(([p, q]) => { cart = {}; cart[p.id] = { prod: p, qty: 2, price: 25, _seq: 1 }; cart[q.id] = { prod: q, qty: 1, price: 7, _seq: 2 }; openPrintThermal(); }, [P, Q]);
  const pr = await pg.evaluate(() => __p.splice(0)), txt = (pr[0] || '').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  ok(pr.length === 1 && /صنف حراري/.test(txt) && /صنف ثاني/.test(txt) && /(?<![\d.])57(\.0+)?(?![\d.])/.test(txt), 'openPrintThermal: ورقة وحدة بالصنفين والمجموع 57');
  ok(/data-paper="(80|58)"/.test(pr[0] || '') && !/\{\{\w+\}\}/.test(pr[0] || ''), 'openPrintThermal: مقاس الرول ولا خانة ناقصة'); await pg.evaluate(() => { cart = {}; }); await msgs();

  /* executeAdminInvoice */
  const inv = async i => (await get('invoices?id=eq.' + i.id + '&select=*'))[0];
  await pg.evaluate(L => { allHistoryInvoices = L; window.__h = []; printHistoricalInvoice = window.printHistoricalInvoice = v => __h.push(v.inv_number); renderInvoiceHistory = window.renderInvoiceHistory = () => {}; }, [I1, I2]);
  await pg.evaluate(() => { window.__yes = false; }); await pg.evaluate(id => executeAdminInvoice(id), I1.id); ok((await inv(I1)).admin_exec_status === 'pending', 'executeAdminInvoice: «لا» ⇐ ما تغيّر شي');
  await pg.evaluate(() => { window.__yes = true; }); down = 'invoices'; await pg.evaluate(id => executeAdminInvoice(id), I1.id); down = ''; m = await msgs();
  ok(!/✅/.test(m) && (await inv(I1)).admin_exec_status === 'pending' && !(await pg.evaluate(() => __h.length)), 'executeAdminInvoice: القاعدة واقفة ⇐ لا «تمّ» ولا طباعة: ' + m);
  await pg.evaluate(id => executeAdminInvoice(id), I1.id); m = await msgs(); const x = await inv(I1);
  ok(x.admin_exec_status === 'executed' && x.admin_exec_by && Number(x.total_usd) === 25 && (await inv(I2)).admin_exec_status === 'pending' && /✅/.test(m) && (await pg.evaluate(() => __h.join())) === 'ADM-T1', 'executeAdminInvoice: الفاتورة الصحيحة بس، المبلغ ثابت، وانطبعت مرّة');
  await pg.evaluate(() => executeAdminInvoice('مو-موجودة')); ok(/غير موجودة/.test(await msgs()), 'executeAdminInvoice: رقم غلط ⇐ رسالة');
  const e1 = o.errs.filter(z => !/favicon|Failed to load resource|\b503\b|down/.test(z)); ok(!e1.length, 'نقطة البيع بلا أخطاء JS: ' + JSON.stringify(e1.slice(0, 3)));
  await o.browser.close();

  /* openStockTransferDetailAdmin */
  const a = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1200, h: 900, mobile: false, wait: 4000 }), ap = a.pg;
  let cut = false; await ap.route(/\/rest\/v1\/stock_transfer_items/, r => cut ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"down"}' }) : r.fallback());
  const det = async t => { await ap.evaluate(async ([t]) => { allStockTransfersAdmin = [t]; await openStockTransferDetailAdmin(t.id); }, [t]); await ap.waitForTimeout(300); return ap.evaluate(() => document.getElementById('modal-title').textContent + ' ' + document.getElementById('modal-body').textContent.replace(/\s+/g, ' ')); };
  let d = await det(T);
  ok(/TRF-DT1/.test(d) && /صنف حراري × 2/.test(d) && /صنف ثاني × 3/.test(d) && !/بند نقل ثاني/.test(d), 'openStockTransferDetailAdmin: بنود هالنقل بس');
  ok(/القطع: 5/.test(d) && /\$29\.00/.test(d) && /\$71\.00/.test(d) && /\$42\.00/.test(d), 'openStockTransferDetailAdmin: قطع 5 · كلفة 29 · مبيع 71 · ربح 42');
  cut = true; d = await det(T); cut = false; ok(/ما قدرنا/.test(d) && !/القطع: 0/.test(d), 'openStockTransferDetailAdmin: البنود ما وصلت ⇐ بيقولها وما بيعرض صفر');
  ok((await get('branch_stock_transfers?id=eq.' + T.id + '&select=status'))[0].status === 'pending', 'openStockTransferDetailAdmin: قراءة بس، حالة النقل ثابتة');
  await a.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
