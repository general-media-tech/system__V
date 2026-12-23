// (PUR-F54 · المالك seq 2337 «تجربة مستخدم حقيقي») نفس القطعة برقمها من أوّلها لآخرها على قاعدة وحدة:
// فاتورة شراء ⇐ استلام لدرعا ⇐ بيع بمسح رقمها ⇐ كفالة لحالها ⇐ مرتجع ⇐ بيعها مرّة تانية. بعد كلّ خطوة: المخزون · حالة الرقم · الكفالة. الأرقام اصطناعية.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
const S1 = 'UJ00000001', S2 = 'UJ00000002';
(async () => {
  await H.seed(); await H.call('/__opts', { transit_trigger: true });
  const [CAM] = await H.call('/rest/v1/products', [{ name: 'كاميرا رحلة القطعة', barcode: 'UJ-CAM', price: 300, wholesale_price: 250, cost_price: 200, china: 2, haleb: 0, daraa: 0, category: 'الكاميرات › أوبن بوكس ومستعمل', group_name: 'اوبن بوكس ومستعمل', serial_req: 'both' }]);
  await H.call('/rest/v1/import_log', [{ id: 975, inv_number: 'IMP-UJ-1', inv_type: 'china', status: 'transit', supplier: 'م', inv_date: '2026-12-01', dest_branch: 'daraa', total_amount: 420, cash_payment: 0, transferred: false, transfer_moved: {},
    items_snapshot: [{ id: CAM.id, name: CAM.name, barcode: 'UJ-CAM', qty: 2, unit_price: 200, orig_unit_price: 200, serials: [S1, S2].map(code => ({ code, kind: 'serial' })) }, { id: null, name: 'ستاند عرض للمحل', barcode: 'UJ-AS', qty: 2, unit_price: 10, asset: true }] }]);
  const at = async () => { const D = await dump(), p = D.products.find(x => x.id === CAM.id), g = c => (D.gmt_serials || []).filter(x => x.code === c && x.status !== 'void').map(x => x.status + (x.branch_key ? '@' + x.branch_key : '')).join('|'); return { D, china: Number(p.china), daraa: Number(p.daraa), s1: g(S1), s2: g(S2) }; };
  const say = x => JSON.stringify({ china: x.china, daraa: x.daraa, s1: x.s1, s2: x.s2 });
  console.log('① استلام');
  const a = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_blind_recv','0')}catch(e){}", w: 390, h: 800, mobile: true, wait: 6000 });
  await a.pg.evaluate(() => { window.__al = []; window.alert = m => __al.push(String(m)); GMTAsk.alert = async m => { __al.push(m); }; GMTAsk.confirm = async m => { __al.push('?' + m); return true; }; });
  await a.pg.evaluate(() => markArrived('975')); await a.pg.waitForSelector('#gmt-arrival-ov #arr-go', { timeout: 15000 });
  await a.pg.evaluate(() => { document.querySelectorAll('#arr-body select').forEach(s => { s.value = 'daraa'; s.dispatchEvent(new Event('change', { bubbles: true })); }); });
  await a.pg.click('#arr-go'); let x; for (let i = 0; i < 30; i++) { await a.pg.waitForTimeout(400); x = await at(); if (x.D.import_log.find(r => r.id === 975).transferred) break; }
  await a.pg.waitForTimeout(1200); x = await at();
  ok(x.daraa === 2 && x.china === 0, 'الاستلام: القطعتين صاروا بدرعا ' + say(x)); ok(/@daraa/.test(x.s1) && /@daraa/.test(x.s2), 'الرقمين مسجّلين بدرعا');
  console.log('     رسائل: ' + JSON.stringify(await a.pg.evaluate(() => __al)).slice(0, 300));
  const ae = a.errs.filter(e => !/favicon|Failed to load/.test(e)); await a.browser.close();
  console.log('② بيع');
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 6500 }); pg.on('dialog', d => d.accept());
  const sell = async (code, name, phone) => {
    await pg.evaluate(id => { newInvoice(); addToCartFromDetail(id); goTo('v-checkout'); }, CAM.id); await pg.waitForTimeout(300);
    const acc = await pg.evaluate(([id, c]) => posSerialAccept(id, c), [CAM.id, code]); await pg.waitForTimeout(300);
    await pg.evaluate(([n, ph]) => { const o = document.getElementById('pos-serial-ov'); if (o) o._gmtClose ? o._gmtClose() : o.remove(); saleType = 'نقدي'; document.getElementById('custName').value = n; document.getElementById('custPhone').value = ph; }, [name, phone]);
    await pg.evaluate(() => saveAndFinish()); await pg.waitForTimeout(3000); await closeDialogs(pg); return Object.assign({ acc }, await pg.evaluate(() => ({ no: window.__lastInvNo, saved: isSaved, box: (document.getElementById('success-warranty') || {}).innerText || '' })));
  };
  const war = (D, no) => (D.warranties || []).filter(w => w.invoice_no === String(no));
  const r1 = await sell(S1, 'زبون الرحلة', '0999000777'); x = await at();
  ok(r1.acc && r1.acc.ok && r1.saved, 'الرقم اللي استلمناه انقبل بالبيع والفاتورة انحفظت: ' + JSON.stringify(r1.acc).slice(0, 140)); ok(x.daraa === 1, 'المخزون 2 ⇐ 1 ' + say(x));
  ok(/^sold/.test(x.s1) && !/^sold/.test(x.s2), 'رقم القطعة «مباع» والتانية لا');
  let w = war(x.D, r1.no); ok(w.length === 1 && w[0].serial_no === S1 && w[0].status === 'active', 'الكفالة انعملت لحالها على نفس الرقم');
  console.log('③ بيع نفس الرقم مرّة تانية وهو مباع');
  const dup = await pg.evaluate(async ([id, c]) => { newInvoice(); addToCartFromDetail(id); const c0 = GMTAsk.confirm; let q = ''; GMTAsk.confirm = async m => { q = m; return false; }; const r = await posSerialAccept(id, c); GMTAsk.confirm = c0; return { r, q }; }, [CAM.id, S1]);
  ok(dup.r && !dup.r.ok, 'رقم مباع ⇒ ما بينقبل: ' + JSON.stringify(dup).slice(0, 200));
  console.log('④ مرتجع');
  const I = x.D.invoices.find(i => String(i.inv_number) === String(r1.no));
  await pg.evaluate(c => { GMTAsk.form = async (m, o) => { const v = {}; o.fields.forEach(f => v[f.k] = f.k === 'scan' ? '' : c); return v; }; }, S1);
  await pg.evaluate(async id => { openInvoiceHistory(); await new Promise(z => setTimeout(z, 1500)); await startRefundFromHistory(id); }, I.id); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { setRefundType('full'); }); await pg.evaluate(() => confirmRefund()); await pg.waitForTimeout(3000); await closeDialogs(pg); await pg.evaluate(() => { const b = document.querySelector('#gmt-refund-done [data-rd="ok"]'); if (b) b.click(); });
  x = await at(); w = war(x.D, r1.no);
  ok(x.daraa === 2, 'القطعة رجعت للمخزون ' + say(x)); ok(x.s1 && !/^sold/.test(x.s1), 'الرقم ما عاد «مباع»: ' + x.s1); ok(w[0].status === 'cancelled', 'كفالتها انلغت');
  console.log('⑤ بيعها مرّة تانية');
  const r2 = await sell(S1, 'زبون تاني للقطعة', '0999000888'); x = await at(); w = war(x.D, r2.no);
  ok(r2.acc && r2.acc.ok && r2.saved && r2.no !== r1.no, 'القطعة المرتجعة بتنباع برقمها: ' + JSON.stringify(r2.acc).slice(0, 160)); ok(x.daraa === 1 && /^sold/.test(x.s1), 'المخزون والرقم مزبوطين ' + say(x)); ok(w.length === 1 && w[0].status === 'active' && w[0].serial_no === S1, 'كفالة جديدة للزبون الجديد');
  const bad = ae.concat(errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e))); ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('ERR', String(e.message).slice(0, 400)); process.exit(2); });
