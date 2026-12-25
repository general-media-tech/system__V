// (HOME-F07 · seq 2683 · 2689) دليل كلّ أزرار نقطة البيع: شو بيعمل ووينه · بيأشّر على الزرّ الحقيقي · وزرّ جديد بالقائمة بلا شرح بيوقع هون
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]].filter(x => !process.env.W || x[0] === +process.env.W)) {
    const W = w + '', o = await H.open('pos.html', { init: H.STAFF_INIT, w, h, mobile, wait: 5500 }), pg = o.pg;
    const wide = await pg.evaluate(() => { const b = document.getElementById('gmt-btnguide-menu').getBoundingClientRect(); return b.width > 5 && b.height > 5; }); if (!wide) await pg.click('#hdr-more-btn');
    await pg.click('button:has-text("كلّ زرّ: شو بيعمل ووينه")'); await pg.waitForSelector('#gmt-btnguide [data-bg-i]', { timeout: 9000 });
    const A = await pg.evaluate(() => { const vis = [...document.querySelectorAll('.hdr-more-item')].filter(e => e.style.display !== 'none'), R = GMTBtnGuide._S.flatMap(s => s.L.map(r => [s.k, r])); const hit = e => R.some(x => { try { return e.matches(x[1][2]); } catch (_) { return false; } });
      return { un: vis.filter(e => !hit(e)).map(e => e.outerHTML.slice(0, 160)), empty: GMTBtnGuide._rows().filter(x => !GMTBtnGuide._txt(x.r)).map(x => x.r[0]), gone: R.filter(x => !x[1][3] && !document.querySelector(x[1][2])).map(x => x[1][0]), n: GMTBtnGuide._rows().length, can: GMTBtnGuide._rows().filter(x => x.can).length }; });
    ok(!A.un.length, W + ': كلّ زرّ ظاهر بالقائمة ☰ إله سطر: ' + A.un.join(' || ')); ok(!A.gone.length, W + ': كلّ سطر زرّه موجود بالصفحة: ' + A.gone.join('، ')); ok(!A.empty.length && A.n > 60, W + ': كلّ سطر إله شرح (' + A.n + '، منهم ' + A.can + ' بينعرض مكانهم): ' + A.empty.join('، '));
    const b = await pg.evaluate(() => { const m = document.querySelector('#gmt-btnguide .gmt-modal-body'); return { over: m.scrollWidth - m.clientWidth, small: [...m.querySelectorAll('button')].filter(x => x.offsetHeight < 43.5).length }; }); ok(b.over <= 0 && !b.small, W + ': بلا زحلقة والأزرار مقاس اللمس'); if (SHOT) await pg.screenshot({ path: SHOT + '/bg' + w + '.png' });
    await pg.fill('[data-bg-q]', 'كفاله'); ok(await pg.evaluate(() => { const r = [...document.querySelectorAll('#gmt-btnguide .bgd-r b')].map(x => x.textContent); return r.includes('إنشاء كفالة') && r.length < 12; }), W + ': البحث «كفاله» بيلاقي «إنشاء كفالة»'); await pg.fill('[data-bg-q]', 'زززز'); ok(/ما لقينا زرّ/.test(await pg.innerText('[data-bg-l]')), W + ': بحث بلا نتيجة ⇒ بيقول شو يعمل');
    await pg.fill('[data-bg-q]', 'الأوردرات طلبات'); await pg.click('button:has-text("ورّيني وينه")'); await pg.waitForTimeout(900);
    const R = () => pg.evaluate(() => { const c = document.getElementById('gmt-bg-card'), r = document.getElementById('gmt-bg-ring'); if (!c) return null; const x = r.getBoundingClientRect(), k = c.getBoundingClientRect(); return { t: c.innerText, x: x.left + x.width / 2, y: x.top + x.height / 2, off: parseFloat(r.style.left) < -50, in: k.top >= 0 && k.bottom <= innerHeight + 1, hitLink: (() => { const e = document.querySelector('#orders-link').getBoundingClientRect(); return Math.abs(e.left + e.width / 2 - x.left - x.width / 2) < 4 && Math.abs(e.top + e.height / 2 - x.top - x.height / 2) < 4; })() }; });
    let r = await R(); ok(r && r.hitLink && r.in && /الأوردرات/.test(r.t), W + ': «ورّيني وينه» فتح القائمة وضوّى زرّ الأوردرات'); if (SHOT) await pg.screenshot({ path: SHOT + '/bgr' + w + '.png' });
    await pg.click('#gmt-bg-card button:has-text("خلص")'); ok(!(await R()), W + ': خلص ⇒ بيسكّر');
    /* الجولة كلّها: كلّ خطوة إلها بطاقة جوّا الشاشة، وأغلبها بيضوّي زرّ حقيقي */
    await pg.evaluate(() => { const p = allProducts[0]; addToCartFromDetail(p.id); }); const c0 = await pg.evaluate(() => JSON.stringify(cart)), v0 = await pg.evaluate(() => (document.querySelector('.view.active') || {}).id);
    await pg.evaluate(() => GMTBtnGuide.tour()); await pg.waitForTimeout(700); let steps = 0, off = [], out = 0;
    for (;;) { r = await R(); if (!r) break; steps++; if (r.off) off.push(r.t.split('\n')[0]); if (!r.in) out++; if (!(await pg.$('#gmt-bg-card [data-bg="1"]'))) break; await pg.click('#gmt-bg-card [data-bg="1"]'); await pg.waitForFunction(k => ((document.querySelector('#gmt-bg-card .f span') || {}).textContent || '').startsWith((k + 1) + ' '), steps, { timeout: 5000, polling: 40 }); }
    ok(steps === A.can && !out, W + ': الجولة مشيت ' + steps + ' خطوة من ' + A.can + ' والبطاقة دايماً ظاهرة'); const must = await pg.evaluate(() => GMTBtnGuide._rows().filter(x => x.can && !x.r[3]).map(x => x.r[0])); ok(!off.filter(x => must.includes(x)).length, W + ': كلّ زرّ «دايماً موجود» انضوّى: ' + off.filter(x => must.includes(x)).join('، '));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); ok(!(await R()) && await pg.evaluate(() => JSON.stringify(cart)) === c0 && await pg.evaluate(() => (document.querySelector('.view.active') || {}).id) === v0, W + ': Esc ⇒ رجع لمحلّه والسلّة ما تغيّرت');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  ok(!((await H.call('/__dump', undefined, 'GET')).invoices || []).length, 'ولا فاتورة انحفظت');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
