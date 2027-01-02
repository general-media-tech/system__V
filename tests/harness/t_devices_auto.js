// (LNS-F90 · المالك 3293 · 3301) السكنر والطابعات بيتعرّفوا لحالهم: تسجيل تلقائي · الآيباد الجديد والقديم · طابعة انختارت مرّة ⇒ بلا نافذة اختيار.
const H = require('./h.js'), E = require('./old_emu.js'), fs = require('fs'), vm = require('vm');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'))[1] + '`'), SHOT = process.env.SHOT, UAI = v => "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPad; CPU OS " + v + " like Mac OS X) AppleWebKit/605 Version/" + v.split('_')[0] + ".0 Mobile Safari/604.1'});";
const rows = async () => ((await H.call('/__dump', undefined, 'GET')).gmt_settings || []).filter(x => /^scanner_dev:/.test(x.key)).map(x => Object.assign({ k: x.key }, typeof x.value === 'string' ? JSON.parse(x.value) : x.value));
/* ① الرموز المرسومة = رموز الدليل بالحرف */
function codes() {
  const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(__dirname + '/../../gmt-scanner-setup.js', 'utf8'), { window: w, parseInt, Math }); const z = { Map, btoa, atob, TextEncoder, window: {} }; z.self = z; vm.createContext(z); vm.runInContext(fs.readFileSync(__dirname + '/../../lib/zxing.min.js', 'utf8'), z);
  const Z = z.ZXing || z.window.ZXing, S = w.GMTScannerSetup, hi = vm.runInContext('new Map()', z); hi.set(Z.EncodeHintType.MARGIN, 4); let n = 0, bad = [];
  S.LIST.forEach(G => G[1].forEach(c => { const t = c[0].startsWith('%%') ? c[0] : S.PREFIX + c[0], m = new Z.QRCodeWriter().encode(t, Z.BarcodeFormat.QR_CODE, 0, 0, hi); let d = ''; for (let y = 0; y < m.getHeight(); y++) for (let x = 0; x < m.getWidth(); x++) if (m.get(x, y)) d += 'M' + x + ' ' + y + 'h1v1h-1z'; n++; if (!S.qr(c[0]).includes('"' + d + '"')) bad.push(c[0]); }));
  ok(n > 50 && !bad.length, 'باركودات الأوامر (' + n + ') مطابقة للدليل ' + bad);
}
(async () => {
  codes(); await H.seed();
  /* ② كمبيوتر: أوّل مسحة ⇒ انعرف وتسجّل لحاله · اسم مكتوب بالإيد ما بينلمس */
  { const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 850, mobile: false, wait: 5000 }); await o.pg.evaluate(SCAN);
    ok(!(await o.pg.$('#gmt-scan-bar')), 'كمبيوتر: بلا سطر آيباد'); await o.pg.evaluate(() => __scan('6291041500213')); await o.pg.waitForTimeout(1500);
    const L = await rows(); ok(L.length === 1 && L[0].auto && L[0].who.length > 3 && /كمبيوتر/.test(L[0].device), 'أوّل مسحة ⇒ تسجّل لحاله: ' + JSON.stringify(L[0] || {}).slice(0, 160));
    await H.call('/rest/v1/gmt_settings?on_conflict=key', { key: 'scanner_dev:named', value: JSON.stringify({ who: 'صندوق حلب', no: '1' }) });
    await o.pg.evaluate(async () => { localStorage.setItem('gmt_scanner_dev', 'named'); localStorage.removeItem('gmt_scanner_reg'); await GMTDevices.register(); }); ok((await rows()).find(x => x.k === 'scanner_dev:named').who === 'صندوق حلب', 'الاسم المكتوب بالإيد بيضلّ');
    const e = o.errs.filter(x => !/Failed to load|status of|net::/.test(x)); ok(!e.length, 'كمبيوتر: بلا أخطاء ' + e.slice(0, 2)); await o.browser.close(); }
  /* ③ آيباد جديد: ناطر من أوّل لمسة بلا كيبورد شاشة · السطر بيطلع، «بعدين» بيخبّيه، والمسحة بتشيله */
  { const o = await H.open('pos.html', { init: H.STAFF_INIT + UAI('17_0'), w: 820, h: 1180, mobile: true, wait: 8000 }); await o.pg.evaluate(SCAN);
    ok(!!(await o.pg.$('#gmt-scan-bar')), 'آيباد: سطر الوصل طلع لحاله'); if (SHOT) await o.pg.screenshot({ path: SHOT + '/dv_ipad.png' });
    await o.pg.evaluate(() => { document.activeElement.blur(); document.querySelector('#gmt-scan-bar span').click(); }); await o.pg.waitForTimeout(200);
    ok(await o.pg.evaluate(() => document.activeElement.id === 'gmt-wedge-catch' && document.activeElement.getAttribute('inputmode') === 'none'), 'آيباد جديد: لمسة ⇒ ناطر المسحة بلا كيبورد');
    await o.pg.evaluate(() => __scan('6291041500213')); await o.pg.waitForTimeout(900); ok(!(await o.pg.$('#gmt-scan-bar')) && (await rows()).some(x => x.device === 'آيباد'), 'آيباد: أوّل مسحة ⇒ السطر راح وتسجّل');
    await o.browser.close();
    const s = await H.open('store.html', { init: UAI('17_0'), w: 820, h: 1180, mobile: true, wait: 3000 }); await s.pg.evaluate(() => document.body.click()); await s.pg.waitForTimeout(300); ok(await s.pg.evaluate(() => !document.getElementById('gmt-wedge-catch') && !document.getElementById('gmt-scan-bar')), 'المتجر عند الزبون ما بيتأثّر'); await s.browser.close(); }
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
