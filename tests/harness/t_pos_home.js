/* POS-F30c (المالك seq 2447/2457): «صفحتي» — أوردرات الفرع المعلّقة، كلّ الأدوات، والبيع بكبسة · ومعاينة ملفّ الفاتورة كاملة. */
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); n++; if (!c) f++; };
const ago = d => new Date(Date.now() - d * 864e5 - 6e5).toISOString();
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_orders', [
    { name: 'وصلت وواقفة', product: 'Canon 50mm', price: 100, status: 'shipped', branch: 'درعا', shipped_at: ago(6), created_at: ago(7), carrier_live: { cls: 'branch', changed_at: ago(4) } },
    { name: 'جديد', product: 'مايك', price: 40, status: 'pending', branch: 'درعا', created_at: ago(1) },
    { name: 'لفرع تاني', product: 'x', price: 1, status: 'pending', branch: 'حلب', created_at: ago(1) },
    { name: 'خالص', product: 'x', price: 1, status: 'completed', branch: 'درعا', created_at: ago(9) },
    { name: 'مرتجع استلمناه', product: 'x', price: 1, status: 'returned', branch: 'درعا', created_at: ago(9), return_info: { stage: 'received' } },
    { name: 'محذوف', product: 'x', price: 1, status: 'pending', branch: 'درعا', created_at: ago(9), is_deleted: true }]);
  await Promise.all([[390, 844, true], [1366, 850, false]].map(async ([w, h, mobile]) => {
    const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w, h, mobile, wait: 6000 }), T = w + 'px: ';
    if (mobile) await pg.click('#hdr-more-btn'); await pg.click('#pos-home-btn'); await pg.waitForSelector('[data-ph-ord]', { timeout: 10000 }).catch(() => {}); await pg.waitForSelector('[data-ph="box"]', { timeout: 10000 }).catch(() => {});
    const s = await pg.evaluate(() => ({ ords: [...document.querySelectorAll('[data-ph-ord]')].map(x => x.innerText.replace(/\s+/g, ' ')), hot: document.querySelectorAll('.ph-ord.hot').length, nums: document.querySelectorAll('button.ph-num').length, over: document.documentElement.scrollWidth <= innerWidth + 1,
      tools: [...document.querySelectorAll('.ph-tool')].map(x => x.innerText.trim()), menu: [...document.querySelectorAll('#hdr-more-menu .hdr-more-item')].filter(e => !e.matches('.pos-home-go,.pos-side-pin') && e.style.display !== 'none').length, y: Math.round(document.getElementById('ph-nums').getBoundingClientRect().bottom) }));
    ok(s.ords.length === 2 && /وصلت وواقفة.*وصلت مدينة الزبون من 4 أيام/.test(s.ords[0]) && /جديد.*بالتجهيز/.test(s.ords[1]) && s.hot === 1, T + 'أوردرات فرعه المعلّقة بس، والواقفة أوّلاً: ' + JSON.stringify(s.ords));
    ok(s.nums === 3 && s.y < h && s.over, T + 'الأرقام التلاتة بأوّل الشاشة بلا نزول');
    ok(s.tools.length === s.menu && ['عرض سعر', 'زبون طلب شي ما عنّا', 'جرد المخزون', 'كشفي', 'عقل النظام', 'طباعة باركود', 'الأوردرات'].every(k => s.tools.some(x => x.includes(k))), T + 'كلّ أدوات القائمة موجودة بصفحته (' + s.tools.length + '/' + s.menu + ')');
    await pg.evaluate(() => { window.__sc = 0; window.openStockCount = () => { window.__sc++; }; [...document.querySelectorAll('.ph-tool')].find(x => /جرد المخزون/.test(x.innerText)).click(); }); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => window.__sc === 1), T + 'كبسة الأداة بتفتحها فعلاً');
    await pg.evaluate(() => openBranchPage('home')); await pg.waitForTimeout(400); await pg.evaluate(() => document.querySelector('.ph-hi .btn').click()); await pg.waitForTimeout(200);
    ok(await pg.evaluate(() => document.getElementById('v-products').getClientRects().length > 0), T + '«ابدأ البيع» ⇐ المنتجات فوراً');
    /* طلب زبون لشي ما عنّا: من «لا توجد نتائج» بكلمة البحث ⇒ بينحفظ باسم الفرع */
    await pg.evaluate(() => { const s = document.getElementById('searchInput'); s.value = 'عدسة سوني 85'; renderProds(); }); await pg.waitForTimeout(200); await pg.click('#pos-unmet-go'); await pg.waitForSelector('#um-t', { timeout: 5000 });
    ok(await pg.evaluate(() => document.getElementById('um-t').value === 'عدسة سوني 85'), T + '«لا توجد نتائج» ⇐ تسجيل الطلب وكلمة البحث جاهزة');
    await pg.evaluate(() => { window.__um = null; const o = GMTOpLog.log; GMTOpLog.log = x => { if (x.action === 'unmet_demand') window.__um = x; return o.call(GMTOpLog, x); }; [...document.querySelectorAll('button')].find(b => /سجّل الطلب/.test(b.textContent)).click(); }); await pg.waitForTimeout(400);
    ok(await pg.evaluate(() => window.__um && window.__um.entityName === 'عدسة سوني 85' && window.__um.newValue.branch === branch.key), T + 'وصل للإدارة باسم الصنف والفرع');
    await pg.evaluate(() => { const m = document.getElementById('gmt-unmet'); if (m && m._gmtClose) m._gmtClose(); const s = document.getElementById('searchInput'); s.value = ''; renderProds(); });
    await pg.evaluate(() => openInvoiceProfile()); await pg.waitForTimeout(1800);
    const v = await pg.evaluate(() => { const fr = document.querySelector('[data-preview]').getBoundingClientRect(), w = document.querySelector('[data-pv-wrap]').getBoundingClientRect(), c = document.querySelector('#gmt-invoice-profile-modal section').getBoundingClientRect(); return { full: fr.width <= w.width + 1 && fr.left >= w.left - 1, h: Math.round(fr.height), mid: Math.abs((c.left + c.right) / 2 - innerWidth / 2) < 12, me: /سامر/.test(document.querySelector('[data-preview]').contentDocument.body.innerText) }; });
    ok(v.full && v.mid, T + 'معاينة الفاتورة كاملة مو مقصوصة، والنافذة بالنصّ ' + JSON.stringify(v)); ok(v.me, T + 'اسم المستخدم بيبيّن على الفاتورة');
    await pg.click('[data-pv-wrap]'); await pg.waitForTimeout(200); ok(await pg.evaluate(() => document.querySelector('[data-preview]').getBoundingClientRect().width > 780), T + 'كبسة ⇐ حجمها الحقيقي');
    const real = errs.filter(x => !/Failed to load|status of|Blocked script execution/.test(x)); ok(!real.length, T + 'بلا أخطاء ' + JSON.stringify(real.slice(0, 2)));
    await browser.close();
  }));
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
