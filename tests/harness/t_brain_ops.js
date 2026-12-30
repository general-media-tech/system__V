/* BRAIN-Y07 — «احكيلي شو صار»: بنك الجمل (كلّ غلطة جديدة ⇐ سطر هون) · البطاقات · الشاشة بتتعبّى · ولا كتابة مال قبل كبسة إنسان */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
global.window = globalThis; require('../../gmt-brain-ops.js'); const O = globalThis.GMTBrainOps; delete globalThis.window;
const R = mkRunner('t_brain_ops'); const ok = R.ok;
const B = [{ key_name: 'haleb', display_name: 'حلب' }, { key_name: 'daraa', display_name: 'درعا' }, { key_name: 'fakhouri', display_name: 'الفاخوري' }];
const line = o => [o.op, o.direction, o.person, o.items, o.product, o.amount, o.branch, o.kind, o.title, o.type, o.cash, o.note, o.currency].filter(x => x !== undefined && x !== '' && x !== null).join(' ');
/* [الجملة، العمليات المنتظرة] — null = مو أمر تسجيل */
const BANK = [
  ['أخدت من أبو فلان 500 دين، وعطيت منهم 100 لدرعا، ودفعت 50 من دين سامر', 'debt.new i_owe ابو فلان 500 admin|branch.pay 100 daraa|debt.pay i_owe سامر 50'],
  ['سجل سحبت من درعا 100 اله علي هلق', 'branch.withdraw 100 daraa debt'],
  ['سجل انه احنا رجعنا له ال 100 دولار لدرعا', 'branch.pay 100 daraa return'],
  ['انا دفعت دفعه لدرعه', 'branch.pay daraa'],
  ['سحبت من درعا ٢٠٠', 'branch.withdraw 200 daraa'],
  ['سامر دفعلي 30', 'debt.pay owed_to_me سامر 30'],
  ['استلفت من محمود 1000', 'debt.new i_owe محمود 1000 admin'],
  ['دين على أبو علي 75', 'debt.new owed_to_me ابو علي 75'],
  ['سلفت خالد مية', 'debt.new owed_to_me خالد 100 admin'],
  ['لمحمود عندي 200 سجلها دين', 'debt.new i_owe محمود 200'],
  ['محمود إله عندي 45', 'debt.new i_owe محمود 45'],
  ['إلي عند رامي 60', 'debt.new owed_to_me رامي 60'],
  ['دفعت 25 أجار توصيل', 'expense 25 general اجار توصيل'],
  ['مصروف 40 كهربا لفرع الفاخوري', 'expense 40 fakhouri branch كهربا'],
  ['سجل مسحوبات 60 بنزين', 'expense 60 drawing بنزين'],
  ['صرفت 50000 ليرة على الضيافة', 'expense 50000 general الضيافة syp'],
  ['استلمت 40 من دين خالد', 'debt.pay owed_to_me خالد 40'],
  ['دفعت لمحمود 300 من الدين', 'debt.pay i_owe محمود 300'],
  ['عطيت سامر 90 دين', 'debt.new owed_to_me سامر 90 admin'],
  ['دفعت عمولة 80 لدرعا', 'branch.pay 80 daraa commission'],
  ['دفعت لأبو فلان 100', 'ask.paid ابو فلان 100'],
  ['دفعت للمورد 500', 'supplier.pay'],
  ['دفعت 100 دولار لأبو علي', 'ask.paid ابو علي 100'],
  ['دفعت لسامر عمولته 20', 'commission'],
  /* (BRAIN-Y08) «مين أعطى مين» بلهجتنا */
  ['سامر رجعلي 100', 'debt.pay owed_to_me سامر 100'],
  ['رجّع لي خالد 50 من دينه', 'debt.pay owed_to_me خالد 50'],
  ['رجعت لمحمود 200 من دينه', 'debt.pay i_owe محمود 200'],
  ['قبضت من سامر 50 من حسابو', 'debt.pay owed_to_me سامر 50'],
  ['دفعت لمحمود من دينو 40', 'debt.pay i_owe محمود 40'],
  ['سامر سدد كامل دينه', 'debt.pay owed_to_me سامر'],
  ['اعطاني أبو علي 300 سلفة', 'debt.new i_owe ابو علي 300 admin'],
  ['عطاني محمود 100 دين', 'debt.new i_owe محمود 100 admin'],
  ['احمد داينني 40', 'debt.new i_owe احمد 40 admin'],
  ['تداينت من احمد 40', 'debt.new i_owe احمد 40 admin'],
  ['داينت احمد 40', 'debt.new owed_to_me احمد 40 admin'],
  ['اخدت سلفة 500 من رامي', 'debt.new i_owe رامي 500 admin'],
  ['اخد مني رامي 40 دين', 'debt.new owed_to_me رامي 40 admin'],
  ['عطيت ابو احمد خمسين وسجلها عليه', 'debt.new owed_to_me ابو احمد 50 admin'],
  ['سجل على خالد 70', 'debt.new owed_to_me خالد 70'],
  ['سجل لمحمود 70 عليي', 'debt.new i_owe محمود 70'],
  ['صار إلي عند خالد 70', 'debt.new owed_to_me خالد 70'],
  ['سامر صار عليه 25', 'debt.new owed_to_me سامر 25'],
  ['انا مديون لمحمود 90', 'debt.new i_owe محمود 90'],
  ['محمود بدو مني 90', 'debt.new i_owe محمود 90'],
  ['خالد بيطلعلي منه 60', 'debt.new owed_to_me خالد 60'],
  ['دين لأحمد 40', 'debt.new i_owe احمد 40'],
  ['درعا حولت لي 200', 'branch.withdraw 200 daraa'],
  ['حولي الفاخوري 150', 'branch.withdraw 150 fakhouri'],
  ['استلمت من درعا 75', 'branch.withdraw 75 daraa'],
  ['وصلني من حلب 300', 'branch.withdraw 300 haleb'],
  ['سلفت سامر 20 وأخدت من درعا 50', 'debt.new owed_to_me سامر 20 admin|branch.withdraw 50 daraa'],
  ['طلعت 30 من الصندوق قهوة', 'expense 30 general قهوة'],
  ['حطيت 100 مصروف بنزين', 'expense 100 general بنزين'],
  ['كلفني التوصيل 15', 'expense 15 general التوصيل'],
  ['دفعنا 60 أجار المحل', 'expense 60 general اجار المحل'],
  ['سجل مصروف انترنت 25 بدرعا', 'expense 25 daraa branch انترنت'],
  ['دفعت كهربا الفاخوري 30', 'expense 30 fakhouri branch كهربا'],
  ['اشتريت ضيافة ب 12', 'expense 12 general ضيافة'],
  ['مصروفي اليوم 20 أكل', 'expense 20 drawing اكل'],
  ['صرفت من جيبي 45 على الشحن', 'expense 45 general الشحن (من جيبي)'],
  ['اشتريت كاميرا ب 300', 'purchase'],
  /* بضاعة مو مصاري */
  ['وصلني من حلب 2 بطارية', null], ['سحبت من درعا 3 كاميرات', null], ['سامر رجعلي 2 بطارية', null],
  ['محمود بدو مني 90؟', null], ['طلعت النتيجة 50', null],
  /* (BRAIN-Y10) السعر */
  ['غيّر سعر بطارية LP-E17 لـ 25', 'price بطارية LP-E17 25'],
  ['عدل سعر كانون 250D صار 430', 'price كانون 250D 430'],
  ['سعر كاميرا R50 صار 700 دولار', 'price كاميرا R50 700'],
  ['خلي سعر الفلاش 430 اي اكس 2 = 90', 'price الفلاش 430 اي اكس 2 90'],
  ['سعر الصرف صار 15000', null], ['كم صار سعر R50؟', null],
  /* (BRAIN-Y10) بضاعة عند حدا */
  ['هولدر تلسن عند بلال بكور', 'custody بلال بكور هولدر تلسن loan'],
  ['عطيت سامر الكاميرا إعارة', 'custody سامر الكاميرا loan'],
  ['تركت العدسة وديعة عند خالد', 'custody خالد العدسة consign'],
  ['سلمت محمود 2 بطارية أمانة', 'custody محمود 2 بطارية consign'],
  ['وين الهولدر؟ عند مين', null], ['اعرض البطاريات عند بلال', null], ['بدي فلاش عند الفاخوري', null], ['العدسة عند التصليح', null], ['إلي عند رامي 60', 'debt.new owed_to_me رامي 60'],
  ['كم دين سامر؟', null], ['كيف بعمل دين', null], ['قديش بصندوق درعا', null], ['انقل 2 بطارية من حلب لدرعا', null], ['بدي كاميرا 250D', null], ['شو سعر عدسة 50 مم', null]
];
(async () => {
  for (const [t, want] of BANK) {
    const got = O.isCommand(t) && O.plan(t, B).ops.map(line).join('|') || null;
    ok(got === want, 'بنك الجمل: ' + t, got);
  }
  ok(O.check({ op: 'debt.new', amount: 5, person: 'x', direction: '' }, B).join() === 'direction', 'دين بلا اتجاه ⇒ ناقص');
  ok(O.check({ op: 'branch.withdraw', branch: 'china' }, B).join() === 'branch' && O.check({ op: 'zzz' }, B).join() === 'op', 'فرع/عملية مو من الكتالوغ ⇒ مرفوض');
  ok(O.check({ op: 'debt.pay', amount: -5, person: 'x' }, B).includes('amount') && O.check({ op: 'debt.new', amount: 5, person: 'x', direction: 'i_owe', currency: 'syp' }, B).includes('currency'), 'مبلغ سالب وليرة بالدين ⇒ مرفوض');

  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا']] });
  await H.call('/rest/v1/gmt_manual_debts', [{ id: 9101, direction: 'i_owe', person_name: 'محمود', amount: 500, settled: false, voided: false, created_at: '2026-01-02T10:00:00Z' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 6000 });
  const writes = [], seen = []; pg.on('request', r => { if (/rest\/v1\/(gmt_manual_debts|gmt_debt_events|gmt_expenses|branch_transfers|gmt_settlements|rpc\/)/.test(r.url()) && !/^(GET|HEAD|OPTIONS)$/.test(r.method()) && !/__probe__/.test(String(r.postData())) && !(/rpc\/gmt_people_op/.test(r.url()) && /"p_op":"list"/.test(String(r.postData()))) && !/rpc\/gmt_tracking_health/.test(r.url())) {   /* فحص gmt-core الذاتي (كمّية 0) مو كتابة */ writes.push(r.method() + ' ' + r.url().split('/v1/')[1].slice(0, 80)); seen.push([pg.url().split('/').pop().slice(0, 60), String(r.postData()).slice(0, 120)]); } });
  await pg.waitForFunction(() => !!(window.GMTBrain && window.GMTAsk && (window.branches || []).length), null, { timeout: 30000 });
  const html = await pg.evaluate(async () => String(await GMTBrain.ask('أخدت من رامي 500 دين، وسحبت من درعا 100، ودفعت لأبو علي 20')));
  ok(/data-bops/.test(html) && /3 عمليات/.test(html), 'العقل بيرجّع ٣ بطاقات: ' + html.replace(/<[^>]+>/g, ' ').slice(0, 90));
  await pg.evaluate(h => { const d = document.createElement('div'); d.id = 'x'; d.style.cssText = 'position:fixed;top:0;left:0;right:0;max-height:100vh;overflow:auto;background:#fff;z-index:2147483647;padding:8px'; d.innerHTML = h; document.body.appendChild(d); }, html);
  await pg.evaluate(() => document.querySelectorAll('#x [data-bop-card]').forEach(c => c.querySelector('select').dispatchEvent(new Event('change', { bubbles: true }))));
  const hrefs = () => pg.$$eval('#x [data-bop-go]', a => a.map(x => decodeURIComponent(x.getAttribute('href') || '')));
  let h = await hrefs();
  ok(/tab=debts&bop=.*"direction":"i_owe".*"cash":"admin"|tab=debts&bop=.*"person":"رامي"/.test(h[0]), 'بطاقة الدين: ' + h[0]);
  ok(/tab=transfers&bop=.*"branch":"daraa"/.test(h[1]), 'بطاقة السحب: ' + h[1]);
  ok(h[2] === '', '«دفعت لفلان» ما بتنفتح قبل ما يختار شو هي');
  await pg.selectOption('#x [data-bop-card="ask.paid"] [data-bk="as"]', 'debt.new');
  h = await hrefs(); ok(/"op":"debt.new".*"person":"ابو علي".*"direction":"owed_to_me"/.test(h[2]), 'بعد الاختيار: ' + h[2]);
  /* (BRAIN-Y08) من لوحة العقل نفسها: التجربة · ✗ · «ما فهمت» · التعلّم من تصحيح الاسم */
  await pg.evaluate(() => { document.getElementById('x').remove(); window.__log = []; const f = window.fetch; window.fetch = function (u, o) { if (/gmt_brain_log/.test(String(u)) && o && o.method === 'POST') window.__log.push(JSON.parse(o.body)); return f.apply(this, arguments); }; localStorage.removeItem('gmt_bop_alias'); });
  const say = async t => { await pg.evaluate(t => { GMTBrain.open(t); }, t); await pg.waitForFunction(t => [...document.querySelectorAll('[data-bop-text]')].some(e => t.indexOf(e.textContent) >= 0 || e.textContent.length > 3), t, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(700); };
  await say('جرّب: أخدت من رامي 500 دين');
  let dry = await pg.evaluate(() => { const L = [...document.querySelectorAll('[data-bops]')].pop(); return L ? { go: !!L.querySelector('[data-bop-go]'), bad: !!L.querySelector('[data-bop-bad]'), t: L.textContent.slice(0, 60) } : null; });
  ok(dry && !dry.go && dry.bad && /وضع التجربة/.test(dry.t), 'وضع التجربة: بطاقة بلا «افتح»', dry);
  await pg.locator('[data-bops] [data-bop-bad]').last().click().catch(e => console.log(e.message.slice(0, 100)));
  ok(await pg.evaluate(() => window.__log.some(r => r.src === 'nf' && /رامي/.test(r.q) && /فهمها غلط/.test(r.answer))), '«✗ غلط» بتنسجّل بقائمة «ما فهمت»');
  await say('اخدت من ابو احمد 30 دين');
  await pg.locator('[data-bops] [data-bk="person"]').last().fill('أحمد الحلبي');
  await pg.evaluate(() => { const a = [...document.querySelectorAll('[data-bop-go]')].pop(); a.addEventListener('click', e => e.preventDefault()); });
  await pg.locator('[data-bops] [data-bop-go]').last().click().catch(e => console.log(e.message.slice(0, 100)));
  ok(await pg.evaluate(() => (JSON.parse(localStorage.getItem('gmt_bop_alias')) || {})['ابو احمد'] === 'أحمد الحلبي'), 'تصحيح الاسم انحفظ');
  await say('دفعت لمحمود من دين 10 من ابو احمد, ابو احمد دفعلي 5');
  ok(await pg.evaluate(() => { const L = [...document.querySelectorAll('[data-bops]')].pop(); return [...L.querySelectorAll('[data-bk="person"]')].some(e => e.value === 'أحمد الحلبي') && /من تصحيحك/.test(L.textContent); }), 'المرّة الجاية بيحطّ الاسم الصحّ ويقول إنّه من تصحيحك');
  await pg.evaluate(() => localStorage.removeItem('gmt_bop_alias'));

  const base = pg.url().split(/admin_pos\.html/)[0];
  const go = async (tab, op) => { await pg.goto(base + 'admin_pos.html?tab=' + tab + '&bop=' + encodeURIComponent(JSON.stringify(op))).catch(() => {}); };
  const val = id => pg.evaluate(id => (document.getElementById(id) || {}).value, id);

  await go('debts', { op: 'debt.new', direction: 'owed_to_me', person: 'رامي', amount: 75 });
  await pg.waitForFunction(() => !!document.getElementById('gd-name'), null, { timeout: 30000 }).catch(() => {});
  ok(await val('gd-name') === 'رامي', 'دين جديد معبّى: ' + await val('gd-name'));
  ok(!/bop=/.test(pg.url()), 'الرابط بينستهلك مرّة');

  await go('debts', { op: 'debt.pay', direction: 'i_owe', person: 'محمود', amount: 300 });
  const vals = () => pg.evaluate(() => { const L = document.querySelectorAll('[data-gmt-modal]'), ov = L[L.length - 1]; return ov ? [...ov.querySelectorAll('input,select,textarea')].map(e => e.value) : []; });
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-gmt-modal] input')].some(e => e.value === '300'), null, { timeout: 30000 }).catch(() => {});
  ok((await vals()).includes('300'), 'دفعة الدين معبّاية: ' + JSON.stringify(await vals()));

  await go('expenses', { op: 'expense', kind: 'branch', branch: 'daraa', title: 'كهربا', amount: 40 });
  await pg.waitForFunction(() => (document.getElementById('exp-amount') || {}).value === '40', null, { timeout: 30000 }).catch(() => {});
  ok(await val('exp-title') === 'كهربا' && await val('exp-amount') === '40' && await val('exp-branch') === 'daraa' && await val('exp-acct') === 'branch', 'المصروف معبّى: ' + [await val('exp-acct'), await val('exp-branch'), await val('exp-title'), await val('exp-amount')].join('|'));

  await go('transfers', { op: 'branch.withdraw', branch: 'daraa', amount: 100 });
  await pg.waitForFunction(() => !!document.getElementById('wd-net'), null, { timeout: 30000 }).catch(() => {});
  const wd = await pg.evaluate(() => ({ net: !!document.getElementById('wd-net'), v: [...document.querySelectorAll('input[type="number"]')].map(e => e.id + '=' + e.value).filter(x => !x.endsWith('=')), url: location.search, gs: !!window.GMTSettlements, bx: !!window.GMTBoxOps, role: !!window.GMTRole }));
  ok(wd.net && wd.v.includes('wd-rec=100.00'), 'نافذة السحب مفتوحة والمبلغ معبّى', wd);

  /* (BRAIN-Y10) «غيّر سعر …» ⇐ صفحة الجرد بتفتح التعديل والسعر الجديد بالخانة */
  const [pr] = await H.call('/rest/v1/products', [{ name: 'بطارية LP-E17 تجريبية', price: 30, wholesale_price: 22, haleb: 3, barcode: 'BOP1' }]);
  await pg.goto(base + 'admin_pos.html').catch(() => {});
  await pg.waitForFunction(() => !!window.GMTBrain && !!window.GMTAsk, null, { timeout: 30000 });
  const ph = await pg.evaluate(async () => String(await GMTBrain.ask('غيّر سعر بطارية LP-E17 لـ 25')));
  await pg.evaluate(h => { const d = document.createElement('div'); d.id = 'x'; d.innerHTML = h; document.body.appendChild(d); }, ph);
  await pg.waitForTimeout(500);
  const link = decodeURIComponent(await pg.evaluate(() => (document.querySelector('#x [data-bop-go]') || { getAttribute: () => '' }).getAttribute('href') || ''));
  ok(link === 'inventory.html?pid=' + pr.id + '&view=edit&bprice=25' && /هلّق 30\$/.test(ph), 'بطاقة السعر: ' + link + ' · ' + ph.replace(/<[^>]+>/g, ' ').slice(0, 120));
  const pw = []; pg.on('request', r => { if (/rest\/v1\/(products|store)/.test(r.url()) && !/^(GET|HEAD|OPTIONS)$/.test(r.method()) && !/__probe__/.test(String(r.postData()))) pw.push(r.method()); });
  await pg.goto(base + link).catch(() => {});
  await pg.waitForFunction(() => (document.querySelector('input[data-f="price"]') || {}).value === '25', null, { timeout: 40000 }).catch(() => {});
  const pv = await pg.evaluate(() => (document.querySelector('input[data-f="price"]') || {}).value);
  ok(pv === '25' && !/bprice/.test(pg.url()), 'السعر الجديد بخانة التعديل: ' + pv);
  ok((await H.call('/__dump', undefined, 'GET')).products.find(x => x.id === pr.id).price === 30 && !pw.length, 'السعر ما تغيّر قبل «حفظ»: ' + pw.join());

  /* (BRAIN-Y10) «… عند بلال» ⇐ صفحة الجرد بتفتح فاتورة التسليم معبّاية */
  const cw = []; pg.on('request', r => { if (/rest\/v1\/(branch_stock_transfers|stock_transfer_items|products|rpc\/)/.test(r.url()) && !/^(GET|HEAD|OPTIONS)$/.test(r.method()) && !/__probe__/.test(String(r.postData()))) cw.push(r.method()); });
  await pg.goto(base + 'inventory.html?bop=' + encodeURIComponent(JSON.stringify({ op: 'custody', kind: 'consign', person: 'بلال بكور', items: 'بطارية' }))).catch(() => {});
  await pg.waitForFunction(() => (document.querySelector('[data-ho-name]') || {}).value === 'بلال بكور', null, { timeout: 45000 }).catch(() => {});
  const ho = await pg.evaluate(() => ['[data-ho-kind]', '[data-ho-name]', '[data-ho-q]'].map(s => (document.querySelector(s) || {}).value));
  ok(ho.join('|') === 'consign|بلال بكور|بطارية' && !cw.length, 'فاتورة التسليم معبّاية بلا أيّ حركة: ' + ho.join('|') + ' ' + cw.join());

  /* (BRAIN-Y10) رسالة شراء أوروبي ملصوقة بالعقل (سطر واحد) ⇐ «قطعة جديدة» بشحنات أوروبا معبّاية */
  await pg.goto(base + 'admin_pos.html').catch(() => {});
  await pg.waitForFunction(() => !!window.GMTBrain && !!window.GMTAsk, null, { timeout: 30000 });
  const eh = await pg.evaluate(async () => String(await GMTBrain.ask('118,50 € Betrag Käuferschutz Versand Aktionsrabatt Heute 10:00 Automatische Nachricht Details → 110,00 € 5,00 € 6,50 € -3,00 سجل هاد فلاش 00340434100000000001 Testblitz 900')));
  await pg.evaluate(h => { const d = document.createElement('div'); d.id = 'x'; d.innerHTML = h; document.body.appendChild(d); }, eh);
  await pg.waitForTimeout(500);
  const el = await pg.evaluate(() => (document.querySelector('#x [data-bop-go]') || { getAttribute: () => '' }).getAttribute('href') || '');
  ok(/^purchase\.html\?eu=1&bop=/.test(el) && /السعر 110\.00€ · حماية 5\.00€ · شحن 6\.50€ · خصم 3\.00€ · المجموع 118\.50€/.test(eh), 'بطاقة القطعة بأرقامها الصحّ: ' + eh.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 170));
  const ew = []; pg.on('request', r => { if (/rest\/v1\/(gmt_eu_|gmt_parcels|gmt_settings|gmt_purchase|rpc\/)/.test(r.url()) && !/^(GET|HEAD|OPTIONS)$/.test(r.method()) && !/__probe__/.test(String(r.postData()))) if (!/gmt_tracking_health/.test(r.url())) ew.push(r.method() + ' ' + r.url().split('/v1/')[1].slice(0, 40)); });
  await pg.goto(base + el).catch(() => {});
  await pg.waitForFunction(() => (document.querySelector('[data-ef="eur_price"]') || {}).value === '110', null, { timeout: 45000 }).catch(() => {});
  const ev = await pg.evaluate(() => ['eur_price', 'eur_protection', 'eur_shipping', 'eur_discount', 'title', 'tracking'].map(k => (document.querySelector('[data-ef="' + k + '"]') || {}).value));
  ok(ev.slice(0, 4).join('|') === '110|5|6.5|3' && !ew.length, 'خانات القطعة: ' + ev.join('|') + ' ' + ew.join());

  ok(!writes.length, 'ولا كتابة مال: ' + JSON.stringify(seen) + ' ' + writes.join(' | ').slice(0, 200));
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close(); R.done();
})().catch(e => { console.error(e.stack.slice(0, 400)); process.exit(1); });
