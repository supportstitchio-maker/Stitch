/* Collaborations page: the empty page, Join a group, Next for you, Your groups,
   and who is doing what. Loaded after chat.js, collab-work.js and the refresh files. */
(function(){
  if (window.CH) return;
  var CH = window.CH = {};
  var $ = function(id){ return document.getElementById(id); };
  var E = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var J = function(s){ return E(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")); };
  var desk = function(){ return window.innerWidth >= 1100; };
  var sb = function(){ return typeof getSupabaseClient === 'function' ? getSupabaseClient() : null; };
  var meta = function(id){ return convoMeta[id] || null; };
  var toast = function(t){ if (window.LW) LW.toast(t); };
  var svg = function(d, s, w){ return '<svg viewBox="0 0 24 24" width="' + (s || 24) + '" height="' + (s || 24) + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var PERSON = '<circle cx="12" cy="9" r="3.600"/><path d="M5.500 20c1.200-3.600 3.600-5.400 6.500-5.400s5.300 1.800 6.500 5.400"/>', PLUS = '<path d="M12 5v14M5 12h14"/>', DOC = '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 16h4"/>';
  CH.icon = svg('<path d="M10 6.500h10M10 12h10M10 17.500h10M3.800 6.500l1.300 1.300 2.200-2.600M3.800 12l1.300 1.300 2.200-2.600M4.500 17.500h1.500"/>', 22);
  function onTab(){ return inboxFilter === 'collaborations' && inboxViewFilter === 'all' && !inboxSearchActive; }
  function mine(){ return collabConvos.filter(function(c){ return c && !(window.CL && CL.hidden(c)); }); }
  function myId(){ try { return (_cachedAuthUser && _cachedAuthUser.id) || (window.LW ? LW.me().id : ''); } catch (e) { return ''; } }

  /* ---------------- what is coming up, and how far each group is ---------------- */
  var data = { works: [], files: [], parts: [], calls: [] }, at = 0, busy = false, forKey = '', showAll = false, callHit = {};
  function groupIds(){
    var top = mine().map(function(c){ return c.id; });
    Object.keys(convoMeta).forEach(function(id){ var m = convoMeta[id]; if (m && m.parentId && top.indexOf(m.parentId) > -1 && (m.members || []).some(function(x){ return x.mine; })) top.push(id); });
    return top.filter(function(id){ return /^(collab-|c\d{12,}-)/.test(id); });
  }
  async function rowsOf(q){ try { var r = await q; return r && !r.error && Array.isArray(r.data) ? r.data : null; } catch (e) { return null; } }
  async function loadCalls(ids){
    var codes = {}, old = Date.now() - 45 * 864e5;
    ids.forEach(function(id){
      ((typeof conversationMessages !== 'undefined' && conversationMessages[id]) || []).slice(-300).forEach(function(x){
        var m = /Group call scheduled for .+?[?&]meeting=([^&\s]+)/i.exec(String((x && x.text) || ''));
        if (m && !(x.time < old)) { try { codes[decodeURIComponent(m[1])] = id; } catch (e) {} }
      });
    });
    var list = Object.keys(codes).slice(-8);
    await Promise.all(list.map(async function(code){
      var h = callHit[code]; if (h && Date.now() - h.t < 3e5) return;
      var r = await fetchMeetingByCode(code); if (r && r.status !== 'offline') callHit[code] = { t: Date.now(), m: r.status === 'ok' ? r : null };
    }));
    return list.filter(function(k){ return callHit[k] && callHit[k].m && callHit[k].m.state !== 'ended'; }).map(function(k){ return { cid: codes[k], m: callHit[k].m }; });
  }
  async function load(force){
    var ids = groupIds(), key = ids.slice().sort().join();
    if (busy || !ids.length || (!force && key === forKey && Date.now() - at < 45000)) return;
    var c = sb(); if (!c) return;
    busy = true;
    var before = JSON.stringify(data);
    try {
      var my = await getCurrentUserId(), now = new Date().toISOString();
      var out = await Promise.all([
        rowsOf(c.from('collab_work').select('id,collab_id,kind,title,due_at,closed,mode,opens_at,settings').in('collab_id', ids).eq('closed', false).gte('due_at', now).order('due_at', { ascending: true }).limit(60)),
        rowsOf(c.from('live_files').select('id,convo_id,kind,title,due_at,tasks_done,tasks_total,updated_at,updated_by_name,trashed').in('convo_id', ids).eq('trashed', false).order('updated_at', { ascending: false }).limit(120)),
        rowsOf(c.from('collab_parts').select('id,collab_id,title,user_id,status,created_at,project_id,due_at').in('collab_id', ids).order('created_at', { ascending: true }).limit(600)).then(function(r){ return r || rowsOf(c.from('collab_parts').select('id,collab_id,title,user_id,status,created_at').in('collab_id', ids).order('created_at', { ascending: true }).limit(600)); }),
        loadCalls(ids).catch(function(){ return data.calls; })
      ]);
      var works = out[0] ? out[0].filter(function(w){ return w.due_at && Date.parse(w.due_at) > Date.now() && !w.closed && !(w.settings && w.settings.general) && !(w.opens_at && Date.parse(w.opens_at) > Date.now()) && !(window.CW && CW.isAdmin(w.collab_id)); }) : null;
      if (works && works.length) {
        var subs = await rowsOf(c.from('collab_submissions').select('work_id,user_id,group_id,status').in('work_id', works.map(function(w){ return w.id; }))) || [];
        works = works.filter(function(w){ return !subs.some(function(s){ return s.work_id === w.id && s.status !== 'working' && (s.user_id === my || (s.group_id && ids.indexOf(s.group_id) > -1)); }); });
      }
      data = { works: works || data.works, files: out[1] || data.files, parts: out[2] || data.parts, calls: out[3] || [] };
      at = Date.now(); forKey = key;
    } catch (e) { console.warn('collab home', e); }
    busy = false;
    if (before !== JSON.stringify(data)) { if (currentTab === 3 && onTab()) rerenderInboxList(); paintOv(); }
  }
  CH.refresh = function(){ at = 0; return load(true); };

  function whenOf(iso){
    var d = new Date(iso), n = new Date(), day = function(x){ return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, gap = Math.round((day(d) - day(n)) / 864e5);
    return { today: gap <= 0, day: gap <= 0 ? 'Today' : gap === 1 ? 'Tomorrow' : gap < 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), time: d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase() };
  }
  function nameOf(cid){ var m = meta(cid) || {}, p = m.parentId && meta(m.parentId); return p ? p.name + ', ' + m.name : (m.name || 'Your group'); }
  function upcoming(only){
    var out = [], ok = function(id){ return !only || id === only; };
    data.works.forEach(function(w){ if (ok(w.collab_id)) out.push({ t: Date.parse(w.due_at), iso: w.due_at, title: w.title, cid: w.collab_id, act: w.kind === 'assignment' ? 'Open' : 'Start', go: "CW.openWork('" + J(w.id) + "', CH.refresh)" }); });
    data.files.forEach(function(f){ if (f.due_at && ok(f.convo_id) && Date.parse(f.due_at) > Date.now()) out.push({ t: Date.parse(f.due_at), iso: f.due_at, title: f.title, cid: f.convo_id, act: 'Open', go: "LW.openFile('" + J(f.id) + "')" }); });
    if (!only) data.calls.forEach(function(x){ var t = Date.parse(x.m.starts_at); out.push({ t: t, iso: x.m.starts_at, live: x.m.state === 'live', title: x.m.title || 'Group call', cid: x.cid, act: x.m.state === 'live' ? 'Join' : 'Open', go: "openMeetingByCode('" + J(x.m.code) + "')" }); });
    return out.sort(function(a, b){ return a.t - b.t; });
  }
  function nextRow(x, first){
    var w = whenOf(x.iso), hot = x.live || w.today;
    return '<div class="ch-nx"><span class="w' + (hot ? ' hot' : '') + '">' + (x.live ? 'Live<br>now' : E(w.day) + '<br>' + E(w.time)) + '</span><span class="tx"><b>' + E(x.title) + '</b><small>' + E(nameOf(x.cid)) + '</small></span><button type="button" class="' + (hot && first ? 'ch-b' : 'ch-l') + '" onclick="' + x.go + '">' + x.act + '</button></div>';
  }
  function doneOf(cid){
    var p = data.parts.filter(function(x){ return x.collab_id === cid; });
    if (p.length) return { d: p.filter(function(x){ return x.status === 'done'; }).length, n: p.length, w: 'parts' };
    var f = data.files.find(function(x){ return x.convo_id === cid && x.tasks_total > 0; });
    return f ? { d: Math.min(f.tasks_done || 0, f.tasks_total), n: f.tasks_total, w: 'tasks' } : null;
  }
  function groupRow(c){
    var t = document.createElement('template'); t.innerHTML = convoRow(c);
    var m = meta(c.id) || {}, av = t.content.querySelector('.mg-av'), mid = t.content.querySelector('.mg-mid');
    var ppl = (m.members || []).filter(function(x){ return !x.mine && x.name; }).sort(function(a, b){ return (b.photo ? 1 : 0) - (a.photo ? 1 : 0); }).slice(0, 2);
    if (av && !c.photo && !m.photo && ppl.length === 2) { av.classList.add('ch-two'); av.innerHTML = ppl.map(function(x){ return '<span>' + avatarMediaHTML(x.photo, 'user', 'w-4 h-4', x.name) + '</span>'; }).join(''); }
    var d = doneOf(c.id);
    if (mid && d) { mid.closest('.mg-row').classList.add('ch-has'); mid.insertAdjacentHTML('beforeend', '<div class="ch-pg"><i><s style="width:' + Math.round(100 * d.d / d.n) + '%"></s></i>' + d.d + ' of ' + d.n + ' ' + d.w + ' done</div>'); }
    return t.innerHTML;
  }
  function emptyHTML(alone){
    return '<div class="' + (alone ? 'inbox-empty empty-center ' : '') + 'ch-em"><div class="ch-c3" aria-hidden="true"><span class="a">' + svg(PERSON, 26) + '</span><span class="m">' + svg(PERSON, 38) + '</span><span class="z">' + svg(PERSON, 26) + '</span><span class="ad">' + svg(PLUS, 17, 2.4) + '</span></div>' +
      '<h2>Work together here</h2><p>Start a group for your class or assignment.</p><button type="button" class="ch-b big" onclick="openNewCollaboration()">Start a group</button><button type="button" class="ch-l" onclick="CH.join()">I have a link</button></div>';
  }
  function pageHTML(){
    if (!generalCollabsLoaded && !generalCollabsLoading) loadGeneralCollabs();
    load();
    var list = sortConvosByRecentActivity(mine()), found = discoverCollabsSectionHTML().replace(/<div class="[^"]*">Discover collaborations<\/div>/, '<div class="ch-sec">Open to everyone</div>');
    if (!list.length) return emptyHTML(!found) + found;
    var up = upcoming(), few = showAll ? up.slice(0, 12) : up.slice(0, 3);
    return (up.length ? '<div class="ch-sec">Next for you' + (up.length > 3 ? '<button type="button" onclick="CH.more()">' + (showAll ? 'Show less' : 'Show all') + '</button>' : '') + '</div>' + few.map(function(x, i){ return nextRow(x, i === 0); }).join('') : '') +
      '<div class="ch-sec">Your groups</div>' + list.map(groupRow).join('') + found;
  }
  CH.more = function(){ showAll = !showAll; rerenderInboxList(); };

  var oldContent = window.inboxContent;
  window.inboxContent = function(){
    if (onTab()) { try { purgeTestAccountForeignConvos(); return pageHTML(); } catch (e) { console.error('Collaborations page:', e); } }
    return oldContent.apply(this, arguments);
  };
  /* This page has its own buttons: the floating ones stay off it. Add is in the header instead */
  var oldFabs = window.sxFabs;
  window.sxFabs = function(){
    var on = false; try { on = currentTab === 3 && onTab(); } catch (e) {}
    if (on) { var f = $('sx-fabs'); if (f) f.remove(); return; }
    return oldFabs.apply(this, arguments);
  };
  var oldTitle = window.inboxTitlebarRowHTML;
  window.inboxTitlebarRowHTML = function(){
    var h = oldTitle.apply(this, arguments);
    if (selectMode || !onTab() || !mine().length) return h;
    var t = document.createElement('template'); t.innerHTML = h;
    var d = t.content.querySelector('.mg-duo'); if (!d) return h;
    d.insertAdjacentHTML('beforeend', '<button type="button" id="ch-add" onclick="CH.add(this)" title="New group" aria-label="New group">' + svg(PLUS, 24) + '</button>');
    return t.innerHTML;
  };
  CH.add = function(b){ b.title = 'New group'; LW.menu(b, [{ label: 'Start a group', icon: 'users', run: function(){ openNewCollaboration(); } }, { label: 'I have a link', icon: 'link', run: function(){ CH.join(); } }]); };

  /* ---------------- Join a group ---------------- */
  function readLink(s){
    s = String(s || '').trim(); var a = /[?&]joinCollab=([^&\s#]+)/.exec(s), k = /[?&]k=([^&\s#]+)/.exec(s);
    try { return a ? { id: decodeURIComponent(a[1]), key: k ? decodeURIComponent(k[1]) : null } : null; } catch (e) { return null; }
  }
  // Phone pages opened from here close with the phone's back button, using the app's own back handling
  function backable(ui){
    if (desk() || typeof pushModalBackHandler !== 'function') return function(then){ ui.close(); if (then) then(); };
    var open = true, shut = function(then){ if (!open) return; open = false; popModalBackHandler(false); ui.close(); if (then) setTimeout(then, 260); };
    pushModalBackHandler(function(){ if (!open) return; open = false; popModalBackHandler(true); ui.close(); });
    var b = ui.el.querySelector('[data-back]'); if (b) b.onclick = function(){ shut(); };
    return shut;
  }
  var joinPage = null;
  CH.join = function(){
    if (joinPage && !joinPage.closed) return;
    var ui = desk() ? LW.sheet({ title: 'Join a group', html: '<div class="ch-join"></div>', wide: 460 }) : CW.page({ title: 'Join a group', root: 'Messaging' });
    var box = desk() ? ui.body.querySelector('.ch-join') : ui.body, seq = 0, timer = null, hit = null;
    if (!desk()) box.classList.add('ch-join');
    joinPage = ui; var shut = backable(ui);
    box.innerHTML = '<label for="ch-link">Paste the link you were sent</label><div class="ch-f"><input id="ch-link" type="url" inputmode="url" placeholder="stittch.com/..." autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button"></button></div><div class="ch-r" aria-live="polite"></div>';
    var inp = box.querySelector('input'), side = box.querySelector('.ch-f button'), res = box.querySelector('.ch-r');
    var note = function(t, bad){ res.innerHTML = '<p class="' + (bad ? 'bad' : '') + '">' + E(t) + '</p>'; };
    var paint = function(){ side.textContent = inp.value ? 'Clear' : 'Paste'; box.querySelector('.ch-f').classList.toggle('on', !!inp.value); };
    var start = function(){ hit = null; seq++; clearTimeout(timer); paint(); if (!inp.value.trim()) { note('Ask the person who made the group if you do not have it.'); return; } timer = setTimeout(look, 250); };
    async function look(){
      var l = readLink(inp.value), n = seq;
      if (!l) { note('That is not a Stittch group link.', true); return; }
      if (meta(l.id) && mine().some(function(c){ return c.id === l.id; })) { hit = { id: l.id, name: meta(l.id).name, photo: meta(l.id).photo, count: (meta(l.id).members || []).length, inside: true }; found(); return; }
      note('Looking for the group...');
      var r = null; try { r = await sb().rpc('get_collaboration_preview', { p_collab_id: l.id, p_key: l.key }); } catch (e) {}
      if (n !== seq || ui.closed) return;
      if (!r || r.error || !r.data) { note('We could not check the link. Look at your connection and try again.', true); return; }
      if (r.data.status !== 'ok') { note('This link does not work. Ask for a new one.', true); return; }
      hit = { id: l.id, key: l.key, name: r.data.name, photo: r.data.photo, count: Number(r.data.member_count) || 0, approve: !!r.data.approve }; found();
    }
    function found(){
      res.innerHTML = '<div class="ch-g"><span class="mg-av">' + avatarMediaHTML(hit.photo ? safeChatUrl(String(hit.photo)) : null, 'users', 'w-6 h-6', hit.name || 'Group') + '</span><span><b>' + E(hit.name || 'Group') + '</b><small>' + hit.count + (hit.count === 1 ? ' person' : ' people') + '</small></span></div>' +
        '<button type="button" class="ch-b big wide">' + (hit.inside ? 'Open group' : hit.approve ? 'Ask to join' : 'Join group') + '</button>';
      var b = res.querySelector('.ch-b');
      b.onclick = async function(){
        if (b.disabled) return; var h = hit;
        if (h.inside) { shut(function(){ openConversation(h.id); }); return; }
        b.disabled = true; b.textContent = h.approve ? 'Asking' : 'Joining';
        var r = null; try { r = await sb().rpc('join_collaboration_by_id', { p_collab_id: h.id, p_key: h.key }); } catch (e) {}
        if (ui.closed) return;
        var st = r && !r.error && r.data && r.data.status;
        if (st === 'joined') { try { await loadMyCollaborations(); } catch (e) {} if (currentTab === 3) renderInboxTab(); shut(function(){ openConversation(h.id); }); return; }
        if (st === 'pending') { note('Request sent. You will get a notification when they let you in.'); return; }
        if (st === 'not_found') { note('This link does not work. Ask for a new one.', true); return; }
        if (st === 'full') { note('This group is full.', true); return; }
        b.disabled = false; b.textContent = h.approve ? 'Ask to join' : 'Join group'; toast('That did not work. Try again.');
      };
    }
    inp.oninput = start;
    side.onclick = async function(){
      if (inp.value) { inp.value = ''; start(); inp.focus(); return; }
      try { var t = await navigator.clipboard.readText(); if (t) { inp.value = t.trim(); start(); return; } } catch (e) {}
      inp.focus();
    };
    start(); if (desk()) setTimeout(function(){ inp.focus(); }, 60);
  };

  /* ---------------- who is doing what ---------------- */
  var SAY = { todo: 'Not started', doing: 'Working on it', done: 'Done' };
  function canEdit(cid){ var m = meta(cid) || {}; return !!(window.CW && CW.isAdmin(cid)) || !!(m.parentId && (m.members || []).some(function(x){ return x.mine; })); }
  function partsOf(cid){ return data.parts.filter(function(p){ return p.collab_id === cid; }); }
  CH.partsOf = partsOf;
  function partsHTML(cid){
    var ed = canEdit(cid), m = meta(cid) || {}, my = myId(), list = partsOf(cid);
    return (list.length ? list.map(function(p){
      var x = (m.members || []).find(function(y){ return y.otherUserId === p.user_id; }), me = p.user_id && p.user_id === my, tap = ed || me;
      return '<' + (tap ? 'button type="button"' : 'div') + ' class="ch-pt" data-p="' + E(p.id) + '"><span class="mg-av">' + (x ? avatarMediaHTML(x.photo, 'user', 'w-4 h-4', x.name) : '<em>' + svg(PERSON, 20) + '</em>') + '</span><span class="tx"><b>' + E(p.title) + '</b><small>' + E(me ? 'You' : x ? x.name : 'Nobody yet') + '</small></span><span class="st ' + p.status + '">' + SAY[p.status] + '</span></' + (tap ? 'button' : 'div') + '>';
    }).join('') : '<p class="ch-no">' + (ed ? 'Share out the work so everyone knows their part.' : 'Nothing has been shared out yet.') + '</p>') +
      (ed ? '<button type="button" class="ch-l add" data-add>Add a part</button>' : '');
  }
  function bindParts(box, cid){
    box.querySelectorAll('button[data-p]').forEach(function(b){ b.onclick = function(){ partMenu(cid, b); }; });
    var a = box.querySelector('[data-add]'); if (a) a.onclick = function(){ if (window.PJ && partsOf(cid).some(function(p){ return p.project_id; })) PJ.open(cid); else partForm(cid); };
  }
  async function change(run){
    var r = null; try { r = await run(); } catch (e) {}
    if (!r || r.error) { toast('That did not save. Try again.'); return false; }
    await CH.refresh(); paintPages(); return true;
  }
  function partMenu(cid, b){
    var p = data.parts.find(function(x){ return x.id === b.dataset.p; }); if (!p) return;
    if (p.project_id && window.PJ) { PJ.openPart(cid, p.project_id, p.id); return; }   // a part of a project has its own page
    var c = sb(), items = ['todo', 'doing', 'done'].filter(function(s){ return s !== p.status; }).map(function(s){ return { label: s === 'done' ? 'Mark as done' : s === 'doing' ? 'Working on it' : 'Not started', icon: s === 'done' ? 'check' : 'edit', run: function(){ change(function(){ return c.from('collab_parts').update({ status: s }).eq('id', p.id); }); } }; });
    if (canEdit(cid)) items.push({ label: 'Change this part', icon: 'users', run: function(){ partForm(cid, p); } }, { label: 'Remove', icon: 'x', danger: true, run: async function(){ if (await LW.confirm('Remove this part?', p.title, 'Remove', true)) change(function(){ return c.from('collab_parts').delete().eq('id', p.id); }); } });
    b.title = p.title; LW.menu(b, items); b.removeAttribute('title');
  }
  async function partForm(cid, p){
    var m = meta(cid) || {}, my = myId();
    var who = [['', 'Nobody yet']].concat((m.members || []).filter(function(x){ return x.otherUserId; }).map(function(x){ return [x.otherUserId, x.mine ? 'You' : x.name]; }));
    var o = await LW.form(p ? 'Change this part' : 'Add a part', [{ name: 'title', label: 'What needs doing', value: p ? p.title : '', placeholder: 'Introduction' }, { name: 'user', label: 'Who is doing it', type: 'select', options: who, value: p ? p.user_id || '' : '' }], p ? 'Save' : 'Add');
    if (!o) return; var title = String(o.title || '').trim().slice(0, 120); if (!title) { toast('Write what needs doing.'); return; }
    var c = sb(), row = { title: title, user_id: o.user || null };
    var ok = await change(function(){ return p ? c.from('collab_parts').update(row).eq('id', p.id) : c.from('collab_parts').insert(Object.assign({ collab_id: cid }, row)); });
    if (ok && row.user_id && row.user_id !== my && (!p || p.user_id !== row.user_id)) CW.notify([row.user_id], { type: 'cw_new', title: m.name || 'Your group', message: 'Your part: ' + title, collabId: cid });
  }
  // Everyone looking sees a change at once
  var live = { cid: null, ch: null };
  function watch(cid){
    if (live.cid === cid) return; var c = sb(), old = live.ch; live = { cid: cid, ch: null };
    if (old && c) setTimeout(function(){ try { Promise.resolve(c.removeChannel(old)).catch(function(){}); } catch (e) {} }, 0);
    if (!cid || !c) return; var t = null;
    try { live.ch = c.channel('parts:' + cid).on('postgres_changes', { event: '*', schema: 'public', table: 'collab_parts', filter: 'collab_id=eq.' + cid }, function(){ clearTimeout(t); t = setTimeout(function(){ CH.refresh().then(paintPages); }, 250); }).subscribe(); } catch (e) {}
  }
  var partPage = null;
  CH.openParts = function(cid){
    var p = CW.page({ title: 'Who is doing what', onClose: function(){ partPage = null; if (!ovOn) watch(null); } });
    backable(p);
    partPage = { cid: cid, p: p }; p.body.classList.add('ch-parts'); paintPages(); watch(cid); CH.refresh().then(paintPages);
  };
  function paintPages(){
    if (partPage && !partPage.p.closed) { partPage.p.body.innerHTML = partsHTML(partPage.cid); bindParts(partPage.p.body, partPage.cid); }
    var v = $('ch-pcount'); if (v) v.textContent = countText(v.dataset.c);
    paintOv();
  }
  function countText(cid){ var l = partsOf(cid); return l.length ? l.filter(function(x){ return x.status === 'done'; }).length + ' of ' + l.length + ' done' : ''; }
  CH.countHTML = function(cid){ load(); setTimeout(function(){ var v = $('ch-pcount'); if (v) { v.dataset.c = cid; v.textContent = countText(cid); } }, 40); return { id: 'ch-pcount', text: countText(cid) }; };

  /* ---------------- computers: Overview, Chat, Files, Calls above an open group ---------------- */
  var ovOn = false, ovCid = null;
  function ovHTML(cid){
    var m = meta(cid) || {}, up = upcoming(cid), f = data.files.find(function(x){ return x.convo_id === cid; });
    var call = data.calls.filter(function(x){ return x.cid === cid; }).sort(function(a, b){ return Date.parse(a.m.starts_at) - Date.parse(b.m.starts_at); })[0], w = call && whenOf(call.m.starts_at), plan = window.CW && CW.allows(cid, 'schedule');
    var pj = ((window.PJ && PJ.listOf[cid] && PJ.listOf[cid].l) || []).filter(function(x){ return !x.submitted_at; })[0];
    return (pj ? '<div class="ch-sec">Project</div><div class="ch-nx"><i>' + svg(DOC, 26) + '</i><span class="tx"><b>' + E(pj.title) + '</b><small>' + E(countText(cid) || 'Not shared out yet') + '</small></span><button type="button" class="ch-l" onclick="PJ.open(\'' + J(cid) + '\',\'' + J(pj.id) + '\')">Open</button></div>' : '') + (up.length ? '<div class="ch-sec">Due next</div>' + up.slice(0, 3).map(function(x, i){ return nextRow(x, i === 0); }).join('') : '') +
      '<div class="ch-sec">Who is doing what</div><div data-parts>' + partsHTML(cid) + '</div>' +
      '<div class="ch-sec">' + (f && f.kind === 'doc' ? 'The report' : 'Shared file') + '</div>' + (f ? '<div class="ch-nx"><i>' + svg(DOC, 26) + '</i><span class="tx"><b>' + E(f.title) + '</b><small>' + E((f.updated_by_name ? f.updated_by_name.split(' ')[0] + ' changed it ' : 'Changed ') + (window.LW && LW.ago ? LW.ago(Date.parse(f.updated_at)) : '')) + '</small></span><button type="button" class="ch-l" onclick="LW.openFile(\'' + J(f.id) + '\')">Open</button></div>' : '<p class="ch-no">No shared file yet.</p>' + (window.CW && CW.allows(cid, 'livefiles') ? '<button type="button" class="ch-l add" onclick="LW.openWorkSheet(\'' + J(cid) + '\')">Start one</button>' : '')) +
      '<div class="ch-sec">Next call</div>' + (call ? '<div class="ch-nx"><span class="w' + (w.today ? ' hot' : '') + '">' + (call.m.state === 'live' ? 'Live<br>now' : E(w.day) + '<br>' + E(w.time)) + '</span><span class="tx"><b>' + E(call.m.title || 'Group call') + '</b><small>' + E(m.name || '') + '</small></span><button type="button" class="ch-l" onclick="openMeetingByCode(\'' + J(call.m.code) + '\')">' + (call.m.state === 'live' ? 'Join' : 'Open') + '</button></div>' : '<p class="ch-no">No call planned.</p>' + (plan ? '<button type="button" class="ch-l add" onclick="groupScheduleCall()">Plan a call</button>' : ''));
  }
  function paintOv(){
    var b = $('ch-ov'); if (!b || !ovOn || !ovCid) return;
    var h = ovHTML(ovCid); if (b._h === h) return; b._h = h;
    var y = b.scrollTop; b.innerHTML = '<div class="in">' + h + '</div>'; bindParts(b, ovCid); b.scrollTop = y;
  }
  CH.tab = function(k){
    var cid = activeConvoId;
    if (k === 'files') { LW.openWorkSheet(cid); return; }
    if (k === 'calls') { CW.openCalls(cid); return; }
    ovOn = k === 'over'; ovCid = cid; dress(true); if (ovOn) { watch(cid); CH.refresh().then(paintOv); } else watch(null);
  };
  function dress(force){
    var ov = $('overlay'), head = ov && ov.querySelector(':scope > .cv-tg-head'), kind = null; try { kind = currentOverlayKind; } catch (e) {}
    var cid = kind === 'conversation' ? activeConvoId : null, on = !!(desk() && head && cid && $('cw-slot') && /^(collab-|c\d{12,}-)/.test(cid) && meta(cid) && meta(cid).icon === 'users');
    var t = $('ch-tabs'), b = $('ch-ov');
    if (cid !== ovCid) { ovOn = false; ovCid = cid; watch(null); }
    if (!on) { if (t) t.remove(); if (b) b.remove(); if (ov) ov.classList.remove('ch-over'); return; }
    if (!t || t.previousElementSibling !== head) { if (t) t.remove(); t = document.createElement('div'); t.id = 'ch-tabs'; t.setAttribute('role', 'tablist'); head.after(t); force = true; }
    if (force) t.innerHTML = [['over', 'Overview'], ['chat', 'Chat'], ['files', 'Files'], ['calls', 'Calls']].map(function(x){ var s = (x[0] === 'over') === ovOn && (x[0] === 'over' || x[0] === 'chat'); return '<button type="button" role="tab" aria-selected="' + s + '" class="' + (s ? 'on' : '') + '" onclick="CH.tab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('');
    if (ov.classList.contains('ch-over') !== ovOn) ov.classList.toggle('ch-over', ovOn);
    if (ovOn && !b) { b = document.createElement('div'); b.id = 'ch-ov'; t.after(b); paintOv(); } else if (!ovOn && b) b.remove();
  }
  var dt = null; function soon(){ if (!dt) dt = setTimeout(function(){ dt = null; dress(); }, 60); }
  (function arm(){ var ov = $('overlay'); if (!ov) { setTimeout(arm, 500); return; } new MutationObserver(soon).observe(ov, { childList: true }); window.addEventListener('resize', soon); })();
})();
