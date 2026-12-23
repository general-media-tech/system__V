// (STO-F76 · F77 · seq 2432) صورة الاستوديو التفاعلية: المحرّر بأدمن المتجر ⇐ العرض بالمتجر (موبايل وكمبيوتر) + «تجهيزات حسب عملك»
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const G = "try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));}catch(e){}", SH = process.env.SHOT;
const get = async () => { const r = await H.call('/rest/v1/gmt_settings?key=eq.store_scene&select=value', undefined, 'GET'); return r && r[0] ? JSON.parse(r[0].value) : null; };
(async () => {
  await H.seed(); const b = { images: ['logo.jpg'], category_id: 'c1', category_ids: ['c1'], description: 'وصف كافٍ للمنتج حتى يظهر للزبون في الواجهة', specs: [{ label: 'اللون', value: 'أسود' }], stock: 2 };
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-12-01T00:00:00Z', banners: [], categories: [{ id: 'c1', name: 'قسم' }], products: [{ ...b, id: 'p1', name: 'ضوء رئيسي 200', price: 100 }, { ...b, id: 'p2', name: 'ستاند إضاءة', price: 20 }, { ...b, id: 'p3', name: 'خلفية بمقاسات', price: 30, options: [{ type: 'المقاس', values: [{ name: 'صغير' }, { name: 'كبير' }] }] }] });
  /* ① المحرّر */
  const a = await H.open('admin_store.html', { w: 1366, h: 900, wait: 5000, init: H.STAFF_INIT + "try{sessionStorage.setItem('gmt_admin_mode','1');}catch(e){}" }), p = a.pg;
  await p.evaluate(() => { window.uploadOne = async () => 'logo.jpg'; if (!adminData.products.length) return; }); const n = await p.evaluate(() => adminData.products.length); ok(n === 3, 'أدمن المتجر محمّل: ' + n);
  await p.evaluate(async () => { document.querySelectorAll('.tab-content').forEach(e => e.classList.add('hidden')); let e = document.getElementById('tab-banner'); while (e && e !== document.body) { e.classList.remove('hidden'); if (getComputedStyle(e).display === 'none') e.style.display = 'block'; e = e.parentElement; } document.getElementById('scene-box').open = true; await new Promise(r => setTimeout(r, 1200)); });
  await p.evaluate(async () => { const e = await _sceneE; e.fill({ on: true, title: 'استوديو متكامل', img: 'logo.jpg', ratio: 1.6, points: [] }); }); await p.waitForTimeout(400);
  const put = async (x, y, w, id) => { await p.evaluate(([x, y]) => { const s = document.getElementById('scene-stage'), r = s.getBoundingClientRect(); s.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width * x, clientY: r.top + r.height * y })); }, [x, y]); await p.fill('#scene-q', w); await p.evaluate(i => document.querySelector('[data-scene-pick="' + i + '"]').click(), id); };
  await put(.2, .3, 'ضوء', 'p1'); await put(.7, .4, 'ستاند', 'p2'); await put(.5, .8, 'خلفية', 'p3'); if (SH) { await p.locator('#scene-box').scrollIntoViewIfNeeded(); await p.screenshot({ path: SH + '/edit.png' }); }
  await p.evaluate(() => document.getElementById('scene-save').click()); await p.waitForTimeout(900); const v = await get();
  ok(v && v.points.length === 3 && Math.abs(v.points[0].x - 20) < 1 && v.points[0].id === 'p1' && !/price|ضوء/.test(JSON.stringify(v)), 'انحفظت ٣ نقاط بمكانها وبلا سعر ولا اسم: ' + JSON.stringify(v)); ok(/انحفظت/.test(await p.evaluate(() => document.getElementById('scene-msg').innerText)), 'رسالة الحفظ');
  await p.evaluate(async () => { const e = await _sceneE; }); ok(!a.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'المحرّر بلا أخطاء ' + a.errs.slice(0, 2)); await a.browser.close();
  /* نقطة لمنتج محذوف + رابط صورة خبيث ما بيمرق */
  v.points.push({ x: 50, y: 50, id: 'gone' }); await H.call('/rest/v1/gmt_settings?key=eq.store_scene', { value: JSON.stringify(v) }, 'PATCH');
  for (const [w, h] of [[390, 844], [1366, 900]]) {
    const o = await H.open('store.html', { w, h, mobile: w < 500, wait: 5500, init: G }), g = o.pg; console.log('— ' + w);
    const s = await g.evaluate(() => { const x = document.getElementById('scene-slot'); return { vis: !x.hidden && x.offsetHeight > 100, n: x.querySelectorAll('.gsc-p').length, all: (x.querySelector('[data-scene-all]') || {}).innerText || '', over: document.documentElement.scrollWidth - innerWidth }; });
    ok(s.vis && s.n === 3 && s.over <= 0, 'ظاهرة بـ٣ نقاط (المحذوف مخفي): ' + JSON.stringify(s)); ok(/أضف 2 /.test(s.all), 'زرّ التجهيز كلّه: منتجين بلا اللي بدّه اختيار: ' + s.all);
    await g.locator('#scene-slot').scrollIntoViewIfNeeded(); w < 500 ? await g.tap('[data-scene-p="p1"]') : await g.hover('[data-scene-p="p1"]'); await g.waitForTimeout(400);
    const c = await g.evaluate(() => { const k = document.querySelector('.gsc-c'), r = k.getBoundingClientRect(), i = document.querySelector('.gsc-im').getBoundingClientRect(); return { t: k.innerText.replace(/\s+/g, ' '), under: r.top >= i.bottom - 1 && r.bottom <= innerHeight - 60, inside: r.left >= i.left - 1 && r.right <= i.right + 1 && r.top >= i.top - 1 && r.bottom <= i.bottom + 1 }; });
    ok(/ضوء رئيسي/.test(c.t) && /99\.99/.test(c.t) && (w < 500 ? c.under : c.inside), 'الكرت: ' + JSON.stringify(c)); if (SH) await g.screenshot({ path: SH + '/scene' + w + '.png' });
    await g.evaluate(() => document.querySelector('[data-scene-add="p1"]').click()); await g.evaluate(() => { document.querySelector('.gsc-nav button:last-child').click(); }); const nx = await g.evaluate(() => ({ t: document.querySelector('.gsc-n').innerText, q: store.cart.length })); ok(/ستاند/.test(nx.t) && nx.q === 1, 'السلّة والتالي: ' + JSON.stringify(nx));
    await g.evaluate(() => document.querySelector('[data-scene-all]').click()); await g.evaluate(() => { document.querySelector('[data-scene-all]') && (store.cart = []); document.querySelector('[data-scene-all]').click(); renderCartItems(); }); const T = await g.evaluate(() => ({ n: store.cart.length, tot: smSub(120), btn: document.querySelector('[data-scene-all]').innerText })); ok(T.n === 2 && T.btn.replace(/[^\d.]/g, '').endsWith(T.tot.replace(/[^\d.]/g, '')), 'التجهيز كلّه بالسلّة ومجموع الزرّ = مجموع السلّة: ' + JSON.stringify(T));
    ok(!o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS ' + o.errs.slice(0, 2)); await o.browser.close();
  }
  await H.call('/rest/v1/gmt_settings?key=eq.store_scene', { value: JSON.stringify({ on: true, img: 'javascript:alert(1)', points: v.points }) }, 'PATCH');
  const z = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 4500, init: G }); ok(await z.pg.evaluate(() => document.getElementById('scene-slot').hidden), 'رابط صورة غريب ⇒ القسم مخفي'); await z.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 500)); process.exit(1); });
