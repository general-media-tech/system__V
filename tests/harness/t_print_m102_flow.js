// (PRT-F30 · فيديو المالك 22 ك1) QUIN M102: ملصقان ثمّ فاضية ثمّ نصّ ملصق ⇐ إرسال بلا انتظار إذن الطابعة. طابعة وهميّة بذاكرة صغيرة بتضيّع الفائض.
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body dir="rtl"></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  await pg.waitForFunction(() => window.GMTPrint && GMTPhomemo);
  await pg.evaluate(() => {
    localStorage.clear(); const _st = window.setTimeout; window.setTimeout = (f, t, ...a) => _st(f, t <= 20 ? t : t >= 1500 ? t / 10 : 3, ...a);
    /* محاكي الطابعة: مخزن ٨ دفعات · بتستهلك دفعة كلّ ٦م.ث · الفائض بيضيع · بتفكّ الأوامر من اللي وصل فعلاً */
    window.mk = o => {
      const q = [], s = { labels: 0, broken: 0, lost: 0, bytes: [], big: 0, packets: 0 }; let nt = null, cb = null; const send = a => { if (cb) cb({ target: { value: new DataView(Uint8Array.from(a).buffer) } }); };
      const eat = () => { if (o.stallAfter && s.packets >= o.stallAfter) return; if (q.length) { const u = q.shift(); s.packets++; for (const x of u) s.bytes.push(x); if (o.credit) send([1, 1]); parse(); } }; setInterval(eat, 6);
      const parse = () => { const B = s.bytes; for (;;) { if (s.need) { if (B.length < s.need) return; B.splice(0, s.need); s.need = 0; s.labels++; continue; } if (B.length < 2) return;
        if (B[0] === 0x1b && B[1] === 0x4e) { if (B.length < 4) return; B.splice(0, 4); } else if (B[0] === 0x1f && B[1] === 0x11) { if (B.length < 3) return; B.splice(0, 3); } else if (B[0] === 0x1f && B[1] === 0xf0) { if (B.length < 4) return; B.splice(0, 4); }
        else if (B[0] === 0x1d && B[1] === 0x76) { if (B.length < 8) return; const w = B[4] | B[5] << 8, h = B[6] | B[7] << 8; B.splice(0, 8); s.need = w * h; } else { s.broken++; B.shift(); } } };
      const wr = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async u => { s.big = Math.max(s.big, u.length); if (q.length >= 8) { s.lost++; return; } q.push(Array.from(u)); } };
      nt = { addEventListener: (n, f) => { cb = f; }, startNotifications: async () => { if (o.credit || o.once) { send([2, 182, 0]); send([1, 7]); } } };
      const dev = { name: o.name || 'M102', id: 'q', addEventListener() {}, gatt: { connected: false, connect: async () => { dev.gatt.connected = true; return dev.gatt; }, disconnect: () => { dev.gatt.connected = false; }, getPrimaryService: async () => ({ getCharacteristic: async c => c === 0xff03 ? nt : wr }) } };
      Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); GMTPhomemo._S.dev = null; GMTPhomemo._S.ch = null; GMTPhomemo._S.fc = null; s.rest = () => q.length; return window.__s = s;
    };
    window.go = async (o, n) => { const s = mk(o); let err = ''; try { await GMTPhomemo.printItems([{ name: 'ستاند', barcode: '6290000000011', qty: n }], { w: 40, h: 30, dens: 10, name: true, code: true }); } catch (e) { err = e.message; } for (let i = 0; i < 200 && s.rest() && !o.stallAfter; i++) await new Promise(r => setTimeout(r, 10)); return { labels: s.labels, broken: s.broken, lost: s.lost, big: s.big, err, fc: GMTPhomemo.deviceInfo().flow }; };
  });
  const A = await pg.evaluate(() => go({ credit: true }, 8)); ok(A.labels === 8 && !A.lost && !A.broken, '① ٨ ملصقات ورا بعض ⇒ وصلوا ٨ سليمين بلا ولا بايت ضايع: ' + JSON.stringify(A)); ok(A.big <= 180 && A.fc.mtu === 182 && A.fc.on, '① الدفعة ضمن الحدّ اللي قالته الطابعة');
  const O = await pg.evaluate(async () => { const s = mk({ credit: true }), f = GMTPhomemo; await f.connect(); f._S.fc = null; /* السلوك القديم: تجاهل الإذن */ const r = f.render({ name: 'ستاند', barcode: '6290000000011' }, { w: 40, h: 30, name: true, code: true }); const ch = f._S.ch; for (let k = 0; k < 8; k++) for (const p of f.jobOf(r.canvas, { dens: 10 })) { const u = Uint8Array.from(p.b); for (let o = 0; o < u.length; o += 128) { await ch.writeValueWithoutResponse(u.subarray(o, o + 128)); await new Promise(x => setTimeout(x, 1)); } } for (let i = 0; i < 100 && s.rest(); i++) await new Promise(x => setTimeout(x, 10)); return { labels: s.labels, lost: s.lost, broken: s.broken }; }).catch(e => ({ e: String(e).slice(0, 120) }));
  ok(O.lost > 0 && O.labels < 8, '② إثبات العطل: نفس الطابعة بالإرسال القديم بتضيّع بيانات وبتطلع أقلّ من ٨: ' + JSON.stringify(O));
  const Q = await pg.evaluate(() => go({ once: true }, 2)); ok(!Q.err && Q.labels === 2 && !Q.lost && Q.fc && Q.fc.on === false && Q.fc.stalls === 1, '③ طابعة بتعطي إذن مرّة وبتسكت ⇒ ما بنعلق، منرجع للسرعة الثابتة: ' + JSON.stringify(Q));
  const N = await pg.evaluate(() => go({ name: 'M110' }, 2)); ok(!N.err && N.fc.on === false && N.big === 128, '③ M110 بلا إذن ⇒ متل قبل (دفعات ١٢٨)');
  const T = await pg.evaluate(() => go({ credit: true, stallAfter: 90 }, 4)); ok(/افحص الورق والغطاء/.test(T.err), '④ الورق خلص بنصّ الطباعة ⇒ منوقّف برسالة واضحة بدل ما نكبّ بيانات: ' + T.err);
  const M = await pg.evaluate(async () => { GMTPrint.ensureDefaults(); mk({ credit: true }); await GMTPhomemo.connect(); const p = GMTPrint.active().printer; return { m: p.model, n: p.name, a: GMTPrint.modelFromName('M102'), b: GMTPrint.modelFromName('M110-X'), q: GMTPrint.modelFromName('Q199') }; }); ok(M.m === 'quin-m102' && M.n === 'QUIN M102' && M.a === 'quin-m102' && M.b === 'phomemo-m110' && M.q === 'phomemo-m110', '⑤ الطابعة بتتعرّف باسمها الحقيقي: ' + JSON.stringify(M));
  const B = await pg.evaluate(async () => { const s = mk({ credit: true }), m = GMTPrint.mediaForSize(40, 30); GMTPrint.setDefaultMedia(m.id); const r = await GMTPrint.runTest('batch', GMTPrint.active().printer.id, m.id); for (let i = 0; i < 100 && s.rest(); i++) await new Promise(x => setTimeout(x, 10)); return { ok: r.ok, note: r.note, e: r.error, labels: s.labels }; }); ok(B.ok && B.labels === 5 && /1 2 3 4 5/.test(B.note), '⑥ «دفعة مرقّمة» ⇒ ٥ ملصقات: ' + JSON.stringify(B));
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2))); await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
