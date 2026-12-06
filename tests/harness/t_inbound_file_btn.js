// (🐞 المالك seq A1388 «حط ايصال الشحن بالاوردرات مو شغال») — زرّ «📷 حطّ إيصال الشحن» على شحنة جاية بلا رقم:
//  الجذر: القراءة الكاملة (باركود + نصّ الفرع + تحميل المكتبة) بلا إشارة — عالموبايل ٢٢ث+ أو بتعلق ⇐ «ما صار شي»
//  ① إشارة فورية «📷 عم إقرا…» ② القارئ علق ⇐ بعد المهلة بتنفتح الخانة فاضية (اكتب الرقم) والرقم بينحفظ
//  ③ الباركود طلع بسرعة ⇐ الخانة بتنفتح فوراً بالرقم بلا ما تستنّى باقي القراءة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_shipments', [
    { ref_type: 'inbound', ref_id: 'in-btn-1', sender_name: 'أبو علي', reason: 'sent', dest_branch: 'haleb', voided: false },
    { ref_type: 'inbound', ref_id: 'in-btn-2', sender_name: 'أبو خالد', reason: 'sent', dest_branch: 'homs', voided: false }]);
  const { browser, pg, errs, ctx } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await ctx.route('**/storage/v1/object/po-docs/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"x"}' }));
  await pg.evaluate(() => { window.__forms = []; window.__ans = []; window.__toasts = [];
    GMTAsk.form = async (m, o) => { window.__forms.push({ m, at: Date.now(), f: o.fields.map(x => [x.k, x.value]) }); const v = window.__ans.shift(); return v || null; };
    const st = window.showToast; window.showToast = (m, k) => { window.__toasts.push({ m, at: Date.now() }); try { st && st(m, k); } catch (_) {} };
    try { window.__gmtInboundReadMs(1500); } catch (_) {} });
  await pg.evaluate(() => switchTab('inbound')); await sleep(1500);
  const ids = (await get('gmt_shipments', 'ref_type=eq.inbound&select=id,sender_name')).reduce((a, r) => (a[r.sender_name] = r.id, a), {});
  const inp = id => pg.locator('#section-infree [data-free-file="' + id + '"]');
  ok(await inp(ids['أبو علي']).count() === 1, 'الزرّ «📷 حطّ إيصال الشحن» موجود على الشحنة اللي بلا رقم');

  /* ② القارئ علق للأبد */
  await pg.evaluate(() => { GMTReceipt.readMufti = () => new Promise(() => {}); window.__ans = [{ company: 'المفتي', number: '53339100000001' }]; window.__forms = []; window.__toasts = []; window.__t0 = Date.now(); });
  await inp(ids['أبو علي']).setInputFiles({ name: 'r.jpg', mimeType: 'image/jpeg', buffer: JPG });
  await sleep(400);
  const early = await pg.evaluate(() => window.__toasts.map(t => t.m));
  ok(early.some(m => /عم إقرا/.test(m)), '① إشارة فورية «📷 عم إقرا رقم الإيصال…»: ' + early.join(' | '));
  await sleep(2600);
  const a = await pg.evaluate(() => ({ forms: window.__forms.map(f => ({ m: f.m, n: (f.f.find(x => x[0] === 'number') || [])[1], dt: f.at - window.__t0 })), toasts: window.__toasts.map(t => t.m) }));
  ok(a.forms.length === 1 && !a.forms[0].n && a.forms[0].dt < 3000 && a.toasts.some(m => /ما قدرت إقرا الرقم بسرعة/.test(m)), '② القارئ علق ⇐ بعد المهلة الخانة انفتحت فاضية + «اكتبه»: ' + JSON.stringify(a.forms));
  await sleep(800);
  let r1 = (await get('gmt_shipments', 'id=eq.' + ids['أبو علي']))[0] || {};
  ok(r1.tracking_number === '53339100000001' && r1.shipping_company === 'المفتي', '② الرقم اللي كتبته انحفظ عالشحنة: ' + r1.tracking_number);

  /* ③ الباركود طلع بسرعة والباقي علق */
  await pg.evaluate(() => { GMTReceipt.readMufti = (f, o) => new Promise(() => { setTimeout(() => o.onTracking && o.onTracking({ status: 'barcode', number: '53339100000002' }), 200); });
    window.__ans = [{ company: 'المفتي', number: '53339100000002' }]; window.__forms = []; window.__toasts = []; window.__t0 = Date.now(); });
  await sleep(300);
  await inp(ids['أبو خالد']).setInputFiles({ name: 'r.jpg', mimeType: 'image/jpeg', buffer: JPG });
  await sleep(1200);
  const b = await pg.evaluate(() => window.__forms.map(f => ({ n: (f.f.find(x => x[0] === 'number') || [])[1], dt: f.at - window.__t0 })));
  ok(b.length === 1 && b[0].n === '53339100000002' && b[0].dt < 1000, '③ رقم الباركود طلع ⇐ الخانة انفتحت فوراً فيه (بلا ما تستنّى الفرع): ' + JSON.stringify(b));
  await sleep(800);
  const r2 = (await get('gmt_shipments', 'id=eq.' + ids['أبو خالد']))[0] || {};
  ok(r2.tracking_number === '53339100000002', '③ انحفظ: ' + r2.tracking_number);

  const e2 = errs.filter(e => !/favicon|404|Failed to load resource|ERR_|503|400/.test(e));
  ok(e2.length === 0, 'بلا أخطاء JS: ' + e2.slice(0, 3).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} · PASS ${pass}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
