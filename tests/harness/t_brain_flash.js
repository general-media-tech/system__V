// (BRAIN-F33 · seq 2707) محادثة المالك عن الفلاشات: ١٤ من ألمانيا (٦ بالبريد · ٢ ما انشحنوا · ٦ بالتجميع) + النافذة والأسئلة الجاهزة
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const F = { category: 'الإضاءة › فلاشات', cat_main: 'الإضاءة' };
(async () => {
  await H.seed();
  await H.call('/rest/v1/inv_columns', [['germany', 'ألمانيا'], ['china', 'الصين']].map(([k, d]) => ({ key_name: k, display_name: d, is_branch: true })));
  const P = await H.call('/rest/v1/products', [{ name: 'Canon 430ex iiفلاش', brand: 'Canon', germany: 7, ...F }, { name: 'Canon Speedlite 430EX II — أوبن بوكس', brand: 'Canon', germany: 2, ...F }, { name: 'Yongnuo Speedlite YN560 II فلاش', brand: 'Yongnuo', germany: 3, ...F }, { name: 'Yongnuo Speedlite YN560 III فلاش', brand: 'Yongnuo', germany: 2, ...F },
    { name: 'Canon Speedlite Mini Stand ستاند فلاش صغير', brand: 'Canon', germany: 3, ...F }, { name: 'سوفت بوكس فلاش ثماني 20سم', china: 10, ...F }, { name: 'براكيت معدني V لفلاشين', china: 10, ...F }, { name: 'RF-550D فلاش ماكرو حلقي', china: 12, ...F }]);
  await H.call('/rest/v1/import_log', [{ id: 914, inv_number: 'EU-T-1', inv_type: 'germany', status: 'transit', supplier: 'أوروبا', items_snapshot: P.slice(0, 5).map(p => ({ id: p.id, name: p.name, qty: p.germany })) }]);
  const par = (title, status, q, k) => Array.from({ length: k || 1 }, (_, i) => ({ title: title + (i ? ' (' + i + ')' : ''), status, bought_at: '2026-12-2' + i, invoice_id: 914, items: q ? [{ qty: q, name: title }] : [] }));
  await H.call('/rest/v1/gmt_eu_parcels', [].concat(par('Canon Speedlite 430EX II', 'arrived', 1, 5), par('Canon Speedlite 430EX II جديد', 'arrived', 0), par('Canon Speedlite 430EX II بريد', 'transit', 1, 3), par('Yongnuo Speedlite YN560 II', 'transit', 1, 3), par('Yongnuo Speedlite YN560 III × 2', 'bought', 2)));
  await H.call('/rest/v1/gmt_ai_usage', [{ mode: 'question', model: 'm-a', tok_in: 1000, tok_out: 300, ms: 2000, ok: true }, { mode: 'understand', model: 'm-lite', tok_in: 300, tok_out: 50, ms: 700, ok: true }, { mode: 'question', ms: 300, ok: false, err: 'HTTP 429' }].map(x => ({ ...x, created_at: new Date().toISOString() })));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    let hitUrl = [], calls = [], say = 'المجموع 14 فلاش.';
    const o = await H.open('pos.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6000 }), pg = o.pg;
    await o.ctx.route('**/functions/v1/gmt-brain*', r => { hitUrl.push(r.request().url().split('/').pop()); const b = JSON.parse(r.request().postData() || '{}'); calls.push(b); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ answer: b.mode === 'understand' ? '{"intent":"unknown","confidence":0.1}' : say }) }); });
    await pg.evaluate(() => GMTBrain.open()); await pg.waitForSelector('#gb-in', { timeout: 9000 }); await pg.waitForTimeout(500);
    const box = () => pg.evaluate(() => { const c = document.querySelector('.gb-card').getBoundingClientRect(), g = document.querySelector('#gb-log').getBoundingClientRect(), k = document.querySelector('#gb-chips'); return { w: c.width, h: c.height, x: c.left, b: c.bottom, log: g.height / c.height, chips: k.getClientRects().length > 0, over: document.querySelector('.gb-card').scrollWidth - c.width, vw: innerWidth, vh: innerHeight }; });
    let b = await box(); if (SHOT) await pg.screenshot({ path: SHOT + '/br' + w + 'a.png' });
    ok(mobile ? b.w === b.vw && Math.abs(b.b - b.vh) < 1.5 : b.w <= 680 && b.b <= b.vh, w + ': النافذة زابطة ' + JSON.stringify(b)); ok(b.chips && b.log > 0.55, w + ': أوّل فتح: أسئلة قليلة والمحادثة أكتر من نصّ النافذة');
    const ask = async (q, ai) => { const k = await pg.evaluate(() => document.querySelectorAll('#gb-log > div').length); await pg.fill('#gb-in', q); await pg.click(ai ? '#gb-ai' : '#gb-send');
      await pg.waitForFunction(k => { const m = document.querySelectorAll('#gb-log > div'); return m.length >= k + 2 && !/جارٍ التفكير/.test(m[m.length - 1].innerText); }, k, { timeout: 25000 });
      const t = await pg.evaluate(() => { const m = document.querySelectorAll('#gb-log > div'); return m[m.length - 1].innerText.replace(/\s+/g, ' '); }); console.log('    «' + q + '» ⇐ ' + t.slice(0, 330)); return t; };
    let t = await ask('كم منتج في بالمانيا على الطريق'); ok(!/ما في منتج/.test(t) && /17/.test(t), w + ': «بالمانيا» بلد مو منتج');
    b = await box(); ok(!b.chips && b.log > 0.7, w + ': بلّشت المحادثة ⇒ الأسئلة الجاهزة اختفت ' + b.log.toFixed(2));
    calls = []; t = await ask('كم فلاش في بالمانيا على الطريق المجمل موفقه كانون كل شيء فلاش سواء يانجو او كانون', true);
    ok(/14/.test(t) && /البريد[^0-9]*6/.test(t) && /ما شحنهم: 2/.test(t) && /سوريا: 6/.test(t) && /YN560 III/.test(t) && !/Stand|RF-550/.test(t), w + ': المجموع ١٤ بمراحله، والـIII محسوبين، والستاند لأ'); ok(/المجموع 14 فلاش\./.test(t) && calls.some(c => c.mode !== 'understand' && /14/.test((c.context.liveData || {}).computedAnswer || '')), w + ': النموذج بيشرح فوق الحساب، والرقم المحسوب معه'); say = 'المجموع 99 فلاش.';
    t = await ask('واللي لساته ما وصل الى مستودعنا بالمانيا ؟', true); ok(/أوروبا: 8 /.test(t) && /14/.test(t), w + ': اللي ما وصل المستودع = ٨');
    t = await ask('طيب مجموع اللي وصل مستودع تجميع واللي ما وصل', true); ok(/أوروبا: 14 /.test(t), w + ': المجموع = ١٤');
    if (SHOT) await pg.screenshot({ path: SHOT + '/br' + w + 'b.png' });
    ok(!/99/.test(t), w + ': النموذج قال رقم غلط ⇒ ما بينعرض');
    ok(hitUrl.length && hitUrl.every(u => u === 'gmt-brain-chat'), w + ': المحادثة عالدالّة اللي بتقيس ' + [...new Set(hitUrl)]);
    await pg.click('#gb-more'); await pg.click('#gb-chips button:has-text("استهلاك الذكاء")'); await pg.waitForSelector('[data-gb-usage]', { timeout: 9000 }); const us = await pg.innerText('[data-gb-usage]'); ok(/نداءات للذكاء: 3/.test(us) && /ما ردّ: 1/.test(us) && /1,650/.test(us), w + ': الاستهلاك ' + us.replace(/\s+/g, ' ').slice(0, 160)); if (SHOT) await pg.screenshot({ path: SHOT + '/br' + w + 'u.png' });
    await pg.click('#gb-more'); ok((await box()).chips, w + ': الأسئلة بترجع من زرّها'); await pg.click('#gb-x'); await pg.waitForTimeout(300); ok(!(await pg.$('#gmt-brain-panel')), w + ': بتتسكّر');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
