/* The calculator behind Festus's data work. No screen code here, and no AI: only maths.
   Checked against statsmodels and scipy. window.PJS */
(function(root){
  'use strict';
  /* ---------- chances (p values) ---------- */
  function lgam(x){ var g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (x < .5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x); x -= 1; var a = 0.99999999999980993, t = x + 7.5; for (var i = 0; i < 8; i++) a += g[i] / (x + i + 1); return .5 * Math.log(2 * Math.PI) + (x + .5) * Math.log(t) - t + Math.log(a); }
  function bcf(a, b, x){ var T = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < T) d = T; d = 1 / d; var h = d; for (var m = 1; m < 600; m++) { var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; var q = d * c; h *= q; if (Math.abs(q - 1) < 1e-15) break; } return h; }
  function ibeta(a, b, x){ if (!(x > 0)) return 0; if (x >= 1) return 1; var f = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? f * bcf(a, b, x) / a : 1 - f * bcf(b, a, 1 - x) / b; }
  function pT(t, df){ return isFinite(t) ? ibeta(df / 2, .5, df / (df + t * t)) : 0; }                       // both sides
  function pF(f, a, b){ return !isFinite(f) ? 0 : f <= 0 ? 1 : ibeta(b / 2, a / 2, b / (b + a * f)); }        // upper side
  function pChi(x, k){ if (!(x > 0)) return 1; var a = k / 2, z = x / 2, l = Math.exp(-z + a * Math.log(z) - lgam(a)); if (z < a + 1) { var s = 1 / a, t = s; for (var n = 1; n < 2000; n++) { t *= z / (a + n); s += t; if (t < s * 1e-16) break; } return 1 - s * l; } var T = 1e-300, b = z + 1 - a, c = 1 / T, d = 1 / b, h = d; for (var i = 1; i < 2000; i++) { var an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < T) d = T; c = b + an / c; if (Math.abs(c) < T) c = T; d = 1 / d; var q = d * c; h *= q; if (Math.abs(q - 1) < 1e-15) break; } return l * h; }
  function tCrit(df){ var lo = 0, hi = 1000; for (var i = 0; i < 200; i++) { var m = (lo + hi) / 2; if (pT(m, df) > .05) lo = m; else hi = m; } return (lo + hi) / 2; }
  /* ---------- basics ---------- */
  var sum = function(a){ var s = 0, c = 0; for (var i = 0; i < a.length; i++) { var y = a[i] - c, t = s + y; c = (t - s) - y; s = t; } return s; };
  var mean = function(a){ return sum(a) / a.length; };
  var ssd = function(a){ var m = mean(a); return sum(a.map(function(v){ return (v - m) * (v - m); })); };
  var sd = function(a){ return a.length > 1 ? Math.sqrt(ssd(a) / (a.length - 1)) : 0; };
  function fail(m){ var e = new Error(m); e.plain = true; throw e; }
  function describe(a){ var s = a.slice().sort(function(x, y){ return x - y; }), n = s.length, q = function(p){ var i = (n - 1) * p, f = Math.floor(i); return s[f] + (i - f) * ((s[f + 1] === undefined ? s[f] : s[f + 1]) - s[f]); }, m = mean(a), k2 = ssd(a) / n, sk = k2 ? sum(a.map(function(v){ return Math.pow(v - m, 3); })) / n / Math.pow(k2, 1.5) : 0; return { n: n, mean: m, sd: sd(a), min: s[0], max: s[n - 1], median: q(.5), q1: q(.25), q3: q(.75), skew: sk }; }
  function corr(a, b){ var n = a.length, ma = mean(a), mb = mean(b), r = sum(a.map(function(v, i){ return (v - ma) * (b[i] - mb); })) / Math.sqrt(ssd(a) * ssd(b)); r = Math.max(-1, Math.min(1, r)); return { r: r, p: n > 2 ? pT(Math.abs(r) === 1 ? Infinity : r * Math.sqrt((n - 2) / (1 - r * r)), n - 2) : 1, n: n }; }
  /* least squares on centred, scaled columns with orthogonal steps (QR, done twice), so big numbers like GDP stay exact */
  function qr(cols){ var n = cols[0].length, k = cols.length, Q = [], R = []; for (var j = 0; j < k; j++) R.push(new Array(k).fill(0)); for (j = 0; j < k; j++) { var v = cols[j].slice(), n0 = Math.sqrt(sum(v.map(function(x){ return x * x; }))); for (var pass = 0; pass < 2; pass++) for (var i = 0; i < j; i++) { var d = 0; for (var r = 0; r < n; r++) d += Q[i][r] * v[r]; R[i][j] += d; for (r = 0; r < n; r++) v[r] -= d * Q[i][r]; } var nn = Math.sqrt(sum(v.map(function(x){ return x * x; }))); if (!(nn > n0 * 1e-10)) return null; R[j][j] = nn; Q.push(v.map(function(x){ return x / nn; })); } return { Q: Q, R: R }; }
  function rinv(R){ var k = R.length, I = []; for (var i = 0; i < k; i++) I.push(new Array(k).fill(0)); for (var j = k - 1; j >= 0; j--) { I[j][j] = 1 / R[j][j]; for (i = j - 1; i >= 0; i--) { var s = 0; for (var m = i + 1; m <= j; m++) s += R[i][m] * I[m][j]; I[i][j] = -s / R[i][i]; } } return I; }
  function fit(y, X){   // X: list of columns, without the constant
    var n = y.length, k = X.length, mx = X.map(mean), my = mean(y), sx = X.map(function(c, j){ return Math.sqrt(sum(c.map(function(v){ return (v - mx[j]) * (v - mx[j]); }))); });
    for (var j = 0; j < k; j++) if (!(sx[j] > 0) || sx[j] <= Math.abs(mx[j]) * 1e-13 * Math.sqrt(n)) return { bad: j };
    var Z = X.map(function(c, j){ return c.map(function(v){ return (v - mx[j]) / sx[j]; }); }), f = qr(Z); if (!f) return { bad: -1 };
    var yc = y.map(function(v){ return v - my; }), qy = f.Q.map(function(q){ return sum(q.map(function(v, i){ return v * yc[i]; })); }), Ri = rinv(f.R), g = Ri.map(function(r){ return sum(r.map(function(v, i){ return v * qy[i]; })); });
    var res = yc.map(function(v, i){ var s = v; for (var j = 0; j < k; j++) s -= g[j] * Z[j][i]; return s; }), sse = sum(res.map(function(v){ return v * v; })), sst = sum(yc.map(function(v){ return v * v; }));
    var C = Ri.map(function(a, i){ return Ri.map(function(b, j){ return sum(a.map(function(v, m){ return v * b[m]; })) / sx[i] / sx[j]; }); });   // (X'X)^-1 for the slopes
    var b = g.map(function(v, j){ return v / sx[j]; }), b0 = my - sum(b.map(function(v, j){ return v * mx[j]; })), v0 = 1 / n; for (var i = 0; i < k; i++) for (j = 0; j < k; j++) v0 += mx[i] * mx[j] * C[i][j];
    return { b: [b0].concat(b), v: [v0].concat(C.map(function(r, i){ return r[i]; })), res: res, sse: sse, sst: sst, fitted: y.map(function(v, i){ return v - res[i]; }), vif: C.map(function(r, i){ return r[i] * sx[i] * sx[i]; }) };
  }
  function ols(y, X, names){
    var n = y.length, k = X.length, df = n - k - 1;
    if (df < 1) fail('There are not enough rows. You need more rows than things that may affect it.');
    if (!(ssd(y) > 0)) fail('Every answer in the column you want to explain is the same, so there is nothing to explain.');
    var f = fit(y, X); if (f.bad >= 0) fail('Every row has the same value for ' + names[f.bad] + '. Take it out.'); if (f.bad === -1) fail('Two of these say exactly the same thing. Take one out.');
    var ms = f.sse / df, tc = tCrit(df), r2 = 1 - f.sse / f.sst, F = (f.sst - f.sse) / k / ms;
    var coef = f.b.map(function(b, i){ var se = Math.sqrt(f.v[i] * ms), t = b / se; return { name: i ? names[i - 1] : 'Constant', b: b, se: se, t: t, p: pT(t, df), lo: b - tc * se, hi: b + tc * se, vif: i ? f.vif[i - 1] : null }; });
    var out = { n: n, k: k, df: df, coef: coef, r2: r2, adj: 1 - (1 - r2) * (n - 1) / df, F: F, pF: pF(F, k, df), s: Math.sqrt(ms), res: f.res, fitted: f.fitted };
    // are the errors even? Breusch-Pagan (studentised), normal? Jarque-Bera, following each other? Durbin-Watson
    var e2 = f.res.map(function(v){ return v * v; }), g = fit(e2, X), m2 = f.sse / n; out.bp = g.bad === undefined && g.sst > 0 ? (function(){ var lm = n * (1 - g.sse / g.sst); return { lm: lm, p: pChi(lm, k) }; })() : null;
    var m3 = sum(f.res.map(function(v){ return v * v * v; })) / n, m4 = sum(e2.map(function(v){ return v * v; })) / n, S = m3 / Math.pow(m2, 1.5), K = m4 / m2 / m2, jb = n / 6 * (S * S + (K - 3) * (K - 3) / 4); out.jb = { jb: jb, p: pChi(jb, 2) };
    var d = 0; for (var i = 1; i < n; i++) d += Math.pow(f.res[i] - f.res[i - 1], 2); out.dw = d / f.sse;
    return out;
  }
  function ttest(a, b){ if (a.length < 2 || b.length < 2) fail('Each group needs at least two answers.'); var va = ssd(a) / (a.length - 1) / a.length, vb = ssd(b) / (b.length - 1) / b.length; if (!(va + vb > 0)) fail('Every answer inside each group is the same, so this test cannot run.'); var t = (mean(a) - mean(b)) / Math.sqrt(va + vb), df = (va + vb) * (va + vb) / (va * va / (a.length - 1) + vb * vb / (b.length - 1)); return { t: t, df: df, p: pT(t, df), diff: mean(a) - mean(b) }; }   // Welch: does not assume equal spread
  function anova(gs){ gs.forEach(function(g){ if (g.length < 2) fail('Each group needs at least two answers.'); }); var all = [].concat.apply([], gs), m = mean(all), ssb = sum(gs.map(function(g){ return g.length * Math.pow(mean(g) - m, 2); })), ssw = sum(gs.map(ssd)), a = gs.length - 1, b = all.length - gs.length; if (!(ssw > 0)) fail('Every answer inside each group is the same, so this test cannot run.'); var F = ssb / a / (ssw / b); return { F: F, df1: a, df2: b, p: pF(F, a, b), ssb: ssb, ssw: ssw, eta: ssb / (ssb + ssw) }; }
  function chi(T){ var R = T.map(sum), C = T[0].map(function(_, j){ return sum(T.map(function(r){ return r[j]; })); }), N = sum(R), x = 0, low = 0; if (R.length < 2 || C.length < 2) fail('Each question needs at least two different answers.'); T.forEach(function(r, i){ r.forEach(function(o, j){ var e = R[i] * C[j] / N; if (e < 5) low++; x += (o - e) * (o - e) / e; }); }); var df = (R.length - 1) * (C.length - 1); return { x: x, df: df, p: pChi(x, df), n: N, low: low, cells: R.length * C.length, v: Math.sqrt(x / N / Math.min(R.length - 1, C.length - 1)) }; }
  /* Unit root (augmented Dickey-Fuller with a constant). Lags picked by AIC. 5% line from MacKinnon (2010) */
  function adf(y){
    var n = y.length; if (n < 12) fail('You need at least 12 years for this test.'); if (!(ssd(y) > 0)) fail('This one never changes, so the test cannot run.');
    var dy = y.slice(1).map(function(v, i){ return v - y[i]; }), max = Math.min(Math.floor(12 * Math.pow(n / 100, .25)), Math.floor(n / 2) - 3);
    var run = function(p, from){ var Y = [], X = [[]]; for (var j = 0; j < p; j++) X.push([]); for (var t = from; t < dy.length; t++) { Y.push(dy[t]); X[0].push(y[t]); for (j = 1; j <= p; j++) X[j].push(dy[t - j]); } var f = fit(Y, X); return f.bad === undefined ? { f: f, n: Y.length, k: p + 2 } : null; };
    var best = null; for (var p = 0; p <= max; p++) { var r = run(p, max); if (!r) continue; var aic = r.n * Math.log(r.f.sse / r.n) + 2 * r.k; if (!best || aic < best.a) best = { a: aic, p: p }; }
    if (!best) fail('This one follows a perfect line, so the test cannot run.');
    var z = run(best.p, best.p), N = z.n, st = z.f.b[1] / Math.sqrt(z.f.v[1] * z.f.sse / (z.n - z.k)), cv = function(a){ return a[0] + a[1] / N + a[2] / N / N + a[3] / N / N / N; };
    return { stat: st, lags: best.p, n: N, c1: cv([-3.43035, -6.5393, -16.786, -79.433]), c5: cv([-2.86154, -2.8903, -4.234, -40.040]), c10: cv([-2.56677, -1.5384, -2.809, 0]) };
  }
  root.PJS = { describe: describe, corr: corr, ols: ols, ttest: ttest, anova: anova, chi: chi, adf: adf, mean: mean, sd: sd, pT: pT, pF: pF, pChi: pChi };
})(typeof window !== 'undefined' ? window : globalThis);
