// (STO-F111) ذاكرة الجهاز بالمتجر: نسخة وحدة من الكتالوج · ذاكرة مليانة ⇒ السلّة بتنحفظ · إعادة الفتح خلال ٥ دقايق ما بتنزّل الكتالوج إلا إذا تغيّر
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const cats = [{ id: 'c1', name: 'عدسات', order: 1 }], P = Array.from({ length: 8 }, (_, i) => ({ id: 's_' + i, name: 'منتج ' + i, price: 10 + i, images: [], category_id: 'c1', description: 'وصف ' + 'ن'.repeat(3000) }));
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-01T10:00:00Z', categories: cats, banners: [], offers: [], branches: [], products: P }]);
  const o = await H.open('logo.jpg', { w: 390, h: 844, mobile: true, wait: 0 }), pg = o.pg; let fulls = 0; o.ctx.on('request', r => { if (/\/rest\/v1\/gmt_store\?select=\*/.test(r.url())) fulls++; });
  const go = async () => { fulls = 0; await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => { try { return store.products.length >= 8 && !store.__light; } catch (_) { return false; } }, null, { timeout: 15000 }); await pg.waitForTimeout(6500); };
  await go(); let a = await pg.evaluate(() => ({ m: localStorage.sbc_store.length, g: localStorage.gmt_store_last_good_v1.length }));
  ok(fulls === 1 && a.m < 200 && a.g > 20000, 'أوّل زيارة: الكتالوج محفوظ مرّة وحدة ' + JSON.stringify(a));
  await go(); ok(fulls === 0, 'إعادة الفتح والمتجر ما تغيّر ⇒ بلا تنزيل الكتالوج (' + fulls + ')'); ok(await pg.evaluate(() => store.products.length === 8 && /وصف/.test(store.products[0].description)), 'والمنتجات كاملة بوصفها');
  await H.call('/rest/v1/gmt_store?id=eq.1', { updated_at: '2026-11-01T12:00:00Z', products: P.concat([{ id: 's_new', name: 'منتج جديد', price: 99, images: [], category_id: 'c1' }]) }, 'PATCH');
  await go(); ok(fulls === 1 && await pg.evaluate(() => store.products.length === 9), 'تغيّر المتجر ⇒ بيتنزّل مرّة وبيطلع الجديد (' + fulls + ')');
  // نسخة قديمة كاملة محفوظة من قبل التحديث
  await pg.evaluate(() => { const L = JSON.parse(localStorage.gmt_store_last_good_v1); localStorage.setItem('sbc_store', JSON.stringify({ ts: Date.now(), d: L.rec })); }); await go(); ok(await pg.evaluate(() => store.products.length === 9), 'النسخة المحفوظة بالشكل القديم بتنقرا');
  const F = await pg.evaluate(() => { let s = 'x'.repeat(200000), i = 0; for (; s.length > 0;) { try { localStorage.setItem('fill' + i++, s); } catch (_) { s = s.slice(0, Math.floor(s.length / 2)); } } let full = false; try { localStorage.setItem('zz', 'y'.repeat(50)); } catch (_) { full = true; } let err = ''; try { store.cart.push(Object.assign({}, store.products[0], { _cartId: 's_0', qty: 2 })); updateCartBadge(); } catch (e) { err = e.message; } return { full, err, cart: JSON.parse(localStorage.gmt_cart || '[]').length, badge: document.querySelector('[data-element="cart-badge"]').textContent }; });
  ok(F.full && !F.err && F.cart === 1 && F.badge === '2', 'ذاكرة مليانة ⇒ السلّة انحفظت والعدّاد تحدّث ' + JSON.stringify(F));
  const E = o.errs.filter(e => !/status of (400|401|404|406)|Failed to load|favicon/.test(e)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
