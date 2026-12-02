/* ═══════════════════════════════════════════════════════════════════════════
   store-sw.js — عامل خدمة الزبون (seq B1298 · TASK-B0613 · STO-F07)
   للإشعارات فقط: لا تخزين ولا كاش (قرار المالك seq 626: ما بيتحمّل المتجر على جهاز الزبون).
   جهاز الموظّف بيضلّ على sw.js (فيه نفس استقبال الإشعارات) — هذا لأجهزة الزبائن بس.
   ═══════════════════════════════════════════════════════════════════════════ */
const STORE_SW = 'store-sw-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

const CFG = 'gmt-store-push';               // إعداد تجديد الاشتراك (الدالّة · المفتاح · الأنواع)
async function cfg(v) {
  const c = await caches.open(CFG);
  if (v) { await c.put('cfg', new Response(JSON.stringify(v))); return v; }
  const r = await c.match('cfg'); return r ? r.json() : null;
}
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { t: 'General Media Tech', b: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.t || 'General Media Tech', {
    body: d.b || '', tag: d.tag || d.k || 'gmt-store', icon: './gmt-icon-192.png', badge: './gmt-icon-192.png',
    dir: 'rtl', lang: 'ar', image: d.img || undefined, data: { u: d.u || './store.html', c: d.c || null }, timestamp: Date.now() }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let u; try { u = new URL((e.notification.data && e.notification.data.u) || './store.html', self.registration.scope); } catch (_) {}
  if (!u || u.origin !== self.location.origin) u = new URL('./store.html', self.registration.scope);
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find(x => { try { return new URL(x.url).pathname === u.pathname; } catch (_) { return false; } });
    if (w) { await w.focus(); if (w.navigate) return w.navigate(u.href); return; }
    return self.clients.openWindow(u.href);
  })());
});
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    try {
      const c = await cfg(); if (!c || !c.fn || !c.vapid) return;
      const pad = '='.repeat((4 - c.vapid.length % 4) % 4), raw = atob((c.vapid + pad).replace(/-/g, '+').replace(/_/g, '/'));
      const ns = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, x => x.charCodeAt(0)) });
      await fetch(c.fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anon, Authorization: 'Bearer ' + c.anon },
        body: JSON.stringify({ action: 'sub_set', sub: ns.toJSON(), topics: c.topics || ['offers'], source: 'renew' }) });
    } catch (_) {}
  })());
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'store-push-cfg') e.waitUntil(cfg(e.data.cfg)); });
