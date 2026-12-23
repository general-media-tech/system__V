// (PRT-F07 · PROMPT 1 · المالك seq 2208/2209) محرك الطباعة المركزي GMTPrint — بلا جهاز: طابعة بلوتوث وهمية تلتقط البايتات
//  ① سجلّ طابعات/رولات: إضافة/تعديل/نسخ/حذف · إعدادات كلّ (طابعة×رول) مستقلّة · تبقى بعد إعادة التحميل
//  ② التحقّق: عرض أكبر من الطابعة ⇒ منع · A4 على طابعة ملصقات ⇒ منع · الرول المتّصل له أمره
//  ③ تعرّف الطابعة من اسم الجهاز · ④ اختبارات اتّصال/طباعة/أبعاد/معايرة بسبب فشل واضح
//  ⑤ معرّف مهمّة فريد: لا تكرار · ⑥ سجلّ الأخطاء · ⑦ الرول المتّصل: فاصل صغير + خطّ قصّ بكلّ فاصل + مجموعات
//  ⑧ نافذة الإعدادات + الشريط داخل نافذة Phomemo
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const STUB = (name) => {
  window.__w = []; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { window.__w.push(Array.from(u)); } };
  const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } };
  const dev = { name, id: 'dev1', addEventListener() {}, gatt: { connected: true, connect: async () => ({ getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } };
  Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true });
};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-phomemo.js', 'gmt-print.js', 'gmt-print-ui.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.evaluate(() => localStorage.clear());
  await pg.evaluate(STUB, 'M110-1234');

  // ① السجلّ
  const R1 = await pg.evaluate(() => {
    const P = GMTPrint, p1 = P.addPrinter({ model: 'phomemo-m110', name: 'طابعة المستودع' }), p2 = P.addPrinter({ model: 'phomemo-m110', name: 'طابعة الشحن' });
    const m1 = P.addMedia({ name: 'رول 40×30', type: 'die-cut', w: 40, h: 30 }), m2 = P.copyMedia(m1.id, 'رول 50×30'); P.updateMedia(m2.id, { w: 50 });
    P.setSettings(p1.id, m1.id, { dens: 9, offX: 1 }); P.setSettings(p2.id, m1.id, { dens: 5 });
    return { n: P.printers().length, def: P.active().printer.id === p1.id, d1: P.settingsFor(p1.id, m1.id).dens, d2: P.settingsFor(p2.id, m1.id).dens, d3: P.settingsFor(p1.id, m2.id).dens, x: P.settingsFor(p1.id, m1.id).offX, ids: [p1.id, p2.id, m1.id, m2.id] };
  });
  ok(R1.n === 2 && R1.def, '① طابعتان؛ الأولى افتراضية');
  ok(R1.d1 === 9 && R1.d2 === 5 && R1.d3 === 12, '① إعدادات كلّ (طابعة×رول) مستقلّة: ' + [R1.d1, R1.d2, R1.d3]);
  await pg.reload(); await pg.setContent('<html><body></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-phomemo.js', 'gmt-print.js', 'gmt-print-ui.js']) await pg.addScriptTag({ url: H.BASE + f });
  await pg.evaluate(STUB, 'M110-1234');
  const R1b = await pg.evaluate((ids) => ({ n: GMTPrint.printers().length, x: GMTPrint.settingsFor(ids[0], ids[2]).offX, nm: GMTPrint.getPrinter(ids[0]).name }), R1.ids);
  ok(R1b.n === 2 && R1b.x === 1 && R1b.nm === 'طابعة المستودع', '① الإعدادات تبقى بعد تحديث الصفحة');

  // ② التحقّق
  const R2 = await pg.evaluate((ids) => {
    const P = GMTPrint, v = (o) => P.validate(o), a4 = P.addMedia({ name: 'A4', type: 'a4', w: 210, h: 297 }), wide = P.addMedia({ name: 'عريض', type: 'die-cut', w: 80, h: 40 }), cont = P.addMedia({ name: 'متّصل', type: 'continuous', w: 40, h: 30 });
    return { ok: v({ printerId: ids[0], mediaId: ids[2], labelW: 40, labelH: 30 }), wide: v({ printerId: ids[0], mediaId: wide.id }), a4: v({ printerId: ids[0], mediaId: a4.id }),
      big: v({ printerId: ids[0], mediaId: ids[2], labelW: 60, labelH: 30 }), cont: v({ printerId: ids[0], mediaId: cont.id, labelW: 40, labelH: 120 }), none: (() => { P.updatePrinter(ids[0], { enabled: false }); const r = v({ printerId: ids[0], mediaId: ids[2] }); P.updatePrinter(ids[0], { enabled: true }); return r; })() };
  }, R1.ids);
  ok(R2.ok.ok, '② مقاس صالح يمرّ');
  ok(!R2.wide.ok && /أكبر من أقصى عرض/.test(R2.wide.errors.join()), '② رول ٨٠مم على M110 ⇒ ممنوع: ' + R2.wide.errors[0]);
  ok(!R2.a4.ok && /A4/.test(R2.a4.errors.join()), '② A4 على طابعة ملصقات ⇒ ممنوع');
  ok(!R2.big.ok, '② تصميم ٦٠مم على رول ٤٠ ⇒ ممنوع: ' + R2.big.errors[0]);
  ok(R2.cont.ok && !R2.cont.warnings.length, '② رول متّصل: الطول حرّ وبلا تحذير (أمره 1F110B معروف — seq 2269)');
  ok(!R2.none.ok && /معطّلة/.test(R2.none.errors.join()), '② طابعة معطّلة ⇒ ممنوع');

  // ③ تعرّف
  const R3 = await pg.evaluate(async (ids) => { const d = await GMTPrint.identify(ids[0]); return { d, p: GMTPrint.getPrinter(ids[0]) }; }, R1.ids);
  ok(R3.d.model === 'phomemo-m110' && /M110-1234/.test(R3.d.note) && R3.d.mediaDetect === false && R3.d.autoCut === false, '③ تعرّف من اسم الجهاز + لا اكتشاف رول/قصّ آلي مُدَّعى: ' + R3.d.note);
  ok(R3.p.device && R3.p.device.name === 'M110-1234', '③ يُحفظ اسم الجهاز بالطابعة');

  // ④ اختبارات + ⑤ تكرار + ⑥ سجلّ
  await pg.evaluate(() => { window.__w.length = 0; });
  const R4 = await pg.evaluate(async (ids) => {
    const P = GMTPrint, c = await P.runTest('connect', ids[0], ids[2]), pr = await P.runTest('print', ids[0], ids[2]), dm = await P.runTest('dims', ids[0], ids[2]), cb = await P.runTest('calib', ids[0], ids[2]);
    const wide = P.addMedia({ name: 'ض', type: 'die-cut', w: 90, h: 30 }); const bad = await P.runTest('print', ids[0], wide.id);
    return { c, pr, dm, cb, bad, w: window.__w, log: P.getLog().length };
  }, R1.ids);
  ok(R4.c.ok && R4.pr.ok && R4.dm.ok && R4.cb.ok, '④ اختبار اتّصال + طباعة + أبعاد + معايرة ⇒ نجحت');
  ok(R4.w.filter(a => a[0] === 0x1d && a[1] === 0x76).length === 3, '④ ثلاث مهامّ GS v 0 وصلت للطابعة');
  ok(!R4.bad.ok && /أكبر من أقصى عرض/.test((R4.bad.errors || []).join()), '④ مقاس أكبر من الطابعة ⇒ يُمنع قبل الإرسال مع السبب');
  const R5 = await pg.evaluate(async (ids) => {
    const P = GMTPrint, cv = P.testCanvas('print', P.getPrinter(ids[0]), P.getMedia(ids[2]), {}); window.__w.length = 0;
    const j = { id: 'job_fixed_1', labelW: 40, labelH: 30, printerId: ids[0], mediaId: ids[2], copies: 1 };
    const a = await P.printCanvas(cv, j), n1 = window.__w.length, b2 = await P.printCanvas(cv, j); return { a, b2, same: n1 === window.__w.length, log: P.getLog().slice(0, 2) };
  }, R1.ids);
  ok(R5.a.ok && R5.b2.duplicate && R5.same, '⑤ نفس معرّف المهمّة لا يُرسَل مرّتين (ضغط متكرّر/تحديث)');
  ok(R5.log.length && R5.log[0].op && R5.log.some(e => e.reason), '⑥ السجلّ التقني: طابعة · مهمّة · وقت · سبب · نتيجة');
  // فشل اتّصال
  await pg.evaluate(() => { Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => { const e = new Error('x'); e.name = 'NotFoundError'; throw e; } }, configurable: true }); GMTPhomemo.disconnect(); GMTPhomemo._S.dev = null; });
  const R6 = await pg.evaluate(async (ids) => await GMTPrint.runTest('connect', ids[0], ids[2]), R1.ids);
  ok(!R6.ok && /ما انختارت طابعة/.test(R6.error), '④ فشل الاتّصال يشرح السبب لا رسالة عامّة: ' + R6.error);
  await pg.evaluate(STUB, 'M110-1234');

  // ⑦ الرول المتّصل
  const R7 = await pg.evaluate(() => {
    const mk = (h) => { const c = document.createElement('canvas'); c.width = 320; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, h); g.fillStyle = '#000'; g.fillRect(40, 10, 240, h - 20); return c; };
    const cvs = [mk(240), mk(240), mk(240), mk(240), mk(240)], s = GMTPrint.stripCanvas(cvs, { dpm: 8, gapMm: 3, groups: ['A', 'A', 'B', 'B', 'B'] });
    const g = s.canvas.getContext('2d'), d = g.getImageData(0, 0, s.canvas.width, s.canvas.height).data, px = (x, y) => d[(y * s.canvas.width + x) * 4] < 128;
    return { h: s.canvas.height, cuts: s.cuts, row: s.cuts.map(c => ({ line: px(100, c.y) || px(101, c.y) || px(105, c.y), edge: px(2, c.y) })), nTall: GMTPrint.stripsFor(Array.from({ length: 20 }, () => mk(240)), { dpm: 8, maxMm: 400 }).length };
  });
  ok(R7.h === 5 * 240 + 3 * 24 + 1 * 40, '⑦ ارتفاع الشريط = ٥ ملصقات + ٣ فواصل ٣مم + فاصل مجموعة ٥مم (' + R7.h + ')');
  ok(R7.cuts.length === 4 && R7.cuts.filter(c => c.group).length === 1 && R7.row.every(r => r.edge), '⑦ ٤ أماكن قصّ (واحد منها حدّ مجموعة) + علامتا حافّة');
  ok(R7.nTall >= 2, '⑦ شريط طويل يُقسَّم تلقائياً بحدّ أقصى للطول (٢٠ ملصقاً ⇒ ' + R7.nTall + ' شرائط)');
  // الطباعة الفعلية بشريط متّصل
  await pg.evaluate(() => { window.__w.length = 0; });
  const R8 = await pg.evaluate(async () => { const n = await GMTPhomemo.printItems([{ name: 'أ', barcode: '111111', qty: 3, grp: 'c1' }, { name: 'ب', barcode: '222222', qty: 2, grp: 'c2' }], { w: 40, h: 30, dens: 12, name: true, code: true, strip: true }); return { n, w: window.__w }; });
  const heads = R8.w.filter(a => a[0] === 0x1d && a[1] === 0x76), hh = heads[0] ? (heads[0][6] | (heads[0][7] << 8)) : 0;
  ok(R8.n === 5 && heads.length === 1, '⑦ ٥ ملصقات بالشريط المتّصل ⇒ مهمّة واحدة (لا مهمّة لكلّ ملصق): ' + heads.length);
  ok(hh > 5 * 220 && hh < 5 * 240 + 6 * 40, '⑦ الشريط مدموج وهوامشه صغيرة جداً (الارتفاع ' + hh + ' نقطة ≈ ' + Math.round(hh / 8) + 'مم لـ٥ ملصقات ٣٠مم)');

  // ⑧ الواجهة
  await pg.evaluate(() => { GMTPrint.openSettings('printers'); });
  await pg.waitForSelector('#gmt-prs', { timeout: 5000 });
  const T8 = await pg.evaluate(() => document.querySelector('#gmt-prs').innerText);
  ok(/تعرّف على الطابعة/.test(T8) && /طابعة المستودع/.test(T8) && /غير مثبتين|غير مدعومة|USB/.test(T8), '⑧ نافذة الإعدادات: الطابعات + تعرّف + قدرات المنصّة');
  for (const t of ['media', 'set', 'tests', 'log']) { await pg.click('#gmt-prs [data-t="' + t + '"]'); await pg.waitForTimeout(100); }
  const T9 = await pg.evaluate(() => document.querySelector('#gmt-prs').innerText);
  ok(/المهمّات|السجلّ|آخر \d+ عملية/.test(T9), '⑧ كلّ التبويبات تفتح بلا أخطاء');
  await pg.evaluate(() => { document.querySelector('#gmt-prs')._gmtClose(); localStorage.removeItem('gmt_phomemo_v1'); GMTPhomemo.open([{ name: 'ط', barcode: '6290000123456', qty: 1 }], { base: location.origin ? '' : '' }); });
  await pg.waitForSelector('#gmt-pm [data-prbar]', { timeout: 5000 }); await pg.waitForTimeout(400);
  const T10 = await pg.evaluate(() => document.querySelector('#gmt-pm [data-prbar]').innerText);
  ok(/طابعة/.test(T10) && /إعدادات الطباعة/.test(T10), '⑧ نافذة Phomemo فيها شريط الطابعة/الرول + زرّ ⚙️: ' + T10.replace(/\s+/g, ' ').slice(0, 70));
  const SAIN = ['حمص — جوره الشياح — شارع الحمرا بناء 5', 'حلب - الفرقان، جانب الصيدلية', 'درعا دوار الحمامة جانب الفرن 0933123456', 'حماة — محردة · جانب الهرم المالي ☎ 0989555892', 'إدلب — دوار المحراب · مقابل المتحف أول طريق بنش ☎ 0965112164', 'الحسكة — دير الزور', 'حلب  توصيل. الى العنوان  فندق الريغا', 'حمص جوره الشياح بجانب الفرن 0933123456'], SAEX = ['حمص — جوره الشياح', 'حلب — الفرقان', 'درعا — دوار الحمامة', 'حماة — محردة', 'إدلب — دوار المحراب', 'الحسكة — دير الزور', 'حلب', 'حمص — جوره الشياح'];
  const SA = await pg.evaluate((l) => l.map(x => GMTPrint.shortArea(x)), SAIN);
  ok(JSON.stringify(SA) === JSON.stringify(SAEX), '⑨ shortArea بصيغ عناوين الفروع الفعلية (محافظة — حيّ · تفصيل ☎ هاتف): المحافظة + الحيّ فقط: ' + SA.join(' | '));
  const SB = { 'جورة الشياح': 'جورة الشياح', 'شحن مسارات  ادلب فرع سرمدا': 'إدلب — سرمدا', 'شركة شحن المفتي فرع حلب الفرقان': 'حلب — الفرقان', 'برامكة دمشق': 'دمشق — برامكة', 'درعا — خلف دوار الحمامة · جانب مدرسة ☎ 0900000000': 'درعا — دوار الحمامة', 'الحسكة — الحسكة · خلف الجامع': 'الحسكة', 'حماة ساحة العاصي': 'حماة — ساحة العاصي', 'حلب — شارع بارون · ساحة الكرنك': 'حلب — شارع بارون', 'شركة القدموس  العنوان مدينة القدموس': 'القدموس', 'مصياف شركة مسارات غالبا': 'مصياف', 'لاذقية زراعة': 'اللاذقية — زراعة' };
  const SC = await pg.evaluate((l) => l.map(x => GMTPrint.shortArea(x)), Object.keys(SB)), bad = Object.values(SB).filter((v, i) => v !== SC[i]);
  ok(!bad.length, '⑨ اسم المنطقة فقط من نصوص حرّة (بلا اسم الشركة ولا التفصيل · seq 2261): ' + SC.join(' | '));
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
