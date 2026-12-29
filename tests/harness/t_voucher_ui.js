/* ADMIN-Y12 — نافذة «قسائم الشراء» بالمتصفّح (القاعدة مزيّفة) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ✔ ' : '  ✘ FAIL ') + m); };
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const calls = [], V = { code: 'V-K7M2QP', name: 'زبون تجريبي', phone: '0933000000', base: 500, bonus_pct: 5, amount: 525, balance: 525, at: '2026-12-29', return_ref: 'x', by: 'موظّف' };
  await pg.route('http://t.local/**', r => {
    const u = new URL(r.request().url()), p = u.pathname;
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html dir="rtl"><meta charset="utf-8"><body></body></html>' });
    if (p.startsWith('/rest/v1/')) { const fn = p.split('/').pop(); calls.push([fn, r.request().postData()]);
      const d = fn === 'gmt_voucher_list' ? { ok: true, open_total: 525, list: [V] } : fn === 'gmt_settings' ? [{ value: '5' }] : { ok: true, voucher: V, list: [V] };
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify(d) }); }
    const f = path.join(root, p); return fs.existsSync(f) ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await pg.goto('http://t.local/');
  await pg.evaluate(() => { window.GMT_DB = { MAIN: { url: 'http://t.local', key: 'k' } }; });
  for (const f of ['gmt-ask.js', 'gmt-modal.js', 'gmt-voucher.js']) await pg.addScriptTag({ url: 'http://t.local/' + f });
  await pg.evaluate(() => GMTVoucher.open()); await pg.waitForSelector('#gmt-vouchers');
  const t = await pg.textContent('#gmt-vouchers');
  ok(/V-K7M2QP/.test(t) && /525\.00\$/.test(t) && /5%/.test(t), 'القائمة: الرمز والرصيد ونسبة الزيادة');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await pg.click('[data-vnew]'); await pg.waitForTimeout(300);
  ok((await pg.locator('input').count()) >= 5, '＋ قسيمة: خانات الاسم والهاتف والمبلغ والنسبة والسبب');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  const picked = await pg.evaluate(async () => { const p = GMTVoucher.pick(100); await new Promise(r => setTimeout(r, 300)); document.activeElement.value = 'V-K7M2QP'; document.activeElement.dispatchEvent(new Event('input', { bubbles: true }));
    [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'دوّر').click(); return await p; });
  ok(picked && picked.amount === 100 && picked.balance === 525, 'الدفع: بياخد المطلوب بس والباقي بيضلّ');
  ok(!errs.length, 'بلا أخطاء' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(bad ? `FAILED ${bad}/${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})();
