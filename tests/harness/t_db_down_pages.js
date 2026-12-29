// (seq 2788) القاعدة واقفة (402): شاشات الإدارة بتعرض آخر بيانات محفوظة عالجهاز مع شريط واضح · حساب تاني ما بيشوفها · ورجعت القاعدة ⇒ بيانات حيّة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/invoices', [{ inv_number: '#ظاهرة-9', branch_key: 'daraa', branch_name: 'درعا', total: 77, created_at: new Date().toISOString(), customer_name: 'زبون فاتورة ظاهر' }]);
  for (const f of ['admin_pos.html', 'sales_log.html', 'home.html']) {
    const o = await H.open(f, { init: H.ADMIN_INIT, w: 1280, h: 900, wait: 7000 }), pg = o.pg, txt = () => pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')), a = await txt(), c = s => (s.match(/ظاهرة-9|زبون فاتورة ظاهر|\b77\b/g) || []).length; let down = true;
    await o.ctx.route(/\/(rest|functions|storage)\/v1\//, x => down ? x.fulfill({ status: 402, contentType: 'application/json', body: '{"message":"exceed_quota"}' }) : x.fallback());
    await pg.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });   /* النشرة الجديدة بتمحي الكاشات (sw.js) ⇒ النسخة المحفوظة لازم تضلّ */
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(8000); const b = await txt();
    ok(b.length > a.length * .75 && c(b) >= Math.min(1, c(a)) && /القاعدة واقفة مؤقّتاً/.test(b), `${f}: عادي ${a.length} حرف (${c(a)}) ⇐ واقفة ${b.length} (${c(b)}) + الشريط`);
    if (f === 'admin_pos.html') {
      const other = await pg.evaluate(async () => { const s = localStorage.getItem('gmt_session'); localStorage.setItem('gmt_session', s + 'x'); const r = await fetch(GMT_DB.MAIN.url + '/rest/v1/invoices?select=*').then(r => 'مفتوح', e => 'مسكّر'); localStorage.setItem('gmt_session', s); return r; }); ok(other === 'مسكّر', 'حساب تاني على نفس الجهاز ما بيشوف نسخة الأوّل');
      down = false; const dates = await pg.evaluate(async () => { const B = GMT_DB.MAIN.url + '/rest/v1/invoices?select=id&created_at=gte.', U = [B + '2026-12-01', B + new Date(Date.now() - 30 * 864e5 + 1234).toISOString()]; for (const u of U) await fetch(u).then(r => r.text()); await new Promise(r => setTimeout(r, 1500)); return U; }); down = true;
      const got = await pg.evaluate(async ([m]) => { const t = u => fetch(u).then(() => 1, () => 0), B = m.replace('2026-12-01', ''); return [await t(m), await t(B + '2026-11-01'), await t(B + '2026-12-01T21:00:00.000Z&created_at=lt.2026-12-31T21:00:00.000Z'), await t(B + new Date(Date.now() - 30 * 864e5 + 1234).toISOString())]; }, dates);
      ok(got.join() === '1,0,0,1', 'النسخة المحفوظة لنفس التاريخ بس: هالشهر ✓ · الشهر الماضي ما بياخد رقم هالشهر · «آخر ٣٠ يوم» بتزبط: ' + got);
      const adm = await pg.evaluate(async u => { const m = sessionStorage.getItem('gmt_admin_mode'); sessionStorage.setItem('gmt_admin_mode', m === '1' ? '0' : '1'); const r = await fetch(u).then(() => 1, () => 0); m === null ? sessionStorage.removeItem('gmt_admin_mode') : sessionStorage.setItem('gmt_admin_mode', m); return r; }, dates[0]); ok(adm === 0, 'نسخة الأدمن ما بتبيّن للموظّف على نفس الجهاز');
      const w = await pg.evaluate(() => fetch(GMT_DB.MAIN.url + '/rest/v1/invoices', { method: 'POST', body: '{}' }).then(() => 'انكتب', e => e.name)); ok(w === 'TypeError', 'الكتابة ما بتنخدع: ' + w);
      down = false; await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000); ok(!/القاعدة واقفة مؤقّتاً/.test(await txt()), 'رجعت القاعدة ⇐ الشريط راح');
    }
    await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
