// (INV-F39a/b · seq 2173–2176) إدخال أرقام الأجهزة بسطر فاتورة الشراء: لصق ٣ أسطر · Luhn · تكرار · حدّ الكمّية · حفظ بـitems_snapshot
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'كاميرا IMEI', barcode: 'SE-A', price: 100, china: 0, serial_req: 'imei' }, { name: 'حقيبة بلا أرقام', barcode: 'SE-B', price: 5, china: 0 }]);
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'IMP-SE-1', inv_type: 'china', status: 'transit', items_snapshot: [
    { id: A.id, name: A.name, barcode: 'SE-A', qty: 2, unit_price: 50 }, { id: B.id, name: B.name, barcode: 'SE-B', qty: 1, unit_price: 2 }] }]);
  for (const W of [390, 1366]) {
    const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 });
    try {
      await pg.evaluate(() => openInvFromList('981')); await sleep(700);
      const btns = await pg.evaluate(() => [...document.querySelectorAll('[data-ser-open]')].map(b => b.textContent.trim()));
      ok(btns.length === 1 && /0\/2/.test(btns[0]), W + ': الزرّ ظاهر لمنتج serial_req فقط ' + btns.join('|'));
      await pg.evaluate(() => document.querySelector('[data-ser-open]').click()); await sleep(300);
      ok(await pg.evaluate(() => !!document.querySelector('#gmt-serial-entry[data-gmt-modal]')), W + ': النافذة انفتحت');
      const add = async v => { await pg.evaluate(v => { const i = document.querySelector('#gmt-serial-entry [data-se-in]'); i.value = v; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await sleep(350); };
      await add('490154203237518'); await add('490154203237519'); // الثاني Luhn غلط
      let st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent }));
      ok(st.rows === 1 && /IMEI|رقم|⛔/.test(st.msg), W + ': IMEI غلط مرفوض والصحيح انقبل (' + st.rows + ')');
      await add('490154203237518'); st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent }));
      ok(st.rows === 1 && /مكرّر/.test(st.msg), W + ': تكرار بنفس البند مرفوض');
      await add('356938035643809'); await add('353879234252633');
      st = await pg.evaluate(() => ({ rows: document.querySelectorAll('#gmt-serial-entry [data-se-del]').length, msg: document.querySelector('#gmt-serial-entry [data-se-msg]').textContent }));
      ok(st.rows === 2 && /اكتملت/.test(st.msg), W + ': الكمّية ٢ ⇒ ما بيقبل الثالث');
      await pg.evaluate(() => document.querySelector('#gmt-serial-entry [data-se-ok]').click()); await sleep(900);
      const snap = (await H.call('/rest/v1/import_log?id=eq.981&select=items_snapshot', undefined, 'GET'))[0].items_snapshot;
      const a = snap.find(x => x.barcode === 'SE-A') || {};
      ok((a.serials || []).length === 2 && a.serials[0].kind === 'imei', W + ': انحفظ سطر الفاتورة بـserials (٢ IMEI)');
      ok(await pg.evaluate(() => !document.getElementById('gmt-serial-entry')), W + ': النافذة أُغلقت بعد الحفظ');
      ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, W + ': بلا أخطاء JS ' + errs.slice(0, 2));
      await H.call('/rest/v1/import_log?id=eq.981', { items_snapshot: [{ id: A.id, name: A.name, barcode: 'SE-A', qty: 2, unit_price: 50 }, { id: B.id, name: B.name, barcode: 'SE-B', qty: 1, unit_price: 2 }] }, 'PATCH');
    } finally { await browser.close(); }
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
