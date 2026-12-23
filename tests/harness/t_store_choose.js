// (STO-F80 · seq 1730-٩) «ساعدني على الاختيار»: الأسباب من مواصفات المنتج بس · الميزانية · العدسة حسب الكاميرا + (STO-F84) ملاحظات المراجعة ما بتبيّن للزبون
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const G = "try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));}catch(e){}";
(async () => {
  await H.seed(); const L = (o) => Object.keys(o).map(k => ({ label: k, value: o[k] })), P = (id, name, price, c, specs, x) => ({ id, name, price, images: ['logo.jpg'], category_id: c, category_ids: [c], description: 'وصف كافٍ للمنتج حتى يظهر للزبون في الواجهة', specs: L(specs), stock: 2, ...x });
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-12-01T00:00:00Z', banners: [], categories: [{ id: 'k', name: 'كانون' }, { id: 'k1', name: 'كاميرات', parent_id: 'k' }, { id: 'l', name: 'العدسات' }, { id: 'l1', name: 'عدسات', parent_id: 'l' }], products: [
    P('a', 'Canon EOS R6 test', 1400, 'k1', { 'المستشعر': 'فل فريم CMOS بدقّة 24.2 ميغابيكسل', 'الفيديو': '4K حتى 60 إطاراً/ث', 'المثبّت': 'مثبّت داخل الجسم' }), P('b', 'Canon 250D test', 400, 'k1', { 'الفيديو': '4K بمعدل 24 إطاراً، Full HD بمعدل 60 إطاراً', 'الشاشة': 'لمس قابلة للدوران', 'الوزن': '449 غرام' }),
    P('c', 'Canon 1300D test', 150, 'k1', { 'الفيديو': 'Full HD', 'البطارية': 'لم تُذكر في المصادر المقروءة — يحتاج مراجعة', 'العدسة': '50mm f/1.4 (مواصفاتها لم تُدقَّق)', 'الدليل': 'غير محدَّد من الشركة (تعارض بين المصادر)', 'التحكّم': 'ريموت (ضمن العلبة)' }), P('z', 'Canon بلا سعر', 0, 'k1', { 'الفيديو': '4K', 'الشاشة': 'قابلة للدوران' }),
    P('r', 'Lens rf 24_105', 320, 'l1', { 'البؤرة': '24–105 مم' }), P('e', 'Canon EF 50 1.8 stm', 100, 'l1', { 'البؤرة': '50 مم', 'أقصى فتحة': 'f/1.8' })] });
  const o = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 5500, init: G }), p = o.pg;
  await p.evaluate(() => { const w = document.getElementById('work-slot'); return openChooser(); }); await p.waitForTimeout(700);
  const t = () => p.evaluate(() => document.getElementById('gch-out').innerText.replace(/\s+/g, ' ')), hit = v => p.evaluate(x => document.querySelector('#gch [data-ch="' + x + '"]').click(), v);
  await hit('video'); let x = await t(); ok(/R6 test.*250D test/.test(x) && !/1300D/.test(x) && /سعرها عند الطلب/.test(x) && /1399\.99/.test(x), 'فيديو: R6 أوّل ثمّ 250D، وبلا سعر ⇒ سطر «عند الطلب»: ' + x.slice(0, 170));
  ok(!/Full HD بمعدل 60/.test(x) && /4K بمعدل 24/.test(x), 'السبب جملة كاملة من المواصفات');
  await hit('600'); x = await t(); ok(!/R6 test/.test(x) && /250D/.test(x), 'الميزانية بتفلتر'); await hit('300'); x = await t(); ok(/ضمن هذه الميزانية/.test(x), 'ما في ⇒ بينقال بصراحة');
  await hit('0'); await hit('lens'); x = await t(); ok(/اختر كاميرتك أوّلاً/.test(x), 'عدسة بلا كاميرا ⇒ بيسأل');
  const r = await p.evaluate(() => { const c = GMTCamFinder.cameras(), f = re => (c.find(z => re.test(z.name)) || {}).key; return [f(/R6/), f(/\b250D/)].map(k => GMTChooser.pick({ what: 'lens', use: 'portrait', bud: 0, cam: k }).out.map(z => z.p.id + ':' + z.w.join('/'))); });
  ok(r[0].length === 1 && /^r:/.test(r[0][0]) && !/فتحة/.test(r[0][0]) && r[1].length === 1 && /^e:.*f\/1\.8/.test(r[1][0]), 'العدسة حسب تركيب الكاميرا، وبلا فتحة مخترعة: ' + JSON.stringify(r));
  await hit('camera'); await hit('video'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#gch button')].every(b => b.offsetHeight >= 40)), 'أزرار كبيرة وبلا سحب جانبي');
  await p.evaluate(() => document.querySelector('[data-ch-open="b"]').click()); await p.waitForTimeout(900); ok(/250D/.test(await p.evaluate(() => document.getElementById('product-modal-name').innerText)), '«عرض المنتج» بيفتحه');
  await p.evaluate(() => openProductModal('c')); await p.waitForTimeout(700); const s = await p.evaluate(() => ({ t: document.querySelector('#product-modal-specs').innerText.replace(/\s+/g, ' '), g: _gmtProdData().specs.join(' ') }));
  ok(!/يحتاج|المصادر|تُدقَّق|تعارض|غير محد/.test(s.t + s.g) && /50mm f\/1\.4/.test(s.t) && /ضمن العلبة/.test(s.t), '(F84) المواصفات بلا ملاحظات داخلية: ' + s.t.slice(0, 120));
  ok(!o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS ' + o.errs.slice(0, 2)); await o.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 500)); process.exit(1); });
