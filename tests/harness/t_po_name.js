// PUR-F96 (المالك ٢٧ ك١): فاتورة الشراء باسمها (مورّد · تاريخ · ورقة) مو برقم النظام · والبحث بالاسم والتاريخ · والرقم الأصلي ما تغيّر
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✔ ' : '✘ ') + m); };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { w: 390, h: 844, wait: 4500 });
  const n = await pg.evaluate(() => { const o = GMTPoName.of; return [
    o({ inv_number: 'PO-2026-0062', inv_type: 'instant', supplier: 'شركة مدى', supplier_inv: 'ف/م 2/15327', inv_date: '2026-12-02' }),
    o({ inv_number: 'PO-2026-0003', inv_type: 'instant', supplier: 'شركة الرائد لتجارة اكسسوار الموبايل (Al Raed)', supplier_inv: '4120', inv_date: '2026-10-05' }),
    o({ inv_number: 'PO-2026-0063', inv_type: 'instant', supplier: 'صالة عالم الإكسسوار (سوريا)', supplier_inv: null, inv_date: '2026-12-06' }),
    o({ inv_number: 'EU-2026-0003', inv_type: 'germany', supplier: 'European store', inv_date: '2026-05-30' }),
    o({ inv_number: 'CN-2026-0008', inv_type: 'china', supplier: 'Shenzhen Shixin Trading Co., Ltd', supplier_inv: 'ZD20261023LZ', inv_date: '2026-11-15' }),
    o({ inv_number: 'PO-1' }), o({ inv_number: 'PO-2026-0055', supplier: 'شركة الرائد', supplier_inv: '(بلا رقم ورقي)', inv_date: '2026-04-18' })]; });
  const w = ['فاتورة مدى · 2/12/2026 · ورقة 15327', 'فاتورة الرائد · 5/10/2026 · ورقة 4120', 'فاتورة عالم الإكسسوار · 6/12/2026 · رقم 63', 'فاتورة أوروبا · 30/5/2026 · رقم 3', 'فاتورة الصين Shixin · 15/11/2026 · رقم 8', 'PO-1', 'فاتورة الرائد · 18/4/2026 · رقم 55'];
  w.forEach((x, i) => ok(n[i] === x, x + (n[i] === x ? '' : ' ⇐ طلع: ' + n[i])));
  const c = await pg.evaluate(() => { const b = { items_snapshot: [{ id: 1, name: 'قطعة', qty: 2, unit_price: 5 }], total_amount: 10, currency: 'USD', status: 'arrived', transferred: true };
    ships.push({ ...b, id: 9101, inv_number: 'PO-2026-0062', inv_type: 'instant', supplier: 'شركة مدى', supplier_inv: 'ف/م 2/15327', inv_date: '2026-12-02', created_at: '2026-12-02T10:00:00Z' }, { ...b, id: 9102, status: 'transit', transferred: false, inv_number: 'EU-2026-0003', inv_type: 'germany', supplier: 'European store', inv_date: '2026-05-30', created_at: '2026-05-30T10:00:00Z' });
    render(); const h = [...document.querySelectorAll('h4')].map(x => x.textContent.trim()); return { h: h.includes('فاتورة مدى · 2/12/2026 · ورقة 15327') && h.includes('فاتورة أوروبا · 30/5/2026 · رقم 3'), num: h.some(x => /^(PO|EU)-2026/.test(x)), body: document.body.innerHTML.includes('PO-2026-0062') && ships.some(x => x.inv_number === 'EU-2026-0003') }; });
  ok(c && c.h && !c.num && c.body, 'البطاقة عنوانها الاسم، والرقم صغير تحته: ' + JSON.stringify(c));
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا طلوع برّا الشاشة');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  const er = errs.filter(x => !/Failed to load resource/.test(x)); ok(!er.length, 'بلا أخطاء ' + er.join().slice(0, 200));
  await browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
