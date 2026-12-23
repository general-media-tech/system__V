// (POS-F30g · CRIT-F06 · seq 2495) نقطة البيع على موبايل ضعيف: البحث ما بيعيد الرسم مع كلّ حرف · الفواتير بتنرسم ٣٠ والباقي مع النزول، وولا فاتورة بتضيع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const U = () => require('crypto').randomUUID();
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', Array.from({ length: 240 }, (_, i) => ({ name: 'بطارية كاميرا R' + i, barcode: 'SPD' + String(i).padStart(4, '0'), price: 10 + i, wholesale_price: 8, daraa: 2 })));
  const I = Array.from({ length: 95 }, (_, i) => ({ id: U(), inv_number: '80 1-12#' + String(i).padStart(6, '0'), customer_name: 'زبون رقم' + i, customer_phone: '0933' + (100000 + i), total: 50, paid_amount: i === 93 ? 10 : 50, remaining_amount: i === 93 ? 40 : 0, payment_status: i === 93 ? 'partial' : 'paid', sale_type: 'نقدي', branch_key: 'daraa', created_at: new Date(Date.now() - i * 36e5).toISOString() }));
  await H.call('/rest/v1/invoices', I);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { window.__n = 0; const f = window.renderProds; window.renderProds = renderProds = function () { window.__n++; return f.apply(this, arguments); }; });
  await pg.focus('#searchInput'); await pg.keyboard.type('كاميرا R12', { delay: 35 }); await pg.waitForTimeout(500);
  const s = await pg.evaluate(() => [window.__n, document.getElementById('prodsLabel').textContent, document.querySelectorAll('#prodsGrid .prod-card, .prod-card').length]);
  ok(s[0] <= 3 && s[0] >= 1, '١٠ حروف ورا بعض ⇒ القائمة انرسمت ' + s[0] + ' مرّة (كانت ١٠)');
  ok(/المنتجات \(1[0-9]?\)/.test(s[1]) && s[2] > 0, 'والنتيجة صحّ: ' + s[1].slice(0, 40));
  await pg.fill('#searchInput', ''); await pg.waitForTimeout(400);
  await pg.evaluate(() => openInvoiceHistory()); await pg.waitForSelector('#inv-hist-list [data-invid]', { timeout: 15000 }); await pg.waitForTimeout(700);
  const n = () => pg.evaluate(() => document.querySelectorAll('#inv-hist-list [data-invid]').length), n0 = await n(); ok(n0 >= 30 && n0 < 95, '95 فاتورة ⇒ انرسم بالأوّل ' + n0);
  for (let i = 0; i < 14; i++) { await pg.evaluate(() => { const e = document.scrollingElement; e.scrollTo(0, e.scrollHeight); }); await pg.waitForTimeout(150); }
  const ids = await pg.evaluate(() => [...document.querySelectorAll('#inv-hist-list [data-invid]')].map(e => e.dataset.invid)); ok(ids.length === 95 && new Set(ids).size === 95 && ids.join() === I.map(x => x.id).join(), 'مع النزول بيكملوا الـ95 بالترتيب وبلا تكرار: ' + ids.length);
  ok(await pg.evaluate(() => !document.querySelector('[data-hist-end]')), 'ما بيضلّ فراغ بآخر القائمة');
  await pg.fill('#inv-hist-q', 'رقم90'); await pg.waitForTimeout(500); ok(await n() === 1, 'البحث بيلاقي فاتورة لسّا ما انرسمت');
  await pg.fill('#inv-hist-q', ''); await pg.waitForTimeout(500); await pg.evaluate(() => document.querySelector('[data-ihf="__left"]').click()); await pg.waitForTimeout(200); ok(await n() === 1, 'وفلتر «عليه باقي» كمان');
  await pg.evaluate(() => document.querySelector('[data-ihf="all"]').click()); await pg.waitForTimeout(500); const n1 = await n(); ok(n1 >= 30, 'رجوع للكلّ ⇒ القائمة بترجع: ' + n1);
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR/.test(x)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
