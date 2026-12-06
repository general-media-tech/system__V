// (INV-D06 ⑧ «ثقة الرقم» + ② «العدّ الدوّار» · الخطّ٤ §٦ · seq A1389)
//  ① ثقة الرقم: آخر عدّ (فاتورة تسوية من الجرد · جرد مرسَل) − تعديل يدوي بعده − مصدر الكلفة ⇐ ٠–١٠٠ + الأسباب
//  ② قائمة الأسبوع: الأعلى قيمة اللي ما انعدّ آخر ٢٨ يوم · المعدود مؤخّراً مو فيها · عدّ أعمى (رقم النظام مخفي)
//  ③ العدّ محفوظ عالجهاز (سكّر وارجع) · «📤 أرسل» ⇐ stock_counts {source:cycle, submitted, sys_at} والمخزون ما تغيّر + سطر سجلّ
//  ④ «🧾 مطابقة الجرد» بتفتحه بلا «تصفير الفرع» وبلا «إرجاع للفرع» · ⑤ تبويب «الأضعف ثقة» · بطاقة المنتج · Excel · ٣٩٠px · Esc
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'CY غالي ما انعدّ', barcode: 'CY001', price: 150, cost_price: 100, haleb: 5 },
    { name: 'CY معدود مؤخّراً', barcode: 'CY002', price: 15, cost_price: 10, haleb: 2 },
    { name: 'CY بلا كلفة', barcode: 'CY003', price: 400, cost_price: 0, haleb: 1 },
    { name: 'CY تسوية قديمة', barcode: 'CY004', price: 70, cost_price: 50, haleb: 3 },
    { name: 'CY درعا', barcode: 'CY005', price: 30, cost_price: 20, daraa: 4 }]);
  let D = await H.call('/__dump', undefined, 'GET'); const P = D.products || [], id = b => (P.find(x => x.barcode === b) || {}).id;
  await H.call('/rest/v1/import_log', [{ inv_number: 'PUR-CY', inv_type: 'instant', status: 'arrived', created_at: ago(60), transfer_moved: {},
    items_snapshot: [{ id: id('CY002'), name: 'CY معدود مؤخّراً', qty: 2 }, { id: id('CY004'), name: 'CY تسوية قديمة', qty: 3 }] }]);
  await H.call('/rest/v1/stock_counts', [{ branch_key: 'haleb', branch_name: 'حلب', counted_by: 'زيد', created_at: ago(5), total_counted: 1,
    details: { status: 'applied', source: 'pos', items: [{ id: id('CY002'), actual: 2, sys_at: 2 }] } }]);
  await H.call('/rest/v1/branch_stock_transfers', [{ id: 99001, transfer_number: 'TR-CY', title: 'فاتورة إعادة إنشاء — حلب · تسوية من الجرد', from_branch: 'rebuild', to_branch: 'haleb', status: 'received', created_at: ago(40), received_at: ago(40) }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: 99001, product_id: id('CY004'), product_name: 'CY تسوية قديمة', qty: 1 }]);
  await H.call('/rest/v1/stock_moves', [
    { item_id: id('CY001'), branch_key: 'haleb', ref_type: 'products_update', reason: 'adjust_up', delta: 2, created_at: ago(70) },
    { item_id: id('CY004'), branch_key: 'haleb', ref_type: 'products_update', reason: 'adjust_up', delta: 1, created_at: ago(20) },
    { item_id: id('CY004'), branch_key: 'haleb', ref_type: 'products_update', reason: 'adjust_down', delta: -1, created_at: ago(10) },
    { item_id: id('CY001'), branch_key: 'haleb', ref_type: 'transfer_in', reason: 'transfer_in', delta: 1, created_at: ago(3) }]);

  const o = await H.open('inventory.html', { w: 390, h: 860, mobile: true, wait: 6000, init: H.ADMIN_INIT });
  const pg = o.pg;
  await pg.waitForFunction(() => window.GMTTrust && window.allProducts && allProducts.some(p => p.barcode === 'CY005'), null, { timeout: 10000 }).catch(() => {});
  await pg.evaluate(() => { try { switchAppMode('products'); } catch (_) {} }); await sleep(1500);
  const btn = await pg.evaluate(() => { const b = document.getElementById('cycle-btn'), m = document.getElementById('cycle-more'); return { disp: b && b.style.display, n: (document.getElementById('cycle-n') || {}).textContent, more: !!m && m.style.display !== 'none' }; });
  ok(btn.disp !== 'none' && /\(\s*\d+\s*\)/.test(btn.n || '') && btn.more, '⑤ زرّ «🔄 العدّ الدوّار (N)» للأدمن بوضع المنتجات + بـ«المزيد»: ' + JSON.stringify(btn));

  /* ① ثقة الرقم */
  const T = await pg.evaluate(async () => { await GMTTrust.load({ force: true }); const br = columns.filter(c => c.includeInTotal && c.isBranch && !c.isTransit).map(c => ({ key: c.key, name: c.displayName }));
    const g = b => GMTTrust.of(allProducts.find(p => p.barcode === b), br); return ['CY001', 'CY002', 'CY003', 'CY004'].map(b => { const t = g(b); return { b, s: t.score, l: t.level, c: t.cost, r: t.reasons.join(' · ') }; }); });
  const t = b => T.find(x => x.b === b) || {};
  ok(t('CY002').s === 100 && t('CY002').l === 'hi' && t('CY002').c === 'invoice', '① معدود من ٥ أيام + كلفة من فاتورة ⇐ 🟢 100: ' + JSON.stringify(t('CY002')));
  ok(t('CY001').s === 45 && t('CY001').l === 'lo' && /ما انعدّ ولا مرّة/.test(t('CY001').r) && /1 تعديل يدوي/.test(t('CY001').r) && /يدوي \(ما في فاتورة/.test(t('CY001').r), '① ما انعدّ (−35) + تعديل يدوي (−10) + كلفة يدوي (−10) ⇐ 🔴 45: ' + JSON.stringify(t('CY001')));
  ok(t('CY003').s === 40 && /بلا كلفة/.test(t('CY003').r), '① بلا كلفة (−25) + ما انعدّ ⇐ 🔴 40: ' + JSON.stringify(t('CY003')));
  ok(t('CY004').s === 70 && t('CY004').l === 'mid' && /2 تعديل يدوي/.test(t('CY004').r), '① تسوية من ٤٠ يوم (−10) + تعديلين يدويين بعدها (−20) ⇐ 🟡 70: ' + JSON.stringify(t('CY004')));

  /* ② قائمة الأسبوع */
  await pg.evaluate(() => { try { localStorage.removeItem('gmt_cycle_haleb'); localStorage.setItem('gmt_cycle_branch', 'haleb'); } catch (_) {} openCycleCount(); }); await sleep(1500);
  const rowsOf = () => pg.evaluate(() => [...document.querySelectorAll('#gmt-trust [data-row]')].map(r => ({ id: r.getAttribute('data-row'), t: r.innerText, v: (r.querySelector('[data-cnt]') || {}).value })));
  let L = await rowsOf(); const pos = b => L.findIndex(r => r.id === id(b));
  const modal = await pg.evaluate(() => !!document.querySelector('#gmt-trust[data-gmt-modal]'));
  ok(modal && pos('CY001') >= 0 && pos('CY004') >= 0 && pos('CY003') >= 0 && pos('CY002') < 0 && pos('CY005') < 0, '② حلب: الغالي والقديم وبلا كلفة بالقائمة · المعدود من ٥ أيام ودرعا لأ: ' + L.map(r => r.t.split('\n')[0]).join(' | '));
  ok(pos('CY001') < pos('CY004') && pos('CY004') < pos('CY003'), '② الترتيب حسب القيمة×الحركة×التعديل اليدوي (900 ⇐ 420 ⇐ 400)');
  const blind = L.find(r => r.id === id('CY001')) || {};
  ok(blind.v === '' && !/\b5\b|بالنظام|المسجّل/.test(blind.t), '② عدّ أعمى: الخانة فاضية ورقم النظام (5) مو ظاهر: ' + JSON.stringify(blind.t));

  /* ③ العدّ محفوظ عالجهاز */
  const fill = (b, v) => pg.evaluate(([i, v]) => { const e = document.querySelector('#gmt-trust [data-cnt="' + i + '"]'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id(b), v]);
  await fill('CY001', '4'); await fill('CY003', '1'); await fill('CY004', '٣'); await sleep(200);
  await pg.keyboard.press('Escape'); await sleep(300);
  const gone = await pg.evaluate(() => !document.getElementById('gmt-trust'));
  await pg.evaluate(() => openCycleCount()); await sleep(800);
  L = await rowsOf();
  ok(gone && (L.find(r => r.id === id('CY001')) || {}).v === '4' && (L.find(r => r.id === id('CY004')) || {}).v === '٣', '③ Esc سكّر والعدّ رجع متل ما هو (محفوظ عالجهاز): ' + L.map(r => r.v).join(','));
  await fill('CY003', '1x'); await sleep(100);
  await pg.evaluate(() => document.querySelector('#gmt-trust [data-send]').click()); await sleep(800);
  D = await H.call('/__dump', undefined, 'GET');
  ok(!(D.stock_counts || []).some(r => r.details && r.details.source === 'cycle'), '③ رقم غلط «1x» ⇐ ما انبعت شي (P17)');
  await fill('CY003', '1'); await sleep(100);
  await pg.evaluate(() => document.querySelector('#gmt-trust [data-send]').click()); await sleep(2000);
  D = await H.call('/__dump', undefined, 'GET');
  const sc = (D.stock_counts || []).find(r => r.details && r.details.source === 'cycle') || {}; const it = b => ((sc.details || {}).items || []).find(x => x.id === id(b)) || {};
  ok(sc.branch_key === 'haleb' && sc.details.status === 'submitted' && it('CY001').sys_at === 5 && it('CY001').actual === 4 && it('CY001').diff === -1 && it('CY003').diff === 0 && it('CY004').actual === 3 && sc.shortages_count === 1,
    '③ انبعت للمراجعة: source=cycle · submitted · sys_at من الخادم · الفرق: ' + JSON.stringify((sc.details || {}).items));
  const prodNow = (D.products || []).find(x => x.id === id('CY001')) || {};
  ok(prodNow.haleb === 5, '③ المخزون ما تغيّر (حلب لسّا 5): ' + prodNow.haleb);
  const au = (D.gmt_audit || []).find(a => a.action === 'cycle_count_submit');
  ok(!!au, '③ سطر بالسجلّ cycle_count_submit: ' + (au && au.reason));
  L = await rowsOf();
  const dr = await pg.evaluate(() => localStorage.getItem('gmt_cycle_haleb'));
  ok(!L.some(r => r.id === id('CY001')) && !dr, '③ المعدود طلع من قائمة الأسبوع + المسودة انمسحت');

  /* ⑤ الأضعف ثقة + Excel */
  await pg.evaluate(() => document.querySelector('#gmt-trust [data-tab="trust"]').click()); await sleep(500);
  const tr = await pg.evaluate(() => [...document.querySelectorAll('#gmt-trust [data-row]')].map(r => ({ id: r.getAttribute('data-row'), lv: (r.querySelector('[data-trust-badge]') || {}).getAttribute && r.querySelector('[data-trust-badge]').getAttribute('data-trust-badge') })));
  const tp = i => tr.findIndex(r => r.id === i);
  ok(tp(id('CY005')) >= 0 && tp(id('CY002')) < 0 && tr.every(r => r.lv !== 'hi'), '⑤ «الأضعف ثقة»: الموثوق (CY002) مخفي · درعا ظاهر: ' + tr.length);
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.evaluate(() => document.querySelector('#gmt-trust [data-csv]').click())]);
  let csv = ''; if (dl) { const fp = await dl.path().catch(() => null); if (fp) csv = require('fs').readFileSync(fp, 'utf8'); }
  ok(/الثقة/.test(csv) && /CY005/.test(csv), '⑤ ⬇️ Excel فيه الأعمدة والمنتجات: ' + csv.split('\n').length + ' سطر');
  const ov = await pg.evaluate(() => { const b = document.querySelector('#gmt-trust .tb-box'); return b.scrollWidth - b.clientWidth; });
  ok(ov <= 1, '⑤ ٣٩٠px بلا تمرير أفقي: ' + ov);
  await pg.evaluate(() => document.querySelector('#gmt-trust [data-x]').click()); await sleep(300);

  /* ⑤ بطاقة المنتج */
  await pg.evaluate(i => openDetailModal(i), id('CY001')); await sleep(1500);
  const det = await pg.evaluate(() => { const e = document.querySelector('[data-trust-line]'); return e ? e.innerText : ''; });
  ok(/ثقة الرقم/.test(det) && /\d+/.test(det) && !/…$/.test(det.trim()), '⑤ بطاقة المنتج فيها «🎯 ثقة الرقم»: ' + det.replace(/\n/g, ' '));
  await pg.evaluate(() => { try { closeModal('detail-modal'); } catch (_) {} });

  /* ④ مطابقة الجرد */
  await pg.evaluate(() => openReconcile()); await sleep(2500);
  const rc = await pg.evaluate(() => { const r = document.getElementById('gmt-rc'); if (!r) return null; const z = r.querySelector('[data-zero]'), ret = r.querySelector('[data-return]');
    return { zero: z && z.checked, ret: ret && ret.hidden, msg: r.innerText.includes('العدّ الدوّار') }; });
  ok(rc && rc.zero === false && rc.ret === true && rc.msg, '④ مطابقة الجرد فتحت العدّ الدوّار بلا «تصفير الفرع» وبلا «إرجاع للفرع»: ' + JSON.stringify(rc));

  const e2 = o.errs.filter(e => !/favicon|404|Failed to load resource|ERR_|503|400/.test(e));
  ok(e2.length === 0, 'بلا أخطاء JS: ' + e2.slice(0, 3).join(' | '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} · PASS ${pass}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
