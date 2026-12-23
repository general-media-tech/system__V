// (CAT-F01) سعر القطعة بالباقة = سعرها اليوم (المحفوظ 0 أو قديم) بلا ما يتغيّر سعر الباقة · تنبيه بند مربوط بمنتج تاني
// (CAT-D03) عرض مؤقّت: سعر قبل العرض + 72 ساعة + المخزون + بيخلص لحاله والمتجر مفتوح — من صفحة العروض والتسعير
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => e.filter(x => !/Failed to load resource|status of|ERR_/.test(x));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', [
    { name: 'Canon EOS RP', barcode: 'PL1', price: 600, cost_price: 500, daraa: 2, haleb: 1, image_url: 'img/logo.png' },
    { name: 'Canon RF 24-105', barcode: 'PL2', price: 299, cost_price: 200, daraa: 1, image_url: 'img/logo.png' },
    { name: 'Softbox 90', barcode: 'PL3', price: 40, daraa: 0 }]);
  const st = { categories: [{ id: 'c_bundles', name: 'باقات وعروض', order: 0 }], banners: [], offers: [], branches: [], products: [] };
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  const T = { store: true, pos: true, mode: 'price', cats: ['c_bundles'], rank: 7 };
  const [O1, O2, O3] = await H.call('/rest/v1/gmt_offers', [
    { name: 'أسعار صفر', offer_type: 'bundle', offer_price: 800, original_price: 0, is_active: true, targets: T, image_url: 'img/logo.png', images: ['img/logo.png', 'x/grid_1.jpg'], products: JSON.stringify([{ id: A.id, name: 'Canon EOS RP', qty: 1, price: 0 }, { id: B.id, name: 'RF 24-105', qty: 1 }]) },
    { name: 'خصم نسبة قديم', offer_type: 'bundle', offer_price: 720, original_price: 800, is_active: true, targets: Object.assign({}, T, { mode: 'percent', value: 10 }), image_url: 'img/logo.png', images: ['x/grid_2.jpg'], products: [{ id: A.id, name: 'Canon EOS RP', qty: 1, price: 501 }, { id: B.id, name: 'RF 24-105', qty: 1, price: 299 }] },
    { name: 'بند غلط', offer_type: 'bundle', offer_price: 100, original_price: 100, is_active: true, targets: T, image_url: 'img/logo.png', images: ['x/grid_3.jpg'], products: JSON.stringify([{ id: C.id, name: 'Godox V1 فلاش', qty: 1, price: 40 }]) }]);
  for (const [w, h, mob] of [[1366, 860, false], [390, 844, true]]) {
    const { browser, pg, errs } = await H.open(encodeURI('العروض_والتسعير.html'), { init: H.ADMIN_INIT, w, h, mobile: mob, wait: 2500 });
    if (await pg.isVisible('#open')) { await pg.click('#open'); } await pg.waitForSelector('#l-off .li', { timeout: 8000 });
    const t = await pg.evaluate(() => [...document.querySelectorAll('#l-off .li')].map(x => x.innerText.replace(/\s+/g, ' ')));
    const f = n => t.find(x => x.includes(n)) || '';
    ok(/\$899\.00 \$800\.00/.test(f('أسعار صفر')) && /بيكفّي 1 مرّة/.test(f('أسعار صفر')), w + ': الأسعار صفر ⇐ «قبل العرض» مجموع أسعار اليوم 899 والمخزون بيكفّي 1: ' + f('أسعار صفر'));
    ok(/خلصانة من المخزون/.test(f('بند غلط')), w + ': قطعة بلا مخزون ⇐ تنبيه');
    await pg.click('[data-ed="' + O2.id + '"]'); await pg.waitForSelector('#gmt-pkg .it'); await pg.waitForTimeout(900);
    const e2 = await pg.evaluate(() => ({ p: document.querySelector('#gmt-pkg [data-s2]').textContent, s: document.querySelector('#gmt-pkg [data-s1]').textContent, l: document.querySelector('#gmt-pkg [data-live]').textContent, m: document.querySelector('#gmt-pkg [data-m].on').getAttribute('data-m'), sw: document.querySelector('#gmt-pkg .bx').scrollWidth <= document.querySelector('#gmt-pkg .bx').clientWidth + 1 }));
    ok(e2.p === '$720.00' && e2.s === '$899.00' && e2.m === 'price' && /سعر الباقة ما تغيّر/.test(e2.l) && e2.sw, w + ': سعر القطعة القديم تحدّث (899) وسعر الباقة ضلّ 720: ' + JSON.stringify(e2));
    await pg.click('#gmt-pkg [data-close]');
    ok(!real(errs).length, w + ': لا أخطاء JS ' + real(errs).slice(0, 2).join(' / ')); if (mob) { await browser.close(); continue; }
    /* بند مربوط بمنتج تاني */
    await pg.click('[data-ed="' + O3.id + '"]'); await pg.waitForSelector('#gmt-pkg [data-odd]', { timeout: 6000 }).catch(() => {});
    ok(/مربوط بمنتج تاني: «Softbox 90»/.test(await pg.evaluate(() => (document.querySelector('#gmt-pkg [data-odd]') || {}).innerText || '')), 'بند «Godox V1 فلاش» مربوط بـSoftbox ⇐ معلّم');
    await pg.click('#gmt-pkg [data-save]'); await pg.waitForTimeout(700);
    ok(/اكبس حفظ مرّة تانية/.test(await pg.textContent('#gmt-pkg [data-err]')) && JSON.parse((await dump()).gmt_offers.find(o => o.id === O3.id).products)[0].name === 'Godox V1 فلاش', 'الحفظ بيوقف مرّة ويقول شو الغلط');
    await pg.click('#gmt-pkg [data-fixn]'); ok(!(await pg.$('#gmt-pkg [data-odd]')), '«صلّح الاسم» ⇐ اسم المنتج الحقيقي'); await pg.click('#gmt-pkg [data-save]'); await pg.waitForTimeout(1200);
    const r3 = (await dump()).gmt_offers.find(o => o.id === O3.id);
    ok(JSON.parse(r3.products)[0].name === 'Softbox 90' && r3.targets.rank === 7 && Number(r3.offer_price) === 100, 'انحفظ بالاسم الصحيح وسعر الباقة وترتيبها ما تغيّروا');
    /* عرض مؤقّت جديد: 799 بدل 899 لـ72 ساعة */
    await pg.click('#new-off'); await pg.waitForSelector('#gmt-pkg [data-name]'); await pg.waitForTimeout(900);
    await pg.fill('#gmt-pkg [data-name]', 'RP + 24-105');
    for (const q of ['EOS RP', '24-105']) { await pg.fill('#gmt-pkg [data-q]', q); await pg.waitForTimeout(250); await pg.click('#gmt-pkg [data-res] .ri[data-add]'); }
    await pg.click('#gmt-pkg [data-m="price"]'); await pg.fill('#gmt-pkg [data-v]', '799'); await pg.fill('#gmt-pkg [data-was]', '950'); await pg.click('#gmt-pkg [data-hrs="72"]');
    ok(/بالمخزون 3/.test(await pg.textContent('#gmt-pkg [data-items]')) && (await pg.textContent('#gmt-pkg [data-s1]')) === '$950.00', 'المخزون جنب كلّ قطعة · «قبل العرض» 950 اللي كتبه المدير');
    await pg.uncheck('#gmt-pkg [data-store]'); await pg.click('#gmt-pkg [data-save]'); await pg.waitForTimeout(1500);
    const n = (await dump()).gmt_offers.find(o => o.name === 'RP + 24-105'), hrs = n && (new Date(n.ends_at) - Date.now()) / 36e5;
    ok(n && Number(n.offer_price) === 799 && Number(n.original_price) === 950 && n.targets.was === 950 && hrs > 71.5 && hrs < 72.1, 'انحفظ: 799 بدل 950 وبينتهي بعد 72 ساعة: ' + (hrs || 0).toFixed(1));
    ok(/باقي 7[12] ساعة/.test(await pg.textContent('#l-off')), 'وبالقائمة «باقي 71/72 ساعة»');
    await browser.close();
  }
  /* المتجر: سعر اليوم + الانتهاء وهو مفتوح */
  await H.call('/rest/v1/gmt_offers', [{ name: 'بيخلص هلّق', offer_type: 'bundle', offer_price: 10, original_price: 40, is_active: true, ends_at: new Date(Date.now() + 14000).toISOString(), targets: T, image_url: 'img/logo.png', images: [], products: [{ id: C.id, name: 'Softbox 90', qty: 1, price: 40 }] }]);
  const o = await H.open('logo.jpg', { init: `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()))}catch(e){}`, w: 390, h: 844, wait: 0 });
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  await o.pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForFunction(() => typeof store !== 'undefined' && (store.packages || []).length > 3, null, { timeout: 12000 }).catch(() => {});
  const s = await o.pg.evaluate(() => store.packages.map(p => ({ n: p.name, pr: p.price, og: p.original, it: p.items.map(x => x.price) })));
  const z = s.find(x => x.n === 'أسعار صفر'), pc = s.find(x => x.n === 'خصم نسبة قديم');
  ok(z && z.pr === 800 && z.og === 899 && z.it.join() === '600,299', 'المتجر: القطع الصفر بسعر اليوم والمجموع 899 وسعر الباقة 800: ' + JSON.stringify(z));
  ok(pc && pc.pr === 720 && pc.og === 899 && pc.it[0] === 600, 'المتجر: السعر القديم (501) انعرض بسعر اليوم 600');
  ok(s.some(x => x.n === 'بيخلص هلّق'), 'العرض المؤقّت ظاهر قبل وقته');
  await o.pg.waitForFunction(() => !store.packages.some(p => p.name === 'بيخلص هلّق'), null, { timeout: 20000 }).catch(() => {});
  ok(await o.pg.evaluate(() => !store.packages.some(p => p.name === 'بيخلص هلّق') && !/بيخلص هلّق/.test(document.body.innerText)), 'خلص وقته ⇐ اختفى لحاله بلا تحديث الصفحة');
  ok(!real(o.errs).length, 'المتجر: لا أخطاء JS ' + real(o.errs).slice(0, 2).join(' / '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
