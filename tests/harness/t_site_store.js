// (WEB-D05 · seq 2404) تجربة المتجر بالموقع: بحث باقتراحات · أقسام · صفوف منتجات بسعر الجرد · أقسام بالقائمة · وتعذّر التحميل بيخفي بس
const H = require('./h.js'); let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const now = Date.now(), I = 'https://general-media-tech.github.io/system__V/logo.png';
const P = (id, name, price, cat, x) => Object.assign({ id, name, price, category_id: cat, images: [I], inv_id: 'i' + id }, x);
const home = { categories: [{ id: 'h1', name: 'كاميرات كانون', order: 1 }, { id: 'h1a', name: 'فل فريم', parent_id: 'h1', order: 1 }, { id: 'h2', name: 'إضاءة', order: 2 }, { id: 'hx', name: 'مخفي', hidden: true, order: 9 }, { id: 'he', name: 'فاضي', order: 3 }],
  products: [P('a1', 'Canon 250D', 500, 'h1', { options: [{ type: 'النسخة', values: [{ name: 'بدي', inv_id: 'v1' }, { name: 'مع عدسة', inv_id: 'v2' }] }] }), P('a2', 'Canon RP', 650, 'h1a'), P('a3', 'Canon R8', 1050, 'h1a'), P('a4', 'Canon R6', 1450, 'h1'),
    P('p' + (now - 864e5), 'سوفت <b>بوكس</b> "٩٠"', 90, 'h2'), P('p' + (now - 2 * 864e5), 'ذراع عاكس', 25, 'h2'), P('p' + (now - 3 * 864e5), 'حقيبة كتف', 30, 'h2'), P('p' + (now - 4 * 864e5), 'ترايبود', 50, 'h2'), P('p' + (now - 90 * 864e5), 'قديم', 50, 'h2'),
    P('z1', 'بلا سعر', 0, 'h2'), P('z2', 'مسودّة', 9, 'h2', { status: 'draft' }), P('z3', 'مخفي', 9, 'hx'), P('z4', 'بلا صورة', 9, 'h2', { images: [] })] };
(async () => {
  const run = async (o, bad) => { await o.ctx.route(/store\/home\.json/, r => bad ? r.fulfill({ status: 500, body: 'x' }) : r.fulfill({ contentType: 'application/json', body: JSON.stringify(home) }));
    await o.ctx.route(/\/rest\/v1\/products\?/, r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ id: 'ia2', price: 700 }, { id: 'ia3', price: 1000 }, { id: 'v1', price: 480 }, { id: 'v2', price: 600 }]) }));
    await o.ctx.route(/\/rest\/v1\/gmt_price_changes\?/, r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ product_id: 'ia3', old_price: 1200, new_price: 1000 }]) }));
    await o.pg.goto(H.BASE + 'site.html', { waitUntil: 'load' }); await o.pg.waitForTimeout(2500); };
  const V = `try{localStorage.setItem('gmt_notif_prompted','1')}catch(e){}`;
  const [m, d, x] = await Promise.all([H.open('logo.jpg', { init: V, w: 390, h: 844, mobile: true, wait: 0 }), H.open('logo.jpg', { init: V, w: 1366, h: 900, wait: 0 }), H.open('logo.jpg', { init: V, w: 390, h: 844, mobile: true, wait: 0 })]);
  await Promise.all([run(m), run(d), run(x, true)]);
  const r = await m.pg.evaluate(() => { const T = s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, ' ').trim()); const pr = id => (document.querySelector('.ss-p[data-p="' + id + '"] span') || {}).textContent; return { cats: T('.ss-c'), ch: document.querySelector('.ss-c').getAttribute('href'), rows: T('#ss-rows h2'), a1: pr('a1'), a2: pr('a2'), a3: pr('a3'), sale: T('[data-ss="sale"] .ss-p b'), fresh: T('[data-ss="new"] .ss-p b'), all: T('.ss-p b').join('|'), href: document.querySelector('.ss-p[data-p="a2"]').getAttribute('href'), inj: document.querySelectorAll('.ss-p b b').length, menu: T('#mob-menu .ss-mg a'), ow: document.documentElement.scrollWidth - innerWidth }; });
  ok(r.cats.join() === 'كاميرات كانون,إضاءة' && r.ch === 'store.html#cat=h1', 'الأقسام الرئيسية بس، بلا المخفي والفاضي ⇐ رابط القسم بالمتجر');
  ok(r.rows.join() === 'عروض وتخفيضات,وصل حديثاً,كاميرات كانون,إضاءة', 'الصفوف بترتيبها: ' + r.rows.join(' · '));
  ok(r.a2 === '$699.99', 'السعر من الجرد وقت العرض (700 مو 650) وناقص سنت متل المتجر: ' + r.a2);
  ok(/ابتداءً من \$479\.99/.test(r.a1), 'منتج بخيارات ⇐ ابتداءً من أقلّ خيار: ' + r.a1);
  ok(/\$999\.99.*\$1199\.99/.test(r.a3) && r.sale.join() === 'Canon R8', 'التخفيض: السعر الجديد والقديم مشطوب، وصفّ العروض فيه هو بس');
  ok(r.fresh.length === 4 && !r.fresh.includes('قديم'), 'وصل حديثاً: آخر ٦٠ يوم بس');
  ok(!/بلا سعر|مسودّة|مخفي|بلا صورة/.test(r.all), 'بلا سعر · مسودّة · مخفي · بلا صورة ⇐ ما بينعرضوا');
  ok(r.inj === 0 && r.href === 'store.html#product=a2', 'اسم فيه وسوم بينكتب نصّ · الكبسة بتفتح المنتج');
  ok(r.menu.length === 2 && r.ow <= 0, 'الأقسام بقائمة الموبايل · بلا سحب أفقي للصفحة');
  await m.pg.fill('#ss-in', 'كانون 250'); const sg = await m.pg.evaluate(() => [...document.querySelectorAll('#ss-sg a')].map(a => a.getAttribute('href')));
  ok(sg.length === 2 && sg[0] === 'store.html#product=a1' && sg[1] === 'store.html#q=' + encodeURIComponent('كانون 250'), 'اسم الماركة بالعربي مع الموديل ⇐ المنتج، وآخر سطر كلّ النتائج');
  await m.pg.keyboard.press('Escape'); ok(await m.pg.evaluate(() => document.getElementById('ss-sg').hidden), 'Escape بيسكّر الاقتراحات');
  const s = await d.pg.evaluate(async () => { const s = [...document.querySelectorAll('.ss-row')].find(e => e.scrollWidth > e.clientWidth + 5) || document.querySelector('[data-ss="new"] .ss-row'); s.style.width = '400px'; const a = s.scrollLeft; s.closest('section').querySelector('[data-ss-go="1"]').click(); await new Promise(r => setTimeout(r, 900)); return [a, s.scrollLeft]; });
  ok(s[1] < s[0] - 50, 'سهم «التالي» بيقلب الصفّ: ' + s.join(' ⇐ '));
  await d.pg.fill('#ss-in', 'ذراع'); await Promise.all([d.pg.waitForURL(/store\.html#q=/, { waitUntil: 'commit' }).catch(() => {}), d.pg.press('#ss-in', 'Enter')]); ok(/store\.html#q=/.test(d.pg.url()), 'Enter ⇐ نتائج المتجر');
  const f = await x.pg.evaluate(() => ({ c: document.getElementById('ss-cats').hidden, r: document.getElementById('ss-rows').hidden, b: !!document.querySelector('#brands-box .gbr'), q: !!document.getElementById('ss-in') }));
  ok(f.c && f.r && f.b && f.q, 'تعذّر التحميل ⇐ الصفوف مخفيّة، والبنرات والبحث باقيين');
  const er = [m, d, x].flatMap(o => o.errs).filter(e => !/404|400|500|Failed|favicon|net::/.test(e)); ok(!er.length, 'بلا أخطاء بالصفحة ' + (er[0] || ''));
  await Promise.all([m, d, x].map(o => o.browser.close())); console.log(fails ? '✘ ' + fails + ' فشل' : '✔ ' + pass + ' نجح'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
