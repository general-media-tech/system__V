// (INV-F13) اختبارات عدائية: «نقل المخزون بين الفروع» (inventory.html · saveStockTransfer / stConfirmReceived / stUnstick + pos.html · confirmIncomingTransfer + gmt-stock.js).
// نفس الفرع · كمّية 0/سالبة/فوق المتاح · نفس المنتج مرّتين · حفظ مزدوج · إلغاء الكاميرا · استلام مرّتين · استلام منقطع · استلام عالق · جهازان معاً.
const { H, mkRunner, sleep, dump, prodRow, transfers, items, resetBase, mkProducts } = require('./_inv_adv_lib.js');
const R = mkRunner('t_inv_adv_transfer');
const ok = R.ok;
async function mkTransfer(from, to, lines, status) {
  const nm = { haleb: 'حلب', daraa: 'درعا', hny: 'هاني' };
  const [h] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-9' + String(Math.floor(Math.random() * 9000) + 1000), from_branch: from, to_branch: to, from_branch_name: nm[from], to_branch_name: nm[to], status: status || 'pending', created_by: 'فاحص', is_locked: true, created_at: new Date().toISOString() }]);
  const its = await H.call('/rest/v1/stock_transfer_items', lines.map(([p, q]) => ({ transfer_id: h.id, product_id: p.id, product_name: p.name, barcode: p.barcode, qty: q, requested_qty: q, unit_cost: 60, sale_price: 100 })));
  return { h, its };
}
(async () => {
  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا'], ['hny', 'هاني']] });
  const P = await mkProducts(30, { haleb: 10, daraa: 2, hny: 4, in_transit: {} });
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  await pg.waitForFunction(() => !!window.GMTStock && typeof saveStockTransfer === 'function' && Array.isArray(allProducts) && allProducts.length >= 30, null, { timeout: 20000 });
  await pg.evaluate(() => { switchAppMode('transfer'); window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m)); window.GMTAsk.alert = async () => true; window.GMTAsk.confirm = async () => true; window.GMTAsk.prompt = async () => 'سبب تجريبي'; window.GMTAsk.choose = async () => null; if (window.GMTRole) GMTRole.requireAdmin = async () => true; if (window.GMTAuth) { GMTAuth.ask = async () => true; GMTAuth.gate = async () => true; } });
  const toasts = () => pg.evaluate(() => { const t = window.__toasts.slice(); window.__toasts = []; return t; });
  const nT = async () => (await transfers()).length;
  /* يبني فاتورةً من الواجهة الحقيقيّة: from/to (قد يتطابقان) والبنود [[معرّف, كمّية]] ثمّ يحفظها (choice: ما يردّ عليه GMTAsk.choose) */
  const build = (from, to, lines, choice, save = true) => pg.evaluate(async ([from, to, lines, choice, save]) => {
    window.GMTAsk.choose = async () => choice;
    try { localStorage.removeItem(ST_DRAFT_KEY); } catch (_) {}
    openNewStockTransferModal();
    document.getElementById('st-from-select').value = from; document.getElementById('st-to-select').value = to;
    onStBranchChange(); stState.items = {}; stState.fromBranch = from; stState.toBranch = to;
    lines.forEach(([id]) => stAddProduct(id));
    lines.forEach(([id, q]) => { if (stState.items[id]) { stState.items[id].qty = q; stState.items[id].maxAvail = Math.max(stState.items[id].maxAvail || 0, Math.abs(q)); } });
    document.getElementById('st-creator-name').value = 'فاحص';
    if (save) { await saveStockTransfer(); }
    return { n: Object.keys(stState.items).length };
  }, [from, to, lines, choice, save]);

  // ═══ ١) نفس الفرع ═══
  let n0 = await nT();
  await pg.evaluate(() => { window.__toasts = []; openNewStockTransferModal(); document.getElementById('st-from-select').value = 'hny'; document.getElementById('st-to-select').value = 'hny'; onStBranchChange(); });
  let hidden = await pg.evaluate(() => document.getElementById('st-products-section').style.display === 'none');
  let tt = await toasts();
  ok(hidden && tt.some(m => /نفس الفرع/.test(m)), 'نقل hny⇒hny: الواجهة تخفي قسم المنتجات وتنبّه «نفس الفرع»', { hidden, tt });
  await build('hny', 'hny', [[P[0].id, 2]], 'avail');
  tt = await toasts();
  let row = await prodRow(P[0].id);
  ok(await nT() === n0 && row.hny === 4 && tt.some(m => /متطابق|نفس/.test(m)), 'حفظ فاتورة hny⇒hny مفروضةً ⇒ مرفوض: لا فاتورة · المخزون 4', { n: await nT() - n0, hny: row.hny, tt });
  const same = await pg.evaluate(async id => { try { return await GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'haleb', qty: 3, productName: 'x' }); } catch (e) { return { thrown: String(e) }; } }, P[1].id);
  ok(same && same.ok === false, 'GMTStock.transfer من حلب إلى حلب ⇒ مرفوض صراحةً (لا خصم+إضافة وهميّان)', same);
  // ═══ ٢) كمّيات فاسدة ═══
  n0 = await nT();
  await build('haleb', 'daraa', [[P[2].id, 0]], 'avail'); tt = await toasts();
  row = await prodRow(P[2].id);
  ok(await nT() === n0 && row.haleb === 10, 'كمّية 0 ⇒ الحفظ مرفوض · لا فاتورة · المصدر 10', { tt });
  await build('haleb', 'daraa', [[P[3].id, -4]], 'avail'); tt = await toasts();
  row = await prodRow(P[3].id);
  ok(await nT() === n0 && row.haleb === 10, 'كمّية سالبة (−4) ⇒ مرفوضة (كانت تُضخّم المخزون) · المصدر 10', { tt, haleb: row.haleb });
  const clamp = await pg.evaluate((id) => { stState.items = {}; stState.fromBranch = 'haleb'; stState.toBranch = 'daraa'; stAddProduct(id); const o = []; ['-5', 'abc', '0', '3.7', '999999'].forEach(v => { stUpdateField(id, 'qty', v); o.push(stState.items[id].qty); }); return o; }, P[4].id);
  ok(clamp.every(q => q >= 1 && q <= 10 && Number.isInteger(q)), 'إدخال الكمّية في الواجهة: «-5» «abc» «0» «3.7» «999999» ⇒ دائماً عددٌ صحيحٌ بين 1 والمتاح', clamp);
  // ═══ ٣) فوق المتاح ═══
  n0 = await nT();
  await build('haleb', 'daraa', [[P[5].id, 25]], null); tt = await toasts();
  row = await prodRow(P[5].id);
  const created5 = (await transfers()).slice(n0).length;
  ok(created5 === 0 && row.haleb === 10 && (row.in_transit || {}).daraa !== 25, 'كمّية 25 والمتاح 10 + إلغاء الاختيار ⇒ لا فاتورة ولا خصم (المصدر 10)', { created5, haleb: row.haleb });
  await build('haleb', 'daraa', [[P[6].id, 25]], 'avail');
  row = await prodRow(P[6].id); let T = (await transfers()).slice(-1)[0]; let it = (await items()).filter(i => String(i.product_id) === String(P[6].id))[0];
  ok(T.status === 'needs_settlement' && row.haleb === 0 && it.qty === 10 && it.requested_qty === 25 && it.deduction_failed === true, 'كمّية 25 والمتاح 10 + «انقل المتاح» ⇒ تحتاج تسوية: نُقل 10 والمطلوب 25 والمصدر 0 (لا سالب)', { st: T.status, haleb: row.haleb, qty: it.qty, req: it.requested_qty });
  // ═══ ٤) نفس المنتج مرّتين ═══
  n0 = await nT();
  const dupState = await pg.evaluate((id) => { try { localStorage.removeItem(ST_DRAFT_KEY); } catch (_) {} openNewStockTransferModal(); document.getElementById('st-from-select').value = 'haleb'; document.getElementById('st-to-select').value = 'daraa'; onStBranchChange(); stState.items = {}; stAddProduct(id); stState.items[id].qty = 3; stAddProduct(id); stAddProduct(String(id)); return { n: Object.keys(stState.items).length, qty: stState.items[id].qty }; }, P[7].id);
  ok(dupState.n === 1 && dupState.qty === 3, 'نفس المنتج مرّتين في النموذج ⇒ سطرٌ واحد وكمّيته 3 لا تتضاعف', dupState);
  await pg.evaluate(() => { document.getElementById('st-creator-name').value = 'فاحص'; return saveStockTransfer(); });
  row = await prodRow(P[7].id);
  const its7 = (await items()).filter(i => String(i.product_id) === String(P[7].id));
  ok(its7.length === 1 && its7[0].qty === 3 && row.haleb === 7, 'حفظها ⇒ بندٌ واحد · الخصم 3 مرّةً واحدة (المصدر 7)', { n: its7.length, haleb: row.haleb });
  await pg.evaluate(() => { stState.fromBranch = 'haleb'; stState.toBranch = 'daraa'; stAddProduct((allProducts.find(p => p.name === 'منتج عدائي 8') || {}).id); });
  // صنف مخزونه صفر في المصدر لا يُضاف
  await H.call('/rest/v1/products?id=eq.' + P[8].id, { haleb: 0 }, 'PATCH'); await pg.evaluate(id => { const p = allProducts.find(x => String(x.id) === String(id)); p.haleb = 0; stState.items = {}; stState.fromBranch = 'haleb'; stAddProduct(id); window.__z = Object.keys(stState.items).length; }, P[8].id);
  ok(await pg.evaluate(() => window.__z) === 0, 'صنفٌ مخزونه 0 في المصدر ⇒ لا يُضاف للفاتورة');
  // ═══ ٥) حفظٌ مزدوج متزامن ═══
  n0 = await nT();
  await pg.evaluate(async (id) => { window.GMTAsk.choose = async () => 'avail'; try { localStorage.removeItem(ST_DRAFT_KEY); } catch (_) {} openNewStockTransferModal(); document.getElementById('st-from-select').value = 'haleb'; document.getElementById('st-to-select').value = 'daraa'; onStBranchChange(); stState.items = {}; stAddProduct(id); stState.items[id].qty = 4; document.getElementById('st-creator-name').value = 'فاحص'; await Promise.all([saveStockTransfer(), saveStockTransfer()]); }, P[9].id);
  await sleep(500);
  row = await prodRow(P[9].id);
  ok(await nT() === n0 + 1 && row.haleb === 6, 'ضغطتان متزامنتان على «حفظ» ⇒ فاتورة واحدة والخصم 4 مرّةً واحدة (المصدر 6)', { n: await nT() - n0, haleb: row.haleb });
  // منتجٌ حُذف بعد إضافته
  n0 = await nT();
  await pg.evaluate(async (id) => { openNewStockTransferModal(); document.getElementById('st-from-select').value = 'haleb'; document.getElementById('st-to-select').value = 'daraa'; onStBranchChange(); stState.items = {}; stState.items['ghost-1'] = { id: 'ghost-1', name: 'شبح', qty: 1, maxAvail: 5, unit_cost: 0, sale_price: 0 }; document.getElementById('st-creator-name').value = 'فاحص'; await saveStockTransfer(); }, 0);
  ok(await nT() === n0, 'بندٌ لمنتجٍ غير موجود في الجرد ⇒ الحفظ مرفوض ولا فاتورة', await toasts());
  // ═══ ٦) الاستلام ═══
  const recv = (page, id, by) => page.evaluate(async ([id, by]) => { await loadStockTransfers(); await openStockTransferDetail(id); const el = document.getElementById('st-received-by'); if (el) el.value = by === undefined ? 'مستلم' : by; return stConfirmReceived(id, null); }, [id, by]);
  // 6.1 استلام عاديّ ثمّ ثانٍ
  await H.call('/rest/v1/products?id=eq.' + P[10].id, { in_transit: { daraa: 3 } }, 'PATCH');
  let X = await mkTransfer('haleb', 'daraa', [[P[10], 3], [P[11], 2]]);
  await recv(pg, X.h.id); await sleep(400);
  let d10 = await prodRow(P[10].id), d11 = await prodRow(P[11].id); let th = (await transfers()).find(t => t.id === X.h.id);
  ok(th.status === 'received' && d10.daraa === 5 && d11.daraa === 4 && (d10.in_transit || {}).daraa === 0, 'استلامٌ عاديّ: الوجهة +3/+2 · «في الطريق» يرجع 0 (لا سالب) · الحالة مستلَمة', { st: th.status, d: [d10.daraa, d11.daraa], tr: d10.in_transit });
  await recv(pg, X.h.id); await sleep(400);
  d10 = await prodRow(P[10].id); d11 = await prodRow(P[11].id);
  ok(d10.daraa === 5 && d11.daraa === 4, 'استلامٌ ثانٍ لفاتورة مستلَمة ⇒ لا إضافة ثانية (5 و4)', { d: [d10.daraa, d11.daraa] });
  // 6.2 متزامن بنفس الصفحة
  X = await mkTransfer('haleb', 'daraa', [[P[12], 3]]);
  await pg.evaluate(async (id) => { await loadStockTransfers(); await openStockTransferDetail(id); document.getElementById('st-received-by').value = 'م'; await Promise.all([stConfirmReceived(id, null), stConfirmReceived(id, null)]); }, X.h.id); await sleep(500);
  row = await prodRow(P[12].id);
  ok(row.daraa === 5, 'ضغطتا «تأكيد الاستلام» معاً (صفحة واحدة) ⇒ تُضاف 3 مرّةً واحدة (2+3=5)', { daraa: row.daraa });
  // 6.3 جهازان معاً
  X = await mkTransfer('haleb', 'daraa', [[P[13], 4], [P[14], 1]]);
  const dev2 = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  await dev2.pg.waitForFunction(() => !!window.GMTStock && typeof stConfirmReceived === 'function', null, { timeout: 20000 });
  await dev2.pg.evaluate(() => { window.showToast = () => {}; window.GMTAsk.alert = async () => true; });
  await Promise.all([recv(pg, X.h.id, 'جهاز1'), recv(dev2.pg, X.h.id, 'جهاز2')]); await sleep(800);
  const a13 = await prodRow(P[13].id), a14 = await prodRow(P[14].id); th = (await transfers()).find(t => t.id === X.h.id);
  ok(a13.daraa === 6 && a14.daraa === 3 && th.status === 'received', 'جهازان يستلمان معاً (سباق حقيقي) ⇒ الوجهة +4/+1 مرّةً واحدة فقط (6 و3)', { d: [a13.daraa, a14.daraa], st: th.status });
  await dev2.browser.close();
  // 6.4 استلامٌ منقطع في المنتصف ثمّ إكمال
  X = await mkTransfer('haleb', 'daraa', [[P[15], 2], [P[16], 5]]);
  const cutId = String(P[16].id);
  const cutter = r => { const q = r.request(); if (q.url().indexOf(cutId) >= 0 || (q.postData() || '').indexOf(cutId) >= 0) return r.abort('connectionreset'); return r.fallback(); };
  await pg.route(/\/rest\/v1\/(rpc\/add_branch_stock|products\?)/, cutter);   // انقطاع الاتصال عند البند الثاني فقط
  await recv(pg, X.h.id); await sleep(500);
  await pg.unroute(/\/rest\/v1\/(rpc\/add_branch_stock|products\?)/, cutter);
  th = (await transfers()).find(t => t.id === X.h.id); let b15 = await prodRow(P[15].id), b16 = await prodRow(P[16].id);
  const marks = (await items()).filter(i => i.transfer_id === X.h.id);
  ok(th.status === 'pending' && b15.daraa === 4 && b16.daraa === 2 && marks.filter(i => i.received_at).length === 1, 'انقطاع في منتصف الاستلام ⇒ الفاتورة تعود «معلّقة» (لا تعلق) · البند الأوّل أُضيف ووُسم والثاني لا', { st: th.status, d: [b15.daraa, b16.daraa], marked: marks.filter(i => i.received_at).length });
  await recv(pg, X.h.id); await sleep(500);
  th = (await transfers()).find(t => t.id === X.h.id); b15 = await prodRow(P[15].id); b16 = await prodRow(P[16].id);
  ok(th.status === 'received' && b15.daraa === 4 && b16.daraa === 7, 'إعادة الاستلام ⇒ يُكمل الثاني فقط: الوجهة 4 (لا 6) و7 · مستلَمة', { st: th.status, d: [b15.daraa, b16.daraa] });
  // 6.5 عالقة على receiving
  X = await mkTransfer('haleb', 'daraa', [[P[17], 2], [P[18], 3]]);
  await H.call('/rest/v1/stock_transfer_items?id=eq.' + X.its[0].id, { received_at: new Date().toISOString() }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + P[17].id, { daraa: 4 }, 'PATCH');   // البند الأوّل أُضيف قبل أن يموت الجهاز
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + X.h.id, { status: 'receiving' }, 'PATCH');
  await pg.evaluate(async () => { await loadStockTransfers(); });
  await recv(pg, X.h.id); await sleep(400);
  th = (await transfers()).find(t => t.id === X.h.id); let c18 = await prodRow(P[18].id);
  ok(th.status === 'receiving' && c18.daraa === 2, 'فاتورة عالقة على «receiving»: «تأكيد الاستلام» العاديّ يرفض ولا يضيف شيئاً (الوجهة 2)', { st: th.status, daraa: c18.daraa });
  await pg.evaluate(async (id) => { await loadStockTransfers(); await stUnstick(id); }, X.h.id); await sleep(800);
  th = (await transfers()).find(t => t.id === X.h.id);
  ok(th.status === 'pending', 'الأدمن يفكّ العالقة ⇒ تعود «معلّقة»', { st: th.status });
  await recv(pg, X.h.id); await sleep(500);
  th = (await transfers()).find(t => t.id === X.h.id); c18 = await prodRow(P[18].id); const c17 = await prodRow(P[17].id);
  ok(th.status === 'received' && c17.daraa === 4 && c18.daraa === 5, 'بعد الفكّ والاستلام: البند المستلَم سابقاً يُتخطّى (4 لا 6) والثاني يُضاف (5)', { st: th.status, d: [c17.daraa, c18.daraa] });
  // 6.6 مُلغاة · بلا بنود · بلا اسم مستلم
  X = await mkTransfer('haleb', 'daraa', [[P[19], 3]], 'cancelled');
  await recv(pg, X.h.id); await sleep(300);
  row = await prodRow(P[19].id); th = (await transfers()).find(t => t.id === X.h.id);
  ok(row.daraa === 2 && th.status === 'cancelled', 'استلام فاتورة «مُلغاة» ⇒ مرفوض: لا إضافة ولا تغيير حالة', { daraa: row.daraa, st: th.status });
  X = await mkTransfer('haleb', 'daraa', [[P[20], 3]]);
  await recv(pg, X.h.id, ''); await sleep(300);
  row = await prodRow(P[20].id); th = (await transfers()).find(t => t.id === X.h.id);
  ok(row.daraa === 2 && th.status === 'pending', 'تأكيد الاستلام بلا اسم مستلِم ⇒ مرفوض: لا إضافة والحالة «معلّقة»', { daraa: row.daraa, st: th.status });
  const [hdrE] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-9EMPTY', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', status: 'pending', created_by: 'x', created_at: new Date().toISOString() }]);
  await recv(pg, hdrE.id); await sleep(300);
  th = (await transfers()).find(t => t.id === hdrE.id);
  ok(th.status === 'pending', 'فاتورة بلا أيّ بند ⇒ لا تُختم مستلَمة ولا تعلق على receiving', { st: th.status });
  // 6.7 إلغاء الكاميرا (بعد فتح نافذة التوقيع/الصورة) لا يستلم شيئاً
  X = await mkTransfer('haleb', 'daraa', [[P[21], 3]]);
  const cam = await pg.evaluate(async (id) => { await loadStockTransfers(); await openStockTransferDetail(id); document.getElementById('st-received-by').value = 'م'; stShowCameraOverlay(new MediaStream(), id); const ov = document.getElementById('st-camera-overlay'); const cancel = [...ov.querySelectorAll('button')].find(b => /إلغاء/.test(b.textContent)); cancel.click(); return { gone: !document.getElementById('st-camera-overlay') }; }, X.h.id); await sleep(300);
  row = await prodRow(P[21].id); th = (await transfers()).find(t => t.id === X.h.id);
  ok(cam.gone && row.daraa === 2 && th.status === 'pending', 'إلغاء نافذة الكاميرا/الصورة ⇒ الشاشة تُغلق · لا استلام · الحالة «معلّقة» والوجهة 2', { cam, daraa: row.daraa, st: th.status });
  // ═══ ٧) نقطة البيع: استلامٌ متزامن من جهازين ═══
  X = await mkTransfer('haleb', 'daraa', [[P[22], 3], [P[23], 2]]);
  const posOpen = async () => { const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 6500 }); await o.pg.waitForFunction(() => !!window.GMTStock && typeof confirmIncomingTransfer === 'function', null, { timeout: 20000 }); await o.pg.evaluate(async () => { window.GMTAsk.choose = async () => 'go'; window.GMTAsk.alert = async () => true; window.GMTAsk.confirm = async () => true; window.sendTelegram = async () => true; await loadIncomingTransfers(); }); return o; };
  const p1 = await posOpen(), p2 = await posOpen();
  await Promise.all([p1.pg.evaluate(id => confirmIncomingTransfer(id), X.h.id), p2.pg.evaluate(id => confirmIncomingTransfer(id), X.h.id)]); await sleep(1500);
  const e22 = await prodRow(P[22].id), e23 = await prodRow(P[23].id); th = (await transfers()).find(t => t.id === X.h.id);
  ok(e22.daraa === 5 && e23.daraa === 4 && th.status === 'received', 'نقطتا بيع تستلمان الفاتورة نفسها معاً ⇒ تُضاف مرّةً واحدة (5 و4)', { d: [e22.daraa, e23.daraa], st: th.status });
  // استلام عالق على POS ثمّ إكماله من POS: البند المستلَم لا يتكرّر
  X = await mkTransfer('haleb', 'daraa', [[P[24], 2], [P[25], 3]]);
  await H.call('/rest/v1/stock_transfer_items?id=eq.' + X.its[0].id, { received_at: new Date().toISOString() }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + P[24].id, { daraa: 4 }, 'PATCH');
  await H.call('/rest/v1/branch_stock_transfers?id=eq.' + X.h.id, { status: 'receiving', received_by: 'سامر · abc123' }, 'PATCH');
  await p1.pg.evaluate(async () => { await loadIncomingTransfers(); });
  await p1.pg.evaluate(id => confirmIncomingTransfer(id), X.h.id); await sleep(1500);
  const f24 = await prodRow(P[24].id), f25 = await prodRow(P[25].id); th = (await transfers()).find(t => t.id === X.h.id);
  ok(f24.daraa === 4 && f25.daraa === 5 && th.status === 'received', 'POS: «أكمِل الاستلام» لعالقة نصفها وصل ⇒ المستلَم لا يتكرّر (4) والباقي يُضاف (5)', { d: [f24.daraa, f25.daraa], st: th.status });
  await p1.browser.close(); await p2.browser.close();
  const bad = (await dump()).products.filter(p => !(Number(p.haleb) >= 0) || !(Number(p.daraa) >= 0) || !(Number(p.hny) >= 0));
  ok(!bad.length, 'لا رصيد سالب ولا NaN في أيّ منتج بعد كلّ الحالات', bad.map(p => [p.name, p.haleb, p.daraa, p.hny]));
  const real = errs.filter(e => !/favicon|Failed to load resource|status of (400|404|406|409|503)/.test(e));
  ok(!real.length, 'لا أخطاء JS غير متوقَّعة', real.slice(0, 3));
  await browser.close();
  R.done();
})().catch(e => { console.error(e); process.exit(2); });
