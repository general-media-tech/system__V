// (PRT-D01 الباقي) ما في رسم باركود خام جديد برّا المكوّن · GMTPrintOpen: فاتح نافذة الطباعة الموحّد
//  «ما عم بيحملوا المنتجات فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913) — بينطر الصور · رسالة لمّا تنمنع النافذة · طباعة وحدة
const fs = require('fs'), path = require('path'), H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const REAL = H.ADMIN_INIT.replace(/window\.print=\(\)=>\{\};\s*window\.open=\(\)=>null;/, '') +
  `;window.print=function(){var t=window.opener||(window.parent!==window?window.parent:window);(t.__printed=t.__printed||[]).push({title:document.title,text:(document.body.innerText||'').slice(0,4000),pending:[].filter.call(document.images,function(i){return !i.complete}).length,imgs:document.images.length,bars:document.querySelectorAll('svg rect').length});};`;
const printed = async (pg, n = 1) => { for (let i = 0; i < 60; i++) { if (await pg.evaluate(k => (window.__printed || []).length >= k, n)) break; await pg.waitForTimeout(200); } await pg.waitForTimeout(500); return pg.evaluate(() => window.__printed || []); };
const reset = pg => pg.evaluate(() => { window.__printed = []; });
const js = errs => errs.filter(e => !/Failed to load resource|favicon|vibrate/.test(e));

(async () => {
  /* ① ثابت */
  const RAW = { 'gmt-labels.js': 2, 'gmt-transfer-print.js': 1, 'inventory.html': 1, 'js/app.js': 2 };   /* نوافذ مكتوبة لحالها (وdraw نفسها) — هوامشها محروسة بـt_barcode_matrix · js/app.js = عقود البيع والكفالة: ناطرة قرار المالك */
  const ENGINES = ['gmt-phomemo.js', 'gmt-print-tpl.js'];   /* محرّكات canvas بتحسب وحداتها لحالها */
  const files = fs.readdirSync(path.join(__dirname, '../..')).filter(f => /\.(js|html)$/.test(f)).concat('js/app.js');
  const stray = files.filter(f => !ENGINES.includes(f) && (R(f).match(/(?<![A-Za-z_$])JsBarcode\s*\(/g) || []).length > (RAW[f] || 0));
  ok(!stray.length, '① ما في JsBarcode( خام برّا المكوّن والنوافذ المكتوبة: ' + (stray.join(' · ') || 'نظيف'));
  const SITES = ['gmt-suppliers.js', 'gmt-balance.js', 'gmt-custledger.js', 'gmt-buyplans.js', 'gmt-debts.js', 'gmt-deposits.js', 'gmt-carrierstmt.js', 'المنتجات.html', 'ما_يجب_شراؤه.html', 'inventory.html'];
  ok(SITES.every(f => /GMTPrintOpen\(/.test(R(f))) && !SITES.some(f => /<script>(setTimeout\(function\(\)\{)?print\(\)/.test(R(f))), '① المواقع المنقولة بلا سكربت طباعة بمهلة ثابتة');
  const users = files.filter(f => /\.html$/.test(f) && /src="gmt-(suppliers|balance|custledger|buyplans|reconcile|debts|deposits|carrierstmt)\.js/.test(R(f)));
  ok(users.length >= 6 && users.every(f => /src="gmt-print-open\.js\?v=/.test(R(f))), '① كلّ صفحة بتحمّل وحدة منقولة بتحمّل gmt-print-open.js: ' + users.length);

  await H.seed();
  /* ② gmt-reconcile بيحمّل gmt-balance.js وقت الحاجة ⇒ الصفحة لازم يكون فيها GMTPrintOpen، وإلّا زرّ طباعة الموازنة بيرمي خطأ */
  const dyn = files.filter(f => /\.js$/.test(f) && f !== 'sw.js' && /['"\/](gmt-(suppliers|balance|custledger|buyplans)\.js)/.test(R(f)));
  ok(dyn.join() === 'gmt-reconcile.js', '② محمّلات ديناميكية للوحدات المنقولة: ' + dyn.join(' · ') + ' (محمّل جديد ⇒ زيد gmt-print-open.js لصفحاته)');
  await H.call('/rest/v1/gmt_stock_snapshots', [{ id: 9101, kind: 'opening', label: 'لقطة تجربة', taken_at: '2026-10-01T00:00:00Z' }]);
  let s = await H.open('admin_pos.html', { init: REAL, w: 1366, h: 900, mobile: false, wait: 6000 });
  const d = await s.pg.evaluate(async () => { window.__printed = []; const before = !!window.GMTBalance;
    await new Promise((y, n) => { const sc = document.createElement('script'); sc.src = 'gmt-balance.js'; sc.onload = y; sc.onerror = n; document.head.appendChild(sc); });
    GMTBalance.open({ operator: 'فاحص' }); await new Promise(r => setTimeout(r, 2500)); const b = [...document.querySelectorAll('[data-print]')].pop(); if (b) b.click(); return { before, btn: !!b }; });
  const dp = await printed(s.pg);
  ok(!d.before && d.btn && dp.length === 1 && /الموازنة — /.test(dp[0].title), '② الموازنة المحمّلة ديناميكياً بأدمن نقاط البيع بتطبع: ' + JSON.stringify(dp).slice(0, 130));
  ok(!js(s.errs).some(e => /GMTPrintOpen|is not a function/.test(e)), '② بلا خطأ GMTPrintOpen: ' + js(s.errs).slice(0, 2).join(' | ')); await s.browser.close();

  /* ③ GMTPrintOpen: نافذة حقيقية بتنطر صورة بطيئة · إطار · نافذة ممنوعة ⇒ رسالة */
  s = await H.open('ما_يجب_شراؤه.html', { init: REAL, w: 1200, h: 900, mobile: false, wait: 3500 });
  /* النافذة المنبثقة: Playwright ما بيحمّل صورها إذا الطلبات معترَضة (route) ⇒ متصفّح نظيف + خادم محلّي بطيء */
  const srv = require('http').createServer((q, r) => setTimeout(() => { r.writeHead(200, { 'Content-Type': 'image/png' }); r.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); }, 1800));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  let k = 0; const doc = t => `<!doctype html><html dir="rtl"><head><title>${t}</title></head><body>ورقة ${t}<img src="http://127.0.0.1:${srv.address().port}/s${++k}.png"></body></html>`;
  const B = await require('/opt/node22/lib/node_modules/playwright').chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  const bc = await B.newContext(); await bc.addInitScript(REAL); const bp = await bc.newPage(), U = 'http://127.0.0.1:' + (process.env.BASE_PORT || 8765) + '/';
  await bp.goto(U + encodeURIComponent('ما_يجب_شراؤه.html'), { waitUntil: 'domcontentloaded' }); await bp.waitForTimeout(2500);
  for (const [t, o] of [['win', {}], ['frame', { frame: true }]]) {
    await reset(bp); const t0 = Date.now();
    const r = await bp.evaluate(([h, o]) => !!GMTPrintOpen(h, o), [doc(t), o]);
    const p = await printed(bp), el = Date.now() - t0;
    ok(r && p.length === 1 && p[0].title === t && p[0].imgs === 1 && p[0].pending === 0 && el > 1700 && el < 9000, `③ ${t}: طباعة وحدة بعد ما وصلت الصورة البطيئة (${el}ms): ` + JSON.stringify(p).slice(0, 120));
  }
  const pre = await bp.evaluate(async h => { window.__printed = []; const w = window.open('', '_blank'); w.document.write('جارٍ التجهيز…'); await new Promise(r => setTimeout(r, 200)); return GMTPrintOpen(h, { win: w }) === w; }, doc('pre'));
  const pp = await printed(bp); await B.close(); srv.close(); ok(pre && pp.length === 1 && !/جارٍ التجهيز/.test(pp[0].text), '③ نافذة مفتوحة مسبقاً: بتنملى بدل نصّ التجهيز');
  const bl = await s.pg.evaluate(() => { const o = window.open; window.open = () => null; let m = '', a = ''; const ask = GMTAsk.alert; GMTAsk.alert = x => { a = x; return Promise.resolve(); };
    const r1 = GMTPrintOpen('<p>x</p>', { say: x => { m = x; } }), r2 = GMTPrintOpen('<p>x</p>'); window.open = () => { throw new Error('no'); }; const r3 = GMTPrintOpen('<p>x</p>', { say: () => {} }); window.open = o; GMTAsk.alert = ask; return { r1, r2, r3, m, a }; });
  ok(bl.r1 === null && bl.r2 === null && bl.r3 === null && /النوافذ المنبثقة/.test(bl.m) && bl.a === bl.m, '③ نافذة ممنوعة ⇒ null + رسالة واضحة: ' + bl.m);
  ok(!js(s.errs).length, '③ لا أخطاء JS: ' + js(s.errs).slice(0, 2).join(' | ')); await s.browser.close();

  /* ④ المواقع المنقولة حيّة: محتواها نفسه وطباعة وحدة */
  s = await H.open('inventory.html', { init: REAL, w: 1366, h: 900, mobile: false, wait: 6000 });
  await reset(s.pg); await s.pg.evaluate(async () => { await openBarcodeFor(allProducts[0].id); printBarcodeBox(); });
  let p = await printed(s.pg); ok(p.length === 1 && /^لصقات \d/.test(p[0].title) && p[0].imgs === 1 && p[0].pending === 0 /* (PRT-F98) صورة وحدة بمقاس اللصقة — حبرها وعدد صفحاتها بـt_labels_roll */, '④ الجرد: باركود منتج مرسوم شريطه: ' + JSON.stringify(p).slice(0, 120));
  await reset(s.pg); await s.pg.evaluate(() => { document.getElementById('price-cards-content').innerHTML = '<b>بطاقة تجربة</b>'; printPriceCards(); });
  p = await printed(s.pg); ok(p.length === 1 && /بطاقة تجربة/.test(p[0].text), '④ الجرد: بطاقات السعر');
  const qr = await s.pg.evaluate(() => { const b = document.getElementById('price-cards-content'); b.innerHTML = '<canvas class="pc-qr" width="80" height="80"></canvas>'; const x = b.firstChild.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 40, 80); const want = b.firstChild.toDataURL('image/png'), k = GMTPrintOpen; let h = ''; window.GMTPrintOpen = z => { h = z; }; printPriceCards(); window.GMTPrintOpen = k; const im = new DOMParser().parseFromString(h, 'text/html').querySelector('img.pc-qr'); return !!im && im.src === want && im.width === 80 && !/<canvas/.test(h) && b.querySelectorAll('canvas').length === 1; });
  ok(qr, '④ بطاقات السعر: QR بينطبع برسمته (كان canvas فاضي) والمعاينة ما تغيّرت');
  const pb = await s.pg.evaluate(() => { const o = window.open, k = GMTPrintOpen; let m = '', e = ''; window.open = () => null; window.GMTPrintOpen = (h, q) => k(h, Object.assign({}, q, { say: x => { m = x; } })); try { printPriceCards(); } catch (x) { e = String(x); } window.open = o; window.GMTPrintOpen = k; return { m, e }; });
  ok(!pb.e && /المنبثقة/.test(pb.m), '④ بطاقات السعر والنافذة ممنوعة ⇒ رسالة بدل خطأ JS ' + pb.e);
  ok(!js(s.errs).length, '④ لا أخطاء JS بالجرد: ' + js(s.errs).slice(0, 2).join(' | ')); await s.browser.close();

  s = await H.open('المنتجات.html', { init: REAL, w: 1200, h: 900, mobile: false, wait: 4000 });
  await reset(s.pg); const cat = await s.pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /كتالوج/.test(x.textContent)); if (b) b.click(); return !!b; });
  p = await printed(s.pg); ok(cat && p.length === 1 && /كتالوج/.test(p[0].title) && /كاميرا تجربة/.test(p[0].text) && p[0].pending === 0, '④ كتالوج المنتجات: ' + JSON.stringify(p).slice(0, 140));
  ok(!js(s.errs).length, '④ لا أخطاء JS بالمنتجات: ' + js(s.errs).slice(0, 2).join(' | ')); await s.browser.close();

  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'IMP-D01', inv_type: 'china', status: 'arrived', supplier: 'مورّد تجربة', inv_date: '2026-10-01', total_amount: 100, cash_payment: 40, items_snapshot: [] }]);
  s = await H.open('purchase.html', { init: REAL, w: 1366, h: 900, mobile: false, wait: 7000 });
  await reset(s.pg); await s.pg.evaluate(async () => { openSuppliers(); await new Promise(r => setTimeout(r, 1500)); const k = [...document.querySelectorAll('#gmt-suppliers [data-sp-key]')].find(x => /مورّد تجربة/.test(x.innerText)); if (k) k.click(); await new Promise(r => setTimeout(r, 500)); const b = document.querySelector('[data-sp-print]'); if (b) b.click(); });
  p = await printed(s.pg); ok(p.length === 1 && /كشف حساب مورّد تجربة/.test(p[0].title) && /60\.00/.test(p[0].text), '④ كشف المورّد (الباقي 60): ' + JSON.stringify(p).slice(0, 140));
  ok(!js(s.errs).length, '④ لا أخطاء JS بالمشتريات: ' + js(s.errs).slice(0, 2).join(' | ')); await s.browser.close();
  s = await H.open('pos.html', { init: REAL, w: 1366, h: 900, mobile: false, wait: 5000 });
  await reset(s.pg); await s.pg.evaluate(async () => { GMTCustLedger.open({ id: 1, name: 'زبون تجربة', phone: '0999111222', branch_key: 'haleb' }, { branchKey: 'haleb' }); await new Promise(r => setTimeout(r, 2500)); const b = document.querySelector('[data-gacc-print]'); if (b) b.click(); });
  p = await printed(s.pg); ok(p.length === 1 && /كشف حساب زبون تجربة/.test(p[0].title) && /الرصيد المستحقّ/.test(p[0].text), '④ كشف الزبون من نقطة البيع: ' + JSON.stringify(p).slice(0, 140));
  ok(!js(s.errs).length, '④ لا أخطاء JS بنقطة البيع: ' + js(s.errs).slice(0, 2).join(' | ')); await s.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ CRASH ' + (e && e.stack || e)); process.exit(1); });
