// (PRT-F29) الطباعة بقالب محفوظ: اختيار القالب من نافذة الطباعة · النسخة بالسجلّ · إعادة الطباعة بنفس النسخة · الحقل الناقص بيوقف قبل الورق
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body dir="rtl"></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-print-tpl.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.waitForFunction(() => window.GMTPrint && GMTPrint.queue, null, { timeout: 8000 });
  await pg.evaluate(() => {
    const _st = window.setTimeout; window.setTimeout = (f, t, ...a) => _st(f, t > 5 && t <= 500 ? 1 : t, ...a);
    localStorage.clear(); localStorage.setItem('gmt_phomemo_v1', JSON.stringify({ w: 40, h: 30, dens: 10, name: true, code: true }));
    window.__asks = []; window.__answer = true; window.GMTAsk = { confirm: async t => { window.__asks.push(t); return window.__answer; } };
    window.__hdr = []; const dev = { name: 'M110', id: 'x', gatt: { connected: true, connect: async () => dev.gatt, disconnect() {} } }; try { Object.defineProperty(navigator, 'bluetooth', { value: {}, configurable: true }); } catch (_) {}
    GMTPhomemo._S.dev = dev; GMTPhomemo._S.ch = { properties: { writeWithoutResponse: true }, startNotifications: async () => {}, addEventListener() {}, writeValueWithoutResponse: async u => { if (u[0] === 0x1d && u[1] === 0x76) window.__hdr.push([u[4] + u[5] * 256, u[6] + u[7] * 256]); } };
    const E = GMTTpl.E, t = GMTTpl.newTpl({ name: 'قالب السعر', kind: 'product', w: 40, h: 20, els: [E.t({ text: '{{name}} {{price}}', x: 1, y: 1, w: 38, h: 5, size: 3 }), E.b({ x: 1, y: 7, w: 38, h: 12 })] }); window.__t = GMTTpl.save(t, 'فاحص');
    const m = GMTPrint.mediaForSize(40, 30); GMTPrint.setDefaultMedia(m.id);
    GMTPhomemo.open([{ name: 'بطارية', barcode: '629000001', qty: 1, data: { price: '$15.00' } }]);
  });
  await pg.waitForFunction(() => document.querySelectorAll('#gmt-pm [data-tpl] option').length > 3, null, { timeout: 8000 });
  const names = await pg.$$eval('#gmt-pm [data-tpl] option', o => o.map(x => x.textContent)); ok(names.includes('قالب السعر') && !names.some(n => /كفالة|100×150|الأوردر/.test(n)), '① القائمة فيها قوالب المنتجات بس (لا كفالة ولا أوردر ولا أعرض من الطابعة): ' + names.length);
  const base = await pg.$eval('#gmt-pm [data-prev]', c => c.width + 'x' + c.height);
  await pg.selectOption('#gmt-pm [data-tpl]', { label: 'قالب السعر' }); await pg.waitForFunction(() => document.querySelector('#gmt-pm [data-prev]').height === 160, null, { timeout: 6000 }).catch(() => {});
  const P = await pg.evaluate(() => ({ s: document.querySelector('#gmt-pm [data-prev]').width + 'x' + document.querySelector('#gmt-pm [data-prev]').height, hid: document.querySelector('#gmt-pm [data-sizew]').style.display })); ok(base === '320x240' && P.s === '320x160' && P.hid === 'none', '② المعاينة صارت بمقاس القالب وخانة المقاس اختفت: ' + base + ' ⇒ ' + P.s);
  ok(await pg.waitForFunction(() => /بينقرأ/.test(document.querySelector('#gmt-pm [data-pn]').textContent), null, { timeout: 9000 }).then(() => true, () => false), '② باركود القالب انقرأ من صورة الطباعة');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/tpl_job.png' });
  await pg.click('#gmt-pm [data-go]'); await pg.waitForFunction(() => /انبعت 1 /.test(document.querySelector('#gmt-pm [data-st]').textContent), null, { timeout: 14000 }).catch(() => {});
  const J = await pg.evaluate(() => { const j = GMTPrint.queue.list({})[0]; return j && { st: j.st, n: j.cfg.tplN, v: j.cfg.tplV, h: j.cfg.h, id: j.id, d: j.items[0].data }; }); ok(J && J.st === 'sent' && J.n === 'قالب السعر' && J.v === 1 && J.h === 20 && J.d.price === '$15.00', '③ السجلّ حافظ القالب ونسخته والبيانات: ' + JSON.stringify(J)); ok(await pg.evaluate(() => window.__asks.length === 0), '③ ما في أسئلة لمّا كلشي سليم');
  /* تعديل القالب ⇒ نسخة ٢ · إعادة المهمّة القديمة بتطلع بالنسخة ١ */
  const V = await pg.evaluate(async id => { const t = GMTTpl.clone(GMTTpl.get(window.__t.id)); t.h = 28; const n = GMTTpl.save(t, 'فاحص'); const r = GMTPrint.queue.reprint(id), c = GMTPrint.queue.get(r.id).cfg; const a = await GMTPhomemo.renderAny({ name: 'بطارية', barcode: '629000001', data: { price: '$15.00' } }, c), z = await GMTPhomemo.renderAny({ name: 'x', barcode: '629000001' }, Object.assign({}, c, { tplV: 99 })); return { v: n.v, cv: c.tplV, h: a.canvas && a.canvas.height, z: z.ok, e: z.error }; }, J.id);
  ok(V.v === 2 && V.cv === 1 && V.h === 160, '④ القالب صار نسخة ٢، وإعادة الطباعة بنسخة ١ الأصليّة: ' + JSON.stringify(V)); ok(V.z === false && /ما عادت محفوظة/.test(V.e), '④ نسخة مو محفوظة ⇒ رفض واضح بدل ما تطلع بشكل تاني بصمت');
  /* حقل ناقص */
  const M = await pg.evaluate(async () => { const c = { tpl: window.__t.id, tplV: 2, w: 40, h: 28 }; return GMTPrint.queue.checkItems([{ name: 'بلا سعر', barcode: '629000002' }], c); }); ok(M.bad.length === 1 && /ناقص: السعر/.test(M.bad[0].why), '⑤ منتج بلا سعر على قالب السعر ⇒ تنبيه قبل الطباعة: ' + JSON.stringify(M.bad));
  const S = await pg.evaluate(async () => { const r = await GMTPhomemo.renderAny({ name: 'x', barcode: '629000003' }, { tpl: 'sys_serial', w: 40, h: 30 }); return { ok: r.ok, m: r.missing, e: r.error }; }); ok(!S.ok || (S.m || []).some(x => /التسلسلي/.test(x)), '⑤ باركود المنتج ما بينطبع كأنّه رقم تسلسلي: ' + JSON.stringify(S));
  /* الرجوع للعادي */
  await pg.selectOption('#gmt-pm [data-tpl]', ''); await pg.waitForFunction(() => document.querySelector('#gmt-pm [data-prev]').height === 240, null, { timeout: 6000 }).catch(() => {}); ok(await pg.$eval('#gmt-pm [data-prev]', c => c.height) === 240 && await pg.$eval('#gmt-pm [data-sizew]', e => e.style.display) === '', '⑥ «عادي» بيرجّع الملصق العادي ومقاسه');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '⑥ بلا تمرير أفقي على ٣٩٠'); ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
