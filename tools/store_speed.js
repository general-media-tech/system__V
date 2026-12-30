#!/usr/bin/env node
/* (STO-Y16) قياس أوّل زيارة للمتجر الحيّ بنت بطيء وموبايل ضعيف — قراءة بس، ما بيبعت كتابة. node tools/store_speed.js · KBPS=1200 RTT=250 BASE=… SW=1 */
const { chromium } = require('playwright'); const BASE = process.env.BASE || 'https://general-media-tech.github.io/system__V/'; const KB = +process.env.KBPS || 1200, RTT = +process.env.RTT || 250;
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: process.env.SW ? 'allow' : 'block' }), p = await c.newPage(), s = await c.newCDPSession(p);
  await c.route(/\/(rest|functions)\/v1\//, r => r.request().method() === 'GET' || /rpc\/gmt_(watch|preorder_info|store_catalog|catalog)/.test(r.request().url()) ? r.fallback() : r.abort());
  await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: RTT, downloadThroughput: KB * 128, uploadThroughput: 400 * 128 }); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const R = {}, t0 = Date.now(); s.on('Network.requestWillBeSent', e => { R[e.requestId] = R[e.requestId] || { u: e.request.url, m: e.request.method, s: Date.now() - t0, b: 0 }; }); s.on('Network.loadingFinished', e => { if (R[e.requestId]) { R[e.requestId].b = e.encodedDataLength; R[e.requestId].e = Date.now() - t0; } });
  await p.goto(BASE + (process.env.Q || 'store.html?skip_intro=1'), { waitUntil: 'commit', timeout: 60000 });
  const cards = p.waitForFunction(() => document.querySelectorAll('.pc').length >= 8, null, { timeout: 50000 }).then(() => Date.now() - t0).catch(() => 0), img = p.waitForFunction(() => [...document.querySelectorAll('.pc img')].some(i => i.complete && i.naturalWidth > 1), null, { timeout: 50000 }).then(() => Date.now() - t0).catch(() => 0);
  const T = [await cards, await img]; await p.waitForTimeout(Math.max(0, 40000 - (Date.now() - t0)));
  const L = Object.values(R).filter(x => /^http/.test(x.u)), kb = l => Math.round(l.reduce((a, x) => a + x.b, 0) / 1024);
  console.log('البطاقات', T[0], '· أوّل صورة', T[1], '· طلبات', L.length, '·', kb(L), 'KB · قبل البطاقات', L.filter(x => x.s < T[0]).length, kb(L.filter(x => x.e && x.e <= T[0])), 'KB');
  const sh = u => decodeURIComponent(u).replace(BASE, '').replace(/https:\/\/\w+\.supabase\.co/, '').slice(0, 130), db = L.filter(x => /supabase/.test(x.u) && !/storage/.test(x.u));
  console.log('— القاعدة', db.length); db.sort((a, b) => a.s - b.s).forEach(x => console.log(String(x.s).padStart(6), String((x.e || 0) - x.s).padStart(6), Math.round(x.b / 102.4) / 10 + 'KB', x.m, sh(x.u)));
  console.log('— أكبر الملفّات'); L.filter(x => !db.includes(x)).sort((a, b) => b.b - a.b).slice(0, 22).forEach(x => console.log(String(x.s).padStart(6), Math.round(x.b / 1024) + 'KB', sh(x.u))); await b.close(); })().catch(e => { console.log('✘', e.message.slice(0, 200)); process.exit(1); });
