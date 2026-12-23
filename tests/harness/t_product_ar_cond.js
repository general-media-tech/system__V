// (CAT-F03) الاسم العربي إلزامي بكلّ نموذج منتج جديد، والمنتج القديم بيتعدّل سعره بلا منع · (CAT-F08 · A1779) الجديد والأوبن بوكس: زرّ الحالة + مطابقة سطر الفاتورة · وترتيب بحث المتجر بالنوع
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), real = e => e.filter(x => !/Failed to load resource|status of/.test(x));
const by = n => H.call('/rest/v1/products?name=eq.' + encodeURIComponent(n) + '&select=*', undefined, 'GET');
(async () => {
  const { prods } = await H.seed(), P = prods[0];
  await H.call('/rest/v1/products?id=eq.' + P.id, { name: 'XYZ-900', alt_names: null }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + prods[1].id, { name: 'Canon 50 stm', alt_names: 'عدسة خمسين' }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + prods[2].id, { name: 'Canon 50 stm new', alt_names: 'عدسة خمسين' }, 'PATCH');
  let o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 5500 }), pg = o.pg;
  const toasts = () => pg.evaluate(() => window.__t.join(' | '));
  await pg.evaluate(() => { window.__t = []; const s = showToast; showToast = window.showToast = (m, k) => { window.__t.push(m); return s(m, k); }; });
  /* ① منتج جديد بالجرد */
  await pg.evaluate(async () => { await openProductModal(); document.getElementById('f-name').value = 'ABC-55'; document.getElementById('f-price').value = '5'; await saveProduct(); }); await sleep(500);
  ok(!(await by('ABC-55')).length && /اسم عربي/.test(await toasts()), 'منتج جديد باسم إنكليزي بس ⇒ ما انحفظ + رسالة واضحة');
  await pg.evaluate(async () => { document.getElementById('f-alt-names').value = 'هولدر موبايل'; await saveProduct(); }); await sleep(1500);
  ok((await by('ABC-55')).length === 1, 'مع اسم عربي بالبديلة ⇒ انحفظ');
  /* ② منتج قديم بلا عربي: السعر بيتعدّل */
  await pg.evaluate(async id => { window.__t.length = 0; closeModal('product-modal'); await openProductModal(id); document.getElementById('f-price').value = '97'; await saveProduct(); }, P.id); await sleep(3000);   /* فوق سعر الجملة (٨٠) — تحته بيطلع سؤال «تأكّد من السعر» */
  ok(Number((await by('XYZ-900'))[0].price) === 97 && /بلا اسم عربي/.test(await toasts()), 'منتج قديم بلا عربي ⇒ السعر انحفظ مع تنبيه (ما في منع)');
  /* ③ زرّ الحالة بصفحة المنتج */
  await pg.evaluate(() => { document.querySelectorAll('.modal-overlay').forEach(x => x.style.display = 'none'); }); await pg.evaluate(id => invOpenFullEdit(id), prods[1].id); await pg.waitForSelector('#gmt-pe [data-pe-cond]', { timeout: 9000 }).catch(() => {});
  const c = await pg.evaluate(() => { const n = document.querySelector('#gmt-pe [data-f="name"]'), b = document.querySelector('#gmt-pe [data-pe-cond]'), nt = document.querySelector('#gmt-pe [data-pe-condnote]'), a = nt.innerText; b.click(); const x = n.value; b.click(); return { a, x, y: n.value }; });
  ok(/— أوبن بوكس$/.test(c.x) && c.y === 'Canon 50 stm', 'زرّ «أوبن بوكس» بيضيفها للاسم وبيشيلها: ' + c.x); ok(/50 stm new/.test(c.a), 'وبيقول إنّ في نسخة تانية: ' + c.a);
  ok(!real(o.errs).length, 'الجرد بلا أخطاء ' + real(o.errs).slice(0, 2)); await o.browser.close();
  /* ④ المشتريات */
  o = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 6000 }); pg = o.pg;
  const r = await pg.evaluate(() => {
    const T = []; const t0 = toast; toast = window.toast = (m, k) => { T.push(m); return t0(m, k); };
    openNpModal('QQ-77'); document.getElementById('np-name').value = 'QQ-77'; const n0 = prods.length; saveNewProd(); const a = prods.length === n0 && /اسم عربي/.test(T.join());
    document.getElementById('np-alt').value = 'مسند كتف، ريغ'; saveNewProd(); const p = prods.find(x => x.name === 'QQ-77'), np = _npAlt({}, p || {});
    prods.length = 0; [['n', 'Godox TT600 فلاش'], ['o', 'Godox TT600 فلاش — أوبن بوكس'], ['z', 'Canon 700D']].forEach(x => prods.push({ id: x[0], name: x[1] }));
    const m = s => { const x = _exMatch({ name: s }); return (x.prod ? x.prod.id : 'new') + (x.cond ? ':cond' : '') + (x.amb ? ':amb' : ''); };
    return { a, alt: np.alt_names, st: np.search_terms, open: m('Godox TT600 فلاش open box'), nw: m('Godox TT600 فلاش new'), plain: m('Godox TT600 فلاش'), only: m('Canon 700D open box') };
  });
  ok(r.a, 'منتج جديد من الشراء بلا عربي ⇒ ممنوع مع رسالة'); ok(r.alt === 'مسند كتف، ريغ' && /مسند كتف · ريغ/.test(r.st), 'والاسم العربي بينكتب بالأسماء البديلة وكلمات البحث');
  ok(/^o/.test(r.open), 'سطر «open box» ⇒ النسخة الأوبن بوكس: ' + r.open); ok(/^n/.test(r.nw), 'سطر «new» ⇒ الجديد: ' + r.nw); ok(!/^o/.test(r.plain) || /amb/.test(r.plain), 'بلا كلمة حالة ⇒ ما بيروح للأوبن بوكس بصمت: ' + r.plain);
  ok(!/^z$/.test(r.only), 'أوبن بوكس وما عنّا غير الجديد ⇒ ما بيندمج مع الجديد بصمت: ' + r.only);
  ok(!real(o.errs).length, 'المشتريات بلا أخطاء ' + real(o.errs).slice(0, 2)); await o.browser.close();
  /* ⑤ المتجر: النوع قبل الإكسسوار */
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'c1', name: 'x' }], banners: [], products: [['h', 'هولدر ترايبود موبايل'], ['b', 'حقيبة ترايبود'], ['t', 'NP-8850 ترايبود'], ['t2', 'ترايبود Q111']].map(x => ({ id: x[0], name: x[1], price: 5, stock: 1, category_ids: ['c1'], images: [] })) }]);
  o = await H.open('store.html', { init: "try{localStorage.setItem('gmt_notif_prompted','1')}catch(e){}", w: 390, h: 844, wait: 5000 }); pg = o.pg;
  const names = await pg.evaluate(() => { performSearch('ترايبود'); return document.getElementById('search-results-section').innerText.split('\n').filter(x => /ترايبود/.test(x) && !/نتائج/.test(x)); });
  ok(names.length >= 4 && names.slice(0, 2).every(x => /^(ترايبود|NP)/.test(x.trim())), 'المتجر: «ترايبود» ⇐ الترايبودات أوّلاً: ' + names.join(' | ')); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
