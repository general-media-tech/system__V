// (LNS-F51 · seq 2660) العقل بنقطة البيع: الموظّف ما بينزّله إلا لمّا يكبس · الأدمن متل قبل · بلا نت رسالة واضحة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const run = async (init, who) => {
    const o = await H.open('pos.html', { init, w: 390, h: 850, mobile: true, wait: 4500 }), pg = o.pg, got = () => pg.evaluate(() => performance.getEntriesByType('resource').some(r => /gmt-brain\.js/.test(r.name)));
    ok(await got() === (who === 'أدمن'), who + (who === 'أدمن' ? ': نزل لحاله' : ': ما نزل')); ok(await pg.locator('#gmt-brain-btn').count() === 1, who + ': زرّ واحد للعقل');
    if (who !== 'أدمن') {
      await pg.route('**/gmt-brain.js**', r => r.abort()); await pg.evaluate(() => { window.__t = []; const f = GMTUI && GMTUI.toast; if (f) GMTUI.toast = function (t) { __t.push(t); return f.apply(this, arguments); }; const s = window.showToast; window.showToast = function (t) { __t.push(t); return s && s.apply(this, arguments); }; return GMTBrain.open(); });
      ok((await pg.evaluate(() => __t.join())).includes('ما قدرت افتح عقل النظام'), who + ': بلا نت ⇐ رسالة'); await pg.unroute('**/gmt-brain.js**');
      await pg.evaluate(() => { setTimeout(() => { throw new Error('خطأ قبل العقل'); }, 0); }); await pg.waitForTimeout(100);
      await pg.evaluate(() => scAskBrain('وين الكاميرا؟')); await pg.waitForSelector('#gb-in', { timeout: 6000 }); await pg.waitForTimeout(200); ok(await pg.inputValue('#gb-in') === 'وين الكاميرا؟', who + ': كبسة ⇐ انفتح والسؤال جواه'); ok(await pg.evaluate(() => !GMTBrain.__lazy && __gmtBrainEarly.some(x => /خطأ قبل العقل/.test(x))), who + ': الأخطاء السابقة واصلة للعقل');
    }
    const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_|خطأ قبل العقل/.test(x)); ok(!e.length, who + ': بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  };
  await Promise.all([run(H.STAFF_INIT, 'موظّف'), run(H.ADMIN_INIT, 'أدمن')]);
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
