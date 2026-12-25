// (seq 2788) القاعدة واقفة (402): شاشات الإدارة بتعرض آخر بيانات محفوظة عالجهاز مع شريط واضح · حساب تاني ما بيشوفها · ورجعت القاعدة ⇒ بيانات حيّة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/invoices', [{ inv_number: '#ظاهرة-9', branch_key: 'daraa', branch_name: 'درعا', total: 77, created_at: new Date().toISOString(), customer_name: 'زبون فاتورة ظاهر' }]);
  for (const f of ['admin_pos.html', 'sales_log.html', 'home.html']) {
    const o = await H.open(f, { init: H.ADMIN_INIT, w: 1280, h: 900, wait: 7000 }), pg = o.pg, txt = () => pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')), a = await txt(), c = s => (s.match(/ظاهرة-9|زبون فاتورة ظاهر|\b77\b/g) || []).length; let down = true;
    await o.ctx.route(/\/(rest|functions|storage)\/v1\//, x => down ? x.fulfill({ status: 402, contentType: 'application/json', body: '{"message":"exceed_quota"}' }) : x.fallback());
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(8000); const b = await txt();
    ok(b.length > a.length * .75 && c(b) >= Math.min(1, c(a)) && /القاعدة واقفة مؤقّتاً/.test(b), `${f}: عادي ${a.length} حرف (${c(a)}) ⇐ واقفة ${b.length} (${c(b)}) + الشريط`);
    if (f === 'admin_pos.html') {
      const other = await pg.evaluate(async () => { const s = localStorage.getItem('gmt_session'); localStorage.setItem('gmt_session', s + 'x'); const r = await fetch(GMT_DB.MAIN.url + '/rest/v1/invoices?select=*').then(r => 'مفتوح', e => 'مسكّر'); localStorage.setItem('gmt_session', s); return r; }); ok(other === 'مسكّر', 'حساب تاني على نفس الجهاز ما بيشوف نسخة الأوّل');
      const w = await pg.evaluate(() => fetch(GMT_DB.MAIN.url + '/rest/v1/invoices', { method: 'POST', body: '{}' }).then(() => 'انكتب', e => e.name)); ok(w === 'TypeError', 'الكتابة ما بتنخدع: ' + w);
      down = false; await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000); ok(!/القاعدة واقفة مؤقّتاً/.test(await txt()), 'رجعت القاعدة ⇐ الشريط راح');
    }
    await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
