// CRIT-F11 (seq 2857): القاعدة وقفت لحظة (57014) ⇒ القراءة تنعاد لحالها بلا إنذار · فشلت ٣ مرّات ⇒ إنذار واحد · الكتابة وrpc وباقي الأخطاء ما بتنعاد
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const { browser, pg } = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 2500 });
  const hit = {}, plan = { a: 1, b: 9, c: 9, d: 9, e: 9 }, code = { d: '42703' };
  await pg.route(/zzretry=/, r => { const k = r.request().url().match(/zzretry=(\w)/)[1]; hit[k] = (hit[k] || 0) + 1; const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (r.request().method() === 'OPTIONS') { hit[k]--; return r.fulfill({ status: 200, headers: cors }); }
    return hit[k] <= plan[k] ? r.fulfill({ status: 500, headers: cors, contentType: 'application/json', body: JSON.stringify({ code: code[k] || '57014', message: 'canceling statement due to statement timeout' }) }) : r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '[{"id":1}]' }); });
  const R = await pg.evaluate(async () => {
    const U = GMT_DB.MAIN.url + '/rest/v1/', cnt = () => GMTBug.list().filter(x => /57014/.test(JSON.stringify(x))).length;
    const go = async (k, p, i) => { const r = await fetch(U + p + 'zzretry=' + k, i), t = await r.text(); return { s: r.status, t: t.slice(0, 12), bugs: cnt() }; };
    const a = await go('a', 'products?select=*&'), b = await go('b', 'products?select=id&'), [c, d, e] = await Promise.all([go('c', 'gmt_audit?', { method: 'POST', body: '{}' }), go('d', 'products?select=x&'), go('e', 'rpc/some_fn?')]); return { a, b, c, d, e };
  });
  ok(R.a.s === 200 && hit.a === 2 && !R.a.bugs, 'فشلت مرّة ⇒ انعادت ونجحت بلا ما ينسجّل خطأ: ' + JSON.stringify(R.a) + ' ×' + hit.a);
  ok(R.b.s === 500 && hit.b === 3 && R.b.bugs === 1, 'ضلّت واقفة ⇒ ٣ محاولات وبعدها إنذار واحد: ×' + hit.b + ' ' + JSON.stringify(R.b));
  ok(hit.c === 1, 'الكتابة ما بتنعاد: ×' + hit.c); ok(hit.d === 1, 'خطأ تاني (عمود غلط) ما بينعاد: ×' + hit.d); ok(hit.e === 1, 'rpc ما بتنعاد: ×' + hit.e);
  await browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
