// (PRT-F33 · المالك 22 ك1 «خاصة طباعة الباركودات الجماعية للفاتورة الصينية») فاتورة ٤٩ كرتونة/١٠٩٥ قطعة من شاشة المشتريات لحدّ الورق — طابعة وهميّة بتفكّ اللي وصلها
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const names = ['ستاند 2.1م', 'فلتر CPL مستقطب دائري قطر 82mm', 'حامل علوي (Strap Mount) للدرون — Mavic Air 2 / Mavic Pro / Mavic 2', 'سوفت بوكس 60x90 بايونت معدني', 'EW-83L lens hood هود'];
  const rows = []; for (let i = 0; i < 73; i++) rows.push({ name: names[i % 5] + ' ' + (i + 1), barcode: String(6290000000000 + i * 97), price: 5 });
  const P = await H.call('/rest/v1/products', rows);
  const snap = []; let left = 1095; for (let i = 0; i < 73; i++) { const q = i === 72 ? left : 15; left -= q; const c = Math.min(49, Math.floor(i * 49 / 73) + 1); snap.push({ id: P[i].id, name: P[i].name, barcode: P[i].barcode, qty: q, unit_price: 2, ctn: c, ctn_of: 49 }); }
  snap.push({ name: 'بند بلا باركود', qty: 4, unit_price: 1, ctn: 49, ctn_of: 49 });
  await H.call('/rest/v1/import_log', [{ id: 995, inv_number: 'CN-2026-0995', inv_type: 'china', status: 'transit', items_snapshot: snap }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 800, mobile: true, wait: 6000 });
  try {
    await pg.evaluate(() => {
      localStorage.removeItem('gmt_phomemo_v1'); localStorage.removeItem('gmt_print_q_v1');
      const _st = window.setTimeout, mc = new MessageChannel(), Q = []; let k = 0; mc.port1.onmessage = () => { const f = Q.shift(); if (f) f(); }; window.setTimeout = (f, t, ...a) => { if (t > 0 && t <= 600 && window.__fast && ++k % 400) { Q.push(f); mc.port2.postMessage(0); return 0; } return _st(f, t, ...a); };
      let cb = null; const B = []; const s = window.__s = { out: [], w: 0, h: 0, dieAt: 0, conn: 0 }; let need = 0, broken = 0;
      const parse = () => { for (;;) { if (need) { if (B.length < need) return; const r = B.splice(0, need); let a = 5381; for (let i = 0; i < r.length; i++) a = ((a * 33) ^ r[i]) >>> 0; s.out.push(a); need = 0; continue; } if (B.length < 2) return;
        if (B[0] === 0x1b && B[1] === 0x4e) { if (B.length < 4) return; B.splice(0, 4); } else if (B[0] === 0x1f && B[1] === 0x11) { if (B.length < 3) return; B.splice(0, 3); } else if (B[0] === 0x1f && B[1] === 0xf0) { if (B.length < 4) return; B.splice(0, 4); }
        else if (B[0] === 0x1d && B[1] === 0x76) { if (B.length < 8) return; s.w = B[4] | B[5] << 8; s.h = B[6] | B[7] << 8; B.splice(0, 8); need = s.w * s.h; } else { broken++; s.broken = broken; B.shift(); } } };
      const send = a => cb && cb({ target: { value: new DataView(Uint8Array.from(a).buffer) } });
      const wr = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async u => { if (s.dieAt && s.out.length >= s.dieAt) { s.dieAt = 0; dev.gatt.connected = false; B.length = 0; need = 0; throw new Error('x'); } for (const x of u) B.push(x); parse(); send([1, 1]); }, writeValue: async () => { throw new Error('GATT Server is disconnected'); } };
      const nt = { addEventListener: (n, f) => { cb = f; }, startNotifications: async () => { send([2, 182, 0]); send([1, 7]); } };
      const dev = window.__dev = { name: 'M102', id: 'q', addEventListener() {}, gatt: { connected: false, connect: async () => { s.conn++; dev.gatt.connected = true; return dev.gatt; }, disconnect() { dev.gatt.connected = false; }, getPrimaryService: async () => ({ getCharacteristic: async u => u === 0xff02 ? wr : nt }) } };
      Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true });
      window.hashOf = cv => { const r = GMTPhomemo.raster(cv), d = r.bytes || r.data || r.b; let a = 5381; for (let i = 0; i < d.length; i++) a = ((a * 33) ^ d[i]) >>> 0; return a; };
    });
    await pg.evaluate(() => { window.__fast = 1; }); await pg.evaluate(() => openInvFromList('995')); await sleep(900);
    const btn = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /باركودات عالطابعة/.test(x.textContent)); if (!b) return false; b.click(); return true; });
    ok(btn, 'زرّ «باركودات عالطابعة» موجود بالفاتورة');
    await pg.waitForFunction(() => document.querySelector('#gmt-pm [data-uk]') && window.GMTPrint && GMTPrint.queue && window.JsBarcode, null, { timeout: 20000 }); await sleep(500);
    const w = await pg.evaluate(() => { const r = document.getElementById('gmt-pm'); return { u: r.querySelectorAll('[data-uk]').length, go: r.querySelector('[data-go]').textContent, over: r.querySelector('[data-body]').scrollWidth - r.querySelector('[data-body]').clientWidth, a4: /A4/.test(r.textContent), sep: !!r.querySelector('[data-sep]'), roll: !!r.querySelector('[data-rolln]') }; });
    ok(w.u === 49 && /1095/.test(w.go) && w.sep && w.roll, 'النافذة مباشرةً: ٤٩ كرتونة و١٠٩٥ ملصق (بلا المرور بورقة A4): ' + JSON.stringify(w)); ok(w.over <= 1 && !w.a4, 'على الموبايل بلا شي طالع برّا الشاشة ولا ذكر لـA4');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    const idle = () => pg.waitForFunction(() => !GMTPhomemo._S.busy, null, { timeout: 170000, polling: 200 }); const go = () => pg.evaluate(() => document.querySelector('#gmt-pm [data-go]').click());
    const T0 = Date.now(); await go(); await sleep(300); await idle();
    const A = await pg.evaluate(async () => { const qrs = {}; for (const x of _bcItems().items) if (x.gl && !qrs[x.group]) qrs[x.group] = await GMTPhomemo.qrOf(x.gl); const c = { w: 40, h: 30, name: true, code: true, dens: 12 }, B = _bcItems().items.filter(x => x.barcode), exp = [], cnt = {}, mp = new Map(); B.forEach(x => cnt[x.group] = (cnt[x.group] || 0) + x.qty); let g = ''; B.forEach(x => { if (x.group !== g) { exp.push(hashOf(GMTPhomemo.renderHead(x.group, cnt[x.group] + ' باركود', c, qrs[x.group]))); g = x.group; } const h = hashOf(GMTPhomemo.render(x, c).canvas); for (let i = 0; i < x.qty; i++) exp.push(h); }); const o = __s.out; let bad = -1; for (let i = 0; i < Math.max(exp.length, o.length); i++) if (exp[i] !== o[i]) { bad = i; break; }
      window.__exp = exp; return { n: o.length, exp: exp.length, bad, uniq: new Set(o).size, broken: __s.broken || 0, st: document.querySelector('#gmt-pm [data-st]').textContent.slice(0, 90) }; });
    ok(A.n === 1144 && A.exp === 1144 && A.bad === -1 && !A.broken, '١٠٩٥ باركود + ٤٩ لصقة عنوان، كلّ وحدة بمحلّها وبترتيب الكراتين: ' + JSON.stringify(A) + ' · ' + (Date.now() - T0) + 'ms');
    /* انقطاع بنصّ الدفعة ⇒ كمّل الباقي مع ترجيع */
    const pick = (k) => pg.evaluate(k => { document.querySelector('#gmt-pm [data-ua="none"]').click(); k.forEach(i => { const b = document.querySelectorAll('#gmt-pm [data-uk]')[i]; b.checked = true; b.onchange(); }); }, k);
    const qty = await pg.evaluate(() => { const m = {}; _bcItems().items.filter(x => x.barcode).forEach(x => m[x.group] = (m[x.group] || 0) + x.qty); return Object.values(m); });
    await pick([1, 2]); await pg.evaluate(() => { __s.out = []; __s.dieAt = 12; }); await go(); await sleep(300); await idle();
    const D = await pg.evaluate(() => ({ st: document.querySelector('#gmt-pm [data-st]').textContent, bk: !!document.querySelector('#gmt-pm [data-bk]'), n: __s.out.length, sent: GMTPrint.queue.list()[0].sent }));
    ok(D.bk && /انقطع الاتّصال/.test(D.st) && /انبعت \d+ من/.test(D.st) && D.n === 12 && D.sent === 10, 'انقطاع وقت الباركود ١١ ⇒ «كمّل الباقي» وسؤال كم ما طلع: ' + JSON.stringify(D));
    await pg.evaluate(() => { document.querySelector('#gmt-pm [data-bk]').value = 3; document.querySelector('#gmt-pm [data-rs]').click(); }); await sleep(300); await idle();
    const R = await pg.evaluate(() => ({ n: __s.out.length, st: document.querySelector('#gmt-pm [data-st]').textContent, j: GMTPrint.queue.list()[0].st, heads: 0 }));
    const want = qty[1] + qty[2] + 2 + 1 + 3; ok(R.n === want && R.j === 'sent', 'كمّل من محلّه مع إعادة آخر ٣ (وواحد ما تأكّد وقت القطع) — بلا تكرار عنوان الكرتونة: ' + R.n + ' = ' + want + ' · ' + R.st.slice(0, 60));
    /* باركودين باللصقة + وقفة الرول */
    await pick([3]); await pg.evaluate(() => { const r = document.getElementById('gmt-pm'); r.querySelector('[data-two]').checked = true; r.querySelector('[data-two]').onchange(); r.querySelector('[data-rolln]').value = 5; r.querySelector('[data-rolln]').onchange(); __s.out = []; }); await go(); await sleep(300); await idle();
    const T = await pg.evaluate(() => ({ n: __s.out.length, st: document.querySelector('#gmt-pm [data-st]').textContent, sent: GMTPrint.queue.list()[0].sent })); ok(/بدّل الرول/.test(T.st) && T.n === 5 && T.sent === 8, 'باركودين باللصقة + وقفة كلّ ٥ لصقات ⇒ عنوان + ٤ لصقات (٨ باركودات) ووقف: ' + JSON.stringify(T));
    for (let i = 0; i < 20 && await pg.evaluate(() => !!document.querySelector('#gmt-pm [data-rs]')); i++) { await pg.evaluate(() => document.querySelector('#gmt-pm [data-rs]').click()); await sleep(200); await idle(); }
    const T2 = await pg.evaluate(() => ({ n: __s.out.length, j: GMTPrint.queue.list()[0].st })); ok(T2.n === Math.ceil(qty[3] / 2) + 1 && T2.j === 'sent', 'بعد تبديل الرول بيكمّل للآخر: ' + T2.n + ' لصقة لـ' + qty[3] + ' باركود');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
