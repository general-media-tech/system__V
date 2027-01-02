// (PRT-F98 · المالك «طبعت من الكمبيوتر وطلع وراهم لصقات فاضية») نافذة طباعة الكمبيوتر: عدد الصفحات = عدد اللصقات تماماً، بمقاس اللصقة، وكلّ صفحة فيها حبر
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const pagesOf = b => (b.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, boxes = b => b.toString('latin1').match(/\/MediaBox\s*\[[^\]]*\]/g) || [];
(async () => {
  await H.seed(); const o = await H.open('labels.html', { w: 1280, wait: 2500 }), pg = o.pg, ctx = pg.context();
  const pdf = async (html, opt) => { const p = await ctx.newPage(); await p.setContent(html); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); const b = await p.pdf(Object.assign({ preferCSSPageSize: true }, opt)); const ink = await p.evaluate(() => [...document.images].every(i => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] < 100) n++; return n > 500; })); await p.close(); return { b, ink }; };
  for (const size of await pg.evaluate(() => GMTLabels.ROLLS)) for (const n of [1, 2, 11]) {
    const r = await pg.evaluate(([size, n]) => GMTLabels.rollHtml([{ name: 'حافظة درون DJI Neo', barcode: '5572096956936', qty: n }], { size }), [size, n]), x = await pdf(r.html), [w, h] = size.split('x').map(Number), m = boxes(x.b).map(t => t.match(/[\d.]+/g).map(Number));
    ok(pagesOf(x.b) === n && x.ink && m.every(q => Math.abs(q[2] - w * 72 / 25.4) < 1.5 && Math.abs(q[3] - h * 72 / 25.4) < 1.5), size + ' · ' + n + ' لصقة ⇒ ' + pagesOf(x.b) + ' صفحة');
  }
  { const r = await pg.evaluate(() => GMTLabels.rollHtml([{ name: 'أ', barcode: '5572096956936', qty: 3 }], { size: '40x30' })), x = await pdf(r.html, { preferCSSPageSize: false, width: '40mm', height: '30mm' }); ok(pagesOf(x.b) === 3, 'الطابعة بتفرض مقاسها ٤٠×٣٠ ⇒ ٣ صفحات كمان'); }
  ok(await pg.evaluate(() => GMTLabels.rollHtml([{ name: 'بلا', barcode: '' }], {}).then(() => false, e => /باركود/.test(e.message))), 'بلا باركود ⇒ رسالة، مو صفحة فاضية');
  const d = await pg.evaluate(() => { localStorage.removeItem('gmt_roll_win'); localStorage.setItem('gmt_print_v1', JSON.stringify({ media: [{ id: 'a', type: 'die-cut', w: 50, h: 30 }, { id: 'b', type: 'continuous', w: 40, h: 80 }], def: { media: 'a' } })); const x = GMTLabels.rollSize(), c = JSON.parse(localStorage.gmt_print_v1); c.def.media = 'b'; localStorage.setItem('gmt_print_v1', JSON.stringify(c)); return [x, GMTLabels.rollSize(), GMTLabels.rollSize('abc'), GMTLabels.rollSize('40x20'), GMTLabels.rollSize()].map(s => s.w + 'x' + s.h).join(); });
  ok(d === '50x30,40x30,40x30,40x20,40x20', 'المقاس من رول الطابعة، وإلّا ٤٠×٣٠، واختيارك بينحفظ: ' + d);
  /* الطباعة الفعلية من الصفحة ومن ورقة الملصقات */
  const spy = () => { window.__p = []; const mo = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(f => { if (f.tagName === 'IFRAME') { const w = f.contentWindow; w.print = () => window.__p.push(w.document.images.length); } }))); mo.observe(document.body, { childList: true }); };
  await pg.evaluate(() => localStorage.removeItem('gmt_roll_win')); await pg.evaluate(spy); await pg.click('#lb-roll'); ok(/اختر منتجات/.test(await pg.innerText('#stat')), 'بلا اختيار ⇒ تنبيه');
  await pg.evaluate(() => selectAllShown()); const want = await pg.evaluate(() => _thinItems().filter(i => i.barcode).length); await pg.click('#lb-roll'); await pg.waitForFunction(() => window.__p.length, null, { timeout: 9000 }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(w => __p.length === 1 && __p[0] === w, want), 'صفحة الملصقات: طباعة وحدة فيها ' + want);
  const html = await pg.evaluate(() => GMTLabels.sheetHtml(GMTLabels.expand([{ name: 'كاميرا', barcode: '5572096956936', qty: 4 }, { name: 'عدسة', barcode: '8451336265472', qty: 1 }]), { base: location.href.replace(/[^/]*$/, '') }));
  const sh = await ctx.newPage(); sh.on('dialog', d => { console.log('    تنبيه:', d.message()); d.dismiss().catch(() => {}); }); sh.on('pageerror', e => console.log('    خطأ:', e.message)); await sh.goto(pg.url().replace(/[^/]*$/, 'labels.html')).catch(() => {}); await sh.evaluate(h => { document.open(); document.write(h); document.close(); }, html);
  await sh.waitForFunction(() => document.getElementById('rsz').options.length > 3, null, { timeout: 9000 }); await sh.evaluate(spy); await sh.click('#rollbtn'); await sh.waitForFunction(() => window.__p.length, null, { timeout: 9000 });
  ok(await sh.evaluate(() => __p.join() === '5' && /A4/.test(document.getElementById('a4btn').textContent)), 'نافذة الورقة: ٥ لصقات من «لصقات (من الكمبيوتر)» وزرّ A4 ضلّ موجود');
  const iv = await H.open('inventory.html', { w: 1280, wait: 4000 }), ip = iv.pg; await ip.evaluate(spy);
  const code = await ip.evaluate(async () => { const x = allProducts.find(q => q.barcode); await openBarcodeFor(x.id); printBarcodeBox(); return x.barcode; }); await ip.waitForFunction(() => window.__p.length, null, { timeout: 9000 });
  ok(await ip.evaluate(() => __p.join() === '1'), 'الجرد: باركود منتج واحد (' + code + ') ⇒ لصقة وحدة (كان ٣)'); await iv.browser.close();
  const e = (o.errs || []).filter(x => !/favicon|404|400|406|Failed to load|net::ERR/.test(x)); ok(!e.length, 'لا أخطاء JS ' + JSON.stringify(e.slice(0, 2)));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
