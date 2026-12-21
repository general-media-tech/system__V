// ORD-D11b — شريط «يبدو إيصال هافال — تبدّل الشركة؟» (تعرّف على الشكل بلا نصّ · لا تبديل صامت)
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 3000, mobile: true, init: H.ADMIN_INIT });
  try {
    ok(await pg.evaluate(() => !!window.GMTReceiptShape && !!document.getElementById('ship-shape-hint')), 'الوحدة محمّلة والشريط موجود بالصفحة');
    // ملف المراجع الحقيقي سليم: أرقام فقط، ٣٣ رقماً للبصمة
    const j = JSON.parse(fs.readFileSync(__dirname + '/../../data/receipt_shapes.json', 'utf8'));
    ok(j.refs.length >= 2 && j.refs.every(r => r.co && r.sig.length === 33 && r.sig.every(n => typeof n === 'number')), 'data/receipt_shapes.json: بصمات من ٣٣ رقماً فقط');
    ok(j.refs.some(r => r.co === 'هافال') && !/data:image|base64/.test(JSON.stringify(j)), 'فيه مراجع هافال ولا صور');
    // بصمات تركيبية: A «وردي بسطور» · B «أزرق بعمودين»
    await pg.evaluate(() => {
      const mk = (kind) => { const c = document.createElement('canvas'); c.width = 270; c.height = 480; const x = c.getContext('2d');
        x.fillStyle = kind === 'A' ? '#f6c9d6' : '#cfe0f5'; x.fillRect(0, 0, 270, 480); x.fillStyle = '#222';
        if (kind === 'A') for (let y = 40; y < 440; y += 22) x.fillRect(20, y, 200 - (y % 5) * 20, 6);
        else { for (let y = 60; y < 420; y += 40) { x.fillRect(20, y, 20, 24); x.fillRect(150, y, 90, 14); } x.fillStyle = '#b00'; x.fillRect(0, 0, 270, 70); }
        return c; };
      window.__mk = mk;
      const sig = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return GMTReceiptShape.signature(d.data, d.width, d.height); };
      _shipShapeRefs = { refs: [{ co: 'هافال', sig: sig(mk('A')) }, { co: 'بابل', sig: sig(mk('B')) }], threshold: 0.74, margin: 0.04 };
      window.__file = (k) => new Promise(r => mk(k).toBlob(b => r(new File([b], k + '.png', { type: 'image/png' })), 'image/png'));
    });
    const hint = () => pg.evaluate(() => { const h = document.getElementById('ship-shape-hint'); return { vis: !h.classList.contains('hidden'), text: h.innerText.replace(/\s+/g, ' ') }; });
    const setCo = (v) => pg.evaluate(v => { document.getElementById('ship-company').value = v; }, v);
    // ١) الشركة «المفتي» + إيصال بشكل هافال ⇒ شريط
    await setCo('المفتي');
    await pg.evaluate(async () => { await shipShapeCheck(await __file('A')); });
    let h = await hint();
    ok(h.vis && /هافال/.test(h.text) && /تبدّل الشركة/.test(h.text), '١) المفتي + شكل هافال ⇒ «يبدو إيصال هافال — تبدّل الشركة؟»: ' + h.text.slice(0, 70));
    ok(await pg.evaluate(() => document.getElementById('ship-company').value) === 'المفتي', '١) ما بدّلت وحدها (لا تبديل صامت)');
    // «لا، خلّيها» ⇒ الشريط يختفي والشركة تبقى
    await pg.evaluate(() => document.querySelector('#ship-shape-hint [data-shape-no]').click());
    h = await hint(); ok(!h.vis && await pg.evaluate(() => document.getElementById('ship-company').value) === 'المفتي', '١) «لا، خلّيها» ⇒ يختفي والشركة كما هي');
    // «نعم، بدّل» ⇒ الشركة هافال
    await pg.evaluate(async () => { await shipShapeCheck(await __file('A')); });
    await pg.evaluate(() => document.querySelector('#ship-shape-hint [data-shape-yes]').click());
    ok(await pg.evaluate(() => document.getElementById('ship-company').value) === 'هافال' && !(await hint()).vis, '١) «نعم، بدّل» ⇒ الشركة هافال والشريط يختفي');
    // ٢) الشركة هافال أصلاً ⇒ لا شريط
    await pg.evaluate(async () => { await shipShapeCheck(await __file('A')); });
    ok(!(await hint()).vis, '٢) الشركة هافال أصلاً ⇒ لا شريط');
    // ٣) شكل بابل (مو هافال/الرافدين) ⇒ لا شريط
    await setCo('المفتي');
    await pg.evaluate(async () => { await shipShapeCheck(await __file('B')); });
    ok(!(await hint()).vis, '٣) شكل بابل ⇒ لا شريط (النطاق هافال/الرافدين فقط)');
    // ٤) شكل مجهول ⇒ لا تخمين
    await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#e8f5d0'; x.fillRect(0, 0, 400, 300); x.fillStyle = '#060'; for (let i = 0; i < 12; i++) x.fillRect(i * 30, 100 + (i % 3) * 30, 18, 90);
      const f = await new Promise(r => c.toBlob(b => r(new File([b], 'z.png', { type: 'image/png' })))); await shipShapeCheck(f); });
    ok(!(await hint()).vis, '٤) شكلٌ مجهول ⇒ لا تخمين');
    // ٥) إعادة تهيئة معاينة الشحن تُخفي الشريط
    await setCo('المفتي'); await pg.evaluate(async () => { await shipShapeCheck(await __file('A')); resetShipPreview(); });
    ok(!(await hint()).vis, '٥) resetShipPreview ⇒ الشريط يختفي');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  } finally { await browser.close(); }
  console.log(`\n${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})();
