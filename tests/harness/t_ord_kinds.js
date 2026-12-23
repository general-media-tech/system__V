/* ORD-F52 (المالك seq 2426): فرز الأوردرات حسب النوع + شاشة «🚨 بدّو تدخّل» للي طوّل — من كلّ الأنواع، بنفس البطاقة وأزرارها. */
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); n++; if (!c) f++; };
const ago = d => new Date(Date.now() - d * 864e5 - 36e5).toISOString(), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const B = { phone: '0933000700', product: 'كاميرا', qty: 1, branch: 'حلب', address: 'حمص', shipping_company: 'المفتي' }, live = (cls, d) => ({ cls, status: cls, changed_at: ago(d), checked_at: ago(0) });
  await H.call('/rest/v1/gmt_orders', [
    { ...B, name: 'رجّعتها الشركة', price: 100, collect_amount: 100, status: 'shipped', tracking_number: '111', shipped_at: ago(34), created_at: ago(35), notified_arrival_at: ago(30), carrier_live: live('ret', 4) },
    { ...B, name: 'ما راح يستلم', price: 70, collect_amount: 70, status: 'shipped', tracking_number: '222', shipped_at: ago(4), created_at: ago(5), notified_arrival_at: ago(3), carrier_live: live('branch', 3) },
    { ...B, name: 'وصلت اليوم', price: 40, collect_amount: 40, status: 'shipped', tracking_number: '333', shipped_at: ago(8), created_at: ago(9), carrier_live: live('branch', 0) },
    { ...B, name: 'ناطر تحصيل', price: 50, collect_amount: 50, status: 'delivered', tracking_number: '444', shipped_at: ago(6), created_at: ago(7) },
    { ...B, name: 'جديد عادي', price: 30, collect_amount: 30, status: 'pending', created_at: ago(1) },
    { ...B, name: 'مرتجع واقف', price: 20, collect_amount: 20, status: 'returned', shipped_at: ago(40), returned_at: ago(33), created_at: ago(41), return_info: { stage: 'transit', at: ago(33) } }]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'F-OLD', inv_type: 'instant', status: 'transit', supplier: 'مورّد', items_snapshot: [], created_at: ago(37), inv_date: ago(37).slice(0, 10) }, { inv_number: 'F-NEW', inv_type: 'instant', status: 'transit', supplier: 'مورّد ٢', items_snapshot: [], created_at: ago(1), inv_date: ago(1).slice(0, 10) }]);
  await H.call('/rest/v1/gmt_reservations', [{ name: 'حجز قديم', phone: '0933', item: 'عدسة', full_price: 90, deposit: 10, status: 'reserved', created_at: ago(20) }, { name: 'حجز جديد', phone: '0933', item: 'فلتر', full_price: 9, deposit: 1, status: 'reserved', created_at: ago(2) }]);
  await Promise.all([[390, 844, true], [1366, 900, false]].map(async ([w, h, mobile]) => {
    const { browser, pg, errs } = await H.open('orders.html', { w, h, mobile, wait: 6500, init: H.ADMIN_INIT }), T = w + 'px: ';
    const tiles = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-ord-kind]')].map(b => [b.dataset.ordKind, [b.firstElementChild.textContent, b.getAttribute('aria-pressed') === 'true', b.getBoundingClientRect().width > 40]])));
    const t = await tiles();
    ok(Object.keys(t).length === 8 && Object.values(t).every(x => x[2]), T + 'الأنواع الـ٨ ظاهرة كلّها سوا');
    ok(t.cust[0] === '5' && t.ret[0] === '1' && t.po[0] === '2' && t.res[0] === '2' && t.trf[0] === '0' && t.all[1], T + 'العدّادات صحّ وبيفتح على «الكلّ»: ' + JSON.stringify(t));
    ok(t.stuck[0] === '6', T + '🚨 ٦ واقفين (٣ زبائن + مرتجع + حجز + مشترى): ' + t.stuck[0]);
    await pg.click('#tab-stuck'); await sleep(500);
    const s = await pg.evaluate(() => ({ g: [...document.querySelectorAll('#list-stuck [data-stuck-group]')].map(x => x.dataset.stuckGroup), txt: document.getElementById('list-stuck').innerText, head: document.getElementById('stuck-head').innerText, strips: document.querySelectorAll('#list-stuck [data-late-strip]').length, cards: document.querySelectorAll('#list-stuck .order-card').length, ids: [...document.querySelectorAll('[id^="card-"]')].map(x => x.id), stages: getComputedStyle(document.getElementById('tab-all').parentElement).display, over: document.documentElement.scrollWidth <= innerWidth + 1,
      acts: [...document.querySelectorAll('#list-stuck [onclick]')].map(x => x.getAttribute('onclick')).join('|') }));
    ok(s.g.join() === 'cust,ret,res,po' && s.strips === 6 && s.cards === 6, T + 'مقسومين حسب النوع وعلى كلّ واحد ليش واقف: ' + JSON.stringify([s.g, s.strips, s.cards]));
    ok(/واقف من 4 أيام — شركة الشحن رجّعتها/.test(s.txt) && /واقف من 3 أيام — وصلت والزبون ما راح يستلمها/.test(s.txt) && /اتّصل بالزبون/.test(s.txt) && /6 أيام — سُلّم ولم يُحصَّل/.test(s.txt) && /37 يوم — ما انحطّ رقم تتبّع/.test(s.txt) && /محجوزة بعربون/.test(s.txt), T + 'السبب والأيام وشو لازم ينعمل');
    ok(!/وصلت اليوم|جديد عادي|حجز جديد|F-NEW/.test(s.txt), T + 'اللي ماشي عادي ما بيبيّن هون');
    ok(/220/.test(s.head) && s.stages === 'none' && s.over, T + 'المبلغ الواقف 220 (100+70+50) · بلا سحب لجنب: ' + s.head.slice(0, 80).replace(/\n/g, ' '));
    ok(/orderMarkReturned\(/.test(s.acts) && /requestConfirm\(\d+,'completed'\)/.test(s.acts) && new Set(s.ids).size === s.ids.length, T + 'نفس أزرار البطاقة شغّالة من هون، وكلّ بطاقة مرّة وحدة');
    await pg.click('[data-ord-kind="cust"]'); await sleep(400);
    const c = await pg.evaluate(() => ({ tabs: ['inbound', 'returned', 'pending', 'shipped'].map(k => getComputedStyle(document.getElementById('tab-' + k)).display !== 'none'), ret: document.getElementById('section-returned').classList.contains('hidden'), pend: !document.getElementById('section-pending').classList.contains('hidden'), stuck: document.getElementById('section-stuck').classList.contains('hidden'), strip: !!document.querySelector('#section-delivered [data-late-strip]') }));
    ok(JSON.stringify(c) === '{"tabs":[false,false,true,true],"ret":true,"pend":true,"stuck":true,"strip":true}', T + 'زبائن ⇐ مراحل الزبائن بس، و«واقف من…» على البطاقة كمان: ' + JSON.stringify(c));
    await pg.click('#tab-pending'); await sleep(300); ok((await tiles()).cust[1], T + 'مرحلة جوّا «زبائن» بتضلّ على «زبائن»');
    await pg.click('[data-ord-kind="po"]'); await sleep(400);
    const p = await pg.evaluate(() => ({ po: !document.getElementById('section-inbound').classList.contains('hidden'), trf: document.getElementById('section-intrf').classList.contains('hidden'), sub: window.__inSub })); ok(p.po && p.trf && p.sub === 'po' && (await tiles()).po[1], T + 'مشترياتنا ⇐ المشتريات بس');
    await pg.click('[data-ord-kind="ret"]'); await sleep(300); ok(await pg.evaluate(() => !document.getElementById('section-returned').classList.contains('hidden')) && (await tiles()).ret[1], T + 'مرتجعات ⇐ قسمها');
    await pg.click('[data-ord-kind="all"]'); await sleep(300);
    ok(await pg.evaluate(() => ['all', 'confirm', 'pending', 'prepared', 'frozen', 'shipped', 'arrived', 'got', 'delivered', 'inbound', 'returned', 'completed'].every(k => getComputedStyle(document.getElementById('tab-' + k)).display !== 'none') && !document.getElementById('section-returned').classList.contains('hidden')), T + '«الكلّ» ⇐ كلّ التبويبات القديمة بمكانها');
    await pg.click('[data-ord-kind="res"]'); await sleep(400); ok(await pg.evaluate(() => !document.getElementById('reservationsPanel').classList.contains('hidden')), T + 'حجوزات ⇐ شاشتها');
    const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, T + 'بلا أخطاء ' + JSON.stringify(real.slice(0, 2)));
    await browser.close();
  }));
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
