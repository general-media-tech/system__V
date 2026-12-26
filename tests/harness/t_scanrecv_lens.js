// (seq 2475) الاستلام بالتصوير: زرّ العدسة بيفتح فعلاً · أصناف الفاتورة بس (ولو بالعبور) · العدد · القياسات بنفس الصورة · «ما لقيتها» · القطعة الغريبة
// (seq 2476) صناديق/حوامل العرض بالفاتورة ⇐ مستودع الكراتين مرّة وحدة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const E = errs => errs.filter(e => !/favicon|ERR_|404|400|406|status of 50|Failed to load resource/i.test(e));
const boxes = async () => { const r = await H.call('/rest/v1/gmt_settings?key=eq.spare_boxes', undefined, 'GET'); return r[0] ? JSON.parse(r[0].value) : []; };
(async () => {
  await H.seed(); await H.call('/__opts', { transit_trigger: true });
  const im = H.BASE + '/img/products/shixin2/z3.jpg';
  const P = await H.call('/rest/v1/products', [
    { name: 'فلتر UV 49mm', barcode: 'LR-49', price: 5, china: 4, image_url: im }, { name: 'فلتر UV 52mm', barcode: 'LR-52', price: 5, china: 6, image_url: im },
    { name: 'مايك لاسلكي', barcode: 'LR-MIC', price: 20, china: 3, image_url: H.BASE + '/img/products/shixin2/z95.jpg' }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'spare_boxes', value: JSON.stringify([{ id: 'x', name: 'كرتونة Neo 2', qty: 2, branch: 'daraa', place: 'رفّ 1' }]) }]);
  await H.call('/rest/v1/import_log', [{ id: 961, inv_number: 'CN-LENS-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 50, cash_payment: 0, transferred: false,
    items_snapshot: P.map((p, i) => ({ id: p.id, name: p.name, barcode: p.barcode, image_url: p.image_url, qty: [4, 6, 3][i], unit_price: 2 })).concat([{ name: 'صندوق عرض أكريليك 10سم', qty: 10, unit_price: 1, asset: true }, { name: 'قارئ باركود 2D', qty: 5, unit_price: 1, asset: true }]) }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_blind_recv','0')}catch(e){}", w: 390, h: 820, mobile: true, wait: 7000 });
  const t = ms => pg.waitForTimeout(ms), mv = () => pg.evaluate(() => [...document.querySelectorAll('#arr-body [data-mv]')].map(i => i.value).join());
  await pg.evaluate(() => { window.__conf = []; GMTAsk.confirm = async m => { __conf.push(m); return true; }; });
  await pg.evaluate(() => markArrived('961')); await pg.waitForSelector('#gmt-arrival-ov [data-sr-start]', { timeout: 15000 });
  if (await pg.evaluate(() => !document.querySelector('[data-sr-lens]').offsetParent)) await pg.click('[data-sr-start]');
  ok(await pg.evaluate(() => { const x = document.querySelector('[data-arr-nonstock]').textContent; return /لأغراض المحل بعد الترحيل:/.test(x) && /قارئ/.test(x) && /صندوق عرض/.test(x); }), 'اللي مو للبيع (القارئ والصندوق) بينضاف لأغراض المحل');
  ok(await pg.evaluate(() => !window.GMTLens), 'العدسة مو محمَّلة سلفاً (نفس وضع المالك)');
  await pg.click('[data-sr-lens]'); await pg.waitForSelector('#gmt-lens [data-sr-none]', { timeout: 20000 }).catch(() => {});
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-lens [data-sr-none]')), 'الزرّ فتح العدسة + «ما لقيتها»');
  const top = await pg.evaluate(() => { const b = document.querySelector('[data-sr-none]'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b; });
  ok(top, 'الزرّ فوق نافذة الاستلام وبينضغط'); await pg.click('[data-sr-none]'); await pg.waitForSelector('[data-sr-q] [data-i]');
  ok(await pg.evaluate(() => !document.getElementById('gmt-lens') && document.querySelectorAll('[data-sr-q] [data-i]').length === 3), 'يدوي: أصناف الفاتورة التلاتة بس');
  await pg.fill('[data-sr-q] [data-f]', 'مايك'); ok(await pg.evaluate(() => document.querySelectorAll('[data-sr-q] [data-i]').length === 1), 'التفتيش بالاسم');
  await pg.click('[data-sr-q] [data-i]'); await pg.fill('[data-sr-q] [data-n]', '٢'); await pg.click('[data-sr-q] [data-fin]');
  ok(await mv() === '0,0,2', 'العدد بأرقام عربية: ' + await mv());
  /* اختيار من العدسة (نتيجة مصطنعة) */
  await pg.evaluate(() => { window.__L = GMTLens.open; GMTLens.open = o => { window.__o = o; }; }); await pg.click('[data-sr-lens]');
  ok(await pg.evaluate(() => { const l = __o.products(); return __o.includeTransit === true && l.length === 3 && l.every(p => p.id && p.name && p.image_url); }), 'العدسة بتفتّش بأصناف الفاتورة، ولو لسّاتها بالطريق');
  await pg.evaluate(() => __o.onPick(__o.products()[0])); await pg.waitForSelector('[data-sr-q] [data-w]');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-sr-q] [data-w]').length === 2), 'نفس الصورة لقياسين ⇐ بيسأل أيّ قياس');
  await pg.evaluate(() => [...document.querySelectorAll('[data-sr-q] [data-w]')].find(b => /52/.test(b.textContent)).click());
  await pg.click('[data-sr-q] [data-all]'); await pg.evaluate(() => { window.__o = null; }); await pg.click('[data-sr-q] [data-next]');
  ok(await mv() === '0,6,2' && await pg.evaluate(() => !!window.__o), '«كلّ الباقي» ٦ وفتحت العدسة للي بعدها: ' + await mv());
  await pg.click('[data-sr-undo]'); ok(await mv() === '0,0,2', 'التراجع بيشيل الستّة كلّها');
  await pg.evaluate(() => __o.onPick(__o.products()[2])); await pg.waitForSelector('[data-sr-q] [data-n]'); await pg.fill('[data-sr-q] [data-n]', '0'); await pg.click('[data-sr-q] [data-fin]');
  ok(await mv() === '0,0,2', 'صفر ما بينحسب'); await pg.click('[data-sr-q] [data-no]');
  /* قطعة غريبة */
  await pg.evaluate(() => { GMTLens.open = __L; }); await pg.click('[data-sr-lens]'); await pg.waitForSelector('#gmt-lens [data-sr-none]', { timeout: 20000 }); await pg.evaluate(() => document.querySelector('[data-sr-none]').click());
  await pg.click('[data-sr-q] [data-alien]'); await t(900);
  ok(await pg.evaluate(() => /قطعة غريبة 1/.test(document.querySelector('[data-sr-unk]').textContent)), 'القطعة الغريبة انسجّلت: ' + await pg.evaluate(() => document.querySelector('[data-sr-last]').textContent));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/lens_recv.png' });
  /* الترحيل */
  await pg.click('#arr-go'); await t(5000);
  const D = await H.call('/__dump', undefined, 'GET'), g = i => D.products.find(p => p.id === P[i].id);
  ok(Number(g(2).china) === 1 && Number(g(1).china) === 6, 'اترحّل اللي انعدّ بس (مايك ٢)');
  let B = await boxes(), d = B.find(x => /أكريليك/.test(x.name));
  ok(d && d.qty === 10 && d.branch && /CN-LENS-1/.test(d.src) && d.kind === 'disp' && B.some(x => /قارئ/.test(x.name) && x.kind === 'dev'), 'صناديق العرض والقارئ دخلوا أغراض المحل بأنواعهم: ' + JSON.stringify(d));
  ok(await pg.evaluate(() => __conf.some(m => /أغراض المحل|لأغراض المحل|للمحل/.test(m))), 'وبسؤال قبل');
  const again = await pg.evaluate(async () => { const r = await GMTSpareBoxes.arrive({ inv_number: 'CN-LENS-1', items_snapshot: [{ name: 'صندوق عرض أكريليك 10سم', qty: 10, asset: true }] }, 'haleb'); return r; });
  ok(again === null && (await boxes()).filter(x => /أكريليك/.test(x.name)).reduce((a, x) => a + x.qty, 0) === 10, 'الدفعة التانية من نفس الفاتورة ما بتزيدها مرّة تانية');
  /* العدّ بحلب: كرتونة مسجّلة بدرعا */
  await pg.evaluate(() => { const o = document.getElementById('gmt-arrival-ov'); if (o) o._gmtClose ? o._gmtClose() : o.remove(); return GMTSpareBoxes.open({ count: 'haleb' }); }); await pg.waitForSelector('[data-sb-csave]');
  ok(await pg.evaluate(() => /كرتونة Neo 2 ×2 — درعا/.test((document.querySelector('[data-sb-away]') || {}).textContent || '')), 'العدّ بيبيّن المسجّل بباقي الأماكن');
  await pg.evaluate(() => { window.__ch = null; GMTAsk.choose = async (m, o) => { __ch = { m, k: o.choices.map(c => c.k) }; return __ans; }; window.__ans = null; });
  await pg.click('[data-sb-xadd]'); await pg.fill('[data-sb-xn="0"]', 'كراتين نيو 2'); await pg.fill('[data-sb-xq="0"]', '1');
  await pg.click('[data-sb-csave]'); await t(700); ok(await pg.evaluate(() => !!__ch && __ch.k.join() === 'x,new') && !(await boxes()).some(x => /نيو/.test(x.name)), 'اسم شبيه ⇐ بيسأل، وبلا جواب ما بينحفظ');
  await pg.evaluate(() => { __ans = 'x'; }); await pg.click('[data-sb-csave]'); await t(1300); B = await boxes();
  ok(B.find(x => x.id === 'x').qty === 1 && (B.find(x => /نيو/.test(x.name)) || {}).qty === 1, '«هي نفسها» ⇐ نقصت من درعا (المجموع ضلّ ٢): ' + JSON.stringify(B.map(x => [x.name, x.qty, x.branch])));
  ok(!E(errs).length, 'لا أخطاء JS: ' + E(errs).slice(0, 3)); await browser.close();
  console.log(fails ? `FAILED ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 500)); process.exit(1); });
