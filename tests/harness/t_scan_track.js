// (PUR-F60) ماسح رقم التتبّع: باركود خطّي جنب مربّع مشفّر · رقم مكتوب بلا باركود · رقم تحقّق هرمس — ملصق مصنوع برقم وهمي
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 3000 });
  const r = await o.pg.evaluate(async () => {
    const S = GMTScan, b = '5123456789012'; let c = ''; for (let i = 0; i < 10; i++) if (S.hermesOk(b + i)) c = b + i;
    const wrong = c.slice(0, 5) + (c[5] === '9' ? '8' : '9') + c.slice(6);
    /* ملصق: ITF بعرضين + نصّ */
    const W = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010'], label = (bars, junkFirst) => {
      const k = document.createElement('canvas'); k.width = 1500; k.height = 900; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1500, 900); g.fillStyle = '#000';
      if (bars) { let x = 420, on = 1; const u = 5, put = w => { if (on) g.fillRect(x, 80, w * u, 260); x += w * u; on ^= 1; }; [1, 1, 1, 1].forEach(put); for (let i = 0; i < 14; i += 2) for (let j = 0; j < 5; j++) { put(W[+c[i]][j] === '1' ? 3 : 1); put(W[+c[i + 1]][j] === '1' ? 3 : 1); } [3, 1, 1].forEach(put); }
      else { g.font = '700 46px Arial'; g.fillText('HERMES PAKETSCHEIN', 80, 120); g.fillText('Ihre Auftragsnummer: 246000000453', 80, 560); g.fillText('PaketShop-Nummer: 600000', 80, 640); g.fillText('Sendungs-ID: ' + c, 80, 720); }
      return k; };
    const a = await S.still(label(true), { track: true, known: [] }), t = await S.still(label(false), { track: true, known: [] });
    return { c, a, t, junk: S.junk('1\u0004\u0015$p'), like: [S.trackLike(c), S.trackLike(wrong), S.trackLike('669635'), S.trackLike('1\u0004' + c), S.trackLike('00340434161094042557'), S.trackLike('https://x.de/?id=00340434161094042557')],
      txt: [S.trackFromText('Sendungs-ID: ' + c + '\nAuftragsnummer: 246000000453', []), S.trackFromText('Auftragsnummer: 246000000453\n19.12.2026 15:36:24', []), S.trackFromText('ID ' + wrong, []), S.trackFromText('Nr 003404341610 94042557', ['00340434161094042557'])] };
  });
  ok(r.a && r.a.code === r.c, 'باركود الملصق ⇒ الرقم ' + JSON.stringify(r.a));
  ok(r.t && r.t.code === r.c, 'ملصق بلا باركود ⇒ «Sendungs-ID» مو رقم الطلب ' + JSON.stringify(r.t));
  ok(r.junk && JSON.stringify(r.like) === '[true,false,false,false,true,true]', 'المشفّر والغلط بخانة ورقم المحلّ مرفوضين ' + JSON.stringify(r.like));
  ok(r.txt[0] === r.c && r.txt[1] === '' && r.txt[2] === '' && r.txt[3] === '00340434161094042557', 'النصّ: رقم الشحنة بس ' + JSON.stringify(r.txt));
  await o.browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
