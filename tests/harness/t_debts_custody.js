// (ADMIN-D01b · المالك seq 1178/1179 «في أشخاص بعطيهم معدّات … مثل الديون») كشف الشخص بالديون بيبيّن شو معه من أغراضنا، وزرّ لنفس لوحة الودائع
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const at = '2026-12-01T00:00:00Z';
  await H.call('/rest/v1/gmt_manual_debts', [{ id: 'c1', person_name: 'صفاء تجربة', phone: '0900000001', direction: 'owed_to_me', amount: 70, status: 'open', created_at: at }, { id: 'c2', person_name: 'سامر تجربة', phone: '0900000002', direction: 'owed_to_me', amount: 20, status: 'open', created_at: at }]);
  const it = (n, q, b) => [{ pid: 'x' + n, name: n, qty: q, back: b, sold: 0, held: true }], cu = (no, n, ph, st, items, log) => ({ no, kind: 'consign', holder_name: n, holder_phone: ph, branch_key: 'haleb', status: st, items, log: log || [], created_at: at });
  await H.call('/rest/v1/gmt_custody', [cu('CUS-0901', 'صفاء ت', '+963 900 000 001', 'open', it('كاميرا للتجربة', 3, 1), [{ act: 'open', purpose: 'loan', due: '2026-12-05' }]), cu('CUS-0902', 'صفاء تجربة', '0900000001', 'closed', it('ستاند مسكّر', 1, 1)), cu('CUS-0903', 'صفاء تجربة', '0900000099', 'open', it('فلاش شكّ', 1, 0))]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  try {
    await pg.evaluate(() => switchTab('debts', 'fin')); await pg.waitForSelector('[data-gd-cupanel]', { timeout: 8000 });
    const open = n => pg.evaluate(n => { const o = document.getElementById('gdebt-ov'); if (o) o.remove(); [...document.querySelectorAll('[data-gd-person]')].find(a => a.textContent.includes(n)).click(); }, n);
    await open('صفاء'); await pg.waitForSelector('[data-gd-cu-n]', { timeout: 8000 });
    const a = await pg.evaluate(() => { const e = document.querySelector('[data-gd-custody]'), b = document.getElementById('gdebt-ov'); return { n: e.querySelector('[data-gd-cu-n]').dataset.gdCuN, t: e.innerText, maybe: (e.querySelector('[data-gd-cu-maybe]') || {}).innerText || '', w: document.documentElement.scrollWidth - innerWidth }; });
    ok(a.n === '2' && /كاميرا للتجربة × 2/.test(a.t) && /فات موعدها/.test(a.t), 'معه ٢ (٣ ناقص ١ رجعت) والمطابقة بالهاتف ولو الاسم مكتوب غير، والموعد الفايت باين: ' + a.t.replace(/\s+/g, ' ').slice(0, 160));
    ok(/فلاش شكّ/.test(a.maybe) && !/ستاند مسكّر/.test(a.t), 'نفس الاسم برقم تاني ⇒ «احتمال» ومو محسوبة · والمسكّرة ما بتطلع'); ok(a.w <= 1, 'بلا شي برّا شاشة الهاتف');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    await pg.click('[data-gd-cu="CUS-0901"]'); await pg.waitForFunction(() => /CUS-0901/.test([...document.querySelectorAll('[data-gmt-modal]')].filter(x => x.id !== 'gdebt-ov').map(x => x.innerText).join(' ')), null, { timeout: 8000 }).then(() => ok(true, '«فتح» ⇒ فاتورة الإعارة نفسها'), () => ok(false, '«فتح» ⇒ فاتورة الإعارة نفسها'));
    await pg.reload(); await pg.waitForTimeout(6000); await pg.evaluate(() => switchTab('debts', 'fin')); await pg.waitForSelector('[data-gd-cupanel]', { timeout: 8000 });
    await open('سامر'); await pg.waitForTimeout(1500); ok(await pg.evaluate(() => document.querySelector('[data-gd-custody]').innerText.trim() === ''), 'شخص ما معه شي ⇒ ما في سطر زيادة');
    await pg.evaluate(() => document.getElementById('gdebt-ov').remove()); await pg.click('[data-gd-cupanel]'); await pg.waitForSelector('[data-cu-tabs]', { timeout: 8000 }); await pg.waitForTimeout(800);
    ok(await pg.evaluate(() => /صفاء/.test(document.querySelector('[data-cu-tabs]').parentElement.innerText)), 'زرّ «أغراضنا عند ناس» ⇒ لوحة الودائع الموجودة، مو لوحة تانية');
    const e2 = errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)); ok(!e2.length, 'بلا أخطاء JS ' + e2.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
