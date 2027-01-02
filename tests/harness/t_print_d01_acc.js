// (PRT-D01d · المالك «كمل الطباعة كل بنودها») كشف شركات الشحن · الديون · الودائع: كانت بتطبع بمهلة ثابتة، وكشف الشحن يسكت إذا المتصفّح منع النافذة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const REAL = H.ADMIN_INIT.replace(/window\.print=\(\)=>\{\};\s*window\.open=\(\)=>null;/, '') + `;window.print=function(){var t=window.opener||(window.parent!==window?window.parent:window);(t.__printed=t.__printed||[]).push({title:document.title,text:(document.body.innerText||'').slice(0,3000)});};`;
const click = (pg, sel) => pg.evaluate(async s => { window.__printed = []; for (let i = 0; i < 30 && !document.querySelector(s); i++) await new Promise(r => setTimeout(r, 200)); const b = document.querySelector(s); if (b) b.click(); for (let i = 0; i < 40 && !(window.__printed || []).length; i++) await new Promise(r => setTimeout(r, 200)); await new Promise(r => setTimeout(r, 700)); return { b: !!b, p: window.__printed }; }, sel);
const blocked = (pg, sel) => pg.evaluate(async s => { const o = window.open, t = window.showToast, a = window.GMTAsk && GMTAsk.alert; let m = ''; window.open = () => null; window.showToast = x => { m += x; }; if (a) GMTAsk.alert = async x => { m += x; }; let e = ''; try { document.querySelector(s).click(); await new Promise(r => setTimeout(r, 300)); } catch (x) { e = String(x); } window.open = o; window.showToast = t; if (a) GMTAsk.alert = a; const dom = [...document.body.children].map(x => x.innerText || '').join(' '); return { m: /المنبثقة/.test(m) || /منع نافذة الطباعة/.test(dom), e }; }, sel);
const js = e => e.filter(x => !/Failed to load resource|favicon|status of|vibrate/.test(x));
(async () => {
  await H.seed(); const day = new Date().toISOString();
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون الكشف', phone: '0933', product: 'x', qty: 1, price: 80, status: 'delivered', shipping_company: 'المفتي', shipped_at: day, serial_code: 'G-KSHF' }]);
  await H.call('/rest/v1/gmt_manual_debts', [{ direction: 'owed_to_me', person_name: 'مدين تجريبي', amount: 25, settled: false, created_at: '2026-10-01T10:00:00Z' }]);
  const id = n => '00000000-0000-4000-8000-0000000000' + String(n).padStart(2, '0');
  await H.call('/rest/v1/gmt_deposits', { id: id(1), person_name: 'مودِع تجريبي', phone: '0900000000', pay_day: 1, created_at: '2026-01-01T00:00:00Z' });
  await H.call('/rest/v1/gmt_deposit_events', [{ id: id(2), kind: 'deposit', amount: 1000 }, { id: id(3), kind: 'rate', amount: 0, rate_pct: 7 }, { id: id(4), kind: 'mode', amount: 0, payout_mode: 'accumulate' }].map(e => Object.assign({ deposit_id: id(1), at: '2026-01-01', created_at: '2026-01-01T00:00:00Z' }, e)));
  const [O, A] = await Promise.all([H.open('orders.html', { init: REAL, w: 1366, h: 900, mobile: false, wait: 6000 }), H.open('admin_pos.html', { init: REAL, w: 1366, h: 900, mobile: false, wait: 6000 })]);
  try {
    await O.pg.evaluate(() => [...document.querySelectorAll('button')].find(b => /كشف شركات الشحن/.test(b.textContent)).click());
    let r = await click(O.pg, '[data-cs-print]'); ok(r.b && r.p.length === 1 && /كشف المفتي/.test(r.p[0].title) && /G-KSHF/.test(r.p[0].text) && /80\.00/.test(r.p[0].text), 'كشف شركة الشحن: طباعة وحدة بالأوردر والمبلغ ' + JSON.stringify(r).slice(0, 160));
    let b = await blocked(O.pg, '[data-cs-print]'); ok(b.m && !b.e, 'كشف الشحن والنافذة ممنوعة ⇒ رسالة (كان ساكت) ' + JSON.stringify(b));
    for (const [tab, sel, title, txt] of [['debts', '[data-gd-print]', /الديون/, /مدين تجريبي/], ['deposits', '[data-dep-print]', /الودائع/, /مودِع تجريبي/]]) {
      await A.pg.evaluate(t => switchTab(t, 'fin'), tab);
      r = await click(A.pg, sel); ok(r.b && r.p.length === 1 && title.test(r.p[0].title) && txt.test(r.p[0].text), tab + ': طباعة وحدة بالبيانات ' + JSON.stringify(r).slice(0, 160));
      b = await blocked(A.pg, sel); ok(b.m && !b.e, tab + ' والنافذة ممنوعة ⇒ رسالة ' + JSON.stringify(b));
    }
    await A.pg.evaluate(() => GMTSettlements.openStatement('haleb'));
    r = await click(A.pg, '#stmt-print'); ok(r.b && r.p.length === 1 && /كشف حساب/.test(r.p[0].title) && r.p[0].text.length > 40, 'كشف حساب الفرع: بينطر الصفحة وبيطبع مرّة وحدة ' + JSON.stringify(r).slice(0, 160));
    const e = js(O.errs.concat(A.errs)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2));
  } finally { await Promise.all([O.browser.close(), A.browser.close()]); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
