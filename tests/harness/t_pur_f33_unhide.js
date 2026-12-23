// (PUR-F33) منتج انسعّر أوّل مرّة وقائمته «منتجات مخفية» ⇒ بتطلع لقسم إخوته لحالها — والمخبّاية قصداً ما بتنلمس
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const IMG = 'https://general-media-tech.github.io/system__V/img/p/products/x/1.jpg';
  const mk = (name, main, sub, img) => ({ name, price: 0, cat_main: main, cat_sub: sub, image_url: img || null, images: img ? [img] : [] });
  const R = await H.call('/rest/v1/products', [mk('أخ فلاش', 'الإضاءة', 'فلاشات', IMG), mk('أخ ستاند ١', 'الإضاءة', 'ستاندات', IMG), mk('أخ ستاند ٢', 'الإضاءة', 'ستاندات', IMG),
    mk('تريغر', 'الإضاءة', 'فلاشات', IMG), mk('دائرية', 'الإضاءة', 'إضاءة دائرية', IMG), mk('بلا صورة', 'الإضاءة', 'فلاشات'), mk('مخبّى قصداً', 'الإضاءة', 'فلاشات', IMG), mk('بلا قسم', null, null, IMG), mk('بلا إخوة', 'الدرونات', 'درونات', IMG), mk('إله سعر ومخفي', 'الإضاءة', 'فلاشات', IMG)]);
  const h = 'c_hidden_products', L = (i, c, x) => Object.assign({ id: 's' + i, name: R[i].name, price: 0, images: R[i].images, category_id: c, category_ids: [c], inv_id: R[i].id, options: [] }, x || {});
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-23T10:00:00Z', categories: [], products: [L(0, 'c_flash', { price: 20 }), L(1, 'c_stand', { price: 20 }), L(2, 'c_stand', { price: 20 }),
    L(3, h), L(4, h), L(5, h), L(6, h, { keep_hidden: true }), L(7, h), L(8, h), L(9, h, { price: 30 })] }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 4000, init: H.ADMIN_INIT });
  await pg.evaluate(async ids => { for (const id of ids) await fetch(GMT_DB.MAIN.url + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { apikey: GMT_DB.MAIN.key, Authorization: 'Bearer ' + GMT_DB.MAIN.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ price: 45 }) }); }, R.slice(3).map(x => x.id));
  await sleep(4500);
  const d = await H.call('/__dump', undefined, 'GET'), sp = i => d.gmt_store[0].products.find(x => x.id === 's' + i);
  ok(sp(3).category_id === 'c_flash' && sp(3).category_ids.join() === 'c_flash' && +sp(3).price === 45, 'المسعَّر المخفي طلع لقسم إخوته بنفس القسم الفرعي وبسعره ' + JSON.stringify([sp(3).category_ids, sp(3).price]));
  ok(sp(4).category_id === 'c_stand', 'ما إله إخوة بالقسم الفرعي ⇒ الأكتر بالقسم الرئيسي ' + sp(4).category_id);
  ok(sp(5).category_id === h && +sp(5).price === 45, 'بلا صورة ⇒ السعر بيوصل وبيضلّ مخفي');
  ok(sp(6).category_id === h && sp(6).keep_hidden === true, 'المخبّى قصداً (keep_hidden) ما انلمس');
  ok(sp(7).category_id === h && sp(8).category_id === h, 'بلا قسم أو بلا إخوة ⇒ بيضلّ مخفي (ما منحزر)');
  ok(sp(9).category_id === h && +sp(9).price === 45, 'كان مسعَّر ومخفي ⇒ تغيير سعره ما بيطلّعه');
  ok(sp(0).category_id === 'c_flash' && sp(1).category_id === 'c_stand' && +sp(0).price === 20, 'القوائم التانية ما تغيّرت');
  ok((d.gmt_audit || []).filter(x => x.action === 'store_unhide').length >= 1, 'انسجّل بسجلّ العمليات');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS ' + JSON.stringify(real.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
