// (ORD-F40/F41 · seq A1413 مقارنة الجاية بالأوردرات) «✅ استلمناها» أرشيف ٣٠ يوم (مين · إمتى · تلقائي/بالإيد) + 🕒 سجلّ المراحل بالبطاقة
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const ago = d => new Date(Date.now() - d * 864e5).toISOString(), now = ago(0);
  const live = (cls, st) => ({ cls, provider: 'mufti', level: cls === 'branch' ? 3 : 2, status: st, checked_at: now, changed_at: now, src: 'cron' });
  const hist = [{ cls: 'nf', at: ago(3), status: '' }, { cls: 'road', at: ago(2), status: 'بالطريق' }, { cls: 'branch', at: ago(1), status: 'وصلت' }];
  await H.call('/rest/v1/import_log', [
    { id: 9921, inv_number: 'PO-T-9921', inv_type: 'instant', status: 'transit', supplier: 'مورّد جاي', inv_date: '2026-12-06', dest_branch: 'haleb', shipping_company: 'المفتي', tracking_number: '777001', total_amount: 10, items_snapshot: [], created_at: ago(3), carrier_live: live('branch', 'وصلت'), carrier_hist: hist },
    { id: 9922, inv_number: 'PO-T-9922', inv_type: 'instant', status: 'arrived', arrived_at: ago(2), supplier: 'مورّد مستلم', inv_date: '2026-12-01', dest_branch: 'haleb', shipping_company: 'المفتي', tracking_number: '777002', total_amount: 10, items_snapshot: [{ name: 'قطعة', qty: 2 }], created_at: ago(6), carrier_hist: hist },
    { id: 9923, inv_number: 'PO-T-9923', inv_type: 'instant', status: 'arrived', arrived_at: ago(45), supplier: 'قديمة كتير', inv_date: '2026-10-01', dest_branch: 'haleb', total_amount: 10, items_snapshot: [] }]);
  await H.call('/rest/v1/gmt_audit', [{ entity: 'import_log', entity_id: '9922', action: 'instant_received', actor: 'سامر', at: ago(2) }]);
  await H.call('/rest/v1/gmt_shipments', [
    { id: 'ffffffff-6666-4666-8666-ffffffffffff', ref_type: 'inbound', ref_id: 'x1', shipping_company: 'المفتي', tracking_number: '777003', sender_name: 'زبون مستلم', reason: 'ret', dest_branch: 'haleb', voided: false, created_at: ago(4), received_at: ago(1), received_by: 'تلقائي — المفتي سلّمتها', carrier_hist: hist },
    { id: 'abababab-7777-4777-8777-abababababab', ref_type: 'inbound', ref_id: 'x2', shipping_company: 'المفتي', tracking_number: '777004', sender_name: 'ملغاية', reason: 'ret', dest_branch: 'haleb', voided: true, created_at: ago(4), received_at: ago(1) }]);
  await H.call('/rest/v1/branch_stock_transfers', [{ id: 'cdcdcdcd-8888-4888-8888-cdcdcdcdcdcd', transfer_number: 'TR-T-77', from_branch: 'mzh', from_branch_name: 'المزة', to_branch: 'haleb', to_branch_name: 'حلب', status: 'received', created_at: ago(5), sent_at: ago(5), received_at: ago(3), received_by: 'ليلى', title: 'نقل تجريبي' }]);
  const { browser, pg, errs } = await H.open('orders.html?tab=inbound', { w: 390, h: 900, wait: 9000 });
  await pg.evaluate(() => { window.fetch = (orig => (u, o) => (/gmt-mufti|gmt-carrier/.test(String(u)) ? Promise.reject(new TypeError('Failed to fetch')) : orig(u, o)))(window.fetch); });
  await pg.evaluate(() => switchTab('inbound')); await sleep(2500);
  /* ① سجلّ المراحل بالبطاقة الجاية */
  const h = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-inbound-card]')].find(e => /PO-T-9921/.test(e.innerText)); const p = c && c.querySelector('[data-in-hist]'); return p ? p.innerText : ''; });
  ok(/انسجّلت/.test(h) && /انشحنت/.test(h) && /وصلت الفرع/.test(h) && h.indexOf('انسجّلت') < h.indexOf('انشحنت') && h.indexOf('انشحنت') < h.indexOf('وصلت الفرع'), '① 🕒 مراحل الشحنة بالترتيب (انسجّلت ⇐ انشحنت ⇐ وصلت الفرع): ' + h);
  /* ② تبويب «✅ استلمناها» */
  ok(await pg.evaluate(() => !!document.querySelector('[data-in-stage="done"]')), '② في تبويب «✅ استلمناها» بصفّ المراحل');
  await pg.evaluate(() => document.querySelector('[data-in-stage="done"]').click()); await sleep(2500);
  const d = await pg.evaluate(() => ({ sec: !document.getElementById('section-indone').classList.contains('hidden'), po: document.getElementById('section-inbound').classList.contains('hidden'),
    txt: document.getElementById('list-in-done').innerText, cards: [...document.querySelectorAll('[data-in-done]')].map(e => e.getAttribute('data-in-done')), tab: (document.querySelector('[data-in-stage="done"]') || {}).innerText || '' }));
  ok(d.sec && d.po, '③ «استلمناها» بيبيّن قسم الأرشيف ويخبّي أقسام الجاية');
  ok(d.cards.includes('po:9922') && d.cards.some(c => /^in:ffff/.test(c)) && d.cards.some(c => /^trf:cdcd/.test(c)), '④ الأرشيف فيه مشتريات + من شخص + نقل: ' + d.cards.join(' · '));
  ok(!d.cards.includes('po:9923') && !d.cards.some(c => /abab/.test(c)) && !d.cards.includes('po:9921'), '⑤ الأقدم من ٣٠ يوم · الملغاية · اللي لسّا جاية ⇐ مو بالأرشيف');
  ok(/سامر/.test(d.txt) && /ليلى/.test(d.txt) && /تلقائي — المفتي سلّمتها/.test(d.txt), '⑥ مين استلم (من السجلّ · من النقل) + «🤖 تلقائي» للي سلّمتها الشركة');
  ok(/\(3\)|3/.test(d.tab), '⑦ عدّاد التبويب = 3: ' + d.tab.replace(/\s+/g, ' '));
  const hd = await pg.evaluate(() => { const c = document.querySelector('[data-in-done="po:9922"] [data-in-hist]'); return c ? c.innerText : ''; });
  ok(/استلمناها/.test(hd) && /انشحنت/.test(hd), '⑧ بطاقة الأرشيف فيها المراحل لحدّ «📦 استلمناها»: ' + hd);
  /* ⑨ فلتر النوع: «📨 من أشخاص» ⇐ بس المستلمة من شخص */
  await pg.evaluate(() => document.querySelector('[data-in-sub="in"]').click()); await sleep(900);
  const fi = await pg.evaluate(() => [...document.querySelectorAll('[data-in-done]')].map(e => e.getAttribute('data-in-done')));
  ok(fi.length === 1 && /^in:/.test(fi[0]), '⑨ فلتر «من أشخاص» بالأرشيف: ' + fi.join(' · '));
  await pg.evaluate(() => document.querySelector('[data-in-sub="all"]').click()); await sleep(600);
  /* ⑩ البحث */
  const sq = await pg.evaluate(async () => { const i = document.getElementById('searchInput'); i.value = 'TR-T-77'; i.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 900)); const a = [...document.querySelectorAll('[data-in-done]')].map(e => e.getAttribute('data-in-done')); i.value = ''; i.dispatchEvent(new Event('input')); return a; });
  ok(sq.length === 1 && /^trf:/.test(sq[0]), '⑩ «بحث سريع» بيلاقي بالأرشيف: ' + sq.join(' · '));
  /* ⑪ الرجوع لـ«كلّ المراحل» */
  await pg.evaluate(() => document.querySelector('[data-in-stage="all"]').click()); await sleep(900);
  ok(await pg.evaluate(() => document.getElementById('section-indone').classList.contains('hidden') && !document.getElementById('section-inbound').classList.contains('hidden')), '⑪ «كلّ المراحل» ⇐ الأرشيف بيختفي والجاية بترجع');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '٣٩٠px بلا تمرير أفقي');
  const real = errs.filter(e => !/Failed to load resource|Failed to fetch/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + JSON.stringify(real.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
