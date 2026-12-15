/* (ADMIN-D02b) نواة فيد المبيعات: مؤشر من created_at الخادمي + seen بالمعرّف؛ بلا DOM أو شبكة. */
(function (global) {
  'use strict';
  if (global.GMTSaleFeed) return;

  const VERSION = 1;
  const LIMIT = 50;
  const SEEN_LIMIT = 3000;
  const timeOf = row => {
    const n = Date.parse(row && row.created_at);
    return Number.isFinite(n) ? n : NaN;
  };
  const idOf = row => row && row.id != null ? String(row.id) : '';
  const isRefund = row => !!(row && (row.is_refund === true || Number(row.total) < 0 || /refund|exchange|مرتجع|استبدال/i.test(String(row.sale_type || ''))));
  const safeParse = raw => { try { return JSON.parse(raw); } catch (_) { return null; } };

  function create(opts) {
    opts = opts || {};
    if (typeof opts.read !== 'function') throw new TypeError('GMTSaleFeed.create يحتاج read(sinceIso)');
    const branch = String(opts.branch == null ? 'all' : opts.branch || 'all');
    const key = 'gmt_salefeed_' + (branch || 'all');
    const store = opts.store || (function () { try { return global.localStorage; } catch (_) { return null; } })();
    let indicator = null;
    let initialized = false;
    let seen = [];
    let busy = null;

    function load() {
      try {
        if (!store || typeof store.getItem !== 'function') return false;
        const data = safeParse(store.getItem(key));
        if (!data || data.version !== VERSION) return false;
        indicator = data.indicator || null;
        initialized = !!data.initialized;
        seen = Array.isArray(data.seen) ? data.seen.map(String).slice(-SEEN_LIMIT) : [];
        return true;
      } catch (_) { return false; }
    }
    function persist() {
      try {
        if (!store || typeof store.setItem !== 'function') return false;
        store.setItem(key, JSON.stringify({ version: VERSION, branch, indicator, initialized, seen: seen.slice(-SEEN_LIMIT) }));
        return true;
      } catch (_) { return false; }
    }
    function remember(ids) {
      const set = new Set(seen);
      ids.forEach(id => { if (id) set.add(String(id)); });
      seen = Array.from(set).slice(-SEEN_LIMIT);
    }
    function order(rows) {
      return (Array.isArray(rows) ? rows : []).filter(r => idOf(r) && Number.isFinite(timeOf(r)))
        .sort((a, b) => timeOf(a) - timeOf(b) || idOf(a).localeCompare(idOf(b)));
    }
    function decorate(row) { return Object.assign({}, row, { kind: isRefund(row) ? 'refund' : 'sale' }); }
    async function poll() {
      if (busy) return busy;
      busy = (async () => {
        let rows;
        let querySince = null;
        if (initialized && indicator) {
          const ms = Date.parse(indicator);
          /* نرجع ميلي ثانية واحدة في الاستعلام لالتقاط صفّ جديد يحمل نفس created_at؛ seen يمنع تكرار القديم. */
          querySince = new Date(Number.isFinite(ms) ? Math.max(0, ms - 1) : 0).toISOString();
        }
        try { rows = await opts.read(querySince); }
        catch (e) { return { ok: false, error: (e && e.message) || String(e), items: [], overflow: 0, indicator, initialized }; }
        const sorted = order(rows);
        if (!initialized) {
          if (sorted.length) {
            const max = sorted[sorted.length - 1];
            indicator = max.created_at;
            remember(sorted.map(idOf));
          }
          initialized = true;
          persist();
          return { ok: true, initialized: true, coldStart: true, items: [], overflow: 0, indicator, seen: seen.length };
        }
        const cursorMs = indicator ? Date.parse(indicator) : -Infinity;
        const old = new Set(seen);
        const fresh = sorted.filter(row => {
          const ts = timeOf(row);
          return ts >= cursorMs && !old.has(idOf(row));
        });
        if (!fresh.length) {
          persist();
          return { ok: true, initialized: true, coldStart: false, items: [], overflow: 0, indicator, seen: seen.length };
        }
        const maxRow = fresh[fresh.length - 1];
        indicator = maxRow.created_at;
        remember(fresh.map(idOf));
        const overflow = Math.max(0, fresh.length - LIMIT);
        const visible = fresh.slice(-LIMIT).reverse().map(decorate);
        persist();
        return { ok: true, initialized: true, coldStart: false, items: visible, overflow, indicator, seen: seen.length };
      })();
      try { return await busy; } finally { busy = null; }
    }
    load();
    return { poll, get indicator() { return indicator; }, get initialized() { return initialized; }, get seen() { return seen.slice(); }, get storageKey() { return key; }, persist };
  }
  global.GMTSaleFeed = { create, isRefund, LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.GMTSaleFeed;
})(typeof window !== 'undefined' ? window : globalThis);
