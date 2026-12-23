// (PRT-F45 · المالك seq 2368) «لما بحدّد أكثر من منتج أو منتج وبدّي منه عدد» ⇒ الطابعة الصغيرة دغري، بالعدد اللي كتبه لكلّ منتج، لحدّ البايتات
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'جماعي أ', barcode: '6290000000011', price: 10, haleb: 5 }, { name: 'جماعي ب', barcode: '6290000000028', price: 20, haleb: 2 }, { name: 'جماعي ج', barcode: '6290000000035', price: 30, haleb: 9 }, { name: 'بلا باركود', barcode: '', price: 5, haleb: 1 }]);
  const [T] = await H.call('/rest/v1/branch_stock_transfers', { transfer_number: 'TRF-00945', from_branch: 'rebuild', to_branch: 'haleb', status: 'pending', is_locked: true, created_at: new Date().toISOString() });
  for (const [p, q] of [[P[0], 3], [P[1], 2]]) await H.call('/rest/v1/stock_transfer_items', { transfer_id: T.id, product_id: p.id, product_name: p.name, barcode: p.barcode, qty: q, requested_qty: q });
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  try {
    await pg.evaluate(async () => {
      localStorage.removeItem('gmt_phomemo_v1'); localStorage.removeItem('gmt_print_q_v1');
      const B = [], s = window.__s = { out: [] }; let need = 0, cb = null; const send = a => cb && cb({ target: { value: new DataView(Uint8Array.from(a).buffer) } });
      const parse = () => { for (;;) { if (need) { if (B.length < need) return; const r = B.splice(0, need); let a = 5381; for (const x of r) a = ((a * 33) ^ x) >>> 0; s.out.push(a); need = 0; continue; } if (B.length < 2) return; if (B[0] === 0x1f && B[1] === 0x11) { if (B.length < 3) return; B.splice(0, 3); } else if (B[0] === 0x1d) { if (B.length < 8) return; need = (B[4] | B[5] << 8) * (B[6] | B[7] << 8); B.splice(0, 8); } else { if (B.length < 4) return; B.splice(0, 4); } } };
      const wr = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async u => { for (const x of u) B.push(x); parse(); send([1, 1]); } }, nt = { addEventListener: (n, f) => { cb = f; }, startNotifications: async () => { send([2, 182, 0]); send([1, 7]); } };
      const dev = { name: 'M102', id: 'q', addEventListener() {}, gatt: { connected: false, connect: async () => { dev.gatt.connected = true; return dev.gatt; }, disconnect() { dev.gatt.connected = false; }, getPrimaryService: async () => ({ getCharacteristic: async c => c === 0xff03 ? nt : wr }) } };
      Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true });
      window.__sheet = null; GMTLabels.openSheet = l => { window.__sheet = l.map(x => x.qty); return true; }; await bulkInit();
    });
    const up = () => pg.waitForFunction(() => document.querySelector('#gmt-pm [data-uq]') && window.GMTPrint && GMTPrint.queue && window.JsBarcode, null, { timeout: 15000 }).then(() => sleep(400));
    await pg.evaluate(n => { bulkSelectedIds = new Set(bulkAllProducts.filter(p => n.includes(p.id)).map(p => p.id)); bulkOpenModal('barcode'); }, P.map(p => p.id));
    const btn = await pg.evaluate(() => { const b = [...document.querySelectorAll('#bulk-modal-overlay button')].find(x => /الطابعة الصغيرة/.test(x.textContent)); const t = b && b.textContent; if (b) b.click(); return t; });
    ok(/\(3\)/.test(btn || ''), '① تحديد ٤ منتجات ⇐ باركود ⇐ زرّ «الطابعة الصغيرة» (٣ عندهم باركود): ' + btn); await up();
    const names = await pg.evaluate(() => [...document.querySelectorAll('#gmt-pm [data-ur]')].map(x => x.textContent.trim()));
    const set = v => pg.evaluate(v => v.forEach((q, i) => { const e = document.querySelectorAll('#gmt-pm [data-uq]')[i]; e.value = q; e.onchange(); }), v);
    await set([3, 1, 5]); const go = () => pg.evaluate(() => document.querySelector('#gmt-pm [data-go]').textContent);
    const w = await pg.evaluate(() => { const b = document.querySelector('#gmt-pm [data-body]'); return b.scrollWidth - b.clientWidth; });
    ok(names.length === 3 && /9 ملصق/.test(await go()) && w <= 1, '② عدد لكلّ منتج ٣ · ١ · ٥ ⇒ «اطبع (9 ملصق)» وبلا شي برّا شاشة الهاتف: ' + await go());
    ok(await pg.evaluate(() => { document.querySelector('#gmt-pm [data-body]').scrollTop = 0; const i = [...document.querySelectorAll('#gmt-pm [data-uq]')].pop().getBoundingClientRect(), f = document.querySelector('#gmt-pm [data-go]').getBoundingClientRect(); return i.bottom < f.top; }), '② خانات العدد بتنشاف أوّل ما تفتح على الهاتف بلا تمرير');
    if (process.env.SHOT) await sleep(5500);
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    await pg.click('#gmt-pm [data-go]'); await pg.waitForFunction(() => window.__s.out.length >= 9 && !GMTPhomemo._S.busy, null, { timeout: 40000 }).catch(() => {});
    const runs = await pg.evaluate(() => { const r = []; __s.out.forEach((h, i) => { if (i && h === __s.out[i - 1]) r[r.length - 1]++; else r.push(1); }); return r; });
    ok(JSON.stringify(runs) === '[3,1,5]', '③ الطابعة استلمت ٣ من الأوّل وواحد من التاني و٥ من التالت: ' + JSON.stringify(runs));
    await pg.evaluate(() => { const a = document.querySelector('#gmt-pm [data-uqa]'); a.value = 4; a.onchange(); }); ok(/12 ملصق/.test(await go()), '④ «نفس العدد للكلّ» ٤ ⇒ ١٢: ' + await go());
    await pg.evaluate(() => { const c = document.querySelectorAll('#gmt-pm [data-uk]')[1]; c.checked = false; c.onchange(); }); ok(/8 ملصق/.test(await go()), '④ شلت منتج ⇒ ٨');
    await pg.click('#gmt-pm [data-a4]'); ok(await pg.evaluate(() => JSON.stringify(__sheet)) === '[4,4]', '⑤ زرّ «ورقة A4» بياخد نفس المحدَّد والعدد');
    await pg.evaluate(() => document.getElementById('gmt-pm')._gmtClose()); await pg.evaluate(id => printTransferLabels(id), T.id); await up();
    ok(/5 ملصق/.test(await go()), '⑥ فاتورة نقل ⇒ الطابعة الصغيرة دغري بكمّيات الفاتورة (٣+٢): ' + await go());
    await pg.evaluate(() => { document.getElementById('gmt-pm')._gmtClose(); Object.defineProperty(navigator, 'bluetooth', { value: undefined, configurable: true }); __sheet = null; GMTLabels.print([{ name: 'x', barcode: '1', qty: 2 }]); });
    ok(await pg.evaluate(() => !document.getElementById('gmt-pm') && JSON.stringify(__sheet) === '[2]'), '⑦ جهاز بلا بلوتوث ويب (آيفون) ⇒ ورقة A4 متل قبل');
    const e2 = errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)); ok(!e2.length, 'بلا أخطاء JS ' + e2.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
