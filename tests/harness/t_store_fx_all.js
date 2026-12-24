// (seq 2100 + 2101 «المتجر: أشياء ما بتتغير سعرها على الليرة · الباقات لسا بالدولار · زرّ العملة مو واضح للشخص العادي»)
// ① شريط العملة ظاهر أعلى المتجر بكلمات «دولار / ليرة» (مو رمز لحاله) وبقلب كبسة وحدة
// ② بعد S.P: الباقات (بطاقة + نافذة التفاصيل المفتوحة) · التوصيل · «وفّر» · اقتراحات البحث — ولا مبلغ ظاهر بالدولار
// ③ رجعة $ ⇐ الباقات بالدولار
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const B = H.BASE;
const st = { categories: [{ id: 'c_bundles', name: 'باقات وعروض', order: 0 }, { id: 'c0', name: 'قسم', order: 1 }], banners: [], offers: [{ id: 'o1', title: 'بكج صناعة المحتوى', offer_type: 'bundle', price: 300, old_price: 525, description: 'السعر: 300 $ بدل 525 $', images: ['logo.jpg'] },
    /* مرآة قديمة بلا offer_type: بتنعرف باسم الباقة (seq 2118) */
    { id: 'o2', title: 'باقة العملة', description: 'السعر: 300 $ بدل 525 $', images: ['logo.jpg'] }], branches: [],
  products: [{ id: 'a', name: 'منتج أ', price: 400, stock: 5, category_id: 'c0', images: ['logo.jpg'] }, { id: 'b', name: 'منتج ب', price: 125, stock: 5, category_id: 'c0', images: ['logo.jpg'] }] };
const GUEST = `try{ if(!sessionStorage.__g){sessionStorage.__g=1; localStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); } }catch(e){}`;
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00+00:00' });
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-20T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', { name: 'باقة العملة', offer_type: 'bundle', offer_price: 300, original_price: 525, is_active: true, description: 'وصف', targets: { site: true, store: true, cats: ['c_bundles'] },
    image_url: 'logo.jpg', images: ['logo.jpg'], products: JSON.stringify([{ id: 'a', name: 'منتج أ', qty: 1, price: 400 }, { id: 'b', name: 'منتج ب', qty: 1, price: 125 }]) });
  const o = await H.open('logo.jpg', { init: GUEST, w: 390, h: 844, mobile: true, wait: 0 });
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  await o.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(5500);
  const pg = o.pg;

  console.log('— ① الشريط');
  const bar = await pg.evaluate(() => { const e = document.getElementById('store-cur-bar'); const r = e && e.getBoundingClientRect(); const bs = [...(e ? e.querySelectorAll('[data-store-cur]') : [])];
    return { vis: !!(r && r.height > 30 && r.top < 400), txt: e ? e.innerText.replace(/\s+/g, ' ') : '', h: bs.map(b => Math.round(b.getBoundingClientRect().height)) }; });
  ok(bar.vis, 'شريط العملة ظاهر بأعلى المتجر بلا تمرير');
  ok(/عملة عرض الأسعار/.test(bar.txt) && /دولار/.test(bar.txt) && /ليرة/.test(bar.txt), 'فيه كلمات واضحة «اختر عملة عرض الأسعار · دولار · ليرة»: ' + bar.txt);
  ok(bar.h.length === 2 && bar.h.every(h => h >= 40), 'الزرّان كبار (ارتفاع ≥ 40): ' + bar.h.join(','));
  /* (STO-F95 · seq 2610 «شكلها كبير أو مزعج … يندمج في التصميم بس يكون بارز») سطر واحد مع البحث، والمختارة غامقة */
  const seg = await pg.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), b = q('#store-cur-bar'), s = q('#store-top-search'), c = q('#store-cur-bar .cur-seg'), on = [...document.querySelectorAll('#store-cur-bar [aria-pressed="true"]')]; return { bar: Math.round(b.height), row: Math.abs(s.top - c.top) < 3 && Math.abs(s.height - c.height) < 3, w: Math.round(c.width), on: on.length, bg: getComputedStyle(on[0]).backgroundColor }; });
  ok(seg.bar <= 60 && seg.row && seg.w <= 130 && seg.on === 1 && seg.bg === 'rgb(15, 18, 25)', 'العملة بسطر البحث نفسه وبنفس الارتفاع، والمختارة غامقة: ' + JSON.stringify(seg));
  /* (STO-F69 · seq 2432) الزرّ العائم انشال ⇒ الشريط نفسه بيضلّ ظاهر مع النزول */
  const fl = await pg.evaluate(async () => { scrollTo(0, 900); await new Promise(z => setTimeout(z, 300)); const r = document.getElementById('store-cur-bar').getBoundingClientRect(), h = document.querySelector('body>header').getBoundingClientRect(), y = scrollY; scrollTo(0, 0); return { y, top: Math.round(r.top), hd: Math.round(h.bottom), fl: !!document.getElementById('store-cur') }; });
  ok(!fl.fl && (fl.y < 60 || Math.abs(fl.top - fl.hd) <= 2), 'العملة بمكان واحد وبتضلّ تحت الهيدر مع النزول: ' + JSON.stringify(fl));

  console.log('— ② بالليرة');
  await pg.evaluate(() => { const b = document.querySelector('#store-cur-bar [data-store-cur="syp"]'); b.click(); }); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-store-cur]')].filter(b => b.getAttribute('aria-pressed') === 'true').every(b => b.getAttribute('data-store-cur') === 'syp')), 'الاختيار ظاهر مضغوط على الليرة (الشريط والعائم)');
  const card = await pg.evaluate(() => { const e = document.querySelector('[data-pkg]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/S\.P/.test(card) && !/\$/.test(card), 'بطاقة الباقة بالليرة (300×140 = 42,000): ' + card.slice(0, 90));
  await pg.evaluate(() => document.querySelector('[data-pkg]').click()); await pg.waitForTimeout(1000);
  const det = await pg.evaluate(() => (document.getElementById('package-content') || {}).innerText || '');
  ok(/42,000 S\.P/.test(det) && !/\$\s?\d/.test(det) && !/\d\s?\$/.test(det), 'نافذة الباقة بالليرة بلا ولا $ (السعر · قبل الخصم · توفّر)');
  await pg.evaluate(() => document.querySelector('#package-modal [data-store-cur="usd"], [data-store-cur="usd"]').click()); await pg.waitForTimeout(800);
  const det2 = await pg.evaluate(() => (document.getElementById('package-content') || {}).innerText || '');
  ok(/\$\s?300/.test(det2) && !/S\.P/.test(det2), 'نافذة الباقة المفتوحة رجعت للدولار مباشرة بلا إغلاق');
  await pg.evaluate(() => document.querySelector('[data-store-cur="syp"]').click()); await pg.waitForTimeout(800);
  const det3 = await pg.evaluate(() => (document.getElementById('package-content') || {}).innerText || '');
  ok(/42,000 S\.P/.test(det3) && !/\$\s?\d/.test(det3), 'والنافذة المفتوحة بتتبدّل لليرة بدون ما نسكّرها');
  await pg.evaluate(() => { try { closeModal('package-modal'); } catch (_) {} });

  const misc = await pg.evaluate(() => ({ del: (() => { try { return (typeof sm === 'function') ? sm(1) : ''; } catch (e) { return 'ERR'; } })(),
    pk: (typeof _pkgMoney === 'function') ? _pkgMoney(300) : '', money: window.gmtMoney ? window.gmtMoney(300) : '' }));
  ok(/S\.P\u2069?$/.test(misc.del) && /S\.P/.test(misc.pk) && String(misc.money).replace(/[\u2066\u2069]/g, '') === '42,000 S.P', 'sm / _pkgMoney / gmtMoney بالليرة: ' + JSON.stringify(misc));

  /* (seq 2105 «الأرقام معكوسة وS.P بدل 60,450 S.P») بصفحة RTL: الرقم لازم يكون يسار «S.P» بصرياً (60,450 S.P) */
  const vis = await pg.evaluate(() => { const el = [...document.querySelectorAll('[data-pkg] *')].find(e => !e.children.length && /\d\s?S\.P/.test(e.textContent));
    if (!el) return null; const tn = [...el.childNodes].find(n => n.nodeType === 3 && /S\.P/.test(n.textContent)); if (!tn) return null; const t = tn.textContent; const i = t.indexOf('S.P'), d = t.search(/\d/);
    const r1 = document.createRange(); r1.setStart(tn, d); r1.setEnd(tn, i); const r2 = document.createRange(); r2.setStart(tn, i); r2.setEnd(tn, i + 3);
    return { numLeft: Math.round(r1.getBoundingClientRect().left), spLeft: Math.round(r2.getBoundingClientRect().left) }; });
  ok(vis && vis.numLeft < vis.spLeft, 'الرقم يسار «S.P» بصرياً (60,450 S.P مو S.P 60,450): ' + JSON.stringify(vis));

  /* seq 2105/2114: نصّ وصف العرض الحرّ («السعر: 300 $ بدل 525 $») بيتبع عملة العرض كمان */
  const dsy = await pg.evaluate(() => offerDescText('بكج المحتوى — السعر: 300 $ بدل 525 $ — عرض مستمر'));
  ok(/S\.P/.test(dsy) && !/\$/.test(dsy) && /42,000 S\.P/.test(dsy.replace(/[\u2066\u2069]/g, '')), 'وصف العرض بالليرة: ' + dsy.replace(/[\u2066\u2069]/g, ''));
  ok(await pg.evaluate(() => !document.getElementById('offers-section')), 'ما في بنر نصّ للبكج فوق الباقات (seq 2117)');
  console.log('— ③ رجعة $');
  await pg.evaluate(() => document.querySelector('#store-cur-bar [data-store-cur="usd"]').click()); await pg.waitForTimeout(800);
  const card2 = await pg.evaluate(() => (document.querySelector('[data-pkg]') || {}).innerText || '');
  ok(/\$\s?300/.test(card2) && !/S\.P/.test(card2), 'بطاقة الباقة رجعت $: ' + card2.replace(/\s+/g, ' ').slice(0, 70));
  ok(await pg.evaluate(() => offerDescText('السعر: 300 $ بدل 525 $') === 'السعر: 300 $ بدل 525 $'), 'وصف العرض بالدولار يبقى نصّه كما هو');
  /* seq 2118: سعر كلّ منتج داخل نافذة الباقة بالدولار بقاعدة ٩٩ (400 ⇒ 399.99) — سعر الباقة نفسه 300.00 */
  await pg.evaluate(() => { const id = (store.packages[0] || {}).id; if (id) openPackageDetail(id); }); await pg.waitForTimeout(900);
  const pm = await pg.evaluate(() => (document.getElementById('package-modal') || document.body).innerText.replace(/\s+/g, ' '));
  ok(/399\.99/.test(pm) && /124\.99|125\.00/.test(pm) && /300\.00/.test(pm), 'داخل الباقة: منتج أ 399.99 (٩٩) وسعر الباقة 300.00: ' + (pm.match(/\$\s?[\d.,]+/g) || []).slice(0, 8).join(' '));
  /* seq 2130–2132 «حتى بالسوري. طبّقها · لا ناقص جزء من الليرة»: قاعدة ٩٩ بالليرة = ناقص 0.01 على سعر القطعة الواحدة (56,000 ⇒ 55,999.99) — عرض فقط */
  await pg.evaluate(() => document.querySelector('[data-store-cur="syp"]').click()); await pg.waitForTimeout(800);
  const sy = await pg.evaluate(() => { const pr = (store.products.find(p => parseFloat(p.price) >= 100) || store.products[0] || {}); const id = pr.inv_id || pr.id, v = parseFloat(pr.price) || 400;
    const n = x => String(x).replace(/[\u2066\u2069]/g, ''), full = GMTFx.sypOf(v, id), f2 = x => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' S.P';
    return { full: full.toLocaleString('en-US') + ' S.P', sym: f2(full - 0.01), sm: n(sm(v, id)), smU: n(smU(v, id)), smP: n(smP(v, id)), smNoPid: n(sm(v)), q3: n(smQ(v, 3, id)), q3want: f2(Math.round((full - 0.01) * 3 * 100) / 100),
      pkgFull: n(_pkgMoney(300)) }; });
  ok(sy.sm === sy.sym && sy.smU === sy.sym && sy.smP === sy.sym && /\.99 S\.P$/.test(sy.sm), 'بالليرة: سعر القطعة الواحدة ناقص جزء من الليرة (…999.99) مو الكامل: ' + JSON.stringify(sy).slice(0, 170));
  ok(sy.q3 === sy.q3want && sy.pkgFull === '42,000 S.P' && sy.smNoPid === sy.full, 'القطعة × 3 = (السعر−0.01)×3 · سعر الباقة والسلّة كاملة · ' + sy.q3);
  await o.browser.close();
  console.log(`\nt_store_fx_all: ${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
