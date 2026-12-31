// (PUR-F109) الشراء الفوري والنت المقطوع: الفاتورة أوّل، والكمّية والفاتورة ما بيتكرّروا
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', ['N1', 'N2', 'N3', 'N4', 'N5', 'N6'].map(b => ({ name: 'فوري ' + b, barcode: b, price: 50, wholesale_price: 40, net_cost: 30, cost_price: 10, haleb: 5 })));
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; GMTAsk.form = async () => ({ fee: '', st: 'paid' }); GMTAsk.alert = async m => { window.__al.push(String(m)); }; window.GMT_BOX = null; window.__gmtStockWait = [50, 50, 50]; window.__al = []; window.alert = m => window.__al.push(String(m));
    const F = window.fetch; window.__cut = ''; window.__n = 0;
    window.fetch = async function (u, o) { const m = (o && o.method) || 'GET', U = String(u), c = window.__cut, bad = () => { throw new TypeError('Failed to fetch'); };
      if ((c === 'num' || c === 'num1') && m === 'GET' && /inv_number=like/.test(U) && (c === 'num' || !window.__n++)) { window.__nr = (window.__nr || 0) + 1; bad(); }
      if (m !== 'GET' && /products|import_log/.test(U)) window.__w = (window.__w || 0) + 1;
      if (c === 'inv' && m === 'POST' && /import_log/.test(U)) bad();
      if (c === 'invlost' && m === 'POST' && /import_log/.test(U)) { await F.apply(this, arguments); window.__cut = 'dead'; bad(); }
      if (c === 'dead' && /import_log/.test(U)) bad();
      if (c === 'stk' && (/rpc\/add_branch_stock|stock_moves/.test(U) || (m === 'PATCH' && /products/.test(U)))) bad();
      if (c === 'stklost' && /rpc\/add_branch_stock/.test(U) && !window.__n++) { await F.apply(this, arguments); bad(); }
      return F.apply(this, arguments); }; });
  const save = (a, cut, again, mode) => pg.evaluate(async ([a, cut, again, mode]) => { window.__cut = cut; window.__n = 0; window.__al = [];
    if (!again) { openInstantModal(); await new Promise(r => setTimeout(r, 300)); insCart = []; insAddToCart(a.id); insCart[0].qty = 4; insCart[0].unitPrice = 10; insCart[0].salePrice = 0; insCart[0].wholePrice = 0; insCart[0].minPrice = 0; document.getElementById('ins-supplier').value = 'مورّد ' + a.barcode; document.getElementById('ins-branch').value = 'haleb'; const r = document.getElementById('ins-receive'); if (r) r.value = mode || 'now'; }
    await saveInstantPurchase(); const e = window.__al.join('|'); window.__cut = ''; return e; }, [a, cut, again, mode]);
  const st = async a => { const d = await dump(); return { q: Number(d.products.find(x => x.id === a.id).haleb), inv: d.import_log.filter(x => x.supplier === 'مورّد ' + a.barcode).length, rc: (d.stock_receipts || []).filter(x => String(x.product_id) === String(a.id)).reduce((s, x) => s + Number(x.qty), 0) }; };
  const is = (s, q, i, r) => s.q === q && s.inv === i && s.rc === r;
  await save(P[0], 'inv'); let s = await st(P[0]); ok(is(s, 5, 0, 0), 'النت مقطوع وقت الفاتورة ⇒ ولا شي تغيّر ' + JSON.stringify(s));
  await save(P[0], '', true); s = await st(P[0]); ok(is(s, 9, 1, 4), 'كبس حفظ من جديد ⇒ 5+4 = 9 وفاتورة وحدة ' + JSON.stringify(s));
  await save(P[1], 'invlost'); await save(P[1], '', true); s = await st(P[1]); ok(is(s, 9, 1, 4), 'الفاتورة انكتبت وضاع ردّها ⇒ وحدة بس ' + JSON.stringify(s));
  await save(P[2], 'stklost'); s = await st(P[2]); ok(is(s, 9, 1, 4), 'الكمّية انضافت وضاع ردّها ⇒ 9 مو 13 ' + JSON.stringify(s));
  let al = await save(P[3], 'stk'); s = await st(P[3]); ok(is(s, 5, 1, 0) && /لا تعمل فاتورة جديدة/.test(al), 'النت راح بعد الفاتورة ⇒ تنبيه صريح ' + JSON.stringify(s));
  await pg.evaluate(() => _insPendRun()); await pg.evaluate(() => _insPendRun()); s = await st(P[3]); ok(is(s, 9, 1, 4), 'رجع النت ⇒ دخلت لحالها مرّة وحدة ' + JSON.stringify(s));
  await save(P[3], ''); s = await st(P[3]); ok(is(s, 13, 2, 8), 'شراء تاني حقيقي بنفس البنود ⇒ فاتورة جديدة عادي ' + JSON.stringify(s));
  await H.call('/rest/v1/import_log', [{ inv_number: 'CN-' + new Date().getFullYear() + '-0007', inv_type: 'china', status: 'arrived', supplier: 'قديم', items_snapshot: [], total_amount: 1 }]);
  await save(P[5], 'num'); s = await st(P[5]); ok(is(s, 5, 0, 0), '(F111) آخر رقم ما انقرا ⇒ ولا فاتورة ولا كمّية ' + JSON.stringify(s));
  await save(P[5], 'num1', true); s = await st(P[5]); ok(is(s, 9, 1, 4), '(F111) فشلت مرّة ورجعت ⇒ انحفظت لحالها ' + JSON.stringify(s));
  const ship = cut => pg.evaluate(async ([a, cut]) => { window.__cut = cut; window.__w = 0; window.__t = []; const T = window.toast; window.toast = (m, k) => { window.__t.push(String(m)); return T(m, k); }; _saveLock = false; editId = null; invType = 'china'; cart = [{ product: a, qty: 2, unitPrice: 10, salePrice: 0, wholePrice: 0, minPrice: 0 }]; document.getElementById('in-supplier').value = 'مورّد شحنة'; await saveShipment(); window.__cut = ''; window.toast = T; return { w: window.__w, t: window.__t.join('|') }; }, [P[0], cut]);
  let sh = await ship('num'); const cn = async () => (await dump()).import_log.filter(x => x.supplier === 'مورّد شحنة').map(x => x.inv_number); ok(sh.w === 0 && /آخر رقم/.test(sh.t) && !(await cn()).length, '(F111) فاتورة الصين: ولا كتابة، وبيقول ليش: ' + sh.w + ' · ' + sh.t.slice(0, 90));
  await ship(''); const c1 = await cn(); ok(c1.length === 1 && /-0008$/.test(c1[0]), '(F111) ولمّا رجع النت أخدت الرقم اللي بعد 0007: ' + c1);
  await save(P[4], '', false, 'pending'); s = await st(P[4]); ok(is(s, 5, 1, 0), 'بالشحن ⇒ المخزون ما تغيّر');
  al = await pg.evaluate(async () => { window.__al = []; window.__cut = 'stk'; const x = ships.find(i => i.supplier === 'مورّد N5'); await GMTPoReceive.receive(x, { branchName: 'حلب' }); window.__cut = ''; return window.__al.join('|'); });
  ok(/لسّا ما تأكّد/.test(al), '«📦 استلمت» والنت مقطوع ⇒ بيقول مين ما دخل'); await pg.evaluate(() => _insPendRun()); s = await st(P[4]); ok(is(s, 9, 1, 4), 'وبيدخل بعد رجوع النت ' + JSON.stringify(s));
  const mv = ((await dump()).stock_moves || []).filter(x => String(x.item_id) === String(P[0].id)); ok(!mv.length || mv.every(x => x.reason === 'purchase'), 'بسجلّ المخزون مكتوبة «شراء»: ' + mv.map(x => x.reason));
  ok(await pg.evaluate(() => !localStorage.getItem('gmt_ins_stock_pend') && !localStorage.getItem('gmt_ins_try')), 'ما ضلّ شي معلّق');
  const real = errs.filter(e => !/status of|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
