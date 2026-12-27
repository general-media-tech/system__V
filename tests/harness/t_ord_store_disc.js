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
  /* ORD-F61: أوردر المالك (320) — أصناف بلا سعر وباسم عربي ⇒ بيسأل، بيحفظ، وبتطلع كاملة */
  await pg.evaluate(() => { orders.push({ id: 990002, order_number: 'ORD-990002', name: 'ز', phone: '0', branch: 'المتجر الإلكتروني', status: 'pending', price: 100, qty: 3, created_at: new Date().toISOString(), items_json: JSON.stringify([{ name: 'مصدّ حماية من الاصطدام DJI Neo 2', qty: 1, price: 22 }, { name: 'بطارية درون DJI Neo 2', qty: 2 }, { name: 'قطعة غريبة', qty: 1, price: 10 }]) });
    window._w = []; window.open = () => { const d = { t: '', document: { write: h => { d.t = h; }, close() {} } }; window._w.push(d); return d; }; window._sv = []; window.sbUpdate = async (id, p) => { window._sv.push([id, p]); return [{ id }]; }; orderPatchChecked = async (id, p) => { window._sv.push([id, p]); return { ok: true }; }; });
  pg.evaluate(() => { storeOrderInvoice(990002); }); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 8000 });
  ok(await pg.evaluate(() => window._w.length === 0 && document.querySelectorAll('.gmtask-ov .gmtask-in').length === 2), 'صنف بلا سعر + صنف عربي ⇒ سؤالين قبل الفاتورة');
  const box = pg.locator('.gmtask-ov .gmtask-in'); await box.nth(0).fill('30'); await box.nth(1).fill('Special Part'); await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => window._w.length === 0 && /ناقص 8\$/.test(document.querySelector('.gmtask-ov').textContent)), 'المجموع أقلّ من قيمة الطلب ⇒ بيوقف وبيقول قدّيش ناقص');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await box.nth(0).fill('35'); await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(700);
  await pg.click('.gmtask-ov button:has-text("بالدولار")'); await pg.waitForTimeout(500);
  const z = await pg.evaluate(() => { const t = ((window._w[0] || {}).t || '').replace(/<style[\s\S]*?<\/style>/g, ''); return { rows: (t.match(/<tr><td style="font-size:11px[\s\S]*?<\/tr>/g) || []).join('').replace(/<[^>]+>/g, ' '), sv: window._sv.length }; });
  ok(z.sv === 1 && /35\.00/.test(z.rows) && /70\.00/.test(z.rows) && /DJI Neo 2 Battery/.test(z.rows) && /Special Part/.test(z.rows) && !/—/.test(z.rows.replace(/قطعة/g, '')), 'انحفظت وطلعت: كلّ الأسعار وكلّ الأسماء إنجليزي: ' + z.rows.replace(/\s+/g, ' ').slice(0, 200));
  /* ORD-F62: «عم غير العملة عم تضل بالدولار» */
  await pg.evaluate(() => { window._w = []; orders.find(x => x.id === 990002).notes = '💱 بالليرة على سعر 140'; storeOrderInvoice(990002); });
  await pg.waitForSelector('.gmtask-ov button:has-text("بالليرة")', { timeout: 8000 }); await pg.click('.gmtask-ov button:has-text("بالليرة")'); await pg.waitForTimeout(500);
  const sy = await pg.evaluate(() => ((window._w[0] || {}).t || '').replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  ok(/14,000 S\.P/.test(sy) && /3,080/.test(sy) && /9,800/.test(sy) && /ليرة سورية/.test(sy) && !/\$/.test(sy), 'اخترت ليرة ⇒ كلّ الفاتورة بالليرة وبلا ولا علامة دولار: ' + sy.slice(0, 60));
  ok(!errs.filter(e => !/Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
