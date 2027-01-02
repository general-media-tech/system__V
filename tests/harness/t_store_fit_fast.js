// (STO-F115) «ما يناسب جهازك»: الحساب على دفعات قصيرة وبيعطي نفس النتيجة، والمحفوظ ما بيخرب إذا حدا غيّر بالقائمة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 4000 }), pg = o.pg;
  const r = await pg.evaluate(async () => {
    await new Promise(k => { const s = document.createElement('script'); s.src = 'gmt-relnet.js'; s.onload = k; document.head.appendChild(s); });
    const cams = ['R8', 'R50', 'R10', '250D', '90D', 'M50'], L = []; let id = 1; const add = (name, a, b, compat) => L.push({ id: 'z' + id++, name, cat_main: a, cat_sub: b, compat: compat || '', price: 10, specs: {}, image_url: '' });
    cams.forEach(c => add('Canon EOS ' + c, 'الكاميرات', 'كاميرات كانون')); ['mini 4 pro', 'Neo', 'Avata 2', 'Air 3S'].forEach(d => { add('DJI ' + d, 'الدرونات', 'درونات'); add('بطارية DJI ' + d, 'الدرونات', 'ملحقات الدرون', 'DJI ' + d); });
    for (let i = 0; i < 500; i++) add((i % 2 ? 'بطارية LP-E17 ' : 'كفر سيليكون ') + cams[i % 6] + ' رقم ' + i, 'إكسسوارات الكاميرا', i % 2 ? 'بطاريات وشواحن' : 'كفرات', 'Canon EOS ' + cams[i % 6]);
    const A = L.map(x => Object.assign({}, x)), B = L.map(x => Object.assign({}, x)), sig = z => JSON.stringify(GMTRelNet.devices(z).map(d => [d.key, d.kind, d.n]));
    const direct = sig(A); let ticks = 0, T = setInterval(() => ticks++, 1); await GMTRelNet.prep(B); clearInterval(T); const t = performance.now(), after = sig(B), dt = performance.now() - t;
    const K = GMTCompatKB, c1 = K.codesOf ? K.codesOf('بطارية LP-E17') : null; if (c1) c1.push({ k: 'XX' }); const c2 = K.codesOf ? K.codesOf('بطارية LP-E17') : null;
    return { same: direct === after, len: JSON.parse(direct).length, ticks, dt, clean: !c2 || !c2.some(x => x.k === 'XX'), kinds: ['شاحن LC-E17', 'بطارية LP-E17', 'هود ES-68', null].map(x => K.kindOf(x)).join(), fits: [GMTKit.fitsCode('Canon EOS R8', ['r8']), GMTKit.fitsCode('Canon EOS R80', ['r8']), GMTKit.fitsCode(null, ['r8'])].join() };
  });
  ok(r.same && r.len >= 8, 'نفس الأجهزة ونفس الأعداد بالطريقتين (' + r.len + ')'); ok(r.dt < 150, 'بعد التحضير القائمة جاهزة فوراً (' + Math.round(r.dt) + ' مللي)');
  ok(r.clean, 'تغيير القائمة ما بيخرّب المحفوظ'); ok(r.kinds === 'charger,battery,hood,other', 'نوع القطعة: ' + r.kinds); ok(r.fits === 'true,false,false', 'R8 مو R80');
  await pg.evaluate(() => openFit('')); await pg.waitForSelector('#gmt-fit', { timeout: 15000 }).then(() => ok(true, 'الصفحة بتفتح')).catch(() => ok(false, 'الصفحة ما فتحت'));
  const E = o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
