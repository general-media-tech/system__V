// HOME-F21 (seq 2910): بطاقة يوم الموظّف — مبيعات نقطته وأعمدتها وسعر الصرف للقراءة، بلا ربح وبلا تعديل سعر
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  // مبيعات اليوم: ساعتين مختلفتين بنقطته (درعا) + فاتورة لفرع تاني ما لازم تنعدّ
  const at = back => { const d = new Date(); d.setHours(Math.max(0, d.getHours() - back), 1, 0, 0); return d.toISOString(); };
  await H.call('/rest/v1/invoices', [[120, 'daraa', 0], [300, 'daraa', 2], [999, 'haleb', 1]].map(([t, b, k], i) => ({ inv_number: 'T-' + i, customer_name: 'س', total: t, branch_key: b, branch_name: b, sale_type: 'نقدي', created_at: at(k) })));
  for (const [w, h, m] of [[390, 844, true], [1366, 900, false], [320, 640, true]]) {
    const o = await H.open('home.html', { init: H.STAFF_INIT, w, h, mobile: m, wait: 4500 }), pg = o.pg;
    const r = await pg.evaluate(() => { const c = document.querySelector('#today-card'); return { t: c && c.innerText, ro: !!document.querySelector('#today-card [data-fx-ro]'), edit: !!document.querySelector('[data-fx-home-card],#gmt-fx-chip'), over: document.documentElement.scrollWidth - innerWidth, old: document.querySelectorAll('.kpi').length }; });
    ok(r.t && /مبيعات نقطتك اليوم/.test(r.t) && /فواتيرك/.test(r.t) && /أوردرات الشحن/.test(r.t), w + ': البطاقة ظاهرة'); ok(r.ro && /1\$ = [\d.,]+ ل\.س/.test(r.t.replace(/\s+/g, ' ')), w + ': سعر الصرف للقراءة'); ok(!r.edit, w + ': ما في لوحة تعديل سعر'); ok(!/ربح|كلفة/.test(r.t), w + ': بلا أرباح'); ok(!r.old, w + ': بلا بطاقات مكرّرة'); ok(r.over <= 0, w + ': بلا زحلقة');
    ok(/420/.test(r.t) && !/1,?419/.test(r.t), w + ': المجموع لنقطته بس'); const b = await pg.evaluate(() => [...document.querySelectorAll('#today-card .tb s')].filter(x => x.offsetHeight >= 6).length); ok(b === (new Date().getHours() ? 2 : 1), w + ': أعمدة الساعات ' + b);
    if (SHOT) await pg.screenshot({ path: SHOT + '/st' + w + '.png' });
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  const a = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 4000 }); ok(await a.pg.evaluate(() => !document.querySelector('#today-card') && document.querySelectorAll('.kpi').length === 4), 'الأدمن متل ما كان'); await a.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(2); });
