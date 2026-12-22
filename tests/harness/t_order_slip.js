// (PRT-F22 · seq 2216) ملصق الأوردر الصغير ٤٨مم: رسم أبيض/أسود مقروء + علامة مائية منقّطة + طباعة من الأوردرات
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1000, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-print.js', 'gmt-print-tpl.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.evaluate((b) => { localStorage.clear(); GMTTpl.setBase(b); GMTPrint.ensureDefaults(); }, H.BASE);
  const r = await pg.evaluate(async () => { const RM = GMTPrint.addMedia({ name: 'رول متّصل 40', type: 'continuous', w: 40, h: 80 }); const t = GMTTpl.get('sys_orderslip'); const d = { order: 'ORD-0412', receiver: 'لوجين الأحمد', phone: '0933 123 456', address: 'حلب — الفرقان، شارع الأمير، بناء ٥ طابق ٣ بجانب الصيدلية', branch: 'فرع دمشق', custom1: 'شركة الشحن: الأمل', amount: '$142', custom2: '٣ قطع' }; const o = await GMTTpl.renderTemplate(t, d, { dpm: 8 }); const c = o.canvas, g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0, gray = 0; for (let i = 0; i < g.length; i += 4) { const v = g[i + 3] ? (g[i] + g[i + 1] + g[i + 2]) / 3 : 255; if (v < 128) ink++; else if (v < 250) gray++; } const wm = t.els.filter(e => e.wm).length; const M = GMTPrint.media().filter(m => m.w === 48 && m.h === 66)[0]; const tl = GMTPrint.validate({ labelW: GMTTpl.printSize(t, RM).w, labelH: GMTTpl.printSize(t, RM).h, mediaId: RM.id }); return { w: c.width, h: c.height, errs: o.errors, warns: o.warnings, ink, gray, wm, kind: t.kind, tv: tl }; });
  ok(r.kind === 'order' && r.w === 640 && r.h === 272, 'القالب 80×34مم = 640×272 نقطة (أفقي كصورة المالك) — ' + r.w + '×' + r.h);
  ok(!r.errs.length, 'لا أخطاء رسم: ' + JSON.stringify(r.errs));
  ok(r.ink > 6000, 'فيه حبر كافٍ: ' + r.ink);
  ok(r.wm === 0, 'بلا علامة مائية ولا تنقيط (المالك seq 2228: «لا نقاط ولا خطوط بكسلية»)');
  ok(!r.tv.errors.length, 'يمرّ تحقّق الطابعة/الرول (٥٠مم) بلا أخطاء: ' + JSON.stringify(r.tv.errors));
  // المنتج المدمج: ٠٫٣ كثافة ⇒ الحبر المائي أقلّ من ٢٥٪ من مساحة الشعار
  const wmInk = await pg.evaluate(async () => { const t = GMTTpl.get('sys_orderslip'); t.els.forEach(e => { if (!e.wm) e.hide = true; }); const o = await GMTTpl.renderTemplate(t, {}, { dpm: 8 }), d = o.canvas.getContext('2d').getImageData(0, 0, o.canvas.width, o.canvas.height).data; let n = 0, gr = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] < 128) n++; else if (d[i] < 250) gr++; } return n * 1000 + gr; });
  const wmGray = wmInk % 1000; const wmN = Math.floor(wmInk / 1000);
  ok(wmN === 0, 'لا عنصر علامة مائية (' + wmN + ')');
  ok(wmGray === 0, 'العلامة المائية تنقيط ١-بت صرف (بلا رماديّ يتشوّه بالحراري)');
  // (المالك seq 2260) الصندوق الأسود يعرض مع الرقم ويبقى داخل الإطار، والطباعة مدوّرة بعرض الراس
  const P = await pg.evaluate(async () => {
    const t = JSON.parse(JSON.stringify(GMTTpl.get('sys_orderslip'))); t.els.forEach(x => { delete x.hide; }); const e = t.els.find(x => x.name === 'المبلغ'), out = [];
    for (const amount of ['$0.00', '250,000 S.P', '1,250,000 S.P', '125,500,000 S.P']) {
      const o = await GMTTpl.renderTemplate(t, { receiver: 'زبون', phone: '0900000000', address: 'حلب', custom1: 'المفتي', amount }, { dpm: 8 }), y = Math.round((e.y + e.h / 2) * 8) + 0, x0 = Math.round((e.x - 1) * 8), W = 640 - x0, g = o.canvas.getContext('2d');
      const top = g.getImageData(x0, y - 16, W, 1).data, cols = []; for (let i = 0; i < W; i++) if (top[i * 4] < 128) cols.push(i + x0); const inBox = cols.filter(c => c < 622);
      out.push({ w: Math.max(...inBox) - Math.min(...inBox) + 1, r: Math.max(...inBox), err: o.errors.length });
    }
    const f = await GMTTpl.renderTemplate(t, { amount: '$1' }, { dpm: 8 }), k = GMTTpl.toPrint(f.canvas, t, 8), s = GMTTpl.printSize(t), n = GMTTpl.toPrint(f.canvas, t, 8, { w: 38, h: 80 }); return { nw: n.width, out, k: [k.width, k.height], s };
  });
  ok(P.out[0].w < P.out[1].w + 1 && P.out[1].w < P.out[2].w && P.out[3].w >= P.out[2].w - 6, 'الصندوق الأسود يعرض مع طول الرقم: ' + P.out.map(x => x.w).join(' ⇐ '));
  ok(P.out.every(x => !x.err && x.r < 616), 'أكبر رقم (تسع خانات S.P) يبقى داخل الإطار');
  ok(P.nw === 304, 'رول ٣٨مم: الصورة بعرضه بالضبط (304 نقطة) والملصق كامل');
  ok(P.k[0] === 384 && P.k[1] === 640 && P.s.w === 48 && P.s.h === 80, 'الطباعة بالطول: 384×640 نقطة = 48×80مم (رول 50×80 أو متّصل)');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
