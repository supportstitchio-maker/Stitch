// ---- Feed render + tap-to-refresh ----
        // Desktop loading cover: the whole app shell (left menu, feed, right panel) in grey placeholders
        // Desktop loading cover: mirrors the real desktop shell (top strip, labelled left menu, feed resting on
        // the page, right Discover panel) in grey placeholders. The shell pieces come from stitchDeskSkel
        // (index.html) so every desktop skeleton draws the same menu, top strip and panel.
        function desktopShellSkeletonHTML(){
          return window.stitchDeskSkel.home(skeletonStoryRowHTML(5), window.stitchSkel.feed());
        }
        function isDesktopLayout(){ return !!(window.matchMedia && window.matchMedia('(min-width:1100px)').matches); }

        // The Home skeleton is the real Home with stand-in posts, turned grey by stitchGrey (core.js). A change to the
        // feed's design therefore changes its skeleton too, on phone and desktop.
        function feedSamplePosts(){
          const now = Date.now(), pic = '<img src="data:,">';
          return [['Campus library to stay open all night during exams', 'The library will stay open all night from Monday until the last paper. Bring your student ID.', pic, 9],
            ['Career fair comes to the Great Hall on Friday', 'More than thirty organisations will be there. Come with a printed copy of your CV.', pic, 1],
            ['How one hostel shop cut its waste by half', 'A case study of a small shop that started writing down what it sold every day.', pic, 1],
            ['Why food prices rise faster than wages', 'This essay looks at what happens to a family budget when food prices go up.', pic, 1],
            ['Five ways to revise a long chapter', 'Long chapters feel heavy because we try to finish them in one sitting.', pic, 1]]
            .map((x, i) => ({ id: now - 60000 * (i + 2), name: 'Ama Owusu', authorId: 'gx', avatarIcon: 'user', headline: x[0], body: x[0] + '\n' + x[1], postType: 'news', postSub: '', mediaHtml: x[2], likes: x[3] * 11, comments: 12, reposts: 1, shares: 1 }));
        }
        function feedSampleStories(){
          return ['Glimpse', 'Ama', 'Kofi', 'Yaw', 'Akosua', 'Esi', 'Kojo', 'Abena'].map(n => storyBubble({ id: 'gx', name: n, icon: 'user', bg: '', items: [] })).join('');
        }
        function feedSampleList(){ return feedNewsBodyHTML(feedSamplePosts()); }
        function feedSkeletonHTML(){
          return `
            <div class="px-5 pb-5 feed-skeleton-marker" style="padding-top:var(--top-safe-pad);">
              <div class="-mx-5 mb-4 border-b border-gray-100 gx gx-strip" aria-hidden="true"><div class="flex gap-4 overflow-hidden px-5 pb-4">${stitchGrey(feedSampleStories())}</div></div>
              <div class="fn-feed gx" id="feed-list" data-skel="1" aria-busy="true" aria-hidden="true">${stitchGrey(feedSampleList())}</div>
            </div>`;
        }

        // Releases the nav/top-bar lock set in authEnterApp() (games.js)
        function unlockBootShell(){
          const shell = document.getElementById('app-shell');
          if (shell) shell.classList.remove('boot-locked');
        }

        let homeFeedRefreshing = false;
        // Set the moment the bare shimmer skeleton (feedSkeletonHTML) is painted into #screen with
        // nothing cached to show instead
        let feedSkeletonShownAt = null;
        // When this Home load started waiting on the network (see the skeleton/saved-posts choice
        // in renderFeed)
        let feedLoadWaitStartedAt = 0;
        // How long the skeleton stays up at minimum once it's shown, so a fast connection (or an
        // already-warm Supabase session) doesn't make it flash by too quickly to register as a
        const FEED_SKELETON_MIN_VISIBLE_MS = 450;

        // Pull to refresh: while the feed reloads, the posts stay on screen and slide down a little to show a ring at the top,
        // then slide back up with the fresh posts. The grey skeleton is only for the first load, when there is nothing to show yet.
        function pullToRefreshIndicatorHTML(){
          return `<div id="ptr-indicator" class="ptr${homeFeedRefreshing ? ' on' : ''}" role="status" aria-label="${homeFeedRefreshing ? 'Refreshing' : ''}"><i></i></div>`;
        }
        const FEED_PULL_MIN_VISIBLE_MS = 750;
        function setFeedPull(on){
          const el = document.getElementById('ptr-indicator'); if (!el) return;
          el.classList.toggle('on', on); el.setAttribute('aria-label', on ? 'Refreshing' : '');
        }

        // Single source of truth for "does this post belong in the home feed right now"
        function feedVisiblePosts(){
          return feedPosts.filter(p => {
            // A repost is not a new post: it never shows up in the home feed (it lives in the
            // Reposts tab on the profile instead). Also hides any old repost copies.
            if (p.isRepost) return false;
            // Posts with only a caption (no media) belong in the feed too, like they do on the profile
            if (!(p.mediaHtml || p.uploading || (p.body && String(p.body).trim()))) return false;
            if (isVideoMediaHtml(p.mediaHtml) && isPostAuthorStranger(p) && !shouldSuggestStrangerVideo(p)) return false;
            return true;
          });
        }

        function renderFeed() {
          const screenEl = document.getElementById('screen');
          if (!screenEl) return; // shell isn't mounted yet, it re-renders once the tab shows
          // Delayed calls (skeleton timers etc.) must never paint the feed over another tab.
          if (typeof currentTab !== 'undefined' && currentTab !== 0) return;
          const prevScrollTop = screenEl.scrollTop;
          // First-time sign-up: open Home immediately (no shimmer skeleton)
          const wasFreshSignup = (window.__stitchFreshSignup === true);
          // Always show the shimmer skeleton first, even for a brand-new sign-up on a fast connection
          const freshSignupFeed = false;
          if (typeof remotePostsLoaded !== 'undefined' && !remotePostsLoaded && !freshSignupFeed) {
            // A slow first connection used to just sit on a bare skeleton with nothing to look at
            const cachedUserId = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
            if (!feedLoadWaitStartedAt) feedLoadWaitStartedAt = Date.now();
            const waitedTooLong = (Date.now() - feedLoadWaitStartedAt) > 12000;
            const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
            // Saved posts are only a fallback for being offline / a very slow connection
            const cached = (cachedUserId && (offline || waitedTooLong)) ? loadFeedCacheSnapshot(cachedUserId) : null;
            if (!cached && !offline && !waitedTooLong) setTimeout(() => { if (typeof remotePostsLoaded !== 'undefined' && !remotePostsLoaded && typeof currentTab !== 'undefined' && currentTab === 0) renderFeed(); }, 12100 - (Date.now() - feedLoadWaitStartedAt));
            if (cached) {
              feedShowingCachedOnly = true;
              screenEl.innerHTML = `
                <div class="px-5 pb-5" style="padding-top:var(--top-safe-pad);">
                  ${feedCacheBannerHTML()}
                  <div class="fn-feed" id="feed-list">
                    ${feedNewsBodyHTML(cached.posts.slice())}
                  </div>
                </div>`;
              unlockBootShell();
              return;
            }
            feedShowingCachedOnly = false;
            screenEl.innerHTML = feedSkeletonHTML();
            feedSkeletonShownAt = Date.now();
            return;
          }
          // Hold the skeleton until every post's media has fully loaded
          if (!freshSignupFeed && typeof feedInitialMediaPreloadDone !== 'undefined' && !feedInitialMediaPreloadDone && feedVisiblePosts().length) {
            if (!renderFeed._preloading) {
              renderFeed._preloading = true;
              preloadInitialFeedMedia().catch(() => {}).then(() => {
                renderFeed._preloading = false;
                feedInitialMediaPreloadDone = true;
                if (typeof currentTab !== 'undefined' && currentTab === 0) renderFeed();
              });
            }
            if (!screenEl.querySelector('.feed-skeleton-marker')) {
              screenEl.innerHTML = feedSkeletonHTML();
              feedSkeletonShownAt = Date.now();
            }
            return;
          }
          // The bare skeleton (not a cached snapshot
          if (feedSkeletonShownAt) {
            const elapsed = Date.now() - feedSkeletonShownAt;
            const remaining = (wasFreshSignup ? 1600 : FEED_SKELETON_MIN_VISIBLE_MS) - elapsed;
            feedSkeletonShownAt = null;
            // Only wait when the skeleton itself is still on screen
            const staleOtherTab = !!screenEl.querySelector('#inbox-titlebar, #inbox-list, #profile-screen-root');
            if (remaining > 0 && !staleOtherTab) {
              setTimeout(renderFeed, remaining);
              return;
            }
          }
          feedShowingCachedOnly = false;
          feedLoadWaitStartedAt = 0;
          screenEl.innerHTML = `
            <div class="px-5 pb-5" style="padding-top:var(--top-safe-pad);">
              ${pullToRefreshIndicatorHTML()}
              <div id="feed-people-results"></div>
              <div class="-mx-5 mb-4 border-b border-gray-100">
                <div class="flex gap-4 overflow-x-auto no-scrollbar px-5 pb-4" id="story-strip" style="scroll-padding-left:1.25rem;scroll-padding-right:1.25rem;">
                  ${stories.map(storyBubble).join('')}
                </div>
              </div>

              <div class="fn-feed" id="feed-list" data-sig="${escapeHtml(feedNewsSig(feedVisiblePosts()))}">${feedNewsBodyHTML(feedVisiblePosts())}</div>
            </div>`;
          if (screenEl) {
            screenEl.scrollTop = prevScrollTop;
            requestAnimationFrame(() => {
              if (!screenEl.isConnected) return;
              screenEl.scrollTop = prevScrollTop;
              requestAnimationFrame(() => {
                if (screenEl.isConnected) screenEl.scrollTop = prevScrollTop;
              });
            });
          }
          const feedListEl = document.getElementById('feed-list');
          if (feedListEl) { setupFeedVideoAutoplay(feedListEl); newsFeedApplyFilters(); newsPeopleResultsRender(); }
          syncFeedImageReadyState(screenEl);
          // Skeleton has fully finished and the real feed is painted -- tabs may be used now.
          unlockBootShell();
          if (wasFreshSignup && typeof remotePostsLoaded !== 'undefined' && remotePostsLoaded) window.__stitchFreshSignup = false;
        }

        function patchFeedInPlace(){
          // Still showing the cached snapshot (no successful live fetch yet)
          if (typeof feedShowingCachedOnly !== 'undefined' && feedShowingCachedOnly) { renderFeed(); return; }
          const list = document.getElementById('feed-list');
          if (!list || list.hasAttribute('data-skel')) { renderFeed(); return; }
          const storyStrip = document.getElementById('story-strip');
          if (storyStrip) storyStrip.innerHTML = stories.map(storyBubble).join('');
          // Uses the same feedVisiblePosts() the initial render uses (see above) so this patch path
          // can't drift out of sync with it
          const allVisible = feedVisiblePosts();
          const heldBack = allVisible.filter(p => !document.getElementById('post-' + p.id) && !feedPostMediaReady(p));
          const posts = heldBack.length ? allVisible.filter(p => heldBack.indexOf(p) === -1) : allVisible;
          if (heldBack.length && !patchFeedInPlace._waiting) {
            patchFeedInPlace._waiting = true;
            preloadFeedMediaForPosts(heldBack, FEED_HELD_POST_PRELOAD_TIMEOUT_MS).then(() => {
              patchFeedInPlace._waiting = false;
              if (typeof currentTab !== 'undefined' && currentTab === 0) patchFeedInPlace();
            });
          }
          // News layout: rebuild the list only when the set of stories really changed
          // (likes/comments update their own numbers in place)
          const sig = feedNewsSig(posts);
          if (list.getAttribute('data-sig') !== sig) {
            const scrollEl = document.getElementById('screen');
            const keepTop = scrollEl ? scrollEl.scrollTop : 0;
            list.setAttribute('data-sig', sig);
            list.classList.remove('gx'); list.removeAttribute('aria-busy');
            list.innerHTML = feedNewsBodyHTML(posts);
            newsFeedApplyFilters();
            if (scrollEl) scrollEl.scrollTop = keepTop;
          }
          setupFeedVideoAutoplay(list);
          syncFeedImageReadyState(list);
        }

        // Right after sign-in the feed can paint before connections arrive, so strangers' videos wait.
        // When connections land, bring them in so no refresh is needed.
        let feedNetworkRefreshTimer = null;
        function feedRefreshForNetworkChange(){
          if (feedNetworkRefreshTimer) return;
          feedNetworkRefreshTimer = setTimeout(() => {
            feedNetworkRefreshTimer = null;
            try {
              if (typeof currentTab === 'undefined' || currentTab !== 0) return;
              if (typeof remotePostsLoaded !== 'undefined' && !remotePostsLoaded) return;
              const list = document.getElementById('feed-list');
              if (!list || feedShowingCachedOnly) return;
              const missing = feedVisiblePosts().some(p => !document.getElementById('post-' + p.id));
              if (missing) patchFeedInPlace();
            } catch (e) {}
          }, 150);
        }

        // Pull-to-refresh gestures (touch drag, mouse drag, wheel) were removed on purpose: the feed now
        // refreshes only when the Feed icon in the nav bar is tapped while already on the feed (homeTabTap in
        // core.js), when the person comes back after being away (feedAutoRefreshIfStale below), or when the feed reloads.
        // setupPullToRefresh stays as an empty function so core.js can still call it safely.
        function setupPullToRefresh(screenEl){ /* no pull gestures */ }

        async function startHomeFeedRefresh(){
          if (homeFeedRefreshing) return;
          homeFeedRefreshing = true;
          const startedAt = Date.now();
          setFeedPull(true);
          resetFeedShuffle();
          try {
            // Never leave the ring turning for ever on a connection that hangs
            await Promise.race([
              (async () => { await loadRemotePosts(); await loadPostInteractions(); })(),
              new Promise(r => setTimeout(r, 15000)),
            ]);
          } catch (e) {  }
          // Keep it down long enough to read as a pull rather than a flicker
          await new Promise(r => setTimeout(r, Math.max(0, FEED_PULL_MIN_VISIBLE_MS - (Date.now() - startedAt))));
          homeFeedRefreshing = false;
          if (typeof currentTab !== 'undefined' && currentTab === 0) {
            // Rebuild Top story and Latest from the fresh data, even if the set of stories looks the same
            try { const nl = document.getElementById('feed-list'); if (nl) nl.setAttribute('data-sig', ''); } catch (e) {}
            try { if (typeof patchFeedInPlace === 'function') patchFeedInPlace(); else renderFeed(); } catch (e) {}
          }
          setFeedPull(false);
        }

        let stories = [
          { id:0, name:'Glimpse', icon:'person', bg:'', mine:true },
        ];

        // ---- SVG icon library ----
        // Small chevron used at the end of list rows (not for Next / Back style buttons)
        function RowArrow(cls){
          return `<svg viewBox="0 0 24 24" class="${cls || 'w-4 h-4'}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
        }
        // Thin outline versions of icons that used to be solid. Icon() hands these back first so every screen picks them up.
        const OUTLINE_SWAP = {
          video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
          comment: '<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>',
          mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
          micOff: '<path d="m2 2 20 20"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><path d="M12 19v3"/>',
          send: '<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>',
          share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/>',
          trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
          doc: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
          lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
          flag: '<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>',
          paperclip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
          calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
          monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
          trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
          repost: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
          link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
          copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
          edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
          personPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
          logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
          undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
          handRaised: '<path d="M4.5 15V10a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0V6.5a1.5 1.5 0 0 1 3 0v5l1.6-1.9a1.5 1.5 0 0 1 2.3 1.9L18.5 16c-1 2.6-2.6 5-6 5s-5.2-1.4-6.4-3.3z"/><path d="M7.5 10v2M10.5 6v5M13.5 6.5v4.5"/>',
        };
        // The Members icon keeps its custom shape (left person, right person, a taller one in front) as an outline.
        function membersOutlineIcon(cls){
          window.__stwN = (window.__stwN || 0) + 1;
          const k = 'stwo' + window.__stwN;
          const L = 'M3.7 15.6H6.4C9.8 15.6 12 13.2 12 8.9', R = 'M20.3 15.6H17.6C14.2 15.6 12 13.2 12 8.9';
          const m = (id, inner) => `<mask id="${k}${id}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">${inner}</mask>`;
          const st = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
          return `<svg data-mi="1" viewBox="0 0 24 24" class="${cls || ''}" fill="none" aria-hidden="true"><defs>`
            + m('Rt', st(R, 6, '#fff')) + m('Rn', st(R, 3.5, '#fff')) + m('Lt', st(L, 6, '#fff'))
            + m('mL', st(L, 6, '#fff') + st(L, 3.5, '#000') + `<g mask="url(#${k}Rt)">${st(L, 6, '#000')}</g>`)
            + m('mR', st(R, 6, '#fff') + st(R, 3.5, '#000') + `<g mask="url(#${k}Lt)">${st(R, 6, '#000')}</g>`)
            + m('mI', `<g mask="url(#${k}Rt)">${st(L, 6, '#fff')}</g><g mask="url(#${k}Rn)">${st(L, 3.5, '#000')}</g>`)
            + `</defs>`
            + `<rect x="-2" y="-2" width="28" height="28" fill="currentColor" mask="url(#${k}mL)"/><rect x="-2" y="-2" width="28" height="28" fill="currentColor" mask="url(#${k}mR)"/><rect x="-2" y="-2" width="28" height="28" fill="currentColor" mask="url(#${k}mI)"/>`
            + `<circle cx="3.6" cy="8.2" r="2.75" stroke="currentColor" stroke-width="1.25"/><circle cx="20.4" cy="8.2" r="2.75" stroke="currentColor" stroke-width="1.25"/></svg>`;
        }
        // Menu icons: each place gets its own shape (outline, same weight as the rest)
        const MENU_ICONS = {
          menuSliders: '<path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/>',
          menuRing: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="16" cy="12" r="1" fill="currentColor"/>',
          menuDrop: '<circle cx="12" cy="12" r="9"/><path d="m8 10.5 4 4 4-4"/>',
          layoutGrid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
          menuGrid: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
          menuList: '<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
          menuBars: '<path d="M4 9h16"/><path d="M10 15h10"/>'
        };
        // Outline icons for the slide-up menu rows (same look as the chat menu)
        const SHEET_PATHS = {
          user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
          bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
          trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
          send:'<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>',
          video:'<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
          flag:'<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>',
          chart:'<path d="M6 20v-5M12 20V5M18 20v-9"/>',
          personPlus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
          edit:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
          doc:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
          comment:'<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>',
          pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
          check:'<path d="M20 6 9 17l-5-5"/>',
          help:'<path d="M8.6 9.2a3.5 3.5 0 1 1 5.7 2.7c-1.2.9-2.3 1.6-2.3 3.1"/><path d="M12 19.4h.01"/>',
          clip:'<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
          bot:'<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
          cedi:'<circle cx="12" cy="12" r="9"/><path d="M15.6 9.3a3.9 3.9 0 1 0 0 5.4"/><path d="M12 6.6v10.8"/>',
          coin:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2a2.5 2 0 0 0-2.5-1.4c-1.4 0-2.5.8-2.5 1.9s1.1 1.6 2.5 1.9 2.5.8 2.5 1.9-1.1 1.9-2.5 1.9a2.5 2 0 0 1-2.5-1.4"/><path d="M12 6v1.8M12 16.2V18"/>',
          clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
          bookmarkOutline:'<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
          block:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
          back:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
          plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
          close:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
          shareNodes:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
          lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
          settings:'<path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/>',
          trending:'<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
          repostOutline:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
          calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
          briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
          mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
          camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
          file:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
          heart:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
          phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'
        };
        function sheetIcon(name){
          if (name === 'users') return Icon('users','w-4 h-4');
          const p = SHEET_PATHS[name];
          if (!p) return NotifIcon(name, 'w-4 h-4');
          return `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
        }
        function sheetRowIconSpan(name){
          return name ? `<span class="sheet-ico" style="display:flex;align-items:center;justify-content:center;width:18px;flex-shrink:0;">${sheetIcon(name)}</span>` : '';
        }
        // Top-right header icons (the drop-down circle, the glimpse dashes) are drawn thinner
        const MENU_ICON_THIN = { menuDrop: 1.3, menuBars: 1.9, menuSliders: 1.4 };
        function menuIconSvg(type, cls){
          return `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="none" stroke="currentColor" stroke-width="${MENU_ICON_THIN[type] || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${MENU_ICONS[type]}</svg>`;
        }
        // Raise-hand icon: the supplied hand image, tinted with the surrounding text colour (CSS mask)
        const HAND_RAISED_MASK = "url('data:image/png;base64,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') center/contain no-repeat";
        function handRaisedImg(cls){
          const size = cls ? '' : 'width:1em;height:1em;';
          return '<span class="' + (cls || '') + '" aria-hidden="true" style="display:inline-block;flex-shrink:0;' + size + 'background-color:currentColor;-webkit-mask:' + HAND_RAISED_MASK + ';mask:' + HAND_RAISED_MASK + ';"></span>';
        }
        function Icon(type, cls){
          if (type === 'handRaised') return handRaisedImg(cls);
          if (MENU_ICONS[type]) return menuIconSvg(type, cls);
          if (type === 'users') return membersOutlineIcon(cls);
          if (OUTLINE_SWAP[type]) return `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${OUTLINE_SWAP[type]}</svg>`;
          if (type === 'money' || type === 'moneyOutline' || type === 'phoneMoneyOutline' || type === 'walletOutline') {
            // Silhouette stack of notes in shades of black, drawn inline (no image file needed)
            return `<svg class="${cls || ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g transform="rotate(-10 12 12)"><rect x="2.6" y="14.6" width="18.8" height="6.4" rx="1.7" fill="#262626"/><rect x="2.6" y="11" width="18.8" height="6.4" rx="1.7" fill="#3d3d3d"/><rect x="2.6" y="7.2" width="18.8" height="6.6" rx="1.7" fill="#595959"/><circle cx="12" cy="10.5" r="1.9" fill="#2b2b2b"/><circle cx="5.9" cy="10.5" r=".7" fill="#2b2b2b"/><circle cx="18.1" cy="10.5" r=".7" fill="#2b2b2b"/><rect x="9.4" y="5.6" width="5.2" height="16.6" rx="1.1" fill="#0b0b0b"/></g></svg>`;
          }
          const paths = {
            home: `<path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 11-1.06 1.06l-.97-.97v7.63a2.25 2.25 0 01-2.25 2.25h-3a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-1.5a.75.75 0 00-.75.75v4.5a.75.75 0 01-.75.75h-3a2.25 2.25 0 01-2.25-2.25V12.6l-.97.97a.75.75 0 11-1.06-1.06l8.69-8.69z"/>`,
            search: `<path fill-rule="evenodd" d="M10.5 3.75a6.75 6.75 0 100 13.5 6.75 6.75 0 000-13.5zM2.25 10.5a8.25 8.25 0 1114.59 5.28l4.69 4.69a.75.75 0 11-1.06 1.06l-4.69-4.69A8.25 8.25 0 012.25 10.5z" clip-rule="evenodd"/>`,
            bell: `<path fill-rule="evenodd" d="M12 2.25c-1.036 0-1.875.84-1.875 1.875v.155A6.375 6.375 0 005.25 10.5v3.379a3 3 0 01-.879 2.121l-.6.6a.75.75 0 00.53 1.28h15.398a.75.75 0 00.53-1.28l-.6-.6a3 3 0 01-.879-2.121V10.5a6.375 6.375 0 00-4.875-6.22v-.155c0-1.036-.84-1.875-1.875-1.875zM9.75 18.75a2.25 2.25 0 104.5 0h-4.5z" clip-rule="evenodd"/>`,
            plus: `<path fill-rule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clip-rule="evenodd"/>`,
            mail: `<path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z"/><path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z"/>`,
            briefcase: `<path d="M8 8V6.25A3.25 3.25 0 0111.25 3h1.5A3.25 3.25 0 0116 6.25V8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3" y="8" width="18" height="12" rx="3"/><line x1="3.8" y1="13.6" x2="20.2" y2="13.6" stroke="white" stroke-width="0.7" stroke-linecap="round" opacity="0.85"/><rect x="10" y="12.5" width="4" height="3" rx="0.9" fill="white"/>`,
            book: `<rect x="3" y="16.5" width="18" height="3.2" rx="0.8"/><rect x="3.4" y="12.6" width="17.2" height="3.2" rx="0.8" transform="rotate(-1.5 12 14.2)"/><rect x="3.6" y="8.7" width="16" height="3.2" rx="0.8" transform="rotate(1.5 12 10.3)"/><rect x="4.4" y="4.3" width="13.5" height="3.6" rx="0.8" transform="rotate(-4 11 6.1)"/>`,
            bookStack: `<rect x="3" y="7.4" width="4.4" height="13.1" rx="0.9"/><rect x="9.1" y="5" width="4.4" height="15.5" rx="0.9"/><rect x="15" y="7.3" width="4.7" height="13.2" rx="0.9" transform="rotate(11 17.35 13.9)"/>`,
            mic: `<path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z"/><path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z"/>`,
            user: `<path d="M12 12.5c2.9 0 5.25-2.35 5.25-5.25S14.9 2 12 2 6.75 4.35 6.75 7.25 9.1 12.5 12 12.5zm0 2.5c-3.87 0-9 1.94-9 5.25V22h18v-1.75c0-3.31-5.13-5.25-9-5.25z"/>`,
            users: `<defs><mask id="stwID" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M3.7 15.6H6.4C9.8 15.6 12 13.2 12 8.9" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></mask></defs><circle cx="3.6" cy="8.2" r="3.5" fill="currentColor" fill-opacity=".4"/><circle cx="20.4" cy="8.2" r="3.5" fill="currentColor" fill-opacity=".7"/><path d="M3.7 15.6H6.4C9.8 15.6 12 13.2 12 8.9" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="6" stroke-linecap="round"/><path d="M20.3 15.6H17.6C14.2 15.6 12 13.2 12 8.9" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/><path d="M20.3 15.6H17.6C14.2 15.6 12 13.2 12 8.9" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" mask="url(#stwID)"/>`,
            graduate: `<path d="M12 3L1 8l11 5 9-4.1V17h2V8L12 3zM5 12.18v3.64C5 18.13 8.13 20 12 20s7-1.87 7-4.18v-3.64l-7 3.18-7-3.18z"/>`,
            bot: `<g transform="translate(12,12) scale(1.15) translate(-12,-12)"><rect x="5" y="9" width="14" height="10" rx="3"/><rect x="10.25" y="3" width="3.5" height="4" rx="1.75"/><circle cx="12" cy="4.5" r="1.1"/><circle cx="9.2" cy="14" r="1.3" fill="white"/><circle cx="14.8" cy="14" r="1.3" fill="white"/><line x1="8.5" y1="17.2" x2="15.5" y2="17.2" stroke="white" stroke-width="1" stroke-linecap="round"/><rect x="2.3" y="12.5" width="1.8" height="3.5" rx="0.9"/><rect x="19.9" y="12.5" width="1.8" height="3.5" rx="0.9"/></g>`,
            camera: `<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8.6 4.5h6.8l1.4 2.1H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a2 2 0 012-2h2.2l1.4-2.1z"/><circle cx="12" cy="13" r="3.7"/></g>`,
            handRaised: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 15V10a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0V6.5a1.5 1.5 0 0 1 3 0v5l1.6-1.9a1.5 1.5 0 0 1 2.3 1.9L18.5 16c-1 2.6-2.6 5-6 5s-5.2-1.4-6.4-3.3z"/><path d="M7.5 10v2M10.5 6v5M13.5 6.5v4.5"/></g>`,
            cameraOff: `<rect x="2" y="5.6" width="14.3" height="12.8" rx="3.3"/><path d="M16.7 9.4l3.5-2.9c.9-.7 1.8-.3 1.8.8v9.4c0 1.1-.9 1.5-1.8.8l-3.5-2.9a.9.9 0 01-.3-.7v-3.8c0-.3.1-.5.3-.7z"/><path d="M4 4l16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
            video: `<rect x="2" y="5.6" width="14.3" height="12.8" rx="3.3"/><path d="M16.7 9.4l3.5-2.9c.9-.7 1.8-.3 1.8.8v9.4c0 1.1-.9 1.5-1.8.8l-3.5-2.9a.9.9 0 01-.3-.7v-3.8c0-.3.1-.5.3-.7z"/>`,
            photoTile: `<path fill-rule="evenodd" d="M3.75 4.5A2.25 2.25 0 001.5 6.75v10.5A2.25 2.25 0 003.75 19.5h16.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H3.75zM7.5 8.25a1.875 1.875 0 110 3.75 1.875 1.875 0 010-3.75zm5.53 2.397a.75.75 0 011.128-.06l3.712 3.713a.75.75 0 01-.53 1.28H6.66a.75.75 0 01-.505-1.305l3.06-2.782a.75.75 0 01.995-.006l1.06.95 1.75-1.79z" clip-rule="evenodd"/>`,
            videoTile: `<path d="M4 5.25A1.75 1.75 0 002.25 7v10A1.75 1.75 0 004 18.75h16A1.75 1.75 0 0021.75 17V7A1.75 1.75 0 0020 5.25H4zM5.5 7.5h1.75v1.5H5.5v-1.5zm11.25 0H18.5v1.5h-1.75v-1.5zM5.5 15v-1.5h1.75V15H5.5zm11.25 0v-1.5H18.5V15h-1.75zM8.75 7.75A1.25 1.25 0 0110 6.5h4A1.25 1.25 0 0115.25 7.75v8.5A1.25 1.25 0 0114 17.5h-4a1.25 1.25 0 01-1.25-1.25v-8.5z" fill="currentColor"/><path d="M11.1 9.65a.55.55 0 01.85-.46l2.1 1.35a.55.55 0 010 .92l-2.1 1.35a.55.55 0 01-.85-.46v-2.7z" fill="white"/>`,
            phone: `<path fill-rule="evenodd" d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97a15.075 15.075 0 006.696 6.696l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z" clip-rule="evenodd"/>`,
            phoneOutline: `<path d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            minimize: `<path d="M9 4v4a1 1 0 01-1 1H4M15 4v4a1 1 0 001 1h4M9 20v-4a1 1 0 00-1-1H4M15 20v-4a1 1 0 011-1h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            personPlus: `<g transform="translate(0 2.3)"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8H5a3 3 0 000 6h5.5a3 3 0 003-3"/><path opacity=".5" d="M10.5 11a3 3 0 013-3h3a3 3 0 010 6h-3"/></g><path opacity=".8" d="M14.4 15.1h3.2v2.9z" fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round"/><path d="M21.3 2.8v4.4M19.1 5h4.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></g>`,
            phoneHangup: `<path d="M12 2.25c-4.5 0-8.25 1.68-8.25 3.75 0 1.06 1.02 2.53 2.4 3.87.35.34.9.32 1.24-.03l1.4-1.46a.9.9 0 00.14-1.06 3.6 3.6 0 01-.4-1.13c-.06-.4.1-.8.42-1.03a10.5 10.5 0 016.1 0c.32.23.48.63.42 1.03-.07.4-.2.79-.4 1.13a.9.9 0 00.14 1.06l1.4 1.46c.34.35.89.37 1.24.03 1.38-1.34 2.4-2.81 2.4-3.87 0-2.07-3.75-3.75-8.25-3.75z"/>`,
            heart: `<path d="M11.645 20.91l-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012a.752.752 0 01-.704 0z"/>`,
            heartOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"/>`,
            thumbUp: `<path d="M2.5 10.5a1.5 1.5 0 011.5-1.5h2.25a.75.75 0 01.75.75v9.5a.75.75 0 01-.75.75H4a1.5 1.5 0 01-1.5-1.5v-8z"/><path d="M9.9 8.05L14.02 3c.3-.37.82-.48 1.24-.26A3.25 3.25 0 0117 5.6c0 1.14-.24 2.23-.68 3.22a.4.4 0 00.37.56h3.44c1.6 0 2.94 1.25 2.99 2.85.04.9-.06 1.79-.29 2.65l-1.35 5.02a3.26 3.26 0 01-3.15 2.4H10.5a2.75 2.75 0 01-2.75-2.75V9.6c0-.58.2-1.14.57-1.6l1.58-1.95z"/>`,
            thumbUpOutline: `<path d="M2.5 10.5a1.5 1.5 0 011.5-1.5h2.25a.75.75 0 01.75.75v9.5a.75.75 0 01-.75.75H4a1.5 1.5 0 01-1.5-1.5v-8z"/><path fill="none" stroke-linecap="round" stroke-linejoin="round" d="M9.9 8.05L14.02 3c.3-.37.82-.48 1.24-.26A3.25 3.25 0 0117 5.6c0 1.14-.24 2.23-.68 3.22a.4.4 0 00.37.56h3.44c1.6 0 2.94 1.25 2.99 2.85.04.9-.06 1.79-.29 2.65l-1.35 5.02a3.26 3.26 0 01-3.15 2.4H10.5a2.75 2.75 0 01-2.75-2.75V9.6c0-.58.2-1.14.57-1.6l1.58-1.95z"/>`,
              repost: `<path d="M18 6.41V4a1 1 0 011.707-.707l3 3a1 1 0 010 1.414l-3 3A1 1 0 0118 10V7.5H8a1 1 0 00-1 1V11H5V8.5a3 3 0 013-3h10z"/><path d="M6 17.59V20a1 1 0 01-1.707.707l-3-3a1 1 0 010-1.414l3-3A1 1 0 016 14v2.5h10a1 1 0 001-1V13h2v2.5a3 3 0 01-3 3H6z"/>`,
            repostOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-4.992M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182"/>`,
            send: `<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>`,
            link: `<path fill-rule="evenodd" d="M19.902 4.098a3.75 3.75 0 00-5.304 0l-4.5 4.5a3.75 3.75 0 001.035 6.037.75.75 0 01-.646 1.353 5.25 5.25 0 01-1.449-8.45l4.5-4.5a5.25 5.25 0 117.424 7.424l-1.757 1.757a.75.75 0 11-1.06-1.06l1.757-1.757a3.75 3.75 0 000-5.304zm-7.389 4.192a5.25 5.25 0 011.449 8.45l-4.5 4.5a5.25 5.25 0 11-7.424-7.424l1.757-1.757a.75.75 0 111.06 1.06l-1.757 1.757a3.75 3.75 0 105.304 5.304l4.5-4.5a3.75 3.75 0 00-1.035-6.037.75.75 0 01.646-1.353z" clip-rule="evenodd"/>`,
            target: `<circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4.75" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="1.5"/>`,
            edit: `<path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-8.4 8.4a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32l8.4-8.4z"/><path d="M5.25 5.25a3 3 0 00-3 3v10.5a3 3 0 003 3h10.5a3 3 0 003-3V13.5a.75.75 0 00-1.5 0v5.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5V8.25a1.5 1.5 0 011.5-1.5h5.25a.75.75 0 000-1.5H5.25z"/>`,
            clock: `<path fill-rule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z" clip-rule="evenodd"/>`,
            calendar: `<path fill-rule="evenodd" d="M6.75 2.25A.75.75 0 017.5 3v1.5h9V3A.75.75 0 0118 3v1.5h.75a3 3 0 013 3v11.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V7.5a3 3 0 013-3H6V3a.75.75 0 01.75-.75zm13.5 9a1.5 1.5 0 00-1.5-1.5H5.25a1.5 1.5 0 00-1.5 1.5v7.5a1.5 1.5 0 001.5 1.5h13.5a1.5 1.5 0 001.5-1.5v-7.5z" clip-rule="evenodd"/>`,
            file: `<path fill-rule="evenodd" d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0016.5 9h-1.875a1.875 1.875 0 01-1.875-1.875V5.25A3.75 3.75 0 009 1.5H5.625z" clip-rule="evenodd"/><path d="M12.971 1.816A5.23 5.23 0 0114.25 5.25v1.875c0 .207.168.375.375.375H16.5a5.23 5.23 0 013.434 1.279 9.768 9.768 0 00-6.963-6.963z"/>`,
            folder: `<path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-15a3 3 0 00-3 3V18a3 3 0 003 3h15zM1.5 10.146V6a3 3 0 013-3h5.379a2.25 2.25 0 011.59.659l2.122 2.121c.14.141.331.22.53.22H19.5a3 3 0 013 3v1.146A4.483 4.483 0 0019.5 9h-15a4.483 4.483 0 00-3 1.146z"/>`,
            bookmark: `<path fill-rule="evenodd" d="M6.32 2.577a49.255 49.255 0 0111.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 01-1.085.67L12 18.089l-7.165 3.583A.75.75 0 013.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93z" clip-rule="evenodd"/>`,
            bookmarkOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"/>`,
            star: `<path fill-rule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clip-rule="evenodd"/>`,
            sparkles: `<path fill-rule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813A3.75 3.75 0 007.966 7.89l.813-2.846A.75.75 0 019 4.5zM18 1.5a.75.75 0 01.728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 010 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 01-1.456 0l-.258-1.036a2.625 2.625 0 00-1.91-1.91l-1.036-.258a.75.75 0 010-1.456l1.036-.258a2.625 2.625 0 001.91-1.91l.258-1.036A.75.75 0 0118 1.5z" clip-rule="evenodd"/>`,
            flame: `<path fill-rule="evenodd" d="M12.963 2.286a.75.75 0 00-1.071-.136 9.742 9.742 0 00-3.539 6.176 7.547 7.547 0 01-1.705-1.715.75.75 0 00-1.152-.082A9 9 0 1015.68 4.534a7.46 7.46 0 01-2.717-2.248zM15.75 14.25a3.75 3.75 0 11-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 011.925-3.545 3.75 3.75 0 013.255 3.717z" clip-rule="evenodd"/>`,
            bolt: `<path fill-rule="evenodd" d="M14.615 1.595a.75.75 0 01.359.852L12.982 9.75h7.268a.75.75 0 01.548 1.262l-10.5 11.25a.75.75 0 01-1.272-.71l1.992-7.302H3.75a.75.75 0 01-.548-1.262l10.5-11.25a.75.75 0 01.913-.143z" clip-rule="evenodd"/>`,
            landmark: `<path fill-rule="evenodd" d="M11.584 2.376a.75.75 0 01.832 0l9 6a.75.75 0 11-.832 1.248L12 3.901 3.416 9.624a.75.75 0 01-.832-1.248l9-6zM4.5 12a.75.75 0 01.75.75v6.75H3a.75.75 0 000 1.5h18a.75.75 0 000-1.5h-2.25V12.75a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75v6.75h-2.25V12.75a.75.75 0 00-.75-.75h-1.5a.75.75 0 00-.75.75v6.75H8.25V12.75a.75.75 0 00-.75-.75h-3z" clip-rule="evenodd"/>`,
            chart: `<path d="M18.375 2.25c-1.036 0-1.875.84-1.875 1.875v15.75c0 1.035.84 1.875 1.875 1.875h.75c1.035 0 1.875-.84 1.875-1.875V4.125c0-1.036-.84-1.875-1.875-1.875h-.75zM9.75 8.625c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v11.25c0 1.035-.84 1.875-1.875 1.875h-.75a1.875 1.875 0 01-1.875-1.875V8.625zM3 13.125c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v6.75c0 1.035-.84 1.875-1.875 1.875h-.75A1.875 1.875 0 013 19.875v-6.75z"/>`,
            check: `<path fill-rule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clip-rule="evenodd"/>`,
            checkSingle: `<path d="M4.5 12.75l5 5 10-11.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
            checkDouble: `<path d="M1 12.75l5 5 8-9.25" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.5 12.75l5 5 9.5-11" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
            grid: `<path d="M3.375 3C2.339 3 1.5 3.84 1.5 4.875v4.5C1.5 10.41 2.34 11.25 3.375 11.25h4.5c1.036 0 1.875-.84 1.875-1.875v-4.5C9.75 3.839 8.91 3 7.875 3h-4.5zM3.375 12.75c-1.036 0-1.875.84-1.875 1.875v4.5c0 1.035.84 1.875 1.875 1.875h4.5c1.035 0 1.875-.84 1.875-1.875v-4.5c0-1.036-.84-1.875-1.875-1.875h-4.5zM12.75 4.875c0-1.036.84-1.875 1.875-1.875h4.5c1.035 0 1.875.84 1.875 1.875v4.5c0 1.035-.84 1.875-1.875 1.875h-4.5a1.875 1.875 0 01-1.875-1.875v-4.5zM12.75 14.625c0-1.036.84-1.875 1.875-1.875h4.5c1.035 0 1.875.84 1.875 1.875v4.5c0 1.035-.84 1.875-1.875 1.875h-4.5a1.875 1.875 0 01-1.875-1.875v-4.5z"/>`,
            gridOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/>`,
            play: `<path fill-rule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653z" clip-rule="evenodd"/>`,
            pause: `<rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/>`,
            close: `<path fill-rule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clip-rule="evenodd"/>`,
            back: `<path fill-rule="evenodd" d="M11.03 3.97a.75.75 0 010 1.06l-6.22 6.22H21a.75.75 0 010 1.5H4.81l6.22 6.22a.75.75 0 11-1.06 1.06l-7.5-7.5a.75.75 0 010-1.06l7.5-7.5a.75.75 0 011.06 0z" clip-rule="evenodd"/>`,
            chevronDown: `<path fill-rule="evenodd" d="M12.53 16.28a.75.75 0 01-1.06 0l-7.5-7.5a.75.75 0 011.06-1.06L12 14.69l6.97-6.97a.75.75 0 111.06 1.06l-7.5 7.5z" clip-rule="evenodd"/>`,
            lock: `<path fill-rule="evenodd" d="M12 1.5a4.5 4.5 0 00-4.5 4.5v3.75H6.75a2.25 2.25 0 00-2.25 2.25v7.5a2.25 2.25 0 002.25 2.25h10.5a2.25 2.25 0 002.25-2.25v-7.5a2.25 2.25 0 00-2.25-2.25H16.5V6A4.5 4.5 0 0012 1.5zm3 8.25V6a3 3 0 10-6 0v3.75h6z" clip-rule="evenodd"/>`,
            questionBubble: `<defs><mask id="stwID" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M9.9 8.9a2.15 2.15 0 1 1 3.4 1.75c-.75.55-1.3.95-1.3 1.85" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="14.3" r="1.05" fill="#000"/></mask></defs><path mask="url(#stwID)" d="M7 2.5h10A4.5 4.5 0 0 1 21.5 7v6.2a4.5 4.5 0 0 1-4.5 4.5h-5l-4.2 3.5a.7.7 0 0 1-1.15-.54v-3.04A4.5 4.5 0 0 1 2.5 13.2V7A4.5 4.5 0 0 1 7 2.5z"/>`,
            help: `<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M8.6 9.2a3.5 3.5 0 1 1 5.7 2.7c-1.2.9-2.3 1.6-2.3 3.1"/><circle cx="12" cy="19.2" r="1.5"/>`,
            settings: `<path fill-rule="evenodd" d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567l-.091.549a.798.798 0 01-.517.6c-.157.055-.311.116-.463.181a.798.798 0 01-.798-.074l-.453-.324a1.875 1.875 0 00-2.416.2l-.243.243a1.875 1.875 0 00-.2 2.416l.324.453a.798.798 0 01.074.798 6.98 6.98 0 00-.181.463.798.798 0 01-.6.517l-.549.091A1.875 1.875 0 002.25 11.078v.344c0 .917.663 1.699 1.567 1.85l.549.091c.281.047.518.238.6.517.055.157.116.311.181.463a.798.798 0 01-.074.798l-.324.453a1.875 1.875 0 00.2 2.416l.243.243c.648.648 1.67.712 2.416.2l.453-.324a.798.798 0 01.798-.074c.152.065.306.126.463.181.279.082.47.319.517.6l.091.549a1.875 1.875 0 001.85 1.567h.344c.917 0 1.699-.663 1.85-1.567l.091-.549a.798.798 0 01.517-.6c.157-.055.311-.116.463-.181a.798.798 0 01.798.074l.453.324a1.875 1.875 0 002.416-.2l.243-.243a1.875 1.875 0 00.2-2.416l-.324-.453a.798.798 0 01-.074-.798c.065-.152.126-.306.181-.463.082-.279.319-.47.6-.517l.549-.091a1.875 1.875 0 001.567-1.85v-.344a1.875 1.875 0 00-1.567-1.85l-.549-.091a.798.798 0 01-.6-.517 6.98 6.98 0 00-.181-.463.798.798 0 01.074-.798l.324-.453a1.875 1.875 0 00-.2-2.416l-.243-.243a1.875 1.875 0 00-2.416-.2l-.453.324a.798.798 0 01-.798.074 6.98 6.98 0 00-.463-.181.798.798 0 01-.517-.6l-.091-.549a1.875 1.875 0 00-1.85-1.567h-.344zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" clip-rule="evenodd"/>`,
            trash: `<path fill-rule="evenodd" d="M16.5 4.478v.227a48.816 48.816 0 013.878.512.75.75 0 11-.256 1.478l-.209-.035-1.005 13.07a3 3 0 01-2.991 2.77H8.084a3 3 0 01-2.991-2.77L4.087 6.66l-.209.035a.75.75 0 01-.256-1.478A48.567 48.567 0 017.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 013.369 0c1.603.051 2.815 1.387 2.815 2.951zm-6.136-1.452a51.196 51.196 0 013.273 0C14.39 3.05 15 3.684 15 4.478v.113a49.488 49.488 0 00-6 0v-.113c0-.794.609-1.428 1.364-1.452zm-.355 5.945a.75.75 0 10-1.5.058l.347 9a.75.75 0 101.499-.058l-.346-9zm5.48.058a.75.75 0 10-1.498-.058l-.347 9a.75.75 0 001.5.058l.345-9z" clip-rule="evenodd"/>`,
            block: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><line x1="5.8" y1="5.8" x2="18.2" y2="18.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
            scan: `<path d="M4 9V6a2 2 0 012-2h3M20 9V6a2 2 0 00-2-2h-3M4 15v3a2 2 0 002 2h3M20 15v3a2 2 0 01-2 2h-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="9" y="9" width="6" height="6" rx="1"/>`,
            select: `<rect x="3" y="4" width="4.5" height="4.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4.2 6.2l0.9 0.9 1.7-1.7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><line x1="10.5" y1="6.2" x2="21" y2="6.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="10.75" width="4.5" height="4.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="10.5" y1="13" x2="21" y2="13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="17.5" width="4.5" height="4.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="10.5" y1="19.75" x2="21" y2="19.75" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
            upload: `<path fill-rule="evenodd" d="M11.47 2.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 01-1.06 1.06l-3.22-3.22V16.5a.75.75 0 01-1.5 0V4.81L8.03 8.03a.75.75 0 01-1.06-1.06l4.5-4.5zM3 15.75a.75.75 0 01.75.75v2.25a1.5 1.5 0 001.5 1.5h13.5a1.5 1.5 0 001.5-1.5V16.5a.75.75 0 011.5 0v2.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V16.5a.75.75 0 01.75-.75z" clip-rule="evenodd"/>`,
            clip: `<path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94a3 3 0 114.243 4.243L8.552 18.32a1.5 1.5 0 01-2.122-2.122l7.81-7.81" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            menu: `<path fill-rule="evenodd" d="M3 6.75A.75.75 0 013.75 6h16.5a.75.75 0 010 1.5H3.75A.75.75 0 013 6.75zM3 12a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75A.75.75 0 013 12zm0 5.25a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75z" clip-rule="evenodd"/>`,
            dots: `<circle cx="12" cy="5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.35" fill="currentColor" stroke="none"/>`,
            shuffle: `<path d="M4 5h3.6c1 0 1.9.5 2.5 1.4l5.8 8.5c.6.9 1.5 1.4 2.5 1.4H21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 19h3.6c1 0 1.9-.5 2.5-1.4l1-1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.4 6.9c.6-.9 1.5-1.4 2.5-1.4H21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 3l3 2.5-3 2.5M18.5 16l3 2.5-3 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
            trophy: `<path d="M7 4h10v5a5 5 0 01-10 0V4z"/><path d="M5 5.5H3.5a.5.5 0 00-.5.5v.75A2.75 2.75 0 004.75 9.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M19 5.5h1.5a.5.5 0 01.5.5v.75A2.75 2.75 0 0119.25 9.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><rect x="10.75" y="13.5" width="2.5" height="4"/><rect x="8" y="17.5" width="8" height="2" rx="0.6"/>`,
            trending: `<path d="M3 17l6-6 4 4 8-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 7h6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            filter: `<path d="M3.5 5h17M6.5 12h11M10 19h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            pin: `<path fill-rule="evenodd" d="M12 21c-.28 0-.55-.12-.74-.34C10.32 19.5 6 14.28 6 9.75a6 6 0 1112 0c0 4.53-4.32 9.75-5.26 10.91-.19.22-.46.34-.74.34zm0-8.25a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd"/>`,
            dashesShort: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            dashesShortRight: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            menuLines: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            dashesMid: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            dashes: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            listDots: `<circle cx="4" cy="6" r="1.4"/><line x1="8" y1="6" x2="20" y2="6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4" cy="12" r="1.4"/><line x1="8" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4" cy="18" r="1.4"/><line x1="8" y1="18" x2="20" y2="18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
            arrowRight: `<path fill-rule="evenodd" d="M12.97 3.97a.75.75 0 011.06 0l7.5 7.5a.75.75 0 010 1.06l-7.5 7.5a.75.75 0 11-1.06-1.06l6.22-6.22H3a.75.75 0 010-1.5h16.19l-6.22-6.22a.75.75 0 010-1.06z" clip-rule="evenodd"/>`,
            arrowLeft: `<path fill-rule="evenodd" d="M11.03 3.97a.75.75 0 010 1.06L4.81 11.25H21a.75.75 0 010 1.5H4.81l6.22 6.22a.75.75 0 11-1.06 1.06l-7.5-7.5a.75.75 0 010-1.06l7.5-7.5a.75.75 0 011.06 0z" clip-rule="evenodd"/>`,
            flag: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/></g>`,
            download: `<path d="M12 3v10m0 0l4-4m-4 4l-4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            shield: `<path d="M12 2l7 3v5.5c0 5-3 8.7-7 10.5-4-1.8-7-5.5-7-10.5V5l7-3z"/>`,
            idCard: `<path fill-rule="evenodd" d="M4.5 5h15A2.5 2.5 0 0122 7.5v9a2.5 2.5 0 01-2.5 2.5h-15A2.5 2.5 0 012 16.5v-9A2.5 2.5 0 014.5 5zM8 8.2a2 2 0 100 4 2 2 0 000-4zM4.8 16.2c0-1.6 1.7-2.6 3.2-2.6s3.2 1 3.2 2.6v.3H4.8v-.3zM13 9h5.5v1.4H13V9zm0 3h5.5v1.4H13V12z" clip-rule="evenodd"/>`,
            gift: `<rect x="4" y="9.5" width="16" height="10" rx="1"/><rect x="2.5" y="6" width="19" height="4" rx="1"/><rect x="11.1" y="6" width="1.8" height="13.5" fill="white"/><path d="M12 6c-1-3.2-5.2-3-5.2 0h5.2zm0 0c1-3.2 5.2-3 5.2 0H12z"/>`,
            logout: `<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 17l5-5-5-5M21 12H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            theme: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3a9 9 0 000 18V3z"/>`,
            doc: `<path fill-rule="evenodd" d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0016.5 9h-1.875a1.875 1.875 0 01-1.875-1.875V5.25A3.75 3.75 0 009 1.5H5.625z" clip-rule="evenodd"/><path d="M12.971 1.816A5.23 5.23 0 0114.25 5.25v1.875c0 .207.168.375.375.375H16.5a5.23 5.23 0 013.434 1.279 9.768 9.768 0 00-6.963-6.963z"/><path d="M7 13.5h6M7 16.5h6M7 10.5h3" stroke="white" stroke-width="0.8" stroke-linecap="round"/>`,
            crown: `<path d="M3.5 8.5L7 11l5-6 5 6 3.5-2.5-1.4 9.5H4.9L3.5 8.5z"/><rect x="4.9" y="18" width="14.2" height="2.2" rx="0.6"/>`,
            leaf: `<path d="M20 3.5c-9 0-15.5 6-15.5 14 0 1 .1 2 .3 2.6.6.2 1.7.3 2.6.3 8 0 14-6.5 14-15.5 0-.4 0-.9-.1-1.4-.4-.1-.9-.1-1.3 0z"/><path d="M5.5 19.5C9 16 13 12 17.5 7.5" fill="none" stroke="white" stroke-width="1.1" stroke-linecap="round"/>`,
            gem: `<path d="M3 9l3.5-5.5h11L21 9l-9 12L3 9z"/><path d="M3 9h18M8.3 3.5L6.5 9l5.5 12M15.7 3.5L17.5 9 12 21" fill="none" stroke="white" stroke-width="0.7" stroke-linejoin="round"/>`,
            coin: `<ellipse cx="8" cy="5.3" rx="4.3" ry="1.9"/><rect x="3.7" y="5.3" width="8.6" height="12.6"/><ellipse cx="8" cy="17.9" rx="4.3" ry="1.9"/><rect x="3.7" y="8.2" width="8.6" height="0.9" fill="white"/><rect x="3.7" y="11.2" width="8.6" height="0.9" fill="white"/><rect x="3.7" y="14.2" width="8.6" height="0.9" fill="white"/><circle cx="15.3" cy="15.3" r="6.7" fill="white"/><circle cx="15.3" cy="15.3" r="5.7"/><path d="M15.3 11.3v8.4M13.2 13.4c0-1.05.95-1.9 2.4-1.9s2.4.75 2.4 1.7c0 2.15-4.8 1.1-4.8 3.25 0 .95.95 1.7 2.4 1.7s2.4-.85 2.4-1.9" fill="none" stroke="white" stroke-width="1.3" stroke-linecap="round"/>`,
            copy: `<rect x="8.25" y="8.25" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.75 8.25V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v8.25A1.5 1.5 0 006 15.75h2.25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            paperclip: `<path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32a1.5 1.5 0 01-2.122-2.121l7.693-7.693" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            alertTriangle: `<path d="M12 9v3.75m0 3h.008v.008H12v-.008zM9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            rocket: `<path d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 0014.63 6.63m.96 7.74a14.98 14.98 0 01-7.74.96m6.78-8.7a6 6 0 00-7.38 5.84H9.7m0 0a5.98 5.98 0 01-.94 3.14m.94-3.14a5.98 5.98 0 00-3.14.94m0 0a6.01 6.01 0 00-1.64 3.7 6.01 6.01 0 003.7-1.64" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
            tap: `<path d="M8.25 12V6.75a1.5 1.5 0 013 0v3.75m0-.75V5.25a1.5 1.5 0 013 0v5.25m0-3.75v2.25a1.5 1.5 0 013 0v3.75m-9 .75v2.25a6 6 0 006 6 6 6 0 006-6v-2.25M8.25 12l-1.72-1.72a1.5 1.5 0 00-2.42 1.77l2.2 3.7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
            micOff: `<path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z"/><path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z"/><path d="M4 4l16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
            square: `<rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
            penTool: `<path d="M16.862 4.487a2.1 2.1 0 113.033 2.902L7.5 19.789l-4 1 1-4L16.862 4.487z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.3 7.05l2.65 2.65" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            circle: `<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
            lineTool: `<line x1="5" y1="19" x2="19" y2="5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            textT: `<path d="M4 5h16M12 5v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            // Whiteboard text tool: a serif T in a text-box frame so it reads as "add a text box".
            textTool: `<path d="M4 8V6.5A2.5 2.5 0 016.5 4H8M16 4h1.5A2.5 2.5 0 0120 6.5V8M20 16v1.5a2.5 2.5 0 01-2.5 2.5H16M8 20H6.5A2.5 2.5 0 014 17.5V16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.4 10V8.4h7.2V10M12 8.4v7.2M10.4 15.6h3.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
            // Comment / send-a-message: a chat bubble holding two lines of text
            commentText: `<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
            // Mute everyone: a mic with a slash and a small group-sound arc
            muteAll: `<path d="M9.5 4.6a3 3 0 016 0v5.2L9.5 3.8v.8z"/><path d="M6.4 11.2v.8a5.6 5.6 0 009.4 4.1M18 11.2v.8c0 .5-.06.98-.17 1.45M12.5 18v2.5h3.2a.75.75 0 010 1.5H8.8a.75.75 0 010-1.5H12V18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M3.6 3.6l16.8 16.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            eraser: `<rect x="5" y="11" width="14" height="7" rx="1.5" transform="rotate(-20 12 12)" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
            undo: `<path d="M8 7L4 11l4 4M4 11h9a6 6 0 110 12h-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
            monitor: `<rect x="2.5" y="4" width="19" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><line x1="8" y1="21" x2="16" y2="21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><line x1="12" y1="17" x2="12" y2="21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
            thumbsUp: `<path d="M2 9.75A1.25 1.25 0 013.25 8.5a1.25 1.25 0 011.25 1.25v7.5a1.25 1.25 0 11-2.5 0v-7.5zM12 4.5V3.2c0-.268.14-.526.395-.607A2 2 0 0115 4.5c0 .995-.182 1.948-.514 2.826-.204.54.166 1.174.744 1.174h2.52c1.243 0 2.261.99 2.317 2.23.045.7.023 1.4-.068 2.09-.15 1.13-1.12 1.93-2.26 1.93h-5.286c-.591 0-1.176-.104-1.719-.302L9 13.56V6.19l1.28-.495a4.5 4.5 0 001.72-1.195z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`,
            clap: `<path d="M9.5 4l-3 5.2a1.4 1.4 0 002.4 1.5L11 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 4l3 5.2a1.4 1.4 0 01-2.4 1.5L13 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 12.5c-.5 3 1.2 6.2 5.5 7.5 4.3-1.3 6-4.5 5.5-7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            laugh: `<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.3"/><path d="M17.6 12.8a5.6 5.6 0 0 1-11.2 0z"/><path d="M8.8 8.9h.01M15.2 8.9h.01"/></g>`,
            wow: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="1.1"/><circle cx="15" cy="10" r="1.1"/><ellipse cx="12" cy="15.2" rx="2.1" ry="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
            party: `<path d="M4.5 19.5l3.2-9.8 6.6 6.6-9.8 3.2z"/><path d="M10.5 8L12 4.5M14.5 10.7l3.7-1.8M7.3 5.2L5.7 3.5M18.2 6.8l1.8-1M5.3 12.2l-1.8.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
            volume: `<path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06z"/><path d="M18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 8.25 8.25 0 000-11.668.75.75 0 010-1.06z"/><path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z"/>`,
            volumeOff: `<path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06z"/><path d="M17.78 9.22a.75.75 0 10-1.06 1.06L18.44 12l-1.72 1.72a.75.75 0 101.06 1.06L19.5 13.06l1.72 1.72a.75.75 0 101.06-1.06L20.56 12l1.72-1.72a.75.75 0 00-1.06-1.06L19.5 10.94l-1.72-1.72z"/>`,
            eye: `<path d="M1.6 10.9A11.1 11.1 0 0 1 22.4 10.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M14.86 7.57A6.9 6.9 0 1 0 18.22 10.86A2.6 2.6 0 0 1 14.86 7.57Z" fill="currentColor" stroke="none"/>`,
            eyeOff: `<path d="M3.53 2.47a.75.75 0 00-1.06 1.06l18 18a.75.75 0 101.06-1.06l-18-18zM22.676 12.553a11.249 11.249 0 01-2.631 4.31l-3.099-3.099a5.25 5.25 0 00-6.71-6.71L7.759 4.577a11.217 11.217 0 014.242-.827c4.97 0 9.185 3.223 10.675 7.69.12.362.12.752 0 1.113z"/><path d="M15.75 12c0 .18-.013.357-.037.53l-4.244-4.243A3.75 3.75 0 0115.75 12zM12.53 15.713l-4.243-4.244a3.75 3.75 0 004.243 4.243z"/><path d="M6.75 12c0-.619.107-1.213.304-1.764l-3.1-3.1a11.25 11.25 0 00-2.63 4.31c-.12.362-.12.752 0 1.114 1.489 4.467 5.704 7.69 10.675 7.69 1.5 0 2.933-.294 4.242-.827l-2.477-2.477A3.75 3.75 0 016.75 12z"/>`,
            homeOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/>`,
            briefcaseOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0"/>`,
            checkOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.5l4.75 4.75L19.5 6.5"/>`,
            chartOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M6 20v-5M12 20V5M18 20v-9"/>`,
            uploadOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>`,
            bookOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"/>`,
            commentOutline: `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/></g>`,
            plusOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/>`,
            addGlimpseOutline: `<circle cx="12" cy="12" r="9" stroke-dasharray="2.6 2.6"/><path stroke-linecap="round" d="M12 7.75v8.5M7.75 12h8.5"/>`,
            bellOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"/>`,
            trendingOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18L9 11.25l4.306 4.306a11.95 11.95 0 015.814-5.518l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941"/>`,
            settingsOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>`,
            userOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>`,
            folderOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0v6a2.25 2.25 0 002.25 2.25h15a2.25 2.25 0 002.25-2.25v-6m-19.5 0V6A2.25 2.25 0 014.5 3.75h4.372c.516 0 .966.351 1.091.852l.632 2.528c.124.5.574.852 1.09.852H19.5A2.25 2.25 0 0121.75 9.75v3"/>`,
            editOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/>`,
            botOutline: `<g transform="translate(12,12) scale(1.15) translate(-12,-12)"><rect x="5" y="9" width="14" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="10.25" y="3" width="3.5" height="4" rx="1.75" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="4.5" r="1.1" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="9.2" cy="14" r="1.3" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="14.8" cy="14" r="1.3" fill="none" stroke="currentColor" stroke-width="1.2"/><line x1="8.5" y1="17.2" x2="15.5" y2="17.2" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><rect x="2.3" y="12.5" width="1.8" height="3.5" rx="0.9" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="19.9" y="12.5" width="1.8" height="3.5" rx="0.9" fill="none" stroke="currentColor" stroke-width="1.2"/></g>`,
            bulbOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-2.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75-7.478a3.75 3.75 0 10-3.75 6.5v.478m3.75-6.978a3.75 3.75 0 00-3.75 0m3.75 0v1m-3.75-1v1m-1.243 5.7c-.85-.493-1.507-1.333-1.507-2.316a5.25 5.25 0 1110.5 0c0 .983-.658 1.823-1.507 2.316M9.75 21h4.5"/>`,
            videoClip: `<rect x="2" y="5" width="20" height="14" rx="2.5"/><rect x="7" y="7.4" width="10" height="9.2" rx="1.4" fill="white"/><rect x="3.1" y="6.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="3.1" y="9.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="3.1" y="12.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="3.1" y="15.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="19.4" y="6.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="19.4" y="9.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="19.4" y="12.6" width="1.5" height="1.5" rx="0.3" fill="white"/><rect x="19.4" y="15.6" width="1.5" height="1.5" rx="0.3" fill="white"/><path d="M10.3 9.8l4 2.2-4 2.2z"/>`,
            photoFrame: `<path fill-rule="evenodd" d="M4 4.75A1.75 1.75 0 015.75 3h13A1.75 1.75 0 0120.5 4.75v9.5a1.75 1.75 0 01-1.75 1.75H9.1L4.7 20.1a.85.85 0 01-1.45-.6V4.75zM8.6 8.6a1.35 1.35 0 100-2.7 1.35 1.35 0 000 2.7zm-2.85 5.4h11.5v-1.15l-3.4-4.15-3.35 3.9-2.05-1.65-2.7 3.05v-.0z" clip-rule="evenodd"/>`,
            cartOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"/>`,
            codeOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"/>`,
            foodOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M7 3v8M4 3v5a3 3 0 006 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/>`,
            graduateOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"/>`,
            brushOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42"/>`,
            shirtOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 01-8 0z"/>`,
            rocketOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.63 8.41m5.96 5.96a14.926 14.926 0 01-5.84 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>`,
            laptopOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M4.5 6.75A1.5 1.5 0 016 5.25h12a1.5 1.5 0 011.5 1.5v8.25h-15V6.75zM2.25 18.75h19.5"/>`,
            buildingOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"/>`,
            heartPulseOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"/>`,
            moneyOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"/>`,
            leafOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M5 19c0-8 5-14 15-15 0 10-6 15-14 15M5 19c1-4 4-7 8-9M5 19v2"/>`,
            filmOutline: `<rect x="3" y="5" width="18" height="14" rx="2.5"/><path stroke-linejoin="round" d="M10.5 9.5l4 2.5-4 2.5z"/>`,
            homeKeyOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/>`,
            truckOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.125-.504 1.125-1.125v-4.875c0-.621-.504-1.125-1.125-1.125H18.75m-1.5 6.75h-3.75m0 0V6.75c0-.621-.504-1.125-1.125-1.125h-9.75c-.621 0-1.125.504-1.125 1.125v7.5m0 0h9m0-9v9"/>`,
            dotsCircleOutline: `<circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-width="2.4" d="M8 12h.01M12 12h.01M16 12h.01"/>`,
            phoneMoneyOutline: `<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path stroke-linecap="round" d="M11 18.5h2"/>`,
            bankOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 3L3 8.25h18L12 3zM5.25 10.5v7.5M9.75 10.5v7.5M14.25 10.5v7.5M18.75 10.5v7.5M3.75 20.25h16.5"/>`,
            walletOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"/>`,
            pushpinOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M9 3.5h6l-.8 5.2 3.3 3.3H6.5l3.3-3.3zM12 12v8.5"/>`,
            tagOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3zM6 6h.008v.008H6V6z"/>`,
            helpCircleOutline: `<path stroke-linecap="round" stroke-linejoin="round" d="M8.6 9.2a3.5 3.5 0 115.7 2.7c-1.2.9-2.3 1.6-2.3 3.1M12 19.4h.008v.008H12z"/>`,
          };
          const isOutline = /Outline$/.test(type);
          const viewBoxOverrides = { phoneHangup: '0 -5.82 24 24' };
          const vb = viewBoxOverrides[type] || '0 0 24 24';
          const attrs = isOutline ? `viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.6"` : `viewBox="${vb}" fill="currentColor"`;
          let body = paths[type] || paths.user;
          if (body.indexOf('stwID') !== -1) { window.__stwN = (window.__stwN || 0) + 1; body = body.replace(/stwID/g, 'stw' + window.__stwN); }
          return `<svg ${attrs} class="${cls}">${body}</svg>`;
        }
        function silhouetteIcon(type, cls){ return Icon(type, cls); }

        // Bottom nav icons: every tab draws a thin line icon (.ni-line) and a solid silhouette (.ni-solid).
        // CSS shows the silhouette only on the selected tab (.nav-on), see styles.css.
        const NAV_LINE_PATHS = {
          feed: `<path d="M5.5 4H16v14.5a1.5 1.5 0 001.5 1.5h-12A1.5 1.5 0 014 18.5v-13A1.5 1.5 0 015.5 4z"/><path d="M16 9h2.5A1.5 1.5 0 0120 10.5v8a1.5 1.5 0 01-1.5 1.5M7.5 8h5M7.5 11.5h5M7.5 15h3"/>`,
          bulb: `<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>`,
          messages: `<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>`,
          layers: `<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8 12 3.5zM3.5 12.5l8.5 4.5 8.5-4.5M3.5 16.5l8.5 4.5 8.5-4.5"/>`,
          desk: `<path d="M3 5.6A2 2 0 015 3.6h14a2 2 0 012 2V15a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 14h12.2V3.6M6.2 7.4h5.6M6.2 10.4h3.2M18.2 7v4.6M8.5 20.5h7"/>`
        };
        const NAV_SOLID_PATHS = {
          feed: `<path fill-rule="evenodd" d="M5.5 4H16v14.5a1.5 1.5 0 001.5 1.5h-12A1.5 1.5 0 014 18.5v-13A1.5 1.5 0 015.5 4zM7.5 7.25h5v1.5h-5zM7.5 10.75h5v1.5h-5zM7.5 14.25h3v1.5h-3z"/><path d="M16 9h2.5A1.5 1.5 0 0120 10.5v8a1.5 1.5 0 01-1.5 1.5h-1A1.5 1.5 0 0116 18.5z"/>`,
          bulb: `<path d="M12 2.5a6.5 6.5 0 00-3.9 11.7c.5.4.9 1 .9 1.7V17h6v-1.1c0-.7.4-1.3.9-1.7A6.5 6.5 0 0012 2.5z"/><rect x="9.5" y="18" width="5" height="1.6" rx=".8"/><rect x="10.3" y="20.4" width="3.4" height="1.6" rx=".8"/>`,
          messages: `<path fill-rule="evenodd" d="M6 4h12a3 3 0 013 3v8a3 3 0 01-3 3h-5.1l-3.4 2.85a.6.6 0 01-.98-.46V18H6a3 3 0 01-3-3V7a3 3 0 013-3zM7.8 8.65h8.4v1.5H7.8zM7.8 12.05h5.2v1.5H7.8z"/>`,
          layers: `<path d="M12 2.5l9.5 5-9.5 5-9.5-5z"/><path d="M2.5 10.3L12 15.3l9.5-5V12L12 17l-9.5-5z"/><path d="M2.5 14.8l9.5 5 9.5-5v1.7l-9.5 5-9.5-5z"/>`,
          desk: `<path fill-rule="evenodd" d="M3.8 2.8h16.4a1.6 1.6 0 011.6 1.6v11.6a1.6 1.6 0 01-1.6 1.6H3.8A1.6 1.6 0 012.2 16v-.9h15V4.1h-.9v9.8H2.2V4.4a1.6 1.6 0 011.6-1.6zM5.75 6.35h7a0.65 0.65 0 0 1 0 1.3h-7a0.65 0.65 0 0 1 0 -1.3zM5.75 8.85h4.1a0.65 0.65 0 0 1 0 1.3h-4.1a0.65 0.65 0 0 1 0 -1.3zM18.3 5.1a.5.5 0 01.5.5v7.7a.5.5 0 01-1 0V5.6a.5.5 0 01.5-.5z"/><path d="M8.3 19.3h7.4a.8.8 0 01.8.8v1.1H7.5v-1.1a.8.8 0 01.8-.8z"/>`,
          briefcase: `<path fill-rule="evenodd" d="M7.5 5.25a3 3 0 013-3h3a3 3 0 013 3v.205c.933.085 1.857.197 2.774.334 1.454.218 2.476 1.483 2.476 2.917v3.033c0 1.211-.734 2.352-1.936 2.752A24.726 24.726 0 0112 15.75c-2.73 0-5.357-.442-7.814-1.259-1.202-.4-1.936-1.541-1.936-2.752V8.706c0-1.434 1.022-2.7 2.476-2.917A48.814 48.814 0 017.5 5.455V5.25zm7.5 0v.09a49.488 49.488 0 00-6 0v-.09a1.5 1.5 0 011.5-1.5h3a1.5 1.5 0 011.5 1.5zm-3 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clip-rule="evenodd"/><path d="M3 18.4v-2.796a4.3 4.3 0 00.713.31A26.226 26.226 0 0012 17.25c2.892 0 5.68-.468 8.287-1.335.252-.084.49-.189.713-.311V18.4c0 1.452-1.047 2.728-2.523 2.923-2.12.282-4.282.427-6.477.427a49.19 49.19 0 01-6.477-.427C4.047 21.128 3 19.852 3 18.4z"/>`,
          comment: `<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>`,
          edit: `<path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-8.4 8.4a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32l8.4-8.4z"/><path d="M5.25 5.25a3 3 0 00-3 3v10.5a3 3 0 003 3h10.5a3 3 0 003-3V13.5a.75.75 0 00-1.5 0v5.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5V8.25a1.5 1.5 0 011.5-1.5h5.25a.75.75 0 000-1.5H5.25z"/>`
        };
        function navSolidIcon(type, cls){
          if (NAV_SOLID_PATHS[type]) return `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="currentColor" aria-hidden="true" focusable="false">${NAV_SOLID_PATHS[type]}</svg>`;
          return Icon(type, cls);
        }
        function navLineIcon(type, cls){
          if (NAV_LINE_PATHS[type]) return `<svg viewBox="0 0 24 24" class="${cls || ''}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${NAV_LINE_PATHS[type]}</svg>`;
          return Icon(type, cls);
        }
        function NavIcon(lineType, solidType, cls){
          const c = cls ? cls + ' ' : '';
          return navLineIcon(lineType, c + 'ni-line') + navSolidIcon(solidType, c + 'ni-solid');
        }

        // Outline (stroke-only) versions of the icons used by notifications, so notification
        // badges read as line icons everywhere (Notifications, Notice Board, class notifications)
        const NOTIF_OUTLINE_ICONS = {
          gift: '<rect x="3" y="8" width="18" height="4" rx="1.2"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/><path d="M12 8v13"/><path d="M12 8C10.6 4 6.4 4.2 7 6.6c.4 1.5 3 1.4 5 1.4zM12 8c1.4-4 5.6-3.8 5-1.4-.4 1.5-3 1.4-5 1.4z"/>',
          video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
          doc: '<path d="M7 3h7l5 5v11a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
          bell: '<path d="M6 9a6 6 0 1112 0c0 4.5 1.5 6 2 7H4c.5-1 2-2.5 2-7z"/><path d="M10 19.5a2 2 0 004 0"/>',
          users: '<defs><mask id="stwID" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M3.7 15.6H6.4C9.8 15.6 12 13.2 12 8.9" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></mask></defs><circle cx="3.6" cy="8.2" r="3.5" fill="currentColor" fill-opacity=".4"/><circle cx="20.4" cy="8.2" r="3.5" fill="currentColor" fill-opacity=".7"/><path d="M3.7 15.6H6.4C9.8 15.6 12 13.2 12 8.9" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="6" stroke-linecap="round"/><path d="M20.3 15.6H17.6C14.2 15.6 12 13.2 12 8.9" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/><path d="M20.3 15.6H17.6C14.2 15.6 12 13.2 12 8.9" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" mask="url(#stwID)"/>',
          user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5"/>',
          personPlus: '<g transform="translate(0 2.3)"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8H5a3 3 0 000 6h5.5a3 3 0 003-3"/><path opacity=".5" d="M10.5 11a3 3 0 013-3h3a3 3 0 010 6h-3"/></g><path opacity=".8" d="M14.4 15.1h3.2v2.9z" fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round"/><path d="M21.3 2.8v4.4M19.1 5h4.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></g>',
          help: '<path d="M8.6 9.2a3.5 3.5 0 115.7 2.7c-1.2.9-2.3 1.6-2.3 3.1M12 19.4h.01"/>',
          edit: '<path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z"/><path d="M14.5 7.5l3 3"/>',
          clip: '<path d="M18.4 12.7l-7.7 7.7a4.5 4.5 0 01-6.4-6.4l10.9-10.9a3 3 0 014.3 4.3L8.6 18.3a1.5 1.5 0 01-2.1-2.1l7.7-7.7"/>',
          chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
          flag: '<circle cx="12" cy="12" r="9.2"/><path d="M12 7.4v5.4"/><path d="M12 16.4h.01"/>',
          lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
          pin: '<path d="M9 3h6l-1 6 3 3v1.5H7V12l3-3zM12 13.5V21"/>',
          check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
          trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
          heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.6a4.3 4.3 0 017.5 2.2C19.5 15.4 12 20 12 20z"/>',
          thumbsUp: '<path d="M7 11v9H4v-9zM7 11l4-7c1.7 0 2.5 1.2 2.2 2.7L12.7 10H19a2 2 0 012 2.4l-1.2 6A2.5 2.5 0 0117.4 20H7"/>',
          handRaised: '<path d="M4.5 15V10a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0V6.5a1.5 1.5 0 0 1 3 0v5l1.6-1.9a1.5 1.5 0 0 1 2.3 1.9L18.5 16c-1 2.6-2.6 5-6 5s-5.2-1.4-6.4-3.3z"/><path d="M7.5 10v2M10.5 6v5M13.5 6.5v4.5"/>',
          party: '<path d="M4 20l4-12 8 8zM14 5l.5 2M18 8l2-.5M17 3.5v2"/>',
          clap: '<path d="M7 13l3-5.5a1.4 1.4 0 012.4 1.4L11 11.5l3.5-2a1.4 1.4 0 011.4 2.4L12 15l5-2a1.4 1.4 0 011 2.6L12 19.5a6 6 0 01-7-2.3z"/>',
          wow: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="15.5" r="1.8"/><path d="M9 9.5h.01M15 9.5h.01"/>',
          laugh: '<circle cx="12" cy="12" r="9"/><path d="M8 13.5c1 2.4 7 2.4 8 0zM9 9.5h.01M15 9.5h.01"/>'
        };
        function NotifIcon(type, cls){
          if (type === 'handRaised') return handRaisedImg(cls);
          if (type === 'like') return likeIconHtml(false, cls || 'w-5 h-5');
          const path = NOTIF_OUTLINE_ICONS[type];
          if (!path) return Icon(type, cls);
          if (type === 'users') return Icon('users', cls);
          return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
        }

        function IconBold(type, cls){
          if (type === 'handRaised') return handRaisedImg(cls);
          if (MENU_ICONS[type]) return menuIconSvg(type, cls);
          const boldPaths = {
            back: `<path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
            plus: `<line x1="12" y1="4" x2="12" y2="20" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            dots: `<circle cx="12" cy="5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.35" fill="currentColor" stroke="none"/>`,
            settings: `<path fill-rule="evenodd" d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567l-.091.549a.798.798 0 01-.517.6c-.157.055-.311.116-.463.181a.798.798 0 01-.798-.074l-.453-.324a1.875 1.875 0 00-2.416.2l-.243.243a1.875 1.875 0 00-.2 2.416l.324.453a.798.798 0 01.074.798 6.98 6.98 0 00-.181.463.798.798 0 01-.6.517l-.549.091A1.875 1.875 0 002.25 11.078v.344c0 .917.663 1.699 1.567 1.85l.549.091c.281.047.518.238.6.517.055.157.116.311.181.463a.798.798 0 01-.074.798l-.324.453a1.875 1.875 0 00.2 2.416l.243.243c.648.648 1.67.712 2.416.2l.453-.324a.798.798 0 01.798-.074c.152.065.306.126.463.181.279.082.47.319.517.6l.091.549a1.875 1.875 0 001.85 1.567h.344c.917 0 1.699-.663 1.85-1.567l.091-.549a.798.798 0 01.517-.6c.157-.055.311-.116.463-.181a.798.798 0 01.798.074l.453.324a1.875 1.875 0 002.416-.2l.243-.243a1.875 1.875 0 00.2-2.416l-.324-.453a.798.798 0 01-.074-.798c.065-.152.126-.306.181-.463.082-.279.319-.47.6-.517l.549-.091a1.875 1.875 0 001.567-1.85v-.344a1.875 1.875 0 00-1.567-1.85l-.549-.091a.798.798 0 01-.6-.517 6.98 6.98 0 00-.181-.463.798.798 0 01.074-.798l.324-.453a1.875 1.875 0 00-.2-2.416l-.243-.243a1.875 1.875 0 00-2.416-.2l-.453.324a.798.798 0 01-.798.074 6.98 6.98 0 00-.463-.181.798.798 0 01-.517-.6l-.091-.549a1.875 1.875 0 00-1.85-1.567h-.344zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" clip-rule="evenodd"/>`,
            trending: `<path d="M3 17l6-6 4 4 8-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 7h6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            dashesShortRight: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            menuLines: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            dashesMid: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            dashes: `<line x1="5" y1="6.5" x2="19" y2="6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="12" x2="13" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="5" y1="17.5" x2="19" y2="17.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            filter: `<path d="M3.5 5h17M6.5 12h11M10 19h4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
            listDots: `<circle cx="4" cy="6" r="1.7"/><line x1="8" y1="6" x2="20" y2="6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="4" cy="12" r="1.7"/><line x1="8" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="4" cy="18" r="1.7"/><line x1="8" y1="18" x2="20" y2="18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
            close: `<path d="M5.47 5.47L18.53 18.53M18.53 5.47L5.47 18.53" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
            check: `<path d="M4.5 12.5l4.75 4.75L19.5 6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            home: `<path d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            briefcase: `<path d="M20.25 8.25v9a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25v-9M20.25 8.25A2.25 2.25 0 0018 6h-3V4.5A1.5 1.5 0 0013.5 3h-3A1.5 1.5 0 009 4.5V6H6a2.25 2.25 0 00-2.25 2.25M20.25 8.25v.373a4.505 4.505 0 01-1.988 3.737c-2.523 1.694-5.79 2.64-9.262 2.64s-6.74-.946-9.262-2.64A4.505 4.505 0 011.75 8.623V8.25M15 6V4.5A1.5 1.5 0 0013.5 3h-3A1.5 1.5 0 009 4.5V6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            book: `<path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            comment: `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/></g>`,
            bell: `<path d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            folder: `<path d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-19.5 0v6a2.25 2.25 0 002.25 2.25h15a2.25 2.25 0 002.25-2.25v-6m-19.5 0V6.75A2.25 2.25 0 014.5 4.5h4.379a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H19.5a2.25 2.25 0 012.25 2.25v.75" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            edit: `<path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            bot: `<path d="M9.75 3v2.25M14.25 3v2.25M5.25 9.75h13.5M5.25 9.75A2.25 2.25 0 003 12v6a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 18v-6a2.25 2.25 0 00-2.25-2.25M5.25 9.75V9a2.25 2.25 0 012.25-2.25h9A2.25 2.25 0 0118.75 9v.75M9 15.75h.008v.008H9v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM14.625 15.75h.008v.008h-.008v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            compass: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.3 8.7l-1.9 4.7-4.7 1.9 1.9-4.7 4.7-1.9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
            graduationCap: `<path d="M4.26 10.15a60.4 60.4 0 00-.49 6.34A48.6 48.6 0 0012 20.9a48.6 48.6 0 018.23-4.4 60.4 60.4 0 00-.49-6.35m-15.48 0a50.6 50.6 0 00-2.66-.82A59.9 59.9 0 0112 3.5a59.9 59.9 0 0110.4 5.83c-.9.25-1.78.52-2.66.82m-15.48 0A50.7 50.7 0 0112 13.49a50.7 50.7 0 017.74-3.34M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.67A55.4 55.4 0 0112 8.44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            bookStack: `<rect x="3" y="7.4" width="4.4" height="13.1" rx="0.9"/><rect x="9.1" y="5" width="4.4" height="15.5" rx="0.9"/><rect x="15" y="7.3" width="4.7" height="13.2" rx="0.9" transform="rotate(11 17.35 13.9)"/>`,
            user: `<path d="M12 12.5c2.9 0 5.25-2.35 5.25-5.25S14.9 2 12 2 6.75 4.35 6.75 7.25 9.1 12.5 12 12.5zm0 2.5c-3.87 0-9 1.94-9 5.25V22h18v-1.75c0-3.31-5.13-5.25-9-5.25z"/>`,
          };
          return `<svg viewBox="0 0 24 24" fill="currentColor" class="${cls}">${boldPaths[type] || ''}</svg>`;
        }

        // Caption under a glimpse: centred when short, 2 lines + bold "Read more" when long (tap to open / close)
        function glimpseCaptionHTML(text, id, mine){
          const t = String(text || '');
          const long = t.length > 90 || (t.match(/\n/g) || []).length >= 2;
          const al = long ? 'left' : 'center';
          // Long captions show two lines, then "... Read more" at the end of line 2 (the "Read more"
          // floats to the right of the second line, so it is never clipped away with the text)
          const more = long ? '<span data-more style="float:right;clear:right;margin-top:1.35em;padding-left:0.3em;white-space:nowrap;"><span data-ell style="display:none;">&hellip; </span><b>Read more</b></span>' : '';
          return `<div id="${id}" data-long="${long ? '1' : '0'}" data-mine="${mine ? '1' : '0'}" ${long ? `onclick="toggleGlimpseCaption('${id}')"` : ''} class="text-white gv-caption" style="text-align:${al};word-break:break-word;white-space:pre-wrap;${long ? 'pointer-events:auto;cursor:pointer;display:block;overflow:hidden;max-height:2.7em;' : ''}">${more}${escapeHtml(t)}</div>`;
        }
        // Show the "..." before "Read more" only when the caption really is cut off
        function glimpseFitCaption(id){
          const el = document.getElementById(id);
          if (!el || el.dataset.long !== '1') return;
          const ell = el.querySelector('[data-ell]');
          if (ell) ell.style.display = (el.scrollHeight > el.clientHeight + 1) ? 'inline' : 'none';
        }
        function toggleGlimpseCaption(id){
          const el = document.getElementById(id); if (!el) return;
          const open = el.dataset.open === '1';
          el.dataset.open = open ? '0' : '1';
          const more = el.querySelector('[data-more]');
          if (open) {
            el.style.display = 'block'; el.style.maxHeight = '2.7em'; el.style.overflowY = 'hidden';
            if (more) more.style.display = '';
            if (el.dataset.mine === '1') { if (typeof resumeMyGlimpseBar === 'function') resumeMyGlimpseBar(); } else if (typeof resumeCurrentStoryTimer === 'function') resumeCurrentStoryTimer();
          } else {
            el.style.display = 'block'; el.style.maxHeight = '40vh'; el.style.overflowY = 'auto';
            if (more) more.style.display = 'none';
            if (el.dataset.mine === '1') { if (typeof pauseMyGlimpseBar === 'function') pauseMyGlimpseBar(); } else if (typeof pauseStoryTimer === 'function') pauseStoryTimer();
          }
        }

        // ---- Story bubble strip + viewer navigation ----
        function storyBubble(s){
          if (s.mine) {
            // Self-heal on every render (tab switches, feed refreshes, etc.), not just on sign-in
            if (typeof purgeExpiredGlimpses === 'function') purgeExpiredGlimpses();
            const postedGlimpses = (typeof myGlimpses !== 'undefined') ? myGlimpses.filter(g => !g.failed) : [];
            const hasGlimpse = postedGlimpses.length > 0;
            const mineRingBg = !hasGlimpse ? 'rgba(10,37,64,0.16)' : (myGlimpsesViewed ? '#d1d5db' : '#1e90ff');
            const openMine = hasGlimpse ? `viewMyGlimpse(${postedGlimpses[0].id})` : 'openMyGlimpses()';
            return `
              <div class="flex flex-col items-center gap-1.5 flex-shrink-0 w-20">
                <div class="relative">
                  <button onclick="${openMine}" class="gl-ring w-20 h-20 rounded-full overflow-hidden flex items-center justify-center" style="padding:1.5px;background:${mineRingBg};">
                    <div class="ph-av w-full h-full rounded-full overflow-hidden flex items-center justify-center border-2 border-white" style="color:${NAVY};background:rgba(10,37,64,0.14);">${profileData.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(profileData.photo))}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><div class="w-full h-full items-center justify-center" style="display:none;">${avFace(avMe(), s.icon, 'w-9 h-9')}</div>` : avFace(avMe(), s.icon, 'w-9 h-9')}</div>
                  </button>
                  <button onclick="event.stopPropagation(); openMyGlimpses()" title="Add to your glimpse" class="absolute z-10 rounded-full flex items-center justify-center shadow" style="top:0;left:0;width:1.5rem;height:1.5rem;box-sizing:border-box;color:${NAVY};background:#ffffff;border:3px solid #ffffff;">${Icon('plus','w-3 h-3')}</button>
                </div>
                <button onclick="${openMine}" class="text-xs font-semibold text-gray-800 truncate w-20 text-center">${escapeHtml(s.name)}</button>
              </div>`;
          }
          const ringStyle = s.viewed ? 'padding:1.5px;background:#d1d5db;' : 'padding:1.5px;background:#1e90ff;';
          // A broken/expired profile-photo URL used to just leave the whole circle showing the
          // browser's default broken-image icon on a transparent background
          return `
            <button onclick="viewStory('${s.id}')" class="flex flex-col items-center gap-1.5 flex-shrink-0 w-20">
              <div class="gl-ring w-20 h-20 rounded-full" style="${ringStyle}">
                <div class="w-full h-full rounded-full ${s.bg} flex items-center justify-center border-2 border-white overflow-hidden">${s.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(s.photo))}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><div class="w-full h-full items-center justify-center" style="display:none;">${avFace(s.name, s.icon, 'w-9 h-9 ' + (s.iconClass||''))}</div>` : avFace(s.name, s.icon, 'w-9 h-9 ' + (s.iconClass||''))}</div>
              </div>
              <div class="text-xs font-semibold text-gray-800 truncate w-20 text-center">${escapeHtml(s.name)}</div>
            </button>`;
        }

        const STORY_ITEM_DURATION_MS = 60000;   // the most a video can take, until its real length is known
        const GLIMPSE_STILL_MS = 20000;         // pictures and text glimpses move on after 20 seconds
        // Icons + time label used by both glimpse viewers (status-style layout)
        const GV_SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
        const GV_ICONS = {
          back: GV_SVG_OPEN + '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
          dots: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.35" fill="currentColor" stroke="none"/></svg>',
          repost: GV_SVG_OPEN + '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
          heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="miter" stroke-miterlimit="4" aria-hidden="true"><path d="M3.76 20.92A1.62 1.62 0 0 1 2.14 19.30L2.14 11.76A1.62 1.62 0 0 1 3.76 10.14L4.99 10.14A1.55 1.55 0 0 1 6.55 11.69L6.55 19.19A2.29 2.29 0 0 0 8.84 21.48L17.93 21.48Q20.29 21.48 20.63 19.30L21.82 11.69Q21.82 9.22 19.39 9.22L14.49 9.22L14.49 5.46Q14.49 2.54 12.08 2.54L10.98 2.81L10.98 6.25Q10.98 8.16 8.93 9.62"/></svg>',
          heartFilled: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="miter" stroke-miterlimit="4" aria-hidden="true"><path d="M3.76 20.92A1.62 1.62 0 0 1 2.14 19.30L2.14 11.76A1.62 1.62 0 0 1 3.76 10.14L4.99 10.14A1.55 1.55 0 0 1 6.55 11.69L6.55 19.19A2.29 2.29 0 0 0 8.84 21.48L17.93 21.48Q20.29 21.48 20.63 19.30L21.82 11.69Q21.82 9.22 19.39 9.22L14.49 9.22L14.49 5.46Q14.49 2.54 12.08 2.54L10.98 2.81L10.98 6.25Q10.98 8.16 8.93 9.62"/></svg>',
          eye: GV_SVG_OPEN + '<path d=\"M1.6 10.9A11.1 11.1 0 0 1 22.4 10.9\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><path d=\"M14.86 7.57A6.9 6.9 0 1 0 18.22 10.86A2.6 2.6 0 0 1 14.86 7.57Z\" fill=\"currentColor\" stroke=\"none\"/></svg>',
          send: GV_SVG_OPEN + '<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/></svg>',
          plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
          mic: GV_SVG_OPEN + '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>'
        };
        // "2s", "9m", "Today, 7:06 AM", "Yesterday, 5:27 PM"
        function glimpseTimeLabel(ts){
          const t = Number(ts);
          if (!t || !isFinite(t)) return '';
          const diff = Math.max(0, Date.now() - t);
          if (diff < 60000) return Math.max(1, Math.floor(diff / 1000)) + 's';
          if (diff < 3600000) return Math.floor(diff / 60000) + 'm';
          const d = new Date(t), now = new Date();
          const startOf = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
          const dayGap = Math.round((startOf(now) - startOf(d)) / 86400000);
          const clock = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          if (dayGap <= 0) return 'Today, ' + clock;
          if (dayGap === 1) return 'Yesterday, ' + clock;
          return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + clock;
        }

        // "Just now" / "9 minutes ago" / "2 hours ago" label shown under the name in glimpse viewers
        function glimpseAgeLabel(ts){
          const t = Number(ts);
          if (!t || !isFinite(t)) return '';
          const mins = Math.max(0, Math.floor((Date.now() - t) / 60000));
          if (mins < 1) return 'Just now';
          if (mins < 60) return mins + (mins === 1 ? ' minute ago' : ' minutes ago');
          const hrs = Math.floor(mins / 60);
          if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
          const days = Math.floor(hrs / 24);
          return days + (days === 1 ? ' day ago' : ' days ago');
        }

        let currentStoryId = null;
        let currentItemIndex = 0;
        let storyTimer = null;
        // How long the *currently open* item's progress bar sweeps for
        let currentItemDurationMs = STORY_ITEM_DURATION_MS;
        // Guards against a video's ontimeupdate cap *and* its natural onended both firing for the
        // same item (advancing the story twice)
        let storyVideoDoneIdx = -1;
        let storyTypingTimeout = null;
        let activeSpeechRecognition = null;
        // ---- Voice recording for story replies ----
        function startMicRecording(opts){
          const micBtn = document.getElementById(opts.micBtnId);
          const inputEl = document.getElementById(opts.inputId);
          if (!micBtn) return;
          if (activeSpeechRecognition) { stopMicRecording(opts); return; }

          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          const setListening = (on) => {
            micBtn.classList.toggle('bg-red-500', on);
            micBtn.classList.toggle('text-white', on);
            micBtn.classList.toggle('bg-gray-100', !on);
            micBtn.classList.toggle('text-[' + NAVY + ']', !on);
            micBtn.style.animation = on ? 'pulse 1s infinite' : '';
            if (inputEl) inputEl.placeholder = on ? 'Listening...' : opts.defaultPlaceholder;
          };

          if (!SR) {
            setListening(true);
            if (inputEl) inputEl.placeholder = 'Voice input not supported here';
            setTimeout(() => setListening(false), 1800);
            return;
          }

          try {
            const recognition = new SR();
            recognition.lang = 'en-US';
            recognition.interimResults = true;
            recognition.continuous = false;
            activeSpeechRecognition = recognition;
            setListening(true);

            recognition.onresult = function(e){
              let transcript = '';
              for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript;
              if (inputEl) inputEl.value = transcript;
              if (opts.onInput) opts.onInput();
            };
            recognition.onerror = function(){ stopMicRecording(opts); };
            recognition.onend = function(){ stopMicRecording(opts); };
            recognition.start();
          } catch (err) {
            activeSpeechRecognition = null;
            setListening(false);
          }
        }

        function stopMicRecording(opts){
          if (activeSpeechRecognition) {
            try { activeSpeechRecognition.stop(); } catch (e) {}
            activeSpeechRecognition = null;
          }
          const micBtn = document.getElementById(opts.micBtnId);
          const inputEl = document.getElementById(opts.inputId);
          if (micBtn) {
            micBtn.classList.remove('bg-red-500', 'text-white');
            micBtn.classList.add('bg-gray-100', 'text-[' + NAVY + ']');
            micBtn.style.animation = '';
          }
          if (inputEl) inputEl.placeholder = opts.defaultPlaceholder;
        }

        let storyVoiceListening = false;
        let storyElapsedMs = 0;
        let storyRunStartedAt = 0;
        let storyPaused = false;

        function storyItems(s){
          return (s.items && s.items.length) ? s.items : [{ caption: s.caption, icon: s.icon, iconClass: s.iconClass }];
        }

        function reorderStoriesByViewed(){
          const mineList = stories.filter(s => s.mine);
          const others = stories.filter(s => !s.mine);
          others.sort((a, b) => (a.viewed === b.viewed) ? 0 : (a.viewed ? 1 : -1));
          // Admin glimpse always sits first among "others".
          const adminIdx = others.findIndex(s => s.otherUserId === ADMIN_USER_ID);
          if (adminIdx > 0) others.unshift(others.splice(adminIdx, 1)[0]);
          stories = [...mineList, ...others];
        }

        // "Reshared" in a glimpse header is a link to the account the glimpse was reshared from
        function resharedSourceId(item){
          if (!item) return '';
          const re = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          if (item.repostOwnerId && re.test(String(item.repostOwnerId))) return String(item.repostOwnerId);
          // Older reshares only saved the owner's name: find that person among the glimpses on screen
          const st = (typeof stories !== 'undefined' ? stories : []).find(x => !x.mine && x.name === item.repostedFrom && x.otherUserId && re.test(String(x.otherUserId)));
          return st ? String(st.otherUserId) : '';
        }
        function resharedLinkHtml(item){
          const dot = `<span aria-hidden=\"true\">&bull;</span>`;
          const id = resharedSourceId(item);
          if (!id && item.repostOf == null) return `${dot}${GV_ICONS.repost}<span>Reshared</span>`;
          return `${dot}<button type=\"button\" class=\"gv-reshared\" data-owner=\"${escapeHtml(id)}\" data-of=\"${escapeHtml(String(item.repostOf != null ? item.repostOf : ''))}\" data-name=\"${escapeHtml(item.repostedFrom || '')}\" onclick=\"event.stopPropagation(); openResharedSource(this)\" aria-label=\"Open the account this was reshared from\">${GV_ICONS.repost}<span>Reshared</span></button>`;
        }
        // Tapping "Reshared" jumps to the glimpse this one was reshared from (not the person's profile)
        function findResharedOriginal(ownerId, ofId){
          const list = (typeof stories !== 'undefined' ? stories : []) || [];
          if (ofId) {
            for (const s of list) {
              const idx = (s.items || []).findIndex(it => it && String(it.id) === String(ofId));
              if (idx >= 0) return { s, idx };
            }
          }
          if (ownerId) {
            const s = list.find(x => !x.mine && String(x.otherUserId) === String(ownerId) && (x.items || []).length);
            if (s) return { s, idx: 0 };
          }
          return null;
        }
        function showResharedOriginal(hit){
          const s = hit.s;
          try { s.viewed = true; if (!s.mine) { persistGlimpseViewed(s); recordGlimpseSeen(s.id, storyNewestItemId(s)); } } catch (e) {}
          try { reorderStoriesByViewed(); const bubble = document.getElementById('story-strip'); if (bubble) bubble.innerHTML = stories.map(storyBubble).join(''); } catch (e) {}
          currentStoryId = s.id;
          currentItemIndex = hit.idx;
          openStoryOverlay(s);
        }
        async function openResharedSource(btn){
          const ownerId = btn && btn.getAttribute('data-owner');
          const ofId = btn && btn.getAttribute('data-of');
          if (!ownerId && !ofId) return;
          try { closeStoryMenu(); } catch (e) {}
          try { if (typeof stopGlimpsePlayback === 'function') stopGlimpsePlayback(); } catch (e) {}
          let hit = findResharedOriginal(ownerId, ofId);
          if (!hit) {
            try { await loadRemoteGlimpses(); } catch (e) {}
            hit = findResharedOriginal(ownerId, ofId);
          }
          if (hit) { showResharedOriginal(hit); return; }
          try { openAppAlertModal('That glimpse is no longer available.'); } catch (e) {}
        }

        function viewStory(id){
          // stories can be replaced wholesale between the tap firing and this running (a background
          // loadRemoteGlimpses() refresh, an expiry purge, etc.)
          const s = stories.find(x => x.id === id);
          if (!s) return;
          s.viewed = true;
          if (!s.mine) { persistGlimpseViewed(s); recordGlimpseSeen(s.id, storyNewestItemId(s)); }
          reorderStoriesByViewed();
          const bubble = document.getElementById('story-strip');
          if (bubble) bubble.innerHTML = stories.map(storyBubble).join('');
          currentStoryId = id;
          currentItemIndex = 0;
          openStoryOverlay(s);
        }

        function openStoryOverlay(s){
          if (!s) return;
          // Opening a glimpse (story) sits on top of the home feed
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (!ov) return;
          try {
            ov.innerHTML = storyViewerHTML(s, currentItemIndex);
          } catch (e) {
            // A bad render here (missing field on an old/odd glimpse item, etc.) used to leave the
            // overlay showing (it was already un-hidden below) with nothing painted into it
            console.error('Glimpse failed to render:', e);
            ov.classList.add('hidden');
            ov.innerHTML = '';
            return;
          }
          ov.classList.remove('hidden');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          glimpseFitCaption('story-caption');
          startStoryTimer(s);
          if (!s.mine && s.items && s.items[currentItemIndex] && s.items[currentItemIndex].id != null) {
            glimpseViewRemote(s.items[currentItemIndex].id);
          }
        }

        function startStoryTimer(s){
          storyElapsedMs = 0;
          storyVideoDoneIdx = -1;
          // Default assumption until a video item's real (possibly 60s-capped) length is known
          const it = storyItems(s)[currentItemIndex];
          currentItemDurationMs = it && it.mediaType === 'video' ? STORY_ITEM_DURATION_MS : GLIMPSE_STILL_MS;
          resumeStoryTimer(s);
        }

        // Called once a video glimpse's actual playable length (its own duration, capped at
        // GLIMPSE_MAX_SECONDS, further capped by any trim window) is known
        function startStoryTimerWithDuration(durationMs){
          const s = stories.find(x => x.id === currentStoryId);
          if (!s) return;
          storyElapsedMs = 0;
          currentItemDurationMs = Math.max(250, durationMs);
          resumeStoryTimer(s);
        }

        function resumeStoryTimer(s){
          clearStoryTimer();
          storyPaused = false;
          const remaining = Math.max(0, currentItemDurationMs - storyElapsedMs);
          storyRunStartedAt = Date.now();
          const fill = document.getElementById('story-fill-' + currentItemIndex);
          if (fill) {
            const startPct = Math.min(100, (storyElapsedMs / currentItemDurationMs) * 100);
            fill.style.transition = 'none';
            fill.style.width = startPct + '%';
            void fill.offsetWidth; 
            fill.style.transition = `width ${remaining}ms linear`;
            fill.style.width = '100%';
          }
          storyTimer = setTimeout(() => { if (currentStoryId === null || !glimpseStoryViewerOpen()) return; advanceStory(s, 1); }, remaining);
        }

        function pauseStoryTimer(){
          if (storyPaused) return;
          storyPaused = true;
          storyElapsedMs = Math.min(currentItemDurationMs, storyElapsedMs + (Date.now() - storyRunStartedAt));
          clearStoryTimer();
          const fill = document.getElementById('story-fill-' + currentItemIndex);
          if (fill) {
            const pct = Math.min(100, (storyElapsedMs / currentItemDurationMs) * 100);
            fill.style.transition = 'none';
            fill.style.width = pct + '%';
          }
          const pv = document.getElementById('story-video-' + currentItemIndex);
          if (pv) { try { pv.pause(); } catch (e) {} }
        }

        function resumeCurrentStoryTimer(){
          if (!storyPaused) return;
          const s = stories.find(x => x.id === currentStoryId);
          if (s) resumeStoryTimer(s);
          const rv = document.getElementById('story-video-' + currentItemIndex);
          if (rv) { try { const p = rv.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
        }

        function clearStoryTimer(){
          if (storyTimer) { clearTimeout(storyTimer); storyTimer = null; }
        }

        function advanceStory(s, dir){
          // A late timer/video callback must never re-open (and start playing) a glimpse after the
          // person has left the glimpse page
          if (currentStoryId === null || !glimpseStoryViewerOpen()) return;
          const items = storyItems(s);
          const nextIndex = currentItemIndex + dir;
          if (nextIndex < 0) {
            goToAdjacentStory(dir);
            return;
          }
          if (nextIndex >= items.length) {
            goToAdjacentStory(dir);
            return;
          }
          currentItemIndex = nextIndex;
          openStoryOverlay(s);
        }

        function goToAdjacentStory(dir){
          if (currentStoryId === null) { closeOverlay(); return; }
          const viewable = stories.filter(x => !x.mine);
          const idx = viewable.findIndex(x => x.id === currentStoryId);
          const nextStory = viewable[idx + dir];
          if (!nextStory) { closeOverlay(); return; }
          nextStory.viewed = true;
          if (!nextStory.mine) { persistGlimpseViewed(nextStory); recordGlimpseSeen(nextStory.id, storyNewestItemId(nextStory)); }
          reorderStoriesByViewed();
          const bubble = document.getElementById('story-strip');
          if (bubble) bubble.innerHTML = stories.map(storyBubble).join('');
          currentStoryId = nextStory.id;
          currentItemIndex = dir < 0 ? storyItems(nextStory).length - 1 : 0;
          openStoryOverlay(nextStory);
        }

        function storyTapNext(){
          const s = stories.find(x => x.id === currentStoryId);
          if (s) advanceStory(s, 1);
        }
        function storyTapPrev(){
          const s = stories.find(x => x.id === currentStoryId);
          if (s) advanceStory(s, -1);
        }

        const STORY_TAP_MAX_MS = 250;
        let storyPressStartedAt = 0;
        function storyPressStart(e){
          if (e && e.cancelable) e.preventDefault();
          storyPressStartedAt = Date.now();
          pauseStoryTimer();
        }
        function storyPressEnd(e, dir){
          if (e && e.cancelable) e.preventDefault();
          if (glimpsePullActive) return;
          const heldMs = Date.now() - storyPressStartedAt;
          if (heldMs < STORY_TAP_MAX_MS) {
            if (dir === 'prev') storyTapPrev(); else storyTapNext();
          } else {
            resumeCurrentStoryTimer();
          }
        }
        function storyPressCancel(){
          if (glimpsePullActive) return;
          resumeCurrentStoryTimer();
        }

        function findConvoRecord(name){
          for (const arr of convoArrays()) {
            const exact = arr.find(c => c.name === name);
            if (exact) return exact;
          }
          const firstName = name.split(' ')[0];
          for (const arr of convoArrays()) {
            const partial = arr.find(c => c.name.split(' ')[0] === firstName);
            if (partial) return partial;
          }
          return null;
        }

        // Finds or starts the chat with someone from a glimpse, with their photo and user id,
        // whether or not they're a connection.
        async function ensureConvoForUser(u){
          const otherId = u && u.otherUserId ? String(u.otherUserId) : '';
          if (!otherId) return null;
          const metaOf = c => (convoMeta[c.id] && convoMeta[c.id].otherUserId) || c.otherUserId;
          let convo = convoArrays().flat().find(c => c.icon !== 'users' && String(metaOf(c) || '') === otherId);
          if (convo) {
            // Older local-only chats made from a glimpse never got these
            let patched = false;
            if (!convo.otherUserId) { convo.otherUserId = otherId; patched = true; }
            if (!convo.photo && u.photo) { convo.photo = u.photo; patched = true; }
            if (!convoMeta[convo.id]) convoMeta[convo.id] = { icon: convo.icon, avatarBg: convo.avatarBg, name: convo.name, preview: convo.preview };
            if (!convoMeta[convo.id].otherUserId) { convoMeta[convo.id].otherUserId = otherId; patched = true; }
            if (!convoMeta[convo.id].photo && u.photo) { convoMeta[convo.id].photo = u.photo; patched = true; }
            if (patched) queueSaveUserState();
          } else {
            const myId = await getCurrentUserId();
            if (!myId) return null;
            const id = 'dm-' + [String(myId), otherId].sort().join('_');
            convo = convoArrays().flat().find(c => c.id === id);
            if (!convo) {
              convo = { id, otherUserId: otherId, icon: 'user', avatarBg: u.avatarBg || 'bg-blue-50', name: u.name || 'Stittch member', username: u.username || '', photo: u.photo || null, preview: '', time: 'now', unread: false, read: true };
              primaryConvos.unshift(convo);
            }
            convoMeta[convo.id] = Object.assign({ icon: convo.icon, avatarBg: convo.avatarBg, name: convo.name, username: convo.username, photo: convo.photo, preview: convo.preview, otherUserId: otherId }, convoMeta[convo.id] || {});
            queueSaveUserState();
          }
          if (!conversationMessages[convo.id]) conversationMessages[convo.id] = [];
          if (typeof refreshConvoAvatarFromProfile === 'function') refreshConvoAvatarFromProfile(convo.id);
          return convo;
        }

        function ensureConvoForStory(s){
          let convo = findConvoRecord(s.name);
          if (!convo) {
            convo = { id: 'story-' + s.id, icon: s.icon || 'user', avatarBg: s.bg || 'bg-gray-100', name: s.name, preview: '', time: 'now', unread: false };
            primaryConvos.unshift(convo);
          }
          if (!convoMeta[convo.id]) convoMeta[convo.id] = { icon: convo.icon, avatarBg: convo.avatarBg, name: convo.name, preview: convo.preview };
          if (!conversationMessages[convo.id]) conversationMessages[convo.id] = [];
          return convo;
        }

        // The small thumbnail of the glimpse being replied to (photo, video poster, or the text card)
        function buildGlimpseReplyAttachment(s, item){
          let thumb = null;
          if (item && item.mediaUrl) thumb = item.mediaType === 'video' ? (item.posterUrl || null) : item.mediaUrl;
          if (thumb && String(thumb).indexOf('blob:') === 0) thumb = null;
          const bgStyle = (item && !item.mediaUrl && item.bgStyle) ? String(item.bgStyle) : '';
          const bg = bgStyle.indexOf('#ffffff') !== -1 ? 'light' : (bgStyle.indexOf('#000000') !== -1 ? 'dark' : 'brand');
          let mediaUrl = (item && item.mediaUrl) ? String(item.mediaUrl) : null;
          if (mediaUrl && mediaUrl.indexOf('blob:') === 0) mediaUrl = null;
          return {
            type: 'stitch/glimpse',
            authorName: s.name || '',
            caption: ((item && item.caption) || '').trim().slice(0, 200),
            thumbnail: thumb,
            mediaUrl,
            mediaType: mediaUrl ? (item.mediaType === 'video' ? 'video' : 'image') : undefined,
            bg,
          };
        }

        // Sends a reply to a glimpse: the reply text goes together with the glimpse's thumbnail,
        // the same way a shared post travels with its card
        async function sendGlimpseReply(s, item, text){
          const attachment = buildGlimpseReplyAttachment(s, item);
          const convo = s.otherUserId ? await ensureConvoForUser(s) : null;
          if (!convo) {
            // Not tied to a real account (demo/local glimpse): keep the old local-only behaviour
            const local = ensureConvoForStory(s);
            conversationMessages[local.id].push({ from: 'me', text, attachments: [attachment] });
            local.preview = text; local.time = 'now'; local.unread = false;
            bumpConvoToTop(local);
            return;
          }
          deliverSharedMessage(convo.id, text, { attachments: [attachment], previewText: text });
          bumpConvoToTop(convo);
          const inboxList = document.getElementById('inbox-list');
          if (inboxList && typeof inboxContent === 'function') inboxList.innerHTML = inboxContent();
        }

        function bumpConvoToTop(convo){
          for (const arr of convoArrays()) {
            const idx = arr.indexOf(convo);
            if (idx > 0) { arr.splice(idx, 1); arr.unshift(convo); }
          }
        }

        function autoGrowStoryReply(el){
          el.style.height = 'auto';
          const maxH = 104; 
          const newH = Math.min(el.scrollHeight, maxH);
          el.style.height = newH + 'px';
        }

        // Empty + not focused: side buttons and the react button. Focused or typing: just the box and the mic/send button.
        function syncStoryReplyBar(){
          const input = document.getElementById('story-reply-input');
          if (!input) return;
          const active = document.activeElement === input || input.value.trim().length > 0 || (typeof storyVoiceListening !== 'undefined' && storyVoiceListening);
          const bar = document.getElementById('story-reply-bar'); if (bar) bar.classList.toggle('typing', !!active);   // the box takes the room of the hidden buttons
          const set = (id, v) => { const e = document.getElementById(id); if (e) e.style.display = v; };
          set('story-rail', active ? 'none' : 'flex');
          set('story-send-btn', 'flex');
          if (active) closeStoryReactTray(true);
        }
        function closeStoryReactTray(skipResume){
          const t = document.getElementById('story-react-tray');
          if (!t || t.style.display === 'none') return;
          t.style.display = 'none';
          if (!skipResume) resumeCurrentStoryTimer();
        }
        function toggleStoryReactTray(){
          const t = document.getElementById('story-react-tray');
          if (!t) return;
          if (t.style.display === 'none') { t.style.display = 'flex'; pauseStoryTimer(); } else closeStoryReactTray();
        }
        function storyQuickReact(ch, btn){
          const s = stories.find(x => x.id === currentStoryId);
          if (!s) return;
          const item = storyItems(s)[currentItemIndex] || storyItems(s)[0];
          sendGlimpseReply(s, item, ch);
          if (btn) { btn.style.transition = 'transform .15s'; btn.style.transform = 'scale(1.6)'; }
          setTimeout(() => closeStoryReactTray(), 260);
        }

        function updateStoryReplySendIcon(){
          const input = document.getElementById('story-reply-input');
          const btn = document.getElementById('story-send-btn');
          if (!input || !btn) return;
          const hasText = input.value.trim().length > 0;
          btn.innerHTML = hasText ? GV_ICONS.send : GV_ICONS.mic;
          syncStoryReplyBar();
        }

        function storyReplyPrimaryAction(){
          const input = document.getElementById('story-reply-input');
          const hasText = input && input.value.trim().length > 0;
          if (hasText) storySendMessage(); else toggleStoryVoiceInput();
        }

        function toggleStoryVoiceInput(){
          const btn = document.getElementById('story-send-btn');
          const input = document.getElementById('story-reply-input');
          if (!btn || storyVoiceListening) return;
          storyVoiceListening = true;
          btn.classList.remove('bg-[' + NAVY + ']');
          startMicRecording({
            micBtnId: 'story-send-btn',
            inputId: 'story-reply-input',
            defaultPlaceholder: 'Reply',
            onInput: () => { if (input) autoGrowStoryReply(input); updateStoryReplySendIcon(); }
          });
          const finish = () => {
            storyVoiceListening = false;
            btn.classList.remove('bg-gray-100', 'text-[' + NAVY + ']', 'bg-red-500', 'text-white');
            btn.classList.add('bg-[' + NAVY + ']', 'text-white');
            if (input) autoGrowStoryReply(input);
            updateStoryReplySendIcon();
          };
          const checkDone = setInterval(() => {
            if (!activeSpeechRecognition) { clearInterval(checkDone); finish(); }
          }, 200);
        }

        function handleStoryReplyFileSelect(event){
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          if (!files.length) return;
          const s = stories.find(x => x.id === currentStoryId);
          if (!s) return;
          const convo = ensureConvoForStory(s);
          files.forEach(f => {
            conversationMessages[convo.id].push({ from: 'me', text: String(f.name || 'Attachment') });
          });
          const summary = files.length > 1 ? `${files.length} files sent` : `Sent ${files[0].name}`;
          convo.preview = summary;
          convo.time = 'now';
          convo.unread = false;
          bumpConvoToTop(convo);
          const input = document.getElementById('story-reply-input');
          if (input) {
            const prevPlaceholder = input.placeholder;
            input.placeholder = summary + '!';
            setTimeout(() => { if (input) input.placeholder = prevPlaceholder === 'Listening...' ? 'Reply' : prevPlaceholder; }, 1500);
          }
        }

        function handleStoryReplyTyping(){
          pauseStoryTimer();
          const input = document.getElementById('story-reply-input');
          if (input) autoGrowStoryReply(input);
          updateStoryReplySendIcon();
        }
        function handleStoryReplyBlur(){
          if (typeof emojiPickerState !== 'undefined' && emojiPickerState && emojiPickerState.targetId === 'story-reply-input') { setTimeout(syncStoryReplyBar, 50); return; }
          resumeCurrentStoryTimer();
          setTimeout(syncStoryReplyBar, 50);
        }

        function storyLiked(){
          const s = stories.find(x => x.id === currentStoryId);
          if (!s) return;
          const item = storyItems(s)[currentItemIndex];
          item.liked = !item.liked;
          try { if (typeof window.haptic === 'function') window.haptic(12); } catch (e) {}
          const btn = document.getElementById('story-like-btn');
          if (btn) {
            btn.innerHTML = GV_ICONS.heart; // stays an outline; only the colour changes (like post likes)
            btn.classList.toggle('gv-liked', !!item.liked);
            btn.classList.remove('like-pop', 'like-unpop');
            void btn.offsetWidth;
            btn.classList.add(item.liked ? 'like-pop' : 'like-unpop');
            setTimeout(() => btn.classList.remove('like-pop', 'like-unpop'), 650);
          }
          if (item.liked) {
            const convo = ensureConvoForStory(s);
            conversationMessages[convo.id].push({ from: 'me', text: 'Liked your glimpse' });
            convo.preview = 'You liked their glimpse';
            convo.time = 'now';
            convo.unread = false;
            bumpConvoToTop(convo);
          }
        }

        function storySendMessage(){
          const input = document.getElementById('story-reply-input');
          const text = input ? input.value.trim() : '';
          if (!text) return;
          const s = stories.find(x => x.id === currentStoryId);
          if (s) {
            const item = storyItems(s)[currentItemIndex] || storyItems(s)[0];
            sendGlimpseReply(s, item, text);
          }
          if (input) {
            input.value = '';
            input.style.height = 'auto';
            input.placeholder = 'Sent!';
            setTimeout(() => { if (input) input.placeholder = 'Reply'; }, 1200);
          }
          updateStoryReplySendIcon();
          if (storyTypingTimeout) { clearTimeout(storyTypingTimeout); storyTypingTimeout = null; }
          resumeCurrentStoryTimer();
        }

        function storyViewerHTML(s, itemIndex){
          const items = storyItems(s);
          const idx = itemIndex || 0;
          const item = items[idx] || items[0];
          const icon = item.icon || s.icon;
          const iconClass = item.iconClass || s.iconClass;
          const segments = items.map((it, i) => `<div class="gv-seg"><div id="story-fill-${i}" style="width:${i < idx ? '100%' : '0%'};"></div></div>`).join('');
          // A text-only glimpse carries its own background (item.bgStyle, chosen at compose time)
          const isLightGlimpse = !item.mediaUrl && item.bgStyle && item.bgStyle.indexOf('#ffffff') !== -1;
          const fg = isLightGlimpse ? '#0a0a0a' : '#ffffff';
          const track = isLightGlimpse ? 'rgba(10,37,64,0.2)' : 'rgba(255,255,255,0.3)';
          const pill = isLightGlimpse ? 'rgba(0,0,0,0.88)' : '#111111';
          const bgIconWrap = isLightGlimpse ? 'rgba(10,37,64,0.10)' : 'rgba(255,255,255,0.2)';
          // A text glimpse with no bgStyle at all (an older/odd row missing that field) used to fall
          // all the way back to plain black
          const noBgFallback = `linear-gradient(135deg, ${NAVY}, ${ROYAL})`;
          const timeLabel = glimpseTimeLabel(item.createdAt || (s.mine ? item.id : 0));
          const reshared = item.repostedFrom ? resharedLinkHtml(item) : '';
          const avatar = (s.mine && profileData.photo) ? `<img src="${escapeHtml(stitchSafeUrl(profileData.photo))}" alt="">` : (!s.mine && s.photo) ? `<img src="${escapeHtml(stitchSafeUrl(s.photo))}" alt="">` : avFace(s.mine ? avMe() : s.name, icon, 'w-5 h-5 ' + (iconClass||''));
          return `
            <div id="story-viewer-screen" class="gv-root flex flex-col h-full" ontouchstart="storySwipeStart(event)" ontouchmove="storySwipeMove(event)" ontouchend="storySwipeEnd(event)" ontouchcancel="storySwipeEnd(event)" style="touch-action:none;--gv-fg:${fg};--gv-track:${track};--gv-pill:${pill};${item.mediaUrl ? 'background:#000;' : (item.bgStyle || ('background:' + noBgFallback + ';'))}">
              <div class="gv-bars">${segments}</div>
              <div class="gv-head">
                <button type="button" onclick="closeStoryMenu(); closeOverlay();" aria-label="Back" class="gv-icobtn">${GV_ICONS.back}</button>
                <div class="gv-avatar"><div class="gv-avimg">${avatar}</div></div>
                <div class="min-w-0 flex-1" style="padding-left:2px;">
                  <div class="gv-name">${escapeHtml(s.name)}</div>
                  <div class="gv-sub"><span>${timeLabel}</span>${reshared}</div>
                </div>
                <button type="button" onclick="toggleStoryMenu()" aria-label="Glimpse options" class="gv-icobtn">${GV_ICONS.dots}</button>
              </div>
              <div class="flex-1 relative">
                ${item.mediaUrl ? `
                  <div class="absolute inset-0 flex items-center justify-center bg-black pointer-events-none">
                    ${item.mediaType === 'video'
                      ? `<video id="story-video-${idx}" src="${item.mediaUrl}"${item.posterUrl ? ` poster="${item.posterUrl}"` : ''} class="max-w-full max-h-full" crossorigin="anonymous" preload="auto" autoplay playsinline onloadeddata="glimpseStartVideoWithSound(this)" oncontextmenu="return false" style="-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;background:#000;" ${storyVideoAttrs(idx, item.trimStart, item.trimEnd)} onerror="glimpseMediaLoadError(this)"></video>`
                      : `<img alt="Post image" src="${item.mediaUrl}" class="max-w-full max-h-full object-contain" draggable="false" oncontextmenu="return false" style="-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;" onerror="glimpseMediaLoadError(this)">`}
                  </div>
                  ${item.caption ? `
                    <div class="absolute left-0 right-0 px-6 py-2" style="bottom:calc(env(safe-area-inset-bottom, 0px) + 6.25rem);z-index:6;padding-right:4.75rem;pointer-events:none;">${glimpseCaptionHTML(item.caption, 'story-caption', false)}</div>
                  ` : ''}
                ` : `
                <div class="absolute inset-0 flex items-center justify-center px-8 text-center pointer-events-none">
                  <div>
                    <div class="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center" style="background:${bgIconWrap};">${silhouetteIcon(icon, 'w-10 h-10 ' + (iconClass||''))}</div>
                    <div class="text-lg font-medium" style="color:${fg};">${escapeHtml(item.caption)}</div>
                  </div>
                </div>
                `}
                <div class="absolute inset-0 flex">
                  <button onpointerdown="storyPressStart(event)" onpointerup="storyPressEnd(event,'prev')" onpointercancel="storyPressCancel()" onpointerleave="storyPressCancel()" class="h-full" style="width:50%;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation;" oncontextmenu="return false" aria-label="Previous glimpse"></button>
                  <button onpointerdown="storyPressStart(event)" onpointerup="storyPressEnd(event,'next')" onpointercancel="storyPressCancel()" onpointerleave="storyPressCancel()" class="h-full" style="width:50%;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation;" oncontextmenu="return false" aria-label="Next glimpse"></button>
                </div>
                <div id="story-rail" class="gv-rail">
                  <button type="button" onclick="repostViewedGlimpse()" aria-label="Repost glimpse" class="like-tap gv-circ">${GV_ICONS.repost}</button>
                  <button type="button" id="story-like-btn" onclick="storyLiked()" aria-label="Like glimpse" class="like-tap gv-circ ${item.liked ? 'gv-liked' : ''}">${GV_ICONS.heart}</button>
                </div>
                <div id="story-reply-bar" class="absolute bottom-0 gv-bottom" style="left:0;right:0;z-index:7;padding:0.5rem 10px 0;padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 56px);">
                  <div class="gv-reply">
                    <button type="button" id="story-emoji-btn" class="gv-emoji-btn" aria-label="Emoji" title="Emoji" onmousedown="event.preventDefault()" ontouchstart="event.preventDefault();pauseStoryTimer();toggleEmojiPicker('story-reply-input', this);" onclick="pauseStoryTimer();toggleEmojiPicker('story-reply-input', this)">${emojiIconSVG(24)}</button>
                    <textarea id="story-reply-input" class="bg-transparent" rows="1" placeholder="Reply" oninput="handleStoryReplyTyping()" onfocus="pauseStoryTimer();syncStoryReplyBar()" onblur="handleStoryReplyBlur()"></textarea>
                  </div>
                  <button type="button" id="story-send-btn" onclick="storyReplyPrimaryAction()" aria-label="Send" class="gv-sendcirc" style="display:flex;">${GV_ICONS.mic}</button>
                </div>
              </div>
            </div>`;
        }


        // ---- Glimpse viewer: three-dash menu (repost / share to network / report) ----
        let storyMenuOpen = false;
        const glimpseShareExtra = {};
        const reportedGlimpseKeys = new Set();

        function currentViewedGlimpse(){
          const s = stories.find(x => x.id === currentStoryId);
          if (!s) return null;
          const items = storyItems(s);
          return { s, item: items[currentItemIndex] || items[0] };
        }

        function storyMenuRowsHTML(){
          const cur = currentViewedGlimpse();
          const rows = [];
          if (cur && !cur.s.mine) rows.push({ onclick: 'closeStoryMenu(); repostViewedGlimpse();', icon: 'repostOutline', label: 'Repost glimpse' });
          rows.push({ onclick: 'closeStoryMenu(); shareViewedGlimpseToNetwork();', icon: 'shareNodes', label: 'Share to network' });
          if (cur && !cur.s.mine) rows.push({ onclick: 'closeStoryMenu(); reportViewedGlimpse();', icon: 'flag', label: 'Report', cls: 'text-red-500' });
          return classMenuSheetHTML('closeStoryMenu', rows);
        }

        function removeStoryMenuSheet(){
          document.querySelectorAll('[data-story-menu-sheet]').forEach(el => el.remove());
        }

        function closeStoryMenu(){
          if (!storyMenuOpen) { removeStoryMenuSheet(); return; }
          storyMenuOpen = false;
          removeStoryMenuSheet();
          if (currentStoryId !== null) resumeCurrentStoryTimer();
        }

        function toggleStoryMenu(){
          if (storyMenuOpen) { closeStoryMenu(); return; }
          if (!currentViewedGlimpse()) return;
          storyMenuOpen = true;
          pauseStoryTimer();
          const wrap = document.createElement('div');
          wrap.innerHTML = storyMenuRowsHTML();
          while (wrap.firstElementChild) {
            const el = wrap.firstElementChild;
            el.setAttribute('data-story-menu-sheet', '1');
            document.body.appendChild(el);
          }
        }

        // Puts the glimpse being watched onto your own glimpse (same photo/video/text look)
        function repostViewedGlimpse(){
          const cur = currentViewedGlimpse();
          if (!cur) return;
          const { s, item } = cur;
          const data = { type: item.mediaUrl ? (item.mediaType === 'video' ? 'video' : 'image') : 'text', caption: item.caption || '' };
          if (item.mediaUrl) {
            data.mediaUrl = item.mediaUrl;
            data.mediaType = item.mediaType === 'video' ? 'video' : 'image';
            if (item.posterUrl) data.posterUrl = item.posterUrl;
            if (item.trimStart != null) data.trimStart = item.trimStart;
            if (item.trimEnd != null) data.trimEnd = item.trimEnd;
          } else {
            if (item.bgStyle) data.bgStyle = item.bgStyle;
            if (item.icon) data.icon = item.icon;
            if (item.iconClass) data.iconClass = item.iconClass;
          }
          data.repostedFrom = s.name || '';
          if (item.id != null) data.repostOf = String(item.id);
          if (s.otherUserId && UUID_RE.test(String(s.otherUserId))) data.repostOwnerId = String(s.otherUserId);
          if (data.repostOf && myGlimpses.some(g => g.repostOf === data.repostOf)) {
            openAppAlertModal('You already reposted this glimpse.');
            return;
          }
          GlimpsesAPI.create(data).then(() => {
            try { refreshMyGlimpses(); refreshStoryStrip(); } catch (e) {}
            openAppAlertModal('Reposted to your glimpse.');
          });
        }

        // Opens the normal glimpse share screen (network contacts + other apps) for the glimpse being watched
        function shareViewedGlimpseToNetwork(){
          const cur = currentViewedGlimpse();
          if (!cur) return;
          const { s, item } = cur;
          let gid = Number(item.id);
          if (!isFinite(gid) || !item.id) gid = Date.now();
          glimpseShareExtra[String(gid)] = {
            id: gid, caption: item.caption || '',
            mediaType: item.mediaUrl ? (item.mediaType === 'video' ? 'video' : 'image') : undefined,
            authorName: s.name || '',
            attachment: buildGlimpseReplyAttachment(s, item)
          };
          openShareGlimpse(gid, true);
        }

        const GLIMPSE_REPORT_REASONS = [
          ['spam', 'Spam or scam'],
          ['sexual', 'Nudity or sexual content'],
          ['violence', 'Violence or harm'],
          ['harassment', 'Harassment or hate'],
          ['misleading', 'Misleading or false'],
          ['other', 'Something else'],
        ];
        const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        let glimpseReportBusy = false;

        function glimpseReportKey(cur){
          return String(cur.item.id != null ? cur.item.id : 'story-' + cur.s.id);
        }

        // Step 1: pick a reason (bottom sheet). Step 2: submitGlimpseReport saves it to Supabase.
        function reportViewedGlimpse(){
          const cur = currentViewedGlimpse();
          if (!cur || cur.s.mine) return;
          if (reportedGlimpseKeys.has(glimpseReportKey(cur))) { openAppAlertModal('You already reported this glimpse. Our team will review it.'); return; }
          if (storyMenuOpen) { storyMenuOpen = false; removeStoryMenuSheet(); }
          storyMenuOpen = true;
          pauseStoryTimer();
          const rows = GLIMPSE_REPORT_REASONS.map(([id, label]) => ({
            onclick: `submitGlimpseReport('${id}')`, label
          }));
          const wrap = document.createElement('div');
          wrap.innerHTML = classMenuSheetHTML('closeStoryMenu', rows);
          while (wrap.firstElementChild) {
            const el = wrap.firstElementChild;
            el.setAttribute('data-story-menu-sheet', '1');
            document.body.appendChild(el);
          }
        }

        async function submitGlimpseReport(reasonId){
          if (glimpseReportBusy) return;
          const cur = currentViewedGlimpse();
          closeStoryMenu();
          if (!cur) return;
          const found = GLIMPSE_REPORT_REASONS.find(r => r[0] === reasonId);
          if (!found) return;
          const key = glimpseReportKey(cur);
          if (reportedGlimpseKeys.has(key)) { openAppAlertModal('You already reported this glimpse. Our team will review it.'); return; }
          glimpseReportBusy = true;
          try {
            const sb = getSupabaseClient();
            const uid = await getCurrentUserId();
            if (!sb || !uid) throw new Error('signin');
            const { s, item } = cur;
            const owner = s.otherUserId && UUID_RE.test(String(s.otherUserId)) ? String(s.otherUserId) : null;
            const keepUrl = u => (u && String(u).indexOf('blob:') !== 0) ? String(u) : null;
            const { error } = await sb.from('content_reports').insert({
              content_type: 'glimpse',
              content_id: key,
              content_owner_id: owner,
              reporter_id: uid,
              reason_id: found[0],
              reason_label: found[1],
              details: '',
              snapshot: {
                authorName: s.name || '',
                caption: (item.caption || '').slice(0, 500),
                mediaType: item.mediaUrl ? (item.mediaType === 'video' ? 'video' : 'image') : 'text',
                mediaUrl: keepUrl(item.mediaUrl),
                posterUrl: keepUrl(item.posterUrl),
                reportedAt: new Date().toISOString()
              },
              status: 'open'
            });
            // 23505 = this person already reported it (unique index): treat as success
            if (error && error.code !== '23505') throw error;
            reportedGlimpseKeys.add(key);
            openAppAlertModal('Thanks for letting us know. This glimpse has been reported and our team will review it.');
          } catch (e) {
            console.warn('Glimpse report failed:', e);
            const msg = (e && e.message === 'signin') ? 'Please sign in again to send a report.' : "Couldn't send your report. Please try again.";
            openAppAlertModal(msg);
          } finally {
            glimpseReportBusy = false;
          }
        }

        // ---- Horizontal swipe that follows the finger ----
        // The screen on view slides along with the finger while the neighbouring one (next/previous
        // glimpse, image or post) slides in right beside it. Let go past ~28% of the width, or flick,
        // and it glides the rest of the way; otherwise it springs back. Nothing jumps.
        let hsBusy = false;
        const HS_ANIM_MS = 300;
        const HS_EASE = 'cubic-bezier(.22,.8,.25,1)';

        // The neighbour is only a picture of the next screen: ids are renamed (so nothing clashes with
        // the live screen), and handlers/autoplay are removed (so nothing plays or fires early)
        function hsPreviewify(html){
          const wrap = document.createElement('div');
          wrap.innerHTML = html;
          wrap.querySelectorAll('*').forEach(el => {
            if (el.id) el.id = 'hs-' + el.id;
            Array.from(el.attributes).forEach(a => { if (/^on/i.test(a.name)) el.removeAttribute(a.name); });
            if (el.tagName === 'VIDEO') {
              el.removeAttribute('autoplay'); el.removeAttribute('loop'); el.removeAttribute('controls');
              el.muted = true; el.setAttribute('muted', ''); el.preload = 'metadata';
            }
          });
          return wrap.innerHTML;
        }

        function hsStart(p){
          const root = document.getElementById(p.cfg.screenId);
          if (!root || !root.parentElement || !p.cfg.hs) return false;
          const host = root.parentElement;
          p.hs = { root, host, W: host.clientWidth || window.innerWidth || 360, nb: null, dir: 0, has: false, hostOverflow: host.style.overflow };
          host.style.overflow = 'hidden';
          return true;
        }

        function hsMove(p, dx){
          const h = p.hs;
          if (!h) return;
          const dir = dx < 0 ? 1 : -1;
          if (dir !== h.dir) {
            if (h.nb) { h.nb.remove(); h.nb = null; }
            h.dir = dir; h.has = false;
            let html = null;
            try { html = p.cfg.hs.neighbor(dir); } catch (err) { html = null; }
            if (html) {
              const nb = document.createElement('div');
              nb.setAttribute('aria-hidden', 'true');
              nb.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;overflow:hidden;pointer-events:none;will-change:transform;z-index:1;';
              nb.innerHTML = hsPreviewify(html);
              h.host.appendChild(nb);
              h.nb = nb; h.has = true;
            }
          }
          // At the first/last item there is nothing to slide to: it still follows, but with resistance
          const shown = h.has ? dx : dx * 0.28;
          h.root.style.transition = 'none';
          h.root.style.willChange = 'transform';
          h.root.style.transform = 'translate3d(' + shown + 'px,0,0)';
          if (h.nb) { h.nb.style.transition = 'none'; h.nb.style.transform = 'translate3d(' + (dir * h.W + shown) + 'px,0,0)'; }
        }

        function hsEnd(p, cancelled){
          const h = p.hs; p.hs = null;
          if (!h) return;
          const dx = p.dx;
          const commit = !cancelled && h.has && (Math.abs(dx) > h.W * 0.28 || (-h.dir * p.vx) > 0.3);
          hsBusy = true;
          const ease = 'transform ' + HS_ANIM_MS + 'ms ' + HS_EASE;
          h.root.style.transition = ease;
          h.root.style.transform = 'translate3d(' + (commit ? -h.dir * h.W : 0) + 'px,0,0)';
          if (h.nb) {
            h.nb.style.transition = ease;
            h.nb.style.transform = 'translate3d(' + (commit ? 0 : h.dir * h.W) + 'px,0,0)';
          }
          setTimeout(() => {
            try {
              if (h.nb) h.nb.remove();
              h.host.style.overflow = h.hostOverflow;
              h.root.style.transition = ''; h.root.style.transform = ''; h.root.style.willChange = '';
              if (commit) { if (p.cfg.hs.commit) p.cfg.hs.commit(h.dir); }
              else if (p.cfg.hs.onResume) p.cfg.hs.onResume();
            } finally {
              hsBusy = false;
            }
          }, HS_ANIM_MS + 20);
        }

        // Pull down anywhere on a glimpse to close it. It follows the finger, then glides away
        // slowly or springs back. Nothing snaps shut. Sideways drags (cfg.hs) move to the
        // next/previous item the same way, following the finger.
        let glimpsePull = null;
        let glimpsePullActive = false;
        function glimpsePullStart(e, cfg){
          const t = e.touches && e.touches[0];
          if (!t || e.touches.length > 1 || hsBusy) { glimpsePull = null; return; }
          if (cfg.ignore && e.target && e.target.closest && e.target.closest(cfg.ignore)) { glimpsePull = null; return; }
          const now = Date.now();
          glimpsePull = { cfg, x: t.clientX, y: t.clientY, lastY: t.clientY, lastT: now, v: 0, vx: 0, dx: 0, dy: 0, dragging: false, mode: null, samples: [{ x: t.clientX, t: now }] };
        }
        function glimpsePullMove(e){
          const p = glimpsePull;
          if (!p) return;
          const t = e.touches && e.touches[0];
          if (!t) return;
          const dy = t.clientY - p.y, dx = t.clientX - p.x;
          const now = Date.now();
          // Sideways speed over the last ~100ms (more reliable than one pair of events)
          p.samples.push({ x: t.clientX, t: now });
          while (p.samples.length > 2 && now - p.samples[0].t > 100) p.samples.shift();
          const first = p.samples[0];
          p.vx = (t.clientX - first.x) / Math.max(1, now - first.t);
          if (!p.dragging) {
            if (p.cfg.hs && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3 && hsStart(p)) {
              p.dragging = true; p.mode = 'h';
              glimpsePullActive = true;
              if (p.cfg.hs.onPause) p.cfg.hs.onPause();
            } else if (!p.cfg.noVertical && dy > 12 && dy > Math.abs(dx) * 1.5) {
              p.dragging = true; p.mode = 'v';
              glimpsePullActive = true;
              if (p.cfg.onPause) p.cfg.onPause();
            } else { p.lastY = t.clientY; p.lastT = now; return; }
          }
          if (e.cancelable) e.preventDefault();
          if (p.mode === 'h') { p.dx = dx; hsMove(p, dx); return; }
          p.v = (t.clientY - p.lastY) / Math.max(1, now - p.lastT);
          p.lastY = t.clientY; p.lastT = now;
          p.dy = Math.max(0, dy);
          const el = document.getElementById(p.cfg.screenId);
          if (!el) return;
          const d = p.dy * 0.6;                       // resistance: the screen moves slower than the finger
          const prog = Math.min(1, d / 360);
          el.style.transition = 'none';
          el.style.overflow = 'hidden';
          el.style.transform = 'translateY(' + d + 'px) scale(' + (1 - prog * 0.12) + ')';
          el.style.borderRadius = (prog * 28) + 'px';
          el.style.opacity = String(1 - prog * 0.45);
        }
        function glimpsePullEnd(e){
          const p = glimpsePull; glimpsePull = null;
          setTimeout(() => { glimpsePullActive = false; }, 60);
          if (!p || !p.dragging) return;
          if (p.mode === 'h') { hsEnd(p, !!(e && e.type === 'touchcancel')); return; }
          const el = document.getElementById(p.cfg.screenId);
          const d = p.dy * 0.6;
          if (!el) { if (p.cfg.onClose) p.cfg.onClose(); return; }
          if (d > 90 || p.v > 0.9) {
            // Glide off the bottom slowly, then actually close
            el.style.transition = 'transform 480ms cubic-bezier(.32,.0,.2,1), opacity 480ms ease';
            el.style.transform = 'translateY(' + window.innerHeight + 'px) scale(0.86)';
            el.style.opacity = '0';
            setTimeout(() => { if (p.cfg.onClose) p.cfg.onClose(); }, 470);
          } else {
            el.style.transition = 'transform 320ms cubic-bezier(.2,.8,.2,1), opacity 320ms ease, border-radius 320ms ease';
            el.style.transform = ''; el.style.opacity = ''; el.style.borderRadius = '';
            if (p.cfg.onResume) p.cfg.onResume();
          }
        }

        const STORY_PULL_CFG = {
          screenId: 'story-viewer-screen',
          ignore: '#story-reply-bar',
          onPause: () => { if (typeof pauseStoryTimer === 'function') pauseStoryTimer(); },
          onResume: () => { if (typeof resumeCurrentStoryTimer === 'function') resumeCurrentStoryTimer(); },
          onClose: () => { closeStoryMenu(); closeOverlay(); },
          hs: {
            neighbor: dir => { const n = storyNeighbor(dir); return n ? storyViewerHTML(n.s, n.idx) : null; },
            commit: dir => { const s = stories.find(x => x.id === currentStoryId); if (s) advanceStory(s, dir); },
            onPause: () => { if (typeof pauseStoryTimer === 'function') pauseStoryTimer(); },
            onResume: () => { if (typeof resumeCurrentStoryTimer === 'function') resumeCurrentStoryTimer(); },
          },
        };
        // The glimpse a sideways swipe would land on: next/previous item, or the next/previous person's
        // glimpses (same order the taps use)
        function storyNeighbor(dir){
          const s = stories.find(x => x.id === currentStoryId);
          if (!s) return null;
          const n = currentItemIndex + dir;
          if (n >= 0 && n < storyItems(s).length) return { s, idx: n };
          const viewable = stories.filter(x => !x.mine);
          const i = viewable.findIndex(x => x.id === currentStoryId);
          const ns = viewable[i + dir];
          if (!ns) return null;
          return { s: ns, idx: dir < 0 ? storyItems(ns).length - 1 : 0 };
        }
        function storySwipeStart(e){ glimpsePullStart(e, STORY_PULL_CFG); }
        function storySwipeMove(e){ glimpsePullMove(e); }
        function storySwipeEnd(e){ glimpsePullEnd(e); }

        // Same slow pull-down for your own glimpse ("My glimpse")
        // Shows the My glimpse page behind the viewer while it is pulled down
        function showMyGlimpsePullBackdrop(){
          const ov = document.getElementById('overlay');
          const screen = document.getElementById('my-glimpse-viewer-screen');
          if (!ov || !screen || document.getElementById('my-glimpse-pull-backdrop')) return;
          const bd = document.createElement('div');
          bd.id = 'my-glimpse-pull-backdrop';
          bd.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;background:#fff;';
          bd.innerHTML = myGlimpsesHTML().replace('data-my-glimpses-root="1"', 'data-pull-backdrop="1"');
          ov.insertBefore(bd, ov.firstChild);
          screen.style.position = 'relative';
          screen.style.zIndex = '1';
        }
        function removeMyGlimpsePullBackdrop(){
          const bd = document.getElementById('my-glimpse-pull-backdrop');
          if (bd) bd.remove();
        }
        const MY_GLIMPSE_PULL_CFG = {
          screenId: 'my-glimpse-viewer-screen',
          onPause: () => {
            showMyGlimpsePullBackdrop();
            if (typeof pauseMyGlimpseBar === 'function') pauseMyGlimpseBar();
            const v = (typeof myGlimpseVideoEl === 'function') ? myGlimpseVideoEl() : null;
            if (v) { try { v.pause(); } catch (err) {} }
          },
          onResume: () => {
            // let the spring-back finish before the page behind is removed
            setTimeout(removeMyGlimpsePullBackdrop, 330);
            if (typeof myGlimpseResumePlayback === 'function') myGlimpseResumePlayback();
          },
          // Pulling your own glimpse down returns to the "My glimpse" page rather than leaving
          onClose: () => {
            if (typeof stopGlimpsePlayback === 'function') stopGlimpsePlayback();
            try { myGlimpseViewingId = null; myGlimpseViewersOpen = false; } catch (err) {}
            if (typeof openMyGlimpses === 'function') openMyGlimpses(); else closeOverlay();
          },
          hs: {
            neighbor: dir => { const g = myGlimpseNeighbor(dir); return g ? myGlimpseViewerHTML(g) : null; },
            commit: dir => myGlimpseStep(dir),
            onPause: () => {
              if (typeof pauseMyGlimpseBar === 'function') pauseMyGlimpseBar();
              const v = (typeof myGlimpseVideoEl === 'function') ? myGlimpseVideoEl() : null;
              if (v) { try { v.pause(); } catch (err) {} }
            },
            onResume: () => { if (typeof myGlimpseResumePlayback === 'function') myGlimpseResumePlayback(); },
          },
        };
        // The glimpse of mine a sideways swipe would land on (uploading ones are skipped, like taps)
        function myGlimpseNeighbor(dir){
          const i = myGlimpses.findIndex(x => x.id === myGlimpseViewingId);
          if (i < 0) return null;
          for (let j = i + dir; j >= 0 && j < myGlimpses.length; j += dir) {
            if (!myGlimpses[j].uploading) return myGlimpses[j];
          }
          return null;
        }
        function myGlimpsePullStart(e){ glimpsePullStart(e, MY_GLIMPSE_PULL_CFG); }

        const GLIMPSES_TABLE = 'glimpses';
        const GLIMPSE_VIEWS_TABLE = 'glimpse_views';

        let lastGlimpseError = '';
        async function glimpseInsertRemote(glimpse){
          const sb = getSupabaseClient();
          if (!sb) { lastGlimpseError = 'not connected'; return false; }
          // A glimpse only exists for other people once this row is saved, so don't give up on the
          // first hiccup (expired session token, brief signal drop): refresh the session and retry
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              if (attempt > 0) {
                await new Promise(r => setTimeout(r, 1200 * attempt));
                try { await sb.auth.refreshSession(); } catch (e) {}
              }
              const { data: userRes } = await sb.auth.getUser();
              const user = userRes && userRes.user;
              if (!user) { lastGlimpseError = 'you are signed out - please sign in again'; continue; }
              const { error } = await sb.from(GLIMPSES_TABLE).insert({
                id: String(glimpse.id),
                user_id: user.id,
                data: (() => { const { uploading, uploadPct, failed, failReason, ...clean } = glimpse; return clean; })(),
              });
              if (!error || error.code === '23505') return true; // already saved = success
              lastGlimpseError = error.message || 'save failed';
              console.warn('Glimpse save failed (attempt ' + (attempt + 1) + '):', error);
            } catch (e) {
              lastGlimpseError = (e && e.message) || 'network error';
              console.warn('Glimpse save failed (attempt ' + (attempt + 1) + '):', e);
            }
          }
          return false;
        }

        async function glimpseDeleteRemote(id){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(GLIMPSES_TABLE).delete().eq('id', String(id));
            return !error;
          } catch (e) { return false; }
        }

        const viewedGlimpsesThisSession = new Set();
        const GLIMPSE_VIEW_PENDING_KEY = 'glimpse-views-pending-v1';
        function readPendingGlimpseViews(){
          try { return JSON.parse(localStorage.getItem(GLIMPSE_VIEW_PENDING_KEY) || '[]') || []; } catch (e) { return []; }
        }
        function writePendingGlimpseViews(list){
          try { localStorage.setItem(GLIMPSE_VIEW_PENDING_KEY, JSON.stringify(list.slice(-200))); } catch (e) {  }
        }
        // Records "this account watched this glimpse" in glimpse_views (the durable, cross-device
        // record the ring reads on the next login)
        async function writeGlimpseView(sb, userId, key){
          try {
            let { error } = await sb.from(GLIMPSE_VIEWS_TABLE)
              .upsert({ glimpse_id: key, user_id: userId }, { onConflict: 'glimpse_id,user_id', ignoreDuplicates: true });
            if (!error) return true;
            ({ error } = await sb.from(GLIMPSE_VIEWS_TABLE).insert({ glimpse_id: key, user_id: userId }));
            if (!error) return true;
            return error.code === '23505' || /duplicate/i.test(error.message || '');
          } catch (e) { return false; }
        }
        async function flushPendingGlimpseViews(){
          const pending = readPendingGlimpseViews();
          if (!pending.length) return;
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return;
          const mine = pending.filter(v => v.uid === userId);
          const others = pending.filter(v => v.uid !== userId);
          const stillFailing = [];
          for (const v of mine) {
            if (!(await writeGlimpseView(sb, userId, String(v.id)))) stillFailing.push(v);
          }
          writePendingGlimpseViews(others.concat(stillFailing));
        }
        // ---- Ring "seen" marker (glimpse_story_seen) ----
        const GLIMPSE_SEEN_TABLE = 'glimpse_story_seen';
        const GLIMPSE_SEEN_PENDING_KEY = 'glimpse-seen-pending-v1';
        let glimpseSeenServer = {}; // authorId -> newest glimpse id (number) this account has opened
        function resetGlimpseSeenServer(){ glimpseSeenServer = {}; }
        function readPendingGlimpseSeen(){
          try { return JSON.parse(localStorage.getItem(GLIMPSE_SEEN_PENDING_KEY) || '[]') || []; } catch (e) { return []; }
        }
        function writePendingGlimpseSeen(list){
          try { localStorage.setItem(GLIMPSE_SEEN_PENDING_KEY, JSON.stringify(list.slice(-100))); } catch (e) {  }
        }
        async function writeGlimpseSeen(sb, userId, authorId, newestId){
          try {
            const { error } = await sb.from(GLIMPSE_SEEN_TABLE)
              .upsert({ user_id: userId, author_id: String(authorId), newest_glimpse_id: String(newestId), seen_at: new Date().toISOString() },
                      { onConflict: 'user_id,author_id' });
            return !error;
          } catch (e) { return false; }
        }
        async function recordGlimpseSeen(authorId, newestId){
          if (authorId == null || !newestId) return false;
          const authorKey = String(authorId);
          if ((glimpseSeenServer[authorKey] || 0) < Number(newestId)) glimpseSeenServer[authorKey] = Number(newestId);
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          const queue = () => {
            const uid = userId || glimpseViewerUid();
            if (!uid) return;
            const list = readPendingGlimpseSeen().filter(v => !(v.uid === uid && v.author === authorKey));
            list.push({ uid, author: authorKey, id: String(newestId) });
            writePendingGlimpseSeen(list);
          };
          if (!sb || !userId) { queue(); return false; }
          const ok = await writeGlimpseSeen(sb, userId, authorKey, newestId);
          if (!ok) queue();
          return ok;
        }
        async function flushPendingGlimpseSeen(){
          const pending = readPendingGlimpseSeen();
          if (!pending.length) return;
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return;
          const mine = pending.filter(v => v.uid === userId);
          const others = pending.filter(v => v.uid !== userId);
          const stillFailing = [];
          for (const v of mine) {
            if (!(await writeGlimpseSeen(sb, userId, v.author, v.id))) stillFailing.push(v);
          }
          writePendingGlimpseSeen(others.concat(stillFailing));
        }
        async function loadGlimpseSeenFromServer(userId){
          try {
            const sb = getSupabaseClient();
            if (!sb || !userId) return;
            const { data, error } = await sb.from(GLIMPSE_SEEN_TABLE).select('author_id, newest_glimpse_id').eq('user_id', userId);
            if (error || !data) return;
            data.forEach(r => {
              const n = Number(r.newest_glimpse_id) || 0;
              const k = String(r.author_id);
              if ((glimpseSeenServer[k] || 0) < n) glimpseSeenServer[k] = n;
            });
          } catch (e) {  }
        }
        function storyNewestItemId(st){
          return (st && st.items && st.items.length) ? Math.max(...st.items.map(it => Number(it.id) || 0)) : 0;
        }

        async function glimpseViewRemote(glimpseId){
          const key = String(glimpseId);
          if (viewedGlimpsesThisSession.has(key)) return false;
          viewedGlimpsesThisSession.add(key);
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) { viewedGlimpsesThisSession.delete(key); return false; }
          const ok = await writeGlimpseView(sb, userId, key);
          if (!ok) {
            viewedGlimpsesThisSession.delete(key);
            const list = readPendingGlimpseViews();
            if (!list.some(v => v.uid === userId && String(v.id) === key)) list.push({ uid: userId, id: key });
            writePendingGlimpseViews(list);
          }
          return ok;
        }

        let remoteGlimpsesLoaded = false;

        // ---- Glimpses that are still uploading / never finished ----
        const glimpsesUploadingNow = new Set();
        const glimpseReinsertTried = new Set();
        const glimpsesBeingDeleted = new Set();
        // id -> local blob
        const glimpseLocalPreview = {};
        function glimpseDisplayUrl(g){
          if (g.mediaUrl && g.mediaUrl.indexOf('blob:') !== 0) return g.mediaUrl;
          return g.mediaUrl || glimpseLocalPreview[g.id] || '';
        }
        function glimpseUploadLabelText(g){
          return `Uploading ${g.uploadPct || 0}% - keep Stittch open`;
        }

        // ---- Glimpse outbox (IndexedDB) ----
        const GLIMPSE_OUTBOX_DB = 'stitch-glimpse-outbox-v1';
        const GLIMPSE_OUTBOX_STORE = 'files';
        function glimpseOutboxOpen(){
          return new Promise((resolve) => {
            try {
              if (!window.indexedDB) { resolve(null); return; }
              const req = indexedDB.open(GLIMPSE_OUTBOX_DB, 1);
              req.onupgradeneeded = () => { try { req.result.createObjectStore(GLIMPSE_OUTBOX_STORE, { keyPath: 'id' }); } catch (e) {} };
              req.onsuccess = () => resolve(req.result);
              req.onerror = () => resolve(null);
              req.onblocked = () => resolve(null);
            } catch (e) { resolve(null); }
          });
        }
        async function glimpseOutboxPut(id, file){
          const db = await glimpseOutboxOpen();
          if (!db) return false;
          return new Promise((resolve) => {
            try {
              const tx = db.transaction(GLIMPSE_OUTBOX_STORE, 'readwrite');
              tx.objectStore(GLIMPSE_OUTBOX_STORE).put({ id: String(id), uid: glimpseViewerUid(), file, ts: Date.now() });
              tx.oncomplete = () => { db.close(); resolve(true); };
              tx.onerror = tx.onabort = () => { db.close(); resolve(false); };
            } catch (e) { try { db.close(); } catch (e2) {} resolve(false); }
          });
        }
        async function glimpseOutboxGet(id){
          const db = await glimpseOutboxOpen();
          if (!db) return null;
          return new Promise((resolve) => {
            try {
              const req = db.transaction(GLIMPSE_OUTBOX_STORE, 'readonly').objectStore(GLIMPSE_OUTBOX_STORE).get(String(id));
              req.onsuccess = () => { db.close(); resolve(req.result ? req.result.file : null); };
              req.onerror = () => { db.close(); resolve(null); };
            } catch (e) { try { db.close(); } catch (e2) {} resolve(null); }
          });
        }
        async function glimpseOutboxDelete(id){
          const db = await glimpseOutboxOpen();
          if (!db) return;
          try {
            const tx = db.transaction(GLIMPSE_OUTBOX_STORE, 'readwrite');
            tx.objectStore(GLIMPSE_OUTBOX_STORE).delete(String(id));
            tx.oncomplete = tx.onerror = tx.onabort = () => { try { db.close(); } catch (e) {} };
          } catch (e) { try { db.close(); } catch (e2) {} }
          if (glimpseLocalPreview[id]) { try { URL.revokeObjectURL(glimpseLocalPreview[id]); } catch (e) {} delete glimpseLocalPreview[id]; }
        }
        // Loads saved files back after a reload so failed glimpses get their thumbnail back, and
        // clears out files for glimpses that no longer exist (expired/deleted/posted elsewhere)
        async function glimpseOutboxHydrate(){
          const db = await glimpseOutboxOpen();
          if (!db) return;
          const records = await new Promise((resolve) => {
            try {
              const req = db.transaction(GLIMPSE_OUTBOX_STORE, 'readonly').objectStore(GLIMPSE_OUTBOX_STORE).getAll();
              req.onsuccess = () => resolve(req.result || []);
              req.onerror = () => resolve([]);
            } catch (e) { resolve([]); }
          });
          try { db.close(); } catch (e) {}
          const uid = glimpseViewerUid();
          let touched = false;
          records.forEach(r => {
            if (uid && r.uid && r.uid !== uid) return; // belongs to another account on this device
            const g = myGlimpses.find(x => String(x.id) === r.id);
            if (!g) { if (Date.now() - (r.ts || 0) > GLIMPSE_LIFETIME_MS + 3600 * 1000) glimpseOutboxDelete(r.id); return; }
            if (r.file && !glimpseLocalPreview[g.id]) { try { glimpseLocalPreview[g.id] = URL.createObjectURL(r.file); touched = true; } catch (e) {} }
          });
          if (touched) refreshMyGlimpses();
        }

        // Circular progress spinner shown on the right of a glimpse row while it uploads.
        function glimpseSpinnerHTML(g){
          const pct = Math.max(0, Math.min(100, Number(g.uploadPct) || 0));
          const R = 15, C = 2 * Math.PI * R;
          const off = C * (1 - pct / 100);
          const indeterminate = pct <= 0;
          return `
            <div id="glimpse-spinner-${g.id}" class="flex-shrink-0 relative flex items-center justify-center" style="width:2.25rem;height:2.25rem;" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
              <svg viewBox="0 0 36 36" width="36" height="36" class="${indeterminate ? 'glimpse-spin' : ''}" style="transform:rotate(-90deg);">
                <circle cx="18" cy="18" r="${R}" fill="none" stroke="rgba(10,37,64,0.10)" stroke-width="3"/>
                <circle id="glimpse-spinner-arc-${g.id}" cx="18" cy="18" r="${R}" fill="none" stroke="${ROYAL}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(indeterminate ? C * 0.75 : off).toFixed(2)}" style="transition:stroke-dashoffset .25s ease;"/>
              </svg>
            </div>`;
        }
        function updateGlimpseUploadLabel(g){
          const v = document.getElementById('glimpse-upload-viewer-' + g.id);
          if (v) v.textContent = glimpseUploadLabelText(g);
          const arc = document.getElementById('glimpse-spinner-arc-' + g.id);
          if (arc) {
            const R = 15, C = 2 * Math.PI * R;
            const pct = Math.max(0, Math.min(100, Number(g.uploadPct) || 0));
            arc.setAttribute('stroke-dashoffset', (C * (1 - pct / 100)).toFixed(2));
            const svg = arc.ownerSVGElement;
            if (svg && pct > 0) svg.classList.remove('glimpse-spin');
          }
          const box = document.getElementById('glimpse-spinner-' + g.id);
          if (box) box.setAttribute('aria-valuenow', String(Number(g.uploadPct) || 0));
        }

        // Compares my saved glimpses with what the server actually has
        let glimpseNeverUploadedNoticeShown = false;
        function reconcileMyGlimpsesWithServer(rows, me){
          if (!me) return;
          const mineRows = rows.filter(r => r.user_id === me.id);
          const mineRemote = new Set(mineRows.map(r => String(r.id)));
          let changed = false;
          const newlyFailed = [];

          // 1) Restore my own glimpses that exist on the server but are missing here.
          const localIds = new Set(myGlimpses.map(g => String(g.id)));
          mineRows.forEach(r => {
            if (localIds.has(String(r.id)) || glimpsesBeingDeleted.has(String(r.id))) return;
            const d = r.data || {};
            const created = Number(d.createdAt || d.id || Date.parse(r.created_at) || 0);
            if (created && created < Date.now() - GLIMPSE_LIFETIME_MS) return;
            const idNum = Number(d.id) || Number(r.id) || Date.parse(r.created_at) || Date.now();
            const { uploading, uploadPct, failed, failReason, ...clean } = d;
            myGlimpses.push({ viewers: [], type: 'text', ...clean, id: idNum, createdAt: created || idNum });
            changed = true;
          });
          if (changed) myGlimpses.sort((a, b) => (b.id || 0) - (a.id || 0));

          // 2) Anything that is on the server is posted -- clear any stale failed flag.
          myGlimpses.forEach(g => {
            if (mineRemote.has(String(g.id)) && (g.failed || g.failReason)) {
              delete g.failed; delete g.failReason; changed = true;
              glimpseOutboxDelete(g.id);
            }
          });

          // 3) Anything the server doesn't have and nothing is working on: mark failed (keep it).
          myGlimpses.forEach(g => {
            if (glimpsesUploadingNow.has(g.id) || g.uploading) return;
            if (mineRemote.has(String(g.id))) return;
            if (g.failed) return;
            if ((Date.now() - Number(g.createdAt || g.id || 0)) < 90 * 1000) return; // just posted, still saving
            const isMedia = g.mediaType === 'image' || g.mediaType === 'video';
            const hasRealUrl = !!g.mediaUrl && g.mediaUrl.indexOf('blob:') !== 0;
            if (isMedia && !hasRealUrl) {
              g.failed = true; g.failReason = "upload didn't finish";
              changed = true; newlyFailed.push(g);
              return;
            }
            // Text glimpse / media that already has its link: just the row is missing -- re-send it.
            if (!glimpseReinsertTried.has(g.id)) {
              glimpseReinsertTried.add(g.id);
              glimpseInsertRemote(g).then(ok => {
                if (ok) return;
                const cur = myGlimpses.find(x => x.id === g.id);
                if (cur && !cur.failed) {
                  cur.failed = true; cur.failReason = lastGlimpseError || "save didn't finish";
                  queueSaveUserState(); refreshMyGlimpses(); refreshStoryStrip();
                }
              }).catch(() => {});
            }
          });

          if (changed) {
            queueSaveUserState();
            refreshMyGlimpses();
            refreshStoryStrip();
            syncMyGlimpsesViewedFromStorage();
            if (newlyFailed.length && !glimpseNeverUploadedNoticeShown && typeof openAppAlertModal === 'function') {
              glimpseNeverUploadedNoticeShown = true;
              openAppAlertModal(newlyFailed.length > 1
                ? "Some glimpses didn't finish uploading (weak connection). They're saved in My glimpse - tap Retry to post them."
                : "A glimpse didn't finish uploading (weak connection). It's saved in My glimpse - tap Retry to post it.");
            }
          }
          glimpseOutboxHydrate().catch(() => {});
        }

        async function loadRemoteGlimpses(){
          const changed = await loadRemoteGlimpsesCore();
          try { startGlimpseMediaWarmup(); } catch (e) {}
          return changed;
        }

        async function loadRemoteGlimpsesCore(){
          const sb = getSupabaseClient();
          if (!sb) { remoteGlimpsesLoaded = true; return false; }
          try {
            const { data: userRes } = await sb.auth.getUser().catch(() => ({ data: null }));
            let me = userRes && userRes.user;
            // getUser() is a network call and can come back empty on a weak connection or while the
            // session token refreshes. Without knowing who "me" is, my own glimpse would be treated
            // as someone else's story and show up a second time (until the next refresh removed it)
            if (!me && typeof getCachedAuthUser === 'function') { try { me = await getCachedAuthUser(); } catch (e) {} }
            const meId = (me && me.id) || glimpseViewerUid();
            if (!meId) { remoteGlimpsesLoaded = true; return false; }
            const meObj = me || { id: meId };
            const cutoffIso = new Date(Date.now() - GLIMPSE_LIFETIME_MS).toISOString();
            const { data, error } = await sb.from(GLIMPSES_TABLE)
              .select('id, user_id, data, created_at')
              .gte('created_at', cutoffIso)
              .order('created_at', { ascending: true });
            remoteGlimpsesLoaded = true;
            if (error || !data) return false;
            flushPendingGlimpseViews().catch(() => {});
            if (meObj) {
              await flushPendingGlimpseSeen().catch(() => {});
              await loadGlimpseSeenFromServer(meObj.id);
              // Your own ring: grey again if this account already opened its newest glimpse.
              try { syncMyGlimpsesViewedFromStorage(); refreshStoryStrip(); } catch (e) {}
            }
            try { reconcileMyGlimpsesWithServer(data, meObj); } catch (e) {}

            // Other people's glimpses only: never my own account's rows, and never a row that is
            // already one of my local glimpses (same id), whatever its user_id says
            const myLocalIds = new Set(myGlimpses.map(g => String(g.id)));
            try { await loadUserBlocks(); } catch (e) {}
            const rows = data.filter(row => row.user_id !== meId && !myLocalIds.has(String(row.id)) && !isBlockedWith(row.user_id));
            const glimpseSig = st => String(st.id) + ':' + ((st.items || []).map(it => it.id).join('/'));
            const otherIdsBefore = stories.filter(s => !s.mine).map(glimpseSig).sort().join(',');
            if (!rows.length) {
              stories = stories.filter(s => s.mine);
              return otherIdsBefore !== '';
            }
            const authorIds = [...new Set(rows.map(r => r.user_id))];
            const { data: profiles } = await sb.from(PUBLIC_PROFILES_TABLE).select('*').in('user_id', authorIds);
            const profileById = {};
            (profiles || []).forEach(p => { profileById[p.user_id] = p; });

            const byAuthor = {};
            rows.forEach(row => {
              (byAuthor[row.user_id] = byAuthor[row.user_id] || []).push({
                id: row.id,
                ...row.data,
                createdAt: (row.created_at ? Date.parse(row.created_at) : 0) || (row.data && row.data.createdAt) || 0,
              });
            });

            const previouslyViewed = {};
            stories.forEach(s => {
              if (s.mine) return;
              previouslyViewed[s.id] = {
                viewed: !!s.viewed,
                newestId: (s.items && s.items.length) ? Math.max(...s.items.map(it => it.id || 0)) : 0,
              };
            });
            const persistedViewed = loadPersistedViewedGlimpses(meId);
            // The in-memory/localStorage checks above only cover "already viewed earlier this browser
            // session/on this device"
            let myViewedGlimpseIds = new Set();
            if (meId) {
              try {
                const glimpseIds = rows.map(r => String(r.id));
                const { data: myViews } = await sb.from(GLIMPSE_VIEWS_TABLE)
                  .select('glimpse_id').eq('user_id', meId).in('glimpse_id', glimpseIds);
                (myViews || []).forEach(v => myViewedGlimpseIds.add(String(v.glimpse_id)));
              } catch (e) { /* best-effort -- the in-memory/localStorage checks still apply */ }
            }
            const remoteStories = Object.keys(byAuthor).map(userId => {
              const profile = profileById[userId];
              const items = byAuthor[userId];
              const first = items[0];
              const newestId = Math.max(...items.map(it => it.id || 0));
              const inMemory = previouslyViewed[userId];
              const persisted = persistedViewed[userId];
              const viewed = (!!inMemory && inMemory.viewed && inMemory.newestId >= newestId)
                || (!!persisted && persisted.newestId >= newestId)
                || (glimpseSeenServer[String(userId)] || 0) >= newestId
                || myViewedGlimpseIds.has(String(newestId));
              return {
                id: userId,
                name: (profile && (profile.name || profile.username)) || 'Stittch member',
                icon: first.icon || 'user',
                bg: profile && profile.photo ? '' : 'bg-blue-50',
                photo: (profile && profile.photo) || null,
                otherUserId: userId,
                items,
                viewed,
                mine: false,
              };
            });
            stories = [...stories.filter(s => s.mine), ...remoteStories.filter(st => String(st.otherUserId) !== String(meId))];
            reorderStoriesByViewed();
            const otherIdsAfter = remoteStories.map(glimpseSig).sort().join(',');
            return otherIdsAfter !== otherIdsBefore;
          } catch (e) { remoteGlimpsesLoaded = true; return false; }
        }

        let myGlimpses = [];
        let myGlimpsesViewed = false;
        let openMyGlimpseMenuId = null;

        // ---- Glimpses (stories) persistence + viewed tracking ----
        let __lastKnownGlimpseUid = null;
        function glimpseViewerUid(){
          try {
            if (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser && _cachedAuthUser.id) {
              __lastKnownGlimpseUid = _cachedAuthUser.id;
              return __lastKnownGlimpseUid;
            }
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && /^sb-.*-auth-token$/.test(k)) {
                const v = JSON.parse(localStorage.getItem(k) || 'null');
                const u = v && (v.user || (v.currentSession && v.currentSession.user));
                if (u && u.id) { __lastKnownGlimpseUid = u.id; return u.id; }
              }
            }
          } catch (e) {  }
          return __lastKnownGlimpseUid;
        }
        function myGlimpseViewedStorageKey(){
          const uid = glimpseViewerUid();
          return uid ? `my-glimpse-viewed-v1:${uid}` : null;
        }
        function persistMyGlimpsesViewed(){
          try {
            const key = myGlimpseViewedStorageKey();
            if (!key) return;
            const newestId = myGlimpses.length ? Math.max(...myGlimpses.map(g => g.id || 0)) : 0;
            localStorage.setItem(key, String(newestId));
          } catch (e) {  }
        }
        function syncMyGlimpsesViewedFromStorage(){
          try {
            const key = myGlimpseViewedStorageKey();
            if (!key || !myGlimpses.length) { myGlimpsesViewed = false; return; }
            const stored = parseInt(localStorage.getItem(key) || '0', 10);
            const newestId = Math.max(...myGlimpses.map(g => g.id || 0));
            const uid = glimpseViewerUid();
            const serverSeen = uid ? (glimpseSeenServer[String(uid)] || 0) : 0;
            myGlimpsesViewed = stored >= newestId || serverSeen >= newestId;
          } catch (e) { myGlimpsesViewed = false; }
        }

        const GLIMPSE_LIFETIME_MS = 24 * 60 * 60 * 1000;

        function glimpsesViewedStorageKey(uid){
          const id = uid || glimpseViewerUid();
          return id ? `glimpses-viewed-v1:${id}` : null;
        }

        function loadPersistedViewedGlimpses(uid){
          try {
            const key = glimpsesViewedStorageKey(uid);
            if (!key) return {};
            const raw = localStorage.getItem(key);
            const map = raw ? (JSON.parse(raw) || {}) : {};
            const cutoff = Date.now() - GLIMPSE_LIFETIME_MS;
            let changed = false;
            Object.keys(map).forEach(id => {
              const entry = (map[id] && typeof map[id] === 'object') ? map[id] : { newestId: 0, ts: map[id] };
              if (!(entry.ts > cutoff)) { delete map[id]; changed = true; }
              else { map[id] = entry; }
            });
            if (changed) { try { localStorage.setItem(key, JSON.stringify(map)); } catch (e) {  } }
            return map;
          } catch (e) { return {}; }
        }

        function persistGlimpseViewed(story, uid){
          try {
            const key = glimpsesViewedStorageKey(uid);
            if (!key) return;
            const authorId = story && story.id;
            if (authorId == null) return;
            const newestId = (story.items && story.items.length) ? Math.max(...story.items.map(it => it.id || 0)) : 0;
            const map = loadPersistedViewedGlimpses(uid);
            map[authorId] = { newestId, ts: Date.now() };
            localStorage.setItem(key, JSON.stringify(map));
          } catch (e) {  }
        }

        function purgeExpiredGlimpses(){
          const cutoff = Date.now() - GLIMPSE_LIFETIME_MS;
          const before = myGlimpses.length;
          // One entry per glimpse id. Racing loads (account data, server restore, retry) can briefly
          // leave two copies; keep the one that is still uploading or already has its real link
          const seenIds = new Map();
          const score = x => (x.uploading ? 2 : 0) + ((x.mediaUrl && String(x.mediaUrl).indexOf('blob:') !== 0) ? 1 : 0);
          myGlimpses.forEach(g => {
            const k = String(g.id);
            const prev = seenIds.get(k);
            if (!prev || score(g) > score(prev)) seenIds.set(k, g);
          });
          if (seenIds.size !== myGlimpses.length) myGlimpses = myGlimpses.filter(g => seenIds.get(String(g.id)) === g);
          myGlimpses = myGlimpses.filter(g => (g.createdAt || g.id || 0) > cutoff);
          const changed = myGlimpses.length !== before;
          if (changed) queueSaveUserState();
          return changed;
        }

        function glimpseComposeBg(){
          return document.body.classList.contains('dark-mode') ? '#000000' : '#ffffff';
        }
        const GLIMPSE_COMPOSE_FONTS = [
          "'Montserrat', system-ui, -apple-system, sans-serif",
          "'Gendy', 'Montserrat', sans-serif",
          "Georgia, 'Times New Roman', serif",
          "'Courier New', Courier, monospace",
          "'Brush Script MT', cursive",
        ];
        const GLIMPSE_COMPOSE_FONT_SIZE = '1.5rem';
        let glimpseComposeText = '';
        let glimpseComposeFontIndex = 0;

        // ---- My Glimpses screen (own stories + viewers) ----
        function openMyGlimpses(){
          purgeExpiredGlimpses();
          // Pause any feed post video autoplaying underneath before showing this glimpse overlay
          // (see openStoryOverlay for the same fix)
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = myGlimpsesHTML();
        }

        function refreshMyGlimpses(){
          purgeExpiredGlimpses();
          const ov = document.getElementById('overlay');
          // Only redraw when the My glimpse page is actually the one on screen
          if (ov && !ov.classList.contains('hidden') && ov.querySelector('[data-my-glimpses-root]')) {
            const scroller = ov.querySelector('.overflow-y-auto');
            const top = scroller ? scroller.scrollTop : 0;
            ov.innerHTML = myGlimpsesHTML();
            const scroller2 = ov.querySelector('.overflow-y-auto');
            if (scroller2 && top) scroller2.scrollTop = top;
          }
        }

        function myGlimpsesHTML(){
          return `
            <div class="flex flex-col h-full bg-white relative" data-my-glimpses-root="1">
              ${window.innerWidth < 1100 ? overlayHeader('My glimpse', '20px', 'closeOverlay()', null, { close: true }) : `<div class="flex items-center justify-start gap-4 px-5 pb-4 border-b border-gray-100 flex-shrink-0" style="padding-top:var(--top-safe-pad);background:transparent !important;">
                <button onclick="closeOverlay()" class="flex items-center flex-shrink-0" style="color:${NAVY};">${IconBold('close','w-5 h-5')}</button>
                <div class="text-xl font-bold font-display text-left" style="color:${NAVY};min-width:0;">My glimpse</div>
              </div>`}
              <div class="flex-1 overflow-y-auto flex flex-col">
                ${myGlimpses.length === 0 ? '' : myGlimpses.map(myGlimpseRow).join('')}
                <div class="${myGlimpses.length === 0 ? 'flex-1 flex flex-col items-center justify-center' : ''}" style="${myGlimpses.length === 0 ? 'padding-bottom:12vh;' : ''}">
                ${myGlimpses.length === 0 ? `                <div class="px-6 pt-2 pb-4 flex justify-center">
                  <button type="button" onclick="composeGlimpseMedia()" class="glimpse-add-pill filter-pill nowrap-pill justify-center font-display" style="padding:12px 30px;gap:8px;min-width:min(200px,100%);">
                    ${Icon('addGlimpseOutline','w-5 h-5')}
                    <span>Add glimpse</span>
                  </button>
                </div>` : ''}
                <div class="px-6 pb-6 text-center text-xs text-gray-400 leading-relaxed" style="${myGlimpses.length > 0 ? 'padding-top:24vh;' : ''}">
                  Your glimpses are private to your Stittch network and disappear after 24 hours.
                </div>
                </div>
              </div>
              ${myGlimpses.length > 0 ? `<button type="button" onclick="composeGlimpseMedia()" title="Add glimpse" aria-label="Add glimpse" class="fixed flex items-center justify-center text-white rounded-2xl shadow-lg z-30" style="right:1.25rem;bottom:calc(2.75rem + env(safe-area-inset-bottom, 0px));width:2.5rem;height:2.5rem;background:rgba(30,144,255,0.85);">${IconBold('plus','w-5 h-5')}</button>` : ''}
            </div>`;
        }

        function myGlimpseRow(g){
          const thumbUrl = glimpseDisplayUrl(g);
          const isMedia = g.mediaType === 'image' || g.mediaType === 'video';
          const thumb = (g.mediaType === 'image' && thumbUrl)
            ? `<img alt="Post image" src="${thumbUrl}" class="w-full h-full object-cover">`
            : (g.mediaType === 'video' && thumbUrl)
              ? `<video src="${thumbUrl}" class="w-full h-full object-cover" muted ${glimpseVideoAttrs(g.trimStart, g.trimEnd)}></video>`
              : silhouetteIcon(g.icon,'w-6 h-6');
          // Sub-line under the time: "keep Stittch open" while uploading, the reason when it failed.
          const subLine = g.uploading
            ? `<div id="glimpse-upload-label-${g.id}" class="text-xs mt-0.5" style="color:${ROYAL};">keep Stittch open</div>`
            : (g.failed ? `<div class="text-xs mt-0.5" style="color:#ef4444;">Couldn't post - tap the arrow to retry</div>` : '');
          // Right-hand status, between the text and the three dots: progress spinner while
          // uploading, Retry button when it couldn't be posted
          const status = g.uploading
            ? glimpseSpinnerHTML(g)
            : (g.failed ? `<button type="button" onclick="retryMyGlimpse(${g.id})" aria-label="Tap to retry" title="Tap to retry" class="flex-shrink-0 flex items-center justify-center rounded-full" style="width:2.25rem;height:2.25rem;background:rgba(239,68,68,0.10);color:#ef4444;"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg></button>` : '');
          return `
            <div class="flex items-center gap-3 px-4 py-3 border-b border-gray-50 relative" id="glimpse-row-${g.id}">
              <button type="button" onclick="viewMyGlimpse(${g.id})" aria-label="Open glimpse" class="rounded-full flex items-center justify-center text-white overflow-hidden flex-shrink-0" style="width:3.5rem;height:3.5rem;padding:0;border:0;${g.bgStyle}">${thumb}</button>
              <button onclick="viewMyGlimpse(${g.id})" class="flex-1 min-w-0 text-left">
                <div class="text-[15px] font-semibold text-gray-800">${g.timeLabel}</div>
                ${subLine}
              </button>
              ${status}
              <button onclick="toggleMyGlimpseMenu(${g.id})" aria-label="Glimpse menu" class="hdr-circ glimpse-row-menu">${gradIcon(Icon('menuBars','w-6 h-6'))}</button>
            </div>`;
        }

        // Three-dash menu on a glimpse row: a sheet that pulls up from the bottom (same as the
        // feed's post menu), mounted on <body> so it always sits above the page
        function glimpseRowMenuHTML(g){
          const rows = [];
          if (!(g.uploading || g.failed)) rows.push({ onclick: `closeMyGlimpseMenu(); openShareGlimpse(${g.id});`, icon: 'shareNodes', label: 'Share glimpse' });
          rows.push({ onclick: `closeMyGlimpseMenu(); deleteMyGlimpse(${g.id});`, icon: 'trash', label: 'Delete glimpse', cls: 'text-red-500' });
          return classMenuSheetHTML('closeMyGlimpseMenu', rows);
        }

        function removeMyGlimpseMenuSheet(){
          document.querySelectorAll('[data-glimpse-menu-sheet]').forEach(el => el.remove());
        }

        function closeMyGlimpseMenu(){
          const wasOpen = openMyGlimpseMenuId !== null;
          openMyGlimpseMenuId = null;
          removeMyGlimpseMenuSheet();
          // Opened from the glimpse you are watching: carry on playing once the sheet is gone
          if (wasOpen && document.getElementById('my-glimpse-viewer-screen') && !myGlimpseViewersOpen && typeof resumeMyGlimpseBar === 'function') resumeMyGlimpseBar();
        }
        function openMyGlimpseViewerMenu(id){
          if (typeof pauseMyGlimpseBar === 'function') pauseMyGlimpseBar();
          toggleMyGlimpseMenu(id);
        }

        function toggleMyGlimpseMenu(id){
          const wasOpen = openMyGlimpseMenuId === id;
          closeMyGlimpseMenu();
          if (wasOpen) return;
          const g = myGlimpses.find(x => x.id === id);
          if (!g) return;
          openMyGlimpseMenuId = id;
          const wrap = document.createElement('div');
          wrap.innerHTML = glimpseRowMenuHTML(g);
          while (wrap.firstElementChild) {
            const el = wrap.firstElementChild;
            el.setAttribute('data-glimpse-menu-sheet', '1');
            document.body.appendChild(el);
          }
        }

        function viewMyGlimpse(id){
          const g = myGlimpses.find(x => x.id === id);
          if (!g) return;
          // A glimpse that hasn't finished uploading has nothing to play yet
          if (g.uploading) {
            const ovNow = document.getElementById('overlay');
            const onMyGlimpsePage = !!(ovNow && !ovNow.classList.contains('hidden') && ovNow.querySelector('[data-my-glimpses-root]'));
            if (!onMyGlimpsePage) openMyGlimpses();
            return;
          }
          currentStoryId = null;
          currentItemIndex = 0;
          myGlimpseViewingId = id;
          myGlimpseViewersOpen = false;
          myGlimpsesViewed = true;
          persistMyGlimpsesViewed();
          try {
            const uid = glimpseViewerUid();
            const newestMine = myGlimpses.length ? Math.max(...myGlimpses.map(x => x.id || 0)) : 0;
            if (uid && newestMine) recordGlimpseSeen(uid, newestMine);
          } catch (e) {  }
          refreshStoryStrip();
          // Pause any feed post video autoplaying underneath before showing this glimpse overlay
          // (see openStoryOverlay for the same fix)
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          if (!ov) return;
          try {
            ov.innerHTML = myGlimpseViewerHTML(g);
          } catch (e) {
            console.error('Glimpse failed to render:', e);
            ov.classList.add('hidden');
            ov.innerHTML = '';
            return;
          }
          ov.classList.remove('hidden');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          glimpseFitCaption('my-glimpse-caption');
          loadGlimpseViewers(g);
          // Images run the bar straight away; videos start it once their real length is known
          if (!(g.mediaType === 'video' && glimpseDisplayUrl(g))) startMyGlimpseBar(g.id, MY_GLIMPSE_IMAGE_MS);
        }

        // ---- Own glimpses: hold to pause, tap left = previous, tap right = next ----
        let myGlimpseViewingId = null;
        let myGlimpsePressAt = 0;
        function myGlimpseVideoEl(){
          return myGlimpseViewingId === null ? null : document.getElementById('my-glimpse-video-' + myGlimpseViewingId);
        }
        function myGlimpsePressStart(e){
          if (e && e.cancelable) e.preventDefault();
          myGlimpsePressAt = Date.now();
          pauseMyGlimpseBar();
          const v = myGlimpseVideoEl();
          if (v) { try { v.pause(); } catch (err) {} }
        }
        function myGlimpseResumePlayback(){
          const v = myGlimpseVideoEl();
          if (v && myGlimpseBarId !== null) { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
          resumeMyGlimpseBar();
        }
        function myGlimpsePressEnd(e, dir){
          if (e && e.cancelable) e.preventDefault();
          if (glimpsePullActive) return;
          if (Date.now() - myGlimpsePressAt < 250) myGlimpseStep(dir);
          else myGlimpseResumePlayback();
        }
        function myGlimpsePressCancel(){
          if (glimpsePullActive) return;
          if (myGlimpsePressAt) myGlimpseResumePlayback();
        }
        function myGlimpseStep(dir){
          myGlimpsePressAt = 0;
          const i = myGlimpses.findIndex(x => x.id === myGlimpseViewingId);
          if (i < 0) { openMyGlimpses(); return; }
          for (let j = i + dir; j >= 0 && j < myGlimpses.length; j += dir) {
            if (!myGlimpses[j].uploading) { viewMyGlimpse(myGlimpses[j].id); return; }
          }
          if (dir > 0) openMyGlimpses();      // nothing after the last one
          else viewMyGlimpse(myGlimpses[i].id); // nothing before the first: replay it
        }

        // ---- Progress bar on your own glimpse (same look as the WhatsApp status bar) ----
        const MY_GLIMPSE_IMAGE_MS = GLIMPSE_STILL_MS;
        let myGlimpseBarTimer = null;
        let myGlimpseBarId = null;
        let myGlimpseBarDurationMs = 0;
        let myGlimpseBarElapsedMs = 0;
        let myGlimpseBarStartedAt = 0;
        function clearMyGlimpseBar(){
          if (myGlimpseBarTimer) { clearTimeout(myGlimpseBarTimer); myGlimpseBarTimer = null; }
        }
        function myGlimpseBarRun(){
          clearMyGlimpseBar();
          const fill = document.getElementById('my-glimpse-bar-fill-' + myGlimpseBarId);
          if (!fill) return;
          const remaining = Math.max(0, myGlimpseBarDurationMs - myGlimpseBarElapsedMs);
          myGlimpseBarStartedAt = Date.now();
          fill.style.transition = 'none';
          fill.style.width = Math.min(100, (myGlimpseBarElapsedMs / myGlimpseBarDurationMs) * 100) + '%';
          void fill.offsetWidth;
          fill.style.transition = 'width ' + remaining + 'ms linear';
          fill.style.width = '100%';
          const id = myGlimpseBarId;
          myGlimpseBarTimer = setTimeout(() => myGlimpseBarDone(id), remaining);
        }
        function startMyGlimpseBar(id, durationMs){
          myGlimpseBarId = id;
          myGlimpseBarDurationMs = Math.max(250, durationMs);
          myGlimpseBarElapsedMs = 0;
          myGlimpseBarRun();
        }
        function pauseMyGlimpseBar(){
          if (!myGlimpseBarTimer) return;
          clearMyGlimpseBar();
          myGlimpseBarElapsedMs = Math.min(myGlimpseBarDurationMs, myGlimpseBarElapsedMs + (Date.now() - myGlimpseBarStartedAt));
          const fill = document.getElementById('my-glimpse-bar-fill-' + myGlimpseBarId);
          if (fill) { fill.style.transition = 'none'; fill.style.width = Math.min(100, (myGlimpseBarElapsedMs / myGlimpseBarDurationMs) * 100) + '%'; }
        }
        function resumeMyGlimpseBar(){
          if (myGlimpseBarTimer || myGlimpseBarId === null) return;
          myGlimpseBarRun();
        }
        function myGlimpseBarDone(id){
          if (id !== myGlimpseBarId) return;
          clearMyGlimpseBar();
          // Only leave if this glimpse is still the one on screen
          if (!document.getElementById('my-glimpse-bar-fill-' + id)) return;
          myGlimpseBarId = null;
          openMyGlimpses();
        }
        function myGlimpseVideoReady(video, id, s, e){
          if (!glimpseVideoMayPlay(video)) { try { video.pause(); } catch (err) {} return; }
          if (video.currentTime < s) { try { video.currentTime = s; } catch (err) {} }
          const realDuration = (isFinite(video.duration) && video.duration > 0) ? video.duration : e;
          const effectiveEnd = Math.min(e, realDuration);
          video.dataset.glimpseEnd = String(effectiveEnd);
          startMyGlimpseBar(id, (effectiveEnd - s) * 1000);
        }
        function myGlimpseVideoGuard(video, id, s, e){
          if (!glimpseVideoMayPlay(video)) { try { video.pause(); } catch (err) {} return; }
          if (video.currentTime < s) { video.currentTime = s; return; }
          const ge = video.dataset.glimpseEnd ? Number(video.dataset.glimpseEnd) : e;
          if (video.currentTime >= ge) { video.pause(); myGlimpseBarDone(id); }
        }

        async function loadGlimpseViewers(g){
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { data: rows, error } = await sb.from(GLIMPSE_VIEWS_TABLE)
              .select('user_id, created_at').eq('glimpse_id', String(g.id))
              .order('created_at', { ascending: false });
            if (error || !rows) return;
            const selfId = glimpseViewerUid();
            const otherRows = rows.filter(r => r.user_id !== selfId);
            if (!otherRows.length) return;
            rows.length = 0; otherRows.forEach(r => rows.push(r));
            const viewerIds = rows.map(r => r.user_id);
            const { data: profiles } = await sb.from(PUBLIC_PROFILES_TABLE).select('*').in('user_id', viewerIds);
            const profileById = {};
            (profiles || []).forEach(p => { profileById[p.user_id] = p; });
            g.viewers = rows.map(r => {
              const p = profileById[r.user_id];
              return {
                name: (p && (p.name || p.username)) || 'Stittch member',
                username: (p && p.username) || '',
                otherUserId: r.user_id,
                photo: (p && p.photo) || null,
                icon: 'user',
                avatarBg: 'bg-blue-50',
                viewedLabel: formatRequestTime(r.created_at),
              };
            });
            const panelEl = document.getElementById('glimpse-viewers-panel-' + g.id);
            if (panelEl && currentStoryId === null) panelEl.innerHTML = glimpseViewersPanelHTML(g);
          } catch (e) {  }
        }

        let myGlimpseViewersOpen = false;

        function toggleMyGlimpseViewers(id){
          myGlimpseViewersOpen = !myGlimpseViewersOpen;
          if (myGlimpseViewersOpen) pauseMyGlimpseBar(); else resumeMyGlimpseBar();
          const g = myGlimpses.find(x => x.id === id);
          if (!g) return;
          const panelEl = document.getElementById('glimpse-viewers-panel-' + id);
          if (panelEl) panelEl.innerHTML = glimpseViewersPanelHTML(g);
        }

        function myGlimpseViewerHTML(g){
          const viewUrl = glimpseDisplayUrl(g);
          const isLightGlimpse = !viewUrl && g.bgStyle && g.bgStyle.indexOf('#ffffff') !== -1;
          const fg = isLightGlimpse ? '#0a0a0a' : '#ffffff';
          const track = isLightGlimpse ? 'rgba(10,37,64,0.2)' : 'rgba(255,255,255,0.3)';
          const pill = isLightGlimpse ? 'rgba(0,0,0,0.88)' : '#111111';
          // Same fallback as storyViewerHTML: never fall through to plain black with nothing to look
          // at when a text glimpse is missing its bgStyle
          const noBgFallback = `linear-gradient(135deg, ${NAVY}, ${ROYAL})`;
          // One thin segment per glimpse of mine (same order the tap-next/prev steps through them)
          const playable = myGlimpses.filter(x => !x.uploading);
          const curIdx = playable.findIndex(x => x.id === g.id);
          const segments = (playable.length ? playable : [g]).map((x, i) => `<div class="gv-seg"><div id="my-glimpse-bar-fill-${x.id}" style="width:${curIdx >= 0 && i < curIdx ? '100%' : '0%'};${x.id === g.id ? '' : 'transition:none;'}"></div></div>`).join('');
          const timeLabel = glimpseTimeLabel(g.createdAt || g.id) || g.timeLabel || '';
          const reshared = g.repostedFrom ? resharedLinkHtml(g) : '';
          return `
            <div id="my-glimpse-viewer-screen" class="gv-root flex flex-col h-full relative" ontouchstart="myGlimpsePullStart(event)" ontouchmove="glimpsePullMove(event)" ontouchend="glimpsePullEnd(event)" ontouchcancel="glimpsePullEnd(event)" style="touch-action:none;--gv-fg:${fg};--gv-track:${track};--gv-pill:${pill};${viewUrl ? 'background:#000;' : (g.bgStyle || ('background:' + noBgFallback + ';'))}">
              <div class="absolute inset-0 flex items-center justify-center ${viewUrl ? 'bg-black' : ''} pointer-events-none">
                ${viewUrl ? `
                  ${g.mediaType === 'video'
                    ? `<video id="my-glimpse-video-${g.id}" src="${viewUrl}" class="max-w-full max-h-full" autoplay playsinline onloadeddata="glimpseStartVideoWithSound(this)" oncontextmenu="return false" style="-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;" ${myGlimpseVideoAttrs(g.trimStart, g.trimEnd, g.id)} onerror="glimpseMediaLoadError(this)"></video>`
                    : `<img alt="Post image" src="${viewUrl}" class="max-w-full max-h-full object-contain" draggable="false" oncontextmenu="return false" style="-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;" onerror="glimpseMediaLoadError(this)">`}
                ` : `
                  <div class="px-8 text-center">
                    <div class="text-lg font-medium" style="color:${fg};">${escapeHtml(g.caption)}</div>
                  </div>
                `}
              </div>
              <div class="absolute inset-0 flex" style="z-index:5;">
                <button onpointerdown="myGlimpsePressStart(event)" onpointerup="myGlimpsePressEnd(event,-1)" onpointercancel="myGlimpsePressCancel()" onpointerleave="myGlimpsePressCancel()" oncontextmenu="return false" class="h-full" style="width:50%;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation;" aria-label="Previous glimpse"></button>
                <button onpointerdown="myGlimpsePressStart(event)" onpointerup="myGlimpsePressEnd(event,1)" onpointercancel="myGlimpsePressCancel()" onpointerleave="myGlimpsePressCancel()" oncontextmenu="return false" class="h-full" style="width:50%;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation;" aria-label="Next glimpse"></button>
              </div>
              ${g.uploading ? `<div class="absolute inset-x-0 flex justify-center pointer-events-none" style="top:45%;z-index:15;"><div id="glimpse-upload-viewer-${g.id}" class="px-4 py-2 rounded-full text-sm font-semibold" style="background:rgba(0,0,0,0.6);color:#fff;">${glimpseUploadLabelText(g)}</div></div>` : ''}
              ${g.failed ? `<div class="absolute inset-x-0 flex justify-center" style="top:45%;z-index:15;"><button type="button" onclick="retryMyGlimpse(${g.id}); openMyGlimpses();" class="px-4 py-2 rounded-full text-sm font-semibold" style="background:rgba(0,0,0,0.6);color:#fff;">Couldn't post - tap to retry</button></div>` : ''}
              <div class="gv-bars">${segments}</div>
              <div class="gv-head">
                <button type="button" onclick="openMyGlimpses()" aria-label="Back" class="gv-icobtn">${GV_ICONS.back}</button>
                <button type="button" onclick="openMyGlimpses()" aria-label="Add to your glimpse" class="gv-avatar" style="border:0;padding:0;">
                  <div class="gv-avimg">${profileData.photo ? `<img src="${escapeHtml(stitchSafeUrl(profileData.photo))}" alt="">` : avFace(avMe(), g.icon, 'w-5 h-5')}</div>
                  <span class="gv-plus">${GV_ICONS.plus}</span>
                </button>
                <div class="min-w-0 flex-1" style="padding-left:2px;">
                  <div class="gv-name">My glimpse</div>
                  <div class="gv-sub"><span>${timeLabel}</span>${reshared}</div>
                </div>
                ${window.innerWidth < 1100 ? `${(g.uploading || g.failed) ? '' : `<button type="button" onclick="pauseMyGlimpseBar(); openShareGlimpse(${g.id});" aria-label="Share glimpse" class="gv-icobtn">${hdrIcon('share')}</button>`}
                <button type="button" onclick="deleteMyGlimpse(${g.id});" aria-label="Delete glimpse" class="gv-icobtn">${hdrIcon('trash')}</button>` : `<button type="button" onclick="openMyGlimpseViewerMenu(${g.id})" aria-label="Glimpse options" class="gv-icobtn">${GV_ICONS.dots}</button>`}
              </div>
              ${g.caption && viewUrl ? `
                <div class="absolute left-0 right-0 px-6 py-2" style="bottom:calc(env(safe-area-inset-bottom, 0px) + 5.25rem);z-index:20;pointer-events:none;">${glimpseCaptionHTML(g.caption, 'my-glimpse-caption', true)}</div>
              ` : ''}
              <div id="glimpse-viewers-panel-${g.id}" class="absolute inset-0" style="pointer-events:none;z-index:6;">${glimpseViewersPanelHTML(g)}</div>
            </div>`;
        }

        function glimpseViewersPanelHTML(g){
          const viewers = g.viewers || [];
          const open = myGlimpseViewersOpen;
          // Pinned to the real bottom of the screen via absolute positioning instead of a flex
          // margin-top:auto
          const bottomPos = 'bottom:calc(env(safe-area-inset-bottom, 0px) + 20px);';
          return `
              <div class="absolute flex items-center gv-own" style="left:10px;${bottomPos}pointer-events:auto;">
                <button onclick="toggleMyGlimpseViewers(${g.id})" aria-label="Viewers" class="gv-eye">${GV_ICONS.eye}<span>${viewers.length}</span></button>
              </div>
              ${(g.uploading || g.failed) ? '' : `<div class="absolute flex items-center gv-own" style="right:10px;${bottomPos}pointer-events:auto;">
                <button onclick="openShareGlimpse(${g.id})" aria-label="Share glimpse" class="gv-circ">${GV_ICONS.send}</button>
              </div>`}
              ${open ? `
                <div onclick="toggleMyGlimpseViewers(${g.id})" class="absolute inset-0 z-10" style="background:rgba(0,0,0,0.35);pointer-events:auto;"></div>
                <div class="absolute left-0 right-0 bottom-0 z-20 bg-white text-gray-900 overflow-y-auto gv-viewers-panel" style="border-top-left-radius:1.5rem;border-top-right-radius:1.5rem;max-height:60vh;padding-bottom:calc(env(safe-area-inset-bottom, 16px) + 16px);pointer-events:auto;">
                  <div class="flex justify-center pt-2.5 pb-1"><div class="w-9 h-1 rounded-full bg-gray-300"></div></div>
                  <div class="px-5 pb-2" style="padding-top:0.5rem;">
                    <div class="text-base font-bold font-display">Viewed by ${viewers.length}</div>
                  </div>
                  ${viewers.length === 0 ? `
                    <div class="px-6 text-center text-gray-400 text-sm" style="padding-top:2.5rem;padding-bottom:2.5rem;">No views yet.</div>
                  ` : viewers.map(glimpseViewerRow).join('')}
                </div>
              ` : ''}`;
        }

        function glimpseViewerRow(v){
          const safeName = escapeForJsAttr(v.name);
          return `
            <div class="flex items-center gap-3 px-5 py-2.5">
              <div class="w-11 h-11 rounded-full ${v.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${v.photo ? `<img src="${escapeHtml(v.photo)}" class="w-full h-full object-cover" alt="">` : avFace(v.name, v.icon, 'w-5 h-5')}</div>
              <div class="min-w-0 flex-1">
                <div class="text-[15px] font-semibold text-gray-800 truncate">${escapeHtml(v.name)}</div>
                <div class="text-xs text-gray-400">${v.viewedLabel}</div>
              </div>
              <button onclick="replyToGlimpseViewer('${safeName}','${v.icon}','${v.avatarBg}','${escapeForJsAttr(String(v.otherUserId || ''))}','${escapeForJsAttr(String(v.photo || ''))}','${escapeForJsAttr(String(v.username || ''))}')" title="Reply" class="glimpse-viewer-reply w-9 h-9 rounded-full flex items-center justify-center text-gray-500 flex-shrink-0" style="background:#f3f4f6;">${Icon('comment','w-4 h-4')}</button>
            </div>`;
        }

        // ---- Replying to a glimpse viewer ----
        function ensureConvoForPerson(name, icon, avatarBg){
          let convo = findConvoRecord(name);
          if (!convo) {
            convo = { id: 'glimpse-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), icon: icon || 'user', avatarBg: avatarBg || 'bg-gray-100', name, preview: '', time: 'now', unread: false };
            primaryConvos.unshift(convo);
          }
          if (!convoMeta[convo.id]) convoMeta[convo.id] = { icon: convo.icon, avatarBg: convo.avatarBg, name: convo.name, preview: convo.preview };
          if (!conversationMessages[convo.id]) conversationMessages[convo.id] = [];
          return convo;
        }

        async function replyToGlimpseViewer(name, icon, avatarBg, userId, photo, username){
          if (userId) {
            const real = await ensureConvoForUser({ otherUserId: userId, name, icon, avatarBg, photo: photo || null, username: username || '' });
            if (real) { openConversation(real.id); return; }
          }
          const convo = ensureConvoForPerson(name, icon, avatarBg);
          openConversation(convo.id);
        }

        // When the keyboard opens, shrink the glimpse typing screens to the area above it.
        // Keyboard height comes from getKeyboardInset() in core.js, like the chat screen.
        (function glimpseKeyboardAvoid(){
          const vv = window.visualViewport;
          const ids = ['glimpse-media-caption-screen', 'glimpse-compose-screen', 'story-viewer-screen'];
          const barIds = { 'glimpse-media-caption-screen': 'glimpse-media-caption-bar', 'glimpse-compose-screen': 'glimpse-compose-bar', 'story-viewer-screen': 'story-reply-bar' };
          const isGlimpseField = (el) => !!(el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && el.closest && el.closest('#' + ids.join(', #')));
          const apply = () => {
            const screens = ids.map(id => document.getElementById(id)).filter(Boolean);
            if (!screens.length) return;
            const emojiUp = typeof emojiPickerState !== 'undefined' && emojiPickerState && typeof emojiDockedHeight !== 'undefined' && emojiDockedHeight > 0 && isGlimpseField(document.getElementById(emojiPickerState.targetId));
            const typing = isGlimpseField(document.activeElement) || emojiUp;
            let inset = 0;
            if (typing && typeof getKeyboardInset === 'function') inset = getKeyboardInset(true) || 0;
            // Re-check: getKeyboardInset() drops focus when the keyboard was closed with the back gesture
            const up = inset > 50 && (isGlimpseField(document.activeElement) || emojiUp);
            screens.forEach(r => {
              const bar = document.getElementById(barIds[r.id]);
              // Remember the bar's normal bottom padding so it can be put back when the keyboard goes
              if (bar && bar.dataset.pb0 === undefined) bar.dataset.pb0 = bar.style.paddingBottom || getComputedStyle(bar).paddingBottom;
              if (r.id === 'story-viewer-screen') {
                // Replying to a glimpse: the glimpse itself never resizes or moves. The keyboard floats
                // over it and only the reply bar rides up to sit right on top of the keyboard.
                r.style.height = '';
                if (bar) {
                  if (up) { bar.style.paddingBottom = '10px'; bar.style.transform = 'translateY(-' + inset + 'px)'; }
                  else { bar.style.transform = ''; if (bar.dataset.pb0 !== undefined) bar.style.paddingBottom = bar.dataset.pb0; }
                }
                return;
              }
              if (up) {
                r.style.height = 'calc(100% - ' + inset + 'px)';
                if (bar) bar.style.paddingBottom = '10px';
              } else {
                r.style.height = '';
                if (bar && bar.dataset.pb0 !== undefined) bar.style.paddingBottom = bar.dataset.pb0;
              }
            });
          };
          window.__glimpseKbApply = apply;
          const soon = () => { requestAnimationFrame(apply); [80, 200, 400, 700].forEach(ms => setTimeout(apply, ms)); };
          if (vv) {
            vv.addEventListener('resize', apply);
            vv.addEventListener('scroll', apply);
          }
          window.addEventListener('resize', apply);
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', apply);
          document.addEventListener('focusin', soon);
          document.addEventListener('focusout', () => setTimeout(apply, 120));
          // The typing screens are re-rendered (opened, caption refreshed, ...): re-apply to the fresh element
          const watch = () => {
            const ov = document.getElementById('overlay');
            if (!ov || !window.MutationObserver) return;
            new MutationObserver(() => { if (ov.querySelector('#' + ids.join(', #'))) soon(); }).observe(ov, { childList: true });
          };
          if (document.getElementById('overlay')) watch(); else document.addEventListener('DOMContentLoaded', watch);
        })();

        // Keep re-checking while a glimpse text box is focused: on some Android keyboards the resize /
        // geometry events fire late or not at all, which left the box hidden behind the keyboard.
        setInterval(() => {
          const ae = document.activeElement;
          if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.closest && ae.closest('#glimpse-media-caption-screen, #glimpse-compose-screen, #story-viewer-screen') && window.__glimpseKbApply) {
            window.__glimpseKbApply();
          }
        }, 250);


        // Comments sheet: lift the whole sheet when the keyboard or emoji panel is up,
        // so the typing box sits on top of it. Same as the glimpse typing screens.
        (function commentSheetKeyboardAvoid(){
          const vv = window.visualViewport;
          const apply = () => {
            const panel = document.querySelector('[id^="comment-sheet-panel-"]');
            if (!panel) return;
            const ae = document.activeElement;
            const typing = !!(ae && ae.id === 'comment-input' && panel.contains(ae));
            const docked = typeof emojiDockedHeight !== 'undefined' && emojiDockedHeight > 0 && !!document.getElementById('emoji-picker') && !!panel.querySelector('#comment-input') && (typeof emojiPickerState !== 'undefined' && emojiPickerState && emojiPickerState.targetId === 'comment-input');
            let inset = 0;
            if ((typing || docked) && typeof getKeyboardInset === 'function') inset = getKeyboardInset(true) || 0;
            const root = panel.parentElement;
            if (inset > 50) {
              const room = (root ? root.clientHeight : window.innerHeight) - inset - 10;
              panel.style.transition = 'height .22s ease, border-radius .22s ease, padding-top .22s ease';
              panel.style.bottom = inset + 'px';
              panel.style.maxHeight = Math.max(180, room) + 'px';
              panel.style.borderRadius = '22px 22px 0 0';
              panel.dataset.kbUp = '1';
              const cs = panel.querySelector('.border-t.flex-shrink-0'); if (cs) { if (cs.dataset.pb0 === undefined) cs.dataset.pb0 = cs.style.paddingBottom; cs.style.paddingBottom = '4px'; }
            } else if (panel.dataset.kbUp) {
              panel.style.bottom = ''; panel.style.maxHeight = ''; delete panel.dataset.kbUp;
              const cs = panel.querySelector('.border-t.flex-shrink-0'); if (cs && cs.dataset.pb0 !== undefined) cs.style.paddingBottom = cs.dataset.pb0;
            }
          };
          window.__commentKbApply = apply;
          const soon = () => { requestAnimationFrame(apply); [80, 200, 400, 700].forEach(ms => setTimeout(apply, ms)); };
          if (vv) { vv.addEventListener('resize', apply); vv.addEventListener('scroll', apply); }
          window.addEventListener('resize', apply);
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', apply);
          document.addEventListener('focusin', soon);
          document.addEventListener('focusout', () => setTimeout(apply, 120));
          // some Android keyboards report late or not at all: keep checking while the comment box is focused
          setInterval(() => {
            const ae = document.activeElement;
            if ((ae && ae.id === 'comment-input') || document.querySelector('[id^="comment-sheet-panel-"][data-kb-up]')) apply();
          }, 250);
        })();

        // ---- Glimpse composer (text) ----
        function composeGlimpseText(){
          glimpseComposeText = '';
          glimpseComposeFontIndex = 0;
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = glimpseComposeHTML();
          const el = document.getElementById('glimpse-compose-input');
          if (el) el.focus();
        }

        function glimpseComposeHTML(){
          const bg = glimpseComposeBg();
          const isLight = bg === '#ffffff';
          const fg = isLight ? '#0a0a0a' : '#ffffff';
          const btnBg = isLight ? 'rgba(10,37,64,0.10)' : 'rgba(255,255,255,0.18)';
          const placeholderColor = isLight ? 'rgba(10,37,64,0.45)' : 'rgba(255,255,255,0.6)';
          const hasText = glimpseComposeText.trim().length > 0;
          return `
            <style>#glimpse-compose-input::placeholder{color:${placeholderColor};}</style>
            <div id="glimpse-compose-screen" class="flex flex-col h-full" style="background:${bg}; color:${fg};">
              <div class="flex items-center justify-between px-4 flex-shrink-0" style="padding-top:var(--top-safe-pad);">
                <button onclick="closeGlimpseCompose()" class="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style="background:${btnBg}; color:${fg};">${IconBold('close','w-5 h-5')}</button>
                <button onclick="cycleGlimpseComposeFont()" title="Font" class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0" style="background:${btnBg}; color:${fg};">Aa</button>
              </div>
              <div class="flex-1 flex items-center justify-center px-8 overflow-y-auto">
                <textarea id="glimpse-compose-input" oninput="handleGlimpseComposeInput()" placeholder="Type a status" rows="1"
                  class="w-full bg-transparent text-center font-semibold"
                  style="font-size:${GLIMPSE_COMPOSE_FONT_SIZE}; font-family:${GLIMPSE_COMPOSE_FONTS[glimpseComposeFontIndex]}; line-height:1.4; color:${fg}; caret-color:${fg}; outline:none; resize:none;">${glimpseComposeText}</textarea>
              </div>
              <div id="glimpse-compose-bar" class="flex items-center gap-2 px-4 flex-shrink-0" style="justify-content:flex-end;padding-bottom:calc(env(safe-area-inset-bottom, 16px) + 16px);">
                ${emojiButtonHTML('glimpse-compose-input', '', 'width:3rem;height:3rem;border-radius:9999px;color:' + fg + ';background:' + btnBg + ';')}
                <button id="glimpse-compose-send" onclick="submitGlimpseCompose()" class="w-12 h-12 flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,.72);corner-shape:round;border-radius:9999px;">${Icon('send','w-5 h-5 text-white')}</button>
              </div>
            </div>`;
        }

        function handleGlimpseComposeInput(){
          const el = document.getElementById('glimpse-compose-input');
          if (!el) return;
          glimpseComposeText = el.value;
          el.style.height = 'auto';
          el.style.height = el.scrollHeight + 'px';
          const isLight = glimpseComposeBg() === '#ffffff';
          const btnBg = isLight ? 'rgba(10,37,64,0.10)' : 'rgba(255,255,255,0.18)';
          const btn = document.getElementById('glimpse-compose-send');
          if (btn) btn.style.background = 'rgba(30,144,255,.72)';
        }

        function cycleGlimpseComposeFont(){
          glimpseComposeFontIndex = (glimpseComposeFontIndex + 1) % GLIMPSE_COMPOSE_FONTS.length;
          const el = document.getElementById('glimpse-compose-input');
          if (el) el.style.fontFamily = GLIMPSE_COMPOSE_FONTS[glimpseComposeFontIndex];
        }

        function submitGlimpseCompose(){
          if (typeof closeEmojiPicker === 'function') closeEmojiPicker();
          const text = glimpseComposeText.trim();
          if (!text) return;
          addMyGlimpse({ caption:text, icon:'book', bgStyle:'background:' + glimpseComposeBg() });
          closeGlimpseCompose();
        }

        function closeGlimpseCompose(){
          if (typeof closeEmojiPicker === 'function') closeEmojiPicker();
          glimpseComposeText = '';
          glimpseComposeFontIndex = 0;
          openMyGlimpses();
        }

        // ---- Glimpse composer (photo/video + caption) ----
        function composeGlimpseMedia(){
          const input = document.getElementById('glimpse-media-input');
          if (input) input.click();
        }

        const GLIMPSE_MAX_SECONDS = 60;

        // glimpseVideoAttrs(startSec, endSec) makes a <video> loop only over the trimmed part.
        function glimpseVideoAttrs(startSec, endSec){
          const s = isFinite(startSec) && startSec > 0 ? Number(startSec) : 0;
          const e = isFinite(endSec) && endSec > s ? Number(endSec) : (s + GLIMPSE_MAX_SECONDS);
          return `onloadedmetadata="if(this.currentTime<${s}){this.currentTime=${s};}" ontimeupdate="if(this.currentTime>=${e}||this.currentTime<${s}){this.currentTime=${s};}"`;
        }

        // ---- Glimpse playback is tied to the glimpse page ----
        function glimpseStoryViewerOpen(){
          const ov = document.getElementById('overlay');
          return !!(ov && !ov.classList.contains('hidden') && ov.querySelector('[id^="story-fill-"]'));
        }
        function glimpseVideoMayPlay(video){
          if (!video || !video.isConnected || document.hidden) return false;
          const ov = document.getElementById('overlay');
          return !!(ov && !ov.classList.contains('hidden') && ov.contains(video));
        }
        function stopGlimpsePlayback(){
          clearStoryTimer();
          clearMyGlimpseBar();
          myGlimpseBarId = null;
          currentStoryId = null;
          storyPaused = false;
          const ov = document.getElementById('overlay');
          if (!ov) return;
          ov.querySelectorAll('video[id^="story-video-"], video[id^="my-glimpse-video-"]').forEach(v => {
            try { v.pause(); } catch (e) {}
            try { v.removeAttribute('src'); v.load(); } catch (e) {}
          });
        }
        document.addEventListener('visibilitychange', () => {
          const ov = document.getElementById('overlay');
          if (document.hidden) {
            if (typeof pauseStoryTimer === 'function' && currentStoryId !== null) pauseStoryTimer();
            if (ov) ov.querySelectorAll('video[id^="story-video-"], video[id^="my-glimpse-video-"]').forEach(v => { try { v.pause(); } catch (e) {} });
          } else if (currentStoryId !== null && glimpseStoryViewerOpen()) {
            resumeCurrentStoryTimer();
            const v = ov.querySelector('video[id^="story-video-"]');
            if (v) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
          }
        });
        window.addEventListener('pagehide', () => {
          const ov = document.getElementById('overlay');
          if (ov) ov.querySelectorAll('video[id^="story-video-"], video[id^="my-glimpse-video-"]').forEach(v => { try { v.pause(); } catch (e) {} });
        });

        // ---- Glimpse media warm-up ----
        const glimpseWarmed = new Map();
        const GLIMPSE_WARM_PER_STORY = 5;
        const GLIMPSE_WARM_MAX_ENTRIES = 40;
        const GLIMPSE_WARM_TIMEOUT_MS = 15000;
        let glimpseWarmPromise = Promise.resolve();

        function warmGlimpseMedia(url, isVideo, cors){
          return new Promise(resolve => {
            if (!url || url.indexOf('blob:') === 0 || url.indexOf('data:') === 0) { resolve(); return; }
            const key = (isVideo ? 'v' : 'i') + (cors ? 'c' : 'n') + '|' + url;
            if (glimpseWarmed.has(key)) { resolve(); return; }
            let settled = false;
            const done = () => { if (settled) return; settled = true; resolve(); };
            try {
              if (glimpseWarmed.size >= GLIMPSE_WARM_MAX_ENTRIES) {
                const oldestKey = glimpseWarmed.keys().next().value;
                const oldEl = glimpseWarmed.get(oldestKey);
                glimpseWarmed.delete(oldestKey);
                if (oldEl && oldEl.tagName === 'VIDEO') { try { oldEl.removeAttribute('src'); oldEl.load(); } catch (e) {} }
              }
              if (isVideo) {
                const v = document.createElement('video');
                v.preload = 'auto';
                v.muted = true;
                v.playsInline = true;
                if (cors) v.crossOrigin = 'anonymous';
                v.onloadeddata = done;
                v.oncanplay = done;
                v.onerror = () => { glimpseWarmed.delete(key); done(); };
                glimpseWarmed.set(key, v);
                v.src = url;
                try { v.load(); } catch (e) {}
              } else {
                const img = new Image();
                img.onload = () => { if (typeof img.decode === 'function') img.decode().then(done, done); else done(); };
                img.onerror = () => { glimpseWarmed.delete(key); done(); };
                glimpseWarmed.set(key, img);
                img.src = url;
              }
              setTimeout(done, GLIMPSE_WARM_TIMEOUT_MS);
            } catch (e) { done(); }
          });
        }

        function startGlimpseMediaWarmup(){
          const jobs = [];
          try {
            (Array.isArray(stories) ? stories : []).forEach(st => {
              if (!st || st.mine) return;
              (st.items || []).slice(0, GLIMPSE_WARM_PER_STORY).forEach(it => {
                if (!it || !it.mediaUrl) return;
                const isVideo = it.mediaType === 'video';
                if (it.posterUrl) jobs.push(warmGlimpseMedia(it.posterUrl, false, false));
                jobs.push(warmGlimpseMedia(it.mediaUrl, isVideo, true));
              });
            });
            (Array.isArray(myGlimpses) ? myGlimpses : []).forEach(g => {
              const url = glimpseDisplayUrl(g);
              if (!g || !url) return;
              jobs.push(warmGlimpseMedia(url, g.mediaType === 'video', false));
            });
          } catch (e) {}
          glimpseWarmPromise = Promise.all(jobs).then(() => {});
          return glimpseWarmPromise;
        }

        // ---- Full-screen glimpse video playback (actually *watching* a glimpse, as opposed to a
        // looping thumbnail/preview above) --

        // storyVideoAttrs: for the main story viewer. When a video ends it moves to the next glimpse.
        function storyVideoAttrs(idx, startSec, endSec){
          const s = isFinite(startSec) && startSec > 0 ? Number(startSec) : 0;
          const requestedEnd = isFinite(endSec) && endSec > s ? Number(endSec) : (s + GLIMPSE_MAX_SECONDS);
          const e = Math.min(requestedEnd, s + GLIMPSE_MAX_SECONDS);
          return `onloadedmetadata="storyVideoReady(this,${idx},${s},${e})" ontimeupdate="storyVideoGuard(this,${idx},${s},${e})" onended="storyVideoDone(${idx})"`;
        }

        function storyVideoReady(video, idx, s, e){
          if (!glimpseVideoMayPlay(video)) { try { video.pause(); } catch (err) {} return; }
          if (video.currentTime < s) { try { video.currentTime = s; } catch (err) {} }
          const realDuration = (isFinite(video.duration) && video.duration > 0) ? video.duration : e;
          const effectiveEnd = Math.min(e, realDuration);
          video.dataset.glimpseEnd = String(effectiveEnd);
          if (idx === currentItemIndex) {
            startStoryTimerWithDuration((effectiveEnd - s) * 1000);
          }
        }

        function storyVideoGuard(video, idx, s, e){
          if (!glimpseVideoMayPlay(video)) { try { video.pause(); } catch (err) {} return; }
          if (video.currentTime < s) { video.currentTime = s; return; }
          const effectiveEnd = video.dataset.glimpseEnd ? Number(video.dataset.glimpseEnd) : e;
          if (video.currentTime >= effectiveEnd) {
            video.pause();
            storyVideoDone(idx);
          }
        }

        function storyVideoDone(idx){
          if (idx !== currentItemIndex || storyVideoDoneIdx === idx) return;
          storyVideoDoneIdx = idx;
          const s = stories.find(x => x.id === currentStoryId);
          if (s) advanceStory(s, 1);
        }

        // myGlimpseVideoAttrs: for viewing your own glimpse (myGlimpseViewerHTML)
        function myGlimpseVideoAttrs(startSec, endSec, id){
          const s = isFinite(startSec) && startSec > 0 ? Number(startSec) : 0;
          const requestedEnd = isFinite(endSec) && endSec > s ? Number(endSec) : (s + GLIMPSE_MAX_SECONDS);
          const e = Math.min(requestedEnd, s + GLIMPSE_MAX_SECONDS);
          return `onloadedmetadata="myGlimpseVideoReady(this,${id},${s},${e})" ontimeupdate="myGlimpseVideoGuard(this,${id},${s},${e})" onended="myGlimpseBarDone(${id})"`;
        }

        // Glimpse videos play with sound as soon as they open (there is no mute button)
        function glimpseStartVideoWithSound(video){
          if (!video || video.dataset.soundStarted === '1') return;
          // Only ever play while the glimpse page itself is on screen.
          if (!glimpseVideoMayPlay(video)) { try { video.pause(); } catch (e) {} return; }
          video.dataset.soundStarted = '1';
          video.muted = false;
          video.volume = 1;
          const p = video.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              video.muted = true;
              const p2 = video.play();
              if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
            });
          }
        }

        // A glimpse's photo/video is the whole screen
        function glimpseMediaLoadError(el){
          const wrap = el.parentElement;
          if (!wrap) return;
          const isVideo = el.tagName === 'VIDEO';
          const baseUrl = el.dataset.baseSrc || el.currentSrc || el.src;
          wrap.classList.add('glimpse-media-failed');
          // The other-person story viewer (storyViewerHTML) layers full- screen invisible "tap
          // left/right to skip" buttons on top of the media in plain DOM order, since they normally
          wrap.style.zIndex = '10';
          wrap.style.pointerEvents = 'auto';
          const offline = feedIsOffline();
          const errMsg = offline ? 'No internet' : "Couldn't load this glimpse -- check your connection";
          wrap.innerHTML = `
            <div class="px-8 text-center">
              <div class="text-sm mb-3 glimpse-retry-msg" style="color:#fff;opacity:0.85;">${errMsg}</div>
              <button onclick="event.stopPropagation(); glimpseMediaRetryTap(this)" data-kind="${isVideo ? 'video' : 'image'}" data-src="${baseUrl}" data-class="${el.className}" class="text-sm font-semibold underline" style="color:#fff;">Tap to retry</button>
            </div>`;
        }

        // Same "probe silently first, only touch the DOM once we know it worked" approach as
        // feedMediaAttemptReload/feedMediaCommitLiveMedia
        function glimpseMediaRetryTap(btn){
          const wrap = btn.closest('.px-8') && btn.closest('.px-8').parentElement;
          if (!wrap) return;
          const kind = btn.dataset.kind;
          const src = btn.dataset.src;
          const cls = btn.dataset.class;
          const isVideo = kind === 'video';
          const label = wrap.querySelector('.glimpse-retry-msg');
          if (feedIsOffline()) {
            if (label) label.textContent = 'Still no internet';
            setTimeout(() => { if (label && label.isConnected) label.textContent = 'No internet'; }, 900);
            return;
          }
          btn.style.visibility = 'hidden';
          if (label) label.textContent = 'Retrying\u2026';
          const sep = src.indexOf('?') === -1 ? '?' : '&';
          const probeUrl = src + sep + '_retry=' + Date.now();
          const probe = document.createElement(isVideo ? 'video' : 'img');
          const commit = () => {
            if (!wrap.isConnected) return;
            probe.className = cls;
            probe.draggable = false;
            probe.setAttribute('oncontextmenu', 'return false');
            probe.style.webkitTouchCallout = 'none';
            probe.style.webkitUserSelect = 'none';
            probe.style.userSelect = 'none';
            if (isVideo) { probe.autoplay = true; probe.playsInline = true; probe.loop = true; probe.muted = false; }
            probe.dataset.baseSrc = src;
            probe.onerror = () => glimpseMediaLoadError(probe);
            wrap.style.pointerEvents = 'none';
            wrap.style.zIndex = '';
            wrap.classList.remove('glimpse-media-failed');
            wrap.innerHTML = '';
            wrap.appendChild(probe);
          };
          const revert = () => {
            if (!wrap.isConnected) return;
            btn.style.visibility = '';
            if (label) label.textContent = feedIsOffline() ? 'No internet' : "Couldn't load this glimpse -- check your connection";
          };
          if (isVideo) {
            probe.preload = 'metadata';
            probe.muted = true;
            probe.onloadedmetadata = commit;
            probe.onerror = revert;
          } else {
            probe.onload = commit;
            probe.onerror = revert;
          }
          probe.src = probeUrl;
        }

        function handleGlimpseMediaSelected(e){
          const file = e.target.files && e.target.files[0];
          e.target.value = '';
          if (!file) return;
          const isVideo = file.type.startsWith('video/');
          const previewUrl = URL.createObjectURL(file);
          if (!isVideo) {
            glimpseMediaDurationSec = null;
            glimpseMediaTrimStart = 0;
            glimpseMediaTrimEnd = null;
            openGlimpseMediaCaptionScreen(file, 'image', previewUrl);
            return;
          }
          // Videos go straight to the caption screen and post as-is (looping the first
          // GLIMPSE_MAX_SECONDS if longer than that)
          const probe = document.createElement('video');
          probe.preload = 'metadata';
          probe.muted = true;
          probe.onloadedmetadata = function(){
            const duration = isFinite(probe.duration) ? probe.duration : null;
            glimpseMediaDurationSec = duration;
            glimpseMediaTrimStart = 0;
            glimpseMediaTrimEnd = duration && duration > 0 ? Math.min(duration, GLIMPSE_MAX_SECONDS) : null;
            openGlimpseMediaCaptionScreen(file, 'video', previewUrl);
          };
          probe.onerror = function(){
            // Metadata couldn't be read (e.g. unsupported format) - fall back to posting the whole
            // clip rather than blocking the user
            glimpseMediaDurationSec = null;
            glimpseMediaTrimStart = 0;
            glimpseMediaTrimEnd = null;
            openGlimpseMediaCaptionScreen(file, 'video', previewUrl);
          };
          probe.src = previewUrl;
        }

        let glimpseMediaPreviewUrl = null;
        let glimpseMediaPreviewType = null; 
        let glimpseMediaCaptionText = '';
        let glimpseMediaFile = null;
        let glimpseMediaDurationSec = null;
        let glimpseMediaTrimStart = 0;   // selected slice start (sec) for the video being composed
        let glimpseMediaTrimEnd = null;  // selected slice end (sec) for the video being composed

        function openGlimpseMediaCaptionScreen(file, type, url){
          glimpseMediaFile = file;
          glimpseMediaPreviewUrl = url;
          glimpseMediaPreviewType = type;
          glimpseMediaCaptionText = '';
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = glimpseMediaCaptionHTML();
          const el = document.getElementById('glimpse-media-caption-input');
          if (el) el.focus();
        }

        function refreshGlimpseMediaCaptionScreen(){
          const ov = document.getElementById('overlay');
          if (!ov || ov.classList.contains('hidden')) return;
          const input = document.getElementById('glimpse-media-caption-input');
          const hadFocus = document.activeElement === input;
          const caret = input ? input.selectionStart : null;
          ov.innerHTML = glimpseMediaCaptionHTML();
          if (hadFocus) {
            const newInput = document.getElementById('glimpse-media-caption-input');
            if (newInput) {
              newInput.focus();
              if (caret != null) newInput.setSelectionRange(caret, caret);
            }
          }
        }

        function glimpseMediaCaptionHTML(){
          const hasCaption = glimpseMediaCaptionText.trim().length > 0;
          return `
            <div id="glimpse-media-caption-screen" class="flex flex-col h-full bg-black text-white relative">
              <div class="absolute inset-0 overflow-hidden">
                ${glimpseMediaPreviewType === 'video'
                  ? `<video src="${glimpseMediaPreviewUrl}" class="absolute inset-0 w-full h-full object-cover" style="filter:blur(35px) brightness(0.65) saturate(1.3);transform:scale(1.2);" autoplay playsinline muted loop ${glimpseVideoAttrs(glimpseMediaTrimStart, glimpseMediaTrimEnd)}></video>`
                  : `<img alt="Post image" src="${glimpseMediaPreviewUrl}" class="absolute inset-0 w-full h-full object-cover" style="filter:blur(35px) brightness(0.65) saturate(1.3);transform:scale(1.2);">`}
                <div class="absolute inset-0 flex items-center justify-center">
                  ${glimpseMediaPreviewType === 'video'
                    ? `<video src="${glimpseMediaPreviewUrl}" class="max-w-full max-h-full" autoplay playsinline loop ${glimpseVideoAttrs(glimpseMediaTrimStart, glimpseMediaTrimEnd)}></video>`
                    : `<img alt="Post image" src="${glimpseMediaPreviewUrl}" class="max-w-full max-h-full object-contain">`}
                </div>
              </div>
              <div class="relative flex items-center px-4 flex-shrink-0" style="padding-top:var(--top-safe-pad);">
                <button onclick="cancelGlimpseMediaCaption()" class="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(0,0,0,0.45);">${IconBold('close','w-5 h-5')}</button>
                ${(glimpseMediaPreviewType === 'video' && glimpseMediaDurationSec && glimpseMediaDurationSec > GLIMPSE_MAX_SECONDS + 0.5) ? `<div class="ml-3 px-3 py-1.5 rounded-full text-xs font-semibold" style="background:rgba(0,0,0,0.55);color:#fff;">Only the first 1:00 will be posted</div>` : ''}
              </div>
              <div id="glimpse-media-caption-bar" class="relative flex items-stretch gap-2 px-4" style="margin-top:auto;padding-bottom:calc(env(safe-area-inset-bottom, 16px) + 16px);">
                <textarea id="glimpse-media-caption-input" oninput="handleGlimpseMediaCaptionInput()" placeholder="Add a caption..." rows="1"
                  class="flex-1 min-w-0 text-sm text-white placeholder-gray-300" style="background:rgba(0,0,0,0.45);border:1px solid rgba(255,255,255,0.25);outline:none;resize:none;padding:0.65rem 1rem;border-radius:9999px;min-height:2.75rem;box-sizing:border-box;max-height:6.5rem;overflow-y:auto;line-height:1.3;">${escapeHtml(glimpseMediaCaptionText)}</textarea>
                <div class="flex items-center flex-shrink-0" style="min-height:2.75rem;box-sizing:border-box;gap:2px;padding:0 6px;background:rgba(0,0,0,0.45);border:1px solid rgba(255,255,255,0.25);corner-shape:squircle;border-radius:1.3rem;">
                  ${emojiButtonHTML('glimpse-media-caption-input', '', 'width:2.4rem;height:2.4rem;border-radius:0.9rem;color:#ffffff;background:transparent;border:0;')}
                  <button id="glimpse-media-caption-send" onclick="submitGlimpseMediaCaption()" class="flex items-center justify-center flex-shrink-0" style="width:2.4rem;height:2.4rem;background:transparent;border:0;border-radius:0.9rem;">${Icon('send', 'w-5 h-5 text-white')}</button>
                </div>
              </div>
            </div>`;
        }

        function handleGlimpseMediaCaptionInput(){
          const el = document.getElementById('glimpse-media-caption-input');
          if (!el) return;
          glimpseMediaCaptionText = el.value;
          el.style.height = 'auto';
          el.style.height = el.scrollHeight + 'px';
          const btn = document.getElementById('glimpse-media-caption-send');
          if (btn) {
            const has = glimpseMediaCaptionText.trim().length > 0;
            btn.style.background = 'transparent';
          }
        }

        function submitGlimpseMediaCaption(){
          if (typeof closeEmojiPicker === 'function') closeEmojiPicker();
          const caption = glimpseMediaCaptionText.trim();
          addMyGlimpse({
            caption,
            icon:'camera',
            bgStyle:'background:linear-gradient(135deg,#262626,#000000)',
            mediaUrl: glimpseMediaPreviewUrl,
            mediaType: glimpseMediaPreviewType,
            mediaFile: glimpseMediaFile,
            trimStart: glimpseMediaPreviewType === 'video' ? glimpseMediaTrimStart : undefined,
            trimEnd: glimpseMediaPreviewType === 'video' ? Math.min(glimpseMediaTrimEnd || (glimpseMediaTrimStart + GLIMPSE_MAX_SECONDS), glimpseMediaTrimStart + GLIMPSE_MAX_SECONDS) : undefined,
          });
          resetGlimpseMediaCaptionState();
          openMyGlimpses();
        }

        function cancelGlimpseMediaCaption(){
          if (typeof closeEmojiPicker === 'function') closeEmojiPicker();
          resetGlimpseMediaCaptionState();
          openMyGlimpses();
        }

        function resetGlimpseMediaCaptionState(){
          glimpseMediaPreviewUrl = null;
          glimpseMediaPreviewType = null;
          glimpseMediaCaptionText = '';
          glimpseMediaFile = null;
          glimpseMediaDurationSec = null;
          glimpseMediaTrimStart = 0;
          glimpseMediaTrimEnd = null;
        }

        // ---- Feed post video playback (mute/autoplay) ----
        function refreshStoryStrip(){
          const bubble = document.getElementById('story-strip');
          if (bubble) bubble.innerHTML = stories.map(storyBubble).join('');
        }

        function addMyGlimpse(data){
          if (!requireCompleteProfile()) return;
          myGlimpsesViewed = false;
          GlimpsesAPI.create(data).then(() => { refreshMyGlimpses(); refreshStoryStrip(); });
        }

        function deleteMyGlimpse(id){
          return GlimpsesAPI.remove(id).then(() => {
            closeMyGlimpseMenu();
            // Deleted while watching it: stop playback and go back to the My glimpse list
            if (document.getElementById('my-glimpse-viewer-screen')) {
              try { clearMyGlimpseBar(); myGlimpseBarId = null; } catch (e) {}
              myGlimpseViewingId = null;
              openMyGlimpses();
            }
            refreshMyGlimpses();
            refreshStoryStrip();
          });
        }

        let feedPosts = [];

        let deletedPostIds = new Set();

        // Excludes repost cards: those already have their own "Reposts" tab on the profile, so
        // counting them here too would inflate "Posts" with items the person never actually
        function myPostsCount(){
          return feedPosts.filter(p => p.mine && !p.isRepost).length;
        }

        function mockRequest(fn){
          return Promise.resolve(fn());
        }

        const POSTS_TABLE = 'posts';
        const POST_MEDIA_BUCKET = 'post-media';

        // Some mobile camera/gallery pickers (notably some Android "capture" flows used for
        // glimpses) hand back a File whose .type is blank
        function guessMediaContentType(file){
          if (file && file.type) return file.type;
          const name = (file && file.name || '').toLowerCase();
          const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : '';
          const map = {
            mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
            '3gp': 'video/3gpp', avi: 'video/x-msvideo', mkv: 'video/x-matroska',
            jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
            webp: 'image/webp', heic: 'image/heic', heif: 'image/heif',
          };
          return map[ext] || 'application/octet-stream';
        }

        let lastMediaUploadError = '';

        // Uploads one file with real progress reporting and a stall watchdog
        function uploadObjectWithProgress(file, path, onProgress, token){
          const __card = (window.StitchUploadProgress && window.StitchUploadProgress.start(file && file.name, file && file.size)) || null;
          if (__card) {
            const __orig = onProgress;
            onProgress = (p) => { try { __card.set(p); } catch (e) {} if (typeof __orig === 'function') __orig(p); };
          }
          return new Promise((resolve0) => {
            const resolve = (r) => { try { if (__card) { if (r && r.ok) __card.done(); else __card.fail(); } } catch (e) {} resolve0(r); };
            const url = `${SUPABASE_URL}/storage/v1/object/${POST_MEDIA_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;
            const xhr = new XMLHttpRequest();
            let lastMove = Date.now(), finished = false, stalled = false;
            const finish = (res) => { if (finished) return; finished = true; clearInterval(watchdog); resolve(res); };
            const watchdog = setInterval(() => {
              if (Date.now() - lastMove > 45000) { stalled = true; try { xhr.abort(); } catch (e) {} }
            }, 4000);
            xhr.open('POST', url, true);
            xhr.setRequestHeader('Authorization', 'Bearer ' + token);
            xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
            xhr.setRequestHeader('x-upsert', 'true');
            xhr.setRequestHeader('cache-control', 'max-age=3600');
            xhr.setRequestHeader('Content-Type', guessMediaContentType(file));
            xhr.upload.onprogress = (ev) => {
              lastMove = Date.now();
              if (ev.lengthComputable && typeof onProgress === 'function') onProgress(Math.min(99, Math.round(ev.loaded * 100 / ev.total)));
            };
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) return finish({ ok: true });
              let msg = 'upload failed (' + xhr.status + ')';
              try { const j = JSON.parse(xhr.responseText); msg = j.message || j.error || msg; } catch (e) {}
              finish({ ok: false, error: msg, status: xhr.status });
            };
            xhr.onerror = () => finish({ ok: false, error: 'network error' });
            xhr.ontimeout = () => finish({ ok: false, error: 'connection timed out' });
            xhr.onabort = () => finish({ ok: false, error: stalled ? 'connection too slow - upload stalled' : 'upload cancelled' });
            try { xhr.send(file); } catch (e) { finish({ ok: false, error: (e && e.message) || 'network error' }); }
          });
        }

        // Shrinks big JPEG/WEBP photos before upload (max 1600px, quality 0.82). Falls back to the
        // original file on any problem or if the result isn't smaller. Videos/PNGs/GIFs are untouched.
        async function compressImageForUpload(file){
          try {
            if (!file || !/^image\/(jpeg|webp)$/.test(file.type) || file.size < 600 * 1024) return file;
            const bmp = await createImageBitmap(file);
            const maxSide = 1600, scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
            const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
            const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
            if (bmp.close) bmp.close();
            const blob = await new Promise(r => cv.toBlob(r, file.type, 0.82));
            if (!blob || blob.size >= file.size) return file;
            return new File([blob], file.name, { type: file.type, lastModified: Date.now() });
          } catch (e) { return file; }
        }

        async function uploadPostMediaToStorage(file, postId, onProgress){
          const sb = getSupabaseClient();
          if (!sb) { lastMediaUploadError = 'not connected'; return null; }
          file = await compressImageForUpload(file);
          // Storage keys can't hold spaces, quotes or ampersands, and some camera apps name files that way
          const safeUploadName = String(file.name || 'media').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-100) || 'media';
          const path = `${postId}-${safeUploadName}`;
          // Phones on mobile data drop uploads fairly often
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              if (attempt > 0) {
                await new Promise(r => setTimeout(r, 1500 * attempt));
                try { await sb.auth.refreshSession(); } catch (e) {}
              }
              let error = null;
              const big = file.size > 1.5 * 1024 * 1024;
              let token = null;
              if (big) {
                try { const { data: sess } = await sb.auth.getSession(); token = sess && sess.session && sess.session.access_token; } catch (e) {}
              }
              if (big && token) {
                const res = await uploadObjectWithProgress(file, path, onProgress, token);
                if (!res.ok) error = { message: res.error, status: res.status };
              } else {
                ({ error } = await sb.storage.from(POST_MEDIA_BUCKET).upload(path, file, { upsert: true, contentType: guessMediaContentType(file) }));
              }
              if (error) {
                lastMediaUploadError = error.message || 'upload failed';
                console.warn('Post media upload failed (attempt ' + (attempt + 1) + '):', lastMediaUploadError);
                if (error.status === 413 || /exceeded the maximum allowed size|too large|413/i.test(lastMediaUploadError)) return null; // retrying can't help
                if (typeof onProgress === 'function') onProgress(0);
                continue;
              }
              const { data } = sb.storage.from(POST_MEDIA_BUCKET).getPublicUrl(path);
              if (data && data.publicUrl) { if (typeof onProgress === 'function') onProgress(100); return { url: data.publicUrl, path }; }
              lastMediaUploadError = 'no public link returned';
            } catch (err) {
              lastMediaUploadError = (err && err.message) || 'network error';
              console.warn('Post media upload failed (attempt ' + (attempt + 1) + '):', err);
            }
          }
          return null;
        }

        // Grabs a real frame out of a video file client-side (via an off-screen <video>+<canvas>)
        // so it can be uploaded as a poster image alongside the video
        function generateVideoPosterFile(file, index){
          return new Promise((resolve) => {
            let settled = false;
            const url = URL.createObjectURL(file);
            const video = document.createElement('video');
            const cleanup = () => { try { URL.revokeObjectURL(url); } catch (e) {} };
            const finish = (blob) => {
              if (settled) return;
              settled = true;
              cleanup();
              resolve(blob ? new File([blob], `poster-${index}.jpg`, { type: 'image/jpeg' }) : null);
            };
            const timer = setTimeout(() => finish(null), 4000);
            video.muted = true;
            video.playsInline = true;
            video.preload = 'metadata';
            video.src = url;
            // Try a few moments in: many videos start on a black fade-in frame, which made black posters
            const tries = [0.3, 1, 2, 3.5];
            let tryIdx = 0;
            const seekTo = () => {
              const dur = video.duration || 1;
              video.currentTime = Math.min(tries[tryIdx], Math.max(0, dur - 0.1));
            };
            video.addEventListener('loadedmetadata', () => {
              try { seekTo(); }
              catch (e) { clearTimeout(timer); finish(null); }
            }, { once: true });
            video.addEventListener('seeked', () => {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth || 720;
                canvas.height = video.videoHeight || 1280;
                canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
                if (canvasLooksBlack(canvas) && tryIdx < tries.length - 1 && (video.duration || 0) > tries[tryIdx + 1] + 0.2) {
                  tryIdx++; seekTo(); return;
                }
                canvas.toBlob((b) => { clearTimeout(timer); finish(b); }, 'image/jpeg', 0.82);
              } catch (e) { clearTimeout(timer); finish(null); }
            });
            video.addEventListener('error', () => { clearTimeout(timer); finish(null); }, { once: true });
          });
        }

        async function deletePostMediaFromStorage(path){
          if (!path) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { error } = await sb.storage.from(POST_MEDIA_BUCKET).remove([path]);
            if (error) console.warn('Post media delete failed:', error.message);
          } catch (err) { console.warn('Post media delete failed:', err); }
        }

        async function deletePostMediaListFromStorage(paths){
          if (!paths || !paths.length) return;
          const sb = getSupabaseClient();
          if (!sb) return;
          try {
            const { error } = await sb.storage.from(POST_MEDIA_BUCKET).remove(paths);
            if (error) console.warn('Post media delete failed:', error.message);
          } catch (err) { console.warn('Post media delete failed:', err); }
        }

        // ---- Feed post video playback (mute/autoplay) ----
        function revealFeedVideo(video){
          const sk = video.parentElement && video.parentElement.querySelector('.feed-video-skeleton');
          if (sk) sk.remove();
        }
        // A wrap-based version of revealFeedVideo for callers (like the poster preloader below)
        // that only have the wrap element, not the <video> itself
        function revealFeedVideoWrap(el){
          const wrap = el.closest ? el.closest('.feed-video-wrap') : null;
          const sk = wrap && wrap.querySelector('.feed-video-skeleton');
          if (sk) sk.remove();
        }
        // Client-side cache of a real decoded frame for videos that have no stored posterUrl
        // (older posts uploaded before generateVideoPosterFile existed, or remote/demo posts with
        const feedVideoFrameCache = {};

        // Draws whatever frame the <video> currently has decoded onto an off-screen canvas and
        // reads it back out as a jpeg data URL
        // True when a canvas holds an (almost) all-black picture: a frame grabbed before the browser
        // had decoded anything, or a fade-in first frame. Such a frame must never become a poster.
        function canvasLooksBlack(canvas){
          try {
            const t = document.createElement('canvas'); t.width = 16; t.height = 16;
            const c = t.getContext('2d'); c.drawImage(canvas, 0, 0, 16, 16);
            const d = c.getImageData(0, 0, 16, 16).data;
            let sum = 0;
            for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
            return (sum / 256) < 12;
          } catch (e) { return false; }
        }
        function captureFeedVideoFrame(video){
          try {
            if (!video.videoWidth || !video.videoHeight || video.readyState < 2) return null;
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
            if (canvasLooksBlack(canvas)) return null;
            return canvas.toDataURL('image/jpeg', 0.75);
          } catch (e) {
            return null;
          }
        }

        function rememberFeedVideoFrame(video){
          const src = video.dataset.baseSrc || video.currentSrc || video.src;
          if (!src || feedVideoFrameCache[src]) return;
          const frame = captureFeedVideoFrame(video);
          if (frame) {
            feedVideoFrameCache[src] = frame;
            if (!video.getAttribute('poster')) video.poster = frame;
          }
        }

        function armFeedVideoReveal(video){
          if (video.dataset.revealArmed === '1') return;
          video.dataset.revealArmed = '1';
          let done = false;
          const reveal = () => { if (done) return; done = true; revealFeedVideo(video); rememberFeedVideoFrame(video); };
          if (typeof video.requestVideoFrameCallback === 'function') {
            video.requestVideoFrameCallback(reveal);
          }
          // preload="metadata" never decodes a picture, so a post without a stored poster stayed a
          // grey box until it was tapped. Nudging the playhead a hair forces the browser to decode and
          // paint the first frame (same trick the grid tiles use) without downloading the whole video.
          if (video.paused && !video.getAttribute('poster') && (video.currentTime || 0) < 0.05) {
            video.addEventListener('seeked', reveal, { once: true });
            try { video.currentTime = Math.min(0.5, Math.max(0.05, (video.duration || 1) / 2)); } catch (e) {}
          }
          // 'canplay' means the browser genuinely has enough buffered to render and keep playing
          // without immediately stalling again
          video.addEventListener('canplay', reveal, { once: true });
          video.addEventListener('loadeddata', () => { setTimeout(reveal, 700); }, { once: true });
          // Safety net: a <video poster="..."> only shows that poster once the poster image itself
          // has actually finished downloading
          setTimeout(reveal, 5000);
        }

        function pauseOtherFeedVideos(video){  document.querySelectorAll('#feed-list video, #post-feed-list video').forEach(function(v){
            if (v === video) return;
            if (!v.paused) {
              v.pause();
              const wrap = v.closest('.feed-video-wrap');
              const btn = wrap && wrap.querySelector('.feed-video-playbtn');
              if (btn) btn.style.opacity = '1';
            }
          });
        }

        // Feed videos start with sound. You can mute one while it plays, but it's back on sound next time.
        // If the browser blocks sound autoplay, it plays muted until your first tap or scroll.
        function syncFeedMuteIcon(video){
          const wrap = video.closest && video.closest('.feed-video-wrap');
          const muteBtn = wrap && wrap.querySelector('.feed-video-mutebtn');
          if (muteBtn) {
            const big = muteBtn.style.width === '2.5rem';
            muteBtn.innerHTML = Icon(video.muted ? 'volumeOff' : 'volume', big ? 'w-5 h-5 text-white' : 'w-4 h-4 text-white');
          }
        }

        let feedSoundGestureArmed = false;
        function armFeedSoundOnGesture(){
          if (feedSoundGestureArmed) return;
          feedSoundGestureArmed = true;
          const evs = ['touchstart','touchend','pointerdown','click','keydown'];
          const unmute = function(){
            evs.forEach(ev => document.removeEventListener(ev, unmute, true));
            feedSoundGestureArmed = false;
            document.querySelectorAll('video[data-auto-muted="1"]').forEach(v => {
              delete v.dataset.autoMuted;
              if (v.dataset.userMuted === '1' || !v.isConnected || v.paused) return;
              v.muted = false;
              v.volume = 1;
              syncFeedMuteIcon(v);
            });
          };
          evs.forEach(ev => document.addEventListener(ev, unmute, true));
        }

        // Only one video is heard at a time. When one starts, every other playing one is paused.
        // Live call streams are left alone.
        (function installSingleAudibleVideo(){
          if (window.__singleAudibleVideo) return; window.__singleAudibleVideo = true;
          document.addEventListener('play', function(e){
            const v = e.target;
            if (!v || v.tagName !== 'VIDEO' || v.srcObject) return;
            document.querySelectorAll('video').forEach(function(w){
              if (w === v || w.srcObject || w.paused || w.muted) return;
              try { w.pause(); } catch (err) {}
              const wrap = w.closest && w.closest('.feed-video-wrap');
              const pb = wrap && wrap.querySelector('.feed-video-playbtn');
              if (pb) pb.style.opacity = '1';
            });
          }, true);
        })();

        function attemptFeedVideoPlay(video, btn){
          // The Home feed can pre-render behind #auth-gate before login finishes, so its
          // IntersectionObserver may fire while only the auth gate is visible.
          const gate = document.getElementById('auth-gate');
          if (gate && !gate.classList.contains('auth-hidden')) return;
          // Never start a video that isn't on the surface the person is actually looking at: the app
          // is backgrounded, or an overlay/page is open on top of the feed the video lives in
          if (document.hidden) return;
          // A video whose post is no longer on the page must never start, because a detached
          // <video> still plays sound in the background.
          if (!video.isConnected) return;
          if (video.closest && video.closest('#feed-list') && typeof currentTab !== 'undefined' && currentTab !== 0) return;
          const activeOv = document.getElementById('overlay');
          const overlayShowing = activeOv && !activeOv.classList.contains('hidden') && activeOv.innerHTML.trim() !== '';
          if (overlayShowing && !activeOv.contains(video)) return;
          pauseOtherFeedVideos(video);
          // Sound on, unless the person muted this very video themselves while it was playing
          // In the scrolling lists (home feed / stacked posts) a video stays MUTED until the person
          // taps its sound button; opening the post (tap) gives the full view with sound.
          const inFeedList = !!(video.closest && video.closest('#feed-list, #post-feed-list'));
          if (inFeedList && video.dataset.userUnmuted !== '1') { video.muted = true; }
          else if (video.dataset.userMuted !== '1') { video.muted = false; video.volume = 1; }
          // Feed videos are loaded lazily (preload=metadata): make sure the real video data is
          // coming, otherwise the post can sit on its still picture
          if (video.preload !== 'auto') { try { video.preload = 'auto'; } catch (e) {} }
          syncFeedMuteIcon(video);
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch((err) => {
              // Leaving the feed, opening an overlay, or scrolling a post out of view (see
              // pauseAllOverlayMedia / setupFeedVideoAutoplay) can call pause() while this play() is
              if (err && err.name === 'AbortError') return;
              if (!video.muted) {
                // The browser blocked autoplay with sound: play muted for now and bring the
                // sound back on the first tap/scroll
                video.muted = true;
                video.dataset.autoMuted = '1';
                syncFeedMuteIcon(video);
                armFeedSoundOnGesture();
                video.play().catch(() => {});
              }
            });
          }
          if (btn) btn.style.opacity = '0';
        }

        // A failed video/image load almost always means "the network hiccuped just now" rather
        // than "this file was actually deleted"
        document.addEventListener('load', function(e){
          const el = e.target;
          if (el && el.tagName === 'IMG' && el.closest && el.closest('.feed-media')) {
            el.classList.add('feed-img-loaded');
          }
        }, true);

        // Catches images that had already finished loading (browser cache, or just genuinely done)
        // by the moment a render happens to run
        function syncFeedImageReadyState(root){
          (root || document).querySelectorAll('.feed-media img').forEach(img => {
            if (img.complete && img.naturalWidth > 0) img.classList.add('feed-img-loaded');
          });
        }

        // Images inserted any other way (a retried image swapped in, a grid tile, the detail view)
        // are checked as soon as they land, so nothing stays hidden by the not-yet-loaded style
        (function watchFeedImages(){
          let queued = false;
          let pending = [];
          const run = () => {
            queued = false;
            const nodes = pending; pending = [];
            nodes.forEach(n => {
              if (!n.isConnected) return;
              if (n.tagName === 'IMG') { if (n.complete && n.naturalWidth > 0 && n.closest('.feed-media')) n.classList.add('feed-img-loaded'); }
              else if (n.querySelectorAll) syncFeedImageReadyState(n);
            });
          };
          const start = () => {
            if (!document.body || typeof MutationObserver === 'undefined') return;
            // Only look at what was actually added, and only if it can contain a feed image.
            new MutationObserver(muts => {
              for (const m of muts) m.addedNodes.forEach(n => {
                if (n.nodeType === 1 && (n.tagName === 'IMG' || (n.querySelector && n.querySelector('.feed-media img, img')))) pending.push(n);
              });
              if (pending.length && !queued) { queued = true; requestAnimationFrame(run); }
            }).observe(document.body, { childList: true, subtree: true });
          };
          if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
        })();

        // True as soon as we're sure there's no connection at all
        function feedIsOffline(){
          return typeof navigator !== 'undefined' && navigator.onLine === false;
        }

        function feedMediaAutoRetry(el, kind){
          const attempt = (parseInt(el.dataset.retry || '0', 10)) + 1;
          const baseUrl = el.dataset.baseSrc || el.currentSrc || el.src;
          el.dataset.baseSrc = baseUrl;
          const placeholder = feedMediaEnterPlaceholder(el, kind, baseUrl);
          if (feedIsOffline()) { feedMediaFinalizePlaceholder(placeholder, kind, baseUrl); return; }
          feedMediaScheduleBackgroundRetry(placeholder, kind, baseUrl, attempt);
        }

        // Silently tries loading baseUrl exactly once, off-screen
        function feedMediaAttemptReload(kind, baseUrl, onSuccess, onFail){
          const sep = baseUrl.indexOf('?') === -1 ? '?' : '&';
          const probeUrl = baseUrl + sep + '_retry=' + Date.now();
          const probe = kind === 'video' ? document.createElement('video') : new Image();
          if (kind === 'video') {
            probe.preload = 'metadata';
            probe.muted = true;
            probe.onloadedmetadata = () => onSuccess(probe);
            probe.onerror = onFail;
          } else {
            probe.onload = () => onSuccess(probe);
            probe.onerror = onFail;
          }
          probe.src = probeUrl;
        }

        function feedMediaScheduleBackgroundRetry(placeholder, kind, baseUrl, attempt){
          if (attempt > 4 || feedIsOffline()) {
            feedMediaFinalizePlaceholder(placeholder, kind, baseUrl);
            return;
          }
          setTimeout(() => {
            // If the person already tapped "retry" themselves (or navigated away and this post got re-
            // rendered), this placeholder node is no longer attached
            if (!placeholder.isConnected) return;
            if (feedIsOffline()) { feedMediaFinalizePlaceholder(placeholder, kind, baseUrl); return; }
            feedMediaAttemptReload(
              kind, baseUrl,
              (loadedEl) => feedMediaCommitLiveMedia(placeholder, kind, loadedEl),
              () => feedMediaScheduleBackgroundRetry(placeholder, kind, baseUrl, attempt + 1)
            );
          }, attempt * 1200);
        }

        // Drops an *already-loaded* element in place of the placeholder
        function feedMediaCommitLiveMedia(placeholder, kind, loadedEl){
          if (!placeholder.isConnected) return;
          const isVideo = kind === 'video';
          const originalClass = placeholder.dataset.originalClass || '';
          loadedEl.className = originalClass;
          if (isVideo) {
            loadedEl.removeAttribute('controls');
            loadedEl.controls = false;
            loadedEl.setAttribute('disablePictureInPicture', '');
            loadedEl.disablePictureInPicture = true;
            loadedEl.setAttribute('controlsList', 'nodownload noplaybackrate nofullscreen noremoteplayback');
            loadedEl.setAttribute('playsinline', '');
            loadedEl.setAttribute('preload', 'metadata');
            loadedEl.muted = false;
          }
          loadedEl.onerror = () => feedMediaAutoRetry(loadedEl, kind);
          placeholder.replaceWith(loadedEl);
        }

        function feedMediaFinalizePlaceholder(placeholder, kind, baseUrl){
          if (!placeholder.isConnected) return;
          const offline = feedIsOffline();
          // Offline: stay on the neutral gray skeleton look (no "broken" styling, no italics
          placeholder.classList.remove('skel-shimmer');
          if (offline) {
            placeholder.classList.add('flex', 'flex-col', 'items-center', 'justify-center', 'gap-1.5', 'bg-gray-100', 'text-gray-400', 'text-xs', 'text-center', 'px-2', 'feed-media-failed');
          } else {
            placeholder.classList.add('flex', 'flex-col', 'items-center', 'justify-center', 'gap-1.5', 'bg-gray-100', 'text-gray-400', 'text-xs', 'italic', 'text-center', 'px-2', 'feed-media-failed');
          }
          // Tagged + tracked in dataset so a reconnect (see the 'online' listener near
          // feedMediaAutoRetry) can find every failed post on screen and quietly retry it in the
          placeholder.dataset.retryKind = kind;
          placeholder.dataset.baseSrc = baseUrl;
          const msg = offline ? 'No internet' : "Couldn't load this " + (kind === 'video' ? 'video' : 'image') + ' -- check your connection';
          placeholder.innerHTML = `<span>${msg}</span><button type="button" class="not-italic font-semibold" style="pointer-events:auto;color:${NAVY};">Tap to retry</button>`;
          const btn = placeholder.querySelector('button');
          // stopPropagation matters here: .feed-media (the ancestor of this placeholder) has its own
          // onclick that opens the full-screen post detail view (handleFeedMediaTap)
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            feedMediaRetryTapped(placeholder, kind, baseUrl);
          });
        }

        // The manual "Tap to retry" path used to jump straight to feedMediaSwapInLiveMedia, which
        // tore the message down and dropped in a brand-new, empty <img alt="Image">/<video> *before*
        function feedMediaRetryTapped(placeholder, kind, baseUrl){
          if (!placeholder.isConnected) return;
          if (feedIsOffline()) {
            const span = placeholder.querySelector('span');
            if (span) span.textContent = 'Still no internet';
            setTimeout(() => { if (placeholder.isConnected) feedMediaFinalizePlaceholder(placeholder, kind, baseUrl); }, 900);
            return;
          }
          const btn = placeholder.querySelector('button');
          const span = placeholder.querySelector('span');
          if (btn) btn.style.visibility = 'hidden';
          if (span) span.textContent = 'Retrying\u2026';
          feedMediaAttemptReload(
            kind, baseUrl,
            (loadedEl) => feedMediaCommitLiveMedia(placeholder, kind, loadedEl),
            () => feedMediaFinalizePlaceholder(placeholder, kind, baseUrl)
          );
        }

        // Reconnect handling: a failed image/video doesn't get another automatic attempt once it's
        // shown "Couldn't load
        function feedMediaSweepFailed(){
          document.querySelectorAll('.feed-media-failed').forEach(placeholder => {
            if (!placeholder.isConnected) return;
            feedMediaAttemptReload(
              placeholder.dataset.retryKind, placeholder.dataset.baseSrc,
              (loadedEl) => feedMediaCommitLiveMedia(placeholder, placeholder.dataset.retryKind, loadedEl),
              () => {} // still down -- leave the existing message as-is, no need to re-render it
            );
          });
          document.querySelectorAll('.glimpse-media-failed').forEach(wrap => {
            if (!wrap.isConnected) return;
            const btn = wrap.querySelector('button[data-src]');
            if (btn) glimpseMediaRetryTap(btn);
          });
        }
        window.addEventListener('online', feedMediaSweepFailed);
        // The browser's 'online' event is unreliable in a lot of mobile WebViews/PWAs
        setInterval(feedMediaSweepFailed, 7000);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') feedMediaSweepFailed();
        });

        // ---- Keep post videos from playing in the background ----
        // Playing feed/post videos. One taken out of the page keeps its sound but can't be found
        // with querySelectorAll, so playing ones are tracked here to be silenced.
        const __playingPostVideos = new Set();
        (function trackPlayingPostVideos(){
          if (window.__trackPlayingPostVideos) return; window.__trackPlayingPostVideos = true;
          const origPlay = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function(){
            if (this.tagName === 'VIDEO' && !this.srcObject && this.closest && this.closest('.feed-video-wrap')) {
              // Never start a post video that is already off the page
              if (!this.isConnected) return Promise.resolve();
              // Never start a post video that sits underneath an open page (or inside a closed one)
              if (postVideoIsCovered(this)) return Promise.resolve();
              // Only one post video plays at a time
              pauseOtherPostVideos(this);
              __playingPostVideos.add(this);
              if (!this.__postVidTracked) {
                this.__postVidTracked = true;
                const drop = () => { __playingPostVideos.delete(this); };
                this.addEventListener('pause', drop);
                this.addEventListener('ended', drop);
              }
            }
            return origPlay.apply(this, arguments);
          };
        })();
        // True when this video is hidden behind the overlay page, or lives in an overlay that is closed
        function postVideoIsCovered(v){
          const ov = document.getElementById('overlay');
          if (ov) {
            const ovHidden = ov.classList.contains('hidden') || ov.innerHTML.trim() === '';
            if (ov.contains(v)) { if (ovHidden) return true; }
            else if (!ovHidden && !(v.closest && v.closest('[data-keep-playing]'))) return true;
          }
          // Any other full-screen page/sheet/modal on top of the video (comments, chat, call page...)
          try {
            if (v.closest && v.closest('[data-keep-playing]')) return false;
            const r = v.getBoundingClientRect();
            if (r.width > 20 && r.height > 20) {
              const x = r.left + r.width / 2, y = r.top + r.height / 2;
              if (x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight) {
                const top = document.elementFromPoint(x, y);
                const own = v.closest('[id^="post-"]') || v.closest('.feed-video-wrap') || v.parentElement;
                if (top && own && !own.contains(top)) return true;
              }
            }
          } catch (e) {}
          return false;
        }
        function pauseOtherPostVideos(except){
          const pauseOne = v => {
            if (v === except || v.paused) return;
            try { v.pause(); } catch (e) {}
            const wrap = v.closest && v.closest('.feed-video-wrap');
            const btn = wrap && wrap.querySelector('.feed-video-playbtn');
            if (btn) btn.style.opacity = '1';
          };
          __playingPostVideos.forEach(pauseOne);
          document.querySelectorAll('.feed-video-wrap video').forEach(pauseOne);
        }
        // Safety net for any path that starts a video without going through play() above
        document.addEventListener('play', (e) => {
          const v = e.target;
          if (!v || v.tagName !== 'VIDEO' || v.srcObject || !(v.closest && v.closest('.feed-video-wrap'))) return;
          if (!v.isConnected || postVideoIsCovered(v)) { try { v.pause(); } catch (err) {} return; }
          pauseOtherPostVideos(v);
        }, true);
        function pauseDetachedPostVideos(){
          __playingPostVideos.forEach(v => {
            if (v.isConnected) return;
            try { v.pause(); } catch (e) {}
            __playingPostVideos.delete(v);
          });
        }

        function pauseStrayPostVideos(all){
          pauseDetachedPostVideos();
          const ov = document.getElementById('overlay');
          const overlayShowing = ov && !ov.classList.contains('hidden') && ov.innerHTML.trim() !== '';
          // Safety net: a glimpse that is no longer on screen must never keep playing/advancing.
          if (currentStoryId !== null && !glimpseStoryViewerOpen()) stopGlimpsePlayback();
          if (ov && ov.classList.contains('hidden')) {
            ov.querySelectorAll('video[id^="story-video-"], video[id^="my-glimpse-video-"]').forEach(v => { try { v.pause(); } catch (e) {} });
          }
          document.querySelectorAll('.feed-video-wrap video').forEach(v => {
            if (v.paused || v.srcObject) return;
            // Covered by a page, hidden (another tab is showing) or scrolled completely off screen
            let gone = postVideoIsCovered(v);
            if (!gone) {
              try {
                if (v.getClientRects().length === 0) gone = true;
                else { const r = v.getBoundingClientRect(); if (r.bottom < 0 || r.top > (window.innerHeight || 0) || r.right < 0 || r.left > (window.innerWidth || 0)) gone = true; }
              } catch (e) {}
            }
            if (gone) {
              try { v.pause(); } catch (e) {}
              const wrap = v.closest && v.closest('.feed-video-wrap');
              const btn = wrap && wrap.querySelector('.feed-video-playbtn');
              if (btn) btn.style.opacity = '1';
            }
          });
          document.querySelectorAll('video').forEach(v => {
            if (v.paused || v.srcObject) return;
            if (all || (overlayShowing && !ov.contains(v) && !v.closest('[data-keep-playing]'))) {
              try { v.pause(); } catch (e) {}
              const wrap = v.closest && v.closest('.feed-video-wrap');
              const btn = wrap && wrap.querySelector('.feed-video-playbtn');
              if (btn) btn.style.opacity = '1';
            }
          });
        }
        document.addEventListener('visibilitychange', () => { if (document.hidden) pauseStrayPostVideos(true); });

        // ---- Auto-refresh the feed after being away or idle ----
        // After 10 minutes with no touch (app in the background, phone locked, or just left open) the next time the person
        // is back, the feed reloads like a pull-to-refresh: newest posts, fresh order, back at the top.
        const FEED_AUTO_REFRESH_AFTER_MS = 10 * 60 * 1000;
        let feedLastActiveAt = Date.now();
        let feedAutoRefreshing = false;
        // A phone needs a moment to reconnect after waking up: wait for the network, but not for ever
        async function backOnline(maxMs){
          const until = Date.now() + maxMs;
          while (true) {
            try { if (await pingReachable()) return true; } catch (e) {}
            if (Date.now() > until) return false;
            await new Promise(r => setTimeout(r, 700));
          }
        }
        async function feedAutoRefreshIfStale(){
          if (feedAutoRefreshing || homeFeedRefreshing) return;
          const shell = document.getElementById('app-shell');
          if (!document.getElementById('screen') || !window.__stitchInApp || (shell && shell.classList.contains('boot-locked'))) return;   // the app isn't open yet: nothing to refresh
          feedAutoRefreshing = true;
          const tab = currentTab;
          try {
            const ov = document.getElementById('overlay');
            const pageOpen = ov && !ov.classList.contains('hidden') && ov.innerHTML.trim() !== '';
            if (tab === 0 && !pageOpen) {
              scrollPageToTop();
              setFeedPull(true);
              if (await backOnline(6000)) {
                loadRemoteGlimpses().catch(() => {});
                await startHomeFeedRefresh();
                setTimeout(() => {
                  try { const sc = document.getElementById('screen'); if (sc && currentTab === 0) sc.scrollTop = 0; } catch (e) {}
                }, 220);
              } else setFeedPull(false);   // no network: what was there stays
            } else {
              // Another tab, or a page on top: it is not disturbed, fresh posts are just ready for when the feed is shown
              if (await backOnline(6000)) {
                resetFeedShuffle();
                await Promise.all([loadRemotePosts(), loadRemoteGlimpses()]);
                await loadPostInteractions();
              }
            }
          } catch (e) { setFeedPull(false); }
          feedAutoRefreshing = false;
        }
        // Back after a while, wherever the person was: they land on the feed and it pulls to refresh there.
        // index.html calls this, and only when nothing would be lost (no call, upload, quiz or unsent words).
        async function stitchBackToFeed(){
          for (let i = 0; feedAutoRefreshing && i < 100; i++) await new Promise(r => setTimeout(r, 100));
          const ov = document.getElementById('overlay');
          const pageOpen = ov && !ov.classList.contains('hidden') && ov.innerHTML.trim() !== '';
          if (currentTab === 0 && !pageOpen) return;   // already there: it has refreshed by itself
          switchTab(0);
          if (currentTab === 0) await feedAutoRefreshIfStale();
        }
        // Called whenever the person is back (app shown again) or touches the screen
        function feedCheckStale(ev){
          if (document.hidden) return;
          if (Date.now() - feedLastActiveAt < FEED_AUTO_REFRESH_AFTER_MS) return;
          const ov = document.getElementById('overlay'), away = ev && ev.type !== 'touch';
          feedLastActiveAt = Date.now();
          if (away && (currentTab !== 0 || (ov && !ov.classList.contains('hidden') && ov.innerHTML.trim() !== ''))) return;   // stitchBackToFeed does it
          feedAutoRefreshIfStale();
        }
        (function(){
          let lastMark = 0;
          const mark = () => { const n = Date.now(); if (n - lastMark > 1000) { lastMark = n; feedLastActiveAt = n; } };
          // A touch after a long gap triggers the refresh first, then counts as activity
          ['touchstart', 'pointerdown', 'keydown', 'wheel'].forEach(ev => document.addEventListener(ev, () => { feedCheckStale({ type: 'touch' }); mark(); }, { capture: true, passive: true }));
          document.addEventListener('scroll', mark, { capture: true, passive: true });
          // Installed apps can wake up without a visibilitychange, so listen to every "I'm back" signal
          document.addEventListener('visibilitychange', () => { if (!document.hidden) feedCheckStale({ type: 'back' }); });
          window.addEventListener('pageshow', feedCheckStale);
          window.addEventListener('focus', feedCheckStale);
          document.addEventListener('resume', feedCheckStale);
        })();
        window.addEventListener('pagehide', () => pauseStrayPostVideos(true));
        setInterval(() => pauseStrayPostVideos(false), 500);
        setInterval(pauseDetachedPostVideos, 150);

        function feedMediaEnterPlaceholder(el, kind, baseUrl){
          const isVideo = kind === 'video';
          const host = isVideo ? (el.closest('.feed-video-wrap') || el) : el;
          const mediaWrap = host.closest('.feed-media');
          // Nothing in this app records a post's real media width/height at upload time, and .feed-
          // media has no reserved aspect-ratio of its own
          const containerWidth = (mediaWrap || host).getBoundingClientRect().width || host.getBoundingClientRect().width;
          let aspect = 4 / 5;
          const posterImg = isVideo && host.querySelector ? host.querySelector('img[src]') : null;
          if (posterImg && posterImg.naturalWidth > 0 && posterImg.naturalHeight > 0) {
            aspect = posterImg.naturalWidth / posterImg.naturalHeight;
          } else if (!isVideo && el.naturalWidth > 0 && el.naturalHeight > 0) {
            aspect = el.naturalWidth / el.naturalHeight;
          } else if (isVideo && el.videoWidth > 0 && el.videoHeight > 0) {
            aspect = el.videoWidth / el.videoHeight;
          }
          const placeholderHeight = containerWidth > 0 ? Math.round(containerWidth / aspect) : 0;
          const isAbsolute = el.classList.contains('absolute');
          // While a background retry is still in flight, show the same neutral shimmer used
          // elsewhere for "still loading" (skel- shimmer) rather than error text
          const fillCls = isAbsolute
            ? 'absolute inset-0 skel-shimmer'
            : 'skel-shimmer';
          const originalClass = el.className;
          const placeholder = document.createElement('div');
          placeholder.className = fillCls;
          placeholder.dataset.originalClass = originalClass;
          if (!isAbsolute && containerWidth > 0 && placeholderHeight > 0) {
            placeholder.style.width = containerWidth + 'px';
            placeholder.style.height = placeholderHeight + 'px';
          } else if (isAbsolute && containerWidth > 0 && placeholderHeight > 0) {
            // An absolutely-positioned placeholder doesn't contribute to its own parent's height
            // (that's what "absolute" means)
            const pinTarget = mediaWrap || host.parentElement || host;
            if (pinTarget) pinTarget.style.height = placeholderHeight + 'px';
          }
          host.replaceWith(placeholder);
          return placeholder;
        }


        // Feed videos start with sound. attemptFeedVideoPlay plays them on scroll-in, falls back to muted
        // if blocked, and setupFeedVideoAutoplay pauses them once scrolled past.
        function simplePostVideoHtml(url, errorTarget, posterUrl){
          const uid = 'pv' + Math.random().toString(36).slice(2, 9);
          const err = errorTarget || 'Video no longer available';
          // Feed videos are only fetched with preload="metadata" (to avoid burning data on posts
          // nobody scrolls to), so the <video> element has nothing decoded to paint yet and renders
          const effectivePoster = posterUrl || feedVideoFrameCache[url] || '';
          const posterAttr = effectivePoster ? ` poster="${effectivePoster}"` : '';
          const skeleton = `<div class="feed-video-skeleton absolute inset-0" style="pointer-events:none;"></div>`;
          return `
            <div class="relative feed-video-wrap" id="${uid}" style="min-height:240px;background:#f3f4f6;">
              ${skeleton}
              <video src="${url}"${posterAttr} playsinline webkit-playsinline preload="metadata" disablePictureInPicture controlsList="nodownload noplaybackrate nofullscreen" class="w-full h-auto bg-gray-100 block" style="min-height:240px;" onloadedmetadata="armFeedVideoReveal(this)" onended="const b=this.closest('.feed-video-wrap').querySelector('.feed-video-playbtn'); if(b) b.style.opacity='1';" onerror="feedMediaAutoRetry(this,'video')"></video>
              <div class="feed-video-playbtn absolute inset-0 flex items-center justify-center" style="pointer-events:none;">
                <button type="button" onclick="event.stopPropagation(); toggleFeedVideoPlay('${uid}')" class="flex items-center justify-center rounded-full" style="width:3.5rem;height:3.5rem;background:rgba(0,0,0,0.45);pointer-events:auto;">${Icon('play','w-6 h-6 text-white')}</button>
              </div>
              <button type="button" onclick="event.stopPropagation(); toggleFeedVideoMute('${uid}')" class="feed-video-mutebtn absolute flex items-center justify-center rounded-full" style="bottom:10px;right:10px;width:2rem;height:2rem;background:rgba(0,0,0,0.45);z-index:16;">${Icon('volume','w-4 h-4 text-white')}</button>
              ${scrubStripHtml(uid, true)}
              ${effectivePoster ? `<img src="${effectivePoster}" alt="" style="display:none" onload="revealFeedVideoWrap(this)" onerror="revealFeedVideoWrap(this)">` : ''}
            </div>`;
        }

        function toggleFeedVideoPlay(wrapId){
          const wrap = document.getElementById(wrapId);
          if (!wrap) return;
          const video = wrap.querySelector('video');
          const btn = wrap.querySelector('.feed-video-playbtn');
          if (!video) return;
          if (video.paused) {
            attemptFeedVideoPlay(video, btn);
            delete video.dataset.userPaused;
          } else {
            video.pause();
            video.dataset.userPaused = '1';
            if (btn) btn.style.opacity = '1';
          }
        }

        // Picture-in-picture is switched off for every video as soon as it exists
        document.addEventListener('loadedmetadata', function(e){
          const v = e.target;
          if (v && v.tagName === 'VIDEO') {
            try { v.disablePictureInPicture = true; v.setAttribute('disablePictureInPicture', ''); } catch (err) {}
          }
        }, true);

        // ---- Hidden scrub strip: swipe left/right along the bottom of a full-screen video to move
        // back/forward. The time + progress bar only appear while the finger is actually swiping.
        function scrubFmt(t){
          t = Math.max(0, Math.floor(t || 0));
          return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
        }
        function scrubStripHtml(wrapId, inline){
          const uiBottom = inline ? '14px' : 'calc(env(safe-area-inset-bottom, 0px) + 56px)';
          // Feed posts: a shorter strip that still lets the page scroll up/down and still lets a tap
          // open the post
          const stripStyle = inline
            ? 'position:absolute;left:0;right:0;bottom:0;height:64px;z-index:14;touch-action:pan-y;'
            : 'position:absolute;left:0;right:0;bottom:0;height:calc(env(safe-area-inset-bottom, 0px) + 72px);z-index:14;touch-action:none;';
          const flag = inline ? ',1' : '';
          return `
            <div id="${wrapId}-scrub-ui" style="position:absolute;left:18px;right:18px;bottom:${uiBottom};opacity:0;transition:opacity .15s ease;pointer-events:none;z-index:15;">
              <div id="${wrapId}-scrub-time" style="color:#fff;font-size:13px;font-weight:700;text-align:center;margin-bottom:8px;text-shadow:0 1px 3px rgba(0,0,0,.7);font-variant-numeric:tabular-nums;">0:00 / 0:00</div>
              <div style="height:4px;border-radius:99px;background:rgba(255,255,255,.35);overflow:hidden;"><div id="${wrapId}-scrub-fill" style="height:100%;width:0%;background:#fff;border-radius:99px;"></div></div>
            </div>
            <div style="${stripStyle}"
              ${inline ? '' : 'onclick="event.stopPropagation()"'}
              ontouchstart="scrubTouchStart(event,'${wrapId}'${flag})" ontouchmove="scrubTouchMove(event,'${wrapId}')" ontouchend="scrubTouchEnd(event,'${wrapId}')" ontouchcancel="scrubTouchEnd(event,'${wrapId}')"></div>`;
        }
        const scrubState = {};
        function scrubUpdateUi(wrapId, video){
          const dur = video.duration || 0;
          const t = document.getElementById(wrapId + '-scrub-time');
          const f = document.getElementById(wrapId + '-scrub-fill');
          if (t) t.textContent = scrubFmt(video.currentTime) + ' / ' + scrubFmt(dur);
          if (f) f.style.width = (dur ? Math.min(100, video.currentTime / dur * 100) : 0) + '%';
        }
        function scrubTouchStart(e, wrapId, inline){
          // Keep the post-to-post swipe and the tap-to-pause from also reacting to this touch
          if (!inline) e.stopPropagation();
          const wrap = document.getElementById(wrapId);
          const video = wrap && wrap.querySelector('video');
          const t = e.touches && e.touches[0];
          if (!video || !t || !isFinite(video.duration) || !video.duration) return;
          clearTimeout((scrubState[wrapId] || {}).hideTimer);
          scrubState[wrapId] = { startX: t.clientX, startY: t.clientY, startTime: video.currentTime, wasPlaying: !video.paused, moved: false, inline: !!inline, cancelled: false };
          // Feed posts only pause once the finger really swipes sideways (so a tap or a scroll is untouched)
          if (!inline) video.pause();
        }
        function scrubTouchMove(e, wrapId){
          const st = scrubState[wrapId];
          if (!st || st.cancelled) return;
          if (!st.inline) e.stopPropagation();
          const wrap = document.getElementById(wrapId);
          const video = wrap && wrap.querySelector('video');
          const t = e.touches && e.touches[0];
          if (!video || !t) return;
          const dx = t.clientX - st.startX;
          if (st.inline && !st.moved) {
            const dy = t.clientY - st.startY;
            // Mostly vertical = the person is scrolling the feed: leave it alone
            if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) { st.cancelled = true; return; }
            if (Math.abs(dx) < 10) return;
          }
          e.stopPropagation();
          if (e.cancelable) e.preventDefault();
          if (!st.moved && Math.abs(dx) < 4) return;
          if (!st.moved) {
            st.moved = true;
            if (st.inline) video.pause();
            const ui = document.getElementById(wrapId + '-scrub-ui');
            if (ui) ui.style.opacity = '1';
          }
          // A full-screen-width swipe covers up to 2 minutes of video (the whole clip if shorter)
          const span = Math.min(video.duration, 120);
          const w = window.innerWidth || 360;
          video.currentTime = Math.max(0, Math.min(video.duration, st.startTime + dx / w * span));
          scrubUpdateUi(wrapId, video);
        }
        function scrubTouchEnd(e, wrapId){
          const st = scrubState[wrapId];
          if (!st) return;
          if (!st.inline || st.moved) e.stopPropagation();
          const wrap = document.getElementById(wrapId);
          const video = wrap && wrap.querySelector('video');
          if (st.moved && st.inline) {
            // A swipe must not also count as a tap that opens the post
            const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
            document.addEventListener('click', swallow, { capture: true, once: true });
            setTimeout(() => document.removeEventListener('click', swallow, true), 400);
          }
          if (video && (st.moved || !st.inline) && st.wasPlaying && video.dataset.userPaused !== '1') video.play().catch(() => {});
          st.hideTimer = setTimeout(() => {
            const ui = document.getElementById(wrapId + '-scrub-ui');
            if (ui) ui.style.opacity = '0';
          }, 500);
        }

        let feedVideoObserver = null;
        let feedVideoPreloadObserver = null;
        // A stored poster can be a black frame, and a poster covers the real video until playback starts, so a post that
        // is on screen but not yet playing looked black until the person scrolled. Once the video has its own picture,
        // seek a little way in, drop the poster and let that real frame show.
        function feedVideoShowStill(video){
          try {
            if (!video || video.dataset.stillDone === '1') return;
            const show = () => {
              if (video.dataset.stillDone === '1') return;
              video.dataset.stillDone = '1';
              const done = () => {
                if (video.paused) video.removeAttribute('poster');
                revealFeedVideo(video);
              };
              if (!video.paused || video.currentTime > 0.05) { done(); return; }
              video.addEventListener('seeked', done, { once: true });
              try { video.currentTime = Math.min(0.3, ((video.duration || 1) / 10)); } catch (e) { done(); }
              setTimeout(done, 3000);
            };
            if (video.readyState >= 2) show(); else video.addEventListener('loadeddata', show, { once: true });
          } catch (e) {}
        }
        // Feed videos ship with preload="metadata" so posts nobody scrolls to never burn data
        function setupFeedVideoPreload(container){
          if (feedVideoPreloadObserver) { feedVideoPreloadObserver.disconnect(); feedVideoPreloadObserver = null; }
          if (!container || typeof IntersectionObserver === 'undefined') return;
          const videos = container.querySelectorAll('.feed-video-wrap video');
          if (!videos.length) return;
          feedVideoPreloadObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              if (!entry.isIntersecting) return;
              const video = entry.target;
              feedVideoPreloadObserver.unobserve(video);
              feedVideoShowStill(video);
              if (video.preload === 'auto' || video.readyState >= 2) return;
              video.preload = 'auto';
              video.load();
            });
          }, { rootMargin: '600px 0px', threshold: 0 });
          videos.forEach(v => feedVideoPreloadObserver.observe(v));
        }
        function setupFeedVideoAutoplay(container){
          if (feedVideoObserver) { feedVideoObserver.disconnect(); feedVideoObserver = null; }
          setupFeedVideoPreload(container);
          if (!container || typeof IntersectionObserver === 'undefined') return;
          const videos = container.querySelectorAll('.feed-video-wrap video');
          if (!videos.length) return;
          // The home feed never plays videos by itself (no picture-motion, no sound in the
          // background): a video only plays once its post is tapped open
          if (container.id === 'feed-list') {
            videos.forEach(v => { if (!v.paused) { try { v.pause(); } catch (e) {} } });
            return;
          }
          feedVideoObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              const video = entry.target;
              const wrap = video.closest('.feed-video-wrap');
              const btn = wrap && wrap.querySelector('.feed-video-playbtn');
              const ratio = entry.intersectionRatio;
              // A tall video can never reach 60% of its own height on screen, so also count it as
              // "in view" once it fills at least half of the visible area
              const rb = entry.rootBounds;
              const fillsView = !!(rb && rb.height && entry.intersectionRect.height >= rb.height * 0.5);
              if (ratio >= 0.6 || fillsView) {
                if (video.paused && video.dataset.userPaused !== '1') {
                  attemptFeedVideoPlay(video, btn);
                }
              } else if (ratio <= 0.15) {
                if (!video.paused) {
                  video.pause();
                  if (btn) btn.style.opacity = '1';
                }
                delete video.dataset.userPaused;
                delete video.dataset.userMuted;
                delete video.dataset.userUnmuted; // scrolled away: next time it starts muted again
              }
            });
          }, { threshold: [0, 0.15, 0.3, 0.5, 0.6, 0.8, 1] });
          videos.forEach(v => {
            feedVideoObserver.observe(v);
            // If the video finishes loading while already on screen, start it then
            v.addEventListener('loadeddata', () => {
              if (!v.isConnected) return; // feed already left: a detached video has a 0-size box and would count as "visible"
              if (!v.paused || v.dataset.userPaused === '1') return;
              const r = v.getBoundingClientRect();
              const vh = window.innerHeight || document.documentElement.clientHeight;
              const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
              if (visible >= Math.min(r.height, vh) * 0.5) attemptFeedVideoPlay(v, v.closest('.feed-video-wrap') && v.closest('.feed-video-wrap').querySelector('.feed-video-playbtn'));
            }, { once: true });
          });
        }

        function toggleFeedVideoMute(wrapId){
          const wrap = document.getElementById(wrapId);
          if (!wrap) return;
          const video = wrap.querySelector('video');
          const btn = wrap.querySelector('.feed-video-mutebtn') || document.getElementById('mutebtn-' + wrapId);
          if (!video) return;
          video.muted = !video.muted;
          delete video.dataset.autoMuted;
          if (video.muted) { video.dataset.userMuted = '1'; delete video.dataset.userUnmuted; } else { delete video.dataset.userMuted; video.dataset.userUnmuted = '1'; video.volume = 1; }
          if (btn) {
            const big = btn.style.width === '2.5rem';
            btn.innerHTML = Icon(video.muted ? 'volumeOff' : 'volume', big ? 'w-5 h-5 text-white' : 'w-4 h-4 text-white');
          }
        }

        // ---- Post media grid layout (multi-image posts) ----
        function postMediaHtmlFromUploaded(items){
          const itemHtml = (it) => it.type === 'video'
            ? simplePostVideoHtml(it.url, undefined, it.posterUrl)
            : `<img alt="Post image" src="${it.url}" class="w-full h-auto" onerror="feedMediaAutoRetry(this,'image')">`;
          if (items.length === 1) return itemHtml(items[0]);
          return postMediaGridHtml(items);
        }

        // Grid-tile videos never autoplay (they're static previews until tapped open), so there's
        // no playback to key off of the way armFeedVideoReveal does
        function armFeedVideoThumbnail(video){
          if (video.dataset.revealArmed === '1') return;
          video.dataset.revealArmed = '1';
          let done = false;
          const reveal = () => { if (done) return; done = true; revealFeedVideo(video); rememberFeedVideoFrame(video); };
          video.addEventListener('seeked', reveal, { once: true });
          video.addEventListener('loadeddata', () => { setTimeout(reveal, 800); }, { once: true });
          try { video.currentTime = 0.05; } catch (e) { reveal(); }
          // Safety net so the skeleton can never get stuck forever
          setTimeout(reveal, 5000);
        }

        function postMediaGridTile(it, index, areaStyle, extraCount){
          // Same black-canvas issue as simplePostVideoHtml, same fix: the skeleton is always
          // rendered (even when a posterUrl exists, because that poster is still a real network
          const effectivePoster = it.posterUrl || feedVideoFrameCache[it.url] || '';
          const posterAttr = effectivePoster ? ` poster="${effectivePoster}"` : '';
          const posterPreload = effectivePoster ? `<img src="${effectivePoster}" alt="" style="display:none" onload="revealFeedVideoWrap(this)" onerror="revealFeedVideoWrap(this)">` : '';
          const media = it.type === 'video'
            ? `<div class="relative w-full h-full feed-video-wrap"><video src="${it.url}"${posterAttr} disablePictureInPicture class="absolute inset-0 w-full h-full object-cover" muted playsinline preload="metadata" onloadedmetadata="armFeedVideoThumbnail(this)" onerror="feedMediaAutoRetry(this,'video')"></video><div class="feed-video-skeleton absolute inset-0" style="pointer-events:none;"></div>${posterPreload}</div>`
            : `<img alt="Post image" decoding="async" src="${it.url}" class="absolute inset-0 w-full h-full object-cover" onerror="feedMediaAutoRetry(this,'image')">`;
          return `
            <div class="relative overflow-hidden" style="${areaStyle}" onclick="event.stopPropagation(); openPostMediaGallery(postGridOwnerId(this), ${index})">
              ${media}
              ${extraCount ? `<div class="absolute inset-0 flex items-center justify-center text-white font-semibold text-xl" style="background:rgba(0,0,0,0.45);">+${extraCount}</div>` : ''}
            </div>`;
        }

        function postGridOwnerId(tileEl){
          const card = tileEl.closest('[id^="post-"]');
          return card ? Number(card.id.replace('post-', '')) : null;
        }

        function postMediaGridHtml(items){
          const gap = 'gap:2px;';
          if (items.length === 2) {
            return `
              <div class="grid post-media-grid" style="grid-template-columns:1fr 1fr;aspect-ratio:4/3;${gap}">
                ${postMediaGridTile(items[0], 0, '')}
                ${postMediaGridTile(items[1], 1, '')}
              </div>`;
          }
          if (items.length === 3) {
            return `
              <div class="grid post-media-grid" style="grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;aspect-ratio:4/3;${gap}">
                ${postMediaGridTile(items[0], 0, 'grid-row:1 / 3;')}
                ${postMediaGridTile(items[1], 1, '')}
                ${postMediaGridTile(items[2], 2, '')}
              </div>`;
          }
          const extra = items.length > 4 ? items.length - 4 : 0;
          const hiddenExtras = extra ? `<div class="hidden">${items.slice(4).map(it => it.type === 'video' ? `<video src="${it.url}"></video>` : `<img alt="Image" src="${it.url}">`).join('')}</div>` : '';
          return `
            <div class="grid post-media-grid" style="grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr 1fr;aspect-ratio:4/3;${gap}">
              ${postMediaGridTile(items[0], 0, 'grid-row:1 / 4;')}
              ${postMediaGridTile(items[1], 1, '')}
              ${postMediaGridTile(items[2], 2, '')}
              ${postMediaGridTile(items[3], 3, '', extra)}
            </div>${hiddenExtras}`;
        }

        function postMediaItemsList(post){
          if (!post || !post.mediaHtml) return [];
          const items = [];
          const re = /<(img|video)[^>]*\ssrc="([^"]+)"/gi;
          let m;
          while ((m = re.exec(post.mediaHtml))) {
            items.push({ url: m[2], type: /^video$/i.test(m[1]) ? 'video' : 'image' });
          }
          return items;
        }

        async function postInsertRemote(post){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            // Use the shared getCachedAuthUser() helper (same one every other "who am I" check in the
            // app uses) instead of a fresh sb.auth.getUser() call
            const user = await getCachedAuthUser();
            const { error } = await sb.from(POSTS_TABLE).insert({
              id: String(post.id),
              data: post,
              created_by: user ? user.id : null,
            });
            if (!error && user && Array.isArray(post.taggedUsers)) {
              const myName = (typeof profileData !== 'undefined' && profileData.name) || post.name || 'Someone';
              post.taggedUsers.forEach(t => {
                if (!t || !t.id || String(t.id) === String(user.id)) return;
                try {
                  // The post's thumbnail + description go to the tagged person in their CHAT (as a tappable
                  // post card)
                  const convo = (typeof convoArrays === 'function' ? convoArrays() : []).flat().find(c => c && c.otherUserId === t.id && c.icon !== 'users');
                  if (convo && typeof deliverSharedMessage === 'function') {
                    const taggedName = t.name || convo.name || t.username || '';
                    const att = Object.assign({}, buildPostShareAttachment(post), { tagged: true, taggedName });
                    deliverSharedMessage(convo.id, '', { attachments: [att], previewText: taggedName ? `You tagged ${taggedName}` : 'You tagged them in a post' });
                  } else if (typeof sendPushTo === 'function') {
                    sendPushTo(t.id, { title: `${myName} tagged you in a post`, body: 'Tap to view the post', tag: 'tag-' + post.id, data: { postId: post.id, type: 'tag' } });
                  }
                } catch (e) {}
              });
            }
            return !error;
          } catch (e) { return false; }
        }

        async function postUpdateRemote(post){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { _pending, ...clean } = post;
            const { error } = await sb.from(POSTS_TABLE).update({ data: clean }).eq('id', String(post.id));
            return !error;
          } catch (e) { return false; }
        }

        // ---- Edit your own post: opens the normal post page filled in with the post, so the text, type,
        // main word and pictures can all be changed (new pictures upload to Supabase storage on Save) ----
        function openEditPost(id){
          closePostMenuNow(id);
          const post = findPost(id);
          if (!post || !post.mine || post.isRepost) return;
          // Pictures already on the post, with their storage paths so removed ones can be deleted on Save
          const urls = newsMediaItems(post);
          const paths = Array.isArray(post.mediaPaths) ? post.mediaPaths.slice() : (post.mediaPath ? [post.mediaPath] : []);
          const groups = [];
          paths.forEach(p => {
            if (/-poster-poster-\d+\.jpg$/.test(p) && groups.length) groups[groups.length - 1].posterPath = p;
            else groups.push({ path: p });
          });
          const sb = getSupabaseClient();
          const items = urls.map((u, i) => {
            const g = groups[i] || {};
            let posterUrl;
            if (g.posterPath && sb) { try { posterUrl = sb.storage.from(POST_MEDIA_BUCKET).getPublicUrl(g.posterPath).data.publicUrl; } catch (e) {} }
            return { url: u.url, type: u.isVideo ? 'video' : 'image', existing: true, file: null, path: g.path, posterPath: g.posterPath, posterUrl };
          });
          openOverlay('create');
          composeEditId = post.id;
          selectedMediaItems = items;
          composeHeadline = newsCaptionParts(post).head || '';
          composeMainWord = (Array.isArray(post.hashtags) && post.hashtags.length ? post.hashtags : (post.mainWord ? [post.mainWord] : [])).map(t => '#' + String(t).toLowerCase().replace(/[^a-z0-9_]+/g, '')).filter(t => t.length > 1).join(' ');
          composeType = post.postType || '';
          composeSub = post.postSub || '';
          composeTaggedUsers = Array.isArray(post.taggedUsers) ? post.taggedUsers.slice() : [];
          if (Array.isArray(post.blocks) && post.blocks.length) {
            composeBlocks = post.blocks.map(b => b.t === 'p'
              ? { t: 'p', text: String(b.text || '') }
              : { t: 'm', item: items[b.i], cap: String(b.cap || '') }).filter(b => b.t === 'p' || b.item);
            // pictures that no block points to still belong to the post
            items.forEach(it => { if (!composeBlocks.some(b => b.item === it)) composeBlocks.push({ t: 'm', item: it, cap: '' }); });
          } else {
            const paras = String(newsCaptionParts(post).rest || '').replace(/(^|\s)#[A-Za-z0-9_]{1,50}\b/g, ' ').split(/\n+/).map(x => x.trim()).filter(Boolean);
            composeBlocks = items.map(it => ({ t: 'm', item: it, cap: '' })).concat(paras.map(t => ({ t: 'p', text: t })));
          }
          if (!composeBlocks.some(b => b.t === 'p')) composeBlocks.push({ t: 'p', text: '' });
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = createPostHTML();
        }

        async function postDeleteRemote(id){
          const sb = getSupabaseClient();
          if (!sb) return false;
          try {
            const { error } = await sb.from(POSTS_TABLE).delete().eq('id', String(id));
            return !error;
          } catch (e) { return false; }
        }

        // ---- Feed cache: show something instantly on a slow/first connection instead of a bare
        // skeleton, using whatever was last successfully loaded for THIS account. ----
        const FEED_CACHE_PREFIX = 'stitchFeedCache:';
        const FEED_CACHE_MAX_POSTS = 10;
        // True only while the feed on screen is the cached snapshot (not live data yet)
        let feedShowingCachedOnly = false;

        function feedCacheKeyForUser(userId){
          return userId ? (FEED_CACHE_PREFIX + userId) : null;
        }

        function saveFeedCacheSnapshot(userId){
          try {
            if (!userId || typeof localStorage === 'undefined') return;
            const key = feedCacheKeyForUser(userId);
            // Only real, finished posts
            const snapshot = feedPosts
              .filter(p => p.mediaHtml && !p.uploading && p.mediaHtml.indexOf('data:') === -1)
              .slice(0, FEED_CACHE_MAX_POSTS);
            if (!snapshot.length) return;
            localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), posts: snapshot }));
          } catch (e) { /* storage full/unavailable/private-mode -- caching is a nicety, never worth breaking the feed over */ }
        }

        function loadFeedCacheSnapshot(userId){
          try {
            const key = feedCacheKeyForUser(userId);
            if (!key || typeof localStorage === 'undefined') return null;
            const raw = localStorage.getItem(key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.posts) || !parsed.posts.length) return null;
            return parsed;
          } catch (e) { return null; }
        }

        function clearFeedCacheSnapshot(userId){
          try {
            const key = feedCacheKeyForUser(userId);
            if (key && typeof localStorage !== 'undefined') localStorage.removeItem(key);
          } catch (e) {}
        }

        // Belt-and-suspenders sweep for sign-out on a shared/public device: even if a user id
        // somehow isn't available at the exact moment of sign-out, this guarantees no account's
        function clearAllFeedCaches(){
          try {
            if (typeof localStorage === 'undefined') return;
            Object.keys(localStorage).forEach(k => {
              if (k.indexOf(FEED_CACHE_PREFIX) === 0) localStorage.removeItem(k);
            });
          } catch (e) {}
        }

        // ---- Initial post-login media preload ----
        const FEED_INITIAL_MEDIA_PRELOAD_COUNT = Infinity;
        const FEED_INITIAL_MEDIA_PRELOAD_TIMEOUT_MS = 60000;
        const FEED_HELD_POST_PRELOAD_TIMEOUT_MS = 30000;
        const FEED_MEDIA_PER_POST_PRELOAD_CAP = 12;
        // URLs whose load has already been attempted (finished, failed or timed out)
        const feedPreloadedUrls = new Set();
        // Only meant to gate the very first paint of a session
        let feedInitialMediaPreloadDone = false;

        function preloadOneFeedMedia(url, isVideo){
          return new Promise(resolve => {
            if (!url || feedPreloadedUrls.has(url)) { resolve(); return; }
            try {
              const el = isVideo ? document.createElement('video') : new Image();
              const done = () => { feedPreloadedUrls.add(url); resolve(); };
              if (isVideo) {
                el.preload = 'metadata';
                el.muted = true;
                el.onloadedmetadata = done;
                el.onerror = done;
              } else {
                // Wait until the picture is fully downloaded AND decoded, so it is painted in one go
                // instead of streaming in line by line when it reaches the screen
                el.onload = () => {
                  if (typeof el.decode === 'function') el.decode().then(done, done);
                  else done();
                };
                el.onerror = done;
              }
              el.src = url;
            } catch (e) { resolve(); }
          });
        }

        function feedPostMediaUrls(post){
          const urls = [];
          if (!post || !post.mediaHtml) return urls;
          const re = /<(img|video)[^>]*\ssrc="([^"]+)"/gi;
          let m;
          while ((m = re.exec(post.mediaHtml)) && urls.length < FEED_MEDIA_PER_POST_PRELOAD_CAP) {
            urls.push({ url: m[2], isVideo: m[1].toLowerCase() === 'video' });
          }
          // Video preview pictures (poster="...") must be loaded too, or the video area paints late.
          const pre = /\sposter="([^"]+)"/gi;
          while ((m = pre.exec(post.mediaHtml)) && urls.length < FEED_MEDIA_PER_POST_PRELOAD_CAP * 2) {
            urls.push({ url: m[1], isVideo: false });
          }
          return urls;
        }

        function feedPostAvatarUrls(post){
          const p = post && post.mine ? (typeof profileData !== 'undefined' ? profileData.photo : null) : (post && post.photo);
          return (p && String(p).indexOf('data:') !== 0) ? [p] : [];
        }

        // True once every picture/video/avatar of this post has been fetched (or given up on).
        function feedPostMediaReady(post){
          if (!post || post.uploading || post.mine) return true;
          if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
          if (feedPostMediaUrls(post).some(it => it.url.indexOf('data:') !== 0 && !feedPreloadedUrls.has(it.url))) return false;
          if (feedPostAvatarUrls(post).some(u => !feedPreloadedUrls.has(u))) return false;
          return true;
        }

        // Loads everything the given posts need, bounded by a hard timeout so one dead file can't
        // hold the screen forever
        function preloadFeedMediaForPosts(posts, timeoutMs){
          const jobs = [];
          const all = [];
          posts.forEach(post => {
            feedPostAvatarUrls(post).forEach(u => { all.push(u); jobs.push(preloadOneFeedMedia(u, false)); });
            feedPostMediaUrls(post).forEach(it => {
              if (it.url.indexOf('data:') === 0) return;
              all.push(it.url); jobs.push(preloadOneFeedMedia(it.url, it.isVideo));
            });
          });
          if (!jobs.length) return Promise.resolve();
          const timeout = new Promise(resolve => setTimeout(resolve, timeoutMs));
          return Promise.race([Promise.all(jobs), timeout]).then(() => { all.forEach(u => feedPreloadedUrls.add(u)); });
        }

        // Waits for the first screens of visible posts' media to load, bounded by a hard timeout.
        function preloadInitialFeedMedia(){
          if (feedInitialMediaPreloadDone) return Promise.resolve();
          // Glimpse photos/videos are warmed behind the skeleton too (see startGlimpseMediaWarmup),
          // so tapping one right after login never opens onto a black screen
          const glimpseWait = Promise.race([
            Promise.resolve(typeof glimpseWarmPromise !== 'undefined' ? glimpseWarmPromise : null),
            new Promise(r => setTimeout(r, GLIMPSE_WARM_TIMEOUT_MS + 500)),
          ]).catch(() => {});
          const posts = feedVisiblePosts().slice(0, FEED_INITIAL_MEDIA_PRELOAD_COUNT);
          if (!posts.length) return glimpseWait.then(() => { feedInitialMediaPreloadDone = true; });
          // Avatars of the glimpse (story) bubbles must be ready too, so names and pictures appear
          // together with the posts instead of popping in later
          const extra = [];
          try {
            (Array.isArray(stories) ? stories : []).slice(0, 8).forEach(st => {
              if (st && st.photo && String(st.photo).indexOf('data:') !== 0) extra.push(preloadOneFeedMedia(st.photo, false));
            });
          } catch (e) {}
          if (typeof profileData !== 'undefined' && profileData.photo && String(profileData.photo).indexOf('data:') !== 0) extra.push(preloadOneFeedMedia(profileData.photo, false));
          return Promise.all([glimpseWait, preloadFeedMediaForPosts(posts, FEED_INITIAL_MEDIA_PRELOAD_TIMEOUT_MS), Promise.race([Promise.all(extra), new Promise(r => setTimeout(r, FEED_INITIAL_MEDIA_PRELOAD_TIMEOUT_MS))])])
            .then(() => { feedInitialMediaPreloadDone = true; });
        }

        function feedCacheBannerHTML(){
          return `
            <div class="flex items-center gap-2 text-xs font-medium rounded-2xl px-3.5 py-2.5 mb-4" style="background:rgba(10,37,64,0.06);color:${NAVY};">
              <div style="width:14px;height:14px;border-radius:50%;border:2px solid rgba(30,144,255,0.25);border-top-color:${NAVY};animation:classroom-spin .7s linear infinite;flex-shrink:0;"></div>
              <span>Showing saved posts -- reconnecting...</span>
            </div>`;
        }

        let remotePostsLoaded = false;

        // Guards against loadRemotePosts() running twice at once (e.g. the boot sequence in
        // authEnterApp() and the initial switchTab(0) both call it within moments of each other)
        let loadRemotePostsInFlight = null;
        // `prefetch`, if given, is an in-flight promise from fetchRemotePostsRaw() that was
        // already kicked off earlier (see authEnterApp in games.js)
        function loadRemotePosts(prefetch){
          if (loadRemotePostsInFlight) return loadRemotePostsInFlight;
          loadRemotePostsInFlight = loadRemotePostsImpl(prefetch).finally(() => { loadRemotePostsInFlight = null; });
          return loadRemotePostsInFlight;
        }

        // Fires the posts request by itself, with no feedPosts/auth dependency, so it can start early.
        // Newest posts fetched per load.
        const FEED_FETCH_LIMIT = 300;

        // A post's id is used as a number inside its buttons, so it must be one: the row's own id decides
        function postIdOf(row){
          const n = Number(row.id);
          return Number.isFinite(n) ? n : (Number.isFinite(Number(row.data && row.data.id)) ? Number(row.data.id) : 0);
        }
        function fetchRemotePostsRaw(){
          const sb = getSupabaseClient();
          if (!sb) return Promise.resolve({ rawData: null, error: null, noClient: true });
          const run = () => sb.from(POSTS_TABLE)
            .select('id, data, created_by, created_at')
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .limit(FEED_FETCH_LIMIT);
          // This fires early, sometimes before the saved session token is refreshed, and the
          // server answers 401 (about a third of feed loads in the logs). Refresh the session
          // and ask once more instead of leaving the feed empty
          return run()
            .then(async ({ data, error, status }) => {
              if (error && (status === 401 || error.code === 'PGRST301' || /jwt/i.test(String(error.message || '')))) {
                try { await sb.auth.refreshSession(); } catch (e) {}
                const again = await run();
                return { rawData: again.data, error: again.error };
              }
              return { rawData: data, error };
            })
            .catch(error => ({ rawData: null, error }));
        }
        // Collapses accidental duplicate rows in the shared posts table
        function dedupeRemotePostRows(rows){
          const seen = new Map();
          const keep = [];
          rows.forEach(row => {
            const d = row.data || {};
            if (d.isRepost) { keep.push(row); return; }
            const body = d.body || '';
            const sig = [row.created_by, body].join('|');
            const windowMs = body ? 5 * 60 * 1000 : 60 * 1000;
            const prior = seen.get(sig);
            if (prior && Math.abs(new Date(prior.created_at).getTime() - new Date(row.created_at).getTime()) <= windowMs) return;
            seen.set(sig, row);
            keep.push(row);
          });
          return keep;
        }


        async function loadRemotePostsImpl(prefetch){
          const sb = getSupabaseClient();
          if (!sb) { remotePostsLoaded = true; return false; }
          try {
            // See the matching note in postInsertRemote: use the shared cached-auth-user helper here
            // too, so "who am I" resolves to the exact same id every insert and every reload compare
            const me = await getCachedAuthUser();
            // Use the already-in-flight request if one was handed in (see
            // fetchRemotePostsRaw/authEnterApp) so this call doesn't wait for
            const { rawData, error } = prefetch ? (await prefetch) : (await fetchRemotePostsRaw());
            remotePostsLoaded = true;
            if (error || !rawData) return false;
            const data = dedupeRemotePostRows(rawData);
            const remoteIds = new Set(data.map(row => String(row.id)));
            // If the server returned a full page, anything older than its oldest row is simply outside
            // the window, not deleted
            const windowTruncated = rawData.length >= FEED_FETCH_LIMIT;
            const oldestFetchedMs = windowTruncated
              ? Math.min.apply(null, rawData.map(r => new Date(r.created_at).getTime()).filter(n => !isNaN(n)))
              : -Infinity;
            const outsideWindow = (p) => windowTruncated && isFinite(oldestFetchedMs) && Number(p.id) < oldestFetchedMs - 60000;
            const lengthBeforeFilter = feedPosts.length;
            feedPosts = feedPosts.filter(p => {
              if (deletedPostIds.has(String(p.id))) return false;
              if (outsideWindow(p)) return true;
              if (p.mine) {
                if (remoteIds.has(String(p.id))) return true;
                // A "mine" post is normally kept unconditionally so it doesn't flicker out of the feed
                // while its own insert is still in flight
                const ageMs = Date.now() - Number(p.id || 0);
                return ageMs < 2 * 60 * 1000;
              }
              if (!p.authorId) return true;
              return remoteIds.has(String(p.id));
            });
            // Heal own posts stuck on the grey "uploading" skeleton (or missing their media) on THIS
            // device even though the server already has the finished post
            let postsHealed = false;
            {
              const remoteById = new Map(data.map(row => [String(row.id), row]));
              feedPosts.forEach(p => {
                if (!p.mine) return;
                const row = remoteById.get(String(p.id));
                const rd = row && row.data;
                if ((p.uploading || !p.mediaHtml) && rd && rd.mediaHtml) {
                  p.mediaHtml = rd.mediaHtml;
                  if (rd.mediaPaths) p.mediaPaths = rd.mediaPaths;
                  if (rd.mediaPath) p.mediaPath = rd.mediaPath;
                  p.uploading = false;
                  postsHealed = true;
                } else if (p.uploading && !p._pending && (Date.now() - Number(p.id || 0)) > 3 * 60 * 1000) {
                  p.uploading = false; // nothing is uploading it any more
                  postsHealed = true;
                }
              });
            }
            if (postsHealed) {
              if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
              if (typeof queueSaveUserState === 'function') queueSaveUserState();
              setTimeout(() => {
                try { if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI(); } catch (e) {}
                try { if (typeof renderFeed === 'function') renderFeed(); } catch (e) {}
              }, 0);
            }
            const postsWereRemoved = feedPosts.length !== lengthBeforeFilter;
            // A post can be pruned here (deleted elsewhere, or a ghost that never actually made it to
            // the server) while the person is sitting on some other tab entirely, or while
            if (postsWereRemoved && typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
            if (postsWereRemoved && typeof queueSaveUserState === 'function') queueSaveUserState();
            await refreshVerifiedUsers();
            const knownIds = new Set(feedPosts.map(p => String(p.id)));
            // FIX: row.id comes straight off the Supabase row (often a number/bigint), while knownIds
            // is built from String(p.id)
            const newRows = data.filter(row => !knownIds.has(String(row.id)) && !deletedPostIds.has(String(row.id)));
            const existingAuthorIds = feedPosts.filter(p => !p.mine && p.authorId).map(p => p.authorId);
            const authorIds = [...new Set([
              ...newRows.filter(row => !(me && row.created_by === me.id)).map(row => row.created_by),
              ...existingAuthorIds,
            ].filter(Boolean))];
            let photoById = {};
            let nameById = {};
            // FIX: the profiles query's `error` was never checked
            let photoFetchFailed = false;
            if (authorIds.length) {
              // `name` is fetched here alongside `photo` for the exact same reason: without it, a post
              // only ever showed whatever name its author had at the moment they posted
              const { data: profiles, error: profilesError } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id, photo, name').in('user_id', authorIds);
              if (profilesError) {
                photoFetchFailed = true;
              } else {
                (profiles || []).forEach(p => { photoById[p.user_id] = p.photo; if (p.name) nameById[p.user_id] = p.name; });
              }
            }
            if (!photoFetchFailed) {
              feedPosts.forEach(p => {
                if (!p.mine && p.authorId && authorIds.includes(p.authorId)) {
                  p.photo = photoById[p.authorId] || null;
                  if (nameById[p.authorId]) p.name = nameById[p.authorId];
                }
              });
            }
            newRows.forEach(row => {
              const id = row.id;
              const isMine = !!(me && row.created_by === me.id);
              feedPosts.push({ ...row.data, id: postIdOf(row), mine: isMine, authorId: row.created_by, connected: isMine ? true : !!row.data.connected, photo: isMine ? row.data.photo : (photoFetchFailed ? null : (photoById[row.created_by] || null)), name: isMine ? row.data.name : (photoFetchFailed ? row.data.name : (nameById[row.created_by] || row.data.name)) });
              knownIds.add(id);
            });
            // Catch up on tags made while this device was offline/closed: the realtime handler below
            // only fires for someone who was already connected at the exact moment they were tagged
            if (me && typeof addNotif === 'function') {
              newRows.forEach(row => {
                if (row.created_by === me.id) return;
                const taggedUsers = Array.isArray(row.data && row.data.taggedUsers) ? row.data.taggedUsers : [];
                if (!taggedUsers.some(t => t && String(t.id) === String(me.id))) return;
                const name = row.data.name || 'Someone in your network';
                addNotif({
                  id: 'tag-' + row.id,
                  type: 'tag',
                  source: 'network',
                  icon: 'users',
                  iconBg: 'bg-blue-50',
                  iconClass: 'text-blue-600',
                  name,
                  message: `${name} tagged you in a post`,
                  otherUserId: row.created_by,
                  postId: row.data.id,
                  createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
                  ...(function(){ const pv = taggedPostPreview(row.data); return { body: pv.body, thumb: pv.thumb, thumbType: pv.thumbType }; })(),
                });
              });
            }
            // Safety net: collapse any duplicate ids that slipped in (belt-and-braces alongside the
            // knownIds fix above), keeping the first occurrence of each id
            {
              const seenIds = new Set();
              feedPosts = feedPosts.filter(p => {
                const key = String(p.id);
                if (seenIds.has(key)) return false;
                seenIds.add(key);
                return true;
              });
            }
            feedPosts.sort((a, b) => Number(b.id) - Number(a.id));
            rankFeedPosts();
            feedShowingCachedOnly = false;
            saveFeedCacheSnapshot(me && me.id);
            return newRows.length > 0 || postsWereRemoved;
          } catch (e) { remotePostsLoaded = true; return false; }
        }

        // ---- Feed ranking algorithm ----
        function buildAuthorAffinity(){
          const affinity = {};
          feedPosts.forEach(post => {
            if (!post.authorId || post.mine) return;
            let score = 0;
            if (post.liked) score += 3;
            if (post.saved) score += 2;
            if (post.reposted) score += 2;
            if (post.commentsList && post.commentsList.some(c => c.name === 'You')) score += 4;
            if (score > 0) affinity[post.authorId] = (affinity[post.authorId] || 0) + score;
          });
          return affinity;
        }

        // The feed has NO ranking: order is purely random
        const feedRandomKeys = new Map();
        function resetFeedShuffle(){ feedRandomKeys.clear(); }
        function rankFeedPosts(){
          if (!feedPosts.length) return;
          feedPosts.forEach(post => {
            const k = String(post.id);
            if (!feedRandomKeys.has(k)) feedRandomKeys.set(k, Math.random());
          });
          feedPosts.sort((x, y) => feedRandomKeys.get(String(x.id)) - feedRandomKeys.get(String(y.id)));
        }

        function shuffleArray(arr){
          for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
          }
          return arr;
        }

        const POST_LIKES_TABLE = 'post_likes';
        const POST_REPOSTS_TABLE = 'post_reposts';
        const POST_SAVES_TABLE = 'post_saves';
        const POST_COMMENTS_TABLE = 'post_comments';
        const POST_COMMENT_REACTIONS_TABLE = 'post_comment_reactions';
        let commentTmpSeq = 0;
        const POST_VIEWS_TABLE = 'post_views';
        const POST_SHARES_TABLE = 'post_shares';

        async function getCurrentUserId(){
          const user = await getCachedAuthUser();
          return (user && user.id) || null;
        }

        async function postLikeRemote(id, liked){
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return false;
          try {
            if (liked) {
              const { error } = await sb.from(POST_LIKES_TABLE)
                .upsert({ post_id: String(id), user_id: userId }, { onConflict: 'post_id,user_id' });
              return error ? 'failed' : true;
            }
            const { error } = await sb.from(POST_LIKES_TABLE)
              .delete().eq('post_id', String(id)).eq('user_id', userId);
            return error ? 'failed' : true;
          } catch (e) { return navigator.onLine === false ? 'failed' : false; }
        }

        async function postRepostRemote(id, reposted){
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return false;
          try {
            if (reposted) {
              const { error } = await sb.from(POST_REPOSTS_TABLE)
                .upsert({ post_id: String(id), user_id: userId }, { onConflict: 'post_id,user_id' });
              return !error;
            }
            const { error } = await sb.from(POST_REPOSTS_TABLE)
              .delete().eq('post_id', String(id)).eq('user_id', userId);
            return !error;
          } catch (e) { return false; }
        }

        async function postSaveRemote(id, saved){
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return false;
          try {
            if (saved) {
              const { error } = await sb.from(POST_SAVES_TABLE)
                .upsert({ post_id: String(id), user_id: userId }, { onConflict: 'post_id,user_id' });
              return !error;
            }
            const { error } = await sb.from(POST_SAVES_TABLE)
              .delete().eq('post_id', String(id)).eq('user_id', userId);
            return !error;
          } catch (e) { return false; }
        }

        let feedActivityChannel = null;
        let feedActivitySubscribedForUserId = null;
        async function subscribeToFeedActivity(){
          const sb = getSupabaseClient();
          if (!sb) return;
          const myId = await getCurrentUserId();
          if (!myId) return;
          if (feedActivityChannel && feedActivitySubscribedForUserId === myId) return;
          if (feedActivityChannel) { try { sb.removeChannel(feedActivityChannel); } catch (e) {  } feedActivityChannel = null; }
          feedActivitySubscribedForUserId = myId;
          feedActivityChannel = sb.channel('feed-activity:' + myId)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: POSTS_TABLE }, (payload) => handleRemotePostInsert(payload, myId))
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: POSTS_TABLE }, (payload) => handleRemotePostDelete(payload))
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: POST_COMMENTS_TABLE }, (payload) => handleRemoteCommentInsert(payload, myId))
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: POST_LIKES_TABLE }, (payload) => { applyRemoteReactionCount(payload, myId, 'likes', 1); handleRemoteLikeInsert(payload, myId); })
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: POST_LIKES_TABLE }, (payload) => applyRemoteReactionCount(payload, myId, 'likes', -1))
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: POST_REPOSTS_TABLE }, (payload) => { applyRemoteReactionCount(payload, myId, 'reposts', 1); handleRemoteRepostInsert(payload, myId); })
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: POST_REPOSTS_TABLE }, (payload) => applyRemoteReactionCount(payload, myId, 'reposts', -1))
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: POST_SHARES_TABLE }, (payload) => handleRemoteShareInsert(payload, myId))
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: OPPORTUNITIES_TABLE }, (payload) => handleRemoteOpportunityInsert(payload, myId))
            // Glimpses: show a new (or removed) one in everyone's strip right away
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: GLIMPSES_TABLE }, () => scheduleLiveGlimpseRefresh())
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: GLIMPSES_TABLE }, () => scheduleLiveGlimpseRefresh())
            .subscribe();
        }

        // ---- Live glimpses ----
        let liveGlimpseTimer = null;
        let liveGlimpseBusy = false;
        function scheduleLiveGlimpseRefresh(){
          clearTimeout(liveGlimpseTimer);
          liveGlimpseTimer = setTimeout(refreshGlimpsesLive, 250);
        }
        async function refreshGlimpsesLive(){
          if (liveGlimpseBusy) return;
          if (typeof remoteGlimpsesLoaded !== 'undefined' && !remoteGlimpsesLoaded) return; // first load still running
          liveGlimpseBusy = true;
          try {
            const changed = await loadRemoteGlimpses();
            if (changed && typeof refreshStoryStrip === 'function') refreshStoryStrip();
          } catch (e) {  }
          finally { liveGlimpseBusy = false; }
        }
        let liveGlimpsePollStarted = false;
        function startLiveGlimpsePolling(){
          if (liveGlimpsePollStarted) return;
          liveGlimpsePollStarted = true;
          setInterval(() => { if (!document.hidden) refreshGlimpsesLive(); }, 60000);
          document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshGlimpsesLive(); });
          window.addEventListener('online', () => refreshGlimpsesLive());
          window.addEventListener('focus', () => refreshGlimpsesLive());
        }

        // ---- Feed polling fallback ----
        let feedPollInterval = null;
        function startFeedPolling(){
          if (typeof startLiveGlimpsePolling === 'function') startLiveGlimpsePolling();
          if (feedPollInterval) return;
          feedPollInterval = setInterval(async () => {
            if (document.hidden) return;
            const sb = getSupabaseClient();
            if (!sb) return;
            const changed = await loadRemotePosts().catch(() => false);
            if (!changed) return;
            if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof patchFeedInPlace === 'function') patchFeedInPlace(); // holds back posts still loading their media
            if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
          }, 120000);
        }

        // ---- Realtime feed events (deletes/inserts/comments) ----
        // Likes/unlikes and reposts/un-reposts from anyone (or from my other device) show up in the
        // counts right away. My own action on this device already updated the count, so it is skipped.
        function applyRemoteReactionCount(payload, myId, kind, delta){
          try {
            const row = delta > 0 ? (payload && payload.new) : (payload && payload.old);
            if (!row || !row.post_id) return;
            const post = typeof findPost === 'function' ? findPost(isNaN(Number(row.post_id)) ? row.post_id : Number(row.post_id)) : null;
            if (!post) return;
            const flag = kind === 'likes' ? 'liked' : 'reposted';
            if (row.user_id === myId) {
              const want = delta > 0;
              if (!!post[flag] === want) return; // this device already knows
              post[flag] = want;
            }
            post[kind] = Math.max(0, (post[kind] || 0) + delta);
            const id = post.id;
            if (kind === 'likes') {
              forEachById('like-count-' + id, el => { el.textContent = post.likes.toLocaleString() + ' likes'; });
              forEachById('like-inline-count-' + id, el => { el.textContent = formatCount(post.likes); });
              if (row.user_id === myId) forEachById('like-icon-' + id, el => { el.innerHTML = likeIconHtml(post.liked, likeIconClassOf(el)); });
            } else {
              forEachById('repost-inline-count-' + id, el => { el.textContent = formatCount(post.reposts); });
            }
            if (typeof queueSaveUserState === 'function' && row.user_id === myId) queueSaveUserState();
          } catch (e) {}
        }

        function handleRemotePostDelete(payload){
          const row = payload && payload.old;
          if (!row || row.id === undefined) return;
          const id = row.id;
          if (typeof feedPosts === 'undefined') return;
          const before = feedPosts.length;
          feedPosts = feedPosts.filter(p => String(p.id) !== String(id) && String(p.repostOf) !== String(id));
          if (feedPosts.length === before) return; 
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
          // This can fire while Home/Profile are cached-but-off-screen (the person is on a different
          // tab, or the delete came from another device/tab)
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          if (typeof currentTab !== 'undefined' && currentTab === 0) {
            const el = document.getElementById('post-' + id);
            if (el) el.remove(); else if (typeof renderFeed === 'function') renderFeed();
          }
          if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof profileTab !== 'undefined') {
            if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
          }
        }

        // Thumbnail + caption snippet of a post, used on the "tagged you" notification so the
        // person being tagged can see what it is before tapping through to the post
        function taggedPostPreview(data){
          data = data || {};
          const html = data.mediaHtml || '';
          let thumb = null, thumbType = 'image';
          const poster = html.match(/poster="([^"]+)"/i);
          const img = html.match(/<img alt="Image"[^>]*\ssrc="([^"]+)"/i);
          const vid = html.match(/<video[^>]*\ssrc="([^"]+)"/i);
          if (img) thumb = img[1];
          else if (poster) thumb = poster[1];
          else if (vid) { thumb = vid[1]; thumbType = 'video'; }
          if (thumb && /^(data:|blob:)/i.test(thumb) && thumb.length > 200000) thumb = null;
          let body = String(data.body || '').replace(/\s+/g, ' ').trim();
          if (body.length > 140) body = body.slice(0, 137).trimEnd() + '...';
          return { thumb, thumbType, body: body || null };
        }

        // Fetches one post from the database and adds it to the feed, for when someone taps
        // a "tagged you" notification for a post that isn't loaded on this device.
        async function fetchPostIntoFeedById(id){
          try {
            if (typeof findPost === 'function' && findPost(id)) return true;
            const sb = getSupabaseClient();
            if (!sb) return false;
            const { data: row, error } = await sb.from(POSTS_TABLE).select('*').eq('id', String(id)).maybeSingle();
            if (error || !row || !row.data) return false;
            const me = await getCachedAuthUser();
            const isMine = !!(me && row.created_by === me.id);
            let photo = row.data.photo || null, name = row.data.name;
            if (!isMine && row.created_by) {
              try {
                const { data: prof } = await sb.from(PUBLIC_PROFILES_TABLE).select('*').eq('user_id', row.created_by).maybeSingle();
                if (prof) { photo = prof.photo || null; if (prof.name) name = prof.name; }
              } catch (e) {}
            }
            if (!feedPosts.some(p => String(p.id) === String(row.data.id ?? row.id))) {
              feedPosts.push({ ...row.data, id: postIdOf(row), mine: isMine, authorId: row.created_by, connected: isMine ? true : !!row.data.connected, photo, name });
            }
            return !!(typeof findPost === 'function' && findPost(id));
          } catch (e) { return false; }
        }
        // Opens a shared post link (/p/<id>): lands on the Home feed and scrolls to that post in the list,
        // instead of opening a profile or a standalone post page.
        async function openPostInFeed(id){
          if (id == null) return;
          try { if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind && typeof closeOverlay === 'function') closeOverlay(); } catch (e) {}
          if (typeof switchTab === 'function') switchTab(0);
          let ok = (typeof findPost === 'function' && !!findPost(id));
          if (!ok && typeof loadRemotePosts === 'function') { try { await loadRemotePosts(); } catch (e) {} ok = !!findPost(id); }
          if (!ok) ok = await fetchPostIntoFeedById(id);
          if (!ok) { if (typeof openAppAlertModal === 'function') openAppAlertModal("This post isn't available anymore."); return; }
          // Make sure no filter or search hides the post
          try { feedNewsFilter = 'all'; feedNewsQuery = ''; feedNewsSub = ''; } catch (e) {}
          if (typeof currentTab !== 'undefined' && currentTab === 0) { try { renderFeed(); } catch (e) {} }
          const sel = '#feed-list [id="post-' + String(id).replace(/"/g, '') + '"]';
          let tries = 0;
          const t = setInterval(() => {
            tries++;
            const el = document.querySelector(sel);
            if (el) {
              clearInterval(t);
              try { newsFeedApplyFilters(); } catch (e) {}
              try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
              el.classList.remove('fn-flash'); void el.offsetWidth; el.classList.add('fn-flash');
              setTimeout(() => el.classList.remove('fn-flash'), 2600);
            } else if (tries > 24) {
              clearInterval(t);
              // Not shown in the feed list (e.g. a stranger's video): fall back to opening the post itself
              if (typeof openPostById === 'function') openPostById(id);
            } else if (tries % 6 === 0 && typeof currentTab !== 'undefined' && currentTab === 0) {
              try { renderFeed(); } catch (e) {}
            }
          }, 250);
        }
        // Opens a post by id from anywhere (notification tap, push tap, deep link).
        async function openPostById(id){
          if (id == null) return;
          const fromChat = (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'conversation');
          if (!fromChat && typeof switchTab === 'function') switchTab(0);
          let ok = (typeof findPost === 'function' && !!findPost(id));
          if (!ok && typeof loadRemotePosts === 'function') { try { await loadRemotePosts(); } catch (e) {} ok = !!findPost(id); }
          if (!ok) ok = await fetchPostIntoFeedById(id);
          if (ok) {
            openPostDetail(id, undefined, true);
            // Counts may have changed since the feed loaded (e.g. the like that sent the notification)
            try { loadPostInteractions(); } catch (e) {}
          }
          else if (typeof openAppAlertModal === 'function') openAppAlertModal("This post isn't available anymore.");
        }
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.addEventListener('message', (ev) => {
            const d = ev && ev.data;
            if (d && d.type === 'open-post' && d.postId != null) openPostById(d.postId);
            if (d && d.type === 'open-chat' && d.convoId && typeof openConversation === 'function') { try { closeOverlay(); } catch (e) {} openConversation(d.convoId); }
          });
        }
        (function(){
          try {
            const pid = new URLSearchParams(location.search).get('post');
            if (!pid) return;
            history.replaceState(null, '', location.pathname);
            let tries = 0;
            const t = setInterval(() => {
              tries++;
              if (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) { clearInterval(t); if (window.__linkDone && window.__linkDone.post) return; (window.__linkDone = window.__linkDone || {}).post = true; try { localStorage.removeItem('stitch-pending-link'); } catch (e) {} openPostInFeed(isNaN(Number(pid)) ? pid : Number(pid)); }
              else if (tries > 40) clearInterval(t);
            }, 750);
          } catch (e) {}
        })();

        async function openGlimpseById(id){
          const want = String(id);
          const find = () => {
            for (const s of stories) {
              const items = s.items || [];
              const idx = items.findIndex(it => String(it.id) === want);
              if (idx !== -1) return { s, idx };
            }
            return null;
          };
          let hit = find();
          if (!hit && typeof loadRemoteGlimpses === 'function') { try { await loadRemoteGlimpses(); } catch (e) {} hit = find(); }
          if (!hit) { if (typeof openAppAlertModal === 'function') openAppAlertModal("This glimpse isn't available anymore."); return; }
          if (typeof switchTab === 'function' && !(typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'conversation')) switchTab(0);
          currentStoryId = hit.s.id;
          currentItemIndex = hit.idx;
          openStoryOverlay(hit.s);
        }
        function checkPendingGlimpseLink(){
          let gid = null;
          try { gid = new URLSearchParams(location.search).get('glimpse'); } catch (e) {}
          if (!gid) return;
          history.replaceState(null, '', location.pathname);
          openGlimpseById(gid);
        }

        function handleRemotePostInsert(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.data || row.created_by === myId) return;
          const name = row.data.name || 'Someone in your network';
          const taggedUsers = Array.isArray(row.data.taggedUsers) ? row.data.taggedUsers : [];
          const iAmTagged = taggedUsers.some(t => t && String(t.id) === String(myId));
          if (iAmTagged && typeof addNotif === 'function') {
            addNotif({
              id: 'tag-' + row.id,
              type: 'tag',
              source: 'network',
              icon: 'users',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name,
              message: `${name} tagged you in a post`,
              otherUserId: row.created_by,
              postId: row.data.id,
              body: taggedPostPreview(row.data).body,
              thumb: taggedPostPreview(row.data).thumb,
              thumbType: taggedPostPreview(row.data).thumbType,
            });
          }
          if (typeof isUserInMyNetwork !== 'function' || !isUserInMyNetwork(row.created_by)) return;
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'post-' + row.id,
              type: 'post',
              source: 'network',
              icon: 'camera',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name,
              message: `${name} shared a new post`,
              otherUserId: row.created_by,
              postId: row.data.id,
            });
          }
          if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof feedPosts !== 'undefined' && !feedPosts.some(p => String(p.id) === String(row.data.id))) {
            feedPosts.unshift(Object.assign({}, row.data, { id: postIdOf(row), mine: false, authorId: row.created_by }));
            const feedList = document.getElementById('feed-list');
            if (feedList && typeof patchFeedInPlace === 'function') patchFeedInPlace();
          }
        }

        function handleRemoteCommentInsert(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.post_id || row.user_id === myId) return;
          const post = typeof findPost === 'function' ? findPost(isNaN(Number(row.post_id)) ? row.post_id : Number(row.post_id)) : null;
          if (!post) return;
          const name = row.author_name || 'Someone';
          // Show it live in an open comments list (so a conversation can keep going without
          // reopening)
          try {
            post.commentsList = post.commentsList || [];
            if (!post.commentsList.some(c => c.id != null && String(c.id) === String(row.id))) {
              const nc = { key: String(row.id), id: row.id, parentKey: row.parent_id != null ? String(row.parent_id) : null, name, text: row.text, userId: row.user_id || null, photo: null, createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(), likes: 0, dislikes: 0, myReaction: null };
              post.commentsList.push(nc);
              post.comments = (post.comments || 0) + 1;
              updateCommentCountsInDom(post);
              if (typeof refreshCommentList === 'function') refreshCommentList(post.id);
              const sb = getSupabaseClient();
              if (sb && row.user_id) sb.from(PUBLIC_PROFILES_TABLE).select('photo,name').eq('user_id', row.user_id).maybeSingle().then(({ data }) => {
                if (!data) return;
                if (data.photo) nc.photo = data.photo;
                if (data.name) nc.name = data.name;
                if (typeof refreshCommentList === 'function') refreshCommentList(post.id);
              }).catch(() => {});
            }
          } catch (e) {}
          // Notify the post's owner, and anyone whose comment was just replied to.
          const parent = row.parent_id != null ? (post.commentsList || []).find(c => c.id != null && String(c.id) === String(row.parent_id)) : null;
          const repliedToMe = !!(parent && parent.userId && parent.userId === myId);
          if (!post.mine && !repliedToMe) return;
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'comment-' + row.id,
              type: 'comment',
              source: 'network',
              icon: 'comment',
              iconBg: 'bg-emerald-50',
              iconClass: 'text-emerald-600',
              name,
              message: repliedToMe ? `${name} replied to your comment` : `${name} commented on your post`,
              otherUserId: row.user_id,
              postId: post.id,
            });
          }
        }

        async function lookupProfileName(userId){
          const sb = getSupabaseClient();
          if (!sb || !userId) return 'Someone';
          try {
            const { data } = await sb.from(PUBLIC_PROFILES_TABLE).select('name,username').eq('user_id', userId).maybeSingle();
            return (data && (data.name || data.username)) || 'Someone';
          } catch (e) { return 'Someone'; }
        }

        async function handleRemoteLikeInsert(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.post_id || row.user_id === myId) return;
          const post = typeof findPost === 'function' ? findPost(isNaN(Number(row.post_id)) ? row.post_id : Number(row.post_id)) : null;
          if (!post || !post.mine) return; 
          const name = await lookupProfileName(row.user_id);
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'like-' + row.post_id + '-' + row.user_id,
              type: 'like',
              source: 'network',
              icon: 'like',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name,
              message: `${name} liked your post`,
              otherUserId: row.user_id,
              postId: post.id,
            });
          }
        }

        async function handleRemoteRepostInsert(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.post_id || row.user_id === myId) return;
          const post = typeof findPost === 'function' ? findPost(isNaN(Number(row.post_id)) ? row.post_id : Number(row.post_id)) : null;
          if (!post || !post.mine) return; 
          const name = await lookupProfileName(row.user_id);
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'repost-' + row.post_id + '-' + row.user_id,
              type: 'repost',
              source: 'network',
              icon: 'repost',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name,
              message: `${name} reposted your post`,
              otherUserId: row.user_id,
              postId: post.id,
            });
          }
        }

        async function handleRemoteShareInsert(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.post_id || row.user_id === myId) return;
          const post = typeof findPost === 'function' ? findPost(isNaN(Number(row.post_id)) ? row.post_id : Number(row.post_id)) : null;
          if (!post) return;
          post.shares = (post.shares || 0) + 1;
          if (typeof bumpShareCountDisplay === 'function') bumpShareCountDisplay(post.id);
          if (!post.mine) return; 
          const name = await lookupProfileName(row.user_id);
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'share-' + row.post_id + '-' + row.user_id + '-' + row.id,
              type: 'share',
              source: 'network',
              icon: 'send',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name,
              message: `${name} shared your post`,
              otherUserId: row.user_id,
              postId: post.id,
            });
          }
        }

        function handleRemoteOpportunityInsert(payload, myId){
          const row = payload && payload.new;
          if (!row || !row.data || row.created_by === myId) return;
          const title = row.data.title || 'A new opportunity';
          if (typeof addNotif === 'function') {
            addNotif({
              id: 'opportunity-' + row.id,
              type: 'opportunity',
              source: 'app',
              icon: 'briefcase',
              iconBg: 'bg-blue-50',
              iconClass: 'text-blue-600',
              name: 'Opportunities',
              message: `New opportunity posted: "${title}"`,
              jobId: row.id,
            });
          }
        }

        // Saves a comment (or a reply, when `rootComment` is given) and resolves to the new row's
        // id
        async function postCommentRemote(id, text, rootComment){
          const sb = getSupabaseClient();
          if (!sb) return null;
          try {
            const { data: userRes } = await sb.auth.getUser();
            const user = userRes && userRes.user;
            const authorName = (typeof profileData !== 'undefined' && profileData.name) ? profileData.name : 'Someone';
            const row = {
              post_id: String(id),
              user_id: user ? user.id : null,
              author_name: authorName,
              text,
            };
            if (rootComment) {
              if (rootComment.id == null && rootComment._idPromise) { try { await rootComment._idPromise; } catch (e) {} }
              if (rootComment.id == null) return null;
              row.parent_id = rootComment.id;
            }
            const { data, error } = await sb.from(POST_COMMENTS_TABLE).insert(row).select('id').single();
            if (error) return null;
            return data ? data.id : null;
          } catch (e) { return null; }
        }

        // Saves your like / dislike on a comment (kind = 'like' | 'dislike' | null to clear)
        function commentReactionRemote(c, kind){
          c._reactChain = (c._reactChain || Promise.resolve()).then(async () => {
            const sb = getSupabaseClient();
            const userId = await getCurrentUserId();
            if (!sb || !userId) return;
            try {
              if (c._idPromise) await c._idPromise;
              if (c.id == null) return;
              if (!kind) {
                await sb.from(POST_COMMENT_REACTIONS_TABLE).delete().eq('comment_id', c.id).eq('user_id', userId);
              } else {
                await sb.from(POST_COMMENT_REACTIONS_TABLE).upsert({ comment_id: c.id, user_id: userId, reaction: kind }, { onConflict: 'comment_id,user_id' });
              }
            } catch (e) {}
          });
          Object.defineProperty(c, '_reactChain', { enumerable: false, writable: true, value: c._reactChain });
        }

        async function postShareRemote(id){
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return false;
          try {
            const { error } = await sb.from(POST_SHARES_TABLE).insert({
              post_id: String(id),
              user_id: userId,
            });
            return !error;
          } catch (e) { return false; }
        }

        const viewedThisSession = new Set();
        async function postViewRemote(id){
          const post = findPost(id);
          if (post && post.mine) return false;
          const key = String(id);
          if (viewedThisSession.has(key)) return false;
          viewedThisSession.add(key);
          const sb = getSupabaseClient();
          const userId = await getCurrentUserId();
          if (!sb || !userId) return false;
          try {
            const { error } = await sb.from(POST_VIEWS_TABLE)
              .upsert({ post_id: key, user_id: userId }, { onConflict: 'post_id,user_id', ignoreDuplicates: true });
            return !error;
          } catch (e) { return false; }
        }

        // Only the total for each post, never who viewed it. If the totals can't be read, the numbers already on screen are kept.
        async function loadPostViewCounts(sb, ids){
          try {
            const { data, error } = await sb.rpc('post_view_counts', { p_ids: ids });
            if (!error && data) return { data };
          } catch (e) {}
          return { data: null };
        }

        // Live numbers of every post as last read from the server. The account's saved copy of the feed is older than
        // these, so when that copy is loaded again (coming back to the app, changing account) they are written over it.
        let livePostCounts = new Map(), livePostCountsFor = null, livePostCountsTimer = null;
        const myReactionAt = new Map();   // post id -> when I last tapped like or repost: an answer asked for before that is too old for it
        function rememberLivePostCounts(uid){
          livePostCountsFor = uid;
          feedPosts.forEach(p => livePostCounts.set(String(p.id), { likes: p.likes, reposts: p.reposts, comments: p.comments, commentsList: p.commentsList, views: p.views, shares: p.shares, liked: p.liked, reposted: p.reposted, saved: p.saved }));
        }
        function keepLivePostCounts(){
          try {
            const uid = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null, same = !!uid && uid === livePostCountsFor;
            feedPosts.forEach(p => {
              const n = livePostCounts.get(String(p.id)); if (!n) return;
              ['likes', 'reposts', 'comments', 'commentsList', 'views', 'shares'].forEach(k => { if (n[k] !== undefined) p[k] = n[k]; });
              if (same) { p.liked = n.liked; p.reposted = n.reposted; p.saved = n.saved; }   // these three belong to one person only
            });
            clearTimeout(livePostCountsTimer);
            livePostCountsTimer = setTimeout(() => { loadPostInteractions(); }, 250);
          } catch (e) {}
        }

        async function loadPostInteractions(){
          const sb = getSupabaseClient();
          if (!sb || !feedPosts.length) return;
          const ids = feedPosts.map(p => String(p.id));
          try {
            const myId = await getCurrentUserId();
            const askedAt = Date.now();
            const tappedSince = pid => (myReactionAt.get(pid) || 0) > askedAt - 1500;
            // Likes are shown the moment they arrive, without waiting for comments and views
            const likesAsked = sb.from(POST_LIKES_TABLE).select('post_id,user_id').in('post_id', ids).then(r => {
              if (r.error || !r.data) return r;
              const by = {}; r.data.forEach(x => { (by[x.post_id] = by[x.post_id] || []).push(x.user_id); });
              feedPosts.forEach(p => { const pid = String(p.id); if (tappedSince(pid) || ids.indexOf(pid) < 0) return; const u = by[pid] || []; p.likes = u.length; p.liked = !!(myId && u.includes(myId)); });
              syncPostCountsToDom();
              return r;
            });
            const [likesRes, repostsRes, savesRes, commentsRes, viewsRes, sharesRes] = await Promise.all([
              likesAsked,
              sb.from(POST_REPOSTS_TABLE).select('post_id,user_id').in('post_id', ids),
              myId
                ? sb.from(POST_SAVES_TABLE).select('post_id').in('post_id', ids).eq('user_id', myId)
                : Promise.resolve({ data: [] }),
              sb.from(POST_COMMENTS_TABLE).select('id,post_id,parent_id,user_id,author_name,text,created_at').in('post_id', ids).order('created_at', { ascending: true }),
              loadPostViewCounts(sb, ids),
              sb.from(POST_SHARES_TABLE).select('post_id').in('post_id', ids),
            ]);

            // If the reply columns aren't in the database yet, fall back to plain comments so nothing
            // breaks
            let commentsFailed = false;
            if (commentsRes.error) {
              const plain = await sb.from(POST_COMMENTS_TABLE).select('id,post_id,user_id,author_name,text,created_at').in('post_id', ids).order('created_at', { ascending: true });
              commentsRes.data = plain.data || []; commentsFailed = !!plain.error || !plain.data;
            }
            // Likes / dislikes on those comments (also optional until the migration is run).
            const reactionsByComment = {};
            try {
              const cids = (commentsRes.data || []).map(r => r.id).filter(v => v != null);
              for (let i = 0; i < cids.length; i += 150) {
                const { data: rx } = await sb.from(POST_COMMENT_REACTIONS_TABLE).select('comment_id,user_id,reaction').in('comment_id', cids.slice(i, i + 150));
                (rx || []).forEach(x => { (reactionsByComment[String(x.comment_id)] = reactionsByComment[String(x.comment_id)] || []).push(x); });
              }
            } catch (e) {}

            const commenterIds = [...new Set((commentsRes.data || []).map(r => r.user_id).filter(Boolean))];
            let commentPhotoById = {};
            let commentNameById = {};
            if (commenterIds.length) {
              const { data: commenterProfiles } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id, photo, name').in('user_id', commenterIds);
              (commenterProfiles || []).forEach(p => { commentPhotoById[p.user_id] = p.photo; if (p.name) commentNameById[p.user_id] = p.name; });
            }

            const likesByPost = {}, repostsByPost = {}, commentsByPost = {}, viewsByPost = {}, sharesByPost = {};
            const savedSet = new Set();
            (likesRes.data || []).forEach(r => { (likesByPost[r.post_id] = likesByPost[r.post_id] || []).push(r.user_id); });
            (repostsRes.data || []).forEach(r => { (repostsByPost[r.post_id] = repostsByPost[r.post_id] || []).push(r.user_id); });
            (savesRes.data || []).forEach(r => savedSet.add(r.post_id));
            (commentsRes.data || []).forEach(r => {
              const rx = reactionsByComment[String(r.id)] || [];
              const mine = myId ? rx.find(x => x.user_id === myId) : null;
              (commentsByPost[r.post_id] = commentsByPost[r.post_id] || []).push({
                key: String(r.id), id: r.id, parentKey: r.parent_id != null ? String(r.parent_id) : null,
                name: (r.user_id && commentNameById[r.user_id]) || r.author_name || 'Someone', text: r.text, userId: r.user_id || null,
                photo: (r.user_id && commentPhotoById[r.user_id]) || null,
                createdAt: r.created_at ? new Date(r.created_at).getTime() : 0,
                likes: rx.filter(x => x.reaction === 'like').length, dislikes: rx.filter(x => x.reaction === 'dislike').length,
                myReaction: mine ? mine.reaction : null,
              });
            });
            (viewsRes.data || []).forEach(r => { viewsByPost[r.post_id] = Number(r.views) || 0; });
            (sharesRes.data || []).forEach(r => { sharesByPost[r.post_id] = (sharesByPost[r.post_id] || 0) + 1; });

            feedPosts.forEach(post => {
              const pid = String(post.id);
              const likeUsers = likesByPost[pid] || [];
              const repostUsers = repostsByPost[pid] || [];
              const remoteComments = commentsByPost[pid] || [];
              // An answer that failed changes nothing: it must never turn a real number into 0
              if (ids.indexOf(pid) < 0) return;
              if (likesRes.data && !tappedSince(pid)) { post.likes = likeUsers.length; post.liked = !!(myId && likeUsers.includes(myId)); }
              if (repostsRes.data && !tappedSince(pid)) { post.reposts = repostUsers.length; post.reposted = !!(myId && repostUsers.includes(myId)); }
              if (savesRes.data) post.saved = savedSet.has(pid);
              if (!commentsFailed) {
                // A comment written while this answer was on its way is not in it yet: keep it
                (post.commentsList || []).forEach(c => {
                  if ((c.createdAt || 0) < askedAt - 3000) return;
                  if (remoteComments.some(x => (c.id != null && String(x.id) === String(c.id)) || (c.id == null && x.text === c.text && x.userId === c.userId))) return;
                  remoteComments.push(c);
                });
                post.commentsList = remoteComments; post.comments = remoteComments.length;
              }
              if (viewsRes.data) post.views = viewsByPost[pid] || 0;
              if (sharesRes.data) post.shares = sharesByPost[pid] || 0;
            });
            rememberLivePostCounts(myId);
            rankFeedPosts();
            syncPostCountsToDom();
          } catch (e) {  }
        }

        // The feed list is only rebuilt when the set of stories changes, so fresh like / comment /
        // repost / view numbers are written into the rows, story pages and post pages already on screen.
        function syncPostCountsToDom(){
          try {
            feedPosts.forEach(post => {
              const id = post.id;
              forEachById('like-inline-count-' + id, el => { el.textContent = formatCount(post.likes || 0); });
              forEachById('like-count-' + id, el => { el.textContent = (post.likes || 0).toLocaleString() + ' likes'; });
              forEachById('comment-inline-count-' + id, el => { el.textContent = formatCount(post.comments || 0); });
              forEachById('repost-inline-count-' + id, el => { el.textContent = formatCount(post.reposts || 0); });
              forEachById('view-inline-count-' + id, el => { el.textContent = formatCount(post.views || 0); });
              forEachById('like-icon-' + id, el => { el.innerHTML = likeIconHtml(post.liked, likeIconClassOf(el)); });
              forEachById('like-btn-' + id, el => { el.classList.toggle('post-liked', !!post.liked); });
              refreshStoryComments(post);
            });
          } catch (e) {}
        }

        // ---- "Still posting" placeholder (shown until upload is fully done) ----
        function uploadingMediaSkeletonHtml(count){
          const tile = `<div class="skel-shimmer w-full h-full"></div>`;
          const gap = 'gap:2px;';
          if (count <= 1) {
            return `<div class="skel-shimmer w-full" style="aspect-ratio:4/5;"></div>`;
          }
          if (count === 2) {
            return `<div class="grid" style="grid-template-columns:1fr 1fr;aspect-ratio:4/3;${gap}">${tile}${tile}</div>`;
          }
          if (count === 3) {
            return `<div class="grid" style="grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;aspect-ratio:4/3;${gap}"><div class="skel-shimmer w-full h-full" style="grid-row:1 / 3;"></div>${tile}${tile}</div>`;
          }
          return `<div class="grid" style="grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr 1fr;aspect-ratio:4/3;${gap}"><div class="skel-shimmer w-full h-full" style="grid-row:1 / 4;"></div>${tile}${tile}${tile}</div>`;
        }
        function uploadingPostMediaHtml(count){
          return `
            <div class="relative">
              ${uploadingMediaSkeletonHtml(count)}
              <div class="absolute inset-x-0 bottom-2 flex items-center justify-center pointer-events-none">
                <div class="flex items-center gap-1.5 px-3 py-1 rounded-full text-white text-[11px] font-medium" style="background:rgba(0,0,0,0.55);">
                  <span class="inline-block rounded-full border-2 border-white/40 border-t-white animate-spin" style="width:11px;height:11px;"></span>
                  Posting…
                </div>
              </div>
            </div>`;
        }

        const PostsAPI = {
          list(){
            return mockRequest(() => feedPosts);
          },
          get(id){
            return mockRequest(() => feedPosts.find(p => p.id === id) || null);
          },
          create(data){
            const { mediaFile, mediaType, mediaFiles, mediaTypes, ...rest } = data;
            const files = mediaFiles && mediaFiles.length ? mediaFiles : (mediaFile ? [mediaFile] : []);
            const types = mediaTypes && mediaTypes.length ? mediaTypes : (mediaType ? [mediaType] : []);
            const willUpload = files.length > 0;
            // A post with media stays in an explicit "uploading" state
            delete rest.mediaHtml;
            const post = {
              id: Date.now(),
              avatarIcon: 'user', avatarBg: 'bg-blue-100', name: profileData.name, meta: 'now',
              connected: true, verified: false, mine: true,
              body: '', mediaHtml: null,
              likes: 0, liked: false, reposts: 0, reposted: false, shares: 0, comments: 0, commentsList: [], saved: false, views: 0,
              ...rest,
              uploading: willUpload,
              uploadCount: files.length,
            };
            feedPosts.unshift(post);
            queueSaveUserState();
            const background = (async () => {
              if (files.length) {
                // Video cover images upload at the same time as the media, not after it
                const [uploads, posterUploads] = await Promise.all([
                  Promise.all(files.map((f, i) => uploadPostMediaToStorage(f, post.id + '-' + i))),
                  Promise.all(files.map(async (f, i) => {
                    if ((types[i] || 'image') !== 'video') return null;
                    const posterFile = await generateVideoPosterFile(f, i);
                    if (!posterFile) return null;
                    return uploadPostMediaToStorage(posterFile, post.id + '-' + i + '-poster');
                  })),
                ]);
                const okItems = uploads
                  .map((u, i) => u ? { url: u.url, type: types[i] || 'image', path: u.path, posterUrl: posterUploads[i] ? posterUploads[i].url : undefined, posterPath: posterUploads[i] ? posterUploads[i].path : undefined } : null)
                  .filter(Boolean);
                if (okItems.length) {
                  post.mediaPaths = okItems.flatMap(it => it.posterPath ? [it.path, it.posterPath] : [it.path]);
                  post.mediaPath = post.mediaPaths[0];
                  post.mediaHtml = postMediaHtmlFromUploaded(okItems);
                }
                post.uploading = false;
                // feedPosts may have been replaced by a reloaded copy while the upload ran
                const liveCopy = feedPosts.find(p => String(p.id) === String(post.id));
                if (liveCopy && liveCopy !== post) {
                  liveCopy.mediaPaths = post.mediaPaths; liveCopy.mediaPath = post.mediaPath;
                  liveCopy.mediaHtml = post.mediaHtml; liveCopy.uploading = false;
                }
                queueSaveUserState();
                refreshFeedPostCard(post.id);
                if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
              }
              // postInsertRemote used to be fire-and-forget here: if the insert failed silently (flaky
              // network, an RLS hiccup), submitPost() still reported success and the post stuck around
              const inserted = await postInsertRemote(post);
              if (!inserted) {
                feedPosts = feedPosts.filter(p => p.id !== post.id);
                queueSaveUserState();
                refreshFeedPostCard(post.id);
                if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
                if (typeof openAppAlertModal === 'function') openAppAlertModal('Your post could not be saved and was removed. Please check your connection and try again.');
              }
            })();
            background.catch(err => console.warn('Post background sync failed:', err));
            // Exposed so callers (submitPost's postSubmitInFlight guard) can wait for the real
            // upload+insert to finish before letting the person submit again
            post._pending = background;
            return Promise.resolve(post);
          },
          remove(id){
            return mockRequest(() => {
              const removed = feedPosts.find(p => p.id === id);
              const removedIndex = feedPosts.indexOf(removed);
              feedPosts = feedPosts.filter(p => p.id !== id);
              deletedPostIds.add(String(id));
              queueSaveUserState();
              postDeleteRemote(id).then(ok => {
                if (ok) {
                  deletedPostIds.delete(String(id));
                  queueSaveUserState();
                  // Only clear the media out of storage once the row itself is confirmed gone
                  if (removed && removed.mine && removed.mediaPaths && removed.mediaPaths.length) deletePostMediaListFromStorage(removed.mediaPaths);
                  else if (removed && removed.mine && removed.mediaPath) deletePostMediaFromStorage(removed.mediaPath);
                  return;
                }
                // The delete never actually reached the server (RLS rejection, dropped connection, etc)
                deletedPostIds.delete(String(id));
                if (removed && !feedPosts.some(p => p.id === id)) {
                  const insertAt = Math.min(removedIndex, feedPosts.length);
                  feedPosts.splice(insertAt < 0 ? feedPosts.length : insertAt, 0, removed);
                }
                queueSaveUserState();
                if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
                if (typeof refreshFeedPostCard === 'function') refreshFeedPostCard(id);
                if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
                if (typeof openAppAlertModal === 'function') openAppAlertModal("Your post couldn't be deleted. Please check your connection and try again.");
              });
              return { id };
            });
          },
          removeByAuthor(name){
            return mockRequest(() => {
              feedPosts = feedPosts.filter(p => p.name !== name);
              queueSaveUserState();
              return { name };
            });
          },
          toggleLike(id){
            return mockRequest(() => {
              const post = feedPosts.find(p => p.id === id);
              if (!post) return null;
              post.liked = !post.liked;
              post.likes += post.liked ? 1 : -1;
              myReactionAt.set(String(id), Date.now());
              { const n = livePostCounts.get(String(id)); if (n) { n.liked = post.liked; n.likes = post.likes; } }
              queueSaveUserState();
              const likedNow = post.liked;
              postLikeRemote(id, likedNow).then(ok => {
                // Only undo when the server really refused it; signed-out or offline taps stay as they are
                if (ok !== 'failed' || post.liked !== likedNow || window.__likeRevertBusy) return;
                window.__likeRevertBusy = true;
                try { toggleLike(id); } finally { setTimeout(() => { window.__likeRevertBusy = false; }, 800); }
                try { if (typeof pushInAppNotification === 'function') pushInAppNotification('Like not saved', 'Check your connection and try again.'); } catch (e) {}
              }).catch(() => {});
              return post;
            });
          },
          toggleRepost(id){
            return mockRequest(() => {
              const post = feedPosts.find(p => p.id === id);
              if (!post) return null;
              post.reposted = !post.reposted;
              post.reposts += post.reposted ? 1 : -1;
              myReactionAt.set(String(id), Date.now());
              { const n = livePostCounts.get(String(id)); if (n) { n.reposted = post.reposted; n.reposts = post.reposts; } }
              queueSaveUserState();
              postRepostRemote(id, post.reposted); 

              if (post.reposted) {
                // Reposting only marks the post as reposted (it shows in your Reposts tab). No
                // copy is made, so nothing is added to the feed or to your posts.
              } else if (post.myRepostId) {
                feedPosts = feedPosts.filter(p => p.id !== post.myRepostId);
                postDeleteRemote(post.myRepostId);
                post.myRepostId = null;
                queueSaveUserState();
              }

              return post;
            });
          },
          toggleSave(id){
            return mockRequest(() => {
              const post = feedPosts.find(p => p.id === id);
              if (!post) return null;
              post.saved = !post.saved;
              { const n = livePostCounts.get(String(id)); if (n) n.saved = post.saved; }
              queueSaveUserState();
              postSaveRemote(id, post.saved); 
              return post;
            });
          },
          addComment(id, text, replyTo){
            return mockRequest(() => {
              const post = feedPosts.find(p => p.id === id);
              if (!post) return null;
              normalizeComments(post);
              const root = replyTo ? post.commentsList.find(x => x.key === replyTo.rootKey) : null;
              const c = {
                key: 'tmp-' + (++commentTmpSeq), id: null, parentKey: root ? root.key : null,
                name: 'You', text: (replyTo && replyTo.mention && replyTo.name) ? '@' + replyTo.name + ' ' + text : text,
                userId: (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null,
                photo: (typeof profileData !== 'undefined' ? profileData.photo : null) || null,
                createdAt: Date.now(), likes: 0, dislikes: 0, myReaction: null,
              };
              post.commentsList.push(c);
              post.comments++;
              queueSaveUserState();
              const idPromise = postCommentRemote(id, c.text, root).then(newId => { if (newId != null) c.id = newId; return newId; });
              Object.defineProperty(c, '_idPromise', { enumerable: false, writable: true, value: idPromise });
              return post;
            });
          },
          share(id){
            return mockRequest(() => {
              const post = feedPosts.find(p => p.id === id);
              if (!post) return null;
              post.shares = (post.shares || 0) + 1;
              { const n = livePostCounts.get(String(id)); if (n) n.shares = post.shares; }
              queueSaveUserState();
              postShareRemote(id); 
              return post;
            });
          },
        };

        // Marks a glimpse as "Couldn't post" (kept in My glimpse with a Retry button).
        function markGlimpseFailed(id, reason){
          glimpsesUploadingNow.delete(id);
          const cur = myGlimpses.find(g => g.id === id);
          if (!cur) return;
          cur.uploading = false;
          delete cur.uploadPct;
          cur.failed = true;
          cur.failReason = reason || 'upload failed';
          queueSaveUserState();
          refreshMyGlimpses();
          refreshStoryStrip();
        }

        // Uploads the media (+ video poster), then saves the row so other people can see it
        async function runGlimpseUpload(id, mediaFile){
          const get = () => myGlimpses.find(g => g.id === id);
          let g = get();
          if (!g) return;
          glimpsesUploadingNow.add(id);
          g.uploading = true;
          g.uploadPct = 0;
          g.failed = false;
          delete g.failReason;
          refreshMyGlimpses();
          refreshStoryStrip();
          const onProgress = (pct) => { const cur = get(); if (cur) { cur.uploadPct = pct; updateGlimpseUploadLabel(cur); } };
          try {
            const posterPrep = (g.mediaType === 'video' && typeof generateVideoPosterFile === 'function')
              ? generateVideoPosterFile(mediaFile, id).then(posterFile => posterFile ? uploadPostMediaToStorage(posterFile, id + '-poster') : null).catch(() => null)
              : Promise.resolve(null);
            const [uploaded, uploadedPoster] = await Promise.all([uploadPostMediaToStorage(mediaFile, id, onProgress), posterPrep]);
            g = get();
            if (!g) { // deleted while uploading
              glimpsesUploadingNow.delete(id);
              if (uploaded && uploaded.path) deletePostMediaFromStorage(uploaded.path);
              glimpseOutboxDelete(id);
              return;
            }
            if (!uploaded) { markGlimpseFailed(id, lastMediaUploadError || 'upload failed'); return; }
            g.mediaUrl = uploaded.url;
            g.mediaPath = uploaded.path;
            if (uploadedPoster) g.posterUrl = uploadedPoster.url;
            g.uploadPct = 100;
            updateGlimpseUploadLabel(g);
            queueSaveUserState();
            const inserted = await glimpseInsertRemote(g);
            if (!inserted) { markGlimpseFailed(id, lastGlimpseError || "save failed"); return; }
            glimpsesUploadingNow.delete(id);
            g = get();
            if (g) { g.uploading = false; delete g.uploadPct; delete g.failed; delete g.failReason; }
            glimpseOutboxDelete(id);
            queueSaveUserState();
            // If the glimpse viewer is open, drop its "Uploading..." badge now that it's posted.
            try { const vb = document.getElementById('glimpse-upload-viewer-' + id); if (vb && vb.parentElement) vb.parentElement.remove(); } catch (e) {}
            refreshMyGlimpses();
            refreshStoryStrip();
          } catch (err) {
            console.warn('Glimpse background sync failed:', err);
            markGlimpseFailed(id, (err && err.message) || 'network error');
          }
        }

        // Retry button on a glimpse that couldn't be posted.
        async function retryMyGlimpse(id){
          const g = myGlimpses.find(x => x.id === id);
          if (!g || glimpsesUploadingNow.has(id)) return;
          if (typeof blockedWhileShowingCachedFeed === 'function' && blockedWhileShowingCachedFeed()) return;
          const isMedia = g.mediaType === 'image' || g.mediaType === 'video';
          const hasRealUrl = !!g.mediaUrl && g.mediaUrl.indexOf('blob:') !== 0;
          if (!isMedia || hasRealUrl) {
            // Nothing to upload again -- only the row that makes it visible to others is missing.
            glimpsesUploadingNow.add(id);
            g.failed = false; delete g.failReason;
            g.uploading = true; g.uploadPct = 100;
            refreshMyGlimpses(); refreshStoryStrip();
            const ok = await glimpseInsertRemote(g);
            if (!ok) { markGlimpseFailed(id, lastGlimpseError || 'save failed'); return; }
            glimpsesUploadingNow.delete(id);
            const cur = myGlimpses.find(x => x.id === id);
            if (cur) { cur.uploading = false; delete cur.uploadPct; }
            glimpseOutboxDelete(id);
            queueSaveUserState(); refreshMyGlimpses(); refreshStoryStrip();
            return;
          }
          const file = await glimpseOutboxGet(id);
          if (!file) {
            myGlimpses = myGlimpses.filter(x => x.id !== id);
            queueSaveUserState(); refreshMyGlimpses(); refreshStoryStrip();
            glimpseDeleteRemote(id);
            if (typeof openAppAlertModal === 'function') openAppAlertModal("The original photo/video for this glimpse is no longer on this device, so it can't be retried. Please post it again.");
            return;
          }
          runGlimpseUpload(id, file);
        }

        const GlimpsesAPI = {
          list(){
            return mockRequest(() => {
              purgeExpiredGlimpses();
              return myGlimpses;
            });
          },
          create(data){
            const { mediaFile, ...rest } = data;
            const now = new Date();
            const timeLabel = 'Today, ' + now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
            const glimpse = { id: Date.now(), createdAt: Date.now(), timeLabel, type: 'text', viewers: [], ...rest };
            myGlimpses.unshift(glimpse);
            queueSaveUserState();
            // rest.mediaUrl (when present) is only the local blob: preview created for the composer
            if (mediaFile && mediaFile.size > 50 * 1024 * 1024) {
              myGlimpses = myGlimpses.filter(g => g.id !== glimpse.id);
              queueSaveUserState();
              setTimeout(() => {
                refreshMyGlimpses(); refreshStoryStrip();
                if (typeof openAppAlertModal === 'function') openAppAlertModal(`That file is ${(mediaFile.size / 1048576).toFixed(0)} MB. Glimpses can be up to 50 MB - please trim it or pick a shorter one.`);
              }, 0);
              return mockRequest(() => glimpse);
            }
            if (mediaFile) {
              // Keep the original file on this device until the glimpse is really posted, so a
              // failed/interrupted upload can be retried later (even after signing out and in)
              glimpseOutboxPut(glimpse.id, mediaFile).catch(() => {});
              runGlimpseUpload(glimpse.id, mediaFile);
            } else {
              glimpsesUploadingNow.add(glimpse.id);
              glimpseInsertRemote(glimpse).then(inserted => {
                glimpsesUploadingNow.delete(glimpse.id);
                if (!inserted) markGlimpseFailed(glimpse.id, lastGlimpseError || "save failed");
              });
            }
            return mockRequest(() => glimpse);
          },
          remove(id){
            return mockRequest(() => {
              const removed = myGlimpses.find(g => g.id === id);
              myGlimpses = myGlimpses.filter(g => g.id !== id);
              queueSaveUserState();
              if (removed && removed.mediaPath) deletePostMediaFromStorage(removed.mediaPath);
              glimpsesBeingDeleted.add(String(id));
              glimpseOutboxDelete(id);
              glimpseDeleteRemote(id).finally(() => setTimeout(() => glimpsesBeingDeleted.delete(String(id)), 30000));
              return { id };
            });
          },
        };

        setInterval(() => {
          if (purgeExpiredGlimpses()) refreshMyGlimpses();
        }, 60 * 1000);

        let blockedAccounts = [];

        // ---- Blocking, both directions ----
        // blockedByMeIds: people I blocked. blockedMeIds: people who blocked me. Either way the pair is
        // cut off: no messages, no glimpses, no profile photo, no last seen / online. The list lives in the
        // user_blocks table (see supabase-blocking.sql); the checks here keep the app in step with it.
        let blockedByMeIds = new Set();
        let blockedMeIds = new Set();
        let userBlocksPromise = null;
        let userBlocksChannel = null;
        function isBlockedWith(userId){
          if (!userId) return false;
          const id = String(userId);
          return blockedByMeIds.has(id) || blockedMeIds.has(id);
        }
        function loadUserBlocks(force){
          if (userBlocksPromise && !force) return userBlocksPromise;
          userBlocksPromise = (async () => {
            try {
              const sb = getSupabaseClient();
              const myId = sb ? await getCurrentUserId() : null;
              const mine = new Set(), theirs = new Set();
              // Blocks saved on this account (they carry the person's id) count even before the server answers
              blockedAccounts.forEach(b => { if (b && b.userId) mine.add(String(b.userId)); });
              if (sb && myId) {
                const { data, error } = await sb.from('user_blocks').select('blocker_id,blocked_id').or(`blocker_id.eq.${myId},blocked_id.eq.${myId}`);
                if (error) console.warn('Could not load blocks (run supabase-blocking.sql):', error.message || error);
                (data || []).forEach(r => {
                  if (String(r.blocker_id) === String(myId)) mine.add(String(r.blocked_id));
                  else theirs.add(String(r.blocker_id));
                });
                if (!userBlocksChannel) {
                  userBlocksChannel = sb.channel('user-blocks:' + myId)
                    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_blocks' }, () => { loadUserBlocks(true); })
                    .subscribe();
                }
              }
              blockedByMeIds = mine; blockedMeIds = theirs;
              applyBlocksToUI();
            } catch (e) { console.warn('loadUserBlocks failed', e); }
          })();
          return userBlocksPromise;
        }
        // Clears photos and last-seen for blocked people already on screen, and drops their glimpses
        function applyBlocksToUI(){
          try {
            if (typeof convoMeta !== 'undefined') {
              Object.keys(convoMeta).forEach(id => {
                const m = convoMeta[id];
                if (m && m.otherUserId && isBlockedWith(m.otherUserId)) { m.photo = null; m.lastActive = null; }
              });
              if (typeof activeConvoId !== 'undefined' && activeConvoId && typeof refreshConvoStatusLine === 'function') refreshConvoStatusLine(activeConvoId);
            }
            if (typeof stories !== 'undefined' && Array.isArray(stories)) {
              const before = stories.length;
              stories = stories.filter(s => s.mine || !isBlockedWith(s.otherUserId || s.id));
              if (stories.length !== before && typeof refreshStoryStrip === 'function') refreshStoryStrip();
            }
            if (typeof scheduleLiveGlimpseRefresh === 'function') scheduleLiveGlimpseRefresh();
          } catch (e) {}
        }

        const NetworkAPI = {
          listBlocked(){
            return mockRequest(() => blockedAccounts);
          },
          block(name, icon, avatarBg, photo, userId){
            return mockRequest(() => {
              const existing = blockedAccounts.find(b => b.name === name);
              if (!existing) {
                blockedAccounts.push({ name, icon: icon || 'user', avatarBg: avatarBg || 'bg-gray-200', photo: photo || null, userId: userId || null });
              } else if (userId && !existing.userId) {
                existing.userId = userId;
              }
              if (userId) {
                blockedByMeIds.add(String(userId));
                getCurrentUserId().then(myId => {
                  const sb = getSupabaseClient();
                  if (sb && myId) sb.from('user_blocks').upsert({ blocker_id: myId, blocked_id: userId }, { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true }).then(({ error }) => { if (error) console.warn('Saving block failed (run supabase-blocking.sql):', error.message); });
                }).catch(() => {});
                applyBlocksToUI();
              }
              queueSaveUserState();
              return blockedAccounts;
            });
          },
          unblock(name){
            return mockRequest(() => {
              const entry = blockedAccounts.find(b => b.name === name);
              blockedAccounts = blockedAccounts.filter(b => b.name !== name);
              if (entry && entry.userId) {
                blockedByMeIds.delete(String(entry.userId));
                getCurrentUserId().then(myId => {
                  const sb = getSupabaseClient();
                  if (sb && myId) sb.from('user_blocks').delete().eq('blocker_id', myId).eq('blocked_id', entry.userId).then(() => {});
                }).catch(() => {});
                if (typeof scheduleLiveGlimpseRefresh === 'function') scheduleLiveGlimpseRefresh();
              }
              queueSaveUserState();
              return blockedAccounts;
            });
          },
        };

        // ---- Post-level actions (block/save/menu/delete/report) ----
        function blockAccount(name, icon, avatarBg, photo, userId){
          if (!name) return;
          NetworkAPI.block(name, icon, avatarBg, photo, userId);
          PostsAPI.removeByAuthor(name);
        }

        function unblockAccount(name){
          NetworkAPI.unblock(name).then(() => renderBlockedAccountsOverlay());
        }

        // Shared guard for every write-action entry point below
        function blockedWhileShowingCachedFeed(){
          if (!feedShowingCachedOnly) return false;
          openAppAlertModal("You're viewing saved posts from your last session. Reconnect to the internet to like, comment, repost, share, or post.", "Reconnecting...");
          return true;
        }

        function toggleSavePost(id){
          if (blockedWhileShowingCachedFeed()) return;
          PostsAPI.toggleSave(id).then(post => {
            if (!post) return;
            forEachById('save-btn-'+id, btn => {
              const isReelDetail = btn.closest('#video-post-' + id) != null;
              btn.className = isReelDetail
                ? `like-tap save-tap flex flex-col items-center ${post.saved ? `text-[${ROYAL}]` : 'text-white'}`
                : `like-tap save-tap p-1 -mr-1 ${post.saved ? `text-[${ROYAL}]` : 'text-gray-500'}`;
              if (!isReelDetail) btn.innerHTML = Icon(post.saved ? 'bookmark' : 'bookmarkOutline', 'w-[18px] h-[18px]');
              // Same pop the like and repost buttons do
              btn.classList.remove('like-pop', 'like-unpop');
              void btn.offsetWidth;
              btn.classList.add(post.saved ? 'like-pop' : 'like-unpop');
              setTimeout(() => btn.classList.remove('like-pop', 'like-unpop'), 650);
            });
            if (typeof renderSavedItemsOverlay === 'function') renderSavedItemsOverlay();
            if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          });
        }

        function refreshFeedPostCard(id){
          const post = findPost(id);
          document.querySelectorAll(`[id="post-${id}"]`).forEach(el => {
            if (!post) { el.remove(); return; }
            const wrap = document.createElement('div');
            const inNews = !!(el.closest && el.closest('#feed-list'));
            wrap.innerHTML = inNews ? feedNewsItemHTML(post, el.getAttribute('data-lead') === '1') : feedPost(post);
            const fresh = wrap.firstElementChild;
            if (fresh) el.replaceWith(fresh);
          });
          if (typeof newsFeedApplyFilters === 'function') newsFeedApplyFilters();
          const overlayEl = document.getElementById('overlay');
          const overlayVisible = overlayEl && !overlayEl.classList.contains('hidden');
          const activeListEl = overlayVisible ? document.getElementById('post-feed-list') : document.getElementById('feed-list');
          if (activeListEl) setupFeedVideoAutoplay(activeListEl);
        }

        let openPostMenuId = null;

        function postMenuDropdownHtml(post){
          // Bottom sheet (LinkedIn style)
          return '';
        }

        function postMenuSheetHtml(post){
          const row = (onclick, icon, label, cls, disabled) => `
            <button onclick="${disabled ? '' : onclick}" ${disabled ? 'disabled' : ''} class="w-full flex items-center gap-4 px-6 py-4 text-left text-base font-semibold ${cls || 'text-gray-800'}${(cls && /text-red/.test(cls)) ? ' sheet-row-red' : ''}" style="background:transparent;${(cls && /text-red/.test(cls)) ? 'width:calc(100% - 48px);margin:6px 24px 0;padding-left:0;padding-right:0;border-top:1px solid rgba(128,128,128,0.15);' : ''}">
              ${sheetRowIconSpan(icon)}
              <span style="font-family:'Montserrat',system-ui,sans-serif;font-weight:500;font-size:15px;">${label}</span>
            </button>`;
          let rows = '';
          // Everyone gets share and save. Copy link is inside Share, and tapping the name opens the profile
          const common = row(`sharePostFromMenu(${post.id})`, 'shareNodes', 'Share post')
            + row(`savePostFromMenu(${post.id})`, post.saved ? 'bookmark' : 'bookmarkOutline', post.saved ? 'Unsave post' : 'Save post');
          if (post.mine) {
            rows = common + (post.isRepost ? '' : row(`openEditPost(${post.id})`, 'edit', 'Edit post')) + (post.isRepost
              ? row(`deleteRepost(${post.id})`, 'trash', 'Delete repost', 'text-red-500')
              : row(`deletePost(${post.id})`, 'trash', 'Delete post', 'text-red-500'));
          } else {
            const reported = isPostReported(post.id);
            const inNetwork = post.authorId && typeof isUserInMyNetwork === 'function' && isUserInMyNetwork(post.authorId);
            const canConnect = post.authorId && !inNetwork && !post.connectRequestSent;
            rows = (canConnect ? row(`connectFromMenu(${post.id})`, 'personPlus', 'Connect') : '')
              + common
              + row(`notInterestedPost(${post.id})`, 'close', 'Not interested')
              + (inNetwork ? row(`removeNetworkFromPost(${post.id})`, 'user', 'Remove from network') : '')
              + (post.authorId ? row(`blockPosterFromMenu(${post.id})`, 'block', 'Block account', 'text-red-500') : '')
              + row(`reportPost(${post.id})`, 'flag', reported ? 'Reported' : 'Report post', reported ? 'text-gray-400' : 'text-red-500', reported);
          }
          return `
            <div id="post-menu-backdrop-${post.id}" onclick="togglePostMenu(${post.id})" ontouchmove="event.preventDefault()" style="position:fixed;inset:0;z-index:11000;background:rgba(0,0,0,.5);"></div>
            <div id="post-menu-dropdown-${post.id}" class="bg-white" style="position:fixed;left:0;right:0;bottom:0;z-index:11001;border-radius:24px 24px 0 0;padding:10px 0 calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 30px rgba(0,0,0,.18);animation:shareSheetSlideUp .22s cubic-bezier(0.16,1,0.3,1);max-width:640px;margin:0 auto;max-height:80vh;overflow-y:auto;overscroll-behavior:contain;">
              <div style="width:40px;height:4px;border-radius:3px;background:#d1d5db;margin:2px auto 10px;"></div>
              ${rows}
            </div>`;
        }

        function removePostMenuDom(id){
          document.querySelectorAll(`[id="post-menu-backdrop-${id}"]`).forEach(el => el.remove());
          document.querySelectorAll(`[id="post-menu-dropdown-${id}"]`).forEach(el => el.remove());
        }

        function togglePostMenu(id){
          const previousId = openPostMenuId;
          const willOpen = previousId !== id;
          if (previousId !== null) removePostMenuDom(previousId);
          openPostMenuId = willOpen ? id : null;
          if (willOpen) {
            const post = findPost(id);
            if (post) document.body.insertAdjacentHTML('beforeend', postMenuSheetHtml(post));
          }
          const overlayEl = document.getElementById('overlay');
          const overlayVisible = overlayEl && !overlayEl.classList.contains('hidden');
          const scrollEl = overlayVisible ? document.getElementById('post-feed-list') : document.getElementById('screen');
        }

        function closePostMenuNow(id){
          openPostMenuId = null;
          removePostMenuDom(id);
        }

        function savePostFromMenu(id){
          closePostMenuNow(id);
          toggleSavePost(id);
        }

        // Own copy of the link flow, the share-sheet one also closes the overlay under us
        // The row itself says "Copied", then the menu closes
        function copyPostLinkFromMenu(id, btn){
          const link = postShareLink(id);
          const label = btn ? btn.lastElementChild : null;
          const finish = () => closePostMenuNow(id);
          const fail = () => { finish(); openAppAlertModal('Link: ' + link); };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => { if (label) { stitchCopied(label, finish); if (window.stitchIconTick) stitchIconTick(btn); } else { finish(); openAppAlertModal('Link copied to clipboard'); } }).catch(fail);
          } else {
            fail();
          }
        }

        function sharePostFromMenu(id){
          closePostMenuNow(id);
          openShare(id);
        }

        function copyPostTextFromMenu(id, btn){
          const post = findPost(id);
          if (!post || !post.body) { closePostMenuNow(id); return; }
          const text = String(post.body);
          const label = btn ? btn.lastElementChild : null;
          const finish = () => closePostMenuNow(id);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text)
              .then(() => { if (label) { stitchCopied(label, finish); if (window.stitchIconTick) stitchIconTick(btn); } else { finish(); openAppAlertModal('Post text copied'); } })
              .catch(() => { finish(); openAppAlertModal('Couldn\'t copy the text. Please try again.'); });
          } else {
            finish();
            openAppAlertModal('Couldn\'t copy the text on this device.');
          }
        }

        function viewPosterProfileFromMenu(id){
          closePostMenuNow(id);
          openPersonProfileForPost(id);
        }

        function connectFromMenu(id){
          closePostMenuNow(id);
          connectWithPoster(id);
        }

        function blockPosterFromMenu(id){
          const post = findPost(id);
          closePostMenuNow(id);
          if (!post || !post.authorId) return;
          const name = post.name || 'this person';
          openAppConfirmModal(`Block ${name}?`, 'Their posts will leave your feed, and you two won\'t be able to message each other or see each other\'s glimpses.', 'Block', function(){
            blockAccount(post.name, post.avatarIcon, post.avatarBg, post.photo, post.authorId);
            if (typeof renderFeed === 'function') renderFeed();
          }, 'block');
        }

        function closePostMenuOnScroll(id){
          if (openPostMenuId !== id) return;
          openPostMenuId = null;
          removePostMenuDom(id);
        }

        function deletePost(id){
          openPostMenuId = null;
          removePostMenuDom(id);
          PostsAPI.remove(id).then(() => {
            refreshFeedPostCard(id);
            if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          });
        }

        // Deleting your own repost = undoing the repost: the original goes back to "not reposted"
        // (its green icon and count update) and the repost record is removed, not just the card
        function deleteRepost(id){
          openPostMenuId = null;
          removePostMenuDom(id);
          const copy = feedPosts.find(p => p.id === id);
          const original = copy && copy.repostOf != null ? findPost(copy.repostOf) : null;
          if (original && original.reposted) {
            original.myRepostId = id; // make sure undo removes exactly this card
            removeRepostCardEls(id); // drop the card right away so nothing flashes while the undo finishes
            toggleRepost(original.id);
            return;
          }
          // The original isn't loaded here: just delete the card and clear the repost record.
          if (copy && copy.repostOf != null && typeof postRepostRemote === 'function') postRepostRemote(copy.repostOf, false);
          deletePost(id);
        }

        function notInterestedPost(id){
          openPostMenuId = null;
          removePostMenuDom(id);
          PostsAPI.remove(id).then(() => refreshFeedPostCard(id));
        }

        let reportedPosts = new Set();

        function isPostReported(id){
          return reportedPosts.has(id);
        }

        // ---- Reporting a post or a chat: pick a reason, then it is saved for the admins (content_reports; the database tells each of them) --
        let contentReportCb = null, contentReportBusy = false;
        function contentReportClose(){ const h = document.getElementById('content-report-host'); if (h) h.remove(); contentReportCb = null; }
        function contentReportAsk(cb){
          contentReportClose();
          contentReportCb = cb;
          const host = document.createElement('div');
          host.id = 'content-report-host';
          host.innerHTML = classMenuSheetHTML('contentReportClose', GLIMPSE_REPORT_REASONS.map(r => ({ onclick: `contentReportPick('${r[0]}')`, label: r[1] })));
          document.body.appendChild(host);
        }
        function contentReportPick(reasonId){
          const cb = contentReportCb, r = GLIMPSE_REPORT_REASONS.find(x => x[0] === reasonId);
          contentReportClose();
          if (cb && r) cb(r);
        }
        // true = the admins have it (now, or from an earlier report by the same person)
        async function contentReportSend(type, id, ownerId, reason, snapshot){
          if (contentReportBusy) return false;
          contentReportBusy = true;
          try {
            const sb = getSupabaseClient(), uid = await getCurrentUserId();
            if (!sb || !uid) throw new Error('signin');
            const { error } = await sb.from('content_reports').insert({
              content_type: type, content_id: String(id), content_owner_id: ownerId && UUID_RE.test(String(ownerId)) ? String(ownerId) : null,
              reporter_id: uid, reason_id: reason[0], reason_label: reason[1], details: '', snapshot, status: 'open'
            });
            if (error && error.code !== '23505') throw error;
            return true;
          } catch (e) {
            console.warn('Report failed:', e);
            openAppAlertModal(e && e.message === 'signin' ? 'Please sign in again to send a report.' : "Couldn't send your report. Please try again.");
            return false;
          } finally { contentReportBusy = false; }
        }

        function reportPost(id){
          if (isPostReported(id)) return;
          const post = findPost(id);
          openPostMenuId = null;
          removePostMenuDom(id);
          if (!post) return;
          contentReportAsk(async reason => {
            const ok = await contentReportSend('post', id, post.authorId, reason, { name: post.name || '', caption: String(post.headline || post.body || post.text || '').slice(0, 500), reportedAt: new Date().toISOString() });
            if (!ok) return;
            reportedPosts.add(id);
            queueSaveUserState();
            openAppAlertModal('Thank you. Our team will look at this post.');
          });
        }

        function removeNetworkFromPost(id){
          const post = findPost(id);
          openPostMenuId = null;
          removePostMenuDom(id);
          if (!post || !post.authorId) return;
          const otherId = post.authorId;
          const name = post.name || 'this person';
          openAppConfirmModal(`Remove ${name} from your network?`, '', 'Remove', async function(){
            removeLocalConnection(otherId);
            if (typeof renderFeed === 'function') renderFeed();
            const ok = await removeConnectionOnServer(otherId);
            if (!ok) {
              if (typeof syncNetworkConnectionStates === 'function') syncNetworkConnectionStates();
              if (typeof openAppAlertModal === 'function') openAppAlertModal(`Couldn't remove ${name}. Please try again.`);
              return;
            }
            if (typeof refreshNetworkCount === 'function') refreshNetworkCount();
          });
        }

        async function connectWithPoster(id){
          const post = findPost(id);
          if (!post || !post.authorId || post.connectRequestSent) return;
          post.connectRequestSent = true; 
          renderFeed();
          const ok = await sendConnectionRequestTo(post.authorId);
          if (!ok) { post.connectRequestSent = false; renderFeed(); }
        }

        async function cancelConnectWithPoster(id){
          const post = findPost(id);
          if (!post || !post.authorId || !post.connectRequestSent) return;
          const authorId = post.authorId;
          feedPosts.forEach(p => { if (p.authorId === authorId) p.connectRequestSent = false; }); 
          renderFeed();
          const ok = await cancelMyConnectionRequestTo(authorId);
          if (!ok) {
            feedPosts.forEach(p => { if (p.authorId === authorId) p.connectRequestSent = true; });
            renderFeed();
            return;
          }
          if (typeof clearRequestSentLocally === 'function') clearRequestSentLocally(authorId);
        }

        // ---- Post card rendering (main feed item) ----
        function openPersonProfileForPost(id){
          const post = findPost(id);
          if (!post) return;
          // Your own name or photo: go straight to your Profile tab. switchTab closes whatever page is
          // open on top (the article, the feed menu), so this works from the article page too and
          // doesn't depend on the post carrying an authorId.
          if (post.mine) {
            try { if (typeof closePostMenuNow === 'function') closePostMenuNow(id); } catch (e) {}
            if (typeof currentTab !== 'undefined' && currentTab === 2) { openOverlay('myFullProfile'); }
            else { switchTab(4); }
            return;
          }
          if (!post.authorId) return;
          openPersonProfile(post.authorId, {
            name: post.name, icon: post.avatarIcon, avatarBg: post.avatarBg,
            photo: post.mine ? profileData.photo : null,
          });
        }

        // ---- Verified users (badge granted by an admin; see verified-users.sql) ----
        let verifiedUserIds = new Set();
        let verifiedUsersLoadedAt = 0;
        let _myVerified = false;
        function isUserVerified(id){ return !!id && verifiedUserIds.has(String(id)); }
        function postIsVerified(post){
          if (!post) return false;
          return !!((post.authorId && isUserVerified(post.authorId)) || (post.mine && _myVerified));
        }
        // Loads the (small) list of verified accounts. Never throws: if the column isn't there yet
        // nobody is verified and nothing else is affected. Returns true when the list changed.
        async function refreshVerifiedUsers(force){
          try {
            if (!force && Date.now() - verifiedUsersLoadedAt < 30000) return false;
            const sb = getSupabaseClient();
            if (!sb) return false;
            const { data, error } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id').eq('verified', true).limit(2000);
            if (error) return false;
            const next = new Set((data || []).map(r => String(r.user_id)));
            let me = null;
            try { me = await getCachedAuthUser(); } catch (e) {}
            _myVerified = !!(me && next.has(String(me.id)));
            const changed = next.size !== verifiedUserIds.size || Array.from(next).some(x => !verifiedUserIds.has(x));
            verifiedUserIds = next;
            verifiedUsersLoadedAt = Date.now();
            return changed;
          } catch (e) { return false; }
        }
        function verifiedNameBadge(userId){ return isUserVerified(userId) ? verifiedBadge() : ''; }
        // Admin only: the database function refuses anyone else
        async function adminSetUserVerified(userId, verified){
          if (typeof isCurrentUserAdmin !== 'function' || !isCurrentUserAdmin()) return false;
          const sb = getSupabaseClient();
          if (!sb || !userId) return false;
          const { data, error } = await sb.rpc('admin_set_verified', { p_user_id: userId, p_verified: !!verified });
          if (error || data === false) {
            const missing = error && /admin_set_verified|verified/i.test(error.message || '');
            openAppAlertModal(missing ? 'Verification isn\u2019t set up on the database yet. Run verified-users.sql in Supabase first.' : 'Couldn\u2019t update verification. Please try again.');
            return false;
          }
          await refreshVerifiedUsers(true);
          try { if (typeof patchFeedInPlace === 'function' && typeof currentTab !== 'undefined' && currentTab === 0) patchFeedInPlace(); } catch (e) {}
          return true;
        }

        function verifiedBadge(){
          return `<svg viewBox="0 0 24 24" class="verified-badge" role="img" aria-label="Verified"><title>Verified</title><path class="vb-seal" d="M12.00 0.85L12.43 0.97L12.84 1.30L13.22 1.71L13.57 2.06L13.94 2.24L14.35 2.21L14.81 2.02L15.32 1.79L15.82 1.65L16.27 1.70L16.62 1.98L16.87 2.43L17.06 2.96L17.26 3.42L17.53 3.73L17.92 3.86L18.42 3.86L18.97 3.84L19.49 3.90L19.88 4.12L20.10 4.51L20.16 5.03L20.14 5.58L20.14 6.08L20.27 6.47L20.58 6.74L21.04 6.94L21.57 7.13L22.02 7.38L22.30 7.73L22.35 8.18L22.21 8.68L21.98 9.19L21.79 9.65L21.76 10.06L21.94 10.43L22.29 10.78L22.70 11.16L23.03 11.57L23.15 12.00L23.03 12.43L22.70 12.84L22.29 13.22L21.94 13.57L21.76 13.94L21.79 14.35L21.98 14.81L22.21 15.32L22.35 15.82L22.30 16.27L22.02 16.62L21.57 16.87L21.04 17.06L20.58 17.26L20.27 17.53L20.14 17.92L20.14 18.42L20.16 18.97L20.10 19.49L19.88 19.88L19.49 20.10L18.97 20.16L18.42 20.14L17.92 20.14L17.53 20.27L17.26 20.58L17.06 21.04L16.87 21.57L16.62 22.02L16.27 22.30L15.82 22.35L15.32 22.21L14.81 21.98L14.35 21.79L13.94 21.76L13.57 21.94L13.22 22.29L12.84 22.70L12.43 23.03L12.00 23.15L11.57 23.03L11.16 22.70L10.78 22.29L10.43 21.94L10.06 21.76L9.65 21.79L9.19 21.98L8.68 22.21L8.18 22.35L7.73 22.30L7.38 22.02L7.13 21.57L6.94 21.04L6.74 20.58L6.47 20.27L6.08 20.14L5.58 20.14L5.03 20.16L4.51 20.10L4.12 19.88L3.90 19.49L3.84 18.97L3.86 18.42L3.86 17.92L3.73 17.53L3.42 17.26L2.96 17.06L2.43 16.87L1.98 16.62L1.70 16.27L1.65 15.82L1.79 15.32L2.02 14.81L2.21 14.35L2.24 13.94L2.06 13.57L1.71 13.22L1.30 12.84L0.97 12.43L0.85 12.00L0.97 11.57L1.30 11.16L1.71 10.78L2.06 10.43L2.24 10.06L2.21 9.65L2.02 9.19L1.79 8.68L1.65 8.18L1.70 7.73L1.98 7.38L2.43 7.13L2.96 6.94L3.42 6.74L3.73 6.47L3.86 6.08L3.86 5.58L3.84 5.03L3.90 4.51L4.12 4.12L4.51 3.90L5.03 3.84L5.58 3.86L6.08 3.86L6.47 3.73L6.74 3.42L6.94 2.96L7.13 2.43L7.38 1.98L7.73 1.70L8.18 1.65L8.68 1.79L9.19 2.02L9.65 2.21L10.06 2.24L10.43 2.06L10.78 1.71L11.16 1.30L11.57 0.97Z"/><path class="vb-tick" d="M7.2 11.9l3.3 3.9 6.5-7.5"/></svg>`;
        }

        function formatPostTimeAgo(post){
          const created = Number(post.id);
          if (!created) return post.timeAgo || post.meta || '';
          const diffMs = Date.now() - created;
          const minute = 60000, hour = 3600000, day = 86400000;
          if (diffMs < minute) return 'Now';
          if (diffMs < hour) return Math.floor(diffMs / minute) + 'm ago';
          if (diffMs < day) return Math.floor(diffMs / hour) + 'h ago';
          if (diffMs < 2 * day) return 'a day ago';
          if (diffMs < 7 * day) return Math.floor(diffMs / day) + ' days ago';
          return new Date(created).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: created < Date.now() - 365 * day ? 'numeric' : undefined });
        }

        function renderPostBodyHtml(post){
          const escapedBody = escapeHtml(post.body);
          let out = linkifyHashtags(escapedBody);
          const tagged = Array.isArray(post.taggedUsers) ? post.taggedUsers : [];
          tagged.forEach(t => {
            if (!t || !t.username) return;
            const escapedUsername = t.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp('(^|\\s)@' + escapedUsername + '(?=\\s|$)', 'gi');
            out = out.replace(re, (m, pre) => `${pre}<span class="font-semibold cursor-pointer" style="color:${ROYAL}" onclick="event.stopPropagation(); openPersonProfile('${escapeForJsAttr(t.id)}')">@${escapeHtml(t.username)}</span>`);
          });
          return out;
        }

        // ---- Hashtags ----
        function linkifyHashtags(escapedText){
          return escapedText.replace(/(^|[\s(])#([A-Za-z0-9_]{1,50})\b/g, (m, pre, tag) => {
            return `${pre}<span class="font-semibold cursor-pointer" style="color:${ROYAL}" onclick="event.stopPropagation(); openHashtagFeed('${tag.toLowerCase()}')">#${escapeHtml(tag)}</span>`;
          });
        }

        function extractHashtags(text){
          if (!text) return [];
          const seen = new Set();
          const re = /#([A-Za-z0-9_]{1,50})\b/g;
          let m;
          while ((m = re.exec(text))) seen.add(m[1].toLowerCase());
          return Array.from(seen);
        }

        // A post's hashtags: the ones written in the text, plus its main word (the main word is a hashtag,
        // not a filter pill, so it shows on the story and turns up in hashtag feeds, trending and searches)
        function postHashtags(post){
          const tags = extractHashtags(post && post.body);
          const extra = (post && Array.isArray(post.hashtags)) ? post.hashtags.slice() : [];
          extra.push(String((post && post.mainWord) || ''));
          extra.forEach(w => {
            const t = String(w).toLowerCase().replace(/[^a-z0-9_]+/g, '');
            if (t && t.length <= 50 && !tags.includes(t)) tags.push(t);
          });
          return tags;
        }

        function computeTrendingHashtags(limit){
          limit = limit || 12;
          const counts = new Map();
          feedPosts.forEach(p => {
            postHashtags(p).forEach(tag => counts.set(tag, (counts.get(tag) || 0) + 1));
          });
          return Array.from(counts.entries())
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
            .slice(0, limit);
        }

        function openHashtagFeed(tag){
          openPostFeedFrom('hashtag:' + String(tag).toLowerCase());
        }

        function trendingHashtagsRowHTML(){
          const trending = computeTrendingHashtags(12);
          if (!trending.length) return '';
          return `
            <div class="-mx-5 mb-4 pb-1 border-b border-gray-100">
              <div class="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-3" style="scroll-snap-type:x proximity;scroll-padding-left:1.25rem;scroll-padding-right:1.25rem;">
                ${trending.map(t => `
                  <button onclick="openHashtagFeed('${escapeForJsAttr(t.tag)}')" class="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold" style="background:rgba(10,37,64,0.06);color:${NAVY};scroll-snap-align:start;">
                    <span>#${escapeHtml(t.tag)}</span>
                    <span class="text-gray-400 font-medium">${formatCount(t.count)}</span>
                  </button>`).join('')}
              </div>
            </div>`;
        }

        // Like button icon: a thumbs-up outline. Grey when not liked, Dodger Blue once liked.
        function postLineIcon(kind, cls){
          const P = {
            comment: '<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M7.8 9.4h8.4M7.8 12.8h5.2"/>',
            repost:  '<path d="M17 2.5 20.5 6 17 9.5"/><path d="M3.5 11v-1A4 4 0 0 1 7.5 6H20.5"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 13v1a4 4 0 0 1-4 4H3.5"/>',
            send:    '<path fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" d="M2.9 20.6V14.2L14.4 12 2.9 9.8V3.4L21.2 12z"/>',
            share:   '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/>'
          };
          return `<svg viewBox="0 0 24 24" class="${cls || 'w-[18px] h-[18px]'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[kind]}</svg>`;
        }
        // Keep the icon the size it already is when it is swapped between outline and filled
        function likeIconClassOf(el){
          const old = el && el.querySelector && el.querySelector('svg');
          const c = old && old.getAttribute('class');
          return c || 'w-[18px] h-[18px]';
        }
        function likeIconHtml(liked, cls){
          const col = 'currentColor'; // same color as the count next to it (button sets it)
          return `<svg viewBox="0 0 24 24" class="${cls || 'w-[18px] h-[18px]'}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="miter" stroke-miterlimit="4" aria-hidden="true" focusable="false"><path d="M3.76 20.92A1.62 1.62 0 0 1 2.14 19.30L2.14 11.76A1.62 1.62 0 0 1 3.76 10.14L4.99 10.14A1.55 1.55 0 0 1 6.55 11.69L6.55 19.19A2.29 2.29 0 0 0 8.84 21.48L17.93 21.48Q20.29 21.48 20.63 19.30L21.82 11.69Q21.82 9.22 19.39 9.22L14.49 9.22L14.49 5.46Q14.49 2.54 12.08 2.54L10.98 2.81L10.98 6.25Q10.98 8.16 8.93 9.62"/></svg>`;
        }
        // Tap feel for the like button: it dips under the finger, then the thumb pops when liked
        (function injectLikeTapStyle(){
          if (document.getElementById('like-tap-style')) return;
          const st = document.createElement('style');
          st.id = 'like-tap-style';
          st.textContent = `
            .like-tap { -webkit-tap-highlight-color: transparent; touch-action: manipulation; transition: transform .12s ease; }
            .like-tap:active { transform: scale(.86); }
            .like-tap svg { transform-origin: 50% 75%; }
            .like-tap.save-tap svg { transform-origin: 50% 50%; }
            @keyframes like-pop { 0% { transform: scale(1) rotate(0); } 22% { transform: scale(.7) rotate(-10deg); } 55% { transform: scale(1.38) rotate(8deg); } 80% { transform: scale(.94) rotate(-2deg); } 100% { transform: scale(1) rotate(0); } }
            @keyframes like-unpop { 0% { transform: scale(1); } 35% { transform: scale(.78); } 100% { transform: scale(1); } }
            .like-pop svg { animation: like-pop .55s cubic-bezier(.2,.8,.3,1.1); }
            .like-unpop svg { animation: like-unpop .25s ease-out; }
            @media (prefers-reduced-motion: reduce) { .like-pop svg, .like-unpop svg { animation: none; } .like-tap:active { transform: none; } }
          `;
          document.head.appendChild(st);
        })();

        function gradientHeartIcon(cls){
          const gid = 'heartGrad' + Math.random().toString(36).slice(2, 9);
          return `<svg viewBox="0 0 24 24" class="${cls}"><defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${NAVY}"/><stop offset="100%" stop-color="${ROYAL}"/></linearGradient></defs><path fill="url(#${gid})" d="M11.645 20.91l-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012a.752.752 0 01-.704 0z"/></svg>`;
        }

        function isVideoMediaHtml(mediaHtml){
          return !!mediaHtml && /feed-video-wrap/.test(mediaHtml) && !/post-media-grid/.test(mediaHtml);
        }

        function isPostAuthorStranger(post){
          return !post.mine && !!post.authorId && !isUserInMyNetwork(post.authorId);
        }

        // A stranger's video only gets the "Suggested for you" treatment (and only shows up in the
        // feed at all) when it lines up with this account's own search/activity signals
        function shouldSuggestStrangerVideo(post){
          return typeof postMatchesContentInterest === 'function' ? postMatchesContentInterest(post) : true;
        }

        // Video posts used to render this header as a "floating" overlay
        let feedHeaderShowBack = false;
        let postDetailReturnConvoId = null;
        function postDetailBack(){
          const cid = postDetailReturnConvoId;
          postDetailReturnConvoId = null;
          if (cid && typeof openConversation === 'function') { openConversation(cid); return; }
          overlayGoBack();
        }
        function feedPostHeaderHtml(post, isStranger, showConnect, showRequestSent){
          const nameCls = 'font-semibold text-[13px] truncate';
          const timeCls = 'text-[11px] text-gray-500 truncate';
          const dotsCls = 'w-7 h-7 flex items-center justify-center text-gray-400 flex-shrink-0';
          const connectCls = 'text-[11px] font-semibold px-3 py-1 rounded-full flex-shrink-0';
          const connectStyle = `background:rgba(10,37,64,0.08);color:${NAVY};border:1.5px solid ${NAVY};border-radius:9px !important;corner-shape:squircle;`;
          const rowCls = 'px-4 py-2 flex gap-2.5 items-center relative';
          const backBtn = feedHeaderShowBack
            ? `<button type="button" onclick="event.stopPropagation(); postDetailBack()" aria-label="Back" class="post-detail-back flex-shrink-0 flex items-center justify-center" style="width:28px;height:28px;margin-left:-6px;">${IconBold('back','w-5 h-5')}</button>`
            : '';
          return `
              <div id="post-header-${post.id}" class="${rowCls}">
                ${backBtn}
                <div class="w-7 h-7 rounded-full ${post.avatarBg} overflow-hidden flex items-center justify-center flex-shrink-0 cursor-pointer" onclick="event.stopPropagation(); openPersonProfileForPost(${post.id})">${(() => {
                  // FIX: this was a bare <img alt="Image"> with no onerror, so a profile photo that fails to load
                  // showed the browser's broken-image icon instead of the placeholder avatar.
                  const photo = post.mine ? profileData.photo : (!post.mine ? post.photo : null);
                  if (!photo) return avFace(post.mine ? avMe() : post.name, post.avatarIcon, 'w-3.5 h-3.5 text-gray-600');
                  return `<img alt="Profile photo" src="${photo}" class="w-full h-full object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><div class="w-full h-full items-center justify-center" style="display:none;">${avFace(post.mine ? avMe() : post.name, post.avatarIcon, 'w-3.5 h-3.5 text-gray-600')}</div>`;
                })()}</div>
                <div class="flex-1 min-w-0 cursor-pointer" onclick="event.stopPropagation(); openPersonProfileForPost(${post.id})">
                  <div class="flex items-center gap-1">
                    <span class="${nameCls}">${escapeHtml(post.mine ? (profileData.name || post.name) : post.name) || 'Stittch member'}</span>
                    ${postIsVerified(post) ? verifiedBadge() : ''}
                  </div>
                  <div class="${timeCls}">${formatPostTimeAgo(post)}</div>
                </div>
                ${showConnect ? `
                  <button onclick="event.stopPropagation(); connectWithPoster(${post.id})" class="${connectCls}" style="${connectStyle}">Connect</button>
                ` : ''}
                ${showRequestSent ? `
                  <button onclick="event.stopPropagation(); cancelConnectWithPoster(${post.id})" class="text-[11px] font-semibold px-3 py-1 rounded-full flex-shrink-0 bg-gray-100 text-gray-600" style="border-radius:9px !important;corner-shape:squircle;">Cancel Request</button>
                ` : ''}
                <button onclick="event.stopPropagation(); togglePostMenu(${post.id})" aria-label="Post menu" class="w-8 h-8 flex items-center justify-center flex-shrink-0">${gradIcon(Icon('menuBars','w-6 h-6'))}</button>
                ${postMenuDropdownHtml(post)}
              </div>`;
        }

        // ---- Long captions: show two lines + "more"; tapping "more" grows the caption slowly
        // (posts below slide down) instead of jumping. ----
        const expandedPostCaptions = new Set();

        function expandPostCaption(id){
          id = String(id);
          const wrap = document.getElementById('post-caption-' + id);
          if (!wrap) { expandedPostCaptions.add(id); return; }
          expandedPostCaptions.add(id);
          if (wrap.classList.contains('expanded')) return;
          // Keep the taskbar still while the caption grows (see the scroll handler in core.js)
          window.__navFreezeUntil = Date.now() + 1000;
          const startH = wrap.offsetHeight;
          wrap.style.height = startH + 'px';
          wrap.classList.add('expanded');
          const endH = wrap.querySelector('.post-caption-text').scrollHeight;
          void wrap.offsetHeight;
          wrap.style.transition = 'height 0.55s cubic-bezier(0.25, 0.1, 0.25, 1)';
          wrap.style.height = endH + 'px';
          const done = () => {
            wrap.removeEventListener('transitionend', onEnd);
            wrap.style.transition = '';
            wrap.style.height = '';
            window.__navFreezeUntil = Date.now() + 300;
          };
          const onEnd = (e) => { if (e.target === wrap && e.propertyName === 'height') done(); };
          wrap.addEventListener('transitionend', onEnd);
          setTimeout(done, 700);
        }

        // Tapping the expanded caption folds it back to three lines
        function collapsePostCaption(id, evt){
          id = String(id);
          // Taps on hashtags, mentions and links keep doing their own thing
          if (evt && evt.target && evt.target.closest && evt.target.closest('a, button, [onclick]:not(.post-caption-text)')) return;
          const wrap = document.getElementById('post-caption-' + id);
          if (!wrap || !wrap.classList.contains('expanded')) return;
          const txt = wrap.querySelector('.post-caption-text');
          const lh = parseFloat(getComputedStyle(txt).lineHeight) || 18;
          const collapsedH = Math.round(lh * 3);
          const startH = txt.scrollHeight;
          if (startH <= collapsedH + 2) return; // short caption, nothing to fold
          expandedPostCaptions.delete(id);
          // Keep the taskbar still while the caption folds back (the page gets shorter, so the
          // browser may shift the scroll position, which must not move the taskbar)
          window.__navFreezeUntil = Date.now() + 1000;
          wrap.style.height = startH + 'px';
          void wrap.offsetHeight;
          wrap.style.transition = 'height 0.4s cubic-bezier(0.25, 0.1, 0.25, 1)';
          wrap.style.height = collapsedH + 'px';
          let finished = false;
          const done = () => {
            if (finished) return; finished = true;
            wrap.removeEventListener('transitionend', onEnd);
            wrap.style.transition = '';
            wrap.style.height = '';
            wrap.classList.remove('expanded');
            wrap.classList.add('has-more');
            wrap.setAttribute('data-cap-checked', '1');
            window.__navFreezeUntil = Date.now() + 300;
          };
          const onEnd = (e) => { if (e.target === wrap && e.propertyName === 'height') done(); };
          wrap.addEventListener('transitionend', onEnd);
          setTimeout(done, 550);
        }

        // Shows the "more" button only on captions that really overflow two lines.
        function refreshPostCaptionMore(){
          document.querySelectorAll('.post-caption-wrap:not(.expanded):not([data-cap-checked])').forEach(wrap => {
            const txt = wrap.querySelector('.post-caption-text');
            if (!txt || !wrap.clientHeight) return;
            wrap.setAttribute('data-cap-checked', '1');
            if (txt.scrollHeight > txt.clientHeight + 1) wrap.classList.add('has-more');
          });
        }
        (function(){
          let queued = false;
          const schedule = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => { queued = false; refreshPostCaptionMore(); });
          };
          const start = () => {
            new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
            window.addEventListener('resize', () => {
              document.querySelectorAll('.post-caption-wrap[data-cap-checked]').forEach(w => {
                if (w.classList.contains('expanded')) return;
                w.removeAttribute('data-cap-checked'); w.classList.remove('has-more');
              });
              schedule();
            });
            schedule();
          };
          if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
        })();

        // ======================================================================
        // News-style feed: Top story, Latest from students, filter chips, and the
        // story page. A post is a story: caption = headline, author = byline.
        // Posting itself is unchanged; this only changes how posts are shown.
        // ======================================================================
        let feedNewsFilter = 'all';
        let feedNewsQuery = '';
        let feedNewsSub = '';

        // ---- What a post is: News, Academic writing, Research, Articles, Study tips, Student life ----
        // Chosen by the writer when posting; the feed pills filter by it. Academic writing, Research and
        // Articles are divided further (Essay, Report, Research paper, Opinion...).
        const POST_TYPES = [
          { key: 'news', label: 'News', pill: 'News', hint: 'Campus news, student life, announcements and events', subs: [] },
          { key: 'academic', label: 'Academic writing', pill: 'Academic', hint: 'Essays, research, coursework and study tips', subs: [
            ['essay', 'Essay'], ['report', 'Report'], ['case', 'Case study'], ['review', 'Literature review'], ['thesis', 'Thesis']
          ] },
          { key: 'research', label: 'Research', pill: 'Research', hint: 'Papers, findings, data and proposals', subs: [
            ['paper', 'Research paper'], ['findings', 'Findings & data'], ['proposal', 'Proposal'], ['survey', 'Survey']
          ] },
          { key: 'article', label: 'Article', pill: 'Articles', hint: 'Opinion pieces, features and explainers', subs: [
            ['opinion', 'Opinion'], ['feature', 'Feature'], ['explainer', 'Explainer'], ['interview', 'Interview']
          ] },
          { key: 'tips', label: 'Study tips', pill: 'Study tips', hint: 'How to study, revise and get ahead', subs: [] },
          { key: 'life', label: 'Student life', pill: 'Student life', hint: 'Life on and around campus', subs: [] }
        ];
        // What readers and writers pick from. The older kinds still work and sit under one of these three
        const NEWS_GROUPS = [['news', 'News'], ['academic', 'Academic'], ['article', 'Articles']];
        function newsGroupOf(type){ return ({ research: 'academic', tips: 'academic', life: 'news' })[type] || type; }
        function postTypeDef(key){ return POST_TYPES.find(t => t.key === key) || null; }
        function postTypeLabel(post){
          const def = post && postTypeDef(post.postType);
          if (!def) return '';
          const sub = post.postSub && def.subs.find(s => s[0] === post.postSub);
          return sub ? sub[1] : def.label;
        }
        // A light check of what the writing looks like, so the picker can suggest a type. The writer always decides.
        function suggestPostType(text){
          const t = ' ' + String(text || '').toLowerCase() + ' ';
          const rules = [
            ['academic', 'essay',    ['essay', 'thesis statement', 'in conclusion', 'this essay', 'argue that']],
            ['academic', 'report',   ['lab report', 'report on', 'assignment report']],
            ['academic', 'case',     ['case study']],
            ['academic', 'review',   ['literature review', 'review of the literature']],
            ['research', 'paper',    ['research paper', 'abstract', 'methodology', 'hypothesis', 'literature']],
            ['research', 'findings', ['findings', 'results show', 'data shows', 'respondents', 'regression']],
            ['research', 'proposal', ['research proposal', 'proposal']],
            ['research', 'survey',   ['survey', 'questionnaire']],
            ['article',  'opinion',  ['in my opinion', 'i believe', 'opinion', 'we should']],
            ['article',  'explainer',['explained', 'what is ', 'how does', 'why ']],
            ['article',  'interview',['interview', 'we sat down with']],
            ['tips',     '',         ['study tips', 'tips for', 'how to study', 'revision', 'exam tips', 'how to pass']],
            ['news',     '',         ['announce', 'announcement', 'breaking', 'notice', 'election', 'happening on campus', 'event on', 'registration opens', 'deadline']],
            ['life',     '',         ['hostel', 'campus life', 'roommate', 'fresher', 'canteen', 'weekend']]
          ];
          let best = null, bestScore = 0;
          rules.forEach(r => {
            const n = r[2].reduce((a, w) => a + (t.indexOf(w) > -1 ? 1 : 0), 0);
            if (n > bestScore) { bestScore = n; best = r; }
          });
          return best ? { type: best[0], sub: best[1] } : null;
        }

        // Splits a caption into a headline (first line / first sentence, hashtags removed)
        // and the rest of the text, shown only on the story page
        function newsCaptionParts(post){
          const raw = String((post && post.body) || '').replace(/\r/g, '').trim();
          // Posts written with the headline box: body is "headline, then paragraphs"
          if (post && typeof post.headline === 'string' && post.headline.trim()) {
            const nl0 = raw.indexOf('\n');
            return { head: post.headline.trim(), rest: nl0 > -1 ? raw.slice(nl0 + 1).trim() : '' };
          }
          if (!raw) return { head: '', rest: '' };
          let first = raw, rest = '';
          const nl = raw.indexOf('\n');
          if (nl > -1) { first = raw.slice(0, nl).trim(); rest = raw.slice(nl + 1).trim(); }
          if (first.length > 130) {
            const cut = first.slice(0, 130);
            const m = /[.!?](?=\s)/.exec(cut);
            let end = (m && m.index >= 24) ? m.index + 1 : cut.lastIndexOf(' ');
            if (end < 40) end = 130;
            const tail = first.slice(end).trim();
            first = first.slice(0, end).trim();
            if (!/[.!?]$/.test(first)) first += '…';
            rest = (tail ? tail + (rest ? '\n' + rest : '') : rest).trim();
          }
          let head = first.replace(/(^|\s)#[A-Za-z0-9_]{1,50}\b/g, ' ').replace(/\s+/g, ' ').trim();
          if (!head) head = first;
          return { head, rest };
        }
        function newsKind(post){
          if (!post || !post.mediaHtml) return 'text';
          return postMediaKind(post) === 'video' ? 'video' : 'photo';
        }
        function newsCategory(post){
          const ptl = postTypeLabel(post);
          if (ptl) return ptl;
          const mw = post && typeof post.mainWord === 'string' ? post.mainWord.trim() : '';
          if (mw) return mw.charAt(0).toUpperCase() + mw.slice(1);
          const tags = postHashtags(post);
          if (tags.length) return tags[0].charAt(0).toUpperCase() + tags[0].slice(1);
          return '';
        }
        function newsAuthorName(post){
          return escapeHtml(post.mine ? (profileData.name || post.name) : post.name) || 'Stittch member';
        }
        function newsHeadline(post){
          const p = newsCaptionParts(post);
          if (p.head) return escapeHtml(p.head);
          return '';
        }
        function newsMediaItems(post){
          const out = [];
          if (!post || !post.mediaHtml) return out;
          const re = /<(img|video)[^>]*\ssrc="([^"]+)"/gi;
          let m;
          while ((m = re.exec(post.mediaHtml))) out.push({ url: m[2], isVideo: m[1].toLowerCase() === 'video' });
          return out;
        }
        function newsAvatarHtml(post, size){
          const photo = post.mine ? profileData.photo : post.photo;
          const inner = photo
            ? `<img alt="Profile photo" src="${photo}" class="fn-av-img" onerror="this.style.display='none'">`
            : avFace(post.mine ? avMe() : post.name, post.avatarIcon, 'w-3 h-3 text-gray-600');
          return `<span class="fn-av ${photo ? '' : (post.avatarBg || 'bg-gray-100')}" style="width:${size}px;height:${size}px;" onclick="event.stopPropagation(); openPersonProfileForPost(${post.id})">${inner}</span>`;
        }
        const NEWS_PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
        const NEWS_DOTS_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.35" fill="currentColor" stroke="none"/></svg>';
        function newsSetDur(v){
          try {
            const box = v.closest('.fn-th, .fn-lead-img');
            const el = box && box.querySelector('.fn-dur');
            if (!el || !isFinite(v.duration)) return;
            const s = Math.round(v.duration);
            el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
            el.style.display = 'block';
          } catch (e) {}
        }
        // Picture / first video frame for a story (never autoplays)
        function newsThumbInner(post){
          if (post.uploading) return '<div class="fn-pulse"></div>';
          const items = newsMediaItems(post);
          if (!items.length) return '';
          const first = items[0];
          const poster = (post.mediaHtml.match(/\sposter="([^"]+)"/i) || [])[1];
          let media;
          if (first.isVideo) {
            media = poster
              ? `<img alt="Video cover" src="${poster}" decoding="async" onerror="this.style.opacity=0">`
              : `<video src="${first.url}#t=0.1" preload="metadata" muted playsinline disablePictureInPicture tabindex="-1" onloadedmetadata="newsSetDur(this)"></video>`;
          } else {
            media = `<img alt="Image" src="${first.url}" decoding="async" loading="lazy" onerror="this.style.opacity=0">`;
          }
          return media
            + (first.isVideo ? `<span class="fn-play">${NEWS_PLAY_SVG}</span><span class="fn-dur"></span>` : '');
        }
        const NEWS_EYE_SVG = '<svg viewBox="0 0 24 24" class="fn-ic" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
        function newsViewsHtml(post, big){
          const svg = Icon('eye', big ? 'fn-ic fn-ic-lg' : 'fn-ic');
          return `<span class="fn-stat text-gray-500" aria-label="Views">${svg}<span id="view-inline-count-${post.id}">${formatCount(post.views || 0)}</span></span>`;
        }
        function newsStatButtons(post){
          return `
            <button type="button" id="like-btn-${post.id}" class="like-tap fn-stat ${post.liked ? 'post-liked' : 'text-gray-500'}" onclick="event.stopPropagation(); toggleLike(${post.id})" aria-label="Like">
              <span id="like-icon-${post.id}" class="fn-ico">${likeIconHtml(post.liked, 'fn-ic')}</span><span id="like-inline-count-${post.id}">${formatCount(post.likes)}</span>
            </button>
            <button type="button" class="fn-stat text-gray-500" onclick="event.stopPropagation(); openComments(${post.id})" aria-label="Comments">
              <span class="cm-ic-fill">${postLineIcon('comment', 'fn-ic')}</span><span class="cm-ic-outline">${postLineIcon('comment', 'fn-ic')}</span><span id="comment-inline-count-${post.id}">${formatCount(post.comments)}</span>
            </button>
            ${newsViewsHtml(post, false)}`;
        }
        function newsConnectHtml(post){
          if (!isPostAuthorStranger(post)) return '';
          return post.connectRequestSent
            ? `<button type="button" class="fn-connect fn-connect-sent" onclick="event.stopPropagation(); cancelConnectWithPoster(${post.id})">Requested</button>`
            : `<button type="button" class="fn-connect" onclick="event.stopPropagation(); connectWithPoster(${post.id})">Connect</button>`;
        }
        function newsDataAttrs(post, lead){
          const tags = postHashtags(post).join(' ');
          const q = escapeHtml(((post.mine ? (profileData.name || post.name) : post.name) || '') + ' ' + (post.body || '') + ' ' + newsCategory(post)).toLowerCase();
          const eng = (Number(post.likes) || 0) + (Number(post.comments) || 0) + (Number(post.reposts) || 0);
          const age = Date.now() - (Number(post.id) || 0);
          const topic = (typeof post.mainWord === 'string' ? post.mainWord.trim().toLowerCase() : '').replace(/[^a-z0-9]+/g, '-');
          const flags = [
            (Number(post.id) > 0 && age < 86400000) ? 'today' : '',
            eng > 0 ? 'popular' : '',
            postIsVerified(post) ? 'verified' : '',
            (Number(post.comments) || 0) > 0 ? 'discussed' : '',
            (!post.mine && !isPostAuthorStranger(post)) ? 'network' : '',
            post.saved ? 'saved' : '',
            post.mine ? 'mine' : ''
          ].filter(Boolean).join(' ');
          return `data-fn-post="1" data-kind="${newsKind(post)}" data-type="${escapeHtml(post.postType || '')}" data-sub="${escapeHtml(post.postSub || '')}" data-tags="${escapeHtml(tags)}" data-flags="${flags}" data-topic="${escapeHtml(topic)}" data-q="${q}" ${lead ? 'data-lead="1"' : ''}`;
        }
        // ---- Desktop news layout helpers (time column, snippet, day headings). Hidden on phones by CSS. ----
        function newsClock(post){
          const t = Number(post && post.id);
          if (!(t > 0)) return '';
          const d = new Date(t);
          if (isNaN(d.getTime())) return '';
          return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
        }
        function newsDayKey(post){
          const t = Number(post && post.id);
          if (!(t > 0)) return 'older';
          const d = new Date(t);
          return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
        }
        function newsDayLabel(post){
          const t = Number(post && post.id);
          if (!(t > 0)) return 'Earlier';
          const d = new Date(t);
          const full = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
          const now = new Date();
          const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
          const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
          if (same(d, now)) return 'Today \u00b7 ' + full;
          if (same(d, y)) return 'Yesterday \u00b7 ' + full;
          return full + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '');
        }
        // One or two lines of the story under the headline (the text after the headline)
        function newsSnippet(post){
          const p = newsCaptionParts(post);
          let t = String(p.rest || '').replace(/(^|\s)#[A-Za-z0-9_]{1,50}\b/g, ' ').replace(/\s+/g, ' ').trim();
          if (!t) return '';
          if (t.length > 170) {
            const cut = t.slice(0, 170);
            const sp = cut.lastIndexOf(' ');
            t = cut.slice(0, sp > 100 ? sp : 170).replace(/[,;:\s]+$/, '') + '\u2026';
          }
          return escapeHtml(t);
        }
        function feedNewsRowHTML(post){
          const open = post.uploading ? '' : `onclick="openStoryArticle(${post.id})"`;
          const thumb = newsThumbInner(post);
          return `
            <article id="post-${post.id}" class="fn-row" ${newsDataAttrs(post, false)} data-day="${newsDayKey(post)}" ${open}>
              <div class="fn-rt">
                ${newsCategory(post) ? `<div class="fn-cat-d">${escapeHtml(newsCategory(post))}</div>` : ''}
                <div class="fn-by">${newsAvatarHtml(post, 18)}<span class="fn-name">${newsAuthorName(post)}</span>${postIsVerified(post) ? verifiedBadge() : ''}${newsConnectHtml(post)}<span class="fn-sp"></span><button type="button" class="fn-dots" onclick="event.stopPropagation(); togglePostMenu(${post.id})" aria-label="Post menu">${NEWS_DOTS_SVG}</button></div>
                ${newsHeadline(post) ? `<h3 class="fn-hl">${newsHeadline(post)}</h3>` : ''}
                ${newsSnippet(post) ? `<p class="fn-snip">${newsSnippet(post)}</p>` : ''}
                <div class="fn-meta">${newsCategory(post) ? `<span class="fn-cat">${escapeHtml(newsCategory(post))}</span><span>·</span>` : ''}<span>${post.uploading ? 'Posting…' : formatPostTimeAgo(post)}</span><span class="fn-sp"></span>${newsStatButtons(post)}</div>
              </div>
              ${thumb ? `<div class="fn-th">${thumb}</div>` : ''}
            </article>`;
        }
        // Desktop Top story: headline + a few lines of the story on the left, up to three pictures on the right.
        // Hidden on phones by CSS (they keep the single big picture).
        function newsLeadPicsHTML(post){
          const items = newsMediaItems(post).slice(0, 3);
          if (!items.length) return '';
          const poster = (post.mediaHtml.match(/\sposter="([^"]+)"/i) || [])[1];
          const cells = items.map((it, i) => it.isVideo
            ? `<div class="fn-ld-pic">${(i === 0 && poster) ? `<img alt="Video cover" src="${poster}" decoding="async" onerror="this.style.opacity=0">` : `<video src="${it.url}#t=0.1" preload="metadata" muted playsinline disablePictureInPicture tabindex="-1"></video>`}<span class="fn-play">${NEWS_PLAY_SVG}</span></div>`
            : `<div class="fn-ld-pic"><img alt="Image" src="${it.url}" decoding="async" loading="lazy" onerror="this.style.opacity=0"></div>`).join('');
          return `<div class="fn-ld-pics fn-n${items.length}">${cells}</div>`;
        }
        function newsLeadDeskHTML(post){
          const cat = newsCategory(post);
          const snip = newsSnippet(post);
          const pics = newsLeadPicsHTML(post);
          return `<div class="fn-lead-d${pics ? '' : ' fn-nopics'}">
              <div class="fn-ld-txt">
                ${cat ? `<div class="fn-ld-cat">${escapeHtml(cat)}</div>` : ''}
                ${newsHeadline(post) ? `<h2 class="fn-ld-h">${newsHeadline(post)}</h2>` : ''}
                ${snip ? `<p class="fn-ld-snip">${snip}</p>` : ''}
                <div class="fn-ld-by"><span>${newsAuthorName(post)}</span><i></i><span>${formatPostTimeAgo(post)}</span></div>
              </div>
              ${pics}
            </div>`;
        }
        function feedNewsLeadHTML(post){
          const cat = newsCategory(post);
          return `
            <article id="post-${post.id}" class="fn-lead" ${newsDataAttrs(post, true)} onclick="openStoryArticle(${post.id})">
              ${newsLeadDeskHTML(post)}
              ${cat ? `<div class="fn-cat fn-cat-up">${escapeHtml(cat)}</div>` : ''}
              ${newsHeadline(post) ? `<h2 class="fn-lead-h">${newsHeadline(post)}</h2>` : ''}
              ${newsSnippet(post) ? `<p class="fn-lead-snip">${newsSnippet(post)}</p>` : ''}
              <div class="fn-lead-by">${newsAvatarHtml(post, 20)}<span class="fn-name">${newsAuthorName(post)}</span>${postIsVerified(post) ? verifiedBadge() : ''}${newsConnectHtml(post)}<span class="fn-bar"></span><span class="fn-when">${formatPostTimeAgo(post)}</span><span class="fn-sp"></span><button type="button" class="fn-dots" onclick="event.stopPropagation(); togglePostMenu(${post.id})" aria-label="Post menu">${NEWS_DOTS_SVG}</button></div>
              <div class="fn-lead-img">${newsThumbInner(post)}</div>
              <div class="fn-lead-stats">${newsStatButtons(post)}</div>
            </article>`;
        }
        function feedNewsItemHTML(post, asLead){ return asLead ? feedNewsLeadHTML(post) : feedNewsRowHTML(post); }

        // The most liked recent post with a picture or video is the one Top story; everything else is the Latest list
        const NEWS_TOP_COUNT = 1;
        function newsPickLeads(posts){
          const allCand = posts.filter(p => !p.uploading && newsMediaItems(p).length);
          if (!allCand.length) return [];
          // Top stories need a real headline, so a picture-only post can't headline the page; if
          // nothing has a headline yet, fall back to everything so the section is never blank
          const headed = allCand.filter(p => newsCaptionParts(p).head);
          const cand = headed.length ? headed : allCand;
          const weekAgo = Date.now() - 7 * 86400000;
          const recent = cand.filter(p => !(Number(p.id) > 0) || Number(p.id) >= weekAgo);
          const pool = recent.length ? recent : cand;
          return pool.slice().sort((a, b) => ((b.likes || 0) - (a.likes || 0)) || ((Number(b.id) || 0) - (Number(a.id) || 0))).slice(0, NEWS_TOP_COUNT);
        }
        function newsLeadStripScroll(el){
          const card = el.querySelector('.fn-lead:not(.fn-hide)');
          if (!card) return;
          const step = card.getBoundingClientRect().width + 12;
          const i = Math.max(0, Math.min(el.querySelectorAll('.fn-lead').length - 1, Math.round(el.scrollLeft / step)));
          const dots = el.parentNode.querySelectorAll('.fn-dot');
          dots.forEach((d, n) => d.classList.toggle('on', n === i));
        }
        function feedNewsSig(posts){
          return posts.map(p => [p.id, p.postType || '', p.postSub || '', p.uploading ? 1 : 0, (p.body || '').length, (p.mediaHtml || '').length, p.saved ? 1 : 0, postIsVerified(p) ? 1 : 0, p.connectRequestSent ? 1 : 0, isPostAuthorStranger(p) ? 1 : 0].join(':')).join('|');
        }
        function feedNewsBodyHTML(posts){
          const leads = newsPickLeads(posts);
          const rest = posts.filter(p => leads.indexOf(p) === -1).sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
          const chips = [['all', 'All']];
          // Four simple pills. Each one gathers the smaller kinds of post (see NEWS_GROUPS), so nothing is hidden from the feed
          NEWS_GROUPS.forEach(g => chips.push(['type:' + g[0], g[1]]));
          // The main word is not a pill: it is a hashtag on the post (see postHashtags), so people find it by searching
          // Hashtags (including main words) are not pills: they live in the system for search and hashtag feeds
          // If the pill you had picked is gone (say you unsaved your last saved story), go back to All
          if (!chips.some(c => c[0] === feedNewsFilter) && !/^(photo|video|text)$/.test(feedNewsFilter)) feedNewsFilter = 'all';
          return `
            <div class="fn-chips no-scrollbar">${chips.map(c => `<button type="button" class="filter-pill fn-fp${feedNewsFilter === c[0] ? ' on' : ''}" data-f="${escapeHtml(c[0])}" onclick="newsFeedSetFilter(this.getAttribute('data-f'))">${escapeHtml(c[1])}</button>`).join('')}</div>
            <div class="fn-kindline" id="fn-kindline" style="display:none;"><button type="button" class="fk-name" onclick="openNewsKindSheet()" aria-haspopup="menu"><span aria-live="polite"></span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>
            <div class="fn-chips fn-subchips no-scrollbar" id="fn-subchips" style="display:none;"></div>
            ${leads.length ? `<div class="fn-leadwrap"><div class="fn-sec"><h3>Top story</h3></div><div class="fn-leadstrip no-scrollbar${leads.length === 1 ? ' fn-single' : ''}" onscroll="newsLeadStripScroll(this)">${leads.map(feedNewsLeadHTML).join('')}</div>${leads.length > 1 ? `<div class="fn-dots-row">${leads.map((l, n) => `<span class="fn-dot${n === 0 ? ' on' : ''}"></span>`).join('')}</div>` : ''}</div>` : ''}
            ${rest.length ? `<div class="fn-sec fn-sec-latest"><h3>Latest</h3></div>` : ''}
            ${rest.length ? `<h2 class="fn-pagetitle">Latest</h2>` : ''}
            ${(() => { let last = null; return rest.map(p => { const k = p.uploading ? newsDayKey({ id: Date.now() }) : newsDayKey(p); const head = k !== last ? `<div class="fn-day" data-day="${k}">${escapeHtml(newsDayLabel(p.uploading ? { id: Date.now() } : p))}</div>` : ''; last = k; return head + feedNewsRowHTML(p); }).join(''); })()}
            <div class="fn-empty" style="display:none;">No stories match yet.</div>`;
        }
        // Story page: the back arrow and the three dots slide away when you scroll down and come back when you scroll up
        function storyTopBarScroll(el){
          try {
            const top = el.closest('.sa-root') && el.closest('.sa-root').querySelector('.sa-top');
            if (!top) return;
            const y = el.scrollTop;
            const last = el.__lastY == null ? y : el.__lastY;
            const d = y - last;
            if (y < 60) top.classList.remove('sa-top-hide');
            else if (d > 6) top.classList.add('sa-top-hide');
            else if (d < -6) top.classList.remove('sa-top-hide');
            el.__lastY = y;
          } catch (e) {}
        }
        function newsFeedApplyFilters(){
          const list = document.getElementById('feed-list');
          if (!list) return;
          const q = (feedNewsQuery || '').trim().toLowerCase();
          const f = feedNewsFilter;
          let shown = 0;
          list.querySelectorAll('[data-fn-post]').forEach(el => {
            const kind = el.getAttribute('data-kind');
            const tags = (el.getAttribute('data-tags') || '').split(' ');
            let ok = true;
            const flags = (el.getAttribute('data-flags') || '').split(' ');
            if (f === 'photo' || f === 'video' || f === 'text') ok = kind === f;
            else if (f === 'today' || f === 'verified' || f === 'discussed' || f === 'popular' || f === 'network' || f === 'saved' || f === 'mine') ok = flags.indexOf(f) > -1;
            else if (f.indexOf('type:') === 0) {
              ok = newsGroupOf(el.getAttribute('data-type') || '') === f.slice(5);
              if (ok && feedNewsSub) ok = (el.getAttribute('data-sub') || '') === feedNewsSub;
            }
            else if (f.indexOf('topic:') === 0) ok = (el.getAttribute('data-topic') || '') === f.slice(6);
            else if (f.indexOf('tag:') === 0) ok = tags.indexOf(f.slice(4)) > -1;
            if (ok && q) ok = (el.getAttribute('data-q') || '').indexOf(q) > -1;
            el.classList.toggle('fn-hide', !ok);
            if (ok) shown++;
          });
          const lw = list.querySelector('.fn-leadwrap');
          if (lw) { lw.style.display = lw.querySelectorAll('[data-fn-post]:not(.fn-hide)').length ? '' : 'none'; }
          list.querySelectorAll('.fn-day').forEach(h => {
            const k = h.getAttribute('data-day');
            const any = Array.prototype.some.call(list.querySelectorAll('.fn-row[data-day]'), r => r.getAttribute('data-day') === k && !r.classList.contains('fn-hide'));
            h.style.display = any ? '' : 'none';
          });
          const pt = list.querySelector('.fn-pagetitle');
          if (pt) pt.style.display = list.querySelectorAll('.fn-row:not(.fn-hide)').length ? '' : 'none';
          const lh = list.querySelector('.fn-sec-latest');
          if (lh) lh.style.display = list.querySelectorAll('.fn-row:not(.fn-hide)').length ? '' : 'none';
          const empty = list.querySelector('.fn-empty');
          if (empty) empty.style.display = shown ? 'none' : '';
          list.querySelectorAll('.fn-fp:not(.fn-sub)').forEach(c => c.classList.toggle('on', c.getAttribute('data-f') === f));
          // Second row of pills under Academic / Research / Articles: Essay, Report, Research paper, Opinion...
          const subRow = list.querySelector('#fn-subchips');
          const kinds = newsKindDef();
          // Phone: a line under the pills names the kind you are reading, and opens a drop menu of the others
          const line = list.querySelector('#fn-kindline');
          if (line) {
            line.classList.toggle('show', !!kinds);
            if (kinds) {
              const now = newsKindChoices(kinds).find(c => c[0] === feedNewsSub);
              line.querySelector('.fk-name span').textContent = now ? now[1] : '';
            }
          }
          if (subRow) {
            const def = kinds;
            if (def && def.subs.length) {
              subRow.style.display = '';
              subRow.innerHTML = [['', 'All ' + def.pill.toLowerCase()]].concat(def.subs).map(c => `<button type="button" class="filter-pill fn-fp fn-sub${feedNewsSub === c[0] ? ' on' : ''}" onclick="newsFeedSetSub('${c[0]}')">${escapeHtml(c[1])}</button>`).join('');
            } else {
              subRow.style.display = 'none';
              subRow.innerHTML = '';
            }
          }
        }
        // The group you are looking at, if it has smaller kinds to choose from (Academic, Articles)
        function newsKindDef(){
          const def = String(feedNewsFilter).indexOf('type:') === 0 ? postTypeDef(feedNewsFilter.slice(5)) : null;
          return def && def.subs.length ? def : null;
        }
        function newsKindChoices(def){ return [['', 'All ' + def.pill.toLowerCase()]].concat(def.subs); }
        function closeNewsKindSheet(){ const m = document.getElementById('fn-kinds'); if (m) m.remove(); }
        function openNewsKindSheet(){
          closeNewsKindSheet();
          const def = newsKindDef();
          if (!def) return;
          const w = document.createElement('div');
          w.id = 'fn-kinds'; w.className = 'fn-kinds';
          w.innerHTML = '<div class="fk-bg" onclick="closeNewsKindSheet()" ontouchmove="event.preventDefault()"></div><div class="fk-sheet" role="menu"><i class="fk-grab"></i>' +
            newsKindChoices(def).map(c => `<button type="button" role="menuitemradio" aria-checked="${feedNewsSub === c[0]}" class="${feedNewsSub === c[0] ? 'on' : ''}" onclick="closeNewsKindSheet();newsFeedSetSub('${c[0]}')"><span>${escapeHtml(c[1])}</span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg></button>`).join('') + '</div>';
          document.body.appendChild(w);
        }
        function newsFeedSetFilter(f){ if ((f || 'all') !== feedNewsFilter) feedNewsSub = ''; feedNewsFilter = f || 'all'; newsFeedApplyFilters(); }
        function newsFeedSetSub(sub){ feedNewsSub = sub || ''; newsFeedApplyFilters(); }
        function newsFeedSearch(v){ feedNewsQuery = v || ''; newsFeedApplyFilters(); newsPeopleResultsRender(); }
        // The one search bar in the top strip: on Home it filters the feed AND lists matching
        // people (with Connect); on any other tab it opens Discover as before
        function topSearchFocus(el){
          if (typeof currentTab !== 'undefined' && currentTab !== 0) {
            if (el && el.blur) el.blur();
            openOverlay('discover');
          } else if (typeof discoverPeopleLoaded !== 'undefined' && !discoverPeopleLoaded && typeof loadDiscoverPeople === 'function') {
            loadDiscoverPeople();
          }
        }
        function topSearchInput(v){
          if (typeof currentTab !== 'undefined' && currentTab !== 0) return;
          newsFeedSearch(v);
        }
        function newsPeopleResultsRender(){
          const box = document.getElementById('feed-people-results');
          if (!box) return;
          const q = (feedNewsQuery || '').trim().toLowerCase();
          const strip = document.getElementById('story-strip');
          if (strip && strip.parentNode) strip.parentNode.style.display = q ? 'none' : '';
          if (!q) { box.innerHTML = ''; return; }
          if (!discoverPeopleLoaded) {
            box.innerHTML = '<div class="fn-people"><div class="fn-sec"><h3>People</h3></div><div class="fn-people-empty">Looking for people...</div></div>';
            if (typeof loadDiscoverPeople === 'function') loadDiscoverPeople();
            return;
          }
          const hits = (discoverPeople || []).filter(p =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.sub || '').toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q.replace(/^@/, ''))
          ).slice(0, 6);
          if (!hits.length) { box.innerHTML = ''; return; }
          box.innerHTML = `<div class="fn-people"><div class="fn-sec"><h3>People</h3></div>${hits.map(p => personCard(p)).join('')}</div>`;
        }
        // ---- Story page (reading a story): media on top, headline, byline, text, comments ----
        function storyToggleSave(id){
          if (blockedWhileShowingCachedFeed()) return;
          PostsAPI.toggleSave(id).then(post => {
            if (!post) return;
            forEachById('story-save-' + id, btn => {
              btn.classList.toggle('on', !!post.saved);
              btn.innerHTML = Icon(post.saved ? 'bookmark' : 'bookmarkOutline', 'w-5 h-5');
              // Same pop the like and repost buttons do
              btn.classList.remove('like-pop', 'like-unpop');
              void btn.offsetWidth;
              btn.classList.add(post.saved ? 'like-pop' : 'like-unpop');
              setTimeout(() => btn.classList.remove('like-pop', 'like-unpop'), 650);
            });
            if (typeof renderSavedItemsOverlay === 'function') renderSavedItemsOverlay();
            if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          });
        }
        function storyHeroScroll(el){
          const n = el.children.length;
          const badge = el.parentNode && el.parentNode.querySelector('.sa-n');
          if (!badge || !el.clientWidth) return;
          badge.textContent = String(Math.round(el.scrollLeft / el.clientWidth) + 1);
        }
        const NEWS_LISTEN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3.5" y="14" width="4" height="6.5" rx="1.6"/><rect x="16.5" y="14" width="4" height="6.5" rx="1.6"/></svg>';
        function storyHeroTap(id, i, isVideo, el){
          if (!isVideo || !el) return;
          const v = el.querySelector('video');
          if (!v) return;
          const badge = el.querySelector('.sa-slide-play');
          if (v.paused) {
            v.muted = false;
            const pr = v.play();
            if (pr && pr.catch) pr.catch(() => { v.muted = true; v.play().catch(() => {}); });
            if (badge) badge.style.display = 'none';
          } else {
            v.pause();
            if (badge) badge.style.display = '';
          }
        }
        function storyReadMinutes(post){
          const words = String(post.body || '').trim().split(/\s+/).filter(Boolean).length;
          return Math.max(1, Math.round(words / 200));
        }
        function storyDateLabel(post){
          const t = Number(post.id);
          const d = t > 0 ? new Date(t) : null;
          if (!d || isNaN(d.getTime())) return formatPostTimeAgo(post);
          return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        }
        // News-style comment block under a story: count, a "Join the conversation" bar, the latest comments laid out like a
        // news site's reader comments, and a link to the full thread
        function storyCommentsSectionHTML(post, comments){
          const total = Number(post.comments) || 0;
          const me = (typeof profileData !== 'undefined' && profileData) ? profileData : {};
          const myPhoto = (typeof photoIsReady === 'function' ? photoIsReady(me.photo) : !!me.photo) ? me.photo : null;
          const av = (photo, cls, nm) => `<span class="sa-cs-av${cls ? ' ' + cls : ''}">${photo ? `<img src="${photo}" alt="" onerror="this.remove()">` : avFace(nm, 'user', 'w-4 h-4')}</span>`;
          // The same rows as the comment sheet, so a comment can be liked and replied to right here
          const items = comments.length ? commentsListInnerHTML(post, 3) : '';
          const threads = normalizeComments(post).filter(c => !c.parentKey).length;
          return `
            <section class="sa-cs" id="story-comments-${post.id}">
              <div class="sa-cs-h"><h3>Comments</h3>${total > 0 ? `<span class="sa-cs-n">${total}</span>` : ''}</div>
              <button type="button" class="sa-cs-bar" onclick="openComments(${post.id})">${av(myPhoto)}<span class="sa-cs-ph">Join the conversation&hellip;</span><span class="sa-cs-go">${postLineIcon('comment', 'fn-ic')}</span></button>
              ${items ? `<div class="sa-cs-list">${items}</div>` : `<div class="sa-cs-empty">No comments yet. Be the first to share your view.</div>`}
              ${threads > 3 ? `<button type="button" class="sa-cs-all" id="comment-count-${post.id}" onclick="openComments(${post.id})">View all ${total} comments</button>` : ''}
            </section>`;
        }
        // Redraws the comments under an open story after a like, a reply or a new comment (only when something changed)
        function refreshStoryComments(post){
          if (!post) return;
          forEachById('story-comments-' + post.id, el => {
            const html = storyCommentsSectionHTML(post, normalizeComments(post).filter(c => !c.parentKey).slice(-3));
            const t = document.createElement('template'); t.innerHTML = html.trim();
            const fresh = t.content.firstElementChild;
            if (fresh && fresh.innerHTML !== el.innerHTML) el.replaceWith(fresh);
          });
        }
        function storyArticleHTML(post){
          const parts = newsCaptionParts(post);
          const media = newsMediaItems(post);
          const hasHero = media.length > 0;
          const tags = postHashtags(post);
          const comments = normalizeComments(post).filter(c => !c.parentKey).slice(-3);
          const paras = String(parts.rest || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
          const body = para => renderPostBodyHtml({ body: para, taggedUsers: post.taggedUsers });
          // Posts written as a story keep their paragraphs and pictures in order, like a news article
          const useBlocks = Array.isArray(post.blocks) && post.blocks.length > 0 && hasHero;
          const stand = (!useBlocks && paras.length > 1) ? paras.shift() : '';
          let leadPending = true;
          const blocksHtml = useBlocks ? post.blocks.map(b => {
            if (!b) return '';
            if (b.t === 'p') { if (!b.text) return ''; const lead = leadPending; leadPending = false; return `<p class="sa-p${lead ? ' sa-lead' : ''}">${body(b.text)}</p>`; }
            if (b.t === 'm') {
              const it = media[b.i];
              if (!it) return '';
              return `<figure class="sa-fig">
                <div class="sa-fig-m" onclick="storyHeroTap(${post.id}, ${b.i}, ${it.isVideo ? 'true' : 'false'}, this)">${it.isVideo
                  ? `<video class="sa-fig-el" src="${it.url}#t=0.1" muted playsinline preload="metadata" disablePictureInPicture tabindex="-1"></video><span class="sa-slide-play">${NEWS_PLAY_SVG}</span>`
                  : `<img class="sa-fig-el" src="${it.url}" decoding="async" loading="lazy" alt="">`}</div>
                ${b.cap ? `<figcaption class="sa-cap">${escapeHtml(b.cap)}</figcaption>` : ''}
              </figure>`;
            }
            return '';
          }).join('') : '';
          const hero = (hasHero && !useBlocks) ? `
            <div class="sa-hero-wrap">
              <div class="sa-hero no-scrollbar" onscroll="storyHeroScroll(this)">${media.map((it, i) => `<div class="sa-slide" onclick="storyHeroTap(${post.id}, ${i}, ${it.isVideo ? 'true' : 'false'}, this)">${it.isVideo
                ? `<video class="sa-media sa-video" src="${it.url}#t=0.1" muted playsinline preload="metadata" disablePictureInPicture tabindex="-1"></video><span class="sa-slide-play">${NEWS_PLAY_SVG}</span>`
                : `<img alt="Post image" class="sa-media" src="${it.url}" decoding="async">`}</div>`).join('')}</div>
              ${media.length > 1 ? `<span class="fn-count sa-n">1</span>` : ''}
            </div>` : '';
          const saveIcon = Icon(post.saved ? 'bookmark' : 'bookmarkOutline', 'w-5 h-5');
          const acts = `
            <div class="sa-nacts" onclick="event.stopPropagation()">
              <button type="button" class="sa-nact" onclick="openShare(${post.id})" aria-label="Share">${postLineIcon('share', 'fn-ic')}<span>Share</span></button>
              <button type="button" class="sa-nact" onclick="openComments(${post.id})" aria-label="Comment"><span class="cm-ic-fill">${postLineIcon('comment', 'fn-ic')}</span><span class="cm-ic-outline">${postLineIcon('comment', 'fn-ic')}</span><span>Comment</span></button>
              <span class="fn-sp"></span>
              <button type="button" id="like-btn-${post.id}" class="like-tap sa-nact ${post.liked ? 'post-liked' : ''}" onclick="toggleLike(${post.id})" aria-label="Like"><span id="like-icon-${post.id}">${likeIconHtml(post.liked, 'fn-ic')}</span><span id="like-inline-count-${post.id}">${formatCount(post.likes)}</span></button>
              <button type="button" id="repost-btn-${post.id}" class="like-tap sa-nact ${post.reposted ? 'sa-green' : ''}" onclick="toggleRepost(${post.id})" aria-label="Repost"><span id="repost-icon-${post.id}">${postLineIcon('repost', 'fn-ic')}</span></button>
              <button type="button" id="story-save-${post.id}" class="like-tap save-tap sa-nact sa-save${post.saved ? ' on' : ''}" onclick="storyToggleSave(${post.id})" aria-label="Save">${saveIcon}</button>
            </div>`;
          return `
            <div class="sa-root sa-news" id="story-${post.id}">
              <div class="sa-top sa-top-light">
                <button type="button" class="sa-glass" onclick="overlayGoBack()" aria-label="Back">${IconBold('back','w-5 h-5')}</button>
                <span class="fn-sp"></span>
                <button type="button" class="sa-glass" onclick="togglePostMenu(${post.id})" aria-label="Post menu">${NEWS_DOTS_SVG}</button>
              </div>
              <div class="sa-scroll no-scrollbar sa-nohero" onscroll="storyTopBarScroll(this)">
                <div class="sa-body">
                  ${newsCategory(post) ? `<div class="fn-cat fn-cat-up">${escapeHtml(newsCategory(post))}</div>` : ''}
                  ${newsHeadline(post) ? `<h1 class="sa-h">${newsHeadline(post)}</h1>` : ''}
                  ${stand ? `<p class="sa-stand">${body(stand)}</p>` : ''}
                  <div class="sa-bywrap">
                  <div class="sa-by" onclick="event.stopPropagation(); openPersonProfileForPost(${post.id})">
                    <span class="sa-by-w">By</span>
                    ${newsAvatarHtml(post, 28)}
                    <div class="sa-by-n">${newsAuthorName(post)}${postIsVerified(post) ? verifiedBadge() : ''}</div>
                    <span class="fn-sp"></span>${newsConnectHtml(post)}
                  </div>
                  <div class="sa-date"><span><span class="sa-pub">Published </span>${storyDateLabel(post)}</span><span class="fn-bar"></span><span>${storyReadMinutes(post)} min read</span></div>
                  </div>
                  ${acts}
                  ${useBlocks ? blocksHtml : hero}
                  ${!useBlocks && paras.length ? paras.map((p, i) => `<p class="sa-p${i === 0 ? ' sa-lead' : ''}">${body(p)}</p>`).join('') : ''}
                  ${tags.length ? `<div class="sa-tags">${tags.map(t => `<button type="button" onclick="openHashtagFeed('${t}')">#${escapeHtml(t)}</button>`).join('')}</div>` : ''}
                  ${storyCommentsSectionHTML(post, comments)}
                </div>
              </div>
            </div>`;
        }

        // ---- Full-screen story viewer (Instagram reels style): tap the picture/video on the story page ----
        let storyFullPostId = null;
        let storyFullDirect = false;
        function storyFullCaptionHtml(post){
          const raw = String(post.body || '').trim();
          if (!raw) return '';
          return `<div class="sf-cap" id="sf-cap-${post.id}" onclick="event.stopPropagation(); this.classList.toggle('open')"><span class="sf-cap-t">${renderPostBodyHtml(post)}</span></div>`;
        }
        function storyFullHTML(post, startIndex, noAutoplay){
          const items = newsMediaItems(post);
          const saveIcon = Icon(post.saved ? 'bookmark' : 'bookmarkOutline', 'w-7 h-7');
          const slides = items.map((it, i) => `<div class="sf-slide">${it.isVideo
            ? `<video class="sf-media" src="${it.url}" playsinline webkit-playsinline loop disablePictureInPicture preload="${(i === startIndex && !noAutoplay) ? 'auto' : 'metadata'}" onclick="storyFullToggleVideo(this)" ${(i === startIndex && !noAutoplay) ? 'onloadedmetadata="storyFullPlay(this)"' : ''}></video><span class="sf-pause">${NEWS_PLAY_SVG}</span>`
            : `<img alt="Post image" class="sf-media" src="${it.url}" decoding="async">`}</div>`).join('');
          const act = (inner, onclick, extra) => `<button type="button" class="sf-act ${extra || ''}" onclick="event.stopPropagation(); ${onclick}">${inner}</button>`;
          return `
            <div class="sf-root" id="story-full-${post.id}">
              <div class="sf-strip no-scrollbar" onscroll="storyFullScroll(this)">${slides}</div>
              <button type="button" class="cp-float-back feed-viewer-back" style="z-index:20;" onclick="event.stopPropagation(); storyFullClose(${post.id})" aria-label="Back">${IconBold('back','w-5 h-5')}</button>
              ${items.length > 1 ? `<span class="sf-count" id="sf-count">${(startIndex || 0) + 1}</span>` : ''}
              <div class="sf-side">
                ${act(`<span id="like-icon-${post.id}">${likeIconHtml(post.liked, 'fn-ic')}</span><span id="like-inline-count-${post.id}">${formatCount(post.likes)}</span>`, `toggleLike(${post.id})`, `like-tap ${post.liked ? 'post-liked' : ''}`).replace('<button type="button"', `<button id="like-btn-${post.id}" type="button"`)}
                ${act(`<span class="cm-ic-fill">${postLineIcon('comment', 'fn-ic')}</span><span class="cm-ic-outline">${postLineIcon('comment', 'fn-ic')}</span><span id="comment-inline-count-${post.id}">${formatCount(post.comments)}</span>`, `openComments(${post.id})`)}
                ${act(`<span id="repost-icon-${post.id}">${postLineIcon('repost', 'fn-ic')}</span><span id="repost-inline-count-${post.id}">${formatCount(post.reposts || 0)}</span>`, `toggleRepost(${post.id})`, `like-tap ${post.reposted ? 'sf-on-green' : ''}`).replace('<button type="button"', `<button id="repost-btn-${post.id}" type="button"`)}
                ${act(postLineIcon('share', 'fn-ic'), `openShare(${post.id})`)}
                ${act(saveIcon, `storyToggleSave(${post.id})`, 'like-tap save-tap' + (post.saved ? ' on' : '')).replace('<button type="button"', `<button id="story-save-${post.id}" type="button"`)}
                ${act(NEWS_DOTS_SVG.replace('<svg', '<svg class="fn-ic"'), `togglePostMenu(${post.id})`)}
              </div>
              <div class="sf-bottom">
                <div class="sf-by" onclick="event.stopPropagation(); openPersonProfileForPost(${post.id})">${newsAvatarHtml(post, 34)}<span class="sf-name">${newsAuthorName(post)}</span>${postIsVerified(post) ? verifiedBadge() : ''}</div>
                ${storyFullCaptionHtml(post)}
              </div>
              <button type="button" class="sf-cbar" onclick="event.stopPropagation(); openComments(${post.id})">Add comment…</button>
            </div>`;
        }
        function storyFullPlay(v){
          if (!v) return;
          try { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.muted = true; v.play().catch(() => {}); }); } catch (e) {}
        }
        function storyFullToggleVideo(v){
          if (!v) return;
          const slide = v.closest('.sf-slide');
          if (v.paused) { storyFullPlay(v); if (slide) slide.classList.remove('paused'); }
          else { v.pause(); if (slide) slide.classList.add('paused'); }
        }
        function storyFullScroll(el){
          if (!el.clientWidth) return;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          const badge = document.getElementById('sf-count');
          if (badge) badge.textContent = String(i + 1);
          Array.prototype.forEach.call(el.children, (slide, n) => {
            const v = slide.querySelector('video');
            if (!v) return;
            if (n === i) { if (!slide.classList.contains('paused')) storyFullPlay(v); }
            else { try { v.pause(); } catch (e) {} }
          });
        }

        // ---- Video reel: tapping a video post opens a vertical pager, scroll up/down to switch videos ----
        function storyReelQueue(id){
          const ids = [];
          document.querySelectorAll('#feed-list [data-fn-post]:not(.fn-hide)').forEach(el => {
            if (el.getAttribute('data-kind') !== 'video') return;
            const pid = String(el.id || '').replace(/^post-/, '');
            if (pid && findPost(pid) && ids.indexOf(pid) === -1) ids.push(pid);
          });
          if (ids.indexOf(String(id)) === -1) return [String(id)];
          return ids;
        }
        function storyReelHydrate(pager, i){
          const page = pager.children[i];
          if (!page || page.dataset.ready === '1') return;
          const post = findPost(page.dataset.pid);
          if (!post) return;
          page.innerHTML = storyFullHTML(post, 0, true);
          page.dataset.ready = '1';
        }
        function storyReelSettle(pager){
          if (!pager.clientHeight) return;
          const i = Math.max(0, Math.min(pager.children.length - 1, Math.round(pager.scrollTop / pager.clientHeight)));
          [i - 1, i, i + 1].forEach(n => storyReelHydrate(pager, n));
          Array.prototype.forEach.call(pager.children, (page, n) => {
            const vids = page.querySelectorAll('video');
            if (n !== i) { vids.forEach(v => { try { v.pause(); } catch (e) {} }); return; }
            const strip = page.querySelector('.sf-strip');
            const slideIdx = strip && strip.clientWidth ? Math.round(strip.scrollLeft / strip.clientWidth) : 0;
            const slide = strip && strip.children[slideIdx];
            const v = slide && slide.querySelector('video');
            if (v && !slide.classList.contains('paused')) storyFullPlay(v);
          });
          const pid = pager.children[i].dataset.pid;
          if (pid && String(storyFullPostId) !== String(pid)) {
            storyFullPostId = pid;
            const post = findPost(pid);
            if (post && !post.mine && !viewedThisSession.has(String(pid))) post.views = (post.views || 0) + 1;
            postViewRemote(pid);
          }
        }
        let storyReelTimer = null;
        function storyReelScroll(pager){
          clearTimeout(storyReelTimer);
          storyReelTimer = setTimeout(() => storyReelSettle(pager), 120);
        }
        function openStoryReel(id){
          const ids = storyReelQueue(id);
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const start = Math.max(0, ids.indexOf(String(id)));
          ov.style.background = '#000';
          ov.innerHTML = `<div class="sr-pager no-scrollbar" onscroll="storyReelScroll(this)">${ids.map(pid => `<section class="sr-page" data-pid="${escapeHtml(pid)}"></section>`).join('')}</div>`;
          const pager = ov.querySelector('.sr-pager');
          storyFullPostId = String(id);
          [start - 1, start + 1].forEach(n => storyReelHydrate(pager, n));
          // The tapped video starts playing on its own; its neighbours wait until you scroll to them
          const cur = pager.children[start];
          if (cur) {
            cur.innerHTML = storyFullHTML(findPost(cur.dataset.pid), 0, false);
            cur.dataset.ready = '1';
          }
          pager.scrollTop = start * pager.clientHeight;
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => storyFullClose(storyFullPostId || id, fromPopState));
        }
        function openStoryFull(id, index){
          const post = findPost(id);
          if (!post || post.uploading) return;
          const items = newsMediaItems(post);
          if (!items.length) return;
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const idx = Math.max(0, Math.min(items.length - 1, index || 0));
          ov.style.background = '#000';
          ov.innerHTML = storyFullHTML(post, idx);
          storyFullPostId = id;
          const strip = ov.querySelector('.sf-strip');
          if (strip && idx > 0) strip.scrollLeft = idx * strip.clientWidth;
          if (idx > 0 && strip) storyFullScroll(strip);
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => storyFullClose(id, fromPopState));
        }
        function storyFullClose(id, fromPopState){
          const ov = document.getElementById('overlay');
          if (ov) ov.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} });
          storyFullPostId = null;
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
          const post = findPost(id);
          if (!ov) return;
          ov.style.background = '';
          if (storyFullDirect) { storyFullDirect = false; closeOverlay(fromPopState); return; }
          if (post) ov.innerHTML = storyArticleHTML(post); else closeOverlay(fromPopState);
        }
        function openStoryArticle(id){
          const post = findPost(id);
          if (!post || post.uploading) return;
          document.querySelectorAll('#feed-list video, #post-feed-list video').forEach(v => { if (!v.paused) { try { v.pause(); } catch (e) {} } });
          if (feedVideoObserver) { feedVideoObserver.disconnect(); feedVideoObserver = null; }
          if (feedVideoPreloadObserver) { feedVideoPreloadObserver.disconnect(); feedVideoPreloadObserver = null; }
          postDetailReturnConvoId = null;
          reelSwipeEnabled = false;
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.removeAttribute('data-kind');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          activeReelPostId = null;
          const bottomNavEl = document.getElementById('bottom-nav');
          const classroomNavEl = document.getElementById('classroom-nav');
          if (bottomNavEl) bottomNavEl.style.display = 'none';
          if (classroomNavEl) classroomNavEl.style.display = 'none';
          if (!post.mine && !viewedThisSession.has(String(id))) {
            post.views = (post.views || 0) + 1;
          }
          postViewRemote(id);
          // Every story opens as a news article page; the picture or video opens full screen from there
          storyFullDirect = false;
          ov.innerHTML = storyArticleHTML(post);
        }

        function feedPost(post){
          const isStranger = isPostAuthorStranger(post);
          const showConnect = isStranger && !post.connectRequestSent;
          const showRequestSent = isStranger && post.connectRequestSent;
          // NOTE: multi-media grids use the "post-media-grid" class (see postMediaGridHtml), not
          // "post-media-carousel"
          const isVideoPost = isVideoMediaHtml(post.mediaHtml);
          const mediaAreaHtml = post.uploading ? uploadingPostMediaHtml(post.uploadCount || 1) : (post.mediaHtml || '').replace(/<img alt="Image"(?![^>]*\sdecoding=)/gi, '<img decoding="async"');
          return `
            <div class="bg-white overflow-hidden -mx-5 border-b border-gray-100" id="post-${post.id}">
              ${feedPostHeaderHtml(post, isStranger, showConnect, showRequestSent)}

              <div class="feed-media relative" ${post.uploading ? '' : `onclick="handleFeedMediaTap(event, ${post.id})"`} style="cursor:${post.uploading ? 'default' : 'pointer'};">${mediaAreaHtml}</div>

              <div class="flex items-center justify-between px-3.5 pt-3 text-gray-800">
                <button onclick="toggleLike(${post.id})" id="like-btn-${post.id}" class="like-tap p-1 -ml-1 flex items-center gap-1 ${post.liked ? `text-[${NAVY}] post-liked` : 'text-gray-500'}">
                  <span id="like-icon-${post.id}">${likeIconHtml(post.liked, 'w-[18px] h-[18px]')}</span>
                  <span class="text-[12px]" style="color:inherit" id="like-inline-count-${post.id}">${formatCount(post.likes)}</span>
                </button>
                <button onclick="openComments(${post.id})" id="comment-btn-${post.id}" class="p-1 flex items-center gap-1 text-gray-500">
                  <span class="cm-ic-fill">${postLineIcon('comment')}</span><span class="cm-ic-outline">${postLineIcon('comment')}</span>
                  <span class="text-[12px]" id="comment-inline-count-${post.id}">${formatCount(post.comments)}</span>
                </button>
                <button onclick="toggleRepost(${post.id})" id="repost-btn-${post.id}" class="like-tap p-1 flex items-center gap-1 ${post.reposted ? 'text-emerald-600' : 'text-gray-500'}">
                  <span id="repost-icon-${post.id}">${postLineIcon('repost')}</span>
                  <span class="text-[12px]" id="repost-inline-count-${post.id}">${formatCount(post.reposts)}</span>
                </button>
                <button onclick="openShare(${post.id})" id="share-btn-${post.id}" class="p-1 flex items-center gap-1 text-gray-500">
                  ${postLineIcon('share')}
                </button>
                <button onclick="toggleSavePost(${post.id})" id="save-btn-${post.id}" class="like-tap save-tap p-1 -mr-1 ${post.saved ? `text-[${ROYAL}]` : 'text-gray-500'}">${Icon(post.saved ? 'bookmark' : 'bookmarkOutline','w-[18px] h-[18px]')}</button>
              </div>

              <div class="px-3.5 pt-1.5 text-[13px] font-semibold" id="like-count-${post.id}">${post.likes.toLocaleString()} likes</div>

              ${(post.body && post.body.trim()) || (post.isRepost && post.repostAuthorName && post.repostAuthorName !== post.name) ? `
              <div class="px-3.5 pt-1 text-[13px] leading-snug">
                ${(post.body && post.body.trim()) ? `<div class="post-caption-wrap${expandedPostCaptions.has(String(post.id)) ? ' expanded' : ''}" id="post-caption-${post.id}">
                  <div class="post-caption-text" onclick="collapsePostCaption('${post.id}', event)"><span>${renderPostBodyHtml(post)}</span></div>
                  <button type="button" class="post-caption-more" onclick="event.stopPropagation(); expandPostCaption('${post.id}')">more</button>
                </div>` : ''}
                ${post.isRepost && post.repostAuthorName && post.repostAuthorName !== post.name ? `<div class="text-[11px] text-gray-400 mt-0.5">Originally posted by ${escapeHtml(post.repostAuthorName)}</div>` : ''}
              </div>
              ` : ''}

              <button onclick="openComments(${post.id})" class="px-3.5 pt-1 block text-[12px] text-gray-400" id="comment-count-${post.id}" style="padding-bottom:12px;">
                ${post.comments > 0 ? `View all ${post.comments} comments` : 'Add a comment...'}
              </button>
            </div>`;
        }

        function handleFeedMediaTap(evt, postId){
          openPostDetail(postId, evt);
        }

        let reelSwipeEnabled = false;
        function openPostDetail(id, evt, forceFullView){
          const post = findPost(id);
          if (!post) return;
          document.querySelectorAll('#feed-list video, #post-feed-list video').forEach(v => {
            if (!v.paused) {
              v.pause();
              const btn = v.closest('.feed-video-wrap') && v.closest('.feed-video-wrap').querySelector('.feed-video-playbtn');
              if (btn) btn.style.opacity = '1';
            }
          });
          if (feedVideoObserver) { feedVideoObserver.disconnect(); feedVideoObserver = null; }
          if (feedVideoPreloadObserver) { feedVideoPreloadObserver.disconnect(); feedVideoPreloadObserver = null; }
          const isMulti = !!(post.mediaHtml && /post-media-grid/.test(post.mediaHtml));
          const hasSingleMedia = !forceFullView && !isMulti && !!post.mediaHtml;
          postDetailReturnConvoId = (forceFullView && typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'conversation' && typeof activeConvoId !== 'undefined' && activeConvoId) ? activeConvoId : null;
          reelSwipeEnabled = !!(evt && evt.currentTarget && evt.currentTarget.closest && evt.currentTarget.closest('#post-feed-list'));
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.removeAttribute('data-kind');
          ov.style.top = hasSingleMedia ? '0' : OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = hasSingleMedia ? reelPostDetailHTML(post) : postDetailHTML(post);
          activeReelPostId = hasSingleMedia ? post.id : null;
          const bottomNavEl = document.getElementById('bottom-nav');
          const classroomNavEl = document.getElementById('classroom-nav');
          if (bottomNavEl) bottomNavEl.style.display = 'none';
          if (classroomNavEl) classroomNavEl.style.display = 'none';
          if (!post.mine && !viewedThisSession.has(String(id))) {
            post.views = (post.views || 0) + 1;
          }
          forEachById('view-inline-count-' + id, el => { el.textContent = formatCount(post.views || 0); });
          postViewRemote(id);
        }

        // ---- Reel-style (full-screen) post detail + swipe nav ----
        let activeReelPostId = null;
        function reelPostQueue(){
          return postListForSource(postFeedSource).filter(p => p.mediaHtml && !/post-media-grid/.test(p.mediaHtml));
        }

        function navigateReelPost(currentId, direction){
          if (!reelSwipeEnabled) return;
          const post = findPost(currentId);
          if (!post) return;
          const queue = reelPostQueue();
          const idx = queue.findIndex(p => String(p.id) === String(post.id));
          if (idx === -1) return;
          const nextPost = queue[idx + direction];
          if (!nextPost) return; 
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const outgoingVideo = ov.querySelector('video');
          if (outgoingVideo && !outgoingVideo.paused) outgoingVideo.pause();
          ov.innerHTML = reelPostDetailHTML(nextPost);
          activeReelPostId = nextPost.id;
          if (!nextPost.mine && !viewedThisSession.has(String(nextPost.id))) {
            nextPost.views = (nextPost.views || 0) + 1;
          }
          postViewRemote(nextPost.id);
        }

        // Swiping between posts: the post follows the finger, the next one slides in beside it
        function reelHsCfg(postId){
          return {
            screenId: 'video-post-' + postId,
            noVertical: true,
            hs: {
              neighbor: dir => {
                if (!reelSwipeEnabled) return null;
                const queue = reelPostQueue();
                const idx = queue.findIndex(p => String(p.id) === String(postId));
                const next = idx === -1 ? null : queue[idx + dir];
                return next ? reelPostDetailHTML(next) : null;
              },
              commit: dir => navigateReelPost(postId, dir),
              onPause: () => { const v = document.querySelector('#overlay video'); if (v) { try { v.pause(); } catch (err) {} } },
              onResume: () => { const v = document.querySelector('#overlay video'); if (v && v.dataset.userPaused !== '1') { try { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (err) {} } },
            },
          };
        }

        let vpdSwipeStartX = null;
        let vpdSwipeStartY = null;
        function vpdTouchStart(e){
          const t = e.touches && e.touches[0];
          if (!t) return;
          vpdSwipeStartX = t.clientX;
          vpdSwipeStartY = t.clientY;
        }
        function vpdTouchEnd(e, postId){
          if (vpdSwipeStartY == null) return;
          const startX = vpdSwipeStartX, startY = vpdSwipeStartY;
          vpdSwipeStartX = null; vpdSwipeStartY = null;
          const t = e.changedTouches && e.changedTouches[0];
          if (!t) return;
          const dy = t.clientY - startY;
          const dx = t.clientX - startX;
          const SWIPE_THRESHOLD = 60;
          // Swipe left/right between posts (not up/down)
          if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dy) > Math.abs(dx)) return;
          navigateReelPost(postId, dx < 0 ? 1 : -1);
        }

        function framedMediaLayerHtml(media, extraImgAttrs, anchorTop){
          if (!media) return '';
          // anchorTop pins object-position to the top instead of the default center
          const objPos = anchorTop ? 'top' : 'center';
          if (media.type === 'video') {
            return `<video src="${media.url}" disablePictureInPicture class="absolute inset-0 w-full h-full" style="object-fit:contain;object-position:${objPos};background:#000;" ${extraImgAttrs || ''}></video>`;
          }
          return `
            <div class="absolute inset-0" style="background-image:url('${media.url}');background-size:cover;background-position:center;filter:blur(28px) brightness(0.55);transform:scale(1.15);"></div>
            <img alt="Post image" src="${media.url}" class="absolute inset-0 w-full h-full" style="object-fit:contain;object-position:${objPos};">`;
        }

        function reelPostDetailHTML(post){
          const media = extractPostMedia(post);
          const isVideo = !!media && media.type === 'video';
          const uid = 'vpd' + post.id;
          const captionHtml = renderPostBodyHtml(post);
          const videoAttrs = 'playsinline webkit-playsinline disablePictureInPicture controlsList="nodownload noplaybackrate nofullscreen" loop onloadedmetadata="attemptFeedVideoPlay(this, this.closest(\'.feed-video-wrap\').querySelector(\'.feed-video-playbtn\'))"';
          return `
            <div class="relative w-full h-full bg-black overflow-hidden" id="video-post-${post.id}" style="touch-action:none;" ontouchstart="glimpsePullStart(event, reelHsCfg(${post.id}))" ontouchmove="glimpsePullMove(event)" ontouchend="glimpsePullEnd(event)" ontouchcancel="glimpsePullEnd(event)">
              <div class="absolute inset-0 feed-video-wrap" id="${uid}" ${isVideo ? `onclick="toggleFeedVideoPlay('${uid}')"` : ''}>
                ${framedMediaLayerHtml(media, isVideo ? videoAttrs : '')}
                ${isVideo ? `
                <div class="feed-video-playbtn absolute inset-0 flex items-center justify-center" style="pointer-events:none;opacity:0;">
                  <div class="flex items-center justify-center rounded-full" style="width:4rem;height:4rem;background:rgba(0,0,0,0.45);">${Icon('play','w-7 h-7 text-white')}</div>
                </div>
                <button type="button" onclick="event.stopPropagation(); toggleFeedVideoMute('${uid}')" class="feed-video-mutebtn absolute flex items-center justify-center rounded-full" style="bottom:calc(env(safe-area-inset-bottom, 0px) + 84px);right:14px;width:2.5rem;height:2.5rem;background:rgba(0,0,0,0.45);z-index:16;">${Icon('volume','w-5 h-5 text-white')}</button>
                ${scrubStripHtml(uid)}` : ''}
              </div>

              ${feedViewerBackBtn()}
              ${(() => { const f = reelNavFlags(post); return feedViewerNavArrows('reel', post.id, f.prev, f.next); })()}
              ${(post.body || '').trim() ? `
              <div class="vpd-caption absolute left-0 right-0 z-20" onclick="event.stopPropagation()" ontouchstart="event.stopPropagation()" ontouchend="event.stopPropagation()" style="bottom:0;padding:48px ${isVideo ? '68px' : '16px'} calc(env(safe-area-inset-bottom, 0px) + ${isVideo ? '84px' : '20px'}) 16px;background:linear-gradient(to top, rgba(0,0,0,0.72), rgba(0,0,0,0));pointer-events:none;">
                <div class="no-scrollbar" style="max-height:26vh;overflow-y:auto;pointer-events:auto;color:#fff;font-size:14px;line-height:1.45;text-shadow:0 1px 3px rgba(0,0,0,0.6);white-space:pre-wrap;word-break:break-word;">${captionHtml}</div>
              </div>` : ''}
            </div>`;
        }

        // ---- Feed viewer controls: white floating circles, same height as the page-header back arrows ----
        function feedViewerBackBtn(){
          // Desktop: no back arrow at all (click outside the media or press Esc to close)
          if (isDesktopLayout()) return '';
          return `<button type="button" onclick="event.stopPropagation(); overlayGoBack()" aria-label="Back" class="cp-float-back feed-viewer-back" style="z-index:20;">${IconBold('back','w-5 h-5')}</button>`;
        }


        // ---- Desktop-only side arrows (WhatsApp style): round buttons at the left / right edges of the post area ----
        // They live inside the viewer itself, so they only cover the area where posts show, never the whole screen.
        function feedViewerNavArrows(kind, id, hasPrev, hasNext){
          if (!isDesktopLayout()) return '';
          const fn = kind === 'gallery' ? 'galleryNavClick' : 'reelNavClick';
          const btn = (dir, show) => show ? `<button type="button" class="feed-viewer-nav feed-viewer-nav-${dir < 0 ? 'prev' : 'next'}" aria-label="${dir < 0 ? 'Previous' : 'Next'}" onclick="event.stopPropagation(); ${fn}(${JSON.stringify(String(id)).replace(/"/g, '&quot;')}, ${dir})" ondblclick="event.stopPropagation()"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dir < 0 ? '<path d="M15 5l-7 7 7 7"/>' : '<path d="M9 5l7 7-7 7"/>'}</svg></button>` : '';
          return btn(-1, hasPrev) + btn(1, hasNext);
        }
        function galleryNavClick(postId, dir){
          if (activeGalleryPostId == null) return;
          navigateGalleryItem(activeGalleryPostId, activeGalleryIndex, dir);
        }
        function reelNavClick(postId, dir){
          if (activeReelPostId == null) return;
          navigateReelPost(activeReelPostId, dir);
        }
        function reelNavFlags(post){
          if (!reelSwipeEnabled) return { prev: false, next: false };
          const q = reelPostQueue();
          const i = q.findIndex(p => String(p.id) === String(post.id));
          if (i === -1) return { prev: false, next: false };
          return { prev: i > 0, next: i < q.length - 1 };
        }

        // ---- Post media gallery (swipe through images) ----
        let activeGalleryPostId = null;
        let activeGalleryIndex = 0;
        function openPostMediaGallery(postId, index){
          const post = findPost(postId);
          if (!post) return;
          document.querySelectorAll('#feed-list video, #post-feed-list video').forEach(v => {
            if (!v.paused) v.pause();
          });
          if (feedVideoObserver) { feedVideoObserver.disconnect(); feedVideoObserver = null; }
          if (feedVideoPreloadObserver) { feedVideoPreloadObserver.disconnect(); feedVideoPreloadObserver = null; }
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.style.top = '0';
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = postMediaGalleryHTML(post, index || 0);
          activeGalleryPostId = postId;
          activeGalleryIndex = index || 0;
          const bottomNavEl = document.getElementById('bottom-nav');
          const classroomNavEl = document.getElementById('classroom-nav');
          if (bottomNavEl) bottomNavEl.style.display = 'none';
          if (classroomNavEl) classroomNavEl.style.display = 'none';
          if (!post.mine && !viewedThisSession.has(String(postId))) {
            post.views = (post.views || 0) + 1;
          }
          postViewRemote(postId);
        }

        function postMediaGalleryHTML(post, index){
          const items = postMediaItemsList(post);
          const item = items[index] || items[0] || null;
          const isVideo = !!item && item.type === 'video';
          const videoAttrs = 'playsinline webkit-playsinline loop disablePictureInPicture controlsList="nodownload noplaybackrate nofullscreen" onloadedmetadata="attemptFeedVideoPlay(this)"';
          const galUid = 'gvp' + post.id + '-' + index;
          return `
            <div class="relative w-full h-full bg-black overflow-hidden" id="gallery-post-${post.id}" style="touch-action:none;" ontouchstart="glimpsePullStart(event, galleryHsCfg(${post.id}))" ontouchmove="glimpsePullMove(event)" ontouchend="glimpsePullEnd(event)" ontouchcancel="glimpsePullEnd(event)">
              <div class="absolute inset-0 ${isVideo ? 'feed-video-wrap' : ''}" ${isVideo ? `id="${galUid}" onclick="(function(v){ if(v){ v.paused ? attemptFeedVideoPlay(v) : v.pause(); } })(this.querySelector('video'))"` : ''}>
                ${framedMediaLayerHtml(item, isVideo ? videoAttrs : '')}
                ${isVideo ? `<button type="button" onclick="event.stopPropagation(); toggleFeedVideoMute('${galUid}')" class="feed-video-mutebtn absolute flex items-center justify-center rounded-full" style="bottom:calc(env(safe-area-inset-bottom, 0px) + 84px);right:14px;width:2.5rem;height:2.5rem;background:rgba(0,0,0,0.45);z-index:16;">${Icon('volume','w-5 h-5 text-white')}</button>` : ''}
                ${isVideo ? scrubStripHtml(galUid) : ''}
              </div>

              ${items.length > 1 ? `
              <div class="absolute z-20 flex items-center gap-1.5" style="top:calc(var(--top-safe-pad, 20px) + 25px);left:50%;transform:translate(-50%,-50%);">
                ${items.map((it, i) => `<span class="rounded-full" style="width:${i === index ? '16px' : '5px'};height:5px;background:${i === index ? '#ffffff' : 'rgba(255,255,255,0.5)'};box-shadow:0 0 2px rgba(0,0,0,0.4);transition:width .15s;"></span>`).join('')}
              </div>` : ''}

              ${feedViewerBackBtn()}
              ${feedViewerNavArrows('gallery', post.id, index > 0, index < items.length - 1)}
            </div>`;
        }

        // Swiping through a post's images: the picture follows the finger, the next one slides in
        function galleryHsCfg(postId){
          return {
            screenId: 'gallery-post-' + postId,
            noVertical: true,
            hs: {
              neighbor: dir => {
                const post = findPost(postId);
                if (!post) return null;
                const n = activeGalleryIndex + dir;
                return (n >= 0 && n < postMediaItemsList(post).length) ? postMediaGalleryHTML(post, n) : null;
              },
              commit: dir => navigateGalleryItem(postId, activeGalleryIndex, dir),
              onPause: () => { const v = document.querySelector('#overlay video'); if (v) { try { v.pause(); } catch (err) {} } },
              onResume: () => { const v = document.querySelector('#overlay video'); if (v && v.dataset.userPaused !== '1') { try { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (err) {} } },
            },
          };
        }

        let galSwipeStartX = null;
        let galSwipeStartY = null;
        function galleryTouchStart(e){
          const t = e.touches && e.touches[0];
          if (!t) return;
          galSwipeStartX = t.clientX;
          galSwipeStartY = t.clientY;
        }
        function galleryTouchEnd(e, postId, index){
          if (galSwipeStartX == null) return;
          const startX = galSwipeStartX, startY = galSwipeStartY;
          galSwipeStartX = null; galSwipeStartY = null;
          const t = e.changedTouches && e.changedTouches[0];
          if (!t) return;
          const dx = t.clientX - startX;
          const dy = t.clientY - startY;
          const SWIPE_THRESHOLD = 60;
          if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dy) > Math.abs(dx)) return; 
          navigateGalleryItem(postId, index, dx < 0 ? 1 : -1); 
        }

        function navigateGalleryItem(postId, index, direction){
          const post = findPost(postId);
          if (!post) return;
          const items = postMediaItemsList(post);
          const nextIndex = index + direction;
          if (nextIndex < 0 || nextIndex >= items.length) return; 
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const outgoingVideo = ov.querySelector('video');
          if (outgoingVideo && !outgoingVideo.paused) outgoingVideo.pause();
          ov.innerHTML = postMediaGalleryHTML(post, nextIndex);
          activeGalleryPostId = postId;
          activeGalleryIndex = nextIndex;
        }

        // Left/right arrow keys move between posts (reel view) or between images within the same
        // post (gallery view), mirroring the horizontal swipe gestures above
        document.addEventListener('keydown', function(e){
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          const active = document.activeElement;
          if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) return;
          const ov = document.getElementById('overlay');
          if (!ov || ov.classList.contains('hidden')) return;
          const direction = e.key === 'ArrowRight' ? 1 : -1;
          if (activeGalleryPostId != null && ov.querySelector('[id^="gallery-post-"]')) {
            e.preventDefault();
            navigateGalleryItem(activeGalleryPostId, activeGalleryIndex, direction);
          } else if (activeReelPostId != null && ov.querySelector('[id^="video-post-"]')) {
            e.preventDefault();
            navigateReelPost(activeReelPostId, direction);
          }
        });

        // ---- Desktop viewer controls (no back arrow there; round side arrows move between pictures / posts) ----
        // Tap the left / right side of the media (or swipe, drag, or use the trackpad) to move between
        // pictures; tap anywhere that is not the media to close the viewer and go back to normal.
        (function(){
          function viewerEl(){
            const ov = document.getElementById('overlay');
            if (!ov || ov.classList.contains('hidden')) return null;
            return ov.querySelector('[id^="gallery-post-"], [id^="video-post-"]');
          }
          function isGallery(v){ return !!v && v.id.indexOf('gallery-post-') === 0; }
          // The rectangle the picture / video really covers (object-fit:contain leaves bars around it)
          function mediaRect(v){
            const el = v.querySelector('video') || v.querySelector('img');
            if (!el) return null;
            const box = el.getBoundingClientRect();
            const nw = el.videoWidth || el.naturalWidth, nh = el.videoHeight || el.naturalHeight;
            if (!nw || !nh) return box;
            const s = Math.min(box.width / nw, box.height / nh);
            const w = nw * s, h = nh * s;
            return { left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2, width: w, height: h, right: box.left + (box.width + w) / 2, bottom: box.top + (box.height + h) / 2 };
          }
          function closeViewer(){ if (typeof overlayGoBack === 'function') overlayGoBack(); }
          function step(dir){
            if (activeGalleryPostId != null) navigateGalleryItem(activeGalleryPostId, activeGalleryIndex, dir);
          }
          let dragX = null, dragY = null, justDragged = false;

          document.addEventListener('click', function(e){
            if (!isDesktopLayout()) return;
            const v = viewerEl();
            if (!v) return;
            if (justDragged) { justDragged = false; e.stopPropagation(); e.preventDefault(); return; }
            const ov = document.getElementById('overlay');
            const inOverlay = ov.contains(e.target);
            // buttons, links and the caption keep working as they are
            if (e.target.closest && e.target.closest('button, a, input, textarea, [onclick*="stopPropagation"], .vpd-caption, [id$="-scrub-ui"]')) {
              if (inOverlay) return;
            }
            const r = mediaRect(v);
            if (!inOverlay) {
              // the page beside the viewer: only a tap on empty space closes it
              if (e.target.closest && e.target.closest('button, a, input, textarea, select, label, [onclick], [role="button"]')) return;
              closeViewer();
              return;
            }
            const inside = r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
            if (!inside) { e.stopPropagation(); e.preventDefault(); closeViewer(); return; }
            if (isGallery(v)) {
              const rel = (e.clientX - r.left) / r.width;
              if (rel <= 0.3) { e.stopPropagation(); e.preventDefault(); step(-1); }
              else if (rel >= 0.7) { e.stopPropagation(); e.preventDefault(); step(1); }
            }
          }, true);

          // Mouse drag = swipe
          document.addEventListener('pointerdown', function(e){
            if (e.pointerType !== 'mouse' || e.button !== 0 || !isDesktopLayout() || !isGallery(viewerEl())) { dragX = null; return; }
            if (e.target.closest && e.target.closest('button, a, [id$="-scrub-ui"]')) { dragX = null; return; }
            dragX = e.clientX; dragY = e.clientY;
          }, true);
          document.addEventListener('pointerup', function(e){
            if (dragX == null) return;
            const dx = e.clientX - dragX, dy = e.clientY - dragY;
            dragX = null;
            if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
            justDragged = true; setTimeout(() => { justDragged = false; }, 300);
            step(dx < 0 ? 1 : -1);
          }, true);

          // Stop the browser's own picture-drag so a mouse drag can act as a swipe
          document.addEventListener('dragstart', function(e){
            if (isDesktopLayout() && viewerEl() && document.getElementById('overlay').contains(e.target)) e.preventDefault();
          }, true);

          // Two-finger trackpad swipe
          let wheelLock = false, wheelAcc = 0;
          document.addEventListener('wheel', function(e){
            if (!isDesktopLayout() || !isGallery(viewerEl())) return;
            if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
            e.preventDefault();
            if (wheelLock) return;
            wheelAcc += e.deltaX;
            if (Math.abs(wheelAcc) < 60) return;
            step(wheelAcc > 0 ? 1 : -1);
            wheelAcc = 0; wheelLock = true; setTimeout(() => { wheelLock = false; }, 450);
          }, { passive: false, capture: true });

          document.addEventListener('keydown', function(e){
            if (e.key !== 'Escape' || !isDesktopLayout() || !viewerEl()) return;
            closeViewer();
          });
        })();

        // ---- Standard post detail screen + related post feed ----
        function postDetailHTML(post){
          feedHeaderShowBack = true;
          let cardHtml = '';
          try { cardHtml = feedPost(post); } finally { feedHeaderShowBack = false; }
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
              <div class="w-full" style="padding-top:var(--top-safe-pad, 20px);background:#ffffff;"></div>
              <div class="px-5 pb-2 border-b border-gray-100 post-detail-full-media">${cardHtml}</div>
              <div class="p-5" data-comment-list="${escapeForJsAttr(String(post.id))}">${commentsListInnerHTML(post)}</div>
            </div>
            ${commentComposerHTML(post, false)}`;
        }

        function findPost(id){
          return feedPosts.find(p => p.id === id) || feedPosts.find(p => String(p.id) === String(id));
        }

        let postFeedSource = 'mine';
        let postFeedStartId = null;

        function postListForSource(source){
          if (source === 'reposts') return feedPosts.filter(p => p.reposted).sort(byNewestFirst);
          if (source === 'saved') return feedPosts.filter(p => p.saved).sort(byNewestFirst);
          if (typeof source === 'string' && source.indexOf('single:') === 0) {
            const id = source.slice('single:'.length);
            const p = feedPosts.find(pp => String(pp.id) === id);
            return p ? [p] : [];
          }
          if (typeof source === 'string' && source.indexOf('hashtag:') === 0) {
            const tag = source.slice('hashtag:'.length).toLowerCase();
            return feedPosts.filter(p => postHashtags(p).includes(tag)).sort(byNewestFirst);
          }
          if (typeof source === 'string' && source.indexOf('author-videos:') === 0) {
            const authorId = source.slice('author-videos:'.length);
            return feedPosts.filter(p => String(p.authorId) === authorId && !p.isRepost && postMediaKind(p) === 'video').sort(byNewestFirst);
          }
          if (typeof source === 'string' && source.indexOf('author-pictures:') === 0) {
            const authorId = source.slice('author-pictures:'.length);
            return feedPosts.filter(p => String(p.authorId) === authorId && !p.isRepost && postMediaKind(p) === 'picture').sort(byNewestFirst);
          }
          if (typeof source === 'string' && source.indexOf('author-reposts:') === 0) {
            const authorId = source.slice('author-reposts:'.length);
            return feedPosts.filter(p => String(p.authorId) === authorId && p.isRepost).sort(byNewestFirst);
          }
          if (typeof source === 'string' && source.indexOf('author:') === 0) {
            const authorId = source.slice('author:'.length);
            return feedPosts.filter(p => String(p.authorId) === authorId).sort(byNewestFirst);
          }
          return feedPosts.filter(p => p.mine).sort(byNewestFirst);
        }

        function postFeedTitle(source){
          if (source === 'reposts') return 'Reposts';
          if (source === 'saved') return 'Saved';
          if (typeof source === 'string' && source.indexOf('single:') === 0) return 'Post';
          if (typeof source === 'string' && source.indexOf('hashtag:') === 0) {
            return '#' + source.slice('hashtag:'.length);
          }
          if (typeof source === 'string' && (source.indexOf('author-videos:') === 0 || source.indexOf('author-pictures:') === 0 || source.indexOf('author-reposts:') === 0 || source.indexOf('author:') === 0)) {
            const authorId = source.slice(source.indexOf(':') + 1);
            const viewed = (typeof viewedProfile !== 'undefined' && viewedProfile && String(viewedProfile.id) === authorId) ? viewedProfile : null;
            const anyPost = feedPosts.find(p => String(p.authorId) === authorId);
            return (viewed && viewed.name) || (anyPost && anyPost.name) || 'Posts';
          }
          return 'Posts';
        }

        function openPostFeedFrom(source, postId){
          postFeedSource = source;
          postFeedStartId = postId;
          const returnKind = (typeof currentOverlayKind !== 'undefined' && currentOverlayKind) || null;
          if (returnKind) openOverlayFrom(returnKind, 'postFeed');
          else openOverlay('postFeed');
        }

        function postFeedHTML(){
          let items = postListForSource(postFeedSource);
          // Start the list at the tapped post so the header sits right above it (visible on open,
          // scrolls away with the content)
          if (postFeedStartId != null) {
            const idx = items.findIndex(p => String(p.id) === String(postFeedStartId));
            if (idx > 0) items = items.slice(idx).concat(items.slice(0, idx));
          }
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar" id="post-feed-list">
              ${overlayHeader(escapeHtml(postFeedTitle(postFeedSource)), '20px', null, null, { hideOnScroll:true, pb:'4px', deskCrumb: [['Profile', 'overlayGoBack()'], [escapeHtml(postFeedTitle(postFeedSource))]] })}
              ${items.length
                ? `<div class="px-5 space-y-3">${items.map(feedPost).join('')}</div>`
                : '<div class="text-center text-gray-400 text-sm py-10">Nothing here yet.</div>'}
            </div>`;
        }

        function scrollToPostFeedStart(){
          const list = document.getElementById('post-feed-list');
          if (list) list.scrollTop = 0;
        }

        // ---- Likes, reposts, and comments ----
        function formatCount(n){
          if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
          if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
          return n.toLocaleString();
        }

        function forEachById(id, fn){
          document.querySelectorAll(`[id="${id}"]`).forEach(fn);
        }

        function toggleLike(id){
          if (blockedWhileShowingCachedFeed()) return;
          try { if (typeof window.haptic === 'function') window.haptic(12); } catch (e) {}
          PostsAPI.toggleLike(id).then(post => {
            if (!post) return;
            // Liking something is a strong activity signal for which strangers' videos are worth
            // surfacing as "Suggested for you"
            if (post.liked) {
              if (post.authorId && typeof recordContentInterestAuthor === 'function') recordContentInterestAuthor(post.authorId);
              if (typeof recordContentInterestTerms === 'function' && typeof extractHashtags === 'function') {
                postHashtags(post).forEach(tag => recordContentInterestTerms(tag));
              }
            }
            forEachById('like-icon-'+id, iconEl => {
              iconEl.innerHTML = likeIconHtml(post.liked, likeIconClassOf(iconEl));
              iconEl.classList.remove('like-pop', 'like-unpop');
              void iconEl.offsetWidth;
              iconEl.classList.add(post.liked ? 'like-pop' : 'like-unpop');
              setTimeout(() => iconEl.classList.remove('like-pop', 'like-unpop'), 650);
            });
            forEachById('like-count-'+id, likeCountEl => { likeCountEl.textContent = post.likes.toLocaleString() + ' likes'; });
            forEachById('like-btn-'+id, btn => {
              const isReelDetail = btn.closest('#video-post-' + id) != null;
              if (btn.classList.contains('fn-stat') || btn.classList.contains('sa-nact') || btn.classList.contains('sf-act')) {
                // News layout buttons keep their own classes; only the liked state flips
                btn.classList.toggle('post-liked', !!post.liked);
                if (btn.classList.contains('fn-stat')) btn.classList.toggle('text-gray-500', !post.liked);
              } else btn.className = isReelDetail
                ? `like-tap flex flex-col items-center gap-1 ${post.liked ? `text-[${NAVY}] post-liked` : 'text-white'}`
                : `like-tap p-1 -ml-1 flex items-center gap-1 ${post.liked ? `text-[${NAVY}] post-liked` : 'text-gray-500'}`;
            });
            forEachById('like-inline-count-'+id, inline => { inline.textContent = formatCount(post.likes); });
          });
        }

        // Reposting waits 2 seconds while the repost arrows slide into each other's place in a
        // loop (a loading effect), then the post is actually reposted
        const REPOST_DELAY_MS = 2000;
        const repostsPending = new Set();
        (function injectRepostSpinStyle(){
          if (document.getElementById('repost-spin-style')) return;
          const st = document.createElement('style');
          st.id = 'repost-spin-style';
          st.textContent = `
            @keyframes repost-arrow-top { 0%,100% { transform: translateY(0); } 50% { transform: translateY(10px); } }
            @keyframes repost-arrow-bottom { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
            .repost-spinning { color: #059669 !important; pointer-events: none; }
            .repost-spinning svg { overflow: visible; }
            .repost-spinning svg path { animation-duration: ${REPOST_DELAY_MS / 2}ms; animation-timing-function: ease-in-out; animation-iteration-count: 2; }
            .repost-spinning svg path:nth-child(1) { animation-name: repost-arrow-top; }
            .repost-spinning svg path:nth-child(2) { animation-name: repost-arrow-bottom; }
            @media (prefers-reduced-motion: reduce) { .repost-spinning svg path { animation: none; } }
          `;
          document.head.appendChild(st);
        })();
        function setRepostSpinning(id, on){
          forEachById('repost-btn-'+id, btn => btn.classList.toggle('repost-spinning', !!on));
        }

        function toggleRepost(id){
          if (blockedWhileShowingCachedFeed()) return;
          try { if (typeof window.haptic === 'function') window.haptic(12); } catch (e) {}
          runToggleRepost(id);
        }

        // Removes every on-screen card for a repost copy (feed list and any open overlay/profile
        // list) without re-rendering anything else
        function removeRepostCardEls(copyId){
          document.querySelectorAll(`[id="post-${copyId}"]`).forEach(el => el.remove());
        }

        function runToggleRepost(id){
          // Old repost copies (made before reposts moved to the Reposts tab) are still removed on undo
          const before = feedPosts.find(p => p.id === id);
          const removedCopyId = (before && before.reposted && before.myRepostId) ? before.myRepostId : null;
          PostsAPI.toggleRepost(id).then(post => {
            if (!post) return;
            // Same pop the like button does, so reposting feels the same under the finger
            forEachById('repost-icon-'+id, iconEl => {
              iconEl.classList.remove('like-pop', 'like-unpop');
              void iconEl.offsetWidth;
              iconEl.classList.add(post.reposted ? 'like-pop' : 'like-unpop');
              setTimeout(() => iconEl.classList.remove('like-pop', 'like-unpop'), 650);
            });
            forEachById('repost-btn-'+id, btn => {
              const isReelDetail = btn.closest('#video-post-' + id) != null;
              if (btn.classList.contains('sa-nact')) btn.classList.toggle('sa-green', !!post.reposted);
              else if (btn.classList.contains('sf-act')) btn.classList.toggle('sf-on-green', !!post.reposted);
              else btn.className = isReelDetail
                ? `like-tap flex flex-col items-center gap-1 ${post.reposted ? 'text-emerald-600' : 'text-white'}`
                : `like-tap p-1 flex items-center gap-1 ${post.reposted ? 'text-emerald-600' : 'text-gray-500'}`;
            });
            forEachById('repost-inline-count-'+id, inline => { inline.textContent = formatCount(post.reposts); });
            if (!post.reposted && removedCopyId != null) removeRepostCardEls(removedCopyId);
            if (typeof refreshProfilePostsUI === 'function') refreshProfilePostsUI();
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          });
        }

        let commentSheetReturnHTML = null;
        let commentSheetUnderlay = false; // true while the comments sheet sits over a page that was already open

        let commentSheetResume = { url: null, time: 0, muted: false };
        // Starts the video shown behind the comments sheet so people can keep watching while they
        // comment
        function commentSheetStartVideo(video){
          try {
            if (commentSheetResume.url && commentSheetResume.time > 0 && isFinite(video.duration) && commentSheetResume.time < video.duration) {
              video.currentTime = commentSheetResume.time;
            }
            video.muted = !!commentSheetResume.muted;
          } catch (e) {}
          const p = video.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => { video.muted = true; video.play().catch(() => {}); });
          }
        }

        let commentSheetBlockUntil = 0; // a tap that dismissed the sheet must not fall through and re-open it
        function openComments(id){
          if (blockedWhileShowingCachedFeed()) return;
          if (Date.now() < commentSheetBlockUntil) return;
          if (commentUI.replyTo && String(commentUI.replyTo.postId) !== String(id)) commentUI.replyTo = null;
          const post = findPost(id);
          if (!post) return;
          // The sheet slides up over whatever is already on screen (story page, feed, reel...) and that
          // page stays exactly as it was underneath: no copy of the post's video is brought into it
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          const stale = ov.querySelector('[id^="comment-sheet-root-"]');
          if (stale) stale.remove();
          commentSheetReturnHTML = null;
          commentSheetUnderlay = !ov.classList.contains('hidden');
          if (commentSheetUnderlay) {
            ov.insertAdjacentHTML('beforeend', commentSheetWrapperHTML(post));
          } else {
            // Nothing was open (comments tapped straight from the feed): keep the feed visible behind the sheet
            ov.classList.remove('hidden');
            ov.style.top = '0';
            ov.style.paddingTop = '';
            ov.style.bottom = '0';
            ov.style.background = 'transparent';
            const cmBottomNav = document.getElementById('bottom-nav');
            const cmClassroomNav = document.getElementById('classroom-nav');
            if (cmBottomNav) cmBottomNav.style.display = 'none';
            if (cmClassroomNav) cmClassroomNav.style.display = 'none';
            ov.innerHTML = commentSheetWrapperHTML(post);
          }
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeCommentSheet(fromPopState));
        }

        // Keeps the post's picture/video centred in the space left above the comments panel,
        // however far the panel is dragged up or down
        let commentSheetResizeObs = null;
        function commentSheetWatchPanel(postId){
          if (commentSheetResizeObs) { commentSheetResizeObs.disconnect(); commentSheetResizeObs = null; }
          const panel = document.getElementById('comment-sheet-panel-' + postId);
          const media = document.getElementById('comment-sheet-media-' + postId);
          if (!panel || !media || typeof ResizeObserver === 'undefined') return;
          commentSheetResizeObs = new ResizeObserver(() => {
            media.style.bottom = (panel.getBoundingClientRect().height + (parseFloat(panel.style.bottom) || 0)) + 'px';
          });
          commentSheetResizeObs.observe(panel);
        }

        function closeCommentSheet(fromPopState){
          commentSheetBlockUntil = Date.now() + 600;
          if (commentSheetResizeObs) { commentSheetResizeObs.disconnect(); commentSheetResizeObs = null; }
          commentUI.replyTo = null;
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
          const ov = document.getElementById('overlay');
          const underlay = commentSheetUnderlay;
          commentSheetUnderlay = false;
          commentSheetReturnHTML = null;
          ov.style.background = '';
          if (underlay) {
            // The page underneath was never touched: just slide the sheet back down and drop it
            const root = ov.querySelector('[id^="comment-sheet-root-"]');
            if (root) {
              const panel = root.querySelector('[id^="comment-sheet-panel-"]');
              if (panel && panel.__slid) { root.remove(); return; }   // it has already slid down (core.js)
              const dim = root.querySelector('[id^="comment-sheet-backdrop-"]');
              if (panel && !document.body.classList.contains('mr')) { panel.style.transition = 'opacity .2s ease'; panel.style.opacity = '0'; }   // computer: fade
              else if (panel) { panel.style.transition = 'none'; panel.style.animation = 'csDown .2s ease-in both'; }
              if (dim) dim.style.animation = 'csFadeOut .2s ease both';
              root.style.pointerEvents = 'auto';
              if (dim) dim.removeAttribute('onclick');
              setTimeout(() => { if (root.parentNode) root.remove(); }, 260);
            }
          } else {
            closeOverlay(fromPopState);
          }
        }

        // Comments now open as a draggable bottom sheet sitting over the post's own media (mirrors
        // the reel/gallery full-screen viewer) instead of navigating to a separate "Comments"
        const COMMENT_SHEET_DEFAULT_VH = 58;
        const COMMENT_SHEET_MAX_VH = 100; // 100 = true full screen (like Instagram's expanded comments)
        const COMMENT_SHEET_MIN_VH = 30;
        // Resting height when the sheet is sent down so the post stays visible above it
        const COMMENT_SHEET_PEEK_VH = 16;

        function commentSheetWrapperHTML(post){
          return `
            <div class="relative w-full h-full" id="comment-sheet-root-${post.id}" style="position:absolute;left:0;right:0;top:0;bottom:0;z-index:60;overflow:hidden;">
              <div id="comment-sheet-backdrop-${post.id}" onclick="closeCommentSheet()" style="position:absolute;left:0;right:0;top:0;bottom:0;background:rgba(0,0,0,.42);animation:csFade .22s ease both;"></div>
              <div id="comment-sheet-panel-${post.id}" class="absolute left-0 right-0 bottom-0 bg-white flex flex-col" style="height:${COMMENT_SHEET_DEFAULT_VH}vh;border-radius:22px 22px 0 0;overflow:hidden;animation:csUp .26s cubic-bezier(.2,.8,.2,1) backwards;transition:height .22s ease, border-radius .22s ease, padding-top .22s ease;box-shadow:0 -8px 30px rgba(0,0,0,.18);">
                ${commentSheetPanelInnerHTML(post)}
              </div>
            </div>`;
        }

        function commentSheetPanelInnerHTML(post){
          return `
            <div class="flex justify-center cmt-sheet-handle flex-shrink-0" style="touch-action:none;cursor:grab;" ontouchstart="commentSheetDragStart(event, ${post.id})" ontouchmove="commentSheetDragMove(event, ${post.id})" ontouchend="commentSheetDragEnd(event, ${post.id})">
              <div class="cmt-sheet-grip"></div>
            </div>
            ${commentsSheetBodyHTML(post)}`;
        }

        function commentsSheetBodyHTML(post){
          return `
            <div class="cmt-sheet-title text-center flex-shrink-0" style="color:${NAVY};touch-action:none;" ontouchstart="commentSheetDragStart(event, ${post.id})" ontouchmove="commentSheetDragMove(event, ${post.id})" ontouchend="commentSheetDragEnd(event, ${post.id})" data-comment-title="${escapeForJsAttr(String(post.id))}">${commentsTitleText(post)}</div>
            <div class="flex-1 overflow-y-auto no-scrollbar px-4 pb-2 cmt-sheet-scroll">
              <div data-comment-list="${escapeForJsAttr(String(post.id))}">${commentsListInnerHTML(post)}</div>
            </div>
            ${commentComposerHTML(post, true)}`;
        }

        let commentSheetDragStartY = null;
        let commentSheetStartHeightPx = null;

        function commentSheetDragStart(e, postId){
          const t = e.touches && e.touches[0];
          if (!t) return;
          const panel = document.getElementById('comment-sheet-panel-' + postId);
          if (!panel) return;
          commentSheetDragStartY = t.clientY;
          commentSheetStartHeightPx = panel.getBoundingClientRect().height;
          panel.style.transition = 'none';
        }

        // Full-screen state: panel fills the screen, square corners, content below the status bar,
        // and the floating back button fades out.
        function commentSheetApplyFull(postId, full){
          const panel = document.getElementById('comment-sheet-panel-' + postId);
          if (!panel) return;
          panel.style.borderRadius = full ? '0' : '22px 22px 0 0';
          panel.style.paddingTop = full ? 'var(--top-safe-pad, env(safe-area-inset-top, 0px))' : '0px';
          const back = document.getElementById('comment-sheet-back-' + postId);
          if (back) { back.style.opacity = full ? '0' : '1'; back.style.pointerEvents = full ? 'none' : 'auto'; }
        }

        function commentSheetDragMove(e, postId){
          if (commentSheetDragStartY == null) return;
          const t = e.touches && e.touches[0];
          if (!t) return;
          const panel = document.getElementById('comment-sheet-panel-' + postId);
          if (!panel) return;
          const root = document.getElementById('comment-sheet-root-' + postId);
          const rootH = root ? root.getBoundingClientRect().height : window.innerHeight;
          const dy = t.clientY - commentSheetDragStartY;
          const newHeightPx = commentSheetStartHeightPx - dy;
          const minPx = rootH * (COMMENT_SHEET_MIN_VH - 15) / 100;
          const maxPx = rootH * COMMENT_SHEET_MAX_VH / 100;
          const h = Math.max(minPx, Math.min(maxPx, newHeightPx));
          panel.style.height = h + 'px';
          commentSheetApplyFull(postId, h >= maxPx - 8);
          e.preventDefault();
        }

        function commentSheetDragEnd(e, postId){
          if (commentSheetDragStartY == null) return;
          commentSheetDragStartY = null;
          const panel = document.getElementById('comment-sheet-panel-' + postId);
          if (!panel) return;
          const root = document.getElementById('comment-sheet-root-' + postId);
          const rootH = root ? root.getBoundingClientRect().height : window.innerHeight;
          panel.style.transition = 'height .22s ease, border-radius .22s ease, padding-top .22s ease';
          const heightVh = (panel.getBoundingClientRect().height / rootH) * 100;
          if (heightVh < COMMENT_SHEET_MIN_VH + 8) {
            // Sent down: rest at a low "peek" height so the post stays visible above
            panel.style.height = COMMENT_SHEET_PEEK_VH + 'vh';
            commentSheetApplyFull(postId, false);
            return;
          }
          const midpoint = (COMMENT_SHEET_DEFAULT_VH + COMMENT_SHEET_MAX_VH) / 2;
          const full = heightVh > midpoint;
          panel.style.height = full ? '100%' : COMMENT_SHEET_DEFAULT_VH + 'vh';
          commentSheetApplyFull(postId, full);
        }

        // ---- Threaded comments: names in faint text, the comment under the name, like / dislike,
        // and replies that can keep going (replies are grouped under the comment they belong to).
        // ----
        const commentUI = { replyTo: null, expanded: new Set() };

        function normalizeComments(post){
          const list = post.commentsList || (post.commentsList = []);
          list.forEach(c => {
            if (!c.key) c.key = c.id != null ? String(c.id) : 'tmp-' + (++commentTmpSeq);
            if (c.parentKey === undefined) c.parentKey = null;
            if (c.likes == null) c.likes = 0;
            if (c.dislikes == null) c.dislikes = 0;
            if (c.myReaction === undefined) c.myReaction = null;
          });
          return list;
        }
        function findCommentByKey(post, key){
          return post ? (post.commentsList || []).find(c => String(c.key) === String(key)) : null;
        }
        function commentDisplayName(c){
          const isMine = c.name === 'You' || (typeof profileData !== 'undefined' && profileData.name && c.name === profileData.name);
          return (isMine && profileData && profileData.name) ? profileData.name : c.name;
        }
        function commentsTitleText(post){
          const n = post ? Number(post.comments) || 0 : 0;
          if (n && document.body.classList.contains('mr')) return n + (n === 1 ? ' comment' : ' comments');
          return 'Comments';
        }
        function commentDateLabel(ts){
          if (!ts) return '';
          const diff = Date.now() - ts;
          if (diff < 60000) return 'Just now';
          if (diff < 3600000) return Math.floor(diff / 60000) + 'm';
          if (diff < 86400000) return Math.floor(diff / 3600000) + 'h';
          const d = new Date(ts), pad = n => String(n).padStart(2, '0');
          const md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
          return d.getFullYear() === new Date().getFullYear() ? md : d.getFullYear() + '-' + md;
        }
        function commentTextHTML(text, post){
          const raw = String(text == null ? '' : text);
          // A leading "@Name " (added when replying to a reply) is highlighted, matching a real
          // commenter's name
          if (raw.charAt(0) === '@' && post) {
            const names = [...new Set((post.commentsList || []).map(commentDisplayName).filter(Boolean))].sort((x, y) => y.length - x.length);
            const hit = names.find(n => raw.startsWith('@' + n + ' '));
            if (hit) return `<span class="cmt-mention">${escapeHtml('@' + hit)}</span>${escapeHtml(raw.slice(hit.length + 1))}`;
          }
          return escapeHtml(raw);
        }

        function commentRowHTML(post, c, isReply){
          const isMine = c.name === 'You' || (typeof profileData !== 'undefined' && profileData.name && c.name === profileData.name);
          const avatarPhoto = c.photo || (isMine ? profileData.photo : null);
          // Who to open when the avatar/name is tapped
          const myAuthId = (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser) ? _cachedAuthUser.id : null;
          const targetId = c.userId || (isMine ? myAuthId : null);
          const shownName = commentDisplayName(c);
          const openAttr = targetId
            ? `onclick="event.stopPropagation(); openPersonProfileForComment('${escapeForJsAttr(targetId)}', '${escapeForJsAttr(shownName)}', ${avatarPhoto ? `'${escapeForJsAttr(avatarPhoto)}'` : 'null'})"`
            : '';
          const tapCls = targetId ? ' cmt-tap' : '';
          const pid = escapeForJsAttr(String(post.id)), ck = escapeForJsAttr(String(c.key));
          const liked = c.myReaction === 'like', disliked = c.myReaction === 'dislike';
          return `
            <div class="cmt-row${isReply ? ' cmt-reply' : ''}" data-cmt-key="${escapeHtml(String(c.key))}">
              <div ${openAttr} class="cmt-avatar${isReply ? ' cmt-avatar-sm' : ''}${tapCls}">${avatarPhoto ? `<img alt="Profile photo" src="${avatarPhoto}" class="w-full h-full object-cover">` : avFace(isMine ? avMe() : shownName, 'user', 'w-4 h-4 text-gray-500')}</div>
              <div class="cmt-main">
                <div ${openAttr} class="cmt-name${tapCls}">${escapeHtml(shownName)}</div>
                <div class="cmt-text">${commentTextHTML(c.text, post)}</div>
                <div class="cmt-meta">
                  <div class="cmt-meta-left">
                    <span class="cmt-date">${commentDateLabel(c.createdAt)}</span>
                    <button type="button" class="cmt-reply-btn" onclick="event.stopPropagation(); startCommentReply('${pid}', '${ck}')">Reply</button>
                  </div>
                  <div class="cmt-actions">
                    <button type="button" class="cmt-react${liked ? ' is-liked' : ''}" aria-label="Like comment" aria-pressed="${liked}" onclick="event.stopPropagation(); reactToComment('${pid}', '${ck}', 'like')"><svg viewBox="0 0 24 24" width="22" height="22" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"/></svg><span class="cmt-count">${c.likes > 0 ? formatCount(c.likes) : ''}</span></button>
                  </div>
                </div>
              </div>
            </div>`;
        }

        function commentsListInnerHTML(post, last){
          const list = normalizeComments(post);
          if (!list.length) return '<div class="text-center text-gray-400 text-sm py-8">Be the first to comment.</div>';
          const byKey = new Set(list.map(c => String(c.key)));
          // A reply whose parent is gone is shown as a normal comment instead of vanishing.
          const roots = list.filter(c => !c.parentKey || !byKey.has(String(c.parentKey)));
          const repliesOf = {};
          list.forEach(c => { if (c.parentKey && byKey.has(String(c.parentKey))) (repliesOf[c.parentKey] = repliesOf[c.parentKey] || []).push(c); });
          const pid = escapeForJsAttr(String(post.id));
          return (last ? roots.slice(-last) : roots).map(c => {
            const replies = repliesOf[c.key] || [];
            let thread = '';
            if (replies.length) {
              const open = commentUI.expanded.has(String(c.key));
              const ck = escapeForJsAttr(String(c.key));
              thread = (open ? `<div class="cmt-replies">${replies.map(r => commentRowHTML(post, r, true)).join('')}</div>` : '')
                + `<button type="button" class="cmt-toggle" onclick="event.stopPropagation(); toggleCommentReplies('${pid}', '${ck}')"><span class="cmt-toggle-line"></span><span>${open ? 'Hide replies' : `View ${replies.length} repl${replies.length === 1 ? 'y' : 'ies'}`}</span><span class="cmt-toggle-chev${open ? ' is-open' : ''}">${Icon('chevronDown','w-3.5 h-3.5')}</span></button>`;
            }
            return `<div class="cmt-thread">${commentRowHTML(post, c, false)}${thread}</div>`;
          }).join('');
        }

        // Redraws only the comment list (and the "N comments" title), keeping the scroll position
        // and whatever is typed in the box, so liking or replying never makes the sheet jump
        function refreshCommentList(postId, opts){
          const post = findPost(postId);
          if (!post) return false;
          refreshStoryComments(post);
          let found = false;
          document.querySelectorAll('[data-comment-list]').forEach(el => {
            if (el.getAttribute('data-comment-list') !== String(post.id)) return;
            found = true;
            const scroller = el.closest('.overflow-y-auto');
            const top = scroller ? scroller.scrollTop : 0;
            el.innerHTML = commentsListInnerHTML(post);
            if (scroller) scroller.scrollTop = top;
            if (opts && opts.scrollToKey) {
              const row = Array.from(el.querySelectorAll('[data-cmt-key]')).find(n => n.getAttribute('data-cmt-key') === String(opts.scrollToKey));
              if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } else if (opts && opts.scrollToBottom && scroller) {
              scroller.scrollTop = scroller.scrollHeight;
            }
          });
          document.querySelectorAll('[data-comment-title]').forEach(el => {
            if (el.getAttribute('data-comment-title') === String(post.id)) el.textContent = commentsTitleText(post);
          });
          return found;
        }

        function updateCommentCountsInDom(post){
          // The same number is on the feed card and on the open story or post page: change every one of them
          forEachById('comment-count-' + post.id, el => { el.textContent = post.comments > 0 ? `View all ${post.comments} comments` : 'Add a comment...'; });
          forEachById('comment-inline-count-' + post.id, el => { el.textContent = formatCount(post.comments); });
          const n = livePostCounts.get(String(post.id)); if (n) { n.comments = post.comments; n.commentsList = post.commentsList; }
        }

        function commentComposerHTML(post, withSafePad){
          const pad = withSafePad ? 'padding-bottom:calc(env(safe-area-inset-bottom, 6px) + 4px);' : '';
          return `
            <div class="border-t flex-shrink-0" style="${pad}">
              <div id="comment-reply-bar" data-reply-bar="${escapeForJsAttr(String(post.id))}">${commentReplyBarInnerHTML(post.id)}</div>
              <div class="px-3 py-2 flex items-center gap-2">
                ${typeof emojiButtonHTML === 'function' ? emojiButtonHTML('comment-input', 'w-8 h-8 rounded-full', 'background:rgba(10,37,64,0.06);color:'+NAVY+';') : ''}
                <textarea id="comment-input" placeholder="${escapeHtml(commentInputPlaceholder(post.id))}" rows="1" enterkeyhint="enter" oninput="autoGrowConvoInput(this)" class="flex-1 border border-gray-200 rounded-2xl px-4 py-2 text-sm resize-none" style="max-height:100px;overflow-y:auto;line-height:1.3;"></textarea>
                <button onclick="addComment(${post.id})" class="comment-post-btn bg-[${NAVY}] text-white px-4 py-2 rounded-full text-sm font-semibold">Post</button>
              </div>
            </div>`;
        }
        function activeReplyFor(postId){
          return (commentUI.replyTo && String(commentUI.replyTo.postId) === String(postId)) ? commentUI.replyTo : null;
        }
        function commentInputPlaceholder(postId){
          const rt = activeReplyFor(postId);
          return rt ? 'Reply to ' + rt.name + '...' : 'Add a comment...';
        }
        function commentReplyBarInnerHTML(postId){
          const rt = activeReplyFor(postId);
          if (!rt) return '';
          return `<div class="cmt-replybar"><span>Replying to <b>${escapeHtml(rt.name)}</b></span><button type="button" aria-label="Cancel reply" onclick="cancelCommentReply()">${Icon('close','w-4 h-4')}</button></div>`;
        }
        function refreshReplyComposer(postId){
          document.querySelectorAll('[data-reply-bar]').forEach(el => { el.innerHTML = commentReplyBarInnerHTML(el.getAttribute('data-reply-bar')); });
          const input = document.getElementById('comment-input');
          if (input) input.placeholder = commentInputPlaceholder(postId);
        }

        function startCommentReply(postId, key){
          if (!requireCompleteProfile()) return;
          const post = findPost(postId);
          const c = findCommentByKey(post, key);
          if (!c) return;
          const root = c.parentKey ? (findCommentByKey(post, c.parentKey) || c) : c;
          commentUI.replyTo = { postId: String(post.id), rootKey: String(root.key), name: commentDisplayName(c), mention: !!c.parentKey };
          // Reply tapped under the story itself: bring up the sheet, ready to type
          const fromStory = !document.getElementById('comment-input');
          if (fromStory) openComments(post.id);
          refreshReplyComposer(post.id);
          const input = document.getElementById('comment-input');
          if (input) input.focus();
          if (fromStory) {
            const row = Array.from(document.querySelectorAll('[data-comment-list] [data-cmt-key]')).find(n => n.getAttribute('data-cmt-key') === String(root.key));
            const box = row && row.closest('.cmt-sheet-scroll');
            if (box) box.scrollTop = Math.max(0, row.offsetTop - box.offsetTop - 8);
          }
        }
        function cancelCommentReply(){
          const rt = commentUI.replyTo;
          commentUI.replyTo = null;
          if (rt) refreshReplyComposer(rt.postId);
        }
        function toggleCommentReplies(postId, key){
          const k = String(key);
          if (commentUI.expanded.has(k)) commentUI.expanded.delete(k); else commentUI.expanded.add(k);
          refreshCommentList(postId);
        }

        // Like / dislike a comment
        function reactToComment(postId, key, kind){
          if (!requireCompleteProfile()) return;
          const post = findPost(postId);
          const c = findCommentByKey(post, key);
          if (!c) return;
          const prev = c.myReaction || null;
          const next = prev === kind ? null : kind;
          if (prev === 'like') c.likes = Math.max(0, (c.likes || 0) - 1);
          if (prev === 'dislike') c.dislikes = Math.max(0, (c.dislikes || 0) - 1);
          if (next === 'like') c.likes = (c.likes || 0) + 1;
          if (next === 'dislike') c.dislikes = (c.dislikes || 0) + 1;
          c.myReaction = next;
          refreshCommentList(post.id);
          commentReactionRemote(c, next);
          if (typeof queueSaveUserState === 'function') queueSaveUserState();
        }

        // Tapping a commenter's picture or name opens their profile (your own tap goes to your
        // profile)
        function openPersonProfileForComment(userId, name, photo){
          if (!userId) return;
          const fallback = { name: name || 'Stittch member', photo: photo || null };
          const ov = document.getElementById('overlay');
          const sheetOpen = !!(ov && ov.querySelector('[id^="comment-sheet-root-"]'));
          if (!sheetOpen) { openPersonProfile(userId, fallback); return; }
          // Leave the comments sheet cleanly first (drop its saved state and back-handler), then
          // open the profile once the browser has finished stepping its history back
          commentSheetReturnHTML = null;
          commentSheetUnderlay = false;
          ov.style.background = '';
          let opened = false;
          const go = () => { if (opened) return; opened = true; window.removeEventListener('popstate', go); openPersonProfile(userId, fallback); };
          window.addEventListener('popstate', go);
          setTimeout(go, 200);
          if (typeof popModalBackHandler === 'function') popModalBackHandler(false); else go();
        }

        function addComment(id){
          if (!requireCompleteProfile()) return;
          const input = document.getElementById('comment-input');
          const text = input.value.trim();
          if (!text) return;
          const replyTo = activeReplyFor(id);
          input.value = '';
          if (typeof autoGrowConvoInput === 'function') autoGrowConvoInput(input);
          PostsAPI.addComment(id, text, replyTo).then(post => {
            if (!post) return;
            updateCommentCountsInDom(post);
            let scrollToKey = null;
            if (replyTo) {
              // Open the conversation the reply belongs to and bring the new reply into view.
              commentUI.expanded.add(String(replyTo.rootKey));
              scrollToKey = post.commentsList[post.commentsList.length - 1].key;
              commentUI.replyTo = null;
              refreshReplyComposer(id);
            }
            // The comments list is already on screen (sheet or post page): update it in place.
            if (refreshCommentList(id, replyTo ? { scrollToKey } : { scrollToBottom: true })) return;
            const ov = document.getElementById('overlay');
            const isReelOpen = !!(ov && ov.querySelector('#video-post-' + id));
            if (isReelOpen) {
              if (ov) ov.innerHTML = reelPostDetailHTML(post);
            } else {
              openComments(id);
            }
          });
        }

        let shareSelected = new Set();

        // ---- Share a post to contacts ----
        let shareSheetReturnHTML = null;
        // The sheet also shares an opportunity: it then works on SHARE_OPP instead of a post id (opened by shareOpportunityLink in jobs.js)
        const SHARE_OPP = -1;
        let shareOppId = null;
        // What is being shared: its link, the line that goes with it, and the card for a chat
        function shareInfo(id){
          if (id === SHARE_OPP) {
            const job = findJob(shareOppId);
            if (!job) return null;
            return {
              link: oppShareLink(job.id), line: job.title + (job.org ? ' at ' + job.org : ''), title: job.title,
              preview: `Shared an opportunity: "${String(job.title || '').slice(0, 60)}"`, count: () => {},
              card: () => ({ type: 'stitch/post', oppId: String(job.id), title: String(job.title || '').slice(0, 140), authorName: String(job.org || '').slice(0, 100), caption: oppShareText(job), thumbnail: oppShareCover(job) || null }),
            };
          }
          const post = findPost(id);
          if (!post) return null;
          const caption = (post.body || '').trim();
          return {
            link: postShareLink(id), line: `Check out ${post.name || 'this post'}'s post on Stittch`, title: 'Stittch',
            preview: caption ? `Shared a post: "${caption.slice(0,60)}"` : 'Shared a post',
            count: () => { PostsAPI.share(id).then(() => bumpShareCountDisplay(id)); },
            card: () => buildPostShareAttachment(post),
          };
        }

        function openShare(id){
          if (blockedWhileShowingCachedFeed()) return;
          const post = findPost(id);
          // The card on screen can be a moment out of date (e.g. right after a repost is added or
          // undone, or a refresh swaps the post list)
          if (!post) { if (typeof currentTab !== 'undefined' && currentTab === 0) renderFeed(); return; }
          shareSelected = new Set();
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          // If another overlay
          shareSheetReturnHTML = (!ov.classList.contains('hidden')) ? ov.innerHTML : null;
          ov.classList.remove('hidden');
          ov.style.top = OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          // Share now presents as a bottom sheet (like LinkedIn's "Send as message") instead of a
          // full page: #overlay becomes a dim backdrop that the sheet itself sits at the bottom of
          // Soft blurred backdrop (the feed stays visible behind the sheet) -- see .share-sheet-open in styles.css
          ov.style.background = '';
          ov.classList.add('share-sheet-open');
          ov.innerHTML = shareSheetWrapperHTML(post);
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeShareSheet(fromPopState));
        }

        function closeShareSheet(fromPopState){
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
          const oppSheet = document.getElementById('opp-share');
          if (oppSheet) { oppSheet.remove(); return; }   // it lies over the open listing, which stays as it was
          const ov = document.getElementById('overlay');
          const returnHTML = shareSheetReturnHTML;
          shareSheetReturnHTML = null;
          // Undo the dim-backdrop background from openShare so whatever shows next (a returned-to
          // overlay, or nothing) isn't left looking tinted
          ov.style.background = '';
          ov.classList.remove('share-sheet-open');
          if (returnHTML !== null) {
            if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
            ov.innerHTML = returnHTML;
            if (currentOverlayKind === 'postFeed' && typeof setupFeedVideoAutoplay === 'function') {
              const pfl = document.getElementById('post-feed-list');
              if (pfl) setupFeedVideoAutoplay(pfl);
            }
          } else {
            closeOverlay(fromPopState);
          }
        }

        // Wraps shareHTML's content in a bottom-anchored sheet: a drag handle, rounded top
        // corners, and a tap-outside-to-close backdrop
        function shareSheetWrapperHTML(post){
          return `
            <div class="w-full h-full flex flex-col justify-end" onclick="if (event.target === this) closeShareSheet();">
              <div class="w-full flex flex-col share-sheet-panel shx" style="border-radius:28px 28px 0 0;overflow:hidden;" onclick="event.stopPropagation();">
                <div class="flex justify-center pt-2.5 pb-1 flex-shrink-0"><div class="share-sheet-grabber"></div></div>
                ${shareHTML(post)}
              </div>
            </div>`;
        }

        function shareContactsList(){
          const seen = new Set();
          const list = [];
          for (const arr of convoArrays()){
            for (const c of arr){
              if (!seen.has(c.id)) { seen.add(c.id); list.push(c); }
            }
          }
          return list;
        }

        // The people picked so far, in the order they were tapped
        function shareSelectedContacts(){
          const all = shareContactsList();
          return Array.from(shareSelected).map(id => all.find(c => c.id === id)).filter(Boolean);
        }

        const SHARE_ADD_GROUP_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M19 3v6M16 6h6"/></svg>';

        // Layout: search + add-group button, a three-column grid of people, then a bottom area that is
        // the quick-share row while nobody is picked and a message box + send buttons once someone is
        function shareHTML(post){
          const contacts = shareContactsList();
          const id = post.id;
          return `
            <div class="shx-top">
              <label class="shx-search">${Icon('search','w-5 h-5')}<input id="shx-q-${id}" class="bg-transparent" oninput="filterShareContacts(${id})" placeholder="Search" autocomplete="off"/></label>
            </div>
            <div class="shx-scroll">
              <div id="share-grid-${id}" class="shx-grid">${contacts.map(c => shareContactCell(id, c)).join('')}</div>
              <div id="share-empty-${id}" class="hidden shx-empty">No matches</div>
            </div>
            <div class="shx-bottom">
              <div id="shx-quick-${id}" class="shx-quick">
                ${shareExternalOption('share','Share', `sharePostExternally(${id})`, '#1e90ff', '#fff')}
                ${shareExternalOption('copy','Copy link', `copyPostLink(${id}, this)`, '#eef0f4', NAVY)}
                ${shareWhatsAppOption(`shareViaWhatsApp(${id})`)}
                ${shareMessagesOption(`shareViaSMS(${id})`)}
              </div>
              <div id="shx-compose-${id}" class="shx-compose hidden">
                <input id="shx-msg-${id}" class="shx-msg bg-transparent" placeholder="Write a message…" maxlength="500" autocomplete="off" onkeydown="if (event.key === 'Enter') { event.preventDefault(); sendPostToSelectedContacts(${id}); }"/>
                <div id="share-action-${id}">${shareActionHTML(id)}</div>
              </div>
            </div>`;
        }

        function shareContactCell(postId, c){
          const selected = shareSelected.has(c.id);
          return `
            <button type="button" id="share-cell-${postId}-${c.id}" data-name="${escapeHtml(c.name.toLowerCase())}" onclick="toggleShareContact(${postId}, '${c.id}')" class="shx-cell">
              <div class="shx-av">
                <div class="shx-pic ph-av">${avatarInnerHTML(c,'w-8 h-8')}</div>
                <div id="share-check-${postId}-${c.id}" class="shx-badge ${selected ? '' : 'hidden'}">${IconBold('check','w-4 h-4 text-white')}</div>
              </div>
              <div class="shx-name">${escapeHtml(c.name)}</div>
            </button>`;
        }

        function toggleShareContact(postId, contactId){
          if (shareSelected.has(contactId)) shareSelected.delete(contactId); else shareSelected.add(contactId);
          const badge = document.getElementById(`share-check-${postId}-${contactId}`);
          if (badge) badge.classList.toggle('hidden', !shareSelected.has(contactId));
          const n = shareSelected.size;
          const quick = document.getElementById(`shx-quick-${postId}`);
          const compose = document.getElementById(`shx-compose-${postId}`);
          if (quick) quick.classList.toggle('hidden', n > 0);
          if (compose) compose.classList.toggle('hidden', n === 0);
          const action = document.getElementById(`share-action-${postId}`);
          if (action) action.innerHTML = shareActionHTML(postId);
        }

        // The send buttons under the message box: one person gets "Send"; two or more get
        // "Send separately" (one message each) plus "Send to new group chat (N)"
        function shareActionHTML(postId){
          const picked = shareSelectedContacts();
          const n = picked.length;
          if (!n) return '';
          // one button: each person gets it in their own chat
          const label = n === 1 ? `Send to ${escapeHtml(String(picked[0].name || '').split(' ')[0] || 'them')}` : `Send to ${n} people`;
          return `<button type="button" class="shx-btn shx-primary" onclick="sendPostToSelectedContacts(${postId})">${label}</button>`;
        }

        // The add-group icon next to the search box does the same as the group button once 2+ people are picked
        function shareStartGroupFromSheet(postId){
          if (shareSelected.size < 2) { openAppAlertModal('Pick 2 or more people to start a group chat.'); return; }
          sendPostToNewGroup(postId);
        }

        function shareExternalOption(icon,label,onclick,bg,fg){
          bg = bg || '#eef0f4';
          fg = fg || NAVY;
          return `
            <div class="flex flex-col items-center gap-1 flex-shrink-0" style="width:56px;">
              <button onclick="${onclick}" title="${label}" class="rounded-full flex items-center justify-center flex-shrink-0" style="width:38px;height:38px;background:${bg};color:${fg};">${Icon(icon,'w-4 h-4')}</button>
              <div class="text-[11px] text-gray-600 font-medium text-center leading-tight">${escapeHtml(label)}</div>
            </div>`;
        }

        // Brand logos (WhatsApp / Messages) shown alongside the generic "Share" (opens the OS
        // share sheet) and "Copy link" options, matching a native share panel's row of quick-share
        // WhatsApp and Messages icons are drawn as vectors (no pictures): sharp at any size, nothing to download
        const WHATSAPP_ICON_SVG = '<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="24" fill="#25D366"/><path d="M24 10.2a13.8 13.8 0 0 1 11.9 20.8 13.8 13.8 0 0 1-18.4 5.1L10.4 38l2.1-6.9A13.8 13.8 0 0 1 24 10.2z" fill="none" stroke="#fff" stroke-width="2.7" stroke-linejoin="round"/><path fill="#fff" transform="translate(14.4 14.2) scale(.8)" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>';
        const MESSAGES_ICON_SVG = '<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" focusable="false"><defs><linearGradient id="stMsgIconGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5AC8FF"/><stop offset="1" stop-color="#1B7CFF"/></linearGradient></defs><circle cx="24" cy="24" r="24" fill="url(#stMsgIconGrad)"/><ellipse cx="24" cy="22.4" rx="13.8" ry="11" fill="#fff"/><path fill="#fff" d="M14.2 27.5c.1 2.3-.7 4.4-2.1 6.1-.4.5 0 1.1.6 1 3.1-.5 5.6-1.8 7.3-3.5z"/><circle cx="17.7" cy="22.4" r="2.2" fill="#1B7CFF"/><circle cx="24" cy="22.4" r="2.2" fill="#1B7CFF"/><circle cx="30.3" cy="22.4" r="2.2" fill="#1B7CFF"/></svg>';
const GOOGLE_DRIVE_LOGO_URI = "data:image/png;base64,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";
        const OUTLOOK_LOGO_URI = "data:image/png;base64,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";
        const GMAIL_LOGO_URI = "data:image/png;base64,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";
        const BLUETOOTH_LOGO_URI = "data:image/png;base64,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";

        function shareBrandOption(label, onclick, logoUri){
          return `
            <div class="flex flex-col items-center gap-1 flex-shrink-0" style="width:56px;">
              <button onclick="${onclick}" title="${label}" class="rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style="width:38px;height:38px;">
                <img src="${logoUri}" alt="${escapeHtml(label)}" class="w-full h-full object-cover">
              </button>
              <div class="text-[11px] text-gray-600 font-medium text-center leading-tight">${escapeHtml(label)}</div>
            </div>`;
        }

        function shareBrandSvgOption(label, onclick, svgHTML){
          return `
            <div class="flex flex-col items-center gap-1 flex-shrink-0" style="width:56px;">
              <button onclick="${onclick}" title="${label}" aria-label="${label}" class="rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style="width:38px;height:38px;">${svgHTML}</button>
              <div class="text-[11px] text-gray-600 font-medium text-center leading-tight">${escapeHtml(label)}</div>
            </div>`;
        }

        function shareWhatsAppOption(onclick){
          return shareBrandSvgOption('WhatsApp', onclick, WHATSAPP_ICON_SVG);
        }

        function shareMessagesOption(onclick){
          return shareBrandSvgOption('Messages', onclick, MESSAGES_ICON_SVG);
        }

        function shareGoogleDriveOption(onclick){
          return shareBrandOption('Drive', onclick, GOOGLE_DRIVE_LOGO_URI);
        }

        function shareOutlookOption(onclick){
          return shareBrandOption('Outlook', onclick, OUTLOOK_LOGO_URI);
        }

        function shareGmailOption(onclick){
          return shareBrandOption('Gmail', onclick, GMAIL_LOGO_URI);
        }

        function shareBluetoothOption(onclick){
          return shareBrandOption('Bluetooth', onclick, BLUETOOTH_LOGO_URI);
        }

        function filterShareContacts(postId){
          const input = document.getElementById(`shx-q-${postId}`);
          const q = input ? input.value.trim().toLowerCase() : '';
          const grid = document.getElementById(`share-grid-${postId}`);
          const empty = document.getElementById(`share-empty-${postId}`);
          if (!grid) return;
          let visibleCount = 0;
          Array.from(grid.children).forEach(cell => {
            const match = !q || cell.dataset.name.includes(q);
            cell.classList.toggle('hidden', !match);
            if (match) visibleCount++;
          });
          if (empty) empty.classList.toggle('hidden', visibleCount !== 0);
        }

        // Pulls a thumbnail straight out of a post's already-rendered media HTML (same lightweight
        // regex approach postMediaKind above uses) instead of re-deriving it from raw upload data
        // The picture that goes into the shared-post card: the first photo in the post, or for a
        // video its poster (or a frame the feed has already grabbed). Posts with no media get none.
        function postShareThumbnailUrl(post){
          if (!post || !post.mediaHtml) return null;
          const tagPattern = /<(img|video)\b[^>]*>/gi;
          let match;
          while ((match = tagPattern.exec(post.mediaHtml))) {
            const tag = match[0];
            if (/^<img/i.test(tag)) {
              const src = tag.match(/\bsrc="([^"]+)"/i);
              if (src && src[1]) return src[1];
            } else {
              const poster = tag.match(/\bposter="([^"]+)"/i);
              if (poster && poster[1]) return poster[1];
              const vsrc = tag.match(/\bsrc="([^"]+)"/i);
              if (vsrc && typeof feedVideoFrameCache !== 'undefined' && feedVideoFrameCache[vsrc[1]]) return feedVideoFrameCache[vsrc[1]];
            }
          }
          return null;
        }

        // Shape of a "shared post" chat attachment
        function buildPostShareAttachment(post){
          return {
            type: 'stitch/post',
            postId: post.id,
            authorName: post.name || 'Stittch member',
            caption: (post.body || '').trim(),
            thumbnail: postShareThumbnailUrl(post),
          };
        }

        // Saves a small copy of the thumbnail inside the message, so the card still looks right
        // after the post is deleted or its media expires. Falls back to the original link.
        function postShareThumbSnapshot(url){
          return new Promise(resolve => {
            if (!url || /^data:/i.test(url)) return resolve(url || null);
            let done = false;
            const finish = v => { if (!done) { done = true; resolve(v); } };
            setTimeout(() => finish(url), 4000);
            try {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                try {
                  const w = img.naturalWidth || 1, h = img.naturalHeight || 1;
                  const sc = Math.min(1, 360 / Math.max(w, h));
                  const c = document.createElement('canvas');
                  c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
                  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                  finish(c.toDataURL('image/jpeg', 0.72));
                } catch (e) { finish(url); }
              };
              img.onerror = () => finish(url);
              img.src = url;
            } catch (e) { finish(url); }
          });
        }

        function shareTypedNote(postId){
          const el = document.getElementById(`shx-msg-${postId}`);
          return el ? el.value.trim() : '';
        }

        let shareSendBusy = false;

        async function sendPostToSelectedContacts(postId){
          if (!shareSelected.size || shareSendBusy) return;
          const info = shareInfo(postId);
          if (!info) { closeShareSheet(); return; }
          shareSendBusy = true;
          try {
            const note = shareTypedNote(postId);
            // The caption travels inside the shared card itself, so the plain-text bubble only needs to exist as an inbox preview
            const previewText = note || info.preview;
            const attachment = info.card();
            try { attachment.thumbnail = await postShareThumbSnapshot(attachment.thumbnail); } catch (e) {}
            const ids = Array.from(shareSelected);
            ids.forEach(contactId => deliverSharedMessage(contactId, note, { attachments: [attachment], previewText }));
            info.count();
            closeShareSheet();
            openAppAlertModal(ids.length === 1 ? 'Sent' : `Sent to ${ids.length} people`);
          } finally { shareSendBusy = false; }
        }

        // "Send to new group chat (N)": makes a private group with the picked people (the app's
        // collaborations are its group chats) and drops the post, plus any typed message, into it
        async function sendPostToNewGroup(postId){
          if (shareSendBusy) return;
          const picked = shareSelectedContacts();
          if (picked.length < 2) { openAppAlertModal('Pick 2 or more people to start a group chat.'); return; }
          const post = findPost(postId);
          if (!post) { closeShareSheet(); return; }
          if (picked.length + 1 > PRIVATE_COLLAB_MAX_MEMBERS) { openAppAlertModal(`Private groups can have up to ${PRIVATE_COLLAB_MAX_MEMBERS} members.`); return; }
          shareSendBusy = true;
          try {
            const note = shareTypedNote(postId);
            const caption = (post.body || '').trim();
            const previewText = note || (caption ? `Shared a post: "${caption.slice(0,60)}"` : 'Shared a post');
            const attachment = buildPostShareAttachment(post);
            try { attachment.thumbnail = await postShareThumbSnapshot(attachment.thumbnail); } catch (e) {}
            const firstNames = picked.map(c => String(c.name || '').trim().split(/\s+/)[0]).filter(Boolean);
            const groupName = firstNames.length > 3 ? `${firstNames.slice(0, 3).join(', ')} +${firstNames.length - 3}` : firstNames.join(', ');
            const id = 'c' + Date.now() + '-' + (function(){
              try { return Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, '0')).join(''); }
              catch (e) { return Math.random().toString(16).slice(2, 14) + Math.random().toString(16).slice(2, 14); }
            })();
            const myMember = {
              otherUserId: null, name: (typeof profileData !== 'undefined' && profileData.name) || 'You',
              avatarBg: 'bg-blue-100', icon: 'user', photo: (typeof profileData !== 'undefined' && profileData.photo) || null, mine: true,
            };
            const members = [myMember, ...picked.map(c => ({ otherUserId: c.otherUserId || null, name: c.name, avatarBg: c.avatarBg, icon: c.icon, photo: c.photo || null, mine: false }))];
            collabConvos.unshift({ id, icon: 'users', avatarBg: 'bg-emerald-100', name: groupName, photo: null, preview: previewText, time: formatRequestTime(Date.now()), unread: false });
            convoMeta[id] = { icon: 'users', avatarBg: 'bg-emerald-100', name: groupName, description: '', photo: null, preview: previewText, members, createdBy: 'me', membersCanAdd: false, visibility: 'private' };
            conversationMessages[id] = [{ from: 'them', text: `You created "${groupName}" with ${picked.map(c => c.name).join(', ')}.`, time: Date.now() }];
            queueSaveUserState();
            closeShareSheet();
            openAppAlertModal('Sent to new group');
            const createdRemotely = await collabCreateRemote(id, groupName, null, picked, '', 'private');
            if (createdRemotely && convoMeta[id]) {
              const myRealId = _cachedAuthUser && _cachedAuthUser.id;
              convoMeta[id].createdBy = myRealId;
              const mineEntry = (convoMeta[id].members || []).find(m => m.mine);
              if (mineEntry && myRealId) mineEntry.otherUserId = myRealId;
              queueSaveUserState();
              picked.forEach(c => {
                if (!c.otherUserId || typeof sendPushTo !== 'function') return;
                sendPushTo(c.otherUserId, { title: 'Added to a group', body: `${myMember.name} added you to "${groupName}"`, tag: 'collab-add-' + id, data: { kind: 'collab_add', convoId: id } });
              });
            } else if (!createdRemotely && typeof pushInAppNotification === 'function') {
              pushInAppNotification('Group not synced', `"${groupName}" was created on this device only. The others won't see it until this syncs.`);
            }
            deliverSharedMessage(id, note, { attachments: [attachment], previewText });
            PostsAPI.share(postId).then(() => bumpShareCountDisplay(postId));
          } finally { shareSendBusy = false; }
        }

        function deliverSharedMessage(convoId, text, opts){
          opts = opts || {};
          const attachments = opts.attachments;
          const previewText = opts.previewText != null ? opts.previewText : text;
          const convo = findConvoById(convoId);
          if (!convo) return;
          conversationMessages[convoId] = conversationMessages[convoId] || [];
          const localId = 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          const sentMsg = {
            from: 'me', text,
            attachments: (attachments && attachments.length) ? attachments : undefined,
            time: Date.now(), read: false, localId,
          };
          conversationMessages[convoId].push(sentMsg);
          const markSent = (ok) => {
            if (ok) { sentMsg.id = ok; delete sentMsg.unsent; } else { sentMsg.unsent = true; }
            refreshConvoLogIfOpen(convoId);
            queueSaveUserState();
          };
          updateConvoPreview(convoId, previewText);
          queueSaveUserState();
          refreshConvoLogIfOpen(convoId);
          const meta = convoMeta[convoId];
          if (meta && meta.otherUserId) {
            sendMessageRemote(convoId, meta.otherUserId, text, null, null, attachments || [], localId).then(markSent);
          } else if (meta && meta.icon === 'users' && Array.isArray(meta.members)) {
            const recips = meta.members.filter(m => !m.mine && m.otherUserId);
            Promise.all(recips.map(m => sendMessageRemote(convoId, m.otherUserId, text, null, null, attachments || [], localId)))
              .then(results => markSent(results.find(Boolean) || null));
          }
        }

        // Tapping a shared-post card in a chat
        function openSharedPostFromChat(postId){
          if (postId == null) return;
          if (typeof openPostById === 'function') openPostById(postId);
        }

        function bumpShareCountDisplay(id){
          const post = findPost(id);
          if (post) forEachById('share-inline-count-' + id, el => { el.textContent = formatCount(post.shares); });
        }

        function findConvoById(id){
          for (const arr of convoArrays()){
            const found = arr.find(c => c.id === id);
            if (found) return found;
          }
          return null;
        }

        function shareAction(id, msg){
          PostsAPI.share(id).then(() => bumpShareCountDisplay(id));
          closeOverlay();
          openAppAlertModal(msg);
        }

        // ---- Real link-sharing for posts ----
        function postShareLink(id){
          return window.location.origin + '/p/' + encodeURIComponent(id);
        }

        function copyPostLink(id, btn){
          const info = shareInfo(id); if (!info) { closeShareSheet(); return; }
          const link = info.link;
          info.count();
          // The button itself turns into a green tick with "Copied" under it, then the sheet closes
          // (the button holds its own icon and word on the phone; on the older sheets the word sits beside it in a small box of its own)
          const label = !btn ? null : btn.textContent.trim() ? btn : btn.parentNode;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link)
              .then(() => { if (label) stitchCopied(label, closeShareSheet); else { openAppAlertModal('Link copied to clipboard'); closeShareSheet(); } })
              .catch(() => { openAppAlertModal('Link: ' + link); closeShareSheet(); });
          } else {
            openAppAlertModal('Link: ' + link);
            closeShareSheet();
          }
        }

        function sharePostExternally(id){
          const info = shareInfo(id); if (!info) { closeShareSheet(); return; }
          const link = info.link;
          // Closing our own sheet used to happen before navigator.share() was even called, so there
          // was a brief flash of the bare feed underneath before the OS share sheet slid up on top
          if (navigator.share) {
            navigator.share({ title: info.title, text: info.line, url: link })
              .then(() => { info.count(); })
              .catch(() => {})
              .finally(() => closeShareSheet());
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            info.count();
            navigator.clipboard.writeText(link).then(() => openAppAlertModal('Sharing isn\'t supported here -- link copied instead'));
            closeShareSheet();
          } else {
            openAppAlertModal('Link: ' + link);
            closeShareSheet();
          }
        }

        function shareViaWhatsApp(id){
          const info = shareInfo(id); if (!info) { closeShareSheet(); return; }
          const link = info.link;
          const text = `${info.line}: ${link}`;
          info.count();
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
          closeShareSheet();
        }

        function shareViaSMS(id){
          const info = shareInfo(id); if (!info) { closeShareSheet(); return; }
          const link = info.link;
          const text = `${info.line}: ${link}`;
          info.count();
          window.location.href = `sms:?&body=${encodeURIComponent(text)}`;
          closeShareSheet();
        }

        function shareViaGmail(id){
          const post = findPost(id);
          const link = postShareLink(id);
          const authorName = (post && post.name) ? post.name : 'this post';
          const body = `Check out ${authorName}'s post on Stittch: ${link}`;
          PostsAPI.share(id).then(() => bumpShareCountDisplay(id));
          window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent('Check this out on Stittch')}&body=${encodeURIComponent(body)}`, '_blank');
          closeShareSheet();
        }

        function shareViaOutlook(id){
          const post = findPost(id);
          const link = postShareLink(id);
          const authorName = (post && post.name) ? post.name : 'this post';
          const body = `Check out ${authorName}'s post on Stittch: ${link}`;
          PostsAPI.share(id).then(() => bumpShareCountDisplay(id));
          window.open(`https://outlook.office.com/mail/deeplink/compose?subject=${encodeURIComponent('Check this out on Stittch')}&body=${encodeURIComponent(body)}`, '_blank');
          closeShareSheet();
        }

        // Google Drive has no web share-target for a plain link the way WhatsApp/SMS/Gmail do, so
        // the closest useful action is copying the link and pointing the person at Drive to paste
        function shareViaDrive(id){
          const link = postShareLink(id);
          PostsAPI.share(id).then(() => bumpShareCountDisplay(id));
          const afterCopy = () => { window.open('https://drive.google.com/drive/my-drive', '_blank'); closeShareSheet(); };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => { openAppAlertModal('Link copied -- paste it in Drive'); afterCopy(); });
          } else {
            openAppAlertModal('Link: ' + link);
            afterCopy();
          }
        }

        // Browsers can't push text/files over Bluetooth directly (no web API for that), so
        // Bluetooth routes through the OS share sheet, same as the "Share" icon
        function shareViaBluetooth(id){
          sharePostExternally(id);
        }

        // ---- Add a post to your glimpse (repost as story) ----
        function extractPostMedia(post){
          if (!post || !post.mediaHtml) return null;
          const srcMatch = post.mediaHtml.match(/<(img|video)[^>]*\ssrc="([^"]+)"/i);
          if (!srcMatch) return null;
          return { url: srcMatch[2], type: /^video$/i.test(srcMatch[1]) ? 'video' : 'image' };
        }

        function postMediaKind(post){
          if (!post || !post.mediaHtml) return 'picture';
          const firstTag = post.mediaHtml.match(/<(img|video)\b/i);
          return (firstTag && /^video$/i.test(firstTag[1])) ? 'video' : 'picture';
        }

        let shareGlimpseSelected = new Set();

        // ---- Share a glimpse to contacts ----
        // networkOnly: "Share to network" only offers the people in the app (no WhatsApp, links, etc.)
        let shareGlimpseNetworkOnly = false;
        function openShareGlimpse(id, networkOnly){
          const g = myGlimpses.find(x => x.id === id) || glimpseShareExtra[String(id)];
          if (!g) return;
          shareGlimpseNetworkOnly = !!networkOnly;
          shareGlimpseSelected = new Set();
          if (typeof pauseAllOverlayMedia === 'function') pauseAllOverlayMedia();
          const ov = document.getElementById('overlay');
          ov.classList.remove('hidden');
          ov.style.top = OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          ov.innerHTML = shareGlimpseHTML(g);
        }

        function shareGlimpseHTML(g){
          const contacts = shareContactsList();
          return `
            <div class="flex-shrink-0 w-full" style="padding-top:var(--top-safe-pad);">
              <div class="max-w-2xl mx-auto px-5 pb-3 flex items-center justify-between">
                <div class="font-semibold text-lg font-display" style="color:${NAVY};">Send as message</div>
                <button onclick="${shareGlimpseNetworkOnly ? 'closeOverlay()' : 'openMyGlimpses()'}" style="color:${ROYAL};">${IconBold('close','w-5 h-5')}</button>
              </div>
              <div class="max-w-2xl mx-auto px-5 pb-4" style="padding-top:20px;">
                <div class="relative">
                  <div class="text-gray-400" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);">${Icon('search','w-4 h-4')}</div>
                  <input id="share-glimpse-search-${g.id}" oninput="filterShareGlimpseContacts(${g.id})" placeholder="Search" class="w-full bg-gray-100 rounded-full text-sm" style="outline:none;padding:0.625rem 1rem 0.625rem 2.5rem;"/>
                </div>
              </div>
            </div>
            <div class="flex-1 min-h-0 overflow-y-auto no-scrollbar" style="-webkit-overflow-scrolling:touch;">
              <div class="max-w-2xl mx-auto px-5">
                <div id="share-glimpse-grid-${g.id}" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px 8px;justify-items:center;padding-top:2px;padding-bottom:${shareGlimpseNetworkOnly ? '120px' : '16px'};">
                  ${contacts.map(c => shareGlimpseContactCell(g.id, c)).join('')}
                </div>
                <div id="share-glimpse-empty-${g.id}" class="hidden text-center text-sm text-gray-400 py-10">No matches</div>
              </div>
            </div>
            ${shareGlimpseNetworkOnly ? `<div id="share-glimpse-action-${g.id}" style="position:fixed;right:20px;bottom:calc(env(safe-area-inset-bottom, 0px) + 24px);z-index:30;">${shareGlimpseActionHTML(g.id)}</div>` : `
            <div class="share-sheet-actions flex-shrink-0 w-full border-t border-gray-100" style="background:#fafafa;">
              <div class="share-sheet-actions-row flex items-start no-scrollbar" style="gap:22px;padding:16px 20px calc(env(safe-area-inset-bottom, 12px) + 16px) 20px;overflow-x:auto;-webkit-overflow-scrolling:touch;justify-content:center !important;">
                <div id="share-glimpse-action-${g.id}">${shareGlimpseActionHTML(g.id)}</div>
                ${shareExternalOption('share','Share', `shareGlimpseExternally(${g.id})`, '#1e90ff', '#fff')}
                ${shareExternalOption('copy','Copy link', `copyGlimpseLink(${g.id})`, '#eef0f4', NAVY)}
                ${shareWhatsAppOption(`shareGlimpseViaWhatsApp(${g.id})`)}
                ${shareMessagesOption(`shareGlimpseViaSMS(${g.id})`)}
              </div>
            </div>`}`;
        }

        function shareGlimpseContactCell(glimpseId, c){
          const selected = shareGlimpseSelected.has(c.id);
          return `
            <button id="share-glimpse-cell-${glimpseId}-${c.id}" data-name="${escapeHtml(c.name.toLowerCase())}" onclick="toggleShareGlimpseContact(${glimpseId}, '${c.id}')" class="flex flex-col items-center gap-1.5 text-center" style="width:100%;min-width:0;">
              <div class="relative">
                <div class="w-14 h-14 ${c.avatarBg} rounded-full flex items-center justify-center text-gray-600 overflow-hidden" style="${selected ? `box-shadow:0 0 0 2.5px ${ROYAL};` : ''}">${avatarInnerHTML(c,'w-6 h-6')}</div>
                <div id="share-glimpse-check-${glimpseId}-${c.id}" class="${selected ? '' : 'hidden'} absolute bottom-0 right-0 w-5 h-5 rounded-full flex items-center justify-center" style="background:${ROYAL};box-shadow:0 0 0 2px #fff;">${IconBold('check','w-3 h-3 text-white')}</div>
              </div>
              <div class="text-xs font-medium truncate w-full leading-tight">${escapeHtml(c.name)}</div>
            </button>`;
        }

        function toggleShareGlimpseContact(glimpseId, contactId){
          if (shareGlimpseSelected.has(contactId)) shareGlimpseSelected.delete(contactId); else shareGlimpseSelected.add(contactId);
          const selected = shareGlimpseSelected.has(contactId);
          const badge = document.getElementById(`share-glimpse-check-${glimpseId}-${contactId}`);
          if (badge) badge.classList.toggle('hidden', !selected);
          const avatar = badge && badge.previousElementSibling;
          if (avatar) avatar.style.boxShadow = selected ? `0 0 0 2.5px ${ROYAL}` : '';
          const action = document.getElementById(`share-glimpse-action-${glimpseId}`);
          if (action) action.innerHTML = shareGlimpseActionHTML(glimpseId);
        }

        function shareGlimpseActionHTML(glimpseId){
          const count = shareGlimpseSelected.size;
          if (count > 0 && shareGlimpseNetworkOnly) {
            return `
              <button onclick="sendGlimpseToSelectedContacts(${glimpseId})" title="Send" class="rounded-full flex items-center justify-center relative" style="width:58px;height:58px;background:rgba(30,144,255,.72);color:#fff;">
                ${Icon('send','w-6 h-6')}
                <span class="absolute bg-white text-[11px] font-bold rounded-full flex items-center justify-center" style="top:-4px;right:-4px;width:21px;height:21px;color:${ROYAL};box-shadow:0 0 0 1.5px ${ROYAL};">${count}</span>
              </button>`;
          }
          if (count > 0) {
            return `
              <div class="flex flex-col items-center gap-1 flex-shrink-0" style="width:56px;">
                <button onclick="sendGlimpseToSelectedContacts(${glimpseId})" title="Send" class="rounded-full flex items-center justify-center flex-shrink-0 relative" style="width:38px;height:38px;background:rgba(30,144,255,.72);color:#fff;">
                  ${Icon('send','w-4 h-4')}
                  <span class="absolute bg-white text-[10px] font-bold rounded-full flex items-center justify-center" style="top:-3px;right:-3px;width:17px;height:17px;color:${ROYAL};box-shadow:0 0 0 1.5px ${ROYAL};">${count}</span>
                </button>
                <div class="text-[11px] text-gray-600 font-medium text-center leading-tight">Send</div>
              </div>`;
          }
          return '';
        }

        function filterShareGlimpseContacts(glimpseId){
          const input = document.getElementById(`share-glimpse-search-${glimpseId}`);
          const q = input ? input.value.trim().toLowerCase() : '';
          const grid = document.getElementById(`share-glimpse-grid-${glimpseId}`);
          const empty = document.getElementById(`share-glimpse-empty-${glimpseId}`);
          if (!grid) return;
          let visibleCount = 0;
          Array.from(grid.children).forEach(cell => {
            const match = !q || cell.dataset.name.includes(q);
            cell.classList.toggle('hidden', !match);
            if (match) visibleCount++;
          });
          if (empty) empty.classList.toggle('hidden', visibleCount !== 0);
        }

        function sendGlimpseToSelectedContacts(glimpseId){
          if (!shareGlimpseSelected.size) return;
          const g = myGlimpses.find(x => x.id === glimpseId) || glimpseShareExtra[String(glimpseId)];
          if (!g) return;
          const desc = g.caption ? `"${g.caption.slice(0,60)}"` : (g.mediaType === 'video' ? 'a video' : g.mediaType === 'image' ? 'a photo' : 'a glimpse');
          const text = `Shared a glimpse: ${desc}`;
          const ids = Array.from(shareGlimpseSelected);
          // A glimpse shared from "My glimpse" has no prebuilt card yet: build one from the glimpse itself
          // so the thumbnail always travels with the message
          let card = g.attachment;
          if (!card) {
            const me = (typeof profileData !== 'undefined' && profileData && profileData.name) ? profileData.name : '';
            card = buildGlimpseReplyAttachment({ name: me }, g);
          }
          const shareOpts = { attachments: [card], previewText: text };
          ids.forEach(contactId => deliverSharedMessage(contactId, text, shareOpts));
          closeOverlay();
          openAppAlertModal(ids.length === 1 ? 'Sent' : `Sent to ${ids.length} people`);
        }

        function shareGlimpseAction(id, msg){
          openMyGlimpses();
          openAppAlertModal(msg);
        }

        function glimpseShareLink(id){
          return window.location.origin + window.location.pathname + '?glimpse=' + encodeURIComponent(id);
        }

        function copyGlimpseLink(id){
          const link = glimpseShareLink(id);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => openAppAlertModal('Link copied to clipboard'));
          } else {
            openAppAlertModal('Link: ' + link);
          }
          closeOverlay();
        }

        function shareGlimpseExternally(id){
          const link = glimpseShareLink(id);
          if (navigator.share) {
            navigator.share({ title: 'Stittch', text: 'Check out this Glimpse on Stittch', url: link })
              .catch(() => {})
              .finally(() => closeOverlay());
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => openAppAlertModal('Sharing isn\'t supported here -- link copied instead'));
            closeOverlay();
          } else {
            openAppAlertModal('Link: ' + link);
            closeOverlay();
          }
        }

        function shareGlimpseViaWhatsApp(id){
          const link = glimpseShareLink(id);
          const text = `Check out this Glimpse on Stittch: ${link}`;
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
          closeOverlay();
        }

        function shareGlimpseViaSMS(id){
          const link = glimpseShareLink(id);
          const text = `Check out this Glimpse on Stittch: ${link}`;
          window.location.href = `sms:?&body=${encodeURIComponent(text)}`;
          closeOverlay();
        }

        function shareGlimpseViaGmail(id){
          const link = glimpseShareLink(id);
          const body = `Check out this Glimpse on Stittch: ${link}`;
          window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent('Check this out on Stittch')}&body=${encodeURIComponent(body)}`, '_blank');
          closeOverlay();
        }

        function shareGlimpseViaOutlook(id){
          const link = glimpseShareLink(id);
          const body = `Check out this Glimpse on Stittch: ${link}`;
          window.open(`https://outlook.office.com/mail/deeplink/compose?subject=${encodeURIComponent('Check this out on Stittch')}&body=${encodeURIComponent(body)}`, '_blank');
          closeOverlay();
        }

        function shareGlimpseViaDrive(id){
          const link = glimpseShareLink(id);
          const afterCopy = () => { window.open('https://drive.google.com/drive/my-drive', '_blank'); closeOverlay(); };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(() => { openAppAlertModal('Link copied -- paste it in Drive'); afterCopy(); });
          } else {
            openAppAlertModal('Link: ' + link);
            afterCopy();
          }
        }

        function shareGlimpseViaBluetooth(id){
          shareGlimpseExternally(id);
        }
