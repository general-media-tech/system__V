// (PUR-F35 · B1963) صور .xls: دمج MSODRAWINGGROUP + CONTINUE ثمّ Escher ⇒ صورة كبيرة مقسومة بترويسة CONTINUE تطلع سليمة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  const r = await pg.evaluate(() => {
    const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
    const mk = (n, kind) => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = (i * 7 + kind) & 255; return a; };
    const png = mk(12000, 1), jpg = mk(300, 2);
    const blip = (typ, inst, pay) => [...u16((inst << 4)), ...u16(typ), ...u32(17 + pay.length), ...new Array(16).fill(9), 0xFF, ...pay];
    const bse = b => { const body = [6, 6, ...new Array(16).fill(1), 0, 0, ...u32(b.length), ...u32(1), ...u32(0), 0, 0, 0, 0, ...b]; return [...u16(0x62), ...u16(0xF007), ...u32(body.length), ...body]; };
    const store = [...bse(blip(0xF01E, 0x6E0, png)), ...bse(blip(0xF01D, 0x46A, jpg))];
    const bsc = [...u16(0x2F), ...u16(0xF001), ...u32(store.length), ...store];
    const dgg = [...u16(0x0F), ...u16(0xF000), ...u32(bsc.length), ...bsc];
    const cut = 8000, first = dgg.slice(0, cut), rest = dgg.slice(cut);
    const rec = (t, d) => [...u16(t), ...u16(d.length), ...d];
    const wb = new Uint8Array([...rec(0x809, [1, 2, 3, 4]), ...rec(0xEB, first), ...rec(0x3C, rest), ...rec(0x0A, [])]);
    const list = _escherBlips(_xlsDrawingGroup(wb));
    const same = (a, b) => a && a.length === b.length && a.every((v, i) => v === b[i]);
    return { n: list.length, t0: list[0] && list[0].type, t1: list[1] && list[1].type, p: same(list[0] && list[0].bytes, png), j: same(list[1] && list[1].bytes, jpg) };
  });
  ok(r.n === 2, 'اكتُشفت صورتان: ' + r.n);
  ok(r.t0 === 'image/png' && r.t1 === 'image/jpeg', 'الأنواع صحيحة: ' + r.t0 + ' / ' + r.t1);
  ok(r.p, 'الـPNG الكبير (مقسوم بين EB وCONTINUE) سليم بايت ببايت');
  ok(r.j, 'الـJPEG سليم');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
