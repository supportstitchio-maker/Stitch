/* =====================================================================
   Call tools: everything the Spaces live lectures had, inside normal and
   collaboration calls. Present slides (PDF / PowerPoint), shared whiteboard,
   screen sharing, slides and resources,
   reactions, comments, raise hand and mute everyone.
   Everything travels on the call's own signalling channel (kind "ct_*").
   Collaborations: who may present or draw comes from Member permissions,
   and every incoming signal is checked against the sender's permissions.
   ===================================================================== */
(function(){
  'use strict';
  var CT = window.CT = {};

  /* ---------- small helpers ---------- */
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function $(id){ return document.getElementById(id); }
  function cid(){ try { return callState && callState.convoId; } catch (e) { return null; } }
  function active(){ var c = cid(); try { return !!c && !isMeetingConvo(c); } catch (e) { return !!c; } }
  function myPeer(){ try { return myCallPeerId; } catch (e) { return null; } }
  function myUid(){ try { return myCallUserId; } catch (e) { return null; } }
  function myName(){ try { return (profileData && profileData.name) || 'You'; } catch (e) { return 'You'; } }
  function firstName(n){ return String(n || '').trim().split(/\s+/)[0] || 'Someone'; }
  function peerName(entry){ try { return entry && entry.userId ? callMemberName(entry.userId) : 'Someone'; } catch (e) { return 'Someone'; } }
  function send(p){ try { sendCallSignal(p); } catch (e) {} }
  function toast(t){ try { callToast(t); } catch (e) { try { LW.toast(t); } catch (e2) {} } }
  function isCollabId(c){ return /^(collab-|c\d{12,}-[0-9a-f]{8,}$)/.test(String(c || '')); }
  function can(k){ var c = cid(); return !(window.CW && isCollabId(c)) || CW.allows(c, k); }
  function guard(k){ var c = cid(); if (window.CW && isCollabId(c)) return CW.guard(c, k); return true; }
  function userCan(uid, k){ var c = cid(); if (!(window.CW && isCollabId(c))) return true; return CW.allowsUser(c, k, uid); }
  function isAdminHere(){ var c = cid(); if (window.CW && isCollabId(c)) return CW.isAdmin(c); try { return callCanMuteAll(); } catch (e) { return false; } }
  function initials(n){ var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  function uid8(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var SV = function(d, s, w){ return '<svg viewBox="0 0 24 24" width="' + (s || 22) + '" height="' + (s || 22) + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    present: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    board: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 13V8M9.5 10.5L12 8l2.5 2.5M8 20h8"/>',
    rec: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    comment: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    notes: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    msgs: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>',
    add: '<circle cx="9.5" cy="8" r="3.6"/><path d="M3 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6M19 8v6M16 11h6"/>',
    video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/>',
    voice: '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>',
    muteAll: '<path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.8-1.1"/><path d="M18 11.5a6 6 0 0 1-1 3.3M6 11.5a6 6 0 0 0 9.4 4.9M12 18v3M3 3l18 18"/>',
    flip: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><path d="M9.5 13.5a2.8 2.8 0 0 0 5 1.2M14.5 12.5a2.8 2.8 0 0 0-5-1.2M14.6 15.2v-1.6h-1.6M9.4 10.8v1.6H11"/>',
    pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
    ell: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
    line: '<path d="M5 19L19 5"/>',
    text: '<path d="M5 6V5h14v1M12 5v14M9 19h6"/>',
    erase: '<path d="M8 20h12M5.6 15.6l8.5-8.5a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L12.4 18.4a2 2 0 0 1-1.4.6H8.4a2 2 0 0 1-1.4-.6l-1.4-1.4a1 1 0 0 1 0-1.4z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    prev: '<path d="M15 18l-6-6 6-6"/>',
    next: '<path d="M9 18l6-6-6-6"/>',
    people: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.5-3.3 3-5.2 6-5.2s5.5 1.9 6 5.2"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.4c2.4.2 4 1.8 4.5 4.6"/>',
    hand: '<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11M10 10.5V4.5a1.5 1.5 0 0 1 3 0V10.5M13 10.5V5.5a1.5 1.5 0 0 1 3 0V12M16 11.5V8.5a1.5 1.5 0 0 1 3 0V14c0 3.9-2.7 7-6.5 7-2.6 0-4.3-1.1-5.7-3.2L4.3 14a1.5 1.5 0 0 1 2.5-1.7L7 12.6"/>',
    open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'
  };
  function ic(k, s, w){
    // People and Add people use the app's own people icon
    // Messages uses the app's own Messages icon (the one in the bottom bar)
    if (k === 'msgs' && typeof navLineIcon === 'function') { s = s || 22; try { return String(navLineIcon('messages', '')).replace('<svg', '<svg width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px"'); } catch (e) {} }
    if ((k === 'add' || k === 'people') && typeof membersOutlineIcon === 'function') { s = s || 22; try { return String(membersOutlineIcon('')).replace('<svg', '<svg width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px"'); } catch (e) {} }
    return SV(IC[k] || '', s, w);
  }

  var REACTS = ['clap', 'thumbsUp', 'heart', 'laugh', 'wow', 'party'];
  function emoji(k){ try { return cuEmoji(k); } catch (e) { return ''; } }

  /* ---------- state ---------- */
  var st;
  function fresh(){
    return {
      convo: null,
      view: 'grid',            // 'grid' | 'slides' | 'board' | 'screen'
      owner: null,             // peer id that opened the current view ('me' = this device)
      ownerName: '',
      hidden: false,           // this person tapped "Show people"
      slides: null,            // { type:'pdf'|'pptx', pdf, slides, w, h, cur, total, name, url, ext }
      slidesUrl: null, slidesLoading: null,
      strokes: [], live: {}, lastBy: null,
      tool: 'pen', color: '#111827', width: 3,
      screenStream: null, screenPeer: null, screenAddedTo: {},
      floats: []
    };
  }
  st = fresh();
  function ensureConvo(){ var c = cid(); if (st.convo !== c) { st = fresh(); st.convo = c; loadBoard(); } }
  /* The whiteboard keeps its drawings: closing it, leaving the call screen or ending the call
     never wipes it. Only the eraser, the area delete, Undo or Clear remove things. */
  function boardKey(){ return 'stittch_wb_' + String(st.convo || ''); }
  function loadBoard(){
    try {
      var raw = localStorage.getItem(boardKey()); if (!raw) return;
      var list = JSON.parse(raw);
      if (Array.isArray(list)) st.strokes = list.slice(-1500).filter(function(x){ return x && x.id && Array.isArray(x.p); }).map(function(x){ return clean(x, x.by); });
    } catch (e) {}
  }
  var saveT = null;
  function saveBoard(){
    if (!st.convo) return;
    clearTimeout(saveT);
    var key = boardKey(), list = st.strokes.slice(-1500);
    saveT = setTimeout(function(){ try { if (list.length) localStorage.setItem(key, JSON.stringify(list)); else localStorage.removeItem(key); } catch (e) {} }, 400);
  }

  function mineView(){ return st.owner === 'me'; }
  function viewOn(){ return st.view !== 'grid' && !st.hidden; }

  /* =====================================================================
     More sheet
     ===================================================================== */
  CT.sheetHTML = function(){
    ensureStyles(); ensureConvo();
    var tile = function(k, label, action, on, red){
      return '<button onclick="' + action + '" class="cu-tile2 ctt-tile' + (on ? ' on' : '') + (red ? ' red' : '') + '"><span class="cu-tile2-ic">' + ic(k, 24) + '</span><span>' + esc(label) + '</span></button>';
    };
    var isVideo = callState.type === 'video';
    var canFlip = isVideo && callLocalStream && !callState.camOff && !callState.mediaError && !st.screenStream;
    // One-to-one and ordinary calls: just the call basics. Teaching tools are for collaborations.
    if (!isCollabId(cid())) {
      var one = false; try { one = !isGroupCallConvo(cid()); } catch (e) {}
      return '<div class="cu-bsheet ct-sheet">' +
        '<div class="cu-bsheet-grab"></div>' +
        '<div class="ctt-grid ctt-grid3">' +
          (one && callState.connected ? (isVideo ? tile('voice', 'Switch to voice', 'closeCallMoreSheet();switchCallToVoice()') : tile('video', 'Switch to video', 'closeCallMoreSheet();switchCallToVideo()')) : '') +
          tile('add', 'Add people', 'closeCallMoreSheet();openAddToCall()') +
          tile('msgs', 'Messages', 'closeCallMoreSheet();callBannerMessage()') +
        '</div>' +
      '</div>';
    }
    var muteAll = false; try { muteAll = callCanMuteAll(); } catch (e) {}
    var muted = false; try { muted = !!callEveryoneMuted; } catch (e) {}
    return '<div class="cu-bsheet ct-sheet">' +
      '<div class="cu-bsheet-grab"></div>' +
      // Raise hand on the left, small reactions to its right, all on one line
      '<div class="ct-toprow">' +
        '<button onclick="closeCallMoreSheet();toggleCallHand()" class="ct-hand' + (callState.handRaised ? ' on' : '') + '">' + ic('hand', 18) + '<span>' + (callState.handRaised ? 'Lower hand' : 'Raise hand') + '</span></button>' +
        '<div class="ct-reacts">' + REACTS.map(function(k){ return '<button onclick="CT.react(\'' + k + '\')" class="ct-react" aria-label="React">' + emoji(k) + '</button>'; }).join('') + '</div>' +
      '</div>' +
      '<div class="ctt-grid">' +
        tile('present', st.view === 'slides' && mineView() ? 'Stop presenting' : 'Present slides', 'closeCallMoreSheet();CT.present()', st.view === 'slides' && mineView()) +
        tile('board', st.view === 'board' ? 'Close whiteboard' : 'Whiteboard', 'closeCallMoreSheet();CT.board()', st.view === 'board') +
        tile('screen', st.screenStream ? 'Stop sharing' : 'Share screen', 'closeCallMoreSheet();CT.shareScreen()', !!st.screenStream) +
        tile('file', 'Slides and resources', 'closeCallMoreSheet();CT.resources()') +
        tile('comment', 'Comments', 'closeCallMoreSheet();CT.comment()') +
        tile('notes', 'Call notes', 'closeCallMoreSheet();openCallNotes()') +
        tile('msgs', 'Messages', 'closeCallMoreSheet();callBannerMessage()') +
        tile('add', 'Add people', 'closeCallMoreSheet();openAddToCall()') +
      '</div>' +
    '</div>';
  };

  /* =====================================================================
     Layer drawn over the call stage
     ===================================================================== */
  function stripSig(){
    var out = [];
    try { Object.keys(callPeers).forEach(function(pid){ var e = callPeers[pid]; if (e && e.connected) out.push(pid + (e.hand ? 'h' : '') + (e.camOff ? 'c' : '') + (e.stream ? 's' : '')); }); } catch (e) {}
    try { out.push(callState.camOff ? 'mc' : 'mv'); } catch (e) {}
    return out.join(',');
  }
  function stripHTML(){
    var tiles = [];
    tiles.push('<div class="ct-mini" data-peer="me"><video autoplay playsinline muted></video><span class="ct-mini-i">' + esc(initials(myName())) + '</span><b>You</b></div>');
    try {
      Object.keys(callPeers).forEach(function(pid){
        var e = callPeers[pid]; if (!e || !e.connected) return;
        tiles.push('<div class="ct-mini' + (e.hand ? ' hand' : '') + '" data-peer="' + esc(pid) + '"><video autoplay playsinline muted></video><span class="ct-mini-i">' + esc(initials(peerName(e))) + '</span><b>' + esc(firstName(peerName(e))) + '</b>' + (e.hand ? '<i>' + ic('hand', 13) + '</i>' : '') + '</div>');
      });
    } catch (e) {}
    return '<div class="ct-strip" data-sig="' + esc(stripSig()) + '">' + tiles.join('') + '</div>';
  }

  // The tool views have no top row: the call's own back arrow takes you back (see CT.back)
  function topHTML(){ return ''; }
  function topHTMLOld(label, sub){
    var right = '';
    if (mineView() || (isAdminHere() && st.view !== 'screen')) right += '<button class="ct-tb" onclick="CT.stopView()">Stop</button>';
    right += '<button class="ct-tb ct-tb-g" onclick="CT.hide()" title="Show people">' + ic('people', 17) + '</button>';
    if (label === null) return '<div class="ct-top"><div class="ct-top-l"></div><div class="ct-top-r">' + right + '</div></div>';
    return '<div class="ct-top"><div class="ct-top-l"><span class="ct-live"></span><span class="ct-lbl">' + esc(label) + '</span>' + (sub ? '<span class="ct-sub">' + esc(sub) + '</span>' : '') + '</div><div class="ct-top-r">' + right + '</div></div>';
  }

  function slidesHTML(){
    var s = st.slides;
    var who = mineView() ? 'You are presenting' : (firstName(st.ownerName) + ' is presenting');
    if (!s) return topHTML('Slides', who) + '<div class="ct-main ct-center"><div class="ct-wait">Loading the slides…</div></div>';
    var pos = s.type === 'pdf' ? s.cur : s.cur + 1, total = s.type === 'pdf' ? s.total : s.slides.length;
    var stage = '';
    if (s.type === 'pdf') stage = '<canvas id="ct-slide-canvas" class="ct-slide"></canvas>';
    else if (s.type === 'live') {
      var ls = s.slides[s.cur] || s.slides[0] || { html: '' };
      stage = '<div class="ct-deck" id="ct-deck" style="aspect-ratio:' + s.w + '/' + s.h + '"><div class="ct-deck-in" style="width:' + s.w + 'px;height:' + s.h + 'px">' + ls.html + '</div></div>';
    } else {
      var sl = s.slides[s.cur] || s.slides[0];
      if (sl && sl.html && s.w && typeof pptxSlideStageHtml === 'function') stage = '<div class="ct-pptx">' + pptxSlideStageHtml(sl, s.w, s.h) + '</div>';
      else stage = '<div class="ct-slide ct-fallback"><h4>' + esc(sl ? sl.title : '') + '</h4>' + (sl && sl.bullets && sl.bullets.length ? '<ul>' + sl.bullets.map(function(b){ return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    }
    var nav = '<div class="ct-nav">' + (mineView() ? '<button class="ct-nb" onclick="CT.page(-1)" aria-label="Previous slide">' + ic('prev', 18, 2.2) + '</button>' : '') +
      '<span>Slide ' + pos + ' of ' + total + '</span>' +
      (mineView() ? '<button class="ct-nb" onclick="CT.page(1)" aria-label="Next slide">' + ic('next', 18, 2.2) + '</button>' : '') + '</div>';
    return topHTML('Slides: ' + (s.name || 'Presentation').replace(/\.(pdf|pptx)$/i, ''), who) + '<div class="ct-main ct-center" id="ct-slide-box">' + stage + '</div>' + nav;
  }

  // Same colours, tools and layout as the Spaces whiteboard
  var COLORS = ['#111827', '#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed'];
  var WB_TOOLS = [['hand', 'Pan (move around)'], ['pen', 'Pen (freehand)'], ['rect', 'Square'], ['ell', 'Circle'], ['line', 'Line'], ['text', 'Text'], ['erase', 'Eraser']];
  function wbIcon(t){
    var map = { pen: 'pen', rect: 'square', ell: 'circle', line: 'line', text: 'text', erase: 'eraser' };
    try {
      if (t === 'hand' && typeof wbExtraToolSvg === 'function') return wbExtraToolSvg('hand');
      if (map[t] && typeof wbToolIcon === 'function' && typeof Icon === 'function') return Icon(wbToolIcon(map[t]), t === 'text' ? 'w-5 h-5' : 'w-4 h-4');
    } catch (e) {}
    return ic(t === 'hand' ? 'people' : t, 17);
  }
  function boardHTML(){
    var drawOk = can('board');
    var tb = drawOk ? '<div class="ct-wb-bar">' +
      WB_TOOLS.map(function(t){ return '<button class="ct-wb-b' + (st.tool === t[0] ? ' on' : '') + '" data-tool="' + t[0] + '" onclick="CT.tool(\'' + t[0] + '\')" title="' + t[1] + '" aria-label="' + t[1] + '">' + wbIcon(t[0]) + '</button>'; }).join('') +
      '<i class="ct-wb-sep"></i>' +
      COLORS.map(function(c){ return '<button class="ct-wb-c' + (st.color === c ? ' on' : '') + '" data-col="' + c + '" style="background:' + c + '" onclick="CT.color(\'' + c + '\')" aria-label="Colour"></button>'; }).join('') +
      '<i class="ct-wb-sep"></i>' +
      '<button class="ct-wb-b" onclick="CT.undo()" title="Undo" aria-label="Undo">' + (typeof Icon === 'function' ? Icon('undo', 'w-4 h-4') : ic('undo', 17)) + '</button>' +
      '<button class="ct-wb-b' + (st.tool === 'del' ? ' on' : '') + '" data-tool="del" onclick="CT.tool(\'del\')" title="Select an area to delete" aria-label="Select an area to delete">' + (typeof Icon === 'function' ? Icon('trash', 'w-4 h-4') : ic('trash', 17)) + '</button>' +
      ((mineView() || isAdminHere()) ? '<button class="ct-wb-b" onclick="CT.clearBoard()" title="Clear for everyone" aria-label="Clear for everyone"><span style="font-size:11.5px;font-weight:700">Clear</span></button>' : '') +
      '</div>' : '<div class="ct-wb-bar ct-wb-view"><span class="ct-wb-note">' + esc(firstName(st.ownerName || 'The presenter')) + ' is presenting the whiteboard</span></div>';
    // the presenter's camera, small, at the bottom left of the board
    var ownerPeer = st.owner && st.owner !== 'me' ? st.owner : 'me';
    var ownerNm = ownerPeer === 'me' ? myName() : (st.ownerName || '');
    var pcam = '<div class="ct-mini ct-pcam" data-peer="' + esc(ownerPeer) + '"><video autoplay playsinline muted></video><span class="ct-mini-i">' + esc(initials(ownerNm)) + '</span></div>';
    return topHTML(null) +
      '<div class="ct-main ct-wb" id="ct-board-box">' + tb +
        '<div class="ct-wb-stage" id="ct-board"><canvas id="ct-board-canvas"></canvas><div id="ct-tags"></div>' + pcam +
          '<div class="ct-wb-zoom"><button onclick="CT.zoom(1/1.25)" title="Zoom out" aria-label="Zoom out">&minus;</button><button onclick="CT.fit()" title="Fit everything" id="ct-wb-pct">' + Math.round((st.bv ? st.bv.k : 1) * 100) + '%</button><button onclick="CT.zoom(1.25)" title="Zoom in" aria-label="Zoom in">+</button></div>' +
        '</div>' +
      '</div>';
  }
  function userCanAll(k){ var c = cid(); if (!(window.CW && isCollabId(c))) return true; var m = (convoMeta || {})[c] || {}; var p = m.perms || {}; var v = p[k]; if (!v) v = k === 'board' ? 'everyone' : (k === 'present' ? (m.parentId ? 'everyone' : 'admins') : 'admins'); return v === 'everyone'; }

  function screenHTML(){
    var mine = !!st.screenStream && st.screenPeer === 'me';
    var who = mine ? 'You are sharing your screen' : (firstName(st.ownerName) + ' is sharing their screen');
    // The presenter sees a card, not their own screen (it would repeat itself inside the call)
    if (mine) return topHTML('Screen', who) + '<div class="ct-main ct-center ct-mine"><video id="ct-screen-video" class="ct-screen hidden" autoplay playsinline muted></video>' +
      '<div class="ct-mecard"><span class="ct-mecard-i"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M12 7v6M9.5 9.5L12 7l2.5 2.5"/></svg></span>' +
      '<b>You are presenting your screen</b><span>Everyone on the call can see it</span><button class="ct-stop-share" onclick="CT.shareScreen()">Stop presenting</button></div></div>';
    return topHTML('Screen', who) + '<div class="ct-main ct-center"><span class="ct-who">' + esc(firstName(st.ownerName || 'Someone')) + ' is presenting</span><video id="ct-screen-video" class="ct-screen" autoplay playsinline muted></video></div>';
  }

  function floatsHTML(){
    return '<div class="ct-floats">' + st.floats.map(function(f){
      return f.k === 'r' ? '<div class="ct-float"><span class="ct-fe">' + emoji(f.icon) + '</span><b>' + esc(firstName(f.name)) + '</b></div>'
        : '<div class="ct-float ct-fc"><span class="ct-fav">' + esc(initials(f.name)) + '</span><span><b>' + esc(firstName(f.name)) + '</b><small>' + esc(f.text) + '</small></span></div>';
    }).join('') + '</div>';
  }

  CT.layerHTML = function(){
    ensureStyles(); ensureConvo();
    var inner = '';
    if (viewOn()) {
      // The whiteboard fills the whole call area (no row of people tiles under it)
      inner = '<div class="ct-wrap' + (st.view === 'board' ? ' ct-wrap-full' : '') + '">' + (st.view === 'slides' ? slidesHTML() : st.view === 'board' ? boardHTML() : screenHTML()) + (st.view === 'board' ? '' : stripHTML()) + '</div>';
    } else if (st.view !== 'grid' && st.hidden) {
      var lbl = st.view === 'slides' ? 'Back to the slides' : st.view === 'board' ? 'Back to the whiteboard' : 'Back to the shared screen';
      inner = '<button class="ct-back" onclick="CT.unhide()">' + ic(st.view === 'slides' ? 'present' : st.view === 'board' ? 'board' : 'screen', 17) + '<span>' + lbl + '</span></button>';
    }
    return inner + floatsHTML();
  };

  function paint(){
    var el = $('ct-layer');
    if (!el) return;
    el.innerHTML = CT.layerHTML();
    CT.mount();
  }
  CT.paint = paint;

  CT.mount = function(){
    var scr = $('call-screen'); if (!scr) return;
    ensureConvo();
    // keep the people count at the top right current
    var pn = scr.querySelector('.cu-ppl-n');
    if (pn) { var n = 1; try { Object.keys(callPeers).forEach(function(k){ if (callPeers[k] && callPeers[k].connected) n++; }); } catch (e) {} pn.textContent = n; }
    scr.classList.toggle('ct-on', viewOn());
    if (!viewOn()) return;
    var strip = scr.querySelector('.ct-strip');
    if (strip && strip.dataset.sig !== stripSig()) { var tmp = document.createElement('div'); tmp.innerHTML = stripHTML(); strip.replaceWith(tmp.firstChild); }
    // little live videos in the strip
    scr.querySelectorAll('.ct-mini').forEach(function(t){
      var pid = t.dataset.peer, v = t.querySelector('video'), stream = null, off = false;
      try {
        if (pid === 'me') { stream = callLocalStream; off = callState.camOff || callState.type !== 'video'; }
        else { var e = callPeers[pid]; stream = e && e.stream; off = !e || e.camOff || !(stream && stream.getVideoTracks().length); }
      } catch (er) {}
      if (stream && !off && st.screenPeer !== pid) { if (v.srcObject !== stream) v.srcObject = stream; t.classList.add('vid'); }
      else { v.srcObject = null; t.classList.remove('vid'); }
    });
    if (st.view === 'slides') { renderPdf(); fitDeck(); }
    if (st.view === 'board') initBoard();
    if (st.view === 'screen') {
      var v = $('ct-screen-video');
      if (v) {
        var s = null;
        if (st.screenPeer === 'me') s = st.screenStream;
        else { try { var en = callPeers[st.screenPeer]; s = en && en.stream; } catch (e) {} }
        if (s && v.srcObject !== s) v.srcObject = s;
      }
    }
  };

  CT.hide = function(){ st.hidden = true; paint(); };
  CT.viewOn = function(){ return viewOn(); };
  // Header back arrow while slides, the whiteboard or a shared screen is open:
  // the presenter's own view ends; anyone else steps back to the call (and can return with the pill).
  CT.back = function(){
    if (!viewOn()) return false;
    if (mineView()) CT.stopView(); else CT.hide();
    return true;
  };
  CT.unhide = function(){ st.hidden = false; paint(); };

  function setView(view, owner, ownerName){
    st.view = view; st.owner = owner; st.ownerName = ownerName || ''; st.hidden = false;
    paint();
    try { updateCallMoreSheet(); } catch (e) {}
  }

  CT.stopView = function(){
    if (st.view === 'screen' && st.screenPeer === 'me') { stopScreen(); return; }
    if (!(mineView() || isAdminHere())) return;
    send({ kind: 'ct_view', view: 'grid' });
    if (st.view === 'slides' && mineView()) { st.slides = null; st.slidesUrl = null; }
    setView('grid', null, '');
  };

  /* =====================================================================
     Present slides
     ===================================================================== */
  async function slideLibs(){
    if (typeof lectureEnsureSlideLibs === 'function') return lectureEnsureSlideLibs();
    try { if (window.__stitchLoadLibs) window.__stitchLoadLibs(); } catch (e) {}
    for (var i = 0; i < 80 && !(window.pdfjsLib && window.JSZip); i++) await new Promise(function(r){ setTimeout(r, 250); });
    return !!(window.pdfjsLib && window.JSZip);
  }
  async function openDeck(buf, ext, name){
    if (!(await slideLibs())) throw new Error('The slide viewer is still loading. Try again in a moment.');
    if (ext === 'pdf') {
      var pdf = await pdfjsLib.getDocument({ data: buf }).promise;
      return { type: 'pdf', pdf: pdf, total: pdf.numPages, cur: 1, name: name, ext: 'pdf' };
    }
    var zip = await JSZip.loadAsync(buf);
    var deck = await pptxParseDeck(zip);
    if (!deck.slides.length) throw new Error('No slides found in this file');
    return { type: 'pptx', slides: deck.slides, w: deck.w, h: deck.h, cur: 0, name: name, ext: 'pptx' };
  }
  function extOf(name){ return (String(name || '').split('.').pop() || '').toLowerCase(); }

  CT.present = function(){
    if (!active()) return;
    ensureConvo();
    if (st.view === 'slides' && mineView()) { CT.stopView(); return; }
    if (!guard('present')) return;
    if (st.view === 'screen' && st.screenPeer !== 'me') { toast(firstName(st.ownerName) + ' is sharing their screen'); return; }
    var files = chatFiles().filter(function(f){ return /^(pdf|pptx)$/.test(extOf(f.name)); }).slice(0, 12);
    if (!window.LW || !LW.sheet) { pickDeck(); return; }
    var s = LW.sheet({ title: 'Present slides', html:
      '<div class="lw-list"><button class="lw-li" data-pick><span class="lw-li-ic">' + ic('upload', 20) + '</span><span style="flex:1">Choose a PDF or PowerPoint<small>From your device. Everyone follows your slides.</small></span></button></div>' +
      (files.length ? '<div class="ct-shead">From this chat</div><div class="lw-list">' + files.map(function(f, i){ return '<button class="lw-li" data-f="' + i + '"><span class="lw-li-ic">' + ic('file', 20) + '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(f.name) + '</span></button>'; }).join('') + '</div>' : '') });
    s.body.querySelector('[data-pick]').onclick = function(){ s.close(); pickDeck(); };
    // Decks made in Stittch in this chat come first
    (async function(){
      var decks = [];
      try { decks = ((await LW.listFiles(cid())) || []).filter(function(f){ return f.kind === 'slides' && !f.restrict_to; }).slice(0, 12); } catch (e) {}
      if (s.closed || !decks.length) return;
      var box = document.createElement('div');
      box.innerHTML = '<div class="ct-shead">Slides made in Stittch</div><div class="lw-list">' + decks.map(function(f, i){ return '<button class="lw-li" data-d="' + i + '"><span class="lw-li-ic">' + ic('present', 20) + '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(f.title || 'Untitled slides') + '<small>Live slides</small></span></button>'; }).join('') + '</div>';
      var first = s.body.querySelector('.lw-list');
      first.parentNode.insertBefore(box, first.nextSibling);
      box.querySelectorAll('[data-d]').forEach(function(b){ b.onclick = function(){ s.close(); presentLive(decks[+b.dataset.d]); }; });
    })();
    s.body.querySelectorAll('[data-f]').forEach(function(b){ b.onclick = function(){ s.close(); presentFromUrl(files[+b.dataset.f]); }; });
  };

  function pickDeck(){
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation';
    inp.onchange = function(){ var f = inp.files && inp.files[0]; if (f) presentFile(f); };
    inp.click();
  }

  async function presentFile(file){
    var ext = extOf(file.name);
    if (ext !== 'pdf' && ext !== 'pptx') { toast('Choose a PDF or PowerPoint (.pptx) file'); return; }
    var convo = cid();
    try {
      var buf = await file.arrayBuffer();
      st.slides = await openDeck(buf, ext, file.name);
    } catch (e) { toast((e && e.message) || 'Could not open that file'); return; }
    setView('slides', 'me', myName());
    toast('Sharing your slides with everyone…');
    var up = [];
    try { up = await uploadConvoAttachmentsToStorage([{ file: file, name: file.name, type: file.type || (ext === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.presentationml.presentation') }], convo); } catch (e) {}
    if (cid() !== convo || !(st.view === 'slides' && mineView())) return;
    if (!up.length) { toast('Others could not get the slides. Check your connection and try again.'); return; }
    st.slidesUrl = up[0].url; st.slides.url = up[0].url;
    announceSlides();
  }

  async function presentFromUrl(f){
    var ext = extOf(f.name);
    try {
      var url = typeof chatMediaResolve === 'function' ? await chatMediaResolve(f.url) : f.url;
      var res = await fetch(url); if (!res.ok) throw new Error('Could not download the file');
      st.slides = await openDeck(await res.arrayBuffer(), ext, f.name);
    } catch (e) { toast((e && e.message) || 'Could not open that file'); return; }
    st.slidesUrl = f.url; st.slides.url = f.url;
    setView('slides', 'me', myName());
    announceSlides();
  }

  function slidesPayload(){ var s = st.slides; if (!s || !st.slidesUrl) return null; if (s.type === 'live') return { live: s.fileId, name: s.name, ext: 'live', cur: s.cur }; return { url: st.slidesUrl, name: s.name, ext: s.ext, cur: s.cur }; }
  function announceSlides(to){
    var p = slidesPayload(); if (!p) return;
    send(Object.assign({ kind: 'ct_view', view: 'slides', name: myName(), slides: p }, to ? { to: to } : {}));
  }

  var pageRetry = null;
  CT.page = function(d){
    var s = st.slides; if (!s || !mineView()) return;
    var n = s.cur + d, max = s.type === 'pdf' ? s.total : s.slides.length - 1, min = s.type === 'pdf' ? 1 : 0;
    if (n < min || n > max) return;
    s.cur = n; paint();
    send({ kind: 'ct_page', cur: n });
    clearTimeout(pageRetry); pageRetry = setTimeout(function(){ if (st.slides && mineView()) send({ kind: 'ct_page', cur: st.slides.cur }); }, 1200);
  };

  function fitDeck(){
    var s = st.slides, deck = $('ct-deck'), box = $('ct-slide-box'); if (!s || s.type !== 'live' || !deck || !box) return;
    var k = Math.max(0.1, Math.min((box.clientWidth - 8) / s.w, (box.clientHeight - 8) / s.h));
    deck.style.width = (s.w * k) + 'px'; deck.style.height = (s.h * k) + 'px';
    var inner = deck.firstChild; if (inner) inner.style.transform = 'scale(' + k + ')';
  }

  // A deck made in Stittch: every device draws it itself from the live file, so only the file id travels
  async function openLiveDeck(fileId, name){
    if (!window.LW || !LW.fileState) throw new Error('Live files are still loading. Try again.');
    await LW.kindModule('slides');
    var stt = await LW.fileState(fileId);
    if (!stt || stt.kind !== 'slides') throw new Error('Could not open that deck');
    var Y = window.LWV.Y, doc = new Y.Doc();
    Y.applyUpdate(doc, stt.seed);
    var deck = LW.renderDeck(doc); doc.destroy();
    if (!deck.slides.length) throw new Error('That deck has no slides yet');
    return { type: 'live', slides: deck.slides, w: deck.w, h: deck.h, cur: 0, name: name || 'Slides', ext: 'live', fileId: fileId };
  }
  async function presentLive(f){
    try { st.slides = await openLiveDeck(f.id, f.title); } catch (e) { toast((e && e.message) || 'Could not open that deck'); return; }
    st.slidesUrl = 'live:' + f.id;
    setView('slides', 'me', myName());
    announceSlides();
  }
  CT.presentLive = function(fileId, title){ if (!active() || !guard('present')) return; presentLive({ id: fileId, title: title }); };

  var pdfTask = null, pdfAgain = false;
  async function renderPdf(){
    var s = st.slides; if (!s || s.type !== 'pdf') return;
    if (pdfTask) { pdfAgain = true; try { pdfTask.cancel(); } catch (e) {} return; }
    var cv = $('ct-slide-canvas'), box = $('ct-slide-box'); if (!cv || !box) return;
    try {
      var page = await s.pdf.getPage(s.cur);
      var base = page.getViewport({ scale: 1 });
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var fit = Math.max(0.1, Math.min((box.clientWidth - 16) / base.width, (box.clientHeight - 16) / base.height)) || 1;
      var vp = page.getViewport({ scale: fit * dpr });
      cv.width = vp.width; cv.height = vp.height;
      cv.style.width = (vp.width / dpr) + 'px'; cv.style.height = (vp.height / dpr) + 'px';
      pdfTask = page.render({ canvasContext: cv.getContext('2d'), viewport: vp });
      await pdfTask.promise;
    } catch (e) {}
    pdfTask = null;
    if (pdfAgain) { pdfAgain = false; renderPdf(); }
  }

  async function receiveSlides(p, entry, from){
    if (p && p.live && !p.url) p.url = 'live:' + String(p.live).replace(/[^\w-]/g, '');
    if (!p || !p.url) return;
    if (st.slidesUrl === p.url && st.slides) {
      if (typeof p.cur === 'number' && p.cur !== st.slides.cur) { st.slides.cur = p.cur; }
      if (st.view !== 'slides' || st.owner !== from) setView('slides', from, peerName(entry)); else paint();
      return;
    }
    st.slidesUrl = p.url; st.slides = null;
    setView('slides', from, peerName(entry));
    if (st.slidesLoading === p.url) return;
    st.slidesLoading = p.url;
    try {
      var deck;
      if (p.url.indexOf('live:') === 0) deck = await openLiveDeck(p.url.slice(5), String(p.name || 'Slides').slice(0, 120));
      else {
        if (!/^https:\/\//.test(p.url)) throw new Error('bad link');
        var url = typeof chatMediaResolve === 'function' ? await chatMediaResolve(p.url) : p.url;
        var res = await fetch(url); if (!res.ok) throw new Error('download failed');
        deck = await openDeck(await res.arrayBuffer(), p.ext === 'pdf' ? 'pdf' : 'pptx', p.name || 'Slides');
      }
      if (st.slidesUrl !== p.url) return;
      if (typeof st.pendingPage === 'number') { deck.cur = st.pendingPage; st.pendingPage = null; } else if (typeof p.cur === 'number') deck.cur = p.cur;
      deck.url = p.url; st.slides = deck;
      if (st.view === 'slides') paint();
    } catch (e) {
      st.slidesUrl = null;
      toast('Could not load the slides. Retrying…');
    }
    st.slidesLoading = null;
  }

  /* =====================================================================
     Whiteboard
     ===================================================================== */
  CT.board = function(){
    if (!active()) return;
    ensureConvo();
    if (st.view === 'board') {
      if (mineView() || isAdminHere()) { CT.stopView(); }
      else { CT.hide(); }
      return;
    }
    if (!guard('board')) return;
    if ((st.view === 'slides' || st.view === 'screen') && !mineView() && !isAdminHere()) { toast(firstName(st.ownerName) + ' is presenting right now'); return; }
    if (st.view === 'screen' && st.screenPeer === 'me') stopScreen(true);
    setView('board', 'me', myName());
    send({ kind: 'ct_view', view: 'board', name: myName(), strokes: st.strokes.slice(-600) });
  };
  CT.tool = function(t){ st.tool = t; paintTools(); };
  CT.color = function(c){ st.color = c; if (st.tool === 'erase' || st.tool === 'del' || st.tool === 'hand') st.tool = 'pen'; paintTools(); };
  function paintTools(){
    document.querySelectorAll('#ct-layer [data-tool]').forEach(function(b){ b.classList.toggle('on', b.dataset.tool === st.tool); });
    document.querySelectorAll('#ct-layer [data-col]').forEach(function(b){ b.classList.toggle('on', b.dataset.col === st.color); });
    var stg = $('ct-board'); if (stg) stg.style.cursor = st.tool === 'hand' ? 'grab' : 'crosshair';
  }
  CT.undo = function(){
    for (var i = st.strokes.length - 1; i >= 0; i--) {
      if (st.strokes[i].by === myPeerKey()) { var id = st.strokes[i].id; st.strokes.splice(i, 1); drawBoard(); send({ kind: 'ct_wb_del', ids: [id] }); return; }
    }
  };
  CT.clearBoard = function(){
    var go = function(){ st.strokes = []; st.live = {}; drawBoard(); send({ kind: 'ct_wb_clear' }); };
    try { openAppConfirmModal('Clear the whiteboard?', 'This clears it for everyone in the call.', 'Clear', go); } catch (e) { go(); }
  };
  function myPeerKey(){ return myUid() || 'me'; }

  /* An endless board like the Spaces one: strokes are kept in board units (x 0..1 across the
     starting page, y 0..0.75 down it) and each device pans and zooms its own view. */
  var bd = null; // { cv, ctx, w, h, dpr, s0 }
  function view(){ if (!st.bv) st.bv = { k: 1, x: 0, y: 0, fit: true }; return st.bv; }
  function fitView(){
    if (!bd) return;
    var v = view(), pad = 16;
    var minX = 0, minY = 0, maxX = 1, maxY = 1;
    st.strokes.forEach(function(s){ for (var i = 0; i + 1 < s.p.length; i += 2) { minX = Math.min(minX, s.p[i]); maxX = Math.max(maxX, s.p[i]); minY = Math.min(minY, s.p[i + 1]); maxY = Math.max(maxY, s.p[i + 1]); } });
    var wW = (maxX - minX) * bd.s0, wH = (maxY - minY) * bd.s0 * 0.75;
    var k = Math.max(0.2, Math.min(3, Math.min((bd.w - pad * 2) / wW, (bd.h - pad * 2) / wH)));
    v.k = k; v.x = (bd.w - wW * k) / 2 - minX * bd.s0 * k; v.y = (bd.h - wH * k) / 2 - minY * bd.s0 * 0.75 * k; v.fit = true;
  }
  CT.fit = function(){ fitView(); drawBoard(); };
  CT.zoom = function(f, cx, cy){
    if (!bd) return;
    var v = view(); cx = cx == null ? bd.w / 2 : cx; cy = cy == null ? bd.h / 2 : cy;
    var nk = Math.max(0.2, Math.min(5, v.k * f)); f = nk / v.k;
    v.x = cx - (cx - v.x) * f; v.y = cy - (cy - v.y) * f; v.k = nk; v.fit = false; drawBoard();
  };
  function initBoard(){
    var stage = $('ct-board'), cv = $('ct-board-canvas');
    if (!stage || !cv) return;
    var w = Math.max(120, stage.clientWidth), h = Math.max(120, stage.clientHeight);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var s0 = Math.min(w, h / 0.75);
    bd = { cv: cv, ctx: cv.getContext('2d'), w: w, h: h, dpr: dpr, s0: s0 };
    if (view().fit) fitView();
    drawBoard(); paintTools();
    if (cv.dataset.ct) return;
    cv.dataset.ct = '1';
    var cur = null, pan = null, ptrs = {}, pinch = null;
    var toWorld = function(e){ var r = cv.getBoundingClientRect(), v = view(); var sx = e.clientX - r.left, sy = e.clientY - r.top; return [((sx - v.x) / v.k) / bd.s0, ((sy - v.y) / v.k) / (bd.s0 * 0.75)]; };
    var r3 = function(n){ return Math.round(n * 1000) / 1000; };
    var liveT = 0;
    cv.addEventListener('wheel', function(e){ e.preventDefault(); var r = cv.getBoundingClientRect(); CT.zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    cv.addEventListener('pointerdown', function(e){
      e.preventDefault();
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {                                              // two fingers: pinch to zoom and pan
        cur = null; delete st.live.me; pan = null;
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
        return;
      }
      if (st.tool === 'hand' || !can('board')) { pan = { x: e.clientX, y: e.clientY }; cv.style.cursor = 'grabbing'; return; }
      var p = toWorld(e);
      if (st.tool === 'text') { addText(p); return; }
      if (st.tool === 'erase') { cur = { erase: true }; eraseAt(p); return; }
      if (st.tool === 'del') { cur = { del: true, p: [p[0], p[1], p[0], p[1]] }; return; }
      cur = { id: uid8(), t: st.tool, c: st.color, w: st.tool === 'pen' ? st.width : 2.5, p: [r3(p[0]), r3(p[1])], by: myPeerKey(), n: firstName(myName()) };
      if (st.tool !== 'pen') cur.p.push(r3(p[0]), r3(p[1]));
    });
    cv.addEventListener('pointermove', function(e){
      if (ptrs[e.pointerId]) ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch) {
        var ids = Object.keys(ptrs); if (ids.length < 2) return;
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        var r = cv.getBoundingClientRect(), v = view();
        v.x += cx - pinch.cx; v.y += cy - pinch.cy;
        if (pinch.d > 0) CT.zoom(d / pinch.d, cx - r.left, cy - r.top);
        pinch = { d: d, cx: cx, cy: cy }; v.fit = false; drawBoard();
        return;
      }
      if (pan) { var vv = view(); vv.x += e.clientX - pan.x; vv.y += e.clientY - pan.y; vv.fit = false; pan = { x: e.clientX, y: e.clientY }; drawBoard(); return; }
      if (!cur) return;
      var p = toWorld(e);
      if (cur.erase) { eraseAt(p); return; }
      if (cur.del) { cur.p[2] = p[0]; cur.p[3] = p[1]; st.live.del = { t: 'rect', c: '#dc2626', w: 1.5, p: cur.p.slice(), dash: true }; drawBoard(); return; }
      if (cur.t === 'pen') {
        var lx = cur.p[cur.p.length - 2], ly = cur.p[cur.p.length - 1];
        if (Math.abs(p[0] - lx) + Math.abs(p[1] - ly) < 0.003 / view().k) return;
        cur.p.push(r3(p[0]), r3(p[1]));
      } else { cur.p[2] = r3(p[0]); cur.p[3] = r3(p[1]); }
      st.live.me = cur; drawBoard();
      if (Date.now() - liveT > 140 && cur.p.length < 900) { liveT = Date.now(); send({ kind: 'ct_wb_live', s: cur }); }
    });
    var end = function(e){
      delete ptrs[e.pointerId];
      if (pinch) { if (Object.keys(ptrs).length < 2) pinch = null; return; }
      if (pan) { pan = null; paintTools(); return; }
      if (!cur) return;
      if (cur.del) {
        var q = cur.p, x0 = Math.min(q[0], q[2]), x1 = Math.max(q[0], q[2]), y0 = Math.min(q[1], q[3]), y1 = Math.max(q[1], q[3]);
        delete st.live.del;
        var gone = [];
        st.strokes = st.strokes.filter(function(s){
          for (var i = 0; i + 1 < s.p.length; i += 2) if (s.p[i] >= x0 && s.p[i] <= x1 && s.p[i + 1] >= y0 && s.p[i + 1] <= y1) { gone.push(s.id); return false; }
          return true;
        });
        drawBoard(); if (gone.length) send({ kind: 'ct_wb_del', ids: gone });
      } else if (!cur.erase) {
        delete st.live.me;
        if (cur.t === 'pen' && cur.p.length === 2) cur.p.push(cur.p[0] + 0.001, cur.p[1]);
        st.strokes.push(cur); drawBoard();
        send({ kind: 'ct_wb_add', s: cur });
      }
      cur = null;
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }

  async function addText(p){
    var txt = null;
    try {
      if (window.LW && LW.form) { var v = await LW.form('Add text', [{ name: 't', label: 'Text', value: '', placeholder: 'Type here' }], 'Add'); txt = v && v.t; }
      else txt = window.prompt('Text');
    } catch (e) {}
    txt = String(txt || '').trim().slice(0, 120);
    if (!txt) return;
    var s = { id: uid8(), t: 'text', c: st.color, w: 2, p: [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000], txt: txt, by: myPeerKey(), n: firstName(myName()) };
    st.strokes.push(s); drawBoard(); send({ kind: 'ct_wb_add', s: s });
  }

  function hit(s, p){
    var tol = 0.02 / view().k, q = s.p;
    if (s.t === 'text') return Math.abs(p[0] - q[0]) < 0.12 && Math.abs(p[1] - q[1]) < 0.04;
    if (s.t === 'rect' || s.t === 'ell') {
      var x0 = Math.min(q[0], q[2]) - tol, x1 = Math.max(q[0], q[2]) + tol, y0 = Math.min(q[1], q[3]) - tol, y1 = Math.max(q[1], q[3]) + tol;
      return p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1;
    }
    for (var i = 0; i + 3 < q.length; i += 2) {
      var ax = q[i], ay = q[i + 1], bx = q[i + 2], by = q[i + 3], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      var t = L ? Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L)) : 0;
      var cx = ax + t * dx - p[0], cy = ay + t * dy - p[1];
      if (cx * cx + cy * cy < tol * tol) return true;
    }
    return false;
  }
  function eraseAt(p){
    var gone = [];
    st.strokes = st.strokes.filter(function(s){ if (hit(s, p)) { gone.push(s.id); return false; } return true; });
    if (gone.length) { drawBoard(); send({ kind: 'ct_wb_del', ids: gone }); }
  }

  function drawStroke(g, s, W, H){
    var q = s.p || []; if (!q.length) return;
    g.strokeStyle = s.c || '#111827'; g.fillStyle = s.c || '#111827';
    g.lineWidth = (s.w || 3) * (W / 600); g.lineCap = 'round'; g.lineJoin = 'round';
    g.setLineDash(s.dash ? [6, 5] : []);
    if (s.t === 'text') { g.font = '600 ' + Math.round(W / 26) + 'px Inter, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(s.txt || '', q[0] * W, q[1] * H); return; }
    g.beginPath();
    if (s.t === 'rect') g.rect(Math.min(q[0], q[2]) * W, Math.min(q[1], q[3]) * H, Math.abs(q[2] - q[0]) * W, Math.abs(q[3] - q[1]) * H);
    else if (s.t === 'ell') g.ellipse((q[0] + q[2]) / 2 * W, (q[1] + q[3]) / 2 * H, Math.abs(q[2] - q[0]) / 2 * W, Math.abs(q[3] - q[1]) / 2 * H, 0, 0, Math.PI * 2);
    else { g.moveTo(q[0] * W, q[1] * H); for (var i = 2; i + 1 < q.length; i += 2) g.lineTo(q[i] * W, q[i + 1] * H); }
    g.stroke(); g.setLineDash([]);
  }
  function drawBoard(){
    saveBoard();
    if (!bd || !document.body.contains(bd.cv)) return;
    var g = bd.ctx, v = view(), d = bd.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bd.cv.width, bd.cv.height);
    g.setTransform(d * v.k, 0, 0, d * v.k, d * v.x, d * v.y);
    var W = bd.s0, H = bd.s0 * 0.75;
    st.strokes.forEach(function(s){ drawStroke(g, s, W, H); });
    Object.keys(st.live).forEach(function(k){ drawStroke(g, st.live[k], W, H); });
    // dotted paper that moves with the view
    var stage = $('ct-board');
    if (stage) { var gs = 28 * v.k; stage.style.backgroundSize = gs + 'px ' + gs + 'px'; stage.style.backgroundPosition = (v.x % gs) + 'px ' + (v.y % gs) + 'px'; }
    var pct = $('ct-wb-pct'); if (pct) pct.textContent = Math.round(v.k * 100) + '%';
    var tags = $('ct-tags');
    if (tags) {
      tags.innerHTML = Object.keys(st.live).filter(function(k){ return k !== 'me' && k !== 'del'; }).map(function(k){
        var s = st.live[k], q = s.p; var x = q[q.length - 2] * W * v.k + v.x, y = q[q.length - 1] * H * v.k + v.y;
        return '<span class="ct-tag" style="left:' + x + 'px;top:' + y + 'px;background:' + esc(s.c || '#f59e0b') + '">' + esc(s.n || '') + '</span>';
      }).join('');
    }
  }

  /* =====================================================================
     Screen sharing (sent as the call's video, so every device sees it)
     ===================================================================== */
  function videoSender(pc){
    var snd = pc.getSenders().find(function(s){ return s.track && s.track.kind === 'video'; });
    if (snd) return snd;
    try { var tr = pc.getTransceivers().find(function(t){ return t.receiver && t.receiver.track && t.receiver.track.kind === 'video' && t.sender && !t.sender.track; }); return tr ? tr.sender : null; } catch (e) { return null; }
  }
  async function renegotiate(pid, pc){
    try { var offer = await pc.createOffer(); await pc.setLocalDescription(offer); send({ kind: 'offer', sdp: offer, to: pid }); } catch (e) {}
  }
  function pushScreenTo(pid){
    var e = callPeers[pid]; if (!e || !e.pc || !st.screenStream) return;
    var track = st.screenStream.getVideoTracks()[0]; if (!track) return;
    var snd = videoSender(e.pc);
    if (snd) { snd.replaceTrack(track).catch(function(){}); return; }
    try { e.pc.addTrack(track, callLocalStream || st.screenStream); st.screenAddedTo[pid] = true; renegotiate(pid, e.pc); } catch (er) {}
  }

  CT.shareScreen = async function(){
    if (!active()) return;
    ensureConvo();
    if (st.screenStream) { stopScreen(); return; }
    if (!guard('present')) return;
    if ((st.view === 'slides' || st.view === 'screen') && !mineView()) { toast(firstName(st.ownerName) + ' is presenting right now'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { toast('Screen sharing works on a computer browser. Phones can present slides instead.'); return; }
    var stream;
    try { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }); } catch (e) { return; }
    st.screenStream = stream; st.screenPeer = 'me'; st.screenAddedTo = {};
    var track = stream.getVideoTracks()[0];
    if (track) { try { track.contentHint = 'detail'; } catch (e) {} track.onended = function(){ stopScreen(); }; }
    Object.keys(callPeers).forEach(pushScreenTo);
    setView('screen', 'me', myName());
    send({ kind: 'ct_view', view: 'screen', name: myName() });
  };

  function stopScreen(silent){
    var s = st.screenStream; if (!s) return;
    st.screenStream = null; st.screenPeer = null;
    try { s.getTracks().forEach(function(t){ t.onended = null; t.stop(); }); } catch (e) {}
    var cam = null; try { cam = callLocalStream && !callState.camOff ? callLocalStream.getVideoTracks()[0] : (callLocalStream ? callLocalStream.getVideoTracks()[0] : null); } catch (e) {}
    try {
      Object.keys(callPeers).forEach(function(pid){
        var e = callPeers[pid]; if (!e || !e.pc) return;
        var snd = videoSender(e.pc) || e.pc.getSenders().find(function(x){ return !x.track && x.dtmf == null; });
        if (snd) snd.replaceTrack(cam || null).catch(function(){});
      });
    } catch (e) {}
    st.screenAddedTo = {};
    if (silent) return;
    if (st.view === 'screen' && mineView()) { send({ kind: 'ct_view', view: 'grid' }); setView('grid', null, ''); }
    else try { updateCallMoreSheet(); } catch (e) {}
  }

  /* =====================================================================
     Slides and resources: documents and media shared in this chat
     ===================================================================== */
  function chatFiles(){
    var out = [], c = cid();
    try {
      (conversationMessages[c] || []).forEach(function(m){
        (m.attachments || []).forEach(function(a){ if (a && a.url && a.name) out.push({ url: a.url, name: a.name, type: a.type || '', size: a.size || 0, time: m.time || 0 }); });
      });
    } catch (e) {}
    var seen = {};
    return out.reverse().filter(function(f){ if (seen[f.url]) return false; seen[f.url] = 1; return true; });
  }
  CT.resources = function(){
    if (!active() || !window.LW || !LW.sheet) return;
    var files = chatFiles().slice(0, 40);
    var canAdd = can('media'), canPresent = can('present');
    var s = LW.sheet({ title: 'Slides and resources', html:
      (canAdd ? '<div class="lw-list"><button class="lw-li" data-add><span class="lw-li-ic">' + ic('upload', 20) + '</span><span style="flex:1">Add a file<small>It goes into the chat so everyone keeps it</small></span></button></div>' : '') +
      (files.length ? '<div class="ct-shead">Shared in this chat</div><div class="lw-list">' + files.map(function(f, i){
        var pres = canPresent && /^(pdf|pptx)$/.test(extOf(f.name));
        return '<div class="lw-li" style="cursor:default"><span class="lw-li-ic">' + ic('file', 20) + '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(f.name) + '</span>' +
          (pres ? '<button class="ct-mini-btn" data-p="' + i + '">Present</button>' : '') + '<button class="ct-mini-btn g" data-o="' + i + '" aria-label="Open">' + ic('open', 16) + '</button></div>';
      }).join('') + '</div>' : '<div class="lw-empty" style="padding:18px 6px;color:var(--lw-sub);font-size:13.5px">Nothing shared yet. Documents, slides and media sent in this chat show here.</div>') });
    var a = s.body.querySelector('[data-add]');
    if (a) a.onclick = function(){
      var inp = document.createElement('input'); inp.type = 'file';
      inp.onchange = async function(){
        var f = inp.files && inp.files[0]; if (!f) return;
        s.close(); toast('Sharing ' + f.name + '…');
        var ok = false; try { ok = await postFileToConvo(cid(), f, ''); } catch (e) {}
        toast(ok ? 'Shared in the chat' : "That didn't upload. Try again.");
        if (ok) send({ kind: 'ct_res', name: myName(), file: f.name });
      };
      inp.click();
    };
    s.body.querySelectorAll('[data-p]').forEach(function(b){ b.onclick = function(){ s.close(); if (guard('present')) presentFromUrl(files[+b.dataset.p]); }; });
    s.body.querySelectorAll('[data-o]').forEach(function(b){ b.onclick = async function(){ var f = files[+b.dataset.o]; var u = typeof chatMediaResolve === 'function' ? await chatMediaResolve(f.url) : f.url; window.open(u, '_blank', 'noopener'); }; });
  };

  /* =====================================================================
     People on the call (group and collaboration calls)
     ===================================================================== */
  function memberOf(uid){ try { var m = (convoMeta[cid()] || {}).members || []; return m.find(function(x){ return x.otherUserId === uid; }) || null; } catch (e) { return null; } }
  function avHTML(name, photo, seed){
    var t = typeof window.stittchAvTint === 'function' ? ' ' + window.stittchAvTint(name || seed) : '';
    return photo ? '<span class="ct-pav"><img src="' + esc(photo) + '" alt=""></span>' : '<span class="ct-pav' + t + '">' + esc(initials(name)) + '</span>';
  }
  var MIC_OFF = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.8-1.1"/><path d="M18 11.5a6 6 0 0 1-1 3.3M6 11.5a6 6 0 0 0 9.4 4.9M12 18v3M3 3l18 18"/></svg>';
  function peopleRows(){
    var rows = [];
    var meP = null; try { meP = (typeof profileData !== 'undefined' && profileData.photo) || null; } catch (e) {}
    rows.push({ name: myName(), uid: myUid(), you: true, photo: meP, muted: !!callState.muted, hand: !!callState.handRaised, admin: isAdminHere() });
    try {
      Object.keys(callPeers).forEach(function(pid){
        var e = callPeers[pid]; if (!e || !e.connected) return;
        var m = memberOf(e.userId);
        rows.push({ name: peerName(e), uid: e.userId, photo: m && m.photo, muted: !!e.muted, hand: !!e.hand, admin: userIsAdmin(e.userId) });
      });
    } catch (e) {}
    return rows;
  }
  CT.people = function(){
    if (!active() || !window.LW || !LW.sheet) return;
    var rows = peopleRows();
    var s = LW.sheet({ title: rows.length + (rows.length === 1 ? ' person' : ' people') + ' on the call', html:
      '<div class="ct-plist">' + rows.map(function(r){
        return '<div class="ct-prow">' + avHTML(r.name, r.photo, r.uid) + '<span class="ct-pnm">' + esc(r.name) + (r.you ? ' (You)' : '') + (r.admin ? '<small>Admin</small>' : '') + '</span>' +
          (r.hand ? '<span class="ct-pic hand" title="Hand raised">' + ic('hand', 17) + '</span>' : '') +
          (r.muted ? '<span class="ct-pic" title="Muted">' + MIC_OFF + '</span>' : '') + '</div>';
      }).join('') + '</div>' +
      '<button class="ct-padd" data-add>' + ic('add', 20) + '<span>Add people</span></button>' });
    s.body.querySelector('[data-add]').onclick = function(){ s.close(); try { openAddToCall(); } catch (e) {} };
  };

  /* =====================================================================
     Reactions and comments
     ===================================================================== */
  // Reactions rise from the bottom of the call and fade away near the top
  function flyReaction(f){
    var host = document.getElementById('call-screen') || document.body;
    var box = document.getElementById('ct-rx');
    if (!box || box.parentNode !== host) { if (box) box.remove(); box = document.createElement('div'); box.id = 'ct-rx'; host.appendChild(box); }
    var el = document.createElement('div');
    el.className = 'ct-rxi';
    el.style.left = (58 + Math.random() * 30) + '%';
    el.style.setProperty('--sway', (Math.random() * 40 - 20).toFixed(0) + 'px');
    el.style.animationDuration = (2.6 + Math.random() * 0.8).toFixed(2) + 's';
    el.innerHTML = '<span class="ct-rxe">' + emoji(f.icon) + '</span><b>' + esc(firstName(f.name)) + '</b>';
    box.appendChild(el);
    el.addEventListener('animationend', function(){ el.remove(); });
    setTimeout(function(){ if (el.parentNode) el.remove(); }, 4500);
  }
  function addFloat(f){
    if (f.k === 'r') { flyReaction(f); return; }
    st.floats.push(f); if (st.floats.length > 6) st.floats.shift();
    paintFloats();
    setTimeout(function(){ st.floats = st.floats.filter(function(x){ return x.id !== f.id; }); paintFloats(); }, f.k === 'r' ? 2600 : 6000);
  }
  function paintFloats(){ var el = document.querySelector('#ct-layer .ct-floats'); if (el) el.outerHTML = floatsHTML(); }
  CT.react = function(icon){
    if (REACTS.indexOf(icon) < 0) return;
    var id = 'r' + uid8();
    addFloat({ k: 'r', id: id, icon: icon, name: myName() });
    send({ kind: 'ct_react', id: id, icon: icon, name: myName() });
    try { closeCallMoreSheet(); } catch (e) {}
  };
  CT.comment = function(){
    if (!guard('messages')) return;
    try { cuMountCommentBar({ inputId: 'ct-comment-input', placeholder: 'Write a comment for everyone', onSend: 'CT.sendComment()', onClose: 'CT.closeComment()' }); } catch (e) {}
  };
  CT.closeComment = function(){ try { cuUnmountCommentBar(); } catch (e) {} };
  CT.sendComment = function(){
    var inp = $('ct-comment-input'); var text = inp ? inp.value.trim().slice(0, 200) : '';
    if (!text) return;
    var id = 'c' + uid8();
    addFloat({ k: 'c', id: id, text: text, name: myName() });
    send({ kind: 'ct_comment', id: id, text: text, name: myName() });
    CT.closeComment();
  };

  /* =====================================================================
     Incoming signals (always checked against the sender's permissions)
     ===================================================================== */
  CT.onSignal = function(p, entry){
    if (!active()) return;
    ensureConvo();
    var from = p.from, uid = entry && entry.userId;
    if (!entry || !uid) return;
    var name = peerName(entry);
    switch (p.kind) {
      case 'ct_view':
        if (p.view === 'grid') {
          if (st.owner === from || userIsAdmin(uid)) {
            if (st.view === 'slides') { st.slides = null; st.slidesUrl = null; }
            if (st.screenPeer === from) st.screenPeer = null;
            setView('grid', null, '');
          }
          return;
        }
        if (p.view === 'slides') { if (!userCan(uid, 'present')) return; if (st.screenStream) stopScreen(true); receiveSlides(p.slides, entry, from); return; }
        if (p.view === 'board') {
          if (!userCan(uid, 'board')) return;
          if (Array.isArray(p.strokes) && p.strokes.length) mergeStrokes(p.strokes);
          if (st.screenStream) stopScreen(true);
          setView('board', from, name);
          return;
        }
        if (p.view === 'screen') { if (!userCan(uid, 'present')) return; if (st.screenStream) stopScreen(true); st.screenPeer = from; setView('screen', from, name); return; }
        return;
      case 'ct_page':
        if (st.owner !== from || !userCan(uid, 'present')) return;
        if (st.slides) { st.slides.cur = +p.cur || 0; if (st.view === 'slides') paint(); }
        else st.pendingPage = +p.cur || 0;
        return;
      case 'ct_wb_live':
        if (!userCan(uid, 'board') || !p.s || !Array.isArray(p.s.p)) return;
        st.live[from] = clean(p.s, uid); drawBoard();
        clearTimeout(st['lt' + from]); st['lt' + from] = setTimeout(function(){ delete st.live[from]; drawBoard(); }, 3000);
        return;
      case 'ct_wb_add':
        if (!userCan(uid, 'board') || !p.s) return;
        delete st.live[from];
        var s = clean(p.s, uid);
        if (!st.strokes.some(function(x){ return x.id === s.id; })) st.strokes.push(s);
        if (st.strokes.length > 1500) st.strokes.splice(0, st.strokes.length - 1500);
        drawBoard();
        return;
      case 'ct_wb_del':
        if (!userCan(uid, 'board') || !Array.isArray(p.ids)) return;
        st.strokes = st.strokes.filter(function(x){ return p.ids.indexOf(x.id) < 0; }); drawBoard();
        return;
      case 'ct_wb_clear':
        if (!(st.owner === from || userIsAdmin(uid))) return;
        st.strokes = []; st.live = {}; drawBoard();
        return;
      case 'ct_react':
        if (REACTS.indexOf(p.icon) < 0) return;
        addFloat({ k: 'r', id: String(p.id || uid8()).slice(0, 40), icon: p.icon, name: name });
        return;
      case 'ct_comment':
        if (!userCan(uid, 'messages')) return;
        addFloat({ k: 'c', id: String(p.id || uid8()).slice(0, 40), text: String(p.text || '').slice(0, 200), name: name });
        return;
      case 'ct_res':
        toast(firstName(name) + ' shared ' + String(p.file || 'a file').slice(0, 60));
        return;
    }
  };
  function userIsAdmin(uid){ var c = cid(); if (window.CW && isCollabId(c)) return CW.userIsAdmin(c, uid); try { return callAdminUserIds().indexOf(uid) >= 0; } catch (e) { return false; } }
  function clean(s, uid){
    var t = ['pen', 'line', 'rect', 'ell', 'text'].indexOf(s.t) >= 0 ? s.t : 'pen';
    var p = (s.p || []).slice(0, 1800).map(function(n){ n = +n; return isFinite(n) ? Math.max(-20, Math.min(20, n)) : 0; });
    var c = /^#[0-9a-f]{3,8}$/i.test(s.c || '') ? s.c : '#111827';
    return { id: String(s.id || uid8()).slice(0, 24), t: t, c: c, w: Math.max(1, Math.min(12, +s.w || 3)), p: p, txt: t === 'text' ? String(s.txt || '').slice(0, 120) : undefined, by: uid, n: String(s.n || '').slice(0, 24) };
  }
  function mergeStrokes(list){
    list.slice(-600).forEach(function(s){ if (!s || !s.id) return; if (!st.strokes.some(function(x){ return x.id === s.id; })) st.strokes.push(clean(s, s.by)); });
    saveBoard();
  }

  // Someone new joined: whoever runs the current view brings them up to date
  CT.onPeerJoin = function(pid){
    if (!active() || !callPeers[pid]) return;
    ensureConvo();
    if (mineView()) {
      if (st.view === 'slides') announceSlides(pid);
      else if (st.view === 'board') send({ kind: 'ct_view', view: 'board', name: myName(), strokes: st.strokes.slice(-500), to: pid });
      else if (st.view === 'screen') { pushScreenTo(pid); send({ kind: 'ct_view', view: 'screen', name: myName(), to: pid }); }
    } else if (st.view === 'screen' && st.screenStream) pushScreenTo(pid);
  };

  // Someone left: drop whatever they were running
  CT.onPeerLeft = function(pid){
    if (!active()) return;
    delete st.live[pid];
    if (st.owner === pid) {
      if (st.view === 'slides') { st.slides = null; st.slidesUrl = null; }
      st.screenPeer = null;
      setView('grid', null, '');
    }
  };

  // The call is ending: stop sharing and forget the rest
  CT.end = function(convo){
    if (st.screenStream) stopScreen(true);
    try { CT.closeComment(); } catch (e) {}
    st = fresh();
    bd = null;
  };

  // keep things sized on rotation / window resize
  var rz = null;
  window.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(function(){ if (viewOn() && $('ct-layer')) CT.mount(); }, 150); });

  /* ---------- styles ---------- */
  function ensureStyles(){
    if ($('ct-styles')) return;
    var css = '' +
      '#ct-layer{position:relative;flex:0 0 0;min-height:0;display:flex;flex-direction:column}' +
      '#call-screen.ct-on #call-stage-wrap{display:none !important}' +
      '#call-screen.ct-on #ct-layer{flex:1 1 0;min-height:0}' +
      '@media (min-width:1024px){#call-screen.ct-on{padding-bottom:116px !important;box-sizing:border-box}}' +
      '#call-screen.ct-on #call-admin-bar{display:none}' +
      '.ct-wrap{flex:1;min-height:0;display:flex;flex-direction:column;padding:4px 12px 6px;gap:8px}' +
      '.ct-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:34px}' +
      '.ct-top-l{display:flex;align-items:center;gap:8px;min-width:0;flex:1;overflow:hidden}' +
      '.ct-live{width:8px;height:8px;border-radius:50%;background:#ef4444;flex-shrink:0}' +
      '.ct-lbl{font-size:14px;font-weight:600;color:#1e90ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:48vw;flex-shrink:0}' +
      'body.dark-mode .ct-lbl{color:#f2f2f2}' +
      '.ct-sub{font-size:12.5px;color:var(--cu-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
      '.ct-top-r{display:flex;gap:6px;flex-shrink:0}' +
      '.ct-tb{height:32px;padding:0 14px;border-radius:12px;corner-shape:squircle;background:var(--cu-soft);color:var(--cu-fg);font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:center}' +
      '.ct-tb-g{padding:0 9px}' +
      '.ct-main{flex:1;min-height:0;position:relative;overflow:hidden}' +
      '.ct-center{display:flex;align-items:center;justify-content:center}' +
      '.ct-slide{background:#fff;border-radius:14px;corner-shape:squircle;box-shadow:0 8px 30px rgba(0,0,0,.12);max-width:100%;max-height:100%}' +
      '.ct-fallback{width:100%;aspect-ratio:16/9;padding:24px;color:#111827;overflow:auto}.ct-fallback h4{font-family:Gendy,Inter,sans-serif;font-size:22px;margin:0 0 12px}.ct-fallback ul{padding-left:20px;font-size:14px;line-height:1.6;list-style:disc}' +
      '.ct-pptx{width:100%;height:100%;min-height:0;display:flex}' +
      '.ct-deck{position:relative;overflow:hidden;border-radius:14px;corner-shape:squircle;box-shadow:0 8px 30px rgba(0,0,0,.12);background:#fff;max-width:100%}' +
      '.ct-deck-in{position:absolute;left:0;top:0;transform-origin:0 0}' +
      '.ct-deck .sd-ph .sd-tx:empty::before{content:none}' +
      '.ct-deck .sd-tx ul{list-style:disc}.ct-deck .sd-tx ol{list-style:decimal}' +
      '.ct-wait{color:var(--cu-sub);font-size:14px}' +
      '.ct-nav{display:flex;align-items:center;justify-content:center;gap:12px;font-size:13.5px;color:var(--cu-fg);flex-shrink:0}' +
      '.ct-nb{width:38px;height:38px;border-radius:12px;corner-shape:squircle;background:var(--cu-soft);color:var(--cu-fg);display:flex;align-items:center;justify-content:center}' +
      '.ct-tools{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;flex-shrink:0}' +
      '.ct-tool{width:40px;height:40px;border-radius:12px;corner-shape:squircle;background:var(--cu-soft);color:var(--cu-fg);display:flex;align-items:center;justify-content:center}' +
      '.ct-tool.on{background:#1e90ff;color:#fff}body.dark-mode .ct-tool.on{background:#f2f2f2;color:#121212}' +
      '.ct-colors{display:flex;justify-content:center;gap:10px;flex-shrink:0}' +
      '.ct-col{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}.ct-col.on{outline:2px solid #1e90ff;outline-offset:2px}body.dark-mode .ct-col.on{outline-color:#f2f2f2}' +
      /* whiteboard: the same white board, tool row, colours and dotted paper as in Spaces */
      '.ct-wb{display:flex;flex-direction:column;background:#fff;border-radius:0 !important;corner-shape:initial;overflow:hidden;color:#1f2937;border:1px solid #e5e7eb}body.dark-mode .ct-wb{border-color:transparent}' +
      '.ct-wb-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#fff;border-bottom:1px solid #e5e7eb;overflow-x:auto;flex-shrink:0;scrollbar-width:none;touch-action:pan-x}.ct-wb-bar::-webkit-scrollbar{display:none}' +
      '.ct-wb-b{width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:#f3f4f6;color:#4b5563;border:0}' +
      '.ct-wb-b.on{background:#1e90ff;color:#fff;box-shadow:none}body.dark-mode .ct-wb-b.on{background:#2f2f32;color:#fff;box-shadow:0 0 0 2px rgba(47,47,50,.3)}' +
      '.ct-wb-c{width:24px;height:24px;border-radius:50%;flex-shrink:0;border:0}.ct-wb-c.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #1e90ff}body.dark-mode .ct-wb-c.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #2f2f32}' +
      '.ct-wb-sep{width:1px;height:24px;background:#e5e7eb;flex-shrink:0;margin:0 4px}' +
      '.ct-wb-note{font-size:12px;font-weight:600;color:#9ca3af;white-space:nowrap}' +
      '.ct-wb-stage{flex:1;min-height:0;position:relative;overflow:hidden;background-color:#fff;background-image:radial-gradient(circle,#cbd5e1 1.2px,transparent 1.4px);background-size:28px 28px;touch-action:none;cursor:crosshair}' +
      '.ct-wb-stage canvas{position:absolute;left:0;top:0;display:block;touch-action:none}' +
      '.ct-wb-zoom{position:absolute;top:10px;right:10px;display:flex;align-items:center;gap:2px;background:rgba(255,255,255,.92);box-shadow:0 2px 10px rgba(15,23,42,.14);padding:3px;border-radius:999px;z-index:4}' +
      '.ct-wb-zoom button{min-width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#4b5563;font-weight:700;font-size:18px;line-height:1;background:none;border:0}#ct-wb-pct{font-size:12px;min-width:44px;border-radius:12px}' +
      '.ct-board canvas{display:block;touch-action:none;cursor:crosshair}' +
      '.ct-tag{position:absolute;transform:translate(8px,-28px);font-size:11px;font-weight:600;color:#fff;padding:3px 8px;border-radius:8px;corner-shape:squircle;pointer-events:none;white-space:nowrap}' +
      '.ct-screen{max-width:100%;max-height:100%;border-radius:14px;corner-shape:squircle;background:#000}' +
      '.ct-stop-share{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);height:38px;padding:0 18px;border-radius:12px;corner-shape:squircle;background:#ef4444;color:#fff;font-weight:600;font-size:13.5px}' +
      '.ct-strip{display:flex;gap:8px;overflow-x:auto;flex-shrink:0;scrollbar-width:none;padding-bottom:2px}.ct-strip::-webkit-scrollbar{display:none}' +
      '.ct-mini{position:relative;flex:0 0 86px;height:72px;border-radius:14px;corner-shape:squircle;background:var(--cu-soft);overflow:hidden;display:flex;align-items:center;justify-content:center}' +
      '.ct-mini video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none}.ct-mini.vid video{display:block}.ct-mini.vid .ct-mini-i{display:none}' +
      '.ct-mini-i{width:34px;height:34px;border-radius:50%;background:#d1d5db;color:#374151;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center}body.dark-mode .ct-mini-i{background:#3f3f46;color:#f2f2f2}' +
      '.ct-mini b{position:absolute;left:6px;bottom:4px;font-size:10.5px;font-weight:600;color:var(--cu-fg);max-width:74px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-mini.vid b{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}' +
      '.ct-mini i{position:absolute;top:5px;right:5px;width:22px;height:22px;border-radius:50%;background:#f59e0b;color:#fff;display:flex;align-items:center;justify-content:center}' +
      '.ct-back{position:absolute;left:50%;transform:translateX(-50%);bottom:8px;z-index:6;display:flex;align-items:center;gap:8px;height:38px;padding:0 16px;border-radius:12px;corner-shape:squircle;background:#1e90ff;color:#fff;font-size:13.5px;font-weight:600;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.18)}body.dark-mode .ct-back{background:#2f2f32;color:#f2f2f2}' +
      '.lc-desk .ct-wrap{padding:4px 22px 112px 274px}' +
      '.lc-desk .ct-back{bottom:110px;left:calc(50% + 126px)}' +
      '.lc-desk .ct-lbl{max-width:30vw}' +
      '.ct-floats{position:fixed;right:14px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:30;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;max-width:240px}' +
      '.ct-float{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:16px;corner-shape:squircle;background:var(--cu-sheet,#fff);color:var(--cu-fg);box-shadow:0 6px 20px rgba(0,0,0,.14);animation:ctUp .3s ease-out}' +
      '.ct-fe{font-size:24px;line-height:1;width:30px;text-align:center}.ct-float b{font-size:12px;font-weight:600}' +
      '.ct-fc{align-items:flex-start;padding:8px 12px 8px 8px}.ct-fc small{display:block;font-size:12.5px;opacity:.85;word-break:break-word}' +
      '.ct-fav{width:26px;height:26px;border-radius:50%;background:#d1d5db;color:#374151;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
      '@keyframes ctUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
      '#ct-rx{position:absolute;left:0;right:0;top:0;bottom:calc(120px + env(safe-area-inset-bottom,0px));pointer-events:none;z-index:35;overflow:hidden}' +
      '.ct-rxi{position:absolute;bottom:0;display:flex;flex-direction:column;align-items:center;gap:3px;transform:translateX(-50%);animation:ctRise 3s cubic-bezier(.25,.6,.35,1) forwards;will-change:transform,opacity}' +
      '.ct-rxe{font-size:38px;line-height:1}' +
      '.ct-rxi b{font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:9px;background:rgba(0,0,0,.45);color:#fff;white-space:nowrap}' +
      '@keyframes ctRise{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}12%{opacity:1;transform:translate(-50%,-30px) scale(1.05)}55%{opacity:1;transform:translate(calc(-50% + var(--sway,0px)),-38vh) scale(1)}100%{opacity:0;transform:translate(calc(-50% - var(--sway,0px)),-68vh) scale(.92)}}' +
      '@media (prefers-reduced-motion:reduce){.ct-rxi{animation-duration:1.2s !important}}' +
      '.ct-sec{font-size:12.5px;font-weight:600;color:var(--cu-sub);padding:14px 8px 8px}' +
      '.ct-sheet{max-height:86vh;overflow-y:auto}' +
      '.ct-toprow{display:flex;align-items:center;gap:8px;margin:2px 6px 12px}' +
      '.ct-plist{display:flex;flex-direction:column;gap:2px;margin-bottom:10px}' +
      '.ct-prow{display:flex;align-items:center;gap:12px;min-height:58px;padding:6px 4px}' +
      '.ct-pav{width:42px;height:42px;border-radius:50%;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:#e5e7eb;color:#4b5563;font-size:13.5px;font-weight:600}.ct-pav img{width:100%;height:100%;object-fit:cover}body.dark-mode .ct-pav{background:#2f2f32;color:#e5e7eb}' +
      '.ct-pnm{flex:1;min-width:0;font-size:15.5px;font-weight:500;color:var(--lw-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-pnm small{margin-left:8px;font-size:11.5px;font-weight:600;color:var(--lw-sub)}' +
      '.ct-pic{width:30px;height:30px;display:flex;align-items:center;justify-content:center;color:var(--lw-sub);flex-shrink:0}.ct-pic.hand{color:#f59e0b}' +
      '.ct-padd{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;border-radius:16px;corner-shape:squircle;background:var(--lw-surf);color:var(--lw-ink);font-size:14.5px;font-weight:600;border:0}' +
      '.ct-hand{flex-shrink:0;display:flex;align-items:center;gap:7px;height:42px;padding:0 14px;border-radius:14px;corner-shape:squircle;background:var(--cu-soft);color:var(--cu-fg);font-size:13.5px;font-weight:600;white-space:nowrap;box-shadow:none}' +
      '.ct-hand.on{background:#1e90ff;color:#fff}body.dark-mode .ct-hand.on{background:#f2f2f2;color:#121212}' +
      'html body .ct-sheet button.ct-hand.on:not(#_){background:#1e90ff !important;color:#fff !important}html body.dark-mode .ct-sheet button.ct-hand.on:not(#_){background:#f2f2f2 !important;color:#121212 !important}html body .ct-sheet button.ct-hand.on:not(#_) svg,html body .ct-sheet button.ct-hand.on:not(#_) span{color:inherit !important;stroke:currentColor}' +
      '.ct-reacts{flex:1;min-width:0;display:flex;justify-content:space-between;align-items:center}' +
      '.ct-react{width:34px;height:42px;background:none;border:0;padding:0;font-size:24px;line-height:1;display:flex;align-items:center;justify-content:center;box-shadow:none}.ct-react:active{transform:scale(1.25)}' +
      '.ct-react img,.ct-react svg{width:26px;height:26px}' +
      '.ct-sheet .cu-tile2,.ct-sheet .ct-hand{box-shadow:none !important;filter:none !important}' +
      '.ctt-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 6px 4px}.ctt-grid3{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:6px;margin-bottom:10px}.ctt-grid{align-content:start}' +
      '.ctt-grid .cu-tile2{flex-direction:column !important;gap:6px !important;border-radius:18px !important;corner-shape:squircle;padding:12px 4px 10px !important;font-size:11.5px !important;line-height:1.2;white-space:normal !important;min-width:0;min-height:84px;text-align:center}' +
      '.ctt-grid .cu-tile2-ic{display:flex;align-items:center;justify-content:center;width:26px;height:26px}' +
      '#call-screen.ct-on ~ * .ct-floats, #call-screen.ct-on .ct-floats{bottom:calc(240px + env(safe-area-inset-bottom,0px))}' +
      '.ctt-tile.on .cu-tile2-ic{color:#1e90ff}body.dark-mode .ctt-tile.on .cu-tile2-ic{color:#f2f2f2}.ctt-tile.red .cu-tile2-ic{color:#ef4444 !important}' +
      '.ct-shead{font-size:12.5px;font-weight:600;color:var(--lw-sub);padding:14px 4px 6px}' +
      '.ct-mini-btn{height:32px;padding:0 12px;border-radius:10px;corner-shape:squircle;background:#1e90ff;color:#fff;font-size:12.5px;font-weight:600;flex-shrink:0;margin-left:6px;display:flex;align-items:center;justify-content:center}.ct-mini-btn.g{background:var(--lw-surf,#eef0f3);color:var(--lw-ink,#111)}' +
      'body.dark-mode .ct-mini-btn{background:#2f2f32;color:#f2f2f2}';
    var el = document.createElement('style'); el.id = 'ct-styles'; el.textContent = css; document.head.appendChild(el);
  }
})();
