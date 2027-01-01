/* Stittch live document: a Word-style editor everyone in a chat edits together.
   Text and formatting merge live through Yjs (y-quill); comments, sources, footnotes and page
   settings live in shared Yjs maps so they update for everyone too. */
(function(){
  'use strict';
  var LW = window.LW, I = LW.icon, esc = LW.esc;
  var Q = window.LWV.Quill, Delta = Q.import('delta');
  var taskT = null, lastTasks = null, wordAcc = 0, wordT = null, stats = null;
  var ctx, quill, yt, meta, cmts, refs, fns, binding, lastRange = null, paintFmt = null, zoom = 100, sidebarOn = true, refreshT = null, footT = null, outlineT = null;

  var FONTS = [['', 'Default'], ['Times New Roman', 'Times New Roman'], ['Georgia', 'Georgia'], ['Arial', 'Arial'], ['Calibri', 'Calibri'], ['Cambria', 'Cambria'], ['Inter', 'Inter'], ['Courier New', 'Courier New'], ['Gendy', 'Gendy']];
  var SIZES = ['8pt','9pt','10pt','10.5pt','11pt','12pt','14pt','16pt','18pt','20pt','22pt','24pt','26pt','28pt','36pt','48pt','72pt'];
  function stepSize(d){ var base = meta.get('face') === 'Inter' ? 11 : 12, cur = parseFloat(fmt().size) || base, list = SIZES.map(parseFloat), next = cur; if (d > 0) next = list.find(function(x){ return x > cur; }) || cur; else { var lo = list.filter(function(x){ return x < cur; }); next = lo.length ? lo[lo.length - 1] : cur; } setFmt('size', next === base ? false : next + 'pt'); }
  var COLORS = ['#111111','#4b5563','#9ca3af','#dc2626','#ea580c','#d97706','#16a34a','#0d9488','#1e90ff','#2563eb','#7c3aed','#db2777'];
  var HILITES = ['#fef08a','#bbf7d0','#bfdbfe','#fbcfe8','#fed7aa','#e9d5ff','#e5e7eb'];
  var MARGINS = { narrow: 48, normal: 96, wide: 144 };

  /* ---------- formats ---------- */
  (function register(){
    if (Q._lwDoc) return; Q._lwDoc = true;
    var Pm = Q.import('parchment'), Scope = Pm.Scope;
    var Font = Q.import('attributors/style/font'); Font.whitelist = null; Q.register(Font, true);
    var Size = Q.import('attributors/style/size'); Size.whitelist = null; Q.register(Size, true);
    Q.register(Q.import('attributors/style/align'), true);
    Q.register(new Pm.StyleAttributor('lh', 'line-height', { scope: Scope.BLOCK }), true);
    ['lwins', 'lwdel', 'lwcm', 'lwcite'].forEach(function(n){ Q.register(new Pm.Attributor(n, 'data-' + n, { scope: Scope.INLINE }), true); });
    ['lwasu', 'lwasn', 'lwhint'].forEach(function(n){ Q.register(new Pm.Attributor(n, 'data-' + n, { scope: Scope.BLOCK }), true); });
    var Embed = Q.import('blots/embed'), BlockEmbed = Q.import('blots/block/embed');
    class MathBlot extends Embed {
      static create(v){ var n = super.create(v); n.setAttribute('data-src', String(v || '')); n.innerHTML = LW.mathHTML(v); return n; }
      static value(n){ return n.getAttribute('data-src') || ''; }
    }
    MathBlot.blotName = 'lwmath'; MathBlot.tagName = 'SPAN'; MathBlot.className = 'lw-math';
    class FnBlot extends Embed {
      static create(v){ var n = super.create(v); n.setAttribute('data-fn', String(v || '')); return n; }
      static value(n){ return n.getAttribute('data-fn') || ''; }
    }
    FnBlot.blotName = 'lwfn'; FnBlot.tagName = 'SUP'; FnBlot.className = 'lw-fn';
    class BreakBlot extends BlockEmbed { static create(){ var n = super.create(); n.setAttribute('contenteditable', 'false'); return n; } static value(){ return true; } }
    BreakBlot.blotName = 'lwbreak'; BreakBlot.tagName = 'DIV'; BreakBlot.className = 'lw-pb';
    class RuleBlot extends BlockEmbed { static value(){ return true; } }
    RuleBlot.blotName = 'lwhr'; RuleBlot.tagName = 'HR'; RuleBlot.className = 'lw-hr';
    class ChartBlot extends BlockEmbed {
      static create(v){ var n = super.create(); n.setAttribute('contenteditable', 'false'); var spec = typeof v === 'string' ? safeJSON(v) : v; n.setAttribute('data-spec', JSON.stringify(spec || {})); n.innerHTML = LW.chartSVG(spec || {}, 560, 300, document.body.classList.contains('dark-mode')); return n; }
      static value(n){ return safeJSON(n.getAttribute('data-spec')) || {}; }
    }
    ChartBlot.blotName = 'lwchart'; ChartBlot.tagName = 'DIV'; ChartBlot.className = 'lw-chart';
    Q.register({ 'formats/lwmath': MathBlot, 'formats/lwfn': FnBlot, 'formats/lwbreak': BreakBlot, 'formats/lwhr': RuleBlot, 'formats/lwchart': ChartBlot }, true);
  })();
  function safeJSON(s){ try { return JSON.parse(s); } catch (e) { return null; } }

  var CSS = '#lw-root .lw-docwrap{flex:1;overflow:auto;padding:22px 0 60px;display:flex;flex-direction:column;align-items:center;-webkit-overflow-scrolling:touch}' +
    '#lw-root .lw-ruler{height:16px;margin-bottom:6px;border-bottom:1px solid var(--lw-line2);font-size:9px;color:var(--lw-mute);display:flex;justify-content:space-between;flex-shrink:0}' +
    '#lw-root .lw-page{background:var(--lw-page);color:var(--lw-pageink);box-shadow:var(--lw-shadow);position:relative;flex-shrink:0;min-height:1000px}' +
    '#lw-root .lw-page .ql-editor{padding:0;font-family:"Times New Roman",Georgia,serif;font-size:12pt;line-height:1.6;min-height:860px;overflow:visible;color:var(--lw-pageink);caret-color:var(--lw-blue)}' +
    '#lw-root .lw-page .ql-editor.ql-blank::before{left:0;right:0;color:var(--lw-mute);font-style:normal}' +
    '#lw-root .lw-page .lw-typing .ql-editor.ql-blank::before{content:none!important}' +
    '#lw-root .ql-container{font-size:inherit;height:auto}' +
    '#lw-root .ql-editor h1,#lw-root .ql-editor h2,#lw-root .ql-editor h3{font-family:Gendy,Montserrat,sans-serif;font-weight:400;color:var(--lw-ink);margin:.6em 0 .25em}' +
    '#lw-root .ql-editor h1{font-size:1.9em}#lw-root .ql-editor h2{font-size:1.45em}#lw-root .ql-editor h3{font-size:1.2em}' +
    /* new files are written in Inter; files made before keep the look they had */
    '#lw-root .lw-page.lw-inter .ql-editor{font-family:Inter,Arial,sans-serif;font-size:11pt;line-height:1.6}' +
    '#lw-root .lw-page.lw-inter .ql-editor :is(h1,h2,h3){font-family:Inter,Arial,sans-serif;font-weight:600;letter-spacing:-.01em;line-height:1.3}' +
    '#lw-root .lw-page.lw-inter .ql-editor h1{font-size:16pt;margin:1.5em 0 .45em}#lw-root .lw-page.lw-inter .ql-editor h2{font-size:12.5pt;margin:1.25em 0 .3em}#lw-root .lw-page.lw-inter .ql-editor h3{font-size:11pt;margin:1.1em 0 .25em}#lw-root .lw-page.lw-inter .ql-editor>:first-child{margin-top:0}' +
    '#lw-root .lw-page.lw-inter .ql-editor p{margin:0 0 .55em}#lw-root .lw-page.lw-inter .ql-editor table{margin:.7em 0 1em;font-size:10pt}#lw-root .lw-page.lw-inter .ql-editor td{padding:8px 10px;word-break:normal;overflow-wrap:break-word}#lw-root .lw-page.lw-inter .ql-editor table{table-layout:auto}@media (max-width:1099px){#lw-root .lw-page.lw-inter .ql-editor td{padding:7px 7px}}' +
    /* grey hints: shown only while the line is empty */
    '#lw-root .ql-editor [data-lwhint]:has(>br){display:flow-root}' +
    '#lw-root .ql-editor li[data-lwhint][data-lwasn]:has(>br){position:relative;padding-right:96px}#lw-root .ql-editor li[data-lwhint][data-lwasn]:has(>br)::after{position:absolute;right:0;top:3px}#lw-root .lw-page.lw-inter .ql-editor strong{color:var(--lw-ink)}#lw-root .lw-page.lw-inter .ql-editor li{margin-bottom:.3em}' +
    '#lw-root .ql-editor [data-lwhint]:has(>br)::before{content:attr(data-lwhint);float:left;width:100%;margin-right:-100%;color:var(--lw-mute);pointer-events:none}' +
    '#lw-root .ql-editor p{margin:0 0 .35em}#lw-root .ql-editor blockquote{border-left:3px solid var(--lw-line2);padding-left:14px;color:var(--lw-sub);font-style:italic;margin:.4em 0}' +
    '#lw-root .ql-editor img{max-width:100%;border-radius:4px;cursor:pointer}#lw-root .ql-editor a{color:#1e90ff}' +
    '#lw-root .ql-editor table{border-collapse:collapse;width:100%;margin:.5em 0;font-family:Inter,Arial,sans-serif;font-size:.9em}#lw-root .ql-editor td{border:1px solid var(--lw-line2);padding:6px 8px;min-width:40px;vertical-align:top}' +
    '#lw-root .ql-editor [data-lwins]{color:#16a34a;text-decoration:underline;text-decoration-color:#16a34a}#lw-root .ql-editor [data-lwdel]{color:#dc2626;text-decoration:line-through}' +
    '#lw-root .ql-editor [data-lwcm]{background:rgba(245,158,11,.22);border-bottom:2px solid rgba(245,158,11,.6);cursor:pointer}' +
    '#lw-root .ql-editor [data-lwcite]{color:#1e90ff}body.dark-mode #lw-root .ql-editor [data-lwcite]{color:#6cb6ff}' +
    '#lw-root .ql-editor{counter-reset:lwfn}#lw-root .ql-editor .lw-fn{counter-increment:lwfn;color:#1e90ff;cursor:pointer;font-family:Inter,Arial,sans-serif;font-size:.7em}#lw-root .ql-editor .lw-fn>span::after{content:counter(lwfn)}' +
    '#lw-root .ql-editor .lw-math{padding:0 2px;cursor:pointer}' +
    '#lw-root .ql-editor .lw-pb{border-top:1px dashed var(--lw-line2);margin:18px 0;height:0;position:relative}#lw-root .ql-editor .lw-pb::after{content:"Page break";position:absolute;left:50%;top:-8px;transform:translateX(-50%);background:var(--lw-page);padding:0 8px;font:600 10px Inter,sans-serif;color:var(--lw-mute)}' +
    '#lw-root .ql-editor .lw-hr{border:0;border-top:1px solid var(--lw-line2);margin:14px 0}' +
    '#lw-root .ql-editor .lw-chart{height:300px;margin:10px 0;border:1px solid var(--lw-line);border-radius:12px;padding:6px;cursor:pointer;background:var(--lw-page)}' +
    '#lw-root .ql-editor li[data-list=checked]>.ql-ui,#lw-root .ql-editor li[data-list=unchecked]>.ql-ui{color:#1e90ff}' +
    '#lw-root .lw-foot{border-top:1px solid var(--lw-line2);margin-top:30px;padding-top:10px;font-size:.82em;color:var(--lw-sub)}#lw-root .lw-foot div{margin:3px 0;cursor:pointer}' +
    '#lw-root .lw-nav{font-size:13px;color:var(--lw-txt);padding:7px 10px;border-radius:10px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lw-root .lw-nav:hover{background:var(--lw-surf)}#lw-root .lw-nav.h2{padding-left:20px}#lw-root .lw-nav.h3{padding-left:30px;color:var(--lw-sub)}' +
    '#lw-root .ql-cursor-name{font:700 10px Inter,sans-serif}#lw-root .ql-cursor-flag{border-radius:5px 5px 5px 0 !important}' +
    '@media (max-width:1099px){#lw-root .lw-docwrap{padding:0}#lw-root .lw-page{width:100% !important;box-shadow:none;padding:18px 18px 80px !important;min-height:100%}#lw-root .lw-ruler{display:none}#lw-root .lw-page .ql-editor{min-height:60vh}}';

  function addCss(){ if (document.getElementById('lw-doc-css')) return; var s = document.createElement('style'); s.id = 'lw-doc-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- helpers ---------- */
  function sel(){ var r = quill.getSelection(); if (r) lastRange = r; return r || lastRange || { index: Math.max(0, quill.getLength() - 1), length: 0 }; }
  function fmt(){ try { var r = quill.getSelection() || lastRange; return r ? quill.getFormat(r) : {}; } catch (e) { return {}; } }
  // On a phone with the tools panel open, selected text is formatted in place, so the keyboard does not jump up over the panel
  function inPanel(){ return !LW.isDesk() && !!document.querySelector('.lw-tools') && !!(lastRange && lastRange.length); }
  function toggle(name, val){ var f = fmt(); if (inPanel()) { quill.formatText(lastRange.index, lastRange.length, name, f[name] === (val || true) ? false : (val || true), 'user'); return; } quill.focus(); if (lastRange) quill.setSelection(lastRange, 'silent'); quill.format(name, f[name] === (val || true) ? false : (val || true), 'user'); }
  function setFmt(name, v){ if (inPanel()) { quill.formatText(lastRange.index, lastRange.length, name, v || false, 'user'); return; } quill.focus(); if (lastRange) quill.setSelection(lastRange, 'silent'); quill.format(name, v || false, 'user'); }
  function lineFmt(name, v){ var r = sel(); quill.formatLine(r.index, Math.max(1, r.length), name, v || false, 'user'); }
  function insertEmbedAt(type, val){ var r = sel(); quill.insertEmbed(r.index, type, val, 'user'); quill.setSelection(r.index + 1, 0, 'user'); }
  function dark(){ return document.body.classList.contains('dark-mode'); }
  function uid(){ return LW.uid8() + LW.uid8(); }
  /* Phone keyboards hold a word back until it is finished, so the editor still thinks the page is empty while you type it.
     The grey words go with the very first letter, and come back if everything is taken out again. */
  function hideHints(q){
    var root = q.root, box = root.parentNode, st = document.createElement('style'); (box.parentNode || box).insertBefore(st, box);
    var look = function(){
      if (!root.isConnected) return; box.classList.toggle('lw-typing', !!root.textContent.replace(/[\u200b\ufeff]/g, '').trim());
      var s = document.getSelection(), n = s && s.anchorNode, line = n && root.contains(n) ? (n.nodeType === 1 ? n : n.parentNode) : null, css = '';
      line = line && line.closest ? line.closest('[data-lwhint]') : null;
      if (line && root.contains(line) && line.textContent.replace(/[\u200b\ufeff]/g, '').trim()) { var path = [], e = line; while (e && e !== root) { path.unshift('>:nth-child(' + (Array.prototype.indexOf.call(e.parentNode.children, e) + 1) + ')'); e = e.parentNode; } css = '#lw-root .lw-page .lw-ed .ql-editor' + path.join('') + '::before{content:none!important}'; }
      if (st.textContent !== css) st.textContent = css;
    };
    ['input', 'compositionstart', 'compositionupdate', 'compositionend', 'keyup'].forEach(function(n){ root.addEventListener(n, function(){ look(); setTimeout(look, 0); }); });
    q.on('text-change', look);
  }
  function words(){ var t = quill.getText().trim(); return t ? t.split(/\s+/).filter(Boolean).length : 0; }
  function sectionAt(index){
    try { var line = quill.getLine(index)[0]; while (line) { var f = line.formats && line.formats(); if (f && f.header) return line.domNode.textContent.trim().slice(0, 70); line = line.prev; } } catch (e) {}
    return '';
  }

  /* ---------- swatches popover ---------- */
  function swatches(anchor, list, onPick){
    var desk = LW.isDesk();
    var html = '<div style="display:grid;grid-template-columns:repeat(6,30px);gap:8px;padding:8px">' + list.map(function(c){ return '<button data-c="' + c + '" style="width:30px;height:30px;border-radius:10px;background:' + c + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)"></button>'; }).join('') + '</div><button data-c="" style="margin:2px 8px 8px;font-size:12.5px;color:var(--lw-sub)">No colour</button>';
    if (!desk) {
      var s = LW.sheet({ title: 'Pick a colour', html: html });
      s.body.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = function(){ s.close(); onPick(b.dataset.c); }; });
      return;
    }
    var m = document.createElement('div'); m.className = 'lw-menu'; m.innerHTML = html; document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(); m.style.left = Math.min(window.innerWidth - m.offsetWidth - 10, r.left) + 'px'; m.style.top = (r.bottom + 6) + 'px';
    var away = function(e){ if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', away, true); } };
    setTimeout(function(){ document.addEventListener('mousedown', away, true); }, 0);
    m.querySelectorAll('[data-c]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){ m.remove(); document.removeEventListener('mousedown', away, true); onPick(b.dataset.c); }; });
  }

  /* ---------- track changes ---------- */
  function onUserChange(delta, old){
    if (!meta.get('track')) return;
    var tag = ctx.me.uid + '|' + ctx.me.name.replace(/\|/g, ' ');
    var fix = new Delta(), oldIdx = 0, changed = false, cursorAt = null;
    delta.ops.forEach(function(op){
      if (op.retain != null) {
        var n = typeof op.retain === 'number' ? op.retain : 1;
        fix.retain(n); oldIdx += n;
      } else if (op.insert != null) {
        var len = typeof op.insert === 'string' ? op.insert.length : 1;
        if (!(op.attributes && op.attributes.lwins)) { fix.retain(len, { lwins: tag, lwdel: null }); changed = true; } else fix.retain(len);
        cursorAt = null;
      } else if (op.delete) {
        var gone = old.slice(oldIdx, oldIdx + op.delete);
        gone.ops.forEach(function(g){
          var mine = g.attributes && g.attributes.lwins && String(g.attributes.lwins).indexOf(ctx.me.uid + '|') === 0;
          if (mine) return; // your own tracked addition simply disappears
          var a = Object.assign({}, g.attributes || {}); if (!a.lwdel) a.lwdel = tag; delete a.lwins;
          fix.insert(g.insert, a); changed = true;
        });
        oldIdx += op.delete;
      }
    });
    if (!changed) return;
    var r = quill.getSelection();
    quill.updateContents(fix, 'api');
    if (r) { var keep = r.index; quill.setSelection(keep, 0, 'silent'); }
  }
  function trackedRuns(){
    var out = [], idx = 0;
    quill.getContents().ops.forEach(function(op){
      var len = typeof op.insert === 'string' ? op.insert.length : 1, a = op.attributes || {};
      var kind = a.lwins ? 'ins' : a.lwdel ? 'del' : null;
      if (kind) {
        var tag = a.lwins || a.lwdel, last = out[out.length - 1];
        if (last && last.kind === kind && last.tag === tag && last.index + last.length === idx && typeof op.insert === 'string' && !last.embed) { last.length += len; last.text += op.insert; }
        else out.push({ kind: kind, tag: tag, index: idx, length: len, text: typeof op.insert === 'string' ? op.insert : embedName(op.insert), embed: typeof op.insert !== 'string' });
      }
      idx += len;
    });
    return out;
  }
  function embedName(o){ o = o || {}; return o.image ? '[a picture]' : o.lwmath != null ? '[an equation]' : o.lwfn != null ? '[a footnote]' : o.lwchart ? '[a chart]' : o.lwbreak ? '[a page break]' : o.lwhr ? '[a divider]' : '[an item]'; }
  function settle(run, accept){
    var keep = (run.kind === 'ins') === accept;
    if (keep) quill.formatText(run.index, run.length, run.kind === 'ins' ? 'lwins' : 'lwdel', false, 'api');
    else quill.deleteText(run.index, run.length, 'api');
  }
  function settleAll(accept){
    var runs = trackedRuns(); if (!runs.length) { LW.toast('There are no tracked changes'); return; }
    for (var i = runs.length - 1; i >= 0; i--) settle(runs[i], accept);
    LW.logChange('track', accept ? 'accepted all tracked changes' : 'rejected all tracked changes', null, runs.length);
    renderRight();
  }

  /* ---------- tasks, words written ---------- */
  function afterTyping(delta, old){
    var idx = 0, words = 0;
    delta.ops.forEach(function(op){
      if (op.retain != null) { idx += typeof op.retain === 'number' ? op.retain : 1; return; }
      if (typeof op.insert === 'string') {
        var t = op.insert;
        if (t.length > 1) words += (t.match(/\S+/g) || []).length;
        else if (/\s/.test(t) && idx > 0) { var prev = quill.getText(idx - 1, 1); if (prev && /\S/.test(prev)) words += 1; }
        // "[] " at the start of a line turns it into a task
        if (t === ' ') { var line = quill.getLine(idx); if (line && line[0]) { var start = quill.getIndex(line[0]); if (idx - start === 2 && quill.getText(start, 3) === '[] ') { setTimeout(function(){ quill.deleteText(start, 3, 'user'); quill.formatLine(start, 1, 'list', 'unchecked', 'user'); }, 0); } } }
        idx += t.length;
      } else if (op.insert != null) idx += 1;
    });
    if (words > 0) { wordAcc += words; clearTimeout(wordT); wordT = setTimeout(flushWords, 8000); }
  }
  function flushWords(){
    if (!wordAcc || !stats || !LW.can('comment')) return;
    var me = ctx.me.uid, cur = stats.get(me) || { w: 0 };
    stats.set(me, { w: (cur.w || 0) + wordAcc, n: ctx.me.name });
    wordAcc = 0;
  }
  // Enter copies the line's settings to the new line; a hint belongs to one line only
  function dropHints(delta){
    if (!delta.ops.some(function(o){ return typeof o.insert === 'string' && o.insert.indexOf('\n') >= 0; })) return;
    var at = 0; delta.ops.forEach(function(o){ if (o.retain) at += typeof o.retain === 'number' ? o.retain : 1; else if (typeof o.insert === 'string') at += o.insert.length; else if (o.insert) at++; });
    var l = quill.getLine(Math.min(at, quill.getLength() - 1))[0], p = l && l.prev;
    if (!l || !l.formats || !l.formats().lwhint) return;
    if (p && p.formats && p.formats().lwhint === l.formats().lwhint) setTimeout(function(){ quill.formatLine(quill.getIndex(l), 1, 'lwhint', false, 'user'); }, 0);
  }
  function countTasks(){
    if (!quill || !LW.can('comment')) return;
    var all = quill.root.querySelectorAll('li[data-list=checked],li[data-list=unchecked]'), done = quill.root.querySelectorAll('li[data-list=checked]').length;
    var key = done + '/' + all.length;
    if (lastTasks === null) { lastTasks = key; if (ctx.file.tasks_total === all.length && ctx.file.tasks_done === done) return; }
    else if (key === lastTasks) return;
    lastTasks = key;
    ctx.file.tasks_done = done; ctx.file.tasks_total = all.length;
    try { LW.sb().from('live_files').update({ tasks_done: done, tasks_total: all.length }).eq('id', ctx.file.id).then(function(){ LW.forgetCard && LW.forgetCard(ctx.file.id); }); } catch (e) {}
  }

  /* ---------- comments ---------- */
  function addComment(){
    var r = sel();
    if (!LW.can('comment')) { LW.noEdit(); return; }
    if (!r.length) { LW.toast('Select some text to comment on'); return; }
    var quote = quill.getText(r.index, r.length).slice(0, 200);
    LW.more().then(function(){ return LW.mentionForm('Comment', 'Your comment', 'Add the source for this? Type @ to tag someone', quote); }).then(function(v){
      if (!v || !v.t.trim()) return;
      var id = uid();
      cmts.set(id, { id: id, uid: ctx.me.uid, name: ctx.me.name, text: v.t.trim().slice(0, 2000), quote: quote, at: Date.now(), resolved: false, replies: [] });
      quill.formatText(r.index, r.length, 'lwcm', id, LW.can('edit') ? 'user' : 'api');
      LW.logChange('cm' + id, 'commented', v.t.trim(), 1);
      LW.notifyMentions(v.mentions, { what: 'comment', text: v.t.trim(), commentId: id });
      if (!LW.isDesk()) openComments();
    });
  }
  function commentRange(id){
    var idx = 0, start = -1, end = -1;
    quill.getContents().ops.forEach(function(op){ var len = typeof op.insert === 'string' ? op.insert.length : 1; if (op.attributes && op.attributes.lwcm === id) { if (start < 0) start = idx; end = idx + len; } idx += len; });
    return start < 0 ? null : { index: start, length: end - start };
  }
  function resolveComment(id){
    var c = cmts.get(id); if (!c) return;
    var r = commentRange(id); if (r) quill.formatText(r.index, r.length, 'lwcm', false, 'api');
    cmts.set(id, Object.assign({}, c, { resolved: true }));
    LW.logChange('cmr' + id, 'resolved a comment', c.text, 1);
  }
  function replyComment(id){
    var c = cmts.get(id); if (!c) return;
    LW.more().then(function(){ return LW.mentionForm('Reply', 'Reply to ' + (c.uid === ctx.me.uid ? 'your comment' : c.name.split(' ')[0]), 'Type @ to tag someone'); }).then(function(v){
      if (!v || !v.t.trim()) return;
      var cur = cmts.get(id) || c;
      cmts.set(id, Object.assign({}, cur, { replies: (cur.replies || []).concat([{ uid: ctx.me.uid, name: ctx.me.name, text: v.t.trim().slice(0, 2000), at: Date.now() }]) }));
      LW.logChange('cm' + id, 'replied to a comment', v.t.trim(), 1);
      var tag = (v.mentions || []).slice(); if (c.uid !== ctx.me.uid && tag.indexOf(c.uid) < 0) tag.push(c.uid);
      LW.notifyMentions(tag, { what: 'reply', text: v.t.trim(), commentId: id, toAuthor: c.uid });
    });
  }
  function jumpTo(r){ if (!r) return; quill.setSelection(r.index, r.length, 'user'); try { var b = quill.getBounds(r.index); var wrap = ctx.body.querySelector('.lw-docwrap'); if (b && wrap) wrap.scrollTop += b.top - wrap.clientHeight / 3; } catch (e) {} }
  function commentsHTML(){
    var list = []; cmts.forEach(function(c){ if (c && !c.resolved) list.push(c); });
    var order = {}; quill.root.querySelectorAll('[data-lwcm]').forEach(function(n, i){ var id = n.getAttribute('data-lwcm'); if (order[id] == null) order[id] = i; });
    list.sort(function(a, b){ return (order[a.id] == null ? 1e9 : order[a.id]) - (order[b.id] == null ? 1e9 : order[b.id]); });
    var runs = trackedRuns();
    var h = '';
    list.forEach(function(c){
      h += '<div class="lw-card" data-cm="' + c.id + '"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' + LW.avHTML({ uid: c.uid, name: c.name }, 'margin:0;width:24px;height:24px;font-size:9.5px') + '<b style="font-size:13px">' + esc(c.uid === ctx.me.uid ? 'You' : c.name) + '</b><span style="color:var(--lw-mute);font-size:11px;margin-left:auto">' + esc(LW.ago(c.at)) + '</span></div>' +
        (c.quote ? '<div style="font-size:11.5px;color:var(--lw-mute);margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">"' + esc(c.quote) + '"</div>' : '') +
        '<div style="font-size:13px;line-height:1.45">' + esc(c.text) + '</div>' +
        (c.replies || []).map(function(r){ return '<div style="margin-top:8px;padding-left:10px;border-left:2px solid var(--lw-line2);font-size:12.5px"><b>' + esc(r.uid === ctx.me.uid ? 'You' : r.name) + '</b> ' + esc(r.text) + '</div>'; }).join('') +
        '<div style="margin-top:8px;display:flex;gap:16px;font-size:12.5px;font-weight:600;color:var(--lw-onink)"><button data-reply="' + c.id + '">Reply</button><button data-resolve="' + c.id + '">Resolve</button></div></div>';
    });
    runs.slice(0, 40).forEach(function(r, i){
      var p = String(r.tag).split('|'), who = p[0] === ctx.me.uid ? 'You' : (p[1] || 'Someone');
      h += '<div class="lw-card soft"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' + LW.avHTML({ uid: p[0], name: p[1] }, 'margin:0;width:24px;height:24px;font-size:9.5px') + '<b style="font-size:13px">' + esc(who) + '</b><span style="font-size:12.5px;color:var(--lw-sub)">' + (r.kind === 'ins' ? 'added' : 'deleted') + '</span></div>' +
        '<div style="font-size:13px;' + (r.kind === 'ins' ? 'color:#16a34a' : 'color:#dc2626;text-decoration:line-through') + '">' + esc(r.text.slice(0, 160)) + '</div>' +
        '<div style="margin-top:8px;display:flex;gap:8px"><button class="lw-btn p" style="padding:6px 12px;font-size:12px" data-acc="' + i + '">Accept</button><button class="lw-btn g" style="padding:6px 12px;font-size:12px" data-rej="' + i + '">Reject</button></div></div>';
    });
    return { html: h || '<div class="lw-empty">No comments. Select text and tap Comment to start one.</div>', runs: runs };
  }
  function wireComments(box, runs){
    box.querySelectorAll('[data-reply]').forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); replyComment(b.dataset.reply); }; });
    box.querySelectorAll('[data-resolve]').forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); resolveComment(b.dataset.resolve); }; });
    box.querySelectorAll('[data-cm]').forEach(function(c){ c.onclick = function(){ jumpTo(commentRange(c.dataset.cm)); }; });
    box.querySelectorAll('[data-acc]').forEach(function(b){ b.onclick = function(){ var r = runs[+b.dataset.acc]; settle(r, true); LW.logChange('track', 'accepted a tracked change', r.text.slice(0, 120), 1); }; });
    box.querySelectorAll('[data-rej]').forEach(function(b){ b.onclick = function(){ var r = runs[+b.dataset.rej]; settle(r, false); LW.logChange('track', 'rejected a tracked change', r.text.slice(0, 120), 1); }; });
  }
  function openComments(){
    var s = LW.sheet({ title: 'Comments and changes', html: '' });
    var draw = function(){ if (s.closed) return; var c = commentsHTML(); s.body.innerHTML = c.html; wireComments(s.body, c.runs); };
    draw(); var obs = function(){ draw(); }; cmts.observe(obs);
    var t = function(){ clearTimeout(t._t); t._t = setTimeout(draw, 300); }; quill.on('text-change', t);
    var oc = s.close; s.close = function(){ cmts.unobserve(obs); quill.off('text-change', t); oc(); };
  }

  /* ---------- references, citations, footnotes ---------- */
  function citeText(r){
    var st = meta.get('citeStyle') || 'APA', a = surname(r.author);
    if (st === 'MLA') return '(' + a + ')';
    if (st === 'Harvard') return '(' + a + ' ' + (r.year || 'n.d.') + ')';
    return '(' + a + ', ' + (r.year || 'n.d.') + ')';
  }
  function surname(a){ a = String(a || 'Unknown').trim(); if (/,/.test(a)) return a.split(',')[0].trim(); if (/\b(and|&)\b/.test(a)) { var p = a.split(/\s+(?:and|&)\s+/); return surname(p[0]) + ' and ' + surname(p[1]); } var w = a.split(/\s+/); return w.length > 2 && /^(the|world|bank|ministry|government|bank of)$/i.test(w[0]) ? a : (w.length > 1 && /^[A-Z][a-z]+$/.test(w[w.length - 1]) && !/(Bank|Fund|Organization|Organisation|Service|Ministry)/.test(a) ? w[w.length - 1] : a); }
  function bibText(r){
    var st = meta.get('citeStyle') || 'APA';
    var A = r.author || 'Unknown', Y2 = r.year || 'n.d.', T = r.title || '', S2 = r.source || '', U = r.url || '';
    if (st === 'MLA') return A + '. ' + T + '. ' + (S2 ? S2 + ', ' : '') + Y2 + '.' + (U ? ' ' + U : '');
    if (st === 'Harvard') return A + ' (' + Y2 + ') ' + T + '. ' + (S2 ? S2 + '. ' : '') + (U ? 'Available at: ' + U : '');
    return A + ' (' + Y2 + '). ' + T + '. ' + (S2 ? S2 + '. ' : '') + U;
  }
  function refList(){ var l = []; refs.forEach(function(r){ if (r) l.push(r); }); l.sort(function(a, b){ return String(a.author).localeCompare(String(b.author)); }); return l; }
  async function sourceForm(init){
    init = init || {};
    var v = await LW.form(init.id ? 'Edit source' : 'Add a source', [
      { name: 'author', label: 'Author or organisation', value: init.author || '', placeholder: 'World Bank' },
      { name: 'year', label: 'Year', value: init.year || '', placeholder: '2025' },
      { name: 'title', label: 'Title', value: init.title || '', placeholder: 'Ghana Economic Update' },
      { name: 'source', label: 'Publisher, journal or website', value: init.source || '' },
      { name: 'url', label: 'Link (optional)', value: init.url || '', placeholder: 'https://' }
    ], init.id ? 'Save' : 'Add');
    if (!v || !(v.author.trim() || v.title.trim())) return null;
    var r = { id: init.id || uid(), author: v.author.trim().slice(0, 200), year: v.year.trim().slice(0, 12), title: v.title.trim().slice(0, 300), source: v.source.trim().slice(0, 200), url: /^https?:\/\//.test(v.url.trim()) ? v.url.trim().slice(0, 400) : '' };
    refs.set(r.id, r);
    LW.logChange('ref' + r.id, init.id ? 'edited a source' : 'added a source', bibText(r), 2);
    return r;
  }
  async function insertCitation(){
    var list = refList();
    var pick = async function(r){ if (!r) return; var at = sel(); var t = citeText(r); quill.insertText(at.index, t, { lwcite: r.id }, 'user'); quill.setSelection(at.index + t.length, 0, 'silent'); quill.format('lwcite', false, 'silent'); LW.logChange('cite', 'added a citation', t, 2); };
    if (!list.length) return pick(await sourceForm());
    var s = LW.sheet({ title: 'Insert citation', html: '<div class="lw-list">' + list.map(function(r, i){ return '<button class="lw-li" data-i="' + i + '"><span class="lw-li-ic">' + I('cite', 20) + '</span><span style="flex:1;min-width:0">' + esc(citeText(r)) + '<small>' + esc(r.title || '') + '</small></span></button>'; }).join('') + '</div><div class="lw-actions" style="justify-content:flex-start"><button class="lw-btn o" data-new>' + I('plus', 15) + ' New source</button></div>' });
    s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ s.close(); pick(list[+b.dataset.i]); }; });
    s.body.querySelector('[data-new]').onclick = async function(){ s.close(); pick(await sourceForm()); };
  }
  // The place just under a heading that is already in the document (a template has References and Contents waiting)
  function underHeading(re){
    var at = null; quill.getLines().forEach(function(l){ var f = (l.formats && l.formats()) || {}; if (f.header && re.test(l.domNode.textContent.trim())) at = quill.getIndex(l) + l.length(); });
    return at;
  }
  function insertBibliography(){
    var list = refList(); if (!list.length) { LW.toast('Add a source first'); return; }
    var ready = underHeading(/^(references|bibliography|works cited)$/i), at = ready == null ? sel().index : ready, d = new Delta().retain(at);
    if (ready == null) d.insert('References').insert('\n', { header: 2 });
    list.forEach(function(r){ d.insert(bibText(r)).insert('\n'); });
    quill.updateContents(d, 'user');
    LW.logChange('bib', 'added the references list', list.length + ' sources', list.length);
  }
  async function insertFootnote(){
    var v = await LW.form('Footnote', [{ name: 't', label: 'Footnote text', type: 'textarea', placeholder: 'Bank of Ghana, Monetary Policy Report, March 2023.' }], 'Add');
    if (!v || !v.t.trim()) return;
    var id = uid(); fns.set(id, v.t.trim().slice(0, 1000));
    var r = sel(); quill.insertEmbed(r.index + r.length, 'lwfn', id, 'user'); quill.setSelection(r.index + r.length + 1, 0, 'silent');
    LW.logChange('fn', 'added a footnote', v.t.trim(), 2);
  }
  function footnoteOrder(){ var ids = []; quill.root.querySelectorAll('.lw-fn').forEach(function(n){ ids.push(n.getAttribute('data-fn')); }); return ids; }
  function renderFootnotes(){
    var box = ctx.body.querySelector('.lw-foot'); if (!box) return;
    var ids = footnoteOrder();
    box.style.display = ids.length ? '' : 'none';
    box.innerHTML = ids.length ? '<div style="font-weight:600;cursor:default;margin-bottom:4px">Footnotes</div>' + ids.map(function(id, i){ return '<div data-fn="' + esc(id) + '"><sup>' + (i + 1) + '</sup> ' + esc(fns.get(id) || '') + '</div>'; }).join('') : '';
    box.querySelectorAll('[data-fn]').forEach(function(d){ d.onclick = function(){ editFootnote(d.dataset.fn); }; });
  }
  async function editFootnote(id){ var v = await LW.form('Edit footnote', [{ name: 't', label: 'Footnote text', type: 'textarea', value: fns.get(id) || '' }], 'Save'); if (v) { fns.set(id, v.t.trim().slice(0, 1000)); LW.logChange('fn', 'edited a footnote', v.t.trim(), 1); } }
  function insertContents(){
    var heads = [];
    quill.getLines().forEach(function(l){ var f = (l.formats && l.formats()) || {}; if (f.header) heads.push({ t: l.domNode.textContent.trim(), h: f.header }); });
    if (!heads.length) { LW.toast('Add some headings first. Use Heading 1 or 2 from Styles.'); return; }
    var ready = underHeading(/^(contents|table of contents)$/i), at = ready == null ? sel().index : ready, d = new Delta().retain(at);
    if (ready == null) d.insert('Contents').insert('\n', { header: 2 });
    heads.forEach(function(h){ if (h.t && !/^(contents|table of contents)$/i.test(h.t)) d.insert(h.t).insert('\n', h.h > 1 ? { indent: h.h - 1 } : {}); });
    quill.updateContents(d, 'user');
    LW.logChange('toc', 'added a contents list', null, 2);
  }

  /* ---------- other insert tools ---------- */
  async function insertImage(){ var url = await LW.pickImageUrl(); if (!url) return; insertEmbedAt('image', url); LW.logChange('img', 'added a picture', null, 5); }
  async function insertChart(){ var spec = await LW.chartDialog(); if (!spec) return; insertEmbedAt('lwchart', spec); LW.logChange('chart', 'added a chart', spec.title || null, 5); }
  async function insertEquation(){ var e = await LW.equationDialog(); if (!e) return; insertEmbedAt('lwmath', e); LW.logChange('eq', 'added an equation', LW.mathText(e), 3); }
  async function insertTable(){
    var v = await LW.form('Insert table', [{ name: 'r', label: 'Rows', type: 'number', value: 3 }, { name: 'c', label: 'Columns', type: 'number', value: 3 }], 'Insert');
    if (!v) return;
    var r = Math.max(1, Math.min(30, parseInt(v.r) || 3)), c = Math.max(1, Math.min(10, parseInt(v.c) || 3));
    quill.focus(); if (lastRange) quill.setSelection(lastRange, 'silent');
    try { quill.getModule('table').insertTable(r, c); LW.logChange('table', 'added a table', r + ' by ' + c, 4); } catch (e) { LW.toast("A table can't go there"); }
  }
  function tableOp(op){ try { quill.focus(); if (lastRange) quill.setSelection(lastRange, 'silent'); quill.getModule('table')[op](); } catch (e) { LW.toast('Put the cursor inside a table first'); } }
  async function insertLink(){
    var r = sel(), f = fmt();
    var v = await LW.form('Link', [{ name: 'u', label: 'Web address', value: f.link || '', placeholder: 'https://' }].concat(r.length ? [] : [{ name: 't', label: 'Text to show', value: '' }]), 'Save');
    if (!v) return;
    var u = v.u.trim(); if (u && !/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
    if (r.length) quill.formatText(r.index, r.length, 'link', u || false, 'user');
    else if (u) { var t = (v.t || '').trim() || u; quill.insertText(r.index, t, { link: u }, 'user'); quill.setSelection(r.index + t.length, 0, 'silent'); }
  }
  function insertSymbol(){
    var syms = '≈ ≤ ≥ ≠ ± × ÷ ∞ ∑ ∏ √ ∫ ∂ Δ π α β γ δ ε θ λ μ σ φ ω → ← ↑ ↓ ⇒ ° ‰ ₵ $ € £ ¥ © ® ™ § ¶ • … – — “ ” ‘ ’'.split(' ');
    var s = LW.sheet({ title: 'Symbol', html: '<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:6px">' + syms.map(function(x){ return '<button class="lw-t" style="min-height:44px;font-size:19px;padding:6px" data-s="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' });
    s.body.querySelectorAll('[data-s]').forEach(function(b){ b.onclick = function(){ s.close(); var r = sel(); quill.insertText(r.index, b.dataset.s, 'user'); quill.setSelection(r.index + b.dataset.s.length, 0, 'silent'); }; });
  }
  function findReplace(){
    var s = LW.sheet({ title: 'Find and replace', html: '<label class="lw-field">Find<input data-f></label><label class="lw-field">Replace with<input data-r></label><div style="font-size:12px;color:var(--lw-sub);margin:0 2px 10px" data-n></div><div class="lw-actions"><button class="lw-btn g" data-next>Find next</button><button class="lw-btn g" data-one>Replace</button><button class="lw-btn p" data-all>Replace all</button></div>' });
    var f = s.body.querySelector('[data-f]'), rp = s.body.querySelector('[data-r]'), n = s.body.querySelector('[data-n]'), from = 0;
    var hits = function(){ var q = f.value; if (!q) return []; var t = quill.getText().toLowerCase(), out = [], i = 0, ql = q.toLowerCase(); while ((i = t.indexOf(ql, i)) >= 0) { out.push(i); i += ql.length; } return out; };
    f.oninput = function(){ var h = hits(); n.textContent = f.value ? (h.length ? h.length + (h.length === 1 ? ' match' : ' matches') : 'No matches') : ''; from = 0; };
    s.body.querySelector('[data-next]').onclick = function(){ var h = hits(); if (!h.length) return; var i = h.find(function(x){ return x >= from; }); if (i == null) i = h[0]; jumpTo({ index: i, length: f.value.length }); from = i + 1; };
    s.body.querySelector('[data-one]').onclick = function(){ var r = quill.getSelection() || lastRange; if (r && r.length && quill.getText(r.index, r.length).toLowerCase() === f.value.toLowerCase()) { var a = quill.getFormat(r.index, 1); quill.deleteText(r.index, r.length, 'user'); quill.insertText(r.index, rp.value, a, 'user'); } s.body.querySelector('[data-next]').click(); };
    s.body.querySelector('[data-all]').onclick = function(){ var h = hits(); if (!h.length) return; for (var k = h.length - 1; k >= 0; k--) { var a = quill.getFormat(h[k], 1); quill.deleteText(h[k], f.value.length, 'user'); quill.insertText(h[k], rp.value, a, 'user'); } LW.toast(h.length + ' replaced'); f.oninput(); };
    setTimeout(function(){ f.focus(); }, 60);
  }
  function wordCount(){
    var t = quill.getText(), w = words(), target = +meta.get('target') || 0;
    var s = LW.sheet({ title: 'Word count', html: '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">' +
      [['Words', w], ['Characters', t.replace(/\n$/, '').length], ['Paragraphs', t.split(/\n+/).filter(function(x){ return x.trim(); }).length], ['Reading time', Math.max(1, Math.round(w / 220)) + ' min']].map(function(x){ return '<div class="lw-card soft" style="margin:0"><div style="color:var(--lw-sub);font-size:11.5px">' + x[0] + '</div><div class="lw-g" style="font-size:22px;color:var(--lw-ink)">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      '<label class="lw-field">Word target for the group<input type="number" data-t value="' + (target || '') + '" placeholder="2000"></label><div class="lw-actions"><button class="lw-btn p" data-s>Save</button></div>' });
    s.body.querySelector('[data-s]').onclick = function(){ meta.set('target', Math.max(0, parseInt(s.body.querySelector('[data-t]').value) || 0)); s.close(); };
  }

  /* ---------- page ---------- */
  function applyPage(){
    var page = ctx.body.querySelector('.lw-page'); if (!page) return;
    var orient = meta.get('orient') || 'portrait', size = meta.get('size') || 'A4', m = MARGINS[meta.get('margins') || 'normal'];
    var w = size === 'Letter' ? 816 : 794, h = size === 'Letter' ? 1056 : 1123; if (orient === 'landscape') { var t = w; w = h; h = t; }
    if (LW.isDesk()) { page.style.width = w + 'px'; page.style.padding = Math.round(m * 0.8) + 'px ' + m + 'px'; page.style.minHeight = h + 'px'; page.style.zoom = (zoom / 100); var ru = ctx.body.querySelector('.lw-ruler'); if (ru) { ru.style.width = w + 'px'; ru.style.padding = '0 ' + m + 'px'; ru.style.zoom = zoom / 100; } }
    page.classList.toggle('lw-inter', meta.get('face') === 'Inter');
    var ed = quill.root; ed.style.columnCount = meta.get('cols') === 2 ? 2 : ''; ed.style.columnGap = '32px';
    ed.spellcheck = meta.get('spell') !== false;
  }
  function renderSide(){
    if (!ctx || !ctx.side) return;
    var heads = [];
    quill.getLines().forEach(function(l){ var f = (l.formats && l.formats()) || {}; if (f.header) heads.push({ t: l.domNode.textContent.trim(), h: f.header, l: l }); });
    var w = words(), target = +meta.get('target') || 0;
    ctx.side.innerHTML = '<h5>Outline</h5>' + (heads.length ? heads.map(function(h, i){ return '<div class="lw-nav h' + h.h + '" data-h="' + i + '">' + esc(h.t || 'Untitled heading') + '</div>'; }).join('') : '<div style="font-size:12.5px;color:var(--lw-sub);line-height:1.5">Headings you add show here. Use Heading 1 and Heading 2 under Styles.</div>') +
      '<h5 style="margin-top:24px">Word count</h5><div style="font-size:13px;color:var(--lw-txt);line-height:1.8">' + w.toLocaleString() + (w === 1 ? ' word' : ' words') + (target ? '<br><span style="color:var(--lw-sub)">' + Math.round(w / target * 100) + '% of your ' + target.toLocaleString() + ' word target</span>' : '<br><button style="color:var(--lw-onink);font-weight:600;font-size:12.5px" data-target>Set a word target</button>') + '</div>' +
      (target ? '<div style="height:6px;border-radius:3px;background:var(--lw-line);margin-top:8px;overflow:hidden"><div style="width:' + Math.min(100, w / target * 100) + '%;height:100%;background:#1e90ff;border-radius:3px"></div></div>' : '');
    ctx.side.querySelectorAll('[data-h]').forEach(function(d){ d.onclick = function(){ var h = heads[+d.dataset.h]; jumpTo({ index: quill.getIndex(h.l), length: 0 }); }; });
    var t = ctx.side.querySelector('[data-target]'); if (t) t.onclick = wordCount;
  }
  function renderRight(){
    if (!ctx || !ctx.rp) return;
    var c = commentsHTML(), list = refList(), st = meta.get('citeStyle') || 'APA';
    ctx.rp.innerHTML = '<h5>Comments and changes' + (meta.get('track') ? '<span class="lw-pill on" style="font-size:10.5px;padding:3px 8px">Tracking</span>' : '') + '</h5>' + c.html +
      '<h5 style="margin-top:20px">References <select class="lw-dd" data-style style="height:28px;font-size:12px">' + ['APA', 'Harvard', 'MLA'].map(function(x){ return '<option' + (x === st ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></h5>' +
      (list.length ? list.map(function(r){ return '<div style="font-size:12px;color:var(--lw-txt);line-height:1.55;margin-bottom:8px;cursor:pointer" data-ref="' + r.id + '">' + esc(bibText(r)) + '</div>'; }).join('') : '<div style="font-size:12.5px;color:var(--lw-sub)">No sources yet</div>') +
      '<div style="display:flex;gap:14px;margin-top:6px;font-size:12.5px;font-weight:600;color:var(--lw-onink)"><button data-add>+ Add source</button><button data-cite>Cite</button></div>';
    wireComments(ctx.rp, c.runs);
    ctx.rp.querySelector('[data-style]').onchange = function(e){ meta.set('citeStyle', e.target.value); };
    ctx.rp.querySelector('[data-add]').onclick = function(){ sourceForm(); };
    ctx.rp.querySelector('[data-cite]').onclick = insertCitation;
    ctx.rp.querySelectorAll('[data-ref]').forEach(function(d){ d.onclick = function(){ sourceForm(refs.get(d.dataset.ref)); }; });
  }
  function openReferences(){
    var s = LW.sheet({ title: 'References', html: '' });
    var draw = function(){
      var list = refList(), st = meta.get('citeStyle') || 'APA';
      s.body.innerHTML = '<label class="lw-field">Citation style<select data-style>' + ['APA', 'Harvard', 'MLA'].map(function(x){ return '<option' + (x === st ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
        (list.length ? '<div class="lw-list">' + list.map(function(r){ return '<button class="lw-li" data-ref="' + r.id + '"><span style="flex:1;font-size:13px;line-height:1.5">' + esc(bibText(r)) + '</span></button>'; }).join('') + '</div>' : '<div class="lw-empty">No sources yet</div>') +
        '<div class="lw-actions" style="justify-content:flex-start"><button class="lw-btn o" data-add>' + I('plus', 15) + ' Add source</button><button class="lw-btn g" data-cite>' + I('cite', 15) + ' Cite</button><button class="lw-btn g" data-bib>' + I('toc', 15) + ' Add references list</button></div>';
      s.body.querySelector('[data-style]').onchange = function(e){ meta.set('citeStyle', e.target.value); };
      s.body.querySelector('[data-add]').onclick = function(){ sourceForm(); };
      s.body.querySelector('[data-cite]').onclick = function(){ s.close(); insertCitation(); };
      s.body.querySelector('[data-bib]').onclick = function(){ s.close(); insertBibliography(); };
      s.body.querySelectorAll('[data-ref]').forEach(function(d){ d.onclick = function(){ sourceForm(refs.get(d.dataset.ref)); }; });
    };
    draw(); var o = function(){ if (!s.closed) draw(); }; refs.observe(o); meta.observe(o);
    var oc = s.close; s.close = function(){ refs.unobserve(o); meta.unobserve(o); oc(); };
  }

  /* ---------- tools ---------- */
  function T(id, icon, label, run, on, extra){ return Object.assign({ id: id, icon: icon, label: label, run: run, on: on }, extra || {}); }
  var styleList = [['', 'Normal', 'font-size:13px'], ['1', 'Heading 1', 'font-family:Gendy;font-size:17px'], ['2', 'Heading 2', 'font-family:Gendy;font-size:14px'], ['3', 'Heading 3', 'font-family:Gendy;font-size:12.5px'], ['q', 'Quote', 'font-style:italic;font-size:13px']];
  function curStyle(){ var f = fmt(); return f.blockquote ? 'q' : f.header ? String(f.header) : ''; }
  function setStyle(v){ var r = sel(); quill.formatLine(r.index, Math.max(1, r.length), { header: v === 'q' || !v ? false : +v, blockquote: v === 'q' }, 'user'); }
  // Cut, copy and paste, for people who look for them in the toolbar
  function clipCmd(cut){
    if (!lastRange || !lastRange.length) { LW.toast('Select some text first'); return; }
    quill.focus(); quill.setSelection(lastRange, 'silent');
    var ok = false; try { ok = document.execCommand(cut && LW.can('edit') ? 'cut' : 'copy'); } catch (e) {}
    LW.toast(ok ? (cut ? 'Cut' : 'Copied') : 'Hold the text, then choose ' + (cut ? 'Cut' : 'Copy'));
  }
  async function pasteCmd(){
    if (!LW.can('edit')) { LW.noEdit(); return; }
    var r = sel(), html = '', text = '';
    try {
      if (navigator.clipboard.read) { var its = await navigator.clipboard.read(); for (var i = 0; i < its.length; i++) { if (its[i].types.indexOf('text/html') >= 0) html = await (await its[i].getType('text/html')).text(); else if (its[i].types.indexOf('text/plain') >= 0) text = await (await its[i].getType('text/plain')).text(); } }
      else text = await navigator.clipboard.readText();
    } catch (e) { try { text = await navigator.clipboard.readText(); } catch (e2) {} }
    if (!html && !text) { LW.toast('Hold on the page, then choose Paste'); return; }
    if (r.length) quill.deleteText(r.index, r.length, 'user');
    var n = quill.getLength();
    if (html) quill.clipboard.dangerouslyPasteHTML(r.index, html, 'user'); else quill.insertText(r.index, text, 'user');
    quill.setSelection(r.index + Math.max(0, quill.getLength() - n), 0, 'silent');
  }
  // Phones have no side panel, so the headings open in a sheet: tap one to jump to it
  function headingsSheet(){
    var heads = []; quill.getLines().forEach(function(l){ var f = (l.formats && l.formats()) || {}; if (f.header) heads.push({ t: l.domNode.textContent.trim(), h: f.header, l: l }); });
    var s = LW.sheet({ title: 'Headings', html: heads.length ? '<div class="lw-list">' + heads.map(function(h, i){ return '<button class="lw-li" data-h="' + i + '" style="padding-left:' + (8 + (h.h - 1) * 18) + 'px"><span style="flex:1">' + esc(h.t || 'Untitled heading') + '</span></button>'; }).join('') + '</div>' : '<div class="lw-empty">Headings you add show here. Use Heading 1 and Heading 2 under Styles.</div>' });
    s.body.querySelectorAll('[data-h]').forEach(function(b){ b.onclick = function(){ var h = heads[+b.dataset.h]; s.close(); jumpTo({ index: quill.getIndex(h.l), length: 0 }); }; });
  }
  var items = {
    cut: T('d-cut', 'cut', 'Cut', function(){ clipCmd(true); }), copy: T('d-copy', 'copy', 'Copy', function(){ clipCmd(false); }), paste: T('d-paste', 'paste', 'Paste', pasteCmd),
    undo: T('d-undo', 'undo', 'Undo', function(){ quill.history.undo(); }),
    redo: T('d-redo', 'redo', 'Redo', function(){ quill.history.redo(); }, null, { small: true }),
    paint: T('d-paint', 'paint', 'Format painter', function(){ if (paintFmt) { paintFmt = null; return; } paintFmt = fmt(); LW.toast('Now select the text to format'); }, function(){ return !!paintFmt; }, { keys: 'copy formatting' }),
    font: { id: 'd-font', kind: 'select', font: true, label: 'Font', options: [], w: 150, value: function(){ return fmt().font || ''; }, set: function(v){ setFmt('font', v); } },
    grow: T('d-grow', 'grow', 'Increase font size', function(){ stepSize(1); }, null, { small: true, keys: 'bigger text' }),
    shrink: T('d-shrink', 'shrink', 'Decrease font size', function(){ stepSize(-1); }, null, { small: true, keys: 'smaller text' }),
    size: { id: 'd-size', kind: 'select', label: 'Size', get options(){ return [['', meta && meta.get('face') === 'Inter' ? '11' : '12']].concat(SIZES.map(function(s){ return [s, s.replace('pt', '')]; })); }, w: 70, value: function(){ return fmt().size || ''; }, set: function(v){ setFmt('size', v); } },
    bold: T('d-b', 'bold', 'Bold', function(){ toggle('bold'); }, function(){ return !!fmt().bold; }),
    ital: T('d-i', 'ital', 'Italic', function(){ toggle('italic'); }, function(){ return !!fmt().italic; }),
    under: T('d-u', 'under', 'Underline', function(){ toggle('underline'); }, function(){ return !!fmt().underline; }),
    strike: T('d-s', 'strike', 'Strikethrough', function(){ toggle('strike'); }, function(){ return !!fmt().strike; }),
    sub: T('d-sub', 'sub', 'Subscript', function(){ toggle('script', 'sub'); }, function(){ return fmt().script === 'sub'; }),
    sup: T('d-sup', 'sup', 'Superscript', function(){ toggle('script', 'super'); }, function(){ return fmt().script === 'super'; }),
    color: T('d-color', 'color', 'Text colour', function(b){ swatches(b, COLORS, function(c){ setFmt('color', c); }); }, null, { tint: function(){ return fmt().color; } }),
    hl: T('d-hl', 'hl', 'Highlight', function(b){ swatches(b, HILITES, function(c){ setFmt('background', c); }); }, null, { tint: function(){ return fmt().background; } }),
    clear: T('d-clear', 'clear', 'Clear formatting', function(){ var r = sel(); quill.removeFormat(r.index, r.length, 'user'); }),
    bul: T('d-bul', 'bul', 'Bullets', function(){ lineFmt('list', fmt().list === 'bullet' ? false : 'bullet'); }, function(){ return fmt().list === 'bullet'; }),
    num: T('d-num', 'num', 'Numbering', function(){ lineFmt('list', fmt().list === 'ordered' ? false : 'ordered'); }, function(){ return fmt().list === 'ordered'; }),
    check: T('d-chk', 'check', 'Checklist', function(){ var l = fmt().list; lineFmt('list', l === 'checked' || l === 'unchecked' ? false : 'unchecked'); }, function(){ var l = fmt().list; return l === 'checked' || l === 'unchecked'; }),
    outdent: T('d-out', 'outdent', 'Decrease indent', function(){ lineFmt('indent', '-1'); }),
    indent: T('d-in', 'indent', 'Increase indent', function(){ lineFmt('indent', '+1'); }),
    al: T('d-al', 'al', 'Align left', function(){ lineFmt('align', false); }, function(){ return !fmt().align; }),
    ac: T('d-ac', 'ac', 'Centre', function(){ lineFmt('align', 'center'); }, function(){ return fmt().align === 'center'; }),
    ar: T('d-ar', 'ar', 'Align right', function(){ lineFmt('align', 'right'); }, function(){ return fmt().align === 'right'; }),
    aj: T('d-aj', 'aj', 'Justify', function(){ lineFmt('align', 'justify'); }, function(){ return fmt().align === 'justify'; }),
    spacing: T('d-sp', 'spacing', 'Line spacing', function(b){ LW.menu(Object.assign(b, { title: 'Line spacing', forceMenu: false }), ['1', '1.15', '1.5', '2', '2.5'].map(function(v){ return { icon: fmt().lh === v ? 'ok' : 'spacing', label: v, run: function(){ lineFmt('lh', v === '1.6' ? false : v); } }; })); }),
    styles: { id: 'd-styles', kind: 'html', label: 'Styles', children: function(){ return styleList.map(function(s){ return items['d-sty-' + (s[0] || 'n')]; }); }, html: function(){ var cur = curStyle(); return '<div style="display:flex;gap:6px">' + styleList.map(function(s){ return '<button class="lw-sty' + (s[0] === cur ? ' on' : '') + '" data-lw-run="d-sty-' + (s[0] || 'n') + '"><b style="' + s[2] + '">Aa</b>' + s[1] + '</button>'; }).join('') + '</div>'; }, mobileHtml: function(){ var cur = curStyle(); return '<div class="lw-styg">' + styleList.map(function(s){ return '<button class="lw-s sty-' + (s[0] || 'n') + (s[0] === cur ? ' on' : '') + '" data-lw-run="d-sty-' + (s[0] || 'n') + '">' + s[1] + '</button>'; }).join('') + '</div>'; } },
    find: T('d-find', 'find', 'Find and replace', findReplace),
    assign: T('d-assign', 'task', 'Assign task', function(){ if (!LW.can('edit')) { LW.noEdit(); return; } LW.more().then(function(){ LW.assignTask(quill, sel()); }); }),
    voice: T('d-voice', 'mic', 'Voice typing', function(){ if (!LW.can('edit')) { LW.noEdit(); return; } LW.more().then(function(){ LW.voiceType(quill); }); }),
    table: T('d-table', 'table', 'Table', insertTable),
    img: T('d-img', 'img', 'Picture', insertImage),
    chart: T('d-chart', 'chart', 'Chart', insertChart),
    eq: T('d-eq', 'eq', 'Equation', insertEquation),
    link: T('d-link', 'link', 'Link', insertLink, function(){ return !!fmt().link; }),
    sym: T('d-sym', 'sym', 'Symbol', insertSymbol),
    brk: T('d-brk', 'brk', 'Page break', function(){ insertEmbedAt('lwbreak', true); }),
    hr: T('d-hr', 'hr', 'Divider', function(){ insertEmbedAt('lwhr', true); }),
    rowA: T('d-rowa', 'rowabove', 'Row above', function(){ tableOp('insertRowAbove'); }),
    colL: T('d-coll', 'colleft', 'Column left', function(){ tableOp('insertColumnLeft'); }),
    delCol: T('d-delc', 'delcol', 'Delete column', function(){ tableOp('deleteColumn'); }),
    rowB: T('d-rowb', 'rowbelow', 'Row below', function(){ tableOp('insertRowBelow'); }),
    colR: T('d-colr', 'colright', 'Column right', function(){ tableOp('insertColumnRight'); }),
    delRow: T('d-delr', 'delrow', 'Delete row', function(){ tableOp('deleteRow'); }),
    delTab: T('d-delt', 'deltab', 'Delete table', function(){ tableOp('deleteTable'); }),
    margins: { id: 'd-margins', kind: 'select', icon: 'margin', name2: 1, label: 'Margins', options: [['narrow', 'Narrow'], ['normal', 'Normal'], ['wide', 'Wide']], w: 140, value: function(){ return meta.get('margins') || 'normal'; }, set: function(v){ meta.set('margins', v); } },
    orient: { id: 'd-orient', kind: 'select', icon: 'orient', name2: 1, label: 'Orientation', options: [['portrait', 'Portrait'], ['landscape', 'Landscape']], w: 110, value: function(){ return meta.get('orient') || 'portrait'; }, set: function(v){ meta.set('orient', v); } },
    psize: { id: 'd-psize', kind: 'select', icon: 'psize', name2: 1, label: 'Paper size', options: [['A4', 'A4'], ['Letter', 'Letter']], w: 80, value: function(){ return meta.get('size') || 'A4'; }, set: function(v){ meta.set('size', v); } },
    cols: { id: 'd-cols', kind: 'select', icon: 'cols', name2: 1, label: 'Columns', options: [['1', 'One'], ['2', 'Two']], w: 120, value: function(){ return String(meta.get('cols') || 1); }, set: function(v){ meta.set('cols', +v); } },
    pnum: T('d-pnum', 'pnum', 'Page numbers', function(){ meta.set('pnum', !(meta.get('pnum') !== false)); LW.toast(meta.get('pnum') !== false ? 'Page numbers on when you export' : 'Page numbers off'); }, function(){ return meta.get('pnum') !== false; }),
    cite: T('d-cite', 'cite', 'Insert citation', insertCitation),
    src: T('d-src', 'plus', 'Add source', function(){ sourceForm(); }),
    bib: T('d-bib', 'bib', 'Bibliography', insertBibliography, null, { keys: 'references list' }),
    refs: T('d-refs', 'notes', 'Manage sources', openReferences),
    foot: T('d-foot', 'foot', 'Footnote', insertFootnote),
    toc: T('d-toc', 'toc', 'Table of contents', insertContents),
    cstyle: { id: 'd-cstyle', kind: 'select', icon: 'quote', label: 'Citation style', options: [['APA', 'APA'], ['Harvard', 'Harvard'], ['MLA', 'MLA']], w: 90, value: function(){ return meta.get('citeStyle') || 'APA'; }, set: function(v){ meta.set('citeStyle', v); } },
    cmt: T('d-cmt', 'cmt', 'New comment', addComment),
    cmts: T('d-cmts', 'cmts', 'Show comments', openComments),
    track: T('d-track', 'track', 'Track changes', function(){ var on = !meta.get('track'); meta.set('track', on); LW.toast(on ? 'Track changes is on for everyone' : 'Track changes is off'); LW.logChange('track', on ? 'turned on track changes' : 'turned off track changes', null, 1); }, function(){ return !!meta.get('track'); }),
    acc: T('d-acc', 'acc', 'Accept all', function(){ settleAll(true); }),
    rej: T('d-rej', 'rej', 'Reject all', function(){ settleAll(false); }),
    spell: T('d-spell', 'spell', 'Spelling', function(){ meta.set('spell', meta.get('spell') === false); }, function(){ return meta.get('spell') !== false; }),
    count: T('d-count', 'count', 'Word count', wordCount),
    hist: T('d-hist', 'hist', 'Version history', function(){ LW.openChanges(); }, null, { keys: 'changes' }),
    outline: T('d-outline', 'outline', 'Headings', function(){ if (!LW.isDesk()) { headingsSheet(); return; } sidebarOn = !sidebarOn; if (ctx.side) ctx.side.style.display = sidebarOn ? '' : 'none'; }, function(){ return sidebarOn && LW.isDesk(); }, { keys: 'outline navigation' }),
    zin: T('d-zin', 'zoom', 'Zoom in', function(){ zoom = Math.min(200, zoom + 10); applyPage(); LW.setStatus(); }),
    zout: T('d-zout', 'zoomo', 'Zoom out', function(){ zoom = Math.max(50, zoom - 10); applyPage(); LW.setStatus(); }),
    zfit: T('d-zfit', 'zfit', '100%', function(){ zoom = 100; applyPage(); LW.setStatus(); })
  };
  // these leave the phone's tools panel open, so several can be tapped in a row
  ['bold','ital','under','strike','sub','sup','grow','shrink'].forEach(function(k){ items[k].keepOpen = function(){ return !!(lastRange && lastRange.length); }; });
  ['bul','num','check','indent','outdent','al','ac','ar','aj'].forEach(function(k){ items[k].keepOpen = true; });
  styleList.forEach(function(s){ var id = 'd-sty-' + (s[0] || 'n'); items[id] = T(id, 'text', s[1], function(){ setStyle(s[0]); }); });

  /* ---------- exports ---------- */
  function cleanHTML(){
    var tmp = document.createElement('div'); tmp.innerHTML = quill.root.innerHTML;
    tmp.querySelectorAll('[data-lwdel]').forEach(function(n){ n.remove(); });
    tmp.querySelectorAll('.ql-cursor,.ql-ui').forEach(function(n){ n.remove(); });
    tmp.querySelectorAll('[data-lwins],[data-lwcm],[data-lwcite]').forEach(function(n){ n.removeAttribute('data-lwins'); n.removeAttribute('data-lwcm'); });
    var ids = footnoteOrder();
    tmp.querySelectorAll('.lw-fn').forEach(function(n){ var i = ids.indexOf(n.getAttribute('data-fn')); n.innerHTML = String(i + 1); });
    tmp.querySelectorAll('.lw-chart').forEach(function(n){ n.innerHTML = LW.chartSVG(safeJSON(n.getAttribute('data-spec')) || {}, 560, 300, false); });
    tmp.querySelectorAll('.lw-pb').forEach(function(n){ n.outerHTML = '<div style="page-break-after:always"></div>'; });
    tmp.querySelectorAll('li[data-list]').forEach(function(li){ var t = li.getAttribute('data-list'); if (t === 'checked' || t === 'unchecked') li.insertAdjacentHTML('afterbegin', t === 'checked' ? '☑ ' : '☐ '); var who = li.getAttribute('data-lwasn'); if (who) li.insertAdjacentHTML('beforeend', '<span style="color:#6b7280"> (' + esc(who) + ')</span>'); li.querySelectorAll('br').forEach(function(x){ x.remove(); }); });
    var foot = ids.length ? '<div style="border-top:1px solid #999;margin-top:24px;padding-top:6px;font-size:10pt">' + ids.map(function(id, i){ return '<div><sup>' + (i + 1) + '</sup> ' + esc(fns.get(id) || '') + '</div>'; }).join('') + '</div>' : '';
    return listsToHTML(tmp.innerHTML) + foot;
  }
  // Quill keeps every list as <ol> with data-list on each item; print needs real ul/ol
  function listsToHTML(h){
    var d = document.createElement('div'); d.innerHTML = h;
    d.querySelectorAll('ol').forEach(function(ol){
      var frag = document.createDocumentFragment(), cur = null, curType = null;
      Array.prototype.slice.call(ol.children).forEach(function(li){
        var t = li.getAttribute('data-list') === 'bullet' ? 'ul' : li.getAttribute('data-list') === 'ordered' ? 'ol' : 'ul';
        var ind = (li.className.match(/ql-indent-(\d)/) || [0, 0])[1];
        if (!cur || curType !== t) { cur = document.createElement(t); curType = t; if (li.getAttribute('data-list') === 'checked' || li.getAttribute('data-list') === 'unchecked') cur.style.listStyle = 'none'; frag.appendChild(cur); }
        if (+ind) li.style.marginLeft = (+ind * 1.5) + 'em';
        cur.appendChild(li);
      });
      ol.replaceWith(frag);
    });
    return d.innerHTML;
  }
  function printDoc(){
    var m = MARGINS[meta.get('margins') || 'normal'] / 96 * 25.4;
    LW.printHTML('<div class="doc">' + cleanHTML() + '</div>', { title: ctx.file.title, landscape: meta.get('orient') === 'landscape', margin: Math.round(m * 0.8) + 'mm ' + Math.round(m) + 'mm',
      css: (meta.get('face') === 'Inter' ? 'body .doc,body .doc :is(h1,h2,h3){font-family:Inter,Arial,sans-serif}body .doc{font-size:11pt}body .doc :is(h1,h2,h3){font-weight:600;line-height:1.3}body .doc h1{font-size:16pt;margin:1.4em 0 .45em}body .doc h2{font-size:12.5pt;margin:1.2em 0 .3em}body .doc h3{font-size:11pt}body .doc p{margin:0 0 .55em;min-height:1.6em}body .doc td{font-size:10pt;padding:6px 9px}body .doc table{margin:.6em 0 1em}body .doc :is(h1,h2,h3){page-break-after:avoid}' : '') + '.doc{font-size:12pt;line-height:1.6}h1,h2,h3{font-family:"Calibri Light",Arial,sans-serif;font-weight:400;margin:.6em 0 .25em}h1{font-size:22pt}h2{font-size:16pt}h3{font-size:13pt}p{margin:0 0 .35em}img{max-width:100%}table{border-collapse:collapse;width:100%}td{border:1px solid #999;padding:5px 7px;vertical-align:top}blockquote{border-left:3px solid #ccc;margin:.4em 0;padding-left:12px;font-style:italic}.lw-hr{border:0;border-top:1px solid #999}.lw-chart{height:300px;margin:10px 0}.ql-align-center{text-align:center}.ql-align-right{text-align:right}.ql-align-justify{text-align:justify}' + (meta.get('cols') === 2 ? '.doc{column-count:2;column-gap:10mm}' : '') });
  }

  async function toDocx(){
    await LW.exportLib('docx');
    var D = window.LWX.docx;
    var ops = quill.getContents().ops;
    // split into lines: [{runs:[{insert, attributes}], attrs}]
    var lines = [], cur = [];
    ops.forEach(function(op){
      if (typeof op.insert === 'string') {
        var parts = op.insert.split('\n');
        parts.forEach(function(p, i){ if (p) cur.push({ insert: p, attributes: op.attributes || {} }); if (i < parts.length - 1) { lines.push({ runs: cur, attrs: op.attributes || {} }); cur = []; } });
      } else if (op.insert && (op.insert.lwbreak || op.insert.lwhr || op.insert.lwchart)) { if (cur.length) { lines.push({ runs: cur, attrs: {} }); cur = []; } lines.push({ block: op.insert }); }
      else cur.push({ insert: op.insert, attributes: op.attributes || {} });
    });
    if (cur.length) lines.push({ runs: cur, attrs: {} });
    var fnIds = footnoteOrder(), footnotes = {};
    fnIds.forEach(function(id, i){ footnotes[i + 1] = { children: [new D.Paragraph({ children: [new D.TextRun({ text: fns.get(id) || '', size: 20 })] })] }; });
    var children = [], tableBuf = null, numInst = 0, lastList = null;
    async function runsOf(runs){
      var out = [];
      for (var i = 0; i < runs.length; i++) {
        var r = runs[i], a = r.attributes || {};
        if (a.lwdel) continue;
        if (typeof r.insert === 'string') {
          var o = { text: r.insert, bold: a.bold ? true : undefined, italics: a.italic ? true : undefined, strike: !!a.strike, underline: a.underline || a.link ? {} : undefined, subScript: a.script === 'sub', superScript: a.script === 'super' };
          if (a.color && /^#?[0-9a-f]{6}$/i.test(String(a.color).replace('#', ''))) o.color = String(a.color).replace('#', '');
          if (a.link) o.color = '1E90FF';
          if (a.size) { var pt = parseFloat(a.size); if (pt) o.size = Math.round(pt * 2); }
          if (a.font) o.font = LW.fontName(a.font);
          if (a.background && /^#[0-9a-f]{6}$/i.test(a.background)) o.shading = { type: D.ShadingType.CLEAR, fill: a.background.slice(1), color: 'auto' };
          var tr = new D.TextRun(o);
          out.push(a.link ? new D.ExternalHyperlink({ link: a.link, children: [tr] }) : tr);
        } else if (r.insert && r.insert.image) {
          try {
            var res = await fetch(r.insert.image); var buf = await res.arrayBuffer();
            var dims = await imgSize(r.insert.image); var w = Math.min(560, dims.w), h = Math.round(dims.h * w / (dims.w || 1));
            var t = /png/i.test(res.headers.get('content-type') || r.insert.image) ? 'png' : /gif/i.test(r.insert.image) ? 'gif' : 'jpg';
            out.push(new D.ImageRun({ type: t, data: buf, transformation: { width: w, height: h } }));
          } catch (e) {}
        } else if (r.insert && r.insert.lwmath != null) out.push(new D.TextRun({ text: LW.mathText(r.insert.lwmath), italics: true, font: 'Cambria Math' }));
        else if (r.insert && r.insert.lwfn != null) { var n = fnIds.indexOf(r.insert.lwfn) + 1; if (n > 0) out.push(new D.FootnoteReferenceRun(n)); }
      }
      return out;
    }
    function flushTable(){
      if (!tableBuf) return;
      var rows = tableBuf.rows.map(function(r){ return new D.TableRow({ children: r.map(function(cell){ return new D.TableCell({ children: [new D.Paragraph({ children: cell })], margins: { top: 60, bottom: 60, left: 100, right: 100 } }); }) }); });
      children.push(new D.Table({ rows: rows, width: { size: 100, type: D.WidthType.PERCENTAGE } }));
      children.push(new D.Paragraph({ children: [] }));
      tableBuf = null;
    }
    for (var li = 0; li < lines.length; li++) {
      var L = lines[li];
      if (L.block) {
        flushTable();
        if (L.block.lwbreak) children.push(new D.Paragraph({ children: [new D.PageBreak()] }));
        else if (L.block.lwhr) children.push(new D.Paragraph({ border: { bottom: { color: '999999', space: 1, style: D.BorderStyle.SINGLE, size: 6 } }, children: [] }));
        else if (L.block.lwchart) { var png = await LW.svgToPng(LW.chartSVG(L.block.lwchart, 560, 300, false), 560, 300); if (png) children.push(new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.ImageRun({ type: 'png', data: dataUrlBuf(png), transformation: { width: 560, height: 300 } })] })); }
        continue;
      }
      var a = L.attrs || {};
      var runs = await runsOf(L.runs);
      if (a.table) {
        if (!tableBuf) tableBuf = { rows: [], row: null };
        if (tableBuf.row !== a.table) { tableBuf.rows.push([]); tableBuf.row = a.table; }
        tableBuf.rows[tableBuf.rows.length - 1].push(runs);
        continue;
      }
      flushTable();
      var p = { children: runs };
      if (a.header) p.heading = [D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3][a.header - 1];
      if (a.align) p.alignment = { center: D.AlignmentType.CENTER, right: D.AlignmentType.RIGHT, justify: D.AlignmentType.JUSTIFIED }[a.align];
      if (a.lh) p.spacing = { line: Math.round(240 * parseFloat(a.lh)) };
      if (a.blockquote) { p.indent = { left: 720 }; runs.forEach(function(r){ try { r.root && r.root[1] && (r.italics = true); } catch (e) {} }); }
      if (a.list) {
        var lvl = Math.min(8, +a.indent || 0);
        if (a.list === 'ordered') { if (lastList !== 'ordered') numInst++; p.numbering = { reference: 'num', level: lvl, instance: numInst }; }
        else if (a.list === 'bullet') p.numbering = { reference: 'bul', level: lvl };
        else p.children = [new D.TextRun({ text: a.list === 'checked' ? '☑ ' : '☐ ' })].concat(runs, a.lwasn ? [new D.TextRun({ text: (L.runs.length ? ' (' : '(') + a.lwasn + ')', color: '6B7280' })] : []);
        lastList = a.list;
      } else { lastList = null; if (a.indent) p.indent = { left: 720 * (+a.indent) }; }
      children.push(new D.Paragraph(p));
    }
    flushTable();
    var orient = meta.get('orient') === 'landscape', m = MARGINS[meta.get('margins') || 'normal'] * 15;
    var levels = function(kind){ var out = []; for (var i = 0; i < 9; i++) out.push(kind === 'bul' ? { level: i, format: D.LevelFormat.BULLET, text: ['•', '◦', '▪'][i % 3], alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 * (i + 1), hanging: 360 } } } } : { level: i, format: [D.LevelFormat.DECIMAL, D.LevelFormat.LOWER_LETTER, D.LevelFormat.LOWER_ROMAN][i % 3], text: '%' + (i + 1) + '.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 * (i + 1), hanging: 360 } } } }); return out; };
    // Inter is not on most computers, so Word gets Arial, the closest font every computer has
    var head = function(size, before){ return { run: { font: 'Arial', size: size, bold: true, color: '111111' }, paragraph: { spacing: { before: before, after: 100 }, keepNext: true } }; };
    var doc = new D.Document({
      creator: 'Stittch', title: ctx.file.title,
      styles: { default: meta.get('face') === 'Inter' ? { document: { run: { font: 'Arial', size: 22 }, paragraph: { spacing: { line: 336, after: 120 } } }, heading1: head(32, 360), heading2: head(25, 280), heading3: head(22, 240) } : { document: { run: { font: 'Times New Roman', size: 24 }, paragraph: { spacing: { line: 360 } } } }, paragraphStyles: [] },
      numbering: { config: [{ reference: 'bul', levels: levels('bul') }, { reference: 'num', levels: levels('num') }] },
      footnotes: footnotes,
      sections: [{
        properties: { page: { size: Object.assign({ orientation: orient ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT }, meta.get('size') === 'Letter' ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 }), margin: { top: Math.round(m * 0.8), bottom: Math.round(m * 0.8), left: m, right: m } }, column: meta.get('cols') === 2 ? { space: 708, count: 2 } : undefined },
        footers: meta.get('pnum') !== false ? { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ children: [D.PageNumber.CURRENT], size: 20 })] })] }) } : undefined,
        children: children.length ? children : [new D.Paragraph('')]
      }]
    });
    var blob = await D.Packer.toBlob(doc);
    return { blob: blob, name: LW.safeName(ctx.file.title, 'docx') };
  }
  function dataUrlBuf(u){ var b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
  function imgSize(src){ return new Promise(function(res){ var im = new Image(); im.onload = function(){ res({ w: im.naturalWidth || 400, h: im.naturalHeight || 300 }); }; im.onerror = function(){ res({ w: 400, h: 300 }); }; im.src = src; }); }

  /* ---------- the module ---------- */
  var mod = {
    side: true, right: true, defaultTab: 'Home',
    init: function(d){ var m = d.getMap('meta'); m.set('margins', 'normal'); m.set('orient', 'portrait'); m.set('size', 'A4'); m.set('citeStyle', 'APA'); m.set('face', 'Inter'); },
    mount: function(c){
      ctx = c; addCss();
      stats = c.ydoc.getMap('stats'); lastTasks = null; wordAcc = 0;
      yt = c.ydoc.getText('quill'); meta = c.ydoc.getMap('meta'); cmts = c.ydoc.getMap('comments'); refs = c.ydoc.getMap('refs'); fns = c.ydoc.getMap('fns');
      sidebarOn = true; zoom = 100; paintFmt = null; lastRange = null;
      c.body.innerHTML = '<div class="lw-docwrap"><div class="lw-ruler lw-desk">' + Array.from({ length: 15 }, function(_, i){ return '<span>' + (i + 1) + '</span>'; }).join('') + '</div><div class="lw-page"><div class="lw-ed"></div><div class="lw-foot" style="display:none"></div></div></div>';
      quill = new Q(c.body.querySelector('.lw-ed'), {
        modules: { toolbar: false, cursors: { transformOnTextChange: true, hideDelayMs: 4000 }, history: { userOnly: true, delay: 800 }, table: true,
          uploader: { handler: function(range, files){ files.forEach(function(f){ if (!/^image\//.test(f.type)) return; LW.upload(f).then(function(u){ quill.insertEmbed(range.index, 'image', u, 'user'); }).catch(function(){ LW.toast('The picture could not be uploaded'); }); }); } } },
        placeholder: 'Start writing. Everyone in the chat sees it as you type.'
      });
      hideHints(quill);
      binding = new window.LWV.QuillBinding(yt, quill, c.aw);
      quill.on('text-change', function(delta, old, source){
        try { delta.ops.forEach(function(op){ if (op.attributes && op.attributes.font) LW.loadFont(op.attributes.font); }); } catch (e) {}
        if (source === 'user') {
          onUserChange(delta, old);
          try { dropHints(delta); } catch (e) {}
          try { afterTyping(delta, old); } catch (e) {}
          // history entry
          var idx = 0, ins = 0, del = 0, pic = false;
          delta.ops.forEach(function(op){ if (op.retain != null && !ins && !del) idx += typeof op.retain === 'number' ? op.retain : 1; if (op.insert != null) { if (typeof op.insert === 'string') ins += op.insert.length; else { ins += 1; if (op.insert.image) pic = true; } } if (op.delete) del += op.delete; });
          if (ins || del) {
            var secT = sectionAt(Math.min(idx, quill.getLength() - 1)), line = '';
            try { line = quill.getLine(Math.min(idx, quill.getLength() - 1))[0].domNode.textContent.trim().slice(0, 160); } catch (e) {}
            if (pic) LW.logChange('img', 'added a picture', null, 5);
            else LW.logChange('sec:' + secT, secT ? 'edited "' + secT + '"' : 'wrote in the document', line, ins + del);
          }
          if (paintFmt && lastRange && lastRange.length) {}
        }
        clearTimeout(footT); footT = setTimeout(function(){ renderFootnotes(); renderRight(); }, 250);
        clearTimeout(taskT); taskT = setTimeout(countTasks, 2500);
        clearTimeout(outlineT); outlineT = setTimeout(function(){ renderSide(); LW.setStatus(); }, 500);
      });
      quill.on('selection-change', function(r, old, src){
        if (r) lastRange = r;
        if (r && r.length && paintFmt && src === 'user') { var f = paintFmt; paintFmt = null; quill.removeFormat(r.index, r.length, 'user'); Object.keys(f).forEach(function(k){ if (['bold','italic','underline','strike','color','background','font','size','script'].indexOf(k) >= 0) quill.formatText(r.index, r.length, k, f[k], 'user'); }); }
        clearTimeout(refreshT); refreshT = setTimeout(function(){ c.refresh(); }, 60);
      });
      // tap on a chart, equation, picture, comment or footnote
      quill.root.addEventListener('click', function(e){
        var ch = e.target.closest('.lw-chart'), mt = e.target.closest('.lw-math'), im = e.target.closest('img'), cm = e.target.closest('[data-lwcm]'), fn = e.target.closest('.lw-fn');
        if (ch) { var blot = Q.find(ch); if (!blot) return; var at = quill.getIndex(blot); LW.chartDialog(safeJSON(ch.getAttribute('data-spec'))).then(function(spec){ if (!spec) return; quill.deleteText(at, 1, 'user'); quill.insertEmbed(at, 'lwchart', spec, 'user'); LW.logChange('chart', 'edited a chart', spec.title || null, 3); }); }
        else if (mt) { var b2 = Q.find(mt); if (!b2) return; var at2 = quill.getIndex(b2); LW.equationDialog(mt.getAttribute('data-src')).then(function(v){ if (!v) return; quill.deleteText(at2, 1, 'user'); quill.insertEmbed(at2, 'lwmath', v, 'user'); }); }
        else if (fn) editFootnote(fn.getAttribute('data-fn'));
        else if (im) { var b3 = Q.find(im); if (!b3) return; var at3 = quill.getIndex(b3); LW.menu(Object.assign(im, { title: 'Picture', alignLeft: true }), [['25%', 'Small'], ['50%', 'Medium'], ['75%', 'Large'], ['', 'Full width']].map(function(x){ return { icon: 'img', label: x[1], run: function(){ quill.formatText(at3, 1, 'width', x[0] || false, 'user'); } }; }).concat([{ icon: 'trash', label: 'Remove picture', danger: true, run: function(){ quill.deleteText(at3, 1, 'user'); } }])); }
        else if (cm && !LW.isDesk()) openComments();
      });
      meta.observe(function(){ applyPage(); renderRight(); c.refresh(); LW.setStatus(); });
      cmts.observe(function(){ renderRight(); });
      refs.observe(function(){ renderRight(); });
      fns.observe(function(){ renderFootnotes(); });
      try { quill.getContents().ops.forEach(function(op){ if (op.attributes && op.attributes.font) LW.loadFont(op.attributes.font); }); } catch (e) {}
      applyPage(); renderSide(); renderRight(); renderFootnotes();
      if (LW.isDesk()) setTimeout(function(){ quill.focus(); }, 100);
    },
    destroy: function(){ try { flushWords(); countTasks(); } catch (e) {} clearTimeout(wordT); clearTimeout(taskT); clearTimeout(outlineT); clearTimeout(footT); clearTimeout(refreshT); try { binding && binding.destroy(); } catch (e) {} binding = null; quill = null; },
    setMode: function(role){ if (!quill) return; quill.enable(role === 'edit'); if (role !== 'edit') quill.root.setAttribute('data-placeholder', ''); },
    quillNow: function(){ return quill; },
    selRect: function(){ if (!quill || !lastRange) return null; var b = quill.getBounds(lastRange.index, lastRange.length), c = quill.container.getBoundingClientRect(), k = c.width / (quill.container.offsetWidth || c.width); return { el: quill.container, top: c.top + b.top * k, bottom: c.top + b.bottom * k }; },
    addComment: function(){ addComment(); },
    showComment: function(id){ var r = commentRange(id); if (r) jumpTo(r); if (!LW.isDesk()) openComments(); },
    // Turns HTML (from a Word file or a template) into document content
    fromHTML: function(html){ var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px'; document.body.appendChild(d); try { var q = new Q(d, { modules: { table: true } }); return q.clipboard.convert({ html: html }); } finally { d.remove(); } },
    resize: function(){ applyPage(); },
    tabs: function(){
      return [
        { name: 'Home', groups: [
          { name: 'Undo', desk: true, small: true, items: [items.undo, items.redo] },
          { name: 'Clipboard', desk: true, small: true, big: [items.paste], items: [items.cut, items.copy, items.paint] },
          { name: 'Font', rows: [[items.font, items.size, items.grow, items.shrink, items.clear], [items.bold, items.ital, items.under, items.strike, items.sub, items.sup, items.hl, items.color]] },
          { name: 'Paragraph', rows: [[items.bul, items.num, items.check, items.outdent, items.indent], [items.al, items.ac, items.ar, items.aj, items.spacing]] },
          { name: 'Styles', items: [items.styles] },
          { name: 'Clipboard', phone: true, items: [items.paste, items.cut, items.copy, items.paint] },
          { name: 'Editing', items: [items.find, items.voice, items.assign] }
        ] },
        { name: 'Insert', groups: [
          { name: 'Insert', items: [items.table, items.img, items.chart, items.link, items.cmt, items.foot, items.eq, items.sym] },
          { name: 'Pages', items: [items.brk, items.pnum, items.hr] },
          { name: 'Edit a table', items: [items.rowA, items.rowB, items.colL, items.colR, items.delRow, items.delCol, items.delTab] }
        ] },
        { name: 'Layout', groups: [
          { name: 'Page setup', rows: [[items.margins, items.orient], [items.psize, items.cols]] },
          { name: 'Paragraph', items: [items.spacing, items.outdent, items.indent] },
          { name: 'Breaks and numbers', items: [items.brk, items.pnum] }
        ] },
        { name: 'References', groups: [
          { name: 'Contents and notes', items: [items.toc, items.foot] },
          { name: 'Citations and bibliography', items: [items.cite, items.src, items.refs, items.bib] },
          { name: 'Style', items: [items.cstyle] }
        ] },
        { name: 'Review', groups: [
          { name: 'Proofing', items: [items.spell, items.count] },
          { name: 'Comments', items: [items.cmt, items.cmts] },
          { name: 'Tracking', items: [items.track, items.acc, items.rej, items.hist] }
        ] },
        { name: 'View', groups: [
          { name: 'Show', items: [items.outline] },
          { name: 'Zoom', items: [items.zout, items.zfit, items.zin] }
        ] }
      ];
    },
    quick: function(){ return [items.undo, items.redo, items.bold, items.ital, items.under, items.hl, items.color, items.bul, items.num, items.check, items.al, items.ac, items.img, items.link, items.cmt, items.voice, items['d-sty-1']].map(function(x){ return x.id === 'd-sty-1' ? Object.assign({}, x, { glyph: '<b class="lw-g" style="font-size:16px">H</b>', title: 'Heading' }) : x; }); },
    statusbar: function(){
      if (!quill) return '';
      var w = words(), page = ctx.body.querySelector('.lw-page'), ph = (meta.get('orient') === 'landscape' ? 794 : 1123);
      var pages = page ? Math.max(1, Math.ceil(page.scrollHeight / ph)) : 1;
      return '<span>' + pages + (pages === 1 ? ' page' : ' pages') + '</span><span>' + w.toLocaleString() + (w === 1 ? ' word' : ' words') + '</span>' + (meta.get('track') ? '<span style="color:#d97706">Track changes on</span>' : '');
    },
    statusRight: function(){ return zoom + '%'; },
    exports: function(){ return [
      { id: 'docx', icon: 'docout', label: 'Word document (.docx)', run: toDocx },
      { id: 'pdf', icon: 'pdf', label: 'PDF', sub: 'Opens print, then choose Save as PDF', printOnly: true, run: function(){ printDoc(); return null; } },
      { id: 'txt', icon: 'file', label: 'Plain text (.txt)', run: function(){ return { blob: new Blob([quill.getText()], { type: 'text/plain' }), name: LW.safeName(ctx.file.title, 'txt') }; } },
      { id: 'print', icon: 'print', label: 'Print', printOnly: true, run: function(){ printDoc(); return null; } }
    ]; },
    toJSON: function(){ return { delta: yt.toDelta(), meta: meta.toJSON(), comments: cmts.toJSON(), refs: refs.toJSON(), fns: fns.toJSON() }; },
    fromJSON: function(j){
      ctx.ydoc.transact(function(){
        yt.delete(0, yt.length); yt.applyDelta(j.delta || []);
        [[meta, j.meta], [cmts, j.comments], [refs, j.refs], [fns, j.fns]].forEach(function(p){ var m = p[0], v = p[1] || {}; Array.from(m.keys()).forEach(function(k){ if (!(k in v)) m.delete(k); }); Object.keys(v).forEach(function(k){ m.set(k, v[k]); }); });
      });
    },
    hasSelection: function(){ var r = quill && (quill.getSelection() || lastRange); return !!(r && r.length); },
    aiContext: function(){ var r = quill.getSelection() || lastRange; var t = quill.getText(); return t + (r && r.length ? '\n\nSelected part:\n' + quill.getText(r.index, r.length) : ''); },
    aiActions: function(){ return [
      { label: 'Check grammar and spelling', prompt: 'List the grammar and spelling mistakes (or in the selected part if there is one) and give the corrected sentences.' },
      { label: 'Make the selected part clearer', prompt: 'Rewrite the selected part so it reads more clearly and academically. Give only the rewritten text.', hint: 'Give only the rewritten text, nothing before or after it.' },
      { label: 'Summarise it', prompt: 'Summarise the document in 5 short points.' },
      { label: 'Suggest an outline', prompt: 'Suggest an outline with headings for this piece of group work, based on what is there so far.' },
      { label: 'Write a conclusion', prompt: 'Write a short conclusion paragraph that fits the document.', hint: 'Give only the paragraph.' },
      { label: 'Explain the hard parts', prompt: 'Explain the hardest ideas in the document in simple words for a student.' }
    ]; },
    aiInsert: function(text){ var r = quill.getSelection() || lastRange || { index: quill.getLength() - 1, length: 0 }; var at = r.index + r.length; quill.insertText(at, '\n' + text.trim() + '\n', 'user'); LW.logChange('ai', 'added text from Festus', text.slice(0, 160), Math.min(200, text.length)); },
    refreshExtra: function(){ var st = document.querySelectorAll('[data-lw-run^="d-sty-"]'); var cur = curStyle(); st.forEach(function(b){ b.classList.toggle('on', b.dataset.lwRun === 'd-sty-' + (cur || 'n')); }); },
    escape: function(){ return false; }
  };
  LW.kinds.doc = mod;
})();
