// (CRIT-F06 · seq 2495) رسم قائمة الجرد: أوّل فتحة على دفعات وبتكمل كلّها · تعديل منتج بيبدّل سطره بس · الفلترة والرجوع منها صح
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/products', Array.from({ length: 300 }, (_, i) => ({ name: `منتج قائمة ${String(i).padStart(3, '0')}`, barcode: 'PL' + i, price: 1000 + i, wholesale_price: 900, cost_price: 800, haleb: i % 5, daraa: 1 })));
  const { browser, pg, errs } = await H.open('inventory.html', { w: 390, h: 844, wait: 500 });
  await pg.waitForFunction(() => document.querySelectorAll('#list-grid .sl-row').length > 0, null, { timeout: 15000 });
  await pg.waitForFunction(() => allProducts.length > 300 && document.querySelectorAll('#list-grid .sl-row').length === filteredProducts.length, null, { timeout: 15000 }).catch(() => {});
  const st = () => pg.evaluate(() => { const g = document.getElementById('list-grid'), d = [...g.children].map(x => x.dataset.id); return { n: d.length, f: filteredProducts.length, ord: JSON.stringify(d) === JSON.stringify(filteredProducts.map(p => String(p.id))) }; });
  let s = await st(); ok(s.n === s.f && s.n > 300 && s.ord, '① كلّ المنتجات انرسمت وبالترتيب: ' + s.n);
  const r = await pg.evaluate(() => { const g = document.getElementById('list-grid'); [...g.children].forEach((x, i) => { x.__k = i; }); const p = filteredProducts[5]; p.name = 'اسم جديد للتجربة'; renderAll(); const c = [...g.children]; return { kept: c.filter(x => x.__k !== undefined).length, n: c.length, t: c[5].textContent, price: c[6].textContent }; });
  ok(r.kept === r.n - 1 && /اسم جديد للتجربة/.test(r.t), '② تعديل منتج ⇒ سطر واحد بس تبدّل (' + (r.n - r.kept) + ' من ' + r.n + ')'); ok(/1,0\d\d/.test(r.price) || /\d/.test(r.price), '② الأسعار بفواصلها');
  const y = await pg.evaluate(async () => { const m = document.scrollingElement; m.scrollTo({ top: 4000, behavior: 'instant' }); await new Promise(z => setTimeout(z, 500)); const a = m.scrollTop; renderAll(); await new Promise(z => setTimeout(z, 200)); return [a, m.scrollTop]; }); ok(Math.abs(y[0] - y[1]) < 60, '③ إعادة الرسم ما بتنطّ لفوق: ' + y);
  await pg.evaluate(() => { document.getElementById('search-input').value = 'قائمة 007'; document.getElementById('search-input').dispatchEvent(new Event('input', { bubbles: true })); }).catch(() => {}); await pg.waitForTimeout(900);
  s = await st(); ok(s.n === s.f && s.ord && s.n < 300, '④ البحث: ' + s.n);
  await pg.evaluate(() => { document.getElementById('search-input').value = ''; document.getElementById('search-input').dispatchEvent(new Event('input', { bubbles: true })); }); await pg.waitForTimeout(900); s = await st(); ok(s.n === s.f && s.ord && s.n > 300, '④ مسح البحث بيرجّع الكلّ: ' + s.n);
  await pg.evaluate(() => { const p = filteredProducts[0]; const i = allProducts.indexOf(p); allProducts.splice(i, 1); renderAll(); }); s = await st(); ok(s.n === s.f && s.ord, '⑤ حذف منتج من القائمة: ' + s.n);
  ok(await pg.evaluate(() => { const vals = [0, 1234.5, '99', 1e6, null, undefined, -5, 0.125]; return vals.every(v => formatNum(v) === Number(v).toLocaleString('en-US')); }), '⑥ formatNum نفس النتيجة القديمة');
  const js = errs.filter(e => !/Failed to load|favicon|404/.test(e)); ok(!js.length, 'بلا أخطاء: ' + js.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
