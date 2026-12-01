// (LNS-B1 · المالك seq B1248) «تدرب العدسه بالنسبه للكاميرات اللي مصوره كبدي فقط فضيفها على انها open بوكس»
//  ① مطابقة الموديل: 250D ⇐ «Canon 250d» أوبن بوكس · R6 مارك 2 ⇐ نسختها · R6 مارك 3 ≠ مارك 2 · العدسات والبطاريات مو كاميرات
//  ② كاميرا جديدة من صورة ⇐ «جديدة بعلبتها ولا بودي بلا علبة؟» ⇐ «بودي» ⇐ المختار = الأوبن بوكس + العيّنة عليه (العدسة بتتعلّم)
//  ③ موديل بلا نسخة أوبن بوكس + أدمن ⇐ «أنشئها» بتسأل السعر ⇐ منتج جديد بفئة «أوبن بوكس ومستعمل»
const H = require('./h.js'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const FLT = x => !/status of (400|401|404|406|409|500|503)|Failed to load resource|getUserMedia|NotFoundError|Requested device not found|ERR_FAILED|net::|diacritics|Estimating resolution/.test(x);
const NEWC = 'الكاميرات › كاميرات كانون جديدة', OBC = 'الكاميرات › أوبن بوكس ومستعمل';
(async () => {
  // ① بلا متصفّح
  global.window = global; require('../../gmt-lens.js'); const L = global.GMTLens;
  const P = (name, category) => ({ name, category });
  const cat = [P('Canon 250D body only', NEWC), P('Canon 250d', OBC), P('Canon eos r6 markii', NEWC), P('Canon r6markii with kit lins', OBC), P('Canon EOS R6 Mark III', NEWC),
    P('Canon R', NEWC), P('Canon eos r', OBC), P('Canon 6dmarkii with 50 mm1.4', OBC), P('6D', OBC), P('Canon 85mm 1.8', 'العدسات › عدسات كانون'), P('Canon LP-E6 بطارية أصلية', 'إكسسوارات الكاميرا › بطاريات وشواحن')];
  const vn = n => { const v = L.obVariant(cat.find(p => p.name === n), cat); return v ? v.name : null; };
  ok(vn('Canon 250D body only') === 'Canon 250d', '① 250D بودي ⇐ Canon 250d (أوبن بوكس)');
  ok(vn('Canon eos r6 markii') === 'Canon r6markii with kit lins' && vn('Canon EOS R6 Mark III') === null, '① R6 مارك 2 ⇐ نسختها · مارك 3 ما إلها');
  ok(vn('Canon R') === 'Canon eos r', '① Canon R ⇐ Canon eos r');
  ok(L.camKey(P('6D')) !== L.camKey(P('Canon 6dmarkii with 50 mm1.4')), '① 6D ≠ 6D مارك 2 (و«مع 50mm» ما بتلخبط)');
  ok(!L.isCam(cat[9]) && !L.isCam(cat[10]) && L.isCam(cat[0]) && L.isOB(cat[1]) && !L.isOB(cat[0]), '① العدسة والبطارية مو كاميرات · الأوبن بوكس بينعرف من فئته');
  ok(L.isCam({ name: 'Canon 250D body only' }) && !L.isCam({ name: 'Canon 50mm 1.8 stm' }), '① بلا فئة (صفحات ما بتحمّلها): بيعرف من الاسم');
  delete global.GMTLens;

  await H.seed();
  const [N250, O250, R10] = await H.call('/rest/v1/products', [
    { name: 'Canon 250D body only', barcode: 'CAM1', price: 550, daraa: 1, category: NEWC },
    { name: 'Canon 250d', barcode: 'CAM2', price: 430, daraa: 1, category: OBC },
    { name: 'Canon EOS R10 body only', barcode: 'CAM3', price: 900, daraa: 1, category: NEWC }]);
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  await o.pg.waitForFunction(() => !!window.GMTLens && typeof allProducts !== 'undefined' && allProducts.length > 0, null, { timeout: 15000 });
  const run = async (q, admin) => {
    await o.pg.evaluate(a => { window.__pk = null; GMTLens.open({ products: () => allProducts, branchKey: 'daraa', isAdmin: a, onPick: (p, info) => { window.__pk = { id: p.id, name: p.name, category: p.category, price: p.price, ob: info.openBox }; } }); }, admin);
    await o.pg.waitForFunction(() => { const r = document.getElementById('gmt-lens'); return r && r.getAttribute('data-ready') === '1'; }, null, { timeout: 90000 });
    await o.pg.setInputFiles('#gmt-lens [data-file]', path.join(__dirname, 'fixtures/lens_shot_ym600_b.jpg'));
    await o.pg.waitForFunction(() => /اختر المنتج|لا تطابق|لا منتج/.test(document.querySelector('#gmt-lens [data-st]').innerText), null, { timeout: 120000 });
    await o.pg.fill('#gmt-lens [data-q]', q); await o.pg.press('#gmt-lens [data-q]', 'Enter'); await o.pg.waitForTimeout(1500);
    const idx = await o.pg.evaluate(rx => [...document.querySelectorAll('#gmt-lens [data-res] .it .nm')].findIndex(x => new RegExp(rx, 'i').test(x.innerText)), q.replace(/ /g, '.*') + '.*body');
    await o.pg.click(`#gmt-lens [data-pick="${Math.max(0, idx)}"]`); await o.pg.waitForTimeout(500);
    return idx;
  };
  // ②
  const i1 = await run('Canon 250D', false);
  const ask = await o.pg.evaluate(() => { const a = document.querySelector('#gmt-lens [data-ob-ask]'); return a ? a.innerText : ''; });
  ok(i1 >= 0 && /جديدة بعلبتها/.test(ask) && /بودي بلا علبة/.test(ask) && /Canon 250d/.test(ask), '② السؤال بيطلع مع النسختين: ' + ask.replace(/\s+/g, ' ').slice(0, 120));
  await o.pg.click('#gmt-lens [data-ob="ob"]'); await o.pg.waitForTimeout(1800);
  let pk = await o.pg.evaluate(() => window.__pk);
  ok(pk && String(pk.id) === String(O250.id) && pk.ob === true, '② «بودي بلا علبة» ⇐ المختار Canon 250d (أوبن بوكس) + openBox');
  let D = await H.call('/__dump', undefined, 'GET');
  const smOB = (D.gmt_lens_samples || []).filter(s => String(s.product_id) === String(O250.id)), smN = (D.gmt_lens_samples || []).filter(s => String(s.product_id) === String(N250.id));
  ok(smOB.length === 1 && !smN.length, '② العيّنة انحفظت عالأوبن بوكس (العدسة بتتعلّم إنّ البودي = أوبن بوكس)');
  // ③
  await run('Canon EOS R10', false);
  const ask2 = await o.pg.evaluate(() => { const a = document.querySelector('#gmt-lens [data-ob-ask]'); return a ? a.innerText + '|' + !!a.querySelector('[data-ob="mk"]') : ''; });
  ok(/المسؤول بيضيفها/.test(ask2) && /\|false$/.test(ask2), '③ موظّف + بلا نسخة ⇐ ما في زرّ إنشاء (للمسؤول)');
  await o.pg.click('#gmt-lens [data-ob="new"]'); await o.pg.waitForTimeout(1500);
  pk = await o.pg.evaluate(() => window.__pk);
  ok(pk && String(pk.id) === String(R10.id) && pk.ob === false, '③ «جديدة بعلبتها» ⇐ نفس المنتج');
  await run('Canon EOS R10', true);
  await o.pg.evaluate(() => { window.GMTAsk = Object.assign({}, window.GMTAsk, { prompt: async () => '700' }); });
  await o.pg.click('#gmt-lens [data-ob="mk"]'); await o.pg.waitForTimeout(2500);
  pk = await o.pg.evaluate(() => window.__pk);
  D = await H.call('/__dump', undefined, 'GET');
  const np = (D.products || []).find(p => /R10/.test(p.name) && p.category === OBC);
  ok(np && Number(np.price) === 700 && /open box/i.test(np.name) && pk && String(pk.id) === String(np.id) && pk.ob === true, '③ أدمن ⇐ «أنشئها» ⇐ ' + (np && np.name) + ' · $' + (np && np.price) + ' · فئة الأوبن بوكس · وانختارت');
  ok(np && /أوبن بوكس/.test(np.alt_names || '') && /R10/.test(np.alt_names || ''), '③ أسماؤها البديلة فيها الموديل و«أوبن بوكس»: ' + (np && np.alt_names));
  ok(!o.errs.filter(FLT).length, 'لا أخطاء JS: ' + JSON.stringify(o.errs.filter(FLT).slice(0, 2)));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
