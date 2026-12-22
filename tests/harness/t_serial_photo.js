// (seq 2296) الباركود ما انقرا ⇒ صورة ⇒ قصّ/تجليس (GMTDocScan) ⇒ إعادة قراءة ⇒ ذكاء (gmt-vision) ⇒ أو نقل باليد — ولا شي بينحفظ بلا اختيار
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'كاميرا صورة رقم', barcode: 'PH01', price: 300, wholesale_price: 200, cost_price: 100, daraa: 5, category: 'الكاميرات › كاميرات كانون جديدة', serial_req: 'both' }]);
  const { browser, ctx, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 6000 });
  let ai = [], ans = '{"codes":[]}'; await ctx.route('**/functions/v1/gmt-vision', r => { const b = JSON.parse(r.request().postData() || '{}'); ai.push(b); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ answer: ans }) }); });
  await pg.evaluate(id => { newInvoice(); addToCartFromDetail(id); posSerialOpen(id); }, P.id); await pg.waitForTimeout(500);
  const blank = Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 500; const g = c.getContext('2d'); g.fillStyle = '#334155'; g.fillRect(0, 0, 800, 500); g.fillStyle = '#fff'; g.fillRect(120, 90, 560, 320); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  const shoot = async () => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#ps-lbl')]); await fc.setFiles({ name: 'sn.png', mimeType: 'image/png', buffer: blank }); await pg.waitForSelector('#gmt-serial-pick', { timeout: 40000 }); };
  const list = () => pg.evaluate(() => (cart[Object.keys(cart)[0]].serials || []).map(x => x.code));
  await shoot();
  ok(await pg.evaluate(() => ['img', 'crop', 'ai', 'type'].every(k => !!document.querySelector('#gmt-serial-pick [data-serial-' + k + ']'))), 'صورة ما فيها رقم مقروء ⇒ الصورة قدّامك + قصّ + ذكاء + نقل باليد');
  await pg.waitForTimeout(300); await pg.screenshot({ path: '/tmp/claude-0/s/484964160170/scratchpad/serial_photo.png' });
  await pg.click('[data-serial-ai]'); await pg.waitForTimeout(1200); ok(ai.length === 1 && ai[0].image.length > 200 && /ما قدر/.test(await pg.innerText('[data-serial-say]')), 'الذكاء ما قدر ⇒ بيقول ويترك الباقي متاح');
  ans = 'x {"codes":["S/N: TSTAI00123"]}'; await pg.click('[data-serial-ai]'); await pg.waitForSelector('[data-serial-cand="TSTAI00123"]', { timeout: 5000 });
  ok((await list()).length === 0, 'قراءة الذكاء تنعرض للاختيار وما بتنحفظ لحالها');
  await pg.click('[data-serial-cancel]'); ans = '{"codes":["TSTCROP77"]}'; const n0 = ai.length;
  await shoot(); await pg.click('[data-serial-crop]'); await pg.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.offsetParent && /قصّ وتحسين/.test(b.textContent)), null, { timeout: 15000 }); await pg.waitForTimeout(1500);
  ok(!await pg.$('#gmt-serial-pick'), 'القصّ يفتح الماسح تبع الأوردر نفسه');
  await pg.evaluate(() => [...document.querySelectorAll('button')].find(b => b.offsetParent && /قصّ وتحسين/.test(b.textContent)).click());
  await pg.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.offsetParent && /اعتماد/.test(b.textContent)), null, { timeout: 15000 }); await pg.evaluate(() => [...document.querySelectorAll('button')].find(b => b.offsetParent && /اعتماد/.test(b.textContent)).click());
  await pg.waitForSelector('[data-serial-cand="TSTCROP77"]', { timeout: 45000 }); ok(ai.length === n0 + 1, 'بعد القصّ: قراءة محلّية، وإذا ما لقت ⇒ الذكاء لحاله ⇒ مرشّح');
  await pg.fill('[data-serial-type]', 'SN: TSTHAND55'); await pg.press('[data-serial-type]', 'Enter'); await pg.waitForTimeout(800);
  ok((await list()).join() === 'TSTHAND55' && !await pg.$('#gmt-serial-pick'), 'نقل الرقم باليد ⇒ انضاف للقطعة: ' + (await list()).join());
  const bad = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)); ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
