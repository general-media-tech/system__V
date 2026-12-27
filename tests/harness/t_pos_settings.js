// POS-F56 (المالك seq 3006): «إعدادات نقطتي» — القفل بينشال وبيرجع لكلّ جهاز، والأغراض اللي مو للبيع بتبيّن لهالنقطة بس
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const pin = "try{localStorage.setItem('gmt_pin_v1',JSON.stringify({'u:2':{salt:'s',hash:'h',done:1,how:'screen',day:'2020-01-01'}}));sessionStorage.setItem('gmt_pin_ok','u:2')}catch(e){}";
  const o = await H.open('pos.html', { init: H.STAFF_INIT + ';' + pin, w: 390, h: 844, mobile: true, wait: 3500 }), pg = o.pg;
  const bk = await pg.evaluate(() => branch.key);
  await pg.route('**/rest/v1/gmt_settings?key=eq.spare_boxes**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ value: JSON.stringify([{ id: 'a', name: 'صندوق عرض', branch: bk, qty: 3 }, { id: 'b', name: 'كرتونة غيري', branch: 'other', qty: 9 }]) }]) }));
  ok(await pg.$('#gmt-posset-menu'), 'الزرّ بقائمة النقطة');
  await pg.evaluate(() => posSettings()); await pg.waitForTimeout(1200);
  const t = await pg.evaluate(() => document.querySelector('[data-ps]').innerText);
  ok(/صندوق عرض/.test(t) && !/كرتونة غيري/.test(t), 'أغراض نقطتي بس'); ok(/بيقفل مع شاشة الجهاز/.test(t), 'حالة القفل الحالية');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-a.png' });
  await pg.click('[data-ps-go="lock"]'); await pg.waitForSelector('#gmt-pin-set [data-s-nolock]', { timeout: 9000 }); await pg.click('[data-s-nolock]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => GMTPinCore.noLock()) && /رجّع القفل/.test(await pg.textContent('#gmt-pin-set')), 'بلا قفل');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-b.png' });
  await pg.evaluate(() => { GMTPinCore.lockNow(); }); await pg.waitForTimeout(800); ok(!await pg.$('#gmt-pin-lock'), 'موقّف ⇒ ما بيقفل');
  await pg.click('[data-s-nolock]'); await pg.waitForTimeout(300); ok(!await pg.evaluate(() => GMTPinCore.noLock()), 'رجع القفل');
  await pg.evaluate(() => { document.querySelector('#gmt-pin-set').remove(); GMTPinCore.lockNow(); }); ok(await pg.waitForSelector('#gmt-pin-lock', { timeout: 12000 }).then(() => 1, () => 0), 'ورجع بيقفل');
  const a = await H.open('home.html', { init: H.ADMIN_INIT, wait: 2000 }); ok(await a.pg.evaluate(() => GMTPinCore.noLock(true) === false && !GMTPinCore.canNoLock()), 'الأدمن ما بينشال قفله');
  console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
