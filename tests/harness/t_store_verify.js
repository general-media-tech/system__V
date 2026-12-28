// (STO-F31e) «تحقّق من رقمك عبر تيليغرام»: مطفي = التسجيل متل ما هو · بلا بوت (503) ما بتبيّن · ناجح · لاحقاً · رجوع · رمز غلط/منتهي/مقفول · انقطاع
// الخادم هون محاكاة لعقد دالّة store-verify (مو كودها). الأرقام والرموز وهمية. لقطة: SHOT=مسار
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const EP = 'https://push.example/v1', CODE = '123456';
const INIT = `try{ if(!sessionStorage.getItem('t')){ localStorage.clear(); sessionStorage.setItem('t','1'); } localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_store_gate_off','1'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); localStorage.setItem('gmt_store_push_on','1'); localStorage.setItem('gmt_store_push_ep','${EP}'); }catch(e){}
 window.Notification = function(){}; Notification.permission='granted'; Notification.requestPermission = async () => 'granted'; window.PushManager = window.PushManager || function(){};`;
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'a', name: 'كاميرات' }], banners: [], products: [{ id: 'p', name: 'عدسة', price: 9, category_ids: ['a'], images: [] }] }]);
  await H.call('/rest/v1/gmt_subscribers', [{ id: 1, endpoint: EP }]);
  const o = await H.open('store.html', { init: INIT, wait: 5000 }), pg = o.pg, reg = [], files = [], sv = [];
  let mode = 'off', conf = '', n = 0;
  const J = (r, st, b) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(b) });
  await pg.route('**/functions/v1/store-verify/**', r => {
    const q = r.request(), route = q.url().split('/').pop(); if (q.method() === 'OPTIONS') return J(r, 200, {});
    const b = q.postDataJSON(); sv.push({ route, b, m: q.method() });
    if (mode === 'off') return J(r, 503, { ok: false, why: 'not_configured' });
    if (mode === 'abort') return r.abort();
    if (route === 'start') return mode === 'badlink' ? J(r, 200, { ok: true, token: 'x', hint: 'https://example.com/x' }) : mode === 'wait' ? J(r, 429, { ok: false, why: 'wait' }) : J(r, 200, { ok: true, token: 'tok' + (++n), hint: 'https://t.me/example_bot?start=tok' + n });
    if (conf === 'abort') return r.abort();
    if (conf) return J(r, 400, { ok: false, why: conf });
    return b.code === CODE && b.token === 'tok' + n ? J(r, 200, { ok: true }) : J(r, 400, { ok: false, why: 'code' });
  });
  pg.on('request', r => { if (/rpc\/gmt_store_register/.test(r.url())) reg.push({ u: r.url().split('/').pop(), b: r.postDataJSON() }); if (/gmt-store-verify\.js/.test(r.url())) files.push(1); });
  await pg.evaluate(() => { window.GMTIntro = { playVideo: async () => {} }; });
  const form = async (phone, name) => { reg.length = 0; sv.length = 0;
    await pg.evaluate(login => { GMTStoreOnboard.close(); localStorage.removeItem('gmt_store_reg'); const s = JSON.parse(localStorage.getItem('gmt_store_ob_v1') || '{}'); s.mode = login ? 'login' : 'new'; localStorage.setItem('gmt_store_ob_v1', JSON.stringify(s)); GMTStoreOnboard.open(); }, !name);
    await pg.waitForSelector('#gmt-ob [data-ob-phone]'); if (name) await pg.fill('#gmt-ob [data-ob-name]', name); await pg.fill('#gmt-ob [data-ob-phone]', phone); await pg.click('#gmt-ob [data-ob-act="register"]'); };
  const shown = () => pg.waitForSelector('#gmt-vf [data-vf=later]', { timeout: 8000 }).then(() => true, () => false);
  const type = async c => { await pg.fill('#gmt-vf input', c); await pg.click('#gmt-vf [data-vf=ok]'); await pg.waitForTimeout(400); };
  const vf = () => pg.evaluate(() => { const b = document.getElementById('gmt-vf'); if (!b) return null; const v = s => !b.querySelector(s).hidden; return { modal: b.dataset.gmtModal, txt: b.innerText, m: b.querySelector('.vf-m').textContent, href: b.querySelector('[data-vf=open]').href, open: v('[data-vf=open]'), form: v('form'), again: v('[data-vf=again]') }; });
  const regd = () => pg.waitForFunction(() => !!localStorage.getItem('gmt_store_reg'), null, { timeout: 8000 }).then(() => true, () => false);
  const obErr = () => pg.evaluate(() => (document.querySelector('#gmt-ob [data-ob-err]') || {}).textContent || '');
  const KEYS = 'p_city,p_endpoint,p_login,p_name,p_phone', same = p => reg.length === 1 && reg[0].u === 'gmt_store_register' && Object.keys(reg[0].b).sort().join() === KEYS && reg[0].b.p_phone === p;

  console.log('— ① مطفي');
  const src = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  ok((src('store.html').match(/GMT_STORE_VERIFY_ON\s*=[^=]/g) || []).length === 1 && await pg.evaluate(() => window.GMT_STORE_VERIFY_ON === false), 'العلم بمكان واحد وقيمته false');
  await form('0900000001', 'زبون أوّل'); ok(await regd() && same('0900000001'), 'التسجيل متل اليوم: نفس النداء ونفس الحقول');
  ok(!sv.length && !files.length && !(await vf()), 'ولا طلب تحقّق ولا ملفّ ولا نافذة');

  console.log('— ② شغّال بالمتجر والخادم ما بيقدّمه');
  await pg.evaluate(() => { window.GMT_STORE_VERIFY_ON = true; window.__seen = 0; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(x => { if (x.id === 'gmt-vf') window.__seen++; }))).observe(document.body, { childList: true }); });
  let i = 10;
  for (const [m, t] of [['off', '503 not_configured'], ['abort', 'انقطاع'], ['badlink', 'رابط مو t.me'], ['wait', 'wait']]) { mode = m; const p = '09000000' + (++i); await form(p, 'زبون'); ok(await regd() && same(p) && sv.length === 1 && await pg.evaluate(() => window.__seen === 0), t + ' ⇒ النافذة ما بيّنت والتسجيل كمّل'); }

  console.log('— ③ المسار الناجح');
  mode = 'on'; await form('0900000002', 'زبون ثانٍ'); ok(await shown(), 'النافذة بيّنت'); let v = await vf();
  ok(v.modal === 'store-verify' && v.href === 'https://t.me/example_bot?start=tok' + n && v.open && v.form && !v.again && v.txt.includes('0900000002') && /اختيارية/.test(v.txt), 'رابط تيليغرام + الخانة + الرقم + «اختيارية»');
  ok(!reg.length && sv[0].route === 'start' && JSON.stringify(sv[0].b) === '{"phone":"0900000002"}', 'start {phone} وبلا تسجيل قبل القرار');
  if (process.env.SHOT) { await pg.waitForTimeout(400); await pg.screenshot({ path: process.env.SHOT }); }
  const fit = await pg.evaluate(() => { const s = document.querySelector('#gmt-vf .vf-s'), r = s.getBoundingClientRect(); return s.scrollWidth <= s.clientWidth && r.left >= 0 && r.right <= innerWidth && [...s.querySelectorAll('button,a')].filter(b => !b.hidden).every(b => b.getBoundingClientRect().height >= 44); });
  ok(fit, 'بلا طفح أفقي وكلّ زرّ ٤٤px وفوق');
  await type('12345'); ok(/ستّة أرقام/.test((await vf()).m) && sv.length === 1, '٥ أرقام ⇒ رسالة وبلا طلب');
  await type('000000'); v = await vf(); ok(/غير صحيح/.test(v.m) && v.form, 'رمز غلط ⇒ رسالة والخانة باقية');
  conf = 'abort'; await type(CODE); v = await vf(); ok(/تعذّر الاتصال/.test(v.m) && v.form, 'انقطاع عند التأكيد ⇒ رسالة وبيقدر يعيد'); 
  conf = 'something_new'; await type(CODE); ok(/تعذّر التحقّق/.test((await vf()).m), 'سبب غير معروف ⇒ رسالة عامّة'); conf = '';
  await type(CODE.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])); ok(await regd() && !(await vf()) && same('0900000002'), 'الرمز الصحّ بأرقام عربية ⇒ تسجيل عادي');
  ok(JSON.stringify(sv[sv.length - 1].b) === JSON.stringify({ phone: '0900000002', token: 'tok' + n, code: CODE }), 'confirm {phone,token,code}');

  console.log('— ④ «لاحقاً» · رجوع');
  await form('0900000003', 'زبون ثالث'); await shown(); await pg.click('#gmt-vf [data-vf=later]'); ok(await regd() && same('0900000003') && !sv.some(x => x.route === 'confirm'), '«لاحقاً» ⇒ التسجيل بيكمّل');
  for (const [t, f] of [['✕', () => pg.click('#gmt-vf [data-vf=close]')], ['Esc', () => pg.keyboard.press('Escape')], ['رجوع الهاتف', () => pg.evaluate(() => history.back())]]) {
    await form('0900000004', 'زبون رابع'); await shown(); await pg.waitForTimeout(400); await f(); await pg.waitForTimeout(900);
    ok(!(await vf()) && !reg.length && /لم يكتمل/.test(await obErr()) && await pg.evaluate(() => { const b = document.querySelector('#gmt-ob [data-ob-act=register]'); return !b.disabled && document.querySelector('#gmt-ob [data-ob-phone]').value === '0900000004'; }), t + ' ⇒ رجوع للنموذج والرقم باقي وبلا تسجيل'); }

  console.log('— ⑤ منتهي/مقفول ⇒ رابط جديد');
  for (const w of ['expired', 'locked']) { await form('0900000005', 'زبون خامس'); await shown(); conf = w; await type(CODE); v = await vf(); ok((w === 'expired' ? /انتهت صلاحية/ : /عدد المحاولات/).test(v.m) && v.again && !v.form && !v.open, w + ' ⇒ «طلب رابط جديد» بس');
    conf = ''; mode = 'wait'; await pg.click('#gmt-vf [data-vf=again]'); await pg.waitForTimeout(300); v = await vf(); ok(/بعد قليل/.test(v.m) && v.again, 'wait ⇒ رسالة'); mode = 'on';
    const old = n; await pg.click('#gmt-vf [data-vf=again]'); await pg.waitForTimeout(300); v = await vf(); ok(n === old + 1 && v.href.endsWith('tok' + n) && v.form && !v.again && !v.m, 'رابط جديد'); await pg.click('#gmt-vf [data-vf=close]'); await pg.waitForTimeout(200); }

  console.log('— ⑥ «لديّ حساب» برقم مو مسجَّل ⇒ إنشاء حساب بلا سؤال تاني');
  await form('0900000006'); await shown(); await type(CODE); ok(/غير مسجَّل/.test(await obErr()), 'غير مسجَّل ⇒ رسالة');
  await form('0900000006', 'زبون سادس'); ok(await regd() && !sv.length, 'كمّل بلا تحقّق مرّة تانية');

  ok(!/=>|`|\b(let|const|async|await)\b|\binset:|[;{]gap:/.test(src('gmt-store-verify.js').replace(/\/\*[\s\S]*?\*\//g, '')), 'الملفّ ES5 وبلا gap/inset');
  const E = o.errs.filter(x => !/Failed to load|404|503/.test(x)); ok(!E.length, 'بلا أخطاء صفحة ' + E.join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
