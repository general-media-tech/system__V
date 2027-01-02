// (SH-Y01 · المالك 2714 · موافقة 3141) سجلّ القطع: القائمة · التاريخ · الملاحظة · التصحيح · والقاعدة لسّا مو مفعّلة ⇒ بلا إزعاج. (منطق القاعدة: tests/sql/run_sh_y01.sh)
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const mk = () => [
    { id: 1, code: 'U-000001', kind: 'stock', owner: 'company', title: 'DJI Neo <b>2</b>', serial: 'ABC12345', state: 'in_stock', place: 'haleb', who: 'مشتري', phone: '0933000002', last_at: '2026-12-25T10:00:00Z', events: [
      { id: 1, ev: 'registered', to: 'in_stock', at: '2026-12-01T10:00:00Z', by: 'سامر' }, { id: 2, ev: 'sold', from: 'in_stock', to: 'sold', at: '2026-12-05T10:00:00Z', by: 'رامي', ref: 'S-9' },
      { id: 3, ev: 'seen', from: 'sold', to: 'in_stock', off: true, at: '2026-12-06T10:00:00Z' }] },
    { id: 2, code: 'U-000002', kind: 'repair', owner: 'customer', title: 'Canon 70D', serial: null, ref: 'R-00003', state: 'new', who: 'زبون', phone: null, last_at: '2026-12-29T10:00:00Z', events: [{ id: 4, ev: 'state', to: 'new', at: '2026-12-29T10:00:00Z' }] }];
  const open = async (url, init, w, mode, admin) => { const U = mk(), calls = [], o = await H.open(url, { init, w, h: 844, mobile: w < 600, wait: 1500 }); let drop = 0;
    await o.pg.context().route(/\/rpc\/gmt_unit$/, x => { const b = JSON.parse(x.request().postData() || '{}'), p = b.p || {}, J = (v, s) => x.fulfill({ status: s || 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(v) }); calls.push(b);
      if (mode.off) return J({ code: 'PGRST202', message: 'Could not find the function' }, 404);
      if (b.p_op === 'list') return J({ admin, total: 2, units: U.filter(u => (!p.kind || u.kind === p.kind) && (!p.q || u.title.toLowerCase().includes(p.q.toLowerCase()))).map(u => Object.assign({}, u, { events: null })) });
      if (b.p_op === 'track') return J({ admin, total: 2, units: U.filter(u => [u.code, u.serial, u.ref].includes(p.q)) });
      if (mode.fail && !drop++) return J({ code: 'P0001', message: 'GMT: القطعة مو موجودة' }, 400);
      const u = U.find(z => z.id === p.unit); if (!u.events.some(e => e.op === p.op)) u.events.push({ id: 90 + u.events.length, ev: b.p_op, note: p.note, reason: p.reason, corrects: p.event, by: 'المالك', at: '2026-12-29T12:00:00Z', op: p.op }); return J({ ok: true, again: false }); });
    return Object.assign(o, { calls }); };
  const P = 'سجل_الأجهزة.html', mode = { fail: true };
  let o = await open(P, H.ADMIN_INIT, 390, mode, true), pg = o.pg;
  await pg.click('[data-tab="units"]'); await pg.waitForSelector('.gun-c');
  let t = await pg.innerText('#pane'); ok((await pg.$$('.gun-c')).length === 2 && /U-000001/.test(t) && /بالمخزون/.test(t) && /ناطر يشحن/.test(t) && /أجهزة الزباين/.test(t), 'القائمة: القطعتين بوضعهم'); 
  ok(/DJI Neo <b>2<\/b>/.test(t), 'اسم فيه رموز بينعرض نصّ (مو كود)');
  await pg.click('[data-k="repair"]'); await pg.waitForTimeout(500); ok((await pg.$$('.gun-c')).length === 1, 'فلتر أجهزة الزباين');
  await pg.click('[data-k=""]'); await pg.fill('#pane input[type=search]', 'neo'); await pg.waitForTimeout(900); ok((await pg.$$('.gun-c')).length === 1, 'البحث بالاسم');
  await pg.click('.gun-c'); await pg.waitForSelector('[data-ev]'); t = await pg.innerText('[data-gun-h]');
  const ids = await pg.$$eval('[data-ev]', L => L.map(x => x.dataset.ev).join()); ok(ids === '3,2,1' && /S-9/.test(t) && /رامي/.test(t), 'التاريخ: الأحدث فوق ومعه مين والفاتورة');
  ok(/تغيّر وضعه وما انكتب ليش \(من «مبيع» لـ«بالمخزون»\)/.test(t), 'تغيير بلا سبب بيبيّن بوضوح');
  await pg.screenshot({ path: process.env.SHOT ? process.env.SHOT + '_390.png' : '/tmp/t_units_390.png' });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '390 بلا تمرير أفقي');
  await pg.click('[data-fix="2"]'); await pg.click('[data-ev="2"] [data-ok]'); ok(!o.calls.some(c => c.p_op === 'correct'), 'تصحيح فاضي ما بينبعت');
  await pg.fill('[data-ev="2"] textarea', 'اللي باعها سامر'); await pg.click('[data-ev="2"] [data-ok]'); await pg.waitForTimeout(200); ok(!o.calls.some(c => c.p_op === 'correct'), 'بلا سبب ما بينبعت');
  await pg.fill('[data-ev="2"] input', 'غلط بالاسم'); await pg.click('[data-ev="2"] [data-ok]'); await pg.waitForTimeout(500);
  ok(await pg.inputValue('[data-ev="2"] textarea') === 'اللي باعها سامر', 'فشل الحفظ ⇒ اللي انكتب ما راح');
  await pg.click('[data-ev="2"] [data-ok]'); await pg.waitForSelector('.gun-x'); const C = o.calls.filter(c => c.p_op === 'correct');
  ok(C.length === 2 && C[0].p.op === C[1].p.op && C[1].p.event === 2 && C[1].p.unit === 1, 'إعادة المحاولة بنفس المفتاح ⇒ ما بيتكرّر');
  t = await pg.innerText('[data-ev="2"]'); ok(/انباع/.test(t) && /تصحيح: اللي باعها سامر/.test(t) && /غلط بالاسم/.test(t), 'السطر القديم بعده، والتصحيح تحته');
  await pg.click('[data-note]'); await pg.fill('[data-nform] textarea', 'ناقصها غطا'); await pg.click('[data-nform] [data-ok]'); await pg.waitForTimeout(500); ok(/ملاحظة: ناقصها غطا/.test(await pg.innerText('[data-gun-h]')), 'الملاحظة بتطلع بالتاريخ');
  await pg.click('[data-back]'); await pg.waitForSelector('.gun-c'); ok(true, 'رجوع للقائمة');
  ok(!o.errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).length, 'بلا أخطاء: ' + JSON.stringify(o.errs.slice(0, 2))); await o.browser.close();

  o = await open(P, H.ADMIN_INIT, 1366, {}, false); pg = o.pg; await pg.evaluate(() => GMTDeviceLookup.search('ABC12345')); await pg.waitForSelector('#units [data-unit]');
  ok(!(await pg.$('#units [data-fix]')) && /U-000001/.test(await pg.innerText('#units')), 'البحث برقم الجهاز بيبيّن تاريخه، وبلا زرّ تصحيح لغير الإدارة'); await pg.screenshot({ path: process.env.SHOT ? process.env.SHOT + '_1366.png' : '/tmp/t_units_1366.png', fullPage: true });
  await pg.evaluate(() => GMTDeviceLookup.search('r3')); await pg.waitForSelector('#pane [data-unit="2"]'); ok(/ناطر يشحن/.test(await pg.innerText('#pane')), 'رقم الصيانة بخانة البحث (حتى «r3») ⇒ تاريخ الجهاز');
  await o.browser.close();
  /* مسحة باركود ورقة الصيانة من أيّ صفحة */
  o = await open('home.html', H.STAFF_INIT, 390, {}, false); pg = o.pg; await pg.waitForTimeout(3500); await pg.evaluate(eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(require('fs').readFileSync(__dirname + '/t_wedge.js', 'utf8'))[1] + '`')); await pg.evaluate(() => __scan('R-00003', {}));
  await pg.waitForSelector('[data-sc-unit]', { timeout: 12000 }); t = await pg.innerText('[data-scan-card]'); ok(/Canon 70D/.test(t) && /ناطر يشحن/.test(t) && !/0933|0944/.test(t), 'مسحة R-00003 ⇒ الجهاز ووين وصل'); await pg.click('[data-sc-unit]'); await pg.waitForSelector('[data-hs] [data-unit="2"]', { timeout: 9000 }); ok(true, 'وكبسة «تاريخ الجهاز» بتفتح تاريخه'); await o.browser.close();
  o = await open(P + '?tab=units', H.ADMIN_INIT, 390, { off: true }, true); pg = o.pg; await pg.waitForTimeout(800); await pg.evaluate(() => { const b = document.querySelector('[data-k=""]'); b.click(); }); await pg.waitForTimeout(600);
  ok(/لسّا ما اشتغل بالقاعدة/.test(await pg.innerText('#pane')), 'القاعدة مو مفعّلة ⇒ رسالة واضحة'); await pg.evaluate(() => GMTDeviceLookup.search('ABC12345')); await pg.waitForTimeout(900);
  ok((await pg.innerHTML('#units')) === '', 'والبحث العادي متل ما كان'); await o.browser.close();

  // الأمانة والشحن: «برّا» لحدّ ما ترجع · والبيع بيبيّن شحن الأوردر المربوط بفاتورته
  o = await open(P, H.ADMIN_INIT, 390, {}, true); pg = o.pg; let ref = '', shipQ = 0;
  const J2 = v => ({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(v) });
  await pg.context().route(/\/rest\/v1\/invoices\?select=inv_number,order_id/, x => { ref = decodeURIComponent(x.request().url()); shipQ++; return x.fulfill(J2([{ inv_number: 'S-9', order_id: 77 }])); });
  await pg.context().route(/\/rest\/v1\/gmt_orders\?select=id,serial_code/, x => x.fulfill(J2([{ id: 77, serial_code: 'A<b>77', status: 'returned', shipping_company: 'القدموس', tracking_number: 'TRK5', shipped_at: '2026-12-05T12:00:00Z', returned_at: '2026-12-09T12:00:00Z' }])));
  const E2 = [{ id: 1, ev: 'registered', to: 'in_stock', at: '2026-12-01T10:00:00Z' }, { id: 2, ev: 'custody_out', at: '2026-12-02T10:00:00Z', ref: 'CUS-0009' }]; let evs = E2;
  await pg.context().route(/\/rpc\/gmt_unit$/, x => x.fulfill(J2({ admin: true, total: 1, units: [{ id: 9, code: 'U-000009', kind: 'stock', title: 'فلاش', serial: 'FL9', state: evs.length === 3 ? 'sold' : 'in_stock', place: 'haleb', events: evs }] })));
  const hist = () => pg.evaluate(async () => { document.querySelectorAll('.zz').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'zz'; document.body.appendChild(d); await GMTUnits.mountHistory(d, 'U-000009'); return d.innerText; });
  t = await hist(); ok(/برّا: CUS-0009/.test(t) && /طلع أمانة أو إعارة/.test(t) && !/بالمخزون/.test(t) && !shipQ, 'قطعة عند حدا ⇒ «برّا» مع رقم فاتورتها، وبلا طلبات شحن زايدة');
  evs = E2.concat([{ id: 3, ev: 'sold', to: 'sold', at: '2026-12-05T10:00:00Z', ref: 'S-9' }]); t = await hist();
  ok(!/برّا/.test(t) && /مبيع/.test(t) && /الشحن: رجع من الشحن/.test(t) && /القدموس/.test(t) && /TRK5/.test(t) && /A<b>77/.test(t) && /"S-9"/.test(ref), 'المبيوع: وضع شحنه من الأوردر المربوط'); await o.browser.close();

  o = await open('orders.html', H.STAFF_INIT, 390, {}, false); pg = o.pg; const R = [{ id: 3, code: 'R-00003', status: 'new', name: 'زبون', phone: '0944000001', device: 'Canon 70D', problem: 'ما بتشتغل', updated_at: new Date().toISOString(), hist: [] }];
  await pg.context().route(/\/rpc\/gmt_repair_staff/, x => x.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(R) }));
  await pg.waitForFunction(() => window.GMTRepairs); await pg.evaluate(() => { GMTRepairs.open(); }); await pg.waitForSelector('[data-a="hs"]'); await pg.click('[data-a="hs"]'); await pg.waitForSelector('[data-hs] [data-unit]');
  ok(/U-000002/.test(await pg.innerText('[data-hs]')) && /ناطر يشحن/.test(await pg.innerText('[data-hs]')), 'من شاشة الصيانة: «تاريخ الجهاز» بيفتح'); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
