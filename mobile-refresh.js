/* Stittch phone design (Dec 2026). Phones and tablets only: everything here checks M() first, so the
   desktop pages keep using their own templates. Loaded after every other script; styles in mobile-refresh.css. */
(function(){
  'use strict';
  var mq = window.matchMedia('(max-width:1099px)');
  function M(){ return mq.matches; }
  function mark(){ if (document.body) document.body.classList.toggle('mr', M()); }
  mark(); try { mq.addEventListener('change', mark); } catch (e) {}
  window.MR = { make: {} };
  // Swap a page template on phones only; anything that goes wrong falls back to the old one
  function onPhone(name, make){
    MR.make[name] = make;   // the desktop design (desktop-refresh.js) reuses some of these page parts
    var old = window[name]; if (typeof old !== 'function') return;
    window[name] = function(){
      var me = this, args = [].slice.call(arguments);
      // calling old() with nothing means "the same arguments"
      var was = function(){ return old.apply(me, arguments.length ? arguments : args); };
      if (M()) { try { var r = make.apply(this, [was].concat(args)); if (r !== undefined) return r; } catch (e) { console.warn('Phone design:', name, e); } }
      return old.apply(this, arguments);
    };
  }
  function esc(s){ return escapeHtml(s == null ? '' : String(s)); }
  var P = {
    search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.980M15.41 6.510l-6.82 3.98"/>',
    dots:'<circle cx="12" cy="5" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="19" r=".9" fill="currentColor"/>',
    dotsV:'<circle cx="12" cy="5" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="19" r=".9" fill="currentColor"/>',
    text:'<path d="M12 4v16M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2M9 20h6"/>',
    image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.10-3.100a2 2 0 0 0-2.80 0L6 21"/>',
    video:'<path d="m16 13 5.20 3.500a.5.5 0 0 0 .8-.4V7.900a.5.5 0 0 0-.8-.4L16 10.50"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    hash:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    qr:'<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
    phone:'<path d="M22 16.920v3a2 2 0 0 1-2.18 2 19.80 19.80 0 0 1-8.63-3.07 19.50 19.50 0 0 1-6-6 19.80 19.80 0 0 1-3.07-8.670A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.80 12.80 0 0 0 .7 2.81 2 2 0 0 1-.45 2.110L8.09 9.910a16 16 0 0 0 6 6l1.27-1.270a2 2 0 0 1 2.11-.45 12.80 12.80 0 0 0 2.81.7A2 2 0 0 1 22 16.920z"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.50.5l3-3a5 5 0 0 0-7-7l-1.70 1.70"/><path d="M14 11a5 5 0 0 0-7.50-.5l-3 3a5 5 0 0 0 7 7l1.70-1.70"/>',
    chat:'<path d="M21 11.500a8.40 8.40 0 0 1-12.30 7.400L3 21l2.10-5.700A8.40 8.40 0 1 1 21 11.500z"/>',
    copy2:'<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 8.500V6.500a3 3 0 0 0-3-3h-6a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h2"/>',
    wa:'<g transform="translate(-5.300 -5.200) scale(.72)"><path stroke-width="2.200" d="M24 10.200a13.800 13.800 0 0 1 11.900 20.800 13.800 13.800 0 0 1-18.400 5.100L10.400 38l2.100-6.900A13.800 13.800 0 0 1 24 10.200z"/><path fill="currentColor" stroke="none" transform="translate(14.900 14.600) scale(.76)" d="M6.620 10.790c1.440 2.830 3.760 5.140 6.590 6.590l2.200-2.200c.270-.270.670-.360 1.020-.240 1.120.370 2.330.570 3.570.570.550 0 1 .450 1 1V20c0 .550-.450 1-1 1-9.390 0-17-7.610-17-17 0-.550.450-1 1-1h3.500c.550 0 1 .450 1 1 0 1.250.200 2.450.570 3.570.110.350.030.740-.250 1.020l-2.200 2.200z"/></g>',
    sms:'<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>',
    grid:'<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    bookmark:'<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    plus:'<path d="M5 12h14M12 5v14"/>', x:'<path d="M18 6 6 18M6 6l12 12"/>', check:'<path d="M20 6 9 17l-5-5"/>',
    chev:'<path d="m9 18 6-6-6-6"/>', up:'<path d="m5 12 7-7 7 7M12 19V5"/>',
    file:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
    brief:'<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    book:'<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    trend:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
    clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    wallet:'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    bell:'<path d="M10.30 21a2 2 0 0 0 3.40 0M3.30 15.300A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.700C19.40 14 18 12.50 18 8A6 6 0 0 0 6 8c0 4.50-1.40 6-2.70 7.30"/>',
    mic:'<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
    files:'<path d="M15 2a2 2 0 0 1 1.40.6l4 4A2 2 0 0 1 21 8v7a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M15 2v4a2 2 0 0 0 2 2h4M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.70-1"/>',
    upload:'<path d="M12 3v12M17 8l-5-5-5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>'
  };
  function ic(n, s, w){ s = s || 22; return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px;flex:none" fill="none" stroke="currentColor" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>'; }
  Object.assign(window.MR, { M: M, ic: ic, onPhone: onPhone });

  /* ---------- Feed ---------- */
  // The search box became an icon between + and the bell
  function topSearch(){
    var box = document.getElementById('topbar-icons');
    if (!M() || !box || document.getElementById('mr-top-search')) return;
    var b = document.createElement('button');
    b.id = 'mr-top-search'; b.type = 'button'; b.setAttribute('aria-label', 'Search'); b.innerHTML = ic('search', 24, 1.6);
    b.onclick = function(){ openOverlay('discover'); };
    var plus = document.getElementById('topbar-create-icon');   // plus, search, bell
    plus = plus && plus.closest('button');
    if (plus && plus.parentNode === box) plus.after(b); else box.insertBefore(b, box.firstChild);
  }
  onPhone('storyBubble', function(old, s){ return old(s.mine ? Object.assign({}, s, { name: 'You' }) : Object.assign({}, s, { name: String(s.name || '').split(' ')[0] })); });

  /* ---------- Story page ---------- */
  onPhone('storyArticleHTML', function(old, post){
    var box = T(old(post));
    var root = box.content.firstElementChild, top = root.querySelector('.sa-top'), acts = root.querySelector('.sa-nacts'), body = root.querySelector('.sa-body');
    if (!top || !acts || !body) return;
    var id = post.id;
    var dots = top.lastElementChild;
    dots.insertAdjacentHTML('beforebegin',
      '<button type="button" class="sa-glass" onclick="openShare(' + id + ')" aria-label="Share">' + ic('share') + '</button>');
    // Like, comment, repost and save sit in a bar at the bottom, always in reach
    var share = acts.querySelector('[aria-label="Share"]'); if (share) share.remove();
    var cm = acts.querySelector('[aria-label="Comment"]');
    if (cm) { cm.lastElementChild.id = 'comment-inline-count-' + id; cm.lastElementChild.textContent = formatCount(post.comments); var lk = acts.querySelector('[aria-label="Like"]'); if (lk) lk.after(cm); }
    var rp = acts.querySelector('[aria-label="Repost"]');
    if (rp) { if (cm) cm.after(rp); rp.insertAdjacentHTML('beforeend', '<span id="repost-inline-count-' + id + '">' + formatCount(post.reposts || 0) + '</span>'); }
    var sp = acts.querySelector('.fn-sp'), sv = acts.querySelector('.sa-save'); if (sp && sv) sv.before(sp);
    acts.classList.add('mr-sbar');
    root.appendChild(acts);
    // Byline: picture, name with the date under it, Connect on the right
    var by = root.querySelector('.sa-by'), date = root.querySelector('.sa-date'), n = root.querySelector('.sa-by-n');
    if (by && date && n) { var w = document.createElement('div'); w.className = 'mr-byt'; n.before(w); w.appendChild(n); w.appendChild(date); }
    return box.innerHTML;
  });

  onPhone('storyDateLabel', function(old, post){
    var d = new Date(Number(post.id)); if (!(Number(post.id) > 0) || isNaN(d)) return;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  });

  /* ---------- New post ---------- */
  onPhone('createPostHTML', function(old){
    composeSyncBlocks();
    var ready = composeReady();
    var tool = function(i, label, fn){ return '<button type="button" onclick="' + fn + '">' + (i === 'tag' ? Icon('users', 'w-[23px] h-[23px]') : ic(i, 23, 1.6)) + '<span>' + label + '</span></button>'; };
    return '<div class="mr-hd"><button type="button" onclick="overlayGoBack()" aria-label="Back">' + IconBold('back', 'w-5 h-5') + '</button><b>' + (composeEditId ? 'Edit post' : 'New post') + '</b>' +
        '<div id="create-post-footer" class="' + (ready ? 'is-ready' : '') + '"><button id="post-submit-btn" type="button" onclick="mrPublish()">' + (composeEditId ? 'Save' : 'Publish') + '</button></div></div>' +
      '<div id="create-post-scroll" class="flex-1 overflow-y-auto no-scrollbar cs-root mr-post">' +
        '<input type="file" id="media-input" accept="image/*,video/*" multiple class="hidden" onchange="handleMediaSelect(event)">' +
        '<input type="file" id="media-camera-input" accept="image/*,video/*" capture="environment" class="hidden" onchange="handleMediaSelect(event)">' +
        '<div id="compose-type-wrap">' + composeTypePickerHTML() + '</div>' +
        '<textarea id="compose-headline" class="cs-hl" rows="1" maxlength="' + COMPOSE_HEADLINE_MAX + '" placeholder="Write the headline" onkeydown="if(event.key===\'Enter\'){event.preventDefault();composeFocusFirstPara();}" oninput="onComposeHeadlineInput(this);mrGrow(this)">' + esc(composeHeadline) + '</textarea>' +
        '<div class="mr-cnt" id="cs-hl-count">' + composeHeadline.length + ' / ' + COMPOSE_HEADLINE_MAX + '</div>' +
        '<div id="compose-blocks">' + composeBlocksHTML() + '</div>' +
        '<div class="mr-hashrow"' + (composeMainWord ? '' : ' hidden') + '>' + ic('hash', 19) + '<input id="compose-mainword" type="text" maxlength="' + COMPOSE_MAINWORD_MAX + '" placeholder="campus, exams, sports" value="' + esc(composeMainWord) + '" oninput="onComposeMainWordInput(this)" autocomplete="off"></div>' +
        '<button type="button" id="compose-tag-row" onclick="openTagPeoplePicker()"' + ((composeTaggedUsers || []).length ? '' : ' hidden') + '>' + composeTagRowInnerHTML() + '</button>' +
        '<div id="compose-reqs">' + composeReqsHTML() + '</div>' +
      '</div>' +
      '<div class="mr-ptools">' + tool('text', 'Text', 'composeAddParagraph()') + tool('image', 'Photo', "composeAddMedia('image')") + tool('video', 'Video', "composeAddMedia('video')") + tool('hash', 'Hashtag', 'mrHash()') + tool('tag', 'Tag', 'openTagPeoplePicker()') + '</div>';
  });
  window.mrGrow = function(el){ if (!el) return; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  window.mrHash = function(){ var r = document.querySelector('.mr-hashrow'); if (!r) return; r.hidden = false; var i = r.querySelector('input'); i.focus(); r.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  // Publish before the post is ready: show what is missing instead of doing nothing
  window.mrPublish = function(){
    if (composeReady()) { submitPost(); return; }
    var r = document.getElementById('compose-reqs'); if (!r) return;
    r.classList.add('show'); r.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  /* ---------- Comments ---------- */
  onPhone('commentSheetPanelInnerHTML', function(old){
    var html = old.apply(null, [].slice.call(arguments, 1)), id = arguments[1] && arguments[1].id != null ? arguments[1].id : arguments[1];
    var post = typeof findPost === 'function' ? findPost(id) : null, n = post ? Number(post.comments) || 0 : 0;
    return html.replace(/(cmt-sheet-title[^>]*>)\s*Comments/, '$1' + (n ? n + (n === 1 ? ' comment' : ' comments') : 'Comments'));
  });

  /* ---------- Share sheet: the same four ways out, drawn as plain outline icons ---------- */
  ['shareExternalOption', 'shareBrandOption', 'shareBrandSvgOption'].forEach(function(name){
    onPhone(name, function(old){
      var a = [].slice.call(arguments, 1), label = name === 'shareExternalOption' ? a[1] : a[0], fn = name === 'shareExternalOption' ? a[2] : a[1];
      var k = { 'Copy link': 'copy2', WhatsApp: 'wa', Messages: 'sms', Share: 'share' }[label];
      if (!k) return;
      return '<button type="button" class="mr-sopt" onclick="' + fn + '">' + ic(k, 20, 1.6) + '<span>' + label + '</span></button>';
    });
  });

  /* ---------- Search ---------- */
  onPhone('dsChipsHTML', function(){
    var tabs = [['top', 'Top'], ['people', 'People'], ['posts', 'Posts'], ['courses', 'Courses'], ['collabs', 'Collaborations']];
    return '<div class="ds-chips">' + tabs.map(function(t){ return '<button type="button" class="ds-chip' + (discoverSearchTab === t[0] ? ' on' : '') + '" onclick="dsSetTab(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
  });
  onPhone('dsBodyHTML', function(old){
    var q = (discoverSearchQuery || '').trim().toLowerCase();
    if (!q || (discoverSearchTab !== 'courses' && discoverSearchTab !== 'collabs')) return;
    var rows;
    if (discoverSearchTab === 'courses') {
      rows = visibleCourses().filter(function(c){ return ((c.title || '') + ' ' + (c.description || '')).toLowerCase().indexOf(q) > -1; }).map(function(c){
        return '<button type="button" class="ds-post" onclick="openCourseDetail(\'' + escapeForJsAttr(c.id) + '\')"><span class="ds-post-t"><b>' + esc(c.title) + '</b><small>' + esc(stitchOrgName(c.org)) + '</small></span>' + (c.photo ? '<span class="ds-post-img"><img src="' + esc(c.photo) + '" alt=""></span>' : '') + '</button>';
      });
    } else {
      rows = collabConvos.filter(function(c){ return (c.name || '').toLowerCase().indexOf(q) > -1; }).map(function(c){
        return '<div class="ds-row" onclick="closeOverlay();switchTab(3);openConversation(\'' + escapeForJsAttr(c.id) + '\')"><span class="ph-av ds-av" style="width:44px;height:44px">' + avatarInnerHTML(c, 'w-5 h-5') + '</span><div class="ds-main"><div class="ds-name"><span>' + esc(c.name) + '</span></div></div>' + ic('chev', 18) + '</div>';
      });
    }
    return dsChipsHTML() + (rows.length ? rows.join('') : '<div class="ds-empty">Nothing found for "' + esc(q) + '".</div>');
  });

  /* ---------- Profiles ---------- */
  // Posts, Reposts, Saved (and Teaches) are icons; the names stay as labels for screen readers and on hover
  var TI = {
    posts: '<rect x="3.500" y="3.500" width="17" height="17" rx="2"/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17"/>',
    reposts: '<path d="M14.800 2.800 18 6l-3.200 3.200"/><path d="M5 13V9.500A3.500 3.500 0 0 1 8.500 6H18"/><path d="M9.200 21.200 6 18l3.200-3.200"/><path d="M19 11v3.500a3.500 3.500 0 0 1-3.500 3.500H6"/>',
    saved: '<path d="M18.500 20.500 12 15.600l-6.500 4.900V5a1.500 1.500 0 0 1 1.500-1.500h10A1.500 1.500 0 0 1 18.500 5z"/>',
    courses: '<path d="m2.500 9 9.500-4.500L21.500 9 12 13.500z"/><path d="M6.500 11v5c1.500 1.500 3.300 2.200 5.500 2.200s4-.7 5.500-2.200v-5M21.500 9v5.500"/>'
  };
  // the open tab is drawn solid, like a pressed button
  var TON = {
    posts: [0, 1, 2].map(function(r){ return [0, 1, 2].map(function(c){ return '<rect x="' + (3 + c * 6.5) + '" y="' + (3 + r * 6.5) + '" width="5" height="5" rx="1" fill="currentColor" stroke="none"/>'; }).join(''); }).join(''),
    saved: TI.saved.replace('<path', '<path fill="currentColor"')
  };
  var tabIc = function(k, on){ return '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ((on && TON[k]) || TI[k]) + '</svg>'; };
  var tabBar = function(tabs, on, fn){ return tabs.map(function(t){ return '<button type="button" onclick="' + fn + '(\'' + t[0] + '\')" class="mr-tab mr-ti' + (on === t[0] ? ' on' : '') + '" aria-label="' + t[1] + '" title="' + t[1] + '" aria-pressed="' + (on === t[0]) + '">' + tabIc(t[0], on === t[0]) + '</button>'; }).join(''); };
  onPhone('profileTabsHTML', function(){ return tabBar([['posts', 'Posts'], ['reposts', 'Reposts'], ['saved', 'Saved']], profileTab, 'profileTabSwitch'); });
  onPhone('profileScreenHTML', function(old, ov){
    return old(ov).replace('>My Network<', '>Network<');
  });
  onPhone('personProfileTabsHTML', function(){
    // Courses only shows for someone who teaches one, never what they are taking
    var p = viewedProfile || {}, teaches = visibleCourses().some(function(c){ return p.id && String(c.createdBy) === String(p.id); });
    var t = [['posts', 'Posts'], ['reposts', 'Reposts']].concat(teaches ? [['courses', 'Teaches']] : []);
    if (!t.some(function(x){ return x[0] === personProfileTab; })) personProfileTab = 'posts';
    return tabBar(t, personProfileTab, 'personProfileTabSwitch');
  });
  onPhone('personProfileTabContent', function(old){
    var p = viewedProfile || {}, name = esc((p.name || 'This person').split(' ')[0]);
    var none = function(t){ return '<div class="mr-none">' + t + '</div>'; };
    if (personProfileTab === 'reposts') return;
    if (personProfileTab === 'courses') {
      var cs = visibleCourses().filter(function(c){ return p.id && String(c.createdBy) === String(p.id); });
      return cs.length ? cs.map(function(c){ return '<button type="button" class="ds-post" onclick="openCourseDetail(\'' + escapeForJsAttr(c.id) + '\')"><span class="ds-post-t"><b>' + esc(c.title) + '</b><small>' + (c.modules || []).length + ' modules</small></span>' + (c.photo ? '<span class="ds-post-img"><img src="' + esc(c.photo) + '" alt=""></span>' : '') + '</button>'; }).join('') : none(name + ' has no courses yet.');
    }
    var all = p.id ? feedPosts.filter(function(x){ return String(x.authorId) === String(p.id) && !x.isRepost; }).sort(byNewestFirst) : [];
    return all.length ? '<div class="profile-thumb-grid">' + all.map(function(x){ return profileGridItem(x, 'author-pictures:' + p.id); }).join('') + '</div>' : none(name + ' has not posted yet.');
  });
  onPhone('personProfileHTML', function(old, embed){
    var html = old(embed); if (embed || html.indexOf('pp-mhdr') < 0) return html;
    return html.replace(/(pp-mhdr"[\s\S]*?<\/button>)/, '$1<span style="flex:1"></span><button type="button" class="mr-qr" onclick="openOverlayFrom(\'personProfile\',\'personProfileQR\')" aria-label="QR code">' + ic('qr', 23, 1.6) + '</button>' + personProfileDotsHTML('mr-qr'));
  });

  /* ---------- Notifications: Accept and Decline in words ---------- */
  onPhone('connectRequestActionsHTML', function(old, n){
    if (n.connectionStatus === 'accepted' || n.connectionStatus === 'declined') return;
    return '<div class="mr-yn"><button type="button" class="y" onclick="event.stopPropagation(); acceptConnection(\'' + n.id + '\')">Accept</button><button type="button" onclick="event.stopPropagation(); declineConnection(\'' + n.id + '\')">Decline</button></div>';
  });

  document.addEventListener('DOMContentLoaded', topSearch);
  onPhone('resetTopBar', function(old){ old(); topSearch(); return null; });

  /* ---------- Opportunities ---------- */
  function daysLeft(job){
    if (!job || !job.deadlineDate) return null;
    var d = new Date(job.deadlineDate + 'T23:59:59'); if (isNaN(d)) return null;
    return Math.max(0, Math.ceil((d - Date.now()) / 864e5) - 1);
  }
  function closesText(job){
    if (job.type === 'Course') return job.deadline || 'Self-paced';
    var n = daysLeft(job);
    if (n === null) return (job.deadline || '').replace(/^Deadline\s+/i, 'Closes ');
    if (n <= 10) return n === 0 ? 'Closes today' : n === 1 ? '1 day left' : n + ' days left';
    var d = new Date(job.deadlineDate + 'T12:00:00');
    return 'Closes ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: d.getFullYear() === new Date().getFullYear() || d - Date.now() < 200 * 864e5 ? undefined : 'numeric' });
  }
  function isSoon(job){ var n = daysLeft(job); return job.type !== 'Course' && n !== null && n <= 10; }
  onPhone('jobCard', function(old, job){
    var open = job.isCatalogCourse ? "openCourseDetail('" + job.id + "')" : "openJobOrClassroom('" + job.id + "')";
    var place = job.type === 'Course' ? '' : (job.mode === 'Online' ? 'online' : (job.location || job.place || ''));
    var who = job.type === 'Course' ? stitchOrgName(job.org || job.sub) : (job.org || job.sub || '');
    return '<div onclick="' + open + '" class="career-job-row mr-job cursor-pointer"><div class="tx"><div class="t">' + esc(job.title) + '</div>' + (jobStatusBadge(job) ? '<div class="b">' + jobStatusBadge(job) + '</div>' : '') +
      '<div class="s">' + esc([who, place].filter(Boolean).join(', ')) + '</div><div class="d' + (isSoon(job) ? ' soon' : '') + '">' + esc(closesText(job)) + '</div></div>' +
      '<button type="button" onclick="event.stopPropagation(); toggleSaveJob(\'' + job.id + '\')" data-save-job="' + job.id + '" aria-label="Save" class="like-tap save-tap opp-card-save' + (job.saved ? ' is-saved' : '') + '">' + Icon(job.saved ? 'bookmark' : 'bookmarkOutline', 'w-5 h-5') + '</button></div>';
  });
  function grouped(list){
    var soon = list.filter(isSoon).sort(function(a, b){ return daysLeft(a) - daysLeft(b); });
    var open = list.filter(function(j){ return !isSoon(j) && j.type !== 'Course'; });
    var crs = list.filter(function(j){ return j.type === 'Course'; });
    return soon.concat(open, crs).map(jobCard).join('');   // one list, no headings: the ones closing first are at the top
  }
  // All: the ones closing soon stay at the top, then every kind together from A to Z
  function allTogether(list){
    var name = function(j){ return String(j.title || '').replace(/^[^A-Za-z0-9\u00C0-\uFFFF]+/, ''); };
    var soon = list.filter(isSoon).sort(function(a, b){ return daysLeft(a) - daysLeft(b) || name(a).localeCompare(name(b), 'en', { sensitivity: 'base', numeric: true }); });
    var rest = list.filter(function(j){ return !isSoon(j); }).sort(function(a, b){ return name(a).localeCompare(name(b), 'en', { sensitivity: 'base', numeric: true }); });
    return soon.concat(rest).map(jobCard).join('');
  }
  onPhone('jobsContent', function(){ if (jobsSub !== 'all' || careerSearchQuery.trim()) return; var c = allExploreCards(); return c.length ? allTogether(c) : careerEmptyHTML(); });
  onPhone('careerListOrEmpty', function(old, list){ return list.length ? grouped(list) : undefined; });
  onPhone('renderJobMarket', function(old){
    old();
    var b = document.getElementById('career-dashes-btn'); if (b && !b.hasAttribute('data-wallet')) b.innerHTML = ic('dotsV', 24);
    return null;
  });

  // One listing: three facts side by side, then what the role is and what to have ready
  onPhone('jobDetailBodyHTML', function(old, job){
    if (job.type === 'Course') return;
    var det = Array.isArray(job.details) ? job.details.filter(function(x){ return x && x.key && x.value; }) : [], by = {};
    det.forEach(function(x){ by[x.key] = x.value; });
    var n = daysLeft(job), place = job.location || job.place || by.where || (job.mode === 'Online' ? 'Online' : 'On site');
    var len = by.length || job.duration || job.type;
    var facts = [n === null ? [(job.deadline || '').replace(/^Deadline\s+/i, '') || 'Open', 'deadline'] : n === 0 ? ['Today', 'last day'] : [n + (n === 1 ? ' day' : ' days'), 'left to apply'], [place, job.mode === 'Online' ? 'online' : (job.mode || 'on site').toLowerCase().replace('-', ' ')], [len, len === job.type ? 'type' : job.type.toLowerCase()]];
    var used = { where: 1, length: 1 }, extra = det.filter(function(x){ return !used[x.key]; });
    var roles = Array.isArray(job.roles) ? job.roles.filter(Boolean) : [];
    var secs = oppDescSections(job.description).filter(function(x){ return !/^HOW TO (APPLY|JOIN)$/.test(x.h); });
    var nice = function(h){ return h ? h.charAt(0) + h.slice(1).toLowerCase() : ''; };
    return '<div class="mr-facts">' + facts.map(function(f){ return '<div><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>'; }).join('') + '</div>' +
      (secs.length ? secs : [{ h: '', body: 'No description provided.' }]).map(function(x, i){ return '<div class="mr-sec">' + esc(nice(x.h) || (i ? '' : 'About the role')) + '</div><div class="mr-body">' + esc(x.body) + '</div>'; }).join('') +
      (extra.length ? '<div class="mr-sec">Good to know</div>' + extra.map(function(x){ return '<div class="mr-kv"><span>' + esc(x.label || '') + '</span><b>' + esc(x.value) + '</b></div>'; }).join('') : '') +
      (roles.length ? '<div class="mr-sec">Open roles</div><div class="mr-body">' + esc(roles.join(', ')) + '</div>' : '');
  });
  onPhone('oppHowToCardHTML', function(old, title, inner, note){
    var job = findJob(activeJobId);
    if (title !== 'How to apply' || !job || (job.applyMethod === 'website' && job.website)) return;
    var seen = {}, docs = ['resume'].concat(job.requiredDocs || []).filter(function(d){ var k = /^(cv|resume)$/i.test(d) ? 'resume' : d; if (seen[k]) return false; seen[k] = 1; return true; });
    return '<div class="mr-sec">What to have ready</div>' + (note ? '<div class="mr-body" style="margin-bottom:6px">' + esc(note) + '</div>' : '') +
      docs.map(function(d){ return '<div class="mr-row">' + ic('file') + '<div><b>' + esc(/^(cv|resume)$/i.test(d) ? 'Resume or CV' : oppDocLabel(d)) + '</b><small>PDF or Word</small></div></div>'; }).join('');
  });
  // The step pill became a bar with one part per step
  function stepBar(html){
    return String(html).replace(/<div class="op-step"><span class="op-pill op-tab on">Step (\d+) of (\d+)<\/span><span class="op-sub">([\s\S]*?)<\/span><\/div>/, function(m, a, b, t){
      var s = ''; for (var i = 1; i <= +b; i++) s += '<i' + (i <= +a ? ' class="on"' : '') + '></i>';
      return '<div class="mr-step"><div><b>' + t + '</b><span>Step ' + a + ' of ' + b + '</span></div><div class="seg">' + s + '</div></div>';
    });
  }
  ['jobApplyHTML', 'postOpportunityHTML'].forEach(function(n){ onPhone(n, function(old){ return stepBar(old().replace('>New listing<', '>Post an opportunity<')); }); });

  /* ---------- Career Space: plain rows, no tiles ---------- */
  onPhone('careerMenuTileHTML', function(old, onclick, icon, title, desc, muted){
    var k = { bookmarkOutline: 'bookmark', plus: 'plus', trending: 'trend', coin: 'wallet', cedi: 'wallet', file: 'file', clock: 'clock', lock: 'lock', block: 'lock' }[icon] || 'chev';
    return '<button type="button" class="mr-row mr-crow' + (muted ? ' off' : '') + '" onclick="' + onclick + '">' + ic(k) + '<div><b>' + title + '</b><small>' + desc + '</small></div>' + ic('chev', 18) + '</button>';
  });
  var STEP = { applied: ['Sent', 1], under_review: ['In review', 2], shortlisted: ['Shortlisted', 3], interview: ['Interview', 4], offer: ['Offer', 5], offer_accepted: ['Accepted', 5], rejected: ['Not successful', 0], withdrawn: ['Withdrawn', 0], closed: ['Closed', 0] };
  function appsHTML(max){
    var list = allJobs().filter(function(j){ return j.type !== 'Course' && isJobApplied(j); });
    if (!list.length) return '';
    return '<div class="mr-sec" style="margin-top:26px">Your applications' + (list.length > max ? '<button type="button" onclick="openOverlayFrom(\'careerMenu\',\'careerAnalytics\')">See all</button>' : '') + '</div>' + list.slice(0, max).map(function(j){
      var s = STEP[myJobApplicantStatus(j)] || STEP.applied, seg = '';
      for (var i = 1; i <= 5; i++) seg += '<i' + (i <= s[1] ? ' class="on"' : '') + '></i>';
      return '<button type="button" class="mr-app" onclick="openJobFromAnalytics(\'' + j.id + '\')"><div><b>' + esc(j.title) + '</b><span>' + s[0] + '</span></div><small>' + esc(j.org || '') + '</small><div class="seg">' + seg + '</div></button>';
    }).join('');
  }
  onPhone('careerMenuPageHTML', function(old){
    return old().replace('>Opportunities</div>', '>Career Space</div>').replace('</div>\n            </div>\n            </div>', '</div>' + appsHTML(4) + '</div></div>');
  });
  onPhone('careerAnalyticsHTML', function(){
    var apps = allJobs().filter(function(j){ return j.type !== 'Course' && isJobApplied(j); });
    var st = apps.map(function(j){ return (STEP[myJobApplicantStatus(j)] || STEP.applied); });
    var at = function(n){ return st.filter(function(s){ return s[1] >= n; }).length; };
    var weeks = [], now = new Date(); now.setHours(0, 0, 0, 0);
    for (var i = 5; i >= 0; i--) { var a = new Date(now - (i * 7 + 6) * 864e5), b = +now - i * 7 * 864e5 + 864e5; weeks.push({ d: new Date(b - 864e5), n: apps.filter(function(j){ var x = jobApplication(j) || {}, t = +new Date(x.appliedDate || x.appliedAt || 0); return t >= +a && t < b; }).length }); }
    return '<div class="overflow-y-auto no-scrollbar flex-1">' + overlayHeader('Career analytics', '20px') + '<div class="mr-pg">' +
      '<div class="mr-nums">' + [[apps.length, 'sent'], [at(2), 'in review'], [at(4), at(4) === 1 ? 'interview' : 'interviews']].map(function(x){ return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="mr-sec">Applications sent<span>Last 6 weeks</span></div><div class="mr-help">Taller bars are busier weeks. Empty weeks show where you paused.</div>' + bars(weeks) +
      '<div class="mr-sec">Where they stand</div>' + (apps.length ? '<div class="mr-help">Each bar is a share of the ' + apps.length + ' you sent.</div>' + [['Sent', apps.length], ['In review', at(2)], ['Shortlisted', at(3)], ['Interview', at(4)], ['Offer', at(5)]].map(function(x){ return '<div class="mr-hb"><span>' + x[0] + '</span><div><i style="width:' + Math.round(x[1] / apps.length * 100) + '%"></i></div><b>' + x[1] + '</b></div>'; }).join('') : '<div class="mr-help">Apply to an opportunity and its progress shows here.</div>') +
      appsHTML(50) + '</div></div>';
  });
  function bars(list){
    var max = Math.max.apply(null, list.map(function(x){ return x.n; }).concat([1])), top = Math.max.apply(null, list.map(function(x){ return x.n; }));
    return '<div class="mr-bars">' + list.map(function(x){ return '<div><b>' + (x.n || '') + '</b><i class="' + (x.n ? (x.n === top ? 'top' : 'on') : '') + '" style="height:' + Math.max(3, x.n / max * 130) + 'px"></i><span>' + x.d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</span></div>'; }).join('') + '</div>';
  }
  window.MR.bars = bars;

  // Saved listings: a nudge when one closes within three days (once per listing)
  function deadlineNudge(){
    try {
      if (!window.__stitchInApp || typeof addNotif !== 'function' || (typeof appPrefs !== 'undefined' && appPrefs.notifReminders === false)) return;
      var key = 'stittch_deadline_nudged', done = JSON.parse(localStorage.getItem(key) || '[]');
      allExploreCards().forEach(function(j){
        var n = daysLeft(j); if (!j.saved || j.type === 'Course' || n === null || n > 3 || isJobApplied(j) || done.indexOf(j.id) > -1) return;
        done.push(j.id);
        addNotif({ id: 'deadline-' + j.id, type: 'opportunity', source: 'career', icon: 'briefcase', iconBg: 'bg-gray-100', iconClass: 'text-gray-600', name: j.title, message: (n === 0 ? 'Closes today' : 'Closes in ' + n + (n === 1 ? ' day' : ' days')) + '. You saved this one.', jobId: j.id, createdAt: Date.now() });
      });
      localStorage.setItem(key, JSON.stringify(done.slice(-200)));
    } catch (e) {}
  }
  setTimeout(deadlineNudge, 20000); setInterval(deadlineNudge, 36e5);

  /* ---------- Messages ---------- */
  onPhone('convoRowPreviewPrefix', function(old, c){ return old(c).replace(/^~ (\S+).*: $/, '$1: '); });
  onPhone('requestRow', function(old, c){
    var id = escapeForJsAttr(c.id), open = "openPersonProfileForConvo('" + id + "')";
    return '<div class="mr-req"><div class="mg-av" onclick="' + open + '">' + avatarMediaHTML(c.photo, c.icon, 'w-6 h-6', c.name) + '</div><div class="tx"><div onclick="' + open + '"><b>' + esc(c.name) + '</b><small>' + esc(c.time || '') + '</small><p>' + esc(c.preview || 'Wants to connect with you') + '</p></div></div>' +
      '<div class="rq-yn"><button type="button" class="rq-c" onclick="event.stopPropagation(); rejectRequest(\'' + id + '\')" title="Decline" aria-label="Decline the request from ' + esc(c.name) + '"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button><button type="button" class="rq-c y" onclick="event.stopPropagation(); acceptRequest(\'' + id + '\')" title="Accept" aria-label="Accept the request from ' + esc(c.name) + '"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.8l4 4L18 7.6"/></svg></button></div></div>';
  });
  onPhone('sentRequestRow', function(old, c){
    var id = escapeForJsAttr(c.id);
    return '<div class="mr-req sent"><div class="mg-av" onclick="openPersonProfileForConvo(\'' + id + '\')">' + avatarMediaHTML(c.photo, c.icon, 'w-6 h-6', c.name) + '</div><div class="tx"><b>' + esc(c.name) + '</b><small>' + esc(c.preview && c.preview !== 'Invitation sent' ? c.preview : 'Sent ' + (c.time || '')) + '</small></div><button type="button" class="rq-c" onclick="event.stopPropagation(); confirmWithdrawSentRequest(\'' + id + '\',\'' + escapeForJsAttr(c.name) + '\')" title="Cancel" aria-label="Cancel your request to ' + esc(c.name) + '"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></div>';
  });
  onPhone('inboxContent', function(old){
    var html = old();
    if (inboxFilter !== 'requests' || (inboxSearchActive && inboxSearchQuery.trim())) return html;
    var tpl = T(html), box = tpl.content;
    var head = function(el, t){ if (el) el.insertAdjacentHTML('beforebegin', '<div class="mr-sec mr-pad">' + t + '</div>'); };
    head(box.querySelector('.mr-req:not(.sent)'), 'Waiting for you'); head(box.querySelector('.mr-req.sent'), 'You sent');
    return tpl.innerHTML;
  });

  /* Contact info and collaboration info */
  onPhone('convoProfileHTML', function(old, embed){
    var html = old(embed); if (embed && M()) return html;
    var tpl = T(html), box = tpl.content;
    var acts = box.querySelector('.mg-acts'), stats = box.querySelector('.mg-stats');
    if (!acts || !stats) return html;
    var on = isConvoNotifEnabled(activeConvoId);
    acts.style.gridTemplateColumns = 'repeat(' + (acts.children.length + 1) + ',1fr)';
    acts.insertAdjacentHTML('beforeend', '<button type="button" onclick="toggleConvoNotifPref()" class="mg-act cp-press' + (on ? '' : ' off') + '">' + ic('bell') + '<span>' + (on ? 'Alerts' : 'Muted') + '</span></button>');
    var m = collectConvoMedia(activeConvoId), n = m.images.length + m.docs.length + m.links.length;
    stats.outerHTML = '<div class="mr-sec">Shared' + (n ? '<button type="button" onclick="openConvoMediaLinksDocs()">See all</button>' : '') + '</div>' +
      (m.images.length ? '<div class="mr-shared">' + m.images.slice(-3).reverse().map(function(x){ var u = typeof x === 'string' ? x : (x.src || x.url || x.dataUrl || x.thumbnail || ''); return '<button type="button" onclick="openConvoMediaLinksDocs()"><img src="' + esc(u) + '" alt="" onerror="this.style.opacity=0"></button>'; }).join('') + '</div>' : '') +
      '<div class="mr-help">' + (n ? [[m.images.length, 'picture or video', 'pictures and videos'], [m.docs.length, 'document', 'documents'], [m.links.length, 'link', 'links']].filter(function(x){ return x[0]; }).map(function(x){ return x[0] + ' ' + (x[0] === 1 ? x[1] : x[2]); }).join(', ') : 'Pictures, files and links you share show here.') + '</div>';
    return tpl.innerHTML;
  });
  onPhone('newCollabSelectHTML', function(old){
    var n = newCollabSelected.size;
    return old().replace('<div class="nc-title">New collaboration</div>', '<div class="nc-title">Select people</div>').replace('<div class="nc-label">Contacts</div>', '<div class="nc-label">Your network</div>').replace('>Next (' + n + ')<', '>Next, ' + n + ' selected<');
  });

  // Listing title: one line when it fits (a little smaller if needed). A longer one breaks onto the next line so the whole name shows
  function fitTitles(){
    if (!M()) return;
    document.querySelectorAll('#overlay .op-pg .op-title').forEach(function(t){
      if (t.closest('.op-apply') || t.__fit === t.textContent + t.clientWidth) return;
      var s = 21; t.style.setProperty('white-space', 'nowrap', 'important'); t.style.setProperty('font-size', s + 'px', 'important');
      while (t.scrollWidth > t.clientWidth && s > 18) { s -= .5; t.style.setProperty('font-size', s + 'px', 'important'); }
      if (t.scrollWidth > t.clientWidth) t.style.setProperty('font-size', '21px', 'important');
      t.style.setProperty('white-space', 'normal', 'important'); t.style.setProperty('overflow-wrap', 'anywhere', 'important'); // free to break, even if the page gets narrower later
      t.__fit = t.textContent + t.clientWidth;
    });
    document.querySelectorAll('#overlay h1:has(+ .cx-upd)').forEach(function(t){
      if (!t.clientWidth || t.__fit === t.textContent + t.clientWidth) return;
      var s = 17; t.style.setProperty('font-size', s + 'px', 'important');
      while (t.scrollWidth > t.clientWidth && s > 14) { s -= .5; t.style.setProperty('font-size', s + 'px', 'important'); }
      t.__fit = t.textContent + t.clientWidth;
    });
  }
  // Top of a chat: three or four long names that still do not fit show as first and last name (the full name is on the info page)
  function fitName(){
    var e = document.getElementById('chat-header-name'), m = e && typeof convoMeta !== 'undefined' && convoMeta[activeConvoId];
    if (!M() || !e || e.__fit || !m || m.icon === 'users' || e.scrollWidth <= e.clientWidth) return;
    var p = e.textContent.trim().split(/\s+/); e.__fit = 1; if (p.length < 3) return;
    e.title = e.textContent.trim(); e.textContent = p[0] + ' ' + p[p.length - 1]; e.style.setProperty('--nl', Math.max(6, e.textContent.length));
  }
  function watch(){ var o = document.getElementById('overlay'); if (!o) { setTimeout(watch, 600); return; } var q = 0; new MutationObserver(function(){ if (q) return; q = requestAnimationFrame(function(){ q = 0; fitTitles(); fitName(); if (MR.after) MR.after(); }); }).observe(o, { childList: true, subtree: true }); fitTitles(); }
  watch();

  // Live meeting: start now, or pick a day and time (the app already had both pages)
  onPhone('newMeetingHTML', function(old){
    var html = old(), sch = meetingDraft.kind === 'scheduled';
    if (meetingDraft.postToConvo) return html;
    var c = function(k, l){ return '<button type="button" class="' + ((k === 'scheduled') === sch ? 'on' : '') + '" onclick="MR.meet(\'' + k + '\')">' + l + '</button>'; };
    return html.replace(/(<div class="nm-title">)[^<]*/, '$1Live meeting').replace(/(<div class="nm-body no-scrollbar">)/, '$1<div class="mr-chips" style="margin:4px 0 18px">' + c('live', 'Start now') + c('scheduled', 'Schedule') + '</div>');
  });
  window.MR.meet = function(k){ if (meetingDraft.kind === k) return; meetingDraft.kind = k; rerenderOverlayKeepScroll('newMeeting'); };

  Object.assign(P, {
    hand:'<path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    screen:'<path d="M13 3H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3"/><path d="M8 21h8"/><path d="M12 17v4"/><path d="m17 8 5-5"/><path d="M17 3h5v5"/>',
    back:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    camera:'<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
    trash:'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    check:'<path d="M20 6 9 17l-5-5"/>',
    lock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    award:'<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
    right:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    micOff:'<path d="M12 19v3"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M16.95 16.95A7 7 0 0 1 5 12v-2"/><path d="M18.89 13.23A7 7 0 0 0 19 12v-2"/><path d="m2 2 20 20"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/>',
    volume:'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
    videoOff:'<path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196"/><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"/><path d="m2 2 20 20"/>',
    hangup:'<path d="M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272"/><path d="M22 2 2 22"/><path d="M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473"/>',
    notes:'<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',
    mini:'<path d="m14 10 7-7"/><path d="M20 10h-6V4"/><path d="m3 21 7-7"/><path d="M4 14h6v6"/>',
    addUser:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
    folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    quiz:'<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    cards:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    ptest:'<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="m9 15 2 2 4-4"/>',
    timer:'<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    cap:'<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    lines:'<path d="M21 5H3"/><path d="M15 12H3"/><path d="M17 19H3"/>',
    flow:'<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
    play:'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    circlePlay:'<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/><circle cx="12" cy="12" r="10"/>',
    zap:'<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
    house:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    tutor:'<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
    download:'<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    captions:'<rect width="18" height="14" x="3" y="5" rx="2" ry="2"/><path d="M7 15h4m4 0h2M7 11h2m4 0h4"/>',
    gear:'<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    rotate:'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    grip:'<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
    clip:'<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
    report:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    people:'<path d="m16 11 2 2 4-4"/><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
    money:'<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>'
  });

  // Work on markup without loading its pictures or videos
  function T(html){ var t = document.createElement('template'); t.innerHTML = html; return t; }

  /* ---------- Chat: names in groups, and messages from the same person sit together ---------- */
  onPhone('convoLogHTMLInner', function(old){
    var html = old(); if (!html) return html;
    var meta = activeConvoMetaSafe(activeConvoId), group = meta && meta.icon === 'users';
    var msgs = conversationMessages[activeConvoId] || [], t = T(html), prev = null, byTime = {};
    msgs.forEach(function(m){ byTime[String(m.time)] = m; });
    [].forEach.call(t.content.children, function(el){
      var key = el.getAttribute('data-cv-key');
      if (!key) { prev = null; return; }
      var m = byTime[key.split('|').pop()]; if (!m) { prev = null; return; }
      var who = m.from === 'me' ? 'me' : 'them:' + (m.fromUser || '');
      if (who === prev) el.classList.add('mr-cont');
      if (group && m.from === 'them' && m.fromUser) {
        var p = (meta.members || []).find(function(x){ return String(x.otherUserId) === String(m.fromUser); });
        el.classList.add('mr-grp');
        el.insertAdjacentHTML('afterbegin', '<span class="mr-gav' + (who === prev ? ' off' : '') + '"' + (who === prev ? '' : ' onclick="openPersonProfile(\'' + escapeForJsAttr(m.fromUser) + '\')"') + '>' + (who === prev ? '' : avatarMediaHTML(p && p.photo, 'user', 'w-4 h-4', p && p.name)) + '</span>');
        var box = el.querySelector('.msg-hov'), bub = el.querySelector('.cv-bub');
        if (who !== prev) (bub || box).insertAdjacentHTML('afterbegin', '<div class="mr-gname">' + esc((p && p.name) || 'Member') + '</div>');
      }
      prev = who;
    });
    return t.innerHTML;
  });

  /* ---------- Calls ---------- */
  var CALL = { mic: 'mic', micOff: 'micOff', volume: 'volume', video: 'video', cameraOff: 'videoOff', dotsH: 'dots', phoneHangup: 'hangup', edit: 'notes', share: 'screen', invite: 'addUser', personPlus: 'addUser' };
  onPhone('cuCtlInnerHTML', function(old, o){
    if (!CALL[o.icon]) return;
    return '<span class="cu-ctl-btn">' + ic(CALL[o.icon], 24) + '</span><span class="cu-ctl-label">' + esc(o.label || '') + '</span>';
  });
  function manyCall(){ return isGroupCallConvo(callState.convoId) || isMeetingConvo(callState.convoId); }
  function oneToOneVoice(){ return callState.type !== 'video' && !isGroupCallConvo(callState.convoId) && !isMeetingConvo(callState.convoId); }
  onPhone('callControlsHTML', function(old){
    var html = old();
    // Group calls and meetings: Share sits on the bar and More moved to the top right, so the bar stays on one line.
    // Phone browsers cannot share the screen, so there Share opens slides
    if (manyCall()) {
      var can = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
      // Slides and screen sharing only exist in group calls: in a meeting this button sends the meeting link
      var sh = isMeetingConvo(callState.convoId) ? cuCtlHTML({ id: 'mr-share-btn', onclick: 'shareActiveMeetingLink()', icon: 'invite', label: 'Invite' }).trim() : callState.connected && window.CT && CT.present ? cuCtlHTML({ id: 'mr-share-btn', onclick: can ? 'CT.shareScreen()' : 'CT.present()', icon: 'share', label: 'Share' }).trim() : '';
      return html.replace(/<button id="(?:call|meeting)-more-btn"[\s\S]*?<\/button>/, sh);
    }
    if (!oneToOneVoice() || !callState.connected) return html;
    // Voice call: Mute, Speaker, Add, Notes, End. The camera at the top right switches to video
    return html.replace(/<button id="call-more-btn"[\s\S]*?<\/button>/, function(add){ return add + cuCtlHTML({ onclick: 'openCallNotes()', icon: 'edit', label: 'Notes' }); }).replace('cu-voicegrid"', 'cu-voicegrid cu-v5"');
  });
  onPhone('callStageHTML', function(old){
    var html = old(); if (!oneToOneVoice()) return html;
    var meta = convoMeta[callState.convoId] || { name: 'Unknown' }, e = Object.values(callPeers)[0];
    var st = callState.connected ? (callState.statusOverride ? esc(callState.statusOverride) : '<span id="call-timer">' + formatCallTime(callState.seconds) + '</span>') + (e && e.muted ? '<span>, muted</span>' : '') : callRingStatusText();
    return html.replace(/<div class="cu-voice-sub"[\s\S]*?<\/div>/, '<div id="call-display-name" class="cu-voice-name">' + esc(callDisplayName(meta)) + '</div><div class="cu-voice-sub">' + st + '</div>');
  });
  onPhone('callHTML', function(old){
    var html = old(), t = T(html), h = t.content.querySelector('#call-header'), scr = t.content.querySelector('#call-screen');
    if (!h || !scr) return html;
    scr.classList.add('mr-call');
    var min = h.querySelector('.cu-ic-min'); if (min) min.innerHTML = ic('mini', 21);
    if (manyCall()) {
      var top = h.querySelector('.cu-vppl,.cu-ppl') || h.querySelector('[onclick*="shareActiveMeetingLink"]');
      if (top) { top.setAttribute('onclick', isMeetingConvo(callState.convoId) ? 'toggleMeetingMenu()' : 'toggleCallMoreSheet()'); top.title = 'More'; top.setAttribute('aria-label', 'More'); top.innerHTML = ic('dots', 24); }
    }
    var sw = h.querySelector('.cu-switch'); if (sw) sw.innerHTML = ic(callState.type === 'video' ? 'phone' : 'video', 22);
    if (oneToOneVoice()) {
      scr.classList.add('mr-voice');
      h.className = 'mr-ctop';
      h.innerHTML = '<button type="button" class="mr-round" onclick="minimizeCall()" aria-label="Shrink the call">' + ic('mini', 21) + '</button><span></span><button type="button" id="call-switch-btn" class="mr-round" onclick="switchCallToVideo()" title="Switch to video call" aria-label="Switch to video call">' + ic('video', 22) + '</button>';
    }
    return t.innerHTML;
  });

  // The list of people used to open from the top right: it is the "People" button inside More now (adding people is in there)
  onPhone('callMoreSheetHTML', function(old){
    var html = old(); if (!html || !isGroupCallConvo(callState.convoId) || !window.CT || !CT.people) return html;
    return html.replace(/openAddToCall\(\)/g, 'CT.people()').replace(/>Add people</g, '>People<');
  });

  // Live meeting: the same More sheet as group calls. Raise hand and reactions on one line, then the actions
  onPhone('meetingSheetHTML', function(){
    if (meetingSheet !== 'menu' || !activeMeeting) return;
    var up = callState.handRaised, un = meetingChat.unread, code = activeMeeting.code, adm = activeMeeting.isAdmin;
    var t = function(i, l, go){ return '<button type="button" class="cu-tile2" onclick="closeMeetingSheet();' + go + '"><span class="cu-tile2-ic">' + ic(i, 24) + '</span><span>' + l + '</span></button>'; };
    var tiles = [t('sms', un > 0 ? 'Messages (' + un + ')' : 'Messages', 'openMeetingChatPage()')].concat(code ? [t('addUser', 'Invite link', 'shareActiveMeetingLink()'), t('cards', 'Copy link', "copyMeetingLink('" + esc(code) + "')")] : [], adm ? [t('micOff', callEveryoneMuted ? 'Unmute everyone' : 'Mute everyone', 'muteEveryoneInCall()')] : []);
    return '<div class="cu-backdrop" onclick="closeMeetingSheet()"></div><div class="cu-bsheet mr-mm"><div class="cu-bsheet-grab"></div><div class="top"><button type="button" class="hd' + (up ? ' on' : '') + '" onclick="closeMeetingSheet();toggleCallHand()">' + ic('hand', 18) + '<span>' + (up ? 'Lower hand' : 'Raise hand') + '</span></button>' +
      MEETING_REACTIONS.map(function(r){ return '<button type="button" class="re" onclick="sendMeetingReaction(\'' + r.icon + '\')" aria-label="' + esc(r.label) + '">' + cuEmoji(r.icon) + '</button>'; }).join('') + '</div>' +
      '<div class="gr" style="grid-template-columns:repeat(' + tiles.length + ',minmax(0,1fr))">' + tiles.join('') + '</div>' + (adm ? '<button type="button" class="end" onclick="closeMeetingSheet();confirmEndMeetingForAll()">End meeting for everyone</button>' : '') + '</div>';
  });

  /* ---------- Workspace ---------- */
  function myCourses(){ try { return allCourses.filter(function(c){ return enrolledCourseIds.indexOf(c.id) > -1 && !c.archived; }); } catch (e) { return []; } }
  function courseProg(c){
    var all = courseAllItems(c), d = all.filter(isCourseItemComplete).length;
    return { all: all, done: d, pct: all.length ? Math.round(d / all.length * 100) : 0, next: courseNextItem(c) };
  }
  // The enrolled course to carry on with: the one furthest along that is not finished yet
  function continueCourse(){
    var best = null;
    myCourses().forEach(function(c){ var p = courseProg(c); if (!p.next || p.pct >= 100) return; if (!best || p.pct > best.p.pct) best = { c: c, p: p }; });
    return best;
  }
  var WAVE = '<svg class="wv" viewBox="0 0 350 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14C60-6 110 2 170 14s120 14 180-6v32H0z"/></svg>';
  function tool(go, icon, label){ return '<button class="ws-tool mr-tool" onclick="' + go + '">' + ic(icon, 22) + '<span>' + label + '</span></button>'; }
  function hw(k){ return ic({ home: 'house', tutor: 'tutor', courses: 'book' }[k], 22) + '<span>' + { home: 'Home', tutor: 'Festus', courses: 'Courses' }[k] + '</span>'; }
  var libQ = '', libF = 'all';
  function kindOf(x){ var e = String(x.ext || '').toLowerCase(); return /pdf/.test(e) ? 'pdf' : /doc/.test(e) ? 'word' : /ppt/.test(e) ? 'slides' : 'other'; }
  var libSrc = [];
  function fmtSize(n){ return !n ? '' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function libRows(){
    var q = libQ.trim().toLowerCase();
    var l = libSrc.filter(function(x){ return (libF === 'all' || kindOf(x) === libF) && (!q || String(x.name).toLowerCase().indexOf(q) > -1); });
    if (!l.length) return libSrc.length ? '<div class="mr-help" style="padding:18px 0">Nothing matches that.</div>' : '';
    return l.map(function(x){
      var r = x.res || {}, size = fmtSize(r.file && r.file.size);
      var sub = x.busy ? 'Reading the file' : !x.text ? 'We could not read any text in this file' : [size, x.from].filter(Boolean).join(', ');
      return '<div class="mr-file"><span class="ft">' + esc(String(x.ext || 'doc').toUpperCase().slice(0, 4)) + '</span><div><b>' + esc(x.name) + '</b><small>' + esc(sub) + '</small></div>' +
        (String(x.id).indexOf('cw') === 0 ? '' : '<button type="button" aria-label="Delete ' + esc(x.name) + '" onclick="MR.ws.del(\'' + escapeForJsAttr(String(x.id)) + '\')">' + ic('trash', 19) + '</button>') + '</div>';
    }).join('');
  }
  function clean(t){ return String(t == null ? '' : t).replace(/\*\*/g, '').replace(/\s*\[\d{1,2}\]/g, '').replace(/\\/g, '').trim(); }
  window.MR.on = M;
  // For the desktop design
  Object.assign(window.MR, { esc: esc, T: T, courseProg: courseProg, continueCourse: continueCourse, myCourses: myCourses, wave: WAVE });
  window.MR.ws = {
    mic: function(){ return !window.LESSONS_ON ? '' : '<button class="ws-circ" onclick="wsTalk()" aria-label="Talk to Festus">' + ic('mic', 22) + '</button>'; },
    dock: hw,
    studio: function(o){
      var lim = window.payLimit && payLimit('chat');
      var t = function(k, i, a, b){ return '<button type="button" class="mr-st" onclick="wsOpenSub(\'' + k + '\')"><span class="h">' + ic(i, 23) + '</span><b>' + a + '</b><small>' + b + '</small></button>'; };
      return (lim ? '<button type="button" class="mr-bal" onclick="wsPrices()">' + lim.left + ' left today</button>' : '') +
        '<div class="mr-using">' + ic('files', 20) + '<b>' + (o.sources ? 'Using ' + o.sources + (o.sources === 1 ? ' source' : ' sources') : 'No sources yet') + '</b><button type="button" onclick="wsSources()">' + (o.sources ? 'Change' : 'Add one') + '</button></div>' +
        '<div class="mr-stu">' + t('summary', 'lines', 'Summary', 'Key points in a minute') + t('diagrams', 'flow', 'Diagram', 'See how it connects') +
        t('flashcards', 'cards', 'Flashcards', 'Made from your notes') + t('practice', 'quiz', 'Quiz', 'Mock test, marked') +
        (window.LESSONS_ON ? t('talk', 'mic', 'Talk to Festus', 'Hands-free lesson') + t('video', 'circlePlay', 'Video lesson', 'Narrated slides') : '') +
        t('cheat', 'zap', 'Quick revision', 'Everything on one page') + t('saved', 'bookmark', 'Saved', o.saved ? o.saved + (o.saved === 1 ? ' thing' : ' things') + ' you made' : 'All you have made') + '</div>';
    },
    library: function(s){
      libSrc = s;
      var chips = [['all', 'All'], ['pdf', 'PDF'], ['word', 'Word'], ['slides', 'Slides']];
      return '<div class="mr-lib">' + (s.length ? '<label class="mr-srch">' + ic('search', 19) + '<input type="text" placeholder="Search your files" value="' + esc(libQ) + '" oninput="MR.ws.find(this.value)"></label><div class="mr-chips">' + chips.map(function(c){ return '<button type="button" data-f="' + c[0] + '" class="' + (libF === c[0] ? 'on' : '') + '" onclick="MR.ws.filter(\'' + c[0] + '\')">' + c[1] + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mr-lib-rows">' + libRows() + '</div>' +
        '<button type="button" class="mr-drop" onclick="document.getElementById(\'ws-file\').click()">' + ic('upload', 24) + '<b>Add a file to study from</b><small>PDF, Word or PowerPoint</small></button>' +
        '<div class="mr-two"><button type="button" class="mr-b2" onclick="wsPaste()">Paste notes</button></div>' +
        '<div class="mr-foot"><button type="button" class="mr-b1" onclick="document.getElementById(\'ws-file\').click()">Upload a file</button></div></div>';
    },
    // Tutor answer: plain text, the files it came from, then what to do next
    answer: function(m, i, last, html, diag){
      if (m.busy) return '<div class="mr-ans"><div class="ws-dots"><span></span><span></span><span></span></div></div>';
      var nums = [], src = m.src || [];
      String(m.t).replace(/\[(\d{1,2})\]/g, function(x, n){ if (nums.indexOf(+n) < 0) nums.push(+n); return x; });
      var files = nums.filter(function(n){ return src[n - 1]; }).slice(0, 4);
      var c = function(go, l, x){ return '<button type="button"' + (x || '') + ' onclick="' + go + '">' + l + '</button>'; };
      return '<div class="mr-ans"><div class="ws-ans">' + html.replace(/((?:<span class="ws-cite">\d+<\/span>)+[.,;:]?)/g, '<span class="nb">$1</span>') + '</div>' + (diag ? '<div class="mr-dg"><b>' + esc(m.d.title || 'Diagram') + '</b>' + diag + '</div>' : '') +
        (m.err || m.streaming ? '' : (files.length ? '<div class="mr-srcs">' + files.map(function(n){ return '<button type="button" onclick="wsSources()">' + ic('file', 17) + '<span>' + (src.length > 1 ? '<i>' + n + '</i>' : '') + esc(src[n - 1]) + '</span></button>'; }).join('') + '</div>' : '') +
          '<div class="mr-chips mr-one">' + (last ? c("wsAsk('Quiz me on this')", 'Quiz me on this') + c("wsOpenSub('flashcards')", 'Make flashcards') + c("wsFollow('simple')", 'Explain simpler') + c("wsFollow('more')", 'Another example') + c("wsFollow('draw')", 'Draw it for me') : '') + c("wsListen('msg'," + i + ')', 'Listen', ' data-say="msg:' + i + '"') + c('wsSave(' + i + ')', 'Save') + '</div>') + '</div>';
    },
    // Summary: read it, listen to it, then test yourself
    summary: function(h, mode, s, names, mins, saved){
      var t = T(h), q = function(x){ return t.content.querySelector(x); }, nav = q('.ws-hdr .ws-hdr-dots');
      if (nav) nav.outerHTML = '<span class="mr-hic"><button type="button" class="' + (saved ? 'on' : '') + '" onclick="wsSaveSum()" aria-label="' + (saved ? 'Saved' : 'Save this summary') + '">' + ic('bookmark', 22) + '</button><button type="button" onclick="wsDownloadSum(\'cur\')" aria-label="Download this summary">' + ic('download', 22) + '</button></span>';
      if (mode === 'short') {
        var z = q('.ws-hlzone');
        if (z) z.innerHTML = '<h2 class="mr-sh">' + esc(s.title || 'Summary') + '</h2><p class="mr-sf">From ' + esc(names.slice(0, 2).join(' and ')) + (names.length > 2 ? ' and ' + (names.length - 2) + ' more' : '') + ', ' + mins + ' minute read</p>' +
          (s.one ? '<h3>The idea</h3><p>' + esc(clean(s.one)) + '</p>' : '') +
          ((s.points || []).length ? '<h3>Key points</h3><ol>' + s.points.map(function(p){ return '<li>' + esc(clean(p.t)) + '</li>'; }).join('') + '</ol>' : '') +
          ((s.takeaways || []).length ? '<h3>What to remember</h3><ul>' + s.takeaways.map(function(x){ return '<li>' + esc(clean(x)) + '</li>'; }).join('') + '</ul>' : '');
      }
      var hl = q('.ws-hlbar'), body = q('.ws-hlzone'); if (hl && body) body.parentNode.insertBefore(hl, body.nextSibling);   // read first, highlighter after
      var x = mode === 'cheat' || mode === 'examples';
      return '<div class="ws-sumpg mr-sum">' + t.innerHTML + '<div class="mr-two" style="margin-top:18px"><button type="button" class="mr-b2" onclick="wsCopySum()">Copy</button><button type="button" class="mr-b2" onclick="' + (x ? 'wsRegenExtras()' : 'wsRegenSum()') + '">Write it again</button></div>' +
        '<div class="mr-foot mr-sfoot"><button type="button" class="mr-b2" data-say="sum:0" onclick="wsListen(\'sum\',0)">' + ic('volume', 19) + 'Listen</button><button type="button" class="mr-b1" onclick="wsOpenSub(\'practice\')">Quiz me</button></div></div>';
    },
    find: function(v){ libQ = v; var e = document.getElementById('mr-lib-rows'); if (e) e.innerHTML = libRows(); },
    filter: function(k){ libF = k; document.querySelectorAll('.mr-lib .mr-chips button').forEach(function(b){ b.classList.toggle('on', b.dataset.f === k); }); this.find(libQ); },
    del: function(id){
      var x = libSrc.find(function(s){ return String(s.id) === id; }), go = function(){ wsDelSrc(id); };
      if (typeof openConfirmModal === 'function') openConfirmModal('Delete this file?', (x ? x.name : 'This file') + ' will be removed from your tutor.', 'Delete', go); else go();
    },
    ask: function(){
      var r = findCourseItem(), t = r && r.item ? 'Explain "' + r.item.title + '" from ' + r.course.title : '';
      if (!window.TC) return;
      var sc = document.querySelector('#overlay .overflow-y-auto');
      var from = r && r.item ? { course: r.course.id, item: r.item.id, tab: currentTab, trail: courseNavStack.slice(), top: sc ? sc.scrollTop : 0 } : null;
      TC.under(3); TC.open(t); window.__festusLesson = from;
    },
    almost: function(){
      if (fcDone || fcBusy) return;
      var c = fcQueue.splice(fcPos, 1)[0]; if (!c) return;
      fcQueue.splice(Math.min(fcQueue.length, fcPos + 3), 0, c); cardFlipped = false; renderFlashModal();
    },
    pick: function(n){ if (selectedCourseNames.has(n)) selectedCourseNames.delete(n); else selectedCourseNames.add(n); switchPracticeTestsTab('test'); },
    set: function(k, v){ if (k === 'pace') pace = v; else mockConfig[k] = v; switchPracticeTestsTab('test'); },
    start: function(){ mockTestResourceLabel = null; startMockTest(pace); }
  };


  /* Notes and Focus timer pages are added to the body: same header as every other page */
  /* ---------- Course path: same paws, names always on the right ---------- */
  onPhone('coursePawPathHTML', function(old, c, next){
    old(c, next);
    var W = 350, ROW = 112, N = 72, xs = [48, 110], y = 0, k = 0, html = '', nodes = [];
    var groups = (c.modules || []).map(function(m, i, a){ return { l: 'Module ' + (i + 1) + ' of ' + a.length, t: m.title || 'Module ' + (i + 1), items: m.items || [] }; }).concat([{ l: 'Last part', t: 'Final project', items: c.finalItems || [] }]).filter(function(g){ return g.items.length; });
    var all = groups.reduce(function(a, g){ return a.concat(g.items); }, []), doneN = all.filter(isCourseItemComplete).length, starts = {};
    groups.forEach(function(g){
      var d = g.items.filter(isCourseItemComplete).length, C = 2 * Math.PI * 24;
      html += '<div class="mr-mod" style="top:' + y + 'px"><div><small>' + esc(g.l) + '</small><b>' + esc(g.t) + '</b></div><svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" class="tr"/><circle cx="28" cy="28" r="24" class="fg"' + (d ? '' : ' style="display:none"') + ' stroke-dasharray="' + (d ? C * d / g.items.length : 0) + ' ' + C + '" transform="rotate(-90 28 28)"/><text x="28" y="33" text-anchor="middle">' + d + '/' + g.items.length + '</text></svg></div>';
      y += 92; starts[nodes.length] = 1;
      g.items.forEach(function(it){ nodes.push({ it: it, x: xs[k % 2], y: y + N / 2 }); y += ROW; k++; });
      y += 12;
    });
    var ready = all.length && doneN === all.length;
    nodes.push({ cert: true, x: xs[k % 2], y: y + N / 2 }); y += N + 24;
    var cur = next ? nodes.findIndex(function(n){ return n.it && n.it.id === next.id; }) : -1, paws = '';
    var to = next ? cur : ready ? nodes.length - 1 : -1, wk = to > 0 ? walkState(c.id, doneN) : null, wt = wk && walkTimes(nodes[to - 1], nodes[to]);
    nodes.forEach(function(n, i){
      var step = wk && i + 1 === to ? wt : null;
      if (i < nodes.length - 1 && (!starts[i + 1] || step)) paws += trail(n, nodes[i + 1], n.it && isCourseItemComplete(n.it) ? 'on' : 'off', step, !!starts[i + 1]);
      var it = n.it, done = n.cert ? ready : isCourseItemComplete(it), now = i === cur, quiz = it && courseItemIsQuiz(it.type), q = done && quiz ? courseQuizScoreOf(it) : null;
      var sub = n.cert ? (ready ? 'Ready to open' : 'Finish every lesson to get it') : done ? (q ? 'Done, ' + q.right + ' of ' + q.total + ' right' : 'Done') : [now ? 'Up next' : cap(courseItemTypeLabel(it.type)), it.duration].filter(Boolean).join(', ');
      var tus = done && !n.cert && window.TUS, go1 = !!wk && i === to, here = now && doneN > 0 && window.TUS;
      var go = n.cert ? "openCourseCertificate('" + c.id + "')" : "openCoursePawSheet('" + c.id + "','" + it.id + "')";
      html += '<button type="button" class="mr-node ' + (done ? 'done' : now ? 'cur' : 'lock') + (tus ? ' tus' : here ? ' here' : '') + (go1 ? ' lit' : '') + '" style="left:' + (n.x - N / 2) + 'px;top:' + (n.y - N / 2) + 'px" onclick="' + go + '"><i' + (go1 ? ' style="--d:' + wt.end.toFixed(2) + 's"' : '') + '>' + (tus ? TUS.img(quiz ? 'star-s' : 'cheer-s') : here ? TUS.img('front-s') : '') + ic(n.cert ? 'award' : done ? 'check' : now ? 'play' : quiz ? 'quiz' : 'lock', 28) + '</i><span><b>' + esc(n.cert ? 'Certificate' : it.title || 'Lesson') + '</b><small>' + esc(sub) + '</small></span></button>';
    });
    if (wk) setTimeout(walkGo, 60);
    return '<div class="cxp mr-path' + (wk ? wk.t0 ? ' walk go' : ' walk' : '') + '"' + (wk ? ' data-c="' + esc(c.id) + '" data-n="' + doneN + '" data-end="' + (wt.end + 1).toFixed(2) + '"' : '') + ' style="height:' + y + 'px' + (wk && wk.t0 ? ';--e:' + ((Date.now() - wk.t0) / 1000).toFixed(2) + 's' : '') + '"><svg class="cxp-paws" width="' + W + '" height="' + y + '">' + paws + '</svg>' + html + '</div>';
  });
  function cap(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  /* When a lesson was just finished, only the paw prints travel to the next one, and Festus appears there when they reach it. It waits until the person is
     really looking at the path (not behind the "Lesson complete" screen), brings that part of the path into view, and plays once.
     If the page redraws halfway, it carries on from the same step. */
  var WK = null, SPEED = 62;
  function walkState(id, doneN){
    if (WK && WK.id === id && WK.n === doneN && WK.t0 && Date.now() - WK.t0 < WK.len) return WK;
    var seen = null; try { seen = localStorage.getItem('cxp-seen-' + id); } catch (e) {}
    return seen !== null && Number(seen) < doneN ? { id: id, n: doneN, t0: 0 } : null;
  }
  function walkTimes(a, b){ var len = Math.hypot(b.x - a.x, b.y - a.y), go = len - 58, dur = go / SPEED; return { len: len, from: 26, go: go, at: .45, dur: dur, end: .45 + dur + .12 }; }
  function walkGo(){
    var p = document.querySelector('#overlay .mr-path.walk:not(.go)'); if (!p) return;
    var box = p.closest('.cxs-page') || p.closest('.overflow-y-auto'), w = p.querySelector('.mr-node.lit > i');
    var busy = document.hidden || document.getElementById('cxs-done') || currentOverlayKind !== 'courseDetail' || !w || !p.offsetParent;
    if (!busy) { var r = w.getBoundingClientRect(), top = document.elementFromPoint(Math.min(innerWidth - 4, p.getBoundingClientRect().left + 8), innerHeight * .45); busy = !top || !top.closest('#overlay'); }
    if (busy) { clearTimeout(walkGo.t); walkGo.t = setTimeout(walkGo, 300); return; }
    if (box) { var br = box.getBoundingClientRect(), d = r.top - br.top - br.height * .5; if (Math.abs(d) > 40) box.scrollTo({ top: box.scrollTop + d, behavior: 'smooth' }); }
    WK = { id: p.dataset.c, n: Number(p.dataset.n), t0: Date.now() + 550, len: Number(p.dataset.end) * 1000 };
    try { localStorage.setItem('cxp-seen-' + WK.id, String(WK.n)); } catch (e) {}
    setTimeout(function(){ var q = document.querySelector('#overlay .mr-path.walk:not(.go)'); if (q) q.classList.add('go'); }, 550);   // after the page has settled
  }
  // Each print presses in one after the other, with a soft ripple under it
  function trail(a, b, cls, fresh, fade){
    var out = '', dx = b.x - a.x, dy = b.y - a.y, ang = Math.atan2(dy, dx), len = Math.hypot(dx, dy), n = 0;
    for (var d = 46; d < len - 40; d += 17, n++) {
      var s = (n % 2 ? 1 : -1) * 6, at = fresh ? ' style="--at:' + (fresh.at + Math.max(0, d - fresh.from + 12) / SPEED).toFixed(2) + 's"' : '', p = coursePawPrint(0, 0, ang * 57.296 + 90, cls, null);
      out += '<g transform="translate(' + (a.x + Math.cos(ang) * d + Math.cos(ang + 1.571) * s).toFixed(1) + ' ' + (a.y + Math.sin(ang) * d + Math.sin(ang + 1.571) * s).toFixed(1) + ') scale(.72)">' + (fresh ? '<circle class="pr" r="18"' + at + '/><g class="pw' + (fade ? ' bye' : '') + '"' + at + '>' + p + '</g>' : p) + '</g>';
    }
    return out;
  }
  function contBtn(){
    var bar = document.querySelector('#overlay .mr-path'), old = document.getElementById('mr-course-go');
    if (!bar || !M() || currentOverlayKind !== 'courseDetail') { if (old) old.remove(); return; }
    var c = allCourses.find(function(x){ return x.id === currentCourseId; }), n = c && courseNextItem(c), host = document.getElementById('overlay');
    if (!n || old || host.querySelector('.cx-fl') || enrolledCourseIds.indexOf(c.id) < 0) return;
    var d = document.createElement('div'); d.id = 'mr-course-go'; d.className = 'mr-foot fix'; d.innerHTML = '<button type="button" class="mr-b1" onclick="openCourseItemDetail(\'' + c.id + '\',\'' + n.id + '\')">' + (courseProg(c).done ? 'Continue' : 'Start') + '</button>';
    host.appendChild(d);
  }
  // Course tabs stay on one line and scroll sideways
  function tabsRow(){ if (!M() || currentOverlayKind !== 'courseDetail') return; var p = document.querySelector('#overlay .filter-pill'); if (p && p.parentNode) p.parentNode.classList.add('mr-tabsrow'); }
  window.MR.after = function(){ contBtn(); tabsRow(); };

  /* Lesson */
  onPhone('courseItemDetailHTML', function(old){
    var html = old(), r = findCourseItem(); if (!r || !r.item || courseItemIsQuiz(r.item.type) || html.indexOf('cxs-pill') < 0) return html;
    var c = r.course, it = r.item, t = T(html), root = t.content, pills = root.querySelector('.cxs-pill').parentNode, mods = (c.modules || []);
    var mod = mods.find(function(m){ return (m.items || []).some(function(x){ return x.id === it.id; }); }), items = mod ? mod.items : c.finalItems || [];
    var h = root.querySelector('.cx-hdr-w h1'); if (h) h.textContent = mod ? mod.title || c.title : 'Final project';
    var media = root.querySelector('.bg-black'); if (media) { media.classList.add('mr-media'); media.style.borderRadius = ''; pills.parentNode.insertBefore(media, pills); }
    pills.outerHTML = '<div class="mr-les"><h2>' + esc(it.title) + '</h2><p>Lesson ' + (items.findIndex(function(x){ return x.id === it.id; }) + 1) + ' of ' + items.length + (it.duration ? ', ' + esc(it.duration) : '') + (isCourseItemComplete(it) ? ', done' : '') + '</p>' +
      '<div class="mr-chips"><button type="button" class="on">About</button><button type="button" onclick="wsNotes()">Notes</button><button type="button" onclick="MR.ws.ask()">Ask Festus</button></div>' + (it.description ? '' : '<div class="mr-help">The teacher has not written anything about this lesson.</div>') + '</div>';
    return t.innerHTML;
  });
  onPhone('courseLessonQueueHTML', function(old, c, item){
    var all = courseAllItems(c), k = all.findIndex(function(x){ return x.id === item.id; }), l = all.slice(k + 1, k + 4);
    if (k < 0 || !l.length) return '';
    return '<div class="mr-sec">Up next</div>' + l.map(function(it){ var q = courseItemIsQuiz(it.type); return '<button type="button" class="mr-row" onclick="courseLessonNext(\'' + c.id + '\',\'' + it.id + '\')">' + ic(q ? 'quiz' : it.type === 'video' ? 'video' : it.type === 'audio' ? 'mic' : 'file') + '<div><b>' + esc(it.title) + '</b><small>' + esc([cap(courseItemTypeLabel(it.type)), it.duration].filter(Boolean).join(', ')) + '</small></div>' + ic(isCourseItemComplete(it) ? 'check' : 'chev', 18) + '</button>'; }).join('');
  });

  /* Quiz: one question, large answers */
  onPhone('cqTakeHTML', function(old, o){
    var t = T(old(o)), root = t.content, card = root.querySelector('.ar-take .ar-card'); if (!card) return;
    var seg = ''; for (var i = 0; i < o.total; i++) seg += '<button type="button" class="' + (i === o.idx ? 'cur' : o.isMarked(i) ? 'mark' : o.isAnswered(i) ? 'on' : '') + '" onclick="' + o.jump(i) + '" aria-label="Question ' + (i + 1) + '"></button>';
    var mk = o.isMarked(o.idx);
    card.className = 'mr-q' + (card.classList.contains('ar-fade') ? ' ar-fade' : '');
    card.innerHTML = '<div class="n"><span>Question ' + (o.idx + 1) + ' of ' + o.total + '</span><button type="button" onclick="' + o.mark + '" class="' + (mk ? 'on' : '') + '">' + ic('bookmark', 18) + (mk ? 'Marked' : 'Mark for later') + '</button></div><div class="sg">' + seg + '</div><h2 style="--ql:' + String(o.q.text || '').length + '">' + esc(o.q.text || '') + '</h2>' +
      (o.q.options || []).map(function(x, k){ return '<button type="button" class="op' + (o.sel === k ? ' on' : '') + '" onclick="' + o.pick(k) + '"><i></i><span>' + esc(x) + '</span></button>'; }).join('') + (o.warn ? '<div class="w">' + ic('info', 18) + '<span>' + o.warn + '</span></div>' : '');
    var st = root.querySelector('.ar-strip'); if (st) st.remove();
    return t.innerHTML;
  });
  onPhone('courseQuizResultHTML', function(old, c, item){
    var html = old(c, item), t = T(html), card = t.content.querySelector('.cxq-card'); if (!card) return html;
    var m = /(\d+) of (\d+)/.exec(card.textContent); if (!m) return html;
    var s = +m[1], n = +m[2], C = 2 * Math.PI * 42, ok = !/Not passed/.test(card.textContent), nm = String((profileData && profileData.name) || '').split(' ')[0];
    card.outerHTML = '<div class="mr-res"><svg width="106" height="106" viewBox="0 0 106 106"><circle cx="53" cy="53" r="42" class="tr"/><circle cx="53" cy="53" r="42" class="fg" stroke-dasharray="' + C * (n ? s / n : 0) + ' ' + C + '" transform="rotate(-90 53 53)"/><text x="53" y="61" text-anchor="middle">' + s + '/' + n + '</text></svg><div><b>' + (ok ? 'Good work' : 'Not there yet') + (nm ? ', ' + esc(nm) : '') + '</b><span>' + (item.type === 'gradedQuiz' ? (ok ? 'You passed. ' : '') + 'The pass mark is ' + coursePassMarkOf(item) + '%.' : 'Practice only, it does not count.') + '</span></div></div>';
    return t.innerHTML;
  });

  /* Flashcards */
  onPhone('renderFlashModal', function(old){
    old(); var r = document.getElementById('flashModalContent'), a = r && r.querySelector('.fc-actions'); if (!a || fcDone) return null;
    r.querySelector('.fc-head-title').textContent = 'Flashcards'; r.querySelector('.fc-head-sub').textContent = fcPos + 1 + ' of ' + fcQueue.length;
    a.innerHTML = '<button type="button" onclick="fcMark(false)">Again</button><button type="button" onclick="MR.ws.almost()">Almost</button><button type="button" class="go" onclick="fcMark(true)">Got it</button>';
    return null;
  });

  /* Practice: build the test on the page */
  var pace = 'timed';
  onPhone('practiceTestsTestPane', function(){
    var chip = function(k, v, l, on){ return '<button type="button" class="' + (on ? 'on' : '') + '" onclick="MR.ws.set(\'' + k + '\',\'' + v + '\')">' + l + '</button>'; };
    if (!courseBank.length) return '<h2 class="mr-h2">Build a mock test</h2><div class="mr-help">Questions come from the files you choose. Add a PDF, Word or PowerPoint file first.</div><button type="button" class="mr-drop" onclick="closeOverlay();switchTab(2);wsSources()">' + ic('upload', 24) + '<b>Add a file to study from</b><small>PDF, Word or PowerPoint</small></button>';
    if (![].some.call(courseBank, function(c){ return selectedCourseNames.has(c.name); })) selectedCourseNames.add(courseBank[0].name);
    var h = (typeof mockTestScoreHistory !== 'undefined' && mockTestScoreHistory) || [], a = h[0], b = h[1], pc = function(r){ return Math.round(r.correct / r.total * 100); };
    return '<h2 class="mr-h2">Build a mock test</h2><div class="mr-help">Questions come from the files you choose.</div><div class="mr-lab">Study from</div>' +
      courseBank.map(function(c){ var on = selectedCourseNames.has(c.name); return '<button type="button" class="mr-file" role="checkbox" aria-checked="' + on + '" onclick="MR.ws.pick(this.dataset.n)" data-n="' + esc(c.name) + '"><span class="ft">' + ic('file', 19) + '</span><div><b>' + esc(c.name.replace(/^(Tutor|Festus|Logoligi|Tus) · /, '')) + '</b><small>' + c.questions.length + (c.questions.length === 1 ? ' question' : ' questions') + '</small></div><i class="ck' + (on ? ' on' : '') + '">' + (on ? ic('check', 16) : '') + '</i></button>'; }).join('') +
      '<div class="mr-lab">Questions</div><div class="mr-chips">' + mockCountOptions.map(function(v){ return chip('count', v, v, mockConfig.count === v); }).join('') + '</div>' +
      '<div class="mr-lab">Type</div><div class="mr-chips">' + [['mcq', 'Multiple choice'], ['written', 'Written'], ['mixed', 'Mixed']].map(function(x){ return chip('kind', x[0], x[1], mockConfig.kind === x[0]); }).join('') + '</div>' +
      '<div class="mr-lab">Time</div><div class="mr-chips">' + chip('pace', 'self', 'No limit', pace === 'self') + chip('pace', 'timed', '1 min a question', pace === 'timed') + '</div>' +
      (a && a.total ? '<div class="mr-sec">Last score</div><div class="mr-last"><b>' + a.correct + '</b><span>of ' + a.total + '</span><p>' + (b && b.total ? (pc(a) === pc(b) ? 'Same as the test before.' : (pc(a) > pc(b) ? 'Up ' : 'Down ') + Math.abs(pc(a) - pc(b)) + ' points from the test before.') : 'Your first test.') + '</p></div>' : '') +
      '<div class="mr-help" style="margin-top:18px">Leaving the test page ends the test and keeps your score.</div><div class="mr-foot fix"><button type="button" class="mr-b1" onclick="MR.ws.start()">Start test</button></div>';
  });

  /* ---------- Group call: you are a tile like everyone else ---------- */
  onPhone('groupCallStageHTML', function(old){
    var html = old(), t = T(html), g = t.content.querySelector('.cu-fgrid'), me = t.content.querySelector('.cu-gpip');
    if (!g || !me) return html;
    var c = document.createElement('div'); c.className = 'cu-fcell'; me.className = 'cu-tile mr-me' + (me.querySelector('.cu-avatar') ? '' : ' vid'); me.insertAdjacentHTML('beforeend', '<span class="cu-chip">You</span>'); c.appendChild(me); g.appendChild(c);
    var cells = g.children, n = cells.length, cols = n < 3 ? 1 : 2;
    [].forEach.call(cells, function(x, i){ x.classList.toggle('cu-fwide', n > 2 && n % 2 === 1 && i === n - 1); });
    g.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)'; g.style.gridTemplateRows = 'repeat(' + Math.ceil(n / cols) + ',1fr)';
    return t.innerHTML;
  });

  /* ---------- Stittch Pro ---------- */
  var CED = '\u20b5';
  function nf(n){ return Number(n || 0).toLocaleString('en-US'); }
  function head(title){ return overlayHeader(title, '20px', null, null, { hideOnScroll: true, right: true }); }
  function payHead(){ var t = T(head('Stittch Pro')), k = t.content.querySelector('.ov-sticky-head .flex.items-center') || t.content.querySelector('.ov-sticky-head>div'); if (k) k.insertAdjacentHTML('beforeend', payHelpBtn()); return t.innerHTML; }
  function whenOf(ms){ var d = new Date(ms), now = new Date(), t = new Date(); t.setDate(t.getDate() - 1); return isNaN(d) ? '' : d.toDateString() === now.toDateString() ? 'today' : d.toDateString() === t.toDateString() ? 'yesterday' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); }
  // Free and Pro side by side, with the numbers the server uses
  function limitTable(S){
    var say = function(n, per){ return n >= 999 ? 'No limit' : n ? n + ' a ' + per : 'None'; };
    return '<div class="mr-lim"><div class="h"><span></span><span>Free</span><b>Pro</b></div>' + window.PAY_LIMITS.map(function(x){
      var f = S.features[x.k] || {};
      return '<div><span>' + x.label + '</span><span>' + say(f.free == null ? x.free : f.free, f.freePer || x.per) + '</span><b>' + (x.k === 'photo' ? 'Any question' : say(f.pro == null ? x.pro : f.pro, f.proPer || x.proPer || x.per)) + '</b></div>';
    }).join('') + '<div><span>Talk live with Festus</span><span>None</span><b>Included</b></div><div><span>Matches from your CV</span><span>Best 3, weekly</span><b>All, any day</b></div><div><span>Auto apply with your CV</span><span>None</span><b>Up to 10 a day</b></div></div>';
  }
  // The plan you are on: what it is, how long is left, and its receipt
  function payMineHTML(m){
    var row = function(a, b){ return '<div class="k"><span>' + a + '</span><b>' + b + '</b></div>'; };
    return '<div class="pay-mine"><div class="t"><div><b>' + esc(m.name) + '</b><small>Stittch Pro</small></div><span>' + m.left + '</span></div><div class="bar"><i style="width:' + m.pct + '%"></i></div>' +
      (m.from ? row('Started', payUntil(m.from)) : '') + row('Active until', payUntil(window.payState.expiresAt)) + (m.paid != null ? row('Paid', 'GH' + CED + nf(m.paid)) : '') +
      (m.receipt ? '<button type="button" onclick="payOpenReceipt(\'' + escapeForJsAttr(String(m.receipt)) + '\')">See receipt</button>' : '') + '</div>';
  }
  onPhone('paymentsHTML', function(old){
    var S = window.payState, P2 = window.PAY_PACKS; if (!S || !P2) return old();
    var tabs = '<div class="mr-chips" role="tablist">' + [['buy', 'Plans'], ['rewards', 'Rewards'], ['history', 'History']].map(function(x){ return '<button type="button" role="tab" aria-selected="' + (S.tab === x[0]) + '" class="pay-tab ' + (S.tab === x[0] ? 'on' : '') + '" onclick="paySetTab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
    var note = !S.loaded ? '<div class="mr-help" style="margin-top:14px">Loading your plan.</div>' : S.missing ? '<div class="mr-help" style="margin-top:14px">Your plan could not load. Check your connection and open this page again.</div>' : '', body = '', foot = '';
    if (S.tab === 'buy') {
      var mine = S.loaded && !S.missing ? payMine() : null, choose = !mine || S.more;
      if (S.loaded && !S.missing && choose) note = '<div class="mr-prost">' + (mine ? 'Your plan runs until ' + payUntil(S.expiresAt) + '. The time you add starts after that.' : 'You are on the free plan. One price covers all of Festus: your questions, your study tools and applying with your CV.') + '</div>';
      if (mine) body = !choose ? '<div class="mr-sec">Your plan</div>' + payMineHTML(mine) : '';
      if (choose) body = '<div class="mr-sec">' + (mine ? 'Add more time' : 'Choose a plan') + '</div><div class="pay-packs" role="radiogroup">' + P2.map(function(p){
        var on = p.id === S.pack;
        return '<div class="pay-pack mr-pack' + (on ? ' on' : '') + '" onclick="paySetPack(\'' + p.id + '\')" role="radio" aria-checked="' + on + '" tabindex="0"><i></i><div><b>' + esc(p.name) + '</b><small>' + esc(p.note) + '</small></div><div class="p"><b>GH' + CED + p.price + '</b><small>' + p.len + '</small></div></div>';
      }).join('') + '</div>';
      body += '<div class="mr-sec">What you get</div>' + limitTable(S) +
        '<div class="mr-help mr-fine">Photos, voice replies, live talk, summaries, CV matches and applications Festus writes each count as a question. A very long chat can count as more than one. Audio and video lessons have their own count.</div>' +
        '<div class="mr-help mr-payn">' + (choose ? 'Pay with mobile money or card. It never renews by itself.' : 'Your plan never renews by itself. We remind you before it ends.') + '</div>';
      if (!choose) foot = '<div class="mr-foot fix pay-two"><button type="button" class="mr-b2" onclick="payMore(true)">Add time</button><button type="button" class="mr-b1" onclick="overlayGoBack()">Done</button></div>';
      else foot = '<div class="mr-foot fix' + (mine ? ' pay-two' : '') + '">' + (mine ? '<button type="button" class="mr-b2" onclick="payMore(false)">Back</button>' : '') + '<button type="button" id="pay-buy-btn" class="mr-b1" onclick="payStart(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>' + payBuyLabel() + '</button></div>';
    } else if (S.tab === 'rewards') {
      var locked = !!(S.rw && !S.rw.unlocked);
      body = '<div class="mr-sec pay-l">Have a code?</div><div class="mr-code"><input id="pay-code-in" type="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="32" placeholder="Enter code" value="' + esc(S.codeInput) + '" oninput="payCodeInput(this.value)" onkeydown="if(event.key===\'Enter\')payRedeemCode()"><button type="button" onclick="payRedeemCode(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Redeem</button></div>' +
        '<div class="mr-sec pay-l">Earn more days</div>' +
        (S.tasks.length ? S.tasks.map(function(k){
          var done = Math.min(k.progress, k.goal), pct = k.status === 'claimed' ? 100 : Math.round(done / k.goal * 100), short = S.rw && S.rw.unlocked && S.rw.remaining < k.days;
          var act = k.status === 'claimed' ? '<em>Claimed</em>' : k.status !== 'ready' ? '' : locked || short ? '<button type="button" class="off" onclick="payWhy(this,\'' + (locked ? 'locked' : 'short') + '\')">' + (locked ? 'Pay first' : 'Limit') + '</button>' : '<button type="button" onclick="payClaimTask(\'' + escapeForJsAttr(String(k.id)) + '\',this)">Claim</button>';
          return '<div class="mr-task"><div class="h"><div><b>' + esc(k.title) + '</b><small>' + (k.status === 'claimed' ? 'Done' : k.status === 'ready' ? (locked ? 'Done. Claim it after your first payment' : 'Ready to claim') : k.goal === 1 ? esc(k.detail) : nf(done) + ' of ' + nf(k.goal) + ' ' + esc(k.unit)) + '</small></div><span>' + payDays(k.days) + '</span>' + act + '</div><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
        }).join('') : S.loaded ? '<div class="mr-help">Tasks show here when there are some for you.</div>' : '') +
        '<div class="mr-help" style="margin-top:16px">' + (locked ? 'You can claim days after your first payment. ' : '') + 'The days you earn are added to the end of your plan. You can earn up to ' + (S.rw ? S.rw.cap : 30) + ' days in a year' + (S.rw && S.rw.earned ? ', and you have earned ' + S.rw.earned + ' this year.' : '.') + '</div>';
    } else {
      var rows = S.history.slice().sort(function(a, b){ return b.at - a.at; }), last = '';
      body = rows.map(function(r){
        var d = new Date(r.at), mk = d.toLocaleDateString('en-GB', { month: 'long', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }), h = '', paid = r.kind === 'purchase';
        if (mk !== last) {
          last = mk; var spent = rows.filter(function(x){ var e = new Date(x.at); return x.kind === 'purchase' && e.getMonth() === d.getMonth() && e.getFullYear() === d.getFullYear(); }).reduce(function(a, x){ return a + Number(x.amount || 0); }, 0);
          h = '<div class="mr-sec">' + mk + (spent ? '<span>GH' + CED + nf(spent) + ' spent</span>' : '') + '</div>';
        }
        return h + '<button type="button" onclick="payOpenReceipt(\'' + escapeForJsAttr(String(r.id)) + '\')" class="mr-hist"><div><b>' + esc(paid ? payPlanName(r.plan) + ' plan' : r.title) + '</b><small>' + (paid ? 'Paid ' : r.kind === 'code' ? 'Code, ' : 'Reward, ') + whenOf(r.at) + '. <u>See receipt</u></small></div><span class="' + (paid ? '' : 'up') + '">' + (paid ? 'GH' + CED + nf(r.amount) : payDays(r.days)) + '</span></button>';
      }).join('') || (S.loaded && !S.missing ? '<div class="mr-help" style="margin-top:16px">Nothing here yet. Your payments and the days you earn will be listed by month.</div>' : '');
    }
    return '<div class="flex-1 overflow-y-auto pay-page">' + payHead() + '<div class="mr-pg">' + tabs + note + body + '</div></div>' + foot;
  });

  /* Wallet: what you can withdraw comes first */
  onPhone('walletBalanceCardHTML', function(old, b, o){
    if (o && (o.cells || o.title)) return;
    var up = (walletState.payments || []).filter(function(x){ return x.status === 'paid' && x.release_at && new Date(x.release_at) > new Date(); }).sort(function(a, c){ return new Date(a.release_at) - new Date(c.release_at); })[0];
    var note = typeof creatorWithdrawalNote === 'function' ? creatorWithdrawalNote() : '';
    return '<div class="mr-wal"><small>Ready to withdraw</small><b data-roll="wallet-available">' + dashMoney(b.available) + '</b><button type="button" class="mr-b1" onclick="openCreatorWithdraw()">Withdraw</button>' + (note ? '<div class="mr-help" style="margin-top:10px">' + esc(note) + '</div>' : '') +
      '<div class="mr-facts pl"><div><b>' + dashMoney(b.pending) + '</b><span>pending</span></div><div><b>' + (up ? creatorDate(up.release_at) : 'None') + '</b><span>next release</span></div><div><b>' + dashMoney(b.lifetime) + '</b><span>all time</span></div></div></div>';
  });

  /* ---------- Help, contact, report, terms ---------- */
  onPhone('helpCenterHTML', function(old){
    var t = T(old()), c = t.content.querySelector('.op-card'); if (!c) return;
    c.outerHTML = '<div class="mr-tiles"><button type="button" onclick="openOverlayFrom(\'helpCenter\',\'contactUs\')"><b>Contact support</b><small>A person replies within 24 hours</small></button><button type="button" onclick="openOverlayFrom(\'helpCenter\',\'reportIssue\')"><b>Report an issue</b><small>Tell us what broke</small></button></div>';
    var i = t.content.querySelector('.op-search input'); if (i) i.placeholder = 'What do you need help with?';
    var p = t.content.querySelector('.op-pills'); if (p) p.classList.add('mr-one');
    return t.innerHTML;
  });
  onPhone('contactUsHTML', function(old){
    var t = T(old()), c = t.content.querySelector('.op-card'), n = t.content.querySelector('#contact-count');
    if (n) n.insertAdjacentHTML('afterend', shotHTML());
    if (c) c.outerHTML = '<div class="mr-body">We read every message and reply by email, usually within 24 hours.</div>';
    return t.innerHTML;
  });
  /* A screenshot with the message. It goes to the person's own private folder and the email carries a link that works for 30 days */
  var shot = null, shotErr = '';
  function shotHTML(){
    return '<div id="mr-shot">' + (shot ? '<div class="mr-shot"><img src="' + shot.url + '" alt="Your screenshot"><div><b>' + esc(shot.file.name || 'Screenshot') + '</b><small>' + fmtSize(shot.file.size) + '</small></div><button type="button" onclick="MR.shotOff()" aria-label="Remove the screenshot">' + ic('x', 20) + '</button></div>' : '<label class="mr-att">' + ic('clip', 19) + 'Attach a screenshot<input type="file" accept="image/*" hidden onchange="MR.shot(this)"></label>') +
      (shotErr ? '<div class="mr-help" style="color:#d92d20;margin-top:6px">' + shotErr + '</div>' : '') + '</div>';
  }
  function shotPaint(){ var e = document.getElementById('mr-shot'); if (e) e.outerHTML = shotHTML(); }
  window.MR.shotOff = function(){ if (shot) URL.revokeObjectURL(shot.url); shot = null; shotErr = ''; shotPaint(); };
  window.MR.shot = function(inp){
    var f = inp.files && inp.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) shotErr = 'Please choose a picture.'; else if (f.size > 10485760) shotErr = 'That picture is over 10 MB. Try a smaller one.';
    else { if (shot) URL.revokeObjectURL(shot.url); shot = { file: f, url: URL.createObjectURL(f) }; shotErr = ''; }
    shotPaint();
  };
  onPhone('sendToFormspree', function(old, f){
    if (!shot || !f || f.form !== 'Contact Us') return;
    return (async function(){
      try {
        if (!shot.link) {
          var sb = getSupabaseClient(), me = await getCachedAuthUser(); if (!sb || !me) throw new Error('Not signed in');
          var path = me.id + '/support-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ((shot.file.type.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '').slice(0, 5));
          var up = await sb.storage.from(AI_CHAT_MEDIA_BUCKET).upload(path, shot.file, { contentType: shot.file.type }); if (up.error) throw up.error;
          var ln = await sb.storage.from(AI_CHAT_MEDIA_BUCKET).createSignedUrl(path, 2592000); if (ln.error || !ln.data || !ln.data.signedUrl) throw ln.error || new Error('No link');
          shot.link = ln.data.signedUrl;
        }
      } catch (e) { shotErr = 'The screenshot did not upload. Try again, or remove it and send your message without it.'; shotPaint(); return { ok: false, error: e }; }
      var r = await old(Object.assign({}, f, { screenshot: shot.link })); if (r && r.ok) { URL.revokeObjectURL(shot.url); shot = null; shotErr = ''; } return r;
    })();
  });
  onPhone('reportIssueHTML', function(old){
    var t = T(old()), a = t.content.querySelector('#report-areas'); if (a) a.classList.add('mr-one');
    return t.innerHTML.replace('>Submit report<', '>Send report<').replace('Where did it happen? (optional)', 'Where did it happen? <span>optional</span>');
  });
  onPhone('termsOfServiceHTML', function(old){ return legal(old(), 'terms'); });
  onPhone('privacyPolicyHTML', function(old){ return legal(old(), 'privacy'); });
  function legal(html, k){
    var t = T(html), box = t.content.querySelector('.legal-app'); if (!box) return html;
    var chip = function(x, l){ return '<button type="button" class="' + (x === k ? 'on' : '') + '" onclick="openOverlay(\'' + (x === 'terms' ? 'termsOfService' : 'privacyPolicy') + '\')">' + l + '</button>'; };
    var n = Math.max(1, Math.round(box.textContent.split(/\s+/).length / 220)), first = box.firstElementChild;
    if (first && !/^H\d/.test(first.tagName)) first.insertAdjacentHTML('beforeend', ', ' + n + ' minute read');
    box.insertAdjacentHTML('beforebegin', '<div class="mr-chips" style="margin-bottom:14px">' + chip('terms', 'Terms') + chip('privacy', 'Privacy') + '</div>');
    return t.innerHTML;
  }

  /* ---------- Saved: three tabs ---------- */
  onPhone('savedItemsHTML', function(old){
    var posts = feedPosts.filter(function(p){ return p.saved; }), jobs = allJobs().filter(function(j){ return j.saved && j.type !== 'Course'; });
    var crs = allExploreCards().filter(function(j){ return j.saved && j.type === 'Course'; }), tab = savedTab === 'career' || savedTab === 'courses' ? savedTab : 'posts';
    var none = function(t){ return '<div class="mr-help" style="padding-top:18px">' + t + '</div>'; };
    var body = tab === 'posts' ? (posts.length ? '<div class="profile-thumb-grid">' + posts.map(function(p){ return profileGridItem(p, 'saved'); }).join('') + '</div>' : none('No saved posts yet. Tap the bookmark on a post to keep it here.'))
      : tab === 'career' ? (jobs.length ? grouped(jobs) + '<div class="mr-remind">' + ic('bookmark', 30) + '<b>We will remind you before these close</b><small>You get a notification 3 days before each deadline, when you open Stittch.</small></div>' : none('No saved opportunities yet. Tap the bookmark on a listing to keep it here.'))
      : crs.length ? crs.map(jobCard).join('') : none('No saved courses yet. Tap the bookmark on a course to keep it here.');
    return '<div class="flex-1 overflow-y-auto no-scrollbar">' + overlayHeader('Saved', '20px', "openOverlay('profileMenu')", null, { hideOnScroll: true, right: true }) + '<div class="mr-pg"><div class="mr-chips">' + [['posts', 'Posts'], ['career', 'Opportunities'], ['courses', 'Courses']].map(function(x){ return '<button type="button" class="' + (tab === x[0] ? 'on' : '') + '" onclick="setSavedTab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div><div id="saved-items-body">' + body + '</div></div></div>';
  });

  /* ---------- Edit profile ---------- */
  onPhone('editProfileHTML', function(old){
    var t = T(old()), q = function(s){ return t.content.querySelector(s); }, h = q('.ep-mhdr');
    if (h) { var ti = h.querySelector('.font-display'); if (ti) ti.textContent = 'Edit profile'; var sub = h.nextElementSibling; if (sub) sub.remove(); }
    var up = q('[onclick="triggerProfilePhotoUpload()"]'); if (up) { up.className = 'mr-up'; up.removeAttribute('style'); up.textContent = profileData.photo ? 'Change photo' : 'Upload a photo'; }
    var s = q('#edit-profile-save-btn'); if (s) { s.textContent = 'Save changes'; s.parentNode.className = 'mr-foot fix mr-epf'; }
    var u = q('#edit-username'); if (u) { u.insertAdjacentHTML('beforebegin', '<span class="mr-at">@</span>'); u.parentNode.classList.add('mr-atw'); }
    setTimeout(function(){ var b = document.getElementById('edit-bio'); if (b && typeof autoResizeBio === 'function') autoResizeBio(b); }, 60);
    return t.innerHTML;
  });

  /* ---------- My activity ---------- */
  onPhone('profileAnalyticsHTML', function(old, embed){
    var html = old(embed); if (embed) return html;
    var t = T(html), root = t.content, hero = root.querySelector('.stat-hero-pill'), tabs = root.querySelector('.act-tabs-root'), page = root.querySelector('.space-y-4'); if (!tabs || !page) return html;
    var A = myActivityCollect(), tot = A.likes + A.comments + A.reposts + A.shares, n = A.myPosts.length;
    var wk = insightsWeekBuckets(6), v = [0, 0, 0, 0, 0, 0]; A.myPosts.forEach(function(p){ var i = wk.idxOf(insightsPostTime(p)); if (i >= 0) v[i] += (p.likes || 0) + (p.comments || 0) + (p.reposts || 0) + (p.shares || 0); });
    var now = Date.now(), list = v.map(function(x, i){ return { n: x, d: new Date(now - (5 - i) * 7 * 864e5) }; }), top = tot ? A.topPost : null;
    if (hero) hero.remove();
    var tiles = tabs.previousElementSibling; if (tiles && tiles.classList.contains('flex')) tiles.remove();
    var row = tabs.querySelector('.pill-bleed'); page.insertBefore(row, page.firstChild); row.classList.add('act-tabs-root', 'mr-acts');
    row.insertAdjacentHTML('afterend', '<div class="mr-nums">' + [[n, n === 1 ? 'post' : 'posts'], [tot, tot === 1 ? 'reaction' : 'reactions'], [n ? Math.round(tot / n * 10) / 10 : 0, 'per post']].map(function(x){ return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>');
    var posts = tabs.querySelector('[data-act-panel="posts"]'), img = top && (top.image || top.photo || (top.images && top.images[0]) || (top.media && top.media[0] && (top.media[0].thumbnail || top.media[0].url)));
    if (posts) posts.innerHTML = '<div class="mr-sec">Reactions by week<span>Last 6 weeks</span></div><div class="mr-help">Likes, comments, reposts and shares, by the week you posted.</div>' + bars(list) +
      (top ? '<div class="mr-sec">Your best post</div><button type="button" class="mr-best" onclick="overlayReturnTo=\'profileAnalytics\';openPostDetail(' + top.id + ', undefined, true)">' + (typeof img === 'string' && img ? '<img src="' + esc(img) + '" alt="" onerror="this.remove()">' : '') + '<div><b>' + esc(String(top.headline || top.title || top.body || 'Post').replace(/\s+/g, ' ').slice(0, 90)) + '</b><small>' + (A.score ? A.score(top) : tot) + ' reactions</small></div></button>' : '');
    var h = root.querySelector('.ov-sticky-head>div'); if (h) h.insertAdjacentHTML('beforeend', '<button type="button" class="mr-hbtn" onclick="downloadMyActivity()" aria-label="Download my activity">' + ic('download', 22) + '</button>');
    return t.innerHTML;
  });
  onPhone('actChartTab', function(old, btn, k){
    if (!btn.closest('.mr-acts')) return;
    btn.parentNode.querySelectorAll('[data-act-tab]').forEach(function(b){ b.classList.toggle('on', b === btn); });
    document.querySelectorAll('#overlay [data-act-panel]').forEach(function(p){ p.style.display = p.dataset.actPanel === k ? '' : 'none'; });
    return null;
  });

  /* ---------- New course ---------- */
  onPhone('newCourseHTML', function(old){
    var t = T(old()), w = t.content.querySelector('.wiz-top'), l = ['The basics', 'About the course', 'Lessons', 'Check and publish'], s = newCourseStep, seg = '';
    if (!w) return; for (var i = 1; i <= 4; i++) seg += '<i' + (i <= s ? ' class="on"' : '') + '></i>';
    if (w.nextElementSibling) w.nextElementSibling.remove();
    w.outerHTML = '<div class="mr-ph"><button type="button" onclick="overlayGoBack()" aria-label="Back">' + IconBold('back', 'w-5 h-5') + '</button><b>' + (newCourseEditingId ? 'Edit course' : 'New course') + '</b></div><div class="mr-step" style="padding:0 20px;margin:4px 0 6px"><div><b>' + l[s - 1] + '</b><span>Step ' + s + ' of 4</span></div><div class="seg">' + seg + '</div></div>';
    return t.innerHTML;
  });
  onPhone('courseDraftModuleHTML', function(old, m, mi){
    var it = m.items || [];
    return '<div class="mr-cm" data-mi="' + mi + '"><div class="h"><span>' + (mi + 1) + '.</span><input type="text" value="' + esc(m.title) + '" oninput="updateCourseDraftModuleTitle(' + mi + ', this.value)" placeholder="Module name"><button type="button" onclick="removeCourseDraftModule(' + mi + ')" aria-label="Remove this module">' + ic('trash', 19) + '</button></div>' +
      '<textarea data-autogrow oninput="updateCourseDraftModuleDescription(' + mi + ', this.value)" placeholder="What will students do here? (optional)" rows="1">' + esc(m.description || '') + '</textarea>' +
      it.map(function(x, ii){ var go = "openCourseEditItemPage('" + DRAFT_COURSE_ID + "', " + mi + ', ' + ii + ')'; return '<div class="r" data-ii="' + ii + '"><span class="g" onpointerdown="MR.drag(event,' + mi + ',' + ii + ')" aria-hidden="true">' + ic('grip', 19) + '</span><button type="button" class="m" onclick="' + go + '">' + ic(courseItemIsQuiz(x.type) ? 'quiz' : x.type === 'video' ? 'video' : x.type === 'audio' ? 'mic' : 'file', 21) + '<span><b>' + esc(x.title || 'Untitled') + '</b><small>' + esc([cap(courseItemTypeLabel(x.type)), x.duration].filter(Boolean).join(', ')) + '</small></span></button><button type="button" class="d" onclick="removeCourseDraftItem(' + mi + ', ' + ii + ')" aria-label="Remove ' + esc(x.title || 'this lesson') + '">' + ic('x', 18) + '</button></div>'; }).join('') +
      '<button type="button" class="ad" onclick="openCourseAddSheet(\'' + DRAFT_COURSE_ID + '\')">' + ic('plus', 18) + 'Add a lesson</button></div>';
  });
  // Drag a lesson by its handle to move it up or down inside its module
  window.MR.drag = function(e, mi, ii){
    var row = e.target.closest('.r'), box = row.parentNode, rows = [].slice.call(box.querySelectorAll('.r')), y0 = e.clientY, to = ii, h = row.offsetHeight;
    e.preventDefault(); row.classList.add('mv');
    function mv(ev){
      var dy = ev.clientY - y0; row.style.transform = 'translateY(' + dy + 'px)'; to = Math.max(0, Math.min(rows.length - 1, ii + Math.round(dy / h)));
      rows.forEach(function(r, i){ if (r !== row) r.style.transform = i > ii && i <= to ? 'translateY(' + -h + 'px)' : i < ii && i >= to ? 'translateY(' + h + 'px)' : ''; });
    }
    function up(){ removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (to !== ii) { var l = newCourseDraft.modules[mi].items; l.splice(to, 0, l.splice(ii, 1)[0]); rerenderNewCourseOverlay(); } else { row.classList.remove('mv'); rows.forEach(function(r){ r.style.transform = ''; }); } }
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };

  /* ---------- Admin ---------- */
  var people = null;
  function loadPeople(){
    if (people) return; people = { busy: true };
    try {
      var sb = getSupabaseClient(), count = function(a, b){ var q = sb.from('profiles').select('id', { count: 'exact', head: true }); if (a) q = q.gte('created_at', a.toISOString()).lt('created_at', b.toISOString()); return q.then(function(r){ if (r.error || typeof r.count !== 'number') throw r.error || new Error('no count'); return r.count; }); };
      var end = Date.now(), jobs = [count()]; for (var i = 5; i >= 0; i--) jobs.push(count(new Date(end - (i + 1) * 6048e5), new Date(end - i * 6048e5)));
      Promise.all(jobs).then(function(r){ people = { total: r[0], weeks: r.slice(1).map(function(n, i){ return { n: n, d: new Date(end - (5 - i) * 6048e5) }; }) }; if (currentOverlayKind === 'adminDashboard' && adminDashboardTab === 'overview') refreshAdminDashboardDom(); }).catch(function(){ people = { off: true }; });
    } catch (e) { people = { off: true }; }
  }
  onPhone('adminOverviewHTML', function(){
    loadPeople();
    var d = adminCreatorData, up = function(f){ return d && d.loaded ? f() : 0; }, jobs = allJobs(), live = jobs.filter(function(j){ return !isOpportunityDeadlinePassed(j); }), soon = live.filter(isSoon).length;
    var pay = up(function(){ return d.payouts.filter(function(p){ return p.status === 'pending_approval'; }); }) || [], rep = up(function(){ return d.reports.filter(function(r){ return r.status === 'open' || r.status === 'reviewing'; }).length; }), cre = up(function(){ return adminCreatorRows().filter(function(c){ return (c.status || 'pending') === 'pending'; }).length; });
    var fees = d && d.loaded ? d.payments.filter(function(p){ return p.status === 'paid'; }).reduce(function(n, p){ return n + Number(p.stitch_fee || 0); }, 0) : null;
    var P1 = people && people.weeks, cell = function(v, l, s){ return '<div><b>' + v + '</b><span>' + l + '</span><small>' + (s || '') + '</small></div>'; };
    var need = [[(adminOpenReports.length + adminContentReports.length), 'report', 'reports', ' to review', 'People, posts, chats and listings', 'reports', 'report'], [adminPosterApplications.length, 'person wants', 'people want', ' to post', 'Documents uploaded', 'applications', 'people'], [cre, 'person wants', 'people want', ' to sell courses', 'Waiting for review', 'creators', 'people'], [pay.length, 'payout', 'payouts', ' to approve', dashMoney(pay.reduce(function(n, p){ return n + Number(p.amount || 0); }, 0)) + ' in total', 'payouts', 'money'], [rep, 'space report', 'space reports', ' to review', 'About spaces', 'classreports', 'report']].filter(function(x){ return x[0]; });
    return '<div class="mr-adm">' +
      '<div class="mr-4">' + (P1 ? cell(nf(people.total), 'people', nf(people.weeks[5].n) + ' joined this week') : cell(nf(adminReviewedApplications.filter(function(x){ return x.poster_status === 'approved'; }).length), 'approved posters')) + cell(nf(allCourses.length), 'courses', nf(allCourses.filter(function(c){ return c.deliveryType === 'live'; }).length) + ' are live classes') + cell(nf(live.length), 'open listings', soon ? soon + ' close soon' : 'None closing soon') + cell(fees === null ? '...' : dashMoney(fees), 'fees earned', 'From paid courses') + '</div>' +
      (P1 ? '<div class="mr-sec">New people<span>Last 6 weeks</span></div>' + bars(people.weeks) : '') +
      '<div class="mr-sec">Needs you</div>' + (need.length ? need.map(function(x){ return '<button type="button" class="mr-row" onclick="switchAdminDashboardTab(\'' + x[5] + '\')">' + ic(x[6], 22) + '<div><b>' + x[0] + ' ' + (x[0] === 1 ? x[1] : x[2]) + x[3] + '</b><small>' + x[4] + '</small></div>' + ic('chev', 18) + '</button>'; }).join('') : '<div class="mr-help">Nothing right now. New reports, applications and payouts show here.</div>') + '</div>';
  });

  /* ---------- Sign up: your profile ---------- */
  var pic = null;
  (function(){
    var f = document.querySelector('#auth-panel-complete-profile .auth-cp-form'); if (!f) return;
    f.insertAdjacentHTML('afterbegin', '<h2 class="mr-cph">Your profile</h2><button type="button" class="mr-cpp" id="mr-cpp"><span class="a">' + avatarMediaHTML(null, 'user', 'w-8 h-8') + '</span><i>' + ic('camera', 15) + '</i><span class="t"><b>Add a photo</b><small>Helps people identify you</small></span></button><input type="file" id="mr-cpi" accept="image/*" hidden>');
    var inp = document.getElementById('mr-cpi'), btn = document.getElementById('mr-cpp');
    btn.onclick = function(){ inp.click(); };
    inp.onchange = function(){
      var file = inp.files && inp.files[0]; inp.value = ''; if (!file) return;
      var im = new Image(), u = URL.createObjectURL(file);
      im.onload = function(){ // the middle square of the picture, at profile size
        var s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 512;
        c.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 512, 512); URL.revokeObjectURL(u);
        c.toBlob(function(b){ if (!b) return; pic = b; try { authPendingPhotoBlob = b; } catch (e) {} btn.querySelector('.a').innerHTML = '<img alt="" src="' + c.toDataURL('image/jpeg', .85) + '">'; btn.querySelector('b').textContent = 'Change photo'; }, 'image/jpeg', .9);
      };
      im.onerror = function(){ URL.revokeObjectURL(u); btn.querySelector('small').textContent = 'That file is not a picture we can open.'; };
      im.src = u;
    };
  })();
  onPhone('authCommitNewAccount', function(old){ if (pic) { authPendingPhotoBlob = pic; pic = null; } return old(); });

  /* ---------- Option menus drop from the button you tapped ----------
     The screens still build their option lists as bottom sheets (desktop does the same in core.js, dskAnchorMenu). On phones a
     list of actions is shown as a small card under its button instead. Anything you read, scroll or type in stays a sheet. */
  var tap = null, OPT = '[id^="post-menu-dropdown-"],#career-menu-dropdown,#job-sheet-menu,.fk-sheet,.cx-opt-sheet,div[style*="z-index:11001"]';
  document.addEventListener('pointerdown', function(e){
    var b = e.target && e.target.closest ? e.target.closest('button,[role="button"],[onclick]') : null;
    if (!b || b.closest('.m-drop,.m-drop-bg')) return;   // a menu opened from a menu keeps the first button's place
    var r = b.getBoundingClientRect(); tap = { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width };
  }, true);
  function isOptions(el){
    if (el.classList.contains('fk-sheet')) return true;
    if (el.classList.contains('cx-opt-sheet')) { var p = el.previousElementSibling; return !!((p && p.classList.contains('cx-opt-dim')) || el.querySelector('.cx-pick-row')); }
    if (el.id === 'admin-menu-sheet') return false;
    var s = (el.getAttribute('style') || '').replace(/\s+/g, '');
    return s.indexOf('position:fixed') > -1 && s.indexOf('border-radius:24px24px00') > -1 && s.indexOf('padding:10px0') > -1;
  }
  function dropIt(el){
    if (el.__drop || !M() || !isOptions(el)) return;
    el.__drop = true; el.classList.add('m-drop');
    var bg = el.previousElementSibling; if (bg) bg.classList.add('m-drop-bg');
    var vw = window.innerWidth, vh = window.innerHeight, a = tap || { left: vw - 54, right: vw - 14, top: 20, bottom: 60, w: 40 };
    var w = el.offsetWidth, h = el.offsetHeight, wide = a.w > vw * .5;
    var left = wide || (a.left + a.right) / 2 < vw / 2 ? a.left : a.right - w, top = a.bottom + 6;
    if (top + h > vh - 12) top = a.top - h - 6 >= 12 ? a.top - h - 6 : Math.max(12, vh - h - 12);
    left = Math.max(12, Math.min(left, vw - w - 14));
    function put(l, t){ el.style.setProperty('left', l + 'px', 'important'); el.style.setProperty('top', t + 'px', 'important'); }
    put(left, top);
    // Inside a moved or transformed page "fixed" is not measured from the screen: correct for where it really landed
    var r = el.getBoundingClientRect(), dx = r.left - left, dy = r.top - top;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) put(left - dx, top - dy);
  }
  function findOptions(n){ if (n.nodeType !== 1) return; if (n.matches(OPT)) dropIt(n); n.querySelectorAll(OPT).forEach(dropIt); }
  new MutationObserver(function(ms){ if (M()) ms.forEach(function(m){ m.addedNodes.forEach(findOptions); }); }).observe(document.body, { childList: true, subtree: true });
})();


/* ---- Phones: swipe rows of pills run to the edges of the screen ----
   The first pill still lines up with the page margin, but when you swipe the pills slide out past it instead of being
   cut off there. Each row is measured, so it works for any page margin. Inside a card or a sheet, the row runs to the edge
   of that card or sheet. */
(function(){
  var MAX = 40, PROPS = ['margin-left', 'margin-right', 'padding-left', 'padding-right', 'scroll-padding-left', 'scroll-padding-right', 'width', 'max-width'];
  var ROWS = '.pill-bleed,.fn-chips,.nfilter,.mg-pills,.mr-chips,.mr-tabsrow,.cm-tabs,.ds-chips,.ar-tabs,.ar-chips-row,.ws-chips,.ws-tabs,.cx-pills,.op-pills,.lvs-ch,#job-dash-tabs,#career-tabs-scroller,.overflow-x-auto';
  function phone(){ return window.innerWidth < 1100; }
  function isPillRow(r){ return r.querySelectorAll(':scope > button, :scope > a, :scope > [role=tab]').length > 1; }
  function clear(r){ if (!r.__bleed) return; PROPS.forEach(function(p){ r.style.removeProperty(p); }); r.__bleed = 0; }
  // What the row may run up to: the scrolling page, or the card or sheet it sits in
  function edge(r){
    for (var p = r.parentElement; p && p !== document.body; p = p.parentElement) {
      var c = getComputedStyle(p);
      if (c.overflowX !== 'visible') break;
      if (parseFloat(c.borderTopLeftRadius) > 0 && (parseFloat(c.borderLeftWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor))) break;
    }
    if (!p || p === document.body) return { left: 0, right: window.innerWidth };
    var b = p.getBoundingClientRect(), l = b.left + p.clientLeft;
    return { left: l, right: l + p.clientWidth };
  }
  function bleed(r){
    if (!phone()) { clear(r); return true; }
    if (r.__bleed || !isPillRow(r)) return true;
    var c = getComputedStyle(r);
    if (!r.clientWidth) return false;
    if (!/auto|scroll/.test(c.overflowX)) return true;
    var b = r.getBoundingClientRect(), e = edge(r), L = b.left - e.left, R = e.right - b.right;
    if (L < .5 || L > MAX) L = 0;
    if (R < .5 || R > MAX) R = 0;
    if (!L && !R) return true;
    var pl = (parseFloat(c.paddingLeft) || 0) + L, pr = (parseFloat(c.paddingRight) || 0) + R, w = b.width + L + R;
    var set = function(k, v){ r.style.setProperty(k, v + 'px', 'important'); }, at = r.scrollLeft;
    set('margin-left', (parseFloat(c.marginLeft) || 0) - L); set('margin-right', (parseFloat(c.marginRight) || 0) - R);
    set('padding-left', pl); set('padding-right', pr); set('scroll-padding-left', pl); set('scroll-padding-right', pr);
    r.style.setProperty('max-width', 'none', 'important');
    if (Math.abs(r.getBoundingClientRect().width - w) > 1) r.style.setProperty('width', 'calc(100% + ' + (L + R) + 'px)', 'important');
    r.scrollLeft = at; r.__bleed = 1;
    return true;
  }
  function tryRow(r, n){ if (r.isConnected && !bleed(r) && n < 4) setTimeout(function(){ tryRow(r, n + 1); }, 150 * (n + 1)); }
  function scan(n){ if (n.nodeType !== 1) return; if (n.matches(ROWS)) tryRow(n, 0); n.querySelectorAll(ROWS).forEach(function(r){ tryRow(r, 0); }); }
  function again(){ document.querySelectorAll(ROWS).forEach(function(r){ clear(r); tryRow(r, 0); }); }
  var w0 = window.innerWidth;
  window.addEventListener('resize', function(){ if (window.innerWidth !== w0) { w0 = window.innerWidth; again(); } });
  window.addEventListener('stitch-css', again);
  new MutationObserver(function(ms){
    ms.forEach(function(m){
      // pills filled into a row that was empty when it was added
      if (m.target.nodeType === 1 && m.target.matches(ROWS)) tryRow(m.target, 0);
      m.addedNodes.forEach(scan);
    });
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
})();
