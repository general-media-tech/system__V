// (INV-F39c) serials من snapshot فقط: نافذة تفاصيل المنتج + سطر الطباعة، وبلا أثر للقديم غير المرقّم.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; else pass++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'كاميرا أرقام للطباعة', barcode: 'PO-PRINT-A', price: 100, china: 0, serial_req: 'serial' },
    { name: 'منتج قديم بلا أرقام', barcode: 'PO-PRINT-B', price: 10, china: 0 }
  ]);
  const codes = Array.from({ length: 12 }, (_, i) => ({ code: 'PRINT-SN-' + String(i + 1).padStart(2, '0'), kind: 'serial' }));
  await H.call('/rest/v1/import_log', { id: 983, inv_number: 'IMP-PO-PRINT', inv_type: 'china', status: 'transit', items_snapshot: [
    { id: A.id, name: A.name, barcode: A.barcode, qty: 12, unit_price: 50, serials: codes },
    { id: B.id, name: B.name, barcode: B.barcode, qty: 1, unit_price: 5 }
  ] });
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6500 });
  try {
    await pg.evaluate(() => { window.GMTPrintWhenReady = (_w, _done) => { window.__printReadyCalled = true; }; window.print = () => {}; });
    await pg.evaluate(() => openInvFromList('983')); await sleep(500);
    let r = await pg.evaluate(() => {
      const line = document.querySelector('[data-inv-serials]');
      const rows = [...document.querySelectorAll('#inv-items-tbl tbody tr')];
      return { text: line && line.textContent, html: line && line.innerHTML, rows: rows.length,
        noSerialText: rows[1] && rows[1].querySelector('[data-inv-serials]') && getComputedStyle(rows[1].querySelector('[data-inv-serials]')).display };
    });
    ok(/PRINT-SN-01/.test(r.text || '') && /PRINT-SN-10/.test(r.text || '') && /PRINT-SN-12/.test(r.text || ''), 'صفّ الفاتورة يعرض كلّ الأرقام الـ١٢ (المستلم بيطابقها — seq 2175)');
    ok(r.rows === 2 && r.noSerialText === 'none', 'البند القديم بلا أرقام يبقى بلا نصّ مرئي أو تغيير');
    ok(!/<script|onerror|onload/i.test(r.html || ''), 'ترميز النص يمنع حقن HTML من الأرقام');

    await pg.evaluate(() => document.querySelector('[data-pi-open]').click()); await sleep(250);
    r = await pg.evaluate(() => {
      const el = document.querySelector('[data-pi-serials]');
      return { text: el && el.textContent, html: el && el.innerHTML };
    });
    ok(/PRINT-SN-01/.test(r.text || '') && /PRINT-SN-10/.test(r.text || '') && /PRINT-SN-12/.test(r.text || ''), 'نافذة تفاصيل بند الشراء تعرض كلّ الأرقام الـ١٢ (المستلم بيطابقها — seq 2175)');
    ok(!/<script|onerror|onload/i.test(r.html || ''), 'نافذة التفاصيل تهرّب الأرقام قبل الحقن');

    await pg.evaluate(() => { const m = document.querySelector('#gmt-poitem, [data-poitem-modal]'); if (m) { const c = m.querySelector('[data-close], [data-pi-close]'); if (c) c.click(); } });
    await pg.evaluate(() => doPrint()); await sleep(250);
    r = await pg.evaluate(() => {
      const frame = document.getElementById('inv-print-iframe');
      const doc = frame && (frame.contentDocument || frame.contentWindow.document);
      const line = doc && doc.querySelector('[data-inv-serials]');
      return { text: line && line.textContent, count: doc && doc.querySelectorAll('[data-inv-serials]').length };
    });
    ok(/PRINT-SN-01/.test(r.text || '') && /PRINT-SN-10/.test(r.text || '') && /PRINT-SN-12/.test(r.text || ''), 'الطباعة تحتوي على سطر الأرقام أسفل اسم المنتج');
    ok(r.count === 2, 'الطباعة تحافظ على صفّ المنتج القديم الخالي من الأرقام دون إضافة أرقام إليه');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'لا أخطاء JavaScript: ' + errs.slice(0, 2).join(' | '));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
