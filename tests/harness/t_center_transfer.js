// (CEN-Y01) سعر المركز المعتمد جوّا فاتورة النقل بالجرد: إنشاء · تعديل · نقطة عاديّة ما بتتغيّر
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const [A, B] = await H.call('/rest/v1/products', [{ name: 'كاميرا مركز', barcode: 'CT1', price: 130, cost_price: 80, haleb: 9, daraa: 0 }, { name: 'عدسة مركز', barcode: 'CT2', price: 60, cost_price: 30, haleb: 9, daraa: 0 }]);
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 5000 }), pg = o.pg, h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; let lots = [], sent = [], fail = false;
  await o.ctx.route(/\/rpc\/gmt_center$/, x => { if (x.request().method() === 'OPTIONS') return x.fulfill({ status: 200, headers: h }); const b = x.request().postDataJSON(); let r = {}, s = 200;
    if (b.p_op === 'list') r = [{ branch_key: 'daraa', active: true }]; if (b.p_op === 'account') r = { lots }; if (b.p_op === 'price') { if (fail) { s = 400; r = { message: 'GMT: خطأ تجربة' }; } else sent.push(b.p); }
    x.fulfill({ status: s, headers: h, contentType: 'application/json', body: JSON.stringify(r) }); });
  const dump = () => H.call('/__dump', undefined, 'GET'), W = ms => pg.waitForTimeout(ms);
  const start = (to, ids) => pg.evaluate(async ([to, ids]) => { localStorage.removeItem('gmt_st_draft_v1'); stState = { fromBranch: 'haleb', toBranch: to, items: {} }; stFillBranchSelects('haleb', to); document.getElementById('new-stock-transfer-modal').style.display = 'flex'; onStBranchChange(); ids.forEach(i => stAddProduct(i)); document.getElementById('st-creator-name').value = 'فحص'; }, [to, ids]);
  await start('daraa', [A.id, B.id]); await pg.waitForSelector('[data-ci]'); ok(await pg.locator('[data-ci]').count() === 2, 'خانة لكلّ قطعة');
  let n = (await dump()).branch_stock_transfers.length; await pg.evaluate(() => saveStockTransfer()); ok((await dump()).branch_stock_transfers.length === n, 'بلا سعر ⇒ ما انحفظت ولا انخصم شي');
  const f = (id, k, v) => pg.fill(`[data-ci="${id}"] [data-${k}]`, v); await f(A.id, 'cp', '70'); ok(/أقلّ من كلفتنا/.test(await pg.textContent(`[data-ci="${A.id}"] [data-cl]`)), 'تحت الكلفة: تنبيه بس'); await f(A.id, 'cp', '100'); await f(A.id, 'cg', '90'); await f(B.id, 'cp', '40.5');
  await pg.evaluate(() => saveStockTransfer()); ok((await dump()).branch_stock_transfers.length === n, 'الاسترشادي أقلّ من سعرنا ⇒ بيوقف'); await f(A.id, 'cg', '125');
  if (SHOT) { await pg.locator('#st-center-box').scrollIntoViewIfNeeded(); await pg.screenshot({ path: SHOT + '/cen_tr.png' }); }
  ok(await pg.evaluate(() => { recalcStSummary(); const m = document.querySelector('#new-stock-transfer-modal'); return document.querySelector('[data-cg]').value !== '' && m.scrollWidth <= m.clientWidth + 1; }), 'تغيير الكمّية ما بيمسح السعر، وبلا طفح');
  await pg.evaluate(() => { saveStockTransfer(); }); await W(3000); let d = await dump(), T = d.branch_stock_transfers.find(t => t.to_branch === 'daraa' && t.created_by === 'فحص'), I = d.stock_transfer_items.filter(i => i.transfer_id === (T || {}).id), it = p => I.find(i => i.product_id === p.id);
  ok(T && I.length === 2 && d.products.find(p => p.id === A.id).haleb === 8, 'انحفظت وانخصمت متل العادة'); const P = Object.fromEntries((sent[0] || { items: [] }).items.map(i => [i.item_id, i]));
  ok(sent.length === 1 && sent[0].branch === 'daraa' && P[it(A).id].price === 100 && P[it(A).id].guide === 125 && P[it(B).id].price === 40.5 && P[it(B).id].guide === null, 'كلّ سعر راح لسطره: ' + JSON.stringify(sent[0]));
  /* تعديل: السعر القديم معبّى، وما بينبعت إلّا اللي تغيّر */
  lots = [{ transfer_id: T.id, product_id: A.id, price: 100, guide: 125 }, { transfer_id: T.id, product_id: B.id, price: 40.5, guide: null }];
  const edit = () => pg.evaluate(([t, a, b]) => { stState = { fromBranch: 'haleb', toBranch: 'daraa', editingId: t, editingNo: 'x', editingFrom: 'haleb', editReason: 'تصحيح', items: { [a]: { id: a, name: 'كاميرا مركز', qty: 1, oldQty: 1, unit_cost: 80, sale_price: 130, maxAvail: 9 }, [b]: { id: b, name: 'عدسة مركز', qty: 2, oldQty: 1, unit_cost: 30, sale_price: 60, maxAvail: 9 } } }; document.getElementById('new-stock-transfer-modal').style.display = 'flex'; renderStSelectedList(); recalcStSummary(); }, [T.id, A.id, B.id]);
  await edit(); await W(500); ok(await pg.inputValue(`[data-ci="${A.id}"] [data-cp]`) === '100', 'التعديل: سعرنا القديم معبّى'); await f(B.id, 'cp', '45'); await pg.evaluate(() => { saveStockTransfer(); }); await W(2500);
  ok(sent.length === 2 && sent[1].items.length === 1 && sent[1].items[0].item_id === it(B).id && sent[1].items[0].price === 45, 'انبعت اللي تغيّر بس: ' + JSON.stringify(sent[1])); await pg.evaluate(() => document.querySelectorAll('.gmtask-ov .gmtask-b.pri').forEach(b => b.click()));
  /* فشل السعر بعد الحفظ ⇐ بيقول، وما بيسكت */
  fail = true; await start('daraa', [A.id]); await pg.waitForSelector('[data-ci]'); await f(A.id, 'cp', '101'); await pg.evaluate(() => { saveStockTransfer(); }); await W(2500); let q = await pg.$$eval('.gmtask-ov', a => a.map(x => x.textContent).join('|'));
  ok(/الأسعار|أسعار المركز لأ/.test(q), 'فشل السعر بيبيّن: ' + q.slice(0, 90)); await pg.evaluate(() => document.querySelectorAll('.gmtask-ov .gmtask-b.pri').forEach(b => b.click())); await W(1500);
  /* نقطة عاديّة */
  fail = false; const k = await pg.evaluate(() => columns.map(c => c.key).find(x => x === 'homs' || x === 'kurani') || 'homs'); await start(k, [B.id]); await W(600); ok(await pg.locator('[data-ci]').count() === 0, 'نقطة عاديّة (' + k + '): ولا خانة'); n = sent.length; await pg.evaluate(() => { saveStockTransfer(); }); await W(2500); d = await dump(); ok(sent.length === n && d.branch_stock_transfers.some(t => t.to_branch === k && t.created_by === 'فحص'), 'وبتنحفظ متل ما كانت');
  const E = o.errs.filter(x => !/Failed to load|status of|ERR_|vibrate|404/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close(); console.log(bad ? '❌ ' + bad : '✅ الكلّ'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
