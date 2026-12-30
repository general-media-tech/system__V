// (PUR-F60 · seq 2483–2485) امسح أرقام التتبّع عن الإشعارات ⇐ القطع ⇐ تأكيد استلام واحد · + القارئ اللاسلكي بالسلّة (LNS-F40)
const H = require('./h.js'); const EU = require('../../gmt-euparcels.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const L = [{ id: 1, tracking: '53338169402024' }, { id: 2, tracking: '0034 0434161094042557' }, { id: 3, tracking: '53338169402024', status: 'cancelled' }, { id: 4, tracking: '' }];
  const M = c => EU.matchTrack(c, L).map(x => x.id).join();
  ok(M('53338169402024') === '1' && M('%005095353338169402024101276') === '1' && M('https://x.de/?id=00340434161094042557') === '2' && M('٥٣٣٣٨١٦٩٤٠٢٠٢٤') === '1', 'المطابقة: تامّ · باركود أطول · رابط QR · أرقام عربية');
  ok(M('99999999999999') === '' && M('5333') === '' && M('') === '', 'الغريب والقصير ما بيطابقوا');
  await H.seed();
  const base = { source: 'x', carrier: 'hermes', eur_price: 10, eur_total: 10, photos: [], parts: [] };
  const T = '2026-12-2';
  await H.call('/rest/v1/gmt_eu_parcels', [
    { ...base, id: 'p1', title: 'عدسة أولى', tracking: '53338169400001', status: 'pickup', created_at: T + '0T00:00:00Z' },
    { ...base, id: 'p2', title: 'فلاش ثاني', tracking: '53338169400002', status: 'delivered', created_at: T + '2T00:00:00Z' },
    { ...base, id: 'p3', title: 'بطارية ثالثة', tracking: '53338169400003', status: 'transit', created_at: T + '1T00:00:00Z' },
    { ...base, id: 'p4', title: 'قديمة مستلمة', tracking: '53338169400004', status: 'arrived', created_at: T + '1T00:00:00Z' },
    { ...base, id: 'p5', title: 'بلا رقم', tracking: '', status: 'bought', carrier: 'other', created_at: T + '1T00:00:00Z' },
    { ...base, id: 'p6', title: 'ما انمسحت', tracking: '53338169400006', status: 'pickup', created_at: T + '1T00:00:00Z' }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-eu-card]', { timeout: 8000 });
  ok(await pg.evaluate(() => document.querySelector('[data-eu-bans] [data-eu-ban]').getAttribute('data-eu-f') === 'pickup'), 'أوّل بنر = بانتظار الاستلام');
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-eu-group="act"] [data-eu-card]')].map(x => x.getAttribute('data-eu-card')).join() === 'p6,p1,p2'), 'أوّل القطع = بانتظار الاستلام ثمّ واصلة');
    /* الكاميرا: نستبدلها ونسلّم رموز متتالية */
  await pg.evaluate(() => { window.GMTScan = Object.assign({}, window.GMTScan, { camera: (cb, o) => { window.__cam = { o, r: ['53338169400001', '%0050953' + '53338169400002' + '101276', '53338169400001', '88888888888888'].map(c => cb(c)) }; } }); });
  await pg.click('[data-eu-scan]'); await pg.waitForSelector('[data-eu-scanbox]'); if (!await pg.evaluate(() => !!window.__cam)) await pg.click('[data-sc-cam]'); await sleep(200);
  const cam = await pg.evaluate(() => ({ c: __cam.o.continuous, r: __cam.r, rows: document.querySelectorAll('[data-sc-row]').length, n: document.querySelector('[data-sc-ok]').innerText, left: document.querySelector('[data-sc-left]').innerText }));
  ok(cam.c === true && cam.rows === 3 && cam.r[0].close === true && cam.r[1].close === true && /ممسوح/.test(cam.r[2]) && /ما في قطعة/.test(cam.r[3]), 'مسح متتالي: قطعتين + مكرّر ما انضاف + غريب منبَّه ' + JSON.stringify(cam.r));
  ok(/2/.test(cam.n) && /ما انمسحت/.test(cam.left) && !/عدسة أولى/.test(cam.left), 'زرّ واحد للاثنين + «لسّا ناطرين» بيعدّ الباقي');
  /* قارئ لاسلكي برّا الخانة + كتابة */
  await pg.evaluate(() => document.activeElement && document.activeElement.blur());
  await pg.keyboard.type('53338169400004', { delay: 30 }); await pg.keyboard.press('Enter'); await sleep(150);
  { const n0 = await pg.locator('[data-sc-row]').count(); await pg.fill('[data-sc-in]', '  '); await pg.click('[data-sc-add]'); await sleep(200);
    ok(await pg.evaluate(() => /اكتب رقم الطرد/.test(document.body.innerText) && document.activeElement.hasAttribute('data-sc-in')) && await pg.locator('[data-sc-row]').count() === n0, 'خانة فاضية + «أضف» ⇒ بيحكي شو ناقص وبيفتح الخانة (كان يسكت)'); }
  await pg.fill('[data-sc-in]', '53338169400003'); await pg.click('[data-sc-add]'); await sleep(150);
  ok(await pg.evaluate(() => /مستلمة من قبل/.test(document.querySelector('[data-sc-row="53338169400004"]').innerText) && /3/.test(document.querySelector('[data-sc-ok]').innerText)), 'القارئ اللاسلكي والكتابة · المستلمة من قبل ما بتنعدّ');
  let d = await H.call('/__dump', undefined, 'GET'); const st = () => d.gmt_eu_parcels.reduce((o, x) => (o[x.id] = x, o), {});
  ok(st().p1.status === 'pickup', 'قبل التأكيد ما انكتب شي');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 392), 'ما في عرض زايد عالهاتف');
  ok(await pg.evaluate(() => { localStorage.setItem('gmt_cam_at', String(Date.now())); return /تانية/.test(document.querySelector('[data-sc-cam]').innerText); }), 'بعد المسحة: التأكيد قدّامك و«امسح قطعة تانية» للّي بدّو');
  await pg.screenshot({ path: process.env.SHOT || require('os').tmpdir() + '/eu_scan.png' });
  await pg.selectOption('[data-sc-link]', 'p5'); await sleep(900);
  d = await H.call('/__dump', undefined, 'GET'); ok(st().p5.tracking === '88888888888888' && st().p5.status === 'bought', 'الرقم الغريب انربط بالقطعة اللي بلا رقم');
  await pg.click('[data-sc-one="p2"]'); await sleep(1200);
  d = await H.call('/__dump', undefined, 'GET'); ok(st().p2.status === 'arrived' && st().p1.status === 'pickup', 'تأكيد وحدة بس ما بيلمس الباقي');
  await pg.click('[data-sc-ok]'); await sleep(1800);
  d = await H.call('/__dump', undefined, 'GET'); const S = st();
  ok(['p1', 'p2', 'p3', 'p5'].every(k => S[k].status === 'arrived') && S.p6.status === 'pickup', 'تأكيد واحد ⇐ كلّ الممسوح مستلم، واللي ما انمسح ما انلمس');
  ok(await pg.evaluate(() => !document.querySelector('[data-sc-ok]') && (document.querySelector('[data-sc-list]').innerText.match(/تأكّد استلامها/g) || []).length === 4), 'القائمة بتبيّن شو تأكّد');
  await pg.click('[data-sc-x]'); await sleep(200);
  ok(await pg.evaluate(() => !document.querySelector('[data-eu-scanbox]') && !!document.querySelector('[data-euparcels]')), 'الإغلاق بيرجّع لشحناتي');
  /* السلّة: بلوتوث (٧٠م.ث) · كيبورد عربي · Tab */
  const bk = await pg.evaluate(async () => {
    if (!window.GMTBasket) await new Promise((y, n) => { const s = document.createElement('script'); s.src = 'gmt-scanbasket.js'; s.onload = y; s.onerror = n; document.head.appendChild(s); });
    const out = []; GMTBasket.setProducts([]); GMTBasket.listen({ onScan: (r, c) => out.push(c) });
    const k = (key, code, sh) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code, shiftKey: !!sh, bubbles: true, cancelable: true })), z = ms => new Promise(r => setTimeout(r, ms));
    for (const c of '123456') { k(c, 'Digit' + c); await z(60); } k('Enter');
    await z(300); k('Shift', 'ShiftLeft', 1); k('لأ', 'KeyG', 1); k('’', 'KeyT', 1); k('-', 'Minus'); k('٧', 'Digit7'); k('٨', 'Digit8'); k('Enter');
    await z(300); for (const c of '9876') k(c, 'Digit' + c); k('Tab');
    await z(300); for (const c of '55555') { k(c, 'Digit5'); await z(130); } k('Enter');
    return out;
  });
  ok(JSON.stringify(bk) === JSON.stringify(['123456', 'GT-78', '9876']), 'القارئ: بلوتوث بطيء · كيبورد عربي · Tab — والكتابة العادية ما بتنلقط ' + JSON.stringify(bk));
  const real = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)); ok(!real.length, 'لا أخطاء JS ' + JSON.stringify(real.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
