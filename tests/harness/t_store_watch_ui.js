// (STO-D01e · المالك seq 685) «أعلمني عند التوفّر»: شغّال افتراضياً (seq 2926) · الظهور · الطلب · الإلغاء · التسجيل بيكمّل لحاله · رابط الإشعار
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const INIT = `try{ if(!sessionStorage.getItem('t')){ localStorage.clear(); sessionStorage.setItem('t','1'); } localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_store_gate_off','1'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
const U = n => '00000000-0000-4000-8000-00000000000' + n;
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-13T10:00:00Z', categories: [{ id: 'a', name: 'كاميرات', order: 1 }], banners: [], offers: [], branches: [], products: [
    { id: 'out', name: 'عدسة نافدة', price: 90, category_id: 'a', category_ids: ['a'], images: [], inv_id: U(1), options: [{ type: 'المقاس', values: [{ name: '58', inv_id: U(3) }, { name: '67', inv_id: U(4) }] }] }, { id: 'in', name: 'عدسة موجودة', price: 80, category_id: 'a', category_ids: ['a'], images: [], inv_id: U(2) }] }]);
  const o = await H.open('logo.jpg', { init: INIT, w: 390, h: 844, mobile: true, wait: 0 }), pg = o.pg; const calls = []; let reply = { ok: true, on: true };
  await o.ctx.route(/\/products-images\/store\/home\.json/, r => r.fulfill({ status: 404, body: '' }));
  await o.ctx.route(/rpc\/gmt_store_watch_set/, r => { calls.push(r.request().postDataJSON()); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply) }); });
  await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); const up = () => pg.waitForFunction(() => typeof store !== 'undefined' && store.products.length > 1, null, { timeout: 20000 }); await up();
  const stock = () => pg.evaluate(U => { _invMap = { [U[0]]: { q: 0 }, [U[1]]: { q: 4 }, [U[2]]: { q: 0 }, [U[3]]: { q: 0 } }; }, [U(1), U(2), U(3), U(4)]);
  const open = async id => { await stock(); await pg.evaluate(id => { openProductModal(id); pmPaintStock(); }, id); await pg.waitForTimeout(700); };
  const st = () => pg.evaluate(() => { const b = document.getElementById('pm-watch'); return { vis: b.getClientRects().length > 0, on: b.getAttribute('aria-pressed'), t: b.innerText }; });
  ok(await pg.evaluate(() => window.GMT_STORE_WATCH_ON === true && !window.GMTStoreWatch), 'شغّال افتراضياً، والملفّ ما بينزل قبل ما ينفتح منتج نافد');
  await open('in'); ok(!(await st()).vis, 'منتج موجود ⇒ لا زرّ');
  await open('out'); let s = await st(); ok(s.vis && /أعلمني عند التوفّر/.test(s.t), 'منتج نافد ⇒ الزرّ ظاهر'); if (process.env.SHOT) { await pg.waitForTimeout(3500); await pg.screenshot({ path: process.env.SHOT }); }
  await pg.evaluate(() => { window.__op = 0; GMTStoreOnboard.open = () => { window.__op++; }; }); await pg.evaluate(() => document.getElementById('pm-watch').click()); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => window.__op) === 1 && !calls.length, 'غير مسجّل ⇒ نافذة التسجيل، ولا طلب');
  await pg.evaluate(() => { localStorage.setItem('gmt_store_reg', '{"name":"x"}'); localStorage.setItem('gmt_store_push_ep', 'https://fcm.googleapis.com/x'); GMTStoreOnboard.notifState = () => 'on'; window.dispatchEvent(new CustomEvent('gmt-store-coupon', { detail: null })); }); await pg.waitForTimeout(600); s = await st();
  ok(calls.length === 1 && s.on === 'true' && /سنُعلمك/.test(s.t), 'سجّل ⇒ طلبه بيكمّل لحاله');
  const c = calls[0] || {}; ok(c.p_store_id === 'out' && c.p_on === true && c.p_inv.join() === [U(3), U(4)].join() && !JSON.stringify(c).match(/phone/), 'الجسم: كلّ الخيارات، وبلا رقم هاتف');
  await pg.evaluate(() => document.getElementById('pm-watch').click()); await pg.waitForTimeout(500); s = await st(); ok(calls[1] && calls[1].p_on === false && s.on === 'false', 'كبسة تانية ⇒ إلغاء');
  reply = { ok: false, why: 'limit' }; await pg.evaluate(() => document.getElementById('pm-watch').click()); await pg.waitForTimeout(500); ok((await st()).on === 'false' && /الحدّ الأقصى/.test(await pg.evaluate(() => document.body.innerText)), 'الحدّ ⇒ رسالة ولا علامة كاذبة');
  /* «راقب السعر» (سجلّ 745 · 3167) */
  const pw = () => pg.evaluate(() => { const b = document.getElementById('pm-pwatch'); return { vis: b.getClientRects().length > 0, on: b.getAttribute('aria-pressed'), t: b.innerText }; });
  await open('in'); ok(!(await pw()).vis, '«راقب السعر» مطفي لحدّ ما ينركب جدوله'); await pg.evaluate(() => { window.GMT_PRICE_WATCH_ON = true; }); reply = { ok: true, on: true }; const pc = []; await o.ctx.route(/rpc\/gmt_price_watch_set/, r => { pc.push(r.request().postDataJSON()); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply) }); });
  await open('in'); s = await pw(); ok(s.vis && /راقب السعر/.test(s.t) && !(await st()).vis, 'منتج موجود وإله سعر ⇒ «راقب السعر» بس'); const n0 = calls.length; await pg.click('#pm-pwatch'); await pg.waitForTimeout(500); s = await pw();
  ok(pc.length === 1 && calls.length === n0 && pc[0].p_store_id === 'in' && pc[0].p_on === true && s.on === 'true' && /نتابع السعر/.test(s.t), 'الكبسة بتسجّل المتابعة (وما بتلمس طلب التوفّر)'); await pg.click('#pm-pwatch'); await pg.waitForTimeout(500); ok(pc[1].p_on === false && (await pw()).on === 'false', 'وكبسة تانية بتلغي');
  if (process.env.SHOT2) await pg.screenshot({ path: process.env.SHOT2 });
  await pg.goto(H.BASE + 'store.html?product=in&gmt_c=5', { waitUntil: 'domcontentloaded' }); await up(); ok(await pg.waitForFunction(() => String(_pmId) === 'in' && document.getElementById('product-modal').classList.contains('active'), null, { timeout: 9000 }).then(() => true, () => false), 'رابط الإشعار بيفتح المنتج');
  const E = o.errs.filter(x => !/^console: Failed to load|404/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
