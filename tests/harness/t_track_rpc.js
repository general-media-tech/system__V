// (CRIT-F02 م١) صفحة التتبّع: الدالّة موجودة ⇒ ولا قراءة مباشرة لجدول الأوردرات · مو موجودة ⇒ متل ما كانت · خطأ خادم ⇒ «تعذّر» مو «ما لقينا»
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROW = { status: 'shipped', shipping_company: 'القدموس', tracking_number: 'TRK-77', shipped_at: new Date(Date.now() - 36e5).toISOString(), name: 'زبون التتبّع', phone: '4433', address: 'حمص', product: 'كاميرا', price: 120, items_json: JSON.stringify([{ name: 'كاميرا', qty: 2, image_url: null }]) };
const GUEST = `try{ localStorage.setItem('gmt_whatsnew_seen','999999'); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;   /* زبون عادي: لا جلسة ولا أدمن */
async function run(mode, code) {
  const { browser, pg, errs } = await H.open('track_order.html', { init: GUEST, w: 390, h: 844, wait: 2500 }); const seen = { rpc: 0, table: 0, body: '' };
  await pg.route(/rest\/v1\/rpc\/gmt_track_order/, r => { seen.rpc++; seen.body = r.request().postData(); return mode === 'none' ? r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"PGRST202"}' }) : mode === '500' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mode === 'null' ? null : mode === 'id' ? { status: 'shipped', shipping_company: 'القدموس', shipped_at: ROW.shipped_at } : ROW) }); });
  pg.on('request', q => { if (/rest\/v1\/gmt_orders/.test(q.url())) seen.table++; });
  await pg.evaluate(c => { const i = document.querySelector('#trackInput, #searchInput, input[type=text], input:not([type])'); i.value = c; document.getElementById('searchBtn').click(); }, code); await pg.waitForTimeout(5000);
  const t = await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')); const e = errs.filter(x => !/Failed to load|favicon|status of|ERR_|\[track\]/.test(x)); await browser.close(); return { t, seen, e };
}
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_orders', [Object.assign({}, ROW, { phone: '0933334433', serial_code: 'G-77', qty: 1 })]);
  const [a, b, c, d, i] = await Promise.all([run('row', 'TRK-77'), run('none', 'TRK-77'), run('null', 'XX-9'), run('500', 'TRK-77'), run('id', '12')]);
  ok(/زبون التتبّع/.test(a.t) && /كاميرا × 2/.test(a.t) && /120/.test(a.t) && a.seen.rpc === 1 && a.seen.table === 0 && /TRK-77/.test(a.seen.body), 'الدالّة موجودة ⇒ الطلب ظاهر وبلا أيّ قراءة مباشرة للجدول ' + JSON.stringify(a.seen));
  ok(/زبون التتبّع/.test(b.t) && b.seen.table >= 1, 'الدالّة مو موجودة (اليوم) ⇒ الصفحة شغّالة بالطريقة الحالية ' + JSON.stringify(b.seen));
  ok(/لم نجد شحنة/.test(c.t) && c.seen.table === 0, 'رقم غير موجود ⇒ «لم نجد شحنةً»');
  ok(/تعذّر/.test(d.t) && !/لم نجد شحنة/.test(d.t), 'خطأ بالخادم ⇒ «تعذّر» مو «لم نجد»');
  ok(!/undefined|NaN/.test(i.t) && !/زبون التتبّع/.test(i.t) && /القدموس/.test(i.t), 'رقم داخلي ⇒ الحالة والشركة بس، بلا اسم وبلا «undefined»');
  { const { browser, pg } = await H.open('track_order.html', { init: GUEST, w: 390, h: 844, wait: 1500 });
    const z = await pg.evaluate(async () => { window._trkReceipt = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; showReceipt(); const q = () => !!document.querySelector('img[alt="إيصال الشحن"]'); const was = q(); await new Promise(r => setTimeout(r, 500)); history.back(); await new Promise(r => setTimeout(r, 700)); return { was, now: q(), page: /track_order/.test(location.href) }; });
    await browser.close(); ok(z.was && !z.now && z.page, 'رجوع الهاتف بيسكّر صورة الإيصال والصفحة بتضلّ ' + JSON.stringify(z)); }
  const e = [a, b, c, d, i].flatMap(x => x.e); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
