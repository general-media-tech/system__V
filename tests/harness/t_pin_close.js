// seq 2847 «لما عم سكر التطبيق ما عم يرجع يطلب تحقق»: تسكير وفتح (ولو بنفس الثانية) ⇒ بيقفل · التنقّل والتحديث والنافذة من جوّا التطبيق ⇒ ما بيسأل
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}";
(async () => {
  await H.seed(); const o = await H.open('home.html', { init: ST, w: 390, h: 844, mobile: true, wait: 2500 }); let pg = o.pg;
  await pg.evaluate(() => GMTPinGo()); await pg.waitForSelector('[data-s-a]', { timeout: 15000 }); await pg.fill('[data-s-a]', '4821'); await pg.fill('[data-s-b]', '4821'); await pg.click('[data-s-save]'); await pg.waitForFunction(() => window.GMTPinCore.get(), null, { timeout: 9000 }); await pg.evaluate(() => GMTPinCore.done());
  const lk = p => p.waitForSelector('#gmt-pin-lock', { timeout: 4500 }).then(() => true, () => false), unlock = async p => { await p.waitForSelector('[data-p-n="4"]', { timeout: 9000 }); await p.waitForTimeout(250); for (const d of '4821') await p.click('[data-p-n="' + d + '"]'); await p.waitForTimeout(400); };
  for (const h of ['idle', 'close', 'out']) {
    await pg.evaluate(h => { GMTPinCore.how(h); GMTPinCore.opened(); }, h);
    const p2 = await pg.context().newPage(); await p2.goto(H.BASE + '/home.html'); ok(await lk(p2), h + ': سكّره وفتحه فوراً (جلسة جديدة) ⇒ بيطلب');
    await unlock(p2); await p2.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }); await p2.goto(H.BASE + '/orders.html'); ok(await lk(p2), h + ': الموبايل رجّع نفس الجلسة بعد التسكير ⇒ بيطلب'); await unlock(p2);
    await p2.evaluate(() => { location.href = 'home.html'; }); await p2.waitForTimeout(500); await p2.waitForLoadState('load'); ok(!await lk(p2), h + ': من صفحة لصفحة ⇒ ما بيسأل');
    await p2.reload(); const a = await lk(p2); await p2.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
    const [p3] = await Promise.all([p2.context().waitForEvent('page'), p2.evaluate(() => { localStorage.setItem('gmt_pin_at', String(Date.now())); /* لمسة الإصبع */ const l = document.createElement('a'); l.href = 'orders.html'; l.target = '_blank'; l.rel = 'noopener'; document.body.appendChild(l); l.click(); })]); await p3.waitForLoadState('load'); ok(!a && !await lk(p3), h + ': تحديث الصفحة أو نافذة من جوّا التطبيق ⇒ ما بيسأل'); await p3.close(); await p2.close();
  }
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
