// (ADJ-B2 · ADJ-F03/D01/D02 · seq 1160 «الأدمن ما في داعي يعمل شي» · P17 «كبستين = عمليّتين»)
// مطابقة الجرد: الإغلاق/رجوع الهاتف/تبديل المسودة ⇐ حفظ تلقائي (بلا «إغلاق دون حفظ؟») · رقم صحيح بس · كبستين «اعتماد» ⇐ تسوية وحدة
// · «🔓 إعادة فتح» المرجوع بسبب · «⬇️ الفروق» CSV · سجلّ المسودة (مين/إيمتى/شو) · المعتمدة ما بتنعدّل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
const setAct = (pg, re, v) => pg.evaluate(([re, v]) => { const r = [...document.querySelectorAll('#gmt-rc [data-ix]')].find(x => new RegExp(re).test(x.innerText)); const i = r.querySelector('[data-act]'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }, [re, v]);
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'تسوية أ — LED', barcode: 'AB1', price: 40, haleb: 5 },
    { name: 'تسوية ب — ستاند', barcode: 'AB2', price: 10, haleb: 2 }]);
  const items = () => [
    { id: A.id, name: A.name, counted_as: 'LED', shop: 3, store: null, actual: 3, system: 5, include: true, photos: [], pages: [] },
    { id: B.id, name: B.name, counted_as: 'ستاند', shop: 2, store: null, actual: 2, system: 2, include: true, photos: [], pages: [] },
    { id: null, name: null, counted_as: 'شي مو معروف', shop: 1, store: null, actual: 1, system: null, include: false, photos: [], pages: [] }];
  await H.call('/rest/v1/stock_counts', [
    { id: 81, branch_key: 'haleb', branch_name: 'حلب', counted_by: 'اختبار', created_at: '2026-12-01T09:00:00Z', details: { status: 'draft', items: items() } },
    { id: 82, branch_key: 'haleb', branch_name: 'حلب', counted_by: 'الفرع', created_at: '2026-12-02T09:00:00Z', details: { status: 'returned', returned_note: 'أعد العدّ', items: items() } }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  await pg.waitForFunction(() => !!window.GMTReconcile && !!window.GMTStock, null, { timeout: 8000 });
  const openRc = async pick => { await pg.evaluate(p => GMTReconcile.open({ sb: sbFetch, products: () => allProducts, operator: 'أدمن الاختبار', pick: p }), pick); await pg.waitForSelector('#gmt-rc [data-ix]', { timeout: 8000 }); await sleep(400); };
  await pg.evaluate(() => { window.__nativeConfirm = 0; window.confirm = () => { window.__nativeConfirm++; return true; }; });

  /* ٠) (A1941) وديعة من عدد الفرع ⇐ إشعار بسطرها حتى ما تنحسب عجز */
  await H.call('/rest/v1/gmt_custody', [{ kind: 'consign', holder_name: 'بلال', branch_key: 'haleb', status: 'open', items: [{ pid: A.id, name: A.name, qty: 2, back: 0, sold: 0, held: true }], log: [], created_at: '2026-12-01T00:00:00Z' }]);
  /* ١) رقم صحيح بس */
  await openRc(81);
  const hd = await pg.$$eval('#gmt-rc [data-rc-held]', x => x.map(e => e.textContent));
  ok(hd.length === 1 && /2 مجمّد عند ناس \(بلال × 2\)/.test(hd[0]), 'مطابقة الجرد: إشعار الوديعة بسطر منتجها بس: ' + hd.join('|'));
  await H.call('/rest/v1/gmt_custody?holder_name=eq.' + encodeURIComponent('بلال'), { status: 'closed' }, 'PATCH');   // الحسبة نفسها بـt_adj_held
  await setAct(pg, 'LED', '12abc'); await sleep(150);
  let st = await pg.evaluate(() => ({ v: [...document.querySelectorAll('#gmt-rc [data-ix]')].find(x => /LED/.test(x.innerText)).querySelector('[data-act]').value, msg: document.querySelector('#gmt-rc [data-msg]').textContent }));
  ok(st.v === '3' && /مو عدد/.test(st.msg), '«12abc» ما بينقرا 12 بصمت ⇐ رسالة + القيمة رجعت 3: ' + JSON.stringify(st));
  await setAct(pg, 'LED', '-2'); await sleep(150);
  ok(await pg.evaluate(() => [...document.querySelectorAll('#gmt-rc [data-ix]')].find(x => /LED/.test(x.innerText)).querySelector('[data-act]').value === '3'), '«-2» مرفوض');
  await setAct(pg, 'LED', '٤'); await sleep(150);

  /* ٢) الإغلاق بتعديل غير محفوظ ⇐ بيحفظ لحاله (بلا سؤال) */
  await pg.click('#gmt-rc [data-x]'); await sleep(700);
  let D = await dump(); let sc = D.stock_counts.find(r => r.id === 81);
  ok(await pg.evaluate(() => !document.getElementById('gmt-rc')), 'الإغلاق سكّر النافذة');
  ok(sc.details.items[0].actual === 4 && (await pg.evaluate(() => window.__nativeConfirm)) === 0, 'التعديل (٤ بالأرقام العربية) انحفظ لحاله — بلا «إغلاق دون حفظ؟»: ' + sc.details.items[0].actual);
  ok((sc.details.log || []).some(x => /حفظ تلقائي/.test(x.act) && x.by === 'أدمن الاختبار' && x.at), 'السجلّ: مين · إيمتى · «حفظ تلقائي عند الإغلاق»');

  /* ٣) رجوع الهاتف كمان بيحفظ */
  await openRc(81); await setAct(pg, 'LED', '1'); await sleep(150);
  await pg.evaluate(() => document.getElementById('gmt-rc')._gmtClose()); await sleep(700);
  D = await dump(); sc = D.stock_counts.find(r => r.id === 81);
  ok(sc.details.items[0].actual === 1 && !(await pg.evaluate(() => document.getElementById('gmt-rc'))), 'زرّ رجوع الهاتف ⇐ حفظ تلقائي ثمّ إغلاق (كان بيضيّع التعديل)');

  /* ٤) تبديل المسودة ⇐ بيحفظ قبل */
  await openRc(81); await setAct(pg, 'ستاند', '5'); await sleep(150);
  await pg.selectOption('#gmt-rc [data-draft]', '82'); await sleep(900);
  D = await dump(); sc = D.stock_counts.find(r => r.id === 81);
  ok(sc.details.items[1].actual === 5, 'تبديل المسودة ما بيمسح التعديل بصمت — انحفظ (ستاند 5)');

  /* ٥) المرجوعة: مقفولة + «🔓 إعادة فتح» بسبب */
  st = await pg.evaluate(() => ({ rid: document.querySelector('#gmt-rc [data-draft]').value, dis: document.querySelector('#gmt-rc [data-act]').disabled, ro: !document.querySelector('#gmt-rc [data-reopen]').hidden }));
  ok(st.rid === '82' && st.dis && st.ro, 'المرجوعة للفرع: الخانات مقفولة · زرّ «🔓 إعادة فتح…» ظاهر: ' + JSON.stringify(st));
  await pg.evaluate(() => { window.__asked = null; GMTAsk.prompt = async (m, o) => { window.__asked = o; return (o.suggest || [])[0]; }; });
  await pg.click('#gmt-rc [data-reopen]'); await sleep(700);
  D = await dump(); sc = D.stock_counts.find(r => r.id === 82);
  const sg = await pg.evaluate(() => window.__asked && window.__asked.suggest);
  ok(sc.details.status === 'draft' && sc.details.reopened_note === 'بكمّل المراجعة أنا' && (sc.details.log || []).some(x => x.act === 'إعادة فتح'), 'إعادة الفتح بسبب (اقتراحات جاهزة) ⇐ مسودة + السبب بالسجلّ: ' + JSON.stringify(sg));
  ok(await pg.evaluate(() => !document.querySelector('#gmt-rc [data-act]').disabled && /مسودة/.test(document.querySelector('#gmt-rc [data-draft] option[value="82"]').textContent)), 'بعد الفتح الخانات انفتحت والقائمة بتقول «مسودة»');

  /* ٦) ⬇️ الفروق CSV */
  await pg.click('#gmt-rc [data-csv]'); await sleep(200);
  const csv = await pg.evaluate(() => document.getElementById('gmt-rc')._lastCsv || '');
  ok(/^﻿/.test(csv) && /LED/.test(csv) && /شي مو معروف/.test(csv) && !/ستاند,/.test(csv.split('\n').find(l => /تسوية ب/.test(l) && /,0,/.test(l)) || ''), '«⬇️ الفروق»: CSV فيه سطر الفرق وغير المربوط (والمطابق لأ)');

  ok(/,الصورة\r?\n/.test(csv) || /,الصورة$/m.test(csv.split('\n')[0]), '«⬇️ الفروق»: عمود «الصورة» (رابط صورة المنتج — INV-D04)');
  /* ٧) كبستين «اعتماد» بنفس اللحظة ⇐ تسوية وحدة */
  await pg.evaluate(() => { window.GMTAuth = Object.assign(window.GMTAuth || {}, { ask: async () => true }); window.__cm = []; GMTAsk.confirm = async m => { window.__cm.push(m); await new Promise(r => setTimeout(r, 150)); return true; }; });
  const n0 = ((await dump()).branch_stock_transfers || []).length;
  await pg.evaluate(() => { const b = document.querySelector('#gmt-rc [data-apply]'); b.click(); b.click(); }); await sleep(4500);
  D = await dump(); sc = D.stock_counts.find(r => r.id === 82);
  const cm = await pg.evaluate(() => window.__cm);
  ok(cm.length === 1, 'كبستين «اعتماد» ⇐ سؤال واحد بس: ' + cm.length);
  ok((D.branch_stock_transfers || []).length - n0 === 1 && sc.details.status === 'applied' && D.products.find(p => p.id === A.id).haleb === 3, 'وفاتورة تسوية وحدة (مو تنتين) · LED 5⇐3: ' + ((D.branch_stock_transfers || []).length - n0));
  ok(/🔻 نقص: 1 بند \(−2 قطعة\)/.test(cm[0]) && cm[0].length < 260, 'سؤال الاعتماد = ملخّص أرقام قصير: ' + JSON.stringify(cm[0]).slice(0, 150));
  ok((sc.details.log || []).some(x => x.act === 'اعتماد التسوية' && /TRF|REB|\d/.test(x.note || '')), 'السجلّ فيه «اعتماد التسوية» برقم الفاتورة');
  ok(await pg.evaluate(() => document.querySelector('#gmt-rc [data-act]').disabled), 'بعد الاعتماد الخانات مقفولة (ما بينعدّل المعتمد)');
  await pg.click('#gmt-rc [data-log] summary'); await sleep(100);
  ok(await pg.evaluate(() => { const L = [...document.querySelectorAll('#gmt-rc [data-log] div')].map(d => d.textContent); return L.length >= 2 && /اعتماد التسوية/.test(L[0]) && /إعادة فتح/.test(L[1]); }), '«🕓 السجلّ» ظاهر — الأحدث فوق');
  await pg.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 392), 'عالهاتف بلا تمرير أفقي');
  const real = errs.filter(x => !/Failed to load resource|status of (400|404|406)/.test(x));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
