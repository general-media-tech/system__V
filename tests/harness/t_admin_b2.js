// (ADMIN-B2 · seq A1379 «كمل شغلك») احتكاك الأدمن + البوّابات:
//  ① ADMIN-F05: حساب أدمن ⇐ التقرير الأسبوعي وكلمات السرّ بيفتحوا بلا ما ينسأل كلمة السرّ مرّة تانية (متل admin_pos) · الموظّف ⇐ البوّابة باقية
//  ② ADMIN-F03: حذف حساب ⇐ تأكيد واحد (بلا «اكتب اسم المستخدم»)
//  ③ ADMIN-F06: «📍 بلا عنوان (N)» بقائمة العملاء ⇐ بس اللي ما إلهم عنوان
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  for (const pg0 of ['weekly_report.html', 'passwords.html']) {
    let o = await H.open(pg0, { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3500 });
    const a = await o.pg.evaluate(() => ({ gate: !document.getElementById('gate').classList.contains('hide'), app: !document.getElementById('app').classList.contains('hide') }));
    await o.browser.close();
    o = await H.open(pg0, { init: H.STAFF_INIT, w: 390, h: 844, wait: 3500 });
    const s = await o.pg.evaluate(() => ({ gate: !document.getElementById('gate').classList.contains('hide'), app: !document.getElementById('app').classList.contains('hide') }));
    await o.browser.close();
    ok(!a.gate && a.app && s.gate && !s.app, '① ' + pg0 + ': الأدمن بيدخل مباشرة · الموظّف بيضلّ عالبوّابة: ' + JSON.stringify({ a, s }));
  }
  const sec = fs.readFileSync(path.join(__dirname, '../../الأمان_والمستخدمون.html'), 'utf8');
  ok(!/اكتب اسم المستخدم للتأكيد/.test(sec) && /title: 'حذف حساب', danger: true/.test(sec), '② حذف الحساب ⇐ تأكيد واحد (بلا كتابة الاسم)');

  await H.call('/rest/v1/gmt_customers', [{ name: 'زبون بعنوان', phone: '0911000001', address: 'حلب — الفرقان', branch_key: 'haleb' }, { name: 'زبون بلا عنوان', phone: '0911000002', address: '', branch_key: 'haleb' }, { name: 'زبون فاضي', phone: '0911000003', branch_key: 'haleb' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 6000 });
  await pg.evaluate(() => switchTab('customers')).catch(() => {}); await pg.waitForTimeout(1500);
  const chip = await pg.evaluate(() => { const b = [...document.querySelectorAll('#cust-type-flt button')].find(x => /بلا عنوان/.test(x.textContent)); return b ? b.textContent : ''; });
  await pg.evaluate(() => { _custTypeFlt = 'noaddr'; renderCustomers(); }); await pg.waitForTimeout(600);
  const txt = await pg.evaluate(() => document.body.innerText);
  ok(/بلا عنوان \(\d+\)/.test(chip) && /زبون بلا عنوان/.test(txt) && /زبون فاضي/.test(txt) && !/زبون بعنوان/.test(txt), '③ «📍 بلا عنوان (N)» ⇐ بس اللي ما إلهم عنوان: ' + chip);
  /* (ADM-X02) لا توجد استدعاءات نوافذ متصفح أصلية غير fallback المسموح لـGMTAsk. */
  const adminSrc = fs.readFileSync(path.join(__dirname, '../../admin_pos.html'), 'utf8');
  const nativeCalls = adminSrc.split(/\r?\n/).map((line, i) => ({ line: i + 1, text: line }))
    .filter(x => /(?<![.\w])(confirm|prompt|alert)\(/.test(x.text) && !/GMTAsk/.test(x.text));
  ok(nativeCalls.length === 0, 'ADM-X02: استدعاءات confirm/prompt/alert الأصلية غير المسموحة = ' + JSON.stringify(nativeCalls));

  /* (ADM-X03) النطاق الموحّد نفسه المعتمد في t_emoji.js، داخل placeholder/title فقط. */
  const emojiAttr = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{2604}\u{2607}-\u{262F}\u{2638}-\u{27BF}\u{2B50}\u{2B55}\u{2B06}\u{2B07}\u{23F0}\u{23F3}]/u;
  const attrRe = /\b(placeholder|title)\s*=\s*(["'])(.*?)\2/gs;
  const emojiMatches = [];
  for (const match of adminSrc.matchAll(attrRe)) {
    if (emojiAttr.test(match[3])) emojiMatches.push({ attribute: match[1], line: adminSrc.slice(0, match.index).split(/\r?\n/).length, value: match[3] });
  }
  ok(emojiMatches.length === 0, 'ADM-X03: إيموجي داخل placeholder/title = ' + JSON.stringify(emojiMatches));

  const real = errs.filter(e => !/favicon|404|400|406|409|503|Failed to load|Failed to fetch|net::ERR/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
