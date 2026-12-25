// (STO-F98) صفحات الزبون عالموبايل: زرّ بحث التتبّع والكفالة كامل بالشاشة ٣٢٠/٣٦٠/٣٩٠ · «بحث» بالكيبورد بتشتغل · السيرفر واقف ⇐ بيقول وما بيقول «غير موجودة»
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const INIT = "try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()))}catch(e){}";
(async () => {
  await H.seed();
  await Promise.all(['track_order.html', 'search.html'].map(async f => {
    const { browser, pg } = await H.open(f, { init: INIT, w: 320, wait: 5000 });
    for (const w of [320, 360, 390]) { await pg.setViewportSize({ width: w, height: 800 }); await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => { const b = document.getElementById('searchBtn').getBoundingClientRect(), i = document.getElementById('searchInput').getBoundingClientRect(), p = document.getElementById('searchBtn').parentElement.getBoundingClientRect(); return [b.left >= p.left - 1, i.right <= p.right + 1, b.width >= 40, i.width >= 120]; }); ok(r.every(Boolean), f + ' ' + w + ': الزرّ والخانة كاملين جوّا الشاشة ' + r); }
    await pg.context().route('**/*.supabase.co/**', r => r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"down"}' }));
    await pg.fill('#searchInput', '0999111222'); await pg.press('#searchInput', 'Enter');
    const said = await pg.waitForFunction(() => /تعذّر (إتمام البحث|الاتصال)/.test(document.body.innerText), null, { timeout: 30000 }).then(() => 1, () => 0);
    ok(said, f + ': Enter بتبحث، والسيرفر واقف ⇐ «تعذّر» مو «غير موجودة»'); await browser.close();
  }));
  console.log(bad ? '❌ ' + bad : '✅ الكل'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
