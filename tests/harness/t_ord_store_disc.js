// seq 2909: تعديل أوردر المتجر ما بيمسح أسعار البنود · خانة «حسم» بتنزل من قيمة الطلب وبتبيّن على «فاتورة طلب المتجر»
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 4000 });
  await pg.evaluate(() => {
    orders.push({ id: 990001, order_number: 'ORD-990001', name: 'زبون تجربة', phone: '0999000111', address: 'دمشق', branch: 'المتجر الإلكتروني', status: 'pending', price: 660, qty: 2, notes: 'ملاحظة', created_at: new Date().toISOString(),
      items_json: JSON.stringify([{ name: 'قطعة أ', qty: 1, price: 60, image_url: 'x.jpg' }, { name: 'قطعة ب', qty: 1, price: 600 }]) });
  });
  await pg.evaluate(() => openEditModal(990001)); await pg.waitForTimeout(900);
  const a = await pg.evaluate(() => ({ items: getItemsFromModal('edit'), price: document.getElementById('edit-price').value, disc: document.getElementById('edit-disc').value }));
  ok(a.items.map(i => i.price).join() === '60,600' && a.items[0].image_url === 'x.jpg', 'فتح التعديل ⇒ أسعار البنود وصورها باقية: ' + JSON.stringify(a.items));
  ok(a.disc === '' && Number(a.price) === 660, 'بلا حسم سابق ⇒ الخانة فاضية والقيمة 660');
  const b = await pg.evaluate(() => { const d = document.getElementById('edit-disc'); d.value = '30'; d.dispatchEvent(new Event('input', { bubbles: true }));
    return { price: document.getElementById('edit-price').value, note: ordDiscNote('ملاحظة'), hint: document.querySelector('[data-disc-hint]').textContent }; });
  ok(Number(b.price) === 630 && b.note === 'ملاحظة\n🏷️ حسم − 30$' && /660/.test(b.hint), 'حسم 30 ⇒ القيمة 630 وسطر بالملاحظات: ' + JSON.stringify(b));
  const h = await pg.evaluate(() => { const o = orders.find(x => x.id === 990001); return storeInvoiceHTML(Object.assign({}, o, { price: 630, notes: ordDiscNote(o.notes) }), {}); });
  const t = h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  ok(/60\.00/.test(t) && /600\.00/.test(t) && /660\.00/.test(t) && /30\.00/.test(t) && /630\.00/.test(t), 'الفاتورة: أسعار البنود + المجموع 660 + الخصم 30 + الصافي 630');
  const n = await pg.evaluate(() => storeInvoiceHTML({ id: 5, name: 'ز', price: 100, items_json: '[{"name":"بلا سعر","qty":1}]' }, {}));
  ok(/<td>قطعة<\/td><td>—<\/td><td>—<\/td>/.test(n), 'بند بلا سعر ⇒ «—» مو 0.00');
  ok(!errs.filter(e => !/Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
