// SH-F52 م٣ (المالك seq 2671 «بنقطة البيع كل فاتورة الها اسم المشتري ويمكن البحث والها رقم فريد وايضا في زر عرض الفاتورة … وابني شبكة»)
// سجلّ الفواتير: زرّ «🧾 عرض الفاتورة» صريح + «👤 كلّ فواتير الزبون» · تفاصيل الفاتورة: «ابحث جوّا الفاتورة» + «شو ناقصها»
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', ['Canon 700D body', 'بطارية LP-E6', 'شاحن LC-E6E', 'عدسة 50mm', 'فلاش YN560', 'ترايبود'].map((nm, i) => ({ name: nm, barcode: 'PB' + i, price: 20 + i, daraa: 5 })));
  const now = Date.now(), iso = k => new Date(now - k * 60000).toISOString();
  const [A, B] = await H.call('/rest/v1/invoices', [
    { inv_number: 'S-5501', customer_name: 'أحمد سالم', customer_phone: '0933000111', total: 135, branch_key: 'daraa', branch_name: 'درعا', payment_status: 'paid', review_status: 'pending', created_at: iso(5) },
    { inv_number: 'S-5502', customer_name: 'ليلى', customer_phone: '0944000222', total: 20, branch_key: 'daraa', branch_name: 'درعا', payment_status: 'paid', review_status: 'pending', created_at: iso(3) }]);
  await H.call('/rest/v1/invoice_items', P.map((p, i) => ({ invoice_id: A.id, product_id: p.id, product_name: p.name, branch_key: 'daraa', qty: 1, unit_price: 20 + i, actual_price: 20 + i, total: 20 + i })).concat([{ invoice_id: A.id, product_id: P[0].id, product_name: P[0].name, branch_key: 'daraa', qty: 1, unit_price: 20, total: 20 }, { invoice_id: B.id, product_id: P[1].id, product_name: P[1].name, branch_key: 'daraa', qty: 1, unit_price: 21, total: 21 }]));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const W = w + '', o = await H.open('pos.html', { init: H.STAFF_INIT, w, h, mobile, wait: 7000 }), pg = o.pg;
    await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1800)); });
    await pg.waitForSelector('[data-inv-view]', { timeout: 9000 });
    const cards = await pg.evaluate(() => [...document.querySelectorAll('#inv-hist-list [data-invid]')].filter(e => e.hasAttribute('data-inv-view')).length);
    ok(cards >= 2, W + ': كلّ فاتورة بزرّ «🧾 عرض الفاتورة» (' + cards + ')');
    ok(await pg.evaluate(() => [...document.querySelectorAll('[data-inv-view]')].every(b => b.offsetHeight >= 40)), W + ': الزرّ كبير كفاية للإصبع');
    ok(await pg.evaluate(() => /أحمد سالم/.test(document.getElementById('inv-hist-list').textContent) && /S-5501/.test(document.getElementById('inv-hist-list').textContent)), W + ': اسم المشتري ورقم الفاتورة الفريد بالكرت');
    // البحث بالسجلّ (موجود) لسّا شغّال
    await pg.fill('#inv-hist-q', 'ليلى'); await pg.waitForTimeout(700);
    ok(await pg.evaluate(() => document.querySelectorAll('#inv-hist-list [data-inv-view]').length) === 1, W + ': البحث باسم المشتري');
    await pg.fill('#inv-hist-q', ''); await pg.waitForTimeout(700);
    // شبكة: من الفاتورة للزبون
    await pg.evaluate(() => document.querySelector('[data-inv-cust][data-nm="أحمد سالم"]').click()); await pg.waitForTimeout(1500);
    ok(await pg.evaluate(() => { const t = document.getElementById('inv-hist-list').textContent; return /S-5501/.test(t) && !/S-5502/.test(t); }), W + ': «👤 كلّ فواتير الزبون» بتعرض فواتيره بس');
    ok(await pg.evaluate(() => !document.querySelector('[data-inv-cust]')), W + ': وهو مفلتر ما في داعي لزرّ الزبون');
    await pg.evaluate(() => clearCustomerInvoiceFilter()); await pg.waitForTimeout(700);
    // عرض الفاتورة + البحث جوّاها
    await pg.evaluate(id => document.querySelector('[data-inv-view][data-invid="' + id + '"]').click(), String(A.id));
    await pg.waitForSelector('#idm-items-list', { timeout: 9000 }); await pg.waitForFunction(() => document.querySelector('.gis[data-gis="pos-idm"] input'), null, { timeout: 9000 });
    const vis = () => pg.evaluate(() => [...document.getElementById('idm-items-list').children].filter(d => getComputedStyle(d).display !== 'none').length);
    ok(await vis() === 7, W + ': «ابحث جوّا الفاتورة» فوق بنودها السبعة');
    ok(await pg.evaluate(() => !document.activeElement || !document.activeElement.matches('.gis input')), W + ': بلا تركيز تلقائي (المسحة بتضلّ للقارئ)');
    await pg.fill('.gis[data-gis="pos-idm"] input', 'شاحن'); await pg.waitForTimeout(300); ok(await vis() === 1, W + ': «شاحن» ⇒ سطر واحد');
    await pg.fill('.gis[data-gis="pos-idm"] input', ''); await pg.waitForTimeout(300);
    await pg.click('.gis[data-gis="pos-idm"] [data-gis-c="dup"]'); ok(await vis() === 2, W + ': «مكرّر بأكتر من سطر» ⇒ السطرين');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), W + ': بلا زحلقة عرضية');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
