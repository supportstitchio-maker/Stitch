const jobsTabs = [['all','All'],['opportunities','Jobs'],['internships','Internships'],['courses','Courses'],['scholarships','Scholarships'],['others','Others']];
        let careerSearchActive = false;
        let careerSearchQuery = '';

        // ---- Career Space search bar + filter pills ----
        function activateCareerSearch(){
          careerSearchActive = true;
          const bar = document.getElementById('career-searchbar');
          if (bar) bar.innerHTML = careerSearchBarHTML();
          const input = document.getElementById('career-search-input');
          if (input) input.focus();
        }

        function deactivateCareerSearch(){
          careerSearchActive = false;
          careerSearchQuery = '';
          const bar = document.getElementById('career-searchbar');
          if (bar) bar.innerHTML = careerSearchBarHTML();
          const content = document.getElementById('jobs-content');
          if (content) content.innerHTML = jobsContent();
        }

        function onCareerSearchInput(val){
          careerSearchQuery = val;
          const content = document.getElementById('jobs-content');
          if (content) content.innerHTML = jobsContent();
        }

        function careerSearchBarHTML(){
          return (careerSearchActive || window.innerWidth >= 1100) ? `
            <div class="w-full flex items-center gap-2.5 bg-gray-100 text-gray-500 rounded-full px-4 py-2.5 text-sm jb-pill">
              ${Icon('search','w-4 h-4')}
              <input id="career-search-input" type="text" value="${escapeHtml(careerSearchQuery)}" oninput="onCareerSearchInput(this.value)" placeholder="Search jobs, courses..." class="flex-1 min-w-0 bg-transparent outline-none text-gray-800" autocomplete="off">
              <button onclick="deactivateCareerSearch()" class="text-xs font-semibold flex-shrink-0" style="color:${NAVY};">Cancel</button>
            </div>
          ` : `
            <button onclick="activateCareerSearch()" class="w-full flex items-center gap-2.5 bg-gray-100 text-gray-500 rounded-full px-4 py-2.5 text-sm text-left jb-pill">
              ${Icon('search','w-4 h-4')}<span>Search jobs, courses...</span>
            </button>
          `;
        }

        function careerFilterPillsHTML(){
          return `
            <div id="career-tabs-scroller" class="pill-bleed flex gap-2 overflow-x-auto no-scrollbar pb-1">
              ${jobsTabs.map(([key,label]) => `
                <button data-tab-key="${key}" onclick="jobsSubTab('${key}')" class="career-tab-pill filter-pill flex-shrink-0 ${jobsSub===key ? 'on' : ''}">${label}</button>
              `).join('')}
            </div>`;
        }

        function scrollActiveCareerTabIntoView(){
          const active = document.querySelector('#career-filterbar [data-tab-key="' + jobsSub + '"]');
          // Only the row of pills moves. scrollIntoView also dragged the whole app sideways (nav bar included) when the page was being swiped
          const row = active && (active.closest('.overflow-x-auto') || active.parentElement);
          if (row && row.scrollWidth > row.clientWidth) {
            const a = active.getBoundingClientRect(), r = row.getBoundingClientRect(), by = a.left < r.left ? a.left - r.left - 12 : a.right > r.right ? a.right - r.right + 12 : 0;
            if (by) row.scrollBy({ left: by, behavior: 'smooth' });
          }
        }

        // Top right of Opportunities: Saved and Post. The three dots only stay for people with course seller options
        const careerIc = (d, fill) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
        // Phones: when the wallet is the only thing in the three-dots menu, its icon takes the menu's place
        function careerWalletOnly(){ return window.innerWidth < 1100 && !isCurrentUserAdmin() && currentUserCreatorStatus === 'approved'; }
        function careerIconsSync(){ const w = document.getElementById('career-icons'); if (w) w.innerHTML = careerIconsHTML(); }
        let careerBeforeSaved = 'all';
        // Tap once for your saved list, tap again to go back to where you were
        function careerSavedTap(){
          if (jobsSub === 'saved') { jobsSubTab(careerBeforeSaved); return; }
          careerBeforeSaved = jobsSub || 'all'; jobsSubTab('saved');
        }
        // Does exactly what the Post / Apply to post row of the old menu did for this person
        function careerPostTap(){
          const st = currentUserPosterStatus;
          if (isCurrentUserAdmin() || st === 'approved') openPostOpportunity();
          else if (st === 'frozen') openAppAlertModal('Your poster access is frozen for now. Check your notifications or contact support for details.');
          else if (st === 'blocked') openAppAlertModal('This account is not eligible to post opportunities.');
          else if (st === 'pending') openAppAlertModal("An admin is reviewing your application to post. You'll get a notification once it's decided.");
          else openPosterApplicationForm();
        }

        // ---- Job market render + admin menu ----
        function renderJobMarket(){
          // Saving, posting or deleting can finish while another tab is open: Jobs must never be drawn over that tab
          if (typeof currentTab !== 'undefined' && currentTab !== 1) return;
          const prevCareerScreenEl = document.getElementById('screen');
          const prevCareerScrollTop = prevCareerScreenEl ? prevCareerScreenEl.scrollTop : 0;
          const prevTabsScroller = document.getElementById('career-tabs-scroller');
          const prevTabsLeft = prevTabsScroller ? prevTabsScroller.scrollLeft : 0;
          document.getElementById('screen').innerHTML = `
            <div id="career-titlebar" class="sticky top-0 z-20 px-5 pb-3 border-b border-gray-100" style="padding-top:var(--top-safe-pad);background:#f9fafb;">
              <div class="relative flex items-center justify-between">
                <h1 class="text-base font-bold font-display grad-text whitespace-nowrap">Jobs</h1>
                <div id="career-icons">${careerIconsHTML()}</div>
              </div>
            </div>
            <div id="career-searchbar" class="sticky z-10 bg-gray-50 px-5 pt-4" style="padding-bottom:8px;">
              ${careerSearchBarHTML()}
            </div>
            <div id="career-filterbar" class="sticky z-10 bg-gray-50 px-5 pb-3 border-b border-gray-100">
              ${careerFilterPillsHTML()}
            </div>
            <div class="p-5" id="jobs-content">${jobsContent()}</div>`;
          stickBarsStack(['career-titlebar','career-searchbar','career-filterbar']);
          if (prevCareerScrollTop) {
            const restoredScreenEl = document.getElementById('screen');
            if (restoredScreenEl) {
              restoredScreenEl.scrollTop = prevCareerScrollTop;
            }
          }
          const restoredTabs = document.getElementById('career-tabs-scroller');
          if (restoredTabs && prevTabsLeft) restoredTabs.scrollLeft = prevTabsLeft;
          // Only bring the active pill into view on first open; background refreshes must not yank the row back
          if (!prevTabsScroller) scrollActiveCareerTabIntoView();
        }

        let careerMenuArmed = false;
        let careerMenuScrollAnchor = 0;

        // The three-dot button pulls up the bottom panel, same as the other menus.
        function toggleCareerMenu(){
          if (careerMenuOpen) { closeCareerMenuDropdownDom(); return; }
          openCareerMenuDropdownDom();
        }

        function openCareerMenuDropdownDom(){
          closeCareerMenuDropdownDom();
          careerMenuOpen = true;
          // Bottom sheet that pulls up from below, same as the feed's post/comment menus.
          const wrap = document.createElement('div');
          wrap.innerHTML = careerMenuDropdownHTML();
          while (wrap.firstElementChild) document.body.appendChild(wrap.firstElementChild);
        }

        // Kept as a no-op: the old dropdown was sized to its widest item; the sheet is full width.
        function fitCareerMenuDropdownWidth(){}
        function positionCareerMenuDropdown(){}

        function closeCareerMenuDropdownDom(){
          careerMenuOpen = false;
          const dropdown = document.getElementById('career-menu-dropdown');
          const backdrop = document.getElementById('career-menu-backdrop');
          if (dropdown) dropdown.remove();
          if (backdrop) backdrop.remove();
        }

        // Floating Back and Continue pills for the step flows (Apply to post, Match with CV).
        // They hover over the page. Styles: .flow-float and .flow-pill in styles.css.
        function flowFloatBarHTML(o){
          return `
            <div class="flow-float">
              <div class="max-w-2xl mx-auto">
                ${o.topHTML || ''}
                ${o.errorId ? `<div id="${o.errorId}" role="alert" class="flow-float-error" style="display:none;"></div>` : ''}
                <div class="flow-pill-bar">
                  <button type="button" class="flow-pill flow-pill-back" onclick="${o.backOnclick}">Back</button>
                  <div id="${o.wrapId}" class="flow-pill-slot" style="${o.ready === false ? 'visibility:hidden;pointer-events:none;' : ''}">
                    <button id="${o.btnId}" onclick="${o.goOnclick}" ${o.goDisabled ? 'disabled' : ''} class="flow-pill flow-pill-go" style="width:100%;${o.goDisabled ? 'opacity:.6;' : ''}">${o.goLabel}</button>
                  </div>
                </div>
              </div>
            </div>`;
        }

        function careerMenuRowHTML(onclick, icon, label, cls){
          return `
            <button onclick="${onclick}" class="w-full flex items-center gap-4 px-6 py-4 text-left text-base font-semibold ${cls || 'text-gray-800'}${(cls && /text-red/.test(cls)) ? ' sheet-row-red' : ''}" style="background:transparent;${(cls && /text-red/.test(cls)) ? 'width:calc(100% - 48px);margin:6px 24px 0;padding-left:0;padding-right:0;border-top:1px solid rgba(128,128,128,0.15);' : ''}">
              ${sheetRowIconSpan(icon)}
              <span style="font-family:'Montserrat',system-ui,sans-serif;font-weight:500;font-size:15px;">${label}</span>
            </button>`;
        }

        // Post item: admins/approved posters get "Post"; pending shows a status;
        // everyone else gets "Apply to post" (see openPosterApplicationForm).
        function careerMenuPostItemHTML(){
          if (isCurrentUserAdmin() || currentUserPosterStatus === 'approved') {
            return careerMenuRowHTML("closeCareerMenuThen(() => openPostOpportunity())", 'plus', 'Post an Opportunity');
          }
          if (currentUserPosterStatus === 'frozen') {
            return careerMenuRowHTML("closeCareerMenuThen(() => openAppAlertModal('Your poster access is frozen for now. Check your notifications or contact support for details.'))", 'lock', 'Poster access frozen', 'text-gray-400');
          }
          if (currentUserPosterStatus === 'blocked') {
            return careerMenuRowHTML("closeCareerMenuThen(() => openAppAlertModal('This account is not eligible to post opportunities.'))", 'block', 'Posting unavailable', 'text-gray-400');
          }
          if (currentUserPosterStatus === 'pending') {
            return careerMenuRowHTML("closeCareerMenuThen(() => openAppAlertModal('An admin is reviewing your application to post -- you\\'ll get a notification once it\\'s decided.'))", 'clock', 'Application pending', 'text-gray-400');
          }
          return careerMenuRowHTML("closeCareerMenuThen(() => openPosterApplicationForm())", 'plus', 'Apply to post');
        }

        // "Add course & paid classes" lives here (it used to be in the Classroom "+" menus)
        function careerMenuPaidItemHTML(){
          if (isCurrentUserAdmin()) return '';
          // Creator permission is separate from poster approval (plan section 2).
          if (currentUserCreatorStatus === 'approved') return careerMenuRowHTML("closeCareerMenuThen(() => openCreatorWallet())", 'cedi', 'Creator wallet');
          if (currentUserCreatorStatus === 'suspended') return careerMenuRowHTML("closeCareerMenuThen(() => openCreatorWallet())", 'lock', 'Creator access paused', 'text-gray-400');
          // First-time applicants (haven't applied to post yet) don't see this at all
          if (currentUserPosterStatus !== 'pending' && currentUserPosterStatus !== 'approved') return '';
          if (currentUserPaidSellerRequested) {
            return careerMenuRowHTML("closeCareerMenuThen(() => openPaidSellerApplicationForm())", 'clock', 'Course seller request pending', 'text-gray-400');
          }
          return careerMenuRowHTML("closeCareerMenuThen(() => openPaidSellerApplicationForm())", 'plus', 'Sell courses');
        }

        // Dashboard row: admins get the Admin Dashboard, everyone else gets their own Dashboard
        // (listings, wallet, receipts and their analytics). Same split as the Profile page buttons.
        function careerMenuDashItemHTML(){
          if (typeof isCurrentUserAdmin === 'function' && isCurrentUserAdmin()) {
            return careerMenuRowHTML("closeCareerMenuThen(() => openAdminDashboard())", 'settings', 'Admin Dashboard');
          }
          return careerMenuRowHTML("closeCareerMenuThen(() => openPosterDashboard())", 'chart', 'Dashboard');
        }

        // Shared with refreshPosterStatusUI() below, which swaps this back in live if the sheet
        // happens to be open when a poster_approved/poster_denied notification lands
        function careerMenuDropdownInnerHTML(){
          return `
            <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 10px;"></div>
            ${careerMenuPaidItemHTML()}`;
        }

        function careerMenuDropdownHTML(){
          return `
            <div id="career-menu-backdrop" onclick="closeCareerMenuDropdownDom()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div id="career-menu-dropdown" class="bg-white" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;padding:10px 0 calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 30px rgba(0,0,0,.18);animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);max-width:640px;margin:0 auto;">
              ${careerMenuDropdownInnerHTML()}
            </div>`;
        }

        // Called when a poster_approved/poster_denied notification arrives, so "application pending"
        // doesn't stay stale in the Career Space menu or the Apply to post overlay.
        function refreshPosterStatusUI(){
          if (typeof refreshProfilePosterButton === 'function') refreshProfilePosterButton();
          careerIconsSync();
          const dropdown = document.getElementById('career-menu-dropdown');
          if (dropdown) dropdown.innerHTML = careerMenuDropdownInnerHTML();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'careerMenu') {
            const cmOv = document.getElementById('overlay');
            if (cmOv) cmOv.innerHTML = careerMenuPageHTML();
          }
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'posterApplication') {
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = posterApplicationOverlayHTML();
          }
        }

        // ---- Career Space menu page: a full page of tiles (opened by the four-box button) ----
        function careerMenuTileHTML(onclick, icon, title, desc, muted){
          const p = SHEET_PATHS[icon] || '';
          return `
            <button type="button" onclick="${onclick}" class="ct-tile${muted ? ' ct-muted' : ''}">
              <span class="ct-wm"><svg viewBox="0 0 24 24" width="104" height="104" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg></span>
              <b>${title}</b>
              <span class="ct-d">${desc}</span>
            </button>`;
        }

        function careerMenuPostTileHTML(){
          if (isCurrentUserAdmin() || currentUserPosterStatus === 'approved') {
            return careerMenuTileHTML("openPostOpportunity()", 'plus', 'Post an Opportunity', 'Share a job, internship or scholarship');
          }
          if (currentUserPosterStatus === 'frozen') {
            return careerMenuTileHTML("openAppAlertModal('Your poster access is frozen for now. Check your notifications or contact support for details.')", 'lock', 'Poster access frozen', 'Check your notifications', true);
          }
          if (currentUserPosterStatus === 'blocked') {
            return careerMenuTileHTML("openAppAlertModal('This account is not eligible to post opportunities.')", 'block', 'Posting unavailable', 'This account is not eligible', true);
          }
          if (currentUserPosterStatus === 'pending') {
            return careerMenuTileHTML("openAppAlertModal('An admin is reviewing your application to post -- you\\'ll get a notification once it\\'s decided.')", 'clock', 'Application pending', 'An admin is reviewing it', true);
          }
          return careerMenuTileHTML("openPosterApplicationForm()", 'plus', 'Apply to post', 'Get approved to share opportunities');
        }

        function careerMenuPaidTileHTML(){
          if (isCurrentUserAdmin()) return '';
          if (currentUserCreatorStatus === 'approved') return careerMenuTileHTML("openCreatorWallet()", 'cedi', 'Creator wallet', 'Earnings and withdrawals');
          if (currentUserCreatorStatus === 'suspended') return careerMenuTileHTML("openCreatorWallet()", 'lock', 'Creator access paused', 'Open your wallet', true);
          if (currentUserPosterStatus !== 'pending' && currentUserPosterStatus !== 'approved') return '';
          if (currentUserPaidSellerRequested) {
            return careerMenuTileHTML("openPaidSellerApplicationForm()", 'clock', 'Course seller request pending', 'An admin is reviewing it', true);
          }
          return careerMenuTileHTML("openPaidSellerApplicationForm()", 'coin', 'Sell courses', 'Sell your own courses on Stittch');
        }

        function careerMenuPageHTML(){
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Opportunities', '20px', null, null, { right: true, deskCrumb: [['Jobs', 'closeOverlay()'], ['Career Space']] })}
            <div class="sp-wrap">
              <div class="ct-intro">Everything for your career in one place.</div>
              <div class="ct-grid">
                ${careerMenuTileHTML("closeOverlay();jobsSubTab('saved')", 'bookmarkOutline', 'Saved', 'Opportunities and courses you bookmarked')}
                ${CAREER_MATCH_ENABLED ? careerMenuTileHTML("openCareerStartForm()", 'file', 'Match with CV', 'Find opportunities that fit your CV') : ''}
                ${careerMenuPostTileHTML()}
                ${careerMenuPaidTileHTML()}
                ${careerMenuTileHTML("openOverlayFrom('careerMenu','careerAnalytics')", 'trending', 'Analytics', 'See how your career activity is doing')}
              </div>
            </div>
            </div>`;
        }

        function closeCareerMenuThen(fn){
          closeCareerMenuDropdownDom();
          fn();
        }

        // NOTE (security): admin identity now comes ONLY from the DB (profiles.role === 'admin'),
        // never from a hardcoded email list. Two reasons: (1) this file ships to every visitor's
        const PROFILES_TABLE = 'profiles';
        const OPPORTUNITIES_TABLE = 'opportunities';
        // Applications live in their own table (one row per applicant per listing)
        const APPLICATIONS_TABLE = 'opportunity_applications';
        // Read-only view of listings WITHOUT inline base64 covers -- what the list screens load.
        const OPPORTUNITIES_LIST_VIEW = 'opportunities_list';
        const NOTIFICATIONS_TABLE = 'notifications';
        const OPPORTUNITY_REPORTS_TABLE = 'opportunity_reports';
        let currentUserRole = 'user';
        let currentUserEmail = null;
        // Synchronous cache of the signed-in user's id, refreshed by loadCurrentUserRole() at boot
        let currentUserId = null;
        // ---- Regular-user "poster" permission state ----
        let currentUserPosterStatus = 'none'; // 'none' | 'pending' | 'approved' | 'denied' | 'frozen' | 'blocked'
        let currentUserPosterIntent = '';     // 'post' | 'explore'
        let currentUserPosterRole = '';       // 'student' | 'entrepreneur' | 'employee' | 'other'
        let currentUserPosterBusinessName = '';
        let currentUserPosterBusinessInfo = '';
        let currentUserPosterBusinessEstablished = ''; // date the business/org was established, 'YYYY-MM-DD'
        let currentUserPosterBusinessCategory = '';    // see POSTER_CATEGORY_OPTIONS
        let currentUserPosterBusinessWebsite = '';
        let currentUserPosterBusinessDocumentUrl = ''; // anything proving the business is real, uploaded during application
        let currentUserPosterIdDocumentUrl = '';       // front of a government-issued ID, uploaded during application
        let currentUserPosterIdDocumentBackUrl = '';   // back of that same ID, optional (some ID types have no back)
        let currentUserPosterProofOfResidenceUrl = ''; // optional -- utility bill, bank statement, tenancy agreement, etc.
        let currentUserPosterIdType = '';              // one of POSTER_ID_TYPE_OPTIONS, e.g. 'National ID', 'Passport'
        let currentUserPosterIdCountry = '';           // 2-letter country that issued the ID -- tells the
                                                        // Which country to check against for the
                                                        // automated ID check (see verifyPosterIdRemote).
        let currentUserPosterIdVerificationStatus = ''; // 'not_started' | 'pending' | 'verified' | 'needs_review' | 'failed' | 'error'
        let currentUserPosterSelfieUrl = '';           // live selfie captured for the automated liveness + face-match check
        let currentUserPosterSelfieVerificationStatus = ''; // 'not_started' | 'pending' | 'verified' | 'needs_review' | 'failed' | 'error'
        let currentUserPosterConsentAccepted = false;  // agreed to Terms/Privacy + post & decision tracking (see posterAppConsentHTML)
        let currentUserPosterConsentAt = '';           // when that agreement was recorded, ISO timestamp

        async function loadCurrentUserRole(){
          currentUserRole = 'user';
          currentUserEmail = null;
          currentUserId = null;
          currentUserPosterStatus = 'none';
          currentUserPosterIntent = '';
          currentUserPosterRole = '';
          currentUserPosterBusinessName = '';
          currentUserPosterBusinessInfo = '';
          currentUserPosterBusinessEstablished = '';
          currentUserPosterBusinessCategory = '';
          currentUserPosterBusinessWebsite = '';
          currentUserPosterBusinessDocumentUrl = '';
          currentUserPosterIdDocumentUrl = '';
          currentUserPosterIdDocumentBackUrl = '';
          currentUserPosterProofOfResidenceUrl = '';
          currentUserPosterIdType = '';
          currentUserPosterIdCountry = '';
          currentUserPosterIdVerificationStatus = '';
          currentUserPosterSelfieUrl = '';
          currentUserPosterSelfieVerificationStatus = '';
          currentUserPosterConsentAccepted = false;
          currentUserPosterConsentAt = '';
          const sb = getSupabaseClient();
          if (!sb) return; 
          try {
            const user = await getCachedAuthUser();
            if (!user) return;
            currentUserEmail = user.email || null;
            currentUserId = user.id;
            const { data: profile, error } = await sb
              .from(PROFILES_TABLE)
              .select('role, poster_status, poster_intent, poster_role, poster_business_name, poster_business_info, poster_business_established, poster_business_category, poster_business_website, poster_business_document_url, poster_id_document_url, poster_id_document_back_url, poster_proof_of_residence_url, poster_id_type, poster_id_country, poster_id_verification_status, poster_selfie_url, poster_selfie_verification_status, poster_consent_accepted, poster_consent_at')
              .eq('user_id', user.id)
              .maybeSingle();
            if (!error && profile) {
              if (profile.role === 'admin') currentUserRole = 'admin';
              currentUserPosterStatus = profile.poster_status || 'none';
              currentUserPosterIntent = profile.poster_intent || '';
              currentUserPosterRole = profile.poster_role || '';
              currentUserPosterBusinessName = profile.poster_business_name || '';
              currentUserPosterBusinessInfo = profile.poster_business_info || '';
              currentUserPosterBusinessEstablished = profile.poster_business_established || '';
              currentUserPosterBusinessCategory = profile.poster_business_category || '';
              currentUserPosterBusinessWebsite = profile.poster_business_website || '';
              currentUserPosterBusinessDocumentUrl = profile.poster_business_document_url || '';
              currentUserPosterIdDocumentUrl = profile.poster_id_document_url || '';
              currentUserPosterIdDocumentBackUrl = profile.poster_id_document_back_url || '';
              currentUserPosterProofOfResidenceUrl = profile.poster_proof_of_residence_url || '';
              currentUserPosterIdType = profile.poster_id_type || '';
              currentUserPosterIdCountry = profile.poster_id_country || '';
              currentUserPosterIdVerificationStatus = profile.poster_id_verification_status || '';
              currentUserPosterSelfieUrl = profile.poster_selfie_url || '';
              currentUserPosterSelfieVerificationStatus = profile.poster_selfie_verification_status || '';
              currentUserPosterConsentAccepted = !!profile.poster_consent_accepted;
              currentUserPosterConsentAt = profile.poster_consent_at || '';
            }
            // Did they already ask to sell paid courses (ticked it while applying, or used the courses
            // form)
            try {
              const { data: paidRow, error: paidErr } = await sb.from(PROFILES_TABLE).select('creator_wants_paid').eq('user_id', user.id).maybeSingle();
              currentUserPaidSellerRequested = !paidErr && !!(paidRow && paidRow.creator_wants_paid);
            } catch (e2) {}
          } catch (e) {  }
          // The role is reset when this starts and only known now, so a course or listing page opened
          // in the meantime had no admin Dashboard/Edit menu.
          try {
            const ov = document.getElementById('overlay');
            if (ov && typeof currentOverlayKind !== 'undefined') {
              if (currentOverlayKind === 'courseDetail' && typeof courseDetailHTML === 'function') ov.innerHTML = courseDetailHTML();
              else if (currentOverlayKind === 'jobDetail' && typeof jobDetailHTML === 'function') ov.innerHTML = jobDetailHTML();
            }
            if (typeof currentTab !== 'undefined' && currentTab === 2 && typeof renderStudy === 'function') renderStudy();
          } catch (e) {}
        }

        function isCurrentUserAdmin(){
          return currentUserRole === 'admin';
        }

        // Admins can post any type
        function canCurrentUserPost(){
          return isCurrentUserAdmin() || currentUserPosterStatus === 'approved';
        }

        function isJobOwnedByCurrentUser(job){
          // The listing's owner lives on the database row (created_by), which loadOpportunities
          // keeps in oppOwners
          const owner = job && (job.createdByUserId || (typeof oppOwners !== 'undefined' ? oppOwners[job.id] : null));
          return !!(owner && currentUserId && owner === currentUserId);
        }

        // Only the person who posted a listing can open its Dashboard, edit it, delete it, view
        // applicants' documents or change their status
        function canCurrentUserManageJob(job){
          return isJobOwnedByCurrentUser(job);
        }

        // ---- Poster application (the signup Q&A that unlocks posting) ----
        const POSTER_ID_TYPE_OPTIONS = ["National ID", "Passport", "Driver's License", "Voter's Card", "Other"];

        let posterAppDraft = {
          intent: 'explore', role: 'student', businessName: '', businessInfo: '',
          businessEstablished: '', businessEstablishedTyped: '', businessCategory: '', businessWebsite: '',
          businessDocumentFile: null, businessDocumentName: '', businessDocumentPreviewUrl: '',
          // Front is required
          idDocumentFile: null, idDocumentName: '', idDocumentFrontPreviewUrl: '',
          idDocumentBackFile: null, idDocumentBackName: '', idDocumentBackPreviewUrl: '',
          proofOfResidenceFile: null, proofOfResidenceName: '', proofOfResidencePreviewUrl: '',
          idType: POSTER_ID_TYPE_OPTIONS[0], idCountry: '',
          // Live selfie for the automated liveness + face-match check (Smile ID)
          selfieFile: null, selfieName: '', selfiePreviewUrl: '',
          consent: false,
          // Paid courses / paid meetings (asked right before the documents are sent)
          interests: [], postPicks: [], sellPaid: false, paidOnly: false, paidType: '', paidPlan: '', paidPrice: '', paidPayout: '',
          ageConfirmed: false, paidTermsAck: false,
        };
        function resetPosterAppDraft(){
          posterAppDraft = {
            intent: currentUserPosterIntent || 'explore',
            role: currentUserPosterRole || 'student',
            businessName: currentUserPosterBusinessName || '',
            businessInfo: currentUserPosterBusinessInfo || '',
            businessEstablished: currentUserPosterBusinessEstablished || '',
            // What's shown in the typed DD/MM/YYYY box
            businessEstablishedTyped: posterAppIsoToTyped(currentUserPosterBusinessEstablished || ''),
            businessCategory: currentUserPosterBusinessCategory || '',
            businessWebsite: currentUserPosterBusinessWebsite || '',
            // Files/photo are never pre-filled from a past application
            businessDocumentFile: null, businessDocumentName: '', businessDocumentPreviewUrl: '',
            idDocumentFile: null, idDocumentName: '', idDocumentFrontPreviewUrl: '',
            idDocumentBackFile: null, idDocumentBackName: '', idDocumentBackPreviewUrl: '',
            proofOfResidenceFile: null, proofOfResidenceName: '', proofOfResidencePreviewUrl: '',
            idType: currentUserPosterIdType || POSTER_ID_TYPE_OPTIONS[0], idCountry: currentUserPosterIdCountry || '',
            selfieFile: null, selfieName: '', selfiePreviewUrl: '',
            // Re-confirmed on every application (including a reapply), rather than carried over from
            // currentUserPosterConsentAccepted
            consent: false,
            interests: [], postPicks: [], sellPaid: false, paidOnly: false, paidType: '', paidPlan: '', paidPrice: '', paidPayout: '',
            ageConfirmed: false, paidTermsAck: false,
          };
        }
        function setPosterAppConsent(checked){
          posterAppDraft.consent = !!checked;
          posterAppSyncNext();
          const err = document.getElementById('poster-app-stage-error');
          if (err) err.style.display = 'none';
          const authErr = document.getElementById('auth-poster-app-error');
          if (authErr) authErr.classList.remove('show');
        }
        function setPosterAppIntent(intent){
          posterAppDraft.intent = intent;
          const el = document.getElementById('poster-app-form');
          if (el) el.outerHTML = posterApplicationFormHTML();
        }
        function setPosterAppRole(role){
          posterAppDraft.role = role;
          const el = document.getElementById('poster-app-form');
          if (el) el.outerHTML = posterApplicationFormHTML();
          posterAppSyncNext();
        }
        function setPosterAppCategory(category){
          posterAppDraft.businessCategory = category;
          const el = document.getElementById('poster-app-form');
          if (el) el.outerHTML = posterApplicationFormHTML();
          posterAppSyncNext();
        }
        function updatePosterAppField(field, value){
          posterAppDraft[field] = value;
          posterAppSyncNext();
          const authErr = document.getElementById('auth-poster-app-error'); if (authErr) authErr.classList.remove('show');
        }
        // "Next" only shows once the current question has an answer (selected / started typing).
        function posterAppStageReady(stage){
          const d = posterAppDraft;
          if (stage === 'plan') return (d.postPicks || []).length > 0;
          if (stage === 'role') return !!d.role;
          if (stage === 'bizname') return !!(d.businessName || '').trim();
          if (stage === 'bizestablished') return !!(d.businessEstablishedTyped || '').trim();
          if (stage === 'bizcategory') return !!d.businessCategory;
          if (stage === 'bizwebsite') return !!(d.businessWebsite || '').trim();
          if (stage === 'bizdesc') return !!(d.businessInfo || '').trim();
          if (stage === 'bizdoc') return !!(d.businessDocumentFile || (typeof currentUserPosterBusinessDocumentUrl !== 'undefined' && currentUserPosterBusinessDocumentUrl));
          if (stage === 'iddoc') return !!(d.idDocumentFile || (typeof currentUserPosterIdDocumentUrl !== 'undefined' && currentUserPosterIdDocumentUrl));
          if (stage === 'selfie') return !!(d.selfieFile || (typeof currentUserPosterSelfieUrl !== 'undefined' && currentUserPosterSelfieUrl));
          if (stage === 'consent') return !!d.consent;
          if (stage === 'paidtype') return !!d.paidType;
          if (stage === 'paidprice') return !!d.paidPrice;
          if (stage === 'paidpayout') return !!d.paidPayout;
          if (stage === 'paidplan') return posterAppWordCount(d.paidPlan) >= PAID_SELLER_MIN_PLAN_WORDS;
          if (stage === 'paidconfirm') return !!(d.ageConfirmed && d.paidTermsAck);
          return true;
        }
        function posterAppSyncNext(){
          const wrap = document.getElementById('poster-app-next-wrap');
          if (!wrap || typeof posterAppStages === 'undefined') return;
          const ready = posterAppPageReady(posterAppCurrentPage()); wrap.style.visibility = ready ? '' : 'hidden'; wrap.style.pointerEvents = ready ? '' : 'none';
        }

        // ---- Typed "date established" input ----
        function posterAppIsoToTyped(iso){
          const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
          return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
        }
        function posterAppFormatTypedDate(raw){
          const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
          let out = digits.slice(0, 2);
          if (digits.length > 2) out += '/' + digits.slice(2, 4);
          if (digits.length > 4) out += '/' + digits.slice(4, 8);
          return out;
        }
        // -> { iso, error }. An empty box is fine (iso ''), a half-typed or impossible date is not
        function posterAppParseTypedDate(typed){
          const str = String(typed || '').trim();
          if (!str) return { iso: '', error: null };
          const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
          if (!m) return { iso: '', error: 'Please enter the full date as DD/MM/YYYY, for example 14/03/2019.' };
          const day = parseInt(m[1], 10), month = parseInt(m[2], 10), year = parseInt(m[3], 10);
          if (year < 1800) return { iso: '', error: 'Please enter a valid year.' };
          const dt = new Date(year, month - 1, day);
          if (month < 1 || month > 12 || dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
            return { iso: '', error: "That date doesn't look right. Please check the day and month." };
          }
          const today = new Date(); today.setHours(0, 0, 0, 0);
          if (dt.getTime() > today.getTime()) return { iso: '', error: "The date can't be in the future." };
          return { iso: `${m[3]}-${m[2]}-${m[1]}`, error: null };
        }
        function posterAppOnEstablishedInput(el){
          const formatted = posterAppFormatTypedDate(el.value);
          if (el.value !== formatted) el.value = formatted;
          posterAppDraft.businessEstablishedTyped = formatted;
          posterAppSyncNext();
          const parsed = posterAppParseTypedDate(formatted);
          posterAppDraft.businessEstablished = parsed.error ? '' : parsed.iso;
          // Clear any error left over from a previous Next tap as soon as they start fixing it.
          const authErr = document.getElementById('auth-poster-app-error');
          if (authErr) authErr.classList.remove('show');
          const ovErr = document.getElementById('poster-app-stage-error');
          if (ovErr) ovErr.style.display = 'none';
        }
        // Returns an error message, or null when the box is empty or holds a valid date.
        function posterAppEstablishedError(){
          return posterAppParseTypedDate(posterAppDraft.businessEstablishedTyped).error;
        }
        function posterAppEstablishedInputHTML(inputId, onEnter){
          const typed = posterAppDraft.businessEstablishedTyped || '';
          const enterAttr = onEnter ? ` onkeydown="if(event.key==='Enter'){event.preventDefault();${onEnter};}"` : '';
          return `
            <input type="text" id="${inputId}" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="10" placeholder="DD/MM/YYYY" oninput="posterAppOnEstablishedInput(this)"${enterAttr} value="${escapeHtml(typed)}" class="w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none">
            <div style="font-size:12px;color:#9ca3af;margin-top:8px;">Format: DD/MM/YYYY (for example 14/03/2019)</div>`;
        }

        // ---- Shared ID/document upload tile ----
        function posterAppUploadTileHTML(o){
          // o: { label, inputId, onSelect, onRemove, file, previewUrl, existingUrl, accept, hint }
          const file = o.file || null;
          const previewUrl = o.previewUrl || o.existingUrl || '';
          const hasPreview = !!previewUrl;
          const isPdf = file ? /pdf/i.test((file.type || '') + (file.name || '')) : /\.pdf(\?|$)/i.test(previewUrl);
          // Short, fixed document names instead of real file names (which are often too long to fit)
          const lbl = String(o.label || '');
          const docName = /^front/i.test(lbl) ? 'ID - Front' : /^back/i.test(lbl) ? 'ID - Back' : /^proof/i.test(lbl) ? 'Residence' : /^selfie/i.test(lbl) ? 'Selfie' : 'Paperwork';
          const fileName = (file || hasPreview) ? docName : '';
          return `
            <div class="mb-4">
              <label class="pa-lab">${escapeHtml(o.label)}</label>
              <input type="file" accept="${o.accept || 'image/*,.pdf'}" ${o.capture ? `capture="${o.capture}"` : ''} id="${o.inputId}" class="hidden" onchange="${o.onSelect}(this)">
              <div onclick="${hasPreview ? '' : (o.live ? `stitchLiveCamera('${o.inputId}','${o.onSelect}')` : `document.getElementById('${o.inputId}').click()`)}" style="position:relative;height:120px;border-radius:22px;overflow:hidden;background:#fff;border:1.5px dashed #b9d4f7;display:flex;align-items:center;justify-content:center;cursor:${hasPreview ? 'default' : 'pointer'};">
                ${!hasPreview
                  ? `<span style="display:flex;flex-direction:column;align-items:center;gap:6px;color:${NAVY};">${Icon('camera','w-6 h-6')}<span style="font-size:12px;font-weight:700;">${o.live ? 'Tap to open camera' : 'Tap to upload'}</span></span>`
                  : isPdf
                    ? `<span style="display:flex;flex-direction:column;align-items:center;gap:6px;color:#6b7280;">${Icon('file','w-7 h-7')}<span style="font-size:11px;font-weight:600;">${escapeHtml(fileName)}</span></span>`
                    : `<img alt="Post image" src="${escapeHtml(previewUrl)}" style="width:100%;height:100%;object-fit:cover;">`}
              </div>
              ${hasPreview ? `
              <div style="display:flex;align-items:center;justify-content:flex-end;gap:16px;margin-top:6px;">
                <button type="button" onclick="${o.live ? `stitchLiveCamera('${o.inputId}','${o.onSelect}')` : `document.getElementById('${o.inputId}').click()`}" style="font-size:12px;font-weight:700;color:${ROYAL};background:none;border:none;padding:0;">Change</button>
                <button type="button" onclick="${o.onRemove}()" style="font-size:12px;font-weight:700;color:#e11d48;background:none;border:none;padding:0;">Remove</button>
              </div>` : ''}
              ${o.hint ? `<div class="text-[11px] text-gray-400 mt-1">${escapeHtml(o.hint)}</div>` : ''}
            </div>`;
        }


        // Live camera for the selfie step. Falls back to the file picker if the camera can't open.
        let stitchLiveStream = null;
        function stitchLiveCameraClose(){
          if (stitchLiveStream) { stitchLiveStream.getTracks().forEach(t => t.stop()); stitchLiveStream = null; }
          const el = document.getElementById('stitch-live-cam'); if (el) el.remove();
        }
        async function stitchLiveCamera(inputId, onSelect){
          const fallback = () => { const i = document.getElementById(inputId); if (i) i.click(); };
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fallback(); return; }
          stitchLiveCameraClose();
          let stream;
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
          } catch (e) { fallback(); return; }
          stitchLiveStream = stream;
          const wrap = document.createElement('div');
          wrap.id = 'stitch-live-cam';
          wrap.innerHTML = `
            <video id="stitch-live-video" autoplay playsinline muted></video>
            <img id="stitch-live-still" alt="" style="display:none;">
            <div class="slc-shade"></div>
            <div class="slc-oval" id="stitch-live-oval"></div>
            <div class="slc-top">
              <button type="button" class="slc-x" aria-label="Close" onclick="stitchLiveCameraClose()">${Icon('close','w-4 h-4')}</button>
              <div class="slc-title">Take your selfie</div>
              <div style="width:40px"></div>
            </div>
            <div class="slc-msg" id="stitch-live-msg">Fit your face inside the oval</div>
            <div class="slc-bottom" id="stitch-live-live">
              <div class="slc-tips"><span>Good light</span><span>No hat or glasses</span><span>Look straight</span></div>
              <button type="button" class="slc-shot" aria-label="Take photo" id="stitch-live-shot"><i></i></button>
            </div>
            <div class="slc-bottom" id="stitch-live-review" style="display:none;">
              <div class="slc-actions">
                <button type="button" class="slc-btn slc-retake" id="stitch-live-retake">Retake</button>
                <button type="button" class="slc-btn slc-use" id="stitch-live-use">Use this photo</button>
              </div>
            </div>`;
          document.body.appendChild(wrap);
          const v = document.getElementById('stitch-live-video');
          const still = document.getElementById('stitch-live-still');
          const $ = id => document.getElementById(id);
          v.srcObject = stream;
          try { await v.play(); } catch (e) {}
          let shot = null;
          const setMode = review => {
            $('stitch-live-live').style.display = review ? 'none' : '';
            $('stitch-live-review').style.display = review ? '' : 'none';
            still.style.display = review ? 'block' : 'none';
            $('stitch-live-oval').classList.toggle('ok', review);
            $('stitch-live-msg').textContent = review ? 'Is your whole face clear?' : 'Fit your face inside the oval';
          };
          $('stitch-live-shot').onclick = () => {
            if (!v.videoWidth) return;
            const c = document.createElement('canvas');
            c.width = v.videoWidth; c.height = v.videoHeight;
            c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
            c.toBlob(blob => {
              if (!blob) return;
              shot = blob;
              still.src = URL.createObjectURL(blob);
              setMode(true);
            }, 'image/jpeg', 0.92);
          };
          $('stitch-live-retake').onclick = () => { try { URL.revokeObjectURL(still.src); } catch (e) {} shot = null; setMode(false); };
          $('stitch-live-use').onclick = () => {
            if (!shot) return;
            const file = new File([shot], 'selfie-' + Date.now() + '.jpg', { type: 'image/jpeg' });
            stitchLiveCameraClose();
            const fn = window[onSelect];
            if (typeof fn === 'function') fn({ files: [file], value: '' });
          };
        }

        // ---- File validation ----
        const FILE_ACCEPT_PROFILES = {
          photo:       { label: 'photo',                maxMB: 8,  mime: [/^image\//],                                                                                                              ext: ['.jpg','.jpeg','.png','.webp','.heic','.heif','.gif'] },
          idDoc:       { label: 'ID document',          maxMB: 10, mime: [/^image\//, 'application/pdf'],                                                                                            ext: ['.jpg','.jpeg','.png','.webp','.heic','.heif','.pdf'] },
          proofOfResidence: { label: 'proof of residence', maxMB: 10, mime: [/^image\//, 'application/pdf'],                                                                                         ext: ['.jpg','.jpeg','.png','.webp','.heic','.heif','.pdf'] },
          selfie:      { label: 'selfie',                maxMB: 8,  mime: [/^image\//],                                                                                                              ext: ['.jpg','.jpeg','.png','.webp','.heic','.heif'] },
          bizDoc:      { label: 'business document',    maxMB: 10, mime: [/^image\//, 'application/pdf'],                                                                                            ext: ['.jpg','.jpeg','.png','.webp','.heic','.heif','.pdf'] },
          coverLetter: { label: 'application file',     maxMB: 8,  mime: ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],        ext: ['.pdf','.doc','.docx'] },
          resume:      { label: 'resume/CV',            maxMB: 8,  mime: ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],        ext: ['.pdf','.doc','.docx'] },
          coverImage:  { label: 'image',                 maxMB: 8,  mime: [/^image\//],                                                                                                              ext: ['.jpg','.jpeg','.png','.webp','.gif'] },
          other:       { label: 'document',             maxMB: 10, mime: [/^image\//, 'application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'], ext: ['.jpg','.jpeg','.png','.webp','.heic','.heif','.pdf','.doc','.docx'] },
        };
        function formatFileSize(bytes){
          if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
          return Math.max(1, Math.round(bytes / 1024)) + 'KB';
        }
        // Returns { ok:true } or { ok:false, message } -- callers show `message` in the existing
        // alert modal and stop, rather than accepting the file into a draft or preview.
        function validateSelectedFile(file, profileKey){
          const profile = FILE_ACCEPT_PROFILES[profileKey];
          if (!file) return { ok: false, message: 'No file was selected. Please try again.' };
          if (!profile) return { ok: true };
          if (file.size === 0) return { ok: false, message: `That ${profile.label} looks empty. Please choose a different file.` };
          const maxBytes = profile.maxMB * 1024 * 1024;
          if (file.size > maxBytes) {
            return { ok: false, message: `That ${profile.label} is ${formatFileSize(file.size)}, which is over the ${profile.maxMB}MB limit. Please choose a smaller file.` };
          }
          const name = (file.name || '').toLowerCase();
          const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')) : '';
          const mimeOk = profile.mime.some(m => (m instanceof RegExp) ? m.test(file.type || '') : (file.type === m));
          const extOk = profile.ext.includes(ext);
          if (!mimeOk && !extOk) {
            return { ok: false, message: `That doesn't look like a supported ${profile.label}. Accepted types: ${profile.ext.join(', ')}.` };
          }
          return { ok: true };
        }
        // Runs validateSelectedFile. On failure it alerts and clears the <input> so they can
        // pick another file right away.
        function validateOrRejectFile(input, file, profileKey){
          const result = validateSelectedFile(file, profileKey);
          if (!result.ok) {
            if (input) input.value = '';
            openAppAlertModal(result.message, 'File not accepted');
          }
          return result.ok;
        }

        function posterAppHandleBizDocSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (!validateOrRejectFile(input, file, 'bizDoc')) return;
          posterAppDraft.businessDocumentFile = file;
          // Shown as just "Paperwork" -- real file names are often far too long to fit.
          posterAppDraft.businessDocumentName = 'Paperwork';
          const label = document.getElementById('poster-app-bizdoc-label');
          if (label) label.textContent = posterAppDraft.businessDocumentName;
          posterAppSyncNext();
        }
        // Frees a previously created object URL (if any) before it's replaced or the tile is reset
        function posterAppRevokePreviewUrl(url){
          if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
        }
        // Front of the ID -- required
        function posterAppHandleIdFrontSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (!validateOrRejectFile(input, file, 'idDoc')) return;
          posterAppRevokePreviewUrl(posterAppDraft.idDocumentFrontPreviewUrl);
          posterAppDraft.idDocumentFile = file;
          posterAppDraft.idDocumentName = file.name || 'Document selected';
          posterAppDraft.idDocumentFrontPreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          posterAppDraft.idDocumentVerifiedFile = null; // force a re-check of the new file
          posterAppRenderStage();
        }
        function posterAppRemoveIdFront(){
          posterAppRevokePreviewUrl(posterAppDraft.idDocumentFrontPreviewUrl);
          posterAppDraft.idDocumentFile = null;
          posterAppDraft.idDocumentName = '';
          posterAppDraft.idDocumentFrontPreviewUrl = '';
          posterAppDraft.idDocumentVerifiedFile = null;
          currentUserPosterIdDocumentUrl = ''; // also clears a previously-submitted front image
          posterAppRenderStage();
        }
        // Back of the ID -- optional (a passport, for example, has no meaningful back).
        function posterAppHandleIdBackSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (!validateOrRejectFile(input, file, 'idDoc')) return;
          posterAppRevokePreviewUrl(posterAppDraft.idDocumentBackPreviewUrl);
          posterAppDraft.idDocumentBackFile = file;
          posterAppDraft.idDocumentBackName = file.name || 'Document selected';
          posterAppDraft.idDocumentBackPreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          posterAppRenderStage();
        }
        function posterAppRemoveIdBack(){
          posterAppRevokePreviewUrl(posterAppDraft.idDocumentBackPreviewUrl);
          posterAppDraft.idDocumentBackFile = null;
          posterAppDraft.idDocumentBackName = '';
          posterAppDraft.idDocumentBackPreviewUrl = '';
          currentUserPosterIdDocumentBackUrl = '';
          posterAppRenderStage();
        }
        // Live selfie -- required, right after the ID upload
        function posterAppHandleSelfieSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (!validateOrRejectFile(input, file, 'selfie')) return;
          posterAppRevokePreviewUrl(posterAppDraft.selfiePreviewUrl);
          posterAppDraft.selfieFile = file;
          posterAppDraft.selfieName = file.name || 'Selfie captured';
          posterAppDraft.selfiePreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          posterAppRenderStage();
        }
        function posterAppRemoveSelfie(){
          posterAppRevokePreviewUrl(posterAppDraft.selfiePreviewUrl);
          posterAppDraft.selfieFile = null;
          posterAppDraft.selfieName = '';
          posterAppDraft.selfiePreviewUrl = '';
          currentUserPosterSelfieUrl = ''; // also clears a previously-submitted selfie
          posterAppRenderStage();
        }
        // Proof of residence -- optional (e.g. a utility bill, bank statement, tenancy agreement).
        function posterAppHandleProofOfResidenceSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (!validateOrRejectFile(input, file, 'proofOfResidence')) return;
          posterAppRevokePreviewUrl(posterAppDraft.proofOfResidencePreviewUrl);
          posterAppDraft.proofOfResidenceFile = file;
          posterAppDraft.proofOfResidenceName = file.name || 'Document selected';
          posterAppDraft.proofOfResidencePreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          posterAppRenderStage();
        }
        function posterAppRemoveProofOfResidence(){
          posterAppRevokePreviewUrl(posterAppDraft.proofOfResidencePreviewUrl);
          posterAppDraft.proofOfResidenceFile = null;
          posterAppDraft.proofOfResidenceName = '';
          posterAppDraft.proofOfResidencePreviewUrl = '';
          currentUserPosterProofOfResidenceUrl = '';
          posterAppRenderStage();
        }

        // ---- Automated ID verification (Smile ID) ----
        async function verifyPosterIdRemote(userId){
          try {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) return false;
            const res = await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/verify-poster-id`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + accessToken,
                'apikey': SUPABASE_ANON_KEY,
              },
              body: JSON.stringify({ user_id: userId }),
            });
            return res.ok;
          } catch (e) { console.warn('verifyPosterIdRemote failed:', e); return false; }
        }

        // ---- Automated selfie verification (Smile ID liveness + face match) ----
        async function verifyPosterSelfieRemote(userId){
          try {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) return false;
            const res = await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/verify-poster-selfie`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + accessToken,
                'apikey': SUPABASE_ANON_KEY,
              },
              body: JSON.stringify({ user_id: userId }),
            });
            return res.ok;
          } catch (e) { console.warn('verifyPosterSelfieRemote failed:', e); return false; }
        }

        let posterAppSubmitInFlight = false;
        let posterSubmitBlockedMessage = '';

        // Saves the application (pending for 'post', none for 'explore') and notifies admins
        async function submitPosterApplication(){
          if (posterAppSubmitInFlight) return false;
          posterAppSubmitInFlight = true;
          try {
            const sb = getSupabaseClient();
            const user = sb ? await getCachedAuthUser() : null;
            if (!sb || !user) return false;
            posterSubmitBlockedMessage = '';
            // A frozen or blocked account can never overwrite its status by re-submitting.
            if (currentUserPosterStatus === 'frozen' || currentUserPosterStatus === 'blocked') {
              posterSubmitBlockedMessage = currentUserPosterStatus === 'frozen'
                ? 'Your poster access is frozen, so you can’t apply right now.'
                : 'This account is not eligible to post opportunities.';
              return false;
            }
            const intent = posterAppDraft.intent === 'post' ? 'post' : 'explore';
            const posterStatus = intent === 'post' ? 'pending' : 'none';
            // Uploads happen at submit time, once we know the account exists (mirrors how the profile
            // photo is handled during onboarding in games.js)
            let businessDocumentUrl = currentUserPosterBusinessDocumentUrl || '';
            let idDocumentUrl = currentUserPosterIdDocumentUrl || '';
            let idDocumentBackUrl = currentUserPosterIdDocumentBackUrl || '';
            let proofOfResidenceUrl = currentUserPosterProofOfResidenceUrl || '';
            let selfieUrl = currentUserPosterSelfieUrl || '';
            if (posterAppDraft.businessDocumentFile) {
              const uploaded = await uploadPosterBusinessDocumentToStorage(posterAppDraft.businessDocumentFile);
              if (uploaded) businessDocumentUrl = uploaded;
            }
            if (posterAppDraft.idDocumentFile) {
              const uploaded = await uploadPosterIdDocumentToStorage(posterAppDraft.idDocumentFile, 'front');
              if (uploaded) idDocumentUrl = uploaded;
            }
            if (posterAppDraft.idDocumentBackFile) {
              const uploaded = await uploadPosterIdDocumentToStorage(posterAppDraft.idDocumentBackFile, 'back');
              if (uploaded) idDocumentBackUrl = uploaded;
            }
            if (posterAppDraft.proofOfResidenceFile) {
              const uploaded = await uploadPosterProofOfResidenceToStorage(posterAppDraft.proofOfResidenceFile);
              if (uploaded) proofOfResidenceUrl = uploaded;
            }
            if (posterAppDraft.selfieFile) {
              const uploaded = await uploadPosterSelfieToStorage(posterAppDraft.selfieFile);
              if (uploaded) selfieUrl = uploaded;
            }
            // A fresh front-of-ID upload means the old automated check (if any) no longer applies to
            // whatever's on file now
            if (typeof syncPublicProfile === 'function') {
              try { await Promise.race([syncPublicProfile(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
            }
            const idChanged = !!posterAppDraft.idDocumentFile;
            // Same idea for the selfie
            const selfieChanged = !!posterAppDraft.selfieFile;
            const posterRow = {
              user_id: user.id,
              poster_email: user.email || currentUserEmail || '',
              poster_intent: intent,
              poster_role: posterAppDraft.role || '',
              poster_business_name: (posterAppDraft.businessName || '').trim(),
              poster_business_info: (posterAppDraft.businessInfo || '').trim(),
              poster_business_established: posterAppDraft.businessEstablished || '',
              poster_business_category: posterAppDraft.businessCategory || '',
              poster_business_website: (posterAppDraft.businessWebsite || '').trim(),
              poster_business_document_url: businessDocumentUrl,
              poster_id_document_url: idDocumentUrl,
              poster_id_document_back_url: idDocumentBackUrl,
              poster_proof_of_residence_url: proofOfResidenceUrl,
              poster_id_type: (posterAppDraft.idType || currentUserPosterIdType || '').trim(),
              poster_id_country: (posterAppDraft.idCountry || currentUserPosterIdCountry || '').trim().toUpperCase(),
              poster_id_verification_status: 'not_started', // no automatic check any more: admins review the ID by hand
              poster_selfie_url: selfieUrl,
              poster_selfie_verification_status: 'not_started',
              poster_status: posterStatus,
              poster_applied_at: new Date().toISOString(),
              // Saved from the "consent" stage: agreement to Terms/Privacy, and to Stittch tracking
              // the opportunities they post and the decisions made on them.
              poster_consent_accepted: !!posterAppDraft.consent,
              poster_consent_at: posterAppDraft.consent ? new Date().toISOString() : (currentUserPosterConsentAt || null),
            };
            let { error } = await sb.from(PROFILES_TABLE).upsert(posterRow, { onConflict: 'user_id' });
            // poster_email is a newer column: if the database hasn't been updated yet, retry without
            // it
            if (error && /poster_email/i.test(error.message || '')) {
              delete posterRow.poster_email;
              ({ error } = await sb.from(PROFILES_TABLE).upsert(posterRow, { onConflict: 'user_id' }));
            }
            if (error) {
              console.warn('Poster application did not save:', error);
              if (/poster_blocked/i.test((error.message || '') + (error.details || '') + (error.hint || ''))) {
                posterSubmitBlockedMessage = 'These details can’t be used to apply. The account, business or ID has been permanently blocked from posting.';
              }
              return false;
            }
            currentUserPosterStatus = posterStatus;
            currentUserPosterIntent = intent;
            currentUserPosterRole = posterAppDraft.role || '';
            currentUserPosterBusinessName = (posterAppDraft.businessName || '').trim();
            currentUserPosterBusinessInfo = (posterAppDraft.businessInfo || '').trim();
            currentUserPosterBusinessEstablished = posterAppDraft.businessEstablished || '';
            currentUserPosterBusinessCategory = posterAppDraft.businessCategory || '';
            currentUserPosterBusinessWebsite = (posterAppDraft.businessWebsite || '').trim();
            currentUserPosterBusinessDocumentUrl = businessDocumentUrl;
            currentUserPosterIdDocumentUrl = idDocumentUrl;
            currentUserPosterIdDocumentBackUrl = idDocumentBackUrl;
            currentUserPosterProofOfResidenceUrl = proofOfResidenceUrl;
            currentUserPosterIdType = (posterAppDraft.idType || currentUserPosterIdType || '').trim();
            currentUserPosterIdCountry = (posterAppDraft.idCountry || currentUserPosterIdCountry || '').trim().toUpperCase();
            currentUserPosterSelfieUrl = selfieUrl;
            currentUserPosterIdVerificationStatus = 'not_started';
            currentUserPosterSelfieVerificationStatus = 'not_started';
            if (posterAppDraft.consent) {
              currentUserPosterConsentAccepted = true;
              currentUserPosterConsentAt = new Date().toISOString();
            }
            const alsoPaid = posterStatus === 'pending' && !!posterAppDraft.sellPaid;
            if (alsoPaid) await savePaidSellerAnswers(sb, user);
            if (posterStatus === 'pending') {
              notifyAllAdminsRemote({
                type: 'poster_application',
                title: 'New poster application',
                message: `${(typeof profileData !== 'undefined' && profileData.name) || 'A user'} wants to post opportunities on Career Space${alsoPaid ? ' and sell paid courses and meetings' : ''}.${(posterAppDraft.interests && posterAppDraft.interests.length) ? ' Picked: ' + posterAppDraft.interests.join(', ') + '.' : ''} Review it on the Admin Dashboard.`,
              });
            }
            // One Smile ID job checks the ID and the live selfie together (see verify-poster-selfie).
            // When both come back verified, smile-id-callback approves the poster without an admin.
            // Automatic Smile ID checks are switched off: every application waits for an admin to review the uploads.
            // Make sure this account's name/username/photo are in PUBLIC_PROFILES_TABLE before an
            // admin looks at the application
            if (typeof syncPublicProfile === 'function') { try { await syncPublicProfile(); } catch (e) {} }
            return true;
          } catch (e) { console.warn('Poster application threw an error:', e); return false; }
          finally { posterAppSubmitInFlight = false; }
        }

        // Reached only from an explicit "I want to post" action (the Career Space menu's "Apply to
        // post" item, or trying to post without permission)
        function openPosterApplicationForm(){
          const kept = window.__posterAppKept; window.__posterAppKept = null;
          if (kept && kept.draft) { posterAppDraft = kept.draft; posterAppStageIdx = kept.idx || 0; openOverlay('posterApplication'); return; }
          resetPosterAppDraft();
          posterAppDraft.intent = 'post';
          posterAppStageIdx = 0;
          openOverlay('posterApplication');
        }

        // Reached from "Add course & paid classes" in the Career Space menu, which only shows once
        // someone has applied to post (pending or approved) without ticking the paid-courses box
        function openPaidSellerApplicationForm(){
          if (isCurrentUserAdmin()) { openAppAlertModal('Admins can already create paid courses.'); return; }
          if (currentUserPaidSellerRequested) { openAppAlertModal(`Your request to sell paid courses is with an admin -- you'll hear back within ${PAID_SELLER_APPROVAL_HOURS} hours.`); return; }
          resetPosterAppDraft();
          posterAppDraft.intent = 'post';
          posterAppDraft.sellPaid = true;
          posterAppDraft.paidOnly = true;
          posterAppStageIdx = 0;
          openOverlay('posterApplication');
        }

        const POSTER_ROLE_OPTIONS = [
          ['student', 'Student', 'graduateOutline'],
          ['entrepreneur', 'Entrepreneur', 'rocketOutline'],
          ['employee', 'Employee', 'briefcaseOutline'],
          ['freelancer', 'Freelancer', 'laptopOutline'],
          ['educator', 'Educator / Tutor', 'bookOutline'],
          ['creator', 'Content creator', 'filmOutline'],
          ['organization', 'Organization / NGO', 'buildingOutline'],
          ['other', 'Other', 'dotsCircleOutline'],
        ];

        const POSTER_CATEGORY_OPTIONS = [
          ['retail', 'Retail & Commerce', 'cartOutline'],
          ['tech', 'Tech & Software', 'codeOutline'],
          ['food', 'Food & Beverage', 'foodOutline'],
          ['education', 'Education & Tutoring', 'graduateOutline'],
          ['creative', 'Creative & Design', 'brushOutline'],
          ['services', 'Professional Services', 'briefcaseOutline'],
          ['fashion', 'Fashion & Beauty', 'shirtOutline'],
          ['health', 'Health & Wellness', 'heartPulseOutline'],
          ['finance', 'Finance & Fintech', 'moneyOutline'],
          ['media', 'Media & Entertainment', 'filmOutline'],
          ['agriculture', 'Agriculture', 'leafOutline'],
          ['realestate', 'Real Estate', 'homeKeyOutline'],
          ['logistics', 'Logistics & Transport', 'truckOutline'],
          ['nonprofit', 'Non-profit & Community', 'users'],
          ['other', 'Other', 'dotsCircleOutline'],
        ];

        // One look for every single-choice pill in onboarding and "Apply to post": white pill,
        // soft shadow, optional icon, blue outline when selected (.auth-intent-chip).
        function stitchChipRowHTML(options, isOn, onclickFn, noIcons){
          return `<div class="auth-intent-row">${options.map(([key, label, icon]) => `
            <button type="button" aria-pressed="${isOn(key)}" onclick="${onclickFn}('${key}')" class="auth-intent-chip ${isOn(key) ? 'on' : ''}">${icon && !noIcons ? Icon(icon, 'w-4 h-4') : ''}<span>${label}</span></button>`).join('')}
          </div>`;
        }

        // ---- In-app "Apply to post": one question per page ----
        const PAID_SELLER_SHARE_PCT = 20;          // Stittch's share of every sale
        // Withdrawal schedule (the database enforces it
        const PAID_SELLER_FIRST_WAIT_DAYS = 14;
        const PAID_SELLER_GAP_DAYS = [7, 7];
        const PAID_SELLER_GAP_DAYS_AFTER = 2;
        const PAID_SELLER_SCHEDULE_TEXT = `Your first withdrawal opens ${PAID_SELLER_FIRST_WAIT_DAYS} days after your first sale. The next two are ${PAID_SELLER_GAP_DAYS[0]} days apart, and after that you can withdraw every ${PAID_SELLER_GAP_DAYS_AFTER} days.`;
        const PAID_SELLER_MIN_WITHDRAWAL = 'GH₵50';
        const PAID_SELLER_APPROVAL_HOURS = 72;     // withdrawals are approved within this
        const PAID_SELLER_MIN_AGE = 18;
        const PAID_SELLER_MIN_ADDRESS_CHARS = 10;
        const PAID_SELLER_MIN_PLAN_WORDS = 15;
        // The paid-seller questions, in order
        const PAID_SELLER_STAGES = ['paidtype', 'paidplan', 'paidprice', 'paidpay', 'paidpayout', 'paidconfirm'];
        const PAID_TYPE_OPTIONS = [['courses', 'Paid courses', 'money'], ['meetings', 'Paid live meetings', 'video'], ['both', 'Both', 'grid']];
        const PAID_PRICE_OPTIONS = [['under50', 'Under GH₵50', 'tagOutline'], ['50-200', 'GH₵50 – 200', 'tagOutline'], ['200-500', 'GH₵200 – 500', 'tagOutline'], ['500plus', 'GH₵500+', 'tagOutline'], ['unsure', 'Not sure yet', 'helpCircleOutline']];
        const PAID_PAYOUT_OPTIONS = [['momo', 'Mobile money', 'phoneMoneyOutline'], ['bank', 'Bank account', 'bankOutline']];
        function paidOptionLabel(list, key){ const hit = list.find(([k]) => k === key); return hit ? hit[1] : ''; }
        // Works in both flows: sign-up (auth panel visible) and the in-app overlay.
        function posterAppIsAuthFlow(){
          const p = document.getElementById('auth-panel-poster-app');
          return !!(p && p.classList.contains('active'));
        }
        function posterAppRerender(){
          if (posterAppIsAuthFlow() && typeof authRenderPosterAppStage === 'function') authRenderPosterAppStage();
          else posterAppRenderStage();
        }
        function setPosterAppPaidChoice(field, value){
          posterAppDraft[field] = value;
          posterAppRerender();
          const err = document.getElementById('poster-app-stage-error'); if (err) err.style.display = 'none';
          const authErr = document.getElementById('auth-poster-app-error'); if (authErr) authErr.classList.remove('show');
        }
        let currentUserPaidSellerRequested = false; // set after a successful submit this session

        // What the person wants to post, one list for opportunities and for courses / paid spaces
        const POSTER_PLAN_GROUPS = [
          { title: 'Opportunities', items: [['jobs','Jobs','briefcase'],['internships','Internships','graduateOutline'],['scholarships','Scholarships','trophy'],['parttime','Part-time','clock'],['others','Others','plus']] },
          { title: 'Courses and live classes', items: [['freecourses','Free courses','book'],['paidcourses','Paid courses','tagOutline'],['paidclasses','Paid live classes','users'],['paidmeetings','Paid meetings','video'],['paidsessions','1:1 sessions','search']] }
        ];
        const POSTER_PLAN_PAID_KEYS = ['paidcourses','paidclasses','paidmeetings','paidsessions'];
        function posterPlanLabel(key){
          for (const g of POSTER_PLAN_GROUPS) { const hit = g.items.find(i => i[0] === key); if (hit) return hit[1]; }
          return key;
        }
        function posterAppApplyPlan(){
          const d = posterAppDraft;
          const picks = new Set(d.postPicks || []);
          d.interests = Array.from(picks);
          d.sellPaid = POSTER_PLAN_PAID_KEYS.some(k => picks.has(k));
          if (d.sellPaid) {
            const course = picks.has('paidcourses');
            const live = picks.has('paidclasses') || picks.has('paidmeetings') || picks.has('paidsessions');
            d.paidType = course && live ? 'both' : (course ? 'courses' : 'meetings');
          } else d.paidType = '';
        }
        function togglePosterAppPlan(key){
          const d = posterAppDraft;
          const i = (d.postPicks || []).indexOf(key);
          if (i === -1) d.postPicks.push(key); else d.postPicks.splice(i, 1);
          posterAppApplyPlan();
          posterAppRerender(); // paid questions appear or disappear
          const err = document.getElementById('poster-app-stage-error'); if (err) err.style.display = 'none';
        }
        function posterAppPaidOnlyApproved(){
          return !!(posterAppDraft.paidOnly && (isCurrentUserAdmin() || currentUserPosterStatus === 'approved' || currentUserPosterStatus === 'pending'));
        }
        // The page list follows the answers so far. Paid pages only show if they'll sell,
        // and an approved poster applying for paid selling skips the documents.
        function posterAppStages(){
          const d = posterAppDraft;
          const paid = PAID_SELLER_STAGES;
          if (posterAppPaidOnlyApproved()) return paid;
          const list = ['plan', 'role', 'bizname', 'bizestablished', 'bizcategory', 'bizwebsite', 'bizdesc'];
          if (d.sellPaid) list.push(...paid.filter(st => st !== 'paidtype'));
          list.push('bizdoc', 'iddoc', 'consent');
          return list;
        }
        let posterAppStageIdx = 0; // in the in-app form this is the PAGE index (see posterAppPages)
        // The in-app form groups questions into pages: welcome, about you, business, paid selling,
        // verify, review. The sign-up flow in games.js still goes one question at a time.
        function posterAppPages(){
          const d = posterAppDraft;
          if (posterAppPaidOnlyApproved()) return PAID_SELLER_STAGES.map(st => ({ id: st, stages: [st] }));
          const pages = [
            { id: 'welcome', stages: [] },
            { id: 'plan', kicker: 'Your plan', stages: ['plan'] },
            { id: 'about', kicker: 'About you', stages: ['role'] },
            { id: 'business', kicker: 'Your business', title: 'Tell us about it', sub: 'A few details about what you do.', stages: ['bizname', 'bizestablished', 'bizcategory', 'bizwebsite', 'bizdesc'] },
          ];
          if (d.sellPaid) PAID_SELLER_STAGES.filter(st => st !== 'paidtype').forEach(st => pages.push({ id: st, kicker: 'Paid selling', stages: [st] }));
          pages.push({ id: 'verify', kicker: 'Verify', title: "Prove it's really you", sub: 'Two quick uploads. An admin reviews them before you are approved.', stages: ['bizdoc', 'iddoc'] });
          pages.push({ id: 'review', kicker: 'Review', title: 'Looks good?', sub: 'Check your details, then agree and send.', stages: ['consent'] });
          return pages;
        }
        function posterAppCurrentPage(){
          const pages = posterAppPages();
          return pages[Math.min(Math.max(posterAppStageIdx, 0), pages.length - 1)];
        }
        function posterAppPageReady(page){
          return page.stages.every(st => st === 'bizwebsite' || posterAppStageReady(st));
        }
        function posterAppGoToPage(id){
          const i = posterAppPages().findIndex(pg => pg.id === id);
          if (i >= 0) { posterAppStageIdx = i; posterAppRenderStage(); }
        }
        function posterAppHeaderTitle(){
          return posterAppPaidOnlyApproved() ? 'Paid courses' : 'Apply to post';
        }
        function setPosterAppSellPaid(checked){
          posterAppDraft.sellPaid = !!checked;
          posterAppRerender(); // the number of pages (and the progress bar) just changed
        }
        function setPosterAppAge(checked){
          posterAppDraft.ageConfirmed = !!checked;
          posterAppSyncNext();
          const err = document.getElementById('poster-app-stage-error'); if (err) err.style.display = 'none';
          const authErr = document.getElementById('auth-poster-app-error'); if (authErr) authErr.classList.remove('show');
        }
        function setPosterAppPaidAck(checked){
          posterAppDraft.paidTermsAck = !!checked;
          posterAppSyncNext();
          const err = document.getElementById('poster-app-stage-error'); if (err) err.style.display = 'none';
          const authErr = document.getElementById('auth-poster-app-error'); if (authErr) authErr.classList.remove('show');
        }

        // Minimum words required in the "In your own words" business description
        const POSTER_APP_BIZDESC_MIN_WORDS = 50;
        function posterAppWordCount(text){
          return ((text || '').trim().match(/\S+/g) || []).length;
        }
        function posterAppBizdescError(){
          const wc = posterAppWordCount(posterAppDraft.businessInfo);
          if (wc < POSTER_APP_BIZDESC_MIN_WORDS) return `Please write at least ${POSTER_APP_BIZDESC_MIN_WORDS} words about your business (currently ${wc}).`;
          return null;
        }

        function posterAppStageTitle(stage){
          if (stage === 'plan') return 'What do you want to post?';
          if (stage === 'role') return 'Nice to meet you';
          if (stage === 'bizname') return "What's it called?";
          if (stage === 'bizestablished') return 'A little history';
          if (stage === 'bizcategory') return 'Pick your lane';
          if (stage === 'bizwebsite') return 'Got a link?';
          if (stage === 'bizdesc') return 'In your own words';
          if (stage === 'bizdoc') return 'Paperwork, but quick';
          if (stage === 'iddoc') return 'Almost there';
          if (stage === 'selfie') return 'Last one, promise';
          if (stage === 'paidchoice') return 'One more thing';
          if (stage === 'paidtype') return 'What will you sell?';
          if (stage === 'paidplan') return 'Tell us more';
          if (stage === 'paidprice') return 'Pricing';
          if (stage === 'paidpay') return 'How you get paid';
          if (stage === 'paidpayout') return 'Where should it go?';
          if (stage === 'paidconfirm') return 'Before you continue';
          return 'Before you submit';
        }
        function posterAppStageSub(stage){
          if (stage === 'plan') return 'Pick everything that applies. You can add more later.';
          if (stage === 'role') return 'Which best describes you?';
          if (stage === 'bizname') return "What's your business called?";
          if (stage === 'bizestablished') return 'When was it established?';
          if (stage === 'bizcategory') return 'What category fits best?';
          if (stage === 'bizwebsite') return 'Website or social link (optional)';
          if (stage === 'bizdesc') return 'Describe it in a few words';
          if (stage === 'bizdoc') return 'Anything that proves your business is real, required';
          if (stage === 'iddoc') return 'Submit a government-issued ID from any country';
          if (stage === 'selfie') return "A quick live selfie so we can confirm it's really you";
          if (stage === 'paidchoice') return 'Will you also be posting paid courses and paid meetings?';
          if (stage === 'paidtype') return 'Are you selling courses, live meetings, or both?';
          if (stage === 'paidplan') return 'Tell us exactly what you will post';
          if (stage === 'paidprice') return 'Roughly what will most of your listings cost?';
          if (stage === 'paidpay') return 'Payment plan and withdrawals';
          if (stage === 'paidpayout') return 'How would you like to be paid out?';
          if (stage === 'paidconfirm') return 'Confirm your age and our rules';
          return 'Please review and confirm';
        }
        // Smaller helper line under the question, where the old one-page form had one.
        function posterAppStageHint(stage){
          if (stage === 'bizdesc') return `This goes straight to an admin's review queue -- at least ${POSTER_APP_BIZDESC_MIN_WORDS} words, required.`;
          if (stage === 'bizdoc') return 'Helps admins verify faster -- a registration certificate, permit, receipt, or anything else that shows your business is real.';
          if (stage === 'iddoc') return "National ID, passport, driver's license, etc. -- any country.";
          if (stage === 'selfie') return "We automatically check that this is a live photo and that it matches your ID -- an admin still reviews everything.";
          if (stage === 'paidchoice') return 'Tick the box if yes. If not, you can apply later from \"Sell courses\" in the Career Space menu.';
          if (stage === 'paidplan') return `What topics will you teach, who is it for, and what will students walk away with? At least ${PAID_SELLER_MIN_PLAN_WORDS} words.`;
          if (stage === 'paidprice') return 'Just a ballpark -- you set the real price on each course, and you can change it later.';
          if (stage === 'paidpayout') return "You'll add the actual mobile money number or bank details later, when you make your first withdrawal. Nothing to enter now.";
          return '';
        }

        function posterAppStageHTML(stage){
          const d = posterAppDraft;
          const enterNext = `onkeydown="if(event.key==='Enter'){event.preventDefault();posterAppNext();}"`;
          const fieldCls = 'w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none';
          const skipLink = `<a href="#" onclick="posterAppNext(); return false;" style="font-size:12px;color:#9ca3af;display:block;margin-top:10px;">Skip for now</a>`;
          if (stage === 'plan') {
            return POSTER_PLAN_GROUPS.map(g => `<div class="pa-lab" style="margin-top:14px;">${g.title}</div>` + stitchChipRowHTML(g.items, k => (d.postPicks || []).includes(k), 'togglePosterAppPlan')).join('') + '<div class="pa-hint" style="margin-top:16px;">Paid options add a few questions about pricing and payouts.</div>';
          }
          if (stage === 'role') {
            return stitchChipRowHTML(POSTER_ROLE_OPTIONS, k => d.role===k, 'setPosterAppRole');
          }
          if (stage === 'bizname') {
            return `<input type="text" id="poster-app-input" autocomplete="off" ${enterNext} oninput="updatePosterAppField('businessName', this.value); const e=document.getElementById('poster-app-stage-error'); if(e) e.style.display='none';" placeholder="e.g. Acme Design Studio" value="${escapeHtml(d.businessName || '')}" class="${fieldCls}">`;
          }
          if (stage === 'bizestablished') {
            return posterAppEstablishedInputHTML('poster-app-input', 'posterAppNext()');
          }
          if (stage === 'bizcategory') {
            return stitchChipRowHTML(POSTER_CATEGORY_OPTIONS, k => d.businessCategory===k, 'setPosterAppCategory', true);
          }
          if (stage === 'bizwebsite') {
            return `
              <input type="url" id="poster-app-input" autocomplete="off" ${enterNext} oninput="updatePosterAppField('businessWebsite', this.value)" placeholder="e.g. yourbusiness.com" value="${escapeHtml(d.businessWebsite || '')}" class="${fieldCls}">
              ${skipLink}`;
          }
          if (stage === 'bizdesc') {
            const wc = posterAppWordCount(d.businessInfo);
            const counterColor = wc >= POSTER_APP_BIZDESC_MIN_WORDS ? '#16a34a' : '#e11d48';
            return `
              <textarea id="poster-app-input" autocomplete="off" maxlength="3000" oninput="updatePosterAppField('businessInfo', this.value); const n=posterAppWordCount(this.value); const c=document.getElementById('poster-app-bizdesc-counter'); if(c){ c.textContent = n + '/${POSTER_APP_BIZDESC_MIN_WORDS} words minimum'; c.style.color = n>=${POSTER_APP_BIZDESC_MIN_WORDS} ? '#16a34a' : '#e11d48'; } const e=document.getElementById('poster-app-stage-error'); if(e) e.style.display='none';" placeholder="Describe your business and what you'll be posting -- at least ${POSTER_APP_BIZDESC_MIN_WORDS} words." rows="6" class="${fieldCls} resize-none">${escapeHtml(d.businessInfo || '')}</textarea>
              <div id="poster-app-bizdesc-counter" class="text-right" style="font-size:11px;margin-top:4px;color:${counterColor};">${wc}/${POSTER_APP_BIZDESC_MIN_WORDS} words minimum</div>`;
          }
          if (stage === 'bizdoc') {
            return `
              <input type="file" accept="image/*,.pdf" id="poster-app-bizdoc-file-input" class="hidden" onchange="posterAppHandleBizDocSelected(this)">
              <button type="button" onclick="document.getElementById('poster-app-bizdoc-file-input').click()" class="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold" style="background:#fff;color:#1e90ff;border:1.5px dashed #b9d4f7;border-radius:22px;min-height:64px;">
                ${Icon('upload','w-4 h-4')}
                <span id="poster-app-bizdoc-label">${escapeHtml(d.businessDocumentName || (currentUserPosterBusinessDocumentUrl ? 'Document on file -- tap to replace' : 'Upload a document'))}</span>
              </button>
              <div class="text-[11px] text-gray-400 mt-2">A registration certificate, permit, receipt, invoice, or anything else that shows your business is real -- required.</div>`;
          }
          if (stage === 'iddoc') {
            // Country is free text
            return `
            <label class="pa-lab">Country that issued your ID</label>
            <input type="text" id="poster-app-idcountry-input" maxlength="2" autocapitalize="characters" oninput="this.value=this.value.toUpperCase(); updatePosterAppField('idCountry', this.value)" placeholder="e.g. GH, NG, US" value="${escapeHtml(d.idCountry || '')}" class="w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none mb-3">
            <label class="pa-lab">Document type</label>
            <select id="poster-app-idtype-input" onchange="updatePosterAppField('idType', this.value)" class="w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none mb-3">
              ${POSTER_ID_TYPE_OPTIONS.map(t => `<option value="${escapeHtml(t)}" ${d.idType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
            ${posterAppUploadTileHTML({ label: 'Front Side', inputId: 'poster-app-iddoc-front-input', onSelect: 'posterAppHandleIdFrontSelected', onRemove: 'posterAppRemoveIdFront', file: d.idDocumentFile, previewUrl: d.idDocumentFrontPreviewUrl, existingUrl: currentUserPosterIdDocumentUrl })}
            ${posterAppUploadTileHTML({ label: 'Back Side', inputId: 'poster-app-iddoc-back-input', onSelect: 'posterAppHandleIdBackSelected', onRemove: 'posterAppRemoveIdBack', file: d.idDocumentBackFile, previewUrl: d.idDocumentBackPreviewUrl, existingUrl: currentUserPosterIdDocumentBackUrl, hint: 'Skip if your document type has no back, e.g. a passport.' })}
            <div class="text-[11px] text-gray-400 mb-4">We run an automated document check, then a human on our team reviews it before you're approved.</div>
            ${posterAppUploadTileHTML({ label: 'Proof of Residence (optional)', inputId: 'poster-app-proof-input', onSelect: 'posterAppHandleProofOfResidenceSelected', onRemove: 'posterAppRemoveProofOfResidence', file: d.proofOfResidenceFile, previewUrl: d.proofOfResidencePreviewUrl, existingUrl: currentUserPosterProofOfResidenceUrl, hint: 'A utility bill, bank statement, or tenancy agreement can help speed up review.' })}`;
          }
          if (stage === 'selfie') {
            // Automated liveness + face-match, via Smile ID -- see verifyPosterSelfieRemote
            return `
            ${posterAppUploadTileHTML({ label: 'Selfie', inputId: 'poster-app-selfie-input', onSelect: 'posterAppHandleSelfieSelected', onRemove: 'posterAppRemoveSelfie', file: d.selfieFile, previewUrl: d.selfiePreviewUrl, existingUrl: currentUserPosterSelfieUrl, accept: 'image/*', capture: 'user', live: true, hint: 'Face the camera in good light, with your whole face visible and no sunglasses or hats.' })}
            <div class="text-[11px] text-gray-400 mt-1">This is only used to confirm it's really you -- we automatically check that it's a live photo and that it matches the ID you just submitted.</div>`;
          }
          if (stage === 'paidchoice') {
            return `
              <label for="poster-app-sellpaid-checkbox" style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;padding:6px 2px;">
                <input type="checkbox" id="poster-app-sellpaid-checkbox" ${d.sellPaid ? 'checked' : ''} onchange="setPosterAppSellPaid(this.checked)" style="margin-top:2px;width:18px;height:18px;flex-shrink:0;accent-color:${NAVY};">
                <span style="font-size:13px;line-height:1.55;color:#4b5563;">Yes, I'll also be posting <b>paid courses</b> and <b>paid meetings</b> on Stittch.</span>
              </label>
              <div class="text-[11px] text-gray-400 mt-3">Leave it unticked if you only want to post opportunities. Ticking it adds a few questions about payments before you send your documents.</div>`;
          }
          const paidChips = (field, options) => stitchChipRowHTML(options, k => d[field]===k, `setPosterAppPaidChoice.bind(null,'${field}')`);
          if (stage === 'paidtype') return paidChips('paidType', PAID_TYPE_OPTIONS, 'grid-cols-1');
          if (stage === 'paidprice') return paidChips('paidPrice', PAID_PRICE_OPTIONS, 'grid-cols-2');
          if (stage === 'paidpayout') return paidChips('paidPayout', PAID_PAYOUT_OPTIONS, 'grid-cols-2');
          if (stage === 'paidplan') {
            const wc = posterAppWordCount(d.paidPlan);
            const ok = wc >= PAID_SELLER_MIN_PLAN_WORDS;
            return `
              <textarea id="poster-app-input" autocomplete="off" maxlength="3000" rows="6" oninput="updatePosterAppField('paidPlan', this.value); const n=posterAppWordCount(this.value); const c=document.getElementById('poster-app-paidplan-counter'); if(c){ c.textContent = n + '/${PAID_SELLER_MIN_PLAN_WORDS} words minimum'; c.style.color = n>=${PAID_SELLER_MIN_PLAN_WORDS} ? '#16a34a' : '#e11d48'; } const e=document.getElementById('poster-app-stage-error'); if(e) e.style.display='none';" placeholder="e.g. A 6-week paid Excel course for students, plus weekly paid live meetings on budgeting. Courses GH₵150, meetings GH₵30." class="${fieldCls} resize-none">${escapeHtml(d.paidPlan || '')}</textarea>
              <div id="poster-app-paidplan-counter" class="text-right" style="font-size:11px;margin-top:4px;color:${ok ? '#16a34a' : '#e11d48'};">${wc}/${PAID_SELLER_MIN_PLAN_WORDS} words minimum</div>`;
          }
          if (stage === 'paidpay') {
            const row = (t) => `<li style="display:flex;"><span>${t}</span></li>`;
            return `
              <div style="padding:4px 2px;">
                <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;font-size:13px;line-height:1.55;color:#4b5563;">
                  ${row(`Stittch keeps <b>${PAID_SELLER_SHARE_PCT}%</b> of every sale. You keep <b>${100 - PAID_SELLER_SHARE_PCT}%</b>. On a GH₵100 sale, that's GH₵${100 - PAID_SELLER_SHARE_PCT} for you.`)}
                  ${row(`Students pay online. Your earnings go into your Stittch wallet. ${PAID_SELLER_SCHEDULE_TEXT}`)}
                  ${row(`The minimum withdrawal is <b>${PAID_SELLER_MIN_WITHDRAWAL}</b>.`)}
                  ${row(`Withdrawals are reviewed and <b>approved within ${PAID_SELLER_APPROVAL_HOURS} hours</b>, then sent to your mobile money or bank account.`)}
                  ${row(`If a course is reported, Stittch can pause it and hold payouts while we look into it.`)}
                </ul>
              </div>`;
          }
          if (stage === 'paidconfirm') {
            const box = (id, checked, fn, text) => `
              <label for="${id}" style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;padding:6px 2px;margin-bottom:10px;">
                <input type="checkbox" id="${id}" ${checked ? 'checked' : ''} onchange="${fn}(this.checked)" style="margin-top:2px;width:18px;height:18px;flex-shrink:0;accent-color:${NAVY};">
                <span style="font-size:13px;line-height:1.55;color:#4b5563;">${text}</span>
              </label>`;
            return `
              ${box('poster-app-age-checkbox', d.ageConfirmed, 'setPosterAppAge', `I confirm that I am <b>${PAID_SELLER_MIN_AGE} years old or older</b>.`)}
              <div style="background:#fff1f2;border:1px solid #fecdd3;color:#be123c;border-radius:16px;padding:12px 14px;font-size:12.5px;line-height:1.55;margin-bottom:12px;">
                Any action that goes against the Stittch Terms or acceptable use can lead to a <b>permanent ban</b> on your account, along with some security restrictions.
              </div>
              ${box('poster-app-paidack-checkbox', d.paidTermsAck, 'setPosterAppPaidAck', `I understand this, and I agree to the <a href="#" onclick="${posterAppIsAuthFlow() ? 'authShowTerms(true)' : `openOverlay('termsOfService')`}; return false;" style="color:${ROYAL};font-weight:600;">Terms of Service</a> for selling paid courses and meetings.`)}`;
          }
          // stage === 'consent'
          return posterAppConsentHTML('poster-app-consent-checkbox', 'setPosterAppConsent(this.checked)', "openOverlay('termsOfService')", "openOverlay('privacyPolicy')");
        }

        // Shared by the in-app "Apply to post" form and onboarding in games.js. The app links to the
        // Terms/Privacy overlays, onboarding links to the pre-login modals.
        function posterAppConsentHTML(checkboxId, onChangeExpr, termsOnClick, privacyOnClick){
          const d = posterAppDraft;
          return `
            <label for="${checkboxId}" style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;padding:6px 2px;">
              <input type="checkbox" id="${checkboxId}" ${d.consent ? 'checked' : ''} onchange="${onChangeExpr}" style="margin-top:2px;width:18px;height:18px;flex-shrink:0;accent-color:${NAVY};">
              <span style="font-size:13px;line-height:1.55;color:#4b5563;">
                I agree to the <a href="#" onclick="${termsOnClick}; return false;" style="color:${ROYAL};font-weight:600;">Terms of Service</a> and <a href="#" onclick="${privacyOnClick}; return false;" style="color:${ROYAL};font-weight:600;">Privacy Policy</a>, and I consent to Stittch tracking the opportunities I post and the decisions admins make on my application and posts (approvals, denials, and removals), so we can review applications and keep Career Space safe.
              </span>
            </label>`;
        }

        // Just the current question's input
        function posterApplicationFormHTML(){
          const page = posterAppCurrentPage();
          if (page.id === 'welcome') return posterAppWelcomeHTML();
          const multi = page.stages.length > 1;
          const LABELS = { bizname: 'Business name', bizestablished: 'Established', bizcategory: 'Category', bizwebsite: 'Website or social link (optional)', bizdesc: 'In your own words', bizdoc: 'Business document' };
          const body = page.stages.map(st => {
            let html = posterAppStageHTML(st);
            if (multi) {
              html = html.replace(/id="poster-app-input"/g, `id="poster-app-input-${st}"`)
                .replace(/onkeydown="if\(event\.key==='Enter'\)\{event\.preventDefault\(\);posterAppNext\(\);\}"/g, '')
                .replace(/<a href="#" onclick="posterAppNext\(\); return false;"[^>]*>Skip for now<\/a>/g, '');
            }
            const hint = (multi && page.id === 'business') ? posterAppStageHint(st) : '';
            return `<div class="pa-field">${multi && LABELS[st] ? `<div class="pa-lab">${LABELS[st]}</div>` : ''}${html}${hint ? `<div class="pa-hint">${hint}</div>` : ''}</div>`;
          }).join('');
          const summary = page.id === 'review' ? posterAppSummaryHTML() : '';
          return `<div id="poster-app-form" style="margin-top:18px;">${summary}${body}</div>`;
        }

        function posterAppShowStageError(msg){
          const el = document.getElementById('poster-app-stage-error');
          if (!el) return;
          el.textContent = msg;
          el.style.display = 'block';
        }

        // Re-renders the whole overlay for the current stage (new title, progress and input).
        function posterAppRenderStage(){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          ov.innerHTML = posterApplicationOverlayHTML();
          const scroller = document.getElementById('poster-app-stage-scroll');
          if (scroller) scroller.scrollTop = 0;
          // Text-entry questions pop the keyboard straight away, same as onboarding.
          const input = document.getElementById('poster-app-input');
          if (input) setTimeout(() => { try { input.focus(); } catch (e) {} }, 60);
        }

        // Per-question checks
        function posterAppStageError(stage){
          if (stage === 'plan' && !(posterAppDraft.postPicks || []).length) return 'Pick at least one thing you want to post.';
          if (stage === 'bizname' && !(posterAppDraft.businessName || '').trim()) return "Let us know what your business is called.";
          if (stage === 'bizestablished') return posterAppEstablishedError();
          if (stage === 'bizdesc') return posterAppBizdescError();
          if (stage === 'bizdoc' && !posterAppDraft.businessDocumentFile && !currentUserPosterBusinessDocumentUrl) return "Please upload something that proves your business is real to apply.";
          if (stage === 'iddoc') {
            if (!posterAppDraft.idDocumentFile && !currentUserPosterIdDocumentUrl) return "Please submit an ID to apply.";
            if (!(posterAppDraft.idCountry || currentUserPosterIdCountry || '').trim()) return "Please tell us which country issued your ID.";
          }
          if (stage === 'consent' && !posterAppDraft.consent) return "Please agree to the Terms of Service and Privacy Policy to continue.";
          if (stage === 'paidtype' && !posterAppDraft.paidType) return "Please pick what you'll be selling.";
          if (stage === 'paidprice' && !posterAppDraft.paidPrice) return "Please pick a rough price range.";
          if (stage === 'paidpayout' && !posterAppDraft.paidPayout) return "Please pick how you'd like to be paid out.";
          if (stage === 'paidplan' && posterAppWordCount(posterAppDraft.paidPlan) < PAID_SELLER_MIN_PLAN_WORDS) return `Please tell us what you'll post in at least ${PAID_SELLER_MIN_PLAN_WORDS} words (currently ${posterAppWordCount(posterAppDraft.paidPlan)}).`;
          if (stage === 'paidconfirm') {
            if (!posterAppDraft.ageConfirmed) return `You need to be ${PAID_SELLER_MIN_AGE} or older to sell paid courses and meetings.`;
            if (!posterAppDraft.paidTermsAck) return 'Please tick the box to confirm you understand the rules.';
          }
          return null;
        }

        // ---- ID document verification ----
        async function posterAppVerifyIdDocument(errorTargetId){
          const file = posterAppDraft.idDocumentFile;
          if (!file) return true; // nothing new selected -- an ID already on file is unaffected
          if (posterAppDraft.idDocumentVerifiedFile === file) return true; // already checked this exact file
          if (!/^image\//.test(file.type || '')) { posterAppDraft.idDocumentVerifiedFile = file; return true; }
          const showErr = (msg) => {
            if (errorTargetId) {
              const el = document.getElementById(errorTargetId);
              if (el) { el.textContent = msg; el.classList.add('show'); el.style.display = 'block'; }
            } else {
              posterAppShowStageError(msg);
            }
          };
          try {
            const base64 = await fileToBase64(file);
            const system = 'You check ID uploads for a student app\'s "apply to post" application. You will be shown ' +
              'exactly one image. Reply with ONLY the single word YES if it clearly shows a real government- or ' +
              'school-issued photo ID document -- a national ID card, passport (photo page), driver\'s license, ' +
              'voter\'s card, student ID, or similar -- the ID itself, front or back, filling a reasonable part of ' +
              'the frame. Reply with ONLY the single word NO for anything else: a selfie or portrait with no ID ' +
              'visible, a random unrelated photo or screenshot, blank/solid-color image, or something too blurry ' +
              'or cropped to make out as an ID. Reply with nothing but that one word.';
            const raw = await callClaude(system, 'Is this image a valid ID document? Answer YES or NO only.', 'materials', [{ mediaType: file.type || 'image/jpeg', data: base64 }]);
            const answer = (raw || '').trim().toUpperCase();
            if (answer.startsWith('YES')) {
              posterAppDraft.idDocumentVerifiedFile = file;
              return true;
            }
            showErr("That doesn't look like a valid ID document. Please upload a clear photo of a government- or school-issued ID.");
            return false;
          } catch (err) {
            console.warn('ID verification check failed, letting it through for admin review:', err);
            posterAppDraft.idDocumentVerifiedFile = file;
            return true;
          }
        }

        async function posterAppNext(){
          if (posterAppSubmitInFlight) return;
          const pageList = posterAppPages();
          const page = posterAppCurrentPage();
          for (const st of page.stages) {
            const err = posterAppStageError(st);
            if (err) { posterAppShowStageError(err); return; }
          }
          if (page.stages.indexOf('iddoc') >= 0) {
            const btn = document.getElementById('poster-app-submit-btn');
            const originalLabel = btn ? btn.textContent : '';
            if (btn) { btn.disabled = true; btn.textContent = 'Checking ID…'; }
            const ok = await posterAppVerifyIdDocument();
            if (btn) { btn.disabled = false; btn.textContent = originalLabel; }
            if (!ok) return;
          }
          if (posterAppStageIdx < pageList.length - 1) {
            posterAppStageIdx++;
            posterAppRenderStage();
            return;
          }
          await submitPosterApplicationOverlay();
        }

        function togglePosterAppMenu(){
          if (document.getElementById('op-menu')) return closeOpMenu();
          const rows = [{ onclick: "closeOpMenu();if(!posterAppDraft.paidOnly){window.__posterAppKept={draft:posterAppDraft,idx:posterAppStageIdx};if(typeof showToast==='function')showToast('Kept. Open Apply to post again to carry on');}posterAppExit()", icon: 'bookmark', label: 'Finish later' }];
          if (posterAppStageIdx > 0) rows.push({ onclick: 'closeOpMenu();posterAppStageIdx=0;posterAppRenderStage()', icon: 'refresh', label: 'Back to the first step' });
          openOpMenu('Apply to post', rows);
        }
        // Header arrow: leaves the whole "Apply to post" form from any question.
        function posterAppExit(){
          if (posterAppSubmitInFlight) return;
          overlayGoBack();
        }

        // "Back" pill: one question back at a time; from the first question, leave the form.
        function posterAppBack(){
          if (posterAppSubmitInFlight) return;
          if (posterAppStageIdx > 0) {
            posterAppStageIdx--;
            posterAppRenderStage();
            return;
          }
          overlayGoBack();
        }

        // Submit handler for the in-app "Apply to post" overlay (skipped-at-signup or reapplying)
        function posterApplicationFormHTML_submitBtnLabel(){
          return currentUserPosterStatus === 'denied' ? 'Reapply' : 'Submit application';
        }

        // Requires the business document and ID for a fresh application
        function paidSellerMissingFieldMessage(){
          const d = posterAppDraft;
          if (!d.paidType) return "Please pick what you'll be selling.";
          if (posterAppWordCount(d.paidPlan) < PAID_SELLER_MIN_PLAN_WORDS) return `Please tell us what you'll post in at least ${PAID_SELLER_MIN_PLAN_WORDS} words.`;
          if (!d.paidPrice) return 'Please pick a rough price range.';
          if (!d.paidPayout) return "Please pick how you'd like to be paid out.";
          if (!d.ageConfirmed) return `You need to be ${PAID_SELLER_MIN_AGE} or older to sell paid courses and meetings.`;
          if (!d.paidTermsAck) return 'Please confirm you understand the rules for selling on Stittch.';
          return null;
        }

        function paidSellerPlanText(d){
          return [
            `Selling: ${paidOptionLabel(PAID_TYPE_OPTIONS, d.paidType) || 'not stated'}`,
            `Typical price: ${paidOptionLabel(PAID_PRICE_OPTIONS, d.paidPrice) || 'not stated'}`,
            `Payout via: ${paidOptionLabel(PAID_PAYOUT_OPTIONS, d.paidPayout) || 'not stated'}`,
            '',
            (d.paidPlan || '').trim(),
          ].join('\n');
        }

        // Saves the paid-seller answers
        async function savePaidSellerAnswers(sb, user){
          const d = posterAppDraft;
          try {
            const { error } = await sb.from(PROFILES_TABLE).update({
              creator_wants_paid: true,
              // Type, price range and payout method ride along inside the plan text so no new database
              // columns are needed
              creator_content_plan: paidSellerPlanText(d),
              creator_age_confirmed: !!d.ageConfirmed,
              creator_terms_ack_at: new Date().toISOString(),
              creator_applied_at: new Date().toISOString(),
            }).eq('user_id', user.id);
            if (error) console.warn('Paid-seller answers not stored yet (columns missing?):', error.message);
          } catch (e) { console.warn('Paid-seller answers not stored:', e); }
          currentUserPaidSellerRequested = true;
        }

        // Already-approved poster asking only for paid selling: never touches poster_status.
        async function submitPaidSellerApplication(){
          if (posterAppSubmitInFlight) return false;
          posterAppSubmitInFlight = true;
          try {
            const sb = getSupabaseClient();
            const user = sb ? await getCachedAuthUser() : null;
            if (!sb || !user) return false;
            await savePaidSellerAnswers(sb, user);
            notifyAllAdminsRemote({
              type: 'paid_seller_application',
              title: 'New paid courses request',
              message: `${(typeof profileData !== 'undefined' && profileData.name) || 'A user'} wants to sell paid courses and meetings. Selling: ${paidOptionLabel(PAID_TYPE_OPTIONS, posterAppDraft.paidType) || 'n/a'}. Plan: ${(posterAppDraft.paidPlan || '').trim().slice(0, 200)}`,
            });
            return true;
          } catch (e) { console.warn('Paid-seller application threw an error:', e); return false; }
          finally { posterAppSubmitInFlight = false; }
        }

        function posterApplicationMissingFieldMessage(){
          if (posterAppPaidOnlyApproved()) return paidSellerMissingFieldMessage();
          if (posterAppDraft.sellPaid && paidSellerMissingFieldMessage()) return paidSellerMissingFieldMessage();
          if (!(posterAppDraft.businessName || '').trim()) return "Let us know what your business is called.";
          if (posterAppEstablishedError()) return posterAppEstablishedError();
          if (posterAppBizdescError()) return posterAppBizdescError();
          if (!posterAppDraft.businessDocumentFile && !currentUserPosterBusinessDocumentUrl) return "Please upload something that proves your business is real to apply.";
          if (!posterAppDraft.idDocumentFile && !currentUserPosterIdDocumentUrl) return "Please submit an ID to apply.";
          if (!(posterAppDraft.idCountry || currentUserPosterIdCountry || '').trim()) return "Please tell us which country issued your ID.";
          if (!posterAppDraft.consent) return "Please agree to the Terms of Service and Privacy Policy to continue.";
          return null;
        }

        async function submitPosterApplicationOverlay(){
          const missing = posterApplicationMissingFieldMessage();
          if (missing) { openAppAlertModal(missing); return; }
          const btn = document.getElementById('poster-app-submit-btn');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; btn.innerHTML = 'Sending…'; }
          const paidOnlyApproved = posterAppPaidOnlyApproved();
          const ok = paidOnlyApproved ? await submitPaidSellerApplication() : await submitPosterApplication();
          if (!ok) {
            openAppAlertModal(posterSubmitBlockedMessage || "Couldn't submit your application. Please check your connection and try again.");
            if (btn) { btn.disabled = false; btn.style.opacity = ''; btn.innerHTML = posterApplicationFormHTML_submitBtnLabel(); }
            return;
          }
          closeOverlay();
          openAppAlertModal(
            paidOnlyApproved
              ? `Thanks! Your request to sell paid courses is with an admin -- you'll receive an update within ${PAID_SELLER_APPROVAL_HOURS} hours.`
              : posterAppDraft.intent === 'post'
                ? "Thanks! Your application is with an admin for review -- you'll receive an update within 72 hours."
                : "You're all set to explore Career Space."
          );
          const menuBtn = document.getElementById('career-dashes-btn');
          if (menuBtn && typeof renderJobMarket === 'function' && document.getElementById('jobs-content')) renderJobMarket();
        }

        function posterApplicationOverlayHTML(){
          const bg = '';
          if (currentUserPosterStatus === 'frozen' || currentUserPosterStatus === 'blocked') {
            const msg = currentUserPosterStatus === 'frozen'
              ? 'Your poster access is frozen. You can’t post or reapply right now. Check your notifications for details.'
              : 'This account, and the business and ID details linked to it, are not eligible to post opportunities on Stittch.';
            return `
              ${bg}
              <div class="flex-1 overflow-y-auto">
              ${overlayHeader('Apply to post', '20px', null, null, {center:true, titleSize:'text-xl', titleClass:'career-flow-title', deskCrumb: [['Jobs', "closeOverlay()"], ['Apply to post']] })}
              <div class="px-5" style="padding-top:18px;padding-bottom:50px;">
                <div class="max-w-2xl mx-auto">
                  <div class="bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl p-3 text-xs">${msg}</div>
                </div>
              </div>
              </div>`;
          }
          // Already submitted and waiting on an admin: nothing to fill in, so just say so.
          if (currentUserPosterStatus === 'pending' && !posterAppPaidOnlyApproved()) {
            return `
              ${bg}
              <div class="flex-1 overflow-y-auto">
              ${overlayHeader('Apply to post', '20px', null, null, {center:true, titleSize:'text-xl', titleClass:'career-flow-title', deskCrumb: [['Jobs', "closeOverlay()"], ['Apply to post']] })}
              <div class="px-5" style="padding-top:18px;padding-bottom:50px;">
                <div class="max-w-2xl mx-auto">
                  <div class="bg-amber-50 border border-amber-100 text-amber-700 rounded-2xl p-3 text-xs">Your application is already awaiting review -- you'll receive an update within 72 hours.</div>
                </div>
              </div>
              </div>`;
          }
          const pages = posterAppPages();
          const idx = Math.min(Math.max(posterAppStageIdx, 0), pages.length - 1);
          const page = pages[idx];
          const isWelcome = page.id === 'welcome';
          const isLast = idx === pages.length - 1;
          const stepPages = pages.filter(pg => pg.id !== 'welcome');
          const stepNo = stepPages.indexOf(page) + 1;
          const stage0 = page.stages[0];
          const title = page.title || (isWelcome ? 'Share your work with Stittch' : posterAppStageTitle(stage0));
          const sub = page.sub || (isWelcome ? 'Short steps. An admin reviews every application, usually within 72 hours.' : posterAppStageSub(stage0));
          const hint = (!isWelcome && page.stages.length === 1 && page.id !== 'review') ? posterAppStageHint(stage0) : '';
          const deniedBanner = (idx <= 1 && currentUserPosterStatus === 'denied') ? `
            <div class="bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl p-3 text-xs mb-5">Your previous application wasn't approved. Feel free to update the details below and reapply.</div>` : '';
          const segs = '';
          const goLabel = isWelcome ? 'Start application' : (isLast ? posterApplicationFormHTML_submitBtnLabel() : 'Continue');
          return `
            ${bg}
            <div id="poster-app-stage-scroll" class="flex-1 overflow-y-auto pa-flow op-newl">
            <div class="pa-sticky">
            ${menuOverlayHeader(posterAppHeaderTitle(), false, 'togglePosterAppMenu', '', { center: true, menuIcon: 'dashesMid', shortDashes: false, backFn: 'posterAppExit', deskCrumb: [['Jobs', "closeOverlay()"], ['Apply to post']] })}
            ${isWelcome ? '' : `<div class="px-5" style="padding-top:4px;padding-bottom:10px;"><div class="max-w-2xl mx-auto op-pg">
              <div class="op-step"><span class="op-pill op-tab on">Step ${stepNo} of ${stepPages.length}</span>${page.kicker ? `<span class="op-sub">${escapeHtml(page.kicker)}</span>` : ''}</div>
              <h2 class="pa-h2">${title}</h2>
              <div class="pa-sub">${sub}</div>
            </div></div>`}
            </div>
            <div class="px-5" style="padding-top:${isWelcome ? '18' : '2'}px;padding-bottom:130px;">
              <div class="max-w-2xl mx-auto">
                ${deniedBanner}
                ${hint ? `<div class="pa-hint">${hint}</div>` : ''}
                ${posterApplicationFormHTML()}
              </div>
            </div>
            </div>
            ${flowFloatBarHTML({
              errorId: 'poster-app-stage-error',
              wrapId: 'poster-app-next-wrap',
              btnId: 'poster-app-submit-btn',
              backOnclick: 'posterAppBack()',
              goOnclick: 'posterAppNext()',
              goLabel,
              ready: posterAppPageReady(page),
            })}`;
        }

        // Welcome page: what to expect, before any question
        function posterAppWelcomeHTML(){
          const steps = [
            ['What to post', 'Jobs, internships, courses'],
            ['You and your business', 'Who you are and what you do'],
            ["Verify it's you", 'Document, ID and a live selfie'],
            ['Review and send', 'Check your details and submit'],
          ];
          const hrs = (typeof PAID_SELLER_APPROVAL_HOURS !== 'undefined') ? PAID_SELLER_APPROVAL_HOURS : 72;
          return `
            <style>
              .pa-w-card{background:#fff;border:1px solid #e9edf2;border-radius:22px;box-shadow:0 4px 16px rgba(11,31,63,.06)}
              .pa-w-h{font-family:'Gendy','Montserrat',sans-serif;font-weight:400;font-size:clamp(12px,3.65vw,20px);line-height:1.2;color:#0f172a;white-space:nowrap;margin:0}
              .pa-w-stack{position:relative;height:178px;margin-top:16px}
              .pa-w-back{position:absolute;left:0;right:0;height:60px;transform-origin:center top}
              .pa-w-main{position:absolute;left:0;right:0;top:44px;height:134px;border-radius:26px;padding:20px 22px;box-shadow:0 14px 30px rgba(11,31,63,.12);corner-shape:squircle}
              .pa-w-kick{font-size:11px;font-weight:800;letter-spacing:.07em;color:#1e90ff}
              .pa-w-title{font-family:'Gendy','Montserrat',sans-serif;font-size:21px;line-height:1.1;color:#0f1f3a;margin-top:6px}
              .pa-w-meta{font-size:12px;color:#6b7a90;margin-top:3px}
              .pa-w-big{font-family:'Gendy','Montserrat',sans-serif;font-size:52px;line-height:.9;color:#1e90ff;text-align:right}
              .pa-w-applied{font-size:11px;font-weight:700;color:#6b7a90;margin-top:2px;text-align:right}
              .pa-w-bar{position:absolute;left:22px;right:22px;bottom:16px;height:6px;border-radius:3px;background:#eaf4ff}
              .pa-w-bar i{display:block;width:62%;height:100%;border-radius:3px;background:#1e90ff}
              .pa-w-stats{display:grid;grid-template-columns:repeat(3,1fr);margin-top:14px}
              .pa-w-stats > div{padding:11px 6px;text-align:center}
              .pa-w-stats > div + div{border-left:1px solid #e9edf2}
              .pa-w-stats b{display:block;font-family:'Gendy','Montserrat',sans-serif;font-weight:400;font-size:15px;color:#111827}
              .pa-w-stats span{display:block;font-size:11.5px;color:#6b7a90;margin-top:1px}
              body.dark-mode .pa-w-card, body.dark-mode .pa-w-main{background:#1e1e1e;border-color:#2b2b2b;box-shadow:none}
              body.dark-mode .pa-w-h, body.dark-mode .pa-w-title, body.dark-mode .pa-w-stats b{color:#f2f2f2}
              body.dark-mode .pa-w-meta, body.dark-mode .pa-w-applied, body.dark-mode .pa-w-stats span{color:#9aa3b2}
              body.dark-mode .pa-w-bar{background:rgba(30,144,255,.18)}
              body.dark-mode .pa-w-stats > div + div{border-left-color:#2b2b2b}
            </style>
            <h2 class="pa-w-h">Your listings, in front of every student on Stittch</h2>
            <div class="pa-w-stack" aria-hidden="true">
              <div class="pa-w-card pa-w-back" style="top:0;transform:scale(.86);opacity:.6;"></div>
              <div class="pa-w-card pa-w-back" style="top:16px;transform:scale(.93);"></div>
              <div class="pa-w-card pa-w-main">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div><div class="pa-w-kick">YOUR LISTING</div><div class="pa-w-title">Data Analyst Intern</div><div class="pa-w-meta">Your business &middot; Hybrid</div></div>
                  <div><div class="pa-w-big">5</div><div class="pa-w-applied">applied</div></div>
                </div>
                <div class="pa-w-bar"><i></i></div>
              </div>
            </div>
            <div class="pa-w-card pa-w-stats">
              <div><b>4 steps</b><span>to finish</span></div>
              <div><b>~5 min</b><span>your time</span></div>
              <div><b>${hrs} hrs</b><span>admin review</span></div>
            </div>
            <div style="margin-top:6px;">
              ${steps.map((st, i) => `
                <div class="pa-step"><span class="pa-stepnum">${i + 1}</span><div><div class="pa-steptitle">${st[0]}</div><div class="pa-stepsub">${st[1]}</div></div></div>`).join('')}
            </div>`;
        }

        // Review page: what you entered, with an Edit link back to the page it came from
        function posterAppSummaryHTML(){
          const d = posterAppDraft;
          const cat = (POSTER_CATEGORY_OPTIONS.find(o => o[0] === d.businessCategory) || [])[1] || '-';
          const has = (f, url) => !!(f || (typeof url !== 'undefined' && url));
          const row = (label, value, page) => `
            <div class="pa-sumrow"><span class="pa-sumlab">${label}</span><span class="pa-sumval">${value}</span><a href="#" onclick="posterAppGoToPage('${page}'); return false;" class="pa-edit">Edit</a></div>`;
          const ok = (v) => v ? '<span style="color:#16a34a;">Uploaded</span>' : '<span style="color:#e11d48;">Missing</span>';
          return `
            <div style="margin-bottom:18px;">
              ${row('Posting', escapeHtml((d.postPicks || []).map(posterPlanLabel).join(', ') || '-'), 'plan')}
              ${row('Business', escapeHtml(d.businessName || '-'), 'business')}
              ${row('Category', escapeHtml(cat), 'business')}
              ${row('Document', ok(has(d.businessDocumentFile, currentUserPosterBusinessDocumentUrl)), 'verify')}
              ${row('ID', ok(has(d.idDocumentFile, currentUserPosterIdDocumentUrl)), 'verify')}
            </div>`;
        }

        // ---- Listing cover images live in Storage, not inside the row ----
        const OPP_COVER_BUCKET = 'opportunity-covers';
        const oppOwners = {}; // listing id -> created_by (from the DB row), filled by loadOpportunitiesRemoteInner
        const oppCoverMigrationTried = {};

        function compressImageDataUrl(src, maxDim, quality){
          return new Promise(function(resolve, reject){
            const img = new Image();
            img.onload = function(){
              try {
                const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
                const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
                const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/jpeg', quality));
              } catch (e) { reject(e); }
            };
            img.onerror = function(){ reject(new Error('Could not read image')); };
            img.src = src;
          });
        }

        function canCurrentUserWriteCoverFor(job, userId){
          if (isCurrentUserAdmin()) return true;
          const owner = oppOwners[job.id] || job.createdByUserId;
          return !owner || owner === userId;
        }

        // Uploads job.coverImage (a data
        async function uploadOpportunityCover(sb, job, userId){
          if (!job || typeof job.coverImage !== 'string' || job.coverImage.indexOf('data:image/') !== 0) return;
          let dataUrl = job.coverImage;
          if (dataUrl.length > 600000 || dataUrl.indexOf('data:image/jpeg') !== 0) {
            dataUrl = await compressImageDataUrl(dataUrl, 1280, 0.82);
          }
          const blob = await (await fetch(dataUrl)).blob();
          const safeId = String(job.id).replace(/[^A-Za-z0-9_-]/g, '');
          const path = userId + '/' + safeId + '.jpg';
          const { error } = await sb.storage.from(OPP_COVER_BUCKET).upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '31536000' });
          if (error) throw error;
          const pub = sb.storage.from(OPP_COVER_BUCKET).getPublicUrl(path);
          job.coverImage = pub.data.publicUrl + '?v=' + Date.now();
        }

        // A copy of the listing that is safe to store on the shared row: no applicant details
        function stripApplicants(job){
          const copy = Object.assign({}, job);
          delete copy.applicants;
          delete copy._coverStripped; // local-only marker, never saved
          return copy;
        }

        // Cache copy: no applicant details, but keep the marker that says "this listing's inline
        // cover was left out", so an edit made before the next fetch can't erase that cover
        function forCache(job){
          const c = stripApplicants(job);
          if (job && job._coverStripped) c._coverStripped = true;
          return c;
        }

        let lastOppSyncError = '';
        async function postOpportunityInsertRemote(job){
          lastOppSyncError = '';
          const sb = getSupabaseClient();
          if (!sb) { lastOppSyncError = 'no connection to the server'; return false; }
          try {
            const { data } = await sb.auth.getUser();
            const user = data && data.user;
            // Only the poster (or an admin) edits a listing row
            const knownOwner = oppOwners[job.id];
            if (user && knownOwner && knownOwner !== user.id && !isCurrentUserAdmin()) return true;
            // The list query leaves out inline (base64) covers to keep it small
            if (job._coverStripped && !job.coverImage) {
              const { data: raw, error: rawErr } = await sb.from(OPPORTUNITIES_TABLE).select('data').eq('id', job.id).maybeSingle();
              if (rawErr) { console.warn('Could not load the listing cover; not saving so it is not lost:', rawErr); return false; }
              if (raw && raw.data && typeof raw.data.coverImage === 'string') job.coverImage = raw.data.coverImage;
            }
            if (user && typeof job.coverImage === 'string' && job.coverImage.indexOf('data:image/') === 0 && canCurrentUserWriteCoverFor(job, user.id)) {
              try { await uploadOpportunityCover(sb, job, user.id); }
              catch (e) {
                // Never lose the listing over its picture: keep a small inline copy of the cover and
                // save anyway; the next save from the owner moves it to Storage
                console.warn('Cover image upload failed; saving the listing with an inline cover instead:', e);
                lastOppSyncError = 'cover upload: ' + ((e && (e.message || e.error)) || 'failed');
                try {
                  let small = await compressImageDataUrl(job.coverImage, 800, 0.7);
                  if (small && small.length > 300000) small = await compressImageDataUrl(job.coverImage, 560, 0.6);
                  job.coverImage = small || '';
                } catch (e2) { job.coverImage = ''; }
              }
            }
            const { error } = await sb.from(OPPORTUNITIES_TABLE).upsert({
              id: job.id,
              data: stripApplicants(job),
              // Keep the original owner when someone else (an admin, an applicant) re-saves the row.
              created_by: oppOwners[job.id] || (user ? user.id : null),
            });
            if (error) { console.warn('Opportunity did not sync to Supabase (see opportunities table SQL comment above):', error); lastOppSyncError = (error.message || error.code || 'save failed'); }
            else if (user && !oppOwners[job.id]) oppOwners[job.id] = user.id;
            return !error;
          } catch (e) { console.warn('Opportunity sync threw an error:', e); lastOppSyncError = (e && e.message) || 'save failed'; return false; }
        }

        // One-time, per-session cleanup: listings that still carry an inline base64 cover get it
        // moved to Storage by their owner (or an admin)
        async function migrateLegacyOpportunityCovers(rows){
          const sb = getSupabaseClient();
          if (!sb || !Array.isArray(rows)) return;
          let uid = null;
          try { const { data } = await sb.auth.getUser(); uid = data && data.user && data.user.id; } catch (e) {}
          if (!uid) return;
          for (const row of rows) {
            if (!row || !row._coverStripped) continue;
            if (oppCoverMigrationTried[row.id] || !canCurrentUserWriteCoverFor(row, uid)) continue;
            oppCoverMigrationTried[row.id] = true;
            try {
              // Load the full listing (with its heavy cover) for just this one row, then save it, which
              // uploads the cover to Storage and keeps only the short URL
              const { data: raw, error } = await sb.from(OPPORTUNITIES_TABLE).select('*').eq('id', row.id).maybeSingle();
              if (error || !raw || !raw.data) continue;
              const full = Object.assign({}, raw.data, { id: raw.id, applicants: row.applicants || [] });
              const ok = await postOpportunityInsertRemote(full);
              if (ok) { delete row._coverStripped; if (full.coverImage) row.coverImage = full.coverImage; }
            } catch (e) { console.warn('Cover migration failed for', row.id, e); }
          }
        }

        // Saves this applicant's own application into APPLICATIONS_TABLE so its poster can see it
        // on the Dashboard (jobDashboardHTML)
        async function syncJobApplicant(job, docsPayload){
          const myId = await getCurrentUserId();
          if (!myId) return false;
          const d = jobApplyDraft || {};
          if (!job.applicants) job.applicants = [];
          const entry = {
            id: myId,
            name: d.fullName || (typeof profileData !== 'undefined' && profileData.name) || '',
            email: d.email || (typeof currentUserEmail !== 'undefined' && currentUserEmail) || '',
            phone: d.phone || '',
            dob: d.dobIso || '',
            location: (d.location || '').trim(),
            // Applicant's profile picture shown to posters/admins. Only a hosted URL is stored
            // (never an inline data: image), and the Dashboard refreshes it live.
            photo: (typeof profileData !== 'undefined' && profileData.photo && String(profileData.photo).indexOf('data:') !== 0) ? profileData.photo : null,
            status: 'applied',
            appliedAt: Date.now(),
            // The resume/cover-letter/etc. the applicant attached, plus any free-form extra documents
            // and a short cover note
            documents: (docsPayload && docsPayload.documents) || {},
            additionalDocuments: (docsPayload && docsPayload.additionalDocuments) || [],
            coverNote: jobApplyComposeNote(job),
            answers: oppApplyFields(job).map(f => ({ id: f.id, label: f.label, value: String((d.answers || {})[f.id] || '').trim() })).filter(x => x.value),
          };
          const existing = job.applicants.find(a => a.id === myId);
          if (existing) Object.assign(existing, entry); else job.applicants.push(entry);
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { data, error } = await sb.from(APPLICATIONS_TABLE)
              .upsert({ opportunity_id: job.id, applicant_id: myId, data: entry }, { onConflict: 'opportunity_id,applicant_id' })
              .select('data')
              .maybeSingle();
            if (error) { console.warn('Application did not save:', error); return false; }
            // The database decides the real status (e.g. a rejected applicant can't reset it), so
            // adopt what it stored
            if (data && data.data) {
              const saved = Object.assign({}, data.data, { id: myId });
              const cur = job.applicants.find(a => a.id === myId);
              if (cur) Object.assign(cur, saved); else job.applicants.push(saved);
            }
            return true;
          } catch (e) { console.warn('Saving the application threw an error:', e); return false; }
        }

        // Persists one applicant's record after a status change, interview, message or offer reply
        const APPLICATION_REVIEW_KEYS = ['status', 'statusStage', 'statusUpdatedAt', 'interview', 'messages'];
        async function saveApplicantRemote(job, applicant){
          const sb = getSupabaseClient();
          if (!sb || !job || !applicant || !applicant.id) return false;
          try {
            let payload = applicant;
            if (canCurrentUserManageJob(job) && applicant.id !== currentUserId) {
              payload = {};
              APPLICATION_REVIEW_KEYS.forEach(k => { if (k in applicant) payload[k] = applicant[k]; });
            }
            const { error } = await sb.from(APPLICATIONS_TABLE)
              .update({ data: payload })
              .eq('opportunity_id', job.id)
              .eq('applicant_id', applicant.id);
            if (error) { console.warn('Application update did not save:', error); return false; }
            return true;
          } catch (e) { console.warn('Saving the application update threw an error:', e); return false; }
        }

        // Applications visible to the signed-in user (their own, plus those for listings they
        // own), grouped by listing id
        async function fetchApplicationsByJob(sb){
          const byJob = {};
          try {
            const { data, error } = await withClockSkewRetry(sb, () => sb.from(APPLICATIONS_TABLE).select('opportunity_id, applicant_id, data'));
            if (error || !data) { if (error) console.warn('Loading applications failed:', error); return byJob; }
            data.forEach(r => {
              if (!r || !r.opportunity_id) return;
              (byJob[r.opportunity_id] = byJob[r.opportunity_id] || []).push(Object.assign({}, r.data || {}, { id: r.applicant_id }));
            });
          } catch (e) { console.warn('Loading applications threw an error:', e); }
          return byJob;
        }

        async function deleteOpportunityRemote(id){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(OPPORTUNITIES_TABLE).delete().eq('id', id);
            if (error) console.warn('Opportunity delete did not sync to Supabase (see opportunities table SQL comment above):', error);
            return !error;
          } catch (e) { console.warn('Opportunity delete threw an error:', e); return false; }
        }

        // ---- Cross-user notifications (server-side) ----
        async function notifyUserRemote(userId, opts){
          if (!userId) return false;
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(NOTIFICATIONS_TABLE).insert({
              user_id: userId,
              type: opts.type || 'info',
              title: opts.title || 'Stittch',
              message: opts.message || '',
              job_id: opts.jobId || null,
              metadata: opts.metadata || null,
            });
            if (error) console.warn('Notification did not send (see notifications table in supabase-schema-updates.sql):', error);
            return !error;
          } catch (e) { console.warn('Sending notification threw an error:', e); return false; }
        }

        // Notifies every admin at once (poster applications, new reports).
        async function notifyAllAdminsRemote(opts){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data, error } = await sb.from(PROFILES_TABLE).select('user_id').eq('role', 'admin');
            if (error || !data) return;
            await Promise.all(data.map(row => notifyUserRemote(row.user_id, opts)));
          } catch (e) { console.warn('Notifying admins threw an error:', e); }
        }

        let notificationsChannel = null;

        // Delivers a notifications row into local notifData (see addNotif in overlays.js).
        function deliverRemoteNotification(row){
          if (!row || typeof addNotif !== 'function') return;
          // Old silent signal from Spaces (gone now): never shown as a notice
          if (row.type === 'class_left') return;
          const iconByType = {
            application_message: 'comment',
            interview_scheduled: 'calendar',
            application_status: 'briefcase',
            application_received: 'briefcase',
            poster_approved: 'check',
            poster_denied: 'close',
            poster_frozen: 'lock',
            poster_unfrozen: 'check',
            poster_blocked: 'block',
            admin_message: 'comment',
            opportunity_reported: 'flag',
            content_reported: 'flag',
            class_reported: 'flag',
            cancel_reason: 'flag',
            meeting_admin: 'video',
            meeting_reminder: 'calendar',
            livefile_mention: 'comment',
            livefile_task: 'check',
            livefile_due: 'calendar',
            livefile_poll: 'comment',
            pro_ending: 'calendar', cw_new: 'check', cw_grade: 'check', cw_remind: 'calendar', cw_due: 'calendar', cw_join: 'users', cw_join_ok: 'users',
            class_join_approved: 'check',
            account_verified: 'check',
          };
          // Update local poster status the instant the decision notification lands, so "Poster
          // application pending" reflects it right away instead of waiting on a reload
          const posterTypeToStatus = { poster_approved: 'approved', poster_denied: 'denied', poster_frozen: 'frozen', poster_unfrozen: 'approved', poster_blocked: 'blocked' };
          if (posterTypeToStatus[row.type]) {
            currentUserPosterStatus = posterTypeToStatus[row.type];
            refreshPosterStatusUI();
          }
          // A rescheduled interview replaces the earlier pinned one instead of stacking up.
          if (row.type === 'interview_scheduled') {
            for (let i = notifData.length - 1; i >= 0; i--) {
              if (notifData[i].type === 'interview_scheduled' && notifData[i].jobId === (row.job_id || null)) notifData.splice(i, 1);
            }
            // Also drop it into the applicant's own reminders so it fires before the interview.
            const md = row.metadata || {};
            if (md.date && md.time && typeof studyReminders !== 'undefined') {
              const rid = 'rem-int-' + (row.job_id || 'x');
              studyReminders = studyReminders.filter(r => r.id !== rid);
              studyReminders.push({ id: rid, title: 'Interview: ' + (md.jobTitle || 'your interview'), type: 'Interview', date: md.date, time: md.time, lead: 60 });
              if (typeof queueSaveUserState === 'function') queueSaveUserState();
            }
          }
          addNotif({
            id: 'srv-notif-' + row.id,
            pinned: row.type === 'interview_scheduled',
            source: (row.type === 'meeting_admin' || row.type === 'meeting_reminder' || row.type === 'account_verified') ? 'app' : 'career',
            type: row.type || 'info',
            icon: iconByType[row.type] || 'bell',
            iconBg: 'bg-blue-50',
            iconClass: `text-[${NAVY}]`,
            name: row.title || 'Career Space',
            message: row.message || '',
            createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
            jobId: row.job_id || null,
            meetingCode: (row.metadata && row.metadata.code) || null,
            ...(/^livefile_/.test(row.type || '') ? { source: 'app', liveFileId: (row.metadata && row.metadata.fileId) || null, commentId: (row.metadata && row.metadata.commentId) || null } : {}),
            ...(/^cw_/.test(row.type || '') ? { source: 'app', collabId: (row.metadata && row.metadata.collabId) || null, workId: (row.metadata && row.metadata.workId) || null, projectId: (row.metadata && row.metadata.projectId) || null, partId: (row.metadata && row.metadata.partId) || null } : {}),
            ...(row.type === 'pro_ending' ? { source: 'app', route: 'payments', tab: 'buy' } : {}),
            ...(row.type === 'class_join_approved' ? { type: 'classroom', source: 'classroom', classId: (row.metadata && row.metadata.classId) || null } : {}),
          });
        }

        // Runs at boot: pulls in notifications missed while offline, then marks them delivered so
        // they aren't re-imported next login
        async function loadUnreadNotificationsRemote(){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const myId = await getCurrentUserId();
            if (!myId) return;
            const { data, error } = await sb.from(NOTIFICATIONS_TABLE)
              .select('*').eq('user_id', myId).eq('delivered', false)
              .order('created_at', { ascending: false }).limit(50);
            if (error || !data || !data.length) return;
            data.slice().reverse().forEach(deliverRemoteNotification);
            const ids = data.map(r => r.id);
            await sb.from(NOTIFICATIONS_TABLE).update({ delivered: true }).in('id', ids);
          } catch (e) { console.warn('Loading notifications threw an error:', e); }
        }

        // Live delivery while the app is open -- mirrors chat.js's per-user channel pattern.
        async function subscribeToUserNotifications(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (notificationsChannel) { try { sb.removeChannel(notificationsChannel); } catch (e) {} }
          notificationsChannel = sb.channel('notifications:' + myId)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: NOTIFICATIONS_TABLE, filter: 'user_id=eq.' + myId }, (payload) => {
              deliverRemoteNotification(payload.new);
              if (payload.new && payload.new.id != null) {
                sb.from(NOTIFICATIONS_TABLE).update({ delivered: true }).eq('id', payload.new.id).then(() => {}, () => {});
              }
            })
            .subscribe();
        }

        let jobsData = {
          opportunities: [],
          internships: [],
          courses: [],
          scholarships: [],
          others: [],
        };

        // ---- Instant opportunities ----
        const OPP_CACHE_KEY = 'stitch_opps_cache_v1';
        function splitOpportunityRows(rows){
          return {
            opportunities: rows.filter(j => j.type !== 'Course' && j.type !== 'Internship' && j.type !== 'Scholarship' && j.type !== 'Other'),
            internships: rows.filter(j => j.type === 'Internship'),
            courses: rows.filter(j => j.type === 'Course'),
            scholarships: rows.filter(j => j.type === 'Scholarship'),
            others: rows.filter(j => j.type === 'Other'),
          };
        }
        (function hydrateOpportunitiesFromCache(){
          try {
            const raw = localStorage.getItem(OPP_CACHE_KEY);
            if (!raw) return;
            const rows = JSON.parse(raw);
            if (Array.isArray(rows) && rows.length) jobsData = splitOpportunityRows(rows);
          } catch (e) {}
        })();
        function clearOpportunitiesCache(){
          try { localStorage.removeItem(OPP_CACHE_KEY); } catch (e) {}
        }
        function repaintJobsIfVisible(){
          if (typeof currentTab === 'undefined' || currentTab !== 1) return;
          const content = document.getElementById('jobs-content');
          if (content) content.innerHTML = jobsContent();
          else if (typeof renderJobMarket === 'function') renderJobMarket();
        }
        // Listings the person just posted or edited on this device that the server may not have
        // confirmed yet. A full reload that started before the save finished would otherwise
        // replace the list without them, so the new post would vanish.
        const oppPendingLocal = {};
        async function syncOpportunityWithRetry(job){
          oppPendingLocal[job.id] = job;
          let ok = false;
          const waits = [0, 1200, 3000];
          for (let i = 0; i < waits.length && !ok; i++) {
            if (waits[i]) await new Promise(r => setTimeout(r, waits[i]));
            ok = await postOpportunityInsertRemote(job);
          }
          if (ok) {
            delete oppPendingLocal[job.id];
            // Confirm from the server so every list shows the saved copy
            try { queueJobRefresh(job.id); } catch (e) {}
            broadcastListingChange(job.id);
          }
          return ok;
        }
        let lastOpportunitiesSignature = '';
        let opportunitiesLoadRetries = 0;
        let opportunitiesLoadInFlight = null;
        // Concurrent callers (login prefetch, boot chain, realtime, polling) share one request
        // instead of stacking duplicates, so the first response paints as fast as possible
        function loadOpportunitiesRemote(){
          if (opportunitiesLoadInFlight) return opportunitiesLoadInFlight;
          opportunitiesLoadInFlight = loadOpportunitiesRemoteInner().finally(() => { opportunitiesLoadInFlight = null; });
          return opportunitiesLoadInFlight;
        }
        function scheduleOpportunitiesRetry(){
          // Quick retries (0.6s, 1.2s, 1.8s, 2.4s, 3s) so a login-time hiccup (auth session not
          // ready yet, flaky network) never leaves the list empty until the next 15s poll
          if (opportunitiesLoadRetries >= 5) return;
          opportunitiesLoadRetries++;
          setTimeout(() => loadOpportunitiesRemote(), 600 * opportunitiesLoadRetries);
        }
        async function loadOpportunitiesRemoteInner(){
          const sb = getSupabaseClient();
          if (!sb) { scheduleOpportunitiesRetry(); return; }
          try {
            const [listingsRes, applicationsByJob] = await Promise.all([
              withClockSkewRetry(sb, () => sb.from(OPPORTUNITIES_LIST_VIEW).select('*')),
              fetchApplicationsByJob(sb),
            ]);
            const { data, error } = listingsRes;
            if (error) {
              console.warn('Loading opportunities from Supabase failed (see opportunities table SQL comment above):', error);
              scheduleOpportunitiesRetry();
              return;
            }
            if (!data) { scheduleOpportunitiesRetry(); return; }
            opportunitiesLoadRetries = 0;
            data.forEach(row => { if (row && row.id && row.created_by) oppOwners[row.id] = row.created_by; });
            const rows = data
              .map(row => (row.data && typeof row.data === 'object') ? Object.assign({}, row.data, { id: row.id, applicants: applicationsByJob[row.id] || [] }, row.has_inline_cover ? { _coverStripped: true } : {}) : null)
              .filter(Boolean);
            // Keep anything just posted or edited here that the server has not confirmed yet
            Object.keys(oppPendingLocal).forEach(pid => {
              const local = oppPendingLocal[pid];
              const at = rows.findIndex(r => r.id === pid);
              const keep = Object.assign({}, local, { applicants: (at !== -1 && rows[at].applicants) || local.applicants || [] });
              if (at === -1) rows.unshift(keep); else rows[at] = keep;
            });
            warmOpportunityCovers(rows);
            const signature = JSON.stringify(rows);
            jobsData = splitOpportunityRows(rows);
            // Personal details of applicants never go into the on-device listing cache.
            try { localStorage.setItem(OPP_CACHE_KEY, JSON.stringify(rows.map(forCache))); } catch (e) {}
            // Repaint the moment fresh data lands
            if (signature !== lastOpportunitiesSignature) {
              lastOpportunitiesSignature = signature;
              repaintJobsIfVisible();
            }
            if (typeof refreshProfilePosterButton === 'function') refreshProfilePosterButton();
            migrateLegacyOpportunityCovers(rows);
            if (rows.some(r => isJobOwnedByCurrentUser(r)) || isCurrentUserAdmin()) loadOpportunityViewCounts();
            await autoDeleteExpiredOpportunities();
          } catch (e) {
            console.warn('Loading opportunities threw an error:', e);
            scheduleOpportunitiesRetry();
          }
        }

        // Realtime: a change to ONE listing or ONE application now refreshes just that row,
        // instead of re-downloading every listing and application for every connected device
        let opportunitiesChannel = null;
        const pendingJobRefresh = new Set();
        let jobRefreshTimer = null;
        function removeJobLocally(id){
          Object.keys(jobsData).forEach(k => { jobsData[k] = jobsData[k].filter(j => j.id !== id); });
        }
        function queueJobRefresh(id){
          if (!id) return;
          pendingJobRefresh.add(String(id));
          clearTimeout(jobRefreshTimer);
          jobRefreshTimer = setTimeout(flushJobRefresh, 400);
        }
        async function flushJobRefresh(){
          const ids = Array.from(pendingJobRefresh); pendingJobRefresh.clear();
          const sb = getSupabaseClient();
          if (!sb || !ids.length) return;
          try {
            const [listings, apps] = await Promise.all([
              sb.from(OPPORTUNITIES_LIST_VIEW).select('*').in('id', ids),
              sb.from(APPLICATIONS_TABLE).select('opportunity_id, applicant_id, data').in('opportunity_id', ids),
            ]);
            if (listings.error || apps.error) { loadOpportunitiesRemote(); return; } // fall back to a full reload
            const appsByJob = {};
            (apps.data || []).forEach(r => { (appsByJob[r.opportunity_id] = appsByJob[r.opportunity_id] || []).push(Object.assign({}, r.data || {}, { id: r.applicant_id })); });
            const found = new Set();
            (listings.data || []).forEach(row => {
              if (!row || !row.id || !row.data || typeof row.data !== 'object') return;
              found.add(String(row.id));
              if (row.created_by) oppOwners[row.id] = row.created_by;
              const job = Object.assign({}, row.data, { id: row.id, applicants: appsByJob[row.id] || [] }, row.has_inline_cover ? { _coverStripped: true } : {});
              removeJobLocally(row.id);
              const part = splitOpportunityRows([job]);
              Object.keys(part).forEach(k => { jobsData[k].push.apply(jobsData[k], part[k]); });
            });
            ids.forEach(id => { if (!found.has(id) && !oppPendingLocal[id]) removeJobLocally(id); }); // deleted
            const all = Object.keys(jobsData).reduce((a, k) => a.concat(jobsData[k]), []);
            try { localStorage.setItem(OPP_CACHE_KEY, JSON.stringify(all.map(forCache))); } catch (e) {}
            lastOpportunitiesSignature = '';
            repaintJobsIfVisible();
            if (activeJobId && !allJobs().some(j => j.id === activeJobId) && typeof closeOverlay === 'function') closeOverlay();
          } catch (e) { loadOpportunitiesRemote(); }
        }
        let oppRealtimeRetryMs = 3000;
        function subscribeToOpportunitiesRealtime(){
          const sb = getSupabaseClient();
          if (!sb || opportunitiesChannel) return;
          const onChange = (payload) => {
            const row = (payload && (payload.new && Object.keys(payload.new).length ? payload.new : payload.old)) || {};
            const id = row.opportunity_id || row.id;
            if (id) queueJobRefresh(id);
            else { clearTimeout(jobRefreshTimer); jobRefreshTimer = setTimeout(() => loadOpportunitiesRemote(), 400); }
          };
          try {
            const oppCh = opportunitiesChannel = sb.channel('opportunities-live')
              .on('postgres_changes', { event: '*', schema: 'public', table: OPPORTUNITIES_TABLE }, onChange)
              .on('postgres_changes', { event: '*', schema: 'public', table: APPLICATIONS_TABLE }, onChange)
              // Direct "I just posted/edited this" message from the poster's device, so everyone else
              // refreshes that listing at once even if the database change feed is slow
              .on('broadcast', { event: 'listing_changed' }, (msg) => {
                const id = msg && msg.payload && msg.payload.id;
                if (id) queueJobRefresh(id);
              })
              .subscribe((status) => {
                // Closing a channel fires CLOSED again: ignore anything from one we already let go, or it loops forever
                if (oppCh !== opportunitiesChannel) return;
                if (status === 'SUBSCRIBED') { oppRealtimeRetryMs = 3000; syncOpportunityIds(); return; }
                if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                  // Connection dropped: rebuild it and catch up on anything missed
                  opportunitiesChannel = null;
                  setTimeout(() => { try { Promise.resolve(sb.removeChannel(oppCh)).catch(() => {}); } catch (e) {} }, 0);
                  const wait = oppRealtimeRetryMs; oppRealtimeRetryMs = Math.min(oppRealtimeRetryMs * 2, 30000);
                  setTimeout(() => { subscribeToOpportunitiesRealtime(); }, wait);
                }
              });
          } catch (e) { opportunitiesChannel = null; }
        }
        function broadcastListingChange(id){
          try {
            if (!opportunitiesChannel) subscribeToOpportunitiesRealtime();
            if (opportunitiesChannel) opportunitiesChannel.send({ type: 'broadcast', event: 'listing_changed', payload: { id: String(id) } });
          } catch (e) {}
        }
        // Light safety net: compares just the listing ids on the server with this device's list, then
        // fetches only what is new (or drops what was deleted). Runs every 20 seconds while visible.
        let oppIdSyncBusy = false;
        async function syncOpportunityIds(){
          if (oppIdSyncBusy) return;
          const sb = getSupabaseClient(); if (!sb) return;
          oppIdSyncBusy = true;
          try {
            const { data, error } = await sb.from(OPPORTUNITIES_TABLE).select('id');
            if (error || !Array.isArray(data)) return;
            const serverIds = new Set(data.map(r => String(r.id)));
            const local = Object.keys(jobsData).reduce((a, k) => a.concat(jobsData[k]), []);
            const localIds = new Set(local.map(j => String(j.id)));
            serverIds.forEach(id => { if (!localIds.has(id)) queueJobRefresh(id); });
            let removed = false;
            localIds.forEach(id => { if (!serverIds.has(id) && !oppPendingLocal[id] && !/^(course-|demo)/.test(id)) { removeJobLocally(id); removed = true; } });
            if (removed) { lastOpportunitiesSignature = ''; repaintJobsIfVisible(); }
          } catch (e) {} finally { oppIdSyncBusy = false; }
        }

        // ---- Consistent admin-picked date system ----
        function todayISODate(){
          const now = new Date();
          const y = now.getFullYear();
          const m = String(now.getMonth() + 1).padStart(2, '0');
          const d = String(now.getDate()).padStart(2, '0');
          return `${y}-${m}-${d}`;
        }

        function formatISODateForDisplay(isoStr){
          if (!isoStr) return '';
          const [y, m, d] = isoStr.split('-').map(Number);
          if (!y || !m || !d) return '';
          const dt = new Date(y, m - 1, d);
          if (isNaN(dt.getTime())) return '';
          return dt.toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
        }

        // Fallback parser for free-typed deadline strings from before the date picker existed (or
        // admin edits typed by hand)
        const MONTH_NAMES = ['january','february','march','april','may','june','july','august','september','october','november','december'];
        function parseFreeTypedDeadline(dateStr){
          const cleaned = dateStr.replace(/(\d+)(st|nd|rd|th)\b/gi, '$1').trim();
          // "30 August 2026" / "30 August, 2026"
          let m = cleaned.match(/^(\d{1,2})\s+([A-Za-z]+)\.?,?\s+(\d{4})$/);
          if (m) {
            const day = Number(m[1]);
            const monthIdx = MONTH_NAMES.indexOf(m[2].toLowerCase());
            const year = Number(m[3]);
            if (monthIdx !== -1 && day >= 1 && day <= 31) {
              const dt = new Date(year, monthIdx, day);
              if (!isNaN(dt.getTime())) return dt;
            }
          }
          // "August 30, 2026" / "August 30 2026"
          m = cleaned.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/);
          if (m) {
            const monthIdx = MONTH_NAMES.indexOf(m[1].toLowerCase());
            const day = Number(m[2]);
            const year = Number(m[3]);
            if (monthIdx !== -1 && day >= 1 && day <= 31) {
              const dt = new Date(year, monthIdx, day);
              if (!isNaN(dt.getTime())) return dt;
            }
          }
          // Last resort: let the browser have a go (covers ISO-ish and other formats it already
          // understands fine)
          const parsed = Date.parse(cleaned);
          return isNaN(parsed) ? null : new Date(parsed);
        }

        // ---- Auto-delete opportunities once their deadline has passed ----
        function parsedOpportunityDeadline(job){
          if (!job || job.type === 'Course') return null;
          // Prefer the admin-picked ISO date -- unambiguous and locale-proof.
          if (job.deadlineDate) {
            const [y, m, d] = job.deadlineDate.split('-').map(Number);
            if (y && m && d) {
              const dt = new Date(y, m - 1, d);
              if (!isNaN(dt.getTime())) return dt;
            }
          }
          // Fall back to parsing the legacy free-typed display string, for listings created before
          // the date picker existed
          const raw = (job.deadline || '').trim();
          if (!raw || /^no deadline given$/i.test(raw)) return null;
          const dateStr = raw.replace(/^Deadline\s+/i, '').trim();
          if (!dateStr) return null;
          return parseFreeTypedDeadline(dateStr);
        }

        function isOpportunityDeadlinePassed(job){
          const deadline = parsedOpportunityDeadline(job);
          if (!deadline) return false;
          // Keep the listing up through the end of its deadline day rather than dropping it the
          // instant the date ticks over
          const endOfDeadlineDay = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate(), 23, 59, 59, 999);
          return Date.now() > endOfDeadlineDay.getTime();
        }

        // Removes any opportunity/internship/scholarship/other listing whose deadline has passed,
        // both locally and in Supabase, so admins never have to come back and delete expired
        async function autoDeleteExpiredOpportunities(){
          // Closed listings stay for their poster and applicants; the server removes them 90 days after
          // the deadline (pg_cron), so nothing is deleted from here
          const expired = allJobs().filter(j => isOpportunityDeadlinePassed(j) && !jobKeptAfterDeadline(j));
          if (!expired.length) return false;
          expired.forEach(job => {
            const bucket = jobBucketFor(job);
            const idx = bucket.indexOf(job);
            if (idx !== -1) bucket.splice(idx, 1);
          });
          return true;
        }

        let opportunitiesPollInterval = null;
        function startOpportunitiesPolling(){
          subscribeToOpportunitiesRealtime();
          if (opportunitiesPollInterval) return;
          const refresh = async () => {
            const sb = getSupabaseClient();
            if (!sb) return;
            await loadOpportunitiesRemote();
            if (activeJobId && !allJobs().some(j => j.id === activeJobId) && typeof closeOverlay === 'function') closeOverlay();
          };
          // Safety net behind realtime: a full reload every 5 minutes while visible, and when the
          // app returns after being away for a while (not on every tab flick)
          let lastFullRefresh = Date.now();
          const guarded = async () => { lastFullRefresh = Date.now(); await refresh(); };
          opportunitiesPollInterval = setInterval(() => { if (!document.hidden) guarded(); }, 300000);
          setInterval(() => { if (!document.hidden) syncOpportunityIds(); }, 20000);
          document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncOpportunityIds(); if (Date.now() - lastFullRefresh > 60000) guarded(); } });
          window.addEventListener('focus', () => { syncOpportunityIds(); });
          window.addEventListener('online', guarded);
        }

        // ---- Job/course listing data + application status helpers ----
        // A listing that points at a course which was deleted (archived) disappears right away for anyone not enrolled
        function jobCourseGone(j){
          if (!j || !j.courseId || typeof allCourses === 'undefined') return false;
          const c = allCourses.find(x => x.id === j.courseId);
          return !!(c && c.archived && !(typeof enrolledCourseIds !== 'undefined' && enrolledCourseIds.includes(c.id)));
        }
        // After the deadline a listing leaves the public lists, but its poster still sees it (to review
        // applicants) and so does anyone who applied (to follow their application)
        function jobKeptAfterDeadline(j){
          if (isJobOwnedByCurrentUser(j)) return true;
          return !!(currentUserId && (j.applicants || []).some(a => a.id === currentUserId));
        }
        function allJobs(){
          return applySavedJobFlags([...jobsData.opportunities, ...jobsData.internships, ...jobsData.courses, ...jobsData.scholarships, ...jobsData.others]
            .filter(j => (!isOpportunityDeadlinePassed(j) || jobKeptAfterDeadline(j)) && !jobCourseGone(j)));
        }

        // Subject headings on the Courses list
        const COURSE_SUBJECTS = ['Study and career skills', 'Data and computing', 'Mathematics', 'Science and engineering', 'Business and economics', 'Society and law', 'Health and environment', 'Languages and arts'];
        function courseSubjectOf(c){ return c.subject || (/\becon|account|business|market|financ/i.test(c.title || '') ? 'Business and economics' : ''); }
        function courseCardSubject(j){ return j.subject || (j.courseId ? courseSubjectOf((allCourses || []).find(c => c.id === j.courseId) || j) : courseSubjectOf(j)); }
        function courseListBySubject(list){
          if (list.length < 7) return careerListOrEmpty(list);
          const rest = list.filter(j => !COURSE_SUBJECTS.includes(courseCardSubject(j)));
          return (rest.length ? [['More courses', rest]] : []).concat(COURSE_SUBJECTS.map(s => [s, list.filter(j => courseCardSubject(j) === s)])).filter(g => g[1].length)
            .map(g => `<div class="mr-sec">${escapeHtml(g[0])}</div>${g[1].map(jobCard).join('')}`).join('');
        }

        function courseAsExploreCard(course){
          const cover = Object.getOwnPropertyDescriptor(course, 'photo');   // a cover that is only drawn when shown stays that way here
          const card = {
            id: course.id,
            type: 'Course',
            title: course.title,
            org: stitchOrgName(course.org),
            sub: stitchOrgName(course.org),
            deadline: course.deliveryType === 'live' ? 'Live Teaching' : 'Self-paced',
            description: course.description,
            icon: 'chart', 
            coverImage: cover && cover.get ? '' : course.photo || '',
            saved: false,
            isCatalogCourse: true, 
            colorIndex: course.colorIndex,
            motifIndex: course.motifIndex,
            subject: courseSubjectOf(course),
          };
          if (cover && cover.get) Object.defineProperty(card, 'coverImage', { configurable: true, enumerable: true, get: cover.get });
          return card;
        }

        function exploreCourseCards(){
          const linkedCourseIds = jobsData.courses.map(j => j.courseId).filter(Boolean);
          const catalogOnly = allCourses.filter(c => !linkedCourseIds.includes(c.id) && !c.archived).map(courseAsExploreCard);
          return [...jobsData.courses.filter(x => !jobCourseGone(x)), ...catalogOnly];
        }

        function allExploreCards(){
          return applySavedJobFlags([...jobsData.opportunities, ...jobsData.internships, ...exploreCourseCards(), ...jobsData.scholarships, ...jobsData.others]
            .filter(j => !isOpportunityDeadlinePassed(j)));
        }

        // A lightweight personal record that a user applied (drives the "Apply"/"Applied" button
        // state and lets them jot a private note)
        let jobApplications = {}; 

        function jobApplication(job){
          const local = (job && jobApplications[job.id]) || null;
          if (local) return local;
          // The personal record can be missing (new device, cleared/late-loaded state) even though
          // the application is still on the opportunity itself
          if (job && job.type !== 'Course' && typeof currentUserId !== 'undefined' && currentUserId) {
            const mine = (job.applicants || []).find(a => a.id === currentUserId);
            if (mine) return { status: mine.status || 'applied', appliedDate: mine.appliedAt || null, statusUpdatedDate: mine.statusUpdatedAt || mine.appliedAt || null };
          }
          return null;
        }
        function isJobApplied(job){
          // Applications handled on the poster's own website can't be tracked here, so they never
          // show as Applied and have no tracker
          if (job && job.type !== 'Course' && job.applyMethod === 'website' && job.website) return false;
          return !!jobApplication(job);
        }

        // ---- Job Application Tracker ----
        const JOB_PIPELINE_ORDER = ['saved', 'applied', 'under_review', 'shortlisted', 'interview', 'offer'];
        const JOB_PIPELINE_META = {
          saved:        { label: 'Saved',        color: '#6b7280', bg: 'bg-gray-100',    text: 'text-gray-600' },
          applied:      { label: 'Applied',      color: '#1E90FF', bg: 'bg-blue-100',    text: 'text-blue-700',   message: 'Your application has been submitted.' },
          under_review: { label: 'Under Review', color: '#b45309', bg: 'bg-amber-100',   text: 'text-amber-700',  message: 'Your application has been received and is currently being reviewed.' },
          shortlisted:  { label: 'Shortlisted',  color: '#4f46e5', bg: 'bg-indigo-100',  text: 'text-indigo-700', message: "You've been shortlisted for this opportunity." },
          interview:    { label: 'Interview',    color: '#7c3aed', bg: 'bg-purple-100',  text: 'text-purple-700', message: "You've been invited to interview." },
          offer:        { label: 'Offer',        color: '#059669', bg: 'bg-emerald-100', text: 'text-emerald-700', message: "Congratulations -- you've received an offer!" },
        };
        // Statuses an application can end on instead of continuing through the pipeline.
        const JOB_TERMINAL_META = {
          rejected:       { label: 'Rejected',           color: '#be123c', bg: 'bg-rose-100',    text: 'text-rose-700',   message: "This application wasn't successful this time." },
          withdrawn:      { label: 'Withdrawn',          color: '#6b7280', bg: 'bg-gray-100',    text: 'text-gray-600',   message: 'This application was withdrawn.' },
          closed:         { label: 'Application Closed', color: '#6b7280', bg: 'bg-gray-100',    text: 'text-gray-600',   message: 'This opportunity is no longer accepting applications.' },
          offer_accepted: { label: 'Offer Accepted',     color: '#059669', bg: 'bg-emerald-100', text: 'text-emerald-700', message: "You've accepted the offer -- congratulations!" },
        };
        // Combined lookup, for badges/notifications that don't care whether a status is mid-
        // pipeline or terminal
        const JOB_STATUS_META = Object.assign({}, JOB_PIPELINE_META, JOB_TERMINAL_META);
        // What a poster/admin can actually set from the Dashboard
        const JOB_STATUS_SETTABLE_PIPELINE = ['under_review', 'shortlisted', 'interview', 'offer'];
        // 'closed' (Application Closed) is no longer something a poster can set
        const JOB_STATUS_SETTABLE_TERMINAL = ['rejected', 'withdrawn', 'offer_accepted'];
        // Kept for the couple of places that still want "every status in one flat list" (e.g.
        // Career Analytics' breakdown)
        const JOB_STATUS_ORDER = JOB_PIPELINE_ORDER.filter(k => k !== 'saved').concat(JOB_STATUS_SETTABLE_TERMINAL, ['closed']);

        // The status a poster/admin has set for the current user on this listing
        function myJobApplicantStatus(job){
          const mine = (job && job.applicants || []).find(a => a.id === currentUserId);
          return (mine && mine.status) || 'applied';
        }
        function jobStatusMeta(job){
          return JOB_STATUS_META[myJobApplicantStatus(job)];
        }

        function fmtJobDate(ts){
          if (!ts) return '';
          return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }

        function updateJobStatusNote(id, note){
          const app = jobApplications[id] = jobApplications[id] || {};
          app.statusNote = note;
          queueSaveUserState();
        }

        function jobStatusBadge(job){
          if (!isJobApplied(job)) return '';
          const meta = jobStatusMeta(job);
          if (job.type === 'Course') {
            // Plain text, no pill/background
            return `<span class="flex-shrink-0 text-[9px] font-bold uppercase tracking-wide ${meta.text}">Enrolled</span>`;
          }
          // Plain text
          return `<span class="flex-shrink-0 text-[9px] font-bold uppercase tracking-wide">${meta.label}</span>`;
        }

        // One row of the timeline
        // ---- Application tracker (applicant's own view) ----
        const JOB_TRACKER_TEAL = '#1E90FF';
        const JOB_TRACKER_SUBTEXT = {
          saved: 'Saved to your list',
          applied: 'Waiting for review',
          under_review: 'Being reviewed by the team',
          shortlisted: 'You made the shortlist',
          interview: 'Interview stage',
          offer: 'An offer is on the table',
        };

        function jobStatusChipHTML(meta){
          return `<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 jb-pill" style="background:#f3f4f6;color:#4b5563;">${Icon('clock','w-3.5 h-3.5')}${escapeHtml(meta.label)}</span>`;
        }

        // One row of the timeline: a dot on a connecting line, the step name (with a short sub-
        // line on the current step) and its date on the right
        // Straight, even check / cross marks drawn as shapes (the text symbols looked curved and uneven)
        function jobMarkSVG(kind, px){
          const d = kind === 'x' ? 'M7 7l10 10M17 7L7 17' : 'M5 12.5l4.5 4.5L19 7.5';
          return `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
        }
        function jobTrackerStepRowHTML(label, state, dateText, isFirst, isLast, color, sub){
          const done = state === 'done', cur = state === 'current';
          const upperLine = !isFirst ? `<div style="position:absolute;left:19px;width:2px;top:0;bottom:50%;background:${state === 'upcoming' ? '#e5e7eb' : JOB_TRACKER_TEAL};"></div>` : '';
          const lowerLine = !isLast ? `<div style="position:absolute;left:19px;width:2px;top:50%;bottom:0;background:${done ? JOB_TRACKER_TEAL : '#e5e7eb'};"></div>` : '';
          const dot = done
            ? `<div style="position:absolute;left:11px;top:50%;transform:translateY(-50%);width:18px;height:18px;border-radius:9999px;background:${JOB_TRACKER_TEAL};color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;">${jobMarkSVG('check', 12)}</div>`
            : cur
              ? `<div style="position:absolute;left:10px;top:50%;transform:translateY(-50%);width:20px;height:20px;border-radius:9999px;background:${color};box-shadow:0 0 0 4px ${color}33;"></div>`
              : `<div style="position:absolute;left:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;border-radius:9999px;background:#fff;border:2px solid #d1d5db;"></div>`;
          return `
            <div style="position:relative;padding:11px 12px 11px 42px;border-radius:14px;${cur ? `background:${color}14;` : ''}">
              ${upperLine}${lowerLine}${dot}
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <div class="text-sm ${cur ? 'font-bold' : 'font-medium'} ${state === 'upcoming' ? 'text-gray-400' : 'text-gray-800'}" ${cur ? `style="color:${color};"` : ''}>${escapeHtml(label)}</div>
                  ${cur && sub ? `<div class="text-xs text-gray-500 mt-0.5">${escapeHtml(sub)}</div>` : ''}
                </div>
                ${dateText ? `<div class="text-[11px] text-gray-400 flex-shrink-0 pt-0.5">${escapeHtml(dateText)}</div>` : ''}
              </div>
            </div>`;
        }

        // "Sent to the poster"
        function jobTrackerSubmissionHTML(mine){
          const docs = mine.documents || {};
          const extra = mine.additionalDocuments || [];
          const keys = Object.keys(docs);
          if (!keys.length && !extra.length && !mine.coverNote) return '';
          const row = (label, name) => `<div class="op-row"><span class="ic">${opIcon('doc')}</span><span class="tx"><b>${escapeHtml(name || label)}</b><small>${escapeHtml(label)}</small></span></div>`;
          return `<div class="op-lbl">Sent to the poster${mine.appliedAt ? ', ' + escapeHtml(fmtJobDate(mine.appliedAt)) : ''}</div>
            <div class="op-rows">${keys.map(id => row(jobDocLabel(id), docs[id].fileName)).join('')}${extra.map(d => row('Other document', d.fileName)).join('')}</div>
            ${mine.coverNote ? `<div class="op-body" style="margin-top:8px;">${escapeHtml(mine.coverNote)}</div>` : ''}`;
        }

        // Messages the poster sent to this applicant (also delivered as notifications).
        function jobTrackerMessagesHTML(mine){
          if (!mine || !(mine.messages || []).length) return '';
          return `
            <div class="mb-4">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1">Messages from the poster</div>
              <div style="border-top:1px solid #eef0f3;border-bottom:1px solid #eef0f3;">${jobMessagesListHTML(mine, '')}</div>
            </div>`;
        }

        function jobApplicationTrackerHTML(job){
          const mine = (job.applicants || []).find(a => a.id === currentUserId) || {};
          const status = myJobApplicantStatus(job);
          const note = (jobApplications[job.id] || {}).statusNote || '';
          const terminalMeta = JOB_TERMINAL_META[status];
          const days = mine.appliedAt ? Math.max(0, Math.floor((Date.now() - mine.appliedAt) / 864e5)) : null;
          const msgs = (mine.messages || []).length;
          const cells = [[mine.appliedAt ? escapeHtml(fmtJobDate(mine.appliedAt)) : '—', 'Applied'], [days === null ? '—' : days + (days === 1 ? ' day' : ' days'), 'Since applying'], [String(msgs), msgs === 1 ? 'Message' : 'Messages']];
          const lastUpdate = mine.statusUpdatedAt || mine.appliedAt;
          let card;
          if (terminalMeta) {
            const cls = status === 'offer_accepted' ? 'ok' : (status === 'rejected' ? 'no' : '');
            card = cxqCardHTML({ title: status === 'rejected' ? 'Not selected' : terminalMeta.label, sub: terminalMeta.message + (lastUpdate ? ', ' + escapeHtml(fmtJobDate(lastUpdate)) : ''),
              right: status === 'offer_accepted' ? opIcon('check') : '', rightCls: cls, cells });
          } else {
            const steps = JOB_PIPELINE_ORDER.filter(k => k !== 'saved');
            const idx = Math.max(0, steps.indexOf(status));
            const meta = JOB_PIPELINE_META[status] || JOB_PIPELINE_META.applied;
            const short = { under_review: 'Review', shortlisted: 'Shortlist' };
            card = `<div class="cxq-card op-card">
              <div class="top"><span class="tx"><b>${escapeHtml(meta.label)}</b><small>${escapeHtml(meta.message || '')}${lastUpdate ? ', updated ' + escapeHtml(fmtJobDate(lastUpdate)) : ''}</small></span><span class="pc">${idx + 1}<i>/${steps.length}</i></span></div>
              <div class="op-track"><i style="width:${Math.round((idx + 0.5) / steps.length * 100)}%"></i></div>
              <div class="op-steps">${steps.map((k, i) => `<span class="${i === idx ? 'on' : ''}">${short[k] || JOB_PIPELINE_META[k].label}</span>`).join('')}</div>
              <div class="row">${cells.map(c => `<div class="cell"><b>${c[0]}</b><span>${c[1]}</span></div>`).join('')}</div>
              ${status !== 'offer' ? opActs([msgs ? `<button class="act" onclick="document.getElementById('op-msgs-${job.id}')?.scrollIntoView({behavior:'smooth',block:'center'})">Messages</button>` : '', `<button class="act red" onclick="applicantWithdrawApplication('${job.id}')">Withdraw</button>`]) : ''}
            </div>`;
          }
          const offer = status === 'offer' ? cxqCardHTML({ title: 'You have an offer', sub: escapeHtml(job.org || 'The poster') + ' offered you this ' + escapeHtml((job.type || 'opportunity').toLowerCase()) + '. Would you like to take it?' }).replace(/<\/div>\s*$/, opActs([`<button class="act grn" onclick="applicantRespondToOffer('${job.id}', true)">Accept</button>`, `<button class="act red" onclick="applicantRespondToOffer('${job.id}', false)">Decline</button>`]) + '</div>') : '';
          return `<div class="op-tracker">
              <div class="op-sec" style="margin-top:22px;">Your application</div>
              ${card}${offer}
              ${jobInterviewCardHTML(job, mine, false)}
              <div id="op-msgs-${job.id}">${jobTrackerMessagesHTML(mine)}</div>
              ${jobTrackerSubmissionHTML(mine)}
              <div class="op-lbl">Your notes</div>
              <textarea oninput="updateJobStatusNote('${job.id}', this.value)" placeholder="e.g. Phone screen scheduled for Thursday" rows="2" class="op-in bg-transparent">${escapeHtml(note)}</textarea>
            </div>`;
        }

        // Applicant answers an "Offer opportunity" from the poster: accept it, or reject it
        // (recorded as withdrawn at the Offer stage)
        function applicantRespondToOffer(jobId, accept){
          const job = findJob(jobId);
          if (!job) return;
          const mine = (job.applicants || []).find(a => a.id === currentUserId);
          if (!mine || (mine.status || 'applied') !== 'offer') return;
          const run = async function(){
            const before = { status: mine.status, statusStage: mine.statusStage, statusUpdatedAt: mine.statusUpdatedAt };
            mine.status = accept ? 'offer_accepted' : 'withdrawn';
            mine.statusStage = 'offer';
            mine.statusUpdatedAt = Date.now();
            try { openJobDetail(job.id); } catch (e) {}
            const saved = await saveApplicantRemote(job, mine);
            if (!saved) { Object.assign(mine, before); try { openJobDetail(job.id); } catch (e) {} openAppAlertModal("Your answer didn't save. Check your connection and try again."); return; }
            if (job.createdByUserId) {
              notifyUserRemote(job.createdByUserId, {
                type: 'application_status',
                title: accept ? 'Opportunity accepted' : 'Opportunity rejected',
                message: (mine.name || 'An applicant') + (accept ? ' accepted' : ' rejected') + ' your offer for "' + job.title + '".',
                jobId: job.id,
              });
            }
          };
          openAppConfirmModal(
            accept ? 'Accept this opportunity?' : 'Reject this opportunity?',
            accept ? 'The poster will be told you accepted.' : "The poster will be told you turned it down. This can't be undone.",
            accept ? 'Accept' : 'Reject',
            run
          );
        }

        // Applicant pulls out of an application that is still in progress
        function applicantWithdrawApplication(jobId){
          const job = findJob(jobId); if (!job) return;
          const mine = (job.applicants || []).find(a => a.id === currentUserId);
          if (!mine || ['rejected', 'withdrawn', 'offer_accepted', 'offer'].includes(mine.status || 'applied')) return;
          openAppConfirmModal('Withdraw your application?', 'The poster will be told you withdrew. You can apply again later if the listing is still open.', 'Withdraw', async function(){
            const before = { status: mine.status, statusStage: mine.statusStage, statusUpdatedAt: mine.statusUpdatedAt };
            mine.statusStage = JOB_PIPELINE_ORDER.indexOf(mine.status || 'applied') > 0 ? mine.status : 'applied';
            mine.status = 'withdrawn'; mine.statusUpdatedAt = Date.now();
            const saved = await saveApplicantRemote(job, mine);
            if (!saved) { Object.assign(mine, before); openAppAlertModal("That didn't save. Check your connection and try again."); }
            else {
              const owner = job.createdByUserId || oppOwners[job.id];
              if (owner) notifyUserRemote(owner, { type: 'application_status', title: 'Application withdrawn', message: (mine.name || 'An applicant') + ' withdrew from "' + job.title + '".', jobId: job.id });
            }
            try { openJobDetail(job.id); } catch (e) {}
          });
        }

        function findJob(id){
          // courses from the catalog (not posted as a listing) can be saved too, so look there as well
          return allJobs().find(j => j.id === id) || allExploreCards().find(j => j.id === id && j.isCatalogCourse);
        }

        function findExploreCard(id){
          return allExploreCards().find(j => j.id === id);
        }

        function jobBucketFor(job){
          if (job.type === 'Course') return jobsData.courses;
          if (job.type === 'Internship') return jobsData.internships;
          if (job.type === 'Scholarship') return jobsData.scholarships;
          if (job.type === 'Other') return jobsData.others;
          return jobsData.opportunities;
        }

        function deleteOpportunity(id){
          const job = findJob(id);
          if (!job || !canCurrentUserManageJob(job)) return;
          const isCourse = job.type === 'Course';
          openAppConfirmModal(
            `Delete "${job.title}"?`,
            isCourse
              ? "This removes the listing from Opportunities so no one new can find or enroll in it. Anyone already enrolled keeps their access and progress in their courses."
              : "This removes this listing for everyone and can't be undone.",
            'Delete',
            function(){
              const bucket = jobBucketFor(job);
              const idx = bucket.indexOf(job);
              if (idx !== -1) bucket.splice(idx, 1);
              // Tell everyone still waiting on an answer before their applications go with the listing
              const waiting = isCourse ? [] : (job.applicants || []).filter(a => a.id && a.id !== currentUserId && !['rejected', 'withdrawn', 'offer_accepted'].includes(a.status || 'applied'));
              // (notices go first: the server only allows them while the listing still exists)
              Promise.all(waiting.map(a => notifyUserRemote(a.id, { type: 'application_status', title: 'Listing removed', message: `"${job.title}" was removed by its poster, so your application is closed.`, jobId: job.id })))
                .finally(() => deleteOpportunityRemote(id));
              if (isCourse && job.courseId) {
                // Soft-delete the linked course instead of removing it outright, so students who already
                // enrolled don't lose access
                archiveCourse(job.courseId);
              }
              if (jobDashboardFromPoster && jobDashboardViewingId === id) { jobDashboardFromPoster = false; openOverlay('posterDashboard'); }
              else if (activeJobId === id || jobDashboardViewingId === id) closeOverlay();
              renderJobMarket();
            }
          );
        }

        function toggleSaveJob(id){
          const job = findJob(id);
          if (!job) return;
          // Remember where the open page is scrolled so re-drawing the lists doesn't throw it back
          // to the top
          const ovEl = document.getElementById('overlay');
          const ovScroller = ovEl && ovEl.querySelector('.overflow-y-auto');
          const ovTop = ovScroller ? ovScroller.scrollTop : 0;
          job.saved = !job.saved;
          const savedIds = readSavedJobIds();
          if (job.saved) savedIds.add(job.id); else savedIds.delete(job.id);
          writeSavedJobIds(savedIds);
          renderJobMarket();
          renderSavedItemsOverlay();
          if (typeof currentOverlayKind !== 'undefined' && (currentOverlayKind === 'careerMatches' || currentOverlayKind === 'careerSaved')) rerenderCareerMatches(true);
          if (ovTop && ovEl) { const sc = ovEl.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = ovTop; }
          // Same pop the post save button does (lists were just redrawn, so animate the fresh buttons)
          document.querySelectorAll('[data-save-job="' + String(id).replace(/"/g, '') + '"]').forEach(btn => {
            const svg = btn.querySelector('svg');
            if (svg) btn.innerHTML = btn.classList.contains('opp-top-save') ? oppTopSaveIcon(job.saved) : Icon(job.saved ? 'bookmark' : 'bookmarkOutline', 'w-5 h-5');
            btn.classList.toggle('is-saved', !!job.saved);
            btn.style.color = btn.classList.contains('opp-top-save') ? '' : job.saved ? ROYAL : (btn.classList.contains('opp-save-btn') ? '#475569' : '#9ca3af');
            if (btn.classList.contains('opp-top-save')) { const l = job.saved ? 'Saved' : 'Save'; btn.title = l; btn.setAttribute('aria-label', l); }
            btn.classList.remove('like-pop', 'like-unpop');
            void btn.offsetWidth;
            btn.classList.add(job.saved ? 'like-pop' : 'like-unpop');
            setTimeout(() => btn.classList.remove('like-pop', 'like-unpop'), 650);
          });
        }

        function jobMatchesSearch(j, q){
          return [j.title, j.sub, j.org, j.description, j.type].filter(Boolean).some(f => f.toLowerCase().includes(q));
        }

        // ---- Job list + job detail screens ----
        // Same centered "Nothing posted yet" message on every Career Space tab
        function careerEmptyHTML(title, hint){
          return `<div class="empty-center"></div>`;
        }
        function careerListOrEmpty(list, title, hint){
          return list.length ? list.map(jobCard).join('') : careerEmptyHTML(title, hint);
        }
        // Phones: Opportunities > Courses. Your own courses come first with progress and the next lesson, then the ones to join
        function myCoursesList(){
          const mine = c => enrolledCourseIds.includes(c.id) || (!!c.createdBy && c.createdBy === currentUserId);
          const rank = c => !enrolledCourseIds.includes(c.id) ? 2 : coursePctOf(c) === 100 ? 1 : 0;
          const last = c => (courseAllItems(c) || []).reduce((n, it) => Math.max(n, courseItemDoneAt(it)), 0);
          return visibleCourses().filter(mine).sort((a, b) => rank(a) - rank(b) || last(b) - last(a));
        }
        // The course you are taking or teaching right now, in a white card like the quiz score card. Nothing current: no card.
        function myCurrentCourses(){
          return myCoursesList().filter(c => enrolledCourseIds.includes(c.id) ? coursePctOf(c) < 100 : !c.archived);
        }
        function myCourseCardHTML(c, total){
          const taking = enrolledCourseIds.includes(c.id), pct = taking ? coursePctOf(c) : 0, done = taking && pct === 100, next = taking && !done ? courseNextItem(c) : null, id = escapeForJsAttr(c.id), n = c.enrolledCount || 0;
          const bt = (label, fn, main) => `<button type="button" class="tc-bt${main ? ' b' : ''}" onclick="event.stopPropagation();${fn}">${label}</button>`;
          const acts = (total > 1 ? bt('See all ' + total, 'switchTab(2)') : '') + (next ? bt(pct ? 'Continue' : 'Start', `openCourseItemDetail('${id}','${escapeForJsAttr(next.id)}')`, true) : '') + (done ? bt('Certificate', `openCourseCertificate('${id}')`) : '');
          return `<div class="tc-card myc" role="button" tabindex="0" onclick="openCourseDetail('${id}')">
            <div class="tc-h"><div class="myc-tx"><small>${done ? 'Completed' : taking ? 'You are taking' : 'You are teaching'}</small><h4>${escapeHtml(c.title || 'Untitled')}</h4><small>${taking ? (next ? escapeHtml('Next: ' + (next.title || 'your next lesson')) : escapeHtml(stitchOrgName(c.org))) : n + (n === 1 ? ' student' : ' students')}</small></div>${taking && !done ? `<span class="tc-pc">${pct}%</span>` : ''}</div>
            ${acts ? `<div class="tc-acts">${acts}</div>` : ''}
          </div>`;
        }
        function phoneCoursesHTML(){
          const ids = myCoursesList().map(c => c.id), now = myCurrentCourses();
          const more = exploreCourseCards().filter(j => !ids.includes(j.courseId || j.id));
          if (!now.length) return courseListBySubject(more);
          return myCourseCardHTML(now[0], ids.length) + courseListBySubject(more);
        }
        function jobsContent(){
          const q = careerSearchQuery.trim().toLowerCase();
          if (q) {
            const matches = allExploreCards().filter(j => jobMatchesSearch(j, q));
            return matches.length
              ? matches.map(jobCard).join('')
              : `<div class="bg-white rounded-3xl p-8 text-center text-gray-500 text-sm">No opportunities match "${escapeHtml(careerSearchQuery.trim())}".</div>`;
          }
          if (jobsSub === 'all') {
            const cards = allExploreCards();
            return cards.length
              ? cards.map(jobCard).join('')
              : careerEmptyHTML();
          }
          if (jobsSub === 'opportunities') return careerListOrEmpty(jobsData.opportunities.filter(j => !isOpportunityDeadlinePassed(j)));
          if (jobsSub === 'internships') return careerListOrEmpty(jobsData.internships.filter(j => !isOpportunityDeadlinePassed(j)));
          if (jobsSub === 'courses') return window.innerWidth < 1100 ? phoneCoursesHTML() : courseListBySubject(exploreCourseCards());
          if (jobsSub === 'scholarships') {
            const scholarships = jobsData.scholarships.filter(j => !isOpportunityDeadlinePassed(j));
            return careerListOrEmpty(scholarships);
          }
          if (jobsSub === 'others') {
            const others = jobsData.others.filter(j => !isOpportunityDeadlinePassed(j));
            return careerListOrEmpty(others);
          }
          if (jobsSub === 'saved') {
            const savedJobs = allExploreCards().filter(j => j.saved);
            return savedJobs.length
              ? savedJobs.map(jobCard).join('')
              : '<div class="myc-none">Nothing saved yet. Tap the bookmark on a listing to keep it here.</div>';
          }
          const appliedJobs = allJobs().filter(j => isJobApplied(j));
          return appliedJobs.length
            ? appliedJobs.map(jobCard).join('')
            : careerEmptyHTML("You haven't applied to anything yet", 'Browse opportunities to get started');
        }

        function jobCard(job){
          // Flat row separated by a faint line (no card/cover)
          return `
            <div onclick="${job.isCatalogCourse ? `openCourseDetail('${job.id}')` : `openJobOrClassroom('${job.id}')`}" class="career-job-row relative cursor-pointer" style="padding:16px 4px;border-bottom:1px solid rgba(0,0,0,0.07);">
              <div class="flex items-center gap-4 relative">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-1.5">
                    <div class="text-sm truncate text-gray-800" style="font-weight:400;">${escapeHtml(job.title)}</div>
                    ${jobStatusBadge(job)}
                  </div>
                  <div class="text-xs text-gray-400 truncate" style="margin-top:2px;font-family:'Gendy','Montserrat',sans-serif;">${job.type === 'Course' ? escapeHtml(stitchOrgName(job.sub)) : job.sub}, ${job.deadline}</div>
                </div>
                ${`<button onclick="event.stopPropagation(); toggleSaveJob('${job.id}')" data-save-job="${job.id}" class="like-tap save-tap flex-shrink-0 p-1 opp-card-save${job.saved ? ' is-saved' : ''}" style="color:${job.saved ? ROYAL : '#9ca3af'};">${Icon(job.saved ? 'bookmark' : 'bookmarkOutline','w-5 h-5')}</button>`}
              </div>
            </div>`;
        }

        function jobsSubTab(k){
          jobsSub = k;
          careerIconsSync();
          const filterbar = document.getElementById('career-filterbar');
          if (filterbar) {
            const oldScroller = document.getElementById('career-tabs-scroller');
            const keepLeft = oldScroller ? oldScroller.scrollLeft : 0;
            filterbar.innerHTML = careerFilterPillsHTML();
            const newScroller = document.getElementById('career-tabs-scroller');
            if (newScroller) newScroller.scrollLeft = keepLeft;
          }
          const jobsContentEl = document.getElementById('jobs-content');
          if (jobsContentEl) jobsContentEl.innerHTML = jobsContent();
          scrollActiveCareerTabIntoView();
        }

        let activeJobId = null;
        let jobDetailMenuOpen = false;

        // A poster (or admin) tapping into their own posted opportunity now lands straight on its
        // Dashboard (applicants/enrollees + activity) instead of the public detail view
        // ---- Listing views: each signed-in person counts once per listing (not the poster). Only the
        // poster (and admins) can read the counts. ----
        const oppViewsSent = {};
        let oppViewCounts = {};
        function recordOpportunityView(id){
          if (!id || oppViewsSent[id] || !currentUserId) return;
          const job = findJob(id); if (job && (job.isCatalogCourse || isJobOwnedByCurrentUser(job))) return;
          oppViewsSent[id] = true;
          const sb = getSupabaseClient(); if (!sb) return;
          sb.rpc('record_opportunity_view', { p_id: id }).then(() => {}, () => { delete oppViewsSent[id]; });
        }
        async function loadOpportunityViewCounts(){
          const sb = getSupabaseClient(); if (!sb || !currentUserId) return;
          try {
            const { data, error } = await sb.rpc('my_opportunity_view_counts');
            if (error || !Array.isArray(data)) return;
            const next = {}; data.forEach(r => { next[r.opportunity_id] = Number(r.views) || 0; });
            const changed = JSON.stringify(next) !== JSON.stringify(oppViewCounts);
            oppViewCounts = next;
            if (changed && typeof currentOverlayKind !== 'undefined') {
              if (currentOverlayKind === 'jobDashboard' && typeof rerenderJobDashboard === 'function') rerenderJobDashboard();
            }
          } catch (e) {}
        }
        function oppViewsOf(id){ return oppViewCounts[id] || 0; }

        function openJobDetail(id){
          const job = findJob(id);
          if (job && isJobOwnedByCurrentUser(job)) {
            openJobDashboard(id);
            return;
          }
          activeJobId = id;
          jobDetailMenuOpen = false;
          if (!job) oppLoadingIds[id] = true;
          openOverlay('jobDetail');
          recordOpportunityView(id);
          if (!job) oppEnsureLoaded(id);
          else if (job._coverStripped && !job.coverImage) oppEnsureCover(id);
        }
        // Listings saved with the picture inside the row hide it from the list for speed;
        // fetch that one picture when the listing is opened so everyone sees the banner
        // Listing pictures are fetched as soon as the listings arrive (while signing in), so an opened listing already has its
        // picture. The images are kept, so the browser does not have to decode them again.
        const oppCoverWarm = new Map();
        function warmOpportunityCovers(rows){
          try { if (navigator.onLine === false || (navigator.connection && navigator.connection.saveData)) return; } catch (e) {}
          (rows || []).slice(0, 24).forEach(job => {
            const src = job && job.coverImage;
            if (!src || typeof src !== 'string' || src.indexOf('http') !== 0 || oppCoverWarm.has(src)) return;
            const im = new Image(); oppCoverWarm.set(src, im);
            im.onload = () => { if (im.decode) im.decode().catch(() => {}); };
            im.onerror = () => { oppCoverWarm.delete(src); };   // tried again with the next refresh
            im.src = src;
          });
        }
        const oppCoverFetching = {};
        async function oppEnsureCover(id){
          if (oppCoverFetching[id]) return;
          oppCoverFetching[id] = true;
          try {
            const sb = getSupabaseClient();
            if (!sb) return;
            const { data: raw } = await sb.from(OPPORTUNITIES_TABLE).select('data').eq('id', id).maybeSingle();
            const cover = raw && raw.data && raw.data.coverImage;
            const job = findJob(id);
            if (cover && job) {
              job.coverImage = cover;
              if (currentOverlayKind === 'jobDetail' && activeJobId === id) {
                const ov = document.getElementById('overlay');
                if (ov) ov.innerHTML = jobDetailHTML();
              }
            }
          } catch (e) {}
          finally { delete oppCoverFetching[id]; }
        }
        // A listing this device has not received yet (just posted, opened from a notification or link)
        // is fetched from the server instead of showing "no longer available"
        const oppLoadingIds = {};
        async function oppEnsureLoaded(id){
          try { pendingJobRefresh.add(String(id)); clearTimeout(jobRefreshTimer); await flushJobRefresh(); } catch (e) {}
          delete oppLoadingIds[id];
          if (currentOverlayKind === 'jobDetail' && activeJobId === id) {
            const job = findJob(id);
            if (job && isJobOwnedByCurrentUser(job)) { openJobDashboard(id); return; }
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = jobDetailHTML();
            if (job && job._coverStripped && !job.coverImage) oppEnsureCover(id);
          }
        }

        // Edit / Delete menus on the listing pages open as a bottom sheet that pulls up from below
        // (same look as the Career Space menu), instead of a small dropdown by the header
        function closeJobSheetMenu(){
          const d = document.getElementById('job-sheet-menu'), b = document.getElementById('job-sheet-backdrop');
          if (d) d.remove();
          if (b) b.remove();
        }
        function openJobSheetMenu(job){
          closeJobSheetMenu();
          const isCourse = job.type === 'Course';
          const wrap = document.createElement('div');
          wrap.innerHTML = `
            <div id="job-sheet-backdrop" onclick="closeJobSheetMenu()" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div id="job-sheet-menu" class="bg-white" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;padding:10px 0 calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 30px rgba(0,0,0,.18);animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);max-width:640px;margin:0 auto;">
              ${careerMenuRowHTML(`closeJobSheetMenu(); openEditOpportunity('${job.id}')`, 'edit', 'Edit')}
              ${careerMenuRowHTML(`closeJobSheetMenu(); deleteOpportunity('${job.id}')`, 'trash', 'Delete ' + (isCourse ? 'course' : 'listing'), 'text-red-500')}
            </div>`;
          while (wrap.firstElementChild) document.body.appendChild(wrap.firstElementChild);
        }

        // Phones: edit and delete are icons in the header of your own listing
        function jobOwnerIcons(job){ return [['edit', 'Edit', `openEditOpportunity('${job.id}')`], ['trash', 'Delete', `deleteOpportunity('${job.id}')`]]; }
        function toggleJobDetailMenu(){
          if (document.getElementById('job-sheet-menu')) { closeJobSheetMenu(); return; }
          const job = findJob(activeJobId);
          if (job) openJobSheetMenu(job);
        }

        function jobDetailMenuDropdownHTML(job){ return ''; }

        // ---- Report a listing ----
        let reportOppTargetId = null;
        let reportOppReason = '';      // the category picked from the list (required)
        let reportOppDetails = '';     // optional free-text, typed separately from the category
        const REPORT_REASON_CHIPS = ['Spam or scam', 'Misleading info', 'Inappropriate content', 'Not a real opportunity'];

        function openReportOpportunity(id){
          reportOppTargetId = id;
          reportOppReason = '';
          reportOppDetails = '';
          openOverlay('reportOpportunity');
        }

        function reportOppChipStyle(on){
          return on
            ? `display:block;padding:14px 18px;margin-bottom:8px;border-radius:9999px;transition:background .15s ease,border-color .15s ease;background:rgba(65,105,225,0.10);border:1.5px solid ${ROYAL};`
            : 'display:block;padding:14px 18px;margin-bottom:8px;border-radius:9999px;transition:background .15s ease,border-color .15s ease;background:transparent;border:1.5px solid transparent;';
        }

        function setReportOppReasonChip(chip){
          reportOppReason = chip;
          // Only restyle the rows
          document.querySelectorAll('#overlay [data-report-chip]').forEach(btn => {
            const on = btn.getAttribute('data-report-chip') === chip;
            btn.setAttribute('style', reportOppChipStyle(on));
            const label = btn.querySelector('span');
            if (label) label.className = on ? 'font-semibold grad-text' : 'text-gray-600';
          });
          const hint = document.getElementById('report-opp-select-label');
          if (hint) hint.style.color = '';
        }

        function updateReportOppReason(value){
          reportOppDetails = value;
        }

        let reportOppSubmitInFlight = false;

        async function submitOpportunityReport(){
          if (reportOppSubmitInFlight || !reportOppTargetId) return;
          if (!reportOppReason) {
            const hint = document.getElementById('report-opp-select-label');
            if (hint) { hint.style.color = '#ef4444'; hint.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
            openAppAlertModal('Please select one reason for your report.');
            return;
          }
          reportOppSubmitInFlight = true;
          const btn = document.getElementById('report-opp-submit-btn');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; btn.innerHTML = 'Sending…'; }
          try {
            const sb = getSupabaseClient();
            const myId = await getCurrentUserId();
            if (!sb || !myId) { openAppAlertModal("Couldn't send your report. Please try again."); return; }
            const details = (reportOppDetails || '').trim();
            // Admins see the chosen category AND anything extra the reporter wrote.
            const reasonText = details ? `${reportOppReason}\n${details}` : reportOppReason;
            const { error } = await sb.from(OPPORTUNITY_REPORTS_TABLE).insert({
              opportunity_id: reportOppTargetId,
              reported_by: myId,
              reason: reasonText,
            });
            if (error) { openAppAlertModal("Couldn't send your report. Please try again."); return; }
            notifyAllAdminsRemote({
              type: 'opportunity_reported',
              title: 'Listing reported',
              message: `A listing was reported on Career Space (${reportOppReason}). Review it on the Admin Dashboard.`,
              jobId: reportOppTargetId,
            });
            openJobDetail(reportOppTargetId);
            openAppAlertModal('Thanks -- an admin will take a look.');
          } catch (e) {
            console.warn('Submitting report threw an error:', e);
            openAppAlertModal("Couldn't send your report. Please try again.");
          } finally { reportOppSubmitInFlight = false; }
        }

        function reportOpportunityHTML(){
          const job = findJob(reportOppTargetId);
          // Reasons are a spaced-out list (no circles). The chosen one is wrapped in a pill.
          const reasonRows = REPORT_REASON_CHIPS.map(chip => {
            const on = reportOppReason === chip;
            return `<button data-report-chip="${escapeHtml(chip)}" onclick="setReportOppReasonChip('${escapeForJsAttr(chip)}')" class="w-full text-left text-sm jb-pill" style="${reportOppChipStyle(on)}"><span class="${on ? 'font-semibold grad-text' : 'text-gray-600'}">${escapeHtml(chip)}</span></button>`;
          }).join('');
          return `
            ${overlayHeader('Report listing', '20px', null, null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Report listing']] })}
            <div class="flex-1 overflow-y-auto px-5" style="padding-top:6px;padding-bottom:20px;">
              <div class="max-w-2xl mx-auto">
                ${job ? `<div class="text-sm text-gray-500 mb-3 text-center">Reporting "<span class="font-semibold text-gray-800">${escapeHtml(job.title)}</span>"</div>` : ''}
                <div style="margin:14px 0 22px;">
                  <label id="report-opp-select-label" class="text-xs font-bold uppercase tracking-wide text-gray-400 block" style="margin:0 0 8px 18px;">Select one <span style="color:#ef4444;">*</span></label>
                  ${reasonRows}
                </div>
                <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Tell us more (optional)</label>
                <textarea id="report-opp-textarea" oninput="updateReportOppReason(this.value)" placeholder="What's wrong with this listing?" rows="4" class="w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none resize-none">${escapeHtml(reportOppDetails)}</textarea>
              </div>
            </div>
            <div class="flex-shrink-0 w-full px-5" style="padding-top:10px;padding-bottom:max(22px, env(safe-area-inset-bottom));">
              <div class="max-w-2xl mx-auto">
                <button id="report-opp-submit-btn" onclick="submitOpportunityReport()" class="pill-cta w-full inline-flex items-center justify-center text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">Submit report</button>
              </div>
            </div>`;
        }

        // ---- Poster Dashboard ----
        let posterDashboardRange = 14;
        let jobDashboardFromPoster = false;

        function myPostedJobs(){
          return allJobs().filter(isJobOwnedByCurrentUser);
        }

        function canSeePosterDashboard(){
          return currentUserPosterStatus === 'approved' || myPostedJobs().length > 0;
        }

        // The Dashboard is for everyone (except it is not the Admin Dashboard): their listings if
        // they post, their wallet if they are an approved creator, and their receipts
        let dashboardTab = null;
        function dashboardTabs(){
          const t = [];
          if (canSeePosterDashboard()) t.push(['listings', 'Listings']);
          if (typeof currentUserCreatorStatus !== 'undefined' && (currentUserCreatorStatus === 'approved' || currentUserCreatorStatus === 'suspended')) t.push(['wallet', 'Wallet']);
          t.push(['receipts', 'Receipts']);
          if (t.length > 1) t.unshift(['overview', 'Overview']);
          return t;
        }
        function dashMoney(n){
          const v = Number(n || 0) / (typeof CREATOR_AMOUNT_DIVISOR !== 'undefined' ? CREATOR_AMOUNT_DIVISOR : 1);
          return '₵' + (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
        }
        function dashboardOverviewBodyHTML(){
          const isCreator = typeof currentUserCreatorStatus !== 'undefined' && (currentUserCreatorStatus === 'approved' || currentUserCreatorStatus === 'suspended');
          let html = '';
          if (isCreator && typeof walletState !== 'undefined') {
            const b = walletState.loaded ? walletBalances() : { available: 0, pending: 0, lifetime: 0 };
            const paid = (walletState.payments || []).filter(x => x.status === 'paid');
            const weekAgo = Date.now() - 7 * 86400000;
            const week = paid.filter(x => x.paid_at && new Date(x.paid_at).getTime() >= weekAgo).reduce((n, x) => n + Number(x.creator_net || 0), 0);
            html += walletBalanceCardHTML(b, { title: 'Wallet', cells: [[dashMoney(week), 'This week'], [dashMoney(b.pending), 'Pending'], [dashMoney(b.lifetime), 'Lifetime']], seeWallet: "setDashboardTab('wallet')" });
            if (walletState.loaded) {
              try { const ch = chartColumnsCardHTML('', chartTimeline(paid, x => x.paid_at, x => Number(x.creator_net || 0) / CREATOR_AMOUNT_DIVISOR, 8, 7), '#1e90ff', chartCompact, 'Last 8 weeks'); if (ch) html += `<div class="op-sec">Your earnings</div>` + ch; } catch (e) {}
              const recent = paid.slice(0, 3);
              if (recent.length) html += `<div class="op-sec">Recent sales</div>` + recent.map(x => walletRowHTML('money', escapeHtml(typeof creatorProductName === 'function' ? creatorProductName(x.product_type, x.product_id) : 'Sale'), `${escapeHtml(personName(walletState.people || {}, x.buyer_id))}, ${creatorDate(x.paid_at)}`, `<span class="op-st grn">+${dashMoney(x.creator_net)}</span>`)).join('');
            }
          }
          if (canSeePosterDashboard()) {
            const mine = myPostedJobs();
            const open = mine.filter(j => !(j.type !== 'Course' && isOpportunityDeadlinePassed(j)));
            const views = mine.reduce((n, j) => n + oppViewsOf(j.id), 0), people = mine.reduce((n, j) => n + (j.applicants || []).length, 0);
            const fresh = mine.reduce((n, j) => n + (j.type === 'Course' ? 0 : (j.applicants || []).filter(a => (a.status || 'applied') === 'applied').length), 0);
            html += `<div class="op-sec">Your listings</div><button class="op-prow" onclick="${currentOverlayKind === 'adminDashboard' ? 'setAdminMyDashTab' : 'setDashboardTab'}('listings')"><span class="op-ric">${opIcon('briefcase')}</span><span class="tx"><b>${open.length} open, ${mine.length - open.length} closed</b><small>${views} views, ${people} ${people === 1 ? 'applicant' : 'applicants'}</small></span>${fresh ? `<span class="op-st">${fresh} new</span>` : ''}<span class="op-chev">${opIcon('chev')}</span></button>`;
          }
          return html ? `<div class="op-pg">${html}</div>` : '<div class="op-empty">Nothing to show yet.</div>';
        }
        function openDashboard(tab){
          posterDashboardRange = 14;
          jobDashboardFromPoster = false;
          dashboardTab = tab || null;
          openOverlay('posterDashboard');
          dashboardLoadTab();
        }
        function openPosterDashboard(){ openDashboard(null); }
        // From the Admin Dashboard's "My Dashboard" pill: the back arrow returns to the Admin
        // Dashboard
        function openDashboardFromAdmin(){ openDashboard(null); overlayReturnTo = 'adminDashboard'; }
        // Fetches whatever the open tab needs (the pages that own that data do the loading and re-
        // draw us)
        function dashboardLoadTab(){
          const tabs = dashboardTabs();
          if (!tabs.some(([k]) => k === dashboardTab)) dashboardTab = tabs[0][0];
          if ((dashboardTab === 'wallet' || dashboardTab === 'overview') && typeof loadCreatorWallet === 'function' && typeof currentUserCreatorStatus !== 'undefined' && (currentUserCreatorStatus === 'approved' || currentUserCreatorStatus === 'suspended')) loadCreatorWallet();
          if (dashboardTab === 'receipts' && typeof loadReceipts === 'function') loadReceipts();
        }
        function setDashboardTab(k){
          dashboardTab = k;
          const ov = document.getElementById('overlay');
          if (ov) { ov.innerHTML = posterDashboardHTML(); const sc = ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = 0; }
          dashboardLoadTab();
        }

        function setPosterDashboardRange(n){
          posterDashboardRange = n;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = posterDashboardHTML();
        }

        function openPosterListing(id){
          jobDashboardFromPoster = true;
          openJobDashboard(id, true);
        }

        // Back from a listing's Overview goes to the Poster Dashboard it was opened from.
        function jobDashboardBack(fromPopState){
          if (jobDashboardFromPoster) {
            jobDashboardFromPoster = false;
            if (fromPopState) overlayHistoryPushed = false;
            openOverlay('posterDashboard');
            return;
          }
          if (fromPopState) closeOverlay(true); else overlayGoBack();
        }

        function posterDashboardChartHTML(days, apps, updates){
          const W = 320, H = 150, padL = 26, padR = 6, padT = 10, padB = 24;
          const maxV = Math.max(1, ...apps, ...updates);
          const top = Math.max(2, Math.ceil(maxV / 2) * 2);
          const cw = W - padL - padR, ch = H - padT - padB;
          const n = days.length, slot = cw / n, bw = Math.max(2, Math.min(9, slot * 0.34));
          const y = v => padT + ch - (v / top) * ch;
          let g = '';
          [0, top / 2, top].forEach(t => {
            g += `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" stroke="#e5e7eb" stroke-width="1"/><text x="${padL - 5}" y="${y(t) + 3}" font-size="9" fill="#9ca3af" text-anchor="end">${Math.round(t)}</text>`;
          });
          const step = n > 14 ? 5 : (n > 7 ? 2 : 1);
          days.forEach((d, i) => {
            const cx = padL + slot * i + slot / 2;
            if (apps[i]) g += `<rect x="${cx - bw - 0.5}" y="${y(apps[i])}" width="${bw}" height="${Math.max(1, padT + ch - y(apps[i]))}" rx="2" fill="${NAVY}"/>`;
            if (updates[i]) g += `<rect x="${cx + 0.5}" y="${y(updates[i])}" width="${bw}" height="${Math.max(1, padT + ch - y(updates[i]))}" rx="2" fill="${JOB_TRACKER_TEAL}"/>`;
            if (i % step === 0 || i === n - 1) g += `<text x="${cx}" y="${H - 8}" font-size="9" fill="#9ca3af" text-anchor="middle">${d.getDate()}</text>`;
          });
          return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Applications and status updates per day" style="display:block;">${g}</svg>`;
        }

        let posterListTab = 'open';
        function setPosterListTab(k){ posterListTab = k; const ov = document.getElementById('overlay'); if (ov) ov.innerHTML = posterDashboardHTML(); }
        function sharePosterListings(){
          const open = myPostedJobs().filter(j => !(j.type !== 'Course' && isOpportunityDeadlinePassed(j)));
          if (!open.length) { openAppAlertModal('You have no open listings to share right now.'); return; }
          openOpMenu('Share a listing', open.slice(0, 12).map(j => ({ onclick: `closeOpMenu();shareOpportunityLink('${j.id}')`, icon: 'copy', label: escapeHtml(j.title || 'Listing') })));
        }
        function posterListingsBodyHTML(){
          const jobs = myPostedJobs();
          const drafts = oppDraftsAll();
          const isCourseJob = j => j.type === 'Course';
          if (!jobs.length && !drafts.length) {
            return `
                ${ghostEmptyHTML("You haven't posted anything yet. Your listings and how they're doing will show up here.", ghostSample(() => [0, 1].map(i => jobCard({ id: 'ghost' + i, title: 'Sample listing title', company: 'Company', type: 'Job', applicants: [] }, true)).join('')))}
              <div style="margin-top:auto;padding-top:1rem;"><button onclick="openPostOpportunity()" class="op-btn">New listing</button></div>`;
          }
          let views = 0, people = 0, interviews = 0, viewersApplied = 0;
          jobs.forEach(j => { views += oppViewsOf(j.id); const a = j.applicants || []; people += a.length; interviews += a.filter(x => ['interview', 'offer', 'offer_accepted'].indexOf(x.status || 'applied') !== -1).length; });
          const pct = (x, y) => y ? Math.min(100, Math.round(x / y * 100)) + '%' : '—';
          const open = jobs.filter(j => !(j.type !== 'Course' && isOpportunityDeadlinePassed(j))), closed = jobs.filter(j => (j.type !== 'Course' && isOpportunityDeadlinePassed(j)));
          const tabs = [['open', 'Open', open.length], ['closed', 'Closed', closed.length], ['drafts', 'Drafts', drafts.length]];
          if (!tabs.some(t => t[0] === posterListTab)) posterListTab = 'open';
          const newOf = j => (j.applicants || []).filter(a => (a.status || 'applied') === 'applied').length;
          const row = j => {
            const n = newOf(j), c = (j.applicants || []).length, course = isCourseJob(j);
            const when = course ? (j.deadline || 'Self-paced') : ((j.type !== 'Course' && isOpportunityDeadlinePassed(j)) ? 'Closed' : 'Closes ' + ((j.deadline || '').replace(/^Deadline\s+/i, '') || '—'));
            return `<button class="op-prow" onclick="openPosterListing('${j.id}')"><span class="tx"><b>${escapeHtml(j.title)}</b><small>${escapeHtml(when)}, ${oppViewsOf(j.id)} views, ${c} ${course ? 'enrolled' : (c === 1 ? 'applicant' : 'applicants')}</small></span>${n && !course ? `<span class="op-st">${n} new</span>` : ''}<span class="op-chev">${opIcon('chev')}</span></button>`;
          };
          const draftRow = r => `<div class="op-prow"><button class="tx" style="text-align:left;" onclick="openOppDraft('${r.id}')"><b>${escapeHtml((r.draft && r.draft.title) || 'Untitled listing')}</b><small>Draft, saved ${escapeHtml(fmtJobDate(r.at))}, step ${(r.page || 0) + 1} of 3</small></button><span class="op-st gry">Draft</span><button class="op-link" onclick="deleteOppDraft('${r.id}')">Delete</button></div>`;
          const list = posterListTab === 'drafts' ? drafts.map(draftRow).join('') : (posterListTab === 'closed' ? closed : open).map(row).join('');
          const needs = [];
          jobs.forEach(j => { if (isCourseJob(j)) return; (j.applicants || []).forEach(a => { const st = a.status || 'applied'; if (st === 'applied') needs.push({ j, a, t: 'New applicant', ts: a.appliedAt }); else if (st === 'offer_accepted' && Date.now() - (a.statusUpdatedAt || 0) < 7 * 864e5) needs.push({ j, a, t: 'Accepted your offer', ts: a.statusUpdatedAt }); }); });
          needs.sort((x, y) => (y.ts || 0) - (x.ts || 0));
          return `<div class="op-pg">
              <div class="cxq-card op-card" style="margin-top:4px;"><div class="top"><span class="tx"><b>All listings</b><small>${open.length} open, ${closed.length} closed${drafts.length ? ', ' + drafts.length + (drafts.length === 1 ? ' draft' : ' drafts') : ''}</small></span></div>
                <div class="row"><div class="cell"><b>${views}</b><span>Views</span></div><div class="cell"><b>${people}</b><span>Applicants ${pct(people, views)}</span></div><div class="cell"><b>${interviews}</b><span>Interviews ${pct(interviews, people)}</span></div></div>
                ${opActs([`<button class="act" onclick="openPostOpportunity()">New listing</button>`, `<button class="act" onclick="sharePosterListings()">Share</button>`])}</div>
              <div class="op-pills" style="margin:16px 0 4px;">${tabs.map(([k, l, n]) => `<button class="op-pill op-tab${posterListTab === k ? ' on' : ''}" onclick="setPosterListTab('${k}')">${l}${n ? ' ' + n : ''}</button>`).join('')}</div>
              ${list || `<div class="op-empty">${posterListTab === 'drafts' ? 'No drafts. Use Save as draft in a new listing to finish it later.' : (posterListTab === 'closed' ? 'No closed listings.' : 'No open listings right now.')}</div>`}
              ${needs.length ? `<div class="op-sec" style="margin-top:22px;">Needs you</div>${needs.slice(0, 6).map(x => `<button class="op-prow" onclick="openPosterListing('${x.j.id}');setTimeout(function(){openJobDashboardApplicant('${x.a.id}')},0)">${jobApplicantAvatarHTML(x.a, 'w-11 h-11', 'w-5 h-5')}<span class="tx"><b>${escapeHtml(x.a.name || 'Applicant')}</b><small>${escapeHtml(x.t)}, ${escapeHtml(x.j.title)}</small></span><span class="op-chev">${opIcon('chev')}</span></button>`).join('')}` : ''}
            </div>`;
        }

        // The Dashboard page: a header, tabs (only when there is more than one), and the open
        // tab's content
        function posterDashboardHTML(){
          const tabs = dashboardTabs();
          if (!tabs.some(([k]) => k === dashboardTab)) dashboardTab = tabs[0][0];
          const body = dashboardTab === 'overview' ? dashboardOverviewBodyHTML()
            : dashboardTab === 'listings' ? posterListingsBodyHTML()
            : dashboardTab === 'wallet' ? creatorWalletBodyHTML()
            : receiptsBodyHTML();
          const pills = tabs.length > 1 ? `
            <div class="op-pills" style="margin:0 0 6px;">
              ${tabs.map(([k, label]) => `<button onclick="setDashboardTab('${k}')" class="op-pill op-tab${dashboardTab === k ? ' on' : ''}">${label}</button>`).join('')}
            </div>` : '';
          return `
            <div class="flex-1 overflow-y-auto px-5 flex flex-col bg-white dash-page" style="padding-bottom:60px;">
              <div class="flex-shrink-0 -mx-5" style="margin:0 -1.25rem 10px;">${overlayHeader('Dashboard', '20px', null, null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Dashboard']] })}</div>
              <div class="max-w-2xl mx-auto w-full flex flex-col flex-1">
                ${pills}
                ${body}
                ${(dashboardTab === 'overview' || tabs.length === 1) ? dashboardAnalyticsHTML() : ''}
              </div>
            </div>`;
        }

        // Analytics for everything the user has (activity, courses, spaces), shown under the Dashboard
        // as flat graphs in the blue palette. Download buttons are on the individual pages.
        const DASH_BLUES = { red:'#1e90ff', blue:'#4169e1', green:'#0a2540', amber:'#7cc4ff', purple:'#7c8cf5', cyan:'#38bdf8', pink:'#5b8def', gray:'#cdd5e2' };
        function dashboardAnalyticsSectionHTML(title, sub, inner){
          return `
            <div style="margin-top:26px;padding-top:20px;border-top:1px solid #eef0f4;">
              <div class="op-sec" style="margin:0;">${title}</div>
              ${sub ? `<div class="text-xs text-gray-400" style="margin:3px 0 14px;">${sub}</div>` : '<div style="height:14px;"></div>'}
              ${inner}
            </div>`;
        }
        function dashboardStatRowHTML(items){
          return `<div class="flex" style="gap:30px;margin:12px 0 14px;">${items.map(([n, l, c]) => `<div><div class="font-display font-bold" style="font-size:24px;line-height:1;color:${c || NAVY};">${n}</div><div class="text-[11px]" style="color:#6b7280;margin-top:4px;">${l}</div></div>`).join('')}</div>`;
        }
        function dashboardCourseCardsHTML(){
          if (typeof allCourses === 'undefined' || typeof courseAnalyticsCollect !== 'function') return '';
          const myId = (typeof currentUserId !== 'undefined') ? currentUserId : null;
          const mine = myId ? allCourses.filter(c => c.createdBy === myId && !c.archived) : [];
          if (!mine.length) return '';
          const blocks = mine.map((c, i) => {
            const A = courseAnalyticsCollect(c);
            const total = Math.max(1, A.completed.length + A.inProgress.length + A.notStarted.length);
            const seg = (n, col) => n ? `<div style="width:${n / total * 100}%;background:${col};"></div>` : '';
            return `
              <button type="button" onclick="openCourseAnalytics('${c.id}')" class="w-full text-left" style="padding:${i ? '18px' : '2px'} 0 4px;${i ? 'border-top:1px solid #f3f4f6;' : ''}">
                <div class="font-semibold text-sm truncate" style="color:${NAVY};">${escapeHtml(c.title || 'Untitled course')}</div>
                ${dashboardStatRowHTML([[A.everEnrolled, 'Enrolled'], [A.completed.length, 'Completed', ROYAL], [A.avgProgress + '%', 'Avg progress', '#1e90ff']])}
                <div class="flex overflow-hidden" style="height:8px;border-radius:9999px;background:#eef1f6;">${seg(A.completed.length, ROYAL)}${seg(A.inProgress.length, '#1e90ff')}${seg(A.notStarted.length, '#cdd5e2')}</div>
                <div class="text-[11px] text-gray-400" style="margin:6px 0 10px;">Completed &middot; In progress &middot; Not started</div>
                ${insightsBarChartHTML(A.buckets.map(b => b.label), A.buckets.map(b => b.n), ROYAL)}
              </button>`;
          }).join('');
          let overview = ''; try { overview = dashboardCoursesOverviewHTML(mine); } catch (e) {}
          return dashboardAnalyticsSectionHTML('Your courses', 'How learners are moving through them. Tap a course for its full page.', blocks + overview);
        }
        // One chart with a title and a short plain-language description above it
        function dashboardChartBlockHTML(title, desc, inner){
          return `<div style="margin:18px 0 6px;">
            <div class="font-semibold text-sm" style="color:${NAVY};">${title}</div>
            <div class="text-xs" style="color:#6b7280;line-height:1.55;margin:3px 0 12px;">${desc}</div>
            ${inner}
          </div>`;
        }
        function dashboardActivityExtrasHTML(){
          const A = myActivityCollect();
          const mix = [
            { label: 'Likes', value: A.likes, color: ACT_COLORS.red },
            { label: 'Comments', value: A.comments, color: ACT_COLORS.blue },
            { label: 'Reposts', value: A.reposts, color: ACT_COLORS.green },
            { label: 'Shares', value: A.shares, color: ACT_COLORS.amber },
          ];
          // Weekly posting rhythm (bar) and how well each week's posts did on average (trend line)
          const WEEKS = 8, wk = insightsWeekBuckets(WEEKS);
          const perWeek = new Array(WEEKS).fill(0), reactSum = new Array(WEEKS).fill(0);
          A.myPosts.forEach(p => {
            const i = wk.idxOf(insightsPostTime(p)); if (i < 0) return;
            perWeek[i]++; reactSum[i] += (p.likes || 0) + (p.comments || 0) + (p.reposts || 0) + (p.shares || 0);
          });
          const avgPerPost = perWeek.map((n, i) => n ? Math.round(reactSum[i] / n * 10) / 10 : 0);
          const rhythm = A.myPosts.length
            ? insightsBarChartHTML(wk.labels, perWeek, ACT_COLORS.blue)
            : '<div class="text-xs text-gray-400">Your weekly posting will be charted here once you post.</div>';
          const trend = A.myPosts.length
            ? insightsLineChartHTML(wk.labels, [{ name: 'Avg reactions per post', color: ACT_COLORS.red, values: avgPerPost, area: true }])
            : '<div class="text-xs text-gray-400">Your trend will appear here once you have posts with reactions.</div>';
          return dashboardChartBlockHTML('Posts you shared each week', 'How many posts you published in each of the last eight weeks. Steady bars mean a steady posting rhythm, and gaps show weeks you were quiet.', rhythm)
               + dashboardChartBlockHTML('Are your posts getting better?', 'The average number of reactions per post, by the week it was posted. A line that climbs means your newer posts are landing better than your older ones.', trend)
               + dashboardChartBlockHTML('What people do on your posts', 'The share of each kind of reaction across everything you have posted. A big comments slice means your posts start conversations.', actPieHTML(mix, 'Reactions will show up here once people respond to your posts.'));
        }
        function dashboardCoursesOverviewHTML(mine){
          const all = mine.map(c => ({ c, A: courseAnalyticsCollect(c) }));
          const sum = k => all.reduce((n, x) => n + x.A[k].length, 0);
          const pie = actPieHTML([
            { label: 'Completed', value: sum('completed'), color: ROYAL },
            { label: 'In progress', value: sum('inProgress'), color: '#1e90ff' },
            { label: 'Not started', value: sum('notStarted'), color: '#7cc4ff' },
            { label: 'Left the course', value: sum('left'), color: '#cdd5e2' },
          ], 'Learner progress will show up here once people enrol.');
          const pts = all.map(x => ({ x: x.A.everEnrolled, y: x.A.avgProgress, size: 14, color: '#1e90ff', tip: (x.c.title || 'Course') + ': ' + x.A.everEnrolled + ' learners, ' + x.A.avgProgress + '% average progress' }));
          const scatter = actScatterHTML(pts, { xLeft: 'Fewer learners', xRight: 'More learners', yMax: '100%', empty: 'Your courses will be plotted here once they have learners.' });
          return dashboardChartBlockHTML('Where all your learners are', 'Every learner across all of your courses, grouped by how far along they are.', pie)
               + dashboardChartBlockHTML('Reach vs. progress', 'Each dot is a course. Dots further right have more learners, and dots higher up have learners who are further through the content.', scatter);
        }
        function dashboardAnalyticsHTML(){
          let activity = '';
          // Draw the activity charts in the app's blues, then put the original colours back
          const savedColors = Object.assign({}, ACT_COLORS);
          try {
            Object.assign(ACT_COLORS, DASH_BLUES); actDescMode = true;
            activity = profileAnalyticsHTML(true);
            try { activity += dashboardActivityExtrasHTML(); } catch (e) {}
          }
          catch (e) { console.warn('Dashboard activity failed:', e); }
          finally { Object.assign(ACT_COLORS, savedColors); actDescMode = false; }
          let courses = '';
          try { courses = dashboardCourseCardsHTML(); } catch (e) {}
          return `
            <div class="dash-flat op-pg" style="margin-top:34px;">
              <div class="op-title">Analytics</div>
              <div class="text-xs" style="color:#6b7280;line-height:1.55;margin-top:6px;">Everything you do on Stittch, charted in one place: how your posts perform, how your courses are going, and how your time and money are spent.</div>
              ${dashboardAnalyticsSectionHTML('Your activity', 'Posts, reactions, profile views, jobs and time on Stittch.', activity)}
              ${courses}
            </div>`;
        }

        // ---- Opportunity dashboard (track applicants/enrollees + activity) ----
        let jobDashboardViewingId = null;
        let jobDashboardMenuOpen = false;

        function openJobDashboard(id, fromPoster){
          const job = findJob(id);
          if (!job || !canCurrentUserManageJob(job)) return;
          jobDashboardFromPoster = !!fromPoster;
          jobDashboardViewingId = id;
          loadOpportunityViewCounts();
          jobDashboardApplicantMenuOpenId = null;
          jobDashboardApplicantViewId = null;
          jobDashboardListFilter = null;
          jobDashboardMenuOpen = false;
          openOverlay('jobDashboard');
          loadJobApplicantProfiles(job);
        }

        // Three-dot menu on the Dashboard header itself
        function toggleJobDashboardMenu(){
          if (document.getElementById('job-sheet-menu')) { closeJobSheetMenu(); return; }
          const job = findJob(jobDashboardViewingId);
          if (job) openJobSheetMenu(job);
        }

        function jobDashboardMenuDropdownHTML(job){ return ''; }

        // Which applicant's status-picker is expanded, if any.
        let jobDashboardApplicantMenuOpenId = null;

        function toggleJobDashboardApplicantMenu(applicantId){
          jobDashboardApplicantMenuOpenId = (jobDashboardApplicantMenuOpenId === applicantId) ? null : applicantId;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = jobDashboardHTML();
        }

        // Re-renders the Overview/applicant screen without jumping back to the top.
        function rerenderJobDashboard(resetTop){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const sc = ov.querySelector('.overflow-y-auto');
          const top = (sc && !resetTop) ? sc.scrollTop : 0;
          // An open Application page is refreshed inside its own scroller, so tapping a control never
          // moves the page (and a half-typed message is kept)
          if (jobDashboardApplicantViewId && sc && !resetTop) {
            const keepTop = sc.scrollTop;
            const msgEl = document.getElementById('job-applicant-msg');
            const msgVal = msgEl ? msgEl.value : null;
            const tmp = document.createElement('div');
            tmp.innerHTML = jobDashboardHTML();
            const nsc = tmp.querySelector('.overflow-y-auto');
            if (nsc) {
              sc.innerHTML = nsc.innerHTML;
              const m2 = document.getElementById('job-applicant-msg');
              if (m2 && msgVal) m2.value = msgVal;
              sc.scrollTop = keepTop;
              return;
            }
          }
          const tabs = document.getElementById('job-dash-tabs');
          const tabsLeft = tabs ? tabs.scrollLeft : 0;
          ov.innerHTML = jobDashboardHTML();
          if (top) { const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top; }
          // Keep the tab bar where the user left it, and make sure the chosen tab is in view, so
          // tapping Decisions (etc.) never snaps the bar back to the first tab
          const tabs2 = document.getElementById('job-dash-tabs');
          if (tabs2) {
            tabs2.scrollLeft = tabsLeft;
            const on = tabs2.querySelector('[data-active="1"]');
            if (on) {
              const l = on.offsetLeft, r = l + on.offsetWidth;
              if (l < tabs2.scrollLeft) tabs2.scrollLeft = Math.max(0, l - 12);
              else if (r > tabs2.scrollLeft + tabs2.clientWidth) tabs2.scrollLeft = r - tabs2.clientWidth + 12;
            }
          }
        }

        const JOB_MANAGE_STAGES = ['under_review', 'shortlisted', 'interview', 'offer'];
        let jobStatusExpandedStage = null;
        let jobStatusMoreOpen = false;
        let jobInterviewDraft = null;     // { applicantId, dateTyped, timeTyped, mode, location }
        let jobApplicantMsgDraft = '';

        function jobStageLabel(k){
          const m = JOB_PIPELINE_META[k];
          return m ? m.label : 'Applied';
        }

        // Poster/admin moves an applicant along, or closes them out, and this auto-notifies them
        // via NOTIFICATIONS_TABLE (see subscribeToUserNotifications)
        async function posterUpdateApplicantStatus(jobId, applicantId, status, stage){
          const job = findJob(jobId);
          if (!job || !canCurrentUserManageJob(job)) return;
          const applicant = (job.applicants || []).find(a => a.id === applicantId);
          if (!applicant) return;
          const prev = applicant.status || 'applied';
          const before = { statusStage: applicant.statusStage, statusUpdatedAt: applicant.statusUpdatedAt };
          applicant.status = status;
          applicant.statusUpdatedAt = Date.now();
          if (status === 'rejected' || status === 'withdrawn') {
            applicant.statusStage = stage || (JOB_MANAGE_STAGES.indexOf(prev) !== -1 ? prev : (applicant.statusStage || 'under_review'));
          } else if (status === 'offer_accepted') {
            applicant.statusStage = 'offer';
          } else {
            applicant.statusStage = null;
          }
          jobStatusExpandedStage = null;
          jobDashboardApplicantMenuOpenId = null;
          rerenderJobDashboard();
          const saved = await saveApplicantRemote(job, applicant);
          if (!saved) {
            applicant.status = prev; applicant.statusStage = before.statusStage; applicant.statusUpdatedAt = before.statusUpdatedAt;
            rerenderJobDashboard();
            openAppAlertModal("That change didn't save, so the applicant wasn't told. Check your connection and try again.");
            return;
          }
          const meta = JOB_STATUS_META[status] || JOB_STATUS_META.applied;
          const noun = job.type === 'Course' ? 'enrollment' : 'application';
          const stageText = jobStageLabel(applicant.statusStage);
          let message;
          if (status === 'withdrawn') message = `Your ${noun} for "${job.title}" was withdrawn at the ${stageText} stage.`;
          else if (status === 'rejected') message = `Your ${noun} for "${job.title}" was not successful at the ${stageText} stage.`;
          else if (status === 'offer_accepted') message = `Your offer for "${job.title}" is marked as accepted. Congratulations!`;
          else if (status === 'offer') message = `Congratulations! You've received an offer for "${job.title}".`;
          else message = `Your ${noun} for "${job.title}" is now: ${meta.label}.`;
          notifyUserRemote(applicantId, {
            type: 'application_status',
            title: 'Application update',
            message,
            jobId: job.id,
          });
        }

        function confirmPosterStatus(jobId, applicantId, status, stage){
          const verb = status === 'rejected' ? 'Reject' : 'Mark as withdrawn';
          const a = (findJob(jobId)?.applicants || []).find(x => x.id === applicantId);
          const nm = (a && a.name) || 'this applicant';
          openAppConfirmModal(
            `${verb}?`,
            `${nm} will be notified that their application was ${status === 'rejected' ? 'not successful' : 'withdrawn'} at the ${jobStageLabel(stage)} stage.`,
            verb,
            function(){ posterUpdateApplicantStatus(jobId, applicantId, status, stage); }
          );
        }

        function toggleJobStatusStage(stage, applicantId){
          jobStatusExpandedStage = (jobStatusExpandedStage === stage) ? null : stage;
          if (jobStatusExpandedStage === 'interview') {
            const job = findJob(jobDashboardViewingId);
            const a = job && (job.applicants || []).find(x => x.id === applicantId);
            if (a) jobInterviewDraftFor(a);
          }
          rerenderJobDashboard();
        }

        // ---- Interview scheduling ---- typed date (DD/MM/YYYY) + time (HH:MM, 24-hour).
        function jobInterviewDraftFor(a){
          if (!jobInterviewDraft || jobInterviewDraft.applicantId !== a.id) {
            const iv = a.interview || {};
            jobInterviewDraft = {
              applicantId: a.id,
              dateTyped: iv.date ? posterAppIsoToTyped(iv.date) : '',
              timeTyped: iv.time || '',
              mode: iv.mode || 'online',
              location: iv.location || '',
            };
          }
          return jobInterviewDraft;
        }
        function formatTypedTimeDigits(raw){
          const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
          return digits.length > 2 ? digits.slice(0, 2) + ':' + digits.slice(2) : digits;
        }
        function onJobInterviewDateInput(el){
          const f = formatTypedDateDigits(el.value);
          if (el.value !== f) el.value = f;
          if (jobInterviewDraft) jobInterviewDraft.dateTyped = f;
        }
        function onJobInterviewTimeInput(el){
          const f = formatTypedTimeDigits(el.value);
          if (el.value !== f) el.value = f;
          if (jobInterviewDraft) jobInterviewDraft.timeTyped = f;
        }
        function onJobInterviewLocationInput(el){
          if (jobInterviewDraft) jobInterviewDraft.location = el.value;
        }
        function setJobInterviewMode(mode){
          if (!jobInterviewDraft) return;
          jobInterviewDraft.mode = mode;
          rerenderJobDashboard();
        }

        function jobFmtTime12(t){
          const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
          if (!m) return t || '';
          const h = parseInt(m[1], 10);
          return (((h + 11) % 12) + 1) + ':' + m[2] + ' ' + (h >= 12 ? 'PM' : 'AM');
        }
        function jobInterviewStart(iv){
          const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iv && iv.date) || '');
          const t = /^(\d{1,2}):(\d{2})/.exec((iv && iv.time) || '') || [0, 0, 0];
          if (!d) return null;
          return new Date(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], 0, 0);
        }
        function jobInterviewWhenText(iv){
          const st = jobInterviewStart(iv);
          if (!st) return '';
          return st.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (iv.time ? ' at ' + jobFmtTime12(iv.time) : '');
        }
        function jobInterviewWhereText(iv){
          return iv && iv.mode === 'in_person' ? (iv.location || 'In person') : 'Online on Stittch (video call)';
        }
        // The video call opens 15 minutes before the start time and stays open for 3 hours.
        function jobInterviewJoinWindow(iv){
          const st = jobInterviewStart(iv);
          if (!st) return { open: false, before: false };
          const now = Date.now(), start = st.getTime();
          return { open: now >= start - 15 * 60000 && now <= start + 3 * 3600000, before: now < start - 15 * 60000 };
        }

        async function posterScheduleInterview(jobId, applicantId){
          const job = findJob(jobId);
          if (!job || !canCurrentUserManageJob(job)) return;
          const a = (job.applicants || []).find(x => x.id === applicantId);
          const d = jobInterviewDraft;
          if (!a || !d || d.applicantId !== applicantId) return;
          const dp = parseTypedDateDDMMYYYY(d.dateTyped, { allowPast: false });
          if (dp.error || !dp.iso) { openAppAlertModal(dp.error || 'Please enter the interview date as DD/MM/YYYY, for example 14/10/2026.'); return; }
          const tm = /^(\d{2}):(\d{2})$/.exec((d.timeTyped || '').trim());
          if (!tm || +tm[1] > 23 || +tm[2] > 59) { openAppAlertModal('Please enter the time as HH:MM in 24-hour format, for example 14:30.'); return; }
          if (d.mode === 'in_person' && !(d.location || '').trim()) { openAppAlertModal('Add where the interview will take place.'); return; }
          const iv = { date: dp.iso, time: d.timeTyped.trim(), mode: d.mode, location: d.mode === 'in_person' ? d.location.trim() : '', scheduledAt: Date.now() };
          if (jobInterviewStart(iv).getTime() < Date.now()) { openAppAlertModal("That date and time has already passed. Pick a time in the future."); return; }
          const rescheduled = !!(a.interview && a.status === 'interview');
          a.interview = iv;
          a.status = 'interview';
          a.statusStage = null;
          a.statusUpdatedAt = Date.now();
          jobStatusExpandedStage = null;
          rerenderJobDashboard();
          await saveApplicantRemote(job, a);
          notifyUserRemote(applicantId, {
            type: 'interview_scheduled',
            title: rescheduled ? 'Interview rescheduled' : 'Interview scheduled',
            message: `Your interview for "${job.title}" is on ${jobInterviewWhenText(iv)}, ${jobInterviewWhereText(iv)}.`,
            jobId: job.id,
            metadata: { jobId: job.id, jobTitle: job.title, date: iv.date, time: iv.time, mode: iv.mode, location: iv.location },
          });
        }

        // ---- Online interview = a Stittch video call ----
        function interviewConvoId(jobId, applicantId){ return 'interview-' + jobId + '-' + applicantId; }

        function openInterviewCall(jobId, applicantId){
          const job = findJob(jobId);
          const a = job && (job.applicants || []).find(x => x.id === applicantId);
          if (!job || !a || !a.interview) return;
          const isPoster = canCurrentUserManageJob(job);
          if (!isPoster && applicantId !== currentUserId) return;
          const convoId = interviewConvoId(jobId, applicantId);
          const otherId = isPoster ? applicantId : job.createdByUserId;
          if (!otherId) { openAppAlertModal("Couldn't reach the other person for this call."); return; }
          const otherName = isPoster ? (a.name || 'Applicant') : (job.createdByName || job.org || 'Interviewer');
          const otherPhoto = isPoster ? jobApplicantPhoto(a) : null;
          if (typeof ensureInterviewConvoMeta === 'function') ensureInterviewConvoMeta(convoId, otherId, otherName, otherPhoto);
          if (!isPoster && typeof incomingCallInfo !== 'undefined' && incomingCallInfo && incomingCallInfo.convoId === convoId && typeof acceptIncomingCall === 'function') {
            acceptIncomingCall();
            return;
          }
          if (typeof startCall !== 'function') return;
          // The poster starts the call (which rings the applicant); the applicant joins it.
          startCall(convoId, 'video', !isPoster);
        }

        // Interview details + Join/Start button, shown to the poster and to the applicant.
        function jobInterviewCardHTML(job, a, forPoster){
          const iv = a && a.interview;
          if (!iv || !iv.date || (a.status || 'applied') !== 'interview') return '';
          const online = iv.mode !== 'in_person';
          const w = jobInterviewJoinWindow(iv);
          const acts = [];
          if (!forPoster && typeof studyReminders !== 'undefined') acts.push(`<button class="act" onclick="openAppAlertModal('This interview is already in your reminders. You will be reminded an hour before.')">In your reminders</button>`);
          if (online) acts.push(w.open ? `<button class="act" onclick="openInterviewCall('${job.id}','${a.id}')">Join call</button>` : `<span class="act" style="color:#9ca3af">${w.before ? 'Call opens 15 min before' : 'Time has passed'}</span>`);
          return `<div class="cxq-card op-card"><div class="top"><span class="tx"><b>${forPoster ? 'Scheduled interview' : 'Your interview'}</b><small>${escapeHtml(jobInterviewWhenText(iv))}<br>${escapeHtml(jobInterviewWhereText(iv))}</small></span><span class="pc icn">${opIcon('calendar')}</span></div>${acts.length ? opActs(acts) : ''}</div>`;
        }

        // ---- Poster -> applicant messages ----
        function onJobApplicantMsgInput(el){ jobApplicantMsgDraft = el.value; }

        async function posterSendApplicantMessage(jobId, applicantId){
          const job = findJob(jobId);
          if (!job || !canCurrentUserManageJob(job)) return;
          const a = (job.applicants || []).find(x => x.id === applicantId);
          if (!a) return;
          const text = (jobApplicantMsgDraft || '').trim();
          if (!text) { openAppAlertModal('Type a message first.'); return; }
          a.messages = a.messages || [];
          a.messages.push({ text, at: Date.now() });
          jobApplicantMsgDraft = '';
          rerenderJobDashboard();
          await saveApplicantRemote(job, a);
          notifyUserRemote(applicantId, {
            type: 'application_message',
            title: job.title,
            message: text,
            jobId: job.id,
          });
        }

        function jobMessagesListHTML(a, emptyText){
          const msgs = (a.messages || []).slice().sort((x, y) => (y.at || 0) - (x.at || 0));
          if (!msgs.length) return emptyText ? `<div class="text-xs text-gray-400">${emptyText}</div>` : '';
          return msgs.map((m, i) => `
            <div class="py-3" style="${i ? 'border-top:1px solid #f3f4f6;' : ''}">
              <div class="text-sm text-gray-700 whitespace-pre-wrap break-words">${escapeHtml(m.text)}</div>
              <div class="text-[11px] text-gray-400 mt-1">${escapeHtml(fmtJobDateTime(m.at))}</div>
            </div>`).join('');
        }

        // ---- Applicants (poster / admin side) ----
        let jobDashboardApplicantViewId = null;
        let jobApplicantProfiles = {};   // userId -> { photo }

        function fmtJobDateTime(ts){
          if (!ts) return '';
          return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
        }

        function jobDocLabel(id){
          const t = oppDocType(id);
          return t ? t.label : id;
        }

        function jobDocDisplayName(name){
          try { return decodeURIComponent(name || 'file'); } catch (e) { return name || 'file'; }
        }

        function jobApplicantPhoto(a){
          const p = jobApplicantProfiles[a.id];
          return (p && p.photo) || a.photo || null;
        }

        function jobApplicantAvatarHTML(a, sizeCls, iconCls){
          return `<div class="${sizeCls} rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden" style="background:#e5e7eb;color:#9ca3af;">${avatarMediaHTML(jobApplicantPhoto(a), 'user', iconCls, a.name)}</div>`;
        }

        // Pulls each applicant's current profile picture so the list is always up to date.
        async function loadJobApplicantProfiles(job){
          const sb = getSupabaseClient();
          if (!sb || !job) return;
          const ids = (job.applicants || []).map(a => a.id).filter(id => id && !(id in jobApplicantProfiles));
          if (!ids.length) return;
          try {
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id,photo').in('user_id', ids);
            (data || []).forEach(p => { jobApplicantProfiles[p.user_id] = { photo: p.photo || null }; });
            ids.forEach(id => { if (!(id in jobApplicantProfiles)) jobApplicantProfiles[id] = { photo: null }; });
            if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'jobDashboard') {
              rerenderJobDashboard();
            }
          } catch (e) { /* the stored photo (if any) is used instead */ }
        }

        // Overview -> tap Applicants / Shortlisted / Interviews / Decisions to open that list.
        let jobDashboardListFilter = null;
        const JOB_DECISION_STATUSES = ['offer', 'offer_accepted', 'rejected', 'withdrawn', 'closed'];
        const JOB_DASHBOARD_LISTS = {
          applicants:  { title: 'Applicants',  label: 'Applicants',  empty: 'No applications yet.',             match: () => true },
          shortlisted: { title: 'Shortlisted', label: 'Shortlisted', empty: 'No one has been shortlisted yet.', match: a => (a.status || 'applied') === 'shortlisted' },
          interview:   { title: 'Interviews',  label: 'Interviews',  empty: 'No interviews yet.',               match: a => (a.status || 'applied') === 'interview' },
          decisions:   { title: 'Decisions',   label: 'Decisions',   empty: 'No decisions made yet.',           match: a => JOB_DECISION_STATUSES.indexOf(a.status || 'applied') !== -1 },
        };

        function openJobDashboardList(key){
          jobDashboardListFilter = key;
          rerenderJobDashboard();
        }

        function closeJobDashboardList(){
          jobDashboardListFilter = null;
          rerenderJobDashboard();
        }

        function openJobDashboardApplicant(applicantId){
          jobDashboardApplicantViewId = applicantId;
          jobStatusExpandedStage = null; jobStatusMoreOpen = false;
          rerenderJobDashboard(true);
        }

        function closeJobDashboardApplicant(){
          jobDashboardApplicantViewId = null;
          rerenderJobDashboard(true);
        }

        // Finds one of an applicant's attached documents -- poster only.
        function getApplicantDoc(jobId, applicantId, key){
          const job = findJob(jobId);
          if (!job || !canCurrentUserManageJob(job)) return null;
          const a = (job.applicants || []).find(x => x.id === applicantId);
          if (!a) return null;
          return key.indexOf('extra:') === 0 ? (a.additionalDocuments || [])[parseInt(key.slice(6), 10)] : (a.documents || {})[key];
        }

        // Small files kept inline (when storage was unavailable) are turned back into a Blob.
        function jobDocInlineBlob(dataUrl){
          const parts = dataUrl.split(',');
          const mime = ((parts[0] || '').match(/:(.*?);/) || [])[1] || 'application/octet-stream';
          const bin = atob(parts[1] || '');
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          return new Blob([arr], { type: mime });
        }

        // Opens an attached document so the poster can read it
        async function resolveApplicantDocUrl(jobId, applicantId, doc){
          try {
            const sb = getSupabaseClient();
            if (!sb || !doc) return null;
            const bucket = (typeof APPLICATION_DOCUMENT_STORAGE_BUCKET !== 'undefined') ? APPLICATION_DOCUMENT_STORAGE_BUCKET : 'application-documents';
            const folder = jobId + '/' + applicantId;
            const { data, error } = await sb.storage.from(bucket).list(folder, { limit: 100 });
            if (error || !data) return null;
            const safe = String(doc.fileName || '').replace(/[^A-Za-z0-9._-]/g, '_');
            const hit = data.find(f => f.name.endsWith('-' + safe)) || data.find(f => f.name.indexOf(safe) !== -1);
            if (!hit) return null;
            const { data: sg } = await sb.storage.from(bucket).createSignedUrl(folder + '/' + hit.name, 3600);
            return (sg && sg.signedUrl) || null;
          } catch (e) { return null; }
        }

        async function openApplicantDocument(jobId, applicantId, key){
          const doc = getApplicantDoc(jobId, applicantId, key);
          if (!doc) return;
          // Open the tab straight away (inside the tap) so mobile browsers don't block it after the
          // async work below
          const w = window.open('', '_blank');
          const go = (u) => { if (w) w.location.href = u; else window.location.href = u; };
          const fail = (msg) => { if (w) w.close(); openAppAlertModal(msg); };
          try {
            if (!doc.url && !doc.path && !doc.dataUrl) {
              const found = await resolveApplicantDocUrl(jobId, applicantId, doc);
              if (found) { go(found); return; }
            }
            if (doc.url || doc.path) {
              // Signed link works whether the bucket is public or private.
              const signed = (typeof getApplicationDocumentSignedUrl === 'function') ? await getApplicationDocumentSignedUrl(doc.path || doc.url) : null;
              if (!signed && !doc.url) { fail("Couldn't open this file. It may not have finished uploading - ask the applicant to re-submit it."); return; }
              go(signed || doc.url);
              return;
            }
            if (doc.dataUrl) {
              try { go(URL.createObjectURL(jobDocInlineBlob(doc.dataUrl))); }
              catch (e) { fail('Could not open this file.'); }
              return;
            }
            fail("This file didn't upload, so it isn't available. Ask the applicant to re-submit it.");
          } catch (e) { fail('Could not open this file.'); }
        }

        // Saves an attached document to the poster's device.
        async function downloadApplicantDocument(jobId, applicantId, key){
          const doc = getApplicantDoc(jobId, applicantId, key);
          if (!doc) return;
          if (!doc.url && !doc.path && !doc.dataUrl) {
            const found = await resolveApplicantDocUrl(jobId, applicantId, doc);
            if (found) { doc.url = found; }
          }
          const name = (doc.fileName || 'document').replace(/[\\/:*?"<>|]/g, '_');
          const save = (blob) => {
            const href = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = href; link.download = name;
            document.body.appendChild(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(href), 10000);
          };
          try {
            if (doc.url || doc.path) {
              const signed = (typeof getApplicationDocumentSignedUrl === 'function') ? await getApplicationDocumentSignedUrl(doc.path || doc.url) : null;
              const res = await fetch(signed || doc.url);
              if (!res.ok) throw new Error('bad response');
              save(await res.blob());
              return;
            }
            if (doc.dataUrl) { save(jobDocInlineBlob(doc.dataUrl)); return; }
          } catch (e) {
            // Blocked or offline: fall back to the plain link so the browser can still try.
            if (doc.url) { window.open(doc.url, '_blank', 'noopener'); return; }
          }
          openAppAlertModal("This file didn't upload, so it isn't available. Ask the applicant to re-submit it.");
        }

        function jobApplicantDocRowHTML(job, a, label, fileName, key, available){
          return `<div class="op-row"><span class="ic">${opIcon('doc')}</span><span class="tx"><b>${escapeHtml(jobDocDisplayName(fileName))}</b><small>${escapeHtml(label)}</small></span>
            <button class="op-link" onclick="openApplicantDocument('${job.id}','${a.id}','${key}')">Open</button><button class="op-link" onclick="downloadApplicantDocument('${job.id}','${a.id}','${key}')">Save</button></div>`;
        }

        // Vertical timeline for an application that ended, so the applicant and poster can see
        // where it was rejected or withdrawn, or that an offer was accepted.
        function jobTerminalTimelineHTML(a){
          const status = a.status || 'applied';
          const tm = JOB_TERMINAL_META[status];
          if (!tm) return '';
          const order = JOB_PIPELINE_ORDER.filter(k => k !== 'saved');
          const stage = status === 'offer_accepted' ? 'offer' : a.statusStage;
          const stageIdx = order.indexOf(stage);
          if (stageIdx === -1) return '';
          const rows = order.map((k, i) => {
            const state = i < stageIdx ? 'done' : (i === stageIdx ? 'current' : 'upcoming');
            let dateText = '';
            if (k === 'applied' && a.appliedAt) dateText = fmtJobDate(a.appliedAt);
            else if (state === 'current' && a.statusUpdatedAt) dateText = fmtJobDate(a.statusUpdatedAt);
            const sub = status === 'rejected' ? 'Rejected at this stage' : (status === 'withdrawn' ? 'Withdrawn at this stage' : 'Offer accepted');
            const color = state === 'current' ? tm.color : JOB_PIPELINE_META[k].color;
            return jobTrackerStepRowHTML(JOB_PIPELINE_META[k].label, state, dateText, i === 0, i === order.length - 1, color, sub);
          }).join('');
          return `<div class="rounded-2xl" style="border:1.5px solid #e5e7eb;padding:6px;">${rows}</div>`;
        }

        // "Manage status": four stages separated by faint lines (no boxes)
        function jobApplicantStatusControlsHTML(job, a){
          const cur = a.status || 'applied';
          const terminal = JOB_TERMINAL_META[cur] ? cur : null;
          const activeStage = terminal ? (cur === 'offer_accepted' ? 'offer' : a.statusStage) : cur;
          const jid = job.id, aid = a.id;
          const act = (label, color, onclick, disabled) => `
            <button ${disabled ? 'disabled' : `onclick="${onclick}"`} class="w-full text-left text-sm font-semibold" style="padding:14px 4px 14px 18px;border-top:1px solid #f3f4f6;color:${disabled ? '#9ca3af' : color};background:none;">${label}</button>`;
          const rejectBtn = (k) => act('Reject at this stage', '#be123c', `confirmPosterStatus('${jid}','${aid}','rejected','${k}')`, terminal === 'rejected' && activeStage === k);
          const withdrawBtn = (k) => act('Withdrawn at this stage', '#4b5563', `confirmPosterStatus('${jid}','${aid}','withdrawn','${k}')`, terminal === 'withdrawn' && activeStage === k);
          const moveBtn = (k, label) => act(cur === k ? 'Current stage' : label, ROYAL, `posterUpdateApplicantStatus('${jid}','${aid}','${k}')`, cur === k);

          const interviewForm = () => {
            const d = jobInterviewDraftFor(a);
            const inp = 'w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none';
            const modeBtn = (m, label) => `<button onclick="setJobInterviewMode('${m}')" class="flex-1 text-sm py-2.5 rounded-full jb-pill" style="${d.mode === m ? `background:${ROYAL};color:#fff;font-weight:600;` : 'background:#f3f4f6;color:#6b7280;font-weight:500;'}">${label}</button>`;
            return `
              <div style="padding:16px 4px 18px 18px;border-top:1px solid #f3f4f6;">
                <div class="text-xs font-semibold text-gray-500 mb-1.5">Date</div>
                <input type="text" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="DD/MM/YYYY" oninput="onJobInterviewDateInput(this)" value="${escapeHtml(d.dateTyped)}" class="${inp}">
                <div style="font-size:11px;color:#9ca3af;margin:6px 0 14px;">Format: DD/MM/YYYY (for example 14/10/2026)</div>
                <div class="text-xs font-semibold text-gray-500 mb-1.5">Time</div>
                <input type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="HH:MM" oninput="onJobInterviewTimeInput(this)" value="${escapeHtml(d.timeTyped)}" class="${inp}">
                <div style="font-size:11px;color:#9ca3af;margin:6px 0 14px;">Format: HH:MM, 24-hour (for example 14:30)</div>
                <div class="text-xs font-semibold text-gray-500 mb-1.5">Where</div>
                <div class="flex gap-2 mb-3">${modeBtn('online', 'Online on Stittch')}${modeBtn('in_person', 'In person')}</div>
                ${d.mode === 'in_person'
                  ? `<input type="text" autocomplete="off" placeholder="Address or venue" oninput="onJobInterviewLocationInput(this)" value="${escapeHtml(d.location)}" class="${inp}">`
                  : `<div style="font-size:12px;color:#6b7280;">The interview is held on Stittch as a video call. You and the applicant can join from the interview card once it opens, 15 minutes before the start time.</div>`}
                <button onclick="posterScheduleInterview('${jid}','${aid}')" class="w-full text-white font-semibold text-sm rounded-full py-3 jb-pill" style="margin-top:24px;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);">${(a.interview && cur === 'interview') ? 'Reschedule &amp; notify' : 'Schedule &amp; notify'}</button>
              </div>`;
          };

          const actionsFor = (k) => {
            if (k === 'under_review' || k === 'shortlisted') return moveBtn(k, 'Move here') + rejectBtn(k) + withdrawBtn(k);
            if (k === 'interview') return interviewForm() + rejectBtn(k) + withdrawBtn(k);
            return act(cur === 'offer' ? 'Opportunity offered' : (cur === 'offer_accepted' ? 'Offer accepted by applicant' : 'Offer opportunity'), '#059669', `posterUpdateApplicantStatus('${jid}','${aid}','offer')`, cur === 'offer' || cur === 'offer_accepted')
              + rejectBtn(k) + withdrawBtn(k);
          };

          const rows = JOB_MANAGE_STAGES.map((k, i) => {
            const m = JOB_PIPELINE_META[k];
            const open = jobStatusExpandedStage === k;
            let marker = '';
            if (activeStage === k) {
              if (terminal === 'rejected') marker = `<span class="text-xs font-semibold" style="color:#be123c;">Rejected here</span>`;
              else if (terminal === 'withdrawn') marker = `<span class="text-xs font-semibold text-gray-500">Withdrawn here</span>`;
              else if (terminal === 'offer_accepted') marker = `<span class="text-xs font-semibold" style="color:#059669;">Accepted</span>`;
              else marker = `<span class="inline-flex items-center gap-1.5 text-xs font-semibold" style="color:${m.color};"><span style="width:8px;height:8px;border-radius:9999px;background:${m.color};"></span>Current</span>`;
            }
            return `
              <div style="${i ? 'border-top:1px solid #eef0f3;' : ''}">
                <button onclick="toggleJobStatusStage('${k}','${aid}')" class="w-full flex items-center justify-between gap-3 text-left" style="padding:20px 2px;background:none;">
                  <span class="text-base ${activeStage === k ? 'font-bold' : 'font-medium'}" style="color:${activeStage === k && !terminal ? m.color : '#1f2937'};">${escapeHtml(m.label)}</span>
                  <span class="flex items-center gap-3 flex-shrink-0">${marker}<span class="text-gray-400" style="display:inline-flex;transition:transform .2s;transform:rotate(${open ? 180 : 0}deg);">${Icon('chevronDown','w-4 h-4')}</span></span>
                </button>
                ${open ? `<div style="padding-bottom:10px;">${actionsFor(k)}</div>` : ''}
              </div>`;
          }).join('');

          return `
            <div style="padding-bottom:30px;">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1">Manage status</div>
              <div style="border-top:1px solid #eef0f3;border-bottom:1px solid #eef0f3;">${rows}</div>
            </div>`;
        }

        // The applicant's progress as they see it in their own tracker, so the poster can see
        // exactly what the status they set looks like on the other end
        function jobApplicantProgressHTML(a){
          const status = a.status || 'applied';
          const terminalMeta = JOB_TERMINAL_META[status];
          if (terminalMeta) {
            const c = terminalMeta.color;
            return `<div class="rounded-2xl p-4 mb-3" style="background:${c}14;border:1.5px solid ${c}40;">
              <div class="text-sm font-bold" style="color:${c};">${escapeHtml(terminalMeta.label)}</div>
              <div class="text-xs text-gray-500 mt-0.5">${escapeHtml(terminalMeta.message)}</div>
            </div>${jobTerminalTimelineHTML(a)}`;
          }
          const order = JOB_PIPELINE_ORDER.filter(k => k !== 'saved');
          const idx = Math.max(0, order.indexOf(status));
          const rows = order.map((k, i) => {
            const state = i < idx ? 'done' : (i === idx ? 'current' : 'upcoming');
            let dateText = '';
            if (k === 'applied' && a.appliedAt) dateText = fmtJobDate(a.appliedAt);
            else if (state === 'current' && a.statusUpdatedAt) dateText = fmtJobDate(a.statusUpdatedAt);
            return jobTrackerStepRowHTML(JOB_PIPELINE_META[k].label, state, dateText, i === 0, i === order.length - 1, JOB_PIPELINE_META[k].color, JOB_TRACKER_SUBTEXT[k]);
          }).join('');
          return `<div class="rounded-2xl" style="border:1.5px solid #e5e7eb;padding:6px;">${rows}</div>`;
        }

        // Splits what the applicant typed into question / answer blocks (new forms save them as
        // "Question\nAnswer" blocks, older ones are one free note)
        function jobApplicantQAList(a){
          if (Array.isArray(a.answers) && a.answers.length) return a.answers.filter(x => x && x.value).map(x => ({ q: x.label || '', v: x.value, id: x.id }));
          const raw = String(a.coverNote || '').trim();
          if (!raw) return [];
          const blocks = raw.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
          const looksQA = blocks.length > 1 || (blocks[0] || '').indexOf('\n') !== -1;
          if (!looksQA) return [{ q: '', v: raw, id: 'note' }];
          return blocks.map(b => { const nl = b.indexOf('\n'); return nl === -1 ? { q: '', v: b, id: 'note' } : { q: b.slice(0, nl).trim(), v: b.slice(nl + 1).trim(), id: '' }; });
        }

        // Status card: a row of five steps, one main "move forward" button and "Not a fit".
        // Interview times, jumping stages, withdrawn etc. stay under "More options"
        function jobApplicantStatusCardHTML(job, a){
          const cur = a.status || 'applied';
          const jid = job.id, aid = a.id;
          const terminal = JOB_TERMINAL_META[cur];
          const more = `<details class="op-more" ${(jobStatusExpandedStage || jobStatusMoreOpen) ? 'open' : ''} ontoggle="jobStatusMoreOpen=this.open"><summary>More options</summary><div style="margin-top:8px;">${jobApplicantStatusControlsHTML(job, a)}</div></details>`;
          const steps = [['applied','Applied'],['under_review','Review'],['shortlisted','Shortlist'],['interview','Interview'],['offer','Offer']];
          if (terminal) {
            const cls = cur === 'offer_accepted' ? 'ok' : (cur === 'rejected' ? 'no' : '');
            return cxqCardHTML({ title: cur === 'rejected' ? 'Not selected' : terminal.label, sub: terminal.message + (a.statusUpdatedAt ? ', ' + escapeHtml(fmtJobDate(a.statusUpdatedAt)) : ''), right: cur === 'offer_accepted' ? opIcon('check') : '', rightCls: cls }) + more;
          }
          const idx = Math.max(0, steps.findIndex(x => x[0] === cur));
          const meta = JOB_PIPELINE_META[cur] || JOB_PIPELINE_META.applied;
          const iv = a.interview && a.interview.date && cur === 'interview' ? jobInterviewWhenText(a.interview) + ', ' + jobInterviewWhereText(a.interview) : '';
          const sub = iv || (cur === 'offer' ? 'Offer sent. Waiting for their reply.' : cur === 'applied' ? 'New. Tap a stage below to move them along.' : 'Tap a stage below to move them along.');
          const pill = (k, label) => {
            const on = k === cur, done = steps.findIndex(x => x[0] === k) < idx;
            const go = k === 'interview' ? `toggleJobStatusStage('interview','${aid}')` : `posterUpdateApplicantStatus('${jid}','${aid}','${k}')`;
            return `<button class="op-pill op-tab${on ? ' on' : ''}${done ? ' done' : ''}" ${on ? 'disabled' : `onclick="${go}"`}>${label}</button>`;
          };
          return `<div class="cxq-card op-card">
              <div class="top"><span class="tx"><b>${escapeHtml(cur === 'applied' ? 'New applicant' : meta.label)}</b><small>${escapeHtml(sub)}</small></span><span class="pc">${idx + 1}<i>/${steps.length}</i></span></div>
              <div class="op-track"><i style="width:${Math.round((idx + 0.5) / steps.length * 100)}%"></i></div>
              <div class="op-pills" style="padding:0 16px 14px;margin:0;">${steps.slice(1).map(x => pill(x[0], x[1])).join('')}</div>
              ${opActs([`<button class="act" onclick="document.getElementById('job-applicant-msg')?.focus()">Message</button>`, `<button class="act red" onclick="confirmPosterStatus('${jid}','${aid}','rejected','${cur}')">Not selected</button>`])}
            </div>${more}`;
        }

        function jobDashboardApplicantDetailHTML(job, a){
          const required = job.requiredDocs || [];
          const docs = a.documents || {};
          const docKeys = Object.keys(docs);
          const extra = a.additionalDocuments || [];
          const missing = required.filter(id => !docs[id]);
          const qa = jobApplicantQAList(a);
          const roleItem = qa.find(x => x.id === 'role' || /which role/i.test(x.q));
          const qaRest = qa.filter(x => x !== roleItem);
          const age = jobAgeFromISO(a.dob);
          const sub = [a.location || '', age !== '' ? age + ' years old' : '', a.appliedAt ? 'applied ' + fmtJobDate(a.appliedAt) : ''].filter(Boolean).join(', ');
          const info = (ic, v, l, link) => v ? `<div class="op-row"><span class="ic">${opIcon(ic)}</span><span class="tx"><b>${escapeHtml(v)}</b><small>${l}</small></span>${link || ''}</div>` : '';
          const tel = String(a.phone || '').replace(/[^0-9+]/g, '');
          const contact = info('mail', a.email, 'Email', a.email ? `<a class="op-link" href="mailto:${encodeURIComponent(a.email).replace(/%40/g, '@')}">Email</a>` : '') + info('phone', a.phone, 'Phone', tel ? `<a class="op-link" href="tel:${tel}">Call</a>` : '') + info('pin', a.location, 'Location') + info('calendar', a.dob ? isoToTypedDate(a.dob) : '', 'Date of birth');
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              <div class="flex-1 overflow-y-auto px-5">
                <div style="margin:0 -20px;" class="ov-sticky-wrap cx-hdr-w cx-hdr-c">${overlayHeader('Applicant', '20px', 'closeJobDashboardApplicant()', null, { center: true, pb: '0px', deskCrumb: [['Overview', "closeJobDashboardApplicant()"], ['Applicant']] })}</div>
                <div class="op-pg">
                  <div style="display:flex;align-items:center;gap:14px;margin:14px 0 4px;">
                    ${jobApplicantAvatarHTML(a, 'w-14 h-14', 'w-7 h-7')}
                    <div style="min-width:0;flex:1;"><div class="op-title" style="font-size:21px;">${escapeHtml(a.name || 'Unnamed')}</div><div class="op-sub">${escapeHtml(sub)}</div></div>
                  </div>
                  ${roleItem ? `<div class="op-pills">${opPill('Role: ' + roleItem.v)}</div>` : ''}
                  ${jobApplicantStatusCardHTML(job, a)}
                  ${jobInterviewCardHTML(job, a, true)}
                  ${contact ? `<div class="op-sec">Contact</div><div class="op-rows">${contact}</div>` : ''}
                  ${qaRest.length ? `<div class="op-sec">Their answers</div>${qaRest.map(x => `${x.q ? `<div class="op-q">${escapeHtml(x.q)}</div>` : ''}<div class="op-body" style="margin-bottom:10px;">${escapeHtml(x.v)}</div>`).join('')}` : ''}
                  <div class="op-sec">Documents</div>
                  <div class="op-rows">
                    ${docKeys.map(id => jobApplicantDocRowHTML(job, a, jobDocLabel(id), docs[id].fileName, id, true)).join('')}
                    ${extra.map((d, i) => jobApplicantDocRowHTML(job, a, 'Other document', d.fileName, 'extra:' + i, true)).join('')}
                    ${missing.map(id => `<div class="op-row"><span class="ic" style="color:#dc2626">${opIcon('doc')}</span><span class="tx"><b>${escapeHtml(jobDocLabel(id))}</b><small>Required</small></span><span class="op-red" style="font-size:13px;flex-shrink:0;">Not sent</span></div>`).join('')}
                    ${(!docKeys.length && !extra.length && !missing.length) ? `<div class="op-body" style="padding:10px 0;color:#9ca3af;">No documents were attached.</div>` : ''}
                  </div>
                  <div class="op-sec">Message ${escapeHtml((a.name || 'the applicant').split(' ')[0])}</div>
                  <textarea id="job-applicant-msg" rows="3" maxlength="500" placeholder="Write a message, for example what to bring..." oninput="onJobApplicantMsgInput(this)" class="op-in bg-transparent">${escapeHtml(typeof jobApplicantMsgDraft !== 'undefined' ? jobApplicantMsgDraft || '' : '')}</textarea>
                  <button onclick="posterSendApplicantMessage('${job.id}','${a.id}')" class="op-btn" style="margin-top:10px;">Send message</button>
                  <div style="padding:10px 0 40px;">${jobMessagesListHTML(a, '')}</div>
                </div>
              </div>
            </div>`;
        }

        function jobDashboardApplicantRowHTML(job, a, isLast, showStatus){
          const isCourse = job.type === 'Course';
          const st = a.status || 'applied';
          const label = { applied: 'New', rejected: 'Not selected', offer: 'Offer sent', offer_accepted: 'Accepted', withdrawn: 'Withdrew' }[st] || (JOB_STATUS_META[st] || JOB_STATUS_META.applied).label;
          const tone = st === 'rejected' || st === 'withdrawn' ? 'gry' : (st === 'offer' || st === 'offer_accepted' ? 'grn' : '');
          const inner = `${jobApplicantAvatarHTML(a, 'w-11 h-11', 'w-5 h-5')}
            <span class="tx"><b>${escapeHtml(a.name || 'Unnamed')}</b><small>${a.appliedAt ? (isCourse ? 'Enrolled ' : 'Applied ') + escapeHtml(fmtJobDate(a.appliedAt)) : escapeHtml(a.email || '')}</small></span>
            ${isCourse ? '' : `<span class="op-st ${tone}">${escapeHtml(label)}</span><span class="op-chev">${opIcon('chev')}</span>`}`;
          return isCourse ? `<div class="op-prow">${inner}</div>` : `<button onclick="openJobDashboardApplicant('${a.id}')" class="op-prow">${inner}</button>`;
        }

        function jobDashboardHTML(){
          const job = findJob(jobDashboardViewingId);
          if (!job) return `${overlayHeader('Overview', '20px', null, null, { deskCrumb: [['Jobs', "jobDashboardBack()"], ['Overview']] })}<div class="p-5 text-center text-gray-400 text-sm">This listing is no longer available.</div>`;
          const isCourse = job.type === 'Course';
          const people = (job.applicants || []).slice().sort((a, b) => (b.appliedAt || 0) - (a.appliedAt || 0));
          if (jobDashboardApplicantViewId) {
            const viewing = people.find(a => a.id === jobDashboardApplicantViewId);
            if (viewing) return jobDashboardApplicantDetailHTML(job, viewing);
            jobDashboardApplicantViewId = null;
          }
          const tabKeys = ['applicants', 'shortlisted', 'interview', 'decisions'];
          const activeKey = (jobDashboardListFilter && JOB_DASHBOARD_LISTS[jobDashboardListFilter]) ? jobDashboardListFilter : 'applicants';
          const tabBtn = (key) => {
            const def = JOB_DASHBOARD_LISTS[key];
            const n = people.filter(def.match).length;
            const on = key === activeKey;
            return `<button data-active="${on ? 1 : 0}" onclick="openJobDashboardList('${key}')" class="op-pill op-tab${on ? ' on' : ''}">${escapeHtml(def.label)} ${n}</button>`;
            return `<button data-active="${on ? 1 : 0}" onclick="openJobDashboardList('${key}')" class="filter-pill flex-shrink-0 whitespace-nowrap${on ? ' on' : ''}" style="padding:10px 16px;gap:8px;font-weight:${on ? 700 : 500};">${def.label}<span style="font-weight:700;opacity:${on ? 1 : .7};">${n}</span></button>`;
          };
          const activeDef = JOB_DASHBOARD_LISTS[activeKey];
          const activeRows = people.filter(activeDef.match);
          const activeShowStatus = activeKey === 'decisions' ? 'decision' : (activeKey === 'applicants');
          const tabsAndList = `
            <div id="job-dash-tabs" class="flex overflow-x-auto no-scrollbar mb-2" style="gap:8px;padding:4px 0 8px;-webkit-overflow-scrolling:touch;">
              ${tabKeys.map(tabBtn).join('')}
            </div>
            ${activeRows.length ? activeRows.map((a, i) => jobDashboardApplicantRowHTML(job, a, i === activeRows.length - 1, activeShowStatus)).join('') : `
              <div class="op-empty">${activeDef.empty}</div>`}`;
          return `
            <div class="flex-1 flex flex-col overflow-hidden">
              ${menuOverlayHeader(isCourse ? 'Overview' : 'Your listing', jobDashboardMenuOpen, 'toggleJobDashboardMenu', jobDashboardMenuDropdownHTML(job), {backFn: 'jobDashboardBack', titleSize: 'text-lg', shortDashes: true, menuEnd: true, icons: jobOwnerIcons(job), deskCrumb: [['Jobs', "jobDashboardBack()"], ['Overview']] })}
              <div class="flex-1 overflow-y-auto px-5 pb-8">
                <div class="op-pg" style="margin-top:6px;"><div class="op-title" style="font-size:21px;">${escapeHtml(job.title)}</div>
                  <div class="op-sub">${isCourse ? 'Course listing' : (isOpportunityDeadlinePassed(job) ? 'Closed, ' : 'Closes ') + escapeHtml((job.deadline || '').replace(/^Deadline\s+/i, '') || 'no deadline') + (!isOpportunityDeadlinePassed(job) && oppDaysLeftLabel(job) ? ', ' + escapeHtml(oppDaysLeftLabel(job)) : '')}</div></div>
                ${(() => { const v = oppViewsOf(job.id), n = people.length, sl = people.filter(a => ['shortlisted', 'interview', 'offer', 'offer_accepted'].includes(a.status || 'applied')).length;
                  return `<div class="cxq-card op-card"><div class="top"><span class="tx"><b>How it's doing</b><small>Each person counts once</small></span><span class="pc">${v ? Math.round(n / v * 100) + '%' : '—'}</span></div>
                    <div class="row"><div class="cell"><b>${v}</b><span>Views</span></div><div class="cell"><b>${n}</b><span>${isCourse ? 'Enrolled' : 'Applicants'}</span></div><div class="cell"><b>${isCourse ? '—' : sl}</b><span>${isCourse ? '' : 'Shortlisted'}</span></div></div>
                    ${opActs([`<button class="act" onclick="openEditOpportunity('${job.id}')">Edit listing</button>`, `<button class="act" onclick="shareOpportunityLink('${job.id}')">Share</button>`])}</div>`; })()}
                ${isCourse ? `
                  <button onclick="goToJobCourse('${job.id}')" class="w-full flex items-center gap-3 bg-white rounded-3xl p-4 mb-5 shadow-sm border border-gray-100 text-left">
                    <div class="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};">${Icon('book','w-5 h-5')}</div>
                    <div class="flex-1 min-w-0">
                      <div class="font-semibold text-sm text-gray-800">Manage Course</div>
                      <div class="text-xs text-gray-400">Add modules, graded exams &amp; announcements, and see learner progress</div>
                    </div>
                    <span class="text-gray-400 flex-shrink-0">${RowArrow('w-4 h-4')}</span>
                  </button>
                  <div class="text-center mb-5">
                    <div class="text-2xl font-bold" style="color:${NAVY};">${people.length}</div>
                    <div class="text-xs text-gray-400">Enrolled</div>
                  </div>
                  <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Enrolled people</div>
                  ${people.length ? people.map((a, i) => jobDashboardApplicantRowHTML(job, a, i === people.length - 1, false)).join('') : `
                    <div class="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-gray-500 text-sm">
                      No enrollments yet.
                    </div>`}
                ` : `
                  ${tabsAndList}`}
              </div>
            </div>`;
        }

        function openJobOrClassroom(id){
          const job = findJob(id);
          const app = jobApplication(job);
          if (job && job.type === 'Course' && app && !isCurrentUserAdmin()) {
            goToJobCourse(job.id);
            return;
          }
          openJobDetail(id);
        }

        function createLinkedCourse(job){
          const course = {
            id: 'course' + Date.now() + Math.random().toString(36).slice(2,6),
            org: job.org || TEAM_STITCH_TEACHER,
            title: job.title,
            description: job.description || '',
            deliveryType: 'uploaded',
            modules: [],
            resources: [],
            announcements: [],
            enrolledUsers: [],
            photo: job.coverImage || null,
            colorIndex: Math.floor(Math.random() * blueCardPalette.length),
            motifIndex: Math.floor(Math.random() * classCardMotifs.length),
            opportunityId: job.id,
          };
          allCourses.unshift(course);
          postCourseInsertRemote(course);
          return course.id;
        }

        async function syncLinkedCourseMeta(job){
          if (!job.courseId) return;
          const c = allCourses.find(x => x.id === job.courseId);
          if (!c) return;
          c.title = job.title;
          c.description = job.description || '';
          if (job.org) c.org = job.org;
          if (job.coverImage) c.photo = job.coverImage;
          await postCourseInsertRemote(c);
        }

        function enrollJobCourse(job){
          if (!job.courseId) job.courseId = createLinkedCourse(job);
          if (!enrolledCourseIds.includes(job.courseId)) enrolledCourseIds.push(job.courseId);
        }

        function goToJobCourse(jobId){
          const job = findJob(jobId);
          if (!job) return;
          if (!job.courseId) {
            job.courseId = createLinkedCourse(job);
            postOpportunityInsertRemote(job);
          }
          // Opened from Opportunities, so stay on that tab and remember which page to come back to.
          // Back goes to that page, or the Opportunities list if there wasn't one.
          if (currentOverlayKind === 'jobDashboard') {
            jobDashboardViewingId = job.id;
            overlayReturnTo = 'jobDashboard';
          } else if (currentOverlayKind === 'jobDetail' || currentOverlayKind === 'jobApply') {
            activeJobId = job.id;
            jobDetailMenuOpen = false;
            overlayReturnTo = 'jobDetail';
          } else {
            overlayReturnTo = null;
          }
          openCourseDetail(job.courseId);
        }

        async function finalizeJobApplication(id, docsPayload){
          const job = findJob(id);
          if (!job) return false;
          // Website listings: the person applies on the poster's site, so nothing is recorded here
          // (it used to add them to the poster's applicant list even if they never applied)
          if (job.type !== 'Course' && job.applyMethod === 'website' && job.website) {
            window.open(ensureUrlScheme(job.website), '_blank');
            return true;
          }
          const hadApp = !!jobApplications[id];
          const app = jobApplications[id] = jobApplications[id] || {};
          app.status = 'applied';
          app.appliedDate = Date.now();
          app.statusUpdatedDate = Date.now();
          if (job.type === 'Course') {
            enrollJobCourse(job);
          }
          queueSaveUserState();
          if (job.type !== 'Course') {
            // Record this applicant on the opportunity itself, and only call it sent once the server has it
            const ok = await syncJobApplicant(job, docsPayload);
            if (!ok) {
              if (!hadApp) delete jobApplications[id];
              job.applicants = (job.applicants || []).filter(a => a.id !== currentUserId);
              queueSaveUserState();
              openAppAlertModal("Your application didn't reach the poster. Check your connection and try again. Your answers and files are still here.");
              return false;
            }
            const owner = job.createdByUserId || oppOwners[job.id];
            if (owner && owner !== currentUserId) {
              notifyUserRemote(owner, { type: 'application_received', title: 'New applicant',
                message: ((jobApplyDraft && jobApplyDraft.fullName) || (typeof profileData !== 'undefined' && profileData.name) || 'Someone') + ' applied for "' + job.title + '".', jobId: job.id });
            }
          }
          const jobsContentEl = document.getElementById('jobs-content');
          if (jobsContentEl) jobsContentEl.innerHTML = jobsContent();
          return true;
        }

        // ---- New look (matches the course pages): flat rows, plain icons, Tutor-style cards ----
        function opIcon(name){
          const P = { calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
            money: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
            doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/>',
            users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 1 0 0-6M21 20c0-2-1-4-3-4.5"/>', check: '<path d="M5 12l5 5L20 7"/>', book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM20 19v2H6"/>',
            mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
            bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10l5-3v10l-5-3"/>',
            quiz: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>', book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
            bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', plus: '<path d="M12 5v14M5 12h14"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
            image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
            graduate: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>', chev: '<path d="M9 6l6 6-6 6"/>' };
          return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.check}</svg>`;
        }
        function opFactRow(icon, value, label, right){
          return `<div class="op-fact"><span class="ic">${opIcon(icon)}</span><span class="tx"><b>${escapeHtml(value)}</b><small>${escapeHtml(label)}</small></span>${right ? `<span class="r">${right}</span>` : ''}</div>`;
        }
        function opPill(text, icon){ return `<span class="op-pill">${icon ? opIcon(icon) : ''}${escapeHtml(text)}</span>`; }
        function opActs(btns){ return `<div class="op-acts">${btns.filter(Boolean).join('')}</div>`; }

        // Share a listing: the same sheet as posts (your people, Share, Copy link, WhatsApp, Messages), with the listing's picture and
        // description on top. /o/<id> is the address that shows that picture and text in WhatsApp and other apps (see _worker.js).
        function oppShareLink(id){ return location.origin + '/o/' + encodeURIComponent(id); }
        function oppShareText(job){
          return oppDescSections(job.description).map(x => x.body).join('\n').split('\n').map(l => l.trim().replace(/^[~•*\-–]+\s*/, '')).filter(Boolean).join(', ').replace(/([.!?,:;]),\s/g, '$1 ').replace(/\s+/g, ' ').slice(0, 200);
        }
        function oppShareCover(job){ return job.coverImage || (job.type === 'Course' && job.courseId && (allCourses.find(x => x.id === job.courseId) || {}).photo) || ''; }
        function shareOpportunityLink(id){
          const job = findJob(id); if (!job || document.getElementById('opp-share')) return;
          shareSelected = new Set();
          shareOppId = id;
          const d = document.createElement('div');
          d.id = 'opp-share';
          d.innerHTML = shareSheetWrapperHTML({ id: SHARE_OPP });
          const top = d.querySelector('.shx-top'), pic = oppShareCover(job), text = oppShareText(job);
          top.insertAdjacentHTML('beforebegin', `<div class="opp-shp">${pic ? `<img src="${escapeHtml(pic)}" alt="" onerror="this.remove()">` : ''}<div><b>${escapeHtml(job.title)}</b><span>${escapeHtml(text || job.org || '')}</span></div></div>`);
          document.body.appendChild(d);
          pushModalBackHandler(fromPop => closeShareSheet(fromPop));
        }
        function oppTopSaveIcon(on){ return `<svg viewBox="0 0 24 24" width="23" height="23" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.500 4h11A1.500 1.500 0 0 1 19 5.500V20.500l-7-4.700-7 4.700V5.500A1.500 1.500 0 0 1 6.500 4z"/></svg>`; }
        function oppTopActions(job){
          return `<span class="opp-top"><button type="button" class="opp-top-save" data-save-job="${job.id}" onclick="toggleSaveJob('${job.id}')" aria-label="${job.saved ? 'Saved' : 'Save'}" title="${job.saved ? 'Saved' : 'Save'}">${oppTopSaveIcon(job.saved)}</button><button type="button" onclick="shareOpportunityLink('${job.id}')" aria-label="Share" title="Share">${hdrIcon('share')}</button></span>`;
        }
        // Tapping a shared listing in a chat
        function openSharedOppFromChat(id){
          if (!id) return;
          const chat = currentOverlayKind === 'conversation';
          openJobDetail(String(id));
          if (chat) overlayReturnTo = 'conversation';   // Back goes to the chat it was tapped in
        }
        function checkPendingOppLink(){
          let id = null;
          try { id = new URLSearchParams(window.location.search || '').get('opp'); } catch (e) {}
          if (!id) return;
          history.replaceState(null, '', window.location.pathname);
          let tries = 0;
          const t = setInterval(() => {
            tries++;
            if (findJob(id)) { clearInterval(t); openJobDetail(id); }
            else if (tries > 40) { clearInterval(t); openAppAlertModal("This listing isn't available anymore."); }
          }, 500);
        }

        // ---- Listing page helpers ----
        function oppMoneyIcon(cls){
          return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.2v.01M18 14.8v.01"/></svg>`;
        }
        function oppIcon(name, cls){ return (name === 'coin' || name === 'money') ? oppMoneyIcon(cls) : Icon(name, cls); }
        // "ABOUT THE ROLE" style lines become section headings; everything else is paragraph text
        function oppDescSections(text){
          const lines = String(text || '').replace(/\r/g, '').split('\n');
          const isHead = (l) => { const t = l.trim(); return t.length >= 3 && t.length <= 42 && t === t.toUpperCase() && /[A-Z]/.test(t) && !/[.!?,:;]$/.test(t) && t.split(/\s+/).length <= 6; };
          const out = []; let cur = { h: '', body: [] };
          lines.forEach(l => {
            if (isHead(l)) { if (cur.h || cur.body.join('').trim()) out.push(cur); cur = { h: l.trim(), body: [] }; }
            else cur.body.push(l);
          });
          if (cur.h || cur.body.join('').trim()) out.push(cur);
          return out.map(x => ({ h: x.h, body: x.body.join('\n').trim() })).filter(x => x.h || x.body);
        }
        // The poster's own "HOW TO APPLY" paragraph is shown inside the How to apply card instead of twice
        function oppHowNote(job){
          const sec = oppDescSections(job.description).find(x => /^HOW TO (APPLY|JOIN)$/.test(x.h));
          return sec ? sec.body : '';
        }
        function oppDaysLeftLabel(job){
          const dt = (typeof parsedOpportunityDeadline === 'function') ? parsedOpportunityDeadline(job) : null;
          if (!dt) return '';
          const now = new Date();
          const days = Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
          if (days <= 0) return 'Closes today';
          if (days === 1) return 'Closes tomorrow';
          return days + ' days left';
        }
        // The key facts shown as cards at the top of a listing
        function oppFactCards(job){
          const isCourse = job.type === 'Course';
          const det = Array.isArray(job.details) ? job.details.filter(x => x && x.key && x.value) : [];
          const byKey = {}; det.forEach(x => { byKey[x.key] = x; });
          const cards = [];
          const dl = (job.deadline || '').replace(/^Deadline\s+/i, '');
          if (dl) cards.push({ icon: 'calendar', label: isCourse ? 'Start' : 'Deadline', value: dl, sub: isCourse ? '' : oppDaysLeftLabel(job) });
          const whereDet = byKey.where || byKey.studyWhere;
          cards.push({ icon: 'pin', label: 'Location', value: job.mode || 'On-site', sub: (whereDet && whereDet.value && whereDet.value !== job.mode) ? (job.mode === 'Online' ? 'Based in ' : '') + whereDet.value : '' });
          const payBits = [byKey.payType && byKey.payType.value, byKey.stipend && byKey.stipend.value, byKey.pay && byKey.pay.value].filter(Boolean);
          const used = { where: 1, studyWhere: 1, payType: 1, stipend: 1, pay: 1, length: 1, employment: 1, hours: 1 };
          det.forEach(x => { if (!used[x.key]) cards.push({ icon: x.icon || 'check', label: x.label, value: x.value, sub: '' }); });
          if (payBits.length) cards.push({ icon: 'money', label: 'Pay', value: payBits[0], sub: payBits.slice(1).join(', ') });
          if (isCourse) cards.push({ icon: 'money', label: 'Price', value: job.priceType === 'paid' ? (job.price || 'Paid') : 'Free', sub: '' });
          return cards;
        }
        function oppFactCardHTML(c){
          return `<div class="opp-fact-card opp-fcard" style="padding:14px;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;color:#64748b;font-size:11px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;"><span style="color:#2563eb;display:inline-flex;">${oppIcon(c.icon, 'w-4 h-4')}</span><span style="min-width:0;">${escapeHtml(c.label)}</span></div>
            <div class="opp-fact-v" style="margin-top:8px;font-size:15px;font-weight:700;color:#0f172a;line-height:1.25;overflow-wrap:anywhere;">${escapeHtml(c.value)}</div>
            ${c.sub ? `<div style="margin-top:2px;font-size:12px;color:#94a3b8;">${escapeHtml(c.sub)}</div>` : ''}</div>`;
        }
        function oppChipHTML(icon, text){
          return `<span class="jb-pill" style="display:inline-flex;align-items:center;gap:6px;background:rgba(10,37,64,0.08);color:#0A2540;border-radius:999px;padding:7px 12px;font-size:12.5px;font-weight:600;"><span style="display:inline-flex;">${oppIcon(icon, 'w-4 h-4')}</span>${escapeHtml(text)}</span>`;
        }
        function oppSectionHTML(h, inner){
          return `<div style="margin-bottom:18px;">${h ? `<div style="font-size:11.5px;font-weight:800;letter-spacing:.06em;color:#2563eb;text-transform:uppercase;margin-bottom:6px;">${escapeHtml(h)}</div>` : ''}${inner}</div>`;
        }
        function jobDetailBodyHTML(job){
          const isCourse = job.type === 'Course';
          const det = Array.isArray(job.details) ? job.details.filter(x => x && x.key && x.value) : [];
          const byKey = {}; det.forEach(x => { byKey[x.key] = x; });
          const pills = [opPill(job.type, job.type === 'Scholarship' || job.type === 'Internship' ? 'graduate' : (isCourse ? 'book' : 'briefcase'))];
          const openRoles = Array.isArray(job.roles) ? job.roles.filter(Boolean) : [];
          if (openRoles.length > 1) pills.push(opPill(openRoles.length + ' open roles'));
          // key facts as flat rows with plain icons
          const rows = [];
          const dl = (job.deadline || '').replace(/^Deadline\s+/i, '');
          if (dl) rows.push(opFactRow('calendar', dl, isCourse ? 'Start' : 'Deadline', isCourse ? '' : escapeHtml(oppDaysLeftLabel(job))));
          const whereDet = byKey.where || byKey.studyWhere;
          rows.push(opFactRow('pin', [job.mode || 'On-site', whereDet && whereDet.value !== job.mode ? whereDet.value : ''].filter(Boolean).join(', '), 'Location'));
          const payBits = [byKey.pay && byKey.pay.value, byKey.stipend && byKey.stipend.value, byKey.payType && byKey.payType.value].filter(Boolean);
          if (payBits.length) rows.push(opFactRow('money', payBits[0], ['Pay'].concat(payBits.slice(1)).join(', ')));
          if (isCourse) rows.push(opFactRow('money', job.priceType === 'paid' ? (job.price || 'Paid') : 'Free', 'Price'));
          const pattern = [byKey.length && byKey.length.value, byKey.employment && byKey.employment.value, byKey.hours && byKey.hours.value, job.duration].filter(Boolean);
          if (pattern.length) rows.push(opFactRow('clock', pattern.slice(0, 2).join(', '), 'Length'));
          const used = { where: 1, studyWhere: 1, payType: 1, stipend: 1, pay: 1, length: 1, employment: 1, hours: 1 };
          det.forEach(x => { if (!used[x.key]) rows.push(opFactRow('check', x.value, x.label || '')); });
          const secs = oppDescSections(job.description).filter(x => !/^HOW TO (APPLY|JOIN)$/.test(x.h));
          const text = t => `<div class="op-body">${escapeHtml(t)}</div>`;
          const nice = h => h ? h.charAt(0) + h.slice(1).toLowerCase() : '';
          let desc = !secs.length ? `<div class="op-sec">About the role</div>${text('No description provided.')}`
            : secs.map((x, i) => `<div class="op-sec">${escapeHtml(nice(x.h) || (i ? '' : (isCourse ? 'About the course' : 'About the role')))}</div>${text(x.body)}`).join('');
          const rolesHTML = openRoles.length ? `<div class="op-sec">Open roles</div><div class="op-pills">${openRoles.map(r => opPill(r)).join('')}</div>` : '';
          return `<div class="op-pills">${pills.join('')}</div><div class="op-facts">${rows.join('')}</div>${desc}${rolesHTML}`;
        }
        function oppHowToCardHTML(title, inner, note){
          return `<div class="cxq-card op-card"><div class="top"><span class="tx"><b>${title}</b></span></div><div class="op-cbody">${note ? `<div style="white-space:pre-wrap;margin-bottom:6px;">${escapeHtml(note)}</div>` : ''}${inner}</div></div>`;
        }
        function toggleSaveJobFromDetail(id, btn){
          toggleSaveJob(id);
          const job = findJob(id);
          if (btn && job) { btn.style.color = job.saved ? ROYAL : '#475569'; btn.classList.toggle('is-saved', !!job.saved); }
        }

        // The poster's photo: only on the opened opportunity, never in the lists.
        const OPP_COV_CSS = `<style>
          .op-cov{display:block;width:100%;aspect-ratio:16/9;max-height:340px;padding:0;margin:0 0 18px;border:0;border-radius:0;overflow:hidden;background:#f2f4f7}.op-cov img{display:block;width:100%;height:100%;object-fit:cover}
          body.dark-mode .op-cov{background:#232325}
          .op-covadd{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;height:132px;border:1.5px dashed #cfd6e0;border-radius:0!important;background:#fff;color:#1e90ff;font:400 15px Gendy,Montserrat,sans-serif}body.dark-mode .op-covadd{background:#121212;border-color:#4a4a4e;color:#f2f2f2}
          .op-newl .op-cov{margin-bottom:10px}.op-covbtns{display:flex;gap:8px}
        </style>`;
        function oppCoverHTML(src, title){
          return src ? `${OPP_COV_CSS}<div class="op-cov"><img src="${escapeHtml(src)}" alt="Photo for ${escapeHtml(title || 'this opportunity')}" decoding="sync" onerror="this.parentNode.remove()"></div>` : '';
        }
        function jobDetailHTML(){
          const job = findJob(activeJobId);
          if (!job) return `${overlayHeader('Opportunity', '20px', null, null, { deskCrumb: [['Jobs', "closeOverlay()"], ['Opportunity']] })}<div class="p-5 text-center text-gray-400 text-sm">${oppLoadingIds[activeJobId] ? 'Loading this listing...' : 'This listing is no longer available.'}</div>`;
          const isCourse = job.type === 'Course';
          const isWebsiteJob = !isCourse && job.applyMethod === 'website' && !!job.website;
          const applyLabel = isCourse ? 'Enroll' : (isWebsiteJob ? 'Go to website' : 'Apply');
          const detailRow = (icon, label, value) => `
            <div class="flex items-center gap-3 py-2.5 ${label === 'Type' ? '' : 'border-t border-gray-100'}">
              <div class="w-8 h-8 flex items-center justify-center text-[${NAVY}] flex-shrink-0">${Icon(icon,'w-4 h-4')}</div>
              <div class="flex-1 min-w-0 flex items-center justify-between gap-3">
                <span class="text-xs text-gray-400">${label}</span>
                <span class="text-sm font-semibold text-gray-800 text-right">${value}</span>
              </div>
            </div>`;
          const canManage = canCurrentUserManageJob(job);
          return `
            <div class="flex-1 overflow-y-auto">
            ${canManage
              ? menuOverlayHeader('Opportunity', jobDetailMenuOpen, 'toggleJobDetailMenu', jobDetailMenuDropdownHTML(job), {titleSize: 'text-lg', icons: jobOwnerIcons(job), deskCrumb: [['Jobs', "closeOverlay()"], ['Opportunity']] })
              : overlayHeader('Opportunity', '20px', null, null, { hideOnScroll: true, right: true, actions: oppTopActions(job), deskCrumb: [['Jobs', "closeOverlay()"], ['Opportunity']] })}
            <div class="px-5 op-pg" style="padding-top:20px;padding-bottom:50px;">
              ${oppCoverHTML(job.coverImage || (isCourse && job.courseId && (allCourses.find(x => x.id === job.courseId) || {}).photo) || '', job.title)}
              <div class="mb-1">
                <div class="op-title">${escapeHtml(job.title)}</div>
                <div class="op-sub">${isCourse ? escapeHtml(stitchOrgName(job.org)) : escapeHtml(job.org || '')}</div>
                ${(job.createdByUsername || job.createdByName) ? `<div style="margin-top:2px;font-size:12px;color:#94a3b8;">Posted by ${job.createdByUsername ? '@' + escapeHtml(String(job.createdByUsername).replace(/^@+/, '')) : escapeHtml(job.createdByName)}</div>` : ''}
              </div>
              ${jobDetailBodyHTML(job)}
              ${isCourse ? oppHowToCardHTML('How to join', `No application or letter needed: just enroll for free${job.priceType === 'paid' ? ', or pay the enrollment fee where applicable' : ''} to get started.${job.email ? ` Questions go to <span style="font-weight:600;">${escapeHtml(job.email)}</span>.` : ''}`, oppHowNote(job)) : (job.applyMethod === 'website' && job.website ? oppHowToCardHTML('How to apply', `Applications are handled on their website: <a href="${ensureUrlScheme(job.website)}" target="_blank" rel="noopener" style="font-weight:700;color:${NAVY};overflow-wrap:anywhere;">${escapeHtml(job.website)}</a>`, oppHowNote(job)) : oppHowToCardHTML('How to apply', `Applications go straight to the poster here in the app, no email needed. Have ready: <span style="font-weight:600;">${['resume'].concat((job.requiredDocs || []).filter(id => id !== 'resume')).map(id => escapeHtml(oppDocLabel(id))).join(', ')}</span>.`, oppHowNote(job)))}
              ${isJobApplied(job) && !isCourse ? jobApplicationTrackerHTML(job) : ''}
              ${(isCourse && canManage) ? `
                <button onclick="goToJobCourse('${job.id}')" class="w-full flex items-center gap-3 bg-white rounded-3xl p-4 mb-4 shadow-sm border border-gray-100 text-left">
                  <div class="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};">${Icon('book','w-5 h-5')}</div>
                  <div class="flex-1 min-w-0">
                    <div class="font-semibold text-sm text-gray-800">Manage Course</div>
                    <div class="text-xs text-gray-400">Add modules, graded exams &amp; announcements, and see learner progress</div>
                  </div>
                  <span class="text-gray-400 flex-shrink-0">${RowArrow('w-4 h-4')}</span>
                </button>` : ''}
              <div class="text-center opp-sticky-bar" style="position:sticky;bottom:0;z-index:5;margin:8px -20px 0;padding:14px 20px calc(16px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(248,250,252,0),#f8fafc 38%);">
                <div style="display:flex;gap:10px;align-items:center;">
                ${`<button type="button" onclick="toggleSaveJobFromDetail(\'${job.id}\', this)" aria-label="Save" data-save-job="${job.id}" class="like-tap save-tap opp-save-btn${job.saved ? ' is-saved' : ''}" style="flex-shrink:0;width:52px;height:52px;border-radius:999px;background:#fff;border:1.5px solid #dbe3f0;display:flex;align-items:center;justify-content:center;color:${job.saved ? ROYAL : '#475569'};">${Icon(job.saved ? 'bookmark' : 'bookmarkOutline','w-5 h-5')}</button>`}
                <div style="flex:1;min-width:0;">
                ${(canManage && !isCourse) ? `<button onclick="openJobDashboard('${job.id}')" class="pill-cta w-full inline-flex items-center justify-center text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg,${NAVY},${ROYAL});padding:14px 0;">See applicants (${(job.applicants || []).length})</button>`
                  : (!isCourse && isOpportunityDeadlinePassed(job) && !isJobApplied(job)) ? `<div class="w-full inline-flex items-center justify-center rounded-full font-semibold text-sm" style="background:#eef0f3;color:#6b7280;padding:14px 0;">Applications closed</div>`
                  : isWebsiteJob
                  ? `<button onclick="openJobApply('${job.id}')" class="pill-cta w-full inline-flex items-center justify-center text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">${applyLabel}</button>`
                  : (isJobApplied(job)
                  ? (isCourse
                      ? `<button onclick="goToJobCourse('${job.id}')" class="pill-cta w-full inline-flex items-center justify-center gap-2 text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">${Icon('book','w-4 h-4')} Go to Course</button>`
                      : (myJobApplicantStatus(job) === 'offer' ? '' : `<div class="w-full inline-flex items-center justify-center rounded-full font-bold text-sm text-white jb-pill" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">${escapeHtml(jobStatusMeta(job).label)}</div>`))
                  : `<button onclick="openJobApply('${job.id}')" class="pill-cta w-full inline-flex items-center justify-center text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">${applyLabel}</button>`)}
                </div>
                </div>
              </div>
              ${canManage ? '' : `<div class="text-center pb-2"><button onclick="openReportOpportunity('${job.id}')" class="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400">${Icon('flag','w-3.5 h-3.5')} Report this listing</button></div>`}
            </div>
            </div>`;
        }

        let activeApplyJobId = null;
        // documents: { [docTypeId]: { file, fileName } } = poster-required (or optional resume) files.
        // additionalDocuments: [{ file, fileName }] = anything else they add.
        let jobApplyDraft = { fullName:'', email:'', phone:'', dob:'', dobIso:'', location:'', letterText:'', answers:{}, documents:{}, additionalDocuments:[] };
        let jobApplyErrors = { fullName:'', email:'', phone:'', dob:'', location:'' };

        // ---- Job application form ----
        function resetJobApplyDraft(){
          const prefillName = (typeof profileData !== 'undefined' && profileData.name) || '';
          jobApplyDraft = { fullName: prefillName, email: currentUserEmail || '', phone:'', dob:'', dobIso:'', location: careerKnownLocation(), letterText:'', answers:{}, documents:{}, additionalDocuments:[] };
          jobApplyErrors = { fullName:'', email:'', phone:'', dob:'', location:'' };
        }

        function openJobApply(id){
          const job = findJob(id);
          // Website-based opportunities don't need our in-app form (name, email, cover letter, etc.)
          if (job && job.type !== 'Course' && job.applyMethod === 'website' && job.website) {
            finalizeJobApplication(id);
            return;
          }
          if (job && isJobOwnedByCurrentUser(job)) { openAppAlertModal("This is your own listing, so you can't apply to it."); return; }
          if (job && job.type !== 'Course' && isOpportunityDeadlinePassed(job)) { openAppAlertModal('Applications for this listing are closed. The deadline has passed.'); return; }
          activeApplyJobId = id;
          resetJobApplyDraft();
          jobApplyStep = 1; jobApplySent = null;
          if (job && job.type !== 'Course' && jobApplyLoadDraft(id)) setTimeout(() => { if (typeof showToast === 'function') showToast('Picked up where you left off'); }, 300);
          jobApplyPaymentBusy = false;
          jobApplySubmitBusy = false;
          openOverlay('jobApply');
        }

        function updateJobApplyField(field, value){
          jobApplyDraft[field] = value;
          if (jobApplyErrors[field]) {
            jobApplyErrors[field] = '';
            const errEl = document.getElementById('job-apply-error-' + field);
            if (errEl) errEl.remove();
            const inputEl = document.getElementById('job-apply-input-' + field);
            if (inputEl) inputEl.classList.remove('field-invalid');
          }
        }

        // Date of birth: typed as DD/MM/YYYY, slashes are inserted as digits are typed.
        function onJobApplyDobInput(el){
          const formatted = formatTypedDateDigits(el.value);
          if (el.value !== formatted) el.value = formatted;
          const parsed = parseTypedDateDDMMYYYY(formatted, { allowFuture: false });
          jobApplyDraft.dobIso = parsed.error ? '' : parsed.iso;
          updateJobApplyField('dob', formatted);
        }

        function jobApplyDobRow(){
          const err = jobApplyErrors.dob;
          return `
            <div class="mb-4">
              <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Date of birth</label>
              <input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="10" id="job-apply-input-dob" value="${escapeHtml(jobApplyDraft.dob || '')}" oninput="onJobApplyDobInput(this)" placeholder="DD/MM/YYYY" class="w-full bg-gray-100 flow-outline rounded-2xl px-4 py-3 text-sm${err ? ' field-invalid' : ''}" style="outline:none;${err ? 'border-color:#dc2626;' : ''}">
              ${err ? `<div class="field-error" id="job-apply-error-dob">${escapeHtml(err)}</div>` : ''}
              ${typedDateHintHTML()}
            </div>`;
        }

        // Whole years since an 'YYYY-MM-DD' date of birth ('' if missing/invalid).
        function jobAgeFromISO(iso){
          const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
          if (!m) return '';
          const y = +m[1], mo = +m[2], d = +m[3];
          const now = new Date();
          let age = now.getFullYear() - y;
          if ((now.getMonth() + 1) < mo || ((now.getMonth() + 1) === mo && now.getDate() < d)) age--;
          return (age >= 0 && age < 130) ? age : '';
        }

        function jobApplyFieldRow(label, field, placeholder, type){
          const err = jobApplyErrors[field];
          return `
            <div class="mb-4">
              <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">${label}</label>
              <input type="${type || 'text'}" id="job-apply-input-${field}" value="${escapeHtml(jobApplyDraft[field] || '')}" oninput="updateJobApplyField('${field}', this.value)" placeholder="${placeholder || ''}" class="w-full bg-gray-100 flow-outline rounded-2xl px-4 py-3 text-sm${err ? ' field-invalid' : ''}" style="outline:none;${err ? 'border-color:#dc2626;' : ''}">
              ${err ? `<div class="field-error" id="job-apply-error-${field}">${escapeHtml(err)}</div>` : ''}
            </div>`;
        }

        // ---- Type-specific application questions ----
        // Each listing type asks its own questions, each with an example so applicants know what to
        // type. Answers are saved with the application (answers[] and written into the cover note).
        const OPP_APPLY_QS = {
          'Job': { head: 'About your experience', fields: [
            { id:'recentRole', label:'Most recent role', kind:'text', ph:'e.g. Sales assistant, Melcom Kumasi', ex:'Sales assistant at Melcom, 8 months. Or: National service at KNUST Finance Office.' },
            { id:'experience', label:'Years of experience', kind:'chips', options:['None','Under 1','1 to 3','3 to 5','5+'], icon:'briefcase' },
            { id:'startDate', label:'When can you start?', kind:'chips', options:['Immediately','In 2 weeks','In a month'], icon:'clock' },
            { id:'salary', label:'Expected salary', kind:'text', ph:'e.g. GHS 2,500 a month', ex:'GHS 2,500 a month', opt:true },
            { id:'fit', label:'Why you are a good fit', kind:'area', ph:'I have used Excel and Power BI for two years and built a sales dashboard for my department...', hint:'Say what you have done, then what you can do for them. Two or three sentences is enough.', rows:4 },
          ]},
          'Internship': { head: 'About your studies', fields: [
            { id:'school', label:'School and programme', kind:'text', ph:'e.g. KNUST, BSc Economics', ex:'KNUST, BSc Economics' },
            { id:'level', label:'Level', kind:'chips', options:['Level 100','Level 200','Level 300','Level 400','Graduate'], icon:'graduate' },
            { id:'cgpa', label:'CGPA', kind:'text', ph:'e.g. 3.4 out of 4.0', ex:'3.4 out of 4.0', opt:true },
            { id:'free', label:'When are you free?', kind:'chips', options:['June to August','Long vacation','Part-time term'], icon:'clock' },
            { id:'skills', label:'Skills for this internship', kind:'text', ph:'e.g. Canva, social media, report writing', ex:'Canva, social media, report writing' },
            { id:'why', label:'Why this internship', kind:'area', ph:'I run my hall social media page with 3,000 followers and want to learn campaign planning...', hint:'Mention one thing you have done that relates to this internship.', rows:4 },
          ]},
          'Scholarship': { head: 'About your studies', fields: [
            { id:'school', label:'School and programme', kind:'text', ph:'e.g. Opoku Ware SHS, General Arts', ex:'Opoku Ware SHS, General Arts. Or: KNUST, BSc Economics.' },
            { id:'level', label:'Level of study', kind:'chips', options:['Senior High','Undergraduate','Postgraduate'], icon:'graduate' },
            { id:'grade', label:'WASSCE aggregate or CGPA', kind:'text', ph:'e.g. Aggregate 9, or CGPA 3.6', ex:'Aggregate 9, or CGPA 3.6' },
            { id:'income', label:'Household monthly income', kind:'chips', options:['Under GHS 1,000','1,000 to 3,000','Above 3,000'], icon:'coin' },
            { id:'need', label:'Why do you need this scholarship?', kind:'area', ph:'My mother sells vegetables and cannot pay my tuition. I have been on partial fees since level 100...', hint:'Be honest and specific about your situation.', rows:4 },
            { id:'plan', label:'What will you do with it?', kind:'area', ph:'Finish my degree and start a tutoring centre for JHS students in my community in Ejisu...', hint:'Tell them what the award will let you achieve.', rows:4 },
          ]},
          'Part-time': { head: 'About your availability', fields: [
            { id:'days', label:'When can you work?', kind:'chips', options:['Weekdays','Weekends','Evenings','Flexible'], icon:'clock' },
            { id:'hours', label:'Hours you can give each week', kind:'text', ph:'e.g. 15 hours', ex:'15 hours, mostly Saturday and Sunday' },
            { id:'recentRole', label:'Any similar work you have done', kind:'text', ph:'e.g. Cashier at a provision shop', ex:'Cashier at a provision shop, 3 months', opt:true },
            { id:'fit', label:'Why you want this work', kind:'area', ph:'I live five minutes from the shop, I am good with customers and I can start this week...', hint:'Mention where you live and when you can start.', rows:3 },
          ]},
          'Other': { head: 'About you', fields: [
            { id:'relevant', label:'Relevant experience or skills', kind:'text', ph:'e.g. Led a 10-member student project team', ex:'Led a 10-member student project team' },
            { id:'fit', label:'Why you are applying', kind:'area', ph:'I want to help with this because I have done similar work at my department...', hint:'Say what you can contribute in two or three sentences.', rows:4 },
          ]},
        };
        function oppApplyConfig(job){
          if (!job || job.type === 'Course') return null;
          return OPP_APPLY_QS[job.type] || OPP_APPLY_QS['Job'];
        }
        // Questions shown to the applicant: when the listing has several roles, the first question is which one
        function oppApplyFields(job){
          const cfg = oppApplyConfig(job); if (!cfg) return [];
          const roles = Array.isArray(job.roles) ? job.roles.filter(Boolean) : [];
          const roleQ = roles.length ? [{ id:'role', label:'Which role are you applying for?', kind:'chips', options: roles, icon:'briefcase' }] : [];
          return roleQ.concat(cfg.fields);
        }
        function jobApplyQuestionsHTML(job){
          const cfg = oppApplyConfig(job);
          if (!cfg) return '';
          const LAB = 'text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block';
          const answers = jobApplyDraft.answers || {};
          const errOf = (id) => jobApplyErrors['a_' + id];
          const errHTML = (id) => errOf(id) ? `<div class="field-error" id="job-apply-error-a_${id}">${escapeHtml(errOf(id))}</div>` : '';
          return `<div class="op-sec" style="margin-top:4px;">${escapeHtml(cfg.head.charAt(0) + cfg.head.slice(1).toLowerCase())}</div>` + oppApplyFields(job).map(f => {
            const label = escapeHtml(f.label) + (f.opt ? ' (optional)' : '');
            if (f.kind === 'chips') {
              return `<div class="mb-4" id="job-apply-q-${f.id}"><label class="${LAB}">${label}</label>
                <div class="auth-intent-row" style="padding:6px 2px 6px;">${f.options.map((o, oi) => `<button type="button" onclick="setJobApplyChoiceAt('${f.id}', ${oi})" class="auth-intent-chip ${answers[f.id] === o ? 'on' : ''}">${Icon(f.icon || 'check','w-4 h-4')}<span>${escapeHtml(o)}</span></button>`).join('')}</div>
                ${errHTML(f.id)}</div>`;
            }
            if (f.kind === 'area') {
              return `<div class="mb-4" id="job-apply-q-${f.id}"><label class="${LAB}">${label}</label>
                <textarea id="job-apply-input-a_${f.id}" oninput="updateJobApplyAnswer('${f.id}', this.value)" placeholder="${escapeHtml(f.ph || '')}" rows="${f.rows || 4}" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm" style="outline:none;resize:none;border:1.5px solid ${errOf(f.id) ? '#dc2626' : '#cbd5e1'};">${escapeHtml(answers[f.id] || '')}</textarea>
                ${errHTML(f.id)}${f.hint ? `<div class="pa-hint">${escapeHtml(f.hint)}</div>` : ''}</div>`;
            }
            return `<div class="mb-4" id="job-apply-q-${f.id}"><label class="${LAB}">${label}</label>
              <input type="text" id="job-apply-input-a_${f.id}" value="${escapeHtml(answers[f.id] || '')}" oninput="updateJobApplyAnswer('${f.id}', this.value)" placeholder="${escapeHtml(f.ph || '')}" class="w-full bg-gray-100 flow-outline rounded-2xl px-4 py-3 text-sm${errOf(f.id) ? ' field-invalid' : ''}" style="outline:none;${errOf(f.id) ? 'border-color:#dc2626;' : ''}">
              ${errHTML(f.id)}${f.ex ? `<div class="pa-hint">Example: ${escapeHtml(f.ex)}</div>` : ''}</div>`;
          }).join('');
        }
        function updateJobApplyAnswer(id, value){
          if (!jobApplyDraft.answers) jobApplyDraft.answers = {};
          jobApplyDraft.answers[id] = value;
          if (jobApplyErrors['a_' + id]) {
            jobApplyErrors['a_' + id] = '';
            const e = document.getElementById('job-apply-error-a_' + id); if (e) e.remove();
            const i = document.getElementById('job-apply-input-a_' + id);
            if (i) { i.classList.remove('field-invalid'); i.style.borderColor = ''; }
          }
        }
        function setJobApplyChoiceAt(id, idx){
          const f = oppApplyFields(findJob(activeApplyJobId)).find(x => x.id === id);
          if (f && f.options && f.options[idx] != null) setJobApplyChoice(id, f.options[idx]);
        }
        function setJobApplyChoice(id, value){
          if (!jobApplyDraft.answers) jobApplyDraft.answers = {};
          jobApplyDraft.answers[id] = value;
          jobApplyErrors['a_' + id] = '';
          const ov = document.getElementById('overlay'); if (!ov) return;
          const sc = ov.querySelector('.overflow-y-auto'); const top = sc ? sc.scrollTop : 0;
          ov.innerHTML = jobApplyHTML();
          const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top;
        }
        // Validates the type-specific answers; returns the first missing field id (or '')
        function jobApplyValidateAnswers(job){
          const cfg = oppApplyConfig(job); if (!cfg) return '';
          const a = jobApplyDraft.answers || {};
          let first = '';
          oppApplyFields(job).forEach(f => {
            const v = String(a[f.id] || '').trim();
            let msg = '';
            if (!f.opt && !v) msg = f.kind === 'chips' ? 'Please choose one.' : 'Please fill this in.';
            else if (f.kind === 'area' && v && v.length < 20) msg = 'Please write a little more (at least a sentence).';
            if (msg) { jobApplyErrors['a_' + f.id] = msg; if (!first) first = f.id; }
          });
          return first;
        }
        // The answers written out in order, saved as the applicant's note the poster reads
        function jobApplyComposeNote(job){
          const cfg = oppApplyConfig(job); if (!cfg) return (jobApplyDraft.letterText || '').trim();
          const a = jobApplyDraft.answers || {};
          const parts = oppApplyFields(job).map(f => { const v = String(a[f.id] || '').trim(); return v ? f.label + '\n' + v : ''; }).filter(Boolean);
          const extra = (jobApplyDraft.letterText || '').trim();
          if (extra) parts.push(extra);
          return parts.join('\n\n');
        }

        // ---- Opportunity document types ----
        const OPP_DOC_TYPES = [
          { id: 'resume', label: 'Resume / CV', accept: '.pdf,.doc,.docx' },
          { id: 'applicationLetter', label: 'Application letter', accept: '.pdf,.doc,.docx' },
          { id: 'coverLetter', label: 'Cover letter', accept: '.pdf,.doc,.docx' },
          { id: 'transcript', label: 'Academic transcript', accept: '.pdf,.doc,.docx' },
          { id: 'portfolio', label: 'Portfolio', accept: '.pdf,.doc,.docx' },
          { id: 'idDocument', label: 'ID document', accept: '.pdf,.jpg,.jpeg,.png' },
        ];
        const OPP_DOC_ICONS = { resume:'file', applicationLetter:'mail', coverLetter:'edit', transcript:'graduate', portfolio:'folder', idDocument:'idCard' };
        // Documents the poster types themselves are stored in requiredDocs as 'custom:<label>', so the
        // saved shape stays a plain array of strings and every existing lookup keeps working.
        const OPP_CUSTOM_DOC_PREFIX = 'custom:';
        const OPP_CUSTOM_DOC_MAX = 5;
        let newOppCustomDocText = '';
        let newOppDocsOpen = false;
        function toggleNewOppDocs(){ newOppDocsOpen = !newOppDocsOpen; rerenderPostOpportunity(); }
        function oppDocType(id){
          const t = OPP_DOC_TYPES.find(x => x.id === id);
          if (t) return t;
          if (typeof id === 'string' && id.indexOf(OPP_CUSTOM_DOC_PREFIX) === 0) {
            return { id, label: id.slice(OPP_CUSTOM_DOC_PREFIX.length), accept: '.pdf,.doc,.docx,.jpg,.jpeg,.png', custom: true };
          }
          return null;
        }
        function oppDocLabel(id){ const t = oppDocType(id); return t ? t.label : id; }
        // Which shared file-validation profile (see FILE_ACCEPT_PROFILES) applies to each type.
        const OPP_DOC_VALIDATION_PROFILE = { resume: 'resume', applicationLetter: 'coverLetter', coverLetter: 'coverLetter', transcript: 'coverLetter', portfolio: 'coverLetter', idDocument: 'idDoc' };

        function jobApplyDocPicker(docId, label, accept, required){
          const doc = jobApplyDraft.documents[docId];
          const inputId = 'job-apply-doc-input-' + docId;
          return `<div class="op-row"><input type="file" id="${inputId}" accept="${accept}" class="hidden" onchange="handleJobApplyDocSelect(event, '${docId}')">
            <span class="ic">${opIcon('doc')}</span><span class="tx"><b>${escapeHtml(label)}</b><small>${doc ? escapeHtml(doc.fileName) + (doc.saved ? ', from your saved files' : '') : (required ? 'Required' : 'Optional')}</small></span>
            ${doc ? `<span class="op-st">Attached</span><button class="op-link" onclick="clearJobApplyDoc('${docId}')">Remove</button>` : `<button class="op-link" onclick="document.getElementById('${inputId}').click()">Add</button>`}</div>`;
        }

        function handleJobApplyDocSelect(event, docId){
          const file = event.target.files && event.target.files[0];
          if (!file) { event.target.value = ''; return; }
          const profileKey = OPP_DOC_VALIDATION_PROFILE[docId] || 'coverLetter';
          if (!validateOrRejectFile(event.target, file, profileKey)) return;
          event.target.value = '';
          jobApplyDraft.documents[docId] = { file, fileName: file.name };
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = jobApplyHTML();
        }

        function clearJobApplyDoc(docId){
          delete jobApplyDraft.documents[docId];
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = jobApplyHTML();
        }

        // Catch-all "any other relevant document" attachments
        function handleJobApplyAdditionalDocSelect(event){
          const file = event.target.files && event.target.files[0];
          if (!file) { event.target.value = ''; return; }
          if (!validateOrRejectFile(event.target, file, 'other')) return;
          event.target.value = '';
          jobApplyDraft.additionalDocuments.push({ file, fileName: file.name });
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = jobApplyHTML();
        }

        function removeJobApplyAdditionalDoc(index){
          jobApplyDraft.additionalDocuments.splice(index, 1);
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = jobApplyHTML();
        }

        // The "Documents" section of the apply form: the poster's required documents (resume first),
        // a resume picker even if optional, a cover note, and an "attach anything else" list.
        function jobApplyDocumentsHTML(job){
          const required = job.requiredDocs || [];
          const extraRequired = required.filter(id => id !== 'resume');
          return `<div class="op-sec">Documents</div><div class="op-sub" style="margin:-2px 0 4px;">PDF or Word, up to 10 MB.</div>
            <div class="op-rows">
            ${jobApplyDocPicker('resume', 'CV', '.pdf,.doc,.docx', true)}
            ${extraRequired.map(id => { const t = oppDocType(id); return t ? jobApplyDocPicker(t.id, t.label, t.accept, true) : ''; }).join('')}
            <input type="file" id="job-apply-extra-doc-input" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" class="hidden" onchange="handleJobApplyAdditionalDocSelect(event)">
            ${(jobApplyDraft.additionalDocuments || []).map((doc, i) => `<div class="op-row"><span class="ic">${opIcon('doc')}</span><span class="tx"><b>${escapeHtml(doc.fileName)}</b><small>Other document</small></span><button class="op-link" onclick="removeJobApplyAdditionalDoc(${i})">Remove</button></div>`).join('')}
            <div class="op-row"><span class="ic">${opIcon('doc')}</span><span class="tx"><b>Anything else</b><small>Transcript, certificates, samples</small></span><button class="op-link" onclick="document.getElementById('job-apply-extra-doc-input').click()">Add</button></div>
            </div>`;
        }

        // Uploads every attached file to Supabase Storage (uploadApplicationDocumentToStorage in core.js)
        // and returns the payload that syncJobApplicant saves.
        async function jobApplyInlineFallback(file){
          try {
            if (!file || file.size > 3 * 1024 * 1024) return '';
            return await fileToDataUrl(file);
          } catch (e) { return ''; }
        }

        async function jobApplyUploadOne(file, jobId, applicantId, docId){
          docId = String(docId).replace(/[^A-Za-z0-9_-]/g, '_');
          if (typeof uploadApplicationDocumentDetailed === 'function') {
            return await uploadApplicationDocumentDetailed(file, jobId, applicantId, docId);
          }
          const url = (typeof uploadApplicationDocumentToStorage === 'function') ? await uploadApplicationDocumentToStorage(file, jobId, applicantId, docId) : null;
          return { url, path: null, error: '' };
        }

        async function uploadJobApplyDocuments(jobId){
          const out = { documents: {}, additionalDocuments: [] };
          const applicantId = await getCurrentUserId();
          if (!applicantId) return out;
          const docs = jobApplyDraft.documents || {};
          for (const docId of Object.keys(docs)) {
            const entry = docs[docId];
            if (entry && !entry.file && entry.saved) {
              if (/^https?:/.test(entry.saved)) { out.documents[docId] = { fileName: entry.fileName, url: entry.saved }; continue; }
              try { const blob = await (await fetch(entry.saved)).blob(); entry.file = new File([blob], entry.fileName || 'CV.pdf', { type: blob.type || 'application/pdf' }); } catch (e) { continue; }
            }
            if (!entry || !entry.file) continue;
            const up = await jobApplyUploadOne(entry.file, jobId, applicantId, docId);
            const rec = { fileName: entry.fileName || entry.file.name, url: up.url || '', path: up.path || '' };
            if (!up.url) { rec.dataUrl = await jobApplyInlineFallback(entry.file); if (up.error) rec.error = up.error; }
            out.documents[docId] = rec;
          }
          const extra = jobApplyDraft.additionalDocuments || [];
          for (let i = 0; i < extra.length; i++) {
            const entry = extra[i];
            if (!entry || !entry.file) continue;
            const up = await jobApplyUploadOne(entry.file, jobId, applicantId, `other-${i}`);
            const rec = { fileName: entry.fileName || entry.file.name, url: up.url || '', path: up.path || '' };
            if (!up.url) { rec.dataUrl = await jobApplyInlineFallback(entry.file); if (up.error) rec.error = up.error; }
            out.additionalDocuments.push(rec);
          }
          return out;
        }

        const careerInterestOptions = [
          { id: 'jobs', label: 'Jobs' },
          { id: 'internships', label: 'Internships' },
          { id: 'scholarships', label: 'Scholarships' },
          { id: 'volunteering', label: 'Volunteering' },
          { id: 'courses', label: 'Courses' },
        ];
        const careerExperienceLevels = [
          { id: 'entry', label: 'Entry-level', desc: 'Starting out or early in my career' },
          { id: 'mid', label: 'Mid-level', desc: 'A few years of experience in the field' },
          { id: 'senior', label: 'Senior', desc: 'Significant experience leading projects or teams' },
          { id: 'leadership', label: 'Leadership', desc: 'Director, VP, or C-level' },
          { id: 'unsure', label: 'Not sure yet', desc: "Help me figure it out" },
        ];
        const careerEducationLevels = [
          { id: 'none', label: 'No formal education' },
          { id: 'highschool', label: 'Highschool / GED' },
          { id: 'associate', label: 'Associate' },
          { id: 'bachelors', label: "Bachelor's Degree" },
          { id: 'masters', label: "Master's or Higher" },
        ];
        const careerWorkStyles = [
          { id: 'remote', label: 'Remote' },
          { id: 'hybrid', label: 'Hybrid' },
          { id: 'onsite', label: 'On-site' },
          { id: 'any', label: 'No preference' },
        ];
        // Flow: two intro pages, then the form questions (four pages of them), then the plan page
        // once the CV is submitted.
const careerStartStepIds = ['intro1', 'intro2', 'interests', 'experience', 'age', 'resume', 'plan'];
        const careerStartFormStepIds = ['interests', 'experience', 'age', 'resume'];
        const careerStartPageParts = { interests: ['interests', 'keyword'], experience: ['experience', 'education', 'workStyle'], age: ['age', 'gender'], resume: ['resume'] };
        const careerStartPageKick = { interests: 'What you want', experience: 'Your background', age: 'About you', resume: 'Your CV' };
        function careerStartParts(stepId){ return careerStartPageParts[stepId] || [stepId]; }
        let careerStartSkipIntro = false;
        let careerPlanFromMatches = false;
        const careerGenders = [
          { id: 'male', label: 'Male' },
          { id: 'female', label: 'Female' },
          { id: 'none', label: 'Prefer not to say' },
        ];
        const careerStartOptionalSteps = ['interests', 'keyword', 'experience', 'education', 'workStyle'];
        // ---- Career-start intake quiz (the floating pill's form) ----
        function careerStartStepIsEmpty(stepId, d){
          if (stepId === 'interests') return !d.interests.length;
          if (stepId === 'keyword') return !d.jobTitle.trim();
          if (stepId === 'experience') return !d.experienceLevel;
          if (stepId === 'education') return !d.education;
          if (stepId === 'workStyle') return !d.workStyle;
          return false;
        }
        let careerStartStepIndex = 0;
        let careerStartDraft = { interests: [], jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: '', email: '', phone: '', city: '', country: '', contactMethod: 'email', resumeFileName: '', resumeFile: null, resumeText: '', resumeDataUrl: '' };
        let careerStartErrors = { interests: '', jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: '', email: '', phone: '', resume: '' };
        let careerStartProfile = null;
        let careerMatchesLoading = false;
        let careerMatchesError = '';
        function careerProfileStorageKey(userId){
          return userId ? `career-profile-v1:${userId}` : null;
        }
        async function loadCareerStartProfile(){
          try {
            const userId = await getCurrentUserId();
            const key = careerProfileStorageKey(userId);
            let local = null;
            if (key) {
              try { const raw = localStorage.getItem(key); local = raw ? JSON.parse(raw) : null; } catch (e) { local = null; }
            }
            const synced = careerStartProfile;
            const localTime = (local && local.updatedAt) || 0;
            const syncedTime = (synced && synced.updatedAt) || 0;
            const winner = syncedTime >= localTime ? (synced || local) : local;
            careerStartProfile = winner || null;
            if (key && winner) { try { localStorage.setItem(key, JSON.stringify(winner)); } catch (e) {  } }
            if (winner) setTimeout(cvSend, 4000);   // a CV that never finished uploading goes up now
          } catch (e) {  }
        }
        // ---- City and country: asked once (Match with CV or any application) and reused everywhere ----
        function careerSplitLocation(loc){
          const v = String(loc || '').trim();
          const i = v.lastIndexOf(',');
          return i < 0 ? { city: v, country: '' } : { city: v.slice(0, i).trim(), country: v.slice(i + 1).trim() };
        }
        function careerJoinLocation(city, country){
          return [String(city || '').trim(), String(country || '').trim()].filter(Boolean).join(', ');
        }
        function careerKnownLocation(){
          try { const v = careerStartProfile && careerStartProfile.botContact && String(careerStartProfile.botContact.location || '').trim(); if (v) return v; } catch (e) {}
          try { return (localStorage.getItem('stitch-last-location:' + (typeof currentUserId !== 'undefined' ? currentUserId : '')) || '').trim(); } catch (e) { return ''; }
        }
        function careerRememberLocation(loc){
          const v = String(loc || '').trim(); if (!v) return;
          try { localStorage.setItem('stitch-last-location:' + (typeof currentUserId !== 'undefined' ? currentUserId : ''), v); } catch (e) {}
          if (careerStartProfile) {
            if (!careerStartProfile.botContact) careerStartProfile.botContact = { phone: careerStartProfile.phone || '', location: '' };
            if (!String(careerStartProfile.botContact.location || '').trim()) { careerStartProfile.botContact.location = v; saveCareerStartProfile(); }
          }
        }
        async function saveCareerStartProfile(){
          try {
            const userId = await getCurrentUserId();
            const key = careerProfileStorageKey(userId);
            if (!key) { console.warn('Could not save Career Profile: no signed-in user.'); return; }
            localStorage.setItem(key, JSON.stringify(careerStartProfile));
          } catch (e) { console.warn('Could not save Career Profile locally:', e); }
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }
        function fileToDataUrl(file){
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        }
        async function extractCareerStartResumeText(file){
          try {
            const ext = (file.name.split('.').pop() || '').toLowerCase();
            if (ext === 'pdf') return await extractPdfText(file);
            if (ext === 'docx') return await extractDocxText(file);
            return '';
          } catch (e) { console.warn('Resume text extraction failed:', e); return ''; }
        }
        const careerStartResumeUploadPhases = ['Fetching…', 'Extracting content…', 'Almost there…', 'Finding matches…', 'In a second…'];
        let careerStartResumeUploading = false;
        let careerStartResumeUploadPhaseIndex = 0;
        let careerStartResumeUploadStart = 0;
        let careerStartResumeUploadTimers = [];
        function clearCareerStartResumeUploadTimers(){
          careerStartResumeUploadTimers.forEach(t => clearTimeout(t));
          careerStartResumeUploadTimers = [];
        }
        function startCareerStartResumeUploadAnimation(){
          clearCareerStartResumeUploadTimers();
          careerStartResumeUploading = true;
          careerStartResumeUploadStart = Date.now();
          careerStartResumeUploadPhaseIndex = 0;
          rerenderCareerStart();
          const stepMs = 1000; 
          careerStartResumeUploadPhases.forEach((_, i) => {
            if (i === 0) return; 
            careerStartResumeUploadTimers.push(setTimeout(() => {
              careerStartResumeUploadPhaseIndex = i;
              rerenderCareerStart();
            }, i * stepMs));
          });
          careerStartResumeUploadTimers.push(setTimeout(() => {
            careerStartResumeUploading = false;
            careerStartResumeUploadTimers = [];
            rerenderCareerStart();
          }, careerStartResumeUploadPhases.length * stepMs));
        }
        function resetCareerStartDraft(){
          careerStartStepIndex = 0;
          careerStartSkipIntro = false;
          careerStartIntroThenPlan = false;
          careerPlanFromMatches = false;
          // The separate "How can we reach you?" page is gone: name and email come from the account.
          careerStartDraft = { interests: [], jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: (typeof profileData !== 'undefined' && profileData && profileData.name) || '', email: (typeof currentUserEmail !== 'undefined' && currentUserEmail) || '', phone: '', city: careerSplitLocation(careerKnownLocation()).city, country: careerSplitLocation(careerKnownLocation()).country, contactMethod: 'email', resumeFileName: '', resumeFile: null, resumeText: '', resumeDataUrl: '' };
          careerStartErrors = { interests: '', jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: '', email: '', phone: '', resume: '' };
          clearCareerStartResumeUploadTimers();
          careerStartResumeUploading = false;
          careerStartResumeUploadPhaseIndex = 0;
        }
        // Unsubscribed users start at the intro pages, then the form questions (pre-filled
        // from their profile if they have one), then the plan page.
        let careerStartIntroThenPlan = false;
        function openCareerStartIntro(){
          const hasProfile = !!(careerStartProfile && careerStartProfile.email);
          if (hasProfile) openCareerStartPlan(); else resetCareerStartDraft();
          careerStartIntroThenPlan = false;
          careerStartSkipIntro = false;
          careerStartStepIndex = 0;
          if (currentOverlayKind === 'careerStart') rerenderCareerStart();
          else openOverlay('careerStart');
        }
        // Jumps straight to the plan page (profile already saved, no active subscription).
        function openCareerStartPlan(fromMatches){
          resetCareerStartDraft();
          const p = careerStartProfile;
          if (p) {
            careerStartDraft.interests = [...(p.interests || [])];
            careerStartDraft.jobTitle = p.jobTitle || '';
            careerStartDraft.experienceLevel = p.experienceLevel || '';
            careerStartDraft.education = p.education || '';
            careerStartDraft.workStyle = p.workStyle || '';
            careerStartDraft.age = p.age || '';
            careerStartDraft.gender = p.gender || '';
            careerStartDraft.fullName = p.fullName || careerStartDraft.fullName;
            careerStartDraft.email = p.email || careerStartDraft.email;
            careerStartDraft.phone = p.phone || '';
            careerStartDraft.contactMethod = p.contactMethod || 'email';
            careerStartDraft.resumeFileName = p.resumeFileName || '';
            careerStartDraft.resumeText = p.resumeText || '';
            careerStartDraft.resumeDataUrl = p.resumeDataUrl || '';
          }
          careerStartStepIndex = careerStartStepIds.indexOf('plan');
          careerStartSkipIntro = true;
          careerStartIntroThenPlan = false;
          careerPlanFromMatches = fromMatches === true;
          if (currentOverlayKind === 'careerStart') rerenderCareerStart();
          else openOverlay('careerStart');
        }
        function startCareerStartQuiz(returnKind){
          resetCareerStartDraft();
          const p = careerStartProfile;
          if (p) {
            careerStartDraft.interests = [...(p.interests || [])];
            careerStartDraft.jobTitle = p.jobTitle || '';
            careerStartDraft.experienceLevel = p.experienceLevel || '';
            careerStartDraft.education = p.education || '';
            careerStartDraft.workStyle = p.workStyle || '';
            careerStartDraft.age = p.age || '';
            careerStartDraft.gender = p.gender || '';
            careerStartDraft.fullName = p.fullName || '';
            careerStartDraft.email = p.email || '';
            careerStartDraft.phone = p.phone || '';
            careerStartDraft.contactMethod = p.contactMethod || 'email';
            careerStartDraft.resumeFileName = p.resumeFileName || '';
            careerStartDraft.resumeText = p.resumeText || '';
            careerStartDraft.resumeDataUrl = p.resumeDataUrl || '';
            careerStartSkipIntro = true;
            careerStartStepIndex = careerStartStepIds.indexOf('interests');
          }
          if (returnKind) openOverlayFrom(returnKind, 'careerStart');
          else openOverlay('careerStart');
        }
        function rerenderCareerStart(){
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = careerStartFormHTML();
        }
        // Mirrors posterAppBack() in "Apply to post": the back arrow and hardware back go one question
        // at a time and only exit from the first one.
        // Header arrow on the intro + question pages: leaves the whole "Match with CV/Resume" flow
        // from any page. (The floating "Back" pill is what steps back one page: careerStartBack.)
        function careerStartExit(fromPopState){
          careerPlanBusy = false;
          if (overlayReturnTo) { overlayGoBack(); return; }
          closeOverlay(fromPopState);
        }
        function updateCareerStartField(field, value){ careerStartDraft[field] = value; careerStartSyncNext(); }
        // "Next" only shows once the step has an answer (selected / started typing)
        function careerStartStepReady(){
          const pageId = careerStartStepIds[careerStartStepIndex];
          return careerStartParts(pageId).every(careerStartPartReady);
        }
        function careerStartPartReady(stepId){
          const d = careerStartDraft;
          if (stepId === 'interests') return d.interests.length > 0;
          if (stepId === 'keyword') return !!d.jobTitle.trim();
          if (stepId === 'experience') return !!d.experienceLevel;
          if (stepId === 'education') return !!d.education;
          if (stepId === 'workStyle') return !!d.workStyle;
          if (stepId === 'age') return !!String(d.age || '').trim();
          if (stepId === 'gender') return !!d.gender;
          return true;
        }
        function careerStartSyncNext(){
          const wrap = document.getElementById('career-start-next-wrap');
          if (wrap) { const ready = careerStartStepReady(); wrap.style.visibility = ready ? '' : 'hidden'; wrap.style.pointerEvents = ready ? '' : 'none'; }
        }
        function toggleCareerStartInterest(id){
          const idx = careerStartDraft.interests.indexOf(id);
          if (idx === -1) careerStartDraft.interests.push(id); else careerStartDraft.interests.splice(idx, 1);
          rerenderCareerStart();
        }
        function setCareerStartExperience(id){ careerStartDraft.experienceLevel = id; rerenderCareerStart(); }
        function setCareerStartEducation(id){ careerStartDraft.education = id; rerenderCareerStart(); }
        function setCareerStartGender(id){ careerStartDraft.gender = id; rerenderCareerStart(); }
        function setCareerStartWorkStyle(id){ careerStartDraft.workStyle = id; rerenderCareerStart(); }
        function handleCareerStartResumeSelect(event){
          const file = event.target.files && event.target.files[0];
          if (!file) { event.target.value = ''; return; }
          if (!validateOrRejectFile(event.target, file, 'resume')) return;
          event.target.value = '';
          careerStartDraft.resumeFileName = file.name;
          careerStartDraft.resumeFile = file;
          careerStartDraft.resumeText = '';
          careerStartDraft.resumeDataUrl = '';
          startCareerStartResumeUploadAnimation();
          extractCareerStartResumeText(file).then(text => { careerStartDraft.resumeText = text; });
          fileToDataUrl(file).then(url => { careerStartDraft.resumeDataUrl = url; }).catch(() => {});
          if (typeof uploadResumeFileToStorage === 'function') {
            uploadResumeFileToStorage(file).then(url => {
              if (!url) return;
              if (careerStartDraft.resumeFile === file) {
                careerStartDraft.resumeDataUrl = url;
              } else if (careerStartProfile && careerStartProfile.resumeFileName === file.name) {
                careerStartProfile.resumeDataUrl = url;
                saveCareerStartProfile();
              }
            });
          }
        }
        function clearCareerStartResume(){
          clearCareerStartResumeUploadTimers();
          careerStartResumeUploading = false;
          careerStartDraft.resumeFileName = '';
          careerStartDraft.resumeFile = null;
          careerStartDraft.resumeText = '';
          careerStartDraft.resumeDataUrl = '';
          rerenderCareerStart();
        }
        // Slim in-place progress bar for the CV upload: slow at first, fast at the end.
        function careerStartResumeBarHTML(){
          const total = careerStartResumeUploadPhases.length * 1000;
          const el = Math.max(0, Date.now() - careerStartResumeUploadStart);
          return `<div style="height:4px;border-radius:99px;background:rgba(30,144,255,.18);overflow:hidden;margin-top:8px;"><div style="height:100%;width:100%;border-radius:99px;background:linear-gradient(#1e90ff,#1e90ff);transform-origin:left;transform:scaleX(0);animation:cvBarFill ${total}ms cubic-bezier(.7,0,.9,.6) forwards;animation-delay:-${el}ms;"></div></div>`;
        }
        function careerStartResumePickerHTML(){
          const fileName = careerStartDraft.resumeFileName;
          const err = careerStartErrors.resume;
          if (careerStartResumeUploading) {
            const phase = careerStartResumeUploadPhases[careerStartResumeUploadPhaseIndex];
            return `
              <div class="mb-4">
                <div class="w-full flex items-center gap-3 px-4 py-3 text-left" style="background:#fff;border:1.5px dashed #b9d4f7;border-radius:22px;">
                  <div class="w-9 h-9 rounded-full flex-shrink-0" style="position:relative;">
                    <div style="position:absolute;inset:0;border-radius:9999px;background:conic-gradient(from 90deg, ${NAVY}, ${ROYAL} 45%, rgba(10,37,64,0.12) 45%, rgba(10,37,64,0.12) 100%);-webkit-mask:radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));mask:radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));animation:classroom-spin 0.9s linear infinite;"></div>
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="text-sm font-medium truncate text-gray-800">${escapeHtml(fileName)}</div>
                    <div class="text-xs font-medium mt-0.5 cv-upload-phase" style="color:${NAVY};">${phase}</div>
                  </div>
                </div>
                ${careerStartResumeBarHTML()}
              </div>`;
          }
          return `
            <div class="mb-4">
              <input type="file" id="career-start-resume-input" accept=".pdf,.doc,.docx" class="hidden" onchange="handleCareerStartResumeSelect(event)">
              <button onclick="document.getElementById('career-start-resume-input').click()" class="w-full flex items-center gap-3 text-left${err ? ' field-invalid' : ''}" style="background:#fff;border:1.5px dashed ${err ? '#f87171' : '#b9d4f7'};border-radius:22px;padding:22px 16px;min-height:92px;">
                <div class="flex items-center justify-center flex-shrink-0" style="color:${NAVY};">${Icon('paperclip','w-6 h-6')}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-medium truncate ${fileName ? 'text-gray-800' : 'text-gray-400'}">${fileName || 'Attach your CV (PDF or Word) *'}</div>
                </div>
                ${fileName ? `<span onclick="event.stopPropagation(); clearCareerStartResume()" class="flex-shrink-0 text-gray-400">${IconBold('close','w-4 h-4')}</span>` : ''}
              </button>
              ${err ? `<div class="field-error">${escapeHtml(err)}</div>` : ''}
            </div>`;
        }
        function setCareerStartContactMethod(method){
          careerStartDraft.contactMethod = method;
          rerenderCareerStart();
        }
        function careerContactMethodToggleHTML(value){
          const options = [
            { id: 'email', label: 'Email', icon: 'mail' },
            { id: 'inApp', label: 'In-app notification', icon: 'bell' },
          ];
          return `
            <div class="mb-4">
              <label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">Notify me by</label>
              <div class="flex gap-2 bg-gray-100 rounded-2xl p-1">
                ${options.map(o => `
                  <button onclick="setCareerStartContactMethod('${o.id}')" class="flex-1 flex items-center justify-center gap-1.5 text-sm font-semibold py-2.5 rounded-xl transition-colors" style="${value === o.id ? `background:#fff;color:${NAVY};box-shadow:0 1px 3px rgba(0,0,0,0.12);` : 'background:transparent;color:#9ca3af;'}">
                    ${Icon(o.icon, 'w-4 h-4')}${o.label}
                  </button>
                `).join('')}
              </div>
            </div>`;
        }
        function careerStartFieldHTML(label, field, type, placeholder){
          const err = careerStartErrors[field];
          return `
            <div class="mb-4">
              <label class="pa-lab">${label}</label>
              <input type="${type || 'text'}" autocomplete="off" value="${escapeHtml(careerStartDraft[field])}" oninput="updateCareerStartField('${field}', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();careerStartFieldEnter(this);}" enterkeyhint="next" placeholder="${placeholder || ''}" class="w-full bg-gray-100 flow-outline rounded-2xl px-4 py-3 text-sm${err ? ' field-invalid' : ''}" style="outline:none;${err ? 'border-color:#dc2626;' : ''}">
              ${err ? `<div class="field-error">${escapeHtml(err)}</div>` : ''}
            </div>`;
        }
        // Enter/keyboard-"Go" on one of careerStartFieldHTML's inputs
        function careerStartFieldEnter(el){
          const scope = document.getElementById('career-start-step-body');
          const fields = scope ? Array.from(scope.querySelectorAll('input')) : [];
          const idx = fields.indexOf(el);
          const nextField = idx !== -1 ? fields[idx + 1] : null;
          if (nextField) { nextField.focus(); return; }
          careerStartNext();
        }
        function careerStartOptionListHTML(options, selectedId, setterName, errorKey, withDesc){
          const err = careerStartErrors[errorKey];
          return `
            <div class="flex flex-col gap-3 mb-1">
              ${options.map(o => `
                <button onclick="${setterName}('${o.id}')" class="w-full px-4 py-4 rounded-2xl text-left text-sm font-medium outline-pill ${selectedId === o.id ? 'is-selected' : ''}">
                  ${o.label}
                  ${withDesc && o.desc ? `<div class="text-xs font-normal mt-0.5" style="color:var(--pill-text);opacity:${selectedId === o.id ? '0.85' : '0.6'};">${o.desc}</div>` : ''}
                </button>
              `).join('')}
            </div>
            ${err ? `<div class="field-error">${escapeHtml(err)}</div>` : ''}`;
        }
        // ---- "Match with CV/Resume": one question per page ----
        function careerStartStepTitle(stepId){
          if (stepId === 'interests') return 'What are you looking for?';
          if (stepId === 'experience') return 'Tell us your background';
          if (stepId === 'age') return 'A little about you';
          if (stepId === 'resume') return 'Add your CV';
          return 'Match with CV/Resume';
        }
        function careerStartStepSub(stepId){
          if (stepId === 'interests') return 'Pick as many as apply, then add a role or keyword.';
          if (stepId === 'experience') return 'Stittch Bot uses this to rank the best fits first.';
          if (stepId === 'age') return 'Some opportunities have an age range or are open to one gender only.';
          if (stepId === 'resume') return "We'll match your experience and skills to the best-fit opportunities.";
          return '';
        }
        // Smaller helper line under the question, same role as posterAppStageHint above.
        function careerStartStepHint(stepId){
          if (stepId === 'age') return "We only use this to match you with opportunities you're eligible for.";
          if (stepId === 'resume') return 'Your resume/CV is required so Stittch Bot can match you to the right opportunities.';
          return '';
        }
        // Single-choice / multi-choice chips, same look as the sign-up and Apply to post chips
        function careerStartChipsHTML(options, isOn, onclickFn, errorKey){
          const err = errorKey ? careerStartErrors[errorKey] : '';
          return `<div class="auth-intent-row">${options.map(o => `
            <button type="button" aria-pressed="${isOn(o.id)}" onclick="${onclickFn}('${o.id}')" class="auth-intent-chip ${isOn(o.id) ? 'on' : ''}"><span>${o.label}</span></button>`).join('')}</div>
            ${err ? `<div class="field-error">${escapeHtml(err)}</div>` : ''}`;
        }
        // Experience levels have a short description each: plain rows, selected = blue with a tick
        function careerStartExperienceRowsHTML(){
          const err = careerStartErrors.experienceLevel; const sel = careerStartDraft.experienceLevel;
          return `<div>${careerExperienceLevels.map((o, i) => `
            <button type="button" onclick="setCareerStartExperience('${o.id}')" class="w-full flex items-center gap-3 text-left" style="padding:12px 2px;${i ? 'border-top:1px solid rgba(15,23,42,.07);' : ''}">
              <span class="flex-1 min-w-0"><span class="block" style="font-size:14px;font-weight:700;color:${sel === o.id ? '#1e90ff' : '#0f172a'};">${o.label}</span>${o.desc ? `<span class="block" style="font-size:12px;color:#64748b;margin-top:1px;">${o.desc}</span>` : ''}</span>
              ${sel === o.id ? `<svg viewBox="0 0 24 24" style="width:20px;height:20px;flex-shrink:0;color:#1e90ff;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;"><path d="M5 12l5 5 9-10"/></svg>` : ''}
            </button>`).join('')}</div>
            ${err ? `<div class="field-error">${escapeHtml(err)}</div>` : ''}`;
        }
        function careerStartPartBodyHTML(stepId){
          const d = careerStartDraft;
          if (stepId === 'interests') {
            return careerStartChipsHTML(careerInterestOptions, id => d.interests.includes(id), 'toggleCareerStartInterest', 'interests');
          }
          if (stepId === 'keyword') {
            return careerStartFieldHTML('Role, subject or keyword', 'jobTitle', 'text', 'e.g. Project Manager, Nursing, Climate advocacy');
          }
          if (stepId === 'experience') return careerStartExperienceRowsHTML();
          if (stepId === 'education') return careerStartChipsHTML(careerEducationLevels, id => d.education === id, 'setCareerStartEducation', 'education');
          if (stepId === 'workStyle') return careerStartChipsHTML(careerWorkStyles, id => d.workStyle === id, 'setCareerStartWorkStyle', 'workStyle');
          if (stepId === 'age') return careerStartFieldHTML('Age', 'age', 'number', 'e.g. 21');
          if (stepId === 'gender') return careerStartChipsHTML(careerGenders, id => d.gender === id, 'setCareerStartGender', 'gender');
          if (stepId === 'resume') {
            return careerStartResumePickerHTML() +
              careerStartFieldHTML('Phone number (with country code)', 'phone', 'tel', 'e.g. +233 24 123 4567') +
              careerStartFieldHTML('City', 'city', 'text', 'e.g. Accra') +
              careerStartFieldHTML('Country', 'country', 'text', 'e.g. Ghana');
          }
          return '';
        }
        const CAREER_PART_LABELS = { interests: 'Type', experience: 'Experience level', education: 'Education', workStyle: 'How you like to work', gender: 'Gender' };
        function careerStartStepBodyHTML(){
          const pageId = careerStartStepIds[careerStartStepIndex];
          const parts = careerStartParts(pageId);
          return parts.map(part => {
            const lab = parts.length > 1 ? CAREER_PART_LABELS[part] : '';
            const hint = parts.length > 1 || part === 'age' ? careerStartStepHint(part) : '';
            return `<div class="pa-field">${lab ? `<div class="pa-lab">${lab}</div>` : ''}${careerStartPartBodyHTML(part)}${hint ? `<div class="pa-hint">${hint}</div>` : ''}</div>`;
          }).join('');
        }

        // ---- Phone numbers: must carry a country code and look like a real number ----
        const CALLING_CODES = new Set(('1 7 20 27 30 31 32 33 34 36 39 40 41 43 44 45 46 47 48 49 51 52 53 54 55 56 57 58 60 61 62 63 64 65 66 81 82 84 86 90 91 92 93 94 95 98 ' +
          '211 212 213 216 218 220 221 222 223 224 225 226 227 228 229 230 231 232 233 234 235 236 237 238 239 240 241 242 243 244 245 246 248 249 250 251 252 253 254 255 256 257 258 260 261 262 263 264 265 266 267 268 269 ' +
          '290 291 297 298 299 350 351 352 353 354 355 356 357 358 359 370 371 372 373 374 375 376 377 378 380 381 382 383 385 386 387 389 420 421 423 500 501 502 503 504 505 506 507 508 509 590 591 592 593 594 595 596 597 598 599 ' +
          '670 672 673 674 675 676 677 678 679 680 681 682 683 685 686 687 688 689 690 691 692 850 852 853 855 856 880 886 960 961 962 963 964 965 966 967 968 970 971 972 973 974 975 976 977 992 993 994 995 996 998').split(' '));
        // Expected length of the number after the country code (without a leading 0), where it is
        // fixed
        const CALLING_CODE_LENGTHS = { '233': 9, '234': 10, '1': 10, '44': 10, '254': 9, '27': 9, '91': 10, '231': 8 };
        function normalizeIntlPhone(raw){
          let v = String(raw || '').trim();
          if (!v) return { ok: false, error: 'Please add your phone number.' };
          if (v.indexOf('00') === 0) v = '+' + v.slice(2);
          if (v.charAt(0) !== '+') return { ok: false, error: 'Start with your country code, e.g. +233 24 123 4567.' };
          if (/[^\d\s\-().+]/.test(v) || v.indexOf('+', 1) !== -1) return { ok: false, error: 'Use digits only, e.g. +233 24 123 4567.' };
          const digits = v.replace(/\D/g, '');
          let code = '';
          for (let n = 1; n <= 3; n++) { if (CALLING_CODES.has(digits.slice(0, n))) { code = digits.slice(0, n); break; } }
          if (!code) return { ok: false, error: "That country code doesn't exist. Check it and try again, e.g. +233 for Ghana." };
          let national = digits.slice(code.length).replace(/^0+/, '');
          const want = CALLING_CODE_LENGTHS[code];
          if (want ? national.length !== want : (national.length < 6 || national.length > 12)) {
            return { ok: false, error: want ? `A +${code} number has ${want} digits after the country code (you can leave out the leading 0).` : `That number is too ${national.length < 6 ? 'short' : 'long'} for +${code}.` };
          }
          const seq = '01234567890123456789', rseq = seq.split('').reverse().join('');
          if (/^(\d)\1+$/.test(national) || seq.indexOf(national) !== -1 || rseq.indexOf(national) !== -1 || (national.length >= 7 && new Set(national.split('')).size <= 2)) {
            return { ok: false, error: 'That looks like a made-up number. Please enter your real phone number.' };
          }
          if (code === '233' && !/^[235]/.test(national)) return { ok: false, error: "That doesn't look like a Ghana number. It should start with 2, 3 or 5 after +233." };
          return { ok: true, e164: '+' + code + national, display: '+' + code + ' ' + national, code, national };
        }
        function careerStartNext(){
          const pageId = careerStartStepIds[careerStartStepIndex];
          const parts = careerStartParts(pageId);
          const stepId = { is: (x) => parts.indexOf(x) >= 0 };
          const d = careerStartDraft;
          careerStartErrors = { interests: '', jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: '', email: '', phone: '', resume: '' };

          if (stepId.is('interests') && !d.interests.length) careerStartErrors.interests = 'Please select at least one option.';
          if (stepId.is('keyword') && !d.jobTitle.trim()) careerStartErrors.jobTitle = 'Please enter a keyword.';
          if (stepId.is('experience') && !d.experienceLevel) careerStartErrors.experienceLevel = 'Please select an experience level.';
          if (stepId.is('education') && !d.education) careerStartErrors.education = 'Please select your education level.';
          if (stepId.is('workStyle') && !d.workStyle) careerStartErrors.workStyle = 'Please select a work style.';

          if (stepId.is('age')) {
            const ageNum = Number(String(d.age).trim());
            if (!String(d.age).trim()) careerStartErrors.age = 'Please enter your age.';
            else if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 100) careerStartErrors.age = 'Enter a valid age between 13 and 100.';
          }
          if (stepId.is('gender') && !d.gender) careerStartErrors.gender = 'Please select an option.';
          if (stepId.is('resume')) {
            const phoneCheck = normalizeIntlPhone(d.phone);
            if (!phoneCheck.ok) careerStartErrors.phone = phoneCheck.error;
            else d.phone = phoneCheck.display;
            // Asked here once, so Stittch Bot and the application forms never ask again
            if (!String(d.city || '').trim()) careerStartErrors.city = 'Please add your city.';
            if (!String(d.country || '').trim()) careerStartErrors.country = 'Please add your country.';
            // A resume/CV is mandatory: Stittch Bot can't match or apply without one.
            if (!d.resumeFile && !d.resumeFileName) careerStartErrors.resume = 'Please attach your resume/CV to continue.';
            else if (careerStartResumeUploading) careerStartErrors.resume = 'Hold on, your resume is still being read.';
          }

          const hasErrors = Object.values(careerStartErrors).some(Boolean);
          if (hasErrors) { rerenderCareerStart(); return; }

          if (stepId.is('resume')) { submitCareerStartForm(); return; }

          careerStartStepIndex = Math.min(careerStartStepIndex + 1, careerStartStepIds.length - 1);
          rerenderCareerStart();
        }
        function careerStartStep(delta){
          careerStartStepIndex = Math.max(0, Math.min(careerStartStepIndex + delta, careerStartStepIds.length - 1));
          careerStartErrors = { interests: '', jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: '', email: '', phone: '', resume: '' };
          rerenderCareerStart();
        }
        async function submitCareerStartForm(){
          const d = careerStartDraft;
          const interestLabels = careerInterestOptions.filter(o => d.interests.includes(o.id)).map(o => o.label).join(', ');
          const levelLabel = (careerExperienceLevels.find(l => l.id === d.experienceLevel) || {}).label || d.experienceLevel;
          const educationLabel = (careerEducationLevels.find(l => l.id === d.education) || {}).label || d.education;
          const workStyleLabel = (careerWorkStyles.find(w => w.id === d.workStyle) || {}).label || d.workStyle;
          const submitBtn = document.getElementById('career-start-submit-btn');
          if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

          try {
            const fd = new FormData();
            fd.append('_subject', 'Stittch - Career Space: ' + d.fullName);
            fd.append('form', "Don't know where to start?");
            fd.append('fullName', d.fullName);
            fd.append('email', d.email);
            if (d.phone.trim()) fd.append('phone', d.phone.trim());
            fd.append('city', String(d.city || '').trim());
            fd.append('country', String(d.country || '').trim());
            fd.append('contactMethod', d.contactMethod === 'inApp' ? 'In-app notification' : 'Email');
            fd.append('interestedIn', interestLabels);
            fd.append('jobTitle', d.jobTitle);
            fd.append('experienceLevel', levelLabel);
            fd.append('education', educationLabel);
            fd.append('workStyle', workStyleLabel);
            fd.append('age', String(d.age || ''));
            fd.append('gender', (careerGenders.find(g => g.id === d.gender) || {}).label || d.gender || '');
            fd.append('_replyto', d.email);
            if (d.resumeFile) fd.append('resume', d.resumeFile, d.resumeFileName);
            const res = await fetch(`https://formspree.io/f/${FORMSPREE_FORM_ID}`, { method: 'POST', headers: { 'Accept': 'application/json' }, body: fd });
            if (!res.ok) throw new Error('Formspree request failed: ' + res.status);
          } catch (err) {
            console.warn('Career start form did not notify Formspree (non-fatal, Career Profile is saved regardless):', err);
            window.reportError(err, { form: 'career-start', jobTitle: d.jobTitle });
          } finally {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Submit'; }
          }

          const existing = careerStartProfile || {};
          careerStartProfile = {
            fullName: d.fullName.trim(),
            email: d.email.trim(),
            phone: d.phone.trim(),
            contactMethod: d.contactMethod || 'email',
            interests: [...d.interests],
            jobTitle: d.jobTitle.trim(),
            experienceLevel: d.experienceLevel,
            education: d.education,
            workStyle: d.workStyle,
            age: String(d.age || '').trim(),
            gender: d.gender || '',
            resumeFileName: d.resumeFileName || existing.resumeFileName || '',
            resumeText: d.resumeText || existing.resumeText || '',
            resumeDataUrl: d.resumeDataUrl || existing.resumeDataUrl || '',
            matches: existing.matches || [],
            matchesUpdatedAt: existing.matchesUpdatedAt || null,
            priorityId: existing.priorityId || '',
            priorityReason: existing.priorityReason || '',
            subscription: existing.subscription || null,
            botDocs: existing.botDocs || {},
            city: String(d.city || '').trim(),
            country: String(d.country || '').trim(),
            botContact: Object.assign({ phone: '', location: '' }, existing.botContact || {}, { phone: d.phone.trim(), location: careerJoinLocation(d.city, d.country) || (existing.botContact && existing.botContact.location) || '' }),
            botLog: existing.botLog || [],
            botSeen: existing.botSeen || {},
            botApplied: existing.botApplied || {},
            botCheckedAt: existing.botCheckedAt || null,
            updatedAt: Date.now(),
          };
          saveCareerStartProfile();
          careerRememberLocation(careerStartProfile.botContact.location);

          if (careerStartProfile.resumeFileName) markCareerStartPillDismissed();
          if (!careerSubscriptionActive()) {
            // CV is in -- last stop is the plan page; matching starts once the plan is paid.
            clearCareerStartResumeUploadTimers();
            careerStartResumeUploading = false;
            careerStartStepIndex = careerStartStepIds.indexOf('plan');
            rerenderCareerStart();
            return;
          }
          resetCareerStartDraft();
          runCareerMatchingAnimation();
        }

        const careerMatchingPhases = ['Reading your CV/resume…', 'Comparing you to posted opportunities…', 'Scoring your fit for each one…', 'Ranking your best matches…', 'Finding what to prioritize…'];
        let careerMatchingPhaseIndex = 0;
        let careerMatchingTimers = [];
        // ---- Career matching animation + results ----
        function clearCareerMatchingTimers(){
          careerMatchingTimers.forEach(t => clearTimeout(t));
          careerMatchingTimers = [];
        }
        function rerenderCareerMatchingAnim(){
          const ov = document.getElementById('overlay');
          if (ov && currentOverlayKind === 'careerMatching') ov.innerHTML = careerMatchingHTML();
        }
        async function runCareerMatchingAnimation(){
          openOverlay('careerMatching');
          clearCareerMatchingTimers();
          careerMatchingPhaseIndex = 0;
          const stepMs = 1000;
          careerMatchingPhases.forEach((_, i) => {
            if (i === 0) return;
            careerMatchingTimers.push(setTimeout(() => {
              careerMatchingPhaseIndex = i;
              rerenderCareerMatchingAnim();
            }, i * stepMs));
          });
          const minWait = new Promise(resolve => setTimeout(resolve, careerMatchingPhases.length * stepMs));
          await Promise.all([refreshCareerMatches(), minWait]);
          clearCareerMatchingTimers();
          if (currentOverlayKind === 'careerMatching') openCareerMatchesPage(false);
        }
        function careerMatchingHTML(){
          const phase = careerMatchingPhases[careerMatchingPhaseIndex];
          return `
            <div class="flex-1 flex flex-col items-center justify-center px-8 text-center">
              <div style="position:relative;width:76px;height:76px;" class="mb-6">
                <div style="position:absolute;inset:0;border-radius:9999px;background:conic-gradient(from 90deg, ${NAVY}, ${ROYAL} 45%, rgba(10,37,64,0.12) 45%, rgba(10,37,64,0.12) 100%);-webkit-mask:radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 5px));mask:radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 5px));animation:classroom-spin 0.9s linear infinite;"></div>
                <div class="absolute flex items-center justify-center" style="inset:8px;border-radius:9999px;background:rgba(10,37,64,0.06);color:${NAVY};">${Icon('bot','w-7 h-7')}</div>
              </div>
              <div class="text-xl font-bold text-gray-900 mb-2 font-display">Matching your CV/Resume</div>
              <div class="text-sm text-gray-500 cv-upload-phase" style="min-height:1.25em;">${phase}</div>
            </div>`;
        }

        // Match with CV is switched off for now (kept in the code for when there are many opportunities). Set to true to bring it back.
        const CAREER_MATCH_ENABLED = MATCH_ON;   // the switch is in study.js
        // ---- Intro pages + subscription plans for "Match with CV/Resume" ----
        const CAREER_PLANS = {
          daily:   { id: 'daily',   label: 'Daily',   price: 20,  unit: 'day',   months: 0, days: 1 },
          weekly:  { id: 'weekly',  label: 'Weekly',  price: 90,  unit: 'week',  months: 0, days: 7 },
          monthly: { id: 'monthly', label: 'Monthly', price: 300, unit: 'month', months: 1, days: 0 },
        };
        let careerPlanChoice = '';
        let careerPlanPillAnim = false;
        let careerPlanBusy = false;
        function careerSubscriptionActive(){
          const sub = careerStartProfile && careerStartProfile.subscription;
          return !!(sub && sub.expiresAt && Date.now() < sub.expiresAt);
        }
        function careerPlanDateLabel(ms){
          try { return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
        }
        function setCareerPlan(id){
          if (!CAREER_PLANS[id]) return;
          if (careerPlanBusy) return;
          careerPlanPillAnim = false;
          careerPlanChoice = id;
          rerenderCareerStart();
          // the pay pill floats up once a plan is picked; tapping it opens the confirm sheet
        }
        function careerIntroBulletsHTML(items){
          return `<div class="flex flex-col gap-3" style="margin-top:22px;">${items.map(t => `
            <div class="flex items-start gap-3">
              <span class="flex-shrink-0 flex items-center justify-center" style="width:24px;height:24px;border-radius:9999px;background:rgba(10,37,64,0.08);color:${NAVY};">${IconBold('check','w-3.5 h-3.5')}</span>
              <div class="text-sm text-gray-700" style="padding-top:2px;">${t}</div>
            </div>`).join('')}</div>`;
        }
        // Hero art for the two intro pages. Everything is drawn from the app's own icon set and
        // brand blues (no emojis, no image files), and animates once when the page opens.
        function careerIntroStylesHTML(){
          return `<style>
            @keyframes ciScan{0%{top:14%;opacity:0}12%{opacity:1}88%{opacity:1}100%{top:84%;opacity:0}}
            @keyframes ciRise{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
            @keyframes ciRing{from{stroke-dashoffset:100}to{stroke-dashoffset:var(--ci-off,0)}}
            @keyframes ciFill{to{width:var(--ci-fill)}}
            @keyframes ciPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}
            @keyframes ciPulse{0%{box-shadow:none}100%{box-shadow:none}}
            .ci-hero{position:relative;height:236px;border-radius:28px;overflow:hidden;background:linear-gradient(rgba(30,144,255,.12),rgba(30,144,255,.12));box-shadow:inset 0 0 0 1px rgba(65,105,225,.14);}
            .ci-card{position:absolute;background:var(--pill-fill,#fff);color:var(--pill-text,#1f2937);border-radius:18px;box-shadow:0 8px 22px rgba(30,80,200,.16);animation:ciRise .5s ease-out both;}
            .ci-line{height:6px;border-radius:9999px;background:rgba(128,128,128,.28);}
            .ci-chip{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;padding:7px 12px 7px 8px;border-radius:9999px;background:var(--pill-fill,#fff);color:var(--pill-text,#1f2937);font-size:12.5px;font-weight:600;box-shadow:0 2px 10px rgba(30,80,200,.14);}
            .ci-tick{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:${NAVY};color:#fff;}
            .ci-bluehero{position:relative;overflow:visible;padding:18px 14px 28px;background:transparent;}
            .ci-bluehero svg{position:relative;z-index:1;}
            .ci-panel{position:relative;z-index:2;flex:1 1 auto;margin-top:42px;border-radius:32px 32px 0 0;background:#ffffff;padding:30px 26px 190px;text-align:center;box-shadow:0 -6px 24px rgba(30,80,200,.10);}
            body.dark-mode .ci-panel{background:var(--c-onyx,#1e1e1e);box-shadow:none;}
            .ci-title{font-family:'Montserrat',system-ui,sans-serif;font-size:1.65rem;line-height:1.2;font-weight:700;color:#0f1f3d;margin-bottom:12px;}
            body.dark-mode .ci-title{color:#ffffff;}
            .ci-title .ci-hl{font-family:'Montserrat',system-ui,sans-serif;font-weight:700;color:#1e90ff;}
            .ci-sub{font-size:.95rem;line-height:1.55;color:#6b7280;max-width:340px;margin:0 auto;}
            @keyframes ciaPop{0%{transform:scale(0);opacity:0}60%{transform:scale(1.14);opacity:1}100%{transform:scale(1);opacity:1}}
            @keyframes ciaDraw{to{stroke-dashoffset:0}}
            @keyframes ciaGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
            @keyframes ciaFade{from{opacity:0}to{opacity:1}}
            @keyframes ciaPing{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.9);opacity:0}}
            @keyframes ciaLabel{to{fill:#0f1f3d}}
            .cia-o{transform-box:fill-box;transform-origin:center;opacity:0;}
            .cia-bar{transform-box:fill-box;transform-origin:0 50%;transform:scaleX(0);}
            .cia-check{stroke-dasharray:100;stroke-dashoffset:100;}
            @media (prefers-reduced-motion:reduce){.ci-hero *,.ci-bluehero *{animation-duration:.01s !important;animation-delay:0s !important;}}
          </style>`;
        }
        function careerIntroTickHTML(){ return `<span class="ci-tick">${IconBold('check','w-3 h-3')}</span>`; }
        function careerIntroChipsHTML(items){
          return `<div class="flex flex-col items-start" style="gap:9px;margin-top:20px;">${items.map(t => `<span class="ci-chip">${careerIntroTickHTML()}${t}</span>`).join('')}</div>`;
        }
        function careerIntroMatchCardHTML(pct, title, meta, top, right, width, delay, color){
          return `
            <div class="ci-card flex items-center" style="top:${top}px;right:${right}px;width:${width}px;padding:9px 12px;gap:10px;animation-delay:${delay}s;">
              <div class="relative flex-shrink-0 flex items-center justify-center" style="width:40px;height:40px;">
                <svg viewBox="0 0 40 40" width="40" height="40" style="position:absolute;inset:0;transform:rotate(-90deg);" aria-hidden="true">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(128,128,128,.25)" stroke-width="4"/>
                  <circle cx="20" cy="20" r="16" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" pathLength="100" style="stroke-dasharray:100;stroke-dashoffset:${100 - pct};--ci-off:${100 - pct};animation:ciRing 1.1s ease-out ${delay + 0.2}s both;"/>
                </svg>
                <span style="font-size:11px;font-weight:800;color:${color};">${pct}%</span>
              </div>
              <div class="min-w-0">
                <div class="font-bold truncate" style="font-size:12px;">${title}</div>
                <div class="truncate" style="font-size:11px;opacity:.6;">${meta}</div>
              </div>
            </div>`;
        }
        function careerIntroHeroMatchHTML(){
          const card = (y, pct, title, meta, delay) => `
            <g>
              <rect x="655" y="${y}" width="657" height="181" rx="90.5" fill="#ffffff" filter="url(#ciSh)"/>
              <circle cx="760" cy="${y + 90}" r="57" fill="none" stroke="#cfe3fb" stroke-width="15"/>
              <circle cx="760" cy="${y + 90}" r="57" fill="none" stroke="#1a7cff" stroke-width="15" stroke-linecap="round" pathLength="100" transform="rotate(-90 760 ${y + 90})" style="stroke-dasharray:100;stroke-dashoffset:${100 - pct};--ci-off:${100 - pct};animation:ciRing 1.1s ease-out ${delay}s both;"/>
              <text x="760" y="${y + 106}" text-anchor="middle" font-size="41" font-weight="800" fill="#1a7cff">${pct}%</text>
              <text x="870" y="${y + 75}" font-size="42" font-weight="800" fill="#0f1f3d">${title}</text>
              <text x="870" y="${y + 133}" font-size="35" fill="#6b7a99">${meta}</text>
            </g>`;
          return `
            <svg viewBox="212 200 1120 640" width="100%" style="display:block;" role="img" aria-label="CV scanned and matched to opportunities">
              <defs>
                <linearGradient id="ciPanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eefd"/><stop offset="1" stop-color="#bfd8fb"/></linearGradient>
                <filter id="ciSh" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#2f6fd6" flood-opacity=".16"/></filter>
              </defs>
              <g transform="rotate(-8 430 460)">
                <rect x="232" y="250" width="372" height="430" rx="44" fill="#ffffff" filter="url(#ciSh)"/>
                <circle cx="334" cy="330" r="54" fill="#cfe3fb"/>
                <circle cx="334" cy="313" r="19" fill="#1a7cff"/>
                <path d="M303 355c4-18 18-26 31-26s27 8 31 26c-9 7-20 10-31 10s-22-3-31-10z" fill="#1a7cff"/>
                <rect x="292" y="390" width="224" height="22" rx="11" fill="#c9d1de"/>
                <rect x="296" y="425" width="268" height="22" rx="11" fill="#c9d1de"/>
                <rect x="302" y="462" width="172" height="22" rx="11" fill="#c9d1de"/>
                <rect x="310" y="511" width="266" height="26" rx="13" fill="#cfe3fb"/>
                <rect x="310" y="511" width="238" height="26" rx="13" fill="#2f86ff">
                  <animate attributeName="width" values="60;238" dur="1.4s" fill="freeze"/>
                </rect>
                <rect x="318" y="565" width="182" height="22" rx="11" fill="#c9d1de"/>
                <rect x="322" y="603" width="136" height="22" rx="11" fill="#c9d1de"/>
              </g>
              <g filter="url(#ciSh)">
                <rect x="230" y="712" width="380" height="112" rx="56" fill="#ffffff"/>
              </g>
              <circle cx="295" cy="768" r="32" fill="#1a7cff"/>
              <path d="M280 768l11 11 20-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
              <text x="354" y="781" font-size="40" font-weight="800" fill="#0f1f3d">CV scanned</text>
              ${card(222, 92, 'UI Designer', 'Accra, Full-time', 0.3)}
              ${card(432, 86, 'UX Researcher', 'Remote', 0.5)}
              ${card(642, 74, 'Brand Intern', 'Kumasi', 0.7)}
            </svg>`;
        }
        function careerIntroHeroApplyHTML(){
          const steps = [[393, 'Matched', true], [684, 'Applied', true], [973, 'Review', false], [1270, 'Interview', false]];
          return `
            <svg viewBox="196 132 1278 688" width="100%" style="display:block;" role="img" aria-label="Product Designer application progress">
              <defs>
                <filter id="ciSh2" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#2f6fd6" flood-opacity=".16"/></filter>
              </defs>
              <rect x="213" y="148" width="1242" height="652" rx="110" fill="#eaf2fe" filter="url(#ciSh2)"/>
              <rect x="270" y="222" width="1123" height="235" rx="90" fill="#ffffff" filter="url(#ciSh2)"/>
              <rect x="318" y="263" width="157" height="153" rx="42" fill="#dbe9fd"/>
              <path d="M372 322v-8a8 8 0 0 1 8-8h34a8 8 0 0 1 8 8v8" fill="none" stroke="#1a7cff" stroke-width="9"/>
              <rect x="350" y="322" width="94" height="62" rx="12" fill="#1a7cff"/>
              <rect x="350" y="344" width="94" height="5" fill="#dbe9fd" opacity=".55"/>
              <rect x="388" y="338" width="18" height="20" rx="5" fill="#ffffff"/>
              <text x="513" y="325" font-size="52" font-weight="800" fill="#0f1f3d">Product Designer</text>
              <text x="513" y="396" font-size="46" fill="#6b7a99">92% match</text>
              <g class="cia-o" style="animation:ciaPop .45s ease-out 2.0s both;">
                <rect x="1050" y="288" width="301" height="105" rx="52.5" fill="#d9f3e1"/>
                <circle cx="1108" cy="340" r="22" fill="#16a34a"/>
                <path d="M1098 340l7 7 13-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
                <text x="1153" y="357" font-size="46" font-weight="800" fill="#16a34a">Applied</text>
              </g>
              <!-- connectors: grey (untouched) underneath, progress colour grows over them -->
              <rect x="445" y="571" width="190" height="9" fill="#c9d1de"/>
              <rect x="735" y="571" width="190" height="9" fill="#c9d1de"/>
              <rect x="1025" y="571" width="195" height="9" fill="#c9d1de"/>
              <rect class="cia-bar" x="445" y="571" width="190" height="9" fill="#1a7cff" style="animation:ciaGrow .5s ease-out 1.05s both;"/>
              <rect class="cia-bar" x="735" y="571" width="190" height="9" fill="#bcd3f5" style="animation:ciaGrow .5s ease-out 2.45s both;"/>
              ${steps.map((s, i) => {
                const delay = [0.45, 1.6, 2.95, 0][i];
                const lblDelay = [0.6, 1.75, 3.0, 0][i];
                return `
                <circle cx="${s[0]}" cy="575" r="54" fill="#ffffff" stroke="#c4c9d4" stroke-width="9"/>
                ${s[2] ? `
                <circle class="cia-o" cx="${s[0]}" cy="575" r="57" fill="#1a7cff" style="animation:ciaPop .45s ease-out ${delay}s both;"/>
                <path class="cia-check" pathLength="100" d="M${s[0] - 25} 575l17 17 33-35" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" style="animation:ciaDraw .35s ease-out ${delay + 0.2}s both;"/>` : ''}
                ${i === 2 ? `
                <circle class="cia-o" cx="${s[0]}" cy="575" r="54" fill="none" stroke="#1a7cff" stroke-width="9" style="animation:ciaFade .4s ease-out ${delay}s both;"/>
                <circle class="cia-o" cx="${s[0]}" cy="575" r="54" fill="none" stroke="#1a7cff" stroke-width="6" style="animation:ciaPing 1.3s ease-out ${delay + 0.1}s 2 forwards;"/>` : ''}
                <text x="${s[0]}" y="692" text-anchor="middle" font-size="40" font-weight="800" fill="#7b8497" ${i < 3 ? `style="animation:ciaLabel .3s ease-out ${lblDelay}s forwards;"` : ''}>${s[1]}</text>`;
              }).join('')}
            </svg>`;
        }
        function careerStartIntroSkip(){
          careerStartStepIndex = careerStartStepIds.indexOf('interests');
          careerStartErrors = { interests: '', jobTitle: '', experienceLevel: '', education: '', workStyle: '', age: '', gender: '', fullName: '', email: '', phone: '', resume: '' };
          rerenderCareerStart();
        }
        function careerStartIntroHTML(stepId){
          const isFirst = stepId === 'intro1';
          const title = isFirst ? 'Stittch Bot finds your matches' : 'Stittch Bot can apply for you';
          const sub = isFirst
            ? "Share your CV and what you're looking for. Stittch Bot reads them and matches you to the opportunities that fit you best."
            : "Once you're matched, Stittch Bot can send your applications for you. It only works on opportunities inside the Stittch ecosystem and will not wander off to other websites.";
          const dots = ['intro1','intro2'].map(id => `<span class="ci2-dot${id === stepId ? ' on' : ''}"></span>`).join('');
          return `
            <style>
              .ci2-wrap{position:absolute;inset:0;display:flex;flex-direction:column;background:#e9ebef;overflow:hidden;}
              .ci2-top{display:flex;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 20px) 20px 0;color:#0f1f3d;}
              body.dark-mode .ci2-top{color:#fff;}
              .ci2-top button{background:transparent;border:0;color:inherit;cursor:pointer;}
              .ci2-back{width:40px;height:40px;display:flex;align-items:center;justify-content:center;margin-left:-8px;}
              .ci2-skip{font-size:15px;font-weight:600;padding:8px 4px;opacity:.95;}
              .ci2-panel{margin:auto 14px calc(env(safe-area-inset-bottom,0px) + 14px);border-radius:34px;background:#ffffff;padding:34px 26px 26px;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.08);max-width:520px;align-self:center;width:calc(100% - 28px);position:relative;z-index:1;}
              body.dark-mode .ci2-wrap{background:#2b2d31;}
              body.dark-mode .ci2-btn{background:var(--c-tapshoe,#3a3d44);box-shadow:none;border:1px solid rgba(255,255,255,.08);}
              body.dark-mode .ci2-dot.on{background:#ffffff !important;}
              body.dark-mode .ci2-panel{background:var(--c-onyx,#1e1e1e);}
              .ci2-title{font-family:'Montserrat',system-ui,sans-serif;font-size:clamp(14px,4.7vw,20px);line-height:1.25;font-weight:800;letter-spacing:0;white-space:nowrap;color:#0f1f3d;margin:0 0 12px;}
              body.dark-mode .ci2-title{color:#fff;}
              .ci2-sub{font-size:.92rem;line-height:1.55;color:#6b7280;max-width:320px;margin:0 auto;}
              .ci2-dots{display:flex;justify-content:center;gap:8px;margin:24px 0 22px;}
              .ci2-dot{height:6px;width:6px;border-radius:9999px;background:rgba(128,128,128,0.35);}
              .ci2-dot.on{width:22px;background:#1e90ff !important;}
              .ci2-btn{width:100%;height:56px;border:0;border-radius:9999px;background:linear-gradient(#1e90ff,#1e90ff);color:#fff;font-family:'Montserrat',system-ui,sans-serif;font-weight:700;font-size:17px;cursor:pointer;box-shadow:none;}
            </style>
            <div class="ci2-wrap">
              <div class="ci2-top">
                <button type="button" class="ci2-back" onclick="careerStartBack()" aria-label="Back">${IconBold('back','w-5 h-5')}</button>
                <button type="button" class="ci2-skip" onclick="careerStartIntroSkip()">Skip</button>
              </div>
              <div class="ci2-panel">
                <h2 class="ci2-title">${title}</h2>
                <div class="ci2-sub">${sub}</div>
                <div class="ci2-dots">${dots}</div>
                <div id="career-start-next-wrap"><button id="career-start-submit-btn" type="button" class="ci2-btn" onclick="careerStartNext()">${isFirst ? 'Continue' : 'Get started'}</button></div>
              </div>
            </div>`;
        }
        function careerPlanCardHTML(plan){
          const selected = careerPlanChoice === plan.id;
          const best = plan.id === 'monthly';
          return `
            <button type="button" onclick="setCareerPlan('${plan.id}')" aria-pressed="${selected}" class="w-full text-left flex items-center gap-3" style="padding:16px 2px;border-top:1px solid rgba(15,23,42,.07);">
              <span class="flex-shrink-0 flex items-center justify-center" style="width:22px;height:22px;border-radius:9999px;${selected ? 'background:#1e90ff;border:2px solid #1e90ff;' : 'border:2px solid #c5cedd;'}">${selected ? '<span style="width:8px;height:8px;border-radius:9999px;background:#fff;"></span>' : ''}</span>
              <span class="flex-1 min-w-0">
                <span style="font-size:16px;font-weight:700;color:#0f172a;">${plan.label}</span>
                <span class="block" style="font-size:11.5px;color:#64748b;margin-top:1px;">Billed every ${plan.unit}${best ? `, <b style="white-space:nowrap;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#1e90ff;font-size:10px;">Best value</b>` : ''}</span>
              </span>
              <span class="text-right flex-shrink-0"><span style="font-family:'Gendy','Montserrat',sans-serif;font-size:24px;color:${selected ? '#1e90ff' : '#0f172a'};">GHS ${plan.price}</span><span style="font-size:12px;color:#64748b;"> /${plan.unit}</span></span>
            </button>`;
        }
        function careerStartPlanHTML(){
          const chosen = CAREER_PLANS[careerPlanChoice];
          const perks = [
            ['Matches you to opportunities', 'From your CV and preferences.'],
            ['Applies for you', 'Inside Stittch, only to posts that fit.'],
            ['Sends fresh matches', 'As soon as new ones are posted.'],
          ];
          return `
            <div id="career-start-stage-scroll" class="flex-1 overflow-y-auto pa-flow">
            <div class="pa-sticky">
            ${overlayHeader('Match with CV/Resume', '20px', 'careerStartBack()', null, {center:true, titleSize:'text-xl', titleClass:'career-flow-title', pb:'0px', deskCrumb: [['Jobs', "closeOverlay()"], ['Match with CV']] })}
            <div class="px-5" style="padding-top:20px;padding-bottom:12px;"><div class="max-w-2xl mx-auto">
              <div class="pa-kick">Last step</div>
              <h2 class="pa-h2">Choose your plan</h2>
              <div class="pa-sub">Your CV is in. Pick a plan and Stittch Bot starts matching you right away.</div>
            </div></div>
            </div>
            <div class="px-5" style="padding-top:2px;padding-bottom:140px;">
              <div class="max-w-2xl mx-auto">
                <div style="margin-top:14px;">
                  ${careerPlanCardHTML(CAREER_PLANS.daily)}
                  ${careerPlanCardHTML(CAREER_PLANS.weekly)}
                  ${careerPlanCardHTML(CAREER_PLANS.monthly)}
                </div>
                <div class="aa-h3" style="margin-top:22px;margin-bottom:4px;">What you get</div>
                ${perks.map(p => `
                  <div class="flex items-start gap-3" style="padding:7px 0;">
                    <svg viewBox="0 0 24 24" style="width:20px;height:20px;margin-top:1px;flex-shrink:0;color:${NAVY};fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;"><path d="M5 12l5 5 9-10"/></svg>
                    <div><div style="font-size:13.5px;font-weight:700;color:#0f172a;">${p[0]}</div><div style="font-size:12px;color:#64748b;">${p[1]}</div></div>
                  </div>`).join('')}
                <div class="pa-hint" style="margin-top:10px;">Cancel any time from your Career Profile and keep access until the end of the period you paid for.</div>
              </div>
            </div>
            </div>
            ${chosen ? `<div class="flow-float"><div class="max-w-2xl mx-auto"><button type="button" class="flow-pill flow-pill-go" style="width:100%;" onclick="openCareerSubscribeSheet()">Continue with ${chosen.label} for GHS ${chosen.price}</button></div></div>` : ''}
            `;
        }
        // Slide-up sheet shown when "Subscribe" is tapped: spells out the plan, price, end date and
        // what Stittch Bot does, like the cancel-subscription sheet does, before payment starts.
        function careerPlanEndDate(plan){
          const prev = careerStartProfile && careerStartProfile.subscription;
          const base = (prev && prev.expiresAt && prev.expiresAt > Date.now()) ? prev.expiresAt : Date.now();
          const end = new Date(base);
          if (plan.months) end.setMonth(end.getMonth() + plan.months);
          if (plan.days) end.setDate(end.getDate() + plan.days);
          return end.getTime();
        }
        function openCareerSubscribeSheet(){
          if (careerPlanBusy || !careerStartProfile || !CAREER_PLANS[careerPlanChoice]) return;
          const plan = CAREER_PLANS[careerPlanChoice];
          const modal = document.getElementById('careerSubscribeModal');
          const box = document.getElementById('careerSubscribeModalContent');
          if (!modal || !box) { startCareerPlanPayment(); return; }
          modal.classList.remove('pro-page');
          const row = (label, value) => `<div class="flex items-center justify-between py-2.5" style="border-top:1px solid rgba(128,128,128,0.15);"><span class="text-sm text-gray-500">${label}</span><span class="text-sm font-semibold text-gray-800 text-right">${value}</span></div>`;
          box.innerHTML = `
            <div class="text-center">
              <div class="sheet-top-icon w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style="background:rgba(107,114,128,0.16);color:#6b7280;">${Icon('bot','w-6 h-6')}</div>
              <div class="text-lg font-bold text-[${NAVY}] font-display mb-2">Subscribe to Stittch Bot?</div>
              <div class="text-sm text-gray-500 mb-4">Stittch Bot is your job-hunting assistant inside Stittch. This plan is what keeps it working for you until ${escapeHtml(careerPlanDateLabel(careerPlanEndDate(plan)))}.</div>
            </div>
            <div class="mb-3">
              ${row('Plan', escapeHtml(plan.label) + ', GH₵' + plan.price + ' per ' + plan.unit)}
              ${row('You pay today', 'GH₵' + plan.price)}
              ${row('Access until', escapeHtml(careerPlanDateLabel(careerPlanEndDate(plan))))}
            </div>
            <div class="text-xs text-gray-400 mb-5">Cancel any time from your Career Profile and keep access until the end of the period you paid for.</div>
            <div class="flex gap-3">
              <button onclick="closeCareerSubscribeSheet()" class="sheet-pill flex-1 py-3 rounded-2xl text-sm">Back</button>
              <button onclick="confirmCareerSubscribeSheet()" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm">Subscribe</button>
            </div>`;
          const wasHidden = modal.classList.contains('hidden');
          modal.classList.remove('hidden');
          if (wasHidden && typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeCareerSubscribeSheet(fromPopState));
        }
        function closeCareerSubscribeSheet(fromPopState){
          const modal = document.getElementById('careerSubscribeModal');
          if (!modal || modal.classList.contains('hidden')) return;
          modal.classList.add('hidden');
          modal.classList.remove('pro-page');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }
        function confirmCareerSubscribeSheet(){
          closeCareerSubscribeSheet();
          startCareerPlanPayment();
        }
        async function startCareerPlanPayment(){
          if (careerPlanBusy || !careerStartProfile || !CAREER_PLANS[careerPlanChoice]) return;
          const plan = CAREER_PLANS[careerPlanChoice] || CAREER_PLANS.monthly;
          const payEmail = String(careerStartProfile.email || (typeof currentUserEmail !== 'undefined' && currentUserEmail) || '').trim();
          if (!payEmail) { openAppAlertModal('Please add your email first.', 'Payment unavailable'); return; }
          careerPlanBusy = true;
          rerenderCareerStart();
          try {
            await loadPaystackScript();
          } catch (err) {
            careerPlanBusy = false;
            rerenderCareerStart();
            openAppAlertModal('Could not load the payment popup. Check your connection and try again.', 'Payment unavailable');
            return;
          }
          function closeCareerPlanPopup(fromPopState){
            teardownPaystackPopup(fromPopState);
            careerPlanBusy = false;
            if (currentOverlayKind === 'careerStart') rerenderCareerStart();
          }
          const reference = 'stitchsub_' + plan.id + '_' + Date.now();
          const handler = window.PaystackPop.setup({
            key: PAYSTACK_PUBLIC_KEY,
            email: payEmail,
            amount: plan.price * 100,
            currency: 'GHS',
            ref: reference,
            metadata: { type: 'career_subscription', plan: plan.id, full_name: careerStartProfile.fullName || '', user_id: currentUserId || '' },
            callback: function(response){
              popModalBackHandler(false);
              verifyCareerPlanPayment(plan, response.reference);
            },
            onClose: function(){ closeCareerPlanPopup(false); }
          });
          pushModalBackHandler(closeCareerPlanPopup);
          handler.openIframe();
        }
        async function verifyCareerPlanPayment(plan, reference){
          try {
            if (!isStitchTestAccount()) {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) throw new Error('You need to be signed in to complete payment: please log in again.');
            const res = await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/paystack-verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + accessToken, 'apikey': SUPABASE_ANON_KEY },
              body: JSON.stringify({ reference })
            });
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Payment verification failed (' + res.status + ')');
            if (!data.verified) throw new Error('We could not confirm this payment. If you were charged, contact support with reference ' + reference + '.');
            }
            // Renewing early extends from the current end date instead of losing the time already paid
            // for
            const prev = careerStartProfile.subscription;
            const base = (prev && prev.expiresAt && prev.expiresAt > Date.now()) ? prev.expiresAt : Date.now();
            const end = new Date(base);
            if (plan.months) end.setMonth(end.getMonth() + plan.months);
            if (plan.days) end.setDate(end.getDate() + plan.days);
            careerStartProfile.subscription = { plan: plan.id, amount: plan.price, currency: 'GHS', reference, startedAt: Date.now(), expiresAt: end.getTime(), cancelled: false };
            careerStartProfile.updatedAt = Date.now();
            saveCareerStartProfile();
            careerPlanBusy = false;
            resetCareerStartDraft();
            runCareerMatchingAnimation();
          } catch (err) {
            careerPlanBusy = false;
            if (currentOverlayKind === 'careerStart') rerenderCareerStart();
            window.reportError && window.reportError(err, { call: 'verifyCareerPlanPayment', plan: plan.id });
            openAppAlertModal(err.message || 'Payment verification failed. Please try again.', 'Payment not confirmed');
          }
        }
        // ---- Renewal prompts: "Subscribe" pill after cancelling + expiry reminders ----
        function careerSubscriptionRemindWindowMs(sub){
          const plan = CAREER_PLANS[sub && sub.plan] || CAREER_PLANS.monthly;
          // A daily plan only lasts 24 hours, so remind in the last 4 hours instead of 2 days out
          if (plan.days === 1) return 4 * 3600000;
          return (plan.days ? 2 : 3) * 86400000;
        }
        function careerSubscriptionExpiringSoon(){
          const sub = careerStartProfile && careerStartProfile.subscription;
          if (!sub || !sub.expiresAt || !careerSubscriptionActive()) return false;
          return (sub.expiresAt - Date.now()) <= careerSubscriptionRemindWindowMs(sub);
        }
        // The pill pinned to the very bottom of the matches page
        function careerSubscribePillHTML(){
          if (!CAREER_MATCH_ENABLED) return '';
          const sub = careerStartProfile && careerStartProfile.subscription;
          if (!sub) return '';
          const active = careerSubscriptionActive();
          const showSubscribe = !!sub.cancelled || !active;
          const showRenew = !showSubscribe && careerSubscriptionExpiringSoon();
          if (!showSubscribe && !showRenew) return '';
          const label = showSubscribe ? 'Subscribe' : 'Renew subscription';
          const note = showSubscribe
            ? (active ? `Cancelled, access until ${careerPlanDateLabel(sub.expiresAt)}` : 'Your Stittch Bot subscription has ended')
            : `Ends ${careerPlanDateLabel(sub.expiresAt)}`;
          return `
            <div id="career-subscribe-pill-wrap" class="flex-shrink-0 w-full px-5" style="padding-top:10px;padding-bottom:max(18px, env(safe-area-inset-bottom));background:linear-gradient(to top, rgba(255,255,255,0.96) 70%, rgba(255,255,255,0));">
              <div class="max-w-2xl mx-auto">
                <div class="text-xs text-gray-400 text-center" style="margin-bottom:6px;">${escapeHtml(note)}</div>
                <button id="career-subscribe-pill" onclick="careerSubscribeAgain()" class="pill-cta font-display w-full inline-flex items-center justify-center text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">${label}</button>
              </div>
            </div>`;
        }
        function careerSubscribeAgain(){
          if (!careerStartProfile) return;
          openCareerStartPlan(true);
        }
        // Sends the reminder in-app (always) and by email too when that is how the user asked to
        // be contacted
        function careerSendRenewalNotice(sub, stage, message){
          const p = careerStartProfile;
          try {
            if (typeof addNotif === 'function') {
              addNotif({ id: `career-sub-${stage}-${sub.expiresAt}`, type: 'info', icon: 'bot', iconBg: 'bg-blue-50', iconClass: 'text-blue-600', name: 'Stittch Bot', message, route: 'careerMatches' });
            }
          } catch (e) {}
          if (p && p.contactMethod === 'email' && typeof sendEmailNotification === 'function') {
            sendEmailNotification({ subject: 'Your Stittch Bot subscription', title: 'Renew your Stittch Bot subscription', body: message });
          }
        }
        function careerCheckSubscriptionExpiry(){
          if (!CAREER_MATCH_ENABLED) return;
          try {
            const p = careerStartProfile;
            const sub = p && p.subscription;
            if (!sub || !sub.expiresAt) return;
            if (!sub.reminders) sub.reminders = {};
            const r = sub.reminders;
            const left = sub.expiresAt - Date.now();
            const dateLabel = careerPlanDateLabel(sub.expiresAt);
            const cancelled = !!sub.cancelled;
            let stage = '', message = '';
            if (left <= 0) {
              if (!r.expired) { stage = 'expired'; message = 'Your Stittch Bot subscription has ended, so matching and auto-applying have stopped. Renew now to pick up where you left off.'; }
            } else if (left <= 86400000) {
              if (!r.last) {
                stage = 'last';
                message = cancelled
                  ? `Your Stittch Bot access ends within 24 hours (${dateLabel}). Subscribe again to keep getting matches and auto-applications.`
                  : `Your Stittch Bot subscription ends within 24 hours (${dateLabel}). Renew now so matching and auto-applying don't stop.`;
              }
            } else if (left <= careerSubscriptionRemindWindowMs(sub)) {
              if (!r.soon) {
                const days = Math.ceil(left / 86400000);
                stage = 'soon';
                message = cancelled
                  ? `Your Stittch Bot access ends in ${days} days (${dateLabel}). Subscribe again to keep your matches and auto-applications going.`
                  : `Your Stittch Bot subscription ends in ${days} days (${dateLabel}). Renew now so you don't lose your matches and auto-applications.`;
              }
            }
            if (!stage) return;
            // Mark this stage (and any earlier ones) as sent so the user is never notified twice.
            r.soon = true;
            if (stage === 'last' || stage === 'expired') r.last = true;
            if (stage === 'expired') r.expired = true;
            careerSendRenewalNotice(sub, stage, message);
            saveCareerStartProfile();
            if (currentOverlayKind === 'careerMatches' && typeof rerenderCareerMatches === 'function') rerenderCareerMatches();
          } catch (e) { console.warn('Subscription expiry check failed:', e); }
        }
        // Runs shortly after the app opens (once the profile has loaded), then every few minutes
        // while the app is open and whenever it comes back to the foreground
        setTimeout(careerCheckSubscriptionExpiry, 6000);
        setInterval(function(){ if (!document.hidden) careerCheckSubscriptionExpiry(); }, 5 * 60 * 1000);
        document.addEventListener('visibilitychange', function(){ if (!document.hidden) careerCheckSubscriptionExpiry(); });
        function cancelCareerSubscription(){
          const sub = careerStartProfile && careerStartProfile.subscription;
          if (!sub || sub.cancelled) return;
          openAppConfirmModal('Cancel subscription?', `Stittch Bot will stop matching and applying for you after ${careerPlanDateLabel(sub.expiresAt)}. You keep full access until then.`, 'Cancel', function(){
            sub.cancelled = true;
            sub.cancelledAt = Date.now();
            careerStartProfile.updatedAt = Date.now();
            saveCareerStartProfile();
            openCareerCancelReason();
          }, undefined, 'Back');
        }

        // ---- Match with CV: top-right menu (Auto apply / Manage subscription / Saved) ----
        function careerMatchesHeaderHTML(){
          return `
            <div class="relative flex-shrink-0 w-full">
              ${overlayHeader('Match with CV', '20px', 'closeOverlay()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Match with CV']] })}
              <button onclick="openCareerCvMenu()" aria-label="Menu" class="hdr-circ" style="position:absolute;right:20px;top:20px;z-index:41;">${gradIcon(Icon('menuList','w-6 h-6'))}</button>
            </div>`;
        }
        function careerCvMenuInnerHTML(){
          return `
            <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 10px;"></div>
            ${careerMenuRowHTML("closeCareerMenuThen(() => openCareerAutoApply())", 'bot', 'Auto apply')}
            ${careerMenuRowHTML("closeCareerMenuThen(() => openCareerSubscriptionPage())", 'coin', 'Manage subscription')}
            ${careerMenuRowHTML("closeCareerMenuThen(() => openCareerSavedPage())", 'bookmarkOutline', 'Saved')}`;
        }
        function openCareerCvMenu(){
          openCareerMenuDropdownDom();
          const dd = document.getElementById('career-menu-dropdown');
          if (dd) dd.innerHTML = careerCvMenuInnerHTML();
        }
        function openCareerAutoApply(){ careerBotCheckUpdates(); openOverlayFrom('careerMatches', 'careerAutoApply'); }
        function openCareerSubscriptionPage(){ openOverlayFrom('careerMatches', 'careerSubscription'); }
        function openCareerSavedPage(){ openOverlayFrom('careerMatches', 'careerSaved'); }

        // =====================================================================================
        // Auto apply: dashboard, Documents, Notifications, Preferences, cancel-reason pages
        // =====================================================================================
        const CAREER_BOT_PREF_DEFAULTS = { mode: 'review', letter: 'always', extras: 'all', coverNote: 'fresh', tone: 'professional', minScore: 60, dailyLimit: 10, notes: '' };
        function careerBotPrefs(){
          const p = careerBotEnsure(); if (!p) return Object.assign({}, CAREER_BOT_PREF_DEFAULTS);
          p.botPrefs = Object.assign({}, CAREER_BOT_PREF_DEFAULTS, p.botPrefs || {});
          return p.botPrefs;
        }
        function setCareerBotPref(key, value){
          const p = careerBotEnsure(); if (!p) return;
          careerBotPrefs(); p.botPrefs[key] = value;
          p.updatedAt = Date.now(); saveCareerStartProfile();
          rerenderCareerMatches(true);
        }
        function setCareerBotPrefNotes(value){
          const p = careerBotEnsure(); if (!p) return;
          careerBotPrefs(); p.botPrefs.notes = String(value || '').slice(0, 600);
          saveCareerStartProfile();
        }
        const CAREER_BOT_NOTIF_DEFAULTS = { applications: true, matches: true, approvals: true, subscription: true };
        function careerBotNotifPrefs(){
          const p = careerBotEnsure(); if (!p) return Object.assign({}, CAREER_BOT_NOTIF_DEFAULTS);
          p.botNotif = Object.assign({}, CAREER_BOT_NOTIF_DEFAULTS, p.botNotif || {});
          return p.botNotif;
        }
        function toggleCareerBotNotif(key){
          const p = careerBotEnsure(); if (!p) return;
          const n = careerBotNotifPrefs(); n[key] = !n[key];
          saveCareerStartProfile(); rerenderCareerMatches(true);
        }
        function careerHasBotDocs(){
          const p = careerBotEnsure(); if (!p) return false;
          return CAREER_BOT_DOC_SLOTS.some(s => careerBotDocList(s.id).length > 0);
        }
        function careerSwitchHTML(on, onclick){
          return `<button onclick="${onclick}" role="switch" aria-checked="${on}" class="flex-shrink-0 relative" style="width:48px;height:28px;border-radius:9999px;border:none;background:${on ? `linear-gradient(135deg, ${NAVY}, ${ROYAL})` : 'rgba(128,128,128,0.35)'};transition:background .2s;"><span data-sw="${on ? 1 : 0}" data-swx="20" style="position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:9999px;background:#fff;transform:translateX(${on ? '20px' : '0'});transition:transform .5s cubic-bezier(.34,1.56,.64,1);box-shadow:0 1px 3px rgba(0,0,0,0.3);"></span></button>`;
        }
        function careerAutoApplyHeaderHTML(){
          return `
            <div class="relative flex-shrink-0 w-full">
              ${overlayHeader('Auto apply', '20px', 'overlayGoBack()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Auto apply']] })}
              <button onclick="openCareerAutoMenu()" aria-label="Menu" class="hdr-circ" style="position:absolute;right:20px;top:20px;z-index:41;">${gradIcon(Icon('menuList','w-6 h-6'))}</button>
            </div>`;
        }
        function careerSubPageHeaderHTML(title){
          return overlayHeader(title, '20px', 'careerBackToAutoApply()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Auto apply', 'careerBackToAutoApply()'], [title]] });
        }
        function careerBackToAutoApply(){ openOverlayFrom('careerMatches', 'careerAutoApply'); }
        function careerAutoMenuInnerHTML(){
          return `
            <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 10px;"></div>
            ${careerMenuRowHTML("closeCareerMenuThen(() => openCareerDocumentsPage())", 'doc', 'Documents')}
            ${careerMenuRowHTML("closeCareerMenuThen(() => openCareerNotificationsPage())", 'bell', 'Notifications')}
            ${careerMenuRowHTML("closeCareerMenuThen(() => openCareerPreferencesPage())", 'settings', 'Preferences')}`;
        }
        function openCareerAutoMenu(){
          openCareerMenuDropdownDom();
          const dd = document.getElementById('career-menu-dropdown');
          if (dd) dd.innerHTML = careerAutoMenuInnerHTML();
        }
        function openCareerDocumentsPage(){ openOverlayFrom('careerAutoApply', 'careerDocuments'); }
        function openCareerNotificationsPage(){ openOverlayFrom('careerAutoApply', 'careerNotifications'); }
        function openCareerPreferencesPage(){ openOverlayFrom('careerAutoApply', 'careerPreferences'); }

        // ---- The original CV file. A copy stays on this phone as soon as it is picked, and it is sent to storage until that works:
        // on a weak connection the upload used to be lost, and then only the words of the CV were left ----
        const cvKeepKey = async () => { const u = await getCurrentUserId(); return u ? 'cv:' + u : ''; };
        async function cvKeep(file){ try { const k = await cvKeepKey(); if (k) await saveConvoDocBlobToDB(k, { name: file.name, at: Date.now(), blob: new Blob([await file.arrayBuffer()], { type: file.type || careerMimeFor(file.name) }) }); } catch (e) {} }
        async function cvKept(){ try { const k = await cvKeepKey(), r = k && await loadConvoDocBlobFromDB(k), p = careerStartProfile; return r && r.blob && p && r.name === p.resumeFileName ? r : null; } catch (e) { return null; } }
        async function cvForget(){ try { const k = await cvKeepKey(); if (k) await saveConvoDocBlobToDB(k, null); } catch (e) {} }
        let cvSending = '';
        async function cvSend(){
          let r = await cvKept(); const p = careerStartProfile; if (!r || !p || /^https?:/.test(p.resumeDataUrl || '') || cvSending === r.name) return;
          cvSending = r.name;
          try {
            for (let i = 0; i < 4; i++) {
              if (i) await new Promise(ok => setTimeout(ok, [0, 3000, 10000, 30000][i]));
              if (!careerStartProfile || careerStartProfile.resumeFileName !== r.name) return;
              r = (await cvKept()) || r;   // the newest pick
              const f = new File([r.blob], r.name, { type: r.blob.type }), u = await Promise.race([uploadResumeFileToStorage(f), new Promise(ok => setTimeout(() => ok(null), 90000))]);
              const q = careerStartProfile; if (u && q && q.resumeFileName === r.name) { const now = await cvKept(); if (now && now.at !== r.at) { i = 0; continue; } q.resumeDataUrl = u; q.updatedAt = Date.now(); saveCareerStartProfile(); return; }
            }
          } finally { cvSending = ''; }
        }
        window.addEventListener('online', () => setTimeout(cvSend, 1500));

        // ---- View / download any stored file (CV or an Auto apply document) ----
        function careerMimeFor(name){
          const e = String(name || '').split('.').pop().toLowerCase();
          return ({ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })[e] || 'application/octet-stream';
        }
        async function careerResolveFile(src){
          const p = careerBotEnsure(); if (!p) return null;
          if (src.kind === 'resume') {
            const kept = await cvKept(); if (kept) return { blob: kept.blob, name: kept.name };
            const u = p.resumeDataUrl; if (!u) return null;
            let href = u;
            try {
              const sb = getSupabaseClient();
              const m = String(u).match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/resume-files\/([^?#]+)/);
              if (sb && m) {
                const { data, error } = await sb.storage.from('resume-files').createSignedUrl(decodeURIComponent(m[1]), 600);
                if (!error && data && data.signedUrl) href = data.signedUrl;
              }
            } catch (e) {}
            return { href, name: p.resumeFileName || 'resume' };
          }
          const d = careerBotDocList(src.docId)[src.idx || 0]; if (!d) return null;
          let href = d.dataUrl || d.url; if (!href) return null;
          try { if (d.url && typeof getApplicationDocumentSignedUrl === 'function') { const s = await getApplicationDocumentSignedUrl(d.url); if (s) href = s; } } catch (e) {}
          return { href, name: d.fileName || 'document' };
        }
        async function careerFileBlob(f){
          if (f.blob) return f.blob;
          const href = f.href, name = f.name;
          const r = await fetch(href); if (!r.ok) throw new Error('file ' + r.status);
          const b = await r.blob();
          const type = (b.type && b.type !== 'application/octet-stream') ? b.type : careerMimeFor(name);
          return new Blob([b], { type });
        }
        // ---- Opens a stored file inside the app, in a sheet. (It used to open a new browser tab, which phones often block, close or turn into a download.)
        const CV_VIEW_CSS = `#cvv-scrim{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9600;opacity:0;transition:opacity .2s}#cvv-scrim.on{opacity:1}
          #cvv{position:fixed;left:0;right:0;bottom:0;z-index:9610;height:calc(100dvh - 48px);display:flex;flex-direction:column;background:#fff;color:#111;border-radius:26px 26px 0 0;overflow:hidden;transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.8,.2,1)}#cvv.on{transform:none}#cvv.sheet-full{border-radius:0}
          #cvv .g{flex:none;width:40px;height:5px;border-radius:3px;background:#d1d5db;margin:10px auto 0}#cvv .h{flex:none;padding:14px 20px 0}#cvv .t{font:400 19px/1.3 Gendy,Montserrat,sans-serif;color:#1e90ff}#cvv .n{font-size:13px;line-height:1.4;color:#5b6b82;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
          #cvv .cvm-tabs{display:flex;gap:8px;padding:14px 0 0}#cvv .b{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:14px 20px calc(env(safe-area-inset-bottom,0px) + 100px);-webkit-overflow-scrolling:touch}
          #cvv .who{height:92px;display:flex;justify-content:center;margin-bottom:-5px;position:relative;z-index:1;pointer-events:none}html body #cvv .who .tus-i.tus-i{height:92px!important;width:auto!important;max-width:none!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}
          #cvv .pg{position:relative;background:#fff;border:1px solid #dfe4ec;border-radius:6px;margin:0 0 14px;overflow:hidden;box-shadow:0 4px 18px rgba(15,31,51,.07);cursor:zoom-in}#cvv .pg canvas,#cvv .pg img{display:block;width:100%;height:auto}#cvv .z .pg{width:210%;cursor:zoom-out}#cvv .z .who{visibility:hidden}
          #cvv .ln{padding:26px 24px 60px;cursor:default}#cvv .ln i{display:block;height:9px;border-radius:5px;background:#e8ecf2;margin-bottom:14px;animation:cvvP 1.200s ease-in-out infinite alternate}@keyframes cvvP{to{opacity:.4}}
          #cvv .doc{padding:26px 22px;font:400 13.5px/1.6 Inter,Montserrat,sans-serif;color:#1f2937;cursor:default;overflow-wrap:anywhere}#cvv .doc :is(h1,h2,h3){font-weight:700;font-size:16px;margin:14px 0 6px}#cvv .doc h1{font-size:19px}#cvv .doc p{margin:0 0 9px}#cvv .doc ul{list-style:disc;padding-left:20px;margin:0 0 9px}#cvv .doc ol{list-style:decimal;padding-left:20px;margin:0 0 9px}#cvv .doc table{width:100%}#cvv .doc td{vertical-align:top;padding:2px 8px 2px 0}#cvv .doc img{max-width:100%}
          #cvv .pg.wd{overflow:hidden}#cvv .wd section.docx{box-shadow:none!important;margin:0!important;color:#000;background:#fff}
          body.dark-mode #cvv .pg{background:#1f1f1f;border-color:#2f2f32;box-shadow:none}body.dark-mode #cvv .doc{color:#e0e0e0}body.dark-mode #cvv .ln i{background:#333336}
          #cvv .s{font-size:14px;line-height:1.5;color:#4d5f76;margin:0 0 14px}#cvv .w{font:400 14px/1.65 Inter,Montserrat,sans-serif;color:#1f2937;white-space:pre-wrap;overflow-wrap:anywhere}
          #cvv .f{position:absolute;left:0;right:0;bottom:0;display:flex;gap:10px;padding:12px 20px calc(env(safe-area-inset-bottom,0px) + 18px);pointer-events:none;z-index:2}html body #cvv .f .op-btn.op-btn:not(#_):not(#__):not(#___){pointer-events:auto;flex:1!important;min-width:0!important;box-shadow:0 4px 16px rgba(15,31,51,.12)!important}
          body.dark-mode #cvv{background:#1a1a1a;color:#f2f2f2}body.dark-mode #cvv .t{color:#f2f2f2}body.dark-mode #cvv .g{background:#5f5f64}body.dark-mode #cvv :is(.n,.s){color:#b9bec7}body.dark-mode #cvv .w{color:#e6e6e6}
          #cvv .tl{display:none}
          /* Computer: a small window in the bottom right corner. The page behind stays clear and usable, and the actions are icons at the top */
          @media(min-width:1100px){#cvv-scrim{display:none}#cvv{left:auto;right:24px;top:auto;bottom:24px;width:400px;height:min(620px,calc(100dvh - 48px));border:1px solid #e3e7ed;border-radius:20px;outline:none;box-shadow:0 14px 44px rgba(15,31,51,.18);transform:translateY(16px);opacity:0;transition:transform .2s ease-out,opacity .2s}#cvv.on{transform:none;opacity:1}
            #cvv .g,#cvv .f{display:none}#cvv .h{padding:14px 16px 12px;border-bottom:1px solid #e7ebf0}#cvv .t{font-size:16px;color:#111;padding-right:116px}#cvv .n{font-size:12px;margin-top:1px;padding-right:116px}#cvv .cvm-tabs{padding:10px 0 0;gap:6px}html body #cvv .cvm-tabs .filter-pill:not(#_):not(#__){height:30px!important;min-height:0!important;padding:0 11px!important;font-size:12.5px!important;border-radius:9px!important}
            #cvv .tl{display:flex;gap:2px;position:absolute;right:10px;top:12px}#cvv .tl button{width:34px;height:34px;border-radius:10px;border:0;background:none;color:#344054;display:flex;align-items:center;justify-content:center;cursor:pointer}#cvv .tl button:hover,#cvv .tl button:focus-visible{background:#f0f2f5}#cvv .tl svg{width:19px;height:19px}
            #cvv .b{padding:12px 16px 16px;background:#f7f8fa}#cvv .who{height:54px;margin-bottom:-3px}html body #cvv .who .tus-i.tus-i{height:54px!important}#cvv .doc{font-size:12.5px;padding:18px 16px}#cvv .w{font-size:13px}#cvv .s{font-size:13px}
            body.dark-mode #cvv{border-color:#2f2f32;box-shadow:0 14px 44px rgba(0,0,0,.55)}body.dark-mode #cvv .h{border-color:#2f2f32}body.dark-mode #cvv .b{background:#141414}body.dark-mode #cvv .tl button{color:#f2f2f2}body.dark-mode #cvv .tl button:hover,body.dark-mode #cvv .tl button:focus-visible{background:#2f2f32}}
          /* Match with CV on a computer: the CV is simply there, in the right column, a little wider than usual. Nothing is covered */
          @media(min-width:1100px){html.cv-dock.cv-dock{--rp-width:clamp(400px,32vw,560px)!important}html.cv-dock #desktop-right-panel{visibility:hidden}
            #cvv.dock{top:var(--dtop-h,16px);right:16px;bottom:16px;width:var(--rp-width);height:auto;z-index:41;border:0;border-radius:0;background:transparent;box-shadow:none;transform:none;opacity:1;transition:none}#cvv.dock .h{border:0;padding:6px 4px 0}#cvv.dock .t{font-size:20px;color:#111;padding-right:200px}#cvv.dock .n{font-size:13px;padding-right:200px}#cvv.dock .cvm-tabs{padding:14px 0 0;gap:8px}
            html body #cvv.dock .cvm-tabs .filter-pill:not(#_):not(#__){height:38px!important;padding:0 14px!important;font-size:14px!important;border-radius:12px!important}#cvv.dock .b{background:none!important;padding:16px 4px 20px;scrollbar-width:thin}#cvv.dock .who{height:92px;margin-bottom:-5px}html body #cvv.dock .who .tus-i.tus-i{height:92px!important}
            #cvv.dock .tl{gap:8px;right:4px;top:6px}#cvv.dock .tl button{width:auto;height:34px;padding:0 11px;gap:6px;border:1px solid #dfe4ec;font:500 13px Inter,system-ui,sans-serif}#cvv.dock .tl button::after{content:attr(title)}#cvv.dock .tl svg{width:16px;height:16px}#cvv.dock .tl [data-close]{display:none}#cvv.dock .pg{box-shadow:none}
            body.dark-mode #cvv.dock{background:transparent}body.dark-mode #cvv.dock .t{color:#f2f2f2}body.dark-mode #cvv.dock .tl button{border-color:#3a3a3d}}
          @media(prefers-reduced-motion:reduce){#cvv,#cvv-scrim{transition:none}#cvv .ln i{animation:none}}`;
        function closeCareerView(fromPop){
          const el = document.getElementById('cvv'), sc = document.getElementById('cvv-scrim'); if (!el) return;
          if (el.__shut) return; el.__shut = true;
          if (el.classList.contains('dock')) { el.remove(); cvDockOff(); return; }
          if (el.__back && !fromPop) { try { popModalBackHandler(false); } catch (e) {} }
          el.classList.remove('on'); if (sc) sc.classList.remove('on');
          setTimeout(() => { el.remove(); if (sc) sc.remove(); }, 330);
        }
        async function careerViewFile(src){
          const dock = !!src.dock, p = cvmP() || {}, cv = src.kind === 'resume', d = cv ? null : careerBotDocList(src.docId)[src.idx || 0]; if (!cv && !d) return;
          const name = String((cv ? p.resumeFileName : d.fileName) || 'document'), ext = name.split('.').pop().toLowerCase(), words = String((cv ? p.resumeText : d.text) || '').trim();
          ['cvv', 'cvv-scrim'].forEach(i => { const o = document.getElementById(i); if (o) { if (o.__back && !o.__shut) { try { popModalBackHandler(false); } catch (e) {} } o.remove(); } });
          if (!dock && document.activeElement && document.activeElement.blur) document.activeElement.blur();
          if (!document.getElementById('cvv-css')) { const st = document.createElement('style'); st.id = 'cvv-css'; st.textContent = CV_VIEW_CSS; document.head.appendChild(st); }
          const scrim = document.createElement('div'); scrim.id = 'cvv-scrim'; scrim.onclick = () => closeCareerView();
          const el = document.createElement('div'); el.id = 'cvv'; if (dock) { el.className = 'dock on'; el.__key = src.dock; } el.setAttribute('role', dock ? 'complementary' : 'dialog'); el.setAttribute('aria-label', cv ? 'Your CV' : name); el.tabIndex = -1;
          const swap = cv && (dock || currentOverlayKind === 'careerStart'), tool = (a, t, d) => `<button type="button" ${a} title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></button>`, tab = (k, t) => `<button type="button" class="filter-pill career-tab-pill flex-shrink-0" data-k="${k}">${t}</button>`;
          el.innerHTML = `<div class="g"></div><div class="h"><div class="t">${cv ? 'Your CV' : 'Your document'}</div><div class="n">${escapeHtml(name)}</div>${cv ? `<div class="cvm-tabs">${tab('page', 'The page')}${tab('words', 'What Festus reads')}</div>` : ''}<div class="tl">${swap ? tool('data-r', 'Replace', '<path d="M4 11a8 8 0 0 1 14-4.500L20 8.500M20 4v4.500h-4.500M20 13a8 8 0 0 1-14 4.500L4 15.500M4 20v-4.500h4.500"/>') : ''}${tool('data-d', 'Download', '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>')}${tool('data-close', 'Close', '<path d="M6 6l12 12M18 6 6 18"/>')}</div></div><div class="b"></div>
            <div class="f">${swap ? '<input type="file" accept=".pdf,.docx" class="hidden"><button type="button" class="op-btn sec" data-r>Replace</button>' : '<button type="button" class="op-btn sec" data-close>Close</button>'}<button type="button" class="op-btn" data-d>Download</button></div>`;
          if (dock) document.body.append(el); else document.body.append(scrim, el);
          const body = el.querySelector('.b'), who = cv && typeof TUS !== 'undefined' ? `<div class="who">${TUS.img('sit')}</div>` : '';
          const wait = who + '<div class="pg ln">' + [46, 30, 0, 92, 84, 88, 0, 40, 90, 78, 86].map(w => w ? `<i style="width:${w}%"></i>` : '<i style="opacity:0;animation:none"></i>').join('') + '</div>';
          let page = null, lines = words, mode = 'page';
          const fit = () => body.querySelectorAll('.pg.wd').forEach(n => n.__fit && n.__fit());
          try { new ResizeObserver(fit).observe(body); } catch (e) {}
          const show = () => {
            el.querySelectorAll('[data-k]').forEach(b => { const on = b.dataset.k === mode; b.classList.toggle('on', on); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
            body.classList.remove('z'); body.scrollTop = body.scrollLeft = 0;
            if (mode === 'words') body.innerHTML = `<p class="s">${lines ? 'These are the words Festus matches to posts. If something important is missing here, he cannot use it.' : 'There are no words saved for this CV. Add it again so Festus can read it.'}</p><div class="w">${escapeHtml(lines)}</div>`;
            else if (page) { body.replaceChildren(page); fit(); } else body.innerHTML = wait;
          };
          el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { mode = b.dataset.k; show(); });
          // Tap a page to bring it closer, tap again to go back
          body.addEventListener('click', e => {
            const pg = e.target.closest('.pg'); if (!pg || pg.matches('.ln,.doc')) return;
            const r = pg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, b = body.getBoundingClientRect(); body.classList.toggle('z'); fit();
            const n = pg.getBoundingClientRect(); body.scrollLeft += n.left + x * n.width - b.left - b.width / 2; body.scrollTop += n.top + y * n.height - b.top - b.height / 2;
          });
          el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => careerDownloadFile(src));
          el.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeCareerView());
          if (swap) { const f = el.querySelector('input'); el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => f.click()); f.onchange = ev => { if (currentOverlayKind === 'careerMatches') { cvmEditing = true; cvmView = 'hub'; } const go = cvmPick(ev); closeCareerView(); return go; }; }
          el.addEventListener('keydown', e => { if (e.key === 'Escape' && !dock) { e.stopPropagation(); closeCareerView(); } });
          show(); void el.offsetHeight; requestAnimationFrame(() => { scrim.classList.add('on'); el.classList.add('on'); }); if (!dock) el.focus({ preventScroll: true });
          // On a computer the window sits beside the page, so it stays open between steps and closes when that page is left
          if (dock) { /* cvDock looks after it */ }
          else if (window.innerWidth >= 1100) { const at = currentOverlayKind, iv = setInterval(() => { if (!el.isConnected) clearInterval(iv); else if (currentOverlayKind !== at) { clearInterval(iv); closeCareerView(); } }, 300); }
          else try { pushModalBackHandler(() => closeCareerView(true)); el.__back = true; } catch (e) {}
          const box = document.createElement('div'); box.innerHTML = who;
          const sheet = (cls) => { const n = document.createElement('div'); n.className = 'pg ' + (cls || ''); box.appendChild(n); return n; };
          try {
            const blob = await Promise.race([(async () => { const f = await careerResolveFile(src); if (!f) throw new Error('none'); return careerFileBlob(f); })(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 20000))]);
            if (/^(png|jpe?g|gif|webp)$/.test(ext)) { const u = URL.createObjectURL(blob), im = new Image(); im.alt = name; im.src = u; await im.decode(); sheet().appendChild(im); setTimeout(() => URL.revokeObjectURL(u), 60000); }
            else if (ext === 'pdf') {
              const lib = await courseLoadLib('pdfjsLib', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'), pdf = await lib.getDocument({ data: await blob.arrayBuffer() }).promise, out = [];
              for (let i = 1; i <= Math.min(pdf.numPages, 12); i++) {
                const pg = await pdf.getPage(i), v = pg.getViewport({ scale: 1 }), cw = Math.min(1500, Math.max(900, body.clientWidth * 2 * Math.min(2, window.devicePixelRatio || 1))), vp = pg.getViewport({ scale: cw / v.width }), cn = document.createElement('canvas');
                cn.width = vp.width; cn.height = vp.height; cn.setAttribute('role', 'img'); cn.setAttribute('aria-label', 'Page ' + i + ' of ' + pdf.numPages);
                await pg.render({ canvasContext: cn.getContext('2d'), viewport: vp }).promise; if (!el.isConnected) return;
                sheet().appendChild(cn); if (typeof docDark === 'function') docDark(cn, pg, vp); let y = null, t = '';
                (await pg.getTextContent()).items.forEach(o => { const q = Math.round(o.transform[5]); if (y !== null && Math.abs(q - y) > 2 && !t.endsWith('\n')) t += Math.abs(q - y) > 20 ? '\n\n' : '\n'; t += o.str; y = q; }); out.push(t.trim());
                if (i === 1) { page = box; if (mode === 'page') show(); }
              }
              if (pdf.numPages > 12) { const m = document.createElement('p'); m.className = 's'; m.textContent = 'Tap Download to see the other pages.'; box.appendChild(m); }
              if (words && out.join('').trim()) { lines = out.join('\n\n').trim(); if (mode === 'words') show(); }
            } else if (ext === 'docx') {
              const buf = await blob.arrayBuffer();
              // Word: the real pages with their own margins, fonts, colours and tables. If that fails, a plain version
              try {
                await courseLoadLib('JSZip', 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
                const w = await courseLoadLib('docx', 'https://cdn.jsdelivr.net/npm/docx-preview@0.4.1/dist/docx-preview.min.js'), hold = document.createElement('div');
                hold.style.cssText = 'position:absolute;left:-9999px;top:0;width:1400px;visibility:hidden'; el.appendChild(hold);
                await w.renderAsync(buf.slice(0), hold, null, { className: 'docx', inWrapper: false, breakPages: true, ignoreLastRenderedPageBreak: false, renderHeaders: true, renderFooters: true, renderFootnotes: true, useBase64URL: true });
                if (!el.isConnected) return;
                const secs = [...hold.querySelectorAll('section.docx')].filter(x => x.offsetWidth); if (!secs.length) throw new Error('empty');
                // phones have no Symbol or Wingdings font, so Word's bullet marks are swapped for normal ones
                const dots = { '\uf0b7': '\u2022', '\uf0a7': '\u25aa', '\uf0d8': '\u27a2', '\uf0fc': '\u2713', '\uf076': '\u2756', '\uf02d': '\u2013' };
                hold.querySelectorAll('style').forEach(n => { n.textContent = n.textContent.replace(/[\uf000-\uf0ff]/g, c => dots[c] || '\u2022').replace(/font-family:\s*["']?(Symbol|Wingdings)["']?/gi, 'font-family: Arial, sans-serif'); box.appendChild(n); });
                secs.forEach(x => { const W = x.offsetWidth, n = sheet('wd'); n.appendChild(x); n.__fit = () => { x.style.zoom = n.clientWidth / W; }; });
                hold.remove(); page = box; if (mode === 'page') show(); else fit();
              } catch (e) {
              el.querySelectorAll(':scope > div[style*="-9999px"]').forEach(n => n.remove()); box.querySelectorAll('.pg').forEach(n => n.remove());
              const lib = await courseLoadLib('mammoth', 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js'), dom = new DOMParser().parseFromString((await lib.convertToHtml({ arrayBuffer: buf })).value, 'text/html');
              dom.querySelectorAll('script,style,iframe,object').forEach(n => n.remove()); dom.querySelectorAll('a').forEach(a => a.replaceWith(...a.childNodes)); sheet('doc').append(...dom.body.childNodes);
              }
            } else if (words) sheet('doc').innerHTML = `<div style="white-space:pre-wrap">${escapeHtml(words)}</div>`;
            else sheet('doc').innerHTML = '<p>This kind of file cannot be shown here. Tap Download to open it.</p>';
          } catch (e) {
            if (!el.isConnected) return;
            // The file itself is out of reach (offline, or added on another phone): show the words that were read from it
            if (!box.querySelector('.pg')) sheet('doc').innerHTML = words ? `<p>${swap ? 'The original file did not finish uploading. Tap Replace to add it again.' : 'We could not load the original file. Check your connection and try again.'} These are its words.</p><div style="white-space:pre-wrap">${escapeHtml(words)}</div>` : `<p>We could not load this file. Check your connection and try again${swap ? ', or tap Replace to add it again' : ''}.</p>`;
          }
          if (!el.isConnected) return; page = box; if (mode === 'page' && !box.isConnected) show();
          if (cv) cvSend();
        }
        async function careerDownloadFile(src){
          try {
            const f = await careerResolveFile(src); if (!f) { openAppAlertModal('The original file is not on this phone. Tap Replace to add it again.', 'Nothing to download'); return; }
            const blob = await careerFileBlob(f);
            const u = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = u; a.download = f.name;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(u), 60000);
          } catch (e) {
            try { const f = await careerResolveFile(src); if (f && f.href) window.open(f.href, '_blank'); }
            catch (e2) { openAppAlertModal("We couldn't download that file. Check your connection and try again."); }
          }
        }
        function careerViewResume(){ if (window.innerWidth >= 1100 && document.querySelector('#cvv.dock')) return; careerViewFile({ kind: 'resume' }); }
        // ---- Computer: the CV shows by itself in the right column for as long as Match with CV is open ----
        let cvDockT = 0, cvDockWas = null;
        const cvDockKey = () => { const p = cvmP(); return window.innerWidth >= 1100 && (currentOverlayKind === 'careerStart' || currentOverlayKind === 'careerMatches') && !(currentOverlayKind === 'careerStart' && cvmView === 'read') && p && p.resumeFileName ? p.resumeFileName + '|' + String(p.resumeText || '').length : ''; };
        function cvDockOff(){
          clearInterval(cvDockT); cvDockT = 0; document.documentElement.classList.remove('cv-dock');
          const sh = document.getElementById('app-shell'); if (sh && cvDockWas) { if (cvDockWas.shut) sh.classList.add('rp-collapsed'); if (cvDockWas.none && !rightPanelMode) sh.classList.remove('right-panel-open'); } cvDockWas = null;
        }
        function cvDock(){
          const key = cvDockKey(), el = document.getElementById('cvv');
          if (!key) { if (el && el.classList.contains('dock')) { el.remove(); cvDockOff(); } return; }
          if (el && el.__key === key) return;
          if (el && !el.classList.contains('dock')) return;
          const sh = document.getElementById('app-shell');
          if (sh && !cvDockWas) { cvDockWas = { shut: sh.classList.contains('rp-collapsed'), none: !sh.classList.contains('right-panel-open') }; sh.classList.remove('rp-collapsed'); sh.classList.add('right-panel-open'); }
          document.documentElement.classList.add('cv-dock');
          if (!cvDockT) cvDockT = setInterval(cvDock, 250);
          careerViewFile({ kind: 'resume', dock: key });
        }
        window.addEventListener('resize', () => { if (/^career(Start|Matches)$/.test(currentOverlayKind || '')) cvDock(); });
        function careerDownloadResume(){ careerDownloadFile({ kind: 'resume' }); }
        function careerViewDoc(docId, idx){ careerViewFile({ kind: 'doc', docId, idx }); }
        function careerDownloadDoc(docId, idx){ careerDownloadFile({ kind: 'doc', docId, idx }); }

        // ---- Edit a document: rename, replace the file, or edit the text of a plain-text letter ----
        function closeCareerDocSheet(){ const w = document.getElementById('career-doc-sheet-wrap'); if (w) w.remove(); }
        function careerDocEdit(docId, idx){
          const d = careerBotDocList(docId)[idx]; if (!d) return;
          closeCareerDocSheet();
          const slot = CAREER_BOT_DOC_SLOTS.find(s => s.id === docId) || {};
          const canText = /\.txt$/i.test(d.fileName || '') && typeof d.text === 'string' && d.text.length > 0 && d.text.length < 6000;
          const wrap = document.createElement('div');
          wrap.id = 'career-doc-sheet-wrap';
          wrap.innerHTML = `
            <div onclick="closeCareerDocSheet()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div class="bg-white" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;padding:10px 20px calc(20px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 30px rgba(0,0,0,.18);animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);max-width:640px;margin:0 auto;max-height:86vh;overflow-y:auto;">
              <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 14px;"></div>
              <div class="text-base font-bold font-display grad-text">Edit document</div>
              <div class="text-xs text-gray-400" style="margin-bottom:14px;">${escapeHtml(slot.label || 'Document')}</div>
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400" style="margin-bottom:6px;">File name</div>
              <div class="flex gap-2" style="margin-bottom:16px;">
                <input id="career-doc-rename" type="text" value="${escapeHtml(d.fileName || '')}" class="flex-1 min-w-0 bg-gray-100 flow-outline text-sm rounded-2xl px-3 py-2.5" style="outline:none;">
                <button onclick="careerDocRename('${docId}',${idx})" class="text-sm font-semibold px-4 rounded-2xl text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);">Save</button>
              </div>
              ${canText ? `
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400" style="margin-bottom:6px;">Text</div>
              <textarea id="career-doc-text" rows="8" class="w-full bg-gray-100 flow-outline text-sm rounded-2xl px-3 py-2.5" style="outline:none;resize:vertical;">${escapeHtml(d.text)}</textarea>
              <button onclick="careerDocSaveText('${docId}',${idx})" class="w-full text-sm font-semibold py-2.5 rounded-2xl text-white" style="margin:8px 0 16px;background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);">Save text</button>` : ''}
              <input type="file" id="career-doc-replace" class="hidden" accept="${docId === 'idDocument' ? '.pdf,.jpg,.jpeg,.png' : '.pdf,.doc,.docx'}" onchange="careerDocReplace('${docId}',${idx},event)">
              <button onclick="document.getElementById('career-doc-replace').click()" class="w-full flex items-center justify-center gap-2 text-sm font-semibold py-3 rounded-2xl" style="background:rgba(10,37,64,0.08);color:${NAVY};border:1.5px dashed ${ROYAL};">${Icon('upload','w-4 h-4')} Replace with a new file</button>
              <button onclick="closeCareerDocSheet()" class="w-full text-sm font-semibold py-3 text-gray-500" style="margin-top:6px;">Close</button>
            </div>`;
          document.body.appendChild(wrap);
        }
        function careerDocRename(docId, idx){
          const d = careerBotDocList(docId)[idx]; const el = document.getElementById('career-doc-rename');
          if (!d || !el) return;
          let name = String(el.value || '').replace(/[\\/:*?"<>|]/g, '').trim();
          if (!name) { openAppAlertModal('Give the file a name.'); return; }
          const oldExt = (String(d.fileName).match(/\.[A-Za-z0-9]+$/) || [''])[0];
          if (oldExt && !/\.[A-Za-z0-9]+$/.test(name)) name += oldExt;
          d.fileName = name.slice(0, 120);
          saveCareerStartProfile(); closeCareerDocSheet(); rerenderCareerMatches(true);
        }
        async function careerDocSaveText(docId, idx){
          const d = careerBotDocList(docId)[idx]; const el = document.getElementById('career-doc-text');
          if (!d || !el) return;
          const text = String(el.value || '').trim();
          if (!text) { openAppAlertModal('The text can\'t be empty.'); return; }
          closeCareerDocSheet();
          await careerBotStoreDocs(docId, [new File([text], d.fileName, { type: 'text/plain' })], text);
        }
        async function careerDocReplace(docId, idx, event){
          const input = event.target; const f = input.files && input.files[0];
          const d = careerBotDocList(docId)[idx];
          if (!f || !d) { input.value = ''; return; }
          const r = validateSelectedFile(f, docId === 'idDocument' ? 'idDoc' : 'coverLetter');
          input.value = '';
          if (!r.ok) { openAppAlertModal(r.message, 'File not accepted'); return; }
          const oldName = d.fileName;
          closeCareerDocSheet();
          await careerBotStoreDocs(docId, [f], '');
          if (f.name !== oldName) {
            const p = careerBotEnsure(); const list = careerBotDocList(docId).slice();
            const at = list.findIndex(x => x.fileName === oldName);
            if (at >= 0) { list.splice(at, 1); p.botDocs[docId] = list; saveCareerStartProfile(); rerenderCareerMatches(true); }
          }
        }

        // ---- Charts ----
        function careerDonutSVG(segs, big, small){
          const total = segs.reduce((s, x) => s + x.n, 0); const C = 2 * Math.PI * 40; let off = 0;
          const arcs = total ? segs.filter(x => x.n > 0).map(x => {
            const len = x.n / total * C;
            const el = `<circle cx="60" cy="60" r="40" fill="none" stroke="${x.color}" stroke-width="16" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"/>`;
            off += len; return el;
          }).join('') : '';
          return `<svg viewBox="0 0 120 120" width="108" height="108" role="img" aria-label="${escapeHtml(String(small))}"><circle cx="60" cy="60" r="40" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="16"/>${arcs}<text x="60" y="61" text-anchor="middle" font-size="20" font-weight="700" fill="#1f2937">${big}</text><text x="60" y="76" text-anchor="middle" font-size="9" fill="#9ca3af">${escapeHtml(String(small))}</text></svg>`;
        }
        function careerTrendSVG(vals, labels){
          const W = 300, H = 120, pl = 10, pr = 10, pt = 16, pb = 20;
          const max = Math.max(1, ...vals); const step = vals.length > 1 ? (W - pl - pr) / (vals.length - 1) : 0;
          const pts = vals.map((v, i) => [pl + i * step, pt + (H - pt - pb) * (1 - v / max)]);
          const line = pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
          const area = `M${pts[0][0].toFixed(1)},${H - pb} ` + pts.map(q => `L${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ') + ` L${pts[pts.length - 1][0].toFixed(1)},${H - pb} Z`;
          const grid = [0, 0.5, 1].map(f => `<line x1="${pl}" x2="${W - pr}" y1="${(pt + (H - pt - pb) * f).toFixed(1)}" y2="${(pt + (H - pt - pb) * f).toFixed(1)}" stroke="rgba(128,128,128,0.2)" stroke-width="1"/>`).join('');
          const dots = pts.map((q, i) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.5" fill="#1e90ff" stroke="#fff" stroke-width="1.5"/>${vals[i] ? `<text x="${q[0].toFixed(1)}" y="${(q[1] - 7).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#374151">${vals[i]}</text>` : ''}`).join('');
          const xl = pts.map((q, i) => `<text x="${q[0].toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="8.5" fill="#9ca3af">${escapeHtml(labels[i])}</text>`).join('');
          return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Applications sent per week">${grid}<path d="${area}" fill="rgba(30,144,255,0.14)"/><polyline points="${line}" fill="none" stroke="#1e90ff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${xl}</svg>`;
        }
        function careerBarRowHTML(label, v, max, color, valueText){
          return `
            <div style="margin-bottom:10px;">
              <div class="flex items-center justify-between text-xs" style="margin-bottom:4px;"><span class="text-gray-600">${label}</span><span class="font-bold text-gray-800">${valueText != null ? valueText : v}</span></div>
              <div style="height:9px;border-radius:9999px;background:rgba(128,128,128,0.18);overflow:hidden;"><div style="height:100%;width:${max ? Math.round(v / max * 100) : 0}%;min-width:${v ? 6 : 0}px;border-radius:9999px;background:${color};transition:width .4s ease;"></div></div>
            </div>`;
        }
        function careerLegendHTML(segs){
          return segs.map(s => `<div class="flex items-center gap-2 text-xs" style="margin:3px 0;"><span style="width:9px;height:9px;border-radius:9999px;background:${s.color};flex-shrink:0;"></span><span class="text-gray-600 flex-1 min-w-0 truncate">${s.label}</span><span class="font-bold text-gray-800">${s.n}</span></div>`).join('');
        }

        // ---- Shared chart helpers: used by the admin dashboard and the wallet ----
        const CHART_COLORS = ['#1e90ff', '#4f46e5', '#059669', '#f59e0b', '#ef4444', '#94a3b8', '#a5b4fc', '#0ea5e9'];
        function chartCardHTML(title, right, inner){
          return `<div class="bg-white rounded-3xl p-4 mb-4 shadow-sm"><div class="flex items-center justify-between" style="margin-bottom:10px;"><div class="font-semibold text-sm text-gray-800">${title}</div>${right ? `<div class="text-xs text-gray-400">${right}</div>` : ''}</div>${inner}</div>`;
        }
        // Count rows by a key -> [{label, n, color}] biggest first
        function chartCountBy(rows, keyFn, colorMap){
          const m = {};
          rows.forEach(r => { const k = String(keyFn(r) || 'Other'); m[k] = (m[k] || 0) + 1; });
          return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([label, n], i) => ({ label, n, color: (colorMap && colorMap[label]) || CHART_COLORS[i % CHART_COLORS.length] }));
        }
        // Pie (donut) + legend. items: [{label, n, color?}]
        function chartDonutCardHTML(title, items, big, small, right){
          const segs = items.filter(x => x.n > 0).map((x, i) => ({ label: escapeHtml(x.label), n: x.n, color: x.color || CHART_COLORS[i % CHART_COLORS.length] }));
          const total = segs.reduce((a, x) => a + x.n, 0);
          if (!total) return '';
          return chartCardHTML(title, right, `<div class="flex items-center gap-4"><div class="flex-shrink-0">${careerDonutSVG(segs, big != null ? big : total, small || 'total')}</div><div class="flex-1 min-w-0">${careerLegendHTML(segs)}</div></div>`);
        }
        // Horizontal bars. items: [{label, n, color?}]
        function chartBarsCardHTML(title, items, right, valueFmt){
          const list = items.filter(x => x.n > 0).slice(0, 8);
          if (!list.length) return '';
          const max = Math.max(1, ...list.map(x => x.n));
          return chartCardHTML(title, right, list.map((x, i) => careerBarRowHTML(escapeHtml(x.label), x.n, max, x.color || CHART_COLORS[i % CHART_COLORS.length], valueFmt ? valueFmt(x.n) : x.n)).join(''));
        }
        function chartCompact(v){ v = Number(v) || 0; if (v >= 1e6) return (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; if (v >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'k'; return v < 10 && v % 1 ? v.toFixed(1) : String(Math.round(v)); }
        // Totals per time slot, newest last. unitDays: 1 = per day, 7 = per week
        function chartTimeline(rows, tsFn, valFn, slots, unitDays){
          const UNIT = unitDays * 86400000, now = Date.now();
          const vals = new Array(slots).fill(0);
          rows.forEach(r => {
            const t = tsFn(r); const ts = t ? new Date(t).getTime() : 0; if (!ts) return;
            const i = slots - 1 - Math.floor((now - ts) / UNIT);
            if (i >= 0 && i < slots) vals[i] += Number(valFn(r)) || 0;
          });
          const labels = vals.map((_, k) => new Date(now - (slots - 1 - k) * UNIT).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
          return { vals, labels };
        }
        // Column chart (bar chart over time)
        function chartColumnsSVG(vals, labels, color, fmt, ariaLabel){
          const W = 300, H = 130, pl = 8, pr = 8, pt = 16, pb = 20;
          const max = Math.max(1, ...vals); const n = vals.length;
          const slot = (W - pl - pr) / n, bw = Math.min(26, slot * 0.62);
          const f = fmt || (v => String(v));
          const every = n > 8 ? Math.ceil(n / 7) : 1;
          const bars = vals.map((v, i) => {
            const h = v ? Math.max(3, (H - pt - pb) * v / max) : 0; const x = pl + i * slot + (slot - bw) / 2; const y = H - pb - h;
            return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${color}"/>${v && n <= 8 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#374151">${escapeHtml(f(v))}</text>` : ''}${i % every === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="8.5" fill="#9ca3af">${escapeHtml(labels[i])}</text>` : ''}`;
          }).join('');
          return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(ariaLabel || 'Chart')}"><line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="rgba(128,128,128,0.25)" stroke-width="1"/>${bars}</svg>`;
        }
        function chartColumnsCardHTML(title, tl, color, fmt, right){
          if (!tl.vals.some(v => v > 0)) return '';
          return chartCardHTML(title, right, chartColumnsSVG(tl.vals, tl.labels, color, fmt, title));
        }
        // Line chart with an area, for trends
        function chartLineCardHTML(title, tl, right){
          if (!tl.vals.some(v => v > 0)) return '';
          return chartCardHTML(title, right, careerTrendSVG(tl.vals, tl.labels));
        }

        // ---- Admin dashboard: charts for the poster / report tabs ----
        function adminPosterChartsHTML(tab){
          const pend = adminPosterApplications, rev = adminReviewedApplications;
          if (tab === 'applications') {
            if (adminDashboardLoading) return '';
            if (!adminHistoryLoaded && !adminHistoryLoading) setTimeout(loadAdminHistoryData, 0);
            const count = s => rev.filter(a => a.poster_status === s).length;
            const items = [{ label: 'Pending', n: pend.length, color: '#f59e0b' }];
            if (adminHistoryLoaded) items.push({ label: 'Approved', n: count('approved'), color: '#059669' }, { label: 'Declined', n: count('denied'), color: '#ef4444' }, { label: 'Frozen', n: count('frozen'), color: '#0ea5e9' }, { label: 'Blocked', n: count('blocked'), color: '#6b7280' });
            const all = pend.concat(rev);
            return chartDonutCardHTML('Poster applications', items, all.length, 'applications') +
              chartColumnsCardHTML('New applications per week', chartTimeline(all, a => a.poster_applied_at, () => 1, 8, 7), '#1e90ff', null, 'Last 8 weeks');
          }
          if (tab === 'approved' || tab === 'declined' || tab === 'frozen' || tab === 'blocked') {
            if (!adminHistoryLoaded) return '';
            const want = tab === 'declined' ? 'denied' : tab;
            const rows = rev.filter(a => a.poster_status === want);
            const color = { approved: '#059669', declined: '#ef4444', frozen: '#0ea5e9', blocked: '#6b7280' }[tab];
            const label = { approved: 'Approvals', declined: 'Declines', frozen: 'Freezes', blocked: 'Blocks' }[tab];
            return chartColumnsCardHTML(label + ' per week', chartTimeline(rows, a => a.poster_reviewed_at || a.poster_applied_at, () => 1, 8, 7), color, null, 'Last 8 weeks');
          }
          if (tab === 'reports') {
            if (adminDashboardLoading || !adminOpenReports.length) return '';
            const cat = r => { const raw = String(r.reason || '').trim(); const nl = raw.indexOf('\n'); return (nl === -1 ? raw : raw.slice(0, nl)) || 'No reason given'; };
            return chartDonutCardHTML('Open reports by reason', chartCountBy(adminOpenReports, cat), adminOpenReports.length, 'open') +
              chartColumnsCardHTML('Reports per week', chartTimeline(adminOpenReports, r => r.created_at, () => 1, 8, 7), '#f59e0b', null, 'Last 8 weeks');
          }
          if (tab === 'log') {
            if (!adminHistoryLoaded || !adminHistoryItems.length) return '';
            const dec = chartCountBy(adminHistoryItems, x => x.decision === 'listing_removed' ? 'Listing removed' : 'Dismissed', { 'Listing removed': '#ef4444', 'Dismissed': '#94a3b8' });
            return chartDonutCardHTML('How reports ended', dec, adminHistoryItems.length, 'closed') +
              chartColumnsCardHTML('Reports closed per week', chartTimeline(adminHistoryItems, x => x.when, () => 1, 8, 7), '#4f46e5', null, 'Last 8 weeks');
          }
          return '';
        }
        function careerBotStats(){
          const p = careerBotEnsure();
          const list = careerBotAppliedList();
          const sts = list.map(x => careerBotStatusOf(x.job));
          const is = (arr) => sts.filter(s => arr.includes(s)).length;
          const applied = list.length;
          const waiting = sts.filter(s => s === 'applied').length;
          const reviewing = sts.filter(s => s === 'under_review').length;
          const short = is(['shortlisted', 'interview']);
          const offers = is(['offer', 'offer_accepted']);
          const notChosen = is(['rejected']);
          const reviewedPlus = is(['under_review', 'shortlisted', 'interview', 'offer', 'offer_accepted']);
          const shortPlus = is(['shortlisted', 'interview', 'offer', 'offer_accepted']);
          const autoN = list.filter(x => x.rec.by === 'auto').length;
          const WEEKS = 6, DAY = 86400000, now = Date.now();
          const weekly = new Array(WEEKS).fill(0);
          list.forEach(x => {
            const app = jobApplication(x.job); const ts = app && (app.appliedDate || app.appliedAt) || (x.rec && x.rec.ts);
            if (!ts) return;
            const i = WEEKS - 1 - Math.floor((now - ts) / (7 * DAY));
            if (i >= 0 && i < WEEKS) weekly[i]++;
          });
          const weekLabels = weekly.map((_, i) => new Date(now - (WEEKS - 1 - i) * 7 * DAY).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
          const sections = CAREER_BOT_DOC_SLOTS.map(s => ({ s, n: careerBotDocList(s.id).length }));
          const cvOn = !!p.resumeFileName;
          const filled = sections.filter(x => x.n).length + (cvOn ? 1 : 0);
          const totalSections = sections.length + 1;
          const totalFiles = sections.reduce((a, x) => a + x.n, 0) + (cvOn ? 1 : 0);
          const left = sections.filter(x => !x.n).map(x => x.s.label);
          if (!cvOn) left.unshift('CV');
          const steps = [cvOn, careerBotDocList('openLetter').length > 0, !!(p.botContact.phone || '').trim(), careerSubscriptionActive(), applied > 0];
          const setupPct = Math.round(steps.filter(Boolean).length / steps.length * 100);
          const sub = p.subscription; let subPct = 0, subText = '';
          if (sub && sub.startedAt && sub.expiresAt) {
            subPct = Math.max(0, Math.min(100, Math.round((now - sub.startedAt) / (sub.expiresAt - sub.startedAt) * 100)));
            const d = Math.max(0, Math.ceil((sub.expiresAt - now) / DAY)); subText = `${d} day${d === 1 ? '' : 's'} left`;
          }
          const scores = list.map(x => x.rec.score).filter(v => typeof v === 'number');
          const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
          return { p, list, applied, waiting, reviewing, short, offers, notChosen, reviewedPlus, shortPlus, autoN, manualN: applied - autoN, weekly, weekLabels, filled, totalSections, totalFiles, left, setupPct, subPct, subText, avgScore, matched: (p.matches || []).length, responseRate: applied ? Math.round(reviewedPlus / applied * 100) : 0, hasSub: !!sub };
        }
        function careerAutoDashboardHTML(){
          const s = careerBotStats();
          const card = (inner) => `<div class="bg-white rounded-3xl p-4 mb-4 shadow-sm">${inner}</div>`;
          const title = (t, right) => `<div class="flex items-center justify-between" style="margin-bottom:10px;"><div class="aa-h3">${t}</div>${right ? `<div class="text-xs text-gray-400">${right}</div>` : ''}</div>`;
          const tile = (n, label, color) => `<div class="rounded-2xl text-center" style="background:rgba(10,37,64,0.05);padding:12px 4px;"><div class="text-xl font-bold" style="color:${color};">${n}</div><div class="text-xs text-gray-500" style="margin-top:2px;">${label}</div></div>`;
          const tiles = `<div class="grid grid-cols-4 gap-2 mb-4">${tile(s.matched, 'Matched', '#64748b')}${tile(s.applied, 'Applied', '#1e90ff')}${tile(s.shortPlus, 'Shortlisted', '#4f46e5')}${tile(s.offers, 'Offers', '#059669')}</div>`;
          const top = Math.max(1, s.matched, s.applied);
          const progress = card(`
            ${title('Your progress', `<span class="font-bold" style="color:${NAVY};">${s.setupPct}% set up</span>`)}
            ${careerBarRowHTML('Profile setup (CV, letter, phone, plan, first application)', s.setupPct, 100, `linear-gradient(90deg, ${NAVY}, ${ROYAL})`, s.setupPct + '%')}
            ${s.hasSub ? careerBarRowHTML('Plan time used', s.subPct, 100, '#1e90ff', s.subText) : ''}
            <div class="text-xs font-semibold text-gray-600" style="margin:16px 0 4px;">Application funnel</div>
            ${careerBarRowHTML('Matched', s.matched, top, '#94a3b8')}
            ${careerBarRowHTML('Applied', s.applied, top, '#1e90ff')}
            ${careerBarRowHTML('Under review +', s.reviewedPlus, top, '#b45309')}
            ${careerBarRowHTML('Shortlisted / interview +', s.shortPlus, top, '#4f46e5')}
            ${careerBarRowHTML('Offers', s.offers, top, '#059669')}`);
          const funnel = '';
          const trendTotal = s.weekly.reduce((a, b) => a + b, 0);
          const trend = card(`
            ${title('Applications sent', `Last 6 weeks${trendTotal ? ', ' + trendTotal : ''}`)}
            ${careerTrendSVG(s.weekly, s.weekLabels)}`);
          const statusSegs = [
            { label: 'Waiting', n: s.waiting, color: '#94a3b8' }, { label: 'Under review', n: s.reviewing, color: '#b45309' },
            { label: 'Shortlisted / interview', n: s.short, color: '#4f46e5' }, { label: 'Offers', n: s.offers, color: '#059669' },
            { label: 'Not chosen', n: s.notChosen, color: '#ef4444' },
          ];
          const statusCard = card(`
            ${title('Where your applications stand', s.applied ? `${s.responseRate}% heard back` : '')}
            <div class="flex items-center gap-4"><div class="flex-shrink-0">${careerDonutSVG(statusSegs, s.applied, 'applied')}</div><div class="flex-1 min-w-0">${s.applied ? careerLegendHTML(statusSegs) : '<div class="text-xs text-gray-400">Nothing sent yet. Your breakdown shows up here as soon as Stittch Bot applies.</div>'}</div></div>`);
          const bySegs = [{ label: 'Stittch Bot on its own', n: s.autoN, color: '#1e90ff' }, { label: 'You chose', n: s.manualN, color: '#a5b4fc' }];
          const docSegs = [{ label: 'Uploaded', n: s.filled, color: '#059669' }, { label: 'Left to add', n: s.totalSections - s.filled, color: '#cbd5e1' }];
          const pair = `
            <div class="grid grid-cols-2 gap-3 mb-4">
              <div class="bg-white rounded-3xl p-3 shadow-sm"><div class="font-semibold text-xs text-gray-800 text-center" style="margin-bottom:6px;">Applied by</div><div class="flex justify-center">${careerDonutSVG(bySegs, s.applied, 'total')}</div><div style="margin-top:6px;">${careerLegendHTML(bySegs)}</div></div>
              <div class="bg-white rounded-3xl p-3 shadow-sm"><div class="font-semibold text-xs text-gray-800 text-center" style="margin-bottom:6px;">Documents</div><div class="flex justify-center">${careerDonutSVG(docSegs, s.filled + '/' + s.totalSections, 'sections')}</div><div style="margin-top:6px;">${careerLegendHTML(docSegs)}</div></div>
            </div>`;
          const docsNote = s.left.length ? `<div class="text-xs text-gray-400 px-1 mb-4" style="margin-top:-4px;">${s.totalFiles} file${s.totalFiles === 1 ? '' : 's'} uploaded. Still to add: ${escapeHtml(s.left.slice(0, 4).join(', '))}${s.left.length > 4 ? ` and ${s.left.length - 4} more` : ''}. <button onclick="openCareerDocumentsPage()" class="font-semibold" style="color:${NAVY};">Open Documents</button></div>` : `<div class="text-xs text-gray-400 px-1 mb-4" style="margin-top:-4px;">${s.totalFiles} files uploaded. Every section is filled.</div>`;
          const score = s.avgScore !== null ? card(`${title('Match quality')}${careerBarRowHTML('Average match of the posts Stittch Bot chose', s.avgScore, 100, s.avgScore < 50 ? '#f59e0b' : '#059669', s.avgScore + '%')}`) : '';
          const tile2 = (n, label) => `<div class="rounded-2xl text-center" style="background:rgba(10,37,64,0.05);padding:12px 4px;"><div class="text-lg font-bold" style="color:${NAVY};">${n}</div><div class="text-xs text-gray-500" style="margin-top:2px;">${label}</div></div>`;
          const thisWeek = s.weekly[s.weekly.length - 1] || 0;
          const tiles2 = `<div class="text-xs text-gray-400 text-center mb-4" style="margin-top:-4px;">This week ${thisWeek} &middot; Heard back ${s.applied ? s.responseRate + '%' : '-'} &middot; Avg match ${s.avgScore !== null ? s.avgScore + '%' : '-'} &middot; Documents ${s.filled}/${s.totalSections}</div>`;
          const todo = [];
          if (!s.p.resumeFileName) todo.push(['Attach your CV', 'openCareerDocumentsPage()']);
          if (!careerBotDocList('openLetter').length) todo.push(['Add an open application letter', 'openCareerDocumentsPage()']);
          if (!careerBotDocList('degree').length) todo.push(['Add your degree or diploma', 'openCareerDocumentsPage()']);
          if (!careerBotDocList('reference').length) todo.push(['Add a reference letter', 'openCareerDocumentsPage()']);
          if (!s.applied) todo.push(['Review your preferences before the first application', 'openCareerPreferencesPage()']);
          const stepRow = (t, i, hidden) => `<button onclick="${t[1]}" ${hidden ? 'data-more-step="1" style="display:none;padding:12px 0;border-top:1px solid rgba(128,128,128,0.15);"' : `style="padding:12px 0;${i ? 'border-top:1px solid rgba(128,128,128,0.15);' : ''}"`} class="w-full flex items-center justify-between text-left text-sm text-gray-700"><span>${t[0]}</span>${RowArrow('w-4 h-4 text-gray-400')}</button>`;
          const moreN = Math.min(todo.length, 4) - 1;
          const nextSteps = todo.length ? card(`
            ${title(moreN > 0 ? 'Next step' : 'Next steps')}
            ${stepRow(todo[0], 0, false)}
            ${todo.slice(1, 4).map((t, i) => stepRow(t, i + 1, true)).join('')}
            ${moreN > 0 ? `<button type="button" onclick="(function(b){var c=b.parentElement;c.querySelectorAll('[data-more-step]').forEach(function(e){e.style.display='flex';});b.style.display='none';})(this)" class="text-sm font-semibold" style="color:#1e90ff;padding-top:12px;border-top:1px solid rgba(128,128,128,0.15);display:block;width:100%;text-align:left;">${moreN} more step${moreN === 1 ? '' : 's'}</button>` : ''}`) : '';
          return `
            ${tiles}
            ${tiles2}
            ${nextSteps}
            ${careerBotPendingHTML()}
            ${progress}${funnel}${trend}${statusCard}${pair}${docsNote}${score}
            ${careerAutoApplyInsightsHTML(true)}
            ${careerAutoApplyListHTML()}
            ${careerBotUpdatesCardHTML()}`;
        }
        function careerAutoApplyHTML(){
          const p = careerBotEnsure();
          const on = !!(p && p.autoApply);
          const active = careerSubscriptionActive();
          const prefs = careerBotPrefs();
          const hasDocs = careerHasBotDocs();
          const onText = prefs.mode === 'review' ? 'On. Stittch Bot asks you before each application, and shows why.' : 'On. Stittch Bot applies as soon as it spots a match.';
          const toggle = `
            <div class="flat-post bg-white rounded-3xl p-4 mb-5 shadow-sm">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" style="background:transparent;color:#6b7280;">${Icon('bot','w-5 h-5')}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-gray-800">Auto apply to my matches</div>
                  <div class="text-xs text-gray-400">${on ? onText : 'Off. You choose which matches to apply to.'}</div>
                </div>
                ${careerSwitchHTML(on, 'toggleCareerAutoApply()')}
              </div>
              ${on ? `<div class="text-xs text-gray-400" style="margin-top:10px;">Stittch Bot sends your CV, open application letter and any documents a post asks for. Matches missing a required document are skipped until you add it in Documents. <button onclick="openCareerPreferencesPage()" class="font-semibold" style="color:${NAVY};">Change preferences</button></div>` : ''}
              ${!active ? `<div class="text-xs font-semibold" style="margin-top:10px;color:#ef4444;">Your subscription has ended, so auto apply is paused.</div>` : ''}
            </div>`;
          const body = hasDocs ? careerAutoDashboardHTML() : `
            <div class="bg-white rounded-3xl p-4 mb-5 shadow-sm">
              <div class="text-sm font-semibold text-gray-800" style="margin-bottom:4px;">Add your first document</div>
              <div class="text-xs text-gray-500">Upload your open application letter or any document below. Once the first one is in, your documents move to the Documents page in the menu and this page becomes your dashboard: progress, funnel, applications sent and your tracker.</div>
              <div class="text-xs text-gray-500" style="margin-top:10px;">You can add: ${CAREER_BOT_DOC_SLOTS.map(x => x.label.toLowerCase()).join(', ')}. Each section takes several files.</div>
            </div>
            ${careerBotDocsCardHTML()}`;
          return `
            <div class="flex-1 overflow-y-auto aa-flow" style="padding-bottom:30px;">
              ${careerAutoApplyHeaderHTML()}
              <div class="px-5" style="padding-top:20px;">${toggle}${body}</div>
            </div>`;
        }

        // ---- Documents page ----
        function careerDocumentsHTML(){
          const p = careerBotEnsure();
          const input = `<input type="file" id="career-profile-resume-input" accept=".pdf,.doc,.docx" class="hidden" onchange="handleCareerProfileResumeReplace(event)">`;
          const pick = "document.getElementById('career-profile-resume-input').click()";
          const nDocs = (typeof CAREER_BOT_DOC_SLOTS !== 'undefined') ? CAREER_BOT_DOC_SLOTS.reduce((n, sl) => n + careerBotDocList(sl.id).length, 0) : 0;
          const nApps = allJobs().filter(j => isJobApplied(j) && j.type !== 'Course').length;
          const cv = `${input}<div class="cxq-card op-card" style="margin-top:6px;"><div class="top"><span class="tx"><b>Your CV</b><small>${p && p.resumeFileName ? escapeHtml(p.resumeFileName) : 'No CV attached yet'}</small></span></div>
              <div class="row"><div class="cell"><b>${nApps}</b><span>${nApps === 1 ? 'Application' : 'Applications'}</span></div><div class="cell"><b>${nDocs}</b><span>${nDocs === 1 ? 'Document' : 'Documents'}</span></div><div class="cell"><b>${p && p.resumeFileName ? 'Ready' : 'Missing'}</b><span>Status</span></div></div>
              <div class="op-acts">${p && p.resumeFileName ? `<button class="act" onclick="careerViewResume()">View</button><button class="act" onclick="${pick}">Replace</button>` : `<button class="act" onclick="${pick}">Attach CV</button>`}</div></div>`;
          return `
            <div class="flex-1 overflow-y-auto aa-flow" style="padding-bottom:30px;">
              ${careerSubPageHeaderHTML('Documents')}
              <div class="px-5 op-pg" style="padding-top:8px;">
                <div class="op-sub" style="margin-bottom:4px;">Files used when you apply.</div>
                ${cv}
                ${careerBotDocsCardHTML()}
              </div>
            </div>`;
        }

        // ---- Notifications page ----
        function careerNotificationsHTML(){
          const p = careerBotEnsure(); const n = careerBotNotifPrefs();
          const rows = [
            ['applications', 'Application updates', 'Sent applications and every status change, interview and offer.'],
            ['matches', 'Matches and deadlines', 'New matches and posts that close soon.'],
            ['approvals', 'Needs your OK', 'When Stittch Bot is waiting for you to approve an application.'],
            ['subscription', 'Plan reminders', 'Before your Stittch Bot plan ends.'],
          ];
          const channel = (p && p.contactMethod === 'email') ? 'by email' : 'in the app';
          const log = (p && p.botLog || []).slice(0, 30);
          return `
            <div class="flex-1 overflow-y-auto aa-flow" style="padding-bottom:30px;">
              ${careerSubPageHeaderHTML('Notifications')}
              <div class="px-5" style="padding-top:20px;">
                <div class="bg-white rounded-3xl p-4 mb-5 shadow-sm">
                  <div class="text-xs font-bold uppercase tracking-wide text-gray-400" style="margin-bottom:2px;">What to tell me about</div>
                  <div class="text-xs text-gray-400" style="margin-bottom:6px;">Updates arrive ${channel}.</div>
                  ${rows.map((r, i) => `
                    <div class="flex items-center gap-3" style="padding:12px 0;${i ? 'border-top:1px solid rgba(128,128,128,0.15);' : ''}">
                      <div class="flex-1 min-w-0"><div class="text-sm font-semibold text-gray-800">${r[1]}</div><div class="text-xs text-gray-400">${r[2]}</div></div>
                      ${careerSwitchHTML(n[r[0]] !== false, `toggleCareerBotNotif('${r[0]}')`)}
                    </div>`).join('')}
                </div>
                <div class="text-xs font-bold uppercase tracking-wide text-gray-400 px-1" style="margin-bottom:6px;">Recent from Stittch Bot</div>
                ${log.length ? log.map(l => `
                  <div class="flex items-start gap-3 bg-white rounded-2xl shadow-sm" style="padding:12px;margin-bottom:8px;">
                    <div class="flex-1 min-w-0"><div class="text-sm text-gray-700">${escapeHtml(l.text)}</div><div class="text-xs text-gray-400" style="margin-top:2px;">${escapeHtml(careerPlanDateLabel(l.ts))}</div></div>
                  </div>`).join('') : `<div class="text-center text-gray-500 text-sm" style="padding:28px 16px;">Nothing yet. Updates from Stittch Bot will show up here.</div>`}
              </div>
            </div>`;
        }

        // ---- Preferences page ----
        // Same white, shadowed chip as the onboarding "What brings you here?" and sign-up pills
        // (.auth-intent-chip in styles.css). Selected = blue outline.
        function careerPrefChipsHTML(key, options, current){
          return `<div class="auth-intent-row">${options.map(o => {
            const sel = current === o.v; const val = typeof o.v === 'number' ? o.v : `'${o.v}'`;
            return `<button type="button" aria-pressed="${sel}" onclick="setCareerBotPref('${key}',${val})" class="auth-intent-chip ${sel ? 'on' : ''}"><span>${o.l}</span></button>`;
          }).join('')}</div>`;
        }
        // The two big "Ask me first / Go ahead on its own" cards: tick circle, blue border and a
        // light blue fill when picked
        function careerPrefChoiceHTML(key, options, current){
          return options.map((o, i) => {
            const sel = current === o.v;
            return `<button onclick="setCareerBotPref('${key}','${o.v}')" class="w-full text-left flex items-start gap-3" style="padding:14px 0;${i ? 'border-top:1px solid rgba(128,128,128,0.15);' : ''}">
              <span class="flex-shrink-0" style="width:20px;height:20px;margin-top:1px;border-radius:9999px;${sel ? 'background:#1e90ff;box-shadow:inset 0 0 0 5px #1e90ff,inset 0 0 0 8px #fff;' : 'border:2px solid #d1d5db;'}"></span>
              <span class="flex-1 min-w-0"><span class="block text-sm font-semibold text-gray-800">${o.l}</span><span class="block text-xs text-gray-500" style="margin-top:2px;">${o.d}</span></span>
            </button>`;
          }).join('');
        }
        function careerPreferencesHTML(){
          const pr = careerBotPrefs();
          const sec = (t, sub, inner, plain) => `<div style="margin-bottom:22px;"><div style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;font-size:16px;color:#1f2937;">${t}</div>${sub ? `<div class="text-xs text-gray-400" style="margin:2px 0 10px;">${sub}</div>` : '<div style="height:10px;"></div>'}${plain ? inner : `<div class="pref-card bg-white rounded-3xl shadow-sm" style="padding:2px 16px 16px;">${inner}</div>`}</div>`;
          const sub2 = (t) => `<div class="text-[11px] font-bold uppercase tracking-wide text-gray-400" style="margin:16px 0 8px;">${t}</div>`;
          return `
            <div class="flex-1 overflow-y-auto aa-flow" style="padding-bottom:30px;">
              ${careerSubPageHeaderHTML('Preferences')}
              <div class="px-5" style="padding-top:20px;">
                ${sec('How should Stittch Bot act for you?', '', careerPrefChoiceHTML('mode', [
                  { v: 'review', l: 'Ask me first', d: 'Nothing is sent until you approve.' },
                  { v: 'auto', l: 'Go ahead on its own', d: 'Acts itself and tells you after.' },
                ], pr.mode))}
                ${sec('How it submits your documents', '', `
                  ${sub2('Open application letter')}
                  ${careerPrefChipsHTML('letter', [{ v: 'always', l: 'Always attach' }, { v: 'asked', l: 'Only when a post asks' }], pr.letter)}
                  ${sub2('Extra documents')}
                  ${careerPrefChipsHTML('extras', [{ v: 'all', l: 'Attach all' }, { v: 'asked', l: 'Only what a post asks for' }], pr.extras)}
                  ${sub2('Cover note')}
                  ${careerPrefChipsHTML('coverNote', [{ v: 'fresh', l: 'Write a new one per post' }, { v: 'letter', l: 'Use my open letter' }], pr.coverNote)}
                  ${sub2('Tone')}
                  ${careerPrefChipsHTML('tone', [{ v: 'professional', l: 'Professional' }, { v: 'friendly', l: 'Friendly' }, { v: 'concise', l: 'Short and direct' }], pr.tone)}
                `)}
                ${sec('Which posts it applies to', '', `
                  ${sub2('Minimum match')}
                  ${careerPrefChipsHTML('minScore', [{ v: 40, l: '40%+' }, { v: 60, l: '60%+' }, { v: 70, l: '70%+' }, { v: 80, l: '80%+' }], pr.minScore)}
                  ${sub2('Most applications per day')}
                  ${careerPrefChipsHTML('dailyLimit', [{ v: 5, l: '5' }, { v: 10, l: '10' }, { v: 20, l: '20' }, { v: 0, l: 'No limit' }], pr.dailyLimit)}
                `)}
                ${sec('Anything else it should know?', 'Optional. Stittch Bot keeps this in mind when it writes for you.', `<textarea rows="4" maxlength="600" oninput="setCareerBotPrefNotes(this.value)" placeholder="e.g. I only want remote roles. Never mention my current employer." class="w-full bg-white text-sm rounded-3xl shadow-sm px-4 py-3" style="outline:none;resize:vertical;">${escapeHtml(pr.notes || '')}</textarea>`, true)}
              </div>
            </div>`;
        }

        // ---- Waiting for your OK (review mode) ----
        function careerBotReasonFor(job, p){
          const m = (p.matches || []).find(x => x.id === job.id) || {};
          const pr = careerBotPrefs();
          const why = [];
          if (typeof m.score === 'number') why.push(`${m.score}% match to your profile`);
          if (m.reason) why.push(String(m.reason).replace(/[.\s]+$/, ''));
          why.push('Every document it asks for is ready');
          const sends = ['your CV'];
          if (careerBotDocList('openLetter').length) sends.push('your open letter');
          const extra = CAREER_BOT_DOC_SLOTS.filter(sl => sl.extra).reduce((a, sl) => a + careerBotDocList(sl.id).length, 0);
          const more = ['degree', 'writingSample'].reduce((a, id) => a + careerBotDocList(id).length, 0);
          if ((extra + more) && pr.extras === 'all') sends.push(`${extra + more} extra document${(extra + more) === 1 ? '' : 's'}`);
          return { why: why.join('. ') + '.', sends: sends.join(', ') + (pr.coverNote === 'letter' ? '' : ' and a new cover note') };
        }
        function careerBotPendingHTML(){
          const p = careerBotEnsure(); if (!p) return '';
          const list = (p.botPending || []).map(x => ({ x, job: findJob(x.jobId) })).filter(y => y.job && !isJobApplied(y.job));
          if (!list.length) return '';
          return `
            <div class="bg-white rounded-3xl shadow-sm mb-4" style="padding:16px;">
              <div class="flex items-center justify-between">
                <div style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;font-size:15px;color:#1f2937;">Waiting for your OK (${list.length})</div>
                ${list.length > 1 ? `<button onclick="careerBotApproveAll()" class="text-xs" style="color:#1e90ff;">Approve all</button>` : ''}
              </div>
              ${list.map(({ x, job }, i) => { const r = careerBotReasonFor(job, p); return `
                <div style="padding:14px 0 16px;margin-top:${i ? 0 : 10}px;border-top:1px solid rgba(128,128,128,0.15);">
                  <div class="text-sm font-semibold text-gray-800">${escapeHtml(job.title)}</div>
                  <div class="text-xs text-gray-400">${escapeHtml(stitchOrgName(job.org || job.sub || ''))}</div>
                  <div class="text-xs text-gray-500" style="margin-top:6px;">${escapeHtml(r.why.charAt(0).toUpperCase() + r.why.slice(1))}</div>
                  <div class="text-xs text-gray-500" style="margin-top:2px;">Sends: ${escapeHtml(r.sends.charAt(0).toUpperCase() + r.sends.slice(1))}.</div>
                  <div class="flex gap-2" style="margin-top:12px;">
                    <button ${careerBotBusy ? 'disabled' : ''} onclick="careerBotApprove('${job.id}')" class="flex-1 text-sm rounded-full text-white jb-pill" style="background:#1e90ff;padding:10px;font-weight:600;${careerBotBusy ? 'opacity:.6;' : ''}">Approve</button>
                    <button onclick="careerBotDecline('${job.id}')" class="flex-1 text-sm rounded-full jb-pill" style="background:#eceef1;color:#4b5563;padding:10px;font-weight:500;">Skip</button>
                  </div>
                </div>`; }).join('')}
            </div>`;
        }
        async function careerBotApprove(jobId){
          const p = careerBotEnsure(); if (!p || careerBotBusy) return;
          p.botPending = (p.botPending || []).filter(x => x.jobId !== jobId);
          careerBotBusy = true; rerenderCareerMatches(true);
          const why = await careerBotApplyOne(jobId, 'auto');
          careerBotBusy = false; rerenderCareerMatches(true);
          if (why) openAppAlertModal(why, 'Stittch Bot could not apply');
        }
        async function careerBotApproveAll(){
          const p = careerBotEnsure(); if (!p || careerBotBusy) return;
          const ids = (p.botPending || []).map(x => x.jobId);
          p.botPending = [];
          careerBotBusy = true; rerenderCareerMatches(true);
          for (const id of ids) { const why = await careerBotApplyOne(id, 'auto'); if (why === 'Your Stittch Bot subscription has ended.') break; }
          careerBotBusy = false; saveCareerStartProfile(); rerenderCareerMatches(true);
        }
        function careerBotDecline(jobId){
          const p = careerBotEnsure(); if (!p) return;
          p.botPending = (p.botPending || []).filter(x => x.jobId !== jobId);
          saveCareerStartProfile(); rerenderCareerMatches(true);
        }

        // ---- Cancel subscription: why did you cancel? ----
        const CAREER_CANCEL_GROUPS = [
          { title: 'Price', items: [
            { id: 'price', label: 'The price is too high', ask: 'What would a fair price look like for you?' },
            { id: 'subscribing', label: "I don't like subscribing", ask: 'What would you prefer instead of a subscription?' } ] },
          { title: 'Results', items: [
            { id: 'few_matches', label: 'Not enough matches', ask: 'What kind of opportunities were you hoping to see?' },
            { id: 'irrelevant', label: "Matches weren't relevant", ask: 'What was off about the matches you got?' },
            { id: 'no_response', label: "Applications didn't get responses", ask: 'Tell us what happened after Stittch Bot applied.' } ] },
          { title: 'Using Stittch Bot', items: [
            { id: 'control', label: "It didn't act the way I wanted", ask: 'What should Stittch Bot have done differently?' },
            { id: 'setup', label: 'Setup was confusing or slow', ask: 'Which part was hard to figure out?' },
            { id: 'broken', label: "Something wasn't working", ask: 'What went wrong? The more detail, the better.' } ] },
          { title: 'Life', items: [
            { id: 'found', label: 'I found a job or place', ask: 'Congratulations! Where did you find it? (Optional)' },
            { id: 'not_needed', label: "I don't need it right now", ask: 'Anything that would bring you back later? (Optional)' } ] },
          { title: 'Something else', items: [ { id: 'other', label: 'Something else', ask: 'Tell us in your own words.' } ] },
        ];
        let careerCancelDraft = { id: '', label: '', ask: '', text: '' };
        function careerCancelFind(id){ let f = null; CAREER_CANCEL_GROUPS.forEach(g => g.items.forEach(i => { if (i.id === id) f = i; })); return f; }
        function openCareerCancelReason(){
          careerCancelDraft = { id: '', label: '', ask: '', text: '' };
          openOverlayFrom('careerSubscription', 'careerCancelReason');
        }
        function careerCancelReasonHTML(){
          return `
            <div class="flex-1 overflow-y-auto aa-flow" style="padding-bottom:30px;">
              ${overlayHeader('Why did you cancel?', '20px', 'careerCancelSkip()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Why did you cancel?']] })}
              <div class="px-5" style="padding-top:18px;">
                <div class="text-sm text-gray-500 text-center" style="margin-bottom:18px;">We're sorry to see you go. Pick the closest reason. It takes a few seconds and helps us improve.</div>
                ${CAREER_CANCEL_GROUPS.map(g => `
                  <div class="text-xs font-bold uppercase tracking-wide text-gray-400 px-1" style="margin:16px 0 8px;">${g.title}</div>
                  ${g.items.map((i, ix) => `<button onclick="careerCancelPick('${i.id}')" class="w-full flex items-center justify-between text-left font-semibold text-sm" style="background:transparent;color:#374151;padding:1rem 0.25rem;${ix ? '' : 'border-top:1px solid rgba(128,128,128,0.18);'}border-bottom:1px solid rgba(128,128,128,0.18);"><span>${i.label}</span>${RowArrow('w-4 h-4 text-gray-400')}</button>`).join('')}`).join('')}
                <button onclick="careerCancelSkip()" class="w-full text-sm font-semibold text-gray-400 py-4">Skip</button>
              </div>
            </div>`;
        }
        function careerCancelPick(id){
          const it = careerCancelFind(id); if (!it) return;
          careerCancelDraft = { id: it.id, label: it.label, ask: it.ask, text: '' };
          openOverlayFrom('careerCancelReason', 'careerCancelDetail');
        }
        // Saves the reason so admins can read it in Admin Dashboard > Cancellations
        async function careerSendCancelReason(reasonId, label, text){
          try {
            const sb = getSupabaseClient(); if (!sb) return;
            const { data } = await sb.auth.getUser();
            const uid = data && data.user && data.user.id; if (!uid) return;
            const sub = (careerStartProfile && careerStartProfile.subscription) || {};
            await sb.from('career_cancel_reasons').insert({
              user_id: uid, reason_id: String(reasonId || 'skipped').slice(0, 40), reason_label: String(label || '').slice(0, 120),
              detail: String(text || '').trim().slice(0, 1000), plan: sub.plan ? String(sub.plan).slice(0, 40) : null,
              expires_at: sub.expiresAt ? new Date(sub.expiresAt).toISOString() : null,
            });
          } catch (e) {}
        }
        function careerCancelSkip(){ careerSendCancelReason('skipped', '', ''); openOverlayFrom('careerMatches', 'careerSubscription'); }
        function careerCancelDetailHTML(){
          const d = careerCancelDraft;
          return `
            <div class="flex-1 overflow-y-auto" style="padding-bottom:20px;">
              ${overlayHeader('Tell us more', '20px', 'overlayGoBack()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Tell us more']] })}
              <div class="px-5" style="padding-top:18px;">
                <div class="text-xs font-semibold text-gray-400" style="margin-bottom:10px;">${escapeHtml(d.label)}</div>
                <div class="text-base font-semibold text-gray-800" style="margin-bottom:10px;">${escapeHtml(d.ask)}</div>
                <textarea id="career-cancel-text" rows="7" maxlength="1000" oninput="careerCancelDraft.text=this.value" placeholder="Type here…" class="w-full bg-gray-100 flow-outline text-sm rounded-2xl px-4 py-3" style="outline:none;resize:none;">${escapeHtml(d.text)}</textarea>
              </div>
            </div>
            <div class="flex-shrink-0 w-full px-5" style="padding-top:10px;padding-bottom:max(18px, env(safe-area-inset-bottom));">
              <button onclick="careerCancelSubmit()" class="pill-cta w-full inline-flex items-center justify-center text-white font-semibold text-center rounded-full text-sm" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);box-shadow:none;padding:0.85rem 1.1rem;">Submit</button>
            </div>`;
        }
        function careerCancelSubmit(){
          const d = careerCancelDraft; const p = careerStartProfile;
          if (p && p.subscription) {
            p.subscription.cancelReason = { id: d.id, label: d.label, text: String(d.text || '').trim().slice(0, 1000), ts: Date.now() };
            saveCareerStartProfile();
          }
          careerSendCancelReason(d.id, d.label, d.text);
          try { if (window.posthog && typeof window.posthog.capture === 'function') window.posthog.capture('career_subscription_cancel_reason', { reason: d.id, text: String(d.text || '').slice(0, 500) }); } catch (e) {}
          openOverlayFrom('careerMatches', 'careerSubscription');
          openAppAlertModal('Thanks for telling us. Stittch Bot keeps working until your plan ends.', 'Feedback sent');
        }

        function toggleCareerAutoApply(){
          const p = careerBotEnsure(); if (!p) return;
          if (!p.autoApply && !careerSubscriptionActive()) { openAppAlertModal('Renew your subscription to switch on auto apply.'); return; }
          if (!p.autoApply) {
            const phone = normalizeIntlPhone(p.botContact.phone || p.phone);
            if (!phone.ok) { openAppAlertModal('Add your phone number with its country code first, so Stittch Bot has a way to reach you on applications.'); return; }
            if (!p.resumeFileName) { openAppAlertModal('Attach your CV first.'); return; }
            p.autoApply = true;
            saveCareerStartProfile();
            rerenderCareerMatches();
            careerBotAutoApplyRun();
            return;
          }
          p.autoApply = false;
          saveCareerStartProfile();
          rerenderCareerMatches();
        }


        // ---- Auto apply: everything Stittch Bot sent, with outcomes and a short read on how it is
        // going ----
        function careerBotAppliedList(){
          const p = careerBotEnsure(); if (!p) return [];
          const rec = Object.assign({}, p.botApplied || {});
          // Applications sent before this was recorded still show up through Stittch Bot's update log
          (p.botLog || []).forEach(l => { if (l.jobId && /^Applied to /.test(l.text) && !rec[l.jobId]) rec[l.jobId] = { ts: l.ts, by: 'manual', score: null }; });
          return Object.keys(rec).map(id => ({ id, job: findJob(id), rec: rec[id] }))
            .filter(x => x.job && isJobApplied(x.job))
            .sort((a, b) => (b.rec.ts || 0) - (a.rec.ts || 0));
        }
        function careerBotStatusOf(job){ return (jobApplication(job) || {}).status || 'applied'; }
        function careerBotAgoLabel(ts){
          if (!ts) return 'not yet';
          const m = Math.floor((Date.now() - ts) / 60000);
          if (m < 1) return 'just now';
          if (m < 60) return `${m} min ago`;
          const h = Math.floor(m / 60);
          if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
          const d = Math.floor(h / 24);
          return `${d} day${d === 1 ? '' : 's'} ago`;
        }
        function careerAutoApplyInsightsHTML(readoutOnly){
          const p = careerBotEnsure(); if (!p) return '';
          const list = careerBotAppliedList();
          const sts = list.map(x => careerBotStatusOf(x.job));
          const n = list.length;
          const autoN = list.filter(x => x.rec.by === 'auto').length;
          const reviewed = sts.filter(st => ['under_review','shortlisted','interview','offer','offer_accepted','rejected'].includes(st)).length;
          const short = sts.filter(st => ['shortlisted','interview','offer','offer_accepted'].includes(st)).length;
          const offers = sts.filter(st => ['offer','offer_accepted'].includes(st)).length;
          const notChosen = sts.filter(st => st === 'rejected').length;
          // What Stittch Bot has not applied to, and why.
          const botIds = new Set(list.map(x => x.id));
          let ready = 0, outside = 0, byYou = 0; const missing = {};
          (p.matches || []).forEach(m => {
            const jb = findJob(m.id); if (!jb || jb.type === 'Course') return;
            if (isJobApplied(jb)) { if (!botIds.has(jb.id)) byYou++; return; }
            if (jb.applyMethod === 'website' && jb.website) { outside++; return; }
            const miss = careerBotMissingFor(jb);
            if (miss.length) miss.forEach(l => { missing[l] = (missing[l] || 0) + 1; }); else ready++;
          });
          const topMissing = Object.keys(missing).sort((a, b) => missing[b] - missing[a])[0];
          const skippedForDocs = Object.keys(missing).length ? (p.matches || []).filter(m => { const jb = findJob(m.id); return jb && jb.type !== 'Course' && !isJobApplied(jb) && !(jb.applyMethod === 'website' && jb.website) && careerBotMissingFor(jb).length; }).length : 0;
          const scores = list.map(x => x.rec.score).filter(v => typeof v === 'number');
          const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
          const quiet = list.filter(x => careerBotStatusOf(x.job) === 'applied' && (Date.now() - (x.rec.ts || Date.now())) > 7 * 86400000).length;
          const plural = (k, one, many) => `${k} ${k === 1 ? one : many}`;
          const notes = [];
          if (!n) {
            notes.push(p.autoApply ? 'Auto apply is on, but Stittch Bot has not sent anything yet. It applies as soon as a match has every document it asks for.' : 'Stittch Bot has not applied for you yet. Switch on auto apply, or tap Apply with Stittch Bot on a match.');
          } else {
            notes.push(`Stittch Bot has sent ${plural(n, 'application', 'applications')}${autoN ? `, ${autoN} on its own` : ''}. ${reviewed ? `${plural(reviewed, 'has', 'have')} been looked at by the poster (${Math.round(reviewed / n * 100)}%).` : 'None has been reviewed yet, which is normal in the first days.'}`);
            if (avgScore !== null) notes.push(`The posts it chose average a ${avgScore}% match to your profile${avgScore < 50 ? ', which is on the low side. Tightening what you are looking for will sharpen its choices.' : '. Its choices are staying close to what you asked for.'}`);
            if (offers) notes.push(`You have ${plural(offers, 'offer', 'offers')}. Open it and respond before the poster moves on.`);
            else if (short) notes.push(`${plural(short, 'application is', 'applications are')} shortlisted or further along. Keep your phone and email close.`);
            if (quiet) notes.push(`${plural(quiet, 'application has', 'applications have')} had no response for over a week. Open them to check, or follow up with the poster directly.`);
            if (notChosen) notes.push(`${plural(notChosen, 'application was', 'applications were')} not successful. That is part of the process, and the rest are still in play.`);
          }
          if (skippedForDocs && topMissing) notes.push(`${plural(skippedForDocs, 'match was', 'matches were')} skipped because they ask for documents you have not added. Your ${topMissing.toLowerCase()} would unlock the most.`);
          if (outside) notes.push(`${plural(outside, 'match applies', 'matches apply')} on outside websites. Stittch Bot stays inside Stittch, so those are yours to do.`);
          if (byYou) notes.push(`You applied to ${plural(byYou, 'match', 'matches')} yourself.`);
          const bar = (label, v, max, color) => `
            <div style="margin-bottom:10px;">
              <div class="flex items-center justify-between text-xs" style="margin-bottom:4px;"><span class="text-gray-600">${label}</span><span class="font-bold text-gray-800">${v}</span></div>
              <div style="height:8px;border-radius:9999px;background:rgba(128,128,128,0.18);overflow:hidden;"><div style="height:100%;width:${max ? Math.round(v / max * 100) : 0}%;min-width:${v ? 6 : 0}px;border-radius:9999px;background:${color};transition:width .4s ease;"></div></div>
            </div>`;
          const top = Math.max(1, n);
          return `
            <div class="px-1 mb-5">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">How Stittch Bot is doing</div>
              ${(n && !readoutOnly) ? `
                ${careerAnalyticsGraphHTML(list.map(x => x.job))}
                <div style="margin-top:14px;">
                  ${bar('Sent', n, top, '#1e90ff')}
                  ${bar('Reviewed', reviewed, top, '#b45309')}
                  ${bar('Shortlisted or further', short, top, '#4f46e5')}
                  ${bar('Offers', offers, top, '#059669')}
                </div>` : ''}
              ${(ready || skippedForDocs || outside) ? `
                <div class="flex flex-wrap gap-2" style="margin:4px 0 12px;">
                  ${ready ? `<span class="text-xs font-semibold px-3 py-1 rounded-full jb-pill" style="background:rgba(10,37,64,0.08);color:${NAVY};">${ready} ready to apply</span>` : ''}
                  ${skippedForDocs ? `<span class="text-xs font-semibold px-3 py-1 rounded-full jb-pill" style="background:#f3f4f6;color:#4b5563;">${skippedForDocs} need documents</span>` : ''}
                  ${outside ? `<span class="text-xs font-semibold px-3 py-1 rounded-full jb-pill" style="background:rgba(128,128,128,0.15);color:#6b7280;">${outside} on outside sites</span>` : ''}
                </div>` : ''}
              <div class="text-sm font-semibold text-gray-800" style="margin-bottom:6px;">Your read-out</div>
              ${notes.map(t => `<div class="flex items-start gap-2 py-1.5"><span style="color:${NAVY};margin-top:2px;">${Icon('bot','w-3.5 h-3.5')}</span><div class="flex-1 min-w-0 text-sm text-gray-700">${escapeHtml(t)}</div></div>`).join('')}
            </div>`;
        }
        // Small step tracker: Applied > Under review > Shortlisted > Interview > Offer.
        function careerBotMiniTrackerHTML(status){
          const steps = ['applied', 'under_review', 'shortlisted', 'interview', 'offer'];
          const term = JOB_TERMINAL_META[status];
          const idx = status === 'offer_accepted' ? 4 : steps.indexOf(status);
          const meta = JOB_STATUS_META[status] || JOB_PIPELINE_META.applied;
          const dots = steps.map((k, i) => {
            const on = !term || status === 'offer_accepted' ? i <= idx : i === 0;
            return `<div style="flex:1;height:5px;border-radius:9999px;background:${on ? meta.color : 'rgba(120,130,150,0.30)'};"></div>`;
          }).join('<div style="width:4px;"></div>');
          return `<div class="flex items-center" style="margin:8px 0 4px;">${dots}</div><div class="text-xs font-semibold" style="color:${meta.color};">${escapeHtml(meta.label)}</div>`;
        }
        function careerAutoApplyListHTML(){
          const p = careerBotEnsure(); if (!p) return '';
          const list = careerBotAppliedList();
          const head = `
            <div class="flex items-center justify-between mb-1">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400">Applied for you</div>
              ${list.length ? `<button onclick="careerBotCheckNow()" class="text-xs font-semibold" style="color:${NAVY};">Check now</button>` : ''}
            </div>`;
          if (!list.length) {
            return `<div class="px-1 mb-5">${head}<div class="text-xs text-gray-400">Posts Stittch Bot applies to will be listed here with a tracker for each.</div></div>`;
          }
          return `
            <div class="px-1 mb-5">
              ${head}
              <div class="text-xs text-gray-400" style="margin-bottom:6px;">Stittch Bot checks these each time you open Stittch. Last checked ${careerBotAgoLabel(p.botCheckedAt)}. Tap a post to see its full tracker.</div>
              ${list.map(x => `
                <div onclick="openJobOrClassroom('${x.id}')" class="cursor-pointer" style="padding:12px 0;border-top:1px solid rgba(128,128,128,0.15);">
                  <div class="flex items-start gap-2">
                    <div class="flex-1 min-w-0">
                      <div class="text-sm font-semibold text-gray-800 truncate">${escapeHtml(x.job.title)}</div>
                      <div class="text-xs text-gray-400 truncate">${escapeHtml(stitchOrgName(x.job.org || x.job.sub || ''))}${x.job.org || x.job.sub ? ', ' : ''}Sent ${escapeHtml(careerPlanDateLabel(x.rec.ts))}</div>
                      ${x.rec.sent && x.rec.sent.length ? `<div class="text-xs text-gray-500" style="margin-top:2px;">Documents sent: ${escapeHtml(x.rec.sent.join(', '))}</div>` : ''}
                    </div>
                    <span class="flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full jb-pill" style="${x.rec.by === 'auto' ? `background:rgba(10,37,64,0.08);color:${NAVY};` : 'background:rgba(128,128,128,0.15);color:#6b7280;'}">${x.rec.by === 'auto' ? 'Auto' : 'You chose'}</span>
                  </div>
                  ${careerBotMiniTrackerHTML(careerBotStatusOf(x.job))}
                </div>`).join('')}
            </div>`;
        }

        // ---- Manage subscription page ----
        function careerSubscriptionPageHTML(){
          const sub = careerStartProfile && careerStartProfile.subscription;
          const active = careerSubscriptionActive();
          const botIcon = `<svg viewBox="0 0 24 24" style="width:26px;height:26px;flex-shrink:0;color:${NAVY};fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/></svg>`;
          const row = (label, value) => `<div class="pa-sumrow"><span class="pa-sumlab" style="width:auto;flex:1;">${label}</span><span class="pa-sumval" style="flex:none;max-width:62%;text-align:right;">${value}</span></div>`;
          let body, floatHTML = '';
          if (!sub) {
            body = `
              <div style="margin-top:6px;">
                <div class="font-display" style="font-size:28px;line-height:1.15;color:#111827;">No plan yet</div>
                <div class="text-sm text-gray-500" style="margin-top:4px;">Pick a plan and Stittch Bot finds matches and applies for you.</div>
              </div>
              ${careerSubscriptionAboutHTML(null, false, true)}`;
            floatHTML = `<button onclick="openCareerStartPlan(true)" class="flow-pill flow-pill-go" style="width:100%;">Choose a plan</button>`;
          } else {
            const plan = CAREER_PLANS[sub.plan] || CAREER_PLANS.monthly;
            const leftDays = Math.max(0, Math.ceil((sub.expiresAt - Date.now()) / 86400000));
            const soon = active && !sub.cancelled && careerSubscriptionExpiringSoon();
            const status = !active ? 'Ended' : (sub.cancelled ? 'Cancelled' : (soon ? `Ends in ${leftDays} day${leftDays === 1 ? '' : 's'}` : 'Active'));
            const statusColor = !active ? '#ef4444' : ((sub.cancelled || soon) ? '#b45309' : '#059669');
            const bigColor = !active ? '#ef4444' : ((sub.cancelled || soon) ? '#b45309' : NAVY);
            const pct = (sub.startedAt && sub.expiresAt) ? Math.max(0, Math.min(100, Math.round((Date.now() - sub.startedAt) / (sub.expiresAt - sub.startedAt) * 100))) : 0;
            const barBg = (sub.cancelled || soon) && active ? 'linear-gradient(90deg,#f59e0b,#ef4444)' : `linear-gradient(90deg, ${NAVY}, ${ROYAL})`;
            const ref = String(sub.reference || '');
            body = `
              <div class="flex items-center gap-3" style="margin-top:4px;">
                ${botIcon}
                <div class="flex-1 min-w-0">
                  <div style="font-size:15px;font-weight:700;color:#0f172a;">Stittch Bot: ${escapeHtml(plan.label)}</div>
                  <div style="font-size:12px;font-weight:800;color:${statusColor};">${status}</div>
                </div>
              </div>
              <div style="margin:22px 0 4px;">
                <div class="disp" style="font-family:'Gendy','Montserrat',sans-serif;font-size:46px;line-height:1;color:${bigColor};">${active ? `${leftDays} day${leftDays === 1 ? '' : 's'}` : 'Ended'}</div>
                <div style="font-size:12.5px;color:#64748b;margin-top:6px;">${active ? (sub.cancelled ? 'left, then matching and auto apply stop' : (soon ? 'left, auto apply pauses after this' : `left, renews ${escapeHtml(careerPlanDateLabel(sub.expiresAt))}`)) : `on ${escapeHtml(careerPlanDateLabel(sub.expiresAt))}, auto apply is paused`}</div>
              </div>
              <div style="height:7px;border-radius:9999px;background:#e5eaf3;overflow:hidden;margin:12px 0 18px;"><div style="height:100%;width:${active ? pct : 100}%;border-radius:9999px;background:${active ? barBg : '#ef4444'};"></div></div>
              <div>
                ${row('Plan', escapeHtml(plan.label) + ', GH₵' + (sub.amount != null ? sub.amount : plan.price) + ' per ' + plan.unit)}
                ${row('Started', escapeHtml(careerPlanDateLabel(sub.startedAt)))}
                ${row(!active ? 'Ended' : (sub.cancelled ? 'Access until' : (soon ? 'Ends' : 'Renews')), escapeHtml(careerPlanDateLabel(sub.expiresAt)))}
                ${sub.cancelled && sub.cancelledAt ? row('Cancelled on', escapeHtml(careerPlanDateLabel(sub.cancelledAt))) : ''}
                ${ref && ref.indexOf('preview_') !== 0 ? row('Reference', escapeHtml(ref.length > 18 ? ref.slice(0, 18) + '…' : ref)) : ''}
              </div>
              ${careerSubscriptionAboutHTML(sub, active)}`;
            const needsSubscribe = (!active || sub.cancelled || soon);
            const canCancel = active && !sub.cancelled;
            if (needsSubscribe || canCancel) {
              floatHTML = `
                ${needsSubscribe ? `<button onclick="careerSubscribeAgain()" class="flow-pill flow-pill-go" style="width:100%;">Subscribe again</button>` : ''}
                ${canCancel ? `<button onclick="cancelCareerSubscription()" style="width:100%;text-align:center;font-size:13px;font-weight:700;color:#ef4444;padding:${needsSubscribe ? '12px' : '16px'} 0 4px;background:none;border:none;">Cancel subscription</button>` : ''}`;
            }
          }
          return `
            <div class="flex-1 overflow-y-auto aa-flow" style="padding-bottom:${floatHTML ? '150' : '30'}px;">
              ${overlayHeader('Manage subscription', '20px', 'overlayGoBack()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Manage subscription']] })}
              <div class="px-5" style="padding-top:12px;"><div class="max-w-2xl mx-auto">${body}</div></div>
            </div>
            ${floatHTML ? `<div class="flow-float"><div class="max-w-2xl mx-auto" style="display:flex;flex-direction:column;">${floatHTML}</div></div>` : ''}`;
        }
        function careerSubscriptionAboutHTML(sub, active, noFoot){
          const items = [
            ['Matches you to opportunities', 'Stittch Bot reads your CV and what you are looking for, then picks the posts that fit you best.'],
            ['Applies for you', 'It sends your CV, open application letter and any documents a post asks for. It only applies to posts inside Stittch, never to outside websites.'],
            ['Keeps watch', 'It tracks every application and tells you when a status changes, an interview is set or a deadline is close. Updates come in the app or by email, as you chose.'],
          ];
          const end = sub && sub.expiresAt ? careerPlanDateLabel(sub.expiresAt) : '';
          const foot = noFoot ? '' : (!active
            ? 'Your plan has ended, so matching and auto apply are paused until you subscribe again.'
            : (sub && sub.cancelled
              ? `You cancelled. Everything keeps working until ${end}, then matching and auto apply stop.`
              : `Your plan covers everything above until ${end}. If you cancel, you keep access until then.`));
          if (noFoot) {
            const short = [['Matches you to posts', 'Reads your CV and picks the best fits.'], ['Applies for you', 'Sends your CV and letter. Only inside Stittch.'], ['Keeps watch', 'Tells you when a status changes.']];
            return `
              <div class="bg-white rounded-3xl p-4 shadow-sm" style="margin-top:18px;">
                ${short.map((it, i) => `
                  <div class="flex items-center gap-3" style="padding:12px 0;${i ? 'border-top:1px solid rgba(128,128,128,0.15);' : ''}">
                    <svg viewBox="0 0 24 24" style="width:18px;height:18px;flex-shrink:0;color:#1E90FF;fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;"><path d="M5 12l5 5 9-10"/></svg>
                    <div class="flex-1 min-w-0"><div class="text-sm font-semibold text-gray-800">${it[0]}</div><div class="text-xs text-gray-500" style="margin-top:2px;">${it[1]}</div></div>
                  </div>`).join('')}
              </div>`;
          }
          return `
            <div style="margin-top:${noFoot ? 34 : 24}px;">
              <div class="aa-h3" style="margin-bottom:6px;">What this plan gives you</div>
              ${items.map(it => `
                <div class="flex items-start gap-3" style="padding:8px 0;">
                  <svg viewBox="0 0 24 24" style="width:20px;height:20px;margin-top:1px;flex-shrink:0;color:${NAVY};fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;"><path d="M5 12l5 5 9-10"/></svg>
                  <div class="flex-1 min-w-0"><div style="font-size:13.5px;font-weight:700;color:#0f172a;">${it[0]}</div><div style="font-size:12px;color:#64748b;margin-top:1px;">${it[1]}</div></div>
                </div>`).join('')}
              ${foot ? `<div class="pa-hint" style="margin-top:8px;">${foot}</div>` : ''}
            </div>`;
        }
        let careerSavedFilter = 'all';
        function setCareerSavedFilter(k){ careerSavedFilter = k; const ov = document.getElementById('overlay'); if (ov && currentOverlayKind === 'careerSaved') ov.innerHTML = careerSavedPageHTML(); }
        function careerSavedPageHTML(){
          const saved = allExploreCards().filter(c => c.saved && !c.isCatalogCourse);
          const types = [];
          saved.forEach(j => { const t = j.type || 'Other'; if (types.indexOf(t) === -1) types.push(t); });
          if (careerSavedFilter !== 'all' && types.indexOf(careerSavedFilter) === -1) careerSavedFilter = 'all';
          const list = careerSavedFilter === 'all' ? saved : saved.filter(j => (j.type || 'Other') === careerSavedFilter);
          const plural = t => ({ Job: 'Jobs', Internship: 'Internships', Scholarship: 'Scholarships', Course: 'Courses', 'Part-time': 'Part-time', Other: 'Other' })[t] || t;
          const row = j => {
            const when = j.type === 'Course' ? 'course' : ((j.type !== 'Course' && isOpportunityDeadlinePassed(j)) ? 'closed' : 'closes ' + ((j.deadline || '').replace(/^Deadline\s+/i, '') || '—'));
            return `<div class="op-prow"><button class="tx" style="text-align:left;background:none;padding:0;" onclick="openJobDetail('${j.id}')"><b>${escapeHtml(j.title)}</b><small>${escapeHtml([j.org || j.company, when].filter(Boolean).join(', '))}</small></button><button class="op-save on" aria-label="Remove from saved" onclick="toggleSaveJob('${j.id}')">${opIcon('bookmark')}</button></div>`;
          };
          return `
            <div class="flex-1 overflow-y-auto" style="padding-bottom:30px;">
              ${overlayHeader('Saved', '20px', 'overlayGoBack()', null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Saved']] })}
              <div class="px-5 op-pg" style="padding-top:6px;">
                ${saved.length ? `${types.length > 1 ? `<div class="op-pills" style="margin:4px 0 6px;"><button class="op-pill op-tab${careerSavedFilter === 'all' ? ' on' : ''}" onclick="setCareerSavedFilter('all')">All ${saved.length}</button>${types.map(t => `<button class="op-pill op-tab${careerSavedFilter === t ? ' on' : ''}" onclick="setCareerSavedFilter('${t}')">${escapeHtml(plural(t))}</button>`).join('')}</div>` : ''}${list.map(row).join('')}` : `<div class="op-empty">Nothing saved yet. Tap the bookmark on a listing to keep it here.</div>`}
              </div>
            </div>`;
        }

        // ---- Saved flags survive reloads (per signed-in user, on this device) ----
        function savedJobsStorageKey(){ return currentUserId ? `saved-jobs-v1:${currentUserId}` : null; }
        function readSavedJobIds(){
          try { const k = savedJobsStorageKey(); return new Set(k ? JSON.parse(localStorage.getItem(k) || '[]') : []); } catch (e) { return new Set(); }
        }
        function writeSavedJobIds(set){
          try { const k = savedJobsStorageKey(); if (k) localStorage.setItem(k, JSON.stringify([...set])); } catch (e) {}
        }
        function applySavedJobFlags(list){
          const ids = readSavedJobIds();
          if (ids.size) list.forEach(j => { if (ids.has(j.id)) j.saved = true; });
          return list;
        }
        function careerSubscriptionCardHTML(){
          const sub = careerStartProfile && careerStartProfile.subscription;
          if (!sub) return '';
          const plan = CAREER_PLANS[sub.plan] || CAREER_PLANS.monthly;
          const active = careerSubscriptionActive();
          const status = !active ? `Ended ${careerPlanDateLabel(sub.expiresAt)}` : (sub.cancelled ? `Cancelled, access until ${careerPlanDateLabel(sub.expiresAt)}` : `${plan.label} plan, paid through ${careerPlanDateLabel(sub.expiresAt)}`);
          return `
            <div class="px-1 mb-5">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};">${Icon('bot','w-5 h-5')}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-gray-800">Match with CV subscription</div>
                  <div class="text-xs text-gray-400">${escapeHtml(status)}</div>
                </div>
                ${active && !sub.cancelled ? `<button onclick="cancelCareerSubscription()" class="text-xs font-semibold flex-shrink-0" style="color:#ef4444;">Cancel</button>` : ''}
              </div>
            </div>`;
        }

        function notifyCareerContact(profile, { name, message, jobId, icon } = {}){
          if (!profile) return;
          if (profile.contactMethod === 'email') {
            if (typeof sendEmailNotification === 'function') {
              sendEmailNotification({ subject: name || 'Stittch Career Space', title: name || 'Stittch', body: message || '' });
            }
          } else if (typeof addNotif === 'function') {
            addNotif({ type: 'info', icon: icon || 'briefcase', iconBg: 'bg-blue-50', iconClass: 'text-blue-600', name: name || 'Career Space', message: message || '', jobId: jobId || null, route: 'careerMatches' });
          }
        }
        function rerenderCareerMatches(keepScroll){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const pages = { careerMatches: careerMatchesHTML, careerAutoApply: careerAutoApplyHTML, careerSubscription: careerSubscriptionPageHTML, careerSaved: careerSavedPageHTML, careerDocuments: careerDocumentsHTML, careerNotifications: careerNotificationsHTML, careerPreferences: careerPreferencesHTML, careerCancelReason: careerCancelReasonHTML, careerCancelDetail: careerCancelDetailHTML };
          const build = pages[currentOverlayKind];
          if (!build) return;
          const sc = ov.querySelector('.overflow-y-auto');
          const top = sc ? sc.scrollTop : 0;
          const hid = top && keepScroll && cvmHeadHid();
          ov.innerHTML = build(); if (hid) cvmHeadHide();
          if (top) { const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top; }
        }
        function handleCareerProfileResumeReplace(event){
          const file = event.target.files && event.target.files[0];
          if (!file || !careerStartProfile) { event.target.value = ''; return; }
          if (!validateOrRejectFile(event.target, file, 'resume')) return;
          event.target.value = '';
          careerStartProfile.resumeFileName = file.name;
          careerMatchesLoading = true;
          rerenderCareerMatches();
          Promise.all([extractCareerStartResumeText(file), fileToDataUrl(file)]).then(([text, dataUrl]) => {
            careerStartProfile.resumeText = text;
            if (!/^https?:/.test(careerStartProfile.resumeDataUrl || '')) careerStartProfile.resumeDataUrl = dataUrl;
            saveCareerStartProfile();
            markCareerStartPillDismissed();
            refreshCareerMatches();
          });
          careerStartProfile.resumeDataUrl = '';
          cvKeep(file).then(cvSend);
        }
        function deleteCareerProfileResume(){
          if (!careerStartProfile || !careerStartProfile.resumeFileName) return;
          openAppConfirmModal('Delete this resume?', "This removes it from your Career Profile. A resume is required for Stittch Bot to match and apply for you, so remember to attach a new one.", 'Delete', function(){
            cvForget();
            careerStartProfile.resumeFileName = '';
            careerStartProfile.resumeText = '';
            careerStartProfile.resumeDataUrl = '';
            saveCareerStartProfile();
            if (typeof deleteResumeFileFromStorage === 'function') deleteResumeFileFromStorage();
            rerenderCareerMatches();
            refreshCareerMatches();
          });
        }

        function careerProfileFiltersSummary(p){
          const interestLabels = careerInterestOptions.filter(o => (p.interests || []).includes(o.id)).map(o => o.label);
          const levelLabel = (careerExperienceLevels.find(l => l.id === p.experienceLevel) || {}).label || '';
          const eduLabel = (careerEducationLevels.find(l => l.id === p.education) || {}).label || '';
          const styleLabel = (careerWorkStyles.find(w => w.id === p.workStyle) || {}).label || '';
          const genderLabel = (careerGenders.find(g => g.id === p.gender) || {}).label || '';
          return { interestLabels, levelLabel, eduLabel, styleLabel, genderLabel };
        }
        // A listing can be open to everyone ('any'/unset), men only, or women only
        function careerGenderCompatible(profile, job){
          const need = job && job.gender;
          if (!need || need === 'any') return true;
          const g = profile && profile.gender;
          if (g !== 'male' && g !== 'female') return true;
          return g === need;
        }
        function planHasCvRecommendations(){
          return true;
        }
        function planHasCvAI(){
          return true;
        }

        async function computeResumeAIFeedback(profile){
          if (!profile || !profile.resumeText || !profile.resumeText.trim()) return '';
          const { interestLabels } = careerProfileFiltersSummary(profile);
          try {
            const raw = await callCareerAI('feedback', { interestLabels, resumeText: (profile.resumeText || '').slice(0, 8000) });
            return String(raw || '').trim();
          } catch (e) {
            if (e && e.code === 'subscription_required') throw e;
            console.warn('Resume AI feedback failed:', e);
            return '';
          }
        }
        // ---- What Stittch Bot's AI gets to work with: the CV, every uploaded document (as text) and
        // the person's location and preferences. The ID document is never sent to the AI. ----
        const CAREER_AI_DOC_LABELS = { openLetter: 'Open application letter', transcript: 'Academic transcript', portfolio: 'Portfolio', degree: 'Degree or diploma', writingSample: 'Writing sample', certificate: 'Certificates', reference: 'Reference letter', license: 'Licence or registration', otherDocument: 'Other documents' };
        function careerBotDocDigest(perDoc, total){
          const p = careerBotEnsure(); if (!p) return [];
          const out = []; let used = 0;
          Object.keys(CAREER_AI_DOC_LABELS).forEach(id => {
            careerBotDocList(id).forEach(d => {
              if (used >= total) return;
              const text = String(d.text || '').replace(/\s+/g, ' ').trim().slice(0, Math.min(perDoc, total - used));
              used += text.length;
              out.push({ type: CAREER_AI_DOC_LABELS[id], fileName: d.fileName || '', excerpt: text });
            });
          });
          return out;
        }
        function careerBotAIContext(p){
          const loc = (p.botContact && p.botContact.location) || careerJoinLocation(p.city, p.country) || careerKnownLocation();
          const parts = careerSplitLocation(loc);
          const prefs = careerBotPrefs();
          return {
            location: loc, city: p.city || parts.city, country: p.country || parts.country,
            documentTypesOnHand: ['CV'].concat(Object.keys(CAREER_AI_DOC_LABELS).filter(id => careerBotDocList(id).length).map(id => CAREER_AI_DOC_LABELS[id])),
            documents: careerBotDocDigest(1200, 6000),
            candidateNotes: prefs.notes || '',
          };
        }
        const CAREER_AI_MATCH_RULES = [
          'You are Stittch Bot, a careful career matcher. Judge fit only from evidence in the CV and uploaded documents (degrees, certificates, references, transcript, portfolio, writing sample) and the candidate profile.',
          'Weigh skills, experience level, education, field, and the kind of opportunity the person wants. Prefer opportunities in the candidate\'s country or those that are remote/online.',
          'Do not recommend posts whose "openTo" excludes the candidate, and treat a missing required document as a reason to lower the rank but still mention it.',
          'Scores are honest 0-100 fit scores; do not inflate. Each reason is one plain sentence naming the specific CV or document evidence that supports the match.',
        ].join(' ');
        const CAREER_AI_WRITING_RULES = [
          'Write as the candidate in the first person, using only facts found in their CV and documents. Never invent employers, degrees, dates or skills.',
          'Match the post: name the role and organisation, connect two or three concrete strengths from the CV or documents to what the post asks for, and keep it honest and natural.',
          'Respect the requested tone and any instructions from the candidate. No placeholders, no brackets, no subject line.',
        ].join(' ');

        async function computeCareerMatchesAI(profile, jobs){
          const { interestLabels, levelLabel, eduLabel, styleLabel } = careerProfileFiltersSummary(profile);
          const ctx = careerBotAIContext(profile);
          // Send the 60 posts that already look closest to this person, not just the newest 60
          const ranked = jobs.map(j => ({ j, sc: careerScoreJob(profile, j, ctx) })).sort((a, b) => b.sc - a.sc).slice(0, 60).map(x => x.j);
          const listing = ranked.map(j => {
            const missing = careerBotMissingFor(j);
            return {
              id: j.id,
              type: j.type,
              title: j.title,
              org: j.org || j.sub || '',
              mode: j.mode || '',
              location: j.location || j.place || '',
              duration: j.duration || '',
              deadline: j.deadlineDate || '',
              pay: j.priceType === 'paid' ? (j.price || 'paid') : 'free',
              requiredDocuments: ['Resume / CV'].concat((j.requiredDocs || []).filter(id => id !== 'resume').map(id => oppDocLabel(id))),
              missingDocuments: missing,
              openTo: j.gender === 'male' ? 'men only' : j.gender === 'female' ? 'women only' : 'everyone',
              description: (j.description || '').slice(0, 900),
            };
          });
          const raw = await callCareerAI('match', {
            instructions: CAREER_AI_MATCH_RULES,
            profile: {
              interestLabels,
              jobTitle: profile.jobTitle || '',
              levelLabel, eduLabel, styleLabel,
              age: profile.age || '',
              genderLabel: (careerGenders.find(g => g.id === profile.gender) || {}).label || '',
              location: ctx.location, city: ctx.city, country: ctx.country,
              documentTypesOnHand: ctx.documentTypesOnHand,
              documents: ctx.documents,
              candidateNotes: ctx.candidateNotes,
              resumeText: (profile.resumeText || '').slice(0, 9000),
            },
            jobs: listing,
          });
          const cleaned = raw.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
          const parsed = JSON.parse(cleaned);
          const byId = new Map(jobs.map(j => [String(j.id), j]));
          const matches = (parsed.matches || [])
            .map(m => ({ job: byId.get(String(m.id)), score: Math.max(0, Math.min(100, Number(m.score) || 0)), reason: String(m.reason || '').trim() }))
            .filter(m => m.job)
            .sort((a, b) => b.score - a.score)
            .slice(0, 12);
          let priority = null;
          if (parsed.priority && parsed.priority.id) {
            const pJob = byId.get(String(parsed.priority.id));
            if (pJob && matches.some(m => m.job.id === pJob.id)) {
              priority = { job: pJob, reason: String(parsed.priority.reason || '').trim() };
            }
          }
          if (!priority && matches.length) priority = { job: matches[0].job, reason: matches[0].reason || 'Your strongest match right now -- worth applying to first.' };
          return { matches, priority };
        }
        const CAREER_STOPWORDS = new Set(['and','the','for','with','you','your','are','from','this','that','have','has','will','was','were','our','their','into','using','use','who','all','any','not','can','able','job','work','role','team','looking']);
        // ---- Local (client-side) career match scoring ----
        function careerTokenize(text){
          return (text || '').toLowerCase().match(/[a-z0-9+#]{3,}/g) || [];
        }
        // One post's local score (0-100): CV/document keyword overlap, title, type, work style, gender
        // and country. Also used to pick which posts are worth sending to the AI.
        function careerScoreJob(profile, job, ctx){
          const { styleLabel } = careerProfileFiltersSummary(profile);
          if (!profile._tokCache || profile._tokCacheKey !== (profile.resumeText || '').length + ':' + (ctx ? ctx.documents.length : 0)) {
            const docText = ctx ? ctx.documents.map(d => d.excerpt).join(' ') : '';
            const toks = careerTokenize([profile.resumeText, profile.jobTitle, docText].filter(Boolean).join(' ')).filter(t => !CAREER_STOPWORDS.has(t));
            Object.defineProperty(profile, '_tokCache', { value: new Set(toks), enumerable: false, writable: true, configurable: true });
            Object.defineProperty(profile, '_tokCacheKey', { value: (profile.resumeText || '').length + ':' + (ctx ? ctx.documents.length : 0), enumerable: false, writable: true, configurable: true });
          }
          const resumeSet = profile._tokCache;
          const wantsTypes = new Set();
          if ((profile.interests || []).includes('jobs')) wantsTypes.add('Job');
          if ((profile.interests || []).includes('internships')) wantsTypes.add('Internship');
          if ((profile.interests || []).includes('scholarships')) wantsTypes.add('Scholarship');
          if ((profile.interests || []).includes('volunteering')) wantsTypes.add('Other');
          if ((profile.interests || []).includes('courses')) wantsTypes.add('Course');
          const jobTokens = careerTokenize([job.title, job.org, job.sub, job.description].filter(Boolean).join(' '));
          let overlap = 0;
          new Set(jobTokens).forEach(t => { if (resumeSet.has(t)) overlap++; });
          let score = Math.min(70, overlap * 6);
          if (profile.jobTitle && profile.jobTitle.trim() && (job.title || '').toLowerCase().includes(profile.jobTitle.trim().toLowerCase())) score += 20;
          if (wantsTypes.size && wantsTypes.has(job.type)) score += 15;
          if (styleLabel && job.mode && job.mode.toLowerCase() === styleLabel.toLowerCase()) score += 10;
          if (styleLabel === 'No preference') score += 3;
          if ((job.gender === 'male' || job.gender === 'female') && job.gender === profile.gender) score += 5;
          // Same country, or can be done from anywhere
          const country = ((ctx && ctx.country) || profile.country || '').toLowerCase();
          const where = String([job.location, job.place, job.mode].filter(Boolean).join(' ')).toLowerCase();
          if (country && where.indexOf(country) !== -1) score += 8;
          else if (/online|remote/.test(where)) score += 4;
          return Math.max(0, Math.min(100, score));
        }
        function computeCareerMatchesLocal(profile, jobs){
          const ctx = careerBotAIContext(profile);
          let scored = jobs.map(job => ({ job, score: careerScoreJob(profile, job, ctx) })).filter(m => m.score > 0);

          if (!scored.length) {
            scored = jobs.slice(0, 5).map(job => ({ job, score: 0 }));
            return { matches: scored.map(m => ({ job: m.job, score: m.score, reason: 'Recently posted on Career Space.' })), priority: null };
          }
          const matches = scored
            .sort((a, b) => b.score - a.score)
            .slice(0, 12)
            .map(m => ({ job: m.job, score: m.score, reason: careerLocalMatchReason(profile) }));
          const priority = matches.length ? { job: matches[0].job, reason: `Your highest-scoring match (${Math.round(matches[0].score)}% fit) -- start here.` } : null;
          return { matches, priority };
        }
        function careerLocalMatchReason(profile){
          if (profile.resumeText && profile.resumeText.trim()) return 'Matches skills and keywords from your resume.';
          if (profile.jobTitle && profile.jobTitle.trim()) return `Matches your search for "${escapeHtml(profile.jobTitle.trim())}".`;
          return 'Matches the filters from your Career Space quiz.';
        }

        function careerMatchFilterChip(label){
          return `<span class="career-filter-chip" title="${escapeHtml(label)}">${escapeHtml(label)}</span>`;
        }
        function careerMatchReasonHTML(m, isPriority){
          return `
            <div class="-mt-2.5 mb-4 px-1">
              <div class="text-xs font-bold" style="color:${NAVY};">${Math.round(m.score)}% match</div>
              <div class="text-xs text-gray-500 mt-0.5">${escapeHtml(m.reason || '')}</div>
            </div>`;
        }
        function careerPriorityCalloutHTML(p){
          if (!p || !p.job) return '';
          return `
            <div onclick="${p.job.isCatalogCourse ? `openCourseDetail('${p.job.id}')` : `openJobOrClassroom('${p.job.id}')`}" class="rounded-3xl p-4 mb-5 cursor-pointer" style="background:linear-gradient(135deg, rgba(10,37,64,0.06), rgba(30,144,255,0.10));border:1.5px solid rgba(10,37,64,0.14);">
              <div class="mb-1.5">
                <div class="text-xs font-bold uppercase tracking-wide" style="color:${NAVY};">AI recommends prioritizing this</div>
              </div>
              <div class="text-sm font-semibold text-gray-800 mb-1">${escapeHtml(p.job.title)}</div>
              <div class="text-xs text-gray-600">${escapeHtml(p.reason || '')}</div>
            </div>`;
        }
        // ---- Stittch Bot: documents vault, applying, updates and progress graph ----
        const CAREER_BOT_DOC_SLOTS = [
          { id: 'openLetter', label: 'Open application letter', hint: 'A general letter Stittch Bot sends as your application / cover letter.' },
          { id: 'transcript', label: 'Academic transcript', hint: 'Sent when a post asks for it.' },
          { id: 'portfolio', label: 'Portfolio', hint: 'Sent when a post asks for it.' },
          { id: 'idDocument', label: 'ID document', hint: 'Only sent when a post requires it.' },
          { id: 'degree', label: 'Degree or diploma', hint: 'Sent when a post asks for proof of your qualification.' },
          { id: 'writingSample', label: 'Writing sample', hint: 'Sent when a post asks for work samples.' },
          { id: 'certificate', label: 'Certificates', hint: 'Attached to your applications as extra documents.', extra: true },
          { id: 'reference', label: 'Reference letter', hint: 'Attached to your applications as extra documents.', extra: true },
          { id: 'license', label: 'Licence or registration', hint: 'Professional licence, membership or registration. Attached as an extra document.', extra: true },
          { id: 'otherDocument', label: 'Other documents', hint: 'Anything else you want sent with your applications.', extra: true },
        ];
        function careerBotEnsure(){
          const p = careerStartProfile;
          if (!p) return null;
          if (!p.botDocs) p.botDocs = {};
          if (!p.botContact) p.botContact = { phone: p.phone || '', location: '' };
          if (!String(p.botContact.location || '').trim()) {
            const known = careerJoinLocation(p.city, p.country) || careerKnownLocation();
            if (known) p.botContact.location = known;
          }
          if (!p.botLog) p.botLog = [];
          if (!p.botSeen) p.botSeen = {};
          return p;
        }
        function careerBotLog(text, jobId, notify, kind){
          const p = careerBotEnsure(); if (!p) return;
          p.botLog.unshift({ ts: Date.now(), text, jobId: jobId || '' });
          p.botLog = p.botLog.slice(0, 30);
          if (notify && careerBotNotifPrefs()[kind || 'applications'] !== false) notifyCareerContact(p, { name: 'Stittch Bot', message: text, jobId: jobId || null, icon: 'bot' });
        }
        let careerBotBusy = false;
        let careerBotDocBusy = '';
        const CAREER_BOT_MAX_FILES = 5; // per document section
        // Every section holds a list of files
        function careerBotDocList(docId){
          const p = careerBotEnsure(); if (!p) return [];
          const v = p.botDocs[docId];
          return Array.isArray(v) ? v.filter(Boolean) : (v ? [v] : []);
        }
        async function handleCareerBotDoc(event, docId){
          const input = event.target;
          const files = Array.from(input.files || []);
          const p = careerBotEnsure();
          if (!files.length || !p) { input.value = ''; return; }
          const profileKey = docId === 'idDocument' ? 'idDoc' : 'coverLetter';
          const accepted = []; let firstProblem = ''; let rejected = 0;
          files.forEach(f => {
            const r = validateSelectedFile(f, profileKey);
            if (r.ok) accepted.push(f); else { rejected++; if (!firstProblem) firstProblem = r.message; }
          });
          input.value = '';
          const room = Math.max(0, CAREER_BOT_MAX_FILES - careerBotDocList(docId).length);
          const toStore = accepted.slice(0, room);
          if (rejected) openAppAlertModal(`${rejected} file${rejected === 1 ? ' was' : 's were'} not added. ${firstProblem}`, 'File not accepted');
          else if (accepted.length > room) openAppAlertModal(`Each section holds up to ${CAREER_BOT_MAX_FILES} files. Added ${toStore.length}.`, 'Limit reached');
          if (toStore.length) await careerBotStoreDocs(docId, toStore, '');
        }
        async function careerBotStoreDoc(docId, file, text){ return careerBotStoreDocs(docId, [file], text); }
        // Never let a stalled step (PDF worker, slow storage) leave an upload hanging on "Saving…"
        function careerWithTimeout(promise, ms, fallback){
          return new Promise(resolve => {
            let done = false;
            const t = setTimeout(() => { if (!done) { done = true; resolve(fallback); } }, ms);
            Promise.resolve(promise).then(v => { if (!done) { done = true; clearTimeout(t); resolve(v); } },
                                          () => { if (!done) { done = true; clearTimeout(t); resolve(fallback); } });
          });
        }
        function careerDataUrlToFile(dataUrl, name){
          try {
            const m = String(dataUrl).match(/^data:([^;,]*)(;base64)?,(.*)$/);
            if (!m) return null;
            const bin = atob(m[3]); const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            return new File([arr], name || 'document', { type: m[1] || careerMimeFor(name) });
          } catch (e) { return null; }
        }
        async function careerBotStoreDocs(docId, files, text){
          const p = careerBotEnsure(); if (!p) return;
          careerBotDocBusy = docId; rerenderCareerMatches(true);
          let saved = 0, failed = 0;
          try {
            let uid = null;
            try { uid = await careerWithTimeout(getCurrentUserId(), 8000, null); } catch (e) {}
            const list = careerBotDocList(docId).slice();
            for (const file of files) {
              try {
                const canUpload = !!(uid && typeof uploadApplicationDocumentToStorage === 'function');
                const [extracted, url] = await Promise.all([
                  text ? Promise.resolve(text) : careerWithTimeout(extractCareerStartResumeText(file), 10000, ''),
                  canUpload ? careerWithTimeout(uploadApplicationDocumentToStorage(file, 'career-profile', uid, docId), 30000, null) : Promise.resolve(null),
                ]);
                const rec = { fileName: file.name, url: url || '', text: String(extracted || '').slice(0, 6000), addedAt: Date.now() };
                // Storage unavailable: keep the file itself so it is never lost, and re-upload it when sending
                if (!rec.url) rec.dataUrl = await fileToDataUrl(file);
                const dup = list.findIndex(d => d.fileName === rec.fileName);
                if (dup >= 0) list[dup] = rec; else list.push(rec);
                saved++;
              } catch (e) { console.warn('Document not saved:', file && file.name, e); failed++; }
            }
            if (saved) {
              p.botDocs[docId] = list.slice(0, CAREER_BOT_MAX_FILES);
              await saveCareerStartProfile();
            }
          } catch (e) { failed = failed || 1; }
          careerBotDocBusy = ''; rerenderCareerMatches(true);
          if (failed) openAppAlertModal(saved ? `${failed} file${failed === 1 ? '' : 's'} couldn't be saved. The others were added.` : "We couldn't save that document. Check your connection and try again.", 'Upload failed');
        }
        // Before sending, copy each attached document into THIS listing's folder
        // (application-documents/<jobId>/<uid>/). Storage only lets the poster open files there.
        async function careerBotEnsureHosted(recs, jobId){
          let uid = null;
          try { uid = await careerWithTimeout(getCurrentUserId(), 8000, null); } catch (e) {}
          if (!uid || !jobId || typeof uploadApplicationDocumentToStorage !== 'function') return;
          for (const r of recs) {
            if (!r) continue;
            try {
              let f = null;
              if (r.dataUrl) f = careerDataUrlToFile(r.dataUrl, r.fileName);
              else if (r.url) {
                let href = r.url;
                try {
                  const rm = String(r.url).match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/resume-files\/([^?#]+)/);
                  const sb = getSupabaseClient();
                  if (rm && sb) { const { data: sd } = await sb.storage.from('resume-files').createSignedUrl(decodeURIComponent(rm[1]), 600); if (sd && sd.signedUrl) href = sd.signedUrl; }
                  else { const sgn = await getApplicationDocumentSignedUrl(r.url); if (sgn) href = sgn; }
                } catch (e) {}
                const blob = await careerWithTimeout(fetch(href).then(x => x.ok ? x.blob() : null), 30000, null);
                if (blob) f = new File([blob], r.fileName || 'document', { type: blob.type || careerMimeFor(r.fileName) });
              }
              if (!f) continue;
              const url = await careerWithTimeout(uploadApplicationDocumentToStorage(f, jobId, uid, 'sent'), 30000, null);
              if (url) { r.url = url; delete r.dataUrl; }
            } catch (e) { console.warn('Could not attach document to listing:', r && r.fileName, e); }
          }
        }
        function removeCareerBotDoc(docId, idx){
          const p = careerBotEnsure(); if (!p) return;
          const list = careerBotDocList(docId).slice();
          list.splice(idx || 0, 1);
          if (list.length) p.botDocs[docId] = list; else delete p.botDocs[docId];
          saveCareerStartProfile(); rerenderCareerMatches(true);
        }
        async function careerBotOpenDoc(docId, idx){
          const d = careerBotDocList(docId)[idx || 0]; if (!d) return;
          let href = d.dataUrl || d.url; if (!href) return;
          const w = window.open('', '_blank');
          try { if (d.url && typeof getApplicationDocumentSignedUrl === 'function') { const s = await getApplicationDocumentSignedUrl(d.url); if (s) href = s; } } catch (e) {}
          if (w) w.location.href = href; else window.location.href = href;
        }
        function updateCareerBotContact(field, value){
          const p = careerBotEnsure(); if (!p) return;
          if (field === 'phone') return setCareerBotPhone(value);
          p.botContact[field] = value;
          saveCareerStartProfile();
        }
        function setCareerBotPhone(value){
          const p = careerBotEnsure(); if (!p) return;
          const r = normalizeIntlPhone(value);
          if (!r.ok) { openAppAlertModal(r.error); return; }
          p.botContact.phone = r.display; p.phone = r.display;
          saveCareerStartProfile();
          rerenderCareerMatches();
        }
        async function draftCareerOpenLetter(){
          const p = careerBotEnsure(); if (!p) return;
          if (!p.resumeText || !p.resumeText.trim()) { openAppAlertModal('Attach your CV first so Stittch Bot can write the letter from it.'); return; }
          careerBotDocBusy = 'openLetter'; rerenderCareerMatches();
          try {
            const { interestLabels } = careerProfileFiltersSummary(p);
            const ctx = careerBotAIContext(p);
            const letter = String(await callCareerAI('letter', {
              instructions: CAREER_AI_WRITING_RULES + ' This is a general open application letter, not tied to one post.',
              fullName: p.fullName, interestLabels, jobTitle: p.jobTitle || '', location: ctx.location,
              tone: careerBotPrefs().tone, candidateNotes: ctx.candidateNotes,
              documents: ctx.documents.filter(d => d.type !== 'Open application letter'),
              resumeText: p.resumeText.slice(0, 8000),
            }) || '').trim();
            if (!letter) throw new Error('empty');
            const file = new File([letter], 'Open-application-letter.txt', { type: 'text/plain' });
            await careerBotStoreDoc('openLetter', file, letter);
          } catch (e) {
            careerBotDocBusy = ''; rerenderCareerMatches();
            openAppAlertModal(e && e.code === 'subscription_required'
              ? 'Your Stittch Bot subscription has ended. Renew to draft letters with Stittch Bot, or upload your own.'
              : "We couldn't draft the letter right now. Try again, or upload your own.");
          }
        }
        // The vault entry that satisfies a post's required document id (or null).
        function careerBotDocFor(docId){
          const p = careerBotEnsure(); if (!p) return null;
          if (docId === 'resume') return p.resumeFileName ? { fileName: p.resumeFileName, url: p.resumeDataUrl || '' } : null;
          if (docId === 'applicationLetter' || docId === 'coverLetter') return careerBotDocList('openLetter')[0] || null;
          return careerBotRequiredList(docId)[0] || null;
        }
        // Poster-typed documents like "custom:Recommendation letter" have no slot, so match them
        // to the closest section in the vault by name, or "Other documents".
        function careerBotSlotForCustom(id){
          const label = String(typeof oppDocLabel === 'function' ? oppDocLabel(id) : id).toLowerCase();
          const rules = [
            [/recommend|referee|reference/, 'reference'],
            [/degree|diploma|qualification/, 'degree'],
            [/certificat/, 'certificate'],
            [/writing sample|work sample|sample/, 'writingSample'],
            [/licen[cs]e|registration|membership/, 'license'],
            [/transcript|result/, 'transcript'],
            [/portfolio/, 'portfolio'],
            [/\bid\b|passport|identity|national/, 'idDocument'],
            [/cover|application letter|motivation/, 'openLetter'],
          ];
          for (const [re, slot] of rules) if (re.test(label) && careerBotDocList(slot).length) return slot;
          return 'otherDocument';
        }
        function careerBotRequiredList(id){
          if (String(id).indexOf(OPP_CUSTOM_DOC_PREFIX) === 0) return careerBotDocList(careerBotSlotForCustom(id));
          return careerBotDocList(id);
        }
        function careerBotMissingFor(job){
          const needed = ['resume'].concat((job.requiredDocs || []).filter(id => id !== 'resume'));
          return needed.filter(id => !careerBotDocFor(id)).map(id => oppDocLabel(id));
        }
        function careerBotCanApply(job){
          return job && job.type !== 'Course' && !(job.applyMethod === 'website' && job.website) && !isJobApplied(job);
        }
        function careerBotRec(d){
          const u = d.dataUrl || d.url || '';
          return u.indexOf('data:') === 0 ? { fileName: d.fileName, url: '', path: '', dataUrl: u } : { fileName: d.fileName, url: u, path: '' };
        }
        async function careerBotCoverNote(job, p, strict){
          const letter = (careerBotDocList('openLetter').find(d => d.text) || {}).text || '';
          try {
            const ctx = careerBotAIContext(p);
            return String(await callCareerAI('cover_note', {
              fullName: p.fullName, title: job.title, org: job.org || '', type: job.type || '',
              location: ctx.location, jobLocation: job.location || job.place || '', mode: job.mode || '',
              requiredDocuments: (job.requiredDocs || []).map(id => oppDocLabel(id)),
              description: (job.description || '').slice(0, 1500), tone: careerBotPrefs().tone,
              // Writing rules first, then anything the person asked for in Preferences
              instructions: CAREER_AI_WRITING_RULES + (careerBotPrefs().notes ? ' The candidate also asks: ' + careerBotPrefs().notes : ''),
              candidateNotes: careerBotPrefs().notes || '',
              documents: ctx.documents.filter(d => d.type !== 'Open application letter'),
              resumeText: (p.resumeText || '').slice(0, 6000), letterText: letter.slice(0, 2500),
            }) || '').trim();
          } catch (e) {
            if (e && e.code === 'subscription_required') throw e; // lapsed: stop, don't paper over it
            return strict ? '' : letter.slice(0, 500);
          }
        }
        // Returns '' on success, otherwise a short reason.
        async function careerBotApplyOne(jobId, by){
          const p = careerBotEnsure(); const job = findJob(jobId);
          if (!p || !job) return 'Listing unavailable.';
          if (!careerSubscriptionActive()) return 'Your Stittch Bot subscription has ended.';
          if (!careerBotCanApply(job)) return job.applyMethod === 'website' ? 'Applies on an outside website.' : 'Not open to in-app applying.';
          const missing = careerBotMissingFor(job);
          if (missing.length) return 'Needs: ' + missing.join(', ');
          const botPhone = normalizeIntlPhone(p.botContact.phone || p.phone);
          if (!botPhone.ok) return 'Add your phone number with its country code under Auto apply.';
          const botLocation = (p.botContact.location || '').trim();
          if (!botLocation) return 'Add your city and country under Documents so applications carry your location.';
          resetJobApplyDraft();
          const d = jobApplyDraft;
          d.fullName = p.fullName; d.email = p.email; d.phone = botPhone.display; d.location = botLocation;
          const prefs = careerBotPrefs();
          try {
            const openLetterText = (careerBotDocList('openLetter').find(x => x.text) || {}).text || '';
            d.letterText = (prefs.coverNote === 'letter' && openLetterText) ? openLetterText.slice(0, 2000) : await careerBotCoverNote(job, p);
          }
          catch (e) { resetJobApplyDraft(); return 'Your Stittch Bot subscription has ended.'; }
          const documents = {};
          const resume = careerBotDocFor('resume'); if (resume) documents.resume = careerBotRec(resume);
          const additionalDocuments = [];
          const letters = careerBotDocList('openLetter');
          const needsLetter = (job.requiredDocs || []).some(id => id === 'coverLetter' || id === 'applicationLetter');
          if (letters.length && (prefs.letter === 'always' || needsLetter)) {
            const rec = careerBotRec(letters[0]); documents.applicationLetter = rec;
            if ((job.requiredDocs || []).includes('coverLetter')) documents.coverLetter = rec;
            letters.slice(1).forEach(d => additionalDocuments.push(careerBotRec(d)));
          }
          // The first file in a section answers the post's request
          (job.requiredDocs || []).forEach(id => {
            if (documents[id]) return;
            const list = careerBotRequiredList(id);
            if (list.length) { documents[id] = careerBotRec(list[0]); list.slice(1).forEach(d => additionalDocuments.push(careerBotRec(d))); }
          });
          if (prefs.extras === 'all') CAREER_BOT_DOC_SLOTS.filter(sl => sl.extra).forEach(sl => careerBotDocList(sl.id).forEach(d => additionalDocuments.push(careerBotRec(d))));
          // Degree and writing sample are not on the poster's checklist, so send them when the
          // all-in preference is on or the post's own text asks for them
          const postText = [job.title, job.description].filter(Boolean).join(' ').toLowerCase();
          const wantsDegree = /degree|diploma|qualification|bachelor|master'?s|certificat/.test(postText);
          const wantsSample = /writing sample|work sample|samples? of (your )?(work|writing)|portfolio of writing/.test(postText);
          if (prefs.extras === 'all' || wantsDegree) careerBotDocList('degree').forEach(d => additionalDocuments.push(careerBotRec(d)));
          if (prefs.extras === 'all' || wantsSample) careerBotDocList('writingSample').forEach(d => additionalDocuments.push(careerBotRec(d)));
          if (prefs.extras !== 'all') CAREER_BOT_DOC_SLOTS.filter(sl => sl.extra).forEach(sl => { if (sl.id === 'certificate' && wantsDegree) careerBotDocList(sl.id).forEach(d => additionalDocuments.push(careerBotRec(d))); });
          try { await careerBotEnsureHosted(Array.from(new Set(Object.values(documents).concat(additionalDocuments))), job.id); } catch (e) {}
          finalizeJobApplication(job.id, { documents, additionalDocuments });
          resetJobApplyDraft();
          p.botSeen[job.id] = 'applied';
          if (!p.botApplied) p.botApplied = {};
          const mScore = ((p.matches || []).find(m => m.id === job.id) || {}).score;
          // Remember what was actually sent, so the Applied list can show it
          const sentLabels = Object.keys(documents).map(id => id === 'resume' ? 'CV' : (oppDocLabel(id))).filter((l, i, a) => a.indexOf(l) === i && !(l === 'Cover letter' && a.indexOf('Application letter') !== -1));
          if (additionalDocuments.length) sentLabels.push(`${additionalDocuments.length} extra document${additionalDocuments.length === 1 ? '' : 's'}`);
          p.botApplied[job.id] = { ts: Date.now(), by: by === 'auto' ? 'auto' : 'manual', score: typeof mScore === 'number' ? mScore : null, sent: sentLabels };
          careerBotLog(`Applied to "${job.title}" for you.`, job.id, true);
          saveCareerStartProfile();
          return '';
        }
        async function careerBotApplyClick(jobId){
          if (careerBotBusy) return;
          careerBotBusy = true; rerenderCareerMatches();
          const why = await careerBotApplyOne(jobId, 'manual');
          careerBotBusy = false; rerenderCareerMatches(true);
          if (why) openAppAlertModal(why, 'Stittch Bot could not apply');
        }
        function careerBotApplyAll(){
          const p = careerBotEnsure(); if (!p || careerBotBusy) return;
          const ids = (p.matches || []).map(m => m.id).filter(id => { const j = findJob(id); return j && careerBotCanApply(j) && !careerBotMissingFor(j).length; });
          if (!ids.length) { openAppAlertModal('No matches are ready yet. Add the documents they ask for under Auto apply.'); return; }
          openAppConfirmModal('Apply to ' + ids.length + ' match' + (ids.length === 1 ? '' : 'es') + '?', 'Stittch Bot will send your CV, open application letter and the documents each post asks for.', 'Apply', async function(){
            careerBotBusy = true; rerenderCareerMatches();
            let done = 0, skipped = 0;
            for (const id of ids) { const why = await careerBotApplyOne(id); if (why) skipped++; else done++; if (why === 'Your Stittch Bot subscription has ended.') { skipped += ids.length - done - skipped; break; } }
            careerBotBusy = false; rerenderCareerMatches();
            if (skipped) openAppAlertModal(`Applied to ${done}. ${skipped} couldn't be sent (missing details).`, 'Stittch Bot');
          });
        }
        // Compares each application's current status with what the user was last told, and tells
        // them about changes, interview sessions and closing deadlines
        function careerBotCheckUpdates(){
          const p = careerBotEnsure(); if (!p) return;
          let changed = false;
          allJobs().forEach(job => {
            const app = jobApplication(job);
            if (app) {
              const st = app.status || 'applied';
              const prev = p.botSeen[job.id];
              if (prev === undefined) { p.botSeen[job.id] = st; changed = true; }
              else if (prev !== st) {
                p.botSeen[job.id] = st; changed = true;
                const meta = JOB_STATUS_META[st];
                careerBotLog(`"${job.title}": ${meta ? meta.label : st}. ${meta && meta.message ? meta.message : ''}`.trim(), job.id, true);
              }
              // Follow-up reminders for posts Stittch Bot applied to that have gone quiet
              const sentTs = (p.botApplied && p.botApplied[job.id] && p.botApplied[job.id].ts) || app.appliedDate || 0;
              if (st === 'applied' && sentTs && p.botApplied && p.botApplied[job.id]) {
                const days = Math.floor((Date.now() - sentTs) / 86400000);
                const k7 = 'fu7:' + job.id, k14 = 'fu14:' + job.id;
                if (days >= 14 && !p.botSeen[k14]) {
                  p.botSeen[k7] = 1; p.botSeen[k14] = 1; changed = true;
                  careerBotLog(`No reply yet from "${job.title}" after ${days} days. It may be worth a short, polite follow-up with the poster, or moving on to your next match.`, job.id, true);
                } else if (days >= 7 && !p.botSeen[k7]) {
                  p.botSeen[k7] = 1; changed = true;
                  careerBotLog(`A week has passed since you applied to "${job.title}" with no update. Stittch Bot will keep watching and tell you the moment its status changes.`, job.id, true);
                }
              }
              const mine = (job.applicants || []).find(a => a.id === currentUserId);
              if (mine && mine.interview && mine.interview.date) {
                // A heads-up the day before (or the same day) of an interview
                const ivDay = Date.parse(mine.interview.date + 'T00:00:00');
                const rk = 'ivr:' + job.id + ':' + mine.interview.date;
                if (ivDay && !p.botSeen[rk] && ivDay - Date.now() < 86400000 && ivDay - Date.now() > -86400000) {
                  p.botSeen[rk] = 1; changed = true;
                  careerBotLog(`Reminder: your interview for "${job.title}" is ${ivDay > Date.now() ? 'tomorrow' : 'today'} (${jobInterviewWhenText(mine.interview)}). Have your CV and documents handy.`, job.id, true);
                }
              }
              if (mine && mine.interview) {
                const key = 'iv:' + job.id + ':' + mine.interview.date + mine.interview.time;
                if (!p.botSeen[key]) {
                  p.botSeen[key] = 1; changed = true;
                  careerBotLog(`Interview session for "${job.title}": ${jobInterviewWhenText(mine.interview)}, ${jobInterviewWhereText(mine.interview)}.`, job.id, true);
                }
              }
            } else if ((p.matches || []).some(m => m.id === job.id)) {
              const t = Date.parse(job.deadlineDate || '');
              const key = 'dl:' + job.id;
              if (t && !p.botSeen[key] && t > Date.now() && t - Date.now() < 3 * 86400000) {
                p.botSeen[key] = 1; changed = true;
                careerBotLog(`"${job.title}" closes soon and you haven't applied yet.`, job.id, true, 'matches');
              }
            }
          });
          p.botCheckedAt = Date.now();
          if (changed) saveCareerStartProfile();
        }
        function careerBotCheckNow(){
          careerBotCheckUpdates();
          saveCareerStartProfile();
          rerenderCareerMatches(true);
        }
        function careerBotMatchActionHTML(job){
          if (!job || job.type === 'Course') return '';
          const app = jobApplication(job);
          if (app) {
            const meta = JOB_STATUS_META[app.status || 'applied'] || JOB_PIPELINE_META.applied;
            return `<div class="px-1 mb-4 -mt-2 text-xs font-semibold" style="color:${meta.color};">${Icon('check','w-3 h-3')} ${escapeHtml(meta.label)}</div>`;
          }
          if (job.applyMethod === 'website' && job.website) return '';
          const missing = careerBotMissingFor(job);
          if (missing.length) return `<div class="px-1 mb-4 -mt-2 text-xs text-gray-400">Stittch Bot needs: ${escapeHtml(missing.join(', '))}</div>`;
          return `<div class="px-1 mb-4 -mt-2"><button ${careerBotBusy ? 'disabled' : ''} onclick="careerBotApplyClick('${job.id}')" class="text-xs font-semibold px-3 py-1.5 rounded-full text-white" style="background:linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%);${careerBotBusy ? 'opacity:.6;' : ''}">Apply with Stittch Bot</button></div>`;
        }
        function careerBotDocsCardHTML(){
          const p = careerBotEnsure(); if (!p) return '';
          const rows = CAREER_BOT_DOC_SLOTS.map(s => {
            const list = careerBotDocList(s.id); const busy = careerBotDocBusy === s.id;
            const full = list.length >= CAREER_BOT_MAX_FILES;
            const sub = busy ? 'Saving…' : list.length ? `${list.length} file${list.length === 1 ? '' : 's'} added` : s.hint;
            const acc = s.id === 'idDocument' ? '.pdf,.jpg,.jpeg,.png' : '.pdf,.doc,.docx';
            return `<div class="op-prow" style="align-items:flex-start;"><span class="op-ric" style="margin-top:2px;">${opIcon('doc')}</span><span class="tx"><b>${s.label}</b><small>${sub}</small>
                ${list.map((d, i) => `<span class="op-file"><span>${escapeHtml(d.fileName)}</span><button onclick="careerViewDoc('${s.id}',${i})">View</button><button onclick="careerDocEdit('${s.id}',${i})">Edit</button><button class="r" onclick="removeCareerBotDoc('${s.id}',${i})">Remove</button></span>`).join('')}</span>
                <input type="file" multiple id="career-bot-doc-${s.id}" accept="${acc}" class="hidden" onchange="handleCareerBotDoc(event,'${s.id}')">
                ${(busy || full) ? '' : `<button class="op-link" onclick="document.getElementById('career-bot-doc-${s.id}').click()">Add</button>`}</div>`;
          }).join('');
          // The phone number was already checked (with its country code) on the last step of Match
          // with CV, so it is only shown here
          const phoneNow = normalizeIntlPhone(p.botContact.phone || p.phone);
          const phoneBlock = phoneNow.ok
            ? `<div class="flex items-center justify-between text-sm py-2"><span class="text-gray-500">Phone</span><span class="font-semibold text-gray-800">${escapeHtml(phoneNow.display)}</span></div>`
            : `<div class="text-xs mb-1" style="color:#ef4444;">Add your phone number with its country code so Stittch Bot can apply for you.</div>
               <input type="tel" value="${escapeHtml(p.botContact.phone || '')}" onchange="setCareerBotPhone(this.value)" placeholder="e.g. +233 24 123 4567" class="w-full min-w-0 bg-gray-100 flow-outline text-sm rounded-2xl px-3 py-2 mb-1" style="outline:none;">`;
          const H = (t) => `<div class="op-sec">${t}</div>`;
          return `
            <div class="mb-5">
              ${H('Your details')}
              <div class="bg-white rounded-3xl shadow-sm" style="padding:14px 16px;">
                ${phoneBlock}
                <div class="text-xs text-gray-400" style="margin:8px 0 6px;">${(p.botContact.location || '').trim() ? 'Taken from your forms. Change it here if you move.' : 'Add your city and country so applications carry your location.'}</div>
                <input type="text" value="${escapeHtml(p.botContact.location || '')}" oninput="updateCareerBotContact('location', this.value)" placeholder="City, country" class="w-full min-w-0 bg-gray-100 flow-outline text-sm rounded-2xl px-3 py-2.5" style="outline:none;">
              </div>
              ${H('Documents')}
              <div class="text-xs text-gray-400" style="margin:-4px 0 8px;">Stittch Bot uses these, plus your CV. Posts that ask for other documents are skipped until you add them.</div>
              <div>${rows}</div>
            </div>`;
        }
        function careerBotUpdatesCardHTML(){
          const p = careerBotEnsure(); if (!p || !p.botLog.length) return '';
          return `
            <div class="px-1 mb-5">
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Stittch Bot updates</div>
              ${p.botLog.slice(0, 6).map(l => `<div class="flex items-start gap-2 py-1.5"><span style="color:${NAVY};margin-top:2px;">${Icon('bot','w-3.5 h-3.5')}</span><div class="flex-1 min-w-0"><div class="text-sm text-gray-700">${escapeHtml(l.text)}</div><div class="text-xs text-gray-400">${careerPlanDateLabel(l.ts)}</div></div></div>`).join('')}
            </div>`;
        }
        // "How far you are" graph: setup progress, subscription time used, an applications funnel
        // and applications per week
        function careerProgressGraphHTML(){
          const p = careerBotEnsure(); if (!p) return '';
          const applied = allJobs().filter(j => isJobApplied(j) && j.type !== 'Course');
          const stOf = j => (jobApplication(j) || {}).status || 'applied';
          const matched = (p.matches || []).length;
          const reviewed = applied.filter(j => ['under_review','shortlisted','interview','offer','offer_accepted'].includes(stOf(j))).length;
          const short = applied.filter(j => ['shortlisted','interview','offer','offer_accepted'].includes(stOf(j))).length;
          const offers = applied.filter(j => ['offer','offer_accepted'].includes(stOf(j))).length;
          const steps = [!!p.resumeFileName, careerBotDocList('openLetter').length > 0, !!(p.botContact.phone || '').trim(), careerSubscriptionActive(), applied.length > 0];
          const pct = Math.round(steps.filter(Boolean).length / steps.length * 100);
          const sub = p.subscription;
          let subPct = 0, subText = '';
          if (sub && sub.startedAt && sub.expiresAt) {
            subPct = Math.max(0, Math.min(100, Math.round((Date.now() - sub.startedAt) / (sub.expiresAt - sub.startedAt) * 100)));
            const left = Math.max(0, Math.ceil((sub.expiresAt - Date.now()) / 86400000));
            subText = `${left} day${left === 1 ? '' : 's'} left`;
          }
          const bar = (label, n, max, color) => `
            <div style="margin-bottom:10px;">
              <div class="flex items-center justify-between text-xs" style="margin-bottom:4px;"><span class="text-gray-600">${label}</span><span class="font-bold text-gray-800">${n}</span></div>
              <div style="height:8px;border-radius:9999px;background:rgba(128,128,128,0.18);overflow:hidden;"><div style="height:100%;width:${max ? Math.round(n / max * 100) : 0}%;min-width:${n ? 6 : 0}px;border-radius:9999px;background:${color};transition:width .4s ease;"></div></div>
            </div>`;
          const top = Math.max(1, matched, applied.length);
          const cnt = (n, l) => `<div style="flex:1;text-align:center;"><div class="font-bold text-lg font-display">${n}</div><div class="text-[10px] uppercase tracking-wide text-gray-400">${l}</div></div>`;
          return `
            <div class="bg-white rounded-3xl p-4 mb-4 shadow-sm">
              <div class="flex items-center justify-between">
                <div style="font-family:'Montserrat',system-ui,sans-serif;font-weight:600;font-size:15px;color:#1f2937;">Your progress</div>
                <div class="text-xs font-bold" style="color:#1e90ff;">${pct}% set up</div>
              </div>
              <div style="height:6px;border-radius:9px;background:#e5e7eb;overflow:hidden;margin:12px 0 ${sub ? '12px' : '16px'};"><div style="height:100%;width:${pct}%;background:#1e90ff;border-radius:9px;"></div></div>
              ${sub ? `<div class="flex justify-between text-xs text-gray-500" style="margin:-2px 0 14px;"><span>Plan time used</span><span class="font-bold text-gray-800">${subText}</span></div>` : ''}
              <div class="flex">${cnt(matched, 'Matched')}${cnt(applied.length, 'Applied')}${cnt(reviewed, 'Review')}${cnt(short, 'Short-list')}${cnt(offers, 'Offers')}</div>
              ${applied.length ? `<div style="margin-top:14px;">${careerAnalyticsGraphHTML(applied)}</div>` : ''}
            </div>`;
        }

        // ---- Application submission + Paystack payment ----
        async function submitJobApplication(){
          if (!requireCompleteProfile()) return;
          const job = findJob(activeApplyJobId);
          if (!job) return;
          const d = jobApplyDraft;
          const isCourse = job.type === 'Course';

          jobApplyErrors = { fullName:'', email:'', phone:'', dob:'', location:'' };
          if (!d.fullName.trim()) {
            jobApplyErrors.fullName = 'Please add your full name.';
          } else if (!isValidName(d.fullName.trim())) {
            jobApplyErrors.fullName = 'Enter a valid full name (letters, spaces, hyphens, and apostrophes only).';
          }
          if (!d.email.trim()) {
            jobApplyErrors.email = 'Please add your email.';
          } else if (!isValidEmail(d.email.trim())) {
            jobApplyErrors.email = 'Enter a valid email address (e.g. you@example.com).';
          }
          // Contact details are mandatory for in-app applications: the poster needs a way to reach
          // the applicant, so a phone number (alongside the email above) is required
          if (!d.phone || !d.phone.trim()) {
            jobApplyErrors.phone = 'Please add your phone number so the poster can reach you.';
          } else if (!isValidPhone(d.phone.trim())) {
            jobApplyErrors.phone = 'Enter a valid phone number (7-15 digits, e.g. +233 24 123 4567).';
          }

          // Date of birth is typed as DD/MM/YYYY (digits get their slashes automatically) and must
          // be a real date that isn't in the future
          if (!d.dob || !d.dob.trim()) {
            jobApplyErrors.dob = 'Please add your date of birth.';
          } else {
            const dobParsed = parseTypedDateDDMMYYYY(d.dob.trim(), { allowFuture: false });
            if (dobParsed.error || !dobParsed.iso) jobApplyErrors.dob = dobParsed.error || 'Please enter your date of birth as DD/MM/YYYY.';
            else d.dobIso = dobParsed.iso;
          }
          if (!d.location || !d.location.trim()) {
            jobApplyErrors.location = 'Please add your location (city, country).';
          }

          if (jobApplyErrors.fullName || jobApplyErrors.email || jobApplyErrors.phone || jobApplyErrors.dob || jobApplyErrors.location) {
            if (!isCourse) jobApplyStep = 1;
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = jobApplyHTML();
            return;
          }

          if (!isCourse) {
            const firstMissing = jobApplyValidateAnswers(job);
            if (firstMissing) {
              jobApplyStep = 2;
              const ov = document.getElementById('overlay');
              if (ov) ov.innerHTML = jobApplyHTML();
              const el = document.getElementById('job-apply-q-' + firstMissing);
              if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
              return;
            }
          }

          careerRememberLocation(d.location);

          // The poster/admin decides, per opportunity, which documents are mandatory
          if (!isCourse) {
            const allRequired = ['resume'].concat((job.requiredDocs || []).filter(id => id !== 'resume'));
            const missing = allRequired.filter(id => !d.documents[id]);
            if (missing.length) {
              jobApplyStep = 2; jobApplyRerender();
              const labels = missing.map(id => oppDocLabel(id)).join(', ');
              openAppAlertModal(`Please attach the required document(s): ${labels}.`);
              return;
            }
          }

          if (isCourse && job.priceType === 'paid') {
            startPaystackPayment(job);
            return;
          }

          let docsPayload = null;
          if (!isCourse) {
            jobApplySubmitBusy = true;
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = jobApplyHTML();
            docsPayload = await uploadJobApplyDocuments(job.id);
            jobApplySubmitBusy = false;
            const attached = Object.values(docsPayload.documents || {}).concat(docsPayload.additionalDocuments || []);
            const failed = attached.filter(d => !d.url && !d.path && !d.dataUrl);
            if (failed.length) {
              const ov2 = document.getElementById('overlay');
              if (ov2) ov2.innerHTML = jobApplyHTML();
              const why = failed.map(d => d.error).filter(Boolean)[0];
              openAppAlertModal(`We couldn't upload ${failed.map(d => d.fileName).join(', ')}. ${why ? 'Reason: ' + why + '. ' : ''}Check your connection and try again, or attach a smaller file.`);
              return;
            }
          }

          if (docsPayload && !isCourse) await careerSyncApplyDocsToVault(d, docsPayload);
          completeJobApplication(job, docsPayload);
        }

        // Documents a person attaches to an application also land in Documents, with their text read,
        // so Stittch Bot (and its AI) can reuse them on the next post
        const CAREER_APPLY_DOC_SLOT = { applicationLetter: 'openLetter', coverLetter: 'openLetter', transcript: 'transcript', portfolio: 'portfolio', idDocument: 'idDocument' };
        async function careerSyncApplyDocsToVault(draft, payload){
          const p = careerBotEnsure(); if (!p || !payload || !draft) return;
          try {
            let changed = false;
            const addFile = async (slot, entry, rec) => {
              if (!entry || !entry.file || !rec) return;
              const list = careerBotDocList(slot).slice();
              if (list.some(x => x.fileName === rec.fileName) || list.length >= CAREER_BOT_MAX_FILES) return;
              const text = await extractCareerStartResumeText(entry.file);
              const vrec = { fileName: rec.fileName, url: rec.url || '', text: String(text || '').slice(0, 6000), addedAt: Date.now() };
              if (!vrec.url) { if (!rec.dataUrl) return; vrec.dataUrl = rec.dataUrl; }
              list.push(vrec); p.botDocs[slot] = list; changed = true;
            };
            const docs = payload.documents || {};
            for (const docId of Object.keys(docs)) {
              const entry = (draft.documents || {})[docId]; const rec = docs[docId];
              if (docId === 'resume') {
                if (!p.resumeFileName && entry && entry.file && rec && (rec.url || rec.dataUrl)) {
                  p.resumeFileName = rec.fileName; p.resumeText = await extractCareerStartResumeText(entry.file); p.resumeDataUrl = rec.url || rec.dataUrl; changed = true;
                }
                continue;
              }
              const slot = CAREER_APPLY_DOC_SLOT[docId]; if (slot) await addFile(slot, entry, rec);
            }
            const extras = payload.additionalDocuments || [];
            for (let i = 0; i < extras.length; i++) await addFile('otherDocument', (draft.additionalDocuments || [])[i], extras[i]);
            if (changed) saveCareerStartProfile();
          } catch (e) { console.warn('Could not copy application documents into Documents:', e); }
        }
        async function completeJobApplication(job, docsPayload){
          jobApplySubmitBusy = true;
          const ov0 = document.getElementById('overlay'); if (ov0 && currentOverlayKind === 'jobApply') ov0.innerHTML = jobApplyHTML();
          const ok = await finalizeJobApplication(job.id, docsPayload);
          jobApplySubmitBusy = false;
          if (!ok) { const ov1 = document.getElementById('overlay'); if (ov1 && currentOverlayKind === 'jobApply') ov1.innerHTML = jobApplyHTML(); return; }
          if (job.type !== 'Course' && !(job.applyMethod === 'website' && job.website)) {
            jobApplySent = { at: Date.now(), docs: Object.keys((docsPayload && docsPayload.documents) || {}).length + ((docsPayload && docsPayload.additionalDocuments) || []).length };
            jobApplyClearDraft(job.id); resetJobApplyDraft(); jobApplyStep = 4; jobApplyRerender(true); return;
          }
          resetJobApplyDraft();
          if (job.type === 'Course') {
            goToJobCourse(job.id);
          } else {
            openJobDetail(job.id);
          }
        }

        const PAYSTACK_PUBLIC_KEY = 'pk_live_f1ac7bbd6ae40d2ee67545b02e89ad4cd66e9c5c';
        let jobApplyPaymentBusy = false;
        // Set while the applicant's attached documents are uploading, right before the application
        // is finalized
        let jobApplySubmitBusy = false;
        let _paystackScriptPromise = null;

        function loadPaystackScript(){
          if (window.PaystackPop) return Promise.resolve();
          if (_paystackScriptPromise) return _paystackScriptPromise;
          _paystackScriptPromise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://js.paystack.co/v1/inline.js';
            s.onload = () => resolve();
            s.onerror = () => { _paystackScriptPromise = null; reject(new Error('Failed to load Paystack.')); };
            document.head.appendChild(s);
          });
          return _paystackScriptPromise;
        }

        function parseCoursePriceForPaystack(priceStr){
          const str = (priceStr || '').trim();
          const match = str.match(/[\d,]+(\.\d+)?/);
          const amount = match ? parseFloat(match[0].replace(/,/g, '')) : 0;
          const currency = /\$|USD/i.test(str) ? 'USD' : 'GHS';
          return { amount, currency, subunit: Math.round(amount * 100) };
        }

        async function startPaystackPayment(job){
          const d = jobApplyDraft;
          const { subunit, currency } = parseCoursePriceForPaystack(job.price);
          if (!isStitchTestAccount() && (!subunit || subunit <= 0)) {
            openAppAlertModal("This course's enrollment fee isn't set up correctly. Please contact the organizer.", 'Payment unavailable');
            return;
          }


          jobApplyPaymentBusy = true;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = jobApplyHTML();

          try {
            await loadPaystackScript();
          } catch (err) {
            jobApplyPaymentBusy = false;
            const ov2 = document.getElementById('overlay');
            if (ov2) ov2.innerHTML = jobApplyHTML();
            openAppAlertModal('Could not load the payment popup. Check your connection and try again.', 'Payment unavailable');
            return;
          }

          function closeCoursePaystackPopup(fromPopState){
            teardownPaystackPopup(fromPopState);
            jobApplyPaymentBusy = false;
            const ovClose = document.getElementById('overlay');
            if (ovClose) ovClose.innerHTML = jobApplyHTML();
          }

          const reference = 'stitch_' + job.id + '_' + Date.now();
          const handler = window.PaystackPop.setup({
            key: PAYSTACK_PUBLIC_KEY,
            email: d.email.trim(),
            amount: subunit,
            currency: currency,
            ref: reference,
            metadata: {
              job_id: job.id,
              user_id: currentUserId || '',
              job_title: job.title,
              full_name: d.fullName.trim(),
              phone: d.phone ? d.phone.trim() : '',
            },
            callback: function(response){
              popModalBackHandler(false);
              // A course: the receipt sheet opens straight away on "Preparing your receipt"
              if (job.type === 'Course' && typeof window.payCoursePending === 'function') { try { window.payCoursePending(); } catch (e) {} }
              verifyPaystackAndEnroll(job, response.reference);
            },
            onClose: function(){
              closeCoursePaystackPopup(false);
            }
          });
          pushModalBackHandler(closeCoursePaystackPopup);
          handler.openIframe();
        }

        async function verifyPaystackAndEnroll(job, reference){
          try {
            const accessToken = await getAuthAccessToken();
            if (!accessToken) throw new Error('You need to be signed in to complete payment: please log in again.');
            const res = await fetch(`https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/paystack-verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + accessToken,
                'apikey': SUPABASE_ANON_KEY
              },
              body: JSON.stringify({ reference })
            });
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Payment verification failed (' + res.status + ')');
            if (!data.verified) throw new Error('We could not confirm this payment. If you were charged, contact support with reference ' + reference + '.');

            jobApplyPaymentBusy = false;
            await completeJobApplication(job);
            if (job.type === 'Course') showCourseReceipt(job, reference, data);
          } catch (err) {
            jobApplyPaymentBusy = false;
            if (job.type === 'Course' && typeof window.payCloseReceipt === 'function') { try { window.payCloseReceipt(true); } catch (e) {} }
            const ov = document.getElementById('overlay');
            if (ov) ov.innerHTML = jobApplyHTML();
            window.reportError && window.reportError(err, { call: 'verifyPaystackAndEnroll', jobId: job.id });
            openAppAlertModal(err.message || 'Payment verification failed. Please try again.', 'Payment not confirmed');
          }
        }

        // The printed receipt for a course, the same ticket token purchases use. "Start the course" opens the next lesson.
        function showCourseReceipt(job, reference, data){
          if (typeof window.payShowCourseReceipt !== 'function') return;
          const pr = parseCoursePriceForPaystack(job.price);
          const c = (typeof allCourses !== 'undefined' && job.courseId) ? allCourses.find(x => x.id === job.courseId) : null;
          const d = data || {};
          window.payShowCourseReceipt({
            title: (c && c.title) || job.title || 'Course',
            by: (c && (c.instructor || c.creatorName)) || stitchOrgName(job.org) || '',
            img: (c && c.photo) || job.coverImage || '',
            amount: (pr.subunit || 0) / 100,
            currency: pr.currency || 'GHS',
            reference: reference,
            method: d.channel || d.method || '',
            at: Date.now(),
            onStart: c ? function(){ try { const nx = courseNextItem(c); if (nx) openCourseItemDetail(c.id, nx.id); } catch (e) {} } : null
          });
        }

        let jobApplyStep = 1;
        let jobApplySent = null;
        function jobApplyHTML(){
          const job = findJob(activeApplyJobId);
          if (!job) return `${overlayHeader('Apply', '20px', null, null, { deskCrumb: [['Jobs', "closeOverlay()"], ['Apply']] })}<div class="p-5 text-center text-gray-400 text-sm">This listing is no longer available.</div>`;
          const isCourse = job.type === 'Course';
          const busy = jobApplyPaymentBusy || jobApplySubmitBusy;
          const header = menuOverlayHeader(isCourse ? 'Enroll' : 'Apply', false, 'toggleJobApplyMenu', '', { center: true, shortDashes: false, menuIcon: 'dashesMid', deskCrumb: [[isCourse ? 'Courses' : 'Jobs', "closeOverlay()"], [isCourse ? 'Enroll' : 'Apply']] });
          const mini = `<div class="op-row" style="padding-top:2px;"><span class="tx"><b>${escapeHtml(job.title)}</b><small>${isCourse ? escapeHtml(stitchOrgName(job.org)) : escapeHtml([job.org, (job.deadline || '').replace(/^Deadline\s+/i, 'closes ')].filter(Boolean).join(', '))}</small></span></div>`;
          const step = n => `<div class="op-step"><span class="op-pill op-tab on">Step ${n} of 3</span><span class="op-sub">${['Your details', 'Questions and documents', 'Check and send'][n - 1]}</span></div>`;
          const details = `${jobApplyFieldRow('Full name', 'fullName', 'e.g. Ama Konadu')}${jobApplyFieldRow('Email', 'email', 'e.g. you@email.com', 'email')}${jobApplyFieldRow('Phone', 'phone', 'e.g. 024 123 4567', 'tel')}${jobApplyDobRow()}${jobApplyFieldRow('Location', 'location', 'e.g. Accra, Ghana')}`;
          const foot = (btns) => `<div class="op-foot">${btns}</div>`;
          let body, footer;
          if (isCourse) {
            body = `${mini}<div class="op-body" style="margin:8px 0 6px;">${job.priceType === 'paid' ? `Enrollment fee: <b>${escapeHtml(job.price || '')}</b>. No application needed: enroll and pay to get started.` : 'Free to enroll. No application needed.'}</div><div class="op-lbl">Your details</div>${details}`;
            footer = foot(`<button class="op-btn" ${busy ? 'disabled' : ''} onclick="submitJobApplication()">${busy ? 'Please wait...' : (job.priceType === 'paid' ? 'Continue to payment' : 'Enroll for free')}</button>`);
          } else if (jobApplyStep === 4 && jobApplySent) {
            const S = jobApplySent;
            body = `<div style="text-align:center;margin:40px 0 6px;"><div class="op-title">Application sent</div><div class="op-sub" style="margin-top:6px;">${escapeHtml(job.org || 'The poster')} has your application and has been told.</div></div>
              <div class="cxq-card op-card"><div class="top"><span class="tx"><b>Applied</b><small>We'll let you know when the poster reviews it</small></span><span class="pc">1<i>/5</i></span></div>
                <div class="op-track"><i style="width:10%"></i></div>
                <div class="row"><div class="cell"><b>${escapeHtml(fmtJobDate(S.at))}</b><span>Sent</span></div><div class="cell"><b>${S.docs}</b><span>${S.docs === 1 ? 'Document' : 'Documents'}</span></div><div class="cell"><b>${escapeHtml(((job.deadline || '').replace(/^Deadline\s+/i, '').split(',')[0]) || '—')}</b><span>Closes</span></div></div>
                ${opActs([`<button class="act" onclick="jobApplyDone(true)">Track it</button>`, `<button class="act" onclick="jobApplyDone(false)">More like this</button>`])}</div>`;
            footer = foot(`<button class="op-btn" onclick="jobApplyDone(true)">Done</button>`);
          } else if (jobApplyStep === 1) {
            body = `${step(1)}${mini}${details}`;
            footer = foot(`<button class="op-btn" onclick="jobApplyNext()">Continue</button>`);
          } else if (jobApplyStep === 2) {
            body = `${step(2)}${jobApplyQuestionsHTML(job)}${jobApplyDocumentsHTML(job)}`;
            footer = foot(`<button class="op-btn sec" style="width:96px;flex-shrink:0;" onclick="jobApplyBack()">Back</button><button class="op-btn" onclick="jobApplyNext()">Continue</button>`);
          } else {
            const d = jobApplyDraft;
            const nDocs = Object.keys(d.documents || {}).length + (d.additionalDocuments || []).length;
            const nAns = Object.values(d.answers || {}).filter(v => String(v || '').trim()).length;
            body = `${step(3)}
              <div class="cxq-card op-card"><div class="top"><span class="tx"><b>${escapeHtml(job.title)}</b><small>${escapeHtml(job.org || '')}, goes straight to the poster</small></span></div>
                <div class="row"><div class="cell"><b>${escapeHtml((d.fullName || '').split(' ')[0] || '—')}</b><span>Your details</span></div><div class="cell"><b>${nAns}</b><span>${nAns === 1 ? 'Answer' : 'Answers'}</span></div><div class="cell"><b>${nDocs}</b><span>${nDocs === 1 ? 'Document' : 'Documents'}</span></div></div>
                ${opActs([`<button class="act" onclick="jobApplyGo(1)">Edit details</button>`, `<button class="act" onclick="jobApplyGo(2)">Edit answers</button>`])}</div>
              ${oppApplyConfig(job) ? '' : `<div class="op-lbl">Cover note (optional)</div><textarea oninput="updateJobApplyField('letterText', this.value)" placeholder="A short note to the poster..." rows="4" class="op-in bg-transparent">${escapeHtml(d.letterText || '')}</textarea>`}
              <div class="op-sub" style="margin-top:14px;line-height:1.5;">The poster sees your name, contact details, answers and documents. You can follow your application and withdraw it at any time.</div>`;
            footer = foot(`<button class="op-btn sec" style="width:96px;flex-shrink:0;" onclick="jobApplyBack()">Back</button><button class="op-btn" ${busy ? 'disabled' : ''} onclick="submitJobApplication()">${busy ? 'Sending...' : 'Send application'}</button>`);
          }
          return `${header}<div class="flex-1 overflow-y-auto px-5 op-pg op-apply" style="padding-bottom:110px;">${body}</div>${footer}`;
        }
        function jobApplyRerender(top){ const ov = document.getElementById('overlay'); if (ov && currentOverlayKind === 'jobApply') { ov.innerHTML = jobApplyHTML(); if (top) { const sc = ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = 0; } } }
        function jobApplyGo(n){ jobApplyStep = n; jobApplySaveDraft(true); jobApplyRerender(true); }
        function jobApplyBack(){ jobApplyGo(Math.max(1, jobApplyStep - 1)); }
        function jobApplyCheckDetails(){
          const d = jobApplyDraft;
          jobApplyErrors = { fullName:'', email:'', phone:'', dob:'', location:'' };
          if (!d.fullName.trim()) jobApplyErrors.fullName = 'Please add your full name.';
          else if (!isValidName(d.fullName.trim())) jobApplyErrors.fullName = 'Enter a valid full name (letters, spaces, hyphens, and apostrophes only).';
          if (!d.email.trim()) jobApplyErrors.email = 'Please add your email.';
          else if (!isValidEmail(d.email.trim())) jobApplyErrors.email = 'Enter a valid email address (e.g. you@example.com).';
          if (!d.phone || !d.phone.trim()) jobApplyErrors.phone = 'Please add your phone number so the poster can reach you.';
          else if (!isValidPhone(d.phone.trim())) jobApplyErrors.phone = 'Enter a valid phone number (7-15 digits, e.g. +233 24 123 4567).';
          if (!d.dob || !d.dob.trim()) jobApplyErrors.dob = 'Please add your date of birth.';
          else { const p = parseTypedDateDDMMYYYY(d.dob.trim(), { allowFuture: false }); if (p.error || !p.iso) jobApplyErrors.dob = p.error || 'Please enter your date of birth as DD/MM/YYYY.'; else d.dobIso = p.iso; }
          if (!d.location || !d.location.trim()) jobApplyErrors.location = 'Please add your location (city, country).';
          return !Object.values(jobApplyErrors).some(Boolean);
        }
        function jobApplyNext(){
          const job = findJob(activeApplyJobId); if (!job) return;
          if (jobApplyStep === 1) { if (!jobApplyCheckDetails()) { jobApplyRerender(); return; } return jobApplyGo(2); }
          if (jobApplyStep === 2) {
            const firstMissing = jobApplyValidateAnswers(job);
            if (firstMissing) { jobApplyRerender(); const el = document.getElementById('job-apply-q-' + firstMissing); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
            const missing = ['resume'].concat((job.requiredDocs || []).filter(id => id !== 'resume')).filter(id => !jobApplyDraft.documents[id]);
            if (missing.length) { openAppAlertModal('Please attach: ' + missing.map(id => id === 'resume' ? 'CV' : oppDocLabel(id)).join(', ') + '.'); return; }
            return jobApplyGo(3);
          }
        }
        function jobApplyDone(track){
          const id = activeApplyJobId; jobApplySent = null; jobApplyStep = 1;
          if (track) openJobDetail(id); else { closeOverlay(); try { jobsSubTab('all'); } catch (e) {} }
        }
        // ---- Saved application drafts (everything typed; files have to be added again) ----
        function jobApplyDraftKey(id){ return 'stx-applydraft-' + (currentUserId || 'guest') + '-' + (id || activeApplyJobId); }
        function jobApplySaveDraft(quiet){
          if (!activeApplyJobId) return;
          const d = jobApplyDraft;
          const keep = { fullName: d.fullName, email: d.email, phone: d.phone, dob: d.dob, dobIso: d.dobIso, location: d.location, letterText: d.letterText, answers: d.answers || {}, step: jobApplyStep, at: Date.now() };
          try { localStorage.setItem(jobApplyDraftKey(), JSON.stringify(keep)); } catch (e) {}
          if (!quiet) openAppAlertModal('Saved. Come back to this listing and tap Apply to carry on where you left off. Files you attached will need adding again.');
        }
        function jobApplyLoadDraft(id){
          try { const raw = localStorage.getItem(jobApplyDraftKey(id)); if (!raw) return false; const k = JSON.parse(raw);
            ['fullName','email','phone','dob','dobIso','location','letterText'].forEach(f => { if (k[f]) jobApplyDraft[f] = k[f]; });
            jobApplyDraft.answers = k.answers || {}; jobApplyStep = Math.min(3, Math.max(1, k.step || 1)); return true; } catch (e) { return false; }
        }
        function jobApplyClearDraft(id){ try { localStorage.removeItem(jobApplyDraftKey(id)); } catch (e) {} }
        function jobApplyUseSavedDocs(){
          const p = (typeof careerStartProfile !== 'undefined' && careerStartProfile) || null;
          if (!p || !p.resumeFileName || !p.resumeDataUrl) { openAppAlertModal("You don't have a saved CV yet. Add one in Career > Documents and it will be ready for every application."); return; }
          jobApplyDraft.documents.resume = { fileName: p.resumeFileName, saved: p.resumeDataUrl };
          if (jobApplyStep < 2) jobApplyStep = 2;
          jobApplyRerender(true);
        }
        function closeOpMenu(){ const m = document.getElementById('op-menu'); if (m) m.remove(); }
        function openOpMenu(title, rows){
          closeOpMenu();
          const w = document.createElement('div'); w.id = 'op-menu'; w.className = 'op-menu';
          w.innerHTML = courseOptionsSheetHTML(rows, title, 'closeOpMenu');
          document.body.appendChild(w);
        }
        function toggleJobApplyMenu(){
          if (document.getElementById('op-menu')) return closeOpMenu();
          const job = findJob(activeApplyJobId); if (!job) return;
          if (job.type === 'Course') return openOpMenu('Enroll', [{ onclick: `closeOpMenu();openJobDetail('${job.id}')`, icon: 'doc', label: 'View the listing' }]);
          openOpMenu('Application', [
            { onclick: 'closeOpMenu();jobApplySaveDraft()', icon: 'bookmark', label: 'Save and finish later' },
            { onclick: `closeOpMenu();jobApplySaveDraft(true);openJobDetail('${job.id}')`, icon: 'doc', label: 'View the listing' },
            { onclick: 'closeOpMenu();jobApplyUseSavedDocs()', icon: 'refresh', label: 'Use my saved CV' },
            { onclick: `closeOpMenu();openAppConfirmModal('Clear this application?', 'Everything you typed and attached here will be removed.', 'Clear', function(){ jobApplyClearDraft(); resetJobApplyDraft(); jobApplyStep = 1; jobApplyRerender(true); })`, icon: 'trash', label: 'Clear this application', red: true }
          ]);
        }

        const oppTypes = ['Job','Internship','Part-time','Scholarship','Course','Other'];
        const oppModes = ['Online','On-site'];
        // Icons for the option chips in the post form (same icon set as the onboarding chips)
        const OPP_TYPE_ICONS = { 'Job':'briefcase', 'Internship':'graduate', 'Part-time':'clock', 'Scholarship':'trophy', 'Course':'book', 'Other':'gridOutline' };
        const OPP_GENDER_ICONS = { any:'users', male:'user', female:'user' };
        // applyMethod 'inapp' (the default) means applications go straight to the poster and
        // admins inside Stittch
        let newOppDraft = { title:'', org:'', type:'', mode:'', location:'', place:'', duration:'', deadline:'', deadlineDate:'', deadlineDateTyped:'', description:'', applyMethod:'', email:'', website:'', requiredDocs:[], gender:'', priceType:'', price:'', coverImage:'', extra:{}, roles:[], roleInput:'' };
        let newOppEditingId = null;

        function resetNewOppDraft(){
          newOppDraft = { title:'', org:'', type:'', mode:'', location:'', place:'', duration:'', deadline:'', deadlineDate:'', deadlineDateTyped:'', description:'', applyMethod:'', email:'', website:'', requiredDocs:[], gender:'', priceType:'', price:'', coverImage:'', extra:{}, roles:[], roleInput:'' };
        }

        function rerenderPostOpportunity(){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const sc = ov.querySelector('.overflow-y-auto');
          const top = sc ? sc.scrollTop : 0;
          ov.innerHTML = postOpportunityHTML();
          if (top) { const sc2 = ov.querySelector('.overflow-y-auto'); if (sc2) sc2.scrollTop = top; }
        }

        function handleOppCoverSelect(event){
          const file = event.target.files && event.target.files[0];
          if (!file) { event.target.value = ''; return; }
          if (!validateOrRejectFile(event.target, file, 'coverImage')) return;
          event.target.value = '';
          const reader = new FileReader();
          reader.onload = function(ev){
            // Shrink right away (max 1280px, JPEG) so a 5-8 MB photo never ends up in the draft or the
            // row
            compressImageDataUrl(ev.target.result, 1280, 0.82)
              .then(function(small){ newOppDraft.coverImage = small; window.__oppCoverErr = false; })
              .catch(function(){ openAppAlertModal('We could not open that picture. Please try a JPG or PNG.'); })
              .then(function(){ rerenderPostOpportunity(); });
          };
          reader.readAsDataURL(file);
        }

        function oppCoverFieldHTML(){
          const c = newOppDraft.coverImage, pick = "document.getElementById('opp-cover-input').click()";
          return `${OPP_COV_CSS}<div class="mb-4"><label class="pa-lab">Photo (optional)</label>
            ${c ? `<div class="op-cov"><img src="${escapeHtml(c)}" alt="Your photo"></div><div class="op-covbtns"><button type="button" class="auth-intent-chip" onclick="${pick}"><span>Change</span></button><button type="button" class="auth-intent-chip" onclick="clearOppCover()"><span>Remove</span></button></div>`
              : `<button type="button" class="op-covadd" onclick="${pick}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.500" y="4.500" width="17" height="15" rx="3.500"/><circle cx="8.800" cy="9.600" r="1.600"/><path d="m4 17 4.600-4.300 3.200 2.900 3.700-4 4.900 5"/></svg>Add a photo</button>`}
            <div class="pa-hint" style="margin-top:8px;">People see it when they open your post. It does not show in the list.</div></div>`;
        }
        function clearOppCover(){
          newOppDraft.coverImage = '';
          rerenderPostOpportunity();
        }
        function pickOppCoverColor(key){
          newOppDraft.coverImage = coverPatternDataUrl(key);
          window.__oppCoverErr = false;
          try { if (window.haptic) window.haptic('light'); } catch (e) {}
          rerenderPostOpportunity();
        }

        function openPostOpportunity(){
          if (!canCurrentUserPost()) { openPosterApplicationForm(); return; }
          resetNewOppDraft();
          newOppEditingId = null; newOppPage = 0; newOppDraftId = null;
          openOverlay('postOpportunity');
        }

        function openEditOpportunity(id){
          const job = findJob(id);
          if (!job || !canCurrentUserManageJob(job)) return;
          jobDetailMenuOpen = false;
          newOppDraft = oppDraftFromJob(job);
          newOppEditingId = id; newOppPage = 0; newOppDraftId = null;
          openOverlay('postOpportunity');
          if (job._coverStripped && !job.coverImage) oppEnsureCover(id).then(() => { if (!job.coverImage) return; delete job._coverStripped; if (newOppEditingId === id && !newOppDraft.coverImage && currentOverlayKind === 'postOpportunity') { newOppDraft.coverImage = job.coverImage; if (newOppPage === 0 && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) rerenderPostOpportunity(); } });
        }
        function oppDraftFromJob(job){
          return {
            title: job.title || '',
            org: job.org || '',
            type: job.type || 'Job',
            mode: job.mode || 'On-site',
            location: job.location || '',
            place: job.place || '',
            duration: job.duration || '',
            deadline: (job.type === 'Course' ? (job.deadline === 'Self-paced' ? '' : (job.deadline || '')) : (job.deadline || '').replace(/^Deadline /, '')),
            deadlineDate: job.deadlineDate || '',
            deadlineDateTyped: isoToTypedDate(job.deadlineDate || ''),
            description: job.description || '',
            applyMethod: (job.applyMethod === 'website' || job.website) ? 'website' : 'inapp',
            email: job.email || '',
            website: job.website || '',
            requiredDocs: job.requiredDocs || [],
            gender: job.gender || 'any',
            priceType: job.priceType || 'free',
            price: (job.priceType === 'paid' ? (job.price || '') : ''),
            coverImage: job.coverImage || '',
            roles: Array.isArray(job.roles) ? job.roles.slice() : [],
            roleInput: '',
            extra: (Array.isArray(job.details) ? job.details.reduce((o, x) => { if (x && x.key) o[x.key] = x.value; return o; }, {}) : {}),
          };
        }
        // ---- New listing: menu, drafts, preview, copy ----
        let newOppDraftId = null;
        function oppDraftsKey(){ return 'stx-oppdrafts-' + (currentUserId || 'guest'); }
        function oppDraftsAll(){ try { return JSON.parse(localStorage.getItem(oppDraftsKey()) || '[]') || []; } catch (e) { return []; } }
        function oppDraftsPut(list){ try { localStorage.setItem(oppDraftsKey(), JSON.stringify(list.slice(0, 20))); } catch (e) { openAppAlertModal("Couldn't save the draft on this phone. Try removing the cover picture."); return false; } return true; }
        function oppDraftRemove(id){ if (!id) return; oppDraftsPut(oppDraftsAll().filter(x => x.id !== id)); }
        function saveNewOppDraft(){
          const d = newOppDraft;
          if (!(d.title || '').trim() && !(d.description || '').trim()) { openAppAlertModal('Add a title first, then save it as a draft.'); return; }
          const list = oppDraftsAll().filter(x => x.id !== newOppDraftId);
          newOppDraftId = newOppDraftId || ('d' + Date.now());
          list.unshift({ id: newOppDraftId, at: Date.now(), page: newOppPage, draft: d });
          if (!oppDraftsPut(list)) return;
          if (typeof showToast === 'function') showToast('Saved to your drafts');
          resetNewOppDraft(); newOppDraftId = null; closeOverlay();
          try { if (typeof dashboardTab !== 'undefined') { posterListTab = 'drafts'; } } catch (e) {}
        }
        function openOppDraft(id){
          const rec = oppDraftsAll().find(x => x.id === id); if (!rec) return;
          resetNewOppDraft(); Object.assign(newOppDraft, rec.draft || {});
          newOppEditingId = null; newOppDraftId = id; newOppPage = Math.min(2, Math.max(0, rec.page || 0));
          openOverlay('postOpportunity');
        }
        function deleteOppDraft(id){
          openAppConfirmModal('Delete this draft?', 'It will be removed from this phone.', 'Delete', function(){ oppDraftRemove(id); const ov = document.getElementById('overlay'); if (ov && currentOverlayKind === 'posterDashboard') ov.innerHTML = posterDashboardHTML(); });
        }
        function toggleNewOppMenu(){
          if (document.getElementById('op-menu')) return closeOpMenu();
          const rows = [];
          if (!newOppEditingId) rows.push({ onclick: 'closeOpMenu();saveNewOppDraft()', icon: 'bookmark', label: 'Save as draft' });
          rows.push({ onclick: 'closeOpMenu();previewNewOpp()', icon: 'eye', label: 'Preview as an applicant' });
          if (!newOppEditingId && myPostedJobs().length) rows.push({ onclick: 'closeOpMenu();copyFromOldListing()', icon: 'copy', label: 'Copy from an old listing' });
          rows.push({ onclick: `closeOpMenu();openAppConfirmModal('${newOppEditingId ? 'Discard changes?' : 'Discard listing?'}', '${newOppEditingId ? 'Your listing stays as it was.' : 'Everything you filled in here will be removed.'}', 'Discard', function(){ ${newOppEditingId ? '' : 'oppDraftRemove(newOppDraftId); '}newOppDraftId = null; resetNewOppDraft(); closeOverlay(); })`, icon: 'trash', label: newOppEditingId ? 'Discard changes' : 'Discard listing', red: true });
          openOpMenu(newOppEditingId ? 'Edit listing' : 'New listing', rows);
        }
        function copyFromOldListing(){
          const jobs = myPostedJobs();
          openOpMenu('Copy from', jobs.slice(0, 12).map(j => ({ onclick: `closeOpMenu();copyOppInto('${j.id}')`, icon: 'copy', label: escapeHtml(j.title || 'Listing') })));
        }
        function copyOppInto(id){
          const j = findJob(id); if (!j) return;
          const keep = oppDraftFromJob(j);
          keep.deadlineDate = ''; keep.deadlineDateTyped = ''; keep.deadline = j.type === 'Course' ? keep.deadline : '';
          newOppDraft = keep; newOppPage = 0; rerenderPostOpportunity();
          const ov = document.getElementById('overlay'); const sc = ov && ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = 0;
          if (typeof showToast === 'function') showToast('Copied. Set a new closing date in step 2');
        }
        function closeOppPreview(){ const e = document.getElementById('op-preview'); if (e) e.remove(); }
        function previewNewOpp(){
          const d = newOppDraft, isCourse = d.type === 'Course';
          const job = { id: '__preview', title: d.title || 'Untitled listing', org: d.org || '', type: d.type || 'Job', mode: d.mode || '', location: d.location || '', place: d.place || '', duration: d.duration || '',
            deadline: isCourse ? (d.deadline || 'Self-paced') : (d.deadlineDate ? 'Deadline ' + formatISODateForDisplay(d.deadlineDate) : ''), deadlineDate: d.deadlineDate || '', description: d.description || '',
            requiredDocs: d.requiredDocs || [], roles: d.roles || [], details: (function(){ try { return oppPostDetails(); } catch (e) { return []; } })(), applicants: [], applyMethod: d.applyMethod || 'inapp', website: d.website || '', priceType: d.priceType, price: d.price, coverImage: d.coverImage || '' };
          let body = ''; try { body = jobDetailBodyHTML(job); } catch (e) { body = `<div class="op-body">${escapeHtml(job.description)}</div>`; }
          const w = document.createElement('div'); w.id = 'op-preview'; w.className = 'op-preview';
          w.innerHTML = `<div class="op-prev-top"><span class="op-sub">Preview: how applicants see it</span><button class="op-link" onclick="closeOppPreview()">Close</button></div>
            <div class="op-prev-body op-pg">${oppCoverHTML(job.coverImage, job.title)}<div class="op-title" style="margin-top:6px;">${escapeHtml(job.title)}</div><div class="op-sub" style="margin-bottom:10px;">${escapeHtml(job.org)}</div>${body}</div>`;
          document.body.appendChild(w);
        }

        function setNewOppGender(g){ newOppDraft.gender = g; rerenderPostOpportunity(); }
        function setNewOppPriceType(priceType){
          newOppDraft.priceType = priceType;
          rerenderPostOpportunity();
        }

        function setNewOppApplyMethod(method){
          newOppDraft.applyMethod = method;
          rerenderPostOpportunity();
        }

        // Poster/admin picks which documents an applicant must attach before they can submit
        function toggleNewOppRequiredDoc(id){
          const idx = newOppDraft.requiredDocs.indexOf(id);
          if (idx === -1) newOppDraft.requiredDocs.push(id); else newOppDraft.requiredDocs.splice(idx, 1);
          rerenderPostOpportunity();
        }

        function addNewOppCustomDoc(){
          const input = document.getElementById('opp-custom-doc-input');
          const raw = (input ? input.value : newOppCustomDocText) || '';
          // Letters, numbers, spaces and a few separators only, so the name is safe everywhere it is shown
          const label = raw.replace(/[^\p{L}\p{N} ,.()_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
          if (!label) { openAppAlertModal('Type the name of the document you want applicants to attach.'); return; }
          const id = OPP_CUSTOM_DOC_PREFIX + label;
          const lower = label.toLowerCase();
          const clash = OPP_DOC_TYPES.some(t => t.label.toLowerCase() === lower)
            || newOppDraft.requiredDocs.some(d => String(d).toLowerCase() === id.toLowerCase());
          if (clash) { openAppAlertModal('That document is already on the list.'); return; }
          const customCount = newOppDraft.requiredDocs.filter(d => String(d).indexOf(OPP_CUSTOM_DOC_PREFIX) === 0).length;
          if (customCount >= OPP_CUSTOM_DOC_MAX) { openAppAlertModal(`You can add up to ${OPP_CUSTOM_DOC_MAX} other documents.`); return; }
          newOppDraft.requiredDocs.push(id);
          newOppCustomDocText = '';
          rerenderPostOpportunity();
        }
        function removeNewOppCustomDoc(id){
          const idx = newOppDraft.requiredDocs.indexOf(id);
          if (idx !== -1) newOppDraft.requiredDocs.splice(idx, 1);
          rerenderPostOpportunity();
        }

        function updateNewOppField(field, value){
          newOppDraft[field] = value;
        }

        // Every listing's description needs at least this many words.
        const OPP_DESC_MIN_WORDS = 50;
        function updateOppDescCounter(value){
          const n = posterAppWordCount(value);
          const c = document.getElementById('opp-desc-counter');
          if (c) { c.textContent = n + '/' + OPP_DESC_MIN_WORDS + ' words minimum'; c.style.color = n >= OPP_DESC_MIN_WORDS ? '#16a34a' : '#e11d48'; }
        }

        // Deadline is typed as DD/MM/YYYY (see typedDateHintHTML) rather than picked from a native
        // calendar
        function onOppDeadlineDateInput(el){
          const formatted = formatTypedDateDigits(el.value);
          if (el.value !== formatted) el.value = formatted;
          newOppDraft.deadlineDateTyped = formatted;
          const parsed = parseTypedDateDDMMYYYY(formatted, { allowPast: false });
          newOppDraft.deadlineDate = parsed.error ? '' : parsed.iso;
        }

        function setNewOppType(type){
          newOppDraft.type = type;
          if (type === 'Course') newOppDraft.mode = 'Online';
          else if (typeof coverKeyOfUrl === 'function' && coverKeyOfUrl(newOppDraft.coverImage)) newOppDraft.coverImage = '';
          rerenderPostOpportunity();
        }

        function setNewOppMode(mode){
          newOppDraft.mode = mode;
          rerenderPostOpportunity();
        }

        // Guards against duplicate listings caused by mashing "Post Opportunity" multiple times
        // before the first tap finishes (e.g. while waiting on the network sync)
        let oppSubmitInFlight = false;

        async function submitNewOpportunity(){
          if (oppSubmitInFlight) return;
          oppSubmitInFlight = true;
          const submitBtn = document.getElementById('opp-submit-btn');
          const submitBtnOriginalHTML = submitBtn ? submitBtn.innerHTML : '';
          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.6';
            submitBtn.style.pointerEvents = 'none';
            submitBtn.innerHTML = 'Posting…';
          }
          try {
            if (!canCurrentUserPost()) { openAppAlertModal('You need an approved poster application before you can post. Apply from Career Space\'s menu.'); return; }
            if (!requireCompleteProfile()) return;
            const d = newOppDraft;
            const isCourse = d.type === 'Course';
            // Course stays admin-only even for an approved poster (defense in depth
            if (isCourse && !isCurrentUserAdmin()) { openAppAlertModal('Only admins can post a course.'); return; }
            // 'inapp' (the default) means applications land directly with the poster/admins inside
            // Stittch
            const applyMethod = isCourse ? 'inapp' : (d.applyMethod || 'inapp');
            const applyViaWebsite = !isCourse && applyMethod === 'website';
            { const keptCover = !!(newOppEditingId && (findJob(newOppEditingId) || {})._coverStripped);
              if (isCourse && !d.coverImage && !keptCover) { window.__oppCoverErr = true; rerenderPostOpportunity(); openAppAlertModal('Please pick a colour card or upload a cover picture to continue.'); return; } }
            if (!d.type) { openAppAlertModal('Please choose a type for this listing.'); return; }
            { const miss = oppPostMissing(); if (miss) { openAppAlertModal(miss); return; } }
            if (!d.mode) { openAppAlertModal('Please choose where this takes place (On-site, Online, ...).'); return; }
            if (!d.title.trim() || !d.description.trim()) {
              openAppAlertModal('Please add at least a title and a description.');
              return;
            }
            const descWords = posterAppWordCount(d.description);
            if (descWords < OPP_DESC_MIN_WORDS) {
              openAppAlertModal(`Please write at least ${OPP_DESC_MIN_WORDS} words in the description (currently ${descWords}).`);
              return;
            }
            if (!isCourse) {
              if (applyViaWebsite && !d.website.trim()) {
                openAppAlertModal('Please add the website link where applicants should apply.');
                return;
              }
              if (!d.deadlineDate) {
                openAppAlertModal((d.deadlineDateTyped || '').trim() ? "Please enter a valid, future deadline date as DD/MM/YYYY." : 'Please enter a deadline date for this listing.');
                return;
              }
            }
            if (applyViaWebsite && d.website.trim() && !isValidUrl(d.website.trim())) {
              openAppAlertModal('Please enter a valid website link (e.g. careers.yourorg.com/apply).');
              return;
            }
            if (isCourse && d.email.trim() && !isValidEmail(d.email.trim())) {
              openAppAlertModal('Please enter a valid email address (e.g. you@example.com).');
              return;
            }
            if (isCourse && !d.priceType) { openAppAlertModal('Please choose whether enrollment is free or paid.'); return; }
            if (isCourse && d.priceType === 'paid' && !d.price.trim()) {
              openAppAlertModal('Please add the enrollment fee amount, or switch this to a free course.');
              return;
            }
            const iconByType = { Job:'briefcase', Internship:'graduate', 'Part-time':'briefcase', Scholarship:'graduate', Course:'chart', Other:'briefcase' };
            const priceLabel = isCourse ? (d.priceType === 'paid' ? d.price.trim() : 'Free') : '';
            const sub = isCourse
              ? [d.org, (d.place || '').trim(), d.duration].filter(Boolean).join(', ')
              : [d.org, d.mode === 'Online' ? (d.location || 'Online') : (d.location || 'On-site'), d.mode === 'Online' ? (d.place || '').trim() : '', d.duration].filter(Boolean).join(', ');
            const fields = {
              icon: iconByType[d.type] || 'briefcase',
              title: d.title.trim(),
              sub,
              deadline: isCourse
                ? (d.deadline.trim() || 'Self-paced')
                : `Deadline ${formatISODateForDisplay(d.deadlineDate)}`,
              deadlineDate: isCourse ? '' : d.deadlineDate,
              type: d.type,
              mode: d.mode,
              org: d.org.trim(),
              location: d.location.trim(),
              place: (d.place || '').trim(),
              duration: d.duration.trim(),
              applyMethod: applyMethod,
              email: isCourse ? d.email.trim() : '',
              website: applyViaWebsite ? d.website.trim() : '',
              requiredDocs: isCourse ? [] : (d.requiredDocs || []),
              gender: d.gender || 'any',
              description: d.description.trim(),
              coverImage: (isCourse || !/^data:image\/svg/.test(d.coverImage || '')) ? (d.coverImage || '') : '',
              details: oppPostDetails(),
              roles: (!isCourse && oppRolesAllowed(d.type)) ? (d.roles || []).slice(0, OPP_ROLE_MAX) : [],
            };
            if (isCourse) {
              fields.priceType = d.priceType;
              fields.price = priceLabel;
            }

            if (newOppEditingId) {
              const existing = findJob(newOppEditingId);
              if (existing) {
                const oldBucket = jobBucketFor(existing);
                Object.assign(existing, fields);
                const newBucket = jobBucketFor(existing);
                if (newBucket !== oldBucket) {
                  const idx = oldBucket.indexOf(existing);
                  if (idx !== -1) oldBucket.splice(idx, 1);
                  newBucket.unshift(existing);
                }
                if (isCourse) {
                  if (!existing.courseId) existing.courseId = createLinkedCourse(existing);
                  else await syncLinkedCourseMeta(existing);
                }
                const synced = await syncOpportunityWithRetry(existing);
                if (!synced) {
                  try { window.reportError && window.reportError(new Error('Listing save failed: ' + (lastOppSyncError || 'unknown')), { call: 'editOpportunity' }); } catch (e) {}
                  openAppAlertModal("We couldn't save your changes right now. Please check your connection and try again.");
                  return;
                }
                newOppEditingId = null;
                resetNewOppDraft();
                closeOverlay();
                jobsSub = isCourse ? 'courses' : (existing.type === 'Internship' ? 'internships' : existing.type === 'Scholarship' ? 'scholarships' : existing.type === 'Other' ? 'others' : 'opportunities');
                renderJobMarket();
                return;
              }
              newOppEditingId = null;
            }

            const job = Object.assign({ id: 'opp' + Date.now(), saved:false, applied:false, mine: true }, fields);
            job.colorIndex = Math.floor(Math.random() * blueCardPalette.length);
            job.motifIndex = Math.floor(Math.random() * classCardMotifs.length);
            // Ownership metadata for "Posted by @username", edit/delete permissions, and the Admin
            // Dashboard's user/admin split
            job.createdByUserId = currentUserId || null;
            job.createdByName = (typeof profileData !== 'undefined' && profileData.name) || '';
            job.createdByUsername = (typeof profileData !== 'undefined' && profileData.username) || '';
            job.createdByRole = isCurrentUserAdmin() ? 'admin' : 'user';
            const bucket = isCourse ? jobsData.courses
              : d.type === 'Internship' ? jobsData.internships
              : d.type === 'Scholarship' ? jobsData.scholarships
              : d.type === 'Other' ? jobsData.others
              : jobsData.opportunities;
            bucket.unshift(job);
            if (isCourse) job.courseId = createLinkedCourse(job);
            const synced = await syncOpportunityWithRetry(job);
            if (!synced) {
              // Do not leave a listing that only exists on this phone: take it back out and keep the form so nothing is lost
              const bk = bucket.indexOf(job); if (bk !== -1) bucket.splice(bk, 1);
              delete oppPendingLocal[job.id];
              try { window.reportError && window.reportError(new Error('Listing save failed: ' + (lastOppSyncError || 'unknown')), { call: 'postOpportunity' }); } catch (e) {}
              renderJobMarket();
              openAppAlertModal("We couldn't post this right now. Please check your connection and try again. Everything you filled in is still here.");
              return;
            }
            oppDraftRemove(newOppDraftId); newOppDraftId = null;
            resetNewOppDraft();
            closeOverlay();
            jobsSub = isCourse ? 'courses' : (job.type === 'Internship' ? 'internships' : job.type === 'Scholarship' ? 'scholarships' : job.type === 'Other' ? 'others' : 'opportunities');
            renderJobMarket();
          } finally {
            oppSubmitInFlight = false;
            const btnAfter = document.getElementById('opp-submit-btn');
            if (btnAfter) {
              btnAfter.disabled = false;
              btnAfter.style.opacity = '';
              btnAfter.style.pointerEvents = '';
              btnAfter.innerHTML = submitBtnOriginalHTML;
            }
          }
        }

        function oppFieldRow(label, field, placeholder, type){
          return `
            <div class="mb-4">
              <label class="pa-lab">${label}</label>
              <input type="${type || 'text'}" value="${newOppDraft[field]}" oninput="updateNewOppField('${field}', this.value)" placeholder="${placeholder || ''}" class="w-full flow-outline px-4 py-3 text-sm outline-none">
            </div>`;
        }

        // ---- Type-specific posting questions ----
        // Each listing type asks the questions that fit it, with examples. Fields with `map` also
        // write into the listing's own location / duration so the cards and filters keep working.
        const OPP_POST_QS = {
          'Job': { titleLabel:'Job title', titlePh:'e.g. Junior Data Analyst', orgLabel:'Company', orgPh:'e.g. Zeepay Ghana Ltd',
            fields: [
              { key:'employment', label:'Employment type', kind:'chips', options:['Full-time','Contract','Internship-to-hire','Temporary'], icon:'briefcase', map:'duration' },
              { key:'where', label:'City or location', kind:'text', ph:'e.g. Accra (East Legon), Ghana', map:'location', req:true },
              { key:'experience', label:'Experience needed', kind:'chips', options:['No experience','1 to 3 years','3+ years'], icon:'graduate' },
              { key:'pay', label:'Pay (optional)', kind:'text', ph:'e.g. GHS 2,500 a month', icon:'coin', opt:true },
            ],
            descLabel:'Description & requirements',
            template:'ABOUT THE ROLE\n\n\nWHAT WE NEED\n\n\nWHAT YOU GET\n\n\nHOW TO APPLY\n',
            tmplHint:['What will they do each day?','Skills, education, experience','Pay, benefits, growth','What to send and when you reply'],
            exTitle:'Example job description',
            example:[['ABOUT THE ROLE','You will clean sales data, build weekly Excel reports and help the team spot trends.'],['WHAT WE NEED','Final year or graduate in Economics or Statistics. Good Excel skills. Clear writing.'],['WHAT YOU GET','GHS 2,500 a month, mentorship, and a full-time offer for strong performers.'],['HOW TO APPLY','Apply here with your CV. Shortlisted people hear from us within two weeks.']],
            docs:['Cover letter','Portfolio'] },
          'Internship': { titleLabel:'Internship title', titlePh:'e.g. Marketing Intern', orgLabel:'Company or school', orgPh:'e.g. MTN Ghana',
            fields: [
              { key:'payType', label:'Pay', kind:'chips', options:['Paid','Stipend','Unpaid'], icon:'coin', req:true },
              { key:'stipend', label:'Stipend amount (optional)', kind:'text', ph:'e.g. GHS 600 a month', icon:'coin', opt:true },
              { key:'openTo', label:'Open to', kind:'multi', options:['Level 200','Level 300','Level 400','Graduates'], icon:'graduate', req:true },
              { key:'length', label:'Duration', kind:'text', ph:'e.g. 3 months, June to August', map:'duration', req:true },
              { key:'where', label:'City or location', kind:'text', ph:'e.g. Accra, Ghana', map:'location', req:true },
            ],
            descLabel:'Description & requirements',
            template:'ABOUT THE INTERNSHIP\n\n\nWHO CAN APPLY\n\n\nWHAT YOU GET\n\n\nHOW TO APPLY\n',
            tmplHint:['What will the intern learn and do?','Level, course, skills','Stipend, certificate, mentor','What to send'],
            exTitle:'Example internship description',
            example:[['ABOUT THE INTERNSHIP','Join our social team for 3 months to plan campaigns and write weekly reports.'],['WHO CAN APPLY','Level 300 or 400 students of Marketing, Economics or Communication.'],['WHAT YOU GET','GHS 600 a month, a certificate, and a mentor from the brand team.'],['HOW TO APPLY','Apply here with your CV and a recommendation letter.']],
            docs:['Recommendation letter'] },
          'Part-time': { titleLabel:'Role', titlePh:'e.g. Weekend Sales Assistant', orgLabel:'Business', orgPh:'e.g. Melcom, Kumasi',
            fields: [
              { key:'days', label:'When is the work?', kind:'multi', options:['Weekdays','Weekends','Evenings','Flexible'], icon:'clock', req:true },
              { key:'hours', label:'Hours', kind:'text', ph:'e.g. Sat and Sun, 8am to 4pm', map:'duration', req:true },
              { key:'where', label:'Where', kind:'text', ph:'e.g. Adum, Kumasi', map:'location', req:true },
              { key:'pay', label:'Pay (optional)', kind:'text', ph:'e.g. GHS 40 a day', icon:'coin', opt:true },
            ],
            descLabel:'Description & requirements',
            template:'ABOUT THE WORK\n\n\nWHO WE NEED\n\n\nPAY AND HOURS\n\n\nHOW TO APPLY\n',
            tmplHint:['What will they do?','Skills, age, experience','Pay and the days or hours','How to apply'],
            exTitle:'Example part-time description',
            example:[['ABOUT THE WORK','Help customers, arrange stock and use the till at our Adum shop.'],['WHO WE NEED','Friendly, honest and punctual. Students welcome. No experience needed.'],['PAY AND HOURS','GHS 40 a day, Saturday and Sunday, 8am to 4pm.'],['HOW TO APPLY','Apply here. We interview this week.']],
            docs:[] },
          'Scholarship': { titleLabel:'Scholarship name', titlePh:'e.g. GETFund Tertiary Scholarship', orgLabel:'Awarded by', orgPh:'e.g. Mastercard Foundation, KNUST',
            fields: [
              { key:'level', label:'Level of study', kind:'multi', options:['Senior High','Undergraduate','Postgraduate'], icon:'graduate', req:true },
              { key:'studyWhere', label:'Where will they study?', kind:'chips', options:['Ghana','Abroad','Online'], icon:'pin', map:'location', req:true },
              { key:'covers', label:'What it covers', kind:'multi', options:['Full tuition','Partial tuition','Living stipend','Books','Laptop'], icon:'coin', req:true },
              { key:'award', label:'Award value', kind:'text', ph:'e.g. Full tuition + GHS 800 a month', icon:'coin', req:true },
              { key:'length', label:'Duration', kind:'text', ph:'e.g. 4 years, One-time award', map:'duration', opt:true },
            ],
            descLabel:'Description & requirements',
            template:'ABOUT THE AWARD\n\n\nWHO CAN APPLY\n\n\nWHAT TO PREPARE\n\n\nHOW YOU ARE CHOSEN\n',
            tmplHint:['What does it cover and why does it exist?','Grades, nationality, income, level','Documents and essay','Shortlisting, interview, results date'],
            exTitle:'Example scholarship description',
            example:[['ABOUT THE AWARD','Covers full tuition and a GHS 800 monthly stipend for 4 years at any public university.'],['WHO CAN APPLY','Ghanaian students admitted to level 100 with aggregate 12 or better. Family income below GHS 3,000 a month.'],['WHAT TO PREPARE','Admission letter, WASSCE results slip, a one-page essay on why you deserve this award.'],['HOW YOU ARE CHOSEN','Shortlisting in December, then a short interview.']],
            docs:['Academic transcript','Admission letter','Application letter'] },
          'Other': { titleLabel:'Title', titlePh:'e.g. Campus Ambassador Call', orgLabel:'Organization', orgPh:'e.g. Student Representative Council',
            fields: [
              { key:'where', label:'Location', kind:'text', ph:'e.g. KNUST campus, Kumasi', map:'location', opt:true },
              { key:'length', label:'Duration', kind:'text', ph:'e.g. One semester, One-time', map:'duration', opt:true },
            ],
            descLabel:'Description & requirements',
            template:'WHAT THIS IS\n\n\nWHO CAN TAKE PART\n\n\nWHAT YOU GET\n\n\nHOW TO APPLY\n',
            tmplHint:['What is it and why now?','Who is it for?','What do they gain?','How to apply'],
            exTitle:'Example description',
            example:[['WHAT THIS IS','We are choosing 10 campus ambassadors to run the Stittch sign-up desk in the first week of semester.'],['WHO CAN TAKE PART','Any level student who is active on campus and confident speaking to groups.'],['WHAT YOU GET','A certificate, a reference letter and free event access.'],['HOW TO APPLY','Apply here by the deadline.']],
            docs:[] },
        };
        // ---- Roles available (several open positions in one listing) ----
        const OPP_ROLE_MAX = 12;
        function oppRolesAllowed(type){ return type === 'Job' || type === 'Internship' || type === 'Part-time' || type === 'Other'; }
        function cleanRoleName(t){ return String(t || '').replace(/[<>"`\\&]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
        function addNewOppRole(silent){
          const d = newOppDraft; if (!d.roles) d.roles = [];
          const name = cleanRoleName(d.roleInput);
          if (!name) { d.roleInput = ''; return false; }
          if (d.roles.length >= OPP_ROLE_MAX) { if (!silent) openAppAlertModal('You can list up to ' + OPP_ROLE_MAX + ' roles.'); return false; }
          if (!d.roles.some(r => r.toLowerCase() === name.toLowerCase())) d.roles.push(name);
          d.roleInput = '';
          if (!silent) {
            rerenderPostOpportunity();
            const el = document.getElementById('opp-role-input'); if (el) el.focus();
          }
          return true;
        }
        function removeNewOppRole(i){
          const d = newOppDraft; if (!d.roles) return;
          d.roles.splice(i, 1);
          rerenderPostOpportunity();
        }
        function oppRolesBoxHTML(){
          const d = newOppDraft;
          if (!oppRolesAllowed(d.type)) return '';
          const roles = d.roles || [];
          return `<div class="mb-4"><label class="pa-lab">Roles available (optional)</label>
            <div class="pa-hint" style="margin:0 0 8px;">Hiring for more than one role? Add each one so students can see exactly what is open.</div>
            <div class="flex gap-2" style="padding:2px 2px 4px;">
              <input type="text" id="opp-role-input" maxlength="40" autocomplete="off" placeholder="e.g. Videographer" value="${escapeHtml(d.roleInput || '')}" oninput="newOppDraft.roleInput = this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();addNewOppRole();}" class="flex-1 min-w-0 flow-outline px-4 py-3 text-sm outline-none" style="border-radius:999px;">
              <button type="button" onclick="addNewOppRole()" class="auth-intent-chip flex-shrink-0" style="justify-content:center;padding:0 28px;">${Icon('plus','w-4 h-4')} Add</button>
            </div>
            ${roles.length ? `<div class="auth-intent-row" style="padding:10px 2px 4px;">${roles.map((r, i) => `<span class="auth-intent-chip on" style="cursor:default;max-width:100%;">${Icon('briefcase','w-4 h-4')}<span style="min-width:0;overflow-wrap:anywhere;">${escapeHtml(r)}</span><button type="button" onclick="removeNewOppRole(${i})" aria-label="Remove ${escapeHtml(r)}" style="margin-left:6px;opacity:.7;">${IconBold('close','w-3 h-3')}</button></span>`).join('')}</div><div class="pa-hint">${roles.length} role${roles.length === 1 ? '' : 's'} added. They show as chips on the listing.</div>` : ''}
          </div>`;
        }
        function oppPostConfig(type){ return OPP_POST_QS[type] || null; }
        function oppExtraValue(key){
          const v = (newOppDraft.extra || {})[key];
          return Array.isArray(v) ? v : (v == null ? '' : String(v));
        }
        function setNewOppChoice(key, value, multi){
          const d = newOppDraft; if (!d.extra) d.extra = {};
          const cfg = oppPostConfig(d.type); const f = cfg && cfg.fields.find(x => x.key === key);
          if (multi) {
            const cur = Array.isArray(d.extra[key]) ? d.extra[key].slice() : [];
            const at = cur.indexOf(value);
            if (at === -1) cur.push(value); else cur.splice(at, 1);
            d.extra[key] = cur;
            if (f && f.map) d[f.map] = cur.join(', ');
          } else {
            d.extra[key] = (d.extra[key] === value) ? '' : value;
            if (f && f.map) d[f.map] = d.extra[key];
          }
          rerenderPostOpportunity();
        }
        function updateNewOppExtra(key, value){
          const d = newOppDraft; if (!d.extra) d.extra = {};
          d.extra[key] = value;
          const cfg = oppPostConfig(d.type); const f = cfg && cfg.fields.find(x => x.key === key);
          if (f && f.map) d[f.map] = value;
        }
        function oppPostFieldsHTML(){
          const cfg = oppPostConfig(newOppDraft.type); if (!cfg) return '';
          const jq = (t) => String(t).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return cfg.fields.map(f => {
            const label = escapeHtml(f.label);
            if (f.kind === 'chips' || f.kind === 'multi') {
              const cur = oppExtraValue(f.key);
              const on = (o) => f.kind === 'multi' ? (Array.isArray(cur) && cur.indexOf(o) !== -1) : cur === o;
              return `<div class="mb-4"><label class="pa-lab">${label}</label><div class="auth-intent-row" style="padding:6px 2px 10px;">${f.options.map(o => `<button type="button" onclick="setNewOppChoice('${f.key}', '${jq(o)}', ${f.kind === 'multi'})" class="auth-intent-chip ${on(o) ? 'on' : ''}">${Icon(f.icon || 'check','w-4 h-4')}<span>${escapeHtml(o)}</span></button>`).join('')}</div></div>`;
            }
            const lbl = (f.map === 'location' && newOppDraft.mode === 'Online') ? 'Platform or link' : f.label;
            return `<div class="mb-4"><label class="pa-lab">${escapeHtml(lbl)}</label><input type="text" value="${escapeHtml(oppExtraValue(f.key))}" oninput="updateNewOppExtra('${f.key}', this.value)" placeholder="${escapeHtml(f.ph || '')}" class="w-full flow-outline px-4 py-3 text-sm outline-none"></div>`;
          }).join('');
        }
        function oppPostMissing(){
          const d = newOppDraft; const cfg = oppPostConfig(d.type); if (!cfg || d.type === 'Course') return '';
          for (const f of cfg.fields) {
            if (!f.req) continue;
            const v = oppExtraValue(f.key);
            if (Array.isArray(v) ? !v.length : !String(v).trim()) return 'Please fill in: ' + f.label.replace(/ \(optional\)/, '').replace(/\?$/, '') + '.';
          }
          return '';
        }
        // Listing "Details" rows written from the answers so every listing shows them
        function oppPostDetails(){
          const d = newOppDraft; const cfg = oppPostConfig(d.type); if (!cfg || d.type === 'Course') return [];
          return cfg.fields.map(f => {
            const v = oppExtraValue(f.key); const val = Array.isArray(v) ? v.join(', ') : String(v).trim();
            return val ? { key: f.key, label: f.label.replace(/ \(optional\)/, ''), value: val, icon: f.icon || 'check' } : null;
          }).filter(Boolean);
        }
        function useNewOppTemplate(){
          const cfg = oppPostConfig(newOppDraft.type); if (!cfg) return;
          if ((newOppDraft.description || '').trim()) return;
          newOppDraft.description = cfg.template;
          rerenderPostOpportunity();
        }
        function oppPostExampleHTML(){
          const cfg = oppPostConfig(newOppDraft.type); if (!cfg) return '';
          return `<div class="mb-4 rounded-2xl p-4" style="background:rgba(10,37,64,0.05);"><div class="pa-lab" style="color:#2563eb;">${escapeHtml(cfg.exTitle)}</div>${cfg.example.map(([h, t]) => `<div style="font-size:11.5px;font-weight:700;color:#475569;margin-top:8px;">${escapeHtml(h)}</div><div style="font-size:13px;color:#334155;line-height:1.5;">${escapeHtml(t)}</div>`).join('')}</div>`;
        }

        let newOppPage = 0;
        const NEW_OPP_PAGES = [
          { kicker: 'The basics', title: 'The basics', sub: 'What people see first.' },
          { kicker: 'The details', title: 'The details', sub: 'Who it is for, where, and when it closes.' },
          { kicker: 'How to apply', title: 'How people apply', sub: 'Documents and how applications reach you.' },
        ];
        function newOppPageError(step){
          if (step === 0) return newOppBlockError(0) || newOppBlockError(2);
          if (step === 1) return newOppBlockError(1);
          return newOppBlockError(3);
        }
        function newOppBlockError(i){
          const d = newOppDraft, isCourse = d.type === 'Course';
          if (i === 0) {
            const keptCover = !!(newOppEditingId && (findJob(newOppEditingId) || {})._coverStripped);
            if (isCourse && !d.coverImage && !keptCover) { window.__oppCoverErr = true; return 'Please pick a colour card or upload a cover picture to continue.'; }
            if (!d.title.trim()) return 'Please add a title.';
            if (!d.type) return 'Please choose a type for this listing.';
          }
          if (i === 1) {
            if (!d.mode) return 'Please choose where this takes place (On-site, Online, ...).';
            { const miss = oppPostMissing(); if (miss) return miss; }
            if (!isCourse && !d.deadlineDate) return (d.deadlineDateTyped || '').trim() ? 'Please enter a valid, future deadline date as DD/MM/YYYY.' : 'Please enter a deadline date for this listing.';
          }
          if (i === 2) {
            if (!d.description.trim()) return 'Please add a description.';
            const w = posterAppWordCount(d.description);
            if (w < OPP_DESC_MIN_WORDS) return `Please write at least ${OPP_DESC_MIN_WORDS} words in the description (currently ${w}).`;
          }
          if (i === 3) {
            if (!isCourse && d.applyMethod === 'website') {
              if (!d.website.trim()) return 'Please add the website link where applicants should apply.';
              if (!isValidUrl(d.website.trim())) return 'Please enter a valid website link (e.g. careers.yourorg.com/apply).';
            }
            if (isCourse && d.email.trim() && !isValidEmail(d.email.trim())) return 'Please enter a valid email address (e.g. you@example.com).';
            if (isCourse && d.priceType === 'paid' && !d.price.trim()) return 'Please add the enrollment fee amount, or switch this to a free course.';
          }
          return '';
        }
        function newOppNext(){
          if (newOppPage === 1 && oppRolesAllowed(newOppDraft.type) && (newOppDraft.roleInput || '').trim()) addNewOppRole(true);
          const err = newOppPageError(newOppPage);
          if (err) { if (newOppPage === 0) rerenderPostOpportunity(); openAppAlertModal(err); return; }
          if (newOppPage >= NEW_OPP_PAGES.length - 1) { submitNewOpportunity(); return; }
          newOppPage++; rerenderPostOpportunity();
          const ov = document.getElementById('overlay'); const sc = ov && ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = 0;
        }
        function newOppBack(){
          if (newOppPage <= 0) { overlayGoBack(); return; }
          newOppPage--; rerenderPostOpportunity();
          const ov = document.getElementById('overlay'); const sc = ov && ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTo ? sc.scrollTo(0,0) : (sc.scrollTop = 0);
        }

        // New listing: the header (with the step pill) slides away while scrolling down, back when scrolling up
        function opNewlScroll(el){
          const h = el && el.querySelector(':scope > .pa-sticky'); if (!h) return;
          const y = el.scrollTop, last = el.__opLastY || 0;
          if (y > last + 6 && y > 70) h.classList.add('op-hide');
          else if (y < last - 6 || y <= 70) h.classList.remove('op-hide');
          if (Math.abs(y - last) > 6 || y <= 70) el.__opLastY = y;
        }
        window.opNewlScroll = opNewlScroll;

        function postOpportunityHTML(){
          const isEditing = !!newOppEditingId;
          const pg = Math.min(Math.max(newOppPage, 0), NEW_OPP_PAGES.length - 1);
          const meta = NEW_OPP_PAGES[pg];
          const isLast = pg === NEW_OPP_PAGES.length - 1;
          const goLabel = isLast ? (isEditing ? 'Save changes' : (newOppDraft.type === 'Course' ? 'Post course' : 'Post opportunity')) : 'Continue';
          return `
            <div class="flex-1 overflow-y-auto pa-flow op-newl" onscroll="opNewlScroll(this)">
            <div class="pa-sticky">
            ${menuOverlayHeader(isEditing ? 'Edit listing' : 'New listing', false, 'toggleNewOppMenu', '', { center: true, menuIcon: 'dashesMid', shortDashes: false, backFn: 'newOppBack', deskCrumb: [['Jobs', 'closeOverlay()'], [isEditing ? 'Edit listing' : 'New listing']] })}
            <div class="px-5" style="padding-top:4px;padding-bottom:6px;"><div class="max-w-2xl mx-auto op-pg">
              <div class="op-step"><span class="op-pill op-tab on">Step ${pg + 1} of ${NEW_OPP_PAGES.length}</span><span class="op-sub">${meta.title}</span></div>
            </div></div>
            </div>
            <div class="px-5" style="padding-top:2px;padding-bottom:130px;">
              <div class="max-w-2xl mx-auto">
              ${pg === 0 ? `
<input type="file" id="opp-cover-input" accept="image/*" class="hidden" onchange="handleOppCoverSelect(event)">
              ${(() => { if (newOppDraft.type !== 'Course') return ''; return coverPickerHTML({ cover: newOppDraft.coverImage, label: 'Cover', pickFn: 'pickOppCoverColor', uploadJs: "document.getElementById('opp-cover-input').click()", clearJs: 'clearOppCover()', error: !!window.__oppCoverErr }); })()}
              <div class="mb-4">
                <label class="pa-lab">Type</label>
                <div class="auth-intent-row" style="padding:6px 2px 10px;">
                  ${(isCurrentUserAdmin() ? oppTypes : oppTypes.filter(t => t !== 'Course')).map(t => `
                    <button onclick="setNewOppType('${t}')" class="auth-intent-chip ${newOppDraft.type===t ? 'on' : ''}">${Icon(OPP_TYPE_ICONS[t] || 'gridOutline','w-4 h-4')}<span>${t}</span></button>
                  `).join('')}
                </div>
              </div>
              ${(() => { const pc = oppPostConfig(newOppDraft.type); return oppFieldRow(pc ? pc.titleLabel : 'Title', 'title', pc ? pc.titlePh : 'e.g. Research Intern') + oppFieldRow(pc ? pc.orgLabel : 'Organization', 'org', pc ? pc.orgPh : 'e.g. Macro Team'); })()}
              ${newOppDraft.type === 'Course' ? '' : oppCoverFieldHTML()}

              ` : ''}
              ${pg === 1 ? `
              <div class="mb-4">
                <label class="pa-lab">Open to</label>
                
                <div class="auth-intent-row" style="padding:6px 2px 10px;">
                  ${[['any','Everyone'],['male','Men'],['female','Women']].map(([g,l]) => `
                    <button onclick="setNewOppGender('${g}')" class="auth-intent-chip ${newOppDraft.gender===g ? 'on' : ''}">${Icon(OPP_GENDER_ICONS[g],'w-4 h-4')}<span>${l}</span></button>
                  `).join('')}
                </div>
              </div>

              <div class="mb-4">
                <label class="pa-lab">Where</label>
                <div class="auth-intent-row" style="padding:6px 2px 10px;">
                  ${oppModes.map(m => `
                    <button onclick="setNewOppMode('${m}')" class="auth-intent-chip ${newOppDraft.mode===m ? 'on' : ''}">${Icon(m==='Online'?'link':'pin','w-4 h-4')}<span>${m}</span></button>
                  `).join('')}
                </div>
              </div>

              ${(newOppDraft.type !== 'Course' && oppPostConfig(newOppDraft.type)) ? oppPostFieldsHTML() + oppRolesBoxHTML() : `
              ${newOppDraft.type === 'Course' ? '' : oppFieldRow(newOppDraft.mode === 'Online' ? 'Platform / link' : 'Location', 'location', newOppDraft.mode === 'Online' ? 'e.g. Zoom, remote' : 'e.g. Accra, Ghana')}
              ${(newOppDraft.type === 'Course' || newOppDraft.mode === 'Online') ? oppFieldRow('Location (optional)', 'place', 'e.g. Accra, Ghana') : ''}
              ${oppFieldRow('Duration', 'duration', newOppDraft.type === 'Course' ? 'e.g. 4 weeks' : 'e.g. 3 months, Full-time, One-time')}`}
              ${newOppDraft.type === 'Course'
                ? oppFieldRow('Start date (optional)', 'deadline', 'e.g. Self-paced, or Starts Aug 10')
                : `
                <div class="mb-4">
                  <label class="pa-lab">Deadline</label>
                  <input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="10" placeholder="DD/MM/YYYY" oninput="onOppDeadlineDateInput(this)" value="${escapeHtml(newOppDraft.deadlineDateTyped || '')}" class="w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none">
                  ${typedDateHintHTML()}
                  <div class="pa-hint">The listing ends on this date.</div>
                </div>`}

              ` : ''}
              ${pg === 0 ? `
              <div class="mb-4">
                <label class="pa-lab">Description &amp; requirements</label>
                <textarea oninput="updateNewOppField('description', this.value); updateOppDescCounter(this.value)" data-autogrow placeholder="${newOppDraft.type === 'Course' ? 'What will learners cover? Any prerequisites?' : (oppPostConfig(newOppDraft.type) ? oppPostConfig(newOppDraft.type).template.split('\n').filter(Boolean).map((h, i) => h + ' - ' + oppPostConfig(newOppDraft.type).tmplHint[i]).join('&#10;') : 'What will they be doing? What do you need from applicants?')}" rows="${(newOppDraft.type !== 'Course' && oppPostConfig(newOppDraft.type)) ? 8 : 5}" class="w-full bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none resize-none" style="overflow:hidden;">${escapeHtml(newOppDraft.description)}</textarea>
                <div id="opp-desc-counter" class="text-right" style="font-size:11px;margin-top:4px;color:${posterAppWordCount(newOppDraft.description) >= OPP_DESC_MIN_WORDS ? '#16a34a' : '#e11d48'};">${posterAppWordCount(newOppDraft.description)}/${OPP_DESC_MIN_WORDS} words minimum</div>
                ${(newOppDraft.type !== 'Course' && oppPostConfig(newOppDraft.type) && !(newOppDraft.description || '').trim()) ? `<div style="margin-top:10px;"><button type="button" onclick="useNewOppTemplate()" class="auth-intent-chip on">${Icon('edit','w-4 h-4')}<span>Use ${newOppDraft.type.toLowerCase()} template</span></button></div>` : ''}
              </div>
              ${newOppDraft.type !== 'Course' ? oppPostExampleHTML() : ''}

              ` : ''}
              ${pg === 2 ? `
              ${newOppDraft.type === 'Course' ? `
                <div class="mb-4">
                  <label class="pa-lab">Enrollment</label>
                  <div class="pa-hint" style="margin:0 0 8px;">Learners join a course by enrolling, not by applying; no application letter needed. Set whether enrollment is free or has a fee.</div>
                  <div class="auth-intent-row mb-3" style="padding:6px 2px 10px;">
                    <button onclick="setNewOppPriceType('free')" class="auth-intent-chip ${newOppDraft.priceType==='free' ? 'on' : ''}">${Icon('gift','w-4 h-4')}<span>Free</span></button>
                    <button onclick="setNewOppPriceType('paid')" class="auth-intent-chip ${newOppDraft.priceType==='paid' ? 'on' : ''}">${Icon('coin','w-4 h-4')}<span>Paid</span></button>
                  </div>
                  ${newOppDraft.priceType === 'paid' ? oppFieldRow('Enrollment fee', 'price', 'e.g. GHS 150, or $20') : ''}
                </div>
                ${oppFieldRow('Email for enrollment questions (optional)', 'email', 'e.g. courses@yourorg.com', 'email')}
              ` : `
                <div class="mb-4">
                  <label class="pa-lab">Apply via</label>
                  
                  <div class="auth-intent-row mb-3" style="padding:6px 2px 10px;">
                    <button onclick="setNewOppApplyMethod('inapp')" class="auth-intent-chip ${newOppDraft.applyMethod==='inapp' ? 'on' : ''}">${Icon('phone','w-4 h-4')}<span>In-app</span></button>
                    <button onclick="setNewOppApplyMethod('website')" class="auth-intent-chip ${newOppDraft.applyMethod==='website' ? 'on' : ''}">${Icon('monitor','w-4 h-4')}<span>Website</span></button>
                  </div>
                  ${newOppDraft.applyMethod === 'website'
                    ? oppFieldRow('Website to receive applications', 'website', 'e.g. careers.yourorg.com/apply', 'url')
                    : ''}
                </div>
                ${(newOppDocsOpen && newOppDraft.applyMethod !== 'website' && oppPostConfig(newOppDraft.type) && oppPostConfig(newOppDraft.type).docs.length) ? `<div class="mb-4 rounded-2xl p-4" style="background:rgba(10,37,64,0.05);"><div class="pa-lab" style="color:#2563eb;">Suggested for ${escapeHtml(newOppDraft.type.toLowerCase())}s</div><div style="font-size:13px;color:#334155;line-height:1.5;">${escapeHtml(oppPostConfig(newOppDraft.type).docs.join(', '))}. Tap a chip below to require it. Applicants also answer questions made for ${escapeHtml(newOppDraft.type.toLowerCase())}s.</div></div>` : ''}
                ${newOppDraft.applyMethod === 'website' ? '' : `
                <div class="mb-4">
                  <button type="button" onclick="toggleNewOppDocs()" aria-expanded="${newOppDocsOpen}" style="width:100%;display:flex;align-items:center;justify-content:space-between;border:1px solid #e5e7eb;border-radius:16px;padding:14px 16px;background:#fff;font-size:14px;font-weight:600;color:${NAVY};margin-bottom:${newOppDocsOpen ? '10px' : '0'};">Required documents<span style="font-weight:500;color:#9ca3af;display:inline-flex;align-items:center;gap:6px;">${newOppDraft.requiredDocs.length ? 'CV + ' + newOppDraft.requiredDocs.length + ' more' : 'CV only'}<span style="display:inline-block;transform:rotate(${newOppDocsOpen ? '270' : '90'}deg);line-height:1;">&rsaquo;</span></span></button>
                  ${newOppDocsOpen ? `
                  <div class="auth-intent-row" style="padding:6px 2px 10px;">
                    ${OPP_DOC_TYPES.map(t => {
                      const active = newOppDraft.requiredDocs.includes(t.id);
                      return `<button onclick="toggleNewOppRequiredDoc('${t.id}')" aria-pressed="${active}" class="auth-intent-chip ${active ? 'on' : ''}">${Icon(OPP_DOC_ICONS[t.id] || 'file','w-4 h-4')}<span>${escapeHtml(t.label)}</span></button>`;
                    }).join('')}
                    ${newOppDraft.requiredDocs.filter(id => String(id).indexOf(OPP_CUSTOM_DOC_PREFIX) === 0).map(id => `
                      <span class="auth-intent-chip on" style="cursor:default;max-width:100%;">${Icon('paperclip','w-4 h-4')}<span style="min-width:0;overflow-wrap:anywhere;">${escapeHtml(oppDocLabel(id))}</span><button onclick="removeNewOppCustomDoc('${id}')" aria-label="Remove ${escapeHtml(oppDocLabel(id))}" class="flex-shrink-0 flex items-center justify-center" style="width:20px;height:20px;margin-left:2px;color:#1e90ff;">${IconBold('close','w-3.5 h-3.5')}</button></span>`).join('')}
                  </div>
                  <div class="pa-lab" style="margin-top:14px;">Other documents</div>
                  <div class="flex gap-2" style="padding:2px 2px 4px;">
                    <input type="text" id="opp-custom-doc-input" maxlength="40" autocomplete="off" placeholder="e.g. Recommendation letter" value="${escapeHtml(newOppCustomDocText)}" oninput="newOppCustomDocText = this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();addNewOppCustomDoc();}" class="flex-1 min-w-0 bg-gray-100 border border-gray-300 flow-outline rounded-2xl px-4 py-3 text-sm outline-none">
                    <button onclick="addNewOppCustomDoc()" class="auth-intent-chip flex-shrink-0" style="justify-content:center;padding:0 28px;">${Icon('plus','w-4 h-4')} Add</button>
                  </div>
                  ` : ''}
                  </div>
                </div>`}
              `}

              ` : ''}
              </div>
            </div>
            </div>
            ${flowFloatBarHTML({ wrapId: 'opp-next-wrap', btnId: 'opp-submit-btn', backOnclick: 'newOppBack()', goOnclick: 'newOppNext()', goLabel })}`;
        }

        // ---- Admin Dashboard (Profile tab pill, admins only) ----
        let adminDashboardTab = 'overview';
        let adminDashboardLoading = false;
        let adminPosterApplications = [];
        let adminOpenReports = [];
        let adminContentReports = [];   // people, posts, glimpses and chats
        let adminHistoryItems = [];
        let adminReviewedApplications = [];
        let adminExpandedReviewedId = null;
        let adminDetailUserId = null;
        // Side menu (three dashes in the header) holding every dashboard section
        let adminMenuOpen = false;
        // Newer moderation columns (see poster-moderation.sql)
        let ADMIN_NEW_COLS = ', poster_email, poster_frozen_at, poster_blocked_at, poster_moderation_note';
        async function adminFetchProfiles(build){
          let res = await build();
          if (res && res.error && ADMIN_NEW_COLS) {
            ADMIN_NEW_COLS = '';
            res = await build();
          }
          return res;
        }
        let adminHistoryLoaded = false;
        let adminHistoryLoading = false;

        // From a "Stittch Bot cancellation" notification: open the admin dashboard on that tab
        function openAdminCancellations(){
          if (!isCurrentUserAdmin()) return;
          openAdminDashboard();
          setTimeout(function(){ try { switchAdminDashboardTab('cancellations'); } catch (e) {} }, 60);
        }
        function openAdminDashboard(){
          if (!isCurrentUserAdmin()) return;
          adminDashboardTab = 'overview';
          dashboardTab = null; posterDashboardRange = 14;
          adminDetailUserId = null;
          adminMenuOpen = false;
          adminHistoryLoaded = false;
          adminHistoryItems = [];
          adminReviewedApplications = [];
          adminExpandedReviewedId = null;
          // The phone's back button steps through the panel and the pages before it leaves the dashboard
          if (typeof overlayBackAction !== 'undefined') overlayBackAction.adminDashboard = adminBack;
          if (typeof overlayBackKinds !== 'undefined' && !overlayBackKinds.includes('adminDashboard')) overlayBackKinds.push('adminDashboard');
          openOverlay('adminDashboard');
          try { dashboardLoadTab(); } catch (e) {}
          loadAdminDashboardData();
          if (typeof loadAdminHistoryData === 'function' && !adminHistoryLoading) loadAdminHistoryData();
          // Creator payments data loads alongside so the tab counts (pending creators, payouts,
          // reports) are right
          if (typeof loadAdminCreatorData === 'function') { adminCreatorData.loaded = false; adminCreatorOpenId = null; adminPayoutRejectId = null; loadAdminCreatorData(); }
        }

        async function loadAdminDashboardData(){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return;
          adminDashboardLoading = true;
          refreshAdminDashboardDom();
          try {
            const [appsRes, reportsRes, contentRes] = await Promise.all([
              adminFetchProfiles(() => sb.from(PROFILES_TABLE).select('user_id, poster_status, poster_intent, poster_role, poster_business_name, poster_business_info, poster_business_established, poster_business_category, poster_business_website, poster_business_document_url, poster_id_document_url, poster_id_document_back_url, poster_proof_of_residence_url, poster_id_type, poster_id_country, poster_id_verification_status, poster_id_verification_result, poster_selfie_url, poster_selfie_verification_status, poster_selfie_verification_result, poster_applied_at'+ADMIN_NEW_COLS).eq('poster_status', 'pending').order('poster_applied_at', { ascending: true })),
              sb.from(OPPORTUNITY_REPORTS_TABLE).select('*').eq('status', 'open').order('created_at', { ascending: false }),
              sb.from('content_reports').select('*').in('status', ['open', 'reviewing']).order('created_at', { ascending: false }).limit(200),
            ]);
            const content = (contentRes && contentRes.data) || [];
            const apps = (appsRes && appsRes.data) || [];
            const reports = (reportsRes && reportsRes.data) || [];
            const ids = Array.from(new Set([...apps.map(a => a.user_id), ...reports.map(r => r.reported_by), ...content.map(r => r.reporter_id), ...content.map(r => r.content_owner_id)].filter(Boolean)));
            let peopleById = {};
            if (ids.length) {
              const { data: people } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id, name, username, photo').in('user_id', ids);
              (people || []).forEach(p => { peopleById[p.user_id] = p; });
            }
            adminPosterApplications = apps.map(a => Object.assign({}, a, { person: peopleById[a.user_id] || null }));
            adminOpenReports = reports.map(r => Object.assign({}, r, {
              person: peopleById[r.reported_by] || null,
              job: findJob(r.opportunity_id) || null,
            }));
            adminContentReports = content.map(r => Object.assign({}, r, { person: peopleById[r.reporter_id] || null, owner: peopleById[r.content_owner_id] || null }));
          } catch (e) { console.warn('Loading Admin Dashboard data threw an error:', e); }
          adminDashboardLoading = false;
          refreshAdminDashboardDom();
          healAdminDashboardPeople();
          setTimeout(healAdminDashboardPeople, 3000);
          setTimeout(healAdminDashboardPeople, 9000);
        }

        // Only swaps the drawer's section list and the tab's content in place
        let adminHealBusy = false;
        async function healAdminDashboardPeople(){
          if (adminHealBusy) return;
          const lists = [adminPosterApplications, adminReviewedApplications, adminOpenReports];
          const missing = [];
          lists.forEach(l => l.forEach(x => {
            const p = x.person;
            const id = x.user_id || x.reported_by;
            if (id && !(p && (p.name || p.username))) missing.push(x);
          }));
          if (!missing.length) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          adminHealBusy = true;
          try {
            const ids = Array.from(new Set(missing.map(x => x.user_id || x.reported_by)));
            const { data: people } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id, name, username, photo').in('user_id', ids);
            const byId = {};
            (people || []).forEach(p => { byId[p.user_id] = p; });
            let changed = false;
            missing.forEach(x => {
              const p = byId[x.user_id || x.reported_by];
              if (p && (p.name || p.username)) { x.person = p; changed = true; }
            });
            if (changed) refreshAdminDashboardDom();
          } catch (e) { console.warn('Refreshing admin dashboard names failed:', e); }
          adminHealBusy = false;
        }

        let adminPillCenterNext = false;
        function refreshAdminDashboardDom(){
          if (currentOverlayKind !== 'adminDashboard') return;
          const body = document.getElementById('admin-tab-body');
          if (body) {
            const pr = body.querySelector('.adp-pills'), px = pr ? pr.scrollLeft : 0;
            body.innerHTML = adminBodyHTML();
            // Keep the pill row where it was, and bring the chosen pill fully into view
            const np = body.querySelector('.adp-pills'), on = np && np.querySelector('.on');
            if (on) {
              np.scrollLeft = px;
              const n = np.getBoundingClientRect(), o = on.getBoundingClientRect();
              if (o.right + 20 > n.right) np.scrollLeft += o.right + 20 - n.right; else if (o.left - 20 < n.left) np.scrollLeft -= n.left + 20 - o.left;
            }
            if (adminMenuOpen) renderAdminMenu();
            adminPillsRefresh(adminPillCenterNext); adminPillCenterNext = false;
            const cs = document.getElementById('admin-chart-slot');
            if (cs) {
              cs.innerHTML = '';   // the Live listings chart lives on Overview only
            }
            return;
          }
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = adminDashboardHTML();
        }

        function switchAdminDashboardTab(tab){
          adminDashboardTab = tab;
          adminExpandedReviewedId = null;
          adminPillCenterNext = true;
          refreshAdminDashboardDom();
          const sc = document.getElementById('admin-scroll'); if (sc) sc.scrollTop = 0;
          if (tab === 'mydashboard') dashboardLoadTab();
          if (tab === 'verified') adminVerifyLoad(adminVerifyQuery);
          if (tab === 'overview') { if (!adminHistoryLoaded && !adminHistoryLoading) loadAdminHistoryData(); if (typeof loadAdminCreatorData === 'function' && !adminCreatorData.loaded && !adminCreatorData.loading) loadAdminCreatorData(); }
          if (['approved','declined','frozen','blocked','log'].includes(tab) && !adminHistoryLoaded && !adminHistoryLoading) loadAdminHistoryData();
          if (typeof CREATOR_ADMIN_TABS !== 'undefined' && CREATOR_ADMIN_TABS.includes(tab) && !adminCreatorData.loaded && !adminCreatorData.loading) loadAdminCreatorData();
        }

        async function loadAdminHistoryData(){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return;
          adminHistoryLoading = true;
          refreshAdminDashboardDom();
          try {
            const [appsRes, reportsRes] = await Promise.all([
              adminFetchProfiles(() => sb.from(PROFILES_TABLE).select('user_id, poster_status, poster_intent, poster_role, poster_business_name, poster_business_info, poster_business_established, poster_business_category, poster_business_website, poster_business_document_url, poster_id_document_url, poster_id_document_back_url, poster_proof_of_residence_url, poster_id_type, poster_id_country, poster_id_verification_status, poster_selfie_url, poster_selfie_verification_status, poster_applied_at, poster_reviewed_at'+ADMIN_NEW_COLS).in('poster_status', ['approved', 'denied', 'frozen', 'blocked']).order('poster_reviewed_at', { ascending: false }).limit(200)),
              sb.from(OPPORTUNITY_REPORTS_TABLE).select('*').in('status', ['dismissed', 'reviewed']).order('created_at', { ascending: false }).limit(50),
            ]);
            const apps = (appsRes && appsRes.data) || [];
            const reports = (reportsRes && reportsRes.data) || [];
            const ids = Array.from(new Set([...apps.map(a => a.user_id), ...reports.map(r => r.reported_by)].filter(Boolean)));
            let peopleById = {};
            if (ids.length) {
              const { data: people } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id, name, username, photo').in('user_id', ids);
              (people || []).forEach(p => { peopleById[p.user_id] = p; });
            }
            adminReviewedApplications = apps.map(a => Object.assign({}, a, { person: peopleById[a.user_id] || null }));
            adminHistoryItems = reports.map(r => ({
              kind: 'report',
              decision: r.status === 'reviewed' ? 'listing_removed' : 'dismissed',
              when: r.created_at,
              person: peopleById[r.reported_by] || null,
              job: findJob(r.opportunity_id) || null,
              reason: r.reason,
            }));
          } catch (e) { console.warn('Loading Admin Dashboard history threw an error:', e); }
          adminHistoryLoaded = true;
          adminHistoryLoading = false;
          refreshAdminDashboardDom();
          healAdminDashboardPeople();
        }

        // Plain-text log line (no card, no coloured badge) for closed reports.
        function adminHistoryCardHTML(item){
          const p = item.person || {};
          const who = p.username ? '@' + escapeHtml(p.username) : (p.name ? escapeHtml(p.name) : 'a user');
          const when = item.when ? fmtJobDate(new Date(item.when).getTime()) : '';
          const outcome = item.decision === 'listing_removed' ? 'Listing removed' : 'Dismissed';
          return `
            <div class="py-3 border-b border-gray-200">
              <div class="text-xs text-gray-400 mb-0.5">${outcome}${when ? ', ' + when : ''}</div>
              <div class="text-sm text-gray-700">Report on ${item.job ? escapeHtml(item.job.title) : 'a listing'} by ${who}</div>
            </div>`;
        }

        // One approved/declined applicant: plain text on the page background
        function adminReviewedRowHTML(app){
          const p = app.person || {};
          const name = p.name || p.username || 'Unnamed user';
          const whenIso = app.poster_reviewed_at || app.poster_applied_at;
          const when = whenIso ? fmtJobDate(new Date(whenIso).getTime()) : '';
          const open = adminExpandedReviewedId === app.user_id;
          const roleLabel = (POSTER_ROLE_OPTIONS.find(([k]) => k === app.poster_role) || [null, app.poster_role || 'Not specified'])[1];
          const categoryLabel = (POSTER_CATEGORY_OPTIONS.find(([k]) => k === app.poster_business_category) || [null, ''])[1];
          const established = app.poster_business_established ? fmtJobDate(new Date(app.poster_business_established).getTime()) : '';
          const isApproved = app.poster_status === 'approved';
          const details = open ? `
            <div class="pt-3">
              <div class="text-xs text-gray-500 mb-2">${escapeHtml(roleLabel)}${categoryLabel ? ', ' + escapeHtml(categoryLabel) : ''}${established ? ', Est. ' + established : ''}${app.poster_business_website ? `, <a href="${escapeHtml(app.poster_business_website)}" target="_blank" rel="noopener" style="color:${NAVY};">Website</a>` : ''}</div>
              ${app.poster_business_info ? `<div class="text-xs text-gray-600 mb-3" style="white-space:pre-wrap;">${escapeHtml(app.poster_business_info)}</div>` : `<div class="text-xs text-gray-400 mb-3">No additional details provided.</div>`}
              <div class="flex items-center gap-2 mb-2">
                ${posterIdVerificationBadgeHTML(app.poster_id_verification_status)}
                ${app.poster_id_type ? `<span class="text-[11px] text-gray-400">${escapeHtml(app.poster_id_type)}${app.poster_id_country ? ` (${escapeHtml(app.poster_id_country)})` : ''}</span>` : ''}
              </div>
              <div class="flex gap-2 mb-3">
                ${adminAttachmentPreviewHTML(app.poster_id_document_url, 'ID front')}
                ${app.poster_id_document_back_url ? adminAttachmentPreviewHTML(app.poster_id_document_back_url, 'ID back') : ''}
              </div>
              ${app.poster_selfie_url ? `<div class="flex items-center gap-2 mb-2">${posterSelfieVerificationBadgeHTML(app.poster_selfie_verification_status)}</div><div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(app.poster_selfie_url, 'Selfie')}</div>` : ''}
              ${app.poster_proof_of_residence_url ? `<div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(app.poster_proof_of_residence_url, 'Proof of residence')}</div>` : ''}
              ${app.poster_business_document_url ? `<div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(app.poster_business_document_url, 'Business doc')}</div>` : ''}
              ${isApproved
                ? `<button onclick="revokePosterApproval('${app.user_id}')" class="w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-rose-500">Remove approval</button>`
                : `<button onclick="restorePosterApproval('${app.user_id}')" class="w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white" style="background:${NAVY};">Approve instead</button>`}
            </div>` : '';
          return `
            <div class="py-3 border-b border-gray-200 flex items-center gap-2">
              <button type="button" onclick="openAdminPosterDetail('${app.user_id}')" class="flex-1 min-w-0 flex items-center gap-3 text-left">
                <div class="ph-av w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0">${p.photo ? `<img alt="Profile photo" src="${escapeHtml(p.photo)}" class="w-full h-full object-cover">` : avFace(name, 'user', 'w-5 h-5')}</div>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-sm text-gray-800 truncate">${escapeHtml(name)}</div>
                  <div class="text-xs text-gray-400 truncate">${p.username ? '@' + escapeHtml(p.username) : ''}${app.poster_business_name ? (p.username ? ', ' : '') + escapeHtml(app.poster_business_name) : ''}${when ? ', ' + when : ''}</div>
                </div>
              </button>
              <button type="button" onclick="event.stopPropagation(); openAdminPosterMenu('${app.user_id}')" aria-label="More options" class="w-9 h-9 flex items-center justify-center text-gray-400 flex-shrink-0">${IconBold('dots','w-5 h-5')}</button>
            </div>`;
        }

        // ---- Moderation: three-dot menu, message, freeze, permanent block ----
        function adminCloseMenuSheet(){
          document.querySelectorAll('#admin-menu-backdrop, #admin-menu-sheet, #admin-menu-style, #admin-msg-backdrop, #admin-msg-sheet').forEach(el => el.remove());
        }
        function adminAfterChange(){
          adminCloseMenuSheet();
          adminDetailUserId = null;
          adminPosterApplications = adminPosterApplications.filter(a => a.poster_status === 'pending');
          adminHistoryLoaded = false;
          if (['approved','declined','frozen','blocked','log'].includes(adminDashboardTab)) loadAdminHistoryData();
          refreshAdminDashboardDom();
        }
        function openAdminPosterMenu(userId){
          const app = adminFindApplicant(userId);
          if (!app) return;
          adminCloseMenuSheet();
          const st = app.poster_status;
          const row = (fn, icon, label, sub, cls) => {
            const danger = cls && cls.indexOf('red') > -1;
            const pillBg = danger ? '#fef2f2' : '#eff6ff';
            return `
            <button onclick="${fn}" class="admin-menu-row w-full flex items-center gap-4 px-6 py-4 text-left ${cls || 'text-gray-800'}" style="background:transparent;">
              <span class="flex-1 min-w-0"><span class="block" style="line-height:1.3;font-family:'Montserrat',system-ui,sans-serif;font-weight:500;font-size:15px;">${label}</span>${sub ? `<span class="block text-xs text-gray-400 font-normal" style="margin-top:3px;line-height:1.35;">${sub}</span>` : ''}</span>
            </button>`;
          };
          let rows = row(`adminOpenMessageSheet('${userId}')`, 'comment', 'Address report', 'Send them a personal notification');
          if (st === 'approved') rows += row(`adminFreezePoster('${userId}')`, 'lock', 'Freeze poster status', 'Pause posting without removing them');
          if (st === 'frozen') rows += row(`adminUnfreezePoster('${userId}')`, 'check', 'Unfreeze poster status', 'Restore their posting access');
          if (st === 'approved' || st === 'frozen') rows += row(`revokePosterApproval('${userId}')`, 'trash', 'Remove from posters', 'They can reapply later', 'text-red-500');
          if (st !== 'blocked') rows += row(`adminBlockPoster('${userId}')`, 'close', 'Block permanently', 'Their company and ID can never be used again', 'text-red-500');
          document.body.insertAdjacentHTML('beforeend', `
            <div id="admin-menu-backdrop" onclick="adminCloseMenuSheet()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div id="admin-menu-sheet" class="bg-white" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;padding:10px 0 calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 30px rgba(0,0,0,.18);animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);max-width:640px;margin:0 auto;">
              <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 8px;"></div>
              <div style="padding-top:6px;">${rows}</div>
            </div>
            <style id="admin-menu-style">#admin-menu-sheet .admin-menu-row + .admin-menu-row{border-top:1px solid #eef0f3;}#admin-menu-sheet .admin-menu-row{box-shadow:none;}</style>`);
        }

        function adminOpenMessageSheet(userId){
          const app = adminFindApplicant(userId);
          if (!app) return;
          adminCloseMenuSheet();
          const p = app.person || {};
          const name = p.name || p.username || 'this user';
          document.body.insertAdjacentHTML('beforeend', `
            <div id="admin-msg-sheet" class="bg-white" style="position:fixed;left:0;right:0;top:0;height:100dvh;z-index:11001;display:flex;flex-direction:column;max-width:640px;margin:0 auto;">
              <div style="position:relative;display:flex;align-items:center;justify-content:center;padding:calc(20px + env(safe-area-inset-top,0px)) 20px 12px;border-bottom:1px solid #eef0f3;">
                <button onclick="adminCloseMenuSheet()" aria-label="Back" style="position:absolute;left:20px;bottom:12px;color:${NAVY};">${IconBold('back','w-5 h-5')}</button>
                <div class="font-semibold font-display text-center" style="font-size:20px;color:${NAVY};">Address report</div>
              </div>
              <div style="flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;">
                <div class="text-xs text-gray-400 mb-4 text-center">They'll get this as a personal notification from Stittch.</div>
                <input id="admin-msg-title" type="text" maxlength="80" placeholder="Title (optional)" class="w-full mb-3 px-4 py-3 rounded-xl border border-gray-200 text-sm" />
                <textarea id="admin-msg-text" maxlength="600" placeholder="Type your message about their report or account…" class="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm resize-none" style="flex:1;min-height:140px;"></textarea>
              </div>
              <div style="display:flex;gap:8px;padding:12px 20px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #eef0f3;background:#fff;">
                <button onclick="adminCloseMenuSheet()" class="sheet-pill flex-1 py-3 rounded-2xl text-sm">Cancel</button>
                <button id="admin-msg-send" onclick="adminSendPosterMessage('${userId}')" class="sheet-pill sheet-pill-go flex-1 py-3 rounded-2xl text-sm">Send</button>
              </div>
            </div>`);
          const vv = window.visualViewport;
          if (vv) {
            const fit = () => { const el = document.getElementById('admin-msg-sheet'); if (!el) { vv.removeEventListener('resize', fit); return; } el.style.height = vv.height + 'px'; el.style.top = vv.offsetTop + 'px'; };
            vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
          }
          setTimeout(() => { const t = document.getElementById('admin-msg-text'); if (t) t.focus(); }, 80);
        }

        async function adminSendPosterMessage(userId){
          const text = ((document.getElementById('admin-msg-text') || {}).value || '').trim();
          const title = ((document.getElementById('admin-msg-title') || {}).value || '').trim();
          if (!text) { openAppAlertModal('Type a message first.'); return; }
          const btn = document.getElementById('admin-msg-send');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; }
          const ok = await notifyUserRemote(userId, { type: 'admin_message', title: title || 'Message from Stittch', message: text });
          adminCloseMenuSheet();
          openAppAlertModal(ok ? 'Message sent.' : "Couldn't send the message. Please try again.");
        }

        async function adminSetStatusDirect(userId, status, extra){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return false;
          const me = await getCachedAuthUser();
          const patch = Object.assign({ poster_status: status, poster_reviewed_at: new Date().toISOString(), poster_reviewed_by: me ? me.id : null }, extra || {});
          let { error } = await sb.from(PROFILES_TABLE).update(patch).eq('user_id', userId);
          if (error && /poster_frozen_at|poster_blocked_at|poster_moderation_note/i.test(error.message || '')) {
            ['poster_frozen_at','poster_blocked_at','poster_moderation_note'].forEach(k => delete patch[k]);
            ({ error } = await sb.from(PROFILES_TABLE).update(patch).eq('user_id', userId));
          }
          if (error) { console.warn('Changing poster status failed:', error); return false; }
          return true;
        }

        function adminFreezePoster(userId){
          adminCloseMenuSheet();
          openAppConfirmModal('Freeze poster status?', "They keep their approval on record but can't post until you unfreeze them. They'll be notified.", 'Freeze', async () => {
            const ok = await adminSetStatusDirect(userId, 'frozen', { poster_frozen_at: new Date().toISOString() });
            if (!ok) { openAppAlertModal("Couldn't freeze this poster right now. Please try again."); return; }
            notifyUserRemote(userId, { type: 'poster_frozen', title: 'Poster access frozen', message: 'Your ability to post jobs & opportunities has been frozen while we review your account.' });
            const app = adminFindApplicant(userId); if (app) app.poster_status = 'frozen';
            adminAfterChange();
          });
        }
        function adminUnfreezePoster(userId){
          adminCloseMenuSheet();
          openAppConfirmModal('Unfreeze poster status?', 'They will be able to post opportunities again.', 'Unfreeze', async () => {
            const ok = await adminSetStatusDirect(userId, 'approved', { poster_frozen_at: null });
            if (!ok) { openAppAlertModal("Couldn't unfreeze this poster. Please try again."); return; }
            notifyUserRemote(userId, { type: 'poster_unfrozen', title: 'Poster access restored', message: 'Your ability to post jobs & opportunities has been restored.' });
            const app = adminFindApplicant(userId); if (app) app.poster_status = 'approved';
            adminAfterChange();
          });
        }
        function adminBlockPoster(userId){
          adminCloseMenuSheet();
          openAppConfirmModal('Block permanently?', "This can't be undone. Their account, email, business name/website and ID details are added to a blocklist, so none of them can be used to create or apply for a poster account again.", 'Block', async () => {
            const sb = getSupabaseClient();
            if (!sb || !isCurrentUserAdmin()) return;
            const { error } = await sb.rpc('block_poster', { target_user: userId, reason: 'Blocked by admin from Admin Dashboard' });
            if (error) { console.warn('block_poster failed:', error); openAppAlertModal("Couldn't block this poster right now. Please try again."); return; }
            notifyUserRemote(userId, { type: 'poster_blocked', title: 'Poster access removed', message: 'Your account is no longer eligible to post jobs & opportunities on Stittch.' });
            const app = adminFindApplicant(userId); if (app) app.poster_status = 'blocked';
            adminAfterChange();
          });
        }

        // ---- Full-page view of one poster applicant (opened by tapping their name) ----
        function adminFindApplicant(userId){
          return adminReviewedApplications.find(a => a.user_id === userId)
            || adminPosterApplications.find(a => a.user_id === userId) || null;
        }
        function openAdminPosterDetail(userId){
          adminDetailUserId = userId;
          const ov = document.getElementById('overlay');
          if (ov) { ov.innerHTML = adminDashboardHTML(); const sc = ov.querySelector('.overflow-y-auto'); if (sc) sc.scrollTop = 0; }
        }
        function closeAdminPosterDetail(){
          adminDetailUserId = null;
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = adminDashboardHTML();
        }
        function adminPosterDetailHTML(){
          const app = adminFindApplicant(adminDetailUserId);
          if (!app) { adminDetailUserId = null; return null; }
          const p = app.person || {};
          const name = p.name || p.username || 'Unnamed user';
          const roleLabel = (POSTER_ROLE_OPTIONS.find(([k]) => k === app.poster_role) || [null, app.poster_role || 'Not specified'])[1];
          const categoryLabel = (POSTER_CATEGORY_OPTIONS.find(([k]) => k === app.poster_business_category) || [null, ''])[1];
          const established = app.poster_business_established ? fmtJobDate(new Date(app.poster_business_established).getTime()) : '';
          const applied = app.poster_applied_at ? fmtJobDate(new Date(app.poster_applied_at).getTime()) : '';
          const reviewed = app.poster_reviewed_at ? fmtJobDate(new Date(app.poster_reviewed_at).getTime()) : '';
          const st = app.poster_status;
          const statusLabel = st === 'frozen' ? 'Frozen' : st === 'blocked' ? 'Blocked permanently' : '';
          const statusCls = st === 'blocked' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600';
          const field = (label, val) => val ? `<div class="py-2.5 border-b border-gray-100"><div class="text-[11px] uppercase tracking-wide text-gray-400 mb-0.5">${label}</div><div class="text-sm text-gray-800" style="white-space:pre-wrap;overflow-wrap:anywhere;">${val}</div></div>` : '';
          const attach = (url, label) => url ? `<div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(url, label)}</div>` : '';
          const uid = app.user_id;
          let actions = '';
          if (st === 'approved') actions = `<button onclick="revokePosterApproval('${uid}')" class="cd-btn cd-danger">Remove from posters</button>`;
          else if (st === 'frozen') actions = `<button onclick="adminUnfreezePoster('${uid}')" class="cd-btn cd-primary">Unfreeze poster status</button>`;
          else if (st === 'blocked') actions = `<div class="cd-note">This poster, their business and their ID are permanently blocked.</div>`;
          else if (st === 'denied') actions = `<button onclick="restorePosterApproval('${uid}')" class="cd-btn cd-primary">Approve as poster</button>`;
          else actions = `<button onclick="reviewPosterApplication('${uid}','denied')" class="cd-btn cd-ghost">Deny</button><button onclick="reviewPosterApplication('${uid}','approved')" class="cd-btn cd-primary">Approve</button>`;
          // One status row: icon, title, a coloured chip and a short line of detail
          const chipFor = (status, hasFile) => {
            if (!hasFile) return ['cd-chip-gray', 'Not provided'];
            const m = { verified: ['cd-chip-green', 'Verified'], pending: ['cd-chip-amber', 'Checking'], needs_review: ['cd-chip-amber', 'Needs a look'], manual: ['cd-chip-amber', 'For your review'], failed: ['cd-chip-red', "Didn't match"], error: ['cd-chip-gray', 'Check unavailable'] };
            return m[status] || ['cd-chip-gray', 'Not checked'];
          };
          const resultNote = (r) => {
            try { const o = (typeof r === 'string') ? JSON.parse(r) : r; return o ? String(o.ResultText || o.result_text || o.reason || o.note || '') : ''; } catch (e) { return ''; }
          };
          const vrow = (icon, title, status, hasFile, detail) => {
            const [cls, lab] = chipFor(status, hasFile);
            return `<div class="cd-vrow"><div class="cd-vic">${Icon(icon, 'w-5 h-5')}</div><div class="cd-vmain"><div class="cd-vtitle">${title}</div>${detail ? `<div class="cd-vsub">${escapeHtml(detail)}</div>` : ''}</div><span class="cd-chip ${cls}">${lab}</span></div>`;
          };
          const idDetail = [app.poster_id_type ? (app.poster_id_type + (app.poster_id_country ? ' (' + app.poster_id_country + ')' : '')) : '', resultNote(app.poster_id_verification_result)].filter(Boolean).join(', ');
          const selfieDetail = resultNote(app.poster_selfie_verification_result) || (app.poster_selfie_url ? 'Live selfie compared with the ID photo' : '');
          const tile = (url, label) => {
            if (!url) return `<div class="cd-tile cd-tile-empty"><span>${Icon('doc', 'w-6 h-6')}</span><div class="cd-tile-lab">${escapeHtml(label)}</div><div class="cd-tile-sub">Not provided</div></div>`;
            const kind = adminAttachmentKind(url);
            const enc = encodeURIComponent(url);
            if (kind === 'image') {
              return `<button type="button" class="cd-tile" onclick="adminOpenPrivateFile('${enc}','image','')"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-src="${enc}" onload="adminHydratePrivateImg(this)" alt="${escapeHtml(label)}"><div class="cd-tile-cap"><span>${escapeHtml(label)}</span><span>${Icon('plus', 'w-3.5 h-3.5')}</span></div></button>`;
            }
            const fileName = `${label}${/\.pdf$/i.test(url) ? '.pdf' : ''}`;
            return `<button type="button" class="cd-tile cd-tile-doc" onclick="adminOpenPrivateFile('${enc}','doc','${encodeURIComponent(fileName)}')"><span>${Icon('doc', 'w-7 h-7')}</span><div class="cd-tile-lab">${escapeHtml(label)}</div><div class="cd-tile-sub">View document</div></button>`;
          };
          const kv = (label, val) => val ? `<div class="cd-kv"><div class="cd-k">${label}</div><div class="cd-v">${val}</div></div>` : '';
          const emailHtml = app.poster_email ? `<a href="mailto:${escapeHtml(app.poster_email)}">${escapeHtml(app.poster_email)}</a>` : '<span class="cd-muted">Not on file</span>';
          const siteHtml = app.poster_business_website ? `<a href="${escapeHtml(app.poster_business_website)}" target="_blank" rel="noopener">${escapeHtml(app.poster_business_website)}</a>` : '';
          return `
            <div class="flex-1 overflow-y-auto cd-page">
              <div>${overlayHeader('Creator details', '20px', 'closeAdminPosterDetail()', null, {center:true, pb: '10px', deskCrumb: [['Jobs', "closeOverlay()"], ['Creator details']]})}</div>
              <div class="cd-wrap">
                <div class="cd-hero">
                  <div class="cd-avatar">${p.photo ? `<img src="${escapeHtml(p.photo)}" alt="">` : avFace(name, 'user', 'w-9 h-9')}</div>
                  <div class="cd-hero-main">
                    <div class="cd-name">${escapeHtml(name)}</div>
                    <div class="cd-handle">${p.username ? '@' + escapeHtml(p.username) : ''}</div>
                    <div class="cd-pills">
                      ${statusLabel ? `<span class="cd-chip ${st === 'blocked' ? 'cd-chip-red' : 'cd-chip-amber'}">${statusLabel}</span>` : (st === 'approved' ? '<span class="cd-chip cd-chip-green">Approved poster</span>' : st === 'denied' ? '<span class="cd-chip cd-chip-gray">Not approved</span>' : '<span class="cd-chip cd-chip-amber">Awaiting review</span>')}
                      ${applied ? `<span class="cd-chip cd-chip-gray">Applied ${applied}</span>` : ''}
                    </div>
                  </div>
                  <button type="button" onclick="openAdminPosterMenu('${uid}')" aria-label="More options" class="cd-menu">${IconBold('dots', 'w-5 h-5')}</button>
                </div>

                <div class="cd-card">
                  <div class="cd-h">Verification</div>
                  ${vrow('doc', 'ID document', app.poster_id_verification_status, !!app.poster_id_document_url, idDetail)}
                  ${vrow('user', 'Selfie and face match', app.poster_selfie_verification_status, !!app.poster_selfie_url, selfieDetail)}
                  ${vrow('doc', 'Business document', app.poster_business_document_url ? 'manual' : '', !!app.poster_business_document_url, app.poster_business_document_url ? 'Reviewed by you, not checked automatically' : '')}
                </div>

                <div class="cd-card">
                  <div class="cd-h">About the business</div>
                  ${kv('Business / organisation', app.poster_business_name ? escapeHtml(app.poster_business_name) : '')}
                  ${kv('Role', escapeHtml(roleLabel))}
                  ${kv('Category', categoryLabel ? escapeHtml(categoryLabel) : '')}
                  ${kv('Established', established)}
                  ${kv('Email', emailHtml)}
                  ${kv('Website', siteHtml)}
                  ${kv('About', app.poster_business_info ? escapeHtml(app.poster_business_info) : '<span class="cd-muted">No additional details provided.</span>')}
                  ${kv('Last reviewed', reviewed)}
                </div>

                <div class="cd-card">
                  <div class="cd-h">Documents <span class="cd-h-sub">Private. Only admins can see these.</span></div>
                  <div class="cd-tiles">
                    ${tile(app.poster_id_document_url, 'ID front')}
                    ${tile(app.poster_id_document_back_url, 'ID back')}
                    ${tile(app.poster_selfie_url, 'Selfie')}
                    ${tile(app.poster_proof_of_residence_url, 'Proof of residence')}
                    ${tile(app.poster_business_document_url, 'Business document')}
                  </div>
                </div>
              </div>
              <div class="cd-actions"><div class="cd-actions-in">${actions}</div></div>
            </div>`;
        }

        function toggleAdminReviewedRow(userId){
          adminExpandedReviewedId = adminExpandedReviewedId === userId ? null : userId;
          refreshAdminDashboardDom();
        }

        async function setPosterDecision(userId, decision){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return;
          const me = await getCachedAuthUser();
          try {
            const { error } = await sb.from(PROFILES_TABLE).update({
              poster_status: decision,
              poster_reviewed_at: new Date().toISOString(),
              poster_reviewed_by: me ? me.id : null,
            }).eq('user_id', userId);
            if (error) { openAppAlertModal("Couldn't save that change. Please try again."); return; }
            notifyUserRemote(userId, {
              type: decision === 'approved' ? 'poster_approved' : 'poster_denied',
              title: decision === 'approved' ? 'You can now post on Career Space' : 'Poster access update',
              message: decision === 'approved'
                ? "Your application to post jobs & opportunities was approved. Open Career Space's menu to post your first listing."
                : "Your access to post jobs & opportunities has been removed. You're welcome to update your details and reapply.",
            });
            const app = adminReviewedApplications.find(a => a.user_id === userId);
            if (app) { app.poster_status = decision; app.poster_reviewed_at = new Date().toISOString(); }
            adminExpandedReviewedId = null;
            adminDetailUserId = null;
            refreshAdminDashboardDom();
          } catch (e) { console.warn('Changing poster decision threw an error:', e); }
        }

        function revokePosterApproval(userId){
          if (typeof adminCloseMenuSheet === 'function') adminCloseMenuSheet();
          openAppConfirmModal('Remove from posters?', "They won't be able to post opportunities anymore. They can reapply later.", 'Remove', () => setPosterDecision(userId, 'denied'));
        }
        function restorePosterApproval(userId){
          setPosterDecision(userId, 'approved');
        }

        async function reviewPosterApplication(userId, decision){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return;
          const me = await getCachedAuthUser();
          try {
            const { error } = await sb.from(PROFILES_TABLE).update({
              poster_status: decision,
              poster_reviewed_at: new Date().toISOString(),
              poster_reviewed_by: me ? me.id : null,
            }).eq('user_id', userId);
            if (error) { openAppAlertModal("Couldn't save that decision. Please try again."); return; }
            notifyUserRemote(userId, {
              type: decision === 'approved' ? 'poster_approved' : 'poster_denied',
              title: decision === 'approved' ? 'You can now post on Career Space' : 'Poster application update',
              message: decision === 'approved'
                ? "Your application to post jobs & opportunities was approved. Open Career Space's menu to post your first listing."
                : "Your application to post jobs & opportunities wasn't approved this time. You're welcome to update your details and reapply.",
            });
            adminPosterApplications = adminPosterApplications.filter(a => a.user_id !== userId);
            adminDetailUserId = null;
            adminHistoryLoaded = false;
            refreshAdminDashboardDom();
          } catch (e) { console.warn('Reviewing poster application threw an error:', e); }
        }

        async function reviewOpportunityReport(reportId, action){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return;
          const report = adminOpenReports.find(r => r.id === reportId);
          try {
            if (action === 'delete_listing' && report && report.opportunity_id) {
              const job = findJob(report.opportunity_id);
              if (job) {
                const bucket = jobBucketFor(job);
                const idx = bucket.indexOf(job);
                if (idx !== -1) bucket.splice(idx, 1);
                await deleteOpportunityRemote(job.id);
              }
            }
            await sb.from(OPPORTUNITY_REPORTS_TABLE).update({ status: action === 'delete_listing' ? 'reviewed' : 'dismissed' }).eq('id', reportId);
            adminOpenReports = adminOpenReports.filter(r => r.id !== reportId);
            refreshAdminDashboardDom();
            const jobsContentEl = document.getElementById('jobs-content');
            if (jobsContentEl) jobsContentEl.innerHTML = jobsContent();
          } catch (e) { console.warn('Reviewing report threw an error:', e); }
        }

        function adminDashboardTabs(){
          const approvedCount = adminReviewedApplications.filter(x => x.poster_status === 'approved').length;
          const declinedCount = adminReviewedApplications.filter(x => x.poster_status === 'denied').length;
          const frozenCount = adminReviewedApplications.filter(x => x.poster_status === 'frozen').length;
          const blockedCount = adminReviewedApplications.filter(x => x.poster_status === 'blocked').length;
          const tabs = [['applications', `Pending${adminPosterApplications.length ? ` (${adminPosterApplications.length})` : ''}`], ['approved', `Approved${adminHistoryLoaded ? ` (${approvedCount})` : ''}`], ['declined', `Declined${adminHistoryLoaded ? ` (${declinedCount})` : ''}`], ['frozen', `Frozen${adminHistoryLoaded ? ` (${frozenCount})` : ''}`], ['blocked', `Blocked${adminHistoryLoaded ? ` (${blockedCount})` : ''}`], ['reports', `Reports${adminOpenReports.length + adminContentReports.length ? ` (${adminOpenReports.length + adminContentReports.length})` : ''}`], ['log', 'Report log'], ['verified', 'Verified users']].concat(typeof creatorAdminTabs === 'function' ? creatorAdminTabs() : []);
          tabs.unshift(['mydashboard', 'My Dashboard']);
          tabs.unshift(['overview', 'Overview']);
          return tabs;
        }

        // Guesses whether a poster-application attachment URL is an image (shown as an actual
        // thumbnail) or a document like a PDF (opened in the same in-app doc viewer messaging uses
        async function careerOpenResume(){
          const p = (typeof careerStartProfile !== 'undefined') ? careerStartProfile : null;
          const u = p && p.resumeDataUrl;
          if (!u) return;
          const name = (p.resumeFileName || 'resume');
          if (String(u).indexOf('data:') === 0) {
            const a = document.createElement('a'); a.href = u; a.download = name; a.target = '_blank';
            document.body.appendChild(a); a.click(); a.remove(); return;
          }
          const w = window.open('', '_blank');
          let href = u;
          try {
            const sb = getSupabaseClient();
            const m = String(u).match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/resume-files\/([^?#]+)/);
            if (sb && m) {
              const { data, error } = await sb.storage.from('resume-files').createSignedUrl(decodeURIComponent(m[1]), 600);
              if (!error && data && data.signedUrl) href = data.signedUrl;
            }
          } catch (e) {}
          if (w) w.location.href = href; else window.location.href = href;
        }

        function adminAttachmentKind(url){
          const clean = (url || '').split('?')[0].toLowerCase();
          if (/\.(jpe?g|png|gif|webp|bmp|heic)$/.test(clean)) return 'image';
          return 'doc';
        }
        // Renders one applicant attachment (photo / ID / business doc) so an admin can see what
        // was actually submitted at a glance, and open it in place
        async function adminSignPosterFile(url){
          try {
            const sb = getSupabaseClient();
            const m = String(url || '').match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/(poster-id-documents|poster-selfies|poster-proof-of-residence|poster-business-documents)\/([^?#]+)/);
            if (!sb || !m) return url;
            const { data, error } = await sb.storage.from(m[1]).createSignedUrl(decodeURIComponent(m[2]), 600);
            return (!error && data && data.signedUrl) ? data.signedUrl : url;
          } catch (e) { return url; }
        }
        // Called by the placeholder <img alt="Image"> once it loads: swaps in the signed URL exactly once.
        async function adminHydratePrivateImg(img){
          if (!img || img.dataset.done) return;
          img.dataset.done = '1';
          img.src = await adminSignPosterFile(decodeURIComponent(img.dataset.src || ''));
        }
        async function adminOpenPrivateFile(encodedUrl, kind, encodedName){
          const signed = await adminSignPosterFile(decodeURIComponent(encodedUrl));
          if (kind === 'image') openConvoImageViewer(encodeURIComponent(signed), true);
          else openConvoDocViewer(encodeURIComponent(signed), encodedName);
        }
        function adminAttachmentPreviewHTML(url, label){
          if (!url) return `<span class="flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-500 jb-pill">${Icon('doc','w-3.5 h-3.5')} No ${label.toLowerCase()}</span>`;
          const kind = adminAttachmentKind(url);
          const enc = encodeURIComponent(url);
          if (kind === 'image') {
            return `
              <button type="button" onclick="adminOpenPrivateFile('${enc}','image','')" class="flex flex-col rounded-2xl overflow-hidden bg-gray-100 flex-1" style="min-width:130px;">
                <img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-src="${enc}" onload="adminHydratePrivateImg(this)" class="w-full object-cover" style="height:150px;" alt="${escapeHtml(label)}">
                <span class="text-xs font-semibold text-gray-600 px-3 py-2 text-center">${escapeHtml(label)}, tap to enlarge</span>
              </button>`;
          }
          const fileName = `${label}${/\.pdf$/i.test(url) ? '.pdf' : ''}`;
          return `
            <button type="button" onclick="adminOpenPrivateFile('${enc}','doc','${encodeURIComponent(fileName)}')" class="flex flex-col items-center justify-center gap-2 rounded-2xl bg-gray-100 text-gray-600 flex-1" style="min-width:130px;height:150px;">
              ${Icon('doc','w-7 h-7')}
              <span class="text-xs font-semibold px-2 text-center">${escapeHtml(label)}, view document</span>
            </button>`;
        }

        // Shows what the automated Smile ID check found, if anything
        function posterIdVerificationBadgeHTML(status){
          const map = {
            pending:      { bg: 'bg-amber-50',   text: 'text-amber-600',   label: 'Checking ID…' },
            verified:     { bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'ID auto-verified' },
            needs_review: { bg: 'bg-amber-50',   text: 'text-amber-600',   label: 'ID needs a closer look' },
            failed:       { bg: 'bg-rose-50',    text: 'text-rose-600',    label: "ID didn't match" },
            error:        { bg: 'bg-gray-100',   text: 'text-gray-500',    label: 'Auto-check unavailable' },
          };
          const m = map[status];
          if (!m) return '';
          return `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${m.bg} ${m.text} flex-shrink-0 jb-pill">${m.label}</span>`;
        }

        // Same idea as posterIdVerificationBadgeHTML above, for the selfie liveness + face-match
        // check (see verifyPosterSelfieRemote)
        function posterSelfieVerificationBadgeHTML(status){
          const map = {
            pending:      { bg: 'bg-amber-50',   text: 'text-amber-600',   label: 'Checking selfie…' },
            verified:     { bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'Face match verified' },
            needs_review: { bg: 'bg-amber-50',   text: 'text-amber-600',   label: 'Selfie needs a closer look' },
            failed:       { bg: 'bg-rose-50',    text: 'text-rose-600',    label: "Selfie didn't match" },
            error:        { bg: 'bg-gray-100',   text: 'text-gray-500',    label: 'Auto-check unavailable' },
          };
          const m = map[status];
          if (!m) return '';
          return `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${m.bg} ${m.text} flex-shrink-0 jb-pill">${m.label}</span>`;
        }

        function adminApplicationCardHTML(app){
          const p = app.person || {};
          const roleLabel = (POSTER_ROLE_OPTIONS.find(([k]) => k === app.poster_role) || [null, app.poster_role || 'Not specified'])[1];
          const categoryLabel = (POSTER_CATEGORY_OPTIONS.find(([k]) => k === app.poster_business_category) || [null, ''])[1];
          const established = app.poster_business_established ? fmtJobDate(new Date(app.poster_business_established).getTime()) : '';
          return `
            <div class="py-4 mb-1 border-b border-gray-200">
              <div onclick="openAdminPosterDetail('${app.user_id}')" class="flex items-center gap-3 mb-2 cursor-pointer">
                <div class="ph-av w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0">${p.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(p.photo))}" class="w-full h-full object-cover">` : avFace(p.name || p.username, 'user', 'w-5 h-5')}</div>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-sm truncate">${escapeHtml(p.name || p.username || 'Unnamed user')}</div>
                  <div class="text-xs text-gray-400 truncate">${p.username ? '@' + escapeHtml(p.username) : ''}</div>
                </div>
                <span class="text-[10px] font-bold uppercase flex-shrink-0 text-gray-400">${escapeHtml(roleLabel)}</span>
                <button type="button" onclick="event.stopPropagation(); openAdminPosterMenu('${app.user_id}')" aria-label="More options" class="w-8 h-8 flex items-center justify-center text-gray-400 flex-shrink-0">${IconBold('dots','w-5 h-5')}</button>
              </div>
              ${app.poster_business_name ? `<div class="text-xs font-semibold text-gray-700 mb-1">${escapeHtml(app.poster_business_name)}</div>` : ''}
              <div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-400 mb-2">
                ${categoryLabel ? `<span>${escapeHtml(categoryLabel)}</span>` : ''}
                ${established ? `<span>Est. ${established}</span>` : ''}
                ${app.poster_business_website ? `<a href="${escapeHtml(app.poster_business_website)}" target="_blank" rel="noopener" style="color:${NAVY};">Website</a>` : ''}
              </div>
              ${app.poster_business_info ? `<div class="text-xs text-gray-600 mb-3" style="white-space:pre-wrap;">${escapeHtml(app.poster_business_info)}</div>` : `<div class="text-xs text-gray-400 mb-3">No additional details provided.</div>`}
              <div class="flex items-center gap-2 mb-2">
                ${posterIdVerificationBadgeHTML(app.poster_id_verification_status)}
                ${app.poster_id_type ? `<span class="text-[11px] text-gray-400">${escapeHtml(app.poster_id_type)}${app.poster_id_country ? ` (${escapeHtml(app.poster_id_country)})` : ''}</span>` : ''}
              </div>
              <div class="flex gap-2 mb-3">
                ${adminAttachmentPreviewHTML(app.poster_id_document_url, 'ID front')}
                ${app.poster_id_document_back_url ? adminAttachmentPreviewHTML(app.poster_id_document_back_url, 'ID back') : ''}
              </div>
              <div class="flex items-center gap-2 mb-2">
                ${posterSelfieVerificationBadgeHTML(app.poster_selfie_verification_status)}
              </div>
              ${app.poster_selfie_url ? `<div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(app.poster_selfie_url, 'Selfie')}</div>` : ''}
              ${app.poster_proof_of_residence_url ? `<div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(app.poster_proof_of_residence_url, 'Proof of residence')}</div>` : ''}
              ${app.poster_business_document_url ? `<div class="flex gap-2 mb-3">${adminAttachmentPreviewHTML(app.poster_business_document_url, 'Business doc')}</div>` : ''}
              <div class="flex gap-2">
                <button onclick="reviewPosterApplication('${app.user_id}','denied')" class="flex-1 px-3 py-2.5 rounded-xl text-xs font-semibold bg-gray-100 text-gray-600">Deny</button>
                <button onclick="reviewPosterApplication('${app.user_id}','approved')" class="flex-1 px-3 py-2.5 rounded-xl text-xs font-semibold text-white" style="background:${NAVY};">Approve</button>
              </div>
            </div>`;
        }

        // A reported person, post, glimpse or chat
        function adminContentReportHTML(r){
          const s = r.snapshot || {}, what = { post: 'Post by ', profile: 'Person: ', glimpse: 'Glimpse by ', chat: s.group ? 'Group chat: ' : 'Chat with ' }[r.content_type] || '';
          const name = (r.owner && r.owner.name) || s.name || s.authorName || 'Stittch member', by = r.person && (r.person.name || r.person.username) || 'a member';
          const n = adminContentReports.filter(x => x.content_type === r.content_type && x.content_id === r.content_id).length;
          const open = r.content_type === 'post' ? ['Open post', 'post'] : r.content_owner_id ? ['Open profile', 'person'] : null;
          return `
            <div class="adm-rep">
              <div class="adm-rep-t"><b>${escapeHtml(r.reason_label)}</b><small>${r.created_at ? fmtJobDate(new Date(r.created_at).getTime()) : ''}</small></div>
              <small>${what}${escapeHtml(name)}${n > 1 ? `, reported by ${n} people` : ''}</small>
              ${s.caption ? `<p>${escapeHtml(String(s.caption).slice(0, 240))}</p>` : ''}
              <small>Reported by ${escapeHtml(by)}</small>
              <div class="adm-rep-a">
                ${open ? `<button type="button" class="on" onclick="adminContentReportOpen('${r.id}','${open[1]}')">${open[0]}</button>` : ''}
                <button type="button" onclick="adminContentReportClose('${r.id}','actioned',this)">Dealt with</button>
                <button type="button" onclick="adminContentReportClose('${r.id}','dismissed',this)">Ignore</button>
              </div>
            </div>`;
        }
        function adminContentReportOpen(id, how){
          const r = adminContentReports.find(x => x.id === id); if (!r) return;
          if (how === 'post') { closeOverlay(); openPostById(Number(r.content_id) || r.content_id); return; }
          openPersonProfile(r.content_owner_id, r.owner ? { name: r.owner.name, username: r.owner.username, photo: r.owner.photo } : null);
          overlayReturnTo = 'adminDashboard';
        }
        async function adminContentReportClose(id, status, el){
          const sb = getSupabaseClient(); if (!sb || !isCurrentUserAdmin()) return;
          if (!adminContentReports.some(x => x.id === id) || el.disabled) return;
          el.disabled = true;
          const { data, error } = await sb.from('content_reports').update({ status, reviewed_by: await getCurrentUserId(), reviewed_at: new Date().toISOString() }).eq('id', id).select('id');
          if (error || !data || !data.length) { el.disabled = false; openAppAlertModal("Couldn't save that. Please try again."); return; }
          adminContentReports = adminContentReports.filter(x => x.id !== id);
          refreshAdminDashboardDom();
        }
        function adminReportCardHTML(report){
          const p = report.person || {};
          const job = report.job;
          const who = p.username ? '@' + escapeHtml(p.username) : (p.name ? escapeHtml(p.name) : 'a user');
          const when = report.created_at ? fmtJobDate(new Date(report.created_at).getTime()) : '';
          const sameCount = report.opportunity_id ? adminOpenReports.filter(r => String(r.opportunity_id) === String(report.opportunity_id)).length : 1;
          const raw = String(report.reason || '').trim();
          const nl = raw.indexOf('\n');
          const cat = raw ? (nl === -1 ? raw : raw.slice(0, nl)) : 'No reason given';
          const more = (raw && nl !== -1) ? raw.slice(nl + 1).trim() : '';
          const serious = /spam|scam|fraud|fake/i.test(cat);
          const chipFg = '#0A2540';
          const chipBg = 'rgba(10,37,64,0.08)';
          const tIcon = (typeof OPP_TYPE_ICONS !== 'undefined' && job && OPP_TYPE_ICONS[job.type]) || 'briefcase';
          const sub = job ? [job.company, job.type].filter(Boolean).map(escapeHtml).join(' &middot; ') : '';
          const btn = 'flex:1;padding:11px 8px;border-radius:14px;font-size:12px;font-weight:700;';
          return `
            <div style="background:#fff;border-radius:24px;padding:16px;margin-bottom:14px;box-shadow:0 4px 16px rgba(15,23,42,.06);border:1px solid rgba(0,0,0,.04);">
              <div style="display:flex;align-items:center;gap:12px;">
                <div style="min-width:0;flex:1;">
                  <div class="text-sm font-bold text-gray-900 truncate">${job ? escapeHtml(job.title) : 'Listing no longer available'}</div>
                  ${sub ? `<div class="text-xs text-gray-400 truncate" style="margin-top:2px;">${sub}</div>` : ''}
                </div>
                ${sameCount > 1 ? `<span class="jb-pill" style="flex-shrink:0;font-size:11px;font-weight:700;color:#4b5563;background:#f3f4f6;border-radius:999px;padding:4px 10px;">${sameCount} reports</span>` : ''}
              </div>
                <div class="text-xs font-semibold text-gray-600" style="margin-top:10px;">${escapeHtml(cat)}</div>
              ${more ? `<div class="text-xs text-gray-600" style="margin-top:10px;background:#f6f7f9;border-radius:16px;padding:12px;white-space:pre-wrap;">${escapeHtml(more)}</div>` : ''}
              <div style="display:flex;align-items:center;gap:10px;margin-top:12px;padding-bottom:14px;border-bottom:1px solid rgba(0,0,0,.06);">
                <span class="ph-av" style="width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${avFace(p.name || p.username, 'user', 'w-4 h-4')}</span>
                <div style="min-width:0;"><div class="text-xs font-bold text-gray-800 truncate">Reported by ${who}</div>${when ? `<div class="text-[11px] text-gray-400">${when}</div>` : ''}</div>
              </div>
              <div style="display:flex;gap:8px;margin-top:14px;">
                <button onclick="reviewOpportunityReport('${report.id}','dismiss')" style="${btn}background:#f1f3f6;color:#4b5563;">Dismiss</button>
                ${job ? `<button onclick="openJobDetail('${job.id}')" style="${btn}background:#fff;color:#1E90FF;border:1.5px solid #cfe3fb;">View listing</button>` : ''}
                <button onclick="reviewOpportunityReport('${report.id}','delete_listing')" style="${btn}background:#f43f5e;color:#fff;">Remove</button>
              </div>
            </div>`;
        }


        // ---- Admin: verify users (badge beside their name). Needs verified-users.sql on the database. ----
        let adminVerifyQuery = '';
        let adminVerifyRows = [];
        let adminVerifyLoading = false;
        let adminVerifySeq = 0;
        let adminVerifyTimer = null;
        function adminVerifiedShellHTML(){
          return `
            <div class="max-w-2xl mx-auto w-full admin-vf-wrap" style="padding-top:6px;">
              <div class="text-xs text-gray-400 mb-3" style="text-align:center;">Verified users get a badge beside their name across Stittch and show under the Verified filter in the feed.</div>
              <input id="admin-verify-search" type="text" value="${escapeHtml(adminVerifyQuery)}" oninput="adminVerifySearchInput(this.value)" placeholder="Search by name or username" autocomplete="off" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm mb-3">
              <div id="admin-verify-results" style="border:0;outline:0;box-shadow:none;background:transparent;">${adminVerifyResultsHTML()}</div>
            </div>`;
        }
        function adminVerifyResultsHTML(){
          if (adminVerifyLoading && !adminVerifyRows.length) return '<div class="text-center text-gray-400 text-sm py-8">Loading…</div>';
          if (!adminVerifyRows.length) return `<div class="text-center text-gray-400 text-sm py-8">${adminVerifyQuery ? 'No one found.' : 'No verified users yet. Search for someone to verify them.'}</div>`;
          const head = adminVerifyQuery ? '' : '<div class="text-[11px] font-bold uppercase tracking-wide text-gray-400 mb-1">Verified</div>';
          return head + adminVerifyRows.map(r => {
            const on = !!r.verified;
            const photo = r.photo ? `<img alt="Profile photo" src="${escapeHtml(r.photo)}" class="w-full h-full object-cover" onerror="this.style.display='none'">` : avFace(r.name || r.username, 'user', 'w-5 h-5');
            return `
              <div class="flex items-center gap-3" style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,0.08);">
                <div class="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center overflow-hidden flex-shrink-0 text-gray-500">${photo}</div>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-sm truncate flex items-center gap-1"><span class="truncate">${escapeHtml(r.name || r.username || 'Stittch member')}</span>${on ? verifiedBadge() : ''}</div>
                  <div class="text-xs text-gray-500 truncate">${r.username ? '@' + escapeHtml(String(r.username).replace(/^@/, '')) : ''}</div>
                </div>
                <button onclick="adminVerifyToggle('${escapeHtml(String(r.user_id))}')" role="switch" aria-checked="${on}" aria-label="${on ? 'Remove verification' : 'Verify'}" class="relative flex-shrink-0" style="width:44px;height:26px;border-radius:9999px;border:1px solid ${on ? 'transparent' : '#d1d5db'};background:${on ? `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` : '#e5e7eb'};transition:background .15s ease;">
                  <span data-sw="${on ? 1 : 0}" data-swx="18" style="position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.35);transform:translateX(${on ? '18px' : '0'});transition:transform .5s cubic-bezier(.34,1.56,.64,1);"></span>
                </button>
              </div>`;
          }).join('');
        }
        function adminVerifyRender(){
          const el = document.getElementById('admin-verify-results');
          if (el) el.innerHTML = adminVerifyResultsHTML();
        }
        function adminVerifySearchInput(v){
          adminVerifyQuery = String(v || '').trim();
          clearTimeout(adminVerifyTimer);
          adminVerifyTimer = setTimeout(() => adminVerifyLoad(adminVerifyQuery), 250);
        }
        async function adminVerifyLoad(q){
          const sb = getSupabaseClient();
          if (!sb || !isCurrentUserAdmin()) return;
          const seq = ++adminVerifySeq;
          adminVerifyLoading = true;
          adminVerifyRender();
          try {
            let query = sb.from('public_profiles').select('user_id, name, username, photo, verified').or('deleted.is.null,deleted.eq.false');
            if (q) {
              const safe = q.replace(/^@/, '').replace(/[%,()*\\]/g, ' ').trim();
              if (safe) query = query.or(`name.ilike.%${safe}%,username.ilike.%${safe}%`);
            } else {
              query = query.eq('verified', true);
            }
            const { data, error } = await query.order('name', { ascending: true }).limit(30);
            if (seq !== adminVerifySeq) return;
            if (error) {
              adminVerifyRows = [];
              adminVerifyLoading = false;
              const el = document.getElementById('admin-verify-results');
              if (el) el.innerHTML = '<div class="text-center text-gray-400 text-sm py-8">Couldn’t load users. Run verified-users.sql in Supabase first, then try again.</div>';
              return;
            }
            adminVerifyRows = data || [];
          } catch (e) { adminVerifyRows = []; }
          adminVerifyLoading = false;
          adminVerifyRender();
        }
        async function adminVerifyToggle(userId){
          const row = adminVerifyRows.find(r => String(r.user_id) === String(userId));
          if (!row || row._busy) return;
          const next = !row.verified;
          row._busy = true;
          row.verified = next;            // flip the switch straight away
          adminVerifyRender();
          let ok = false;
          try { ok = await adminSetUserVerified(userId, next); } catch (e) { ok = false; }
          row._busy = false;
          if (!ok) row.verified = !next;  // couldn't save: put it back
          adminVerifyRender();            // a just-unverified row stays in the list until the next search
        }

        function adminBodyHTML(){
          const tab0 = adminDashboardTab;
          if (tab0 === 'overview') return adminOverviewHTML();
          if (tab0 === 'mydashboard') return myDashboardInlineHTML();
          if (tab0 === 'verified') return adminVerifiedShellHTML();
          if (typeof CREATOR_ADMIN_TABS !== 'undefined' && CREATOR_ADMIN_TABS.includes(tab0)) return adminSubPillsHTML() + adminBodyCoreHTML();
          let charts = '';
          try { charts = adminPosterChartsHTML(tab0); } catch (e) { charts = ''; }
          return adminSubPillsHTML() + charts + adminBodyCoreHTML();
        }
        function adminBodyCoreHTML(){
          const empty = msg => `<div class="text-center text-gray-400 text-sm py-8">${msg}</div>`;
          const tab = adminDashboardTab;
          if (typeof CREATOR_ADMIN_TABS !== 'undefined' && CREATOR_ADMIN_TABS.includes(tab)) return creatorAdminBodyHTML(tab);
          if (tab === 'approved' || tab === 'declined' || tab === 'frozen' || tab === 'blocked' || tab === 'log') {
            if (adminHistoryLoading || !adminHistoryLoaded) return empty('Loading…');
            if (tab === 'log') return adminHistoryItems.length ? adminHistoryItems.map(adminHistoryCardHTML).join('') : empty('No closed reports yet.');
            const want = tab === 'approved' ? 'approved' : tab === 'frozen' ? 'frozen' : tab === 'blocked' ? 'blocked' : 'denied';
            const rows = adminReviewedApplications.filter(a => a.poster_status === want);
            return rows.length ? rows.map(adminReviewedRowHTML).join('') : empty(tab === 'approved' ? 'No approved posters.' : tab === 'frozen' ? 'No frozen posters.' : tab === 'blocked' ? 'No blocked posters.' : 'No declined applications.');
          }
          if (adminDashboardLoading) return empty('Loading…');
          if (tab === 'applications') return adminPosterApplications.length ? adminPosterApplications.map(adminReviewedRowHTML).join('') : ghostEmptyHTML('No pending poster applications.', ghostSample(() => [0, 1].map(i => adminReviewedRowHTML({ user_id: 'g' + i, person: { name: 'Sample Name', username: 'sample' }, poster_status: 'pending', poster_applied_at: new Date().toISOString(), poster_role: 'business' })).join('')));
          if (adminContentReports.length) return adminContentReports.map(adminContentReportHTML).join('') + adminOpenReports.map(adminReportCardHTML).join('');
          return adminOpenReports.length ? adminOpenReports.map(adminReportCardHTML).join('') : ghostEmptyHTML('No open reports.', ghostSample(() => [0, 1].map(i => adminReportCardHTML({ id: 'g' + i, status: 'open', person: { name: 'Sample Name', username: 'sample' }, job: { title: 'Sample listing title' }, created_at: new Date().toISOString(), reason: 'Spam\nPlaceholder details of the report' })).join('')));
        }

        // Admin Overview: what needs a decision first, then the headline numbers
        function adminOverviewHTML(){
          const d = (typeof adminCreatorData !== 'undefined') ? adminCreatorData : null;
          const card = 'background:#fff;border-radius:24px;box-shadow:0 4px 16px rgba(15,23,42,.06);border:1px solid rgba(0,0,0,.04);';
          const tile = (k, v, sub) => `<div class="dash-pill" style="${card}flex:1;padding:14px;min-width:0;"><div class="text-[10px] font-bold uppercase tracking-wide text-gray-400">${k}</div><div style="font-size:22px;font-weight:800;line-height:1.2;margin-top:2px;" class="text-gray-900">${v}</div>${sub ? `<div class="text-[11px] text-gray-400" style="margin-top:2px;">${sub}</div>` : ''}</div>`;
          const pendingPosters = adminPosterApplications.length;
          const openReports = adminOpenReports.length + adminContentReports.length;
          const pendingPayouts = d && d.loaded ? d.payouts.filter(p => p.status === 'pending_approval') : [];
          const spaceReports = d && d.loaded ? d.reports.filter(r => r.status === 'open' || r.status === 'reviewing').length : 0;
          const pendingCreators = (d && d.loaded && typeof adminCreatorRows === 'function') ? adminCreatorRows().filter(c => (c.status || 'pending') === 'pending').length : 0;
          const payoutTotal = pendingPayouts.reduce((n, p) => n + Number(p.amount || 0), 0);
          const queue = [
            [pendingPosters, 'Poster applications', pendingPosters ? 'Waiting for review' : 'All caught up', 'applications', '#d97706', '#fef3c7'],
            [openReports, 'Reports', openReports ? 'Open' : 'None open', 'reports', '#dc2626', '#fee2e2'],
            [pendingCreators, 'Creator applications', pendingCreators ? 'Waiting for review' : 'None waiting', 'creators', '#d97706', '#fef3c7'],
            [pendingPayouts.length, 'Payout requests', pendingPayouts.length ? dashMoney(payoutTotal) + ' total' : 'None waiting', 'payouts', '#1E90FF', '#e0efff'],
            [spaceReports, 'Space reports', spaceReports ? 'Open' : 'None open', 'classreports', '#dc2626', '#fee2e2'],
          ];
          const activeQueue = queue.filter(q => q[0] > 0);
          const rows = activeQueue.map(([n, t, sub, key, fg, bg]) => `
            <button onclick="switchAdminDashboardTab('${key}')" class="w-full flex items-center gap-3 text-left" style="padding:12px 0;border-bottom:1px solid rgba(0,0,0,.06);">
              <span class="flex-shrink-0" style="width:28px;font-size:18px;font-weight:800;color:${n ? '#0A2540' : '#9ca3af'};">${n}</span>
              <span class="min-w-0 flex-1"><span class="block text-sm font-bold text-gray-800">${t}</span><span class="block text-xs text-gray-400">${sub}</span></span>
              <span class="text-gray-300 flex-shrink-0">${RowArrow('w-4 h-4')}</span>
            </button>`).join('');
          const jl = allJobs();
          const up = jl.filter(j => j.createdByRole === 'user').length;
          const approved = adminHistoryLoaded ? adminReviewedApplications.filter(x => x.poster_status === 'approved').length : null;
          const liveCourses = allCourses.filter(c => c.deliveryType === 'live').length;
          const fees = d && d.loaded ? d.payments.filter(p => p.status === 'paid').reduce((n, p) => n + Number(p.stitch_fee || 0), 0) : null;
          return `
            ${activeQueue.length ? `
              <div class="text-[11px] font-bold uppercase tracking-wide text-gray-400" style="margin:2px 0 6px;">Needs you</div>
              <div style="${card}padding:2px 16px;margin-bottom:14px;">${rows}</div>` : `
              <div style="${card}padding:16px;margin:4px 0 14px;">
                <div style="text-align:center;"><div class="text-sm font-bold text-gray-800">All caught up</div><div class="text-xs text-gray-400">Nothing needs you right now</div></div>
                <div class="text-xs text-gray-400" style="margin-top:12px;line-height:1.7;text-align:center;">${queue.map(q => q[1] + ' ' + q[0]).join(' &middot; ')}</div>
              </div>`}
            <div style="${card}display:flex;padding:16px 6px;margin-bottom:14px;">${[['Posters', approved === null ? '…' : String(approved)], ['Courses', String(allCourses.length)], ['Live', String(jl.length)], ['Fees', fees === null ? '…' : dashMoney(fees)]].map(([k, v]) => `<div style="flex:1;min-width:0;text-align:center;"><div style="font-size:20px;font-weight:800;line-height:1.2;" class="text-gray-900">${v}</div><div class="text-[10px] font-bold uppercase tracking-wide text-gray-400" style="margin-top:2px;">${k}</div></div>`).join('')}</div>
            ${adminListingsChartHTML(jl.length, up, jl.length - up)}`;
        }

        // "My Dashboard" shown right inside the Admin Dashboard (first pill, open by default)
        function myDashboardInlineHTML(){
          const tabs = dashboardTabs();
          if (!tabs.some(([k]) => k === dashboardTab)) dashboardTab = tabs[0][0];
          const body = dashboardTab === 'overview' ? dashboardOverviewBodyHTML()
            : dashboardTab === 'listings' ? posterListingsBodyHTML()
            : dashboardTab === 'wallet' ? creatorWalletBodyHTML()
            : receiptsBodyHTML();
          const pills = tabs.length > 1 ? `
            <div class="seg-bar seg-soft mb-5">
              ${tabs.map(([k, label]) => `<button onclick="setAdminMyDashTab('${k}')" class="seg-btn ${dashboardTab === k ? 'on' : ''}">${label}</button>`).join('')}
            </div>` : '';
          return `<div class="max-w-2xl mx-auto w-full flex flex-col" style="padding-top:6px;">${pills}${body}${(dashboardTab === 'overview' || tabs.length === 1) ? dashboardAnalyticsHTML() : ''}</div>`;
        }
        function setAdminMyDashTab(k){
          dashboardTab = k;
          refreshAdminDashboardDom();
          dashboardLoadTab();
        }
        // ---- Admin section menu: a side panel opened from the button at the top left ----
        const ADMIN_NAV_ICONS = {
          grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
          user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',
          brief: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
          check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
          x: '<path d="M6 6l12 12M18 6L6 18"/>',
          clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
          ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
          flag: '<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>',
          book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M8 8h7"/>',
          log: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/>',
          users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18.5 14.7c2 .7 3 2.2 3 5.3"/>',
          wallet: '<path d="M4 7a2 2 0 012-2h12v4"/><rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="16.5" cy="13.5" r="1.2"/>',
          card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h3"/>',
          coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.6-.8-1.4-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2-.5-2.5-1.3M12 6v2M12 16v2"/>',
          xcircle: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
          verified: '<path d="M12 3l2.4 1.7 2.9-.1 1 2.7 2.3 1.8-.9 2.8.9 2.8-2.3 1.8-1 2.7-2.9-.1L12 21l-2.4-1.7-2.9.1-1-2.7-2.3-1.8.9-2.8-.9-2.8 2.3-1.8 1-2.7 2.9.1z"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
          shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
          back: '<path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4"/>',
          menu: '<path d="M5 6.5h14M5 12h8M5 17.5h14"/>'
        };
        const adminSvg = (name, size) => `<svg viewBox="0 0 24 24" width="${size || 20}" height="${size || 20}" fill="none" stroke="currentColor" stroke-width="${name === 'menu' ? 1.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ADMIN_NAV_ICONS[name]}</svg>`;
        // The side panel: every admin page in one short list. Pages that belong together (the poster
        // lists, the two kinds of reports) share one row and are picked with pills at the top of the page
        const ADMIN_NAV = [
          { key: 'overview', label: 'Overview', icon: 'grid', tabs: ['overview'] },
          { key: 'applications', label: 'Posters', icon: 'brief', tabs: ['applications', 'approved', 'declined', 'frozen', 'blocked'] },
          { key: 'reports', label: 'Reports', icon: 'flag', tabs: ['reports', 'classreports'] },
          { key: 'creators', label: 'Creators', icon: 'users', tabs: ['creators'] },
          { key: 'payouts', label: 'Payouts', icon: 'wallet', tabs: ['payouts'] },
          { key: 'verified', label: 'Verified users', icon: 'verified', tabs: ['verified'] },
          { group: 'Money' },
          { key: 'payments', label: 'Payments', icon: 'card', tabs: ['payments'] },
          { key: 'money', label: 'Earnings', icon: 'coin', tabs: ['money'] },
          { key: 'cancellations', label: 'Cancellations', icon: 'xcircle', tabs: ['cancellations'] },
          { group: 'Records' },
          { key: 'log', label: 'Report log', icon: 'log', tabs: ['log'] },
          { key: 'audit', label: 'Audit log', icon: 'shield', tabs: ['audit'] }
        ];
        const ADMIN_PANEL_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3.6"/><path d="M8.4 8.6v6.8"/></svg>';

        function adminDrawerLabelParts(label){
          const m = String(label).match(/^(.*?)\s*\((\d+)\)$/);
          return m ? { text: m[1], count: m[2] } : { text: String(label), count: '' };
        }
        function adminNavRow(){ return ADMIN_NAV.find(r => r.tabs && r.tabs.includes(adminDashboardTab)) || ADMIN_NAV[0]; }
        function adminCurrentSectionLabel(){
          return adminDashboardTab === 'mydashboard' ? 'My Dashboard' : adminNavRow().label;
        }
        // How many things on a page are waiting for a decision
        function adminNavCount(key){
          const d = (typeof adminCreatorData !== 'undefined' && adminCreatorData.loaded) ? adminCreatorData : null;
          if (key === 'applications') return adminPosterApplications.length;
          if (key === 'reports') return adminOpenReports.length + adminContentReports.length + adminNavCount('classreports');
          if (key === 'classreports') return d ? d.reports.filter(r => r.status === 'open' || r.status === 'reviewing').length : 0;
          if (key === 'creators') return (d && typeof adminCreatorRows === 'function') ? adminCreatorRows().filter(c => (c.status || 'pending') === 'pending').length : 0;
          if (key === 'payouts') return d ? d.payouts.filter(p => p.status === 'pending_approval').length : 0;
          if (key === 'cancellations') return d ? d.cancels.filter(c => c.status === 'new').length : 0;
          return 0;
        }
        // The rows inside the side panel
        function adminPillsHTML(){
          const here = adminDashboardTab === 'mydashboard' ? null : adminNavRow();
          return ADMIN_NAV.map(r => {
            if (r.group) return `<div class="adp-g">${r.group}</div>`;
            const on = r === here, n = adminNavCount(r.key);
            return `<button type="button" onclick="adminMenuPick('${r.key}')" title="${r.label}" aria-label="${r.label}${n ? ', ' + n + ' waiting' : ''}" ${on ? 'aria-current="page"' : ''} class="adp-i${on ? ' on' : ''}">${adminSvg(r.icon, 20)}<span>${r.label}</span>${n ? `<em>${n}</em>` : ''}</button>`;
          }).join('');
        }
        // Pills at the top of a page that holds more than one list (Posters, Reports)
        function adminSubPillsHTML(){
          const tab = adminDashboardTab, rev = s => adminHistoryLoaded ? adminReviewedApplications.filter(x => x.poster_status === s).length : 0;
          const set = ADMIN_NAV[1].tabs.includes(tab) ? [['applications', 'Pending', adminPosterApplications.length], ['approved', 'Approved', rev('approved')], ['declined', 'Declined', rev('denied')], ['frozen', 'Frozen', rev('frozen')], ['blocked', 'Blocked', rev('blocked')]]
            : ADMIN_NAV[2].tabs.includes(tab) ? [['reports', 'People and posts', adminOpenReports.length + adminContentReports.length], ['classreports', 'Spaces', adminNavCount('classreports')]] : null;
          if (!set) return '';
          return `<div class="mr-chips mr-one adp-pills">${set.map(([k, l, n]) => `<button type="button" class="${k === tab ? 'on' : ''}" onclick="switchAdminDashboardTab('${k}')">${l}${n ? ' ' + n : ''}</button>`).join('')}</div>`;
        }
        // Keeps the side panel list and the section title in the header in sync after a change
        function adminPillsRefresh(){
          const list = document.getElementById('admin-drawer-list');
          if (list) { const keep = list.scrollTop; list.innerHTML = adminPillsHTML(); list.scrollTop = keep; }
          const label = adminCurrentSectionLabel();
          ['admin-cur-section', 'admin-cur-section-m'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = label; });
        }

        // Phones: the panel button and the section name. Desktop: the breadcrumb, with the side panel beside the page
        function adminDashboardHeaderHTML(){
          const crumb = `<div class="ws-hdr ws-hdr-s ov-dcrumb-hdr"><div class="ws-crumb"><button type="button" onclick="closeOverlay()">Jobs</button><i>|</i><b id="admin-cur-section">${adminCurrentSectionLabel()}</b></div></div>`;
          return `${crumb}
            <div class="flex-shrink-0 w-full admin-mhdr" style="padding-top:20px;">
              <div class="max-w-2xl mx-auto px-5 pb-3 flex items-center gap-3">
                <button type="button" onclick="openAdminMenu()" aria-label="Open the admin menu" aria-controls="admin-drawer" class="adp-open">${ADMIN_PANEL_ICON}</button>
                <div id="admin-cur-section-m" class="font-semibold text-lg font-display grad-text" style="flex:1;min-width:0;">${adminCurrentSectionLabel()}</div>
              </div>
            </div>`;
        }
        // The phone's own back: closes the side panel, then an opened poster, then goes to Overview, then leaves
        function adminBack(fromPop){
          const stay = () => { if (fromPop) { try { history.pushState({ stitchOverlay: 1 }, ''); } catch (e) {} } };
          if (adminMenuOpen) { adminSetDrawer(false); stay(); return; }
          if (adminDetailUserId) { closeAdminPosterDetail(); stay(); return; }
          if (adminDashboardTab !== 'overview') { switchAdminDashboardTab('overview'); stay(); return; }
          if (fromPop) closeOverlay(true); else adminExitToSettings();
        }
        // "Exit" at the bottom of the side panel: leave the dashboard and land on the Settings page
        function adminExitToSettings(){
          adminMenuOpen = false;
          overlayReturnTo = 'profileMenu';
          overlayGoBack();
        }
        const adminDesk = () => window.innerWidth >= 1100;
        function adminPanelFolded(){ try { return localStorage.getItem('stitchAdminPanel') === 'folded'; } catch (e) { return false; } }
        function adminSetDrawer(open){
          const was = adminMenuOpen;
          adminMenuOpen = !!open && !adminDesk();
          const w = document.getElementById('admin-push'); if (!w) return;
          w.classList.toggle('is-open', adminMenuOpen);
          const main = w.querySelector('.admin-main'); if (main) main.inert = adminMenuOpen;
          if (adminMenuOpen && !was) { const x = w.querySelector('.adp-x'); if (x) x.focus({ preventScroll: true }); }
          else if (was && !adminMenuOpen) { const o = w.querySelector('.adp-open'); if (o) o.focus({ preventScroll: true }); }
        }
        function openAdminMenu(){ adminPillsRefresh(); adminSetDrawer(true); }
        function closeAdminMenu(){ adminSetDrawer(false); }
        function renderAdminMenu(){ adminSetDrawer(adminMenuOpen); }
        // The panel button inside the panel: closes it on a phone, folds it to icons (or back) on desktop
        function adminPanelToggle(){
          if (!adminDesk()) { adminSetDrawer(false); return; }
          const w = document.getElementById('admin-push'); if (!w) return;
          const f = w.classList.toggle('is-folded');
          try { localStorage.setItem('stitchAdminPanel', f ? 'folded' : 'open'); } catch (e) {}
          const x = w.querySelector('.adp-x'); if (x) x.setAttribute('aria-label', f ? 'Open the admin menu' : 'Close the admin menu');
        }
        function adminMenuPick(key){
          adminSetDrawer(false);
          if (key === 'mydashboard') { openDashboardFromAdmin(); return; }
          switchAdminDashboardTab(key);
        }
        // Phones: swipe the open panel to the left to close it
        let adminSwipe = null;
        function adminPanelTouch(e){
          const t = e.changedTouches && e.changedTouches[0]; if (!t) return;
          if (e.type === 'touchstart') { adminSwipe = { x: t.clientX, y: t.clientY }; return; }
          const s = adminSwipe; adminSwipe = null;
          if (s && s.x - t.clientX > 50 && Math.abs(t.clientY - s.y) < 40) closeAdminMenu();
        }

        // Live listings split (users vs admins): donut with the total in the middle, plus a bar per count
        function adminListingsChartHTML(total, byUsers, byAdmins){
          const segs = [
            { label: 'By users', n: byUsers, color: '#1e90ff' },
            { label: 'By admins', n: byAdmins, color: '#4f46e5' }
          ];
          const max = Math.max(1, total);
          const bars = careerBarRowHTML('Live listings', total, max, '#059669', total)
            + careerBarRowHTML('By users', byUsers, max, '#1e90ff', byUsers)
            + careerBarRowHTML('By admins', byAdmins, max, '#4f46e5', byAdmins);
          return chartCardHTML('Live listings', '', `<div class="flex items-center gap-4"><div class="flex-shrink-0">${careerDonutSVG(segs, total, 'live listings')}</div><div class="flex-1 min-w-0" style="margin-bottom:-10px;">${bars}</div></div>`);
        }

        function adminDashboardHTML(){
          if (adminDetailUserId) { const d = adminPosterDetailHTML(); if (d) return d; }
          const allJobsList = allJobs();
          const userPostedCount = allJobsList.filter(j => j.createdByRole === 'user').length;
          const adminPostedCount = allJobsList.length - userPostedCount;
          return `
            <div id="admin-push" class="admin-push flex-1 relative overflow-hidden flex flex-col ${adminMenuOpen ? 'is-open' : ''}${adminPanelFolded() ? ' is-folded' : ''}">
              <div class="admin-main flex-1 relative overflow-hidden flex flex-col">
                <div class="flex-shrink-0 px-5" style="position:relative;z-index:2;">
                  <div style="margin:0 -1.25rem;">${adminDashboardHeaderHTML()}</div>
                </div>
                <div id="admin-scroll" class="flex-1 overflow-y-auto px-5" style="padding-bottom:50px;">
                  <div id="admin-chart-slot" style="margin-top:14px;"></div>
                  <div id="admin-tab-body">${adminBodyHTML()}</div>
                </div>
              </div>
              <div class="adp-s" onclick="closeAdminMenu()" aria-hidden="true"></div>
              <aside id="admin-drawer" class="adp" aria-label="Admin pages" ontouchstart="adminPanelTouch(event)" ontouchend="adminPanelTouch(event)">
                <div class="adp-h"><b>Admin</b><button type="button" onclick="adminPanelToggle()" aria-label="${adminDesk() && adminPanelFolded() ? 'Open' : 'Close'} the admin menu" class="adp-x">${ADMIN_PANEL_ICON}</button></div>
                <nav id="admin-drawer-list" class="adp-l no-scrollbar">${adminPillsHTML()}</nav>
                <div class="adp-f"><button type="button" class="adp-me" onclick="adminMenuPick('mydashboard')" title="My Dashboard" aria-label="My Dashboard"><em class="adp-av">${dnavAvatarHTML()}</em><span>${escapeHtml(dnavDisplayName())}<small>My Dashboard</small></span></button><button type="button" class="adp-ex" onclick="adminExitToSettings()">Exit</button></div>
              </aside>
            </div>`;
        }

        let careerAnalyticsTab = 'saved';
        function careerAnalyticsGroups(){
          const jobs = allJobs();
          const appliedJobs = jobs.filter(j => isJobApplied(j));
          return [
            { key: 'saved', label: 'Saved', items: allExploreCards().filter(j => j.saved), empty: 'No saved opportunities yet. Tap the bookmark on a listing to save it.' },
            { key: 'internships', label: 'Internships', items: appliedJobs.filter(j => j.type === 'Internship'), empty: "You haven't applied to any internships yet." },
            { key: 'courses', label: 'Courses', items: appliedJobs.filter(j => j.type === 'Course'), empty: "You haven't enrolled in any courses yet." },
            { key: 'posted', label: 'Posted', items: jobs.filter(j => j.mine), empty: "You haven't posted any opportunities yet." },
          ];
        }
        function careerAnalyticsTabStyle(on){
          return `padding:12px 2px;font-size:14px;font-weight:${on ? 700 : 600};white-space:nowrap;background:none;border:0;border-bottom:2px solid ${on ? ROYAL : 'transparent'};margin-bottom:-1px;color:${on ? ROYAL : '#6b7280'};`;
        }
        function careerAnalyticsListHTML(){
          const groups = careerAnalyticsGroups();
          const active = groups.find(g => g.key === careerAnalyticsTab) || groups[0];
          return active.items.length
            ? active.items.map(it => jobCard(it).replace('onclick="', 'onclick="overlayReturnTo=\'careerAnalytics\';')).join('')
            : `<div class="text-sm text-gray-400 text-center" style="padding:28px 0;">${active.empty}</div>`;
        }
        // Updates the tab styles and the list in place (no full re-render), so the tab row and the
        // page keep their scroll position and tapping the last tab doesn't jump back to the first
        function setCareerAnalyticsTab(key){
          careerAnalyticsTab = key;
          document.querySelectorAll('#career-analytics-tabs [data-tab]').forEach(btn => {
            btn.setAttribute('style', careerAnalyticsTabStyle(btn.getAttribute('data-tab') === key));
          });
          const list = document.getElementById('career-analytics-list');
          if (list) list.innerHTML = careerAnalyticsListHTML();
        }

        function openJobFromAnalytics(id){
          const job = findJob(id);
          if (job && isJobOwnedByCurrentUser(job)) { openJobDetail(id); return; }
          activeJobId = id;
          jobDetailMenuOpen = false;
          openOverlayFrom('careerAnalytics', 'jobDetail');
        }

        // Applications-sent-per-week graph (last 6 weeks).
        function careerAnalyticsGraphHTML(appliedJobs, withDesc){
          const WEEKS = 6, DAY = 86400000, now = Date.now();
          const counts = new Array(WEEKS).fill(0);
          appliedJobs.forEach(job => {
            const app = jobApplication(job);
            const ts = app && (app.appliedDate || app.appliedAt);
            if (!ts) return;
            const idx = WEEKS - 1 - Math.floor((now - ts) / (7 * DAY));
            if (idx >= 0 && idx < WEEKS) counts[idx]++;
          });
          const max = Math.max(1, ...counts);
          const total = counts.reduce((s, n) => s + n, 0);
          const cols = counts.map((n, i) => {
            const start = new Date(now - (WEEKS - 1 - i) * 7 * DAY);
            const label = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            const h = n ? Math.max(8, Math.round((n / max) * 100)) : 3;
            return `<div class="act-graph-col"><div class="act-graph-num">${n || ''}</div><div class="act-graph-track"><div class="act-graph-bar${n ? '' : ' act-graph-bar-empty'}" style="height:${h}%;"></div></div><div class="act-graph-label">${label}</div></div>`;
          }).join('');
          return `
            <div>
              <div class="flex items-center justify-between" style="margin-bottom:${withDesc ? '4px' : '10px'};">
                <div class="font-semibold text-sm text-gray-800">Applications sent</div>
                <div class="text-xs text-gray-400">Last 6 weeks${total ? ` &middot; ${total}` : ''}</div>
              </div>
              ${withDesc ? `<div class="text-xs" style="color:#6b7280;line-height:1.55;margin:0 0 12px;">How many applications you sent in each of the last six weeks. Taller bars mean busier weeks, and empty weeks show where you paused.</div>` : ''}
              <div class="act-graph">${cols}</div>
            </div>`;
        }

        // Everything the user has interacted with (applied / saved / posted) as plain rows.
        function careerActivityListHTML(withDesc){
          const rows = [];
          allJobs().forEach(job => {
            const app = jobApplication(job);
            const applied = !!app;
            const saved = !!job.saved;
            const mine = !!job.mine;
            if (!applied && !saved && !mine) return;
            const ts = applied ? (app.appliedDate || app.appliedAt || 0) : 0;
            const tags = [];
            if (applied) tags.push((job.type === 'Course' ? 'Enrolled' : 'Applied') + (ts ? ' ' + fmtJobDate(ts) : ''));
            if (mine) tags.push('Posted');
            if (saved) tags.push('Saved');
            rows.push({ job, ts, rank: applied ? 0 : (mine ? 1 : 2), tags });
          });
          rows.sort((x, y) => x.rank - y.rank || y.ts - x.ts);
          if (!rows.length) return '';
          return `
            <div>
              <div class="font-semibold text-sm text-gray-800" style="margin-bottom:${withDesc ? '2px' : '4px'};">Your activity</div>
              ${withDesc ? `<div class="text-xs" style="color:#6b7280;line-height:1.55;margin:0 0 6px;">Everything you have applied to, saved or posted, with your applications first. Tap any row to open it.</div>` : ''}
              <div class="act-list">
                ${rows.map(({ job, tags }) => {
                  const open = job.isCatalogCourse ? `openCourseDetail('${job.id}')` : `openJobOrClassroom('${job.id}')`;
                  const meta = [job.type, job.company].filter(Boolean).map(escapeHtml).concat(tags.map(escapeHtml)).join(' &middot; ');
                  return `
                    <button type="button" onclick="overlayReturnTo='careerAnalytics';${open}" class="act-row w-full text-left flex items-center gap-3">
                      <div class="min-w-0 flex-1">
                        <div class="text-sm font-semibold text-gray-800 truncate">${escapeHtml(job.title || 'Untitled')}</div>
                        <div class="text-xs text-gray-400 truncate" style="margin-top:2px;">${meta}</div>
                      </div>
                      ${RowArrow('w-4 h-4 text-gray-300 flex-shrink-0')}
                    </button>`;
                }).join('')}
              </div>
            </div>`;
        }

        function careerAnalyticsHTML(){
          const jobs = allJobs();
          const appliedJobs = jobs.filter(j => isJobApplied(j));
          const savedCount = allExploreCards().filter(j => j.saved).length;
          const postedCount = jobs.filter(j => j.mine).length;
          const internshipsApplied = appliedJobs.filter(j => j.type === 'Internship').length;
          const coursesEnrolled = appliedJobs.filter(j => j.type === 'Course').length;
          const trackedApplications = appliedJobs.filter(j => j.type !== 'Course');
          return `
            <div class="overflow-y-auto no-scrollbar flex-1 bg-gray-50">
            ${overlayHeader('Analytics', '20px', null, null, { center: true, deskCrumb: [['Jobs', "closeOverlay()"], ['Analytics']] })}
            <div class="p-5 space-y-4">
              <div class="rounded-3xl p-5 stat-hero-pill class-hero-card">
                <div class="text-xs text-blue-200 font-semibold uppercase tracking-wide">Applications sent</div>
                <div class="text-3xl font-bold font-display">${appliedJobs.length}</div>
              </div>
              ${careerAnalyticsGraphHTML(appliedJobs, true)}
              ${careerActivityListHTML(true)}
              <div>
                <div class="font-semibold text-sm text-gray-800 mb-1">Application status</div>
                <div class="text-xs" style="color:#6b7280;line-height:1.55;margin:0 0 12px;">Where each application stands right now, from applied through to an offer. The bar fills as the poster moves you along.</div>
                ${trackedApplications.length ? `
                  <div>
                    ${trackedApplications.map(j => {
                      const st = myJobApplicantStatus(j);
                      const m = JOB_STATUS_META[st] || JOB_STATUS_META.applied;
                      const idx = JOB_PIPELINE_ORDER.indexOf(st);
                      const pct = JOB_TERMINAL_META[st] ? 100 : Math.round((Math.max(0, idx) / (JOB_PIPELINE_ORDER.length - 1)) * 100);
                      return `
                        <button type="button" onclick="openJobFromAnalytics('${j.id}')" class="w-full text-left" style="padding:14px 0;border-top:1px solid #f3f4f6;">
                          <div class="flex items-center justify-between gap-3 mb-2">
                            <div class="min-w-0">
                              <div class="text-sm font-semibold text-gray-800 truncate">${escapeHtml(j.title || 'Application')}</div>
                              ${j.company ? `<div class="text-xs text-gray-400 truncate">${escapeHtml(j.company)}</div>` : ''}
                            </div>
                            <span class="flex-shrink-0 text-[11px] font-bold rounded-full jb-pill" style="padding:4px 10px;background:${m.color}1a;color:${m.color};">${escapeHtml(m.label)}</span>
                          </div>
                          <div class="rounded-full bg-gray-100 overflow-hidden" style="height:6px;">
                            <div class="rounded-full" style="height:100%;width:${pct}%;background:${m.color};"></div>
                          </div>
                          <div class="text-[11px] text-gray-400" style="margin-top:6px;">Tap to view tracker</div>
                        </button>`;
                    }).join('')}
                  </div>
                  <div class="text-xs text-gray-400" style="margin-top:12px;">Status updates come from whoever posted the opportunity -- you'll get a notification whenever one changes.</div>`
                : `<div class="text-xs text-gray-400">Apply to an opportunity to see your applications and their status here.</div>`}
              </div>
            </div>
            </div>`;
        }


        // ---- Profile Insights charts ----
        let insightsNetworkTimes = null;
        let insightsNetworkLoading = false;
        async function loadInsightsNetworkTimes(){
          if (insightsNetworkLoading) return;
          const sb = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null;
          if (!sb) return;
          insightsNetworkLoading = true;
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const [a, b] = await Promise.all([
              sb.from(CONNECTION_REQUESTS_TABLE).select('*').eq('from_user', me.id).eq('status', 'accepted'),
              sb.from(CONNECTION_REQUESTS_TABLE).select('*').eq('to_user', me.id).eq('status', 'accepted'),
            ]);
            const rows = [...(a.data || []), ...(b.data || [])];
            insightsNetworkTimes = rows.map(r => {
              const t = r.updated_at || r.accepted_at || r.responded_at || r.created_at;
              const ms = t ? new Date(t).getTime() : NaN;
              return isFinite(ms) ? ms : null;
            });
            dlRerender('profileAnalytics', profileAnalyticsHTML);
          } catch (e) { console.warn('Loading network timeline failed:', e); }
          finally { insightsNetworkLoading = false; }
        }

        // Smooth-ish line/area chart. Shapes are a stretchy SVG, dots and labels are plain HTML
        // so they stay round and crisp. series: [{ name, color, values, area? }]
        function insightsLineChartHTML(labels, series, opts){
          opts = opts || {};
          const W = 300, H = 120, PADX = 8, PADY = 10;
          const n = labels.length;
          const all = series.flatMap(sr => sr.values);
          const max = Math.max(1, ...all);
          const xAt = i => n === 1 ? W / 2 : PADX + (i * (W - PADX * 2)) / (n - 1);
          const yAt = v => H - PADY - (v / max) * (H - PADY * 2);
          const grid = [0, 0.5, 1].map(f => {
            const y = H - PADY - f * (H - PADY * 2);
            return `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="ins-grid" vector-effect="non-scaling-stroke"/>`;
          }).join('');
          const paths = series.map(sr => {
            const pts = sr.values.map((v, i) => [xAt(i), yAt(v)]);
            const line = pts.map((pt, i) => (i ? 'L' : 'M') + pt[0].toFixed(1) + ' ' + pt[1].toFixed(1)).join(' ');
            const area = sr.area ? `<path d="${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - PADY} L${pts[0][0].toFixed(1)} ${H - PADY} Z" fill="${sr.color}" opacity="0.14"/>` : '';
            return `${area}<path d="${line}" fill="none" stroke="${sr.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
          }).join('');
          const dots = series.map(sr => sr.values.map((v, i) => {
            const left = (xAt(i) / W) * 100, top = (yAt(v) / H) * 100;
            return `<span class="ins-dot" style="left:${left}%;top:${top}%;background:${sr.color};"></span>`;
          }).join('')).join('');
          const xl = labels.map(l => `<span>${l}</span>`).join('');
          const legend = series.length > 1 ? `<div class="ins-legend">${series.map(sr => `<span><i style="background:${sr.color};"></i>${escapeHtml(sr.name)}</span>`).join('')}</div>` : '';
          return `
            <div class="ins-chart">
              <div class="ins-plot" style="height:${H}px;">
                <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}">${grid}${paths}</svg>
                ${dots}
                <span class="ins-ymax">${max}</span>
              </div>
              <div class="ins-xlabels">${xl}</div>
              ${legend}
            </div>`;
        }

        function insightsBarChartHTML(labels, values, color){
          const max = Math.max(1, ...values);
          const cols = values.map((v, i) => {
            const h = v ? Math.max(8, Math.round((v / max) * 100)) : 3;
            return `<div class="act-graph-col"><div class="act-graph-num">${v || ''}</div><div class="act-graph-track"><div class="act-graph-bar${v ? '' : ' act-graph-bar-empty'}" style="height:${h}%;${v ? 'background:' + color + ';' : ''}"></div></div><div class="act-graph-label">${labels[i]}</div></div>`;
          }).join('');
          return `<div class="act-graph" style="height:140px;">${cols}</div>`;
        }

        function insightsWeekBuckets(weeks){
          const DAY = 86400000, now = Date.now();
          const labels = [];
          for (let i = 0; i < weeks; i++) {
            const d = new Date(now - (weeks - 1 - i) * 7 * DAY);
            labels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
          }
          const idxOf = ts => {
            if (!ts || !isFinite(ts)) return -1;
            const i = weeks - 1 - Math.floor((now - ts) / (7 * DAY));
            return i > weeks - 1 ? weeks - 1 : i; // clock skew: future stamps land in the current week
          };
          return { labels, idxOf, weeks };
        }

        function insightsPostTime(p){
          if (p.createdAt && isFinite(p.createdAt)) return p.createdAt;
          const idNum = Number(p.id);
          return idNum > 1e12 ? idNum : 0; // post ids are creation timestamps
        }

        function insightsNetworkChartHTML(totalNow){
          const WEEKS = 8;
          const b = insightsWeekBuckets(WEEKS);
          const total = typeof totalNow === 'number' ? totalNow : (insightsNetworkTimes ? insightsNetworkTimes.length : 0);
          if (insightsNetworkTimes === null && typeof totalNow !== 'number') {
            return `<div class="text-xs text-gray-400">Loading your network activity...</div>`;
          }
          const times = insightsNetworkTimes || [];
          const gained = new Array(WEEKS).fill(0);
          let before = 0, dated = 0;
          times.forEach(ts => {
            if (ts === null) return;
            dated++;
            const i = b.idxOf(ts);
            if (i < 0) before++; else gained[i]++;
          });
          // Connections with no usable timestamp are treated as older than the window, so the line
          // always ends on the true current total
          const undated = Math.max(0, total - dated);
          let run = before + undated;
          if (!times.length) run = total;
          const cumulative = gained.map(g => (run += g));
          if (times.length && cumulative[WEEKS - 1] !== total) {
            const diff = total - cumulative[WEEKS - 1];
            for (let i = 0; i < WEEKS; i++) cumulative[i] = Math.max(0, cumulative[i] + diff);
          }
          const newInWindow = gained.reduce((s, n) => s + n, 0);
          return `
            <div class="flex items-end justify-between" style="margin-bottom:10px;">
              <div>
                <div class="font-semibold text-sm text-gray-800">My Network</div>
                <div class="text-xs text-gray-400">Connections &middot; last ${WEEKS} weeks</div>
              </div>
              <div class="text-right">
                <div class="text-2xl font-bold font-display" style="color:${ROYAL};line-height:1;">${total}</div>
                <div class="text-[11px] text-gray-400">${newInWindow ? `+${newInWindow} new` : 'total'}</div>
              </div>
            </div>
            ${insightsLineChartHTML(b.labels, [{ name: 'Connections', color: ROYAL, values: cumulative, area: true }])}`;
        }

        function insightsPostActivityChartHTML(myPosts, part){
          const WEEKS = 8;
          const b = insightsWeekBuckets(WEEKS);
          const posts = new Array(WEEKS).fill(0);
          const engagement = new Array(WEEKS).fill(0);
          myPosts.filter(p => !p.isRepost).forEach(p => {
            const i = b.idxOf(insightsPostTime(p));
            if (i < 0) return;
            posts[i]++;
            engagement[i] += (p.likes || 0) + (p.comments || 0) + (p.reposts || 0) + (p.shares || 0);
          });
          const totalPosts = myPostsCount();
          const inWindow = posts.reduce((s, n) => s + n, 0);
          const engTotal = engagement.reduce((s, n) => s + n, 0);
          const postsPart = `
            <div class="flex items-end justify-between" style="margin-bottom:10px;">
              <div>
                <div class="font-semibold text-sm text-gray-800">Post activity</div>
                <div class="text-xs text-gray-400">Posts &middot; last ${WEEKS} weeks</div>
              </div>
              <div class="text-right">
                <div class="text-2xl font-bold font-display" style="color:${ROYAL};line-height:1;">${totalPosts}</div>
                <div class="text-[11px] text-gray-400">${inWindow ? `${inWindow} recent` : 'total'}</div>
              </div>
            </div>
            ${insightsBarChartHTML(b.labels, posts, ROYAL)}`;
          const engPart = `
            <div class="flex items-center justify-between">
              <div class="font-semibold text-sm text-gray-800">Engagement on those posts</div>
              <div class="text-xs text-gray-400">${engTotal} total</div>
            </div>
            <div style="margin-top:8px;">${insightsLineChartHTML(b.labels, [{ name: 'Engagement', color: '#10b981', values: engagement, area: true }])}</div>`;
          if (part === 'posts') return postsPart;
          if (part === 'engagement') return engPart;
          return postsPart + `<div style="margin-top:18px;"></div>` + engPart;
        }
        // Switches the Posts / Engagement / Audience tabs on My Activity
        function actChartTab(btn, key){
          const root = btn.closest('.act-tabs-root');
          if (!root) return;
          root.querySelectorAll('[data-act-tab]').forEach(b => b.classList.toggle('on', b === btn));
          root.querySelectorAll('[data-act-panel]').forEach(p => { p.style.display = (p.getAttribute('data-act-panel') === key) ? '' : 'none'; });
        }
        // Info button next to a section title: shows or hides the grey explanation
        function actToggleInfo(btn){
          const el = btn.closest('[data-act-sec]');
          const d = el && el.querySelector('[data-act-info]');
          if (d) d.style.display = (d.style.display === 'none') ? '' : 'none';
        }

        // ============================================================
        // MY ACTIVITY (formerly "Profile Insights")
        // ============================================================
        const ACT_COLORS = { blue:'#4169e1', green:'#10b981', amber:'#f59e0b', red:'#ef4444', purple:'#8b5cf6', cyan:'#06b6d4', pink:'#ec4899', gray:'#9ca3af' };
        let myActivityData = null;
        let myActivityLoading = false;
        let myActivityLoadedAt = 0;

        // ---- Screen time: counts seconds the app is open and visible, per day, on this device
        // ----
        const SCREEN_TIME_KEY = 'stitch-screen-time-v1';
        function actDayKey(ms){
          const d = new Date(ms);
          return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
        function screenTimeLoad(){
          try { return JSON.parse(localStorage.getItem(SCREEN_TIME_KEY) || '{}') || {}; } catch (e) { return {}; }
        }
        (function startScreenTimeTracker(){
          if (window.__stitchScreenTimeOn) return;
          window.__stitchScreenTimeOn = true;
          let last = Date.now();
          setInterval(() => {
            const now = Date.now();
            const dt = Math.min(now - last, 15000);
            last = now;
            if (document.visibilityState !== 'visible' || dt <= 0) return;
            try {
              const m = screenTimeLoad();
              const k = actDayKey(now);
              m[k] = (m[k] || 0) + Math.round(dt / 1000);
              const keys = Object.keys(m).sort();
              while (keys.length > 120) delete m[keys.shift()];
              localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify(m));
            } catch (e) {}
          }, 5000);
          document.addEventListener('visibilitychange', () => { last = Date.now(); });
        })();

        // ---- Profile views: one row each time someone opens another person's profile ----
        const profileViewsRecorded = new Set();
        async function recordProfileView(profileId){
          try {
            if (!profileId || profileViewsRecorded.has(profileId)) return;
            profileViewsRecorded.add(profileId);
            const sb = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null;
            const me = await getCachedAuthUser();
            if (!sb || !me || me.id === profileId) return;
            await sb.from('profile_views').insert({ profile_id: profileId, viewer_id: me.id });
          } catch (e) {}
        }

        // ---- Extra data this page needs from the server ----
        async function loadMyActivityData(){
          if (myActivityLoading) return;
          const sb = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null;
          if (!sb) { myActivityData = myActivityData || { ready: true }; return; }
          myActivityLoading = true;
          const out = { ready: true, sent: [], received: [], chats: [], payments: [], views: [], viewsMissing: false, paymentsMissing: false };
          try {
            const me = await getCachedAuthUser();
            if (!me) return;
            const safe = q => Promise.resolve(q).then(r => r, e => ({ data: null, error: e }));
            const [sent, recv, msgs, pays, views] = await Promise.all([
              safe(sb.from(CONNECTION_REQUESTS_TABLE).select('*').eq('from_user', me.id)),
              safe(sb.from(CONNECTION_REQUESTS_TABLE).select('*').eq('to_user', me.id)),
              safe(sb.from(MESSAGES_TABLE).select('sender_id,recipient_id,created_at').or(`sender_id.eq.${me.id},recipient_id.eq.${me.id}`).order('created_at', { ascending: false }).limit(3000)),
              safe(sb.from('payments').select('id,product_type,product_id,gross_amount,status,paid_at').eq('buyer_id', me.id).order('paid_at', { ascending: false })),
              safe(sb.from('profile_views').select('viewer_id,created_at').eq('profile_id', me.id).order('created_at', { ascending: false }).limit(2000)),
            ]);
            out.sent = sent.data || [];
            out.received = recv.data || [];
            out.payments = pays.data || [];
            out.paymentsMissing = !!pays.error;
            out.views = views.data || [];
            out.viewsMissing = !!views.error;
            // Who I talk to the most
            const per = {};
            (msgs.data || []).forEach(m => {
              const mine = m.sender_id === me.id;
              const other = mine ? m.recipient_id : m.sender_id;
              if (!other || other === me.id) return;
              const e = per[other] || (per[other] = { id: other, sent: 0, received: 0 });
              if (mine) e.sent++; else e.received++;
            });
            const ranked = Object.values(per).sort((a, b) => (b.sent + b.received) - (a.sent + a.received)).slice(0, 5);
            if (ranked.length) {
              const { data: profs } = await safe(sb.from('public_profiles').select('user_id,name,username').in('user_id', ranked.map(r => r.id)));
              const byId = {};
              (profs && profs.data ? profs.data : (Array.isArray(profs) ? profs : [])).forEach(p => { byId[p.user_id] = p; });
              ranked.forEach(r => { const p = byId[r.id] || {}; r.name = p.name || (p.username ? '@' + p.username : 'Stittch member'); });
            }
            out.chats = ranked;
            out.totalMessages = (msgs.data || []).length;
            myActivityData = out;
            myActivityLoadedAt = Date.now();
            dlRerender('profileAnalytics', profileAnalyticsHTML);
          } catch (e) { console.warn('Loading activity failed:', e); }
          finally { myActivityLoading = false; }
        }

        // ---- Small chart helpers ----
        // Plain-language notes under each chart title (Dashboard and My Activity).
        let actDescMode = false;
        const ACT_DESCRIPTIONS = {
          'Top post vs your other posts': 'Your best performing post set against the average of the rest, so you can see how far ahead it is and what kind of reactions it earned.',
          'Every post, plotted': 'A quick way to spot patterns: posts that sit high got the most reactions, and where they sit left to right shows whether newer posts are doing better than older ones.',
          'Audience activity': 'How people reacted to your posts week by week. A rising line means your audience is growing more engaged.',
          'Profile & Glimpse views': 'How often people open your profile and glimpses. Spikes usually follow a new post or a connection request.',
          'Spaces': 'The spaces you started compared with the ones you joined.',
          'Opportunities': 'What you posted, what you engaged with, and how your applications are moving through the process.',
          'My network': 'How your connections have grown, how many requests are waiting and who you talk to most.',
          'Payments & receipts': 'What you have paid for on Stittch and whether each payment went through.',
          'Screen time': 'Time spent in Stittch on this device over the last seven days.',
        };
        function actSectionHTML(color, title, sub, inner, panel){
          const wrap = panel ? 'bg-white rounded-3xl p-5 shadow-sm act-fx' : '';
          const wrapStyle = panel ? '' : 'padding:6px 2px 2px;';
          return `
            <div class="${wrap}" style="${wrapStyle}" data-act-sec="1">
              <div class="flex items-center justify-between gap-2" style="margin-bottom:${(sub || ACT_DESCRIPTIONS[title]) ? '2px' : '12px'};">
                <div class="font-semibold text-sm text-gray-800">${title}</div>
                ${ACT_DESCRIPTIONS[title] ? `<button type="button" onclick="actToggleInfo(this)" aria-label="What this shows" class="flex-shrink-0 flex items-center justify-center rounded-full" style="width:24px;height:24px;background:#f3f4f6;color:#6b7280;font-size:12px;font-weight:700;">i</button>` : ''}
              </div>
              ${sub ? `<div class="text-xs text-gray-400" style="margin:0 0 12px;">${sub}</div>` : ''}
              ${ACT_DESCRIPTIONS[title] ? `<div data-act-info="1" class="text-xs" style="display:none;color:#6b7280;line-height:1.55;margin:0 0 12px;">${ACT_DESCRIPTIONS[title]}</div>` : ''}
              ${inner}
            </div>`;
        }
        function actPieHTML(slices, emptyMsg){
          const live = slices.filter(s => s.value > 0);
          const total = live.reduce((s, x) => s + x.value, 0);
          if (!total) return `<div class="text-xs text-gray-400">${emptyMsg || 'Nothing here yet.'}</div>`;
          let acc = 0;
          const stops = live.map(s => { const a = acc / total * 100; acc += s.value; return `${s.color} ${a.toFixed(2)}% ${(acc / total * 100).toFixed(2)}%`; }).join(',');
          const legend = slices.map(s => `
            <div class="myact-legend-row">
              <span class="myact-legend-dot" style="background:${s.color};"></span>
              <span class="myact-legend-label">${escapeHtml(s.label)}</span>
              <span class="myact-legend-val">${s.value}${total ? ` &middot; ${Math.round(s.value / total * 100)}%` : ''}</span>
            </div>`).join('');
          return `<div class="myact-pie-wrap"><div class="myact-pie" style="background:conic-gradient(${stops});"></div><div class="myact-legend">${legend}</div></div>`;
        }
        function actScatterHTML(points, opts){
          opts = opts || {};
          if (!points.length) return `<div class="text-xs text-gray-400">${opts.empty || 'Nothing to plot yet.'}</div>`;
          const xMax = Math.max(1, ...points.map(p => p.x)), yMax = Math.max(1, ...points.map(p => p.y));
          const grid = [0, 0.5, 1].map(f => `<div class="myact-sgrid" style="bottom:${f * 100}%;"></div>`).join('');
          const dots = points.map(p => {
            const l = 4 + (p.x / xMax) * 92, b = 6 + (p.y / yMax) * 86, s = p.size || 12;
            return `<span class="myact-sdot" style="left:${l}%;bottom:${b}%;width:${s}px;height:${s}px;background:${p.color || ACT_COLORS.blue};" title="${escapeHtml(p.tip || '')}"></span>`;
          }).join('');
          return `
            <div class="myact-scatter">${grid}${dots}<span class="myact-yl">${opts.yMax != null ? opts.yMax : yMax}</span></div>
            <div class="myact-xcap"><span>${opts.xLeft || ''}</span><span>${opts.xRight || ''}</span></div>
            ${opts.legend || ''}`;
        }
        function actStatTile(value, label, color){
          return `<div class="flex-1 bg-white rounded-2xl px-4 py-3 shadow-sm act-fx"><div class="font-bold text-lg font-display" style="color:${color};line-height:1.1;">${value}</div><div class="text-[11px] text-gray-400" style="margin-top:2px;">${label}</div></div>`;
        }
        function actFmtDuration(sec){
          const m = Math.round(sec / 60);
          if (m < 60) return m + ' min';
          const h = Math.floor(m / 60), r = m % 60;
          return h + 'h' + (r ? ' ' + r + 'm' : '');
        }

        // ---- Everything on the page, gathered once so the page and the download agree ----
        function myActivityCollect(){
          const D = myActivityData || {};
          const myPosts = feedPosts.filter(p => p.mine && !p.isRepost);
          const score = p => (p.likes||0) + (p.comments||0) + (p.reposts||0) + (p.shares||0);
          const sorted = [...myPosts].sort((a, b) => score(b) - score(a));
          const topPost = sorted[0] || null;
          const others = sorted.slice(1);
          const avg = key => others.length ? others.reduce((s, p) => s + (p[key] || 0), 0) / others.length : 0;
          const jobs = allJobs();
          const appliedJobs = jobs.filter(j => isJobApplied(j));
          const tracked = appliedJobs.filter(j => j.type !== 'Course');
          const SUCC = ['shortlisted','interview','offer','offer_accepted'], FAIL = ['rejected','withdrawn','closed'];
          let succ = 0, fail = 0, prog = 0;
          tracked.forEach(j => { const st = myJobApplicantStatus(j); if (SUCC.includes(st)) succ++; else if (FAIL.includes(st)) fail++; else prog++; });
          const sent = D.sent || [];
          const reqOk = sent.filter(r => r.status === 'accepted').length;
          const reqPending = sent.filter(r => !r.status || r.status === 'pending').length;
          const reqFail = sent.length - reqOk - reqPending;
          const PAID = ['paid','success','succeeded','completed'];
          const pays = D.payments || [];
          const times = screenTimeLoad();
          const days = [];
          for (let i = 6; i >= 0; i--) {
            const t = Date.now() - i * 86400000;
            days.push({ label: new Date(t).toLocaleDateString(undefined, { weekday: 'short' }), sec: times[actDayKey(t)] || 0 });
          }
          return {
            myPosts, topPost, others, avg, score,
            likes: myPosts.reduce((s,p)=>s+(p.likes||0),0), comments: myPosts.reduce((s,p)=>s+(p.comments||0),0),
            reposts: myPosts.reduce((s,p)=>s+(p.reposts||0),0), shares: myPosts.reduce((s,p)=>s+(p.shares||0),0),
            glimpseViews: myGlimpses.reduce((s, g) => s + (g.viewers ? g.viewers.length : 0), 0),
            glimpsesPosted: myGlimpses.filter(g => !g.failed).length,
            jobs, appliedJobs, posted: jobs.filter(j => j.mine).length, saved: jobs.filter(j => j.saved).length,
            tracked, succ, fail, prog,
            reqOk, reqPending, reqFail, sent, received: D.received || [],
            chats: D.chats || [], totalMessages: D.totalMessages || 0,
            views: D.views || [], viewsMissing: !!D.viewsMissing,
            pays, paymentsMissing: !!D.paymentsMissing, PAID,
            spent: pays.filter(r => PAID.includes(r.status)).reduce((s, r) => s + Number(r.gross_amount || 0), 0),
            days, screenToday: days[6].sec, screenWeek: days.reduce((s, d) => s + d.sec, 0),
          };
        }

        // ---- Download: builds a designed PDF (charts drawn natively) of everything on My
        // activity ----
        function loadJsPdfLib(){
          if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
          return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            s.onload = () => (window.jspdf && window.jspdf.jsPDF) ? resolve(window.jspdf.jsPDF) : reject(new Error('jsPDF missing'));
            s.onerror = () => reject(new Error('Could not load the PDF library'));
            document.head.appendChild(s);
          });
        }
        // Colmeak (the app's font) as a TTF for the PDF. If it can't load we quietly fall back to
        // Helvetica
        function loadColmeakPdfFont(){
          if (window.COLMEAK_PDF_TTF_B64) return Promise.resolve(true);
          return new Promise(resolve => {
            const s = document.createElement('script');
            s.src = 'colmeak-pdf.js?v=20261002b';
            s.onload = () => resolve(!!window.COLMEAK_PDF_TTF_B64);
            s.onerror = () => resolve(false);
            document.head.appendChild(s);
          });
        }
        // ---- PDF watermark: the Stittch logo, large and faint, behind the content of every page
        // of every analytics PDF ----
        const STITCH_PDF_LOGO_B64 = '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';
        function pdfWatermarkInit(doc){
          const draw = () => { return; };
          const drawOld = () => {
            try {
              const W = 170, H = W * 204 / 683;
              const pw = doc.internal.pageSize.getWidth(), ph = doc.internal.pageSize.getHeight();
              doc.setGState(new doc.GState({ opacity: 0.06 }));
              doc.addImage('data:image/png;base64,' + STITCH_PDF_LOGO_B64, 'PNG', (pw - W) / 2, (ph - H) / 2, W, H);
              doc.setGState(new doc.GState({ opacity: 1 }));
            } catch (e) { try { doc.setGState(new doc.GState({ opacity: 1 })); } catch (e2) {} }
          };
          const addPage = doc.addPage.bind(doc);
          doc.addPage = function(){ const r = addPage.apply(doc, arguments); draw(); return r; };
          draw();
        }

        // ---- Download progress: an arc around the round download button and inside the
        // "Downloading..." pill ----
        function dlRingSVG(size){
          const sw = 3, r = (size - sw) / 2, c = 2 * Math.PI * r, h = size / 2;
          return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="dl-ring-track" cx="${h}" cy="${h}" r="${r}"/><circle class="dl-ring-bar" cx="${h}" cy="${h}" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-c="${c}"/></svg>`;
        }
        // A download in progress can be cancelled by tapping its button again (the icon turns into
        // an X)
        let dlActive = null;
        // Re-draws an open overlay from fresh data without losing the scroll position
        function dlRerender(kind, htmlFn){
          if (dlActive) { dlActive.pendingRender = () => dlRerender(kind, htmlFn); return; }
          const ov = document.getElementById('overlay');
          if (ov && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'posterDashboard' && kind === 'profileAnalytics' && typeof posterDashboardHTML === 'function') { kind = 'posterDashboard'; htmlFn = posterDashboardHTML; }
          if (!ov || typeof currentOverlayKind === 'undefined' || currentOverlayKind !== kind) return;
          const sc = ov.querySelector('.overflow-y-auto');
          const top = sc ? sc.scrollTop : 0;
          ov.innerHTML = htmlFn();
          const again = ov.querySelector('.overflow-y-auto');
          if (again) again.scrollTop = top;
        }
        function dlCancelActive(){
          if (!dlActive) return false;
          dlActive.cancel();
          return true;
        }
        function dlProgressStart(btns, pillLabel){
          const st = { p: 0, target: 6, timer: null };
          if (!document.getElementById('dl-spin-style')) {
            const sty = document.createElement('style');
            sty.id = 'dl-spin-style';
            sty.textContent = '@keyframes dlSpinRound{to{transform:rotate(360deg)}}';
            document.head.appendChild(sty);
          }
          const ring = (cls, style) => `<svg class="${cls}" viewBox="0 0 60 60" aria-hidden="true" style="${style}animation:dlSpinRound 1s linear infinite;"><circle cx="30" cy="30" r="26" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="4"/><circle class="dl-ring-bar" cx="30" cy="30" r="26" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 26}" stroke-dashoffset="${2 * Math.PI * 26}" data-c="${2 * Math.PI * 26}"/></svg>`;
          const sels = btns.map(b => b.id ? '#' + b.id : '.' + Array.from(b.classList).join('.'));
          const skin = b => {
            b.__dlOrig = b.innerHTML;
            b.disabled = false; // stays tappable so it can cancel
            b.style.opacity = '';
            if (b.classList.contains('myact-dl-circle')) {
              // Round icon button: X inside a spinning ring, no text.
              b.style.position = 'relative';
              b.innerHTML = `${Icon('close', 'w-5 h-5')}${ring('dl-ring-round', 'position:absolute;left:-2px;top:-2px;width:calc(100% + 4px);height:calc(100% + 4px);pointer-events:none;')}`;
            } else {
              // Pill: X inside a small spinning ring, then the label (no percentage).
              b.innerHTML = `<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex-shrink:0;">${Icon('close', 'w-4 h-4')}${ring('dl-ring-pill', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;')}</span><span>${pillLabel || 'Downloading...'}</span>`;
            }
          };
          const unskin = () => btns.forEach(b => { if (b.__dlOrig !== undefined) { b.innerHTML = b.__dlOrig; b.__dlOrig = undefined; } b.disabled = false; b.style.opacity = ''; });
          btns.forEach(skin);
          // If something redraws the page and replaces the buttons, put the progress look back on
          // the new ones
          const reattach = () => btns.forEach((b, i) => {
            if (b.isConnected) return;
            const nb = document.querySelector(sels[i]);
            if (nb) { btns[i] = nb; skin(nb); }
          });
          const done = () => { if (dlActive === api) dlActive = null; unskin(); const p = api.pendingRender; api.pendingRender = null; if (p) p(); };
          const paint = () => {
            const p = Math.min(100, Math.max(8, st.p));
            btns.forEach(b => {
              const bar = b.querySelector('.dl-ring-bar');
              if (bar) { const c = parseFloat(bar.getAttribute('data-c')); bar.style.strokeDashoffset = String(c * (1 - p / 100)); }
            });
          };
          paint();
          st.timer = setInterval(() => { reattach(); st.p += (st.target - st.p) * 0.12 + 0.05; if (st.p > st.target) st.p = st.target; paint(); }, 60);
          const api = {
            pendingRender: null,
            cancelled: false,
            to(t){ st.target = Math.max(st.target, Math.min(t, 96)); },
            async finish(){
              st.target = 100;
              for (let i = 0; i < 15 && st.p < 99.5; i++) { st.p += (100 - st.p) * 0.35 + 0.5; paint(); await new Promise(r => setTimeout(r, 40)); }
              st.p = 100; paint();
              await new Promise(r => setTimeout(r, 250));
              clearInterval(st.timer);
              done();
            },
            stop(){ clearInterval(st.timer); done(); },
            cancel(){
              api.cancelled = true;
              clearInterval(st.timer);
              done();
            },
          };
          dlActive = api;
          return api;
        }
        async function downloadMyActivity(){
          if (dlCancelActive()) return;
          const btns = Array.from(document.querySelectorAll('.myact-dl-pill, .myact-dl-circle'));
          const labels = btns.map(b => b.innerHTML);
          const prog = dlProgressStart(btns);
          try {
            const jsPDF = await loadJsPdfLib();
            prog.to(35);
            if (prog.cancelled) return;
            await loadColmeakPdfFont();
            prog.to(55);
            if (myActivityData === null && typeof loadMyActivityData === 'function') {
              loadMyActivityData();
              for (let i = 0; i < 25 && myActivityData === null; i++) await new Promise(r => setTimeout(r, 200));
            }
            prog.to(80);
            await new Promise(r => setTimeout(r, 80));
            if (prog.cancelled) return;
            buildMyActivityPdf(jsPDF);
            await prog.finish();
          } catch (e) {
            prog.stop();
            console.warn('PDF failed:', e);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("Couldn't prepare your PDF. Check your connection and try again.");
          } finally {
          }
        }

        function buildMyActivityPdf(jsPDF){
          const A = myActivityCollect();
          const doc = new jsPDF({ unit: 'mm', format: 'a4' }); pdfWatermarkInit(doc);
          const PW = 210, PH = 297, M = 14, CW = PW - M * 2, BOTTOM = PH - 18;
          let y = 0;
          // Draw the whole document in Colmeak (same font as the app) so it reads the same
          // everywhere
          let useColmeak = false, useMont = false;
          try {
            if (window.COLMEAK_PDF_TTF_B64) {
              doc.addFileToVFS('Gendy.ttf', window.COLMEAK_PDF_TTF_B64);
              doc.addFont('Gendy.ttf', 'Gendy', 'normal');
              doc.addFont('Gendy.ttf', 'Gendy', 'bold');
              useColmeak = true;
            }
          } catch (e) { useColmeak = false; }
          try {
            if (window.MONTSERRAT_PDF_REG_B64 && window.MONTSERRAT_PDF_BOLD_B64) {
              doc.addFileToVFS('Montserrat-Regular.ttf', window.MONTSERRAT_PDF_REG_B64);
              doc.addFileToVFS('Montserrat-Bold.ttf', window.MONTSERRAT_PDF_BOLD_B64);
              doc.addFont('Montserrat-Regular.ttf', 'Montserrat', 'normal');
              doc.addFont('Montserrat-Bold.ttf', 'Montserrat', 'bold');
              useMont = true;
            }
          } catch (e) { useMont = false; }
          const cmOk = new Set(window.COLMEAK_PDF_CODES || []);
          const txt = s => Array.from(String(s == null ? '' : s)).filter(ch => {
            const c = ch.codePointAt(0);
            if (c >= 0x20 && c <= 0x7E) return true;
            return c >= 0xA0 && c <= 0xFF && (!useColmeak || cmOk.has(c));
          }).join('').trim();
          // `display` = true draws in Colmeak (title, headings); everything else is Montserrat.
          const typeface = display => (display && useColmeak) ? 'Gendy' : (useMont ? 'Montserrat' : (useColmeak ? 'Gendy' : 'helvetica'));
          const rgb = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
          const fill = h => doc.setFillColor(...rgb(h));
          const stroke = h => doc.setDrawColor(...rgb(h));
          const color = h => doc.setTextColor(...rgb(h));
          const font = (size, bold, display) => { doc.setFont(typeface(display), bold ? 'bold' : 'normal'); doc.setFontSize(size); };
          const money = n => 'GHS ' + (Number(n || 0) / CREATOR_AMOUNT_DIVISOR).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          const ensure = h => { if (y + h > BOTTOM) { doc.addPage(); y = 18; } };
          const clip = (s, w) => { const t = doc.splitTextToSize(txt(s), w); return t[0] || ''; };
          const C = ACT_COLORS;

          // ---- header: plain background, centered title ----
          color('#000000'); font(32, true, true); doc.text('MY ACTIVITY', PW / 2, 24, { align: 'center' });
          const who = [txt(profileData && profileData.name), profileData && profileData.username ? '@' + txt(profileData.username) : ''].filter(Boolean).join(', ');
          color('#000000'); font(11, false, true);
          if (who) doc.text(who, PW / 2, 33, { align: 'center' });
          color('#6b7280'); font(9, false);
          doc.text('Generated ' + new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }), PW / 2, 40, { align: 'center' });

          // ---- one short paragraph about this section and this document, before the numbers and
          // charts ----
          const intro = 'My Activity is your personal summary of how you use Stittch: the posts you share and the reactions and comments they earn, who views your profile and Glimpses, your courses, opportunities and network, your payments, and the time you spend in the app. '
            + 'This document is a snapshot saved on the date above, so every number reflects your account at that moment and will change as you keep using Stittch. '
            + 'The tiles and charts that follow turn those numbers into pictures, so you can see at a glance what your audience responds to and where to focus next.';
          color('#4b5563'); font(9, false);
          const introLines = doc.splitTextToSize(txt(intro), CW);
          doc.text(introLines, M, 51, { lineHeightFactor: 1.5 });
          y = 51 + introLines.length * 5.2 + 5;

          // ---- building blocks ----
          const pdfCard = { page: 0, y: 0 };
          const endCard = () => { if (pdfCard.page && pdfCard.page === doc.getNumberOfPages()) { stroke('#e5e7eb'); doc.setLineWidth(0.3); doc.roundedRect(M - 3, pdfCard.y, CW + 6, y - pdfCard.y + 1, 3, 3, 'S'); } pdfCard.page = 0; };
          const startCard = () => { pdfCard.page = doc.getNumberOfPages(); pdfCard.y = y - 5; };
          const section = (hex, title, sub, need) => {
            endCard();
            y += 8;
            ensure(need || 50);
            startCard();
            color('#000000'); font(12.5, true, true); doc.text(txt(title), M, y + 2.6);
            y += 7;
            if (sub) { color('#9ca3af'); font(8.5, false); doc.text(txt(sub), M, y + 1); y += 5; }
            y += 3;
          };
          const sub2 = t => { ensure(48); color('#000000'); font(9.5, true, true); doc.text(txt(t), M, y + 2); y += 7; };
          const note = t => { color('#9ca3af'); font(8, false); const l = doc.splitTextToSize(txt(t), CW); doc.text(l, M, y + 2); y += l.length * 4 + 2; };
          const empty = t => { color('#9ca3af'); font(9, false); doc.text(txt(t), M, y + 3); y += 9; };
          const tiles = list => {
            ensure(24);
            const gap = 4, w = (CW - gap * (list.length - 1)) / list.length;
            list.forEach((t, i) => {
              const x = M + i * (w + gap);
              stroke('#e5e7eb'); doc.setLineWidth(0.3); doc.roundedRect(x, y, w, 18, 3, 3, 'S');
              color('#000000'); font(15, true); doc.text(txt(t.v), x + 3.5, y + 8);
              color('#6b7280'); font(7.5, false); doc.text(clip(t.l, w - 5), x + 3.5, y + 13.5);
            });
            y += 22;
          };
          const sector = (cx, cy, r, a0, a1) => {
            const pts = [[cx, cy]], steps = Math.max(2, Math.ceil((a1 - a0) / (Math.PI / 36)));
            for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
            const rel = []; for (let i = 1; i < pts.length; i++) rel.push([pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]]);
            doc.lines(rel, pts[0][0], pts[0][1], [1, 1], 'FD', true);
          };
          const pie = (slices, emptyMsg) => {
            const live = slices.filter(s => s.value > 0), total = live.reduce((s, x) => s + x.value, 0);
            if (!total) { empty(emptyMsg || 'Nothing here yet.'); return; }
            ensure(42);
            const r = 17, cx = M + r + 2, cy = y + r + 2;
            doc.setLineWidth(0.5); stroke('#ffffff');
            if (live.length === 1) { fill(live[0].color); doc.circle(cx, cy, r, 'FD'); }
            else { let a = -Math.PI / 2; live.forEach(s => { const a1 = a + (s.value / total) * Math.PI * 2; fill(s.color); sector(cx, cy, r, a, a1); a = a1; }); }
            let ly = cy - (slices.length * 7) / 2 + 3;
            slices.forEach(s => {
              fill(s.color); doc.circle(M + 52, ly - 1, 1.7, 'F');
              color('#374151'); font(9.5, false); doc.text(clip(s.label, 50), M + 57, ly);
              color('#6b7280'); font(9.5, true); doc.text(s.value + '  (' + Math.round(s.value / total * 100) + '%)', M + CW, ly, { align: 'right' });
              ly += 7;
            });
            y += r * 2 + 8;
          };
          const bars = (lbls, vals, hex, h) => {
            h = h || 34; ensure(h + 16);
            const max = Math.max(1, ...vals), n = vals.length, slot = CW / n, bw = Math.min(14, slot * 0.55);
            stroke('#e5e7eb'); doc.setLineWidth(0.25); doc.line(M, y + 5 + h, M + CW, y + 5 + h);
            vals.forEach((v, i) => {
              const bh = v ? Math.max(1.5, v / max * h) : 0.8, x = M + i * slot + (slot - bw) / 2;
              fill(v ? hex : '#e5e7eb'); doc.roundedRect(x, y + 5 + h - bh, bw, bh, 1, 1, 'F');
              if (v) { color('#374151'); font(7.5, true); doc.text(String(v), x + bw / 2, y + 3.5 + h - bh, { align: 'center' }); }
              color('#9ca3af'); font(7, false); doc.text(txt(lbls[i]), x + bw / 2, y + h + 10, { align: 'center' });
            });
            y += h + 15;
          };
          const lines = (lbls, series, h) => {
            h = h || 34; ensure(h + 22);
            const all = series.flatMap(s => s.values), max = Math.max(1, ...all), n = lbls.length;
            const x0 = M + 6, w = CW - 10, y0 = y + 4, base = y0 + h;
            stroke('#e5e7eb'); doc.setLineWidth(0.25);
            [0, 0.5, 1].forEach(f => doc.line(M, base - f * h, M + CW, base - f * h));
            color('#9ca3af'); font(7, false); doc.text(String(max), M, y0 - 1);
            const xAt = i => n === 1 ? x0 + w / 2 : x0 + i * w / (n - 1), yAt = v => base - (v / max) * h;
            series.forEach(s => {
              stroke(s.color); doc.setLineWidth(0.9);
              for (let i = 1; i < n; i++) doc.line(xAt(i - 1), yAt(s.values[i - 1]), xAt(i), yAt(s.values[i]));
              fill(s.color); s.values.forEach((v, i) => doc.circle(xAt(i), yAt(v), 1.1, 'F'));
            });
            color('#9ca3af'); font(7, false); lbls.forEach((l, i) => doc.text(txt(l), xAt(i), base + 5, { align: 'center' }));
            y = base + 8;
            if (series.length > 1) {
              let lx = M; font(8, false);
              series.forEach(s => { fill(s.color); doc.circle(lx + 1.5, y + 0.8, 1.5, 'F'); color('#4b5563'); doc.text(txt(s.name), lx + 5, y + 2); lx += 8 + doc.getTextWidth(txt(s.name)) + 6; });
              y += 7;
            }
          };
          const scatter = (pts, xl, xr, emptyMsg) => {
            if (!pts.length) { empty(emptyMsg || 'Nothing to plot yet.'); return; }
            const h = 40; ensure(h + 14);
            fill('#f3f4fb'); doc.roundedRect(M, y, CW, h, 3, 3, 'F');
            stroke('#e5e7eb'); doc.setLineWidth(0.25); [0.25, 0.5, 0.75].forEach(f => doc.line(M + 2, y + h * f, M + CW - 2, y + h * f));
            const xMax = Math.max(1, ...pts.map(p => p.x)), yMax = Math.max(1, ...pts.map(p => p.y));
            pts.forEach(p => { fill(p.color); stroke('#ffffff'); doc.setLineWidth(0.5); doc.circle(M + 6 + (p.x / xMax) * (CW - 12), y + h - 6 - (p.y / yMax) * (h - 12), (p.size || 12) / 5, 'FD'); });
            y += h + 4; color('#9ca3af'); font(7.5, false); doc.text(txt(xl), M, y + 1); doc.text(txt(xr), M + CW, y + 1, { align: 'right' }); y += 7;
          };

          // ---- overview ----
          const engagementTotal = A.likes + A.comments + A.reposts + A.shares;
          tiles([
            { v: A.myPosts.length, l: 'Total posts', c: C.blue },
            { v: engagementTotal, l: 'Total reactions', c: C.red },
            { v: A.myPosts.length ? Math.round(engagementTotal / A.myPosts.length * 10) / 10 : 0, l: 'Average per post', c: C.green },
            { v: typeof cachedNetworkCount === 'number' ? cachedNetworkCount : 0, l: 'Connections', c: C.cyan },
          ]);

          // ---- weekly data ----
          const WEEKS = 8, wk = insightsWeekBuckets(WEEKS);
          const posts = new Array(WEEKS).fill(0), wL = new Array(WEEKS).fill(0), wC = new Array(WEEKS).fill(0), wR = new Array(WEEKS).fill(0), wS = new Array(WEEKS).fill(0), wV = new Array(WEEKS).fill(0);
          A.myPosts.forEach(p => { const i = wk.idxOf(insightsPostTime(p)); if (i < 0) return; posts[i]++; wL[i] += p.likes||0; wC[i] += p.comments||0; wR[i] += p.reposts||0; wS[i] += p.shares||0; });
          A.views.forEach(v => { const i = wk.idxOf(v.created_at ? new Date(v.created_at).getTime() : 0); if (i >= 0) wV[i]++; });

          // ---- posts ----
          section(C.blue, 'Post activity', 'Posts in the last 8 weeks', 70);
          bars(wk.labels, posts, C.blue);
          sub2('Top post vs your other posts');
          if (A.topPost) {
            const rows = [['Likes','likes',C.red],['Comments','comments',C.blue],['Reposts','reposts',C.green],['Shares','shares',C.amber]];
            const cmax = Math.max(1, ...rows.map(([, k]) => Math.max(A.topPost[k] || 0, A.avg(k))));
            ensure(rows.length * 15 + 8);
            fill(C.blue); doc.roundedRect(M, y, 3, 3, 0.8, 0.8, 'F'); color('#4b5563'); font(8, false); doc.text('Top post', M + 5, y + 2.6);
            fill(C.gray); doc.roundedRect(M + 30, y, 3, 3, 0.8, 0.8, 'F'); doc.text('Average of your other posts', M + 35, y + 2.6); y += 8;
            rows.forEach(([label, k]) => {
              const t = A.topPost[k] || 0, a = A.avg(k), bw = CW - 30;
              color('#374151'); font(8.5, true); doc.text(label, M, y + 2.5);
              fill(C.blue); doc.roundedRect(M + 22, y, Math.max(t ? 1.5 : 0, t / cmax * bw), 3.4, 1, 1, 'F'); color('#6b7280'); font(8, false); doc.text(String(t), M + 24 + Math.max(t ? 1.5 : 0, t / cmax * bw), y + 2.8);
              fill(C.gray); doc.roundedRect(M + 22, y + 4.6, Math.max(a ? 1.5 : 0, a / cmax * bw), 3.4, 1, 1, 'F'); doc.text(String(Math.round(a * 10) / 10), M + 24 + Math.max(a ? 1.5 : 0, a / cmax * bw), y + 7.4);
              y += 12;
            });
          } else empty('Once you post, your best post is compared with the rest here.');
          sub2('Every post, plotted (higher = more reactions, gold = top post)');
          const now = Date.now();
          const ptsRaw = A.myPosts.map(p => { const t = insightsPostTime(p); const age = t ? Math.max(0, (now - t) / 86400000) : 0; const top = A.topPost && p === A.topPost; return { age, y: A.score(p), size: top ? 18 : 12, color: top ? C.amber : C.blue }; });
          const maxAge = Math.max(1, ...ptsRaw.map(p => p.age));
          scatter(ptsRaw.map(p => ({ x: maxAge - p.age, y: p.y, size: p.size, color: p.color })), 'Older', 'Newer', 'Your posts will be plotted here once you post.');

          // ---- audience ----
          section(C.red, 'Audience activity', 'Reactions on your posts, by the week you posted', 100);
          lines(wk.labels, [{ name: 'Likes', color: C.red, values: wL }, { name: 'Comments', color: C.blue, values: wC }, { name: 'Reposts', color: C.green, values: wR }, { name: 'Shares', color: C.amber, values: wS }]);
          pie([{ label: 'Likes', value: A.likes, color: C.red }, { label: 'Comments', value: A.comments, color: C.blue }, { label: 'Reposts', value: A.reposts, color: C.green }, { label: 'Shares', value: A.shares, color: C.amber }], 'Reactions will be broken down here once people start interacting.');

          // ---- views ----
          section(C.pink, 'Profile and Glimpse views', 'Who is looking at you', 85);
          tiles([{ v: A.views.length, l: 'Profile views', c: C.pink }, { v: A.glimpseViews, l: 'Glimpse views', c: C.purple }, { v: A.glimpsesPosted, l: 'Glimpses posted', c: C.cyan }]);
          lines(wk.labels, [{ name: 'Profile views', color: C.pink, values: wV }]);

          // ---- opportunities ----
          section(C.amber, 'Opportunities', 'What you posted, interacted with and how your applications went', 110);
          sub2('Posted vs interacted with');
          pie([{ label: 'Posted', value: A.posted, color: C.blue }, { label: 'Applied', value: A.appliedJobs.length, color: C.green }, { label: 'Saved', value: A.saved, color: C.amber }], 'Post, save or apply to opportunities and they show up here.');
          sub2('Application results');
          pie([{ label: 'Successful', value: A.succ, color: C.green }, { label: 'In progress', value: A.prog, color: C.amber }, { label: 'Unsuccessful', value: A.fail, color: C.red }], 'Apply to an opportunity to see how your applications go.');
          note('Successful means shortlisted, interview or offer.');
          if (A.appliedJobs.length) {
            sub2('Your applications');
            A.appliedJobs.forEach(j => { ensure(6); color('#374151'); font(9, false); doc.text(clip((j.title || 'Untitled') + (j.company ? ' - ' + j.company : ''), CW - 40), M, y + 2); color('#6b7280'); doc.text(j.type === 'Course' ? 'Enrolled' : txt((JOB_STATUS_META[myJobApplicantStatus(j)] || {}).label || 'Applied'), M + CW, y + 2, { align: 'right' }); y += 6; });
            y += 3;
          }

          // ---- network ----
          section(C.cyan, 'My network', 'Connections, requests and who you talk to', 100);
          const total = typeof cachedNetworkCount === 'number' ? cachedNetworkCount : 0;
          const gained = new Array(WEEKS).fill(0); let before = 0, dated = 0;
          (insightsNetworkTimes || []).forEach(ts => { if (ts === null) return; dated++; const i = wk.idxOf(ts); if (i < 0) before++; else gained[i]++; });
          let run = (insightsNetworkTimes && insightsNetworkTimes.length) ? before + Math.max(0, total - dated) : total;
          const cum = gained.map(g => (run += g));
          if (insightsNetworkTimes && insightsNetworkTimes.length && cum[WEEKS - 1] !== total) { const d = total - cum[WEEKS - 1]; for (let i = 0; i < WEEKS; i++) cum[i] = Math.max(0, cum[i] + d); }
          lines(wk.labels, [{ name: 'Connections', color: C.cyan, values: cum }]);
          sub2('Connection requests you sent');
          pie([{ label: 'Successful', value: A.reqOk, color: C.green }, { label: 'Pending', value: A.reqPending, color: C.amber }, { label: 'Unsuccessful', value: A.reqFail, color: C.red }], 'Requests you send show up here.');
          sub2('Most interaction');
          if (A.chats.length) {
            const cmax = Math.max(1, ...A.chats.map(c => c.sent + c.received));
            A.chats.forEach((c, i) => {
              ensure(14);
              color('#374151'); font(9, true); doc.text((i + 1) + '. ' + clip(c.name || 'Stittch member', CW - 40), M, y + 2.5);
              color('#6b7280'); font(8.5, false); doc.text((c.sent + c.received) + ' messages', M + CW, y + 2.5, { align: 'right' });
              fill('#e5e7eb'); doc.roundedRect(M, y + 4.5, CW, 2.6, 1.3, 1.3, 'F');
              fill(C.cyan); doc.roundedRect(M, y + 4.5, Math.max(3, (c.sent + c.received) / cmax * CW), 2.6, 1.3, 1.3, 'F');
              color('#9ca3af'); font(7.5, false); doc.text('You sent ' + c.sent + '  -  they sent ' + c.received, M, y + 11);
              y += 14;
            });
          } else empty('Chat with people and the ones you talk to most show up here.');

          // ---- payments ----
          section(C.green, 'Payments and receipts', A.pays.length ? A.pays.length + ' purchase' + (A.pays.length === 1 ? '' : 's') + '  -  ' + money(A.spent) + ' spent' : 'Paid courses', 60);
          if (A.pays.length) {
            pie([
              { label: 'Paid', value: A.pays.filter(r => A.PAID.includes(r.status)).length, color: C.green },
              { label: 'Refunded', value: A.pays.filter(r => r.status === 'refunded').length, color: C.gray },
              { label: 'Failed / other', value: A.pays.filter(r => !A.PAID.includes(r.status) && r.status !== 'refunded').length, color: C.red },
            ]);
            sub2('Purchases over time (higher = bigger amount)');
            const dp = A.pays.filter(r => r.paid_at).map(r => ({ t: new Date(r.paid_at).getTime(), y: Number(r.gross_amount || 0), color: A.PAID.includes(r.status) ? C.green : C.red, size: 13 }));
            const minT = Math.min(...dp.map(p => p.t));
            scatter(dp.map(p => ({ x: p.t - minT, y: p.y, color: p.color, size: p.size })), 'First purchase', 'Latest', '');
            sub2('Receipts');
            A.pays.forEach(r => {
              ensure(12);
              color('#111827'); font(9, true); doc.text(clip(typeof creatorProductName === 'function' ? creatorProductName(r.product_type, r.product_id) : 'Purchase', CW - 50), M, y + 2.5);
              color('#000000'); doc.text(money(r.gross_amount), M + CW, y + 2.5, { align: 'right' });
              color('#9ca3af'); font(7.5, false); doc.text(txt((typeof creatorDate === 'function' ? creatorDate(r.paid_at) : '') + '  -  ' + (r.status || '') + (r.paystack_reference ? '  -  Ref ' + r.paystack_reference : '')), M, y + 7);
              y += 11;
            });
          } else empty(A.paymentsMissing ? 'Receipts are not set up yet.' : 'No purchases yet. Receipts for paid courses show up here.');

          // ---- screen time ----
          section(C.purple, 'Screen time', 'Time spent in Stittch on this device, last 7 days', 80);
          tiles([{ v: actFmtDuration(A.screenToday), l: 'Today', c: C.purple }, { v: actFmtDuration(A.screenWeek / 7), l: 'Daily average', c: C.blue }, { v: actFmtDuration(A.screenWeek), l: 'This week', c: C.cyan }]);
          bars(A.days.map(d => d.label), A.days.map(d => Math.round(d.sec / 60)), C.purple);
          note('Minutes per day.');

          // ---- top posts ----
          const topList = [...A.myPosts].sort((a, b) => A.score(b) - A.score(a)).slice(0, 5);
          if (topList.length) {
            section(C.amber, 'Top posts', null, 40);
            topList.forEach((p, i) => { ensure(7); color('#374151'); font(9, false); doc.text((i + 1) + '. ' + clip(p.body || 'Photo/video post', CW - 30), M, y + 2); color('#6b7280'); font(8.5, true); doc.text(A.score(p) + ' reactions', M + CW, y + 2, { align: 'right' }); y += 7; });
          }

          endCard();
          // ---- footer on every page ----
          const pages = doc.getNumberOfPages();
          for (let i = 1; i <= pages; i++) {
            doc.setPage(i);
            color('#9ca3af'); font(7.5, false);
            // Footer brand: the Stittch logo + wordmark in black (same size as the old text), then the
            // document name
            try {
              const LW = 16.4, LH = LW * 204 / 683;
              doc.addImage('data:image/png;base64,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', 'PNG', M, PH - 9 - 0.95 - LH * 0.52, LW, LH, 'stitch-logo', 'FAST');
              doc.text('-  My Activity', M + LW + 1.5, PH - 9);
            } catch (e) {
              doc.text('Stittch  -  My Activity', M, PH - 9);
            }
            doc.text('Page ' + i + ' of ' + pages, PW - M, PH - 9, { align: 'right' });
          }
          doc.save('my-stitch-activity-' + actDayKey(Date.now()) + '.pdf');
        }

        function profileAnalyticsHTML(embed){
          if (!myActivityLoading && (myActivityData === null || Date.now() - myActivityLoadedAt > 60000) && typeof loadMyActivityData === 'function') loadMyActivityData();
          if (insightsNetworkTimes === null && typeof loadInsightsNetworkTimes === 'function') loadInsightsNetworkTimes();
          const A = myActivityCollect();
          const myPosts = A.myPosts;
          const engagementTotal = A.likes + A.comments + A.reposts + A.shares;
          const topPosts = A.myPosts.length ? [...myPosts].sort((a,b) => A.score(b) - A.score(a)).slice(0,3) : [];
          const recentActivity = feedPosts.filter(p => p.mine)
            .flatMap(p => (p.commentsList||[]).map(c => ({ ...c, post: p })))
            .slice(-6).reverse();
          const loadingNote = myActivityData === null ? `<div class="text-[11px] text-gray-400" style="margin-top:8px;">Loading the rest of your activity...</div>` : '';

          // Weekly audience reactions (by the week each post was made)
          const WEEKS = 8, wk = insightsWeekBuckets(WEEKS);
          const wLikes = new Array(WEEKS).fill(0), wComments = new Array(WEEKS).fill(0), wReposts = new Array(WEEKS).fill(0), wShares = new Array(WEEKS).fill(0);
          myPosts.forEach(p => { const i = wk.idxOf(insightsPostTime(p)); if (i < 0) return; wLikes[i] += p.likes||0; wComments[i] += p.comments||0; wReposts[i] += p.reposts||0; wShares[i] += p.shares||0; });
          const audienceLine = insightsLineChartHTML(wk.labels, [
            { name: 'Likes', color: ACT_COLORS.red, values: wLikes },
            { name: 'Comments', color: ACT_COLORS.blue, values: wComments },
            { name: 'Reposts', color: ACT_COLORS.green, values: wReposts },
            { name: 'Shares', color: ACT_COLORS.amber, values: wShares },
          ]);

          // Profile views per week
          const wViews = new Array(WEEKS).fill(0);
          A.views.forEach(v => { const t = v.created_at ? new Date(v.created_at).getTime() : 0; const i = wk.idxOf(t); if (i >= 0) wViews[i]++; });

          // Top post vs the rest
          const cmpRows = [['Likes','likes',ACT_COLORS.red],['Comments','comments',ACT_COLORS.blue],['Reposts','reposts',ACT_COLORS.green],['Shares','shares',ACT_COLORS.amber]];
          const cmpMax = Math.max(1, ...cmpRows.map(([, k]) => Math.max(A.topPost ? (A.topPost[k]||0) : 0, A.avg(k))));
          const compare = A.topPost ? `
            <div class="flex items-center gap-4 text-[11px] text-gray-500" style="margin-bottom:10px;">
              <span class="flex items-center gap-1.5"><i style="width:10px;height:10px;border-radius:3px;background:${ACT_COLORS.blue};display:inline-block;"></i>Top post</span>
              <span class="flex items-center gap-1.5"><i style="width:10px;height:10px;border-radius:3px;background:${ACT_COLORS.gray};display:inline-block;"></i>Average of your other posts</span>
            </div>
            ${cmpRows.map(([label, k]) => {
              const top = A.topPost[k] || 0, av = A.avg(k);
              return `<div style="margin-bottom:12px;">
                <div class="text-xs font-medium text-gray-600" style="margin-bottom:4px;">${label}</div>
                <div class="myact-hbar"><div style="width:${Math.max(top ? 4 : 0, top / cmpMax * 100)}%;background:${ACT_COLORS.blue};"></div><span>${top}</span></div>
                <div class="myact-hbar" style="margin-top:4px;"><div style="width:${Math.max(av ? 4 : 0, av / cmpMax * 100)}%;background:${ACT_COLORS.gray};"></div><span>${Math.round(av * 10) / 10}</span></div>
              </div>`;
            }).join('')}
            ${A.others.length ? '' : `<div class="text-[11px] text-gray-400">Post a few more times to see how your best post compares.</div>`}`
            : `<div class="text-xs text-gray-400">Once you post, your best post is compared with the rest here.</div>`;

          // Posts scatter: age vs engagement
          const now = Date.now();
          const postPts = myPosts.map(p => {
            const t = insightsPostTime(p); const age = t ? Math.max(0, (now - t) / 86400000) : 0;
            const isTop = A.topPost && p === A.topPost;
            return { x: age, y: A.score(p), size: isTop ? 18 : 12, color: isTop ? ACT_COLORS.amber : ACT_COLORS.blue, tip: (p.body || 'Post').slice(0, 40) };
          });
          const maxAge = Math.max(1, ...postPts.map(p => p.x));
          postPts.forEach(p => { p.x = maxAge - p.x; }); // right = newest

          // Payments scatter
          const payPts = A.pays.filter(r => r.paid_at).map(r => ({ x: new Date(r.paid_at).getTime(), y: Number(r.gross_amount || 0), color: A.PAID.includes(r.status) ? ACT_COLORS.green : ACT_COLORS.red, size: 13, tip: r.status }));
          const minT = Math.min(...payPts.map(p => p.x), now);
          payPts.forEach(p => { p.x = p.x - minT; }); const spanT = Math.max(1, ...payPts.map(p => p.x)); 
          const payStatusPie = [
            { label: 'Paid', value: A.pays.filter(r => A.PAID.includes(r.status)).length, color: ACT_COLORS.green },
            { label: 'Refunded', value: A.pays.filter(r => r.status === 'refunded').length, color: ACT_COLORS.gray },
            { label: 'Failed / other', value: A.pays.filter(r => !A.PAID.includes(r.status) && r.status !== 'refunded').length, color: ACT_COLORS.red },
          ];
          const receiptsPreview = A.pays.slice(0, 3).map(r => `
            <div class="flex items-center justify-between" style="padding:10px 0;border-top:1px solid #f3f4f6;">
              <div class="min-w-0 pr-3">
                <div class="text-sm font-medium text-gray-800 truncate">${escapeHtml(typeof creatorProductName === 'function' ? creatorProductName(r.product_type, r.product_id) : 'Purchase')}</div>
                <div class="text-[11px] text-gray-400">${typeof creatorDate === 'function' ? creatorDate(r.paid_at) : ''}</div>
              </div>
              <div class="text-sm font-bold" style="color:${NAVY};">${ghs(r.gross_amount)}</div>
            </div>`).join('');

          // Screen time
          const stMaxMin = Math.max(1, ...A.days.map(d => Math.round(d.sec / 60)));
          const screenBars = insightsBarChartHTML(A.days.map(d => d.label), A.days.map(d => Math.round(d.sec / 60)), ACT_COLORS.purple);

          // Most interaction
          const chatMax = Math.max(1, ...A.chats.map(c => c.sent + c.received));
          const chatList = A.chats.length ? A.chats.map((c, i) => `
            <div style="margin-bottom:12px;">
              <div class="flex items-center justify-between text-xs" style="margin-bottom:4px;">
                <span class="font-medium text-gray-700 truncate pr-3">${i + 1}. ${escapeHtml(c.name || 'Stittch member')}</span>
                <span class="text-gray-400 flex-shrink-0">${c.sent + c.received} msgs</span>
              </div>
              <div class="h-2 rounded-full bg-gray-100 overflow-hidden"><div class="h-full rounded-full" style="width:${Math.max(6, (c.sent + c.received) / chatMax * 100)}%;background:${ACT_COLORS.cyan};"></div></div>
              <div class="text-[10px] text-gray-400" style="margin-top:3px;">You sent ${c.sent} &middot; they sent ${c.received}</div>
            </div>`).join('') : `<div class="text-xs text-gray-400">${myActivityData === null ? 'Loading...' : 'Chat with people and the ones you talk to most show up here.'}</div>`;

          const dlBtnClass = 'myact-dl-circle';
          return `
            ${embed ? '<div class="space-y-4">' : `<div class="overflow-y-auto no-scrollbar flex-1 bg-gray-50 myact-page">
            ${overlayHeader('My Activity', '20px', null, null, { center: true, deskBig: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Activity']] })}
            <div class="p-5 space-y-4">`}

              ${embed ? `<div class="flex" style="gap:34px;padding:2px 2px 4px;">${[[A.myPosts.length,'Posts'],[typeof cachedNetworkCount === 'number' ? cachedNetworkCount : 0,'Connections'],[A.appliedJobs.length,'Applied']].map(([n,l]) => `<div><div class="font-display font-bold" style="font-size:32px;line-height:1;color:${NAVY};">${n}</div><div class="text-[11px]" style="color:#6b7280;margin-top:5px;">${l}</div></div>`).join('')}</div>` : `
              <div class="rounded-3xl p-5 stat-hero-pill class-hero-card" style="position:relative;overflow:hidden;">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="text-xs text-blue-200 font-semibold uppercase tracking-wide">Your activity at a glance</div>
                    <div class="flex gap-5" style="margin-top:12px;">
                      <div><div class="text-2xl font-bold font-display" style="line-height:1;">${A.myPosts.length}</div><div class="text-[11px] text-blue-100">Posts</div></div>
                      <div><div class="text-2xl font-bold font-display" style="line-height:1;">${typeof cachedNetworkCount === 'number' ? cachedNetworkCount : 0}</div><div class="text-[11px] text-blue-100">Connections</div></div>
                      <div><div class="text-2xl font-bold font-display" style="line-height:1;">${A.appliedJobs.length}</div><div class="text-[11px] text-blue-100">Applied</div></div>
                    </div>
                  </div>
                  ${embed ? '' : `<button type="button" onclick="downloadMyActivity()" aria-label="Download my activity" class="${dlBtnClass}">${Icon('download','w-5 h-5')}</button>`}
                </div>
                <div class="myact-hero-bars" aria-hidden="true">${[40,65,35,80,55,90,60,100].map(h => `<i style="height:${h}%;"></i>`).join('')}</div>
              </div>
              `}
              ${loadingNote}

              <div class="flex gap-3">
                ${actStatTile(A.myPosts.length, 'Total posts', ACT_COLORS.blue)}
                ${actStatTile(engagementTotal, 'Total reactions', ACT_COLORS.red)}
                ${actStatTile(A.myPosts.length ? Math.round(engagementTotal / A.myPosts.length * 10) / 10 : 0, 'Avg per post', ACT_COLORS.green)}
              </div>

              <div class="act-tabs-root">
                <div class="pill-bleed flex gap-2 overflow-x-auto no-scrollbar pb-1" style="margin-bottom:12px;">
                  <button type="button" data-act-tab="posts" onclick="actChartTab(this,'posts')" class="filter-pill flex-shrink-0 on">Posts</button>
                  <button type="button" data-act-tab="engagement" onclick="actChartTab(this,'engagement')" class="filter-pill flex-shrink-0">Engagement</button>
                  <button type="button" data-act-tab="audience" onclick="actChartTab(this,'audience')" class="filter-pill flex-shrink-0">Audience</button>
                </div>
                <div class="bg-white rounded-3xl p-5 shadow-sm">
                  <div data-act-panel="posts">${insightsPostActivityChartHTML(feedPosts.filter(p => p.mine), 'posts')}</div>
                  <div data-act-panel="engagement" style="display:none;">${insightsPostActivityChartHTML(feedPosts.filter(p => p.mine), 'engagement')}</div>
                  <div data-act-panel="audience" style="display:none;">
                    <div class="font-semibold text-sm text-gray-800" style="margin-bottom:2px;">Audience activity</div>
                    <div class="text-xs text-gray-400" style="margin:0 0 12px;">Reactions on your posts, by the week you posted</div>
                    ${audienceLine}
                    <div style="margin-top:18px;">${actPieHTML([
                      { label: 'Likes', value: A.likes, color: ACT_COLORS.red },
                      { label: 'Comments', value: A.comments, color: ACT_COLORS.blue },
                      { label: 'Reposts', value: A.reposts, color: ACT_COLORS.green },
                      { label: 'Shares', value: A.shares, color: ACT_COLORS.amber },
                    ], 'Reactions will be broken down here once people start interacting.')}</div>
                  </div>
                </div>
              </div>

              ${actSectionHTML(ACT_COLORS.amber, 'Top post vs your other posts', `Total posts: ${A.myPosts.length}`, compare)}

              ${actSectionHTML(ACT_COLORS.purple, 'Every post, plotted', 'Each dot is a post: higher means more reactions. The gold dot is your top post.', actScatterHTML(postPts, { xLeft: 'Older', xRight: 'Newer', empty: 'Your posts will be plotted here once you post.', legend: '' }))}

              ${actSectionHTML(ACT_COLORS.pink, 'Profile & Glimpse views', 'Who is looking at you', `
                <div class="flex gap-3" style="margin-bottom:14px;">
                  ${actStatTile(A.views.length, 'Profile views', ACT_COLORS.pink)}
                  ${actStatTile(A.glimpseViews, 'Glimpse views', ACT_COLORS.purple)}
                  ${actStatTile(A.glimpsesPosted, 'Glimpses posted', ACT_COLORS.cyan)}
                </div>
                ${insightsLineChartHTML(wk.labels, [{ name: 'Profile views', color: ACT_COLORS.pink, values: wViews, area: true }])}
                ${A.viewsMissing ? `<div class="text-[11px] text-gray-400" style="margin-top:8px;">Profile views start counting once view tracking is switched on for your account.</div>` : ''}`)}

              ${actSectionHTML(ACT_COLORS.amber, 'Opportunities', 'What you posted, interacted with and how your applications went', `
                <div class="text-xs font-semibold text-gray-600" style="margin-bottom:8px;">Posted vs interacted with</div>
                ${actPieHTML([
                  { label: 'Posted', value: A.posted, color: ACT_COLORS.blue },
                  { label: 'Applied', value: A.appliedJobs.length, color: ACT_COLORS.green },
                  { label: 'Saved', value: A.saved, color: ACT_COLORS.amber },
                ], 'Post, save or apply to opportunities and they show up here.')}
                <div class="text-xs font-semibold text-gray-600" style="margin:18px 0 8px;">Application results</div>
                ${actPieHTML([
                  { label: 'Successful', value: A.succ, color: ACT_COLORS.green },
                  { label: 'In progress', value: A.prog, color: ACT_COLORS.amber },
                  { label: 'Unsuccessful', value: A.fail, color: ACT_COLORS.red },
                ], 'Apply to an opportunity to see how your applications go.')}
                <div class="text-[11px] text-gray-400" style="margin-top:8px;">Successful means shortlisted, interview or offer.</div>`)}

              ${actSectionHTML(ACT_COLORS.cyan, 'My network', 'Connections, requests and who you talk to', `
                ${insightsNetworkChartHTML(typeof cachedNetworkCount === 'number' ? cachedNetworkCount : undefined)}
                <div class="text-xs font-semibold text-gray-600" style="margin:18px 0 8px;">Connection requests you sent</div>
                ${actPieHTML([
                  { label: 'Successful', value: A.reqOk, color: ACT_COLORS.green },
                  { label: 'Pending', value: A.reqPending, color: ACT_COLORS.amber },
                  { label: 'Unsuccessful', value: A.reqFail, color: ACT_COLORS.red },
                ], myActivityData === null ? 'Loading...' : 'Requests you send show up here.')}
                <div class="text-xs font-semibold text-gray-600" style="margin:18px 0 10px;">Most interaction</div>
                ${chatList}`)}

              ${actSectionHTML(ACT_COLORS.green, 'Payments & receipts', A.pays.length ? `${A.pays.length} purchase${A.pays.length === 1 ? '' : 's'} &middot; ${ghs(A.spent)} spent` : 'Paid courses', A.pays.length ? `
                ${actPieHTML(payStatusPie)}
                <div class="text-xs font-semibold text-gray-600" style="margin:18px 0 8px;">Purchases over time (higher = bigger amount)</div>
                ${actScatterHTML(payPts.map(p => ({ ...p, x: p.x })), { xLeft: 'First purchase', xRight: 'Latest', yMax: ghs(Math.max(...A.pays.map(r => Number(r.gross_amount || 0)))), legend: '' })}
                <div style="margin-top:14px;">${receiptsPreview}</div>
                <button onclick="overlayReturnTo='profileAnalytics';openReceipts()" class="w-full text-center text-xs font-semibold" style="padding-top:10px;color:${ROYAL};">View all receipts</button>`
                : `<div class="text-xs text-gray-400">${A.paymentsMissing ? 'Receipts are not set up yet.' : (myActivityData === null ? 'Loading...' : 'No purchases yet. Receipts for paid courses show up here.')}</div>`, true)}

              ${actSectionHTML(ACT_COLORS.purple, 'Screen time', 'Time spent in Stittch on this device, last 7 days', `
                <div class="flex gap-3" style="margin-bottom:12px;">
                  ${actStatTile(actFmtDuration(A.screenToday), 'Today', ACT_COLORS.purple)}
                  ${actStatTile(actFmtDuration(A.screenWeek / 7), 'Daily average', ACT_COLORS.blue)}
                  ${actStatTile(actFmtDuration(A.screenWeek), 'This week', ACT_COLORS.cyan)}
                </div>
                ${screenBars}
                <div class="text-[11px] text-gray-400" style="margin-top:8px;">Minutes per day. Counting started the first time this version opened.</div>`, true)}

              <div>
                <div class="font-semibold text-sm text-gray-800 mb-1">Top posts</div>
                ${topPosts.length ? `
                  <div class="divide-y">
                    ${topPosts.map(p => `
                      <button onclick="(function(){const sc=document.querySelector('#overlay .overflow-y-auto');profileInsightsSavedScrollTop=sc?sc.scrollTop:0;})();overlayReturnTo='profileAnalytics';openPostDetail(${p.id}, undefined, true)" class="w-full flex items-center gap-3 py-3 text-left">
                        <div class="min-w-0 flex-1">
                          <div class="text-sm text-gray-700 truncate">${escapeHtml(p.body || 'Photo/video post')}</div>
                        </div>
                        ${RowArrow('w-4 h-4 text-gray-300 flex-shrink-0')}
                      </button>`).join('')}
                  </div>
                ` : `<div class="text-xs text-gray-400">Once you post, your best-performing posts will show up here.</div>`}
              </div>

              ${recentActivity.length ? `
                <div>
                  <div class="font-semibold text-sm text-gray-800 mb-1">Recent comments</div>
                  <div class="divide-y">
                    ${recentActivity.map(c => `
                      <button onclick="overlayReturnTo='profileAnalytics';openPostDetail(${c.post.id}, undefined, true)" class="w-full flex items-start gap-2.5 py-3 text-left">
                        <div class="ph-av w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">${avFace(c.name, 'user', 'w-4 h-4')}</div>
                        <div class="min-w-0">
                          <div class="text-xs text-gray-700"><span class="font-semibold">${escapeHtml(c.name)}</span> commented: "${escapeHtml(c.text)}"</div>
                          <div class="text-[10px] text-gray-400 mt-0.5 truncate">on "${escapeHtml((c.post.body||'').slice(0,40))}${(c.post.body||'').length>40?'…':''}"</div>
                        </div>
                      </button>`).join('')}
                  </div>
                </div>
              ` : ''}

              ${embed ? '' : `<div style="padding-bottom:max(24px, env(safe-area-inset-bottom));"></div>`}
            ${embed ? '</div>' : '</div></div>'}`;
        }

        // ---- Match with CV ----
        // Add your CV, answer five short steps, see what fits. Seeing matches is free. Auto apply (Festus gets each
        // application ready to approve, or sends it) is part of Stittch Pro and works while the app is open.
        const cvmTick = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
        const cvmDoc = (s) => `<svg viewBox="0 0 24 24" width="${s||24}" height="${s||24}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.500 3.500h11A1.500 1.500 0 0 1 19 5v14a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19V5a1.500 1.500 0 0 1 1.500-1.500z"/><circle cx="12" cy="8.700" r="1.900"/><path d="M8.600 14c.5-1.600 1.800-2.300 3.400-2.300s2.900.7 3.400 2.300M8.700 17.200h6.600"/></svg>`;
        // A page under a magnifying glass, the same picture as the reading page
        const cvmFindIc = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.500 9.200V5A1.500 1.500 0 0 0 17 3.500H6A1.500 1.500 0 0 0 4.500 5v14A1.500 1.500 0 0 0 6 20.500h4.600M8 7.800h7M8 11.300h3.200"/><circle cx="15" cy="15.300" r="3.700"/><path d="m17.800 18.100 2.700 2.700"/></svg>';
        function careerIconsHTML(){
          const on = jobsSub === 'saved';
          return `${CAREER_MATCH_ENABLED ? `<button type="button" id="career-cv-btn" onclick="openCareerStartForm()" aria-label="Match with CV" title="Match with CV">${cvmFindIc}</button>` : ''}
            <button type="button" id="career-saved-btn" onclick="careerSavedTap()" aria-label="Saved" title="Saved" aria-pressed="${on}">${careerIc('<path d="m18 20-6-3.6L6 20V5.500a1.500 1.500 0 0 1 1.500-1.500h9a1.500 1.500 0 0 1 1.500 1.500z"/>', on)}</button>
            <button type="button" id="career-post-btn" onclick="morphPlusIcon('career-plus-icon');careerPostTap()" aria-label="Post an opportunity" title="Post an opportunity"><span id="career-plus-icon" class="plus-morph-icon is-plus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg></span></button>
            ${careerWalletOnly() ? `<button type="button" id="career-dashes-btn" data-wallet="1" onclick="openCreatorWallet()" aria-label="Creator wallet" title="Creator wallet">${hdrIcon('wallet', 24)}</button>` : careerMenuPaidItemHTML().trim() ? `<button type="button" id="career-dashes-btn" onclick="toggleCareerMenu()" aria-label="More" title="More">${careerIc('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3"/>')}</button>` : ''}`;
        }

        const CVM_PAT = '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="520" viewBox="0 0 520 520"><defs><g id="cv" transform="translate(-12,-12)"><rect x="5" y="2.5" width="14" height="19" rx="2"/><circle cx="9" cy="7.5" r="1.8"/><path d="M13 6.5h3.5M13 9h2.5M8 13h8M8 15.5h8M8 18h5"/></g><g id="page" transform="translate(-12,-12)"><path d="M7 2.5h7l5 5v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z"/><path d="M14 2.5v5h5M8.5 12.5h7M8.5 15.5h7M8.5 18h4"/></g><g id="bag" transform="translate(-12,-12)"><rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 12.5c5.5 2.6 12.5 2.6 18 0M12 13v2.5"/></g><g id="lens" transform="translate(-12,-12)"><circle cx="10.5" cy="10.5" r="7"/><path d="M15.7 15.7L21 21M7 10.5a3.5 3.5 0 0 1 3.5-3.5"/></g><g id="cap" transform="translate(-12,-12)"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/></g><g id="pen" transform="translate(-12,-12)"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14.5 6l3 3"/></g><g id="idc" transform="translate(-12,-12)"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10.5" r="2"/><path d="M5.5 16c.6-2 5.4-2 6 0M14.5 10h4M14.5 13.5h4"/></g><g id="bld" transform="translate(-12,-12)"><path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5V21M14 10h4.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19M7 8h1M10 8h1M7 11.5h1M10 11.5h1M7 15h1M10 15h1M17 14h.5M17 17.5h.5"/></g><g id="mail" transform="translate(-12,-12)"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5l8.5 6 8.5-6"/></g><g id="cal" transform="translate(-12,-12)"><rect x="4" y="5" width="16" height="15.5" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8.8 15l2.2 2.2 4.2-4.2"/></g><g id="tgt" transform="translate(-12,-12)"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2"/></g><g id="star" transform="translate(-12,-12)"><path d="M12 3l2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.6l-5.5 3.1 1.3-6.1L3.2 9.4l6.2-.7z"/></g><g id="clip" transform="translate(-12,-12)"><path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10 17a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4"/></g><g id="hand" transform="translate(-12,-12)"><path d="M8 13.5l3 3c1 1 2.5-.4 1.6-1.5M12.6 15.5c1.2 1 2.7-.4 1.7-1.6M14.5 14c1.2.8 2.4-.6 1.5-1.7l-3.5-3.5-2.5 2c-1 .7-2.3-.4-1.5-1.5l2.5-2.8h5L20 9M8 13.5L4 9.5M2.5 8L6 4.5M21.5 8L18 4.5M4.5 9l3-2.5h3"/></g><g id="chart" transform="translate(-12,-12)"><path d="M4 4v16h16M8 16v-4M12 16V8M16 16v-6"/></g></defs><g fill="none" stroke="COL" stroke-linecap="round" stroke-linejoin="round"><use href="#tgt" transform="translate(235,291) rotate(-14) scale(1.7)" stroke-width="0.7"/><use href="#star" transform="translate(280,463) rotate(4) scale(1.6)" stroke-width="0.7"/><use href="#idc" transform="translate(206,236) rotate(6) scale(1.6)" stroke-width="0.7"/><use href="#cv" transform="translate(324,432) rotate(-19) scale(1.4)" stroke-width="0.9"/><use href="#page" transform="translate(457,312) rotate(-7) scale(1.6)" stroke-width="0.7"/><use href="#cap" transform="translate(307,102) rotate(-8) scale(1.4)" stroke-width="0.9"/><use href="#pen" transform="translate(2,44) rotate(-4) scale(1.6)" stroke-width="0.7"/><use href="#pen" transform="translate(522,44) rotate(-4) scale(1.6)" stroke-width="0.7"/><use href="#hand" transform="translate(132,394) rotate(-19) scale(1.5)" stroke-width="0.8"/><use href="#clip" transform="translate(293,56) rotate(-8) scale(1.4)" stroke-width="0.9"/><use href="#bag" transform="translate(35,9) rotate(-11) scale(1.6)" stroke-width="0.7"/><use href="#bag" transform="translate(35,529) rotate(-11) scale(1.6)" stroke-width="0.7"/><use href="#lens" transform="translate(482,27) rotate(8) scale(1.5)" stroke-width="0.8"/><use href="#cal" transform="translate(351,175) rotate(-19) scale(1.5)" stroke-width="0.8"/><use href="#mail" transform="translate(213,480) rotate(8) scale(1.4)" stroke-width="0.9"/><use href="#chart" transform="translate(6,242) rotate(7) scale(1.5)" stroke-width="0.8"/><use href="#chart" transform="translate(526,242) rotate(7) scale(1.5)" stroke-width="0.8"/><use href="#bld" transform="translate(98,265) rotate(11) scale(1.7)" stroke-width="0.7"/><use href="#cap" transform="translate(-13,308) rotate(13) scale(1.7)" stroke-width="0.7"/><use href="#cap" transform="translate(507,308) rotate(13) scale(1.7)" stroke-width="0.7"/><use href="#pen" transform="translate(201,39) rotate(5) scale(1.4)" stroke-width="0.9"/><use href="#clip" transform="translate(8,192) rotate(-15) scale(1.6)" stroke-width="0.7"/><use href="#clip" transform="translate(528,192) rotate(-15) scale(1.6)" stroke-width="0.7"/><use href="#star" transform="translate(201,326) rotate(-11) scale(1.5)" stroke-width="0.8"/><use href="#bld" transform="translate(317,377) rotate(5) scale(1.4)" stroke-width="0.9"/><use href="#hand" transform="translate(251,41) rotate(-16) scale(1.4)" stroke-width="0.9"/><use href="#mail" transform="translate(266,133) rotate(-4) scale(1.6)" stroke-width="0.7"/><use href="#chart" transform="translate(476,389) rotate(-4) scale(1.4)" stroke-width="0.9"/><use href="#page" transform="translate(130,24) rotate(1) scale(1.4)" stroke-width="0.9"/><use href="#bag" transform="translate(234,172) rotate(1) scale(1.6)" stroke-width="0.7"/><use href="#tgt" transform="translate(67,-19) rotate(-17) scale(1.5)" stroke-width="0.8"/><use href="#tgt" transform="translate(67,501) rotate(-17) scale(1.5)" stroke-width="0.8"/><use href="#cal" transform="translate(60,134) rotate(-7) scale(1.5)" stroke-width="0.8"/><use href="#idc" transform="translate(406,343) rotate(16) scale(1.5)" stroke-width="0.8"/><use href="#lens" transform="translate(270,392) rotate(17) scale(1.5)" stroke-width="0.8"/><use href="#cv" transform="translate(130,330) rotate(10) scale(1.6)" stroke-width="0.7"/><use href="#cap" transform="translate(104,111) rotate(-1) scale(1.4)" stroke-width="0.9"/><use href="#clip" transform="translate(481,432) rotate(1) scale(1.5)" stroke-width="0.8"/><use href="#page" transform="translate(146,184) rotate(3) scale(1.6)" stroke-width="0.7"/><use href="#cv" transform="translate(333,211) rotate(11) scale(1.4)" stroke-width="0.9"/><use href="#cal" transform="translate(278,333) rotate(-17) scale(1.5)" stroke-width="0.8"/><use href="#idc" transform="translate(103,428) rotate(9) scale(1.4)" stroke-width="0.9"/><use href="#tgt" transform="translate(393,278) rotate(-11) scale(1.4)" stroke-width="0.9"/><use href="#bld" transform="translate(260,-2) rotate(14) scale(1.4)" stroke-width="0.9"/><use href="#bld" transform="translate(260,518) rotate(14) scale(1.4)" stroke-width="0.9"/><use href="#hand" transform="translate(364,116) rotate(16) scale(1.5)" stroke-width="0.8"/><use href="#mail" transform="translate(339,261) rotate(-6) scale(1.6)" stroke-width="0.7"/><use href="#bag" transform="translate(170,-9) rotate(15) scale(1.4)" stroke-width="0.9"/><use href="#bag" transform="translate(170,511) rotate(15) scale(1.4)" stroke-width="0.9"/><use href="#star" transform="translate(415,481) rotate(-10) scale(1.4)" stroke-width="0.9"/><use href="#pen" transform="translate(373,8) rotate(-19) scale(1.5)" stroke-width="0.8"/><use href="#pen" transform="translate(373,528) rotate(-19) scale(1.5)" stroke-width="0.8"/><use href="#chart" transform="translate(478,114) rotate(-3) scale(1.7)" stroke-width="0.7"/><use href="#lens" transform="translate(476,245) rotate(16) scale(1.7)" stroke-width="0.7"/><use href="#bld" transform="translate(394,228) rotate(19) scale(1.5)" stroke-width="0.8"/><use href="#page" transform="translate(279,262) rotate(-19) scale(1.6)" stroke-width="0.7"/><use href="#lens" transform="translate(140,246) rotate(-3) scale(1.4)" stroke-width="0.9"/><use href="#idc" transform="translate(165,100) rotate(17) scale(1.6)" stroke-width="0.7"/><use href="#pen" transform="translate(67,405) rotate(-12) scale(1.4)" stroke-width="0.9"/><use href="#cv" transform="translate(380,64) rotate(-10) scale(1.5)" stroke-width="0.8"/><use href="#cap" transform="translate(385,421) rotate(-7) scale(1.7)" stroke-width="0.7"/><use href="#cal" transform="translate(-1,462) rotate(-10) scale(1.4)" stroke-width="0.9"/><use href="#cal" transform="translate(519,462) rotate(-10) scale(1.4)" stroke-width="0.9"/><use href="#bag" transform="translate(66,209) rotate(-19) scale(1.6)" stroke-width="0.7"/><use href="#tgt" transform="translate(7,127) rotate(-14) scale(1.4)" stroke-width="0.9"/><use href="#tgt" transform="translate(527,127) rotate(-14) scale(1.4)" stroke-width="0.9"/><use href="#mail" transform="translate(53,282) rotate(-17) scale(1.4)" stroke-width="0.9"/><use href="#chart" transform="translate(179,387) rotate(-17) scale(1.6)" stroke-width="0.7"/><use href="#star" transform="translate(418,158) rotate(-4) scale(1.5)" stroke-width="0.8"/><use href="#clip" transform="translate(188,190) rotate(-4) scale(1.5)" stroke-width="0.8"/><use href="#hand" transform="translate(368,476) rotate(13) scale(1.5)" stroke-width="0.8"/><use href="#cv" transform="translate(461,475) rotate(16) scale(1.5)" stroke-width="0.8"/><use href="#cap" transform="translate(106,476) rotate(-15) scale(1.4)" stroke-width="0.9"/><use href="#cal" transform="translate(73,347) rotate(10) scale(1.6)" stroke-width="0.7"/><use href="#chart" transform="translate(161,142) rotate(6) scale(1.5)" stroke-width="0.8"/><use href="#pen" transform="translate(249,217) rotate(-16) scale(1.5)" stroke-width="0.8"/><use href="#idc" transform="translate(466,174) rotate(17) scale(1.4)" stroke-width="0.9"/><use href="#bag" transform="translate(2,356) rotate(10) scale(1.5)" stroke-width="0.8"/><use href="#bag" transform="translate(522,356) rotate(10) scale(1.5)" stroke-width="0.8"/><use href="#lens" transform="translate(294,212) rotate(16) scale(1.4)" stroke-width="0.9"/><use href="#bld" transform="translate(429,61) rotate(18) scale(1.4)" stroke-width="0.9"/><use href="#hand" transform="translate(447,360) rotate(-7) scale(1.4)" stroke-width="0.9"/><use href="#star" transform="translate(343,310) rotate(-7) scale(1.5)" stroke-width="0.8"/><use href="#mail" transform="translate(62,445) rotate(-17) scale(1.5)" stroke-width="0.8"/><use href="#tgt" transform="translate(304,-3) rotate(3) scale(1.6)" stroke-width="0.7"/><use href="#tgt" transform="translate(304,517) rotate(3) scale(1.6)" stroke-width="0.7"/><use href="#page" transform="translate(230,434) rotate(16) scale(1.5)" stroke-width="0.8"/><use href="#clip" transform="translate(74,60) rotate(-10) scale(1.4)" stroke-width="0.9"/><use href="#cap" transform="translate(178,269) rotate(-17) scale(1.5)" stroke-width="0.8"/><use href="#tgt" transform="translate(319,145) rotate(-15) scale(1.4)" stroke-width="0.9"/><use href="#bag" transform="translate(339,32) rotate(-19) scale(1.4)" stroke-width="0.9"/><use href="#page" transform="translate(-13,-13) rotate(2) scale(1.7)" stroke-width="0.7"/><use href="#page" transform="translate(-13,507) rotate(2) scale(1.7)" stroke-width="0.7"/><use href="#page" transform="translate(507,-13) rotate(2) scale(1.7)" stroke-width="0.7"/><use href="#page" transform="translate(507,507) rotate(2) scale(1.7)" stroke-width="0.7"/><use href="#cal" transform="translate(215,78) rotate(4) scale(1.4)" stroke-width="0.9"/><use href="#idc" transform="translate(434,-0) rotate(7) scale(1.5)" stroke-width="0.8"/><use href="#idc" transform="translate(434,520) rotate(7) scale(1.5)" stroke-width="0.8"/><use href="#clip" transform="translate(155,458) rotate(-1) scale(1.4)" stroke-width="0.9"/><use href="#star" transform="translate(203,132) rotate(11) scale(1.6)" stroke-width="0.7"/><use href="#pen" transform="translate(243,359) rotate(-9) scale(1.4)" stroke-width="0.9"/><use href="#bld" transform="translate(28,405) rotate(-19) scale(1.4)" stroke-width="0.9"/><use href="#hand" transform="translate(2,88) rotate(-14) scale(1.4)" stroke-width="0.9"/><use href="#hand" transform="translate(522,88) rotate(-14) scale(1.4)" stroke-width="0.9"/><use href="#cv" transform="translate(95,171) rotate(-3) scale(1.6)" stroke-width="0.7"/><use href="#mail" transform="translate(127,65) rotate(14) scale(1.5)" stroke-width="0.8"/><use href="#lens" transform="translate(436,412) rotate(-13) scale(1.5)" stroke-width="0.8"/><use href="#chart" transform="translate(88,19) rotate(-19) scale(1.5)" stroke-width="0.8"/><use href="#chart" transform="translate(88,539) rotate(-19) scale(1.5)" stroke-width="0.8"/><use href="#mail" transform="translate(406,112) rotate(18) scale(1.4)" stroke-width="0.9"/><use href="#page" transform="translate(256,88) rotate(8) scale(1.6)" stroke-width="0.7"/><use href="#bag" transform="translate(370,366) rotate(2) scale(1.4)" stroke-width="0.9"/><use href="#cal" transform="translate(328,472) rotate(16) scale(1.4)" stroke-width="0.9"/><use href="#pen" transform="translate(431,263) rotate(-4) scale(1.6)" stroke-width="0.7"/><use href="#tgt" transform="translate(114,213) rotate(19) scale(1.4)" stroke-width="0.9"/><use href="#cap" transform="translate(472,69) rotate(-16) scale(1.4)" stroke-width="0.9"/><use href="#bld" transform="translate(46,91) rotate(-11) scale(1.4)" stroke-width="0.9"/><use href="#star" transform="translate(39,319) rotate(-16) scale(1.4)" stroke-width="0.9"/><use href="#lens" transform="translate(209,1) rotate(6) scale(1.4)" stroke-width="0.9"/><use href="#lens" transform="translate(209,521) rotate(6) scale(1.4)" stroke-width="0.9"/><use href="#chart" transform="translate(343,81) rotate(-15) scale(1.4)" stroke-width="0.9"/><use href="#clip" transform="translate(299,298) rotate(-11) scale(1.4)" stroke-width="0.9"/><use href="#cv" transform="translate(163,47) rotate(-1) scale(1.4)" stroke-width="0.9"/><circle cx="296" cy="436" r="1.8"/><circle cx="125" cy="145" r="1.3" fill="COL" stroke="none"/><path d="M129.2 114.8h5M131.7 112.3v5"/><circle cx="12" cy="435" r="1.8"/><circle cx="144" cy="482" r="1.3" fill="COL" stroke="none"/><path d="M141.6 356.7h5M144.1 354.2v5"/><circle cx="450" cy="437" r="1.8"/><circle cx="333" cy="508" r="1.3" fill="COL" stroke="none"/><path d="M97.1 86.1h5M99.6 83.6v5"/><circle cx="347" cy="348" r="1.8"/><circle cx="514" cy="274" r="1.3" fill="COL" stroke="none"/><path d="M221.1 201.5h5M223.6 199.v5"/><circle cx="33" cy="171" r="1.8"/><circle cx="58" cy="26" r="1.3" fill="COL" stroke="none"/><path d="M392.2 389.2h5M394.7 386.7v5"/><circle cx="129" cy="456" r="1.8"/><circle cx="36" cy="370" r="1.3" fill="COL" stroke="none"/><path d="M433.9 459.2h5M436.4 456.7v5"/><circle cx="171" cy="355" r="1.8"/><circle cx="99" cy="138" r="1.3" fill="COL" stroke="none"/><path d="M8.9 327.5h5M11.4 325.v5"/><circle cx="495" cy="188" r="1.8"/><circle cx="241" cy="321" r="1.3" fill="COL" stroke="none"/><path d="M241.4 458.1h5M243.9 455.6v5"/><circle cx="185" cy="427" r="1.8"/><circle cx="204" cy="285" r="1.3" fill="COL" stroke="none"/><path d="M259.4 185.6h5M261.9 183.1v5"/><circle cx="502" cy="400" r="1.8"/><circle cx="225" cy="406" r="1.3" fill="COL" stroke="none"/><path d="M446.5 25.2h5M449. 22.7v5"/><circle cx="139" cy="506" r="1.8"/><circle cx="308" cy="402" r="1.3" fill="COL" stroke="none"/><path d="M238.6 493.2h5M241.1 490.7v5"/><circle cx="494" cy="275" r="1.8"/><circle cx="292" cy="162" r="1.3" fill="COL" stroke="none"/><path d="M245.4 253.8h5M247.9 251.3v5"/><circle cx="354" cy="409" r="1.8"/><circle cx="282" cy="175" r="1.3" fill="COL" stroke="none"/><path d="M-6.1 390.5h5M-3.6 388.v5"/><path d="M513.9 390.5h5M516.4 388.v5"/><circle cx="268" cy="421" r="1.8"/><circle cx="174" cy="234" r="1.3" fill="COL" stroke="none"/><path d="M178.1 163.4h5M180.6 160.9v5"/><circle cx="444" cy="150" r="1.8"/><circle cx="413" cy="207" r="1.3" fill="COL" stroke="none"/><path d="M458.5 138.7h5M461. 136.2v5"/><circle cx="-3" cy="151" r="1.8"/><circle cx="517" cy="151" r="1.8"/><circle cx="337" cy="402" r="1.3" fill="COL" stroke="none"/><path d="M298.1 417.6h5M300.6 415.1v5"/><circle cx="104" cy="396" r="1.8"/><circle cx="498" cy="137" r="1.3" fill="COL" stroke="none"/><path d="M374.8 206.3h5M377.3 203.8v5"/><circle cx="397" cy="24" r="1.8"/><circle cx="384" cy="302" r="1.3" fill="COL" stroke="none"/><path d="M457.3 510.7h5M459.8 508.2v5"/><circle cx="24" cy="296" r="1.8"/><circle cx="153" cy="215" r="1.3" fill="COL" stroke="none"/><path d="M60.2 375.5h5M62.7 373.v5"/><circle cx="396" cy="369" r="1.8"/><circle cx="383" cy="165" r="1.3" fill="COL" stroke="none"/><path d="M65. 238.h5M67.5 235.5v5"/><circle cx="107" cy="368" r="1.8"/><circle cx="157" cy="321" r="1.3" fill="COL" stroke="none"/><path d="M72.5 93.h5M75. 90.5v5"/><circle cx="427" cy="96" r="1.8"/><circle cx="41" cy="247" r="1.3" fill="COL" stroke="none"/><path d="M341.7 378.9h5M344.2 376.4v5"/><circle cx="84" cy="384" r="1.8"/><circle cx="50" cy="47" r="1.3" fill="COL" stroke="none"/><path d="M184.6 301.8h5M187.1 299.3v5"/><circle cx="409" cy="454" r="1.8"/></g></svg>';
        const cvmPat = (c) => 'data:image/svg+xml;base64,' + btoa(CVM_PAT.replace(/COL/g, c));
        const CVM_CSS = `<style>
          /* Add your CV and the reading page: the same faint drawings as behind the chat, but about CVs and jobs */
          #overlay:has(.cvm-top)::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:url("${cvmPat('#EBECEF')}") 50% 84px/390px 390px;-webkit-mask:linear-gradient(transparent 62px,#000 96px);mask:linear-gradient(transparent 62px,#000 96px)}
          body.dark-mode #overlay:has(.cvm-top)::before{background-image:url("${cvmPat('#1E1E20')}")}
          @media (min-width:1100px){#overlay:has(.cvm-top)::before{-webkit-mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent),linear-gradient(transparent 60px,#000 130px);mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent),linear-gradient(transparent 60px,#000 130px);-webkit-mask-composite:source-in;mask-composite:intersect}}
          html body #overlay:has(.cvm-top) :is(.cvm-h,.cvm-h>*,.cvm):not(#_):not(#__){background-color:transparent!important;background-image:none!important}
          .cvm-note{padding:14px 0 6px!important;margin:0 0 12px!important;background:none!important;color:#4d5f76!important}.cvm-note.bad{color:#b3213f!important}body.dark-mode .cvm-note{color:#b9bec7!important}
          .cvm-top .pa-h2.pa-h2{font-size:19px!important;line-height:1.35!important;margin:0}.cvm-top .op-body,.cvm-top .op-sub,.cvm-top .say{font-size:13.5px!important;font-weight:400!important;line-height:1.5!important}.cvm-top .op-body{margin-top:4px;color:#4d5f76}body.dark-mode .cvm-top .op-body{color:#b9bec7}.cvm-top .op-btn{margin-top:20px}.cvm-top .op-sub{margin-top:12px}
          .cvm:has(.sH){display:flex;flex-direction:column;padding-bottom:64px!important}.sH{margin:auto;width:100%;max-width:360px;text-align:center}.sH .op-body{min-height:41px;text-wrap:balance}.sH .seat{margin-top:40px}.cvm-top.sH .op-sub{text-align:center;min-height:21px}.sH .who{height:168px;display:flex;justify-content:center;position:relative;z-index:1;margin-bottom:-6px;pointer-events:none}
          html body #overlay .sH .who .tus-i.tus-i{height:168px!important;width:auto!important;max-width:none!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;transform-origin:50% 92%;animation:cvmNod 1.900s ease-in-out infinite}@keyframes cvmNod{0%,100%{transform:rotate(-1.600deg)}50%{transform:rotate(1.600deg) translateY(2px)}}
          .cvm-top.sH .op-btn{margin-top:0}.cvm-rd{margin-top:22px}.cvm-rd svg{display:block;width:100%;max-width:min(300px,42vh);height:auto;margin:0 auto;overflow:visible}
          @media(min-width:1100px){.sH{max-width:400px}.sH .seat{margin-top:44px}.sH .who{height:226px;margin-bottom:-8px}html body #overlay .sH .who .tus-i.tus-i{height:226px!important}body #overlay .cvm-top.sH .op-btn:not(#_):not(#__):not(#___){width:100%!important}}
          @media(prefers-reduced-motion:reduce){.sH .who .tus-i{animation:none!important}}
          .cvm-h{position:relative;flex-shrink:0}.cvm-ic{position:absolute;z-index:42;right:16px;top:var(--ict,20px);display:flex;gap:13px;color:#1e90ff}.cvm-ic button{width:28px;height:40px;display:flex;align-items:center;justify-content:center;background:none;border:0;padding:0;color:inherit}body.dark-mode .cvm-ic{color:#fff}@media(min-width:1100px){.cvm-ic{color:#111;right:20px}}
          .cvm-why{display:flex;gap:8px;margin-top:8px;font-size:13.5px;line-height:1.5;color:#1f2937}.cvm-why svg{flex:none;color:#1e90ff;width:18px;height:18px;margin-top:1px}
          .cvm-act{display:flex;align-items:center;gap:8px;margin:12px -34px 0 0;min-height:38px}.cvm-act .d{margin:0 auto 0 0!important}.cvm-need{font-size:13px;color:#8a5a00;margin-top:8px}
          .cvm-tabs{display:flex;gap:8px;overflow-x:auto;padding:16px 0 4px;scrollbar-width:none}.cvm-rad{width:22px;height:22px;border-radius:50%;border:2px solid #c5cedd;flex:none}.cvm-rad.on{border:7px solid #1e90ff}
          .cvm-file{display:flex;align-items:center;gap:8px;font-size:13px;color:#1f2937;padding-top:6px;min-width:0}.cvm-file span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cvm-file button{color:#c42c4b;font-size:13px;flex:none;padding:6px}
          .cvm-note{background:#eaf4fe;color:#0f3c70;font-size:13.5px;line-height:1.5;padding:12px 14px;margin:14px 0 18px}.cvm-note.bad{background:#fdecef;color:#8f1d36}
          .cvm .op-prow b,.cvm .op-prow small{white-space:normal}.cvm .op-prow svg{color:#1e90ff;flex:none}.cvm .mb-4 .auth-intent-row{padding:6px 0 0}
          body.dark-mode .cvm-why,body.dark-mode .cvm-file{color:#e6e6e6}body.dark-mode .cvm-need{color:#f0c36b}
          .cvm-web{font-size:13px;color:#5b6b80;margin-top:8px}.cvm-only{font-size:13px;line-height:1.5;color:#5b6b80;margin:-6px auto 18px;text-wrap:balance}body.dark-mode :is(.cvm-web,.cvm-only){color:#a9afb8}
          .cvm-first{font-size:13px;line-height:1.45;color:#5b6b80;margin-bottom:5px}.cvm-first b{color:#1e90ff;font-weight:600;margin-right:3px}body.dark-mode .cvm-first{color:#a9afb8}body.dark-mode .cvm-first b{color:#fff}
          .cvm-pro{max-width:360px;margin:26px auto 8px;text-align:center}.cvm-pro h3{font:400 19px/1.35 Gendy,Montserrat,sans-serif;color:#0f172a;margin:12px 0 0}.cvm-pro ul{list-style:none;padding:0;margin:12px auto 20px;display:inline-block;text-align:left}.cvm-pro li{display:flex;gap:9px;font-size:14px;line-height:1.5;color:#334155;padding:4px 0}.cvm-pro li svg{flex:none;width:18px;height:18px;margin-top:2px;color:#1e90ff}.cvm-pro .op-sub{font-size:13px;margin-top:10px}
          html body #overlay .cvm-pro .who .tus-i.tus-i{display:block;height:132px!important;width:auto!important;max-width:none!important;margin:0 auto;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}
          body.dark-mode .cvm-pro h3{color:#fff}body.dark-mode .cvm-pro li{color:#d5d8dd}body.dark-mode .cvm-pro li svg{color:#fff}
          @media(min-width:1100px){body #overlay .cvm-pro .op-btn:not(#_):not(#__):not(#___){width:100%!important}}
          @media(prefers-reduced-motion:reduce){.cvm-ln{animation:none}}
          /* What people type: light and even in every box, never bold or pure black */
          html body #overlay .cvm :is(input:not([type=file]),textarea):not(#_):not(#__){font:400 15px/1.5 Inter,system-ui,sans-serif!important;color:#475467!important;-webkit-text-fill-color:#475467;padding:13px 15px!important;-webkit-font-smoothing:antialiased}
          html body.dark-mode #overlay .cvm :is(input:not([type=file]),textarea):not(#_):not(#__){color:#cfd3da!important;-webkit-text-fill-color:#cfd3da}
          html body #overlay .cvm :is(input,textarea):not(#_):not(#__)::placeholder{color:#a3adba!important;-webkit-text-fill-color:#a3adba;opacity:1}html body.dark-mode #overlay .cvm :is(input,textarea):not(#_):not(#__)::placeholder{color:#70757e!important;-webkit-text-fill-color:#70757e}
          .cvm-ic{transition:opacity .18s ease-out}@media(max-width:1099px){.cvm-h:has(>[data-hos-hidden="1"]) .cvm-ic{opacity:0;pointer-events:none}}
          /* Back and Continue float over the page: no bar behind them, and the page can be touched between them */
          html body .cvm~.op-foot.op-foot{background:none!important;pointer-events:none;transition:bottom .2s ease-out}.cvm~.op-foot .op-btn{pointer-events:auto}
          html body .cvm~.op-foot .op-btn.op-btn:not(#_):not(#__){box-shadow:0 4px 16px rgba(15,31,51,.12)!important;opacity:1}html body.dark-mode .cvm~.op-foot .op-btn.op-btn:not(#_):not(#__){box-shadow:0 4px 16px rgba(0,0,0,.4)!important}
        </style>`;
        let cvmView = 'start', cvmErr = {}, cvmMsg = '', cvmBad = '', cvmRun = 0, cvmTop = 0, cvmTab = 'all', cvmEditing = false, cvmJob = '', cvmDraft = null, cvmBusy = false;
        const CVM_STEPS = ['want', 'about', 'study', 'docs', 'auto'], CVM_NAMES = { want: 'What you want', about: 'About you', study: 'Studies and experience', docs: 'Your documents', auto: 'Auto apply' };
        const cvmP = () => careerStartProfile, cvmWait = (ms) => new Promise(r => setTimeout(r, ms));
        const cvmPro = () => PRO_ON && (!!(window.payState && window.payState.pro) || careerSubscriptionActive() || (typeof isCurrentUserAdmin === 'function' && isCurrentUserAdmin()));   // auto apply comes back with PRO_ON in study.js
        const cvmOn = () => !!(cvmP() && cvmP().autoApply && cvmPro());
        // Free: say what you want, see the 3 best matches. Pro: all matches, plus the steps auto apply needs
        const CVM_FREE_MATCHES = 3, cvmSteps = () => cvmPro() ? CVM_STEPS : ['want'];
        const cvmLoadPro = () => typeof payLoad === 'function' ? payLoad().catch(() => {}) : Promise.resolve();
        const cvmSave = () => { cvmP().updatedAt = Date.now(); saveCareerStartProfile(); };
        function cvmShow(v, top){ cvmView = v; if (currentOverlayKind !== 'careerStart') { openOverlay('careerStart'); return; } const sc = document.querySelector('#overlay .overflow-y-auto'), y = sc ? sc.scrollTop : 0, hid = top === false && cvmHeadHid(); rerenderCareerStart(); const s2 = document.querySelector('#overlay .overflow-y-auto'); if (hid) cvmHeadHide(); if (s2) s2.scrollTop = top === false ? y : 0; cvmFloat(); }
        // The header tucks away on the way down (core.js). Tapping an answer redraws the page, so it has to stay tucked away then too.
        const cvmHeadEl = () => document.querySelector('#overlay .cvm-h>.ov-sticky-head'), cvmHeadHid = () => { const h = cvmHeadEl(); return !!h && h.dataset.hosHidden === '1'; };
        function cvmHeadHide(){
          const h = cvmHeadEl(); if (!h || window.innerWidth >= 1100) return; const n = h.offsetHeight;
          h.dataset.hosH = n; h.dataset.hosHidden = '1'; h.style.marginTop = -n + 'px'; h.style.transform = 'translateY(-30%)'; h.style.opacity = '0'; h.style.pointerEvents = 'none';
        }
        // The keyboard slides over the page, so the floating buttons ride on top of it and the box being typed in stays above them.
        function cvmFloat(){
          const foot = document.querySelector('#overlay .cvm~.op-foot'); if (!foot || !foot.offsetParent) return;
          const vv = window.visualViewport, vk = navigator.virtualKeyboard; let k = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
          if (vk && vk.boundingRect) k = Math.max(k, Math.round(vk.boundingRect.height || 0));
          const up = k < 80 ? 0 : Math.max(0, Math.round(foot.offsetParent.getBoundingClientRect().bottom - (window.innerHeight - k)));
          foot.style.bottom = up + 'px'; foot.style.setProperty('padding-bottom', up ? '12px' : '', up ? 'important' : '');
          const f = document.activeElement, sc = document.querySelector('#overlay .cvm'); if (!up || !f || !sc || !sc.contains(f) || !/^(INPUT|TEXTAREA)$/.test(f.tagName)) return;
          const low = foot.offsetParent.getBoundingClientRect().bottom - up - foot.offsetHeight - 6, r = f.getBoundingClientRect(), over = Math.min(r.bottom - low, r.top - sc.getBoundingClientRect().top - 34);
          if (over > 0) { sc.style.paddingBottom = Math.max(parseFloat(sc.style.paddingBottom) || 0, up + 120) + 'px'; sc.scrollTop += over; }
        }
        (function(){
          const go = () => { if (document.querySelector('#overlay .cvm~.op-foot')) requestAnimationFrame(cvmFloat); };
          if (window.visualViewport) { visualViewport.addEventListener('resize', go); visualViewport.addEventListener('scroll', go); }
          if (navigator.virtualKeyboard && navigator.virtualKeyboard.addEventListener) navigator.virtualKeyboard.addEventListener('geometrychange', go);
          ['focusin', 'focusout'].forEach(n => document.addEventListener(n, () => [80, 230, 430, 730].forEach(t => setTimeout(go, t))));
        })();
        const CVM_IC = {
          again: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 4v4.500H15"/>', set: '<path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="2.600"/><circle cx="9" cy="16" r="2.600"/>',
          help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.600 9.700a2.500 2.500 0 1 1 3.600 2.300c-.8.400-1.200.9-1.200 1.700M12 16.700v.01"/>',
          eye: '<path d="M2.800 12S6 5.800 12 5.800 21.200 12 21.200 12 18 18.200 12 18.200 2.800 12 2.800 12z"/><circle cx="12" cy="12" r="2.800"/>', bin: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.300 10.800v5M13.700 10.800v5"/>',
          save: '<path d="m18 20-6-3.600L6 20V5.500A1.500 1.500 0 0 1 7.500 4h9A1.500 1.500 0 0 1 18 5.500z"/>', sent: '<path fill="currentColor" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round" d="M2.900 20.600V14.200L14.400 12 2.900 9.800V3.400L21.200 12z"/>' };
        const CVM_HELP = {
          start: ['How it works', 'Add your CV and say what you want. Festus shows you the 3 posts that fit you best, free.' + (PRO_ON ? ' With Stittch Pro he shows you all of them, says which one to go for first, and applies for you to posts that take applications inside Stittch.' : ' Then you apply yourself.')],
          want: ['What you want', 'Festus only looks at the kinds of posts you choose here.'], about: ['About you', 'These go on your applications so the poster can reach you. Only posters you apply to see them.'],
          study: ['Studies and experience', 'Posts on Stittch ask these same questions. Answer once and you will not type them again.'], docs: ['Your documents', 'If a post asks for something you have not added, Festus leaves it and tells you what is missing.'],
          auto: ['Auto apply', 'Festus only applies to posts that take applications inside Stittch. He never applies on other websites. You can follow each application under Applied, and turn this off or change it at any time from your matches.'] };
        function cvmHelp(k){ openAppAlertModal(CVM_HELP[k][1], CVM_HELP[k][0]); }
        function cvmIcons(){
          const on = currentOverlayKind === 'careerMatches';
          if (on) return [['Look again', 'again', "cvmFind()"], ['Your CV and answers', '', "cvmShow('hub')"], ...(PRO_ON ? [['Auto apply settings', 'set', cvmPro() ? "cvmGo('auto')" : 'cvmAutoToggle()']] : [])];
          if (cvmView === 'start') return [['How it works', 'help', "cvmHelp('start')"]];
          if (cvmView === 'read' || cvmView === 'find') return [];
          if (cvmView === 'check') return [['See the post', 'eye', `overlayReturnTo='careerStart';openJobOrClassroom('${cvmJob}')`]];
          if (cvmView === 'sent') return [['See what you have applied to', 'sent', "cvmTab='done';openOverlay('careerMatches')"]];
          if (cvmView === 'hub') return [['View my CV', '', 'careerViewResume()'], ['Delete my CV', 'bin', 'cvmDelete()']];
          return [['Why we ask', 'help', `cvmHelp('${cvmView}')`], ['View my CV', '', 'careerViewResume()']];
        }
        const cvmHead = (t) => `<div class="cvm-h">${overlayHeader(t || 'Match with CV', '20px', currentOverlayKind === 'careerMatches' ? 'closeOverlay()' : CVM_STEPS.includes(cvmView) && !cvmEditing ? 'closeOverlay()' : 'careerStartBack()', null, { center: true, hideOnScroll: true, deskCrumb: t ? [['Jobs', 'closeOverlay()'], ['Match with CV', 'careerStartBack()'], [t]] : [['Jobs', 'closeOverlay()'], ['Match with CV']] })}<div class="cvm-ic">${cvmIcons().filter(x => window.innerWidth < 1100 || x[2] !== 'careerViewResume()').map(x => `<button type="button" onclick="${x[2]}" aria-label="${x[0]}" title="${x[0]}">${x[1] ? careerIc(CVM_IC[x[1]], x[3]) : cvmDoc(24)}</button>`).join('')}</div></div>`;
        const cvmPage = (body, foot, t) => `${CVM_CSS}${cvmHead(t)}<div class="cvm flex-1 overflow-y-auto px-5 op-pg op-apply" style="padding-bottom:110px;">${body}</div>${foot ? `<div class="op-foot">${foot}</div>` : ''}`;
        const cvmBtn = (t, fn, sec, off) => `<button class="op-btn${sec ? ' sec' : ''}"${sec ? ' style="width:96px;flex-shrink:0;"' : ''} ${off ? 'disabled' : ''} onclick="${fn}">${t}</button>`;
        const cvmBar = (n, of, t) => { let s = ''; for (let i = 1; i <= of; i++) s += `<i${i <= n ? ' class="on"' : ''}></i>`; return `<div class="mr-step"><div><b>${t}</b><span>Step ${n} of ${of}</span></div><div class="seg">${s}</div></div>`; };
        const cvmLab = (t, opt) => `<label class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-1 block">${t}${opt ? ' (optional)' : ''}</label>`;
        const cvmE = (id) => cvmErr[id] ? `<div class="field-error">${escapeHtml(cvmErr[id])}</div>` : '';
        // Every answer lives in the profile: own fields by name, poster questions under cvmA
        const cvmGet = (id) => { const p = cvmP(); return id.startsWith('q.') ? (p.cvmA || {})[id.slice(2)] || '' : p[id] || ''; };
        function cvmPut(id, v){ const p = cvmP(); if (id.startsWith('q.')) { (p.cvmA = p.cvmA || {})[id.slice(2)] = v; } else p[id] = v; if (cvmErr[id]) { delete cvmErr[id]; } }
        function cvmChip(id, i){ const o = cvmOpts[id][i]; cvmPut(id, cvmGet(id) === o[0] ? '' : o[0]); cvmSave(); cvmShow(cvmView, false); }
        const cvmOpts = {};
        function cvmChips(label, id, opts, opt){ cvmOpts[id] = opts.map(o => Array.isArray(o) ? o : [o, o]); return `<div class="mb-4" data-f="${id}">${label ? cvmLab(label, opt) : ''}<div class="auth-intent-row">${cvmOpts[id].map((o, i) => `<button type="button" aria-pressed="${cvmGet(id) === o[0]}" onclick="cvmChip('${id}',${i})" class="filter-pill ${cvmGet(id) === o[0] ? 'on' : ''}"><span>${escapeHtml(o[1])}</span></button>`).join('')}</div>${cvmE(id)}</div>`; }
        const cvmIn = (label, id, ph, type, opt, hint) => `<div class="mb-4" data-f="${id}">${cvmLab(label, opt)}<input type="${type || 'text'}" autocomplete="off" value="${escapeHtml(cvmGet(id))}" oninput="cvmPut('${id}',this.value)" onchange="cvmSave()" placeholder="${escapeHtml(ph || '')}" class="w-full bg-gray-100 flow-outline rounded-2xl px-4 py-3 text-sm${cvmErr[id] ? ' field-invalid' : ''}" style="outline:none;">${cvmE(id)}${hint ? `<div class="pa-hint">${hint}</div>` : ''}</div>`;
        const cvmArea = (label, id, ph, hint, opt, rows) => `<div class="mb-4" data-f="${id}">${label ? cvmLab(label, opt) : ''}<textarea rows="${rows || 4}" oninput="cvmPut('${id}',this.value)" onchange="cvmSave()" placeholder="${escapeHtml(ph || '')}" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm" style="outline:none;resize:none;">${escapeHtml(cvmGet(id))}</textarea>${cvmE(id)}${hint ? `<div class="pa-hint">${hint}</div>` : ''}</div>`;

        // ---- Opening, going back ----
        const cvmHidden = () => { if (CAREER_MATCH_ENABLED) return false; pushInAppNotification('Not here now', 'Open any post in Jobs to apply yourself.'); return true; };   // an old notice can still lead here
        function openCareerStartForm(){
          if (cvmHidden()) return;
          const p = cvmP(); cvmErr = {}; cvmMsg = cvmBad = ''; cvmEditing = false;
          if (!(window.payState && window.payState.loaded)) cvmLoadPro().then(() => { if (currentOverlayKind === 'careerMatches') rerenderCareerMatches(true); else if (currentOverlayKind === 'careerStart' && cvmView === 'auto') cvmShow('auto', false); });
          if (p && p.cvmDone) { openCareerMatchesPage(); return; }
          cvmView = p && p.resumeFileName ? (cvmSteps().includes(p.cvmStep) ? p.cvmStep : 'want') : 'start'; openOverlay('careerStart');
        }
        function openCareerMatchesPage(){ if (cvmHidden()) return; if (!cvmP() || !cvmP().cvmDone) { openCareerStartForm(); return; } cvmTop = 0; openOverlay('careerMatches'); }
        function careerStartBack(fromPopState){
          cvmRun++; cvmErr = {}; cvmMsg = cvmBad = '';
          if (cvmView === 'read') { cvmShow(cvmP() ? 'want' : 'start'); return; }
          if (cvmView === 'check' || cvmView === 'sent' || cvmView === 'hub') { openOverlay('careerMatches'); return; }
          if (cvmEditing) { cvmShow('hub'); return; }
          if (cvmView === 'find') { if (cvmP() && cvmP().cvmDone) openOverlay('careerMatches'); else cvmShow('auto'); return; }
          const i = CVM_STEPS.indexOf(cvmView);
          if (i > 0) { cvmShow(CVM_STEPS[i - 1]); return; }
          closeOverlay(fromPopState);
        }

        // ---- 1. Add the CV ----
        const cvmFileIn = '<input id="cvm-in" type="file" accept=".pdf,.docx" class="hidden" onchange="cvmPick(event)">';
        // state: '' (add), read, find
        function cvmTopHTML(state){
          const T = { '': ['Let your CV find the job', cvmPro() ? 'Festus reads it, finds what fits you and can apply for you to posts that take applications in Stittch.' : 'Festus reads it and shows you the ' + CVM_FREE_MATCHES + ' posts that fit you best.'], read: ['Reading your CV', 'This takes a few seconds.'], find: ['Finding what fits you', 'Checking every open post against your CV.'] }[state];
          const btn = state ? '' : `<button class="op-btn" onclick="document.getElementById('cvm-in').click()">Add your CV</button>`, small = state ? '<div class="op-sub"></div>' : '<div class="op-sub">PDF or Word. You can delete it any time.</div>';
          const h = `<h2 class="pa-h2">${T[0]}</h2><div class="op-body">${T[1]}</div>`;
          if (state) { setTimeout(cvmReadGo, 0); return `<div class="cvm-top sH" role="status">${h}<div class="cvm-rd">${cvmReadSVG(state)}</div></div>`; }
          return `<div class="cvm-top sH">${h}<div class="seat"><div class="who">${TUS.img('sit')}</div>${btn}</div>${small}</div>`;
        }
        // Reading: Festus sits with his headphones on and holds the CV up like a newspaper. (The numbers follow his 3D picture 'sit' in festus-art.js.) His eyes follow each line as it fills in,
        // every part gets a tick when it is done, and his feet tap along. Everything is in the size of his own drawing (495 x 640).
        function cvmReadSVG(state){
          // The sheet he holds: a standard one-page CV (his own, Mister Festus), or the list of open posts
          const cv = state === 'read', nm = cv ? 'Mister Festus' : 'Open posts', pic = (/src="([^"]+)"/.exec(TUS.img('wave')) || [])[1];
          const H = cv ? [['Education', 'Bachelor’s degree', '2026 to 2030', 'University, Ghana. First year'], ['Experience', 'Intern, customer desk', '2025', 'Kept records and wrote the weekly report'], ['Skills', 'Excel, writing and research', '', 'Teamwork, presenting, English and Twi']]
            : [['Jobs', 'Customer service assistant', 'Full time', 'Open to graduates. Apply on Stittch'], ['Internships', 'Finance intern', '3 months', 'Open to students in any year'], ['Scholarships', 'Undergraduate award', 'Fees and books', 'Open to students in need of support']];
          const W = cv ? [[106, 145], [128, 215], [156, 204]] : [[161, 200], [96, 163], [129, 200]];
          const src = (/src="([^"]+)"/.exec(TUS.img('sit')) || [])[1], im = `<image href="${src}" width="495" height="640"/>`;
          const eye = (x) => `<g><circle cx="${x}" cy="129" r="80" fill="url(#rdE)"/><g class="pu"><circle cx="${x}" cy="129" r="33.500" fill="url(#rdP)"/><circle cx="${x - 12}" cy="117" r="10.500" fill="#fff"/><circle cx="${x + 12}" cy="143" r="4.500" fill="#fff" opacity=".6"/></g><g class="lid" opacity="0"><circle cx="${x}" cy="129" r="80.500" fill="url(#rdL)"/><path d="M${x - 40} 144q40 -40 80 0" fill="none" stroke="#0a3f96" stroke-width="9" stroke-linecap="round"/></g></g>`;
          const F = 'font-family="Montserrat,Inter,sans-serif"';
          const part = (t, k) => { const y = 325 + k * 62; return W[k].map((w, i) => `<rect class="ln" data-w="${w}" data-i="${k * 2 + i}" x="${i ? 116.5 : 105}" y="${y + 10.5 + i * 18}" width="0" height="14.500" rx="3" fill="#cfe6ff"/>`).join('') +
            `<text x="107" y="${y}" ${F} font-size="12.800" font-weight="700" letter-spacing=".4" fill="#1668c7">${t[0]}</text><path d="M107 ${y + 5.5}H387" stroke="#c9d3e0" stroke-width="1.200"/>` +
            `<text x="107" y="${y + 21.5}" ${F} font-size="11" font-weight="600" fill="#1b2738">${t[1]}</text><text x="387" y="${y + 21.5}" text-anchor="end" ${F} font-size="9.800" fill="#66758a">${t[2]}</text>` +
            `<circle cx="111" cy="${y + 35.5}" r="1.900" fill="#44546a"/><text x="119" y="${y + 39.5}" ${F} font-size="10.200" fill="#44546a">${t[3]}</text>` +
            `<g class="tk" data-x="377" data-y="${y - 6}" transform="translate(377 ${y - 6}) scale(0)"><circle r="10.500" fill="#1f8fff"/><path d="M-5 .3l3.400 3.700L5.300 -3.700" fill="none" stroke="#fff" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round"/></g>`; };
          const top = `<text x="107" y="259" ${F} font-size="19" font-weight="700" fill="#101c2e">${escapeHtml(nm)}</text>` +
            (cv ? `<text x="107" y="277" ${F} font-size="9.800" fill="#55647a">Accra, Ghana   |   024 000 0000</text><text x="107" y="292" ${F} font-size="9.800" fill="#55647a">name@email.com</text>` : `<text x="107" y="277" ${F} font-size="9.800" fill="#55647a">New on Stittch</text><text x="107" y="292" ${F} font-size="9.800" fill="#55647a">Jobs, internships and scholarships</text>`) +
            (cv ? `<clipPath id="rdPh"><rect x="341" y="240" width="46" height="54" rx="3"/></clipPath><g clip-path="url(#rdPh)"><rect x="341" y="240" width="46" height="54" fill="#dbe4ef"/><image href="${pic}" x="311.500" y="235" width="82" height="96.800"/></g>` : '');
          const hand = (x, s) => `<g transform="translate(${x} 402) scale(${s} 1)"><path d="M-18 -25C2 -34 33 -27 34 -13C34 -6 29 -3 23 -2C32 0 35 6 33 13C31 26 4 31 -18 24C-34 18 -35 -17 -18 -25Z" fill="url(#rdH)"/><path d="M-12 -15Q3 -21 17 -16" fill="none" stroke="#8fcaff" stroke-width="6" stroke-linecap="round" opacity=".75"/></g>`;
          const foot = (x, c) => `<g class="ft" data-x="${x}"><g clip-path="url(#${c})">${im}</g></g>`;
          return `<svg id="cvm-rd" viewBox="-30 -8 555 652" aria-hidden="true"><defs>
            <radialGradient id="rdE" cx=".5" cy=".46" r=".52"><stop offset=".74" stop-color="#fff"/><stop offset="1" stop-color="#d8e8fb"/></radialGradient><radialGradient id="rdP" cx=".6" cy=".62" r=".6"><stop stop-color="#3b4a9c"/><stop offset="1" stop-color="#141a42"/></radialGradient>
            <radialGradient id="rdL" cx=".42" cy=".3" r=".78"><stop stop-color="#4fa6ff"/><stop offset=".45" stop-color="#3490ff"/><stop offset=".85" stop-color="#247bf6"/><stop offset="1" stop-color="#1c6ae6"/></radialGradient><linearGradient id="rdH" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#58a9ff"/><stop offset=".5" stop-color="#338dff"/><stop offset="1" stop-color="#1f70f0"/></linearGradient>
            <clipPath id="rdF1"><ellipse cx="106" cy="569" rx="78" ry="70"/></clipPath><clipPath id="rdF2"><ellipse cx="389" cy="569" rx="78" ry="70"/></clipPath>
            <linearGradient id="rdW" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fdfdfe"/><stop offset="1" stop-color="#eef2f7"/></linearGradient>
            <filter id="rdS" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#0a3f96" flood-opacity=".22"/></filter></defs>
            ${im}${eye(167.5)}${eye(327)}
            <g class="pg">
              <rect x="78" y="228" width="338" height="330" rx="2.500" fill="url(#rdW)" filter="url(#rdS)"/><rect x="78.500" y="228.500" width="337" height="329" rx="2" fill="none" stroke="#dfe6ef"/>${top}${H.map(part).join('')}${hand(68, 1)}${hand(426, -1)}</g>
            ${foot(106, 'rdF1')}${foot(389, 'rdF2')}</svg>`;
        }
        function cvmReadGo(){
          const v = document.getElementById('cvm-rd'); if (!v || v.__on) return; v.__on = 1;
          const all = (q) => [...v.querySelectorAll(q)], ln = all('.ln').map(e => ({ e, i: +e.dataset.i, w: +e.dataset.w })), tk = all('.tk'), pu = all('.pu'), lid = all('.lid'), ft = all('.ft'), pg = v.querySelector('.pg');
          const still = matchMedia('(prefers-reduced-motion: reduce)').matches, LINE = 370, READ = LINE * 6, JOY = 620, REST = 260, LOOP = READ + JOY + REST, t0 = performance.now();
          const ease = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, pop = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
          let ex = 0, ey = 26, last = t0;
          (function go(now){
            if (!v.isConnected) return;
            const all_ = Math.max(0, now - t0), t = still ? READ * .55 : all_ % LOOP, n = Math.min(5, Math.floor(t / LINE)), f = Math.min(1, (t - n * LINE) / LINE), run = ease(Math.min(1, f / .86)), joy = t > READ && t < READ + JOY, k = Math.min(1, (now - last) / 70); last = now;
            ln.forEach(o => o.e.setAttribute('width', t >= READ ? (t > READ + JOY ? o.w * (1 - ease((t - READ - JOY) / REST)) : o.w) : o.i < n ? o.w : o.i > n ? 0 : o.w * run));
            tk.forEach((g, i) => { const s = t > READ + JOY ? 1 - ease((t - READ - JOY) / REST) : pop((t - (i * 2 + 2) * LINE + 60) / 260); g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${Math.max(0, s).toFixed(3)})`); });
            // eyes: along the line, then back to the start of the next one
            const w = ln[n].w, tx = t >= READ ? 0 : -30 + (w * run) / 268 * 58, ty = t >= READ ? 14 : 24 + n * 3.4;
            ex += (tx - ex) * (still ? 1 : k); ey += (ty - ey) * (still ? 1 : k);
            pu.forEach(p => p.setAttribute('transform', `translate(${ex.toFixed(1)} ${ey.toFixed(1)})`));
            const blink = !still && t < READ && (all_ % 1900) > 1790; lid.forEach(l => l.setAttribute('opacity', joy && !still || blink ? 1 : 0));
            const j = joy ? (t - READ) / JOY : 0, up = Math.abs(Math.sin(j * Math.PI * 2)) * (joy ? 13 : 0);
            if (!still) {
              v.style.transform = `translateY(${(-up).toFixed(1)}px)`;
              pg.setAttribute('transform', `rotate(${(Math.sin(all_ / 620) * .9).toFixed(2)} 247 400) translate(0 ${(Math.sin(all_ / 310) * 2).toFixed(1)})`);
              ft.forEach((g, i) => g.setAttribute('transform', `rotate(${(Math.sin(all_ / 155 + i * Math.PI) * 4).toFixed(2)} ${g.dataset.x} 612)`));
              requestAnimationFrame(go);
            }
          })(t0 + 1);
        }
        function cvmStartHTML(){ return cvmPage(`${cvmTopHTML('')}${cvmBad ? `<div class="cvm-note bad" role="alert">${cvmBad}</div>` : ''}${cvmFileIn}`); }
        async function cvmPick(event){
          const file = event.target.files && event.target.files[0]; if (!file) return;
          if (!validateOrRejectFile(event.target, file, 'resume')) return;
          event.target.value = ''; const run = ++cvmRun, was = cvmView; cvmBad = ''; cvmShow('read');
          const [text, url] = await Promise.all([extractCareerStartResumeText(file), fileToDataUrl(file).catch(() => ''), cvmWait(2700), cvmLoadPro()]);
          if (run !== cvmRun || currentOverlayKind !== 'careerStart') return;
          if (String(text || '').replace(/\s+/g, '').length < 40) { cvmBad = 'We could not read any words in that file. If it is a photo or a scan, save your CV from Word as a PDF and try again.'; cvmShow(was); return; }
          resetCareerStartDraft(); const d = careerStartDraft;
          const p = careerStartProfile = Object.assign({ interests: [], cvmA: {}, fullName: d.fullName, email: d.email, country: 'Ghana', contactMethod: 'app', autoApply: cvmPro() }, cvmP(), { resumeFileName: file.name, resumeText: text, resumeDataUrl: url });
          // Fill in what the CV already says
          const mail = /[\w.+-]+@[\w-]+\.[\w.]+/.exec(text), tel = /(\+\d{3}[\s\d-]{8,13}\d|\b0\d{2}[\s-]?\d{3}[\s-]?\d{4})/.exec(text); p.cvmFilled = false;
          if (mail && !p.email) { p.email = mail[0]; p.cvmFilled = true; }
          if (tel && !p.phone) { p.phone = tel[0].trim().replace(/^0/, '+233 '); p.cvmFilled = true; }
          cvmSave(); careerBotEnsure(); careerBotPrefs(); if (![75, 0].includes(p.botPrefs.minScore)) p.botPrefs.minScore = 75; if (![3, 5, 10].includes(p.botPrefs.dailyLimit)) p.botPrefs.dailyLimit = 5;
          cvKeep(file).then(cvSend);
          if (cvmEditing) { cvmFind(); return; }
          cvmStep('want');
        }
        function cvmStep(v){ cvmP().cvmStep = v; cvmSave(); cvmErr = {}; cvmShow(v); }

        // ---- 2. The five steps ----
        const CVM_TYPE = { jobs: 'Job', internships: 'Internship', scholarships: 'Scholarship', volunteering: 'Other' };
        function cvmType(id){ const a = cvmP().interests, i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); delete cvmErr.interests; cvmSave(); cvmShow('want', false); }
        function cvmWantHTML(){
          const p = cvmP();
          return `<div class="mb-4" data-f="interests">${cvmLab('Show me')}<div class="auth-intent-row">${careerInterestOptions.filter(o => CVM_TYPE[o.id]).map(o => `<button type="button" aria-pressed="${p.interests.includes(o.id)}" onclick="cvmType('${o.id}')" class="filter-pill ${p.interests.includes(o.id) ? 'on' : ''}"><span>${o.label}</span></button>`).join('')}</div>${cvmE('interests')}</div>
            ${cvmChips('Your level', 'experienceLevel', [['entry', 'Student or starting out'], ['mid', 'Some experience'], ['senior', 'Senior']])}${cvmChips('Where can you work?', 'workStyle', [['any', 'Anywhere'], ['remote', 'Remote'], ['hybrid', 'Hybrid'], ['onsite', 'On-site']])}${cvmIn('Field or role', 'jobTitle', 'e.g. Data, nursing, teaching', '', true)}`;
        }
        function cvmAboutHTML(){
          return `<div class="cvm-note">${cvmP().cvmFilled ? 'We filled in what your CV says. ' : ''}Posters need these, so Festus puts them on every application.</div>
            ${cvmIn('Full name', 'fullName', 'e.g. Ama Konadu')}${cvmIn('Email', 'email', 'e.g. you@email.com', 'email')}${cvmIn('Phone', 'phone', 'e.g. +233 24 123 4567', 'tel')}
            <div class="mb-4" data-f="dob">${cvmLab('Date of birth')}<input type="text" inputmode="numeric" maxlength="10" value="${escapeHtml(cvmGet('dob'))}" oninput="this.value=formatTypedDateDigits(this.value);cvmPut('dob',this.value)" onchange="cvmSave()" placeholder="DD/MM/YYYY" class="w-full bg-gray-100 flow-outline rounded-2xl px-4 py-3 text-sm" style="outline:none;">${cvmE('dob')}</div>
            ${cvmChips('Gender', 'gender', careerGenders.map(g => [g.id, g.label]))}${cvmIn('City', 'city', 'e.g. Kumasi')}${cvmIn('Country', 'country', 'e.g. Ghana')}`;
        }
        // The questions each kind of post asks when you apply by hand, asked once here
        function cvmQs(){
          const seen = {}, out = [], types = cvmP().interests.map(i => CVM_TYPE[i]).filter(Boolean), both = types.includes('Internship') && types.includes('Scholarship');
          types.sort((a, b) => ['Internship', 'Scholarship', 'Job', 'Other'].indexOf(a) - ['Internship', 'Scholarship', 'Job', 'Other'].indexOf(b)).forEach(t => (OPP_APPLY_QS[t] || { fields: [] }).fields.forEach(f => { if (seen[f.id] || f.id === 'fit' || f.id === 'why' || (both && f.id === 'cgpa')) return; seen[f.id] = 1; out.push(f); }));
          return out;
        }
        function cvmStudyHTML(){
          const q = cvmQs(), one = f => f.kind === 'chips' ? cvmChips(f.label, 'q.' + f.id, f.options, f.opt) : f.kind === 'area' ? cvmArea(f.label, 'q.' + f.id, f.ph, f.hint, f.opt, f.rows) : cvmIn(f.label.replace('for this internship', ''), 'q.' + f.id, f.ph, '', f.opt);
          return `<div class="cvm-note">Posts ask these every time. Answer once and Festus fills them in for you.</div>${q.filter(f => f.kind !== 'area').map(one).join('')}
            ${cvmArea('Something you have done that you are proud of', 'q.proud', 'I ran the sales for my hall snack shop in Excel for a year...', 'Festus uses this to say why you fit each post.')}${q.filter(f => f.kind === 'area').map(one).join('')}`;
        }
        function cvmAsk(slot){ return allExploreCards().filter(j => j.type !== 'Course' && (j.requiredDocs || []).some(id => id === slot || (slot === 'openLetter' && /Letter$/.test(id) && !/^custom/.test(id)) || (String(id).startsWith('custom:') && new RegExp({ reference: 'recommend|refer', certificate: 'certificat', degree: 'degree|diploma', writingSample: 'sample', license: 'licen' }[slot] || '$^', 'i').test(id)))).length; }
        const CVM_DOC_HINT = { openLetter: 'A general letter you have already written', transcript: 'Your results so far', portfolio: 'Work you want to show', idDocument: 'Only sent when a post requires it', degree: 'If you have finished', writingSample: 'An essay or report', certificate: 'Sent with every application', reference: 'From a lecturer or employer', license: 'If your work needs one', otherDocument: 'Anything else that helps you' };
        function cvmDocsHTML(){
          const row = s => { const l = careerBotDocList(s.id), n = cvmAsk(s.id), busy = careerBotDocBusy === s.id; return `<div class="op-prow" data-doc="${s.id}" style="align-items:flex-start;"><span class="tx"><b>${s.label}</b><small>${busy ? 'Saving...' : n ? `${n} open post${n > 1 ? 's ask' : ' asks'} for this` : CVM_DOC_HINT[s.id]}</small>${l.map((d, i) => `<span class="cvm-file">${cvmTick}<span>${escapeHtml(d.fileName)}</span><button onclick="cvmDocDel('${s.id}',${i})">Remove</button></span>`).join('')}</span>
            <input type="file" multiple id="cvm-d-${s.id}" accept="${s.id === 'idDocument' ? '.pdf,.jpg,.jpeg,.png' : '.pdf,.doc,.docx'}" class="hidden" onchange="cvmDocAdd(event,'${s.id}')">${busy || l.length >= CAREER_BOT_MAX_FILES ? '' : `<button class="filter-pill" onclick="document.getElementById('cvm-d-${s.id}').click()">${l.length ? 'Add more' : 'Add'}</button>`}</div>`; };
          const all = CAREER_BOT_DOC_SLOTS.slice().sort((a, b) => (cvmAsk(b.id) - cvmAsk(a.id)));
          return `<div class="cvm-note">Your CV and certificates go with every application. The rest is sent only when a post asks for it.</div><div class="op-prow"><span class="tx"><b>CV</b><small>Sent with every application</small><span class="cvm-file">${cvmTick}<span>${escapeHtml(cvmP().resumeFileName)}</span></span></span></div>${all.map(row).join('')}`;
        }
        async function cvmDocAdd(ev, id){ const pr = handleCareerBotDoc(ev, id); setTimeout(() => cvmView === 'docs' && currentOverlayKind === 'careerStart' && cvmShow('docs', false), 0); await pr; if (currentOverlayKind === 'careerStart' && cvmView === 'docs') cvmShow('docs', false); else if (currentOverlayKind === 'careerMatches') { rerenderCareerMatches(true); } }
        function cvmDocDel(id, i){ removeCareerBotDoc(id, i); cvmShow('docs', false); }
        const cvmPref = (k) => careerBotPrefs()[k];
        // The plans page, coming back to the matches afterwards
        function cvmPlans(){ openPayments('buy'); if (cvmP() && cvmP().cvmDone) overlayReturnTo = 'careerMatches'; }
        const cvmDaysLeft = (j) => { const d = Date.parse(j.deadlineDate); return isNaN(d) ? null : Math.max(0, Math.ceil((d - Date.now()) / 864e5)); };
        // Pro: the one to go for first. How well it fits counts most, then how soon it closes. Nothing that is already sent, and nothing weak.
        function cvmFirst(ms){
          let best = null, top = 0;
          ms.forEach(m => { if (isJobApplied(m.job) || m.score < 60) return; const d = cvmDaysLeft(m.job), v = m.score + (d === null ? 0 : d <= 3 ? 12 : d <= 7 ? 8 : d <= 14 ? 4 : 0); if (v > top) { top = v; best = m; } });
          return best;
        }
        function cvmFirstWhy(m, ms){
          const d = cvmDaysLeft(m.job), most = ms.every(x => x === m || isJobApplied(x.job) || x.score <= m.score), soon = d === null || d > 14 ? '' : d === 0 ? 'closes today' : 'closes in ' + d + (d === 1 ? ' day' : ' days');
          return (most ? 'It fits you best' + (soon ? ' and ' + soon : '') : 'It fits you well' + (soon ? ' and ' + soon : '')) + '.';
        }
        // Auto apply only sends applications inside Stittch. A post that opens another website is always applied to by the person, there.
        const cvmHere = (j) => !(j.applyMethod === 'website' && j.website);
        // Free: what Pro adds, under the free matches
        function cvmProHTML(more, n){
          const here = cvmMs().filter(m => cvmHere(m.job) && !isJobApplied(m.job)).length;
          const li = (t) => `<li>${cvmTick}<span>${t}</span></li>`;
          return `<div class="cvm-pro"><div class="who">${TUS.img('front')}</div><h3>Let me do the rest</h3>
            <ul>${li(more > 0 ? `See the other ${more} ${more === 1 ? 'post that fits' : 'posts that fit'} you` : 'See every new post that fits you')}${li(n > 1 || more > 0 ? 'I tell you which one to go for first, and why' : 'I tell you which one to go for first')}${li('I apply for you to posts that take applications in Stittch')}</ul>
            <div class="cvm-only">${here ? `${here === 1 ? '1 of your matches takes' : here + ' of your matches take'} applications in Stittch right now. For the others you apply on their website.` : 'Right now all your matches take applications on their own websites, so you apply to those yourself. I can apply for you when a business posts in Stittch directly.'}</div>
            <button type="button" class="op-btn" onclick="cvmPlans()">Upgrade to Pro</button><div class="op-sub">From GH₵${PRO_PLANS.weekly.price} a week. Applying yourself stays free.</div></div>`;
        }
        function cvmPrefSet(k, v){ careerBotPrefs(); cvmP().botPrefs[k] = v; cvmSave(); cvmShow(cvmView, false); }
        function cvmAutoToggle(){
          if (!cvmPro()) { openAppConfirmModal('Get auto apply with Stittch Pro?', 'Festus shows you every post that fits, tells you which one to go for first, and applies for you. Auto apply is only for posts that take applications inside Stittch, not other websites. Your ' + CVM_FREE_MATCHES + ' best matches and applying yourself stay free.', 'See plans', cvmPlans); return; }
          const p = cvmP();
          if (!p.autoApply && (Object.keys(cvmCheck('about')).length || Object.keys(cvmCheck('study')).length)) {   // new to Pro: it needs these first
            p.autoApply = true; cvmEditing = false; if (cvmView !== 'auto' || currentOverlayKind === 'careerMatches') { p.cvmDone = false; cvmStep('about'); return; }
            cvmSave(); cvmShow('auto', false); return;
          }
          p.autoApply = !p.autoApply; cvmSave(); if (currentOverlayKind === 'careerMatches') { rerenderCareerMatches(true); if (p.autoApply && cvmPref('mode') === 'auto') cvmAutoRun(); } else cvmShow(cvmView, false);
        }
        const cvmPills = (label, k, opts) => `<div class="mb-4">${cvmLab(label)}<div class="auth-intent-row">${opts.map(o => `<button type="button" aria-pressed="${cvmPref(k) === o[0]}" onclick="cvmPrefSet('${k}',${typeof o[0] === 'number' ? o[0] : `'${o[0]}'`})" class="filter-pill ${cvmPref(k) === o[0] ? 'on' : ''}"><span>${o[1]}</span></button>`).join('')}</div></div>`;
        function cvmAutoHTML(){
          const on = cvmOn(), m = cvmPref('mode'), rad = (v, b, s) => `<button type="button" role="radio" aria-checked="${m === v}" class="op-prow" onclick="cvmPrefSet('mode','${v}')"><span class="tx"><b>${b}</b><small>${s}</small></span><span class="cvm-rad${m === v ? ' on' : ''}"></span></button>`;
          return `<div class="op-prow" style="padding-top:18px"><span class="tx"><b>Let Festus apply for me</b><small>${on ? 'On. You can turn it off any time.' : cvmPro() ? 'Off. You will see your matches and apply yourself.' : 'Part of Stittch Pro. Your ' + CVM_FREE_MATCHES + ' best matches and applying yourself are free.'}</small></span>${careerSwitchHTML(on, 'cvmAutoToggle()')}</div>
            <div class="cvm-note">Festus only applies to posts that take applications inside Stittch, and you can follow each one under Applied. If a post opens another website, you apply there yourself.</div>
            ${on ? `<div role="radiogroup" aria-label="How it applies">${rad('review', 'I approve each one', 'It gets the application ready. Nothing is sent until you say so.')}${rad('auto', 'Apply on its own', 'It sends when a post meets your choices below, then tells you.')}</div><div style="height:18px"></div>
              ${m === 'auto' ? cvmPills('Which matches?', 'minScore', [[75, 'Strong fits only'], [0, 'Every match']]) + cvmPills('Most in one day', 'dailyLimit', [[3, '3'], [5, '5'], [10, '10']]) : ''}
              ${cvmPills('How should it sound?', 'tone', [['professional', 'Professional'], ['friendly', 'Friendly'], ['concise', 'Short and direct']])}
              <div class="mb-4">${cvmLab('Anything it should know or avoid?', true)}<textarea rows="3" maxlength="600" oninput="setCareerBotPrefNotes(this.value)" placeholder="e.g. Only posts in Kumasi or remote. I am free after exams in May." class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm" style="outline:none;resize:none;">${escapeHtml(cvmPref('notes'))}</textarea></div>` : ''}`;
        }
        function cvmCheck(v){
          const p = cvmP(), e = {}, need = (id, m) => { if (!String(cvmGet(id)).trim()) e[id] = m || 'Please fill this in.'; };
          if (v === 'want') { if (!p.interests.length) e.interests = 'Choose at least one.'; need('experienceLevel', 'Choose one.'); need('workStyle', 'Choose one.'); }
          if (v === 'about') {
            need('fullName'); if (!isValidEmail(String(p.email || '').trim())) e.email = 'Enter a valid email address.';
            const t = normalizeIntlPhone(p.phone); if (t.ok) p.phone = t.display; else e.phone = t.error;
            const d = parseTypedDateDDMMYYYY(p.dob || '', { allowFuture: false }); if (d.iso) p.dobIso = d.iso; else e.dob = d.error || 'Please enter your date of birth as DD/MM/YYYY.';
            need('gender', 'Choose one.'); need('city'); need('country'); if (!e.city && !e.country) careerBotEnsure().botContact = { phone: p.phone, location: careerJoinLocation(p.city, p.country) };
          }
          if (v === 'study') { cvmQs().concat([{ id: 'proud', kind: 'area' }]).forEach(f => { const x = String(cvmGet('q.' + f.id)).trim(); if (!f.opt && !x) e['q.' + f.id] = f.kind === 'chips' ? 'Choose one.' : 'Please fill this in.'; else if (f.kind === 'area' && x && x.length < 20) e['q.' + f.id] = 'Please write a little more.'; }); }
          return e;
        }
        function cvmNext(){
          cvmErr = cvmCheck(cvmView);
          if (Object.keys(cvmErr).length) { cvmShow(cvmView, false); const el = document.querySelector(`#overlay [data-f="${Object.keys(cvmErr)[0]}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
          cvmSave(); if (cvmEditing) { cvmFind(); return; }
          const st = cvmSteps(), i = st.indexOf(cvmView); if (i < st.length - 1) cvmStep(st[i + 1]); else cvmFind();
        }
        function cvmStepHTML(){
          const i = CVM_STEPS.indexOf(cvmView), body = { want: cvmWantHTML, about: cvmAboutHTML, study: cvmStudyHTML, docs: cvmDocsHTML, auto: cvmAutoHTML }[cvmView]();
          return cvmEditing ? cvmPage(body, cvmBtn('Save', 'cvmNext()'), CVM_NAMES[cvmView]) : cvmPage((cvmSteps().length > 1 ? cvmBar(i + 1, 5, CVM_NAMES[cvmView]) : '<div style="height:18px"></div>') + body, (i ? cvmBtn('Back', 'careerStartBack()', 1) : '') + cvmBtn(i === cvmSteps().length - 1 ? 'Find my matches' : 'Continue', 'cvmNext()'));
        }

        // ---- 3. Matching ----
        async function cvmFind(){
          const run = ++cvmRun, p = cvmP(); cvmShow('find');
          const [res] = await Promise.all([computeCareerMatches(p), cvmWait(2700)]);
          if (run !== cvmRun || currentOverlayKind !== 'careerStart') return;
          p.matches = res.matches.map(m => ({ id: m.job.id, score: m.score, reason: m.reason })); p.matchesUpdatedAt = Date.now(); p.cvmDone = true; cvmSave();
          cvmTab = 'all'; cvmTop = 0; cvmEditing = false; cvmMsg = ''; openOverlay('careerMatches');
          if (cvmOn() && cvmPref('mode') === 'auto') cvmAutoRun();
        }
        const CVM_SKIP = new Set('the and for with your our you are this that from will have has not can job work team good new full short weekly who help read write clean build prepare record collect student students year ghana accra kumasi into using use must week days day two one per all any make'.split(' '));
        // The posts a person can see here: their kinds, open to them, and not their own
        const cvmPool = (p) => { const want = new Set((p.interests || []).map(i => CVM_TYPE[i])); return allExploreCards().filter(j => want.has(j.type) && careerGenderCompatible(p, j) && !(j.createdByUserId && j.createdByUserId === currentUserId)); };
        // Changes when the CV, the answers or the posts change. Until then the last result still holds and nothing is asked again.
        function cvmSig(p, jobs){
          const s = [p.resumeText, p.interests, p.experienceLevel, p.workStyle, p.jobTitle, p.city, p.country, cvmPref('notes'), CAREER_BOT_DOC_SLOTS.map(x => careerBotDocList(x.id).map(d => d.fileName)), jobs.map(j => j.id).sort()].join('|'); let h = 5381;
          for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
          return h + ':' + s.length;
        }
        async function computeCareerMatches(profile){
          const jobs = cvmPool(profile); if (!jobs.length) return { matches: [], priority: null };
          const sig = cvmSig(profile, jobs), last = cvmMs();
          if (profile.matchSig === sig) return { matches: last, priority: last[0] || null };
          profile.matchSig = '';
          if (navigator.onLine !== false) {
            try {
              const r = await careerWithTimeout(computeCareerMatchesAI(profile, jobs), 45000, null);
              if (r) { r.matches = r.matches.filter(m => m.score >= 50 && m.reason); profile.matchSig = sig; return r; }
            } catch (e) {}   // no connection, or today's AI matches are used up: match by words instead
          }
          return cvmWords(profile, jobs);
        }
        function cvmWords(profile, jobs){
          const cv = new Set(careerTokenize(profile.resumeText)), role = new Set(careerTokenize(profile.jobTitle)), mode = { remote: /remote|online/i, hybrid: /hybrid/i, onsite: /on.?site|in.?person/i }[profile.workStyle];
          const out = jobs.map(j => {
            const seen = new Set(), hit = []; let r = 0;
            (String(j.title + '. ' + (j.description || '')).match(/[A-Za-z0-9+#]{3,}/g) || []).forEach(w => { const k = w.toLowerCase(); if (seen.has(k) || CVM_SKIP.has(k)) return; seen.add(k); if (role.has(k)) r++; if (cv.has(k)) hit.push(w === 'Excel' ? w : k); });
            const top = hit.slice(0, 3);
            return { job: j, n: hit.length, score: Math.max(30, Math.min(98, 40 + hit.length * 11 + r * 8) - (mode && j.mode && !mode.test(j.mode) ? 15 : 0)), reason: 'Your CV mentions ' + (top.length > 1 ? top.slice(0, -1).join(', ') + ' and ' + top[top.length - 1] : top[0]) + '.' };
          }).filter(m => m.n >= 2).sort((a, b) => b.score - a.score).slice(0, 12);
          return { matches: out, priority: out[0] || null };
        }
        const cvmMs = () => (cvmP().matches || []).map(m => ({ job: findExploreCard(m.id), reason: m.reason, score: m.score })).filter(m => m.job);
        const cvmReady = (j) => careerBotCanApply(j) && !careerBotMissingFor(j).length;
        const cvmWaiting = () => cvmOn() && cvmPref('mode') === 'review' ? cvmMs().filter(m => cvmReady(m.job) && !(cvmP().botSeen || {})['skip:' + m.job.id]) : [];
        // Everything sent from here, also posts that have closed since or no longer show up as a match
        function cvmApplied(ms){
          const out = ms.filter(m => isJobApplied(m.job)), rec = cvmP().botApplied || {};
          Object.keys(rec).sort((a, b) => rec[b].ts - rec[a].ts).forEach(id => { const job = !out.some(m => m.job.id === id) && findJob(id); if (job && isJobApplied(job)) out.push({ job, score: rec[id].score || 0, reason: rec[id].reason || '' }); });
          return out;
        }

        // ---- 4. Sending ----
        function cvmAnswers(job){
          const a = Object.assign({}, cvmP().cvmA), out = {};
          if (job.type === 'Scholarship' && /^Level|Graduate/.test(a.level || '')) a.level = a.level === 'Graduate' ? 'Postgraduate' : 'Undergraduate';
          if (!a.cgpa && /cgpa/i.test(a.grade || '')) a.cgpa = a.grade.replace(/^cgpa\s*/i, '');
          a.why = a.fit = String(a.proud || '').trim().replace(/([^.!?])$/, '$1.') + ' I would like to do the same kind of work ' + (job.org ? 'with ' + job.org : 'with you') + '.'; a.relevant = a.relevant || a.skills || '';
          oppApplyFields(job).forEach(f => { if (a[f.id]) out[f.id] = a[f.id]; }); return out;
        }
        function cvmDocsFor(job){
          const docs = { resume: careerBotRec(careerBotDocFor('resume')) }, extra = [];
          (job.requiredDocs || []).filter(id => id !== 'resume').forEach(id => { const d = careerBotDocFor(id); if (d) docs[id] = careerBotRec(d); });
          careerBotDocList('certificate').forEach(d => extra.push(careerBotRec(d)));
          return { documents: docs, additionalDocuments: extra };
        }
        // The "why you fit" answer, written from the CV for this one post. '' when the AI cannot be reached: the person's own words are used then.
        const cvmWhy = (f) => f.id === 'why' || f.id === 'fit';
        async function cvmWrite(job){
          if (!cvmPro() || navigator.onLine === false || !oppApplyFields(job).some(cvmWhy)) return '';
          try { return await careerWithTimeout(careerBotCoverNote(job, cvmP(), true), 30000, ''); } catch (e) { return ''; }
        }
        async function cvmSend(id, by, answers){
          const p = cvmP(), job = findJob(id); if (!job || !cvmReady(job)) return false;
          if (!answers) { answers = cvmAnswers(job); const t = await cvmWrite(job); if (t) oppApplyFields(job).filter(cvmWhy).forEach(f => { answers[f.id] = t; }); }
          const docs = cvmDocsFor(job); try { await careerBotEnsureHosted(Object.values(docs.documents).concat(docs.additionalDocuments), id); } catch (e) {}
          if (by === 'auto' && (!cvmOn() || currentOverlayKind === 'jobApply' || !cvmReady(job))) return false;   // switched off, or they are applying to something themselves
          resetJobApplyDraft(); Object.assign(jobApplyDraft, { fullName: p.fullName, email: p.email, phone: p.phone, dob: p.dob, dobIso: p.dobIso, location: careerJoinLocation(p.city, p.country), answers });
          const ok = await finalizeJobApplication(id, docs); resetJobApplyDraft(); if (!ok) return false;
          const m = (p.matches || []).find(x => x.id === id) || {};
          (p.botApplied = p.botApplied || {})[id] = { ts: Date.now(), by, score: m.score || null, reason: m.reason || '', sent: Object.keys(docs.documents).map(k => k === 'resume' ? 'CV' : oppDocLabel(k)).concat(docs.additionalDocuments.map(() => 'Certificate')) };
          careerBotEnsure().botSeen[id] = 'applied'; cvmSave(); return true;
        }
        let cvmAutoBusy = false;
        async function cvmAutoRun(){
          if (!CAREER_MATCH_ENABLED) return;
          if (cvmAutoBusy || !cvmOn() || navigator.onLine === false) return; cvmAutoBusy = true;
          try {
            const p = cvmP(), min = cvmPref('minScore'), since = Date.now() - 864e5, used = Object.values(p.botApplied || {}).filter(x => x.by === 'auto' && x.ts > since).length;
            const list = cvmMs().filter(m => cvmReady(m.job) && m.score >= min && !(p.botSeen || {})['skip:' + m.job.id]).slice(0, Math.max(0, cvmPref('dailyLimit') - used)); let n = 0;
            for (const m of list) { if (cvmP() !== p || !cvmOn() || cvmPref('mode') !== 'auto') break; if (await cvmSend(m.job.id, 'auto')) n++; else break; }
            if (n) { cvmMsg = `Festus applied to ${n} for you. See ${n > 1 ? 'them' : 'it'} under Applied.`; cvmTell(cvmMsg, 'applications'); }
          } finally { cvmAutoBusy = false; }
          if (currentOverlayKind === 'careerMatches') rerenderCareerMatches(true);
        }
        function cvmTell(text, kind){ careerBotLog(text, ''); if (careerBotNotifPrefs()[kind] !== false) notifyCareerContact(cvmP(), { name: 'Festus', message: text, icon: 'logoligi' }); }
        // While the app is open: look for new posts every few hours, then apply, or say there is something to check
        let cvmBgBusy = false;
        async function cvmBackground(){
          if (!CAREER_MATCH_ENABLED) return;   // hidden: no matching, no applying and no AI cost
          const p = cvmP(), at = p && p.matchesUpdatedAt || 0;
          if (cvmBgBusy || !p || !p.cvmDone || document.hidden || navigator.onLine === false || /^(careerStart|careerMatches|jobApply)$/.test(currentOverlayKind || '') || Date.now() - at < 6 * 36e5 || !cvmPool(p).length) return;
          cvmBgBusy = true;
          try {
            await cvmLoadPro();
            const had = new Set((p.matches || []).map(m => m.id)), old = (p.matches || []).filter(m => findExploreCard(m.id));
            // Pro: the AI looks again. Free: new posts are matched by words and join the list
            const res = cvmPro() ? await computeCareerMatches(p) : cvmWords(p, cvmPool(p).filter(j => !had.has(j.id) && Number(j.createdAt || 0) > at));
            if (cvmP() !== p || /^(careerStart|careerMatches)$/.test(currentOverlayKind || '')) return;
            const got = res.matches.map(m => ({ id: m.job.id, score: m.score, reason: m.reason }));
            p.matches = cvmPro() ? got : old.concat(got).sort((a, b) => b.score - a.score).slice(0, 20); p.matchesUpdatedAt = Date.now(); cvmSave();
            const n = got.filter(m => !had.has(m.id)).length, on = cvmOn(), auto = on && cvmPref('mode') === 'auto';
            if (auto) await cvmAutoRun(); else if (n) cvmTell(`${n} new post${n > 1 ? 's fit' : ' fits'} your CV.` + (on ? ' Check and approve when you are ready.' : ''), 'matches');
          } catch (e) {} finally { cvmBgBusy = false; }
        }
        setTimeout(cvmBackground, 25000);
        setInterval(cvmBackground, 30 * 60000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(cvmBackground, 4000); });
        function cvmOpenCheck(id){ const sc = document.querySelector('#overlay .overflow-y-auto'); cvmTop = sc ? sc.scrollTop : 0; cvmJob = id; cvmErr = {}; cvmView = 'check';
          const job = findJob(id), mine = cvmDraft = cvmAnswers(job); cvmWriting = cvmPro() && navigator.onLine !== false && oppApplyFields(job).some(cvmWhy) ? 1 : 0; openOverlay('careerStart');
          if (cvmWriting) cvmWrite(job).then(t => {
            if (cvmDraft !== mine) return;
            cvmWriting = 0; if (t && !mine.__own) { oppApplyFields(job).filter(cvmWhy).forEach(f => { mine[f.id] = t; }); cvmWriting = 2; }
            if (currentOverlayKind === 'careerStart' && cvmView === 'check' && !cvmBusy) cvmShow('check', false);
          });
        }
        let cvmWriting = 0;   // 1 = Festus is writing, 2 = Festus wrote it
        function cvmCheckHTML(){
          const j = findJob(cvmJob), docs = cvmDocsFor(j), F = oppApplyFields(j), area = F.filter(f => f.kind === 'area');
          return cvmPage(`<div class="op-row" style="padding-top:2px;"><span class="tx"><b>${escapeHtml(j.title)}</b><small>${escapeHtml([j.org, (j.deadline || '').replace(/^Closes/, 'closes')].filter(Boolean).join(', '))}</small></span></div>
            <div style="height:14px"></div>${area.map(f => `<div class="mb-4">${cvmLab(f.label)}<textarea rows="5" oninput="cvmDraft['${f.id}']=this.value;cvmDraft.__own=1" class="w-full bg-gray-100 rounded-2xl px-4 py-3 text-sm" style="outline:none;resize:none;">${escapeHtml(cvmDraft[f.id] || '')}</textarea>${cvmWhy(f) ? `<div class="pa-hint">${cvmWriting === 1 ? 'Festus is writing this from your CV...' : cvmWriting === 2 ? 'Festus wrote this from your CV. Change anything you like.' : 'Made from your answers. Change anything you like.'}</div>` : ''}</div>`).join('')}
            <div class="mr-sec">What it will send</div>${Object.keys(docs.documents).map(k => [k === 'resume' ? 'CV' : oppDocLabel(k), docs.documents[k].fileName]).concat(docs.additionalDocuments.map(d => ['Certificate', d.fileName])).map(d => `<div class="op-prow">${cvmTick}<span class="tx"><b>${escapeHtml(d[0])}</b><small>${escapeHtml(d[1])}</small></span></div>`).join('')}
            <div class="mr-sec">Your answers</div>${[['Name', cvmP().fullName], ['Phone', cvmP().phone]].concat(F.filter(f => f.kind !== 'area' && cvmDraft[f.id]).map(f => [f.label, cvmDraft[f.id]])).map(a => `<div class="op-prow"><span class="tx"><small>${escapeHtml(a[0])}</small><b>${escapeHtml(a[1])}</b></span></div>`).join('')}`,
            cvmBtn('Skip', 'cvmSkip()', 1) + cvmBtn(cvmBusy ? 'Sending...' : 'Approve and send', 'cvmApprove()', 0, cvmBusy), 'Check it');
        }
        function cvmSkip(){ careerBotEnsure().botSeen['skip:' + cvmJob] = 1; cvmSave(); openOverlay('careerMatches'); }
        async function cvmApprove(){
          if (cvmBusy) return; cvmBusy = true; cvmShow('check', false);
          const id = cvmJob, a = Object.assign({}, cvmDraft); delete a.__own; let ok = false;
          try { ok = await cvmSend(id, 'manual', a); } finally { cvmBusy = false; }
          if (currentOverlayKind === 'careerStart' && cvmView === 'check' && cvmJob === id) cvmShow(ok ? 'sent' : 'check');
        }
        function cvmSentHTML(){
          const j = findJob(cvmJob), nx = cvmWaiting()[0], S = cvmP().botApplied[cvmJob];
          return cvmPage(`<div style="text-align:center;margin:40px 0 6px;"><div class="op-title">Application sent</div><div class="op-sub" style="margin-top:6px;">${escapeHtml(j.org || 'The poster')} has your application and has been told.</div></div>
            <div class="cxq-card op-card"><div class="top"><span class="tx"><b>${escapeHtml(j.title)}</b><small>We will tell you when they review it</small></span></div><div class="row"><div class="cell"><b>Today</b><span>Sent</span></div><div class="cell"><b>${S.sent.length}</b><span>${S.sent.length === 1 ? 'Document' : 'Documents'}</span></div><div class="cell"><b>${cvmWaiting().length}</b><span>Still waiting</span></div></div></div>`,
            nx ? cvmBtn('Done', "openOverlay('careerMatches')", 1) + cvmBtn('Check the next one', `cvmOpenCheck('${nx.job.id}')`) : cvmBtn('Done', "openOverlay('careerMatches')"), 'Sent');
        }

        // ---- 5. Matches ----
        function cvmOpen(id){ const sc = document.querySelector('#overlay .overflow-y-auto'); cvmTop = sc ? sc.scrollTop : 0; overlayReturnTo = 'careerMatches'; openJobOrClassroom(id); }
        function cvmTabTo(t){ cvmTab = t; rerenderCareerMatches(); }
        const cvmDay = (t) => { const d = new Date(t), n = new Date(), y = new Date(n - 864e5); return d.toDateString() === n.toDateString() ? 'today' : d.toDateString() === y.toDateString() ? 'yesterday' : 'on ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
        function cvmRowHTML(m, first){
          const j = m.job, p = cvmP(), days = Math.max(0, Math.ceil((Date.parse(j.deadlineDate) - Date.now()) / 864e5)), app = isJobApplied(j), miss = app || !cvmHere(j) ? [] : careerBotMissingFor(j), rec = (p.botApplied || {})[j.id], wait = cvmWaiting().some(x => x.job.id === j.id);
          const left = isNaN(days) ? '' : days ? days + (days === 1 ? ' day left' : ' days left') : 'Closes today';
          let act = '';
          if (app) act = `<span class="op-st grn">${escapeHtml((JOB_STATUS_META[(jobApplication(j) || {}).status] || {}).label || 'Applied')}</span>`;
          else if (miss.length && cvmOn()) { const raw = (j.requiredDocs || []).find(id => id !== 'resume' && !careerBotDocFor(id)), slot = String(raw).startsWith('custom:') ? (/recommend|refer/i.test(raw) ? 'reference' : /certif/i.test(raw) ? 'certificate' : 'otherDocument') : /Letter$/.test(raw) ? 'openLetter' : raw; act = `<input type="file" id="cvm-m-${j.id}" accept=".pdf,.doc,.docx" class="hidden" onchange="cvmDocAdd(event,'${slot}')"><button class="filter-pill" onclick="document.getElementById('cvm-m-${j.id}').click()">Add it</button>`; }
          else act = wait ? `<button class="filter-pill on" onclick="cvmOpenCheck('${j.id}')">Check and approve</button>` : `<button class="filter-pill" onclick="cvmOpen('${j.id}')">View and apply</button>`;
          return `<div class="mr-job" data-job="${j.id}"><div class="tx">${typeof first === 'string' ? `<div class="cvm-first"><b>Go for this first</b> ${escapeHtml(first)}</div>` : ''}<div class="t"><button type="button" style="all:unset;cursor:pointer" onclick="cvmOpen('${j.id}')">${escapeHtml(j.title)}</button></div><div class="s">${escapeHtml([j.org || j.sub, String(j.location || '').replace(', Ghana', '')].filter(Boolean).join(', '))}</div>
            ${m.reason ? `<div class="cvm-why">${cvmTick}<span>${m.score >= 75 && cvmPro() ? '<b style="font-weight:600">Strong fit.</b> ' : ''}${escapeHtml(m.reason)}</span></div>` : ''}${miss.length && cvmOn() ? `<div class="cvm-need">Festus needs your ${escapeHtml(miss.join(' and ').toLowerCase())} to apply.</div>` : ''}
            ${cvmHere(j) ? '' : '<div class="cvm-web">You apply on their website</div>'}<div class="cvm-act"><div class="d${days < 7 && !app ? ' soon' : ''}">${app ? (rec ? (rec.by === 'auto' ? 'Festus applied ' : 'You approved it ') + cvmDay(rec.ts) + ', ' + rec.sent.length + (rec.sent.length > 1 ? ' documents' : ' document') : '') : left}</div>${act}</div></div>
            <button type="button" onclick="toggleSaveJob('${j.id}')" data-save-job="${j.id}" aria-label="Save" class="like-tap save-tap opp-card-save${j.saved ? ' is-saved' : ''}">${Icon(j.saved ? 'bookmark' : 'bookmarkOutline', 'w-5 h-5')}</button></div>`;
        }
        function careerMatchesHTML(){
          setTimeout(cvDock, 0);
          const p = cvmP(), all = cvmMs(), ms = cvmPro() ? all : all.slice(0, CVM_FREE_MATCHES), more = all.length - ms.length, wt = cvmWaiting(), ap = cvmApplied(ms), list = cvmTab === 'wait' ? wt : cvmTab === 'done' ? ap : ms, on = cvmOn(), m = cvmPref('mode');
          const one = cvmPro() && cvmTab === 'all' && ms.length > 1 ? cvmFirst(ms) : null, rows = one ? [one].concat(list.filter(x => x !== one)) : list;
          if (cvmTop) { const y = cvmTop; cvmTop = 0; requestAnimationFrame(() => { const sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = y; }); }
          const tab = (k, t, n) => `<button class="filter-pill career-tab-pill flex-shrink-0 ${cvmTab === k ? 'on' : ''}" aria-pressed="${cvmTab === k}" onclick="cvmTabTo('${k}')">${t}${n ? ' ' + n : ''}</button>`;
          const none = { all: 'No open post matches your CV right now. Look again when new ones are posted, or change what you want.', wait: on ? 'Nothing is waiting for you.' : 'Auto apply is off, so nothing is waiting.', done: 'You have not applied to a match yet.' }[cvmTab];
          return cvmPage(`${!PRO_ON ? '' : `<div class="op-prow"><span class="tx"><b>Auto apply</b><small>${!on ? (cvmPro() ? 'Off. You apply yourself.' : 'Part of Stittch Pro. Only for posts you can apply to in Stittch.') : m === 'auto' ? `Applies on its own, ${cvmPref('minScore') >= 75 ? 'strong fits only' : 'every match'}, up to ${cvmPref('dailyLimit')} a day` : 'On. You approve each one'}${on ? (all.some(x => cvmHere(x.job)) ? '. Only for posts you can apply to in Stittch.' : '. Your matches all apply on other websites right now, so there is nothing to send yet.') : ''}</small></span>${careerSwitchHTML(on, 'cvmAutoToggle()')}</div>`}
            ${cvmMsg ? `<div class="cvm-note" role="status">${cvmMsg}</div>` : ''}<div class="cvm-tabs">${tab('all', 'Matches', ms.length)}${PRO_ON ? tab('wait', 'Waiting for you', wt.length) : ''}${tab('done', 'Applied', ap.length)}</div>
            ${rows.length ? rows.map(x => cvmRowHTML(x, x === one ? cvmFirstWhy(x, ms) : null)).join('') : `<div class="op-empty">${none}</div>`}${cvmTab === 'all' && PRO_ON && !cvmPro() ? cvmProHTML(more, ms.length) : ''}`);
        }
        function cvmGo(v){ cvmEditing = true; cvmErr = {}; cvmShow(v); }
        function cvmHubHTML(){
          const p = cvmP(), n = CAREER_BOT_DOC_SLOTS.reduce((a, s) => a + careerBotDocList(s.id).length, 0), row = (t, s, fn) => `<button type="button" class="op-prow" onclick="${fn}"><span class="tx"><b>${t}</b><small>${escapeHtml(s)}</small></span><span class="op-chev">${opIcon('chev')}</span></button>`;
          return cvmPage(`${row('CV', p.resumeFileName, "cvmEditing=true;document.getElementById('cvm-in').click()")}${cvmFileIn}${cvmBad ? `<div class="cvm-note bad" role="alert">${cvmBad}</div>` : ''}${row('What you want', careerInterestOptions.filter(o => p.interests.includes(o.id)).map(o => o.label).join(', '), "cvmGo('want')")}${!cvmPro() ? '' : row('About you', [p.fullName, p.city].filter(Boolean).join(', '), "cvmGo('about')") + row('Studies and experience', (p.cvmA || {}).school || (p.cvmA || {}).recentRole || 'Your answers', "cvmGo('study')") + row('Documents', n + (n === 1 ? ' document' : ' documents') + ' and your CV', "cvmGo('docs')")}${!PRO_ON ? '' : row('Auto apply', !cvmOn() ? 'Off' : cvmPref('mode') === 'auto' ? 'Applies on its own' : 'You approve each one', cvmPro() ? "cvmGo('auto')" : 'cvmAutoToggle()')}`, '', 'Your CV and answers');
        }
        function cvmForget(p){
          try {
            const paths = Object.values((p && p.botDocs) || {}).flat().map(d => (/\/application-documents\/(career-profile\/[^?]+)/.exec((d && d.url) || '') || [])[1]).filter(Boolean).map(decodeURIComponent), sb = getSupabaseClient();
            if (paths.length && sb) sb.storage.from(APPLICATION_DOCUMENT_STORAGE_BUCKET).remove(paths).catch(() => {});
          } catch (e) {}
        }
        function cvmDelete(){ openAppConfirmModal('Delete your CV?', 'Your matches, answers and documents here go with it. Applications you already sent stay with the posters.', 'Delete', function(){ const gone = careerStartProfile; cvmRun++; cvmForget(gone); cvForget(); careerStartProfile = null; saveCareerStartProfile(); if (typeof deleteResumeFileFromStorage === 'function') deleteResumeFileFromStorage(); cvmEditing = false; cvmMsg = ''; cvmView = 'start'; openOverlay('careerStart'); }); }
        function careerStartFormHTML(){
          setTimeout(cvDock, 0);
          if (cvmView === 'start') return cvmStartHTML();
          if (cvmView === 'read') return cvmPage(cvmTopHTML('read'));
          if (cvmView === 'find') return cvmPage(cvmTopHTML('find'));
          return cvmView === 'check' ? cvmCheckHTML() : cvmView === 'sent' ? cvmSentHTML() : cvmView === 'hub' ? cvmHubHTML() : cvmStepHTML();
        }
        function refreshCareerMatches(){ if (cvmP()) cvmFind(); }
        function careerBotAutoApplyRun(){ if (cvmOn() && cvmPref('mode') === 'auto') cvmAutoRun(); }
