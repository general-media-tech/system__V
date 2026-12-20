// (ORD-F07c · المالك seq 2092 «إي هلّق») شركات الشحن من ⚙️ إعدادات الأوردرات:
// إضافة شركة ⇒ بتطلع بقوائم الشركة · رابط تتبّع بـ{n} ⇒ زرّ التتبّع بيفتح الشحنة · «إلها حوالة» ⇒ بالفلتر والمراسلة ·
// الحفظ بالقاعدة (gmt_settings.company_profiles) بس اللي تغيّر عن الأصل · الاسم الأصلي ثابت.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await H.seed();
  let { browser, pg } = await H.open('orders.html', { w: 390, h: 844, wait: 4000 });
  await pg.evaluate(() => { localStorage.removeItem('gmt_company_profiles'); window.GMTRole = Object.assign(window.GMTRole || {}, { requireAdmin: async () => true }); });
  await pg.evaluate(() => openOrdersSettings());
  await pg.waitForSelector('#os-cos', { timeout: 8000 });
  ok(true, '⚙️ إعدادات الأوردرات فيها «🚚 شركات الشحن»');
  await pg.click('#os-cos');
  await pg.waitForSelector('#company-profiles [data-cp-add]', { timeout: 8000 });
  const fixed = await pg.evaluate(() => [...document.querySelectorAll('#company-profiles [data-cp-fixed]')].map(x => x.getAttribute('data-cp-fixed')));
  const noName = await pg.evaluate(() => !document.querySelector('#company-profiles [data-cp-name]'));
  ok(fixed.includes('المفتي') && fixed.includes('هافال') && !fixed.includes('شوفير') && noName,
    'الشركات الأصلية بأسماء ثابتة (بلا شوفير) ' + fixed.join('،'));
  // رابط غلط ⇒ رفض
  await pg.evaluate(() => { const r = [...document.querySelectorAll('#company-profiles [data-cp-row]')].find(x => x.querySelector('[data-cp-fixed="هافال"]')); r.querySelector('[data-cp-track]').value = 'haval.example/{n}'; });
  await pg.click('#company-profiles [data-cp-save]'); await sleep(300);
  ok(/https/.test(await pg.evaluate(() => document.getElementById('cp-msg').textContent)), 'رابط بلا https ⇒ ما بينحفظ وبيقول ليش');
  // هافال: رابط + حوالة · شركة جديدة «النجم» بحوالة
  await pg.evaluate(() => {
    const r = [...document.querySelectorAll('#company-profiles [data-cp-row]')].find(x => x.querySelector('[data-cp-fixed="هافال"]'));
    r.querySelector('[data-cp-track]').value = 'https://haval.example/t?no={n}'; r.querySelector('[data-cp-transfer]').checked = true;
  });
  await pg.click('#company-profiles [data-cp-add]');
  await pg.evaluate(() => { const n = [...document.querySelectorAll('#company-profiles [data-cp-name]')].pop(); n.value = 'المفتي'; });
  await pg.click('#company-profiles [data-cp-save]'); await sleep(300);
  ok(/موجود|مكرّر/.test(await pg.evaluate(() => document.getElementById('cp-msg').textContent)), 'اسم شركة أصلية للجديدة ⇒ مرفوض');
  await pg.evaluate(() => { const r = [...document.querySelectorAll('#company-profiles [data-cp-row]')].pop(); r.querySelector('[data-cp-name]').value = 'النجم'; r.querySelector('[data-cp-transfer]').checked = true; });
  await pg.click('#company-profiles [data-cp-save]');
  await sleep(2500);
  const set = (await (await fetch(H.M + '/rest/v1/gmt_settings?key=eq.company_profiles&select=value')).json())[0];
  const saved = set ? JSON.parse(set.value) : [];
  ok(saved.length === 2 && saved.some(x => x.name === 'هافال' && x.transfer && /\{n\}/.test(x.track)) && saved.some(x => x.name === 'النجم' && x.transfer),
    'انحفظ بالقاعدة بس اللي تغيّر (هافال + النجم): ' + JSON.stringify(saved));
  await browser.close();

  // تحميل جديد ⇒ بيسري
  ({ browser, pg } = await H.open('orders.html', { w: 1366, h: 800, wait: 4500 }));
  await pg.evaluate(() => localStorage.setItem('gmt_company_profiles', JSON.stringify([{ name: 'هافال', track: 'https://haval.example/t?no={n}', transfer: true }, { name: 'النجم', track: '', transfer: true }])));
  await pg.reload(); await sleep(4500);
  const st = await pg.evaluate(() => ({
    opts: ['filter-company', 'in-company', 'edit-company', 'ship-company'].map(id => { const s = document.getElementById(id); return s ? [...s.options].map(o => o.value) : null; }),
    tr: TRANSFER_COS.slice(), url: trackUrlFor('هافال', 'H 77'), why: GMTOffices.noTrackingWhy('هافال'), mufti: trackUrlFor('المفتي', '1')
  }));
  ok(st.opts.filter(Boolean).every(o => o.includes('النجم') && o.indexOf('النجم') < (o.indexOf('شوفير') < 0 ? 1e9 : o.indexOf('شوفير'))), '«النجم» بكلّ قوائم الشركة قبل الشوفير');
  ok(st.tr.includes('هافال') && st.tr.includes('النجم') && st.tr.includes('المفتي'), '«إلها حوالة» ⇒ بشركات الحوالة: ' + st.tr.join('،'));
  ok(st.url === 'https://haval.example/t?no=H%2077' && st.why === null, 'هافال صار إلها تتبّع برقم الشحنة: ' + st.url);
  ok(/90\.153/.test(st.mufti || ''), 'المفتي بلا تعديل ⇒ رابطه الأصلي');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
