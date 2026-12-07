// (ORD-F37/F38 · seq A1413) «لازم يطلع لي وصلت اولا في الاعلى · يقول لي هاي انتم استلمتوها وهو استلم … افتح التطبيق لحتى تحدث حالتها · في غلط … يمكن راح النت»
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  await H.seed();
  const now = new Date().toISOString(), live = (cls, st) => ({ cls, provider: 'mufti', level: cls === 'got' ? 4 : cls === 'branch' ? 3 : 2, status: st, status_at: '07-12-2026 17:13', checked_at: now, changed_at: now, src: 'cron' });
  const G = 'dddddddd-4444-4444-8444-dddddddddddd', B = 'eeeeeeee-5555-4555-8555-eeeeeeeeeeee';
  await H.call('/rest/v1/gmt_shipments', [
    { id: G, ref_type: 'inbound', ref_id: G, shipping_company: 'المفتي', tracking_number: '888001', sender_name: 'زبون راجع', reason: 'ret', dest_branch: 'haleb', voided: false, received_at: null, created_at: now, carrier_live: live('got', 'تم استلام الشحنة من قبل المرسل إليه') },
    { id: B, ref_type: 'inbound', ref_id: B, shipping_company: 'المفتي', tracking_number: '888002', sender_name: 'مرسل واصل', sender_phone: '0993683976', reason: 'sent', dest_branch: 'haleb', voided: false, received_at: null, created_at: now, carrier_live: live('branch', 'وصلت الشحنة لمركز التوزيع') }]);
  await H.call('/rest/v1/import_log', [{ id: 9911, inv_number: 'PO-T-9911', inv_type: 'instant', status: 'transit', supplier: 'مورّد', inv_date: '2026-12-06', dest_branch: 'haleb', shipping_company: 'المفتي', tracking_number: '888003', total_amount: 10, items_snapshot: [], carrier_live: live('got', 'تم استلام الشحنة من قبل المرسل إليه') },
    { id: 9912, inv_number: 'PO-T-9912', inv_type: 'instant', status: 'transit', supplier: 'مورّد ٢', inv_date: '2026-12-06', dest_branch: 'haleb', shipping_company: 'المفتي', tracking_number: '888004', total_amount: 10, items_snapshot: [], carrier_live: live('road', 'بالطريق') }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 900, wait: 9000 });
  await pg.evaluate(() => { window.fetch = (orig => (u, o) => (/gmt-mufti|gmt-carrier/.test(String(u)) ? Promise.reject(new TypeError('Failed to fetch')) : orig(u, o)))(window.fetch); });
  await pg.evaluate(() => switchTab('inbound')); await sleep(2500);
  const g = (await get('gmt_shipments', 'id=eq.' + G))[0], b = (await get('gmt_shipments', 'id=eq.' + B))[0];
  ok(!!g.received_at && /تلقائي/.test(g.received_by || ''), '① شحنة من شخص والشركة «سلّمتها للمرسل إليه» ⇐ انسجّلت «استلمناها» لحالها: ' + JSON.stringify({ at: !!g.received_at, by: g.received_by }));
  ok(!b.received_at, '② الواصلة للفرع بس (مو مسلّمة) ⇐ بتضلّ «روح استلمها»');
  const r = await pg.evaluate(() => {
    const ids = ['section-inbound', 'section-intrf', 'section-infree'].map(id => document.getElementById(id));
    const order = ids.slice().sort((a, b) => (a.compareDocumentPosition(b) & 4) ? -1 : 1).map(e => e.id);
    const po = document.querySelector('[data-inbound-card="9911"]') || [...document.querySelectorAll('#list-in-arr > *')].find(e => /PO-T-9911/.test(e.innerText));
    return { order, poTxt: po ? po.innerText : '', free: (document.getElementById('list-in-free') || {}).innerText || '' };
  });
  ok(r.order[0] === 'section-inbound', '③ القسم اللي فيه «الشركة سلّمتها» (مشتريات) صار أوّل شي فوق: ' + r.order.join(' > '));
  ok(/الشركة سلّمتها إلنا — أكّد الاستلام/.test(r.poTxt) && !/روح استلمها/.test(r.poTxt.split('\n').slice(0, 6).join(' ')), '④ فاتورة الشراء المسلّمة ⇐ «✅ الشركة سلّمتها إلنا — أكّد الاستلام» (مو «روح استلمها»)');
  ok(!/زبون راجع/.test(r.free) && /مرسل واصل/.test(r.free), '⑤ المستلمة لحالها راحت من القائمة · الواصلة بتضلّ');
  const t = await pg.evaluate(() => { showToast('⚠️ Failed to fetch', 'err'); showToast('⚠️ ما انسجّلت الأجرة: TypeError: Failed to fetch', 'err'); showToast('✅ عادي', 'ok'); return [...document.querySelectorAll('#toast-wrap > div')].slice(-3).map(e => e.textContent); });
  ok(/النت ضعيف أو انقطع/.test(t[0]) && !/Failed to fetch/.test(t.join(' ')), '⑥ «Failed to fetch» ⇐ «📶 النت ضعيف أو انقطع … ما انحفظ شي»: ' + t[0]);
  ok(/^⚠️ ما انسجّلت الأجرة — 📶/.test(t[1]) && t[2] === '✅ عادي', '⑦ السياق بيضلّ («ما انسجّلت الأجرة») · الرسائل العادية ما بتتغيّر: ' + t[1]);
  /* ⑧ «بحث سريع» فوق بيفلتر الشحنات الجاية (ORD-F39) */
  const sq = await pg.evaluate(async () => { const i = document.getElementById('searchInput'); i.value = '888004'; i.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 900));
    const t = (document.getElementById('section-inbound').innerText || '') + (document.getElementById('list-in-free').innerText || ''); i.value = ''; i.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 600)); return t; });
  ok(/PO-T-9912/.test(sq) && !/PO-T-9911/.test(sq) && !/مرسل واصل/.test(sq), '⑧ البحث برقم الإيصال 888004 ⇐ بيطلع PO-T-9912 بس');
  const wa = await pg.evaluate(() => { const a = document.querySelector('[data-free-wa]'); return a ? a.getAttribute('href') : ''; });
  ok(wa === '' || /^https:\/\/wa\.me\/963/.test(wa), '⑨ زرّ 💬 واتساب للمرسل (إذا في رقم) بصيغة 963: ' + wa.slice(0, 40));
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '٣٩٠px بلا تمرير أفقي');
  const real = errs.filter(e => !/Failed to load resource|Failed to fetch/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + JSON.stringify(real.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
