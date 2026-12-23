// (INV-F39b) أرقام السطر في المشتريات: العادية + الفورية + المسودة، حفظ snapshot وإعادة فتحه.
// لا نختبر الترحيل الحي؛ GET الخاص بالتكرار يحاكى محلياً، ونراقب منع أي كتابة إلى gmt_serials.
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const H = require('./h.js');
const fs = require('fs');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* كلّ فاتورة أرقامها إلها — نفس الرقم بفاتورتين مرفوض */
async function addThree(pg, k = 'A') {
  const serials = [5, 6, 7].map(n => `SN:PO${k}1234${n}`);
  for (const raw of serials) {
    await pg.evaluate(raw => {
      const input = document.querySelector('#gmt-serial-entry [data-se-in]');
      input.value = raw; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    }, raw);
    await sleep(180);
  }
  await pg.evaluate(() => document.querySelector('#gmt-serial-entry [data-se-ok]').click());
  await sleep(600);
}
async function testSavedRow(pg, id, type, barcode) {
  const K = id === 981 ? 'A' : 'B';
  const baselineWrites = await pg.evaluate(() => (window.__purchaseSnapshotWrites || []).length);
  await pg.evaluate(id => openInvFromList(String(id)), id);
  await sleep(400);
  let r = await pg.evaluate(() => ({
    buttons: [...document.querySelectorAll('[data-ser-open]')].map(x => x.textContent.trim()),
    warnings: [...document.querySelectorAll('[data-ser-warning]')].map(x => x.textContent.trim()),
    ordinaryRows: document.querySelectorAll('#inv-items-tbl tbody tr').length
  }));
  ok(r.buttons.length === 1 && /0\/3/.test(r.buttons[0]), `${type}: زرّ الإدخال يظهر للمنتج serial_req فقط (${r.buttons.join(' | ')})`);
  ok(r.warnings.length === 1 && /باقي 3 بلا رقم/.test(r.warnings[0]), `${type}: تحذير ناعم عند نقص الأرقام لا يمنع الحفظ`);
  await pg.evaluate(() => document.querySelector('[data-ser-open]').click());
  await sleep(250);
  await addThree(pg, K);
  const w1 = await pg.evaluate(() => (window.__purchaseSnapshotWrites || []).length);
  ok(w1 === baselineWrites + 1, `${type}: فاتورة محفوظة ⇒ الأرقام بتنحفظ فوراً بكتابة وحدة (بلا كبسة تانية)`);
  const snap = (await H.call(`/rest/v1/import_log?id=eq.${id}&select=items_snapshot`, undefined, 'GET'))[0].items_snapshot;
  const row = snap.find(x => x.barcode === barcode) || {};
  ok(Array.isArray(row.serials) && row.serials.length === 3 && row.serials.every(x => x.kind === 'serial'), `${type}: الأرقام الثلاثة محفوظة في items_snapshot للمنتج ${barcode}`);
  await pg.evaluate(id => openInvFromList(String(id)), id);
  await sleep(350);
  r = await pg.evaluate(() => ({
    button: document.querySelector('[data-ser-open]') && document.querySelector('[data-ser-open]').textContent,
    line: document.querySelector('[data-inv-serials]') && document.querySelector('[data-inv-serials]').textContent,
    serialLines: document.querySelectorAll('[data-inv-serials]').length
  }));
  ok(/3\/3/.test(r.button || '') && new RegExp('PO' + K + '12345').test(r.line || ''), `${type}: إعادة فتح الفاتورة تحتفظ بالأرقام وتعرض 3/3`);
  // مسح كلّ الأرقام ⇒ ما بترجع القديمة، والبند التاني ما بينزاد عليه حقل
  await pg.evaluate(() => document.querySelector('[data-ser-open]').click()); await sleep(250);
  await pg.evaluate(() => { let d; while ((d = document.querySelector('#gmt-serial-entry [data-se-del]'))) d.click(); document.querySelector('#gmt-serial-entry [data-se-ok]').click(); }); await sleep(600);
  const s2 = (await H.call(`/rest/v1/import_log?id=eq.${id}&select=items_snapshot`, undefined, 'GET'))[0].items_snapshot;
  const btn = await pg.evaluate(() => { const b = document.querySelector('[data-ser-open]'); return b && b.textContent; });
  ok(!(s2.find(x => x.barcode === barcode).serials || []).length && /0\/3/.test(btn || ''), `${type}: مسح كلّ الأرقام بيثبت (${btn})`);
  ok(s2.length === 2 && !('serials' in s2.find(x => x.barcode !== barcode)), `${type}: البند بلا أرقام بيضلّ متل ما هو`);
  // وضع التعديل ⇒ بالسطر بس، وبتنحفظ مع «حفظ التعديلات»
  await pg.evaluate(() => { if (!invEditMode) toggleInvEdit(); document.querySelector('[data-ser-open]').click(); }); await sleep(250);
  const w2 = await pg.evaluate(() => window.__purchaseSnapshotWrites.length); await addThree(pg, K);
  ok(await pg.evaluate(() => window.__purchaseSnapshotWrites.length) === w2, `${type}: وضع التعديل ⇒ ولا كتابة قبل «حفظ التعديلات»`);
  await pg.evaluate(() => document.getElementById('inv-save-btn').click()); await sleep(900);
  const s3 = (await H.call(`/rest/v1/import_log?id=eq.${id}&select=items_snapshot`, undefined, 'GET'))[0].items_snapshot;
  ok((s3.find(x => x.barcode === barcode).serials || []).length === 3, `${type}: «حفظ التعديلات» بيحفظ الأرقام`);
}
(async () => {
  // مسار الشحن/الاستلام مستقل عن حفظ الفاتورة العادية: نتحقق ساكناً من أن snapshot الشحنة ينسخ serials أيضاً.
  const purchaseSource = fs.readFileSync('purchase.html', 'utf8');
  const shipmentStart = purchaseSource.indexOf('async function saveShipment()');
  const shipmentSource = shipmentStart >= 0 ? purchaseSource.slice(shipmentStart, shipmentStart + 14000) : '';
  ok(shipmentStart >= 0 && /items_snapshot\s*:\s*cart\.map\s*\(\s*c\s*=>\s*\(\{[\s\S]*?\.\.\._serialsField\(c\)/.test(shipmentSource), 'مسار شحنة الشراء/الاستلام يمرّر serials ضمن items_snapshot قبل الحفظ');
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'منتج أرقامه مطلوبة', barcode: 'PO-SER-A', price: 100, china: 0, serial_req: 'serial', haleb: 5 },
    { name: 'منتج بلا أرقام', barcode: 'PO-SER-B', price: 10, china: 0, haleb: 4 }
  ]);
  await H.call('/rest/v1/import_log', [
    { id: 981, inv_number: 'IMP-PO-SERIAL', inv_type: 'china', status: 'transit', items_snapshot: [
      { id: A.id, name: A.name, barcode: A.barcode, qty: 3, unit_price: 50 },
      { id: B.id, name: B.name, barcode: B.barcode, qty: 1, unit_price: 5 }
    ] },
    { id: 982, inv_number: 'INS-PO-SERIAL', inv_type: 'instant', status: 'arrived', items_snapshot: [
      { id: A.id, name: A.name, barcode: A.barcode, qty: 3, unit_price: 50 },
      { id: B.id, name: B.name, barcode: B.barcode, qty: 1, unit_price: 5 }
    ] }
  ]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 6500 });
  try {
    await pg.evaluate(() => {
      window.__gmtSerialWrites = [];
      window.__purchaseSnapshotWrites = [];
      const nativeFetch = window.fetch;
      window.fetch = function (url, opts) {
        const u = String(url), method = String((opts && opts.method) || 'GET').toUpperCase();
        if (/\/rest\/v1\/import_log/.test(u) && ['POST','PATCH','PUT','DELETE'].includes(method)) window.__purchaseSnapshotWrites.push({method,url:u});
        if (/\/rest\/v1\/gmt_serials/.test(u)) {
          if (!['GET', 'HEAD'].includes(method)) window.__gmtSerialWrites.push({ method, url: u });
          if (method === 'GET') return Promise.resolve(new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }));
        }
        return nativeFetch.apply(this, arguments);
      };
    });

    await testSavedRow(pg, 981, 'الفاتورة العادية', A.barcode);
    ok(await pg.evaluate(() => window.__gmtSerialWrites.length) === 0, 'فاتورة لسّا بالطريق ⇒ ولا كتابة على سجلّ الأجهزة وقت الإدخال والحفظ');
    await testSavedRow(pg, 982, 'الفاتورة الفورية', A.barcode);

    const wd = await pg.evaluate(() => window.__purchaseSnapshotWrites.length);
    // مسار المسودة: السطر المعروض يحتفظ بمرجع للسلة؛ لا PATCH إضافياً عند إدخال الأرقام.
    const draft = await pg.evaluate(pid => {
      const p = prods.find(x => String(x.id) === String(pid));
      cart = [{ product: p, qty: 3, unitPrice: 12, minPrice: 0, wholePrice: 0, salePrice: 0, notes: '', serials: [] }];
      openInvModal();
      return { line: document.querySelector('[data-inv-serials]')?.textContent || '', button: document.querySelector('[data-ser-open]')?.textContent || '' };
    }, A.id);
    ok(/0\/3/.test(draft.button), 'المسودة: يظهر عدّاد السيريالات قبل الإدخال');
    await pg.evaluate(() => document.querySelector('[data-ser-open]').click());
    await sleep(250);
    await addThree(pg, 'C');
    const draftAfter = await pg.evaluate(() => ({
      cartCount: cart[0].serials?.length || 0,
      snapshotCount: getInvData(null).items[0].serials.length,
      writes: (window.__purchaseSnapshotWrites || []).length
    }));
    ok(draftAfter.cartCount === 3 && draftAfter.snapshotCount === 3, 'المسودة: الأرقام تنتقل للسلة ثم items_snapshot عبر مسار الحفظ المعتاد');
    ok(draftAfter.writes === wd, 'المسودة: ما في كتابة مستقلّة');

    const writes = await pg.evaluate(() => window.__gmtSerialWrites || []);
    ok(writes.some(w => w.method === 'POST') && writes.every(w => w.method !== 'DELETE'), 'فاتورة واصلة ⇒ الأرقام بتنسجّل بالمخزون، والمنشال بيتلغى بلا حذف (' + writes.map(w => w.method).join(' ') + ')');
    const errors = errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e));
    ok(errors.length === 0, 'لا أخطاء JavaScript: ' + errors.slice(0, 3).join(' | '));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
