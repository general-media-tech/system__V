'use strict';
const assert = require('node:assert/strict');
const Tspl = require('../../gmt-print-tspl.js');

const width = 16, height = 8;
const rgba = new Uint8ClampedArray(width * height * 4);
for (let i = 0; i < width * height; i++) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 255; rgba[i * 4 + 3] = 255; }
for (const x of [0, 7, 8, 15]) { const i = x * 4; rgba[i] = rgba[i + 1] = rgba[i + 2] = 0; }
const tspl = Tspl.tspl(rgba, width, height, { widthMm: 100, heightMm: 150, gapMm: 3, dens: 12, speed: 4, copies: 1 });
const txt = Buffer.from(tspl).toString('latin1');
assert.match(txt.slice(0, 100), /SIZE 100 mm,150 mm\r\nGAP 3 mm,0 mm\r\nDENSITY 12\r\nSPEED 4\r\nCLS\r\nBITMAP 0,0,2,8,0,/);
const mark = Buffer.from('BITMAP 0,0,2,8,0,', 'ascii');
const at = Buffer.from(tspl).indexOf(mark) + mark.length;
assert.equal(tspl[at], 0x7e, 'TSPL mode 0 uses 1=white and 0=black, byte 1');
assert.equal(tspl[at + 1], 0x7e, 'TSPL mode 0 uses 1=white and 0=black, byte 2');
assert.equal(tspl[at + 2], 0xff, 'empty padded rows stay white');
assert.match(txt.slice(at + width / 8 * height), /\r\nPRINT 1\r\n$/);
const esc = Tspl.escpos(rgba, width, height, { copies: 1 });
assert.deepEqual(Array.from(esc.slice(0, 4)), [0x1b, 0x40, 0x1d, 0x76]);
assert.deepEqual(Array.from(esc.slice(10, 12)), [0x81, 0x81], 'ESC/POS raster uses 1=black');
assert.throws(() => Tspl.tspl([], 0, 0, { widthMm: 100, heightMm: 150 }), /غير صالحة/);
console.log('PASS t_print_tspl — TSPL/ESC-POS binary raster and golden 16×8 bytes');
