/* (BRAIN-F50) امتحان الصيغ: كلّ طلب زبون وكلّ عملية بيحكيها المالك ⇒ 100 صيغة على الأقلّ لازم تنفهم كلّها (brain_patterns.js). */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
global.window = globalThis; require('../../gmt-brain-ops.js'); const O = globalThis.GMTBrainOps; delete globalThis.window;
const BRS = [{ key_name: 'daraa', display_name: 'درعا' }, { key_name: 'fakhouri', display_name: 'الفاخوري' }, { key_name: 'haleb', display_name: 'حلب' }];
const T = mkRunner('t_brain_patterns'), ok = T.ok;
const loose = s => String(s || '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const report = (name, fails, n) => ok(n >= 100 && !fails.length, name + ': ' + (n - fails.length) + '/' + n + (fails.length ? ' · مثلاً: ' + fails.slice(0, 4).join(' ¦ ') : ''));
for (const g of P.ops) {
  const fails = [];
  for (const c of g.list) {
    const o = O.plan(c.q, BRS).ops;
    const hit = O.isCommand(c.q) && o.length === 1 && Object.keys(c.want).every(k => loose(o[0][k]) === loose(c.want[k]));
    if (!hit) fails.push(c.q + ' ⇒ ' + (o[0] ? Object.keys(c.want).filter(k => loose(o[0][k]) !== loose(c.want[k])).map(k => k + '=' + o[0][k]).join(' ') || 'أكتر من عملية' : (O.isCommand(c.q) ? 'ولا عملية' : 'ما انحسبت أمر')));
  }
  report('عملية ' + g.op, fails, g.list.length);
}
{ const f = P.dayList.filter(c => { const o = O.plan(c.q, BRS).ops; return !(O.isCommand(c.q) && o.length === 2 && o.every((x, i) => x.op === 'expense' && x.amount === c.want[i] && x.title)); }).map(c => c.q.replace(/\n/g, ' ⏎ ')); report('يومي بالحكي — مصاريف', f, P.dayList.length); }
{ const day = [['اليوم دفعت 20 مازوت وسحبت من درعا 100 وسامر عطاني 16 دولار من اصل 20 وسجل لدرعا عمولة 15', 'expense:20 branch.withdraw:100 debt.new:16 branch.pay:15'],
    ['خلصنا اليوم هيك صار: مصروف كهربا 30، بلال سدد 50، اخدت من درعا 200، وعبيدة استلف مني 40', 'expense:30 debt.pay:50 branch.withdraw:200 debt.new:40'],
    ['درعا بعتولنا 50.\nرجعنالهم ال100 النقص', 'branch.withdraw:50 branch.pay:100'],
    ['اليوم سحبت من درعا 200 وبلال سدد 50 وسامر استلف مني 10', 'branch.withdraw:200 debt.pay:50 debt.new:10']];
  for (const [q, want] of day) { const got = O.plan(q, BRS).ops.map(o => o.op + ':' + o.amount).join(' '); ok(got === want, 'يومي بالحكي: ' + want + (got === want ? '' : ' ≠ ' + got)); }
  const who = O.plan('مصروف كهربا 30، وعبيدة استلف مني 40، وليد سدد 50', BRS).ops.map(o => o.person || '').join('|'); ok(who === '|عبيدة|وليد', 'أسماء بعد «و» وأسماء أوّلها واو: ' + who); }
const bad = P.notOps.filter(q => O.isCommand(q));
ok(!bad.length, 'ولا سؤال أو طلب زبون طلع عملية (' + P.notOps.length + ')' + (bad.length ? ': ' + bad.slice(0, 4).join(' ¦ ') : ''));
(async () => {
  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا']] });
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  pg.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain._need, null, { timeout: 30000 });
  for (const g of P.needs) {
    const got = await pg.evaluate(l => l.map(c => GMTBrain._need(c.q)), g.list);
    const fails = [];
    g.list.forEach((c, i) => {
      const r = got[i], b = r.budget || {};
      const why = !r.advise ? 'ما انفهم طلب' : !r.groups.some(x => new RegExp(g.re).test(x)) ? 'الصنف غلط' : b.mode !== c.mode || (c.v && (b.mode === 'max' ? b.max : b.target) !== c.v) ? 'السعر: ' + (b.mode || 'ما فهمه') + ' ' + (b.target || b.max || '') : '';
      if (why) fails.push(c.q + ' ⇒ ' + why);
    });
    report('طلب زبون ' + g.cat, fails, g.list.length);
  }
  /* وعيّنة كاملة: الجواب من الجرد مو من الذكاء الخارجي */
  let llm = 0; pg.on('request', r => { if (/functions\/v1\/gmt-brain/.test(r.url())) llm++; });
  const ans = await pg.evaluate(async l => { const out = []; for (const q of l) { try { out.push(/فهمت:|ما قدرت أقرا الجرد/.test(String(await GMTBrain.ask(q)))); } catch (_) { out.push(false); } } return out; }, ['زبونه بدها اضاءه ب 20 دولار', 'بدها ضو ب20', 'زبونة بدها مايك بعشرين دولار', 'بدو ترايبود تحت ال 20 دولار', 'زبون بدو بطاريه بحدود 20']);
  ok(ans.every(Boolean) && !llm, 'الجواب الكامل من الجرد (مو من الذكاء الخارجي): ' + ans.join() + ' · خارجي=' + llm);
  /* استلام الصيانة: الزرّ بيفتح الشاشة وخاناتها معبّاية (الهاتف ما بينحطّ برابط) */
  await pg.evaluate(() => GMTBrain.open('زبون جاب كاميرا كانون للتصليح ما عم تشتغل ورقمه 0900000000'));
  await pg.locator('[data-bop-repair]').first().click({ timeout: 20000 }).catch(() => {});
  await pg.waitForFunction(() => (document.getElementById('ri-device') || {}).value, null, { timeout: 15000 }).catch(() => {});
  const rv = await pg.evaluate(() => ['ri-phone', 'ri-device', 'ri-problem'].map(i => (document.getElementById(i) || {}).value).join('|'));
  ok(rv === '0900000000|كاميرا كانون|ما عم تشتغل', 'استلام الصيانة معبّا: ' + rv);
  /* (6ت) باركود الشركة: صفحة الجرد بتفتح المنتج والخانة معبّاية بلا حفظ · السيريال: الزرّ بيفتح نافذة إضافة الأرقام */
  const pid = String(((await H.call('/rest/v1/products', [{ name: 'فلاش تجربة 430', barcode: 'BAR430', price: 90, group_name: 'فلاشات', haleb: 2 }])) || [])[0].id);
  const wr = []; pg.on('request', r => { if (/rest\/v1\/(products|gmt_serials)/.test(r.url()) && !/^(GET|HEAD|OPTIONS)$/.test(r.method())) wr.push(r.method()); });
  await pg.goto((await pg.evaluate(() => location.origin + location.pathname.replace(/[^/]*$/, ''))) + 'inventory.html?pid=' + pid + '&view=edit&bbar=4960999617947').catch(() => {});
  await pg.waitForFunction(() => (document.querySelector('input[data-f="maker_barcode"]') || {}).value === '4960999617947', null, { timeout: 45000 }).catch(() => {});
  const bv = await pg.evaluate(() => (document.querySelector('input[data-f="maker_barcode"]') || {}).value);
  ok(bv === '4960999617947' && !wr.length, 'باركود الشركة معبّا بلا حفظ: ' + bv + ' ' + wr.join());
  await pg.goto((await pg.evaluate(() => location.origin + location.pathname.replace(/[^/]*$/, ''))) + 'admin_pos.html').catch(() => {});
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.open && window.GMTAsk, null, { timeout: 30000 });
  await pg.evaluate(() => GMTBrain.open('سجل السيريال 53350000000000 لفلاش تجربة 430'));
  await pg.locator('[data-bop-serial]').first().click({ timeout: 60000 }).catch(() => {});
  /* النافذة بتسأل «أيّ رقم؟» لتأكيد رقم طويل أرقام بس ⇒ منتأكّد إنّو وصلها وما انحفظ شي لحاله */
  await pg.waitForFunction(() => document.body.innerText.indexOf('أيّ رقم؟') >= 0, null, { timeout: 60000 }).catch(() => {});   /* تحت تشغيل متوازي الملفّ بيتأخّر */
  const sv = await pg.evaluate(() => /أيّ رقم؟[\s\S]*53350000000000/.test(document.body.innerText));
  ok(sv && !wr.length, 'نافذة إضافة الأرقام وصلها السيريال بلا حفظ: ' + sv + ' ' + wr.join());
  await browser.close(); T.done();
})();
