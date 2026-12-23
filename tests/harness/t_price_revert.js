// (٢٣ ك١) رجوع التخفيض المؤقّت بالجرد: السعر ما رجع (خطأ شبكة/قاعدة) ⇒ الصفّ ما بينختم وبينعاد بعدين ·
// والقرار من سعر القاعدة لا من القائمة (ممكن لسّا ما تحمّلت) · سعر تغيّر بإيد ⇒ ما بينلمس.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'تخفيض خلص', price: 80, wholesale_price: 70 }, { name: 'تغيّر بإيد', price: 95, wholesale_price: 70 }]);
  const past = new Date(Date.now() - 864e5).toISOString();
  await H.call('/rest/v1/gmt_price_changes', [{ id: 901, product_id: A.id, product_name: A.name, old_price: 100, new_price: 80, ends_at: past, reverted_at: null }, { id: 902, product_id: B.id, product_name: B.name, old_price: 100, new_price: 80, ends_at: past, reverted_at: null }]);
  const dump = async () => H.call('/__dump', undefined, 'GET');
  const price = async id => Number((await dump()).products.find(p => String(p.id) === String(id)).price);
  const row = async id => (await dump()).gmt_price_changes.find(r => r.id === id);
  const { browser, pg, errs } = await H.open('home.html', { w: 390, h: 844, wait: 500, init: H.ADMIN_INIT });
  await pg.goto(pg.url().replace(/[^/]*$/, 'inventory.html'));
  let down = true;
  await pg.route(/\/rest\/v1\/products\?id=eq\./, r => down && r.request().method() === 'PATCH' ? r.fulfill({ status: 503, body: '{}' }) : r.fallback());
  await pg.waitForFunction(() => typeof gmtRevertExpiredPrices === 'function', null, { timeout: 20000 });
  await pg.waitForTimeout(8000);
  ok(await price(A.id) === 80 && !(await row(901)).reverted_at, 'السعر ما رجع ⇒ التخفيض بيضل «ما خلص» لينعاد');
  ok(await price(B.id) === 95 && !!(await row(902)).reverted_at, 'سعر تغيّر بإيد ⇒ ما انلمس وانختم');
  down = false;
  await pg.evaluate(async () => { const s = allProducts; allProducts = []; await gmtRevertExpiredPrices(); allProducts = s; });
  ok(await price(A.id) === 100 && !!(await row(901)).reverted_at, 'المرّة الجاية (ولو القائمة لسّا فاضية) ⇒ رجع ١٠٠ وانختم');
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
