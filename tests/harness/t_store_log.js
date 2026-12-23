// (STO-F04) سجلّ تعديل المتجر: كلّ حفظ ⇒ سطر بـgmt_audit (من ⇐ إلى) · اللوحة · «رجّع» بيرجّع الحقل بس · تعديل أحدث ⇒ تنبيه · والكوبونات بنفس اللوحة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = async () => (await H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET'))[0];
const logs = async () => (await H.call('/rest/v1/gmt_audit?select=*', undefined, 'GET')).filter(x => x.action === 'store_edit');
(async () => {
  await H.seed();
  const mk = i => ({ id: 'p' + i, name: 'منتج ' + i, price: 10 * i, category_id: 'c1', category_ids: ['c1'], images: [H.BASE + 'logo.jpg'], stock: 3 });
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00Z', categories: [{ id: 'c1', name: 'إضاءة', order: 1 }, { id: 'c2', name: 'صوت', order: 2 }], products: [mk(1), mk(2), mk(3)], banners: [{ id: 'b1', title: 'بنر', image: H.BASE + 'logo.jpg' }], offers: [] }]);
  await H.call('/rest/v1/gmt_audit', [{ at: '2026-12-05T08:00:00Z', actor: 'سامر', action: 'create:gmt_coupons', entity: 'gmt_coupons', new_value: '{"code":"TEST9","discount_type":"fixed","discount_value":"9"}' }]);
  const o = await H.open('admin_store.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4500 }), pg = o.pg;
  await pg.evaluate(() => { window.__ask = []; GMTAsk.confirm = async t => { window.__ask.push(t); return true; }; });
  ok(!(await logs()).length, 'فتح الصفحة لحاله ما بيسجّل شي');
  // ① قسم
  await pg.evaluate(async () => { adminData.categories[0].name = 'إضاءة وفلاش'; await updateField('categories', adminData.categories); }); await sleep(500);
  let L = await logs();
  ok(L.length === 1 && L[0].field === 'categories' && /إضاءة$/.test(L[0].old_value) && /إضاءة وفلاش/.test(L[0].new_value) && !!L[0].actor, '① تعديل قسم: ' + L[0].old_value + ' ⇐ ' + L[0].new_value);
  // ② حفظ بلا تغيير
  await pg.evaluate(() => updateField('categories', adminData.categories)); await sleep(300);
  ok((await logs()).length === 1, '② حفظ بلا تغيير ⇒ ولا سطر');
  // ③ منتج: بينكتب تعديلي أنا بس، مو تعديل جهاز تاني اندمج معه
  const s3 = await store(); s3.products[2].name = 'من جهاز تاني'; await H.call('/rest/v1/gmt_store?id=eq.1', { products: s3.products, updated_at: '2026-12-02T10:00:00Z' }, 'PATCH');
  await pg.evaluate(async () => { adminData.products[0].price = 15; await updateField('products', adminData.products); }); await sleep(700);
  L = await logs(); const p = L.find(x => x.field === 'products');
  ok(p && p.entity_id === 'p1' && p.meta.items.length === 1 && p.old_value === 'السعر: 10' && p.new_value === 'السعر: 15', '③ سعر منتج: سطر للي غيّرته أنا بس');
  ok((await store()).products[2].name === 'من جهاز تاني', '③ تعديل الجهاز التاني ضلّ');
  // ④ ترتيب جماعي ⇒ سطر واحد
  await pg.evaluate(async () => { adminData.categories.forEach((c, i) => c.order = 9 - i); await updateField('categories', adminData.categories); }); await sleep(400);
  L = await logs(); ok(L.length === 3 && L.some(x => x.meta.what === 'ترتيب 2 قسم'), '④ إعادة ترتيب ⇒ سطر واحد');
  // ⑤ إضافة وحذف
  await pg.evaluate(async () => { adminData.banners.push({ id: 'b2', title: 'جديد' }); await updateField('banners', adminData.banners); adminData.banners = adminData.banners.filter(b => b.id !== 'b2'); await updateField('banners', adminData.banners); }); await sleep(500);
  L = await logs(); ok(L.some(x => x.meta.what === 'بانر جديد') && L.some(x => x.meta.what === 'حذف بانر'), '⑤ إضافة وحذف بانر');
  // ⑥ فرع ونصوص المتجر
  await pg.evaluate(async () => { adminData.branches = [{ id: 'x1', name: 'فرع أ', province: 'حلب' }]; await updateField('branches', adminData.branches); await loadStoreInfo(); document.getElementById('si-returns').value = 'خلال ٣ أيام'; await saveStoreInfo(); }); await sleep(500);
  L = await logs(); const si = L.find(x => x.field === 'store_info');
  ok(L.some(x => x.meta.what === 'فرع جديد') && si && /نصّ الإرجاع: فاضي/.test(si.old_value) && /خلال ٣ أيام/.test(si.new_value), '⑥ الفرع ونصوص المتجر');
  // ⑦ اللوحة
  await pg.evaluate(() => document.querySelector('[data-store-log]').click()); await pg.waitForSelector('#gmt-logpanel [data-lp-row]', { timeout: 6000 });
  const R = await pg.evaluate(() => ({ t: [...document.querySelectorAll('#gmt-logpanel [data-lp-row]')].map(x => x.innerText.replace(/\s+/g, ' ')), over: document.documentElement.scrollWidth > innerWidth }));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  ok(R.t.length === 8 && R.t.some(x => /كوبون جديد/.test(x) && /TEST9 · 9\$/.test(x)) && !R.t.some(x => /store_edit|gmt_/.test(x)), '⑦ اللوحة: ' + R.t.length + ' سطور بالعربي ومعهن الكوبون');
  ok(!R.over, '⑦ بلا تمرير أفقي ٣٩٠');
  ok(await pg.evaluate(() => [...document.querySelectorAll('#gmt-logpanel [data-lp-row]')].filter(x => /حذف بانر|بانر جديد|كوبون/.test(x.innerText)).every(x => !x.querySelector('[data-lp-act]'))), '⑦ «رجّع» بس لمّا إله معنى');
  // ⑧ رجّع السعر — وبعده تعديل أحدث ⇒ تنبيه
  const s8 = await store(); s8.products[0].price = 18; await H.call('/rest/v1/gmt_store?id=eq.1', { products: s8.products, updated_at: '2026-12-03T10:00:00Z' }, 'PATCH');
  const click = re => pg.evaluate(r => { const x = [...document.querySelectorAll('#gmt-logpanel [data-lp-row]')].find(x => new RegExp(r).test(x.innerText)); x.querySelector('[data-lp-act]').click(); }, re);
  await click('السعر: 10'); await sleep(1800);
  const a8 = await pg.evaluate(() => window.__ask.pop()), n8 = await store();
  ok(/تغيّر بعدها كمان/.test(a8) && /السعر/.test(a8), '⑧ السعر تغيّر بعدها ⇒ السؤال بينبّه');
  ok(n8.products[0].price === 10 && n8.products[0].name === 'منتج 1' && n8.products[2].name === 'من جهاز تاني' && n8.products.length === 3, '⑧ رجع السعر ١٠ وما انلمس شي تاني');
  L = await logs(); ok(L.some(x => x.old_value === 'السعر: 18' && x.new_value === 'السعر: 10'), '⑧ والرجوع نفسه مسجَّل');
  // ⑨ رجّع النصوص
  await pg.waitForSelector('#gmt-logpanel [data-lp-act]', { timeout: 6000 }); await click('نصوص المتجر'); await sleep(1200);
  const v9 = JSON.parse((await H.call('/rest/v1/gmt_settings?key=eq.store_info&select=value', undefined, 'GET'))[0].value);
  ok(v9.returns === '' && await pg.evaluate(() => document.getElementById('si-returns').value === ''), '⑨ نصّ الإرجاع رجع فاضي بالقاعدة والخانة');
  const e1 = o.errs.filter(e => !/favicon|status of|Failed to load/.test(e)); ok(!e1.length, 'لا أخطاء JS ' + e1.slice(0, 2).join(' / '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
