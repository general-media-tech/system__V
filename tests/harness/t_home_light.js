// HOME-F12: الرئيسية ما بتكرّر نفس الطلب · «ينتظرك الآن» مرّة وحدة وبنفس الترتيب · حفظ إعداد ⇒ القراءة بعده جديدة حتى لو في تحميل قديم معلّق
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_settings', [{ key: 'eur_usd_market', value: JSON.stringify({ rate: 1.17, date: '2026-12-25', at: new Date().toISOString() }) }]);
  const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 9000 }), pg = o.pg; const L = []; pg.on('request', q => { if (q.method() !== 'OPTIONS' && /rest\/v1/.test(q.url())) L.push(decodeURIComponent(q.url()).replace(/.*rest\/v1\//, '')); });
  await pg.reload(); await pg.waitForTimeout(9000); const c = re => L.filter(u => re.test(u)).length;
  ok(c(/^branch_stock_transfers\?select=id&limit=1&status=neq\.received/) === 1, '«ينتظرك الآن» بتنحسب مرّة وحدة: ' + c(/^branch_stock_transfers\?select=id&limit=1&status=neq\.received/)); const st = c(/^gmt_settings\?select=key,value&key=not\.like/); ok(st === 0, 'جدول الإعدادات كلّه ما بينطلب: ' + st + ' (كانت ٢–٦)');
  ok(c(/^gmt_users\?approved=is\.false&select=id,display_name/) === 1 && c(/^gmt_settings\?key=like\.user_pending_/) === 1, 'الناطرين موافقة: مرّة وحدة');
  ok(await pg.evaluate(async () => { const a = GMTAccount.pendingUsers(), b = GMTAccount.pendingUsers(); await a; return a === b && GMTAccount.pendingUsers() !== a; }), 'وبعد ما يخلص القراءة جديدة');
  const r = await pg.evaluate(async () => {
    const a = GMTNotify.collect(), b = GMTNotify.collect(), same = a === b, R = await a, again = GMTNotify.collect() !== a;
    const F = window.fetch; let hold, first = true; window.fetch = function (u, x) { const s = String(u); if (/key=eq\.zz_t/.test(s) && !(x && x.method && x.method !== 'GET') && first) { first = false; return F.apply(this, arguments).then(r => r.clone().text().then(t => new Promise(y => { hold = () => y(new Response(t, { status: 200 })); }))); } return F.apply(this, arguments); };
    const old = GMTEndpoint.settingFresh('zz_t'); await new Promise(y => setTimeout(y, 500)); const w = await GMTEndpoint.setSetting('zz_t', 'جديد'), f = await GMTEndpoint.settingFresh('zz_t'); hold(); await old; const kept = GMTEndpoint.setting('zz_t'); window.fetch = F;
    return { same, again, order: R.every(x => x && x.item && x.item.id), n: R.length, w: w.system, f, kept };
  });
  ok(r.same && r.again && r.order && r.n > 5, 'حساب مشترك وقت الشغل، وجديد بعده، وكلّ البنود موجودة (' + r.n + ')'); ok(r.w === true && r.f === 'جديد' && r.kept === 'جديد', 'تحميل قديم معلّق ما بيغطّي على إعداد انحفظ بعده');
  const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
