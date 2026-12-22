'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const memory = new Map();
const store = { getItem: k => memory.get(k) || null, setItem: (k,v) => memory.set(k,String(v)), removeItem: k => memory.delete(k) };
const sent = [];
const fakeDevice = {
  opened: false, configuration: { interfaces: [{ interfaceNumber: 2, alternates: [{ alternateSetting: 0, endpoints: [{ direction: 'out', endpointNumber: 3 }] }] }] },
  async open(){ this.opened = true; }, async selectConfiguration(){}, async claimInterface(n){ assert.equal(n,2); },
  async transferOut(endpoint, bytes){ assert.equal(endpoint,3); sent.push(bytes); return { status: 'ok' }; }, async releaseInterface(){}, async close(){ this.opened = false; },
  productName: 'Mock printer', manufacturerName: 'Virtual', serialNumber: 'MOCK-01'
};
let usbRequests = 0, serialRequests = 0, serialOpenedRate = 0;
const serialWrites = [];
const fakePort = { writable: { getWriter(){ return { async write(bytes){ serialWrites.push(bytes); }, releaseLock(){} }; } }, async open(opts){ serialOpenedRate = opts.baudRate; }, async close(){} };
const w = { document: {}, localStorage: store, sessionStorage: store, navigator: { usb: { async requestDevice(opts){ usbRequests++; assert.ok(Array.isArray(opts.filters)); return fakeDevice; } }, serial: { async requestPort(){ serialRequests++; return fakePort; } } },
  GMTPrintTspl: require('../../gmt-print-tspl.js'), dispatchEvent() {} };
vm.runInNewContext(fs.readFileSync(require.resolve('../../gmt-print.js'),'utf8'), { window: w, Date, Math, JSON, Promise, isFinite, console });
const cv = { width: 16, height: 8, getContext(){ const data = new Uint8ClampedArray(16*8*4); for(let i=0;i<128;i++){data[i*4]=data[i*4+1]=data[i*4+2]=255;data[i*4+3]=255;} return { getImageData(){ return { data }; } }; } };
(async () => {
  const drv = w.GMTPrint.drivers.usb;
  await drv.connect(); assert.equal(usbRequests,1); assert.equal(drv.info().connected,true); assert.equal(drv.info().name,'Mock printer');
  await drv.print(cv, { language:'TSPL', widthMm:100, heightMm:150, gapMm:3, dens:12, speed:4, copies:1 });
  assert.equal(sent.length,1); assert.ok(sent[0] instanceof Uint8Array); assert.match(Buffer.from(sent[0]).toString('latin1'), /BITMAP 0,0,2,8,0,/);
  await drv.disconnect(); assert.equal(drv.info().connected,false);
  const serialPrinter = w.GMTPrint.addPrinter({ model:'xprinter', conn:'serial', serialBaudRate:19200 });
  w.GMTPrint.setDefaultPrinter(serialPrinter.id);
  await w.GMTPrint.drivers.serial.connect(serialPrinter.id);
  assert.equal(serialRequests,1); assert.equal(serialOpenedRate,19200);
  await w.GMTPrint.drivers.serial.print(cv, { language:'TSPL', widthMm:100, heightMm:150, gapMm:3, dens:12, speed:4, copies:1 });
  assert.equal(serialWrites.length,1); assert.ok(serialWrites[0] instanceof Uint8Array);
  await w.GMTPrint.drivers.serial.disconnect();
  console.log('PASS t_print_usb_driver — mocked WebUSB and Web Serial request, interface and binary transfers only');
})().catch(e => { console.error(e); process.exitCode = 1; });
