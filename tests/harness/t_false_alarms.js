// (27 ك1 · سجلّ الأخطاء) إنذارات كاذبة، وكلّ وحدة معها عكسها: العطل الحقيقي بيضلّ ينكتب
//  ① «قاعدةٌ لا تردّ: MAIN» والنت هو الضعيف · ② «نفس الكتابة تكرّرت» على gmt_audit · ③ gmt-admin «شبكة» حرج من نت الزبون
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const J = { contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } };
const log = (pg, f) => pg.evaluate(f => JSON.parse(localStorage.getItem('gmt_bugs_v3') || '[]').filter(e => new RegExp(f).test(e.type + ' ' + e.msg + ' ' + e.detail)).map(e => ({ sev: e.sev, type: e.type, msg: e.msg, count: e.count })), f);
const clear = pg => pg.evaluate(() => { GMTBug.clear(); });
(async () => {
  await H.seed();
  const { browser, ctx, pg } = await H.open('inventory.html', { w: 1280, h: 900, mobile: false, wait: 6000 });

  console.log('① الفحص الذاتي');
  const MAIN = 'https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/gmt_orders*';
  await ctx.route(MAIN, r => r.abort('connectionreset'));
  await ctx.route('**/favicon.ico?net=*', r => r.abort('connectionreset'));
  const seen = t => pg.evaluate(t => localStorage.setItem('gmt_selfcheck_gone', JSON.stringify({ at: Date.now(), dbs: t })), ['MAIN']);
  await seen(); let r = await pg.evaluate(() => GMTSelfCheck.checkDatabase());
  ok(r.level === 'info' && /ضعيف/.test(r.title) && !/متوقّفة|محذوف/.test(r.title), 'MAIN ساكتة وموقعنا كمان ما بيردّ ⇒ «النت ضعيف» مو اتّهام: ' + r.level + ' ' + r.title);
  ok(await pg.evaluate(() => !!localStorage.getItem('gmt_selfcheck_gone')), 'والغياب المسجَّل من قبل ما انمسح');
  await ctx.unroute('**/favicon.ico?net=*');
  r = await pg.evaluate(() => GMTSelfCheck.checkDatabase());
  ok(r.level === 'bad' && /قاعدةٌ لا تردّ: MAIN/.test(r.title), 'العكس: موقعنا بيردّ وMAIN ساكتة للمرّة التانية ⇒ عطل: ' + r.title);
  await ctx.unroute(MAIN);

  console.log('② سجلّ التدقيق');
  let posts = []; const onReq = q => { if (q.method() === 'POST' && /\/gmt_audit/.test(q.url())) posts.push(JSON.parse(q.postData())); };
  await clear(pg); pg.on('request', onReq);
  const three = () => pg.evaluate(() => { const t = Date.now, k = t(); Date.now = () => k; const D = Date.prototype.toISOString; Date.prototype.toISOString = () => '2026-12-27T12:40:29.569Z';
    const p = ['price', 'wholesale_price', 'net_cost'].map(f => GMTAudit.log({ action: 'zz_test', entity: 'products', entityId: 'x1', field: f, oldValue: 1, newValue: 2, sovereign: false }));
    Date.now = t; const out = Promise.all(p); return out.finally(() => { Date.prototype.toISOString = D; }); });
  let res = await three(); posts = posts.filter(b => JSON.stringify(b).includes('zz_test'));
  ok(res.join() === 'true,true,true' && posts.length === 1 && posts[0].length === 3, '٣ حقول بنفس اللحظة ⇒ طلب واحد فيه ٣ سطور (' + posts.length + ')');
  ok(new Set((await H.call('/__dump', undefined, 'GET')).gmt_audit.filter(a => a.action === 'zz_test').map(a => a.field)).size === 3, 'والتلات سطور بالقاعدة');
  ok(!(await log(pg, 'تكرار.*gmt_audit')).length, 'ولا «خطر ازدواج»');
  await ctx.route('**/rest/v1/gmt_audit*', q => q.request().method() === 'POST' && q.request().postData()[0] === '[' ? q.fulfill(Object.assign({}, J, { status: 400, body: '{}' })) : q.fallback());
  res = await three(); ok(res.join() === 'true,true,true', 'القاعدة رفضت الدفعة ⇒ كلّ سطر لحاله وما ضاع شي');
  await ctx.unroute('**/rest/v1/gmt_audit*');
  let tries = 0; await ctx.route('**/rest/v1/gmt_audit*', q => { if (q.request().method() !== 'POST' || !q.request().postData().includes('zz_test')) return q.fallback(); tries++; return q.abort('connectionreset'); });
  await clear(pg); res = await three();
  ok(res.join() === 'false,false,false' && tries === 1 && (await log(pg, 'gmt_audit')).some(e => e.sev === 'crit'), 'العكس: السجلّ ما انكتب ⇒ حرج، وبلا إعادة ممكن تكرّر (' + tries + ')');
  await ctx.unroute('**/rest/v1/gmt_audit*');
  await clear(pg);
  await pg.evaluate(async () => { const f = () => fetch('https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/zz_dup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"a":1}' }).catch(() => 0); await f(); await f(); });
  ok((await log(pg, 'تكرّرت.*zz_dup')).length === 1, 'العكس: نفس الكتابة مرّتين عن جدّ ⇒ التحذير باقي');

  console.log('③ دخول الإدارة');
  let mode = 'cut', site = false;
  await ctx.route('**/functions/v1/gmt-admin', q => mode === 'cut' ? q.abort('connectionreset') : q.fulfill(Object.assign({}, J, { status: 500, body: '{"error":"boom"}' })));
  await ctx.route('**/favicon.ico?net=*', q => site ? q.fulfill({ status: 200, body: '' }) : q.abort('connectionreset'));
  const chk = () => pg.evaluate(() => GMTAuth.admin.tryLogin('فلان', '1234').then(x => x.error));
  await clear(pg); let m; for (let i = 0; i < 3; i++) m = await chk(); await pg.waitForTimeout(800);
  let L = await log(pg, 'gmt-admin');
  ok(/الإنترنت ضعيف/.test(m) && L.length === 1 && L[0].sev === 'warn' && L[0].count === 3, 'الدخول ٣ مرّات والنت مقطوع ⇒ المستخدم شاف الرسالة، والسجلّ تحذير واحد ' + JSON.stringify(L));
  /* حفظ كلمة سرّ بنفس الدقيقة ونفس العنوان: لازم يضلّ حرج */
  await pg.evaluate(() => { sessionStorage.setItem('gmt_adm_tok', 'a.' + (Date.now() + 1e7) + '.c'); return GMTAuth.setDb('sovereign', '12345').catch(e => e.message); });
  L = await log(pg, 'gmt-admin'); ok(L.some(e => e.sev === 'crit' && e.type === 'شبكة'), 'العكس: حفظ كلمة سرّ ضاع ⇒ حرج ' + JSON.stringify(L.map(e => e.sev)));
  await clear(pg); mode = '500'; await chk();
  L = await log(pg, 'gmt-admin'); ok(L.some(e => e.sev === 'crit' && e.type === 'HTTP 500'), 'العكس: الخادم رجّع 500 ⇒ حرج');
  await clear(pg); mode = 'cut'; await pg.waitForTimeout(5500); await clear(pg); site = true; await chk(); await pg.waitForTimeout(6500);
  L = await log(pg, 'gmt-admin'); ok(L.some(e => e.sev === 'crit' && /لا يردّ/.test(e.type)), 'العكس: الموقع بيردّ وخادم الدخول ساكت ⇒ حرج ' + JSON.stringify(L.map(e => e.type)));
  console.log('④ سجلّ الإصلاحات بيتعرّف على الرسائل المرصودة');
  global.window = {}; require('../../gmt-fixed-errors.js'); const FX = window.GMT_FIXED_ERRORS.filter(x => x.task === 'ALARMS-27K1'), hit = (t, m) => FX.some(x => new RegExp(x.re, 'i').test(m) && (!x.type || x.type === t));
  ok(hit('console', '🔴 قاعدةٌ لا تردّ: MAIN MAIN: المشروع') && hit('تكرار', 'نفس عملية الكتابة تكرّرت خلال ثانيتين — خطر ازدواج POST https://x/rest/v1/gmt_audit') && hit('شبكة', 'POST https://x/functions/v1/gmt-admin Failed to fetch') &&
    hit('HTTP 503', '<!DOCTYPE html><html dir="rtl"><h2>لا يوجد اتصال</h2>') && hit('HTTP 404', '<!DOCTYPE html>\n<html> GET https://x/old/p/index.json') && !hit('شبكة', 'POST https://x/rest/v1/invoices Failed to fetch'), 'الخمسة معروفين، وفاتورة ضايعة مو منهم');
  await browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
