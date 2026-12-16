// (🐞 المالك 16 ك1) إيصال ثاني بالدفعة: لو الماسح/القراءة الحيّة ما عبّت (فشل بعد إغلاق شاشة الأوّل) ⇒ رقم التتبّع والصورة من قراءة الدفعة، بلا الكتابة فوق رقم الموظّف
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { qty: 1, branch: 'حلب', product: 'كاميرا', price: 100, shipping_company: null, tracking_number: null };
  await H.call('/rest/v1/gmt_orders', [Object.assign({}, base, { name: 'محمد خالد العلي', phone: '0933111222', status: 'pending', serial_code: 'ORD-1' }), Object.assign({}, base, { name: 'بلال حاج بكور', phone: '0939365186', status: 'pending', serial_code: 'ORD-2' })]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.evaluate(() => {
    window.__rbEnsureMs = 600;
    const R = { 'a.png': ['700001', 'المرسل اليه محمد العلي الموبايل 0933111222', 'محمد العلي'], 'b.png': ['700099', 'المرسل اليه بلال حاج بكور 0939365186', 'بلال حاج بكور'] };
    window.GMTReceipt = Object.assign(window.GMTReceipt || {}, { warm() {}, _receiverOf: () => '',
      readMufti: async f => { const x = R[f.name]; await new Promise(z => setTimeout(z, 60)); return { tracking: { status: 'match', number: x[0] }, text: x[1], allDigits: [], type: { kind: 'mufti' }, company: 'المفتي', branch: { key: null, confident: false } }; },
      readReceiver: async f => R[f.name][2] });
    window.__wa = 0; window.openShipNotice = () => { window.__wa++; };
    /* الأوّل: الماسح يعبّي كالمعتاد · الثاني: الماسح "يفشل بصمت" (ما يعبّي شي) */
    window.shipScanFile = async (file) => { if (file.name === 'a.png') { _shipScan = { scanned: file, mode: 'auto' }; _shipRcptFile = file; document.getElementById('ship-tracking').value = R['a.png'][0]; } };
  });
  await pg.evaluate(() => rcptBatchOpen()); await sleep(200);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  const dir = path.join(__dirname, '_rb2'); fs.mkdirSync(dir, { recursive: true });
  const files = ['a.png', 'b.png'].map(n => { const p = path.join(dir, n); fs.writeFileSync(p, png); return p; });
  await pg.setInputFiles('[data-rb-files]', files);
  await pg.waitForFunction(() => /هذا الإيصال لـ/.test(document.getElementById('rb-banner').innerText), null, { timeout: 8000 });
  await pg.evaluate(() => { document.querySelector('#rb-banner [data-rb-yes]') && document.querySelector('#rb-banner [data-rb-yes]').click(); });
  await pg.evaluate(() => { const s = document.getElementById('ship-from'); if (s && ![...s.options].some(o => o.value === 'haleb_main')) { const op = document.createElement('option'); op.value = 'haleb_main'; op.textContent = 'حلب الرئيسي'; s.appendChild(op); } s.value = 'haleb_main'; return confirmShipping(); }); await sleep(700);
  await pg.waitForFunction(() => /2 من 2/.test((document.getElementById('ship-title') || {}).textContent || ''), null, { timeout: 8000 });
  await pg.waitForFunction(() => /هذا الإيصال لـ/.test(document.getElementById('rb-banner').innerText), null, { timeout: 8000 });
  await sleep(1200);
  const f = await pg.evaluate(() => ({ n: document.getElementById('ship-tracking').value, img: !!document.querySelector('#ship-img-preview img'), auto: (document.getElementById('ship-track-auto') || {}).textContent || '' }));
  ok(f.n === '700099', 'الشبكة: الرقم اتعبّى من قراءة الدفعة: ' + f.n);
  ok(f.img, 'الشبكة: صورة الإيصال انحطّت بالمعاينة');
  /* ما بنكتب فوق رقم كتبه الموظّف */
  await pg.evaluate(() => { document.getElementById('ship-tracking').value = '123456'; });
  await pg.evaluate(() => window.__rbEnsureMs); await sleep(900);
  ok(await pg.evaluate(() => document.getElementById('ship-tracking').value) === '123456', 'رقم الموظّف ما انكتب فوقه');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
