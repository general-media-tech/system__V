// (ADMIN-F03c) «فوراً + ↶ تراجع ١٠ث» بدل التأكيد للعمليات غير الخطرة القابلة للعكس بلوحة الإدارة:
// إيقاف كود حملة · تعليم كوبون كمستخدَم · حذف كوبون · حذف عرض — + المكوّن GMTUndoCore.act
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const G = (t, q) => H.call('/rest/v1/' + t + '?' + q, undefined, 'GET');
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_coupons', [{ code: 'UNDO-A1', customer_name: 'زبون اصطناعي', discount_type: 'percent', discount_value: 10, is_used: false }, { code: 'UNDO-B2', customer_name: 'زبون اصطناعي', discount_type: 'fixed', discount_value: 5, is_used: false }]);
  await H.call('/rest/v1/gmt_offers', [{ name: 'عرض اصطناعي للتراجع', price: 9 }]);
  await H.call('/rest/v1/gmt_campaign_codes', [{ code: 'UNDOCAMP', active: true, discount_type: 'percent', discount_value: 5 }]);
  const o = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const pg = o.pg;
  let asked = 0;
  await pg.evaluate(() => { window.__asked = 0; const old = GMTAsk.confirm; GMTAsk.confirm = async (...a) => { window.__asked++; return old.apply(GMTAsk, a); }; });
  const bar = () => pg.evaluate(() => { const b = document.querySelector('[data-gmt-undo-bar]'); return b ? { t: b.textContent, btn: (b.querySelector('[data-u]') || {}).textContent } : null; });
  const coupon = async code => (await G('gmt_coupons', 'code=eq.' + code + '&select=*'))[0];
  const cid = (await coupon('UNDO-A1')).id, cid2 = (await coupon('UNDO-B2')).id;
  ok(await pg.evaluate(() => !!(window.GMTUndoCore && GMTUndoCore.act)), 'المكوّن محمّل بلوحة الإدارة وفيه act');
  // ① تعليم كوبون كمستخدَم: فوراً بلا تأكيد ⇒ شريط ⇒ تراجع
  await pg.evaluate(id => markCouponUsed(id), cid); await sleep(800);
  let c = await coupon('UNDO-A1'), b = await bar();
  ok(c.is_used === true && b && /تعليم كوبون/.test(b.t) && /تراجع \(\d+\)/.test(b.btn || ''), 'تعليم كمستخدَم: نُفّذ فوراً + شريط «↶ تراجع (n)»: ' + JSON.stringify(b));
  ok(await pg.evaluate(() => window.__asked) === 0, 'بلا نافذة تأكيد');
  await pg.click('[data-gmt-undo-bar] [data-u]'); await sleep(800);
  c = await coupon('UNDO-A1');
  ok(c.is_used === false && !c.used_at && !(await bar()), 'التراجع رجّع الكوبون غير مستخدَم وأخفى الشريط');
  // ② حذف كوبون ⇒ لقطة ⇒ تراجع بيعيد الصفّ كما كان
  await pg.evaluate(id => deleteCoupon(id), cid2); await sleep(800);
  ok(!(await coupon('UNDO-B2')) && !!(await bar()), 'حذف كوبون: انحذف فوراً + شريط');
  await pg.click('[data-gmt-undo-bar] [data-u]'); await sleep(900);
  c = await coupon('UNDO-B2');
  ok(c && c.id === cid2 && c.discount_type === 'fixed' && Number(c.discount_value) === 5, 'التراجع أعاد الكوبون بنفس المعرّف والقيم');
  // ③ حذف عرض
  const off = (await G('gmt_offers', 'name=eq.' + encodeURIComponent('عرض اصطناعي للتراجع') + '&select=*'))[0];
  await pg.evaluate(id => deleteOffer(id), off.id); await sleep(800);
  ok((await G('gmt_offers', 'id=eq.' + off.id + '&select=id')).length === 0, 'حذف عرض: انحذف فوراً');
  await pg.click('[data-gmt-undo-bar] [data-u]'); await sleep(900);
  ok((await G('gmt_offers', 'id=eq.' + off.id + '&select=id')).length === 1, 'التراجع أعاد العرض');
  // ④ إيقاف كود حملة (فوراً) ⇒ تراجع يرجّعه شغّال · التشغيل بلا شريط
  await pg.evaluate(() => toggleCampaignCode('UNDOCAMP', false)); await sleep(800);
  let cc = (await G('gmt_campaign_codes', 'code=eq.UNDOCAMP&select=active'))[0];
  ok(cc.active === false && !!(await bar()), 'إيقاف الكود: فوراً + شريط');
  await pg.click('[data-gmt-undo-bar] [data-u]'); await sleep(900);
  cc = (await G('gmt_campaign_codes', 'code=eq.UNDOCAMP&select=active'))[0];
  ok(cc.active === true, 'التراجع رجّع الكود شغّال');
  await pg.evaluate(() => toggleCampaignCode('UNDOCAMP', true)); await sleep(700);
  ok(!(await bar()), 'تشغيل الكود بلا شريط (كان بلا تأكيد أصلاً)');
  // ⑤ Ctrl+Z بعد انتهاء الشريط (الخطوة بالكومة) ⇒ تراجع
  await pg.evaluate(id => markCouponUsed(id), cid); await sleep(800);
  await pg.evaluate(() => GMTUndoCore.hideBar());
  await pg.mouse.click(5, 400); await pg.keyboard.press('Control+z'); await sleep(900);
  ok((await coupon('UNDO-A1')).is_used === false, 'Ctrl+Z بعد اختفاء الشريط بيتراجع عن آخر عملية أدمن');
  // ⑥ العدّ التنازلي يخلّص ⇒ الشريط يختفي
  await pg.evaluate(() => { window.__t = GMTUndoCore.act('admin', { label: 'اختبار', run: async () => {}, undo: async () => {} }, { seconds: 2 }); });
  await sleep(500); ok(!!(await bar()), 'الشريط ظاهر أثناء العدّ');
  await sleep(2300); ok(!(await bar()), 'الشريط اختفى بعد ٢ثانية');
  // ⑦ فشل run ⇒ ما بيتسجّل ولا بيطلع شريط
  const r = await pg.evaluate(async () => { try { await GMTUndoCore.act('admin', { label: 'فاشلة', run: async () => { throw new Error('boom'); }, undo: async () => {} }); return 'no-throw'; } catch (e) { return 'threw:' + e.message; } });
  ok(r === 'threw:boom' && !(await bar()), 'فشل التنفيذ ⇒ بيرمي (المستدعي بيعالج) وبلا شريط');
  const real = o.errs.filter(e => !/status of (4\d\d|503)|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' | '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
