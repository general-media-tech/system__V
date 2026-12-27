// TASK-B0540 · المالك seq B1065: المشاكل بأداة التسويات للتصليح اليدوي — منتجات أسعارها ناقصة (مع/بلا فاتورة) · بنود غير مربوطة كلّها · المعدّات بلا فاتورة كاملة بزرّ تعديل
const H = require('./h.js');
const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) process.exitCode = 1; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [
    { id: 'np-a', name: 'منتج بلا مبيع بلا فاتورة', barcode: 'NPA1', price: 0, cost_price: 10, net_cost: 0, haleb: 3 },
    { id: 'np-b', name: 'منتج بلا كلفة بفاتورة', barcode: 'NPB1', price: 50, cost_price: 0, net_cost: 0, haleb: 0 },
    { id: 'np-f', name: 'منتج بلا كلفة بفاتورة إلها مصاريف', barcode: 'NPF1', price: 50, cost_price: 0, net_cost: 0, haleb: 1 },
    { id: 'np-m', name: 'M02', barcode: 'NPM1', price: 40, cost_price: 0, net_cost: 0, haleb: 5 },
    { id: 'np-h', name: 'ضوّ بالطريق بكميّة صفر', barcode: 'NPH1', price: 0, cost_price: 9, net_cost: 0, haleb: 0 },
    { id: 'np-z', name: 'خلصان بفاتورة قديمة', barcode: 'NPZ1', price: 0, cost_price: 0, net_cost: 0, haleb: 0 },
    { id: 'np-w', name: 'خلصان بس جاي بالطريق', barcode: 'NPW1', price: 0, cost_price: 0, net_cost: 0, haleb: 0 },
    { id: 'np-c', name: 'منتج سليم الأسعار', barcode: 'NPC1', price: 50, cost_price: 30, net_cost: 0, haleb: 2 },
    { id: 'np-e', name: 'منتج حدّه أعلى من مبيعه', barcode: 'NPE1', price: 50, cost_price: 30, net_cost: 90, haleb: 2 },
    { id: 'np-d', name: 'منتج فاضي بلا كمّية ولا فاتورة', barcode: 'NPD1', price: 0, cost_price: 0, net_cost: 0, haleb: 0 }
  ]);
  const unl = Array.from({ length: 5 }, (_, i) => ({ id: null, name: 'كفر مجهول ' + (i + 1), qty: 1, unit_price: 2 }));
  await H.call('/rest/v1/import_log', [{ id: 7801, inv_number: 'IMP-NP-1', inv_type: 'china', supplier: 'مورد', inv_date: '2026-11-01', status: 'arrived', total_amount: 10,
    items_snapshot: [{ id: 'np-b', barcode: 'NPB1', name: 'منتج بلا كلفة بفاتورة', qty: 1, unit_price: 0 }].concat(unl), created_at: '2026-11-01T00:00:00Z' }]);
  const L = (n, sup, st, d, u) => ({ inv_number: n, inv_type: 'china', supplier: sup, inv_date: d, status: st, total_amount: u, currency: 'USD', created_at: d + 'T00:00:00Z', items_snapshot: [{ id: 'np-b', name: 'منتج بلا كلفة بفاتورة', qty: 1, unit_price: u }] });
  await H.call('/rest/v1/import_log', [{ inv_number: 'PO-SH', inv_type: 'china', supplier: 'مورّد', inv_date: '2026-10-02', status: 'arrived', total_amount: 30, currency: 'USD', cost_shipping: 10, created_at: '2026-10-02T00:00:00Z', items_snapshot: [{ id: 'np-f', barcode: 'NPF1', name: 'منتج بلا كلفة بفاتورة إلها مصاريف', qty: 1, unit_price: 30 }] }]);
  await H.call('/rest/v1/import_log', [L('PO-OK', 'مورّد', 'arrived', '2026-10-01', 30), L('PO-T', 'تسوية حلب', 'arrived', '2026-11-05', 99), L('PO-W', 'مورّد', 'transit', '2026-11-06', 77)]);
  await H.call('/rest/v1/import_log', [['PO-Z', 'arrived', 'np-z'], ['PO-W2', 'transit', 'np-w']].map(([n, st, id]) => Object.assign(L(n, 'مورّد', st, '2026-10-03', 0), { items_snapshot: [{ id, name: id, qty: 1, unit_price: 0 }] })));
  await H.call('/rest/v1/import_log', [Object.assign(L('PO-RAED', 'شركة الرائد', 'arrived', '2026-10-04', 12.5), { items_snapshot: [{ id: null, name: 'مايك لاسلكي مرسلين', qty: 3, unit_price: 12.5 }] }),
    Object.assign(L('PO-T2', 'تسوية الرائد', 'arrived', '2026-10-05', 1), { items_snapshot: [{ id: null, name: 'مايك تقديري', qty: 3, unit_price: 1 }] }),
    Object.assign(L('PO-W0', 'مورّد', 'transit', '2026-10-06', 1), { items_snapshot: [{ id: 'np-h', name: 'ضوّ', qty: 0, unit_price: 9 }] })]);
  const { browser, pg } = await H.open('أداة_التسويات.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 6000 });
  await pg.waitForFunction(() => document.querySelectorAll('.card').length >= 9, null, { timeout: 25000 });
  const r = await pg.evaluate(() => {
    const c = [...document.querySelectorAll('.card')].find(x => /أسعارها ناقصة/.test(x.querySelector('b').textContent));
    const pg = [...document.querySelectorAll('.card')].find(x => /فواتير شراء فيها نقص/.test(x.querySelector('b').textContent));
    return c && { n: c.querySelector('.cnt').textContent, ids: [...c.querySelectorAll('[data-np]')].map(e => e.dataset.np), txt: c.innerText,
      edit: (c.querySelector('[data-np="np-a"] a') || {}).getAttribute && c.querySelector('[data-np="np-a"] a').getAttribute('href'), pgTxt: pg ? pg.innerText : '' };
  });
  ok(r, 'بطاقة «منتجات أسعارها ناقصة» موجودة');
  ok(r.ids.includes('np-a') && r.ids.includes('np-f'), 'تعرض الناقص: بلا مبيع (بكمّية) · بلا كلفة (بفاتورة)');
  ok(!r.ids.includes('np-c') && !r.ids.includes('np-d'), 'لا تعرض السليم ولا المنتج بلا كمّية ولا فاتورة');
  /* (seq 2794) الخلصان ما بينطلب سعره */
  const lt = await pg.evaluate(() => { const d = document.querySelector('[data-np-later]'); return d && { open: d.open, ids: [...d.querySelectorAll('[data-np]')].map(e => e.dataset.np).join(), s: d.querySelector('summary').innerText }; });
  ok(lt && !lt.open && lt.ids.split(',').sort().join() === 'np-h,np-z' && /2 منتج خلصان/.test(lt.s), 'الخلصان مطويّ لحاله ومو مطلوب: ' + JSON.stringify(lt)); ok(r.n === '4' && r.ids.includes('np-w'), 'العدد = الموجود والجاي بالطريق بس: ' + r.n);
  ok(r.ids.indexOf('np-f') < r.ids.indexOf('np-a'), 'جوّا المجموعة الترتيب بالاسم (ADJ-F22: تصنيف ثم مجموعة)');
  ok(/بلا فاتورة/.test(r.txt) && /ناقص: سعر المبيع/.test(r.txt) && /ناقص: الكلفة/.test(r.txt), 'تكتب الناقص و«بلا فاتورة»');
  ok(r.edit === 'inventory.html?pid=np-a&view=edit', 'زرّ تعديل مباشر للمنتج: ' + r.edit);
  ok(/كفر مجهول 5/.test(r.pgTxt), 'بطاقة الفواتير تعرض كلّ البنود غير المربوطة (لا أوّل ٣ بس)');
  /* (A1936) التعبئة بالسطر */
  const S = (id, c) => `[data-ed="${id}"][data-col="${c}"]`, one = async id => (await H.call('/rest/v1/products?id=eq.' + id, undefined, 'GET'))[0];
  await pg.waitForFunction(() => document.querySelectorAll('.card').length >= 11, null, { timeout: 25000 });
  ok(Number((await one('np-b')).cost_price) === 30 && !r.ids.includes('np-b'), 'الكلفة من الفاتورة الواصلة انعبّت لحالها (مو التسوية ولا اللي بالطريق)');
  ok(await pg.locator('[data-np="np-f"] [data-sg]').textContent() === '30$ من PO-SH (بلا مصاريفها)', 'فاتورة إلها مصاريف ⇐ اقتراح بزرّ');
  /* (ADJ-F21 · seq 2921) جاي بالطريق بكميّة صفر ⇐ مو مطلوب · وجدول بكلّ الأسعار · واختيار الكلفة من سطر فاتورة */
  ok(!r.ids.includes('np-h') || /np-h/.test(lt.ids), 'سطر بالطريق كميّته صفر ما بينطلب سعره');
  ok(await pg.evaluate(() => [...document.querySelector('.npt thead').querySelectorAll('th')].map(x => x.textContent).join(' ').trim()) === 'المنتج عدد مبيع جملة أدنى كلفة', 'جدول متل الفاتورة');
  await pg.click('[data-np="np-m"] [data-npick]'); await pg.fill('.npk input', 'مايك الرائد');
  ok(await pg.locator('.npk [data-i]').count() === 1, 'البحث بيلاقي سطر الفاتورة (ومو التسوية)');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT.replace(/(\.png)?$/, '-pick.png') });
  await pg.click('.npk [data-i]'); await pg.click('.gmtask-ov button:has-text("إي، احفظها")');
  await pg.waitForFunction(() => !document.querySelector('[data-np="np-m"]'), null, { timeout: 8000 });
  ok(Number((await one('np-m')).cost_price) === 12.5 && ((await H.call('/__dump', undefined, 'GET')).gmt_audit || []).some(x => /PO-RAED/.test(x.reason || '')), 'الكلفة انحفظت من الفاتورة ومكتوب من وين');
  await pg.fill(S('np-a', 'price') + ' input', '4'); await pg.click('[data-np="np-a"] [data-sv]'); await pg.waitForTimeout(600);
  ok(Number((await one('np-a')).price) === 0, 'مبيع تحت الكلفة ⇐ بيسأل أوّلاً');
  await pg.keyboard.press('Escape'); await pg.waitForSelector('.gmtask-ov', { state: 'detached', timeout: 5000 });
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; GMTAsk.alert = async m => { window.__al = m; }; });
  await pg.click('[data-np="np-f"] [data-sg]'); await pg.waitForFunction(() => !document.querySelector('[data-np="np-f"]'), null, { timeout: 8000 });
  ok(Number((await one('np-f')).cost_price) === 30, 'ضغطة الاقتراح حفظت الكلفة والسطر طلع من القائمة');
  await H.call('/rest/v1/products?id=eq.np-e', { net_cost: 60 }, 'PATCH');
  await pg.fill(S('np-e', 'net_cost') + ' input', '45'); await pg.press(S('np-e', 'net_cost') + ' input', 'Enter'); await pg.waitForFunction(() => window.__al, null, { timeout: 8000 });
  ok(Number((await one('np-e')).net_cost) === 60, 'رقم تغيّر من جهاز تاني ما بينكتب فوقه');
  await H.call('/rest/v1/products?id=eq.np-e', { net_cost: 90 }, 'PATCH');
  await pg.click('[data-mp="np-e"] [data-sv]'); await pg.waitForFunction(() => !document.querySelector('[data-ed="np-e"]'), null, { timeout: 8000 });
  ok(Number((await one('np-e')).net_cost) === 45, 'تصحيح الحدّ الأدنى الشاذّ من سطره');
  await pg.waitForTimeout(300);
  ok(((await H.call('/__dump', undefined, 'GET')).gmt_audit || []).filter(x => x.action === 'missing_fill').length === 3, 'كلّ حفظ مسجّل بالسجلّ');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير بالعرض');
  if (process.env.SHOT) await (await pg.$('[data-np="np-a"]')).scrollIntoViewIfNeeded(), await pg.screenshot({ path: process.env.SHOT });
  await browser.close();
  console.log(process.exitCode ? 'FAIL' : 'ALL PASS');
})().catch(e => { console.error(e); process.exit(1); });
