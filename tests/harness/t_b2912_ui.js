// seq 2912–2915: شاشة التحديث عريضة وصادقة · صورة الموظف · نافذة الفاتورة العريضة بالهامش الحقيقي
const H = require('./h.js'); let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'فلاش تجربة', barcode: 'B2911', price: 90, cost_price: 50, purchase_price: 50 }]);
  const mk = async (n, pid) => { const [i] = await H.call('/rest/v1/invoices', [{ inv_number: n, branch_key: 'haleb', branch_name: 'حلب', total: 90, items_count: 1, customer_name: 'زبون تجربة طويل الاسم', customer_phone: '0933900047', created_at: new Date().toISOString(), paid_amount: 90, remaining_amount: 0, order_id: null }]);
    await H.call('/rest/v1/invoice_items', [{ invoice_id: i.id, product_id: pid, product_name: 'فلاش تجربة', qty: 1, unit_price: 90, actual_price: 90, total: 90 }]); return i; };
  const A = await mk('B2911-1', P[0].id);
  let o = await H.open('admin_pos.html?tab=invoices', { init: H.ADMIN_INIT, w: 1366, h: 768, wait: 6000 }); let pg = o.pg;
  await pg.evaluate(id => openInvoiceDetail(String(id)), A.id); await pg.waitForSelector('[data-adm-inv-profit]', { timeout: 9000 }); await pg.waitForTimeout(900);
  const g = await pg.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const S = r('#modal .modal-sheet'), M = r('[data-adm-inv-main]'), C = r('#modal-body .comm-form'); return { w: S.width, top: S.top, bot: innerHeight - S.bottom, two: Math.abs(M.top - C.top) < 400 && (C.right <= M.left + 2 || C.left >= M.right - 2), txt: document.querySelector('[data-adm-inv-head]').innerText, over: document.querySelector('#modal .modal-sheet').scrollWidth - document.querySelector('#modal .modal-sheet').clientWidth }; });
  ok(g.w > 1000 && g.top > 5 && g.bot >= 2, 'لابتوب: نافذة الفاتورة عريضة وبالنصّ (' + Math.round(g.w) + ')'); ok(g.two, 'عمودين: البنود والعمولة'); ok(g.over <= 1, 'بلا سحب بالعرض');
  ok(/زبون تجربة/.test(g.txt) && /حلب/.test(g.txt) && /هامش/.test(g.txt), 'الزبون ونقطة البيع والهامش فوق'); console.log('   ' + g.txt.replace(/\n/g, ' '));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/inv.png' });
  await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(300); ok(await pg.evaluate(() => document.querySelector('#modal .modal-sheet').getBoundingClientRect().width <= 390 && document.querySelector('#modal .modal-sheet').scrollWidth <= 391), 'موبايل: بعرض الشاشة');
  await pg.setViewportSize({ width: 1366, height: 768 }); await pg.evaluate(() => { closeModal(); __gmtUpdShow(); }); await pg.waitForSelector('#gmt-upd-ov'); await pg.waitForTimeout(300);
  await pg.evaluate(() => __gmtUpdStuck('t')); await pg.waitForTimeout(1500);
  const u = await pg.evaluate(() => ({ w: document.querySelector('.gu-foot').getBoundingClientRect().width, p: document.getElementById('gmt-upd-pill').textContent, n: document.getElementById('gmt-upd-net').textContent }));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/upd.png' });
  ok(u.w > 1200, 'شاشة التحديث على عرض اللابتوب'); ok(!/لا يوجد/.test(u.p) && /متصل/.test(u.n) && !/غير/.test(u.n), 'متّصل ⇒ ما بتقول «لا يوجد اتصال» (' + u.p + ')');
  await o.browser.close();
  const fs = require('fs'); ok(!['admin_pos.html', 'gmt-staff.js', 'home.html', 'gmt-pwa.js'].some(x => fs.readFileSync(H.ROOT ? H.ROOT + '/' + x : __dirname + '/../../' + x, 'utf8').includes('\ufffd')), 'بلا رموز مكسورة (صورة الموظف)');
  console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('Error', e.message); process.exit(2); });
