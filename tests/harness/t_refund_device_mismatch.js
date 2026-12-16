// (WAR-D01j · seq 1039) مرتجع جزئي لقطعة وحدة + رقم جهاز ممسوح: ∈ الفاتورة ⇒ يُعتمد · مختلف ⇒ موافقة أدمن + سبب + تسجيل، وما بيتعلّم أيّ جهاز «مرتجع»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(250); } };
const A = '356938035643809', B = '490154203237518', X = '111111111111119';
async function run(scan, auth, why) {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'موبايل تجربة', barcode: 'SRT1', price: 100, cost_price: 70, daraa: 5, serial_req: 'imei' }]);
  const [I] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-SR1', branch_key: 'daraa', branch_name: 'درعا', total: 200, paid_amount: 200, remaining_amount: 0, payment_status: 'paid', sale_type: 'sale', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: I.id, product_id: P.id, product_name: P.name, qty: 2, unit_price: 100, price: 100, serials: [{ code: A, kind: 'imei' }, { code: B, kind: 'imei' }] }]);
  await H.call('/rest/v1/gmt_serials', [{ code: A, kind: 'imei', status: 'sold', product_id: P.id, sale_invoice_id: String(I.id), sale_inv_number: 'S-SR1', history: [] }, { code: B, kind: 'imei', status: 'sold', product_id: P.id, sale_invoice_id: String(I.id), sale_inv_number: 'S-SR1', history: [] }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  await pg.evaluate(([scan, auth, why]) => { window.__logs = []; window.__asked = 0;
    GMTAsk.form = async (m, o) => { const v = {}; o.fields.forEach(f => v[f.k] = f.k === 'scan' ? scan : '490154203237518'); if (o.submit && o.submit(v) !== true) return null; return v; };
    window.GMTAuth = Object.assign(window.GMTAuth || {}, { ask: async () => { window.__asked++; return auth; } }); GMTAsk.prompt = async () => why;
    window.GMTAudit = Object.assign(window.GMTAudit || {}, { log: e => { window.__logs.push(e.action + ':' + (e.reason || '') + ':' + (e.newValue || '')); } }); }, [scan, auth, why]);
  await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1800)); }); await pg.evaluate(id => startRefundFromHistory(id), I.id); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { setRefundType('partial'); const it = refundItems[0]; refundSelections[it.id || it.product_id] = 1; });
  await pg.evaluate(() => confirmRefund()); await pg.waitForTimeout(2500); await closeDialogs(pg);
  const S = (await dump()).gmt_serials, st = c => (S.find(x => x.code === c) || {}).status, o = await pg.evaluate(() => ({ logs: window.__logs, asked: window.__asked }));
  await browser.close(); return { st, A: st(A), B: st(B), o };
}
(async () => {
  let r = await run(B, true, 'x'); ok(r.B === 'returned' && r.A === 'sold' && r.o.asked === 0, 'مسح جهاز من الفاتورة ⇒ يُعتمد (B مرتجع) بلا موافقة أدمن');
  r = await run(X, true, 'العميل أحضر جهاز بديل بموافقة المالك'); ok(r.A === 'sold' && r.B === 'sold' && r.o.asked === 1 && r.o.logs.some(l => /^refund_device_mismatch:العميل أحضر/.test(l) && l.endsWith(X)), 'جهاز مختلف + موافقة + سبب ⇒ مسجَّل بالتدقيق وما انعلّم أيّ جهاز: ' + JSON.stringify(r.o.logs));
  r = await run(X, false, 'سبب'); ok(r.A === 'sold' && r.B === 'sold' && r.o.asked === 1 && !r.o.logs.some(l => /^refund_device_mismatch/.test(l)), 'جهاز مختلف بلا موافقة أدمن ⇒ الإرجاع ما بيكمل');
  r = await run(X, true, ''); ok(r.A === 'sold' && r.B === 'sold' && !r.o.logs.some(l => /^refund_device_mismatch/.test(l)), 'جهاز مختلف + موافقة بلا سبب ⇒ ما بيكمل');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
