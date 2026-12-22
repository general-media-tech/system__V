// (ACC-D06 · المالك seq 2293/2295) «🤝 عند ناس» بالجرد: المجموع · لكلّ نقطة · لكلّ منتج · والضغط بيقول مع مين (عبيدة كذا · بلال كذا)
const H = require('./h.js'); const path = require('path'); const SHOT = process.env.SHOT || '';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = p => H.call('/rest/v1/' + p, undefined, 'GET');
const shot = async (pg, n) => { if (SHOT) await pg.screenshot({ path: path.join(SHOT, n + '.png') }); };
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id));
  // ── فاضي ثمّ تسليم من الشاشة (موبايل · أدمن)
  let { pg, browser, errs } = await H.open('inventory.html', { w: 390, h: 844, wait: 6000 });
  await pg.waitForSelector('[data-out-card]', { timeout: 15000 });
  ok(/ما في شي برّا/.test(await pg.innerText('#inv-out')) && !(await pg.$('#inv-out [data-cust-who]')), 'فاضي: بيقول ما في شي برّا، وبلا رقم كاذب');
  await pg.click('[data-out-new]'); await pg.waitForSelector('[data-ho-q]');
  await pg.click('[data-ho-save]'); ok(/قطعة/.test(await pg.innerText('[data-ho-err]')), 'بلا قطع ⇒ رسالة واضحة وما بينحفظ');
  await pg.selectOption('[data-ho-br]', 'haleb');
  await pg.fill('[data-ho-q]', prods[0].barcode); await pg.click(`[data-ho-pick="${P[0]}"]`);
  await pg.fill('[data-ho-n="0"]', '9'); await pg.fill('[data-ho-name]', 'عبيدة'); await pg.click('[data-ho-save]');
  ok(/من 1 لـ/.test(await pg.innerText('[data-ho-err]')) && !(await get('gmt_custody?select=id')).length, 'أكتر من الموجود بالفرع ⇒ مرفوض');
  await pg.fill('[data-ho-n="0"]', '2'); await pg.fill('[data-ho-due]', '2099-01-05'); await shot(pg, 'ho');
  await pg.evaluate(() => { const b = document.querySelector('[data-ho-save]'); b.click(); b.click(); }); await sleep(3500);
  let C = await get('gmt_custody?select=*'), pr = (await get('products?select=id,haleb,daraa')).find(x => String(x.id) === P[0]);
  ok(C.length === 1 && C[0].items[0].qty === 2 && C[0].log[0].purpose === 'loan' && C[0].log[0].due === '2099-01-05' && C[0].kind === 'consign', 'ضغطتين ⇒ تسليمة وحدة (إعارة · موعد رجوع)');
  ok(Number(pr.haleb) === 6 && C[0].items[0].held === true, 'مخزون حلب ما نقص (' + pr.haleb + ')');
  ok(/كلّها مجمّدة: محسوبة على حلب بس برّاها ومو للبيع/.test(await pg.innerText('[data-out-held]')), 'إشعار (seq 2327): مجمّدة — محسوبة على حلب بس برّاها');
  const w2 = await pg.evaluate(async id => { const a = await GMTCustody.create({ kind: 'loan', holder_name: 'فحص', branch_key: 'haleb', items: [{ pid: id, name: 'x', qty: 5 }] });
    const b = await GMTCustody.create({ kind: 'loan', holder_name: 'فحص', branch_key: 'haleb', before: true, items: [{ pid: id, name: 'x', qty: 5 }] }); const r = await GMTCustody.giveBack(b.rec, { [id]: 5 });
    return { bad: a.bad.length, st: a.rec.status, bn: b.bad.length, back: r.rec.status, O: (({ addQty, heldQty, addValue }) => ({ addQty, heldQty, addValue }))(GMTCustody.outOf([{ status: 'open', holder_name: 'أ', branch_key: 'h', created_at: '', items: [{ pid: 1, qty: 2, held: true }, { pid: 1, qty: 1 }] }], () => 10)) }; }, P[0]);
  pr = (await get('products?select=id,haleb')).find(x => String(x.id) === P[0]);
  ok(w2.bad === 1 && w2.st === 'closed', 'الموجود 6 ومنهم 2 برّا ⇒ ما بينعطى 5 لحدا تاني');
  ok(w2.bn === 0 && w2.back === 'closed' && Number(pr.haleb) === 6, '«طالعة من قبل» بتنسجّل، ورجوعها ما بيزيد المخزون (' + pr.haleb + ')');
  ok(w2.O.addQty === 1 && w2.O.heldQty === 2 && w2.O.addValue === 10, 'الحسابات: اللي من عدد الفرع ما بينحسب مرّتين ' + JSON.stringify(w2.O));
  ok(await pg.innerText('[data-out-qty]') === '2', 'رقم «عند ناس» صار 2 بلا تحديث الصفحة');
  await pg.waitForSelector('#branch-stats .gd-card[data-key="haleb"] .gd-out', { timeout: 6000 }).catch(() => {});
  const gd = await pg.evaluate(() => { const c = document.querySelector('#branch-stats .gd-card[data-key="haleb"]'); return { t: c ? c.querySelector('.gd-out').innerText : '', n: c ? parseInt(c.querySelector('.gd-qty').textContent.replace(/,/g, '')) : 0, h: c ? parseInt((c.querySelector('[data-gd-here]') || {}).textContent) : -1 }; });
  ok(/مجمّد عند ناس: 2/.test(gd.t) && gd.h === gd.n - 2, 'بطاقة الفرع: «مجمّد عند ناس 2 · موجود فعلياً» = العدد − 2 (' + JSON.stringify(gd) + ')');
  // ── ناس أكتر · فرعين · اسم مكتوب بطريقتين · متأخّر · راجع جزء
  const mk = (h, br, items, extra, act) => ({ kind: 'consign', holder_name: h, branch_key: br, status: 'open', items, created_at: '2026-12-01T10:00:00Z', log: [Object.assign({ act: 'open', at: '2026-12-01T10:00:00Z' }, extra || {})] });
  const it = (i, q, b) => ({ pid: P[i], barcode: prods[i].barcode, name: prods[i].name, qty: q, back: b || 0, sold: 0 });
  await H.call('/rest/v1/gmt_custody', mk('عبيده', 'haleb', [it(1, 1)]));
  await H.call('/rest/v1/gmt_custody', mk('بلال', 'daraa', [it(0, 3, 1)], { purpose: 'loan', due: '2026-12-10' }));
  await H.call('/rest/v1/gmt_custody', Object.assign(mk('مسكّر', 'daraa', [it(2, 4, 4)]), { status: 'closed' }));
  await browser.close();
  for (const [w, h] of [[390, 844], [1366, 850]]) {
    ({ pg, browser, errs } = await H.open('inventory.html', { w, h, wait: 6000, mobile: w < 700 })); await pg.waitForSelector('[data-out-br]', { timeout: 15000 }); await sleep(600);
    const g = await pg.evaluate(() => ({ q: document.querySelector('[data-out-qty]').textContent, v: document.querySelector('[data-out-value]').textContent, br: [...document.querySelectorAll('[data-out-br]')].map(b => b.innerText), late: (document.querySelector('[data-out-late]') || {}).innerText || '', dist: [...document.querySelectorAll('#branch-stats .gd-out')].map(b => b.closest('.gd-card').dataset.key + ':' + b.querySelector('b').textContent).sort().join(), ov: document.documentElement.scrollWidth - innerWidth }));
    ok(g.q === '5' && g.v === '300.00$', w + ': المجموع 5 قطع بـ300$ (الراجع والمسكّر مو محسوبين) — ' + g.q + ' / ' + g.v);
    ok(g.br.join('|') === 'من حلب: 3|من درعا: 2' && g.dist === 'daraa:2,haleb:2' /* حلب: 2 مجمّد + 1 طالع من العدد */, w + ': لكلّ نقطة — ' + g.br.join(' · ') + ' وبطاقات الفروع ' + g.dist);
    ok(/1/.test(g.late), w + ': المتأخّر ظاهر'); ok(g.ov <= 0, w + ': بلا تمرير أفقي (' + g.ov + ')');
    await shot(pg, 'card' + w);
    await pg.click('[data-cust-who][data-cust-br=""]:not([data-cust-prod])'); await pg.waitForSelector('[data-out-person]'); await sleep(300); await shot(pg, 'who' + w);
    let L = await pg.evaluate(() => [...document.querySelectorAll('[data-out-person]')].map(x => x.querySelector('b').textContent + '=' + x.querySelector('[data-who-n]').textContent).sort().join('|'));
    ok(L === 'بلال=قطعتين|عبيدة=3 قطع' || L === 'بلال=قطعتين|عبيده=3 قطع', w + ': الضغط بيطلّع كلّ شخص وكم معه، وعبيدة/عبيده شخص واحد — ' + L);
    await pg.keyboard.press('Escape'); await sleep(500);
    // بطاقة الفرع: الشارة بتفتح «مع مين» وما بتفلتر
    await pg.click('#branch-stats .gd-card[data-key="daraa"] .gd-out'); await pg.waitForSelector('[data-out-person]'); await sleep(200);
    L = await pg.evaluate(() => [[...document.querySelectorAll('[data-out-person]')].length, document.querySelector('[data-who]').innerText.includes('بلال'), typeof currentBranchFilter !== 'undefined' ? currentBranchFilter || '' : ''].join());
    ok(L === '1,true,', w + ': نقطة درعا ⇒ بلال لحاله، والقائمة ما تفلترت (' + L + ')');
    await pg.keyboard.press('Escape'); await sleep(500);
    // سطر المنتج
    const sel = `[data-id="${P[0]}"] [data-cust-who="${P[0]}"]`;
    ok(/4 عند ناس/.test(await pg.innerText(sel)), w + ': سطر المنتج عليه «🤝 4 عند ناس»');
    await pg.click(sel); await pg.waitForSelector('[data-out-person]'); await sleep(200); await shot(pg, 'prod' + w);
    L = await pg.evaluate(() => [[...document.querySelectorAll('[data-out-person]')].map(x => x.querySelector('[data-who-n]').textContent).join('+'), !!(document.getElementById('detail-modal') && getComputedStyle(document.getElementById('detail-modal')).display !== 'none' && document.getElementById('detail-modal').classList.contains('open'))].join());
    ok(L === 'قطعتين+قطعتين,false', w + ': الضغط عليه بيقول مع مين هالمنتج بس، وما بيفتح التفاصيل تحته (' + L + ')');
    await pg.keyboard.press('Escape'); await sleep(500);
    await pg.evaluate(id => openDetailModal(id), P[0]); await sleep(500);
    ok(/عند ناس 4/.test(await pg.evaluate(() => (document.querySelector('[data-cust-prod]') || {}).innerText || '')), w + ': التفاصيل: مع مين وكم'); await shot(pg, 'det' + w);
    ok(!errs.filter(e => !/404|Failed to load/.test(e)).length, w + ': بلا أخطاء JS ' + errs.filter(e => !/404|Failed to load/.test(e)).slice(0, 2).join(' | '));
    if (w === 1366) { await pg.evaluate(() => { closeModal('detail-modal'); setView('table'); }); await sleep(700); const tb = await pg.$$eval(`#table-body [data-cust-who="${P[0]}"]`, x => x.length); await pg.evaluate(() => setView('cards')); await sleep(700); const cb = await pg.$$eval(`#cards-grid [data-cust-who="${P[0]}"]`, x => x.length); ok(tb === 1 && cb === 1, 'الشارة بعرض الجدول والبطاقات كمان (' + tb + '/' + cb + ')'); }
    // رجوع كامل من اللوحة ⇒ الرقم بينزل
    if (w === 1366) {
      await pg.evaluate(() => closeModal('detail-modal')); await pg.evaluate(async () => { const r = (await GMTCustody.list('&holder_name=eq.' + encodeURIComponent('بلال')))[0]; window.__r = r; GMTCustody.openPanel(); });
      await pg.waitForSelector('[data-cu-back]'); await pg.evaluate(() => document.querySelector('[data-cu-back="' + __r.id + '"]').click()); await pg.waitForSelector('.gmtask-b.pri'); await pg.click('.gmtask-b.pri'); await sleep(2000);
      await pg.keyboard.press('Escape'); await sleep(3000);
      ok(await pg.innerText('[data-out-qty]') === '3' && Number((await get('products?select=id,daraa')).find(x => String(x.id) === P[0]).daraa) === 4, 'رجّع بلال ⇒ «عند ناس» 3 والمتاح بدرعا زاد');
    }
    await browser.close();
  }
  // ── الموظّف: فرعه بس وبلا قيمة
  await H.call('/rest/v1/gmt_custody', mk('سعيد', 'daraa', [it(3, 1)]));
  ({ pg, browser } = await H.open('inventory.html', { init: H.STAFF_INIT, wait: 6000 }));
  const st = await pg.evaluate(() => ({ t: (document.getElementById('inv-out') || {}).innerText || '', q: (document.querySelector('[data-out-qty]') || {}).textContent, v: !!document.querySelector('[data-out-value]') }));
  ok(!st.v && (st.q === '1' || !st.t), 'الموظّف: شي فرعه بس (1) وبلا قيمة الكلفة — ' + (st.q || 'الصفحة مو إله')); await browser.close();
  // ── الحسابات: البضاعة لمّا تطلع لعند حدا ما بتغيّر الصافي
  const B = require('../../gmt-books.js'), base = { invoices: [], expenses: [], assetsList: [] };
  const a = B.position(Object.assign({}, base, { stock: { value: 600, units: 10, noCost: 0 }, custody: { value: 0, qty: 0, noCost: 0 } })), b = B.position(Object.assign({}, base, { stock: { value: 420, units: 7, noCost: 0 }, custody: { value: 180, qty: 3, noCost: 0 } }));
  ok(a.net === b.net && b.custody.value === 180, 'الصافي ثابت لمّا القطع تطلع لعند حدا (' + a.net + ' = ' + b.net + ')');
  console.log(fails ? `FAIL ${fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
