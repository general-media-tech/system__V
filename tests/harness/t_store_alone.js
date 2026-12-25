// (seq 2784 «المتجر لازم يكون مستقل تماماً») القاعدتين واقفين وزائر جديد: المتجر بيعرض منتجاته من نسخة الموقع
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('logo.jpg', { w: 390, h: 844, mobile: true, wait: 0, gate: true, init: "try{localStorage.removeItem('gmt_session')}catch(e){}" }); let down = 0;
  await o.ctx.route(/supabase\.co|\/rest\/v1\/|\/storage\/v1\/|\/functions\/v1\//, r => { down++; r.abort(); });
  await o.pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' });
  await o.pg.waitForFunction(() => store.products.length > 100 && document.querySelectorAll('.pc').length >= 8, null, { timeout: 40000 }).catch(() => {});
  const r = await o.pg.evaluate(() => ({ p: store.products.length, c: document.querySelectorAll('.pc').length, price: /\$\s*\d|\d\s*\$/.test(document.body.innerText) }));
  ok(down > 0 && r.p > 100 && r.c >= 8 && r.price, 'منتجات وأسعار بلا أيّ قاعدة: ' + JSON.stringify(r) + ' · طلبات انقطعت ' + down);
  const id = await o.pg.evaluate(() => { const p = store.products.find(x => x._ok && x.price > 0 && !(x.options || []).length); _quickAddToCart(p, document.createElement('button')); return store.cart.length; }).catch(e => String(e).slice(0, 90)); ok(id === 1, 'السلّة شغّالة: ' + id);
  await o.browser.close(); console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(2); });
