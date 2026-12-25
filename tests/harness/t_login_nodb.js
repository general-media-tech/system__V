// HOME-F08 (seq 2723 · صورة المالك): «شو الجديد» مفتوحة من إشعار ⇐ «دخول الإدارة» كان يقول «إعدادات القاعدة غير متاحة». كلّ صفحة بلا gmt-core/gmt-config لازم يقدر ينفات منها
const H = require('./h.js'), fs = require('fs'), path = require('path'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const R = path.join(__dirname, '..', '..');
  const pages = fs.readdirSync(R).filter(f => /\.html$/.test(f)).filter(f => { const s = fs.readFileSync(path.join(R, f), 'utf8'); return /src="gmt-account\.js/.test(s) && !/src="gmt-(config|core)\.js/.test(s); });
  ok(pages.includes('شو_الجديد.html'), 'صفحات بلا ملفّ اتصال: ' + pages.length);
  for (const page of pages) {
    const o = await H.open(page, { init: '', w: 412, h: 900, mobile: true, wait: 900 }), pg = o.pg; let asked = null;
    await pg.route('**/functions/v1/gmt-admin', r => { asked = r.request().postData(); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, valid: true, name: 'مدير تجربة', token: 't', sess: 's' }) }); });
    const locked = await pg.evaluate(() => document.documentElement.classList.contains('gmt-locked'));
    if (!locked) { ok(true, page + ': مفتوحة بلا قفل'); await o.browser.close(); continue; }
    await pg.click('[data-lk="admin"]'); await pg.waitForSelector('.gmtask-ov input[type=password]', { timeout: 8000 });
    const f = await pg.$$('.gmtask-ov input'); await f[0].fill('مدير تجربة'); await f[1].fill('0000'); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => !document.documentElement.classList.contains('gmt-locked'), null, { timeout: 6000 }).catch(() => {});
    const t = await pg.evaluate(() => ({ lock: document.documentElement.classList.contains('gmt-locked'), ov: (document.querySelector('.gmtask-ov') || {}).textContent || '' }));
    ok(!!asked && !t.lock && !/غير متاحة/.test(t.ov), page + ': الدخول وصل للخادم والصفحة انفتحت ' + t.ov.slice(0, 90));
    if (page === 'شو_الجديد.html') { await pg.reload(); await pg.waitForTimeout(900); ok(await pg.evaluate(() => !document.documentElement.classList.contains('gmt-locked')), page + ': تحديث الصفحة ما بيطلب الدخول من جديد'); }
    await o.browser.close();
  }
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(2); });
