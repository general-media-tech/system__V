// (PRT-F21 · PROMPT 2 · seq 2211) طبقة القوالب: رسم حقيقي بالمليمتر + متغيّرات + تحقّق + مخزن/نسخ/استيراد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  await pg.addScriptTag({ url: H.BASE + 'gmt-print-tpl.js?t=' + Date.now() }); await pg.evaluate((b) => { GMTTpl.setBase(b); localStorage.clear(); }, H.BASE);
  // ① كلّ القوالب الجاهزة تُرسم بلا أخطاء وبأبعاد المليمتر الصحيحة
  const R1 = await pg.evaluate(async () => { const out = []; for (const t of GMTTpl.SYS) { const r = await GMTTpl.renderTemplate(t, GMTTpl.sampleData()); const d = r.canvas.getContext('2d').getImageData(0, 0, r.w, r.h).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) ink++; out.push({ id: t.id, w: r.w, h: r.h, e: r.errors, ink, tw: t.w, th: t.h }); } return out; });
  ok(R1.length === 11, '① ١١ قالباً جاهزاً (+ملصق الأوردر الصغير؛ صغير/متوسّط/كبير/باركود/تسلسلي/كرتونة/شحنة/كفالة/معلومات/مخصّص)');
  ok(R1.filter(x => x.id !== 'sys_custom').every(x => x.e.length === 0 && x.ink > 200), '① كلّها تُرسم بلا أخطاء وفيها حبر: ' + R1.filter(x => x.e.length).map(x => x.id + ':' + x.e[0]).join(' | '));
  ok(R1.every(x => x.w === Math.round(x.tw * 8 / 8) * 8 && x.h === Math.round(x.th * 8)), '① الأبعاد = المليمتر × ٨ نقاط');
  // ② العربي + المتغيّرات
  const R2 = await pg.evaluate(async () => { const t = GMTTpl.newTpl({ w: 40, h: 12, els: [GMTTpl.E.t({ text: 'اسم: {{name}} {{missing_x}}', x: 1, y: 1, w: 38, h: 10, size: 4 })] }); const r = await GMTTpl.renderTemplate(t, { name: 'كاميرا Canon 700D جديدة' }); const d = r.canvas.getContext('2d').getImageData(0, 0, r.w, r.h).data; let ink = 0, minx = 999, maxx = 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (d[(y * r.w + x) * 4] < 128) { ink++; if (x < minx) minx = x; if (x > maxx) maxx = x; } return { ink, minx, maxx, w: r.w, miss: r.missing }; });
  ok(R2.ink > 300 && R2.minx >= 0 && R2.maxx <= R2.w, '② نصّ عربي+لاتيني مختلط يُرسم داخل الحدود (حبر ' + R2.ink + ')');
  ok(R2.miss.includes('missing_x'), '② متغيّر غير موجود يُسجَّل كحقل فارغ');
  // ③ التحقّق
  const R3 = await pg.evaluate(async () => {
    const E = GMTTpl.E, mk = (els, w, h) => GMTTpl.newTpl({ w: w || 40, h: h || 30, els }), rn = (t, d) => GMTTpl.renderTemplate(t, d || {});
    return {
      ean: await rn(mk([E.b({ format: 'EAN13', value: '123' })])), ar128: await rn(mk([E.b({ value: 'منتج' })])), empty: await rn(mk([E.b({ value: '{{nothing}}' })])),
      narrow: await rn(mk([E.b({ value: '62900001234566290000123456629000012345', x: 1, w: 12, h: 8 })])), tinyqr: await rn(mk([E.q({ value: 'https://example.com/very/long/url/for/qr/code/test', w: 8, h: 8 })])),
      small: await rn(mk([E.t({ text: 'نص صغير جداً جداً جداً', size: .8, w: 6, h: 1 })])), out: await rn(mk([E.t({ x: 35, w: 10 })]), { name: 'x' }), lowimg: await rn(mk([E.i({ src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAD0lEQVQIW2NkYGD4z0AEAAAXAAH/wcdZ3gAAAABJRU5ErkJggg==', w: 20, h: 10 })])),
      media: GMTTpl.checkAgainstMedia(mk([E.t({ x: 0, y: 0, w: 40, h: 5 })]), { w: 40, h: 30, type: 'die-cut', margins: { t: 2, r: 2, b: 2, l: 2 } }) }; });
  ok(R3.ean.errors.some(e => /EAN-13/.test(e)), '③ EAN-13 بقيمة قصيرة ⇒ خطأ');
  ok(R3.ar128.errors.some(e => /العربية/.test(e)), '③ Code128 بحروف عربية ⇒ خطأ يقترح QR');
  ok(R3.empty.errors.some(e => /فارغة/.test(e)), '③ باركود فارغ ⇒ خطأ');
  ok(R3.narrow.errors.concat(R3.narrow.warnings).some(e => /لا يتّسع|أرقّ/.test(e)), '③ باركود طويل بعرض صغير ⇒ تحذير/خطأ: ' + (R3.narrow.errors[0] || R3.narrow.warnings[0]));
  ok(R3.tinyqr.warnings.concat(R3.tinyqr.errors).some(e => /QR/.test(e)), '③ QR صغير ⇒ تحذير');
  ok(R3.small.warnings.some(e => /صغير جداً/.test(e)), '③ نصّ أصغر من ١٫٦مم ⇒ تحذير');
  ok(R3.out.warnings.some(e => /يخرج عن حدود/.test(e)), '③ عنصر خارج الملصق ⇒ تحذير');
  ok(R3.lowimg.warnings.some(e => /دقّة الصورة/.test(e)), '③ صورة منخفضة الدقّة ⇒ تحذير');
  ok(R3.media.length === 1, '③ عنصر خارج منطقة الطباعة الآمنة للرول ⇒ تحذير');
  // ④ تغيير المقاس
  const R4 = await pg.evaluate(() => { const t = GMTTpl.get('sys_medium'), a = GMTTpl.resizeTemplate(t, 50, 30), c = GMTTpl.resizeTemplate(t, 30, 20), k = GMTTpl.resizeTemplate(t, 30, 20, 'keep'); return { aw: a.tpl.w, aBar: a.tpl.els[1].w, cBar: c.tpl.els[1].w, kOut: k.outside.length, cOut: c.outside.length }; });
  ok(R4.aw === 50 && Math.abs(R4.aBar - 38 * 50 / 40) < .05 && R4.cOut === 0 && R4.kOut > 0, '④ تغيير المقاس: تحجيم نسبي (٣٨⇒' + R4.aBar + ') · «إبقاء» يُظهر العناصر الخارجة (' + R4.kOut + ')');
  // ⑤ المخزن
  const R5 = await pg.evaluate(() => {
    const T = GMTTpl, out = {}; let sysErr = ''; try { T.save(T.get('sys_small')); } catch (e) { sysErr = e.message; }
    const t = T.newTpl({ name: 'قالبي', kind: 'product', w: 40, h: 30, els: [T.E.t({})] }), s1 = T.save(t, 'علي'), v1 = s1.v; s1.els.push(T.E.b({})); const s2 = T.save(s1, 'علي'); const s3 = T.save(Object.assign({}, s2, { els: s2.els.slice(0, 1).concat([T.E.q({})]) }), 'علي');
    out.v = [v1, s2.v, s3.v]; out.hist = T.get(t.id).history.length; const rr = T.restore(t.id, 2); out.restored = rr.els.length; out.sysErr = sysErr;
    const dup = T.duplicate('sys_large', 'نسخة كبير'); out.dup = !dup.sys && dup.els.length === 3 && dup.els[0].id !== T.get('sys_large').els[0].id;
    T.setDefault('product', dup.id); out.def = T.defaultFor('product').id === dup.id; out.defK = T.defaultFor('serial').id;
    const ex = T.exportTpl([t.id]); out.exOk = JSON.parse(ex).gmtTpl === 1; const imp = T.importTpl(ex); out.imp = imp.length === 1 && imp[0].id !== t.id && /مستورد/.test(imp[0].name);
    let bad = []; try { T.importTpl('{"gmtTpl":9,"list":[]}'); } catch (e) { bad.push(e.message); } try { T.importTpl('xx'); } catch (e) { bad.push(e.message); } try { T.importTpl({ gmtTpl: 1, list: [{ name: 'x', w: 0, h: 0, els: [] }] }); } catch (e) { bad.push(e.message); } out.bad = bad;
    T.saveDraft(Object.assign({}, t, { name: 'مسوّدة' })); out.draft = T.getDraft(t.id).tpl.name; T.save(s3); out.draftGone = !T.getDraft(t.id);
    out.rm = T.remove(t.id) && !T.get(t.id); out.keepSys = !!T.get('sys_small'); out.tid = t.id; return out; });
  ok(/للقراءة فقط/.test(R5.sysErr), '⑤ القالب الجاهز لا يُحفَظ فوقه (للقراءة فقط)');
  ok(R5.v[0] === 1 && R5.v[1] === 2 && R5.v[2] === 3 && R5.hist === 2, '⑤ كلّ تعديل تصميم = نسخة جديدة + تاريخ (' + R5.v + ' · تاريخ ' + R5.hist + ')');
  ok(R5.restored === 2, '⑤ استعادة نسخة سابقة');
  ok(R5.dup && R5.def && R5.defK === 'sys_serial', '⑤ نسخ قالب جاهز · افتراضي لكلّ نوع عملية (والباقي من الجاهز)');
  ok(R5.exOk && R5.imp, '⑤ تصدير/استيراد: الاستيراد ينشئ نسخة بمعرّف جديد ولا يستبدل');
  ok(R5.bad.length === 3 && /غير متوافق/.test(R5.bad[0]) && /JSON/.test(R5.bad[1]) && /غير صالح/.test(R5.bad[2]), '⑤ استيراد ملفّ غير متوافق/تالف/قالب فاسد ⇒ مرفوض: ' + R5.bad.join(' | '));
  ok(R5.draft === 'مسوّدة' && R5.draftGone, '⑤ مسوّدة تلقائية تُستعاد وتُمسح بعد الحفظ');
  ok(R5.rm && R5.keepSys, '⑤ حذف قالب المستخدم لا يمسّ الجاهزة');
  await pg.reload(); await pg.setContent('<html></html>'); await pg.addScriptTag({ url: H.BASE + 'gmt-print-tpl.js?t=' + Date.now() });
  const R6 = await pg.evaluate(() => ({ n: GMTTpl.list().filter(t => !t.sys).length, def: GMTTpl.defaultFor('product').name }));
  ok(R6.n >= 2 && /نسخة كبير/.test(R6.def), '⑥ القوالب والافتراضي يبقون بعد تحديث الصفحة');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
