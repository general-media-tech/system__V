// ORD-F49b — عقد قارئ سات: الباركود أولاً، OCR لاتيني محلي، وإلغاء سريع بلا شبكة.
const H = require('./h.js');
const assert = require('node:assert/strict');
let pass = 0;
const ok = (v, m) => { assert.ok(v, m); pass++; };
(async () => {
  const { browser, pg, errs, r404 } = await H.open('orders.html', { w: 390, h: 844, wait: 1800, mobile: true });
  try {
    const ready = await pg.evaluate(async () => {
      window.__gmtSatOcrTexts = []; window.__gmtSatOcrCalls = 0;
      window.Tesseract = { createWorker: async () => ({
        setParameters: async () => {},
        recognize: async () => { window.__gmtSatOcrCalls++; return { data: { text: window.__gmtSatOcrTexts.length ? window.__gmtSatOcrTexts.shift() : '' } }; }
      }) };
      const c = document.createElement('canvas'); c.width = 100; c.height = 140;
      c.getContext('2d').fillRect(0, 0, c.width, c.height);
      const blob = await new Promise(resolve => c.toBlob(resolve, 'image/png'));
      window.__gmtSatTestFile = new File([blob], 'sat-contract-white.png', { type: 'image/png' });
      return { hasReader: !!(GMTReceipt && typeof GMTReceipt.readSat === 'function') };
    });
    ok(ready.hasReader, 'GMTReceipt.readSat مُصدّرة');

    const barcode = await pg.evaluate(async () => {
      let calls = 0, callback = [];
      GMTReceipt.readTracking = async (file, opts) => { calls++; window.__satTrackOpts = opts; return { number: 'SAT115861072', raw: 'SAT 115861072', all: ['SAT 115861072'] }; };
      const r = await GMTReceipt.readSat(window.__gmtSatTestFile, { onTracking: t => callback.push(t) });
      return { r, calls, callback, opts: window.__satTrackOpts, ocrCalls: window.__gmtSatOcrCalls };
    });
    ok(barcode.r.tracking.status === 'barcode', 'حالة الباركود = barcode');
    ok(barcode.r.tracking.number === 'SAT115861072', 'رقم الباركود موحّد إلى SAT + 9');
    ok(barcode.r.barcode.raw === 'SAT 115861072', 'يحفظ النص الخام للباركود');
    ok(barcode.calls === 1 && barcode.opts.ocr === false, 'يبدأ بمسح باركود واحد مع تعطيل OCR داخله');
    ok(barcode.opts.budgetMs === 8000, 'ميزانية قراءة الباركود الافتراضية 8 ثوانٍ');
    ok(barcode.callback.length === 1 && barcode.callback[0].status === 'barcode', 'onTracking يُستدعى مرة واحدة عند ظهور الباركود');
    ok(barcode.ocrCalls === 0, 'عند نجاح الباركود لا يبدأ OCR (وفق ترتيب F49b)');

    const printed = await pg.evaluate(async () => {
      GMTReceipt.readTracking = async () => ({ number: null, all: [] });
      window.__gmtSatOcrTexts = ['ملصق الشحن SAT 220000001'];
      return GMTReceipt.readSat(window.__gmtSatTestFile);
    });
    ok(printed.tracking.status === 'printed' && printed.tracking.number === 'SAT220000001', 'OCR يقرأ الرقم المطبوع عند غياب الباركود');
    ok(printed.printed.number === 'SAT220000001' && printed.reader === 'sat', 'النتيجة تميّز الرقم المطبوع وقارئ سات');

    const rotated = await pg.evaluate(async () => {
      GMTReceipt.readTracking = async () => ({ number: null, all: [] });
      window.__gmtSatOcrTexts = ['لا يوجد رقم في الوضع الأصلي', 'SAT 440000005', '', ''];
      const r = await GMTReceipt.readSat(window.__gmtSatTestFile, { rot: 90 });
      return { status: r.tracking.status, number: r.tracking.number, rot: r.rot, remaining: window.__gmtSatOcrTexts.length };
    });
    ok(rotated.status === 'printed' && rotated.number === 'SAT440000005' && rotated.rot === 90, 'زاوية opts.rot تُجرَّب بعد الصورة الأصلية لا قبلها');
    ok(rotated.remaining === 2, 'يتوقف OCR عند أول زاوية تقرأ رقم سات');

    const none = await pg.evaluate(async () => {
      GMTReceipt.readTracking = async () => ({ number: null, all: [] });
      window.__gmtSatOcrTexts = ['', '', '', ''];
      return GMTReceipt.readSat(window.__gmtSatTestFile);
    });
    ok(none.tracking.status === 'none' && none.tracking.number === null, 'لا رقم في الباركود أو OCR ⇒ none');
    ok(none.printed === null, 'لا يخترع رقماً مطبوعاً عند غياب القراءة');

    const supplied = await pg.evaluate(async () => {
      GMTReceipt.readTracking = async () => { throw new Error('يجب ألا يُستدعى'); };
      window.__gmtSatOcrTexts = ['', '', '', ''];
      return GMTReceipt.readSat(window.__gmtSatTestFile, { codes: { raw: 'SAT330000004', all: [] } });
    });
    ok(supplied.tracking.status === 'barcode' && supplied.tracking.number === 'SAT330000004', 'opts.codes يُستخدم دون إعادة قراءة الباركود');

    const cancelled = await pg.evaluate(async () => {
      GMTReceipt.readTracking = async () => ({ number: null, all: [] });
      const t0 = performance.now(), r = await GMTReceipt.readSat(window.__gmtSatTestFile, { cancel: () => true });
      return { ms: performance.now() - t0, cancelled: r.cancelled };
    });
    ok(cancelled.cancelled === true && cancelled.ms < 1000, 'الإلغاء يتوقف قبل OCR خلال أقل من ثانية');
    ok(errs.length === 0, 'لا أخطاء JavaScript أو console: ' + errs.join(' | '));
    ok(r404.length === 0, 'لا موارد محلية 404: ' + r404.join(', '));
    console.log(`ALL PASS (${pass})`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
