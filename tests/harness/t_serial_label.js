// (WAR-D01h) «🔤 صورة الملصق»: الرقم التسلسلي النصّي من صورة الملصق — محلّي، مرشّحون للاختيار، لا حفظ تلقائي
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  /* ① ربط الواجهات (ثابت) */
  const pos = fs.readFileSync('pos.html', 'utf8'), gr = fs.readFileSync('guarantee.html', 'utf8');
  ok(/id="ps-lbl"/.test(pos) && /GMTScan\.serialPhoto/.test(pos), 'نقطة البيع: زرّ 🔤 جنب 📷 يستدعي serialPhoto');
  ok(/btn-serial-label/.test(gr) && /gmt-serial\.js/.test(gr), 'الكفالة: زرّ «صورة الملصق» + gmt-serial.js محمّل');
  const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 5000 });
  /* ② المرشّحون من نصّ */
  const c = await pg.evaluate(() => {
    const f = GMTScan.serialCandidates;
    return { a: f(['Canon', 'S/N: AB12CD345', 'MADE IN JAPAN']).map(x => x.code), b: f(['IMEI: 356938035643809']).map(x => x.kind), none: f(['Made in Japan', 'Canon LP-E8']).length };
  });
  ok(c.a.includes('AB12CD345'), 'ملصق «S/N: AB12CD345» ⇒ مرشّح AB12CD345');
  ok(c.b[0] === 'imei', 'IMEI بـLuhn ⇒ مرشّح من نوع imei');
  ok(c.none === 0, 'نصّ بلا رقم ⇒ لا مرشّحين (لا تخمين)');
  /* ③ نافذة الاختيار: لا حفظ إلا بنقرة */
  const pick = await pg.evaluate(() => {
    let got = null; const ov = GMTScan.serialChoose(GMTScan.serialCandidates(['S/N: AB12CD345']), (code, how) => { got = [code, how]; });
    const before = got; const modal = ov.getAttribute('data-gmt-modal');
    ov.querySelector('[data-serial-cand]').click();
    return { before, got, modal, gone: !document.getElementById('gmt-serial-pick') };
  });
  ok(pick.before === null && pick.got && pick.got[0] === 'AB12CD345' && pick.got[1] === 'label', 'ما ينحفظ شي قبل النقر · النقر يرجّع الرقم');
  ok(pick.modal === 'static' && pick.gone, 'النافذة data-gmt-modal وتنغلق بعد الاختيار');
  /* ④ OCR حقيقي محلّي على صورة ملصق مرسومة (بلا باركود) */
  const real = await pg.evaluate(async () => {
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 500; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 500); g.fillStyle = '#000'; g.font = 'bold 54px Arial';
    g.fillText('Canon LP-E8', 60, 140); g.fillText('S/N: AB12CD345', 60, 260); g.fillText('MADE IN JAPAN', 60, 380);
    try { const r = await GMTScan.serialFromSource(cv, { timeout: 25000 }); return { c: r.cands.map(x => x.code), bar: r.barcode }; } catch (e) { return { err: String(e) }; }
  });
  console.log('   ocr:', JSON.stringify(real));
  ok(real.c && real.c.some(x => /AB12CD345/.test(x)), 'OCR محلّي من صورة ملصق ⇒ مرشّح AB12CD345 (بلا باركود)');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + pass); process.exit(fails ? 1 : 0);
})();
