// (INV-F44) قراءة المنتجات فشلت وما في نسخة عالجهاز ⇒ رسالة ومحاولة لحالها، بلا «0 منتج» كاذبة · القاعدة بتقطع الدفعة الكبيرة ⇒ دفعات أصغر والقائمة كاملة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const o = await H.open('logo.jpg', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 0 }), pg = o.pg; let mode = 'down', lim = [];
  await o.ctx.route(/\/rest\/v1\/products\?/, r => { const q = new URL(r.request().url()).searchParams, l = +q.get('limit') || 0; if (r.request().method() !== 'GET' || !/^id\.asc/.test(q.get('order') || '')) return r.fallback(); lim.push(l);
    if (mode === 'down' || (mode === 'heavy' && l > 250)) return void setTimeout(() => r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"code":"57014","message":"canceling statement due to statement timeout"}' }), mode === 'heavy' ? 1000 : 0); r.fallback(); });
  await pg.goto(H.BASE + 'inventory.html', { waitUntil: 'domcontentloaded' }); const seen = await pg.waitForSelector('#inv-nodata', { timeout: 30000 }).then(() => true, () => false);
  const vis = () => pg.evaluate(() => ({ zero: document.getElementById('stat-total-products').getClientRects().length > 0, n: document.getElementById('stat-total-products').textContent.trim(), box: !!document.getElementById('inv-nodata') }));
  let v = await vis(); ok(seen && !v.zero && v.box, 'الخادم ما ردّ وما في نسخة ⇒ رسالة واضحة، و«0 منتج» مخفيّة ' + JSON.stringify(v)); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  mode = 'heavy'; lim = []; ok(await pg.waitForFunction(() => !document.getElementById('inv-nodata') && +document.getElementById('stat-total-products').textContent > 0, null, { timeout: 60000 }).then(() => true, () => false), 'رجع ⇒ القائمة طلعت لحالها بلا كبسة'); v = await vis();
  ok(lim.some(x => x === 1000) && lim.some(x => x === 250) && v.zero, 'والدفعة الكبيرة انقطعت ⇒ كمّل بـ250 ' + JSON.stringify([...new Set(lim)]));
  const all = await pg.evaluate(async () => { const D = Array.from({ length: 900 }, (_, i) => ({ id: i })); let c = 0; const get = async p => { c++; const l = +/limit=(\d+)/.exec(p)[1], f = +/offset=(\d+)/.exec(p)[1]; if (l > 250) { await new Promise(z => setTimeout(z, 3000)); throw new Error('HTTP 500'); } return D.slice(f, f + l); };
    const x = await GMTFetchAll(get, '/rest/v1/t?order=id.asc'); let off = ''; let k = 0; await GMTFetchAll(async () => { k++; throw new TypeError('Failed to fetch'); }, '/rest/v1/t?order=id.asc').catch(e => { off = e.message; }); return { n: x.length, u: new Set(x.map(r => r.id)).size, c, off, k }; });
  ok(all.n === 900 && all.u === 900, 'الدفعات المصغّرة: ولا سطر ناقص أو مكرّر ' + JSON.stringify(all)); ok(all.k === 1 && /Failed to fetch/.test(all.off), 'مقطوع النت تماماً ⇒ بيوقف فوراً متل قبل');
  const f5 = await pg.evaluate(async () => { let k = 0; const t = Date.now(); await GMTFetchAll(async () => { k++; throw new Error('HTTP 500'); }, '/rest/v1/t?order=created_at.desc').catch(() => 0); return { k, ms: Date.now() - t }; }); ok(f5.k === 1 && f5.ms < 500, 'القاعدة واقعة (فشل فوري) ⇒ طلب واحد، بلا محاولات بتطوّل ' + JSON.stringify(f5));
  const E = o.errs.filter(x => !/Failed to load|status of|ERR_|HTTP 500|57014/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2).join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
