// (INV-F02) حارس التكرار بلا تعديل بالقاعدة: «الطلب انكتب والردّ ضاع» (نت ضعيف · مهلة ٢٠ث) ⇐ ما بتنحسب مرّتين، ولا بتضيع قطعة بين فرعين
// قبل الإصلاح (GMT_BASE_STOCK=1 بيشغّل نفس السيناريوهات على gmt-stock.js القديم): ① الخصم انحسب مرّتين ③ البند انضاف مرّتين ⑤ بضاعة من لا شي
const H = require('./h.js'); const fs = require('fs'), cp = require('child_process'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const OLD = process.env.GMT_BASE_STOCK === '1';
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed(); await H.call('/__opts', { stock_log: true });
  const names = Array.from({ length: 30 }, (_, i) => 'F' + String(i).padStart(2, '0'));
  await H.call('/rest/v1/products', names.map(b => ({ name: 'منتج ' + b, barcode: b, price: 10, cost_price: 5, haleb: 10, daraa: 0 })));
  const D0 = await dump(), P = {}; D0.products.forEach(p => { P[p.barcode] = p; });
  const { browser, ctx, pg } = await H.open('gmt_blank_none.html', { w: 1200, mobile: false, wait: 200 }).catch(e => { throw e; });
  /* lost[n] = الطلب بيوصل للقاعدة وبينكتب، والردّ بيضيع · dead = النت مقطوع كلّياً */
  const net = { lose: null, dead: false, block: null };
  await ctx.route('**/*.supabase.co/**', async route => {
    const rq = route.request(), u = rq.url();
    if (net.dead || (net.block && net.block(rq))) return route.abort();
    if (net.lose && net.lose(rq)) { net.lose = null; await route.fetch({ url: H.M + u.slice(u.indexOf('/rest/v1/')) }); return route.abort(); }
    return route.fallback();
  });
  const src = OLD ? cp.execSync('git show 871fb085b1a743b593465a49d7dcf5e68e2fed15:gmt-stock.js', { cwd: path.join(__dirname, '../..'), maxBuffer: 1e8 }).toString() : fs.readFileSync(path.join(__dirname, '../../gmt-stock.js'), 'utf8');
  const cfg = await pg.evaluate(() => 1);
  const boot = async (stockSrc) => {
    await pg.goto(H.BASE + 'tests/harness/README.md').catch(() => {});
    await pg.setContent('<html><body></body></html>');
    await pg.evaluate(() => { window.__gmtStockWait = [30, 60, 90]; window.GMTCreds = () => ({ url: 'https://x.supabase.co', key: 'k' }); window.__q = []; window.GMTAsk = { confirm: async (m, o) => { window.__q.push([m, o]); return !!window.__yes; } }; });
    await pg.addScriptTag({ content: "window.GMTStockCtx=function(s,r){window.__gmtStockCtx={src:s||'',ref:r==null?'':String(r),t:Date.now()}};(function(){var o=window.fetch.bind(window);window.fetch=function(u,i){i=Object.assign({},i||{});var m=(i.method||'GET');if(m!=='GET'){var h=Object.assign({},i.headers||{}),c=window.__gmtStockCtx;if(c&&c.src)h['x-gmt-src']=c.src;if(c&&c.ref)h['x-gmt-ref']=encodeURIComponent(c.ref);if(!h['x-gmt-page'])h['x-gmt-page']='test.html';i.headers=h;}return o(u,i);};})();" });
    await pg.addScriptTag({ content: stockSrc });
  };
  await boot(src);
  const qty = async b => { const p = (await dump()).products.find(x => x.barcode === b); return [p.haleb, p.daraa]; };
  const rpcOf = name => rq => rq.url().includes('/rpc/' + name);
  const patchOf = (t, re) => rq => rq.method() === 'PATCH' && rq.url().includes('/' + t + '?') && (!re || re.test(rq.postData() || ''));

  console.log('① الخصم انكتب والردّ ضاع');
  net.lose = rpcOf('deduct_branch_stock');
  let r = await pg.evaluate(id => GMTStock.move('deduct', id, 'haleb', 3), P.F00.id);
  let q = await qty('F00'); ok(r.ok && q[0] === 7, '① انخصم مرّة وحدة (10 ⇐ 7): ' + q[0] + ' · ' + JSON.stringify(r));

  console.log('② الطلب ما وصل أصلاً ⇐ بينعاد بأمان');
  let once = true; net.block = rq => { if (once && rpcOf('deduct_branch_stock')(rq)) { once = false; return true; } return false; };
  r = await pg.evaluate(id => GMTStock.move('deduct', id, 'haleb', 3), P.F01.id); net.block = null;
  q = await qty('F01'); ok(r.ok && q[0] === 7, '② انعادت المحاولة وانخصم مرّة: ' + q[0]);

  console.log('③ استلام: البضاعة انضافت والوسم ما انكتب ⇐ «تأكيد الاستلام» كمان مرّة');
  const mk = async (num, bs, st) => { const t = (await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: num, from_branch: 'haleb', to_branch: 'daraa', status: st || 'pending', created_by: 'x' }])) || []; const d = (await dump()).branch_stock_transfers.find(x => x.transfer_number === num);
    await H.call('/rest/v1/stock_transfer_items', bs.map(b => ({ transfer_id: d.id, product_id: String(P[b].id), product_name: 'منتج ' + b, qty: 2, requested_qty: 2 }))); return d.id; };
  const t3 = await mk('TRF-A3', ['F02', 'F03']);
  net.block = patchOf('stock_transfer_items');
  await pg.evaluate(id => GMTStock.receiveTransfer({ transferId: id, toBranch: 'daraa' }), t3); net.block = null;
  let r3 = await pg.evaluate(id => GMTStock.receiveTransfer({ transferId: id, toBranch: 'daraa' }), t3);
  let a = await qty('F02'), b = await qty('F03'); ok(a[1] === 2 && b[1] === 2, '③ درعا فيها 2 و2 (مو 4): ' + a[1] + ' · ' + b[1]);
  if (!OLD) { ok(r3.already.length === 2 && r3.added.length === 0 && r3.ok, '③ الاستلام التاني عرف إنّهن واصلين: ' + r3.already.length); const it = (await dump()).stock_transfer_items.filter(x => x.transfer_id === t3); ok(it.every(x => x.received_at), '③ وانوسموا «استُلم»'); }

  console.log('④ إضافة للوجهة: الردّ ضاع ⇐ ممنوع ترجع للمصدر (كانت بتصير بالفرعين)');
  net.lose = rpcOf('add_branch_stock');
  await pg.evaluate(id => GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'daraa', qty: 4 }), P.F04.id);
  q = await qty('F04'); ok(q[0] + q[1] === 10, '④ المجموع ضلّ 10: ' + q.join(' + '));

  console.log('⑤ النت قطع بنصّ إنشاء فاتورة ٦ أصناف');
  const five = names.slice(5, 11); let k = 0;
  net.block = rq => { if (rpcOf('deduct_branch_stock')(rq)) { k++; } return k > 3; };   /* ٣ خصومات ثمّ قطع كامل */
  const mkItems = bs => bs.map(x => ({ id: P[x].id, name: 'منتج ' + x, barcode: x, qty: 2 }));
  let c = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'daraa', items: its, creator: 'فاحص' }), mkItems(five)); net.block = null; k = 0;
  let D = await dump(); let outN = 0; for (const x of five) outN += 10 - D.products.find(p => p.barcode === x).haleb;
  ok(outN === 6, '⑤ انخصم 3 أصناف بس (6 قطع): ' + outN);
  if (!OLD) {
    ok(c.interrupted === true && c.failedItems.length === 3, '⑤ النتيجة صريحة: «وقف بالنصّ» · 3 أصناف ما تأكّدت: ' + c.failedItems.length);
    const mv = D.stock_moves.filter(m => m.ref_id === c.transfer.transfer_number); ok(mv.length === 3 && mv.every(m => m.reason === 'transfer_out'), '⑤ كلّ خصم بيحمل رقم الفاتورة بالسجلّ (INV-F01): ' + mv.length);
    /* فتح الصفحة من جديد ⇐ التأكّد التلقائي */
    const v = await pg.evaluate(() => GMTStock.resumeBroken()); ok(v.length === 1 && v[0].bad === 3, '⑤ أوّل ما رجع النت: 3 من 6 ما انخصموا ⇐ «تحتاج تسوية»: ' + JSON.stringify(v));
    D = await dump(); ok(D.branch_stock_transfers.find(t => t.id === c.transfer.id).status === 'needs_settlement', '⑤ حالة الفاتورة «تحتاج تسوية»');
  }
  await pg.evaluate(id => GMTStock.receiveTransfer({ transferId: id, toBranch: 'daraa' }), c.transfer.id);
  D = await dump(); let tot = 0; for (const x of five) { const p = D.products.find(y => y.barcode === x); tot += p.haleb + p.daraa; }
  ok(tot === 60, '⑤ بعد الاستلام المجموع بالفرعين ضلّ 60 (ما انخلقت بضاعة): ' + tot);

  if (!OLD) {
    console.log('⑥ صفحة الإنشاء انسكّرت بلا ما يتأكّد حدا، والفرع استلم');
    const six = names.slice(11, 15); k = 0; net.block = rq => { if (rpcOf('deduct_branch_stock')(rq)) k++; return k > 2; };
    c = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'daraa', items: its, creator: 'فاحص' }), mkItems(six)); net.block = null;
    await pg.evaluate(() => localStorage.clear());
    r = await pg.evaluate(id => GMTStock.receiveTransfer({ transferId: id, toBranch: 'daraa' }), c.transfer.id);
    D = await dump(); tot = 0; for (const x of six) { const p = D.products.find(y => y.barcode === x); tot += p.haleb + p.daraa; }
    ok(tot === 40 && r.added.length === 2 && r.waiting.length === 2, '⑥ استُلم 2 اللي انخصموا بس، والباقي بانتظار التسوية · المجموع ' + tot);
    const w = D.stock_transfer_items.filter(x => x.transfer_id === c.transfer.id && x.deduction_failed); ok(w.length === 2 && w.every(x => x.qty === 0 && x.requested_qty === 2), '⑥ وبيظهروا بالتسوية (0 من 2)');

    console.log('⑦ نفس الفاتورة مرّتين');
    const sev = names.slice(15, 18); const now = new Date().toISOString();
    c = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'daraa', items: its, creator: 'فاحص' }), mkItems(sev)); ok(c.ok && !c.failedItems.length, '⑦ الأولى تمام');
    await H.call('/rest/v1/branch_stock_transfers?id=eq.' + c.transfer.id, { created_at: now }, 'PATCH');
    await pg.evaluate(() => { window.__q = []; window.__yes = false; });
    r = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'daraa', items: its, creator: 'فاحص' }), mkItems(sev));
    const asked = await pg.evaluate(() => window.__q); q = await qty('F15');
    ok(!r.ok && r.duplicate && asked.length === 1 && asked[0][0].includes(c.transfer.transfer_number) && q[0] === 8, '⑦ سأل «نفس النقل مرّتين؟» ووقف بلا خصم: ' + q[0]);
    await pg.evaluate(() => { window.__yes = true; });
    r = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'daraa', items: its, creator: 'فاحص' }), mkItems(sev)); q = await qty('F15'); ok(r.ok && q[0] === 6, '⑦ «مقصودة» ⇐ بتكمّل: ' + q[0]);
    r = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'haleb', items: its, creator: 'فاحص' }), mkItems(sev)); ok(!r.ok && (await qty('F15'))[0] === 6, '⑦ نقل لنفس الفرع مرفوض');

    console.log('⑧ «ما منعرف» محفوظة: نفس الحركة لنفس الفاتورة بتتأكّد أوّل');
    let dead = false; net.lose = null;
    await ctx.route('**/rpc/deduct_branch_stock', async route => { if (dead) return route.fallback(); dead = true; const u = route.request().url(); await route.fetch({ url: H.M + u.slice(u.indexOf('/rest/v1/')) }); net.dead = true; return route.abort(); });
    r = await pg.evaluate(id => GMTStock.move('deduct', id, 'haleb', 1, { src: 'transfer_out', ref: 'T-8', doc: 'T-8' }), P.F20.id);
    ok(!r.ok && r.unknown, '⑧ النت مات ⇐ «ما منعرف» مو «فشل»: ' + (r.error || '').slice(0, 40)); net.dead = false;
    r = await pg.evaluate(id => GMTStock.move('deduct', id, 'haleb', 1, { src: 'transfer_out', ref: 'T-8', doc: 'T-8' }), P.F20.id);
    q = await qty('F20'); ok(r.ok && r.already && q[0] === 9, '⑧ إعادة المحاولة عرفت إنّها انكتبت (9 مو 8): ' + q[0]);

    console.log('⑨ «فكّ العالقة» لتعديل انقطع بنصّه: الخطّة من السجلّ');
    c = await pg.evaluate(its => GMTStock.createTransfer({ from: 'haleb', to: 'daraa', items: its, creator: 'فاحص', allowDuplicate: true }), mkItems(['F21', 'F22']));
    net.lose = null; net.dead = false; let e1 = 0; net.block = rq => { if (/rpc\/(add|deduct)_branch_stock/.test(rq.url())) e1++; return e1 > 1; };
    r = await pg.evaluate(([id, its]) => GMTStock.editTransfer({ id, from: 'haleb', to: 'daraa', items: its, by: 'فاحص', reason: 'تجربة قطع' }), [c.transfer.id, mkItems(['F21', 'F22']).map(x => Object.assign(x, { qty: 5 }))]); net.block = null;
    ok(!r.ok && r.stuck, '⑨ التعديل وقف «قيد التعديل» بلا تراجع عالعمياني');
    const pl = await pg.evaluate(async id => { const g = async p => (await fetch('https://x.supabase.co/rest/v1/' + p)).json(); const t = (await g('branch_stock_transfers?id=eq.' + id))[0]; return GMTStock.unstickPlan(t, await g('stock_transfer_items?transfer_id=eq.' + id)); }, c.transfer.id);
    ok(pl && pl.length === 1 && pl[0].kind === 'add' && pl[0].qty === 3 && pl[0].branch === 'haleb', '⑨ الخطّة: رجّع 3 لحلب بس: ' + JSON.stringify(pl));

    console.log('⑩ جرد (كتابة مشروطة): الردّ ضاع ⇐ الفرق ما بينضاف مرّتين');
    net.lose = rq => rq.method() === 'PATCH' && /\/products\?id=eq/.test(rq.url());
    r = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'haleb', name: 'حلب' }, lines: [{ product_id: id, name: 'منتج F25', after: 4 }], mode: 'local' }), P.F25.id);
    q = await qty('F25'); ok(r.ok && q[0] === 4, '⑩ حلب = 4: ' + q[0] + ' ' + JSON.stringify(r.failed || []));
  }
  await H.call('/__opts', { stock_log: false }); await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
