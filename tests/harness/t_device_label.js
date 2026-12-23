// (PRT-F10c) 🏷️ ملصق الجهاز برقمه من بطاقته: معاينة على مقاس الرول · باركود بينقرا فعلاً أو QR · نسخ · فشل الطابعة بيبيّن — طابعة وهمية، بيانات اصطناعية
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كاميرا اختبار الملصق 700D', barcode: '6290000123456', price: 100, category: 'الكاميرات › كاميرات', haleb: 2 }]);
  await H.call('/rest/v1/gmt_serials', [{ code: '063031001611', kind: 'serial', product_id: A.id, product_name: A.name, status: 'in_stock', branch_key: 'haleb', history: [] }, { code: '1581F6Z9C24700A3XK77', kind: 'serial', product_id: A.id, product_name: A.name, status: 'in_stock', branch_key: 'haleb', history: [] }]);
  const { browser, pg, errs } = await H.open('سجل_الأجهزة.html?q=063031001611', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3500 });
  try {
    await pg.waitForSelector('[data-act="label"]', { timeout: 10000 }); await pg.click('[data-act="label"]'); await pg.waitForSelector('#gmt-device-label canvas', { timeout: 15000 });
    await pg.evaluate(() => { window.__p = []; Object.keys(GMTPrint.drivers).forEach(k => { GMTPrint.drivers[k].print = async (cv, o) => { if (window.__boom) throw new Error('الطابعة مطفية'); window.__p.push([cv.width, cv.height]); }; }); });
    let v = await pg.evaluate(() => { const c = document.querySelector('#gmt-device-label canvas'), b = document.querySelector('#gmt-device-label [role=dialog]'), m = GMTPrint.active().media; return { w: c.width, h: c.height, mw: m.w, mh: m.h, t: m.type, over: b.scrollWidth > b.clientWidth + 1, go: document.querySelector('#gmt-device-label [data-go]').disabled, bar: document.querySelector('#gmt-device-label [data-bar]').innerText, note: document.querySelector('#gmt-device-label [data-note]').innerText }; });
    ok(v.w === Math.min(v.mw, 48) * 8 && (v.t !== 'die-cut' || v.h === v.mh * 8) && !v.go && !v.over, 'المعاينة على مقاس الرول المركّب: ' + JSON.stringify(v)); ok(/Phomemo/.test(v.bar) && /40×30/.test(v.bar), 'الطابعة والرول ظاهرين مع الإعدادات');
    const read = () => pg.evaluate(async () => { const c = document.querySelector('#gmt-device-label canvas'); if (!window.ZXing) await new Promise((r, j) => { const s = document.createElement('script'); s.src = [...performance.getEntriesByType('resource')].map(x => x.name).find(x => /zxing/i.test(x)) || 'lib/zxing.min.js'; s.onload = r; s.onerror = j; document.head.appendChild(s); });
      const u = document.createElement('canvas'); u.width = c.width * 2 + 80; u.height = c.height * 2 + 80; const g = u.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, u.width, u.height); g.imageSmoothingEnabled = false; g.drawImage(c, 40, 40, c.width * 2, c.height * 2); try { return new ZXing.MultiFormatReader().decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(u)))).getText(); } catch (e) { return 'ERR ' + (e && e.message || e); } });
    let t = await read(); ok(t === '063031001611', 'الماسح بيقرا الملصق ⇒ نفس الرقم: ' + t); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/dl_bar.png' });
    await pg.fill('#gmt-device-label [data-n]', '2'); await pg.click('#gmt-device-label [data-go]'); await sleep(600);
    v = await pg.evaluate(() => ({ p: window.__p, n: document.querySelector('#gmt-device-label [data-note]').innerText })); ok(v.p.length === 2 && /انبعت ملصقين/.test(v.n), 'نسختين ⇒ طباعتين ورسالة: ' + v.n);
    await pg.evaluate(() => { window.__boom = 1; }); await pg.click('#gmt-device-label [data-go]'); await sleep(600); ok(/مطفية/.test(await pg.textContent('#gmt-device-label [data-note]')) && !(await pg.evaluate(() => document.querySelector('#gmt-device-label [data-go]').disabled)), 'الطابعة مطفية ⇒ السبب ظاهر والزرّ بيرجع');
    await pg.keyboard.press('Escape'); ok(!(await pg.$('#gmt-device-label')), 'Esc بيسكّر');
    await pg.fill('#q', '1581F6Z9C24700A3XK77'); await pg.click('#go'); await sleep(1500); await pg.waitForSelector('[data-act="label"]'); await pg.click('[data-act="label"]'); await pg.waitForSelector('#gmt-device-label canvas'); await sleep(500);
    t = await read(); ok(t === '1581F6Z9C24700A3XK77' && /QR/.test(await pg.textContent('#gmt-device-label [data-note]')), 'رقم درون طويل (٢٠ خانة) ⇒ QR بينقرا بدل خطوط رفيعة: ' + t); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/dl_qr.png' });
    const d = await H.call('/__dump', undefined, 'GET'); ok(d.gmt_serials.every(x => x.status === 'in_stock' && !(x.history || []).length), 'ولا كتابة على سجلّ الجهاز');
    ok(!errs.filter(e => !/favicon|ERR_|Failed to load|404|400/.test(e)).length, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
