// (HOME · B1977) «ينتظرك الآن» للأدمن: منتجات بانتظار التسعير (سعر 0 وعنده كمّية/بالطريق) + فواتير شراء بالطريق — بلا أصفار مخترعة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 4000, mobile: false });
  const r = await pg.evaluate(async () => {
    const seen = [];
    const real = window.fetch;
    window.fetch = (u, o) => { u = String(u); seen.push(u); if (/products\?.*price=eq\.0/.test(u)) return Promise.resolve(new Response('[]', { status: 200, headers: { 'content-range': '0-0/7' } })); if (/import_log\?.*status=eq\.transit/.test(u)) return Promise.resolve(new Response('[]', { status: 200, headers: { 'content-range': '0-0/2' } })); if (/import_log\?|products\?/.test(u) && /price=eq\.0|transit/.test(u) === false) return real(u, o); return real(u, o); };
    const items = GMTNotify.items;
    const D = items.find(i => i.id === 'debts_overdue'), Q = items.find(i => i.id === 'quotes_followup');
    const A = items.find(i => i.id === 'products_unpriced'), B = items.find(i => i.id === 'purchases_in_transit');
    const ra = A && await A.run(), rb = B && await B.run();
    window.fetch = real;
    return { dq: !!D && !!Q && D.admin === true && Q.admin === true && D.go.href.indexOf('tab=debts') > 0 && Q.go.href === 'quote.html', has: !!A && !!B, adminA: A && A.admin, adminB: B && B.admin, ra, rb, urlA: seen.find(u => /price=eq\.0/.test(u)) || '', goA: A && A.go.href };
  });
  ok(r.has, 'البندان موجودان بـGMTNotify.items');
  ok(r.dq, 'بطاقتا «ديون استحقاقها فات» و«عروض بانتظار متابعتك» للأدمن بروابطهم');
  ok(r.adminA === true && r.adminB === true, 'للأدمن فقط (الموظّف ما بيشوف تسعير/مشتريات)');
  ok(r.ra && r.ra.n === 7 && r.rb && r.rb.n === 2, 'العدّ بيجي من القاعدة: 7 و2 (' + JSON.stringify([r.ra, r.rb]) + ')');
  ok(/china\.gt\.0/.test(r.urlA) && /germany\.gt\.0/.test(r.urlA) && /haleb\.gt\.0/.test(r.urlA), 'شرط «عنده كمّية أو بالطريق» بالاستعلام');
  ok(r.goA === 'المنتجات.html', 'الرابط يفتح المنتجات والكتالوج');
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
