// (بروفة راس السنة · seq 2590) إقفال السنة: أوّل يوم بالسنة ⇒ ما في زرّ إقفال للسنة الجديدة، وفي زرّ للسنة الماضية · ٣١/١٢ بينفتح · تحديث اللقطة بيحفظ القديمة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/inv_columns', [{ key_name: 'tst', display_name: 'ت', col_type: 'number', include_in_total: true, is_branch: false }]).catch(() => {});
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 4500, w: 390, h: 844 });
  const rows = async () => (await H.call('/__dump', undefined, 'GET')).gmt_fiscal_years || [];
  const show = async (day, sales) => { await pg.evaluate(([day, sales]) => { GMTClock.today = () => day; window.__inv = [{ id: 1, inv_number: 1, total: sales, paid_amount: sales, created_at: '2026-06-01T10:00:00Z' }];
    GMTBooks.open(() => ({ invoices: window.__inv, expenses: [], purchases: [] }), { year: +day.slice(0, 4) }); }, [day, sales]); await pg.waitForSelector('[data-bk-tab="close"]', { timeout: 10000 }); await pg.click('[data-bk-tab="close"]'); };
  const has = q => pg.evaluate(q => !!document.querySelector('#gmt-books ' + q), q), yes = async () => { await pg.waitForSelector('.gmtask-ov button', { timeout: 5000 }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(700); };
  await show('2026-12-30', 100); ok(!(await has('[data-bk-close]')) && await has('[data-bk-early]'), '٣٠/١٢: الإقفال لسّا مسكّر، ومكتوب إيمتى بيفتح');
  await show('2027-01-01', 100); ok(!(await has('[data-bk-close]')) && await has('[data-bk-goyear="2026"]'), '١/١/٢٠٢٧: ما في زرّ «اقفل ٢٠٢٧»، وفي «روح لإقفال ٢٠٢٦»');
  await pg.click('[data-bk-goyear]'); ok(await has('[data-bk-close]'), 'بيروح لسنة ٢٠٢٦ وزرّ الإقفال فيها'); await pg.click('[data-bk-close]'); await yes();
  let R = await rows(); ok(R.length === 1 && Number(R[0].year) === 2026 && R[0].snapshot.summary.sales === 100, 'انقفلت ٢٠٢٦ وحدها: ' + R.map(x => x.year));
  ok(!(await has('[data-bk-redo]')), 'الأرقام ما تغيّرت ⇒ بلا زرّ تحديث');
  await show('2027-01-02', 150); await pg.click('[data-bk-tab="close"]'); await pg.selectOption('[data-bk-year]', '2026'); ok(await has('[data-bk-drift]') && await has('[data-bk-redo]'), 'بيعة انضافت بعد الإقفال ⇒ بيطلع الفرق وزرّ التحديث');
  await pg.click('[data-bk-redo]'); await yes(); R = await rows();
  ok(R.length === 1 && R[0].snapshot.summary.sales === 150 && R[0].snapshot.before.length === 1 && R[0].snapshot.before[0].summary.sales === 100, 'تحدّثت اللقطة لـ١٥٠، والأولى (١٠٠) محفوظة جوّاها');
  await show('2027-03-01', 170); await pg.selectOption('[data-bk-year]', '2026'); ok(await has('[data-bk-drift]') && !(await has('[data-bk-redo]')), 'بعد كانون التاني ⇒ بيبيّن الفرق بس، بلا تحديث');
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
