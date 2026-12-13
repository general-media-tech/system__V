// (ORD-D01 · ORD-B3 · seq A1149 «ادرس تطبيقهم … قسم المال») «حال المال» على بطاقة الأوردر: لم يُحصَّل ⇐ حصّلته الشركة ⇐ استلمناه
// من حالتنا + تتبّع الشركة (carrier_live.cls=got) + مراسلة الفرع (transfer_state=received) — والمدفوع مسبقاً/المرتجع/قبل الشحن بلا شريط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const live = (cls, pv) => ({ cls, provider: pv, level: 3, status: cls === 'got' ? 'تم التسليم' : 'بالطريق', status_at: '01-12-2026 10:00', changed_at: new Date().toISOString(), checked_at: new Date().toISOString(), src: 'cron' });
(async () => {
  await H.seed();
  const base = { phone: '0933000111', product: 'x', qty: 1, price: 60, branch: 'haleb', shipped_at: new Date().toISOString() };
  const rows = await H.call('/rest/v1/gmt_orders', [
    Object.assign({}, base, { name: 'سات بالطريق', status: 'shipped', shipping_company: 'سات', tracking_number: 'SAT1', carrier_live: live('road', 'sat') }),
    Object.assign({}, base, { name: 'سات استلمها', status: 'shipped', shipping_company: 'سات', tracking_number: 'SAT2', carrier_live: live('got', 'sat') }),
    Object.assign({}, base, { name: 'بانتظار التحصيل', status: 'delivered', shipping_company: 'هافال', tracking_number: '7' }),
    Object.assign({}, base, { name: 'تم التحصيل', status: 'completed', shipping_company: 'هافال', tracking_number: '8' }),
    Object.assign({}, base, { name: 'مدفوع مسبقاً', status: 'shipped', shipping_company: 'سات', tracking_number: 'SAT3', collect_amount: 0 }),
    Object.assign({}, base, { name: 'قيد التجهيز', status: 'pending', shipping_company: 'سات' }),
    Object.assign({}, base, { name: 'مرتجع', status: 'returned', shipping_company: 'سات', tracking_number: 'SAT4' }),
    Object.assign({}, base, { name: 'حوالة وصلت', status: 'delivered', shipping_company: 'المفتي', tracking_number: '243311', transfer_state: 'received' }),
  ]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 4500 });
  const r = await pg.evaluate(ids => ids.map(id => { const o = orders.find(x => x.id == id); const d = document.createElement('div'); d.innerHTML = moneyStateHTML(o); const m = d.querySelector('[data-money-state]');
    return { lv: m ? +m.getAttribute('data-money-state') : 0, cur: m ? (m.querySelector('.om-c') || {}).textContent : '', st: moneyStateOf(o) }; }), rows.map(x => x.id));
  ok(r[0].lv === 1 && /لم يُحصَّل/.test(r[0].cur), 'سات بالطريق ⇐ «لم يُحصَّل»');
  ok(r[1].lv === 2 && /حصّلته الشركة/.test(r[1].cur), 'سات: الشركة قالت تسلّمها الزبون ⇐ «حصّلته الشركة» (المال عندهم) قبل ما نأكّد');
  ok(r[2].lv === 2, 'بانتظار التحصيل ⇐ «حصّلته الشركة»');
  ok(r[3].lv === 3 && /استلمناه/.test(r[3].cur), 'تم التحصيل ⇐ «استلمناه»');
  ok(r[7].lv === 3, 'الحوالة وصلت (مراسلة الفرع) ⇐ «استلمناه» حتى قبل زرّ تم التحصيل');
  ok(!r[4].lv && !r[5].lv && !r[6].lv, 'بلا شريط: مدفوع مسبقاً كلّه · قبل الشحن · مرتجع');
  /* البطاقة نفسها بتعرضه */
  await pg.evaluate(() => { try { switchTab('shipped'); } catch (_) {} }); await new Promise(r => setTimeout(r, 600));
  const onCard = await pg.evaluate(id => { const c = document.getElementById('card-' + id); return !!(c && c.querySelector('[data-money-state="1"]')); }, rows[0].id);
  ok(onCard, 'حال المال ظاهر جوّا كبسة «💵 الحوالة» على البطاقة (مو شريط لحاله — A1821)');
  const real = errs.filter(e => !/favicon|404|400|406|status of 503|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
