// (PRT-F42) بروفة فاتورة الصين: ٦٩٠ باركود على M102 وهميّة (ذاكرة ٨ دفعات + إذن + بتضلّ متذكّرة نصّ الصورة بعد القطع) — وكلّ شي ممكن يخرب بنصّ الدفعة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body dir="rtl"></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f });
  await pg.waitForFunction(() => window.GMTPrint && GMTPrint.queue, null, { timeout: 8000 });
  await pg.evaluate(() => {
    localStorage.clear(); GMTPrint.ensureDefaults();
    /* المهل القصيرة بتنختصر · مهلة «وقّفت تستقبل» الطويلة بتصير ٤٠٠مث */
    const _st = window.setTimeout, mc = new MessageChannel(), Q = []; let k = 0; mc.port1.onmessage = () => { const f = Q.shift(); if (f) f(); };
    window.setTimeout = (f, t, ...a) => { if (t > 0 && t <= 600 && ++k % 300) { Q.push(f); mc.port2.postMessage(0); return 0; } return _st(f, t >= 10000 ? 400 : t, ...a); }; window.__st = _st;
    window.mk = o => {
      const s = window.__s = { out: [], lost: 0, broken: 0, conn: 0, w: 0, flaky: 0, o }; let q = [], B = [], need = 0, cb = null, onDis = null;
      const send = a => { if (cb && dev.gatt.connected) cb({ target: { value: new DataView(Uint8Array.from(a).buffer) } }); };
      const parse = () => { for (;;) { if (need) { if (B.length < need) return; const r = B.splice(0, need); let a = 5381; for (let i = 0; i < r.length; i++) a = ((a * 33) ^ r[i]) >>> 0; s.out.push(a); need = 0; if (o.paperAt && s.out.length >= o.paperAt) s.stuck = 1; continue; } if (B.length < 2) return;
        if (B[0] === 0x1b && B[1] === 0x4e) { if (B.length < 4) return; B.splice(0, 4); } else if (B[0] === 0x1f && B[1] === 0x11) { if (B.length < 3) return; B.splice(0, 3); } else if (B[0] === 0x1f && B[1] === 0xf0) { if (B.length < 4) return; B.splice(0, 4); }
        else if (B[0] === 0x1d && B[1] === 0x76) { if (B.length < 8) return; const w = B[4] | B[5] << 8, h = B[6] | B[7] << 8; B.splice(0, 8); need = w * h; } else { s.broken++; B.shift(); } } };
      const eat = () => { if (s.stuck || !q.length) return; for (const x of q.shift()) B.push(x); parse(); send([1, 1]); };
      const cut = () => { q = []; dev.gatt.connected = false; if (onDis) onDis(); };
      const take = async u => { if (!dev.gatt.connected) throw new DOMException('GATT Server is disconnected.', 'NetworkError'); if (++s.w === o.cutAt) { cut(); throw new DOMException('GATT Server is disconnected.', 'NetworkError'); } if (s.w === o.silentCutAt) { s.stuck = 1; window.__st(() => { s.stuck = 0; cut(); }, 60); } if (q.length >= 8) { s.lost++; return; } q.push(Array.from(u)); queueMicrotask(eat); };
      const wr = { properties: { writeWithoutResponse: true, write: true }, writeValueWithoutResponse: async u => { if (o.flaky && s.flaky < 200 && (s.w * 7 + s.flaky) % o.flaky === 0) { s.flaky++; if (s.flaky % 2) throw new DOMException('GATT operation already in progress.', 'NetworkError'); } return take(u); }, writeValue: async u => { if (o.flaky) throw new DOMException('GATT operation already in progress.', 'NetworkError'); return take(u); } };
      const dev = { name: 'M102', id: 'q', addEventListener: (n, f) => { if (n === 'gattserverdisconnected') onDis = f; }, gatt: { connected: false, connect: async () => { if (o.failConn-- > 0) throw new DOMException('Connection attempt failed.', 'NetworkError'); s.conn++; dev.gatt.connected = true; return dev.gatt; }, disconnect: () => { if (dev.gatt.connected) cut(); }, getPrimaryService: async () => ({ getCharacteristic: async c => c === 0xff03 ? { addEventListener: (n, f) => { cb = f; }, startNotifications: async () => { send([2, 182, 0]); send([1, 7]); } } : wr }) } };
      s.power = () => { q = []; B = []; need = 0; s.stuck = 0; o.paperAt = 0; if (dev.gatt.connected) cut(); };   /* طفّاها وشغّلها */
      Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); Object.assign(GMTPhomemo._S, { dev: null, ch: null, fc: null, busy: false }); return s;
    };
    window.hashOf = cv => { const d = GMTPhomemo.raster(cv).data; let a = 5381; for (let i = 0; i < d.length; i++) a = ((a * 33) ^ d[i]) >>> 0; return a; };
    window.C = { w: 40, h: 30, dens: 10, name: true, code: true };
    window.inv = (n, per, cartons) => { const L = []; let left = n; for (let i = 0; left > 0; i++) { const q = Math.min(left, per); L.push({ grp: 'كرتونة ' + (1 + Math.floor(i * cartons / Math.ceil(n / per))), name: 'منتج رقم ' + (i + 1), barcode: String(6290000000000 + i * 97), qty: q }); left -= q; } return L; };
    window.expect = L => { const cnt = {}, o = []; let g = ''; L.forEach(x => cnt[x.grp] = (cnt[x.grp] || 0) + x.qty); L.forEach(x => { if (x.grp !== g) { o.push(hashOf(GMTPhomemo.renderHead(x.grp, cnt[x.grp] + ' باركود', C))); g = x.grp; } const h = hashOf(GMTPhomemo.render(x, C).canvas); for (let i = 0; i < x.qty; i++) o.push(h); }); return o; };
    window.same = (a, e) => a.length === e.length && a.every((x, i) => x === e[i]);
    window.run = async (id) => { const t = performance.now(), r = await GMTPrint.queue.run(id); return { ok: r.ok, err: r.error || '', sent: r.job && r.job.sent, st: r.job && r.job.st, ms: Math.round(performance.now() - t) }; };
    window.settle = () => new Promise(r => window.__st(r, 120));
  });
  const A = await pg.evaluate(async () => { const s = mk({}), L = inv(690, 9, 24), e = expect(L), r = await run(GMTPrint.queue.add({ items: L, cfg: C }).id); await settle(); return { r, n: s.out.length, e: e.length, same: same(s.out, e), lost: s.lost, broken: s.broken }; });
  ok(A.r.ok && A.same && A.r.sent === 690 && A.n === 714 && !A.lost && !A.broken, '① ٦٩٠ باركود + ٢٤ عنوان كرتونة: كلّ لصقة بمحلّها، لا ناقص ولا مكرّر: ' + JSON.stringify(A));
  const F = await pg.evaluate(async () => { const s = mk({ flaky: 23, failConn: 1 }), L = inv(60, 6, 3), e = expect(L), r = await run(GMTPrint.queue.add({ items: L, cfg: C }).id); await settle(); return { r, n: s.out.length, e: e.length, same: same(s.out, e), flaky: s.flaky, lost: s.lost, broken: s.broken }; });
  ok(F.r.ok && F.same && F.flaky > 20 && !F.broken, '② البلوتوث «مشغول» كلّ شوي وأوّل اتّصال فشل ⇒ بيعيد لحاله، ولا بايت ضايع أو مكرّر: ' + JSON.stringify(F));
  for (const [key, name] of [['cutAt', 'انقطع البلوتوث بنصّ لصقة'], ['silentCutAt', 'انقطع ونحنا ناطرين إذن الطابعة']]) {
    const X = await pg.evaluate(async key => { const s = mk({ [key]: 700 }), L = inv(40, 5, 2), e = expect(L), id = GMTPrint.queue.add({ items: L, cfg: C }).id, r = await run(id); const at = r.sent; s.power(); const r2 = await run(id); await settle(); return { r, r2, n: s.out.length, e: e.length, same: same(s.out, e), at, broken: s.broken }; }, key);
    ok(!X.r.ok && X.r.st === 'failed' && /طفّي الطابعة/.test(X.r.err) && X.r2.ok && X.same && !X.broken, '③ ' + name + ' ⇒ بيقول «طفّي الطابعة وشغّليها»، وبعدها «كمّل الباقي» بيطلّع الكلّ مرّة وحدة: ' + JSON.stringify(X));
    if (key === 'silentCutAt') ok(X.r.ms < 390, '③ القطع بينعرف فوراً، مو بعد المهلة: ' + X.r.ms + 'ms');
  }
  const P = await pg.evaluate(async () => { const s = mk({ paperAt: 15 }), L = inv(40, 5, 2), e = expect(L), id = GMTPrint.queue.add({ items: L, cfg: C }).id, r = await run(id); s.power(); const h = s.out.length, r2 = await run(id); await settle(); return { r, r2, h, n: s.out.length, e: e.length, same: same(s.out, e), broken: s.broken }; });
  ok(!P.r.ok && /افحص الورق/.test(P.r.err) && P.r2.ok && P.same && !P.broken, '④ خلص الورق بعد ١٥ لصقة ⇒ وقف واضح، وبعد التبديل كمّل بلا نقص: ' + JSON.stringify(P));
  const M = await pg.evaluate(async () => { const s = mk({}), L = inv(12, 4, 1), set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; let r; try { const j = GMTPrint.queue.add({ items: L, cfg: C }); let n = 0; const go = GMTPrint.queue.run(j.id, { onProgress: k => { if (k === 5) GMTPrint.queue.pause(j.id); } }); const p = await go; r = { p: p.job && p.job.st, at: p.job && p.job.sent }; const f = await run(j.id); r.f = f; } catch (e) { r = { err: e.message }; } finally { Storage.prototype.setItem = set; } await settle(); return { r, n: s.out.length }; });
  ok(M.r.p === 'paused' && M.r.at === 5 && M.r.f.ok && M.n === 13, '⑤ ذاكرة الهاتف ممتلئة ⇒ الطباعة والإيقاف و«كمّل» شغّالين: ' + JSON.stringify(M));
  const S = await pg.evaluate(() => { const Q = GMTPrint.queue, L = inv(3, 3, 1), a = Q.add({ items: L, cfg: C }), b = Q.add({ items: L, cfg: Object.assign({}, C, { strip: true }) }), m = GMTPrint.MODELS['quin-m102'].paperTypes; return { diff: a.sig !== b.sig, cont: m.includes('continuous') }; });
  ok(S.diff && S.cont, '⑥ نفس الأصناف على رول متّصل مو «تكرار»، وM102 بتعرف الرول المتّصل: ' + JSON.stringify(S));
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2))); await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
