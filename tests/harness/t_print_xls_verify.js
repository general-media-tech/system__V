// (PRT-F29 · PROMPT 5/6) طباعة من ملفّ إكسل · تأكّد بالمسح · تصدير السجلّ · فحص قراءة الباركود بمحرّر القوالب
const H = require('./h.js'), fs = require('fs'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body dir="rtl"></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'lib/xlsx.full.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-print-tpl.js', 'gmt-print-designer.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.waitForFunction(() => window.GMTPrint && GMTPrint.queue, null, { timeout: 8000 });
  await pg.evaluate(() => { localStorage.clear(); window.__asks = []; window.GMTAsk = { confirm: async t => { window.__asks.push(t); return true; } }; const m = GMTPrint.mediaForSize(40, 30); GMTPrint.setDefaultMedia(m.id); });
  /* ① القراءة النقيّة */
  const R = await pg.evaluate(() => GMTPrint.queue.parseRows([['قائمة المنتجات'], ['الاسم', 'الباركود', 'الكمية', 'السعر', 'رقم الكرتونة'], ['بطارية', '٦٢٩٠٠٠٠٠١', '٣', '$15', 'C1'], ['شاحن', 629000002, '', '', ''], ['بلا رقم', '', 2], [], ['علمي', '6.29E+12', 1], ['سالب', '629000003', -1], ['نصّ', '629000004', 1.5]]));
  ok(R.items.length === 2 && R.items[0].qty === 3 && R.items[0].barcode === '629000001' && R.items[0].grp === 'C1' && R.items[0].data.price === '$15' && R.items[1].qty === 1 && R.items[1].barcode === '629000002', '① عناوين عربي بالسطر الثاني + أرقام عربيّة + عدد فاضي = ١: ' + JSON.stringify(R.items));
  ok(R.bad.length === 4 && R.bad[0].row === 5 && /بلا باركود/.test(R.bad[0].why) && /علميّة/.test(R.bad[1].why), '① السطور الناقصة بتطلع برقمها وسببها: ' + R.bad.map(x => x.row + ':' + x.why).join(' | '));
  ok(await pg.evaluate(() => /باركود/.test(GMTPrint.queue.parseRows([['a', 'b'], [1, 2]]).error)), '① ملفّ بلا عمود باركود ⇒ رسالة واضحة');
  /* ② ملفّ xlsx حقيقي من الواجهة */
  const b64 = await pg.evaluate(() => { const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet([['name', 'barcode', 'qty', 'price'], ['Battery', '629000011', 2, '$15'], ['Charger', '629000012', 1, '$9'], ['Bad', '', 1, '']]), 'a'); return XLSX.write(w, { type: 'base64', bookType: 'xlsx' }); });
  await pg.evaluate(() => GMTPrint.openSettings('tasks')); await pg.waitForSelector('#gmt-prs [data-jx="xls"]'); const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 6000 }), pg.click('#gmt-prs [data-jx="xls"]')]); await fc.setFiles({ name: 'l.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(b64, 'base64') });
  await pg.waitForSelector('#gmt-pm [data-go]', { timeout: 9000 }); ok(await pg.evaluate(() => window.__asks.length === 1 && /3 ملصق/.test(window.__asks[0]) && /سطر 4/.test(window.__asks[0]) && !document.querySelector('#gmt-prs')), '② الملفّ انقرأ: ٣ ملصقات + سؤال عن السطر الناقص، وانفتحت نافذة الطباعة'); await pg.evaluate(() => document.querySelector('#gmt-pm')._gmtClose());
  /* ③ التأكّد بالمسح */
  await pg.evaluate(() => { const Q = GMTPrint.queue, j = Q.add({ kind: 'label', items: [{ name: 'بطارية', barcode: '629000011', qty: 2 }, { name: 'شاحن', barcode: '629000012', qty: 1 }], cfg: { w: 40, h: 30, tpl: '' } }); const L = JSON.parse(localStorage.getItem('gmt_print_q_v1')); L[0].st = 'sent'; L[0].sent = 3; localStorage.setItem('gmt_print_q_v1', JSON.stringify(L)); window.__j = j.id; GMTPrint.openSettings('tasks'); });
  await pg.click('#gmt-prs [data-ja="vf"]'); const sc = async c => { await pg.fill('#gmt-prs [data-vfi]', c); await pg.press('#gmt-prs [data-vfi]', 'Enter'); await pg.waitForTimeout(120); return pg.innerText('#gmt-prs [data-vf]'); };
  let t = await sc('999'); ok(/مو من هالمهمّة/.test(t) && /0 \/ 2/.test(t), '③ باركود غريب ⇒ «مو من هالمهمّة»'); t = await sc('629000011'); ok(/مطابق: بطارية/.test(t) && /1 \/ 2/.test(t) && /ضايل: شاحن/.test(t), '③ مطابق + شو ضايل'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/verify.png' });
  t = await sc('629000012'); ok(/أكّد إنّها طلعت/.test(t), '③ كمل الكلّ ⇒ زرّ التأكيد'); await pg.click('#gmt-prs [data-jx="vfok"]'); ok(await pg.evaluate(() => GMTPrint.queue.get(window.__j).st) === 'done', '③ المهمّة صارت «طلعت عالورق»');
  ok(await pg.evaluate(() => { const x = document.querySelector('#gmt-prs [data-bd]'); return document.documentElement.scrollWidth <= innerWidth && x.scrollWidth <= x.clientWidth + 1; }), '③ بلا تمرير أفقي على ٣٩٠');
  /* ④ التصدير */
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 6000 }), pg.click('#gmt-prs [data-jx="csv"]')]); const csv = fs.readFileSync(await dl.path(), 'utf8'); ok(csv.charCodeAt(0) === 0xfeff && /القالب/.test(csv) && csv.split('\r\n').length === 2, '④ ملفّ السجلّ نزل بالعربي وفيه سطر المهمّة');
  ok(await pg.evaluate(() => /"'=1\+1"/.test(GMTPrint.queue.toCsv([{ title: '=1+1', cfg: null }]))), '④ عنوان بيبلّش بـ= ما بيشتغل كمعادلة'); await pg.evaluate(() => document.querySelector('#gmt-prs')._gmtClose());
  /* ⑤ المحرّر: باركود سليم ⇒ بلا تحذير · باركود مغطّى بمستطيل ⇒ تحذير */
  await pg.setViewportSize({ width: 1280, height: 900 }); await pg.evaluate(() => { const E = GMTTpl.E; window.__a = GMTTpl.save(GMTTpl.newTpl({ name: 'سليم', w: 48, h: 30, els: [E.b({ x: 1, y: 2, w: 46, h: 18 })] })).id; window.__b = GMTTpl.save(GMTTpl.newTpl({ name: 'مغطّى', w: 48, h: 30, els: [E.b({ name: 'الكود', x: 1, y: 2, w: 46, h: 18 }), { id: 'r1', type: 'rect', x: 14, y: 1, w: 12, h: 22, fill: true, stroke: .3, rot: 0 }] })).id; GMTTpl.openDesigner(window.__a); });
  await pg.waitForSelector('#gmt-dsg [data-pg] canvas'); await pg.waitForTimeout(2500); ok(await pg.$$eval('#gmt-dsg [data-unread]', e => e.length) === 0, '⑤ باركود سليم ⇒ بلا إنذار كاذب');
  await pg.evaluate(() => GMTTpl.openDesigner(window.__b)); ok(await pg.waitForSelector('#gmt-dsg [data-unread]', { timeout: 6000 }).then(e => e.innerText()).then(x => /الكود/.test(x), () => false), '⑤ باركود مغطّى ⇒ تحذير باسمه قبل الطباعة');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
