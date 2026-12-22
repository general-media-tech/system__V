// (19 ك1 · صورة المالك) «كم فلاش ٤٣٠ عنا بالمشتريات؟» ⇐ كان «ما لقيت هالمعلومة بالسياق» ⇒ الآن جواب فوري من الشحنات الأوروبية
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_eu_parcels', [
    { title: 'Canon Speedlite 430EX II', carrier: 'hermes', tracking: 'T1', status: 'arrived', bought_at: '2026-12-04', eur_price: 30 },
    { title: 'Canon Speedlite 430EX II', carrier: 'hermes', tracking: 'T2', status: 'pickup', bought_at: '2026-12-15', eur_price: 30 },
    { title: 'Canon Speedlite 430EX II (جديد)', carrier: 'dhl', tracking: null, status: 'bought', bought_at: '2026-12-19', eur_price: 35 },
    { title: 'DJI Neo 2 Fly More Combo', carrier: 'hermes', tracking: 'T3', status: 'pickup', bought_at: '2026-12-15', eur_price: 260 },
    { title: 'Canon Speedlite 430EX II (ملغى)', carrier: 'other', tracking: null, status: 'cancelled', bought_at: '2026-12-01', eur_price: 30 }]);
  await H.call('/rest/v1/products', [{ name: 'Canon Speedlite 430EX II', barcode: 'SP430', price: 200, group_name: 'فلاشات', alt_names: 'سبيدلايت كانون 430 فلاش كانون', haleb: 1 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4000 });
  const ans = async q => await pg.evaluate(async q => String(await GMTBrain._localAnswer(q) || ''), q);
  const a1 = await ans('كم فلاش ٤٣٠ عنا بالمشتريات ؟');
  ok(/3 قطعة/.test(a1) && /اشتريت 1/.test(a1) && /بنقطة الاستلام 1/.test(a1) && /وصلت 1/.test(a1), 'الصورة بالضبط: ٣ قطع (الملغى مستبعد) بحالاتها ← ' + a1.replace(/<[^>]+>/g, ' ').slice(0, 130));
  ok(/بلا رقم تتبّع/.test(a1), 'الطرد بلا رقم تتبّع معلَّم');
  const a2 = await ans('كم 430 عندنا بالشحنات؟');
  ok(/3 قطعة/.test(a2), 'أرقام لاتينية + «الشحنات» ← نفس العدد');
  const a3 = await ans('كم DJI Neo عنا بالمشتريات؟');
  ok(/1 قطعة/.test(a3), 'منتج تاني ← 1');
  const a4 = await ans('كم فلاش 430 عنا بالمخزون؟');
  ok(!/قطعة بالشحنات الأوروبية/.test(a4), 'سؤال مخزون (بلا مشتريات) ما بيروح لفرع الشحنات');
  const a5 = await ans('كم كاميرا سوني عنا بالمشتريات؟');
  ok(!/قطعة بالشحنات الأوروبية/.test(a5), 'منتج غير موجود بالشحنات ⇒ ما بيخترع رقم');
  const a6 = await ans('كم فلاش ٤٣٠ على الطريق؟');
  ok(/على الطريق/.test(a6) && /2 قطعة/.test(a6) && !/وصلت 1/.test(a6.replace(/ومجموع[^<]*/, '')), '«على الطريق» ⇒ بدون اللي وصل (٢ من ٣) ← ' + a6.replace(/<[^>]+>/g, ' ').slice(0, 150));
  const a7 = await ans('كم سبيدلايت كانون 430 عندنا بالمشتريات؟');
  ok(/3 قطعة/.test(a7), 'اسم بديل عربي (سبيدلايت) من alt_names ⇒ يلاقي الشحنات الإنجليزية ← ' + a7.replace(/<[^>]+>/g, ' ').slice(0, 110));
  const a7b = await ans('كم نيو 2 كومبو عندنا عالطريق');
  ok(/1 قطعة/.test(a7b) && /على الطريق/.test(a7b), '(seq 2204) «نيو 2 كومبو» بحروف عربية ⇐ يلاقي «DJI Neo 2 Fly More Combo» (مو «ما لقيت بالسياق») ← ' + a7b.replace(/<[^>]+>/g, ' ').slice(0, 100));
  const a8 = await ans('عدد الفلاشات 430 جاي من اوروبا');
  ok(/قطعة/.test(a8), 'صيغة «جاي من أوروبا» + ٤٣٠ ← ' + a8.replace(/<[^>]+>/g, ' ').slice(0, 90));
  const a9 = await ans('كم ٤٣٠ عنا شحنات');
  ok(/3 قطعة/.test(a9), '«شحنات» + رقم عربي فقط ← 3');
  // أعمدة جدول products الحيّ (19 ك1) — المحاكاة ما بتفرض الأعمدة فكنت كتبت short_name (غير موجود) وما انمسك؛ هلّق فحص ثابت
  const fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, '..', '..', 'gmt-brain.js'), 'utf8');
  const PROD_COLS = new Set(['name', 'alt_names', 'invoice_names', 'group_name', 'category', 'cat_group', 'extra_groups', 'barcode', 'price']);
  const m = /'products\?select=([a-z_,]+)&or=\((.*?)&limit=80'/s.exec(src.slice(src.indexOf('async function purchProductTokens')));
  const used = m ? (m[1].split(',').concat((m[2].match(/[a-z_]+(?=\.ilike)/g) || []))) : [];
  // (21 ك1 · خطأ حرج حيّ «operator does not exist: jsonb ~~* unknown») ilike بيشتغل على أعمدة text بس — invoice_names jsonb ⇒ يُقرأ بالـselect ولا يدخل فلتر or()
  const PROD_TEXT = new Set(['name', 'alt_names', 'group_name', 'category', 'cat_group', 'extra_groups', 'barcode']);
  const filt = m ? (m[2].match(/[a-z_]+(?=\.ilike)/g) || []) : [];
  ok(m && used.length > 3 && used.every(c => PROD_COLS.has(c)), 'استعلام products بالعقل بيستعمل أعمدة موجودة فعلاً بالقاعدة الحيّة ← ' + used.join(','));
  ok(filt.length >= 3 && filt.every(c => PROD_TEXT.has(c)), 'فلتر ilike بس على أعمدة text (مو jsonb مثل invoice_names) ← ' + filt.join(','));
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
