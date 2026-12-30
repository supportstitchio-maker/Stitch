/* Projects: group and solo work with Festus. Loaded after collab-work.js, collab-home.js and tutor-chat.js.
   This file: the shared parts, starting a project, the research plan, sharing out, the project page and one part.
   project-pages.js: rules, times, join up, check, practice, reports, the school's guide.
   project-data.js and project-stats.js: the data and results, loaded when they are first needed. */
(function(){
  if (window.PJ) return;
  var PJ = window.PJ = { V: '20261230h1' };
  var $ = function(i){ return document.getElementById(i); };
  var E = PJ.E = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var desk = PJ.desk = function(){ return window.innerWidth >= 1100; };
  var sb = PJ.sb = function(){ return typeof getSupabaseClient === 'function' ? getSupabaseClient() : null; };
  var toast = PJ.toast = function(t){ if (window.LW) LW.toast(t); };
  var meta = PJ.meta = function(id){ return (typeof convoMeta !== 'undefined' && convoMeta[id]) || null; };
  var myId = PJ.myId = function(){ try { return (_cachedAuthUser && _cachedAuthUser.id) || LW.me().id; } catch (e) { return ''; } };
  var first = PJ.first = function(n){ return String(n || '').trim().split(/\s+/)[0] || ''; };
  var words = PJ.words = function(t){ var m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; };
  var num = PJ.num = function(n){ return Number(n || 0).toLocaleString('en-US'); };
  var plural = PJ.plural = function(n, a, b){ return n + ' ' + (n === 1 ? a : b || a + 's'); };
  var arr = PJ.arr = function(x){ return Array.isArray(x) ? x : []; };
  var txt = PJ.txt = function(x, n){ return typeof x === 'string' || typeof x === 'number' ? String(x).replace(/\s*\u2014\s*/g, ', ').trim().slice(0, n || 300) : ''; };

  /* ---------------- icons and rows ---------------- */
  var P = PJ.P = {
    doc: 'M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 16h4', words: 'M5 6h14M9 6v13M15 6v13M7 19h4M13 19h4', people: 'M9 6a3 3 0 110 6 3 3 0 010-6M3.500 19c.8-3 2.900-4.500 5.500-4.500s4.700 1.500 5.500 4.500M17 7.700a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600M16.500 14.700c2 .1 3.500 1.300 4 3.800',
    warn: 'M12 3.500a8.500 8.500 0 110 17 8.500 8.500 0 010-17M12 7.700v5M12 15.800v.3', ok: 'M5 12.500l4.500 4.500L19 7.500', calendar: 'M7 5.500h10a3 3 0 013 3V17a3 3 0 01-3 3H7a3 3 0 01-3-3V8.500a3 3 0 013-3zM4 10h16M8.500 3.500v4M15.500 3.500v4', lock: 'M8 10.500h8a3 3 0 013 3V17a3 3 0 01-3 3H8a3 3 0 01-3-3v-3.500a3 3 0 013-3zM8.500 10.500V8a3.500 3.500 0 017 0v2.500',
    swap: 'M5 8.500h13l-3-3M19 15.500H6l3 3', plus: 'M12 5v14M5 12h14', vid: 'M6.500 6.500h6a3 3 0 013 3v5a3 3 0 01-3 3h-6a3 3 0 01-3-3v-5a3 3 0 013-3zM15.500 11l5-3v8l-5-3', clock: 'M12 3.500a8.500 8.500 0 110 17 8.500 8.500 0 010-17M12 7.500V12l3 2', check: 'M8.500 4h7A4.500 4.500 0 0120 8.500v7a4.500 4.500 0 01-4.500 4.500h-7A4.500 4.500 0 014 15.500v-7A4.500 4.500 0 018.500 4zM8.500 12.200l2.500 2.500 4.600-5',
    user: 'M12 4.800a3.700 3.700 0 110 7.400 3.700 3.700 0 010-7.400M5 20c1.200-3.700 3.700-5.500 7-5.500s5.800 1.800 7 5.500', chat: 'M5 5h14a1.500 1.500 0 011.500 1.500v9A1.500 1.500 0 0119 17h-7l-4.500 3.500V17H5a1.500 1.500 0 01-1.500-1.500v-9A1.500 1.500 0 015 5zM8 9.500h8M8 12.700h5', go: 'M9.500 6l6 6-6 6', split: 'M6.500 4.700a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600M6.500 14.700a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600M12.500 7H20M12.500 17H20M12.500 12H17',
    look: 'M13 3.500H7A1.500 1.500 0 005.500 5v14A1.500 1.500 0 007 20.500h4M13 3.500l4.500 4.500v2M15.500 12a3.500 3.500 0 110 7 3.500 3.500 0 010-7M18.200 18.200l2.300 2.300', mic: 'M12 3.500a3 3 0 013 3v5a3 3 0 01-6 0v-5a3 3 0 013-3zM5.500 11.500a6.500 6.500 0 0013 0M12 18v2.500', dia: 'M12 3.500a2 2 0 110 4 2 2 0 010-4M6 16.500a2 2 0 110 4 2 2 0 010-4M18 16.500a2 2 0 110 4 2 2 0 010-4M12 7.500V12M6 16.500V12h12v4.500', card: 'M6 8h8.500A2.500 2.500 0 0117 10.500v6a2.500 2.500 0 01-2.500 2.500H6a2.500 2.500 0 01-2.500-2.500v-6A2.500 2.500 0 016 8zM7 5h11.500A2 2 0 0120.500 7v8.500',
    x: 'M7 7l10 10M17 7L7 17', bars: 'M4.500 19.500h15M7.500 16.500v-4M12 16.500v-10M16.500 16.500v-7', hash: 'M9.500 4.500l-1.700 15M16.200 4.500l-1.700 15M5 9.300h14.500M4.500 14.700H19', grip: 'M6 9.500h12M6 14.500h12', up: 'M12 15.500V4.500M7.500 9L12 4.500 16.500 9M4.500 15.500v2.500a2 2 0 002 2h11a2 2 0 002-2v-2.500', cam: 'M6 6.500h2l1.500-2h5l1.500 2h2a2 2 0 012 2V17a2 2 0 01-2 2H6a2 2 0 01-2-2V8.500a2 2 0 012-2zM12 9.200a3.300 3.300 0 110 6.600 3.300 3.300 0 010-6.600', list: 'M5 7h.1M5 12h.1M5 17h.1M9 7h10M9 12h10M9 17h10', set: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', aim: 'M12 3.500a8.500 8.500 0 110 17 8.500 8.500 0 010-17M12 8a4 4 0 110 8 4 4 0 010-8M12 12h.01', bin: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13',
    share: 'M6.500 9.700a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600M17 4.200a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600M17 15.200a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600M8.600 11l6.300-3.400M8.600 13l6.300 3.400'
  };
  var svg = PJ.svg = function(k, s, w){ return '<svg viewBox="0 0 24 24" width="' + (s || 22) + '" height="' + (s || 22) + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (P[k] || P.doc) + '"/></svg>'; };
  var ic = PJ.ic = function(k, on){ return '<span class="pj-ic' + (on ? ' on' : '') + '">' + svg(k) + '</span>'; };
  var h = PJ.h = function(t){ return '<div class="pj-h">' + E(t) + '</div>'; };
  /* o: act (what tapping does), arg, end (right side), cls */
  var row = PJ.row = function(left, b, sub, o){ o = o || {}; var tag = o.act ? 'button type="button" data-a="' + o.act + '"' + (o.arg != null ? ' data-v="' + E(o.arg) + '"' : '') : 'div'; return '<' + tag + ' class="pj-r' + (o.cls ? ' ' + o.cls : '') + '">' + left + '<span class="tx"><b>' + b + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (o.end != null ? '<em>' + o.end + '</em>' : o.act ? '<em class="go">' + svg('go', 17) + '</em>' : '') + '</' + (o.act ? 'button' : 'div') + '>'; };
  var pill = PJ.pill = function(t){ return '<span class="pj-o">' + E(t) + '</span>'; };
  var link = PJ.link = function(k, t, act, arg){ return '<button type="button" class="pj-l" data-a="' + act + '"' + (arg != null ? ' data-v="' + E(arg) + '"' : '') + '>' + svg(k, 19) + '<span>' + t + '</span></button>'; };
  var say = PJ.say = function(pose, t, big){ return '<div class="pj-say' + (big ? ' big' : '') + '">' + (window.TUS ? TUS.img(pose) : '') + '<div>' + t + '</div></div>'; };
  var note = PJ.note = function(t){ return '<div class="pj-n">' + t + '</div>'; };
  var bar = PJ.bar = function(p){ return '<i class="pj-bar"><s style="width:' + Math.max(0, Math.min(100, p || 0)) + '%"></s></i>'; };
  var cols = PJ.cols = function(a, b){ return '<div class="pj-2"><div>' + a + '</div><div>' + b + '</div></div>'; };
  PJ.waiting = function(pose, t){ return '<div class="pj-wait">' + (window.TUS ? TUS.img(pose) : '') + '<b>' + E(t) + '</b><span class="pj-dots"><i></i><i></i><i></i></span></div>'; };

  /* ---------------- dates ---------------- */
  var DAY = 864e5;
  function day0(d){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function gap(iso){ return Math.round((day0(new Date(iso)) - day0(new Date())) / DAY); }
  var dayName = PJ.dayName = function(iso){ if (!iso) return ''; var d = new Date(iso), g = gap(iso); return g === 0 ? 'Today' : g === 1 ? 'Tomorrow' : g === -1 ? 'Yesterday' : g > 1 && g < 7 ? d.toLocaleDateString('en-GB', { weekday: 'long' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  var shortDay = PJ.shortDay = function(iso){ var d = new Date(iso), g = gap(iso); return g === 0 ? 'Today' : g > 0 && g < 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  var clock = PJ.clock = function(iso){ return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', ''); };
  var when = PJ.when = function(iso){ return iso ? dayName(iso) + ' at ' + clock(iso) : ''; };
  var mid = PJ.mid = function(s){ return s.replace(/^(Today|Tomorrow|Yesterday)/, function(x){ return x.toLowerCase(); }); };   // the same words inside a sentence
  var toInput = PJ.toInput = function(iso){ if (!iso) return ''; var d = new Date(iso), p = function(n){ return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  var fromInput = PJ.fromInput = function(v){ var d = v ? new Date(v) : null; return d && !isNaN(d) ? d.toISOString() : null; };

  /* ---------------- what we know about the open project ---------------- */
  var S = PJ.S = { p: null, parts: [], people: [], items: [], logs: [], data: undefined, form: undefined, answers: 0 }, listOf = PJ.listOf = {}, open = PJ.pages = [];
  var canStart = PJ.canStart = function(cid){ var m = meta(cid) || {}; return !!(window.CW && CW.isAdmin(cid)) || !!(m.parentId && (m.members || []).some(function(x){ return x.mine; })); };
  var admin = PJ.admin = function(){ return !!S.p && canStart(S.p.collab_id); };
  var team = PJ.team = function(){ var my = myId(); return ((meta(S.p && S.p.collab_id) || {}).members || []).map(function(m){ return { id: m.mine ? my : m.otherUserId, name: m.name || 'Someone', photo: m.photo, mine: !!m.mine }; }).filter(function(m){ return m.id; }); };
  var who = PJ.who = function(id){ return team().filter(function(m){ return m.id === id; })[0] || null; };
  var nameOf = PJ.nameOf = function(id){ var m = who(id); return !id ? 'Nobody yet' : m ? (m.mine ? 'You' : first(m.name)) : 'Someone who left'; };
  var solo = PJ.solo = function(){ return team().length < 2; };
  var av = PJ.av = function(id, s){ var m = who(id); return '<span class="pj-av" style="width:' + (s || 34) + 'px;height:' + (s || 34) + 'px">' + (m && typeof avatarMediaHTML === 'function' ? avatarMediaHTML(m.photo, 'user', 'w-4 h-4', m.name) : svg('user', 18)) + '</span>'; };
  var me = PJ.me = function(){ var my = myId(); return S.people.filter(function(x){ return x.user_id === my; })[0] || { votes: {}, ready: {}, times: null }; };
  var finalYear = PJ.finalYear = function(){ return !!S.p && S.p.kind === 'final'; };
  var parts = PJ.parts = function(){ return S.parts.slice().sort(function(a, b){ return a.seq - b.seq || (a.created_at < b.created_at ? -1 : 1); }); };
  var allDone = PJ.allDone = function(){ return S.parts.length > 0 && S.parts.every(function(p){ return p.status === 'done'; }); };
  var left = PJ.left = function(k){ return S.items.filter(function(i){ return i.kind === k && !i.done; }); };
  PJ.stage = function(){ if (S.p.submitted_at) return 7; if (!S.parts.length) return S.p.brief.seen ? 2 : 1; if (!allDone()) return 3; if (!S.p.report.joined_at || left('fit').length || left('vote').length) return 4; if (!S.p.checks.at || left('check').length) return 5; return 6; };

  var NOT_ON = 'Projects are not switched on yet. Please try again later.';
  var missing = function(e){ var m = String((e && e.message) || ''); return !!e && (e.code === '42P01' || e.code === 'PGRST205' || e.code === '42703' && /project_id/.test(m) || /(collab_projects|project_\w+)/.test(m) && /does not exist|find the table|schema cache/i.test(m)); };
  var fail = PJ.fail = function(e, t){ if (e && PJ.getPass && (e.pass || /pass_needed/.test(String(e.message || '')))) { PJ.getPass(); return; } console.warn('project', e); toast(missing(e) ? NOT_ON : e && e.plain ? e.message : t || 'That did not save. Check your connection and try again.'); };
  var plain = PJ.plain = function(m){ var e = new Error(m); e.plain = true; return e; };
  var rows = PJ.rows = async function(q){ var r = await q; if (r.error) throw r.error; return r.data || []; };
  PJ.list = async function(cid, force){
    var hit = listOf[cid]; if (hit && !force && Date.now() - hit.t < 60000) return hit.l; var c = sb(); if (!c) return [];
    try { var l = await rows(c.from('collab_projects').select('id,collab_id,kind,title,due_at,submitted_at,created_at').eq('collab_id', cid).order('created_at', { ascending: false }).limit(30)); listOf[cid] = { t: Date.now(), l: l }; return l; }
    catch (e) { listOf[cid] = { t: Date.now(), l: (hit && hit.l) || [], bad: missing(e), off: !missing(e) }; return listOf[cid].l; }
  };
  var load = PJ.load = async function(id){
    var c = sb(); if (!c) throw new Error('offline');
    var o = await Promise.all([rows(c.from('collab_projects').select('*').eq('id', id).limit(1)), rows(c.from('collab_parts').select('*').eq('project_id', id).order('seq', { ascending: true }).limit(60)), rows(c.from('project_people').select('*').eq('project_id', id).limit(200)), rows(c.from('project_items').select('*').eq('project_id', id).order('created_at', { ascending: true }).limit(200)), rows(c.from('project_log').select('*').eq('project_id', id).order('created_at', { ascending: false }).limit(100))]);
    if (!o[0][0]) throw plain('This project is not here any more.');
    if (!S.p || S.p.id !== id) { S.data = undefined; S.form = undefined; S.answers = 0; }
    S.p = o[0][0]; ['brief', 'settings', 'report', 'checks'].forEach(function(k){ S.p[k] = S.p[k] || {}; }); S.p.rules = arr(S.p.rules); S.parts = o[1]; S.people = o[2]; S.items = o[3]; S.logs = o[4];
    if (PJ.loadPass) await PJ.loadPass(id);
  };
  /* Everyone looking sees a change at once. A page where someone is typing is never painted over */
  var paint = PJ.paint = function(){ open.slice().forEach(function(p){ if (p.closed || !p.draw || p.keep) return; var a = document.activeElement; if (a && p.body.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; var y = p.body.scrollTop; p.draw(); p.body.scrollTop = y; }); };
  var again = PJ.again = async function(){ if (!S.p) return; try { await load(S.p.id); paint(); } catch (e) { console.warn('project', e); } if (PJ.bars) PJ.bars(); };
  var live = { id: null, ch: null, t: null };
  function watch(){
    var id = open.length && S.p ? S.p.id : null, c = sb(); if (live.id === id) return;
    var old = live.ch; live.id = id; live.ch = null; if (old && c) setTimeout(function(){ try { Promise.resolve(c.removeChannel(old)).catch(function(){}); } catch (e) {} }, 0);
    if (!id || !c) return; var hit = function(){ clearTimeout(live.t); live.t = setTimeout(again, 400); };
    try { var ch = c.channel('project:' + id); ch.on('postgres_changes', { event: '*', schema: 'public', table: 'collab_projects', filter: 'id=eq.' + id }, hit); ['collab_parts', 'project_people', 'project_items'].forEach(function(t){ ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: 'project_id=eq.' + id }, hit); }); if (window.PASS_ON) ch.on('postgres_changes', { event: '*', schema: 'public', table: 'project_passes', filter: 'project_id=eq.' + id }, hit); live.ch = ch.subscribe(); } catch (e) {}
  }

  /* ---------------- saving ---------------- */
  var ok = function(r){ if (r.error) throw r.error; return r.data; };
  var saveP = PJ.saveP = async function(o){ ok(await sb().from('collab_projects').update(o).eq('id', S.p.id)); Object.assign(S.p, o); delete listOf[S.p.collab_id]; };
  var savePart = PJ.savePart = async function(id, o){ ok(await sb().from('collab_parts').update(o).eq('id', id)); var p = S.parts.filter(function(x){ return x.id === id; })[0]; if (p) Object.assign(p, o); if (window.CH) CH.refresh(); };
  PJ.saveMe = async function(o){ ok(await sb().from('project_people').upsert(Object.assign({ project_id: S.p.id, user_id: myId(), updated_at: new Date().toISOString() }, o), { onConflict: 'project_id,user_id' })); var m = me(); if (m.user_id) Object.assign(m, o); else S.people.push(Object.assign({ project_id: S.p.id, user_id: myId(), votes: {}, ready: {} }, o)); };
  PJ.addItems = async function(l){ if (l.length) ok(await sb().from('project_items').insert(l.map(function(x){ return Object.assign({ project_id: S.p.id }, x, { title: String(x.title || 'Fix this').slice(0, 200), note: String(x.note || '').slice(0, 1500) }); }))); };
  var doneItem = PJ.doneItem = async function(i, v){ ok(await sb().from('project_items').update({ done: v, done_by: v ? myId() : null }).eq('id', i.id)); i.done = v; i.done_by = v ? myId() : null; };
  PJ.clearItems = async function(k){ ok(await sb().from('project_items').delete().eq('project_id', S.p.id).in('kind', k).eq('done', false)); };
  var log = PJ.log = function(what, festus){ if (!S.p) return; var x = { project_id: S.p.id, user_id: myId(), festus: !!festus, what: String(what).slice(0, 300) }; S.logs.unshift(Object.assign({ created_at: new Date().toISOString() }, x)); try { sb().from('project_log').insert(x).then(function(){}, function(){}); } catch (e) {} };
  var tell = PJ.tell = function(ids, msg, part){ if (window.CW) CW.notify(ids, { type: 'cw_new', title: S.p.title, message: msg, collabId: S.p.collab_id, meta: { projectId: S.p.id, partId: part || null } }); };

  /* ---------------- Festus ---------------- */
  PJ.ask = async function(what, data, images, cid){
    if (navigator.onLine === false) throw plain('You are offline. Connect and try again.');
    var tk = await getAuthAccessToken(); if (!tk) throw plain('Please sign in again to use Festus.');
    var r; try { r = await fetch(SUPABASE_URL + '/functions/v1/project-ai', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk, apikey: SUPABASE_ANON_KEY }, body: JSON.stringify({ do: what, collab: cid || (S.p && S.p.collab_id), project: cid || !S.p ? undefined : S.p.id, data: data, images: images }) }); } catch (e) { throw plain('Festus could not be reached. Check your connection and try again.'); }
    if (r.status === 404) throw plain('Festus is not ready for projects yet. You can still do this yourself.');
    var j = null; try { j = await r.json(); } catch (e) {}
    if (r.status === 402 && j && j.code === 'pass') { var need = plain(j.error); need.pass = true; if (PJ.loadPass && S.p) await PJ.loadPass(S.p.id); throw need; }
    if (!r.ok || !j || !j.data) throw plain((j && j.error) || 'Festus is busy right now. Please try again in a moment.');
    return j.data;
  };
  /* What the students typed in the research plan goes with every question, so he follows it */
  var context = PJ.context = function(){ var b = S.p.brief || {}, pl = b.plan || {}, g = b.guide || {}, rr = function(l){ return arr(l).map(function(w){ return w.t + (w.s ? ': ' + w.s : ''); }); }; return { project: S.p.title, type: finalYear() ? 'final-year project' : 'assignment', due: S.p.due_at || '', wants: rr(b.wants), marks: arr(b.marks), words: b.words || 0, references: b.refs || g.refs || '', school_rules: rr(g.rules), problem: pl.problem || '', aim: pl.aim || '', objectives: arr(pl.objectives).map(function(o){ return { objective: o.t, question: o.q || '', hypothesis: o.h || '', method: o.test || '' }; }), study_area: pl.area || '', people_studied: pl.who || '', sample: pl.sample || '', how_chosen: pl.how || '' }; };
  PJ.partText = function(cut){ var l = parts(), each = Math.floor((cut || 90000) / Math.max(1, l.length)); return l.map(function(p, i){ return { number: i, title: p.title, by: first((who(p.user_id) || {}).name), words: words(p.body), text: p.body.slice(0, each) }; }); };
  PJ.partAt = function(n){ return parts()[Number(n)] || null; };
  /* Runs one job with its button showing it, so nothing can be pressed twice */
  var working = false;
  var busy = PJ.busy = async function(b, label, run){
    if (working) return; working = true; var old = b && b.textContent; if (b) { b.disabled = true; if (label) b.textContent = label; }
    try { return await run(); } catch (e) { fail(e, 'That did not work. Check your connection and try again.'); } finally { working = false; if (b && b.isConnected) { b.disabled = false; if (label && b.textContent === label) b.textContent = old; } }
  };

  /* ---------------- pages ---------------- */
  var acts = {}, armed = false;
  PJ.on = function(o){ Object.assign(acts, o); };
  function place(){
    var d = desk(), r = null; if (d) [$('overlay'), $('screen')].some(function(e){ var q = e && e.getBoundingClientRect(); if (q && q.width > 420 && q.height > 200) { r = q; return true; } return false; });
    open.forEach(function(p){ var s = p.el.style; if (r) { s.left = r.left + 'px'; s.width = r.width + 'px'; s.right = 'auto'; } else { s.left = s.width = s.right = ''; } });
  }
  window.addEventListener('resize', place);
  /* The phone's back button: all project pages share one step in the history, so closing several never closes the chat behind them */
  function arm(){ if (armed || desk() || typeof pushModalBackHandler !== 'function') return; armed = true; pushModalBackHandler(function(){ if (!armed) return; armed = false; popModalBackHandler(true); var t = open[open.length - 1]; if (t) t.close(); if (open.length) arm(); }); }
  function disarm(){ if (armed && !open.length) { armed = false; popModalBackHandler(false); } }
  PJ.page = function(title, draw, o){
    o = o || {}; PJ.css();
    var p = CW.page({ title: title, root: 'Messaging', onClose: function(){ var i = open.indexOf(p); if (i > -1) open.splice(i, 1); if (p.gone) p.gone(); setTimeout(function(){ disarm(); watch(); }, 0); } });
    p.el.classList.add('pj'); p.draw = null; open.push(p); place(); arm();
    p.el.addEventListener('click', function(e){ var b = e.target.closest('[data-a]'); if (!b || !p.el.contains(b) || b.disabled) return; var f = (p.acts && p.acts[b.dataset.a]) || acts[b.dataset.a]; if (f) f(b.dataset.v, b, p); });
    p.html = function(x){ p.body.innerHTML = '<div class="pj-in' + (o.wide ? ' w' : '') + '">' + x + '</div>'; };
    p.buttons = function(a, b){ p.foot([a && { label: a[0], ghost: true, run: a[1] }, b && { label: b[0], run: b[1] }]); p.el.querySelector('.cw-ft').classList.toggle('one', !(a && b)); };
    if (draw) { p.draw = function(){ if (!p.closed) draw(p); }; draw(p); }
    watch(); return p;
  };
  var closeAll = PJ.closeAll = function(){ open.slice().reverse().forEach(function(p){ p.close(); }); };
  var leave = PJ.leave = function(then){ var n = armed; closeAll(); setTimeout(then, n ? 260 : 40); };   // close the pages, then do something in the app behind them
  PJ.readFile = async function(accept){
    var f = await LW.pickFile(accept || '.pdf,.docx,.pptx,.txt'); if (!f) return null;
    if (f.size > 25 * 1024 * 1024) { toast('That file is too big. Use one under 25 MB.'); return null; }
    toast('Reading ' + f.name); var t = '';
    try { t = /\.txt$/i.test(f.name) ? await f.text() : await extractTextFromFile(f); } catch (e) { console.warn(e); toast('That file could not be read. Try a PDF or Word file, or paste the text.'); return null; }
    t = String(t || '').replace(/\u0000/g, '').trim(); if (t.length < 20) { toast('There are no words in that file. If it is a photo or a scan, type or paste the text.'); return null; }
    return { name: f.name, text: t };
  };
  var copy = PJ.copy = async function(t, html){ try { if (html && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([t], { type: 'text/plain' }) })]); else await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('It could not be copied. Press and hold the words to copy them.'); } };
  PJ.copySheet = function(title, t){ var s = LW.sheet({ title: title, html: '<div class="pj-doc open">' + E(t).replace(/\n/g, '<br>') + '</div><div class="lw-actions"><button type="button" class="lw-btn p" data-o>Copy</button></div>' }); s.body.querySelector('[data-o]').onclick = async function(){ await copy(t); s.close(); }; };
  /* a sheet to paste something or upload it, then one job */
  PJ.paste = function(title, label, hint, go, going, run){
    var s = LW.sheet({ title: title, html: '<label class="lw-field">' + E(label) + '<textarea rows="7" placeholder="' + E(hint || '') + '"></textarea></label><div class="lw-actions"><button type="button" class="lw-btn g" data-u>Upload</button><button type="button" class="lw-btn p" data-o>' + E(go) + '</button></div>' }), t = s.body.querySelector('textarea');
    s.body.querySelector('[data-u]').onclick = async function(){ var f = await PJ.readFile(); if (f && !s.closed) t.value = f.text.slice(0, 60000); };
    s.body.querySelector('[data-o]').onclick = function(){ var v = t.value.trim(); if (v.length < 5) { toast('Type or paste it first.'); t.focus(); return; } busy(this, going, async function(){ if (await run(v) !== false) s.close(); }); };
  };

  /* ================= opening ================= */
  PJ.open = async function(cid, id){
    if (!cid || !window.CW) return;
    if (!id) {
      var l = await PJ.list(cid, true), st = listOf[cid] || {}; if (st.bad) { toast(NOT_ON); return; } if (st.off && !l.length) { toast('The project did not open. Check your connection and try again.'); return; }
      var on = l.filter(function(x){ return !x.submitted_at; })[0] || l[0]; if (!on) { if (canStart(cid)) PJ.start(cid); else toast('No project yet. The group\u2019s admin can start one.'); return; } id = on.id;
    }
    try { await load(id); } catch (e) { fail(e, 'The project did not open. Check your connection and try again.'); return; }
    closeAll(); PJ.home(); if (PJ.passOpened) PJ.passOpened();
  };
  PJ.openPart = async function(cid, id, part){ await PJ.open(cid, id); if (part && open.length && S.parts.some(function(p){ return p.id === part; })) PJ.part(part); };
  /* Every project this person is in, and starting one alone */
  PJ.mine = async function(){
    var l = null, bad = false, p = PJ.page('My projects', function(p){
      if (!l) { p.html(PJ.waiting('sit', 'Looking for your projects')); return; }
      p.html(say('wave', l.length ? 'Pick one, or start something new.' : 'Start a project here. I help you plan it, check it and practise. You do the work.') + (l.length ? h('Your projects') + l.map(function(x){ var m = meta(x.collab_id) || {}; return row(ic(x.kind === 'final' ? 'doc' : 'card'), E(x.title), E((m.members || []).length > 1 ? m.name || 'Group' : 'Only you') + (x.submitted_at ? ', submitted' : x.due_at ? ', due ' + E(mid(dayName(x.due_at))) : ''), { act: 'pick', arg: x.collab_id + '|' + x.id }); }).join('') : '') +
        h('Start a new one') + row(ic('user'), 'Alone', 'Only you and Festus', { act: 'alone' }) + row(ic('people'), 'With a group', 'Open the group first, then its name, then Project', { act: 'group' }));
    });
    p.acts = { pick: function(v){ var k = v.split('|'); PJ.open(k[0], k[1]); }, alone: function(){ if (bad) { toast(NOT_ON); return; } PJ.start(null); }, group: function(){ leave(function(){ try { closeOverlay(); } catch (e) {} setTimeout(function(){ try { switchTab(3); inboxFilterTab('collaborations'); } catch (e) {} }, 120); }); } };
    try { l = await rows(sb().from('collab_projects').select('id,collab_id,kind,title,due_at,submitted_at,created_at').order('created_at', { ascending: false }).limit(40)); } catch (e) { bad = missing(e); l = []; toast(bad ? NOT_ON : 'Your projects did not load. Check your connection.'); }
    p.draw();
  };
  /* A solo project is a private group with one person in it, so files, chat and the locks all work the same way */
  async function soloGroup(title){
    var id = 'c' + Date.now() + '-' + Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function(b){ return b.toString(16).padStart(2, '0'); }).join('');
    if (!await collabCreateRemote(id, title.slice(0, 60), null, [], '', 'private')) throw new Error('group not made');
    try { await loadMyCollaborations(); } catch (e) {}
    if (!meta(id)) throw new Error('group not loaded'); return id;
  }

  /* ================= start ================= */
  var RULES = [{ t: 'Reply within a day', s: 'Even if it is only a short yes' }, { t: 'Say early if you will be late', s: 'Not on the last night' }, { t: 'Finish parts a day before', s: 'So there is time to join them up' }, { t: 'Help before you complain', s: 'Ask what is wrong first' }];
  function readBrief(r, text, old){
    var b = Object.assign({}, old, { say: txt(r.say), wants: arr(r.wants).slice(0, 6).map(function(w){ return { t: txt(w && w.t, 90), s: txt(w && w.s, 160), i: txt(w && w.i, 12) }; }), marks: arr(r.marks).filter(function(m){ return m && +m.m > 0; }).slice(0, 8).map(function(m){ return { t: txt(m.t, 60), m: +m.m }; }), unclear: arr(r.unclear).slice(0, 4).map(function(u){ return { t: txt(u && u.t, 90), q: txt(u && u.q, 400) }; }), words: Math.max(0, Math.min(200000, +r.words || 0)), refs: txt(r.refs, 40), text: text.slice(0, 60000), read: 1 });
    var ob = arr(r.objectives).map(function(o){ return txt(o, 220); }).filter(Boolean).slice(0, 8); if (ob.length && !(b.plan && arr(b.plan.objectives).length)) b.plan = Object.assign({}, b.plan, { objectives: ob.map(function(o){ return { t: o }; }) });
    return b;
  }
  PJ.start = function(cid){
    var kind = 'assignment', file = '', text = '', p = PJ.page('New project', function(p){
      var old = function(i, d){ var e = p.body.querySelector(i); return e ? e.value : d || ''; }, v = [old('#pj-tt'), old('#pj-du'), old('#pj-tx', text)];
      var opt = function(k, a, b){ return '<button type="button" class="pj-r" role="radio" aria-checked="' + (kind === k) + '" data-a="kind" data-v="' + k + '"><span class="tx"><b>' + a + '</b><small>' + b + '</small></span><i class="pj-rd' + (kind === k ? ' on' : '') + '"></i></button>'; };
      p.html('<div role="radiogroup" aria-label="What kind of project">' + opt('assignment', 'Assignment', cid ? 'Group work with a due date' : 'Class work with a due date') + opt('final', 'Final-year project', 'Five chapters, a supervisor and a defence') + '</div><label class="pj-f">What is it called?<input id="pj-tt" maxlength="110" placeholder="' + (kind === 'final' ? 'Your topic' : 'Market study') + '" value="' + E(v[0]) + '"></label><label class="pj-f">When do you submit it?<input id="pj-du" type="datetime-local" value="' + E(v[1]) + '"></label>' +
        '<label class="pj-f">' + (kind === 'final' ? 'Paste your topic, objectives or proposal, if you have them' : 'Paste what the lecturer gave you') + '<textarea id="pj-tx" rows="6" placeholder="' + (kind === 'final' ? 'You can also type your objectives later' : 'The full question, with the marks and the date') + '">' + E(v[2]) + '</textarea></label>' + link('up', file ? E(file) : 'Or upload the file', 'file'));
      p.buttons(['Skip', function(b){ make(false, b); }], ['Let Festus read it', function(b){ make(true, b); }]);
    });
    p.keep = true;
    p.acts = { kind: function(k){ kind = k; p.draw(); }, file: async function(){ var f = await PJ.readFile(); if (!f || p.closed) return; file = f.name; p.body.querySelector('#pj-tx').value = f.text.slice(0, 60000); p.draw(); } };
    async function make(read, b){
      var val = function(i){ return p.body.querySelector(i).value.trim(); }, title = val('#pj-tt').slice(0, 110), due = fromInput(val('#pj-du')), body = val('#pj-tx').slice(0, 60000), brief = {};
      if (read && body.length < 20) { toast('Paste the assignment or upload the file first.'); return; }
      if (!read && !title) { toast('Give it a name first.'); p.body.querySelector('#pj-tt').focus(); return; }
      if (due && Date.parse(due) < Date.now()) { toast('That date has already passed.'); return; }
      await busy(b, read ? 'Reading it...' : 'Starting...', async function(){
        if (!cid) cid = await soloGroup(title || 'My project');
        if (read) { var r = await PJ.ask('brief', body, null, cid), g = fromInput(txt(r.due, 20)); brief = readBrief(r, body, {}); title = title || txt(r.title, 110) || 'New project'; if (!due && g && Date.parse(g) > Date.now()) due = g; }
        var ins = ok(await sb().from('collab_projects').insert({ collab_id: cid, kind: kind, title: title, due_at: due, brief: brief, rules: ((meta(cid) || {}).members || []).length < 2 ? [] : RULES }).select('*').single());
        delete listOf[cid]; await load(ins.id); log('Started the project'); if (read) log('Read the instructions', true);
        tell(team().map(function(m){ return m.id; }), 'A new project has started: ' + title);
        closeAll(); setTimeout(function(){ PJ.home(); if (read) PJ.brief(); else if (kind === 'final') PJ.plan(); PJ.bars(true); }, 60);
      });
    }
  };

  /* ================= what they want ================= */
  PJ.brief = function(){
    var p = PJ.page('The assignment', function(p){
      var b = S.p.brief, max = Math.max.apply(null, [1].concat(arr(b.marks).map(function(m){ return m.m; })));
      p.html(cols(say('sit', E(b.say || 'This is what they want.')) + row(ic('calendar'), S.p.due_at ? E(when(S.p.due_at)) : 'No date yet', S.p.due_at ? 'The day you submit' : admin() ? 'Add it with Change' : '') + arr(b.wants).map(function(w){ return row(ic(P[w.i] ? w.i : 'doc'), E(w.t), E(w.s)); }).join(''),
        (arr(b.marks).length ? h('Where the marks are') + b.marks.map(function(m){ return '<div class="pj-m"><span>' + E(m.t) + '</span>' + bar(100 * m.m / max) + '<em>' + m.m + '</em></div>'; }).join('') : '') + (arr(b.unclear).length ? h('Not clear yet') + b.unclear.map(function(u, i){ return row(ic('warn'), E(u.t), 'I wrote a question you can send', { act: 'q', arg: i, end: pill('See it') }); }).join('') : '') + (b.text ? h('Their own words') + '<div class="pj-doc">' + E(b.text.slice(0, 8000)).replace(/\n/g, '<br>') + '</div>' : '')));
      if (!admin()) { p.foot([]); return; }
      p.buttons(['Change', edit], S.parts.length ? ['Done', function(){ p.close(); }] : ['Looks right', function(b2){ busy(b2, null, async function(){ await saveP({ brief: Object.assign({}, S.p.brief, { seen: 1 }) }); p.close(); paint(); PJ.share(); }); }]);
    }, { wide: true });
    p.acts = { q: function(i){ PJ.copySheet('Ask your lecturer', S.p.brief.unclear[+i].q); } };
    async function edit(){ var b = S.p.brief, o = await LW.form('Change the details', [{ name: 't', label: 'Name', value: S.p.title }, { name: 'd', label: 'When you submit', type: 'datetime-local', value: toInput(S.p.due_at) }, { name: 'w', label: 'How many words, if they said', type: 'number', value: b.words || '' }, { name: 'r', label: 'Reference style', value: b.refs || '', placeholder: 'APA, Harvard' }], 'Save'); if (!o) return; if (!String(o.t).trim()) { toast('It needs a name.'); return; } try { await saveP({ title: String(o.t).trim().slice(0, 110), due_at: fromInput(o.d), brief: Object.assign({}, b, { words: Math.max(0, parseInt(o.w, 10) || 0), refs: String(o.r || '').trim().slice(0, 40) }) }); paint(); } catch (e) { fail(e); } }
  };
  function addBrief(){ PJ.paste('The assignment', 'Paste what the lecturer gave you', 'The full question, with the marks and the date', 'Let Festus read it', 'Reading it...', async function(v){ var r = await PJ.ask('brief', v), g = fromInput(txt(r.due, 20)), o = { brief: readBrief(r, v, S.p.brief) }; if (!S.p.due_at && g && Date.parse(g) > Date.now()) o.due_at = g; await saveP(o); log('Read the instructions', true); paint(); PJ.brief(); }); }

  /* ================= research plan: typed by the students, followed by Festus everywhere ================= */
  var TESTS = PJ.TESTS = ['Regression', 't-test', 'ANOVA', 'Chi-square', 'Time series', 'Averages and percentages', 'Interviews'];
  PJ.plan = function(){
    var d = JSON.parse(JSON.stringify(S.p.brief.plan || {})), dirty = false, ed = admin(), ro = ed ? '' : ' readonly'; d.objectives = arr(d.objectives); if (!d.objectives.length && ed) d.objectives = [{ t: '' }];
    var F = [['problem', 'The problem', 'What is wrong or not known, and why it matters', 1], ['aim', 'Main aim', 'To find out how price affects sachet water sales in Kumasi', 1]], G = [['area', 'Where', 'Bantama, Adum and Ayeduase'], ['who', 'Who or what you study', 'Shops that sell sachet water'], ['sample', 'How many', '60 shops'], ['how', 'How you choose them', 'Simple random sampling']];
    var fld = function(f){ return '<label class="pj-f">' + f[1] + (f[3] ? '<textarea rows="3" data-k="' + f[0] + '" placeholder="' + f[2] + '"' + ro + '>' + E(d[f[0]] || '') + '</textarea>' : '<input data-k="' + f[0] + '" maxlength="240" placeholder="' + f[2] + '" value="' + E(d[f[0]] || '') + '"' + ro + '>') + '</label>'; };
    var p = PJ.page('Research plan', function(p){
      p.html(say('front', ed ? 'Type it the way your ' + (finalYear() ? 'supervisor' : 'group') + ' agreed it. I follow this in everything I do.' : 'This is what the group agreed. I follow it in everything I do.') + F.map(fld).join('') + h('Objectives') +
        d.objectives.map(function(o, i){ var at = ' data-o="' + i + '" data-k="'; return '<div class="pj-ob"><div class="t"><b>' + (i + 1) + '</b>' + (ed && d.objectives.length > 1 ? '<button type="button" data-a="rm" data-v="' + i + '" aria-label="Remove objective ' + (i + 1) + '">' + svg('bin', 18) + '</button>' : '') + '</div><textarea rows="2"' + at + 't" aria-label="Objective ' + (i + 1) + '" placeholder="To find how price affects sales"' + ro + '>' + E(o.t || '') + '</textarea><input' + at + 'q" maxlength="300" aria-label="Research question ' + (i + 1) + '" placeholder="The question it answers" value="' + E(o.q || '') + '"' + ro + '><input' + at + 'h" maxlength="300" aria-label="Hypothesis ' + (i + 1) + '" placeholder="Hypothesis, if you have one" value="' + E(o.h || '') + '"' + ro + '><select' + at + 'test" aria-label="How you will answer it"' + (ed ? '' : ' disabled') + '><option value="">How will you answer it?</option>' + TESTS.map(function(t){ return '<option' + (o.test === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' + (o.why ? '<small>' + E(o.why) + '</small>' : '') + '</div>'; }).join('') +
        (ed ? link('plus', 'Add an objective', 'add') + link('look', 'Get them from my chapter one or proposal', 'pull') : '') + h('The people or places') + G.map(fld).join(''));
      if (ed) p.buttons(['Match tests', match], ['Save', save]); else p.foot([]);
    });
    p.keep = true; p.body.addEventListener('input', function(){ dirty = true; });
    function take(){ if (p.closed) return; p.body.querySelectorAll('[data-k]').forEach(function(e){ var o = e.dataset.o != null ? d.objectives[+e.dataset.o] : d; if (o) o[e.dataset.k] = e.value.trim().slice(0, 3000); }); }
    function clean(){ take(); var o = JSON.parse(JSON.stringify(d)); o.objectives = o.objectives.filter(function(x){ return x.t || x.q; }).slice(0, 12); return o; }
    async function save(b){ await busy(b, 'Saving...', async function(){ await saveP({ brief: Object.assign({}, S.p.brief, { plan: clean() }) }); dirty = false; log('Wrote the research plan'); p.close(); paint(); toast('Saved. Festus will follow this.'); }); }
    async function match(b){ var l = clean().objectives; if (!l.length) { toast('Type at least one objective first.'); return; } await busy(b, 'Matching...', async function(){ var r = await PJ.ask('objectives', { objectives: l, plan: context() }); arr(r.items).forEach(function(x, i){ if (!l[i] || !x) return; l[i].q = l[i].q || txt(x.q, 300); if (!l[i].test && TESTS.indexOf(x.test) > -1) { l[i].test = x.test; l[i].why = txt(x.why, 160); } }); d.objectives = l; dirty = true; p.draw(); toast('Check them, then save.'); }); }
    p.acts = {
      add: function(){ take(); if (d.objectives.length >= 12) { toast('Twelve is the most.'); return; } d.objectives.push({ t: '' }); dirty = true; p.draw(); var l = p.body.querySelectorAll('[data-k="t"]'); l[l.length - 1].focus(); },
      rm: function(i){ take(); d.objectives.splice(+i, 1); dirty = true; p.draw(); },
      pull: async function(v, b){ var f = await PJ.readFile(); if (!f || p.closed) return; await busy(b, null, async function(){ toast('Looking for the objectives'); var r = await PJ.ask('objectives', f.text.slice(0, 60000)), n = arr(r.items).filter(function(x){ return x && x.t; }).slice(0, 8).map(function(x){ return { t: txt(x.t, 300), q: txt(x.q, 300), test: TESTS.indexOf(x.test) > -1 ? x.test : '', why: txt(x.why, 160) }; }); if (!n.length) throw plain('No objectives were found in that file. Type them here.'); take(); d.objectives = d.objectives.filter(function(o){ return o.t; }).concat(n).slice(0, 12); dirty = true; p.draw(); }); }
    };
    onClose(p, function(){ if (dirty && ed) saveP({ brief: Object.assign({}, S.p.brief, { plan: clean() }) }).then(paint, fail); });   // going back never loses what was typed
  };
  /* runs just before a page goes, while its boxes are still there */
  var onClose = PJ.onClose = function(p, fn){ var c = p.close; p.close = function(){ if (p.closed) return; try { fn(); } catch (e) { console.warn(e); } c(); }; p.el.querySelector('[data-back]').onclick = function(){ p.close(); }; };

  /* ================= sharing out ================= */
  var CHAPTERS = [['Introduction', 'Background, the problem, objectives, questions, why it matters, scope'], ['Literature review', 'What others found, the theory, and what is still missing'], ['Methodology', 'Design, population, sample, how data was collected and analysed'], ['Results and discussion', 'Tables and graphs for each objective, and what they mean'], ['Summary, conclusion and recommendations', 'Main findings, the answer to each objective, what should be done']];
  PJ.share = function(){
    if (!admin()) { toast('Only the group\u2019s admin can share out the work.'); return; }
    var T = team(), d = [], line = '', due = S.p.due_at ? Date.parse(S.p.due_at) : null, once = S.parts.length > 0, F = finalYear();
    var pick = [['', 'Nobody yet']].concat(T.map(function(m){ return [m.id, m.mine ? 'You' : m.name]; }));
    function dayOf(n){ if (!due) return null; var t = due - n * DAY, now = Date.now(); if (t < now + 36e5) t = now + (due - now) * .6; return new Date(Math.min(due, t)).toISOString(); }
    function chapters(){ var g = arr(S.p.brief.guide && S.p.brief.guide.chapters), now = Date.now(), l = g.length >= 3 ? g.map(function(c){ return [txt(c.t, 110), txt(c.s, 400)]; }) : CHAPTERS; return l.map(function(c, i){ return { t: c[0], s: c[1], u: T.length ? T[i % T.length].id : null, at: due ? new Date(now + (due - now) * .9 * (i + 1) / l.length).toISOString() : null }; }); }
    if (F && !once) { d = chapters(); line = 'Each chapter builds on the one before it, so the dates follow each other.'; }
    var p = PJ.page(F ? 'The chapters' : solo() ? 'Plan the work' : 'Share out the work', function(p){
      p.html(say(d.length ? 'party' : 'front', E(line || (once ? 'Add the parts that are missing.' : solo() ? 'Break the work into small parts, so each day has one thing to finish.' : 'I can suggest a fair way to share it, or you can add the parts yourself. You decide.'))) + d.map(function(x, i){ return row(av(x.u), E(x.t), E((x.u ? nameOf(x.u) : 'Nobody yet') + (x.at ? ', ' + mid(when(x.at)) : '')) + (x.s ? '<br>' + E(x.s) : ''), { act: 'ed', arg: i, cls: 'top' }); }).join('') + link('plus', F ? 'Add a chapter' : 'Add a part', 'new') + (d.length ? note(solo() ? 'Tap a part to change it.' : 'Tap a part to change who does it or when. Nobody is told until you press Share it out.') : ''));
      if (d.length) p.buttons(F ? ['Start again', function(){ d = once ? [] : chapters(); p.draw(); }] : ['Ask again', suggest], [solo() ? 'Start work' : 'Share it out', send]); else if (F) p.buttons(null, ['Add a chapter', function(){ edit(null); }]); else p.buttons(['Later', function(){ p.close(); }], ['Suggest it for me', suggest]);
    });
    async function suggest(b){ await busy(b, 'Thinking...', async function(){ var c = context(); c.people = T.map(function(m){ return first(m.name); }); c.days_left = due ? Math.max(0, Math.floor((due - Date.now()) / DAY)) : 14; if (once) c.already_shared = parts().map(function(x){ return x.title; }); if (S.p.brief.text) c.instructions = S.p.brief.text.slice(0, 20000); var r = await PJ.ask('split', c), n = arr(r.parts).filter(function(x){ return x && x.t; }).slice(0, 10).map(function(x){ var m = T[+x.who] || T[0]; return { t: txt(x.t, 110), s: txt(x.s, 400), u: m ? m.id : null, at: dayOf(Math.max(0, Math.min(200, +x.days || 0))) }; }); if (!n.length) throw plain('Festus could not split this one. Add the parts yourself.'); d = n; line = txt(r.say) || 'This looks fair to me. Change anything you like.'; p.draw(); }); }
    async function edit(i){
      var x = i == null ? { t: '', s: '', u: T.length === 1 ? T[0].id : null, at: due ? dayOf(1) : null } : d[i], gone = false, f = LW.form(i == null ? 'Add a part' : 'Change this part', [{ name: 't', label: 'What needs doing', value: x.t, placeholder: 'Introduction' }, { name: 'u', label: 'Who is doing it', type: 'select', value: x.u || '', options: pick }, { name: 'at', label: 'Finish it by', type: 'datetime-local', value: toInput(x.at) }, { name: 's', label: 'What to do', type: 'textarea', value: x.s, placeholder: 'One or two sentences' }], i == null ? 'Add' : 'Save', i == null ? '' : '<button type="button" class="pj-del">Take this part out</button>');
      cut(function(){ gone = true; }); var o = await f; if (gone) { d.splice(i, 1); p.draw(); return; } if (!o) return; if (!String(o.t).trim()) { toast('Write what needs doing.'); return; }
      var n = { t: String(o.t).trim().slice(0, 110), s: String(o.s || '').trim().slice(0, 1500), u: o.u || null, at: fromInput(o.at) }; if (i == null) d.push(n); else d[i] = n; p.draw();
    }
    p.acts = { ed: function(i){ edit(+i); }, 'new': function(){ edit(null); } };
    async function send(b){ await busy(b, solo() ? 'Saving...' : 'Sharing...', async function(){
      var base = S.parts.reduce(function(m, x){ return Math.max(m, x.seq + 1); }, 0), out = ok(await sb().from('collab_parts').insert(d.map(function(x, i){ return { collab_id: S.p.collab_id, project_id: S.p.id, title: x.t, note: x.s || '', user_id: x.u, due_at: x.at, seq: base + i }; })).select('id,user_id,title')) || [];
      if (!S.p.brief.seen) await saveP({ brief: Object.assign({}, S.p.brief, { seen: 1 }) }); log((solo() ? 'Planned ' : 'Shared out ') + plural(d.length, F ? 'chapter' : 'part'));
      var by = {}; out.forEach(function(x){ if (x.user_id && x.user_id !== myId()) (by[x.user_id] = by[x.user_id] || []).push(x); }); Object.keys(by).forEach(function(u){ tell([u], 'Your part: ' + by[u].map(function(x){ return x.title; }).join(', '), by[u][0].id); });
      p.close(); await again(); if (window.CH) CH.refresh(); toast(solo() ? 'Good. Start with the first one.' : 'Shared. Everyone has been told their part.');
    }); }
  };
  /* the red button at the bottom of a form: closes it and says so */
  function cut(fn){ setTimeout(function(){ var b = document.querySelector('.lw-sheet .pj-del'); if (b) b.onclick = function(){ fn(); b.closest('.lw-sheet').querySelector('[data-x]').click(); }; }, 0); }

  /* ================= the project page ================= */
  var STAGES = ['Read', 'Plan', 'Work', 'Join up', 'Check', 'Submit'];
  function mineNow(){ var my = myId(); return parts().filter(function(p){ return p.user_id === my && p.status !== 'done'; })[0] || null; }
  function isLate(p){ return p.status !== 'done' && p.due_at && Date.parse(p.due_at) < Date.now(); }
  function line(st){
    var l = parts(), d = l.filter(function(p){ return p.status === 'done'; }).length, m = mineNow(), late = l.filter(isLate), A = admin();
    if (st === 7) return ['yay', 'Submitted. You can still open everything here.'];
    if (st === 1) return ['sit', A ? 'Let us start with what they want from you.' : 'Your admin is still setting this up.'];
    if (st === 2) return ['front', A ? (solo() ? 'Next, break it into small parts.' : 'Next, share out the work.') : 'Your admin will share out the work soon.'];
    if (st === 3) return m ? [isLate(m) ? 'sleepy' : 'sit', (d ? (d === 1 ? 'One part is in. ' : d + ' parts are in. ') : '') + (isLate(m) ? 'Yours is late. Open it and tell me what is stopping you.' : 'Yours is next.')] : ['star', late.length && late[0].user_id ? 'Your parts are done. We are waiting for ' + nameOf(late[0].user_id) + '.' : 'You have nothing left to do here. ' + (l.length - d) + ' still to come.'];
    if (st === 4) return ['party', S.p.report.joined_at ? 'It is one report now. A few places still need a person.' : 'All the parts are in. Now we make them one report.'];
    if (st === 5) return ['party', S.p.checks.at ? 'Fix what I found, then check again.' : 'Before you submit, let me check it against what they asked for.'];
    return ['star', 'You are ready. Read it once more, then submit.'];
  }
  function state(x){ if (finalYear() && x.approval) return { sent: 'With supervisor', fixes: 'To fix', approved: 'Approved' }[x.approval]; if (x.status === 'done') return 'Done'; if (isLate(x)) return '<span class="on">Late</span>'; return x.due_at ? E(shortDay(x.due_at)) : x.status === 'doing' ? 'Working' : ''; }
  PJ.home = function(){
    var p = PJ.page(S.p.title, function(p){
      p.title(S.p.title); var st = PJ.stage(), l = parts(), m = mineNow(), F = finalYear(), s = line(st), A = admin(), dn = l.filter(function(x){ return x.status === 'done'; }).length, tag = function(k){ return (PJ.passTag && PJ.passTag(k)) || null; };
      var head = st === 7 ? '' : '<div class="pj-st"><span><b>' + STAGES[st - 1] + '</b>, step ' + st + ' of 6</span><span>' + (S.p.due_at ? 'Due ' + E(mid(when(S.p.due_at))) : '') + '</span></div><div class="pj-sb" aria-hidden="true">' + STAGES.map(function(_, i){ return bar(i + 1 < st ? 100 : i + 1 > st ? 0 : st === 3 ? Math.max(8, 100 * dn / l.length) : 45); }).join('') + '</div>';
      var mine = m && st === 3 ? '<button type="button" class="pj-c" data-a="part" data-v="' + m.id + '">' + ic('doc') + '<span class="tx"><b>' + E(m.title) + '</b><small>Your part' + (m.due_at ? ', due ' + E(mid(when(m.due_at))) : '') + '</small></span>' + pill('Open') + '</button>' : '';
      var ppl = !l.length ? '' : h(F ? 'The chapters' : solo() ? 'Your parts' : 'Who is doing what') + l.map(function(x, i){ return row(solo() ? '<span class="pj-no">' + (i + 1) + '</span>' : av(x.user_id), E(F && !solo() ? (i + 1) + '. ' + x.title : x.title), E(solo() ? (x.body ? num(words(x.body)) + ' words' : 'Nothing written yet') : nameOf(x.user_id)), { act: 'part', arg: x.id, end: state(x) }); }).join('') + (A && st < 7 ? link('plus', F ? 'Add a chapter' : 'Add a part', 'share') : '');
      var fx = left('correction').length, ob = arr((S.p.brief.plan || {}).objectives).length, ag = S.people.filter(function(x){ return x.agreed_at && who(x.user_id); }).length, res = S.data && S.data.result;
      var inn = h('In this project') + (S.p.brief.read || !F ? row(ic('doc'), 'The assignment', S.p.brief.read ? 'What they want and where the marks are' : 'Not read yet', { act: 'brief' }) : '') + row(ic('aim'), 'Research plan', ob ? plural(ob, 'objective') + ', and Festus follows them' : 'Type your objectives and questions', { act: 'plan' }) +
        (F ? row(ic('card'), 'Your school\u2019s guide', S.p.brief.guide ? 'Followed in every chapter' : 'Add it, every school is different', { act: 'guide', end: S.p.brief.guide ? null : tag('guide') }) : '') + (F || S.items.some(function(i){ return i.kind === 'correction'; }) ? row(ic('look'), 'Corrections', fx ? fx + ' left' : 'From your supervisor', { act: 'fixes', end: fx ? null : tag('fixes') }) : '') + row(ic('bars'), 'Your data', res ? 'Results are ready' : 'Add it, collect it and get results', { act: 'data' }) + (ob ? row(ic('check'), 'Objectives and answers', 'Is every one answered?', { act: 'match' }) : '') +
        (solo() ? '' : row(ic('list'), 'Group rules', ag >= team().length ? 'Everyone agreed' : ag + ' of ' + team().length + ' agreed', { act: 'rules' }) + row(ic('calendar'), 'Find a time', 'For a call or a meeting', { act: 'time' }));
      var fin = !l.length ? '' : h('Finishing') + row(ic('split'), 'Join up', S.p.report.joined_at ? 'One report' : 'Put the parts together', { act: 'join' }) + row(ic('look'), 'Check our work', S.p.checks.at ? (left('check').length ? left('check').length + ' to fix' : 'Nothing left to fix') : S.p.brief.read ? 'Against the assignment' : 'Before you submit', { act: 'check', end: tag('check') }) + row(ic('mic'), F ? 'Defence practice' : 'Practise presenting', 'Questions they may ask', { act: 'practise', end: tag('practise') }) + (solo() ? '' : row(ic('people'), 'Who did what', 'The same page for everyone', { act: 'report' })) + row(ic('chat'), 'How we used Festus', F ? 'For your methodology' : 'If your lecturer asks', { act: 'used' });
      p.html(head + cols(say(s[0], E(s[1])) + (PJ.passBox ? PJ.passBox() : '') + mine + (desk() ? inn : ''), ppl + (desk() ? '' : inn) + fin));
      p.buttons(null, st === 1 ? A && [S.p.brief.read ? 'See what they want' : F ? 'Plan the chapters' : solo() ? 'Plan the work' : 'Share out the work', function(){ if (S.p.brief.read) PJ.brief(); else PJ.share(); }] : st === 2 ? A && [F ? 'Plan the chapters' : solo() ? 'Plan the work' : 'Share out the work', function(){ PJ.share(); }] : st === 3 ? m && ['Open my part', function(){ PJ.part(m.id); }] : st === 4 ? ['Join up', function(){ PJ.join(); }] : st === 5 ? ['Check our work', function(){ PJ.check(); }] : st === 6 ? A && ['Submit', function(){ PJ.submit(); }] : ['See the report', function(){ PJ.one(); }]);
    }, { wide: true });
    p.right.innerHTML = (solo() ? '' : '<button type="button" class="cw-b no-circ" data-a="chat" aria-label="Open the chat" title="Chat">' + svg('chat', 23) + '</button>') + '<button type="button" class="cw-b no-circ" data-a="more" aria-label="More" title="More">' + svg('set', 23) + '</button>';
  };
  PJ.on({ part: function(v){ PJ.part(v); }, share: function(){ PJ.share(); }, brief: function(){ if (S.p.brief.read) PJ.brief(); else if (admin()) addBrief(); else toast('Your admin has not added it yet.'); }, more: function(v, b){ more(b); }, chat: function(){ var c = S.p.collab_id; leave(function(){ CW.openChat(c); }); } });
  ['plan', 'guide', 'fixes', 'match', 'rules', 'time', 'join', 'check', 'practise', 'report', 'used', 'one'].forEach(function(k){ var o = {}; o[k] = function(){ PJ[k](); }; PJ.on(o); }); PJ.on({ data: function(){ PJ.data(); } });
  function more(b){
    var c = S.p.collab_id; b.title = S.p.title;
    LW.menu(b, [{ label: 'Festus in this project', icon: 'chevR', run: function(){ PJ.settings(); } }].concat(canStart(c) ? [{ label: 'Start another project', icon: 'plus', run: function(){ PJ.start(solo() ? null : c); } }] : [], (listOf[c] && listOf[c].l.length > 1) ? [{ label: 'Other projects here', icon: 'chevR', run: function(){ others(c); } }] : [], admin() ? [{ label: 'Delete this project', icon: 'x', danger: true, run: async function(){ if (!await LW.confirm('Delete this project?', 'Every part, result and answer in "' + S.p.title + '" goes for everyone.' + (PJ.passShown && PJ.passShown() && PJ.passActive() ? ' The Project Pass on it goes too, and the money does not come back.' : '') + ' This cannot be undone.', 'Delete', true)) return; try { ok(await sb().from('collab_projects').delete().eq('id', S.p.id)); delete listOf[c]; closeAll(); S.p = null; PJ.bars(true); if (window.CH) CH.refresh(); } catch (e) { fail(e); } } }] : [])); b.title = 'More';
  }
  async function others(c){ var l = await PJ.list(c, true), p = PJ.page('Projects', function(p){ p.html(l.map(function(x){ return row(ic(x.kind === 'final' ? 'doc' : 'card'), E(x.title), x.submitted_at ? 'Submitted ' + E(mid(dayName(x.submitted_at))) : x.due_at ? 'Due ' + E(mid(dayName(x.due_at))) : 'No date', { act: 'pick', arg: x.id }); }).join('')); }); p.acts = { pick: function(id){ PJ.open(c, id); } }; }

  /* ================= one part ================= */
  PJ.part = function(id){
    var get = function(){ return S.parts.filter(function(x){ return x.id === id; })[0]; }, x0 = get(); if (!x0) return;
    var my = myId(), can = x0.user_id === my || admin(), body = x0.body, dirty = false, timer = null;
    var p = PJ.page(x0.title, function(p){
      var x = get(); if (!x) { p.close(); return; } if (!dirty) body = x.body; var l = parts(), i = l.indexOf(x), prev = l[i - 1], next = l[i + 1], done = x.status === 'done', mine = x.user_id === my, fx = S.items.filter(function(t){ return t.part_id === id && !t.done && t.kind !== 'vote'; }), mk = arr(S.p.brief.marks).filter(function(m){ return m.t.toLowerCase() === x.title.toLowerCase(); })[0], write = can && !S.p.submitted_at;
      p.title(x.title);
      p.html(note((mine ? 'Your part' : E(nameOf(x.user_id))) + (x.due_at ? ', due ' + E(mid(when(x.due_at))) : '') + (mk ? '. Worth ' + mk.m + ' marks' : '')) + (x.note ? h('Do this') + '<div class="pj-doc open">' + E(x.note).replace(/\n/g, '<br>') + '</div>' : '') + (fx.length ? h('To fix') + fx.map(function(t){ return row('<i class="pj-ck"></i>', E(t.title), E(t.note), { act: 'fixed', arg: t.id, end: '' }); }).join('') : '') +
        '<div class="pj-wh"><span class="pj-h">' + (write ? 'Write it here' : 'What they wrote') + '</span><span id="pj-wc">' + num(words(body)) + ' words</span></div>' + (write ? '<textarea class="pj-w" id="pj-bd" aria-label="Write it here" placeholder="Your own words. You can also upload what you wrote in Word.">' + E(body) + '</textarea>' + link('up', 'Upload from Word or PDF', 'up') : '<div class="pj-doc open">' + (body ? E(body).replace(/\n/g, '<br>') : 'Nothing yet.') + '</div>') +
        (finalYear() && can ? h('With your supervisor') + '<div class="pj-ps">' + [['', 'Not sent'], ['sent', 'Sent'], ['fixes', 'Needs fixing'], ['approved', 'Approved']].map(function(o){ return '<button type="button" class="cw-pill' + (x.approval === o[0] ? ' on' : '') + '" data-a="appr" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' : '') +
        (!solo() && (prev || next) ? h('Before and after') + (prev ? row(av(prev.user_id), E(prev.title), E(nameOf(prev.user_id)) + (prev.status === 'done' ? ', finished' : ', not finished yet'), { act: 'part', arg: prev.id }) : '') + (next ? row(av(next.user_id), E(next.title), E(nameOf(next.user_id)) + ', comes next', { act: 'part', arg: next.id }) : '') : '') +
        (mine && !done ? h('Stuck?') + row(ic('chat'), 'Show me how', 'Festus explains, you do the work', { act: 'how' }) + row(ic('clock'), 'I need more time', admin() ? 'Pick a new day' : 'Ask your admin for a new day', { act: 'late' }) : '') + (admin() ? h(solo() ? 'This part' : 'For the admin') + row(ic('swap'), 'Change this part', solo() ? 'Its name and when it is due' : 'Who does it, and when', { act: 'chg' }) : ''));
      var t = p.body.querySelector('#pj-bd'); if (t) { size(t); t.oninput = function(){ body = t.value.slice(0, 200000); dirty = true; size(t); p.body.querySelector('#pj-wc').textContent = num(words(body)) + ' words'; clearTimeout(timer); timer = setTimeout(function(){ save().catch(function(){}); }, 1500); }; }
      if (!write) p.foot([]); else if (done) p.buttons(null, ['Open it again', function(b){ busy(b, null, async function(){ await savePart(id, { status: 'doing' }); p.draw(); paint(); }); }]); else p.buttons(null, ['I finished', finish]);
    });
    function size(t){ var y = p && p.body ? p.body.scrollTop : 0; t.style.height = 'auto'; t.style.height = Math.min(Math.max(170, t.scrollHeight + 4), desk() ? 640 : 520) + 'px'; if (p && p.body) p.body.scrollTop = y; }
    async function save(){ clearTimeout(timer); if (!dirty) return; var b = body, x = get(); dirty = false; try { await savePart(id, x && x.status === 'todo' && b ? { body: b, status: 'doing' } : { body: b }); } catch (e) { dirty = true; fail(e); throw e; } }
    async function finish(b){ await busy(b, 'Saving...', async function(){
      try { await save(); } catch (e) { return; } var w = words(body);
      if (!w && !await LW.confirm('Nothing written here yet', 'If your part is not writing, like interviews or slides, you can still mark it as finished.', 'Mark as finished')) return;
      await savePart(id, { status: 'done', done_at: new Date().toISOString() }); log('Finished "' + x0.title + '"' + (w ? ', ' + num(w) + ' words' : '')); var l = parts(), n = l[l.indexOf(get()) + 1], end = allDone();
      if (end) tell(team().map(function(m){ return m.id; }), 'Every part is in. It is time to join them up.'); else if (n && n.user_id && n.status !== 'done') tell([n.user_id], first((who(my) || {}).name) + ' finished "' + x0.title + '". You can go on with yours.', n.id);
      p.close(); paint(); toast(end ? 'That was the last part. Now join them up.' : 'Well done. That is saved.');
    }); }
    function partForm(title, x){ return LW.form(title, [{ name: 't', label: 'What needs doing', value: x.title }].concat(solo() ? [] : [{ name: 'u', label: 'Who is doing it', type: 'select', value: x.user_id || '', options: [['', 'Nobody yet']].concat(team().map(function(m){ return [m.id, m.mine ? 'You' : m.name]; })) }], [{ name: 'd', label: 'Finish it by', type: 'datetime-local', value: toInput(x.due_at) }, { name: 'n', label: 'What to do', type: 'textarea', value: x.note }]), 'Save', '<button type="button" class="pj-del">Delete this part</button>'); }
    p.acts = {
      up: async function(){ var f = await PJ.readFile(); if (!f || p.closed) return; if (words(body) && !await LW.confirm('Replace what is here?', 'The words from ' + f.name + ' will take the place of what is written here.', 'Replace')) return; var t = p.body.querySelector('#pj-bd'); if (!t) return; t.value = f.text.slice(0, 200000); t.oninput(); save().catch(function(){}); },
      fixed: function(v){ var t = S.items.filter(function(q){ return q.id === v; })[0]; if (t) doneItem(t, true).then(function(){ log('Fixed: ' + t.title); p.draw(); paint(); }, fail); },
      appr: function(v){ savePart(id, { approval: v }).then(function(){ if (v) log({ sent: 'Sent to the supervisor: ', fixes: 'Got corrections on ', approved: 'Supervisor approved ' }[v] + x0.title); p.draw(); paint(); if (v === 'fixes') PJ.fixes(); }, fail); },
      how: function(){ var ob = arr((S.p.brief.plan || {}).objectives).map(function(o){ return o.t; }).filter(Boolean), q = 'Show me how to do this part of my ' + (finalYear() ? 'final-year project' : 'assignment') + ', step by step, without writing it for me. The project: ' + S.p.title + '. My part: ' + x0.title + (x0.note ? '. ' + x0.note : '') + (ob.length ? '. Our objectives: ' + ob.join('; ') : ''); leave(function(){ TC.open(); setTimeout(function(){ TC.send(q); }, 300); }); },
      late: async function(){ var A = admin(), o = await LW.form('I need more time', [{ name: 'd', label: 'I can finish by', type: 'datetime-local', value: toInput(x0.due_at) }].concat(A ? [] : [{ name: 'w', label: 'Why, in a few words', value: '', placeholder: 'Two sellers were away' }]), A ? 'Save' : 'Ask'); if (!o) return; var at = fromInput(o.d); if (!at) { toast('Pick a day.'); return; } if (Date.parse(at) < Date.now()) { toast('That time has passed.'); return; } if (S.p.due_at && Date.parse(at) > Date.parse(S.p.due_at)) { toast('That is after the whole project is due.'); return; } if (A) { try { await savePart(id, { due_at: at }); p.draw(); paint(); toast('Moved to ' + mid(when(at))); } catch (e) { fail(e); } return; } var ids = CW.adminIds ? CW.adminIds(S.p.collab_id).slice() : []; if (S.p.created_by && ids.indexOf(S.p.created_by) < 0) ids.push(S.p.created_by); tell(ids, first((who(my) || {}).name) + ' asks for more time on "' + x0.title + '", until ' + mid(when(at)) + '.' + (o.w ? ' ' + String(o.w).slice(0, 160) : ''), id); toast('Asked. Your admin can move the day.'); },
      chg: async function(){ var x = get(), was = x.user_id, gone = false, f = partForm('Change this part', x); cut(function(){ gone = true; }); var o = await f; if (gone) { if (!await LW.confirm('Delete this part?', 'What was written in it goes too.', 'Delete', true)) return; try { ok(await sb().from('collab_parts').delete().eq('id', id)); dirty = false; S.parts = S.parts.filter(function(q){ return q.id !== id; }); if (window.CH) CH.refresh(); p.close(); paint(); } catch (e) { fail(e); } return; } if (!o || !String(o.t).trim()) return; try { var nu = solo() ? was : o.u || null; await savePart(id, { title: String(o.t).trim().slice(0, 110), user_id: nu, due_at: fromInput(o.d), note: String(o.n || '').slice(0, 2000) }); if (nu && nu !== was) tell([nu], 'Your part: ' + String(o.t).trim(), id); p.draw(); paint(); } catch (e) { fail(e); } }
    };
    onClose(p, function(){ clearTimeout(timer); if (dirty) save().catch(function(){}); });
  };

  /* ================= the data pages load when needed ================= */
  PJ.dataModule = function(){ return Promise.all([LW.loadScript('/project-stats.js?v=' + PJ.V), LW.loadScript('/project-data.js?v=' + PJ.V)]); };
  PJ.data = async function(to){ try { await PJ.dataModule(); await PJ.openData(to); } catch (e) { fail(e, 'That did not load. Check your connection and try again.'); } };
})();
