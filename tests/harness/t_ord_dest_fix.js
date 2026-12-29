// (seq 3089 · 3090) إيصال المفتي على أوردر عنوانه «سات توصيل» ⇒ الوجهة من موقع المفتي · نافذة التعديل: مفتاح التعرّف واقتراح المنتجات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const site = (pg, dest) => pg.route('**/functions/v1/gmt-mufti', route => {
  const nums = (JSON.parse(route.request().postData() || '{}').nums || []).map(x => x && typeof x === 'object' ? x.n : x);
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, out: nums.map(n => ({ n, ok: true, found: !!dest, steps: [], level: 1, sender: { desc: 'م', info: 'حلب - الفرقان' }, receiver: { desc: 'ز', info: dest }, status: 'على الطريق', status_at: '', date: '' })) }) }); });
(async () => {
  await H.seed();
  const base = { phone: '0933000501', product: 'كاميرا', qty: 1, price: 27, branch: 'حلب' };
  const [a, b, c, d] = await H.call('/rest/v1/gmt_orders', [
    { ...base, name: 'سات ثمّ مفتي', status: 'shipped', shipping_company: 'المفتي', tracking_number: '900001', address: 'دمشق. المزرعة سات توصيل' },
    { ...base, name: 'معلَم مو شركة', status: 'shipped', shipping_company: 'المفتي', tracking_number: '900002', address: 'حماة — ساحة العاصي · خلف شركة MTN جانب شركة القدموس' },
    { ...base, name: 'قبل الشحن', status: 'pending', shipping_company: 'سات', address: 'دمشق المزرعة سات' },
    { ...base, name: 'للبيت', status: 'shipped', shipping_company: 'المفتي', tracking_number: '900004', address: 'دمشق المزرعة' }]);
  const addr = async id => (await H.call('/rest/v1/gmt_orders?id=eq.' + id, undefined, 'GET'))[0].address;
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 200, init: H.ADMIN_INIT });
  await site(pg, 'دمشق - البرامكة'); await pg.waitForTimeout(6500);
  await pg.evaluate(() => shipDestSweep());
  const A = await addr(a.id);
  ok(/^دمشق — البرامكة/.test(A) && !/سات/.test(A), 'المنشحن بالمفتي وعنوانه لسات ⇒ وجهته من موقع المفتي: ' + A);
  ok(/جانب شركة القدموس/.test(await addr(b.id)), '«جانب شركة القدموس» معلَم ⇒ العنوان ما انلمس');
  ok(await addr(d.id) === 'دمشق المزرعة', 'عنوان ما فيه شركة ⇒ ما انلمس');
  /* شحن جديد: كان سات وانشحن بالمفتي والإيصال انقرأ */
  await pg.evaluate(id => openShipModal(id), c.id); await pg.waitForTimeout(500);
  const sent = await pg.evaluate(async () => {
    const co = document.getElementById('ship-company'); co.value = 'المفتي'; co.dispatchEvent(new Event('change')); syncShipFromBox(null, true);
    const h = shipReadHooks(() => true, '', false); h.onTracking({ status: 'barcode', number: '900003' }); await new Promise(r => setTimeout(r, 1500));
    window.sendShippingLabel = async o => { window.__lbl = o.address; return null; }; window.openShipNotice = () => {};
    if (window.GMTAsk) { GMTAsk.choose = async () => 'go'; GMTAsk.confirm = async () => true; }
    await confirmShipping(); await new Promise(r => setTimeout(r, 1200)); return { lbl: window.__lbl };
  });
  const C = (await H.call('/rest/v1/gmt_orders?id=eq.' + c.id, undefined, 'GET'))[0];
  ok(C.status === 'shipped' && C.shipping_company === 'المفتي' && /^دمشق — البرامكة/.test(C.address), 'الشحن بيحفظ الشركة والوجهة سوا: ' + JSON.stringify(C));
  ok(/البرامكة/.test(sent.lbl || C.address), 'الكليشة طلعت بالوجهة الصحيحة: ' + sent.lbl);
  /* الموقع ما ردّ ⇒ ما منخمّن */
  await pg.unroute('**/functions/v1/gmt-mufti'); await site(pg, '');
  const g = await pg.evaluate(async id => { const o = orders.find(x => x.id == id); o.address = 'دمشق سات'; o.tracking_number = '900009'; const r = await shipDestFix(o); render(); return { r, a: o.address, chip: !!document.querySelector('[data-addr-clash]') }; }, a.id);
  ok(g.r === false && g.a === 'دمشق سات' && g.chip, 'الموقع بلا وجهة ⇒ العنوان متل ما هو وشارة تنبيه: ' + JSON.stringify(g));
  /* نافذة التعديل */
  const e = await pg.evaluate(async id => {
    localStorage.setItem('gmt_orders_recog', 'off'); await openEditModal(id); await new Promise(r => setTimeout(r, 400));
    const M = document.getElementById('editModal'), tg = M.querySelector('[data-recog-toggle]'); addItemRow('edit');
    const rows = M.querySelectorAll('.item-row'), row = rows[rows.length - 1], inp = row.querySelector('[data-field="name"]'), box = row.querySelector('[data-field="sug"]');
    _prodCatalog = [{ name: 'Tamron 70-200 G2', price: 700, qty: 2 }, { name: 'Canon 50 1.8', price: 90, qty: 1 }];
    const off = tg && tg.textContent; inp.value = 'tamron'; await prodSuggest(inp); const h = box.querySelector('[data-recog-here]'), hint = !!h && !box.classList.contains('hidden');
    if (h) h.click(); await new Promise(r => setTimeout(r, 500));
    const list = box.innerText, on = tg && tg.textContent, bt = [...box.querySelectorAll('button')].find(x => /Tamron/.test(x.innerText)); if (bt) bt.click();
    return { vis: !!(tg && tg.offsetWidth), off, on, hint, list: list.slice(0, 80), val: inp.value };
  }, c.id);
  ok(e.vis && /مطفأ/.test(e.off) && /يعمل/.test(e.on), 'مفتاح التعرّف ظاهر بنافذة التعديل ومربوط: ' + e.off + ' ⇐ ' + e.on);
  ok(e.hint && /Tamron/.test(e.list) && e.val === 'Tamron 70-200 G2', 'مطفأ ⇒ سطر بيشغّله، وبعدها بيقترح وبينختار: ' + JSON.stringify(e));
  await pg.screenshot({ path: 'tests/harness/ord_edit_sug.png' });
  const real = errs.filter(x => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(x)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
