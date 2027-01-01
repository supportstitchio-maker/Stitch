/* Stittch live slides: a PowerPoint-style editor everyone in a chat edits together.
   Slide order lives in a shared Yjs array; each slide's settings and each box on it live in shared
   maps, so people can work on different slides, or different boxes on one slide, at the same time. */
(function(){
  'use strict';
  var LW = window.LW, I = LW.icon, esc = LW.esc;
  var ctx, ydoc, Y, slides, meta, um, LOCAL = { lw: 'slides' };
  var cur = null, selEl = null, editingEl = null, drawT = null, scale = 1, presenting = null, saveT = null, notesT = null;
  var W = 960, H = 540;
  var THEMES = {
    stittch: { name: 'Stittch', bg: '#ffffff', ink: '#111111', sub: '#4b5563', accent: '#1e90ff', font: 'Inter, Arial, sans-serif', head: 'Gendy, Montserrat, sans-serif' },
    night:   { name: 'Night',   bg: '#111111', ink: '#f2f2f2', sub: '#b5b8be', accent: '#4aa3ff', font: 'Inter, Arial, sans-serif', head: 'Gendy, Montserrat, sans-serif', dark: true },
    paper:   { name: 'Paper',   bg: '#f6f1e8', ink: '#2b2118', sub: '#6b5b4a', accent: '#b45309', font: 'Georgia, serif', head: 'Georgia, serif' },
    campus:  { name: 'Campus',  bg: '#eef6ff', ink: '#0b2545', sub: '#3d5a80', accent: '#0b5cc4', font: 'Inter, Arial, sans-serif', head: 'Gendy, Montserrat, sans-serif' },
    forest:  { name: 'Forest',  bg: '#0f2e25', ink: '#ecfdf5', sub: '#a7f3d0', accent: '#34d399', font: 'Inter, Arial, sans-serif', head: 'Gendy, Montserrat, sans-serif', dark: true },
    kente:   { name: 'Kente',   bg: '#fffaf0', ink: '#1f1300', sub: '#6b4f1d', accent: '#d97706', font: 'Inter, Arial, sans-serif', head: 'Gendy, Montserrat, sans-serif', band: true }
  };
  var LAYOUTS = [['title', 'Title'], ['content', 'Title and content'], ['two', 'Two columns'], ['section', 'Section'], ['picture', 'Picture and caption'], ['chart', 'Chart'], ['blank', 'Blank']];

  function sl(id){ return ydoc.getMap('sl:' + (id || cur)); }
  function em(id){ return ydoc.getMap('el:' + (id || cur)); }
  function ids(){ return slides.toArray(); }
  function tx(fn, lvl){ if (!LW.can(lvl || 'edit')) { LW.noEdit(); return; } ydoc.transact(fn, LOCAL); }
  function theme(){ var t = THEMES[meta.get('theme') || 'stittch'] || THEMES.stittch; return meta.get('face') === 'Inter' && /^Gendy/.test(t.head) ? Object.assign({}, t, { head: t.font }) : t; }
  function nid(){ return LW.uid8() + LW.uid8().slice(0, 4); }
  function idx(id){ return ids().indexOf(id || cur) + 1; }
  function els(id){ var out = []; em(id).forEach(function(v, k){ if (v) out.push(Object.assign({ id: k }, v)); }); out.sort(function(a, b){ return (a.z || 0) - (b.z || 0); }); return out; }
  function getEl(eid){ var v = em().get(eid); return v ? Object.assign({ id: eid }, v) : null; }
  function setEl(eid, patch, sid){ var m = em(sid), v = m.get(eid); if (!v) return; tx(function(){ m.set(eid, Object.assign({}, v, patch)); }); }
  function textOf(html){ var d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }

  /* ---------- styles ---------- */
  var CSS = '#lw-root .sd-main{flex:1;display:flex;flex-direction:column;min-height:0}' +
    '#lw-root .sd-stagewrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:20px;overflow:hidden;position:relative}' +
    '#lw-root .sd-stage{width:' + W + 'px;height:' + H + 'px;position:relative;transform-origin:0 0;box-shadow:0 4px 18px rgba(15,35,80,.12);border-radius:6px;overflow:hidden;flex-shrink:0}' +
    '#lw-root .sd-host{position:relative;flex-shrink:0}' +
    '.sd-el{position:absolute;box-sizing:border-box}.sd-el .sd-tx{width:100%;height:100%;overflow:hidden;outline:none;word-wrap:break-word;line-height:1.25}.sd-el .sd-tx ul,.sd-el .sd-tx ol{margin:0;padding-left:1.2em}.sd-el .sd-tx li{margin:.15em 0}.sd-el .sd-tx p,.sd-el .sd-tx div{margin:0}' +
    '.sd-el img{width:100%;height:100%;display:block;pointer-events:none}.sd-el table{width:100%;height:100%;border-collapse:collapse;table-layout:fixed}.sd-el td{border:1px solid currentColor;padding:4px 8px;vertical-align:middle;overflow:hidden;opacity:.95}' +
    '.sd-el.sd-ph .sd-tx:empty::before{content:attr(data-ph);opacity:.45}.sd-pres .sd-ph .sd-tx:empty::before,.pg .sd-ph .sd-tx:empty::before{content:none}' +
    '#lw-root .sd-el.sd-on{outline:2px solid #1e90ff;outline-offset:2px;cursor:move}#lw-root .sd-el.sd-edit{cursor:text;outline:2px dashed #1e90ff}' +
    '#lw-root .sd-el .sd-h{position:absolute;width:12px;height:12px;background:#fff;border:2px solid #1e90ff;border-radius:3px;z-index:5;touch-action:none}' +
    '#lw-root .sd-el .sd-h[data-h=nw]{left:-8px;top:-8px;cursor:nwse-resize}#lw-root .sd-el .sd-h[data-h=ne]{right:-8px;top:-8px;cursor:nesw-resize}#lw-root .sd-el .sd-h[data-h=sw]{left:-8px;bottom:-8px;cursor:nesw-resize}#lw-root .sd-el .sd-h[data-h=se]{right:-8px;bottom:-8px;cursor:nwse-resize}' +
    '#lw-root .sd-el .sd-who{position:absolute;right:-2px;top:-17px;font:700 10px Inter,sans-serif;color:#fff;padding:1px 6px;border-radius:5px;white-space:nowrap;z-index:6}' +
    '#lw-root .sd-guide{position:absolute;background:#ec4899;z-index:4;pointer-events:none}' +
    '#lw-root .sd-thumbs{padding:12px;overflow-y:auto}#lw-root .sd-th{display:flex;gap:8px;margin-bottom:12px;cursor:pointer;position:relative}#lw-root .sd-th>span{font-size:11px;color:var(--lw-mute);width:14px;padding-top:2px}' +
    '#lw-root .sd-tbox{flex:1;aspect-ratio:16/9;border-radius:10px;corner-shape:squircle;overflow:hidden;border:1px solid var(--lw-line2);position:relative;background:#fff}#lw-root .sd-th.on .sd-tbox{border:2px solid #1e90ff}' +
    '#lw-root .sd-tbox .sd-mini{position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;pointer-events:none}' +
    '#lw-root .sd-tbox .lw-av{position:absolute;right:5px;bottom:5px;width:18px;height:18px;font-size:8px;margin:0;border-width:1.5px}' +
    '#lw-root .sd-add{width:100%;padding:10px;border-radius:14px;corner-shape:squircle;background:var(--lw-surf);color:var(--lw-onink);font-weight:600;font-size:12.5px;display:flex;align-items:center;justify-content:center;gap:6px}' +
    '#lw-root .sd-notes{margin:0 20px 14px;border:1px solid var(--lw-line);border-radius:16px;corner-shape:squircle;background:var(--lw-bg);padding:10px 14px;flex-shrink:0}' +
    '#lw-root .sd-notes b{font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:14px;color:var(--lw-ink)}#lw-root .sd-notes textarea{width:100%;border:0;outline:none;resize:none;height:54px;font-size:13px;background:transparent;margin-top:4px;line-height:1.45}' +
    '#lw-root .sd-strip{display:flex;gap:8px;padding:8px 12px calc(env(safe-area-inset-bottom,0px) + 8px);overflow-x:auto;border-top:1px solid var(--lw-line);background:var(--lw-bg);flex-shrink:0;scrollbar-width:none}#lw-root .sd-strip .sd-th{flex-direction:column;gap:3px;margin:0;width:96px;flex-shrink:0}#lw-root .sd-strip .sd-th>span{width:auto;text-align:center}' +
    '#lw-root .sd-strip .sd-plus{width:64px;flex-shrink:0;border-radius:10px;background:var(--lw-surf);color:var(--lw-onink);display:flex;align-items:center;justify-content:center;aspect-ratio:auto}' +
    '#lw-root .sd-sw{display:grid;grid-template-columns:1fr 1fr;gap:8px}#lw-root .sd-sw button{height:58px;border-radius:12px;corner-shape:squircle;padding:8px;text-align:left;font-size:12px;border:1px solid var(--lw-line2);position:relative}#lw-root .sd-sw button.on{border:2px solid #1e90ff}#lw-root .sd-sw i{display:block;height:4px;width:60%;border-radius:2px;margin-top:9px}' +
    '.sd-pres{position:fixed;inset:0;z-index:9500;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none}' +
    '.sd-pres .sd-pstage{position:relative;overflow:hidden}.sd-pres .sd-pin{position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0}' +
    '.sd-pres .sd-pbar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px);color:#ddd;font:13px Inter,sans-serif;background:linear-gradient(transparent,rgba(0,0,0,.7));opacity:0;transition:opacity .25s}.sd-pres:hover .sd-pbar,.sd-pres.sd-tap .sd-pbar{opacity:1}' +
    '.sd-pres .sd-pbar button{color:#fff;background:rgba(255,255,255,.12);border:0;border-radius:12px;padding:8px 12px;font:600 12.5px Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px}' +
    '.sd-pres .sd-pnotes{position:absolute;left:0;right:0;bottom:0;max-height:32vh;overflow:auto;background:#1e1e1e;color:#eee;padding:14px 18px 64px;font:15px/1.5 Inter,sans-serif;display:none}.sd-pres.sd-presenter .sd-pnotes{display:block}' +
    '.sd-anim-hide{opacity:0 !important}.sd-in-fade{animation:sdFade .5s ease both}.sd-in-fly{animation:sdFly .55s cubic-bezier(.2,.8,.2,1) both}.sd-in-grow{animation:sdGrow .5s cubic-bezier(.2,.8,.2,1) both;transform-origin:50% 100%}' +
    '@keyframes sdFade{from{opacity:0}to{opacity:1}}@keyframes sdFly{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}@keyframes sdGrow{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}' +
    '.sd-tr-fade{animation:sdFade .5s ease both}.sd-tr-slide{animation:sdSlide .5s cubic-bezier(.2,.8,.2,1) both}.sd-tr-zoom{animation:sdZoom .5s cubic-bezier(.2,.8,.2,1) both}@keyframes sdSlide{from{transform:translateX(60px);opacity:0}to{transform:none;opacity:1}}@keyframes sdZoom{from{transform:scale(.9);opacity:0}to{transform:none;opacity:1}}' +
    '@media (max-width:1099px){#lw-root .sd-stagewrap{padding:12px;align-items:flex-start;padding-top:28px}}';
  function addCss(){ if (document.getElementById('lw-slides-css')) return; var s = document.createElement('style'); s.id = 'lw-slides-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- rendering a slide ---------- */
  function clean(html){
    var t = document.createElement('template'); t.innerHTML = String(html || '');
    var ok = { B: 1, I: 1, U: 1, STRONG: 1, EM: 1, BR: 1, DIV: 1, P: 1, UL: 1, OL: 1, LI: 1, SPAN: 1, FONT: 1, SUB: 1, SUP: 1, S: 1, STRIKE: 1 };
    (function walk(n){ Array.prototype.slice.call(n.childNodes).forEach(function(c){
      if (c.nodeType === 1) {
        if (!ok[c.tagName]) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META)$/.test(c.tagName)) { c.remove(); return; } walk(c); while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c); c.remove(); return; }
        Array.prototype.slice.call(c.attributes).forEach(function(a){ var nm = a.name.toLowerCase(); if (nm === 'style') { var keep = (a.value.match(/(color|font-size|font-weight|font-style|text-decoration|background-color)\s*:[^;]+/gi) || []).join(';'); if (keep) c.setAttribute('style', keep); else c.removeAttribute('style'); } else if (!(c.tagName === 'FONT' && (nm === 'color' || nm === 'size'))) c.removeAttribute(a.name); });
        walk(c);
      } else if (c.nodeType !== 3) c.remove();
    }); })(t.content);
    return t.innerHTML;
  }
  function elHTML(e, th, opt){
    opt = opt || {};
    var s = e.style || {}, pos = 'left:' + e.x + 'px;top:' + e.y + 'px;width:' + e.w + 'px;height:' + e.h + 'px;z-index:' + (e.z || 1) + ';';
    if (e.rot) pos += 'transform:rotate(' + e.rot + 'deg);';
    var cls = 'sd-el' + (opt.anim && e.anim && e.anim !== 'none' ? ' sd-anim-hide' : '');
    var attrs = ' data-id="' + esc(e.id) + '"' + (e.anim ? ' data-anim="' + esc(e.anim) + '"' : '');
    if (e.type === 'text') {
      var title = e.role === 'title', fs = s.fs || (title ? (e.big ? 54 : 36) : 22);
      if (s.font) LW.loadFont(s.font);
      var st = 'font-size:' + fs + 'px;color:' + (s.col || (title ? th.ink : (e.role === 'sub' ? th.sub : th.ink))) + ';font-family:' + (s.font || (title ? th.head : th.font)) + ';text-align:' + (s.al || 'left') + ';' + (s.b ? 'font-weight:700;' : '') + (s.i ? 'font-style:italic;' : '') + (s.u ? 'text-decoration:underline;' : '') + (s.bg ? 'background:' + s.bg + ';padding:10px 14px;border-radius:10px;' : '') + (s.va ? 'display:flex;flex-direction:column;justify-content:' + s.va + ';' : '');
      var ph = e.ph ? ' data-ph="' + esc(e.ph) + '"' : '';
      return '<div class="' + cls + (e.ph ? ' sd-ph' : '') + '"' + attrs + ' style="' + pos + '"><div class="sd-tx"' + ph + ' style="' + st + '">' + clean(e.html) + '</div></div>';
    }
    if (e.type === 'image') return '<div class="' + cls + '"' + attrs + ' style="' + pos + (s.radius ? 'border-radius:' + s.radius + 'px;overflow:hidden;' : '') + '">' + (!e.src && opt.live ? '' : e.src ? '<img src="' + esc(e.src) + '" alt="" style="object-fit:' + (s.fit || 'cover') + '">' : '<div style="width:100%;height:100%;border:2px dashed ' + th.sub + ';border-radius:12px;display:flex;align-items:center;justify-content:center;color:' + th.sub + ';font:15px Inter,sans-serif;opacity:.6">Tap to add a picture</div>') + '</div>';
    if (e.type === 'shape') {
      var f = s.fill || th.accent, b = s.stroke || 'none', sw = s.sw || (b === 'none' ? 0 : 3), w = e.w, h = e.h, svg;
      switch (e.shape) {
        case 'circle': svg = '<ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + (w / 2 - sw) + '" ry="' + (h / 2 - sw) + '"/>'; break;
        case 'tri': svg = '<path d="M' + w / 2 + ',' + sw + ' L' + (w - sw) + ',' + (h - sw) + ' L' + sw + ',' + (h - sw) + ' Z"/>'; break;
        case 'arrow': svg = '<path d="M' + sw + ',' + (h * 0.3) + ' L' + (w * 0.65) + ',' + (h * 0.3) + ' L' + (w * 0.65) + ',' + sw + ' L' + (w - sw) + ',' + (h / 2) + ' L' + (w * 0.65) + ',' + (h - sw) + ' L' + (w * 0.65) + ',' + (h * 0.7) + ' L' + sw + ',' + (h * 0.7) + ' Z"/>'; break;
        case 'line': svg = '<line x1="0" y1="' + h / 2 + '" x2="' + w + '" y2="' + h / 2 + '" stroke="' + (s.fill || th.ink) + '" stroke-width="' + (s.sw || 4) + '" stroke-linecap="round"/>'; f = 'none'; break;
        case 'round': svg = '<rect x="' + sw / 2 + '" y="' + sw / 2 + '" width="' + (w - sw) + '" height="' + (h - sw) + '" rx="' + Math.min(w, h) * 0.18 + '"/>'; break;
        case 'soft': svg = '<rect x="' + sw / 2 + '" y="' + sw / 2 + '" width="' + (w - sw) + '" height="' + (h - sw) + '" rx="' + Math.min(16, h / 2) + '"/>'; break;
        default: svg = '<rect x="' + sw / 2 + '" y="' + sw / 2 + '" width="' + (w - sw) + '" height="' + (h - sw) + '"/>';
      }
      var label = e.html ? '<div class="sd-tx" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;font-size:' + (s.fs || 18) + 'px;color:' + (s.col || '#fff') + ';font-family:' + th.font + '">' + clean(e.html) + '</div>' : '';
      return '<div class="' + cls + '"' + attrs + ' style="' + pos + '"><svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" fill="' + f + '" stroke="' + b + '" stroke-width="' + sw + '">' + svg + '</svg>' + label + '</div>';
    }
    if (e.type === 'icon') return '<div class="' + cls + '"' + attrs + ' style="' + pos + 'color:' + ((e.style && e.style.col) || th.accent) + '"><svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (LW.P[e.icon] || LW.P.icons) + '</svg></div>';
    if (e.type === 'table') {
      var rows = e.rows || [['', ''], ['', '']], fsz = s.fs || 16;
      return '<div class="' + cls + '"' + attrs + ' style="' + pos + 'color:' + th.ink + ';font-family:' + th.font + ';font-size:' + fsz + 'px"><table>' + rows.map(function(r, i){ return '<tr style="height:' + (100 / rows.length).toFixed(3) + '%">' + r.map(function(c, j){ return '<td data-rc="' + i + ':' + j + '" style="border-color:' + (th.dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)') + ';' + (i === 0 ? 'font-weight:700;background:' + th.accent + ';color:#fff;' : '') + '">' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
    }
    if (e.type === 'chart') return '<div class="' + cls + '"' + attrs + ' style="' + pos + '">' + LW.chartSVG(e.spec || {}, e.w, e.h, !!th.dark) + '</div>';
    if (e.type === 'eq') return '<div class="' + cls + '"' + attrs + ' style="' + pos + 'display:flex;align-items:center;justify-content:center;font-size:' + (s.fs || 34) + 'px;color:' + (s.col || th.ink) + '">' + LW.mathHTML(e.eq) + '</div>';
    if (e.type === 'video') return '<div class="' + cls + '"' + attrs + ' style="' + pos + 'background:#000;border-radius:10px;overflow:hidden">' + (opt.live ? '<video src="' + esc(e.src) + '" controls playsinline style="width:100%;height:100%"></video>' : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#fff">' + I('play', 48, 1.4) + '</div>') + '</div>';
    return '';
  }
  // The app's dark mode repaints anything written as #ffffff, #1e90ff and so on. A slide keeps its own colours,
  // so they are written the other way: rgb(30 144 255)
  function own(h){ return h.replace(/((?:background|color|fill|stroke|border(?:-color)?)(?::|=")[^;"#]{0,24})#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi, function(all, p, x){ if (x.length === 3) x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2]; return p + 'rgb(' + parseInt(x.slice(0, 2), 16) + ' ' + parseInt(x.slice(2, 4), 16) + ' ' + parseInt(x.slice(4), 16) + ')'; }); }
  function slideHTML(id, opt){
    var th = theme(), s = sl(id), bg = s.get('bg') || th.bg, img = s.get('bgImg');
    var band = th.band ? '<div style="position:absolute;left:0;right:0;bottom:0;height:14px;background:repeating-linear-gradient(90deg,#d97706 0 40px,#166534 40px 80px,#111 80px 120px,#dc2626 120px 160px)"></div>' : '';
    return own('<div style="position:absolute;inset:0;background:' + bg + (img ? ' url(' + esc(img) + ') center/cover' : '') + '"></div>' + band + els(id).map(function(e){ return elHTML(e, th, opt); }).join(''));
  }

  // Draws every slide of a deck from a Yjs doc that is not open in the editor (used to present a deck in a call)
  LW.renderDeck = function(doc, still){
    var kd = ydoc, km = meta, ks = slides;
    ydoc = doc; meta = doc.getMap('meta'); slides = doc.getArray('slides');
    try {
      addCss();
      return { w: W, h: H, slides: ids().map(function(id){
        var t = els(id).filter(function(e){ return e.type === 'text'; }).map(function(e){ return textOf(e.html); });
        return { id: id, html: slideHTML(id, { live: !still }), title: t[0] || '', bullets: t.slice(1, 7), bg: sl(id).get('bg') || theme().bg };
      }) };
    } finally { ydoc = kd; meta = km; slides = ks; }
  };

  /* ---------- the stage ---------- */
  function fit(){
    var wrap = ctx.body.querySelector('.sd-stagewrap'), st = ctx.body.querySelector('.sd-stage'), host = ctx.body.querySelector('.sd-host'); if (!wrap || !st) return;
    var pad = LW.isDesk() ? 40 : 24, aw = wrap.clientWidth - pad, ah = wrap.clientHeight - pad;
    scale = Math.max(0.15, Math.min(aw / W, ah / H, 1.6));
    st.style.transform = 'scale(' + scale + ')'; host.style.width = (W * scale) + 'px'; host.style.height = (H * scale) + 'px';
  }
  function renderStage(){
    var st = ctx.body.querySelector('.sd-stage'); if (!st || !cur) return;
    if (editingEl) return; // don't redraw under someone typing
    st.innerHTML = slideHTML(cur);
    markSel(); markRemote();
  }
  function markSel(){
    var st = ctx.body.querySelector('.sd-stage'); if (!st) return;
    st.querySelectorAll('.sd-on').forEach(function(n){ n.classList.remove('sd-on'); n.querySelectorAll('.sd-h').forEach(function(h){ h.remove(); }); });
    if (!selEl) return;
    var n = st.querySelector('.sd-el[data-id="' + selEl + '"]'); if (!n) { selEl = null; return; }
    n.classList.add('sd-on');
    ['nw', 'ne', 'sw', 'se'].forEach(function(h){ var d = document.createElement('div'); d.className = 'sd-h'; d.dataset.h = h; d.style.transform = 'scale(' + (1 / scale) + ')'; n.appendChild(d); });
  }
  function markRemote(){
    var st = ctx.body.querySelector('.sd-stage'); if (!st) return;
    st.querySelectorAll('.sd-who').forEach(function(n){ n.remove(); });
    ctx.aw.getStates().forEach(function(s, cid){
      if (cid === ydoc.clientID || !s || !s.slide || !s.user || s.user.uid === ctx.me.uid || s.slide.sid !== cur || !s.slide.el) return;
      var n = st.querySelector('.sd-el[data-id="' + s.slide.el + '"]'); if (!n) return;
      n.style.outline = '2px solid ' + s.user.color; n.style.outlineOffset = '2px';
      var t = document.createElement('div'); t.className = 'sd-who'; t.style.background = s.user.color; t.style.transform = 'scale(' + (1 / scale) + ')'; t.style.transformOrigin = '100% 100%'; t.textContent = String(s.user.name).split(' ')[0] + (s.slide.editing ? ' is typing' : ''); n.appendChild(t);
    });
  }
  function renderThumbs(){
    var boxes = [ctx.side, ctx.body.querySelector('.sd-strip')].filter(Boolean);
    var here = {}; ctx.aw.getStates().forEach(function(s, cid){ if (cid !== ydoc.clientID && s && s.slide && s.user && s.user.uid !== ctx.me.uid) here[s.slide.sid] = s.user; });
    boxes.forEach(function(box){
      var strip = box.classList.contains('sd-strip');
      var tw = strip ? 96 : (box.clientWidth - 46 || 160);
      box.innerHTML = (strip ? '' : '<div class="sd-thumbs-in">') + ids().map(function(id, i){
        var u = here[id];
        return '<div class="sd-th' + (id === cur ? ' on' : '') + '" data-s="' + id + '"><span>' + (i + 1) + '</span><div class="sd-tbox"><div class="sd-mini" style="transform:scale(' + (tw / W) + ')">' + slideHTML(id) + '</div>' + (u ? LW.avHTML({ uid: u.uid, name: u.name, color: u.color, photo: u.photo }) : '') + '</div></div>';
      }).join('') + (strip ? '<button class="sd-th sd-plus" data-add>' + I('plus', 22, 2) + '</button>' : '<button class="sd-add" data-add>' + I('plus', 16, 2) + ' New slide</button></div>');
      box.querySelectorAll('[data-s]').forEach(function(t){
        t.onclick = function(){ if (t.dataset.s === cur && !strip) slideMenu(t); else goto(t.dataset.s); };
        t.oncontextmenu = function(e){ e.preventDefault(); slideMenu(t); };
        var lp; t.addEventListener('touchstart', function(){ lp = setTimeout(function(){ slideMenu(t); }, 500); }, { passive: true }); t.addEventListener('touchend', function(){ clearTimeout(lp); }); t.addEventListener('touchmove', function(){ clearTimeout(lp); }, { passive: true });
      });
      box.querySelector('[data-add]').onclick = function(e){ addSlideMenu(e.currentTarget); };
    });
    var on = ctx.body.querySelector('.sd-strip .sd-th.on'); if (on) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }
  function renderNotes(){ var ta = ctx.body.querySelector('.sd-notes textarea'); if (ta && document.activeElement !== ta) ta.value = sl().get('notes') || ''; var lb = ctx.body.querySelector('.sd-notes [data-who]'); if (lb) lb.textContent = sl().get('presenter') ? ', ' + sl().get('presenter') + ' presents' : ''; }
  function drawAll(){ clearTimeout(drawT); drawT = setTimeout(function(){ if (!ctx) return; if (ids().indexOf(cur) < 0) cur = ids()[0]; renderStage(); renderThumbs(); renderNotes(); renderRight(); LW.setStatus(); }, 25); }
  function goto(id){ if (editingEl) stopEdit(); cur = id; selEl = null; setAw(); drawAll(); }
  function setAw(){ try { ctx.aw.setLocalStateField('slide', { sid: cur, el: selEl, editing: !!editingEl }); } catch (e) {} }

  /* ---------- pointer on the stage ---------- */
  function wireStage(){
    var st = ctx.body.querySelector('.sd-stage'), wrap = ctx.body.querySelector('.sd-stagewrap');
    var drag = null, lastTap = { id: null, t: 0 }, lastTouch = 0;
    var pt = function(e){ var t = e.touches ? e.touches[0] : e, r = st.getBoundingClientRect(); return { x: (t.clientX - r.left) / scale, y: (t.clientY - r.top) / scale, cx: t.clientX, cy: t.clientY }; };
    var down = function(e){
      if (e.touches) lastTouch = Date.now(); else if (Date.now() - lastTouch < 900) return; // ignore the mouse event a phone sends after a tap
      if (e.button != null && e.button !== 0) return;
      var hEl = e.target.closest('.sd-h'), elN = e.target.closest('.sd-el');
      if (editingEl && elN && elN.dataset.id === editingEl) return; // let the caret move
      if (editingEl) stopEdit();
      if (!elN) { selEl = null; setAw(); markSel(); ctx.refresh(); renderRight(); return; }
      var id = elN.dataset.id, e0 = getEl(id); if (!e0) return;
      var p = pt(e), now = Date.now();
      if (hEl) { drag = { mode: 'r', h: hEl.dataset.h, id: id, p0: p, e0: e0 }; e.preventDefault(); return; }
      var again = selEl === id && (now - lastTap.t < 450 || !e.touches);
      lastTap = { id: id, t: now };
      if (selEl !== id) { selEl = id; setAw(); markSel(); ctx.refresh(); renderRight(); }
      drag = { mode: 'm', id: id, p0: p, e0: e0, moved: false, again: again };
      if (!e.touches) e.preventDefault();
    };
    var move = function(e){
      if (!drag) return;
      if (!LW.can('edit')) { drag = null; return; }
      var p = pt(e), dx = p.x - drag.p0.x, dy = p.y - drag.p0.y, n = st.querySelector('.sd-el[data-id="' + drag.id + '"]'); if (!n) return;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      drag.moved = true; if (e.cancelable) e.preventDefault();
      clearGuides();
      if (drag.mode === 'm') {
        var nx = Math.round(drag.e0.x + dx), ny = Math.round(drag.e0.y + dy), cx = nx + drag.e0.w / 2, cy = ny + drag.e0.h / 2;
        if (Math.abs(cx - W / 2) < 8) { nx = Math.round(W / 2 - drag.e0.w / 2); guide('v', W / 2); }
        if (Math.abs(cy - H / 2) < 8) { ny = Math.round(H / 2 - drag.e0.h / 2); guide('h', H / 2); }
        if (Math.abs(nx - 48) < 6) { nx = 48; guide('v', 48); }
        n.style.left = nx + 'px'; n.style.top = ny + 'px'; drag.out = { x: nx, y: ny };
      } else {
        var o = drag.e0, x = o.x, y = o.y, w = o.w, h = o.h;
        if (drag.h.indexOf('e') >= 0) w = Math.max(24, o.w + dx); if (drag.h.indexOf('s') >= 0) h = Math.max(16, o.h + dy);
        if (drag.h.indexOf('w') >= 0) { w = Math.max(24, o.w - dx); x = o.x + o.w - w; } if (drag.h.indexOf('n') >= 0) { h = Math.max(16, o.h - dy); y = o.y + o.h - h; }
        if (e.shiftKey && (o.type === 'image' || o.type === 'icon')) { h = w * o.h / o.w; }
        n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = w + 'px'; n.style.height = h + 'px'; drag.out = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
      }
    };
    var up = function(){
      if (!drag) return; var d = drag; drag = null; clearGuides();
      if (d.moved && d.out) { setEl(d.id, d.out); LW.logChange('sl:' + cur + ':' + d.id, (d.mode === 'm' ? 'moved' : 'resized') + ' a box on slide ' + idx(), null, 1); return; }
      if (!d.moved && d.again) {
        var e0 = getEl(d.id); if (!e0) return;
        if (e0.type === 'text' || (e0.type === 'shape' && e0.shape !== 'line')) startEdit(d.id);
        else if (e0.type === 'table') editTable(d.id);
        else if (e0.type === 'image') replaceImage(d.id);
        else if (e0.type === 'chart') editChart(d.id);
        else if (e0.type === 'eq') editEq(d.id);
      }
    };
    st.addEventListener('mousedown', down); st.addEventListener('touchstart', down, { passive: false });
    window.addEventListener('mousemove', move); window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mouseup', up); window.addEventListener('touchend', up);
    wrap.addEventListener('mousedown', function(e){ if (e.target === wrap) { if (editingEl) stopEdit(); selEl = null; setAw(); markSel(); ctx.refresh(); renderRight(); } });
    ctx._unwire = function(){ window.removeEventListener('mousemove', move); window.removeEventListener('touchmove', move); window.removeEventListener('mouseup', up); window.removeEventListener('touchend', up); };
    document.addEventListener('keydown', ctx._keys = function(e){
      if (!ctx || presenting || document.querySelector('.lw-sheet')) return;
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (editingEl || /INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable)) { if (e.key === 'Escape' && editingEl) stopEdit(); return; }
      var ctl = e.ctrlKey || e.metaKey;
      if (ctl && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) um.redo(); else um.undo(); return; }
      if (ctl && e.key === 'y') { e.preventDefault(); um.redo(); return; }
      if (!selEl) { if (e.key === 'ArrowDown' || e.key === 'PageDown') { var i = ids().indexOf(cur); if (i < ids().length - 1) goto(ids()[i + 1]); } if (e.key === 'ArrowUp' || e.key === 'PageUp') { var j = ids().indexOf(cur); if (j > 0) goto(ids()[j - 1]); } return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delEl(); return; }
      if (ctl && e.key === 'd') { e.preventDefault(); dupEl(); return; }
      if (e.key === 'Enter') { e.preventDefault(); var x = getEl(selEl); if (x && (x.type === 'text' || x.type === 'shape')) startEdit(selEl); return; }
      var step = e.shiftKey ? 10 : 2, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (mv) { e.preventDefault(); var o = getEl(selEl); setEl(selEl, { x: o.x + mv[0], y: o.y + mv[1] }); }
    });
  }
  function guide(dir, at){ var st = ctx.body.querySelector('.sd-stage'), g = document.createElement('div'); g.className = 'sd-guide'; if (dir === 'v') g.style.cssText = 'left:' + at + 'px;top:0;bottom:0;width:1px'; else g.style.cssText = 'top:' + at + 'px;left:0;right:0;height:1px'; st.appendChild(g); }
  function clearGuides(){ ctx.body.querySelectorAll('.sd-guide').forEach(function(g){ g.remove(); }); }

  /* ---------- editing text inside a box ---------- */
  function startEdit(id){
    if (!LW.can('edit')) { LW.noEdit(); return; }
    var st = ctx.body.querySelector('.sd-stage'), n = st.querySelector('.sd-el[data-id="' + id + '"]'); if (!n) return;
    var tx2 = n.querySelector('.sd-tx');
    var e0 = getEl(id);
    if (!tx2 && e0 && e0.type === 'shape') { setEl(id, { html: 'Text' }); renderStage(); n = st.querySelector('.sd-el[data-id="' + id + '"]'); tx2 = n && n.querySelector('.sd-tx'); if (!tx2) return; }
    editingEl = id; selEl = id; setAw();
    n.classList.add('sd-edit'); n.querySelectorAll('.sd-h').forEach(function(h){ h.remove(); });
    tx2.contentEditable = 'true'; tx2.spellcheck = true; tx2.focus();
    try { var r = document.createRange(); r.selectNodeContents(tx2); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {}
    tx2.oninput = function(){ clearTimeout(saveT); saveT = setTimeout(function(){ saveText(id, tx2); }, 350); };
    tx2.onpaste = function(e){ e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); };
    tx2.onkeydown = function(e){ if (e.key === 'Escape') { e.preventDefault(); stopEdit(); } };
    tx2.onblur = function(){ setTimeout(function(){ if (editingEl === id && !document.querySelector('.lw-sheet,.lw-menu') && document.activeElement !== tx2) stopEdit(); }, 200); };
    ctx.refresh();
  }
  function saveText(id, node){
    var e0 = em().get(id); if (!e0) return;
    var html = clean(node.innerHTML); if (html === (e0.html || '')) return;
    var oldLen = textOf(e0.html).length;
    tx(function(){ em().set(id, Object.assign({}, e0, { html: html })); });
    var t = textOf(html);
    LW.logChange('sl:' + cur + ':' + id, 'edited slide ' + idx(), t.slice(0, 140), Math.max(1, Math.abs(t.length - oldLen)));
  }
  function stopEdit(){
    if (!editingEl || !ctx) return;
    var id = editingEl, n = ctx.body.querySelector('.sd-el[data-id="' + id + '"] .sd-tx');
    clearTimeout(saveT); if (n) saveText(id, n);
    editingEl = null; setAw();
    try { window.getSelection().removeAllRanges(); } catch (e) {}
    renderStage(); ctx.refresh();
  }
  function exec(cmd, val){ var n = editingEl && ctx.body.querySelector('.sd-el[data-id="' + editingEl + '"] .sd-tx'); if (!n) return false; n.focus(); document.execCommand('styleWithCSS', false, false); document.execCommand(cmd, false, val); saveText(editingEl, n); return true; }

  /* ---------- adding things ---------- */
  function topZ(){ var z = 0; els().forEach(function(e){ z = Math.max(z, e.z || 0); }); return z + 1; }
  function addEl(o, label){
    var id = nid(); o.z = o.z || topZ();
    tx(function(){ em().set(id, o); });
    selEl = id; setAw();
    LW.logChange('add:' + cur, 'added ' + (label || 'a box') + ' to slide ' + idx(), o.type === 'text' ? textOf(o.html).slice(0, 100) : null, 3);
    drawAll();
    return id;
  }
  function addText(){ var id = addEl({ type: 'text', role: 'text', x: 280, y: 220, w: 400, h: 90, html: 'Type here' }, 'a text box'); setTimeout(function(){ startEdit(id); }, 60); }
  async function addImage(){ var url = await LW.pickImageUrl(); if (!url) return; addEl({ type: 'image', x: 300, y: 130, w: 360, h: 270, src: url }, 'a picture'); }
  async function replaceImage(id){ var url = await LW.pickImageUrl(); if (!url) return; setEl(id, { src: url }); LW.logChange('sl:' + cur + ':' + id, 'changed a picture on slide ' + idx(), null, 2); }
  function addShape(kind){ var d = { rect: [160, 100], round: [180, 100], circle: [120, 120], tri: [130, 110], arrow: [180, 80], line: [240, 20] }[kind] || [160, 100]; addEl({ type: 'shape', shape: kind, x: (W - d[0]) / 2, y: (H - d[1]) / 2, w: d[0], h: d[1], style: {} }, 'a shape'); }
  function shapeMenu(b){ LW.menu(Object.assign(b, { title: 'Shapes', alignLeft: true }), [['rect', 'Rectangle', 'rect'], ['round', 'Rounded box', 'rect'], ['circle', 'Circle', 'circle'], ['tri', 'Triangle', 'tri'], ['arrow', 'Arrow', 'arrow'], ['line', 'Line', 'line']].map(function(x){ return { icon: x[2], label: x[1], run: function(){ addShape(x[0]); } }; })); }
  function iconPicker(){
    var names = ['icons','chart','users','ok','x','arrow','timer','theme','doc','sheetI','slide','cur','pct','stats','regress','find','cmt','link','eye','lock','calc','hist','send','plus','minus','play','img','video','table','diagram'];
    var s = LW.sheet({ title: 'Icons', html: '<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px">' + names.map(function(n){ return '<button class="lw-t" style="min-height:54px" data-n="' + n + '">' + LW.lineIcon(n, 26) + '</button>'; }).join('') + '</div>' });
    s.body.querySelectorAll('[data-n]').forEach(function(b){ b.onclick = function(){ s.close(); addEl({ type: 'icon', icon: b.dataset.n, x: 430, y: 220, w: 100, h: 100 }, 'an icon'); }; });
  }
  async function addTable(){
    var v = await LW.form('Insert table', [{ name: 'r', label: 'Rows', type: 'number', value: 4 }, { name: 'c', label: 'Columns', type: 'number', value: 3 }], 'Insert'); if (!v) return;
    var r = Math.max(1, Math.min(12, parseInt(v.r) || 4)), c = Math.max(1, Math.min(8, parseInt(v.c) || 3)), rows = [];
    for (var i = 0; i < r; i++) { var row = []; for (var j = 0; j < c; j++) row.push(i === 0 ? 'Heading ' + (j + 1) : ''); rows.push(row); }
    addEl({ type: 'table', x: 90, y: 140, w: 780, h: Math.min(340, 46 * r), rows: rows, style: {} }, 'a table');
  }
  async function editTable(id){
    var e0 = getEl(id), rows = e0.rows || [];
    var v = await LW.form('Edit table', [{ type: 'note', html: 'One row per line. Separate cells with a | sign. The first row is the heading.' }, { name: 't', label: 'Table', type: 'textarea', value: rows.map(function(r){ return r.join(' | '); }).join('\n') }], 'Save');
    if (!v) return;
    var nr = v.t.split('\n').filter(function(l){ return l.trim(); }).map(function(l){ return l.split('|').map(function(x){ return x.trim(); }); });
    var w = Math.max.apply(null, nr.map(function(r){ return r.length; }).concat([1])); nr = nr.map(function(r){ while (r.length < w) r.push(''); return r; });
    setEl(id, { rows: nr }); LW.logChange('sl:' + cur + ':' + id, 'edited a table on slide ' + idx(), null, 2);
  }
  async function addChart(){ var spec = await LW.chartDialog(); if (!spec) return; addEl({ type: 'chart', x: 120, y: 120, w: 720, h: 380, spec: spec }, 'a chart'); }
  async function editChart(id){ var spec = await LW.chartDialog(getEl(id).spec); if (!spec) return; setEl(id, { spec: spec }); LW.logChange('sl:' + cur + ':' + id, 'edited a chart on slide ' + idx(), spec.title || null, 2); }
  async function addEq(){ var e = await LW.equationDialog(); if (!e) return; addEl({ type: 'eq', x: 180, y: 220, w: 600, h: 100, eq: e, style: {} }, 'an equation'); }
  async function editEq(id){ var e = await LW.equationDialog(getEl(id).eq); if (!e) return; setEl(id, { eq: e }); }
  async function addVideo(){
    var f = await LW.pickFile('video/*'); if (!f) return;
    if (f.size > 40 * 1024 * 1024) { LW.toast('Videos must be under 40 MB'); return; }
    LW.toast('Uploading video');
    try { var url = await LW.upload(f); addEl({ type: 'video', x: 180, y: 110, w: 600, h: 338, src: url }, 'a video'); } catch (e) { LW.toast("The video couldn't be uploaded"); }
  }
  function addDiagram(){
    var th = theme(), steps = ['Plan', 'Research', 'Write', 'Present'], w = 170, gap = 50, x0 = (W - (steps.length * w + (steps.length - 1) * gap)) / 2, z = topZ();
    tx(function(){ steps.forEach(function(s, i){ em().set(nid(), { type: 'shape', shape: 'round', x: x0 + i * (w + gap), y: 230, w: w, h: 90, z: z + i, html: s, style: { fill: th.accent, fs: 20 } }); if (i < steps.length - 1) em().set(nid(), { type: 'shape', shape: 'arrow', x: x0 + i * (w + gap) + w + 8, y: 260, w: gap - 16, h: 30, z: z + 10 + i, style: { fill: th.sub } }); }); });
    LW.logChange('add:' + cur, 'added a process diagram to slide ' + idx(), steps.join(', '), 4);
    drawAll();
  }

  /* ---------- slides ---------- */
  function layoutEls(kind){
    var L = [];
    if (kind === 'title') L = [{ type: 'text', role: 'title', big: true, x: 80, y: 170, w: 800, h: 110, html: '', ph: 'Presentation title', style: { al: 'center' } }, { type: 'text', role: 'sub', x: 140, y: 300, w: 680, h: 60, html: '', ph: 'Your names, course and date', style: { al: 'center', fs: 22 } }];
    else if (kind === 'content') L = [{ type: 'text', role: 'title', x: 60, y: 40, w: 840, h: 70, html: '', ph: 'Slide title' }, { type: 'text', role: 'body', x: 60, y: 130, w: 840, h: 360, html: '<ul><li><br></li></ul>', ph: 'Add your points' }];
    else if (kind === 'two') L = [{ type: 'text', role: 'title', x: 60, y: 40, w: 840, h: 70, html: '', ph: 'Slide title' }, { type: 'text', role: 'body', x: 60, y: 130, w: 400, h: 360, html: '<ul><li><br></li></ul>', ph: 'Left side' }, { type: 'text', role: 'body', x: 500, y: 130, w: 400, h: 360, html: '<ul><li><br></li></ul>', ph: 'Right side' }];
    else if (kind === 'section') L = [{ type: 'text', role: 'title', big: true, x: 80, y: 200, w: 800, h: 110, html: '', ph: 'Section title', style: { al: 'center' } }];
    else if (kind === 'picture') L = [{ type: 'text', role: 'title', x: 60, y: 40, w: 840, h: 70, html: '', ph: 'Slide title' }, { type: 'image', x: 180, y: 125, w: 600, h: 300, src: '' }, { type: 'text', role: 'sub', x: 180, y: 440, w: 600, h: 50, html: '', ph: 'Caption', style: { al: 'center', fs: 18 } }];
    else if (kind === 'chart') L = [{ type: 'text', role: 'title', x: 60, y: 40, w: 840, h: 70, html: '', ph: 'Slide title' }, { type: 'chart', x: 100, y: 125, w: 760, h: 380, spec: { type: 'bar', title: '', labels: ['2021', '2022', '2023', '2024'], series: [{ name: 'Values', values: [3, 5, 4, 6] }] } }];
    return L;
  }
  function addSlide(kind, after){
    var id = nid(), pos = after == null ? ids().indexOf(cur) + 1 : after;
    tx(function(){ sl(id).set('layout', kind); var m = em(id); layoutEls(kind).forEach(function(e, i){ e.z = i + 1; m.set(nid(), e); }); slides.insert(Math.max(0, Math.min(pos, slides.length)), [id]); });
    um.addToScope([sl(id), em(id)]);
    LW.logChange('slides', 'added slide ' + (pos + 1), (LAYOUTS.find(function(l){ return l[0] === kind; }) || [, ''])[1], 3);
    goto(id);
  }
  function addSlideMenu(b){ LW.menu(Object.assign(b, { title: 'New slide', alignLeft: true }), LAYOUTS.map(function(l){ return { icon: 'layout', label: l[1], run: function(){ addSlide(l[0]); } }; })); }
  function dupSlide(id){
    var nid2 = nid(), pos = ids().indexOf(id) + 1;
    tx(function(){ sl(id).forEach(function(v, k){ sl(nid2).set(k, JSON.parse(JSON.stringify(v))); }); em(id).forEach(function(v){ em(nid2).set(nid(), JSON.parse(JSON.stringify(v))); }); slides.insert(pos, [nid2]); });
    um.addToScope([sl(nid2), em(nid2)]); LW.logChange('slides', 'duplicated slide ' + pos, null, 2); goto(nid2);
  }
  async function delSlide(id){
    if (ids().length < 2) { LW.toast('Slides need at least one slide'); return; }
    var i = ids().indexOf(id); tx(function(){ slides.delete(i, 1); }); LW.logChange('slides', 'deleted slide ' + (i + 1), null, 2);
    if (cur === id) goto(ids()[Math.max(0, i - 1)]);
  }
  function moveSlide(id, d){ var i = ids().indexOf(id), j = i + d; if (j < 0 || j >= ids().length) return; tx(function(){ slides.delete(i, 1); slides.insert(j, [id]); }); LW.logChange('slides', 'moved slide ' + (i + 1) + ' to ' + (j + 1), null, 1); }
  function slideMenu(t){
    var id = t.dataset.s;
    LW.menu(Object.assign(t, { title: 'Slide ' + (ids().indexOf(id) + 1), alignLeft: true }), [
      { icon: 'dup', label: 'Duplicate', run: function(){ dupSlide(id); } },
      { icon: 'chevL', label: 'Move up', run: function(){ moveSlide(id, -1); } },
      { icon: 'chevR', label: 'Move down', run: function(){ moveSlide(id, 1); } },
      { icon: 'users', label: 'Who presents it', run: function(){ cur = id; presenterDialog(); } },
      { icon: 'trash', label: 'Delete slide', danger: true, run: function(){ delSlide(id); } }
    ]);
  }

  /* ---------- formatting a box ---------- */
  function selected(){ return selEl ? getEl(selEl) : null; }
  function styleOf(){ var e = selected(); return (e && e.style) || {}; }
  function setStyle(p, v){
    var e = selected(); if (!e) { LW.toast('Tap a box first'); return; }
    var s = Object.assign({}, e.style || {}); if (v == null || v === '' || v === false) delete s[p]; else s[p] = v;
    setEl(e.id, { style: s }); LW.logChange('fmt:' + cur + ':' + e.id, 'formatted a box on slide ' + idx(), null, 1);
  }
  function textCmd(cmd, styleKey){ if (exec(cmd)) return; if (styleKey) setStyle(styleKey, !styleOf()[styleKey]); }
  function swatch(anchor, onPick, withTheme){
    var th = theme(), list = ['#111111', '#ffffff', th.accent, '#1e90ff', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#0d9488', '#6b7280', '#f2f2f2'];
    var html = '<div style="display:grid;grid-template-columns:repeat(6,30px);gap:8px;padding:8px">' + list.map(function(c){ return '<button data-c="' + c + '" style="width:30px;height:30px;border-radius:10px;background:' + c + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)"></button>'; }).join('') + '</div><button data-c="" style="margin:2px 8px 8px;font-size:12.5px;color:var(--lw-sub)">Theme colour</button>';
    if (!LW.isDesk()) { var s = LW.sheet({ title: 'Pick a colour', html: html }); s.body.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = function(){ s.close(); onPick(b.dataset.c); }; }); return; }
    var m = document.createElement('div'); m.className = 'lw-menu'; m.innerHTML = html; document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(); m.style.left = Math.min(window.innerWidth - m.offsetWidth - 10, r.left) + 'px'; m.style.top = (r.bottom + 6) + 'px';
    var away = function(e){ if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', away, true); } };
    setTimeout(function(){ document.addEventListener('mousedown', away, true); }, 0);
    m.querySelectorAll('[data-c]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ m.remove(); document.removeEventListener('mousedown', away, true); onPick(b.dataset.c); }; });
  }
  function textColor(b){ swatch(b, function(c){ if (c && exec('foreColor', c)) return; var e = selected(); if (!e) return; if (e.type === 'shape' && !e.html && c) setStyle('fill', c); else if (e.type === 'icon' || e.type === 'eq' || e.type === 'text' || e.type === 'shape') setStyle('col', c); }); }
  function fillColor(b){ swatch(b, function(c){ var e = selected(); if (!e) { LW.toast('Tap a box first'); return; } if (e.type === 'shape') setStyle('fill', c); else setStyle('bg', c); }); }
  function bullets(){ if (exec('insertUnorderedList')) return; var e = selected(); if (!e || e.type !== 'text') { LW.toast('Tap a text box first'); return; } var t = e.html || ''; var lines = /<li/i.test(t) ? null : textOf(t.replace(/<br\s*\/?>|<\/div>|<\/p>/gi, '\n')).split('\n'); var d = document.createElement('div'); d.innerHTML = t; var plain = /<li/i.test(t); setEl(e.id, { html: plain ? Array.from(d.querySelectorAll('li')).map(function(li){ return '<div>' + li.innerHTML + '</div>'; }).join('') : '<ul>' + (d.innerText || d.textContent || '').split('\n').filter(function(x){ return x.trim(); }).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' }); }
  function fontSize(d){ var e = selected(); if (!e) return; var base = (e.style && e.style.fs) || (e.type === 'text' ? (e.role === 'title' ? (e.big ? 54 : 36) : 22) : e.type === 'eq' ? 34 : e.type === 'table' ? 16 : 18); setStyle('fs', Math.max(8, Math.min(140, base + d))); }
  function arrange(kind){
    var e = selected(); if (!e) { LW.toast('Tap a box first'); return; }
    var all = els(), zs = all.map(function(x){ return x.z || 0; });
    var p = {};
    if (kind === 'front') p.z = Math.max.apply(null, zs) + 1; else if (kind === 'back') { p.z = Math.min.apply(null, zs) - 1; }
    else if (kind === 'left') p.x = 48; else if (kind === 'center') p.x = Math.round((W - e.w) / 2); else if (kind === 'right') p.x = W - 48 - e.w;
    else if (kind === 'middle') p.y = Math.round((H - e.h) / 2);
    setEl(e.id, p);
  }
  function dupEl(){ var e = selected(); if (!e) return; var c = JSON.parse(JSON.stringify(e)); delete c.id; c.x += 20; c.y += 20; c.z = topZ(); addEl(c, 'a copy of a box'); }
  function delEl(){ var e = selected(); if (!e) return; tx(function(){ em().delete(e.id); }); selEl = null; setAw(); LW.logChange('del:' + cur, 'removed a box from slide ' + idx(), e.type === 'text' ? textOf(e.html).slice(0, 80) : null, 2); drawAll(); }
  function animMenu(b){ var e = selected(); if (!e) { LW.toast('Tap a box to animate it'); return; } LW.menu(Object.assign(b, { title: 'Animate this box', alignLeft: true }), [['none', 'None'], ['fade', 'Fade in'], ['fly', 'Fly in from below'], ['grow', 'Grow in']].map(function(x){ return { icon: (e.anim || 'none') === x[0] ? 'ok' : 'anim', label: x[1], run: function(){ setEl(e.id, { anim: x[0] === 'none' ? null : x[0] }); LW.toast(x[0] === 'none' ? 'Animation off' : 'It will ' + x[1].toLowerCase() + ' when you present'); } }; })); }
  function transMenu(b){ LW.menu(Object.assign(b, { title: 'Transition to this slide', alignLeft: true }), [['none', 'None'], ['fade', 'Fade'], ['slide', 'Slide in'], ['zoom', 'Zoom']].map(function(x){ return { icon: (sl().get('transition') || 'none') === x[0] ? 'ok' : 'trans', label: x[1], run: function(){ tx(function(){ sl().set('transition', x[0]); }); } }; }).concat([{ icon: 'dup', label: 'Use it on every slide', run: function(){ var t = sl().get('transition') || 'none'; tx(function(){ ids().forEach(function(id){ sl(id).set('transition', t); }); }); LW.toast('Every slide uses it now'); } }])); }
  function themeMenu(b){ LW.menu(Object.assign(b, { title: 'Theme', alignLeft: true }), Object.keys(THEMES).map(function(k){ return { icon: (meta.get('theme') || 'stittch') === k ? 'ok' : 'theme', label: THEMES[k].name, run: function(){ setTheme(k); } }; })); }
  function setTheme(k){ tx(function(){ meta.set('theme', k); }); LW.logChange('theme', 'changed the theme to ' + THEMES[k].name, null, 2); }
  function bgMenu(b){ LW.menu(Object.assign(b, { title: 'Background', alignLeft: true }), [
    { icon: 'fill', label: 'Colour', run: function(){ swatch(b, function(c){ tx(function(){ sl().set('bg', c || null); sl().delete('bgImg'); }); }); } },
    { icon: 'img', label: 'Picture', run: async function(){ var u = await LW.pickImageUrl(); if (u) tx(function(){ sl().set('bgImg', u); }); } },
    { icon: 'x', label: 'Reset to the theme', run: function(){ tx(function(){ sl().delete('bg'); sl().delete('bgImg'); }); } }
  ]); }
  async function presenterDialog(){ var names = (ctx.people() || []).map(function(p){ return p.name; }); var v = await LW.form('Who presents slide ' + idx() + '?', [{ name: 'p', label: 'Name', value: sl().get('presenter') || '', placeholder: names.join(', ') || 'Kofi' }], 'Save'); if (!v) return; tx(function(){ if (v.p.trim()) sl().set('presenter', v.p.trim().slice(0, 40)); else sl().delete('presenter'); }); LW.logChange('pres', 'set who presents slide ' + idx(), v.p.trim() || null, 1); }
  function layoutMenu(b){ LW.menu(Object.assign(b, { title: 'Change layout', alignLeft: true }), LAYOUTS.map(function(l){ return { icon: 'layout', label: l[1], run: async function(){ if (els().some(function(e){ return (e.type === 'text' && textOf(e.html)) || e.type !== 'text'; }) && !(await LW.confirm('Change the layout?', 'This replaces the boxes on this slide.', 'Change'))) return; tx(function(){ var m = em(); Array.from(m.keys()).forEach(function(k){ m.delete(k); }); layoutEls(l[0]).forEach(function(e, i){ e.z = i + 1; m.set(nid(), e); }); sl().set('layout', l[0]); }); selEl = null; drawAll(); } }; })); }
  function notesSheet(){
    var s = LW.sheet({ title: 'Speaker notes, slide ' + idx(), html: '<label class="lw-field"><textarea data-n style="min-height:180px" placeholder="What you will say on this slide">' + esc(sl().get('notes') || '') + '</textarea></label><div class="lw-actions"><button class="lw-btn p" data-ok>Done</button></div>' });
    var ta = s.body.querySelector('[data-n]'); ta.oninput = function(){ saveNotes(ta.value); };
    s.body.querySelector('[data-ok]').onclick = function(){ saveNotes(ta.value, true); s.close(); };
  }
  function saveNotes(v, now){ clearTimeout(notesT); var go = function(){ if ((sl().get('notes') || '') === v) return; tx(function(){ sl().set('notes', v.slice(0, 5000)); }); LW.logChange('notes:' + cur, 'wrote speaker notes for slide ' + idx(), v.slice(0, 140), Math.max(1, Math.round(v.length / 10))); }; if (now) go(); else notesT = setTimeout(go, 500); }

  /* ---------- right panel ---------- */
  function renderRight(){
    if (!ctx.rp) return;
    var mt = meta.get('theme') || 'stittch', e = selected();
    ctx.rp.innerHTML = '<h5>Theme</h5><div class="sd-sw">' + Object.keys(THEMES).map(function(k){ var t = THEMES[k]; return '<button class="' + (k === mt ? 'on' : '') + '" data-th="' + k + '" style="background:' + t.bg + ';color:' + t.ink + ';font-family:' + t.head + '">' + t.name + '<i style="background:' + t.accent + '"></i></button>'; }).join('') + '</div>' +
      '<h5 style="margin-top:18px">This slide</h5><div class="lw-pills" style="flex-wrap:wrap;margin-bottom:6px"><button class="lw-pill" data-a="layout">' + I('layout', 14) + ' Layout</button><button class="lw-pill" data-a="bg">' + I('bg', 14) + ' Background</button><button class="lw-pill" data-a="trans">' + I('trans', 14) + ' ' + ({ none: 'No transition', fade: 'Fade', slide: 'Slide in', zoom: 'Zoom' }[sl().get('transition') || 'none']) + '</button></div>' +
      (e ? '<h5 style="margin-top:14px">Animate the ' + ({ text: 'text', image: 'picture', shape: 'shape', chart: 'chart', table: 'table', eq: 'equation', icon: 'icon', video: 'video' }[e.type] || 'box') + '</h5><div class="lw-pills" style="flex-wrap:wrap">' + [['none', 'None'], ['fade', 'Fade'], ['fly', 'Fly in'], ['grow', 'Grow in']].map(function(x){ return '<button class="lw-pill' + ((e.anim || 'none') === x[0] ? ' on' : '') + '" data-an="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' : '<div style="font-size:12px;color:var(--lw-sub);margin-top:10px">Tap a box on the slide to animate it.</div>') +
      '<h5 style="margin-top:18px">Who presents</h5><div style="font-size:12.5px;line-height:2;color:var(--lw-txt)">' + presentersText() + '</div><button class="lw-pill" data-a="pres" style="margin-top:6px">' + I('users', 14) + ' Set for slide ' + idx() + '</button>';
    ctx.rp.querySelectorAll('[data-th]').forEach(function(b){ b.onclick = function(){ setTheme(b.dataset.th); }; });
    ctx.rp.querySelectorAll('[data-an]').forEach(function(b){ b.onclick = function(){ setEl(selEl, { anim: b.dataset.an === 'none' ? null : b.dataset.an }); }; });
    ctx.rp.querySelectorAll('[data-a]').forEach(function(b){ b.onclick = function(){ ({ layout: layoutMenu, bg: bgMenu, trans: transMenu, pres: presenterDialog })[b.dataset.a](b); }; });
  }
  function presentersText(){
    var groups = [], last = null;
    ids().forEach(function(id, i){ var p = sl(id).get('presenter') || ''; if (last && last.p === p) last.to = i + 1; else { last = { p: p, from: i + 1, to: i + 1 }; groups.push(last); } });
    var set = groups.filter(function(g){ return g.p; });
    if (!set.length) return '<span style="color:var(--lw-sub)">Nobody yet. Pick who presents each slide.</span>';
    return set.map(function(g){ return esc(g.p) + ' presents ' + (g.from === g.to ? 'slide ' + g.from : 'slides ' + g.from + ' to ' + g.to); }).join('<br>');
  }

  /* ---------- presenting ---------- */
  function present(fromStart){
    if (editingEl) stopEdit();
    var list = ids(), i = fromStart ? 0 : Math.max(0, list.indexOf(cur)), step = 0, t0 = Date.now(), timerT = null;
    var root = document.createElement('div'); root.className = 'sd-pres';
    root.innerHTML = '<div class="sd-pstage"><div class="sd-pin"></div></div><div class="sd-pnotes"></div><div class="sd-pbar"><button data-prev>' + I('chevL', 16, 2) + '</button><span data-n></span><button data-next>' + I('chevR', 16, 2) + '</button><span data-t style="margin-left:8px;font-variant-numeric:tabular-nums"></span><span style="flex:1"></span><button data-poll>' + I('poll', 15) + ' Poll</button><button data-notes>' + I('notes', 15) + ' Notes</button><button data-exit>' + I('x', 15, 2) + ' End</button></div>';
    document.body.appendChild(root); presenting = root;
    var stage = root.querySelector('.sd-pstage'), inner = root.querySelector('.sd-pin');
    var size = function(){ var s = Math.min(window.innerWidth / W, (window.innerHeight - (root.classList.contains('sd-presenter') ? window.innerHeight * 0.32 : 0)) / H); stage.style.width = W * s + 'px'; stage.style.height = H * s + 'px'; inner.style.transform = 'scale(' + s + ')'; };
    var show = function(dir){
      var id = list[i]; step = 0;
      inner.innerHTML = slideHTML(id, { anim: true, live: true });
      var tr = sl(id).get('transition'); inner.className = 'sd-pin' + (tr && tr !== 'none' && dir !== 'back' ? ' sd-tr-' + tr : '');
      root.querySelector('[data-n]').textContent = (i + 1) + ' of ' + list.length + (sl(id).get('presenter') ? ', ' + sl(id).get('presenter') : '');
      root.querySelector('.sd-pnotes').textContent = sl(id).get('notes') || 'No notes for this slide.';
      if (dir === 'back') inner.querySelectorAll('.sd-anim-hide').forEach(function(n){ n.classList.remove('sd-anim-hide'); });
      size();
    };
    var next = function(){ var hid = inner.querySelector('.sd-anim-hide'); if (hid) { hid.classList.remove('sd-anim-hide'); hid.classList.add('sd-in-' + (hid.dataset.anim || 'fade')); return; } if (i < list.length - 1) { i++; show(); } else end(); };
    var prev = function(){ if (i > 0) { i--; show('back'); } };
    var end = function(){ clearInterval(timerT); document.removeEventListener('keydown', keys); window.removeEventListener('resize', size); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} root.remove(); presenting = null; };
    var keys = function(e){ if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].indexOf(e.key) >= 0) { e.preventDefault(); next(); } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].indexOf(e.key) >= 0) { e.preventDefault(); prev(); } else if (e.key === 'Escape') end(); else if (e.key === 'n') root.classList.toggle('sd-presenter'); };
    document.addEventListener('keydown', keys); window.addEventListener('resize', size);
    root.querySelector('[data-next]').onclick = function(e){ e.stopPropagation(); next(); };
    root.querySelector('[data-prev]').onclick = function(e){ e.stopPropagation(); prev(); };
    root.querySelector('[data-exit]').onclick = function(e){ e.stopPropagation(); end(); };
    root.querySelector('[data-notes]').onclick = function(e){ e.stopPropagation(); root.classList.toggle('sd-presenter'); size(); };
    root.querySelector('[data-poll]').onclick = function(e){ e.stopPropagation(); if (!LW.can('edit')) { LW.noEdit(); return; } LW.more().then(function(){ LW.pollStart(root); }); };
    LW.more().then(function(){ LW.pollPresent && LW.pollPresent(root); });
    stage.onclick = function(e){ if (e.target.closest('video')) return; var r = stage.getBoundingClientRect(); if (e.clientX - r.left < r.width * 0.25) prev(); else next(); };
    var sx = null; root.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; root.classList.add('sd-tap'); clearTimeout(root._tt); root._tt = setTimeout(function(){ root.classList.remove('sd-tap'); }, 2500); }, { passive: true });
    root.addEventListener('touchend', function(e){ if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); } });
    timerT = setInterval(function(){ var s = Math.floor((Date.now() - t0) / 1000); root.querySelector('[data-t]').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, 500);
    try { if (root.requestFullscreen && LW.isDesk()) root.requestFullscreen().catch(function(){}); } catch (e) {}
    show();
  }

  /* ---------- exports ---------- */
  async function toDataUrl(u){ try { if (/^data:/.test(u)) return u; var b = await (await fetch(u)).blob(); return await new Promise(function(res){ var r = new FileReader(); r.onload = function(){ res(r.result); }; r.readAsDataURL(b); }); } catch (e) { return null; } }
  function runsFromHtml(html, base){
    var d = document.createElement('div'); d.innerHTML = clean(html || '');
    var out = [];
    var push = function(text, o){ if (!text) return; out.push({ text: text, options: Object.assign({}, base, o) }); };
    var walk = function(n, o, inList){
      Array.prototype.forEach.call(n.childNodes, function(c){
        if (c.nodeType === 3) { push(c.nodeValue.replace(/\s+/g, ' '), o); return; }
        var t = c.tagName, o2 = Object.assign({}, o);
        if (t === 'B' || t === 'STRONG') o2.bold = true; if (t === 'I' || t === 'EM') o2.italic = true; if (t === 'U') o2.underline = { style: 'sng' };
        if (t === 'FONT' && c.getAttribute('color')) o2.color = c.getAttribute('color').replace('#', '');
        var sc = c.style && c.style.color; if (sc) { var m = sc.match(/\d+/g); if (m && m.length >= 3) o2.color = m.slice(0, 3).map(function(x){ return ('0' + (+x).toString(16)).slice(-2); }).join(''); }
        if (t === 'BR') { if (out.length) out[out.length - 1].options.breakLine = true; return; }
        if (t === 'LI') { var start = out.length; walk(c, o2, true); if (out.length > start) { out[start].options.bullet = true; out[out.length - 1].options.breakLine = true; } return; }
        if (t === 'DIV' || t === 'P') { walk(c, o2); if (out.length) out[out.length - 1].options.breakLine = true; return; }
        walk(c, o2, inList);
      });
    };
    walk(d, {});
    if (out.length) delete out[out.length - 1].options.breakLine;
    return out.length ? out : [{ text: '', options: base }];
  }
  async function toPptx(){
    await LW.exportLib('pptx');
    var P = window.LWX.PptxGenJS, pp = new P(), th = theme(), inch = function(px){ return px / 96; };
    pp.layout = 'LAYOUT_16x9'; pp.title = ctx.file.title;
    var hex = function(c, d){ c = String(c || d || '#000000'); if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return /^#[0-9a-f]{6}$/i.test(c) ? c.slice(1).toUpperCase() : String(d || '#000000').slice(1); };
    var fontName = function(f){ var n = LW.fontName(f); return /Gendy|Gabarito/.test(n) ? 'Century Gothic' : /Inter/.test(n) && /Arial/.test(f) ? 'Calibri' : (n || 'Calibri'); };
    for (var si = 0; si < ids().length; si++) {
      var id = ids()[si], s = pp.addSlide(), smap = sl(id);
      if (smap.get('bgImg')) { var bd = await toDataUrl(smap.get('bgImg')); if (bd) s.background = { data: bd }; } else s.background = { color: hex(smap.get('bg') || th.bg) };
      if (th.band) s.addShape(pp.ShapeType.rect, { x: 0, y: 5.48, w: 10, h: 0.145, fill: { color: 'D97706' }, line: { color: 'D97706' } });
      var list = els(id);
      for (var k = 0; k < list.length; k++) {
        var e = list[k], st = e.style || {}, box = { x: inch(e.x), y: inch(e.y), w: inch(e.w), h: inch(e.h) };
        try {
          if (e.type === 'text') {
            var title = e.role === 'title', fs = st.fs || (title ? (e.big ? 54 : 36) : 22);
            if (!textOf(e.html)) continue;
            s.addText(runsFromHtml(e.html, { fontSize: Math.round(fs * 0.75), color: hex(st.col || (e.role === 'sub' ? th.sub : th.ink)), fontFace: fontName(st.font || (title ? th.head : th.font)), bold: !!st.b, italic: !!st.i }), Object.assign({}, box, { align: st.al || 'left', valign: st.va === 'center' ? 'middle' : 'top', fill: st.bg ? { color: hex(st.bg) } : undefined, margin: 4 }));
          } else if (e.type === 'image' && e.src) { var dd = await toDataUrl(e.src); if (dd) s.addImage(Object.assign({ data: dd, sizing: { type: st.fit === 'contain' ? 'contain' : 'cover', w: box.w, h: box.h } }, box)); }
          else if (e.type === 'shape') {
            var shp = { rect: pp.ShapeType.rect, round: pp.ShapeType.roundRect, soft: pp.ShapeType.roundRect, circle: pp.ShapeType.ellipse, tri: pp.ShapeType.triangle, arrow: pp.ShapeType.rightArrow, line: pp.ShapeType.line }[e.shape] || pp.ShapeType.rect;
            var opt = Object.assign({}, box, e.shape === 'line' ? { line: { color: hex(st.fill || th.ink), width: (st.sw || 4) * 0.75 }, h: 0 } : { fill: { color: hex(st.fill || th.accent) }, line: st.stroke ? { color: hex(st.stroke), width: 2 } : { color: hex(st.fill || th.accent) } });
            if (e.shape === 'line') opt.y = box.y + box.h / 2;
            if (e.shape === 'soft') opt.rectRadius = Math.min(0.16, box.h / 2);
            if (e.html && e.shape !== 'line') s.addText(runsFromHtml(e.html, { fontSize: Math.round((st.fs || 18) * 0.75), color: hex(st.col || '#ffffff'), fontFace: fontName(th.font) }), Object.assign({ shape: shp, align: 'center', valign: 'middle' }, opt));
            else s.addShape(shp, opt);
          } else if (e.type === 'table') {
            var rows = (e.rows || []).map(function(r, ri){ return r.map(function(c){ return { text: String(c), options: ri === 0 ? { bold: true, color: 'FFFFFF', fill: { color: hex(th.accent) } } : { color: hex(th.ink) } }; }); });
            if (rows.length) s.addTable(rows, Object.assign({}, box, { fontSize: Math.round((st.fs || 16) * 0.75), fontFace: fontName(th.font), border: { type: 'solid', pt: 0.75, color: 'AAAAAA' }, autoPage: false }));
          } else if (e.type === 'chart' && e.spec && e.spec.series && e.spec.series.length) {
            var sp = e.spec, type = { bar: pp.ChartType.bar, line: pp.ChartType.line, pie: pp.ChartType.pie, scatter: pp.ChartType.scatter }[sp.type] || pp.ChartType.bar;
            var data = sp.type === 'scatter' ? [{ name: 'X', values: (sp.labels || []).map(Number) }].concat(sp.series) : sp.series.map(function(x){ return { name: x.name, labels: sp.labels, values: x.values }; });
            s.addChart(type, data, Object.assign({}, box, { showTitle: !!sp.title, title: sp.title || '', showLegend: sp.series.length > 1 || sp.type === 'pie', legendPos: 'b', chartColors: ['1E90FF', 'F59E0B', '10B981', '8B5CF6', 'EF4444'], barDir: 'col', catAxisLabelColor: hex(th.sub), valAxisLabelColor: hex(th.sub) }));
          } else if (e.type === 'eq') s.addText(LW.mathText(e.eq), Object.assign({}, box, { fontSize: Math.round((st.fs || 34) * 0.75), italic: true, fontFace: 'Cambria Math', align: 'center', valign: 'middle', color: hex(st.col || th.ink) }));
          else if (e.type === 'icon') { var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="' + (st.col || th.accent) + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (LW.P[e.icon] || '') + '</svg>'; var png = await svgPng(svg, 240, 240); if (png) s.addImage(Object.assign({ data: png }, box)); }
          else if (e.type === 'video' && e.src) s.addText('Video: ' + e.src, Object.assign({}, box, { fontSize: 12, color: hex(th.sub), hyperlink: { url: e.src } }));
        } catch (err) { console.warn('pptx element', err); }
      }
      var notes = (smap.get('notes') || '') + (smap.get('presenter') ? '\n\nPresented by ' + smap.get('presenter') : '');
      if (notes.trim()) s.addNotes(notes.trim());
      var tr = smap.get('transition'); if (tr && tr !== 'none') s.transition = { type: tr === 'slide' ? 'push' : tr === 'zoom' ? 'zoom' : 'fade' };
    }
    var blob = await pp.write({ outputType: 'blob' });
    return { blob: blob, name: LW.safeName(ctx.file.title, 'pptx') };
  }
  function svgPng(svg, w, h){ return new Promise(function(res){ var im = new Image(), u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); im.onload = function(){ var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); res(c.toDataURL('image/png')); }; im.onerror = function(){ res(null); }; im.src = u; }); }
  function printSlides(withNotes){
    var css = '.pg{width:277mm;height:156mm;position:relative;overflow:hidden;page-break-after:always;margin:0 auto}.pg .in{position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;transform:scale(' + (277 / 25.4 * 96 / W) + ')}.nt{font:11pt Arial,sans-serif;margin:4mm 0 8mm;white-space:pre-wrap}' + CSS.replace(/#lw-root /g, '');
    var html = ids().map(function(id){ return '<div class="pg"><div class="in">' + slideHTML(id) + '</div></div>' + (withNotes && sl(id).get('notes') ? '<div class="nt">' + esc(sl(id).get('notes')) + '</div>' : ''); }).join('');
    LW.printHTML('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@600&display=swap">' + html, { title: ctx.file.title, landscape: true, margin: '10mm', css: css.replace(/Gendy/g, 'Gabarito') });
  }

  /* ---------- tools ---------- */
  function T(id, icon, label, run, on, extra){ return Object.assign({ id: id, icon: icon, label: label, run: run, on: on }, extra || {}); }
  var fsSel = { id: 'p-fs', kind: 'select', label: 'Size', w: 80, options: [['', 'Size'], ['14', '14'], ['18', '18'], ['22', '22'], ['28', '28'], ['36', '36'], ['44', '44'], ['54', '54'], ['72', '72'], ['96', '96']], value: function(){ return String(styleOf().fs || ''); }, set: function(v){ setStyle('fs', v ? +v : null); } };
  var fontSel = { id: 'p-font', kind: 'select', font: true, themeLabel: 'Theme font', label: 'Font', w: 140, options: [], value: function(){ return styleOf().font || ''; }, set: function(v){ setStyle('font', v); } };
  var items = {
    newsl: T('p-new', 'newsl', 'New slide', function(b){ addSlideMenu(b); }), layout: T('p-layout', 'layout', 'Layout', function(b){ layoutMenu(b); }),
    undo: T('p-undo', 'undo', 'Undo', function(){ um.undo(); }), redo: T('p-redo', 'redo', 'Redo', function(){ um.redo(); }),
    b: T('p-b', 'bold', 'Bold', function(){ textCmd('bold', 'b'); }, function(){ return !!styleOf().b; }), i: T('p-i', 'ital', 'Italic', function(){ textCmd('italic', 'i'); }, function(){ return !!styleOf().i; }), u: T('p-u', 'under', 'Underline', function(){ textCmd('underline', 'u'); }, function(){ return !!styleOf().u; }),
    col: T('p-col', 'color', 'Text colour', function(b){ textColor(b); }, null, { tint: function(){ return styleOf().col; } }), fill: T('p-fill', 'fill', 'Shape fill', function(b){ fillColor(b); }),
    al: T('p-al', 'al', 'Align left', function(){ setStyle('al', null); }, function(){ return !styleOf().al; }), ac: T('p-ac', 'ac', 'Centre', function(){ setStyle('al', 'center'); }, function(){ return styleOf().al === 'center'; }), ar: T('p-ar', 'ar', 'Align right', function(){ setStyle('al', 'right'); }, function(){ return styleOf().al === 'right'; }),
    bul: T('p-bul', 'bul', 'Bullets', bullets), big: T('p-big', 'grow', 'Increase font size', function(){ fontSize(4); }), small: T('p-small', 'shrink', 'Decrease font size', function(){ fontSize(-4); }),
    text: T('p-text', 'text', 'Text box', addText), img: T('p-img', 'img', 'Picture', addImage), shape: T('p-shape', 'shape', 'Shapes', function(b){ shapeMenu(b); }), icon: T('p-icon', 'icons', 'Icons', iconPicker),
    table: T('p-table', 'table', 'Table', addTable), chart: T('p-chart', 'chart', 'Chart', addChart), diagram: T('p-diagram', 'diagram', 'Diagram', addDiagram), video: T('p-video', 'video', 'Video', addVideo), eq: T('p-eq', 'eq', 'Equation', addEq),
    theme: T('p-theme', 'theme', 'Themes', function(b){ themeMenu(b); }), bg: T('p-bg', 'bg', 'Background', function(b){ bgMenu(b); }),
    trans: T('p-trans', 'trans', 'Transitions', function(b){ transMenu(b); }, function(){ return !!sl().get('transition') && sl().get('transition') !== 'none'; }), anim: T('p-anim', 'anim', 'Animations', function(b){ animMenu(b); }, function(){ var e = selected(); return !!(e && e.anim); }),
    front: T('p-front', 'front', 'Bring to front', function(){ arrange('front'); }, null, { small: true }), back: T('p-back', 'back', 'Send to back', function(){ arrange('back'); }, null, { small: true }),
    aL: T('p-al2', 'alL', 'Align left', function(){ arrange('left'); }, null, { small: true }), aC: T('p-ac2', 'alC', 'Align centre', function(){ arrange('center'); arrange('middle'); }, null, { small: true }), aR: T('p-ar2', 'alR', 'Align right', function(){ arrange('right'); }, null, { small: true }),
    dup: T('p-dup', 'dup', 'Duplicate', dupEl, null, { small: true }), del: T('p-del', 'trash', 'Delete', delEl, null, { small: true }),
    fit: T('p-fit', 'fit', 'Fit picture', function(){ var e = selected(); if (!e || e.type !== 'image') { LW.toast('Tap a picture first'); return; } setStyle('fit', styleOf().fit === 'contain' ? null : 'contain'); }, null, { small: true }),
    poll: T('p-poll', 'poll', 'Live poll', function(){ if (!LW.can('edit')) { LW.noEdit(); return; } LW.more().then(function(){ LW.pollStart(null); }); }),
    notes: T('p-notes', 'notes', 'Speaker notes', notesSheet), pres: T('p-pres', 'who', 'Who presents', presenterDialog),
    play: T('p-play', 'play', 'From beginning', function(){ present(true); }), playHere: T('p-playh', 'present', 'From current slide', function(){ present(false); }),
    rehearse: T('p-reh', 'rehearse', 'Rehearse', function(){ present(true); setTimeout(function(){ var r = document.querySelector('.sd-pres'); if (r) { r.classList.add('sd-presenter'); window.dispatchEvent(new Event('resize')); } }, 60); }),
    hist: T('p-hist', 'hist', 'Version history', function(){ LW.openChanges(); }, null, { keys: 'changes' }), cmt: T('p-cmt', 'cmt', 'Note for the group', function(){ notesSheet(); })
  };
  // these leave the phone's tools panel open, so several can be tapped in a row
  ['b','i','u','big','small','al','ac','ar','bul'].forEach(function(k){ items[k].keepOpen = true; });

  /* ---------- the module ---------- */
  var mod = {
    side: true, right: true, defaultTab: 'Home',
    init: function(d){ var a = d.getArray('slides'), m = d.getMap('meta'); m.set('theme', 'stittch'); m.set('face', 'Inter'); var id = 'first'; d.getMap('sl:' + id).set('layout', 'title'); var em2 = d.getMap('el:' + id); layoutEls('title').forEach(function(e, i){ e.z = i + 1; em2.set('t' + i, e); }); a.push([id]); },
    present: function(){ present(false); },
    mount: function(c){
      ctx = c; ydoc = c.ydoc; Y = c.Y; addCss();
      slides = ydoc.getArray('slides'); meta = ydoc.getMap('meta');
      if (!slides.length && LW.can('edit')) ydoc.transact(function(){ mod.init(ydoc); }, LOCAL);
      // an open poll brings up a vote card for everyone following along
      var polls = ydoc.getMap('polls'), checkPolls = function(){ var open = false; polls.forEach(function(p){ if (p && p.open) open = true; }); if (open) LW.more().then(function(){ LW.pollWatch(); }); };
      polls.observe(checkPolls); setTimeout(checkPolls, 600);
      cur = ids()[0]; selEl = null; editingEl = null;
      var scope = [slides, meta]; ids().forEach(function(id){ scope.push(sl(id), em(id)); });
      um = new Y.UndoManager(scope, { trackedOrigins: new Set([LOCAL]), captureTimeout: 500 });
      c.body.innerHTML = '<div class="sd-main"><div class="sd-stagewrap"><div class="sd-host"><div class="sd-stage"></div></div></div><div class="sd-notes"><b>Speaker notes</b><span data-who style="font-size:12px;color:var(--lw-sub)"></span><textarea placeholder="What you will say on this slide"></textarea></div><div class="sd-strip lw-mob"></div></div>';
      if (c.side) c.side.classList.add('sd-thumbs');
      var ta = c.body.querySelector('.sd-notes textarea'); ta.addEventListener('input', function(){ saveNotes(ta.value); }); ta.addEventListener('blur', function(){ saveNotes(ta.value, true); });
      wireStage();
      ydoc.on('afterTransaction', c._at = function(t){ var any = false; t.changed.forEach(function(){ any = true; }); if (!any) return; if (t.origin !== LOCAL) ids().forEach(function(id){ try { um.addToScope([sl(id), em(id)]); } catch (e) {} }); drawAll(); });
      c.aw.on('change', c._aw = function(){ markRemote(); clearTimeout(c._awT); c._awT = setTimeout(renderThumbs, 200); });
      fit(); drawAll(); setAw();
      setTimeout(fit, 60);
    },
    finish: function(){ stopEdit(); },
    destroy: function(){ try { ctx.ydoc.off('afterTransaction', ctx._at); ctx.aw.off('change', ctx._aw); document.removeEventListener('keydown', ctx._keys); ctx._unwire && ctx._unwire(); um && um.destroy(); if (presenting) presenting.remove(); } catch (e) {} presenting = null; ctx = null; },
    resize: function(){ fit(); renderThumbs(); },
    tabs: function(){
      return [
        { name: 'Home', groups: [
          { name: 'Undo', desk: true, small: true, items: [items.undo, items.redo] },
          { name: 'Slides', items: [items.newsl, items.layout, items.notes, items.playHere] },
          { name: 'Font', rows: [[fontSel, fsSel, items.big, items.small], [items.b, items.i, items.u, items.col]] },
          { name: 'Paragraph', rows: [[items.bul, items.al, items.ac, items.ar]] },
          { name: 'Arrange', small: true, named: true, items: [items.front, items.back, items.fill, items.fit, items.aL, items.aC, items.aR, items.dup, items.del] }
        ] },
        { name: 'Insert', groups: [
          { name: 'Insert', items: [items.newsl, items.text, items.img, items.shape, items.table, items.chart, items.diagram, items.icon, items.video, items.eq] }
        ] },
        { name: 'Design', groups: [
          { name: 'Design', items: [items.theme, items.bg, items.layout] }
        ] },
        { name: 'Transitions', groups: [{ name: 'Between slides', items: [items.trans] }, { name: 'On the slide', items: [items.anim] }] },
        { name: 'Slide show', groups: [
          { name: 'Start the show', items: [items.play, items.playHere, items.rehearse] },
          { name: 'Set up', items: [items.pres, items.notes, items.poll] }
        ] },
        { name: 'Review', groups: [{ name: 'Review', items: [items.hist, items.notes] }] }
      ];
    },
    quick: function(){ return [items.undo, items.redo, items.newsl, items.text, items.img, items.shape, items.chart, items.table, items.theme, items.trans, items.anim, items.notes]; },
    statusbar: function(){ if (!ctx) return ''; return '<span>Slide ' + idx() + ' of ' + ids().length + '</span>'; },
    statusRight: function(){ return 'Theme: ' + theme().name; },
    exports: function(){ return [
      { id: 'pptx', icon: 'slide', label: 'PowerPoint (.pptx)', run: toPptx },
      { id: 'pdf', icon: 'pdf', label: 'PDF', sub: 'Opens print, then choose Save as PDF', printOnly: true, run: function(){ printSlides(false); return null; } },
      { id: 'pdfn', icon: 'notes', label: 'PDF with speaker notes', printOnly: true, run: function(){ printSlides(true); return null; } }
    ]; },
    toJSON: function(){ var out = { meta: meta.toJSON(), slides: [] }; ids().forEach(function(id){ out.slides.push({ id: id, s: sl(id).toJSON(), els: em(id).toJSON() }); }); return out; },
    fromJSON: function(j){
      tx(function(){
        ids().forEach(function(id){ [sl(id), em(id)].forEach(function(m){ Array.from(m.keys()).forEach(function(k){ m.delete(k); }); }); });
        slides.delete(0, slides.length);
        Object.keys(j.meta || {}).forEach(function(k){ meta.set(k, j.meta[k]); });
        (j.slides || []).forEach(function(s){ Object.keys(s.s || {}).forEach(function(k){ sl(s.id).set(k, s.s[k]); }); Object.keys(s.els || {}).forEach(function(k){ em(s.id).set(k, s.els[k]); }); });
        slides.push((j.slides || []).map(function(s){ return s.id; }));
      });
      cur = ids()[0]; selEl = null; drawAll();
    },
    hasSelection: function(){ return !!selEl; },
    aiContext: function(){ return ids().map(function(id, i){ return 'Slide ' + (i + 1) + ':\n' + els(id).filter(function(e){ return e.type === 'text' || (e.type === 'shape' && e.html); }).map(function(e){ return textOf(e.html); }).filter(Boolean).join('\n') + (sl(id).get('notes') ? '\nNotes: ' + sl(id).get('notes') : ''); }).join('\n\n') + '\n\nThe current slide is slide ' + idx() + '.'; },
    aiActions: function(){ return [
      { label: 'Draft speaker notes for this slide', prompt: 'Write short speaker notes for the current slide, in the first person, about 60 to 90 words.', hint: 'Give only the notes.' },
      { label: 'Turn it into bullet points', prompt: 'Rewrite the current slide as 3 to 5 short bullet points, one per line, without bullet symbols.', hint: 'Give only the lines.' },
      { label: 'Suggest the next slide', prompt: 'Suggest a title and 3 points for the next slide that follows on logically.' },
      { label: 'Plan the whole presentation', prompt: 'Suggest a 6 to 8 slide outline for this group presentation, with a title for each slide and who could present which part.' },
      { label: 'Check it for mistakes', prompt: 'Point out spelling mistakes, unclear points or missing sources in the slides.' }
    ]; },
    aiInsert: function(text){
      var lines = String(text).split('\n').map(function(l){ return l.replace(/^[-•*\d.)\s]+/, '').trim(); }).filter(Boolean);
      var looksNotes = lines.length <= 3 && text.length > 160;
      if (looksNotes) { var prev = sl().get('notes') || ''; tx(function(){ sl().set('notes', (prev ? prev + '\n\n' : '') + text.trim()); }); LW.toast('Added to the speaker notes'); renderNotes(); return; }
      addEl({ type: 'text', role: 'body', x: 80, y: 140, w: 800, h: 340, html: '<ul>' + lines.map(function(l){ return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' }, 'text from Festus');
    },
    refreshExtra: function(){}
  };
  LW.kinds.slides = mod;
})();
