// (🐞 23 ك1) «AudioContext is closed» بالمتجر: المكتبة كانت ماسكة سياق قديم مسكّر ⇒ الصوت بيختفي بعد مكالمة وبيطلع خطأ حرج
const vm = require('vm'), fs = require('fs'), path = require('path'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
let unhandled = 0; process.on('unhandledRejection', () => unhandled++);
class AC { constructor() { this.state = 'running'; this.n = ++AC.made; this.destination = {}; } resume() { return this.state === 'closed' || this.block ? Promise.reject(new Error('AudioContext is closed.')) : (this.state = 'running', Promise.resolve()); }
  decodeAudioData(ab, res, rej) { this.state === 'closed' ? rej(new Error('AudioContext is closed.')) : res({ len: 1 }); } createGain() { return { gain: {}, connect() {} }; }
  createBufferSource() { const c = this; return { playbackRate: {}, connect() {}, start() { if (c.state === 'closed') throw new Error('closed'); AC.started.push(c.n); }, stop() {} }; } } AC.made = 0; AC.started = [];
class XHR { open() {} send() { this.status = 200; this.response = new ArrayBuffer(8); setTimeout(() => this.onload(), 0); } }
const w = { AudioContext: AC, XMLHttpRequest: XHR, localStorage: { getItem: () => 'on' }, matchMedia: () => ({ matches: false }), document: { currentScript: null }, setTimeout, Promise, console }; w.window = w; let eng = new AC(); w.GMTSound = { context: () => eng };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../gmt-sound-lib.js'), 'utf8'), Object.assign(w, { fetch: () => Promise.reject() }));
(async () => {
  const L = w.GMTSoundLib; ok(await L.play('a') === true && AC.started.pop() === 1, 'الصوت عبر سياق المحرّك');
  eng.state = 'closed'; eng = new AC(); ok(await L.play('b') === true && AC.started.pop() === 2, 'المحرّك بدّل السياق (بعد مكالمة) ⇐ المكتبة بتلحقه والصوت شغّال');
  eng.state = 'closed'; ok(await L.play('c') === true && AC.started.pop() === 3, 'سياق المحرّك نفسه مسكّر ⇐ سياق جديد بدل صمت');
  eng = new AC(); eng.state = 'suspended'; eng.block = true; await L.play('a'); await new Promise(r => setTimeout(r, 20)); ok(unhandled === 0, 'رفض resume ما بيطلع خطأ بالسجلّ');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
