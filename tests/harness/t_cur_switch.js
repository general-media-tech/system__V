// (INV-F92 · SH-F80 · سجلّ 3290/3294) الجرد: زرّ $/ل.س ظاهر دايماً بيرجّع للدولار · مشاركة الشبكة بالعملة المختارة · الرابط بيفتح بعملته والزائر بيبدّل
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await Promise.all([[390, true], [1366, false]].map(async ([w, mobile]) => {
    const { browser, pg } = await H.open('inventory.html', { w, h: 800, mobile, wait: 6000 }); await pg.evaluate(() => GMTFx.setDisp('syp')); await sleep(600);
    const b = pg.locator('.inv-curbar [data-fx-disp="usd"]:visible'); ok(await b.count() === 1, w + ': زرّ الدولار ظاهر بلا تحديد'); 
    const over = await pg.evaluate(() => { const r = document.querySelector('.inv-curbar .inv-cur').getBoundingClientRect(), i = document.getElementById('search-input').getBoundingClientRect(); return { l: r.left, r: r.right, iw: i.width }; }); ok(over.l >= 0 && over.r <= w && over.iw > 40, w + ': بمكانه والبحث باقي واسع ' + JSON.stringify(over));
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/inv_cur_' + w + '.png' });
    await b.click(); await sleep(500); ok(await pg.evaluate(() => GMTFx.disp() === 'usd' && !/S\.P/.test([...document.querySelectorAll('.price-cell')].map(x => x.innerText).join())), w + ': كبسة وحدة ⇐ رجع دولار');
    if (w === 390) {
      await pg.evaluate(async () => { await new Promise(r => { const s = document.createElement('script'); s.src = 'gmt-relnet.js'; s.onload = r; document.head.appendChild(s); }); window.__sh = []; Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { __sh.push(d); } });
        const A = { id: 'a', name: 'كاميرا Canon EOS R50', cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون', price: 800 }, B = { id: 'b', name: 'بطارية LP-E17 لكاميرا R50', cat_main: 'إكسسوارات الكاميرا', cat_sub: 'بطاريات وشواحن', compat: 'R50', price: 20 }; GMTRelNet.open(A, [A, B], {}); });
      await sleep(700); const P = () => pg.evaluate(() => document.querySelector('#gmt-relnet').innerText); const share = async c => { await pg.locator('[data-rn-share]').click(); await pg.locator('[data-rn-cur] [data-c="' + c + '"]').click(); await sleep(200); return pg.evaluate(() => __sh[__sh.length - 1].text); };
      if (process.env.SHOT) { await pg.locator('[data-rn-share]').click(); await pg.screenshot({ path: process.env.SHOT + '/rel_cur.png' }); await pg.locator('[data-rn-cur] [data-c="usd"]').click(); }
      const u = await share('usd'), s = await share('syp'); ok(/\$20/.test(u) && !/S\.P/.test(u), 'مشاركة بالدولار'); ok(/S\.P/.test(s) && !/\$/.test(s), 'مشاركة بالليرة ' + s.slice(-40));
      await pg.locator('#gmt-relnet [data-fx-disp="syp"]').click(); await sleep(400); ok(/S\.P/.test(await P()), 'العرض جوّا النافذة بيتبدّل مكانه');
      const l = await pg.evaluate(async () => { const o = { link: () => 'https://x/store.html?direct=1#fit=r50', cur: 'syp' }; GMTRelNet.share({ id: 'a', name: 'A' }, [], o); return __sh[__sh.length - 1].url; }); ok(l === 'https://x/store.html?direct=1&cur=syp#fit=r50', 'الرابط بيحمل العملة ' + l);
    }
    await browser.close();
  }));
  const s = await H.open('store.html?direct=1&cur=syp', { init: H.STAFF_INIT, w: 390, wait: 5000 }); ok(await s.pg.evaluate(() => storeCur() === 'syp' && GMTFx.disp() === 'usd'), 'رابط بالليرة ⇐ المتجر بالليرة بلا ما يغيّر إعداد الجهاز');
  await s.pg.evaluate(() => document.querySelector('[data-store-cur="usd"]').click()); ok(await s.pg.evaluate(() => storeCur() === 'usd'), 'الزائر بيبدّل بإيده'); await s.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
