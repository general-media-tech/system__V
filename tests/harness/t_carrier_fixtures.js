// ORD-D09a — محلّلا تتبّع سات وبابل (`tools/orders/gmt-carrier/index.ts`) على عيّنات HTML مصطنعة (tests/fixtures/carriers) — بلا شبكة ولا متصفّح.
// لمّا يتغيّر شكل الصفحة ⇒ المحلّل بيرجّع page_changed ⇒ الاختبار بيفشل هون قبل ما يوقف البوت بالحيّ.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ROOT = path.join(__dirname, '..', '..'), FX = path.join(ROOT, 'tests', 'fixtures', 'carriers');
const src = fs.readFileSync(path.join(ROOT, 'tools', 'orders', 'gmt-carrier', 'index.ts'), 'utf8');
const a = src.indexOf('const dec ='), b = src.indexOf('async function get(');
if (a < 0 || b < 0 || b < a) { console.error('✘ ما لقيت حدود المحلّلين بـindex.ts (const dec = … async function get()'); process.exit(1); }
const OUT = '/tmp/gmt-out'; fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, 'carrier_parse.mts'); fs.writeFileSync(file, src.slice(a, b));
const rd = n => fs.readFileSync(path.join(FX, n), 'utf8');
(async () => {
  const { parseSat, parseBabel } = await import(pathToFileURL(file).href);
  /* سات */
  const road = parseSat('SAT000000001', rd('sat_road.html'));
  ok(road.ok && road.found && road.level === 2 && /في الطريق/.test(road.status) && road.steps.length === 4 && road.steps[1].active, 'سات «في الطريق» ⇐ level 2 · ٤ مراحل · المرحلة ٢ فعّالة');
  const city = parseSat('SAT000000001', rd('sat_city.html'));
  ok(city.ok && city.found && city.level === 3 && /وصل مدينتك/.test(city.status) && /اليوم/.test(city.status) && city.steps[2].active, 'سات «وصل مدينتك» + ETA «اليوم» ⇐ level 3');
  const done = parseSat('SAT000000001', rd('sat_done.html'));
  ok(done.ok && done.found && done.level === 4 && /وصلك/.test(done.status) && done.steps[3].active, 'سات «وصلك» ⇐ level 4');
  const nf = parseSat('SAT000000001', rd('sat_notfound.html'));
  ok(nf.ok && nf.found === false && nf.level === 0 && nf.steps.length === 0 && /لم نجد/.test(nf.status), 'سات «لم نجد» ⇐ found=false · level 0');
  ok(parseSat('SAT000000001', '<html></html>').ok === false && parseSat('SAT000000001', '<html></html>').error === 'page_changed', 'سات صفحة تغيّر شكلها ⇐ page_changed');
  ok(parseSat('SAT000000001', '').error === 'page_changed' && parseSat('X', rd('sat_road.html').replace('class="status"', 'class="state"')).error === 'page_changed', 'سات: صفحة فاضية أو تغيّر اسم الكلاس ⇐ page_changed');
  /* بابل */
  const bt = parseBabel('BBL000000001', rd('babel_transit.html'));
  ok(bt.ok && bt.found && bt.level === 2 && bt.status === 'ضمن النقل' && bt.steps.length === 4 && bt.steps[1].active, 'بابل step 1 ⇐ level 2 «ضمن النقل»');
  ok(/^2025-12-06 \d\d:\d\d$/.test(bt.status_at), 'بابل: وقت آخر تحديث من updates[0].time (' + bt.status_at + ')');
  ok(bt.receiver && bt.receiver.desc === 'مستلم تجريبي', 'بابل: المستلم من to.name');
  const bo = parseBabel('BBL000000001', rd('babel_out.html'));
  ok(bo.ok && bo.level === 3 && bo.status === 'خرجت للتسليم' && bo.steps[2].active, 'بابل step 2 ⇐ level 3 «خرجت للتسليم»');
  const bd = parseBabel('BBL000000001', rd('babel_done.html'));
  ok(bd.ok && bd.level === 4 && bd.status === 'تم التسليم' && bd.steps[3].active, 'بابل step 3 ⇐ level 4 «تم التسليم»');
  const bn = parseBabel('BBL000000001', rd('babel_notfound.html'));
  ok(bn.ok && bn.found === false && bn.level === 0 && bn.steps.length === 0, 'بابل «لم يتم العثور» ⇐ found=false');
  ok(parseBabel('BBL000000001', '<html></html>').ok === false && parseBabel('BBL000000001', '<html></html>').error === 'page_changed', 'بابل صفحة تغيّر شكلها ⇒ page_changed');
  ok(parseBabel('B', rd('babel_transit.html').replace(/step/g, 'stp').replace(/shipmentStatus/g, 'shpStat')).error === 'page_changed', 'بابل: تغيّر أسماء الحقول (step/shipmentStatus) ⇐ page_changed');
  /* مراحل ثابتة */
  const { SAT_STEPS, BABEL_STEPS } = await import(pathToFileURL(file).href);
  ok(SAT_STEPS.length === 4 && BABEL_STEPS.length === 4 && SAT_STEPS[3] === 'وصلك' && BABEL_STEPS[3] === 'تم التسليم', 'تسميات المراحل الأربع ثابتة');
  /* لكلّ عيّنة: ما فيها بيانات زبائن حقيقية (أرقام هاتف/أسماء) */
  const all = fs.readdirSync(FX).filter(f => f.endsWith('.html')).map(rd).join('\n');
  ok(!/\b09\d{8}\b|\+963|@\w+\.\w+/.test(all), 'العيّنات بلا أرقام هاتف/إيميل');
  ok(fs.readdirSync(FX).filter(f => f.endsWith('.html')).length >= 8, 'العيّنات ≥ ٨ ملفّات');
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
