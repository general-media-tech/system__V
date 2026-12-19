// (ORD-F45f · المالك A1860) «هون لازم يكون زرّ عرض الإيصال» — بطاقة الشحنة الجاية من شخص: زرّ أيقونة دايماً ظاهر.
//  ① بلا صورة ⇐ الزرّ موجود (باهت) + ضغطه بيعطي تنبيه «ما في صورة» ② معه doc_path ⇐ الزرّ موجود وبلا «ما في صورة».
//  ③ زرّ «بلّغ فرعنا» صار أيقونة lucide (الإيموجي 📣 ما كان يظهر بجوال المالك — مربّع فاضي)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const mk = (id, n, doc) => ({ id, ref_type: 'inbound', ref_id: id, shipping_company: 'المفتي', tracking_number: n, doc_path: doc, sender_name: 'شخص ' + n, reason: 'sent', dest_branch: 'haleb', voided: false, received_at: null, created_at: new Date().toISOString() });
  await H.call('/rest/v1/gmt_shipments', [mk('bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1', '700001', null), mk('bbbbbbbb-1111-4111-8111-bbbbbbbbbbb2', '700002', 'inbound/x.jpg')]);
  const { browser, pg } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await pg.evaluate(() => switchTab('inbound')); await sleep(1800);
  await pg.evaluate(() => document.querySelector('[data-in-sub="in"]') && document.querySelector('[data-in-sub="in"]').click()); await sleep(600);
  const r = await pg.evaluate(() => {
    const q = n => { const c = [...document.querySelectorAll('[data-inbound-free]')].find(e => /700001|700002/.test(e.innerText) && e.innerText.includes(n)); return c; };
    const c1 = q('700001'), c2 = q('700002');
    const btn = c => c && c.querySelector('button[data-free-doc]:not([data-in-rcpt-line])');
    return { b1: !!btn(c1), b2: !!btn(c2), line1: !!(c1 && c1.querySelector('[data-in-rcpt-line]')), line2: !!(c2 && c2.querySelector('[data-in-rcpt-line]')),
      icon1: !!(btn(c1) && btn(c1).querySelector('i[data-lucide="receipt"], svg')), mega: !!(c1 && c1.querySelector('[data-free-branch] i[data-lucide="megaphone"], [data-free-branch] svg')),
      emoji: !!(c1 && /📣/.test(c1.innerHTML)) };
  });
  ok(r.b1 && r.b2, '① الزرّ موجود بالبطاقتين (بلا صورة ومعها): ' + JSON.stringify(r));
  ok(!r.line1 && r.line2, '① سطر المصغّرة بس لمّا في doc_path');
  ok(r.icon1, '① الزرّ أيقونة lucide مو إيموجي');
  ok(r.mega && !r.emoji, '③ زرّ «بلّغ فرعنا» أيقونة lucide بدل 📣');
  await pg.evaluate(() => { window.__t = []; const o = window.showToast; window.showToast = (m, k) => { window.__t.push(String(m)); try { o && o(m, k); } catch (_) {} }; });
  await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-inbound-free]')].find(e => e.innerText.includes('700001')); c.querySelector('button[data-free-doc]:not([data-in-rcpt-line])').click(); }); await sleep(600);
  const t = await pg.evaluate(() => window.__t.join('|'));
  ok(/ما في صورة إيصال/.test(t), '② ضغط الزرّ بلا صورة ⇐ تنبيه واضح: ' + t);
  await browser.close(); console.log(`\n${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})();
