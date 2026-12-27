/* طابعة القطة الصغيرة YHK-xxxx (حرارية 58مم · 384 نقطة) — ربط مباشر من المتصفّح بلا تطبيقها.
   البروتوكول (من مشاريع مفتوحة مجرّبة على أجهزة YHK): BLE خدمة ISSC · صورة ESC/POS بأمر GS v 0 ·
   أوامر النصّ ما بتنفع ⇒ كلّ شي بينرسم صورة. منع ESC ##UPPG (بيخرّب بعض الأجهزة) — ما منبعته أبداً. */
(function (g) {
  'use strict';
  var W = 384, BPR = W / 8;
  var SVC = '49535343-fe7d-4ae5-8fa9-9fafd205e455', TX = '49535343-8841-43f4-a8d4-ecbe34729bb3', RX = '49535343-1e4d-4bd9-ba61-23c647249616';
  var SPP = '00001101-0000-1000-8000-00805f9b34fb';
  var OPT = [SVC, 0xff00, 0xfff0, 0xae30, 0x18f0];
  var S = { dev: null, tx: null, port: null, writer: null, via: '', info: '', log: [], busy: false };
  function note(t) { S.log.push(t); if (S.log.length > 60) S.log.shift(); if (g.GMTYhk && g.GMTYhk.onlog) g.GMTYhk.onlog(t); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* لوحة ⇐ أسطر نقاط (البت الأعلى = أيسر نقطة · ١ = أسود). dither للصور */
  function bits(rgba, w, h, dither) {
    var gray = new Float32Array(w * h), out = new Uint8Array(BPR * h), x, y, i;
    for (i = 0; i < w * h; i++) { var a = rgba[i * 4 + 3] / 255; gray[i] = 255 - a * (255 - (0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2])); }
    for (y = 0; y < h; y++) for (x = 0; x < w && x < W; x++) {
      i = y * w + x; var black = gray[i] < 128;
      if (black) out[y * BPR + (x >> 3)] |= 0x80 >> (x & 7);
      if (dither) {
        var e = gray[i] - (black ? 0 : 255);
        if (x + 1 < w) gray[i + 1] += e * 7 / 16;
        if (y + 1 < h) { if (x) gray[i + w - 1] += e * 3 / 16; gray[i + w] += e * 5 / 16; if (x + 1 < w) gray[i + w + 1] += e / 16; }
      }
    }
    return out;
  }
  function job(data, h) {
    var head = [0x1b, 0x40, 0x1d, 0x49, 0xf0, 0x19, 0x1d, 0x76, 0x30, 0x00, BPR, 0x00, h & 255, h >> 8];
    var tail = [0x0a, 0x0a, 0x0a, 0x0a];
    var u = new Uint8Array(head.length + data.length + tail.length);
    u.set(head, 0); u.set(data, head.length); u.set(tail, head.length + data.length);
    return u;
  }

  async function findTx(server) {
    var svcs = await server.getPrimaryServices(), first = null, mine = null;
    for (var i = 0; i < svcs.length; i++) {
      var chs = await svcs[i].getCharacteristics();
      for (var j = 0; j < chs.length; j++) {
        var c = chs[j], p = c.properties || {};
        note('خدمة ' + String(svcs[i].uuid).slice(0, 8) + ' · خانة ' + String(c.uuid).slice(0, 8) + (p.write || p.writeWithoutResponse ? ' (كتابة)' : '') + (p.notify ? ' (إشعار)' : ''));
        if (c.uuid === TX) mine = c;
        if (!first && (p.write || p.writeWithoutResponse)) first = c;
        if (c.uuid === RX && p.notify) {
          try { await c.startNotifications(); c.addEventListener('characteristicvaluechanged', function (ev) { S.info = new TextDecoder().decode(ev.target.value); note('ردّ الطابعة: ' + S.info); }); } catch (_) {}
        }
      }
    }
    return mine || first;
  }
  async function connectBle(all) {
    if (!g.navigator || !navigator.bluetooth) throw new Error('هالمتصفّح ما بيدعم البلوتوث — افتح الصفحة بكروم على أندرويد أو الكمبيوتر (مو من داخل تطبيق)');
    var opt = all ? { acceptAllDevices: true, optionalServices: OPT } : { filters: [{ namePrefix: 'YHK' }], optionalServices: OPT };
    var dev = await navigator.bluetooth.requestDevice(opt);
    note('اخترت: ' + (dev.name || 'بلا اسم'));
    var server = await dev.gatt.connect();
    var tx = await findTx(server);
    if (!tx) throw new Error('انربطت بس ما لقيت خانة كتابة — صوّر سجلّ الربط وابعته');
    S.dev = dev; S.tx = tx; S.via = 'ble';
    try { await write(new Uint8Array([0x1e, 0x47, 0x03])); } catch (_) {}
    return dev.name || 'YHK';
  }
  /* البديل: البلوتوث العادي (SPP) عبر Web Serial — لازم تكون الطابعة مقترنة من إعدادات الجهاز */
  async function connectSerial() {
    if (!g.navigator || !navigator.serial) throw new Error('هالمتصفّح ما بيدعم المنفذ التسلسلي');
    var port = await navigator.serial.requestPort({ allowedBluetoothServiceClassIds: [SPP], filters: [{ bluetoothServiceClassId: SPP }] });
    await port.open({ baudRate: 115200 });
    S.port = port; S.writer = port.writable.getWriter(); S.via = 'serial';
    note('انربطت عالبلوتوث العادي');
    return 'YHK (بلوتوث عادي)';
  }
  function connected() { return S.via === 'serial' ? !!S.writer : !!(S.tx && S.dev && S.dev.gatt && S.dev.gatt.connected); }
  function disconnect() {
    try { if (S.writer) { S.writer.releaseLock(); S.port.close(); } } catch (_) {}
    try { if (S.dev && S.dev.gatt.connected) S.dev.gatt.disconnect(); } catch (_) {}
    S.dev = S.tx = S.port = S.writer = null; S.via = '';
  }
  async function write(u, onChunk) {
    var size = S.via === 'serial' ? 256 : 180;
    for (var i = 0; i < u.length; i += size) {
      var part = u.slice(i, i + size);
      if (S.via === 'serial') await S.writer.write(part);
      else if (S.tx.properties && S.tx.properties.writeWithoutResponse) await S.tx.writeValueWithoutResponse(part);
      else await S.tx.writeValue(part);
      if (onChunk) onChunk(Math.min(u.length, i + size), u.length);
      await sleep(u.length > size ? 40 : 0);
    }
  }
  async function printCanvas(cv, o) {
    o = o || {};
    if (!connected()) throw new Error('الطابعة مو مربوطة — اربطها أوّلاً');
    if (S.busy) throw new Error('في طباعة شغّالة — استنّى لتخلص');
    S.busy = true;
    try {
      if (cv.width !== W) { var c2 = document.createElement('canvas'); c2.width = W; c2.height = Math.max(1, Math.round(cv.height * W / cv.width)); var x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, W, c2.height); x2.drawImage(cv, 0, 0, W, c2.height); cv = c2; }
      if (cv.height > 2000) throw new Error('الصورة طويلة كتير — قصّرها');
      var d = cv.getContext('2d').getImageData(0, 0, W, cv.height);
      await write(job(bits(d.data, W, cv.height, !!o.dither), cv.height), o.onChunk);
      await sleep(S.via === 'ble' ? 1500 : 300);
      note('انبعتت الطباعة: ' + cv.height + ' سطر');
    } finally { S.busy = false; }
  }
  function textCanvas(text, size) {
    size = size || 28;
    var m = document.createElement('canvas').getContext('2d'), font = 'bold ' + size + 'px Tahoma, Arial, sans-serif'; m.font = font;
    var lines = [];
    String(text).split('\n').forEach(function (para) {
      var line = '';
      para.split(' ').forEach(function (w) { var t = line ? line + ' ' + w : w; if (line && m.measureText(t).width > W - 8) { lines.push(line); line = w; } else line = t; });
      lines.push(line);
    });
    var lh = Math.round(size * 1.45), cv = document.createElement('canvas'); cv.width = W; cv.height = lines.length * lh + 8;
    var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); x.fillStyle = '#000'; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
    lines.forEach(function (l, i) { x.fillText(l, W / 2, 4 + lh * i + lh / 2, W - 4); });
    return cv;
  }
  g.GMTYhk = { W: W, connectBle: connectBle, connectSerial: connectSerial, connected: connected, disconnect: disconnect, printCanvas: printCanvas, textCanvas: textCanvas, state: S, _bits: bits, _job: job };
})(typeof window !== 'undefined' ? window : globalThis);
