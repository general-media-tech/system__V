// (CRIT-D07) نت مقطوع وقت «تم التحصيل»: المبلغ ما بيضيع — تنبيه واضح · بينبعت لحاله مرّة وحدة · نافذة التعديل بتدخّل المبلغ · الناقص بيبيّن بـ«بدّو تدخّل»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const mk = (n, price, st, at) => ({ name: 'زبون ' + n, phone: '09331110' + n + n, address: 'درعا', product: 'عدسة', qty: 1, price, branch: 'حلب', shipping_company: 'القدموس', status: st, created_at: at || '2026-12-01T10:00:00Z' });
  const O = await H.call('/rest/v1/gmt_orders', [mk(1, 61, 'delivered'), mk(2, 72, 'delivered'), mk(3, 83, 'completed'), mk(4, 94, 'completed', '2026-09-20T10:00:00Z'), mk(5, 55, 'delivered')]);
  const rows = async i => (await H.call('/rest/v1/branch_transfers?order_id=eq.' + O[i].id + '&type=eq.collection&select=amount', undefined, 'GET')) || [];
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 6000 });
  await pg.waitForFunction(() => typeof orders !== 'undefined' && orders.length >= 4, null, { timeout: 15000 });
  await pg.evaluate(() => { window.__t = []; const s = window.showToast; window.showToast = showToast = function (m, k) { __t.push(String(m)); return s.apply(this, arguments); }; });
  const done = async i => { await pg.evaluate(async id => { pendingAction = { id, type: 'completed' }; await executeConfirm(); }, O[i].id); await pg.waitForTimeout(900); };

  let cut = true;
  await pg.route(/branch_transfers/, r => (cut && r.request().method() === 'POST') ? r.abort('internetdisconnected') : r.fallback());
  await done(0);
  const a = await pg.evaluate(id => ({ t: __t.join(' | '), p: collPendAll(), s: orders.find(o => o.id == id).status }), O[0].id);
  ok(a.s === 'completed' && a.p[O[0].id], '① النت انقطع: الأوردر مكتمل والمبلغ محفوظ عالجهاز');
  ok(/النت انقطع/.test(a.t) && /61/.test(a.t), '② تنبيه واضح بالمبلغ: ' + a.t.slice(-110));
  ok((await rows(0)).length === 0, 'ولا حركة بالصندوق لسّا');
  cut = false;
  await pg.evaluate(async () => { await Promise.all([collFlush(), collFlush()]); }); await pg.waitForTimeout(500);
  const r0 = await rows(0), p0 = await pg.evaluate(() => Object.keys(collPendAll()).length);
  ok(r0.length === 1 && +r0[0].amount === 61 && p0 === 0, '③ رجع النت ⇒ انبعت مرّة وحدة (61) والانتظار فضي');
  await pg.evaluate(() => collFlush()); ok((await rows(0)).length === 1, 'محاولة تانية ⇒ ولا شي زيادة');

  await done(1); ok((await rows(1)).length === 1 && await pg.evaluate(() => !Object.keys(collPendAll()).length), '④ نت طبيعي ⇒ متل قبل، حركة وحدة وبلا انتظار');

  await pg.evaluate(id => { collPend(id, 1); }, O[4].id); await pg.evaluate(() => collFlush());
  ok((await rows(4)).length === 0, '⑤ أوردر لسّا «بانتظار التحصيل» ⇒ ما بينبعت شي'); await pg.evaluate(id => collPend(id, 0), O[4].id);

  await pg.evaluate(id => openEditModal(id), O[4].id).catch(() => {});
  const ed = await pg.evaluate(() => typeof openEditModal);
  await pg.waitForTimeout(500);
  await pg.evaluate(() => { const s = document.getElementById('edit-status'); s.value = 'completed'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#editModal button')].find(x => /حفظ التعديلات/.test(x.textContent)); b.click(); });
  await pg.waitForTimeout(1800);
  const r4 = await rows(4); ok(r4.length === 1 && +r4[0].amount === 55, '⑥ «تم التحصيل» من نافذة التعديل ⇒ المبلغ دخل الصندوق (' + ed + ' · ' + JSON.stringify(r4) + ')');

  await pg.evaluate(async () => { _collMissAt = 0; await collMissLoad(); currentTab = 'stuck'; render(); }); await pg.waitForTimeout(400);
  const m = await pg.evaluate(() => [...document.querySelectorAll('[data-coll-miss]')].map(e => ({ id: +e.dataset.collMiss, t: e.innerText.replace(/\s+/g, ' ') })));
  ok(m.length === 1 && m[0].id === O[2].id && /83/.test(m[0].t), '⑦ الناقص بيبيّن بـ«بدّو تدخّل»، والقديم قبل ٥ ت١ لأ: ' + JSON.stringify(m).slice(0, 170));
  if (process.env.SHOT_DIR) await pg.locator('[data-coll-miss]').first().screenshot({ path: process.env.SHOT_DIR + '/miss.png' });
  await pg.evaluate(() => document.querySelector('[data-coll-miss] button[onclick^="collFix"]').click()); await pg.waitForTimeout(900);
  ok((await rows(2)).length === 1 && await pg.evaluate(() => !document.querySelector('[data-coll-miss]')), '⑧ «سجّلها بالصندوق» ⇒ دخلت والبطاقة راحت');
  /* تعديل أوردر مقبوض ⇒ تنبيه إنّ المبلغ بيضلّ بالصندوق */
  const edit = async (i, f) => { await pg.evaluate(id => openEditModal(id), O[i].id); await pg.waitForTimeout(400); await pg.evaluate(f); await pg.evaluate(() => { window.__q = ''; window.__c0 = window.__c0 || GMTAsk.confirm; GMTAsk.confirm = async m => { window.__q = m; return false; }; document.getElementById('formEdit').requestSubmit(); }); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(id => ({ q: __q, s: orders.find(o => o.id == id).status }), O[i].id); await pg.evaluate(() => { GMTAsk.confirm = __c0; closeModal('editModal'); }); return r; };
  let q = await edit(0, () => { document.getElementById('edit-status').value = 'delivered'; });
  ok(/61/.test(q.q) && /بيضلّ بالصندوق/.test(q.q) && q.s === 'completed', 'مقبوض ورجّعناه «بانتظار التحصيل» ⇒ بيسأل، و«لا» ما بتغيّر شي');
  q = await edit(0, () => { document.getElementById('edit-notes').value = 'ملاحظة'; }); ok(!q.q, 'تعديل ملاحظة ⇒ بلا سؤال');

  /* خصم المخزون وقت الشحن */
  const P = (await H.call('/rest/v1/products?select=*&limit=1', undefined, 'GET'))[0];
  const S = await H.call('/rest/v1/gmt_orders', [Object.assign(mk(6, 40, 'shipped'), { source: 'store', items_json: [{ product_id: P.id, name: P.name, qty: 2 }], prepared_branch: 'haleb' })]);
  const st = async () => Number((await H.call('/rest/v1/products?id=eq.' + P.id + '&select=haleb', undefined, 'GET'))[0].haleb) || 0, b0 = await st();
  let cut2 = true; await pg.route(/gmt_orders\?.*stock_deducted=is\.null/, r => cut2 ? r.abort('internetdisconnected') : r.fallback());
  const row = (await H.call('/rest/v1/gmt_orders?id=eq.' + S[0].id + '&select=*', undefined, 'GET'))[0];
  const e1 = await pg.evaluate(async o => { __t = []; const need = storeStockNeeded(o); storeStockToast(await deductStoreOrderStock(o)); return { need, t: __t.join('|'), p: Object.keys(lsMap(STK_PEND)) }; }, row);
  ok(e1.need && /المخزون ما نقص/.test(e1.t) && e1.p.length === 1 && await st() === b0, '⑨ النت انقطع وقت الخصم ⇒ تنبيه وانتظار: ' + e1.t);
  cut2 = false; await pg.evaluate(async () => { await stkFlush(); await stkFlush(); });
  ok(await st() === b0 - 2 && await pg.evaluate(() => !Object.keys(lsMap(STK_PEND)).length), '⑩ رجع النت ⇒ نقص ٢ مرّة وحدة: ' + b0 + ' ⇐ ' + await st());
  const js = errs.filter(e => !/Failed to load|favicon|status of|ERR_INTERNET/.test(e)); ok(!js.length, 'بلا أخطاء: ' + js.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
