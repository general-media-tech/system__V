// (LNS-F47 · seq 2636) تقفيل الاستلام: القارئ لحاله · كم قطعة · مقارنة فورية · صورة إرشادية ما بتطلع عالمتجر · وفاتورة النقل بنقطة البيع
// الزرّ بنقطة البيع بينادي checkIncomingTransfer(id) (pos.html) — القسم pos تحت بيكبسه وبيفحص اللي انكتب
const H = require('./h.js'), fs = require('fs'), only = process.env.ONLY, SHOT = process.env.SHOT; let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'))[1] + '`');
const S = async (pg, c) => { await pg.evaluate(c => __scan(c, {}), c); await pg.waitForTimeout(400); }, T = (pg, q) => pg.evaluate(q => (document.querySelector(q) || {}).innerText || '', q);
(async () => {
  await H.seed(); await H.call('/__opts', { transit_trigger: true });
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'تقفيل أ', barcode: '6291041500213', price: 10, china: 20, haleb: 0 }, { name: 'تقفيل ب', barcode: '6971575490012', price: 10, china: 3, haleb: 0 }]);
  if (!only || only === 'buy') {
    await H.call('/rest/v1/import_log', [{ id: 971, inv_number: 'IMP-CHK-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 50, cash_payment: 0, transferred: false, items_snapshot: [{ id: A.id, name: A.name, barcode: '6291041500213', qty: 20, unit_price: 10 }, { id: B.id, name: B.name, barcode: '6971575490012', qty: 3, unit_price: 10 }] }]);
    const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6500 }); await pg.evaluate(SCAN);
    await pg.evaluate(() => markArrived('971')); await pg.waitForSelector('#gmt-arrival-ov [data-sr-start]', { timeout: 15000 }); await pg.evaluate(() => document.activeElement && document.activeElement.blur());
    ok(await pg.evaluate(() => [...document.querySelectorAll('[data-mv]')].map(x => x.value).join() === '20,3'), 'مو إجباري: بلا مسح الكمّيات متل ما هي');
    await S(pg, '6291041500213'); ok(await pg.evaluate(() => [...document.querySelectorAll('[data-mv]')].map(x => x.value).join() === '1,0') && /1\/20/.test(await T(pg, '[data-sr-last]')) && !!(await pg.$('[data-one-n]')), 'أوّل مسحة بتبلّش العدّ لحالها وبتسأل كم قطعة · المقارنة فوراً: ' + await T(pg, '[data-sr-last]'));
    await pg.fill('[data-one-n]', '12'); await pg.press('[data-one-n]', 'Enter'); ok(/12\/20.*باقي 8/.test(await T(pg, '[data-sr-last]')), 'كتب ١٢: ' + await T(pg, '[data-sr-last]'));
    await S(pg, '6291041500213'); await pg.fill('[data-one-n]', '5'); await S(pg, '6971575490012'); ok(await pg.evaluate(() => Object.values(_arrScan.counts).join() === '17,1'), 'كرتونة تانية ٥ بتنجمع (١٧)، والمسحة الجاية ثبّتت العدد بلا كبسة: ' + await pg.evaluate(() => Object.values(_arrScan.counts).join() + ' ' + JSON.stringify(_arrScan.hist)));
    await pg.fill('[data-sr-in]', '3'); await pg.press('[data-sr-in]', 'Enter'); ok(await pg.evaluate(() => Object.values(_arrScan.counts).join() === '17,3') && /كامل/.test(await T(pg, '[data-sr-last]')), 'رقم قصير بخانة المسح = العدد');
    await pg.click('[data-sr-undo]'); ok(await pg.evaluate(() => Object.values(_arrScan.counts).join() === '17,0'), 'تراجع بيشيل المسحة بعددها'); await S(pg, '0999999999993'); ok(/مو بهالفاتورة/.test(await T(pg, '[data-sr-last]')) && !(await pg.$('[data-one-n]')), 'مو بالفاتورة بينقال'); await S(pg, '6971575490012');
    /* الصورة الإرشادية */
    await pg.evaluate(() => { window.GMTLensLocal = window.GMTLensLocal || null; matchMedia = (o => q => /coarse/.test(q) ? { matches: true, addListener() {}, addEventListener() {} } : o.call(window, q))(matchMedia); });
    const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 8000 }), pg.click('button:has-text("صوّر المنتج")')]);
    const png = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(200, 200, 900, 700); return c.toDataURL('image/png').split(',')[1]; });
    await fc.setFiles({ name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await pg.waitForFunction(() => /انحفظت الصورة|ما انحفظت/.test((document.querySelector('[data-one-msg]') || {}).textContent || ''), null, { timeout: 40000 });
    const D = await H.call('/__dump', undefined, 'GET'), r = (D.gmt_lens_samples || []).filter(x => String(x.product_id) === String(B.id))[0], p = D.products.filter(x => String(x.id) === String(B.id))[0];
    ok(/انحفظت/.test(await T(pg, '[data-one-msg]')) && r && /^data:image\/jpeg/.test(r.photo_url) && r.photo_url.length < 200000 && r.approved === true && /استلام IMP-CHK-1/.test(r.source), 'الصورة انحفظت للعدسة وللموظّفين: ' + (r && r.photo_url.length));
    ok(!p.image_url && !(p.images || []).length, 'صورة المنتج نفسه ما تغيّرت ⇒ ما بتطلع بالمتجر');
    if (SHOT) await pg.screenshot({ path: SHOT + '/chk_buy.png' });
    await pg.evaluate(() => { document.getElementById('gmt-arrival-ov').remove(); document.activeElement && document.activeElement.blur(); }); await S(pg, '6971575490012'); await pg.waitForSelector('[data-guide] [data-g]', { timeout: 9000 }); await pg.click('[data-guide] [data-g]'); await pg.waitForTimeout(300); ok(await pg.evaluate(() => /نزّل الصورة/.test((document.querySelector('#gmt-guide-view') || document.body).innerText)), 'بطاقة المسح بتعرض الصورة الإرشادية وبتتنزّل');
    const real = errs.filter(x => !/Failed to load|status of|tfjs|model/i.test(x)); ok(!real.length, 'بلا أخطاء JS ' + JSON.stringify(real.slice(0, 2))); await browser.close();
    const R = __dirname + '/../../', bad = fs.readdirSync(R).filter(f => /\.(js|html)$/.test(f) && f !== 'gmt-guidephoto.js').filter(f => { const s = fs.readFileSync(R + f, 'utf8'); return /gmt_lens_samples\?select=[^'"&]*photo_url/.test(s); }); ok(!bad.length, 'ولا ملفّ تاني بيقرا الصور الإرشادية: ' + bad.join());
  }
  if (!only || only === 'pos') for (const mob of (process.env.W ? [process.env.W === '390'] : [true, false])) {
    await H.call('/rest/v1/branch_stock_transfers', [{ id: mob ? 'chk-1' : 'chk-2', transfer_number: mob ? 'TRF-90001' : 'TRF-90002', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', note: 'ملاحظة قديمة', created_at: new Date().toISOString() }]);
    await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: mob ? 'chk-1' : 'chk-2', product_id: A.id, product_name: A.name, barcode: '6291041500213', qty: 4 }, { transfer_id: mob ? 'chk-1' : 'chk-2', product_id: B.id, product_name: B.name, barcode: '6971575490012', qty: 2 }]);
    const w = mob ? 390 : 1366, { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w, h: 850, mobile: mob, wait: 5000 }); await pg.evaluate(SCAN); const id = mob ? 'chk-1' : 'chk-2', num = mob ? 'TRF-90001' : 'TRF-90002';
    const before = JSON.stringify((await H.call('/__dump', undefined, 'GET')).products.map(x => x.daraa));
    await pg.evaluate(() => { window.__tg = []; window.sendTelegram = x => __tg.push(x); return openIncomingTransfers(); }); await pg.click('[data-trf="' + num + '"] button:has-text("تقفيل بالمسح")'); await pg.waitForSelector('#gmt-recv-check [data-sr-in]', { timeout: 9000 }); await pg.evaluate(() => document.activeElement && document.activeElement.blur());
    ok(await pg.evaluate(() => !document.querySelector('[data-one-ph]') && [...document.querySelectorAll('#gmt-recv-check [data-sr-lens]')].every(x => !x.offsetWidth)), w + ': فاتورة نقل بلا طلب صورة');
    await S(pg, '6291041500213'); await pg.fill('[data-one-n]', '4'); await S(pg, '6971575490012'); ok(/4\/4/.test(await T(pg, '#arr-body')) && /1\/2/.test(await T(pg, '#arr-body')) && !(await pg.$('[data-one-ph]')), w + ': المقارنة سطر سطر');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': بلا زحلقة عرضية'); if (SHOT) await pg.screenshot({ path: SHOT + '/chk_pos_' + w + '.png' });
    await pg.click('#gmt-recv-check button:has-text("احفظ النتيجة")'); await pg.waitForTimeout(900);
    const D = await H.call('/__dump', undefined, 'GET'), t = D.branch_stock_transfers.filter(x => x.id === id)[0];
    ok(/^ملاحظة قديمة \| تقفيل بالمسح وصل 5 من 6 .*ناقص 1/.test(t.note) && t.status === 'pending' && JSON.stringify(D.products.map(x => x.daraa)) === before, w + ': الفرق انكتب بالفاتورة، والمخزون والحالة ما تغيّروا: ' + t.note);
    ok(/ناقص 1/.test(await pg.evaluate(() => document.body.innerText)), w + ': الموظّف شاف الفرق والتنبيه');
    if (!mob) { await pg.evaluate(() => { const f = document.createElement('iframe'); f.id = 'pf'; f.style.cssText = 'position:fixed;inset:0;width:850px;height:850px;z-index:2147483647;background:#fff'; document.body.appendChild(f); f.contentWindow.__noAutoPrint = 1; window.open = () => f.contentWindow; GMTTransferPrint.print({ id: 'chk-2', transfer_number: 'TRF-90002', from_branch: 'haleb', to_branch: 'daraa', status: 'pending', created_at: new Date().toISOString() }, { fetchItems: async () => [{ product_name: 'تقفيل أ', barcode: '6291041500213', qty: 4 }], products: [] }); });
      await pg.waitForFunction(() => { const d = document.getElementById('pf').contentDocument, v = d && d.querySelector('svg[data-trf-bc]'); return v && v.querySelector('rect'); }, null, { timeout: 12000 }); if (SHOT) await pg.screenshot({ path: SHOT + '/chk_print.png' });
      ok(await pg.evaluate(() => /TRF-90002/.test(document.getElementById('pf').contentDocument.querySelector('svg[data-trf-bc]').textContent)), 'فاتورة النقل المطبوعة عليها باركود رقمها'); }
    const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, w + ': بلا أخطاء JS ' + JSON.stringify(real.slice(0, 2))); await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
