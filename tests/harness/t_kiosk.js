// (LNS-F59 · seq 2712) شاشة خدمة ذاتية: قسم ⇒ منتجات ⇒ سعر وتوفّر وخيارات · بحث · مسح · المتجر · بترجع للبداية وبتنسى الزبون. ممنوع كلفة/جملة/كمّيات
const H = require('./h.js'), fs = require('fs'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
const PX = c => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90" fill="' + c + '"/></svg>');
(async () => {
  await H.seed(); const F = 'الإضاءة › فلاشات';
  const P = await H.call('/rest/v1/products', [
    { name: 'Canon Speedlite 430EX II فلاش', barcode: '6272548200400', maker_barcode: '4549292037692', price: 110, cost_price: 41.37, wholesale_price: 93, haleb: 7, daraa: 0, category: F, brand: 'Canon', alt_names: 'فلاش كانون 430', image_url: PX('red'), images: [PX('blue')], specs: [{ label: 'رقم التوجيه', value: '43' }], store_url: 'https://general-media-tech.github.io/system__V/store.html#product=p_77' },
    { name: 'Yongnuo YN560 III فلاش 26.55€ (سعر البائع 19)', barcode: '6272548200401', price: 110, daraa: 1, category: F, brand: 'Yongnuo', image_url: PX('green') },
    { name: 'فلاش بلا مخزون', barcode: '6272548200402', price: 50, category: F, brand: 'X' }, { name: 'منتج بلا سعر سرّي', barcode: '6272548200403', price: 0, haleb: 3, category: F },
    { name: 'عدسة Canon 50mm', barcode: '6272548200404', price: 130, haleb: 2, category: 'العدسات › عدسات', brand: 'Canon' }]);
  for (const [w, h, mobile] of [[390, 844, true], [1280, 800, false]]) {
    const o = await H.open('خدمة_ذاتية.html?idle=6', { w, h, mobile, wait: 2500, init: `window.__q=[];const f0=window.fetch;window.fetch=function(u,x){__q.push(decodeURIComponent(String(u&&u.url||u)));return f0.apply(this,arguments)};` }), pg = o.pg, W = w + '';
    await pg.route('**/store.html*', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>متجر</h1><script>localStorage.setItem("cart_test","هاتف زبون")</script>' }));
    await pg.evaluate(SCAN); const T = () => pg.evaluate(() => document.querySelector('main').innerText.replace(/[\u2066\u2069]/g, '')), over = () => pg.evaluate(() => { const m = document.querySelector('main'); return m.scrollWidth - m.clientWidth; });
    await pg.waitForSelector('[data-c="الإضاءة"]'); if (SHOT) await pg.screenshot({ path: SHOT + '/ks' + w + 'a.png' }); ok(await over() <= 0, W + ': البداية بأقسامها بلا فيض');
    await pg.click('[data-c="الإضاءة"]'); let t = await T(); ok(/430EX II/.test(t) && /متوفّر في فرع/.test(t) && /غير متوفّر حالياً/.test(t) && !/سرّي/.test(t) && !/€|البائع/.test(t) && await over() <= 0, W + ': القسم: السعر والتوفّر، وبلا سعر ما بيطلع، وكلفة الاسم مخفية');
    await pg.selectOption('#br', 'haleb'); t = await T(); ok(/متوفّر في هذا الفرع/.test(t), W + ': الفرع المختار');
    if (SHOT) await pg.screenshot({ path: SHOT + '/ks' + w + 'b.png' });
    await pg.fill('#q', 'فلاش كانون'); await pg.waitForTimeout(500); t = await T(); ok(/430EX/.test(t) && !/50mm|YN560/.test(t), W + ': بحث بالعربي'); await pg.fill('#q', 'زززققق'); await pg.waitForTimeout(500); ok(/لم نجد/.test(await T()), W + ': ما في ⇒ رسالة واضحة');
    await pg.evaluate(() => __scan('4549292037692', {})); await pg.waitForSelector('#item #price', { timeout: 5000 }); await pg.waitForSelector('#sp table', { timeout: 8000 }); t = await T();
    ok(/\$110/.test(t) && /S\.P/.test(t) && /رقم التوجيه/.test(t) && /خيارات مشابهة/.test(t) && /YN560 III/.test(t) && !/41\.37|\b93\b/.test(t) && await over() <= 0, W + ': مسح باركود الشركة ⇒ السعر والمواصفات والخيارات');
    ok(await pg.locator('#th button').count() === 2, W + ': الصور'); await pg.waitForSelector('#qr img', { timeout: 9000 }); ok(true, W + ': رمز للهاتف'); if (SHOT) { await pg.waitForTimeout(300); await pg.screenshot({ path: SHOT + '/ks' + w + 'c.png' }); }
    ok(await pg.evaluate(() => [...document.querySelectorAll('button,select,input')].filter(b => b.id !== 'gmt-mic' && b.getClientRects().length).every(b => b.getBoundingClientRect().height >= 44)), W + ': كلّ الأزرار بتنكبس بالإصبع');
    await pg.click('#inshop'); await pg.waitForFunction(() => localStorage.getItem('cart_test'), null, { timeout: 8000 }); ok(/direct=1#product=p_77/.test(await pg.getAttribute('#fr', 'src')), W + ': المتجر بينفتح عالمنتج نفسه');
    await pg.click('#back'); await pg.waitForTimeout(600); ok(await pg.evaluate(() => localStorage.getItem('cart_test') === null && localStorage.getItem('gmt_kiosk_branch') === 'haleb'), W + ': سلّة الزبون انمسحت والفرع ضلّ');
    await pg.waitForSelector('#bye:not([hidden])', { timeout: 12000 }); await pg.click('#stay'); ok(await pg.isVisible('#item'), W + ': «ما زلت هنا» بتكمّل'); await pg.waitForSelector('#bye:not([hidden])', { timeout: 12000 }); await pg.waitForSelector('#start:not([hidden])', { timeout: 20000 }); ok(await pg.inputValue('#q') === '', W + ': تركها ⇒ رجعت للبداية');
    const q = await pg.evaluate(() => __q.filter(u => /products\?/.test(u))); ok(q.length > 3 && !q.some(u => /cost|wholesale|select=\*|select=[^&]*(?:haleb|daraa|homs)/.test(u)), W + ': ولا طلب جاب كلفة أو كمّية');
    ok(!(await pg.evaluate(() => /[\u{1F300}-\u{1FAFF}\u2705\u274C]/u.test(document.body.innerText))), W + ': بلا رموز تعبيرية'); const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
