// (STO-F97 · المالك seq 2721) «شبكة العلاقات للمتجر»: الزرّ · الخريطة · فصحى · بلا كمّيات · المشي بين المنتجات · «عرض هذا المنتج»
const H = require('./h.js'); const path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const VISITOR = `try{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_store_gate_off','1'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
const C = (id, name, parent) => Object.assign({ id, name, order: 1 }, parent ? { parent_id: parent } : {});
const cats = [C('a', 'كاميرات كانون'), C('a1', 'كاميرات', 'a'), C('a2', 'عدسات كانون', 'a'), C('b', 'إكسسوارات الكاميرا'), C('b1', 'بطاريات وشواحن', 'b'), C('b2', 'ذواكر ووصلات', 'b'), C('b3', 'هودات وأغطية وكفرات', 'b'), C('m', 'المايكات والصوت'), C('m1', 'كروت صوت وستاندات', 'm'), C('x', 'أخرى'), C('x1', 'متفرقات', 'x')];
const Pr = (id, name, price, cat, x) => Object.assign({ id, name, price, category_id: cat, category_ids: [cat], images: [], stock: 7 }, x || {});
const prods = [Pr('cam', 'Canon EOS R50 body only', 620, 'a1', { compat: 'بطاقات SD', specs: [{ label: 'البطارية', value: 'LP-E17' }] }), Pr('cam2', 'Canon EOS R10 body only', 800, 'a1'), Pr('cam3', 'Canon 80D', 500, 'a1', { specs: [{ label: 'البطارية', value: 'LP-E6' }] }),
  Pr('rf', 'Canon RF 50mm f/1.8 STM', 190, 'a2', { compat: 'EOS R50 · R10' }), Pr('ef', 'Canon EF 75-300mm', 90, 'a2', { compat: 'EOS 80D · R50' }), Pr('bat', 'بطارية LP-E17', 25, 'b1', { compat: 'Canon EOS R50 · RP' }), Pr('bat6', 'بطارية LP-E6', 30, 'b1', { compat: 'Canon EOS 80D' }), Pr('chg', 'شاحن LC-E17', 0, 'b1', { compat: 'LP-E17' }),
  Pr('sd', 'بطاقة ذاكرة SanDisk SD 64GB', 22, 'b2'), Pr('box', 'علبة حفظ بطاقات الذاكرة SD', 9, 'b2'), Pr('snd', 'كرت صوت Live Sound Card', 40, 'm1'), Pr('mug', 'كوب حراري', 5, 'x1'), Pr('mug2', 'كلاكيت تصوير', 6, 'x1')];
(async () => {
  global.window = global; global.GMTKit = require('../../gmt-kit.js'); const N = require('../../gmt-relnet.js');
  const cp = id => { const c = cats.find(x => x.id === id), t = c && cats.find(x => x.id === c.parent_id); return c ? (t ? [t.name, c.name] : [c.name, '']) : ['', '']; };
  const A = prods.map(p => N.fromStore(p, cp)), g = id => A.find(x => x.id === id), R = N.relateStore(g('cam'), A), why = id => (R.acc.find(x => x.p.id === id) || {}).why;
  ok(why('rf') === 'عدسة متوافقة' && why('ef') === 'متوافقة عبر محوّل EF-RF', 'عدسة RF مباشرة · عدسة EF على جسم R ⇒ «عبر محوّل»');
  ok(why('bat') && !why('bat6') && why('sd') && !why('box') && !why('snd'), 'البطارية الصحيحة والذاكرة بس — لا علبة ذواكر ولا كرت صوت');
  const bk = R.acc.filter(x => x.k === 'بطاريات وشواحن').map(x => x.p.id); ok(bk.join() === 'bat,chg', 'المسعّر قبل اللي بلا سعر');
  { const M = N.relateStore(g('mug'), A); ok(!M.acc.length && !M.alt.length && M.near.map(x => x.p.id + x.why).join() === 'mug2من القسم نفسه', '(seq 3118) «متفرقات» ⇒ «من القسم نفسه» بس، مو توافق ولا بديل'); }
  ok(!A.some(x => 'stock' in x || 'cost' in x || 'barcode' in x || 'inv_id' in x), 'ولا رقم داخلي بينتقل للواجهة');
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-13T10:00:00Z', categories: cats, banners: [], offers: [], branches: [], products: prods }]);
  const o = await H.open('logo.jpg', { init: VISITOR, w: 390, h: 844, mobile: true, wait: 0 }); const pg = o.pg;
  await o.ctx.route(/\/storage\/v1\/object\/public\/products-images\/store\/home\.json/, r => r.fulfill({ status: 404, body: '' }));
  await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.store ? store.products.length > 5 : (typeof store !== 'undefined' && store.products.length > 5), null, { timeout: 20000 });
  ok(await pg.evaluate(() => !window.GMTRelNet), 'الملفّ ما بينزل مع المتجر');
  await pg.evaluate(() => openProductModal('mug')); await pg.waitForFunction(() => !!window.GMTRelNet, null, { timeout: 9000 }); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !document.getElementById('pm-relnet').classList.contains('hidden')), '(seq 3118) كلّ منتج إله زرّ الارتباطات');
  await pg.evaluate(() => openProductModal('cam')); await pg.waitForSelector('#pm-relnet:not(.hidden)', { timeout: 9000 });
  await pg.waitForTimeout(3500); await pg.locator('#pm-relnet').scrollIntoViewIfNeeded(); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '_btn.png' });
  await pg.click('#pm-relnet'); await pg.waitForSelector('[data-relnet="cam"] [data-rn-map]', { timeout: 9000 }); await pg.waitForTimeout(500);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '_map.png' });
  const t = await pg.evaluate(() => document.querySelector('[data-relnet]').closest('[data-gmt-modal],.gmt-modal,[role=dialog]').innerText);
  ok(/المنتجات المرتبطة/.test(t) && /ملحقات متوافقة معه/.test(t) && /بدائل عنه/.test(t), 'عناوين فصحى');
  ok(!/بيركب|بتركب|متوفّر \d|مو متوفّر|بلا سعر|لهال|بيشحن|اللي/.test(t), 'لا عامية ولا كمّيات');
  ok(/\$1(90|89\.99)/.test(t), 'سعر المتجر ظاهر');
  await pg.click('.rn-r[data-rn="bat"]'); await pg.waitForSelector('[data-relnet="bat"]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => /السعر عند الطلب/.test(document.querySelector('[data-relnet="bat"]').innerText)), 'شاحن بلا سعر ⇒ «السعر عند الطلب»');
  await pg.click('[data-rn-show]'); await pg.waitForFunction(() => String(_pmId) === 'bat', null, { timeout: 5000 }); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => !document.querySelector('[data-relnet]') && document.getElementById('product-modal').classList.contains('active')), '«عرض هذا المنتج» ⇒ صفحته مفتوحة والخريطة انسكّرت');
  const E = (o.errs || []).filter(x => !/^console: Failed to load/.test(x)); ok(!E.length, 'بلا أخطاء جافا' + E.join(' | ').slice(0, 300));
  console.log(fails ? '✘ فشل ' + fails : '✔ ' + pass + ' نجح'); await o.browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
