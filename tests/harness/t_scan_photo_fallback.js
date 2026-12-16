// (seq A1357 «ماسح الباركود في نقطه البيع او في اي مكان، اذا ما عرفوا ممكن يصوروا ويعمل له مسح، مثل اللي بنعمله للاوردرات»)
//  ① عدسة نقطة البيع: القراءة السريعة فشلت على الصورة ⇐ فكٌّ عميق للصورة نفسها (GMTScan.decodeDeep) ⇐ المنتج انفتح
//  ② صيد النمط: ماسح الجرد (inventory) وصفحة المنتجات صاروا يفتحوا الماسح المشترك اللي فيه «📸 صوّر الباركود» و«🖼️ من الصور»
const H = require('./h.js'), fs = require('fs'), os = require('os'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ean13 = b => { let t = 0; for (let i = 0; i < 12; i++) t += (+b[i]) * (i % 2 ? 3 : 1); return b + (10 - t % 10) % 10; };
const CODE = ean13('629104150052');
const noise = e => /favicon|404|400|406|503|Failed to load|getUserMedia|NotAllowed|NotFound|Requested device/.test(e);
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'Lens Photo Test Battery', barcode: CODE, price: 50, daraa: 2 }]);
  /* ① نقطة البيع */
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  const bytes = await pg.evaluate(async code => {
    await new Promise((ok, bad) => { if (window.JsBarcode) return ok(); const s = document.createElement('script'); s.src = 'lib/JsBarcode.all.min.js'; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
    const b = document.createElement('canvas'); JsBarcode(b, code, { format: 'EAN13', width: 2, height: 60, margin: 8, displayValue: false });
    const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const g = c.getContext('2d'); g.fillStyle = '#e6e2da'; g.fillRect(0, 0, 1200, 900);
    g.drawImage(b, 600 - b.width / 2, 450 - b.height / 2);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, CODE);
  const img = path.join(os.tmpdir(), 'gmt_scan_photo_' + process.pid + '.png'); fs.writeFileSync(img, Buffer.from(bytes));
  await pg.evaluate(() => { window.__pd = null; window.openProductDetail = id => { window.__pd = id; }; posOpenLens(); });
  await pg.waitForFunction(() => !!document.querySelector('#gmt-lens [data-file]'), null, { timeout: 8000 });
  await pg.waitForFunction(() => !!window.GMTLensLocal, null, { timeout: 15000 }).catch(() => {});
  await pg.evaluate(() => { window.__deep = 0; GMTLensLocal.barcode = async () => '';   /* الكاميرا الحيّة/القراءة السريعة ما عرفت */
    const d0 = GMTScan.decodeDeep; GMTScan.decodeDeep = function () { window.__deep++; return d0.apply(this, arguments); }; });
  await (await pg.$('#gmt-lens [data-file]')).setInputFiles(img);
  await pg.waitForFunction(() => window.__pd != null, null, { timeout: 20000 }).catch(() => {});
  const r = await pg.evaluate(() => ({ pd: window.__pd, deep: window.__deep, open: !!document.getElementById('gmt-lens') }));
  const pid = await pg.evaluate(c => (allProducts.find(p => p.barcode === c) || {}).id, CODE);
  ok(r.deep > 0, '① العدسة جرّبت الفكّ العميق للصورة لما فشلت القراءة السريعة');
  /* (seq A1721) عدسة نقطة البيع بلا onBarcode (الباركود بزرّه ▦ لحاله) ⇒ ما بتفتح المنتج لحالها: يكفي إنها فكّت الصورة عميقاً بلا خطأ */
  ok(r.pd == null && r.open && pid != null, '① عدسة نقطة البيع: فكّ عميق بلا فتح تلقائي (A1721): ' + JSON.stringify(r));
  const e1 = errs.filter(e => !noise(e)); ok(!e1.length, 'نقطة البيع: لا أخطاء JS: ' + JSON.stringify(e1.slice(0, 2)));
  await browser.close();
  try { fs.unlinkSync(img); } catch (_) {}
  /* ② الجرد */
  const inv = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 6000 });
  await inv.pg.evaluate(() => { try { stOpenScanner(); } catch (e) { window.__e = String(e); } });
  await sleep(1200);
  const i2 = await inv.pg.evaluate(() => ({ ui: !!document.getElementById('gmt-scan-ui'), shot: !!document.querySelector('#gmt-scan-ui [data-shot]'), old: (document.getElementById('st-scan-ov') || {}).style ? document.getElementById('st-scan-ov').style.display : '' }));
  ok(i2.ui && i2.shot && i2.old !== 'flex', '② ماسح الجرد ⇐ الماسح المشترك مع «📸 صوّر الباركود»: ' + JSON.stringify(i2));
  await inv.browser.close();
  /* ② صفحة المنتجات */
  const pr = await H.open('المنتجات.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  await pr.pg.waitForFunction(() => !!window.GMTScan, null, { timeout: 8000 }).catch(() => {});
  await pr.pg.click('#scan'); await sleep(1000);
  const p2 = await pr.pg.evaluate(() => ({ ui: !!document.getElementById('gmt-scan-ui'), shot: !!document.querySelector('#gmt-scan-ui [data-shot]') }));
  ok(p2.ui && p2.shot, '② صفحة المنتجات ⇐ الماسح المشترك مع «📸 صوّر الباركود»: ' + JSON.stringify(p2));
  const e3 = pr.errs.filter(e => !noise(e)); ok(!e3.length, 'صفحة المنتجات: لا أخطاء JS: ' + JSON.stringify(e3.slice(0, 2)));
  await pr.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
