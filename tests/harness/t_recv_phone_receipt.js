// (ORD-F44 · seq A1442 «تقرا الرقم من الايصال فورا · اعرف مكانه بالايصال») 📱 جوال المستلم من إيصال المفتي
// مكانه: الجدول العلوي · السطر «الموبايل» · النصّ اليسار (المرسل اليه) — النصّ اليمين جوال المرسل (نحن) ⇐ ما بينقرا
// ① قراءة إيصال مطبوع ⇐ آخر ٤ المستلم مو المرسل  ② حراري باهت ومصغّر  ③ صورة مدارة ٩٠°  ④ وحدات: أرقام متفرّقة/‎+963/تواريخ
// ⑤ ربط ثابت: الإيصال الوارد بيمرّر r4 لسؤال الشركة وبيعبّي الخانة
const H = require('./h.js');
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '../..');

(async () => {
  /* ⑤ ثابت */
  const inb = fs.readFileSync(path.join(ROOT, 'gmt-inbound.js'), 'utf8');
  ok(/lookupSender\(got\.number, got\.company, r4\)/.test(inb) && (inb.match(/GMTReceipt\.readRecvPhone\(file/g) || []).length === 2 && /setIf\('phone4', rcv\.phone4\)/.test(inb),
    '⑤ الوارد: جوال الإيصال بيدخل بسؤال الشركة (r4) وبيعبّي خانة آخر ٤ — بالطريقين (رفع سريع + النموذج)');
  /* (ORD-F47 · seq A1446) بس للشحنات الجاية · بيبلّش مع الرفع بالتوازي مع الرقم · اتّجاه الـQR من الماسح القديم */
  const ord = fs.readFileSync(path.join(ROOT, 'orders.html'), 'utf8'), rc = fs.readFileSync(path.join(ROOT, 'gmt-receipt.js'), 'utf8');
  ok(!/readRecvPhone/.test(ord), '⑦ الأوردرات الطالعة ما بتقرا الجوال من الإيصال (جوال الزبون موجود بالأوردر)');
  ok(/readRecvPhone\(file, \{ rotP: upP/.test(inb) && /onUpright: function \(u\) \{ upOk\(u\); \}/.test(inb) && /opts\.onUpright\(/.test(rc),
    '⑧ قراءة الجوال بتبلّش مع الرفع (بالتوازي مع الرقم) وبتاخد اتّجاه الإيصال من QR قارئ الرقم (readMufti.onUpright)');

  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { w: 1366, h: 900, wait: 4500, mobile: false, init: H.ADMIN_INIT });
  await pg.addScriptTag({ url: H.BASE + 'lib/zxing.min.js?v=20261003' });
  await pg.addScriptTag({ content: fs.readFileSync(__dirname + '/mufti_gen.js', 'utf8') });
  const has = await pg.evaluate(() => !!(window.GMTReceipt && GMTReceipt.readRecvPhone));
  ok(has, 'GMTReceipt.readRecvPhone محمّل بالأوردرات');

  /* ④ وحدات */
  const u = await pg.evaluate(() => {
    const P = GMTReceipt._phonesOf, R = GMTReceipt._receiverPhoneOf;
    return {
      spaced: P('الموبايل: 0985 167 100'), intl: P('+963 985167100'), date: P('17/10/2026 12:30'),
      ltr: R('المرسل اليه x\nالموبايل : 0939773715 الموبايل: 0985167100', { left: false, rtl: false }),
      rtl: R('الموبايل: 0985167100 الموبايل : 0939773715', { left: false, rtl: true }),
      one: R('0985167100', { left: false, rtl: false }), left: R('الموبايل: 0985167100', { left: true })
    };
  });
  ok(u.spaced.join() === '985167100' && u.intl.join() === '985167100' && !u.date.length, '④ أرقام: متفرّقة ' + u.spaced + ' · دولي ' + u.intl + ' · تاريخ ⇐ ولا رقم');
  ok(u.ltr && u.ltr.phone4 === '3715' && u.rtl && u.rtl.phone4 === '3715' && !u.one && u.left && u.left.phone4 === '7100',
    '④ سطر بجوالين: المستلم هو اللي باليسار (OCR إنكليزي = أوّل · عربي = آخر) · جوال وحيد بلا جهة ⇐ ما بنخمّن');

  const run = (o) => pg.evaluate(async (o) => {
    let cv = window.__mrcpt(o.r);
    if (o.deg) cv = window.__degrade(cv, o.deg);
    if (o.rot) cv = window.__rotCv(cv, o.rot);
    const blob = await new Promise(z => cv.toBlob(z, 'image/jpeg', 0.9)), f = new File([blob], 'r.jpg', { type: 'image/jpeg' });
    const t0 = performance.now(), r = await GMTReceipt.readRecvPhone(f, o.opts || {});
    return { r, ms: Math.round(performance.now() - t0) };
  }, o);

  /* ① مطبوع */
  const a = await run({ r: { printed: '00123456', qrLeft: '00123456', qrRight: '00123456' } });
  ok(a.r && a.r.phone4 === '7100', '① إيصال مطبوع ⇐ جوال المستلم ••' + (a.r && a.r.phone4) + ' (المرسل ••3715 ما انقرا) · ' + (a.r && a.r.via && a.r.via.how) + ' · ' + a.ms + 'ms');
  const a0 = await run({ r: { printed: '00123456' }, opts: { rot: 0 } });
  ok(a0.r && a0.r.phone4 === '7100' && a0.r.steps === 1 && a0.ms < 1500, '⑨ سريع: الاتّجاه معروف (QR) ⇐ قراءة وحدة لخانة الموبايل · ' + a0.ms + 'ms');
  const b = await run({ r: { printed: '00123457', phone1: '0944000111', phone2: '0933222444' } });
  ok(b.r && b.r.phone4 === '2444', '① مستلم تاني ⇐ ••' + (b.r && b.r.phone4) + ' · ' + (b.r && b.r.via && b.r.via.how));
  /* ② حراري باهت */
  const c = await run({ r: { printed: '00123458', thermal: true, phone2: '0957333888' }, deg: { scale: 0.7, blur: 0.6 } });
  ok(c.r && c.r.phone4 === '3888', '② حراري باهت مصغّر ⇐ ••' + (c.r && c.r.phone4) + ' · ' + c.ms + 'ms');
  /* ③ مدار */
  const d = await run({ r: { printed: '00123459', phone2: '0966555222' }, rot: 90 });
  ok(d.r && d.r.phone4 === '5222', '③ صورة مدارة ٩٠° (بلا اتّجاه معروف) ⇐ ••' + (d.r && d.r.phone4) + ' · ' + d.ms + 'ms');
  /* بلا جوال مستلم ⇐ null (ما بنعطي جوال المرسل) */
  const e = await run({ r: { printed: '00123460', phone2: ' ' } });
  ok(!e.r || e.r.phone4 !== '3715', '⑥ خانة المستلم فاضية ⇐ ما بيرجع جوال المرسل: ' + JSON.stringify(e.r));

  const real = errs.filter(x => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::|Estimating resolution|Warning: |Detected/.test(x));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
