// (PRT-F22 · seq 2216) ملصق الأوردر الصغير ٤٨مم: رسم أبيض/أسود مقروء + علامة مائية منقّطة + طباعة من الأوردرات
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1000, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-print.js', 'gmt-print-tpl.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.evaluate((b) => { localStorage.clear(); GMTTpl.setBase(b); GMTPrint.ensureDefaults(); }, H.BASE);
  const r = await pg.evaluate(async () => { const t = GMTTpl.get('sys_orderslip'); const d = { order: 'ORD-0412', receiver: 'لوجين الأحمد', phone: '0933 123 456', address: 'حلب — الفرقان، شارع الأمير، بناء ٥ طابق ٣ بجانب الصيدلية', branch: 'فرع دمشق', custom1: 'شركة الشحن: الأمل', amount: '$142', custom2: '٣ قطع' }; const o = await GMTTpl.renderTemplate(t, d, { dpm: 8 }); const c = o.canvas, g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0, gray = 0; for (let i = 0; i < g.length; i += 4) { const v = g[i + 3] ? (g[i] + g[i + 1] + g[i + 2]) / 3 : 255; if (v < 128) ink++; else if (v < 250) gray++; } const wm = t.els.filter(e => e.wm).length; const M = GMTPrint.media().filter(m => m.w === 48 && m.h === 79)[0]; const tl = GMTPrint.validate({ labelW: t.w, labelH: t.h, mediaId: M && M.id }); return { w: c.width, h: c.height, errs: o.errors, warns: o.warnings, ink, gray, wm, kind: t.kind, tv: tl }; });
  ok(r.kind === 'order' && r.w === 384 && r.h === 632, 'القالب 48×79مم = 384×632 نقطة (عرض الطابعة الكامل) — ' + r.w + '×' + r.h);
  ok(!r.errs.length, 'لا أخطاء رسم: ' + JSON.stringify(r.errs));
  ok(r.ink > 6000, 'فيه حبر كافٍ: ' + r.ink);
  ok(r.wm === 1, 'علامة مائية واحدة (شعار منقّط بكثافة خفيفة خلف النصّ)');
  ok(!r.tv.errors.length, 'يمرّ تحقّق الطابعة/الرول (٥٠مم) بلا أخطاء: ' + JSON.stringify(r.tv.errors));
  // المنتج المدمج: ٠٫٣ كثافة ⇒ الحبر المائي أقلّ من ٢٥٪ من مساحة الشعار
  const wmInk = await pg.evaluate(async () => { const t = GMTTpl.get('sys_orderslip'); t.els.forEach(e => { if (!e.wm) e.hide = true; }); const o = await GMTTpl.renderTemplate(t, {}, { dpm: 8 }), d = o.canvas.getContext('2d').getImageData(0, 0, o.canvas.width, o.canvas.height).data; let n = 0, gr = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] < 128) n++; else if (d[i] < 250) gr++; } return n * 1000 + gr; });
  const wmGray = wmInk % 1000; const wmN = Math.floor(wmInk / 1000);
  ok(wmN > 300 && wmN < 288 * 288 * .3, 'العلامة المائية موجودة لكنّها خفيفة (' + wmN + ' نقطة من ' + 288 * 288 + ')');
  ok(wmGray === 0, 'العلامة المائية تنقيط ١-بت صرف (بلا رماديّ يتشوّه بالحراري)');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
