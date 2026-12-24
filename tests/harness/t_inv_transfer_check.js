// (LNS-F47 · seq 2636) الجرد: «تقفيل بالمسح» لفاتورة النقل (اختياري · ما بيغيّر المخزون ولا الحالة) + الصور الإرشادية بتفاصيل المنتج
const H = require('./h.js'), fs = require('fs'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'))[1] + '`');
(async () => {
  await H.seed(); const [A, B] = await H.call('/rest/v1/products', [{ name: 'نقل أ', barcode: '6291041500213', price: 10, haleb: 9, daraa: 0 }, { name: 'نقل ب', barcode: '6971575490012', price: 10, haleb: 9, daraa: 0 }]);
  await H.call('/rest/v1/gmt_lens_samples', [{ product_id: String(A.id), approved: true, by_name: 'سامر', source: 'استلام', created_at: new Date().toISOString(), photo_url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }]);
  const dump = () => H.call('/__dump', undefined, 'GET');
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const id = 'it-' + w, W = w + ''; await H.call('/rest/v1/branch_stock_transfers', [{ id, transfer_number: 'TRF-8' + w, from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', note: 'ملاحظة قديمة', created_at: new Date().toISOString() }]);
    await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: id, product_id: A.id, product_name: A.name, qty: 2 }, { transfer_id: id, product_id: B.id, product_name: B.name, barcode: '6971575490012', qty: 1 }]);
    const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6500 }), pg = o.pg, st = async () => JSON.stringify((await dump()).products.map(x => [x.haleb, x.daraa])), b0 = await st(); await pg.evaluate(SCAN);
    const scan = async (c, q) => { await pg.evaluate(c => { document.activeElement && document.activeElement.blur(); __scan(c, {}); }, c); await pg.waitForTimeout(400); if (q) { await pg.fill('[data-one-n]', q); await pg.press('[data-one-n]', 'Enter'); await pg.waitForTimeout(200); } };
    const open = async () => { await pg.click('#st-detail-modal button:has-text("تقفيل بالمسح")'); await pg.waitForSelector('#gmt-recv-check [data-sr-in]', { timeout: 9000 }); };
    const row = async () => (await dump()).branch_stock_transfers.find(x => x.id === id);
    await pg.evaluate(id => openStockTransferDetail(id), id); await pg.waitForSelector('[data-st-scan]'); ok(await pg.evaluate(() => document.querySelector('[data-st-scan]').offsetHeight >= 44 && !document.querySelector('[data-st-chk]')), W + ': الزرّ موجود وبلا نتيجة قديمة');
    await open(); await pg.click('#gmt-recv-check button:has-text("رجوع")'); await pg.waitForSelector('[data-st-scan]', { state: 'visible' }); ok((await row()).note === 'ملاحظة قديمة', W + ': رجوع ⇐ الفاتورة بترجع وما انكتب شي');
    await open(); await scan('6291041500213', '1'); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), W + ': بلا زحلقة عرضية'); if (SHOT) await pg.screenshot({ path: SHOT + '/itc' + w + '.png' });
    await pg.click('#gmt-recv-check button:has-text("احفظ النتيجة")'); await pg.waitForSelector('[data-st-chk]', { timeout: 9000 }); let t = await row();
    ok(/^ملاحظة قديمة \| تقفيل بالمسح وصل 1 من 3 /.test(t.note) && /نقل أ ناقص 1/.test(t.note) && /نقل ب ناقص 1/.test(t.note), W + ': الفرق انكتب بالفاتورة: ' + t.note); ok(/انتبه/.test(await pg.innerText('[data-st-chk]')), W + ': الفرق والتنبيه ظاهرين');
    if (SHOT) await pg.screenshot({ path: SHOT + '/itd' + w + '.png' });
    await open(); await scan('6291041500213', '2'); await scan('6971575490012', '1'); await pg.click('#gmt-recv-check button:has-text("احفظ النتيجة")'); await pg.waitForFunction(() => /مطابق/.test((document.querySelector('[data-st-chk]') || {}).textContent || ''), null, { timeout: 9000 }); t = await row();
    ok(/تقفيل بالمسح مطابق: 3 قطعة/.test(t.note) && t.status === 'pending' && await st() === b0, W + ': العدّ مطابق · الحالة والمخزون ما تغيّروا');
    ok(await pg.evaluate(() => stNamesFromNote({ note: 'تعذّر خصم 2 صنف: س، ص | تقفيل بالمسح مطابق: 3 قطعة' }).join() === 'س,ص'), W + ': ملاحظة «تعذّر خصم» القديمة لسّا بتنقرأ صح');
    await pg.evaluate(() => closeModal('st-detail-modal')); await pg.evaluate(id => openDetailModal(id), A.id); await pg.waitForSelector('#detail-modal-body [data-guide-photos] [data-g]', { timeout: 9000 }); ok(true, W + ': الصورة الإرشادية بتفاصيل المنتج');
    await pg.evaluate(id => openDetailModal(id), B.id); await pg.waitForTimeout(700); ok(await pg.evaluate(() => !document.querySelector('#detail-modal-body [data-g]')), W + ': منتج بلا صورة إرشادية ⇐ ولا شي زيادة');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  const p = (await dump()).products.find(x => x.id === A.id); ok(!p.image_url && !(p.images || []).length, 'الصورة الإرشادية ما انكتبت بصور المنتج');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
