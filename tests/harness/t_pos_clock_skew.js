// (POS-F05 · seq A1157/A1348) ساعة الخادم بنقطة البيع: جهاز تاريخه مقدّم ٣ أيام ⇐ اللي بينكتب بالقاعدة (إقفال اليوم · الاستلام · الكوبون …)
// بياخد وقت الخادم · ملخّص «اليوم» من أوّل يوم الخادم · تنبيه للموظّف إنّ ساعة جهازه غلط · وفحص ثابت: ما في `xxx_at: new Date()` بنقطة البيع.
const H = require('./h.js');
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const SKEW = `;(function(){ const RD = Date, skew = 3 * 86400e3; window.Date = class extends RD { constructor(...a) { if (!a.length) super(RD.now() + skew); else super(...a); } static now() { return RD.now() + skew; } }; })();`;
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT + SKEW, w: 390, h: 800, wait: 7000 });
  await pg.evaluate(() => { window.__toasts = []; const st = window.showToast; window.showToast = (m, t) => { window.__toasts.push(m); return st(m, t); }; GMTClock.warned = false; return GMTClock.sync(true); }); await sleep(300);
  const r = await pg.evaluate(() => ({ off: GMTClock.offset, synced: GMTClock.synced, iso: _srvIso(), today: _srvToday(), start: _srvDayStart().toISOString(), dev: new Date().toISOString(),
    toast: window.__toasts.join(' | ') }));
  const realNow = Date.now();
  const realToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  ok(r.synced && Math.abs(r.off + 3 * 86400e3) < 60e3, 'الفرق انحسب من الخادم (≈ −٣ أيام): ' + Math.round(r.off / 3600e3) + ' ساعة');
  ok(Math.abs(Date.parse(r.iso) - realNow) < 60e3 && Math.abs(Date.parse(r.dev) - realNow) > 86400e3, 'الوقت اللي بينكتب = وقت الخادم مو الجهاز: ' + r.iso + ' (الجهاز ' + r.dev.slice(0, 10) + ')');
  ok(r.today === realToday, 'تاريخ إقفال اليوم = تاريخ الخادم بدمشق: ' + r.today);
  ok(r.start.slice(0, 10) <= realToday && Date.parse(r.start) <= realNow && realNow - Date.parse(r.start) < 86400e3, 'أوّل «اليوم» بملخّص الصندوق من الخادم: ' + r.start);
  ok(/ساعة هالجهاز مقدّمة 3 يوم/.test(r.toast), 'الموظّف بيشوف تنبيه «ساعة هالجهاز مقدّمة ٣ يوم»: ' + r.toast.slice(0, 90));
  /* بلا خادم (الرابط فشل) ⇐ ساعة الجهاز متل قبل — ما بيوقف الشغل */
  const fb = await pg.evaluate(async () => { const f = window.fetch; window.fetch = () => Promise.reject(new Error('x')); GMTClock.offset = 0; await GMTClock.sync(true); window.fetch = f; return { off: GMTClock.offset, iso: _srvIso() }; });
  ok(fb.off === 0 && !!fb.iso, 'الخادم ما ردّ ⇐ بيكمّل بساعة الجهاز بلا خطأ');
  /* فحص ثابت: كلّ وقت بينكتب بالقاعدة من نقطة البيع ⇐ _srvIso/_srvToday */
  const src = fs.readFileSync(path.join(__dirname, '../../pos.html'), 'utf8');
  const bad = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /\b(\w+_at|close_date|last_login)\s*:\s*new Date\(/.test(l)).map(([n]) => n);
  ok(!bad.length, 'ما في «xxx_at: new Date()» بنقطة البيع: ' + JSON.stringify(bad));
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
