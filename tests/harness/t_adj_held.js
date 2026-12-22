// (A1941 · seq 2327) 🧊 المودعات بالجرد: بينعدّ الرفّ بس، والمطابقة بتجمع المودع لحالها — لا عجز ولا تصفير · فشل القراءة ⇒ ولا شي بينطبّق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)); const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  for (const p of (await dump()).products) await H.call('/rest/v1/products?id=eq.' + p.id, { haleb: 0 }, 'PATCH');
  const P = await H.call('/rest/v1/products', [['مطابق', 5], ['ناقص', 4], ['مودع كلّه', 2], ['عادي ما انعدّ', 3], ['مودع وعدده صفر', 0]].map((x, i) => ({ name: x[0], barcode: 'HLD' + i, price: 10, cost_price: 1, haleb: x[1] })));
  const [A, B, C, D, E] = P, it = (p, n, sys) => Object.assign({ id: p.id, name: p.name, counted_as: p.name, shop: n, store: null, actual: n, include: true, photos: [], pages: [] }, sys != null ? { sys_at: sys } : { system: 0 });
  const held = (p, q) => ({ pid: p.id, name: p.name, qty: q, back: 0, sold: 0, held: true });
  await H.call('/rest/v1/gmt_custody', [{ kind: 'consign', holder_name: 'بلال', branch_key: 'haleb', status: 'open', log: [], created_at: '2026-12-01T00:00:00Z', items: [held(A, 2), held(B, 1), held(C, 2), held(E, 2)] },
    { kind: 'maintenance', holder_name: 'ورشة', branch_key: 'haleb', status: 'open', log: [], created_at: '2026-12-01T00:00:00Z', items: [{ pid: D.id, name: D.name, qty: 1, back: 0, sold: 0 }] }]);
  await H.call('/rest/v1/stock_counts', [
    { id: 91, branch_key: 'haleb', branch_name: 'حلب', counted_by: 'اختبار', created_at: '2026-12-01T09:00:00Z', details: { status: 'draft', items: [it(A, 3), it(B, 1), it(E, 4)] } },
    { id: 92, branch_key: 'haleb', branch_name: 'حلب', counted_by: 'اختبار', created_at: '2026-12-02T09:00:00Z', details: { status: 'submitted', source: 'pos', items: [it(A, 3, 5), it(B, 1, 4), it(E, 4, 0)] } }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  await pg.waitForFunction(() => !!window.GMTReconcile && !!window.GMTStock, null, { timeout: 8000 });
  await pg.evaluate(() => { window.__cut = false; window.GMTAuth = Object.assign(window.GMTAuth || {}, { ask: async () => true }); window.__cm = []; GMTAsk.confirm = async m => { window.__cm.push(m); return true; };
    window.__sb = async (m, p, ...r) => window.__cut && /gmt_custody/.test(p) ? { error: 'net' } : sbFetch(m, p, ...r); });
  const openRc = async id => { await pg.evaluate(p => GMTReconcile.open({ sb: window.__sb, products: () => allProducts, operator: 'أدمن', pick: p }), id); await pg.waitForSelector('#gmt-rc [data-ix]', { timeout: 8000 }); await sleep(500); };
  const Q = async () => { const m = {}; (await dump()).products.forEach(p => { m[p.id] = Number(p.haleb); }); return P.map(p => m[p.id]).join(); };
  const diffs = () => pg.$$eval('#gmt-rc [data-ix]', x => x.map(r => r.querySelector('.nm').textContent + ':' + r.querySelector('.d').textContent).sort().join());
  await openRc(91);
  ok(await diffs() === ['مطابق:0', 'ناقص:-2', 'مودع وعدده صفر:+6'].sort().join(), 'الفرق بيحسب المودع: ' + await diffs());
  await pg.evaluate(() => { document.querySelector('#gmt-rc [data-zero]').checked = true; window.__cut = true; document.querySelector('#gmt-rc [data-apply]').click(); }); await sleep(1500);
  ok(await Q() === '5,4,2,3,0' && !(await pg.evaluate(() => __cm.length)) && /ما انطبّق شي/.test(await pg.innerText('#gmt-rc [data-msg]')), 'ما انقرت الودائع ⇒ وقف وما تغيّر شي (' + await Q() + ')');
  await pg.evaluate(() => { window.__cut = false; document.querySelector('#gmt-rc [data-apply]').click(); }); await sleep(4500);
  ok(await Q() === '5,2,2,0,6', 'بعد الاعتماد مع التصفير: المودع بقي، واللي ما انعدّ ومو مودع صار 0 (' + await Q() + ')');
  const cm = await pg.evaluate(() => __cm[0]); ok(/تصفير ما لم يُعدّ: 1 بند \(−3 قطعة\)/.test(cm), 'الملخّص: التصفير بند واحد بس');
  // رجعت الوديعة بعد الاعتماد ⇒ الفرق المعروض ما بيتغيّر
  await H.call('/rest/v1/gmt_custody?holder_name=eq.' + encodeURIComponent('بلال'), { status: 'closed' }, 'PATCH');
  await pg.evaluate(() => document.getElementById('gmt-rc')._gmtClose()); await sleep(500); await openRc(91);
  ok(await diffs() === ['مطابق:0', 'ناقص:0', 'مودع وعدده صفر:0'].sort().join(), 'التسوية المعتمدة ثابتة بعد رجوع الوديعة: ' + await diffs());
  await pg.click('#gmt-rc [data-revert]'); await sleep(3500); ok(await Q() === '5,4,2,3,0', '↩️ الاسترجاع بيرجّع الكمّيات كما كانت (' + await Q() + ')');
  await pg.evaluate(() => document.getElementById('gmt-rc')._gmtClose()); await H.call('/rest/v1/gmt_custody?holder_name=eq.' + encodeURIComponent('بلال'), { status: 'open' }, 'PATCH'); await sleep(400);
  // جرد نقطة البيع (sys_at) ⇒ عجز + زيادة بانتظار الاستلام
  await openRc(92); ok(await diffs() === ['مطابق:0', 'ناقص:-2', 'مودع وعدده صفر:+6'].sort().join(), 'جرد نقطة البيع: نفس الحسبة: ' + await diffs());
  await pg.click('#gmt-rc [data-apply]'); await sleep(4500); const D2 = await dump();
  const sur = (D2.stock_transfer_items || []).filter(x => String(x.product_id) === String(E.id)).pop();
  ok(await Q() === '5,2,2,3,0' && sur && Number(sur.qty) === 6, 'عجز 2 انخصم، وزيادة 6 بفاتورة بتستنّى الاستلام (' + await Q() + ' · ' + (sur && sur.qty) + ')');
  const js = errs.filter(e => !/404|Failed to load|favicon|ERR_/.test(e)); ok(!js.length, 'بلا أخطاء JS ' + js.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
