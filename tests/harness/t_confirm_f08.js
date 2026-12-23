// (SH-F08) تأكيدات «عادية» قابلة للعكس ⇒ فوراً + «↶ تراجع ١٠ث»: إعادة ضبط روابط الأدمن السيادي · تفريغ قائمة النقل (نقطة البيع)
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const H = require('./h.js'); const fs = require('fs');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // ① ثابت: المكوّن محمّل بالصفحتين + مسار احتياطي للتأكيد القديم
  const pos = fs.readFileSync('pos.html', 'utf8') + fs.readFileSync('pos-scantools.js', 'utf8') /* (SH-D13) كتلة النقل انتقلت لملفّها */, sov = fs.readFileSync('admin_sovereign.html', 'utf8');
  ok(/gmt-undo\.js/.test(pos) && /gmt-undo\.js/.test(sov), 'gmt-undo.js محمّل بنقطة البيع وبالسيادي');
  ok(/U\.act\('pos-transfer'/.test(pos) && /GMTAsk\.confirm\('تفريغ قائمة النقل/.test(pos), 'تفريغ النقل: act + احتياط التأكيد القديم بغياب المكوّن');
  ok(/U\.act\('sovereign-urls'/.test(sov) && /GMTAsk\.confirm\('إعادة ضبط كل روابط/.test(sov), 'ضبط الروابط: act + احتياط التأكيد القديم');
  // ② ديناميكي: السيادي
  await H.seed();
  const o = await H.open('admin_sovereign.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
  const pg = o.pg;
  ok(await pg.evaluate(() => !!(window.GMTUndoCore && GMTUndoCore.act)), 'المكوّن محمّل بصفحة السيادي');
  await pg.evaluate(() => { window.__asked = 0; const old = GMTAsk.confirm; GMTAsk.confirm = async (...a) => { window.__asked++; return old.apply(GMTAsk, a); }; });
  const keys = await pg.evaluate(() => { const ks = Object.keys(TOOLS).slice(0, 2).map(id => urlKey(id)); ks.forEach((k, i) => localStorage.setItem(k, 'https://example.test/' + i)); return ks; });
  await pg.evaluate(() => resetAllUrls()); await sleep(600);
  ok(await pg.evaluate(ks => ks.every(k => localStorage.getItem(k) == null), keys), 'الضبط نُفّذ فوراً (الروابط انمسحت)');
  ok(await pg.evaluate(() => window.__asked) === 0, 'بلا نافذة تأكيد');
  const btn = await pg.$('[data-gmt-undo-bar] [data-u]'); ok(!!btn, 'ظهر شريط «↶ تراجع»');
  if (btn) { await btn.click(); await sleep(500); }
  ok(await pg.evaluate(ks => ks.map(k => localStorage.getItem(k)).join('|'), keys) === 'https://example.test/0|https://example.test/1', 'التراجع أعاد الروابط كما كانت');
  // ③ حذف ملاحظة أوردر (orders) ⇒ فوراً + تراجع يعيد النصّ بالقاعدة
  const inv = fs.readFileSync('inventory.html', 'utf8'), ord = fs.readFileSync('orders.html', 'utf8');
  ok(/U\.act\('inv-st-draft'/.test(inv) && /GMTAsk\.confirm\('مسح المسوّدة نهائياً؟'\)/.test(inv), 'مسح مسوّدة النقل (inventory): act + احتياط التأكيد القديم');
  ok(/U\.act\('order-note'/.test(ord) && /GMTAsk\.confirm\('حذف الملاحظة؟'\)/.test(ord), 'حذف ملاحظة الأوردر: act + احتياط التأكيد القديم');
  const [od] = await H.call('/rest/v1/gmt_orders', [{ name: 'زبون ملاحظة', phone: '0933000111', address: 'حلب', product: 'عدسة', qty: 1, price: 50, status: 'pending', serial_code: 'N-1', notes: 'ملاحظة للحذف' }]);
  const o2 = await H.open('orders.html', { w: 390, wait: 5000, init: H.ADMIN_INIT });
  const p2 = o2.pg;
  await p2.evaluate(() => { window.__asked = 0; const old = GMTAsk.confirm; GMTAsk.confirm = async (...a) => { window.__asked++; return old.apply(GMTAsk, a); }; });
  const dbN = async () => (await (await fetch(H.M + '/rest/v1/gmt_orders?id=eq.' + od.id + '&select=notes')).json())[0].notes;
  await p2.evaluate(id => { window._currentFudOrderId = id; }, od.id);
  await p2.evaluate(() => gmtDeleteNote()); await sleep(900);
  ok(await dbN() === null, 'حذف الملاحظة نُفّذ فوراً بالقاعدة');
  ok(await p2.evaluate(() => window.__asked) === 0, 'بلا نافذة تأكيد');
  const b2 = await p2.$('[data-gmt-undo-bar] [data-u]'); ok(!!b2, 'شريط «↶ تراجع» ظهر');
  if (b2) { await b2.click(); await sleep(900); }
  ok(await dbN() === 'ملاحظة للحذف', 'التراجع أعاد نصّ الملاحظة بالقاعدة');
  // ④ مسح مسوّدة النقل (inventory): فوراً ⇒ تراجع يرجّع المسوّدة
  const o3 = await H.open('inventory.html', { w: 390, wait: 5000, init: H.ADMIN_INIT });
  const p3 = o3.pg;
  await p3.evaluate(() => { window.__asked = 0; const old = GMTAsk.confirm; GMTAsk.confirm = async (...a) => { window.__asked++; return old.apply(GMTAsk, a); };
    stState = { fromBranch: 'a', toBranch: 'b', items: { 'x1': { qty: 3 } }, title: 'مسوّدة اختبار' };
    localStorage.setItem(ST_DRAFT_KEY, JSON.stringify({ at: Date.now(), state: stState })); });
  await p3.evaluate(() => stClearDraft()); await sleep(600);
  ok(await p3.evaluate(() => localStorage.getItem(ST_DRAFT_KEY) == null && !Object.keys(stState.items).length), 'مسح المسوّدة نُفّذ فوراً');
  ok(await p3.evaluate(() => window.__asked) === 0, 'بلا نافذة تأكيد');
  const b3 = await p3.$('[data-gmt-undo-bar] [data-u]'); ok(!!b3, 'شريط «↶ تراجع» ظهر');
  if (b3) { await b3.click(); await sleep(600); }
  ok(await p3.evaluate(() => !!localStorage.getItem(ST_DRAFT_KEY) && stState.items.x1 && stState.items.x1.qty === 3), 'التراجع أعاد المسوّدة (التخزين + الحالة)');
  // ⑤ حظر / رفع حظر عميل (admin_pos): فوراً بلا تأكيد ⇒ تراجع يرجّع الحالة السابقة بالقاعدة
  const [cu] = await H.call('/rest/v1/gmt_customers', [{ name: 'زبون الحظر', phone: '0933555777', is_blocked: false }]);
  const o4 = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const p4 = o4.pg;
  await p4.evaluate(() => { window.__asked = 0; const old = GMTAsk.confirm; GMTAsk.confirm = async (...a) => { window.__asked++; return old.apply(GMTAsk, a); }; });
  const blk = async () => (await (await fetch(H.M + '/rest/v1/gmt_customers?id=eq.' + cu.id + '&select=is_blocked')).json())[0].is_blocked;
  await p4.evaluate(id => { if (!allCustomers.find(x => String(x.id) === String(id))) allCustomers.push({ id, name: 'زبون الحظر', phone: '0933555777', is_blocked: false }); }, cu.id);
  await p4.evaluate(id => toggleBlockCustomer(id, true, 'زبون الحظر'), cu.id); await sleep(900);
  ok(await blk() === true, 'الحظر نُفّذ فوراً بالقاعدة');
  ok(await p4.evaluate(() => window.__asked) === 0, 'بلا نافذة تأكيد');
  const b4 = await p4.$('[data-gmt-undo-bar] [data-u]'); ok(!!b4, 'شريط «↶ تراجع» ظهر');
  if (b4) { await b4.click(); await sleep(900); }
  ok(await blk() === false, 'التراجع رفع الحظر بالقاعدة');
  ok(/U\.act|_adminAct\(\(block/.test(fs.readFileSync('admin_pos.html', 'utf8')) && /حظر العميل "\$\{name\}"؟/.test(fs.readFileSync('admin_pos.html', 'utf8')), 'احتياط التأكيد القديم موجود (حظر/رفع)');
  console.log(`\nنجح ${pass} · فشل ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
