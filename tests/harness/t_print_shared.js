// (PRT-F90/F91 · seq 2922/2923) مهامّ الطباعة نفسها على كلّ أجهزة الحساب · ملفّ أرقام وPDF لكلّ مهمّة · انقطاع الكمبيوتر قبل الصورة بينعاد لحاله
const H = require('./h.js'), fs = require('fs'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(), db = {}; let down = false;
  const device = async (who, adm) => {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }), pg = await cx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await cx.route('https://db.test/**', async r => { const q = r.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h }); if (down) return r.abort();
      if (q.method() === 'POST') { const x = JSON.parse(q.postData()); db[x.key] = x.value; return r.fulfill({ status: 201, headers: h, body: '' }); }
      const k = (q.url().match(/key=eq\.([^&]+)/) || [])[1]; return r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(db[k] ? [{ value: db[k] }] : []) }); });
    await pg.goto(H.BASE + 'robots.txt'); await pg.setContent('<html><body dir="rtl"></body></html>');
    await pg.evaluate(([w, a]) => { window.GMT_DB = { MAIN: { url: 'https://db.test', key: 'k' } }; if (a) window.GMTRole = { isAdmin: () => true, name: () => w }; else localStorage.setItem('gmt_session', JSON.stringify({ id: w, display_name: 'موظّف ' + w })); }, [who, adm]);
    for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f });
    await pg.waitForFunction(() => window.GMTPrint && GMTPrint.queue);
    await pg.evaluate(() => { const T = window.setTimeout; window.setTimeout = (f, t, ...a) => T(f, t > 5 && t <= 3000 && t !== 1500 ? 1 : t, ...a); window.GMTAsk = { confirm: async () => true };
      const s = window.__s = { conn: 0, cut: 0, cutMid: 0, img: 0, labels: 0, resp: 0 }, ls = {}; const die = () => { dev.gatt.connected = false; throw new Error('GATT Server is disconnected. Cannot perform GATT operations.'); };
      const wr = async u => { if (s.cut > 0) { s.cut--; die(); } if (u.length > 20) { s.img++; if (s.cutMid) { s.cutMid = 0; die(); } } if (u.length < 20 && u[0] === 0x1f && u[1] === 0xf0) s.labels++; };
      const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: wr, writeValue: async u => { s.resp++; return wr(u); } };
      const svc = { getCharacteristic: async c => c === 0xff02 ? ch : { startNotifications: async () => {}, addEventListener() {} } };
      const dev = { name: 'M102', id: 'x', addEventListener() {}, gatt: { connected: false, connect: async () => { s.conn++; dev.gatt.connected = true; return dev.gatt; }, disconnect: () => { dev.gatt.connected = false; }, getPrimaryService: async () => svc } };
      Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); });
    return pg;
  };
  const jobs = pg => pg.evaluate(async () => { await GMTPrint.queue.cloud.pull(); return GMTPrint.queue.list({}).map(j => ({ id: j.id, st: j.st, sent: j.sent, total: j.total, n: j.items.length, img: !!j.img, by: j.by })); });
  const add = (pg, items) => pg.evaluate(async it => { const j = GMTPrint.queue.add({ kind: 'label', items: it, cfg: { w: 40, h: 30, dens: 10, name: true, code: true } }); await GMTPrint.queue.cloud.sync(true); return j.id; }, items);
  const lap = await device('عمرو', 1), ph = await device('عمرو', 1), other = await device('خالد', 1), stf = await device('7', 0);
  const id = await add(lap, [{ name: 'بطارية', barcode: '6290000000011', qty: 2, data: { price: '$70' } }, { name: 'شاحن', barcode: '6290000000028', qty: 1 }]);
  let P = await jobs(ph); ok(P.length === 1 && P[0].id === id && P[0].n === 2 && P[0].total === 3 && P[0].by === 'عمرو', '① اللابتوب حفظ ⇒ الموبايل شاف نفس المهمّة: ' + JSON.stringify(P));
  ok(!(await jobs(other)).length && !(await jobs(stf)).length, '① حساب تاني وموظّف: ما بيشوفوها');
  ok(await ph.evaluate(async i => { const r = await GMTPrint.queue.run(i); await GMTPrint.queue.cloud.sync(true); return r.ok && window.__s.labels === 3; }, id), '② انطبعت من الموبايل');
  ok(await lap.evaluate(async i => { const r = await GMTPrint.queue.run(i); return r.already === true && window.__s.labels === 0; }, id), '② وبعدها اللابتوب: ما بيطبعها مرّة تانية');
  const d1 = await add(lap, [{ name: 'x', barcode: '629000000003', qty: 1 }]); await jobs(ph); await ph.evaluate(async i => { GMTPrint.queue.remove(i); await GMTPrint.queue.cloud.sync(true); }, d1);
  ok(!(await jobs(lap)).some(j => j.id === d1) && !(await jobs(ph)).some(j => j.id === d1), '③ انحذفت من جهاز ⇒ انحذفت من التاني وما رجعت');
  const a2 = add(lap, [{ name: 'أ', barcode: '629000000004', qty: 1 }]), b2 = add(ph, [{ name: 'ب', barcode: '629000000005', qty: 1 }]); await a2; await b2; for (let i = 0; i < 2; i++) { await jobs(lap); await jobs(ph); }
  const L2 = await jobs(lap), P2 = await jobs(ph); ok(L2.length === 3 && P2.length === 3, '④ حفظوا سوا ⇒ التنين موجودين عالجهازين: ' + L2.length + '/' + P2.length);
  await add(lap, [{ name: 'سرّ', barcode: 'SN1', qty: 1, data: { customer: 'زبون تجربة', price: '$1' } }]); ok(!JSON.stringify(db).includes('زبون تجربة') && (await jobs(ph)).length === 4, '⑤ بيانات الزبون ما طلعت من الجهاز، والمهمّة بتبيّن بعنوانها');
  ok(await lap.evaluate(() => GMTPrint.queue.list({ q: 'سرّ' })[0].items.length === 1), '⑤ وعلى جهازها الأصلي بتضلّ كاملة');
  down = true; const off = await add(lap, [{ name: 'بلا نت', barcode: '629000000006', qty: 1 }]); down = false; await jobs(lap); ok((await jobs(ph)).some(j => j.id === off), '⑥ انحفظت بلا نت ⇒ ارتفعت لمّا رجع');
  /* مهمّة قديمة من قبل التحديث (بلا u ولا dev) — حالة المالك بالزبط */
  await lap.evaluate(() => { const L = JSON.parse(localStorage.getItem('gmt_print_q_v1')); L.unshift({ id: 'pj_old', kind: 'label', title: 'قديمة', by: 'عمرو', at: new Date().toISOString(), st: 'failed', sent: 0, total: 32, items: [{ name: 'ق', barcode: '629000000007', qty: 32 }], cfg: { w: 40, h: 30, name: true, code: true } }); localStorage.setItem('gmt_print_q_v1', JSON.stringify(L)); });
  await jobs(lap); ok((await jobs(ph)).some(j => j.id === 'pj_old' && j.total === 32), '⑦ مهمّة قديمة محبوسة باللابتوب ⇒ طلعت عالموبايل لحالها');
  /* الكمبيوتر */
  await lap.evaluate(() => { Object.assign(window.__s, { conn: 0, cut: 2, img: 0, labels: 0 }); GMTPhomemo._S.probeTest = true; GMTPhomemo._S.pcOk = true; GMTPhomemo.disconnect(); }); const r8 = await lap.evaluate(async () => { const j = GMTPrint.queue.add({ items: [{ name: 'k', barcode: '629000000008', qty: 2 }], cfg: { w: 40, h: 30, name: true, code: true } }), r = await GMTPrint.queue.run(j.id); return { ok: r.ok, e: r.error, s: window.__s }; });
  ok(r8.ok && r8.s.labels === 2 && r8.s.conn === 3 && r8.s.resp > 0, '⑧ انقطع مرّتين قبل الصورة ⇒ أعاد لحاله وطبع ٢ بالزبط: ' + JSON.stringify(r8));
  await lap.evaluate(() => { Object.assign(window.__s, { conn: 0, cutMid: 1, labels: 0 }); }); const r9 = await lap.evaluate(async () => { const j = GMTPrint.queue.add({ items: [{ name: 'm', barcode: '629000000009', qty: 1 }], cfg: { w: 40, h: 30, name: true, code: true } }), r = await GMTPrint.queue.run(j.id); return { ok: r.ok, e: r.error, s: window.__s }; });
  ok(!r9.ok && /بنصّ لصقة/.test(r9.e) && r9.s.conn === 0 && r9.s.labels === 0, '⑨ انقطع بنصّ الصورة ⇒ ما بيعيد لحاله: ' + JSON.stringify(r9));
  /* (PRT-F93) الكمبيوتر */
  const r12 = await lap.evaluate(async () => { const Q = GMTPrint.queue, c = { w: 40, h: 30, name: true, code: true }, a = Q.add({ items: [{ name: 'p', barcode: '629000000021', qty: 2 }], cfg: c }), b = Q.add({ items: [{ name: 'q', barcode: '629000000022', qty: 1 }], cfg: c }); window.__s.labels = 0; const p = Q.run(a.id); while (!GMTPhomemo._S.own) await new Promise(r => setTimeout(r, 0)); const y = await Q.run(b.id), x = await p; return { x: x.ok, y, n: window.__s.labels, st: Q.get(b.id).st }; });
  ok(r12.x && r12.y.busy && /طباعة تانية/.test(r12.y.error) && r12.n === 2 && r12.st === 'queued', '⑫ مهمّتين سوا ⇒ التانية بتستنّى وما بيتصادموا: ' + JSON.stringify([r12.x, r12.n, r12.st]));
  const r13 = await lap.evaluate(async () => { const Q = GMTPrint.queue; let asked = 0; const G = window.GMTAsk; window.GMTAsk = { confirm: async () => { asked++; return false; } }; GMTPhomemo._S.probeTest = true; GMTPhomemo._S.pcOk = false; window.__s.labels = 0; const a = Q.add({ items: [{ name: 'z', barcode: '629000000023', qty: 5 }], cfg: { w: 40, h: 30, name: true, code: true } }); const r = await Q.run(a.id); const n1 = window.__s.labels; window.GMTAsk = { confirm: async () => { asked++; return true; } }; const r2 = await Q.run(a.id); GMTPhomemo._S.probeTest = false; window.GMTAsk = G; return { ok: r.ok, e: r.error, n1, ok2: r2.ok, n: window.__s.labels, asked, link: GMTPhomemo.linkInfo() }; });
  ok(!r13.ok && r13.n1 === 1 && /ما يضيع الرول/.test(r13.e) && r13.ok2 && r13.n === 5 && r13.asked === 2, '⑬ كمبيوتر: لصقة وحدة بعدين سؤال · «لأ» ⇒ وقف على ١ · «مزبوطة» ⇒ كمّل للـ٥: ' + JSON.stringify(r13));
  const ipd = await device('عمرو', 1); const r14 = await ipd.evaluate(async () => { Object.defineProperty(navigator, 'platform', { value: 'MacIntel', configurable: true }); Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true }); Object.defineProperty(navigator, 'bluetooth', { value: undefined, configurable: true }); GMTPhomemo._S.dev = null; GMTPhomemo._S.ch = null; const j = GMTPrint.queue.add({ title: 'من الآيباد', items: [{ name: 'i', barcode: '629000000031', qty: 2 }], cfg: { w: 40, h: 30, name: true, code: true } }); const r = await GMTPrint.queue.run(j.id); await GMTPrint.queue.cloud.sync(true); return { id: j.id, e: r.error }; });
  ok(/الآيباد/.test(r14.e) && !/ويندوز/.test(r14.e) && (await jobs(ph)).some(j => j.id === r14.id), '⑭ آيباد: رسالة واضحة والمهمّة طلعت عالموبايل: ' + r14.e);
  ok(await ph.evaluate(async i => { window.__s.labels = 0; const r = await GMTPrint.queue.run(i); return r.ok && window.__s.labels === 2; }, r14.id), '⑭ وانطبعت من الموبايل');
  /* الملفّات */
  await ph.evaluate(() => GMTPrint.openSettings('tasks')); await ph.waitForSelector('[data-jid="pj_old"] [data-ja="file"]'); ok(/نفس المهامّ/.test(await ph.innerText('[data-tsync]')), '⑩ مكتوب إنها على كلّ الأجهزة');
  let [dl] = await Promise.all([ph.waitForEvent('download'), ph.click('[data-jid="pj_old"] [data-ja="file"]')]); const csv = fs.readFileSync(await dl.path(), 'utf8'); ok(/"ق","629000000007","32"/.test(csv), '⑩ ملفّ الأرقام: ' + csv.slice(1, 90).replace(/\r?\n/g, ' ⏎ '));
  ok(await ph.evaluate(t => { const rows = t.replace('\ufeff', '').split('\r\n').map(l => l.split(',').map(c => c.replace(/^"|"$/g, ''))), r = GMTPrint.queue.parseRows(rows); return r.items.length === 1 && r.items[0].qty === 32 && r.items[0].barcode === '629000000007'; }, csv), '⑩ ونفس الملفّ بينقرا بـ«اطبع من ملفّ إكسل»');
  await ph.waitForTimeout(300); if (process.env.SHOT) await ph.screenshot({ path: process.env.SHOT }); [dl] = await Promise.all([ph.waitForEvent('download', { timeout: 20000 }), ph.click('[data-jid="pj_old"] [data-ja="pdf"]')]); const pdf = fs.readFileSync(await dl.path()), pages = (pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length; ok(pages === 32, '⑪ PDF: ٣٢ صفحة = ٣٢ ملصق: ' + pages);
  const box = pdf.toString('latin1').match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/); ok(box && Math.abs(box[1] / 72 * 25.4 - 40) < .5 && Math.abs(box[2] / 72 * 25.4 - 30) < .5, '⑪ مقاس الصفحة ٤٠×٣٠ مم');
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'بلا طلوع برّا الشاشة'); ok(![lap, ph, other, stf].some(p => p.errs.length), 'بلا أخطاء: ' + [lap, ph].map(p => p.errs.join()).join());
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
