// (BAL-X01…X10 · seq 2554) الموازنة: «تقارير السنة» (جاهزية · قيود · مقارنة · الأعلى) · فلتر القسم والعجز · طباعة الإقفال وحزمة الأرشيف · أسماء ملفّات Excel · حالات الخطأ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sha = t => require('crypto').createHash('sha256').update(t).digest('hex');
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id));
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 820, wait: 5000 }), pg = o.pg, W = t => pg.waitForTimeout(t);
  const clo = x => H.call('/rest/v1/gmt_stock_closings', Object.assign({ closed_at: '2099-04-01T00:00:00+00:00', label: 'ختامي', from_snapshot: 901, to_snapshot: 902, closed_by: 'فاحص النظام', note: null, summary: {}, rows: [], losses: [], pending: [], hash: '0123456789abcdef' }, x));
  const tab = async t => { await pg.click('#gmt-bal [data-tab="' + t + '"]'); await W(700); }, rep = async t => { await pg.click('#gmt-bal [data-rep="' + t + '"]'); await W(700); };
  const re = async () => { await pg.evaluate(() => { GMTBalance.close(); GMTBalance.open({ operator: 'فاحص النظام' }); }); await W(1300); };
  const msg = () => pg.locator('#gmt-bal [data-msg]').innerText(), body = () => pg.locator('#gmt-bal [data-body]').innerText();
  const ready = () => pg.evaluate(() => ({ h: document.querySelector('#gmt-bal [data-ready] b').textContent, r: [...document.querySelectorAll('#gmt-bal [data-ready-list] tr')].slice(1).map(r => ({ m: '✗', pl: '✓', sub: '—' })[r.cells[0].className]).join('') }));
  const csv = async () => { await pg.click('#gmt-bal [data-csv]'); await W(300); return pg.evaluate(() => { const r = document.getElementById('gmt-bal'); return { n: (r._lastDl || {}).name || '', t: r._lastCsv || '' }; }); };
  const fits = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.getElementById('gmt-bal').scrollWidth <= innerWidth + 1);
  await pg.evaluate(() => { window.__dl = []; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl.push(this.download); else c.call(this); }; });

  // ① بلا لقطة
  await pg.evaluate(() => openBalance()); await W(900); await tab('rep');
  let r = await ready(); ok(r.h === 'ناقص 4 خطوات' && r.r === '✗✓——✗✗✗', 'بلا لقطة: الجاهزية بتفتح وبتقول شو ناقص: ' + r.h + ' ' + r.r);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/bal1.png' });
  await rep('ent'); ok(/ما في إقفال لسّا/.test(await body()), 'القيود بلا إقفال: شرح'); await rep('cmp'); ok(/إقفالين على الأقلّ/.test(await body()), 'المقارنة بدها إقفالين'); await rep('top'); ok(/خذ لقطة/.test(await body()), 'الأعلى بلا لقطة: شرح');
  await tab('sheet'); await pg.click('#gmt-bal [data-csv]'); ok(/ما في لقطة/.test(await msg()), 'Excel بلا لقطة: رسالة');

  // ② لقطة + حركات
  await H.call('/rest/v1/products?id=eq.' + P[5], { cost_price: 500, name: 'كاميرا "برو", 4K' }, 'PATCH');
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'افتتاحي بعد تسويات الفروع'; }); await pg.click('#gmt-bal [data-snap]'); await W(1300);
  const at = '2099-01-01T00:00:00+00:00';
  await H.call('/rest/v1/stock_moves', [0, 1, 2].map(i => ({ branch_key: i === 2 ? 'daraa' : 'haleb', item_id: P[i], delta: -(i === 2 ? 1 : i + 1), reason: 'adjust_down', ref_type: 'rebuild', created_at: at })));
  const d0 = await H.call('/__dump', undefined, 'GET');
  for (const i of [0, 1, 2]) { const k = i === 2 ? 'daraa' : 'haleb', p = d0.products.find(x => String(x.id) === P[i]); await H.call('/rest/v1/products?id=eq.' + P[i], { [k]: p[k] - (i === 2 ? 1 : i + 1) }, 'PATCH'); }
  await re();
  const ban = () => pg.evaluate(() => (document.querySelector('#gmt-bal [data-lossban]') || {}).textContent || '');
  ok(/^3 عجز بلا سبب/.test(await ban()), 'الورقة بتنبّه: ' + await ban());
  await pg.selectOption('#gmt-bal [data-b]', 'daraa'); await W(200); ok(/^1 عجز/.test(await ban()), 'والتنبيه بيمشي مع فلتر الفرع'); await pg.selectOption('#gmt-bal [data-b]', '');
  // القسم
  const cats = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-cat] option')].map(x => x.value)); await pg.click('#gmt-bal [data-k="all"]');
  const nrow = () => pg.evaluate(() => document.querySelectorAll('#gmt-bal [data-bal-rows] tr').length - 1); const n0 = await nrow();
  const full = await csv(); ok(full.t.includes('"كاميرا ""برو"", 4K"') && full.t[0] === '\ufeff', 'Excel: اسم فيه فاصلة وتنصيص سليم');
  await pg.selectOption('#gmt-bal [data-cat]', cats[1]); await W(200); const n1 = await nrow(), c1 = await csv();
  ok(cats.length >= 3 && n1 < n0 && n1 > 0 && c1.t.split('\n').length === n1 + 1, 'فلتر القسم بيصفّي الورقة وExcel: ' + n0 + ' ⇐ ' + n1);
  await tab('cats'); ok(await pg.evaluate(() => document.querySelector('#gmt-bal [data-cat]').style.display === 'none'), 'وبيختفي برّا الورقة'); await tab('sheet'); await pg.selectOption('#gmt-bal [data-cat]', '');
  // العجز
  await pg.click('#gmt-bal [data-lossgo]'); await W(900);
  const L = () => pg.evaluate(() => ({ on: (document.querySelector('#gmt-bal [data-lf].on') || {}).textContent, ch: [...document.querySelectorAll('#gmt-bal [data-lf]')].map(x => x.textContent).join('|'), n: document.querySelectorAll('#gmt-bal [data-ck]').length, s: document.querySelector('#gmt-bal [data-loss-sum]').innerText }));
  let l = await L(); ok(l.on === 'بلا سبب (3)' && l.n === 3, '«صنّفها» بتفتح العجز على اللي بلا سبب');
  await pg.locator('#gmt-bal [data-ck]').first().check(); await pg.selectOption('#gmt-bal [data-lr]', 'damaged'); await pg.click('#gmt-bal [data-cls]'); await W(1000);
  l = await L(); ok(/بلا سبب \(2\)/.test(l.ch) && /مصنَّف \(1\)/.test(l.ch) && /تالف \(1\)/.test(l.ch) && /تالف/.test(l.s) && l.n === 2, 'بعد التصنيف: ' + l.ch);
  await pg.click('#gmt-bal [data-lf="done"]'); await W(200); ok((await L()).n === 1, '«مصنَّف» ⇒ حركة وحدة والملخّص كامل');
  // الأعلى
  await tab('rep'); await rep('top');
  const tp = await pg.evaluate(() => ['short', 'val'].map(k => [...document.querySelectorAll('#gmt-bal [data-top="' + k + '"] tr')].slice(1).map(r => [...r.cells].map(c => c.textContent))));
  ok(tp[0].length === 3 && /120/.test(tp[0][0][6]) && /برو/.test(tp[1][0][1]) && /3,000/.test(tp[1][0][6]) && tp[1].length <= 20, 'الأعلى مرتّب بالقيمة: ' + tp[0].map(x => x[6]).join(' ') + ' | ' + tp[1][0][6]); ok(await fits(), 'موبايل: بلا سحب بالعرض');
  const tc = await csv(); ok(/^الأعلى/.test(tc.n) && /^\ufeffالقائمة/.test(tc.t), 'Excel الأعلى');
  // النقل المعلّق + الجاهزية
  await H.call('/rest/v1/branch_stock_transfers', { id: 'trf-r1', transfer_number: 'TRF-00100', from_branch: 'haleb', to_branch: 'daraa', status: 'pending', created_by: 'سامر', created_at: '2099-02-10T00:00:00+00:00' });
  await H.call('/rest/v1/stock_transfer_items', { transfer_id: 'trf-r1', product_id: P[6], qty: 3, unit_cost: 60 });
  await re(); await tab('rep'); r = await ready(); ok(r.r === '✓✗✗✓✗✗✗', 'الجاهزية بعد اللقطة: ' + r.r);
  await pg.click('#gmt-bal [data-goto*="pend"]'); await W(700); ok(await pg.evaluate(() => document.querySelector('#gmt-bal [data-tab="pend"]').classList.contains('on')), 'زرّ «افتحهم» بيودّي للنقل المعلّق');
  await pg.evaluate(() => { window.__dl = []; }); await pg.click('#gmt-bal [data-csv]'); await tab('arch'); await pg.click('#gmt-bal [data-csv]'); const dn = await pg.evaluate(() => window.__dl);
  ok(dn.length === 1 && /^الموازنة-نقل-معلّق-/.test(dn[0]) && !/undefined/.test(dn[0]) && /ببطاقته/.test(await msg()), 'اسم ملفّ النقل صحيح، والإقفالات ما بتنزّل ورقة غلط: ' + dn.join());

  // ③ إقفالات مزروعة
  const row = (b, e, c, x) => Object.assign({ branch_key: b, product_id: 'x', product_name: 'منتج <b>', category: 'كاميرات', opening: 12, expected: e, cost_price: c, settle_down: 0, settle_up: 0 }, x);
  await clo({ id: 1, label: 'ختامي ١', summary: { opening_value: 900, closing_value: 1000, short_qty: 3, short_value: 120, over_qty: 1, over_value: 30, unclassified: 2, pending_transfers: 1, from: { label: 'افتتاحي' }, to: {} }, rows: [row('haleb', 10, 60, { settle_down: -2 }), row('daraa', 5, 80, { settle_up: 1 })], losses: [{ loss_reason: 'damaged', delta: -2, cost_price: 60 }, { loss_reason: null, delta: -1, cost_price: 60 }], pending: [{ transfer_number: 'TRF-00100', from_branch: 'haleb', to_branch: 'daraa', qty: 3, value: 180 }] });
  await clo({ id: 2, label: 'ختامي ٢', closed_at: '2099-05-01T00:00:00+00:00', to_snapshot: 777, summary: { closing_value: 1300, short_value: 500, over_value: 0 }, rows: [row('haleb', 15, 60), row('daraa', 5, 80)] });
  const E = (c, b, t, q, v, e) => ({ closing_id: c, branch_key: b, entry_type: t, qty: q, value_usd: v, effect_usd: e, posted_by: 'فاحص النظام' });
  await H.call('/rest/v1/gmt_stocktake_entries', [E(1, 'haleb', 'shortage', 2, 80, -80), E(1, 'daraa', 'shortage', 1, 40, -40), E(1, 'daraa', 'overage', 1, 30, 30), E(1, 'haleb', 'opening', 72, 4320, 0), E(2, 'haleb', 'shortage', 1, 80, -80)]);
  await re(); await tab('rep'); await rep('ent');
  let e = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-ent]')].map(c => ({ n: c.querySelectorAll('[data-ent-rows] tr').length - 1, t: c.innerText, net: c.querySelector('[data-ent-net]').textContent })));
  ok(e.length === 2 && /ختامي ٢/.test(e[0].t) && /ما بيطابق/.test(e[0].t), 'القيود: الأحدث فوق، واللي ما بيطابق بيبيّن'); ok(e[1].n === 4 && e[1].net === '−90$' && /[^ا] ?مطابق لملخّص/.test(e[1].t), 'ختامي ١: ٤ قيود، الأثر −90 مطابق');
  await pg.selectOption('#gmt-bal [data-b]', 'daraa'); await W(300); ok(await pg.evaluate(() => document.querySelectorAll('#gmt-bal [data-ent="1"] [data-ent-rows] tr').length) === 3 && /[^ا] ?مطابق لملخّص/.test(await body()), 'فلتر الفرع: قيدين والمطابقة بتضلّ للكلّ'); await pg.selectOption('#gmt-bal [data-b]', '');
  await W(200); const ec = await csv(); ok(ec.t.split('\n').length === 6 && ec.n === 'قيود-الجرد.csv', 'Excel القيود: ٥ + عنوان');
  await rep('cmp');
  const cmp = () => pg.evaluate(() => ['sum', 'br'].map(k => Object.fromEntries([...document.querySelectorAll('#gmt-bal [data-cmp-' + k + '] tr')].slice(1).map(r => [r.cells[0].textContent, r.cells[3].textContent])))); let c = await cmp();
  ok(c[0]['قيمة النهاية'] === '+300$' && c[0]['عجز بلا سبب'] === '−2' && c[0]['قيمة العجز'] === '+380$' && c[1]['حلب — قيمة النهاية'] === '+300$' && c[1]['درعا — قيمة النهاية'] === '0', 'المقارنة: ' + JSON.stringify(c[0]).slice(0, 90));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/bal2.png' });
  await pg.selectOption('#gmt-bal [data-cmp="a"]', '1'); await W(200); ok(/مختلفين/.test(await body()), 'نفس الإقفال مرّتين ⇒ رسالة'); await pg.selectOption('#gmt-bal [data-cmp="b"]', '2'); await W(300);
  ok(JSON.stringify(await cmp()) === JSON.stringify(c), 'عكس الاختيار ⇒ نفس الأرقام'); ok(/^\ufeffالجدول/.test((await csv()).t) && await fits(), 'Excel المقارنة وعرض الموبايل');
  await rep('ready'); r = await ready(); ok(r.r === '✓✗✗✓✓✓✗', 'الجاهزية بعد الإقفال (القيمة الافتتاحيّة ناقصة بآخر واحد): ' + r.r);

  // ④ طباعة + حزمة
  await H.call('/rest/v1/gmt_stock_snapshots', { id: 777, kind: 'closing', label: 'ختامي ٢', taken_at: '2099-05-01T00:00:00+00:00', totals: { haleb: { items: 2300 } } });
  await H.call('/rest/v1/gmt_stock_snapshot_lines', Array.from({ length: 2300 }, (_, i) => ({ snapshot_id: 777, branch_key: 'haleb', product_id: 'p' + String(i).padStart(5, '0'), qty: 1, cost_price: 1 })));
  await tab('arch');
  await pg.evaluate(() => { window.__pw = ''; window.__win = window.open; window.open = () => ({ closed: false, close() {}, focus() {}, print() {}, document: { open() {}, close() {}, write: h => { window.__pw += h; }, images: [], fonts: null, querySelectorAll: () => [], readyState: 'complete' }, addEventListener() {}, setTimeout }); });
  await pg.click('#gmt-bal [data-arp="1"]'); await W(700); const doc = await pg.evaluate(() => window.__pw);
  ok(['ختامي ١', '0123456789abcdef', 'حلب', 'درعا', 'تالف', 'بلا سبب', 'TRF-00100'].every(x => doc.includes(x)) && !/<button|undefined|NaN/.test(doc), 'ورقة الإقفال: الملخّص والفروع والأسباب والنقل والبصمة كاملة');
  await pg.evaluate(() => { window.open = () => null; }); await pg.click('#gmt-bal [data-arp="1"]'); await W(300); ok(/اسمح بالنوافذ/.test(await msg()), 'المتصفّح مانع النوافذ ⇒ رسالة واضحة');
  await pg.click('#gmt-bal [data-arb="2"]'); await W(1500);
  const b = await pg.evaluate(() => document.getElementById('gmt-bal')._lastDl), j = JSON.parse(b.text), mm = await msg();
  ok(j.format === 'gmt-bal-archive/1' && j.closing.id === 2 && j.stocktake_entries.length === 1 && j.snapshot_lines_to.length === 2300 && j.snapshots.to.kind === 'closing' && !j.warnings.length, 'الحزمة: كلّ الأسطر (٢٣٠٠) والقيود واللقطة'); ok(mm.includes(sha(b.text).slice(0, 16)), 'بصمة الملفّ صحيحة');
  await pg.click('#gmt-bal [data-arb="1"]'); await W(900); ok(/المفروض|ما انقرت/.test(await msg()) && /أرشيف-ختامي ١/.test(await pg.evaluate(() => document.getElementById('gmt-bal')._lastDl.name)), 'لقطة ناقصة ⇒ تحذير والملفّ بينزل');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/bal3.png' });

  // ⑤ كلّ التبويبات بعرض الموبايل + خطأ تحميل + إغلاق
  let wide = []; for (const t of ['sheet', 'cats', 'loss', 'unsrc', 'pend', 'arch', 'rep']) { await tab(t); if (!await fits()) wide.push(t); } ok(!wide.length, 'كلّ التبويبات بعرض 390 ' + wide.join());
  await pg.route(/gmt_stocktake_entries/, x => x.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' })); await re(); await tab('rep'); await rep('ent'); ok(/ما انقرت القيود: boom/.test(await body()), 'خطأ بقراءة القيود ⇒ رسالة مو صفر'); await rep('ready'); ok(/ما انقرت/.test(await body()) && !/^جاهز/.test((await ready()).h), 'والجاهزية ما بتقول «جاهز»'); await pg.unroute(/gmt_stocktake_entries/);
  await pg.route(/rpc\/gmt_stock_balance/, x => x.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' })); await re(); ok(/boom/.test(await body() + await msg()), 'خطأ بالورقة ⇒ رسالة'); await pg.unroute(/rpc\/gmt_stock_balance/);
  await pg.click('#gmt-bal [data-x]'); ok(await pg.evaluate(() => !document.getElementById('gmt-bal')), 'رجوع بيسكّر');
  const je = o.errs.filter(x => !/Failed to load resource|status of|Estimating/.test(x)); ok(!je.length, 'لا أخطاء JS ' + je.slice(0, 2).join(' | '));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
