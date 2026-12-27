// (LNS-F64) خلاصة العدسة بتطلع بلا ما تستنّى محاولات الباركود الطويلة · وباركود لقاه متأخّر بيطلّع المنتج أوّل وبينكتب بالسجلّ
const H = require('./h.js'), path = require('path');
let bad = 0, n = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); n++; if (!c) bad++; };
const FLT = x => !/status of (400|401|404|406|409|500|503)|Failed to load resource|getUserMedia|NotFoundError|Requested device not found|ERR_FAILED|net::|diacritics|Estimating resolution/.test(x);
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'كشاف تصوير رأس موجّه أبيض', barcode: 'NW1', price: 120, daraa: 3, group_name: 'هيد لايت', image_url: H.BASE + '/img/p/products/1779352715903.jpg' },
    { name: 'قشاط يد كمرا', barcode: '6942177500126', price: 5, daraa: 2, group_name: 'لوازم', image_url: H.BASE + '/img/p/catalog/8765a1e0-8659-4717-adaf-ae22b79f3254/07ad6bb06f02.jpg' }]);
  const o = await H.open('labels.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 5000 }), P = o.pg;
  for (const u of ['gmt-scan.js', 'gmt-lens-local.js', 'gmt-lens.js']) if (!(await P.evaluate(u => !!{ 'gmt-scan.js': window.GMTScan, 'gmt-lens-local.js': window.GMTLensLocal, 'gmt-lens.js': window.GMTLens }[u], u))) await P.addScriptTag({ url: u });
  const list = (await H.call('/__dump', undefined, 'GET')).products;
  await P.evaluate(list => {
    window.__late = 0; GMTScan.decodeDeep = () => new Promise(r => setTimeout(() => { window.__late = performance.now(); r({ code: '6942177500126' }); }, 9000));
    GMTLensLocal.barcode = async () => ''; GMTLensLocal.ocrPasses = async (c, f) => { f(['nothing']); return ['nothing']; };
    window.__p = GMTLens.open({ products: list, source: 'labels.html', onPick: () => {} });
  }, list);
  await P.waitForFunction(() => { const r = document.getElementById('gmt-lens'); return r && r.getAttribute('data-ready') === '1'; }, null, { timeout: 40000 });
  await P.setInputFiles('#gmt-lens [data-file]', path.join(__dirname, 'fixtures/lens_shot_ym600_b.jpg'));
  await P.waitForFunction(() => /اختر المنتج|لا تطابق|لم أعرفه/.test(document.querySelector('#gmt-lens [data-st]').innerText), null, { timeout: 40000 });
  ok(await P.evaluate(() => window.__late === 0), 'الخلاصة طلعت والباركود لسّا عم يحاول');
  await P.waitForFunction(() => window.__late > 0, null, { timeout: 15000 }); await P.waitForTimeout(900);
  const top = await P.evaluate(() => (document.querySelector('#gmt-lens [data-res] .it .nm') || {}).innerText || '');
  ok(/قشاط يد/.test(top), 'لقى الباركود متأخّر ⇒ منتجه صار الأوّل: ' + top.slice(0, 40));
  const L = ((await H.call('/__dump', undefined, 'GET')).gmt_lens_log || []);
  ok(L.length === 1 && L[0].barcode === '6942177500126', 'سطر سجلّ واحد وفيه الباركود المتأخّر');
  ok(!o.errs.filter(FLT).length, 'بلا أخطاء ' + JSON.stringify(o.errs.filter(FLT).slice(0, 2)));
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(2); });
