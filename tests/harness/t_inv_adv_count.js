// (INV-F13) اختبارات عدائية: «جرد نقطة البيع» (pos.html · openStockCount / scSetCount / scCountKey / scFinishAndReport / المسودّة).
// عدّ سالب أو نصّ أو ضخم · استئناف بعد إعادة التحميل (محلّياً ومن الخادم) · مسح المنتج مرّتين (عادي ووضع «كلّ مسحة = قطعة») · إرسال فارغ · إرسال مزدوج · باركود مجهول.
const { H, mkRunner, sleep, dump, prodRow, resetBase, mkProducts } = require('./_inv_adv_lib.js');
const R = mkRunner('t_inv_adv_count');
const ok = R.ok;
(async () => {
  await resetBase();
  const P = await mkProducts(10, i => ({ name: `جرد عدائي ${i}`, barcode: `SC${i}`, daraa: 5 + i, haleb: 3 }));
  const stub = () => { _posSign = async () => ({ name: 'سامر', url: 'https://x/sig.png', at: new Date().toISOString() }); window.sendTelegram = async () => true; try { sendTelegram = async () => true; } catch (_) {} window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m)); };
  const open = async () => {
    const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
    await o.pg.evaluate(stub);
    return o;
  };
  let o = await open(); let pg = o.pg;
  const openSC = async () => { await pg.evaluate(() => { try { localStorage.removeItem('gmt_stockcount_' + branch.key); localStorage.removeItem('gmt_stockcount_wip_' + branch.key); localStorage.setItem('gmt_sc_scan_adds','0'); } catch (_) {} openStockCount(); _scCounts = {}; }); await sleep(1200); };
  const counts = () => pg.evaluate(() => JSON.parse(JSON.stringify(_scCounts)));
  const toasts = () => pg.evaluate(() => { const t = window.__toasts.slice(); window.__toasts = []; return t; });
  const scan = async (code, typed) => { await pg.fill('#sc-search', code); await pg.press('#sc-search', 'Enter'); await sleep(250); if (typed !== undefined) { if (typed === '') await pg.keyboard.press('Enter'); else { await pg.keyboard.type(typed); await pg.keyboard.press('Enter'); } await sleep(250); } };
  await openSC();
  // ① عدّ سالب من الواجهة الحقيقيّة (خانة العدد) ⇒ لا يُسجَّل «مجروداً بصفر»
  await pg.fill('#sc-search', 'SC0'); await pg.press('#sc-search', 'Enter'); await sleep(250);
  await pg.keyboard.type('-3'); await pg.keyboard.press('Enter'); await sleep(300);
  let c = await counts();
  ok(c[P[0].id] === undefined, 'عدّ سالب «-3» من الخانة ⇒ لا يُسجَّل (لا يتحوّل بصمت إلى «جُرد بصفر» فيصير نقصاً كاملاً)', { count: c[P[0].id] });
  // ② نصّ غير رقمي مباشرةً على الدالّة
  await pg.evaluate(id => scSetCount(id, 'abc'), P[1].id); c = await counts();
  ok(c[P[1].id] === undefined, 'مُدخَل «abc» ⇒ لا يُسجَّل صفراً (parseInt(NaN)||0)', { count: c[P[1].id] });
  await pg.evaluate(id => scSetCount(id, '-5'), P[2].id); c = await counts();
  ok(c[P[2].id] === undefined, 'scSetCount(«-5») ⇒ لا يُسجَّل', { count: c[P[2].id] });
  await pg.evaluate(id => scSetCount(id, '12abc'), P[3].id); c = await counts();
  ok(c[P[3].id] === undefined, 'مُدخَل «12abc» لا يُقبل بصمت كـ12', { count: c[P[3].id] });
  await pg.evaluate(id => scSetCount(id, '99999999999999'), P[4].id); c = await counts();
  ok(c[P[4].id] === undefined || c[P[4].id] <= 2147483647, 'عدّ ضخم (١٠¹⁴) ⇒ لا يُقبل فوق حدّ int4', { count: c[P[4].id] });
  // ③ عدّ صفر صريح مسموح (المنتج فعلاً نفد)
  await pg.evaluate(id => scSetCount(id, '0'), P[5].id); c = await counts();
  ok(c[P[5].id] === 0, 'عدّ «0» الصريح مسموح (يُسجَّل صفراً)', c[P[5].id]);
  // ④ مسح المنتج مرّتين (الوضع العاديّ): الثاني لا يُضاعف ولا يستبدل بالمسجّل
  await openSC();
  await scan('SC6', '4'); await scan('SC6'); await pg.keyboard.press('Enter'); await sleep(250);
  c = await counts();
  ok(c[P[6].id] === 4, 'مسح SC6 مرّتين (عدّه 4) ثمّ Enter ⇒ يبقى 4 (لا 8 ولا يعود للمسجّل 11)', { count: c[P[6].id] });
  const rowsN = await pg.evaluate(id => document.querySelectorAll('[data-sc-id="' + id + '"]').length, P[6].id);
  ok(rowsN === 1, 'لا يتكرّر سطر المنتج في القائمة عند المسح الثاني', { rows: rowsN });
  // ⑤ وضع «كلّ مسحة = قطعة»
  await openSC(); await pg.evaluate(() => { document.getElementById('sc-scan-adds').checked = true; });
  await scan('SC7'); await scan('SC7'); await scan('SC7');
  c = await counts();
  ok(c[P[7].id] === 3, 'وضع «كلّ مسحة = قطعة»: ثلاث مسحات لنفس المنتج ⇒ 3', { count: c[P[7].id] });
  // ⑥ باركود مجهول
  await openSC(); await pg.evaluate(() => { window.__toasts = []; });
  await scan('NO-SUCH-CODE-777'); c = await counts(); let tt = await toasts();
  ok(!Object.keys(c).length && tt.some(m => /لا منتج/.test(m)), 'باركود مجهول ⇒ تنبيه «لا منتج» ولا يُسجَّل شيء', { c, tt });
  // ⑦ إرسال جرد فارغ
  await openSC();
  const before = (await dump()).stock_counts || [];
  await pg.evaluate(() => scFinishAndReport()); await sleep(800); tt = await toasts();
  const after = (await dump()).stock_counts || [];
  ok(after.length === before.length && tt.some(m => /لم تجرد/.test(m)), 'إرسال جردٍ فارغ ⇒ تنبيه «لم تجرد أي منتج» ولا سجلّ على الخادم', { added: after.length - before.length, tt });
  // ⑧ استئناف بعد إعادة التحميل (ذاكرة الجهاز)
  await openSC();
  await pg.evaluate(([a, b]) => { scSetCount(a, '9'); scSetCount(b, '0'); }, [P[8].id, P[9].id]);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await sleep(7000);
  await pg.evaluate(stub); await pg.evaluate(() => openStockCount()); await sleep(1500);
  c = await counts();
  ok(c[P[8].id] === 9 && c[P[9].id] === 0, 'إعادة تحميل الصفحة ثمّ فتح الجرد ⇒ العدّان (9 و0) مستعادان — الصفر لا يضيع', c);
  // ⑨ استئناف من الخادم على «جهازٍ آخر» (ذاكرة الجهاز فارغة)
  await pg.evaluate(() => _scWipSave()); await sleep(600);
  const wip = ((await dump()).stock_counts || []).filter(r => r.details && r.details.source === 'pos_wip');
  ok(wip.length === 1 && wip[0].details.counts && wip[0].details.counts[P[8].id] === 9, 'المسودّة تُحفظ على الخادم (pos_wip) بعدّ 9', wip.map(w => w.details.counts));
  await pg.evaluate(() => { localStorage.clear(); _scCounts = {}; });
  await pg.evaluate(() => { window.GMTAsk.confirm = async () => true; openStockCount(); }); await sleep(2500);
  c = await counts();
  ok(c[P[8].id] === 9 && c[P[9].id] === 0, 'جهازٌ آخر (ذاكرة فارغة) يسترجع المسودّة من الخادم: 9 و0', c);
  // ⑩ إرسال مزدوج متزامن
  await openSC();
  await pg.evaluate(([a]) => { scSetCount(a, '2'); }, [P[0].id]);
  const sub0 = ((await dump()).stock_counts || []).filter(r => r.details && r.details.source === 'pos').length;
  await Promise.race([pg.evaluate(() => Promise.all([scFinishAndReport(), scFinishAndReport()])), sleep(30000)]); await sleep(1500);
  const sub1 = ((await dump()).stock_counts || []).filter(r => r.details && r.details.source === 'pos').length;
  ok(sub1 - sub0 === 1, 'ضغطتان متزامنتان على «إرسال للإدارة» ⇒ جردٌ واحدٌ فقط على الخادم', { added: sub1 - sub0 });
  // ⑪ الإرسال لا يغيّر المخزون ولا يُصدر فاتورة
  const d = await dump();
  ok((d.products || []).every(p => p.daraa === 5 + Number(String(p.name).replace(/\D/g, ''))) && !(d.branch_stock_transfers || []).length, 'الإرسال لا يلمس أيّ كمّية ولا يصدر فاتورة نقل');
  const real = o.errs.filter(e => !/favicon|Failed to load resource|status of (400|404|406|409|503)/.test(e));
  ok(!real.length, 'لا أخطاء JS غير متوقَّعة', real.slice(0, 3));
  await o.browser.close();
  R.done();
})().catch(e => { console.error(e); process.exit(2); });
