// (seq 3028 «لما راح البوت القديم راحت الإيصالات») صورة الإيصال ما بتنمسح من الأوردر إلا بعد حفظ نسخة دائمة خاصّة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
(async () => {
  await H.seed();
  const mk = (n) => H.call('/rest/v1/gmt_orders', [{ name: n, phone: '0933000700', product: 'كاميرا', qty: 1, price: 0, status: 'shipped', branch: 'حلب', address: 'حلب', shipping_company: 'القدموس', receipt_img: IMG, receipt_at: new Date().toISOString(), receipt_meta: { v: 1, prev: [] } }]).then(a => a[0]);
  const good = await mk('إيصال بينحفظ'), bad = await mk('إيصال فشل حفظه');
  const get = async id => (await H.call('/rest/v1/gmt_orders?id=eq.' + id + '&select=status,receipt_img,receipt_meta', undefined, 'GET'))[0];
  const { browser, pg, errs } = await H.open('orders.html', { w: 1366, h: 900, wait: 4500, init: H.ADMIN_INIT });
  const up = []; let fail = false;
  const confirmDelivered = async id => { await pg.evaluate(async id => { await requestConfirm(id, 'delivered'); }, id); await pg.click('#confirmModal #confirmBtn').catch(async () => { await pg.evaluate(() => [...document.querySelectorAll('#confirmModal button')].find(b => !/إلغاء|✕/.test(b.textContent)).click()); }); await pg.waitForTimeout(3000); };
  await pg.route('**/storage/v1/object/po-docs/**', r => { up.push(r.request().url().split('/po-docs/')[1]); r.fulfill({ status: fail ? 500 : 200, contentType: 'application/json', body: '{}' }); });
  await confirmDelivered(good.id);
  let row = await get(good.id);
  ok(row.status === 'completed' && !row.receipt_img, 'اكتمل الأوردر وانمسحت الصورة المؤقّتة');
  const path = row.receipt_meta && row.receipt_meta.archive && row.receipt_meta.archive[0] && row.receipt_meta.archive[0].p;
  ok(up.length === 1 && up[0] === path && new RegExp('^po/rcpt-' + good.id + '/[0-9a-f]{16}\\.jpg$').test(path || ''), 'انحفظت النسخة قبل المسح ومسارها مسجّل: ' + path);
  await pg.evaluate(() => { window.GMTPoDocs.urlOf = async p => 'about:blank#' + p; });
  await pg.evaluate(id => viewReceipt(id), good.id); await pg.waitForTimeout(500);
  ok(await pg.evaluate(p => { const i = document.querySelector('#receiptViewer img'); return !!i && i.getAttribute('src') === 'about:blank#' + p; }, path), '«عرض إيصال الشحن» بيفتح النسخة الدائمة');
  await pg.evaluate(() => { const v = document.getElementById('receiptViewer'); if (v) v.remove(); });
  fail = true;
  await confirmDelivered(bad.id);
  row = await get(bad.id);
  ok(row.status === 'completed' && row.receipt_img === IMG, 'تعذّر الحفظ ⇒ اكتمل الأوردر والصورة بقيت');
  const er = errs.filter(x => !/Failed to load resource/.test(x)); ok(!er.length, 'بلا أخطاء صفحة ' + er.join(' | ').slice(0, 200));
  await browser.close(); console.log(`t_rcpt_archive: ${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})();
