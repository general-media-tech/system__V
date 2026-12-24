// (LNS-D05 ب) شريط سلّة المسح: أدمن فقط · ضربة سكانر سريعة تنضاف · النافذة data-gmt-modal · ± وتراجع وتفريغ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const prods = await (await fetch(H.M + '/rest/v1/products?select=id,name,barcode&barcode=not.is.null&limit=3')).json();
  const P = prods.filter(p => p.barcode && String(p.barcode).length >= 4)[0];
  if (!P) { console.log('  ✘ ما في منتج بباركود بالـseed'); process.exit(1); }
  const a = await H.open('home.html', { init: H.ADMIN_INIT + ";try{localStorage.removeItem('gmt_basket_v1');localStorage.setItem('gmt_bb_askqty','0')}catch(e){}", w: 1366, h: 900, mobile: false, wait: 4500 });
  const pg = a.pg;
  await pg.waitForFunction(() => !!document.getElementById('gmt-basket-btn'), null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => !!document.getElementById('gmt-basket-btn')), 'الأدمن: زرّ 🧺 موجود');
  await pg.waitForFunction(() => window.GMTBasketBar && true, null, { timeout: 3000 }).catch(() => {});
  /* (LNS-F46) السلّة مسكّرة ⇒ المسحة لشبكة المسح مو للسلّة · مفتوحة ⇒ بتنضاف */
  await pg.evaluate(() => document.getElementById('gmt-basket-btn').click());
  /* ضربة سكانر سريعة: حروف متتالية بلا فاصل + Enter */
  await pg.evaluate(async code => { window.GMTBasket.setProducts([{ id: 'T1', name: 'منتج اختبار', barcode: code }]); for (const ch of code) { document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, String(P.barcode));
  const n1 = await pg.evaluate(() => window.GMTBasket.count());
  ok(n1 === 1, 'ضربة سكانر ⇒ السلّة ' + n1);
  const m = await pg.evaluate(() => { const o = document.getElementById('gmt-basket-ov'); return { has: !!o, modal: o && o.getAttribute('data-gmt-modal'), rows: o ? o.querySelectorAll('[data-bb-row]').length : 0 }; });
  ok(m.has && m.modal === 'static' && m.rows === 1, 'النافذة data-gmt-modal وفيها صفّ: ' + JSON.stringify(m));
  /* 🏷️ ملصقات: يمرّر الباركود والكمّية لـGMTLabels.openSheet (طباعة فقط) */
  const lb = await pg.evaluate(async () => { window.GMTLabels = { openSheet: (rows, o) => { window.__lbl = rows; } }; document.querySelector('[data-bb-labels]').click(); await new Promise(r => setTimeout(r, 200)); return window.__lbl || null; });
  ok(lb && lb.length === 1 && lb[0].qty === 1 && lb[0].barcode, 'زرّ 🏷️ ملصقات ⇒ openSheet بالباركود والكمّية: ' + JSON.stringify(lb));
  await pg.evaluate(() => document.querySelector('[data-bb-inc]').click());
  ok(await pg.evaluate(() => window.GMTBasket.count()) === 2, '+ ⇒ ٢');
  await pg.evaluate(() => document.querySelector('[data-bb-dec]').click());
  ok(await pg.evaluate(() => window.GMTBasket.count()) === 1, '− ⇒ ١');
  await pg.evaluate(() => document.querySelector('[data-bb-del]').click());
  ok(await pg.evaluate(() => window.GMTBasket.count()) === 0, 'حذف ⇒ ٠ والنافذة تعرض «فاضية»');
  await pg.evaluate(() => document.querySelector('[data-bb-close]').click());
  ok(await pg.evaluate(() => !document.getElementById('gmt-basket-ov')), 'الإغلاق يشيل النافذة');
  /* الكتابة العادية ببقيّة الصفحة ما بتنلتقط */
  await pg.evaluate(() => { for (const ch of 'abcdef') document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); });
  await pg.waitForTimeout(150);
  await pg.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  ok(await pg.evaluate(() => window.GMTBasket.count()) <= 1, 'ما في إضافة من كتابة عادية بلا منتج مطابق');
  /* (INV-F36 · طلب المالك) ميزات جهاز الجرد داخل سلّة الرئيسية */
  await pg.evaluate(() => { window.GMTBasket.clear(); document.getElementById('gmt-basket-btn').click(); });
  const ui = await pg.evaluate(() => { const o = document.getElementById('gmt-basket-ov'); const q = s => !!o.querySelector(s);
    return { cam: q('[data-bb-cam]'), name: q('[data-bb-name]'), pur: o.querySelectorAll('[data-bb-purpose] option').length, save: q('[data-bb-save]'), saved: q('[data-bb-saved]'), exp: q('[data-bb-export]'), imp: q('[data-bb-import]'), dest: [...o.querySelectorAll('[data-bb-dest]')].map(a => a.getAttribute('href')), camLive: !!document.getElementById('gmt-scan-ui'), wip: /قيد التجهيز/.test(o.textContent) }; });
  ok(ui.cam && ui.name && ui.pur === 8 && ui.save && ui.saved && ui.exp && ui.imp, 'الأدوات: كاميرا · اسم · غرض(٧) · حفظ · سلالي · إكسل · استيراد: ' + JSON.stringify(ui));
  ok(!ui.camLive, 'الكاميرا ما بتشتغل لحالها — بس بالكبسة');
  ok(!ui.wip, 'ما عاد في «قيد التجهيز»');
  const man = await pg.evaluate(async code => { const o = document.getElementById('gmt-basket-ov'), i = o.querySelector('[data-bb-code]');
    i.value = code; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    i.value = 'ZZ-NOPE-77'; o.querySelector('[data-bb-add]').click();
    return window.GMTBasket.items().map(x => ({ pid: x.pid, qty: x.qty, unk: !!x.unknown })); }, 'BC0000');
  ok(man.length === 2 && man.some(x => !x.unk && x.qty === 1) && man.some(x => x.unk && x.pid === 'u:ZZ-NOPE-77'), 'إدخال يدوي: معروف +١ · مجهول ينحفظ للمراجعة: ' + JSON.stringify(man));
  const cam = await pg.evaluate(() => { window.GMTScan = { camera: (fn, o) => { window.__camO = o; fn('BC0000'); fn('BC0000'); return { close() {} }; } };
    document.querySelector('[data-bb-cam]').click(); return new Promise(r => setTimeout(() => r({ o: window.__camO && window.__camO.continuous, q: (window.GMTBasket.items().find(x => !x.unknown) || {}).qty }), 400)); });
  ok(cam.o === true && cam.q === 3, '📷 كبسة الكاميرا ⇒ مسح متتابع يضيف للسلّة: ' + JSON.stringify(cam));
  const nt = await pg.evaluate(() => { const o = document.getElementById('gmt-basket-ov'), n = o.querySelector('[data-bb-note]'); n.value = 'كرتونة مفتوحة'; n.dispatchEvent(new Event('change', { bubbles: true }));
    const nm = o.querySelector('[data-bb-name]'); nm.value = 'رفّ الكاميرات'; nm.dispatchEvent(new Event('change', { bubbles: true }));
    const pu = o.querySelector('[data-bb-purpose]'); pu.value = 'transfer'; pu.dispatchEvent(new Event('change', { bubbles: true }));
    return { note: window.GMTBasket.items()[0].note, meta: window.GMTBasket.meta() }; });
  ok(nt.note === 'كرتونة مفتوحة' && nt.meta.name === 'رفّ الكاميرات' && nt.meta.purpose === 'transfer', 'ملاحظة لكلّ بند + اسم + غرض: ' + JSON.stringify(nt));
  const sv = await pg.evaluate(async () => { document.querySelector('[data-bb-save]').click(); await new Promise(r => setTimeout(r, 1200));
    const l = window.GMTBasketStore ? window.GMTBasketStore.list() : []; window.GMTBasket.clear();
    document.querySelector('[data-bb-saved]').click(); await new Promise(r => setTimeout(r, 300));
    const b = document.querySelector('[data-bb-sopen]'); if (b) b.click(); await new Promise(r => setTimeout(r, 300));
    return { saved: l.length, name: l[0] && l[0].name, back: window.GMTBasket.count(), rows: document.querySelectorAll('[data-bb-row]').length }; });
  ok(sv.saved === 1 && sv.name === 'رفّ الكاميرات' && sv.back === 4 && sv.rows === 2, '💾 حفظ باسم ⇒ 📂 سلالي ⇒ كمّل (رجعت البنود): ' + JSON.stringify(sv));
  /* (seq 2070) بالآخر «شو بدّك تعمل؟» — الإجراء المناسب للغرض (نقل) أوّلاً */
  const av = await pg.evaluate(() => { document.querySelector('[data-bb-done]').click(); const l = document.querySelector('[data-bb-list]');
    const first = l.querySelector('[data-bb-dest],[data-bb-act]'); return { first: first && (first.getAttribute('data-bb-dest') || first.getAttribute('data-bb-act')), dest: [...l.querySelectorAll('[data-bb-dest]')].map(a => a.getAttribute('href')), acts: [...l.querySelectorAll('[data-bb-act]')].map(a => a.getAttribute('data-bb-act')) }; });
  ok(av.first === 'transfer' && av.dest.length === 4 && av.dest.includes('inventory.html?basket=1') && av.dest.includes('pos.html?go=basket') && ['export', 'save', 'wa', 'labels'].every(k => av.acts.includes(k)), '✅ خلصت ⇒ الإجراءات (الغرض «نقل» أوّلاً · تسوية · مبيع · إكسل · حفظ…): ' + JSON.stringify(av));
  await pg.evaluate(() => document.querySelector('[data-bb-back]').click());
  const dlP = pg.waitForEvent('download', { timeout: 15000 }).catch(() => null);
  await pg.evaluate(() => document.querySelector('[data-bb-export]').click());
  const dl = await dlP; let xl = null;
  if (dl) { try { const X = require('../../lib/xlsx.full.min.js'); const wb = X.read(require('fs').readFileSync(await dl.path()), { type: 'buffer' }); xl = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }); } catch (e) { xl = String(e); } }
  ok(Array.isArray(xl) && xl.length >= 3 && JSON.stringify(xl).includes('BC0000') && JSON.stringify(xl).includes('كرتونة مفتوحة'), '⬇️ إكسل فيه الباركود والملاحظة: ' + JSON.stringify(xl).slice(0, 160));
  if (dl) {
    await pg.evaluate(() => window.GMTBasket.clear());
    await pg.setInputFiles('[data-bb-file]', await dl.path());
    await pg.waitForFunction(() => window.GMTBasket.count() >= 4, null, { timeout: 8000 }).catch(() => {});
    ok(await pg.evaluate(() => window.GMTBasket.count()) === 4, '⬆️ استيراد نفس الملف ⇒ رجعت ٤ قطع');
  }
  const cd = await pg.evaluate(async P => { window.GMTBasket.setProducts([P]); window.GMTBasket.add(P.barcode, 1); document.querySelector('[data-bb-back]') && document.querySelector('[data-bb-back]').click(); await new Promise(r => setTimeout(r, 100)); const b = document.querySelector('[data-bb-card="' + P.id + '"]'); b.click();
    for (let i = 0; i < 40 && !document.querySelector('[data-bb-stock]'); i++) await new Promise(r => setTimeout(r, 150));
    return { stock: document.querySelectorAll('[data-bb-stock] tbody tr').length, links: [...document.querySelectorAll('[data-bb-link]')].map(a => a.getAttribute('href').replace(/.*view=/, '')) }; }, P);
  ok(cd.stock >= 2 && cd.links.join() === 'det,mov,edit', 'بطاقة المنتج: مخزون الفروع + المجموع + تفاصيل/حركة وفواتير/إعدادات: ' + JSON.stringify(cd));
  /* (seq 2088) «📜 حركة المنتج» بنفس الصفحة فوق نافذة السلّة */
  await pg.evaluate(() => document.querySelector('[data-bb-moves]').click());
  await pg.waitForFunction(() => { const m = document.getElementById('movement-modal'); return m && /من وين أجا/.test(m.innerText); }, null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => { const m = document.getElementById('movement-modal'); return !!m && Number(getComputedStyle(m).zIndex) >= 100000 && /حركة المنتج/.test(m.innerText) && /من وين أجا/.test(m.innerText); }), 'بطاقة المنتج: «📜 شو انباع · شو انشرى» بتفتح حركة المنتج فوق السلّة');
  await pg.evaluate(() => { const m = document.getElementById('movement-modal'); if (m) m.remove(); });
  /* (seq 2070) الغرض أوّلاً ⇐ مسح ⇐ رقم */
  const fl = await pg.evaluate(async () => { const B = window.GMTBasket; B.clear(); B.setMeta({ purpose: '' }); document.querySelector('[data-bb-back]') && document.querySelector('[data-bb-back]').click();
    window.GMTBasketBar.close(); window.GMTBasketBar.open(); const W = ms => new Promise(r => setTimeout(r, ms)); await W(100);
    const picks = document.querySelectorAll('[data-bb-ppick]').length; document.querySelector('[data-bb-ppick="count"]').click(); await W(50);
    const pur = B.meta().purpose, gone = !document.querySelector('[data-bb-ppick]');
    const ck = document.querySelector('[data-bb-askqty]'); ck.checked = true; ck.dispatchEvent(new Event('change', { bubbles: true }));
    const i = document.querySelector('[data-bb-code]'); i.value = 'BC0000'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await W(150);
    const box = document.querySelector('[data-bb-qtybox]'), shown = box.style.display !== 'none', focused = document.activeElement === box.querySelector('[data-bb-qty-in]');
    const q = box.querySelector('[data-bb-qty-in]'); q.value = '7'; q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await W(50);
    const q7 = (B.items()[0] || {}).qty, hid = box.style.display === 'none';
    let calls = 0; window.GMTScan = { camera: (fn, o) => { calls++; window.__o2 = o; if (calls === 1) fn('BC0000'); return { close() {} }; } };
    document.querySelector('[data-bb-cam]').click(); await W(300);
    const q2 = box.querySelector('[data-bb-qty-in]'); const before = q2.value; q2.value = '4'; q2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await W(400);
    const q4 = (B.items()[0] || {}).qty;
    /* سكانر كتب باركود بخانة العدد ⇒ مسحة جديدة مو عدد */
    window.GMTBasketBar._addCode('BC0000', 'manual'); await W(100);
    const q3 = document.querySelector('[data-bb-qty-in]'); q3.value = 'ZZ123456'; q3.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await W(100);
    return { picks, pur, gone, shown, focused, q7, hid, single: window.__o2 && window.__o2.continuous === false, before, q4, again: calls, unk: B.items().some(x => x.pid === 'u:ZZ123456') }; });
  ok(fl.picks === 7 && fl.pur === 'count' && fl.gone, 'بلا غرض ⇒ «شو بدّك تعمل؟» (٧ خيارات) ⇒ جرد: ' + JSON.stringify(fl).slice(0, 80));
  ok(fl.shown && fl.focused && fl.q7 === 7 && fl.hid, 'مسحة ⇒ خانة العدد (مركّز عليها) ⇒ 7 + Enter ⇒ العدد 7');
  ok(fl.single && fl.before === '8' && fl.q4 === 4 && fl.again === 2, '📷 مسحة وحدة ⇒ العدد ⇒ الكاميرا رجعت لحالها للقطعة الجاية: ' + JSON.stringify(fl));
  ok(fl.unk, 'باركود انكتب بخانة العدد (سكانر) ⇒ انضاف كمسحة مو كعدد');
  await a.browser.close();
  /* غير الأدمن: لا زرّ */
  const s = await H.open('home.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
  ok(await s.pg.evaluate(() => !document.getElementById('gmt-basket-btn')), 'الموظّف: ما في زرّ سلّة');
  await s.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
