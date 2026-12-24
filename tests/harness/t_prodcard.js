// (PUR-F87 · seq 2675) من بند فاتورة الشراء: كلّ تفاصيل المنتج متل الجرد (صور · أسعار · فروع · مواصفات · حركة) بلا ما تطلع من الفاتورة · قراءة بس
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const px = c => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90" fill="' + c + '"/></svg>');
  const [A] = await H.call('/rest/v1/products', [{ name: 'فلاش تفاصيل', barcode: '6272548200202', maker_barcode: '4549292037692', price: 100, wholesale_price: 80, net_cost: 50, cost_price: 24.71, haleb: 3, daraa: 1, in_transit: { daraa: 2 }, image_url: px('red'), images: [px('red'), px('green'), px('blue')], brand: 'Yongnuo', specs: { __desc: 'وصف الفلاش هون', 'رقم التوجيه': '58' }, compat: 'كانون' }]);
  await H.call('/rest/v1/import_log', [{ id: 985, inv_number: 'IMP-PC-1', inv_type: 'china', status: 'arrived', supplier: 'م', total_amount: 74, items_snapshot: [{ id: A.id, name: A.name, barcode: A.barcode, qty: 3, unit_price: 24.71 }], created_at: new Date().toISOString() }]);
  const b0 = JSON.stringify((await H.call('/__dump', undefined, 'GET')).products);
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const W = w + '', o = await H.open('purchase.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6000 }), pg = o.pg;
    await pg.evaluate(id => GMTPoItem.open(id, { line: { id, name: 'فلاش تفاصيل', qty: 3, unit_price: 24.71 }, invId: 985, invNumber: 'IMP-PC-1' }), A.id);
    await pg.click('button:has-text("كلّ تفاصيل المنتج وصوره")', { timeout: 9000 }); await pg.waitForSelector('#gmt-prodcard [data-pcd-i="2"]', { timeout: 12000 });
    const r = await pg.evaluate(() => { const b = document.querySelector('#gmt-prodcard [data-pcd]'), m = document.querySelector('#gmt-prodcard .gmt-modal-body'); return { t: b.innerText, im: b.querySelectorAll('[data-pcd-i]').length, over: m.scrollWidth - m.clientWidth, top: document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('#gmt-prodcard') !== null, small: [...b.querySelectorAll('.pcd-b')].filter(x => x.offsetHeight < 44).length }; });
    ok(r.top && r.im === 3 && r.over <= 0 && !r.small, W + ': فوق الفاتورة · ٣ صور · بلا زحلقة ' + JSON.stringify({ im: r.im, over: r.over, top: r.top }));
    ok(/المخزون: 4 · جاي 2/.test(r.t) && /\$100/.test(r.t) && /وصف الفلاش هون/.test(r.t) && /رقم التوجيه/.test(r.t) && /4549292037692/.test(r.t), W + ': المخزون والسعر والوصف والمواصفات');
    ok(/•••/.test(r.t) && !/24\.71|\$80/.test(r.t), W + ': الجملة والكلفة مخبّايين أوّل شي'); await pg.click('button:has-text("أظهر الجملة والكلفة")'); ok(/\$80/.test(await pg.innerText('#gmt-prodcard [data-pcd]')) && /24\.71/.test(await pg.innerText('#gmt-prodcard [data-pcd]')), W + ': «أظهر» بيبيّنهم للأدمن');
    if (SHOT) { await pg.waitForTimeout(400); await pg.screenshot({ path: SHOT + '/pcd' + w + '.png' }); }
    await pg.click('#gmt-prodcard [data-pcd-i="1"]'); await pg.waitForSelector('#gmt-gal', { timeout: 6000 }); ok(true, W + ': الصورة بتنفتح كبيرة'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => !document.getElementById('gmt-gal') && !!document.getElementById('gmt-prodcard')), W + ': Esc بيسكّر الصورة بس');
    await pg.click('#gmt-prodcard button:has-text("الحركة والفواتير")'); await pg.waitForSelector('#movement-modal', { timeout: 9000 }); ok(await pg.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!(e && e.closest('#movement-modal')); }), W + ': الحركة فوق الكلّ');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); if (await pg.$('#gmt-prodcard')) await pg.click('#gmt-prodcard [data-gmt-modal-x]'); await pg.waitForTimeout(300); ok(await pg.evaluate(() => !document.getElementById('gmt-prodcard') && !!document.querySelector('[data-poitem]')), W + ': تسكير ⇐ رجوع لتفاصيل البند');
    if (w > 700) { await pg.evaluate(() => { GMTRole.isAdmin = () => false; }); await pg.evaluate(id => GMTProdCard.open(id), A.id); await pg.waitForSelector('#gmt-prodcard [data-pcd-stock]'); ok(!(await pg.$('#gmt-prodcard [data-pcd-priv]')) && !/الكلفة/.test(await pg.innerText('#gmt-prodcard [data-pcd]')), 'الموظّف: ولا جملة ولا كلفة'); }
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  ok(JSON.stringify((await H.call('/__dump', undefined, 'GET')).products) === b0, 'ولا شي انكتب عالمنتج');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
