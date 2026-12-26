// CRIT-F15 (المالك ٢٦ ك١): زرّ «دخول الإدارة» ما بيبيّن إلّا على جهاز فات منه أدمن · كبسة مطوّلة على اللوجو بتطلّعه · واسم الأدمن بالنموذج العادي بيدخّله
const H = require('./h.js');
const G = `try{ localStorage.setItem('gmt_whatsnew_seen','999999'); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✔ ' : '✘ ') + m); };
(async () => {
  await H.seed();
  let { browser, pg, errs } = await H.open('home.html', { init: G, w: 390, h: 800, wait: 4000 });
  const n = () => pg.locator('[data-act="admin"]').count();
  ok(await pg.locator('#af').count() === 1 && await n() === 0, '① جهاز جديد: نموذج الدخول بلا زرّ الإدارة');
  await pg.fill('#f-user', 'abc'); const b = await (await pg.$('.auth-hd .logo-b')).boundingBox();
  await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.waitForTimeout(500); await pg.mouse.up(); await pg.waitForTimeout(2200); ok(await n() === 0, '② كبسة عاديّة ما بتطلّعه');
  await pg.mouse.down(); await pg.waitForTimeout(2300); await pg.mouse.up(); ok(await n() === 1 && await pg.inputValue('#f-user') === 'abc', '③ كبسة مطوّلة طلّعته، واللي مكتوب ما راح');
  await pg.reload(); await pg.waitForTimeout(3000); ok(await n() === 0, '④ بعد التحديث رجع مخفي');
  await pg.evaluate(() => localStorage.setItem('gmt_adm_dev', '1')); await pg.reload(); await pg.waitForTimeout(3000); ok(await n() === 1, '⑤ جهاز فات منه أدمن: ظاهر');
  const er = errs.filter(x => !/Failed to load resource/.test(x)); ok(!er.length, 'بلا أخطاء: ' + er.join().slice(0, 200));
  await browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
