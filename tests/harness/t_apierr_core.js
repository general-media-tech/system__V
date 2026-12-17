// (SH-X11) GMTApiErr: نقيّ (node) — الأولويّة لرمز Postgres · لا نصّ تقني خام · لا استثناء
const A = require('../../gmt-apierr.js'); let pass = 0, fail = 0; const k = (i, kind, retry, m) => { const r = A.explain(i); const c = r.kind === kind && (retry == null || r.retry === retry); console.log((c ? '  ✔ ' : '  ✘ ') + m + (c ? '' : ' ⇒ ' + JSON.stringify(r))); c ? pass++ : fail++; };
k({ status: 409, text: 'duplicate key value violates unique constraint "x"' }, 'dup', false, '409 + duplicate key ⇒ dup');
k({ status: 409, text: '{"code":"23505"}' }, 'dup', false, '409 + 23505 ⇒ dup (مو conflict)');
k({ status: 409, text: 'conflict' }, 'conflict', false, '409 عادي ⇒ conflict');
k({ error: 'HTTP 409' }, 'conflict', false, 'نصّ HTTP 409 فقط ⇒ conflict'); k({ error: new Error('HTTP 409 duplicate key') }, 'dup', false, 'Error فيه duplicate ⇒ dup');
k({ text: '{"code":"23503"}' }, 'ref', false, '23503 ⇒ ref'); k({ text: 'null value ... 23502' }, 'bad', false, '23502 ⇒ bad (حقل ناقص)'); k({ text: '22P02 invalid input syntax' }, 'bad', false, '22P02 ⇒ bad');
k({ status: 400 }, 'bad', false, '400 ⇒ bad'); k({ text: '42501 permission denied' }, 'perm', false, '42501 ⇒ perm'); k({ status: 403 }, 'perm', false, '403 ⇒ perm');
k({ status: 401 }, 'auth', false, '401 ⇒ auth'); k({ status: 404 }, 'missing', false, '404 ⇒ missing'); k({ status: 413 }, 'size', false, '413 ⇒ size');
k({ status: 429 }, 'rate', true, '429 ⇒ rate/retry'); k({ status: 503 }, 'server', true, '5xx ⇒ server/retry'); k({ status: 0 }, 'net', true, 'status 0 ⇒ net');
k({ error: 'TypeError: Failed to fetch' }, 'net', true, 'Failed to fetch ⇒ net'); k({ error: 'net::ERR_INTERNET_DISCONNECTED' }, 'net', true, 'ERR_ ⇒ net'); k({}, 'unknown', false, 'فاضي ⇒ unknown');
const noThrow = [null, undefined, 5, 'x', {}, [], () => 1, { status: 'abc' }].every(i => { try { A.explain(i); return true; } catch (_) { return false; } }); console.log((noThrow ? '  ✔ ' : '  ✘ ') + 'ما بيرمي استثناء على أيّ مدخل'); noThrow ? pass++ : fail++;
const leaks = [{ status: 409, text: 'duplicate key value violates unique constraint "gmt_orders_pkey"' }, { text: '23503 on table products column x' }].every(i => !/gmt_orders|products|column|constraint|violates/i.test(A.explain(i).msg)); console.log((leaks ? '  ✔ ' : '  ✘ ') + 'الرسالة بلا اسم جدول/عمود/تقني'); leaks ? pass++ : fail++;
console.log('  ' + (A.isDup({ text: '23505' }) && A.isDup({ error: 'HTTP 409 duplicate key' }) && !A.isDup({ status: 409, text: 'x' }) ? '✔' : '✘') + ' isDup');
{ const say = A.say, c = [
  [say({ status: 409, text: 'duplicate key' }), /انسجّل|تعديل|سبقك/, 'say: خطأ معروف ⇒ ترجمته'],
  [say(new Error('الكمّية أكبر من المتاح')), /^الكمّية أكبر من المتاح$/, 'say: رسالة عربيّة من كود التطبيق ⇒ كما هي'],
  [say(new Error('TypeError: x is undefined')), /غير متوقّع/, 'say: تقني خام ⇒ رسالة عامّة'],
  [say(new Error('عطل https://x.supabase.co/rest/v1/t')), /غير متوقّع/, 'say: عربي مع رابط تقني ⇒ عامّة'],
  [say('Failed to fetch'), /اتصال/, 'say: شبكة'] ];
  c.forEach(([v, re, m]) => { const g = re.test(v); console.log('  ' + (g ? '✔' : '✘') + ' ' + m + (g ? '' : ' ⇐ «' + v + '»')); g ? pass++ : fail++; }); }
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass + 1})`); process.exit(fail ? 1 : 0);
