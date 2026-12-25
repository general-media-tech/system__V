// (PRT-F28 · PROMPT 4) طابور الطباعة: انقطاع بنصّ الدفعة ⇒ «كمّل الباقي» بلا إعادة اللي طلع · لا تكرار · إعادة طباعة موسومة · استهلاك الرول · فحص القراءة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  /* (B = صفحة على نفس الأصل ليشتغل localStorage) طابعة وهميّة: بتعدّ الملصقات اللي خلصت، وبتنقطع بعد N */
  const boot = async () => {
    await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body dir="rtl"></body></html>');
    for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
    await pg.waitForFunction(() => window.GMTPrint && GMTPrint.queue, null, { timeout: 8000 });
    await pg.evaluate(() => {
      const _st = window.setTimeout; window.setTimeout = (f, t, ...a) => _st(f, t > 5 && t <= 1600 ? 1 : t, ...a);   /* مهل البلوتوث الحقيقية (~٢٫٤ث للملصق) تُختصر بالاختبار */
      window.__labels = 0; window.__dieAt = 0; window.__audit = []; window.GMTOpLog = { labels: { actions: {} }, log: e => { window.__audit.push(e); } }; window.__asks = []; window.__answer = true; window.GMTAsk = { confirm: async t => { window.__asks.push(t); return window.__answer; }, prompt: async () => window.__prompt };
      try { Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); } catch (_) {}
      const dev = { name: 'M110', id: 'x', gatt: { connected: true, connect: async () => { if (window.__off) throw new Error('الطابعة مطفّاية'); dev.gatt.connected = true; return dev.gatt; }, disconnect() {}, getPrimaryService: async () => ({ getCharacteristic: async () => ch, getCharacteristics: async () => [ch] }) }, addEventListener() {} };
      const ch = { properties: { writeWithoutResponse: true }, startNotifications: async () => {}, writeValueWithoutResponse: async u => { if (window.__dieAt && window.__labels >= window.__dieAt) { throw new Error('انقطع البلوتوث'); } if (u[0] === 0x1f && u[1] === 0xf0) window.__labels++; }, writeValue: async () => { throw new Error('انقطع البلوتوث'); } };
      GMTPhomemo._S.dev = dev; GMTPhomemo._S.ch = ch;
    });
  };
  await boot(); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('gmt_session', JSON.stringify({ id: 1, display_name: 'فاحص' })); localStorage.setItem('gmt_phomemo_v1', JSON.stringify({ w: 40, h: 30, dens: 10, name: true, code: true })); GMTPrint.config().printers.length = 0; GMTPrint.ensureDefaults(); });
  const st = () => pg.innerText('#gmt-pm [data-st]'), jobs = () => pg.evaluate(() => GMTPrint.queue.list({}).map(j => ({ st: j.st, sent: j.sent, total: j.total, title: j.title, re: j.reprintOf, tries: j.tries, by: j.by, id: j.id })));
  /* رول مركّب: ١٠٠ ملصق */
  const mid = await pg.evaluate(() => { const m = GMTPrint.mediaForSize(40, 30); GMTPrint.setDefaultMedia(m.id); GMTPrint.queue.roll.install(m.id, { labels: 100 }); return m.id; });
  /* ① انقطاع بعد ٣ من ٨ */
  await pg.evaluate(() => { window.__dieAt = 3; GMTPhomemo.open([{ name: 'بطارية', barcode: '6290000000011', qty: 5 }, { name: 'شاحن', barcode: '6290000000028', qty: 3 }]); }); await pg.waitForTimeout(500);
  ok(await pg.waitForFunction(() => /بينقرأ/.test(document.querySelector('#gmt-pm [data-pn]').textContent) && !/ما انقرأ/.test(document.querySelector('#gmt-pm [data-pn]').textContent), null, { timeout: 9000 }).then(() => true, () => false), '⓪ المعاينة: الباركود انفكّ من نفس صورة الطباعة ⇒ «بينقرأ»');
  await pg.click('#gmt-pm [data-go]'); await pg.waitForSelector('#gmt-pm [data-rs]', { timeout: 14000 });
  let J = (await jobs())[0]; ok(J.st === 'failed' && J.sent === 3 && J.total === 8, '① انقطع بعد ٣ ⇒ المهمّة «فشلت» ومسجّل ٣ من ٨: ' + JSON.stringify(J)); ok(/انبعت 3 من 8/.test(await st()), '① الرسالة بتقول كم انبعت: ' + await st());
  ok(J.by === 'فاحص', '① اسم المستخدم بالسجلّ');
  await pg.evaluate(() => { window.__dieAt = 0; }); await pg.click('#gmt-pm [data-rs]'); await pg.waitForFunction(() => /انبعت 8 /.test(document.querySelector('#gmt-pm [data-st]').textContent), null, { timeout: 14000 });
  ok(await pg.evaluate(() => window.__labels) === 8, '① «كمّل الباقي» ⇒ الطابعة استلمت ٨ بالضبط (مو ١١): ' + await pg.evaluate(() => window.__labels)); J = (await jobs())[0]; ok(J.st === 'sent' && J.tries === 2 && (await jobs()).length === 1, '① نفس المهمّة كملت (محاولتين، بلا مهمّة تانية)');
  ok(await pg.evaluate(m => { const l = GMTPrint.queue.roll.left(m); return l.left; }, mid) <= 92, '① الرول نقص ٨ ملصقات + المحاولة الفاشلة');
  ok(await pg.evaluate(() => window.__audit.length === 2 && window.__audit[1].action === 'print_job' && window.__audit[0].newValue['النتيجة'] === 'فشلت' && window.__audit[1].newValue['العدد'] === 8), '① سطر بسجلّ العمليات المشترك لكلّ نتيجة');
  /* ② تكرار نفس الدفعة ⇒ سؤال */
  await pg.evaluate(() => { window.__answer = false; window.__asks.length = 0; }); await pg.click('#gmt-pm [data-go]'); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => window.__asks.length === 1 && /مرّة تانية/.test(window.__asks[0]) && window.__labels === 8), '② نفس الدفعة بعد ثواني ⇒ بيسأل، و«لا» ⇒ ما بينطبع شي');
  /* ③ مهمّة مكتملة ما بتنعاد بـrun · إعادة الطباعة صريحة وموسومة */
  ok(await pg.evaluate(async id => { const r = await GMTPrint.queue.run(id); return r.already === true && window.__labels === 8; }, J.id), '③ مهمّة خالصة: run ما بيعيدها');
  await pg.evaluate(() => { document.querySelector('#gmt-pm')._gmtClose(); window.__answer = true; GMTPrint.openSettings('tasks'); }); await pg.waitForSelector('#gmt-prs [data-ja="re"]');
  await pg.click('#gmt-prs [data-ja="re"]'); await pg.waitForFunction(() => window.__labels === 16, null, { timeout: 14000 }); await pg.waitForTimeout(500); let A = await jobs(); ok(A.length === 2 && A[0].re === J.id && A[0].st === 'sent', '③ 🔁 إعادة طباعة ⇒ سجلّ جديد موسوم «إعادة» مربوط بالأصل'); ok(/إعادة/.test(await pg.innerText('#gmt-prs [data-bd]')), '③ بتظهر بالواجهة');
  /* ④ «ما طلعت كلّها» من الملصق ٧ ⇒ بتكمّل من ٧ */
  await pg.evaluate(() => { window.__prompt = '7'; }); await pg.click('#gmt-prs [data-jid]:first-of-type [data-ja="bad"], #gmt-prs [data-ja="bad"]'); await pg.waitForTimeout(400); A = await jobs(); ok(A[0].st === 'failed' && A[0].sent === 6, '④ «ما طلعت من ٧» ⇒ ناقصة، مسجّل ٦: ' + JSON.stringify(A[0]));
  await pg.click('#gmt-prs [data-ja="run"]'); await pg.waitForFunction(() => window.__labels === 18, null, { timeout: 12000 }); await pg.waitForTimeout(500); ok((await jobs())[0].st === 'sent', '④ كمّلت ملصقين بس (٧ و٨)');
  await pg.click('#gmt-prs [data-ja="ok"]'); await pg.waitForTimeout(300); ok((await jobs())[0].st === 'done', '④ «✔ طلعت عالورق» ⇒ حالة مستقلّة عن «انبعتت»');
  /* ⑤ إيقاف أثناء الإرسال ثمّ متابعة · إلغاء · حذف غير المنفّذ فقط */
  const P5 = await pg.evaluate(async () => { const Q = GMTPrint.queue, j = Q.add({ kind: 'label', items: [{ name: 'x', barcode: '6290000000035', qty: 6 }], cfg: { w: 40, h: 30, dens: 10, name: true, code: true } }); const r = await Q.run(j.id, { onProgress: n => { if (n === 2) Q.pause(j.id); } }); const mid = Q.get(j.id).sent, del1 = Q.remove(j.id); Q.cancel(j.id); const j2 = Q.add({ kind: 'label', items: [{ name: 'y', barcode: '6290000000042', qty: 1 }], cfg: { w: 40, h: 30 } }); const del2 = Q.remove(j2.id); return { why: r.stopped, mid, del1, st: Q.get(j.id).st, del2, gone: !Q.get(j2.id) }; });
  ok(P5.why === 'pause' && P5.mid === 2, '⑤ إيقاف بعد ٢ ⇒ وقف عند ٢'); ok(P5.del1 === false && P5.st === 'cancelled' && P5.del2 === true && P5.gone, '⑤ مهمّة طلع منها ملصقات ما بتنحذف (بتتلغى بس) · المنتظرة بتنحذف');
  /* ⑥ التطبيق سكّر أثناء الطباعة ⇒ «انقطعت» وما بتكمّل لحالها */
  await pg.evaluate(() => { const L = JSON.parse(localStorage.getItem('gmt_print_q_v1')); L.unshift(Object.assign({}, L[L.length - 1], { id: 'pj_crash', st: 'printing', sent: 2, beat: Date.now() - 60000 })); localStorage.setItem('gmt_print_q_v1', JSON.stringify(L)); });
  await boot(); const n0 = await pg.evaluate(() => window.__labels); const C = await pg.evaluate(() => GMTPrint.queue.get('pj_crash')); ok(C && C.st === 'interrupted' && /2 من 8/.test(C.err) && n0 === 0, '⑥ بعد إعادة الفتح: «انقطعت» (٢ من ٨) وما انبعت شي لحاله');
  ok(await pg.evaluate(async () => { const r = await GMTPrint.queue.run('pj_crash'); return r.ok && window.__labels === 6; }), '⑥ المتابعة بكبسة ⇒ ٦ بس');
  /* ⑦ باركود طويل على ملصق ضيّق ⇒ تحذير قبل الطباعة */
  const R = await pg.evaluate(async () => { const Q = GMTPrint.queue, a = await Q.checkItems([{ name: 'قصير', barcode: '629000000001' }], { w: 40, h: 30, name: true, code: true }), z = await Q.checkItems([{ name: 'طويل', barcode: 'GMT-CANON-EOS-R6-MARK-II-BODY-SERIAL-0123456789' }], { w: 20, h: 20, name: true, code: true }); return { a: a.bad.length, z: z.bad.length }; });
  ok(R.a === 0 && R.z === 1, '⑦ فحص القراءة: القصير سليم · الطويل على ٢٠مم مرفوض: ' + JSON.stringify(R));
  /* ⑧ ملصق صورة (أوردر) بيدخل نفس السجلّ وبينعاد من الصورة */
  const K = await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#000'; g.fillRect(10, 10, 50, 50); const A = GMTPrint.active(); const r = await GMTPrint.printCanvas(c, { op: 'order-slip', kind: 'order', ref: 77, labelW: 40, labelH: 30, printerId: A.printer.id, mediaId: A.media.id }); const j = GMTPrint.queue.get(r.id); return { ok: r.ok, st: j && j.st, t: j && j.title, img: !!(j && j.img), re: !!(GMTPrint.queue.reprint(r.id) || {}).img }; });
  ok(K.ok && K.st === 'sent' && /77/.test(K.t) && K.img && K.re, '⑧ ملصق أوردر بالسجلّ وقابل للإعادة: ' + JSON.stringify(K));
  await pg.evaluate(() => GMTPrint.openSettings('tasks')); await pg.waitForTimeout(300); const W = await pg.evaluate(() => ({ s: document.documentElement.scrollWidth, w: innerWidth, box: document.querySelector('#gmt-prs [data-bd]').scrollWidth - document.querySelector('#gmt-prs [data-bd]').clientWidth })); ok(W.s <= W.w && W.box <= 1, '⑨ ٣٩٠px بلا تمرير أفقي: ' + JSON.stringify(W));
  /* (PRT-F26 · seq 2745) كم بيوسع الرول */
  const ft = await pg.evaluate(async () => { const Q = GMTPrint.queue.roll, m = GMTPrint.mediaForSize(40, 30), a = Q.fits('quin-m102', { type: 'die-cut', h: 30, gap: 3 }), b = Q.fits('quin-m102', { type: 'continuous', h: 0 }), c = Q.fits('system', m); return { a, b, c }; });
  ok(ft.a.meters === 10 && ft.a.labels === 300 && ft.b.labels === 0 && ft.b.meters === 10 && ft.c === null, 'طابعة ٥ سم ⇒ ١٠ متر = ٣٠٠ لصقة 40×30 · المتّصل بالمتر · وطابعة بلا مواصفة ما بنخترعلها رقم: ' + JSON.stringify(ft));
  if (process.env.SHOT) { await pg.screenshot({ path: process.env.SHOT + '/jobs.png' }); await pg.evaluate(() => GMTPrint.openSettings('media')); await pg.waitForTimeout(300); await pg.evaluate(() => { const b = document.querySelector('#gmt-prs [data-bd]'); b.scrollTop = 9999; }); await pg.screenshot({ path: process.env.SHOT + '/roll.png' }); await pg.evaluate(() => { document.querySelector('#gmt-prs')._gmtClose(); GMTPhomemo.open([{ name: 'بطارية LP-E8', barcode: '6290000000011', qty: 5 }]); }); await pg.waitForTimeout(1500); await pg.screenshot({ path: process.env.SHOT + '/win.png' }); }
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
