/* Stittch desktop design (Dec 2026). Computer screens only (1100px and wider): everything here checks D() first and
   every style is in desktop-refresh.css under body.dr, so the phone design can never reach the desktop, or the other way round.
   Page headers stay the desktop ones: "Parent | Page" with the thin line, and Back at the top left. Loaded after mobile-refresh.js,
   which holds the page parts both designs share (rows, facts, charts). */
(function(){
  'use strict';
  if (!window.MR || !MR.make) return;
  var mq = window.matchMedia('(min-width:1100px)');
  function D(){ return mq.matches; }
  function mark(){ if (document.body) document.body.classList.toggle('dr', D()); }
  mark(); try { mq.addEventListener('change', mark); } catch (e) {}
  var ic = MR.ic, esc = MR.esc, T = MR.T, S = MR.make;
  // Swap a page template on the desktop only; anything that goes wrong falls back to the old one
  function onDesk(name, make){
    var old = window[name]; if (typeof old !== 'function' || !make) return;
    window[name] = function(){
      var me = this, args = [].slice.call(arguments);
      var was = function(){ return old.apply(me, arguments.length ? arguments : args); };
      if (D()) { try { var r = make.apply(this, [was].concat(args)); if (r !== undefined) return r; } catch (e) { console.warn('Desktop design:', name, e); } }
      return old.apply(this, arguments);
    };
  }
  function same(names){ names.split(' ').forEach(function(n){ onDesk(n, S[n]); }); }
  /* ---------- Desktop header ---------- */
  function crumb(parts, right){
    return '<div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb">' + parts.map(function(p, i){ return i === parts.length - 1 ? '<b>' + esc(p[0]) + '</b>' : '<button type="button" onclick="' + p[1] + '">' + esc(p[0]) + '</button><i>|</i>'; }).join('') + '</div>' + (right ? '<div class="dr-hr">' + right + '</div>' : '') + '</div>';
  }
  // Take the phone header off a page and put the desktop one there
  function headed(html, parts, right){
    var t = T(html), h = t.content.querySelector('.ov-sticky-head,.mr-hd,.nc-head,.mr-ph'), c = t.content.querySelector('.ov-dcrumb-hdr');
    if (c) c.remove();
    if (h) h.outerHTML = crumb(parts, right);
    return t.innerHTML;
  }

  /* ---------- Parts that are the same on both ---------- */
  same('storyBubble shareExternalOption shareBrandOption shareBrandSvgOption dsChipsHTML dsBodyHTML profileTabsHTML personProfileTabsHTML personProfileTabContent personProfileActionRowHTML connectRequestActionsHTML ' +
    'jobCard jobsContent careerListOrEmpty jobDetailBodyHTML oppHowToCardHTML jobApplyHTML postOpportunityHTML careerMenuTileHTML careerMenuPageHTML ' +
    'convoRowPreviewPrefix requestRow sentRequestRow inboxContent convoLogHTMLInner convoProfileHTML newMeetingHTML cuCtlInnerHTML callMoreSheetHTML meetingSheetHTML ' +
    'cqTakeHTML courseQuizResultHTML walletBalanceCardHTML helpCenterHTML contactUsHTML sendToFormspree reportIssueHTML termsOfServiceHTML privacyPolicyHTML courseDraftModuleHTML ' +
    'editProfileHTML actChartTab adminOverviewHTML authCommitNewAccount commentSheetPanelInnerHTML storyDateLabel');

  /* ---------- Story: who wrote it with the date under the name, counts beside each action ---------- */
  onDesk('storyArticleHTML', function(old, post){
    var t = T(old()), r = t.content.firstElementChild, acts = r.querySelector('.sa-nacts'), by = r.querySelector('.sa-by'), date = r.querySelector('.sa-date'), n = r.querySelector('.sa-by-n');
    var top = r.querySelector('.sa-top'), q = function(l){ return acts.querySelector('[aria-label="' + l + '"]'); };
    if (!acts || !by || !n || !top) return;
    top.firstElementChild.outerHTML = '<div class="ws-crumb dr-crumb"><button type="button" onclick="overlayGoBack()">Feed</button><i>|</i><b>Story</b></div>';
    var cm = q('Comment'), rp = q('Repost'), lk = q('Like'), sh = q('Share'), sv = q('Save'), sp = acts.querySelector('.fn-sp');
    cm.lastElementChild.id = 'comment-inline-count-' + post.id; cm.lastElementChild.textContent = formatCount(post.comments);
    rp.insertAdjacentHTML('beforeend', '<span id="repost-inline-count-' + post.id + '">' + formatCount(post.reposts || 0) + '</span>');
    [lk, cm, rp, sp, sh, sv].forEach(function(e){ acts.appendChild(e); });
    if (date) { var w = document.createElement('div'); w.className = 'mr-byt'; n.before(w); w.appendChild(n); w.appendChild(date); }
    return t.innerHTML;
  });

  /* ---------- New post ---------- */
  onDesk('createPostHTML', function(old){
    var t = T(S.createPostHTML(old)), f = t.content.querySelector('#create-post-footer'), ed = !!composeEditId;
    var right = f ? f.outerHTML : '', tools = t.content.querySelector('.mr-ptools'), sc = t.content.querySelector('.mr-post');
    if (tools && sc) sc.querySelector('#compose-blocks').after(tools);
    return headed(t.innerHTML, [['Feed', 'overlayGoBack()'], [ed ? 'Edit post' : 'New post']], right);
  });

  /* ---------- Your profile ---------- */
  onDesk('profileScreenHTML', S.profileScreenHTML);
  onDesk('personProfileHTML', function(old, embed){
    var html = old(); if (embed) return html;
    var t = T(html), h = t.content.querySelector('.ov-dcrumb-hdr'); if (!h) return html;
    h.insertAdjacentHTML('beforeend', '<div class="dr-hr"><button type="button" class="dr-ib" onclick="openOverlayFrom(\'personProfile\',\'personProfileQR\')" aria-label="QR code" title="QR code">' + ic('qr', 21, 1.6) + '</button>' + personProfileDotsHTML('dr-ib') + '</div>');
    return t.innerHTML;
  });

  /* ---------- Career ---------- */
  onDesk('careerAnalyticsHTML', function(old){ return headed(S.careerAnalyticsHTML(old), [['Jobs', 'closeOverlay()'], ['Career Space', "openOverlay('careerMenu')"], ['Analytics']]); });
  onDesk('savedItemsHTML', function(old){ return headed(S.savedItemsHTML(old), [['Settings', "openOverlay('profileMenu')"], ['Saved']]); });
  onDesk('renderJobMarket', function(old){ old(); var b = document.getElementById('career-dashes-btn'); if (b) b.innerHTML = ic('dotsV', 24); return null; });

  /* ---------- Messages ---------- */
  onDesk('conversationHTML', S.conversationHTML);
  onDesk('newCollabSelectHTML', function(old){ return headed(S.newCollabSelectHTML(old), [['Messaging', 'closeOverlay()'], ['New collaboration']]); });
  onDesk('newCollabNameHTML', function(old){ return headed(old(), [['Messaging', 'closeOverlay()'], ['Select people', 'backToNewCollabSelect()'], ['Name it']]); });

  /* ---------- Calls: Share (or Invite in a meeting) joins the bar, More stays and opens its panel ---------- */
  onDesk('callControlsHTML', function(old){
    var html = old(), meet = isMeetingConvo(callState.convoId);
    if (!callState.connected || !(meet || isGroupCallConvo(callState.convoId))) return html;
    var b = meet ? cuCtlHTML({ id: 'dr-share-btn', onclick: 'shareActiveMeetingLink()', icon: 'invite', label: 'Invite' }) : window.CT && CT.shareScreen ? cuCtlHTML({ id: 'dr-share-btn', onclick: 'CT.shareScreen()', icon: 'share', label: 'Share' }) : '';
    return html.replace(/(<button id="(?:call|meeting)-more-btn")/, b + '$1');
  });

  window.DR = { on: D, D: D };
  /* ---------- Course: how far you are across the top, the path centred under it ---------- */
  onDesk('coursePawPathHTML', function(old, c, next){
    var p = MR.courseProg(c), on = enrolledCourseIds.indexOf(c.id) > -1;
    return '<div class="dr-course">' + (next && on ? '<div class="dr-next"><div class="t"><span>Up next</span><b>' + esc(next.title || 'Lesson') + '</b><small>' + esc([typeName(next), next.duration].filter(Boolean).join(', ')) + '</small></div><div class="pr"><i><u style="width:' + p.pct + '%"></u></i><em>' + p.done + ' of ' + p.all.length + ' done</em></div>' +
      '<button type="button" class="dr-b1" onclick="openCourseItemDetail(\'' + c.id + '\',\'' + next.id + '\')">' + (p.done ? 'Continue' : 'Start') + '</button></div>' : '') + '<div class="path">' + S.coursePawPathHTML(old, c, next) + '</div></div>';
  });
  function typeName(it){ var s = String(courseItemTypeLabel(it.type) || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  /* Lesson: the lesson list stays beside the video */
  onDesk('courseItemDetailHTML', function(old){
    var t = T(S.courseItemDetailHTML(old)), q = t.content.querySelector('.dr-q'); if (q) q.parentNode.classList.add('dr-lesson');
    return t.innerHTML;
  });
  onDesk('courseLessonQueueHTML', function(old, c, item){
    var g = (c.modules || []).map(function(m, i){ return { t: m.title || 'Module ' + (i + 1), l: m.items || [] }; }).concat([{ t: 'Final project', l: c.finalItems || [] }]).filter(function(x){ return x.l.length; });
    var at = g.findIndex(function(x){ return x.l.some(function(i){ return i.id === item.id; }); }); if (at < 0) return;
    return '<aside class="dr-q">' + g.slice(at, at + 3).map(function(x, n){
      return '<div class="mr-sec">' + esc(x.t) + (n ? '' : '<span>' + x.l.filter(isCourseItemComplete).length + ' of ' + x.l.length + ' done</span>') + '</div>' + x.l.map(function(i){
        var now = i.id === item.id, d = isCourseItemComplete(i);
        return '<button type="button" class="' + (now ? 'now' : d ? 'ok' : '') + '" onclick="' + (now ? '' : "courseLessonNext('" + c.id + "','" + i.id + "')") + '"><i>' + ic(d && !now ? 'check' : courseItemIsQuiz(i.type) ? 'quiz' : i.type === 'video' ? 'play' : 'file', 17) + '</i><span><b>' + esc(i.title || 'Lesson') + '</b><small>' + esc((now ? 'Open now' : d ? 'Done' : typeName(i)) + (i.duration ? ', ' + i.duration : '')) + '</small></span></button>';
      }).join('');
    }).join('') + '</aside>';
  });

  /* ---------- Flashcards: Almost joins Again and Got it. Card colours stay ---------- */
  onDesk('renderFlashModal', function(old){
    old(); var r = document.getElementById('flashModalContent'); if (!r) return null;
    var h = r.querySelector('.fc-head'); if (h) { h.removeAttribute('style'); h.className = 'fc-head dr-fch'; var go = 'closeFlashModal()';
      h.innerHTML = '<div class="ws-crumb dr-crumb"><button type="button" onclick="' + go + '">Messaging</button><i>|</i><button type="button" onclick="' + go + '">Flashcards</button><i>|</i><b>' + esc(currentDeckKey === 'all' ? 'All resources' : (currentDeck && currentDeck.name) || 'Study') + '</b></div>' + (fcDone ? '' : '<em>' + (fcPos + 1) + ' of ' + fcQueue.length + '</em><em id="fcTimer">' + fcFmtTime(Date.now() - fcStartedAt) + '</em><button type="button" onclick="fcEnd()" class="dr-b2">End</button>'); }
    var a = r.querySelector('.fc-actions'); if (!a || fcDone) return null;
    a.className = 'fc-actions dr-fca';
    a.innerHTML = '<button type="button" onclick="fcMark(false)">Again</button><button type="button" onclick="MR.ws.almost()">Almost</button><button type="button" onclick="flipStudyCard()"><span id="fcFlipLabel">' + (cardFlipped ? 'Show term' : 'Show answer') + '</span></button><button type="button" class="go" onclick="fcMark(true)">Got it</button>';
    return null;
  });

  /* ---------- Practice: files on the left, the test on the right ---------- */
  onDesk('practiceTestsTestPane', function(old){
    var html = S.practiceTestsTestPane(old); if (!courseBank.length) return html;
    var t = T('<div>' + html + '</div>'), box = t.content.firstElementChild, l = document.createElement('div'), r = document.createElement('div'), side = l, labs = 0;
    [].slice.call(box.children).forEach(function(e){ if (e.classList.contains('mr-lab') && ++labs === 2) side = r; if (e.classList.contains('mr-sec') || e.classList.contains('mr-last')) { l.appendChild(e); return; } side.appendChild(e); });
    return '<div class="dr-prac"><div>' + l.innerHTML + '</div><div class="dr-box">' + r.innerHTML + '</div></div>';
  });

  /* ---------- Stittch Pro: plans on the left, what you will pay on the right ---------- */
  var CED = '\u20b5';
  function sumRows(){
    var P = window.payState, p = PAY_PACKS.find(function(x){ return x.id === P.pack; }) || PAY_PACKS[1], r = function(a, b){ return '<div class="k"><span>' + a + '</span><b>' + b + '</b></div>'; };
    var from = P.pro && P.expiresAt ? new Date(P.expiresAt) : new Date(); if (p.id === 'yearly') from.setFullYear(from.getFullYear() + 1); else from.setDate(from.getDate() + p.days);
    var m = !P.missing && payMine();
    if (m && !P.more) return '<small>Your plan</small><strong>' + esc(m.name) + '</strong><small>Stittch Pro, ' + m.left + '</small><div class="bar"><i style="width:' + m.pct + '%"></i></div>' + (m.from ? r('Started', payUntil(m.from)) : '') + r('Active until', payUntil(P.expiresAt)) + (m.paid != null ? r('Paid', 'GH' + CED + m.paid) : '') + (m.receipt ? '<button type="button" class="lk" onclick="payOpenReceipt(\'' + escapeForJsAttr(String(m.receipt)) + '\')">See receipt</button>' : '') +
      '<div class="two"><button type="button" class="dr-b2" onclick="payMore(true)">Add time</button><button type="button" class="dr-b1" onclick="overlayGoBack()">Done</button></div><small>It never renews by itself.</small>';
    return '<small>Your plan</small><strong>' + (P.pro ? 'Pro' : 'Free') + '</strong>' + (P.pro ? '<small>Until ' + payUntil(P.expiresAt) + '</small>' : '') + '<hr>' + r('Stittch Pro', esc(p.name)) + r('Active until', payUntil(from)) + r('To pay', 'GH' + CED + p.price) +
      '<button type="button" id="pay-buy-btn" class="dr-b1" onclick="payStart(this)"' + (P.missing ? ' aria-disabled="true"' : '') + '>' + payBuyLabel() + '</button>' + (m ? '<button type="button" class="lk" onclick="payMore(false)">Back to my plan</button>' : '') + '<small>Pay with mobile money or card. It never renews by itself.</small>';
  }
  onDesk('paymentsHTML', function(old){
    var P = window.payState; if (!P || !window.PAY_PACKS) return;
    var t = T(headed(S.paymentsHTML(old), [['Settings', "openOverlay('profileMenu')"], ['Stittch Pro']], payHelpBtn())), c = t.content.querySelector('.mr-pg'), foot = t.content.querySelector('.mr-foot'); if (foot) foot.remove();
    if (P.tab === 'buy') {
      c.querySelectorAll('.mr-prost,.mr-payn').forEach(function(e){ e.remove(); });
      var mi = c.querySelector('.pay-mine'); if (mi) { var mt = mi.previousElementSibling; if (mt && mt.classList.contains('mr-sec')) mt.remove(); mi.remove(); }   // shown in the box on the right
      var l = document.createElement('div'), w = document.createElement('div'), tabs = c.querySelector('.mr-chips'), n = tabs.nextElementSibling; w.className = 'dr-pay';
      while (n) { var nx = n.nextElementSibling; l.appendChild(n); n = nx; }
      w.appendChild(l); w.insertAdjacentHTML('beforeend', '<aside class="dr-box dr-sum" id="dr-paysum">' + sumRows() + '</aside>'); c.appendChild(w);
    }
    return t.innerHTML;
  });
  onDesk('paySetPack', function(old, id){ old(id); var e = document.getElementById('dr-paysum'); if (e && !P_busy()) e.innerHTML = sumRows(); return null; });
  function P_busy(){ return !!(window.payState && window.payState.busy); }

  /* ---------- My activity ---------- */
  onDesk('profileAnalyticsHTML', function(old, embed){
    if (embed) return;
    var t = T(S.profileAnalyticsHTML(old, embed)), h = t.content.querySelector('.ov-dcrumb-hdr');
    var b = t.content.querySelector('.mr-hbtn'); if (b) b.remove();
    if (h) h.insertAdjacentHTML('beforeend', '<div class="dr-hr"><button type="button" class="dr-ib" onclick="downloadMyActivity()" aria-label="Download my activity" title="Download my activity">' + ic('download', 21) + '</button></div>');
    return t.innerHTML;
  });

  /* ---------- New course ---------- */
  onDesk('newCourseHTML', function(old){
    var t = T(S.newCourseHTML(old) || old()), h = t.content.querySelector('.mr-ph'); if (h) h.remove();
    return t.innerHTML;
  });

  /* ---------- Opportunities: browse on the left, read on the right (like Messages) ---------- */
  onDesk('jobDetailHTML', function(old){
    var t = T(old()), bar = t.content.querySelector('.opp-sticky-bar'), job = findJob(activeJobId); if (!bar || !job) return t.innerHTML;
    if (split()) bar.insertAdjacentHTML('beforebegin', '<div class="mr-sec">Your notes</div><div class="dr-note"><textarea rows="2" placeholder="Jot down a tip or note on this application" oninput="jobPlanDraft=this.value">' + esc(typeof jobPlanDraft === 'string' ? jobPlanDraft : '') + '</textarea><button type="button" class="dr-b2" onclick="DR.note()">Add note</button></div><div id="dr-notes">' + jobPlanNotesHTML() + '</div>');
    return t.innerHTML;
  });
  DR.note = function(){ if (!String(jobPlanDraft || '').trim()) return; addJobPlanNote(); var l = document.getElementById('dr-notes'), a = document.querySelector('.dr-note textarea'); if (l) l.innerHTML = jobPlanNotesHTML(); if (a) a.value = ''; };
  function split(){ return D() && currentTab === 1; }
  var hadPanel = false;
  function splitSync(){
    var sh = document.getElementById('app-shell'), o = document.getElementById('overlay'); if (!sh || !o) return;
    var on = split() && !o.classList.contains('hidden') && currentOverlayKind === 'jobDetail', was = sh.classList.contains('dr-split');
    if (on !== was) {
      sh.classList.toggle('dr-split', on);
      // The notes panel gives its room to the listing (your notes are on the listing) and comes back after
      if (on) { if (rightPanelMode && window.innerWidth < 1700) { hadPanel = true; closeRightPanel(); } }
      else { if (hadPanel && currentTab === 1 && !rightPanelMode) openRightPanel('jobplan', false); hadPanel = false; }
    }
    document.querySelectorAll('#jobs-content .mr-job').forEach(function(r){ r.classList.toggle('sel', on && r.getAttribute('onclick').indexOf("'" + activeJobId + "'") > -1); });
  }

  // Listing title: one line when it fits (a little smaller if needed). A longer one breaks onto the next line so the whole name shows
  function fit(){
    if (!D()) return;
    document.querySelectorAll('#overlay .op-pg .op-title').forEach(function(t){
      var key = t.textContent + t.clientWidth; if (t.closest('.op-apply') || t.__dfit === key) return;
      var s = 28; t.style.setProperty('white-space', 'nowrap', 'important'); t.style.setProperty('font-size', s + 'px', 'important');
      while (t.scrollWidth > t.clientWidth && s > 24) { s -= .5; t.style.setProperty('font-size', s + 'px', 'important'); }
      if (t.scrollWidth > t.clientWidth) t.style.setProperty('font-size', '28px', 'important');
      t.style.setProperty('white-space', 'normal', 'important'); t.style.setProperty('overflow-wrap', 'anywhere', 'important'); // free to break, even if the page gets narrower later
      t.__dfit = key;
    });
  }
  // Course owner buttons and the flashcard row are drawn full width inside the page code: size them to their words
  function fitPills(){
    if (!D()) return;
    document.querySelectorAll('#overlay[data-kind^="course"] button, #screen .ws-cta, #screen .ws-cta ~ button').forEach(function(b){
      if (b.__fit || !/^(\+ ?)?(Add Resource|Add to this module|Announce|Share|Study all.*|Practice quiz|Write new cards)$/.test(b.textContent.trim())) return;
      b.__fit = 1; b.classList.add('dr-fit');
      var r = b.parentElement; if (getComputedStyle(r).display === 'grid') r.classList.add('dr-fitrow');
    });
  }
  (function(){ var s = document.getElementById('app-shell') || document.body, q = 0; new MutationObserver(function(){ if (q) return; q = requestAnimationFrame(function(){ q = 0; fitPills(); }); }).observe(s, { childList: true, subtree: true }); })();
  (function watch(){ var o = document.getElementById('overlay'); if (!o) { setTimeout(watch, 600); return; } var q = 0; new MutationObserver(function(){ if (q) return; q = requestAnimationFrame(function(){ q = 0; splitSync(); fit(); }); }).observe(o, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-kind'] }); fit(); })();
})();
