// (PRT-Y02) تعريف كامل لكلّ طابعة، والنظام بيختار الأنسب لحاله — بلا جهاز
//  ① التعريف مطابق لمحرّك البلوتوث · ② الاختيار: فاتورة/لصقة/A4 · الموصولة أوّل · الثابتة · المعطّلة لأ · ما بيغيّر إعداد
//  ③ «مجرّبة» من جواب الإنسان بس · ④ AE30 ما بينبعت إلها شي من شاشة اللصقات · ⑤ نافذة الإعدادات · ⑥ الدمج بين الأجهزة
const H = require('./h.js'), fs = require('fs'), path = require('path'), SHOT = process.env.SHOT;
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const STUB = () => {
  window.__tx = []; const mk = (name, u) => { const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async x => { __tx.push(Array.from(x)); } }, svc = { uuid: u, getCharacteristic: async w => { if (w === 0xff02) return ch; throw new Error('x'); }, getCharacteristics: async () => [ch] };
    const d = { name, id: name, addEventListener() {}, gatt: { connected: false, connect: async () => { d.gatt.connected = true; return { connected: true, getPrimaryService: async w => { if ((w === 0xff00 && /ff00/.test(u)) || (w === 0xae30 && /ae30/.test(u))) return svc; throw new Error('no'); } }; }, disconnect() { d.gatt.connected = false; } } }; return d; };
  window.__m = mk('M102-1', '0000ff00-0000-1000-8000-00805f9b34fb'); window.__ae = mk('MXW01', '0000ae30-0000-1000-8000-00805f9b34fb'); window.__dev = __ae;
  Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => window.__dev }, configurable: true });
};
(async () => {
  const ph = fs.readFileSync(path.join(__dirname, '../../gmt-phomemo.js'), 'utf8');
  const { chromium } = require('playwright'), b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html dir="rtl"><body></body></html>'); await pg.evaluate(() => localStorage.clear()); await pg.evaluate(STUB);
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-phomemo.js', 'gmt-print.js', 'gmt-print-ui.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  const L = await pg.evaluate(() => GMTPrint.LINKS);
  ok(ph.includes('SVC = 0x' + L.phomemo.service) && ph.includes('WR = 0x' + L.phomemo.write) && ph.includes('NT = 0x' + L.phomemo.notify) && ph.includes(L.yhk.service), '① عناوين الوصل مطابقة لمحرّك البلوتوث');
  const r = await pg.evaluate(async () => {
    const P = GMTPrint, o = {}, nm = x => x.printer && x.printer.name; P.config().printers.length = 0; P.config().def.printer = '';
    const m = P.addPrinter({ model: 'quin-m102', name: 'لصقات' }); o.one = nm(P.pick('receipt'));
    const c = P.addPrinter({ model: 'yhk-58', name: 'قطّة' }), s = P.addPrinter({ model: 'system', name: 'جهاز' }), before = JSON.stringify(P.config());
    o.rc = nm(P.pick('receipt')); o.lb = nm(P.pick('label')); o.pg = nm(P.pick('page')); o.wide = P.pick('label', { w: 100 }).why; o.same = before === JSON.stringify(P.config());
    o.prof = Object.keys(P.MODELS).every(k => { const f = P.profileOf({ id: 'x', model: k }); return f && f.link && Array.isArray(f.docs) && f.state === 'none'; }); o.w72 = P.profileOf({ id: 'x', model: 'xprinter' }).receiptW; o.w48 = P.profileOf(c).receiptW;
    window.__dev = __m; await GMTPhomemo.connect(); o.linked = nm(P.pick('receipt')); o.idle = nm(P.pick('receipt', { idle: true })); GMTPhomemo.disconnect(); __tx.length = 0;
    P.setDefaultPrinter(c.id); GMTPhomemo._S.dev = null; await GMTPhomemo.connect(); o.keep = P.getPrinter(c.id).model; GMTPhomemo.disconnect(); P.setDefaultPrinter(m.id);
    P.setRoute('receipt', m.id); o.fixed = nm(P.pick('receipt')); P.setRoute('receipt', ''); P.updatePrinter(c.id, { enabled: false }); o.off = nm(P.pick('receipt')); P.updatePrinter(c.id, { enabled: true });
    P.setRoute('label', m.id); P.removePrinter(m.id); o.gone = P.config().def.route.label === undefined && !P.pick('label').ok; return o;
  });
  ok(r.one === 'لصقات' && r.rc === 'قطّة' && r.lb === 'لصقات' && r.pg === 'جهاز', '② الفاتورة للقطّة · اللصقة لطابعتها · A4 للجهاز ' + JSON.stringify(r));
  ok(/أعرض/.test(r.wide) && r.same, '② أعرض من الكلّ ⇒ بيقول ليش · الاختيار ما بيغيّر أيّ إعداد');
  ok(r.linked === 'لصقات' && r.idle === 'قطّة' && r.fixed === 'لصقات' && r.off === 'لصقات' && r.gone, '② الموصولة أوّل · الثابتة · المعطّلة لأ · المحذوفة بتنشال');
  ok(r.keep === 'yhk-58', '② القطّة افتراضية وانوصلت طابعة اللصقات ⇒ تعريف القطّة ما بينقلب');
  ok(r.prof && r.w72 === 72 && r.w48 === 48, '① كلّ الموديلات إلها تعريف، وعرض الفاتورة ٧٢/٤٨');
  const t = await pg.evaluate(async () => { const P = GMTPrint, p = P.printers()[0]; window.__dev = __m; GMTPhomemo._S.dev = null; const o = {}, md = P.addMedia({ name: 'متّصل', type: 'continuous', w: 50, h: 80 }); const x = await P.runTest('full', p.id, md.id); o.sent = x.ok && __tx.length > 0; o.st0 = P.profileOf(p.id).state; P.setTest(p.id, 'full', true); o.st1 = P.profileOf(p.id).state; P.setTest(p.id, 'dims', false); o.st2 = P.profileOf(p.id).state; o.img = P.testCanvas('full', p, md, {}).toDataURL(); return o; });
  if (SHOT) fs.writeFileSync(SHOT + '/full.png', Buffer.from(t.img.split(',')[1], 'base64'));
  ok(t.sent && t.st0 === 'none' && t.st1 === 'ok' && t.st2 === 'bad', '③ «انبعتت» لحالها ما بتصير «مجرّبة» — بس جواب الإنسان');
  const a = await pg.evaluate(async () => { GMTPhomemo.disconnect(); GMTPhomemo._S.dev = null; GMTPhomemo._S.ch = null; window.__dev = __ae; __tx.length = 0; let e = ''; try { await GMTPhomemo.printItems([{ name: 'x', barcode: '12345678', qty: 1 }], { w: 40, h: 30, dens: 10, name: true, code: true }); } catch (x) { e = x.message; } return { e, n: __tx.length, on: __ae.gatt.connected }; });
  ok(/نوع تاني/.test(a.e) && a.n === 0 && !a.on, '④ طابعة AE30: ولا بايت من شاشة اللصقات ' + a.e);
  await pg.evaluate(() => { window.__dev = __m; GMTPhomemo._S.dev = null; GMTPrint.addPrinter({ model: 'quin-m102', name: 'لصقات' }); GMTPrint.openSettings('printers'); }); await pg.waitForSelector('[data-routes]');
  ok(await pg.evaluate(() => /قطّة/.test(document.querySelector('[data-route=receipt] option').textContent) && /لصقات/.test(document.querySelector('[data-route=label] option').textContent) && document.querySelectorAll('[data-prof]').length === GMTPrint.printers().length && document.documentElement.scrollWidth <= 391), '⑤ «مين بيطبع شو» وبطاقة لكلّ طابعة، وما بتطلع برّا الموبايل');
  await pg.evaluate(() => document.querySelector('[data-routes]').scrollIntoView({ block: 'center' })); if (SHOT) await pg.screenshot({ path: SHOT + '/routes.png' });
  const id = await pg.evaluate(() => GMTPrint.printers().find(p => p.name === 'لصقات').id); await pg.selectOption('[data-route=receipt]', id); ok(await pg.evaluate(i => GMTPrint.config().def.route.receipt === i, id), '⑤ تثبيت طابعة بينحفظ');
  await pg.click('[data-t=tests]'); await pg.click('[data-test=full]'); await pg.waitForSelector('[data-ok="1"]', { timeout: 20000 }); if (SHOT) await pg.screenshot({ path: SHOT + '/seen.png' }); await pg.click('[data-ok="1"]');
  ok(await pg.evaluate(() => !document.querySelector('[data-seen]') && GMTPrint.printers().some(p => p.tests && p.tests.full)), '⑤ بعد التجربة بيسأل «شفت الورقة؟» وبيحفظ الجواب');
  ok(!errs.length, 'بلا أخطاء ' + errs.join('|')); await b.close(); console.log(bad ? '❌ FAIL ' + bad : '✅ ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
