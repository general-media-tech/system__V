// (PUR-F57) الشراء الفوري مع تعارض أسعار: الكمّية بتدخل المخزون مرّة وحدة مهما كان القرار · (PUR-F52b) منتج بسطرين ⇐ الكلفة وسطي مرجَّح
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const mk = (n, b) => ({ name: n, barcode: b, price: 50, wholesale_price: 40, net_cost: 30, cost_price: 10, haleb: 2 });
  const P = await H.call('/rest/v1/products', [mk('قرار الفاتورة', 'F57-1'), mk('إبقاء القديم', 'F57-2'), mk('بلا قرار', 'F57-3'), mk('سطرين', 'F57-4'), mk('عند المورّد', 'F57-5')]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; window.GMT_BOX = null; window.alert = () => {}; });
  const row = async id => (await H.call('/__dump', undefined, 'GET')).products.find(x => x.id === id);
  const buy = async (a, lines, decide, recv) => {
    await pg.evaluate(async ([a, lines, recv]) => {
      openInstantModal(); await new Promise(r => setTimeout(r, 300)); insCart = [];
      insAddToCart(a.id); const base = insCart[0]; insCart = lines.map(l => Object.assign({}, base, { qty: l[0], unitPrice: l[1] }));
      document.getElementById('ins-supplier').value = 'مورّد F57'; document.getElementById('ins-branch').value = 'haleb';
      const r = document.getElementById('ins-receive'); if (r) r.value = recv || 'now'; _saveLock = false; return saveInstantPurchase();
    }, [a, lines, recv]);
    await sleep(1500);
    const open = await pg.evaluate(() => { const m = document.getElementById('conflictModal'), q = m.querySelector('button'), b = q && q.getBoundingClientRect(); if (!m.classList.contains('open')) return false; const e = b && document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return getComputedStyle(m).display === 'block' && !!e && m.contains(e); });
    if (open && process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    if (decide) { await pg.evaluate(f => window[f](), decide); await sleep(1200); }
    return { open, r: await row(a.id) };
  };
  let x = await buy(P[0], [[4, 25]], 'applyAllFromInv');
  ok(x.open, 'طلعت نافذة تعارض الأسعار (باينة فعلاً وبتنضغط)'); ok(Number(x.r.haleb) === 6, 'سعر الفاتورة ⇐ 2+4 = 6 مو 10: ' + x.r.haleb); ok(Number(x.r.cost_price) === 25, 'الكلفة 25: ' + x.r.cost_price);
  x = await buy(P[1], [[4, 25]], 'skipAllConflicts');
  ok(Number(x.r.haleb) === 6, 'إبقاء القديم ⇐ الكمّية 6: ' + x.r.haleb); ok(Number(x.r.cost_price) === 10, 'والكلفة ضلّت 10: ' + x.r.cost_price);
  x = await buy(P[2], [[4, 25]], 'applyConflictDecisions');
  ok(Number(x.r.haleb) === 6, 'زرّ تطبيق القرارات ⇐ 6: ' + x.r.haleb);
  x = await buy(P[3], [[1, 20], [3, 40]], 'applyAllFromInv');
  ok(Number(x.r.haleb) === 6, 'سطرين 1+3 ⇐ 6: ' + x.r.haleb); ok(Number(x.r.cost_price) === 35, 'الوسطي (20+120)/4 = 35 مو آخر سطر 40: ' + x.r.cost_price);
  x = await buy(P[4], [[4, 25]], 'applyAllFromInv', 'pending');
  ok(Number(x.r.haleb) === 2, 'لسّا عند المورّد ⇐ المخزون ما تغيّر: ' + x.r.haleb); ok(Number(x.r.cost_price) === 25, 'والسعر تحدّث: ' + x.r.cost_price);
  const u = await pg.evaluate(() => { const f = l => _purAvgUnit(l, i => i.i, i => i.q, i => i.u)('a'); return [f([{ i: 'a', q: 2, u: 10 }, { i: 'a', q: 1, u: 0 }]), f([{ i: 'a', q: 0, u: 5 }]), f([{ i: 'a', q: 3, u: 1.23456 }])]; });
  ok(JSON.stringify(u) === '[10,0,1.23456]', 'هدية بسعر 0 ما بتنزّل الوسطي · سطر واحد بيضلّ سعره: ' + JSON.stringify(u));
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
