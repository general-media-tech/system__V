// (POS-F30b · POS-F30e · seq 2447) السلّة: أزرار الكمية غير أزرار السعر · العمولة والمجموع بيلحقوا الكمية · ما بتزيد عن الموجود
// المصاريف: الموظّف بيشوف شو صار بمصروفه (ناطر/وافقت/ملغي) — بلا خسارة التالف (بسعر الشراء) ولا مصاريف الإدارة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SHOT = process.env.SHOT, at = h => new Date(Date.now() - h * 36e5).toISOString();
(async () => {
  await H.seed(); const B = 'daraa';
  const [P] = await H.call('/rest/v1/products', [{ name: 'بطارية LP-E17', barcode: 'CE1', price: 25, wholesale_price: 20, daraa: 3 }]);
  const X = (title, o) => Object.assign({ branch_key: B, title, amount: 5, currency: 'usd', approved: false, voided: false, kind: 'تشغيلي', requested_by: 'سامر', note: '', created_at: at(5) }, o);
  await H.call('/rest/v1/gmt_expenses', [X('أجرة نقل'), X('قرطاسية', { approved: true }), X('ضيافة', { approved: true, note: 'دفعتها الإدارة — لم تُخصم من الصندوق' }), X('مصروف غلط', { voided: true, void_reason: 'مكرّر' }),
    X('خسارة تالف — كاميرا', { category: 'خسائر', amount: 777 }), X('راتب إداري', { approved: true, requested_by: null, amount: 888 }), X('دفعة شراء', { approved: true, note: '[PO:1]', amount: 999 })]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(id => { addToCartFromDetail(id); goTo('v-cart'); }, P.id); await pg.waitForSelector('#cart-qinput-' + CSS_(P.id));
  const st = () => pg.evaluate(id => ({ q: cart[id].qty, p: cart[id].price, i: document.getElementById('cart-qinput-' + id).value, sum: document.getElementById('cart-ptotal-' + id).textContent, c: document.getElementById('cart-hint-' + id).textContent.trim(), t: document.getElementById('cartTotal').textContent, b: (document.querySelector('[data-card-qty="' + id + '"]') || {}).textContent, l: [...document.querySelectorAll('.pr2 .pt-sb')].map(b => b.getAttribute('aria-label')) }), P.id);
  let s = await st(); const c1 = parseFloat(s.c.replace(/[^\d.]/g, ''));
  ok(s.q === 1 && s.sum === '' && c1 > 0 && s.l.join() === 'نقّص قطعة,زيد قطعة,خفض السعر,رفع السعر', 'قطعة وحدة · أزرار الكمية وأزرار السعر منفصلين: ' + s.l);
  await pg.click('.pt-qs .pt-sb:last-child'); await pg.click('.pt-qs .pt-sb:last-child'); s = await st();
  ok(s.q === 3 && s.i === '3' && s.p === 25 && s.t === '75.00' && /3 × \$25\.00 = \$75\.00/.test(s.sum) && s.b === '×3', 'كبستين + بالكمية ⇒ 3 قطع والسعر ما تغيّر، المجموع والشارة لحقوا: ' + JSON.stringify([s.q, s.p, s.sum, s.b]));
  ok(Math.abs(parseFloat(s.c.replace(/[^\d.]/g, '')) - c1 * 3) < 0.011, 'العمولة تحت القطعة لحقت الكمية: ' + s.c);
  await pg.click('.pt-qs .pt-sb:last-child'); s = await st(); ok(s.q === 3 && /الموجود بفرعك 3 قطع بس/.test(await pg.evaluate(() => document.getElementById('toast-wrap').innerText)), 'الرابعة ⇒ «الموجود بفرعك 3 قطع بس»');
  await pg.fill('.pt-qs .num-input', '9'); await pg.evaluate(() => document.activeElement.blur()); s = await st(); ok(s.q === 3 && s.i === '3', 'كتب 9 بإيده ⇒ الخانة بترجع للموجود (3)، ما بتضلّ مكتوبة 9');
  if (SHOT) await pg.screenshot({ path: SHOT + '/cartn.png' });
  await pg.click('.pt-qs .pt-sb:first-child'); await pg.click('.pt-qs .pt-sb:first-child'); await pg.click('.pt-qs .pt-sb:first-child'); s = await st(); ok(s.q === 1, 'ناقص عند قطعة وحدة ⇒ ما بتنشال بالغلط');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير أفقي');
  await pg.evaluate(() => { goTo('v-products'); openExpenseRequest(); }); await pg.waitForSelector('#ex-list [data-ex-st]', { timeout: 10000 });
  const L = await pg.evaluate(() => [...document.querySelectorAll('#ex-list [data-ex-st]')].map(e => e.dataset.exSt + ':' + e.innerText.replace(/\s+/g, ' ')));
  ok(L.length === 4 && /^wait/.test(L[0]) && L.some(x => /^ok/.test(x) && /انخصم من صندوقك/.test(x)) && L.some(x => /الإدارة دفعته/.test(x)) && L.some(x => /^void/.test(x) && /مكرّر/.test(x)), 'الموظّف بيشوف شو صار بكلّ مصروف: ' + L.join(' | '));
  ok(!/777|888|999/.test(L.join()), 'خسارة التالف (بسعر الشراء) ومصاريف الإدارة ودفعات الشراء ⇒ ما بتبيّن للموظّف');
  const ch = await pg.evaluate(() => { const b = document.querySelector('#ex-prev [data-ex-t]'); b.click(); return [b.textContent, document.getElementById('ex-title').value]; }); ok(ch[0] && ch[0] === ch[1], 'كبسة على بند سابق ⇒ بينكتب لحاله: ' + ch[0]);
  if (SHOT) await pg.screenshot({ path: SHOT + '/expn.png' });
  await pg.fill('#ex-amount', '4'); await pg.selectOption('#ex-cur', 'usd'); await pg.click('#ex-save'); await pg.waitForFunction(() => document.querySelectorAll('#ex-list [data-ex-st="wait"]').length === 2, null, { timeout: 8000 }).catch(() => {});
  const e = ((await H.call('/__dump', undefined, 'GET')).gmt_expenses || []).filter(x => Number(x.amount) === 4); ok(e.length === 1 && e[0].approved === false && e[0].currency === 'usd', 'الإرسال متل قبل: ناطر موافقة، وما بينخصم');
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR/.test(x)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
function CSS_(x) { return String(x).replace(/^(\d)/, '\\3$1 '); }
