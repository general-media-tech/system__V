/* عدّاد «متابعة»: الأوردر الناطر تحصيل من أكتر من يومين كان ينعدّ مرّتين. */
const fs = require('fs'); let f = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) f++; };
const s = fs.readFileSync('orders.html', 'utf8'), a = s.indexOf('function updateFollowUpBadge() {'), src = s.slice(a, s.indexOf('\n}', a) + 2);
const run = orders => { const c = new Set(['hidden']), el = { textContent: '', classList: { add: x => c.add(x), remove: x => c.delete(x) } }; new Function('orders', 'document', 'lateItemsFor', src + ';updateFollowUpBadge();')(orders, { getElementById: () => el }, o => o.status !== 'completed' && Date.now() - new Date(o.shipped_at || o.created_at) > 5 * 864e5 || o.status === 'delivered' ? [o] : []); return c.has('hidden') ? 0 : Number(el.textContent); };
const d = n => new Date(Date.now() - n * 864e5).toISOString();
ok(run([{ status: 'delivered', shipped_at: d(5) }]) === 1, 'أوردر واحد ناطر تحصيل من ٥ أيام ⇒ ١ (كان ٢)');
ok(run([{ status: 'delivered', shipped_at: d(1) }, { status: 'shipped', shipped_at: d(7) }, { status: 'shipped', shipped_at: d(1) }]) === 2, 'تحصيل + بالطريق طوّل ⇒ ٢، والجديد ما بينعدّ');
ok(run([{ status: 'completed', shipped_at: d(9) }, { status: 'delivered', shipped_at: d(3), is_deleted: true }]) === 0, 'المكتمل والمحذوف ما بينعدّوا');
console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
