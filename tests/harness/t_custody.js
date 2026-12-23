// (INV-F36e · المالك seq 2089/2090) العهدة من سلّة المسح/الجرد السريع:
// 🔧 صيانة: تسليم ⇒ المخزون بينقص + عهدة مفتوحة · رجوع جزئي ثمّ الباقي مع كلفة ⇒ المخزون رجع + مصروف صيانة + إغلاق
// 🤝 أمانة: تسليم ⇒ «انباعت وسلّم» ⇒ القطع رجعت عالفرع + فاتورة مبيع باسمه معبّاية بنقطة البيع · بطاقة المنتج بتعرض «برّا»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function fillForm(pg, vals) {
  await pg.waitForFunction(() => document.querySelectorAll('.gmtask-in').length, null, { timeout: 8000 });
  await pg.evaluate(vals => { const ins = [...document.querySelectorAll('.gmtask-in')]; Object.keys(vals).forEach(i => { const el = ins[Number(i)]; if (!el) return; el.value = vals[i]; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); }, vals);
  await pg.evaluate(() => document.querySelector('.gmtask-b.pri').click()); await sleep(1500);
}
const get = async (path) => H.call('/rest/v1/' + path, undefined, 'GET');
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id)), BC = prods.map(p => p.barcode);
  await H.call('/rest/v1/products?id=eq.' + P[0], { daraa: 5, haleb: 1 }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + P[1], { daraa: 3 }, 'PATCH');
  const bk = (purpose) => `try{localStorage.setItem('gmt_basket_v1',${JSON.stringify(JSON.stringify({ id: 'bC', branch: 'daraa', name: 'ع', purpose, by: 'جهاز', at: Date.now(), items: [{ pid: P[0], barcode: BC[0], name: prods[0].name, qty: 2, note: '' }, { pid: P[1], barcode: BC[1], name: prods[1].name, qty: 1, note: '' }] }))})}catch(e){}`;
  // ── 🔧 صيانة من سلّة المسح (الرئيسية · أدمن)
  let r = await H.open('home.html', { init: H.ADMIN_INIT + bk('maintenance'), w: 390, h: 900, mobile: true, wait: 6000 });
  let pg = r.pg;
  const first = await pg.evaluate(async () => {
    for (let i = 0; i < 30 && !window.GMTBasketBar; i++) await new Promise(r => setTimeout(r, 200));
    GMTBasketBar.open(); await new Promise(r => setTimeout(r, 400)); document.querySelector('[data-bb-done]').click(); await new Promise(r => setTimeout(r, 300));
    const a = document.querySelector('[data-bb-dest], [data-bb-act]'); return a && (a.getAttribute('data-bb-act') || a.getAttribute('data-bb-dest'));
  });
  ok(first === 'cust_m', 'غرض «صيانة» ⇒ أوّل إجراء «🔧 سلّم للصيانة» (' + first + ')');
  await pg.evaluate(() => document.querySelector('[data-bb-act="cust_m"]').click());
  await fillForm(pg, { 0: 'صيانة أبو أحمد', 1: '0933000111', 3: 'فلاش ما بيشتغل' });
  let C = await get('gmt_custody?select=*');
  let pr = await get('products?select=id,daraa');
  const q = id => Number((pr.find(x => String(x.id) === id) || {}).daraa);
  ok(C.length === 1 && C[0].kind === 'maintenance' && C[0].holder_name === 'صيانة أبو أحمد' && C[0].status === 'open' && C[0].branch_key === 'daraa', 'العهدة انفتحت: صيانة · أبو أحمد · درعا');
  ok(q(P[0]) === 3 && q(P[1]) === 2, 'المخزون نقص: ' + q(P[0]) + '/' + q(P[1]) + ' (كان 5/3)');
  ok((C[0].items || []).length === 2 && C[0].items[0].qty === 2, 'بنود العهدة محفوظة بالكمّيات');
  ok(await pg.evaluate(() => !(window.GMTBasket && GMTBasket.count())), 'السلّة تفرّغت بعد التسليم (ما بتنسلّم مرّتين)');
  // رجوع جزئي (قطعة من الأوّل) بلا كلفة
  await pg.evaluate(async () => { const d = document.querySelector('[data-cu-view]'); if (d) GMTModal.of(d).close(); await new Promise(r => setTimeout(r, 400)); GMTCustody.openPanel(); }); await pg.waitForFunction(() => document.querySelector('[data-custody-panel] [data-cu-back]'), null, { timeout: 8000 });
  const pt = await pg.evaluate(() => document.querySelector('[data-custody-panel]').innerText);
  ok(/صيانة أبو أحمد/.test(pt) && !/انباعت/.test(pt), 'لوحة العهدات: الصيانة ظاهرة (بلا «انباعت» — للأمانة بس)');
  await pg.evaluate(() => document.querySelector('[data-custody-panel] [data-cu-back]').click());
  await fillForm(pg, { 0: '1', 1: '0' });
  C = await get('gmt_custody?select=*'); pr = await get('products?select=id,daraa');
  ok(C[0].status === 'open' && C[0].items[0].back === 1 && q(P[0]) === 4, 'رجوع جزئي: رجعت قطعة (المخزون 4) والعهدة لسّا مفتوحة');
  // الباقي مع كلفة صيانة 15$ مدفوعة
  await pg.waitForFunction(() => document.querySelector('[data-custody-panel] [data-cu-back]'), null, { timeout: 8000 });
  await pg.evaluate(() => document.querySelector('[data-custody-panel] [data-cu-back]').click());
  await fillForm(pg, { 2: '15', 3: 'usd', 4: '1' });
  C = await get('gmt_custody?select=*'); pr = await get('products?select=id,daraa');
  const E = (await get('gmt_expenses?select=*')).filter(x => x.category === 'صيانة');
  ok(C[0].status === 'closed' && q(P[0]) === 5 && q(P[1]) === 3, 'كلّ شي رجع ⇒ المخزون 5/3 والعهدة انسكّرت');
  ok(E.length === 1 && Number(E[0].amount) === 15 && E[0].branch_key === 'daraa' && /✅ اندفع/.test(E[0].note || '') && E[0].approved === true, 'مصروف صيانة 15$ على درعا (✅ اندفع) ' + JSON.stringify(E[0] && { a: E[0].amount, n: E[0].note, ap: E[0].approved }));
  await r.browser.close();
  // ── 🤝 أمانة: تسليم من الجرد السريع ⇒ انباعت ⇒ فاتورة بنقطة البيع
  r = await H.open('pos.html', { init: H.STAFF_INIT + bk('deposit'), w: 1100, h: 900, mobile: false, wait: 9000 });
  pg = r.pg;
  await pg.waitForFunction(() => typeof allProducts !== 'undefined' && allProducts.length && typeof branch !== 'undefined' && branch && branch.key, null, { timeout: 15000 }).catch(() => {});
  await pg.evaluate(async () => { const s = document.createElement('script'); s.src = 'gmt-custody.js?v=t'; document.head.appendChild(s); for (let i = 0; i < 30 && !window.GMTCustody; i++) await new Promise(r => setTimeout(r, 100)); GMTCustody.fromBasket('consign'); });
  await fillForm(pg, { 0: 'أبو خالد', 1: '0944000222' });
  C = (await get('gmt_custody?select=*')).filter(x => x.kind === 'consign'); pr = await get('products?select=id,daraa');
  ok(C.length === 1 && C[0].status === 'open' && q(P[0]) === 5 && C[0].items.every(x => x.held), 'وديعة عند أبو خالد: انفتحت والمخزون ما نقص (5)');
  await pg.evaluate(async () => { const d = document.querySelector('[data-cu-view]'); if (d) GMTModal.of(d).close(); await new Promise(r => setTimeout(r, 400)); GMTCustody.openPanel(); }); await pg.waitForFunction(() => document.querySelector('[data-custody-panel] [data-cu-sold]'), null, { timeout: 8000 });
  await pg.evaluate(() => document.querySelector('[data-custody-panel] [data-cu-sold]').click());
  await fillForm(pg, { 0: '2', 1: '0' });
  await sleep(800);
  C = (await get('gmt_custody?select=*')).filter(x => x.kind === 'consign'); pr = await get('products?select=id,daraa');
  const cs = await pg.evaluate(P => ({ q: cart[P] && cart[P].qty, keys: Object.keys(cart), name: document.getElementById('custName').value }), P[0]);
  ok(C[0].items[0].sold === 2 && C[0].status === 'open' && q(P[0]) === 5, 'انباعت 2: المخزون متل ما هو (5) لتنخصم بالفاتورة · العهدة مفتوحة للقطعة التانية');
  ok(cs.q === 2 && cs.name === 'أبو خالد', 'نقطة البيع: السلّة فيها القطعتين باسم «أبو خالد» ' + JSON.stringify(cs));
  // مدخل قائمة الترويسة «📋 العهدات المفتوحة»
  await pg.evaluate(() => { document.querySelectorAll('[data-gmt-modal]:not(#hdr-more-menu)').forEach(m => m.remove()); window.GMTCustody = window.GMTCustody;   /* القائمة صارت بانر جانبي بيتسكّر بالرجوع */ posOpenCustody(); });
  const ent = await pg.waitForFunction(() => document.querySelector('[data-custody-panel] [data-cu-sold]'), null, { timeout: 8000 }).then(() => true).catch(() => false);
  ok(ent && await pg.evaluate(() => !!document.querySelector('[data-pos-custody]')), 'نقطة البيع: زرّ «📋 العهدات المفتوحة» بالقائمة بيفتح اللوحة');
  // بطاقة المنتج: «🤝 أمانة عند» للقطعة الباقية
  const sm = await pg.evaluate(async P => GMTCustody.summaryHTML(await GMTCustody.summary(P)), P[1]);
  ok(/عند ناس/.test(sm) && /أبو خالد 1/.test(sm), 'بطاقة المنتج: «🤝 عند ناس: أبو خالد 1»');
  await r.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
