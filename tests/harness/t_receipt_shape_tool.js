// ORD-D11c — أداة مستقلة: صورتان محليتان، 33 رقماً لكل صورة، وJSON بلا أسماء أو رفع.
const H = require('./h.js');
const assert = require('node:assert/strict');
let pass = 0;
const ok = (v, m) => { assert.ok(v, m); pass++; };
(async () => {
  const { browser, ctx, pg, errs, r404 } = await H.open('tools/receipt_shape_extract.html', { w: 390, h: 844, wait: 150, mobile: true });
  try {
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const made = await pg.evaluate(async () => {
      const build = (striped) => new Promise(resolve => {
        const cv = document.createElement('canvas'); cv.width = 120; cv.height = 160;
        const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
        if (striped) { x.fillStyle = '#111'; for (let y = 8; y < 150; y += 14) x.fillRect(5, y, 110, 5); }
        cv.toBlob(async blob => { const data = await blob.arrayBuffer(); resolve(Array.from(new Uint8Array(data))); }, 'image/png');
      });
      return { white: await build(false), striped: await build(true) };
    });
    await pg.locator('#images').setInputFiles([
      { name: 'local-white-test.png', mimeType: 'image/png', buffer: Buffer.from(made.white) },
      { name: 'local-stripe-test.png', mimeType: 'image/png', buffer: Buffer.from(made.striped) }
    ]);
    await pg.waitForFunction(() => document.querySelectorAll('#rows tr').length === 2 && !document.querySelector('#copy').disabled, null, { timeout: 5000 });
    const rows = await pg.locator('#rows tr').count(); ok(rows === 2, 'جدول النتائج يحتوي صفّين');
    const jsonData = await pg.evaluate(async () => {
      const output = document.querySelector('#json-output');
      const visible = output && output.value;
      document.querySelector('#copy').click();
      let copied = '';
      try { copied = await navigator.clipboard.readText(); } catch (_) {}
      return copied || visible || (output && output.value) || '';
    });
    const payload = JSON.parse(jsonData);
    ok(Array.isArray(payload.signatures) && payload.signatures.length === 2, 'JSON يحتوي بصمتين');
    ok(payload.signatures.every(x => Array.isArray(x) && x.length === 33 && x.every(Number.isFinite)), 'كل بصمة 33 رقماً');
    ok(!jsonData.includes('local-white-test') && !jsonData.includes('local-stripe-test'), 'JSON لا يحتوي أسماء الملفات');
    ok((await pg.locator('#json-output').inputValue()).includes('\"signatures\"'), 'JSON ظاهر داخل الصفحة كخيار نسخ يدوي احتياطي');
    ok(payload.company === 'هافال', 'اسم الشركة يذهب في JSON');
    const resources = await pg.evaluate(() => performance.getEntriesByType('resource').map(x => new URL(x.name).pathname).filter(x => x !== '/favicon.ico'));
    ok(resources.every(x => ['/gmt-receipt-shape.js'].includes(x)), 'الموارد المحمّلة مقتصرة على سكربت البصمة (الصفحة نفسها مورد الوثيقة)');
    ok(errs.length === 0, 'لا أخطاء JavaScript أو console: ' + errs.join(' | '));
    ok(r404.length === 0, 'لا موارد 404: ' + r404.join(', '));
    console.log(`ALL PASS (${pass})`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
