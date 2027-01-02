// (NOTIF-F90 · المالك 3303) مركز الإشعارات: المكرّر بينضمّ وما بيضيع منه شي · «علّمهم مقروءين» بيبعت أرقامهم بس · البحث بالأدوات بالرئيسية قبل ما تجهز النافذة · طلب الدخول المكرّر بينبعت مرّة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = n => new Date(Date.now() - n * 864e5).toISOString();
const mk = (id, k, d, x) => Object.assign({ id, k, t: k + ' ' + id, b: 'سطر ' + id, u: 'home.html', p: 1, pop: false, at: day(d), read: false, arch: false, done: false }, x || {});
(async () => {
  await H.seed();
  const items = [mk(40, 'version', 0), mk(39, 'price', 0), mk(38, 'price', 0), mk(37, 'price', 0), mk(36, 'order_late', 0, { p: 2 }), mk(35, 'price', 0, { read: true }), mk(34, 'transfer', 0, { p: 2 }), mk(33, 'transfer', 0, { p: 2 }), mk(28, 'transfer', 0, { p: 2 }), mk(32, 'version', 3), mk(31, 'order_late', 4, { p: 2 }), mk(30, 'price', 5), mk(29, 'price', 5)];
  const calls = [];
  const srv = r => { const b = JSON.parse(r.request().postData() || '{}'); calls.push(b); const send = o => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(o) });
    if (b.action === 'count') return send({ ok: true, unread: items.filter(x => !x.read).length, popup: null });
    if (b.action === 'list') return send({ ok: true, items: items.filter(x => (!b.q || (x.t + x.b).includes(b.q)) && (!b.kind || x.k === b.kind)), more: null });
    if (b.action === 'read') items.forEach(x => { if ((b.ids || []).includes(x.id)) x.read = true; }); return send({ ok: true }); };
  let o = await H.open('مركز_الإشعارات.html', { init: H.STAFF_INIT + ";localStorage.setItem('gmt_inbox_token','" + 'c'.repeat(64) + "')", wait: 300 });
  await o.ctx.route('**/functions/v1/notify-inbox**', srv); await o.pg.reload(); await sleep(2500);
  const ids = () => o.pg.evaluate(() => [...document.querySelectorAll('#list .it')].map(x => +x.dataset.id));
  let g = await ids();
  ok(JSON.stringify(g) === '[40,39,36,34,33,28,30,29]', 'المكرّر انضمّ تحت الأحدث، وكلّ فاتورة نقل ضلّت لحالها: ' + g);
  ok(await o.pg.evaluate(() => document.getElementById('cnt').textContent.includes('13')), 'العدد الكامل مكتوب (13)');
  await o.pg.click('.gr[data-g^="price"] [data-gopen]'); await sleep(200); g = await ids();
  ok([38, 37, 35].every(i => g.includes(i)), 'كبسة بتفتح كلّ اللي انضمّوا');
  if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '/inbox.png' });
  await o.pg.click('.gr[data-g^="price"] [data-gread]'); await sleep(900);
  const c = calls.filter(x => x.action === 'read').pop();
  ok(c && JSON.stringify(c.ids) === '[39,38,37]' && !c.all && !items.find(x => x.id === 30).read, '«علّمهم مقروءين» بعت غير المقروء من هالمجموعة بس: ' + JSON.stringify(c));
  await o.pg.fill('#q', 'price'); await sleep(900);
  ok((await ids()).length === 6, 'البحث بيعرض كلّ سطر لحاله');
  ok(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'ما في شي طالع برّا الشاشة');
  await o.browser.close();

  o = await H.open('home.html', { init: H.ADMIN_INIT, wait: 2500 });
  const s1 = await o.pg.evaluate(async () => { const keep = window.GMTModal; window.GMTModal = undefined; let e = ''; try { GMTTools.openSearch(''); } catch (x) { e = String(x); } for (let i = 0; i < 40 && !document.getElementById('gmt-tsearch'); i++) await new Promise(r => setTimeout(r, 100)); const r = { e, open: !!document.querySelector('#gmt-tsearch [data-ts-q]') }; if (!window.GMTModal) window.GMTModal = keep; return r; });
  ok(!s1.e && s1.open, 'البحث بالأدوات بيفتح حتى لو النافذة لسّا ما تحمّلت: ' + JSON.stringify(s1));
  await sleep(3500);   /* الصفحة نفسها بتسأل أوّل ما تفتح */
  let n = 0; await o.ctx.route('**/functions/v1/gmt-admin**', r => { const b = JSON.parse(r.request().postData() || '{}'); if (b.a === 'isdefault') { n++; } return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"ok":true,"isDefault":true}' }); });
  const a = await o.pg.evaluate(async () => { const r = await Promise.all([GMTAuth.isDefault('sovereign'), GMTAuth.isDefault('sovereign')]); return r.concat(await GMTAuth.isDefault('sovereign')); });
  ok(n === 1 && a.every(x => x === true), 'نفس الفحص ٣ مرّات ورا بعض = طلب واحد (' + n + ')');
  await sleep(3200); const n0 = n; await o.pg.evaluate(() => GMTAuth.isDefault('sovereign')); ok(n === n0 + 1, 'بعد ٣ ثواني بينسأل الخادم من جديد');
  await o.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
