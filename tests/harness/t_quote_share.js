// (seq B1068 ⇐ A1369) عرض السعر ⇒ «💬 إرسال على واتساب»:
//  A1369 «هون ياخد وتس اب اعمال مباشرة · واذا ادخلت رقم زبون مباشرة ياخدني لمحادثته»
//  ① صورة العرض (فيها البند) بتتجهّز وبتنسخ ⇐ واتساب **بزنس** مباشرة (أندرويد: intent بحزمة w4b) على محادثة رقم الزبون بنصّ العرض
//  ② بلا رقم ⇐ واتساب بزنس «أرسل لمين» · كمبيوتر ⇐ wa.me بالرقم
//  ③ النسخ ما زبط ⇐ الصورة بتنزل وبيقلّك أرفقها · ④ التجهيز طوّل ⇐ زرّ واحد «افتح واتساب بزنس» (المتصفّح بيمنع الفتح بلا لمسة)
//  ⑤ رقم دولي (+971…) ما بيتخربط لـ963
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('quote.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5000 });
  await pg.evaluate(() => {
    window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; };
    window.__built = []; window.__copy = true; window.__delay = 0; window.__dl = [];
    GMTShare._buildImage = async html => { window.__built.push(/عدسة تجربة/.test(html)); if (window.__delay) await new Promise(z => setTimeout(z, window.__delay)); return new Blob(['x'], { type: 'image/jpeg' }); };
    GMTShare.copyImage = async () => window.__copy;
    GMTShare.download = (b, n) => { window.__dl.push(n); };
    document.getElementById('q-manual').click();
    const n = document.querySelector('#q-items [data-f="name"]'); n.value = 'عدسة تجربة'; n.dispatchEvent(new Event('input', { bubbles: true }));
    const pr = document.querySelector('#q-items [data-f="price"]'); if (pr) { pr.value = '120'; pr.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  const send = async (phone, android) => {
    await pg.evaluate(([phone, android]) => { window.__opened = []; document.getElementById('q-phone').value = phone;
      Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => android ? 'Mozilla/5.0 (Linux; Android 14)' : 'Mozilla/5.0 (X11; Linux x86_64)' }); }, [phone, android]);
    await pg.click('#q-wa');
    await pg.waitForFunction(() => window.__opened.length > 0 || !!document.querySelector('.gmtask-ov'), null, { timeout: 8000 }).catch(() => {});
    return pg.evaluate(() => ({ url: decodeURIComponent(window.__opened.slice(-1)[0] || ''), note: window.__qWaNote || '', built: window.__built.slice(-1)[0] }));
  };
  /* ① أندرويد + رقم ⇐ بزنس على محادثته مباشرة */
  let r = await send('0933 123 456', true);
  ok(r.built === true && /^intent:\/\/send\?phone=963933123456&text=/.test(r.url) && /package=com\.whatsapp\.w4b/.test(r.url) && /عدسة تجربة/.test(r.url) && /منسوخة/.test(r.note),
    '① أندرويد: الصورة انتسخت ⇐ واتساب بزنس مباشرة على محادثة الزبون بنصّ العرض: ' + r.url.slice(0, 90));
  /* ② بلا رقم ⇐ بزنس «أرسل لمين» · كمبيوتر ⇐ wa.me بالرقم */
  r = await send('', true);
  ok(/^intent:\/\/send\?text=/.test(r.url) && /w4b/.test(r.url), '② بلا رقم ⇐ واتساب بزنس يختار المحادثة: ' + r.url.slice(0, 60));
  r = await send('0933123456', false);
  ok(/^https:\/\/wa\.me\/963933123456\?text=/.test(r.url), '② كمبيوتر ⇐ wa.me لمحادثة الرقم: ' + r.url.slice(0, 50));
  /* ③ النسخ ما زبط ⇐ نزلت الصورة وبيقلّك أرفقها — وبرضو بيفتح المحادثة */
  await pg.evaluate(() => { window.__copy = false; });
  r = await send('0933123456', true);
  const dl = await pg.evaluate(() => window.__dl.slice(-1)[0] || '');
  ok(/عرض سعر/.test(dl) && /نزلت/.test(r.note) && /w4b/.test(r.url), '③ ما انتسخت ⇐ الصورة نزلت + «أرفقها» + المحادثة انفتحت: ' + JSON.stringify({ dl, note: r.note }));
  /* ④ التجهيز طوّل ⇐ زرّ «افتح واتساب بزنس» (لمسة جديدة) */
  await pg.evaluate(() => { window.__copy = true; window.__delay = 3800; });
  r = await send('0933123456', true);
  const dlg = await pg.evaluate(() => { const o = document.querySelector('.gmtask-ov'); return o ? o.textContent : ''; });
  ok(!r.url && /افتح واتساب بزنس/.test(dlg) && /963933123456/.test(dlg), '④ طوّل التجهيز ⇐ زرّ واحد لفتح المحادثة: ' + dlg.replace(/\s+/g, ' ').slice(0, 80));
  await pg.evaluate(() => { const b = [...document.querySelectorAll('.gmtask-ov button')].find(x => /افتح واتساب بزنس/.test(x.textContent)); b && b.click(); });
  await sleep(500);
  const after = await pg.evaluate(() => decodeURIComponent(window.__opened.slice(-1)[0] || ''));
  ok(/^intent:\/\/send\?phone=963933123456/.test(after), '④ كبسة الزرّ ⇐ انفتحت محادثة الزبون ببزنس');
  /* ⑤ رقم دولي */
  const intl = await pg.evaluate(() => [GMTWhatsApp.digits('+971 50 123 4567'), GMTWhatsApp.digits('00971501234567'), GMTWhatsApp.digits('+963 933 123 456'), GMTWhatsApp.digits('0933123456'), GMTWhatsApp.digits('933123456')]);
  ok(intl.join(',') === '971501234567,971501234567,963933123456,963933123456,963933123456', '⑤ رقم دولي بيضلّ صحيح والسوري بكلّ صيغه: ' + intl.join(','));
  const real = errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
