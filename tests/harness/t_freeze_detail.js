// (STO-F112) «تفصيل تعليق»: تعليق طويل ⇒ سطر واحد بسببه بنفس السجلّ · بلا تعليق ⇒ ولا سطر · وحفظ إعدادات الطابعة مرّتين ورا بعض = كتابة وحدة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  for (const G of [['store.html', 'orders.html'], ['home.html', 'labels.html'], ['pos.html', 'admin_pos.html', 'inventory.html']]) await Promise.all(G.map(async P => {
    const o = await H.open(P, { init: P === 'store.html' ? '' : P === 'pos.html' ? H.STAFF_INIT : H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg; const L = () => pg.evaluate(() => GMTBug.list().filter(e => e.type === 'تفصيل تعليق').map(e => ({ sev: e.sev, d: JSON.parse(e.detail) })));
    ok((await L()).length === 0, P + ': بلا تعليق ⇒ بلا سطر');
    await pg.evaluate(() => { document.documentElement.classList.add('translated-rtl'); window.zz = function zBusy() { const t = performance.now(); while (performance.now() - t < 2900); }; setTimeout(zz, 50); }); await pg.waitForTimeout(6000);
    await pg.evaluate(() => { setTimeout(zz, 50); }); await pg.waitForTimeout(5500);
    const r = await L(); ok(r.length === 1 && r[0].sev === 'info' && r[0].d.ms >= 2500 && r[0].d.tr === 1 && r[0].d.dom > 100 && /TimerHandler/.test(r[0].d.top[0]), P + ': تعليقين بدقيقة ⇒ سطر واحد بسببه ' + JSON.stringify(r).slice(0, 260));
    ok(!/https?:|\?|0933|0944/.test(JSON.stringify(r)), P + ': بلا روابط ولا بيانات'); await o.browser.close();
  }));
  const o = await H.open('إعدادات_الأجهزة.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg; const W = []; pg.on('request', r => { if (r.method() === 'POST' && /gmt_settings\?on_conflict/.test(r.url()) && /print_config/.test(r.postData() || '')) W.push(r.postData()); });
  await pg.waitForTimeout(500); W.length = 0;
  await pg.evaluate(async () => { GMTPrint.addPrinter({ name: 'طابعة فحص' }); GMTPrint.save(); await new Promise(r => setTimeout(r, 2500)); });
  ok(W.length === 1 && /طابعة فحص/.test(W[0]), 'حفظين ورا بعض ⇒ كتابة وحدة فيها كلّ شي (' + W.length + ')'); W.length = 0;
  await pg.evaluate(async () => { GMTPrint.addPrinter({ name: 'طابعة تانية' }); await new Promise(r => setTimeout(r, 1500)); }); ok(W.length === 1 && /طابعة تانية/.test(W[0]) && /طابعة فحص/.test(W[0]) && !JSON.parse(await pg.evaluate(() => Object.keys(localStorage).filter(k => /_sync$/.test(k) && /print/.test(k)).map(k => localStorage[k])[0])).dirty, 'وتعديل جديد بعدها بينكتب عادي'); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
