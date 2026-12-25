// (المالك seq 2755) المزيد بلا حشرة · البصمة بإعدادات الحساب (أدمن وموظّف) · «خدني» بيفتح القائمة وبيأشّر · أسماء بلا منتج بقائمة منسدلة وصور · فاتورة بملاحظة «تسوية» مو تسوية · بطارية إضافية · شنطة/حقيبة
const H = require('./h.js'), PR = require('../../gmt-pricereview.js'), MS = require('../../gmt-missing.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; }, only = process.env.PART || '';
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)), page = encodeURI('مراجعة_الأسعار_والمشتريات.html');
(async () => {
  /* ① الحساب الصافي */
  const B = PR.buys([{ supplier: 'MAMEN', inv_number: 'CN-1', shipping_notes: 'راجع فواتير التسوية والجرد', inv_type: 'china', status: 'arrived', inv_date: '2026-05-01', cost_shipping: 20, items_snapshot: [{ id: 'a', qty: 10, unit_price: 10 }] },
    { supplier: 'تسوية جرد', inv_number: 'ST-1', status: 'arrived', items_snapshot: [{ id: 'b', qty: 1, unit_price: 5 }] }, { supplier: 'أوروبا', inv_number: 'EU-1', status: 'transit', items_snapshot: [{ id: 'c', qty: 2, unit_price: 800 }] }, { supplier: 'x', inv_number: 'X', status: 'cancelled', items_snapshot: [{ id: 'd', qty: 2, unit_price: 8 }] }],
    [{ product_id: 'e', supplier_name: 'سمارت', qty: 10, unit_cost: 10 }, { product_id: 'f', supplier_name: 's', voided: true }]), g = i => B.find(x => x.product_id === i);
  ok(g('a') && g('a').last_cost === 12, 'فاتورة فيها كلمة «تسوية» بملاحظة الشحن بتضلّ فاتورة، وكلفتها مع الشحن'); ok(!g('b') && !g('d') && !g('f'), 'تسوية وملغية وملغى من القديم: لأ'); ok(g('c').transit === 2 && g('c').inv[0].way, 'بالطريق = إله فاتورة'); ok(g('e').last_cost === 10 && g('e').inv[0].old, 'بضاعة قديمة = مصدر شراء');
  const M = MS.core([{ id: 'a', name: 'a', price: 20, cost_price: 0 }], { avg: B, purchases: [] })[0]; ok(M.miss.indexOf('inv') < 0 && M.last === 12 && M.from.n === 'CN-1', 'المنتج مو «بلا فاتورة» وكلفته جاهزة');
  /* ② البحث */
  global.window = global; global.GMT_COMPAT_NOLOAD = true; require('../../gmt-compat-kb.js'); global.GMTKit = require('../../gmt-kit.js'); const N = require('../../gmt-relnet.js'); require('../../gmt-suggest.js'); delete global.window;
  const Q = ['شنتاية ظهر', 'حقيبة كتف', 'Canon Backpack', 'جنطة درون', 'Camera bag'].map((x, i) => ({ id: i, name: x })); ok(['شنطة', 'حقيبة', 'جنطة', 'شنته', 'bag', 'شنتاية'].every(q => GMTSuggest.filter(q, Q).length === 5), 'شنطة = حقيبة = جنطة = شنته = bag');
  const cam = { id: 'k', name: 'Canon EOS R50', cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون جديدة', specs: { __model: 'EOS R50' }, compat: 'بطارية LP-E17' }, bat = { id: 'b17', name: 'Canon LP-E17 Original', cat_main: 'إكسسوارات الكاميرا', cat_sub: 'بطاريات وشواحن', compat: 'Canon EOS 250D · R50' }, b6 = { id: 'b6', name: 'Canon LP-E6', cat_main: 'إكسسوارات الكاميرا', cat_sub: 'بطاريات وشواحن', compat: 'Canon EOS 70D' };
  const X = N.extra('بطارية إضافية', [cam], [cam, bat, b6]); ok(X.length === 1 && X[0].p.id === 'b17', '«بطارية إضافية» مع R50 ⇐ LP-E17 بس'); ok(!N.generic('بطارية LP-E6') && !N.generic('بطارية وهمية e12') && N.generic('شاحن دبل') === 'chg', 'فيها موديل ⇐ مو عامّة');
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'Canon EOS R50', price: 700, cost_price: 500, haleb: 1, cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون جديدة', specs: { __model: 'EOS R50' }, compat: 'بطارية LP-E17', image_url: 'logo.jpg' }, { name: 'Canon LP-E17 Original', price: 65, cost_price: 40, haleb: 3, cat_main: 'إكسسوارات الكاميرا', cat_sub: 'بطاريات وشواحن', compat: 'Canon EOS 250D · R50', image_url: 'logo.jpg' }, { name: 'لوح مامن تجربة', price: 35, cost_price: 0, haleb: 2, image_url: 'logo.jpg' }]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'CN-77', supplier: 'MAMEN', shipping_notes: 'فواتير التسوية', status: 'arrived', inv_type: 'china', inv_date: '2026-05-01', items_snapshot: [{ id: P[2].id, qty: 5, unit_price: 12 }] }]);
  await H.call('/rest/v1/gmt_orders', [{ customer_name: 'تجربة', product: 'x', price: 80, status: 'shipped', items_json: JSON.stringify([{ name: 'غرض مكتوب باليد غريب', qty: 1 }]), created_at: new Date().toISOString() }]);
  const job = {
    /* ③ مراجعة الأسعار */
    pr: async () => {
      const { browser, pg, errs } = await H.open(page + '?tab=ms', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
      await pg.fill('#pane-ms input[type=search]', 'مامن تجربة'); await pg.waitForTimeout(500); const t = await pg.locator('[data-ms="' + P[2].id + '"]').innerText(); ok(/اعتمد الكلفة/.test(t) && /CN-77/.test(t) && !/بلا فاتورة/.test(t) && /سعر البيع موجود/.test(t), 'اللوح: كبسة «اعتمد الكلفة» ومعها رقم الفاتورة');
      if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/ms.png' });
      await pg.click('[data-ms="' + P[2].id + '"] [data-ms-take]'); await pg.waitForTimeout(1200); const d = await H.call('/rest/v1/products?id=eq.' + P[2].id + '&select=cost_price', undefined, 'GET'); ok(Number(d[0].cost_price) === 12, 'والكلفة انحفظت');
      await pg.click('[data-tab=nm]'); await pg.waitForSelector('[data-nm-ar]', { timeout: 9000 }); await pg.click('[data-nm-ar]'); await pg.waitForTimeout(400);
      ok(await pg.evaluate(() => document.querySelectorAll('.pk-l:not([hidden]) button').length > 3 && !!document.querySelector('.pk-l:not([hidden]) img')), 'السهم بيفتح قائمة منتجات بصورها'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/nm.png' });
      await pg.fill('[data-nm-q]', 'LP-E17'); await pg.waitForTimeout(500); await pg.click('.pk-l:not([hidden]) button'); await pg.waitForTimeout(1200); const a = await H.call('/rest/v1/gmt_settings?key=eq.order_alias&select=value', undefined, 'GET'); ok(a[0] && a[0].value.includes(P[1].id), 'والكبسة بتربط الاسم');
      const tab = async t => { await pg.locator('.tabs button', { hasText: t }).click(); await pg.waitForTimeout(500); return pg.evaluate(() => document.querySelector('.tabs .on, .tabs [aria-selected=true]')?.innerText || ''); };
      ok((await tab('اقتراحات الأسعار')).includes('اقتراحات'), 'تبويب اقتراحات الأسعار بيفتح'); ok((await tab('وين راح المشترى')).includes('وين راح'), 'تبويب وين راح المشترى بيفتح'); ok((await tab('أسماء بلا منتج')).includes('أسماء'), 'تبويب أسماء بلا منتج بيفتح');
      await pg.locator('button', { hasText: 'فحصٌ جديد' }).first().click(); await pg.waitForTimeout(2500);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا طفح'); const e = clean(errs); ok(!e.length, 'بلا أخطاء ' + e.join('|').slice(0, 200)); await browser.close();
    },
    /* ④ شو الجديد + إعدادات الحساب */
    wn: async () => {
      for (const [who, init] of [['موظّف', H.STAFF_INIT], ['أدمن', H.ADMIN_INIT]]) {
        const { browser, pg, errs } = await H.open('home.html?wn=1297', { init, w: 390, h: 844, mobile: true, wait: 3000 });
        ok(await pg.waitForFunction(() => { const b = document.querySelector('[data-me-pin]'); return b && b.classList.contains('gwn-target'); }, null, { timeout: 12000 }).then(() => 1, () => 0), who + ': «خدني» فتح إعدادات الحساب وأشّر على البصمة'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/me-' + (who === 'أدمن' ? 'a' : 's') + '.png' });
        if (who === 'أدمن') ok(/%D8%A3%D9%85|الأمان_والمستخدمون/.test(await pg.locator('a', { hasText: 'حسابات الموظّفين ورموزهم' }).first().getAttribute('href') || ''), 'أدمن: «حسابات الموظّفين ورموزهم» بتاخد لصفحة الأمان');
        await pg.click('[data-me-pin]'); ok(await pg.waitForSelector('#gmt-pin-set', { timeout: 9000 }).then(() => 1, () => 0), who + ': وبتفتح شاشة الرمز');
        await pg.click('#gmt-pin-set [data-gmt-close]'); await pg.waitForTimeout(900); await pg.evaluate(() => GMTWhatsNew.open()); await pg.waitForSelector('[data-wn-g]', { timeout: 5000 }); const L = await pg.evaluate(() => [...document.querySelectorAll('[data-wn-try="1297"]')].map(x => x.innerText)); ok(L.length === (who === 'أدمن' ? 4 : 3), who + ': زرّ لكلّ ميزة ' + L.length);
        if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('[data-wn-try="1297"]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: process.env.SHOT + '/wn.png' }); } const e = clean(errs); ok(!e.length, 'بلا أخطاء ' + e.join('|').slice(0, 200)); await browser.close();
      }
    },
    pos: async () => {
      const { browser, pg, errs } = await H.open('pos.html?wn=1297&wg=1', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
      ok(await pg.waitForFunction(() => { const b = document.querySelector('#gmt-talk-menu'); return b && b.getBoundingClientRect().height > 0 && b.classList.contains('gwn-target'); }, null, { timeout: 14000 }).then(() => 1, () => 0), 'نقطة البيع: فتح ☰ وأشّر على «رسائل الإدارة»'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/pos-wn.png' });
      pg.evaluate(() => { GMTAsk.choose('المزيد', { title: 'المزيد', choices: ['صدّر ملفّ إكسل', 'صدّر CSV', 'كمّل من ملفّ', 'القطع اللي بلا باركود', 'امسح كلّ شي وابدأ من جديد', 'اطبع', 'شارك'].map((t, i) => ({ k: i, t })) }); }).catch(() => {}); await pg.waitForSelector('.gmtask-ft.ls', { timeout: 6000 });
      const W = await pg.evaluate(() => { const b = [...document.querySelectorAll('.gmtask-ft.ls .gmtask-b')].map(x => x.getBoundingClientRect()); return { min: Math.min(...b.map(r => r.width)), h: Math.max(...b.map(r => r.height)), n: b.length }; }); ok(W.n === 8 && W.min >= 130 && W.h < 80, 'ثمن أزرار بلا حشرة: أضيقها ' + Math.round(W.min) + ' وأعلاها ' + Math.round(W.h)); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/more.png' });
      const e = clean(errs); ok(!e.length, 'بلا أخطاء ' + e.join('|').slice(0, 200)); await browser.close();
    },
    /* ⑤ الأوردرات */
    ord: async () => {
      const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 1200, h: 900, wait: 5000 });
      const r = await pg.evaluate(async () => { const c = document.getElementById('add-items-container'); c.innerHTML = ''; addItemRow('add', 'Canon EOS R50', 1); addItemRow('add', 'بطارية إضافية', 1, { state: 'choose', raw: 'بطارية إضافية', cands: [] }); await resolveExtras(c); return [...c.querySelectorAll('.item-row')].map(x => x.querySelector('[data-field="name"]').value + '|' + (x.dataset.state || '')); });
      ok(/^Canon LP-E17 Original\|ok$/.test(r[1]), '«بطارية إضافية» مع R50 ⇐ ' + r[1]); const e = clean(errs); ok(!e.length, 'بلا أخطاء ' + e.join('|').slice(0, 200)); await browser.close();
    }
  };
  for (const k of Object.keys(job)) if (!only || only.split(',').includes(k)) await job[k]();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
