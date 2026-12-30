// (INV-F42 · المالك 3197) الدرون اللي معها ريموت إلها رقمين: الجسم والريموت. الباقي رقم واحد متل ما كان
const H = require('./h.js'), S = require('../../gmt-serial.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const D = 'الدرونات › درونات', R = x => S.hasRemote({ category: D, name: x });
  ok(['DJI Mini 4K — كومبو قياسي مع ريموت RC-N1', 'DJI Air 3S — Fly More Combo مع ريموت DJI RC 2 (3 بطاريات + حقيبة)', 'DJI Avata — Explorer Combo (نظارة Goggles Integra + RC Motion 2)'].every(R), 'درون مع ريموت ⇒ رقمين');
  ok(!['DJI Mini 3 — الدرون فقط', 'DJI Neo single', 'درون E99 بكاميرا مزدوجة', 'DJI Neo Fly More Combo'].some(R) && !S.hasRemote({ category: 'الدرونات › ملحقات الدرون', name: 'Dji rc ريمونت شاشة' }) && !S.hasRemote({ category: 'الكاميرات', name: 'Canon مع ريموت' }) && !S.hasRemote(null), 'الدرون لحالها، والريموت لحاله، والكاميرا ⇒ رقم واحد');
  await H.seed(); const [P, Q] = await H.call('/rest/v1/products', [{ name: 'DJI Mini 4K — كومبو قياسي مع ريموت RC-N1', barcode: 'DR01', category: D, price: 300, wholesale_price: 250, cost_price: 200, daraa: 5, serial_req: 'serial' }, { name: 'DJI Mini 3 — الدرون فقط', barcode: 'DR02', category: D, price: 300, wholesale_price: 250, cost_price: 200, daraa: 5, serial_req: 'serial' }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 }); pg.on('dialog', d => d.accept());
  await pg.evaluate(([a, b]) => { newInvoice(); addToCartFromDetail(a); addToCartFromDetail(b); saleType = 'نقدي'; const n = document.getElementById('custName'); if (n) n.value = 'زبون درون'; renderCart(); posSerialOpen(String(a)); }, [P.id, Q.id]);
  const put = v => pg.evaluate(v => { const i = [...document.querySelectorAll('.gmtask-ov input')].pop(); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('.gmtask-b.pri')].pop().click(); }, v);
  await pg.fill('#ps-in', '1581FBODY0001'); await pg.press('#ps-in', 'Enter'); await pg.waitForSelector('.gmtask-ov input'); if (process.env.SHOT) { await pg.waitForTimeout(400); await pg.screenshot({ path: process.env.SHOT + '/rc.png' }); }
  await put('1581FBODY0001'); await pg.waitForTimeout(400); ok(/رقم الدرون نفسها/.test(await pg.innerText('.gmtask-ov')), 'نفس رقم الدرون ⇒ بينرفض مع السبب');
  await put('5HZREMOTE77'); await pg.waitForTimeout(700); ok(/ريموت: 5HZREMOTE77/.test(await pg.innerText('#ps-list')) && /اكتملت الأرقام/.test(await pg.innerText('#ps-list')), 'رقم الريموت تحت رقم الدرون، وما انعدّ قطعة تانية');
  await pg.evaluate(b => posSerialOpen(String(b)), Q.id); await pg.waitForTimeout(300); await pg.fill('#ps-in', '1581FBODY0002'); await pg.press('#ps-in', 'Enter'); await pg.waitForTimeout(900); ok(!(await pg.$('.gmtask-ov')) && /BODY0002/.test(await pg.innerText('#ps-list')), 'درون بلا ريموت ⇒ ما بيسأل');
  const r = await pg.evaluate(async ([a, b]) => { await posSerialRegister([cart[a], cart[b]].map(c => ({ prod: c.prod, serials: c.serials })), { invoice_id: 1, inv_number: 'T-1' }); return cart[a].serials; }, [P.id, Q.id]);
  const g = await H.call('/rest/v1/gmt_serials?select=code,notes,status', undefined, 'GET'), f = c => g.find(x => x.code === c) || {};
  ok(r[0].rc === '5HZREMOTE77' && f('1581FBODY0001').notes === 'رقم الريموت: 5HZREMOTE77' && f('1581FBODY0001').status === 'sold' && !f('1581FBODY0002').notes && !g.some(x => x.code === '5HZREMOTE77'), 'انحفظ بسجلّ الجهاز نفسه');
  const E = errs.filter(e => !/404|Failed to load/.test(e)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
