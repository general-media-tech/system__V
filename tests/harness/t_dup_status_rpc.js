// (B1988) مركز القيادة «شو وصل للجلسات» بيقرا بـPOST rpc/gmt_cc_deliveries_status — قراءة مو كتابة ⇒ ما لازم «خطر ازدواج» (كانت ١٥ إنذار كاذب)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, w: 1100, h: 800, wait: 4000, mobile: false });
  const r = await pg.evaluate(async () => {
    const M = GMT_DB.MAIN, call = (name) => fetch(M.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }, body: '{"p_limit":80}' }).catch(() => 0);
    const count = () => { try { return GMTBug.list().filter(x => /خطر ازدواج|تكرّرت/.test(JSON.stringify(x))).length; } catch (e) { return -1; } };
    const b0 = count();
    for (const n of ['gmt_cc_deliveries_status', 'gmt_cc_accounts_list', 'gmt_usage', 'gmt_tracking_health']) { await call(n); await call(n); }
    for (const n of ['gmt_customer_coupons', 'gmt_track_order']) { await call(n); await call(n); }
    const up = () => fetch(M.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: { apikey: M.key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: '{"key":"t_dup","value":"1"}' }).catch(() => 0); await up(); await up();   /* نفس المفتاح ⇒ نفس السطر */
    const a1 = count();
    await call('some_write_rpc'); await call('some_write_rpc');
    const a2 = count();
    return { b0, a1, a2 };
  });
  ok(r.b0 >= 0, 'GMTBug.list متاح (' + JSON.stringify(r) + ')');
  ok(r.a1 === r.b0, 'تكرار قراءة الحالة خلال ثانيتين ما بيعدّ ازدواج');
  ok(r.a2 > r.a1, 'كتابة حقيقية متكرّرة لسّا بتنكشف (الحارس شغّال)');
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
