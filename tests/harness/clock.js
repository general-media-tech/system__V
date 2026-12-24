// بروفة تاريخ: GMT_CLOCK=2027-01-01T09:00:00Z node -r ./tests/harness/clock.js tests/harness/t_x.js  (+ mock_clock.py لنفس الساعة)
const T = Date.parse(process.env.GMT_CLOCK || ''); if (!T) return;
const SRC = 'var T=' + T + ',R=Date,s=R.now();function D(...a){if(!new.target)return new R(T+(R.now()-s)).toString();var n=new.target===D?D:new.target;return a.length?Reflect.construct(R,a,n):Reflect.construct(R,[T+(R.now()-s)],n)}D.prototype=R.prototype;Object.setPrototypeOf(D,R);D.now=function(){return T+(R.now()-s)};D.parse=R.parse;D.UTC=R.UTC;R.prototype.constructor=D;';
global.Date = new Function(SRC + 'return D;')();
const pw = require('playwright'), L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => { const b = await L(...a), n = b.newContext.bind(b); b.newContext = async (...c) => { const x = await n(...c); await x.addInitScript('(function(){' + SRC + 'window.Date=D;})();'); return x; }; return b; };
