/* (ORD-F07a) مصدر موحّد لخصائص شركات الشحن — وحدة نقية بلا DOM أو شبكة أو تخزين. */
(function (global) {
  'use strict';
  if (global.GMTCarrierProfile) return;
  const ROWS = [
    { name: 'المفتي', live: 'mufti', reader: 'mufti', transfer: true, defaultFromKey: 'orders_default_ship_from' },
    { name: 'سات', live: 'sat', reader: 'sat', transfer: false, defaultFromKey: null },
    { name: 'بابل', live: 'babel', reader: null, transfer: false, defaultFromKey: null },
    { name: 'القدموس', live: null, reader: 'qadmous', transfer: true, defaultFromKey: 'orders_default_ship_from_qadmous' },
    { name: 'مسارات', live: null, reader: 'masarat', transfer: true, defaultFromKey: 'orders_default_ship_from_masarat' },
    { name: 'هافال', live: null, reader: null, transfer: false, defaultFromKey: null },
    { name: 'الرافدين', live: null, reader: null, transfer: false, defaultFromKey: null },
    { name: 'شوفير', live: null, reader: null, transfer: false, defaultFromKey: null, driver: true }
  ];
  /* (ORD-F07c · المالك seq 2092 «إي هلّق») ملفّ الشركة قابل للتعديل من ⚙️ إعدادات الأوردرات:
     gmt_settings.company_profiles = [{name, track, transfer}] ⇐ فوق ROWS (القاعدة بتغلب).
     نسخة محلّية (localStorage) بتنقرا عند التحميل لأنّ ثوابت الصفحات بتنحسب وقت التحميل. */
  const LS = 'gmt_company_profiles', KEY = 'company_profiles', BUILTIN = ROWS.map(x => x.name), BASE = ROWS.map(x => Object.assign({}, x));
  function base(name) { const b = BASE.find(x => x.name === name); return b ? Object.assign({}, b) : null; }
  function clean(arr) {
    return (Array.isArray(arr) ? arr : []).map(x => x && typeof x === 'object' ? {
      name: String(x.name || '').trim().slice(0, 40),
      track: /^https?:\/\//i.test(String(x.track || '').trim()) ? String(x.track).trim().slice(0, 300) : '',
      transfer: !!x.transfer
    } : null).filter(x => x && x.name);
  }
  let OVER = [];
  function apply(arr) {
    OVER = clean(arr);
    OVER.forEach(o => {
      const row = ROWS.find(x => x.name === o.name);
      if (row) { row.transfer = o.transfer; row.track = o.track || null; row.custom = false; }
      else ROWS.splice(ROWS.findIndex(x => x.driver) < 0 ? ROWS.length : ROWS.findIndex(x => x.driver), 0,
        { name: o.name, live: null, reader: null, transfer: o.transfer, defaultFromKey: null, track: o.track || null, custom: true });
    });
  }
  try { if (global.localStorage) apply(JSON.parse(global.localStorage.getItem(LS) || '[]')); } catch (_) {}
  function setOverlay(arr) { try { if (global.localStorage) global.localStorage.setItem(LS, JSON.stringify(clean(arr))); } catch (_) {} }
  function overlay() { return OVER.map(o => Object.assign({}, o)); }
  function trackOf(value, num) {
    const row = ROWS.find(x => x.name === canon(value)); const t = row && row.track; if (!t) return null;
    const n = String(num == null ? '' : num).trim();
    return /\{n\}/.test(t) ? (n ? t.replace('{n}', encodeURIComponent(n)) : t.replace(/[?&][^?&=]*=\{n\}/, '').replace('{n}', '')) : t;
  }
  const copy = row => Object.assign({}, row);
  function canon(value) {
    const raw = String(value || '').trim();
    if (/مفت/.test(raw)) return 'المفتي';
    if (/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo|سات كارغو/i.test(raw)) return 'سات';
    if (/بابل|babel/i.test(raw)) return 'بابل';
    try { if (global.GMTOffices && typeof global.GMTOffices.canonCompany === 'function') return global.GMTOffices.canonCompany(raw) || raw; } catch (_) {}
    return raw;
  }
  function get(value) {
    const name = canon(value);
    const row = ROWS.find(x => x.name === name);
    return row ? copy(row) : { name, live: null, reader: null, transfer: false, defaultFromKey: null };
  }
  function list() { return ROWS.map(copy); }
  function readers() { return ROWS.filter(x => x.reader && x.reader !== 'mufti' && x.reader !== 'sat').map(x => x.name); }
  function readerKinds() { const out = {}; ROWS.forEach(x => { if (x.reader && x.reader !== 'sat') out[x.reader] = x.name; }); return out; }
  function satReader(name) { return canon(name) === 'سات' && ROWS.some(x => x.name === 'سات' && x.reader === 'sat'); }
  function transferBase() { return ROWS.filter(x => x.transfer).map(x => x.name); }
  function defaultFromKeys() { const out = {}; ROWS.forEach(x => { if (x.defaultFromKey && x.name !== 'المفتي') out[x.name] = x.defaultFromKey; }); return out; }
  function names() { return ROWS.map(x => x.name); }
  function isDriver(value) { return !!get(value).driver; }
  const API = { get, list, liveOf: value => get(value).live, readers, readerKinds, satReader, transferBase, defaultFromKeys, names, isDriver, canon, KEY, BUILTIN, base, overlay, setOverlay, trackOf, _clean: clean };
  global.GMTCarrierProfile = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
