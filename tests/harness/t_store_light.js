// (STO-F96) زائر جديد وبوّابة الاكتمال **شغّالة** (متل الحيّ): النسخة الخفيفة لازم تعرض المنتجات فوراً، والكامل ما بيعيد الرسم. الاختبارات القديمة كانت مطفّية البوّابة فما بيّنت
const H = require('./h.js'), fs = require('fs'), path = require('path'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const cats = [{ id: 'c1', name: 'عدسات', order: 1 }, { id: 'c2', name: 'إضاءة', order: 2 }], UA = '2026-11-01T10:00:00Z', IMG = 'https://x.test/a.jpg';
const good = Array.from({ length: 8 }, (_, i) => ({ id: 's_' + i, name: 'منتج ' + i, price: 10 + i, images: [IMG, IMG + '?2'], category_id: i % 2 ? 'c2' : 'c1', specs: [{ label: 'الوزن', value: (100 + i) + ' غ' }], description: 'وصفٌ كامل للمنتج رقم ' + i }));
const odd = [{ id: 'x1', name: 'ناقص مواصفات', price: 5, images: [IMG], category_id: 'c1' }, { id: 'x2', name: 'ناقص صورة', price: 5, images: [], category_id: 'c1', specs: [{ label: 'أ', value: 'ب' }] }, { id: 'x3', name: 'وصف قصير', price: 5, images: [IMG], category_id: 'c1', description: 'قصير' }, { id: 'x4', name: 'مواصفات فاضية', price: 5, images: [IMG], category_id: 'c1', specs: [{ label: 'أ', value: ' ' }] }, { id: 'x5', name: 'بوصف بس', price: 5, image_url: IMG, category_id: 'c1', description: 'وصف طويل كفاية ليمرّ من البوّابة' }];
const rec = { id: 1, updated_at: UA, categories: cats, banners: [], offers: [], branches: [], products: good.concat(odd) };
const src = fs.readFileSync(path.join(__dirname, '../../gmt-store-sync.js'), 'utf8'), grab = f => { const i = src.indexOf('  function ' + f + '('), j = src.indexOf('\n  }', i); return src.slice(i, j + 4); };
const light = eval('(function(){' + grab('homeOk') + grab('homeBuild') + 'return homeBuild})()')(rec);
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [rec]);
  const o = await H.open('logo.jpg', { w: 390, h: 844, mobile: true, wait: 0, gate: true, init: "try{localStorage.removeItem('gmt_session')}catch(e){}" }), pg = o.pg;
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(light) })); await o.ctx.route(/\/rest\/v1\/gmt_store\?/, async r => { await new Promise(z => setTimeout(z, 5000)); return r.fallback(); });
  await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); const names = () => pg.evaluate(() => store.products.map(p => p.id).join());
  await pg.waitForFunction(() => store.__light === true && document.querySelectorAll('.pc .quick-cart-btn').length >= 8, null, { timeout: 4500 }).then(() => ok(true, 'المنتجات مرسومة من الخفيفة قبل ما ينزل الكامل'), () => ok(false, 'المنتجات مرسومة من الخفيفة قبل ما ينزل الكامل'));
  const a = await names(); await pg.evaluate(() => { window.__rp = 0; const f = renderProducts; renderProducts = function () { window.__rp++; return f.apply(this, arguments); }; });
  await pg.waitForFunction(() => store.__light === false, null, { timeout: 15000 }); await pg.waitForTimeout(600); const b = await names();
  ok(a === b && /s_7/.test(b) && /x5/.test(b) && !/x[1-4]/.test(b), 'نفس اللي بيعرضه الكامل بالضبط، والناقص مخفي: ' + b); ok(await pg.evaluate(() => window.__rp === 0 && window.__gmtFullRerender === false), 'الكامل وصل بلا رسم تاني');
  await pg.waitForFunction(() => !!localStorage.getItem('gmt_store_last_good_v1'), null, { timeout: 14000 }); ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_store_last_good_v1')).rec.products.length === 13), 'النسخة الكاملة انحفظت للزيارة الجاية');
  /* زيارة تانية: سعر واسم تغيّروا ⇒ بطاقات هالمنتجات بس */
  await H.call('/rest/v1/gmt_store?id=eq.1', { updated_at: '2026-11-02T10:00:00Z', products: rec.products.map(p => p.id === 's_1' ? { ...p, price: 77 } : p.id === 's_2' ? { ...p, name: 'منتج معدّل' } : p) }, 'PATCH');
  await pg.addInitScript(() => { window.__rp = 0; document.addEventListener('DOMContentLoaded', () => { const f = renderProducts; renderProducts = function () { window.__rp++; return f.apply(this, arguments); }; }, true); });
  await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => /منتج معدّل/.test(document.body.innerText) && (store.products.find(p => p.id === 's_1') || {}).price === 77, null, { timeout: 20000 });
  const t = await pg.evaluate(() => ({ rp: window.__rp, card: [...document.querySelectorAll('.pc')].filter(c => c.querySelector('[data-prod-id="s_1"]')).map(c => c.innerText).join(' ') })); ok(t.rp <= 1 && /7[67]/.test(t.card), 'زيارة تانية: الاسم والسعر الجداد ظهروا بلا رسم كلّ شي ' + JSON.stringify({ rp: t.rp }));
  const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
