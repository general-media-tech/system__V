// (seq 2477) انقطاع النت بدالّة قراءة (rpc) = تحذير · بدالّة كتابة = حرج متل ما هو
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('morning.html', { w: 1200, h: 900, wait: 3000 });
  await o.ctx.route(/rpc\/(gmt_notify_stats|gmt_pin_mine|gmt_stock_close)/, r => r.abort('failed'));
  const L = await o.pg.evaluate(async () => {
    const out = []; const b = window.GMTBug; const all = () => { try { return JSON.stringify((b.list && b.list()) || (b.all && b.all()) || []); } catch (_) { return ''; } };
    const u = (window.GMT_DB && GMT_DB.MAIN.url) || 'https://ysawzwtmodkqqbqoiojj.supabase.co';
    for (const f of ['gmt_notify_stats', 'gmt_pin_mine', 'gmt_stock_close']) await fetch(u + '/rest/v1/rpc/' + f, { method: 'POST', body: '{}' }).catch(() => {});
    await new Promise(r => setTimeout(r, 6000));
    const R = (b.list ? b.list() : b.all ? b.all() : b.items || []);
    return { r: [].slice.call(R).filter(x => x.type === 'شبكة').map(x => [x.sev || x.severity || x.level, x.type, (x.msg || x.message || x.m) + ' ' + (x.detail || x.d || '')]) };
  });
  const f = k => L.r.find(x => String(x[2]).indexOf(k) >= 0);
  ok(f('gmt_notify_stats') && f('gmt_notify_stats')[0] === 'warn', 'قراءة ⇒ تحذير ' + JSON.stringify(L).slice(0, 500));
  ok(f('gmt_pin_mine') && f('gmt_pin_mine')[0] === 'warn', 'قراءة رمز القفل ⇒ تحذير مو حرج');
  ok(f('gmt_stock_close') && f('gmt_stock_close')[0] === 'crit', 'كتابة ⇒ حرج');
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
