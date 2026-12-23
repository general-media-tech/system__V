// (POS-F46) تاريخ أيّ حركة مال بينحفظ بيوم دمشق مو بيوم الجهاز ولا غرينتش — فحص ثابت + حيّ (جهاز بأميركا · الساعة 1 بعد نصّ الليل بدمشق)
const H = require('./h.js'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..') + '/';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const bad = []; for (const f of fs.readdirSync(R).filter(f => /\.html$|^gmt-.*\.js$/.test(f) && !/whatsnew|^(test_|index_old)/.test(f))) fs.readFileSync(R + f, 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/\b(transfer_date|received_at|paid_at|at)\s*:\s*([^,}]{0,90})/g)) if (/new Date\([^)]*(?:getTimezoneOffset|\))/.test(m[2]) && /slice\(0, ?10\)/.test(m[2]) && !/GMTClock|DAM|10800000|\+ ?3/.test(m[2])) bad.push(f + ':' + (i + 1)); });
  console.log('   مواقع: ' + bad.join(' · ')); ok(!bad.filter(b => /^(admin_pos|orders)\.html|^gmt-staff/.test(b)).length, 'الإدارة والأوردرات والتسويات: ولا تاريخ حركة على ساعة الجهاز');
  const gu = fs.readFileSync(R + 'guarantee.html', 'utf8'), LD = eval((/const localDay = (d => [^;]+);/.exec(gu) || [])[1] || '0');
  const mid = new Date('2026-12-23T22:30:00Z'); mid.getTimezoneOffset = () => -180;   /* ١:٣٠ بعد نصّ الليل بدمشق */
  ok(LD && LD(mid) === '2026-12-24' && (gu.match(/localDay\(now\)/g) || []).length === 2 && !/toISOString\(\)\.split/.test(gu), 'الكفالة: تاريخ التفعيل بعد نصّ الليل = يوم الزبون مو مبارح');
  await H.seed(); const { browser, pg } = await H.open('admin_pos.html', { wait: 3500, init: H.ADMIN_INIT });
  const c = await pg.context().newCDPSession(pg); await c.send('Emulation.setTimezoneOverride', { timezoneId: 'America/New_York' });
  const r = await pg.evaluate(async () => { const T = Date.parse('2026-12-23T22:30:00Z'), RD = Date; window.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } }; GMTClock.offset = 0; let got = null; const f = window.sb; window.sb = sb = async (m, p, b) => { if (m === 'POST' && /branch_transfers/.test(p)) { got = b; return [b]; } return f(m, p, b); };
    allInvoices.push({ id: 'dd1', inv_number: 'DD1', branch_key: 'haleb', total: 10, paid_amount: 10, remaining_amount: 0 }); await recordInvoiceCollection('dd1', 'haleb'); window.Date = RD; return { d: (Array.isArray(got) ? got[0] : got || {}).transfer_date }; });
  ok(r.d === '2026-12-24', 'جهاز بنيويورك والساعة ١:٣٠ بدمشق ⇒ التاريخ ٢٤ مو ٢٣: ' + JSON.stringify(r));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
