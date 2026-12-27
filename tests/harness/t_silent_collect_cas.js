// (تيليمتري 10990) «كتابة صامتة الفشل (collect_amount)» بالأوردرات: أوّل محاولة شرطيّة رجعت [] والمستدعي عاد وانحفظ ⇒ مو خطأ.
// وبالمقابل: القاعدة رفضت بصمت والنسخة لسّا نفسها ([] كمان) ⇒ لازم يضلّ يتبلّغ.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/__opts', { touch_updated: ['gmt_orders'] });
  const T0 = '2026-01-01T10:00:00.123456+00:00';
  const mk = async n => { const r = await H.call('/rest/v1/gmt_orders', { name: n, phone: '0900000000', product: 'x', qty: 1, price: 50, status: 'pending', created_at: T0, updated_at: T0 }); return (Array.isArray(r) ? r[0] : r).id; };
  const a = await mk('أ'), b = await mk('ب'), c = await mk('ج'), d = await mk('د');
  const { browser, ctx, pg } = await H.open('orders.html', { wait: 5000 });
  /* القاعدة «بتقبل» وما بتكتب: b ⇐ [] (RLS) · c ⇐ صفّ راجع بس القيمة ما تغيّرت */
  await ctx.route('**/rest/v1/gmt_orders?*', async r => {
    const q = r.request(), u = q.url();
    if (q.method() === 'PATCH' && u.includes('id=eq.' + b + '&')) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    if (q.method() === 'PATCH' && u.includes('id=eq.' + c + '&')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: c }]) });
    return r.fallback();
  });
  await pg.evaluate(() => { window.__sil = []; const o = GMTBug.log; GMTBug.log = function (k, m, x) { if (x && x.type === 'silent_write') window.__sil.push(x.fields.join(',')); return o.apply(this, arguments); }; });
  const run = (id, fn, arg) => pg.evaluate(async ([id, fn, arg]) => {
    window.__sil.length = 0; let res;
    if (fn === 'merged') { window.__editBase = { id, snap: arg.snap }; res = await ordSaveEditMerged(id, arg.data); }
    else res = await _sbUpdateRaw(id, arg.data, arg.opt);
    await new Promise(r => setTimeout(r, 3500));
    return { ok: !!(res && res.ok), sil: window.__sil.slice() };
  }, [id, fn, arg]);
  const row = async id => (await H.call('/rest/v1/gmt_orders?id=eq.' + id, undefined, 'GET'))[0];

  const snap = await row(a);
  await H.call('/rest/v1/gmt_orders?id=eq.' + a, { tg_msg_id: 7 }, 'PATCH');   // كتابة جانبيّة بتجدّد updated_at
  let r = await run(a, 'merged', { snap, data: { price: 50, collect_amount: 0 } });
  ok(r.ok && Number((await row(a)).collect_amount) === 0 && (await row(a)).collect_amount != null, 'النسخة قديمة ⇒ عاد لحاله والتحصيل انحفظ 0');
  ok(!r.sil.length, 'وما انكتب خطأ حرج كاذب: ' + JSON.stringify(r.sil));

  r = await run(b, 'raw', { data: { collect_amount: 10 }, opt: { ifUpdatedAt: (await row(b)).updated_at } });
  ok(r.sil.join() === 'collect_amount', 'النسخة نفسها والقاعدة رجّعت [] وما كتبت ⇒ بيتبلّغ: ' + JSON.stringify(r.sil));

  r = await run(c, 'raw', { data: { collect_amount: 10 }, opt: { ifUpdatedAt: (await row(c)).updated_at } });
  ok(r.sil.join() === 'collect_amount', 'رجع صفّ بس القيمة ما تغيّرت ⇒ بيتبلّغ: ' + JSON.stringify(r.sil));

  r = await run(d, 'raw', { data: { collect_amount: 10 }, opt: { ifUpdatedAt: (await row(d)).updated_at, ifMatch: { status: 'shipped' } } });
  ok(!r.sil.length, 'شرط تاني (الحالة) ما انطبق ⇒ مو كتابة صامتة: ' + JSON.stringify(r.sil));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
