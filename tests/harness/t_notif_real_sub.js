// (WAR-F09 · HOME · بلاغ زبون ٢٤ ك١) «تفعيل» الإشعارات كان ياخد إذن المتصفّح بس وبلا اشتراك ⇐ ما بيوصل شي. الزرّ لازم يوصّل لاشتراك فعلي.
const H = require('./h.js'), fs = require('fs'), path = require('path'); let bad = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const perm = (p, seen, sub) => `try{Object.defineProperty(Notification,'permission',{get:()=>'${p}'});Notification.requestPermission=async()=>{window.__asked=1;return 'granted'};${seen ? `localStorage.setItem('gmt_notif_prompted','${seen}');` : `localStorage.removeItem('gmt_notif_prompted');`}
Object.defineProperty(navigator.serviceWorker,'getRegistration',{value:async()=>({pushManager:{getSubscription:async()=>${sub ? '({})' : 'null'}}})});}catch(_){}`;
(async () => {
  await H.seed();
  const card = async (init, page) => { const o = await H.open(page || 'search.html', { w: 390, h: 844, mobile: true, wait: 2500, init }); const r = await o.pg.evaluate(() => { const b = document.getElementById('gmt-nf'), a = document.getElementById('gmt-nf-ok'); return { b: !!b, href: a && decodeURIComponent(a.getAttribute('href') || ''), h: a && a.offsetHeight, t: b && b.innerText.replace(/\s+/g, ' '), over: document.documentElement.scrollWidth - innerWidth }; }); return { o, r }; };
  const [a, b, c, d, e] = await Promise.all([card(perm('default')), card(perm('default', '1')), card(perm('granted', '1')), card(perm('granted', '1', true)), card(perm('denied'))]);
  ok(a.r.b && a.r.href === 'ابق_على_اطلاع.html' && a.r.h >= 44 && a.r.over <= 0, 'بحث الكفالة: «تفعيل» يفتح صفحة الاشتراك الفعلي: ' + JSON.stringify(a.r));
  ok(!/كفالتك/.test(a.r.t || ''), 'النصّ ما بيوعد بإشعارات كفالة مو موجودة');
  ok(!b.r.b, 'اللي سكّرها قبل ما بترجعله'); ok(c.r.b, 'اللي فعّل قبل بلا اشتراك بترجعله الدعوة'); ok(!d.r.b, 'المشترك فعلاً ما بتبيّن عنده'); ok(!e.r.b, 'اللي رفض الإذن ما منلحّ عليه');
  await a.o.pg.click('#gmt-nf-x'); ok(await a.o.pg.evaluate(() => !document.getElementById('gmt-nf') && localStorage.getItem('gmt_notif_prompted') === '2'), '✕ بتسكّرها وبتضلّ مسكّرة');
  const pg = c.o.pg; await Promise.all([pg.waitForURL(/اطلاع|%D8%A7/, { timeout: 15000, waitUntil: 'domcontentloaded' }), pg.click('#gmt-nf-ok')]); await pg.waitForSelector('#b-save', { timeout: 10000 });
  ok(await pg.evaluate(() => /pushManager\.subscribe/.test(document.documentElement.innerHTML) && document.querySelectorAll('#opts input').length > 3), 'صفحة «ابقَ على اطلاع» فتحت وفيها الاشتراك واختيار النوع');
  await Promise.all([a, b, c, d, e].map(x => x.o.browser.close()));

  const S = 'site.html', [s1, s2, s3, s4, s5] = await Promise.all([card(perm('default'), S), card(perm('default', '1'), S), card(perm('granted', '1'), S), card(perm('granted', '1', true), S), card(perm('denied'), S)]);
  ok(s1.r.b && s1.r.href === 'ابق_على_اطلاع.html' && s1.r.h >= 44 && s1.r.over <= 0, 'الموقع الرسمي: «تفعيل» يفتح صفحة الاشتراك الفعلي: ' + JSON.stringify(s1.r));
  ok(!s2.r.b && s3.r.b && !s4.r.b && !s5.r.b, 'الموقع: مسكّرة ⇐ لأ · إذن بلا اشتراك ⇐ بترجع · مشترك ⇐ لأ · رافض ⇐ لأ: ' + [s2, s3, s4, s5].map(x => x.r.b).join());
  await s1.o.pg.click('#gmt-nf-x'); ok(await s1.o.pg.evaluate(() => !document.getElementById('gmt-nf') && localStorage.getItem('gmt_notif_prompted') === '2'), 'الموقع: ✕ بتسكّرها وبتضلّ مسكّرة');
  await Promise.all([s3.o.pg.waitForURL(/اطلاع|%D8%A7/, { timeout: 15000, waitUntil: 'domcontentloaded' }), s3.o.pg.click('#gmt-nf-ok')]); ok(true, 'الموقع: الكبسة وصلت لصفحة الاشتراك');
  await Promise.all([s1, s2, s3, s4, s5].map(x => x.o.browser.close()));

  const h = await H.open('home.html', { init: H.ADMIN_INIT + ';' + perm('default'), w: 390, h: 844, mobile: true, wait: 4500 });
  const r = await h.pg.evaluate(async () => {
    const out = {}; window.__en = []; const real = window.GMTPush; out.real = typeof (real && real.enable);
    const hit = async (res) => { const s = document.getElementById('dev-slot') || document.body; const x = document.createElement('button'); x.setAttribute('data-act', 'notif'); (document.querySelector('[data-act="notif"]') || s.appendChild(x)).click(); await new Promise(z => setTimeout(z, 250)); return document.getElementById('toast').textContent; };
    real.enable = async t => { __en.push(t); return { ok: true }; }; out.good = await hit(); real.enable = async t => { __en.push(t); return { ok: false, msg: 'سبب واضح' }; }; out.badm = await hit(); real.enable = async () => { throw new Error('انقطع النت'); }; out.thr = await hit(); out.calls = __en; return out;
  });
  ok(r.real === 'function' && r.calls.length === 2 && r.calls[0].includes('pos') && r.calls[0].includes('orders'), 'الرئيسية: زرّ الموظّف بيشترك فعلياً: ' + JSON.stringify(r.calls));
  ok(/تفعّلت/.test(r.good) && r.badm === 'سبب واضح' && /انقطع/.test(r.thr), 'وبيقول النتيجة أو السبب: ' + [r.good, r.badm, r.thr].join(' | '));
  await h.browser.close();
  /* حارس: طلب الإذن بلا اشتراك ممنوع بأيّ صفحة */
  const R = path.resolve(__dirname, '../..'), WAIT = [], bare = fs.readdirSync(R).filter(f => /\.(html|js)$/.test(f) && !WAIT.includes(f) && !/btnindex|whatsnew/.test(f)).filter(f => { const t = fs.readFileSync(path.join(R, f), 'utf8'); return /Notification\.requestPermission\(/.test(t) && !/pushManager\.subscribe|GMTStoreOnboard\.open|GMTPush/.test(t); });
  ok(!bare.length, 'ولا صفحة بتاخد الإذن وبتنسى الاشتراك: ' + bare.join(' · '));
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 400)); process.exit(1); });
