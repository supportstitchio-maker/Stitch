/* Stittch live spreadsheet: an Excel-style grid everyone in a chat edits together.
   Each sheet keeps its cells in a shared Yjs map ("c:<sheet id>", key "row:col"), so two people
   editing different cells never clash, and the same cell keeps the last edit. */
(function(){
  'use strict';
  var LW = window.LW, I = LW.icon, esc = LW.esc, SX = LW.SX;
  var ctx, ydoc, Y, order, eng, um, LOCAL = { lw: 'sheet' };
  var cur = null, sel = { r: 0, c: 0, r2: 0, c2: 0 }, editing = null, filters = {}, showF = false, zoom = 100, grid = true, clip = null, drawT = null, built = null;
  var DEF_W = 100, ROW_H = 26, HEAD_W = 46, HEAD_H = 26;
  // light fills first, then stronger ones, then the deep colours, greys last
  var FILLS = ['#fef9c3','#fde68a','#ffedd5','#fed7aa','#fee2e2','#fecaca','#fce7f3','#fbcfe8','#ede9fe','#ddd6fe','#dbeafe','#bfdbfe','#cffafe','#a5f3fc','#dcfce7','#bbf7d0','#ecfccb','#d9f99d','#facc15','#fb923c','#f87171','#f472b6','#a78bfa','#60a5fa','#22d3ee','#4ade80','#1e90ff','#16a34a','#dc2626','#7c3aed','#ffffff','#f3f4f6','#e5e7eb','#9ca3af','#4b5563','#111111'];
  var COLORS = ['#111111','#374151','#6b7280','#9ca3af','#d1d5db','#ffffff','#7f1d1d','#dc2626','#f87171','#9a3412','#ea580c','#fb923c','#92400e','#d97706','#facc15','#14532d','#16a34a','#4ade80','#134e4a','#0d9488','#2dd4bf','#1e3a8a','#1e90ff','#60a5fa','#4c1d95','#7c3aed','#a78bfa','#831843','#db2777','#f472b6'];

  function cm(sid){ return ydoc.getMap('c:' + sid); }
  function sm(sid){ return ydoc.getMap('sm:' + sid); }
  function chm(sid){ return ydoc.getMap('ch:' + sid); }
  function key(r, c){ return r + ':' + c; }
  function cell(r, c, sid){ return cm(sid || cur).get(key(r, c)); }
  function raw(r, c, sid){ var x = cell(r, c, sid); return x ? x.v : undefined; }
  function sheetName(sid){ return sm(sid).get('name') || 'Sheet'; }
  function sheetIds(){ return order.toArray(); }
  function tx(fn, lvl){ if (!LW.can(lvl || 'edit')) { LW.noEdit(); return; } ydoc.transact(fn, LOCAL); }
  function rect(){ return { r1: Math.min(sel.r, sel.r2), c1: Math.min(sel.c, sel.c2), r2: Math.max(sel.r, sel.r2), c2: Math.max(sel.c, sel.c2) }; }
  function rectA1(g){ return SX.rangeA1(g || rect()); }
  var usedCache = {};
  function used(sid){
    sid = sid || cur; if (usedCache[sid]) return usedCache[sid];
    var r = -1, c = -1; cm(sid).forEach(function(v, k){ if (!v || (v.v == null || v.v === '') && !v.s) return; var p = k.split(':'); r = Math.max(r, +p[0]); c = Math.max(c, +p[1]); });
    return (usedCache[sid] = { r: r, c: c });
  }
  function value(r, c, sid){ return eng.cell(sid || cur, r, c); }
  function shown(r, c, sid){
    var x = cell(r, c, sid), v = value(r, c, sid);
    if (showF && x && typeof x.v === 'string' && x.v[0] === '=') return x.v;
    return SX.formatValue(v, x && x.s);
  }

  /* ---------- styles ---------- */
  var CSS = '#lw-root .ls-wrap{flex:1;display:flex;flex-direction:column;min-height:0;background:var(--lw-bg)}' +
    '#lw-root .ls-fbar{display:flex;gap:8px;padding:8px 12px;border-bottom:1px solid var(--lw-line);align-items:center;flex-shrink:0;position:relative}' +
    '#lw-root .ls-name{width:74px;height:34px;border:1px solid var(--lw-line2);border-radius:10px;corner-shape:squircle;padding:0 10px;font-size:13px;background:var(--lw-bg);outline:none}' +
    '#lw-root .ls-fxw{flex:1;display:flex;align-items:center;gap:8px;height:34px;border:1px solid var(--lw-line2);border-radius:10px;corner-shape:squircle;padding:0 10px;background:var(--lw-bg)}' +
    '#lw-root .ls-fxw i{font-family:Georgia,serif;color:var(--lw-blue);font-size:14px}#lw-root .ls-fx{flex:1;border:0;outline:none;font-size:13.5px;background:transparent;min-width:0;height:100%;font-family:ui-monospace,Menlo,Consolas,monospace}' +
    '#lw-root .ls-grid{flex:1;overflow:auto;position:relative;outline:none;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
    '#lw-root .ls-t{border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;position:relative;font-family:Inter,Arial,sans-serif;color:var(--lw-txt);user-select:none;-webkit-user-select:none}' +
    '#lw-root .ls-t th{position:sticky;top:0;z-index:3;background:var(--lw-surf);color:var(--lw-mute);font-weight:600;font-size:11px;height:' + HEAD_H + 'px;border-right:1px solid var(--lw-line);border-bottom:1px solid var(--lw-line2);text-align:center;overflow:hidden;white-space:nowrap}' +
    '#lw-root .ls-t th.ls-rh{position:sticky;left:0;z-index:2;top:auto}#lw-root .ls-t th.ls-corner{left:0;z-index:4}' +
    '#lw-root .ls-t th.on{background:var(--lw-on);color:var(--lw-onink)}' +
    '#lw-root .ls-t td{height:' + ROW_H + 'px;padding:0 6px;border-right:1px solid var(--lw-line);border-bottom:1px solid var(--lw-line);white-space:nowrap;overflow:hidden;text-overflow:clip;background:var(--lw-bg);position:relative;line-height:1.25}' +
    '#lw-root .ls-nogrid .ls-t td{border-color:transparent}' +
    '#lw-root .ls-t td.wrap{white-space:normal;word-break:break-word}#lw-root .ls-t td.num{text-align:right}#lw-root .ls-t td.err{color:#dc2626}' +
    '#lw-root .ls-t td.cmt::after{content:"";position:absolute;right:0;top:0;border-left:7px solid transparent;border-top:7px solid #dc2626}' +
    '#lw-root .ls-t td .ls-dd{position:absolute;right:2px;top:50%;transform:translateY(-50%);width:16px;height:16px;border-radius:4px;color:var(--lw-mute);opacity:.55;font-size:9px;display:flex;align-items:center;justify-content:center;cursor:pointer}#lw-root .ls-t td:hover .ls-dd{opacity:1;background:var(--lw-surf);color:var(--lw-sub)}' +
    '#lw-root .ls-sel{position:absolute;border:2px solid #1e90ff;background:rgba(30,144,255,.07);pointer-events:none;z-index:5;box-sizing:border-box}' +
    '#lw-root .ls-sel i{position:absolute;right:-5px;bottom:-5px;width:8px;height:8px;background:#1e90ff;border:2px solid var(--lw-bg);border-radius:2px;pointer-events:auto;cursor:crosshair}' +
    '#lw-root .ls-rsel{position:absolute;border:2px solid;pointer-events:none;z-index:4;box-sizing:border-box}' +
    '#lw-root .ls-rsel b{position:absolute;right:-2px;top:-15px;font:700 9.5px Inter,sans-serif;color:#fff;padding:1px 5px;border-radius:5px 5px 0 5px;white-space:nowrap}' +
    '#lw-root .ls-ed{position:absolute;z-index:8;border:2px solid #1e90ff;outline:none;padding:0 5px;font:12.5px Inter,Arial,sans-serif;background:var(--lw-bg);color:var(--lw-ink);box-shadow:0 4px 14px rgba(15,35,80,.16);box-sizing:border-box}' +
    '#lw-root .ls-ac{position:absolute;z-index:20;background:var(--lw-bg);border:1px solid var(--lw-line2);border-radius:14px;corner-shape:squircle;box-shadow:var(--lw-pop);padding:4px;min-width:240px;max-width:340px}' +
    '#lw-root .ls-ac button{display:block;width:100%;text-align:left;padding:7px 10px;border-radius:10px;font-size:12.5px}#lw-root .ls-ac button.on,#lw-root .ls-ac button:hover{background:var(--lw-surf)}#lw-root .ls-ac b{font-family:ui-monospace,Menlo,monospace;color:var(--lw-onink)}#lw-root .ls-ac small{display:block;color:var(--lw-sub);font-size:11px}' +
    '#lw-root .ls-chart{position:absolute;z-index:6;background:var(--lw-bg);border:1px solid var(--lw-line2);border-radius:18px;corner-shape:squircle;box-shadow:0 8px 24px rgba(15,35,80,.12);display:flex;flex-direction:column;overflow:hidden}' +
    '#lw-root .ls-chart header{display:flex;align-items:center;gap:6px;padding:8px 8px 2px 12px;cursor:move;touch-action:none;font-size:11px;color:var(--lw-sub)}#lw-root .ls-chart header b{flex:1;font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:14px;color:var(--lw-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#lw-root .ls-chart .ls-cb{flex:1;min-height:0;padding:0 6px 6px}#lw-root .ls-chart .ls-rz{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;touch-action:none}#lw-root .ls-chart .ls-rz::after{content:"";position:absolute;right:4px;bottom:4px;width:8px;height:8px;border-right:2px solid var(--lw-mute);border-bottom:2px solid var(--lw-mute)}' +
    '#lw-root .ls-tabs{display:flex;gap:4px;padding:6px 10px calc(env(safe-area-inset-bottom,0px) + 6px);border-top:1px solid var(--lw-line);align-items:center;overflow-x:auto;scrollbar-width:none;flex-shrink:0;background:var(--lw-bg)}' +
    '#lw-root .ls-tabs button{padding:7px 13px;border-radius:12px;corner-shape:squircle;font-size:12.5px;color:var(--lw-sub);white-space:nowrap;flex-shrink:0}#lw-root .ls-tabs button.on{background:var(--lw-on);color:var(--lw-onink);font-weight:700}' +
    '#lw-root .ls-fh{display:inline-flex;margin-left:4px;color:var(--lw-onink);vertical-align:-2px}' +
    '@media (max-width:1099px){#lw-root .ls-fbar{padding:8px 10px}#lw-root .ls-name{width:58px}}';
  function addCss(){ if (document.getElementById('lw-sheet-css')) return; var s = document.createElement('style'); s.id = 'lw-sheet-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- engine host ---------- */
  function makeEngine(){
    eng = new SX.Engine({
      raw: function(sid, r, c){ var x = cm(sid).get(key(r, c)); return x ? x.v : undefined; },
      sheetByName: function(n){ var hit = null; sheetIds().forEach(function(id){ if (sheetName(id).toLowerCase() === String(n).toLowerCase()) hit = id; }); return hit; },
      used: function(sid){ return used(sid); }
    });
  }

  /* ---------- building the grid ---------- */
  function dims(){ var u = used(); return { R: Math.max(100, u.r + 40), C: Math.max(26, u.c + 8) }; }
  function colW(c){ var w = (sm(cur).get('colW') || {})[c]; return w || DEF_W; }
  function merges(){ return sm(cur).get('merges') || []; }
  function mergeAt(r, c){ var ms = merges(); for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2) return m; } return null; }
  function build(){
    var g = ctx.body.querySelector('.ls-grid'); if (!g) return;
    var d = dims(), ms = merges(), fr = sm(cur).get('frozenR') || 0, fc = sm(cur).get('frozenC') || 0;
    var h = '<table class="ls-t" style="width:' + (HEAD_W + Array.from({ length: d.C }, function(_, c){ return colW(c); }).reduce(function(a, b){ return a + b; }, 0)) + 'px"><colgroup><col style="width:' + HEAD_W + 'px">';
    for (var c = 0; c < d.C; c++) h += '<col style="width:' + colW(c) + 'px">';
    h += '</colgroup><thead><tr><th class="ls-corner"></th>';
    for (var c2 = 0; c2 < d.C; c2++) h += '<th data-ch="' + c2 + '">' + SX.colName(c2) + '</th>';
    h += '</tr></thead><tbody>';
    var skip = {};
    ms.forEach(function(m){ for (var r = m.r1; r <= m.r2; r++) for (var cc = m.c1; cc <= m.c2; cc++) if (r !== m.r1 || cc !== m.c1) skip[key(r, cc)] = 1; });
    for (var r = 0; r < d.R; r++) {
      h += '<tr data-r="' + r + '"><th class="ls-rh" data-rh="' + r + '">' + (r + 1) + '</th>';
      for (var c3 = 0; c3 < d.C; c3++) {
        if (skip[key(r, c3)]) continue;
        var m = null; ms.forEach(function(x){ if (x.r1 === r && x.c1 === c3) m = x; });
        h += '<td data-k="' + r + ':' + c3 + '"' + (m ? ' rowspan="' + (m.r2 - m.r1 + 1) + '" colspan="' + (m.c2 - m.c1 + 1) + '"' : '') + '></td>';
      }
      h += '</tr>';
    }
    h += '</tbody></table><div class="ls-over"></div>';
    var sl = g.scrollLeft, st = g.scrollTop;
    g.innerHTML = h;
    g.scrollLeft = sl; g.scrollTop = st;
    built = { sid: cur, R: d.R, C: d.C, fr: fr, fc: fc };
    // frozen rows and columns stay in place while scrolling
    if (fr || fc) g.querySelectorAll('tbody tr').forEach(function(tr){ var r = +tr.dataset.r; tr.querySelectorAll('td').forEach(function(td){ var c = +td.dataset.k.split(':')[1]; var sty = ''; if (r < fr) sty += 'position:sticky;top:' + (HEAD_H + r * ROW_H) + 'px;z-index:2;box-shadow:0 1px 0 var(--lw-line2);'; if (c < fc) { var left = HEAD_W; for (var k = 0; k < c; k++) left += colW(k); sty += 'position:sticky;left:' + left + 'px;z-index:' + (r < fr ? 3 : 1) + ';box-shadow:1px 0 0 var(--lw-line2);'; } if (sty) td.style.cssText += sty; }); });
    g.classList.toggle('ls-nogrid', !grid);
    paintAll(); drawSel(); drawRemote(); drawCharts();
  }
  function ruleHit(rules, r, c, v){
    var out = null;
    (rules || []).forEach(function(ru){
      var g = SX.parseRange(ru.range); if (!g || r < g.r1 || r > g.r2 || c < g.c1 || c > g.c2) return;
      var n = typeof v === 'number' ? v : null, ok = false, a = parseFloat(ru.v1), b = parseFloat(ru.v2);
      switch (ru.op) {
        case 'gt': ok = n != null && n > a; break; case 'lt': ok = n != null && n < a; break;
        case 'between': ok = n != null && n >= Math.min(a, b) && n <= Math.max(a, b); break;
        case 'eq': ok = String(v) === String(ru.v1) || (n != null && n === a); break;
        case 'has': ok = String(v == null ? '' : v).toLowerCase().indexOf(String(ru.v1 || '').toLowerCase()) >= 0 && ru.v1; break;
        case 'above': case 'below': case 'top': case 'dup':
          if (!ru._cache) { var vals = []; for (var rr = g.r1; rr <= g.r2; rr++) for (var cc = g.c1; cc <= g.c2; cc++) { var x = value(rr, cc); vals.push(x); } ru._cache = vals; }
          var nums = ru._cache.filter(function(x){ return typeof x === 'number'; });
          if (ru.op === 'above' || ru.op === 'below') { var m = SX.mean(nums.length ? nums : [0]); ok = n != null && (ru.op === 'above' ? n > m : n < m); }
          if (ru.op === 'top') { var s = nums.slice().sort(function(p, q){ return q - p; }), cut = s[Math.max(0, Math.ceil(s.length * (parseFloat(ru.v1) || 10) / 100) - 1)]; ok = n != null && n >= cut; }
          if (ru.op === 'dup') ok = v != null && v !== '' && ru._cache.filter(function(x){ return String(x) === String(v); }).length > 1;
          break;
      }
      if (ok) out = ru;
    });
    return out;
  }
  function paintAll(){
    if (!built) return;
    eng.reset();
    var rules = (sm(cur).get('rules') || []).map(function(x){ return Object.assign({}, x); });
    var valid = sm(cur).get('valid') || [];
    var dk = document.body.classList.contains('dark-mode');
    var hidden = filterHidden();
    ctx.body.querySelectorAll('.ls-t tbody tr').forEach(function(tr){ var r = +tr.dataset.r; tr.style.display = hidden[r] ? 'none' : ''; });
    ctx.body.querySelectorAll('.ls-t td[data-k]').forEach(function(td){
      var p = td.dataset.k.split(':'), r = +p[0], c = +p[1], x = cell(r, c), v = value(r, c), s = (x && x.s) || {};
      var txt = showF && x && typeof x.v === 'string' && x.v[0] === '=' ? x.v : SX.formatValue(v, s);
      var hit = rules.length ? ruleHit(rules, r, c, v) : null;
      var st = '';
      if (s.b) st += 'font-weight:700;'; if (s.i) st += 'font-style:italic;'; if (s.u) st += 'text-decoration:underline;';
      if (s.fs) st += 'font-size:' + s.fs + 'px;';
      if (s.ff) { st += 'font-family:' + s.ff + ';'; LW.loadFont(s.ff); }
      var col = hit && hit.col ? hit.col : s.col, bg = hit && hit.bg ? hit.bg : s.bg;
      if (col) st += 'color:' + (dk && /^#(111|000)/i.test(col) ? '#f2f2f2' : col) + ';';
      if (bg) st += 'background:' + (dk && !hit ? mixDark(bg) : bg) + ';' + (hit && dk ? 'color:#111;' : '');
      if (s.al) st += 'text-align:' + s.al + ';';
      if (s.bd) st += 'border:1px solid ' + (dk ? '#8a8f98' : '#4b5563') + ';';
      var keep = td.style.position ? 'position:' + td.style.position + ';top:' + td.style.top + ';left:' + td.style.left + ';z-index:' + td.style.zIndex + ';box-shadow:' + td.style.boxShadow + ';' : '';
      td.style.cssText = keep + st;
      td.className = (typeof v === 'number' && !s.al ? 'num' : '') + (s.wrap ? ' wrap' : '') + (SX.isE(v) ? ' err' : '') + (x && x.cm ? ' cmt' : '');
      var dd = valid.some(function(vd){ if (vd.type !== 'list') return false; var g = SX.parseRange(vd.range); return g && r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2; });
      var filt = filters[cur] && filters[cur].hr === r && filters[cur].c === c;
      td.innerHTML = esc(txt) + (dd ? '<span class="ls-dd" data-dd>▾</span>' : '') + (filt ? '<span class="ls-fh">' + I('filter', 12, 2) + '</span>' : '');
    });
  }
  function mixDark(bg){ return /^#(1e90ff|111111)$/i.test(bg) ? bg : 'color-mix(in srgb,' + bg + ' 28%, #1e1e1e)'; }
  function tdAt(r, c){ var m = mergeAt(r, c); if (m) { r = m.r1; c = m.c1; } return ctx.body.querySelector('.ls-t td[data-k="' + r + ':' + c + '"]'); }
  function box(g){
    var a = tdAt(g.r1, g.c1), b = tdAt(g.r2, g.c2); if (!a || !b) return null;
    var x1 = Math.min(a.offsetLeft, b.offsetLeft), y1 = Math.min(a.offsetTop, b.offsetTop), x2 = Math.max(a.offsetLeft + a.offsetWidth, b.offsetLeft + b.offsetWidth), y2 = Math.max(a.offsetTop + a.offsetHeight, b.offsetTop + b.offsetHeight);
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }
  function drawSel(){
    var o = ctx.body.querySelector('.ls-over'); if (!o) return;
    var el = o.querySelector('.ls-sel'); if (!el) { el = document.createElement('div'); el.className = 'ls-sel'; el.innerHTML = '<i data-fill></i>'; o.appendChild(el); }
    var g = rect(), b = box(g); if (!b) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.left = b.x + 'px'; el.style.top = b.y + 'px'; el.style.width = (b.w + 1) + 'px'; el.style.height = (b.h + 1) + 'px';
    ctx.body.querySelectorAll('.ls-t th.on').forEach(function(t){ t.classList.remove('on'); });
    for (var c = g.c1; c <= g.c2; c++) { var th = ctx.body.querySelector('th[data-ch="' + c + '"]'); if (th) th.classList.add('on'); }
    for (var r = g.r1; r <= Math.min(g.r2, g.r1 + 400); r++) { var rh = ctx.body.querySelector('th[data-rh="' + r + '"]'); if (rh) rh.classList.add('on'); }
    var nm = ctx.body.querySelector('.ls-name'); if (nm && document.activeElement !== nm) nm.value = g.r1 === g.r2 && g.c1 === g.c2 ? SX.a1(sel.r, sel.c) : rectA1(g);
    var fx = ctx.body.querySelector('.ls-fx'); if (fx && !editing) { var x = cell(sel.r, sel.c); fx.value = x && x.v != null ? String(x.v) : ''; }
    try { ctx.aw.setLocalStateField('sel', { sid: cur, r1: g.r1, c1: g.c1, r2: g.r2, c2: g.c2 }); } catch (e) {}
    renderRight(); LW.setStatus(); ctx.refresh();
  }
  function drawRemote(){
    var o = ctx.body.querySelector('.ls-over'); if (!o) return;
    o.querySelectorAll('.ls-rsel').forEach(function(n){ n.remove(); });
    ctx.aw.getStates().forEach(function(st, id){
      if (id === ctx.ydoc.clientID || !st || !st.sel || !st.user || st.sel.sid !== cur || st.user.uid === ctx.me.uid) return;
      var b = box(st.sel); if (!b) return;
      var el = document.createElement('div'); el.className = 'ls-rsel';
      el.style.cssText = 'left:' + b.x + 'px;top:' + b.y + 'px;width:' + (b.w + 1) + 'px;height:' + (b.h + 1) + 'px;border-color:' + st.user.color;
      el.innerHTML = '<b style="background:' + st.user.color + '">' + esc(String(st.user.name).split(' ')[0]) + '</b>';
      o.appendChild(el);
    });
  }

  /* ---------- selection and editing ---------- */
  function setSel(r, c, r2, c2, keep){
    r = Math.max(0, r); c = Math.max(0, c);
    sel = { r: r, c: c, r2: r2 == null ? r : Math.max(0, r2), c2: c2 == null ? c : Math.max(0, c2) };
    var m = mergeAt(r, c); if (m && r2 == null) { sel.r = m.r1; sel.c = m.c1; sel.r2 = m.r2; sel.c2 = m.c2; }
    var d = dims(); if (built && (sel.r2 >= built.R - 5 || sel.c2 >= built.C - 2 || sel.r >= built.R - 5)) { built.R = 0; build(); }
    drawSel(); if (!keep) scrollIntoView(sel.r2, sel.c2);
  }
  function scrollIntoView(r, c){
    var g = ctx.body.querySelector('.ls-grid'), td = tdAt(r, c); if (!g || !td) return;
    var fr = sm(cur).get('frozenR') || 0, fc = sm(cur).get('frozenC') || 0, padT = HEAD_H + fr * ROW_H, padL = HEAD_W;
    for (var k = 0; k < fc; k++) padL += colW(k);
    if (td.offsetTop - padT < g.scrollTop) g.scrollTop = td.offsetTop - padT;
    else if (td.offsetTop + td.offsetHeight > g.scrollTop + g.clientHeight) g.scrollTop = td.offsetTop + td.offsetHeight - g.clientHeight + 4;
    if (td.offsetLeft - padL < g.scrollLeft) g.scrollLeft = td.offsetLeft - padL;
    else if (td.offsetLeft + td.offsetWidth > g.scrollLeft + g.clientWidth) g.scrollLeft = td.offsetLeft + td.offsetWidth - g.clientWidth + 4;
  }
  function startEdit(initial, viaBar){
    if (!LW.can('edit')) { LW.noEdit(); return; }
    if (editing) return;
    var td = tdAt(sel.r, sel.c); if (!td) return;
    var x = cell(sel.r, sel.c), cur0 = x && x.v != null ? String(x.v) : '';
    editing = { r: sel.r, c: sel.c, old: cur0 };
    var fx = ctx.body.querySelector('.ls-fx');
    if (viaBar || !LW.isDesk()) { editing.bar = true; fx.value = initial != null ? initial : cur0; fx.focus(); var L = fx.value.length; try { fx.setSelectionRange(L, L); } catch (e) {} return; }
    var o = ctx.body.querySelector('.ls-over'), ed = document.createElement('input');
    ed.className = 'ls-ed'; ed.spellcheck = false; ed.value = initial != null ? initial : cur0;
    ed.style.left = td.offsetLeft + 'px'; ed.style.top = td.offsetTop + 'px'; ed.style.minWidth = (td.offsetWidth + 1) + 'px'; ed.style.width = Math.max(td.offsetWidth + 1, ed.value.length * 8 + 20) + 'px'; ed.style.height = (td.offsetHeight + 1) + 'px';
    o.appendChild(ed); editing.input = ed;
    ed.addEventListener('input', function(){ ed.style.width = Math.max(td.offsetWidth + 1, ed.value.length * 8 + 20) + 'px'; fx.value = ed.value; autoComplete(ed); });
    ed.addEventListener('keydown', editKeys);
    ed.addEventListener('blur', function(){ setTimeout(function(){ if (editing && editing.input === ed && !editing.picking) commit(); }, 120); });
    fx.value = ed.value; ed.focus(); var L2 = ed.value.length; ed.setSelectionRange(L2, L2);
  }
  function editKeys(e){
    var ac = ctx.body.querySelector('.ls-ac');
    if (ac && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab' || (e.key === 'Enter' && ac.querySelector('.on')))) {
      var bs = Array.from(ac.querySelectorAll('button')), i = bs.findIndex(function(b){ return b.classList.contains('on'); });
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (i >= 0) bs[i].classList.remove('on'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs[i].classList.add('on'); return; }
      e.preventDefault(); (bs[i] || bs[0]).click(); return;
    }
    if (e.key === 'Enter') { e.preventDefault(); commit(); move(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === 'Tab') { e.preventDefault(); commit(); move(0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
  }
  function editorEl(){ return editing ? (editing.input || ctx.body.querySelector('.ls-fx')) : null; }
  function commit(){
    if (!editing || !ctx) return;
    var ed = editorEl(), v = ed ? ed.value : '';
    var e = editing; editing = null;
    if (e.input) e.input.remove();
    closeAC();
    if (v !== e.old) setCell(e.r, e.c, v);
    focusGrid();
    drawSel();
  }
  function cancelEdit(){ if (!editing) return; var e = editing; editing = null; if (e.input) e.input.remove(); closeAC(); focusGrid(); drawSel(); }
  function focusGrid(){ if (LW.isDesk()) { var g = ctx.body.querySelector('.ls-grid'); if (g) g.focus({ preventScroll: true }); } else { try { document.activeElement && document.activeElement.blur(); } catch (e) {} } }
  function checkValid(r, c, v){
    var vs = sm(cur).get('valid') || [], bad = null;
    vs.forEach(function(vd){ var g = SX.parseRange(vd.range); if (!g || r < g.r1 || r > g.r2 || c < g.c1 || c > g.c2 || v === '' || v == null) return;
      if (vd.type === 'list') { if ((vd.items || []).map(function(x){ return String(x).toLowerCase(); }).indexOf(String(v).trim().toLowerCase()) < 0) bad = 'Pick one of: ' + vd.items.join(', '); }
      else { var n = SX.literal(v); if (typeof n !== 'number' || (vd.type === 'whole' && !Number.isInteger(n)) || (vd.min !== '' && vd.min != null && n < +vd.min) || (vd.max !== '' && vd.max != null && n > +vd.max)) bad = 'Enter a ' + (vd.type === 'whole' ? 'whole number' : 'number') + (vd.min !== '' && vd.min != null ? ' from ' + vd.min : '') + (vd.max !== '' && vd.max != null ? ' to ' + vd.max : ''); } });
    return bad;
  }
  function setCell(r, c, v, quiet){
    var bad = checkValid(r, c, v); if (bad && !quiet) { LW.toast(bad); return false; }
    var k = key(r, c), m = cm(cur), old = m.get(k), oldV = old && old.v != null ? String(old.v) : '';
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(v).trim())) { var p = String(v).trim().split('/'); var ser = SX.toSerial(Date.UTC(+p[2], +p[1] - 1, +p[0])); tx(function(){ m.set(k, Object.assign({}, old || {}, { v: String(ser), s: Object.assign({}, (old && old.s) || {}, { nf: 'date' }) })); }); }
    else tx(function(){ if ((v === '' || v == null) && (!old || (!old.s && !old.cm))) m.delete(k); else m.set(k, Object.assign({}, old || {}, { v: v })); });
    if (!quiet) LW.logChange('c:' + cur + ':' + k, 'changed ' + SX.a1(r, c) + (sheetIds().length > 1 ? ' on ' + sheetName(cur) : ''), SX.a1(r, c) + (oldV ? ' from ' + oldV.slice(0, 40) + ' to ' : ' to ') + (v === '' ? 'empty' : String(v).slice(0, 60)), 1);
    return true;
  }
  function move(dr, dc, extend){
    if (extend) { setSel(sel.r, sel.c, Math.max(0, sel.r2 + dr), Math.max(0, sel.c2 + dc)); return; }
    var m = mergeAt(sel.r, sel.c), r = sel.r, c = sel.c;
    if (m) { if (dr > 0) r = m.r2; if (dc > 0) c = m.c2; }
    var hid = filterHidden(); r += dr; while (dr && hid[r] && r > 0) r += dr;
    setSel(Math.max(0, r), Math.max(0, c + dc));
  }

  /* ---------- function suggestions ---------- */
  function closeAC(){ var a = ctx && ctx.body.querySelector('.ls-ac'); if (a) a.remove(); }
  function autoComplete(inp){
    closeAC();
    var v = inp.value, pos = inp.selectionStart || v.length;
    if (v[0] !== '=') return;
    var m = /([A-Za-z][A-Za-z0-9.]*)$/.exec(v.slice(0, pos)); if (!m || m[1].length < 1) return;
    var before = v.slice(0, pos - m[1].length); if (/[A-Za-z0-9.$]$/.test(before)) return;
    var q = m[1].toUpperCase(), names = Object.keys(SX.DOCS).filter(function(n){ return n.indexOf(q) === 0; }).slice(0, 7);
    if (!names.length) return;
    var a = document.createElement('div'); a.className = 'ls-ac';
    a.innerHTML = names.map(function(n, i){ return '<button class="' + (i === 0 ? 'on' : '') + '" data-n="' + n + '"><b>' + n + '</b><small>' + esc(SX.DOCS[n]) + '</small></button>'; }).join('');
    var host = inp.classList.contains('ls-fx') ? ctx.body.querySelector('.ls-fbar') : ctx.body.querySelector('.ls-over');
    host.appendChild(a);
    if (inp.classList.contains('ls-fx')) { a.style.left = '80px'; a.style.top = '44px'; } else { a.style.left = inp.offsetLeft + 'px'; a.style.top = (inp.offsetTop + inp.offsetHeight + 4) + 'px'; }
    a.querySelectorAll('button').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ var n = b.dataset.n; inp.value = before + n + '(' + v.slice(pos); var np = (before + n + '(').length; inp.focus(); inp.setSelectionRange(np, np); if (editing && editing.input && inp !== editing.input) {} var fx = ctx.body.querySelector('.ls-fx'); if (inp !== fx) fx.value = inp.value; closeAC(); }; });
  }
  function canPickRef(){ var ed = editorEl(); if (!ed || ed.value[0] !== '=') return false; var p = ed.selectionStart || ed.value.length; return /[=(,+\-*/^&<>:]\s*$/.test(ed.value.slice(0, p)) || (editing && editing.pick); }
  function insertRef(g){
    var ed = editorEl(); if (!ed) return;
    var txt = SX.rangeA1(g);
    if (!editing.pick) editing.pick = { start: ed.selectionStart || ed.value.length, len: 0 };
    var s = editing.pick.start, v = ed.value;
    ed.value = v.slice(0, s) + txt + v.slice(s + editing.pick.len); editing.pick.len = txt.length;
    var fx = ctx.body.querySelector('.ls-fx'); if (ed !== fx) fx.value = ed.value;
    ed.focus(); ed.setSelectionRange(s + txt.length, s + txt.length);
  }

  /* ---------- pointer on the grid ---------- */
  function hitCell(e){ var td = e.target.closest && e.target.closest('td[data-k]'); if (!td) return null; var p = td.dataset.k.split(':'); return { r: +p[0], c: +p[1], td: td }; }
  function wireGrid(){
    var g = ctx.body.querySelector('.ls-grid');
    var drag = null, lpT = null, touchStart = null;
    g.addEventListener('mousedown', function(e){
      if (e.button !== 0) return;
      if (e.target.closest('.ls-chart') || e.target.closest('.ls-ed') || e.target.closest('.ls-ac')) return;
      if (e.target.closest('[data-fill]')) { e.preventDefault(); drag = { fill: true, g0: rect() }; return; }
      var th = e.target.closest('th[data-ch]'), rh = e.target.closest('th[data-rh]');
      if (th) {
        var c = +th.dataset.ch, rb = th.getBoundingClientRect();
        if (e.clientX > rb.right - 6) { e.preventDefault(); drag = { resize: c, x: e.clientX, w: colW(c) }; return; }
        if (editing) commit();
        if (e.shiftKey) setSel(0, sel.c, dims().R - 1, c, true); else setSel(0, c, used().r < 0 ? 99 : Math.max(used().r, 0), c, true);
        drag = { col: c }; return;
      }
      if (rh) { if (editing) commit(); var r0 = +rh.dataset.rh; setSel(r0, 0, r0, Math.max(used().c, 0), true); drag = { row: r0 }; return; }
      var h = hitCell(e); if (!h) return;
      if (e.target.closest('[data-dd]')) { e.preventDefault(); setSel(h.r, h.c); listPick(h.r, h.c, e.target); return; }
      if (editing && canPickRef()) { e.preventDefault(); editing.picking = true; drag = { pick: true, r: h.r, c: h.c }; insertRef({ r1: h.r, c1: h.c, r2: h.r, c2: h.c }); return; }
      if (editing) commit();
      e.preventDefault(); focusGrid();
      if (e.shiftKey) setSel(sel.r, sel.c, h.r, h.c, true); else setSel(h.r, h.c, null, null, true);
      drag = { sel: true };
    });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    function onMove(e){
      if (!drag || !ctx) return;
      if (drag.resize != null) { var w = Math.max(30, drag.w + e.clientX - drag.x); var colEl = g.querySelectorAll('col')[drag.resize + 1]; if (colEl) colEl.style.width = w + 'px'; drag.nw = w; return; }
      var el = document.elementFromPoint(e.clientX, e.clientY), td = el && el.closest && el.closest('td[data-k]'); if (!td) return;
      var p = td.dataset.k.split(':'), r = +p[0], c = +p[1];
      if (drag.pick) { insertRef({ r1: Math.min(drag.r, r), c1: Math.min(drag.c, c), r2: Math.max(drag.r, r), c2: Math.max(drag.c, c) }); return; }
      if (drag.fill) { var g0 = drag.g0; drag.to = { r: r, c: c }; var vr = Math.abs(r - g0.r2) >= Math.abs(c - g0.c2); sel = vr ? { r: g0.r1, c: g0.c1, r2: Math.max(g0.r2, r), c2: g0.c2 } : { r: g0.r1, c: g0.c1, r2: g0.r2, c2: Math.max(g0.c2, c) }; drawSel(); return; }
      if (drag.sel) { if (r !== sel.r2 || c !== sel.c2) { sel.r2 = r; sel.c2 = c; drawSel(); } }
      if (drag.col != null) { sel.c2 = c; drawSel(); }
    }
    function onUp(){
      if (!drag || !ctx) { drag = null; return; }
      if (drag.resize != null && drag.nw) { var cw = Object.assign({}, sm(cur).get('colW') || {}); cw[drag.resize] = Math.round(drag.nw); tx(function(){ sm(cur).set('colW', cw); }); }
      if (drag.pick && editing) { editing.picking = false; editing.pick = null; var ed = editorEl(); if (ed) ed.focus(); }
      if (drag.fill) fillFrom(drag.g0, rect());
      drag = null;
    }
    g.addEventListener('dblclick', function(e){ var h = hitCell(e); if (!h) { var th = e.target.closest('th[data-ch]'); if (th) autoFit(+th.dataset.ch); return; } setSel(h.r, h.c); startEdit(); });
    // touch: tap selects, tap again edits, press and hold then drag picks a range
    g.addEventListener('touchstart', function(e){
      if (e.target.closest('.ls-chart')) return;
      var h = hitCell(e); if (!h) return;
      touchStart = { r: h.r, c: h.c, x: e.touches[0].clientX, y: e.touches[0].clientY, moved: false, wasSel: sel.r === h.r && sel.c === h.c && sel.r2 === h.r && sel.c2 === h.c, range: false };
      clearTimeout(lpT);
      lpT = setTimeout(function(){ if (touchStart && !touchStart.moved) { touchStart.range = true; setSel(h.r, h.c, null, null, true); if (navigator.vibrate) navigator.vibrate(8); } }, 420);
    }, { passive: true });
    g.addEventListener('touchmove', function(e){
      if (!touchStart) return;
      var t = e.touches[0];
      if (touchStart.range) { e.preventDefault(); var el = document.elementFromPoint(t.clientX, t.clientY), td = el && el.closest && el.closest('td[data-k]'); if (td) { var p = td.dataset.k.split(':'); sel.r2 = +p[0]; sel.c2 = +p[1]; drawSel(); } return; }
      if (Math.abs(t.clientX - touchStart.x) > 8 || Math.abs(t.clientY - touchStart.y) > 8) { touchStart.moved = true; clearTimeout(lpT); }
    }, { passive: false });
    g.addEventListener('touchend', function(e){
      clearTimeout(lpT);
      var t = touchStart; touchStart = null; if (!t) return;
      if (t.range) return;
      if (t.moved) return;
      if (e.target.closest('[data-dd]')) { e.preventDefault(); setSel(t.r, t.c); listPick(t.r, t.c, e.target); return; }
      if (editing && canPickRef()) { e.preventDefault(); insertRef({ r1: t.r, c1: t.c, r2: t.r, c2: t.c }); editing.pick = null; return; }
      if (editing) commit();
      if (t.wasSel) { e.preventDefault(); startEdit(null, true); return; }
      setSel(t.r, t.c, null, null, true);
    });
    g.addEventListener('keydown', function(e){
      if (editing || e.target !== g) return;
      var k = e.key, ctl = e.ctrlKey || e.metaKey;
      if (ctl && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) um.redo(); else um.undo(); return; }
      if (ctl && k === 'y') { e.preventDefault(); um.redo(); return; }
      if (ctl && (k === 'b' || k === 'i' || k === 'u')) { e.preventDefault(); toggleStyle({ b: 'b', i: 'i', u: 'u' }[k]); return; }
      if (ctl && k === 'a') { e.preventDefault(); var u = used(); setSel(0, 0, Math.max(0, u.r), Math.max(0, u.c), true); return; }
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); move(k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0, k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, e.shiftKey); return; }
      if (k === 'Enter') { e.preventDefault(); move(e.shiftKey ? -1 : 1, 0); return; }
      if (k === 'Tab') { e.preventDefault(); move(0, e.shiftKey ? -1 : 1); return; }
      if (k === 'F2') { e.preventDefault(); startEdit(); return; }
      if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); clearRange(false); return; }
      if (k.length === 1 && !ctl && !e.altKey) { e.preventDefault(); startEdit(k); }
    });
    g.addEventListener('copy', function(e){ if (editing) return; e.preventDefault(); copyRange(e.clipboardData, false); });
    g.addEventListener('cut', function(e){ if (editing) return; e.preventDefault(); copyRange(e.clipboardData, true); });
    g.addEventListener('paste', function(e){ if (editing) return; e.preventDefault(); pasteText(e.clipboardData.getData('text/plain')); });
    g.addEventListener('scroll', function(){ closeAC(); });
    ctx._unwire = function(){ window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }
  function autoFit(c){ var u = used(), w = 40; for (var r = 0; r <= Math.min(u.r, 500); r++) w = Math.max(w, String(shown(r, c)).length * 7.4 + 16); var cw = Object.assign({}, sm(cur).get('colW') || {}); cw[c] = Math.min(400, Math.round(w)); tx(function(){ sm(cur).set('colW', cw); }); }
  function listPick(r, c, anchor){
    var vd = (sm(cur).get('valid') || []).find(function(v){ var g = SX.parseRange(v.range); return v.type === 'list' && g && r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2; });
    if (!vd) return;
    LW.menu(Object.assign(anchor, { title: 'Pick one', alignLeft: true }), vd.items.map(function(it){ return { icon: 'ok', label: it, run: function(){ setCell(r, c, it); } }; }));
  }

  /* ---------- copy, paste, fill ---------- */
  function copyRange(dt, cut){
    var g = rect(), rows = [], rawRows = [];
    for (var r = g.r1; r <= g.r2; r++) { var row = [], rr = []; for (var c = g.c1; c <= g.c2; c++) { row.push(shown(r, c)); var x = cell(r, c); rr.push(x ? JSON.parse(JSON.stringify(x)) : null); } rows.push(row.join('\t')); rawRows.push(rr); }
    var text = rows.join('\n');
    clip = { text: text, rows: rawRows, r: g.r1, c: g.c1, cut: cut ? { sid: cur, g: g } : null };
    try { if (dt) dt.setData('text/plain', text); else if (navigator.clipboard) navigator.clipboard.writeText(text); } catch (e) {}
    LW.toast(cut ? 'Cut. Pick where to paste.' : 'Copied');
  }
  async function pasteFromClipboard(){
    var t = null; try { t = await navigator.clipboard.readText(); } catch (e) {}
    if (t == null && clip) t = clip.text;
    if (t == null) { LW.toast('Use Ctrl+V or long-press to paste'); return; }
    pasteText(t);
  }
  function pasteText(t){
    var g = rect(), n = 0;
    tx(function(){
      if (clip && t != null && t.replace(/\r/g, '') === clip.text.replace(/\r/g, '')) {
        var dr = g.r1 - clip.r, dc = g.c1 - clip.c;
        clip.rows.forEach(function(row, i){ row.forEach(function(x, j){ var k = key(g.r1 + i, g.c1 + j); if (!x) { cm(cur).delete(k); return; } var y = Object.assign({}, x); if (typeof y.v === 'string' && y.v[0] === '=' && !clip.cut) y.v = SX.moveRefs(y.v, dr, dc); cm(cur).set(k, y); n++; }); });
        if (clip.cut) { var cg = clip.cut.g; for (var r = cg.r1; r <= cg.r2; r++) for (var c = cg.c1; c <= cg.c2; c++) { if (r - cg.r1 + g.r1 === r && c - cg.c1 + g.c1 === c && clip.cut.sid === cur) continue; cm(clip.cut.sid).delete(key(r, c)); } clip = null; }
      } else {
        String(t).replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach(function(line, i){ line.split('\t').forEach(function(v, j){ var k = key(g.r1 + i, g.c1 + j), old = cm(cur).get(k); if (v === '') { if (old) cm(cur).set(k, Object.assign({}, old, { v: '' })); return; } cm(cur).set(k, Object.assign({}, old || {}, { v: v })); n++; }); });
      }
    });
    LW.logChange('paste:' + cur, 'pasted ' + n + (n === 1 ? ' cell' : ' cells') + ' into ' + sheetName(cur), rectA1(g), n);
  }
  function fillFrom(g0, g1){
    if (g1.r2 === g0.r2 && g1.c2 === g0.c2) return;
    var down = g1.r2 > g0.r2, n = 0;
    tx(function(){
      if (down) {
        for (var c = g0.c1; c <= g0.c2; c++) {
          var src = [], nums = true; for (var r = g0.r1; r <= g0.r2; r++) { var x = cell(r, c); src.push(x); var lv = x ? SX.literal(x.v) : null; if (typeof lv !== 'number') nums = false; }
          var step = nums && src.length > 1 ? SX.literal(src[src.length - 1].v) - SX.literal(src[src.length - 2].v) : (nums && src.length === 1 ? 0 : null);
          for (var r2 = g0.r2 + 1; r2 <= g1.r2; r2++) {
            var i = (r2 - g0.r1) % src.length, s = src[i], k = key(r2, c);
            if (!s) { cm(cur).delete(k); continue; }
            var y = Object.assign({}, s);
            if (typeof y.v === 'string' && y.v[0] === '=') y.v = SX.moveRefs(y.v, r2 - (g0.r1 + i), 0);
            else if (nums && src.length > 1) y.v = String(+(SX.literal(src[src.length - 1].v) + step * (r2 - g0.r2)).toFixed(10));
            cm(cur).set(k, y); n++;
          }
        }
      } else {
        for (var r3 = g0.r1; r3 <= g0.r2; r3++) {
          var srcs = []; for (var c3 = g0.c1; c3 <= g0.c2; c3++) srcs.push(cell(r3, c3));
          for (var c4 = g0.c2 + 1; c4 <= g1.c2; c4++) { var j = (c4 - g0.c1) % srcs.length, s2 = srcs[j], k2 = key(r3, c4); if (!s2) { cm(cur).delete(k2); continue; } var y2 = Object.assign({}, s2); if (typeof y2.v === 'string' && y2.v[0] === '=') y2.v = SX.moveRefs(y2.v, 0, c4 - (g0.c1 + j)); cm(cur).set(k2, y2); n++; }
        }
      }
    });
    LW.logChange('fill:' + cur, 'filled ' + n + (n === 1 ? ' cell' : ' cells'), rectA1(g1), n);
  }
  function fillDown(){ var g = rect(); if (g.r1 === g.r2) { LW.toast('Select the cell to copy and the cells below it'); return; } fillFrom({ r1: g.r1, c1: g.c1, r2: g.r1, c2: g.c2 }, g); }
  function clearRange(all){
    var g = rect(), n = 0;
    tx(function(){ for (var r = g.r1; r <= g.r2; r++) for (var c = g.c1; c <= g.c2; c++) { var k = key(r, c), x = cm(cur).get(k); if (!x) continue; n++; if (all || (!x.s && !x.cm)) cm(cur).delete(k); else cm(cur).set(k, Object.assign({}, x, { v: '' })); } });
    if (n) LW.logChange('clear:' + cur, 'cleared ' + rectA1(g), null, n);
  }

  /* ---------- formatting ---------- */
  function eachSel(fn){ var g = rect(); tx(function(){ for (var r = g.r1; r <= g.r2; r++) for (var c = g.c1; c <= g.c2; c++) { var k = key(r, c), x = cm(cur).get(k) || {}; var s = Object.assign({}, x.s || {}); fn(s, r, c); Object.keys(s).forEach(function(q){ if (s[q] == null || s[q] === false || s[q] === '') delete s[q]; }); var y = Object.assign({}, x, { s: Object.keys(s).length ? s : undefined }); if (!y.s) delete y.s; if (y.v == null && !y.s && !y.cm) cm(cur).delete(k); else cm(cur).set(k, y); } }); LW.logChange('fmt:' + cur, 'formatted ' + rectA1(), null, 1); }
  function curStyle(){ var x = cell(sel.r, sel.c); return (x && x.s) || {}; }
  function toggleStyle(p){ var on = !curStyle()[p]; eachSel(function(s){ s[p] = on || null; }); }
  function setStyle(p, v){ eachSel(function(s){ s[p] = v || null; }); }
  function swatches(anchor, list, onPick){
    var html = '<div class="lw-swg" style="display:grid;grid-template-columns:repeat(6,30px);gap:8px;padding:8px">' + list.map(function(c){ return '<button data-c="' + c + '" style="width:30px;height:30px;border-radius:10px;background:' + c + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)"></button>'; }).join('') + '</div><button data-c="" style="margin:2px 8px 8px;font-size:12.5px;color:var(--lw-sub)">No colour</button>';
    if (!LW.isDesk()) { var s = LW.sheet({ title: 'Pick a colour', html: html }); s.body.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = function(){ s.close(); onPick(b.dataset.c); }; }); return; }
    var m = document.createElement('div'); m.className = 'lw-menu'; m.innerHTML = html; document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(); m.style.left = Math.min(window.innerWidth - m.offsetWidth - 10, r.left) + 'px'; m.style.top = (r.bottom + 6) + 'px';
    var away = function(e){ if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', away, true); } };
    setTimeout(function(){ document.addEventListener('mousedown', away, true); }, 0);
    m.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = function(){ m.remove(); document.removeEventListener('mousedown', away, true); onPick(b.dataset.c); }; });
  }
  function bumpDp(d){ eachSel(function(s, r, c){ var v = value(r, c); var cur2 = s.dp != null ? s.dp : (typeof v === 'number' ? Math.min(6, (String(SX.fmtGeneral(v)).split('.')[1] || '').length) : 0); s.dp = Math.max(0, Math.min(10, cur2 + d)); }); }
  function toggleMerge(){
    var g = rect(), ms = merges().slice();
    var hit = ms.filter(function(m){ return !(m.r2 < g.r1 || m.r1 > g.r2 || m.c2 < g.c1 || m.c1 > g.c2); });
    if (hit.length) ms = ms.filter(function(m){ return hit.indexOf(m) < 0; });
    else { if (g.r1 === g.r2 && g.c1 === g.c2) { LW.toast('Select two or more cells to merge'); return; } ms.push(g); tx(function(){ var x = cm(cur).get(key(g.r1, g.c1)) || {}; cm(cur).set(key(g.r1, g.c1), Object.assign({}, x, { s: Object.assign({}, x.s || {}, { al: 'center' }) })); }); }
    tx(function(){ sm(cur).set('merges', ms); });
    LW.logChange('merge:' + cur, hit.length ? 'unmerged ' + rectA1(g) : 'merged ' + rectA1(g), null, 1);
  }

  /* ---------- rows and columns ---------- */
  function shift(axis, at, n){
    var name = sheetName(cur);
    tx(function(){
      var m = cm(cur), all = [];
      m.forEach(function(v, k){ all.push([k, v]); });
      all.forEach(function(e){ var p = e[0].split(':'), r = +p[0], c = +p[1]; if ((axis === 'r' ? r : c) >= at) m.delete(e[0]); });
      all.forEach(function(e){ var p = e[0].split(':'), r = +p[0], c = +p[1], idx = axis === 'r' ? r : c; if (idx < at) return; if (n < 0 && idx < at - n) return; if (axis === 'r') r += n; else c += n; m.set(key(r, c), e[1]); });
      // formulas on every sheet that point here
      sheetIds().forEach(function(sid){ cm(sid).forEach(function(v, k){ if (v && typeof v.v === 'string' && v.v[0] === '=') { var nv = SX.shiftRefs(v.v, axis, at, n, name, sid === cur); if (nv !== v.v) cm(sid).set(k, Object.assign({}, v, { v: nv })); } }); });
      if (axis === 'c') { var cw = sm(cur).get('colW') || {}, nw = {}; Object.keys(cw).forEach(function(k){ var c = +k; if (c < at) nw[c] = cw[k]; else if (!(n < 0 && c < at - n)) nw[c + n] = cw[k]; }); sm(cur).set('colW', nw); }
      var mv = function(g){ var o = Object.assign({}, g); if (axis === 'r') { if (o.r1 >= at) o.r1 += n; if (o.r2 >= at) o.r2 += n; } else { if (o.c1 >= at) o.c1 += n; if (o.c2 >= at) o.c2 += n; } return o.r2 < o.r1 || o.c2 < o.c1 ? null : o; };
      sm(cur).set('merges', merges().map(mv).filter(Boolean));
      ['rules', 'valid'].forEach(function(f){ var l = sm(cur).get(f); if (l && l.length) sm(cur).set(f, l.map(function(x){ var g = SX.parseRange(x.range); if (!g) return x; var g2 = mv(g); return g2 ? Object.assign({}, x, { range: SX.rangeA1(g2) }) : null; }).filter(Boolean)); });
      chm(cur).forEach(function(spec, id){ var g = SX.parseRange(spec.range); if (!g) return; var g2 = mv(g); if (g2) chm(cur).set(id, Object.assign({}, spec, { range: SX.rangeA1(g2) })); });
    });
    LW.logChange('rc:' + cur, (n > 0 ? 'added ' : 'deleted ') + Math.abs(n) + (axis === 'r' ? (Math.abs(n) === 1 ? ' row' : ' rows') : (Math.abs(n) === 1 ? ' column' : ' columns')), null, Math.abs(n));
  }
  function insRows(below){ var g = rect(); shift('r', below ? g.r2 + 1 : g.r1, g.r2 - g.r1 + 1); }
  function insCols(right){ var g = rect(); shift('c', right ? g.c2 + 1 : g.c1, g.c2 - g.c1 + 1); }
  function delRows(){ var g = rect(); shift('r', g.r1, -(g.r2 - g.r1 + 1)); setSel(g.r1, sel.c); }
  function delCols(){ var g = rect(); shift('c', g.c1, -(g.c2 - g.c1 + 1)); setSel(sel.r, g.c1); }

  /* ---------- data tools ---------- */
  function region(){
    // the block of filled cells around the cursor, used when only one cell is selected
    var g = rect();
    if (g.r1 !== g.r2 || g.c1 !== g.c2) { if (g.r1 > 0) { var allText = true; for (var hc = g.c1; hc <= g.c2; hc++) { var hv = value(g.r1 - 1, hc); if (typeof hv !== 'string' || hv === '') allText = false; } var topNum = typeof value(g.r1, g.c1) === 'number' || typeof value(g.r1, g.c2) === 'number'; if (allText && topNum) return { r1: g.r1 - 1, c1: g.c1, r2: g.r2, c2: g.c2 }; } return g; }
    var filled = function(r, c){ var x = cell(r, c); return x && x.v != null && x.v !== ''; };
    var r1 = g.r1, r2 = g.r1, c1 = g.c1, c2 = g.c1, grew = true, u = used();
    while (grew) { grew = false;
      if (r1 > 0) for (var c = c1; c <= c2; c++) if (filled(r1 - 1, c)) { r1--; grew = true; break; }
      if (r2 < u.r) for (var c2b = c1; c2b <= c2; c2b++) if (filled(r2 + 1, c2b)) { r2++; grew = true; break; }
      if (c1 > 0) for (var r = r1; r <= r2; r++) if (filled(r, c1 - 1)) { c1--; grew = true; break; }
      if (c2 < u.c) for (var rb = r1; rb <= r2; rb++) if (filled(rb, c2 + 1)) { c2++; grew = true; break; }
    }
    return { r1: r1, c1: c1, r2: r2, c2: c2 };
  }
  function hasHeader(g){ var a = value(g.r1, g.c1), b = value(g.r1 + 1, g.c1); var top = []; for (var c = g.c1; c <= g.c2; c++) top.push(value(g.r1, c)); return top.every(function(v){ return typeof v === 'string' && v !== ''; }) && g.r2 > g.r1; }
  function sortBy(col, asc, g, header){
    g = g || region(); header = header == null ? hasHeader(g) : header;
    var start = header ? g.r1 + 1 : g.r1, rows = [];
    for (var r = start; r <= g.r2; r++) { var row = []; for (var c = g.c1; c <= g.c2; c++) row.push(cell(r, c) || null); rows.push({ r: r, cells: row, k: value(r, col) }); }
    rows.sort(function(a, b){ var x = a.k, y = b.k; if (x == null || x === '') return 1; if (y == null || y === '') return -1; var d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }); return asc ? d : -d; });
    tx(function(){ rows.forEach(function(row, i){ var to = start + i; row.cells.forEach(function(x, j){ var k = key(to, g.c1 + j); if (!x) cm(cur).delete(k); else { var y = Object.assign({}, x); if (typeof y.v === 'string' && y.v[0] === '=') y.v = SX.moveRefs(y.v, to - row.r, 0); cm(cur).set(k, y); } }); }); });
    LW.logChange('sort:' + cur, 'sorted ' + SX.rangeA1(g) + ' by column ' + SX.colName(col), (asc ? 'A to Z' : 'Z to A'), rows.length);
  }
  async function sortDialog(){
    var g = region(), header = hasHeader(g), opts = [];
    for (var c = g.c1; c <= g.c2; c++) opts.push([String(c), SX.colName(c) + (header ? ' (' + String(value(g.r1, c)).slice(0, 20) + ')' : '')]);
    var v = await LW.form('Sort ' + SX.rangeA1(g), [{ name: 'c', label: 'Sort by', type: 'select', value: String(sel.c), options: opts }, { name: 'o', label: 'Order', type: 'select', value: 'a', options: [['a', 'Smallest to largest, A to Z'], ['d', 'Largest to smallest, Z to A']] }, { name: 'h', label: 'First row', type: 'select', value: header ? 'y' : 'n', options: [['y', 'Is a header, keep it at the top'], ['n', 'Is data, sort it too']] }], 'Sort');
    if (v) sortBy(+v.c, v.o === 'a', g, v.h === 'y');
  }
  function filterHidden(){
    var f = filters[cur], out = {}; if (!f) return out;
    for (var r = f.hr + 1; r <= f.r2; r++) { var v = shown(r, f.c); if (f.hide[v]) out[r] = 1; }
    return out;
  }
  function filterDialog(){
    var g = region(), c = sel.c, header = hasHeader(g) ? g.r1 : g.r1 - 1, vals = {}, f = filters[cur] && filters[cur].c === c ? filters[cur] : null;
    for (var r = header + 1; r <= g.r2; r++) { var v = shown(r, c); vals[v] = (vals[v] || 0) + 1; }
    var keys = Object.keys(vals).sort(function(a, b){ return a.localeCompare(b, undefined, { numeric: true }); });
    var s = LW.sheet({ title: 'Filter column ' + SX.colName(c), html: '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 8px">Only you see the filter. Untick values to hide their rows.</div><div class="lw-list" style="max-height:46vh;overflow:auto">' + keys.map(function(k, i){ return '<label class="lw-li" style="cursor:pointer"><input type="checkbox" data-i="' + i + '"' + (f && f.hide[k] ? '' : ' checked') + ' style="width:18px;height:18px;accent-color:#1e90ff"><span style="flex:1">' + esc(k || '(empty)') + '</span><small>' + vals[k] + '</small></label>'; }).join('') + '</div><div class="lw-actions"><button class="lw-btn g" data-clear>Clear filter</button><button class="lw-btn p" data-ok>Apply</button></div>' });
    s.body.querySelector('[data-ok]').onclick = function(){ var hide = {}; s.body.querySelectorAll('[data-i]').forEach(function(b){ if (!b.checked) hide[keys[+b.dataset.i]] = 1; }); filters[cur] = Object.keys(hide).length ? { c: c, hr: header, r2: g.r2, hide: hide } : null; s.close(); paintAll(); };
    s.body.querySelector('[data-clear]').onclick = function(){ filters[cur] = null; s.close(); paintAll(); };
  }
  async function rulesDialog(){
    var list = sm(cur).get('rules') || [];
    var v = await LW.form('Highlight rules', [
      { type: 'note', html: list.length ? 'Rules on this sheet: ' + list.map(function(r, i){ return '<b>' + esc(r.range) + '</b> ' + esc(ruleText(r)); }).join(', ') + '. <a href="#" data-clr style="color:#1e90ff">Remove all</a>' : 'Colour cells automatically when they match a rule.' },
      { name: 'range', label: 'Cells', value: rectA1(region()) },
      { name: 'op', label: 'Colour cells that are', type: 'select', value: 'gt', options: [['gt', 'Greater than'], ['lt', 'Less than'], ['between', 'Between'], ['eq', 'Equal to'], ['has', 'Text that contains'], ['above', 'Above average'], ['below', 'Below average'], ['top', 'In the top %'], ['dup', 'Duplicates']] },
      { name: 'v1', label: 'Value', value: '' }, { name: 'v2', label: 'And (for Between)', value: '' },
      { name: 'col', label: 'Colour', type: 'select', value: 'red', options: [['red', 'Light red'], ['green', 'Light green'], ['yellow', 'Yellow'], ['blue', 'Light blue']] }
    ], 'Add rule');
    setTimeout(function(){}, 0);
    if (!v) return;
    if (!SX.parseRange(v.range)) { LW.toast('Type cells like B2:B12'); return; }
    var pal = { red: ['#fee2e2', '#991b1b'], green: ['#dcfce7', '#166534'], yellow: ['#fef9c3', '#854d0e'], blue: ['#dbeafe', '#1e40af'] }[v.col];
    tx(function(){ sm(cur).set('rules', list.concat([{ range: v.range.toUpperCase(), op: v.op, v1: v.v1, v2: v.v2, bg: pal[0], col: pal[1] }])); });
    LW.logChange('rule:' + cur, 'added a highlight rule', v.range + ' ' + ruleText({ op: v.op, v1: v.v1, v2: v.v2 }), 1);
  }
  function ruleText(r){ return { gt: 'greater than ' + r.v1, lt: 'less than ' + r.v1, between: 'between ' + r.v1 + ' and ' + r.v2, eq: 'equal to ' + r.v1, has: 'containing ' + r.v1, above: 'above average', below: 'below average', top: 'top ' + (r.v1 || 10) + '%', dup: 'duplicates' }[r.op] || ''; }
  async function validDialog(){
    var v = await LW.form('Allowed values', [
      { type: 'note', html: 'Stop typing mistakes by limiting what can go in these cells. Lists show a pick button in each cell.' },
      { name: 'range', label: 'Cells', value: rectA1() },
      { name: 'type', label: 'Allow', type: 'select', value: 'list', options: [['list', 'A list of choices'], ['number', 'A number'], ['whole', 'A whole number'], ['none', 'Anything (remove the limit)']] },
      { name: 'items', label: 'Choices, separated by commas', value: '', placeholder: 'Yes, No, Maybe' },
      { name: 'min', label: 'Smallest number', value: '' }, { name: 'max', label: 'Largest number', value: '' }
    ], 'Save');
    if (!v || !SX.parseRange(v.range)) return;
    var list = (sm(cur).get('valid') || []).filter(function(x){ return x.range !== v.range.toUpperCase(); });
    if (v.type !== 'none') list.push({ range: v.range.toUpperCase(), type: v.type, items: v.items.split(',').map(function(x){ return x.trim(); }).filter(Boolean), min: v.min, max: v.max });
    tx(function(){ sm(cur).set('valid', list); });
    LW.logChange('valid:' + cur, 'set allowed values for ' + v.range, null, 1);
  }
  function setFreeze(r, c){ tx(function(){ sm(cur).set('frozenR', r); sm(cur).set('frozenC', c); }); }
  function freezeMenu(b){ LW.menu(Object.assign(b, { title: 'Freeze', alignLeft: true }), [[0, 0, 'Nothing'], [1, 0, 'Top row'], [0, 1, 'First column'], [1, 1, 'Top row and first column']].map(function(x){ return { icon: (sm(cur).get('frozenR') || 0) === x[0] && (sm(cur).get('frozenC') || 0) === x[1] ? 'ok' : 'freeze', label: x[2], run: function(){ setFreeze(x[0], x[1]); } }; })); }
  function autoSum(fn){
    fn = fn || 'SUM';
    var g = rect();
    if (g.r1 !== g.r2 || g.c1 !== g.c2) {
      // a range: put a total under each column
      var row = g.r2 + 1; tx(function(){ for (var c = g.c1; c <= g.c2; c++) cm(cur).set(key(row, c), Object.assign({}, cell(row, c) || {}, { v: '=' + fn + '(' + SX.a1(g.r1, c) + ':' + SX.a1(g.r2, c) + ')' })); });
      LW.logChange('sum:' + cur, 'added ' + fn.toLowerCase() + ' totals', SX.rangeA1({ r1: row, c1: g.c1, r2: row, c2: g.c2 }), g.c2 - g.c1 + 1); setSel(row, g.c1, row, g.c2); return;
    }
    var r = sel.r - 1, c = sel.c, isNum = function(rr, cc){ return typeof value(rr, cc) === 'number'; };
    var f;
    if (r >= 0 && isNum(r, c)) { var top = r; while (top > 0 && isNum(top - 1, c)) top--; f = '=' + fn + '(' + SX.a1(top, c) + ':' + SX.a1(r, c) + ')'; }
    else if (c > 0 && isNum(sel.r, c - 1)) { var lc = c - 1, left = lc; while (left > 0 && isNum(sel.r, left - 1)) left--; f = '=' + fn + '(' + SX.a1(sel.r, left) + ':' + SX.a1(sel.r, lc) + ')'; }
    else { startEdit('=' + fn + '('); return; }
    setCell(sel.r, sel.c, f); move(1, 0);
  }
  function sumMenu(b){ LW.menu(Object.assign(b, { title: 'Quick totals', alignLeft: true }), [['SUM', 'Sum'], ['AVERAGE', 'Average'], ['COUNT', 'Count numbers'], ['MAX', 'Largest'], ['MIN', 'Smallest']].map(function(x){ return { icon: 'sigma', label: x[1], run: function(){ autoSum(x[0]); } }; })); }
  var CATS = { 'Common': ['SUM','AVERAGE','COUNT','COUNTA','MIN','MAX','IF','ROUND','SUMIF','COUNTIF','VLOOKUP'], 'Statistics': ['AVERAGE','MEDIAN','MODE','STDEV','STDEV.P','VAR','VAR.P','CORREL','SLOPE','INTERCEPT','RSQ','FORECAST','COVARIANCE.S','PERCENTILE','QUARTILE','LARGE','SMALL','RANK','GEOMEAN','NORM.DIST','NORM.S.INV','T.DIST.2T','T.INV.2T','AVERAGEIF','AVERAGEIFS','COUNTIFS','SUMIFS','MINIFS','MAXIFS'], 'Maths': ['SUM','PRODUCT','SUMPRODUCT','SUMSQ','ROUND','ROUNDUP','ROUNDDOWN','INT','ABS','SQRT','POWER','EXP','LN','LOG','LOG10','MOD','PI','RAND','RANDBETWEEN'], 'Logic': ['IF','IFS','IFERROR','AND','OR','NOT','ISBLANK','ISNUMBER','ISTEXT','ISERROR'], 'Lookup': ['VLOOKUP','HLOOKUP','XLOOKUP','INDEX','MATCH'], 'Text': ['CONCAT','TEXTJOIN','LEFT','RIGHT','MID','LEN','UPPER','LOWER','PROPER','TRIM','TEXT','VALUE'], 'Dates': ['TODAY','NOW','DATE','YEAR','MONTH','DAY'], 'Finance': ['PMT','FV','PV','NPV'] };
  function functionsDialog(){
    var cat = 'Common';
    var s = LW.sheet({ title: 'Insert a function', html: '' });
    var draw = function(q){
      var names = q ? Object.keys(SX.DOCS).filter(function(n){ return (n + ' ' + SX.DOCS[n]).toLowerCase().indexOf(q.toLowerCase()) >= 0; }) : CATS[cat];
      s.body.innerHTML = '<label class="lw-field"><input data-q placeholder="Search, like average or lookup" value="' + esc(q || '') + '"></label>' + (q ? '' : '<div class="lw-pills" style="margin-bottom:8px">' + Object.keys(CATS).map(function(k){ return '<button class="lw-pill' + (k === cat ? ' on' : '') + '" data-cat="' + k + '">' + k + '</button>'; }).join('') + '</div>') +
        '<div class="lw-list">' + names.map(function(n){ return '<button class="lw-li" data-n="' + n + '"><span style="flex:1"><b style="font-family:ui-monospace,Menlo,monospace;color:var(--lw-onink);font-size:13px">' + n + '</b><small>' + esc(SX.DOCS[n] || '') + '</small></span></button>'; }).join('') + '</div>';
      var qi = s.body.querySelector('[data-q]'); qi.oninput = function(){ var v = qi.value; draw(v); var q2 = s.body.querySelector('[data-q]'); q2.focus(); q2.setSelectionRange(v.length, v.length); };
      s.body.querySelectorAll('[data-cat]').forEach(function(b){ b.onclick = function(){ cat = b.dataset.cat; draw(); }; });
      s.body.querySelectorAll('[data-n]').forEach(function(b){ b.onclick = function(){ s.close(); var n = b.dataset.n; if (editing) { var ed = editorEl(); ed.value += (ed.value ? '' : '=') + n + '('; ed.focus(); } else startEdit('=' + n + '(', !LW.isDesk()); }; });
    };
    draw();
  }
  function quickFn(n){ return { id: 's-fn-' + n, icon: 'fx', label: n, glyph: '<span class="lw-fnm">' + n + '</span>', run: function(){ if (editing) { var ed = editorEl(); ed.value += n + '('; ed.focus(); } else startEdit('=' + n + '(', !LW.isDesk()); } }; }

  /* ---------- sheets ---------- */
  function newSheetId(){ return 's' + LW.uid8(); }
  function addSheet(name, fill){
    var id = newSheetId(), names = sheetIds().map(sheetName);
    var base = name || 'Sheet', n = name ? '' : sheetIds().length + 1, nm = base + (n ? n : '');
    var i = 2; while (names.indexOf(nm) >= 0) nm = base + ' ' + (i++);
    tx(function(){ sm(id).set('name', nm); order.push([id]); if (fill) fill(id); });
    um.addToScope([cm(id), sm(id), chm(id)]);
    LW.logChange('sheet', 'added the sheet "' + nm + '"', null, 2);
    switchSheet(id);
    return id;
  }
  function switchSheet(id){ if (editing) commit(); cur = id; sel = { r: 0, c: 0, r2: 0, c2: 0 }; usedCache = {}; built = null; build(); drawTabs(); }
  function drawTabs(){
    var t = ctx.body.querySelector('.ls-tabs'); if (!t) return;
    t.innerHTML = sheetIds().map(function(id){ return '<button class="' + (id === cur ? 'on' : '') + '" data-s="' + id + '">' + esc(sheetName(id)) + '</button>'; }).join('') + '<button data-add aria-label="Add sheet">' + I('plus', 16, 2) + '</button>';
    t.querySelectorAll('[data-s]').forEach(function(b){
      b.onclick = function(){ if (b.dataset.s === cur) sheetMenu(b); else switchSheet(b.dataset.s); };
      b.oncontextmenu = function(e){ e.preventDefault(); sheetMenu(b); };
    });
    t.querySelector('[data-add]').onclick = function(){ addSheet(); };
  }
  function sheetMenu(b){
    var id = b.dataset.s, ids = sheetIds(), i = ids.indexOf(id);
    LW.menu(Object.assign(b, { title: sheetName(id), alignLeft: true }), [
      { icon: 'pen', label: 'Rename', run: async function(){ var v = await LW.form('Rename sheet', [{ name: 'n', label: 'Name', value: sheetName(id) }], 'Save'); if (v && v.n.trim()) { var nm = v.n.trim().slice(0, 40); tx(function(){ sm(id).set('name', nm); }); LW.logChange('sheet', 'renamed a sheet to "' + nm + '"', null, 1); } } },
      { icon: 'dup', label: 'Duplicate', run: function(){ var src = id; addSheet(sheetName(src) + ' copy', function(nid){ cm(src).forEach(function(v, k){ cm(nid).set(k, JSON.parse(JSON.stringify(v))); }); sm(src).forEach(function(v, k){ if (k !== 'name') sm(nid).set(k, JSON.parse(JSON.stringify(v))); }); }); } },
      { icon: 'chevL', label: 'Move left', run: function(){ if (i > 0) tx(function(){ order.delete(i, 1); order.insert(i - 1, [id]); }); } },
      { icon: 'chevR', label: 'Move right', run: function(){ if (i < ids.length - 1) tx(function(){ order.delete(i, 1); order.insert(i + 1, [id]); }); } },
      { icon: 'trash', label: 'Delete sheet', danger: true, run: async function(){ if (ids.length < 2) { LW.toast('A spreadsheet needs at least one sheet'); return; } if (!(await LW.confirm('Delete "' + sheetName(id) + '"?', 'Everything on this sheet goes, for everyone.', 'Delete', true))) return; tx(function(){ order.delete(sheetIds().indexOf(id), 1); }); LW.logChange('sheet', 'deleted the sheet "' + sheetName(id) + '"', null, 2); switchSheet(sheetIds()[Math.max(0, i - 1)]); } }
    ]);
  }

  /* ---------- charts ---------- */
  function chartData(spec, sid){
    sid = sid || cur;
    var g = SX.parseRange(spec.range); if (!g) return { labels: [], series: [] };
    var u = used(sid); g.r2 = Math.min(g.r2, Math.max(u.r, g.r1)); g.c2 = Math.min(g.c2, Math.max(u.c, g.c1));
    var v = function(r, c){ return eng.cell(sid, r, c); };
    var head = true; for (var c = g.c1; c <= g.c2; c++) { var x = v(g.r1, c); if (typeof x === 'number') head = false; }
    var firstLabels = false; for (var r = g.r1 + (head ? 1 : 0); r <= g.r2; r++) { var y = v(r, g.c1); if (typeof y === 'string' && y !== '') firstLabels = true; }
    // a first column of years, dates or names is the labels along the bottom, not a series
    if (!firstLabels && g.c2 > g.c1 && spec.type !== 'scatter') {
      var hv = head ? String(v(g.r1, g.c1) || '') : '', yrs = true;
      for (var ry = g.r1 + (head ? 1 : 0); ry <= g.r2; ry++) { var yv = v(ry, g.c1); if (!(typeof yv === 'number' && Number.isInteger(yv) && yv >= 1800 && yv <= 2200)) yrs = false; }
      if (yrs || /year|date|month|quarter|period|country|region|name|week|day/i.test(hv) || ((cell(g.r1 + 1, g.c1, sid) || {}).s || {}).nf === 'date') firstLabels = true;
    }
    if (spec.type === 'scatter' || (!firstLabels && g.c2 > g.c1 && spec.type === 'line' && false)) firstLabels = false;
    var r0 = g.r1 + (head ? 1 : 0), labels = [], series = [], xs = [];
    var c0 = firstLabels || (spec.type === 'scatter' && g.c2 > g.c1) ? g.c1 + 1 : g.c1;
    for (var rr = r0; rr <= g.r2; rr++) { var lv = v(rr, g.c1); labels.push(firstLabels ? String(lv == null ? '' : SX.formatValue(lv, (cell(rr, g.c1, sid) || {}).s)) : String(rr - r0 + 1)); xs.push(typeof lv === 'number' ? lv : rr - r0 + 1); }
    for (var cc = c0; cc <= g.c2; cc++) { var vals = []; for (var r2 = r0; r2 <= g.r2; r2++) { var q = v(r2, cc); vals.push(typeof q === 'number' ? q : 0); } series.push({ name: head ? String(v(g.r1, cc) || SX.colName(cc)) : SX.colName(cc), values: vals }); }
    if (!firstLabels && head && spec.type !== 'scatter' && g.c2 > g.c1) {}
    var out = { type: spec.type, title: spec.title, labels: labels, series: series };
    if (spec.type === 'scatter') { out.xvalues = xs; if (spec.trend && series[0] && xs.length > 2) { try { var o = SX.ols(series[0].values, xs.map(function(x){ return [x]; }), ['x']); out.trend = { a: o.coef[0].b, b: o.coef[1].b }; } catch (e) {} } }
    return out;
  }
  async function chartDialog(id){
    var spec = id ? chm(cur).get(id) : { type: 'bar', range: rectA1(region()), title: '' };
    var v = await LW.form(id ? 'Edit chart' : 'Insert chart', [
      { name: 'type', label: 'Type', type: 'select', value: spec.type, options: [['bar', 'Bars'], ['line', 'Line'], ['pie', 'Pie'], ['scatter', 'Scatter (X in the first column)']] },
      { name: 'range', label: 'Data, with headers in the first row', value: spec.range },
      { name: 'title', label: 'Title', value: spec.title || '' },
      { name: 'trend', label: 'Trend line (scatter)', type: 'select', value: spec.trend ? 'y' : 'n', options: [['n', 'No'], ['y', 'Yes, a straight line of best fit']] }
    ], id ? 'Save' : 'Insert');
    if (!v) return;
    if (!SX.parseRange(v.range)) { LW.toast('Type cells like A1:C12'); return; }
    var g = ctx.body.querySelector('.ls-grid');
    var next = Object.assign({}, spec, { type: v.type, range: v.range.toUpperCase(), title: v.title.trim(), trend: v.trend === 'y' });
    if (!id) { next.x = (g ? g.scrollLeft : 0) + 80; next.y = (g ? g.scrollTop : 0) + 50; next.w = LW.isDesk() ? 420 : Math.min(330, window.innerWidth - 40); next.h = 270; id = 'c' + LW.uid8(); }
    tx(function(){ chm(cur).set(id, next); });
    LW.logChange('chart:' + id, 'made a chart', (next.title || '') + ' from ' + next.range, 4);
  }
  function drawCharts(){
    var o = ctx.body.querySelector('.ls-over'); if (!o) return;
    var dk = document.body.classList.contains('dark-mode'), seen = {};
    chm(cur).forEach(function(spec, id){
      seen[id] = 1;
      var el = o.querySelector('.ls-chart[data-id="' + id + '"]');
      if (!el) { el = document.createElement('div'); el.className = 'ls-chart'; el.dataset.id = id; el.innerHTML = '<header><b></b><span class="lw-ib" data-m style="width:28px;height:28px">' + I('more', 18) + '</span></header><div class="ls-cb"></div><div class="ls-rz"></div>'; o.appendChild(el); wireChart(el, id); }
      el.style.left = (spec.x || 60) + 'px'; el.style.top = (spec.y || 40) + 'px'; el.style.width = (spec.w || 400) + 'px'; el.style.height = (spec.h || 260) + 'px';
      el.querySelector('header b').textContent = spec.title || 'Chart';
      var d = chartData(spec); d.title = '';
      el.querySelector('.ls-cb').innerHTML = LW.chartSVG(d, (spec.w || 400) - 12, (spec.h || 260) - 44, dk);
    });
    o.querySelectorAll('.ls-chart').forEach(function(el){ if (!seen[el.dataset.id]) el.remove(); });
  }
  function wireChart(el, id){
    var mode = null, sx, sy, s0;
    var down = function(e, m){ var t = e.touches ? e.touches[0] : e; mode = m; sx = t.clientX; sy = t.clientY; s0 = Object.assign({}, chm(cur).get(id)); e.preventDefault(); e.stopPropagation(); };
    var mv = function(e){ if (!mode) return; var t = e.touches ? e.touches[0] : e, dx = t.clientX - sx, dy = t.clientY - sy; if (mode === 'm') { el.style.left = Math.max(0, s0.x + dx) + 'px'; el.style.top = Math.max(0, s0.y + dy) + 'px'; } else { el.style.width = Math.max(220, s0.w + dx) + 'px'; el.style.height = Math.max(160, s0.h + dy) + 'px'; } if (e.cancelable) e.preventDefault(); };
    var up = function(){ if (!mode) return; var m = mode; mode = null; var spec = chm(cur).get(id); if (!spec) return; var n = Object.assign({}, spec, m === 'm' ? { x: parseInt(el.style.left), y: parseInt(el.style.top) } : { w: parseInt(el.style.width), h: parseInt(el.style.height) }); if (n.x !== spec.x || n.y !== spec.y || n.w !== spec.w || n.h !== spec.h) tx(function(){ chm(cur).set(id, n); }); };
    var hd = el.querySelector('header'), rz = el.querySelector('.ls-rz');
    hd.addEventListener('mousedown', function(e){ if (!e.target.closest('[data-m]')) down(e, 'm'); }); hd.addEventListener('touchstart', function(e){ if (!e.target.closest('[data-m]')) down(e, 'm'); }, { passive: false });
    rz.addEventListener('mousedown', function(e){ down(e, 'r'); }); rz.addEventListener('touchstart', function(e){ down(e, 'r'); }, { passive: false });
    window.addEventListener('mousemove', mv); window.addEventListener('touchmove', mv, { passive: false });
    window.addEventListener('mouseup', up); window.addEventListener('touchend', up);
    el.querySelector('[data-m]').onclick = function(e){ e.stopPropagation(); LW.menu(Object.assign(e.currentTarget, { title: 'Chart' }), [
      { icon: 'pen', label: 'Edit chart', run: function(){ chartDialog(id); } },
      { icon: 'download', label: 'Save as a picture', run: async function(){ var spec = chm(cur).get(id); var png = await LW.svgToPng(LW.chartSVG(Object.assign(chartData(spec), { title: spec.title }), 800, 480, false), 800, 480); if (png) { var b = await (await fetch(png)).blob(); LW.download(b, LW.safeName(spec.title || 'Chart', 'png')); } } },
      { icon: 'trash', label: 'Delete chart', danger: true, run: function(){ tx(function(){ chm(cur).delete(id); }); LW.logChange('chart:' + id, 'deleted a chart', null, 1); } }
    ]); };
  }

  /* ---------- analysis ---------- */
  function numCols(g){ var out = []; for (var c = g.c1; c <= g.c2; c++) { var vals = []; for (var r = g.r1; r <= g.r2; r++) { var v = value(r, c); if (typeof v === 'number') vals.push(v); } out.push(vals); } return out; }
  function writeSheet(name, rows, after){
    addSheet(name, function(id){
      rows.forEach(function(row, r){ (row || []).forEach(function(v, c){ if (v == null || v === '') return; var o = typeof v === 'object' && v !== null && !Array.isArray(v) ? v : { v: v }; var x = { v: typeof o.v === 'number' ? String(+o.v.toPrecision(12)) : String(o.v) }; if (o.s) x.s = o.s; else if (typeof o.v === 'number' && !Number.isInteger(o.v)) x.s = { dp: 4 }; cm(id).set(key(r, c), x); }); });
      var cw = {}; for (var c = 0; c < 8; c++) cw[c] = c === 0 ? 170 : 115; sm(id).set('colW', cw);
      if (after) after(id);
    });
  }
  async function regressionDialog(){
    var g = region(), header = hasHeader(g);
    var yDef = SX.rangeA1({ r1: g.r1, c1: g.c1 + (g.c2 > g.c1 ? 1 : 0), r2: g.r2, c2: g.c1 + (g.c2 > g.c1 ? 1 : 0) }), xDef = SX.rangeA1({ r1: g.r1, c1: Math.min(g.c2, g.c1 + 2), r2: g.r2, c2: g.c2 });
    var v = await LW.form('Regression', [
      { type: 'note', html: 'Works like Excel\'s Data Analysis regression. Put the dependent variable (Y) in one column and the X variables side by side.' },
      { name: 'y', label: 'Y range (dependent variable)', value: yDef },
      { name: 'x', label: 'X range (one or more columns)', value: xDef },
      { name: 'h', label: 'First row', type: 'select', value: 'auto', options: [['auto', 'Work it out'], ['y', 'Has the variable names'], ['n', 'Is data']] },
      { name: 'res', label: 'Also list fitted values and residuals', type: 'select', value: 'n', options: [['n', 'No'], ['y', 'Yes']] }
    ], 'Run');
    if (!v) return;
    var gy = SX.parseRange(v.y), gx = SX.parseRange(v.x);
    if (!gy || !gx || gy.c1 !== gy.c2) { LW.toast('Y must be a single column, like B1:B12'); return; }
    if ((gy.r2 - gy.r1) !== (gx.r2 - gx.r1) || gy.r1 !== gx.r1) { LW.toast('Y and X need the same rows'); return; }
    var hd = v.h === 'y' || (v.h === 'auto' && typeof value(gy.r1, gy.c1) === 'string' && value(gy.r1, gy.c1) !== ''), r0 = gy.r1 + (hd ? 1 : 0), ys = [], X = [], names = [];
    for (var c = gx.c1; c <= gx.c2; c++) names.push(hd ? String(value(gy.r1, c) || SX.colName(c)) : 'X' + (c - gx.c1 + 1));
    for (var r = r0; r <= gy.r2; r++) { var yv = value(r, gy.c1); var row = []; var ok = typeof yv === 'number'; for (var c2 = gx.c1; c2 <= gx.c2; c2++) { var xv = value(r, c2); if (typeof xv !== 'number') ok = false; row.push(xv); } if (ok) { ys.push(yv); X.push(row); } }
    var o; try { o = SX.ols(ys, X, names); } catch (e) { LW.toast(e.message || "The regression couldn't be worked out"); return; }
    var yName = hd ? String(value(gy.r1, gy.c1) || 'Y') : 'Y';
    var B = { b: 1 }, H = { b: 1, bg: '#eef6ff' };
    var rows = [[{ v: 'Regression of ' + yName, s: { b: 1, fs: 15 } }], [], [{ v: 'Regression statistics', s: H }, { v: '', s: H }], ['Multiple R', o.r], ['R square', o.r2], ['Adjusted R square', o.adj], ['Standard error', o.se], ['Observations', o.n], [],
      [{ v: 'ANOVA', s: H }, { v: 'df', s: H }, { v: 'SS', s: H }, { v: 'MS', s: H }, { v: 'F', s: H }, { v: 'Significance F', s: H }],
      ['Regression', o.dfr, o.ssr, o.msr, o.F, o.pF], ['Residual', o.dfe, o.sse, o.mse], ['Total', o.dfr + o.dfe, o.sst], [],
      [{ v: '', s: H }, { v: 'Coefficients', s: H }, { v: 'Standard error', s: H }, { v: 't Stat', s: H }, { v: 'P-value', s: H }, { v: 'Lower 95%', s: H }, { v: 'Upper 95%', s: H }]];
    o.coef.forEach(function(k){ rows.push([{ v: k.name, s: B }, k.b, k.se, k.t, k.p, k.lo, k.hi]); });
    rows.push([], [{ v: 'Reading it: a variable with a P-value under 0.05 has a significant effect on ' + yName + ' at the 5% level. R square shows the share of the change in ' + yName + ' the model explains.', s: { i: 1, col: '#6b7280' } }]);
    if (v.res === 'y') { rows.push([], [{ v: 'Observation', s: H }, { v: 'Predicted ' + yName, s: H }, { v: 'Residual', s: H }]); o.fitted.forEach(function(f, i){ rows.push([i + 1, f, o.resid[i]]); }); }
    var from = SX.rangeA1({ r1: gy.r1, c1: gy.c1, r2: gy.r2, c2: gy.c1 }) + ' on ' + X.length;
    writeSheet('Regression', rows, function(id){
      if (names.length === 1) { var srcName = sheetName(cur); var nr = rows.length + 1; var xs = X.map(function(x){ return x[0]; }); xs.forEach(function(x, i){ cm(id).set(key(nr + 1 + i, 9), { v: String(x) }); cm(id).set(key(nr + 1 + i, 10), { v: String(ys[i]) }); }); cm(id).set(key(nr, 9), { v: names[0], s: { b: 1 } }); cm(id).set(key(nr, 10), { v: yName, s: { b: 1 } }); chm(id).set('c' + LW.uid8(), { type: 'scatter', range: SX.rangeA1({ r1: nr, c1: 9, r2: nr + xs.length, c2: 10 }), title: yName + ' against ' + names[0], trend: true, x: 820, y: 40, w: 420, h: 280 }); }
    });
    LW.logChange('reg', 'ran a regression of ' + yName, names.join(', ') + ', R square ' + o.r2.toFixed(3), 6);
    LW.toast('Results are on the new Regression sheet');
  }
  async function statsDialog(){
    var g = region(), header = hasHeader(g);
    var v = await LW.form('Descriptive statistics', [{ name: 'r', label: 'Columns', value: SX.rangeA1(g) }, { name: 'h', label: 'First row', type: 'select', value: 'auto', options: [['auto', 'Work it out'], ['y', 'Has the variable names'], ['n', 'Is data']] }], 'Run');
    if (!v) return; var gg = SX.parseRange(v.r); if (!gg) return;
    var hd = v.h === 'y' || (v.h === 'auto' && typeof value(gg.r1, gg.c1) === 'string'), cols = [], names = [];
    for (var c = gg.c1; c <= gg.c2; c++) { names.push(hd ? String(value(gg.r1, c) || SX.colName(c)) : 'Column ' + SX.colName(c)); var vals = []; for (var r = gg.r1 + (hd ? 1 : 0); r <= gg.r2; r++) { var x = value(r, c); if (typeof x === 'number') vals.push(x); } cols.push(SX.describe(vals)); }
    var H = { b: 1, bg: '#eef6ff' };
    var rows = [[{ v: 'Descriptive statistics', s: { b: 1, fs: 15 } }], [], [{ v: '', s: H }].concat(names.map(function(n){ return { v: n, s: H }; }))];
    var labels = (cols.find(Boolean) || []).map(function(x){ return x[0]; });
    labels.forEach(function(l, i){ rows.push([{ v: l, s: { b: 1 } }].concat(cols.map(function(cc){ return cc ? (cc[i][1] == null ? '' : cc[i][1]) : ''; }))); });
    writeSheet('Statistics', rows);
    LW.logChange('stats', 'worked out descriptive statistics', names.join(', '), 4);
  }
  async function correlDialog(){
    var g = region(), header = hasHeader(g);
    var v = await LW.form('Correlation table', [{ name: 'r', label: 'Columns', value: SX.rangeA1(g) }, { name: 'h', label: 'First row', type: 'select', value: 'auto', options: [['auto', 'Work it out'], ['y', 'Has the variable names'], ['n', 'Is data']] }], 'Run');
    if (!v) return; var gg = SX.parseRange(v.r); if (!gg) return;
    var hd = v.h === 'y' || (v.h === 'auto' && typeof value(gg.r1, gg.c1) === 'string'), names = [], srcName = sheetName(cur), q = function(s){ return /^[A-Za-z0-9_]+$/.test(s) ? s : "'" + s.replace(/'/g, "''") + "'"; };
    for (var c = gg.c1; c <= gg.c2; c++) names.push(hd ? String(value(gg.r1, c) || SX.colName(c)) : SX.colName(c));
    var r0 = gg.r1 + (hd ? 1 : 0), H = { b: 1, bg: '#eef6ff' };
    var rows = [[{ v: 'Correlation table', s: { b: 1, fs: 15 } }], [], [{ v: '', s: H }].concat(names.map(function(n){ return { v: n, s: H }; }))];
    names.forEach(function(n, i){ var row = [{ v: n, s: { b: 1 } }]; names.forEach(function(m, j){ row.push(j > i ? '' : { v: '=CORREL(' + q(srcName) + '!' + SX.rangeA1({ r1: r0, c1: gg.c1 + i, r2: gg.r2, c2: gg.c1 + i }) + ',' + q(srcName) + '!' + SX.rangeA1({ r1: r0, c1: gg.c1 + j, r2: gg.r2, c2: gg.c1 + j }) + ')', s: { nf: 'number', dp: 3 } }); }); rows.push(row); });
    writeSheet('Correlation', rows);
    LW.logChange('corr', 'made a correlation table', names.join(', '), 4);
  }
  async function pivotDialog(){
    var g = region();
    if (!hasHeader(g)) { LW.toast('Select a table with names in the first row'); return; }
    var opts = []; for (var c = g.c1; c <= g.c2; c++) opts.push([String(c), String(value(g.r1, c))]);
    var v = await LW.form('Pivot table', [
      { type: 'note', html: 'Groups your table by one column and totals another. It stays live: change the data and the pivot changes.' },
      { name: 'rows', label: 'Group by', type: 'select', value: String(g.c1), options: opts },
      { name: 'val', label: 'Values from', type: 'select', value: String(g.c2), options: opts },
      { name: 'agg', label: 'Show', type: 'select', value: 'SUM', options: [['SUM', 'Sum'], ['AVERAGE', 'Average'], ['COUNT', 'Count'], ['MAX', 'Largest'], ['MIN', 'Smallest']] }
    ], 'Make pivot table');
    if (!v) return;
    var rc = +v.rows, vc = +v.val, keys = [], srcName = sheetName(cur), q = /^[A-Za-z0-9_]+$/.test(srcName) ? srcName : "'" + srcName.replace(/'/g, "''") + "'";
    for (var r = g.r1 + 1; r <= g.r2; r++) { var k = value(r, rc); if (k == null || k === '') continue; if (keys.indexOf(k) < 0) keys.push(k); }
    keys.sort(function(a, b){ return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)); });
    var R = q + '!$' + SX.colName(rc) + '$' + (g.r1 + 2) + ':$' + SX.colName(rc) + '$' + (g.r2 + 1), V = q + '!$' + SX.colName(vc) + '$' + (g.r1 + 2) + ':$' + SX.colName(vc) + '$' + (g.r2 + 1);
    var fn = { SUM: 'SUMIF(' + R + ',A{r},' + V + ')', AVERAGE: 'AVERAGEIF(' + R + ',A{r},' + V + ')', COUNT: 'COUNTIF(' + R + ',A{r})', MAX: 'MAXIFS(' + V + ',' + R + ',A{r})', MIN: 'MINIFS(' + V + ',' + R + ',A{r})' }[v.agg];
    var H = { b: 1, bg: '#eef6ff' }, label = { SUM: 'Sum of ', AVERAGE: 'Average of ', COUNT: 'Count of ', MAX: 'Largest ', MIN: 'Smallest ' }[v.agg] + value(g.r1, vc);
    var rows = [[{ v: String(value(g.r1, rc)), s: H }, { v: label, s: H }]];
    keys.forEach(function(k, i){ rows.push([k, '=' + fn.replace('{r}', i + 2).replace('{r}', i + 2)]); });
    rows.push([{ v: 'Total', s: { b: 1 } }, { v: '=' + (v.agg === 'COUNT' ? 'SUM' : v.agg === 'AVERAGE' ? 'AVERAGE' : v.agg) + '(B2:B' + (keys.length + 1) + ')', s: { b: 1 } }]);
    writeSheet('Pivot', rows);
    LW.logChange('pivot', 'made a pivot table', label + ' by ' + value(g.r1, rc), 4);
  }

  /* ---------- import ---------- */
  async function importFile(){
    var f = await LW.pickFile('.xlsx,.xls,.csv,.ods'); if (!f) return;
    LW.toast('Reading ' + f.name);
    try {
      await LW.exportLib('xlsx'); var X = window.LWX.XLSX;
      var wb = X.read(await f.arrayBuffer(), { type: 'array', cellFormula: true, cellDates: false, sheetStubs: true });
      wb.SheetNames.slice(0, 12).forEach(function(nm){
        var ws = wb.Sheets[nm]; if (!ws['!ref']) return;
        var rg = X.utils.decode_range(ws['!ref']); var n = 0;
        addSheet(nm.slice(0, 40), function(id){
          for (var r = rg.s.r; r <= Math.min(rg.e.r, 4999); r++) for (var c = rg.s.c; c <= Math.min(rg.e.c, 199); c++) { var x = ws[X.utils.encode_cell({ r: r, c: c })]; if (!x) continue; var v = x.f ? '=' + x.f : (x.v == null ? '' : String(x.v)); if (v === '') continue; var o = { v: v }; if (x.z && /%/.test(x.z)) o.s = { nf: 'percent' }; cm(id).set(key(r, c), o); if (++n > 60000) return; }
          if (ws['!merges']) sm(id).set('merges', ws['!merges'].slice(0, 200).map(function(m){ return { r1: m.s.r, c1: m.s.c, r2: m.e.r, c2: m.e.c }; }));
          if (ws['!cols']) { var cw = {}; ws['!cols'].forEach(function(cc, i){ if (cc && (cc.wpx || cc.wch)) cw[i] = Math.round(cc.wpx || cc.wch * 7.5); }); sm(id).set('colW', cw); }
        });
      });
      LW.logChange('import', 'brought in ' + f.name, wb.SheetNames.join(', '), 10);
    } catch (e) { console.warn(e); LW.toast("That file couldn't be read"); }
  }

  /* ---------- comments on cells ---------- */
  async function cellComment(){
    if (!LW.can('comment')) { LW.noEdit(); return; }
    var x = cell(sel.r, sel.c) || {};
    var v = await LW.form('Comment on ' + SX.a1(sel.r, sel.c), [{ name: 't', label: x.cm ? x.cm.name + ' wrote' : 'Your comment', type: 'textarea', value: x.cm ? x.cm.text : '' }], x.cm ? 'Save' : 'Comment');
    if (!v) return;
    var k = key(sel.r, sel.c), cmv = v.t.trim() ? { name: ctx.me.name, uid: ctx.me.uid, text: v.t.trim().slice(0, 1000), at: Date.now() } : null;
    tx(function(){ var cur2 = cm(cur).get(k) || {}; var y = Object.assign({}, cur2); if (cmv) y.cm = cmv; else delete y.cm; if (y.v == null && !y.s && !y.cm) cm(cur).delete(k); else cm(cur).set(k, y); }, 'comment');
    LW.logChange('cm:' + k, cmv ? 'commented on ' + SX.a1(sel.r, sel.c) : 'removed a comment', cmv ? cmv.text : null, 1);
  }
  function allComments(){ var out = []; sheetIds().forEach(function(sid){ cm(sid).forEach(function(v, k){ if (v && v.cm) { var p = k.split(':'); out.push({ sid: sid, r: +p[0], c: +p[1], cm: v.cm }); } }); }); return out; }
  function commentsSheet(){
    var l = allComments();
    var s = LW.sheet({ title: 'Comments', html: l.length ? '<div class="lw-list">' + l.map(function(x, i){ return '<button class="lw-li" data-i="' + i + '"><span class="lw-li-ic">' + I('cmt', 20) + '</span><span style="flex:1"><b style="font-weight:600">' + esc(x.cm.name) + '</b> on ' + SX.a1(x.r, x.c) + (sheetIds().length > 1 ? ', ' + esc(sheetName(x.sid)) : '') + '<small>' + esc(x.cm.text) + '</small></span></button>'; }).join('') + '</div>' : '<div class="lw-empty">No comments yet</div>' });
    s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ var x = l[+b.dataset.i]; s.close(); if (x.sid !== cur) switchSheet(x.sid); setSel(x.r, x.c); }; });
  }

  /* ---------- right panel ---------- */
  function selStats(){
    var g = rect(), nums = [], cnt = 0;
    if ((g.r2 - g.r1 + 1) * (g.c2 - g.c1 + 1) > 50000) return null;
    for (var r = g.r1; r <= g.r2; r++) for (var c = g.c1; c <= g.c2; c++) { var v = value(r, c); if (v != null && v !== '') cnt++; if (typeof v === 'number') nums.push(v); }
    return { n: nums.length, cnt: cnt, sum: nums.reduce(function(a, b){ return a + b; }, 0), avg: nums.length ? SX.mean(nums) : null, min: nums.length ? Math.min.apply(null, nums) : null, max: nums.length ? Math.max.apply(null, nums) : null };
  }
  var f2 = function(v){ return v == null ? '' : SX.formatValue(+v.toPrecision(10)); };
  function renderRight(){
    if (!ctx.rp) return;
    var st = selStats(), x = cell(sel.r, sel.c), g = rect();
    ctx.rp.innerHTML = '<h5>Selection</h5><div style="font-size:12.5px;color:var(--lw-txt);line-height:1.9">' + (st && st.n ? 'Average ' + f2(st.avg) + '<br>Sum ' + f2(st.sum) + '<br>Count ' + st.n + '<br>Smallest ' + f2(st.min) + ', largest ' + f2(st.max) : (st ? st.cnt + (st.cnt === 1 ? ' cell' : ' cells') + ' with something in' : '')) + '</div>' +
      (x && x.cm ? '<h5 style="margin-top:18px">Comment on ' + SX.a1(sel.r, sel.c) + '</h5><div class="lw-card"><b style="font-size:12.5px">' + esc(x.cm.uid === ctx.me.uid ? 'You' : x.cm.name) + '</b><div style="font-size:13px;margin-top:4px">' + esc(x.cm.text) + '</div></div>' : '') +
      '<h5 style="margin-top:18px">Analyse ' + esc(SX.rangeA1(g.r1 === g.r2 && g.c1 === g.c2 ? region() : g)) + '</h5><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
      [['chart', 'Chart', 'chart'], ['regress', 'Regression', 'reg'], ['stats', 'Statistics', 'stat'], ['pivot', 'Pivot table', 'piv'], ['table', 'Correlation', 'cor'], ['sort', 'Sort', 'sort']].map(function(b){ return '<button class="lw-t" data-a="' + b[2] + '" style="min-height:62px">' + I(b[0], 20) + '<span>' + b[1] + '</span></button>'; }).join('') + '</div>';
    ctx.rp.querySelectorAll('[data-a]').forEach(function(b){ b.onclick = function(){ ({ chart: function(){ chartDialog(); }, reg: regressionDialog, stat: statsDialog, piv: pivotDialog, cor: correlDialog, sort: sortDialog })[b.dataset.a](); }; });
  }

  /* ---------- exports ---------- */
  async function toXlsx(){
    await LW.exportLib('xlsx'); var X = window.LWX.XLSX, wb = X.utils.book_new();
    sheetIds().forEach(function(sid){
      var ws = {}, u = used(sid), m = cm(sid);
      m.forEach(function(x, k){
        var p = k.split(':'), r = +p[0], c = +p[1], ref = X.utils.encode_cell({ r: r, c: c }), v = eng.cell(sid, r, c), o = {};
        if (x.v != null && typeof x.v === 'string' && x.v[0] === '=') o.f = x.v.slice(1);
        if (typeof v === 'number') { o.t = 'n'; o.v = v; } else if (typeof v === 'boolean') { o.t = 'b'; o.v = v; } else if (SX.isE(v)) { o.t = 'e'; o.v = 0; o.w = v.e; } else if (v == null || v === '') { if (!o.f) return; o.t = 's'; o.v = ''; } else { o.t = 's'; o.v = String(v); }
        var z = SX.xlsCode(x.s); if (z) o.z = z;
        if (x.cm) o.c = [{ a: x.cm.name, t: x.cm.text }];
        ws[ref] = o;
      });
      ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, u.r), c: Math.max(0, u.c) } });
      var cw = sm(sid).get('colW') || {}, cols = []; for (var c = 0; c <= Math.max(0, u.c); c++) cols.push({ wpx: cw[c] || DEF_W }); ws['!cols'] = cols;
      var ms = sm(sid).get('merges') || []; if (ms.length) ws['!merges'] = ms.map(function(g){ return { s: { r: g.r1, c: g.c1 }, e: { r: g.r2, c: g.c2 } }; });
      X.utils.book_append_sheet(wb, ws, sheetName(sid).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet');
    });
    var out = X.write(wb, { bookType: 'xlsx', type: 'array' });
    return { blob: new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name: LW.safeName(ctx.file.title, 'xlsx') };
  }
  function toCsv(){
    var u = used(), lines = [];
    for (var r = 0; r <= u.r; r++) { var row = []; for (var c = 0; c <= u.c; c++) { var t = shown(r, c); row.push(/[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t); } lines.push(row.join(',')); }
    return { blob: new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }), name: LW.safeName(ctx.file.title + (sheetIds().length > 1 ? ' ' + sheetName(cur) : ''), 'csv') };
  }
  async function printSheet(){
    var u = used(); if (u.r < 0) { LW.toast('This sheet is empty'); return; }
    var h = '<h2 style="font-family:Arial;font-weight:400;font-size:15pt;margin:0 0 8px">' + esc(ctx.file.title) + (sheetIds().length > 1 ? ' — ' + esc(sheetName(cur)) : '') + '</h2><table>';
    for (var r = 0; r <= u.r; r++) { h += '<tr>'; for (var c = 0; c <= u.c; c++) { var x = cell(r, c), s = (x && x.s) || {}, v = value(r, c); var st = (s.ff ? 'font-family:' + s.ff + ';' : '') + (s.b ? 'font-weight:bold;' : '') + (s.i ? 'font-style:italic;' : '') + (s.bg ? 'background:' + s.bg + ';' : '') + (s.col ? 'color:' + s.col + ';' : '') + (s.al ? 'text-align:' + s.al + ';' : typeof v === 'number' ? 'text-align:right;' : ''); h += '<td style="' + st + '">' + esc(SX.formatValue(v, s)) + '</td>'; } h += '</tr>'; }
    h += '</table>';
    var charts = []; chm(cur).forEach(function(spec){ charts.push('<div style="width:520px;height:300px;margin:14px 0;page-break-inside:avoid">' + LW.chartSVG(Object.assign(chartData(spec), { title: spec.title }), 520, 300, false) + '</div>'); });
    LW.printHTML(h + charts.join(''), { title: ctx.file.title, landscape: u.c > 6, margin: '12mm', css: 'table{border-collapse:collapse;font-family:Arial,sans-serif;font-size:9.5pt}td{border:1px solid #bbb;padding:3px 6px;white-space:nowrap}' });
  }

  /* ---------- tools ---------- */
  function T(id, icon, label, run, on, extra){ return Object.assign({ id: id, icon: icon, label: label, run: run, on: on }, extra || {}); }
  var nfSel = { id: 's-nf', kind: 'select', icon: 'num', label: 'Number format', w: 130, options: [['', 'General'], ['number', 'Number'], ['currency', 'Cedis ₵'], ['percent', 'Percent'], ['date', 'Date'], ['sci', 'Scientific']], value: function(){ return curStyle().nf || ''; }, set: function(v){ setStyle('nf', v); } };
  var fontSel = { id: 's-font', kind: 'select', font: true, label: 'Font', w: 132, options: [], value: function(){ return curStyle().ff || ''; }, set: function(v){ setStyle('ff', v || null); } };
  var fsSel = { id: 's-fs', kind: 'select', label: 'Size', w: 74, options: [['', '12'], ['8', '8'], ['9', '9'], ['10', '10'], ['11', '11'], ['13', '13'], ['14', '14'], ['16', '16'], ['18', '18'], ['20', '20'], ['22', '22'], ['26', '26'], ['28', '28'], ['36', '36']], value: function(){ return String(curStyle().fs || ''); }, set: function(v){ setStyle('fs', v ? +v : null); } };
  var items = {
    undo: T('s-undo', 'undo', 'Undo', function(){ um.undo(); }), redo: T('s-redo', 'redo', 'Redo', function(){ um.redo(); }),
    copy: T('s-copy', 'copy', 'Copy', function(){ copyRange(null, false); }), cut: T('s-cut', 'cut', 'Cut', function(){ copyRange(null, true); }), paste: T('s-paste', 'paste', 'Paste', pasteFromClipboard),
    b: T('s-b', 'bold', 'Bold', function(){ toggleStyle('b'); }, function(){ return !!curStyle().b; }), i: T('s-i', 'ital', 'Italic', function(){ toggleStyle('i'); }, function(){ return !!curStyle().i; }), u: T('s-u', 'under', 'Underline', function(){ toggleStyle('u'); }, function(){ return !!curStyle().u; }),
    col: T('s-col', 'color', 'Text colour', function(b){ swatches(b, COLORS, function(c){ setStyle('col', c); }); }, null, { tint: function(){ return curStyle().col; } }), fill: T('s-fill', 'fill', 'Fill colour', function(b){ swatches(b, FILLS, function(c){ setStyle('bg', c); }); }, null, { tint: function(){ return curStyle().bg; } }),
    bd: T('s-bd', 'border', 'Borders', function(){ toggleStyle('bd'); }, function(){ return !!curStyle().bd; }),
    al: T('s-al', 'al', 'Align left', function(){ setStyle('al', curStyle().al === 'left' ? null : 'left'); }, function(){ return curStyle().al === 'left'; }), ac: T('s-ac', 'ac', 'Centre', function(){ setStyle('al', curStyle().al === 'center' ? null : 'center'); }, function(){ return curStyle().al === 'center'; }), ar: T('s-ar', 'ar', 'Align right', function(){ setStyle('al', curStyle().al === 'right' ? null : 'right'); }, function(){ return curStyle().al === 'right'; }),
    wrap: T('s-wrap', 'wrap', 'Wrap text', function(){ toggleStyle('wrap'); }, function(){ return !!curStyle().wrap; }), merge: T('s-merge', 'merge', 'Merge cells', toggleMerge, function(){ return !!mergeAt(sel.r, sel.c); }),
    cur: T('s-cur', 'cur', 'Cedis', function(){ setStyle('nf', curStyle().nf === 'currency' ? null : 'currency'); }, function(){ return curStyle().nf === 'currency'; }), pct: T('s-pct', 'pct', 'Percent', function(){ setStyle('nf', curStyle().nf === 'percent' ? null : 'percent'); }, function(){ return curStyle().nf === 'percent'; }),
    comma: T('s-comma', 'comma', 'Comma style', function(){ setStyle('nf', curStyle().nf === 'number' ? null : 'number'); }, function(){ return curStyle().nf === 'number'; }),
    decp: T('s-decp', 'decp', 'Increase decimal', function(){ bumpDp(1); }), decm: T('s-decm', 'decm', 'Decrease decimal', function(){ bumpDp(-1); }),
    insR: T('s-insr', 'insrow', 'Insert', function(b){ LW.menu(Object.assign(b, { title: 'Insert', alignLeft: true }), [{ icon: 'rowabove', label: 'Row above', run: function(){ insRows(false); } }, { icon: 'rowbelow', label: 'Row below', run: function(){ insRows(true); } }, { icon: 'colleft', label: 'Column left', run: function(){ insCols(false); } }, { icon: 'colright', label: 'Column right', run: function(){ insCols(true); } }]); }),
    insC: T('s-insc', 'inscol', 'Insert column', function(){ insCols(false); }),
    del: T('s-del', 'delrow', 'Delete', function(b){ LW.menu(Object.assign(b, { title: 'Delete', alignLeft: true }), [{ icon: 'delrow', label: 'Delete rows', run: delRows }, { icon: 'delcol', label: 'Delete columns', run: delCols }, { icon: 'erase', label: 'Clear contents', run: function(){ clearRange(false); } }, { icon: 'trash', label: 'Clear everything', run: function(){ clearRange(true); } }]); }),
    freeze: T('s-freeze', 'freeze', 'Freeze panes', function(b){ freezeMenu(b); }, function(){ return !!(sm(cur).get('frozenR') || sm(cur).get('frozenC')); }),
    sum: T('s-sum', 'sigma', 'AutoSum', function(b){ sumMenu(b); }), filld: T('s-filld', 'filld', 'Fill down', fillDown), clear: T('s-clear', 'erase', 'Clear', function(){ clearRange(false); }),
    find: T('s-find', 'find', 'Find and replace', findDialog),
    fx: T('s-fx', 'fxi', 'Insert function', functionsDialog, null, { glyph: '<i class="lw-fxg">fx</i>', keys: 'functions formula' }),
    chart: T('s-chart', 'chart', 'Chart', function(){ chartDialog(); }), cmt: T('s-cmt', 'cmt', 'New comment', cellComment), cmts: T('s-cmts', 'cmts', 'Show comments', commentsSheet),
    sheet: T('s-sheet', 'sheetadd', 'New sheet', function(){ addSheet(); }),
    sortA: T('s-sorta', 'sortA', 'Sort A to Z', function(){ sortBy(sel.c, true); }), sortZ: T('s-sortz', 'sortZ', 'Sort Z to A', function(){ sortBy(sel.c, false); }), sort: T('s-sort', 'sort', 'Custom sort', sortDialog),
    filter: T('s-filter', 'filter', 'Filter', filterDialog, function(){ return !!filters[cur]; }), unfilter: T('s-unfilter', 'unfilter', 'Clear filters', function(){ filters[cur] = null; paintAll(); }),
    rules: T('s-rules', 'cond', 'Conditional formatting', rulesDialog, null, { keys: 'highlight rules' }), valid: T('s-valid', 'valid', 'Data validation', validDialog, null, { keys: 'allowed values drop-down list' }), imp: T('s-imp', 'import', 'Import a file', importFile),
    pivot: T('s-pivot', 'pivot', 'Pivot table', pivotDialog), reg: T('s-reg', 'regress', 'Regression', regressionDialog), stats: T('s-stats', 'stats', 'Statistics', statsDialog), corr: T('s-corr', 'corr', 'Correlation', correlDialog),
    showf: T('s-showf', 'showf', 'Show formulas', function(){ showF = !showF; paintAll(); }, function(){ return showF; }),
    grid: T('s-grid', 'grid', 'Gridlines', function(){ grid = !grid; var g = ctx.body.querySelector('.ls-grid'); if (g) g.classList.toggle('ls-nogrid', !grid); }, function(){ return grid; }),
    zin: T('s-zin', 'zoom', 'Zoom in', function(){ zoom = Math.min(200, zoom + 10); applyZoom(); }), zout: T('s-zout', 'zoomo', 'Zoom out', function(){ zoom = Math.max(50, zoom - 10); applyZoom(); }),
    hist: T('s-hist', 'hist', 'Version history', function(){ LW.openChanges(); }, null, { keys: 'changes' })
  };
  // these leave the phone's tools panel open, so several can be tapped in a row
  ['b','i','u','bd','al','ac','ar','wrap','merge','cur','pct','comma','decp','decm'].forEach(function(k){ items[k].keepOpen = true; });
  function applyZoom(){ var t = ctx.body.querySelector('.ls-t'); if (t) t.style.zoom = zoom / 100; var o = ctx.body.querySelector('.ls-over'); if (o) o.style.zoom = zoom / 100; LW.setStatus(); }
  function findDialog(){
    var s = LW.sheet({ title: 'Find', html: '<label class="lw-field"><input data-f placeholder="Find in this sheet"></label><label class="lw-field">Replace with<input data-r></label><div style="font-size:12px;color:var(--lw-sub);margin:0 2px 10px" data-n></div><div class="lw-actions"><button class="lw-btn g" data-next>Find next</button><button class="lw-btn p" data-all>Replace all</button></div>' });
    var f = s.body.querySelector('[data-f]'), rp = s.body.querySelector('[data-r]'), n = s.body.querySelector('[data-n]'), at = -1;
    var hits = function(){ var q = f.value.toLowerCase(), out = []; if (!q) return out; cm(cur).forEach(function(x, k){ if (x && x.v != null && (String(x.v).toLowerCase().indexOf(q) >= 0 || String(shown(+k.split(':')[0], +k.split(':')[1])).toLowerCase().indexOf(q) >= 0)) { var p = k.split(':'); out.push([+p[0], +p[1]]); } }); out.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }); return out; };
    f.oninput = function(){ var h = hits(); n.textContent = f.value ? (h.length ? h.length + (h.length === 1 ? ' cell' : ' cells') : 'Nothing found') : ''; at = -1; };
    s.body.querySelector('[data-next]').onclick = function(){ var h = hits(); if (!h.length) return; at = (at + 1) % h.length; setSel(h[at][0], h[at][1]); };
    s.body.querySelector('[data-all]').onclick = function(){ var q = f.value; if (!q) return; var h = hits(), re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); tx(function(){ h.forEach(function(p){ var k = key(p[0], p[1]), x = cm(cur).get(k); cm(cur).set(k, Object.assign({}, x, { v: String(x.v).replace(re, rp.value) })); }); }); LW.toast(h.length + ' replaced'); LW.logChange('replace:' + cur, 'replaced "' + q + '" with "' + rp.value + '"', h.length + ' cells', h.length); };
    setTimeout(function(){ f.focus(); }, 60);
  }

  /* ---------- the module ---------- */
  var obs = [];
  function scheduleDraw(rebuild){ if (rebuild) built && (built.dirty = true); clearTimeout(drawT); drawT = setTimeout(function(){ if (!ctx) return; usedCache = {}; if (!order.toArray().length) return; if (sheetIds().indexOf(cur) < 0) { cur = sheetIds()[0]; built = null; } var d = dims(); if (!built || built.dirty || built.sid !== cur || d.R > built.R || d.C > built.C || (sm(cur).get('frozenR') || 0) !== built.fr || (sm(cur).get('frozenC') || 0) !== built.fc) build(); else { paintAll(); drawSel(); drawCharts(); } drawTabs(); }, 30); }
  var mod = {
    side: false, right: true, defaultTab: 'Home',
    init: function(d){ var o = d.getArray('order'); d.getMap('sm:s1').set('name', 'Sheet1'); o.push(['s1']); },
    mount: function(c){
      ctx = c; ydoc = c.ydoc; Y = c.Y; addCss();
      order = ydoc.getArray('order');
      if (!order.length) ydoc.transact(function(){ ydoc.getMap('sm:s1').set('name', 'Sheet1'); order.push(['s1']); }, LOCAL);
      cur = sheetIds()[0]; sel = { r: 0, c: 0, r2: 0, c2: 0 }; editing = null; filters = {}; showF = false; zoom = 100; grid = true; built = null; usedCache = {};
      makeEngine();
      var scope = [order]; sheetIds().forEach(function(id){ scope.push(cm(id), sm(id), chm(id)); });
      um = new Y.UndoManager(scope, { trackedOrigins: new Set([LOCAL]), captureTimeout: 400 });
      c.body.innerHTML = '<div class="ls-wrap"><div class="ls-fbar"><input class="ls-name" spellcheck="false" aria-label="Cell"><label class="ls-fxw"><i>fx</i><input class="ls-fx" spellcheck="false" autocomplete="off" aria-label="Cell contents" enterkeyhint="done"></label></div><div class="ls-grid" tabindex="0"></div><div class="ls-tabs"></div></div>';
      var nm = c.body.querySelector('.ls-name'), fx = c.body.querySelector('.ls-fx');
      nm.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); var g = SX.parseRange(nm.value); if (g) { setSel(g.r1, g.c1, g.r2, g.c2); focusGrid(); } else LW.toast('Type a cell like B12'); } });
      fx.addEventListener('focus', function(){ if (!editing) { var x = cell(sel.r, sel.c); editing = { r: sel.r, c: sel.c, old: x && x.v != null ? String(x.v) : '', bar: true }; } });
      fx.addEventListener('input', function(){ if (editing && editing.input) { editing.input.value = fx.value; } autoComplete(fx); });
      fx.addEventListener('keydown', function(e){ if (!editing) return; editKeys(e); });
      fx.addEventListener('blur', function(){ setTimeout(function(){ if (editing && editing.bar && !editing.input && document.activeElement !== fx && !editing.picking) commit(); }, 160); });
      wireGrid();
      // anything anyone changes: redraw
      var onDeep = function(evts, t){ var rebuild = false; evts.forEach(function(e){ var n = e.target === order ? 'order' : ''; if (n) rebuild = true; }); if (t.local && t.origin === LOCAL) {} scheduleDraw(rebuild); };
      ydoc.on('afterTransaction', c._at = function(t){
        var touched = false, rebuild = false;
        t.changedParentTypes && t.changed.forEach(function(keys, type){ touched = true; if (type === order) rebuild = true; if (type === sm(cur) && (keys.has('merges') || keys.has('colW') || keys.has('frozenR') || keys.has('frozenC'))) rebuild = true; });
        if (touched) { if (t.origin !== LOCAL) sheetIds().forEach(function(id){ try { um.addToScope([cm(id), sm(id), chm(id)]); } catch (e) {} }); scheduleDraw(rebuild); }
      });
      c.aw.on('change', c._aw = function(){ drawRemote(); });
      build(); drawTabs();
      setSel(0, 0);
      if (LW.isDesk()) focusGrid();
    },
    finish: function(){ commit(); },
    destroy: function(){ try { ctx.ydoc.off('afterTransaction', ctx._at); ctx.aw.off('change', ctx._aw); ctx._unwire && ctx._unwire(); um && um.destroy(); } catch (e) {} ctx = null; },
    tabs: function(){
      return [
        { name: 'Home', groups: [
          { name: 'Undo', desk: true, small: true, items: [items.undo, items.redo] },
          { name: 'Clipboard', desk: true, small: true, big: [items.paste], items: [items.cut, items.copy] },
          { name: 'Font', rows: [[fontSel, fsSel], [items.b, items.i, items.u, items.bd, items.fill, items.col]] },
          { name: 'Alignment', rows: [[items.al, items.ac, items.ar, items.wrap, items.merge]] },
          { name: 'Number', rows: [[nfSel], [items.cur, items.pct, items.comma, items.decp, items.decm]] },
          { name: 'Clipboard', phone: true, items: [items.paste, items.cut, items.copy] },
          { name: 'Cells', items: [items.insR, items.del, items.clear, items.rules] },
          { name: 'Editing', items: [items.sum, items.filld, items.filter, items.find] }
        ] },
        { name: 'Insert', groups: [
          { name: 'Insert', items: [items.chart, items.pivot, items.fx, items.cmt] },
          { name: 'Rows, columns and sheets', items: [items.insR, items.del, items.sheet] }
        ] },
        { name: 'Formulas', groups: [
          { name: 'Function library', items: [items.fx, items.sum] },
          { name: 'Common', small: true, items: ['SUM','AVERAGE','COUNT','IF','VLOOKUP','ROUND','SUMIF','MAX','MIN'].map(quickFn) },
          { name: 'Statistics', small: true, items: ['CORREL','SLOPE','INTERCEPT','RSQ','STDEV','MEDIAN','FORECAST'].map(quickFn) },
          { name: 'Check', items: [items.showf] }
        ] },
        { name: 'Data', groups: [
          { name: 'Sort and filter', items: [items.sortA, items.sortZ, items.sort, items.filter, items.unfilter] },
          { name: 'Data tools', items: [items.valid, items.rules, items.pivot, items.imp] }
        ] },
        { name: 'Analyse', groups: [
          { name: 'Analyse', items: [items.chart, items.pivot, items.reg, items.stats, items.corr] }
        ] },
        { name: 'Review', groups: [
          { name: 'Comments', items: [items.cmt, items.cmts] },
          { name: 'History', items: [items.hist] }
        ] },
        { name: 'View', groups: [
          { name: 'Show', items: [items.freeze, items.grid, items.showf] },
          { name: 'Zoom', items: [items.zout, items.zin] }
        ] }
      ];
    },
    selRect: function(){ var d = ctx && ctx.body.querySelector('.ls-sel,.ls-act,.ls-cur'); if (!d) return null; var b = d.getBoundingClientRect(); return b.height ? { el: d, top: b.top, bottom: b.bottom } : null; },
    quick: function(){ return [items.undo, items.redo, items.sum, items.fx, items.b, items.fill, items.col, items.bd, items.cur, items.pct, items.sortA, items.filter, items.chart, items.cmt]; },
    statusbar: function(){ if (!ctx) return ''; var st = selStats(); return st && st.n > 1 ? '<span>Average ' + f2(st.avg) + '</span><span>Count ' + st.n + '</span><span>Sum ' + f2(st.sum) + '</span>' : '<span>Ready</span>'; },
    statusRight: function(){ return zoom + '%'; },
    exports: function(){ return [
      { id: 'xlsx', icon: 'sheetI', label: 'Excel workbook (.xlsx)', run: toXlsx },
      { id: 'csv', icon: 'file', label: 'CSV of this sheet (.csv)', run: function(){ return toCsv(); } },
      { id: 'pdf', icon: 'pdf', label: 'PDF of this sheet', sub: 'Opens print, then choose Save as PDF', printOnly: true, run: function(){ printSheet(); return null; } }
    ]; },
    addComment: function(){ cellComment(); },
    toJSON: function(){ var out = { order: sheetIds(), sheets: {} }; sheetIds().forEach(function(id){ out.sheets[id] = { meta: sm(id).toJSON(), cells: cm(id).toJSON(), charts: chm(id).toJSON() }; }); return out; },
    fromJSON: function(j){
      tx(function(){
        sheetIds().forEach(function(id){ [cm(id), sm(id), chm(id)].forEach(function(m){ Array.from(m.keys()).forEach(function(k){ m.delete(k); }); }); });
        order.delete(0, order.length);
        (j.order || []).forEach(function(id){ var s = (j.sheets || {})[id] || {}; Object.keys(s.meta || {}).forEach(function(k){ sm(id).set(k, s.meta[k]); }); Object.keys(s.cells || {}).forEach(function(k){ cm(id).set(k, s.cells[k]); }); Object.keys(s.charts || {}).forEach(function(k){ chm(id).set(k, s.charts[k]); }); });
        order.push(j.order || ['s1']);
      });
      cur = sheetIds()[0]; built = null; scheduleDraw(true);
    },
    hasSelection: function(){ var g = rect(); return g.r1 !== g.r2 || g.c1 !== g.c2; },
    aiContext: function(){
      var out = []; sheetIds().slice(0, 4).forEach(function(sid){ var u = used(sid); if (u.r < 0) return; var lines = ['Sheet "' + sheetName(sid) + '":']; for (var r = 0; r <= Math.min(u.r, 150); r++) { var row = []; for (var c = 0; c <= Math.min(u.c, 20); c++) { var x = cm(sid).get(key(r, c)); var v = SX.formatValue(eng.cell(sid, r, c), x && x.s); row.push(x && typeof x.v === 'string' && x.v[0] === '=' ? v + ' [' + x.v + ']' : v); } lines.push(SX.a1(r, 0).replace(/\d+/, '') + (r + 1) + ': ' + row.join(' | ')); } out.push(lines.join('\n')); });
      return out.join('\n\n') + '\n\nSelected: ' + rectA1() + ' on ' + sheetName(cur);
    },
    aiActions: function(){ return [
      { label: 'Explain these numbers', prompt: 'Explain what the data shows in plain words, with the main trends.' },
      { label: 'Interpret my regression', prompt: 'Interpret the regression results on the sheet the way an econometrics lecturer would: coefficients, significance, R square and what it means.' },
      { label: 'Which formula do I need?', prompt: 'Suggest useful Excel formulas for this sheet, with the exact formula to type and the cell to put it in.' },
      { label: 'Check my calculations', prompt: 'Check the formulas and figures for mistakes and say which cells look wrong.' },
      { label: 'Suggest a chart', prompt: 'Which chart would show this data best, and which cells should it use?' }
    ]; },
    refreshExtra: function(){}
  };
  LW.kinds.sheet = mod;
})();
