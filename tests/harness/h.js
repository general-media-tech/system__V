// harness: يفتح صفحات المشروع الحقيقية في Chromium مقابل قاعدة وهمية محلية (لا يلمس قاعدتك)
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
require(require('path').join(__dirname, '_net_guard.js'));   // لا وصول لأيّ مضيفٍ خارجي (keepalive/beacon لا يعترضها route)
const M = 'http://127.0.0.1:' + (process.env.MOCK_PORT || 8197);
const BASE = 'http://127.0.0.1:' + (process.env.BASE_PORT || 8765) + '/';

async function call(path, data, method = 'POST') {
  const r = await fetch(M + path, { method, headers: { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

async function seed() {
  await call('/__reset', {});
  await call('/__opts', { unique_invoices: true, drop_reply: [], fail_post: [], block_delete: [], reject_cols: [], unique_order_invoice: true, old_rpc_false: false, rls_block: [], no_pos_fn: false, sov: '2003', pos_protected: true, pos_locked: false, pur_guard: !!process.env.GMT_PUR_GUARD, transit_trigger: false, touch_updated: [], pk_unique: [], unique_cols: {}, no_checks: [] });
  await call('/rest/v1/inv_columns', [['haleb', 'حلب'], ['daraa', 'درعا']].map(([k, n], i) => ({ key_name: k, display_name: n, col_type: 'number', include_in_total: true, is_branch: true, show_form: true, show_table: true, sort_order: i })));
  const prods = await call('/rest/v1/products', Array.from({ length: 12 }, (_, i) => ({ name: `كاميرا تجربة ${i}`, barcode: `BC${String(i).padStart(4, '0')}`, price: 100 + i, wholesale_price: 80, cost_price: 60, haleb: 6, daraa: 2, group_name: i % 2 ? 'كاميرات' : 'إضاءة', category: 'تصوير' })));
  await call('/rest/v1/gmt_customers', { name: 'زبون سابق', phone: '0999111222', branch_key: 'haleb', branch_name: 'حلب' });
  await call('/rest/v1/gmt_users', [{ username: 'samer', display_name: 'سامر', branch_key: 'daraa', is_active: true, password_hash: 'MTIzNA==' }]);
  await call('/rest/v1/gmt_settings', { key: 'orders_default_ship_from', value: 'حلب|السريان' });   // كالقاعدة الحقيقية (شُغّل 18 ت1): «الفرع الافتراضي لشركة الشحن»
  await call('/rest/v1/gmt_settings', [{ key: 'orders_default_ship_from_qadmous', value: 'حلب|الفرقان' }, { key: 'orders_default_ship_from_masarat', value: 'حلب|الفرقان' }]);   // (TASK-0159 · شُغّل 25 ت1)
  return { prods };
}

const ADMIN_INIT = `try{ localStorage.setItem('gmt_whatsnew_seen','999999'); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()));
 localStorage.setItem('gmt_session', JSON.stringify({id:1,username:'t',display_name:'فاحص',branch_key:'haleb',branch_name:'حلب'})); localStorage.setItem('gmt_branch','haleb');
 sessionStorage.setItem('gmt_admin_mode','1'); localStorage.setItem('gmt_operator_name','فاحص النظام'); }catch(e){}
 window.print=()=>{}; window.open=()=>null;`;
/* (TASK-0030) gmt_tab_seen: الموظّف «داخل التطبيق» — فتحُ التطبيق من جديد يذهب به إلى نقطة بيعه (يختبره t_users_s_accounts) */
const STAFF_INIT = `try{ localStorage.setItem('gmt_whatsnew_seen','999999'); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()));
 localStorage.setItem('gmt_session', JSON.stringify({id:2,username:'samer',display_name:'سامر',branch_key:'daraa',branch_name:'درعا'})); localStorage.setItem('gmt_branch','daraa');
 sessionStorage.removeItem('gmt_admin_mode'); sessionStorage.setItem('gmt_tab_seen','1'); }catch(e){}
 window.print=()=>{}; window.open=()=>null;`;

async function open(url, { init = ADMIN_INIT, w = 390, h = 800, wait = 4000, mobile = true, autoplay = true, notap = autoplay, sw = false, gate = false, before = null } = {}) {
  /* (seq 558) المتصفّح يسمح بالصوت بلا لمسة افتراضياً ⇒ انترو التتبّع يبدأ وحده كما كان · autoplay:false ⇒ سياسة المتصفّح العادية (شاشة «المس الشاشة») */
  const browser = await chromium.launch(autoplay ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {});
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile && w < 700, hasTouch: mobile && w < 700, serviceWorkers: sw ? 'allow' : 'block', userAgent: process.env.GMT_UA || undefined, deviceScaleFactor: Number(process.env.GMT_DSF) || 1 });   // GMT_UA ⇒ محاكاة هوية موبايل · sw:true ⇒ عامل الخدمة يعمل (t_store_no_device_cache)
  if (before) await before(ctx);   /* اعتراضات خاصّة بالفحص قبل أوّل تحميل */
  const pg = await ctx.newPage(); const errs = []; const reqs = []; const r404 = [];
  pg.on('response', r => { if (r.status() === 404) r404.push(r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120)); });
  pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  pg.on('console', m => { if (m.type() === 'error' && /^Failed to load resource/.test(m.text()) && /\/\/(api\.frankfurter\.dev\/|open\.er-api\.com\/|[a-z]+\.supabase\.co\/functions\/v1\/gmt-tg\/)/.test((m.location() || {}).url || '')) return;   /* أسعار الصرف ووسيط تيليغرام: محجوبين/بلا ضبط ببيئة الاختبار */
    if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await ctx.route('**/*.supabase.co/**', async route => {
    const u = route.request().url(); const i = u.indexOf('/rest/v1/');
    if (/\/functions\/v1\/gmt-tg\//.test(u)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"relay":"not_configured"}' });   // كالواقع: المرحّل غير مضبوط بعد
    if (/\/functions\/v1\/gmt-admin/.test(u)) {   /* (TASK-B0522) دالّة الإدارة على الخادم ⇒ مُحاكاة بالمنطق نفسه فوق القاعدة الوهمية */
      let q = {}; try { q = JSON.parse(route.request().postData() || '{}'); } catch (_) {}
      try { const r = await require('./admin_fn.js')(q); return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.body) }); } catch (e) { return route.fulfill({ status: 500, body: '{}' }); }
    }
    if (i < 0) return route.fulfill({ status: 200, body: '{}' });
    try { const r = await route.fetch({ url: M + u.slice(i) }); await route.fulfill({ response: r }); } catch (e) { try { await route.abort(); } catch (_) {} }
  });
  await ctx.route('https://api.telegram.org/**', r => { reqs.push(r.request().url().slice(0, 80) + ' ' + (r.request().postData() || '').slice(0, 120)); r.fulfill({ status: 200, body: '{"ok":true}' }); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, body: '', headers: { 'Content-Type': 'text/css' } }));
  await ctx.route(/^https:\/\/(?!127)/, r => { const u = r.request().url(); if (/supabase|telegram|fonts\./.test(u)) return r.fallback(); r.fulfill({ status: 404, body: '' }); });
  /* (seq B1321) بوّابة اكتمال المتجر (منتج بلا صور/سعر/مواصفات ما بيبيّن للزبون) — مسكّرة افتراضياً بالاختبارات لأنّ تجهيزاتها مبسّطة · gate:true ⇐ مفعّلة */
  await ctx.addInitScript(init);
  /* نافذة «شو الجديد» بتطلع لأيّ جهاز جديد وبتغطّي اللي تحتها ⇒ مسكّرة بالاختبارات ما عدا اختباراتها هي */
  if (!/t_(wn_|whatsnew|pwa|hints|intro)/.test(process.argv[1] || '')) await ctx.addInitScript("try{ if(!localStorage.getItem('gmt_whatsnew_seen')) localStorage.setItem('gmt_whatsnew_seen','999999'); }catch(_){}");
  if (/t_(wn_|journey)/.test(process.argv[1] || '')) await ctx.addInitScript({ path: require('path').join(__dirname, '../../gmt-whatsnew-old.js') });   /* (CRIT-F06) البنود القديمة صارت بملفّ لحاله — هالاختبارات بتفحصها */
  await ctx.addInitScript("window.GMT_WN_TRY_DAYS = window.GMT_WN_TRY_DAYS || 99999;");   // (B1983) نافذة النقطة الحمرا (٢١ يوم بالإنتاج) مفتوحة بالاختبارات القديمة — t_wn_recent بيفحص الافتراضي
  if (!gate) await ctx.addInitScript("try{localStorage.setItem('gmt_store_gate_off','1')}catch(_){}");   // بعد init (بعض التجهيزات بتعمل localStorage.clear)
  /* (seq 563) انترو التتبّع ينتظر لمسة الزبون في كلّ فتح — الاختبارات القديمة تتخطّاها (notap) · t_intro_gate يختبر اللمسة */
  if (notap) await ctx.addInitScript("try{localStorage.setItem('gmt_intro_notap','1')}catch(_){}");
  await pg.goto(BASE + url, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(wait);
  return { browser, ctx, pg, errs, reqs, r404 };
}
module.exports = { open, seed, call, ADMIN_INIT, STAFF_INIT, BASE, M };
