// (ORD-D09d · المالك seq 2092 «قائمة وتقرير بس») 📅 ختم السنة: الأوردرات المفتوحة قبل ١/١ — من القاعدة · مجاميع · CSV · بلا أيّ كتابة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await H.seed();
  const mk = (n, status, co, price, collect, at) => ({ name: 'ختم ' + n, phone: '09330007' + n, product: 'قطعة', qty: 1, price, collect_amount: collect, status, branch: 'حلب', shipping_company: co, created_at: at });
  await H.call('/rest/v1/gmt_orders', [
    mk(11, 'shipped', 'المفتي', 100, 100, '2026-03-01T10:00:00Z'),
    mk(12, 'delivered', 'المفتي', 50, 40, '2026-06-01T10:00:00Z'),
    mk(13, 'pending', 'بابل', 30, 30, '2026-11-01T10:00:00Z'),
    mk(14, 'completed', 'المفتي', 70, 70, '2026-02-01T10:00:00Z'),    // مقفول ⇒ لأ
    mk(15, 'shipped', 'سات', 90, 90, '2027-01-02T10:00:00Z'),          // بعد الختم ⇒ لأ
    Object.assign(mk(16, 'shipped', 'المفتي', 61, 61, '2026-11-18T10:00:00Z'), { return_info: { stage: 'transit', at: '2026-12-19T10:00:00Z' } }),   // مرفوض وراجع ⇒ مفتوح بس مو للتحصيل
    Object.assign(mk(17, 'returned', 'المفتي', 56, 56, '2026-11-18T11:00:00Z'), { return_info: { stage: 'received', closed_at: '2026-12-01T10:00:00Z' } })   // مرتجع مسكّر ⇒ لأ
  ]);
  // الدالّة النقيّة
  const { browser, pg } = await H.open('orders.html', { w: 390, h: 844, wait: 4000 });
  const pure = await pg.evaluate(() => { const S = yearEndSummary([
    { status: 'shipped', price: 10, created_at: '2026-01-01' }, { status: 'completed', price: 5, created_at: '2026-01-01' }, { status: 'pending', price: 7, created_at: '2027-02-01' }], '2027-01-01');
    return { n: S.n, due: S.due }; });
  ok(pure.n === 1 && pure.due === 10, 'yearEndSummary: بس المفتوح قبل الختم ' + JSON.stringify(pure));

  const writes = []; pg.on('request', r => { if (/\/rest\/v1\//.test(r.url()) && r.method() !== 'GET' && /gmt_orders/.test(r.url())) writes.push(r.method()); });
  await pg.evaluate(() => { window.GMTRole = Object.assign(window.GMTRole || {}, { requireAdmin: async () => true }); });
  ok(await pg.evaluate(() => !!document.querySelector('[data-year-end]')), 'زرّ «📅 ختم السنة» بأدوات الأوردرات');
  await pg.evaluate(() => openYearEndOrders());
  await pg.waitForSelector('#year-end-orders [data-ye-n]', { timeout: 8000 });
  const st = await pg.evaluate(() => ({
    modal: document.getElementById('year-end-orders').hasAttribute('data-gmt-modal'),
    list: [...document.querySelectorAll('#year-end-orders [data-ye-list] > div')].map(x => x.textContent).filter(t => /ختم 1\d/.test(t)),
    txt: document.getElementById('year-end-orders').textContent
  }));
  const mine = st.list.map(t => (t.match(/ختم (1\d)/) || [])[1]);
  ok(st.modal, 'نافذة بـdata-gmt-modal');
  ok(mine.join(',') === '11,12,13,16', 'المفتوحة قبل ١/١/٢٠٢٧ بس، الأقدم أوّلاً (بلا المقفول ولا اللي بعد الختم): ' + mine.join(','));
  ok(/ناطرة تحصيل/.test(st.txt) && /بابل/.test(st.txt) && /ما بيتقفل/.test(st.txt), 'مجاميع حسب الحالة والشركة + «ما بيتقفل ولا بينتقل شي»');
  const num = await pg.evaluate(() => { const S = yearEndSummary([{ status: 'shipped', price: 61, created_at: '2026-11-18', return_info: { stage: 'transit' } }, { status: 'delivered', price: 945, created_at: '2026-12-15', branch: 'حلب' }, { status: 'returned', price: 5, created_at: '2026-01-01', return_info: { stage: 'received', closed_at: 'x' } }], '2027-01-01'); return { n: S.n, due: S.due, back: S.back, todo: S.rows.map(r => r.todo), br: Object.keys(S.byBranch) }; });
  ok(num.n === 2 && num.due === 945 && num.back === 61, 'المرتجع القائم مفتوح بس مو محسوب «للتحصيل»، والمسكّر برّا: ' + JSON.stringify([num.n, num.due, num.back]));
  ok(/استلموا القطعة/.test(num.todo[0]) && /حصّل/.test(num.todo[1]) && /مرتجع قائم: 1/.test(st.txt) && /حسب الفرع/.test(st.txt), 'لكلّ أوردر «شو لازم ينعمل» + سطر المرتجع + حسب الفرع');
  ok(await pg.evaluate(() => [...document.querySelectorAll('button')].filter(b => /ختم السنة/.test(b.textContent)).length === 1), 'زرّ واحد لختم السنة (كانوا اتنين)');
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.click('#year-end-orders [data-ye-csv]')]);
  const fs = require('fs'); const body = fs.readFileSync(await dl.path(), 'utf8');
  ok(/GMT-orders-year-end-2027-01-01\.csv/.test(dl.suggestedFilename()) && /ختم 12/.test(body) && /"40"/.test(body) && !/ختم 14|ختم 15/.test(body),
    'تنزيل Excel: كلّ المفتوحة مع للتحصيل (12 ⇒ 40) · ' + dl.suggestedFilename());
  await sleep(300);
  await pg.keyboard.press('Escape'); ok(await pg.evaluate(() => !document.getElementById('year-end-orders')), 'Esc بيسكّرها');
  ok(writes.length === 0, 'قراءة فقط — ولا كتابة على الأوردرات');
  await pg.evaluate(() => openYearEndOrders('2026-05-01')); await pg.waitForSelector('#year-end-orders [data-ye-n]'); ok(await pg.evaluate(() => document.querySelector('[data-ye-n]').textContent === '1'), 'تغيير التاريخ ⇒ بينعاد الحساب');
  if (process.argv[2]) { await pg.evaluate(() => openYearEndOrders()); await sleep(900); await pg.screenshot({ path: process.argv[2] }); }
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
