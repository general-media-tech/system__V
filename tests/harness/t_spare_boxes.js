// (PUR-F43 · seq 2171/2187) مخزون الكراتين الاحتياطي: أدمن فقط + مكان + عدّاد + استيراد من الفواتير
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'EU-BOX-1', inv_type: 'germany', status: 'transit', supplier: 'م', total_amount: 10, cash_payment: 0, items_snapshot: [{ name: 'كرتونة 700D فارغة', qty: 2, unit_price: 0 }, { name: 'منتج عادي', qty: 1, unit_price: 5 }] }]);
  const a = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, h: 900, mobile: false, wait: 6500 });
  try {
    await a.pg.waitForFunction(() => { const b = document.getElementById('btn-po-boxes'); return b && b.style.display !== 'none'; }, null, { timeout: 12000 }).catch(() => {});
    ok(await a.pg.evaluate(() => { const b = document.getElementById('btn-po-boxes'); return !!b && b.style.display !== 'none'; }), 'زرّ «📦 كراتين» ظاهر للأدمن');
    await a.pg.evaluate(() => { GMTAsk.confirm = async () => true; GMTAsk.prompt = async (q, d) => /اسم/.test(q) ? 'كرتونة Canon 700D' : /العدد/.test(q) ? '3' : 'رفّ 2 / مستودع الصين'; });
    await a.pg.evaluate(() => GMTSpareBoxes.open()); await a.pg.waitForSelector('#gmt-spare-boxes [data-sb-add]', { timeout: 8000 });
    ok(await a.pg.evaluate(() => document.getElementById('gmt-spare-boxes').hasAttribute('data-gmt-modal')), 'النافذة بـdata-gmt-modal');
    await a.pg.evaluate(() => document.querySelector('[data-sb-add]').click()); await a.pg.waitForSelector('[data-sb-row]', { timeout: 8000 });
    ok(await a.pg.evaluate(() => /Canon 700D/.test(document.querySelector('[data-sb-row]').innerText) && /رفّ 2/.test(document.querySelector('[data-sb-row]').innerText) && document.querySelector('[data-sb-qty]').textContent === '3'), 'أُضيفت: الاسم + المكان + العدد ٣');
    await a.pg.evaluate(() => document.querySelector('[data-sb-dec]').click()); await a.pg.waitForFunction(() => document.querySelector('[data-sb-qty]').textContent !== '3', null, { timeout: 8000 }).catch(() => {});
    ok(await a.pg.evaluate(() => document.querySelector('[data-sb-qty]').textContent === '2'), 'زرّ − نقّص لـ٢');
    const saved = await H.call('/__dump', undefined, 'GET'); const row = (saved.gmt_settings || []).find(r => r.key === 'spare_boxes');
    ok(!!row && JSON.parse(row.value)[0].qty === 2, 'انحفظ بـgmt_settings.spare_boxes (العدد ٢)');
    await a.pg.evaluate(() => document.querySelector('[data-sb-imp]').click()); await a.pg.waitForTimeout(900);
    ok(await a.pg.evaluate(() => /كرتونة 700D فارغة/.test(document.getElementById('gmt-spare-boxes').innerText)), 'الاستيراد من الفواتير جاب «كرتونة 700D فارغة»');
    ok(a.errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + a.errs.slice(0, 2));
    /* (INV-F80 · seq 2910) أغراض المحل بأنواعها + اقتراح الغرض المعتاد بالعدّ */
    ok(await a.pg.evaluate(() => { const k = n => GMTSpareBoxes.kindOf({ name: n }); return k('كنزة سودا') === 'wear' && k('قفازات') === 'wear' && k('علم شراعي') === 'flag' && k('آيباد') === 'dev' && k('قارئ باركود 2D') === 'dev' && k('كرتونة Canon') === 'box' && k('صندوق عرض أكريليك') === 'disp' && k('مقص') === 'other' && GMTSpareBoxes.kindOf({ name: 'مقص', kind: 'dev' }) === 'dev'; }), 'النوع بينعرف من الاسم، واللي بتختاره إنت بيغلب');
    await a.pg.click('[data-sb-count]'); await a.pg.selectOption('[data-sb-cb]', 'haleb'); await a.pg.click('[data-sb-us="علم شراعي"]'); await a.pg.fill('[data-sb-xq="0"]', '4');
    if (process.env.SHOT) await a.pg.screenshot({ path: process.env.SHOT });
    await a.pg.click('[data-sb-csave]'); await a.pg.waitForFunction(() => document.querySelector('#gmt-spare-boxes [data-sb-kind="flag"]'), null, { timeout: 8000 });
    if (process.env.SHOT) await a.pg.screenshot({ path: process.env.SHOT.replace('.png', '-l.png') });
    ok(await a.pg.evaluate(() => { const d = document.querySelector('[data-sb-dist]').innerText.replace(/\s+/g, ' '); document.querySelector('[data-sb-f="haleb"]').click(); const n = document.querySelectorAll('[data-sb-row]').length; document.querySelector('[data-sb-f="*"]').click(); return /الكلّ 8/.test(d) && /حلب 4/.test(d) && /بلا فرع 2/.test(d) && /بالطريق 2/.test(d) && n === 1; }), 'التوزيع على الفروع، وضغطة الفرع بتعرض أغراضه بس');
    { const F0 = JSON.parse((await H.call('/rest/v1/gmt_settings?key=eq.spare_boxes', undefined, 'GET'))[0].value).find(x => x.name === 'علم شراعي'); ok(F0 && F0.qty === 4 && F0.branch === 'haleb' && F0.kind === 'flag', 'انعدّ «علم شراعي» لحلب بنوعه: ' + JSON.stringify(F0)); }
    /* (A1936) العدد كتابةً · جهاز تاني · قراءة فاشلة ما بتمسح · من الجرد */
    const box = async () => JSON.parse((await H.call('/rest/v1/gmt_settings?key=eq.spare_boxes', undefined, 'GET'))[0].value);
    const cur = await box(); await H.call('/rest/v1/gmt_settings?key=eq.spare_boxes', { value: JSON.stringify(cur.concat([{ name: 'كرتونة من جهاز تاني', qty: 5, src: 'مصدر' }])) }, 'PATCH');
    await a.pg.evaluate(() => { GMTAsk.prompt = async () => '١٥٠'; document.querySelector('[data-sb-qty]').click(); }); await a.pg.waitForTimeout(900);
    const l2 = await box(); ok(l2[0].qty === 150 && l2.some(x => x.name === 'كرتونة من جهاز تاني' && x.src === 'مصدر'), 'كتابة العدد (١٥٠) بتحفظ وما بتمسح كرتونة انضافت من جهاز تاني');
    await a.pg.evaluate(() => { const b = document.querySelector('[data-sb-inc]'); for (let i = 0; i < 4; i++) b.click(); }); await a.pg.waitForTimeout(1500);
    ok((await box())[0].qty === 154, 'أربع ضغطات سريعة + ⇐ كلّهن انحسبوا');
    await a.pg.route(/gmt_settings/, r => r.abort()); await a.pg.evaluate(() => { document.getElementById('gmt-spare-boxes').remove(); return GMTSpareBoxes.open(); });
    ok(!(await a.pg.$('#gmt-spare-boxes')) && (await box()).length === l2.length, 'النت مقطوع ⇐ ما بتفتح فاضية وما بينمسح شي'); await a.pg.unroute(/gmt_settings/);
    const v = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
    await v.pg.waitForFunction(() => window.GMTSpareBoxes && [...document.querySelectorAll('[data-boxes-btn]')].every(b => b.style.display !== 'none'), null, { timeout: 25000 });
    await v.pg.evaluate(() => GMTSpareBoxes.open()); await v.pg.waitForSelector('#gmt-spare-boxes [data-sb-row]'); await v.pg.click('#gmt-spare-boxes [data-sb-inc]'); await v.pg.waitForTimeout(900);
    ok((await box())[0].qty === 155, 'من الجرد: الزرّ ظاهر للأدمن، بيفتح وبيحفظ');
    ok(await v.pg.evaluate(() => { const b = document.querySelector('[data-sb-add]').getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!(e && e.closest('[data-sb-add]')); }), 'زرّ الإضافة مو مغطّى بشريط الجرد السفلي');
    if (process.env.SHOT2) await v.pg.screenshot({ path: process.env.SHOT2 }); await v.browser.close();
    const s = await H.open('purchase.html', { init: H.STAFF_INIT, w: 1200, h: 900, mobile: false, wait: 5000 });
    await s.pg.waitForTimeout(2500);
    ok(await s.pg.evaluate(() => { const b = document.getElementById('btn-po-boxes'); return !b || b.style.display === 'none'; }), 'الموظّف ما بيشوف الزرّ');
    await s.browser.close();
  } finally { await a.browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
