// (HOME-F03 · B16/12) «منتجات نفد مخزونها كلّياً» بالرئيسية: كانت count=eq.0 (عمود ميّت ⇒ كلّ المنتجات). الآن من أعمدة المخزون المحسوبة (inv_columns.include_in_total)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 4000, mobile: false });
  const r = await pg.evaluate(async () => {
    const real = window.fetch, seen = []; let mode = 'ok';
    window.fetch = (u, o) => {
      u = String(u);
      if (/inv_columns\?/.test(u)) { seen.push(u); return mode === 'fail' ? Promise.resolve(new Response('{"message":"rls"}', { status: 401 })) : Promise.resolve(new Response(JSON.stringify([{ key_name: 'haleb' }, { key_name: 'daraa' }, { key_name: 'china' }]), { status: 200 })); }
      if (/products\?.*and=/.test(u)) { seen.push(u); return Promise.resolve(new Response('[]', { status: 200, headers: { 'content-range': '0-0/5' } })); }
      return real(u, o);
    };
    const it = GMTNotify.items.find(i => i.id === 'products_zero');
    const ok1 = await it.run(); mode = 'fail'; const bad = await it.run(); window.fetch = real;
    return { ok1, bad, url: seen.find(u => /products\?/.test(u)) || '', inv: seen.find(u => /inv_columns/.test(u)) || '' };
  });
  ok(/include_in_total=eq\.true/.test(r.inv), 'بيقرا أعمدة المخزون المحسوبة من inv_columns');
  ok(/or\(haleb\.is\.null,haleb\.lte\.0\)/.test(r.url) && /or\(daraa\.is\.null,daraa\.lte\.0\)/.test(r.url) && /or\(china\.is\.null,china\.lte\.0\)/.test(r.url), 'شرط «كلّ عمود محسوب فاضي/صفر/سالب»');
  ok(!/count=eq\.0/.test(r.url), 'ما بقي يقرا العمود القديم count');
  ok(r.ok1 && r.ok1.n === 5, 'العدد من القاعدة: ' + JSON.stringify(r.ok1));
  ok(r.bad && r.bad.err && r.bad.n == null, 'inv_columns فاشل ⇒ «تعذّرت القراءة» مو صفر: ' + JSON.stringify(r.bad));
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
