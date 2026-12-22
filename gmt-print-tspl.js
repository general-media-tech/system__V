/* gmt-print-tspl.js — تحويل raster مستقلّ عن أي جهاز (PRT-F15a). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GMTPrintTspl = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';
  function bytesOf(rgba, width, height) {
    var data = rgba && rgba.data ? rgba.data : rgba;
    if (!data || !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || data.length < width * height * 4) throw new Error('صورة raster غير صالحة أو فارغة');
    return data;
  }
  function raster(rgba, width, height, whiteBit) {
    var data = bytesOf(rgba, width, height), bytesPerRow = Math.ceil(width / 8), out = new Uint8Array(bytesPerRow * height); if (whiteBit) out.fill(255);
    for (var y = 0; y < height; y++) {
      for (var x = 0; x < width; x++) {
        var i = (y * width + x) * 4, alpha = data[i + 3], lum = .299 * data[i] + .587 * data[i + 1] + .114 * data[i + 2];
        var black = alpha > 0 && lum < 140;
        var mask = 1 << (7 - (x & 7)), ix = y * bytesPerRow + (x >> 3);
        if (whiteBit) { if (black) out[ix] &= (~mask & 255); }
        else if (black) out[ix] |= mask;
      }
    }
    return { data: out, bytesPerRow: bytesPerRow };
  }
  function ascii(s) { return new TextEncoder().encode(s); }
  function concat(parts) {
    var size = parts.reduce(function (n, p) { return n + p.length; }, 0), out = new Uint8Array(size), at = 0;
    parts.forEach(function (p) { out.set(p, at); at += p.length; }); return out;
  }
  function mm(n, d) { var v = Number(n == null ? d : n); if (!Number.isFinite(v) || v <= 0) throw new Error('مقاس الورق غير صالح'); return String(Math.round(v * 100) / 100); }
  function tspl(canvasRGBA, width, height, opts) {
    opts = opts || {}; var r = raster(canvasRGBA, width, height, true), head = 'SIZE ' + mm(opts.widthMm, 100) + ' mm,' + mm(opts.heightMm, 150) + ' mm\r\n' +
      'GAP ' + (Number(opts.gapMm) === 0 && opts.gapMm != null && opts.gapMm !== '' ? '0' : mm(opts.gapMm, 3)) + ' mm,0 mm\r\n' +
      'DENSITY ' + Math.max(1, Math.min(15, Math.round(Number(opts.dens) || 12))) + '\r\n' +
      'SPEED ' + Math.max(1, Math.min(5, Math.round(Number(opts.speed) || 4))) + '\r\nCLS\r\n' +
      'BITMAP 0,0,' + r.bytesPerRow + ',' + height + ',0,';
    var tail = '\r\nPRINT ' + Math.max(1, Math.min(500, Math.round(Number(opts.copies) || 1))) + '\r\n';
    return concat([ascii(head), r.data, ascii(tail)]);
  }
  function escpos(canvasRGBA, width, height, opts) {
    opts = opts || {}; var r = raster(canvasRGBA, width, height, false), w = r.bytesPerRow, h = height;
    if (w > 65535 || h > 65535) throw new Error('الصورة أكبر من حدود أمر ESC/POS raster');
    var copies = Math.max(1, Math.min(500, Math.round(Number(opts.copies) || 1))), parts = [new Uint8Array([0x1b,0x40])];
    for (var c = 0; c < copies; c++) parts.push(new Uint8Array([0x1d,0x76,0x30,0x00,w & 255,(w >> 8) & 255,h & 255,(h >> 8) & 255]), r.data, new Uint8Array([0x0a]));
    return concat(parts);
  }
  return { tspl: tspl, escpos: escpos, raster: raster };
});
