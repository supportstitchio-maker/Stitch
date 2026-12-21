/* Stittch live files: the extra tools, loaded the first time one is used.
   Opening Word, Excel and PowerPoint files as live files, templates, @mentions and tasks,
   voice typing, due dates and reminders, the contribution report, and live polls. */
(function(){
  'use strict';
  var LW = window.LW; if (!LW || LW._more) return; LW._more = true;
  var I = LW.icon, esc = LW.esc, toast = LW.toast;
  function sb(){ return LW.sb(); }
  function sess(){ return LW.session(); }
  function me(){ var s = sess(); if (s && s.me) return { id: s.me.uid, name: s.me.name }; var m = LW.me(); return { id: m.id, name: m.name }; }

  /* =====================================================================
     People: who can be tagged or given a task in this file
     ===================================================================== */
  function peopleOf(convoId, out){
    try {
      var m = convoMeta[convoId]; if (!m) return;
      if (Array.isArray(m.members)) m.members.forEach(function(x){ if (x && x.otherUserId && !x.mine) out[x.otherUserId] = out[x.otherUserId] || { uid: x.otherUserId, name: x.name || 'Member', photo: x.photo || '' }; });
      if (m.otherUserId) out[m.otherUserId] = out[m.otherUserId] || { uid: m.otherUserId, name: (typeof convoDisplayName === 'function' ? convoDisplayName(m) : m.name) || 'Them', photo: m.photo || '' };
    } catch (e) {}
  }
  var shareCache = {};
  LW.filePeople = async function(includeMe){
    var s = sess(), out = {};
    if (s && s.file) {
      peopleOf(s.file.convo_id, out);
      if (!shareCache[s.file.id]) { try { var r = await sb().from('live_file_shares').select('convo_id').eq('file_id', s.file.id); shareCache[s.file.id] = (r.data || []).map(function(x){ return x.convo_id; }); } catch (e) { shareCache[s.file.id] = []; } }
      shareCache[s.file.id].forEach(function(cid){ peopleOf(cid, out); });
      (s.people || []).forEach(function(p){ if (p.uid && !out[p.uid]) out[p.uid] = { uid: p.uid, name: p.name, photo: p.photo || '' }; });
    }
    var my = me(); delete out[my.id];
    var list = Object.keys(out).map(function(k){ return out[k]; }).sort(function(a, b){ return a.name.localeCompare(b.name); });
    if (includeMe) list.unshift({ uid: my.id, name: my.name, me: true });
    return list;
  };
  function avatar(p, size){ size = size || 30; return LW.avHTML({ name: p.name, photo: p.photo, me: p.me }, 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px'); }

  /* =====================================================================
     Comments with @mentions
     ===================================================================== */
  LW.mentionForm = function(title, label, placeholder, quote){
    return new Promise(function(done){
      var chosen = {}, finished = false, ppl = [];
      var s = LW.sheet({ title: title, html:
        (quote ? '<div class="lw-quote">"' + esc(String(quote).slice(0, 140)) + '"</div>' : '') +
        '<label class="lw-field"><span>' + esc(label) + '</span><textarea data-t rows="4" placeholder="' + esc(placeholder || '') + '"></textarea></label>' +
        '<div class="lw-ment" data-m style="display:none"></div>' +
        '<div class="lw-actions"><button class="lw-btn g" data-cancel>Cancel</button><button class="lw-btn p" data-ok>' + esc(title === 'Reply' ? 'Reply' : 'Comment') + '</button></div>',
        onClose: function(){ if (!finished) { finished = true; done(null); } } });
      var ta = s.body.querySelector('[data-t]'), box = s.body.querySelector('[data-m]');
      LW.filePeople(false).then(function(l){ ppl = l; });
      var token = function(){ var v = ta.value.slice(0, ta.selectionStart), m = v.match(/(^|\s)@([^\s@]{0,30})$/); return m ? { q: m[2].toLowerCase(), at: ta.selectionStart - m[2].length - 1 } : null; };
      var paint = function(){
        var t = token(); if (!t) { box.style.display = 'none'; return; }
        var hits = ppl.filter(function(p){ return !t.q || p.name.toLowerCase().indexOf(t.q) >= 0; }).slice(0, 5);
        if (!hits.length) { box.style.display = 'none'; return; }
        box.innerHTML = '<div class="lw-ment-h">Mention someone</div>' + hits.map(function(p, i){ return '<button type="button" data-i="' + i + '">' + avatar(p, 26) + '<span>' + esc(p.name) + '</span></button>'; }).join('');
        box.style.display = '';
        box.querySelectorAll('[data-i]').forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = function(){
          var p = hits[+b.dataset.i], t2 = token(); if (!t2) return;
          var first = p.name.split(' ')[0], before = ta.value.slice(0, t2.at), after = ta.value.slice(ta.selectionStart);
          ta.value = before + '@' + first + ' ' + after; chosen['@' + first] = p.uid;
          var pos = (before + '@' + first + ' ').length; ta.focus(); ta.setSelectionRange(pos, pos); box.style.display = 'none';
        }; });
      };
      ta.addEventListener('input', paint); ta.addEventListener('click', paint);
      setTimeout(function(){ ta.focus(); }, 120);
      s.body.querySelector('[data-cancel]').onclick = function(){ s.close(); };
      s.body.querySelector('[data-ok]').onclick = function(){
        var text = ta.value.trim(); if (!text) { ta.focus(); return; }
        var ids = [];
        Object.keys(chosen).forEach(function(tag){ if (new RegExp(tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\b|$)').test(text) && ids.indexOf(chosen[tag]) < 0) ids.push(chosen[tag]); });
        finished = true; s.close(); done({ t: text, mentions: ids });
      };
    });
  };

  // Puts a notice in each person's notifications and pushes it to their phone
  LW.notify = async function(uids, o){
    var s = sess(); if (!s || !s.file) return;
    var my = me(), rows = [];
    (uids || []).forEach(function(u){ if (!u || u === my.id || rows.some(function(r){ return r.user_id === u; })) return;
      rows.push({ user_id: u, sender_id: my.id, type: o.type, title: o.title, message: o.message.slice(0, 400), metadata: Object.assign({ fileId: s.file.id, kind: s.file.kind, title: s.file.title, name: my.name }, o.meta || {}) });
    });
    if (!rows.length) return;
    try { await sb().from('notifications').insert(rows); } catch (e) { console.warn('notify', e); }
    rows.forEach(function(r){ try { if (typeof sendPushTo === 'function') sendPushTo(r.user_id, { title: o.pushTitle || o.title, body: o.message.slice(0, 160), tag: 'lw-' + s.file.id, data: Object.assign({ type: 'livefile', liveFileId: s.file.id }, o.meta || {}) }); } catch (e) {} });
  };
  LW.notifyMentions = function(uids, o){
    var s = sess(); if (!s || !s.file || !uids || !uids.length) return;
    var my = me(), first = my.name.split(' ')[0];
    var mentioned = (uids || []).filter(function(u){ return u !== o.toAuthor; });
    if (mentioned.length) LW.notify(mentioned, { type: 'livefile_mention', title: s.file.title, pushTitle: first + ' mentioned you in ' + s.file.title, message: first + ' mentioned you: "' + o.text + '"', meta: { commentId: o.commentId } });
    if (o.toAuthor && o.toAuthor !== my.id) LW.notify([o.toAuthor], { type: 'livefile_mention', title: s.file.title, pushTitle: first + ' replied in ' + s.file.title, message: first + ' replied to your comment: "' + o.text + '"', meta: { commentId: o.commentId } });
  };

  /* =====================================================================
     Tasks: give a checklist line to someone
     ===================================================================== */
  LW.assignTask = async function(quill, r){
    if (!quill) return;
    r = r || quill.getSelection() || { index: Math.max(0, quill.getLength() - 1), length: 0 };
    var ppl = await LW.filePeople(true);
    var line = quill.getLine(r.index)[0]; var text = line ? line.domNode.textContent.trim() : '';
    var s = LW.sheet({ title: 'Assign task', html:
      '<div class="lw-quote">' + esc(text || 'This line') + '</div>' +
      '<div class="lw-list">' + ppl.map(function(p, i){ return '<button class="lw-li" data-i="' + i + '">' + avatar(p, 30) + '<span style="flex:1">' + esc(p.me ? p.name + ' (you)' : p.name) + '</span></button>'; }).join('') +
      '<button class="lw-li" data-none><span class="lw-li-ic">' + I('x', 20) + '</span><span style="flex:1">Nobody</span></button></div>' });
    var apply = function(p){
      s.close();
      var f = quill.getFormat(r.index, r.length || 0);
      if (f.list !== 'checked' && f.list !== 'unchecked') quill.formatLine(r.index, r.length || 1, 'list', 'unchecked', 'user');
      quill.formatLine(r.index, r.length || 1, { lwasu: p ? p.uid : false, lwasn: p ? p.name.split(' ')[0] : false }, 'user');
      if (p) {
        LW.logChange('task:' + p.uid, 'gave ' + (p.me ? 'themselves' : p.name.split(' ')[0]) + ' a task', text, 1);
        if (!p.me) { var s2 = sess(), my = me(); LW.notify([p.uid], { type: 'livefile_task', title: s2.file.title, pushTitle: my.name.split(' ')[0] + ' gave you a task', message: my.name.split(' ')[0] + ' gave you a task in ' + s2.file.title + ': ' + (text || 'see the file'), meta: {} }); }
        toast('Task given to ' + (p.me ? 'you' : p.name.split(' ')[0]));
      }
    };
    s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ apply(ppl[+b.dataset.i]); }; });
    s.body.querySelector('[data-none]').onclick = function(){ apply(null); };
  };

  /* =====================================================================
     Voice typing (the phone's own speech recognition)
     ===================================================================== */
  LW.voiceType = function(quill){
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("Voice typing isn't available in this browser. Try Chrome, or the keyboard's mic."); return; }
    if (document.querySelector('.lw-voice')) return;
    var langs = [['en-GH', 'English, Ghana'], ['en-US', 'English, US'], ['en-GB', 'English, UK'], ['fr-FR', 'French']];
    var lang = 'en-GH'; try { lang = localStorage.getItem('lw-voice-lang') || 'en-GH'; } catch (e) {}
    var at = (quill.getSelection(true) || { index: quill.getLength() - 1 }).index;
    var box = document.createElement('div'); box.className = 'lw-voice';
    box.innerHTML = '<div class="lw-voice-w">' + Array.from({ length: 15 }, function(_, i){ return '<i style="animation-delay:' + (i * 70) + 'ms"></i>'; }).join('') + '</div>' +
      '<div class="lw-voice-t" data-t>Listening. Say "full stop", "comma" or "new line"</div>' +
      '<div class="lw-voice-r"><select data-l>' + langs.map(function(l){ return '<option value="' + l[0] + '"' + (l[0] === lang ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>' +
      '<button class="lw-voice-mic" data-mic aria-label="Stop">' + '<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>' + '</button><button class="lw-voice-done" data-done>Done</button></div>';
    (document.getElementById('lw-root') || document.body).appendChild(box);
    var rec = null, on = false, stopped = false, capNext = true;
    var tidy = function(t){
      t = ' ' + t + ' ';
      t = t.replace(/\s(full stop|period)\s/gi, '. ').replace(/\scomma\s/gi, ', ').replace(/\squestion mark\s/gi, '? ').replace(/\sexclamation mark\s/gi, '! ').replace(/\scolon\s/gi, ': ').replace(/\s(new line|next line)\s/gi, '\n').replace(/\snew paragraph\s/gi, '\n\n');
      return t.replace(/\s+([.,?!:])/g, '$1').replace(/^ /, '').replace(/ $/, ' ');
    };
    var put = function(raw){
      var t = tidy(raw); if (!t.trim() && t.indexOf('\n') < 0) return;
      var prev = at > 0 ? quill.getText(at - 1, 1) : '\n';
      if (prev && !/\s/.test(prev) && !/^[.,?!:\n]/.test(t)) t = ' ' + t;
      if (capNext) t = t.replace(/^(\s*)([a-z])/, function(m, a, b){ return a + b.toUpperCase(); });
      t = t.replace(/([.?!]\s+|\n)([a-z])/g, function(m, a, b){ return a + b.toUpperCase(); });
      capNext = /[.?!]\s*$|\n$/.test(t);
      quill.insertText(at, t, 'user'); at += t.length; quill.setSelection(at, 0, 'silent');
    };
    var start = function(){
      rec = new SR(); rec.lang = lang; rec.continuous = true; rec.interimResults = true;
      rec.onresult = function(e){ var interim = ''; for (var i = e.resultIndex; i < e.results.length; i++) { var r = e.results[i]; if (r.isFinal) put(r[0].transcript); else interim += r[0].transcript; } box.querySelector('[data-t]').textContent = interim || 'Listening'; };
      rec.onerror = function(e){ if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { box.querySelector('[data-t]').textContent = 'Allow the microphone to use voice typing'; stopped = true; } };
      rec.onend = function(){ on = false; if (!stopped) { try { rec.start(); on = true; } catch (e) {} } else box.classList.add('off'); };
      try { rec.start(); on = true; box.classList.remove('off'); } catch (e) {}
    };
    var stop = function(){ stopped = true; try { rec && rec.stop(); } catch (e) {} box.classList.add('off'); box.querySelector('[data-t]').textContent = 'Paused. Tap the mic to carry on'; };
    box.querySelector('[data-mic]').onclick = function(){ if (on && !stopped) stop(); else { stopped = false; start(); } };
    box.querySelector('[data-l]').onchange = function(e){ lang = e.target.value; try { localStorage.setItem('lw-voice-lang', lang); } catch (x) {} if (on) { stopped = false; try { rec.onend = null; rec.stop(); } catch (x) {} start(); } };
    box.querySelector('[data-done]').onclick = function(){ stop(); box.remove(); LW.logChange('voice', 'wrote with voice typing', null, 1); };
    start();
  };

  /* =====================================================================
     Templates
     ===================================================================== */
  function memberPeople(){
    var ppl = [], my = me(); try { var s = convoMeta[activeConvoId]; if (s && Array.isArray(s.members)) s.members.forEach(function(m){ ppl.push(m.mine ? { name: my.name, uid: my.id } : { name: m.name || '', uid: m.otherUserId || '' }); }); else if (s && s.otherUserId) ppl = [{ name: my.name, uid: my.id }, { name: (typeof convoDisplayName === 'function' ? convoDisplayName(s) : s.name), uid: s.otherUserId }]; } catch (e) {}
    if (!ppl.some(function(p){ return p.uid === my.id; })) ppl.unshift({ name: my.name, uid: my.id });
    return ppl.filter(function(p){ return p.name; });
  }
  function memberRows(){ return memberPeople().map(function(p){ return p.name; }); }
  function today(){ return new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }); }
  function cover(title){ return '<h1 style="text-align:center">' + esc(title) + '</h1><p style="text-align:center">Course code and name</p><p style="text-align:center">' + esc(me().name) + '</p><p style="text-align:center">Lecturer: </p><p style="text-align:center">' + today() + '</p>'; }
  var TPL = {
    doc: [
      { id: 'blank', name: 'Blank', sub: 'Empty page' },
      { id: 'lab', name: 'Lab report', sub: 'Aim, method, results', html: function(t){ return '<h1>' + esc(t) + '</h1><p>Name: ' + esc(me().name) + '</p><p>Date: ' + today() + '</p><h2>Aim</h2><p></p><h2>Introduction</h2><p></p><h2>Materials</h2><ul><li></li></ul><h2>Method</h2><ol><li></li></ol><h2>Results</h2><p></p><h2>Discussion</h2><p></p><h2>Conclusion</h2><p></p><h2>References</h2><p></p>'; } },
      { id: 'essay', name: 'Essay', sub: 'With a cover page', cover: true, html: function(t){ return '<h1>Introduction</h1><p></p><h1>Main body</h1><h2>First point</h2><p></p><h2>Second point</h2><p></p><h2>Third point</h2><p></p><h1>Conclusion</h1><p></p><h1>References</h1><p></p>'; } },
      { id: 'group', name: 'Group assignment', sub: 'Members filled in', cover: true, html: function(t){ var rows = memberRows(); return '<h1>Group members</h1><table><tr><td>Name</td><td>Student ID</td><td>Part</td></tr>' + rows.map(function(n){ return '<tr><td>' + esc(n) + '</td><td></td><td></td></tr>'; }).join('') + '</table><h1>Who is doing what</h1>' + '<ol>' + memberPeople().map(function(p){ return '<li data-list="unchecked"' + (p.uid ? ' data-lwasu="' + esc(p.uid) + '" data-lwasn="' + esc(p.name.split(' ')[0]) + '"' : '') + '>Part for ' + esc(p.name.split(' ')[0]) + '</li>'; }).join('') + '</ol><h1>Introduction</h1><p></p><h1>Discussion</h1><p></p><h1>Conclusion</h1><p></p><h1>References</h1><p></p>'; } },
      { id: 'seminar', name: 'Seminar notes', sub: 'Questions and summary', html: function(t){ return '<h1>' + esc(t) + '</h1><p>Date: ' + today() + '</p><h2>Topic</h2><p></p><h2>Key points</h2><ul><li></li></ul><h2>Questions to ask</h2><ul><li></li></ul><h2>Summary</h2><p></p><h2>Reading for next week</h2><p></p>'; } },
      { id: 'proposal', name: 'Research proposal', sub: 'Problem, objectives, method', cover: true, html: function(t){ return '<h1>Background</h1><p></p><h1>Problem statement</h1><p></p><h1>Objectives</h1><ol><li></li></ol><h1>Research questions</h1><ol><li></li></ol><h1>Literature review</h1><p></p><h1>Methodology</h1><h2>Data</h2><p></p><h2>Model</h2><p></p><h1>Expected results</h1><p></p><h1>Timeline</h1><p></p><h1>References</h1><p></p>'; } }
    ],
    sheet: [
      { id: 'blank', name: 'Blank', sub: 'Empty sheet' },
      { id: 'budget', name: 'Budget', sub: 'Income, spending, balance', cells: function(){ return [[['Item', 1], ['Planned (GHS)', 1], ['Actual (GHS)', 1], ['Difference', 1]], [['Income', 1]], ['Allowance', '600', '600', '=C3-B3'], ['Part-time work', '300', '', '=C4-B4'], [['Spending', 1]], ['Rent', '250', '', '=B6-C6'], ['Food', '300', '', '=B7-C7'], ['Transport', '80', '', '=B8-C8'], ['Data and airtime', '60', '', '=B9-C9'], ['Books and printing', '50', '', '=B10-C10'], [], [['Total income', 1], '=SUM(B3:B4)', '=SUM(C3:C4)'], [['Total spending', 1], '=SUM(B6:B10)', '=SUM(C6:C10)'], [['Left over', 1], '=B12-B13', '=C12-C13']]; } },
      { id: 'attend', name: 'Attendance', sub: 'Names down, weeks across', cells: function(){ var head = [['Name', 1]]; for (var w = 1; w <= 12; w++) head.push(['Week ' + w, 1]); head.push(['Present', 1]); var rows = [head]; memberRows().forEach(function(n, i){ var r = [n]; for (var w = 1; w <= 12; w++) r.push(''); r.push('=COUNTIF(B' + (i + 2) + ':M' + (i + 2) + ',"P")'); rows.push(r); }); return rows; } },
      { id: 'marks', name: 'Group marks', sub: 'Scores and averages', cells: function(){ var rows = [[['Name', 1], ['Quiz', 1], ['Assignment', 1], ['Mid-sem', 1], ['Exam', 1], ['Total', 1]]]; memberRows().forEach(function(n, i){ var r = i + 2; rows.push([n, '', '', '', '', '=SUM(B' + r + ':E' + r + ')']); }); var e = rows.length; rows.push([['Average', 1], '=AVERAGE(B2:B' + e + ')', '=AVERAGE(C2:C' + e + ')', '=AVERAGE(D2:D' + e + ')', '=AVERAGE(E2:E' + e + ')', '=AVERAGE(F2:F' + e + ')']); return rows; } },
      { id: 'survey', name: 'Survey data', sub: 'One row per response', cells: function(){ return [[['Respondent', 1], ['Age', 1], ['Gender', 1], ['Year of study', 1], ['Monthly spending (GHS)', 1], ['Answer 1', 1], ['Answer 2', 1]], ['1'], ['2'], ['3']]; } }
    ],
    slides: [
      { id: 'blank', name: 'Blank', sub: 'Title slide only' },
      { id: 'seminar', name: 'Seminar presentation', sub: 'Six slides', slides: ['title:{t}|' + 'Names, course and date', 'content:Outline|Background|Key ideas|Evidence|Conclusion', 'content:Background|', 'content:Key ideas|', 'content:Evidence|', 'content:Conclusion|', 'section:Questions'] },
      { id: 'group', name: 'Group project', sub: 'Members on the first slide', slides: ['title:{t}|{members}', 'content:The problem|', 'content:What we did|', 'content:What we found|', 'content:What it means|', 'content:Who did what|{tasks}', 'section:Thank you'] },
      { id: 'defense', name: 'Research defence', sub: 'Proposal or thesis', slides: ['title:{t}|{me}', 'content:Background|', 'content:Problem and objectives|', 'content:Literature|', 'content:Methodology|', 'content:Results|', 'content:Conclusion and recommendations|', 'section:Questions'] }
    ]
  };
  function htmlBody(h){ return '<p>' + esc(h) + '</p>'; }
  async function seedDoc(html, withCover, title){
    var mod = await LW.kindModule('doc'), Y = window.LWV.Y, d = new Y.Doc();
    if (mod.init) mod.init(d, Y);
    var ops = [];
    if (withCover) { ops = ops.concat(mod.fromHTML(cover(title)).ops); ops.push({ insert: { lwbreak: true } }); }
    var body = mod.fromHTML(html).ops;
    ops = ops.concat(body);
    d.getText('quill').applyDelta(ops);
    var u = Y.encodeStateAsUpdate(d); d.destroy(); return u;
  }
  async function seedSheet(sheets){
    await LW.kindModule('sheet'); var Y = window.LWV.Y, d = new Y.Doc();
    var order = d.getArray('order'), ids = [];
    sheets.forEach(function(sh, i){
      var id = 's' + (i + 1); ids.push(id);
      var sm = d.getMap('sm:' + id), cm = d.getMap('c:' + id);
      sm.set('name', String(sh.name || ('Sheet' + (i + 1))).slice(0, 40));
      if (sh.merges && sh.merges.length) sm.set('merges', sh.merges);
      if (sh.colW) sm.set('colW', sh.colW);
      Object.keys(sh.cells).forEach(function(k){ cm.set(k, sh.cells[k]); });
    });
    order.push(ids.length ? ids : ['s1']);
    if (!ids.length) d.getMap('sm:s1').set('name', 'Sheet1');
    var u = Y.encodeStateAsUpdate(d); d.destroy(); return u;
  }
  function rowsToCells(rows){
    var cells = {};
    rows.forEach(function(r, ri){ (r || []).forEach(function(v, ci){ if (v == null || v === '') return; var o = Array.isArray(v) ? { v: String(v[0]), s: v[1] ? { b: 1 } : undefined } : { v: String(v) }; if (!o.s) delete o.s; cells[ri + ':' + ci] = o; }); });
    return cells;
  }
  var nid = function(){ return Math.random().toString(36).slice(2, 10); };
  async function seedSlides(slides, theme){
    await LW.kindModule('slides'); var Y = window.LWV.Y, d = new Y.Doc();
    var arr = d.getArray('slides'), meta = d.getMap('meta'); meta.set('theme', theme || 'stittch');
    var ids = [];
    slides.forEach(function(sd){
      var id = nid(); ids.push(id);
      var sl = d.getMap('sl:' + id), em = d.getMap('el:' + id);
      sl.set('layout', sd.layout || 'blank');
      if (sd.bg) sl.set('bg', sd.bg);
      if (sd.notes) sl.set('notes', String(sd.notes).slice(0, 5000));
      (sd.els || []).forEach(function(e, i){ e.z = e.z || i + 1; em.set(nid(), e); });
    });
    arr.push(ids);
    var u = Y.encodeStateAsUpdate(d); d.destroy(); return u;
  }
  function slideFromSpec(spec, title){
    var k = spec.split(':')[0], rest = spec.slice(k.length + 1).split('|');
    var fill = function(t){ return t.replace('{t}', title).replace('{me}', me().name).replace('{members}', memberRows().join(', ')).replace('{tasks}', ''); };
    var head = fill(rest[0] || ''), pts = rest.slice(1).map(fill).filter(Boolean);
    if (k === 'title') return { layout: 'title', els: [{ type: 'text', role: 'title', big: true, x: 80, y: 170, w: 800, h: 110, html: esc(head), style: { al: 'center' } }, { type: 'text', role: 'sub', x: 140, y: 300, w: 680, h: 60, html: esc(pts.join(', ')), ph: 'Your names, course and date', style: { al: 'center', fs: 22 } }] };
    if (k === 'section') return { layout: 'section', els: [{ type: 'text', role: 'title', big: true, x: 80, y: 200, w: 800, h: 110, html: esc(head), style: { al: 'center' } }] };
    return { layout: 'content', els: [{ type: 'text', role: 'title', x: 60, y: 40, w: 840, h: 70, html: esc(head) }, { type: 'text', role: 'body', x: 60, y: 130, w: 840, h: 360, html: '<ul>' + (pts.length ? pts.map(function(p){ return '<li>' + esc(p) + '</li>'; }).join('') : '<li><br></li>') + '</ul>', ph: 'Add your points' }] };
  }
  function thumbHTML(kind, t){
    if (t.id === 'blank') return '<div class="lw-tp-blank">' + I('plus', 24) + '</div>';
    if (kind === 'sheet') return '<div class="lw-tp-grid">' + Array.from({ length: 20 }, function(_, i){ return '<i' + (i < 4 ? ' class="h"' : '') + '></i>'; }).join('') + '</div>';
    if (kind === 'slides') return '<div class="lw-tp-slide"><b></b><i></i><i style="width:70%"></i></div>';
    return '<div class="lw-tp-doc"><b></b><i></i><i style="width:85%"></i><i style="width:70%"></i><i style="width:80%"></i></div>';
  }
  LW.templatePicker = function(convoId, kind, before){
    var list = TPL[kind] || [], pick = list[0], K = LW.KIND[kind];
    var s = LW.sheet({ title: 'New ' + K.noun, html:
      '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 12px">Start blank or from a template</div>' +
      '<div class="lw-tp">' + list.map(function(t, i){ return '<button type="button" class="lw-tp-i' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><span class="lw-tp-th">' + thumbHTML(kind, t) + '</span><b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></button>'; }).join('') + '</div>' +
      '<label class="lw-field" style="margin-top:14px"><span>Name</span><input data-n placeholder="' + (kind === 'doc' ? 'Group report' : kind === 'sheet' ? 'Survey data' : 'Presentation') + '"></label>' +
      '<button class="lw-btn p" data-go style="width:100%;margin-top:12px;justify-content:center">Create</button>' });
    s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ pick = list[+b.dataset.i]; s.body.querySelectorAll('[data-i]').forEach(function(x){ x.classList.toggle('on', x === b); }); var n = s.body.querySelector('[data-n]'); if (!n.value.trim() && pick.id !== 'blank') n.placeholder = pick.name; }; });
    s.body.querySelector('[data-go]').onclick = async function(){
      var btn = this, title = s.body.querySelector('[data-n]').value.trim() || (pick.id === 'blank' ? '' : pick.name);
      btn.disabled = true; btn.textContent = 'Making it';
      var seed = null;
      try {
        if (pick.id !== 'blank') {
          if (kind === 'doc') seed = await seedDoc(pick.html(title || 'Untitled document'), pick.cover, title || 'Untitled document');
          else if (kind === 'sheet') seed = await seedSheet([{ name: 'Sheet1', cells: rowsToCells(pick.cells()), colW: { 0: 170 } }]);
          else seed = await seedSlides(pick.slides.map(function(sp){ return slideFromSpec(sp, title || 'Presentation'); }));
        }
      } catch (e) { console.warn('template', e); seed = null; }
      var f = await LW.create(convoId, kind, title || null, seed);
      btn.disabled = false; btn.textContent = 'Create';
      if (!f) return;
      s.close(); if (before) before();
      LW.postCard(convoId, f);
      LW.openFile(f.id, f);
    };
  };
  // Template docs mark the "Who is doing what" list as tasks
  var _fromHTML = null;

  /* =====================================================================
     Opening Word, Excel and PowerPoint files as live files
     ===================================================================== */
  var KIND_OF = { docx: 'doc', xlsx: 'sheet', xlsm: 'sheet', xls: 'sheet', csv: 'sheet', ods: 'sheet', pptx: 'slides' };
  LW.canImport = function(name){ return !!KIND_OF[String(name || '').split('.').pop().toLowerCase()]; };
  function baseName(n){ return String(n || 'Imported file').replace(/\.[^.]+$/, '').slice(0, 120) || 'Imported file'; }
  function busy(name){ return LW.sheet({ title: 'Opening ' + baseName(name), html: '<div class="lw-load" style="padding:24px"><span class="lw-spin"></span><span data-msg>Turning it into a live file everyone can edit</span></div>' }); }

  LW.importBuffer = async function(convoId, name, buf){
    var ext = String(name || '').split('.').pop().toLowerCase();
    if (ext === 'doc' || ext === 'ppt') { await LW.confirm('Older file type', 'Old .' + ext + ' files can\'t be opened live. Open it in Word or PowerPoint and save it as .' + ext + 'x, then send it again.', 'Okay'); return null; }
    var kind = KIND_OF[ext]; if (!kind) { toast('Only Word, Excel and PowerPoint files can be opened live'); return null; }
    if (!convoId) { toast('Open a chat first'); return null; }
    var b = busy(name), seed;
    try {
      if (kind === 'doc') seed = await docxSeed(buf, convoId);
      else if (kind === 'sheet') seed = await sheetSeed(buf, ext);
      else seed = await pptxSeed(buf, convoId, b);
    } catch (e) {
      console.warn('import', e); b.close();
      toast("That file couldn't be read. It may be damaged or protected with a password.");
      return null;
    }
    var f = await LW.create(convoId, kind, baseName(name), seed);
    b.close();
    if (!f) return null;
    try { await sb().from('live_file_changes').insert({ file_id: f.id, user_id: me().id, user_name: me().name, summary: 'opened ' + name + ' as a live file', weight: 1 }); } catch (e) {}
    LW.postCard(convoId, f);
    LW.openFile(f.id, f);
    return f;
  };
  LW.importFromDevice = async function(convoId){
    var f = await LW.pickFile('.docx,.xlsx,.xlsm,.xls,.csv,.ods,.pptx,.doc,.ppt'); if (!f) return;
    if (f.size > 40 * 1024 * 1024) { toast('That file is too big to open live (40 MB at most)'); return; }
    return LW.importBuffer(convoId, f.name, await f.arrayBuffer());
  };
  LW.importFromChat = async function(url, name){
    var cid = (typeof activeConvoId !== 'undefined') ? activeConvoId : null;
    try {
      var blob;
      if (typeof getConvoDocBlobForViewer === 'function') blob = await getConvoDocBlobForViewer(url);
      else { var res = await fetch(typeof chatMediaResolve === 'function' ? await chatMediaResolve(url) : url); if (!res.ok) throw new Error('fetch'); blob = await res.blob(); }
      try { if (typeof closeConvoDocViewer === 'function' && document.getElementById('convo-doc-viewer')) closeConvoDocViewer(); } catch (e) {}
      return LW.importBuffer(cid, name, await blob.arrayBuffer());
    } catch (e) { console.warn(e); toast("The file couldn't be downloaded. Check your connection and try again."); }
  };

  // Word: mammoth turns the .docx into clean HTML, pictures are uploaded, then it becomes document content
  async function docxSeed(buf, convoId){
    await LW.exportLib('import'); var mammoth = window.LWI.mammoth;
    var n = 0;
    var res = await mammoth.convertToHtml({ arrayBuffer: buf }, {
      styleMap: ['p[style-name=\'Title\'] => h1:fresh', 'p[style-name=\'Subtitle\'] => h2:fresh', 'p[style-name=\'Heading 1\'] => h1:fresh', 'p[style-name=\'Heading 2\'] => h2:fresh', 'p[style-name=\'Heading 3\'] => h3:fresh', 'p[style-name=\'Quote\'] => blockquote:fresh', 'u => u', 'strike => s'],
      convertImage: mammoth.images.imgElement(function(img){
        return img.read().then(function(data){
          if (++n > 40) return { src: '' };
          var type = img.contentType || 'image/png', blob = new Blob([data], { type: type });
          return LW.upload(new File([blob], 'picture.' + (type.split('/')[1] || 'png'), { type: type }), convoId).then(function(u){ return { src: u }; }, function(){ return { src: '' }; });
        });
      })
    });
    var html = res.value.replace(/<img src=""[^>]*>/g, '');
    return seedDoc(html || '<p></p>', false);
  }

  // Excel and CSV: SheetJS reads every sheet with its formulas
  async function sheetSeed(buf, ext){
    await LW.exportLib('xlsx'); var X = window.LWX.XLSX;
    var wb = ext === 'csv' ? X.read(new TextDecoder().decode(buf), { type: 'string', raw: false }) : X.read(buf, { type: 'array', cellFormula: true, cellDates: false, cellNF: true, sheetStubs: true });
    var out = [];
    wb.SheetNames.slice(0, 20).forEach(function(nm){
      var ws = wb.Sheets[nm]; var cells = {}, n = 0;
      if (ws['!ref']) {
        var rg = X.utils.decode_range(ws['!ref']);
        for (var r = rg.s.r; r <= Math.min(rg.e.r, 9999); r++) for (var c = rg.s.c; c <= Math.min(rg.e.c, 199); c++) {
          var x = ws[X.utils.encode_cell({ r: r, c: c })]; if (!x) continue;
          var v = x.f ? '=' + x.f : (x.v == null ? '' : (typeof x.v === 'number' ? String(+x.v.toPrecision(15)) : String(x.v)));
          if (v === '') continue;
          var o = { v: v }, z = x.z ? String(x.z) : '';
          if (/%/.test(z)) o.s = { nf: 'percent' };
          else if (/[dmy]{1,4}[\/\-. ][dmy]{1,4}/i.test(z) && typeof x.v === 'number') o.s = { nf: 'date' };
          else if (/0\.0+/.test(z) && typeof x.v === 'number') { var dp = (z.match(/0\.(0+)/) || [0, ''])[1].length; o.s = { dp: Math.min(6, dp) }; }
          cells[r + ':' + c] = o; if (++n > 120000) break;
        }
      }
      var colW = null; if (ws['!cols']) { colW = {}; ws['!cols'].forEach(function(cc, i){ if (cc && (cc.wpx || cc.wch)) colW[i] = Math.round(cc.wpx || cc.wch * 7.5); }); }
      out.push({ name: nm, cells: cells, merges: (ws['!merges'] || []).slice(0, 300).map(function(m){ return { r1: m.s.r, c1: m.s.c, r2: m.e.r, c2: m.e.c }; }), colW: colW });
    });
    if (!out.length) out.push({ name: 'Sheet1', cells: {} });
    return seedSheet(out);
  }

  // PowerPoint: read the slide XML for text boxes, pictures, shapes, tables and speaker notes
  async function pptxSeed(buf, convoId, b){
    await LW.exportLib('import'); var zip = await window.LWI.JSZip.loadAsync(buf);
    var P = new DOMParser();
    var xml = async function(path){ var f = zip.file(path); if (!f) return null; return P.parseFromString(await f.async('string'), 'application/xml'); };
    var all = function(node, tag){ return node ? Array.prototype.slice.call(node.getElementsByTagNameNS('*', tag)) : []; };
    var one = function(node, tag){ return all(node, tag)[0] || null; };
    var kids = function(node, tag){ return node ? Array.prototype.filter.call(node.childNodes, function(c){ return c.nodeType === 1 && c.localName === tag; }) : []; };
    var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var rels = async function(path){ var i = path.lastIndexOf('/'), rp = path.slice(0, i) + '/_rels/' + path.slice(i + 1) + '.rels', d = await xml(rp), m = {}; all(d, 'Relationship').forEach(function(r){ m[r.getAttribute('Id')] = { target: r.getAttribute('Target'), type: r.getAttribute('Type') }; }); return m; };
    var resolve = function(base, t){ if (/^\//.test(t)) return t.slice(1); var parts = base.split('/'); parts.pop(); t.split('/').forEach(function(p){ if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }); return parts.join('/'); };
    var pres = await xml('ppt/presentation.xml'); var prels = await rels('ppt/presentation.xml');
    var sz = one(pres, 'sldSz'), cx = +(sz && sz.getAttribute('cx')) || 12192000, cy = +(sz && sz.getAttribute('cy')) || 6858000;
    var sx = 960 / cx, sy = 540 / cy, ptScale = 960 / (cx / 12700);
    var order = all(pres, 'sldId').map(function(n){ var rid = n.getAttributeNS(R, 'id') || n.getAttribute('r:id'); return prels[rid] ? resolve('ppt/presentation.xml', prels[rid].target) : null; }).filter(Boolean);
    var color = function(node){ var c = node && one(node, 'srgbClr'); return c ? '#' + c.getAttribute('val') : null; };
    var pics = 0, out = [];
    var upload = async function(path){ var f = zip.file(path); if (!f || ++pics > 60) return ''; var ext = path.split('.').pop().toLowerCase(); var type = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' }[ext]; if (!type) return ''; var blob = await f.async('blob'); try { return await LW.upload(new File([blob], 'slide.' + ext, { type: type }), convoId); } catch (e) { return ''; } };
    var placeholderBox = function(type){ if (type === 'title' || type === 'ctrTitle') return type === 'ctrTitle' ? [80, 170, 800, 110] : [60, 40, 840, 70]; if (type === 'subTitle') return [140, 300, 680, 60]; return [60, 130, 840, 360]; };
    for (var si = 0; si < order.length && si < 150; si++) {
      var path = order[si]; var doc = await xml(path); if (!doc) continue;
      var srels = await rels(path), els = [], slide = { layout: 'blank', els: els };
      if (b && b.body) { var msg = b.body.querySelector('[data-msg]'); if (msg) msg.textContent = 'Reading slide ' + (si + 1) + ' of ' + order.length; }
      var bg = one(doc, 'bg'); if (bg) { var bc = color(one(bg, 'solidFill')); if (bc) slide.bg = bc; }
      var tree = one(doc, 'spTree');
      var walk = async function(node, off){
        for (var k = 0; k < node.childNodes.length; k++) {
          var n = node.childNodes[k]; if (n.nodeType !== 1) continue;
          var xfrm = one(n, 'xfrm'), o = xfrm && one(xfrm, 'off'), e = xfrm && one(xfrm, 'ext');
          var box = o && e ? [Math.round((+o.getAttribute('x') + off[0]) * sx), Math.round((+o.getAttribute('y') + off[1]) * sy), Math.round(+e.getAttribute('cx') * sx), Math.round(+e.getAttribute('cy') * sy)] : null;
          if (n.localName === 'grpSp') { var go = one(one(n, 'grpSpPr'), 'chOff'), gx = one(one(n, 'grpSpPr'), 'off'); await walk(n, go && gx ? [off[0] + (+gx.getAttribute('x') - +go.getAttribute('x')), off[1] + (+gx.getAttribute('y') - +go.getAttribute('y'))] : off); continue; }
          if (n.localName === 'sp') {
            var ph = one(n, 'ph'), phType = ph ? (ph.getAttribute('type') || 'body') : null;
            if (!box) { if (!ph) continue; box = placeholderBox(phType); }
            var tb = one(n, 'txBody'), html = '', fs = null, col = null, bold = false, align = null, bullets = phType === 'body' || phType === 'obj';
            if (tb) {
              var paras = kids(tb, 'p'), lines = [];
              paras.forEach(function(p){
                var pPr = one(p, 'pPr'); if (pPr && !align) { var al = pPr.getAttribute('algn'); align = al === 'ctr' ? 'center' : al === 'r' ? 'right' : al === 'just' ? 'justify' : null; }
                if (pPr && one(pPr, 'buNone')) bullets = false; if (pPr && (one(pPr, 'buChar') || one(pPr, 'buAutoNum'))) bullets = true;
                var t = '';
                Array.prototype.forEach.call(p.childNodes, function(r){
                  if (r.nodeType !== 1) return;
                  if (r.localName === 'br') { t += '<br>'; return; }
                  if (r.localName !== 'r' && r.localName !== 'fld') return;
                  var txt = one(r, 't'); if (!txt) return; var rp = one(r, 'rPr'), s = esc(txt.textContent);
                  if (rp) { var szv = +rp.getAttribute('sz'); if (szv && !fs) fs = Math.round(szv / 100 * ptScale); var cc = color(one(rp, 'solidFill')); if (cc && !col) col = cc; if (rp.getAttribute('b') === '1') { s = '<b>' + s + '</b>'; bold = true; } if (rp.getAttribute('i') === '1') s = '<i>' + s + '</i>'; if (rp.getAttribute('u') && rp.getAttribute('u') !== 'none') s = '<u>' + s + '</u>'; }
                  t += s;
                });
                lines.push(t);
              });
              while (lines.length && !lines[lines.length - 1]) lines.pop();
              if (lines.some(Boolean)) html = bullets ? '<ul>' + lines.map(function(l){ return '<li>' + (l || '<br>') + '</li>'; }).join('') + '</ul>' : lines.map(function(l){ return '<div>' + (l || '<br>') + '</div>'; }).join('');
            }
            var geom = one(n, 'prstGeom'), prst = geom ? geom.getAttribute('prst') : null, spPr = one(n, 'spPr'), fill = spPr ? color(kids(spPr, 'solidFill')[0]) : null;
            var shape = { rect: 'rect', roundRect: 'round', ellipse: 'circle', triangle: 'tri', rightArrow: 'arrow', line: 'line', straightConnector1: 'line' }[prst];
            if (!ph && fill && shape) { els.push({ type: 'shape', shape: shape, x: box[0], y: box[1], w: Math.max(10, box[2]), h: Math.max(6, box[3]), html: html || '', style: { fill: fill, fs: fs || 18, col: col || '#ffffff' } }); continue; }
            if (!html && !ph) { if (shape === 'line') els.push({ type: 'shape', shape: 'line', x: box[0], y: box[1], w: Math.max(10, box[2]), h: Math.max(6, box[3]), style: { fill: color(one(n, 'ln')) || '#111111' } }); continue; }
            if (!html && ph) continue;
            var role = phType === 'title' || phType === 'ctrTitle' ? 'title' : phType === 'subTitle' ? 'sub' : (bullets ? 'body' : 'text');
            var st = {}; if (fs) st.fs = Math.max(8, Math.min(120, fs)); if (col) st.col = col; if (align) st.al = align; if ((phType === 'ctrTitle' || phType === 'subTitle') && !align) st.al = 'center'; if (!fs && phType === 'subTitle') st.fs = 26; if (!fs && (phType === 'body' || phType === 'obj')) st.fs = 26;
            var el = { type: 'text', role: role, x: box[0], y: box[1], w: Math.max(40, box[2]), h: Math.max(24, box[3]), html: html, style: st };
            if (phType === 'ctrTitle') el.big = true;
            if (fill) st.bg = fill;
            els.push(el);
          } else if (n.localName === 'pic') {
            var blip = one(n, 'blip'), rid = blip && (blip.getAttributeNS(R, 'embed') || blip.getAttribute('r:embed'));
            if (!rid || !srels[rid] || !box) continue;
            var src = await upload(resolve(path, srels[rid].target));
            if (src) els.push({ type: 'image', x: box[0], y: box[1], w: Math.max(20, box[2]), h: Math.max(20, box[3]), src: src, style: { fit: 'contain' } });
          } else if (n.localName === 'graphicFrame') {
            var tbl = one(n, 'tbl'); if (!tbl || !box) continue;
            var rows = kids(tbl, 'tr').slice(0, 20).map(function(tr){ return kids(tr, 'tc').slice(0, 10).map(function(tc){ return all(tc, 't').map(function(t){ return t.textContent; }).join(' ').trim(); }); });
            if (rows.length) els.push({ type: 'table', x: box[0], y: box[1], w: Math.max(100, box[2]), h: Math.max(40, box[3]), rows: rows, style: {} });
          }
        }
      };
      if (tree) await walk(tree, [0, 0]);
      // speaker notes
      var nr = Object.keys(srels).map(function(k){ return srels[k]; }).find(function(r){ return /notesSlide$/.test(r.type); });
      if (nr) { var nd = await xml(resolve(path, nr.target)); if (nd) { var txt = []; all(nd, 'sp').forEach(function(sp){ var ph = one(sp, 'ph'); if (ph && ph.getAttribute('type') === 'body') kids(one(sp, 'txBody'), 'p').forEach(function(p){ txt.push(all(p, 't').map(function(t){ return t.textContent; }).join('')); }); }); slide.notes = txt.join('\n').trim(); } }
      out.push(slide);
    }
    if (!out.length) throw new Error('no slides');
    return seedSlides(out, 'stittch');
  }

  /* =====================================================================
     Due date and reminders
     ===================================================================== */
  LW.dueSheet = function(s0){
    var S = s0 || sess(); if (!S) return;
    if (!LW.can('edit')) { LW.noEdit(); return; }
    var f = S.file, cur = f.due_at ? new Date(f.due_at) : null;
    var view = cur ? new Date(cur.getFullYear(), cur.getMonth(), 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    var pick = cur ? new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()) : null;
    var time = cur ? ('0' + cur.getHours()).slice(-2) + ':' + ('0' + cur.getMinutes()).slice(-2) : '23:59';
    var rem = Object.assign({ day: true, morning: true, hour: false }, f.reminders || {});
    var s = LW.sheet({ title: 'Due date', html: '<div data-cal></div>' +
      '<div class="lw-row" style="gap:8px;margin-top:12px;align-items:center"><span class="lw-pill" data-day>Pick a day</span><input type="time" data-time value="' + time + '" class="lw-timein"></div>' +
      '<div class="lw-sec">Remind everyone</div>' +
      [['day', 'A day before'], ['morning', 'On the morning it is due'], ['hour', 'An hour before']].map(function(x){ return '<label class="lw-tog"><span>' + x[1] + '</span><input type="checkbox" data-r="' + x[0] + '"' + (rem[x[0]] ? ' checked' : '') + '><i></i></label>'; }).join('') +
      '<button class="lw-btn p" data-set style="width:100%;margin-top:14px;justify-content:center">Set due date</button>' +
      (f.due_at ? '<button class="lw-btn g" data-clear style="width:100%;margin-top:8px;justify-content:center">Remove due date</button>' : '') });
    var paint = function(){
      var y = view.getFullYear(), m = view.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
      var h = '<div class="lw-cal-h"><b>' + view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) + '</b><span><button data-m="-1" aria-label="Last month">' + I('chevL', 18, 2) + '</button><button data-m="1" aria-label="Next month">' + I('chevR', 18, 2) + '</button></span></div><div class="lw-cal">';
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function(d){ h += '<span class="w">' + d + '</span>'; });
      for (var i = 0; i < first; i++) h += '<span></span>';
      for (var d = 1; d <= days; d++) { var dt = new Date(y, m, d); var cls = (pick && dt.getTime() === pick.getTime() ? 'on' : '') + (dt.getTime() === t.getTime() ? ' today' : '') + (dt < t ? ' past' : ''); h += '<button data-d="' + d + '" class="' + cls + '"' + (dt < t ? ' disabled' : '') + '>' + d + '</button>'; }
      h += '</div>';
      s.body.querySelector('[data-cal]').innerHTML = h;
      s.body.querySelector('[data-day]').textContent = pick ? pick.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }) : 'Pick a day';
      s.body.querySelectorAll('[data-m]').forEach(function(b){ b.onclick = function(){ view = new Date(view.getFullYear(), view.getMonth() + (+b.dataset.m), 1); paint(); }; });
      s.body.querySelectorAll('[data-d]').forEach(function(b){ b.onclick = function(){ pick = new Date(view.getFullYear(), view.getMonth(), +b.dataset.d); paint(); }; });
    };
    paint();
    var save = async function(due){
      var r2 = {}; s.body.querySelectorAll('[data-r]').forEach(function(c){ r2[c.dataset.r] = c.checked; });
      var r = await sb().from('live_files').update({ due_at: due, reminders: r2 }).eq('id', f.id);
      if (r.error) { toast("The due date couldn't be saved"); return; }
      f.due_at = due; f.reminders = r2; s.close(); LW.paintDue(S); LW.forgetCard(f.id);
      LW.logChange('due', due ? 'set the due date to ' + new Date(due).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'removed the due date', null, 1);
      toast(due ? 'Due date set. Everyone will be reminded' : 'Due date removed');
    };
    s.body.querySelector('[data-set]').onclick = function(){
      if (!pick) { toast('Pick a day first'); return; }
      var tm = (s.body.querySelector('[data-time]').value || '23:59').split(':');
      var d = new Date(pick.getFullYear(), pick.getMonth(), pick.getDate(), +tm[0] || 0, +tm[1] || 0);
      if (d < new Date()) { toast('Pick a time that has not passed'); return; }
      save(d.toISOString());
    };
    var cl = s.body.querySelector('[data-clear]'); if (cl) cl.onclick = function(){ save(null); };
  };

  /* =====================================================================
     Contribution report
     ===================================================================== */
  LW.openReport = async function(s0){
    var S = s0 || sess(); if (!S) return;
    var f = S.file;
    var s = LW.sheet({ title: 'Contribution report', html: '<div class="lw-load" style="padding:24px"><span class="lw-spin"></span></div>' });
    var r = await sb().from('live_file_changes').select('user_id,user_name,summary,weight,created_at').eq('file_id', f.id).order('created_at').limit(5000);
    var rows = r.data || [], who = {};
    var get = function(uid, name){ return who[uid] = who[uid] || { uid: uid, name: name || 'Someone', edits: 0, comments: 0, days: {}, words: 0, tasks: 0, done: 0, first: null, last: null }; };
    rows.forEach(function(x){ var p = get(x.user_id, x.user_name); if (x.user_name) p.name = x.user_name; if (/comment/.test(x.summary || '')) p.comments++; else if (!/^opened |^created the /.test(x.summary || '')) p.edits += Math.max(1, x.weight || 1); p.days[String(x.created_at).slice(0, 10)] = 1; p.first = p.first || x.created_at; p.last = x.created_at; });
    var hasWords = false;
    try { var st = S.ydoc.getMap('stats'); st.forEach(function(v, uid){ var p = get(uid, v && v.n); p.words = (v && v.w) || 0; if (p.words) hasWords = true; }); } catch (e) {}
    try { var q = S.mod.quillNow && S.mod.quillNow(); if (q) q.root.querySelectorAll('li[data-lwasu]').forEach(function(li){ var p = who[li.getAttribute('data-lwasu')] || get(li.getAttribute('data-lwasu'), li.getAttribute('data-lwasn')); p.tasks++; if (li.getAttribute('data-list') === 'checked') p.done++; }); } catch (e) {}
    try { (await LW.filePeople(true)).forEach(function(p){ if (who[p.uid] && (!who[p.uid].name || who[p.uid].name.indexOf(' ') < 0)) who[p.uid].name = p.name; }); } catch (e) {}
    var list = Object.keys(who).map(function(k){ return who[k]; });
    if (!list.length) { s.body.innerHTML = '<div class="lw-empty">Nothing has been written yet. The report fills in as people work on the file.</div>'; return; }
    var metric = hasWords ? 'words' : 'edits';
    var since = rows.length ? new Date(rows[0].created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';
    var paint = function(){
      var tot = list.reduce(function(a, p){ return a + (p[metric] || 0); }, 0) || 1;
      list.sort(function(a, b){ return (b[metric] || 0) - (a[metric] || 0); });
      var tabs = [['edits', 'Edits'], ['comments', 'Comments']]; if (hasWords) tabs.unshift(['words', 'Words written']);
      s.body.innerHTML = '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 12px">' + esc(f.title) + (since ? ', from ' + since + ' to today' : '') + '</div>' +
        '<div class="lw-seg">' + tabs.map(function(t){ return '<button data-t="' + t[0] + '"' + (t[0] === metric ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
        list.map(function(p){ var pc = Math.round(100 * (p[metric] || 0) / tot), nd = Object.keys(p.days).length;
          var sub = (hasWords ? 'About ' + p.words.toLocaleString() + ' words, ' : '') + p.edits + ' edits, ' + p.comments + (p.comments === 1 ? ' comment' : ' comments') + ', active ' + nd + (nd === 1 ? ' day' : ' days') + (p.tasks ? ', ' + p.done + ' of ' + p.tasks + ' tasks done' : '');
          return '<div class="lw-rep"><div class="lw-row" style="gap:10px;align-items:center">' + avatar({ name: p.name }, 30) + '<b style="flex:1;font-size:14px">' + esc(p.name) + '</b><b style="font-size:13.5px">' + pc + '%</b></div><div class="lw-bar"><i style="width:' + pc + '%"></i></div><small>' + esc(sub) + '</small></div>'; }).join('') +
        '<button class="lw-btn p" data-pdf style="width:100%;margin-top:16px;justify-content:center">' + I('pdf', 16) + ' Download as PDF</button>' +
        '<button class="lw-btn g" data-chat style="width:100%;margin-top:8px;justify-content:center">Share to the chat</button>';
      s.body.querySelectorAll('[data-t]').forEach(function(b){ b.onclick = function(){ metric = b.dataset.t; paint(); }; });
      s.body.querySelector('[data-pdf]').onclick = function(){ LW.printHTML(reportHTML(), f.title + ' contribution report'); };
      s.body.querySelector('[data-chat]').onclick = function(){
        var lines = ['Contribution report for ' + f.title + ':'];
        list.forEach(function(p){ var pc = Math.round(100 * (p[metric] || 0) / tot); lines.push(p.name + ': ' + pc + '%' + (hasWords ? ', about ' + p.words.toLocaleString() + ' words' : ', ' + p.edits + ' edits') + (p.tasks ? ', ' + p.done + ' of ' + p.tasks + ' tasks done' : '')); });
        try { s.close(); LW.closeFile(); setTimeout(function(){ postTextToConvo(f.convo_id, lines.join('\n')); }, 350); } catch (e) { toast("It couldn't be shared"); }
      };
    };
    var reportHTML = function(){
      var tot = list.reduce(function(a, p){ return a + (p[metric] || 0); }, 0) || 1;
      return '<h1 style="font-family:Arial;font-size:22px;margin:0 0 4px">Contribution report</h1><div style="color:#555;font:13px Arial;margin-bottom:18px">' + esc(f.title) + (since ? ', ' + since + ' to ' + new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '') + '</div>' +
        '<table style="width:100%;border-collapse:collapse;font:13px Arial"><tr style="background:#f3f4f6">' + ['Member', 'Share', hasWords ? 'Words (about)' : null, 'Edits', 'Comments', 'Days active', 'Tasks done'].filter(Boolean).map(function(h){ return '<th style="text-align:left;padding:8px;border:1px solid #ddd">' + h + '</th>'; }).join('') + '</tr>' +
        list.map(function(p){ return '<tr>' + [esc(p.name), Math.round(100 * (p[metric] || 0) / tot) + '%', hasWords ? p.words.toLocaleString() : null, p.edits, p.comments, Object.keys(p.days).length, p.tasks ? p.done + ' of ' + p.tasks : '-'].filter(function(x){ return x !== null; }).map(function(c){ return '<td style="padding:8px;border:1px solid #ddd">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' +
        '<p style="font:11px Arial;color:#777;margin-top:16px">Made by Stittch from the file\'s change history. Share is measured by ' + (metric === 'words' ? 'words written' : metric) + '.</p>';
    };
    paint();
  };

  /* =====================================================================
     Live polls (slides)
     ===================================================================== */
  function polls(){ var S = sess(); return S && S.ydoc ? S.ydoc.getMap('polls') : null; }
  function openPoll(){ var m = polls(), found = null; if (!m) return null; m.forEach(function(p, id){ if (p && p.open && (!found || p.at > found.at)) found = Object.assign({ id: id }, p); }); return found; }
  LW.pollStart = async function(root){
    var S = sess(); if (!S) return;
    var v = await LW.form('Live poll', [{ name: 'q', label: 'Question', placeholder: 'Which policy cut inflation most?' }, { name: 'o', label: 'Choices, one per line (2 to 6)', type: 'textarea', placeholder: 'Raising interest rates\nCutting spending\nFixing the exchange rate' }], 'Start poll');
    if (!v) return;
    var opts = String(v.o || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean).slice(0, 6);
    if (!v.q.trim() || opts.length < 2) { toast('Add a question and at least two choices'); return; }
    var m = polls(), id = 'p' + Date.now().toString(36);
    S.ydoc.transact(function(){ m.forEach(function(p, k){ if (p && p.open) m.set(k, Object.assign({}, p, { open: false })); }); m.set(id, { q: v.q.trim().slice(0, 200), opts: opts.map(function(o){ return o.slice(0, 80); }), open: true, at: Date.now(), by: S.me.uid, byName: S.me.name }); });
    LW.logChange('poll', 'started a poll', v.q.trim(), 1);
    // let the chat know so people can open it and vote
    try { LW.notify(await LW.filePeople(false).then(function(l){ return l.map(function(p){ return p.uid; }); }), { type: 'livefile_poll', title: S.file.title, pushTitle: S.me.name.split(' ')[0] + ' started a poll', message: v.q.trim() + ' Open ' + S.file.title + ' to vote.', meta: {} }); } catch (e) {}
    if (root) LW.pollPresent(root); else toast('Poll started. Everyone with the file open can vote');
  };
  async function votes(fileId, pollId){ var r = await sb().from('live_poll_votes').select('user_id,choice').eq('file_id', fileId).eq('poll_id', pollId); return r.data || []; }
  // The results card shown over the slide while presenting
  LW.pollPresent = function(root){
    var S = sess(); if (!S || !root || root._poll) return;
    var m = polls(); if (!m) return;
    var card = document.createElement('div'); card.className = 'lw-pollcard'; card.style.display = 'none'; root.appendChild(card); root._poll = card;
    var ch = null, t = null, curId = null;
    var paint = async function(){
      var p = openPoll(); if (!document.body.contains(card)) { stopAll(); return; }
      if (!p) { card.style.display = 'none'; curId = null; return; }
      if (curId !== p.id) { curId = p.id; if (ch) { try { sb().removeChannel(ch); } catch (e) {} } try { ch = sb().channel('lwp:' + S.file.id + ':' + p.id).on('postgres_changes', { event: '*', schema: 'public', table: 'live_poll_votes', filter: 'file_id=eq.' + S.file.id }, function(){ paint(); }).subscribe(); } catch (e) {} }
      var vs = await votes(S.file.id, p.id), cnt = p.opts.map(function(){ return 0; }); vs.forEach(function(x){ if (cnt[x.choice] != null) cnt[x.choice]++; });
      var tot = vs.length || 0;
      card.innerHTML = '<div class="lw-pollq">' + esc(p.q) + '</div>' + p.opts.map(function(o, i){ var pc = tot ? Math.round(100 * cnt[i] / tot) : 0; return '<div class="lw-pollo"><div><span>' + esc(o) + '</span><b>' + pc + '%</b></div><div class="lw-bar"><i style="width:' + pc + '%"></i></div></div>'; }).join('') +
        '<div class="lw-pollf"><span>' + tot + (tot === 1 ? ' vote' : ' votes') + '</span>' + (LW.can('edit') ? '<button data-end>End poll</button>' : '') + '</div>';
      card.style.display = '';
      var e = card.querySelector('[data-end]'); if (e) e.onclick = function(ev){ ev.stopPropagation(); var cur = m.get(p.id); if (cur) S.ydoc.transact(function(){ m.set(p.id, Object.assign({}, cur, { open: false })); }); };
    };
    var stopAll = function(){ clearInterval(t); try { m.unobserve(obs); } catch (e) {} if (ch) { try { sb().removeChannel(ch); } catch (e) {} } };
    var obs = function(){ paint(); };
    card.onclick = function(e){ e.stopPropagation(); };
    m.observe(obs); t = setInterval(paint, 5000); paint();
  };
  // Everyone else with the file open gets a card to vote on
  var voted = {};
  LW.pollWatch = function(){
    var S = sess(); if (!S || S._pollWatch) return; S._pollWatch = true;
    var m = polls(); if (!m) return;
    var shown = null;
    var check = async function(){
      if (sess() !== S) { try { m.unobserve(check); } catch (e) {} return; }
      var p = openPoll();
      if (!p) { if (shown) { shown.close(); shown = null; } return; }
      if (p.by === S.me.uid || document.querySelector('.sd-pres') || voted[p.id] || (shown && shown._pid === p.id)) return;
      var mine = (await votes(S.file.id, p.id)).find(function(x){ return x.user_id === S.me.uid; });
      if (mine) { voted[p.id] = true; return; }
      if (shown) shown.close();
      var s = LW.sheet({ title: 'Live poll', html: '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 8px">' + esc((p.byName || 'Someone').split(' ')[0]) + ' asked</div><div class="lw-g" style="font-size:18px;margin:0 4px 12px">' + esc(p.q) + '</div>' +
        p.opts.map(function(o, i){ return '<button class="lw-pollv" data-c="' + i + '">' + esc(o) + '</button>'; }).join('') + '<div style="font-size:12px;color:var(--lw-sub);margin:8px 4px 0">You can change your vote until the poll ends.</div>' });
      s._pid = p.id; shown = s;
      s.body.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = async function(){
        s.body.querySelectorAll('[data-c]').forEach(function(x){ x.classList.toggle('on', x === b); });
        var r = await sb().from('live_poll_votes').upsert({ file_id: S.file.id, poll_id: p.id, user_id: S.me.uid, choice: +b.dataset.c }, { onConflict: 'file_id,poll_id,user_id' });
        if (r.error) { toast("Your vote didn't go through. Try again."); return; }
        voted[p.id] = true; toast('Your vote is in'); setTimeout(function(){ s.close(); if (shown === s) shown = null; }, 700);
      }; });
    };
    m.observe(check); check();
  };

  // Due date chip in the file's top row
  LW.paintDue = function(S){
    S = S || sess(); if (!S || !S.root) return;
    var el = S.root.querySelector('[data-due]'); if (!el) return;
    if (!S.file.due_at) { el.style.display = 'none'; return; }
    var d = LW.dueText(S.file.due_at); el.textContent = d.t; el.className = 'lw-due ' + d.c; el.style.display = '';
    el.onclick = function(){ LW.dueSheet(S); };
  };
})();
