// (ADMIN-D02b) اختبارات نقيّة للمؤشر وإزالة التكرار والتخزين.
const F = require('../../gmt-salefeed.js');
let pass = 0, fail = 0;
const ok = (v, m) => { console.log((v ? '  ✔ ' : '  ✘ ') + m); v ? pass++ : fail++; };
function memory() { const data = Object.create(null); return { data, getItem(k) { return Object.prototype.hasOwnProperty.call(data,k) ? data[k] : null; }, setItem(k,v) { data[k] = String(v); } }; }
const row = (id, created_at, extra={}) => Object.assign({ id, created_at, total: 10, sale_type: 'نقدي' }, extra);
(async () => {
  ok(F.LIMIT === 50, 'السقف مضبوط على ٥٠ صفاً');
  ok(F.isRefund(row('r','2026-01-01T00:00:00Z',{is_refund:true})), 'is_refund يوسم المرتجع');
  ok(F.isRefund(row('r2','2026-01-01T00:00:00Z',{total:-1})), 'الإجمالي السالب يوسم المرتجع');
  ok(F.isRefund(row('r3','2026-01-01T00:00:00Z',{sale_type:'استبدال'})), 'الاستبدال يوسم refund');
  ok(!F.isRefund(row('s','2026-01-01T00:00:00Z')), 'البيع العادي لا يوسم مرتجعاً');

  let source = [row('old-1','2026-01-01T10:00:00.000Z'), row('old-2','2026-01-01T10:00:01.000Z')];
  const mem = memory();
  const feed = F.create({ branch:'haleb', store:mem, read:async since => { feed.readArgs.push(since); return source.filter(x => !since || Date.parse(x.created_at) > Date.parse(since)); } });
  feed.readArgs = [];
  let r = await feed.poll();
  ok(r.ok && r.coldStart && r.items.length === 0, 'أول تشغيل يجهّز المؤشر ولا يفيض بالفواتير القديمة');
  ok(feed.indicator === '2026-01-01T10:00:01.000Z', 'المؤشر يأخذ أكبر created_at من الخادم');
  ok(mem.data.gmt_salefeed_haleb != null, 'المؤشر ومجموعة seen يحفظان محلياً بالمفتاح حسب الفرع');
  source = source.concat([row('new-1','2026-01-01T10:00:02.000Z'), row('new-2','2026-01-01T10:00:03.000Z')]);
  r = await feed.poll();
  ok(r.items.length === 2 && r.items[0].id === 'new-2', 'الجديد يظهر بالأحدث أولاً');
  ok(feed.indicator === '2026-01-01T10:00:03.000Z', 'المؤشر يتقدّم فقط إلى created_at الأقصى');
  ok(feed.readArgs[1] === '2026-01-01T10:00:00.999Z', 'القراءة ترجع ميلي ثانية لتفادي فقد الصفوف المتساوية زمنياً');
  r = await feed.poll();
  ok(r.items.length === 0, 'نفس الصفوف لا تتكرر بعد إعادة القراءة');

  source = source.concat([row('tie-1','2026-01-01T10:00:03.000Z')]);
  r = await feed.poll();
  ok(r.items.length === 1 && r.items[0].id === 'tie-1', 'صف جديد بنفس created_at لا يضيع ويُميّز بالـid');
  source = source.concat([row('tie-1','2026-01-01T10:00:03.000Z')]);
  r = await feed.poll();
  ok(r.items.length === 0, 'المعرّف نفسه يمنع التكرار حتى مع تساوي الثانية');

  source = Array.from({length: 63}, (_,i) => row('bulk-'+i, new Date(Date.parse(feed.indicator) + i + 1).toISOString()));
  r = await feed.poll();
  ok(r.items.length === 50, 'لا يعرض أكثر من ٥٠ فاتورة بالدورة الواحدة');
  ok(r.overflow === 13, 'يعيد عدد الصفوف الزائدة صراحةً');
  ok(r.items[0].id === 'bulk-62' && r.items[49].id === 'bulk-13', 'السقف يحتفظ بأحدث ٥٠ ويرتبها تنازلياً');

  source = [row('refund','2026-03-01T00:00:00Z',{is_refund:true})];
  const refundFeed = F.create({ branch:'refund', store:memory(), read:async () => source });
  await refundFeed.poll(); source = source.concat([row('refund-2','2026-03-02T00:00:00Z',{total:-2})]);
  r = await refundFeed.poll();
  ok(r.items[0].kind === 'refund', 'وسم refund يعود ضمن نتيجة الفيد');

  const broken = { getItem(){ throw new Error('blocked'); }, setItem(){ throw new Error('quota'); } };
  source = [row('x','2026-04-01T00:00:00Z')];
  const safe = F.create({ branch:'x', store:broken, read:async () => source });
  r = await safe.poll();
  ok(r.ok && safe.initialized, 'تعطّل localStorage لا يمنع عمل النواة في الذاكرة');
  source = source.concat([row('y','2026-04-02T00:00:00Z')]);
  r = await safe.poll();
  ok(r.items[0].id === 'y', 'الفيد يستمر عند فشل التخزين المحلي');

  source = [row('a','2026-05-01T00:00:00Z')];
  const reloadStore = memory();
  const first = F.create({ branch:'same', store:reloadStore, read:async since => source.filter(x => !since || Date.parse(x.created_at) > Date.parse(since)) });
  await first.poll(); source = source.concat([row('b','2026-05-02T00:00:00Z')]); await first.poll();
  const second = F.create({ branch:'same', store:reloadStore, read:async since => source.filter(x => !since || Date.parse(x.created_at) > Date.parse(since)) });
  r = await second.poll();
  ok(r.items.length === 0, 'إعادة تحميل الصفحة تستعيد المؤشر وseen ولا تعيد الفواتير القديمة');
  const other = F.create({ branch:'other', store:reloadStore, read:async () => [] });
  ok(other.storageKey === 'gmt_salefeed_other' && other.initialized === false, 'مفتاح فرع آخر مستقل');

  let release; const wait = new Promise(resolve => { release = resolve; });
  let calls = 0; const concurrent = F.create({ branch:'conc', store:memory(), read:async () => { calls++; await wait; return [row('one','2026-06-01T00:00:00Z')]; } });
  const p1 = concurrent.poll(), p2 = concurrent.poll(); release(); const both = await Promise.all([p1,p2]);
  ok(calls === 1 && both[0] === both[1], 'poll متزامن لا يطلق قراءتين مكررتين');

  let reads = 0; const err = F.create({ branch:'err', store:memory(), read:async () => { reads++; if (reads > 1) throw Error('offline'); return [row('base','2026-07-01T00:00:00Z')]; } });
  await err.poll(); r = await err.poll();
  ok(!r.ok && r.indicator === '2026-07-01T00:00:00Z', 'فشل الشبكة لا يقدّم المؤشر ولا يمسح آخر وضع صحيح');

  source = [row('later','2026-08-01T00:00:00Z')];
  const skew = F.create({ branch:'clock', store:memory(), read:async since => source.filter(x => !since || Date.parse(x.created_at) > Date.parse(since)) });
  await skew.poll(); source.push(row('server-next','2026-08-01T00:00:01.000Z'));
  r = await skew.poll();
  ok(r.items.some(x => x.id === 'server-next'), 'ساعة الجهاز المتقدمة لا تدخل في المؤشر؛ المصدر created_at الخادمي فقط');

  ok(fail === 0, fail ? `FAIL ${fail}/${pass+fail}` : `ALL PASS (${pass})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
