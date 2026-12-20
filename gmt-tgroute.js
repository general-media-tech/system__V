/* (NOTIF-F01a) توجيه تيليغرام بمصدر واحد مع الحفاظ على وجهات GMT الحالية. */
(function (root, factory) {
  'use strict';
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GMTTgRoute = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (root) {
  'use strict';

  var DEFAULTS = {
    admin: '-1003870992994',
    orders: '-1003859889022',
    store: '-1003815557954',
    warranty: '-5536441340'
  };
  var CHANNELS = ['admin', 'orders', 'store', 'warranty'];
  var VALID_CHAT = /^(?:-?\d{5,20}|@[A-Za-z0-9_]{5,32})$/;
  var override = {};

  function validChat(value) {
    return typeof value === 'string' && VALID_CHAT.test(value.trim());
  }

  function cleanOverride(value) {
    var out = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    CHANNELS.forEach(function (name) {
      var candidate = value[name];
      if (validChat(candidate)) out[name] = candidate.trim();
    });
    return out;
  }

  function loadOverride() {
    try {
      if (!root || !root.localStorage) return;
      var raw = root.localStorage.getItem('gmt_tg_channels');
      if (raw) override = cleanOverride(JSON.parse(raw));
    } catch (_) { override = {}; }
  }

  function setOverride(value) {
    override = cleanOverride(value);
    try {
      if (root && root.localStorage) {
        if (value == null) root.localStorage.removeItem('gmt_tg_channels');
        else root.localStorage.setItem('gmt_tg_channels', JSON.stringify(override));
      }
    } catch (_) {}
    return channels();
  }

  function chat(channel) {
    var name = typeof channel === 'string' ? channel : '';
    var candidate = override[name];
    if (validChat(candidate)) return candidate.trim();
    return DEFAULTS[name] || DEFAULTS.admin;
  }

  function channels() {
    var out = {};
    CHANNELS.forEach(function (name) { out[name] = chat(name); });
    return out;
  }

  function describe(value) {
    var valueText = value == null ? '' : String(value).trim();
    if (!valueText) return '—';
    if (valueText.charAt(0) === '@') return '@…' + valueText.slice(-4);
    return '••••' + valueText.slice(-4);
  }

  function send(text, channel, opts) {
    var util = root && root.GMTUtil;
    if (!util || typeof util.tg !== 'function') return Promise.resolve(false);
    return util.tg(text, Object.assign({ token: 'gmt-relay', chat: chat(channel) }, opts || {}));
  }

  loadOverride();
  return {
    DEFAULTS: Object.freeze({
      admin: DEFAULTS.admin,
      orders: DEFAULTS.orders,
      store: DEFAULTS.store,
      warranty: DEFAULTS.warranty
    }),
    chat: chat,
    channels: channels,
    describe: describe,
    send: send,
    setOverride: setOverride
  };
});
