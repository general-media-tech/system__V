// (NOTIF-X02) تفضيلات الجهاز: مفتاح للشحن وللتقارير · «فعّل كلّ الأنواع» · شرح الهدوء بالليل · Esc/رجوع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const js = o => o.errs.filter(e => !/Failed to load resource|status of (400|401|404|406|409)|Estimating/.test(e));
const STUB = (supported) => `
(function(){
  window.__sub = null; window.__swl = [];
  ${supported ? `
  window.Notification = function(){}; Notification.permission = 'default'; Notification.requestPermission = async () => (Notification.permission = 'granted');
  window.PushManager = function(){};
  const reg = { active: { postMessage(){} }, pushManager: { getSubscription: async () => window.__sub, subscribe: async () => (window.__sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/TEST', toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }; }, unsubscribe: async () => { window.__sub = null; return true; } }) } };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, getRegistrations: async () => [reg], controller: null, addEventListener(t, f){ window.__swl.push([t, f]); } } });
  ` : `try { delete window.PushManager; } catch(e) { window.PushManager = undefined; }`}
})();`;
(async () => {
  await H.seed();
  const o = await H.open('pos.html', { init: H.STAFF_INIT + STUB(true), w: 390, mobile: true, wait: 5500 }), pg = o.pg, calls = [];
  await o.ctx.route('**/functions/v1/push-subscribe**', r => { const b = JSON.parse(r.request().postData() || '{}'); calls.push(b); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: true, key: 'B'.repeat(87), items: [] }) }); });
  const prefs = () => calls.filter(c => c.action === 'prefs');
  await pg.evaluate(() => GMTPush.openPanel(['pos'])); await sleep(400); await pg.click('#gmt-push-ov [data-en]'); await sleep(1200);
  const a = await pg.evaluate(() => { const v = document.getElementById('gmt-push-ov'); return { s: (v.querySelector('[data-kg="ship"]') || {}).checked, r: (v.querySelector('[data-kg="reports"]') || {}).checked, all: !!v.querySelector('[data-all-on]'), q: (v.querySelector('[data-quiet]') || {}).textContent, role: v.getAttribute('role'), h: !!document.getElementById(v.getAttribute('aria-labelledby')) }; });
  ok(a.s && a.r && !a.all && a.role === 'dialog' && a.h, 'المفتاحان ظاهران وشغّالين، وزرّ «فعّل الكلّ» مخفيّ لأنّه ما في شي مطفي');
  ok(/11 مساءً/.test(a.q) && /8 صباحاً/.test(a.q), 'شرح الهدوء بالليل');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/npush.png' });
  await pg.evaluate(() => document.querySelector('#gmt-push-ov [data-kg="ship"]').click()); await sleep(500);
  let p = prefs();
  ok(p.length === 1 && ['carrier_arrived', 'carrier_got', 'carrier_returned', 'po_arrived'].every(k => p[0].prefs[k] === false) && p[0].prefs.ship === undefined, 'إطفاء الشحن ⇒ طلب واحد بالأنواع الأربعة');
  ok(await pg.evaluate(() => !document.querySelector('#gmt-push-ov [data-kg="ship"]').checked && !!document.querySelector('#gmt-push-ov [data-all-on]')), 'بيضلّ مطفي وبيبيّن «فعّل كلّ الأنواع»');
  await pg.click('#gmt-push-ov [data-all-on]'); await sleep(500); p = prefs();
  ok(p.length === 2 && !Object.values(p[1].prefs).includes(false) && await pg.evaluate(() => !document.querySelector('#gmt-push-ov [data-all-on]')), 'فعّل الكلّ ⇒ طلب واحد وكلّه شغّال');
  await pg.keyboard.press('Escape'); await sleep(300); ok(await pg.evaluate(() => !document.getElementById('gmt-push-ov')), 'Esc بيسكّر');
  const url = pg.url(); await pg.evaluate(() => GMTPush.openPanel(['pos'])); await sleep(500); await pg.goBack().catch(() => {}); await sleep(700);
  ok(await pg.evaluate(() => !document.getElementById('gmt-push-ov')) && pg.url() === url, 'رجوع الهاتف بيسكّر اللوحة بس');
  ok(!js(o).length, 'لا أخطاء JS ' + js(o).slice(0, 2).join(' | ')); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
