// (المالك seq 3112) صفحة المتجر «كلّ ما يتوافق مع جهازك»: البحث باسم الجهاز · الترتيب · رابط المشاركة · الرجوع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const VISITOR = `try{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_store_onboard','1'); }catch(e){}`;
const C = (id, name, parent) => Object.assign({ id, name, order: 1 }, parent ? { parent_id: parent } : {});
const cats = [C('d', 'الدرونات'), C('d1', 'درونات', 'd'), C('d2', 'ملحقات الدرون', 'd'), C('b', 'إكسسوارات الكاميرا'), C('b2', 'ذواكر', 'b')];
const Pr = (id, name, price, cat, compat, x) => Object.assign({ id, name, price, category_id: cat, category_ids: [cat], images: [], stock: 7, compat: compat || '' }, x || {});
const prods = [
  Pr('drone', 'DJI Avata 2 — Fly More Combo', 900, 'd1', '', { specs: [{ label: 'التخزين', value: 'microSD' }] }),
  Pr('case', 'حقيبة صلبة DJI Avata 2', 77, 'd2', 'DJI Avata 2'), Pr('pad', 'منصة هبوط درون 50*50', 30, 'd2', 'طائرات الدرون الصغيرة'),
  Pr('rc', 'Dji rc motion 3 موشن', 110, 'd2', 'DJI Avata 2'), Pr('sd', 'بطاقة ذاكرة MicroSD 128GB', 20, 'b2'),
  Pr('leg', 'أرجل هبوط مرتفعة DJI Avata 2', 18, 'd2', 'DJI Avata 2'), Pr('prop', 'مراوح DJI Avata 2 (طقم)', 31, 'd2', 'DJI Avata 2'),
  Pr('gmb', 'غطا درون Avata 2 لحماية الجيمبال', 10, 'd2', 'DJI Avata 2'), Pr('bat', 'DJI Avata 2 Battery بطارية', 100, 'd2', 'DJI Avata 2'),
  Pr('other', 'مراوح DJI Mini 4 Pro (طقم)', 29, 'd2', 'DJI Mini 4 Pro')];
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-13T10:00:00Z', categories: cats, banners: [], offers: [], branches: [], settings: {}, products: prods }]);
  const o = await H.open('logo.jpg', { init: VISITOR, w: 390, h: 844, mobile: true, wait: 0 }); const pg = o.pg;
  await o.ctx.route(/\/storage\/v1\/object\/public\/products-images\/store\/home\.json/, r => r.fulfill({ status: 404, body: '' }));
  await pg.goto(H.BASE + 'store.html#fit=avata2', { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('#gmt-fit [data-fit-g]', { timeout: 20000 });
  const order = () => pg.$$eval('#gmt-fit [data-fit-g] [data-fit-p]', L => L.map(x => x.getAttribute('data-fit-p')).join());
  ok(await order() === 'bat,prop,leg,gmb,sd,rc,case,pad', 'الرابط المباشر يفتح الصفحة بترتيب المالك: ' + await order());
  ok(!/متوفّر \d|كمية|المخزون/.test(await pg.locator('#gmt-fit').innerText()), 'بلا كمّيات');
  await pg.click('#gmt-fit [data-fit-change]'); await pg.fill('#gmt-fit .fit-in', 'افاتا 2');
  ok(await pg.$eval('#gmt-fit [data-fit-d]', x => x.getAttribute('data-fit-d')) === 'avata2', 'البحث بالعربي «افاتا 2» يجد الطائرة أوّلاً');
  await pg.fill('#gmt-fit .fit-in', 'zzz'); ok(await pg.locator('#gmt-fit .fit-empty').count() === 1, 'اسم غير معروف ⇒ رسالة واضحة');
  await pg.fill('#gmt-fit .fit-in', ''); await pg.click('#gmt-fit [data-fit-d="avata2"]');
  ok(await pg.evaluate(() => location.hash) === '#fit=avata2', 'الرابط يتحدّث مع اختيار الجهاز');
  await pg.click('#gmt-fit [data-fit-p="bat"]'); await pg.waitForSelector('#product-modal.active', { timeout: 9000 }); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => { const r = document.getElementById('product-modal').getBoundingClientRect(), e = document.elementFromPoint(r.width / 2, r.height / 2); return !!e.closest('#product-modal'); }), 'المنتج يفتح فوق الصفحة');
  await pg.goBack(); await pg.waitForFunction(() => !document.getElementById('product-modal').classList.contains('active'), null, { timeout: 9000 });
  ok(await pg.locator('#gmt-fit [data-fit-g]').count() > 0 && await pg.evaluate(() => location.hash) === '#fit=avata2', 'الرجوع من المنتج يعيدك إلى الصفحة');
  await pg.click('#gmt-fit [data-fit-x]'); await pg.waitForTimeout(300);
  ok(await pg.locator('#gmt-fit').count() === 0 && !/#fit/.test(await pg.evaluate(() => location.hash)), '✕ تغلق الصفحة وتنظّف الرابط');
  await pg.evaluate(() => openFit('')); await pg.waitForSelector('#gmt-fit [data-fit-d]', { timeout: 9000 }); await pg.goBack(); await pg.waitForTimeout(500);
  ok(await pg.locator('#gmt-fit').count() === 0, 'زرّ الرجوع يغلق الصفحة');
  ok(await pg.evaluate(() => _rnLink(_rnAll().find(x => x.id === 'drone')).endsWith('?direct=1#fit=avata2')), 'مشاركة شبكة الطائرة ترسل رابط صفحتها');
  await pg.evaluate(() => openFit('')); await pg.waitForSelector('#gmt-fit .fit-in', { timeout: 9000 }); await pg.fill('#gmt-fit .fit-in', 'منصة هبوط'); await pg.click('#gmt-fit [data-fit-d="p:pad"]');
  ok(await pg.locator('#gmt-fit [data-fit-r] [data-fit-p="drone"]').count() === 1 && await pg.evaluate(() => location.hash) === '#fit=p%3Apad', 'أيّ منتج إله صفحة: المنصّة ⇒ تُستخدم مع الطائرة');
  await pg.click('#gmt-fit [data-fit-x]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => _rnAll().every(p => { const R = GMTRelNet.relateStore(p, _rnAll()); return Array.isArray(R.near); })), 'كلّ منتج إله شبكة');
  await pg.evaluate(() => { location.hash = '#drone'; }); await pg.waitForSelector('#gmt-fit [data-fit-k="drone"] [data-fit-d="avata2"]', { timeout: 9000 });
  ok(true, 'الرابط القديم #drone يفتح على الطائرات');
  await pg.click('#gmt-fit [data-fit-d="avata2"]'); await pg.click('#gmt-fit [data-fit-f="مراوح"]');
  ok(await order() === 'prop' && await pg.locator('#gmt-fit .fit-tip').getAttribute('href') === 'guide/drone-accessories.html', 'فلتر النوع للطائرة، ورابط نصائح الملحقات');
  await pg.click('#gmt-fit [data-fit-change]'); ok(/أجهزتك/.test(await pg.locator('#gmt-fit .fit-body h3').first().innerText()), 'الطائرة المختارة تظهر فوق ضمن «أجهزتك»'); await pg.click('#gmt-fit [data-fit-x]');
  await pg.evaluate(() => { openSearchBar(); }); await pg.waitForTimeout(600); ok(await pg.evaluate(() => { document.activeElement.blur(); openSearchBar(); const a = document.activeElement.id; closeSearch(); return a; }) === 'search-input', 'كبسة البحث والشريط مفتوح ⇒ المؤشّر فوراً');
  await pg.evaluate(() => openSidebar()); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => { const t = document.getElementById('app-sidebar').innerText; return (t.match(/كاميرتك|طائرتك|جهازك|الدرون/g) || []).length === 2 && /اختر كاميرتك أو طائرتك/.test(t); }), 'بالقائمة مدخل واحد للكاميرا والطائرة'); await pg.evaluate(() => closeSidebar());
  const js = o.errs.filter(e => !/Failed to load resource/.test(e)); ok(!js.length, 'بلا أخطاء جافا ' + js.join(' | '));
  await o.browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
