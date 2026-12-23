// (PRT-F38/F39 · A1951) نافذة الطابعة: الاسم/الرقم بيبيّنوا فعلاً · مسافة الباركودين · تموضع بالسحب والأسهم · خصائص الرول ومعاينته
const H = require('./h.js'); let f = 0, p = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? p++ : f++; };
(async () => {
  const { browser: b, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
  const openW = (cfg) => pg.evaluate(async (cfg) => {
    const need = (s, g) => window[g] ? 0 : new Promise(r => { const e = document.createElement('script'); e.src = s; e.onload = r; document.head.appendChild(e); });
    await need('lib/JsBarcode.all.min.js', 'JsBarcode'); await need('gmt-phomemo.js?t=1', 'GMTPhomemo');
    localStorage.setItem('gmt_phomemo_v1', JSON.stringify(cfg)); const L = []; for (let i = 0; i < 6; i++) L.push({ name: 'فلتر حماية UV 58mm للعدسات', barcode: '26965020614' + (10 + i), qty: 3, grp: 'كرتونة ' + (i % 2 + 1) }); GMTPhomemo.open(L);
  }, cfg).then(() => pg.waitForTimeout(1800));
  const box = () => pg.evaluate(() => { const c = document.querySelector('[data-prev]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, rows = []; for (let y = 0; y < c.height; y++) { let n = 0; for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4] < 140) n++; rows.push(n); } return { rows, h: c.height, w: c.width, top: rows.findIndex(n => n > 0), t: document.querySelector('#gmt-pm [data-tpl]').options[0].textContent }; });
  const set = async (s, v) => { await pg.fill('#gmt-pm ' + s, String(v)); await pg.waitForTimeout(500); }, tap = async s => { await pg.locator('#gmt-pm ' + s).scrollIntoViewIfNeeded(); await pg.tap('#gmt-pm ' + s); await pg.waitForTimeout(400); }, cfg = () => pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_phomemo_v1')));
  await openW({ w: 40, h: 20, dens: 12, name: false, code: true });
  await pg.evaluate(() => { const s = document.querySelector('#gmt-pm [data-size]'); s.value = '40x20'; s.onchange(); }); await pg.waitForTimeout(400);
  const a = await box(); ok(a.t === 'عادي (باركود + رقم)', '① العنوان بيقول شو طالع فعلاً: ' + a.t);
  await tap('[data-name]'); const n = await box(); ok(n.t === 'عادي (اسم + باركود + رقم)' && JSON.stringify(n.rows) !== JSON.stringify(a.rows), '② الاسم بيبيّن عـ40×20 لمّا ينكبس');
  const R = await pg.evaluate(() => { const r = GMTPhomemo.render({ name: 'فلتر حماية UV 58mm للعدسات الكبيرة', barcode: '2696502061489' }, { w: 40, h: 20, name: true, code: true }); return { b: r.boxes, w: r.warnings }; });
  ok(R.b.n && R.b.n.h >= 36 && !R.w.length && R.b.n.y + R.b.n.h <= R.b.b.y + 2, '② اسم طويل ⇒ سطرين مقروئين فوق الباركود: ' + JSON.stringify(R.b.n));
  const thin = await pg.evaluate(() => [30, 40].map(w => GMTPhomemo.render({ name: 'x', barcode: '2696502061489' }, { w: w, h: 20, name: true, code: true }).warnings.join()));
  ok(/خطوطه رفيعة/.test(thin[0]) && !thin[1], '② عرض 30 مم ⇒ تنبيه إنّ الكاميرا ما بتقراه، و40 بلا تنبيه');
  await tap('[data-code]'); const k = await box(); ok(k.t === 'عادي (اسم + باركود)' && JSON.stringify(k.rows) !== JSON.stringify(n.rows), '③ الرقم بينشال'); await tap('[data-code]');
  // ④ المحرّر
  await tap('[data-edt]'); await tap('[data-el="n"]'); await tap('[data-mv="0,-1"]'); let c = await cfg(); ok(c.lays && c.lays['40x20'] && c.lays['40x20'].n.y === -0.5, '④ سهم فوق ⇒ الاسم طلع نصّ ميلّي ومحفوظ للمقاس');
  await tap('[data-el="b"]'); await pg.locator('#gmt-pm [data-prev]').scrollIntoViewIfNeeded();
  const bb = await pg.evaluate(() => { const r = document.querySelector('#gmt-pm [data-box2]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(bb.x, bb.y); await pg.mouse.down(); await pg.mouse.move(bb.x + 14, bb.y, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(400);
  c = await cfg(); ok(c.lays['40x20'].b.x > 1, '④ السحب بيحرّك الباركود: ' + c.lays['40x20'].b.x + ' مم');
  await pg.evaluate(() => { const s = document.querySelector('#gmt-pm [data-sz]'); s.value = 60; s.oninput(); }); await pg.waitForTimeout(300); c = await cfg(); ok(c.lays['40x20'].b.s === 60, '④ الارتفاع ٦٠٪');
  if (process.argv[2]) await pg.screenshot({ path: process.argv[2] + '1.png' });
  await tap('[data-lr]'); c = await cfg(); ok(!c.lays['40x20'], '④ رجّع الأصلي'); await tap('[data-edt]');
  // ⑤ الباركودين
  await tap('[data-two]'); ok(!(await pg.isChecked('#gmt-pm [data-name]')), '⑤ باركودين ⇒ بلا أسماء (وبيرجع بكبسة)');
  const gapOf = async () => { const z = (await box()).rows, m = Math.floor(z.length / 2); let u = m - 4, d = m + 4; while (u > 0 && z[u] <= 28) u--; while (d < z.length && z[d] <= 28) d++; return d - u; };
  await set('[data-pair]', 0); const g0 = await gapOf(); await set('[data-pair]', 5); const g5 = await gapOf(); ok(g5 - g0 >= 30, '⑤ المسافة بين الباركودين: 0مم=' + g0 + ' نقطة · 5مم=' + g5); await tap('[data-two]');
  // ⑥ الرول
  await pg.selectOption('#gmt-pm [data-rk]', 'cont'); await pg.waitForTimeout(700); ok(await pg.isVisible('#gmt-pm [data-rollp]') && !(await pg.isVisible('#gmt-pm [data-sizew]')), '⑥ رول متّصل ⇒ خصائص الرول');
  await set('[data-rh]', 15); await set('[data-gap]', 1); await pg.waitForTimeout(800);
  const h1 = await pg.evaluate(() => ({ h: document.querySelector('#gmt-pm [data-rs] canvas').height, t: document.querySelector('#gmt-pm [data-roll]').textContent })); await set('[data-gap]', 6); await pg.waitForTimeout(800); const h2 = await pg.evaluate(() => document.querySelector('#gmt-pm [data-rs] canvas').height);
  ok(h2 - h1.h === 16 * 5 * 8, '⑥ التباعد ٦ بدل ١ ⇒ الرول أطول بالضبط: ' + (h2 - h1.h)); ok(/40×15 والتباعد 1/.test(h1.t), '⑥ المعاينة بتكتب الحجم والتباعد');
  await set('[data-rw]', 30); c = await cfg(); ok(c.w === 30 && c.h === 15 && c.gapMm === 6 && c.strip, '⑥ العرض والطول والتباعد محفوظين');
  await pg.evaluate(() => document.querySelector('#gmt-pm [data-hold]').click()); const j = await pg.evaluate(() => GMTPrint.queue.list({}).concat ? JSON.stringify(GMTPrint.queue.list()[0].cfg) : ''); ok(/"gapMm":6/.test(j) && /"ggapMm":5/.test(j), '⑦ الطباعة بتاخد نفس الإعدادات');
  if (process.argv[2]) { await pg.locator('#gmt-pm [data-roll]').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.argv[2] + '2.png' }); }
  const pg4 = await pg.evaluate(async () => { await document.fonts.load('800 20px Cairo', 'باركود'); return [[40, 20], [40, 30]].map(([w, h]) => { const q = GMTPhomemo.renderPair({ name: 'عدسة سيجما 18-35 مم فتحة 1.8 مع حقيبة', barcode: '2696502061489' }, { name: 'فلتر', barcode: '6950291535689' }, { w, h, name: true, code: true, two: true, pairMm: 4 }), d = q.canvas.getContext('2d').getImageData(0, q.canvas.height - 4, q.canvas.width, 4).data; let e = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) e++; return [e, q.warnings.join()]; }); });
  ok(!pg4[0][0] && !pg4[1][0] && /صغّرنا المسافة/.test(pg4[0][1]) && !/صغّرنا/.test(pg4[1][1]), '⑨ باركودين + اسم + رقم بمسافة 4 مم: ولا شي مقصوص عالحافّة ' + JSON.stringify(pg4));
  const ov = await pg.evaluate(() => { const b = document.querySelector('#gmt-pm [data-body]'); return b.scrollWidth - b.clientWidth; }); ok(ov <= 1, '⑧ لا شي طالع برّا الشاشة ' + ov); const E = errs.filter(x => !/Failed to load resource/.test(x)); ok(!E.length, 'لا أخطاء ' + JSON.stringify(E.slice(0, 2)));
  await b.close(); console.log(f ? `FAIL ${f}` : `ALL PASS (${p})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
