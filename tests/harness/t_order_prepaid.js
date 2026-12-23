// (CRIT-D06ج · المالك seq 2429) الدفع المسبق: «وين وصل؟» ⇐ حركة وحدة بصندوق الإدارة، وبتتعدّل وبتترجّع مع الأوردر
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 8000 });
  try {
    await pg.evaluate(() => { GMTPrepaid.START = '2026-10-01';   /* القاعدة الوهميّة بتعطي تاريخ ثابت قديم */ window.__q = []; window.__pick = 'sham'; window.__conf = true; window.blockIfUnconfirmed = () => false;
      GMTAsk.choose = async (m, o) => { const ks = (o.choices || []).map(c => c.k); if (/دافع مسبقاً/.test(m)) { __q.push(m); return window.__pick; } if (/لا قيمة صفر/.test(m)) return window.__zero || 'shamcash'; return null; };
      GMTAsk.confirm = async m => { if (/دفع مسبق|دافع مسبقاً/.test(m)) { __q.push(m); return window.__conf; } return false; }; GMTAuth.admin.login = async () => 'المالك'; window.notifyOrderReceived = async () => {}; });
    const mv = async ref => (await H.call('/__dump', undefined, 'GET')).gmt_fin_moves || [], live = async id => (await mv()).filter(m => m.ref === 'prepaid:' + id && !m.voided);
    const add = async (name, price, collect) => { await pg.evaluate(({ name, price, collect }) => { __q.length = 0; initAddModal(); document.getElementById('in-name').value = name; document.getElementById('in-phone').value = '09330' + String(10000 + (window.__n = (window.__n || 0) + 1)); document.getElementById('in-addr').value = 'حمص';
      const row = document.querySelector('#add-items-container .item-row'), nm = row.querySelector('[data-field="name"]'); nm.value = 'عدسة'; try { nm.dataset.confirmed = '1'; row.dataset.confirmed = '1'; } catch (_) {}
      document.getElementById('in-price').value = price; document.getElementById('in-collect').value = collect; try { _collectEdited = true; _shipFeeEdited = true; const f = document.getElementById('in-shipfee'); if (f) f.value = 0; } catch (_) {} document.getElementById('saveBtn').click(); }, { name, price, collect });
      await sleep(2500); return pg.evaluate(n => { const o = orders.find(x => x.name === n); return o && { id: o.id, price: o.price, c: o.collect_amount, notes: o.notes, q: __q.slice(), chip: GMTPrepaid.chip(o) }; }, name); };
    const A = await add('دفع قسم', '200', '120'); let L = await live(A.id);
    ok(A.q.length === 1 && /وين وصلوا/.test(A.q[0]), '① 200$ وللتحصيل ' + A.c + ' ⇒ سأل مرّة وحدة: ' + A.q); const amt = Number(A.price) - Number(A.c);
    ok(L.length === 1 && Number(L[0].amount) === amt && L[0].kind === 'other_in' && /شام كاش/.test(L[0].note) && !/دفع قسم/.test(L[0].note + L[0].party), '① حركة وحدة ' + amt + '$ بصندوق الإدارة، بلا اسم الزبون: ' + JSON.stringify(L.map(x => [x.amount, x.note, x.at])));
    ok(/💵 الدفع المسبق/.test(A.notes) && /مسبق: شام كاش/.test(A.chip) && !(await pg.evaluate(id => /💵 الدفع المسبق/.test(buildOrderSheetHTML(orders.find(o => o.id == id), false, 'usd')), A.id)), '① الشارة «مسبق: شام كاش»، والسطر ما بينطبع للزبون');
    ok(await pg.evaluate(n => { const x = { invoices: [], transfers: [], expenses: [], finMoves: [{ kind: 'other_in', amount: n, at: '2026-12-23', voided: false }] }; return !window.GMTLedger || GMTLedger.centralCash(x).otherIn === n; }, amt), '① دفتر الإدارة بيقرا الحركة');
    await pg.evaluate(id => { __q.length = 0; return GMTPrepaid.after(orders.find(o => o.id == id)); }, A.id); ok((await live(A.id)).length === 1 && await pg.evaluate(() => __q.length === 0), '② حفظ تاني بلا تغيير ⇒ لا سؤال ولا حركة تانية');
    await pg.evaluate(async id => { const o = orders.find(x => x.id == id); o.collect_amount = Number(o.price) - 50; await GMTPrepaid.after(o); }, A.id); L = await live(A.id); const all = (await mv()).filter(m => m.ref === 'prepaid:' + A.id);
    ok(L.length === 1 && Number(L[0].amount) === 50 && all.length === 2 && all.some(m => m.voided && m.void_reason), '③ تعدّل لـ50$ ⇒ القديمة ملغاة بسببها والجديدة 50$ وبنفس الطريقة: ' + JSON.stringify(all.map(m => [m.amount, m.voided])));
    await pg.evaluate(id => GMTPrepaid.back(orders.find(o => o.id == id)), A.id); await pg.evaluate(id => GMTPrepaid.back(orders.find(o => o.id == id)), A.id); const bk = (await mv()).filter(m => m.ref === 'prepaid_back:' + A.id);
    ok(bk.length === 1 && bk[0].kind === 'other_out' && Number(bk[0].amount) === 50, '④ انحذف/رجع والمصاري رجعت للزبون ⇒ خروج 50$ مرّة وحدة');
    const Z = await add('كلّه شام', '90', '0'); L = await live(Z.id); ok(Z.q.length === 0 && L.length === 1 && Number(L[0].amount) === Number(Z.price), '⑤ «مدفوع شام كاش» وقت الصفر ⇒ انسجّل بلا سؤال تاني');
    await pg.evaluate(() => { window.__zero = 'kamala'; }); const K = await add('كمالة', '70', '0'); ok(!(await live(K.id)).length && !K.q.length && !K.chip, '⑥ كمالة أوردر ⇒ مو دفع: ولا سؤال ولا حركة');
    await pg.evaluate(() => { window.__pick = 'wait'; }); const W = await add('لسا', '150', '100'); ok(!(await live(W.id)).length && /لسا ما وصل/.test(W.chip) && /data-prepaid="ask"/.test(W.chip), '⑦ «لسا ما وصل» ⇒ ولا حركة، والشارة بتذكّر');
    await pg.evaluate(id => { window.__pick = 'hawala'; return GMTPrepaid.ask(id); }, W.id); L = await live(W.id); ok(L.length === 1 && /حوالة/.test(L[0].note), '⑦ كبس الشارة لمّا وصل ⇒ انسجّل حوالة');
    await pg.evaluate(() => { window.__pick = 'disc'; }); const Dd = await add('خصم', '100', '80'); ok(!(await live(Dd.id)).length && !Dd.chip, '⑧ «خصم مو دفع» ⇒ ولا حركة ولا شارة');
    const sm = await pg.evaluate(() => { const b = { id: 9, created_at: '2099-01-01', price: 298, status: 'pending' }; return { near: GMTPrepaid.chip(Object.assign({}, b, { collect_amount: 295 })), inv: GMTPrepaid.chip(Object.assign({}, b, { collect_amount: 100, invoice_id: 'x' })), old: GMTPrepaid.chip(Object.assign({}, b, { collect_amount: 100, created_at: '2026-09-20T00:00:00Z' })) }; });
    ok(!sm.near && !sm.inv && !sm.old, '⑨ تقريب 3$ · أوردر إله فاتورة · أوردر قديم ⇒ ما بينلمسوا');
    const X = await pg.evaluate(async () => { const of = window.fetch; window.fetch = (u, i) => /gmt_fin_moves/.test(String(u)) && i && i.method === 'POST' ? Promise.resolve(new Response('boom', { status: 500 })) : of(u, i); const o = { id: 99901, created_at: '2099-01-01', price: 200, collect_amount: 100, status: 'pending', notes: '' }; window.__pick = 'sham'; const r = await GMTPrepaid.after(o); window.fetch = of; return { r, notes: o.notes, chip: GMTPrepaid.chip(o) }; });
    ok(X.r === null && !X.notes && /وين وصل/.test(X.chip), '⑩ النت فشل ⇒ ما بينكتب «انسجّل» كذباً والشارة بتضلّ');
    if (process.env.SHOT) { await pg.evaluate(() => { window.__pick = null; }); await add('للصورة', '200', '120'); await pg.evaluate(() => { const e = document.querySelector('[data-prepaid="ask"]'); e && e.scrollIntoView({ block: 'center' }); }); await sleep(5000); await pg.screenshot({ path: process.env.SHOT }); }
    const e2 = errs.filter(e => !/favicon|ERR_|Failed to load|500/i.test(e)); ok(!e2.length, 'بلا أخطاء JS ' + e2.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
