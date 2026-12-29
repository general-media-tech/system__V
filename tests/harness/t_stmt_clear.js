// (المالك seq 2457) «كشفي» واضح من الطرفين: الجواب أوّلاً · نفس الأرقام للأدمن وللموظّف · الورقة فيها كلّ الأسطر (كانت المبيع/السحب/العمولة بتختفي)
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
(async () => {
  await H.seed(); const BK = 'daraa';
  const inv = (id, no, total, at) => ({ id, inv_number: no, branch_key: BK, total, paid_amount: total, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', cashier_name: 'سامر', sale_type: total < 0 ? 'مرتجع' : 'نقدي', created_at: at });
  await H.call('/rest/v1/invoices', [inv(9401, 'S-0', 80, ago(24 * 20)), inv(9402, 'S-1', 200, ago(5)), inv(9403, 'S-2', 60, ago(4)), inv(9404, 'S-3', -20, ago(3))]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 8401, invoice_id: 9402, branch_key: BK, cashier_name: 'سامر', amount: 25, approved: true, approved_at: ago(5), paid: false, created_at: ago(5) }]);
  await H.call('/rest/v1/branch_transfers', [{ id: 'cccccc01-0000-4000-8000-000000000001', branch_key: BK, type: 'remit', kind: 'withdraw', status: 'received', amount: 150, created_at: ago(2), transfer_date: ago(2).slice(0, 10) }]);
  const read = (pg, sel) => pg.evaluate((q) => { const e = document.querySelector(q + ' [data-stmt]'); if (!e) return null; const g = (x) => ((e.querySelector(x) || {}).innerText || '').replace(/\s+/g, ' '); const nums = (t) => (t.match(/[+−-]?\$[\d,.]+/g) || []);
    const w = document.documentElement; return { net: g('[data-stmt-net]'), eq: g('[data-stmt-eq]'), comm: g('[data-stmt-comm]'), all: nums(g('[data-stmt-net]') + g('[data-stmt-eq]') + g('[data-stmt-comm]') + g('table')).join(' '), over: e.scrollWidth > e.clientWidth + 1 || w.scrollWidth > innerWidth + 1, top: e.querySelector('[data-stmt-net]').getBoundingClientRect().top }; }, sel);
  const month = (pg, sel) => pg.evaluate((q) => { const k = [...document.querySelectorAll(q + ' [data-stmt-per]')].pop(); k.click(); }, sel);
  const print = (pg, sel) => pg.evaluate(async (q) => { window.GMTPrintWhenReady = () => {}; document.querySelector(q + ' #stmt-print').click(); const d = document.getElementById('gmt-stmt-frame').contentDocument; return { t: d.body.innerText.replace(/\s+/g, ' '), btn: d.querySelectorAll('button,select').length, html: d.documentElement.outerHTML }; }, sel);
  // الموظّف
  let o = await H.open('pos.html', { init: H.STAFF_INIT + ";try{localStorage.setItem('gmt_whatsnew_seen','999999')}catch(e){}", w: 390, h: 844, mobile: true, wait: 6500 });
  await o.pg.evaluate(() => { try { branch = { key: 'daraa', name: 'درعا' }; } catch (_) {} openMyStatement(); }); await o.pg.waitForSelector('#gmt-mystmt [data-stmt-net]', { timeout: 12000 });
  await month(o.pg, '#gmt-mystmt'); const a = await read(o.pg, '#gmt-mystmt');
  if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '-pos.png' });
  ok(/عليك تسلّم للإدارة/.test(a.net) && /145\.00/.test(a.net) && /170\.00/.test(a.net) && /25\.00/.test(a.net), 'الموظّف: معك 170 − عمولتك 25 ⇒ «عليك تسلّم 145» أوّل شي: ' + a.net);
  ok(/داخل \$340\.00 مبيعات/.test(a.eq) && /طالع \$170\.00/.test(a.eq) && /للإدارة \(1\) \$150\.00/.test(a.eq) && /هلّق معك بالصندوق \$170\.00/.test(a.eq), 'داخل 340 أخضر · طالع 170 أحمر · هلّق معك 170: ' + a.eq.slice(0, 200));
  ok(!a.over && a.top < 200, 'بلا تمرير عرضي والجواب فوق');
  const pr = await print(o.pg, '#gmt-mystmt');
  ok(!pr.btn && /مبيعات/.test(pr.t) && /للإدارة \(1\)/.test(pr.t) && /مرتجعات/.test(pr.t) && /توقيع الموظّف/.test(pr.t) && /على النقطة تسلّم للإدارة \$145\.00/.test(pr.t) && !/أنت|معك|عندك|إلك/.test(pr.t), 'الورقة: كلام محايد للطرفين · أسطر المبيع والسحب والمرتجع موجودة وبلا أزرار');
  if (process.env.SHOT) { const p2 = await o.pg.context().newPage(); await p2.setViewportSize({ width: 794, height: 1123 }); await p2.setContent(pr.html); await p2.screenshot({ path: process.env.SHOT + '-print.png' }); await p2.close(); }
  await o.pg.waitForTimeout(500);   /* الشريط التلقائي بيتركّب بعد ~١٢٠ms */
  const vis = await o.pg.evaluate(() => { const e = document.querySelector('#gmt-mystmt [data-stmt]'); return { emo: (e.innerText.match(/\p{Extended_Pictographic}/gu) || []).join(''), arw: [e.querySelectorAll('[data-cash-in] [data-arw="in"]').length, e.querySelectorAll('[data-cash-out] [data-arw="out"]').length], col: ['in', 'out'].map(k => getComputedStyle(e.querySelector('[data-cash-' + k + ']')).backgroundColor).join('|') }; });
  ok(!vis.emo && vis.arw.join() === '1,1' && vis.col === 'rgb(236, 253, 245)|rgb(254, 242, 242)', 'بلا إيموجي (seq 2473) · أسهم داخل/طالع · أخضر/أحمر ' + JSON.stringify(vis));
  /* (seq 2487) الحساب خطوة خطوة — نفس أرقام درعا: ٦ بالصندوق، انبعت ٢٢، والسبب بيعة ٢٠ ما كانت مسجّلة */
  const stp = await o.pg.evaluate(() => { const G = GMTSettlements, at = (n) => new Date(Date.now() - (20 - n) * 60000).toISOString(), iv = (id, tot, n) => ({ id, inv_number: 'D-' + id, customer_name: 'ز', branch_key: 'daraa', total: tot, paid_amount: tot, remaining_amount: 0, payment_status: 'paid', sale_type: 'نقدي', created_at: at(n) }), tr = (k, type, kind, amount, n, x) => Object.assign({ id: 'ffffff0' + k + '-0000-4000-8000-000000000001', branch_key: 'daraa', type, kind, status: 'received', amount, created_at: at(n) }, x);
    const T = [tr(1, 'remit', 'advance', 22, 5), tr(2, 'expense', null, -4, 6), tr(3, 'remit', 'withdraw', 90, 2), tr(4, 'reversal', 'reversal:x', 90, 3, { reversed_of: 'ffffff03-0000-4000-8000-000000000001' })];
    const run = (inv) => { const R = G.statementCore({ invoices: inv, transfers: T, comms: [] }), h = document.createElement('div'); document.body.appendChild(h); h.id = 'stp'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#fff;overflow:auto;padding:10px'; G.statementMount(h, R, 'مثال', { self: true, stepsOpen: true, month: at(0).slice(0, 7) });
      const d = h.querySelector('[data-steps]'), out = { t: d.innerText.replace(/\s+/g, ' '), over: d.querySelectorAll('[data-step-over]').length, n: d.querySelectorAll('[data-step]').length }; if (inv.length === 1) { d.scrollIntoView(); } else h.remove(); return out; };
    const good = run([iv(1, 6, 1), iv(2, 20, 4)]), bad = run([iv(1, 6, 1)]); return { good, bad }; });
  ok(stp.good.n === 4 && !stp.good.over && /\$6\.00 \+ \$20\.00 = \$26\.00/.test(stp.good.t) && /\$26\.00 − \$22\.00 = \$4\.00/.test(stp.good.t) && /\$4\.00 − \$4\.00 = \$0\.00/.test(stp.good.t), 'خطوة خطوة: 6+20=26 · 26−22=4 · 4−4=0 (والحركة المعكوسة برّا السلسلة): ' + stp.good.t.slice(0, 260));
  ok(stp.bad.over >= 1 && /طلع \$22\.00 والموجود \$6\.00، يعني \$16\.00 زيادة/.test(stp.bad.t), 'لو البيعة ما تسجّلت: بيقول وين الغلط وقدّيش (16 زيادة)');
  if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '-steps.png' });
  await o.pg.evaluate(() => document.getElementById('stp').remove());
  /* (ACC-F21) إشعار الموظّف بفرق جرد بداية السنة: جملة مو «كسر» */
  const fd = await o.pg.evaluate(() => [-55, 12].map(v => _cashFeedText({ type: 'kasr', kind: 'opening_diff', status: 'received', amount: v }).x.replace(/<[^>]+>/g, '')).concat(_cashFeedText({ type: 'kasr', status: 'received', amount: 1 }).x.replace(/<[^>]+>/g, '')));
  ok(/زيادة 55\.00/.test(fd[0]) && /نقص 12\.00/.test(fd[1]) && /^كسر/.test(fd[2]), 'إشعار جرد بداية السنة مفهوم: ' + fd[0]);
  /* (seq 2481) محصّل / غير محصّل: فاتورة شحن تحصّلت بحركة مربوطة ⇒ محصّلة رغم إنّ remaining بالفاتورة لسّا كامل */
  const col = await o.pg.evaluate(() => { const G = GMTSettlements, t = new Date().toISOString(), old = new Date(Date.now() - 8 * 864e5).toISOString(), iv = (id, no, tot, rem, st, at) => ({ id, inv_number: no, customer_name: 'زبون ' + id, branch_key: 'daraa', total: tot, paid_amount: tot - rem, remaining_amount: rem, payment_status: rem ? 'unpaid' : 'paid', sale_type: st, created_at: at || t });
    const R = G.statementCore({ invoices: [iv(1, 'C-1', 100, 0, 'نقدي'), iv(2, 'C-2', 945, 945, 'آجل (شحن)'), iv(3, 'C-3', 60, 40, 'آجل', old)], transfers: [{ id: 'eeeeee01-0000-4000-8000-000000000001', branch_key: 'daraa', type: 'collection', status: 'pending', amount: 945, invoice_id: '2', note: 'تحصيل شحن — فاتورة #C-2', created_at: t }], comms: [{ id: 9, invoice_id: 3, amount: 6, approved: true, awaiting_collection: true, created_at: old }] });
    const h = document.createElement('div'); document.body.appendChild(h); h.id = 'col'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#fff;overflow:auto;padding:10px'; G.statementMount(h, R, 'مثال', { self: true, month: 'x' && t.slice(0, 7) });
    const c = h.querySelector('[data-collect]'); c.scrollIntoView({ block: 'center' }); return { t: c.innerText.replace(/\s+/g, ' '), rows: c.querySelectorAll('[data-collect-row]').length, box: R.box, all: h.innerText.replace(/\s+/g, ' ') }; });
  ok(col.rows === 1 && /زبون 3/.test(col.t) && !/زبون 2/.test(col.t) && /\$40\.00/.test(col.t) && /دفع منها \$20\.00/.test(col.t) && /عمولتك عليها \$6\.00/.test(col.t) && /من 8 أيام/.test(col.t), 'غير محصّل: بس اللي فعلاً عند الزبون (40 من 8 أيام + عمولتها) · فاتورة الشحن المقبوضة محصّلة: ' + col.t);
  ok(/تحصّل ثمن أوردر شحن/.test(col.all) && !/معلّق \(لسّا/.test(col.all), 'حركة التحصيل مكتوبة باسمها · والعمولة ما بتتكرّر');
  if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '-col.png' });
  await o.pg.evaluate(() => document.getElementById('col').remove());
  /* الصندوق بالسالب ⇒ كلام مو إشارة ناقص */
  const neg = await o.pg.evaluate(() => { const G = GMTSettlements, t = new Date().toISOString(), inv = [{ id: 1, inv_number: 'N-1', branch_key: 'daraa', total: 100, paid_amount: 100, payment_status: 'paid', sale_type: 'نقدي', created_at: t }], tr = [{ id: 'dddddd01-0000-4000-8000-000000000001', branch_key: 'daraa', type: 'remit', kind: 'withdraw', status: 'received', amount: 130, created_at: t }];
    const R = G.statementCore({ invoices: inv, transfers: tr, comms: [{ id: 1, invoice_id: 1, amount: 25, approved: true, approved_at: t, created_at: t }] }), h = document.createElement('div'); document.body.appendChild(h); h.id = 'neg'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#fff;overflow:auto;padding:10px';
    const out = {}; G.statementMount(h, R, 'مثال', { self: true }); out.me = h.innerText.replace(/\s+/g, ' '); out.box = R.box; return out; });
  ok(neg.box === -30 && /إلك عند الإدارة \$55\.00/.test(neg.me) && /الإدارة سحبت من الصندوق أكتر من اللي كان فيه إلك \$30\.00/.test(neg.me) && /هلّق إلك عند الإدارة \$30\.00/.test(neg.me) && !/−\$30|-30|−\$55/.test(neg.me), 'السالب صار كلام: «سحبت أكتر من اللي كان فيه — إلك 30» + عمولة 25 = «إلك عند الإدارة 55»: ' + neg.me.slice(0, 260));
  if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '-neg.png' });
  await o.pg.evaluate(() => document.getElementById('neg').remove());
  await o.pg.evaluate(() => document.querySelector('#gmt-mystmt [data-stmt-cat="wd"]').click());
  ok(await o.pg.evaluate(() => { const r = [...document.querySelectorAll('#gmt-mystmt tr[data-cat]')]; return r.length === 1 && r[0].dataset.cat === 'wd'; }), 'الكبسة على سطر بتفلتر الحركات');
  const real = o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join('|')); await o.browser.close();
  // الأدمن — نفس الأرقام
  o = await H.open('admin_pos.html', { init: H.ADMIN_INIT + ';window.GMTSandbox={active:true};', w: 390, h: 844, wait: 6000 });
  await o.pg.waitForFunction(() => window.allInvoices && window.allInvoices.length && window.GMTSettlements, null, { timeout: 20000 });
  await o.pg.evaluate(() => GMTSettlements.openStatement('daraa')); await o.pg.waitForSelector('#gmt-acct-stmt [data-stmt-net]', { timeout: 8000 });
  await month(o.pg, '#gmt-acct-stmt'); const c = await read(o.pg, '#gmt-acct-stmt');
  if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '-admin.png' });
  ok(/إلك عند النقطة/.test(c.net) && a.all === c.all, 'الأدمن والموظّف: كلّ الأرقام متطابقة' + (a.all === c.all ? '' : ' ⇐ ' + a.all + ' ≠ ' + c.all));
  await o.browser.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
