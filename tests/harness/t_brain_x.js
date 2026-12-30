/* (BRAIN-X01…X06) تتبّع بالرقم · أرقام عربية/فارسية · كفالة بالسيريال · بنك أوروبا/إشعارات · تقرير الأسئلة الفاشلة · أقرب خيار خارج الميزانية */
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const SRC = fs.readFileSync(path.join(__dirname, '../../gmt-brain.js'), 'utf8');
(async () => {
  await H.seed();
  /* (BRAIN-F50) بذرة seed بتحطّ «كاميرا تجربة» بمجموعة «إضاءة» — وهلّق العقل بيقرا «إضاءة» صحّ (قبل كانت الهمزة تمنعها) ⇒ منردّها لمجموعتها حتى الفحص يضلّ على ضواين بس */
  await H.call('/rest/v1/products?group_name=eq.' + encodeURIComponent('إضاءة'), { group_name: 'كاميرات' }, 'PATCH');
  await H.call('/rest/v1/products', [{ name: 'Canon EOS 250D Kit', barcode: 'C250', price: 600, group_name: 'كاميرات', haleb: 2 }, { name: 'كفر Canon 250D', barcode: 'C250C', price: 20, group_name: 'كفرات', haleb: 1 },
    { name: 'LED Panel 300', barcode: 'E1', price: 120, group_name: 'بانيل ليد', haleb: 1 }, { name: 'LED Panel 500', barcode: 'E2', price: 200, group_name: 'بانيل ليد', haleb: 0 }]);
  await H.call('/rest/v1/gmt_eu_parcels', [{ title: 'DJI Neo Test', carrier: 'dpd', tracking: '99999990001', status: 'pickup', bought_at: '2026-12-15', status_note: 'جاهز للاستلام', eur_price: 777 }]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون حلب', status: 'shipped', shipping_company: 'شركة تجريبية', tracking_number: '99999990002', phone: '0900000000', price: 555, branch: 'haleb' }]);
  await H.call('/rest/v1/warranties', [{ short_id: 'WT-1', customer_name: 'زبون سرّي', phone_no: '0900000001', product_name: 'Canon 250D', serial_no: 'SN123456', status: 'active', activation_status: 'activated', expiry_date: '2099-01-01', invoice_no: 'S-1' },
    { short_id: 'WT-2', product_name: 'Old Cam', serial_no: 'SN654321', status: 'active', expiry_date: '2020-01-01', invoice_no: 'S-2' }, { short_id: 'WT-3', product_name: 'Cancelled Cam', serial_no: 'SN777777', status: 'cancelled', expiry_date: '2099-01-01', invoice_no: 'S-3' }]);
  const at = '2026-12-20T10:00:00Z', L = (q, src, o) => Object.assign({ q, src, page: 'pos.html', created_at: at }, o || {});
  await H.call('/rest/v1/gmt_brain_log', [L('كم عندنا dji neo ؟', 'nf'), L('كم عندنا DJI neo', 'nf'), L('كم عندنا  dji neo؟', 'nf'), L('سؤال للذكاء 777', 'llm'), L('سؤال محلّي جاوبه', 'local'), L('سؤال معلّم', 'nf', { reviewed: 'taught' })]);
  /* (BRAIN-F27) منتج واحد من طردين: السعر = سعر السطر، والطرد جزء مو قطعة */
  const P1 = '11111111-1111-4111-8111-111111111111', P2 = '22222222-2222-4222-8222-222222222222';
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: P1, title: 'Zork 360 الدرون', status: 'transit', bought_at: '2026-12-23', eur_total: 400, eur_price: 400 }, { id: P2, title: 'ريموت', status: 'transit', bought_at: '2026-12-23', eur_total: 100, eur_price: 100 }]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T-1', supplier: 'مورّد', status: 'transit', inv_date: '2026-12-23', currency: 'USD', eur_rate: 1.1, items_snapshot: [{ id: 'zork', name: 'Zork 360 كومبو', qty: 1, unit_price: 550, eur: { merged: true, from_parcels: [P1, P2] } }] }]);
  const run = async (page, init) => { const o = await H.open(page, { init, w: 430, h: 900, wait: 4000 }); const ask = q => o.pg.evaluate(async q => String(await GMTBrain._localAnswer(q) || ''), q); return { o, ask }; };
  let { o, ask } = await run('orders.html', H.ADMIN_INIT), a;
  a = await ask('وين وصل طرد 99999990001'); ok(/DJI Neo Test/.test(a) && /DPD/.test(a) && /بنقطة الاستلام/.test(a) && /جاهز للاستلام/.test(a) && !/777|€/.test(a), 'طرد أوروبا برقم التتبّع بلا سعر');
  ok(/DJI Neo Test/.test(await ask('وين وصل طرد ٩٩٩٩٩٩٩٠٠٠١')), 'والرقم بالعربي كمان');
  a = await ask('حالة شحنة 99999990002'); ok(/زبون حلب/.test(a) && /شركة تجريبية/.test(a) && !/0900000000|555/.test(a), 'أوردر برقم التتبّع بلا هاتف ولا سعر');
  a = await ask('وين وصل طرد 99999990003'); ok(/ما لقيت رقم التتبّع/.test(a) && /purchase\.html\?eu=1/.test(a), 'ما لقاه ⇐ وين يدوّر');
  ok(!/ما لقيت رقم التتبّع/.test(await ask('وين وصل اوردر 0900000000')) && !/DJI Neo Test/.test(await ask('كيف اتتبع الطرد 99999990001')) && /أوردر مين/.test(await ask('وين وصل')), 'الهاتف و«كيف» و«وين وصل» بمساراتهم القديمة');
  const cols = (re) => ((SRC.match(re) || [])[1] || 'eur_missing'); ok(!/eur_|phone|price/.test(cols(/'gmt_eu_parcels\?select=([a-z_,]+)&tracking=ilike/) + cols(/'gmt_orders\?select=([a-z_,]+)&tracking_number=ilike/)) && !/customer|phone/.test(cols(/'warranties\?select=([a-z_,]+)&or=/)), 'الأعمدة بلا مال ولا هاتف ولا اسم زبون');
  for (const q of ['كم 250d عنا', 'كم ٢٥٠d عنا', 'كم ۲۵۰d عنا']) ok(/Canon EOS 250D Kit/.test(await ask(q)), q);
  for (const q of ['كم الكفر 250d عنا', 'كم كَفر 250d عنا']) { a = await ask(q); ok(/كفر Canon 250D/.test(a) && !/EOS/.test(a), q); }
  ok(await o.pg.evaluate(async () => (await GMTBrain._advise('زبون بدو اضاءة بحدود ۵۰ دولار')).price.target === 50), 'المبلغ بأرقام فارسية');
  a = await ask('كفالة السيريال SN123456 سارية؟'); ok(/Canon 250D/.test(a) && /سارية/.test(a) && /2099-01-01/.test(a) && /مفعّلة/.test(a) && !/سرّي|0900000001/.test(a), 'كفالة سارية بلا اسم ولا هاتف');
  ok(/منتهية/.test(await ask('هل كفالة SN654321 منتهية')) && /ملغاة/.test(await ask('كفالة WT-3')) && /سجل_الأجهزة/.test(await ask('ضمان الجهاز SN999999')), 'منتهية · ملغاة · ما انوجدت');
  a = await ask('كفالة 0900000001'); ok(!/سرّي|ما لقيت كفالة/.test(a) && /🛡 كفالة/.test(await ask('كيف بعمل كفالة')) && /guarantee\.html/.test(await ask('وين بعمل كفالة')), 'الهاتف ما بيفتح كفالة · «كيف/وين» متل ما كانوا');
  ok(/شحناتي بأوروبا/.test(await ask('كيف بضيف شحنة من اوروبا')) && /تسجيل مصروف/.test(await ask('كيف اعمل مصروف')), 'شرح أوروبا · المصروف متل ما كان');
  for (const f of ['purchase.html', 'مركز_الإشعارات.html', 'إدارة_الإشعارات.html', 'طلبات_غير_متوفرة.html', 'سجل_الأجهزة.html']) if (!fs.existsSync(path.join(__dirname, '../..', f))) ok(false, 'رابط لملفّ مو موجود: ' + f);
  a = await ask('زبون بدو اضاءة بحدود 5 دولار'); ok(/ما لقيت شي ضمن هالشروط/.test(a) && /LED Panel 300/.test(a) && /\$120/.test(a) && /مو متوفّر/.test(a) && /طلبات_غير_متوفرة\.html/.test(a), 'أقرب خيارين خارج الميزانية');
  a = await ask('زبون بدو اضاءة بحدود 120 دولار'); ok(/LED Panel 300/.test(a) && !/ما لقيت شي/.test(a), 'الترشيح العادي متل ما كان');
  ok(/ما عندنا أصلاً صنف/.test(await ask('زبون بدو مايك بحدود 5 دولار')), 'نوع ما عنّا منه');
  a = await ask('شو أرخص سعر دفعناه بـ zork 360'); ok(/550\.00/.test(a) && !/440\.00/.test(a) && /1 قطعة/.test(a), 'منتج من طردين = قطعة وحدة بسعرها الكامل: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 90));
  /* (BRAIN-F28) من سجلّ الأسئلة الفاشلة */
  for (const [q, re] of [['مين انت', /عقل نظام GMT/], ['شو بتعرف تعمل', /فيك تسألني/], ['عم اسالك الك', /تفضّل/], ['كيف بضيف منتج جديد', /منتج جديد/], ['كيف بغير سعر منتج', /تعديل المنتج/], ['شو الديون يلي إلنا', /tab=debts/], ['كيف بستلم بضاعة من أوروبا', /استلمتها/]]) { a = await ask(q); ok(re.test(a) && !/tools\/|SQL/.test(a), q); }
  await o.pg.evaluate(() => GMTBrain.open()); await o.pg.waitForTimeout(700);
  const clicked = await o.pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /تقرير الأسئلة الفاشلة/.test(x.textContent)); if (b) b.click(); return !!b; }); await o.pg.waitForTimeout(1500);
  const t = await o.pg.evaluate(() => document.body.innerText); ok(clicked && /3×/.test(t) && /2 صيغة/.test(t) && /الأكثر فشلاً/.test(t) && /سؤال للذكاء 777/.test(t) && !/سؤال محلّي جاوبه|سؤال معلّم/.test(t), 'تقرير الأسئلة الفاشلة مجمَّع');
  let errs = o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!errs.length, 'بلا أخطاء ' + errs.slice(0, 2).join('|')); await o.browser.close();
  ({ o, ask } = await run('home.html', H.STAFF_INIT));
  a = await ask('وين وصل طرد 99999990003'); ok(/ما لقيت رقم التتبّع/.test(a) && !/purchase\.html/.test(a), 'الموظّف: بلا رابط إدارة');
  ok(!/زبون حلب/.test(await ask('حالة شحنة 99999990002')), 'الموظّف ما بيشوف أوردر فرع تاني');
  a = await ask('زبون بدو اضاءة بحدود 5 دولار'); ok(/زبون طلب شي ما عنّا/.test(a) && !/طلبات_غير_متوفرة/.test(a), 'الموظّف: وين يسجّل الطلب');
  for (const [q, re] of [['كيف بعمل أوردر جديد', /إضافة طلب جديد/], ['كيف بشحن أوردر', /إرسال للشحن/], ['كيف بطبع فاتورة', /طباعة فاتورة/], ['الصندوق ناقص شو بعمل', /مصروف دفعته/], ['نسيت كلمة السر', /بتغيّرها الإدارة/], ['شو الديون يلي إلنا', /🔒/]]) { a = await ask(q); ok(re.test(a) && !/href="admin_pos/.test(a), 'موظّف: ' + q); }
  await o.pg.evaluate(() => GMTBrain.open()); await o.pg.waitForTimeout(700); ok(!/تقرير الأسئلة الفاشلة/.test(await o.pg.evaluate(() => document.body.innerText)), 'التقرير للإدارة بس'); await o.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
