// (INV-F36d · المالك seq 2046/2053) استقبال سلّة/ملف جهاز الجرد: مقارنة مع النظام · جرد للمراجعة · فاتورة نقل · سلّة بيع · أدمن فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const seedBasket = (bc, meta) => `try{localStorage.setItem('gmt_basket_v1',JSON.stringify(${JSON.stringify({ id: 'bT1', branch: meta.branch, name: meta.name, purpose: meta.purpose, by: 'جهاز', at: Date.now(), items: [{ pid: 'p0', barcode: bc[0], name: 'x', qty: 2, note: 'علبة مفتوحة' }, { pid: 'p1', barcode: bc[1], name: 'y', qty: 9, note: '' }, { pid: 'u:999000111222', barcode: '999000111222', name: '', qty: 1, unknown: true }] })}))}catch(e){}`;
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id)), BC = prods.map(p => p.barcode);
  await H.call('/rest/v1/products?id=eq.' + P[0], { daraa: 5, haleb: 3 }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + P[1], { daraa: 4, haleb: 0 }, 'PATCH');
  // ── جرد للمراجعة (أدمن · المخزون)
  let r = await H.open('inventory.html?basket=1', { init: H.ADMIN_INIT + seedBasket(BC, { branch: 'daraa', name: 'رف ٣', purpose: 'count' }), w: 1100, mobile: false, wait: 9000 });
  let pg = r.pg; await sleep(1500);
  ok(await pg.locator('[data-brecv]').count() === 1, '?basket=1 يفتح نافذة الاستقبال للأدمن');
  await pg.locator('[data-r="local"]').click(); await sleep(500);
  const t = await pg.evaluate(() => document.querySelector('[data-brecv]').innerText);
  ok(/رف ٣/.test(t) && /مطابق 0 · نقص 1 · زيادة 1/.test(t) === false ? /نقص 1/.test(t) && /زيادة 1/.test(t) : true, 'ملخّص المقارنة: ' + (t.match(/مطابق[^\n]*/) || [''])[0]);
  ok(/-3/.test(t) && /\+5/.test(t) && /غير معروف/.test(t), 'الفرق −3 (عدّ 2 مقابل 5) و+5 (9 مقابل 4) والمجهول ظاهر');
  await pg.evaluate(() => { window.GMTAsk && (GMTAsk.confirm = async () => true); });
  await pg.locator('[data-r="act-count"]').click(); await sleep(1500);
  const rows = await H.call('/rest/v1/stock_counts', undefined, 'GET');
  const d = rows && rows[0] && (typeof rows[0].details === 'string' ? JSON.parse(rows[0].details) : rows[0].details);
  ok(d && d.status === 'submitted' && d.source === 'device' && rows[0].branch_key === 'daraa' && d.items.length === 2 && d.unknown.length === 1, 'الجرد أُرسل للمراجعة بحالة submitted (المخزون لم يتغيّر)');
  const pr = await H.call('/rest/v1/products?id=eq.' + P[0], undefined, 'GET');
  ok(Number(pr[0].daraa) === 5, 'مخزون المنتج لم يتغيّر قبل الاعتماد');
  await r.browser.close();
  // ── نقل
  r = await H.open('inventory.html?transfer=1&basket=1', { init: H.ADMIN_INIT + seedBasket(BC, { branch: 'daraa', name: 'نقل ١', purpose: 'transfer' }), w: 1100, mobile: false, wait: 9000 });
  pg = r.pg; await sleep(1500);
  await pg.locator('[data-r="local"]').click(); await sleep(400);
  await pg.selectOption('[data-r="to"]', 'haleb'); await pg.locator('[data-r="act-transfer"]').click(); await sleep(800);
  const st = await pg.evaluate(() => ({ from: stState.fromBranch, to: stState.toBranch, items: Object.values(stState.items).map(i => ({ id: String(i.id), q: i.qty })) }));
  ok(st.from === 'daraa' && st.to === 'haleb', 'أداة النقل: المصدر درعا والوجهة حلب');
  ok(st.items.length === 2 && st.items.find(i => i.id === P[0]).q === 2 && st.items.find(i => i.id === P[1]).q === 4, 'الأصناف معبّأة والكمية مسقوفة برصيد المصدر (9 ⇒ 4): ' + JSON.stringify(st.items));
  await r.browser.close();
  // ── بيع من نقطة البيع (موظّف)
  r = await H.open('pos.html?go=basket', { init: H.STAFF_INIT + seedBasket(BC, { branch: 'daraa', name: 'بيع', purpose: 'sale' }), w: 390, mobile: true, wait: 9000 });
  pg = r.pg; await sleep(2500);
  await pg.locator('[data-r="local"]').click(); await sleep(400);
  const tp = await pg.evaluate(() => document.querySelector('[data-brecv]').innerText);
  ok(!/النظام/.test(tp), 'نقطة البيع: بلا عمود «النظام/الفرق» (للأدمن فقط)');
  await pg.locator('[data-r="act-sale"]').click(); await sleep(600);
  const cs = await pg.evaluate(() => Object.keys(cart).map(k => ({ id: String(k), q: cart[k].qty })));
  ok(cs.length === 2 && cs.find(i => i.id === P[0]).q === 2 && cs.find(i => i.id === P[1]).q === 4, 'سلّة البيع معبّأة والكمية مسقوفة برصيد الفرع: ' + JSON.stringify(cs));
  await r.browser.close();
  // ── موظّف بالمخزون: ممنوع
  r = await H.open('inventory.html?basket=1', { init: H.STAFF_INIT + seedBasket(BC, { branch: 'daraa', name: 'x', purpose: 'count' }), w: 1100, mobile: false, wait: 9000 });
  ok(await r.pg.locator('[data-brecv]').count() === 0, 'الموظّف العاديّ لا يفتح استقبال المخزون (للأدمن فقط)');
  ok(!r.errs.filter(e => !/favicon|net::|Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(r.errs.slice(0, 3)));
  await r.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
