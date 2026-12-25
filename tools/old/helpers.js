/* مساعدات TypeScript للغة القديمة (async · class · نشر) */
var __assign = Object.assign, __extends = function (d, b) { Object.setPrototypeOf(d, b); function F() { this.constructor = d; } d.prototype = b === null ? Object.create(b) : (F.prototype = b.prototype, new F()); };
var __awaiter = function (self, args, P, gen) {
  return new (P || (P = Promise))(function (ok, no) {
    function v(x) { return x instanceof P ? x : new P(function (r) { r(x); }); }
    function go(x) { try { step(gen.next(x)); } catch (e) { no(e); } } function bad(x) { try { step(gen['throw'](x)); } catch (e) { no(e); } }
    function step(r) { if (r.done) ok(r.value); else v(r.value).then(go, bad); }
    step((gen = gen.apply(self, args || [])).next());
  });
};
var __generator = function (self, body) {
  var _ = { label: 0, sent: function () { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = {};
  function verb(n) { return function (v) { return step([n, v]); }; } g.next = verb(0); g['throw'] = verb(1); g['return'] = verb(2);
  if (typeof Symbol === 'function') g[Symbol.iterator] = function () { return this; };
  function step(op) {
    if (f) throw new TypeError('Generator is already executing.');
    while (_) try {
      if (f = 1, y && (t = op[0] & 2 ? y['return'] : op[0] ? y['throw'] || ((t = y['return']) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
      if (y = 0, t) op = [op[0] & 2, t.value];
      switch (op[0]) {
        case 0: case 1: t = op; break;
        case 4: _.label++; return { value: op[1], done: false };
        case 5: _.label++; y = op[1]; op = [0]; continue;
        case 7: op = _.ops.pop(); _.trys.pop(); continue;
        default:
          if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
          if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
          if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
          if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
          if (t[2]) _.ops.pop(); _.trys.pop(); continue;
      }
      op = body.call(self, _);
    } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
    if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
  }
  return g;
};
var __values = function (o) { return o[Symbol.iterator](); }, __read = function (o, n) { var i = o[Symbol.iterator](), r, a = []; while ((n === void 0 || n-- > 0) && !(r = i.next()).done) a.push(r.value); if (r && !r.done && i['return']) i['return'](); return a; };
var __spreadArray = function (to, from) { return to.concat(Array.from(from)); };
var __rest = function (s, e) { var t = {}, p; for (p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0) t[p] = s[p]; return t; };
var __makeTemplateObject = function (c, r) { c.raw = r; return c; }, __spreadArrays = __spreadArray;
