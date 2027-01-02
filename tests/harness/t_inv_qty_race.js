// INV-F86 — بيعة صارت وإنت عم تعدّل الكمّية ما بتنمحي: الخانة السريعة · وضع التعديل · نافذة المنتج.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { prods } = await H.seed(), [A, B, C] = prods; const row = async id => (await H.call('/rest/v1/products?id=eq.' + id + '&select=price,haleb,daraa,homs,name,qty_manual_reason', undefined, 'GET'))[0];
  const set = (id, b) => fetch('http://127.0.0.1:' + (process.env.MOCK_PORT || 8197) + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  for (const p of [A, B, C]) await set(p.id, { haleb: 6, daraa: 5, homs: 3, price: 50 });
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 6000, mobile: false });
  await pg.evaluate(() => { window.__a = []; window.__q = 0; GMTAsk.confirm = async () => true; GMTAsk.alert = async m => { __a.push(String(m)); }; GMTAsk.prompt = async () => { __q++; return 'جرد يدوي'; }; if (window.GMTAuth) GMTAuth.ask = async () => true; invQtyUnlockSet('جرد يدوي'); });
  const mem = (id, k) => pg.evaluate(([id, k]) => allProducts.find(x => String(x.id) === String(id))[k], [id, k]), al = () => pg.evaluate(() => __a.splice(0).join(' | ')), q = () => pg.evaluate(() => { const v = __q; __q = 0; return v; });
  const inline = async (id, col, v) => { await pg.evaluate(async ([id, col, v]) => { const p = allProducts.find(x => String(x.id) === String(id)), el = document.createElement('span'); document.body.appendChild(el); await startInlineEdit(el, id, col, Number(p[col]) || 0); const i = document.querySelector('input.inline-edit-input'); i.value = v; i.blur(); }, [id, col, v]); await pg.waitForTimeout(900); };

  /* ① الخانة السريعة */
  await inline(A.id, 'haleb', '8'); let r = await row(A.id); ok(r.haleb === 8 && r.qty_manual_reason === 'جرد يدوي', '① ما صار شي بالأثناء ⇒ انحفظت 8 مع السبب');
  await set(A.id, { haleb: 7 }); await inline(A.id, 'haleb', '9'); r = await row(A.id); let a = await al();
  ok(r.haleb === 7 && await mem(A.id, 'haleb') === 7 && /كانت 8 وصارت 7/.test(a), '② انباعت قطعة ⇒ البيعة ما انمحت، والرسالة بتقول شو صار: ' + a.replace(/\n/g, ' ').slice(0, 110));

  /* وضع التعديل السريع */
  await q(); const em = (id, col, from, to) => pg.evaluate(([id, col, from, to]) => { const p = allProducts.find(x => String(x.id) === String(id)); p[col] = to; triggerAutoSave(id, col, from, to); }, [id, col, from, to]);
  await pg.evaluate(() => toggleEditMode()); await set(B.id, { daraa: 4 });
  await em(B.id, 'haleb', 6, 10); await em(B.id, 'price', 50, 55); await pg.waitForTimeout(1900); r = await row(B.id);
  ok(r.haleb === 10 && r.price === 55, '③ كمّية ثمّ سعر ورا بعض ⇒ التنين انحفظوا (كانت الكمّية تضيع): ' + JSON.stringify([r.haleb, r.price]));
  ok(r.daraa === 4 && r.homs === 3, '④ وباقي الفروع ما انلمسوا (كانت بيعة درعا تنمحي): ' + JSON.stringify([r.daraa, r.homs]));
  await em(B.id, 'homs', 3, 2); await pg.waitForTimeout(1700); r = await row(B.id); ok(r.homs === 2 && r.qty_manual_reason === 'جرد يدوي' && await q() === 1, '⑤ السبب بينسأل مرّة وحدة وبينكتب');
  await em(B.id, 'daraa', 5, 7); await pg.waitForTimeout(1900); r = await row(B.id); a = await al(); ok(r.daraa === 4 && await mem(B.id, 'daraa') === 4 && /كانت 5 وصارت 4/.test(a), '⑥ وتعديل على رقم قديم ⇒ ما بينكتب');
  await pg.evaluate(() => { toggleEditMode(); toggleEditMode(); GMTAsk.prompt = async () => null; }); await em(B.id, 'homs', 2, 9); await pg.waitForTimeout(1700); r = await row(B.id); ok(r.homs === 2 && await mem(B.id, 'homs') === 2, '⑦ بلا سبب ⇒ بيرجع الرقم القديم');
  /* بالكيبورد متل الموظّف */
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'تصحيح'; }); const k = await pg.evaluate(() => { const i = editModeCells.findIndex(c => c.colKey === 'haleb'), c = editModeCells[i]; jumpToCell(i); return c.productId; });
  await pg.waitForTimeout(300); await pg.fill('input.edit-mode-input', '21'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1900); ok((await row(k)).haleb === 21, '⑧ من الكيبورد: كتابة + Enter ⇒ انحفظت');
  await pg.evaluate(() => { if (editModeActive) toggleEditMode(); GMTAsk.prompt = async () => 'جرد يدوي'; });

  /* نافذة المنتج */
  const form = async (id, vals, mid) => { await pg.evaluate(id => openProductModal(id), id); await pg.waitForTimeout(700); if (mid) await mid(); await pg.evaluate(async v => { Object.keys(v).forEach(k => { document.getElementById(k).value = v[k]; }); await saveProduct(); }, vals); await pg.waitForTimeout(1200); };
  await form(C.id, { 'bf-haleb': '4', 'f-price': '60' }, () => set(C.id, { daraa: 1 })); r = await row(C.id); ok(r.haleb === 4 && r.price === 60 && r.daraa === 1, '⑨ النافذة: اللي تغيّر بس، وبيعة درعا بمكانها ' + JSON.stringify([r.haleb, r.price, r.daraa]) + (await al()));
  await form(C.id, { 'bf-haleb': '9', 'f-price': '65' }, () => set(C.id, { haleb: 3 })); r = await row(C.id); a = await al(); ok(r.haleb === 3 && r.price === 65 && /كانت 4 وصارت 3/.test(a), '⑩ انباعت والنافذة مفتوحة ⇒ السعر انحفظ والبيعة ما انمحت ' + JSON.stringify([r.haleb, r.price]));
  const sw = await pg.evaluate(() => GMTBug.list().filter(e => /silent_write|double_write/.test(JSON.stringify(e))).map(e => e.type + ':' + String(e.msg || e.message).slice(0, 60))); ok(!sw.length, 'ومنع الكتابة ما بيطلّع إنذار «كتابة صامتة» كاذب (SH-F77) ' + sw.join('|'));
  const E = errs.filter(x => !/Failed to load|status of|ERR_/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2).join('|').slice(0, 200));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
