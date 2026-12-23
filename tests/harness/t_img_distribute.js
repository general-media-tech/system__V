// (CAT-D04 · D05 · F05) «وزّع الصور والروابط»: لصق روابط ⇐ تنزيل لحاله ⇐ قصّ ⇐ المنتج ⇐ أوّل صورة بالجرد وآخر صورة بالمتجر ⇐ تراجع
const H = require('./h.js'), fs = require('fs'), path = require('path');process.chdir(path.join(__dirname, '../..'));
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const row = id => H.call('/rest/v1/products?id=eq.' + id + '&select=*', undefined, 'GET').then(r => r[0]);
const store = () => H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET').then(r => r[0]);
(async () => {
  for (const W of [390, 1366]) {
    console.log('── ' + W);
    const { prods } = await H.seed(), id = i => String(prods[i].id);
    const OLD = 'https://x.supabase.co/storage/v1/object/public/products-images/old.jpg';
    await H.call('/rest/v1/products?id=eq.' + id(0), { name: 'فلاش Godox TT685 II', image_url: OLD, images: [OLD], store_url: 'store.html#product=p_1' }, 'PATCH');
    await H.call('/rest/v1/products?id=eq.' + id(1), { name: 'ستاند إضاءة NB-35', image_url: null, images: null }, 'PATCH');
    await H.call('/rest/v1/products?id=eq.' + id(2), { name: 'مايك لاسلكي BOYA BY-V20', image_url: OLD, images: [OLD] }, 'PATCH');
    await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-10-17T21:08:21.137229+00:00', categories: [], products: [{ id: 'p_1', name: 'فلاش', price: 50, images: ['https://s.example/s1.jpg', 'https://s.example/s2.jpg'] }] }]);
    const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: W, h: 844, mobile: W < 500, wait: 5500 }), { pg, ctx, errs } = o;
    /* صورة: مربّع أسود بنصّ خلفية بيضا 400×300 */
    const b64 = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 300); x.fillStyle = '#123'; x.fillRect(150, 100, 100, 100); return c.toDataURL('image/png').split(',')[1]; });
    const PNG = Buffer.from(b64, 'base64'), up = [];
    await ctx.route('https://img.example/**', r => /page/.test(r.request().url()) ? r.fulfill({ status: 200, body: '<html>', headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' } }) : r.fulfill({ status: 200, body: PNG, headers: { 'Content-Type': 'image/png', 'Access-Control-Allow-Origin': '*' } }));
    await ctx.route('**/storage/v1/object/**', r => { if (r.request().method() === 'POST') up.push(r.request().url()); r.fulfill({ status: 200, body: '{}', headers: { 'Content-Type': 'application/json' } }); });
    await pg.evaluate(() => { GMTBrain.importProduct = async o => { window.__imp = o; return { brand: 'BOYA', model: 'BY-V20', name_en: 'BOYA BY-V20 wireless mic', images: ['https://img.example/v20-a.png', 'https://img.example/v20-b.png'], specs: [] }; };
      GMTEnrichQueue._search = async (k, q) => { window.__q = q; return { images: [{ url: 'https://img.example/nb1.png', thumb: 'https://img.example/nb1t.png' }, { url: 'https://img.example/nb2.png' }] }; }; });
    const until = async (fn, ms = 12000) => { const t = Date.now(); for (;;) { const v = await pg.evaluate(fn); if (v || Date.now() - t > ms) return v; await pg.waitForTimeout(150); } };
    await pg.evaluate(() => openBulkImgModal()); await until(() => !!window.GMTInvBulkImg && !!document.querySelector('[data-ib-links]'));
    /* ① لصق ثلاث روابط: اسم قبل الرابط · صفحة منتج · واسم لحاله */
    await pg.evaluate(() => { const t = document.querySelector('[data-ib-links]'); t.value = 'فلاش Godox TT685 II https://img.example/a.png\nhttps://img.example/page/boya\nستاند إضاءة NB-35'; t.dispatchEvent(new Event('paste')); });
    ok(await until(() => GMTInvBulkImg.rows.length === 3 && GMTInvBulkImg.rows.every(r => r.st === 'ready' || r.st === 'pick')), 'اللصق لحاله نزّل الروابط بلا كبسة زر');
    let R = await pg.evaluate(() => GMTInvBulkImg.rows.map(r => ({ st: r.st, pid: String(r.pid || ''), c: r.cands.length, box: r.box, im: !!r.im })));
    ok(R[0].pid === id(0) && R[0].st === 'ready', 'الاسم جنب الرابط ⇐ المنتج انعرف لحاله');
    ok(R[0].box && Math.abs(R[0].box.w - .28) < .06 && Math.abs(R[0].box.h - .37) < .08, 'القصّ التلقائي شال الهوامش البيضا: ' + JSON.stringify(R[0].box && [R[0].box.w.toFixed(2), R[0].box.h.toFixed(2)]));
    ok(R[1].st === 'pick' && R[1].c === 2 && R[1].pid === id(2), 'رابط صفحة منتج ⇐ طلّع صورها لتختار وعرف المنتج');
    ok(R[2].pid === id(1) && !R[2].im, 'اسم لحاله ⇐ منتج بدّه صورة');
    /* ② صور من النت للستاند ⇐ كبسة ⇐ بتنزل */
    const clickIn = (i, sel) => pg.evaluate(([i, sel]) => { const r = GMTInvBulkImg.rows[i], b = document.querySelector(`[data-ib-row="${r.id}"] ${sel}`); if (!b) return false; b.click(); return true; }, [i, sel]);
    await clickIn(2, '[data-ib-a=web]'); await until(() => GMTInvBulkImg.rows[2].cands.length === 2);
    ok(/NB-35/.test(await pg.evaluate(() => window.__q)), 'بحث الصور باسم المنتج'); await clickIn(2, '[data-ib-cand="0"]');
    ok(await until(() => GMTInvBulkImg.rows[2].st === 'ready' && !!GMTInvBulkImg.rows[2].im), 'كبسة على المرشّحة ⇐ نزلت'); await clickIn(1, '[data-ib-cand="1"]'); await until(() => GMTInvBulkImg.rows[1].st === 'ready');
    await clickIn(1, '[data-ib-pos=last]');
    /* ③ قصّ باليد */
    await clickIn(0, '[data-ib-a=crop]'); const cv = pg.locator('[data-ib-cv]'); await cv.scrollIntoViewIfNeeded(); const bb = await cv.boundingBox();
    await pg.mouse.move(bb.x + bb.width * .25, bb.y + bb.height * .25); await pg.mouse.down(); await pg.mouse.move(bb.x + bb.width * .75, bb.y + bb.height * .75, { steps: 4 }); await pg.mouse.up();
    const b1 = await pg.evaluate(() => GMTInvBulkImg.rows[0].box); ok(Math.abs(b1.w - .5) < .05 && Math.abs(b1.x - .25) < .05, 'القصّ باليد: السحب حدّد النصّ');
    await pg.screenshot({ path: path.join(process.env.SHOT_DIR || '/tmp', 'imgdist_' + W + '.png') });
    ok(await pg.evaluate(() => { const m = document.querySelector('#bulk-img-modal .modal'), w = innerWidth; return [].every.call(m.querySelectorAll('*'), e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= -1 && r.right <= w + 1); }); }), 'ما في شي طالع من الشاشة');
    ok(!up.length && (await row(id(0))).image_url === OLD, 'قبل الحفظ ما انكتب ولا انرفع شي');
    /* ④ الحفظ */
    await pg.evaluate(() => saveBulkImages()); await until(() => GMTInvBulkImg.rows.every(r => r.st === 'saved'));
    const p0 = await row(id(0)), p1 = await row(id(1)), p2 = await row(id(2)), sp = (await store()).products[0];
    ok(/products-images\/products\//.test(p0.image_url) && p0.images.length === 2 && p0.images[0] === p0.image_url && p0.images[1] === OLD, 'أوّل صورة بالجرد — والقديمة ضلّت بعدها');
    ok(sp.images.length === 3 && sp.images[2] === p0.image_url, 'وآخر صورة بالمتجر');
    ok(p1.image_url && p1.images.length === 1 && !/img\.example/.test(p1.image_url), 'المنتج اللي كان بلا صورة صار إله (من مخزننا مو من الموقع)');
    ok(p2.image_url === OLD && p2.images.length === 2 && p2.images[0] === OLD, '«آخر صورة» ⇐ الرئيسية ما تغيّرت');
    ok(up.length === 3, 'انرفعت ٣ صور: ' + up.length);
    /* ⑤ تراجع */
    await clickIn(0, '[data-ib-a=undo]'); await until(() => !GMTInvBulkImg.rows[0].undo);
    const u0 = await row(id(0)), us = (await store()).products[0]; ok(u0.image_url === OLD && u0.images.length === 1 && us.images.length === 2, 'التراجع رجّع الجرد والمتجر');
    /* ⑤ب صورتين لنفس المنتج ⇐ تراجع الأولى ما بيشيل التانية */
    await pg.evaluate(async b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); await handleBulkImgSelect([new File([u], 'BOYA BY-V20 a.png', { type: 'image/png' }), new File([u, new Uint8Array(3)], 'BOYA BY-V20 b.png', { type: 'image/png' })]); }, b64); await until(() => GMTInvBulkImg.rows.slice(-2).every(r => r.st === 'ready'));
    const before = await row(id(2)); await pg.evaluate(i => { GMTInvBulkImg.rows.slice(-2).forEach(r => { r.pid = i; }); return saveBulkImages(); }, id(2)); await until(() => GMTInvBulkImg.rows.slice(-2).every(r => r.st === 'saved'));
    const n2 = await pg.evaluate(() => GMTInvBulkImg.rows.length), k2 = await row(id(2)); await clickIn(n2 - 2, '[data-ib-a=undo]'); await until(() => !GMTInvBulkImg.rows[GMTInvBulkImg.rows.length - 2].undo);
    const w2 = await row(id(2)); ok(k2.images.length === before.images.length + 2 && w2.images.length === before.images.length + 1 && w2.image_url === k2.image_url, 'تراجع عن صورة ⇐ الصورة التانية لنفس المنتج ضلّت');
    await clickIn(n2 - 1, '[data-ib-a=undo]'); await until(() => !GMTInvBulkImg.rows[GMTInvBulkImg.rows.length - 1].undo);
    const w3 = await row(id(2)); ok(w3.image_url === before.image_url && w3.images.length === before.images.length, 'وتراجع التانية ⇐ رجع متل ما كان'); await pg.evaluate(() => { GMTInvBulkImg.rows.splice(-2); });
    /* ⑥ ملفّ: اسمه اسم المنتج · واسم كاميرا ما بيخمّن · وصورة خربانة برسالة */
    await pg.evaluate(async b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); await handleBulkImgSelect([new File([u], 'BOYA BY-V20.png', { type: 'image/png' }), new File([u], 'IMG_20261208_1933.png', { type: 'image/png' }), new File([new Uint8Array([1, 2])], 'خربان.png', { type: 'image/png' })]); }, b64); await pg.waitForTimeout(600);
    R = await pg.evaluate(() => GMTInvBulkImg.rows.slice(-3).map(r => ({ pid: String(r.pid || ''), st: r.st, err: r.err || '' })));
    ok(R[0].pid === id(2), 'اسم الملفّ ⇐ المنتج'); ok(!R[1].pid && R[1].st === 'ready', 'اسم كاميرا (IMG_…) ⇐ ما بيخمّن، بيسأل'); ok(R[2].st === 'err' && /سليمة/.test(R[2].err), 'صورة خربانة ⇐ رسالة');
    await pg.evaluate(() => { closeModal('bulk-img-modal'); openBulkImgModal(); }); ok(await pg.evaluate(() => GMTInvBulkImg.rows.length === 3), 'الإغلاق ما بيضيّع اللي ما انحفظ (والمحفوظ بيروح)');
    const bad = errs.filter(e => !/404|Failed to load/.test(e)); ok(!bad.length, 'بلا أخطاء كونسول ' + bad.slice(0, 2).join(' | '));
    await o.browser.close();
  }
  const pe = fs.readFileSync('gmt-product-edit.js', 'utf8'), eq = fs.readFileSync('gmt-enrich-queue.js', 'utf8');
  ok(/أكتر من رابط بلصقة وحدة/.test(pe), 'صفحة المنتج: أكتر من رابط بلصقة وحدة'); ok(/toOurs\(url\)/.test(eq) && /urls\[q\] = await toOurs/.test(eq), 'تجهيز المنتجات: رابط المتجر بينزل وبينرفع لمخزننا');
  console.log(fails ? `\nFAIL ${fails} / ${pass + fails}` : `\nALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
