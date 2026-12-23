// (POS-S01j · A1805/A1806) موازنة السنة بنقطة البيع: ١٢ شهر من statementMonth نفسها · آخر الشهر = أوّل الجاي · مجموع السنة = Σ الأشهر · بلا ربح/كلفة · طباعة ومشاركة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const U = () => require('crypto').randomUUID(), SHOT = process.env.SHOT, Y = new Date(Date.now() + 3 * 36e5).getUTCFullYear(), mo = new Date(Date.now() + 3 * 36e5).getUTCMonth() + 1;
(async () => {
  await H.seed(); const B = 'daraa', d = (y, m, day, t) => y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0') + 'T' + (t || '10:00:00') + '+00:00', P = Y - 1;
  const S = (at, total, o) => Object.assign({ id: U(), inv_number: '80#' + total, branch_key: B, total, paid_amount: total, remaining_amount: 0, payment_status: 'paid', sale_type: total < 0 ? 'مرتجع' : 'نقدي', is_refund: total < 0, customer_name: 'ز', cashier_name: 'سامر', created_at: at }, o);
  const T = (at, type, kind, amount, o) => Object.assign({ id: U(), branch_key: B, type, kind, status: 'received', amount, created_at: at }, o);
  /* السنة الماضية كاملة ⇒ الفحص ما بيتعلّق بتاريخ اليوم · ٣١ ك١ ٢٢:٣٠ عالمي = ١ ك٢ بتوقيت دمشق */
  const I = [S(d(P, 3, 5), 100), S(d(P, 3, 9), -30), S(d(P, 5, 2), 200), S(d(P, 12, 31, '22:30:00'), 50), S(d(P, 7, 1), 999, { customer_name: '[تدريب] x' })];
  await H.call('/rest/v1/invoices', I);
  await H.call('/rest/v1/branch_transfers', [T(d(P, 3, 20), 'remit', 'withdraw', 50), T(d(P, 4, 1), 'expense', null, -4), T(d(P, 5, 20), 'expense', 'commission', -9, { settlement_id: 3 }), T(d(P, 6, 3), 'remit', 'advance', 300)]);
  await H.call('/rest/v1/invoice_commissions', [{ invoice_id: I[2].id, branch_key: B, cashier_name: 'سامر', amount: 13, approved: true, approved_at: d(P, 5, 3), created_at: d(P, 5, 2), paid: false }, { invoice_id: I[0].id, branch_key: B, cashier_name: 'سامر', amount: 9, approved: true, approved_at: d(P, 3, 6), created_at: d(P, 3, 5), paid: true, paid_at: d(P, 5, 20), settlement_id: 3 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const D = await pg.evaluate(async y => { const { R } = await _stmtFetch({ noGoods: true }), a = posYearRows(R, String(y)), b = posYearRows(R, String(y + 1)); return { a, b, box: R.box }; }, P), R = D.a.rows, g = k => R.find(x => x.k === P + '-' + k);
  ok(R[0].k === P + '-03' && R.length === 10, 'بيبلّش من أوّل شهر فيه حركة (آذار) لآخر السنة: ' + R.map(x => x.k.slice(5)).join(' '));
  ok(g('03').inn === 100 && g('03').out === 80 && g('03').close === 20 && g('04').close === 16 && g('05').close === 207 && g('06').close === -93, 'آذار: 100 دخل، 30 مرتجع + 50 للإدارة طلع، بقي 20 ⇐ نيسان 16 ⇐ أيّار 207 ⇐ حزيران بالسالب 93');
  ok(R.every((x, i) => !i || x.open === R[i - 1].close) && D.b.rows[0].open === D.a.T.close, 'آخر كلّ شهر = أوّل اللي بعده، وآخر السنة = أوّل السنة الجاية');
  ok(D.a.ok && D.b.ok && D.a.T.inn === R.reduce((t, x) => t + x.inn, 0) && D.a.T.earned === 22 && D.a.T.got === 9 && D.a.T.left === 13, 'مجموع السنة = مجموع الأشهر · العمولة 22 استحقّ، 9 قبض، 13 باقي');
  ok(g('12').sale === 0 && D.b.rows.find(x => x.k === Y + '-01').sale === 50, 'بيعة ٣١ ك١ الساعة ١:٣٠ بالليل بتوقيت دمشق ⇐ بكانون التاني');
  ok(D.b.rows.length === mo && D.b.T.close === D.box, 'السنة الحالية لحدّ هالشهر بس، وآخرها = الصندوق هلّق: ' + D.box);
  await pg.evaluate(() => openBranchPage('overview')); await pg.waitForTimeout(1500); await pg.click('#bs-year-btn'); await pg.waitForSelector('#pos-year [data-yr="all"]', { timeout: 15000 });
  await pg.click('#pos-year [data-yy="' + P + '"]'); await pg.click('#pos-year [data-yr="' + P + '-06"] summary');
  const t = await pg.evaluate(() => document.querySelector('#pos-year').innerText.replace(/\s+/g, ' '));
  ok(/إلك عند الإدارة 93\.00 \$/.test(t) && !/-93|−93/.test(t) && /حزيران/.test(t), 'الرصيد السالب جملة مفهومة «إلك عند الإدارة»، بلا إشارة ناقص');
  ok(!/ربح|كلفة|تدريب/.test(t) && !/[\u{1F300}-\u{1FAFF}]/u.test(t) && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا ربح ولا كلفة ولا إيموجي ولا تمرير أفقي');
  if (SHOT) await pg.screenshot({ path: SHOT + '/year.png' });
  const pr = await pg.evaluate(async () => { let h = ''; const f = window._posPrintHtml; window._posPrintHtml = _posPrintHtml = x => { h = x; }; document.querySelector('[data-yr-print]').click(); window._posPrintHtml = _posPrintHtml = f; return h; });
  ok(/landscape/.test(pr) && (pr.match(/<tr/g) || []).length === 12 && /توقيع الموظّف/.test(pr) && /للنقطة عند الإدارة/.test(pr) && !/إلك/.test(pr) && !/ربح|كلفة/.test(pr), 'الطباعة: صفحة بالعرض فيها ١٠ أشهر + المجموع + التواقيع');
  if (SHOT) { const q = await pg.context().newPage(); await q.setViewportSize({ width: 1120, height: 760 }); await q.setContent(pr); await q.screenshot({ path: SHOT + '/yearp.png' }); await q.close(); }
  const sh = await pg.evaluate(async () => { let s = null; navigator.share = async x => { s = x; }; document.querySelector('[data-yr-share]').click(); await new Promise(r => setTimeout(r, 200)); return s && s.text; }); ok(sh && /المجموع: دخل 300\.00 \$/.test(sh) && /حزيران/.test(sh), 'المشاركة: نصّ فيه كلّ شهر والمجموع');
  await pg.goBack({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(600); ok(await pg.evaluate(() => !document.getElementById('pos-year') && /pos\.html/.test(location.href)), 'الرجوع بيسكّر النافذة بس');
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR/.test(x)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
