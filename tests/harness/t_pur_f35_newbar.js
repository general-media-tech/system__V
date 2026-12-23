// (PUR-F35 ⑰ · B1916) «🆕 منتجات جديدة» بمعاينة الإكسل: مجموعة مقترحة + تعديل المالك ⇐ بتوصل للمنتج المعلّق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  await pg.evaluate(async () => { await GMTLazyLib.need('xlsx'); prods.length = 0; prods.push({ id: 801, name: 'Canon lens hood EW-60C', group_name: 'أغطية العدسات', barcode: 'A1' }); });
  const b64 = await pg.evaluate(() => { const A = [['اسم المنتج', 'الكمية', 'سعر الشراء'], ['Nikon lens hood HB-32', 4, 1.5], ['Canon lens hood EW-60C', 2, 0.5]]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(A), 'S'); return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }); });
  await pg.setInputFiles('#excel-file', { name: 'n.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(b64, 'base64') });
  await sleep(2500);
  const info = await pg.evaluate(() => { const b = document.getElementById('excel-new-bar'); const i = b && b.querySelector('[data-ex-grp]'); return { has: !!(b && b.textContent.includes('منتج جديد')), n: b ? b.querySelectorAll('[data-ex-grp]').length : 0, v: i ? i.value : null }; });
  ok(info.has && info.n === 1, 'اللوحة ظاهرة وفيها منتج جديد واحد بس (المعروف ما بيظهر): ' + JSON.stringify(info));
  ok(info.v === 'أغطية العدسات', 'المجموعة المقترحة معبّاة: ' + info.v);
  await pg.evaluate(() => { const i = document.querySelector('[data-ex-grp]'); i.value = 'مجموعة المالك'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.evaluate(() => importExcel()); await sleep(3500);
  const g = await pg.evaluate(() => { const p = prods.find(x => /HB-32/.test(x.name)); return p ? p.group_name : null; });
  ok(g === 'مجموعة المالك', 'تعديل المالك وصل للمنتج الجديد: ' + g);
  // (PUR-F33 · seq 1874) العقل بيعرّف المنتجات الجديدة لحاله: من أقسامنا بس · ما بيكتب فوق اليدوي · ما بيلمس سعر · الفشل ما بيوقف
  await pg.evaluate(() => { cart.length = 0; prods.length = 0; prods.push({ id: 801, name: 'Canon lens hood EW-60C', group_name: 'أغطية العدسات', category: 'إكسسوارات الكاميرا › هودات العدسات', barcode: 'A1' });
    window.__asks = []; GMTBrain.isReady = () => true; window.__ans = async () => ({ items: [{ i: 1, ar: 'هولدر موبايل مغناطيس', brand: 'Ulanzi', category: 'قسم مخترع', group: 'أغطية العدسات', price: 99 }, { i: 2, ar: 'no arabic', brand: '', category: 'إكسسوارات الكاميرا › هودات العدسات', group: 'مجموعة مخترعة' }, { i: 9, ar: 'خارج القائمة' }] });
    GMTBrain.askJSON = async (q, s) => { window.__asks.push(q); return window.__ans(); }; });
  const file = async names => { const b = await pg.evaluate(ns => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['اسم المنتج', 'الكمية', 'سعر الشراء']].concat(ns.map(n => [n, 2, 1.5]))), 'S'); return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }); }, names);
    await pg.setInputFiles('#excel-file', { name: 'm.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(b, 'base64') }); await sleep(2500); };
  const val = () => pg.evaluate(() => [...document.querySelectorAll('[data-ex-idrow]')].map(r => [...r.querySelectorAll('[data-ex-id]')].map(e => e.value).join('|')));
  await pg.evaluate(() => openAddModal()); await sleep(600);
  await file(['MT-77 magnetic mount', 'QX-9 round shade']); let v = await val();
  ok(await pg.evaluate(() => __asks.length) === 1 && v.length === 2 && v[0] === 'هولدر موبايل مغناطيس|Ulanzi|', 'تعريف تلقائي بطلب واحد، والقسم المخترَع انرفض: ' + JSON.stringify(v));
  ok(v[1] === '||إكسسوارات الكاميرا › هودات العدسات', 'اسم بلا عربي انرفض والقسم الصحيح انقبل');
  ok(!(await pg.evaluate(() => __asks[0])).match(/1\.5|\$/), 'ما منبعت سعر الشراء للعقل');
  await pg.fill('[data-ex-id="brand:0"]', 'ماركتي'); await pg.click('[data-ex-idgo]'); await sleep(500); v = await val();
  ok(v[0].split('|')[1] === 'ماركتي', 'اللي كتبه المالك بيضلّ بعد «عرّفهم من جديد»');
  if (process.env.SHOT) { await pg.setViewportSize({ width: 390, height: 800 }); await pg.evaluate(() => document.getElementById('excel-new-bar').scrollIntoView()); await sleep(400); ok(await pg.evaluate(() => { const b = document.getElementById('excel-new-bar'); return b.scrollWidth <= b.clientWidth + 1; }), 'بلا تمرير أفقي ٣٩٠px'); await pg.screenshot({ path: process.env.SHOT }); }
  await pg.evaluate(() => importExcel()); await sleep(3000);
  const np = await pg.evaluate(() => { const p = prods.find(x => /MT-77/.test(x.name)), q = prods.find(x => /QX-9/.test(x.name)); return p && q && { a: _npAlt({}, p), b: _npAlt({}, q), price: p.price }; });
  ok(np && np.a.alt_names === 'هولدر موبايل مغناطيس' && np.a.brand === 'ماركتي' && np.b.category === 'إكسسوارات الكاميرا › هودات العدسات' && np.price === 0, 'التعريف وصل للحفظ وسعر المبيع ضلّ 0: ' + JSON.stringify(np));
  await pg.evaluate(() => { window.__ans = async () => { throw new Error('429'); }; }); await file(['ZR-5 thing']);
  const m = await pg.evaluate(() => (document.querySelector('[data-ex-idmsg]') || {}).textContent); ok(/وقف/.test(m) && await pg.evaluate(() => !!document.querySelector('[data-ex-grp]')), 'فشل العقل ⇒ رسالة واضحة والقائمة شغّالة: ' + m);
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
