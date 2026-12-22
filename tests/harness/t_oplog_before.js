// (SH-F10) السجلّ بيعرف «شو كان قبل» لأيّ تعديل ما إله نسخة بالصفحة — بلا ما يأخّر الحفظ ولا يكتب «قبل» غلط ولا يضيّع السطر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (c) pass++; else fails++; };
const audit = async () => ((await H.call('/__dump', undefined, 'GET')).gmt_audit || []);
const J = x => { try { return JSON.parse(x); } catch (_) { return x; } };
(async () => {
  await H.seed();
  const P = (await H.call('/__dump', undefined, 'GET')).products, A = P[0], B = P[1];
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5000 });
  const patch = (id, body) => pg.evaluate(async ([id, body]) => { const d = GMT_DB.MAIN, t = performance.now(); const r = await fetch(d.url + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { ok: r.ok, ms: performance.now() - t }; }, [id, body]);
  const last = async id => { await pg.evaluate(() => GMTOpLog.flush()); await pg.waitForTimeout(400); return (await audit()).filter(x => x.entity === 'products' && String(x.entity_id) === String(id)).pop(); };
  /* نمسك قراءة «قبل» من الشبكة: عاديّة · بطيئة · فاشلة · متأخّرة عن الحفظ */
  let mode = 'normal', gets = 0;
  await pg.route(/\/rest\/v1\/products\?id=eq\.[^&]+&select=[^&]+&limit=1$/, async r => {
    gets++;
    if (mode === 'fail') return r.abort();
    if (mode === 'slow') { await new Promise(z => setTimeout(z, 2500)); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ cost_price: 1, name: 'x' }]) }).catch(() => {}); }
    if (mode === 'hang') return;
    if (mode === 'after') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ cost_price: '61.50', name: A.name }]) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ cost_price: 40, name: A.name }]) });
  });
  let s = await patch(A.id, { cost_price: 55 }), r = await last(A.id);
  ok(s.ok && gets === 1 && Number(J(r.old_value).cost_price) === 40 && Number(J(r.new_value).cost_price) === 55, 'كلفة منتج: قبل 40 ← بعد 55 · ' + (r && r.old_value));
  ok(r.entity_name === A.name, 'السطر باسم المنتج مو «منتج» · ' + r.entity_name);
  mode = 'slow'; s = await patch(A.id, { cost_price: 56 });
  ok(s.ok && s.ms < 1500, 'القراءة البطيئة ما بتأخّر الحفظ (' + Math.round(s.ms) + 'ms)');
  r = await last(A.id); ok(Number(J(r.new_value).cost_price) === 56 && Number(J(r.old_value).cost_price) === 1, 'وبيوصل «قبل» لمّا تجهز');
  mode = 'fail'; s = await patch(A.id, { cost_price: 57 }); r = await last(A.id);
  ok(s.ok && Number(J(r.new_value).cost_price) === 57 && !r.old_value, 'القراءة فشلت ⇒ الحفظ والسطر سالمين (بلا «قبل»)');
  mode = 'after'; await patch(A.id, { cost_price: 61.5 }); r = await last(A.id);
  ok(Number(J(r.new_value).cost_price) === 61.5 && !r.old_value, 'القراءة وصلت بعد الحفظ (نفس الجديد) ⇒ ما منكتب «قبل» غلط');
  /* إغلاق الصفحة والقراءة لسا ما رجعت: السطر ما بيضيع */
  mode = 'hang'; await patch(B.id, { cost_price: 77 });
  await pg.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await pg.waitForTimeout(500);
  r = (await audit()).filter(x => x.entity === 'products' && String(x.entity_id) === String(B.id));
  ok(r.length === 1 && Number(J(r[0].new_value).cost_price) === 77, 'سكّرت الصفحة والقراءة معلّقة ⇒ السطر انكتب مرّة وحدة');
  /* حفظ جماعي: ما منضاعف الطلبات */
  mode = 'normal'; gets = 0;
  await pg.evaluate(async id => { const d = GMT_DB.MAIN; await Promise.all(Array.from({ length: 40 }, (_, i) => fetch(d.url + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ cost_price: 100 + i }) }))); }, B.id);
  ok(gets <= 12, '٤٠ حفظ سوا ⇒ ' + gets + ' قراءة بس');
  const E = errs.filter(x => !/ERR_FAILED|status of 400|gmt_telemetry/.test(x) /* قطعناها قصداً · فحص المكدّس __probe__ · منارة القياس عند pagehide المصطنع */); ok(!E.length, 'صفر أخطاء ' + E.slice(0, 2).join('|').slice(0, 200));
  await browser.close();
  console.log(`\nنجح ${pass} | فشل ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
