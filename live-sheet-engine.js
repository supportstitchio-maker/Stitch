/* Stittch live spreadsheet: the formula engine and statistics (no screen code here).
   Formulas work like Excel: =SUM(A1:A10), =AVERAGE(B:B) style ranges, cross-sheet refs like 'Sheet 2'!A1,
   and the functions economics students use most, including CORREL, SLOPE, INTERCEPT, RSQ and STDEV. */
(function(){
  'use strict';
  var LW = window.LW;
  function E(code){ this.e = code; }
  E.prototype.toString = function(){ return this.e; };
  var ERR = { val: function(){ return new E('#VALUE!'); }, div: function(){ return new E('#DIV/0!'); }, ref: function(){ return new E('#REF!'); }, name: function(){ return new E('#NAME?'); }, na: function(){ return new E('#N/A'); }, num: function(){ return new E('#NUM!'); }, cyc: function(){ return new E('#CYCLE!'); } };
  function isE(v){ return v instanceof E; }

  /* ---------- A1 helpers ---------- */
  function colName(c){ var s = ''; c = c + 1; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function colIndex(s){ var n = 0; s = s.toUpperCase(); for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n - 1; }
  function a1(r, c){ return colName(c) + (r + 1); }
  function parseA1(s){ var m = /^\$?([A-Za-z]{1,3})\$?(\d{1,6})$/.exec(String(s).trim()); return m ? { r: parseInt(m[2], 10) - 1, c: colIndex(m[1]) } : null; }
  function parseRange(s){ var p = String(s).trim().split(':'); var a = parseA1(p[0]); if (!a) return null; var b = p[1] ? parseA1(p[1]) : a; if (!b) return null; return { r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) }; }
  function rangeA1(g){ return a1(g.r1, g.c1) + (g.r1 === g.r2 && g.c1 === g.c2 ? '' : ':' + a1(g.r2, g.c2)); }

  /* ---------- tokenizer and parser ---------- */
  var cache = {};
  function tokenize(src){
    var t = [], i = 0, s = src;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"') { var j = i + 1, str = ''; while (j < s.length) { if (s[j] === '"') { if (s[j + 1] === '"') { str += '"'; j += 2; continue; } break; } str += s[j++]; } t.push({ t: 'str', v: str }); i = j + 1; continue; }
      if (/[0-9.]/.test(ch)) { var m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (m) { t.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; } }
      if (ch === "'") { var k = s.indexOf("'!", i + 1); if (k > 0) { t.push({ t: 'sheet', v: s.slice(i + 1, k).replace(/''/g, "'") }); i = k + 2; continue; } }
      // $A$1, $A1 and $A:$A (the $ keeps a reference in place when a formula is copied)
      if (ch === '$') { var fx = /^\$[A-Za-z]{1,3}\$?\d{1,6}(?![A-Za-z0-9_(])/.exec(s.slice(i)); if (fx) { t.push({ t: 'ref', v: fx[0] }); i += fx[0].length; continue; } var fc = /^\$[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}\b/.exec(s.slice(i)); if (fc) { t.push({ t: 'cols', v: fc[0] }); i += fc[0].length; continue; } }
      var w = /^[A-Za-z_\\][A-Za-z0-9_.]*/.exec(s.slice(i));
      if (w) {
        var word = w[0], after = s[i + word.length];
        if (after === '!') { t.push({ t: 'sheet', v: word }); i += word.length + 1; continue; }
        var ref = /^\$?[A-Za-z]{1,3}\$?\d{1,6}/.exec(s.slice(i));
        if (ref && !/[A-Za-z0-9_(]/.test(s[i + ref[0].length] || '')) { t.push({ t: 'ref', v: ref[0] }); i += ref[0].length; continue; }
        if (after === '(') { t.push({ t: 'fn', v: word.toUpperCase() }); i += word.length + 1; continue; }
        var up = word.toUpperCase();
        if (up === 'TRUE' || up === 'FALSE') { t.push({ t: 'bool', v: up === 'TRUE' }); i += word.length; continue; }
        // whole column like A:A
        var colr = /^\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}\b/.exec(s.slice(i));
        if (colr) { t.push({ t: 'cols', v: colr[0] }); i += colr[0].length; continue; }
        t.push({ t: 'name', v: up }); i += word.length; continue;
      }
      var two = s.substr(i, 2);
      if (two === '<=' || two === '>=' || two === '<>') { t.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/^&=<>%(),;:'.indexOf(ch) >= 0) { t.push({ t: ch === '(' || ch === ')' ? ch : ch === ',' || ch === ';' ? ',' : ch === ':' ? ':' : 'op', v: ch }); i++; continue; }
      throw new Error('bad');
    }
    return t;
  }
  function parse(src){
    if (cache[src]) return cache[src];
    var toks = tokenize(src), p = 0;
    function peek(){ return toks[p]; }
    function take(){ return toks[p++]; }
    function expr(){ return cmp(); }
    function cmp(){ var a = cat(); while (peek() && peek().t === 'op' && ['=','<>','<','>','<=','>='].indexOf(peek().v) >= 0) { var o = take().v; a = { k: 'bin', o: o, a: a, b: cat() }; } return a; }
    function cat(){ var a = add(); while (peek() && peek().t === 'op' && peek().v === '&') { take(); a = { k: 'bin', o: '&', a: a, b: add() }; } return a; }
    function add(){ var a = mul(); while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) { var o = take().v; a = { k: 'bin', o: o, a: a, b: mul() }; } return a; }
    function mul(){ var a = pow(); while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) { var o = take().v; a = { k: 'bin', o: o, a: a, b: pow() }; } return a; }
    function pow(){ var a = un(); while (peek() && peek().t === 'op' && peek().v === '^') { take(); a = { k: 'bin', o: '^', a: a, b: un() }; } return a; }
    function un(){ if (peek() && peek().t === 'op' && (peek().v === '-' || peek().v === '+')) { var o = take().v; var x = un(); return o === '-' ? { k: 'neg', a: x } : x; } return post(); }
    function post(){ var a = prim(); while (peek() && peek().t === 'op' && peek().v === '%') { take(); a = { k: 'pct', a: a }; } return a; }
    function prim(){
      var tk = take(); if (!tk) throw new Error('end');
      if (tk.t === 'num') return { k: 'num', v: tk.v };
      if (tk.t === 'str') return { k: 'str', v: tk.v };
      if (tk.t === 'bool') return { k: 'bool', v: tk.v };
      if (tk.t === '(') { var e = expr(); if (!peek() || peek().t !== ')') throw new Error(')'); take(); return e; }
      var sheet = null;
      if (tk.t === 'sheet') { sheet = tk.v; tk = take(); if (!tk) throw new Error('ref'); }
      if (tk.t === 'ref') {
        var a = parseA1(tk.v);
        if (peek() && peek().t === ':' && toks[p + 1] && toks[p + 1].t === 'ref') { take(); var b = parseA1(take().v); return { k: 'rng', s: sheet, r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) }; }
        return { k: 'ref', s: sheet, r: a.r, c: a.c };
      }
      if (tk.t === 'cols') { var cp = tk.v.replace(/\$/g, '').split(':'); var x1 = colIndex(cp[0]), x2 = colIndex(cp[1]); return { k: 'rng', s: sheet, r1: 0, c1: Math.min(x1, x2), r2: 99999, c2: Math.max(x1, x2), whole: true }; }
      if (tk.t === 'fn') {
        var args = [];
        if (peek() && peek().t === ')') { take(); return { k: 'fn', n: tk.v, args: args }; }
        while (true) {
          if (peek() && (peek().t === ',' || peek().t === ')')) args.push({ k: 'blank' }); else args.push(expr());
          var nx = take(); if (!nx) throw new Error(')');
          if (nx.t === ')') break; if (nx.t !== ',') throw new Error(',');
        }
        return { k: 'fn', n: tk.v, args: args };
      }
      if (tk.t === 'name') return { k: 'name', v: tk.v };
      throw new Error('?');
    }
    var root = expr(); if (p < toks.length) throw new Error('extra');
    cache[src] = root; return root;
  }

  /* ---------- values ---------- */
  function literal(raw){
    if (raw == null) return null;
    var s = String(raw);
    if (s === '') return null;
    var t = s.trim();
    if (/^[-+]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?(e[-+]?\d+)?%?$/i.test(t) && /\d/.test(t)) { var pc = /%$/.test(t); var n = parseFloat(t.replace(/[,%]/g, '')); return pc ? n / 100 : n; }
    var cur = /^[-]?[₵$€£]\s?-?[\d,]+(\.\d+)?$/.exec(t); if (cur) return parseFloat(t.replace(/[₵$€£,\s]/g, ''));
    if (/^true$/i.test(t)) return true; if (/^false$/i.test(t)) return false;
    return s;
  }
  function num(v){ if (isE(v)) return v; if (v == null || v === '') return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; var n = literal(v); return typeof n === 'number' ? n : ERR.val(); }
  function str(v){ if (v == null) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; if (typeof v === 'number') return fmtGeneral(v); return String(v); }
  function truthy(v){ if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v == null || v === '') return false; if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; return ERR.val(); }
  function fmtGeneral(n){ if (!isFinite(n)) return '#NUM!'; if (Number.isInteger(n)) return String(n); var a = Math.abs(n); if (a !== 0 && (a < 1e-6 || a >= 1e12)) return n.toExponential(4); return String(parseFloat(n.toPrecision(10))); }

  /* ---------- the engine ---------- */
  function Engine(host){ this.h = host; this.memo = {}; this.stack = {}; }
  Engine.prototype.reset = function(){ this.memo = {}; this.stack = {}; };
  Engine.prototype.cell = function(sid, r, c){
    var key = sid + '|' + r + '|' + c;
    if (key in this.memo) return this.memo[key];
    var raw = this.h.raw(sid, r, c);
    if (typeof raw === 'string' && raw[0] === '=' && raw.length > 1) {
      if (this.stack[key]) return ERR.cyc();
      this.stack[key] = 1;
      var v;
      try { v = this.ev(parse(raw.slice(1)), sid); if (v && v.rng) v = this.rngVals(v)[0] ? this.rngVals(v)[0][0] : null; } catch (e) { v = e instanceof E ? e : new E('#ERROR!'); }
      delete this.stack[key];
      if (v === null) v = 0;
      this.memo[key] = v; return v;
    }
    var lv = literal(raw); this.memo[key] = lv; return lv;
  };
  Engine.prototype.sid = function(name, cur){ if (!name) return cur; var s = this.h.sheetByName(name); if (!s) throw ERR.ref(); return s; };
  Engine.prototype.rngVals = function(g){
    var r2 = g.r2, c2 = g.c2; if (g.whole || r2 > 5000) { var u = this.h.used(g.sid); r2 = Math.min(r2, u.r); }
    var out = []; for (var r = g.r1; r <= r2; r++) { var row = []; for (var c = g.c1; c <= c2; c++) row.push(this.cell(g.sid, r, c)); out.push(row); } return out;
  };
  Engine.prototype.ev = function(n, sid){
    var self = this;
    switch (n.k) {
      case 'num': case 'str': case 'bool': return n.v;
      case 'blank': return null;
      case 'ref': return this.cell(this.sid(n.s, sid), n.r, n.c);
      case 'rng': return { rng: true, sid: this.sid(n.s, sid), r1: n.r1, c1: n.c1, r2: n.r2, c2: n.c2, whole: n.whole };
      case 'neg': var a = num(this.scalar(n.a, sid)); return isE(a) ? a : -a;
      case 'pct': var b = num(this.scalar(n.a, sid)); return isE(b) ? b : b / 100;
      case 'name': if (n.v === 'PI') return Math.PI; throw ERR.name();
      case 'bin':
        var x = this.scalar(n.a, sid), y = this.scalar(n.b, sid);
        if (n.o === '&') { if (isE(x)) return x; if (isE(y)) return y; return str(x) + str(y); }
        if (['=','<>','<','>','<=','>='].indexOf(n.o) >= 0) { if (isE(x)) return x; if (isE(y)) return y; return compare(x, y, n.o); }
        var p = num(x), q = num(y); if (isE(p)) return p; if (isE(q)) return q;
        switch (n.o) { case '+': return p + q; case '-': return p - q; case '*': return p * q; case '/': return q === 0 ? ERR.div() : p / q; case '^': var rr = Math.pow(p, q); return isFinite(rr) ? rr : ERR.num(); }
        return ERR.val();
      case 'fn':
        var f = FN[n.n.replace(/^_XLFN\./, '')];
        if (!f) return ERR.name();
        var args = n.args.map(function(a){ return self.ev(a, sid); });
        return f.call(self, args, sid);
    }
    return ERR.val();
  };
  Engine.prototype.scalar = function(node, sid){ var v = this.ev(node, sid); if (v && v.rng) { var vals = this.rngVals(v); return vals.length && vals[0].length ? vals[0][0] : null; } return v; };
  function compare(x, y, o){
    var a = x == null ? (typeof y === 'number' ? 0 : '') : x, b = y == null ? (typeof x === 'number' ? 0 : '') : y, d;
    if (typeof a === 'string' && typeof b === 'string') { a = a.toLowerCase(); b = b.toLowerCase(); d = a < b ? -1 : a > b ? 1 : 0; }
    else if (typeof a === 'number' && typeof b === 'number') d = a - b;
    else if (typeof a === 'boolean' && typeof b === 'boolean') d = (a ? 1 : 0) - (b ? 1 : 0);
    else d = (typeof a === 'number' ? 0 : typeof a === 'string' ? 1 : 2) - (typeof b === 'number' ? 0 : typeof b === 'string' ? 1 : 2);
    return o === '=' ? d === 0 : o === '<>' ? d !== 0 : o === '<' ? d < 0 : o === '>' ? d > 0 : o === '<=' ? d <= 0 : d >= 0;
  }

  /* ---------- function library ---------- */
  function flat(eng, args, opt){
    // numbers from ranges skip text and blanks (like Excel); typed values are converted
    var out = [];
    for (var i = 0; i < args.length; i++) {
      var a = args[i];
      if (a && a.rng) { var v = eng.rngVals(a); for (var r = 0; r < v.length; r++) for (var c = 0; c < v[r].length; c++) { var x = v[r][c]; if (isE(x)) throw x; if (typeof x === 'number') out.push(x); else if (opt && opt.all && x != null && x !== '') out.push(x); } }
      else if (isE(a)) throw a;
      else if (a == null) { if (opt && opt.blanks) out.push(0); }
      else if (opt && opt.all) out.push(a);
      else { var n2 = num(a); if (isE(n2)) throw n2; out.push(n2); }
    }
    return out;
  }
  function grid(eng, a){ if (a && a.rng) return eng.rngVals(a); return [[a]]; }
  function colvec(eng, a){ return [].concat.apply([], grid(eng, a)); }
  function pairs(eng, a, b){ var x = colvec(eng, a), y = colvec(eng, b); if (x.length !== y.length) throw ERR.na(); var px = [], py = []; for (var i = 0; i < x.length; i++) if (typeof x[i] === 'number' && typeof y[i] === 'number') { px.push(x[i]); py.push(y[i]); } return [px, py]; }
  function mean(a){ return a.reduce(function(s, v){ return s + v; }, 0) / a.length; }
  function vari(a, pop){ if (a.length < (pop ? 1 : 2)) throw ERR.div(); var m = mean(a); return a.reduce(function(s, v){ return s + (v - m) * (v - m); }, 0) / (a.length - (pop ? 0 : 1)); }
  function median(a){ var s = a.slice().sort(function(x, y){ return x - y; }), n = s.length; if (!n) throw ERR.num(); return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
  function percentile(a, k){ var s = a.slice().sort(function(x, y){ return x - y; }); if (!s.length || k < 0 || k > 1) throw ERR.num(); var h = (s.length - 1) * k, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] == null ? s[lo] : s[lo + 1]) - s[lo]); }
  function crit(c){
    if (typeof c === 'number' || typeof c === 'boolean') return function(v){ return v === c || (typeof v === 'string' && literal(v) === c); };
    var s = String(c == null ? '' : c), m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(s), op = m[1] || '=', rhs = m[2], rn = literal(rhs);
    if (typeof rn === 'number') return function(v){ if (typeof v !== 'number') return op === '<>'; return compare(v, rn, op); };
    if (/[*?]/.test(rhs) && (op === '=' || op === '<>')) { var re = new RegExp('^' + rhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); return function(v){ var ok = re.test(v == null ? '' : String(v)); return op === '=' ? ok : !ok; }; }
    if (rhs === '' && op === '=') return function(v){ return v == null || v === ''; };
    return function(v){ return compare(v == null ? '' : typeof v === 'number' ? String(v) : v, rhs, op); };
  }
  function ifs(eng, args, valIdx, start){
    // returns the numbers in the value range whose rows match every (range, criteria) pair
    var vals = valIdx == null ? null : colvec(eng, args[valIdx]), conds = [];
    for (var i = start; i < args.length; i += 2) conds.push([colvec(eng, args[i]), crit(args[i + 1])]);
    var out = [], n = vals ? vals.length : conds[0][0].length;
    for (var k = 0; k < n; k++) { if (conds.every(function(c){ return c[1](c[0][k]); })) out.push(vals ? vals[k] : 1); }
    return out;
  }
  var SER0 = Date.UTC(1899, 11, 30);
  function toSerial(d){ return (d - SER0) / 86400000; }
  function fromSerial(n){ return new Date(SER0 + Math.round(n * 86400000)); }
  function wrap(fn){ return function(a, sid){ try { return fn.call(this, a, sid); } catch (e) { if (isE(e)) return e; return ERR.val(); } }; }
  var FN = {}, DOCS = {};
  function def(names, help, fn){ names.split(' ').forEach(function(n){ FN[n] = wrap(fn); }); DOCS[names.split(' ')[0]] = help; }
  def('SUM', 'SUM(number1, ...) adds numbers', function(a){ return flat(this, a).reduce(function(s, v){ return s + v; }, 0); });
  def('AVERAGE MEAN', 'AVERAGE(number1, ...) the mean', function(a){ var f = flat(this, a); if (!f.length) throw ERR.div(); return mean(f); });
  def('MIN', 'MIN(number1, ...) smallest value', function(a){ var f = flat(this, a); return f.length ? Math.min.apply(null, f) : 0; });
  def('MAX', 'MAX(number1, ...) largest value', function(a){ var f = flat(this, a); return f.length ? Math.max.apply(null, f) : 0; });
  def('COUNT', 'COUNT(value1, ...) how many numbers', function(a){ var eng = this, n = 0; a.forEach(function(x){ if (x && x.rng) eng.rngVals(x).forEach(function(r){ r.forEach(function(v){ if (typeof v === 'number') n++; }); }); else if (typeof num(x) === 'number' && x != null) n++; }); return n; });
  def('COUNTA', 'COUNTA(value1, ...) how many cells are not empty', function(a){ var eng = this, n = 0; a.forEach(function(x){ if (x && x.rng) eng.rngVals(x).forEach(function(r){ r.forEach(function(v){ if (v != null && v !== '') n++; }); }); else if (x != null) n++; }); return n; });
  def('COUNTBLANK', 'COUNTBLANK(range) how many cells are empty', function(a){ var n = 0; grid(this, a[0]).forEach(function(r){ r.forEach(function(v){ if (v == null || v === '') n++; }); }); return n; });
  def('PRODUCT', 'PRODUCT(number1, ...) multiplies numbers', function(a){ return flat(this, a).reduce(function(s, v){ return s * v; }, 1); });
  def('MEDIAN', 'MEDIAN(number1, ...) the middle value', function(a){ return median(flat(this, a)); });
  def('MODE MODE.SNGL', 'MODE(number1, ...) the most common value', function(a){ var f = flat(this, a), c = {}, best = null, bc = 1; f.forEach(function(v){ c[v] = (c[v] || 0) + 1; if (c[v] > bc) { bc = c[v]; best = v; } }); if (best == null) throw ERR.na(); return best; });
  def('STDEV STDEV.S', 'STDEV(number1, ...) sample standard deviation', function(a){ return Math.sqrt(vari(flat(this, a))); });
  def('STDEV.P STDEVP', 'STDEV.P(number1, ...) population standard deviation', function(a){ return Math.sqrt(vari(flat(this, a), true)); });
  def('VAR VAR.S', 'VAR(number1, ...) sample variance', function(a){ return vari(flat(this, a)); });
  def('VAR.P VARP', 'VAR.P(number1, ...) population variance', function(a){ return vari(flat(this, a), true); });
  def('GEOMEAN', 'GEOMEAN(number1, ...) geometric mean', function(a){ var f = flat(this, a); if (f.some(function(v){ return v <= 0; })) throw ERR.num(); return Math.exp(mean(f.map(Math.log))); });
  def('SUMSQ', 'SUMSQ(number1, ...) sum of squares', function(a){ return flat(this, a).reduce(function(s, v){ return s + v * v; }, 0); });
  def('LARGE', 'LARGE(range, k) the k-th largest', function(a){ var f = flat(this, [a[0]]).sort(function(x, y){ return y - x; }), k = num(a[1]); if (k < 1 || k > f.length) throw ERR.num(); return f[k - 1]; });
  def('SMALL', 'SMALL(range, k) the k-th smallest', function(a){ var f = flat(this, [a[0]]).sort(function(x, y){ return x - y; }), k = num(a[1]); if (k < 1 || k > f.length) throw ERR.num(); return f[k - 1]; });
  def('RANK RANK.EQ', 'RANK(number, range, [order]) position in a list', function(a){ var v = num(a[0]), f = flat(this, [a[1]]), asc = a[2] != null && num(a[2]) !== 0; if (f.indexOf(v) < 0) throw ERR.na(); return 1 + f.filter(function(x){ return asc ? x < v : x > v; }).length; });
  def('PERCENTILE PERCENTILE.INC', 'PERCENTILE(range, k) k between 0 and 1', function(a){ return percentile(flat(this, [a[0]]), num(a[1])); });
  def('QUARTILE QUARTILE.INC', 'QUARTILE(range, quart) quart 0 to 4', function(a){ return percentile(flat(this, [a[0]]), num(a[1]) / 4); });
  def('ROUND', 'ROUND(number, digits)', function(a){ var d = a[1] == null ? 0 : num(a[1]), m = Math.pow(10, d); return Math.round(num(a[0]) * m + (num(a[0]) >= 0 ? 1e-9 : -1e-9)) / m; });
  def('ROUNDUP', 'ROUNDUP(number, digits)', function(a){ var d = num(a[1] || 0), m = Math.pow(10, d), x = num(a[0]); return (x >= 0 ? Math.ceil(x * m - 1e-9) : -Math.ceil(-x * m - 1e-9)) / m; });
  def('ROUNDDOWN', 'ROUNDDOWN(number, digits)', function(a){ var d = num(a[1] || 0), m = Math.pow(10, d), x = num(a[0]); return (x >= 0 ? Math.floor(x * m + 1e-9) : -Math.floor(-x * m + 1e-9)) / m; });
  def('INT', 'INT(number) rounds down to a whole number', function(a){ return Math.floor(num(a[0])); });
  def('ABS', 'ABS(number)', function(a){ return Math.abs(num(a[0])); });
  def('SQRT', 'SQRT(number)', function(a){ var x = num(a[0]); if (x < 0) throw ERR.num(); return Math.sqrt(x); });
  def('POWER', 'POWER(number, power)', function(a){ return Math.pow(num(a[0]), num(a[1])); });
  def('EXP', 'EXP(number) e to the power', function(a){ return Math.exp(num(a[0])); });
  def('LN', 'LN(number) natural log', function(a){ var x = num(a[0]); if (x <= 0) throw ERR.num(); return Math.log(x); });
  def('LOG', 'LOG(number, [base])', function(a){ var x = num(a[0]), b = a[1] == null ? 10 : num(a[1]); if (x <= 0) throw ERR.num(); return Math.log(x) / Math.log(b); });
  def('LOG10', 'LOG10(number)', function(a){ var x = num(a[0]); if (x <= 0) throw ERR.num(); return Math.log10(x); });
  def('MOD', 'MOD(number, divisor)', function(a){ var d = num(a[1]); if (d === 0) throw ERR.div(); var x = num(a[0]); return x - d * Math.floor(x / d); });
  def('PI', 'PI()', function(){ return Math.PI; });
  def('RAND', 'RAND() random number 0 to 1', function(){ return Math.random(); });
  def('RANDBETWEEN', 'RANDBETWEEN(bottom, top)', function(a){ var lo = Math.ceil(num(a[0])), hi = Math.floor(num(a[1])); return lo + Math.floor(Math.random() * (hi - lo + 1)); });
  def('IF', 'IF(test, value if true, value if false)', function(a){ var t = truthy(a[0]); if (isE(t)) return t; var v = t ? a[1] : (a.length > 2 ? a[2] : false); return v === undefined ? (t ? true : false) : v; });
  def('IFERROR', 'IFERROR(value, value if error)', function(a){ return isE(a[0]) ? a[1] : a[0]; });
  def('IFS', 'IFS(test1, value1, ...)', function(a){ for (var i = 0; i < a.length; i += 2) if (truthy(a[i]) === true) return a[i + 1]; throw ERR.na(); });
  def('AND', 'AND(test1, ...)', function(a){ return flat(this, a, { all: true }).every(function(v){ return truthy(v) === true; }); });
  def('OR', 'OR(test1, ...)', function(a){ return flat(this, a, { all: true }).some(function(v){ return truthy(v) === true; }); });
  def('NOT', 'NOT(test)', function(a){ return !truthy(a[0]); });
  def('SUMIF', 'SUMIF(range, criteria, [sum range])', function(a){ var r = colvec(this, a[0]), s = a[2] ? colvec(this, a[2]) : r, f = crit(a[1]), t = 0; r.forEach(function(v, i){ if (f(v) && typeof s[i] === 'number') t += s[i]; }); return t; });
  def('COUNTIF', 'COUNTIF(range, criteria)', function(a){ var f = crit(a[1]); return colvec(this, a[0]).filter(function(v){ return f(v); }).length; });
  def('AVERAGEIF', 'AVERAGEIF(range, criteria, [average range])', function(a){ var r = colvec(this, a[0]), s = a[2] ? colvec(this, a[2]) : r, f = crit(a[1]), l = []; r.forEach(function(v, i){ if (f(v) && typeof s[i] === 'number') l.push(s[i]); }); if (!l.length) throw ERR.div(); return mean(l); });
  def('SUMIFS', 'SUMIFS(sum range, range1, criteria1, ...)', function(a){ return ifs(this, a, 0, 1).filter(function(v){ return typeof v === 'number'; }).reduce(function(s, v){ return s + v; }, 0); });
  def('COUNTIFS', 'COUNTIFS(range1, criteria1, ...)', function(a){ return ifs(this, a, null, 0).length; });
  def('AVERAGEIFS', 'AVERAGEIFS(average range, range1, criteria1, ...)', function(a){ var l = ifs(this, a, 0, 1).filter(function(v){ return typeof v === 'number'; }); if (!l.length) throw ERR.div(); return mean(l); });
  def('MINIFS', 'MINIFS(min range, range1, criteria1, ...)', function(a){ var l = ifs(this, a, 0, 1).filter(function(v){ return typeof v === 'number'; }); return l.length ? Math.min.apply(null, l) : 0; });
  def('MAXIFS', 'MAXIFS(max range, range1, criteria1, ...)', function(a){ var l = ifs(this, a, 0, 1).filter(function(v){ return typeof v === 'number'; }); return l.length ? Math.max.apply(null, l) : 0; });
  def('SUMPRODUCT', 'SUMPRODUCT(range1, range2, ...)', function(a){ var eng = this, vs = a.map(function(x){ return colvec(eng, x); }), n = vs[0].length, t = 0; for (var i = 0; i < n; i++) { var p = 1; for (var j = 0; j < vs.length; j++) p *= typeof vs[j][i] === 'number' ? vs[j][i] : 0; t += p; } return t; });
  def('VLOOKUP', 'VLOOKUP(value, table, column, [approximate])', function(a){ var g = grid(this, a[1]), col = num(a[2]) - 1, approx = a.length > 3 && a[3] != null ? truthy(a[3]) === true : true, v = a[0]; if (col < 0 || (g[0] && col >= g[0].length)) throw ERR.ref(); var hit = -1; for (var i = 0; i < g.length; i++) { if (compare(g[i][0], v, '=')) { hit = i; break; } if (approx && typeof v === 'number' && typeof g[i][0] === 'number' && g[i][0] <= v) hit = i; } if (hit < 0) throw ERR.na(); return g[hit][col]; });
  def('HLOOKUP', 'HLOOKUP(value, table, row, [approximate])', function(a){ var g = grid(this, a[1]), row = num(a[2]) - 1, v = a[0]; for (var i = 0; i < (g[0] || []).length; i++) if (compare(g[0][i], v, '=')) return (g[row] || [])[i]; throw ERR.na(); });
  def('INDEX', 'INDEX(range, row, [column])', function(a){ var g = grid(this, a[0]), r = num(a[1]) || 1, c = a[2] == null ? 1 : num(a[2]) || 1; if (g.length === 1 && a[2] == null) { c = r; r = 1; } var row = g[r - 1]; if (!row || row[c - 1] === undefined) throw ERR.ref(); return row[c - 1]; });
  def('MATCH', 'MATCH(value, range, [type])', function(a){ var l = colvec(this, a[1]), t = a[2] == null ? 1 : num(a[2]); for (var i = 0; i < l.length; i++) if (compare(l[i], a[0], '=')) return i + 1; if (t === 1) { var best = -1; l.forEach(function(v, i){ if (typeof v === 'number' && v <= a[0]) best = i; }); if (best >= 0) return best + 1; } throw ERR.na(); });
  def('XLOOKUP', 'XLOOKUP(value, look range, return range, [if not found])', function(a){ var l = colvec(this, a[1]), r = colvec(this, a[2]); for (var i = 0; i < l.length; i++) if (compare(l[i], a[0], '=')) return r[i]; if (a.length > 3) return a[3]; throw ERR.na(); });
  def('CONCAT CONCATENATE', 'CONCAT(text1, ...) joins text', function(a){ return flat(this, a, { all: true }).map(str).join(''); });
  def('TEXTJOIN', 'TEXTJOIN(delimiter, ignore empty, text1, ...)', function(a){ var d = str(a[0]), ign = truthy(a[1]) === true; return flat(this, a.slice(2), { all: true, blanks: !ign }).map(str).filter(function(x){ return !ign || x !== ''; }).join(d); });
  def('LEFT', 'LEFT(text, [count])', function(a){ return str(a[0]).slice(0, a[1] == null ? 1 : num(a[1])); });
  def('RIGHT', 'RIGHT(text, [count])', function(a){ var s = str(a[0]), n = a[1] == null ? 1 : num(a[1]); return n ? s.slice(-n) : ''; });
  def('MID', 'MID(text, start, count)', function(a){ return str(a[0]).substr(num(a[1]) - 1, num(a[2])); });
  def('LEN', 'LEN(text)', function(a){ return str(a[0]).length; });
  def('UPPER', 'UPPER(text)', function(a){ return str(a[0]).toUpperCase(); });
  def('LOWER', 'LOWER(text)', function(a){ return str(a[0]).toLowerCase(); });
  def('PROPER', 'PROPER(text)', function(a){ return str(a[0]).toLowerCase().replace(/\b\w/g, function(c){ return c.toUpperCase(); }); });
  def('TRIM', 'TRIM(text)', function(a){ return str(a[0]).replace(/\s+/g, ' ').trim(); });
  def('VALUE', 'VALUE(text)', function(a){ return num(a[0]); });
  def('TEXT', 'TEXT(value, format)', function(a){ return formatValue(num(a[0]), fmtFromCode(str(a[1]))); });
  def('TODAY', 'TODAY()', function(){ var d = new Date(); return Math.floor(toSerial(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); });
  def('NOW', 'NOW()', function(){ return toSerial(Date.now() - new Date().getTimezoneOffset() * 60000); });
  def('DATE', 'DATE(year, month, day)', function(a){ return toSerial(Date.UTC(num(a[0]), num(a[1]) - 1, num(a[2]))); });
  def('YEAR', 'YEAR(date)', function(a){ return fromSerial(num(a[0])).getUTCFullYear(); });
  def('MONTH', 'MONTH(date)', function(a){ return fromSerial(num(a[0])).getUTCMonth() + 1; });
  def('DAY', 'DAY(date)', function(a){ return fromSerial(num(a[0])).getUTCDate(); });
  def('CORREL PEARSON', 'CORREL(range1, range2) correlation', function(a){ var p = pairs(this, a[0], a[1]), x = p[0], y = p[1]; if (x.length < 2) throw ERR.div(); var mx = mean(x), my = mean(y), sxy = 0, sxx = 0, syy = 0; for (var i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); syy += (y[i] - my) * (y[i] - my); } if (!sxx || !syy) throw ERR.div(); return sxy / Math.sqrt(sxx * syy); });
  def('SLOPE', 'SLOPE(known y, known x) slope of the line', function(a){ var p = pairs(this, a[1], a[0]), x = p[0], y = p[1], mx = mean(x), my = mean(y), sxy = 0, sxx = 0; for (var i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); } if (!sxx) throw ERR.div(); return sxy / sxx; });
  def('INTERCEPT', 'INTERCEPT(known y, known x)', function(a){ var p = pairs(this, a[1], a[0]), x = p[0], y = p[1], b = FN.SLOPE.call(this, a); if (isE(b)) return b; return mean(y) - b * mean(x); });
  def('RSQ', 'RSQ(known y, known x) R squared', function(a){ var r = FN.CORREL.call(this, [a[0], a[1]]); return isE(r) ? r : r * r; });
  def('FORECAST FORECAST.LINEAR', 'FORECAST(x, known y, known x)', function(a){ var b = FN.SLOPE.call(this, [a[1], a[2]]), c = FN.INTERCEPT.call(this, [a[1], a[2]]); if (isE(b)) return b; return c + b * num(a[0]); });
  def('COVARIANCE.S COVAR.S', 'COVARIANCE.S(range1, range2)', function(a){ var p = pairs(this, a[0], a[1]), x = p[0], y = p[1], mx = mean(x), my = mean(y), s = 0; for (var i = 0; i < x.length; i++) s += (x[i] - mx) * (y[i] - my); return s / (x.length - 1); });
  def('COVARIANCE.P COVAR', 'COVARIANCE.P(range1, range2)', function(a){ var p = pairs(this, a[0], a[1]), x = p[0], y = p[1], mx = mean(x), my = mean(y), s = 0; for (var i = 0; i < x.length; i++) s += (x[i] - mx) * (y[i] - my); return s / x.length; });
  def('NORM.DIST NORMDIST', 'NORM.DIST(x, mean, sd, cumulative)', function(a){ var x = num(a[0]), m = num(a[1]), s = num(a[2]); if (s <= 0) throw ERR.num(); var z = (x - m) / s; return truthy(a[3]) === true ? normCdf(z) : Math.exp(-z * z / 2) / (s * Math.sqrt(2 * Math.PI)); });
  def('NORM.S.DIST NORMSDIST', 'NORM.S.DIST(z, cumulative)', function(a){ var z = num(a[0]); return a[1] == null || truthy(a[1]) === true ? normCdf(z) : Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); });
  def('NORM.S.INV NORMSINV', 'NORM.S.INV(probability)', function(a){ var p = num(a[0]); if (p <= 0 || p >= 1) throw ERR.num(); return normInv(p); });
  def('NORM.INV NORMINV', 'NORM.INV(probability, mean, sd)', function(a){ var p = num(a[0]); if (p <= 0 || p >= 1) throw ERR.num(); return num(a[1]) + num(a[2]) * normInv(p); });
  def('T.DIST.2T TDIST', 'T.DIST.2T(t, df) two tailed p value', function(a){ return 2 * (1 - tCdf(Math.abs(num(a[0])), num(a[1]))); });
  def('T.INV.2T TINV', 'T.INV.2T(probability, df)', function(a){ return tInv(1 - num(a[0]) / 2, num(a[1])); });
  def('PMT', 'PMT(rate, periods, present value, [future value], [type])', function(a){ var r = num(a[0]), n = num(a[1]), pv = num(a[2]), fv = a[3] == null ? 0 : num(a[3]), t = a[4] == null ? 0 : num(a[4]); if (r === 0) return -(pv + fv) / n; var f = Math.pow(1 + r, n); return -(r * (pv * f + fv)) / ((1 + r * t) * (f - 1)); });
  def('FV', 'FV(rate, periods, payment, [present value], [type])', function(a){ var r = num(a[0]), n = num(a[1]), p = num(a[2]), pv = a[3] == null ? 0 : num(a[3]), t = a[4] == null ? 0 : num(a[4]); if (r === 0) return -(pv + p * n); var f = Math.pow(1 + r, n); return -(pv * f + p * (1 + r * t) * (f - 1) / r); });
  def('PV', 'PV(rate, periods, payment, [future value], [type])', function(a){ var r = num(a[0]), n = num(a[1]), p = num(a[2]), fv = a[3] == null ? 0 : num(a[3]), t = a[4] == null ? 0 : num(a[4]); if (r === 0) return -(fv + p * n); var f = Math.pow(1 + r, n); return -(fv + p * (1 + r * t) * (f - 1) / r) / f; });
  def('NPV', 'NPV(rate, value1, ...)', function(a){ var r = num(a[0]); return flat(this, a.slice(1)).reduce(function(s, v, i){ return s + v / Math.pow(1 + r, i + 1); }, 0); });
  def('ISBLANK', 'ISBLANK(value)', function(a){ return a[0] == null || a[0] === ''; });
  def('ISNUMBER', 'ISNUMBER(value)', function(a){ return typeof a[0] === 'number'; });
  def('ISTEXT', 'ISTEXT(value)', function(a){ return typeof a[0] === 'string' && a[0] !== ''; });
  def('ISERROR', 'ISERROR(value)', function(a){ return isE(a[0]); });

  /* ---------- distributions ---------- */
  function erf(x){ var t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
  function normCdf(z){ return 0.5 * (1 + erf(z / Math.SQRT2)); }
  function normInv(p){ var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], q, r; if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  function gammaln(x){ var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5], y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); var s = 1.000000000190015; for (var j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(a, b, x){ var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; var h = d; for (var m = 1; m <= 200; m++) { var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; var del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; }
  function ibeta(x, a, b){ if (x <= 0) return 0; if (x >= 1) return 1; var bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  function tCdf(t, v){ var x = v / (v + t * t), p = 0.5 * ibeta(x, v / 2, 0.5); return t >= 0 ? 1 - p : p; }
  function tInv(p, v){ var lo = -1000, hi = 1000; for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (tCdf(mid, v) < p) lo = mid; else hi = mid; } return (lo + hi) / 2; }
  function fCdf(f, d1, d2){ if (f <= 0) return 0; return ibeta(d1 * f / (d1 * f + d2), d1 / 2, d2 / 2); }

  /* ---------- regression (ordinary least squares, like Excel's Data Analysis tool) ---------- */
  function ols(y, X, names){
    var n = y.length, k = X[0].length; // X without intercept column
    var A = X.map(function(r){ return [1].concat(r); }), p = k + 1;
    if (n <= p) throw new Error('Not enough rows. You need more observations than variables.');
    var XtX = [], Xty = [];
    for (var i = 0; i < p; i++) { XtX.push([]); Xty.push(0); for (var j = 0; j < p; j++) { var s = 0; for (var r = 0; r < n; r++) s += A[r][i] * A[r][j]; XtX[i].push(s); } for (var r2 = 0; r2 < n; r2++) Xty[i] += A[r2][i] * y[r2]; }
    var inv = invert(XtX); if (!inv) throw new Error('The X columns are perfectly related, so the model cannot be worked out.');
    var b = inv.map(function(row){ return row.reduce(function(s, v, j){ return s + v * Xty[j]; }, 0); });
    var my = mean(y), sse = 0, sst = 0, fitted = [], resid = [];
    for (var q = 0; q < n; q++) { var f = A[q].reduce(function(s, v, j){ return s + v * b[j]; }, 0); fitted.push(f); resid.push(y[q] - f); sse += (y[q] - f) * (y[q] - f); sst += (y[q] - my) * (y[q] - my); }
    var ssr = sst - sse, dfr = k, dfe = n - p, mse = sse / dfe, msr = ssr / dfr, F = msr / mse;
    var tc = tInv(0.975, dfe);
    var coef = b.map(function(bi, i){ var se = Math.sqrt(inv[i][i] * mse), t = bi / se, pv = 2 * (1 - tCdf(Math.abs(t), dfe)); return { name: i === 0 ? 'Intercept' : names[i - 1], b: bi, se: se, t: t, p: pv, lo: bi - tc * se, hi: bi + tc * se }; });
    var r2 = sst ? ssr / sst : 0;
    return { n: n, k: k, r: Math.sqrt(Math.max(0, r2)), r2: r2, adj: 1 - (1 - r2) * (n - 1) / dfe, se: Math.sqrt(mse), ssr: ssr, sse: sse, sst: sst, dfr: dfr, dfe: dfe, msr: msr, mse: mse, F: F, pF: 1 - fCdf(F, dfr, dfe), coef: coef, fitted: fitted, resid: resid };
  }
  function invert(M){ var n = M.length, A = M.map(function(r, i){ return r.concat(Array.from({ length: n }, function(_, j){ return i === j ? 1 : 0; })); }); for (var c = 0; c < n; c++) { var piv = c; for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; if (Math.abs(A[piv][c]) < 1e-12) return null; var t = A[c]; A[c] = A[piv]; A[piv] = t; var d = A[c][c]; for (var j = 0; j < 2 * n; j++) A[c][j] /= d; for (var r3 = 0; r3 < n; r3++) if (r3 !== c) { var f = A[r3][c]; for (var j2 = 0; j2 < 2 * n; j2++) A[r3][j2] -= f * A[c][j2]; } } return A.map(function(r){ return r.slice(n); }); }
  function describe(a){
    var n = a.length; if (!n) return null;
    var m = mean(a), sd = n > 1 ? Math.sqrt(vari(a)) : 0, s = a.slice().sort(function(x, y){ return x - y; });
    var c = {}, mode = null, mc = 1; a.forEach(function(v){ c[v] = (c[v] || 0) + 1; if (c[v] > mc) { mc = c[v]; mode = v; } });
    var m3 = 0, m4 = 0; a.forEach(function(v){ var d = v - m; m3 += d * d * d; m4 += d * d * d * d; });
    var skew = n > 2 && sd ? n / ((n - 1) * (n - 2)) * m3 / Math.pow(sd, 3) : null;
    var kurt = n > 3 && sd ? (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3)) * m4 / Math.pow(sd, 4) - 3 * (n - 1) * (n - 1) / ((n - 2) * (n - 3)) : null;
    return [['Mean', m], ['Standard error', n > 1 ? sd / Math.sqrt(n) : null], ['Median', median(a)], ['Mode', mode == null ? '#N/A' : mode], ['Standard deviation', sd], ['Sample variance', n > 1 ? sd * sd : null], ['Kurtosis', kurt], ['Skewness', skew], ['Range', s[n - 1] - s[0]], ['Minimum', s[0]], ['Maximum', s[n - 1]], ['Sum', a.reduce(function(x, y){ return x + y; }, 0)], ['Count', n]];
  }

  /* ---------- number formats ---------- */
  function fmtFromCode(code){ code = String(code || ''); if (/%/.test(code)) return { nf: 'percent', dp: (code.split('.')[1] || '').replace(/[^0]/g, '').length }; if (/[₵$]/.test(code)) return { nf: 'currency', dp: (code.split('.')[1] || '').replace(/[^0]/g, '').length }; if (/[dmy]/i.test(code)) return { nf: 'date' }; if (/0/.test(code)) return { nf: 'number', dp: (code.split('.')[1] || '').replace(/[^0]/g, '').length, comma: /,/.test(code) }; return {}; }
  function grp(s){ var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); }
  function formatValue(v, st){
    st = st || {};
    if (v == null) return '';
    if (isE(v)) return v.e;
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v !== 'number') return String(v);
    if (!isFinite(v)) return '#NUM!';
    var dp = st.dp;
    switch (st.nf) {
      case 'number': return grp(v.toFixed(dp == null ? 2 : dp));
      case 'currency': return (v < 0 ? '-' : '') + (st.cur || '₵') + grp(Math.abs(v).toFixed(dp == null ? 2 : dp));
      case 'percent': return (v * 100).toFixed(dp == null ? 1 : dp) + '%';
      case 'date': var d = fromSerial(v); return ('0' + d.getUTCDate()).slice(-2) + '/' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '/' + d.getUTCFullYear();
      case 'sci': return v.toExponential(dp == null ? 2 : dp);
    }
    if (dp != null) return v.toFixed(dp);
    return fmtGeneral(v);
  }
  // Excel number-format code for the export
  function xlsCode(st){ st = st || {}; var dp = st.dp, z = function(d){ return d ? '.' + '0'.repeat(d) : ''; }; switch (st.nf) { case 'number': return '#,##0' + z(dp == null ? 2 : dp); case 'currency': return '"' + (st.cur || '₵') + '"#,##0' + z(dp == null ? 2 : dp); case 'percent': return '0' + z(dp == null ? 1 : dp) + '%'; case 'date': return 'dd/mm/yyyy'; case 'sci': return '0' + z(dp == null ? 2 : dp) + 'E+00'; } return dp != null ? '0' + z(dp) : null; }

  // Moves cell references when rows or columns are added or removed
  function shiftRefs(f, axis, at, n, sheetName, sameSheet){
    if (typeof f !== 'string' || f[0] !== '=') return f;
    var out = '', i = 0, s = f;
    // walk the formula, skipping strings
    var re = /("(?:[^"]|"")*")|((?:'[^']+'|[A-Za-z_][A-Za-z0-9_.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})(?![A-Za-z0-9_(])/g, m, last = 0;
    while ((m = re.exec(s))) {
      if (m[1]) continue;
      var sh = m[2] ? m[2].slice(0, -1).replace(/^'|'$/g, '') : null;
      var applies = sh ? sh === sheetName : sameSheet;
      if (!applies) continue;
      var c = colIndex(m[4]), r = parseInt(m[6], 10) - 1, del = false;
      if (axis === 'r' && r >= at) { if (n < 0 && r < at - n) del = true; r += n; }
      if (axis === 'c' && c >= at) { if (n < 0 && c < at - n) del = true; c += n; }
      out += s.slice(last, m.index) + (del ? '#REF!' : (m[2] || '') + m[3] + colName(c) + m[5] + (r + 1));
      last = m.index + m[0].length;
    }
    return out + s.slice(last);
  }
  // Moves relative references when a formula is copied (fill down, paste)
  function moveRefs(f, dr, dc){
    if (typeof f !== 'string' || f[0] !== '=') return f;
    return f.replace(/("(?:[^"]|"")*")|((?:'[^']+'|[A-Za-z_][A-Za-z0-9_.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})(?![A-Za-z0-9_(])/g, function(all, q, sh, d1, col, d2, row){
      if (q) return q;
      var c = colIndex(col), r = parseInt(row, 10) - 1;
      if (!d1) c += dc; if (!d2) r += dr;
      if (c < 0 || r < 0) return '#REF!';
      return (sh || '') + d1 + colName(c) + d2 + (r + 1);
    });
  }

  LW.SX = { Engine: Engine, E: E, isE: isE, colName: colName, colIndex: colIndex, a1: a1, parseA1: parseA1, parseRange: parseRange, rangeA1: rangeA1, literal: literal, formatValue: formatValue, xlsCode: xlsCode, fmtGeneral: fmtGeneral, ols: ols, describe: describe, mean: mean, FN: FN, DOCS: DOCS, shiftRefs: shiftRefs, moveRefs: moveRefs, toSerial: toSerial, fromSerial: fromSerial, parse: parse, tCdf: tCdf, fCdf: fCdf };
})();
