// (PRT-F36/F37 · A1946) QR على لصقة الكرتونة بيفتح محتوياتها · والبند اللي تغيّر باركوده بالنظام ما بينطبع بباركوده الميّت
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'فلتر أ', barcode: '6290000000011', price: 5 }, { name: 'بانيل R900 الجديد', barcode: '6290000000028', price: 5 }, { name: 'ستاند ج', barcode: '62900000000355', price: 5 }]);
  const L = (i, bc, q, c, nm) => ({ id: P[i].id, name: nm || P[i].name, barcode: bc || P[i].barcode, qty: q, unit_price: 2, ctn: c, ctn_of: 12 });
  await H.call('/rest/v1/import_log', [{ id: 996, inv_number: 'CN-2026-0996', inv_type: 'china', status: 'transit', items_snapshot: [L(0, '', 3, 1), L(1, '9378706924137', 2, 11, 'E900-3 قديم'), L(2, '', 4, 11), { name: 'منتج مو معرّف', barcode: '6299999999999', qty: 1, unit_price: 1, ctn: 12, ctn_of: 12 }, { id: P[0].id, name: 'فلتر أ', barcode: P[0].barcode, qty: 7, unit_price: 1, ctn: 'مختلطة (3+5)' }] }]);
  const { browser, pg, errs } = await H.open('purchase.html?open=996&ctn=11', { init: H.ADMIN_INIT, w: 390, h: 800, mobile: true, wait: 6000 });
  try {
    await pg.waitForSelector('[data-ctn-row]', { timeout: 15000 });
    const v = await pg.evaluate(() => { const m = document.getElementById('pur-ctn'); return { n: m.querySelectorAll('[data-ctn-row]').length, s: m.querySelector('[data-ctn-sum]').textContent, t: m.innerText, ov: document.documentElement.scrollWidth - innerWidth }; });
    ok(v.n === 2 && /2 بند · 6 قطعة/.test(v.s) && /كرتونة 11\/12/.test(v.t) && /CN-2026-0996/.test(v.t) && !/\$/.test(v.t) && /6290000000028/.test(v.t) && !/9378706924137/.test(v.t), 'رابط الكرتونة بيفتح محتوياتها (١١ مو ١) بلا أسعار: ' + v.s);
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '_ctn.png' });
    await pg.evaluate(() => [...document.querySelectorAll('#pur-ctn button')].find(b => /باركودات هالكرتونة/.test(b.textContent)).click()); await sleep(700);
    const q = await pg.evaluate(() => [...document.querySelectorAll('button')].filter(b => /اطبع الباركود الحاليّ|اطبع الباقي بلاهم/.test(b.textContent) && b.offsetParent).length && document.body.innerText);
    ok(q && /1 بند باركودهم القديم/.test(q) && /بانيل R900 الجديد \(6290000000028\)/.test(q), 'باركود تغيّر ⇒ سؤال باسم المنتج الحاليّ وباركوده');
    const click = t => pg.evaluate(t => [...document.querySelectorAll('button')].find(b => b.textContent.includes(t) && b.offsetParent).click(), t);
    await click('اطبع الباقي بلاهم'); await pg.waitForSelector('#gmt-pm [data-go]', { timeout: 15000 }); await sleep(600);
    ok(/4 ملصقاً من 1/.test(await pg.innerText('#gmt-pm')) || await pg.evaluate(() => (document.querySelector('#gmt-pm [data-qty]') || {}).value === '4'), '«الباقي بلاهم» ⇒ بس ٤ لصقات من الكرتونة ١١');
    await pg.evaluate(() => { document.getElementById('gmt-pm')._gmtClose(); printBarcodesRoll(); }); await sleep(600); await click('اطبع الباركود الحاليّ'); await pg.waitForSelector('#gmt-pm [data-uk]', { timeout: 15000 }); await sleep(800);
    const r = await pg.evaluate(async () => {
      const B = _bcItems(), it = B.items.find(x => x.old), Q = GMTPrint.queue, out = { bc: it.barcode, old: it.old, unk: B.unknown.map(x => x.name), heads: [] };
      const j = Q.add({ kind: 'label', items: B.items.map(x => ({ name: x.name, barcode: x.barcode, qty: x.qty, grp: x.group, gl: x.gl })), cfg: { w: 40, h: 30, dens: 12, name: true, code: true } }); out.kept = Q.get ? Q.get(j.id).items.every(x => x.gl) : Q.list()[0].items.every(x => x.gl);
      for (const [w, h] of [[40, 30], [50, 30], [40, 20], [30, 20]]) { const cv = GMTPhomemo.renderHead('كرتونة 11/12', '6 باركود', { w, h }, await GMTPhomemo.qrOf('https://general-media-tech.github.io/system__V/purchase.html?open=996&ctn=11')); out.heads.push(w + 'x' + h + ':' + (await Q.readable(cv)).text.split('?')[1]); if (w === 40 && h === 30) out.png = cv.toDataURL(); }
      return out; });
    if (process.env.SHOT) require('fs').writeFileSync(process.env.SHOT + '_head.png', Buffer.from(r.png.split(',')[1], 'base64'));
    ok(r.bc === '6290000000028' && r.old === '9378706924137', 'بيطبع باركود النظام مو القديم');
    ok(r.unk.join() === 'منتج مو معرّف' && r.kept, 'بند بلا منتج بينخبَّر عنه · ورابط الكرتونة بيضلّ بالمهمّة المحفوظة');
    ok(r.heads[0] === '40x30:open=996&ctn=11' && r.heads[1] === '50x30:open=996&ctn=11', 'QR لصقة الكرتونة بينقرا وبيودّي عالكرتونة الصحّ: ' + r.heads.join(' · '));
    await pg.evaluate(() => { document.getElementById('gmt-pm')._gmtClose(); openCarton('مختلطة (3+5)'); }); await sleep(400); await click('باركودات هالكرتونة'); await pg.waitForSelector('#gmt-pm [data-go]', { timeout: 8000 }); await sleep(500);
    const mx = await pg.evaluate(async () => { const x = _bcItems().items.find(i => i.qty === 7), cv = GMTPhomemo.renderHead(x.group, '7 باركود', { w: 40, h: 30 }, await GMTPhomemo.qrOf(x.gl)); return { q: (document.querySelector('#gmt-pm [data-qty]') || {}).value, u: new URL((await GMTPrint.queue.readable(cv)).text).searchParams.get('ctn') }; });
    ok(mx.q === '7' && mx.u === 'مختلطة (3+5)', 'كرتونة اسمها نصّ «مختلطة (…)»: الطباعة والـQR شغّالين: ' + JSON.stringify(mx));
    const js = errs.filter(e => !/favicon|ERR_|Failed to load resource|404/i.test(e)); ok(!js.length, 'بلا أخطاء JS ' + js.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 300)); process.exit(1); });
