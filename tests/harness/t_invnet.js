// SH-F52 (المالك seq 2671 «… وتوسع بهالشغل وابني شبكة»): gmt-invnet.js — من المنتج لكلّ فاتورة هو فيها، ومن الزبون لفواتيره
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '../..');
const N = require(path.join(ROOT, 'gmt-invnet.js'));
(async () => {
  // ── صافٍ ──
  const R = N.rows({
    sales: [{ invoice_id: 'i1', qty: 1, actual_price: 420, invoices: { id: 'i1', inv_number: 'ALP-0101', created_at: '2026-12-20T10:00Z', customer_name: 'أحمد سالم', branch_name: 'حلب' } },
            { invoice_id: 'i2', qty: 1, actual_price: 420, invoices: { id: 'i2', inv_number: 'ALP-0102', created_at: '2026-12-22T10:00Z', customer_name: 'أحمد سالم', branch_name: 'حلب', is_refund: true } },
            { invoice_id: 'i9', qty: 1 }],
    purchases: [{ id: 114, inv_number: 'PO-2026-0114', created_at: '2026-12-10T08:00Z', status: 'transit', items_snapshot: [{ id: 'P', qty: 3, unit_price: 300 }, { id: 'X', qty: 9 }, { id: 'P', qty: 1 }] }],
    transfers: [{ transfer_id: 't1', qty: 2, branch_stock_transfers: { id: 't1', transfer_number: 'TR-55', created_at: '2026-12-15T09:00Z', from_branch_name: 'حمص', to_branch_name: 'حلب' } }]
  }, 'P');
  ok(R.length === 5 && R.map(r => r.kind).join() === 'refund,sale,move,buy,sale', 'كلّ المصادر بسطر واحد، الأحدث أوّل: ' + R.map(r => r.kind).join());
  const buy = R.find(r => r.kind === 'buy');
  ok(buy.qty === 4 && buy.price === null && buy.href === 'purchase.html?open=114', 'الشراء: مجموع سطور المنتج نفسه (4) · بلا كلفة شراء · رابط صفحة المشتريات');
  ok(R[0].href === 'pos.html?view=i2&inv=ALP-0102' && R[0].who === 'أحمد سالم', 'المبيع: رابط عرض الفاتورة بنقطة البيع + اسم الزبون');
  ok(R.find(r => r.kind === 'move').where === 'حمص ⇐ حلب', 'النقل: من ⇐ إلى');
  ok(N._hit(R[1], 'alp ٠١٠١') && N._hit(R[1], 'احمد') && !N._hit(R[1], 'حمص'), 'البحث: رقم بأرقام عربية · اسم بلا همزة');

  // ── واجهة ──
  const browser = await chromium.launch(); const pg = await browser.newPage({ viewport: { width: 390, height: 800 } }); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setContent('<!doctype html><html dir="rtl"><head></head><body></body></html>');
  await pg.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'gmt-modal.js'), 'utf8') });
  await pg.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'gmt-invnet.js'), 'utf8') });
  await pg.evaluate(() => {
    window.__paths = [];
    window.__get = async p => { __paths.push(p);
      if (p.startsWith('invoice_items')) return [{ invoice_id: 'i1', qty: 2, actual_price: 420, invoices: { id: 'i1', inv_number: 'ALP-0101', created_at: '2026-12-20T10:00Z', customer_name: 'أحمد سالم', branch_name: 'حلب' } }];
      if (p.startsWith('import_log')) return [{ id: 114, inv_number: 'PO-2026-0114', created_at: '2026-12-10', items_snapshot: [{ id: 'P', qty: 3, unit_price: 300 }] }];
      if (p.startsWith('stock_transfer_items')) return [{ transfer_id: 't1', qty: 2, branch_stock_transfers: { id: 't1', transfer_number: 'TR-55', created_at: '2026-12-15', from_branch_name: 'حمص', to_branch_name: 'حلب' } }];
      if (p.startsWith('invoices')) return [{ id: 'i1', inv_number: 'ALP-0101', created_at: '2026-12-20', customer_name: 'أحمد سالم', branch_name: 'حلب', total: 840 }, { id: 'i7', inv_number: 'HMS-0007', created_at: '2026-11-02', customer_name: 'أحمد سالم', branch_name: 'حمص', total: 60 }];
      return []; };
    GMTInvNet.open({ id: 'P', name: 'Canon 700D' }, { get: __get, admin: true });
  });
  await pg.waitForSelector('[data-gin-row]');
  ok(await pg.evaluate(() => !!document.querySelector('[data-gmt-modal="invnet"][role=dialog]')), 'النافذة إلها data-gmt-modal (دستور الأداة)');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-gin-row]').length) === 3, 'مبيع + شراء + نقل');
  const p = await pg.evaluate(() => __paths.join('\n'));
  ok(/import_log\?select=id,inv_number,created_at,status,items_snapshot&items_snapshot=cs\./.test(p) && !/unit_price/.test(p.split('\n')[1]), 'الشراء بينجاب بلا أسعار الشراء (items_snapshot للكمّية بس · ما بتنعرض)');
  ok(await pg.evaluate(() => !/300/.test(document.querySelector('.gin-l').textContent)), 'كلفة الشراء ما بتطلع بالنافذة');
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-gin-view]')].map(a => a.getAttribute('href')).join()) === 'pos.html?view=i1&inv=ALP-0101,inventory.html?trf=t1,purchase.html?open=114', 'كلّ سطر بزرّ «عرض الفاتورة» لصفحته');
  await pg.evaluate(() => { GMTInvNet.close(); __paths = []; GMTInvNet.open({ id: 'P', name: 'Canon 700D' }, { get: __get }); }); await pg.waitForSelector('[data-gin-row]');
  ok(await pg.evaluate(() => !__paths.some(p => p.startsWith('import_log')) && document.querySelectorAll('[data-gin-row="buy"]').length === 0 && !/شراء/.test(document.querySelector('.gin-sub').textContent)), 'الموظّف (مو أدمن): فواتير الشراء ما بتنجاب ولا بتنعرض');
  await pg.evaluate(() => { GMTInvNet.close(); GMTInvNet.open({ id: 'P', name: 'Canon 700D' }, { get: __get, admin: true }); }); await pg.waitForFunction(() => document.querySelectorAll('[data-gin-row]').length === 3);
  await pg.click('[data-gin-t="move"]'); ok(await pg.evaluate(() => document.querySelectorAll('[data-gin-row]').length) === 1, 'تبويب «نقل» بيعرض النقل بس');
  await pg.click('[data-gin-t="move"]'); await pg.fill('[data-gin-q]', 'ALP 0101'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-gin-row]').length) === 1, 'البحث برقم الفاتورة');
  await pg.fill('[data-gin-q]', ''); await pg.waitForTimeout(200);
  await pg.click('[data-gin-who]'); await pg.waitForFunction(() => /فواتير أحمد سالم/.test(document.querySelector('.gin-ov .gmt-modal-title').textContent) && document.querySelectorAll('[data-gin-row]').length === 2);
  ok(await pg.evaluate(() => /customer_name=eq\.%D8%A3/.test(__paths[__paths.length - 1])), 'كبسة على الزبون ⇒ كلّ فواتيره بكلّ الفروع (شبكة)');
  ok(await pg.evaluate(() => !!document.querySelector('[data-gin-back]')), 'زرّ رجوع');
  await pg.click('[data-gin-back]'); await pg.waitForFunction(() => /Canon 700D/.test(document.querySelector('.gin-ov .gmt-modal-title').textContent));
  ok(true, 'الرجوع بيرجّع لفواتير المنتج');
  await pg.keyboard.press('Escape'); ok(await pg.evaluate(() => !document.querySelector('.gin-ov')), 'Esc بيسكّر');
  // فشل الشبكة
  await pg.evaluate(() => GMTInvNet.open({ id: 'P', name: 'x' }, { get: async () => { throw new Error('offline'); } }));
  await pg.waitForFunction(() => /ما قدرت جيب/.test(document.querySelector('.gin-l').textContent));
  ok(true, 'بلا نت ⇒ رسالة واضحة بدل نافذة فاضية');
  ok(!errs.length, 'بلا أخطاء JS ' + errs.join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
