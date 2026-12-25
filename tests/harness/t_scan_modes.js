// (LNS-F60 · المالك seq 2720) الماسح الموحّد: فلاش · وقّف/كمّل · دوّر على قطعة · كذا باركود سوا · فحص الباركود
const H = require('./h.js'), I = require('../../gmt-codeinfo.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), A = '6291041500213', B = '4006381333931';
(async () => {
  ok(I.read(A).ok === true && I.read('4006381333932').ok === false && I.read('490154203237518').kind === 'رقم جهاز IMEI', 'خانة التحقّق: EAN صحّ · غلط · IMEI');
  ok(I.read('5481238472330', '', true).ok === true && I.read('67935158109924').ok === null, 'باركوداتنا الداخلية مو «غلط»');
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'عدسة الفحص', barcode: A, price: 5, haleb: 2 }, { name: 'نسخة بنفس الباركود', barcode: A, price: 6, haleb: 1 }]);
  const BD = `;window.__L=[];window.__torch=[];window.BarcodeDetector=class{async detect(s){ if(!(s instanceof HTMLVideoElement)) return []; return window.__L; }};`;
  const o = await H.open('pos.html', { init: H.ADMIN_INIT + BD, w: 390, h: 800, mobile: true, wait: 3000 }); const pg = o.pg;
  await pg.evaluate(async () => {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const g = cv.getContext('2d'); setInterval(() => { g.fillStyle = '#777'; g.fillRect(0, 0, 640, 480); }, 60);
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'main', label: 'camera2 0, facing back' }];
    navigator.mediaDevices.getUserMedia = async () => { const s = cv.captureStream(15), t = s.getVideoTracks()[0]; t.getCapabilities = () => window.__noTorch ? {} : ({ torch: true }); const ac = t.applyConstraints.bind(t); t.applyConstraints = async c => { const a = (c.advanced || [])[0] || {}; if ('torch' in a) { window.__torch.push(a.torch); return; } return ac(c); }; return s; };
    window.__box = (v, x, y, f) => ({ rawValue: v, format: f || 'ean_13', boundingBox: { x, y, width: 80, height: 40 } });
    window.__go = opt => { window.__got = []; window.__meta = []; window.__close = GMTScan.camera((c, h, m) => { window.__got.push(c); window.__meta.push(m); }, opt); };
  });
  const st = () => pg.evaluate(() => { const u = document.getElementById('gmt-scan-ui'), q = s => u && u.querySelector(s), v = s => { const e = q(s); return !!(e && e.getClientRects().length); }; return { open: !!u, got: window.__got, meta: window.__meta, msg: u ? q('[data-msg]').textContent : '', torch: v('[data-torch]'), pause: v('[data-pause]') ? q('[data-pause]').textContent : '', many: v('[data-many]'), take: v('[data-take]') ? q('[data-take]').textContent : '', boxes: u ? q('[data-boxes]').children.length : 0, wide: document.documentElement.scrollWidth > innerWidth + 1 }; });
  const tap = s => pg.click('#gmt-scan-ui ' + s);
  /* مسح مستمرّ */
  await pg.evaluate(() => window.__go({ continuous: true })); await sleep(1500); let s = await st();
  ok(s.torch && s.pause === 'وقّف' && !s.many && !s.wide, 'فلاش ووقّف ظاهرين · «كذا باركود» بس للشاشة اللي طلبته');
  await tap('[data-torch]'); await sleep(200); await tap('[data-pause]'); await sleep(300); await pg.evaluate(a => { window.__L = [window.__box(a, 280, 220)]; }, A); await sleep(700); s = await st();
  ok(!s.got.length && s.pause === 'كمّل' && (await pg.evaluate(() => window.__torch.join())) === 'true,false', 'واقف ⇒ ما بيقرا، والفلاش بينطفي');
  await tap('[data-pause]'); await sleep(900); s = await st(); ok(s.got.join() === A && s.meta[0].type === 'ean_13', 'كمّل ⇒ قرا مرّة وحدة ومعها النوع'); await tap('[data-x]');
  /* كذا باركود */
  await pg.evaluate(() => { window.__L = []; window.__go({ continuous: true, multi: true }); }); await sleep(1500); s = await st(); ok(s.many, '«كذا باركود سوا» ظاهر');
  await tap('[data-many]'); await pg.evaluate(([a, b]) => { window.__L = [window.__box(a, 200, 60), window.__box(a, 200, 330), window.__box(b, 360, 200), window.__box('123456', 300, 1, 'itf'), window.__box('SN-OUT-1', 5, 200, 'qr_code')]; }, [A, B]); await sleep(500); s = await st();
  ok(!s.got.length && s.boxes === 3 && /3/.test(s.take), 'إطار عكلّ وحدة · ما بيدخل شي قبل الكبسة · النوع الضعيف واللي برّا الشاشة مو محسوبين');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await tap('[data-take]'); await sleep(200); s = await st(); ok(s.got.slice().sort().join() === [B, A, A].sort().join(), 'كبسة ⇒ التلاتة، والمكرّر قطعتين'); await sleep(700);
  ok((await st()).got.length === 3 && (await st()).pause === 'اللي بعدهم', 'وبعدها بيوقف: ما بيعدّ وحدة مرّتين');
  await tap('[data-x]');
  /* دوّر على قطعة */
  await pg.evaluate(([a, b]) => { window.__L = [window.__box(b, 280, 220)]; window.__close = GMTScan.find({ name: 'عدسة <b>', barcode: a }); }, [A, B]); await sleep(1700); s = await st();
  ok(s.open && /مو المطلوبة/.test(s.msg) && !s.boxes, 'قطعة تانية ⇒ «مو المطلوبة»');
  await pg.evaluate(([a, b]) => { window.__L = [window.__box(b, 280, 220), window.__box(a, 10, 10)]; }, [A, B]); await sleep(700); s = await st();
  ok(/لقيتها/.test(s.msg) && s.boxes === 1 && s.pause === 'دوّر على كمان وحدة', 'المطلوبة عالطرف ⇒ إطارها و«لقيتها»');
  ok(await pg.evaluate(() => /عدسة <b>/.test(document.getElementById('gmt-scan-ui').innerText)), 'الاسم بيبيّن كنصّ'); await tap('[data-x]');
  await pg.evaluate(() => { window.__noTorch = 1; window.__L = []; window.__go({}); }); await sleep(1300); s = await st(); ok(!s.torch && !s.pause, 'جهاز بلا فلاش ⇒ لا زرّ · القراءة الوحدة بلا «وقّف»'); await tap('[data-x]');
  /* بطاقة المسح */
  await pg.evaluate(async a => { if (!window.GMTScanCard) await new Promise(r => { const e = document.createElement('script'); e.src = 'gmt-scancard.js'; e.onload = r; document.head.appendChild(e); }); await GMTScanCard.show(a); }, A);
  await pg.waitForFunction(() => /النوع/.test((document.querySelector('[data-sc-kind]') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  const t = await pg.evaluate(() => document.querySelector('[data-scan-card]').innerText); ok(/EAN-13/.test(t) && /مربوط بـ2 منتجات/.test(t) && /دوّر على متلها/.test(t), 'البطاقة: النوع · باركود لمنتجين · «دوّر على متلها»');
  await pg.evaluate(([a, b]) => { window.__L = [window.__box(b, 280, 220)]; }, [A, B]); await pg.click('[data-sc-find]'); await sleep(2500); s = await st();
  ok(s.open && /مو المطلوبة/.test(s.msg) && await pg.evaluate(() => !document.querySelector('[data-scan-card]')), 'من البطاقة ⇒ البطاقة بتسكّر والكاميرا بتضلّ فاتحة');
  const E = o.errs.filter(x => !/favicon|404|400|406|Failed to load/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
