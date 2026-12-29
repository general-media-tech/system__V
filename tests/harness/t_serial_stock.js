// (INV-F40c · F39e · F41a · نواقص القطعة) «سجلّ الأجهزة»: أجهزة بلا أرقام n من m · إضافة رقم · باركود المنتج/الشركة · الكلفة للأدمن بس · النواقص والفلتر · ربط بفاتورة · إلغاء
// كلّ الأرقام اصطناعية. لا كمّيات ولا كلفة منتج بتتغيّر.
const H = require('./h.js'), OUT = process.env.GMT_OUT || '/tmp/gmt-out', PAGE = 'سجل_الأجهزة.html';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
const T = (pg, q) => pg.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, q);
const type = async (pg, v) => { await pg.fill('#gmt-serial-entry [data-se-in]', v); await pg.press('#gmt-serial-entry [data-se-in]', 'Enter'); await sleep(500); return T(pg, '#gmt-serial-entry [data-se-msg]'); };
(async () => {
  await H.seed();
  const [A, B, C, D] = await H.call('/rest/v1/products', [
    { name: 'كاميرا مخزون', barcode: '5481000000017', price: 200, cost_price: 118, haleb: 3, daraa: 2, serial_req: 'serial', category: 'الكاميرات › كاميرات كانون جديدة' },
    { name: 'درون مخزون', barcode: 'SS-B', price: 300, cost_price: 200, haleb: 0, daraa: 1, category: 'الدرونات › درونات' },
    { name: 'فلتر عدسة', barcode: 'SS-C', price: 5, haleb: 9, category: 'إكسسوارات الكاميرا › فلاتر العدسات' }, { name: 'كاميرا خالصة', barcode: 'SS-D', price: 5, haleb: 0, daraa: 0, serial_req: 'serial' }]);
  await H.call('/rest/v1/gmt_serials', [
    { code: 'SSA0001X1', kind: 'serial', product_id: A.id, product_name: A.name, status: 'in_stock', branch_key: 'haleb', purchase_cost: 120.0833, purchased_at: '2026-12-01T00:00:00Z', purchase_ref: 'EU-SS-1', purchase_invoice_id: 7, missing: '[{"k":"كرتونة","n":1}]', history: [] },
    { code: 'SSA0002X2', kind: 'serial', product_id: A.id, product_name: A.name, status: 'sold', branch_key: 'haleb', purchase_cost: 110, sale_invoice_id: '55', sale_inv_number: 'S-55', history: [] },
    { code: 'SSA0003X3', kind: 'serial', product_id: A.id, product_name: A.name, status: 'sold', branch_key: 'haleb', purchase_cost: 130, sale_invoice_id: '55', sale_inv_number: 'S-55', history: [] },
    { code: 'SSB0009X9', kind: 'serial', product_id: C.id, product_name: 'غير منتج', status: 'in_stock', branch_key: 'haleb', history: [] }]);
  await H.call('/rest/v1/import_log', [{ id: 881, inv_number: 'IMP-SS-1', inv_type: 'china', status: 'arrived', transferred: true, inv_date: '2026-10-10', cost_shipping: 20, items_snapshot: [{ id: A.id, name: A.name, qty: 2, unit_price: 100, orig_unit_price: 100 }] }]);
  const st0 = JSON.stringify((await dump()).products.map(p => [p.id, p.haleb, p.daraa, p.cost_price, p.price]));
  for (const W of [390, 1366]) {
    const { browser, pg, errs } = await H.open(PAGE + '?tab=need', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 3500 });
    try {
      await pg.waitForSelector('[data-gss-prod]', { timeout: 10000 });
      if (W === 390) {
        ok(/1 من 6/.test(await T(pg, '[data-gss-sum]')) && /الباقي 5/.test(await T(pg, '[data-gss-sum]')), 'الملخّص: مسجَّل ١ من ٦ · الباقي ٥ — ' + await T(pg, '[data-gss-sum]'));
        const r = await pg.evaluate(() => [...document.querySelectorAll('[data-gss-row]')].map(x => x.innerText.replace(/\s+/g, ' ')));
        ok(r.length === 3 && r.some(x => /حلب: 1 من 3 .*الباقي 2/.test(x)) && r.some(x => /درعا: 0 من 2/.test(x)), 'لكلّ منتج وفرع n من m · الفلتر مو جهاز ⇒ برّا · رصيد صفر ⇒ برّا: ' + r.join(' | '));
        await pg.screenshot({ path: OUT + '/gss_need_390.png', fullPage: true });
        await pg.selectOption('[data-gss-b]', 'daraa'); ok(/0 من 3/.test(await T(pg, '[data-gss-sum]')), 'فلتر الفرع (درعا) ⇒ ٠ من ٣'); await pg.selectOption('[data-gss-b]', '');
        await pg.fill('[data-gss-q]', 'درون'); ok(await pg.evaluate(() => document.querySelectorAll('[data-gss-prod]').length) === 1, 'البحث بالاسم'); await pg.fill('[data-gss-q]', '');
        // إضافة رقم
        await pg.click('[data-gss-add="' + A.id + '|haleb"]'); await pg.waitForSelector('#gmt-serial-entry');
        ok(/حلب/.test(await T(pg, '#gmt-serial-entry')) && /الباقي 2/.test(await T(pg, '#gmt-serial-entry')) && !!(await pg.$('[data-se-cam]')) && !!(await pg.$('[data-se-photo]')), 'النافذة: الفرع والباقي · كتابة/ماسح + كاميرا + صورة ملصق');
        await pg.screenshot({ path: OUT + '/gss_add_390.png' });
        ok(/مسجَّل من قبل/.test(await type(pg, 'SSA0001X1')), 'رقم مسجَّل ⇒ مرفوض'); ok(/مبيع/.test(await type(pg, 'SSA0002X2')), 'رقم مبيع ⇒ مرفوض'); ok(/لمنتج ثاني/.test(await type(pg, 'SSB0009X9')), 'رقم لمنتج ثاني ⇒ مرفوض');
        await type(pg, '6937224131774'); await sleep(1200); ok(/باركود الشركة/.test(await T(pg, '[data-gmt-undo-bar]')) && !(await pg.$('.gmtask-bx')), 'مسح EAN العلبة ⇒ بينحفظ باركود الشركة فوراً مع «↶ تراجع» (مو رقم قطعة · SH-F08)');
        await pg.evaluate(() => document.querySelector('[data-gmt-undo-bar] [data-u]').click()); await sleep(900); ok(!(await dump()).products.find(p => p.id === A.id).maker_barcode, 'التراجع شال باركود الشركة');
        await type(pg, '6937224131774'); await sleep(1200);
        ok((await dump()).products.find(p => p.id === A.id).maker_barcode === '6937224131774', 'انحفظ maker_barcode للمنتج');
        await type(pg, '063031001611'); await sleep(200); const cb = await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b')].map(b => b.textContent)); ok(cb.some(t => /063031001611/.test(t)), 'رقم صرف (كاميرا كانون) ⇒ بيسأل بالرقم نفسه (كان الزرّ «undefined» وما بينحفظ أبداً) ' + cb.join('|'));
        await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b')].find(b => /063031001611/.test(b.textContent)).click()); await sleep(600);
        await type(pg, 'SSN12345678'); await pg.click('#gmt-serial-entry [data-se-ok]'); await sleep(1800);
        const g = (await dump()).gmt_serials.filter(x => ['063031001611', 'SSN12345678'].includes(x.code));
        ok(g.length === 2 && g.every(x => x.status === 'in_stock' && x.branch_key === 'haleb' && String(x.product_id) === String(A.id) && x.purchase_cost == null && x.history[0].ev === 'registered'), 'انحفظوا بفرعهم بلا كلفة مخترعة');
        ok(/من أيّ فاتورة شراء هالـ2 قطع/.test(await T(pg, '.gmtask-bx')), 'بعد التسجيل ⇒ سؤال واحد «من أيّ فاتورة»'); await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b')].find(b => /بعدين/.test(b.textContent)).click()); await sleep(500);
        ok(/3 من 6/.test(await T(pg, '[data-gss-sum]')) && !(await pg.$('[data-gss-add="' + A.id + '|haleb"]')), 'القائمة تحدّثت: ٣ من ٦ وحلب اكتملت');
        // تفعيل طلب الرقم للدرون
        await pg.click('[data-gss-enable="' + B.id + '"]'); await sleep(300); await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b')].find(b => /S\/N/.test(b.textContent)).click()); await sleep(800);
        ok((await dump()).products.find(p => p.id === B.id).serial_req === 'serial', '«خلّي البيع يطلبه» بقرار صريح ⇒ serial_req');
        // بحث برقم جديد ⇒ سجّله
        await pg.click('[data-tab="find"]'); await pg.fill('#q', 'SSD55555555'); await pg.click('#go'); await pg.waitForSelector('[data-reg]'); await pg.click('[data-reg]'); await pg.waitForSelector('[data-gss-pending]');
        await pg.click('[data-gss-add="' + B.id + '|daraa"]'); await sleep(1200); ok(/SSD55555555/.test(await T(pg, '#gmt-serial-entry [data-se-list]')), 'رقم غير مسجَّل ⇒ «سجّله» ⇒ جاهز بنافذة الإضافة'); await pg.click('[data-se-x]');
        // باركود المنتج وباركود الشركة
        for (const c of ['5481000000017', '6937224131774']) { await pg.click('[data-tab="find"]').catch(() => {}); await pg.fill('#q', c); await pg.click('#go'); await pg.waitForSelector('[data-prod-card] [data-gss-row]', { timeout: 8000 }); ok(/3 من 3/.test(await T(pg, '[data-prod-card]')) && /SSA0001X1/.test(await T(pg, '[data-prod-card]')), 'مسح ' + (c[0] === '5' ? 'باركودنا' : 'باركود الشركة') + ' ⇒ القطع وأرقامها'); }
        // بطاقة الجهاز
        await pg.click('[data-gss-dev="SSA0001X1"]'); await pg.waitForSelector('[data-gss-cost]', { timeout: 8000 });
        let t = await T(pg, '[data-dev]'); ok(/\$120\.08/.test(t) && /2026-12-01/.test(t) && /EU-SS-1/.test(t) && /118\.00\$/.test(t) && /أغلى من المتوسط بـ2\.08\$/.test(t) && /كرتونة/.test(t), 'أدمن: الكلفة الفعلية وتاريخ الشراء والفاتورة والمتوسط والفرق والنواقص — ' + t.slice(60, 260));
        await pg.screenshot({ path: OUT + '/gss_card_390.png', fullPage: true }); ok(await pg.evaluate(() => [...document.querySelectorAll('#find *')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.left >= -1; })) && /حلب/.test(t), 'البطاقة ضمن عرض الهاتف واسم الفرع عربي');
        await pg.fill('#q', 'SSA0002X2'); await pg.click('#go'); await pg.waitForSelector('[data-gss-sold-avg]', { timeout: 8000 }); ok(/120\.00\$/.test(await T(pg, '[data-gss-sold-avg]')) && /2 من 2/.test(await T(pg, '[data-gss-sold-avg]')), 'مبيع: متوسط كلفة قطع نفس الفاتورة (١١٠+١٣٠)/٢ = ١٢٠');
        // نواقص + ربط + كلفة + إلغاء
        await pg.fill('#q', 'SSN12345678'); await pg.click('#go'); await pg.waitForSelector('[data-act="miss"]'); await pg.waitForSelector('[data-gss-cost]'); ok(/مو مسجّل/.test(await T(pg, '[data-gss-cost]')), 'قطعة أثر رجعي ⇒ «مو مسجّل» مو صفر');
        await pg.click('[data-act="miss"]'); await pg.waitForSelector('#gss-miss'); await pg.click('#gss-miss [data-add="شاحن"]'); await pg.click('#gss-miss [data-add="كرتونة"]'); await pg.screenshot({ path: OUT + '/gss_miss_edit_390.png' }); await pg.click('#gss-miss [data-ok]'); await sleep(900);
        ok(/شاحن · كرتونة/.test(await T(pg, '[data-gss-missing]')), 'النواقص انحفظت وظاهرة بالبطاقة');
        await pg.click('[data-act="link"]'); await sleep(900); await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b')].find(b => /10\/10\/2026/.test(b.textContent)).click()); await sleep(1300);
        let x = (await dump()).gmt_serials.find(q => q.code === 'SSN12345678'); ok(Number(x.purchase_cost) === 110 && String(x.purchase_invoice_id) === '881' && String(x.purchased_at).slice(0, 10) === '2026-10-10' && /\$110\.00/.test(await T(pg, '[data-gss-cost]')), 'ربط بفاتورة شرائها ⇒ الكلفة الواصلة ١١٠ وتاريخها');
        await pg.click('[data-act="void"]'); await sleep(300); await pg.fill('.gmtask-in', 'انكتب غلط'); await pg.keyboard.press('Enter'); await sleep(1300);
        x = (await dump()).gmt_serials.filter(q => q.code === 'SSN12345678'); ok(x.length === 1 && x[0].status === 'void' && x[0].void_reason === 'انكتب غلط' && x[0].history.length === 4, 'إلغاء بسبب — السجلّ وتاريخه باقيين (بلا حذف)');
        const au = ((await dump()).gmt_audit || []); await sleep(2700); ok(((await dump()).gmt_audit || au).some(a => a.action === 'serial_add') && ((await dump()).gmt_audit || []).some(a => a.action === 'serial_void'), 'سجلّ التدقيق فيه الإضافة والإلغاء');
      } else await pg.screenshot({ path: OUT + '/gss_need_1366.png' });
      // فلتر ناقصها شي
      await pg.click('[data-tab="miss"]'); await pg.waitForSelector('[data-gss-miss]', { timeout: 8000 });
      ok(await pg.evaluate(() => document.querySelectorAll('[data-gss-miss]').length) === 1 && /كرتونة \(1\)/.test(await T(pg, '#pane .gss-bar')), W + ': «ناقصها شي» بيعرض الناقصة بس (الملغاة برّا) مع عدّاد كلّ نوع');
      await pg.screenshot({ path: OUT + '/gss_miss_' + W + '.png' });
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), W + ': بلا طفح أفقي');
      if (W === 1366) { await pg.click('[data-gss-dev]'); await pg.waitForSelector('[data-gss-cost]'); await pg.screenshot({ path: OUT + '/gss_card_1366.png' }); }
      ok(!errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).length, W + ': لا أخطاء JS ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).slice(0, 2)));
    } finally { await browser.close(); }
  }
  ok(JSON.stringify((await dump()).products.map(p => [p.id, p.haleb, p.daraa, p.cost_price, p.price])) === st0, 'ولا كمّية ولا كلفة ولا سعر منتج تغيّر');
  // موظّف: بلا كلفة (ولا بتنطلب من القاعدة) + نقطته بس
  await H.call('/rest/v1/gmt_settings', [{ key: 'tool_grants_2', value: JSON.stringify([PAGE]) }]);   // الأدمن منحه الصفحة
  { const { browser, pg } = await H.open(PAGE + '?q=SSA0001X1', { init: H.STAFF_INIT, w: 390, h: 844, wait: 1500 }); const urls = []; pg.on('request', q => urls.push(decodeURIComponent(q.url())));
    await pg.evaluate(() => GMTDeviceLookup && GMTDeviceLookup.search('SSA0001X1')).catch(() => {}); await sleep(2000);
    const t = await T(pg, '[data-dev]'); if (t) { ok(!/120\.08|الكلفة/.test(t) && !(await pg.$('[data-gss-cost]')), 'موظّف: البطاقة بلا كلفة'); ok(!urls.some(u => /gmt_serials/.test(u) && /purchase_cost|select=\*/.test(u)), 'موظّف: عمود الكلفة ما انطلب من القاعدة'); ok(!(await pg.$('[data-act="void"]')) && !(await pg.$('[data-act="miss"]')), 'موظّف درعا ما بيعدّل جهاز بحلب');
      await pg.click('[data-tab="need"]'); await sleep(2500); const b = await pg.evaluate(() => [...document.querySelectorAll('[data-gss-row]')].map(r => r.dataset.gssRow.split('|')[1])); ok(b.length > 0 && b.every(k => k === 'daraa') && !(await pg.$('[data-gss-enable]')), 'موظّف: نقطته بس وبلا تفعيل'); await pg.screenshot({ path: OUT + '/gss_staff_390.png' }); }
    else ok(!(await pg.$('[data-dev]')), 'الصفحة للأدمن — الموظّف بلا منح ما بيفوت (' + decodeURIComponent(pg.url()).split('/').pop() + ')');
    await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
