const overlayBackKinds = ['discover', 'create', 'createMenu', 'meetingKind', 'newMeeting', 'meetingCreated', 'meetingJoin', 'tagPeoplePicker', 'aiClass', 'conversation', 'addToCall', 'incomingCall', 'incomingLectureCall', 'joinClassroom', 'classPaymentConfirm', 'createClassroom', 'classDetail', 'inviteStudents', 'inviteCoTeacher', 'newAnnouncement', 'scheduleLecture', 'classworkCreateMenu', 'newClasswork', 'newQuiz', 'newPoll', 'classworkDetail', 'classSettings', 'editClass', 'studyTimetable', 'studyReminders', 'classAnnouncements', 'classNotifications', 'profileMenu', 'profileQR', 'newMessage', 'myContacts', 'newCollaboration', 'profileAnalytics', 'careerAnalytics', 'careerMenu', 'notifications', 'notificationSettings', 'savedItems', 'blockedAccounts', 'payments', 'termsOfService', 'privacyPolicy', 'helpCenter', 'contactUs', 'reportIssue', 'practiceTests', 'examTake', 'jobDetail', 'reportOpportunity', 'jobApply', 'jobDashboard', 'posterDashboard', 'postOpportunity', 'courseDetail', 'courseItemDetail', 'courseEnroll', 'coursePeople', 'courseAnalytics', 'newCourse', 'creatorWallet', 'creatorWithdraw', 'reportClass', 'receipts', 'courseAddModule', 'courseAddItemPage', 'courseAddResource', 'personProfile', 'personProfileQR', 'personNetwork', 'postFeed', 'careerStart', 'careerMatches', 'careerAutoApply', 'careerSubscription', 'careerSaved', 'careerDocuments', 'careerNotifications', 'careerPreferences', 'careerCancelReason', 'careerCancelDetail', 'careerMatching', 'myFullProfile', 'forwardMessage'];
        const overlayBackAction = {
          classAnnouncements: (fromPopState) => noticeBoardBack(fromPopState === true),
          // Phone back on the meeting pages steps back one page instead of leaving to the inbox
          meetingKind: (fromPopState) => {
            if (typeof meetingKindFromMeetings !== 'undefined' && meetingKindFromMeetings) { if (fromPopState) overlayHistoryPushed = false; openCreateMenu(); return; }
            closeOverlay(fromPopState);
          },
          // Phone back on the announcement composer returns to the Stream page instead of leaving to the feed
          newAnnouncement: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; discardAnnouncementDraft(); },
          meetingCreated: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; openCreateMenu(); },
          newMeeting: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; if (typeof meetingInline !== 'undefined' && meetingInline) { meetingInline = false; closeOverlay(fromPopState); if (typeof renderInboxTab === 'function') renderInboxTab(); return; } openOverlay('meetingKind'); },
          // Phone back on People / Class profile / My class report returns to the class page instead
          // of leaving the class
          classDetail: (fromPopState) => {
            if (typeof CLASS_SUBPAGES !== 'undefined' && CLASS_SUBPAGES.includes(classDetailTab)) {
              // Stay inside the space: put back the history entry the phone back button just used
              if (fromPopState) { try { history.pushState({ stitchOverlay: 'classDetail' }, ''); } catch (e) {} }
              classSubPageBack();
              return;
            }
            closeOverlay(fromPopState);
          },
          courseDetail: (fromPopState) => {
            // Going back into another overlay after the browser already popped this one's history
            // entry: clear the flag so the next overlay pushes a fresh entry of its own
            if (overlayReturnTo) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; }
            closeOverlay(fromPopState);
          },
          careerAutoApply: (fromPopState) => { if (overlayReturnTo) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; } closeOverlay(fromPopState); },
          careerSubscription: (fromPopState) => { if (overlayReturnTo) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; } closeOverlay(fromPopState); },
          careerSaved: (fromPopState) => { if (overlayReturnTo) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; } closeOverlay(fromPopState); },
          careerDocuments: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; careerBackToAutoApply(); },
          careerNotifications: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; careerBackToAutoApply(); },
          careerPreferences: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; careerBackToAutoApply(); },
          careerCancelReason: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; openOverlayFrom('careerMatches', 'careerSubscription'); },
          careerCancelDetail: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; openOverlayFrom('careerSubscription', 'careerCancelReason'); },
          profileAnalytics: (fromPopState) => { if (overlayReturnTo) { overlayGoBack(); return; } closeOverlay(fromPopState); },
          jobDashboard: (fromPopState) => jobDashboardBack(fromPopState),
          call: (fromPopState) => minimizeCall(fromPopState),
          addToCall: () => returnToCallScreen(),
          incomingCall: (fromPopState) => declineIncomingCall(false, fromPopState),
          incomingLectureCall: (fromPopState) => declineIncomingLectureCall(fromPopState),
          lectureCall: (fromPopState) => minimizeLecture(fromPopState),
          // Edit Course / People opened from a course page: phone back returns to that page,
          // otherwise to the list
          newCourse: (fromPopState) => { if (overlayReturnTo || courseNavHasBack()) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; } closeOverlay(fromPopState); },
          courseAnalytics: (fromPopState) => { if (overlayReturnTo || courseNavHasBack()) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; } closeOverlay(fromPopState); },
          coursePeople: (fromPopState) => { if (overlayReturnTo || courseNavHasBack()) { if (fromPopState) overlayHistoryPushed = false; overlayGoBack(); return; } closeOverlay(fromPopState); },
          // Phone back on these pages goes to the previous page (the form / course) instead of out
          // to the classroom
          courseAddModule: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; cancelCourseAddModule(); },
          courseAddItemPage: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; cancelCourseItemPage(); },
          courseAddResource: (fromPopState) => { if (fromPopState) overlayHistoryPushed = false; cancelCourseResourcePage(); },
          examTake: (fromPopState) => {
            if (typeof examStage !== 'undefined' && examStage === 'result') { closeOverlay(fromPopState); return; }
            // The back press used up this page's history step: put it back, because the quiz stays open behind the question
            if (fromPopState) { try { history.pushState({ stitchOverlay: 'examTake' }, ''); } catch (e) {} }
            if (typeof examExit === 'function') examExit(true);
            else closeOverlay(fromPopState);
          },
          careerStart: (fromPopState) => careerStartBack(fromPopState),
          careerMatching: (fromPopState) => { if (typeof clearCareerMatchingTimers === 'function') clearCareerMatchingTimers(); closeOverlay(fromPopState); },
          conversation: (fromPopState) => { if (typeof closeConversationOverlay === 'function') closeConversationOverlay(fromPopState); else closeOverlay(fromPopState); },
          classPaymentConfirm: () => cancelClassPaymentConfirm(),
        };
        const modalBackStack = [];
        // ---- Modal back-button (history) handling ----
        function pushModalBackHandler(closeFn){
          modalBackStack.push(closeFn);
          const add = () => history.pushState({ stitchModal: modalBackStack.length }, '');
          if (!suppressNextPopstate) { add(); return; }
          // Another sheet is still closing (its step back has not happened yet). Adding ours now would be undone by it,
          // and one Back later would leave the app, so wait for that step first.
          const go = () => { if (modalPushWaiting !== go) return; modalPushWaiting = null; window.removeEventListener('popstate', go); add(); };
          modalPushWaiting = go;
          window.addEventListener('popstate', go);
          setTimeout(go, 500);
        }
        let modalPushWaiting = null;
        let suppressNextPopstate = false;
        function popModalBackHandler(fromPopState){
          if (!modalBackStack.length) return;
          modalBackStack.pop();
          if (modalPushWaiting && !fromPopState) { modalPushWaiting = null; return; } // it never got its own step
          if (!fromPopState) {
            suppressNextPopstate = true;
            // Tell the Workspace page this history step belongs to a sheet closing, not to the page itself
            window.__modalPopPending = true;
            setTimeout(() => { window.__modalPopPending = false; }, 900);
            history.back();
          }
        }

        function teardownPaystackPopup(fromPopState){
          popModalBackHandler(fromPopState);
          document.querySelectorAll('iframe[src*="paystack"], iframe[name*="paystack"]').forEach(iframe => {
            const wrapper = iframe.parentElement;
            (wrapper && wrapper !== document.body ? wrapper : iframe).remove();
          });
        }

        let overlayHistoryPushed = false;

        let noticeBoardMenuOpen = false;
        let joinClassMenuOpen = false;
        let createClassMenuOpen = false;



        // ---- Nav/menu toggles + media pause helper ----
        function toggleNoticeBoardMenu(){
          noticeBoardMenuOpen = !noticeBoardMenuOpen;
          renderClassAnnouncementsTab();
        }
        function toggleJoinClassMenu(){
          joinClassMenuOpen = !joinClassMenuOpen;
          document.getElementById('overlay').innerHTML = joinClassroomHTML();
        }
        function toggleCreateClassMenu(){
          createClassMenuOpen = !createClassMenuOpen;
          document.getElementById('overlay').innerHTML = createClassroomHTML();
        }
        function toggleClassDetailMenu(){
          classDetailMenuOpen = !classDetailMenuOpen;
          document.getElementById('overlay').innerHTML = classDetailHTML();
        }

        function activeNavBarHeight(){
          const classroomNav = document.getElementById('classroom-nav');
          if (classroomNav && classroomNav.style.display !== 'none') return classroomNav.offsetHeight;
          const bottomNav = document.getElementById('bottom-nav');
          if (bottomNav && bottomNav.style.display !== 'none') return bottomNav.offsetHeight;
          return 0;
        }

        const OVERLAY_TOP = '0';
        const OVERLAY_TOP_50 = '0';

        function pauseAllOverlayMedia(){
          const ov = document.getElementById('overlay');
          if (ov) {
            ov.querySelectorAll('video, audio').forEach(function(el){
              try { el.pause(); } catch(e){}
            });
          }
          // Home feed videos autoplay with sound (see setupFeedVideoAutoplay in feed.js) and live in
          // #screen, not #overlay
          document.querySelectorAll('#feed-list video, #post-feed-list video').forEach(function(el){
            try { el.pause(); } catch(e){}
          });
          if (typeof feedVideoObserver !== 'undefined' && feedVideoObserver) {
            feedVideoObserver.disconnect();
            feedVideoObserver = null;
          }
        }

        function checkCourseVideoAudio(videoEl){
          try {
            videoEl.muted = false;
            videoEl.volume = 1;
            const hasAudioTrack =
              (videoEl.audioTracks && videoEl.audioTracks.length > 0) ||
              (typeof videoEl.webkitAudioDecodedByteCount === 'number' && videoEl.webkitAudioDecodedByteCount > 0) ||
              (typeof videoEl.mozHasAudio === 'boolean' ? videoEl.mozHasAudio : null);
            setTimeout(function(){
              const noAudio =
                (typeof videoEl.webkitAudioDecodedByteCount === 'number' && videoEl.webkitAudioDecodedByteCount === 0) ||
                (typeof videoEl.mozHasAudio === 'boolean' && !videoEl.mozHasAudio);
              if (noAudio && hasAudioTrack !== true) {
                const warn = document.getElementById('course-video-noaudio-' + videoEl.id.replace('course-video-', ''));
                if (warn) warn.classList.remove('hidden');
              }
            }, 1200);
          } catch(e){}
        }

        let overlayReturnTo = null;

        // ---- Generic overlay open/close routing ----
        function openOverlayFrom(returnKind, kind){
          overlayReturnTo = returnKind;
          openOverlay(kind);
        }

        // ---- Course pages remember the pages you came through ----
        // Course detail -> Students -> Analytics -> item page... Back steps through them one at a time and only
        // leaves the course area (to the Courses home, and then the Feed on the next Back) when the trail is empty.
        const COURSE_NAV_KINDS = /^(courseDetail|courseEnroll|courseItemDetail|coursePeople|courseAnalytics|courseAddModule|courseAddItemPage|courseAddResource|newCourse)$/;
        let courseNavStack = [];
        let courseNavCur = null;   // { kind, courseId } of the course page currently open
        function courseNavTrack(prev, next){
          if (!next || !COURSE_NAV_KINDS.test(next) || !prev || !COURSE_NAV_KINDS.test(prev)) {
            courseNavStack = [];
          } else if (prev !== next) {
            let at = -1;
            for (let i = courseNavStack.length - 1; i >= 0; i--) { if (courseNavStack[i].kind === next) { at = i; break; } }
            if (at >= 0) courseNavStack.length = at;                     // going back to a page already in the trail
            else courseNavStack.push({ kind: prev, courseId: courseNavCur ? courseNavCur.courseId : null });
          }
          courseNavCur = (next && COURSE_NAV_KINDS.test(next)) ? { kind: next, courseId: (typeof currentCourseId !== 'undefined') ? currentCourseId : null } : null;
        }
        function courseNavHasBack(){ return courseNavStack.length > 0; }

        // Desktop calls swap the side panel to Notes; when the call screen goes away, put the panel back as it was
        function restoreRightPanelAfterCall(){
          try {
            if (window.__callOpenedRP) {
              window.__callOpenedRP = false; window.__callPrevRPMode = null;
              if (typeof closeRightPanel === 'function') closeRightPanel();
            } else if (window.__callPrevRPMode) {
              const m = window.__callPrevRPMode; window.__callPrevRPMode = null;
              if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'notes' && typeof openRightPanel === 'function') openRightPanel(m, false);
            }
          } catch (e) {}
        }

        function overlayGoBack(){
          // A course quiz in progress: leaving hands it in (asks first)
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'courseItemDetail' && typeof courseQuizInProgress === 'function' && courseQuizInProgress()) { courseItemGoBack(); return; }
          if (overlayReturnTo) {
            const target = overlayReturnTo;
            overlayReturnTo = null;
            openOverlay(target);
            return;
          }
          if (courseNavStack.length && typeof currentOverlayKind !== 'undefined' && COURSE_NAV_KINDS.test(currentOverlayKind || '')) {
            const top = courseNavStack[courseNavStack.length - 1];
            if (top.courseId && typeof currentCourseId !== 'undefined') currentCourseId = top.courseId;
            openOverlay(top.kind);
            return;
          }
          closeOverlay();
        }

        let settingsMenuSavedScrollTop = 0;
        let profileInsightsSavedScrollTop = 0;
        function openOverlay(kind){
          // A running quiz holds the student on it (opening another lesson/course is guarded in those functions)
          if (kind !== 'courseItemDetail' && kind !== 'courseDetail' && kind !== 'classworkDetail' && typeof courseQuizLeaveGuard === 'function' && courseQuizLeaveGuard(function(){ openOverlay(kind); })) return;
          try { if (typeof closeEmojiPicker === 'function' && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'create') closeEmojiPicker(); } catch (e) {}
          // Composing while only the cached (pre-reconnect) feed is on screen would look like it
          // worked and then either fail to send or post against stale state once a connection comes
          if (kind === 'create' && typeof feedShowingCachedOnly !== 'undefined' && feedShowingCachedOnly) {
            if (typeof openAppAlertModal === 'function') openAppAlertModal("You're viewing saved posts from your last session. Reconnect to the internet before creating a new post.", "Reconnecting...");
            return;
          }
          collabMembersOverlayOpen = false;
          pauseAllOverlayMedia();
          // A live call keeps its sound when another page (Add to call, etc.) replaces the call screen
          if (typeof keepCallAudioAlive === 'function') keepCallAudioAlive(kind);
          // Opening any other page ends whatever glimpse was playing.
          if (typeof stopGlimpsePlayback === 'function') stopGlimpsePlayback();
          const prevKindForScroll = currentOverlayKind;
          courseNavTrack(currentOverlayKind, kind);
          currentOverlayKind = kind;
          try { const _ovEl = document.getElementById('overlay'); if (_ovEl) _ovEl.setAttribute('data-kind', kind); } catch (e) {}
          if (typeof STITCH_PAGE_TITLES !== 'undefined' && STITCH_PAGE_TITLES[kind]) setStitchPageTitle(STITCH_PAGE_TITLES[kind]);
          // My Activity always sits beside the Profile panel on desktop
          if (kind === 'profileAnalytics' && window.innerWidth >= 1100 && typeof openRightPanel === 'function') { try { openRightPanel('profile', false); } catch (e) {} }
          updateUtilityNavActive();
          if (typeof updateClassroomNav === 'function') updateClassroomNav();
          const ov = document.getElementById('overlay');
          clearQuizBackground();
          const studyFabWrap = document.getElementById('study-fab-wrap');
          if (studyFabWrap) studyFabWrap.style.display = 'none';
          const keepsTaskbar = kind === 'aiClass' || kind === 'classAnnouncements';
          // Notifications is a main panel on phones: the bottom nav stays up under it
          const notifKeepsNav = kind === 'notifications' && window.innerWidth < 1100;
          if (notifKeepsNav) {
            const bottomNavEl = document.getElementById('bottom-nav');
            const classroomNavEl = document.getElementById('classroom-nav');
            if (bottomNavEl) bottomNavEl.style.display = '';
            if (classroomNavEl) classroomNavEl.style.display = 'none';
          } else if (!keepsTaskbar) {
            const bottomNavEl = document.getElementById('bottom-nav');
            const classroomNavEl = document.getElementById('classroom-nav');
            if (bottomNavEl) bottomNavEl.style.display = 'none';
            if (classroomNavEl) classroomNavEl.style.display = 'none';
          } else if (kind === 'aiClass' || kind === 'classAnnouncements') {
            const bottomNavEl = document.getElementById('bottom-nav');
            if (bottomNavEl) bottomNavEl.style.display = 'none';
          }
          const prevOverlayScrollEl = ov.querySelector('.overflow-y-auto');
          let prevOverlayScrollTop = prevOverlayScrollEl ? prevOverlayScrollEl.scrollTop : 0;
          // Settings ('profileMenu'): remember where it was scrolled when a settings sub-page opens
          // on top of it, and put it back when that sub-page goes back
          if (prevKindForScroll === 'profileMenu' && kind !== 'profileMenu') {
            settingsMenuSavedScrollTop = prevOverlayScrollTop;
            prevOverlayScrollTop = 0;   // don't hand the settings scroll offset to the sub-page
          } else if (kind === 'profileMenu') {
            prevOverlayScrollTop = (prevKindForScroll && prevKindForScroll !== 'profileMenu') ? settingsMenuSavedScrollTop : 0;
          }
          // Profile Insights: same idea
          if (kind === 'profileAnalytics' && prevKindForScroll !== 'profileAnalytics' && profileInsightsSavedScrollTop > 0) {
            prevOverlayScrollTop = profileInsightsSavedScrollTop;
            profileInsightsSavedScrollTop = 0;
          } else if (kind !== 'profileAnalytics' && prevKindForScroll === 'profileAnalytics' && profileInsightsSavedScrollTop === 0) {
            profileInsightsSavedScrollTop = 0;
          }
          ov.classList.remove('hidden');

          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) {
            if (kind === 'conversation' && currentTab === 3) { appShellEl.classList.add('messaging-split'); /* contact info no longer auto-opens: it opens only when the contact is tapped, and always closes when a chat is opened/switched */ if (typeof closeRightPanel === 'function') closeRightPanel(); }
            else appShellEl.classList.remove('messaging-split');
            // Select network (new message) opened from a chat: the chat's Contact details panel doesn't belong beside it
            if (kind === 'newMessage' && typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact' && typeof closeRightPanel === 'function') closeRightPanel();
            // Subscription pages take the full width: the side panel stays out of the way
            appShellEl.classList.toggle('rp-page-hidden', ['payments', 'careerSubscription', 'careerCancelReason', 'careerCancelDetail'].includes(kind));
            if (kind === 'call' || kind === 'incomingCall') appShellEl.classList.add('call-fullscreen');
            else appShellEl.classList.remove('call-fullscreen');
            // Desktop calls keep the side panel: it can be collapsed / expanded and the call page resizes with it
            // The panel shows Notes during a call (pick a note or write a new one), not the profile
            if (kind === 'call' && window.innerWidth >= 1100 && typeof openRightPanel === 'function') {
              try {
                if (!appShellEl.classList.contains('right-panel-open')) { openRightPanel('notes', false); window.__callOpenedRP = true; }
                else if (typeof rightPanelMode !== 'undefined' && rightPanelMode !== 'notes') { window.__callPrevRPMode = rightPanelMode; openRightPanel('notes', false); }
              } catch (e) {}
            }
          }

          ov.style.top = OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.style.transition = (kind === 'conversation' || kind === 'aiClass') ? 'bottom .3s cubic-bezier(.22,.68,0,1)' : '';
          // Re-pin (or clear) #overlay's height for whichever kind is opening now
          if (typeof window.__pinOverlayApplyStable === 'function') window.__pinOverlayApplyStable();
          else ov.style.removeProperty('height');
          if (kind === 'conversation' && typeof convoInputFocused !== 'undefined') convoInputFocused = false;

          if (kind === 'profileMenu' || kind === 'profileAnalytics' || kind === 'call' || kind === 'incomingCall' || kind === 'incomingLectureCall' || kind === 'profileQR' || kind === 'personProfileQR' || kind === 'lectureCall' || kind === 'editMedia' || kind === 'myFullProfile') {
            ov.style.top = '0';
          }

          if (kind === 'discover') { discoverSearchQuery = ''; ov.innerHTML = discoverHTML(); if (!discoverPeopleLoaded) loadDiscoverPeople(); else renderDiscoverList(); if (window.innerWidth < 1100) setTimeout(() => { const i = document.getElementById('discover-search-input'); if (i) i.focus(); }, 60); }
          else if (kind === 'create') {
            selectedMediaItems = []; selectedMediaHtml = null; selectedMediaType = null; selectedMediaFile = null; selectedMediaPreviewHtml = null;
            composeTaggedUsers = []; composeCaptionDraft = ''; tagPickerSearchQuery = '';
            composeResetStory();
            ov.innerHTML = createPostHTML();
            if (!discoverPeopleLoaded) loadDiscoverPeople();
          }
          else if (kind === 'createMenu') ov.innerHTML = createMenuHTML();
          else if (kind === 'meetingKind') ov.innerHTML = meetingKindHTML();
          else if (kind === 'newMeeting') {
            ov.innerHTML = newMeetingHTML();
            if (!discoverPeopleLoaded) { loadDiscoverPeople(); waitForMeetingPeople(); }
          }
          else if (kind === 'meetingCreated') ov.innerHTML = meetingCreatedHTML();
          else if (kind === 'meetingJoin') ov.innerHTML = meetingJoinHTML();
          else if (kind === 'tagPeoplePicker') {
            ov.innerHTML = tagPeoplePickerHTML();
            if (!discoverPeopleLoaded) loadDiscoverPeople();
            const searchInput = document.getElementById('tag-picker-search-input');
            if (searchInput) setTimeout(() => searchInput.focus(), 60);
          }
          else if (kind === 'editMedia') ov.innerHTML = editMediaHTML();
          else if (kind === 'aiClass') { ov.innerHTML = aiClassHTML(); if (typeof renderPendingMermaidDiagrams === 'function') renderPendingMermaidDiagrams(); if (typeof startAIRobotAnimation === 'function') startAIRobotAnimation(); }
          else if (kind === 'conversation') ov.innerHTML = conversationHTML();
          else if (kind === 'call') ov.innerHTML = callHTML();
          else if (kind === 'addToCall') ov.innerHTML = addToCallHTML();
          else if (kind === 'incomingCall') ov.innerHTML = incomingCallHTML();
          else if (kind === 'incomingLectureCall') ov.innerHTML = incomingLectureCallHTML();
          else if (kind === 'joinClassroom') ov.innerHTML = joinClassroomHTML();
          else if (kind === 'classPaymentConfirm') ov.innerHTML = classPaymentConfirmHTML();
          else if (kind === 'createClassroom') ov.innerHTML = createClassroomHTML();
          else if (kind === 'classDetail') ov.innerHTML = classDetailHTML();
          else if (kind === 'inviteStudents') ov.innerHTML = inviteStudentsHTML();
          else if (kind === 'inviteCoTeacher') ov.innerHTML = inviteCoTeacherHTML();
          else if (kind === 'newAnnouncement') ov.innerHTML = newAnnouncementHTML();
          else if (kind === 'scheduleLecture') ov.innerHTML = scheduleLectureHTML();
          else if (kind === 'lectureCall') {
            inLectureCall = true;
            ov.innerHTML = lectureCallHTML();
            if (rightPanelMode === 'notebook') renderRightPanelBody();
            else if (window.innerWidth >= 1100) openRightPanel('notebook');
          }
          else if (kind === 'classworkCreateMenu') ov.innerHTML = classworkCreateMenuHTML();
          else if (kind === 'newClasswork') ov.innerHTML = newClassworkHTML();
          else if (kind === 'newQuiz') ov.innerHTML = newQuizHTML();
          else if (kind === 'newPoll') ov.innerHTML = newPollHTML();
          else if (kind === 'classworkDetail') ov.innerHTML = classworkDetailHTML();
          else if (kind === 'classSettings') ov.innerHTML = classSettingsHTML();
          else if (kind === 'editClass') ov.innerHTML = editClassHTML();
          else if (kind === 'studyTimetable') ov.innerHTML = studyTimetableHTML();
          else if (kind === 'studyReminders') ov.innerHTML = studyRemindersHTML();
          else if (kind === 'classAnnouncements') { renderClassAnnouncementsTab(); openRightPanel('pinned'); }
          else if (kind === 'classNotifications') ov.innerHTML = classNotificationsHTML();
          else if (kind === 'profileMenu') ov.innerHTML = profileMenuHTML();
          else if (kind === 'profileQR') { ov.innerHTML = profileQRHTML(); initProfileQRCode(); }
          else if (kind === 'newMessage') { newMessageSearchActive = false; newMessageSearchQuery = ''; ov.innerHTML = newMessageHTML(); }
          else if (kind === 'myContacts') { ov.innerHTML = myContactsHTML(); if (typeof refreshAllContactPhotos === 'function') refreshAllContactPhotos(); }
          else if (kind === 'newCollaboration') ov.innerHTML = newCollaborationHTML();
          else if (kind === 'forwardMessage') ov.innerHTML = forwardMessageHTML();
          else if (kind === 'editMessage') { ov.innerHTML = editMessageHTML(); editMessageAfterOpen(); }
          else if (kind === 'profileAnalytics') ov.innerHTML = profileAnalyticsHTML();
          else if (kind === 'careerAnalytics') ov.innerHTML = careerAnalyticsHTML();
          else if (kind === 'careerMenu') ov.innerHTML = careerMenuPageHTML();
          else if (kind === 'notificationSettings') ov.innerHTML = notificationSettingsHTML();
          else if (kind === 'savedItems') ov.innerHTML = savedItemsHTML();
          else if (kind === 'blockedAccounts') ov.innerHTML = blockedAccountsHTML();
          else if (kind === 'payments') { ov.innerHTML = paymentsHTML(); paymentsOnOpen(); }
          else if (kind === 'termsOfService') ov.innerHTML = termsOfServiceHTML();
          else if (kind === 'privacyPolicy') ov.innerHTML = privacyPolicyHTML();
          else if (kind === 'helpCenter') ov.innerHTML = helpCenterHTML();
          else if (kind === 'contactUs') { resetContactFormDraft(); ov.innerHTML = contactUsHTML(); }
          else if (kind === 'reportIssue') { resetReportIssueDraft(); ov.innerHTML = reportIssueHTML(); }
          else if (kind === 'practiceTests') ov.innerHTML = practiceTestsHTML();
          else if (kind === 'examTake') { ov.innerHTML = examTakeHTML(); setNotebookNavLabel('Annotate'); }
          else if (kind === 'jobDetail') ov.innerHTML = jobDetailHTML();
          else if (kind === 'jobApply') ov.innerHTML = jobApplyHTML();
          else if (kind === 'jobDashboard') ov.innerHTML = jobDashboardHTML();
          else if (kind === 'careerStart') ov.innerHTML = careerStartFormHTML();
          else if (kind === 'careerMatching') ov.innerHTML = careerMatchingHTML();
          else if (kind === 'careerMatches') ov.innerHTML = careerMatchesHTML();
          else if (kind === 'careerAutoApply') ov.innerHTML = careerAutoApplyHTML();
          else if (kind === 'careerSubscription') ov.innerHTML = careerSubscriptionPageHTML();
          else if (kind === 'careerSaved') ov.innerHTML = careerSavedPageHTML();
          else if (kind === 'careerDocuments') ov.innerHTML = careerDocumentsHTML();
          else if (kind === 'careerNotifications') ov.innerHTML = careerNotificationsHTML();
          else if (kind === 'careerPreferences') ov.innerHTML = careerPreferencesHTML();
          else if (kind === 'careerCancelReason') ov.innerHTML = careerCancelReasonHTML();
          else if (kind === 'careerCancelDetail') ov.innerHTML = careerCancelDetailHTML();
          else if (kind === 'postOpportunity') {
            // Editing an existing listing is an ownership/management check (same as the Dashboard's
            // Edit button), not the "am I allowed to post something new" check
            const editingJob = newOppEditingId ? findJob(newOppEditingId) : null;
            const allowed = editingJob ? canCurrentUserManageJob(editingJob) : canCurrentUserPost();
            if (!allowed) { closeOverlay(); return; }
            ov.innerHTML = postOpportunityHTML();
          }
          else if (kind === 'posterApplication') ov.innerHTML = posterApplicationOverlayHTML();
          else if (kind === 'reportOpportunity') ov.innerHTML = reportOpportunityHTML();
          else if (kind === 'posterDashboard') {
            ov.innerHTML = posterDashboardHTML();
          }
          else if (kind === 'adminDashboard') {
            if (!isCurrentUserAdmin()) { closeOverlay(); return; }
            ov.innerHTML = adminDashboardHTML();
          }
          else if (kind === 'creatorWallet' || kind === 'creatorWithdraw' || kind === 'reportClass' || kind === 'receipts') ov.innerHTML = creatorOverlayHTML(kind);
          else if (kind === 'courseDetail') ov.innerHTML = courseDetailHTML();
          else if (kind === 'courseItemDetail') ov.innerHTML = courseItemDetailHTML();
          else if (kind === 'courseEnroll') ov.innerHTML = courseEnrollHTML();
          else if (kind === 'newCourse') {
            // Admins and approved course creators can make courses; editing needs to be allowed for that course
            const canOpenCourseForm = (typeof newCourseEditingId !== 'undefined' && newCourseEditingId)
              ? (typeof canManageCourse === 'function' ? canManageCourse(newCourseEditingId) : isCurrentUserAdmin())
              : (typeof canCreateCourses === 'function' ? canCreateCourses() : isCurrentUserAdmin());
            if (!canOpenCourseForm) { closeOverlay(); return; }
            ov.innerHTML = newCourseHTML();
          }
          else if (kind === 'coursePeople') ov.innerHTML = courseEnrolledPeopleHTML();
          else if (kind === 'courseAnalytics') ov.innerHTML = courseAnalyticsHTML();
          else if (kind === 'courseAddModule') ov.innerHTML = courseAddModuleHTML();
          else if (kind === 'courseAddItemPage') ov.innerHTML = courseAddItemPageHTML();
          else if (kind === 'courseAddResource') ov.innerHTML = courseAddResourcePageHTML();
          else if (kind === 'personProfile') ov.innerHTML = personProfileHTML();
          else if (kind === 'personProfileQR') { ov.innerHTML = personProfileQRHTML(); initPersonProfileQRCode(); }
          else if (kind === 'myFullProfile') ov.innerHTML = myProfileOverlayHTML();
          else if (kind === 'messageRequestCompose') { ov.innerHTML = messageRequestComposeHTML(); const cInp = document.getElementById('message-request-compose-input'); if (cInp) setTimeout(() => cInp.focus(), 60); }
          else if (kind === 'postFeed') { ov.innerHTML = postFeedHTML(); scrollToPostFeedStart(); const pfl = document.getElementById('post-feed-list'); if (pfl && typeof setupFeedVideoAutoplay === 'function') setupFeedVideoAutoplay(pfl); }
          else if (kind === 'personNetwork') ov.innerHTML = personNetworkHTML();
          else if (kind === 'guestCollabJoin') { ov.innerHTML = guestCollabJoinHTML(); if (typeof openGuestCollabJoinOverlay === 'function') openGuestCollabJoinOverlay(); }
          else { notifGroupOpenKey = null; try { notifSelected.clear(); window.__notifSelectMode = false; notifMenuOpen = false; } catch (e) {} renderNotifTab(); }

          if (prevOverlayScrollTop) {
            const restoredOverlayScrollEl = ov.querySelector('.overflow-y-auto');
            if (restoredOverlayScrollEl) restoredOverlayScrollEl.scrollTop = prevOverlayScrollTop;
          }

          const navBackdropEl = document.getElementById('nav-bottom-backdrop');
          if (kind === 'aiClass' || kind === 'classAnnouncements') {
            const navH = activeNavBarHeight();
            // Animate the page's bottom edge with the same duration/easing the nav bar slides with
            // (applyBottomNavVisual: 0.22s ease-out)
            ov.style.transition = 'none';
            if (navH) ov.style.bottom = navH + 'px';
            void ov.offsetHeight;
            ov.style.transition = 'bottom 0.22s ease-out';
            bottomNavOffset = 0;
            bottomNavLastScroll = 0;
            activeNavGapSyncEl = ov;
            attachTaskbarScrollHandler(ov.querySelector('.overflow-y-auto'), ov);
            if (navBackdropEl) navBackdropEl.style.display = 'block';
          } else if (kind === 'notifications' && window.innerWidth < 1100) {
            // The page runs full height and the nav floats on top of it, with no bar behind the pills
            activeNavGapSyncEl = null;
            ov.style.transition = 'none';
            ov.style.bottom = '0';
            if (navBackdropEl) navBackdropEl.style.display = 'none';
          } else {
            activeNavGapSyncEl = null;
            if (ov.style.transition === 'bottom 0.22s ease-out') ov.style.transition = '';
            if (navBackdropEl) navBackdropEl.style.display = 'none';
          }

          if (overlayBackKinds.includes(kind) && !overlayHistoryPushed) {
            history.pushState({ stitchOverlay: kind }, '');
            overlayHistoryPushed = true;
          }
        }
        // Desktop top-strip buttons (bell, New, profile) opened while another page is showing: they open on
        // top of it, and the back arrow returns to that page instead of dropping to the tab underneath
        let dtopReturnKind = null, dtopViaKind = null;
        const DTOP_NO_RETURN_KINDS = ['notifications', 'create', 'createMenu', 'myFullProfile', 'call', 'addToCall', 'incomingCall', 'incomingLectureCall', 'lectureCall', 'conversation', 'aiClass', 'examTake'];
        function dtopOpenFromHere(via, go){
          // The top strip is switched off only while a test is being taken
          if (typeof examFocusActive !== 'undefined' && examFocusActive) return;
          const ov = document.getElementById('overlay');
          const open = ov && !ov.classList.contains('hidden') && currentOverlayKind && !DTOP_NO_RETURN_KINDS.includes(currentOverlayKind);
          dtopReturnKind = open ? currentOverlayKind : null;
          dtopViaKind = open ? via : null;
          go();
        }
        function dtopProfileClick(){
          if (typeof examFocusActive !== 'undefined' && examFocusActive) return;
          const ov = document.getElementById('overlay');
          const open = ov && !ov.classList.contains('hidden') && currentOverlayKind && !DTOP_NO_RETURN_KINDS.includes(currentOverlayKind);
          // Opens your profile on top of whatever page you are on; the back arrow returns to that page
          if (typeof currentTab !== 'undefined' && currentTab === 4 && !open) { switchTab(4); return; }
          dtopOpenFromHere('myFullProfile', function(){ openOverlay('myFullProfile'); });
        }
        function closeOverlay(fromPopState){
          if (typeof courseQuizLeaveGuard === 'function' && courseQuizLeaveGuard(function(){ closeOverlay(false); }, fromPopState)) return;
          try { if (typeof storyListenStop === 'function') storyListenStop(); } catch (e) {}
          try { if (typeof closeEmojiPicker === 'function' && currentOverlayKind === 'create') closeEmojiPicker(); } catch (e) {}
          if (dtopReturnKind && currentOverlayKind === dtopViaKind) {
            const back = dtopReturnKind;
            dtopReturnKind = null; dtopViaKind = null;
            if (fromPopState) overlayHistoryPushed = false;
            openOverlay(back);
            return;
          }
          dtopReturnKind = null; dtopViaKind = null;
          try { const _ovEl = document.getElementById('overlay'); if (_ovEl) _ovEl.classList.remove('kb-fill'); } catch (e) {}
          if (currentOverlayKind === 'examTake' && typeof examStage !== 'undefined' && examStage === 'take'
              && typeof examTest !== 'undefined' && examTest && typeof finishExam === 'function') {
            finishExam(true);
            if (typeof renderExamTake === 'function') renderExamTake();
            return;
          }
          const wasConversation = currentOverlayKind === 'conversation';
          const wasAIClass = currentOverlayKind === 'aiClass';
          if (typeof STITCH_PAGE_TITLES !== 'undefined' && STITCH_PAGE_TITLES[currentOverlayKind]) resetStitchPageTitle();
          pauseAllOverlayMedia();
          if (typeof stopMeetingJoinPreview === 'function') stopMeetingJoinPreview();
          currentOverlayKind = null;
          overlayReturnTo = null;
          courseNavStack = []; courseNavCur = null;
          try { notifSelected.clear(); window.__notifSelectMode = false; notifMenuOpen = false; notifGroupOpenKey = null; } catch (e) {}
          updateUtilityNavActive();
          if (typeof updateClassroomNav === 'function') updateClassroomNav();
          // Guarded: closeOverlay() is the generic "close whatever's open" handler used by many
          // unrelated screens' back buttons
          if (typeof callMinimized === 'undefined' || !callMinimized) {
            clearCallTimers();
            stopCallLocalStream();
            teardownCallSignaling();
          }
          if (typeof lectureMinimized === 'undefined' || !lectureMinimized) {
            clearLectureTimer();
            stopLectureLocalStream();
          }
          try { if (typeof storyMenuOpen !== 'undefined') storyMenuOpen = false; document.querySelectorAll('[data-story-menu-sheet]').forEach(el => el.remove()); } catch (e) {}
          if (typeof stopGlimpsePlayback === 'function') stopGlimpsePlayback(); else clearStoryTimer();
          if (typeof stopChallengeScorePolling === 'function') stopChallengeScorePolling();
          const ov = document.getElementById('overlay');
          if (ov) { ov.classList.add('hidden'); ov.classList.remove('share-sheet-open'); ov.removeAttribute('data-kind'); ov.innerHTML=''; ov.style.top = OVERLAY_TOP; ov.style.bottom = '0'; ov.style.paddingTop = ''; ov.style.transition = ''; ov.style.background = ''; }
          activeNavGapSyncEl = null;
          const navBackdropElClose = document.getElementById('nav-bottom-backdrop');
          if (navBackdropElClose) navBackdropElClose.style.display = 'none';
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) { appShellEl.classList.remove('messaging-split'); appShellEl.classList.remove('call-fullscreen'); appShellEl.classList.remove('rp-page-hidden'); }
          restoreRightPanelAfterCall();
          if (typeof restoreRightPanelAfterChat === 'function') restoreRightPanelAfterChat();
          examFocusExit();
          clearQuizBackground();
          if (typeof stopQuizMusic === 'function') stopQuizMusic();
          resetBottomNav();
          setNotebookNavLabel('Notebook');
          const isClassroomTab = currentTab === 2;
          const bottomNavEl = document.getElementById('bottom-nav');
          const classroomNavEl = document.getElementById('classroom-nav');
          if (bottomNavEl) bottomNavEl.style.display = '';
          if (classroomNavEl) classroomNavEl.style.display = 'none';
          if (overlayHistoryPushed) {
            overlayHistoryPushed = false;
            if (!fromPopState) {
              // popModalBackHandler (above) already sets this flag before its own history.back() so the
              // resulting async popstate event doesn't get treated as a real back-press
              suppressNextPopstate = true;
              history.back();
              // If no popstate ever arrives the flag would stay set and swallow the next real back-press
              // (or misfire a navigation)
              setTimeout(() => { suppressNextPopstate = false; }, 600);
            }
          }
          // Closing a page re-draws the Workspace underneath without replaying its slide-in (that
          // replay looked like the whole app blinking)
          if (currentTab === 2) { window.__studyNoSlide = true; try { renderStudy(); } finally { window.__studyNoSlide = false; } }
          if (currentTab === 0 && typeof setupFeedVideoAutoplay === 'function') {
            const feedListEl = document.getElementById('feed-list');
            if (feedListEl) setupFeedVideoAutoplay(feedListEl);
          }
          if (currentTab === 3) applyDefaultRightPanel(3);
          // A minimized class call swaps between its inline panel (inside the class) and the
          // floating card (everywhere else)
          if (typeof scheduleLectureBannerSync === 'function') scheduleLectureBannerSync();
          if (wasConversation && typeof leaveConvoTypingChannel === 'function') leaveConvoTypingChannel();
          if (wasConversation && typeof activeConvoId !== 'undefined') activeConvoId = null;
          if (wasConversation && typeof convoInputFocused !== 'undefined') convoInputFocused = false;
          // Stepping out of a conversation used to leave whatever inbox-list HTML happened to be
          // sitting in the DOM from before the chat was opened
          if (wasConversation && currentTab === 3 && typeof renderInboxTab === 'function') renderInboxTab();
          if (wasAIClass && typeof archiveCurrentAIChat === 'function') archiveCurrentAIChat();
          if (wasAIClass && typeof aiChatInputFocused !== 'undefined') aiChatInputFocused = false;
        }

        // ---- Phone back on the main tabs ----
        // Profile, Messaging, Career and Workspace each add one history entry when you land on them from
        // the feed, so the phone back button returns to the feed instead of closing the app.
        let tabHistoryPushed = false, pendingTabPush = false, pendingTabPop = false;
        function tabHistoryFlushPending(){
          if (pendingTabPop) {
            pendingTabPop = false;
            if (tabHistoryPushed) {
              tabHistoryPushed = false;
              suppressNextPopstate = true;
              try { history.back(); } catch (e) { suppressNextPopstate = false; }
              setTimeout(() => { suppressNextPopstate = false; }, 600);
            }
            return;
          }
          if (pendingTabPush) {
            pendingTabPush = false;
            if (!tabHistoryPushed && typeof currentTab !== 'undefined' && currentTab !== 0) {
              try { history.pushState({ stitchTab: currentTab }, ''); tabHistoryPushed = true; } catch (e) {}
            }
          }
        }
        function tabHistorySync(n, fromPopState){
          if (fromPopState) return;
          // closeOverlay (run by switchTab) may still be waiting on its own history.back():
          // wait for that popstate before touching history again
          const waiting = suppressNextPopstate;
          if (n === 0) {
            if (!tabHistoryPushed) { pendingTabPush = false; return; }
            if (waiting) { pendingTabPop = true; pendingTabPush = false; setTimeout(tabHistoryFlushPending, 700); return; }
            pendingTabPop = true; tabHistoryFlushPending();
            return;
          }
          if (tabHistoryPushed) return;
          if (waiting) { pendingTabPush = true; setTimeout(tabHistoryFlushPending, 700); return; }
          pendingTabPush = true; tabHistoryFlushPending();
        }

        window.addEventListener('popstate', function(ev){
          // A live file closing with its X steps history back by itself: that step must not close the chat under it
          if (window.__lwSwallowPop) { window.__lwSwallowPop = false; return; }
          try { if (window.__wsPop && window.__wsPop(ev)) return; } catch (wsErr) {}
          if (suppressNextPopstate) { suppressNextPopstate = false; tabHistoryFlushPending(); return; }
          if (modalBackStack.length) {
            const closeFn = modalBackStack[modalBackStack.length - 1];
            if (closeFn) closeFn(true);
            return;
          }
          const ov = document.getElementById('overlay');
          if (ov && !ov.classList.contains('hidden')) {
            // Phones: back on an info page (a person, a collaboration, Logoligi) returns to the chat, not out of it
            if (currentOverlayKind === 'conversation' && window.innerWidth < 1100 && ov.querySelector('.mg-cphead')) { closeConvoProfile(); try { history.pushState({ stitchOverlay: 1 }, ''); } catch (e) {} return; }
            const backAction = overlayBackAction[currentOverlayKind];
            if (backAction) { backAction(true); return; }
            closeOverlay(true);
            return;
          }
          // No page open on top: back from Profile / Messaging / Career / Workspace goes to the feed
          if (tabHistoryPushed) {
            tabHistoryPushed = false;
            // Phones: Courses opens from Opportunities, so back returns there first, then to the feed
            if (typeof currentTab !== 'undefined' && currentTab === 2 && window.innerWidth < 1100) {
              switchTab(1, true);
              try { history.pushState({ stitchTab: 1 }, ''); tabHistoryPushed = true; } catch (e) {}
              return;
            }
            if (typeof currentTab !== 'undefined' && currentTab !== 0) switchTab(0, true);
          }
        });

        // ---- Auto-growing text boxes: any <textarea data-autogrow> expands to fit what is typed
        // ----
        function autoGrowTextarea(el){
          if (!el || !el.isConnected) return;
          let sp = null, p = el.parentElement;
          while (p && p !== document.body) {
            const oy = getComputedStyle(p).overflowY;
            if (oy === 'auto' || oy === 'scroll') { sp = p; break; }
            p = p.parentElement;
          }
          const keepTop = sp ? sp.scrollTop : 0;
          el.style.height = 'auto';
          const sh = el.scrollHeight;
          if (!sh) { el.style.height = ''; return; }
          el.style.height = (sh + (el.offsetHeight - el.clientHeight)) + 'px';
          if (sp) sp.scrollTop = keepTop;
        }
        document.addEventListener('input', function(e){
          const t = e.target;
          if (t && t.matches && t.matches('textarea[data-autogrow]')) autoGrowTextarea(t);
        }, true);
        new MutationObserver(function(muts){
          const found = [];
          muts.forEach(m => m.addedNodes.forEach(n => {
            if (n.nodeType !== 1) return;
            if (n.matches && n.matches('textarea[data-autogrow]')) found.push(n);
            if (n.querySelectorAll) n.querySelectorAll('textarea[data-autogrow]').forEach(t => found.push(t));
          }));
          if (!found.length) return;
          found.forEach(autoGrowTextarea);
          requestAnimationFrame(() => found.forEach(autoGrowTextarea));
        }).observe(document.body, { childList: true, subtree: true });

        // ---- Overlay/menu header helpers ----
        function overlayHeader(title, extraTopPad, backAction, icon, opts){
          opts = opts || {};
          const padStyle = ` style="padding-top:${extraTopPad || '20px'};"`;
          const titleSize = opts.titleSize || 'text-lg';
          const titleClass = opts.titleClass ? (' ' + opts.titleClass) : '';
          const pbClass = opts.pb ? '' : ' pb-3';
          const pbStyle = opts.pb ? ` style="padding-bottom:${opts.pb};"` : '';
          // Back-only headers are always left-aligned (opts.right / opts.center are ignored)
          // Desktop: opts.deskCrumb ([[label, onclickOrNull], ...], last item = current page) swaps the back arrow
          // for the same breadcrumb header the Workspace and Courses pages use
          const deskCrumbHTML = (opts.deskCrumb && opts.deskCrumb.length) ? `
            <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb">${opts.deskCrumb.map((c, i) => (i === opts.deskCrumb.length - 1 || !c[1]) ? `<b>${c[0]}</b>` : `<button type="button" onclick="${c[1]}">${c[0]}</button>`).join('<i>|</i>')}</div></div>` : '';
          return `${deskCrumbHTML}
            <div class="flex-shrink-0 w-full ov-sticky-head${opts.deskCrumb ? ' ov-has-dcrumb' : ''}${opts.deskBig ? ' ov-desk-big' : ''}"${padStyle}${opts.hideOnScroll ? ' data-hos="1"' : (opts.hideOnScroll === false ? ' data-hos-off="1"' : '')}>
              <div class="max-w-2xl mx-auto px-5${pbClass} flex items-center gap-4"${pbStyle}>
                <button onclick="${backAction || 'overlayGoBack()'}"${opts.close ? ' aria-label="Close" class="ov-x"' : ''}>${gradIcon(opts.close ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>' : IconBold(icon || 'back','w-5 h-5'))}</button>
                <div class="font-semibold ${titleSize} font-display grad-text${titleClass}">${title}</div>
              </div>
            </div>`;
        }

        // Wizard top bar (Post an opportunity, Create a course): floating circle back button with the
        // progress bar filling the row beside it. No page title, no Workspace label, no bell.
        function wizTopHTML(backAction, step, total){
          const segs = Array.from({ length: total }, (_, i) => `<i style="flex:1;height:2px;border-radius:9px;background:${(i + 1) <= step ? `linear-gradient(90deg, ${NAVY}, ${ROYAL})` : 'rgba(120,130,150,0.30)'};"></i>`).join('');
          return `
            <div class="wiz-top w-full">
              <div class="max-w-2xl mx-auto px-5 flex items-center" style="gap:14px;">
                <button onclick="${backAction}" class="wiz-back no-circ" aria-label="Back">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <div class="wiz-bars" style="flex:1;display:flex;gap:5px;">${segs}</div>
              </div>
            </div>`;
        }

        function plainOverlayHeader(title){
          return `
            <div class="w-full px-5 pb-3" style="padding-top:var(--top-safe-pad);">
              <button onclick="closeOverlay()" class="no-circ flex items-center gap-1.5 font-semibold text-sm mb-3 grad-text">
                ${gradIcon(IconBold('back','w-5 h-5'))} Back
              </button>
              <h1 class="text-2xl font-bold font-display grad-text">${title}</h1>
            </div>`;
        }

        function attachMenuScrollCloser(scrollEl, menuOpen, toggleFnOrName){
          if (!menuOpen || !scrollEl) return;
          const anchor = scrollEl.scrollTop;
          let armed = false;
          setTimeout(() => { armed = true; }, 300);
          const onScroll = () => {
            if (armed && Math.abs(scrollEl.scrollTop - anchor) > 4) {
              scrollEl.removeEventListener('scroll', onScroll);
              if (typeof toggleFnOrName === 'function') toggleFnOrName();
              else if (typeof toggleFnOrName === 'string') window[toggleFnOrName]();
            }
          };
          scrollEl.addEventListener('scroll', onScroll, { passive: true });
        }

        // Classroom three-dash menus: a sheet that slides up from the bottom (same look as the
        // post menu on the main pages)
        function classMenuSheetHTML(toggleFnName, rows){
          const rowHtml = rows.map(r => `
            <button onclick="${r.onclick}" class="w-full flex items-center gap-4 px-6 py-4 text-left text-base font-semibold ${r.cls || 'text-gray-800'}${(r.cls && /text-red/.test(r.cls)) ? ' sheet-row-red' : ''}" style="background:transparent;${(r.cls && /text-red/.test(r.cls)) ? 'width:calc(100% - 48px);margin:6px 24px 0;padding-left:0;padding-right:0;border-top:1px solid rgba(128,128,128,0.15);' : ''}">
              ${sheetRowIconSpan(r.icon)}
              <span style="font-family:'Montserrat',system-ui,sans-serif;font-weight:500;font-size:15px;">${r.label}</span>
            </button>`).join('');
          return `
            <div onclick="${toggleFnName}()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div class="bg-white" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;padding:10px 0 calc(18px + env(safe-area-inset-bottom,0px));animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);max-width:640px;margin:0 auto;">
              <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 10px;"></div>
              ${rowHtml}
            </div>`;
        }

        // One or two actions sit in the page header as icons instead of behind a menu. list: [[icon, label, onclick], ...]
        const HDR_ICON_PATHS = {
          edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
          trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
          help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4.9c0 1.9-2.7 2.4-2.7 4M12 17.2h.01"/>',
          paste: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v3H9zM9 11h6M9 15h4"/>',
          share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
          wallet: '<path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5a2 2 0 0 1-2-2V6"/><path d="M20.5 12H17a2 2 0 0 0 0 4h3.5"/>'
        };
        function hdrIcon(name, size){ return `<svg viewBox="0 0 24 24" width="${size || 23}" height="${size || 23}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HDR_ICON_PATHS[name] || ''}</svg>`; }
        function hdrIconsHTML(list){
          return `<span class="hdr-icons">${list.map(x => `<button type="button" onclick="${x[2]}" aria-label="${x[1]}" title="${x[1]}">${hdrIcon(x[0])}</button>`).join('')}</span>`;
        }
        function menuOverlayHeader(title, menuOpen, toggleFnName, dropdownHtml, opts){
          opts = opts || {};
          const backFnName = opts.backFn || 'closeOverlay';
          const backBtn = opts.hideBack ? '' : `<button onclick="${backFnName}()" class="hdr-circ"${opts.deskBack ? ' aria-label="Back"' : ''}>${gradIcon(IconBold('back','w-5 h-5'))}</button>`;
          const menuIconName = opts.menuIcon || (opts.dotsMenuIcon ? 'dots' : (opts.shortDashes === false ? 'dashes' : 'menuDrop'));
          const menuIconSize = opts.shortDashes === false ? 'w-5 h-5' : 'w-6 h-6';
          const menuIcon = opts.boldMenuIcon ? IconBold(menuIconName,menuIconSize) : Icon(menuIconName,menuIconSize);
          const menuBtnClass = `hdr-circ${opts.hideMenuOnDesktop ? ' notif-header-menu-btn' : ''}`;
          const menuBtnStyle = opts.deskBack ? ' style="margin-left:auto;"' : '';
          // deskDashes: the round drop icon on phones, three dashes on desktop (swapped by CSS)
          const menuIconHTML = opts.deskDashes
            ? `<span class="mh-ico-m">${gradIcon(menuIcon)}</span><span class="mh-ico-d">${gradIcon(Icon('dashes','w-5 h-5'))}</span>`
            : (opts.flipMenuIcon ? `<span style="display:flex;transform:scaleX(-1);">${gradIcon(menuIcon)}</span>` : gradIcon(menuIcon));
          const menuBtn = `${opts.beforeMenu || ''}<button onclick="${toggleFnName}()" class="${menuBtnClass}"${menuBtnStyle}>${menuIconHTML}</button>`;
          const titleSize = opts.titleSize || 'text-base';
          const titleClass = opts.titleRight
            ? `${titleSize} font-bold font-display grad-text truncate`
            : opts.titleLeft
            ? `${titleSize} font-bold font-display grad-text truncate${opts.menuLeft ? ' text-right' : ''}`
            : `${titleSize} font-bold font-display grad-text truncate`;
          // Title sits right after the back arrow and is left aligned (like Downloads / WhatsApp Archived); the menu stays at the far right
          const titleFlex = !opts.titleRight && !opts.menuLeft;
          const titleMaxWidth = titleFlex
            ? `none;flex:1 1 0;min-width:0;margin:0 12px 0 ${opts.hideBack ? 0 : 12}px;text-align:left`
            : ((opts.titleLeft ? '80%' : '60%') + (opts.titleRight ? ';margin-left:auto;margin-right:12px;text-align:right' : ''));
          const rowChildren = opts.menuLeft
            ? `${menuBtn}<h1 class="${titleClass}" style="max-width:${titleMaxWidth};">${title}</h1>`
            : `${backBtn}<h1 class="${titleClass}" style="max-width:${titleMaxWidth};">${title}</h1>${(opts.icons && window.innerWidth < 1100) ? hdrIconsHTML(opts.icons) : menuBtn}`;
          const deskCrumbM = (opts.deskCrumb && opts.deskCrumb.length) ? `
            <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr" style="position:relative;"><div class="ws-crumb">${opts.deskCrumb.map((c, i) => (i === opts.deskCrumb.length - 1 || !c[1]) ? `<b>${c[0]}</b>` : `<button type="button" onclick="${c[1]}">${c[0]}</button>`).join('<i>|</i>')}</div>${opts.hideMenuOnDesktop ? '' : `<span class="ov-crumb-menu" style="margin-left:auto;display:flex;">${menuBtn}</span>${menuOpen ? `<div onclick="${toggleFnName}()" onwheel="${toggleFnName}()" class="fixed inset-0 z-10"></div>${dropdownHtml || placeholderDropdownMenu(toggleFnName)}` : ''}`}</div>` : '';
          return `${deskCrumbM}
            <div class="w-full px-5 pb-3 relative${opts.deskBig ? ' ov-desk-big-m' : ''}${opts.notifHead ? ' ov-notif-head' : ''}${opts.deskCrumb ? ' ov-has-dcrumb-m' : ''}" style="padding-top:var(--top-safe-pad);"${opts.notifHead ? ' data-hos="1"' : ''}>
              <div class="flex items-center justify-between">
                ${rowChildren}
              </div>
              ${menuOpen ? `<div onclick="${toggleFnName}()" onwheel="${toggleFnName}()" ontouchmove="${toggleFnName}()" class="fixed inset-0 z-10"></div>${dropdownHtml || placeholderDropdownMenu(toggleFnName)}` : ''}
            </div>`;
        }

        // ---- Join/Create class forms ----
        function classDetailMenuDropdown(isTeacher){
          const rows = [
            { onclick: "toggleClassDetailMenu(); openOverlayFrom('classDetail', 'classNotifications')", icon: 'bell', label: 'Notifications' },
            { onclick: "toggleClassDetailMenu(); classDetailSwitchTab('people')", icon: 'users', label: 'People' },
            { onclick: "toggleClassDetailMenu(); openClassMessages()", icon: 'comment', label: 'Messages' + (typeof classMsgUnreadTotal === 'function' && classMsgUnreadTotal() ? ' (' + classMsgUnreadTotal() + ')' : '') },
            isTeacher
              ? { onclick: "toggleClassDetailMenu(); classDetailSwitchTab('profile')", icon: 'chart', label: 'Space profile' }
              : { onclick: "toggleClassDetailMenu(); classDetailSwitchTab('report')", icon: 'doc', label: 'My space report' }
          ];
          if (isTeacher) {
            rows.push({ onclick: 'toggleClassDetailMenu(); openEditClass()', icon: 'edit', label: 'Edit space' });
            rows.push({ onclick: 'toggleClassDetailMenu(); confirmDeleteCurrentClass()', icon: 'trash', label: 'Delete space', cls: 'text-red-500' });
          } else {
            rows.push({ onclick: 'toggleClassDetailMenu(); confirmLeaveCurrentClass()', icon: 'back', label: 'Leave space', cls: 'text-red-500' });
          }
          return classMenuSheetHTML('toggleClassDetailMenu', rows);
        }
        function classDetailHeaderHTML(title, isTeacher){
          return `
            <div class="w-full px-5 relative" style="padding-top:var(--top-safe-pad);padding-bottom:calc(0.75rem + 10px);">
              <div class="flex items-center justify-between">
                <button onclick="if(window.wsConfirmExitSpace){wsConfirmExitSpace()}else{openLeaveClassModal(function(){closeOverlay();switchTab(3)}, 'Leave this space?', 'Leave this space? You can join anytime from Messages.')}" title="Leave space" class="hdr-circ">${gradIcon(IconBold('back','w-5 h-5'))}</button>
                <h1 class="nm-wrap nm-left text-base font-bold font-display" style="flex:1 1 0;min-width:0;margin:0 12px;text-align:left;"><span class="nm-inner grad-text">${escapeHtml(title)}</span></h1>
                <button onclick="toggleClassDetailMenu()" class="hdr-circ">${gradIcon(Icon('menuDrop','w-6 h-6'))}</button>
              </div>
              ${classDetailMenuOpen ? classDetailMenuDropdown(isTeacher) : ''}
            </div>`;
        }

        function placeholderDropdownMenu(toggleFnName){
          if (toggleFnName && window.innerWidth < 1100) {
            return classMenuSheetHTML(toggleFnName, [{ onclick: `${toggleFnName}()`, icon: '', label: 'More options coming soon', cls: 'text-gray-400' }]);
          }
          return `
            <div class="absolute w-52 bg-white rounded-2xl border border-gray-100 py-2 z-20 menu-dropdown-inset" style="right:1.25rem;top:3.5rem;">
              <div class="px-4 py-2.5 text-sm text-gray-400 menu-item-pill">More options coming soon</div>
            </div>`;
        }

        function joinClassDropdownMenu(){
          return classMenuSheetHTML('toggleJoinClassMenu', [
            { onclick: 'pasteJoinClassCode()', icon: 'clip', label: 'Paste code from clipboard' },
            { onclick: 'showJoinClassHelp()', icon: 'help', label: 'How do I get a space code?' }
          ]);
        }

        function createClassDropdownMenu(){
          return classMenuSheetHTML('toggleCreateClassMenu', [
            { onclick: 'resetCreateClassForm()', icon: 'trash', label: 'Clear form', cls: 'text-red-500' },
            { onclick: 'showCreateClassHelp()', icon: 'help', label: 'What do these fields mean?' }
          ]);
        }

        async function pasteJoinClassCode(){
          if (joinClassMenuOpen) toggleJoinClassMenu();
          const input = document.getElementById('join-code-input');
          try {
            const text = await navigator.clipboard.readText();
            if (input && text) input.value = text.trim().toUpperCase();
            if (!text) openAppAlertModal('Your clipboard is empty. Copy a space code first, then try again.');
          } catch (e) {
            openAppAlertModal("Couldn't read your clipboard. You may need to allow clipboard access, or just type the code in manually.");
          }
        }

        function showJoinClassHelp(){
          if (joinClassMenuOpen) toggleJoinClassMenu();
          openAppAlertModal('Ask a moderator or a fellow member already in the space for the space code. It\'s usually 6-8 letters or numbers, shown at the top of the space in their app.');
        }

        function askResetCreateClassForm(){ openAppConfirmModal('Clear this form?', 'Everything you typed here will be removed.', 'Clear', resetCreateClassForm); }
        function resetCreateClassForm(){
          if (createClassMenuOpen) toggleCreateClassMenu();
          const ids = ['create-name-input','create-section-input','create-subject-input','create-description-input'];
          ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        }

        function showCreateClassHelp(){
          if (createClassMenuOpen) toggleCreateClassMenu();
          openAppAlertModal('Space Name: what members will see (required).\nSection: an optional label like "Section B" if you teach more than one group.\nSubject: an optional label like "Biology" to help members find the space.');
        }

        let selectedMediaItems = [];
        let selectedMediaHtml = null;
        let selectedMediaType = null;
        let selectedMediaFile = null;
        let selectedMediaPreviewHtml = null;

        // ---- Create Post: media selection + preview ----
        function syncSelectedMediaMirror(){
          const first = selectedMediaItems[0] || null;
          selectedMediaFile = first ? first.file : null;
          selectedMediaType = first ? first.type : null;
          selectedMediaHtml = first ? mediaItemFullHtml(first) : null;
          selectedMediaPreviewHtml = first ? mediaItemFullHtml(first) : null;
        }

        function mediaItemFullHtml(item){
          return item.type === 'video'
            ? simplePostVideoHtml(item.url)
            : `<img alt="Image" src="${item.url}" class="w-full h-auto">`;
        }

        let composeTaggedUsers = [];
        let composeCaptionDraft = '';
        let tagPickerSearchQuery = '';

        // ---- Story composer: headline, main word, and a story built from blocks ----
        // A block is either a paragraph ({t:'p', text}) or a picture / video ({t:'m', item, cap}).
        // selectedMediaItems stays the list of picked files (the crop editor and camera work on it);
        // composeBlocks only decides where each one sits among the paragraphs.
        const COMPOSE_HEADLINE_MAX = 120;
        const COMPOSE_MAINWORD_MAX = 120;
        const COMPOSE_HASHTAGS_MAX = 10;
        // "#campus #exams, sports" -> ['campus','exams','sports'] (letters, numbers and _ only, no repeats)
        function composeTagsFromText(str){
          const out = [];
          String(str || '').split(/[\s,;#]+/).forEach(w => {
            const t = w.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30);
            if (t && out.indexOf(t) === -1 && out.length < COMPOSE_HASHTAGS_MAX) out.push(t);
          });
          return out;
        }
        let composeHeadline = '';
        let composeMainWord = '';
        let composeType = '';
        let composeSub = '';
        let composeBlocks = [];
        let composeActiveIdx = -1;
        let composeInsertAfter = null;
        // When set, the composer is editing this existing post (Save instead of Post)
        let composeEditId = null;

        function composeResetStory(){
          composeEditId = null;
          composeHeadline = '';
          composeMainWord = '';
          composeType = '';
          composeSub = '';
          composeBlocks = [{ t: 'p', text: '' }];
          composeActiveIdx = -1;
          composeInsertAfter = null;
          composeCaret = null;
        }

        // Minimums so a story never lands in the feed looking empty: a real headline, a few
        // lines of story text, and at least one picture or video
        const COMPOSE_HEADLINE_MIN = 20;
        const COMPOSE_STORY_MIN = 80;
        const COMPOSE_MEDIA_MIN = 1;

        function composeStats(){
          const headline = composeHeadline.replace(/\s+/g, ' ').trim().length;
          const story = composeBlocks.reduce((n, b) => n + (b.t === 'p' ? String(b.text || '').replace(/\s+/g, ' ').trim().length : 0), 0);
          return { headline, story, media: selectedMediaItems.length };
        }

        function composeReady(){
          const st = composeStats();
          return !!composeType && st.headline >= COMPOSE_HEADLINE_MIN && st.story >= COMPOSE_STORY_MIN && st.media >= COMPOSE_MEDIA_MIN;
        }

        // Live checklist under the story: each line ticks off as the minimum is met
        function composeReqsHTML(){
          const st = composeStats();
          const row = (ok, text) => `<div class="cs-req${ok ? ' ok' : ''}" style="display:flex;align-items:center;gap:8px;font-size:12.5px;line-height:1.5;color:${ok ? '#16a34a' : '#6b7280'};"><span aria-hidden="true" style="width:16px;height:16px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;">${ok ? '<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>' : '<svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"8\"/></svg>'}</span><span>${text}</span></div>`;
          const hl = st.headline >= COMPOSE_HEADLINE_MIN ? 'Headline is good' : `Headline: ${COMPOSE_HEADLINE_MIN - st.headline} more character${COMPOSE_HEADLINE_MIN - st.headline === 1 ? '' : 's'} (${COMPOSE_HEADLINE_MIN} minimum)`;
          const bd = st.story >= COMPOSE_STORY_MIN ? 'Story has enough text' : `Story: ${COMPOSE_STORY_MIN - st.story} more character${COMPOSE_STORY_MIN - st.story === 1 ? '' : 's'} (${COMPOSE_STORY_MIN} minimum)`;
          const md = st.media >= COMPOSE_MEDIA_MIN ? 'Photo or video added' : 'Add at least one photo or video';
          const ty = composeType ? ('Type: ' + composeTypeSummary()) : 'Pick what you are posting (News, Academic, Research...)';
          return row(!!composeType, ty) + row(st.headline >= COMPOSE_HEADLINE_MIN, hl) + row(st.story >= COMPOSE_STORY_MIN, bd) + row(st.media >= COMPOSE_MEDIA_MIN, md);
        }

        // Keeps the block list in step with the picked files: removed files drop out, newly picked
        // ones land right after the block you were on (or at the end)
        // Where the cursor last was in the story, so a picture can go in at that exact place
        let composeCaret = null;
        function composeKeepCaret(ta){
          const b = composeBlocks[Number(ta.getAttribute('data-bi'))];
          if (b && b.t === 'p') composeCaret = { b, pos: ta.selectionEnd };
        }
        // Cuts a text at the cursor without breaking a sentence: the cut moves to the end of the
        // sentence (or line) the cursor is in. Returns [before, gap, after]
        function composeCutText(text, pos){
          const s = String(text || '');
          pos = Math.max(0, Math.min(pos, s.length));
          if (s.slice(0, pos).trim() && !/\n\s*$/.test(s.slice(0, pos)) && !/[.!?]["'\u2019\u201d)\]]*\s*$/.test(s.slice(0, pos))) {
            const m = /[.!?]["'\u2019\u201d)\]]*(?=\s|$)|\n/.exec(s.slice(pos));
            pos = m ? pos + m.index + (m[0] === '\n' ? 0 : m[0].length) : s.length;
          }
          const a = s.slice(0, pos), z = s.slice(pos);
          const left = a.replace(/\s+$/, ''), right = z.replace(/^\s+/, '');
          return [left, a.slice(left.length) + z.slice(0, z.length - right.length), right];
        }

        function composeSyncBlocks(){
          // Text that was cut to make room for a picture joins up again when that picture is removed
          for (let i = composeBlocks.length - 1; i >= 0; i--) {
            const b = composeBlocks[i];
            if (b.t !== 'm' || selectedMediaItems.indexOf(b.item) !== -1) continue;
            composeBlocks.splice(i, 1);
            const p = composeBlocks[i - 1], n = composeBlocks[i];
            if (b.cut != null && p && n && p.t === 'p' && n.t === 'p') {
              p.text = [p.text, n.text].filter(x => String(x || '').trim()).join(b.cut || '\n\n');
              composeBlocks.splice(i, 1);
              composeActiveIdx = i - 1;
            }
          }
          const have = new Set(composeBlocks.filter(b => b.t === 'm').map(b => b.item));
          const fresh = selectedMediaItems.filter(it => !have.has(it));
          if (fresh.length) {
            let at = (composeInsertAfter == null || composeInsertAfter >= composeBlocks.length) ? composeBlocks.length : composeInsertAfter + 1;
            let cut = null;
            const on = composeBlocks[at - 1];
            if (on && on.t === 'p' && composeCaret && composeCaret.b === on && String(on.text || '').trim()) {
              const c = composeCutText(on.text, composeCaret.pos);
              if (!c[0]) at -= 1;                 // cursor at the very start: the picture goes above the text
              else if (c[2]) { on.text = c[0]; cut = c[1]; composeBlocks.splice(at, 0, { t: 'p', text: c[2] }); }
            }
            composeBlocks.splice(at, 0, ...fresh.map(it => ({ t: 'm', item: it, cap: '', cut })));
            composeActiveIdx = at + fresh.length - 1;
            composeCaret = null;
            // Always leave a line to carry on writing under the last picture
            if (composeActiveIdx === composeBlocks.length - 1 && composeStats().story) composeBlocks.push({ t: 'p', text: '' });
          }
          composeInsertAfter = null;
          if (!composeBlocks.length) composeBlocks.push({ t: 'p', text: '' });
          if (composeActiveIdx >= composeBlocks.length) composeActiveIdx = composeBlocks.length - 1;
        }

        const CS_UP_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
        const CS_DOWN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

        // Every box on the page is as tall as its text, also right after the page is redrawn
        function composeGrowAll(){
          document.querySelectorAll('#compose-blocks textarea.cs-para').forEach(composeGrowPara);
          const h = document.getElementById('compose-headline');
          if (h && typeof mrGrow === 'function') mrGrow(h);
        }
        window.addEventListener('resize', () => { if (document.getElementById('compose-headline')) requestAnimationFrame(composeGrowAll); });
        // A tap anywhere in the headline area starts typing there, not only right on the words
        document.addEventListener('click', e => {
          const c = e.target && e.target.closest && e.target.closest('#cs-hl-count');
          const h = c && document.getElementById('compose-headline');
          if (h) { h.focus(); try { h.setSelectionRange(h.value.length, h.value.length); } catch (x) {} }
        });

        function composeBlocksHTML(){
          requestAnimationFrame(composeGrowAll);
          const paraCount = composeBlocks.filter(b => b.t === 'p').length;
          const firstPara = composeBlocks.findIndex(b => b.t === 'p');
          return composeBlocks.map((b, i) => {
            if (b.t === 'p') {
              const ph = i === firstPara ? 'Start the story...' : 'Write the next paragraph...';
              return `
                <div class="cs-block cs-para-wrap">
                  <textarea class="cs-para" data-bi="${i}" rows="2" placeholder="${ph}" onfocus="composeFocusBlock(${i}); composeGrowPara(this)" oninput="onComposeBlockInput(this)" onkeyup="composeKeepCaret(this)" onclick="composeKeepCaret(this)" onselect="composeKeepCaret(this)" onblur="composeKeepCaret(this)">${escapeHtml(b.text || '')}</textarea>
                  ${paraCount > 1 ? `<button type="button" class="cs-para-x" onclick="composeRemoveBlock(${i})" aria-label="Remove paragraph">${IconBold('close','w-2.5 h-2.5')}</button>` : ''}
                </div>`;
            }
            const it = b.item;
            const idx = selectedMediaItems.indexOf(it);
            const media = it.type === 'video'
              ? `<video src="${it.url}" controls playsinline disablePictureInPicture controlsList="nodownload noplaybackrate nofullscreen noremoteplayback" class="cs-media-el"></video>`
              : `<img src="${it.url}" class="cs-media-el" alt="">`;
            return `
              <div class="cs-block cs-media" data-bi="${i}">
                <div class="cs-media-box">
                  ${media}
                  <div class="cs-ctl">
                    <button type="button" onclick="composeMoveBlock(${i}, -1)" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${CS_UP_SVG}</button>
                    <button type="button" onclick="composeMoveBlock(${i}, 1)" aria-label="Move down" ${i === composeBlocks.length - 1 ? 'disabled' : ''}>${CS_DOWN_SVG}</button>
                    <button type="button" onclick="composeRemoveBlock(${i})" aria-label="Remove">${IconBold('close','w-3.5 h-3.5')}</button>
                  </div>
                  ${(it.type === 'image' && !it.existing) ? `<button type="button" class="cs-crop" onclick="event.stopPropagation(); editSelectedPhoto(${idx})">Edit crop</button>` : ''}
                </div>
                <input type="text" class="cs-cap" maxlength="140" placeholder="Add a caption" value="${escapeHtml(b.cap || '')}" onfocus="composeFocusBlock(${i})" oninput="composeCapInput(${i}, this.value)">
              </div>`;
          }).join('');
        }

        function createPostHTML(){
          composeSyncBlocks();
          const ready = composeReady();
          return `
            ${overlayHeader(composeEditId ? 'Edit post' : 'New post', '20px', null, null, { hideOnScroll: true, deskCrumb: [['Feed', 'overlayGoBack()'], [composeEditId ? 'Edit post' : 'New post']] })}
            <div id="create-post-scroll" class="p-5 flex-1 overflow-y-auto no-scrollbar cs-root">
              <input type="file" id="media-input" accept="image/*,video/*" multiple class="hidden" onchange="handleMediaSelect(event)">
              <input type="file" id="media-camera-input" accept="image/*,video/*" capture="environment" class="hidden" onchange="handleMediaSelect(event)">
              <div id="compose-type-wrap">${composeTypePickerHTML()}</div>
              <div class="cs-lab" style="margin-top:18px;"><span>Headline</span><span id="cs-hl-count">${composeHeadline.length} / ${COMPOSE_HEADLINE_MAX}</span></div>
              <textarea id="compose-headline" class="cs-hl" rows="2" maxlength="${COMPOSE_HEADLINE_MAX}" placeholder="Write the headline" onkeydown="if(event.key==='Enter'){event.preventDefault();composeFocusFirstPara();}" oninput="onComposeHeadlineInput(this)">${escapeHtml(composeHeadline)}</textarea>
              <div class="cs-lab"><span>Hashtags</span><span class="cs-lab-r">optional · add as many as you like</span></div>
              <div class="cs-mw cs-mw-short">
                <input id="compose-mainword" type="text" maxlength="${COMPOSE_MAINWORD_MAX}" placeholder="#campus #exams #sports" value="${escapeHtml(composeMainWord)}" oninput="onComposeMainWordInput(this)" autocomplete="off">
              </div>
              <div class="cs-help">Put a space or comma between hashtags. Readers find your post when they search for them.</div>
              <div class="cs-lab" style="margin-top:18px;"><span>Story</span><span class="cs-lab-r">Photos sit where you add them</span></div>
              <div id="compose-blocks">${composeBlocksHTML()}</div>
              <div class="cs-add">
                <span class="cs-add-l">Add</span>
                <button type="button" class="cs-pill" onclick="composeAddParagraph()">Paragraph</button>
                <button type="button" class="cs-pill" onclick="composeAddMedia('image')">Photo</button>
                <button type="button" class="cs-pill" onclick="composeAddMedia('video')">Video</button>
              </div>
              <button type="button" id="compose-tag-row" onclick="openTagPeoplePicker()" class="w-full text-left" style="display:flex;align-items:center;gap:12px;background:#fff;border-radius:22px;padding:13px 16px;margin-top:18px;box-shadow:0 4px 18px rgba(15,23,42,0.08);border:1px solid rgba(0,0,0,0.04);">${composeTagRowInnerHTML()}</button>
              <div id="compose-reqs" style="margin-top:16px;padding:12px 14px;border-radius:14px;background:rgba(107,114,128,.08);">${composeReqsHTML()}</div>
            </div>
            <div id="create-post-footer" class="cp-float${ready ? ' is-ready' : ''}">
              <button id="post-submit-btn" onclick="submitPost()" class="pill-cta rounded-full font-semibold text-white" style="${postButtonStyle(true)}transition:transform .12s ease, opacity .15s ease;" ${ready ? '' : 'tabindex="-1"'}>${composeEditId ? 'Save' : 'Post'}</button>
            </div>`;
        }

        // ---- What are you posting? News, Academic writing, Research, Articles... (required) ----
        function composeTypeSummary(){
          const def = postTypeDef(composeType);
          if (!def) return '';
          const sub = composeSub && def.subs.find(x => x[0] === composeSub);
          return sub ? (def.label + ' \u00b7 ' + sub[1]) : def.label;
        }
        function composeTypePickerHTML(){
          const def = postTypeDef(composeType);
          const chip = (on, label, fn) => `<button type="button" class="cs-pill cs-type${on ? ' on' : ''}" onclick="${fn}">${escapeHtml(label)}</button>`;
          return `
            <div class="cs-lab"><span>What are you posting?</span><span class="cs-lab-r">required</span></div>
            <div class="cs-types">${NEWS_GROUPS.map(g => chip(newsGroupOf(composeType) === g[0], g[0] === 'article' ? 'Article' : g[1], `composePickType('${g[0]}')`)).join('')}</div>
            ${def ? `<div class="cs-help">${escapeHtml(def.hint)}</div>` : '<div class="cs-help">Pick one so people can find your post.</div>'}
            <div id="compose-type-suggest"></div>`;
        }
        function composeRenderTypePicker(){
          const el = document.getElementById('compose-type-wrap');
          if (el) el.innerHTML = composeTypePickerHTML();
          composeRefreshTypeSuggest();
          composeRefreshPostBtn();
        }
        function composePickType(key){
          if (newsGroupOf(composeType) === key) { composeType = ''; composeSub = ''; }
          else { composeType = key; composeSub = ''; }
          composeRenderTypePicker();
        }
        function composePickSub(sub){
          composeSub = (composeSub === sub) ? '' : sub;
          composeRenderTypePicker();
        }
        function composeUseSuggestion(){
          const sg = composeSuggestedType();
          if (!sg) return;
          composeType = newsGroupOf(sg.type); composeSub = '';
          composeRenderTypePicker();
        }
        function composeSuggestedType(){
          const text = composeHeadline + ' ' + composeBlocks.filter(b => b.t === 'p').map(b => b.text || '').join(' ');
          if (text.replace(/\s+/g, ' ').trim().length < 20) return null;
          return suggestPostType(text);
        }
        // "Looks like an Essay. Use it": only while nothing is picked yet
        function composeRefreshTypeSuggest(){
          const el = document.getElementById('compose-type-suggest');
          if (!el) return;
          const sg = composeType ? null : composeSuggestedType();
          if (!sg) { el.innerHTML = ''; return; }
          const g = NEWS_GROUPS.find(x => x[0] === newsGroupOf(sg.type));
          if (!g) { el.innerHTML = ''; return; }
          el.innerHTML = `<button type="button" class="cs-suggest" onclick="composeUseSuggestion()">Looks like ${g[0] === 'article' ? 'an article' : g[0] === 'news' ? 'news' : 'academic work'}. Tap to use it</button>`;
        }

        function composeRefreshPostBtn(){
          composeRefreshTypeSuggest();
          const btn = document.getElementById('post-submit-btn');
          const ready = composeReady();
          const reqs = document.getElementById('compose-reqs');
          if (reqs) reqs.innerHTML = composeReqsHTML();
          // The Post pill only floats in once there is a headline and a picture; until then it stays out of the way
          const foot = document.getElementById('create-post-footer');
          if (foot) foot.classList.toggle('is-ready', !!ready);
          if (btn) btn.tabIndex = ready ? 0 : -1;
          if (btn && btn.dataset.busy !== '1') btn.setAttribute('style', postButtonStyle(true) + 'transition:transform .12s ease, opacity .15s ease;');
        }

        function composeRerenderBlocks(){
          composeSyncBlocks();
          const el = document.getElementById('compose-blocks');
          if (el) {
            el.innerHTML = composeBlocksHTML();
            el.querySelectorAll('textarea.cs-para').forEach(composeGrowPara);
          }
          composeRefreshPostBtn();
        }

        function composeGrowPara(ta){
          if (!ta) return;
          ta.style.height = 'auto';
          ta.style.height = Math.max(64, ta.scrollHeight + 2) + 'px';
        }

        function composeFocusBlock(i){ composeActiveIdx = i; }

        function composeFocusFirstPara(){
          const ta = document.querySelector('#compose-blocks textarea.cs-para');
          if (ta) ta.focus();
        }

        function onComposeHeadlineInput(ta){
          if (/[\r\n]/.test(ta.value)) ta.value = ta.value.replace(/[\r\n]+/g, ' ');
          composeHeadline = ta.value;
          const c = document.getElementById('cs-hl-count');
          if (c) c.textContent = composeHeadline.length + ' / ' + COMPOSE_HEADLINE_MAX;
          ta.style.height = 'auto';
          ta.style.height = Math.max(64, ta.scrollHeight + 2) + 'px';
          composeRefreshPostBtn();
        }

        function onComposeMainWordInput(input){
          composeMainWord = input.value;
        }

        function onComposeBlockInput(ta){
          const i = Number(ta.getAttribute('data-bi'));
          const b = composeBlocks[i];
          if (!b || b.t !== 'p') return;
          composeActiveIdx = i;
          composeGrowPara(ta);
          b.text = ta.value;
          composeRefreshPostBtn();
          const scroller = document.getElementById('create-post-scroll');
          if (scroller && document.activeElement === ta) {
            const r = ta.getBoundingClientRect(), sr = scroller.getBoundingClientRect();
            if (r.bottom > sr.bottom) scroller.scrollTop += (r.bottom - sr.bottom) + 8;
          }
          const cursor = ta.selectionStart;
          const before = ta.value.slice(0, cursor);
          if (/(^|\s)@$/.test(before)) {
            ta.value = ta.value.slice(0, cursor - 1) + ta.value.slice(cursor);
            b.text = ta.value;
            openTagPeoplePicker('');
            return;
          }
          b.text = ta.value;
        }

        function composeCapInput(i, val){
          const b = composeBlocks[i];
          if (b && b.t === 'm') b.cap = val;
        }

        function composeAddParagraph(){
          composeSyncBlocks();
          const at = (composeActiveIdx >= 0 && composeActiveIdx < composeBlocks.length) ? composeActiveIdx + 1 : composeBlocks.length;
          const prev = composeBlocks[at - 1];
          let target = at;
          if (prev && prev.t === 'p' && !String(prev.text || '').trim()) {
            target = at - 1;
          } else {
            composeBlocks.splice(at, 0, { t: 'p', text: '' });
          }
          composeActiveIdx = target;
          composeRerenderBlocks();
          const ta = document.querySelector('#compose-blocks textarea[data-bi="' + target + '"]');
          if (ta) { ta.focus(); try { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
        }

        function composeAddMedia(kind){
          composeSyncBlocks();
          if (selectedMediaItems.length && selectedMediaItems[0].type !== kind) {
            const msg = selectedMediaItems[0].type === 'video'
              ? 'A post can have videos only or photos only. Photos were not added because this post has videos.'
              : 'A post can have photos only or videos only. Videos were not added because this post has photos.';
            if (typeof openAppAlertModal === 'function') openAppAlertModal(msg);
            return;
          }
          const typing = document.activeElement;
          if (typing && typing.classList && typing.classList.contains('cs-para')) composeKeepCaret(typing);
          composeInsertAfter = (composeActiveIdx >= 0 && composeActiveIdx < composeBlocks.length) ? composeActiveIdx : composeBlocks.length - 1;
          pickMedia(kind === 'video' ? 'video/*' : 'image/*');
        }

        function composeMoveBlock(i, dir){
          const j = i + dir;
          if (i < 0 || j < 0 || i >= composeBlocks.length || j >= composeBlocks.length) return;
          // A picture steps over one paragraph at a time, also when several sit in the same text box
          const pic = composeBlocks[i], box = composeBlocks[j];
          if (pic.t === 'm' && box.t === 'p' && /\S\s*\n\s*\S/.test(box.text || '')) {
            const paras = box.text.split(/(?:[ \t]*\n)+[ \t]*/).filter(x => x.trim());
            const gap = /\n[ \t]*\n/.test(box.text) ? '\n\n' : '\n';
            const step = dir < 0 ? paras.pop() : paras.shift();
            box.text = paras.join(gap);
            const k = i - dir, far = composeBlocks[k];
            if (far && far.t === 'p') far.text = !String(far.text || '').trim() ? step : dir < 0 ? step + gap + far.text : far.text + gap + step;
            else composeBlocks.splice(dir < 0 ? i + 1 : i, 0, { t: 'p', text: step });
            pic.cut = gap;
            composeActiveIdx = composeBlocks.indexOf(pic);
            composeRerenderBlocks();
            return;
          }
          const tmp = composeBlocks[i]; composeBlocks[i] = composeBlocks[j]; composeBlocks[j] = tmp;
          composeActiveIdx = j;
          composeRerenderBlocks();
        }

        function composeRemoveBlock(i){
          const b = composeBlocks[i];
          if (!b) return;
          if (b.t === 'm') {
            const idx = selectedMediaItems.indexOf(b.item);
            if (idx !== -1) { removeSelectedMediaItem(idx); return; }
          }
          composeBlocks.splice(i, 1);
          composeActiveIdx = Math.min(composeActiveIdx, composeBlocks.length - 1);
          composeRerenderBlocks();
        }

        function mediaPreviewStripHTML(){
          if (!selectedMediaItems.length) {
            return `
              <div class="w-full rounded-2xl flex flex-col items-center justify-center" style="height:14rem;gap:12px;border:2px dashed rgba(65,105,225,0.35);background:rgba(65,105,225,0.05);">
                <button type="button" onclick="pickMedia('image/*,video/*')" aria-label="Add a photo or video" class="flex items-center justify-center text-white" style="width:56px;height:56px;border-radius:50%;background:${ROYAL};">${Icon('upload','w-7 h-7')}</button>
                <div class="font-semibold post-add-label" style="color:#111827;font-size:16px;">Add a photo or video</div>
                <div style="display:flex;gap:10px;">
                  <button type="button" onclick="pickCameraMedia()" class="text-xs font-bold post-pill post-pill-camera" style="background:#fff;color:#374151;border-radius:999px;padding:9px 16px;">Camera</button>
                  <button type="button" onclick="pickMedia('image/*,video/*')" class="text-xs font-bold text-white post-pill post-pill-gallery" style="background:${ROYAL};border-radius:999px;padding:9px 16px;">Gallery</button>
                </div>
              </div>`;
          }
          return `
            <div class="relative">
              <div id="media-preview-scroll" class="flex gap-2 overflow-x-auto no-scrollbar w-full rounded-2xl" style="scroll-snap-type:x mandatory;">
                ${selectedMediaItems.map((item, i) => `
                  <div class="relative flex-shrink-0 w-full rounded-2xl overflow-hidden bg-black" style="scroll-snap-align:center;max-height:16rem;">
                    ${item.type === 'video'
                      ? `<video src="${item.url}" controls disablePictureInPicture controlsList="nodownload noplaybackrate nofullscreen noremoteplayback" class="w-full h-auto max-h-64" style="object-fit:contain;"></video>`
                      : `<img alt="Image" src="${item.url}" class="w-full h-auto max-h-64" style="object-fit:contain;">`}
                    <button type="button" onclick="event.stopPropagation(); removeSelectedMediaItem(${i})" class="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-white" style="background:rgba(0,0,0,0.55);">${IconBold('close','w-3.5 h-3.5')}</button>
                    ${item.type === 'image' ? `<button type="button" onclick="event.stopPropagation(); editSelectedPhoto(${i})" class="absolute text-xs font-bold text-white" style="left:10px;bottom:10px;background:rgba(15,23,42,0.72);border-radius:999px;padding:7px 13px;">Edit crop</button>` : ''}
                  </div>`).join('')}
                <button type="button" onclick="pickMedia('image/*,video/*')" class="flex-shrink-0 flex flex-col items-center justify-center gap-1 text-gray-400 bg-gray-100 rounded-2xl" style="scroll-snap-align:center;width:88px;max-height:16rem;">
                  ${Icon('plus','w-6 h-6')}<span class="text-[11px]">Add more</span>
                </button>
              </div>
              ${selectedMediaItems.length > 1 ? `
                <div class="flex items-center justify-center gap-1.5 mt-2">
                  ${selectedMediaItems.map(() => `<span class="rounded-full" style="width:5px;height:5px;background:rgba(10,37,64,0.25);"></span>`).join('')}
                </div>` : ''}
            </div>`;
        }

        function pickCameraMedia(){
          // live in-app camera; falls back to the phone's own camera picker if it can't start
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext) {
            openLiveCamera();
            return;
          }
          const input = document.getElementById('media-camera-input');
          if (input) input.click();
        }

        // ---- Live camera (photo + video) ----
        let liveCam = null;

        async function startLiveCamStream(){
          if (!liveCam) return;
          if (liveCam.stream) liveCam.stream.getTracks().forEach(t => t.stop());
          const v = document.getElementById('live-cam-video');
          const tries = [
            { video: { facingMode: { ideal: liveCam.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true },
            { video: { facingMode: { ideal: liveCam.facing } }, audio: false },
            { video: true, audio: false }
          ];
          let stream = null;
          for (const c of tries) {
            try { stream = await navigator.mediaDevices.getUserMedia(c); break; } catch (e) { if (!liveCam) return; }
          }
          if (!liveCam) { if (stream) stream.getTracks().forEach(t => t.stop()); return; }
          if (!stream) {
            closeLiveCamera();
            const input = document.getElementById('media-camera-input');
            if (input) input.click();
            return;
          }
          liveCam.stream = stream;
          if (v) {
            v.srcObject = stream;
            v.style.transform = liveCam.facing === 'user' ? 'scaleX(-1)' : 'none';
            try { await v.play(); } catch (e) {}
          }
        }

        function openLiveCamera(){
          if (document.getElementById('live-cam')) return;
          liveCam = { facing: 'environment', stream: null, mode: 'photo', rec: null, chunks: [], timer: null, secs: 0 };
          const el = document.createElement('div');
          el.id = 'live-cam';
          el.innerHTML = `
            <video id="live-cam-video" autoplay playsinline muted></video>
            <div class="lc-top" style="padding-top:max(14px, env(safe-area-inset-top, 0px));">
              <button type="button" class="lc-btn" onclick="closeLiveCamera()" aria-label="Close camera">${IconBold('close','w-5 h-5')}</button>
              <div id="live-cam-time" class="lc-time" style="display:none;">0:00</div>
              <button type="button" id="live-cam-flip" class="lc-btn" onclick="flipLiveCamera()" aria-label="Switch camera"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg></button>
            </div>
            <div class="lc-bottom" style="padding-bottom:max(22px, env(safe-area-inset-bottom, 0px));">
              <div class="lc-modes">
                <button type="button" id="live-cam-m-photo" class="lc-mode on" onclick="setLiveCamMode('photo')">Photo</button>
                <button type="button" id="live-cam-m-video" class="lc-mode" onclick="setLiveCamMode('video')">Video</button>
              </div>
              <button type="button" id="live-cam-shutter" class="lc-shutter" onclick="liveCamShutter()" aria-label="Capture"><span></span></button>
            </div>`;
          document.body.appendChild(el);
          startLiveCamStream();
        }

        function flipLiveCamera(){
          if (!liveCam || liveCam.rec) return;
          liveCam.facing = liveCam.facing === 'environment' ? 'user' : 'environment';
          startLiveCamStream();
        }

        function setLiveCamMode(mode){
          if (!liveCam || liveCam.rec) return;
          liveCam.mode = mode;
          const sh = document.getElementById('live-cam-shutter');
          if (sh) sh.classList.toggle('video', mode === 'video');
          ['photo','video'].forEach(m => {
            const b = document.getElementById('live-cam-m-' + m);
            if (b) b.classList.toggle('on', m === mode);
          });
        }

        function liveCamShutter(){
          if (!liveCam) return;
          if (liveCam.mode === 'photo') return liveCamTakePhoto();
          if (liveCam.rec) return liveCamStopRecording();
          liveCamStartRecording();
        }

        function liveCamTakePhoto(){
          const v = document.getElementById('live-cam-video');
          if (!v || !v.videoWidth) return;
          const c = document.createElement('canvas');
          c.width = v.videoWidth; c.height = v.videoHeight;
          const ctx = c.getContext('2d');
          if (liveCam.facing === 'user') { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
          ctx.drawImage(v, 0, 0, c.width, c.height);
          c.toBlob(blob => {
            if (!blob) return;
            const file = new File([blob], 'camera-' + Date.now() + '.jpg', { type: 'image/jpeg' });
            closeLiveCamera();
            handleMediaSelect({ target: { files: [file], value: '' } });
          }, 'image/jpeg', 0.92);
        }

        function liveCamStartRecording(){
          if (!liveCam || !liveCam.stream || typeof MediaRecorder === 'undefined') {
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Video recording isn't supported on this device. Use Photo, or pick a video from the gallery.");
            return;
          }
          const types = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
          const mime = types.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
          let rec;
          try { rec = mime ? new MediaRecorder(liveCam.stream, { mimeType: mime }) : new MediaRecorder(liveCam.stream); }
          catch (e) { if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't start recording on this device."); return; }
          liveCam.chunks = [];
          rec.ondataavailable = ev => { if (ev.data && ev.data.size) liveCam.chunks.push(ev.data); };
          rec.onstop = () => {
            const chunks = liveCam ? liveCam.chunks : [];
            const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
            closeLiveCamera();
            if (!chunks.length) return;
            const ext = /mp4/.test(type) ? 'mp4' : 'webm';
            const file = new File([new Blob(chunks, { type })], 'camera-' + Date.now() + '.' + ext, { type });
            handleMediaSelect({ target: { files: [file], value: '' } });
          };
          rec.start(500);
          liveCam.rec = rec;
          liveCam.secs = 0;
          const t = document.getElementById('live-cam-time');
          if (t) { t.style.display = 'block'; t.textContent = '0:00'; }
          const sh = document.getElementById('live-cam-shutter'); if (sh) sh.classList.add('recording');
          const flip = document.getElementById('live-cam-flip'); if (flip) flip.style.visibility = 'hidden';
          liveCam.timer = setInterval(() => {
            if (!liveCam) return;
            liveCam.secs++;
            const tt = document.getElementById('live-cam-time');
            if (tt) tt.textContent = Math.floor(liveCam.secs / 60) + ':' + String(liveCam.secs % 60).padStart(2, '0');
          }, 1000);
        }

        function liveCamStopRecording(){
          if (liveCam && liveCam.rec && liveCam.rec.state !== 'inactive') liveCam.rec.stop();
        }

        function closeLiveCamera(){
          const cam = liveCam;
          liveCam = null;
          if (cam) {
            if (cam.timer) clearInterval(cam.timer);
            if (cam.rec) { cam.rec.onstop = null; try { if (cam.rec.state !== 'inactive') cam.rec.stop(); } catch (e) {} }
            if (cam.stream) cam.stream.getTracks().forEach(t => t.stop());
          }
          const el = document.getElementById('live-cam');
          if (el) el.remove();
        }

        function editSelectedPhoto(index){
          const ta = document.getElementById('new-post-text');
          if (ta) composeCaptionDraft = ta.value;
          mediaEditQueue = [index];
          mediaEditIndexInQueue = 0;
          openMediaEditorStep();
        }

        // Post stays grey until there is a photo or video, since the feed only shows posts with media
        function postButtonStyle(hasMedia){
          return hasMedia
            ? `background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;`
            : 'background:#d1d5db;box-shadow:none;';
        }

        // A post is either all photos or all videos, never a mix. The first thing picked decides which.
        function limitToOneMediaKind(newItems){
          if (!newItems.length) return newItems;
          const kind = selectedMediaItems.length ? selectedMediaItems[0].type : newItems[0].type;
          const kept = newItems.filter(it => it.type === kind);
          if (kept.length !== newItems.length) {
            newItems.filter(it => it.type !== kind).forEach(it => { try { URL.revokeObjectURL(it.url); } catch (e) {} });
            const msg = kind === 'video'
              ? 'A post can have videos only or photos only. Photos were not added because this post has videos.'
              : 'A post can have photos only or videos only. Videos were not added because this post has photos.';
            if (typeof openAppAlertModal === 'function') openAppAlertModal(msg);
          }
          return kept;
        }

        function pickMedia(accept){
          const input = document.getElementById('media-input');
          // Once something is picked, only offer the same kind in the gallery
          if (selectedMediaItems.length) accept = selectedMediaItems[0].type === 'video' ? 'video/*' : 'image/*';
          input.setAttribute('accept', accept);
          input.click();
        }

        // Camera shots (and especially camera videos) can be tens of MB. Reading them into a base64
        // string with FileReader could fail or hang on phones with no error handler, so the flow
        // silently stopped before the editor / Post screen. A blob URL is instant and cannot hang.
        function pickedFileIsVideo(file){
          const t = (typeof guessMediaContentType === 'function') ? guessMediaContentType(file) : ((file && file.type) || '');
          return /^video\//i.test(t);
        }

        function pickedFilesToItems(files){
          const items = [];
          files.forEach(file => {
            try {
              items.push({ file, type: pickedFileIsVideo(file) ? 'video' : 'image', url: URL.createObjectURL(file) });
            } catch (e) {
              console.warn('Could not open picked file:', e);
            }
          });
          return items;
        }

        function handleMediaSelect(event){
          const input = event.target;
          const files = Array.from(input.files || []);
          try { input.value = ''; } catch (e) {}
          if (!files.length) return;
          let newItems = pickedFilesToItems(files);
          if (!newItems.length) {
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't open that photo or video. Please try again.");
            return;
          }
          newItems = limitToOneMediaKind(newItems);
          if (!newItems.length) return;
          const startIndex = selectedMediaItems.length;
          selectedMediaItems = selectedMediaItems.concat(newItems);
          syncSelectedMediaMirror();
          const newPhotoIndices = newItems
            .map((it, i) => (it.type === 'image' ? startIndex + i : -1))
            .filter(i => i !== -1);
          if (newPhotoIndices.length) {
            beginMediaEditQueue(newPhotoIndices);
          } else {
            refreshMediaPreviewStrip();
          }
        }

        function removeSelectedMediaItem(index){
          selectedMediaItems.splice(index, 1);
          syncSelectedMediaMirror();
          refreshMediaPreviewStrip();
        }

        function refreshMediaPreviewStrip(){
          composeRerenderBlocks();
          composeRefreshPostBtn();
        }

        let mediaEditQueue = [];        
        let mediaEditIndexInQueue = 0;
        let mediaEditAspect = 'original'; 
        let mediaEditZoom = 1;
        let mediaEditPan = { x: 0, y: 0 };
        let mediaEditDrag = null;
        let mediaEditNatural = { w: 0, h: 0 };

        // ---- Media editor (crop/zoom/aspect ratio) ----
        function beginMediaEditQueue(indices){
          mediaEditQueue = indices;
          mediaEditIndexInQueue = 0;
          const ta = document.getElementById('new-post-text');
          if (ta) composeCaptionDraft = ta.value;
          openMediaEditorStep();
        }

        function openMediaEditorStep(){
          if (mediaEditIndexInQueue >= mediaEditQueue.length) {
            mediaEditQueue = [];
            syncSelectedMediaMirror();
            currentOverlayKind = 'create';
            updateUtilityNavActive();
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = createPostHTML(composeCaptionDraft);
            return;
          }
          mediaEditAspect = 'original';
          mediaEditZoom = 1;
          mediaEditPan = { x: 0, y: 0 };
          mediaEditDrag = null;
          mediaEditNatural = { w: 0, h: 0 };
          openOverlay('editMedia');
        }

        function currentMediaEditItem(){
          return selectedMediaItems[mediaEditQueue[mediaEditIndexInQueue]] || null;
        }

        function editMediaHTML(){
          const item = currentMediaEditItem();
          if (!item) return '';
          const title = mediaEditQueue.length > 1 ? `Photo ${mediaEditIndexInQueue + 1} of ${mediaEditQueue.length}` : 'Edit photo';
          return `
            <div class="pe-root">
              <div class="pe-top" style="padding-top:var(--top-safe-pad);">
                <button type="button" onclick="skipMediaEdit()" aria-label="Skip editing" class="pe-icon-btn">${IconBold('close','w-5 h-5')}</button>
                <div class="pe-title">${title}</div>
                <div class="pe-crumb"><button type="button" onclick="mediaEditQueue = []; closeOverlay()">Feed</button><i>|</i><button type="button" onclick="skipMediaEdit()">New post</button><i>|</i><b>${item.isVideo ? title.replace('photo', 'video').replace('Photo', 'Video') : title}</b></div>
                <button type="button" onclick="doneMediaEdit()" class="pe-done">Done</button>
              </div>
              <div class="pe-stage">
                <div id="edit-crop-frame" class="pe-frame" style="${mediaEditFrameAspectCss()}">
                  <div class="pe-grid"></div>
                  <img alt="Post image" id="edit-media-img" src="${item.url}" draggable="false" ondragstart="return false;"
                    onload="initMediaEditTransform()"
                    onerror="skipMediaEdit()"
                    onpointerdown="mediaEditPointerDown(event)"
                    onpointermove="mediaEditPointerMove(event)"
                    onpointerup="mediaEditPointerUp(event)"
                    onpointercancel="mediaEditPointerUp(event)"
                    style="position:absolute;top:50%;left:50%;max-width:none;max-height:none;user-select:none;-webkit-user-drag:none;cursor:grab;">
                </div>
              </div>
              <input type="file" id="edit-media-add-input" accept="image/*,video/*" multiple class="hidden" onchange="handleEditMediaAddSelect(event)">
              <div class="pe-panel">
                <div id="edit-aspect-row" class="pe-aspects">${mediaEditAspectRowInner()}</div>
                <div class="pe-zoom">
                  <span class="pe-zoom-ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg></span>
                  <input id="edit-zoom-slider" class="pe-slider" type="range" min="1" max="3" step="0.01" value="${mediaEditZoom}" style="--p:${((mediaEditZoom-1)/2*100).toFixed(1)}%" oninput="setMediaEditZoom(this.value);this.style.setProperty('--p',((this.value-1)/2*100)+'%')" aria-label="Zoom">
                  <span class="pe-zoom-ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>
                </div>
                <div class="pe-hint">Drag to reposition</div>
                <div class="pe-actions">
                  <button type="button" onclick="resetMediaEdit()" class="pe-btn">Reset</button>
                  <button type="button" onclick="deleteCurrentPhotoInEditor()" class="pe-btn pe-btn-danger">Remove photo</button>
                </div>
              </div>
            </div>`;
        }

        function mediaEditAspectRowInner(){
          return mediaEditAspectBtn('original', 'Original') + mediaEditAspectBtn('square', '1:1') + mediaEditAspectBtn('portrait', '4:5') + mediaEditAspectBtn('landscape', '16:9') + mediaEditActionIconsHTML();
        }

        // Add-another-photo, sitting right after the 16:9 pill, styled like the bare (no circle
        // background) plus icon used in the home topbar rather than as a filled icon button
        function mediaEditActionIconsHTML(){
          return `<button type="button" onclick="addAnotherPhotoFromEditor()" aria-label="Add another photo" class="pe-chip pe-chip-add">${IconBold('plus','w-5 h-5')}</button>`;
        }

        function deleteCurrentPhotoInEditor(){
          const actualIndex = mediaEditQueue[mediaEditIndexInQueue];
          if (actualIndex === undefined) return;
          selectedMediaItems.splice(actualIndex, 1);
          // Everything still queued after the one we just removed shifted down by one slot in
          // selectedMediaItems
          mediaEditQueue = mediaEditQueue
            .filter((qi, i) => i !== mediaEditIndexInQueue)
            .map(qi => qi > actualIndex ? qi - 1 : qi);
          syncSelectedMediaMirror();
          openMediaEditorStep();
        }

        function addAnotherPhotoFromEditor(){
          const input = document.getElementById('edit-media-add-input');
          if (input) input.click();
        }

        function handleEditMediaAddSelect(event){
          const input = event.target;
          const files = Array.from(input.files || []);
          try { input.value = ''; } catch (e) {}
          if (!files.length) return;
          let newItems = pickedFilesToItems(files);
          newItems = limitToOneMediaKind(newItems);
          if (!newItems.length) return;
          const startIndex = selectedMediaItems.length;
          selectedMediaItems = selectedMediaItems.concat(newItems);
          syncSelectedMediaMirror();
          const newPhotoIndices = newItems
            .map((it, i) => (it.type === 'image' ? startIndex + i : -1))
            .filter(i => i !== -1);
          // Tack the new photos onto the end of the current edit session's queue instead of starting
          // a separate one, so they get their own crop step once you're done with whatever's already
          mediaEditQueue = mediaEditQueue.concat(newPhotoIndices);
        }

        function mediaEditAspectBtn(key, label){
          const active = mediaEditAspect === key;
          return `<button type="button" onclick="setMediaEditAspect('${key}')" class="pe-chip${active ? ' on' : ''}" aria-pressed="${active}"><i class="pe-glyph pe-g-${key}"></i>${label}</button>`;
        }

        function mediaEditFrameAspectCss(){
          if (mediaEditAspect === 'square') return 'aspect-ratio:1/1;';
          if (mediaEditAspect === 'portrait') return 'aspect-ratio:4/5;';
          if (mediaEditAspect === 'landscape') return 'aspect-ratio:16/9;';
          if (mediaEditNatural.w && mediaEditNatural.h) return `aspect-ratio:${mediaEditNatural.w}/${mediaEditNatural.h};`;
          return 'aspect-ratio:1/1;';
        }

        function fitMediaEditFrame(){
          const frame = document.getElementById('edit-crop-frame');
          const box = frame && frame.parentElement;
          if (!frame || !box) return;
          const availW = Math.min(box.clientWidth, 420);
          const availH = box.clientHeight;
          if (!availW || !availH) return;
          let ratio; 
          if (mediaEditAspect === 'square') ratio = 1;
          else if (mediaEditAspect === 'portrait') ratio = 4 / 5;
          else if (mediaEditAspect === 'landscape') ratio = 16 / 9;
          else ratio = (mediaEditNatural.w && mediaEditNatural.h) ? mediaEditNatural.w / mediaEditNatural.h : 1;
          let w = availW, h = w / ratio;
          if (h > availH) { h = availH; w = h * ratio; }
          frame.style.width = w + 'px';
          frame.style.height = h + 'px';
        }

        function setMediaEditZoom(v){
          mediaEditZoom = Math.min(3, Math.max(1, parseFloat(v) || 1));
          applyMediaEditTransform();
        }

        function resetMediaEdit(){
          mediaEditZoom = 1;
          mediaEditPan = { x: 0, y: 0 };
          const sl = document.getElementById('edit-zoom-slider');
          if (sl) sl.value = '1';
          applyMediaEditTransform();
        }

        function setMediaEditAspect(key){
          mediaEditAspect = key;
          mediaEditZoom = 1;
          mediaEditPan = { x: 0, y: 0 };
          const zs = document.getElementById('edit-zoom-slider');
          if (zs) zs.value = '1';
          const row = document.getElementById('edit-aspect-row');
          if (row) row.innerHTML = mediaEditAspectRowInner();
          requestAnimationFrame(() => { fitMediaEditFrame(); applyMediaEditTransform(); });
        }

        function initMediaEditTransform(){
          const img = document.getElementById('edit-media-img');
          if (!img) return;
          mediaEditNatural = { w: img.naturalWidth || 1, h: img.naturalHeight || 1 };
          fitMediaEditFrame();
          applyMediaEditTransform();
        }

        function applyMediaEditTransform(){
          const img = document.getElementById('edit-media-img');
          const frame = document.getElementById('edit-crop-frame');
          if (!img || !frame || !mediaEditNatural.w) return;
          const frameW = frame.clientWidth, frameH = frame.clientHeight;
          if (!frameW || !frameH) return;
          const coverScale = Math.max(frameW / mediaEditNatural.w, frameH / mediaEditNatural.h);
          const totalScale = coverScale * mediaEditZoom;
          const dispW = mediaEditNatural.w * totalScale;
          const dispH = mediaEditNatural.h * totalScale;
          const maxPanX = Math.max(0, (dispW - frameW) / 2);
          const maxPanY = Math.max(0, (dispH - frameH) / 2);
          mediaEditPan.x = Math.min(maxPanX, Math.max(-maxPanX, mediaEditPan.x));
          mediaEditPan.y = Math.min(maxPanY, Math.max(-maxPanY, mediaEditPan.y));
          img.style.width = dispW + 'px';
          img.style.height = dispH + 'px';
          img.style.transform = `translate(-50%, -50%) translate(${mediaEditPan.x}px, ${mediaEditPan.y}px)`;
        }

        function mediaEditPointerDown(e){
          const img = document.getElementById('edit-media-img');
          if (!img) return;
          img.setPointerCapture(e.pointerId);
          mediaEditDrag = { startX: e.clientX, startY: e.clientY, panX: mediaEditPan.x, panY: mediaEditPan.y };
          img.style.cursor = 'grabbing';
          const fr = document.getElementById('edit-crop-frame'); if (fr) fr.classList.add('dragging');
        }

        function mediaEditPointerMove(e){
          if (!mediaEditDrag) return;
          mediaEditPan.x = mediaEditDrag.panX + (e.clientX - mediaEditDrag.startX);
          mediaEditPan.y = mediaEditDrag.panY + (e.clientY - mediaEditDrag.startY);
          applyMediaEditTransform();
        }

        function mediaEditPointerUp(){
          mediaEditDrag = null;
          const img = document.getElementById('edit-media-img');
          if (img) img.style.cursor = 'grab';
          const fr = document.getElementById('edit-crop-frame'); if (fr) fr.classList.remove('dragging');
        }

        function skipMediaEdit(){
          mediaEditIndexInQueue += 1;
          openMediaEditorStep();
        }

        function doneMediaEdit(){
          const item = currentMediaEditItem();
          const frame = document.getElementById('edit-crop-frame');
          const img = document.getElementById('edit-media-img');
          const advance = () => { mediaEditIndexInQueue += 1; openMediaEditorStep(); };
          if (!item || !frame || !img || !mediaEditNatural.w) { advance(); return; }
          try {
            const frameW = frame.clientWidth, frameH = frame.clientHeight;
            const coverScale = Math.max(frameW / mediaEditNatural.w, frameH / mediaEditNatural.h);
            const totalScale = coverScale * mediaEditZoom;
            const cropW = frameW / totalScale;
            const cropH = frameH / totalScale;
            let cropX = (mediaEditNatural.w - cropW) / 2 - (mediaEditPan.x / totalScale);
            let cropY = (mediaEditNatural.h - cropH) / 2 - (mediaEditPan.y / totalScale);
            cropX = Math.max(0, Math.min(mediaEditNatural.w - cropW, cropX));
            cropY = Math.max(0, Math.min(mediaEditNatural.h - cropH, cropY));
            const canvas = document.createElement('canvas');
            const outScale = Math.min(2, mediaEditNatural.w / Math.max(1, cropW));
            canvas.width = Math.max(1, Math.round(cropW * outScale));
            canvas.height = Math.max(1, Math.round(cropH * outScale));
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => {
              if (blob) {
                const oldUrl = item.url;
                const name = (item.file && item.file.name) || 'photo.jpg';
                item.file = new File([blob], name, { type: 'image/jpeg' });
                item.url = URL.createObjectURL(blob);
                if (typeof oldUrl === 'string' && oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
              }
              advance();
            }, 'image/jpeg', 0.92);
          } catch (e) {
            console.warn('Cropping photo failed, keeping the original instead:', e);
            advance();
          }
        }

        // ---- Tagging people + @mentions in post caption ----
        function composeTaggedChipsHTML(){
          if (!composeTaggedUsers.length) return '';
          return composeTaggedUsers.map(u => `
            <span class="tag-chip" style="display:inline-flex;flex:0 0 auto;align-items:center;gap:6px;padding:5px 6px 5px 12px;border-radius:14px;corner-shape:squircle;background:rgba(10,37,64,0.08);color:${NAVY};font-size:12px;line-height:1.2;white-space:nowrap;max-width:60vw;">
              <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(u.name || u.username)}</span>
              <button type="button" onclick="removeComposeTag('${escapeForJsAttr(u.id)}')" aria-label="Remove tag" class="flex items-center justify-center flex-shrink-0" style="width:18px;height:18px;border-radius:7px;corner-shape:squircle;background:${ROYAL};color:#fff;">${IconBold('close','w-2 h-2')}</button>
            </span>`).join('');
        }

        function composeTagRowInnerHTML(){
          const chev = `<span style="color:#9ca3af;font-size:20px;line-height:1;">›</span>`;
          if (!composeTaggedUsers.length) {
            return `<span style="color:${ROYAL};display:flex;">${Icon('users','w-5 h-5')}</span><span class="flex-1 font-semibold" style="font-size:15px;color:#111827;">Tag people</span>${chev}`;
          }
          const avs = composeTaggedUsers.slice(0, 3).map((u, i) => {
            const person = (typeof discoverPeople !== 'undefined' && discoverPeople.find(x => x.id === u.id)) || {};
            const inner = person.photo ? `<img alt="Profile photo" src="${person.photo}" class="w-full h-full object-cover">` : (avInitialsHTML(u.name || u.username) || escapeHtml((u.name || u.username || '?').charAt(0).toUpperCase()));
            return `<div class="flex items-center justify-center overflow-hidden text-xs font-bold text-white" style="width:34px;height:34px;border-radius:50%;background:${ROYAL};border:2px solid #fff;margin-left:${i ? -10 : 0}px;">${inner}</div>`;
          }).join('');
          return `<div style="display:flex;">${avs}</div><div class="flex-1 min-w-0"><div class="font-semibold" style="font-size:15px;color:#111827;">Tag people</div><div class="truncate" style="font-size:12px;color:#6b7280;">${composeTaggedUsers.map(u => escapeHtml(u.name || u.username)).join(', ')}</div></div>${chev}`;
        }

        function refreshComposeTagChips(){
          const el = document.getElementById('compose-tag-row');
          if (el) el.innerHTML = composeTagRowInnerHTML();
        }

        function openTagPeoplePicker(prefillQuery){
          const ta = document.getElementById('new-post-text');
          if (ta) composeCaptionDraft = ta.value;
          tagPickerSearchQuery = prefillQuery || '';
          openOverlay('tagPeoplePicker');
        }

        function closeTagPeoplePicker(){
          currentOverlayKind = 'create';
          updateUtilityNavActive();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = createPostHTML(composeCaptionDraft);
        }

        function tagPeoplePickerHTML(){
          return `
            ${overlayHeader('Tag people', '20px', 'closeTagPeoplePicker()', null, { deskCrumb: [['Feed', 'closeOverlay()'], ['New post', 'closeTagPeoplePicker()'], ['Tag people']] })}
            <div class="px-5 flex-shrink-0" style="padding-top:10px;">
              <input id="tag-picker-search-input" value="${escapeHtml(tagPickerSearchQuery)}" oninput="onTagPickerSearchInput(this.value)" placeholder="Search people to tag" class="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm mb-2" autocomplete="off">
              <div id="tag-picker-chips" class="flex-shrink-0 no-scrollbar ${composeTaggedUsers.length ? '' : 'hidden'}" style="display:${composeTaggedUsers.length ? 'flex' : 'none'};flex-wrap:nowrap;gap:8px;margin-bottom:8px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;padding-bottom:2px;">${composeTaggedChipsHTML()}</div>
            </div>
            <div id="tag-picker-list" class="px-5 pb-5 flex-1 overflow-y-auto no-scrollbar">${tagPickerListHTML()}</div>
            <div class="p-4 border-t flex-shrink-0">
              <button id="tag-picker-done" onclick="closeTagPeoplePicker()" class="pill-cta w-full py-3 rounded-full font-semibold text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;">${tagPickerDoneLabel()}</button>
            </div>`;
        }

        function tagPickerDoneLabel(){
          return composeTaggedUsers.length ? `Done · ${composeTaggedUsers.length} tagged` : 'Done';
        }

        function syncTagPickerChrome(){
          const chips = document.getElementById('tag-picker-chips');
          if (chips) {
            chips.innerHTML = composeTaggedChipsHTML();
            chips.classList.toggle('hidden', !composeTaggedUsers.length);
            chips.style.display = composeTaggedUsers.length ? 'flex' : 'none';
          }
          const list = document.getElementById('tag-picker-list');
          if (list) list.innerHTML = tagPickerListHTML();
          const done = document.getElementById('tag-picker-done');
          if (done) done.textContent = tagPickerDoneLabel();
        }

        function onTagPickerSearchInput(val){
          tagPickerSearchQuery = val;
          const list = document.getElementById('tag-picker-list');
          if (list) list.innerHTML = tagPickerListHTML();
        }

        function tagPickerListHTML(){
          if (!discoverPeopleLoaded) return `<div class="text-center text-gray-400 text-sm py-10">Loading people...</div>`;
          const q = tagPickerSearchQuery.trim().toLowerCase();
          const candidates = discoverPeople.filter(p => (p.username || '').trim());
          const filtered = q ? candidates.filter(p =>
            p.name.toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q.replace(/^@/, ''))
          ) : candidates;
          if (!filtered.length) return `<div class="text-center text-gray-400 text-sm py-10">No one found${q ? ` for "${escapeHtml(tagPickerSearchQuery)}"` : ''}.</div>`;
          return filtered.map(p => {
            const tagged = composeTaggedUsers.some(u => u.id === p.id);
            const avatarInner = p.photo ? `<img alt="Profile photo" src="${p.photo}" class="w-full h-full object-cover">` : avFace(p.name || p.username, 'user', 'w-4 h-4');
            return `
              <button type="button" onclick="toggleComposeTagPerson('${escapeForJsAttr(p.id)}')" class="w-full flex items-center text-left" style="gap:12px;padding:11px 4px;border-bottom:1px solid rgba(0,0,0,0.06);">
                <div class="ph-av w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0">${avatarInner}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold truncate">${escapeHtml(p.name)}</div>
                  ${p.username ? `<div class="text-xs truncate text-gray-400">@${escapeHtml(p.username)}</div>` : ''}
                </div>
                <div class="flex items-center justify-center flex-shrink-0" style="width:26px;height:26px;border-radius:50%;border:2px solid ${tagged ? ROYAL : '#d1d5db'};background:${tagged ? ROYAL : 'transparent'};color:#fff;">${tagged ? IconBold('check','w-3.5 h-3.5') : ''}</div>
              </button>`;
          }).join('');
        }

        function toggleComposeTagPerson(id){
          const idx = composeTaggedUsers.findIndex(u => u.id === id);
          if (idx !== -1) {
            composeTaggedUsers.splice(idx, 1);
          } else {
            const p = discoverPeople.find(x => x.id === id);
            if (!p || !(p.username || '').trim()) return;
            composeTaggedUsers.push({ id: p.id, name: p.name, username: p.username });
            insertMentionIntoCaption(p.username);
          }
          syncTagPickerChrome();
        }

        function removeComposeTag(id){
          composeTaggedUsers = composeTaggedUsers.filter(u => u.id !== id);
          if (document.getElementById('tag-picker-chips')) syncTagPickerChrome();
          else refreshComposeTagChips();
        }

        function insertMentionIntoCaption(username){
          const mention = '@' + username;
          let b = composeBlocks[composeActiveIdx];
          if (!b || b.t !== 'p') {
            for (let k = composeBlocks.length - 1; k >= 0; k--) { if (composeBlocks[k].t === 'p') { b = composeBlocks[k]; break; } }
          }
          if (!b) { b = { t: 'p', text: '' }; composeBlocks.push(b); }
          const cur = b.text || '';
          const needsSpaceBefore = cur.length && !/\s$/.test(cur);
          b.text = cur + (needsSpaceBefore ? ' ' : '') + mention + ' ';
        }

        // The caption box grows with what you type (up to ~45% of the screen, then scrolls)
        function composeAutoGrow(ta){
          if (!ta) return;
          ta.style.height = 'auto';
          const max = Math.round(window.innerHeight * 0.45);
          const h = Math.max(96, ta.scrollHeight + 2);
          ta.style.height = Math.min(h, max) + 'px';
          ta.style.overflowY = h > max ? 'auto' : 'hidden';
          // keep the line you're typing visible inside the scrolling page
          const scroller = document.getElementById('create-post-scroll');
          if (scroller && document.activeElement === ta) {
            const r = ta.getBoundingClientRect(), sr = scroller.getBoundingClientRect();
            if (r.bottom > sr.bottom) scroller.scrollTop += (r.bottom - sr.bottom) + 8;
          }
        }

        function onComposeTextInput(){
          const ta = document.getElementById('new-post-text');
          if (!ta) return;
          composeAutoGrow(ta);
          const cursor = ta.selectionStart;
          const textBeforeCursor = ta.value.slice(0, cursor);
          if (!/(^|\s)@$/.test(textBeforeCursor)) return;
          ta.value = ta.value.slice(0, cursor - 1) + ta.value.slice(cursor);
          openTagPeoplePicker('');
        }

        // ---- Post submission + carousel display ----
        function postSubmittingOverlayHTML(){
          return `
            <div class="w-full h-full flex flex-col items-center justify-center" style="background:linear-gradient(160deg, #ffffff 0%, #f4f7fc 50%, #ffffff 100%);">
              <div style="width:46px;height:46px;border-radius:50%;border:3px solid rgba(10,37,64,0.14);border-top-color:${NAVY};animation:classroom-spin .7s linear infinite;"></div>
              <div class="mt-4 text-sm font-semibold" style="color:${NAVY};">Updating post...</div>
            </div>`;
        }

        // Guards against a single tap firing submitPost() more than once (e.g. a double-tap, or a
        // tap plus an Enter-key submit landing in the same event tick on a slow device) from
        let postSubmitInFlight = false;
        // Gives the Post button instant feedback and ignores extra taps while it works
        function submitPost(){
          const btn = document.getElementById('post-submit-btn');
          if (btn && btn.dataset.busy === '1') return;
          if (btn) {
            btn.dataset.busy = '1';
            btn.dataset.label = btn.textContent;
            btn.textContent = composeEditId ? 'Saving...' : 'Posting...';
            btn.style.opacity = '.7';
            btn.style.transform = 'scale(0.98)';
            btn.style.pointerEvents = 'none';
          }
          submitPostCore();
          // If nothing started (missing photo, offline, incomplete profile), hand the button back
          if (!postSubmitInFlight && btn && document.body.contains(btn)) {
            btn.dataset.busy = '0';
            btn.textContent = btn.dataset.label || (composeEditId ? 'Save' : 'Post');
            btn.style.opacity = '';
            btn.style.transform = '';
            btn.style.pointerEvents = '';
          }
        }

        function submitPostCore(){
          if (postSubmitInFlight) return;
          if (!requireCompleteProfile()) return;
          composeSyncBlocks();
          if (composeEditId != null) { submitEditCore(); return; }
          const headline = composeHeadline.replace(/\s+/g, ' ').trim();
          if (!composeType) { openAppAlertModal('Pick what you are posting: News, Academic writing, Research, Articles, Study tips or Student life'); return; }
          if (!headline) { openAppAlertModal('Add a headline: it is the big line readers see first'); return; }
          if (headline.length < COMPOSE_HEADLINE_MIN) { openAppAlertModal(`Make the headline a little longer: at least ${COMPOSE_HEADLINE_MIN} characters so it reads like a real headline`); return; }
          const storyLen = composeStats().story;
          if (storyLen < COMPOSE_STORY_MIN) { openAppAlertModal(`Write a bit more of the story: at least ${COMPOSE_STORY_MIN} characters so the post does not look empty in the feed`); return; }
          if (selectedMediaItems.length < COMPOSE_MEDIA_MIN) { openAppAlertModal('Add a photo or video: the feed only shows posts with pictures or videos'); return; }
          // Bail out before touching the network at all when the device is known to be offline
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            openAppAlertModal("You're offline. Connect to the internet and try again.", 'No internet');
            return;
          }
          postSubmitInFlight = true;
          // The story, in the order it was written: paragraphs and pictures. Pictures are numbered in
          // that same order, so the story page can put each one back between the right paragraphs.
          const hashtags = composeTagsFromText(composeMainWord);
          const mainWord = hashtags[0] || '';
          const storyBlocks = [];
          const orderedMedia = [];
          composeBlocks.forEach(b => {
            if (b.t === 'p') {
              const t = String(b.text || '').trim();
              if (t) storyBlocks.push({ t: 'p', text: t });
            } else if (b.item) {
              storyBlocks.push({ t: 'm', i: orderedMedia.length, cap: String(b.cap || '').trim() });
              orderedMedia.push(b.item);
            }
          });
          // body keeps the whole story as plain text (headline first) so search, hashtags, previews
          // and older screens keep working
          const text = [headline].concat(storyBlocks.filter(b => b.t === 'p').map(b => b.text)).join('\n');
          const finalTaggedUsers = composeTaggedUsers.filter(u => u.username && new RegExp('(^|\\s)@' + u.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)', 'i').test(text));
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = postSubmittingOverlayHTML();
          const mediaFiles = orderedMedia.map(it => it.file);
          const mediaTypes = orderedMedia.map(it => it.type);
          PostsAPI.create({
            meta: 'Kumasi · now',
            tag: mediaTypes.length > 1 ? 'Album' : (mediaTypes[0] === 'video' ? 'Video' : 'Photo'), tagClass: 'bg-green-100 text-green-700',
            body: text,
            headline,
            mainWord,
            hashtags,
            postType: composeType,
            postSub: composeSub,
            blocks: storyBlocks,
            mediaHtml: postMediaCarouselHtml(orderedMedia),
            taggedUsers: finalTaggedUsers,
            mediaFiles, mediaTypes,
          }).then((post) => {
            // Don't clear the guard until the real upload+insert finishes
            const pending = (post && post._pending) ? post._pending : Promise.resolve();
            pending.catch(() => {}).finally(() => { postSubmitInFlight = false; });
            selectedMediaItems = [];
            selectedMediaHtml = null;
            selectedMediaType = null;
            selectedMediaFile = null;
            selectedMediaPreviewHtml = null;
            composeTaggedUsers = [];
            composeCaptionDraft = '';
            tagPickerSearchQuery = '';
            composeResetStory();
            closeOverlay();
            // Posting can happen from the Home tab, the Profile tab (its own "+" button), or the
            // desktop side nav on any tab, so currentTab isn't necessarily Home here
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
            if (currentTab === 0) {
              renderFeed();
            } else if (currentTab === 4) {
              if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
            }
          }).catch(() => {
            postSubmitInFlight = false;
            const ov2 = document.getElementById('overlay');
            if (ov2) ov2.innerHTML = createPostHTML();
            openAppAlertModal('Something went wrong posting. Please try again.');
          });
        }

        // ---- Saving an edited post: new pictures go to Supabase storage, removed ones are deleted from it,
        // and the post row is updated ----
        async function submitEditCore(){
          const post = findPost(composeEditId) || findPost(Number(composeEditId));
          const headline = composeHeadline.replace(/\s+/g, ' ').trim();
          let snap = null;
          const back = (msg) => {
            postSubmitInFlight = false;
            // The editor was closed while saving in the background: bring it back with everything the person had typed
            if (snap) {
              composeEditId = snap.editId; composeHeadline = snap.headline; composeMainWord = snap.mainWord;
              composeType = snap.type; composeSub = snap.sub; composeBlocks = snap.blocks; composeActiveIdx = -1;
              selectedMediaItems = snap.items; composeTaggedUsers = snap.tagged;
              try { openOverlay('create'); } catch (e) {}
            }
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = createPostHTML();
            if (msg) openAppAlertModal(msg);
          };
          if (!post) { postSubmitInFlight = false; return; }
          if (!composeType) { openAppAlertModal('Pick what you are posting: News, Academic writing, Research, Articles, Study tips or Student life'); return; }
          if (!headline) { openAppAlertModal('Add a headline: it is the big line readers see first'); return; }
          if (headline.length < COMPOSE_HEADLINE_MIN) { openAppAlertModal(`Make the headline a little longer: at least ${COMPOSE_HEADLINE_MIN} characters so it reads like a real headline`); return; }
          if (composeStats().story < COMPOSE_STORY_MIN) { openAppAlertModal(`Write a bit more of the story: at least ${COMPOSE_STORY_MIN} characters so the post does not look empty in the feed`); return; }
          if (selectedMediaItems.length < COMPOSE_MEDIA_MIN) { openAppAlertModal('Add a photo or video: the feed only shows posts with pictures or videos'); return; }
          if (typeof navigator !== 'undefined' && navigator.onLine === false) { openAppAlertModal("You're offline. Connect to the internet and try again.", 'No internet'); return; }
          postSubmitInFlight = true;
          const hashtags = composeTagsFromText(composeMainWord);
          const mainWord = hashtags[0] || '';
          const storyBlocks = [];
          const orderedMedia = [];
          composeBlocks.forEach(b => {
            if (b.t === 'p') {
              const t = String(b.text || '').trim();
              if (t) storyBlocks.push({ t: 'p', text: t });
            } else if (b.item) {
              storyBlocks.push({ t: 'm', i: orderedMedia.length, cap: String(b.cap || '').trim() });
              orderedMedia.push(b.item);
            }
          });
          const text = [headline].concat(storyBlocks.filter(b => b.t === 'p').map(b => b.text)).join('\n');
          // Keep what is needed before the editor closes (the editor state is cleared right after)
          const cType = composeType, cSub = composeSub, cTagged = composeTaggedUsers.slice();
          snap = { editId: composeEditId, headline: composeHeadline, mainWord: composeMainWord, type: composeType, sub: composeSub,
                   blocks: composeBlocks, items: selectedMediaItems, tagged: composeTaggedUsers };
          // No "Updating post" screen: the editor closes at once and a small notice drops in from the top while it saves
          selectedMediaItems = [];
          selectedMediaHtml = null; selectedMediaType = null; selectedMediaFile = null; selectedMediaPreviewHtml = null;
          composeTaggedUsers = [];
          composeCaptionDraft = '';
          composeResetStory();
          closeOverlay();
          if (typeof pushInAppNotification === 'function') pushInAppNotification('Updating post', 'Saving your changes...');
          const stamp = Date.now().toString(36);
          const newPaths = [];
          let okItems;
          try {
            okItems = await Promise.all(orderedMedia.map(async (it, i) => {
              if (it.existing) return { url: it.url, type: it.type, path: it.path, posterUrl: it.posterUrl, posterPath: it.posterPath };
              const up = await uploadPostMediaToStorage(it.file, post.id + '-e' + stamp + '-' + i);
              if (!up) throw new Error('upload');
              newPaths.push(up.path);
              let posterUrl, posterPath;
              if (it.type === 'video') {
                const pf = await generateVideoPosterFile(it.file, i);
                const pu = pf ? await uploadPostMediaToStorage(pf, post.id + '-e' + stamp + '-' + i + '-poster') : null;
                if (pu) { posterUrl = pu.url; posterPath = pu.path; newPaths.push(pu.path); }
              }
              return { url: up.url, type: it.type, path: up.path, posterUrl, posterPath };
            }));
          } catch (e) {
            if (newPaths.length) deletePostMediaListFromStorage(newPaths);
            back('One of the pictures could not be uploaded. Please check your connection and try again.');
            return;
          }
          const prev = {};
          ['headline','mainWord','hashtags','postType','postSub','blocks','body','taggedUsers','mediaHtml','mediaPaths','mediaPath','tag','edited'].forEach(k => { prev[k] = post[k]; });
          const oldPaths = Array.isArray(post.mediaPaths) ? post.mediaPaths.slice() : (post.mediaPath ? [post.mediaPath] : []);
          const mediaPaths = okItems.flatMap(it => it.path ? (it.posterPath ? [it.path, it.posterPath] : [it.path]) : []);
          post.headline = headline;
          post.mainWord = mainWord;
          post.hashtags = hashtags;
          post.postType = cType;
          post.postSub = cSub;
          post.blocks = storyBlocks;
          post.body = text;
          post.taggedUsers = cTagged.filter(u => u.username && new RegExp('(^|\\s)@' + u.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)', 'i').test(text));
          post.mediaHtml = postMediaHtmlFromUploaded(okItems);
          post.mediaPaths = mediaPaths;
          post.mediaPath = mediaPaths[0];
          post.tag = okItems.length > 1 ? 'Album' : (okItems[0].type === 'video' ? 'Video' : 'Photo');
          post.edited = true;
          const ok = await postUpdateRemote(post);
          if (!ok) {
            Object.assign(post, prev);
            if (newPaths.length) deletePostMediaListFromStorage(newPaths);
            back("Your changes couldn't be saved. Please check your connection and try again.");
            return;
          }
          // Pictures that were taken out of the post are removed from storage now that the row is saved
          const gone = oldPaths.filter(p => mediaPaths.indexOf(p) === -1);
          if (gone.length) deletePostMediaListFromStorage(gone);
          queueSaveUserState();
          postSubmitInFlight = false;
          snap = null;
          if (typeof pushInAppNotification === 'function') pushInAppNotification('Post updated', 'Your changes are saved.');
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          if (typeof refreshFeedPostCard === 'function') refreshFeedPostCard(post.id);
          if (currentTab === 0) renderFeed();
          else if (currentTab === 4 && typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
        }

        function postMediaCarouselHtml(items){
          if (!items || !items.length) return null;
          if (items.length === 1) return mediaItemFullHtml(items[0]);
          const uid = 'pmc' + Math.random().toString(36).slice(2, 9);
          return `
            <div class="relative post-media-carousel" id="${uid}">
              <div class="flex overflow-x-auto no-scrollbar w-full" style="scroll-snap-type:x mandatory;" onscroll="updatePostCarouselDots('${uid}', this)">
                ${items.map(item => `
                  <div class="flex-shrink-0 w-full" style="scroll-snap-align:center;">
                    ${item.type === 'video'
                      ? simplePostVideoHtml(item.url)
                      : `<img alt="Image" src="${item.url}" class="w-full h-auto">`}
                  </div>`).join('')}
              </div>
              <div class="absolute left-1/2 flex items-center gap-1.5" style="bottom:8px;transform:translateX(-50%);">
                ${items.map((it, i) => `<span data-dot="${i}" class="rounded-full" style="width:5px;height:5px;background:${i===0?'#ffffff':'rgba(255,255,255,0.5)'};box-shadow:0 0 2px rgba(0,0,0,0.4);"></span>`).join('')}
              </div>
            </div>`;
        }

        function updatePostCarouselDots(uid, scroller){
          const container = document.getElementById(uid);
          if (!container) return;
          const idx = Math.round(scroller.scrollLeft / Math.max(1, scroller.clientWidth));
          container.querySelectorAll('[data-dot]').forEach(dot => {
            const active = Number(dot.getAttribute('data-dot')) === idx;
            dot.style.background = active ? '#ffffff' : 'rgba(255,255,255,0.5)';
          });
        }

        let discoverPeople = [];
        let discoverPeopleLoaded = false;
        let discoverSearchQuery = '';

        let discoverLoadError = false;

        // ---- Live "new person just signed up" delivery ----
        let discoverPeopleChannel = null;
        let discoverPeopleSubscribedForUserId = null;
        async function subscribeToDiscoverPeople(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (discoverPeopleChannel && discoverPeopleSubscribedForUserId === myId) return;
          if (discoverPeopleChannel) { try { sb.removeChannel(discoverPeopleChannel); } catch (e) {  } discoverPeopleChannel = null; }
          discoverPeopleSubscribedForUserId = myId;
          discoverPeopleChannel = sb.channel('discover-people')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: PUBLIC_PROFILES_TABLE }, (payload) => handleNewDiscoverProfile(payload, myId))
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: PUBLIC_PROFILES_TABLE }, (payload) => handleDiscoverProfileUpdated(payload, myId))
            .subscribe();
        }

        function handleNewDiscoverProfile(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.user_id || row.user_id === myId) return;
          if (row.deleted) return;
          if (!((row.name || '').trim() || (row.username || '').trim())) return;
          if (discoverPeople.some(p => p.id === row.user_id)) return;
          discoverPeople.push({
            id: row.user_id,
            name: row.name || 'Stittch member',
            username: row.username || '',
            sub: row.bio || '',
            icon: 'user',
            avatarBg: 'bg-blue-50',
            photo: (typeof isBlockedWith === 'function' && isBlockedWith(row.user_id)) ? null : (row.photo || null),
            requestSent: false,
            connected: false,
          });
          if (discoverPeopleLoaded) renderDiscoverList();
        }

        // A soft-deleted profile (the row stays so old chats keep the name, `deleted` is true)
        // should drop out of Discover right away, no reload needed.

        // ---- Live profile sync: when anyone edits their name/username/bio/photo, every place
        // that shows them (feed posts, glimpses, chats, contacts, discover, notifications) updates
        // right away for everyone else, with no refresh. ----
        let liveProfileRenderTimer = null;
        function applyLiveProfileUpdate(row, myId){
          if (!row || !row.user_id || row.deleted) return;
          const uid = row.user_id;
          const isMe = uid === myId;
          const newName = (row.name || '').trim();
          const newPhoto = row.photo || null;
          let changed = false;
          if (!isMe) {
            const dp = (typeof discoverPeople !== 'undefined') ? discoverPeople.find(p => p.id === uid) : null;
            if (dp) {
              if (newName && dp.name !== newName) { dp.name = newName; changed = true; }
              if ((row.username || '') !== dp.username) { dp.username = row.username || ''; changed = true; }
              dp.sub = row.bio || '';
              if (dp.photo !== newPhoto) { dp.photo = newPhoto; changed = true; }
            }
          }
          if (typeof feedPosts !== 'undefined') {
            feedPosts.forEach(p => {
              if (p.authorId === uid) {
                if (newName && p.name !== newName) { p.name = newName; changed = true; }
                if (!isMe && p.photo !== newPhoto) { p.photo = newPhoto; changed = true; }
              }
              if (Array.isArray(p.commentsList)) p.commentsList.forEach(c => {
                if (c && c.userId === uid) {
                  if (newName && !isMe && c.name !== newName) { c.name = newName; changed = true; }
                  if (!isMe && c.photo !== newPhoto) { c.photo = newPhoto; changed = true; }
                }
              });
              if (Array.isArray(p.taggedUsers)) p.taggedUsers.forEach(t => {
                if (t && String(t.id) === String(uid) && row.username && t.username !== row.username) { /* handle stays as typed in the caption */ }
              });
            });
          }
          if (!isMe && typeof stories !== 'undefined') {
            stories.forEach(s => { if (!s.mine && s.id === uid) { if (newName) s.name = newName; s.photo = newPhoto; changed = true; } });
          }
          if (!isMe && typeof convoArrays === 'function' && typeof convoMeta !== 'undefined') {
            convoArrays().flat().forEach(c => {
              const meta = convoMeta[c.id];
              if (!meta || meta.otherUserId !== uid) return;
              if (newName && c.name !== newName) { c.name = newName; meta.name = newName; changed = true; }
              if (c.photo !== newPhoto) { c.photo = newPhoto; meta.photo = newPhoto; changed = true; }
              if (row.username) meta.username = row.username;
            });
          }
          if (!isMe && typeof notifData !== 'undefined' && newName) {
            notifData.forEach(n => { if (n.otherUserId === uid && n.type !== 'message' && n.name !== newName) { n.name = newName; changed = true; } });
          }
          if (!changed) return;
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          if (liveProfileRenderTimer) clearTimeout(liveProfileRenderTimer);
          liveProfileRenderTimer = setTimeout(() => {
            liveProfileRenderTimer = null;
            try {
              const ov = document.getElementById('overlay');
              const overlayOpen = ov && !ov.classList.contains('hidden');
              if (overlayOpen) {
                if (currentOverlayKind === 'discover' && typeof renderDiscoverList === 'function') renderDiscoverList();
                else if (currentOverlayKind === 'notifications' && typeof renderNotifTab === 'function') renderNotifTab();
                else if (currentOverlayKind === 'myContacts' && typeof myContactsHTML === 'function') ov.innerHTML = myContactsHTML();
                return;
              }
              if (currentTab === 0 && typeof renderFeed === 'function') renderFeed();
              else if (currentTab === 3 && typeof renderInboxTab === 'function') renderInboxTab();
            } catch (e) {}
          }, 250);
        }

        function handleDiscoverProfileUpdated(payload, myId){
          const row = payload && payload.new;
          if (row && !row.deleted) applyLiveProfileUpdate(row, myId);
          if (!row || !row.user_id || row.user_id === myId) return;
          if (row.deleted) {
            const before = discoverPeople.length;
            discoverPeople = discoverPeople.filter(p => p.id !== row.user_id);
            if (discoverPeople.length !== before && discoverPeopleLoaded) renderDiscoverList();
          }
        }

        let discoverPeoplePollInterval = null;
        function startDiscoverPeoplePolling(){
          if (discoverPeoplePollInterval) return;
          discoverPeoplePollInterval = setInterval(() => {
            if (document.hidden) return;
            const sb = getSupabaseClient();
            if (!sb) return;
            loadDiscoverPeople().catch(() => {});
          }, 90000);
        }

        async function loadDiscoverPeople(retryCount){
          discoverLoadError = false;
          const sb = getSupabaseClient();
          if (!sb) {
            // The Supabase client can still be spinning up the moment Discover first opens (or briefly
            // during a connectivity blip)
            const attempt = retryCount || 0;
            if (attempt < 12) {
              setTimeout(() => loadDiscoverPeople(attempt + 1), 400);
              return;
            }
            discoverLoadError = true;
            discoverPeopleLoaded = true;
            renderDiscoverList();
            return;
          }
          const withTimeout = (promise) => Promise.race([
            promise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10000)),
          ]);
          try {
            const [{ data: userRes }, { data, error }] = await withTimeout(Promise.all([
              sb.auth.getUser(),
              sb.from(PUBLIC_PROFILES_TABLE).select('*').or('deleted.is.null,deleted.eq.false')
                // Most recently active first, capped: loading every profile ever made doesn't scale.
                .order('last_active', { ascending: false, nullsFirst: false }).limit(500),
            ]));
            const me = userRes && userRes.user;
            if (error || !data) { discoverLoadError = true; discoverPeopleLoaded = true; renderDiscoverList(); return; }
            let sentTo = new Set();
            let connectedIds = new Set();
            if (me) {
              const [{ data: fromRows }, { data: toRows }] = await withTimeout(Promise.all([
                sb.from(CONNECTION_REQUESTS_TABLE).select('to_user, status').eq('from_user', me.id),
                sb.from(CONNECTION_REQUESTS_TABLE).select('from_user, status').eq('to_user', me.id),
              ]));
              sentTo = new Set((fromRows || []).filter(r => r.status === 'pending').map(r => r.to_user));
              connectedIds = new Set([
                ...(fromRows || []).filter(r => r.status === 'accepted').map(r => r.to_user),
                ...(toRows || []).filter(r => r.status === 'accepted').map(r => r.from_user),
              ]);
            }
            discoverPeople = data
              .filter(row => !me || row.user_id !== me.id)
              .filter(row => !row.deleted)
              .filter(row => (row.name || '').trim() || (row.username || '').trim())
              .map(row => ({
                id: row.user_id,
                name: row.name || 'Stittch member',
                username: row.username || '',
                sub: row.bio || '',
                icon: 'user',
                avatarBg: 'bg-blue-50',
                photo: (typeof isBlockedWith === 'function' && isBlockedWith(row.user_id)) ? null : (row.photo || null),
                requestSent: sentTo.has(row.user_id),
                connected: connectedIds.has(row.user_id),
              }));
            discoverPeopleLoaded = true;
            renderDiscoverList();
          } catch (e) { discoverLoadError = true; discoverPeopleLoaded = true; renderDiscoverList(); }
        }

        // ---- Discover (suggested people) list ----
        function removeFromDiscover(userId){
          if (!userId) return;
          const p = discoverPeople.find(p => p.id === userId);
          if (!p) return;
          p.connected = true;
          p.requestSent = false;
          if (discoverPeopleLoaded) renderDiscoverList();
        }

        function renderDiscoverList(){
          const list = document.getElementById('discover-people-list');
          if (list) list.innerHTML = list.hasAttribute('data-ds') ? dsBodyHTML() : discoverPeopleHTML();
          if (typeof newsPeopleResultsRender === 'function') newsPeopleResultsRender();
        }

        function retryLoadDiscoverPeople(){
          discoverPeopleLoaded = false;
          renderDiscoverList();
          loadDiscoverPeople();
        }

        // ================= Search redesign (phone search screen + desktop Discover panel) =================
        // One round search field, Top / People / Posts chips, live suggestions and a Recent list.
        // The data (discoverPeople, feedVisiblePosts) and every action (connect, open profile, open story)
        // are the existing ones; only the look and the Recent list are new.
        let discoverSearchTab = 'top';
        let dsRecentExpanded = false;
        let dsSuggList = [];
        const DS_RECENT_KEY = 'stitch_recent_searches_v1';
        const DS_RECENT_SHOWN = 5;
        const DS_ICONS = {
          search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
          back: '<path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4"/>',
          close: '<path d="M6 6l12 12M18 6L6 18"/>',
          clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
          arrow: '<path d="M7 17L17 7M9 7h8v8"/>',
          send: '<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>'
        };
        function dsIcon(n, size){
          const z = size || 18;
          return `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DS_ICONS[n] || ''}</svg>`;
        }
        function dsRecents(){
          try { const r = JSON.parse(localStorage.getItem(DS_RECENT_KEY) || '[]'); return Array.isArray(r) ? r : []; } catch (e) { return []; }
        }
        function dsSaveRecents(list){
          try { localStorage.setItem(DS_RECENT_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) {}
        }
        function dsAddRecent(entry){
          if (!entry) return;
          const key = entry.t === 'p' ? 'p:' + entry.id : 'q:' + String(entry.q || '').toLowerCase();
          const list = dsRecents().filter(r => (r.t === 'p' ? 'p:' + r.id : 'q:' + String(r.q || '').toLowerCase()) !== key);
          list.unshift(entry);
          dsSaveRecents(list);
        }
        function dsRemoveRecent(i){
          const list = dsRecents(); list.splice(i, 1); dsSaveRecents(list); dsRefresh();
        }
        function dsRecentAction(){
          const n = dsRecents().length;
          if (n > DS_RECENT_SHOWN && !dsRecentExpanded) { dsRecentExpanded = true; dsRefresh(); return; }
          dsSaveRecents([]); dsRecentExpanded = false; dsRefresh();
        }
        function dsUseRecent(i){
          const r = dsRecents()[i];
          if (!r) return;
          if (r.t === 'p') { openPersonProfileFromDiscover(r.id); return; }
          dsSetQuery(r.q, true);
        }
        function dsInitials(name){
          const parts = String(name || '').replace(/^@/, '').trim().split(/\s+/).filter(Boolean);
          const s = parts.length >= 2 ? parts[0].charAt(0) + parts[parts.length - 1].charAt(0) : (parts[0] || 'S').slice(0, 2);
          return s.toUpperCase();
        }
        // Soft tint + deep text per person, stable for the same name, used when there is no photo
        function dsTint(seed){
          const tints = [['#fde7cf', '#b45309'], ['#d9f3e6', '#15803d'], ['#e4dbf7', '#6d28d9'], ['#d9e6fb', '#1d4ed8'], ['#fbdde6', '#be185d'], ['#d6f0f3', '#0e7490']];
          let h = 0; const s = String(seed || '');
          for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
          return tints[h % tints.length];
        }
        function dsAvatar(p, size){
          const z = size || 44;
          return `<span class="ph-av ds-av" style="width:${z}px;height:${z}px;">${avatarMediaHTML(p.photo, p.icon || 'user', 'w-5 h-5', p.name || p.username)}</span>`;
        }
        function dsPersonRow(p){
          let action;
          if (p.connected) {
            action = `<span class="text-xs font-semibold px-4 py-2 rounded-full bg-gray-100 text-gray-400" style="border-radius:14px !important;corner-shape:squircle;">Connected</span>`;
          } else if (p.requestSent) {
            action = `<button type="button" onclick="event.stopPropagation();cancelConnectionRequest('${p.id}')" class="text-xs font-semibold px-4 py-2 rounded-full bg-gray-100 text-gray-600" style="border-radius:14px !important;corner-shape:squircle;">Cancel Request</button>`;
          } else {
            action = `<button type="button" onclick="event.stopPropagation();connectToDiscoverPerson('${p.id}')" class="text-xs font-semibold px-4 py-2 rounded-full" style="background:rgba(30,144,255,0.08);color:#1e90ff;border:1.5px solid #1e90ff;border-radius:14px !important;corner-shape:squircle;">Connect</button>`;
          }
          const handle = p.username ? escapeHtml(String(p.username).startsWith('@') ? p.username : '@' + p.username) : '';
          return `
            <div class="ds-row" onclick="dsOpenPerson('${p.id}')">
              ${dsAvatar(p)}
              <div class="ds-main">
                <div class="ds-name"><span>${escapeHtml(p.name)}</span>${typeof verifiedNameBadge === 'function' ? verifiedNameBadge(p.id) : ''}</div>
                <div class="ds-sub">${handle}${handle && p.sub ? ' · ' : ''}${escapeHtml(p.sub || '')}</div>
              </div>
              ${action}
            </div>`;
        }
        function dsOpenPerson(id){
          const p = discoverPeople.find(x => x.id === id);
          if (p) dsAddRecent({ t: 'p', id: p.id, name: p.name, username: p.username || '', photo: p.photo || null });
          openPersonProfileFromDiscover(id);
        }
        function dsPostRows(q, max){
          try {
            if (typeof feedVisiblePosts !== 'function') return '';
            const hits = feedVisiblePosts().filter(p => {
              if (p.uploading) return false;
              const hay = (((p.mine ? (profileData.name || p.name) : p.name) || '') + ' ' + (p.body || '') + ' ' + (p.mainWord || '') + ' ' + (Array.isArray(p.hashtags) ? p.hashtags.join(' ') : '')).toLowerCase();
              return hay.indexOf(q) > -1;
            }).slice(0, max);
            return hits.map(p => {
              const m = (typeof newsMediaItems === 'function') ? newsMediaItems(p)[0] : null;
              const thumb = m ? (m.isVideo ? `<video src="${m.url}#t=0.1" preload="metadata" muted playsinline tabindex="-1"></video>` : `<img src="${m.url}" loading="lazy" decoding="async" alt="" onerror="this.style.opacity=0">`) : '';
              const head = (typeof newsHeadline === 'function' ? newsHeadline(p) : '') || escapeHtml(String(p.body || '').slice(0, 80));
              const who = typeof newsAuthorName === 'function' ? newsAuthorName(p) : escapeHtml(p.name || '');
              const when = typeof formatPostTimeAgo === 'function' ? formatPostTimeAgo(p) : '';
              return `<button type="button" class="ds-post" onclick="dsOpenPost(${p.id})">
                <span class="ds-post-t"><b>${head}</b><small>${who}${when ? ' · ' + when : ''}</small></span>
                ${thumb ? `<span class="ds-post-img">${thumb}</span>` : ''}
              </button>`;
            }).join('');
          } catch (e) { return ''; }
        }
        function dsOpenPost(id){
          dsAddRecent({ t: 'q', q: (discoverSearchQuery || '').trim() });
          openStoryArticle(id);
        }
        // Up to two "did you mean" lines built from words people and posts already use
        function dsSuggestions(q){
          const out = []; const seen = new Set([q]);
          const add = w => { w = String(w || '').toLowerCase().replace(/[^\p{L}\p{N}' -]/gu, '').trim(); if (w.length > 1 && !seen.has(w) && w.startsWith(q)) { seen.add(w); out.push(w); } };
          discoverPeople.forEach(p => { String(p.name || '').split(/\s+/).forEach(add); });
          try { if (typeof feedVisiblePosts === 'function') feedVisiblePosts().slice(0, 80).forEach(p => String(p.mainWord || '').split(/\s+/).forEach(add)); } catch (e) {}
          return out.slice(0, 2);
        }
        function dsChipsHTML(){
          const tabs = [['top', 'Top'], ['people', 'People'], ['posts', 'Posts']];
          return `<div class="ds-chips">${tabs.map(t => `<button type="button" class="ds-chip${discoverSearchTab === t[0] ? ' on' : ''}" onclick="dsSetTab('${t[0]}')">${t[1]}</button>`).join('')}</div>`;
        }
        function dsSecHead(title, actionLabel, actionFn){
          return `<div class="ds-sec"><b>${title}</b>${actionLabel ? `<button type="button" onclick="${actionFn}">${actionLabel}</button>` : ''}</div>`;
        }
        function dsRecentHTML(){
          const all = dsRecents();
          if (!all.length) return '';
          const shown = dsRecentExpanded ? all : all.slice(0, DS_RECENT_SHOWN);
          const label = (all.length > DS_RECENT_SHOWN && !dsRecentExpanded) ? 'See all' : 'Clear all';
          const rows = shown.map((r, i) => {
            const x = `<button type="button" class="ds-x" aria-label="Remove" onclick="event.stopPropagation();dsRemoveRecent(${i})">${dsIcon('close', 16)}</button>`;
            if (r.t === 'p') {
              return `<div class="ds-row ds-row-recent" onclick="dsUseRecent(${i})">${dsAvatar(r)}<div class="ds-main"><div class="ds-name"><span>${escapeHtml(r.name)}</span></div>${r.username ? `<div class="ds-sub">${escapeHtml(String(r.username).startsWith('@') ? r.username : '@' + r.username)}</div>` : ''}</div>${x}</div>`;
            }
            return `<div class="ds-row ds-row-recent" onclick="dsUseRecent(${i})"><span class="ds-ic">${dsIcon('clock', 19)}</span><div class="ds-main"><div class="ds-name"><span>${escapeHtml(r.q)}</span></div></div>${x}</div>`;
          }).join('');
          return dsSecHead('Recent', label, 'dsRecentAction()') + rows;
        }
        // Everything under the search field. Empty field: Recent, then people you may know. Typing: chips + results.
        function dsBodyHTML(){
          const q = (discoverSearchQuery || '').trim().toLowerCase();
          if (!discoverPeopleLoaded) return `<div class="ds-empty">Loading people...</div>`;
          if (discoverLoadError) return `<div class="ds-empty">Couldn't load people right now.<br>Check your connection and try again.<div><button type="button" class="text-xs font-semibold px-4 py-2 rounded-full" style="margin-top:12px;background:rgba(30,144,255,0.08);color:#1e90ff;border:1.5px solid #1e90ff;" onclick="retryLoadDiscoverPeople()">Retry</button></div></div>`;
          if (!q) {
            const sugg = discoverPeople.filter(p => !p.connected).slice(0, 8);
            return dsRecentHTML() + (sugg.length ? dsSecHead('People you may know') + sugg.map(dsPersonRow).join('') : `<div class="ds-empty">No one else has signed up yet. Once they do, they'll show up here.</div>`);
          }
          const people = discoverPeople.filter(p =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.sub || '').toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q.replace(/^@/, '')));
          const tab = discoverSearchTab;
          let html = dsChipsHTML();
          if (tab === 'people') {
            html += people.length ? people.map(dsPersonRow).join('') : '';
          } else if (tab === 'posts') {
            html += dsPostRows(q, 20);
          } else {
            dsSuggList = dsSuggestions(q);
            const sg = dsSuggList.map((w, i) => `<div class="ds-row ds-row-sugg" onclick="dsPickSugg(${i})"><span class="ds-ic">${dsIcon('search', 18)}</span><div class="ds-main"><div class="ds-name"><span>${escapeHtml(w)}</span></div></div><span class="ds-go">${dsIcon('arrow', 15)}</span></div>`).join('');
            const postsAll = dsPostRows(q, 4);
            const postCount = (postsAll.match(/<button/g) || []).length;
            html += sg;
            if (people.length) html += dsSecHead('People', people.length > 3 ? 'See all' : '', "dsSetTab('people')") + people.slice(0, 3).map(dsPersonRow).join('');
            if (postCount) html += dsSecHead('Posts', postCount > 3 ? 'See all' : '', "dsSetTab('posts')") + dsPostRows(q, 3);
          }
          const hasAny = tab === 'people' ? people.length : (tab === 'posts' ? dsPostRows(q, 1) : (people.length || dsPostRows(q, 1) || dsSuggList.length));
          if (!hasAny) html += `<div class="ds-empty">Nothing found for "${escapeHtml(discoverSearchQuery)}".<br><small>Try a name, a school or a field.</small></div>`;
          return html;
        }
        // The field itself: back arrow (phone), round input, clear, send
        function dsFieldHTML(opts){
          opts = opts || {};
          const has = !!(discoverSearchQuery || '').length;
          const phone = !!opts.back;
          return `
            <div class="ds-fieldrow${opts.panel ? ' ds-panel' : ''}">
              ${phone ? `<button type="button" class="ds-back" aria-label="Back" onclick="overlayGoBack()">${dsIcon('back', 24)}</button>` : ''}
              <div class="ds-field ds-field">
                <span class="ds-lead" id="ds-lead" data-hide="${phone ? 1 : 0}" style="${phone && has ? 'display:none;' : ''}">${dsIcon('search', 19)}</span>
                <span class="ds-inwrap"><input id="discover-search-input" class="ds-input bg-transparent" type="text" enterkeyhint="search" inputmode="search" value="${escapeHtml(discoverSearchQuery)}" oninput="onDiscoverSearchInput(this.value)" onkeydown="dsKey(event)" placeholder="Search people, posts, school, field..." autocomplete="off" autocapitalize="off" spellcheck="false"></span>
                <button type="button" class="ds-clear" id="ds-clear" aria-label="Clear" style="${has ? '' : 'display:none;'}" onclick="dsSetQuery('', false, true)">${dsIcon('close', 16)}</button>
              </div>
              ${phone ? `<button type="button" class="ds-send" id="ds-send" aria-label="Search" style="${has ? '' : 'display:none;'}" onclick="dsCommit()">${dsIcon('send', 24)}</button>` : ''}
            </div>`;
        }
        function dsRefresh(){
          document.querySelectorAll('#discover-people-list[data-ds]').forEach(el => { el.innerHTML = dsBodyHTML(); });
          const has = !!(discoverSearchQuery || '').length;
          const c = document.getElementById('ds-clear'); if (c) c.style.display = has ? '' : 'none';
          const s = document.getElementById('ds-send'); if (s) s.style.display = has ? '' : 'none';
          const l = document.getElementById('ds-lead'); if (l && l.getAttribute('data-hide') === '1') l.style.display = has ? 'none' : '';
        }
        function dsPickSugg(i){ if (dsSuggList[i]) dsSetQuery(dsSuggList[i], true); }
        function dsSetTab(t){ discoverSearchTab = t; dsRefresh(); }
        function dsSetQuery(q, commit, focus){
          const inp = document.getElementById('discover-search-input');
          if (inp) inp.value = q;
          const top = document.querySelector('.dtop-search input'); if (top && top.value !== q) top.value = q;
          if (!q) discoverSearchTab = 'top';
          onDiscoverSearchInput(q);
          if (commit) dsAddRecent({ t: 'q', q });
          if (focus && inp) inp.focus();
        }
        function dsCommit(){
          const q = (discoverSearchQuery || '').trim();
          if (q) dsAddRecent({ t: 'q', q });
          const inp = document.getElementById('discover-search-input'); if (inp) inp.blur();
        }
        function dsKey(e){ if (e && e.key === 'Enter') { e.preventDefault(); dsCommit(); } }
        // ================= end search redesign =================

        function discoverHTML(){
          dsRecentExpanded = false; discoverSearchTab = 'top';
          return `
            <div class="flex-shrink-0 w-full ds-head">
              <div class="max-w-2xl mx-auto">${dsFieldHTML({ back: true })}</div>
            </div>
            <div class="ds-scroll overflow-y-auto no-scrollbar flex-1">
              <div class="max-w-2xl mx-auto px-5 pb-8">
                <div id="discover-people-list" data-ds="1">${dsBodyHTML()}</div>
              </div>
            </div>`;
        }

        function discoverLoadingHTML(){
          return `<div class="text-center text-gray-400 text-sm py-10">Loading people...</div>`;
        }

        function discoverPeopleHTML(){
          if (!discoverPeopleLoaded) {
            return discoverLoadingHTML();
          }
          if (discoverLoadError) {
            return `
              <div class="text-center text-gray-400 text-sm py-10">
                Couldn't load people right now.<br>Check your connection and try again.
                <div class="mt-3"><button onclick="retryLoadDiscoverPeople()" class="text-xs font-semibold px-4 py-2 rounded-full" style="background:rgba(30,144,255,0.08);color:#1e90ff;border:1.5px solid #1e90ff;">Retry</button></div>
              </div>`;
          }
          const q = discoverSearchQuery.trim().toLowerCase();
          const pool = discoverPeople;
          const filtered = q ? pool.filter(p =>
            p.name.toLowerCase().includes(q) ||
            p.sub.toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q.replace(/^@/, ''))
          ) : pool;
          const postsHtml = q ? discoverPostsHTML(q) : '';
          if (!filtered.length && q) return (postsHtml ? '' : `<div class="text-center text-gray-400 text-sm py-10">Nothing found for "${escapeHtml(discoverSearchQuery)}".</div>`) + postsHtml;
          if (!filtered.length) return `<div class="text-center text-gray-400 text-sm py-10">No one else has signed up yet -- once they do, they'll show up here.</div>`;
          return filtered.map(p => personCard(p)).join('') + postsHtml;
        }
        // Posts that match the Discover search (same idea as the Home search on phones): headline, author and picture
        function discoverPostsHTML(q){
          try {
            if (typeof feedVisiblePosts !== 'function') return '';
            const hits = feedVisiblePosts().filter(p => {
              if (p.uploading) return false;
              const hay = (((p.mine ? (profileData.name || p.name) : p.name) || '') + ' ' + (p.body || '') + ' ' + (p.mainWord || '') + ' ' + (Array.isArray(p.hashtags) ? p.hashtags.join(' ') : '')).toLowerCase();
              return hay.indexOf(q) > -1;
            }).slice(0, 8);
            if (!hits.length) return '';
            const rows = hits.map(p => {
              const m = (typeof newsMediaItems === 'function') ? newsMediaItems(p)[0] : null;
              const thumb = m ? (m.isVideo ? `<video src="${m.url}#t=0.1" preload="metadata" muted playsinline tabindex="-1" style="width:100%;height:100%;object-fit:cover;"></video>` : `<img alt="Post image" src="${m.url}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.opacity=0">`) : '';
              const head = (typeof newsHeadline === 'function' ? newsHeadline(p) : '') || escapeHtml(String(p.body || '').slice(0, 80));
              const who = typeof newsAuthorName === 'function' ? newsAuthorName(p) : escapeHtml(p.name || '');
              const when = typeof formatPostTimeAgo === 'function' ? formatPostTimeAgo(p) : '';
              return `<button type="button" onclick="openStoryArticle(${p.id})" class="w-full flex items-center gap-3 text-left" style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,0.08);">
                <div style="flex:1;min-width:0;"><div class="text-sm font-semibold" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;">${head}</div><div class="text-xs text-gray-400" style="margin-top:3px;">${who}${when ? ' · ' + when : ''}</div></div>
                ${thumb ? `<div style="width:56px;height:56px;border-radius:10px;overflow:hidden;flex:none;background:#e5e9f2;">${thumb}</div>` : ''}
              </button>`;
            }).join('');
            return `<div class="w-full" style="margin-top:14px;"><div class="font-semibold text-sm" style="margin-bottom:2px;">Posts</div>${rows}</div>`;
          } catch (e) { return ''; }
        }

        let discoverSearchInterestTimer = null;
        function onDiscoverSearchInput(val){
          discoverSearchQuery = val;
          const list = document.getElementById('discover-people-list');
          if (list) list.innerHTML = list.hasAttribute('data-ds') ? dsBodyHTML() : discoverPeopleHTML();
          { const tp = document.getElementById('dtop-search-input'); if (tp && tp.value !== val) tp.value = val; }
          { const c = document.getElementById('ds-clear'); if (c) c.style.display = val ? '' : 'none'; const sn = document.getElementById('ds-send'); if (sn) sn.style.display = val ? '' : 'none'; const ld = document.getElementById('ds-lead'); if (ld && ld.getAttribute('data-hide') === '1') ld.style.display = val ? 'none' : ''; }
          // Debounced so we record what the person actually searched for (a pause in typing), not
          // every half-typed keystroke, as a signal for which "Suggested for you" videos are
          if (discoverSearchInterestTimer) clearTimeout(discoverSearchInterestTimer);
          discoverSearchInterestTimer = setTimeout(() => {
            if (typeof recordContentInterestTerms === 'function') recordContentInterestTerms(val);
          }, 600);
        }

        function personCard(p){
          // Falls back to the silhouette placeholder when the photo can't load (e.g. offline and not
          // cached yet) instead of showing the browser's broken-image icon
          const avatarInner = avatarMediaHTML(p.photo, p.icon || 'user', 'w-5 h-5', p.name || p.username);
          let actionHTML;
          if (p.connected) {
            actionHTML = `<span class="text-xs font-semibold px-4 py-2 rounded-full bg-gray-100 text-gray-400" style="border-radius:14px !important;corner-shape:squircle;">Connected</span>`;
          } else if (p.requestSent) {
            actionHTML = `<button onclick="cancelConnectionRequest('${p.id}')" class="text-xs font-semibold px-4 py-2 rounded-full bg-gray-100 text-gray-600" style="border-radius:14px !important;corner-shape:squircle;">Cancel Request</button>`;
          } else {
            actionHTML = `<button onclick="connectToDiscoverPerson('${p.id}')" class="text-xs font-semibold px-4 py-2 rounded-full" style="background:rgba(30,144,255,0.08);color:#1e90ff;border:1.5px solid #1e90ff;border-radius:14px !important;corner-shape:squircle;">Connect</button>`;
          }
          return `
            <div class="w-full flex items-center gap-4" style="padding:10px 0;margin-bottom:5px;border-bottom:1px solid rgba(0,0,0,0.08);">
              <button onclick="openPersonProfileFromDiscover('${p.id}')" class="ph-av w-11 h-11 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">${avatarInner}</button>
              <div class="flex-1 min-w-0 cursor-pointer text-left" onclick="openPersonProfileFromDiscover('${p.id}')">
                <div class="font-semibold text-sm truncate flex items-center gap-1"><span class="truncate">${escapeHtml(p.name)}</span>${typeof verifiedNameBadge === 'function' ? verifiedNameBadge(p.id) : ''}</div>
                <div class="text-xs text-gray-500 truncate">${p.username ? escapeHtml(p.username) : ''}${p.username && p.sub ? ' · ' : ''}${escapeHtml(p.sub)}</div>
              </div>
              ${actionHTML}
            </div>`;
        }

        // Tracks toUserId values with a send in flight, so a double tap on Connect
        // can't create two pending rows for the same person.
        const connectionRequestSendsInFlight = new Set();
        // Adds a request I just sent to the Requests > Sent list right away
        function addOptimisticSentRequest(toUserId, message){
          let p = null;
          try {
            p = (typeof discoverPeople !== 'undefined' && discoverPeople.find(x => x.id === toUserId))
              || (typeof viewedProfile !== 'undefined' && viewedProfile && viewedProfile.id === toUserId ? viewedProfile : null);
            if (!p && typeof feedPosts !== 'undefined' && Array.isArray(feedPosts)) {
              const fp = feedPosts.find(x => x.authorId === toUserId);
              if (fp) p = { name: fp.author || fp.authorName, username: fp.authorUsername, photo: fp.authorPhoto };
            }
          } catch (e) {}
          const tmpId = 'pending-' + toUserId;
          const msg = (message || '').trim();
          const entry = {
            id: tmpId,
            optimistic: true,
            connectionRequestId: null,
            otherUserId: toUserId,
            icon: 'user',
            avatarBg: 'bg-blue-50',
            name: (p && (p.name || p.username)) || 'Stittch member',
            username: (p && p.username) || '',
            photo: (p && p.photo) || null,
            preview: msg ? `You: "${msg}"` : '',
            time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          };
          sentRequestConvos.unshift(entry);
          convoMeta[tmpId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: entry.photo, preview: 'Request sent', otherUserId: toUserId };
          renderInboxTab();
          return entry;
        }

        async function sendConnectionRequestTo(toUserId, message){
          // Guard against duplicate requests / duplicate network rows: if we're already connected to
          // this person, or already have a request pending to them (per our local, server-synced
          if (typeof isUserInMyNetwork === 'function' && isUserInMyNetwork(toUserId)) return true;
          if (typeof isConnectionRequestPendingTo === 'function' && isConnectionRequestPendingTo(toUserId)) return true;
          if (connectionRequestSendsInFlight.has(toUserId)) return true;
          connectionRequestSendsInFlight.add(toUserId);
          // Flip every Connect tag for this person to Pending right away, rather than only the one
          // the request was sent from
          setConnectionTagEverywhere(toUserId, true);
          // Show it in Messaging > Requests > Sent immediately, before the server round-trip
          const optimisticEntry = addOptimisticSentRequest(toUserId, message);
          const dropOptimistic = () => {
            const i = sentRequestConvos.indexOf(optimisticEntry);
            if (i !== -1) { sentRequestConvos.splice(i, 1); delete convoMeta[optimisticEntry.id]; renderInboxTab(); }
          };
          const sb = getSupabaseClient();
          if (!sb) { dropOptimistic(); setConnectionTagEverywhere(toUserId, false); connectionRequestSendsInFlight.delete(toUserId); return false; }
          try {
            const { data: userRes } = await sb.auth.getUser();
            const me = userRes && userRes.user;
            if (!me) { dropOptimistic(); setConnectionTagEverywhere(toUserId, false); return false; }
            // The request goes out right away. This account's name/photo are saved to the public profile
            // alongside it, and the other app re-checks the name a moment later.
            if (typeof syncPublicProfile === 'function') { syncPublicProfile().catch(() => {}); }
            // Belt-and-suspenders check against the DB itself, in case our local
            // sentRequestConvos/network state hasn't caught up yet (e.g. right after app load, before
            const { data: existing } = await sb.from(CONNECTION_REQUESTS_TABLE)
              .select('id')
              .eq('from_user', me.id)
              .eq('to_user', toUserId)
              .eq('status', 'pending')
              .maybeSingle();
            if (existing) { optimisticEntry.optimistic = false; optimisticEntry.connectionRequestId = existing.id; optimisticEntry.id = existing.id; return true; }
            const newReqId = 'req' + Date.now() + Math.random().toString(36).slice(2,6);
            const { error } = await sb.from(CONNECTION_REQUESTS_TABLE).insert({
              id: newReqId,
              from_user: me.id,
              to_user: toUserId,
              status: 'pending',
              message: (message || '').trim() || null,
            });
            if (error) { console.warn('sendConnectionRequestTo failed:', error); dropOptimistic(); setConnectionTagEverywhere(toUserId, false); }
            else if (typeof loadMyPendingOutgoingRequests === 'function') {
              // Promote the optimistic row to the real one so the reloader doesn't duplicate or drop it
              delete convoMeta[optimisticEntry.id];
              optimisticEntry.optimistic = false;
              optimisticEntry.connectionRequestId = newReqId;
              optimisticEntry.id = newReqId;
              convoMeta[newReqId] = { icon: optimisticEntry.icon, avatarBg: optimisticEntry.avatarBg, name: optimisticEntry.name, username: optimisticEntry.username, photo: optimisticEntry.photo, preview: 'Request sent', otherUserId: toUserId };
              queueSaveUserState();
              await loadMyPendingOutgoingRequests();
              if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates();
            }
            // Make sure this account's name/username/photo are in PUBLIC_PROFILES_TABLE before the
            // recipient looks at the request
            if (!error && typeof syncPublicProfile === 'function') { syncPublicProfile().catch(() => {}); }
            return !error;
          } catch (e) { console.warn('sendConnectionRequestTo threw:', e); dropOptimistic(); setConnectionTagEverywhere(toUserId, false); return false; }
          finally { connectionRequestSendsInFlight.delete(toUserId); }
        }

        async function cancelMyConnectionRequestTo(toUserId){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            // FIX: this used to run a plain .delete() against connection_requests filtered to
            // from_user = me
            const { error } = await sb.rpc('cancel_connection_request', { target_user: toUserId });
            if (error) { console.warn('cancelMyConnectionRequestTo failed:', error); }
            else {
              const idx = sentRequestConvos.findIndex(c => c.otherUserId === toUserId);
              if (idx !== -1) { sentRequestConvos.splice(idx, 1); queueSaveUserState(); renderInboxTab(); }
              syncConnectNotif({ otherUserId: toUserId }, 'remove');
              if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates();
            }
            return !error;
          } catch (e) { console.warn('cancelMyConnectionRequestTo threw:', e); return false; }
        }

        // Every place a person's Connect/Pending status can be shown
        function setConnectionTagEverywhere(userId, sent){
          const dp = discoverPeople.find(p => p.id === userId);
          if (dp) dp.requestSent = sent;
          if (typeof feedPosts !== 'undefined' && Array.isArray(feedPosts)) {
            feedPosts.forEach(p => { if (p.authorId === userId) p.connectRequestSent = sent; });
          }
          if (typeof viewedProfile !== 'undefined' && viewedProfile) {
            if (viewedProfile.id === userId) viewedProfile.requestSent = sent;
            if (Array.isArray(viewedProfile.network)) {
              const m = viewedProfile.network.find(x => x.id === userId);
              if (m) m.requestSent = sent;
            }
          }
          if (typeof personProfileCache !== 'undefined') {
            Object.keys(personProfileCache).forEach(id => {
              const entry = personProfileCache[id];
              if (!entry) return;
              if (entry.details && entry.details.id === userId) entry.details.requestSent = sent;
              if (entry.network && Array.isArray(entry.network.network)) {
                entry.network.network.forEach(m => { if (m.id === userId) m.requestSent = sent; });
              }
            });
          }
          // Re-render whatever of the above is actually on screen right now.
          const feedListEl = document.getElementById('feed-list');
          if (feedListEl && typeof renderFeed === 'function') renderFeed();
          const discoverListEl = document.getElementById('discover-people-list');
          if (discoverListEl && typeof discoverPeopleHTML === 'function') discoverListEl.innerHTML = discoverPeopleHTML();
          const ov = document.getElementById('overlay');
          if (ov && typeof currentOverlayKind !== 'undefined') {
            if (currentOverlayKind === 'personProfile' && typeof personProfileHTML === 'function') ov.innerHTML = personProfileHTML();
            if (currentOverlayKind === 'personNetwork' && typeof personNetworkHTML === 'function') ov.innerHTML = personNetworkHTML();
          }
        }

        function clearRequestSentLocally(userId){
          setConnectionTagEverywhere(userId, false);
        }

        async function connectToDiscoverPerson(id){
          const p = discoverPeople.find(x => x.id === id);
          if (!p || p.connected || p.requestSent) return;
          p.requestSent = true; 
          const list = document.getElementById('discover-people-list');
          if (list) list.innerHTML = discoverPeopleHTML();
          if (typeof newsPeopleResultsRender === 'function') newsPeopleResultsRender();
          const ok = await sendConnectionRequestTo(id);
          if (!ok) { p.requestSent = false; if (list) list.innerHTML = discoverPeopleHTML(); if (typeof newsPeopleResultsRender === 'function') newsPeopleResultsRender(); }
        }

        async function cancelConnectionRequest(id){
          const p = discoverPeople.find(x => x.id === id);
          if (!p || !p.requestSent) return;
          p.requestSent = false; 
          const list = document.getElementById('discover-people-list');
          if (list) list.innerHTML = discoverPeopleHTML();
          if (typeof newsPeopleResultsRender === 'function') newsPeopleResultsRender();
          const ok = await cancelMyConnectionRequestTo(id);
          if (!ok) { p.requestSent = true; if (list) list.innerHTML = discoverPeopleHTML(); if (typeof newsPeopleResultsRender === 'function') newsPeopleResultsRender(); return; }
          clearRequestSentLocally(id);
        }

        let viewedProfile = null; 

        const personProfileCache = {};
        const PERSON_PROFILE_CACHE_MS = 2 * 60 * 1000;

        async function openPersonProfile(userId, fallback){
          if (!userId) return;
          // Looking someone up counts as a real interest signal for the "Suggested for you" videos
          // elsewhere in the feed
          if (typeof recordContentInterestAuthor === 'function') recordContentInterestAuthor(userId);
          if (typeof recordProfileView === 'function') recordProfileView(userId);
          viewedProfile = Object.assign({
            id: userId, name: 'Stittch member', username: '', pronouns: '', bio: '', links: [],
            icon: 'user', avatarBg: 'bg-blue-50', photo: null,
            connected: isUserInMyNetwork(userId), requestSent: false, loaded: false,
            network: [], networkLoaded: false, networkCount: null,
          }, fallback || {});
          personProfileTab = 'videos';
          personProfileMenuOpen = false;
          { const stale = document.getElementById('pp-menu-host'); if (stale) stale.remove(); }

          const cached = personProfileCache[userId];
          const isFresh = cached && (Date.now() - cached.ts) < PERSON_PROFILE_CACHE_MS;
          if (cached) {
            Object.assign(viewedProfile, cached.details, cached.network);
          }
          openOverlay('personProfile');
          // Safety net: if either lookup hangs (poor connection), stop showing the skeleton after 8s
          // and show what we have rather than leaving the screen empty forever
          setTimeout(() => {
            if (viewedProfile && viewedProfile.id === userId && !(viewedProfile.loaded && viewedProfile.networkLoaded)) {
              viewedProfile.loaded = true; viewedProfile.networkLoaded = true;
              renderPersonProfile();
            }
          }, 8000);

          if (!isFresh) { loadPersonProfileDetails(userId); loadPersonNetwork(userId); }
          else { loadPersonProfileDetails(userId, true); loadPersonNetwork(userId, true); }
          const myId = await getCurrentUserId();
          if (myId && userId === myId && viewedProfile && viewedProfile.id === userId) {
            closeOverlay();
            if (typeof currentTab !== 'undefined' && currentTab === 2) {
              openOverlay('myFullProfile');
            } else {
              switchTab(4);
            }
          }
        }

        // ---- Other user's profile (view/connect/message) ----
        function openPersonProfileForConvo(convoId){
          const meta = convoMeta[convoId];
          if (!meta) return;
          // Tapping the header on a group conversation should open the group's own profile (name,
          // photo, members) instead of a person's profile
          if (meta.icon === 'users') { openConvoProfile(); return; }
          if (!meta.otherUserId) return;
          // The chat list row holds the freshest name/username; convoMeta can still say "Stittch member"
          let live = null;
          try { live = convoArrays().flat().find(c => c.id === convoId) || null; } catch (e) {}
          const real = v => (v && v !== 'Stittch member' && v !== 'Stitch member' && v !== 'Someone') ? v : '';
          openPersonProfile(meta.otherUserId, {
            name: real(live && live.name) || real(meta.name) || 'Stittch member',
            username: (live && live.username) || meta.username || '',
            photo: (live && live.photo) || meta.photo,
            icon: meta.icon, avatarBg: meta.avatarBg
          });
        }

        function openPersonProfileFromDiscover(id){
          // Desktop: Discover lives in the side panel, which stays open beside the page. Back must return straight
          // to the page the person started from (or close the overlay), not open a separate Discover page first.
          const discoverIsPanel = window.innerWidth >= 1100 && typeof rightPanelMode !== 'undefined' && (rightPanelMode === 'discover' || rightPanelMode === 'profile');
          if (discoverIsPanel) {
            const k = (typeof currentOverlayKind !== 'undefined') ? currentOverlayKind : null;
            overlayReturnTo = (k && k !== 'discover' && k !== 'personProfile' && k !== 'personNetwork') ? k : null;
          } else {
            overlayReturnTo = 'discover';
          }
          const p = discoverPeople.find(x => x.id === id);
          if (!p) { openPersonProfile(id); return; }
          openPersonProfile(id, { name: p.name, username: p.username, photo: p.photo, icon: p.icon, avatarBg: p.avatarBg });
        }

        async function loadPersonProfileDetails(userId, background){
          const sb = getSupabaseClient();
          if (!sb) { if (viewedProfile && viewedProfile.id === userId) { viewedProfile.loaded = true; renderPersonProfile(); } return; }
          try {
            const me = await getCachedAuthUser();
            const [{ data: row }, { data: fromRows, error: fromErr }, { data: toRows, error: toErr }] = await Promise.all([
              sb.from(PUBLIC_PROFILES_TABLE).select('*').eq('user_id', userId).maybeSingle(),
              me ? sb.from(CONNECTION_REQUESTS_TABLE).select('to_user,status').eq('from_user', me.id).eq('to_user', userId) : Promise.resolve({ data: [] }),
              me ? sb.from(CONNECTION_REQUESTS_TABLE).select('from_user,status').eq('to_user', me.id).eq('from_user', userId) : Promise.resolve({ data: [] }),
            ]);
            // Keep the verified list in step with what the server says about this person
            if (row && typeof row.verified === 'boolean' && typeof verifiedUserIds !== 'undefined') {
              if (row.verified) verifiedUserIds.add(String(userId)); else verifiedUserIds.delete(String(userId));
            }
            const existing = (viewedProfile && viewedProfile.id === userId) ? viewedProfile : null;
            const acceptedEitherWay = [...(fromRows || []), ...(toRows || [])].some(r => r.status === 'accepted');
            const details = {
              name: (row && row.name) || ((existing && existing.name && existing.name !== 'Stittch member' && existing.name !== 'Stitch member') ? existing.name : '') || (row && row.username) || (existing && existing.name) || 'Stittch member',
              username: (row && row.username) || (existing && existing.username) || '',
              pronouns: (row && row.pronouns) || (existing && existing.pronouns) || '',
              bio: (row && row.bio) || '',
              photo: isBlockedWith(userId) ? null : ((row && row.photo) || (existing && existing.photo) || null),
              links: (row && Array.isArray(row.links)) ? row.links : [],
              // Server is the source of truth: if the other person removed the connection, local network
              // state is stale and must not keep showing them as connected
              connected: (me && !fromErr && !toErr) ? (acceptedEitherWay || (hasRecentLocalConnection(userId) && isUserInMyNetwork(userId))) : isUserInMyNetwork(userId),
              requestSent: (fromRows || []).some(r => r.status === 'pending'),
              loaded: true,
            };
            // Let the photo finish loading before the skeleton comes down (max 2.5s).
            if (!background && details.photo) {
              await new Promise(resolve => {
                try {
                  const im = new Image();
                  im.onload = im.onerror = () => resolve();
                  im.src = details.photo;
                  setTimeout(resolve, 2500);
                } catch (e) { resolve(); }
              });
            }
            const prevCache = personProfileCache[userId];
            personProfileCache[userId] = { ts: Date.now(), network: prevCache ? prevCache.network : undefined, details };
            if (viewedProfile && viewedProfile.id === userId) {
              Object.assign(viewedProfile, details);
              if (!background || JSON.stringify(prevCache && prevCache.details) !== JSON.stringify(details)) {
                renderPersonProfile();
              }
            }
          } catch (e) {
            if (viewedProfile && viewedProfile.id === userId) { viewedProfile.loaded = true; renderPersonProfile(); }
          }
        }

        function renderPersonProfile(){
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'contact' && currentOverlayKind !== 'personProfile' && typeof renderRightPanelBody === 'function') { renderRightPanelBody(); return; }
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'personProfile') ov.innerHTML = personProfileHTML();
        }

        let personProfileTab = 'videos'; 

        function personProfileTabSwitch(tab){
          personProfileTab = tab;
          const bar = document.getElementById('person-profile-tabs');
          if (bar) bar.innerHTML = personProfileTabsHTML();
          const content = document.getElementById('person-profile-tab-content');
          if (content) content.innerHTML = personProfileTabContent();
        }

        function personProfileTabsHTML(){
          const tabBtn = (key, icon) => `
            <button onclick="personProfileTabSwitch('${key}')" class="flex-1 flex justify-center py-3 ${personProfileTab === key ? `border-b-2 border-[${ROYAL}] text-[${NAVY}]` : 'text-gray-400'}">${Icon(icon,'w-5 h-5')}</button>`;
          return tabBtn('videos','videoTile') + tabBtn('pictures','photoTile') + tabBtn('reposts','repost');
        }

        function personProfilePostGroups(){
          const p = viewedProfile || {};
          const authored = (p.id ? feedPosts.filter(post => String(post.authorId) === String(p.id) && !post.isRepost) : []).sort(byNewestFirst);
          const reposts = (p.id ? feedPosts.filter(post => String(post.authorId) === String(p.id) && post.isRepost) : []).sort(byNewestFirst);
          return {
            videos: authored.filter(post => postMediaKind(post) === 'video'),
            pictures: authored.filter(post => postMediaKind(post) === 'picture'),
            reposts,
          };
        }

        function personProfileTabContent(){
          const p = viewedProfile || {};
          const groups = personProfilePostGroups();
          const emptyState = (text) => `<div class="text-gray-400 text-sm text-center py-10">${text}</div>`;
          const name = escapeHtml(p.name || 'This person');
          if (personProfileTab === 'pictures') {
            return groups.pictures.length ? `<div class="profile-thumb-grid">${groups.pictures.map(post => profileGridItem(post, 'author-pictures:' + p.id)).join('')}</div>` : emptyState(`${name}'s pictures will show up here.`);
          }
          if (personProfileTab === 'reposts') {
            return groups.reposts.length ? `<div class="profile-thumb-grid">${groups.reposts.map(post => profileGridItem(post, 'author-reposts:' + p.id)).join('')}</div>` : emptyState(`Posts ${name} reposts will show up here.`);
          }
          return groups.videos.length ? `<div class="profile-thumb-grid">${groups.videos.map(post => profileGridItem(post, 'author-videos:' + p.id)).join('')}</div>` : emptyState(`${name}'s videos will show up here.`);
        }

        async function loadPersonNetwork(userId, background){
          const sb = getSupabaseClient();
          if (!sb) { if (viewedProfile && viewedProfile.id === userId) { viewedProfile.networkLoaded = true; renderPersonProfile(); } return; }
          try {
            // FIX: this used to select straight from connection_requests with .eq('from_user', userId)
            // / .eq('to_user', userId) for whichever OTHER person's profile we're viewing
            const countPromise = sb.rpc('get_network_count', { target_user: userId });
            const listPromise = sb.rpc('get_network_list', { target_user: userId });
            const [{ data: listRows, error: listError }, { data: countData, error: countError }] = await Promise.all([
              listPromise,
              countPromise,
            ]);
            const otherIds = (!listError && Array.isArray(listRows))
              ? listRows.map(r => r.other_user).filter((id, i, arr) => id && id !== userId && arr.indexOf(id) === i)
              : [];

            const networkCount = (!countError && typeof countData === 'number') ? countData : otherIds.length;
            if (viewedProfile && viewedProfile.id === userId) {
              const countChanged = !background || !personProfileCache[userId] || personProfileCache[userId].network.networkCount !== networkCount;
              viewedProfile.networkCount = networkCount;
              if (countChanged) renderPersonProfile();
            }

            let network = [];
            if (otherIds.length) {
              const { data: profiles } = await sb.from(PUBLIC_PROFILES_TABLE).select('*').in('user_id', otherIds);
              const profileById = {};
              (profiles || []).forEach(p => { profileById[p.user_id] = p; });
              network = otherIds.map(id => {
                const p = profileById[id];
                return {
                  id,
                  name: (p && (p.name || p.username)) || 'Stittch member',
                  username: (p && p.username) || '',
                  photo: (p && p.photo) || null,
                  icon: 'user', avatarBg: 'bg-blue-50',
                  // FIX: these used to always initialize to connected:false/ requestSent:false-ish state
                  // derived only from local convo caches computed at fetch time, so a person you'd already
                  connected: isUserInMyNetwork(id),
                  requestSent: (typeof isConnectionRequestPendingTo === 'function') ? isConnectionRequestPendingTo(id) : false,
                };
              });
            }

            const newNetworkCache = { networkCount, network, networkLoaded: true };
            const prevCache = personProfileCache[userId];
            const listChanged = !background || !prevCache || JSON.stringify(prevCache.network) !== JSON.stringify(newNetworkCache);
            personProfileCache[userId] = { ts: Date.now(), details: prevCache ? prevCache.details : undefined, network: newNetworkCache };

            if (viewedProfile && viewedProfile.id === userId) {
              viewedProfile.network = network;
              viewedProfile.networkLoaded = true;
              viewedProfile.networkCount = networkCount;
              if (listChanged) renderPersonProfile();
            }
          } catch (e) {
            if (viewedProfile && viewedProfile.id === userId) { viewedProfile.networkLoaded = true; renderPersonProfile(); }
          }
        }

        async function prefetchContactProfiles(){
          if (typeof convoArrays !== 'function') return;
          const ids = [...new Set(convoArrays().flat().map(c => c.otherUserId).filter(Boolean))];
          if (!ids.length) return;
          const CONCURRENCY = 4;
          let next = 0;
          async function worker(){
            while (next < ids.length) {
              const id = ids[next++];
              const cached = personProfileCache[id];
              if (cached && (Date.now() - cached.ts) < PERSON_PROFILE_CACHE_MS) continue;
              await Promise.all([
                loadPersonProfileDetails(id, true).catch(() => {}),
                loadPersonNetwork(id, true).catch(() => {}),
              ]);
            }
          }
          await Promise.all(Array.from({ length: Math.min(CONCURRENCY, ids.length) }, worker));
        }

        // ---- Other user's network/connections list ----
        function openPersonNetwork(){
          if (!viewedProfile) return;
          openOverlay('personNetwork');
        }

        function personNetworkHTML(){
          const p = viewedProfile || {};
          const list = p.network || [];
          return `
            ${overlayHeader('Network', '20px', "openOverlay('personProfile')", null, { hideOnScroll:true })}
            <div class="flex-1 overflow-y-auto px-5 pb-6">
              ${!p.networkLoaded ? `<div class="text-center text-gray-400 text-xs py-8">Loading network...</div>` : (
                list.length ? `<div class="divide-y divide-gray-100">${list.map(personNetworkRow).join('')}</div>`
                : `<div class="py-8 text-center text-gray-400 text-sm">No connections yet.</div>`
              )}
            </div>`;
        }

        function personNetworkRow(m){
          let actionHTML;
          if (m.connected) {
            actionHTML = `<span class="text-[11px] font-semibold px-3 py-1 rounded-full flex-shrink-0 bg-gray-100 text-gray-400" style="border-radius:9px !important;corner-shape:squircle;">Connected</span>`;
          } else if (m.requestSent) {
            actionHTML = `<button onclick="event.stopPropagation(); cancelConnectionRequestFromNetwork('${m.id}')" class="text-[11px] font-semibold px-3 py-1 rounded-full flex-shrink-0 bg-gray-100 text-gray-600" style="border-radius:9px !important;corner-shape:squircle;">Cancel Request</button>`;
          } else {
            actionHTML = `<button onclick="event.stopPropagation(); connectWithNetworkMember('${m.id}')" class="text-[11px] font-semibold px-3 py-1 rounded-full flex-shrink-0" style="border-radius:9px !important;corner-shape:squircle;background:rgba(10,37,64,0.08);color:${NAVY};border:1.5px solid ${NAVY};">Connect</button>`;
          }
          return `
            <div onclick="openPersonProfile('${m.id}', {name:'${escapeForJsAttr(m.name)}', photo:${m.photo ? `'${escapeForJsAttr(m.photo)}'` : 'null'}, icon:'${m.icon}', avatarBg:'${m.avatarBg}'})" role="button" class="w-full flex items-center gap-3 py-3 text-left cursor-pointer">
              <div class="w-11 h-11 rounded-full ${m.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(m,'w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] text-gray-900 truncate">${escapeHtml(m.name)}</div>
                ${m.username ? `<div class="text-xs text-gray-400 mt-0.5 truncate">${escapeHtml(m.username)}</div>` : ''}
              </div>
              ${actionHTML}
            </div>`;
        }

        async function connectWithNetworkMember(id){
          if (!viewedProfile) return;
          const m = (viewedProfile.network || []).find(x => x.id === id);
          if (!m || m.connected || m.requestSent) return;
          m.requestSent = true; 
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'personNetwork') ov.innerHTML = personNetworkHTML();
          const ok = await sendConnectionRequestTo(id);
          if (!ok) {
            m.requestSent = false;
            if (ov && currentOverlayKind === 'personNetwork') ov.innerHTML = personNetworkHTML();
          }
        }

        async function cancelConnectionRequestFromNetwork(id){
          if (!viewedProfile) return;
          const m = (viewedProfile.network || []).find(x => x.id === id);
          if (!m || !m.requestSent) return;
          m.requestSent = false; 
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'personNetwork') ov.innerHTML = personNetworkHTML();
          const ok = await cancelMyConnectionRequestTo(id);
          if (!ok) {
            m.requestSent = true;
            if (ov && currentOverlayKind === 'personNetwork') ov.innerHTML = personNetworkHTML();
            return;
          }
          clearRequestSentLocally(id);
        }

        async function connectWithViewedProfile(){
          if (!viewedProfile || viewedProfile.connected || viewedProfile.requestSent) return;
          const id = viewedProfile.id;
          viewedProfile.requestSent = true; 
          renderPersonProfile();
          const ok = await sendConnectionRequestTo(id);
          if (!viewedProfile || viewedProfile.id !== id) return; 
          if (!ok) { viewedProfile.requestSent = false; renderPersonProfile(); return; }
          const dp = discoverPeople.find(p => p.id === id);
          if (dp) dp.requestSent = true;
        }

        async function cancelConnectionRequestWithViewedProfile(){
          if (!viewedProfile || !viewedProfile.requestSent) return;
          const id = viewedProfile.id;
          viewedProfile.requestSent = false; 
          renderPersonProfile();
          const ok = await cancelMyConnectionRequestTo(id);
          if (!viewedProfile || viewedProfile.id !== id) return; 
          if (!ok) { viewedProfile.requestSent = true; renderPersonProfile(); return; }
          const dp = discoverPeople.find(p => p.id === id);
          if (dp) dp.requestSent = false;
        }

        // Tapping the "Pending" pill (LinkedIn-style) confirms before withdrawing, instead of
        // cancelling the request immediately
        function confirmWithdrawViewedProfileRequest(){
          if (!viewedProfile || !viewedProfile.requestSent) return;
          const name = viewedProfile.name || 'this person';
          openAppConfirmModal('Withdraw invitation?', `Your invitation to ${name} will be withdrawn.`, 'Withdraw', () => cancelConnectionRequestWithViewedProfile());
        }

        // ---- Message request compose (replaces the old prompt()-based flow) --
        let messageRequestComposeDraft = '';
        function messageAndConnectViewedProfile(){
          if (!viewedProfile) return;
          if (viewedProfile.connected) { messageViewedProfile(); return; }
          // A request is already pending: tapping Message opens the chat straight away
          // (it used to do nothing because the request was already sent)
          if (viewedProfile.requestSent) { messagePendingViewedProfile(); return; }
          messageRequestComposeDraft = '';
          openOverlayFrom('personProfile', 'messageRequestCompose');
        }

        function messageRequestComposeHTML(){
          const p = viewedProfile || {};
          const avatarInner = p.photo
            ? `<img alt="Profile photo" src="${p.photo}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
               <div class="w-full h-full items-center justify-center" style="display:none;">${avFace(p.name || p.username, p.icon || 'user', 'w-5 h-5')}</div>`
            : avFace(p.name || p.username, p.icon || 'user', 'w-5 h-5');
          return `
            <div class="px-5 pb-3 flex items-center gap-3 flex-shrink-0 border-b border-gray-100" style="padding-top:var(--top-safe-pad);">
              <button onclick="overlayGoBack()">${gradIcon(IconBold('back','w-5 h-5'))}</button>
              <div class="w-10 h-10 ${p.avatarBg || 'bg-blue-50'} rounded-2xl flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInner}</div>
              <div class="flex-1 min-w-0">
                <div class="font-semibold text-sm font-display truncate grad-text">${escapeHtml(p.name || 'Stittch member')}</div>
              </div>
            </div>
            <div class="hdr-sub px-5 pt-3 text-xs text-gray-400">New message request</div>
            <div class="flex-1 overflow-y-auto px-5 py-5 flex flex-col items-center justify-center text-center gap-2">
              <div class="w-16 h-16 ${p.avatarBg || 'bg-blue-50'} rounded-full flex items-center justify-center text-gray-600 overflow-hidden">${avatarInner}</div>
              <div class="font-semibold text-sm text-gray-900 mt-1">${escapeHtml(p.name || 'Stittch member')}</div>
              <div class="text-xs text-gray-400 max-w-[240px]">You're not connected yet. Send a message along with your connect request to say hello.</div>
            </div>
            <div class="flex-shrink-0 px-3 pt-2" style="padding-bottom:20px;">
              <div class="flex items-center gap-2 rounded-3xl px-2 py-1.5" style="background:#ffffff;border:1.5px solid rgba(10,37,64,0.10);box-shadow:none;">
                <textarea id="message-request-compose-input" placeholder="Write a message..." rows="1" enterkeyhint="send" oninput="autoGrowConvoInput(this); messageRequestComposeDraft = this.value;" onkeydown="if(event.key==='Enter' && !event.shiftKey){ event.preventDefault(); submitMessageRequestCompose(); }" class="flex-1 min-w-0 bg-transparent text-sm resize-none leading-snug self-center" style="max-height:120px;overflow-y:auto;">${escapeHtml(messageRequestComposeDraft)}</textarea>
                <button onclick="submitMessageRequestCompose()" class="w-8 h-8 text-white rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,.72);">${Icon('send','w-4 h-4')}</button>
              </div>
            </div>`;
        }

        async function submitMessageRequestCompose(){
          if (!viewedProfile || viewedProfile.connected || viewedProfile.requestSent) { overlayGoBack(); return; }
          const inputEl = document.getElementById('message-request-compose-input');
          const note = (inputEl ? inputEl.value : messageRequestComposeDraft || '').trim();
          const id = viewedProfile.id;
          messageRequestComposeDraft = '';
          viewedProfile.requestSent = true;
          overlayGoBack();
          renderPersonProfile();
          const ok = await sendConnectionRequestTo(id, note);
          if (!viewedProfile || viewedProfile.id !== id) return; 
          if (!ok) { viewedProfile.requestSent = false; renderPersonProfile(); return; }
          const dp = discoverPeople.find(p => p.id === id);
          if (dp) dp.requestSent = true;
        }

        async function messagePendingViewedProfile(){
          const p = viewedProfile;
          if (!p || !p.id) return;
          try {
            const convo = await ensureConvoForUser({
              otherUserId: p.id, name: p.name, username: p.username,
              photo: p.photo, avatarBg: p.avatarBg
            });
            if (!convo) { if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't start that chat. Please try again."); return; }
            closeOverlay();
            startNewMessageWith(convo.id);
          } catch (e) {
            console.warn('Opening chat with pending contact failed:', e);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't start that chat. Please try again.");
          }
        }

        async function messageViewedProfile(){
          if (!viewedProfile) return;
          const id = viewedProfile.id;
          const p = viewedProfile;
          const existing = convoArrays().flat().find(c => c.otherUserId === id);
          closeOverlay();
          if (existing) { startNewMessageWith(existing.id); return; }
          // Bug: when two people are connected but have never exchanged a message yet, no
          // conversation entry/convoMeta exists locally (those only get created by
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const { data: rows } = await sb
              .from(CONNECTION_REQUESTS_TABLE)
              .select('*')
              .eq('status', 'accepted')
              .or(`and(from_user.eq.${me.id},to_user.eq.${id}),and(from_user.eq.${id},to_user.eq.${me.id})`)
              .limit(1);
            const row = rows && rows[0];
            if (!row) { if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't start that chat. Please try again."); return; }
            if (viewedProfile !== p || p.id !== id) return; 
            const convoId = row.id;
            if (!convoMeta[convoId]) {
              const entry = {
                id: convoId,
                connectionRequestId: row.id,
                otherUserId: id,
                icon: p.icon || 'user',
                avatarBg: p.avatarBg || 'bg-blue-50',
                name: p.name || 'Stittch member',
                username: p.username || '',
                photo: p.photo || null,
                preview: '',
                time: formatRequestTime(row.accepted_at || row.created_at),
                _lastMsgAt: Date.parse(row.accepted_at || row.created_at) || 0,
                unread: false,
                read: true,
                network: true,
                _localAt: Date.now(),
              };
              primaryConvos.unshift(entry);
              convoMeta[convoId] = { icon: entry.icon, avatarBg: entry.avatarBg, name: entry.name, username: entry.username, photo: entry.photo, preview: entry.preview, otherUserId: id };
              queueSaveUserState();
            }
            startNewMessageWith(convoId);
          } catch (e) { console.warn('Starting conversation failed:', e); if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't start that chat. Please try again."); }
        }

        function removeLocalConnection(otherUserId){
          let changed = false;
          for (const arr of convoArrays()){
            const idx = arr.findIndex(c => c.otherUserId === otherUserId);
            if (idx !== -1) {
              const [c] = arr.splice(idx, 1);
              delete convoMeta[c.id];
              changed = true;
            }
          }
          if (changed) queueSaveUserState();
          if (changed && typeof cachedNetworkCount !== 'undefined' && cachedNetworkCount !== null && cachedNetworkCount > 0) cachedNetworkCount -= 1;
          markUserDisconnectedLocally(otherUserId);
          if (typeof paintNetworkLive === 'function') paintNetworkLive();
          renderInboxTab();
          if (currentTab === 4) renderProfile(); 
        }

        // Flips every in-memory "connected" flag for this person back to not connected
        // and repaints, so Connect and Message show again.
        function markUserDisconnectedLocally(userId){
          if (!userId) return;
          const dp = discoverPeople.find(p => p.id === userId);
          if (dp) { dp.connected = false; dp.requestSent = false; }
          if (viewedProfile) {
            if (viewedProfile.id === userId) { viewedProfile.connected = false; viewedProfile.requestSent = false; }
            if (Array.isArray(viewedProfile.network)) {
              viewedProfile.network.forEach(m => { if (m.id === userId) { m.connected = false; m.requestSent = false; } });
            }
          }
          Object.keys(personProfileCache).forEach(id => {
            const entry = personProfileCache[id];
            if (!entry) return;
            if (id === userId && entry.details) { entry.details.connected = false; entry.details.requestSent = false; }
            if (entry.network && Array.isArray(entry.network.network)) {
              entry.network.network.forEach(m => { if (m.id === userId) { m.connected = false; m.requestSent = false; } });
            }
          });
          if (typeof feedPosts !== 'undefined' && Array.isArray(feedPosts)) {
            feedPosts.forEach(p => { if (p.authorId === userId) p.connectRequestSent = false; });
          }
          try {
            const discoverListEl = document.getElementById('discover-people-list');
            if (discoverListEl) discoverListEl.innerHTML = discoverPeopleHTML();
            const ov = document.getElementById('overlay');
            if (ov && typeof currentOverlayKind !== 'undefined') {
              if (currentOverlayKind === 'personProfile') ov.innerHTML = personProfileHTML();
              else if (currentOverlayKind === 'personNetwork') ov.innerHTML = personNetworkHTML();
              else if (currentOverlayKind === 'myContacts' && typeof myContactsHTML === 'function') ov.innerHTML = myContactsHTML();
            }
            if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof renderFeed === 'function') renderFeed();
          } catch (e) { console.warn('Repainting after disconnect failed:', e); }
        }

        function removeConnectionWithViewedProfile(){
          if (!viewedProfile || !viewedProfile.connected) return;
          const id = viewedProfile.id;
          const name = viewedProfile.name || 'this person';
          openAppConfirmModal(`Remove ${name} from your network?`, '', 'Remove', async function(){
            // Remove immediately in the UI so it feels instant...
            viewedProfile.connected = false;
            renderPersonProfile();
            removeLocalConnection(id);
            const ok = await removeConnectionOnServer(id);
            // ...but if the backend removal didn't actually go through, put it back and tell the
            // person, instead of silently leaving a stale "accepted" row in the database that comes
            if (!ok) {
              if (typeof viewedProfile !== 'undefined' && viewedProfile && viewedProfile.id === id) viewedProfile.connected = true;
              if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates();
              renderPersonProfile();
              if (typeof openAppAlertModal === 'function') openAppAlertModal(`Couldn't remove ${name}. Please try again.`);
              return;
            }
            if (typeof refreshNetworkCount === 'function') refreshNetworkCount();
          });
        }

        // Removing a mutual connection touches BOTH people's rows in connection_requests
        // (from_user=me/to_user=them AND from_user=them/to_user=me), but a plain .update() can
        async function removeConnectionOnServer(otherUserId){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.rpc('remove_connection', { target_user: otherUserId });
            if (error) { console.warn('removeConnectionOnServer failed:', error); return false; }
            return true;
          } catch (e) { console.warn('removeConnectionOnServer threw:', e); return false; }
        }

        let personProfileMenuOpen = false;
        // Close-only, so repeated touchmove/wheel events from a scroll can't flip the menu back open
        function closePersonProfileMenu(){ if (personProfileMenuOpen) togglePersonProfileMenu(); }

        function togglePersonProfileMenu(){
          personProfileMenuOpen = !personProfileMenuOpen;
          // The menu lives on <body>, not inside the profile page, so no parent layout can clip or cover it
          const old = document.getElementById('pp-menu-host');
          if (old) old.remove();
          if (personProfileMenuOpen) {
            const host = document.createElement('div');
            host.id = 'pp-menu-host';
            host.innerHTML = personProfileDropdownMenuHTML(viewedProfile || {});
            document.body.appendChild(host);
            // Desktop: open right under the three dots that were tapped (not wherever the page happens to put it)
            try {
              const dots = document.getElementById('pp-more-btn');
              const sheet = host.querySelector('[style*="z-index:11001"]');
              if (dots && sheet && typeof window.dskAnchorMenu === 'function') window.dskAnchorMenu(sheet, dots);
            } catch (e) {}
          }
        }

        function isPersonProfileBlocked(p){
          return !!p && typeof blockedAccounts !== 'undefined' && blockedAccounts.some(b => b.name === p.name);
        }

        function togglePersonProfileBlock(){
          const p = viewedProfile;
          if (!p) return;
          if (isPersonProfileBlocked(p)) unblockAccount(p.name);
          else blockAccount(p.name, p.icon, p.avatarBg, p.photo, p.id);
          renderPersonProfile();
        }

        // The block icon beside Connect / Message. It always asks first, never a menu. For someone in your network the question
        // also offers to only remove them. Sharing is the QR button at the top.
        function personProfileBlockTap(){
          const p = viewedProfile;
          if (!p) return;
          const blocked = isPersonProfileBlocked(p), first = String(p.name || 'this person').split(' ')[0];
          openAppConfirmModal((blocked ? 'Unblock ' : 'Block ') + first + '?', blocked ? 'They will be able to find and message you again.' : 'You will not see each other\u2019s posts, and they cannot message you.', blocked ? 'Unblock' : 'Block', togglePersonProfileBlock, 'block');
          if (p.connected && !blocked) appConfirmExtra('Remove from network instead', removeConnectionWithViewedProfile);
        }

        // ---- LinkedIn-style pill row: Connect/Message/Pending on the left, a round "..." dots
        // button (Share/Block/Remove) on the right --
        function personProfileActionRowHTML(p){
          const pillBase = 'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold min-w-0';
          const sq = 'border-radius:18px !important;corner-shape:squircle;';
          const filled = `color:#fff;background:${ROYAL};${sq}`;
          const outline = `border:1.5px solid #d1d5db;color:#6b7280;${sq}`;
          let pills;
          if (p.connected) {
            pills = `<button onclick="messageViewedProfile()" class="${pillBase}" style="${filled}">${Icon('mail','w-4 h-4')} Message</button>`;
          } else if (p.requestSent) {
            pills = `
              <button onclick="messageAndConnectViewedProfile()" class="${pillBase}" style="${filled}">${Icon('mail','w-4 h-4')} Message</button>
              <button onclick="confirmWithdrawViewedProfileRequest()" class="${pillBase} bg-white" style="${outline}">${Icon('clock','w-4 h-4')} Pending</button>`;
          } else {
            pills = `
              <button onclick="connectWithViewedProfile()" class="${pillBase}" style="${filled}">${Icon('personPlus','w-4 h-4')} Connect</button>
              <button onclick="messageAndConnectViewedProfile()" class="${pillBase} bg-white" style="${outline}">${Icon('mail','w-4 h-4')} Message</button>`;
          }
          return `
            <div id="person-profile-action-row" class="flex items-center gap-2 mb-4 relative">
              ${pills}
              <button id="pp-more-btn" onclick="personProfileBlockTap()" aria-label="${isPersonProfileBlocked(p) ? 'Unblock' : 'Block'}" title="${isPersonProfileBlocked(p) ? 'Unblock' : 'Block'}" class="hdr-circ${isPersonProfileBlocked(p) ? ' is-blk' : ''}" style="color:#ef4444;"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.700 5.700 12.600 12.600"/></svg></button>
            </div>`;
        }

        // ---- "More" menu for a viewed profile: a small dropdown card anchored to the right,
        // right under the "..." button --
        function personProfileDropdownMenuHTML(p){
          const blocked = isPersonProfileBlocked(p);
          const rows = [
            { onclick: "togglePersonProfileMenu(); openOverlayFrom('personProfile','personProfileQR');", icon: 'send', label: 'Share profile' },
            { onclick: "togglePersonProfileMenu(); togglePersonProfileBlock();", icon: 'block', label: blocked ? 'Unblock' : 'Block', cls: 'text-red-500' }
          ];
          if (p.connected) {
            rows.push({ onclick: "togglePersonProfileMenu(); removeConnectionWithViewedProfile();", icon: 'trash', label: 'Remove from network', cls: 'text-red-500' });
          }
          rows.shift();   // Share: the QR button at the top does that
          return classMenuSheetHTML('togglePersonProfileMenu', rows);
        }

        // Admin: verify / un-verify the person whose profile is open, then redraw the profile
        async function adminToggleViewedProfileVerified(){
          const p = viewedProfile;
          if (!p || !p.id) return;
          const nowVerified = typeof isUserVerified === 'function' && isUserVerified(p.id);
          if (await adminSetUserVerified(p.id, !nowVerified)) {
            renderPersonProfile();
            openAppAlertModal(nowVerified ? 'Verification removed.' : (p.name || 'This user') + ' is now verified.');
          }
        }

        // ---- Share a viewed (other) person's profile as a QR code ----
        function personProfileQRLink(p){
          return `${window.location.origin}/u/${encodeURIComponent(p.username || '')}`;
        }

        function personProfileQRHTML(){
          const p = viewedProfile || {};
          const photoHTML = p.photo ? `<img alt="Profile photo" src="${p.photo}" class="w-full h-full object-cover">` : Icon('user','w-5 h-5 text-white');
          return qrScreenHTML('person-profile-qr-code', photoHTML, p.username ? '@' + escapeHtml(p.username) : escapeHtml(p.name || 'Stittch member'), 'sharePersonProfileQR()', 'copyPersonProfileQRLink()', 'downloadPersonProfileQR()');
        }

        function initPersonProfileQRCode(){
          const el = document.getElementById('person-profile-qr-code');
          if (!el) return;
          if (typeof QRCode === 'undefined') { qrFail(el, 'initPersonProfileQRCode'); return; }
          Array.from(el.querySelectorAll('canvas, table, img:not([data-qr-logo])')).forEach(n => n.remove());
          try { const pq = viewedProfile || {}; renderStyledQRInto(el, personProfileQRLink(pq), pq.username || pq.name || 'Stittch member'); } catch (e) { qrFail(el, 'initPersonProfileQRCode'); return; }
          const pp = viewedProfile || {};
          prepareQRShare('person-profile-qr-code', personProfileQRLink(pp), pp.username || pp.name || 'Stittch member', pp.photo);
        }

        async function sharePersonProfileQR(){
          const p = viewedProfile || {};
          const link = personProfileQRLink(p);
          const bio = String(p.bio || '').trim().slice(0, 200);
          const text = `${p.name || p.username || 'Stittch member'}${p.username ? ' (@' + p.username + ')' : ''} on Stittch${bio ? '\n' + bio : ''}\n${link}`;
          if (await shareQRCard('person-profile-qr-code', text, p.name)) return;
          if (navigator.share) {
            navigator.share({ title: p.name, text: `Check out ${p.username ? escapeHtml(p.username) : (p.name || 'this profile')} on Stittch`, url: link }).catch(() => {});
          } else {
            copyPersonProfileQRLink();
          }
        }

        function copyPersonProfileQRLink(){
          const link = personProfileQRLink(viewedProfile || {});
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => qrFlash('copy', 'Link copied')).catch(() => openAppAlertModal(link));
          } else {
            openAppAlertModal(link);
          }
        }

        function downloadPersonProfileQR(){
          const p = viewedProfile || {};
          downloadQRCard('person-profile-qr-code', `${p.username || 'stitch-profile'}-qr.png`);
        }

        // Loading placeholder for someone else's profile. It is built from the same wrappers and classes as
        // personProfileHTML() below (desktop breadcrumb, phone back arrow, 80px avatar, name, username, Posts / Network,
        // bio, Message / Connect buttons, the three tabs, the photo grid), so nothing moves when the real page replaces it.
        function personProfileSkeletonHTML(){
          const sh = (w, h, extra) => `<div class="skel-shimmer" style="width:${w};height:${h}px;border-radius:6px;flex-shrink:0;${extra || ''}"></div>`;
          const line = (w, lh, bh) => `<div style="height:${lh}px;display:flex;align-items:center;">${sh(w, bh)}</div>`;
          const pill = (extra) => `<div class="skel-shimmer" style="flex:1 1 0%;min-width:0;height:42px;border-radius:18px;corner-shape:squircle;${extra || ''}"></div>`;
          return `
            <div class="flex-1 overflow-y-auto" aria-hidden="true">
              <div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb">${sh('64px', 14)}<i>|</i>${sh('110px', 14)}</div></div>
              <div class="px-5 pb-3 flex items-center gap-1 relative pp-mhdr" style="padding-top:var(--top-safe-pad);">
                <button onclick="overlayGoBack()" aria-label="Close" class="w-10 h-10 flex items-center justify-center pp-x">${gradIcon('<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>')}</button>
              </div>
              <div class="p-5">
                <div class="flex items-center gap-5 mb-4">
                  <div class="relative flex-shrink-0"><div class="skel-avatar skel-shimmer" style="width:80px;height:80px;"></div></div>
                  <div class="flex-1">
                    ${line('58%', 24, 15)}
                    <div class="ph-username" style="display:flex;align-items:center;">${sh('42%', 10)}</div>
                    <div class="flex items-start gap-6">
                      <div>${line('26px', 24, 14)}${line('34px', 17, 9)}</div>
                      <div>${line('26px', 24, 14)}${line('46px', 17, 9)}</div>
                    </div>
                  </div>
                </div>
                <div class="mb-4">${line('94%', 20, 11)}${line('62%', 20, 11)}</div>
                <div class="flex items-center gap-2 mb-4 relative">${pill()}${pill()}<div class="skel-avatar skel-shimmer" style="width:42px;height:42px;"></div></div>
              </div>
              <div class="flex border-t border-gray-200">
                ${[0, 1, 2].map(() => `<div class="flex-1 flex justify-center py-3"><div style="height:20px;display:flex;align-items:center;">${sh('20px', 20, 'border-radius:6px;')}</div></div>`).join('')}
              </div>
              <div class="px-5 py-3">
                <div class="profile-thumb-grid">
                  ${Array.from({ length: 6 }).map(() => '<div class="aspect-square skel-shimmer"></div>').join('')}
                </div>
              </div>
            </div>`;
        }

        function personProfileHTML(embed){
          const p = viewedProfile || {};
          if (!(p.loaded && p.networkLoaded)) return personProfileSkeletonHTML();
          // NOTE: this used to also require p.connected, on the idea that a photo shouldn't be
          // visible to someone outside this person's network
          const showPhoto = !!p.photo;
          // Same broken-image fallback as avatarMediaHTML in chat.js and editProfileHTML in profile.js:
          // show the plain silhouette instead of the browser's broken icon.
          const avatarInner = showPhoto
            ? `<img alt="Profile photo" src="${p.photo}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
               <div class="w-full h-full items-center justify-center" style="display:none;">${avFace(p.name || p.username, p.icon || 'user', 'w-9 h-9')}</div>`
            : avFace(p.name || p.username, p.icon || 'user', 'w-9 h-9');
          const postGroups = personProfilePostGroups();
          const theirPostsCount = postGroups.videos.length + postGroups.pictures.length + postGroups.reposts.length;
          const networkCount = typeof p.networkCount === 'number' ? p.networkCount : '\u00b7\u00b7\u00b7';
          // The header (back arrow + username) lives INSIDE the scrolling area so the whole profile
          return `
            <div class="${embed ? '' : 'flex-1 overflow-y-auto'}">
            ${embed ? '' : (() => {
              // Desktop: same breadcrumb header as the other pages (section you came from | person); the phone arrow is hidden there
              let section = 'Profile';
              try { const act = document.querySelector('#desktop-nav #dnav-main-list .dnav-item.dnav-active'); const lab = act && act.querySelector('.dside-label'); section = (lab && lab.textContent.trim()) || (act && act.getAttribute('title')) || section; } catch (e) {}
              return `<div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb"><button type="button" onclick="overlayGoBack()">${escapeHtml(section)}</button><i>|</i><b>${escapeHtml(p.name || 'Stittch member')}</b></div></div>
              <div class="px-5 pb-3 flex items-center gap-1 relative pp-mhdr" style="padding-top:var(--top-safe-pad);">
                <button onclick="overlayGoBack()" aria-label="Close" class="w-10 h-10 flex items-center justify-center pp-x">${gradIcon('<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>')}</button>
              </div>`;
            })()}
            <div class="p-5">
              <div class="flex items-center gap-5 mb-4">
                <div class="relative flex-shrink-0">
                  <button ${showPhoto ? `onclick="viewProfilePhoto('${escapeForJsAttr(p.photo)}', '${escapeForJsAttr(p.name || 'Stittch member')}')"` : ''} class="w-20 h-20 ${p.avatarBg || 'bg-blue-50'} rounded-full flex items-center justify-center text-gray-600 overflow-hidden">${avatarInner}</button>
                </div>
                <div class="flex-1">
                  <div class="font-bold text-base flex items-center gap-1.5 flex-wrap pp-name-el">${longNameHTML(p.name || 'Stittch member')}${typeof verifiedNameBadge === 'function' ? verifiedNameBadge(p.id) : ''}${p.pronouns ? ` <span class="nm-pro font-normal text-gray-400">${escapeHtml(p.pronouns)}</span>` : ''}</div>
                  ${p.username ? `<div class="ph-username"><span class="nm-inner">${escapeHtml(p.username)}</span></div>` : '<div class="mb-2"></div>'}
                  <div class="flex items-start gap-6">
                    <div class="text-left"><div class="text-base font-bold">${theirPostsCount}</div><div class="text-[11px] text-gray-500 whitespace-nowrap">Posts</div></div>
                    <button onclick="openPersonNetwork()" class="text-left"><div class="text-base font-bold">${networkCount}</div><div class="text-[11px] text-gray-500 whitespace-nowrap">Network</div></button>
                  </div>
                </div>
              </div>
              ${!p.loaded ? `<div class="text-gray-400 text-xs mb-6">Loading profile...</div>` : `
                ${p.bio ? `<div class="text-sm text-gray-600 mb-4">${escapeHtml(p.bio)}</div>` : ''}
                ${profileLinksHTML(p.links)}
                ${personProfileActionRowHTML(p)}
              `}
            </div>
            <div class="flex border-t border-gray-200" id="person-profile-tabs">${personProfileTabsHTML()}</div>
            <div class="px-5 py-3" id="person-profile-tab-content">${personProfileTabContent()}</div>
            </div>`;
        }

        let pressTimer = null;
        let longPressFired = false;
        let pressStartX = 0;
        let pressStartY = 0;

        // ---- Long-press row selection (notif/notice lists) ----
        let lastTouchPressAt = 0;
        function startPress(fnName, id, evt){
          if (evt && evt.type === 'touchstart') { lastTouchPressAt = Date.now(); pressByTouch = true; }
          else if (evt && evt.type === 'mousedown' && Date.now() - lastTouchPressAt < 1000) return;
          longPressFired = false;
          clearTimeout(pressTimer);
          const pt = (evt && evt.touches && evt.touches[0]) ? evt.touches[0] : evt;
          pressStartX = pt ? pt.clientX : 0;
          pressStartY = pt ? pt.clientY : 0;
          pressTimer = setTimeout(function(){
            longPressFired = true;
            if (navigator.vibrate) navigator.vibrate(10);
            window[fnName](id);
          }, 550);
        }
        // Lifting the finger makes the phone send a "mouse" press and click too. The wait is counted from the lift, so after a long
        // hold that extra click is still ignored (it used to tick a second chat, or untick the one just held)
        let pressByTouch = false;
        function endPress(){
          if (pressByTouch) { lastTouchPressAt = Date.now(); setTimeout(function(){ pressByTouch = false; }, 0); }
          clearTimeout(pressTimer);
        }
        function movePress(evt){
          const pt = (evt && evt.touches && evt.touches[0]) ? evt.touches[0] : evt;
          if (!pt) return;
          const dx = Math.abs(pt.clientX - pressStartX);
          const dy = Math.abs(pt.clientY - pressStartY);
          if (dx > 12 || dy > 12) endPress();
        }
        function handleRowTap(fnName, id){
          if (longPressFired) { longPressFired = false; return; }
          window[fnName](id);
        }

        function notifActionsDropdownHTML(handlerName, opts){
          opts = opts || {};
          const showDelete = opts.showDelete !== false;
          const side = opts.align === 'left' ? 'left:1.25rem;' : 'right:1.25rem;';
          const deskWide = typeof window !== 'undefined' && window.innerWidth >= 1100;
          if (opts.sheetToggle && !deskWide) {
            const rows = [
              { onclick: `${handlerName}('pin')`, icon: 'pin', label: 'Pin' },
              { onclick: `${handlerName}('read')`, icon: 'check', label: 'Mark as read' }
            ];
            if (opts.showBlock !== false) rows.push({ onclick: `${handlerName}('block')`, icon: 'block', label: 'Block' });
            if (showDelete) rows.push({ onclick: `${handlerName}('delete')`, icon: 'trash', label: 'Delete', cls: 'text-red-500' });
            return classMenuSheetHTML(opts.sheetToggle, rows);
          }
          return `
            <div class="absolute bg-white rounded-2xl border border-gray-100 py-2 z-20 menu-dropdown-inset" style="${side}top:3.5rem;width:13rem;">
              <button onclick="${handlerName}('pin')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 menu-item-pill">${Icon('pin','w-4 h-4')} Pin</button>
              <button onclick="${handlerName}('read')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 menu-item-pill">${Icon('check','w-4 h-4')} Mark as read</button>
              ${opts.showBlock !== false ? `<button onclick="${handlerName}('block')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 menu-item-pill">${Icon('block','w-4 h-4')} Block</button>` : ''}
              ${showDelete ? `
              <div class="border-t border-gray-100 my-1"></div>
              <button onclick="${handlerName}('delete')" class="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 menu-item-pill">${Icon('trash','w-4 h-4')} Delete</button>` : ''}
            </div>`;
        }

        const notifData = [];
        // Remember which notifications the person deleted, so a re-load of old data can't bring them back
        function dismissedNotifKey(){
          try { const u = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null; return u ? 'stitch_dismissed_notifs_' + u : null; } catch (e) { return null; }
        }
        function isNotifDismissed(id){
          try { const k = dismissedNotifKey(); if (!k) return false; return (JSON.parse(localStorage.getItem(k) || '[]') || []).indexOf(id) !== -1; } catch (e) { return false; }
        }
        (function(){
          const origSplice = notifData.splice;
          notifData.splice = function(){
            const removed = origSplice.apply(this, arguments);
            try {
              const k = dismissedNotifKey();
              if (k && removed && removed.length) {
                const list = JSON.parse(localStorage.getItem(k) || '[]') || [];
                removed.forEach(n => { if (n && n.id && list.indexOf(n.id) === -1) list.push(n.id); });
                localStorage.setItem(k, JSON.stringify(list.slice(-500)));
              }
            } catch (e) {}
            return removed;
          };
        })();

        let notifChimeAudioCtx = null;
        // ---- Notifications: sound, add, badge, ticker ----
        function getNotifChimeAudioCtx(){
          if (!notifChimeAudioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) notifChimeAudioCtx = new Ctx();
          }
          return notifChimeAudioCtx;
        }
        function playNotifChime(title, body, opts){
          if (navigator.vibrate) navigator.vibrate(150);
          if (typeof soundMuted !== 'undefined' && soundMuted) return;
          // Prefer the device's own notification tone (set in the phone's system settings, or the
          // browser's default) over a synthesized beep
          if (typeof playDeviceNotificationSound === 'function') {
            playDeviceNotificationSound(title || 'Stittch', body || '', opts || {}).then(played => {
              if (!played) playSynthesizedNotifChime();
            });
            return;
          }
          playSynthesizedNotifChime();
        }
        function playSynthesizedNotifChime(){
          const ctx = getNotifChimeAudioCtx();
          if (!ctx) return;
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          [ [880, 0], [1175, 0.09] ].forEach(([freq, delay]) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const t0 = ctx.currentTime + delay;
            const duration = 0.18;
            gain.gain.setValueAtTime(0, t0);
            gain.gain.linearRampToValueAtTime(0.14, t0 + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + duration + 0.03);
          });
        }

        // ---- Notification avatars + persistent read state ----
        const notifPhotoCache = {};      // userId -> photo url (or '' when they have none)
        const notifPhotoRequested = new Set();

        function notifUserIdFor(n){
          if (!n || n.source === 'classroom' || n.type === 'group') return null;
          let uid = n.otherUserId || null;
          if (!uid && n.convoId && typeof convoMeta !== 'undefined' && convoMeta[n.convoId]) {
            const m = convoMeta[n.convoId];
            if (m.icon === 'users') return null;
            uid = m.otherUserId || null;
          }
          return uid;
        }

        function notifPhotoFor(n){
          const uid = notifUserIdFor(n);
          if (!uid) return null;
          if (notifPhotoCache[uid]) return notifPhotoCache[uid];
          if (typeof convoMeta !== 'undefined') {
            for (const k in convoMeta) {
              const m = convoMeta[k];
              if (m && m.otherUserId === uid && m.photo) return m.photo;
            }
          }
          return null;
        }

        async function notifHydratePhotos(list){
          try {
            const sb = getSupabaseClient();
            if (!sb) return;
            const ids = [];
            (list || notifData).forEach(n => {
              const uid = notifUserIdFor(n);
              if (uid && !notifPhotoFor(n) && !notifPhotoRequested.has(uid) && ids.indexOf(uid) === -1) ids.push(uid);
            });
            if (!ids.length) return;
            ids.forEach(id => notifPhotoRequested.add(id));
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,photo').in('user_id', ids);
            let found = false;
            (data || []).forEach(r => { if (r && r.photo) { notifPhotoCache[r.user_id] = r.photo; found = true; } });
            if (found && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications') renderNotifTab();
          } catch (e) {}
        }

        // Person avatar (photo, or the round user placeholder) for person-related notifications;
        // everything else keeps its themed icon tile.
        // Alerts from Logoligi (Match with CV) show Logoligi's face, drawn here. Each one gets its own colour names, so hiding one never affects another.
        let notifFaceN = 0;
        function notifLogoligi(){ const k = 'lgf' + (++notifFaceN); return `<svg viewBox="40 118 644 502" width="36" height="36" aria-hidden="true" style="flex:none"><defs><linearGradient id="${k}a"><stop stop-color="#52a9ff"/><stop offset=".16" stop-color="#2496ff"/><stop offset=".55" stop-color="#1e8bfa"/><stop offset=".82" stop-color="#0d69e2"/><stop offset="1" stop-color="#1c7cf0"/></linearGradient><radialGradient id="${k}b"><stop offset=".76" stop-color="#fff"/><stop offset="1" stop-color="#d3e6fc"/></radialGradient></defs><path d="M362 188C170 188 47 292 47 418c0 60 95 196 225 196h180c130 0 224-136 224-196 0-126-122-230-314-230z" fill="url(#${k}a)"/><g fill="#a9d4ff"><circle cx="109" cy="364" r="26"/><circle cx="620" cy="364" r="26"/></g><g fill="url(#${k}b)"><circle cx="241" cy="255" r="129"/><circle cx="487" cy="255" r="129"/></g><g fill="#1b2055"><circle cx="233" cy="290" r="51"/><circle cx="470" cy="288" r="51"/><path d="M267 406q95 24 191 0c2 62-42 97-95 97s-97-37-96-97z"/></g><g fill="#fff"><circle cx="214" cy="272" r="18"/><circle cx="451" cy="270" r="18"/><path d="M328 426h70v12h-70z"/></g><g fill="#8d93d8"><circle cx="251" cy="310" r="8"/><circle cx="488" cy="308" r="8"/></g><path d="M321 487q42-28 84 0-42 20-84 0z" fill="#ff8fa3"/></svg>`; }
        function notifAvatarHTML(n){
          if (n.icon === 'logoligi') return notifLogoligi();
          const uid = notifUserIdFor(n);
          if (!uid && typeof notifCollabStack === 'function') { const stk = notifCollabStack(n); if (stk) return stk; }
          if (!uid) return `<div class="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0" style="color:#9ca3af;">${NotifIcon(n.type === 'like' ? 'like' : n.icon,'w-5 h-5')}</div>`;
          const photo = notifPhotoFor(n);
          return `<div class="ph-av w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">${avatarMediaHTML(photo, 'user', 'w-5 h-5', n.name)}</div>`;
        }

        // Read flags are also remembered on this device, so a stale server copy of the saved state
        // (debounced save, quick logout) can never turn an already-read notification unread again
        function notifReadStoreKey(){
          const u = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
          return u ? 'stitch_read_notifs_' + u : null;
        }
        function persistNotifReadLocal(){
          try {
            const key = notifReadStoreKey();
            if (!key || typeof userStateLoadedForUserId === 'undefined' || userStateLoadedForUserId !== _cachedAuthUser.id) return;
            let stored = [];
            try { stored = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) {}
            const set = new Set(stored);
            notifData.forEach(n => { if (n.read) set.add(n.id); });
            localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-600)));
          } catch (e) {}
        }
        function applyNotifReadLocal(){
          try {
            const key = notifReadStoreKey();
            if (!key) return;
            const set = new Set(JSON.parse(localStorage.getItem(key) || '[]') || []);
            notifData.forEach(n => { if (set.has(n.id)) n.read = true; });
          } catch (e) {}
        }

        // Every notification shakes the bell (the red count badge is handled by refreshNotifBadge)
        function ringNotifBell(){
          try {
            const icon = document.querySelector('#notif-bell-btn .notif-bell-icon');
            if (!icon) return;
            icon.classList.remove('bell-ring');
            void icon.offsetWidth;
            icon.classList.add('bell-ring');
            setTimeout(() => icon.classList.remove('bell-ring'), 1400);
          } catch (e) {}
        }

        function addNotif(opts){
          opts = opts || {};
          const id = opts.id || ('notif-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8));
          if (notifData.some(n => n.id === id)) return id;
          if (opts.id && isNotifDismissed(id)) return id;
          notifData.unshift({
            id,
            source: opts.source || 'app',
            type: opts.type || 'info',
            icon: opts.icon || 'bell',
            iconBg: opts.iconBg || 'bg-blue-50',
            iconClass: opts.iconClass || 'text-blue-600',
            name: opts.name || 'Stittch',
            message: opts.message || '',
            body: opts.body || null,
            thumb: opts.thumb || null,
            thumbType: opts.thumbType || 'image',
            createdAt: opts.createdAt || Date.now(),
            time: 'now',
            read: false,
            pinned: !!opts.pinned,
            otherUserId: opts.otherUserId || null,
            convoId: opts.convoId || null,
            postId: opts.postId != null ? opts.postId : null,
            classId: opts.classId || null,
            jobId: opts.jobId || null,
            workId: opts.workId || null,
            route: opts.route || null,
            tab: opts.tab || null,
            meetingCode: opts.meetingCode || null,
          });
          // Pinned stay on top: a new arrival goes right under them
          notifData.sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0));
          // Something that happened a while ago (caught up on sign-in) goes into the list quietly: no banner,
          // chime or bell shake. Only fresh events announce themselves.
          let isOldEvent = !!(opts.createdAt && (Date.now() - opts.createdAt) > 120000);
          // Never announce the same notification twice, and stay quiet while the app is still catching up
          // right after opening (that is when old events were popping up as if they were new)
          try {
            const uid = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
            const akey = uid ? 'stitch_announced_notifs_' + uid : null;
            let seenSet = [];
            if (akey) seenSet = JSON.parse(localStorage.getItem(akey) || '[]') || [];
            if (akey && seenSet.indexOf(id) !== -1) isOldEvent = true;
            if (!opts.createdAt && (Date.now() - (window.__stitchBootAt || 0)) < 30000) isOldEvent = true;
            if (akey && seenSet.indexOf(id) === -1) { seenSet.push(id); localStorage.setItem(akey, JSON.stringify(seenSet.slice(-300))); }
          } catch (e) {}
          // Switched off in Settings: it still lands in the bell list, but with no banner, sound or bell shake
          try { if (typeof notifAllowedFor === 'function' && !notifAllowedFor(opts)) isOldEvent = true; } catch (e) {}
          if (!isOldEvent) {
            try { showNotifBanner(notifData[0]); } catch (e) {}
            playNotifChime(opts.name || 'Stittch', opts.message || '', { icon: (typeof notifAvatarFor === 'function' ? notifAvatarFor(opts.otherUserId) : null), iconName: opts.name });
          }
          queueSaveUserState();
          refreshNotifBadge();
          if (!isOldEvent) ringNotifBell();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications') renderNotifTab();
          // No per-event email anymore -- rolled into the daily digest (send-daily-digest).
          return id;
        }

        function markNotifsReadForConvo(convoId){
          if (!convoId) return;
          let changed = false;
          notifData.forEach(n => {
            if ((n.type === 'message' || n.type === 'missed_call' || n.type === 'info' || n.type === 'group') && n.convoId === convoId && !n.read) { n.read = true; changed = true; }
          });
          if (!changed) return;
          queueSaveUserState();
          refreshNotifBadge();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications') renderNotifTab();
        }

        function formatNotifTime(ts){
          if (!ts) return 'now';
          const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
          if (diffSec < 60) return 'now';
          const mins = Math.floor(diffSec / 60);
          if (mins < 60) return mins + 'm';
          const hours = Math.floor(mins / 60);
          if (hours < 24) return hours + 'h';
          const days = Math.floor(hours / 24);
          if (days < 7) return days + 'd';
          const weeks = Math.floor(days / 7);
          if (weeks < 5) return weeks + 'w';
          return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }

        let notifTimeTickInterval = null;
        function startNotifTimeTicker(){
          if (notifTimeTickInterval) return;
          notifTimeTickInterval = setInterval(() => {
            document.querySelectorAll('[data-notif-time]').forEach(el => {
              const n = notifData.find(x => x.id === el.getAttribute('data-notif-time'));
              if (n) el.textContent = formatNotifTime(n.createdAt);
            });
          }, 30000);
        }

        function updateNotifOutcome(notifId, message, markRead){
          if (!notifId) return;
          const n = notifData.find(x => x.id === notifId);
          if (!n) return;
          if (message) n.message = message;
          if (markRead) n.read = true;
          queueSaveUserState();
          refreshNotifBadge();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications') renderNotifTab();
        }

        function refreshNotifBadge(){
          if (typeof unreadNotifCount !== 'function') return;
          let count = unreadNotifCount();
          // Hold the badge back while the app is still loading (skeleton on screen / account data not in yet)
          // ...but only for the first few seconds after opening: if loading stalls (slow network, a tab
          // other than Home on screen), the count must still show instead of staying hidden for good.
          const _bootAge = Date.now() - (window.__stitchBootAt || 0);
          const _booting = _bootAge < 6000 && (!!document.querySelector('.feed-skeleton-marker')
            || (typeof userStateLoadedForUserId !== 'undefined' && !userStateLoadedForUserId));
          if (_booting && count) {
            count = 0;
            if (!window.__notifBadgeRetry) window.__notifBadgeRetry = setTimeout(() => { window.__notifBadgeRetry = null; try { refreshNotifBadge(); } catch (e) {} }, 800);
          }
          const badgeLabel = count > 9 ? '9+' : String(count);
          const existing = document.getElementById('notif-badge');
          if (count) {
            if (existing) {
              existing.textContent = badgeLabel;
            } else {
              const topbarIcons = document.getElementById('topbar-icons');
              const bellBtn = document.getElementById('notif-bell-btn') || (topbarIcons && topbarIcons.querySelector('button:last-child'));
              if (bellBtn) bellBtn.insertAdjacentHTML('beforeend', `<span id="notif-badge" class="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">${badgeLabel}</span>`);
            }
          } else if (existing) {
            existing.remove();
          }

          const dtopBell = document.getElementById('dtop-bell');
          if (dtopBell) {
            const dtopExisting = document.getElementById('dtop-bell-badge');
            if (count) {
              if (dtopExisting) dtopExisting.textContent = badgeLabel;
              else dtopBell.insertAdjacentHTML('beforeend', `<span id="dtop-bell-badge">${badgeLabel}</span>`);
            } else if (dtopExisting) {
              dtopExisting.remove();
            }
          }

          const dnavBtn = document.getElementById('dnav-notif');
          if (dnavBtn) {
            const dnavExisting = document.getElementById('dnav-notif-badge');
            if (count) {
              if (dnavExisting) dnavExisting.textContent = badgeLabel;
              else dnavBtn.insertAdjacentHTML('beforeend', `<span id="dnav-notif-badge">${badgeLabel}</span>`);
            } else if (dnavExisting) {
              dnavExisting.remove();
            }
          }

          if (typeof unreadClassroomNotifCount !== 'function') return;
          const classroomCount = unreadClassroomNotifCount();
          const cnavBtn = document.getElementById('cnav-notif');
          if (cnavBtn) {
            const iconWrap = cnavBtn.querySelector('span.relative');
            const existing = document.getElementById('cnav-notif-badge');
            if (classroomCount) {
              if (existing) existing.textContent = classroomCount;
              else if (iconWrap) iconWrap.insertAdjacentHTML('beforeend', `<span id="cnav-notif-badge" class="absolute -top-1 -right-2 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">${classroomCount}</span>`);
            } else if (existing) {
              existing.remove();
            }
          }
          const dcnavBtn = document.getElementById('dcnav-notif');
          if (dcnavBtn) {
            const existing = document.getElementById('dcnav-notif-badge');
            if (classroomCount) {
              if (existing) existing.textContent = classroomCount;
              else dcnavBtn.insertAdjacentHTML('beforeend', `<span id="dcnav-notif-badge">${classroomCount}</span>`);
            } else if (existing) {
              existing.remove();
            }
          }
        }

        let notifSelected = new Set();
        let notifMenuOpen = false;

        // ---- Notifications tab render + actions ----
        function toggleNotifMenu(){
          notifMenuOpen = !notifMenuOpen;
          renderNotifTab();
        }

        // ---- Notifications sheet (phones): same look and same selection flow as the Notice Board sheet ----
        function notifPhone(){ return window.innerWidth < 1100; }
        function notifSelecting(){ return notifSelected.size > 0 || (notifPhone() && !!window.__notifSelectMode); }
        function notifStartSelect(){
          notifMenuOpen = false; window.__notifSelectMode = true;
          renderNotifTab();
        }
        function notifVisibleIds(){
          if (notifGroupOpenKey) return notifGroupItems(notifGroupOpenKey).map(n => n.id);
          const ids = [];
          notifBuildGroups().filter(r => notifPassesFilter(r.group ? r.items : [r.n])).forEach(r => {
            (r.group ? r.items : [r.n]).forEach(n => ids.push(n.id));
          });
          return ids;
        }
        function notifSelectAll(){
          const ids = notifVisibleIds();
          const all = ids.length > 0 && ids.every(id => notifSelected.has(id));
          if (all) ids.forEach(id => notifSelected.delete(id)); else ids.forEach(id => notifSelected.add(id));
          renderNotifTab();
        }
        function notifMarkAllFromMenu(){
          notifMenuOpen = false;
          markAllNotifsRead();
          renderNotifTab();
        }
        // Outline icons for the select-bar and item menu (same stroke style as the trash icon)
        const NB_OUTLINE = {
          pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
          read: '<path d="M20 6 9 17l-5-5"/>',
          block: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>'
        };
        function nbIcon(type, cls){
          const p = NB_OUTLINE[type];
          if (!p) return Icon(type, cls);
          return `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
        }
        const NS_BACK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
        function notifSheetHeadHTML(title, opts){
          opts = opts || {};
          const selecting = notifSelecting(), sel = notifSelected.size;
          const ids = notifVisibleIds();
          const allSel = ids.length > 0 && ids.every(id => notifSelected.has(id));
          const head = selecting ? (sel ? sel + ' selected' : 'Select notifications') : title;
          const back = opts.back ? `<button type="button" onclick="${selecting ? 'notifCancelSelect' : opts.back}()" class="ns-bare ns-back" aria-label="Back">${NS_BACK}</button>` : '';
          const right = selecting
            ? `<div class="flex items-center gap-4"><button type="button" onclick="notifSelectAll()" class="ns-txt-btn">${allSel ? 'Deselect all' : 'Select all'}</button><button type="button" onclick="notifCancelSelect()" class="ns-txt-btn" aria-label="Cancel selection">Cancel</button></div>`
            : `<button type="button" onclick="toggleNotifMenu()" class="ns-bare" aria-label="More options" aria-haspopup="menu" aria-expanded="${notifMenuOpen ? 'true' : 'false'}">${Icon('menuLines','w-6 h-6')}</button>`;
          return `<div class="ns-head flex items-center justify-between px-5 pb-2 pt-1 flex-shrink-0" style="min-height:44px;">
              <div class="flex items-center gap-1 min-w-0">${back}<h1 class="text-base font-bold font-display grad-text truncate">${escapeHtml(head)}</h1></div>
              ${right}
            </div>`;
        }
        function notifSheetBarHTML(){
          if (!notifSelecting()) return '';
          const sel = notifSelected.size;
          const allPinned = sel > 0 && Array.from(notifSelected).every(id => { const n = notifData.find(x => x.id === id); return n && n.pinned; });
          const act = (fn, icon, label, cls) => `<button type="button" onclick="handleNotifAction('${fn}')" class="nb-act${cls ? ' ' + cls : ''}"${sel ? '' : ' disabled'}>${nbIcon(icon,'w-5 h-5')}<span>${label}</span></button>`;
          return `<div class="nb-bar flex-shrink-0">${act('pin', 'pin', allPinned ? 'Unpin' : 'Pin')}${act('read', 'read', 'Mark read')}${act('block', 'block', 'Block')}${act('delete', 'trash', 'Delete', 'nb-del')}</div>`;
        }
        function notifSheetPopHTML(){
          if (!notifMenuOpen || notifSelecting()) return '';
          const unreadN = notifData.filter(n => !n.read).length;
          return `
            <div onclick="toggleNotifMenu()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11002;background:transparent;"></div>
            <div class="nb-pop" role="menu">
              <button role="menuitem" onclick="notifStartSelect()">${Icon('check','w-5 h-5')}<span>Select notifications</span></button>
              <button role="menuitem" onclick="notifMarkAllFromMenu()"${unreadN ? '' : ' disabled'}>${Icon('check','w-5 h-5')}<span>Mark all as read</span>${unreadN ? `<em>${unreadN > 99 ? '99+' : unreadN}</em>` : ''}</button>
            </div>`;
        }
        function notifSheetWrapHTML(headHTML, bodyHTML){
          return `<div class="ns-wrap">${headHTML}<div class="ns-scroll overflow-y-auto no-scrollbar flex-1">${bodyHTML}</div>${notifSheetBarHTML()}</div>${notifSheetPopHTML()}`;
        }

        function notifLongPressSelect(id){
          notifMenuOpen = false;
          notifSelected.add(id);
          renderNotifTab();
        }
        // Grouped rows: hold selects every notification in the group; tap while selecting toggles the group
        function notifGroupLongPress(key){
          notifMenuOpen = false;
          notifGroupItems(key).forEach(n => notifSelected.add(n.id));
          renderNotifTab();
        }
        function notifGroupAllSelected(key){
          const items = notifGroupItems(key);
          return items.length > 0 && items.every(n => notifSelected.has(n.id));
        }
        function notifToggleGroupSelect(key){
          const items = notifGroupItems(key);
          if (notifGroupAllSelected(key)) items.forEach(n => notifSelected.delete(n.id));
          else items.forEach(n => notifSelected.add(n.id));
          renderNotifTab();
        }
        // Finds the direct chat with the person a notification is about and opens it. Returns false when
        // that chat isn't on this device yet, so the caller can fall back to the profile.
        function openChatForNotif(n){
          try {
            if (typeof convoArrays !== 'function' || typeof openConversation !== 'function') return false;
            const all = convoArrays().flat().filter(c => c && c.icon !== 'users');
            const rid = n.connectionRequestId || n.convoId;
            const hit = all.find(c => c.otherUserId && n.otherUserId && c.otherUserId === n.otherUserId)
              || (rid ? all.find(c => c.id === rid || c.connectionRequestId === rid) : null)
              || (n.id ? all.find(c => c.id === n.id || c.id === String(n.id).replace(/^accepted-/, '')) : null);
            if (!hit) return false;
            closeOverlay();
            openConversation(hit.id);
            return true;
          } catch (e) { return false; }
        }

        function notifTap(id){
          if (notifSelecting()){
            if (notifSelected.has(id)) notifSelected.delete(id); else notifSelected.add(id);
            renderNotifTab();
            return;
          }
          const n = notifData.find(x => x.id === id);
          if (!n) return;
          // Opening a notification means it has been seen: drop it from the bell count straight away
          if (!n.read) { n.read = true; queueSaveUserState(); refreshNotifBadge(); }
          if (n.type === 'call_attempt') {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            try { switchTab(3); inboxFilterTab('requests'); loadIncomingConnectionRequests(); } catch (e) {}
            return;
          }
          if ((n.type === 'message' || n.type === 'missed_call' || n.type === 'info' || n.type === 'group') && n.convoId) {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            openConversation(n.convoId);
            return;
          }
          if ((n.type === 'post' || n.type === 'comment' || n.type === 'like' || n.type === 'repost' || n.type === 'tag' || n.type === 'share') && n.postId != null && typeof openPostDetail === 'function') {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            switchTab(0);
            // Open the post itself (fetched directly if it isn't loaded on this device yet).
            if (typeof openPostById === 'function') openPostById(n.postId);
            return;
          }
          if (n.type === 'classroom' && !n.__openDirect && (n.body || n.message)) {
            openNotifDetail(id);
            return;
          }
          if (n.type === 'classroom' && n.classId && typeof openOverlay === 'function') {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            currentClassId = n.classId;
            if (n.workId && typeof openClassworkDetail === 'function') {
              openClassworkDetail(n.workId);
            } else {
              // Join-request / new-enrollment notices set tab:'people' so tapping them lands straight on
              // the roster (where Approve/Deny live) instead of the stream
              classDetailTab = n.tab || 'stream';
              openOverlay('classDetail');
            }
            return;
          }
          if (/^cw_/.test(n.type || '') && n.collabId) {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            closeOverlay();
            if (window.CW) CW.openFromNotice(n);
            return;
          }
          if (n.liveFileId && window.LW) {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            closeOverlay();
            LW.openFile(n.liveFileId, null, { comment: n.commentId || null });
            return;
          }
          if ((n.type === 'meeting_admin' || n.type === 'meeting_reminder') && n.meetingCode) {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            openMeetingByCode(n.meetingCode);
            return;
          }
          if ((n.type === 'opportunity' || n.type === 'application_status' || n.type === 'application_message' || n.type === 'interview_scheduled') && n.jobId && typeof openJobDetail === 'function') {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            openJobDetail(n.jobId);
            return;
          }
          if (n.route === 'tutor' && window.TC) {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            closeOverlay();
            TC.open();
            return;
          }
          if (n.route === 'payments' && typeof openPayments === 'function') {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            openPayments(n.tab || 'rewards');
            return;
          }
          if (n.route === 'careerMatches' && typeof openCareerMatchesPage === 'function') {
            n.read = true;
            queueSaveUserState();
            closeOverlay();
            openCareerMatchesPage();
            return;
          }
          // Once two people are connected, tapping the notice goes straight to their chat so they can
          // message each other (not to the profile). Covers "X accepted your request" and a request you
          // accepted yourself.
          if ((n.type === 'connect_accepted' || (n.type === 'connect_request' && n.connectionStatus === 'accepted')) && (n.otherUserId || n.connectionRequestId || n.convoId)) {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            if (openChatForNotif(n)) return;
          }
          if ((n.type === 'connect_accepted' || n.type === 'connect_request') && n.otherUserId && typeof openPersonProfile === 'function') {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            openPersonProfile(n.otherUserId, { name: n.name, icon: n.icon, avatarBg: n.iconBg });
            return;
          }
          // Anything else has nowhere to go: show what it says in full.
          if (n.body || n.message) { openNotifDetail(id); renderNotifTab(); return; }
          if (!n.read) {
            n.read = true;
            queueSaveUserState();
            refreshNotifBadge();
            renderNotifTab();
          }
        }
        // Desktop has no long-press, and the top-right menu is hidden there, so selecting needs its own action bar
        function notifSelectBarHTML(){
          const n = notifSelected.size;
          if (!n) return '';
          /* phones: no panel above the filter pills; the count is in the title and the actions are in the top-right menu */
          if (window.innerWidth < 1100) return '';
          const ic = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
          const btn = (fn, d, label, cls) => `<button type="button" onclick="${fn}" class="notif-selbar-btn ${cls || ''}" title="${label}" aria-label="${label}">${ic(d)}<span>${label}</span></button>`;
          return `
            <div class="notif-selbar">
              <div class="notif-selbar-top">
                <button type="button" onclick="notifCancelSelect()" class="notif-selbar-btn" title="Cancel" aria-label="Cancel">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button>
                <span class="notif-selbar-count">${n} selected</span>
              </div>
              <div class="notif-selbar-actions">
                ${btn("handleNotifAction('read')", '<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'Mark read')}
                ${btn("handleNotifAction('pin')", '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>', 'Pin')}
                ${btn("handleNotifAction('delete')", '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>', 'Delete', 'danger')}
              </div>
            </div>`;
        }
        function notifCancelSelect(){
          notifSelected.clear(); window.__notifSelectMode = false;
          renderNotifTab();
        }

        // ---- Grouping ----
        let notifGroupOpenKey = null;

        function notifGroupKey(n){
          if (!n || n.source === 'classroom') return null;
          if (n.type === 'connect_request' || n.type === 'connect_accepted') return null;
          if (n.type === 'message' || n.type === 'missed_call') return 'convo:' + (n.convoId || n.otherUserId || n.name);
          if (n.type === 'application_message') return 'jobmsg:' + (n.jobId || n.name);
          if (n.type === 'application_status' || n.type === 'poster_approved' || n.type === 'poster_denied' || n.type === 'opportunity_reported') return 'type:' + n.type;
          return null;
        }

        function notifGroupItems(key){
          return notifData.filter(n => notifGroupKey(n) === key);
        }

        function notifBuildGroups(){
          const counts = {};
          notifData.forEach(n => { const k = notifGroupKey(n); if (k) counts[k] = (counts[k] || 0) + 1; });
          const seen = new Set();
          const rows = [];
          const ordered = notifData.map((n, i) => ({ n, i })).sort((x, y) => ((y.n.pinned ? 1 : 0) - (x.n.pinned ? 1 : 0)) || (x.i - y.i)).map(x => x.n);
          ordered.forEach(n => {
            const k = notifGroupKey(n);
            if (k && counts[k] > 1) {
              if (seen.has(k)) return;
              seen.add(k);
              rows.push({ group: true, key: k, items: notifGroupItems(k) });
            } else {
              rows.push({ group: false, n });
            }
          });
          return rows;
        }

        function notifOpenGroup(key){
          if (notifSelecting()) { notifToggleGroupSelect(key); return; }
          notifGroupOpenKey = key;
          let changed = false;
          notifGroupItems(key).forEach(n => { if (!n.read) { n.read = true; changed = true; } });
          if (changed) { queueSaveUserState(); refreshNotifBadge(); }
          renderNotifTab();
        }
        function notifCloseGroup(){
          notifGroupOpenKey = null;
          renderNotifTab();
        }
        function notifGroupBack(){
          if (notifGroupOpenKey) notifCloseGroup(); else closeOverlay();
        }
        function notifMarkGroupRead(key){
          notifGroupItems(key).forEach(n => { n.read = true; });
          queueSaveUserState();
          refreshNotifBadge();
          renderNotifTab();
        }
        function notifDeleteGroup(key){
          for (let i = notifData.length - 1; i >= 0; i--){
            if (notifGroupKey(notifData[i]) === key) notifData.splice(i, 1);
          }
          notifGroupOpenKey = null;
          queueSaveUserState();
          refreshNotifBadge();
          renderNotifTab();
        }

        function notifGroupRowHTML(g){
          const items = g.items;
          const latest = items[0];
          const unread = items.filter(n => !n.read).length;
          const allRead = unread === 0;
          const title = (latest.type === 'message' || latest.type === 'missed_call') ? latest.name : (latest.name || 'Notifications');
          const preview = latest.body || latest.message || '';
          const selecting = notifSelecting();
          const isSel = notifGroupAllSelected(g.key);
          const gk = escapeForJsAttr(g.key);
          return `
            <div class="nrow-swipe">
              <div class="nrow-in ${isSel ? 'sel' : ''}"
                onmousedown="startPress('notifGroupLongPress','${gk}', event)" onmouseup="endPress()" onmouseleave="endPress()"
                ontouchstart="startPress('notifGroupLongPress','${gk}', event)" ontouchend="endPress()" ontouchmove="movePress(event)" ontouchcancel="endPress()"
                onclick="nrowTap('notifOpenGroup','${gk}', this)">
                ${(selecting ? nSelRing(isSel) : '') + (notifAvatar2(latest))}
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-1.5">
                    <div class="nrow-t truncate" style="font-weight:${allRead ? 600 : 800};${allRead ? 'color:#6b7280;' : ''}">${escapeHtml(title)}</div>
                  </div>
                  <div class="nrow-m ${allRead ? '' : 'nrow-m-u'}">${escapeHtml(preview)}</div>
                </div>
                <div class="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <div class="text-[11px] whitespace-nowrap" style="color:${allRead ? '#9ca3af' : '#1e90ff'};font-weight:${allRead ? 500 : 700};">${formatNotifTime(latest.createdAt)}</div>
                  ${allRead ? '' : `<span class="nrow-dot nrow-count">${unread > 99 ? '99+' : unread}</span>`}
                </div>
              </div>
            </div>`;
        }

        function notifGroupTitle(key, items){
          const first = items[0];
          if (!first) return 'Notifications';
          if (key.indexOf('convo:') === 0) return first.name || 'Messages';
          return first.name || 'Notifications';
        }

        function notifGroupDetailHTML(key){
          const items = notifGroupItems(key);
          if (!items.length) { notifGroupOpenKey = null; return null; }
          const title = notifGroupTitle(key, items);
          const cards = notifCards(items, { selected: notifSelected, selectMode: notifSelecting(), longPressFn: 'notifLongPressSelect', tapFn: 'notifTap', full: true });
          const topRow = `
                <div class="flex items-center justify-between mb-3">
                  <div class="text-xs text-gray-400">${items.length} ${items.length === 1 ? 'notification' : 'notifications'}</div>
                  <div class="flex items-center gap-4">
                    <button onclick="notifMarkGroupRead('${key}')" class="text-xs font-semibold" style="color:${ROYAL};">Mark all read</button>
                    <button onclick="notifDeleteGroup('${key}')" class="text-xs font-semibold text-red-500">Clear all</button>
                  </div>
                </div>`;
          if (notifPhone()) {
            return notifSheetWrapHTML(
              notifSheetHeadHTML(title, { back: 'notifGroupBack' }),
              `<div class="p-5 notif-wrap">${topRow}<div class="notif-list space-y-2">${cards}</div></div>`
            );
          }
          return `
            <div class="overflow-y-auto no-scrollbar flex-1 bg-gray-50">
              ${menuOverlayHeader(escapeHtml(title), notifMenuOpen, 'toggleNotifMenu', notifActionsDropdownHTML('handleNotifAction', { sheetToggle: 'toggleNotifMenu' }), { backFn: notifSelected.size ? 'notifCancelSelect' : 'notifGroupBack', hideMenuOnDesktop: true, notifHead: true, menuIcon: 'menuLines' })}
              <div class="p-5">
                ${topRow}
                <div class="notif-list space-y-2">${cards}</div>
              </div>
            </div>`;
        }

        function renderNotifTab(){
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind !== 'notifications') return;
          const ov = document.getElementById('overlay');
          const prevNotifScrollEl = ov.querySelector('.overflow-y-auto');
          const prevNotifScrollTop = prevNotifScrollEl ? prevNotifScrollEl.scrollTop : 0;
          const prevNfilterEl = ov.querySelector('.nfilter');
          const prevNfilterLeft = prevNfilterEl ? prevNfilterEl.scrollLeft : null;
          let html = notifGroupOpenKey ? notifGroupDetailHTML(notifGroupOpenKey) : null;
          if (!html) {
            const allRows = notifBuildGroups();
            const rowUnread = r => r.group ? r.items.some(n => !n.read) : !r.n.read;
            const rows = allRows.filter(r => notifPassesFilter(r.group ? r.items : [r.n]));
            const renderRow = r => r.group ? notifGroupRowHTML(r) : notifCards([r.n], { selected: notifSelected, selectMode: notifSelecting(), longPressFn: 'notifLongPressSelect', tapFn: 'notifTap' });
            const newRows = rows.filter(rowUnread), oldRows = rows.filter(r => !rowUnread(r));
            const secHead = (t, action) => `<div class="nsec"><span>${t}</span>${action || ''}</div>`;
            let listHTML = '';
            if (newRows.length) listHTML += secHead('New', `<button onclick="notifMarkAllReadTap()">Mark all read</button>`) + `<div class="space-y-2">${newRows.map(renderRow).join('')}</div>`;
            if (oldRows.length) listHTML += (newRows.length ? secHead('Earlier') : '') + `<div class="space-y-2">${oldRows.map(renderRow).join('')}</div>`;
            if (!rows.length) listHTML = `<div class="text-center" style="padding:56px 0 40px;"><div class="text-gray-500" style="font-family:'Gendy','Montserrat',sans-serif;font-weight:400;font-size:16px;">${notifFilter === 'all' ? 'No notifications yet' : 'Nothing here'}</div>${notifFilter === 'all' && window.TUS ? `<div class="tus-nap">${TUS.img('sleepy')}</div>` : ''}</div>`;
            if (notifPhone()) {
              html = notifSheetWrapHTML(
                notifSheetHeadHTML('Notifications'),
                `<div class="px-5 pt-2 pb-8 notif-wrap">
                  ${notifFilterChipsHTML()}
                  <div class="notif-list">${listHTML}</div>
                </div>`
              );
            } else {
              html = `
              <div class="overflow-y-auto no-scrollbar flex-1 bg-gray-50">
                ${menuOverlayHeader('Notifications', notifMenuOpen, 'toggleNotifMenu', notifActionsDropdownHTML('handleNotifAction', { sheetToggle: 'toggleNotifMenu' }), { backFn: 'closeOverlay', hideBack: true, titleLeft: true, titleSize: 'text-base', hideMenuOnDesktop: true, shortDashes: true, notifHead: true, menuIcon: 'menuLines', deskCrumb: [['Notifications']] })}
                <div class="px-5 pt-4 pb-8 notif-wrap">
                  ${notifSelectBarHTML()}
                  ${notifFilterChipsHTML()}
                  <div class="notif-list">${listHTML}</div>
                </div>
              </div>`;
            }
          }
          ov.innerHTML = html;
          // Keep the filter pills where they were (tapping the last one used to snap the row back to "All")
          const newNfilterEl = ov.querySelector('.nfilter');
          if (newNfilterEl && prevNfilterLeft !== null) {
            newNfilterEl.style.scrollBehavior = 'auto';
            newNfilterEl.scrollLeft = prevNfilterLeft;
            const onPill = newNfilterEl.querySelector('.filter-pill.on');
            if (onPill) {
              const pr = onPill.getBoundingClientRect(), rr = newNfilterEl.getBoundingClientRect();
              if (pr.right > rr.right - 8) newNfilterEl.scrollLeft += pr.right - rr.right + 16;
              else if (pr.left < rr.left + 8) newNfilterEl.scrollLeft -= rr.left - pr.left + 16;
            }
          }
          notifHydratePhotos();
          if (prevNotifScrollTop) {
            const restoredNotifScrollEl = ov.querySelector('.overflow-y-auto');
            if (restoredNotifScrollEl) restoredNotifScrollEl.scrollTop = prevNotifScrollTop;
          }
          attachMenuScrollCloser(ov.querySelector('.overflow-y-auto'), notifMenuOpen, 'toggleNotifMenu');
        }

        let notifItemMenuOpenId = null;

        let notifItemMenuRenderFn = 'renderNotifTab';
        function toggleNotifItemMenu(id, renderFnName, event){
          if (event) event.stopPropagation();
          notifItemMenuOpenId = (notifItemMenuOpenId === id) ? null : id;
          notifItemMenuRenderFn = renderFnName || 'renderNotifTab';
          const fn = window[notifItemMenuRenderFn];
          if (typeof fn === 'function') fn();
          // Near the bottom of the screen the menu opens upwards so it is never cut off
          const m = document.querySelector('.notif-item-menu');
          if (m) {
            const r = m.getBoundingClientRect();
            if (r.bottom > window.innerHeight - 12) m.classList.add('nmenu-up');
          }
        }
        function closeNotifItemMenu(){
          if (!notifItemMenuOpenId) return false;
          notifItemMenuOpenId = null;
          const fn = window[notifItemMenuRenderFn || 'renderNotifTab'];
          if (typeof fn === 'function') fn();
          return true;
        }
        // Tapping anywhere that is not the menu (or a row's "more" button) folds the menu back up
        // without also opening whatever was tapped
        (function(){
          const outside = (e) => {
            if (!notifItemMenuOpenId) return;
            const t = e.target;
            if (t && t.closest && (t.closest('.notif-item-menu') || t.closest('.nmenu-dots'))) return;
            e.stopPropagation();
            if (e.cancelable) e.preventDefault();
            closeNotifItemMenu();
          };
          document.addEventListener('click', outside, true);
          document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNotifItemMenu(); });
          document.addEventListener('scroll', (e) => {
            if (!notifItemMenuOpenId) return;
            if (e.target && e.target.closest && e.target.closest('.notif-item-menu')) return;
            closeNotifItemMenu();
          }, true);
        })();

        function notifItemAction(id, action, renderFnName){
          notifItemMenuOpenId = null;
          applyNotifAction(action, new Set([id]), function(){
            const fn = window[renderFnName || 'renderNotifTab'];
            if (typeof fn === 'function') fn();
          });
        }

        function notifItemSelect(id, renderFnName){
          notifItemMenuOpenId = null;
          notifSelected.add(id);
          const fn = window[renderFnName || 'renderNotifTab'];
          if (typeof fn === 'function') fn();
        }

        function notifItemMenuHTML(n, renderFn){
          const item = (action, icon, label, cls) => `<button role="menuitem" onclick="event.stopPropagation(); notifItemAction('${n.id}','${action}','${renderFn}')" class="nmenu-item ${cls || ''}">${nbIcon(icon,'w-4 h-4')}<span>${label}</span></button>`;
          return `
            <div role="menu" onclick="event.stopPropagation()" class="notif-item-menu nmenu">
              <button role="menuitem" onclick="event.stopPropagation(); notifItemSelect('${n.id}','${renderFn}')" class="nmenu-item">${Icon('check','w-4 h-4')}<span>Select</span></button>
              ${item('pin','pin', n.pinned ? 'Unpin' : 'Pin')}
              ${n.read ? '' : item('read','read','Mark as read')}
              ${item('block','block','Block')}
              <div class="nmenu-sep"></div>
              ${item('delete','trash','Delete','nmenu-danger')}
            </div>`;
        }

        // ---- Notifications: avatars with a small "what happened" badge, banner, filters, swipe-to-delete ----
        function notifCategory(n){
          if (!n) return 'other';
          if (n.source === 'classroom' || n.type === 'classroom' || n.type === 'meeting_admin' || n.type === 'meeting_reminder') return 'classes';
          if (n.type === 'message' || n.type === 'missed_call' || n.type === 'call_attempt' || n.type === 'group' || (n.type === 'info' && n.convoId)) return 'chats';
          if (/^livefile_/.test(n.type || '') || /^cw_/.test(n.type || '')) return 'chats';
          if (n.type === 'post' || n.type === 'comment' || n.type === 'like' || n.type === 'repost' || n.type === 'tag' || n.type === 'share') return 'posts';
          return 'other';
        }
        function notifBadgeColor(n){
          const c = notifCategory(n);
          if (n.type === 'like') return '#1e90ff';
          if (n.type === 'missed_call' || n.type === 'call_attempt') return '#6b7280';
          if (n.type === 'connect_request' || n.type === 'connect_accepted') return '#0ea5a4';
          if (c === 'chats') return '#1e90ff';
          if (c === 'classes' || c === 'posts') return '#4169e1';
          return '#6b7280';
        }
        // Collaborations and groups: two of the people in it, with a plus badge
        function notifCollabStack(n){
          try {
            const cid = n && n.convoId;
            if (!cid || String(cid).indexOf('collab-') !== 0 || typeof convoMeta === 'undefined') return '';
            const m = convoMeta[cid]; if (!m) return '';
            const all = (m.members || []);
            let ppl = all.filter(x => !x.mine);
            if (ppl.length < 2) ppl = ppl.concat(all.filter(x => x.mine));
            ppl = ppl.slice(0, 2);
            const tint = (id) => (typeof window.stittchAvTint === 'function' ? window.stittchAvTint(id) : 'avt avt1');
            const ini = (nm) => { const w = String(nm || '?').trim().split(/\s+/); return ((w[0] || '?')[0] + (w.length > 1 ? (w[w.length - 1] || '')[0] : '')).toUpperCase(); };
            const face = (x, k) => `<span class="nstk-f nstk-${k} ${x && x.photo ? '' : tint(x ? x.name : k)}">${x && x.photo ? `<img src="${escapeHtml(x.photo)}" alt="" loading="lazy">` : escapeHtml(x ? ini(x.name) : '')}</span>`;
            const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" width="11" height="11"><path d="M12 6v12M6 12h12"/></svg>';
            return `<div class="nav-av nstk">${face(ppl[0], 'a')}${face(ppl[1], 'b')}<div class="nav-av-b" style="background:#1e90ff;">${plus}</div></div>`;
          } catch (e) { return ''; }
        }
        function notifAvatar2(n){
          if (n.icon === 'logoligi') return `<div class="nav-av">${notifLogoligi()}</div>`;
          const uid = notifUserIdFor(n);
          if (!uid) { const stk = notifCollabStack(n); if (stk) return stk; }
          if (!uid) return `<div class="nav-av"><div class="nav-av-c nav-av-icon">${n.type === 'reward' ? NotifIcon('gift','w-5 h-5 nav-gift') : NotifIcon(n.type === 'like' ? 'like' : (n.icon || 'bell'),'w-5 h-5')}</div></div>`;
          const photo = notifPhotoFor(n);
          return `<div class="nav-av"><div class="nav-av-c" style="color:#6b7280;">${avatarMediaHTML(photo, 'user', 'w-6 h-6', n.name)}</div><div class="nav-av-b" style="background:${notifBadgeColor(n)};">${NotifIcon(n.type === 'like' ? 'like' : (n.icon || 'bell'),'w-2.5 h-2.5')}</div></div>`;
        }
        function notifPreviewText(n){
          return (n.message || n.body || '') + '';
        }

        // Banner: shows who and what; tapping it takes you to the chat / post / class it is about
        function showNotifBanner(n){
          if (!n) return;
          try {
            if (typeof currentOverlayKind !== 'undefined') {
              if (currentOverlayKind === 'notifications') return;
              if (currentOverlayKind === 'conversation' && n.convoId && typeof activeConvoId !== 'undefined' && activeConvoId === n.convoId) return;
            }
            if (document.visibilityState === 'hidden') return;
          } catch (e) {}
          // Desktop: a card in the top-right corner (stacked, up to 3) with Reply / Mark as read; phones keep the top banner below
          if (window.innerWidth >= 1100) { try { if (showDeskNotifCard(n)) return; } catch (e) {} }
          const old = document.getElementById('notif-banner');
          if (old) old.remove();
          const el = document.createElement('div');
          el.id = 'notif-banner';
          el.className = 'nbn';
          const notice = document.getElementById('app-notice-banner');
          if (notice) { try { el.style.top = Math.round(notice.getBoundingClientRect().bottom + 8) + 'px'; } catch (e) {} }
          el.innerHTML = notifAvatar2(n) +
            `<div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;gap:8px;"><div class="nbn-t">${escapeHtml(n.name || 'Stittch')}</div><div class="nbn-time">now</div></div><div class="nbn-m">${escapeHtml(String(notifPreviewText(n) || '').slice(0, 50))}</div></div>` +
            `<span style="color:#9ca3af;flex-shrink:0;">${RowArrow('w-4 h-4')}</span>`;
          el.addEventListener('click', () => { el.remove(); notifBannerTap(n.id); });
          document.body.appendChild(el);
          if (typeof enableSwipeDismiss === 'function') enableSwipeDismiss(el, () => el.remove());
          setTimeout(() => { if (el.isConnected) el.remove(); }, 6500);
          notifHydratePhotos([n]);
        }
        function showDeskNotifCard(n){
          let st = document.getElementById('desk-notif-stack');
          if (!st) { st = document.createElement('div'); st.id = 'desk-notif-stack'; document.body.appendChild(st); }
          const isChat = !!n.convoId;
          const el = document.createElement('div');
          el.className = 'dn-card';
          el.innerHTML =
            '<button type="button" class="dn-x" aria-label="Close"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
            '<div class="dn-row"><div class="dn-av">' + notifAvatar2(n) + '</div><div class="dn-main"><div class="dn-top"><div class="dn-name">' + escapeHtml(n.name || 'Stittch') + '</div><div class="dn-time">now</div></div>' +
            '<div class="dn-msg">' + escapeHtml(String(notifPreviewText(n) || '').slice(0, 140)) + '</div></div></div>' +
            '<div class="dn-btns"><button type="button" class="dn-b1">' + (isChat ? 'Reply' : 'Open') + '</button>' + (n.id != null ? '<button type="button" class="dn-b2">Mark as read</button>' : '') + '</div>' +
            '<div class="dn-bar"></div>';
          const close = () => { if (el.isConnected) { el.classList.add('dn-out'); setTimeout(() => el.remove(), 160); } };
          el.querySelector('.dn-x').addEventListener('click', (e) => { e.stopPropagation(); close(); });
          el.querySelector('.dn-b1').addEventListener('click', (e) => { e.stopPropagation(); el.remove(); notifBannerTap(n.id); });
          const mr = el.querySelector('.dn-b2');
          if (mr) mr.addEventListener('click', (e) => {
            e.stopPropagation();
            try { const x = notifData.find(q => q.id === n.id); if (x) { x.read = true; queueSaveUserState(); refreshNotifBadge(); } } catch (err) {}
            close();
          });
          el.addEventListener('click', () => { el.remove(); notifBannerTap(n.id); });
          st.appendChild(el);
          while (st.children.length > 3) st.firstElementChild.remove();
          setTimeout(close, 7000);
          notifHydratePhotos([n]);
          return true;
        }
        function notifBannerTap(id){
          const n = notifData.find(x => x.id === id);
          if (!n) return;
          try { notifSelected.clear(); } catch (e) {}
          notifTap(id);
        }

        // Filters + sections
        let notifFilter = 'all';
        function setNotifFilter(f){ notifFilter = f; renderNotifTab(); }
        function notifPassesFilter(items){
          return items.some(n => notifFilter === 'all' ? true : notifFilter === 'unread' ? !n.read : notifCategory(n) === notifFilter);
        }
        function notifMarkAllReadTap(){
          markAllNotifsRead();
          renderNotifTab();
        }
        function notifFilterChipsHTML(){
          const unread = notifData.filter(n => !n.read).length;
          const chips = [['all','All'],['unread','Unread' + (unread ? ' ' + unread : '')],['chats','Chats'],['classes','Classes'],['posts','Posts']];
          return `<div class="nfilter">${chips.map(([k,l]) => `<button class="filter-pill flex-shrink-0 ${notifFilter === k ? 'on' : ''}" onclick="setNotifFilter('${k}')">${l}</button>`).join('')}</div>`;
        }

        // Swipe a row left to reveal Delete (touch)
        function nrowClose(sw){
          if (!sw) return;
          const inner = sw.querySelector('.nrow-in');
          if (inner) inner.style.transform = '';
          delete sw.dataset.open;
        }
        function nrowTap(fnName, id, el){
          if (window.__nrowSwiped && Date.now() - window.__nrowSwiped < 350) return;
          const sw = el && el.closest ? el.closest('.nrow-swipe') : null;
          if (sw && sw.dataset.open === '1') { nrowClose(sw); return; }
          handleRowTap(fnName, id);
        }
        (function initNotifSwipe(){
          // Swipe-to-delete is turned off: rows no longer slide left.
          if (true) return;
          if (window.__notifSwipeInit) return;
          window.__notifSwipeInit = true;
          let row = null, inner = null, sx = 0, sy = 0, dx = 0, horiz = null, wasOpen = false;
          document.addEventListener('touchstart', e => {
            const r = e.target && e.target.closest ? e.target.closest('.nrow-swipe') : null;
            document.querySelectorAll('.nrow-swipe[data-open="1"]').forEach(o => { if (o !== r) nrowClose(o); });
            if (!r || window.innerWidth >= 1100 || e.target.closest('button, .nrow-del')) { row = null; return; }
            row = r; inner = r.querySelector('.nrow-in');
            sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; horiz = null; wasOpen = r.dataset.open === '1';
            if (inner) inner.style.transition = 'none';
          }, { passive: true });
          document.addEventListener('touchmove', e => {
            if (!row || !inner) return;
            dx = e.touches[0].clientX - sx;
            const dy = e.touches[0].clientY - sy;
            if (horiz === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) horiz = Math.abs(dx) > Math.abs(dy);
            if (!horiz) return;
            const base = wasOpen ? -96 : 0;
            inner.style.transform = 'translateX(' + Math.max(-96, Math.min(0, base + dx)) + 'px)';
          }, { passive: true });
          document.addEventListener('touchend', () => {
            if (!row || !inner) { row = null; return; }
            inner.style.transition = '';
            if (horiz) {
              window.__nrowSwiped = Date.now();
              const t = (wasOpen ? -96 : 0) + dx;
              if (t < -48) { inner.style.transform = 'translateX(-96px)'; row.dataset.open = '1'; }
              else { inner.style.transform = ''; delete row.dataset.open; }
            }
            row = null;
          }, { passive: true });
        })();

        // Select mode: a small ring before the avatar (fills with a thin check when picked); the avatar stays visible
        function nSelRing(on){
          return `<span class="n-selring${on ? ' on' : ''}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>`;
        }
        function notifCards(list, opts){
          opts = opts || {};
          const selectedSet = opts.selected || new Set();
          const longPressFn = opts.longPressFn || 'notifLongPressSelect';
          const tapFn = opts.tapFn || 'notifTap';
          const renderFn = opts.renderFn || 'renderNotifTab';
          const selecting = selectedSet.size > 0 || !!opts.selectMode;
          startNotifTimeTicker();
          return (list || notifData).map(n => {
            const isSel = selectedSet.has(n.id);
            const itemMenuOpen = notifItemMenuOpenId === n.id;
            const unread = !n.read;
            return `
            <div class="nrow-swipe">
              <div class="nrow-in ${isSel ? 'sel' : ''}"
                onmousedown="startPress('${longPressFn}','${n.id}', event)" onmouseup="endPress()" onmouseleave="endPress()"
                ontouchstart="startPress('${longPressFn}','${n.id}', event)" ontouchend="endPress()" ontouchmove="movePress(event)" ontouchcancel="endPress()"
                onclick="nrowTap('${tapFn}','${n.id}', this)">
                ${(selecting ? nSelRing(isSel) : '') + (notifAvatar2(n))}
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-1.5">
                    <div class="nrow-t truncate" style="font-weight:${unread && n.type !== 'reward' ? 800 : 600};${unread ? '' : 'color:#6b7280;'}">${escapeHtml(n.name)}</div>
                    ${(opts.groupCounts && opts.groupCounts[n.id] > 1) ? `<span class="nrow-grp">${opts.groupCounts[n.id]} new</span>` : ''}
                    ${n.pinned ? Icon('pushpinOutline','w-3.5 h-3.5 text-amber-600') : ''}
                  </div>
                  <div class="nrow-m ${unread ? 'nrow-m-u' : ''}" style="${opts.full ? 'display:block;-webkit-line-clamp:unset;' : ''}">${escapeHtml(notifPreviewText(n))}</div>
                  ${n.type === 'connect_request' ? `<div class="mt-2">${connectRequestActionsHTML(n)}</div>` : ''}
                </div>
                <div class="flex flex-col items-end gap-1.5 flex-shrink-0 relative">
                  <div class="text-[11px] whitespace-nowrap" style="color:${unread ? '#1e90ff' : '#9ca3af'};font-weight:${unread ? 700 : 500};" data-notif-time="${n.id}">${formatNotifTime(n.createdAt)}</div>
                  <div class="flex items-center gap-1">
                  ${selecting ? '' : (unread ? `<span class="nrow-dot nrow-count">${(opts.groupUnread && opts.groupUnread[n.id]) || 1}</span>` : '')}
                  ${selecting ? '' : `<div class="nmenu-anchor"><button onclick="toggleNotifItemMenu('${n.id}','${renderFn}', event)" class="notif-action-desktop nmenu-dots w-7 h-7 flex items-center justify-center text-gray-400 hover:text-gray-600" title="More options" aria-haspopup="menu" aria-expanded="${itemMenuOpen ? 'true' : 'false'}">${Icon('dots','w-4 h-4')}</button>
                  ${itemMenuOpen ? notifItemMenuHTML(n, renderFn) : ''}</div>`}
                  </div>
                </div>
              </div>
            </div>`;
          }).join('');
        }

        // ---- Connection request accept/decline ----
        function connectRequestActionsHTML(n){
          if (n.connectionStatus === 'accepted'){
            return `<div class="flex items-center gap-1 text-xs font-semibold flex-shrink-0" style="color:${ROYAL};">${IconBold('check','w-3.5 h-3.5')} Accepted</div>`;
          }
          if (n.connectionStatus === 'declined'){
            return `<div class="flex items-center gap-1 text-xs font-semibold text-gray-400 flex-shrink-0">${IconBold('close','w-3.5 h-3.5')} Declined</div>`;
          }
          return `
            <div class="flex items-center gap-1.5 flex-shrink-0">
              <button onclick="event.stopPropagation(); declineConnection('${n.id}')" aria-label="Decline" class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-white" style="border:1.5px solid #d1d5db;color:#6b7280;">${IconBold('close','w-3.5 h-3.5')}</button>
              <button onclick="event.stopPropagation(); acceptConnection('${n.id}')" aria-label="Accept" class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-white" style="border:1.5px solid ${ROYAL};color:${ROYAL};">${IconBold('check','w-3.5 h-3.5')}</button>
            </div>`;
        }

        // Keeps the notification for a connection request in step with the Requests list (and the
        // other way round)
        function syncConnectNotif(match, action){
          try {
            if (typeof notifData === 'undefined' || !Array.isArray(notifData)) return;
            const hit = (n) => n && n.type === 'connect_request' && (
              (match.requestId && (n.id === match.requestId || n.connectionRequestId === match.requestId)) ||
              (match.otherUserId && n.otherUserId === match.otherUserId));
            let changed = false;
            for (let i = notifData.length - 1; i >= 0; i--) {
              const n = notifData[i];
              if (!hit(n)) continue;
              if (action === 'remove') { notifData.splice(i, 1); changed = true; }
              else if (n.connectionStatus !== action) { n.connectionStatus = action; n.read = true; changed = true; }
            }
            if (!changed) return;
            if (typeof queueSaveUserState === 'function') queueSaveUserState();
            if (typeof refreshNotifBadge === 'function') refreshNotifBadge();
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications' && typeof renderNotifTab === 'function') renderNotifTab();
            if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'pinned' && typeof renderRightPanelBody === 'function') renderRightPanelBody();
          } catch (e) {}
        }

        function deleteNotif(id){
          const idx = notifData.findIndex(x => x.id === id);
          if (idx === -1) return;
          notifData.splice(idx, 1);
          queueSaveUserState();
          refreshNotifBadge();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications') renderNotifTab();
          if ((typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'classAnnouncements') || (typeof noticeSheetOpen === 'function' && noticeSheetOpen())) renderClassAnnouncementsTab();
          if (typeof rightPanelMode !== 'undefined' && rightPanelMode === 'pinned') renderRightPanelBody();
        }

        function acceptConnection(id){
          const n = notifData.find(x => x.id === id);
          if (!n) return;
          n.connectionStatus = 'accepted';
          n.read = true;
          queueSaveUserState();
          if (typeof acceptRequest === 'function') acceptRequest(id);
          refreshNotifBadge();
          renderNotifTab();
        }

        function declineConnection(id){
          const n = notifData.find(x => x.id === id);
          if (!n) return;
          n.connectionStatus = 'declined';
          n.read = true;
          queueSaveUserState();
          if (typeof rejectRequest === 'function') rejectRequest(id);
          refreshNotifBadge();
          renderNotifTab();
        }

        function applyNotifAction(action, selectedSet, doneFn){
          if (!selectedSet.size){
            doneFn();
            openAppAlertModal('Tap and hold a message to select it first.');
            return;
          }
          const ids = Array.from(selectedSet);
          if (action === 'delete'){
            for (let i = notifData.length - 1; i >= 0; i--){
              if (selectedSet.has(notifData[i].id)) notifData.splice(i, 1);
            }
          } else if (action === 'pin'){
            ids.forEach(id => {
              const n = notifData.find(x => x.id === id);
              if (n) n.pinned = !n.pinned;
            });
            notifData.sort((a,b) => (b.pinned?1:0) - (a.pinned?1:0));
          } else if (action === 'read'){
            ids.forEach(id => {
              const n = notifData.find(x => x.id === id);
              if (n) n.read = true;
            });
          } else if (action === 'block'){
            const names = new Set(ids.map(id => { const n = notifData.find(x => x.id === id); return n && n.name; }));
            names.forEach(name => { if (name) blockAccount(name); });
            for (let i = notifData.length - 1; i >= 0; i--){
              if (names.has(notifData[i].name)) notifData.splice(i, 1);
            }
          }
          queueSaveUserState();
          doneFn();
        }

        // ---- Classroom notice board tab ----
        // Back from the Notice Board returns to the page it was opened from (a space, for example),
        // and only drops to the Workspace when it was opened straight from the Workspace itself
        function noticeBoardBack(fromPopState){
          noticeBoardMenuOpen = false;
          if (overlayReturnTo && overlayReturnTo !== 'classAnnouncements') {
            if (fromPopState === true) overlayHistoryPushed = false;
            overlayGoBack();
            return;
          }
          closeOverlay(fromPopState === true);
        }
        function handleNoticeAction(action){
          noticeBoardMenuOpen = false;
          applyNotifAction(action, noticeSelected, function(){
            noticeSelected.clear(); window.__nbSelectMode = false;
            renderClassAnnouncementsTab();
            if (rightPanelMode === 'pinned') renderRightPanelBody();
          });
        }
        function handleNotifAction(action){
          notifMenuOpen = false;
          applyNotifAction(action, notifSelected, function(){ notifSelected.clear(); window.__notifSelectMode = false; renderNotifTab(); });
        }

        let noticeSelected = new Set();

        function noticeLongPressSelect(id){
          noticeSelected.add(id);
          renderClassAnnouncementsTab();
        }
        function nbSelecting(){ return noticeSelected.size > 0 || !!window.__nbSelectMode; }
        function noticeTap(id){
          if (nbSelecting()){
            if (noticeSelected.has(id)) noticeSelected.delete(id); else noticeSelected.add(id);
            renderClassAnnouncementsTab();
            return;
          }
          { const nn = notifData.find(x => x.id === id); if (nn) { let ch = false; noticePeers(nn).concat([nn]).forEach(x => { if (!x.read) { x.read = true; ch = true; } }); if (ch) { queueSaveUserState(); refreshNotifBadge(); } } }
          openNotifDetail(id);
        }

        // ---- Notification detail sheet ----
        function notifDetailSheetHTML(d){
          return `
            <div id="notifDetailModal" class="fixed inset-0 z-50 flex items-end" style="z-index:11100;background:rgba(0,0,0,0.5);" onclick="closeNotifDetail()">
              <div class="w-full bg-white" style="border-radius:22px 22px 0 0;padding:14px 20px calc(env(safe-area-inset-bottom, 0px) + 20px);max-height:80%;overflow-y:auto;" onclick="event.stopPropagation()">
                <div style="width:42px;height:5px;border-radius:9999px;background:#c7cad1;margin:0 auto 14px;"></div>
                <div class="min-w-0">
                  <div class="font-bold text-gray-800" style="font-size:18px !important;line-height:1.3;">${escapeHtml(d.title)}</div>
                  ${d.time ? `<div class="text-gray-400" style="font-size:13px !important;margin-top:3px;">${escapeHtml(d.time)}</div>` : ''}
                </div>
                <div style="height:1px;background:#e8ecf3;margin:16px 0 14px;"></div>
                <div class="text-gray-600" style="font-size:15px !important;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;">${escapeHtml(d.body)}</div>
                ${d.openFn ? `<button onclick="closeNotifDetail(); ${d.openFn}" class="w-full font-semibold text-white" style="margin-top:26px !important;height:54px;font-size:16px !important;border-radius:20px !important;corner-shape:squircle;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);">${escapeHtml(d.openLabel || 'Open')}</button>` : ''}
              </div>
            </div>`;
        }
        function showNotifDetail(d){
          closeNotifDetail();
          const wrap = document.createElement('div');
          wrap.id = 'notifDetailWrap';
          wrap.innerHTML = notifDetailSheetHTML(d);
          document.body.appendChild(wrap);
        }
        function closeNotifDetail(){
          const w = document.getElementById('notifDetailWrap');
          if (w) w.remove();
        }
        function openNotifTarget(id){
          const n = notifData.find(x => x.id === id);
          if (!n) return;
          closeNoticeBoardSheet();
          n.__openDirect = true;
          try { notifTap(id); } finally { n.__openDirect = false; }
        }
        function openNotifDetail(id){
          const n = notifData.find(x => x.id === id);
          if (!n) return;
          if (!n.read) { n.read = true; queueSaveUserState(); refreshNotifBadge(); }
          const isCancel = n.type === 'cancel_reason' && typeof isCurrentUserAdmin === 'function' && isCurrentUserAdmin();
          const canOpen = (n.type === 'classroom' && n.classId) || isCancel;
          showNotifDetail({
            icon: n.icon, iconBg: n.iconBg, iconClass: n.iconClass,
            title: n.name || 'Notification',
            time: (typeof formatNotifTime === 'function' && n.createdAt) ? formatNotifTime(n.createdAt) : '',
            body: n.body || n.message || '',
            openFn: isCancel ? 'openAdminCancellations()' : (canOpen ? `openNotifTarget('${n.id}')` : ''),
            openLabel: isCancel ? 'See cancellations' : 'Open space'
          });
          if ((typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'classAnnouncements') || noticeSheetOpen()) renderClassAnnouncementsTab();
        }
        function noticeCancelSelect(){
          noticeSelected.clear(); window.__nbSelectMode = false;
          renderClassAnnouncementsTab();
        }
        // Notice Board menu (the three dots): actions that work without selecting anything first
        function nbStartSelect(){
          noticeBoardMenuOpen = false; window.__nbSelectMode = true;
          renderClassAnnouncementsTab();
        }
        function nbMarkAllRead(){
          noticeBoardMenuOpen = false;
          let ch = false;
          notifData.forEach(n => { if (nbInScope(n) && !n.read) { n.read = true; ch = true; } });
          if (ch) { queueSaveUserState(); refreshNotifBadge(); }
          renderClassAnnouncementsTab();
        }
        function nbSelectAll(){
          const all = notifData.filter(n => nbInScope(n) && (window.__nbFilter !== 'pinned' || n.pinned));
          const seen = new Set();
          all.forEach(n => {
            if (!n.pinned) { const k = n.name + '|' + n.message; if (seen.has(k)) return; seen.add(k); }
            noticeSelected.add(n.id);
          });
          renderClassAnnouncementsTab();
        }

        // Pinned messages always sit at the very top, under their own label, however new ones arrive
        function noticePeers(n){
          return notifData.filter(x => x && x.source === 'classroom' && x.name === n.name && x.message === n.message && !x.pinned);
        }
        function noticePinnedFirstHTML(list){
          const base = { selected: noticeSelected, selectMode: nbSelecting(), longPressFn: 'noticeLongPressSelect', tapFn: 'noticeTap', renderFn: 'renderClassAnnouncementsTab' };
          const pinned = list.filter(n => n.pinned);
          const rest = list.filter(n => !n.pinned);
          // Identical notices (same space, same message) fold into one row with a count
          const seen = new Set(), reps = [], groupCounts = {}, groupUnread = {};
          rest.forEach(n => {
            const k = n.name + '|' + n.message;
            if (seen.has(k)) return;
            seen.add(k); reps.push(n);
            const peers = rest.filter(x => x.name === n.name && x.message === n.message);
            groupCounts[n.id] = peers.length;
            groupUnread[n.id] = peers.filter(x => !x.read).length;
          });
          const restOpts = Object.assign({ groupCounts, groupUnread }, base);
          if (!pinned.length) return notifCards(reps, restOpts);
          const lab = t => `<div class="op-sec nb-lab">${t}</div>`;
          return lab('Pinned') + notifCards(pinned, base) + (reps.length ? `<div style="height:10px;"></div>` + lab('Earlier') + notifCards(reps, restOpts) : '');
        }

        // board only shows stuff from the page you opened it on
        function nbInScope(n){
          const sc = window.__nbScope || { k: 'all' };
          if (n.source !== 'classroom' || sc.k === 'courses' || sc.k === 'tutor') return false;
          return !sc.id || n.classId === sc.id;
        }
        function nbCourseListHTML(){
          const rows = [];
          allCourses.filter(c => (enrolledCourseIds.includes(c.id) || canManageCourse(c)) && (!(window.__nbScope || {}).id || c.id === window.__nbScope.id))
            .forEach(c => (c.announcements || []).forEach(a => rows.push({ name: c.title, text: a.text, at: a.timestamp || a.createdAt || 0 })));
          rows.sort((x, y) => y.at - x.at);
          return '<div class="nb-list">' + (rows.length ? rows.map(r => `<div style="padding:12px 0;border-bottom:1px solid #e8ecf3;"><div class="font-bold text-sm text-gray-800">${escapeHtml(r.name || 'Course')}</div><div class="text-sm text-gray-500" style="white-space:pre-wrap;">${escapeHtml(r.text || '')}</div></div>`).join('') : '<div class="op-empty">No course announcements yet.</div>') + '</div>';
        }

        function noticeBoardBodyHTML(){
          const sc = window.__nbScope || { k: 'all' };
          if (sc.k === 'courses') return nbCourseListHTML();
          const allNotices = notifData.filter(n => nbInScope(n));
          const hasPinned = allNotices.some(n => n.pinned);
          if (!hasPinned) window.__nbFilter = 'all';
          const classroomNotifs = window.__nbFilter === 'pinned' ? allNotices.filter(n => n.pinned) : allNotices;
          const nbPills = hasPinned ? `<div class="op-pills" style="margin:0 0 6px;"><button class="op-pill op-tab${window.__nbFilter !== 'pinned' ? ' on' : ''}" onclick="window.__nbFilter='all';renderClassAnnouncementsTab()">All</button><button class="op-pill op-tab${window.__nbFilter === 'pinned' ? ' on' : ''}" onclick="window.__nbFilter='pinned';renderClassAnnouncementsTab()">Pinned</button></div>` : '';
          const stitchCard = (sc.k === 'all' && typeof latestAppNotice !== 'undefined' && latestAppNotice && latestAppNotice.message) ? `
            <div class="nstitch mb-4" onclick="openAppNoticeDetail()">
              <div class="flex items-center justify-center flex-shrink-0" style="width:46px;height:46px;border-radius:50%;background:linear-gradient(#1e90ff,#1e90ff);color:#fff;">${NotifIcon('bell','w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[12px]" style="color:#1e90ff;font-family:'Gendy','Montserrat',sans-serif;">From Stittch</div>
                <div class="font-extrabold text-[15px] truncate nrow-t">${escapeHtml(latestAppNotice.title || 'Notice')}</div>
                <div class="nrow-m">${escapeHtml(latestAppNotice.message)}</div>
              </div>
              <span style="color:#9ca3af;">${RowArrow('w-4 h-4')}</span>
            </div>` : '';
          return `${nbPills}
                ${stitchCard}
                <div class="nb-list">${classroomNotifs.length ? noticePinnedFirstHTML(classroomNotifs) : '<div class="op-empty">' + (sc.k === 'tutor' ? 'No Logoligi notifications yet.' : 'No space announcements yet.') + '</div>'}</div>
                ${sc.k === 'all' && window.__nbFilter !== 'pinned' && !nbCourseListHTML().includes('op-empty') ? '<div class="op-sec nb-lab">Courses</div>' + nbCourseListHTML() : ''}`;
        }

        // Phones: the Notice Board is a sheet that pulls up from the bottom, not a page of its own
        function noticeSheetOpen(){ return !!document.getElementById('nb-sheet-wrap'); }
        function openNoticeBoardSheet(){
          if (noticeSheetOpen()) return;
          noticeSelected.clear(); noticeBoardMenuOpen = false; window.__nbSelectMode = false;
          const wrap = document.createElement('div');
          wrap.id = 'nb-sheet-wrap';
          document.body.appendChild(wrap);
          pushModalBackHandler(closeNoticeBoardSheet);
          wrap.setAttribute('data-back', '1');
          renderNoticeSheet();
        }
        function closeNoticeBoardSheet(fromPopState){
          const wrap = document.getElementById('nb-sheet-wrap');
          if (!wrap) return;
          const hadBack = wrap.getAttribute('data-back') === '1';
          wrap.remove();
          noticeBoardMenuOpen = false; window.__nbSelectMode = false;
          noticeSelected.clear();
          if (hadBack) popModalBackHandler(fromPopState === true);
        }
        const NB_DOTS_H = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6.5h14M5 12h8M5 17.5h14"/></svg>';
        function renderNoticeSheet(){
          const wrap = document.getElementById('nb-sheet-wrap');
          if (!wrap) return;
          const keep = wrap.querySelector('.nb-sheet-scroll');
          const top = keep ? keep.scrollTop : 0;
          const sel = noticeSelected.size, selecting = nbSelecting();
          const first = wrap.getAttribute('data-shown') !== '1';
          wrap.setAttribute('data-shown', '1');
          const notices = notifData.filter(n => nbInScope(n));
          const unreadN = notices.filter(n => !n.read).length;
          const allPinned = sel > 0 && Array.from(noticeSelected).every(id => { const n = notifData.find(x => x.id === id); return n && n.pinned; });
          const headRight = selecting
            ? `<div class="flex items-center gap-4"><button onclick="nbSelectAll()" class="nb-txt-btn">Select all</button><button onclick="noticeCancelSelect()" class="nb-txt-btn" aria-label="Cancel selection">Cancel</button></div>`
            : `<button onclick="toggleNoticeBoardMenu()" class="nb-bare" aria-label="More options" aria-haspopup="menu" aria-expanded="${noticeBoardMenuOpen ? 'true' : 'false'}">${NB_DOTS_H}</button>`;
          const act = (fn, icon, label, cls) => `<button onclick="handleNoticeAction('${fn}')" class="nb-act${cls ? ' ' + cls : ''}"${sel ? '' : ' disabled'}>${nbIcon(icon,'w-5 h-5')}<span>${label}</span></button>`;
          const bar = selecting ? `<div class="nb-bar flex-shrink-0">${act('pin', 'pin', allPinned ? 'Unpin' : 'Pin')}${act('read', 'read', 'Mark read')}${act('block', 'block', 'Block')}${act('delete', 'trash', 'Delete', 'nb-del')}</div>` : '';
          const pop = (noticeBoardMenuOpen && !selecting) ? `
            <div onclick="toggleNoticeBoardMenu()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11002;background:transparent;"></div>
            <div class="nb-pop" role="menu">
              <button role="menuitem" onclick="nbStartSelect()">${Icon('check','w-5 h-5')}<span>Select messages</span></button>
              <button role="menuitem" onclick="nbMarkAllRead()"${unreadN ? '' : ' disabled'}>${Icon('check','w-5 h-5')}<span>Mark all as read</span>${unreadN ? `<em>${unreadN}</em>` : ''}</button>
            </div>` : '';
          wrap.innerHTML = `
            <div onclick="closeNoticeBoardSheet()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div class="bg-white nb-sheet nb-page" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;max-width:640px;margin:0 auto;height:82vh;display:flex;flex-direction:column;${first ? 'animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);' : ''}">
              <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:10px auto 6px;flex-shrink:0;"></div>
              <div class="flex items-center justify-between px-5 pb-2 pt-1 flex-shrink-0" style="min-height:44px;">
                <h1 class="text-base font-bold font-display grad-text">${selecting ? (sel ? sel + ' selected' : 'Select messages') : 'Notice Board'}</h1>
                ${headRight}
              </div>
              <div class="nb-sheet-scroll overflow-y-auto no-scrollbar flex-1 px-5" style="padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));">
                ${noticeBoardBodyHTML()}
              </div>
              ${bar}
            </div>
            ${pop}`;
          const sc = wrap.querySelector('.nb-sheet-scroll');
          if (sc && top) sc.scrollTop = top;
        }

        function renderClassAnnouncementsTab(){
          if (noticeSheetOpen()) { renderNoticeSheet(); return; }
          const ov = document.getElementById('overlay');
          ov.innerHTML = `
            <div class="overflow-y-auto no-scrollbar flex-1 bg-gray-50 nb-page">
              <div class="notif-wrap nb-head"><div class="nb-crumb"><button type="button" onclick="noticeBoardBack()">Messaging</button><i>|</i><b>Notice Board</b></div>${menuOverlayHeader('Notice Board', noticeBoardMenuOpen, 'toggleNoticeBoardMenu', notifActionsDropdownHTML('handleNoticeAction', { align: 'right', sheetToggle: 'toggleNoticeBoardMenu' }), { dotsMenuIcon: true, titleSize: 'text-base', deskBack: true, backFn: 'noticeBoardBack' })}</div>
              <div class="p-5 notif-wrap">
                ${noticeBoardBodyHTML()}
              </div>
            </div>`;
          attachMenuScrollCloser(ov.querySelector('.overflow-y-auto'), noticeBoardMenuOpen, 'toggleNoticeBoardMenu');
        }

        function rightPanelPinnedHTML(){
          const pinned = notifData.filter(n => n.source === 'classroom' && n.pinned);
          if (!pinned.length) return `<div class="text-gray-400 text-sm text-center py-10 px-5">No pinned messages yet.</div>`;
          return `<div class="p-5">${notifCards(pinned, { longPressFn: 'noticeLongPressSelect', tapFn: 'noticeTap', renderFn: 'renderRightPanelBody' })}</div>`;
        }

        function markAllNotifsRead(){
          notifData.forEach(n => { n.read = true; });
          queueSaveUserState();
          refreshNotifBadge();
        }

        function getQuizChampion(){
          return leaderboard[0] || { name: '-', pts: 0 };
        }

        // ---- Keep #overlay from being pushed up by the on-screen keyboard ----
        (function pinOverlayHeightAgainstKeyboard(){
          const KEYBOARD_TRACKING_KINDS = ['conversation', 'aiClass'];
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const vv = window.visualViewport;
          let restH = window.innerHeight;
          function tracksKeyboardItself(){
            return typeof currentOverlayKind !== 'undefined' && KEYBOARD_TRACKING_KINDS.indexOf(currentOverlayKind) !== -1;
          }
          function isTyping(){
            const a = document.activeElement;
            return !!(a && ov.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName));
          }
          function applyStableHeight(){
            if (typeof currentOverlayKind !== 'undefined' && (currentOverlayKind === 'careerMatches' || currentOverlayKind === 'careerAutoApply' || currentOverlayKind === 'careerPreferences' || currentOverlayKind === 'careerCancelDetail' || currentOverlayKind === 'careerDocuments')) { ov.style.removeProperty('height'); return; }
            if (tracksKeyboardItself()) { ov.style.removeProperty('height'); return; }
            const h = vv ? vv.height : window.innerHeight;
            if (!isTyping() && Math.abs(window.innerHeight - h) < 60) {
              restH = h;
              ov.style.height = h + 'px';
            }
          }
          // Exposed so openOverlay() (below) can re-pin/clear the height the instant a new overlay
          // kind opens, instead of waiting on the next resize/focus event
          window.__pinOverlayApplyStable = applyStableHeight;
          function dropNow(){
            if (tracksKeyboardItself()) return;
            if (typeof currentOverlayKind !== 'undefined' && (currentOverlayKind === 'careerMatches' || currentOverlayKind === 'careerAutoApply' || currentOverlayKind === 'careerPreferences' || currentOverlayKind === 'careerCancelDetail' || currentOverlayKind === 'careerDocuments')) return;
            ov.style.height = restH + 'px';
          }
          applyStableHeight();
          window.addEventListener('resize', applyStableHeight);
          window.addEventListener('orientationchange', function(){ setTimeout(applyStableHeight, 300); });
          // Scroll the focused field into view ourselves, same as the auth-gate version
          document.addEventListener('focusin', function(e){
            if (tracksKeyboardItself()) return;
            if (!ov.contains(e.target) || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            const target = e.target;
            const scrollEl = target.closest('.overflow-y-auto') || ov;
            // Wait a beat for the keyboard (and visualViewport) to settle before measuring, so this
            // doesn't scroll against the still-full pre-keyboard viewport
            setTimeout(function(){
              if (document.activeElement !== target) return;
              const vv = window.visualViewport;
              const visibleBottom = vv ? (vv.offsetTop + vv.height) : window.innerHeight;
              const margin = 16;
              const overflow = target.getBoundingClientRect().bottom - (visibleBottom - margin);
              if (overflow > 0) scrollEl.scrollTop += overflow;
            }, 80);
          });
          document.addEventListener('focusout', function(e){
            if (tracksKeyboardItself()) return;
            if (!ov.contains(e.target) || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            const next = e.relatedTarget;
            if (next && ov.contains(next) && /^(INPUT|TEXTAREA)$/.test(next.tagName)) return;
            dropNow();
          });
          // Same debounced "did the keyboard actually close" check as pinAuthGateHeight, for the
          // system back-gesture/button case (no blur event fires there)
          if (vv) {
            let lastVvH = vv.height;
            let closeTimer = null;
            const KEYBOARD_CLOSE_DEBOUNCE_MS = 140;
            const NEAR_FULL_HEIGHT_SLOP = 60;
            vv.addEventListener('resize', function(){
              if (tracksKeyboardItself()) return;
              const grew = vv.height > lastVvH + 60;
              const coveredNow = window.innerHeight - vv.height;
              lastVvH = vv.height;
              if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
              if (!(grew && coveredNow < NEAR_FULL_HEIGHT_SLOP)) return;
              closeTimer = setTimeout(function(){
                closeTimer = null;
                const stillLooksClosed = (window.innerHeight - vv.height) < NEAR_FULL_HEIGHT_SLOP;
                if (!stillLooksClosed) return;
                if (isTyping()) { try { document.activeElement.blur(); } catch (err) {} }
                dropNow();
              }, KEYBOARD_CLOSE_DEBOUNCE_MS);
            });
          }
        })();


// ---- Pull-up sheets (Notifications, Notice Board and any long bottom sheet) ----
// Pull down on the grabber / title area (or on the list when it is already at the top) to close, or to shrink a full-screen sheet back.
// Pull up on the grabber / title area (or on a long list) to stretch the sheet to the top of the screen.
// Letting go early springs the sheet back; the dim layer fades with the sheet.
(function sheetPullDown(){
  if (window.__sheetPullDown) return; window.__sheetPullDown = true;
  var HEAD = 72;                       // px from the sheet's top edge that always drags (grabber + title row)
  var EASE = 'cubic-bezier(0.22,0.85,0.28,1)';
  var st = null;
  function vh(){ return window.innerHeight; }
  function findScroll(sheet){
    var el = sheet.querySelector('.ns-scroll, .nb-sheet-scroll');
    if (el) return el;
    var all = sheet.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var o = getComputedStyle(all[i]).overflowY;
      if ((o === 'auto' || o === 'scroll') && all[i].scrollHeight > all[i].clientHeight + 2) return all[i];
    }
    var so = getComputedStyle(sheet).overflowY;
    return (so === 'auto' || so === 'scroll') ? sheet : null;
  }
  function active(target){
    if (window.innerWidth >= 1100) return null;
    var wrap = document.getElementById('nb-sheet-wrap');
    if (wrap) {
      var sh = wrap.querySelector('.nb-sheet');
      if (sh) return { sheet: sh, scroll: wrap.querySelector('.nb-sheet-scroll'), scrim: wrap.firstElementChild,
        close: function(){ if (typeof closeNoticeBoardSheet === 'function') closeNoticeBoardSheet(); } };
    }
    // The Unread sheet (Messages menu) pulls up and down exactly like the Notice Board sheet
    var uwrap = document.getElementById('unread-sheet-wrap');
    if (uwrap) {
      var ush = uwrap.querySelector('.nb-sheet');
      if (ush) return { sheet: ush, scroll: uwrap.querySelector('.nb-sheet-scroll'), scrim: uwrap.firstElementChild,
        close: function(){ if (typeof closeUnreadSheet === 'function') closeUnreadSheet(); } };
    }
    var ov = document.getElementById('overlay');
    if (ov && !ov.classList.contains('hidden') && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'notifications') {
      return { sheet: ov, scroll: ov.querySelector('.ns-scroll'), scrim: document.getElementById('notif-sheet-scrim'),
        close: function(){ if (typeof closeOverlay === 'function') closeOverlay(); } };
    }
    var tg = target && target.nodeType === 1 ? target : null;
    if (tg && tg.closest && tg.closest('.m-drop')) return null;   // a drop menu, not a sheet
    // Live-file sheets (Work together live, templates, tools, forms): same pull as Notifications
    var lw = tg && tg.closest ? tg.closest('.lw-sheet') : null;
    if (lw) {
      var ls = lw.previousElementSibling;
      return { sheet: lw, scroll: findScroll(lw), scrim: (ls && ls.classList.contains('lw-scrim')) ? ls : null,
        close: function(){ var x = lw.querySelector('[data-x]'); if (x) x.click(); } };
    }
    // Select people (group call picker)
    var gc = tg && tg.closest ? tg.closest('.gc-sheet') : null;
    if (gc) return { sheet: gc, scroll: gc.querySelector('.gc-list'), scrim: null,
      close: function(){ if (typeof closeGroupCallPeople === 'function') closeGroupCallPeople(); } };
    // The call's More sheet
    var cs = tg && tg.closest ? tg.closest('.cu-bsheet') : null;
    if (cs) { var cb = cs.previousElementSibling; return { sheet: cs, scroll: findScroll(cs), scrim: (cb && cb.classList.contains('cu-backdrop')) ? cb : null,
      close: function(){ if (typeof closeCallMoreSheet === 'function') closeCallMoreSheet(); else if (cb) cb.click(); } }; }
    // Any other rounded bottom sheet in the app (collaboration sheets, pickers...)
    var gs = genericSheet(tg);
    if (gs) return gs;
    // Any other bottom sheet: it can only be stretched, and only when its content is longer than it is
    var g = target && target.nodeType === 1 ? target : null;
    while (g && g !== document.body && !(g.style && g.style.zIndex === '11001')) g = g.parentElement;
    if (g && g !== document.body && getComputedStyle(g).position === 'fixed' && /^24px 24px 0(px)? 0(px)?$/.test(g.style.borderRadius || '') && parseFloat(getComputedStyle(g).bottom) === 0) {
      return { sheet: g, scroll: findScroll(g), scrim: null, close: null, generic: true };
    }
    return null;
  }
  // A rounded sheet sitting on the bottom edge of the screen (or one already stretched to full)
  function genericSheet(t){
    for (var el = t, i = 0; el && el !== document.body && i < 14; el = el.parentElement, i++) {
      if (el.nodeType !== 1 || el.id === 'overlay' || el.id === 'screen' || el.id === 'app-shell' || el.id === 'bottom-nav' || el.id === 'call-screen') continue;
      var cs = getComputedStyle(el);
      if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
      var r = el.getBoundingClientRect();
      var full = el.classList.contains('sheet-full');
      if (r.height < 120 || r.width < Math.min(window.innerWidth - 4, 320)) continue;
      if (Math.abs(r.bottom - vh()) > 4) continue;
      if (!full && (r.top < 30 || (parseFloat(cs.borderTopLeftRadius) || 0) < 10)) continue;
      var prev = el.previousElementSibling, par = el.parentElement, scrim = null;
      var covers = function(x){ if (!x || x.nodeType !== 1) return false; var q = x.getBoundingClientRect(), c = getComputedStyle(x); return (c.position === 'fixed' || c.position === 'absolute') && q.width >= window.innerWidth - 4 && q.height >= vh() - 4; };
      if (covers(prev)) scrim = prev;
      var sheetEl = el;
      return { sheet: el, scroll: findScroll(el), scrim: scrim, close: function(){
        var x = sheetEl.querySelector('[data-x], [aria-label="Close"], [aria-label="close"], [data-close]');
        if (x && x.offsetParent !== null) { x.click(); return; }
        if (scrim) { scrim.click(); return; }
        if (par && par !== document.body && covers(par)) { par.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return; }
        var btns = sheetEl.querySelectorAll('button');
        for (var k = 0; k < btns.length; k++) { var tx = (btns[k].textContent || '').trim().toLowerCase(); if (tx === 'cancel' || tx === 'close' || tx === 'not now') { btns[k].click(); return; } }
        sheetEl.remove();
      } };
    }
    return null;
  }
  function isFull(a){ return a.sheet.classList.contains('sheet-full'); }
  function setH(a, px){
    a.sheet.style.setProperty('height', px + 'px', 'important');
    a.sheet.style.setProperty('max-height', px + 'px', 'important');
  }
  function resetSheet(sheet){
    sheet.classList.remove('sheet-full');
    var d = sheet.__pullOrig;
    if (d) {
      ['height', 'max-height'].forEach(function(p){
        sheet.style.removeProperty(p);
        if (d[p]) sheet.style.setProperty(p, d[p].v, d[p].pr);
      });
    }
    sheet.style.transition = '';
    sheet.__pullOrig = null; sheet.__defH = 0;
  }
  function remember(a){
    if (a.sheet.__pullOrig) return;
    var s = a.sheet.style, o = {};
    ['height', 'max-height'].forEach(function(p){ var v = s.getPropertyValue(p); if (v) o[p] = { v: v, pr: s.getPropertyPriority(p) }; });
    a.sheet.__pullOrig = o;
  }
  function setY(a, y){
    a.sheet.style.translate = y ? '0 ' + y + 'px' : '';
    if (a.scrim) a.scrim.style.opacity = String(Math.max(0, 1 - y / Math.max(a.h, 1)));
  }
  function clean(a){
    try { a.sheet.style.translate = '';  a.sheet.style.willChange = ''; } catch (e) {}
    try { if (a.scrim) { a.scrim.style.opacity = ''; a.scrim.style.transition = ''; } } catch (e) {}
  }
  // The notifications sheet reuses #overlay, so a stretched state must not leak into the next screen it shows
  function watchOverlay(){
    var ov = document.getElementById('overlay');
    if (!ov || ov.__pullWatch) return;
    ov.__pullWatch = true;
    new MutationObserver(function(){
      if (!ov.__pullOrig && !ov.classList.contains('sheet-full')) return;
      if (ov.classList.contains('hidden') || ov.getAttribute('data-kind') !== 'notifications') resetSheet(ov);
    }).observe(ov, { attributes: true, attributeFilter: ['class', 'data-kind'] });
  }
  document.addEventListener('touchstart', function(e){
    st = null; watchOverlay();
    if (e.touches.length !== 1) return;
    var a = active(e.target);
    if (!a || !a.sheet.contains(e.target)) return;
    // The little pop-up menu and any modal on top of the sheet keep their own touches
    var dlg = e.target.closest && e.target.closest('.nb-pop, .modal, [role="dialog"], input, textarea');
    if (dlg && dlg !== a.sheet && !dlg.contains(a.sheet)) return;
    var t = e.touches[0], r = a.sheet.getBoundingClientRect();
    a.h = r.height || vh() * 0.82;
    st = { a: a, sy: t.clientY, sx: t.clientX, fromHead: (t.clientY - r.top) < HEAD, locked: false, mode: '', y: 0, h0: r.height, pts: [{ t: e.timeStamp, y: t.clientY }] };
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!st) return;
    if (e.touches.length !== 1) { if (st.locked) { st.a.sheet.style.transition = ''; if (st.mode === 'close') clean(st.a); } st = null; return; }
    var t = e.touches[0], dy = t.clientY - st.sy, dx = t.clientX - st.sx, a = st.a;
    if (!st.locked) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      if (Math.abs(dy) <= Math.abs(dx) * 1.2) { st = null; return; }   // a sideways swipe: not ours
      var atTop = !a.scroll || a.scroll.scrollTop <= 0;
      var full = isFull(a);
      var overflows = !!a.scroll && a.scroll.scrollHeight > a.scroll.clientHeight + 2;
      var mode = '';
      if (dy > 0 && (st.fromHead || atTop)) mode = full ? 'shrink' : (a.generic ? '' : 'close');
      else if (dy < 0 && !full && (st.fromHead || overflows) && (a.generic ? overflows : true)) mode = 'grow';
      if (!mode) { st = null; return; }                                   // a plain scroll: not ours
      st.locked = true; st.mode = mode; st.sy = t.clientY; dy = 0;       // start from zero so the sheet doesn't jump
      a.sheet.style.transition = 'none'; a.sheet.style.willChange = mode === 'close' ? 'translate' : 'height';
      if (mode === 'close' && a.scrim) a.scrim.style.transition = 'none';
      if (mode !== 'close') { remember(a); if (!a.sheet.__defH) a.sheet.__defH = full ? (a.sheet.__defH || st.h0 * 0.82) : st.h0; }
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (err) {}
    }
    if (e.cancelable) e.preventDefault();
    st.pts.push({ t: e.timeStamp, y: t.clientY });
    while (st.pts.length > 2 && e.timeStamp - st.pts[0].t > 100) st.pts.shift();
    if (st.mode === 'close') { st.y = Math.max(0, dy); setY(a, st.y); return; }
    var def = a.sheet.__defH, max = vh();
    if (st.mode === 'grow') { st.y = Math.max(0, -dy); setH(a, Math.min(max, st.h0 + st.y)); }
    else { st.y = Math.max(0, dy); setH(a, Math.max(def, Math.min(max, st.h0 - st.y))); }
  }, { passive: false });
  function end(e){
    if (!st) return;
    var s = st; st = null;
    if (!s.locked) return;
    var a = s.a, y = s.y;
    var span = e.timeStamp - s.pts[0].t, last = s.pts[s.pts.length - 1];
    var v = span > 0 ? (last.y - s.pts[0].y) / span : 0;       // px per ms, downwards is positive
    if (e.timeStamp - last.t > 90) v = 0;                      // finger rested before lifting: no fling
    var cancelled = e.type === 'touchcancel';
    if (s.mode === 'close') {
      var dismiss = !cancelled && (y > a.h * 0.28 || (v > 0.55 && y > 24));
      if (dismiss) {
        var ms = Math.round(Math.max(140, Math.min(260, (a.h - y) / Math.max(v, 0.9))));
        a.sheet.style.transition = 'translate ' + ms + 'ms ' + EASE;
        if (a.scrim) a.scrim.style.transition = 'opacity ' + ms + 'ms ease';
        setY(a, a.h);
        var done = false;
        var fin = function(){ if (done) return; done = true; try { a.close(); } catch (err) {} clean(a); };
        setTimeout(fin, ms + 30);
      } else {
        a.sheet.style.transition = 'translate 260ms ' + EASE;
        if (a.scrim) a.scrim.style.transition = 'opacity 260ms ease';
        setY(a, 0);
        setTimeout(function(){ clean(a); }, 290);
      }
      return;
    }
    var def = a.sheet.__defH, full = vh();
    a.sheet.style.willChange = '';
    a.sheet.style.transition = 'height 260ms ' + EASE + ', max-height 260ms ' + EASE;
    if (s.mode === 'grow') {
      var open = !cancelled && (y > 56 || v < -0.45);
      if (open) { setH(a, full); a.sheet.classList.add('sheet-full'); }
      else { setH(a, def); setTimeout(function(){ if (!isFull(a)) resetSheet(a.sheet); }, 290); }
    } else {
      var back = !cancelled && (y > 80 || v > 0.45);
      if (back) { a.sheet.classList.remove('sheet-full'); setH(a, def); setTimeout(function(){ if (!isFull(a)) resetSheet(a.sheet); }, 290); }
      else setH(a, full);
    }
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });
})();


// ---- Long username marquee: every profile username uses one size; names that don't fit slide
// sideways (and back) by themselves so the rest can be read ----
(function setupNameMarquee(){
  if (window.__nmMarquee2) return; window.__nmMarquee2 = true;
  const st = document.createElement('style');
  st.textContent = `
    .nm-wrap{overflow:hidden;white-space:nowrap;text-align:center;display:block}
    .nm-wrap.nm-left{text-align:left}
    .nm-inner{display:inline-block;white-space:nowrap;will-change:transform}
    .nm-inner.nm-run{animation:nmSlide var(--nm-t,8s) ease-in-out infinite alternate}
    @keyframes nmSlide{0%,18%{transform:translateX(0)}82%,100%{transform:translateX(var(--nm-d,0px))}}
    /* If the phone asks for reduced motion, don't animate: let the name be swiped instead */
    @media (prefers-reduced-motion:reduce){
      .nm-inner.nm-run{animation:none}
      .nm-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;text-align:left}
      .nm-wrap::-webkit-scrollbar{display:none}
    }`;
  document.head.appendChild(st);
  let queued = false;
  // Only touches an element when its measurement changed, so unrelated page updates never
  // restart a slide that is already running
  function measure(){
    queued = false;
    document.querySelectorAll('.nm-wrap').forEach(w => {
      const i = w.querySelector('.nm-inner'); if (!i) return;
      const over = Math.ceil(i.getBoundingClientRect().width - w.clientWidth);
      if (over > 2) {
        const d = (-over - 2) + 'px';
        const t = Math.max(5, over / 18 + 3) + 's';
        if (i.style.getPropertyValue('--nm-d') !== d) i.style.setProperty('--nm-d', d);
        if (i.style.getPropertyValue('--nm-t') !== t) i.style.setProperty('--nm-t', t);
        if (!i.classList.contains('nm-run')) i.classList.add('nm-run');
      } else if (i.classList.contains('nm-run')) {
        i.classList.remove('nm-run');
        i.style.removeProperty('--nm-d');
      }
    });
  }
  function queue(){ if (!queued) { queued = true; requestAnimationFrame(() => setTimeout(measure, 80)); } }
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', queue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  setInterval(queue, 1500);
  queue();
})();


// ---- Practice test focus mode (desktop): while a mock test or challenge is open, the left menu and
// the right-hand panel hide by themselves so the test has the whole screen. A small tab on each
// edge brings them back with one tap; they come back on their own when the test is closed.
let examFocusActive = false;
let examFocusRpWasOpen = false;
function examFocusEnter(){
  if (examFocusActive) return;
  examFocusActive = true;
  const sh = document.getElementById('app-shell');
  if (!sh) return;
  sh.classList.add('exam-focus');
  examFocusRpWasOpen = sh.classList.contains('right-panel-open') && !sh.classList.contains('rp-collapsed');
  // the left menu stays; only the right panel steps aside
  if (examFocusRpWasOpen && typeof collapseRightPanel === 'function') collapseRightPanel();
}
function examFocusExit(){
  if (!examFocusActive) return;
  examFocusActive = false;
  const sh = document.getElementById('app-shell');
  if (!sh) return;
  sh.classList.remove('nav-hidden');
  sh.classList.remove('exam-focus');
  if (examFocusRpWasOpen && typeof expandRightPanel === 'function') expandRightPanel();
  examFocusRpWasOpen = false;
}
function examFocusShowNav(){
  const sh = document.getElementById('app-shell');
  if (sh) sh.classList.remove('nav-hidden');
}


        // ---- Shared profile link: /u/<username> lands here as ?u=<username> ----
        async function checkPendingProfileLink(){
          let uname = null;
          try { uname = new URLSearchParams(window.location.search || '').get('u'); } catch (e) {}
          if (!uname) return;
          history.replaceState(null, '', window.location.pathname);
          try {
            const sb = getSupabaseClient();
            if (!sb) return;
            const { data } = await sb.from('public_profiles').select('user_id,name,username,photo,bio').ilike('username', uname).limit(1);
            const row = data && data[0];
            if (!row) { if (typeof openAppAlertModal === 'function') openAppAlertModal("This profile isn't available."); return; }
            const me = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
            if (me && String(row.user_id) === String(me)) { if (typeof switchTab === 'function') switchTab(4); return; }
            openPersonProfile(row.user_id, { name: row.name || row.username, username: row.username, bio: row.bio || '', photo: row.photo || null });
          } catch (e) { /* best effort */ }
        }
