// (CRIT-F02) رمز الإدارة (١٢ ساعة) بيتجدّد بصمت إذا الجهاز متذكّر نفس الأدمن — وما بيفتح إدارة لحدا مو داخل ولا بيبدّل حساب
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const run = async (name, o) => {
  const init = `(()=>{ const f=window.fetch; window.__n=0;
    const g=function(u,i){ if(/functions\\/v1\\/gmt-admin/.test(String(u))){ const b=JSON.parse((i&&i.body)||'{}'); if(b.a==='dev_restore'){ window.__n++; return Promise.resolve(new Response(JSON.stringify(${JSON.stringify(o.reply)}),{status:200})); } } return f.apply(this,arguments); };
    window.fetch=g;
    if(!sessionStorage.getItem('__i')){ sessionStorage.setItem('__i','1');
      localStorage.setItem('gmt_admin_devices_v2', ${JSON.stringify(JSON.stringify(o.dev || []))});
      ${o.admin ? `sessionStorage.setItem('gmt_admin_mode','1'); sessionStorage.setItem('gmt_admin_name','${o.admin}');` : ''}
      ${o.sess ? `sessionStorage.setItem('gmt_adm_sess','old'); sessionStorage.setItem('gmt_adm_at', String(Date.now()-${o.age}*3600e3));` : ''} } })();`;
  const { browser, pg } = await H.open('home.html', { wait: 1200, init: H.STAFF_INIT + ';' + init });
  await pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => ({ s: sessionStorage.getItem('gmt_adm_sess'), at: +sessionStorage.getItem('gmt_adm_at'), m: sessionStorage.getItem('gmt_admin_mode'), n: window.__n }));
  await browser.close(); ok(o.want(r), name + ' — ' + JSON.stringify({ s: r.s, m: r.m, n: r.n }));
};
(async () => {
  await H.seed();
  const D = [{ id: 'ab', t: 'cd', k: 'boss', n: 'Boss' }], good = { ok: true, valid: true, name: 'Boss', token: 't', sess: 'new' };
  await run('عمره ١١ ساعة ⇒ تجدّد مرّة وحدة', { admin: 'Boss', dev: D, sess: 1, age: 11, reply: good, want: r => r.s === 'new' && r.n === 1 && Date.now() - r.at < 60000 });
  await run('عمره ساعة ⇒ ما بينطلب شي', { admin: 'Boss', dev: D, sess: 1, age: 1, reply: good, want: r => r.s === 'old' && r.n === 0 });
  await run('أدمن بلا رمز والجهاز متذكّره ⇒ بياخد رمز', { admin: 'Boss', dev: D, reply: good, want: r => r.s === 'new' });
  await run('مو أدمن ⇒ ما بتنفتح إدارة ولا رمز', { dev: D, reply: good, want: r => !r.s && r.m !== '1' && r.n === 0 });
  await run('الجهاز متذكّر أدمن تاني ⇒ ما بينبدّل', { admin: 'Other', dev: D, sess: 1, age: 11, reply: good, want: r => r.s === 'old' && r.n === 0 });
  await run('السيرفر رفض ⇒ بيضلّ متل ما هو', { admin: 'Boss', dev: D, sess: 1, age: 11, reply: { ok: true, valid: false }, want: r => r.s === 'old' && r.n === 1 });
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
