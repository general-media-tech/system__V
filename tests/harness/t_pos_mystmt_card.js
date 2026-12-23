// (seq 2441 «شو هالتخبيص») «📜 كشفي»: الكشف جوّا بطاقة بيضا (مو فوق المنتجات) · ✕ والرجوع بيسكّروه · الطباعة شغّالة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ inv_number: 'T-1', customer_name: 'زبون', total: 120, branch_key: 'daraa', cashier_name: 'سامر', payment_status: 'paid', sale_type: 'نقدي', created_at: new Date().toISOString() }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT + ";try{localStorage.setItem('gmt_whatsnew_seen','999999')}catch(e){}", w: 390, h: 844, mobile: true, wait: 6500 });
  const open = async () => { await pg.evaluate(() => openMyStatement()); await pg.waitForFunction(() => { const e = document.getElementById('gmt-mystmt'); return e && /صاف|الصندوق/.test(e.innerText) && !/عم نجيب/.test(e.innerText); }, null, { timeout: 12000 }).catch(() => {}); await pg.waitForTimeout(400); };
  await open();
  const r = await pg.evaluate(() => { const box = document.querySelector('#gmt-mystmt .gmt-modal-body > *'); if (!box) return null; const s = getComputedStyle(box), b = box.getBoundingClientRect(); const bad = [...document.querySelectorAll('#gmt-mystmt *')].filter(e => e.childElementCount === 0 && e.textContent.trim() && e.getBoundingClientRect().height > 4).filter(e => { let a = e; while (a && a.id !== 'gmt-mystmt') { const c = getComputedStyle(a).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return false; a = a.parentElement; } return true; }).length; return { bg: s.backgroundColor, w: Math.round(b.width), bad, close: !!box.querySelector('#stmt-close,[data-stmt-close],button[aria-label*="إغلاق"],button[title*="إغلاق"]') }; });
  ok(r && r.bg === 'rgb(255, 255, 255)' && r.w > 300 && r.bad === 0, 'الكشف كلّه على بطاقة بيضا: ' + JSON.stringify(r));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  ok(await pg.evaluate(() => typeof document.querySelector('#stmt-print').onclick === 'function'), 'زرّ الطباعة مربوط');
  await pg.goBack({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(700);
  ok(/pos\.html/.test(pg.url()) && !await pg.evaluate(() => !!document.getElementById('gmt-mystmt')), 'الرجوع بيسكّر الكشف وبتضلّ بنقطة البيع');
  await open(); await pg.evaluate(() => { const b = [...document.querySelectorAll('#gmt-mystmt button')].find(x => /✕|إغلاق|^\s*رجوع/.test(x.textContent + (x.title || '') + (x.getAttribute('aria-label') || ''))); b && b.click(); }); await pg.waitForTimeout(600);
  ok(!await pg.evaluate(() => !!document.getElementById('gmt-mystmt')), 'زرّ «رجوع» بيسكّره');
  const real = errs.filter(e => !/status of (4\d\d|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
