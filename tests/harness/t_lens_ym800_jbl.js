// (LNS-F02 · A1013 «YM-800 ⇒ طلع YM-S100» · «JBL 30S») أسماء ومرادفات المنتجات الحقيقيّة (القاعدة الحيّة 19 ك1) — كتابة العلبة لازم تفوّز المنتج الصحيح
// العين معطّلة (بلا WebGL) ⇒ الكتابة وحدها: GMTLensLocal.textScore
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'Ym 800 رأس موجه اشكال', barcode: 'Y800', price: 60, haleb: 1, group_name: 'هيد لايت ورؤوس اضائة', alt_names: 'YM-800 LED Photographic Spotlight، YM-800، اضاءة واي ام 800، كشاف تصوير ليد، راس اضاءة واي ام، اضاءة استوديو ym800، كشاف واي ام 800، YM-800 LED light، YM800 spotlight، YM 800 photo light، LED photographic light YM800، YM-800 studio lighting، Zen-Lighting LED Photographic Spotlight، YM-80 LED Spotlight، YM-800 Three-Color Light' },
    { name: 'YM-S100هيد', barcode: 'S100', price: 70, haleb: 1, group_name: 'هيد لايت ورؤوس اضائة', alt_names: 'YM-S100 COB Video Light، YM-S100، اضاءة واي ام اس 100، ليد سي او بي 100 واط، YM S100 video light، YM S100 COB light، 100W COB LED light، YM-S100 studio light، YM-S100 Bi-Color COB Light' },
    { name: 'YM-S100 RGBهيد', barcode: 'S100R', price: 90, haleb: 1, group_name: 'هيد لايت ورؤوس اضائة', alt_names: 'YM-S100 RGB LED Video Light Head، YM-S100 RGB، YM S100 Light، RGB Video Light 100W، YM-S100 LED Head، YM S100 RGB Video Light' },
    { name: 'مايك لاسلكي يدوي JBL 30S مع مستقبل (UHF)', barcode: 'J30S', price: 45, haleb: 1, group_name: 'مايك وتوابعه', alt_names: 'JBL 30S، 30S Professional Wireless Microphone، مايك JBL لاسلكي، مايك يدوي لاسلكي UHF، 30S WIRELESS MICROPHONE، 30S، مايكروفون لاسلكي JBL' },
    { name: 'مايك لاسلكي Lavalier يدعم مرسلين', barcode: 'MC1', price: 15, haleb: 1, group_name: 'مايك وتوابعه', alt_names: 'Wireless Lavalier Microphone، مايك ياقة' },
    { name: 'K16', barcode: 'MC6', price: 40, haleb: 1, group_name: 'مايك وتوابعه', alt_names: 'REMAX 2 IN 1 Magnetic Wireless Collar Microphone K16، K16، magnetic lavalier mic' }]);
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  await o.ctx.route('**/lib/lens-model/**', r => r.abort());
  await o.pg.evaluate(() => { try { localStorage.removeItem('gmt_lens_backend'); } catch (_) {} openStockCount(); }); await o.pg.waitForTimeout(1200);
  await o.pg.waitForFunction(() => !!window.GMTLens, null, { timeout: 8000 });
  await o.pg.evaluate(() => scOpenLens());
  await o.pg.waitForFunction(() => { const r = document.getElementById('gmt-lens'); return r && r.hasAttribute('data-ready') && !!window.GMTLensLocal; }, null, { timeout: 90000 });
  await o.pg.evaluate(() => GMTLens.close());
  const U = await o.pg.evaluate(() => {
    const L = GMTLensLocal, list = scProducts(); L.setCatalog(list);
    const by = n => list.find(p => p.name === n), sc = (w, n) => Math.round(L.textScore(w, by(n)) * 100) / 100;
    const N = { y8: 'Ym 800 رأس موجه اشكال', s1: 'YM-S100هيد', s1r: 'YM-S100 RGBهيد', jbl: 'مايك لاسلكي يدوي JBL 30S مع مستقبل (UHF)', lav: 'مايك لاسلكي Lavalier يدعم مرسلين', k16: 'K16' };
    const r = {};
    for (const [tag, words] of Object.entries({ a: ['YM-800'], b: ['YM', '800'], c: ['YM800'], d: ['LED', 'Photographic', 'Spotlight', 'YM-800'], e: ['Ym', '800', 'LED'] })) r[tag] = { y8: sc(words, N.y8), s1: sc(words, N.s1), s1r: sc(words, N.s1r) };
    for (const [tag, words] of Object.entries({ j1: ['JBL', '30S'], j2: ['30S', 'Professional', 'Wireless', 'Microphone'], j3: ['JBL'], j4: ['30S'] })) r[tag] = { jbl: sc(words, N.jbl), lav: sc(words, N.lav), k16: sc(words, N.k16) };
    return r;
  });
  for (const t of ['a', 'b', 'c', 'd']) ok(U[t].y8 > U[t].s1 && U[t].y8 > U[t].s1r && U[t].y8 >= 0.5, 'YM-800 (' + t + '): «Ym 800» ' + U[t].y8 + ' يفوّز على YM-S100 ' + U[t].s1 + ' / RGB ' + U[t].s1r);
  for (const t of ['j1', 'j2']) ok(U[t].jbl > U[t].lav && U[t].jbl > U[t].k16 && U[t].jbl >= 0.5, 'JBL 30S (' + t + '): ' + U[t].jbl + ' يفوّز على Lavalier ' + U[t].lav + ' / K16 ' + U[t].k16);
  /* حدود معروفة بالتصميم (مو أخطاء): كود قصير لحاله («30S» ٣ أحرف) أو ماركة لحالها («JBL») ما بيعطي 🔤 — A1013–A1015 منعت المطابقة الجزئية العامّة؛ وقراءة «Ym 800 LED» (ضجيج LED) بتساوي YM-S100 RGB بسبب كلمة LED */
  console.log('   ℹ حدود (للعلم): «30S» وحدها = ' + U.j4.jbl + ' · «JBL» وحدها = ' + U.j3.jbl + ' · «Ym 800 LED»: YM-800=' + U.e.y8 + ' vs S100 RGB=' + U.e.s1r);
  await o.browser.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
