// (seq 2740–2742) «منوين مصدر شراؤه» من الفواتير · الذكاء ما ردّ ⇐ مو خطأ حرج · اللي جاوبه الذكاء بينحفظ وتاني مرّة بلا رصيد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [st] = await H.call('/rest/v1/products', [{ name: 'Stand 205 cm ستاند', barcode: 'ST205', price: 10, alt_names: 'STAND FOR Ring Light، ستاند رينغ لايت', group_name: 'ستاندات وترايبود', haleb: 2 }, { name: 'Canon EOS 250D', barcode: 'C250', price: 650, haleb: 2 }]);
  await H.call('/rest/v1/import_log', [
    { inv_number: 'PO-2026-0024', supplier: 'شركة مدى', status: 'arrived', inv_date: '2026-10-02', items_snapshot: [{ id: st.id, qty: 10, unit_price: 2 }] },
    { inv_number: 'PO-2026-0031', supplier: 'شركة مدى', status: 'arrived', inv_date: '2026-10-20', items_snapshot: [{ id: st.id, qty: 5, unit_price: 2 }] },
    { inv_number: 'PO-2026-0099', supplier: 'مورّد تاني', status: 'arrived', items_snapshot: [{ id: 'xxx', qty: 5, unit_price: 9 }] }]);
  let calls = [], reply = () => ({ status: 200, body: { answer: 'جواب' } });
  const open = async (init, page) => {
    const o = await H.open(page || 'orders.html', { init, w: 430, h: 900, wait: 4000 });
    await o.ctx.route('**/functions/v1/gmt-brain*', async r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) {} calls.push(b); const x = reply(b); await r.fulfill({ status: x.status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(x.body) }); });
    await o.pg.evaluate(() => GMTBrain.open()); await o.pg.waitForSelector('#gb-in', { timeout: 8000 });
    o.ask = async q => { calls = []; await o.pg.fill('#gb-in', q); const n = await o.pg.evaluate(() => document.querySelectorAll('#gb-log > div').length); await o.pg.press('#gb-in', 'Enter');
      await o.pg.waitForFunction(n => { const m = document.querySelectorAll('#gb-log > div'); return m.length >= n + 2 && !/جارٍ التفكير/.test(m[m.length - 1].innerText); }, n, { timeout: 25000 });
      return { t: await o.pg.evaluate(() => { const m = document.querySelectorAll('#gb-log > div'); return m[m.length - 1].innerText; }), n: calls.length }; };
    return o;
  };
  const A = await open(H.ADMIN_INIT);
  console.log('① من وين شريناه');
  let a = await A.ask('منوين مصدر شراؤه هاد ؟ STAND FOR Ring Light');
  ok(/شركة مدى/.test(a.t) && /15 قطعة بـ2 فواتير/.test(a.t) && /PO-2026-0024/.test(a.t) && /\$2/.test(a.t) && a.n === 0, 'سؤال المالك نفسه: المورّد والفواتير والسعر بلا ذكاء ⇒ ' + a.t.slice(0, 120).replace(/\n/g, ' '));
  ok(!/مورّد تاني/.test(a.t), 'ما خلط فاتورة منتج تاني');
  const rl = q => A.pg.evaluate(q => { const s = GMTBrainRouter.rules(q, [{ q: 'ستاند 205', slots: { intent: 'stock', product: 'stand 205', terms: ['stand', '205'], raw: [] } }]); return s.intent + '|' + (s.product || ''); }, q);
  const T = [['من وين اشتريناه', 'source|stand 205'], ['من مين جبنا 250d', 'source|250d'], ['مين مورد 250d', 'source|250d'], ['250d من وين جايبينها', 'source|250d'], ['مصدر شراء 250d', 'source|250d'],
    ['كم 250d عنا', 'stock|250d'], ['بكم اشترينا 250d', 'average|250d'], ['نواقص المورد هاني', 'shortage|'], ['من وين بضيف منتج', 'where|'], ['وين وصل أوردر 0999111222', 'order|']];
  const bad = []; for (const [q, w] of T) { const g = await rl(q); if (w.endsWith('|') ? !g.startsWith(w) : g !== w) bad.push(q + ' ⇒ ' + g); } ok(!bad.length, 'النيّات (' + T.length + '): ' + (bad.join(' · ') || 'كلّها صحّ'));
  a = await A.ask('من وين شرينا 250d'); ok(/ما إلو ولا فاتورة شراء/.test(a.t) && a.n === 0, 'بلا فاتورة ⇐ بيقولها بصراحة');

  console.log('② الذكاء مشغول');
  reply = () => ({ status: 200, body: { busy: true, error: 'الذكاء ما ردّ' } });
  a = await A.ask('شو سياسة تنظيف المحلّ'); ok(/مشغول|بعد شوي|ما ردّ|جرّب/.test(a.t) && !/undefined|ردّ فارغ/.test(a.t), 'رسالة واضحة: ' + a.t.slice(0, 80).replace(/\n/g, ' '));

  console.log('③ بيتعلّم');
  const isU = b => b.mode === 'understand';
  reply = b => ({ status: 200, body: { answer: isU(b) ? '{"intent":"stock","product":"250d","terms":["250d"],"confidence":0.9,"followUp":false}' : 'شرح' } });
  await A.pg.evaluate(() => GMTBrainRouter._reset());
  const Q = 'خبرني هالكاميرا المنيحة تبع كانون شو وضعها بالشركة';
  a = await A.ask(Q); ok(a.n === 1 && /250D/.test(a.t), 'أوّل مرّة: الذكاء فهم والنظام جاوب');
  reply = b => ({ status: 200, body: { answer: isU(b) ? '{"intent":"unknown","confidence":0.1}' : 'لتغيير حجم الخطّ: افتح الإعدادات ثمّ المظهر واختر الحجم المناسب.' } });
  const G = 'شو سياسة ترتيب الرفوف بالمحلّ'; a = await A.ask(G); const first = a.t; ok(a.n >= 1 && /حجم الخطّ/.test(a.t), 'سؤال شرح: الذكاء جاوب');
  await sleep(600); const D = (await H.call('/__dump', undefined, 'GET')).gmt_brain_answers || [];
  ok(D.filter(x => /^~s~/.test(x.q_norm)).length === 1 && D.filter(x => /^~k~admin~/.test(x.q_norm)).length === 1, 'انحفظوا بجدول الأجوبة المشترك: ' + D.map(x => x.q_norm.slice(0, 12)).join(' · '));
  const B2 = await open(H.ADMIN_INIT, 'inventory.html');
  a = await B2.ask(Q); ok(a.n === 0 && /250D/.test(a.t), 'جهاز تاني · نفس السؤال ⇐ ولا نداء للذكاء');
  a = await B2.ask(G); ok(a.n === 0 && /حجم الخطّ/.test(a.t) && /تعلّمه العقل/.test(a.t), 'والشرح كمان بلا رصيد: ' + a.n + ' ' + a.t.slice(0, 200).replace(/\n/g, ' '));
  ok(await B2.pg.evaluate(() => !GMTBrain._canLearn('كم 250d عنا', 'عنا 5', { product: '250d', intent: 'stock' }) && !GMTBrain._canLearn('شو سياستنا', 'السعر 5$', null) && !GMTBrain._canLearn('شو سياستنا', 'ما لقيت هالمعلومة', null) && !GMTBrain._canLearn('شو معنى هاد', 'يعني كذا', null) && GMTBrain._canLearn('شو سياسة الإرجاع', 'خلال ٣ أيّام', null)), 'أرقام وأسعار و«ما لقيت» والمتابعة ما بتنحفظ');
  await B2.browser.close();
  const S = await open(H.STAFF_INIT, 'pos.html');
  a = await S.ask('منوين مصدر شراؤه هاد ؟ STAND FOR Ring Light'); ok(!/مدى|PO-2026/.test(a.t), 'الموظّف ما بيشوف المورّد ولا الفواتير: ' + a.t.slice(0, 60).replace(/\n/g, ' '));
  reply = b => ({ status: 200, body: { answer: isU(b) ? '{"intent":"unknown","confidence":0.1}' : 'جواب الموظّف' } });
  a = await S.ask(G); ok(!/حجم الخطّ/.test(a.t), 'جواب اتعلّمه من حساب الإدارة ما بيطلع للموظّف');
  await S.browser.close();
  const er = A.errs.filter(e => !/Failed to load resource|status of|favicon|net::ERR/.test(e)); ok(!er.length, 'لا أخطاء JS ' + er.slice(0, 2).join(' | ')); await A.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
