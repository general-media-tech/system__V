/* try/sw.js — «نسخة تجربة» (CRIT-Y03 · موافقة المالك سجلّ 3167): المالك بيشوف التعديل على بياناته الحقيقية قبل ما يطلع للموظّفين.
   • بيشتغل على …/system__V/try/ بس. الملفّات المتغيّرة من try/files/<اسم>.txt، وكلّ الباقي من الموقع العادي نفسه.
   • ولا كتابة بتطلع: أيّ حفظ/حذف/إشعار/تيليغرام بيترفض هون قبل ما يوصل للقاعدة (قراءة بس + دالّات قراءة معروفة).
   بيتجهّز بـ tools/try_publish.py · الاختبار tests/harness/t_try.js */
'use strict';
const HERE = new URL('./', self.location).href, LIVE = new URL('../', self.location).href;
const READ = /^(gmt_session_open|gmt_session_ok|gmt_pw_check|gmt_server_now|gmt_usage|gmt_stock_pending_transfers|gmt_stock_balance|gmt_stock_moves_list|gmt_store_stats_sum|gmt_tracking_health|gmt_track_order|gmt_repair_track|gmt_notify_stats|gmt_coupon_check|gmt_customer_coupons|gmt_welcome_info|gmt_cc_deliveries_status|gmt_cc_links_status)$/;
const OPS = { gmt_unit: ['track', 'list'], gmt_repair_staff: ['list', 'receipt'] };
let MAN = null, at = 0;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function man() {
  if (MAN && Date.now() - at < 15000) return MAN;
  try { const r = await fetch(HERE + 'manifest.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) { MAN = await r.json(); at = Date.now(); } } catch (_) {}
  return MAN || { files: [] };
}
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };
const no = () => new Response(JSON.stringify({ code: 'GMT_TRY', message: 'GMT: هي نسخة تجربة، وما بينحفظ منها شي', error: 'GMT_TRY' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
async function tell(id) { try { const c = id && await self.clients.get(id); if (c) c.postMessage({ gmtTry: 'blocked' }); } catch (_) {} }
async function write(req, id) {
  const m = /\/rest\/v1\/rpc\/(\w+)$/.exec(new URL(req.url).pathname);
  if (m && READ.test(m[1])) return fetch(req);
  if (m && OPS[m[1]]) { let op = ''; try { op = (await req.clone().json()).p_op; } catch (_) {} if (OPS[m[1]].includes(op)) return fetch(req); }
  await tell(id); return no();
}
async function own(req, rel) {
  const M = await man(), hit = M.files.includes(rel); let r;
  if (hit) r = await fetch(HERE + 'files/' + rel.split('/').map(encodeURIComponent).join('/') + '.txt?t=' + encodeURIComponent(M.at || ''), { cache: 'no-store' });
  else r = await fetch(new URL(rel.split('/').map(encodeURIComponent).join('/'), LIVE).href + new URL(req.url).search);
  const ext = (/\.(\w+)$/.exec(rel) || [])[1] || '', t = TYPE[ext];
  if (ext !== 'html') return hit && r.ok && t ? new Response(r.body, { status: 200, headers: { 'Content-Type': t + '; charset=utf-8' } }) : r;
  if (!r.ok) return r;
  const html = (await r.text()).replace(/<head[^>]*>/i, h => h + '<script src="' + HERE + 'gmt-try.js"></script>');
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' && q.method !== 'HEAD' && q.method !== 'OPTIONS') { e.respondWith(write(q, e.clientId)); return; }
  if (!q.url.startsWith(HERE)) return;
  let rel; try { rel = decodeURIComponent(u.pathname.slice(new URL(HERE).pathname.length)); } catch (_) { return; }
  if (!rel || rel === 'index.html' || rel === 'manifest.json' || rel === 'gmt-try.js' || rel === 'sw.js' || rel.startsWith('files/') || rel.split('/').includes('..')) return;
  e.respondWith(own(q, rel));
});
