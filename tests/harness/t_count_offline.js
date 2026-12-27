// INV-F78 «ابني الجرد بلا إنترنت»: العدّ بيمشي والنت مقطوع تماماً وبينحفظ عالجهاز · المقارنة برصيد اللحظة والإرسال بدّهم نت
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'فلتر الجرد', barcode: '67921594034760', category: 'فلاتر', price: 10, daraa: 5 }]);
  const o = await H.open('home.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000, sw: true }), pg = o.pg;
  await pg.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; }); await pg.waitForTimeout(6000); await pg.reload(); await pg.waitForTimeout(5000);
  const openBlind = async () => { await pg.evaluate(async () => { if (!window.GMTBlind) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'gmt-blind.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); await GMTBlind.open(); }); await pg.waitForTimeout(1500);
    const pick = await pg.$('.gmtask-ov'); if (pick) { await pg.click('.gmtask-ov button >> nth=0').catch(() => {}); await pg.waitForTimeout(1500); } };
  const q = () => pg.evaluate(() => { try { return Object.values(GMTBlind._state().S.items).reduce((s, x) => s + x.q, 0); } catch (e) { return -1; } });
  await openBlind(); await pg.evaluate(() => GMTBlind.scan('67921594034760')); await pg.waitForTimeout(500);
  ok(await q() === 1, 'أونلاين: مسحة أولى = ' + await q());
  let down = false; await o.ctx.route(/\/(rest|functions|storage)\/v1\//, r => down ? r.abort('internetdisconnected') : r.fallback()); down = true; await o.ctx.setOffline(true);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000);
  await openBlind(); ok(await q() === 1, 'بلا إنترنت، بعد تسكير الصفحة وفتحها: الجرد رجع = ' + await q());
  await pg.evaluate(() => GMTBlind.scan('67921594034760')); await pg.waitForTimeout(500); ok(await q() === 2, 'بلا إنترنت: العدّ بيمشي = ' + await q());
  await pg.evaluate(() => GMTBlind.cmd('DONE')); await pg.waitForTimeout(2500);
  const asked = await pg.$('.gmtask-ov'); if (asked) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); await pg.waitForTimeout(2500); }
  ok(await q() === 2 && await pg.evaluate(() => GMTBlind._state().step === 'scan'), 'بلا إنترنت: «خلصت» ما بتضيّع شي وبيضلّ بشاشة المسح');
  down = false; await o.ctx.setOffline(false); await pg.waitForTimeout(1500);
  await openBlind(); await pg.evaluate(() => GMTBlind.cmd('DONE')); await pg.waitForTimeout(2500);
  const a2 = await pg.$('.gmtask-ov'); if (a2) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); await pg.waitForTimeout(3000); }
  ok(await pg.evaluate(() => GMTBlind._state().step) === 'check' && await q() === 2, 'رجع النت: «خلصت» بتقارن وبيكمّل (' + await pg.evaluate(() => GMTBlind._state().step) + ')');
  await o.browser.close();
  /* الجرد السريع (مستودع.html): الفروع والمنتجات من الجهاز بلا نت */
  const m = await H.open('مستودع.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 4000 }), qg = m.pg;
  const mount = async id => { await qg.evaluate(async id => { if (!window.GMTQuickCount) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'gmt-quickcount.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); const d = document.createElement('div'); d.id = id; document.body.appendChild(d); window['__q' + id] = GMTQuickCount.mount(d, {}); }, id); await qg.waitForTimeout(3500); return qg.evaluate(id => ({ n: window['__q' + id].state.products.length, b: window['__q' + id].state.branches.length, t: document.getElementById(id).textContent }), id); };
  const w1 = await mount('qa'); let off = false; await m.ctx.route(/\/(rest|functions|storage)\/v1\//, r => off ? r.abort('internetdisconnected') : r.fallback()); off = true; await m.ctx.setOffline(true);
  const w2 = await mount('qb');
  ok(w1.n >= 1 && w2.n === w1.n && w2.b === w1.b && /من الجهاز/.test(w2.t), `الجرد السريع بلا إنترنت: ${w2.n} منتج و${w2.b} فرع من الجهاز`);
  await m.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
