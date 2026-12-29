/* ADMIN-Y13 — بطاقة القسيمة · شارة الأوردر · خيار المتجر (بلا قاعدة) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ✔ ' : '  ✘ FAIL ') + m); };
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('http://t.local/**', r => { const p = new URL(r.request().url()).pathname;
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html dir="rtl"><meta charset="utf-8"><body></body></html>' });
    if (p.endsWith('gmt_voucher_find')) { const q = JSON.parse(r.request().postData() || '{}').p_q; return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, list: q === '0933000000' ? [{ balance: 500 }, { balance: 25 }] : [] }) }); }
    const f = path.join(root, p); return fs.existsSync(f) ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  await pg.goto('http://t.local/');
  await pg.evaluate(() => { window.GMT_DB = { MAIN: { url: 'http://t.local', key: 'k' } }; });
  for (const f of ['gmt-ask.js', 'gmt-modal.js', 'gmt-voucher.js']) await pg.addScriptTag({ url: 'http://t.local/' + f });
  await pg.evaluate(() => GMTVoucher.show({ code: 'V-K7M2QP', name: 'أحمد المحمد', phone: '0933000000', amount: 525, balance: 525 }));
  await pg.waitForSelector('#gmt-voucher-card img');
  ok(await pg.evaluate(() => { const i = document.querySelector('#gmt-voucher-card img'); return i.src.startsWith('data:image/png') && i.naturalWidth === 1080; }), 'بطاقة القسيمة صورة ١٠٨٠ بكسل');
  if (process.env.SHOT) fs.writeFileSync(process.env.SHOT, Buffer.from((await pg.getAttribute('#gmt-voucher-card img', 'src')).split(',')[1], 'base64'));
  const chips = await pg.evaluate(async () => {
    const d = document.createElement('div'); d.id = 'x'; document.body.appendChild(d);
    const mk = (phone, notes) => GMTVoucher.orderChip({ phone, notes });
    d.innerHTML = mk('0933000000', 'ملاحظة\n🎫 طلب استعمال رصيد القسيمة — يراجعه الموظّف') + mk('0944000000', '🎫 طلب استعمال رصيد القسيمة') + mk('0933000000', 'عادي');
    await new Promise(r => setTimeout(r, 900)); return [...d.querySelectorAll('span')].map(s => s.textContent); });
  ok(chips.length === 2, 'الشارة بس للطلب اللي طلب رصيده');
  ok(/525\.00\$/.test(chips[0]), 'وبتعرض رصيد رقمه (مجموع قسائمه)');
  ok(/ما إله رصيد/.test(chips[1]), 'واللي ما إله رصيد بينقال');
  const st = fs.readFileSync(path.join(root, 'store.html'), 'utf8'), m = st.match(/\(orderData\.useVoucher \? '\\n([^']*)' : ''\)/);
  ok(/id="store-use-voucher"/.test(st) && m && await pg.evaluate(t => GMTVoucher.ASK.test(t), m[1]), 'المتجر بيكتب نفس العلامة اللي بتقراها الأوردرات');
  ok(!errs.length, 'بلا أخطاء' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(bad ? `FAILED ${bad}/${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})();
