// (B1712 «خطأ كارثي: بعد فك الفاتورة للتعديل ما طلعت الفروع») قائمتا الفرعين بفاتورة النقل لازم تنعبّى بكلّ مسار فتح:
// استئناف مسوّدة · فتح جديد مع مسوّدة محفوظة · تعديل فاتورة — مو بس openNewStockTransferModal.
const { H, mkRunner, resetBase, mkProducts, transfers } = require('./_inv_adv_lib.js');
const R = mkRunner('t_st_branch_fill'); const ok = R.ok;
(async () => {
  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا'], ['hny', 'هاني']] });
  const P = await mkProducts(3, { haleb: 10, daraa: 2, hny: 4, in_transit: {} });
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5500 });
  await pg.waitForFunction(() => !!window.GMTStock && typeof stResumeDraft === 'function' && Array.isArray(allProducts) && allProducts.length >= 3, null, { timeout: 20000 });
  await pg.evaluate(() => { window.showToast = () => {}; window.GMTAsk.confirm = async () => true; window.GMTAsk.alert = async () => true; });
  const sel = () => pg.evaluate(() => [document.getElementById('st-from-select').value, document.getElementById('st-to-select').value, document.getElementById('st-from-select').options.length]);
  const pid = P[0].id;
  /* ١) استئناف مسوّدة على صفحة ما انفتحت فيها نافذة النقل أبداً (القوائم فاضية) */
  await pg.evaluate((pid) => { localStorage.setItem(ST_DRAFT_KEY, JSON.stringify({ at: Date.now(), state: { fromBranch: 'haleb', toBranch: 'daraa', items: { [pid]: { id: pid, name: 'x', qty: 1, unit_cost: 1, sale_price: 2, maxAvail: 5 } } } })); stResumeDraft(); }, pid);
  let s = await sel(); ok(s[0] === 'haleb' && s[1] === 'daraa' && s[2] >= 3, 'استئناف مسوّدة: الفرعين ظاهرين بالقائمتين ' + JSON.stringify(s));
  /* ٢) فتح «جديدة» مع مسوّدة محفوظة ⇒ بعد الموافقة بيرجع الفرعين */
  await pg.evaluate(() => { document.getElementById('st-from-select').innerHTML = '<option value="">— اختر —</option>'; document.getElementById('st-to-select').innerHTML = '<option value="">— اختر —</option>'; openNewStockTransferModal(); });
  await pg.waitForTimeout(600); s = await sel(); ok(s[0] === 'haleb' && s[1] === 'daraa', 'فتح جديد مع مسوّدة: الفرعين انرجعوا ' + JSON.stringify(s));
  /* ٣) فرع مو بالقائمة (مخفيّ) ما بيختفي بصمت */
  await pg.evaluate(() => { stFillBranchSelects('ghost_branch', 'haleb'); });
  s = await sel(); ok(s[0] === 'ghost_branch', 'فرع خارج القائمة بيضلّ ظاهر (مو «— اختر —»)');
  /* ٤) الحفظ ما بيرفض بسبب «اختر الفرع» */
  const msg = await pg.evaluate(async () => { const t = []; window.showToast = (m) => t.push(String(m)); stFillBranchSelects('haleb', 'daraa'); stState.fromBranch = 'haleb'; stState.toBranch = 'daraa'; document.getElementById('st-creator-name').value = 'فاحص'; await saveStockTransfer(); return t.join(' | '); });
  ok(!/اختر الفرع/.test(msg), 'الحفظ ما رفض بسبب الفروع: ' + msg.slice(0, 80));
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء JS: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close(); R.done && R.done();
})().catch(e => { console.error(e); process.exit(1); });
