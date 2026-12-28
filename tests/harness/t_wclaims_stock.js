// (BAL-F11) «سحب البديل من المخزون» بأداة الكفالة: قطعة وحدة بمصدر warranty · ولا طريقة بتخصم مرّتين · رجوع محمي · 390px
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed(); await H.call('/__opts', { stock_log: true });
  const N = 12, ids = Array.from({ length: N }, (_, i) => 'W' + (100 + i));
  await H.call('/rest/v1/products', ids.map((s, i) => ({ name: 'بديل ' + s, barcode: 'RP' + s, price: 10, cost_price: 5, haleb: 5, daraa: 0 })));
  await H.call('/rest/v1/warranties', ids.map(s => ({ short_id: s, customer_name: 'زبون ' + s, product_name: 'بديل ' + s, serial_no: 'SN-' + s, status: 'active', expiry_date: '2027-10-01', created_at: '2026-10-01T10:00:00Z' })));
  await H.call('/rest/v1/warranty_claims', ids.map((s, i) => ({ id: 501 + i, warranty_short_id: s, received_at: '2026-12-01', resolution: s === 'W111' ? 'repair' : 'replace', resolution_details: 'تجربة', consumed: true, voided: false, void_reason: null })));
  const { browser, ctx, pg, errs } = await H.open('guarantee_admin.html', { w: 390, h: 844, wait: 4500 });
  /* lose = انكتب والردّ ضاع · block = ما وصل · bad = القاعدة رفضت */
  const net = { lose: null, block: null, bad: null };
  await ctx.route('**/*.supabase.co/**', async route => {
    const rq = route.request(), u = rq.url();
    if (net.bad && net.bad(rq)) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"رفض تجربة"}' });
    if (net.block && net.block(rq)) return route.abort();
    if (net.lose && net.lose(rq)) { await route.fetch({ url: H.M + u.slice(u.indexOf('/rest/v1/')) }); return route.abort(); }
    return route.fallback();
  });
  const calm = () => { net.lose = net.block = net.bad = null; };
  const fast = p => p.evaluate(() => { window.__gmtStockWait = [30, 60, 90]; });
  const st = async s => { const d = await dump(), p = d.products.find(x => x.name === 'بديل ' + s), c = d.warranty_claims.find(x => x.warranty_short_id === s);
    return { h: p.haleb, d: p.daraa, m: c.void_reason ? JSON.parse(c.void_reason) : null, L: (d.stock_moves || []).filter(x => x.item_id === String(p.id)) }; };
  const openC = async (p, s) => { await p.evaluate(() => { ['gmt-wcs', 'gmt-wc'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); }); await p.click(`[data-wc-open="${s}"]`); await p.waitForSelector('#gmt-wc [data-wc-item]'); };
  const win = async (p, s, br = 'haleb') => { await openC(p, s); await p.click('[data-wc-stk="pull"]'); await p.waitForFunction(() => document.querySelector('#wcs-b') && document.querySelector('#wcs-b').options.length > 1 && /\(\d+\)/.test(document.querySelector('#wcs-b').innerText)); await p.selectOption('#wcs-b', br); };
  const idle = p => p.waitForFunction(() => { const m = document.querySelector('#gmt-wc [data-wc-msg]'); return m && !document.getElementById('gmt-wcs') && m.textContent.length > 2; }, null, { timeout: 25000 });
  const msg = p => p.evaluate(() => document.querySelector('#gmt-wc [data-wc-msg]').textContent);
  const go = async p => { await p.click('[data-wcs-go]'); await idle(p); return msg(p); };
  const press = async (p, a) => { await p.click(`[data-wc-stk="${a}"]`); await idle(p); await p.waitForFunction(() => document.querySelector('#gmt-wc [data-wc-msg]').textContent !== '…', null, { timeout: 25000 }); return msg(p); };
  const flat = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#gmt-wc .wc-box,#gmt-wcs .wc-box,#gmt-wc .wc-b,#gmt-wcs .wc-b')].every(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= innerWidth));
  const rpc = n => rq => rq.url().includes('/rpc/' + n), claimP = rq => rq.method() === 'PATCH' && rq.url().includes('/warranty_claims');
  await fast(pg); await pg.evaluate(() => { GMTAsk.confirm = async () => true; });
  let r, a;

  console.log('① سحب عادي');
  await openC(pg, 'W111'); ok(!(await pg.$('[data-wc-stk]')), '① «إصلاح» ⇐ ما في زرّ');
  await win(pg, 'W100');
  a = await st('W100'); ok(a.h === 5 && !a.m, '① فتح النافذة ما بيخصم شي');
  const pv = await pg.evaluate(() => [wcs('q').value, document.querySelector('[data-wcs-before]').textContent, document.querySelector('[data-wcs-after]').textContent].join('|') + document.querySelector('[data-wcs-see]').innerText, await pg.evaluate(() => { window.wcs = i => document.getElementById('wcs-' + i); }));
  ok(/^بديل W100\|5\|4/.test(pv) && /حلب/.test(pv), '① المنتج معبّى لحاله + الفرع + قبل 5 بعد 4');
  ok(await flat(), '① 390px بلا تمرير أفقي (النافذتين)');
  await pg.screenshot({ path: '/tmp/gmt-out/wclaims_stock_390.png' }).catch(() => {});
  r = await go(pg); a = await st('W100');
  ok(a.h === 4 && a.L.length === 1 && a.L[0].delta === -1 && a.L[0].ref_type === 'warranty' && /W100/.test(a.L[0].ref_id), '① قطعة وحدة بمصدر warranty: ' + a.h + ' · ' + r);
  ok(a.m && a.m.s === 'out' && a.m.by && a.m.b === 'haleb', '① العلامة عالكفالة: مين ومن وين');
  ok(!!(await pg.$('[data-wc-stk-done]')) && !(await pg.$('[data-wc-stk="pull"]')) && await flat(), '① السجلّ بيبيّنها والزرّ اختفى · بلا تمرير أفقي');

  console.log('② كبستين ورا بعض · جهازين');
  await win(pg, 'W101'); await pg.evaluate(() => { const b = document.querySelector('[data-wcs-go]'); b.click(); b.click(); b.disabled = false; b.click(); }); await idle(pg);
  a = await st('W101'); ok(a.h === 4 && a.L.length === 1, '② كبسات متتالية ⇐ خصم واحد: ' + a.h);
  const p2 = await ctx.newPage(); await p2.goto(H.BASE + 'guarantee_admin.html', { waitUntil: 'domcontentloaded' }); await p2.waitForSelector('[data-wc-open="W102"]', { timeout: 20000 }); await p2.waitForTimeout(1500); await fast(p2);
  await win(pg, 'W102'); await win(p2, 'W102'); r = await Promise.all([go(pg), go(p2)]);
  a = await st('W102'); ok(a.h === 4 && a.L.length === 1 && a.m.s === 'out', '② جهازين بنفس اللحظة ⇐ خصم واحد: ' + r.join(' | '));
  await win(pg, 'W103'); await win(p2, 'W103'); await go(pg); r = await go(p2);
  a = await st('W103'); ok(a.h === 4 && /من قبل/.test(r), '② نافذة قديمة مفتوحة بجهاز تاني ⇐ مرفوضة: ' + r);
  await p2.close();

  console.log('③ تحديث الصفحة بعد السحب');
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForSelector('[data-wc-open="W100"]', { timeout: 20000 }); await pg.waitForTimeout(2500); await fast(pg); await pg.evaluate(() => { GMTAsk.confirm = async () => true; });
  await openC(pg, 'W100'); ok(!!(await pg.$('[data-wc-stk-done]')) && !(await pg.$('[data-wc-stk="pull"]')) && (await st('W100')).h === 4, '③ ضلّت مسحوبة وما في زرّ سحب');
  await pg.click('[data-wc-edit]'); await pg.fill('#wc-det', 'تعديل'); await pg.evaluate(() => { document.getElementById('wc-used').checked = true; }); await pg.click('[data-wc-save]'); await pg.waitForFunction(() => !document.getElementById('gmt-wc'));
  ok(((await st('W100')).m || {}).s === 'out', '③ تحديث السجلّ العادي ما بيمحي العلامة');

  console.log('④ ما في رصيد');
  await win(pg, 'W104', 'daraa'); ok(await pg.evaluate(() => document.querySelector('[data-wcs-go]').disabled && /ما في رصيد/.test(document.querySelector('[data-wcs-see]').innerText)), '④ الزرّ مسكّر و«ما في رصيد»');
  await pg.selectOption('#wcs-b', 'haleb'); const id4 = (await dump()).products.find(x => x.name === 'بديل W104').id;
  await H.call('/rest/v1/products?id=eq.' + id4, { haleb: 0 }, 'PATCH'); r = await go(pg); a = await st('W104');
  ok(a.h === 0 && !a.m && /ما في رصيد/.test(r), '④ انباعت آخر قطعة وقت النافذة مفتوحة ⇐ رفض وبلا علامة: ' + r);

  console.log('⑤ الخصم فشل');
  await win(pg, 'W105'); net.bad = rq => rpc('deduct_branch_stock')(rq) || (rq.method() === 'PATCH' && rq.url().includes('/products')); r = await go(pg); calm(); a = await st('W105');
  ok(a.h === 5 && !a.m && /ما انسحب شي/.test(r) && !!(await pg.$('[data-wc-stk="pull"]')), '⑤ رسالة واضحة والكفالة بلا علامة: ' + r.slice(0, 80));
  await win(pg, 'W105'); await go(pg); ok((await st('W105')).h === 4, '⑤ محاولة جديدة ⇐ خصم واحد');

  console.log('⑥ الردّ ضاع');
  let once = true; await win(pg, 'W106'); net.lose = rq => once && rpc('deduct_branch_stock')(rq) && !(once = false); r = await go(pg); calm(); a = await st('W106');
  ok(a.h === 4 && a.m.s === 'out' && a.L.length === 1, '⑥ انكتب والردّ ضاع ⇐ خصم واحد: ' + r);
  await win(pg, 'W107'); net.lose = rpc('deduct_branch_stock'); net.block = rq => rq.url().includes('/stock_moves') && net.dead; 
  net.dead = false; pg.on('request', rq => { if (rpc('deduct_branch_stock')(rq)) net.dead = true; }); r = await go(pg); a = await st('W107');
  ok(a.h === 4 && a.m.s === 'outing' && /تأكّد/.test(r) && !(await pg.$('[data-wc-stk="pull"]')), '⑥ ما منعرف ⇐ «ما تأكّد» وما في زرّ سحب: ' + r.slice(0, 60)); calm();
  r = await press(pg, 'settle'); a = await st('W107'); ok(a.h === 4 && a.m.s === 'out' && a.L.length === 1, '⑥ «تأكّد» ⇐ بلا خصم تاني: ' + r);
  await win(pg, 'W108'); let n = 0; net.block = rq => claimP(rq) && ++n > 1; r = await go(pg); calm(); a = await st('W108');
  ok(a.h === 4 && a.m.s === 'outing', '⑥ انخصم وانقطع قبل التثبيت: ' + r.slice(0, 60)); r = await press(pg, 'settle'); a = await st('W108'); ok(a.h === 4 && a.m.s === 'out', '⑥ وبعد «تأكّد» خصم واحد');
  await win(pg, 'W109'); once = true; net.lose = rq => once && claimP(rq) && !(once = false); r = await go(pg); calm(); a = await st('W109'); ok(a.h === 4 && a.m.s === 'out', '⑥ ردّ الحجز ضاع ⇐ عرف إنّه إلنا وخصم مرّة');
  await H.call('/rest/v1/warranty_claims?warranty_short_id=eq.W109', { void_reason: null }, 'PATCH'); await pg.evaluate(() => GMTWClaims.load()); await win(pg, 'W109'); r = await go(pg); a = await st('W109');
  ok(a.h === 4 && a.m && a.m.s === 'out', '⑥ العلامة انمسحت ⇐ سجلّ المخزون بيمنع الخصم التاني: ' + r);

  console.log('⑦ الرجوع');
  await openC(pg, 'W100'); await pg.evaluate(() => { const b = document.querySelector('[data-wc-stk="undo"]'); b.click(); b.click(); }); await pg.waitForSelector('[data-wc-stk="pull"]', { timeout: 20000 }); a = await st('W100');
  ok(a.h === 5 && !a.m && a.L.length === 2 && a.L[1].delta === 1 && a.L[1].ref_type === 'warranty', '⑦ كبستين رجوع ⇐ رجعت قطعة وحدة بنفس المصدر والعلامة انشالت: ' + a.h);
  await openC(pg, 'W101'); const p3 = await ctx.newPage(); await p3.goto(H.BASE + 'guarantee_admin.html', { waitUntil: 'domcontentloaded' }); await p3.waitForSelector('[data-wc-open="W101"]', { timeout: 20000 }); await p3.waitForTimeout(1500); await fast(p3); await p3.evaluate(() => { GMTAsk.confirm = async () => true; }); await openC(p3, 'W101');
  r = await Promise.all([press(pg, 'undo'), press(p3, 'undo')]); a = await st('W101'); ok(a.h === 5 && !a.m, '⑦ جهازين بيرجّعوا سوا ⇐ مرّة وحدة: ' + r.join(' | ')); await p3.close();
  await openC(pg, 'W102'); once = true; net.dead = false; net.lose = rq => rpc('add_branch_stock')(rq) && (net.dead = true); net.block = rq => rq.url().includes('/stock_moves') && net.dead; r = await press(pg, 'undo'); calm(); a = await st('W102');
  ok(a.h === 5 && a.m.s === 'undoing', '⑦ ردّ الرجوع ضاع ⇐ «ما تأكّد»'); await press(pg, 'settle'); a = await st('W102'); ok(a.h === 5 && !a.m, '⑦ «تأكّد» ⇐ ما رجعت مرّتين: ' + a.h);
  await openC(pg, 'W103'); net.bad = rq => rpc('add_branch_stock')(rq) || (rq.method() === 'PATCH' && rq.url().includes('/products')); r = await press(pg, 'undo'); calm(); a = await st('W103'); ok(a.h === 4 && a.m.s === 'out', '⑦ الرجوع فشل ⇐ ضلّت «مسحوبة»: ' + r.slice(0, 50));
  await win(pg, 'W100'); await go(pg); a = await st('W100'); ok(a.h === 4 && a.m.s === 'out', '⑦ سحب جديد بعد الرجوع بيخصم فعلاً');

  console.log('⑧ زرّ الرجوع بالهاتف · Esc');
  await openC(pg, 'W110'); await pg.click('[data-wc-stk="pull"]'); await pg.waitForSelector('#gmt-wcs'); await pg.waitForTimeout(400);
  await pg.goBack().catch(() => {}); await pg.waitForTimeout(400); ok(await pg.evaluate(() => !document.getElementById('gmt-wcs') && !!document.getElementById('gmt-wc')), '⑧ الرجوع بيسكّر نافذة السحب بس');
  await pg.click('[data-wc-stk="pull"]'); await pg.waitForSelector('#gmt-wcs'); await pg.keyboard.press('Escape'); ok(await pg.evaluate(() => !document.getElementById('gmt-wcs') && !!document.getElementById('gmt-wc')), '⑧ Esc كمان');
  ok((await st('W110')).h === 5, '⑧ التسكير ما خصم شي');
  const real = errs.filter(e => !/Failed to load resource|status of/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
