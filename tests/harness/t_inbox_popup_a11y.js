// (NOTIF-X07) 🐞 الإشعار الحرج: رجوع الهاتف / Esc = «لاحقاً» (بيتأجّل وبيرجع) — كان يختفي نهائياً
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
(async () => {
  await H.seed();
  for (const how of ['back', 'esc', 'go']) {
    const S = server(); S.tok = 'c'.repeat(64); S.items[0].u = how === 'go' ? '#x' : 'home.html?x=1';
    const o = await H.open('home.html', { init: H.STAFF_INIT + ";localStorage.setItem('gmt_inbox_token','" + 'c'.repeat(64) + "')", w: 390, mobile: true, wait: 1500 });
    await o.ctx.route('**/functions/v1/notify-inbox**', S.handle); await o.pg.reload(); await sleep(3500);
    const p = await o.pg.evaluate(() => { const b = document.getElementById('gmt-pop-bg'); return b && { r: b.getAttribute('role'), m: b.getAttribute('aria-modal'), l: (document.getElementById(b.getAttribute('aria-labelledby')) || {}).textContent, f: document.activeElement && document.activeElement.className }; });
    ok(p && p.r === 'alertdialog' && p.m === 'true' && /مصروف/.test(p.l) && /go/.test(p.f), how + ': المنبثقة ظاهرة ومعنونة والتركيز على زرّ الإجراء');
    const url = o.pg.url();
    if (how === 'go') { await o.pg.evaluate(async () => { const b = document.querySelector('#gmt-pop-bg .go'); b.click(); await new Promise(r => setTimeout(r, 600)); b.click(); }); await sleep(300);
      ok(S.calls.filter(c => c.action === 'act').length === 1, '(NOTIF-F08) كبستين ورا بعض ⇒ «تمّ» انبعتت مرّة وحدة (' + S.calls.filter(c => c.action === 'act').length + ')'); }
    if (how === 'back') await o.pg.goBack().catch(() => {}); else if (how === 'esc') await o.pg.keyboard.press('Escape'); 
    await sleep(1200);
    const sn = S.calls.filter(c => c.action === 'snooze'), gone = !(await o.pg.evaluate(() => !!document.getElementById('gmt-pop-bg')));
    if (how === 'go') ok(!sn.length && S.items[0].done, 'زرّ الإجراء ⇒ تمّ، بلا تأجيل');
    else ok(gone && sn.length === 1 && S.items[0].snz > Date.now() && o.pg.url() === url, how + ' ⇒ تأجّلت مرّة وحدة وضلّينا بنفس الصفحة (' + sn.length + ')');
    if (how === 'esc') { await o.pg.keyboard.press('Escape'); await sleep(300); ok(S.calls.filter(c => c.action === 'snooze').length === 1, 'Esc تاني ما بيعمل شي'); }
    ok(!js(o).length, how + ': لا أخطاء JS ' + js(o).slice(0, 2).join(' | ')); await o.browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
