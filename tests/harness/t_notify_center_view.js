// (NOTIF-X01 · seq 803) مركز الإشعارات: رؤوس أيّام بتوقيت دمشق · فلتر الأهمّية على المحمَّل بلا طلب شبكة · العدد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const js = o => o.errs.filter(e => !/Failed to load resource|status of (400|401|404|406|409)|Estimating/.test(e));
function server() {
  const S = { calls: [], tok: null, items: [
    { id: 3, k: 'expense', t: '💸 مصروف بانتظار موافقتك', b: 'من فرع حلب', u: 'admin_pos.html', p: 2, pop: true, at: new Date().toISOString(), read: false, arch: false, done: false },
    { id: 2, k: 'order_new', t: '📝 أوردر جديد', b: 'أوردر ORD-9 — أضافه سامر', u: 'orders.html?order=9', p: 1, pop: false, at: new Date().toISOString(), read: false, arch: false, done: false },
    { id: 1, k: 'offer', t: '🎁 عرض جديد', b: '«باقة R6»', u: 'pos.html?go=offers', p: 1, pop: false, at: new Date(Date.now() - 864e5).toISOString(), read: true, arch: false, done: false }] };
  S.handle = async r => {
    const b = JSON.parse(r.request().postData() || '{}'); S.calls.push(b);
    const send = o => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(o) });
    if (b.action === 'register') { if (b.via === 'user' && b.pw === 'سر123') { S.tok = 'c'.repeat(64); return send({ ok: true, token: S.tok, recipient: 'user:' + b.user_id }); } return send({ ok: false, err: 'auth', msg: 'كلمة السرّ غير صحيحة' }); }
    if (!S.tok || b.token !== S.tok) return send({ ok: false, err: 'token', msg: 'الجهاز غير موثَّق' });
    const live = S.items.filter(x => !x.snz || x.snz < Date.now());
    if (b.action === 'count') return send({ ok: true, unread: live.filter(x => !x.read && !x.arch).length, popup: (live.find(x => x.pop && !x.done && !x.arch) || {}).id || null });
    if (b.action === 'list') {
      let L = b.box === 'archive' ? S.items.filter(x => x.arch) : b.box === 'snoozed' ? S.items.filter(x => x.snz && x.snz > Date.now()) : live.filter(x => !x.arch);
      if (b.box === 'unread') L = L.filter(x => !x.read); if (b.kind) L = L.filter(x => x.k === b.kind); if (b.q) L = L.filter(x => (x.t + x.b).includes(b.q));
      return send({ ok: true, items: L, more: null });
    }
    const ids = b.all ? S.items.map(x => x.id) : (b.ids || []);
    S.items.forEach(x => { if (ids.indexOf(x.id) === -1) return;
      if (b.action === 'read') x.read = true; if (b.action === 'unread') x.read = false; if (b.action === 'archive') { x.arch = true; x.read = true; }
      if (b.action === 'unarchive') x.arch = false; if (b.action === 'act') { x.done = true; x.read = true; } if (b.action === 'snooze') x.snz = Date.now() + (b.minutes || 60) * 60000; });
    return send({ ok: true });
  };
  return S;
}
const at = d => new Date(Date.now() - d * 864e5).toISOString();
(async () => {
  await H.seed();
  const S = server(); S.tok = 'c'.repeat(64);
  const I = (id, p, a) => ({ id, k: 'order_new', t: 'إشعار ' + id, b: 'نصّ', u: 'home.html', p, pop: false, at: a, read: false, arch: false, done: false });
  S.items = [I(5, 3, at(0)), I(4, 2, at(0)), I(3, 1, at(0)), I(2, 1, at(1)), I(1, 1, at(2))];
  const o = await H.open('مركز_الإشعارات.html', { init: H.STAFF_INIT + ";localStorage.setItem('gmt_inbox_token','" + 'c'.repeat(64) + "')", w: 390, mobile: true, wait: 1500 });
  await o.ctx.route('**/functions/v1/notify-inbox**', S.handle); await o.pg.reload(); await sleep(2500);
  const view = () => o.pg.evaluate(() => ({ d: [...document.querySelectorAll('#list .dh')].map(x => x.textContent), n: document.querySelectorAll('#list .it').length, c: document.getElementById('cnt').textContent, seq: [...document.getElementById('list').children].map(x => x.className.split(' ')[0]).join(), e: (document.querySelector('#list .empty') || {}).textContent || '', sw: document.documentElement.scrollWidth }));
  let v = await view();
  ok(v.n === 5 && v.d.length === 3 && v.d[0] === 'اليوم' && v.d[1] === 'أمس' && v.seq === 'dh,it,it,it,dh,it,dh,it', 'ثلاثة رؤوس أيّام بمكانها: ' + v.d.join(' | '));
  ok(v.c === '5 إشعار' && v.sw <= 391, 'العدد ظاهر وما في سحب بالعرض: ' + v.c);
  const n0 = S.calls.filter(c => c.action === 'list').length;
  await o.pg.click('#prs [data-p="2"]'); v = await view();
  ok(v.n === 2 && v.d.length === 1 && /^2 من 5 إشعار/.test(v.c), 'مهم فأعلى ⇒ ' + v.c);
  await o.pg.click('#prs [data-p="3"]'); v = await view();
  ok(v.n === 1 && S.calls.filter(c => c.action === 'list').length === n0, 'حرج فقط ⇒ 1 وبلا أيّ طلب جديد');
  if (process.env.SHOT) { await o.pg.click('#prs [data-p="0"]'); await o.pg.screenshot({ path: process.env.SHOT + '/ncenter.png' }); await o.pg.click('#prs [data-p="3"]'); }
  S.items = S.items.filter(x => x.p < 3); await o.pg.click('.tab[data-box="unread"]'); await sleep(700); v = await view();
  const a = await o.pg.evaluate(() => ({ t: [...document.querySelectorAll('.tabs .tab')].map(x => x.getAttribute('aria-selected')).join(), p: document.querySelector('#prs .on').getAttribute('data-p'), l: [...document.querySelectorAll('#list .ib')].every(b => b.getAttribute('aria-label')) }));
  ok(v.n === 0 && /بهالأهمّية/.test(v.e), 'ما في حرج ⇒ رسالة واضحة: ' + v.e);
  ok(a.t === 'false,true,false,false' && a.p === '3' && a.l, 'تبديل الصندوق ما بيخرب الفلتر المختار');
  await o.pg.click('#prs [data-p="0"]'); await o.pg.click('#list .it [data-a="read"]'); await sleep(700);
  ok(S.calls.some(c => c.action === 'read' && (c.ids || []).length === 1), 'أزرار الإشعار بتشتغل متل قبل');
  ok(!js(o).length, 'لا أخطاء JS ' + js(o).slice(0, 2).join(' | ')); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
