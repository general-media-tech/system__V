// (PUR-D07) «📦 فاتورة عجز»: المطلوب ⇄ الواصل (transfer_moved) + القطع الناقصة ⇐ جدول + قيمة + رسالة رسمية · قراءة فقط · ٣٩٠px
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', [{ name: 'عدسة عجز', barcode: 'SH-1', price: 100 }, { name: 'فلاش عجز', barcode: 'SH-2', price: 60 }, { name: 'ستاند كامل', barcode: 'SH-3', price: 20 }]);
  const [INV, FULL] = await H.call('/rest/v1/import_log', [
    { inv_number: 'EU-2026-0901', supplier_inv: 'S-77', inv_type: 'germany', supplier: 'مورّد ألماني', inv_date: '2026-12-01', status: 'transit', transferred: false, total_amount: 0,
      transfer_moved: { [A.id]: 3, [B.id]: 2, [C.id]: 4 },
      items_snapshot: [{ id: A.id, name: A.name, qty: 5, unit_price: 40 }, { id: B.id, name: B.name, qty: 2, unit_price: 30, missing: [{ k: 'شاحن', n: 1 }] }, { id: C.id, name: C.name, qty: 4, unit_price: 10 }] },
    { inv_number: 'EU-2026-0902', inv_type: 'germany', supplier: 'مورّد كامل', status: 'arrived', transferred: true, items_snapshot: [{ id: C.id, name: C.name, qty: 2, unit_price: 10 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const writes = []; pg.on('request', r => { if (/rest\/v1\//.test(r.url()) && !['GET', 'HEAD'].includes(r.method()) && !/__probe__/.test(r.postData() || '')) writes.push(r.method() + ' ' + r.url()); });   /* gmt-selfcheck بيجرّب الدالّة بكمّية 0 على منتج وهمي */
  ok(await pg.$('#btn-po-short') !== null, 'زرّ «فاتورة عجز» بشريط الفاتورة');
  await pg.evaluate(async id => { try { await loadShips(); } catch (_) {} openInvFromList(id); await new Promise(r => setTimeout(r, 600)); openShortageReport(); }, INV.id);
  await pg.waitForSelector('[data-short-tbl]', { timeout: 4000 }).catch(() => {});
  const t = await pg.evaluate(() => ({ tbl: (document.querySelector('[data-short-tbl]') || {}).innerText || '', sum: (document.querySelector('[data-short-sum]') || {}).innerText || '', txt: (document.querySelector('[data-short-txt]') || {}).value || '', modal: !!document.querySelector('[data-gmt-modal] [data-short-tbl]') }));
  ok(t.modal, 'النافذة data-gmt-modal');
  ok(/عدسة عجز/.test(t.tbl) && /فلاش عجز/.test(t.tbl) && !/ستاند كامل/.test(t.tbl), 'بس البنود الناقصة (العدسة كمّية · الفلاش قطعة) — الكامل ما بيطلع');
  ok(/الناقص: 2 قطعة/.test(t.sum) && /80\.00\$/.test(t.sum), 'المجموع: قطعتين · قيمة العجز 80$ (2×40)' + ' — ' + t.sum);
  ok(/شاحن/.test(t.tbl), 'القطعة الناقصة المسجّلة (شاحن) بتطلع');
  ok(/السادة مورّد ألماني المحترمون/.test(t.txt) && /S-77/.test(t.txt) && /إشعار دائن/.test(t.txt) && !/شو|هلّق|مو /.test(t.txt), 'رسالة المورّد فصحى رسمية برقم فاتورته');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '٣٩٠px بلا تمرير أفقي');
  await pg.evaluate(() => { try { GMTModal.closeAll(); } catch (_) {} });
  await pg.evaluate(async id => { openInvFromList(id); await new Promise(r => setTimeout(r, 600)); openShortageReport(); }, FULL.id);
  await pg.waitForSelector('[data-short-ok]', { timeout: 3000 }).catch(() => {});
  ok(await pg.$('[data-short-ok]') !== null, 'فاتورة وصلت كاملة ⇐ «ما في عجز»');
  ok(!writes.some(w => /import_log|products|stock/.test(w)), 'ولا كتابة بالقاعدة' + (writes.length ? ' — ' + writes[0] : ''));
  const real = errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
