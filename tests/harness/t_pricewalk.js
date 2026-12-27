// (INV-F81 · المالك seq 2910) الأسعار تصنيف تصنيف ثم مجموعة مجموعة: كلّ الأسعار بتتعدّل ما عدا الكلفة
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
(async () => {
  await H.seed();
  const [A, B, C, D] = await H.call('/rest/v1/products', [
    { name: 'لوح ليد', barcode: 'PW1', category: 'فحص › إضاءة', group_name: 'بانيل', price: 50, wholesale_price: 0, net_cost: 0, cost_price: 20, haleb: 2 },
    { name: 'فلاش', barcode: 'PW2', category: 'فحص › إضاءة', group_name: 'فلاشات', price: 90, wholesale_price: 80, net_cost: 75, cost_price: 60, haleb: 1 },
    { name: 'مايك خلصان', barcode: 'PW3', category: 'فحص › صوت', group_name: 'مايكات', price: 0, cost_price: 5, haleb: 0 },
    { name: 'مايك موجود', barcode: 'PW4', category: 'فحص › صوت', group_name: 'مايكات', price: 30, wholesale_price: 25, net_cost: 20, cost_price: 10, haleb: 3 }]);
  const one = async id => (await H.call('/rest/v1/products?id=eq.' + id, undefined, 'GET'))[0];
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: +process.env.W || 390, h: 844, mobile: !process.env.W, wait: 6000 });
  try {
    await pg.waitForFunction(() => { try { return allProducts.length > 3 && window.GMTPriceWalk; } catch (_) { return false; } }, null, { timeout: 15000 });
    await pg.evaluate(() => { window.__c = []; window.__y = true; GMTAsk.confirm = async m => { window.__c.push(m); return window.__y; }; GMTAsk.alert = async m => { window.__a = m; }; });
    /* كبسة الزرّ الحقيقي «💲 الأسعار تصنيف تصنيف» (ديسكتوب: بشريط الأدوات · موبايل: بقائمة «المزيد») */
    await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /الأسعار تصنيف تصنيف/.test(x.textContent) && /GMTPriceWalk\.open/.test(x.getAttribute('onclick') || '')) || document.querySelector('[data-pricewalk-btn]'); b.click(); });
    const cat = c => `#gmt-pricewalk [data-cat="${c}"]`, F = (p, f) => `#gmt-pricewalk [data-pw="${p.id}"] [data-f="${f}"]`;
    ok(/ناقص 1/.test(await pg.textContent(cat('فحص › إضاءة'))) && /\(1\)/.test(await pg.textContent(cat('فحص › صوت'))), 'التصنيفات بعددها والناقص، والخلصان مخفي');
    await pg.click(cat('فحص › إضاءة'));
    ok(await pg.evaluate(() => [...document.querySelectorAll('#gmt-pricewalk tr.g')].map(x => x.innerText.trim()).join('|')) === 'بانيل (1)|فلاشات (1)', 'مجموعة مجموعة');
    ok(await pg.locator(`#gmt-pricewalk [data-pw="${A.id}"] input`).count() === 3 && /20\.00\$/.test(await pg.textContent(`#gmt-pricewalk [data-pw="${A.id}"]`)), 'مبيع وجملة وأدنى بيتعدّلوا، والكلفة عرض بس');
    ok(await pg.evaluate(() => { const m = document.querySelector('#gmt-pricewalk .m'); return m.scrollWidth <= m.clientWidth + 1; }), 'بلا تمرير بالعرض');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    await pg.fill(F(A, 'price'), '٥٥'); await pg.fill(F(A, 'wholesale_price'), '45'); await pg.fill(F(A, 'net_cost'), '40'); await pg.click('#gmt-pricewalk [data-save]');
    await pg.waitForFunction(() => /ما غيّرت/.test(document.querySelector('#gmt-pricewalk [data-save]').textContent), null, { timeout: 9000 });
    let a = await one(A.id); ok(Number(a.price) === 55 && Number(a.wholesale_price) === 45 && Number(a.net_cost) === 40 && Number(a.cost_price) === 20, 'انحفظ التلاتة والكلفة ما تغيّرت: ' + [a.price, a.wholesale_price, a.net_cost]);
    ok(((await H.call('/__dump', undefined, 'GET')).gmt_audit || []).filter(x => x.action === 'price_set' && x.entity_id === String(A.id)).length === 3, 'كلّ تغيير بالسجلّ');
    await pg.evaluate(() => { window.__y = false; }); await pg.fill(F(B, 'price'), '50'); await pg.click('#gmt-pricewalk [data-save]'); await pg.waitForFunction(() => window.__c.length, null, { timeout: 5000 });
    ok(Number((await one(B.id)).price) === 90 && await pg.evaluate(() => /أقلّ من الكلفة/.test(window.__c[0])), 'مبيع تحت الكلفة ⇐ بيسأل وما بيحفظ إذا قلت لأ');
    await pg.click('#gmt-pricewalk [data-next]'); ok(await pg.locator(F(B, 'price')).count() === 1, 'في تغيير ما انحفظ ⇐ ما بيطلع بلا سؤال');
    await H.call('/rest/v1/products?id=eq.' + B.id, { price: 95 }, 'PATCH'); await pg.evaluate(() => { window.__y = true; }); await pg.fill(F(B, 'price'), '99'); await pg.click('#gmt-pricewalk [data-save]'); await pg.waitForFunction(() => window.__a, null, { timeout: 8000 });
    ok(Number((await one(B.id)).price) === 95 && await pg.evaluate(() => /جهاز تاني/.test(window.__a)), 'سعر تغيّر من جهاز تاني ⇐ ما منكتب فوقه');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  process.exit(bad);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
