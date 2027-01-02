// (POS-F45 · C2540) الكلفة المجهولة بتنحفظ فاضية بالفاتورة، مو «الحدّ الأدنى» ولا الجملة · (POS-F30g) عدّ الجرد بيبدّل السطر اللي تغيّر بس
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(250); } };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'أ بلا كلفة', barcode: 'CS1', price: 50, wholesale_price: 40, net_cost: 30, cost_price: 0, daraa: 5 }, { name: 'أ بكلفة', barcode: 'CS2', price: 50, wholesale_price: 40, net_cost: 30, cost_price: 6.71, daraa: 5 }, { name: 'أ صفر', barcode: 'CS3', price: 9, wholesale_price: 5, daraa: 1 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(ids => { newInvoice(); ids.forEach(id => addToCartFromDetail(id)); saleType = 'نقدي'; document.getElementById('custName').value = 'زبون الكلفة'; const ph = document.getElementById('custPhone'); if (ph) ph.value = '0999111222'; saveAndFinish(); }, [P[0].id, P[1].id]);
  let it = []; for (let i = 0; i < 40 && it.length < 2; i++) { await pg.waitForTimeout(250); await closeDialogs(pg); const d = await H.call('/__dump', undefined, 'GET'), v = (d.invoices || []).find(x => x.customer_name === 'زبون الكلفة'); it = v ? (d.invoice_items || []).filter(x => String(x.invoice_id) === String(v.id)) : []; }
  const a = it.find(x => x.product_id === P[0].id) || {}, b = it.find(x => x.product_id === P[1].id) || {};
  ok(it.length === 2 && !Number(a.cost_price) && !Number(a.purchase_price), 'كلفة مو معروفة (الحدّ الأدنى 30 · الجملة 40) ⇒ بتنحفظ فاضية: ' + [a.cost_price, a.purchase_price]);
  ok(Number(b.cost_price) === 6.71 && Number(b.purchase_price) === 6.71, 'كلفة معروفة ⇒ 6.71 متل ما هي');
  await pg.waitForTimeout(1200); await closeDialogs(pg);
  await pg.evaluate(() => { Object.keys(localStorage).filter(k => /^gmt_stockcount/.test(k)).forEach(k => localStorage.removeItem(k)); openStockCount(); }); await pg.waitForTimeout(2000);
  const first = await pg.evaluate(() => { const L = [...document.querySelectorAll('#sc-list input[data-sc-id]')]; L.forEach(i => { i.closest('[data-sc-rows]>div').__keep = 1; }); return L.map(i => i.dataset.scId); });
  const st = () => pg.evaluate(() => { const L = [...document.querySelectorAll('#sc-list input[data-sc-id]')]; return { ids: L.map(i => i.dataset.scId), kept: [...document.querySelectorAll('#sc-list [data-sc-rows]>div')].filter(x => x.__keep).length, n: L.length, foot: document.querySelector('[data-sc-foot]').innerText }; });
  await pg.evaluate(id => scSetCount(id, '3'), P[2].id); await pg.waitForTimeout(300); let s = await st();
  ok(first.length > 3 && s.n === first.length && new Set(s.ids).size === s.n && s.kept === s.n - 1, 'عدد واحد ⇒ سطر واحد تبدّل، والباقي نفسه: ' + s.kept + ' من ' + s.n);
  /* جرد الموظّف أعمى: المسجّل والفرق ما بيبيّنوا وهو عم يعدّ */
  const hid = await pg.evaluate(id => { const c = document.querySelector('#sc-list input[data-sc-id="' + id + '"]').closest('[data-sc-rows]>div'); return { blind: document.getElementById('stockcount-modal').classList.contains('sc-blind'), vis: [...c.querySelectorAll('.sc-k')].filter(x => x.offsetParent).length, n: c.querySelectorAll('.sc-k').length }; }, P[2].id);
  ok(hid.blind && hid.n === 2 && hid.vis === 0, 'الجرد الأعمى: المسجّل والفرق مخبّايين ' + JSON.stringify(hid));
  await pg.evaluate(() => { _scBlind = false; document.getElementById('stockcount-modal').classList.remove('sc-blind'); });
  const row = await pg.evaluate(id => { const i = document.querySelector('#sc-list input[data-sc-id="' + id + '"]'); return [i.value, i.closest('[data-sc-rows]>div').innerText.replace(/\s+/g, ' ')]; }, P[2].id); ok(row[0] === '3' && /\+2 زيادة/.test(row[1]), 'السطر فيه العدد والفرق: ' + row[1]);
  await pg.fill('#sc-list input[data-sc-id="' + P[1].id + '"]', '-3'); await pg.evaluate(id => { const i = document.querySelector('#sc-list input[data-sc-id="' + id + '"]'); i.dispatchEvent(new Event('change', { bubbles: true })); }, P[1].id); await pg.waitForTimeout(200);
  ok(await pg.evaluate(id => document.querySelector('#sc-list input[data-sc-id="' + id + '"]').value === '' && _scCounts[id] === undefined, P[1].id), 'رقم مرفوض (-3) ⇒ الخانة بترجع فاضية');
  await pg.evaluate(() => { const q = document.getElementById('sc-search'); q.value = 'ما في هيك شي'; scRenderList(); }); const e = await pg.evaluate(() => document.getElementById('sc-list').innerText); await pg.evaluate(() => { document.getElementById('sc-search').value = ''; scRenderList(); }); s = await st();
  ok(/لا نتائج/.test(e) && s.n === first.length && /يُعرض/.test(s.foot), 'بحث بلا نتيجة وبعدها رجوع ⇒ القائمة كاملة');
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR/.test(x)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
